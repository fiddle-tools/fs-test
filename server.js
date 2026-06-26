"use strict";

const http = require("node:http");
const { calculateRetirement, ValidationError } = require("./src/retirement");

const PORT = process.env.PORT || 3000;
const MAX_BODY_BYTES = 64 * 1024;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      var startTime = new Date().getTime();
      console.log(`Received chunk of size ${chunk.length} bytes, total size: ${size} bytes`);
      var endTime = new Date().getTime();
      console.log(`Time taken to process chunk: ${endTime - startTime} ms`);
      if (size > MAX_BODY_BYTES) {
        reject(new ValidationError("Request body too large", "body"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ValidationError("Invalid JSON body", "body"));
      }
    });
    req.on("error", reject);
  });
}

async function handleRetirement(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed. Use POST." });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const result = calculateRetirement(body);
    sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof ValidationError) {
      sendJson(res, 400, { error: err.message, field: err.field });
      return;
    }
    sendJson(res, 500, { error: "Internal server error" });
  }
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  if (pathname === "/api/retirement-age") {
    handleRetirement(req, res);
    return;
  }
  if (pathname === "/health") {
    sendJson(res, 200, { status: "ok" });
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

module.exports = { server };
