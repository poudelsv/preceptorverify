import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { request } from "node:http";
import { createSelfHostedServer } from "../server.mjs";
import { openStorage } from "../storage.mjs";
import { passwordHash } from "../accounts.mjs";
import worker from "../../worker/index.mjs";

test("persistent storage migrates once, rolls back batches and preserves documents", async () => {
  const dir = mkdtempSync(join(tmpdir(), "pv-storage-"));
  try {
    let env = openStorage(dir);
    await env.BUCKET.put("../private", new Uint8Array([1, 2, 3]));
    await assert.rejects(
      env.DB.batch([
        env.DB.prepare("INSERT INTO local_users VALUES('id','email','hash')"),
        env.DB.prepare("INSERT INTO local_users VALUES('id','email','hash')"),
      ]),
    );
    assert.equal(
      env.sqlite.prepare("SELECT count(*) AS n FROM local_users").get().n,
      0,
    );
    env.close();
    env = openStorage(dir);
    assert.deepEqual([...(await env.BUCKET.get("../private")).body], [1, 2, 3]);
    assert.equal(
      env.sqlite.prepare("SELECT count(*) AS n FROM local_migrations").get().n,
      2,
    );
    env.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("self-hosted sign-in enforces identity, origin, cookie, isolation, logout and restart persistence", async () => {
  const dir = mkdtempSync(join(tmpdir(), "pv-server-"));
  let instance;
  try {
    instance = await createSelfHostedServer({
      directory: dir,
      publicUrl: "http://127.0.0.1:8080",
      worker,
    });
    instance.env.sqlite
      .prepare("INSERT INTO local_users VALUES(?,?,?)")
      .run(
        "owner",
        "test@example.com",
        await passwordHash("test-password-long"),
      );
    instance.server.listen(0, "127.0.0.1");
    await once(instance.server, "listening");
    const port = instance.server.address().port;
    const call = (path, options = {}) =>
      new Promise((resolve, reject) => {
        const req = request(
          {
            hostname: "127.0.0.1",
            port,
            path,
            method: options.method || "GET",
            headers: { host: "127.0.0.1:8080", ...options.headers },
          },
          (res) => {
            const chunks = [];
            res.on("data", (c) => chunks.push(c));
            res.on("end", () =>
              resolve(
                new Response(Buffer.concat(chunks), {
                  status: res.statusCode,
                  headers: res.headers,
                }),
              ),
            );
          },
        );
        req.on("error", reject);
        req.end(options.body?.toString());
      });
    assert.equal(
      (
        await call("/api/semesters", {
          headers: { "oai-authenticated-user-id": "owner" },
        })
      ).status,
      401,
    );
    assert.equal(
      (await call("/api/session", { headers: { host: "evil.example" } }))
        .status,
      421,
    );
    assert.equal(
      (await call("/login", { method: "POST", body: "" })).status,
      403,
    );
    const loginPage = await call("/login");
    assert.equal(loginPage.headers.get("referrer-policy"), "same-origin");
    const login = await call("/login", {
      method: "POST",
      headers: { origin: "http://127.0.0.1:8080" },
      body: new URLSearchParams({
        email: "test@example.com",
        password: "test-password-long",
        return_to: "https://evil.example",
      }),
    });
    assert.equal(login.status, 303);
    assert.equal(login.headers.get("location"), "/applications");
    const setCookie = login.headers.get("set-cookie");
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    const cookie = setCookie.split(";")[0];
    let session = await (
      await call("/api/session", { headers: { cookie } })
    ).json();
    assert.equal(session.authenticated, true);
    assert.equal(session.signInUrl, "/login");
    const created = await call("/api/semesters", {
      method: "POST",
      headers: {
        cookie,
        origin: "http://127.0.0.1:8080",
        "x-workspace-request": "1",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: "Synthetic semester",
        columns: [{ id: "student", label: "Student", type: "text" }],
      }),
    });
    assert.equal(created.status, 201);
    await new Promise((r) => instance.server.close(r));
    instance.env.close();
    instance = await createSelfHostedServer({
      directory: dir,
      publicUrl: "http://127.0.0.1:8080",
      worker,
    });
    assert.equal(
      instance.env.sqlite.prepare("SELECT name FROM semesters").get().name,
      "Synthetic semester",
    );
    instance.server.listen(port, "127.0.0.1");
    await once(instance.server, "listening");
    session = await (
      await call("/api/session", { headers: { cookie } })
    ).json();
    assert.equal(session.authenticated, true);
    assert.equal(
      (
        await call("/logout", {
          method: "POST",
          headers: { cookie, origin: "http://127.0.0.1:8080" },
        })
      ).status,
      303,
    );
    session = await (
      await call("/api/session", { headers: { cookie } })
    ).json();
    assert.equal(session.authenticated, false);
  } finally {
    if (instance?.server.listening)
      await new Promise((r) => instance.server.close(r));
    instance?.env.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
