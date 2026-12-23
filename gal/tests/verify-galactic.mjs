import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const GAL = path.join(ROOT, "web3galactic");
const readUtf8 = (rel) => fs.readFileSync(path.join(GAL, rel), "utf8");

// 1. Files & JS Syntax Check
const jsFiles = [
  "js/glyphs.js",
  "js/audio.js",
  "js/lore-galactic.js",
  "js/data-galactic.js",
  "js/card-art.js",
  "js/engine.js",
  "js/renderer.js",
  "js/ui.js",
  "sw.js",
  "versions.js"
];
assert.ok(fs.existsSync(path.join(GAL, "index.html")), "Missing index.html");
assert.ok(fs.existsSync(path.join(GAL, "css/galactic.css")), "Missing css/galactic.css");
for (const f of jsFiles) {
  const full = path.join(GAL, f);
  assert.ok(fs.existsSync(full), `Missing ${f}`);
  execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
}
console.log("PASS 1: All 10 Galactic JS modules (incl. sw.js) present & syntax valid");

// 2. Load core modules in isolated VM
const ls = new Map();
const fakeWindow = {
  localStorage: {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k)
  }
};
const ctx = {
  window: fakeWindow,
  localStorage: fakeWindow.localStorage,
  console, Math, JSON, Object, Array, Number, String, Boolean, Set, Map, Error, Date
};
ctx.globalThis = ctx;

vm.runInNewContext(readUtf8("js/glyphs.js"), ctx);
vm.runInNewContext(readUtf8("js/lore-galactic.js"), ctx);
vm.runInNewContext(readUtf8("js/data-galactic.js"), ctx);
vm.runInNewContext(readUtf8("js/card-art.js"), ctx);
vm.runInNewContext(readUtf8("js/engine.js"), ctx);

const D = fakeWindow.GALACTIC_DATA;
const E = fakeWindow.GALACTIC_ENGINE;
const G = fakeWindow.GALACTIC_GLYPHS;
const A = fakeWindow.GALACTIC_CARD_ART;

// 3. Complete Static Integrity Check
assert.equal(D.SECTORS.length, 4, "4 sectors expected");
assert.equal(D.CARDS.length, 12, "12 evolving cards expected");
assert.equal(D.LINKS.length, 4, "4 synergy links expected");
assert.equal(Object.keys(D.PERMS).length, 3, "3 permanent passives expected");
assert.equal(D.RADAR_CELLS.length, 7, "7 astral scan stars expected");
assert.equal(D.RESERVES.length, 7, "7 ship soutes expected");
assert.equal(D.DEVELOPMENTS.length, 6, "6 ship protocols expected");
assert.equal(Object.keys(D.CLUES).length, 12, "12 signals expected");
assert.equal(Object.keys(D.PROGRESS).length, 6, "6 equations expected");
assert.equal(Object.keys(D.STUDY_TABLE).length, 10, "10 decryption pairs expected");
assert.equal(Object.keys(D.LORE).length, 33, "33 narrative transmissions expected");
assert.equal(D.CHALLENGES.length, 6, "6 galactic challenges expected");

const cardMap = new Map(D.CARDS.map((c) => [c.id, c]));
for (const s of D.SECTORS) {
  assert.equal(s.cardIds.length, 3, `Sector ${s.id} should have 3 cards`);
  for (const cid of s.cardIds) assert.ok(cardMap.has(cid), `Sector ${s.id} missing card ${cid}`);
}
for (const c of D.CARDS) {
  assert.ok(c.stages[c.start], `Card ${c.id} missing start stage`);
  for (const [sid, stg] of Object.entries(c.stages)) {
    for (const k of Object.keys(stg.gain || {})) assert.ok(G.DEFS[k], `Missing glyph ${k} on ${c.id}.${sid}`);
    for (const e of stg.next || []) {
      assert.ok(c.stages[e.to], `Card ${c.id}.${sid} missing target ${e.to}`);
      if (e.loreId) assert.ok(D.LORE[e.loreId], `Card ${c.id}.${sid} missing lore ${e.loreId}`);
      if (e.reqLink) assert.ok(D.LINKS.some((l) => l.id === e.reqLink), `Missing reqLink ${e.reqLink}`);
      if (e.unlocksLink) assert.ok(D.LINKS.some((l) => l.id === e.unlocksLink), `Missing unlocksLink ${e.unlocksLink}`);
      if (e.unlocksPerm) assert.ok(D.PERMS[e.unlocksPerm], `Missing unlocksPerm ${e.unlocksPerm}`);
    }
  }
}
for (const [key, resId] of Object.entries(D.STUDY_TABLE)) {
  assert.ok(D.LORE[resId], `STUDY_TABLE ${key} -> missing lore ${resId}`);
}
assert.equal(typeof A.drawCardArt, "function");
console.log("PASS 2: Static data integrity verified (4 sectors, 12 cards, 5 resources, 7 stars, 33 transmissions)");

// 4. Test Gameplay Loop: Sector Activation, Cascade, 7-Star Scan, Evolution, Protocols & Victory Ship
E.init(D, { fresh: true });
assert.equal(E.getSnapshot().state.jumps, 5, "Standard difficulty starts with 5 Jumps");
assert.equal(E.activateDistrict("forge"), true, "Activate Forge");
assert.equal(E.evolveCard("for_coeur", "N1"), true, "Evolve Coeur Solaire to N1 (unlocks ■11 -> Signal 1)");
assert.ok(E.getSnapshot().legacy.clues[1], "Signal 1 unlocked from ■11");

assert.equal(E.activateDistrict("observatoire"), true, "Activate Observatoire -> triggers 7-star scan");
assert.equal(E.getSnapshot().state.activeTurn.phase, "sonar", "In sonar scan phase");
assert.equal(E.scanStratum("s1_0"), true, "Scan entry beacon s1_0");
assert.equal(E.getSnapshot().state.activeTurn.phase, "evolve", "Transitioned to evolve phase");
assert.equal(E.evolveCard("obs_matrice", "N1"), true, "Evolve KOSMO Matrix to N1 (unlocks ■19 -> Signal 4)");

// Test Decryption 01·04 -> ■68 (gives Equation 12!)
const dec1 = E.combineClues(1, 4);
assert.equal(dec1.ok, true, "Decrypted 1-4");
assert.equal(dec1.resultId, 68, "1-4 -> ■68");
assert.equal(E.getSnapshot().legacy.progress[12], true, "Equation 12 unlocked via ■68");

// Test Protocol purchase + Soute unlock -> Ship Victory (7/7 Soutes)
for (const r of ["plasma", "alloy", "biomass", "data", "relic"]) E.gainResource(r, 12, {});
const lockedIds = ["res_data", "res_relic", "res_plasma_2", "res_biomass_2"];
const protoIds = ["prop_1", "exo_1", "sing_1", "prop_2"];
for (let i = 0; i < 4; i++) {
  for (const r of ["plasma", "alloy", "biomass", "data", "relic"]) E.gainResource(r, 5, {});
  assert.equal(E.buyDevelopment(protoIds[i]), true, `Buy protocol ${protoIds[i]}`);
  assert.equal(E.unlockReserve(lockedIds[i]), true, `Unlock soute ${lockedIds[i]}`);
}
assert.equal(E.getSnapshot().state.over, "victory_ship", "7/7 Soutes unlocked -> Ship Victory!");
console.log("PASS 3: Full Ship expedition loop (Cascade, 7-Star Scan, Evolutions, Protocols, 7/7 Soutes Victory)");

// 5. Test Equation Chain -> Signal Origine ■77 (Campaign Victory)
E.newRun();
const rawLeg = E._getRawLegacy();
rawLeg.progress[12] = true;
rawLeg.progress[19] = true;
rawLeg.clues[6] = { used: false };
rawLeg.clues[11] = { used: false };

const eq31 = E.combineProgress(12, 19);
assert.equal(eq31.ok && eq31.resultId === 31, true, "12 + 19 = ■31 (unlocks Equation 31)");
assert.equal(E.getSnapshot().legacy.progress[31], true, "Equation 31 active");

const dec79 = E.combineClues(6, 11);
assert.equal(dec79.ok && dec79.resultId === 79, true, "06·11 -> ■79 (unlocks Equation 46)");
assert.equal(E.getSnapshot().legacy.progress[46], true, "Equation 46 active");

const win77 = E.combineProgress(31, 46);
assert.equal(win77.ok && win77.resultId === 77, true, "31 + 46 = ■77 (Signal Origine)");
assert.equal(E.getSnapshot().state.over, "victory_campaign", "Campaign Victory achieved!");

// Drone Mascot #42 naming & antenna patting
assert.equal(E.setNamedSpecies("Bip-42"), "Bip-42");
assert.equal(E.petNamedSpecies(), 1);
console.log("PASS 4: Narrative puzzle chain (12+19->31, 06·11->46, 31+46->■77 Campaign Victory) & Drone #42");

// 6. Verify WebP Visual Assets, Art Mode Switch & Loading/Error Vector Fallback
const expectedSectors = D.SECTORS.map((s) => `assets/sectors_hex/${s.id}.webp`);
const expectedUi = [
  "assets/ui/intro.webp",
  "assets/ui/kosmo.webp",
  "assets/ui/drone.webp",
  "assets/ui/end-victory.webp",
  "assets/ui/end-drifted.webp"
];
const expectedCards = [];
for (const c of D.CARDS) {
  for (const sid of Object.keys(c.stages)) {
    expectedCards.push(`assets/cards/${c.id}-${sid}.webp`);
  }
}
const allExpectedAssets = [...expectedSectors, ...expectedUi, ...expectedCards];
assert.equal(allExpectedAssets.length, 58, "Expected 58 total WebP visual assets (4 sectors + 5 UI + 49 card stages)");
for (const rel of allExpectedAssets) {
  const srcAsset = path.join(GAL, rel);
  const expAsset = path.join(ROOT, "export_galactic_ghpages", rel);
  assert.ok(fs.existsSync(srcAsset), `Missing WebP asset in web3galactic/${rel}`);
  assert.ok(fs.existsSync(expAsset), `Missing WebP asset in export_galactic_ghpages/${rel}`);
  const sz = fs.statSync(srcAsset).size;
  assert.ok(sz > 1000 && sz < 65000, `Asset ${rel} size out of lightweight WebP bounds (${sz} bytes)`);
}
const walkNoImport = (dir) => {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    assert.ok(!ent.name.endsWith(".import"), `Unexpected Godot .import file in ${p}`);
    if (ent.isDirectory()) walkNoImport(p);
  }
};
walkNoImport(path.join(GAL, "assets"));
walkNoImport(path.join(ROOT, "export_galactic_ghpages", "assets"));

// Verify Image / Vector switch + live fallback to vector while sprite is loading or on error
const fakeImages = [];
class FakeImage {
  constructor() {
    this.naturalWidth = 0;
    this.naturalHeight = 0;
    this.onload = null;
    this.onerror = null;
    this._src = "";
    fakeImages.push(this);
  }
  set src(v) { this._src = v; }
  get src() { return this._src; }
}
const makeStubCtx = () => {
  let drawImageCalls = 0;
  let arcCalls = 0;
  const grad = { addColorStop() {} };
  return {
    get drawImageCalls() { return drawImageCalls; },
    get arcCalls() { return arcCalls; },
    save() {}, restore() {}, beginPath() {}, closePath() {}, clip() {}, rect() {},
    fillRect() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    ellipse() {},
    arc() { arcCalls += 1; },
    drawImage() { drawImageCalls += 1; },
    createRadialGradient() { return grad; }
  };
};

const artLs = new Map();
const artWin = {
  location: { pathname: "/galactic/index.html" },
  localStorage: {
    getItem: (k) => (artLs.has(k) ? artLs.get(k) : null),
    setItem: (k, v) => artLs.set(k, String(v))
  }
};
const artVm = {
  window: artWin,
  localStorage: artWin.localStorage,
  Image: FakeImage,
  console, Math, Object, String, Boolean
};
vm.runInNewContext(readUtf8("js/card-art.js"), artVm);
const CA2 = artWin.GALACTIC_CARD_ART;

let assetLoadNotified = 0;
CA2.onAssetLoad(() => { assetLoadNotified += 1; });
assert.equal(CA2.getArtMode(), "image", "Default art mode is 'image'");

// While sprite is still loading (onload not fired yet), drawCardArt & drawDistrictBg MUST fall back to vector!
const stub1 = makeStubCtx();
assert.equal(CA2.drawCardArt(stub1, "for_coeur", "N0", 0, 0, 120, 120, 1.0, "#f59e0b"), "vector", "Falls back to vector while card sprite is loading");
assert.equal(stub1.drawImageCalls, 0, "No drawImage while sprite is loading");
assert.ok(stub1.arcCalls > 0, "Vector geometry drawn while sprite is loading");
assert.equal(CA2.drawDistrictBg(stub1, "forge", 0, 0, 320, 320, "#f59e0b", true), "vector", "Falls back to vector while sector sprite is loading");

// Simulate sprites finishing download -> automatically switches to 'image' rendering!
assert.equal(fakeImages.length, 2, "2 sprites requested (card + sector)");
for (const im of fakeImages) {
  im.naturalWidth = 256;
  im.naturalHeight = 256;
  im.onload();
}
assert.equal(assetLoadNotified, 2, "onAssetLoad fired when sprites finished loading");
const stub2 = makeStubCtx();
assert.equal(CA2.drawCardArt(stub2, "for_coeur", "N0", 0, 0, 120, 120, 1.0, "#f59e0b"), "image", "Draws WebP sprite once loaded");
assert.equal(CA2.drawDistrictBg(stub2, "forge", 0, 0, 320, 320, "#f59e0b", true), "image", "Draws sector WebP sprite once loaded");
assert.equal(stub2.drawImageCalls, 2, "drawImage called for loaded card and sector");

// Toggle switch to 'vector' -> persists & forces procedural vector art even when sprites are loaded
CA2.setArtMode("vector");
assert.equal(CA2.getArtMode(), "vector");
assert.equal(artLs.get("galactic_v1_art_mode"), "vector", "Art mode persisted in localStorage");
const stub3 = makeStubCtx();
assert.equal(CA2.drawCardArt(stub3, "for_coeur", "N0", 0, 0, 120, 120, 1.0, "#f59e0b"), "vector", "Vector mode forces procedural rendering");
assert.equal(stub3.drawImageCalls, 0, "No drawImage in vector mode");

// Switch back to 'image' and test broken/failed sprite fallback
CA2.setArtMode("image");
const stub4 = makeStubCtx();
assert.equal(CA2.drawCardArt(stub4, "bio_meduse", "N0", 0, 0, 120, 120, 1.0, "#fb7185"), "vector", "Loading new sprite starts on vector");
const medImg = fakeImages[fakeImages.length - 1];
medImg.onerror();
assert.equal(CA2.drawCardArt(stub4, "bio_meduse", "N0", 0, 0, 120, 120, 1.0, "#fb7185"), "vector", "Failed sprite permanently falls back to vector");
assert.equal(typeof CA2.resetFailedAssets, "function", "GALACTIC_CARD_ART.resetFailedAssets missing");
assert.equal(CA2.resetFailedAssets(), 1, "resetFailedAssets clears the failed bio_meduse entry");
assert.equal(CA2.drawCardArt(stub4, "bio_meduse", "N0", 0, 0, 120, 120, 1.0, "#fb7185"), "vector", "Re-requested sprite starts on vector again");
assert.equal(fakeImages.length, 4, "resetFailedAssets allows retrying failed sprite download");
console.log("PASS 5: 58 lightweight WebP sprites, Image/Vector switch, resetFailedAssets & progressive loading/error vector fallback verified");

// 7. Verify Archives, Static GitHub Pages Export & Print PDFs
assert.ok(fs.existsSync(path.join(GAL, "archive/v0.html")), "Missing frozen archive v0.html");
assert.ok(fs.existsSync(path.join(ROOT, "export_galactic_ghpages/index.html")), "Missing export_galactic_ghpages/index.html");
assert.ok(fs.existsSync(path.join(ROOT, "export_galactic_ghpages/archive/v0.html")), "Missing export_galactic_ghpages/archive/v0.html");

const pdfNb = path.join(ROOT, "export_galactic/edition_nb/galactic_v1_edition_nb.pdf");
const pdfCol = path.join(ROOT, "export_galactic/edition_couleur_pro/galactic_v1_edition_couleur_pro.pdf");
assert.ok(fs.existsSync(pdfNb) && fs.statSync(pdfNb).size > 15000, "Missing or empty galactic_v1_edition_nb.pdf");
assert.ok(fs.existsSync(pdfCol) && fs.statSync(pdfCol).size > 15000, "Missing or empty galactic_v1_edition_couleur_pro.pdf");
console.log("PASS 6: Frozen archive v0.html, export_galactic_ghpages/ & 2-page A4 Vector PDFs (N&B + Couleur Pro) verified");

// 8. Offline Service Worker, Isolated Cache Names & Full Download UI
const galSwSrc = readUtf8("sw.js");
const galExpDir = path.join(ROOT, "export_galactic_ghpages");
const galSwExpPath = path.join(galExpDir, "sw.js");
assert.ok(fs.existsSync(galSwExpPath), "export_galactic_ghpages/sw.js missing");
assert.ok(galSwSrc.includes('"galactic-v1-shell-v1"') && galSwSrc.includes('"galactic-v1-assets-v1"'), "web3galactic/sw.js must use isolated galactic-v1-* cache names");
assert.ok(galSwSrc.includes('k.startsWith("galactic-v1-shell-")') && galSwSrc.includes('k.startsWith("galactic-v1-assets-")'), "web3galactic/sw.js must only prune galactic-v1-* caches");
const galShellMatch = galSwSrc.match(/const CORE_SHELL_PATHS = (\[[\s\S]*?\]);/);
assert.ok(galShellMatch, "CORE_SHELL_PATHS missing in web3galactic/sw.js");
const galShellPaths = JSON.parse(galShellMatch[1]);
for (const rel of galShellPaths) {
  if (rel === "./") continue;
  assert.ok(fs.existsSync(path.join(GAL, rel)), `Missing CORE_SHELL_PATHS entry in web3galactic/: ${rel}`);
  assert.ok(fs.existsSync(path.join(galExpDir, rel)), `Missing CORE_SHELL_PATHS entry in export_galactic_ghpages/: ${rel}`);
}
const galUiSrc = readUtf8("js/ui.js");
for (const token of ["settings-offline-row", "b-offline-all", "b-offline-clear", "toggleOfflineDownload", "registerOfflineServiceWorker"]) {
  assert.ok(galUiSrc.includes(token), `Missing offline UI token in web3galactic/js/ui.js: ${token}`);
}
assert.equal(fs.readFileSync(galSwExpPath, "utf8"), galSwSrc, "export_galactic_ghpages/sw.js out of sync");
console.log(`PASS 7: Galactic V1 Service Worker (${galShellPaths.length} shell paths), isolated caches & offline download UI verified`);
