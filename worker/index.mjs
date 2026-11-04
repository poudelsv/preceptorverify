// Sites dispatch supplies verified identity headers. Every record operation is owner-scoped.
const assets = /*BUILD_ASSETS*/ {};
const defaultColumns = /*BUILD_COLUMNS*/ [];
const MAX_FILE = 20 * 1024 * 1024;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};
const str = (value, max = 300) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const parse = (value) => JSON.parse(value);
const packSemester = (s) => ({ ...s, columns: parse(s.columns_json) });
const packRecord = (r) => ({
  ...r,
  data: parse(r.data_json),
  evidence: parse(r.evidence_json),
});
const packFile = (f) => ({
  id: f.id,
  semester: f.semester,
  folder: f.folder,
  name: f.name,
  mime: f.mime,
  size: f.size,
  extraction: f.extraction,
  created: f.created,
  deleted: f.deleted,
  pages: parse(f.pages_json),
});
async function body(request) {
  if (Number(request.headers.get("content-length") || 0) > 800000)
    fail(413, "Request too large");
  let text = "",
    size = 0;
  const reader = request.body?.getReader(),
    decoder = new TextDecoder();
  if (!reader) fail(400, "Missing request body");
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > 800000) {
      await reader.cancel();
      fail(413, "Request too large");
    }
    text += decoder.decode(part.value, { stream: true });
  }
  text += decoder.decode();
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    fail(400, "Invalid JSON");
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(400, "Invalid request");
  return value;
}

function fields(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(400, "Fields must be an object");
  const result = {};
  for (const [k, v] of Object.entries(value).slice(0, 100))
    if (/^[a-z0-9_]{1,80}$/.test(k)) result[k] = str(String(v ?? ""), 4000);
  return result;
}
function columns(value) {
  if (!Array.isArray(value) || !value.length || value.length > 100)
    fail(400, "Use 1–100 columns");
  const ids = new Set();
  return value.map((c) => {
    const id = str(c.id, 80),
      label = str(c.label, 100);
    if (!/^[a-z0-9_]+$/.test(id) || !label || ids.has(id))
      fail(400, "Invalid or duplicate column");
    ids.add(id);
    return { id, label, type: "text" };
  });
}
const verifyClaims = (data) => {
  const s = String(data.verification_status || "").toLowerCase();
  if (
    /verified|active|clear|confirmed/.test(s) &&
    !/not |unverified|needs/.test(s)
  ) {
    if (
      !/^https:\/\//.test(data.verification_source || "") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.verification_date || "")
    )
      fail(
        400,
        "Record the official HTTPS source and check date before marking a license verified.",
      );
  }
};
export async function handleRequest(request, env) {
  const url = new URL(request.url),
    parts = url.pathname.split("/").filter(Boolean),
    method = request.method;
  if (!url.pathname.startsWith("/api/")) return serveAsset(url.pathname);
  const owner = request.headers.get("oai-authenticated-user-id");
  if (url.pathname === "/api/session")
    return json({
      authenticated: !!owner,
      email: owner ? request.headers.get("oai-authenticated-user-email") : null,
      storage: !!env.DB && !!env.BUCKET,
      signInUrl: env.SELF_HOSTED ? "/login" : "/signin-with-chatgpt",
      signOutUrl: env.SELF_HOSTED
        ? "/logout"
        : "/signout-with-chatgpt?return_to=/",
      selfHosted: !!env.SELF_HOSTED,
    });
  if (!owner) fail(401, "Sign in to access your private workspace.");
  if (!env.DB || !env.BUCKET)
    fail(503, "Workspace storage is not ready. Please try again later.");
  if (
    !["GET", "HEAD"].includes(method) &&
    (request.headers.get("origin") !== url.origin ||
      request.headers.get("x-workspace-request") !== "1")
  )
    fail(403, "Use the workspace on this site to make changes.");
  const db = env.DB;
  const one = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .first();
  const all = async (sql, ...args) =>
    (
      await db
        .prepare(sql)
        .bind(...args)
        .all()
    ).results;
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run();
  const semester = async (id) => {
    const s = await one(
      "SELECT * FROM semesters WHERE id=? AND owner=?",
      id,
      owner,
    );
    if (!s) fail(404, "Semester not found");
    return s;
  };
  const record = async (id) => {
    const r = await one(
      "SELECT * FROM records WHERE id=? AND owner=?",
      id,
      owner,
    );
    if (!r) fail(404, "Record not found");
    return r;
  };
  const document = async (id) => {
    const f = await one(
      "SELECT * FROM documents WHERE id=? AND owner=?",
      id,
      owner,
    );
    if (!f) fail(404, "File not found");
    return f;
  };
  const folder = async (id, sid) => {
    if (!id) return null;
    const f = await one(
      "SELECT * FROM folders WHERE id=? AND owner=? AND semester=?",
      id,
      owner,
      sid,
    );
    if (!f) fail(404, "Folder not found");
    return f;
  };
  const id = parts[2];
  if (parts[1] === "semesters") {
    if (method === "GET" && !id)
      return json(
        await all(
          "SELECT * FROM semesters WHERE owner=? ORDER BY created DESC",
          owner,
        ).then((xs) => xs.map(packSemester)),
      );
    if (method === "POST" && !id) {
      const b = await body(request),
        name = str(b.name, 80);
      if (!name) fail(400, "Enter a semester name");
      const sid = crypto.randomUUID(),
        cols = columns(b.columns || defaultColumns);
      await run(
        "INSERT INTO semesters(id,owner,name,columns_json,created) VALUES(?,?,?,?,?)",
        sid,
        owner,
        name,
        JSON.stringify(cols),
        Date.now(),
      );
      const names = [
        "Needs processing",
        "Needs scheduled",
        "Processed and scheduled",
        "Published",
        "Issues",
        "License renewal",
        "AMCB",
        "Cancelled",
        "Duplicates",
      ];
      await db.batch(
        names.map((name) =>
          db
            .prepare(
              "INSERT INTO folders(id,owner,semester,name) VALUES(?,?,?,?)",
            )
            .bind(crypto.randomUUID(), owner, sid, name),
        ),
      );
      return json(packSemester(await semester(sid)), 201);
    }
    if (method === "PATCH" && id) {
      const s = await semester(id),
        b = await body(request);
      const result = await run(
        "UPDATE semesters SET name=?,columns_json=?,archived=?,version=version+1 WHERE id=? AND owner=? AND version=?",
        str(b.name || s.name, 80),
        JSON.stringify(b.columns ? columns(b.columns) : parse(s.columns_json)),
        b.archived === undefined ? s.archived : Number(!!b.archived),
        id,
        owner,
        b.version,
      );
      if (!result.meta.changes)
        fail(409, "Semester changed elsewhere. Reload before saving.");
      return json(packSemester(await semester(id)));
    }
  }
  if (parts[1] === "records") {
    if (id === "import" && method === "POST") {
      const b = await body(request);
      await semester(b.semester);
      if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 100)
        fail(400, "Import 1–100 rows per batch");
      const now = Date.now();
      const imported = b.rows.map((value) => ({
        id: crypto.randomUUID(),
        data: { ...fields(value), verification_status: "Not checked" },
      }));
      await db.batch(
        imported.map((r) =>
          db
            .prepare(
              "INSERT INTO records(id,owner,semester,data_json,evidence_json,updated) VALUES(?,?,?,?,?,?)",
            )
            .bind(r.id, owner, b.semester, JSON.stringify(r.data), "{}", now),
        ),
      );
      return json({ count: imported.length }, 201);
    }
    if (method === "GET" && !id) {
      await semester(url.searchParams.get("semester"));
      return json(
        (
          await all(
            "SELECT * FROM records WHERE owner=? AND semester=? ORDER BY updated DESC",
            owner,
            url.searchParams.get("semester"),
          )
        ).map(packRecord),
      );
    }
    if (method === "POST" && !id) {
      const b = await body(request);
      await semester(b.semester);
      if (b.fileId) {
        const f = await document(b.fileId);
        if (f.semester !== b.semester)
          fail(400, "File belongs to another semester");
      }
      const data = fields(b.data || {});
      verifyClaims(data);
      const rid = crypto.randomUUID();
      await run(
        "INSERT OR IGNORE INTO records(id,owner,semester,data_json,file_id,evidence_json,updated) VALUES(?,?,?,?,?,?,?)",
        rid,
        owner,
        b.semester,
        JSON.stringify(data),
        b.fileId || null,
        "{}",
        Date.now(),
      );
      return json(packRecord(await record(rid)), 201);
    }
    if (method === "PATCH" && id) {
      const r = await record(id),
        b = await body(request);
      const data = b.data ? fields(b.data) : parse(r.data_json);
      verifyClaims(data);
      if (
        !["Needs review", "Reviewed", "Issues"].includes(b.review || r.review)
      )
        fail(400, "Invalid review status");
      const result = await run(
        "UPDATE records SET data_json=?,review=?,version=version+1,updated=?,deleted=? WHERE id=? AND owner=? AND version=?",
        JSON.stringify(data),
        b.review || r.review,
        Date.now(),
        b.deleted === undefined ? r.deleted : b.deleted ? Date.now() : null,
        id,
        owner,
        b.version,
      );
      if (!result.meta.changes)
        fail(409, "This row changed elsewhere. Reload before editing.");
      return json(packRecord(await record(id)));
    }
    if (parts[3] === "notes" && id) {
      await record(id);
      if (method === "GET")
        return json(
          await all(
            "SELECT id,body,created FROM notes WHERE record=? AND owner=? ORDER BY created",
            id,
            owner,
          ),
        );
      if (method === "POST") {
        const b = await body(request),
          note = str(b.body, 4000);
        if (!note) fail(400, "Enter a comment");
        await run(
          "INSERT INTO notes(id,owner,record,body,created) VALUES(?,?,?,?,?)",
          crypto.randomUUID(),
          owner,
          id,
          note,
          Date.now(),
        );
        return json({ ok: true }, 201);
      }
    }
  }
  if (parts[1] === "folders") {
    if (method === "GET") {
      await semester(url.searchParams.get("semester"));
      return json(
        await all(
          "SELECT id,semester,parent,name FROM folders WHERE owner=? AND semester=? ORDER BY name",
          owner,
          url.searchParams.get("semester"),
        ),
      );
    }
    if (method === "POST") {
      const b = await body(request);
      await semester(b.semester);
      await folder(b.parent, b.semester);
      const name = str(b.name, 100);
      if (!name) fail(400, "Enter a folder name");
      const fid = crypto.randomUUID();
      await run(
        "INSERT INTO folders(id,owner,semester,parent,name) VALUES(?,?,?,?,?)",
        fid,
        owner,
        b.semester,
        b.parent || null,
        name,
      );
      return json(
        { id: fid, semester: b.semester, parent: b.parent || null, name },
        201,
      );
    }
    if (method === "PATCH" && id) {
      const b = await body(request);
      const f = await one(
        "SELECT * FROM folders WHERE id=? AND owner=?",
        id,
        owner,
      );
      if (!f) fail(404, "Folder not found");
      const name = str(b.name, 100);
      if (!name) fail(400, "Enter a folder name");
      await run(
        "UPDATE folders SET name=? WHERE id=? AND owner=?",
        name,
        id,
        owner,
      );
      return json({ ok: true });
    }
  }
  if (parts[1] === "files") {
    if (method === "GET" && !id) {
      await semester(url.searchParams.get("semester"));
      const files = await all(
        "SELECT * FROM documents WHERE owner=? AND semester=? ORDER BY created DESC",
        owner,
        url.searchParams.get("semester"),
      );
      return json(files.map((f) => ({ ...packFile(f), pages: undefined })));
    }
    if (method === "POST" && !id) {
      if (Number(request.headers.get("content-length") || 0) > MAX_FILE + 50000)
        fail(413, "Maximum file size is 20 MB");
      const form = await request.formData(),
        file = form.get("file"),
        sid = str(form.get("semester")),
        folderId = str(form.get("folder"));
      await semester(sid);
      await folder(folderId, sid);
      if (!file || typeof file === "string" || !file.size)
        fail(400, "Choose a PDF or image");
      if (file.size > MAX_FILE) fail(413, "Maximum file size is 20 MB");
      const bytes = await file.arrayBuffer(),
        magic = new Uint8Array(bytes),
        sig = String.fromCharCode(...magic.slice(0, 12));
      let mime = sig.startsWith("%PDF-")
        ? "application/pdf"
        : magic[0] === 137 && sig.slice(1, 4) === "PNG"
          ? "image/png"
          : magic[0] === 255 && magic[1] === 216
            ? "image/jpeg"
            : sig.startsWith("RIFF") && sig.slice(8, 12) === "WEBP"
              ? "image/webp"
              : null;
      if (!mime) fail(415, "Use a PDF, PNG, JPEG or WebP image");
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      const duplicate = await one(
        "SELECT * FROM documents WHERE owner=? AND semester=? AND sha256=?",
        owner,
        sid,
        digest,
      );
      if (duplicate) {
        if (duplicate.deleted)
          fail(
            409,
            "This file is in trash. Restore it rather than uploading another copy.",
          );
        return json({ ...packFile(duplicate), duplicate: true });
      }
      const fid = crypto.randomUUID(),
        key = `${owner}/${fid}`;
      await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: mime } });
      try {
        await run(
          "INSERT INTO documents(id,owner,semester,folder,name,mime,size,object_key,sha256,created) VALUES(?,?,?,?,?,?,?,?,?,?)",
          fid,
          owner,
          sid,
          folderId || null,
          str(file.name, 200),
          mime,
          file.size,
          key,
          digest,
          Date.now(),
        );
      } catch (e) {
        await env.BUCKET.delete(key);
        throw e;
      }
      return json(packFile(await document(fid)), 201);
    }
    if (id && parts[3] === "content" && method === "GET") {
      const f = await document(id);
      if (f.deleted) fail(404, "File is in trash");
      const object = await env.BUCKET.get(f.object_key);
      if (!object) fail(404, "Stored file is unavailable");
      return new Response(object.body, {
        headers: {
          "content-type": f.mime,
          "content-disposition": `${url.searchParams.has("download") ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      });
    }
    if (id && method === "GET") return json(packFile(await document(id)));
    if (id && method === "PATCH") {
      const f = await document(id),
        b = await body(request);
      if (b.folder !== undefined) await folder(b.folder, f.semester);
      await run(
        "UPDATE documents SET name=?,folder=?,deleted=? WHERE id=? AND owner=?",
        str(b.name || f.name, 200),
        b.folder === undefined ? f.folder : b.folder || null,
        b.deleted === undefined ? f.deleted : b.deleted ? Date.now() : null,
        id,
        owner,
      );
      return json(packFile(await document(id)));
    }
    if (id && parts[3] === "extraction" && method === "POST") {
      const f = await document(id),
        b = await body(request);
      if (f.deleted) fail(400, "Restore the file before processing");
      if (!Array.isArray(b.pages) || b.pages.length > 30)
        fail(400, "Use at most 30 pages");
      let pages = b.pages.map((p, i) => {
        if (!p || typeof p !== "object") fail(400, "Invalid page");
        return {
          page: i + 1,
          text: str(p.text, 16000),
          method: p.method === "ocr" ? "ocr" : "digital",
        };
      });
      if (!pages.some((page) => page.text) && parse(f.pages_json).length) {
        pages = parse(f.pages_json);
      }
      const extracted = fields(b.fields || {});
      delete extracted.verification_source;
      delete extracted.verification_date;
      extracted.verification_status = "Not checked";
      const evidence = {};
      for (const [key, value] of Object.entries(b.evidence || {})) {
        if (
          typeof value === "object" &&
          pages.some((p) => p.page === value.page) &&
          String(value.excerpt || "").length < 1000
        )
          evidence[key] = {
            page: value.page,
            excerpt: str(value.excerpt, 900),
          };
      }
      await run(
        "UPDATE documents SET pages_json=?,extraction=? WHERE id=? AND owner=?",
        JSON.stringify(pages),
        pages.some((p) => p.text)
          ? "Extracted — review required"
          : "Needs manual entry",
        id,
        owner,
      );
      const existing = await one(
        "SELECT * FROM records WHERE file_id=? AND owner=?",
        id,
        owner,
      );
      if (existing?.deleted)
        fail(
          409,
          "Restore the existing extracted row from trash before reprocessing.",
        );
      if (existing)
        return json({
          file: packFile(await document(id)),
          record: packRecord(existing),
          existing: true,
        });
      const rid = crypto.randomUUID();
      await run(
        "INSERT OR IGNORE INTO records(id,owner,semester,data_json,file_id,evidence_json,updated) VALUES(?,?,?,?,?,?,?)",
        rid,
        owner,
        f.semester,
        JSON.stringify(extracted),
        id,
        JSON.stringify(evidence),
        Date.now(),
      );
      const saved = await one(
        "SELECT * FROM records WHERE file_id=? AND owner=?",
        id,
        owner,
      );
      return json(
        {
          file: packFile(await document(id)),
          record: packRecord(saved),
          existing: saved.id !== rid,
        },
        saved.id === rid ? 201 : 200,
      );
    }
  }
  fail(404, "Not found");
}
function serveAsset(path) {
  const entry =
    assets[path] ||
    (!path.split("/").pop().includes(".") ? assets["/index.html"] : null);
  if (!entry) return new Response("Not found", { status: 404 });
  const bytes = Uint8Array.from(atob(entry.data), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      "content-type": entry.type,
      "cache-control": path.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "content-security-policy":
        "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; worker-src 'self' blob: https://cdn.jsdelivr.net; connect-src 'self' https://cdn.jsdelivr.net https://tessdata.projectnaptha.com; img-src 'self' blob: data:; font-src 'self' https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; frame-src 'self'; object-src 'none'; base-uri 'self'",
    },
  });
}
export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error("Workspace request failed", e.name);
      return json(
        { error: "The request could not be completed. Please retry." },
        500,
      );
    }
  },
};
