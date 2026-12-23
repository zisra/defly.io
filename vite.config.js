import { createHash } from "node:crypto";
import { readdirSync, readFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const nodeShims = fileURLToPath(new URL("./src/node-shims.js", import.meta.url));

/**
 * Browsers keep everything under /assets/ forever. So in a build, public/img goes
 * there, in a folder named after its contents: a changed picture has a new address.
 */
function hashedImages() {
  const hash = createHash("sha256");
  for (const file of readdirSync("public/img", { recursive: true, withFileTypes: true })) {
    if (file.isFile()) hash.update(file.name).update(readFileSync(`${file.parentPath}/${file.name}`));
  }
  const folder = `assets/img-${hash.digest("hex").slice(0, 8)}/`;
  const move = (text) => text.replace(/(["'`])\/?img\//g, `$1${folder}`);
  return {
    name: "hashed-images",
    apply: "build",
    enforce: "pre",
    transform: (code, id) => (id.endsWith("/src/scripts.js") ? move(code) : undefined),
    transformIndexHtml: { order: "post", handler: move },
    writeBundle: ({ dir }) => renameSync(`${dir}/img`, `${dir}/${folder}`),
  };
}

export default defineConfig(({ mode }) => {
  // `pnpm dev` runs the game server next to Vite, which passes everything on to it.
  const target = `http://localhost:${loadEnv(mode, process.cwd(), "PORT").PORT || 8000}`;
  return {
    server: {
      proxy: {
        "^/(servers|results|api|admin|login|logout|health)(/|\\?|$)": { target },
        "^/[0-9](/|\\?|$)": { target, ws: true },
      },
    },
    build: { chunkSizeWarningLimit: 1000 },
    // PixiJS 4 expects these from Node.
    define: { global: "globalThis" },
    resolve: { alias: { url: nodeShims, path: nodeShims } },
    plugins: [hashedImages()],
  };
});
