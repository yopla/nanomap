/*
 * SSSA V7 Hybrid — Open-World IPH + Evolving Cards + Radar + Legacy Engine
 * Pure logic module (works identically in Browser and Node VM tests).
 */
(function (global) {
  "use strict";

  const RUN_KEY = "sssa_v7_grand_run_v1";
  const LEGACY_KEY = "sssa_v7_demo_legacy_v1";
  const SAVES_KEY = "sssa_v7_saves_v1";
  const ACTIVE_SLOT_KEY = "sssa_v7_active_slot_v1";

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
      namedSpecies: "",
      speciesPets: 0,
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
      namedSpecies: typeof p.namedSpecies === "string" ? p.namedSpecies : "",
      speciesPets: Number(p.speciesPets) || 0,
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

  function syncActiveSlot() {
    if (!state || !legacy || activeSlot < 0 || activeSlot > 2) return;
    const slots = readSaveSlotsRaw();
    slots[activeSlot] = {
      slot: activeSlot,
      savedAt: new Date().toISOString(),
      summary: {
        difficulty: state.difficulty || legacy.difficulty || "normal",
        turn: state.turn || 0,
        iph: state.iph || 0,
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
      ? { id: "easy", label: "Facile", startIph: 7, tier3Iph: 1 }
      : { id: "normal", label: "Normal", startIph: 6, tier3Iph: 1 };
  }

  function effectiveDevIphGain(dev) {
    if (!dev) return 1;
    const cfg = getDifficultyConfig((state && state.difficulty) || (legacy && legacy.difficulty) || "normal");
    if (dev.tier === 3) return cfg.tier3Iph;
    return dev.iphGain != null ? dev.iphGain : 1;
  }

  function setDifficulty(diffId, restart) {
    const id = diffId === "easy" ? "easy" : "normal";
    legacy.difficulty = id;
    saveLegacy();
    if (restart) {
      newRun();
    } else if (state && state.turn === 0 && !state.activeTurn) {
      state.difficulty = id;
      state.iph = getDifficultyConfig(id).startIph;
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
        res: r.res,
        unlocked: Boolean(r.unlockedStart),
        slots: makeSlots(r.capacity, r.startFilled || 0)
      };
    }

    const gauges = {};
    for (const gid of Object.keys(D.GAUGES)) {
      const g = D.GAUGES[gid];
      gauges[gid] = { id: gid, res: g.res, slots: makeSlots(g.capacity, 0) };
    }

    const warehouses = {};
    for (const wid of Object.keys(D.WAREHOUSES)) {
      const w = D.WAREHOUSES[wid];
      warehouses[wid] = { id: wid, cols: {} };
      for (const c of w.cols) warehouses[wid].cols[c.res] = makeSlots(c.capacity, 0);
    }

    const radarScanned = {};
    for (const c of D.RADAR_CELLS) radarScanned[c.id] = false;

    const devsDone = {};
    for (const dev of D.DEVELOPMENTS) devsDone[dev.id] = false;

    return {
      turn: 0,
      difficulty: cfg.id,
      iph: cfg.startIph,
      vp: 0,
      sockets,
      cardStages,
      reserves,
      gauges,
      warehouses,
      unlockedLinks: {},
      activePerms: {},
      radarScanned,
      devsDone,
      stats: {
        diploEarned: 0,
        diploBeforeTurn4: false,
        nrjGeoEvos: 0,
        turnGains: 0,
        districtsVisited: {}
      },
      pendingReserveUnlock: false,
      activeTurn: null, // null | { districtId, phase: "sonar" | "evolve", sonarRemaining }
      over: null        // null | "ejected" | "victory_station" | "victory_campaign"
    };
  }

  function init(data, opts) {
    D = data || global.SSSA_V7_DATA;
    if (!D) throw new Error("SSSA_V7_DATA missing");
    activeSlot = loadActiveSlot();
    legacy = loadLegacy();
    const forceNew = opts && opts.fresh;
    state = (!forceNew && loadRun()) || createFreshRun();
    if (state) {
      if (!state.difficulty) state.difficulty = legacy.difficulty || "normal";
      if (state.gauges && !state.gauges.aca_artefact && D.GAUGES && D.GAUGES.aca_artefact) {
        state.gauges.aca_artefact = { id: "aca_artefact", res: "artefact", slots: makeSlots(D.GAUGES.aca_artefact.capacity, 0) };
      }
    }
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

  function migrateRun(r) {
    if (!r || typeof r !== "object") return r;
    if (!r.difficulty) r.difficulty = (legacy && legacy.difficulty) || "normal";
    if (r.gauges && !r.gauges.aca_artefact && D && D.GAUGES && D.GAUGES.aca_artefact) {
      r.gauges.aca_artefact = { id: "aca_artefact", res: "artefact", slots: makeSlots(D.GAUGES.aca_artefact.capacity, 0) };
    }
    return r;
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
      iph: state.iph || 0,
      vp: state.vp || 0,
      loreCount: (legacy.discoveredLore || []).length,
      chalCount: Object.values(legacy.challenges || {}).filter(Boolean).length,
      reservesUnlocked: Object.values(state.reserves || {}).filter((r) => r.unlocked).length
    };
    const entry = {
      slot: idx,
      savedAt: new Date().toISOString(),
      summary,
      state: clone(state),
      legacy: clone(legacy)
    };
    slots[idx] = entry;
    writeSaveSlotsRaw(slots);
    emitChange();
    return { slot: idx, savedAt: entry.savedAt, summary };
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
    state = migrateRun(clone(entry.state));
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
      if (other >= 0) {
        loadFromSlot(other);
        return true;
      }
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
      app: "sssa-v4",
      version: "V4",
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
    const appOk = !data || !data.app || data.app === "sssa-v4" || data.app === "sssa-v3" || data.app === "sssa-v2" || data.app === "sssa-v7";
    if (!data || typeof data !== "object" || !appOk || !data.state || !data.state.cardStages || !data.state.reserves || !data.state.sockets) {
      return { ok: false, reason: "Format de sauvegarde SSSA non reconnu." };
    }
    undoStack = [];
    legacy = normalizeLegacy(data.legacy);
    state = migrateRun(clone(data.state));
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

  // ==================== STORAGE ====================
  function getContainersForRes(res, meta) {
    const list = [];
    const m = meta || {};
    if (m.gaugeId && state.gauges[m.gaugeId] && state.gauges[m.gaugeId].res === res) {
      list.push({ kind: "gauge", id: m.gaugeId, slots: state.gauges[m.gaugeId].slots });
    }
    if (m.warehouseId && state.warehouses[m.warehouseId] && state.warehouses[m.warehouseId].cols[res]) {
      list.push({ kind: "warehouse", id: m.warehouseId, slots: state.warehouses[m.warehouseId].cols[res] });
    }
    for (const r of Object.values(state.reserves)) {
      if (r.unlocked && r.res === res) list.push({ kind: "reserve", id: r.id, slots: r.slots });
    }
    for (const g of Object.values(state.gauges)) {
      if (g.res === res && !list.some((x) => x.kind === "gauge" && x.id === g.id)) {
        list.push({ kind: "gauge", id: g.id, slots: g.slots });
      }
    }
    for (const w of Object.values(state.warehouses)) {
      if (w.cols[res] && !list.some((x) => x.kind === "warehouse" && x.id === w.id)) {
        list.push({ kind: "warehouse", id: w.id, slots: w.cols[res] });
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
    for (const res of ["matter", "researcher", "energy", "plant", "animal", "knowledge", "diplo", "strati", "xeno", "artefact"]) {
      out[res] = countAvailable(res);
    }
    return out;
  }

  function effectiveEvoCost(edge) {
    const out = {};
    const cost = (edge && edge.cost) || {};
    const isHigh = edge && edge.to && (edge.to.startsWith("N2") || edge.to.startsWith("N3"));
    let discounted = false;
    for (const [k, v] of Object.entries(cost)) {
      let amt = v;
      if (!discounted && isHigh && state.activePerms && state.activePerms.ate_evo_discount && amt > 0) {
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
      if (state.stats) {
        state.stats.turnGains = (state.stats.turnGains || 0) + gained;
        if (res === "diplo") {
          state.stats.diploEarned = (state.stats.diploEarned || 0) + gained;
          if (state.turn < 4) state.stats.diploBeforeTurn4 = true;
        }
      }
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

  // ==================== LORE & LEGACY ====================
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
    const addClue = (cid) => {
      if (cid && D.CLUES[cid] && !legacy.clues[cid]) {
        legacy.clues[cid] = { used: false };
        newClues.push(cid);
      }
    };
    const addProg = (pid) => {
      if (pid && D.PROGRESS[pid] && !legacy.progress[pid]) {
        legacy.progress[pid] = true;
        newProgress.push(pid);
      }
    };

    if (entry.clue) addClue(entry.clue);
    if (entry.progress) addProg(entry.progress);
    if (Array.isArray(entry.progressList)) entry.progressList.forEach(addProg);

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
      text: entry.text,
      isNew: isNewLore,
      newClues,
      newProgress,
      needsNaming: Number(loreId) === 208 && !legacy.namedSpecies,
      victory: Boolean(entry.victory),
      silent: Boolean(opts && opts.silent)
    };
    emitFx(payload);
    return payload;
  }

  function setNamedSpecies(name) {
    const clean = String(name == null ? "" : name).trim().slice(0, 32);
    legacy.namedSpecies = clean;
    saveLegacy();
    emitFx({ type: "species_named", name: legacy.namedSpecies });
    emitChange();
    return legacy.namedSpecies;
  }

  function petNamedSpecies() {
    legacy.speciesPets = (legacy.speciesPets || 0) + 1;
    saveLegacy();
    emitFx({ type: "species_pet", name: legacy.namedSpecies, count: legacy.speciesPets });
    emitChange();
    return legacy.speciesPets;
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

  function combineClues(idA, idB) {
    const a = Number(idA);
    const b = Number(idB);
    if (!a || !b || a === b) return { ok: false, key: "", reason: "Sélectionnez deux indices distincts." };
    if (!legacy.clues[a] || legacy.clues[a].used || !legacy.clues[b] || legacy.clues[b].used) {
      return { ok: false, key: "", reason: "Indice indisponible ou déjà utilisé." };
    }
    const key = `${Math.min(a, b)}${Math.max(a, b)}`;
    const resultId = D.STUDY_TABLE[key];
    if (!resultId) {
      emitFx({ type: "craft_fail", key });
      return { ok: false, key, reason: `Aucune étude pour ${key}.` };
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
    if (!a || !b || a === b) return { ok: false, sum: 0, reason: "Sélectionnez deux progrès distincts." };
    if (!legacy.progress[a] || !legacy.progress[b]) {
      return { ok: false, sum: 0, reason: "Progrès non débloqué." };
    }
    const sum = a + b;
    if (!D.LORE[sum]) {
      emitFx({ type: "craft_fail", key: String(sum) });
      return { ok: false, sum, reason: `Rien au paragraphe ${sum}.` };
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
    if (state.iph <= 0) return false;
    if ((state.sockets[districtId] || 0) >= d.maxSockets) return false;
    return true;
  }

  // ==================== DISTRICT CASCADE + EVOLUTION TURN ====================
  function activateDistrict(districtId) {
    if (!canActivateDistrict(districtId)) return false;
    const d = getDistrict(districtId);

    pushUndo();
    state.iph -= 1;
    state.turn += 1;
    state.sockets[districtId] = (state.sockets[districtId] || 0) + 1;
    if (state.stats) {
      state.stats.turnGains = 0;
      state.stats.districtsVisited[districtId] = true;
    }

    emitFx({ type: "activate_district", districtId, socketIdx: state.sockets[districtId] - 1 });

    // Permanent passive bonuses on district activation
    if (districtId === "labo" && state.activePerms && state.activePerms.labo_energy_boost) {
      gainResource("energy", 1, { fromCardId: "lab_foyer" });
    }
    if (districtId === "spatioport" && state.activePerms && state.activePerms.spa_earth_know) {
      gainResource("knowledge", 1, { fromCardId: "spa_serre" });
    }
    if (districtId === "academie" && state.activePerms && state.activePerms.root_link_matter) {
      const linkBonus = Math.floor(Object.keys(state.unlockedLinks || {}).length / 2);
      if (linkBonus > 0) gainResource("matter", linkBonus, { fromCardId: "aca_root" });
    }

    // Phase 1: Automatic Production Cascade across all cards in the district
    let totalProbes = 0;
    let prevCardId = null;
    for (const cid of d.cardIds) {
      const stg = getCardStage(cid);
      if (!stg) continue;
      emitFx({ type: "card_fire", fromCardId: prevCardId, cardId: cid, districtId });
      if (stg.gain) {
        applyGainMap(stg.gain, {
          fromCardId: cid,
          gaugeId: stg.gaugeId,
          warehouseId: stg.warehouseId
        });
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
    if (state.stats && (card.district === "labo" || card.district === "geo")) {
      state.stats.nrjGeoEvos = (state.stats.nrjGeoEvos || 0) + 1;
    }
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

  // ==================== ANYTIME ACTIONS ====================
  function getLockedReserves() {
    return Object.values(state.reserves).filter((r) => !r.unlocked);
  }

  function convertToIph(res) {
    if (state.over || state.activeTurn) return false;
    const cost = res === "matter" ? { matter: 2 } : res === "researcher" ? { researcher: 3 } : null;
    if (!cost || !canAfford(cost)) return false;
    pushUndo();
    applySpendMap(cost);
    state.iph += 1;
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
    const iphGain = effectiveDevIphGain(dev);
    state.iph += iphGain;
    state.vp += dev.vp || 1;
    if (state.vp > legacy.bestPv) {
      legacy.bestPv = state.vp;
      saveLegacy();
    }
    if (getLockedReserves().length > 0) state.pendingReserveUnlock = true;

    emitFx({ type: "dev_bought", devId, iphGain, vp: dev.vp || 1 });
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
    if (state.activePerms && state.activePerms.xeno_reserve_bonus) {
      gainResource("xeno", 1, { fromCardId: "xen_spongieux", gaugeId: "xen_xeno" });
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

  // ==================== 8 OFFICIAL CHALLENGES (sssa.pdf Page 1) ====================
  function evaluateChallenges() {
    if (!legacy.challenges) legacy.challenges = {};
    const st = state;
    const stats = st.stats || {};
    const devsDone = Object.values(st.devsDone || {}).filter(Boolean).length;
    const visitedCount = Object.keys(stats.districtsVisited || {}).length;
    const anyFinishedDist = D.DISTRICTS.some((d) => (st.sockets[d.id] || 0) >= d.maxSockets);

    const checks = {
      chal_8_diplo:         (stats.diploEarned || 0) >= 8,
      chal_no_early_diplo:  st.turn >= 4 && !stats.diploBeforeTurn4,
      chal_6_dev:           devsDone >= 6,
      chal_4_nrj_geo:       (stats.nrjGeoEvos || 0) >= 4,
      chal_score_8:         (stats.turnGains || 0) >= 8,
      chal_12_tours:        st.turn >= 12,
      chal_all_districts:   visitedCount >= D.DISTRICTS.length,
      chal_finish_district: anyFinishedDist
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
  function isStationComplete() {
    return Object.values(state.reserves).every((r) => r.unlocked);
  }

  function canRescueWithAnytime() {
    if (canAfford({ matter: 2 })) return true;
    if (canAfford({ researcher: 3 })) return true;
    for (const dev of D.DEVELOPMENTS) {
      if (!state.devsDone[dev.id] && canAfford(dev.cost)) return true;
    }
    return false;
  }

  function checkEndConditions() {
    if (state.over) return state.over;
    if (state.pendingReserveUnlock) return null;

    evaluateChallenges();
    if (isStationComplete()) {
      state.over = "victory_station";
      legacy.runsCompleted++;
      if (state.vp > legacy.bestPv) legacy.bestPv = state.vp;
      saveLegacy();
      emitFx({ type: "victory", kind: "station", vp: state.vp });
      return state.over;
    }

    if (!state.activeTurn && state.iph <= 0 && !canRescueWithAnytime()) {
      state.over = "ejected";
      legacy.runsCompleted++;
      if (state.vp > legacy.bestPv) legacy.bestPv = state.vp;
      saveLegacy();
      emitFx({ type: "ejected", vp: state.vp });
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
      canConvMatter: !state.over && !state.activeTurn && canAfford({ matter: 2 }),
      canConvResearcher: !state.over && !state.activeTurn && canAfford({ researcher: 3 })
    };
  }

  global.SSSA_V7_ENGINE = {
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
    convertToIph,
    buyDevelopment,
    unlockReserve,
    setDifficulty,
    effectiveDevIphGain,
    combineClues,
    combineProgress,
    setNamedSpecies,
    petNamedSpecies,
    setMapStamp,
    onChange(fn) { listeners.push(fn); },
    onFx(fn) { fxListeners.push(fn); },
    _getRawState() { return state; },
    _getRawLegacy() { return legacy; }
  };
})(window);
