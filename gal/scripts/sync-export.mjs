import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "web3galactic");
const DEST = path.join(ROOT, "export_galactic_ghpages");

const FILES = [
  "index.html",
  "manifest.json",
  "sw.js",
  "versions.js",
  "css/galactic.css",
  "js/glyphs.js",
  "js/audio.js",
  "js/lore-galactic.js",
  "js/data-galactic.js",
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
  "# Galactic V1 — Export Statique GitHub Pages",
  "",
  `Dossier autonome généré depuis \`web3galactic/\` (zéro dépendance, ${archiveCount} archive(s) HTML, ${assetCount} illustrations WebP légères Nano Banana avec switch & fallback vectoriel procédural 60 FPS).`,
  "Copiez le **contenu** de ce dossier dans un dépôt GitHub Pages dédié (ou servez-le sur `/galactic/` via le Master Server Godot).",
  "",
  "Pour figer une archive autonome (ex. `v1`) :",
  "```bash",
  "node web3galactic/scripts/archive-version.mjs v1",
  "```",
  "",
  "Pour régénérer cet export après une modification de `web3galactic/` :",
  "```bash",
  "node web3galactic/scripts/sync-export.mjs",
  "```",
  ""
].join("\n");
fs.writeFileSync(path.join(DEST, "README.md"), readme, "utf8");

console.log(`Exported ${FILES.length} static files + ${archiveCount} archive(s) + ${assetCount} assets + .nojekyll to export_galactic_ghpages/`);
