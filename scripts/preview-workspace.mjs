// Local QA only. This file is never bundled into the production Worker.
import { createServer } from "node:http";
import { makeEnvironment } from "../worker/tests/adapter.mjs";
import worker from "../dist/server/index.js";
const env = makeEnvironment();
createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const headers = new Headers(req.headers);
    headers.set("oai-authenticated-user-id", "local-synthetic-preview");
    headers.set("oai-authenticated-user-email", "preview@example.invalid");
    const options = { method: req.method, headers };
    if (!["GET", "HEAD"].includes(req.method))
      options.body = Buffer.concat(chunks);
    const response = await worker.fetch(
      new Request("http://127.0.0.1:4173" + req.url, options),
      env,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    res.writeHead(500);
    res.end("Local preview error: " + e.message);
  }
}).listen(4173, "127.0.0.1", () =>
  console.log("Synthetic private-workspace preview: http://127.0.0.1:4173"),
);
