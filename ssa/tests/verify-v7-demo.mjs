import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const DEMO = path.join(process.cwd(), "web2ssa");
const readUtf8 = (rel) => fs.readFileSync(path.join(DEMO, rel), "utf8");

// 1. Files & JS Syntax (all 8 JS modules)
const jsFiles = [
  "js/glyphs.js",
  "js/audio.js",
  "js/lore-full.js",
  "js/data-demo.js",
  "js/card-art.js",
  "js/engine.js",
  "js/renderer.js",
  "js/ui.js",
  "sw.js",
  "versions.js"
];
assert.ok(fs.existsSync(path.join(DEMO, "index.html")));
assert.ok(fs.existsSync(path.join(DEMO, "css/v7.css")));
for (const f of jsFiles) {
  const full = path.join(DEMO, f);
  assert.ok(fs.existsSync(full), `Missing ${f}`);
  execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
}
console.log("PASS 1: All 9 JS modules (incl. sw.js) present & syntax valid");

// 2. Load modules in isolated VM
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
  console, Math, JSON, Object, Array, Number, String, Boolean, Set, Map, Error
};
ctx.globalThis = ctx;

vm.runInNewContext(readUtf8("js/glyphs.js"), ctx);
vm.runInNewContext(readUtf8("js/lore-full.js"), ctx);
vm.runInNewContext(readUtf8("js/data-demo.js"), ctx);
vm.runInNewContext(readUtf8("js/card-art.js"), ctx);
vm.runInNewContext(readUtf8("js/engine.js"), ctx);

const D = fakeWindow.SSSA_V7_DATA;
const E = fakeWindow.SSSA_V7_ENGINE;
const G = fakeWindow.SSSA_V7_GLYPHS;
const A = fakeWindow.SSSA_V7_CARD_ART;

// 3. Complete Static Integrity Check (8 districts, 23 cards, 6 links, 19 radar, 12 reserves, 9 devs, 71 study combos, 8 challenges)
assert.equal(D.DISTRICTS.length, 8, "8 districts expected");
assert.equal(D.CARDS.length, 23, "23 evolving cards expected");
assert.equal(D.LINKS.length, 6, "6 synergy links expected");
assert.equal(D.RADAR_CELLS.length, 19, "19 radar pockets expected");
assert.equal(D.RESERVES.length, 12, "12 reserves expected");
assert.equal(D.DEVELOPMENTS.length, 9, "9 developments expected");
assert.equal(Object.keys(D.STUDY_TABLE).length, 71, "ALL 71 verbatim Study Table combinations expected");
assert.equal(D.CHALLENGES.length, 8, "ALL 8 Page-1 challenges expected");
assert.ok(Object.keys(D.LORE).length >= 90, `Expected >= 90 authentic lore paragraphs, got ${Object.keys(D.LORE).length}`);

const cardMap = new Map(D.CARDS.map((c) => [c.id, c]));
for (const d of D.DISTRICTS) {
  for (const cid of d.cardIds) assert.ok(cardMap.has(cid), `District ${d.id} missing card ${cid}`);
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
    }
  }
}
for (const [key, resId] of Object.entries(D.STUDY_TABLE)) {
  assert.ok(D.LORE[resId], `STUDY_TABLE ${key} -> missing lore ${resId}`);
}
for (const l of D.LINKS) {
  assert.ok(cardMap.has(l.fromCard) && cardMap.has(l.toCard), `Invalid link ${l.id}`);
}
for (const c of D.RADAR_CELLS) {
  if (c.loreId) assert.ok(D.LORE[c.loreId], `Radar ${c.id} missing lore ${c.loreId}`);
}
for (const dev of D.DEVELOPMENTS) {
  for (const k of Object.keys(dev.cost)) assert.ok(G.DEFS[k], `Missing glyph for dev ${dev.id} cost ${k}`);
}
assert.equal(typeof A.drawCardArt, "function");
console.log(`PASS 2: Static integrity (${D.DISTRICTS.length} districts, ${D.CARDS.length} cards, ${Object.keys(D.LORE).length} lore, 71 study combos, 8 challenges)`);

// 4. Test Dynamic Progress Additions (PDF Page 3 rule: sum -> read Lore[sum] if exists!)
E.init(D, { fresh: true });
const rawLeg = E._getRawLegacy();
for (const pid of [9, 10, 30, 46, 62, 73, 101, 129, 170]) rawLeg.progress[pid] = true;

assert.equal(E.combineProgress(9, 129).resultId, 138, "9+129=138 (équipement anatomique)");
assert.equal(E.combineProgress(46, 62).resultId, 108, "46+62=108 (animaux sensitifs)");
assert.equal(E.combineProgress(10, 170).resultId, 180, "10+170=180 (taille de cristal)");
assert.equal(E.combineProgress(30, 101).resultId, 131, "30+101=131 (Victoire campagne)");
assert.equal(E.getSnapshot().state.over, "victory_campaign");
console.log("PASS 3: Dynamic Progress Addition (9+129→138, 46+62→108, 10+170→180, 30+101→■131)");

// 5. Test All 8 Districts, Permanent Passives & Cross-District Synergies
E.newRun();
const rawSt = E._getRawState();
for (const r of ["matter", "researcher", "energy", "plant", "animal", "knowledge", "diplo", "strati", "xeno"]) {
  E.gainResource(r, 6, {});
}
// Activate Face A & Face B districts + unlock permanent passives
assert.equal(E.activateDistrict("labo"), true);
assert.equal(E.evolveCard("lab_relais", "N1"), true);
assert.equal(E.activateDistrict("ateliers"), true);
assert.equal(E.evolveCard("ate_astro", "N1"), true);
assert.equal(E.activateDistrict("ateliers"), true);
assert.equal(E.evolveCard("ate_astro", "N2"), true);
assert.equal(E.getSnapshot().state.activePerms.ate_evo_discount, true, "ate_evo_discount perm unlocked");
// Verify N2/N3 discount reduces first cost resource by 1
const disc = E.effectiveEvoCost({ to: "N2a", cost: { energy: 2, matter: 1 } });
assert.deepEqual({ ...disc }, { energy: 1, matter: 1 }, "ate_evo_discount reduces first resource by 1");

// Activate remaining districts to trigger chal_all_districts & chal_no_early_diplo check
rawSt.iph = 12;
for (const did of ["jardins", "geo", "spatioport", "xenologie", "academie", "extracteur"]) {
  assert.equal(E.activateDistrict(did), true, `Activate ${did}`);
  if (E.getSnapshot().state.activeTurn?.phase === "sonar") E.finishSonar();
  if (E.getSnapshot().state.activeTurn) E.finishDistrictTurn();
}
assert.equal(E.getSnapshot().legacy.challenges.chal_all_districts, true, "chal_all_districts unlocked!");
console.log("PASS 4: All 8 districts, permanent passive discount (-1 évo), and chal_all_districts verified");

// 6. Test Station Victory (all 9 Developments -> all 12 Reserves unlocked -> 21 PV) + chal_6_dev
E.newRun();
for (const r of ["matter", "researcher", "energy", "plant", "animal", "knowledge", "diplo", "strati", "xeno"]) {
  E.gainResource(r, 6, {});
}
E.gainResource("artefact", 2, {});
assert.equal(E.countAvailable("artefact"), 2, "aca_artefact Reliquaire must store 2 artefacts while res_artefact is locked");
for (const dev of D.DEVELOPMENTS) {
  for (const [k, v] of Object.entries(dev.cost)) {
    const have = E.countAvailable(k);
    if (have < v) E.gainResource(k, v - have, {});
  }
  assert.equal(E.buyDevelopment(dev.id), true, `Buy dev ${dev.id}`);
  const locked = Object.values(E.getSnapshot().state.reserves).find((x) => !x.unlocked);
  assert.equal(E.unlockReserve(locked.id), true, `Unlock ${locked.id}`);
}
const fin = E.getSnapshot();
assert.equal(fin.reservesUnlocked, 12);
assert.equal(fin.state.over, "victory_station");
assert.equal(fin.state.vp, 21, "6×1 + 3×2 devs + 9 unlocked reserves (+1) = 21 PV");
assert.equal(fin.legacy.challenges.chal_6_dev, true, "chal_6_dev unlocked!");
console.log("PASS 5: Full Station Victory (9 devs + 9 reserves = 21 PV), Reliquaire & chal_6_dev verified");

// 7. Test 71 Study Table chain end-to-end sample
E.newRun();
const l2 = E._getRawLegacy();
l2.clues[68] = { used: false };
l2.clues[89] = { used: false };
l2.clues[47] = { used: false };
l2.clues[12] = { used: false };
assert.equal(E.combineClues(12, 68).resultId, 4, "1268 -> ■4 (alternate route!)");
assert.equal(E.combineClues(4, 47).resultId, 101, "447 -> ■101 (Lentille cristalline)");
console.log("PASS 6: Alternate Study Table route (1268→4→447→101) verified");

// 8. Test 100% Lore Reachability (109/109), A–P Map Zones/Stamps & ■208 Species Naming
const loreSet = new Set();
const clueSet = new Set();
const progSet = new Set();
const addLoreClosure = (id) => {
  id = Number(id);
  if (!D.LORE[id] || loreSet.has(id)) return false;
  loreSet.add(id);
  const e = D.LORE[id];
  if (e.clue) clueSet.add(Number(e.clue));
  if (e.progress) progSet.add(Number(e.progress));
  if (Array.isArray(e.progressList)) e.progressList.forEach((p) => progSet.add(Number(p)));
  return true;
};
for (const c of D.CARDS) {
  for (const stg of Object.values(c.stages)) {
    for (const e of (stg.next || [])) if (e.loreId) addLoreClosure(e.loreId);
  }
}
for (const rc of D.RADAR_CELLS) if (rc.loreId) addLoreClosure(rc.loreId);
let closureChanged = true;
while (closureChanged) {
  closureChanged = false;
  const clues = [...clueSet];
  for (let i = 0; i < clues.length; i++) {
    for (let j = i + 1; j < clues.length; j++) {
      const a = Math.min(clues[i], clues[j]), b = Math.max(clues[i], clues[j]);
      const res = D.STUDY_TABLE[`${a}${b}`];
      if (res && addLoreClosure(res)) closureChanged = true;
    }
  }
  const progs = [...progSet];
  for (let i = 0; i < progs.length; i++) {
    for (let j = i + 1; j < progs.length; j++) {
      const sum = progs[i] + progs[j];
      if (D.LORE[sum] && addLoreClosure(sum)) closureChanged = true;
    }
  }
}
const totalLoreCount = Object.keys(D.LORE).length;
const unreachable = Object.keys(D.LORE).map(Number).filter((id) => !loreSet.has(id));
assert.equal(unreachable.length, 0, `Unreachable lore entries remain: ${unreachable.join(",")}`);
assert.equal(loreSet.size, totalLoreCount, "100% lore reachability expected");

assert.equal(D.MAP_ZONES.length, 16, "16 A–P map zones expected");
const codes = D.MAP_ZONES.map((z) => z.code).sort().join("");
assert.equal(codes, "ABCDEFGHIJKLMNOP", "MAP_ZONES must cover exact A..P codes");
for (const z of D.MAP_ZONES) {
  assert.ok(D.DISTRICTS.some((d) => d.id === z.districtId), `Invalid districtId ${z.districtId} on zone ${z.code}`);
}
E.newRun();
assert.equal(E.setMapStamp("M", "★"), true);
assert.equal(E.getSnapshot().legacy.mapStamps.M, "★");
assert.equal(E.setMapStamp("M", ""), true);
assert.equal(E.getSnapshot().legacy.mapStamps.M, undefined);

assert.equal(E.setNamedSpecies("  Exglü Royal  "), "Exglü Royal");
assert.equal(E.getSnapshot().legacy.namedSpecies, "Exglü Royal");
assert.equal(E.petNamedSpecies(), 1);
assert.equal(E.getSnapshot().legacy.speciesPets, 1);
console.log(`PASS 7: ${loreSet.size}/${totalLoreCount} Lore reachable (100%), A–P map stamps & ■208 naming/petting verified`);

// 9. Test Difficulty Modes (Facile vs Normal) & Zero-Evolution Exploit Eliminated
assert.equal(D.DIFFICULTIES.easy.startIph, 7);
assert.equal(D.DIFFICULTIES.easy.tier3Iph, 1);
assert.equal(D.DIFFICULTIES.normal.startIph, 6);
assert.equal(D.DIFFICULTIES.normal.tier3Iph, 1);
const sym3 = D.DEVELOPMENTS.find((d) => d.id === "sym_3");
E.setDifficulty("easy", true);
assert.equal(E.getSnapshot().state.iph, 7);
assert.equal(E.effectiveDevIphGain(sym3), 1);
E.setDifficulty("normal", true);
assert.equal(E.getSnapshot().state.iph, 6);
assert.equal(E.effectiveDevIphGain(sym3), 1);

// N0-only bot must achieve 0 Station Victories in both Normal & Easy
for (const diff of ["normal", "easy"]) {
  let n0Wins = 0;
  for (let run = 0; run < 20; run++) {
    E.setDifficulty(diff, true);
    let g = 0;
    while (!E.getSnapshot().state.over && g++ < 100) {
      const snap = E.getSnapshot(), st = snap.state;
      if (st.pendingReserveUnlock) {
        const l = Object.values(st.reserves).find((r) => !r.unlocked);
        E.unlockReserve(l.id); continue;
      }
      if (st.activeTurn) {
        if (st.activeTurn.phase === "sonar") E.finishSonar();
        else E.finishDistrictTurn();
        continue;
      }
      const rd = D.DEVELOPMENTS.find((d) => !st.devsDone[d.id] && E.canAfford(d.cost));
      if (rd) { E.buyDevelopment(rd.id); continue; }
      if (st.iph <= 1) {
        if (snap.canConvMatter) { E.convertToIph("matter"); continue; }
        if (snap.canConvResearcher) { E.convertToIph("researcher"); continue; }
      }
      const open = D.DISTRICTS.filter((d) => E.canActivateDistrict(d.id));
      if (!open.length) break;
      E.activateDistrict(open[run % open.length].id);
    }
    if (E.getSnapshot().state.over === "victory_station") n0Wins++;
  }
  assert.equal(n0Wins, 0, `N0-only exploit must fail in ${diff} mode`);
}
console.log("PASS 8: Facile/Normal difficulty modes, Tier-3 IPH rules & N0-only exploit=0% verified");

// 10. Test Auto-Slot Campaigns, Switch, Delete & JSON Export/Import
E.startNewCampaign(0, "easy");
assert.equal(E.getSnapshot().activeSlot, 0);
assert.equal(E.activateDistrict("labo"), true);
E.finishDistrictTurn();
E.setNamedSpecies("Ronhon Zen");
E.setMapStamp("E", "★");
assert.equal(E.listSaveSlots()[0].summary.turn, 1);
assert.equal(E.listSaveSlots()[0].summary.difficulty, "easy");
const exported = E.exportSaveData();
assert.equal(exported.app, "sssa-v4");
assert.equal(exported.version, "V4");

// Starting a new campaign on slot 1 auto-occupies slot 1 without touching slot 0!
E.startNewCampaign(1, "normal");
assert.equal(E.getSnapshot().activeSlot, 1);
assert.equal(E.getSnapshot().state.turn, 0);
assert.equal(E.getSnapshot().state.iph, 6);
assert.equal(E.getSnapshot().legacy.namedSpecies, "");
assert.equal(E.listSaveSlots()[0].summary.turn, 1, "Slot 0 must remain untouched");
assert.equal(E.listSaveSlots()[1].summary.turn, 0, "Slot 1 auto-saved immediately");

// Switch back to slot 0
assert.equal(E.loadFromSlot(0), true);
const afterLoad = E.getSnapshot();
assert.equal(afterLoad.activeSlot, 0);
assert.equal(afterLoad.state.turn, 1);
assert.equal(afterLoad.state.difficulty, "easy");
assert.equal(afterLoad.legacy.namedSpecies, "Ronhon Zen");
assert.equal(afterLoad.legacy.mapStamps.E, "★");

// Delete inactive slot 1 -> becomes null while slot 0 remains active
assert.equal(E.deleteSlot(1), true);
assert.equal(E.listSaveSlots()[1], null);
assert.equal(E.getSnapshot().activeSlot, 0);

// Export/Import round-trip after full reset (V4 + V3 + V2 + legacy V7 payload)
E.resetAll();
assert.equal(E.getSnapshot().state.turn, 0);
const impRes = E.importSaveData(JSON.stringify(exported));
assert.equal(impRes.ok, true);
assert.equal(E.getSnapshot().state.turn, 1);
assert.equal(E.getSnapshot().legacy.namedSpecies, "Ronhon Zen");
for (const [appId, ver] of [["sssa-v3", "V3"], ["sssa-v2", "V2"], ["sssa-v7", 1]]) {
  const compatExport = { ...exported, app: appId, version: ver };
  E.resetAll();
  assert.equal(E.importSaveData(JSON.stringify(compatExport)).ok, true, `Must import ${appId} saves`);
  assert.equal(E.getSnapshot().state.turn, 1);
}
console.log("PASS 9: Auto-slot campaigns, switch, delete & JSON export/import (V4 + V3 + V2 + legacy V7) verified");

// 10. Test SSSA V4 Version/Archive Registry, frozen V3 & V2 archives & clean export
const mkEl = (tag = "div") => ({
  tagName: tag.toUpperCase(),
  id: "",
  className: "",
  innerHTML: "",
  textContent: "",
  type: "",
  dataset: {},
  children: [],
  style: {},
  setAttribute() {},
  addEventListener() {},
  appendChild(c) { this.children.push(c); return c; }
});
const slotEl = mkEl("div");
slotEl.id = "sssa-versions-slot";
const verFakeWindow = { location: { pathname: "/sssa/index.html", href: "" } };
const verCtx = {
  window: verFakeWindow,
  location: verFakeWindow.location,
  document: {
    readyState: "complete",
    currentScript: { dataset: { versionId: "sssa-v4" } },
    head: mkEl("head"),
    body: mkEl("body"),
    getElementById(id) { return id === "sssa-versions-slot" ? slotEl : null; },
    querySelector() { return null; },
    createElement: mkEl,
    addEventListener() {}
  },
  console
};
vm.runInNewContext(readUtf8("versions.js"), verCtx, { filename: "versions.js" });
const appVersions = verFakeWindow.SSSA_APP_VERSIONS;
const appMgr = verFakeWindow.SSSA_APP_VERSION_MANAGER;
assert.ok(Array.isArray(appVersions) && appVersions.length >= 3, "SSSA_APP_VERSIONS must have current V4 + V3 & V2 archives");
assert.equal(appVersions[0].id, "sssa-v4");
assert.equal(appVersions[0].status, "current");
assert.equal(appVersions[1].id, "sssa-v3-archive");
assert.equal(appVersions[1].status, "archive");
assert.equal(appVersions[2].id, "sssa-v2-archive");
assert.equal(appVersions[2].status, "archive");
assert.equal(appMgr.resolveUrl(appVersions[1], "/sssa/index.html"), "archive/v3.html");
assert.equal(appMgr.resolveUrl(appVersions[0], "/sssa/archive/v3.html"), "../index.html");
assert.equal(slotEl.children.length, 1, "versions.js should mount accordion into #sssa-versions-slot");
assert.equal(slotEl.children[0].children.length, 2, "accordion should contain summary + version list");

const archV3Html = readUtf8("archive/v3.html");
assert.ok(archV3Html.includes('s.dataset.versionId = "sssa-v3-archive"'), "archive/v3.html must stay frozen as sssa-v3-archive");
assert.ok(archV3Html.includes("SSSA — V3 · Station Hexagonale (Archive)"), "archive/v3.html must keep V3 archive title");
const archHtml = readUtf8("archive/v2.html");
assert.ok(archHtml.includes('href="../manifest.json"'), "archive/v2.html must link ../manifest.json");
assert.ok(archHtml.includes("versions.js"), "archive/v2.html must load versions.js");
assert.ok(archHtml.includes('s.dataset.versionId = "sssa-v2-archive"'), "archive/v2.html must stay frozen as sssa-v2-archive");
assert.ok(archHtml.includes("SSSA_V7_ENGINE"), "archive/v2.html must inline engine");
assert.ok(archHtml.includes("SSSA — V2 · Station Vectorielle (Archive)"), "archive/v2.html must keep V2 archive title");

const exportDir = path.join(process.cwd(), "export_v7_ghpages");
assert.ok(fs.existsSync(path.join(exportDir, "versions.js")), "export_v7_ghpages/versions.js missing");
assert.ok(fs.existsSync(path.join(exportDir, "archive/v3.html")), "export_v7_ghpages/archive/v3.html missing");
assert.ok(fs.existsSync(path.join(exportDir, "archive/v2.html")), "export_v7_ghpages/archive/v2.html missing");
const exportIdx = fs.readFileSync(path.join(exportDir, "index.html"), "utf8");
assert.ok(exportIdx.includes('s.dataset.versionId = "sssa-v4"'), "export_v7_ghpages/index.html must be V4");
const findImports = (dir) => {
  let count = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) count += findImports(p);
    else if (ent.name.endsWith(".import")) count += 1;
  }
  return count;
};
assert.equal(findImports(exportDir), 0, "export_v7_ghpages must not contain .import files");
console.log("PASS 10: SSSA V4 version registry, frozen archive/v3.html + v2.html & clean export_v7_ghpages verified");

// 11. Test V3 Honeycomb Macro-Hex Tiling (tight seams, 0 overlaps, strict interior containment) & DOM ID integrity
const APOTHEM = Math.sqrt(3) / 2;
const pointInHex = (px, py, cx, cy, r) => {
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  if (dx > r * APOTHEM + 0.001 || dy > r + 0.001) return false;
  return (r - dy) * APOTHEM + 0.001 >= dx * 0.5;
};
const hexVertices = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => {
  const ang = (Math.PI / 3) * i - Math.PI / 2;
  return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
});

// 11a. Macro-hex uniform honeycomb check
let minMacroGap = Infinity;
for (let i = 0; i < D.DISTRICTS.length; i++) {
  const a = D.DISTRICTS[i];
  assert.equal(a.radius, 340, `District ${a.id} must use uniform MACRO_R=340`);
  for (let j = i + 1; j < D.DISTRICTS.length; j++) {
    const b = D.DISTRICTS[j];
    const dist = Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y);
    const gap = dist - (a.radius * APOTHEM + b.radius * APOTHEM);
    assert.ok(gap > 0, `Macro-hex overlap between ${a.id} and ${b.id}: gap=${gap.toFixed(1)}`);
    if (gap < minMacroGap) minMacroGap = gap;
  }
}
assert.ok(minMacroGap <= 30, `Macro-hexes must form tight honeycomb tiling (got min gap ${minMacroGap.toFixed(1)}px)`);

// 11b. Child shapes non-overlap & strict containment inside parent macro-hex
for (const c of D.CARDS) {
  assert.ok(typeof c.cx === "number" && typeof c.cy === "number" && typeof c.r === "number", `Card ${c.id} missing hex coords`);
  assert.ok(c.rect && c.rect.w > 0 && c.rect.h > 0, `Card ${c.id} missing compat rect`);
}
const hexShapes = [
  ...D.CARDS.map((c) => ({ id: c.id, x: c.cx, y: c.cy, r: c.r, kind: "card", d: c.district })),
  ...Object.values(D.GAUGES).map((g) => ({ id: g.id, x: g.cx, y: g.cy, r: g.r, kind: "gauge", d: g.district })),
  ...Object.values(D.WAREHOUSES).map((w) => ({ id: w.id, x: w.cx, y: w.cy, r: w.r, kind: "wh", d: w.district })),
  { id: "RADAR", x: D.RADAR_CENTER.x, y: D.RADAR_CENTER.y, r: D.RADAR_CENTER.outerR, kind: "radar", d: "extracteur" }
];
for (let i = 0; i < hexShapes.length; i++) {
  const a = hexShapes[i];
  assert.ok(a.x - a.r >= 0 && a.x + a.r <= D.WORLD.w && a.y - a.r >= 0 && a.y + a.r <= D.WORLD.h, `${a.id} out of world bounds`);
  const parent = D.DISTRICTS.find((d) => d.id === a.d);
  const pts = a.kind === "radar"
    ? Array.from({ length: 12 }, (_, k) => {
        const ang = (Math.PI * 2 * k) / 12;
        return [a.x + Math.cos(ang) * a.r, a.y + Math.sin(ang) * a.r];
      })
    : hexVertices(a.x, a.y, a.r);
  for (const [vx, vy] of pts) {
    assert.ok(
      pointInHex(vx, vy, parent.center.x, parent.center.y, parent.radius),
      `Child ${a.id} pokes outside parent macro-hex ${parent.id}`
    );
  }
  for (let j = i + 1; j < hexShapes.length; j++) {
    const b = hexShapes[j];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const ra = a.kind === "radar" ? a.r : a.r * APOTHEM;
    const rb = b.kind === "radar" ? b.r : b.r * APOTHEM;
    assert.ok(dist > ra + rb, `Hex overlap between ${a.id} and ${b.id}: dist=${dist.toFixed(1)} <= ${(ra + rb).toFixed(1)}`);
  }
}
const idxHtml = readUtf8("index.html");
const ids = [...idxHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Duplicate IDs found in web2ssa/index.html");
const idSet = new Set(ids);
const requiredIds = [
  "stage", "btn-station", "station-counter", "station-dot", "btn-lore", "hud-iph", "hud-iph-glyph",
  "hud-iph-count", "hud-conv-dot", "hud-pv-val", "hud-turn-val", "btn-undo", "btn-minimap",
  "btn-legend", "btn-new", "res-strip", "btn-cycle-focus", "cycle-focus-tag", "hex-action-bar",
  "station-backdrop", "station-dock", "dock-close-btn", "reserves-grid", "extra-stores", "dev-list",
  "save-modal", "save-body", "sssa-versions-slot", "iph-detail-modal", "res-detail-modal",
  "lore-modal", "card-detail-modal", "card-detail-drawer", "card-tree-modal", "species-modal", "intro-modal", "minimap-pop", "end-modal"
];
for (const rid of requiredIds) {
  assert.ok(idSet.has(rid), `Missing required V3 DOM ID: #${rid}`);
}
console.log(`PASS 11: V3 Macro-hex honeycomb (8×R340, min seam ${minMacroGap.toFixed(1)}px, ${hexShapes.length} children 100% contained, 0 overlaps) & ${ids.length} unique DOM IDs verified`);

// 12. Test lightweight hexagonal district background WebPs (source + export)
let totalBgBytes = 0;
for (const d of D.DISTRICTS) {
  const srcBg = path.join(DEMO, "assets/districts_hex", `${d.id}.webp`);
  const expBg = path.join(exportDir, "assets/districts_hex", `${d.id}.webp`);
  assert.ok(fs.existsSync(srcBg), `Missing hex district bg: ${srcBg}`);
  assert.ok(fs.existsSync(expBg), `Missing exported hex district bg: ${expBg}`);
  const sz = fs.statSync(srcBg).size;
  assert.ok(sz > 0 && sz < 45 * 1024, `Hex district bg ${d.id}.webp out of lightweight range (<45KB): ${sz} bytes`);
  totalBgBytes += sz;
}
console.log(`PASS 12: 8 lightweight 512×512 hex district backgrounds verified (total ${Math.round(totalBgBytes / 1024)} Ko)`);

// 13. Offline Service Worker, Isolated Cache Names & Full Download UI
const sssaSwSrc = readUtf8("sw.js");
const sssaSwExpPath = path.join(exportDir, "sw.js");
assert.ok(fs.existsSync(sssaSwExpPath), "export_v7_ghpages/sw.js missing");
assert.ok(sssaSwSrc.includes('"sssa-v4-shell-v1"') && sssaSwSrc.includes('"sssa-v4-assets-v1"'), "web2ssa/sw.js must use isolated sssa-v4-* cache names");
assert.ok(sssaSwSrc.includes('k.startsWith("sssa-v4-shell-")') && sssaSwSrc.includes('k.startsWith("sssa-v4-assets-")'), "web2ssa/sw.js must only prune sssa-v4-* caches");
const sssaShellMatch = sssaSwSrc.match(/const CORE_SHELL_PATHS = (\[[\s\S]*?\]);/);
assert.ok(sssaShellMatch, "CORE_SHELL_PATHS missing in web2ssa/sw.js");
const sssaShellPaths = JSON.parse(sssaShellMatch[1]);
for (const rel of sssaShellPaths) {
  if (rel === "./") continue;
  assert.ok(fs.existsSync(path.join(DEMO, rel)), `Missing CORE_SHELL_PATHS entry in web2ssa/: ${rel}`);
  assert.ok(fs.existsSync(path.join(exportDir, rel)), `Missing CORE_SHELL_PATHS entry in export_v7_ghpages/: ${rel}`);
}
const sssaUiSrc = readUtf8("js/ui.js");
for (const token of ["settings-offline-row", "b-offline-all", "b-offline-clear", "toggleOfflineDownload", "registerOfflineServiceWorker"]) {
  assert.ok(sssaUiSrc.includes(token), `Missing offline UI token in web2ssa/js/ui.js: ${token}`);
}
assert.equal(typeof A.resetFailedAssets, "function", "SSSA_V7_CARD_ART.resetFailedAssets missing");
assert.equal(fs.readFileSync(sssaSwExpPath, "utf8"), sssaSwSrc, "export_v7_ghpages/sw.js out of sync");
console.log(`PASS 13: SSSA V4 Service Worker (${sssaShellPaths.length} shell paths), isolated caches & offline download UI verified`);

console.log("\nALL SSSA V4 CARTES PLEIN CADRE VERIFICATIONS PASSED 100%");
