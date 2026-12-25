import { cp, rename, rm, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");
const clientDir = path.join(distDir, "client");
const serverDir = path.join(distDir, "server");

async function exists(p) {
  try {
    await readdir(p);
    return true;
  } catch {
    return false;
  }
}

async function prepareStaticDist() {
  const hasClient = await exists(clientDir);
  if (!hasClient) {
    console.warn("[prepare-vercel-spa] dist/client not found; skipping flatten step.");
    return;
  }

  // Move client build output to dist root so Vercel static hosting can use dist/index.html.
  // Moving instead of copying needs half the disk space. Files left from an older build go first.
  for (const name of await readdir(distDir)) {
    if (name !== "client" && name !== "server") await rm(path.join(distDir, name), { recursive: true, force: true });
  }
  for (const name of await readdir(clientDir)) {
    const from = path.join(clientDir, name);
    const to = path.join(distDir, name);
    // Windows can refuse a move while a virus scanner holds the folder open.
    await rename(from, to).catch(() => cp(from, to, { recursive: true, force: true }));
  }

  // Remove TanStack Start server/client folders for a static-only deploy artifact.
  await rm(clientDir, { recursive: true, force: true });
  await rm(serverDir, { recursive: true, force: true });

  const rootFiles = await readdir(distDir);
  if (!rootFiles.includes("index.html")) {
    throw new Error("[prepare-vercel-spa] dist/index.html not found after copying dist/client.");
  }

  if (!rootFiles.includes("_shell.html")) {
    throw new Error("[prepare-vercel-spa] dist/_shell.html is missing; pages that are not prerendered would not open.");
  }

  // The shell opens any page, so it must not carry another page's title, canonical link or robots rule.
  const shellFile = path.join(distDir, "_shell.html");
  const shell = (await readFile(shellFile, "utf8"))
    .replace(/<title>[^<]*<\/title>/, "<title>Luxury Bus Rental</title>")
    .replace(/<link rel="canonical"[^>]*>/g, "")
    .replace(/<meta (?:name="(?:robots|description|keywords|twitter:title|twitter:description)"|property="og:(?:url|title|description)")[^>]*>/g, "");
  await writeFile(shellFile, shell);

  console.log("[prepare-vercel-spa] Static dist prepared at dist/ (index.html + assets).");
}

await prepareStaticDist();
