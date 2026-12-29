import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import manifest from "./site-manifest.json";

const project = import.meta.dirname;
const root = path.resolve(project, "client/site");
const socialImageSource = readFileSync(
  path.resolve(project, "client/public", manifest.socialImage.source)
);
const socialImageHash = createHash("sha256")
  .update(socialImageSource)
  .digest("hex")
  .slice(0, 12);
const socialImageFile = manifest.socialImage.source.replace(
  /\.png$/,
  `-${socialImageHash}.png`
);

export default defineConfig({
  root,
  base: "/",
  appType: "mpa",
  publicDir: false,
  envDir: false,
  resolve: {
    alias: {
      "@": path.resolve(project, "client/src"),
    },
  },
  define: {
    "import.meta.env.VITE_PUBLIC_SITE": JSON.stringify("true"),
    "import.meta.env.VITE_CONTACT_ENDPOINT": JSON.stringify(
      process.env.VITE_CONTACT_ENDPOINT ??
        "https://cql62s8acg.execute-api.ap-northeast-1.amazonaws.com/contact"
    ),
    "import.meta.env.VITE_TURNSTILE_SITE_KEY": JSON.stringify(
      process.env.VITE_TURNSTILE_SITE_KEY ?? "0x4AAAAAAG46ocZZs2uhu0gx"
    ),
    "import.meta.env.VITE_TSUNAGU_ENDPOINT": JSON.stringify(
      process.env.VITE_TSUNAGU_ENDPOINT ??
        "https://gmoriki-tsunagu-ai.gingiragin.workers.dev/api/ask"
    ),
  },
  plugins: [
    react(),
    {
      name: "public-site-metadata-and-assets",
      transformIndexHtml(html, context) {
        const entry = path
          .relative(root, context.filename)
          .split(path.sep)
          .join("/");
        const page = manifest.pages.find(item => item.entry === entry);
        if (!page) return html;
        const url = manifest.origin + page.path;
        const image = `${manifest.origin}/${socialImageFile}`;
        return {
          html: html.replace(
            /<title>.*?<\/title>/s,
            `<title>${page.title}</title>`
          ),
          tags: [
            {
              tag: "meta",
              attrs: { name: "description", content: page.description },
            },
            {
              tag: "meta",
              attrs: { name: "robots", content: "index, follow" },
            },
            { tag: "link", attrs: { rel: "canonical", href: url } },
            ...Object.entries({
              "og:type": "website",
              "og:locale": "ja_JP",
              "og:site_name": "gmoriki",
              "og:url": url,
              "og:title": page.title,
              "og:description": page.description,
              "og:image": image,
              "og:image:type": "image/png",
              "og:image:width": "1200",
              "og:image:height": "630",
              "og:image:alt": manifest.socialImage.alt,
            }).map(([property, content]) => ({
              tag: "meta",
              attrs: { property, content },
            })),
            ...Object.entries({
              "twitter:card": "summary_large_image",
              "twitter:title": page.title,
              "twitter:description": page.description,
              "twitter:image": image,
              "twitter:image:alt": manifest.socialImage.alt,
            }).map(([name, content]) => ({
              tag: "meta",
              attrs: { name, content },
            })),
          ],
        };
      },
      generateBundle() {
        // The original path remains available for previously shared links.
        this.emitFile({
          type: "asset",
          fileName: socialImageFile,
          source: socialImageSource,
        });
        for (const fileName of manifest.assets) {
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(
              path.resolve(project, "client/public", fileName)
            ),
          });
        }
        this.emitFile({ type: "asset", fileName: ".nojekyll", source: "" });
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source: `User-agent: *\nAllow: /\nSitemap: ${manifest.origin}/sitemap.xml\n`,
        });
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${manifest.pages.map(page => `  <url><loc>${manifest.origin}${page.path}</loc></url>`).join("\n")}\n</urlset>\n`,
        });
      },
    },
  ],
  build: {
    outDir: path.resolve(project, "dist/public"),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: Object.fromEntries([
        ...manifest.pages.map(page => [
          page.entry,
          path.resolve(root, page.entry),
        ]),
        ["404", path.resolve(root, "404.html")],
      ]),
    },
  },
  server: { host: "127.0.0.1", port: 4184, strictPort: true },
});
