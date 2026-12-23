import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "web3galactic");
const tagArg = (process.argv[2] || "v0").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
if (!tagArg) {
  console.error("Invalid archive tag.");
  process.exit(1);
}

const upperTag = tagArg.toUpperCase();
const versionId = `galactic-${tagArg}-archive`;

const htmlPath = path.join(SRC, "index.html");
let html = fs.readFileSync(htmlPath, "utf8");

// Derive archive title
const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
const baseTitle = titleMatch ? titleMatch[1].trim() : `Galactic — ${upperTag}`;
const replacedTitle = tagArg === "v0"
  ? "Galactic — V0 · Prototype Pont Stellaire (Archive)"
  : (baseTitle.endsWith("(Archive)") ? baseTitle : `${baseTitle} (Archive)`);

// Inline CSS (web3galactic/css/galactic.css)
const cssMatch = html.match(/<link\s+rel="stylesheet"\s+href="(css\/[^"]+)"\s*\/?>/);
if (cssMatch) {
  const cssFile = path.join(SRC, cssMatch[1]);
  const cssContent = fs.readFileSync(cssFile, "utf8");
  html = html.replace(cssMatch[0], () => `<style>\n${cssContent}\n  </style>`);
} else {
  console.warn("Warning: no local stylesheet link found to inline.");
}

// Point manifest.json to parent directory
html = html.replace(
  /<link\s+rel="manifest"\s+href="manifest\.json"\s*\/?>/,
  () => `<link rel="manifest" href="../manifest.json" />`
);

// Update <title> and stage aria-label
html = html.replace(
  /<title>[\s\S]*?<\/title>/,
  () => `<title>${replacedTitle}</title>`
);
html = html.replace(
  /aria-label="Galactic V[^"]*"/,
  () => `aria-label="Galactic ${upperTag}"`
);

// Inline all local <script src="js/..."></script>
html = html.replace(/<script\s+src="(js\/[^"]+)"><\/script>/g, (_full, rel) => {
  const jsFile = path.join(SRC, rel);
  if (!fs.existsSync(jsFile)) {
    throw new Error(`Missing script referenced by index.html: ${rel}`);
  }
  const jsContent = fs.readFileSync(jsFile, "utf8").replace(/<\/script>/gi, "<\\/script>");
  return `<script>/* ${rel} */\n${jsContent}\n  </script>`;
});

// Tag the version loader with the frozen archive ID
html = html.replace(
  /s\.dataset\.versionId\s*=\s*["'][^"']+["'];/,
  () => `s.dataset.versionId = "${versionId}";`
);

const outDir = path.join(SRC, "archive");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `${tagArg}.html`);
fs.writeFileSync(outFile, html, "utf8");

console.log(`Archived Galactic ${upperTag} -> ${path.relative(ROOT, outFile)} (${Math.round(Buffer.byteLength(html, "utf8") / 1024)} Ko, versionId="${versionId}")`);
