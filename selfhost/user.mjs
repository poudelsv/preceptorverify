import { openStorage } from "./storage.mjs";
import { passwordHash } from "./accounts.mjs";
import { randomUUID } from "node:crypto";
const email = (process.argv[2] || "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !process.stdin.isTTY) {
  console.error(
    "Usage: npm run selfhost:user -- you@example.com (interactive terminal required)",
  );
  process.exit(1);
}
process.stdout.write(
  "Choose a password (at least 12 characters; input hidden): ",
);
process.stdin.setRawMode(true);
process.stdin.resume();
let password = "";
await new Promise((resolve) =>
  process.stdin.on("data", (chunk) => {
    for (const char of chunk.toString()) {
      if (char === "\u0003") process.exit(1);
      if (char === "\r" || char === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write("\n");
        resolve();
        return;
      }
      if (char === "\u007f") password = password.slice(0, -1);
      else password += char;
    }
  }),
);
if (password.length < 12 || password.length > 256) {
  console.error("Use 12–256 characters.");
  process.exit(1);
}
const env = openStorage(process.env.DATA_DIR || "./data");
const existing = env.sqlite
  .prepare("SELECT id FROM local_users WHERE email=?")
  .get(email);
const id = existing?.id || randomUUID();
env.sqlite
  .prepare(
    "INSERT INTO local_users(id,email,password) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET password=excluded.password",
  )
  .run(id, email, await passwordHash(password));
env.sqlite.prepare("DELETE FROM local_sessions WHERE user_id=?").run(id);
env.close();
console.log(
  existing
    ? "Password updated; previous sessions signed out."
    : "Account created.",
);
