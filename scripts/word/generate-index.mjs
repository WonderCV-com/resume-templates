import { promises as fs } from "node:fs";
import path from "node:path";

const root = process.cwd();
const catalogPath = path.join(root, "word-templates", "catalog.json");
const docsRoot = path.join(root, "docs", "word-templates");
const docsPreviewRoot = path.join(root, "docs", "assets", "word-previews");
const repoUrl = "https://github.com/WonderCV-com/resume-templates";
const pagesUrl = "https://wondercv-com.github.io/resume-templates/word-templates/";
const wondercvUrl = "https://www.wondercv.com/jianlimoban/?utm_source=github&utm_medium=referral&utm_campaign=word_resume_templates&utm_content=word_index_cta";

const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function githubFileUrl(file) {
  return `${repoUrl}/blob/main/${file.split("/").map(encodeURIComponent).join("/")}`;
}

async function main() {
  const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  const items = catalog.items.filter((item) => item.localFile && item.localPreview);
  await fs.mkdir(docsRoot, { recursive: true });
  await fs.mkdir(docsPreviewRoot, { recursive: true });

  const groups = new Map();
  for (const item of items) {
    const group = groups.get(item.category) || [];
    group.push(item);
    groups.set(item.category, group);
    await fs.copyFile(path.join(root, item.localPreview), path.join(docsPreviewRoot, `${item.token}.jpg`));
  }

  const markdownRows = items.map((item, index) => `| ${index + 1} | ${item.category} | ${item.name} | [下载 DOCX](${githubFileUrl(item.localFile)}) |`).join("\n");
  const markdown = `# WonderCV Word 简历模板精选\n\n这里整理了 ${items.length} 套可编辑 Word 简历模板，覆盖单页、双页、多页、表格、英文、行业和求职材料等场景。\n\n- [在线浏览并制作简历](https://www.wondercv.com/jianlimoban/?utm_source=github&utm_medium=referral&utm_campaign=word_resume_templates&utm_content=word_index_primary)\n- [GitHub Pages 模板预览](./docs/word-templates/)\n- 文件格式：DOCX，可使用 Microsoft Word 或 WPS 编辑\n\n> 模板仅用于个人求职材料制作。正式投递前，请检查个人信息、联系方式和导出后的排版。\n\n## 模板索引\n\n| # | 分类 | 模板名称 | 文件 |\n| ---: | --- | --- | --- |\n${markdownRows}\n\n## 来源与使用\n\n模板由 WonderCV 整理维护。在线编辑、排版优化和更多简历模板请访问 [WonderCV 简历模板](https://www.wondercv.com/jianlimoban/?utm_source=github&utm_medium=referral&utm_campaign=word_resume_templates&utm_content=word_index_footer)。\n`;
  await fs.writeFile(path.join(root, "WORD_TEMPLATE_INDEX.md"), markdown.replace("(./docs/word-templates/)", `(${pagesUrl})`));

  const templateCards = items.map((item) => `<article class="card"><a href="${githubFileUrl(item.localFile)}"><img src="../assets/word-previews/${encodeURIComponent(item.token)}.jpg" alt="${escapeHtml(item.name)}预览" loading="lazy"></a><div class="card-body"><span class="category">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.name)}</h3><a class="download" href="${githubFileUrl(item.localFile)}">下载 DOCX</a></div></article>`).join("\n        ");
  const templateSection = `<section class="templates"><div class="section-heading"><h2>精选模板</h2><span>${items.length} 套</span></div><div class="grid">${templateCards}</div></section>`;
  const html = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Word 简历模板免费下载 | WonderCV</title><meta name="description" content="WonderCV 精选 Word 简历模板，覆盖单页、双页、多页、表格、英文和行业简历，支持 Word 与 WPS 编辑。"><link rel="canonical" href="https://wondercv-com.github.io/resume-templates/word-templates/"><style>
:root{--ink:#182230;--muted:#667085;--line:#e4e7ec;--brand:#155eef;--surface:#f8fafc}*{box-sizing:border-box}body{margin:0;color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#fff;line-height:1.6}a{color:var(--brand);text-decoration:none}.wrap{width:min(1160px,calc(100% - 40px));margin:auto}.nav{border-bottom:1px solid var(--line);padding:17px 0}.nav .wrap{display:flex;justify-content:space-between;gap:20px;align-items:center}.brand{font-weight:800;color:var(--ink)}.nav a:last-child{font-weight:700}.hero{padding:62px 0 42px;background:var(--surface)}.eyebrow{color:#087e8b;font-size:13px;font-weight:800}.hero h1{font-size:48px;line-height:1.15;margin:10px 0 16px}.hero p{max-width:760px;color:var(--muted);font-size:18px}.cta{display:inline-flex;background:var(--brand);color:#fff;padding:11px 17px;border-radius:7px;font-weight:700;margin-top:12px}.stats{display:flex;gap:28px;color:var(--muted);font-size:14px;margin-top:28px}.stats strong{display:block;color:var(--ink);font-size:24px}.content{padding:52px 0}.templates{padding-top:26px;border-top:1px solid var(--line)}.section-heading{display:flex;align-items:baseline;gap:10px;margin-bottom:20px}.section-heading h2{font-size:27px;margin:0}.section-heading span{font-size:14px;color:var(--muted)}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}.card{overflow:hidden;border:1px solid var(--line);border-radius:8px;background:#fff}.card img{display:block;width:100%;height:280px;object-fit:contain;background:#eef1f5;padding:14px}.card-body{padding:13px 14px 15px}.category{display:inline-block;color:#087e8b;font-size:12px;font-weight:700;margin-bottom:5px}.card h3{font-size:15px;line-height:1.4;margin:0 0 10px}.download{font-size:13px;font-weight:700}@media(max-width:800px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hero h1{font-size:38px}}@media(max-width:520px){.wrap{width:min(100% - 28px,1160px)}.nav .wrap{align-items:flex-start;flex-direction:column}.grid{grid-template-columns:1fr}.card img{height:330px}.stats{gap:16px;flex-wrap:wrap}}
</style></head><body><nav class="nav"><div class="wrap"><a class="brand" href="../">WonderCV Word 简历模板</a><a href="${wondercvUrl}">在线制作简历 →</a></div></nav><header class="hero"><div class="wrap"><div class="eyebrow">WORD RESUME TEMPLATES</div><h1>可编辑的 Word 简历模板</h1><p>精选 ${items.length} 套 DOCX 模板，覆盖常见求职、校招、行业和英文简历场景。下载后可用 Word 或 WPS 修改。</p><a class="cta" href="${wondercvUrl}">进入 WonderCV 简历模板</a><div class="stats"><div><strong>${items.length}</strong>套精选模板</div><div><strong>${groups.size}</strong>个使用场景</div><div><strong>DOCX</strong>Word / WPS</div></div></div></header><main class="content wrap">${templateSection}</main></body></html>`;
  await fs.writeFile(path.join(docsRoot, "index.html"), html);
  const rootHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0; url=./word-templates/"><title>WonderCV 简历模板库</title><link rel="canonical" href="https://wondercv-com.github.io/resume-templates/word-templates/"></head><body><p><a href="./word-templates/">进入 WonderCV Word 简历模板库</a></p></body></html>`;
  await fs.writeFile(path.join(root, "docs", "index.html"), rootHtml);
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
