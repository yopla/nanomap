// Pont runtime & harmoniseur graphique BD — MiniGD Spawn -> Assemblage
// (extensions/minigd/spawn_bridge.js)
// À charger dans <head> AVANT le script principal de chaque mini-jeu Spawn.
(() => {
  if (window.__AssemblageSpawnBridgeLoaded) return;
  window.__AssemblageSpawnBridgeLoaded = true;

  const params = new URLSearchParams(window.location.search);
  const isEmbedded = params.get("minigd_embedded") === "1" || (window.parent && window.parent !== window);
  let paused = params.get("minigd_paused") === "1";
  let destroyed = false;
  let audioMuted = false;
  try {
    const rs = localStorage.getItem("assemblage_sfx_muted");
    audioMuted = rs !== null ? rs === "1" : localStorage.getItem("assemblage_audio_muted") === "1";
  } catch (_e) {}
  window.addEventListener("storage", (ev) => {
    if (ev && (ev.key === "assemblage_sfx_muted" || ev.key === "assemblage_audio_muted")) {
      try {
        const rs = localStorage.getItem("assemblage_sfx_muted");
        const next = rs !== null ? rs === "1" : localStorage.getItem("assemblage_audio_muted") === "1";
        if (typeof window.__spawnBridgeSetAudioMuted === "function") {
          window.__spawnBridgeSetAudioMuted(next);
        } else {
          audioMuted = next;
        }
      } catch (_e) {}
    }
  });

  if (isEmbedded) {
    document.documentElement.classList.add("minigd-embedded");
    if (document.body) document.body.classList.add("minigd-embedded");
  }

  // --- 1. Horloge virtuelle & contrôle requestAnimationFrame / pause ---
  const origPerfNow = (typeof performance !== "undefined" && typeof performance.now === "function")
    ? performance.now.bind(performance)
    : () => Date.now();
  const origRaf = window.requestAnimationFrame.bind(window);
  const origCancelRaf = window.cancelAnimationFrame.bind(window);

  let virtualOffset = 0;
  let pausedAt = origPerfNow();
  let lastVirtualNow = pausedAt;
  let previewFramesRemaining = paused ? 1 : 0;
  let nextSyntheticId = 1;
  const pendingRafs = new Map(); // syntheticId -> callback
  const activeRealRafs = new Map(); // syntheticId -> realId

  function getVirtualNow() {
    const raw = paused ? (pausedAt - virtualOffset) : (origPerfNow() - virtualOffset);
    if (raw > lastVirtualNow) lastVirtualNow = raw;
    return lastVirtualNow;
  }

  try {
    Object.defineProperty(performance, "now", {
      configurable: true,
      writable: true,
      value: () => getVirtualNow(),
    });
  } catch (_e) {
    // Fallback silencieux si non-configurable
  }

  function dispatchSyntheticRaf(syntheticId, cb, isPreview) {
    return origRaf((realTs) => {
      activeRealRafs.delete(syntheticId);
      if (destroyed) return;
      if (paused && !isPreview) {
        pendingRafs.set(syntheticId, cb);
        return;
      }
      const rawTs = paused ? (pausedAt - virtualOffset) : (realTs - virtualOffset);
      const ts = rawTs > lastVirtualNow ? (lastVirtualNow = rawTs) : lastVirtualNow;
      try {
        cb(ts);
      } catch (err) {
        console.error("[SpawnBridge] RAF callback error:", err);
      }
    });
  }

  window.requestAnimationFrame = function (cb) {
    if (destroyed || typeof cb !== "function") return 0;
    const id = nextSyntheticId++;
    if (paused) {
      if (previewFramesRemaining > 0) {
        previewFramesRemaining--;
        const realId = dispatchSyntheticRaf(id, cb, true);
        activeRealRafs.set(id, realId);
      } else {
        pendingRafs.set(id, cb);
      }
      return id;
    }
    const realId = dispatchSyntheticRaf(id, cb, false);
    activeRealRafs.set(id, realId);
    return id;
  };

  window.cancelAnimationFrame = function (id) {
    if (pendingRafs.has(id)) {
      pendingRafs.delete(id);
    }
    if (activeRealRafs.has(id)) {
      const realId = activeRealRafs.get(id);
      activeRealRafs.delete(id);
      origCancelRaf(realId);
    }
  };

  function flushPendingRafs() {
    if (paused || destroyed || pendingRafs.size === 0) return;
    const entries = Array.from(pendingRafs.entries());
    pendingRafs.clear();
    for (let i = 0; i < entries.length; i++) {
      const [sid, cb] = entries[i];
      const realId = dispatchSyntheticRaf(sid, cb, false);
      activeRealRafs.set(sid, realId);
    }
  }

  function triggerPreviewFrame() {
    if (!paused || destroyed) return;
    previewFramesRemaining = 1;
    if (pendingRafs.size > 0) {
      const entries = Array.from(pendingRafs.entries());
      pendingRafs.clear();
      for (let i = 0; i < entries.length; i++) {
        const [sid, cb] = entries[i];
        if (previewFramesRemaining > 0) {
          previewFramesRemaining--;
          const realId = dispatchSyntheticRaf(sid, cb, true);
          activeRealRafs.set(sid, realId);
        } else {
          pendingRafs.set(sid, cb);
        }
      }
    }
  }

  function setPausedState(nextPaused) {
    const val = Boolean(nextPaused);
    if (paused === val) return;
    if (val) {
      paused = true;
      pausedAt = origPerfNow();
    } else {
      const now = origPerfNow();
      virtualOffset += Math.max(0, now - pausedAt);
      paused = false;
      flushPendingRafs();
    }
  }

  // --- 2. Garde d'entrées pendant la pause & anti-sélection ---
  function blockWhenPaused(e) {
    if (!paused || destroyed) return;
    if (e.type === "keydown" && e.key === "Escape") return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  }

  for (const evtName of ["pointerdown", "pointermove", "pointerup", "mousedown", "mousemove", "touchstart", "touchmove", "keydown"]) {
    window.addEventListener(evtName, blockWhenPaused, true);
  }

  window.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("selectstart", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") e.preventDefault();
  });

  // --- 3. Suivi & mute WebAudio ---
  const trackedAudioContexts = new Set();
  const OrigAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (OrigAudioCtx && OrigAudioCtx.prototype) {
    const origResume = OrigAudioCtx.prototype.resume;
    const origSuspend = OrigAudioCtx.prototype.suspend;

    OrigAudioCtx.prototype.resume = function () {
      trackedAudioContexts.add(this);
      if (audioMuted || destroyed) {
        try { origSuspend.call(this); } catch (_e) {}
        return Promise.resolve();
      }
      return origResume.apply(this, arguments);
    };

    const wrapAudioCtor = (BaseCtor) => {
      return function (...args) {
        const instance = new BaseCtor(...args);
        trackedAudioContexts.add(instance);
        if (audioMuted || destroyed) {
          try { origSuspend.call(instance); } catch (_e) {}
        }
        return instance;
      };
    };

    if (window.AudioContext) {
      const Wrapped = wrapAudioCtor(OrigAudioCtx);
      Wrapped.prototype = OrigAudioCtx.prototype;
      window.AudioContext = Wrapped;
    }
    if (window.webkitAudioContext) {
      const WrappedWebkit = wrapAudioCtor(OrigAudioCtx);
      WrappedWebkit.prototype = OrigAudioCtx.prototype;
      window.webkitAudioContext = WrappedWebkit;
    }

    window.__spawnBridgeSetAudioMuted = function (mute) {
      audioMuted = Boolean(mute);
      for (const ac of trackedAudioContexts) {
        try {
          if (audioMuted) origSuspend.call(ac);
          else origResume.call(ac);
        } catch (_e) {}
      }
    };
  }

  // --- 4. Harmonisation graphique Canvas 2D Cartoon / BD Archipel ---
  const COLOR_REMAP = new Map([
    ["#04060c", "#161326"],
    ["#050a12", "#161326"],
    ["#060914", "#161326"],
    ["#070b14", "#161326"],
    ["#080d18", "#161326"],
    ["#0a0e18", "#1f1938"],
    ["#0b1220", "#1f1938"],
    ["#0d1422", "#1f1938"],
    ["#0e1526", "#1f1938"],
    ["#0f172a", "#1f1938"],
    ["#10192b", "#2a224a"],
    ["#121a2b", "#2a224a"],
    ["#141e33", "#2a224a"],
    ["#162238", "#2a224a"],
    ["#1e293b", "#2a224a"],
    ["#334155", "#3f346b"],
    ["#2b597a", "#3f346b"],
    ["#2d5b7b", "#3f346b"],
    ["#1c3552", "#3f346b"],
    ["#e6f4ff", "#fff8e7"],
    ["#e2f1ff", "#fff8e7"],
    ["#f0f9ff", "#fff8e7"],
    ["#e6f6ff", "#fff8e7"],
    ["#fde047", "#ffd23f"],
    ["#facc15", "#ffd23f"],
    ["#fef08a", "#ffe57f"],
    ["#4ade80", "#38e59d"],
    ["#22c55e", "#38e59d"],
    ["#f87171", "#ff5e6c"],
    ["#fb7185", "#ff5e6c"],
    ["#ef4444", "#ff5e6c"],
    ["#f97316", "#ff9248"],
  ]);

  const RGBA_CACHE = new Map();
  const FONT_CACHE = new Map();
  const RGBA_RE = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i;

  function remapColorString(val) {
    if (typeof val !== "string" || val.length === 0) return val;
    const trimmed = val.trim();
    const low = trimmed.toLowerCase();
    const direct = COLOR_REMAP.get(low);
    if (direct !== undefined) return direct;

    if (low.startsWith("rgb")) {
      const cached = RGBA_CACHE.get(low);
      if (cached !== undefined) return cached;
      let out = val;
      const m = RGBA_RE.exec(low);
      if (m) {
        const r = Number(m[1]);
        const g = Number(m[2]);
        const b = Number(m[3]);
        const a = m[4];
        if (r <= 25 && g <= 35 && b <= 60) {
          out = a !== undefined ? `rgba(22, 19, 38, ${a})` : "#161326";
        }
      }
      if (RGBA_CACHE.size < 256) RGBA_CACHE.set(low, out);
      return out;
    }
    return val;
  }

  function isOpaqueBgColor(styleVal) {
    if (typeof styleVal !== "string") return false;
    const low = styleVal.trim().toLowerCase();
    if (low.startsWith("#")) return low.length === 4 || low.length === 7;
    if (low.startsWith("rgb(")) return true;
    if (low.startsWith("rgba(")) {
      const m = RGBA_RE.exec(low);
      if (!m || m[4] === undefined) return false;
      return Number(m[4]) >= 0.85;
    }
    return false;
  }

  function remapFontString(val) {
    if (typeof val !== "string") return val;
    const cached = FONT_CACHE.get(val);
    if (cached !== undefined) return cached;
    let out = val
      .replace(/\bbold\b/gi, "900")
      .replace(/(?:system-ui|-apple-system|segoe ui|sans-serif|monospace)(?:\s*,\s*(?:system-ui|-apple-system|segoe ui|sans-serif|monospace))*/gi, '"Fredoka", "Nunito", "Trebuchet MS", system-ui, sans-serif');
    if (FONT_CACHE.size < 256) FONT_CACHE.set(val, out);
    return out;
  }

  let halftoneCanvas = null;
  const halftonePatterns = new WeakMap();
  function getHalftonePattern(ctx) {
    if (!halftoneCanvas) {
      halftoneCanvas = document.createElement("canvas");
      halftoneCanvas.width = 16;
      halftoneCanvas.height = 16;
      const hctx = halftoneCanvas.getContext("2d");
      if (hctx) {
        hctx.fillStyle = "rgba(255, 248, 231, 0.045)";
        hctx.beginPath();
        hctx.arc(4, 4, 1.35, 0, Math.PI * 2);
        hctx.arc(12, 12, 1.35, 0, Math.PI * 2);
        hctx.fill();
      }
    }
    let pat = halftonePatterns.get(ctx);
    if (!pat) {
      pat = ctx.createPattern(halftoneCanvas, "repeat");
      if (pat) halftonePatterns.set(ctx, pat);
    }
    return pat;
  }

  if (typeof CanvasRenderingContext2D !== "undefined") {
    const proto = CanvasRenderingContext2D.prototype;
    const fillDesc = Object.getOwnPropertyDescriptor(proto, "fillStyle");
    const strokeDesc = Object.getOwnPropertyDescriptor(proto, "strokeStyle");
    const fontDesc = Object.getOwnPropertyDescriptor(proto, "font");
    const origFillRect = proto.fillRect;
    const origFillText = proto.fillText;
    const origStrokeText = proto.strokeText;

    if (fillDesc && fillDesc.set && fillDesc.get) {
      Object.defineProperty(proto, "fillStyle", {
        configurable: true,
        enumerable: true,
        get() {
          return fillDesc.get.call(this);
        },
        set(v) {
          const mapped = typeof v === "string" ? remapColorString(v) : v;
          this.__spawnLastFill = mapped;
          fillDesc.set.call(this, mapped);
        },
      });
    }

    if (strokeDesc && strokeDesc.set && strokeDesc.get) {
      Object.defineProperty(proto, "strokeStyle", {
        configurable: true,
        enumerable: true,
        get() {
          return strokeDesc.get.call(this);
        },
        set(v) {
          strokeDesc.set.call(this, typeof v === "string" ? remapColorString(v) : v);
        },
      });
    }

    if (fontDesc && fontDesc.set && fontDesc.get) {
      Object.defineProperty(proto, "font", {
        configurable: true,
        enumerable: true,
        get() {
          return fontDesc.get.call(this);
        },
        set(v) {
          fontDesc.set.call(this, remapFontString(v));
        },
      });
    }

    proto.fillRect = function (x, y, w, h) {
      origFillRect.call(this, x, y, w, h);
      if (
        !window.__SPAWN_BRIDGE_NO_HALFTONE &&
        this.canvas &&
        this.canvas.id === "cv" &&
        x <= 1 &&
        y <= 1 &&
        w >= 510 &&
        h >= 510 &&
        this.globalAlpha >= 0.85 &&
        isOpaqueBgColor(this.__spawnLastFill)
      ) {
        const pat = getHalftonePattern(this);
        if (pat) {
          const prev = fillDesc ? fillDesc.get.call(this) : this.fillStyle;
          if (fillDesc && fillDesc.set) fillDesc.set.call(this, pat);
          else this.fillStyle = pat;
          origFillRect.call(this, x, y, w, h);
          if (fillDesc && fillDesc.set) fillDesc.set.call(this, prev);
          else this.fillStyle = prev;
        }
      }
    };

    proto.fillText = function (text, x, y, maxWidth) {
      let str = String(text);
      if (str.indexOf("revenir au vaisseau") !== -1) {
        str = str.replace(/revenir au vaisseau/g, "revenir au jeu");
      }
      const fontStr = fontDesc ? fontDesc.get.call(this) : this.font;
      const pxMatch = /(\d+(?:\.\d+)?)px/i.exec(fontStr || "");
      const fontPx = pxMatch ? parseFloat(pxMatch[1]) : 12;
      if (fontPx >= 18 && this.globalAlpha >= 0.35 && origStrokeText) {
        const prevStroke = strokeDesc ? strokeDesc.get.call(this) : this.strokeStyle;
        const prevLW = this.lineWidth;
        const prevJoin = this.lineJoin;
        try {
          if (strokeDesc && strokeDesc.set) strokeDesc.set.call(this, "#161326");
          else this.strokeStyle = "#161326";
          this.lineWidth = Math.max(3, Math.round(fontPx * 0.16));
          this.lineJoin = "round";
          if (maxWidth !== undefined) origStrokeText.call(this, str, x, y, maxWidth);
          else origStrokeText.call(this, str, x, y);
        } finally {
          if (strokeDesc && strokeDesc.set) strokeDesc.set.call(this, prevStroke);
          else this.strokeStyle = prevStroke;
          this.lineWidth = prevLW;
          this.lineJoin = prevJoin;
        }
      }
      if (maxWidth !== undefined) origFillText.call(this, str, x, y, maxWidth);
      else origFillText.call(this, str, x, y);
    };
  }

  // --- 5. Protocole Host MiniGD (ready, config, reset, stats, action, audio, exit) ---
  function readMeta() {
    const el = document.querySelector("script[data-spawn-minigame], script[data-minigd]");
    if (!el || !el.textContent) return {};
    try {
      const parsed = JSON.parse(el.textContent);
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function postToHost(payload) {
    if (!isEmbedded || destroyed || !window.parent || window.parent === window) return;
    try { window.parent.postMessage(payload, "*"); } catch (_e) {}
  }

  let meta = {};
  let audioBtn = null;
  let actionBtns = [];
  let statEl = null;
  let lastStatText = null;
  let lastActionSig = null;

  function inspectBarButtons() {
    audioBtn = null;
    actionBtns = [];
    const barBtns = Array.from(document.querySelectorAll(".bar button"));
    for (const btn of barBtns) {
      const oc = btn.getAttribute("onclick") || "";
      if (oc.includes("toggleSpawnHelp") || oc.includes("resetGame") || oc.includes("sendResultAndExit")) {
        continue;
      }
      if (btn.id === "btnMute" || oc.includes("toggleMute")) {
        audioBtn = btn;
        continue;
      }
      actionBtns.push(btn);
    }
  }

  function buildExtraActionsSnapshot() {
    if (actionBtns.length < 2) return undefined;
    return actionBtns.map((b, idx) => ({
      id: `extra_${idx}`,
      label: (b.textContent || "").trim(),
      title: b.getAttribute("title") || "",
      active: b.classList.contains("active"),
    }));
  }

  function syncStatsToHost(force) {
    if (!isEmbedded || destroyed) return;
    const txt = statEl ? (statEl.textContent || "").trim() : "";
    const extraActions = buildExtraActionsSnapshot();
    const singleActionLabel = actionBtns.length === 1 ? (actionBtns[0].textContent || "").trim() : "";
    const actionSig = singleActionLabel + "|" + JSON.stringify(extraActions || []);
    if (!force && txt === lastStatText && actionSig === lastActionSig) return;
    lastStatText = txt;
    lastActionSig = actionSig;
    const msg = { type: "minigd_stats", text: txt };
    if (actionBtns.length === 1 && singleActionLabel) {
      msg.actionLabel = singleActionLabel;
    }
    if (extraActions) {
      msg.extraActions = extraActions;
    }
    postToHost(msg);
  }

  function buildResetPayload(d) {
    const p = (d && typeof d.params === "object" && d.params) ? d.params : {};
    const t = (d && typeof d.texts === "object" && d.texts) ? d.texts : {};
    const m = (d && typeof d.meta === "object" && d.meta) ? d.meta : meta;
    const mergedCustom = Object.assign({}, p, (d && typeof d.custom === "object" && d.custom) ? d.custom : {});
    return Object.assign({}, mergedCustom, {
      custom: mergedCustom,
      params: Object.assign({}, p),
      texts: Object.assign({}, t),
      meta: Object.assign({}, m),
    });
  }

  function initBridgeAfterDom() {
    if (isEmbedded && document.body) {
      document.body.classList.add("minigd-embedded");
    }
    meta = readMeta();
    inspectBarButtons();
    statEl = document.getElementById("stat");

    if (statEl && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => syncStatsToHost(false));
      obs.observe(statEl, { childList: true, characterData: true, subtree: true });
    }
    for (const btn of actionBtns) {
      if (typeof MutationObserver !== "undefined") {
        const bObs = new MutationObserver(() => syncStatsToHost(false));
        bObs.observe(btn, { attributes: true, attributeFilter: ["class"], childList: true, characterData: true, subtree: true });
      }
    }

    const extraActions = buildExtraActionsSnapshot();
    const capabilities = {
      action: actionBtns.length === 1,
      audio: Boolean(audioBtn) || trackedAudioContexts.size > 0 || Boolean(meta.hasAudio),
    };
    if (extraActions) {
      capabilities.extraActions = extraActions;
    }

    const readyMsg = {
      type: "minigd_ready",
      id: String(meta.id || "spawn_minigd"),
      meta,
      capabilities,
    };
    if (actionBtns.length === 1) {
      readyMsg.actionLabel = (actionBtns[0].textContent || "").trim();
    }
    postToHost(readyMsg);
    syncStatsToHost(true);
  }

  window.addEventListener("message", (ev) => {
    const d = ev && ev.data;
    if (!d || typeof d !== "object" || destroyed) return;

    if (d.type === "minigd_config" || d.type === "minigd_reset") {
      if (d.meta && typeof d.meta === "object") {
        meta = Object.assign({}, meta, d.meta);
      }
      const payload = buildResetPayload(d);
      window.__SPAWN_INIT_CTX = payload;
      if (typeof window.resetGame === "function") {
        try { window.resetGame(payload); } catch (e) { console.error("[SpawnBridge] resetGame error:", e); }
      }
      triggerPreviewFrame();
      syncStatsToHost(true);
    } else if (d.type === "minigd_pause") {
      setPausedState(true);
    } else if (d.type === "minigd_resume" || d.type === "minigd_start") {
      setPausedState(false);
      syncStatsToHost(false);
    } else if (d.type === "minigd_action") {
      const act = String(d.action || "");
      if (act === "fire" && actionBtns.length === 1) {
        try { actionBtns[0].click(); } catch (_e) {}
      } else if (act.startsWith("extra_")) {
        const idx = parseInt(act.slice("extra_".length), 10);
        if (Number.isFinite(idx) && actionBtns[idx]) {
          try { actionBtns[idx].click(); } catch (_e) {}
        }
      }
      syncStatsToHost(true);
    } else if (d.type === "minigd_toggle_audio") {
      if (audioBtn) {
        try { audioBtn.click(); } catch (_e) {}
        const lbl = (audioBtn.textContent || "").trim();
        const mutedNow = lbl.includes("🔇");
        if (typeof window.__spawnBridgeSetAudioMuted === "function") {
          window.__spawnBridgeSetAudioMuted(mutedNow);
        }
        postToHost({ type: "minigd_audio_state", enabled: !mutedNow });
      } else {
        const nextMuted = d.enabled !== undefined ? !Boolean(d.enabled) : !audioMuted;
        if (typeof window.__spawnBridgeSetAudioMuted === "function") {
          window.__spawnBridgeSetAudioMuted(nextMuted);
        } else {
          audioMuted = nextMuted;
        }
        postToHost({ type: "minigd_audio_state", enabled: !audioMuted });
      }
    } else if (d.type === "minigd_destroy") {
      destroyed = true;
      paused = true;
      pendingRafs.clear();
      for (const realId of activeRealRafs.values()) {
        try { origCancelRaf(realId); } catch (_e) {}
      }
      activeRealRafs.clear();
      if (typeof window.__spawnBridgeSetAudioMuted === "function") {
        window.__spawnBridgeSetAudioMuted(true);
      }
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isEmbedded && !paused && !destroyed) {
      const helpOv = document.getElementById("spawn-help-overlay");
      if (helpOv && helpOv.classList.contains("open") && typeof window.toggleSpawnHelp === "function") {
        window.toggleSpawnHelp(false);
        return;
      }
      postToHost({ type: "minigd_exit", id: String(meta.id || "spawn_minigd") });
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBridgeAfterDom, { once: true });
  } else {
    queueMicrotask(initBridgeAfterDom);
  }
})();
