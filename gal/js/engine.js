/*
 * GALACTIC V1 — Core Game Engine (Browser + Node VM compatible)
 * Sauts Hyperespace + 4 Sectors + 12 Evolving Cards + 7-Star Scan + 7 Soutes + 6 Protocols + K.O.S.M.O. Legacy
 */
(function (global) {
  "use strict";

  const RUN_KEY = "galactic_v1_run";
  const LEGACY_KEY = "galactic_v1_legacy";
  const SAVES_KEY = "galactic_v1_saves";
  const ACTIVE_SLOT_KEY = "galactic_v1_active_slot";

  const RES_KEYS = ["plasma", "alloy", "biomass", "data", "relic"];

  let D = null;
  let state = null;
  let legacy = null;
  let activeSlot = 0;
  let undoStack = [];
  let listeners = [];
  let fxListeners = [];

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function hasStorage() { return typeof localStorage !== "undefined"; }

  function makeSlots(cap, filled) {
    const arr = [];
    for (let i = 0; i < cap; i++) arr.push(i < (filled || 0) ? "filled" : "empty");
    return arr;
  }

  function createEmptyLegacy() {
    return {
      discoveredLore: [],
      clues: {},
      progress: {},
      challenges: {},
      namedDrone: "",
      dronePats: 0,
      mapStamps: {},
      difficulty: "normal",
      campaignWon: false,
      runsCompleted: 0,
      bestPv: 0,
      unreadLore: 0
    };
  }

  function normalizeLegacy(p) {
    const empty = createEmptyLegacy();
    if (!p || typeof p !== "object") return empty;
    return {
      discoveredLore: Array.isArray(p.discoveredLore) ? p.discoveredLore : [],
      clues: p.clues && typeof p.clues === "object" ? p.clues : {},
      progress: p.progress && typeof p.progress === "object" ? p.progress : {},
      challenges: p.challenges && typeof p.challenges === "object" ? p.challenges : {},
      namedDrone: typeof p.namedDrone === "string" ? p.namedDrone : "",
      dronePats: Number(p.dronePats) || 0,
      mapStamps: p.mapStamps && typeof p.mapStamps === "object" ? p.mapStamps : {},
      difficulty: p.difficulty === "easy" ? "easy" : "normal",
      campaignWon: Boolean(p.campaignWon),
      runsCompleted: Number(p.runsCompleted) || 0,
      bestPv: Number(p.bestPv) || 0,
      unreadLore: Number(p.unreadLore) || 0
    };
  }

  function loadLegacy() {
    if (!hasStorage()) return createEmptyLegacy();
    try {
      const raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return createEmptyLegacy();
      return normalizeLegacy(JSON.parse(raw));
    } catch (_) {
      return createEmptyLegacy();
    }
  }

  function loadActiveSlot() {
    if (!hasStorage()) return 0;
    try {
      const n = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
      return n >= 0 && n <= 2 ? n : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveActiveSlot() {
    if (!hasStorage()) return;
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(activeSlot)); } catch (_) {}
  }

  function readSaveSlotsRaw() {
    const empty = [null, null, null];
    if (!hasStorage()) return empty;
    try {
      const raw = localStorage.getItem(SAVES_KEY);
      if (!raw) return empty;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return empty;
      return [0, 1, 2].map((i) => (arr[i] && arr[i].state && arr[i].legacy ? arr[i] : null));
    } catch (_) {
      return empty;
    }
  }

  function writeSaveSlotsRaw(slots) {
    if (!hasStorage()) return;
    try { localStorage.setItem(SAVES_KEY, JSON.stringify(slots)); } catch (_) {}
  }

  function syncActiveSlot() {
    if (!state || !legacy || activeSlot < 0 || activeSlot > 2) return;
    const slots = readSaveSlotsRaw();
    slots[activeSlot] = {
      slot: activeSlot,
      savedAt: new Date().toISOString(),
      summary: {
        difficulty: state.difficulty || legacy.difficulty || "normal",
        turn: state.turn || 0,
        jumps: state.jumps || 0,
        vp: state.vp || 0,
        loreCount: (legacy.discoveredLore || []).length,
        chalCount: Object.values(legacy.challenges || {}).filter(Boolean).length,
        reservesUnlocked: Object.values(state.reserves || {}).filter((r) => r.unlocked).length
      },
      state: clone(state),
      legacy: clone(legacy)
    };
    writeSaveSlotsRaw(slots);
  }

  function saveLegacy() {
    if (!hasStorage()) return;
    try { localStorage.setItem(LEGACY_KEY, JSON.stringify(legacy)); } catch (_) {}
    syncActiveSlot();
  }

  function saveRun() {
    if (!hasStorage() || !state) return;
    try { localStorage.setItem(RUN_KEY, JSON.stringify(state)); } catch (_) {}
    syncActiveSlot();
  }

  function loadRun() {
    if (!hasStorage()) return null;
    try {
      const raw = localStorage.getItem(RUN_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (!p || !p.cardStages || !p.reserves || !p.sockets) return null;
      return p;
    } catch (_) {
      return null;
    }
  }

  function emitChange() {
    const snap = getSnapshot();
    for (let i = 0; i < listeners.length; i++) {
      try { listeners[i](snap); } catch (_) {}
    }
  }

  function emitFx(ev) {
    for (let i = 0; i < fxListeners.length; i++) {
      try { fxListeners[i](ev); } catch (_) {}
    }
  }

  function getDifficultyConfig(diffId) {
    const id = diffId === "easy" ? "easy" : "normal";
    if (D && D.DIFFICULTIES && D.DIFFICULTIES[id]) return D.DIFFICULTIES[id];
    return id === "easy"
      ? { id: "easy", label: "Exploration (Facile)", startJumps: 6 }
      : { id: "normal", label: "Standard (Normal)", startJumps: 5 };
  }

  function setDifficulty(diffId, restart) {
    const id = diffId === "easy" ? "easy" : "normal";
    legacy.difficulty = id;
    saveLegacy();
    if (restart) {
      newRun();
    } else if (state && state.turn === 0 && !state.activeTurn) {
      state.difficulty = id;
      state.jumps = getDifficultyConfig(id).startJumps;
      saveRun();
      emitChange();
    } else {
      emitChange();
    }
    return id;
  }

  function createFreshRun() {
    const cfg = getDifficultyConfig(legacy && legacy.difficulty);
    const sockets = {};
    for (const d of D.DISTRICTS) sockets[d.id] = 0;

    const cardStages = {};
    for (const c of D.CARDS) cardStages[c.id] = c.start || "N0";

    const reserves = {};
    for (const r of D.RESERVES) {
      reserves[r.id] = {
        id: r.id,
        label: r.label,
        res: r.res,
        unlocked: Boolean(r.unlockedStart),
        slots: makeSlots(r.capacity, r.startFilled || 0)
      };
    }

    const gauges = {};
    for (const gid of Object.keys(D.GAUGES || {})) {
      const g = D.GAUGES[gid];
      gauges[gid] = { id: gid, label: g.label, res: g.res, slots: makeSlots(g.capacity, 0) };
    }

    const radarScanned = {};
    for (const c of D.RADAR_CELLS) radarScanned[c.id] = false;

    const devsDone = {};
    for (const dev of D.DEVELOPMENTS) devsDone[dev.id] = false;

    return {
      turn: 0,
      difficulty: cfg.id,
      jumps: cfg.startJumps,
      vp: 0,
      sockets,
      cardStages,
      reserves,
      gauges,
      unlockedLinks: {},
      activePerms: {},
      radarScanned,
      devsDone,
      stats: {
        sectorsVisited: {}
      },
      pendingReserveUnlock: false,
      activeTurn: null, // null | { districtId, phase: "sonar" | "evolve", sonarRemaining }
      over: null        // null | "drifted" | "victory_ship" | "victory_campaign"
    };
  }

  function init(data, opts) {
    D = data || global.GALACTIC_DATA;
    if (!D) throw new Error("GALACTIC_DATA missing");
    activeSlot = loadActiveSlot();
    legacy = loadLegacy();
    const forceNew = opts && opts.fresh;
    state = (!forceNew && loadRun()) || createFreshRun();
    if (state && !state.difficulty) state.difficulty = legacy.difficulty || "normal";
    undoStack = [];
    syncActiveSlot();
    emitChange();
    return getSnapshot();
  }

  function pushUndo() {
    if (!state) return;
    undoStack.push(clone(state));
    if (undoStack.length > 40) undoStack.shift();
  }

  function undo() {
    if (!undoStack.length) return false;
    state = undoStack.pop();
    saveRun();
    emitFx({ type: "undo" });
    emitChange();
    return true;
  }

  function newRun() {
    undoStack = [];
    state = createFreshRun();
    saveRun();
    emitFx({ type: "new_run" });
    emitChange();
    return getSnapshot();
  }

  function resetAll(diffId) {
    undoStack = [];
    legacy = createEmptyLegacy();
    if (diffId === "easy" || diffId === "normal") legacy.difficulty = diffId;
    saveLegacy();
    state = createFreshRun();
    saveRun();
    emitFx({ type: "reset_all" });
    emitChange();
    return getSnapshot();
  }

  function listSaveSlots() {
    return readSaveSlotsRaw().map((entry, idx) => (entry ? {
      slot: idx,
      savedAt: entry.savedAt,
      summary: entry.summary
    } : null));
  }

  function saveToSlot(slotIdx) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx > 2) return null;
    const slots = readSaveSlotsRaw();
    const summary = {
      difficulty: state.difficulty || legacy.difficulty || "normal",
      turn: state.turn || 0,
      jumps: state.jumps || 0,
      vp: state.vp || 0,
      loreCount: (legacy.discoveredLore || []).length,
      chalCount: Object.values(legacy.challenges || {}).filter(Boolean).length,
      reservesUnlocked: Object.values(state.reserves || {}).filter((r) => r.unlocked).length
    };
    slots[idx] = {
      slot: idx,
      savedAt: new Date().toISOString(),
      summary,
      state: clone(state),
      legacy: clone(legacy)
    };
    writeSaveSlotsRaw(slots);
    emitChange();
    return { slot: idx, savedAt: slots[idx].savedAt, summary };
  }

  function startNewCampaign(slotIdx, diffId) {
    const slots = readSaveSlotsRaw();
    let idx = Number.isInteger(slotIdx) && slotIdx >= 0 && slotIdx <= 2 ? slotIdx : slots.findIndex((x) => !x);
    if (idx < 0) idx = activeSlot;
    activeSlot = idx;
    saveActiveSlot();
    return resetAll(diffId);
  }

  function loadFromSlot(slotIdx) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx > 2) return false;
    const entry = readSaveSlotsRaw()[idx];
    if (!entry || !entry.state || !entry.state.cardStages || !entry.state.reserves) return false;
    activeSlot = idx;
    saveActiveSlot();
    undoStack = [];
    legacy = normalizeLegacy(entry.legacy);
    state = clone(entry.state);
    saveLegacy();
    saveRun();
    emitFx({ type: "save_loaded", slot: idx });
    emitChange();
    return true;
  }

  function deleteSlot(slotIdx) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx > 2) return false;
    const slots = readSaveSlotsRaw();
    slots[idx] = null;
    writeSaveSlotsRaw(slots);
    if (idx === activeSlot) {
      const other = slots.findIndex((x) => Boolean(x));
      if (other >= 0) return loadFromSlot(other);
      activeSlot = 0;
      saveActiveSlot();
      resetAll();
      return true;
    }
    emitChange();
    return true;
  }

  function exportSaveData() {
    return {
      app: "galactic-v1",
      version: "V1",
      exportedAt: new Date().toISOString(),
      state: clone(state),
      legacy: clone(legacy),
      slots: readSaveSlotsRaw()
    };
  }

  function importSaveData(payload) {
    let data = payload;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (_) { return { ok: false, reason: "Fichier JSON invalide." }; }
    }
    const appOk = !data || !data.app || data.app.startsWith("galactic");
    if (!data || typeof data !== "object" || !appOk || !data.state || !data.state.cardStages || !data.state.reserves) {
      return { ok: false, reason: "Format de sauvegarde Galactic non reconnu." };
    }
    undoStack = [];
    legacy = normalizeLegacy(data.legacy);
    state = clone(data.state);
    saveLegacy();
    saveRun();
    if (Array.isArray(data.slots)) {
      const safeSlots = [0, 1, 2].map((i) => (data.slots[i] && data.slots[i].state && data.slots[i].legacy ? data.slots[i] : null));
      writeSaveSlotsRaw(safeSlots);
    }
    emitFx({ type: "save_loaded" });
    emitChange();
    return { ok: true };
  }

  function markLoreRead() {
    if (legacy.unreadLore !== 0) {
      legacy.unreadLore = 0;
      saveLegacy();
      emitChange();
    }
  }

  // ==================== STORAGE (7 SOUTES + 2 CAPSULES TAMPONS) ====================
  function getContainersForRes(res, meta) {
    const list = [];
    const m = meta || {};
    if (m.gaugeId && state.gauges[m.gaugeId] && state.gauges[m.gaugeId].res === res) {
      list.push({ kind: "gauge", id: m.gaugeId, slots: state.gauges[m.gaugeId].slots });
    }
    for (const r of Object.values(state.reserves)) {
      if (r.unlocked && r.res === res) list.push({ kind: "reserve", id: r.id, slots: r.slots });
    }
    for (const g of Object.values(state.gauges)) {
      if (g.res === res && !list.some((x) => x.kind === "gauge" && x.id === g.id)) {
        list.push({ kind: "gauge", id: g.id, slots: g.slots });
      }
    }
    return list;
  }

  function countAvailable(res) {
    let total = 0;
    for (const c of getContainersForRes(res)) {
      for (const s of c.slots) if (s === "filled") total++;
    }
    return total;
  }

  function countAllResources() {
    const out = {};
    for (const res of RES_KEYS) out[res] = countAvailable(res);
    return out;
  }

  function effectiveEvoCost(edge) {
    const out = {};
    const cost = (edge && edge.cost) || {};
    const isHigh = edge && edge.to && (edge.to.startsWith("N2") || edge.to.startsWith("N3"));
    let discounted = false;
    for (const [k, v] of Object.entries(cost)) {
      let amt = v;
      if (!discounted && isHigh && state.activePerms && state.activePerms.meduse_discount && amt > 0) {
        amt = Math.max(0, amt - 1);
        discounted = true;
      }
      if (amt > 0) out[k] = amt;
    }
    return out;
  }

  function canAfford(cost) {
    if (!cost) return true;
    for (const [k, v] of Object.entries(cost)) {
      if (v > 0 && countAvailable(k) < v) return false;
    }
    return true;
  }

  function gainResource(res, amount, meta) {
    const count = Math.max(0, Number(amount) || 0);
    if (!count) return { gained: 0, overflow: 0 };
    const containers = getContainersForRes(res, meta);
    let gained = 0;

    for (let i = 0; i < count; i++) {
      let placed = false;
      for (const c of containers) {
        const idx = c.slots.indexOf("empty");
        if (idx >= 0) {
          c.slots[idx] = "filled";
          gained++;
          placed = true;
          break;
        }
      }
      if (!placed) {
        for (const c of containers) {
          const idx = c.slots.indexOf("spent");
          if (idx >= 0) {
            c.slots[idx] = "filled";
            gained++;
            placed = true;
            break;
          }
        }
      }
      if (!placed) break;
    }

    if (gained > 0) {
      emitFx({
        type: "gain",
        res,
        amount: gained,
        fromCardId: (meta && meta.fromCardId) || null,
        fromRadarId: (meta && meta.fromRadarId) || null
      });
    }
    return { gained, overflow: count - gained };
  }

  function spendResource(res, amount) {
    const count = Math.max(0, Number(amount) || 0);
    if (!count) return true;
    if (countAvailable(res) < count) return false;
    const containers = getContainersForRes(res);
    let left = count;
    for (const c of containers) {
      for (let i = c.slots.length - 1; i >= 0 && left > 0; i--) {
        if (c.slots[i] === "filled") {
          c.slots[i] = "spent";
          left--;
        }
      }
      if (left === 0) break;
    }
    emitFx({ type: "spend", res, amount: count });
    return true;
  }

  function applyGainMap(gainMap, meta) {
    if (!gainMap) return;
    for (const [res, amt] of Object.entries(gainMap)) {
      if (amt > 0) gainResource(res, amt, meta);
    }
  }

  function applySpendMap(costMap) {
    if (!canAfford(costMap)) return false;
    for (const [res, amt] of Object.entries(costMap || {})) {
      if (amt > 0) spendResource(res, amt);
    }
    return true;
  }

  // ==================== K.O.S.M.O. CODEX & DECRYPTION ====================
  function unlockLore(loreId, opts) {
    const entry = D.LORE[loreId];
    if (!entry) return null;

    const isNewLore = !legacy.discoveredLore.includes(loreId);
    if (isNewLore) {
      legacy.discoveredLore.push(loreId);
      legacy.unreadLore = (legacy.unreadLore || 0) + 1;
    }

    const newClues = [];
    const newProgress = [];
    if (entry.clue && D.CLUES[entry.clue] && !legacy.clues[entry.clue]) {
      legacy.clues[entry.clue] = { used: false };
      newClues.push(entry.clue);
    }
    if (entry.progress && D.PROGRESS[entry.progress] && !legacy.progress[entry.progress]) {
      legacy.progress[entry.progress] = true;
      newProgress.push(entry.progress);
    }

    if (entry.victory) {
      legacy.campaignWon = true;
      if (state) {
        state.over = "victory_campaign";
        if (state.vp > legacy.bestPv) legacy.bestPv = state.vp;
      }
    }

    saveLegacy();
    const payload = {
      type: "lore",
      loreId,
      title: entry.title || "",
      text: entry.text,
      isNew: isNewLore,
      newClues,
      newProgress,
      needsNaming: Number(loreId) === 42 && !legacy.namedDrone,
      victory: Boolean(entry.victory),
      silent: Boolean(opts && opts.silent)
    };
    emitFx(payload);
    return payload;
  }

  function setNamedSpecies(name) {
    const clean = String(name == null ? "" : name).trim().slice(0, 32);
    legacy.namedDrone = clean;
    saveLegacy();
    emitFx({ type: "species_named", name: legacy.namedDrone });
    emitChange();
    return legacy.namedDrone;
  }

  function petNamedSpecies() {
    legacy.dronePats = (legacy.dronePats || 0) + 1;
    saveLegacy();
    emitFx({ type: "species_pet", name: legacy.namedDrone, count: legacy.dronePats });
    emitChange();
    return legacy.dronePats;
  }

  function setMapStamp(code, stamp) {
    const zones = D.MAP_ZONES || [];
    if (!zones.some((z) => z.code === code)) return false;
    if (!legacy.mapStamps || typeof legacy.mapStamps !== "object") legacy.mapStamps = {};
    if (!stamp) delete legacy.mapStamps[code];
    else legacy.mapStamps[code] = String(stamp).slice(0, 4);
    saveLegacy();
    emitChange();
    return true;
  }

  function formatCluePairKey(a, b) {
    const lo = Math.min(Number(a), Number(b));
    const hi = Math.max(Number(a), Number(b));
    return `${lo}-${hi}`;
  }

  function combineClues(idA, idB) {
    const a = Number(idA);
    const b = Number(idB);
    if (!a || !b || a === b) return { ok: false, key: "", reason: "Sélectionnez deux Signaux distincts." };
    if (!legacy.clues[a] || legacy.clues[a].used || !legacy.clues[b] || legacy.clues[b].used) {
      return { ok: false, key: "", reason: "Signal indisponible ou déjà décrypté." };
    }
    const key = formatCluePairKey(a, b);
    const resultId = D.STUDY_TABLE[key];
    if (!resultId) {
      emitFx({ type: "craft_fail", key });
      return { ok: false, key, reason: `Aucune correspondance pour ${String(Math.min(a, b)).padStart(2, "0")}·${String(Math.max(a, b)).padStart(2, "0")}.` };
    }
    legacy.clues[a].used = true;
    legacy.clues[b].used = true;
    const loreInfo = unlockLore(resultId);
    saveLegacy();
    emitFx({ type: "craft_ok", kind: "clue", key, resultId });
    emitChange();
    return { ok: true, key, resultId, loreInfo };
  }

  function combineProgress(idA, idB) {
    const a = Number(idA);
    const b = Number(idB);
    if (!a || !b || a === b) return { ok: false, sum: 0, reason: "Sélectionnez deux Équations distinctes." };
    if (!legacy.progress[a] || !legacy.progress[b]) {
      return { ok: false, sum: 0, reason: "Équation non découverte." };
    }
    const sum = a + b;
    if (!D.LORE[sum]) {
      emitFx({ type: "craft_fail", key: String(sum) });
      return { ok: false, sum, reason: `Aucune harmonique à la fréquence ■${sum}.` };
    }
    const loreInfo = unlockLore(sum);
    if (state && state.over === "victory_campaign") {
      legacy.runsCompleted++;
      saveRun();
    }
    saveLegacy();
    emitFx({ type: "craft_ok", kind: "progress", key: String(sum), resultId: sum });
    emitChange();
    return { ok: true, sum, resultId: sum, loreInfo };
  }

  // ==================== HELPERS ====================
  function getDistrict(id) { return D.DISTRICTS.find((d) => d.id === id) || null; }
  function getCard(id) { return D.CARDS.find((c) => c.id === id) || null; }
  function getCardStage(cardId) {
    const c = getCard(cardId);
    if (!c) return null;
    const sid = state.cardStages[cardId] || c.start || "N0";
    return c.stages[sid] || c.stages[c.start];
  }
  function getRadarCell(id) { return D.RADAR_CELLS.find((c) => c.id === id) || null; }
  function getOpenRadarCells() {
    return D.RADAR_CELLS.filter((c) => {
      if (state.radarScanned[c.id]) return false;
      if (c.startOpen) return true;
      return c.neighbors.some((n) => state.radarScanned[n]);
    });
  }
  function getAffordableOpenRadarCells() {
    return getOpenRadarCells().filter((c) => !c.cost || canAfford(c.cost));
  }

  function hasAnyEvolutionInDistrict(districtId) {
    const d = getDistrict(districtId);
    if (!d) return false;
    return d.cardIds.some((cid) => {
      const stg = getCardStage(cid);
      return stg && stg.next && stg.next.length > 0;
    });
  }

  function canEvolveEdge(cardId, edge) {
    if (!edge) return false;
    if (edge.reqLink && !state.unlockedLinks[edge.reqLink]) return false;
    return canAfford(effectiveEvoCost(edge));
  }

  function canActivateDistrict(districtId) {
    const d = getDistrict(districtId);
    if (!d) return false;
    if (state.over || state.activeTurn || state.pendingReserveUnlock) return false;
    if (state.jumps <= 0) return false;
    if ((state.sockets[districtId] || 0) >= d.maxSockets) return false;
    return true;
  }

  // ==================== SECTOR CASCADE + SCAN + EVOLUTION ====================
  function activateDistrict(districtId) {
    if (!canActivateDistrict(districtId)) return false;
    const d = getDistrict(districtId);

    pushUndo();
    state.jumps -= 1;
    state.turn += 1;
    state.sockets[districtId] = (state.sockets[districtId] || 0) + 1;
    if (state.stats) {
      state.stats.sectorsVisited[districtId] = true;
    }

    emitFx({ type: "activate_district", districtId, socketIdx: state.sockets[districtId] - 1 });

    // Permanent passive P1: +1 Plasma on Forge activation
    if (districtId === "forge" && state.activePerms && state.activePerms.forge_plasma_boost) {
      gainResource("plasma", 1, { fromCardId: "for_coeur" });
    }

    let totalProbes = 0;
    let prevCardId = null;
    for (const cid of d.cardIds) {
      const stg = getCardStage(cid);
      if (!stg) continue;
      emitFx({ type: "card_fire", fromCardId: prevCardId, cardId: cid, districtId });
      if (stg.gain) {
        applyGainMap(stg.gain, { fromCardId: cid, gaugeId: stg.gaugeId });
      }
      if (stg.probe) totalProbes += stg.probe;
      prevCardId = cid;
    }

    const canEvo = hasAnyEvolutionInDistrict(districtId);
    const affordableSonar = totalProbes > 0 && getAffordableOpenRadarCells().length > 0;

    if (affordableSonar) {
      state.activeTurn = {
        districtId,
        phase: "sonar",
        sonarRemaining: totalProbes
      };
      emitFx({ type: "sonar_ready", count: totalProbes });
    } else if (canEvo) {
      state.activeTurn = {
        districtId,
        phase: "evolve",
        sonarRemaining: 0
      };
    } else {
      state.activeTurn = null;
      evaluateChallenges();
      emitFx({ type: "turn_end", districtId });
      checkEndConditions();
    }

    saveRun();
    emitChange();
    return true;
  }

  function scanStratum(cellId) {
    const turn = state.activeTurn;
    if (!turn || turn.phase !== "sonar") return false;
    const cell = getRadarCell(cellId);
    if (!cell || state.radarScanned[cellId]) return false;
    if (!getOpenRadarCells().some((c) => c.id === cellId)) return false;
    if (cell.cost && !canAfford(cell.cost)) return false;

    pushUndo();
    if (cell.cost) applySpendMap(cell.cost);
    state.radarScanned[cellId] = true;
    emitFx({ type: "sonar_scan", cellId, x: cell.x, y: cell.y });
    if (cell.gain) applyGainMap(cell.gain, { fromRadarId: cellId });
    if (cell.loreId) unlockLore(cell.loreId);

    state.activeTurn.sonarRemaining -= 1;
    if (state.activeTurn.sonarRemaining <= 0 || getAffordableOpenRadarCells().length === 0) {
      if (hasAnyEvolutionInDistrict(turn.districtId)) {
        state.activeTurn.phase = "evolve";
        state.activeTurn.sonarRemaining = 0;
      } else {
        state.activeTurn = null;
        evaluateChallenges();
        emitFx({ type: "turn_end", districtId: turn.districtId });
        checkEndConditions();
      }
    }

    saveRun();
    emitChange();
    return true;
  }

  function finishSonar() {
    const turn = state.activeTurn;
    if (!turn || turn.phase !== "sonar") return false;
    pushUndo();
    if (hasAnyEvolutionInDistrict(turn.districtId)) {
      state.activeTurn.phase = "evolve";
      state.activeTurn.sonarRemaining = 0;
    } else {
      state.activeTurn = null;
      evaluateChallenges();
      emitFx({ type: "turn_end", districtId: turn.districtId });
      checkEndConditions();
    }
    saveRun();
    emitChange();
    return true;
  }

  function evolveCard(cardId, targetStageId) {
    const turn = state.activeTurn;
    if (!turn || turn.phase !== "evolve") return false;
    const card = getCard(cardId);
    if (!card || card.district !== turn.districtId) return false;
    const curStageId = state.cardStages[cardId] || card.start;
    const curStage = card.stages[curStageId];
    if (!curStage || !curStage.next) return false;
    const edge = curStage.next.find((e) => e.to === targetStageId);
    if (!edge || !canEvolveEdge(cardId, edge)) return false;

    pushUndo();
    applySpendMap(effectiveEvoCost(edge));
    state.cardStages[cardId] = targetStageId;
    const nextStage = card.stages[targetStageId];
    const vpDelta = Math.max(0, (nextStage.vp || 0) - (curStage.vp || 0));
    state.vp += vpDelta;
    if (state.vp > legacy.bestPv) {
      legacy.bestPv = state.vp;
      saveLegacy();
    }

    emitFx({ type: "card_evolve", cardId, fromStage: curStageId, toStage: targetStageId, vpDelta });

    if (edge.instantGain) {
      applyGainMap(edge.instantGain, { fromCardId: cardId });
    }
    if (edge.unlocksPerm) {
      if (!state.activePerms) state.activePerms = {};
      state.activePerms[edge.unlocksPerm] = true;
      emitFx({ type: "perm_unlock", permId: edge.unlocksPerm, cardId });
    }
    if (edge.unlocksLink && !state.unlockedLinks[edge.unlocksLink]) {
      state.unlockedLinks[edge.unlocksLink] = true;
      emitFx({ type: "link_unlock", linkId: edge.unlocksLink, fromCardId: cardId });
    }
    if (edge.loreId) {
      unlockLore(edge.loreId);
    }

    const distId = turn.districtId;
    state.activeTurn = null;
    evaluateChallenges();
    emitFx({ type: "turn_end", districtId: distId });
    checkEndConditions();
    saveRun();
    emitChange();
    return true;
  }

  function finishDistrictTurn() {
    if (!state.activeTurn) return false;
    const distId = state.activeTurn.districtId;
    pushUndo();
    state.activeTurn = null;
    evaluateChallenges();
    emitFx({ type: "turn_end", districtId: distId });
    checkEndConditions();
    saveRun();
    emitChange();
    return true;
  }

  // ==================== ANYTIME SHIP ACTIONS ====================
  function getLockedReserves() {
    return Object.values(state.reserves).filter((r) => !r.unlocked);
  }

  // Emergency Conversions: 2 Alloy -> +1 Jump OR 2 Data -> +1 Jump
  function convertToJump(res) {
    if (state.over || state.activeTurn) return false;
    const cost = res === "alloy" ? { alloy: 2 } : res === "data" ? { data: 2 } : null;
    if (!cost || !canAfford(cost)) return false;
    pushUndo();
    applySpendMap(cost);
    state.jumps += 1;
    emitFx({ type: "iph_gain", amount: 1, source: res });
    saveRun();
    emitChange();
    return true;
  }

  function buyDevelopment(devId) {
    if (state.over || state.activeTurn || state.pendingReserveUnlock) return false;
    const dev = D.DEVELOPMENTS.find((d) => d.id === devId);
    if (!dev || state.devsDone[devId]) return false;
    if (!canAfford(dev.cost)) return false;

    pushUndo();
    applySpendMap(dev.cost);
    state.devsDone[devId] = true;
    const jumpGain = dev.jumpGain != null ? dev.jumpGain : 1;
    state.jumps += jumpGain;
    state.vp += dev.vp || 1;
    if (state.vp > legacy.bestPv) {
      legacy.bestPv = state.vp;
      saveLegacy();
    }
    if (getLockedReserves().length > 0) state.pendingReserveUnlock = true;

    emitFx({ type: "dev_bought", devId, iphGain: jumpGain, vp: dev.vp || 1 });
    evaluateChallenges();
    checkEndConditions();
    saveRun();
    emitChange();
    return true;
  }

  function unlockReserve(reserveId) {
    if (!state.pendingReserveUnlock) return false;
    const r = state.reserves[reserveId];
    if (!r || r.unlocked) return false;

    pushUndo();
    r.unlocked = true;
    state.vp += 1;
    state.pendingReserveUnlock = false;

    // Permanent passive P3: +1 Data whenever a Ship Soute is unlocked
    if (state.activePerms && state.activePerms.kosmo_soute_bonus) {
      gainResource("data", 1, { fromCardId: "obs_matrice", gaugeId: "obs_data" });
    }
    if (state.vp > legacy.bestPv) {
      legacy.bestPv = state.vp;
      saveLegacy();
    }

    emitFx({ type: "reserve_unlocked", reserveId, res: r.res });
    evaluateChallenges();
    checkEndConditions();
    saveRun();
    emitChange();
    return true;
  }

  // ==================== 6 GALACTIC CHALLENGES ====================
  function evaluateChallenges() {
    if (!legacy.challenges) legacy.challenges = {};
    const st = state;
    const devsDone = Object.values(st.devsDone || {}).filter(Boolean).length;
    const visitedCount = Object.keys((st.stats && st.stats.sectorsVisited) || {}).length;
    const scannedCount = Object.values(st.radarScanned || {}).filter(Boolean).length;
    const linksCount = Object.keys(st.unlockedLinks || {}).filter((k) => st.unlockedLinks[k]).length;

    const checks = {
      chal_all_sectors: visitedCount >= D.DISTRICTS.length,
      chal_4_protocols: devsDone >= 4,
      chal_full_scan:   scannedCount >= 5,
      chal_3_links:     linksCount >= 3,
      chal_10_sauts:    st.turn >= 10,
      chal_20_vp:       st.vp >= 20
    };

    let changed = false;
    for (const [cid, ok] of Object.entries(checks)) {
      if (ok && !legacy.challenges[cid]) {
        legacy.challenges[cid] = true;
        changed = true;
        const meta = (D.CHALLENGES || []).find((c) => c.id === cid);
        emitFx({ type: "challenge_unlocked", challengeId: cid, label: meta ? meta.label : cid });
      }
    }
    if (changed) saveLegacy();
  }

  // ==================== END CONDITIONS ====================
  function isShipComplete() {
    return Object.values(state.reserves).every((r) => r.unlocked);
  }

  function canRescueWithAnytime() {
    if (canAfford({ alloy: 2 })) return true;
    if (canAfford({ data: 2 })) return true;
    for (const dev of D.DEVELOPMENTS) {
      if (!state.devsDone[dev.id] && canAfford(dev.cost)) return true;
    }
    return false;
  }

  function checkEndConditions() {
    if (state.over) return state.over;
    if (state.pendingReserveUnlock) return null;

    evaluateChallenges();
    if (isShipComplete()) {
      state.over = "victory_ship";
      legacy.runsCompleted++;
      if (state.vp > legacy.bestPv) legacy.bestPv = state.vp;
      saveLegacy();
      emitFx({ type: "victory", kind: "ship", vp: state.vp });
      return state.over;
    }

    const anySectorOpen = D.DISTRICTS.some((d) => (state.sockets[d.id] || 0) < d.maxSockets);
    if (!state.activeTurn && (!anySectorOpen || (state.jumps <= 0 && !canRescueWithAnytime()))) {
      state.over = "drifted";
      legacy.runsCompleted++;
      if (state.vp > legacy.bestPv) legacy.bestPv = state.vp;
      saveLegacy();
      emitFx({ type: "drifted", vp: state.vp });
      return state.over;
    }

    return null;
  }

  function getSnapshot() {
    const reservesUnlocked = Object.values(state.reserves).filter((r) => r.unlocked).length;
    const reservesTotal = Object.keys(state.reserves).length;
    const devsDoneCount = Object.values(state.devsDone).filter(Boolean).length;
    return {
      state: clone(state),
      legacy: clone(legacy),
      activeSlot,
      difficulty: (state && state.difficulty) || (legacy && legacy.difficulty) || "normal",
      totals: countAllResources(),
      reservesUnlocked,
      reservesTotal,
      devsDoneCount,
      devsTotal: D.DEVELOPMENTS.length,
      canUndo: undoStack.length > 0,
      openRadarIds: getOpenRadarCells().map((c) => c.id),
      affordableRadarIds: getAffordableOpenRadarCells().map((c) => c.id),
      canConvAlloy: !state.over && !state.activeTurn && canAfford({ alloy: 2 }),
      canConvData: !state.over && !state.activeTurn && canAfford({ data: 2 })
    };
  }

  global.GALACTIC_ENGINE = {
    init,
    newRun,
    resetAll,
    startNewCampaign,
    listSaveSlots,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    exportSaveData,
    importSaveData,
    markLoreRead,
    undo,
    getSnapshot,
    countAvailable,
    canAfford,
    effectiveEvoCost,
    gainResource,
    spendResource,
    getCard,
    getCardStage,
    canEvolveEdge,
    canActivateDistrict,
    activateDistrict,
    scanStratum,
    finishSonar,
    evolveCard,
    finishDistrictTurn,
    convertToJump,
    convertToIph: convertToJump,
    buyDevelopment,
    unlockReserve,
    setDifficulty,
    combineClues,
    combineProgress,
    formatCluePairKey,
    setNamedSpecies,
    petNamedSpecies,
    setMapStamp,
    onChange(fn) { listeners.push(fn); },
    onFx(fn) { fxListeners.push(fn); },
    _getRawState() { return state; },
    _getRawLegacy() { return legacy; }
  };
})(window);
