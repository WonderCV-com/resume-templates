import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const docsRoot = path.resolve("docs");
const failures = [];

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : target;
  }));
  return files.flat();
}

for (const htmlPath of (await walk(docsRoot)).filter((file) => file.endsWith(".html"))) {
  const html = await fs.readFile(htmlPath, "utf8");
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const reference = match[1];
    if (/^(?:[a-z]+:|\/\/|#)/i.test(reference)) continue;

    const resolved = fileURLToPath(new URL(reference, pathToFileURL(htmlPath)));
    const relative = path.relative(docsRoot, resolved);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      failures.push(`${path.relative(docsRoot, htmlPath)}: ${reference} escapes docs/`);
      continue;
    }

    let target = resolved;
    try {
      if ((await fs.stat(target)).isDirectory()) target = path.join(target, "index.html");
      await fs.access(target);
    } catch {
      failures.push(`${path.relative(docsRoot, htmlPath)}: ${reference} does not exist`);
    }
  }
}

if (failures.length) {
  console.error(`Pages link audit failed:\n${failures.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("Pages link audit passed");
}
