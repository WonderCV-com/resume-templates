import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const root = process.cwd();
const filesRoot = path.join(root, "word-templates", "files");
const forbidden = [
  /hicv(?:\.cn)?/gi,
  /jobmail(?:\.club)?/gi,
];

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(fullPath));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".docx")) files.push(fullPath);
  }
  return files;
}

function unzipXml(file) {
  return new Promise((resolve, reject) => {
    const child = spawn("unzip", ["-p", file, "word/*.xml", "docProps/*.xml"]);
    const chunks = [];
    let stderr = "";
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`${file}: unzip exited ${code}: ${stderr.trim()}`));
      else resolve(Buffer.concat(chunks).toString("utf8"));
    });
  });
}

async function main() {
  const files = await walk(filesRoot);
  const findings = [];
  for (const file of files) {
    const xml = await unzipXml(file);
    const matches = [];
    for (const pattern of forbidden) {
      for (const match of xml.matchAll(pattern)) matches.push(match[0]);
    }
    if (matches.length) findings.push({ file: path.relative(root, file), matches: [...new Set(matches)] });
  }

  console.log(`Scanned ${files.length} DOCX files.`);
  if (findings.length) {
    console.error(JSON.stringify(findings, null, 2));
    process.exitCode = 1;
  } else {
    console.log("No forbidden HICV or Jobmail branding found in DOCX XML.");
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
