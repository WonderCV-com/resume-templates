import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const catalogPath = path.join(root, "word-templates", "catalog.json");
const filesRoot = path.join(root, "word-templates", "files");
const previewsRoot = path.join(root, "word-templates", "previews");

const args = new Set(process.argv.slice(2));
const limitArg = process.argv.find((value) => value.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.slice("--limit=".length)) : Infinity;
const dryRun = args.has("--dry-run");

const categorySlug = new Map([
  ["单页", "01-single-page"],
  ["双页", "02-two-page"],
  ["三页", "03-three-page"],
  ["四页", "04-four-page"],
  ["表格", "05-table"],
  ["表格双页", "06-table-two-page"],
  ["英文", "07-english"],
  ["行业", "08-industry"],
  ["职业", "09-professional"],
  ["其他风格", "10-other-styles"],
  ["小红书爆款", "11-xiaohongshu"],
  ["研究生复试", "12-postgraduate-interview"],
  ["文艺清新", "13-literary-fresh"],
  ["活泼明朗", "14-bright"],
  ["简约优雅", "15-elegant"],
  ["自荐信与范文", "16-cover-letters"],
]);

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function expectedPreviewPath(item) {
  return path.join(previewsRoot, `${item.token}.jpg`);
}

async function download(url, token) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Referer: `https://www.jobmail.club/worddetail/${token}`,
          "User-Agent": "WonderCV-resume-templates-import/1.0",
        },
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    }
  }
  throw lastError;
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  const items = catalog.items.slice(0, Number.isFinite(limit) ? limit : undefined);
  if (dryRun) {
    for (const item of items) console.log(`${item.category}\t${item.name}\t${item.sourceUrl}`);
    return;
  }

  await fs.mkdir(filesRoot, { recursive: true });
  await fs.mkdir(previewsRoot, { recursive: true });

  let completed = 0;
  for (const item of items) {
    const slug = categorySlug.get(item.category);
    if (!slug) throw new Error(`Unknown category: ${item.category}`);
    const categoryDir = path.join(filesRoot, slug);
    const filePath = path.join(categoryDir, item.file);
    const previewPath = expectedPreviewPath(item);
    await fs.mkdir(categoryDir, { recursive: true });

    let fileBuffer;
    if (await exists(filePath) && await exists(previewPath)) {
      fileBuffer = await fs.readFile(filePath);
    } else {
      fileBuffer = await download(item.sourceUrl, item.token);
      if (!fileBuffer.subarray(0, 2).equals(Buffer.from("PK"))) {
        throw new Error(`Downloaded file is not a DOCX ZIP: ${item.token}`);
      }
      await fs.writeFile(filePath, fileBuffer);

      const previewBuffer = await download(item.previewUrl, item.token);
      await fs.writeFile(previewPath, previewBuffer);
    }

    item.localFile = path.relative(root, filePath).split(path.sep).join("/");
    item.localPreview = path.relative(root, previewPath).split(path.sep).join("/");
    item.bytes = fileBuffer.length;
    item.sha256 = sha256(fileBuffer);
    item.importedAt = new Date().toISOString();
    completed += 1;
    console.log(`[${completed}/${items.length}] ${item.name}`);
    catalog.importedCount = catalog.items.filter((entry) => entry.localFile).length;
    catalog.updatedAt = new Date().toISOString();
    await fs.writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
  }

  catalog.importedCount = items.length;
  catalog.updatedAt = new Date().toISOString();
  await fs.writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
