import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "web2ssa");
const DEST = path.join(ROOT, "export_v7_ghpages");

const FILES = [
  "index.html",
  "manifest.json",
  "sw.js",
  "versions.js",
  "css/v7.css",
  "js/glyphs.js",
  "js/audio.js",
  "js/lore-full.js",
  "js/data-demo.js",
  "js/card-art.js",
  "js/engine.js",
  "js/renderer.js",
  "js/ui.js"
];

fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST, { recursive: true });
fs.writeFileSync(path.join(DEST, ".nojekyll"), "", "utf8");
fs.writeFileSync(path.join(DEST, ".gdignore"), "", "utf8");

for (const rel of FILES) {
  const from = path.join(SRC, rel);
  const to = path.join(DEST, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

const archiveSrc = path.join(SRC, "archive");
const archiveDest = path.join(DEST, "archive");
let archiveCount = 0;
if (fs.existsSync(archiveSrc)) {
  fs.cpSync(archiveSrc, archiveDest, { recursive: true });
  archiveCount = fs.readdirSync(archiveDest).filter((f) => f.endsWith(".html")).length;
}

const assetsSrc = path.join(SRC, "assets");
const assetsDest = path.join(DEST, "assets");
let assetCount = 0;
if (fs.existsSync(assetsSrc)) {
  fs.cpSync(assetsSrc, assetsDest, {
    recursive: true,
    filter: (src) => !src.endsWith(".import")
  });
  const countFiles = (dir) => {
    let n = 0;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) n += countFiles(p);
      else n += 1;
    }
    return n;
  };
  assetCount = countFiles(assetsDest);
}

const readme = [
  "# SSSA V4 — Export GitHub Pages",
  "",
  `Dossier autonome généré depuis \`web2ssa/\` (zéro dépendance, ${archiveCount} archive(s) HTML, ${assetCount} illustrations WebP légères « Weird Exo-Biologie » avec fallback vectoriel).`,
  "Copiez le **contenu** de ce dossier dans le dépôt GitHub Pages (via GitHub Desktop) puis poussez sur `main`.",
  "",
  "Pour archiver une version figée (ex. `v2`) :",
  "```bash",
  "node web2ssa/scripts/archive-version.mjs v2",
  "```",
  "",
  "Pour régénérer cet export après une modification de `web2ssa/` :",
  "```bash",
  "node web2ssa/scripts/sync-export.mjs",
  "```",
  ""
].join("\n");
fs.writeFileSync(path.join(DEST, "README.md"), readme, "utf8");

console.log(`Exported ${FILES.length} static files + ${archiveCount} archive(s) + ${assetCount} assets + .nojekyll to export_v7_ghpages/`);
