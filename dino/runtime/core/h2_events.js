// Bus d'événements générique et routeur par scénario pour H2 Studio / Export User.
(function () {
  const STORAGE_KEY = "h2_events_routing_v1";

  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  function cloneJson(obj, fallback) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return fallback;
    }
  }

  function makeRuleId() {
    return "rule_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function normalizeRule(raw) {
    const r = (raw && typeof raw === "object") ? raw : {};
    const threshold = Number(r.threshold);
    const cooldownMs = Number(r.cooldownMs);
    const gain = Number(r.gain);
    const minVal = Number(r.minVal);
    const maxVal = Number(r.maxVal);
    return {
      id: String(r.id || makeRuleId()),
      enabled: r.enabled !== false,
      sourceEvent: String(r.sourceEvent || "public.hit"),
      zoneFilter: String(r.zoneFilter || "all"),
      threshold: Number.isFinite(threshold) ? clamp(threshold, 0, 1) : 0,
      cooldownMs: Number.isFinite(cooldownMs) ? clamp(Math.round(cooldownMs), 0, 60000) : 350,
      targetModule: String(r.targetModule || ""),
      targetAction: String(r.targetAction || ""),
      gain: Number.isFinite(gain) ? clamp(gain, 0, 5) : 1.0,
      minVal: Number.isFinite(minVal) ? minVal : 0.0,
      maxVal: Number.isFinite(maxVal) ? maxVal : 1.0
    };
  }

  const eventSpecs = new Map();
  const targetActionsByModule = new Map();
  const listeners = new Set();
  const lastEvents = new Map();
  const ruleCooldowns = new Map();
  const ruleEdgeHigh = new Map();
  const autoCooldowns = new Map();

  let state = {
    autoRoute: true,
    rules: []
  };

  function loadLocal() {
    try {
      if (typeof localStorage === "undefined") return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.autoRoute = parsed.autoRoute !== false;
        state.rules = Array.isArray(parsed.rules) ? parsed.rules.map(normalizeRule) : [];
      }
    } catch (_) {}
  }

  function persistLocal() {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        autoRoute: state.autoRoute,
        rules: state.rules
      }));
    } catch (_) {}
  }

  function notify() {
    for (const fn of listeners) {
      try { fn(getState()); } catch (_) {}
    }
  }

  function isModuleActive(moduleId) {
    if (!moduleId) return false;
    if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.isEnabled === "function") {
      return Boolean(window.H2Registry.isEnabled(moduleId));
    }
    return true;
  }

  function registerEvent(spec) {
    if (!spec || !spec.id) return null;
    const entry = {
      id: String(spec.id),
      label: String(spec.label || spec.id),
      source: String(spec.source || "system"),
      kind: spec.kind === "scalar" || spec.kind === "trigger" ? spec.kind : "spatial",
      desc: String(spec.desc || "")
    };
    eventSpecs.set(entry.id, entry);
    notify();
    return entry;
  }

  function listEvents() {
    return Array.from(eventSpecs.values());
  }

  function registerTarget(moduleId, actions) {
    if (!moduleId || !Array.isArray(actions)) return;
    const modKey = String(moduleId);
    const normalized = actions
      .filter((a) => a && a.id && typeof a.run === "function")
      .map((a) => ({
        id: String(a.id),
        label: String(a.label || a.id),
        kind: (a.kind === "trigger" || a.kind === "modulate") ? a.kind : "spatial",
        paramKey: a.paramKey ? String(a.paramKey) : "",
        min: Number.isFinite(Number(a.min)) ? Number(a.min) : 0,
        max: Number.isFinite(Number(a.max)) ? Number(a.max) : 1,
        run: a.run
      }));
    targetActionsByModule.set(modKey, normalized);
    notify();
  }

  function listTargets() {
    const out = [];
    targetActionsByModule.forEach((actions, moduleId) => {
      out.push({
        moduleId,
        enabled: isModuleActive(moduleId),
        actions: actions.map((a) => ({
          id: a.id,
          label: a.label,
          kind: a.kind,
          paramKey: a.paramKey,
          min: a.min,
          max: a.max
        }))
      });
    });
    return out;
  }

  function getTargetActions(moduleId) {
    return targetActionsByModule.get(String(moduleId || "")) || [];
  }

  function findAction(moduleId, actionId) {
    const list = getTargetActions(moduleId);
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === actionId) return list[i];
    }
    return null;
  }

  function getState() {
    return {
      autoRoute: Boolean(state.autoRoute),
      rules: cloneJson(state.rules, [])
    };
  }

  function exportState() {
    return getState();
  }

  function importState(data, opts) {
    const o = opts || {};
    if (data && typeof data === "object") {
      state.autoRoute = data.autoRoute !== false;
      state.rules = Array.isArray(data.rules) ? data.rules.map(normalizeRule) : [];
    } else {
      state = { autoRoute: true, rules: [] };
    }
    ruleCooldowns.clear();
    ruleEdgeHigh.clear();
    autoCooldowns.clear();
    if (o.persist !== false) persistLocal();
    notify();
    return getState();
  }

  function setAutoRoute(flag) {
    state.autoRoute = Boolean(flag);
    persistLocal();
    notify();
  }

  function addRule(rule) {
    const norm = normalizeRule(rule);
    state.rules.push(norm);
    persistLocal();
    notify();
    return cloneJson(norm, norm);
  }

  function updateRule(id, patch) {
    const targetId = String(id || "");
    for (let i = 0; i < state.rules.length; i++) {
      if (state.rules[i].id === targetId) {
        const merged = Object.assign({}, state.rules[i], patch || {}, { id: targetId });
        state.rules[i] = normalizeRule(merged);
        persistLocal();
        notify();
        return cloneJson(state.rules[i], state.rules[i]);
      }
    }
    return null;
  }

  function removeRule(id) {
    const targetId = String(id || "");
    const before = state.rules.length;
    state.rules = state.rules.filter((r) => r.id !== targetId);
    ruleCooldowns.delete(targetId);
    ruleEdgeHigh.delete(targetId);
    if (state.rules.length !== before) {
      persistLocal();
      notify();
      return true;
    }
    return false;
  }

  function reset() {
    state = { autoRoute: true, rules: [] };
    ruleCooldowns.clear();
    ruleEdgeHigh.clear();
    autoCooldowns.clear();
    persistLocal();
    notify();
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    listeners.add(fn);
    return function () {
      listeners.delete(fn);
    };
  }

  function emit(eventId, payload) {
    const eid = String(eventId || "");
    if (!eid) return 0;
    const pl = (payload && typeof payload === "object") ? payload : {};
    const now = Date.now();

    const prevStat = lastEvents.get(eid);
    lastEvents.set(eid, {
      id: eid,
      at: now,
      count: (prevStat ? prevStat.count : 0) + 1,
      zone: pl.zone || "",
      energy: pl.energy !== undefined ? Number(pl.energy) : Number(pl.ratio || 0)
    });

    const energyVal = Number(pl.energy !== undefined ? pl.energy : (pl.ratio !== undefined ? pl.ratio : 1));
    const explicitModules = new Set();
    let executed = 0;

    // 1. Règles explicites
    for (let i = 0; i < state.rules.length; i++) {
      const rule = state.rules[i];
      if (!rule || !rule.enabled || rule.sourceEvent !== eid) continue;
      if (rule.zoneFilter && rule.zoneFilter !== "all" && String(pl.zone || "") !== rule.zoneFilter) {
        continue;
      }
      if (!isModuleActive(rule.targetModule)) continue;

      const action = findAction(rule.targetModule, rule.targetAction);
      if (!action) continue;

      explicitModules.add(rule.targetModule + ":" + rule.targetAction);

      const passThreshold = rule.threshold <= 0 || energyVal >= rule.threshold;
      if (action.kind === "trigger") {
        const wasHigh = Boolean(ruleEdgeHigh.get(rule.id));
        if (!passThreshold) {
          ruleEdgeHigh.set(rule.id, false);
          continue;
        }
        const cd = Math.max(50, Number(rule.cooldownMs) || 350);
        const lastRun = ruleCooldowns.get(rule.id) || 0;
        if (wasHigh && rule.threshold > 0 && now - lastRun < cd) {
          continue;
        }
        if (now - lastRun < cd) {
          continue;
        }
        ruleEdgeHigh.set(rule.id, true);
        ruleCooldowns.set(rule.id, now);
      } else {
        if (!passThreshold) continue;
        if (rule.cooldownMs > 0 && action.kind !== "modulate") {
          const lastRun = ruleCooldowns.get(rule.id) || 0;
          if (now - lastRun < rule.cooldownMs) continue;
          ruleCooldowns.set(rule.id, now);
        }
      }

      try {
        action.run(pl, rule);
        executed++;
      } catch (_) {}
    }

    // 2. Liaison auto vers les modules actifs compatibles
    if (state.autoRoute) {
      let autoActionId = "";
      let autoCooldown = 0;
      if (eid === "public.hit") {
        autoActionId = "impulse";
      } else if (eid === "public.centroid") {
        autoActionId = "attract";
      } else if (eid === "public.threshold") {
        autoActionId = "trigger";
        autoCooldown = 1800;
      }

      if (autoActionId) {
        const syntheticRule = {
          id: "__auto__",
          enabled: true,
          sourceEvent: eid,
          zoneFilter: "all",
          threshold: 0,
          cooldownMs: autoCooldown,
          targetModule: "",
          targetAction: autoActionId,
          gain: 1.0,
          minVal: 0.0,
          maxVal: 1.0
        };
        targetActionsByModule.forEach((actions, moduleId) => {
          if (!isModuleActive(moduleId)) return;
          if (explicitModules.has(moduleId + ":" + autoActionId)) return;
          const act = findAction(moduleId, autoActionId);
          if (!act) return;
          if (autoCooldown > 0) {
            const cdKey = moduleId + ":" + autoActionId;
            const lastAt = autoCooldowns.get(cdKey) || 0;
            if (now - lastAt < autoCooldown) return;
            autoCooldowns.set(cdKey, now);
          }
          try {
            act.run(pl, syntheticRule);
            executed++;
          } catch (_) {}
        });
      }
    }

    return executed;
  }

  function getLastEvents() {
    const out = {};
    lastEvents.forEach((v, k) => {
      out[k] = Object.assign({}, v);
    });
    return out;
  }

  loadLocal();

  // Enregistrement par défaut des événements Public (le module publicSim peut aussi enrichir)
  registerEvent({
    id: "public.hit",
    label: "Public · Impact siège",
    source: "publicSim",
    kind: "spatial",
    desc: "Émis lorsqu'un siège / bouton du public s'active."
  });
  registerEvent({
    id: "public.centroid",
    label: "Public · Barycentre actif",
    source: "publicSim",
    kind: "spatial",
    desc: "Position 3D moyenne du public actif (~10 Hz)."
  });
  registerEvent({
    id: "public.energy",
    label: "Public · Énergie globale",
    source: "publicSim",
    kind: "scalar",
    desc: "Ratio d'activité du public (0..1)."
  });
  registerEvent({
    id: "public.threshold",
    label: "Public · Pic / Seuil dépassé",
    source: "publicSim",
    kind: "trigger",
    desc: "Déclenché quand le pourcentage actif dépasse le seuil."
  });

  const api = {
    registerEvent,
    listEvents,
    registerTarget,
    listTargets,
    getTargetActions,
    emit,
    addRule,
    updateRule,
    removeRule,
    setAutoRoute,
    getState,
    exportState,
    importState,
    reset,
    subscribe,
    getLastEvents
  };

  if (typeof window !== "undefined") {
    window.H2Events = api;
  }
  if (typeof globalThis !== "undefined") {
    globalThis.H2Events = api;
  }
})();
