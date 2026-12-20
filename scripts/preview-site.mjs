// Local preview of the exact GitHub Pages artifact, including directory URLs, 404,
// and an optional local trial handler for the consultation form (no external mail sent).
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleContactRequest } from "../infra/contact-mail/src/contact-api.mjs";

const root = path.resolve(
  fileURLToPath(new URL("../dist/public/", import.meta.url))
);
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4184);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};
await stat(path.join(root, "index.html"));

const trialRates = new Map();
const trialMailbox = [];

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || "127.0.0.1"}`);
    const pathname = decodeURIComponent(url.pathname);

    if (
      pathname === "/__local_contact__" &&
      ["POST", "OPTIONS"].includes(request.method)
    ) {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString("utf8");
      const origin = request.headers.origin || "";
      const out = await handleContactRequest(
        {
          method: request.method,
          sourceIp: request.socket.remoteAddress || "127.0.0.1",
          headers: request.headers,
          body,
        },
        {
          now: () => Math.floor(Date.now() / 1000),
          allowedOrigins: origin ? [origin] : ["http://127.0.0.1:4184"],
          maxPerHour: 30,
          localTrial: true,
          async checkRateLimit(key, max) {
            const n = (trialRates.get(key) || 0) + 1;
            if (n > max) return false;
            trialRates.set(key, n);
            return true;
          },
          async verifyTurnstile() {
            return true;
          },
          async saveInquiry(record) {
            trialMailbox.push(record);
          },
          async sendMail() {
            // Local trial mode never sends external emails.
          },
        }
      );
      response.writeHead(out.statusCode, out.headers);
      return response.end(out.body);
    }

    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" });
      return response.end();
    }
    let file = path.resolve(root, "." + pathname);
    if (
      (file !== root && !file.startsWith(root + path.sep)) ||
      pathname.includes("\0")
    ) {
      response.writeHead(400);
      return response.end("Bad request");
    }
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        response.writeHead(301, { Location: url.pathname + "/" + url.search });
        return response.end();
      }
      file = path.join(file, "index.html");
      info = await stat(file).catch(() => null);
    }
    const status = info?.isFile() ? 200 : 404;
    if (status === 404) file = path.join(root, "404.html");
    response.writeHead(status, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    if (request.method === "HEAD") return response.end();
    createReadStream(file)
      .on("error", () => response.destroy())
      .pipe(response);
  } catch {
    response.writeHead(400);
    response.end("Bad request");
  }
}).listen(port, host, () =>
  console.log(`Public site preview: http://${host}:${port}/`)
);
