import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
export function makeEnvironment() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync("drizzle")
    .filter((n) => n.endsWith(".sql"))
    .sort())
    sqlite.exec(readFileSync("drizzle/" + file, "utf8"));
  const db = {
    prepare(sql) {
      let args = [];
      const query = {
        bind(...values) {
          args = values;
          return query;
        },
        async first() {
          return sqlite.prepare(sql).get(...args) || null;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) };
        },
        async run() {
          const result = sqlite.prepare(sql).run(...args);
          return { meta: { changes: Number(result.changes) } };
        },
      };
      return query;
    },
    async batch(queries) {
      sqlite.exec("BEGIN");
      try {
        const result = [];
        for (const q of queries) result.push(await q.run());
        sqlite.exec("COMMIT");
        return result;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const objects = new Map();
  const bucket = {
    async put(key, value) {
      objects.set(key, new Uint8Array(value));
    },
    async get(key) {
      return objects.has(key) ? { body: objects.get(key) } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
  return { DB: db, BUCKET: bucket, close: () => sqlite.close() };
}
