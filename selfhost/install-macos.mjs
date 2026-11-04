import { mkdirSync, writeFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
if (process.platform !== "darwin")
  throw new Error("This startup installer is for macOS.");
const root = realpathSync(resolve("."));
const folder = join(homedir(), "Library", "LaunchAgents");
const logs = join(homedir(), "Library", "Logs", "PreceptorVerify");
mkdirSync(folder, { recursive: true });
mkdirSync(logs, { recursive: true });
const xml = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
const args = [
  "/usr/bin/caffeinate",
  "-i",
  process.execPath,
  "--env-file-if-exists=.env",
  join(root, "selfhost/server.mjs"),
];
const path = join(folder, "org.preceptorverify.server.plist");
writeFileSync(
  path,
  `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>Label</key><string>org.preceptorverify.server</string><key>ProgramArguments</key><array>${args.map((a) => "<string>" + xml(a) + "</string>").join("")}</array><key>WorkingDirectory</key><string>${xml(root)}</string><key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer><key>StandardOutPath</key><string>${xml(join(logs, "server.log"))}</string><key>StandardErrorPath</key><string>${xml(join(logs, "error.log"))}</string></dict></plist>`,
  { mode: 0o600 },
);
const domain = "gui/" + process.getuid();
try {
  execFileSync(
    "launchctl",
    ["bootout", domain + "/org.preceptorverify.server"],
    { stdio: "ignore" },
  );
} catch {}
execFileSync("launchctl", ["bootstrap", domain, path], { stdio: "inherit" });
console.log(
  "Installed. PreceptorVerify starts when this Mac user signs in and restarts after a crash.",
);
console.log("Logs: " + logs);
