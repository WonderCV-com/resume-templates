import { promises as fs } from "node:fs";

const archivePath = "dist/wondercv-word-resume-templates-2026-08-featured.zip";
const manifestPath = "releases/2026-08-featured.txt";
const archive = await fs.readFile(archivePath);
const manifest = (await fs.readFile(manifestPath, "utf8"))
  .split(/\r?\n/)
  .filter((line) => line && !line.startsWith("#"));
const expected = ["README.md", "LICENSE", "WORD_TEMPLATE_INDEX.md", ...manifest];

let endOffset = -1;
for (let offset = archive.length - 22; offset >= Math.max(0, archive.length - 65_557); offset -= 1) {
  if (archive.readUInt32LE(offset) === 0x06054b50) {
    endOffset = offset;
    break;
  }
}
if (endOffset === -1) throw new Error("ZIP end-of-central-directory record not found");

const entryCount = archive.readUInt16LE(endOffset + 10);
let offset = archive.readUInt32LE(endOffset + 16);
const actual = [];

for (let index = 0; index < entryCount; index += 1) {
  if (archive.readUInt32LE(offset) !== 0x02014b50) {
    throw new Error(`Invalid central-directory entry at byte ${offset}`);
  }

  const flags = archive.readUInt16LE(offset + 8);
  const nameLength = archive.readUInt16LE(offset + 28);
  const extraLength = archive.readUInt16LE(offset + 30);
  const commentLength = archive.readUInt16LE(offset + 32);
  const name = archive.subarray(offset + 46, offset + 46 + nameLength).toString("utf8");
  if (/[^\x00-\x7f]/.test(name) && !(flags & 0x0800)) {
    throw new Error(`ZIP entry is missing the UTF-8 filename flag: ${name}`);
  }
  actual.push(name);
  offset += 46 + nameLength + extraLength + commentLength;
}

if (JSON.stringify(actual) !== JSON.stringify(expected)) {
  throw new Error(`Release bundle contents differ from the manifest:\n${actual.join("\n")}`);
}

console.log(`Release bundle audit passed (${actual.length} files)`);
