import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { openStorage } from "./storage.mjs";
import { passwordMatches, passwordHash, tokenHash } from "./accounts.mjs";

const COOKIE = "pv_session";
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const html = (body, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PreceptorVerify · Sign in</title><style>body{font:17px system-ui;background:#f3f6fa;color:#163047;margin:0}main{max-width:420px;margin:10vh auto;padding:32px;background:white;border-radius:16px}label,input,button{display:block;box-sizing:border-box;width:100%;margin:12px 0}input,button{padding:12px;font:inherit}button{background:#075e69;color:white;border:0;border-radius:6px}a{color:#075e69}</style><main>${body}</main></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
      },
    },
  );
const redirect = (path, cookie) =>
  new Response(null, {
    status: 303,
    headers: {
      location: path,
      "cache-control": "no-store",
      ...(cookie ? { "set-cookie": cookie } : {}),
    },
  });
const safeReturn = (value) =>
  ["/applications", "/files", "/"].includes(value) ? value : "/applications";

export async function createSelfHostedServer({
  directory = process.env.DATA_DIR || "./data",
  publicUrl = process.env.PUBLIC_URL || "http://127.0.0.1:8080",
  worker,
} = {}) {
  const origin = new URL(publicUrl).origin;
  const parsed = new URL(origin);
  if (
    parsed.protocol !== "https:" &&
    !["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname)
  )
    throw new Error("A public URL must use HTTPS.");
  const secure = parsed.protocol === "https:";
  const env = openStorage(directory);
  const app = worker || (await import("../dist/server/index.js")).default;
  const dummyHash = await passwordHash(randomBytes(32).toString("hex"));
  let attempts = 0,
    windowStart = Date.now();
  const cookie = (token, age) =>
    `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${secure ? "; Secure" : ""}`;
  const form = (returnTo, message = "") =>
    html(
      `<h1>PreceptorVerify</h1><p>Sign in to your private application workspace.</p>${message ? '<p role="alert">' + escape(message) + "</p>" : ""}<form method="post" action="/login"><input type="hidden" name="return_to" value="${escape(returnTo)}"><label>Email<input name="email" type="email" autocomplete="username" required maxlength="254"></label><label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label><button>Sign in</button></form><p>Accounts are created by the person hosting this website.</p><a href="/">Back to Home</a>`,
    );
  const server = createServer(async (req, res) => {
    try {
      // Only the configured host is accepted. Never trust forwarded identity or origin headers.
      if (req.headers.host !== parsed.host) {
        res.writeHead(421);
        res.end("Use the configured website address.");
        return;
      }
      const url = new URL(req.url, origin);
      if (url.origin !== origin) {
        res.writeHead(400);
        res.end();
        return;
      }
      const headers = new Headers(req.headers);
      headers.delete("oai-authenticated-user-id");
      headers.delete("oai-authenticated-user-email");
      const token =
        (req.headers.cookie || "")
          .split(";")
          .map((s) => s.trim())
          .find((s) => s.startsWith(COOKIE + "="))
          ?.slice(COOKIE.length + 1) || "";
      env.sqlite
        .prepare("DELETE FROM local_sessions WHERE expires<?")
        .run(Date.now());
      const user = /^[a-f0-9]{64}$/.test(token)
        ? env.sqlite
            .prepare(
              "SELECT u.id,u.email FROM local_sessions s JOIN local_users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?",
            )
            .get(tokenHash(token), Date.now())
        : null;
      if (user) {
        headers.set("oai-authenticated-user-id", user.id);
        headers.set("oai-authenticated-user-email", user.email);
      }
      let response;
      if (url.pathname === "/login" && req.method === "GET")
        response = form(safeReturn(url.searchParams.get("return_to")));
      else if (url.pathname === "/logout" && req.method === "GET")
        response = html(
          '<h1>Sign out?</h1><form method="post" action="/logout"><button>Sign out</button></form><a href="/applications">Return to workspace</a>',
        );
      else {
        const mutating = !["GET", "HEAD"].includes(req.method);
        if (mutating && req.headers.origin !== origin)
          response = new Response("Use this website to make changes.", {
            status: 403,
          });
        else {
          const limit = url.pathname === "/login" ? 4096 : 21 * 1024 * 1024;
          const chunks = [];
          let size = 0;
          for await (const chunk of req) {
            size += chunk.length;
            if (size > limit) break;
            chunks.push(chunk);
          }
          if (size > limit)
            response = new Response("Request too large", { status: 413 });
          else if (url.pathname === "/login" && req.method === "POST") {
            if (Date.now() - windowStart > 60000) {
              attempts = 0;
              windowStart = Date.now();
            }
            if (++attempts > 10)
              response = new Response(
                "Too many sign-in attempts. Try again in one minute.",
                { status: 429, headers: { "retry-after": "60" } },
              );
            else {
              const fields = new URLSearchParams(
                Buffer.concat(chunks).toString(),
              );
              const account = env.sqlite
                .prepare("SELECT * FROM local_users WHERE email=?")
                .get((fields.get("email") || "").trim().toLowerCase());
              const password = fields.get("password") || "";
              const valid = await passwordMatches(
                password.slice(0, 256),
                account?.password || dummyHash,
              );
              if (!valid || !account || password.length > 256)
                response = form(
                  safeReturn(fields.get("return_to")),
                  "Email or password was incorrect.",
                );
              else {
                const next = randomBytes(32).toString("hex");
                if (token)
                  env.sqlite
                    .prepare("DELETE FROM local_sessions WHERE token=?")
                    .run(tokenHash(token));
                env.sqlite
                  .prepare("INSERT INTO local_sessions VALUES(?,?,?)")
                  .run(
                    tokenHash(next),
                    account.id,
                    Date.now() + 12 * 60 * 60 * 1000,
                  );
                response = redirect(
                  safeReturn(fields.get("return_to")),
                  cookie(next, 43200),
                );
              }
            }
          } else if (url.pathname === "/logout" && req.method === "POST") {
            if (token)
              env.sqlite
                .prepare("DELETE FROM local_sessions WHERE token=?")
                .run(tokenHash(token));
            response = redirect("/", cookie("", 0));
          } else if (["/login", "/logout"].includes(url.pathname))
            response = new Response("Method not allowed", { status: 405 });
          else
            response = await app.fetch(
              new Request(url, {
                method: req.method,
                headers,
                ...(mutating ? { body: Buffer.concat(chunks) } : {}),
              }),
              env,
            );
        }
      }
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(
        req.method === "HEAD"
          ? undefined
          : Buffer.from(await response.arrayBuffer()),
      );
    } catch (e) {
      console.error("Request failed:", e.name);
      if (!res.headersSent) res.writeHead(500);
      res.end("Request could not be completed.");
    }
  });
  server.requestTimeout = 120000;
  server.headersTimeout = 15000;
  return { server, env, origin };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { server, env, origin } = await createSelfHostedServer();
  const port = Number(process.env.PORT || 8080);
  server.listen(port, "127.0.0.1", () =>
    console.log(
      `PreceptorVerify ready on 127.0.0.1:${port}; website address: ${origin}`,
    ),
  );
  for (const signal of ["SIGTERM", "SIGINT"])
    process.on(signal, () =>
      server.close(() => {
        env.close();
        process.exit(0);
      }),
    );
}
