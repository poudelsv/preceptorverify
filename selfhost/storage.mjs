import { DatabaseSync } from "node:sqlite";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  existsSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { randomUUID } from "node:crypto";

export function openStorage(directory) {
  const root = resolve(directory);
  mkdirSync(join(root, "files"), { recursive: true, mode: 0o700 });
  const sqlite = new DatabaseSync(join(root, "workspace.sqlite"));
  sqlite.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  sqlite.exec(
    "CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY);",
  );
  for (const file of readdirSync(new URL("../drizzle/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (
      sqlite.prepare("SELECT name FROM local_migrations WHERE name=?").get(file)
    )
      continue;
    sqlite.exec("BEGIN");
    try {
      sqlite.exec(
        readFileSync(new URL("../drizzle/" + file, import.meta.url), "utf8"),
      );
      sqlite.prepare("INSERT INTO local_migrations VALUES(?)").run(file);
      sqlite.exec("COMMIT");
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  }
  sqlite.exec(`CREATE TABLE IF NOT EXISTS local_users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS local_sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);`);
  const DB = {
    prepare(sql) {
      let args = [];
      const q = {
        bind(...values) {
          args = values;
          return q;
        },
        async first() {
          return sqlite.prepare(sql).get(...args) || null;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) };
        },
        run() {
          return {
            meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) },
          };
        },
      };
      return q;
    },
    async batch(queries) {
      sqlite.exec("BEGIN");
      try {
        const result = queries.map((q) => q.run());
        sqlite.exec("COMMIT");
        return await Promise.all(result);
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
  // Object names supplied by the Worker are UUIDs and may include a slash.
  // Encoding the entire key prevents path traversal and preserves stable names.
  const filePath = (key) =>
    join(root, "files", Buffer.from(key).toString("hex"));
  const BUCKET = {
    async put(key, value) {
      const path = filePath(key),
        temp = path + "." + randomUUID();
      writeFileSync(temp, new Uint8Array(value), { mode: 0o600 });
      renameSync(temp, path);
    },
    async get(key) {
      const path = filePath(key);
      return existsSync(path) ? { body: readFileSync(path) } : null;
    },
    async delete(key) {
      const path = filePath(key);
      if (existsSync(path)) unlinkSync(path);
    },
  };
  return { DB, BUCKET, SELF_HOSTED: true, sqlite, close: () => sqlite.close() };
}
