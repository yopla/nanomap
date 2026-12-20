// Lecteur de Montage allégé pour le mode Export User (sans éditeur timeline Studio).
(function () {
  const TRACK_COUNT = 11;
  const MIN_CLIP_DURATION = 0.3;
  const DEFAULT_CLIP_DURATION = 4.0;
  const DETERMINISTIC_FIXED_DT = 1.0 / 30.0;

  const CHORALE_CHAPTERS = [
    { time: 0.0, label: "1. Carol of the Bells" },
    { time: 52.8, label: "2. Deck the Halls" },
    { time: 105.6, label: "3. Ar Verjelenn" },
    { time: 158.6, label: "4. Ar Bennerezh" },
    { time: 216.0, label: "5. Les Anges (Gloria)" },
    { time: 299.2, label: "6. Compère Guilleri" }
  ];

  const CHOIR_LIGHT_PRESETS = {
    daylight: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.0,
      dimColor: "#0a0814",
      spotColor: "#fde047",
      spotColorAlt: "#ffffff",
      idleSingerBrightness: 1.0,
      activeSingerBrightness: 1.0,
      carillonIdleBrightness: 1.0,
      beamAlpha: 0.0,
      poolAlpha: 0.0,
      flicker: 0.0,
      decorWashAlpha: 0.0,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "none",
      fxBoost: 1.0,
      dramaticPulse: 0.0,
      focusCarillon: false
    },
    candle_dark: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.84,
      dimColor: "#090712",
      spotColor: "#ffbe5c",
      spotColorAlt: "#f59e0b",
      idleSingerBrightness: 0.52,
      activeSingerBrightness: 1.08,
      carillonIdleBrightness: 0.32,
      beamAlpha: 0.18,
      poolAlpha: 0.40,
      flicker: 0.36,
      decorWashAlpha: 0.0,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "none",
      fxBoost: 1.05,
      dramaticPulse: 0.0,
      focusCarillon: false
    },
    candle_gothic: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.78,
      dimColor: "#110818",
      spotColor: "#ffa94d",
      spotColorAlt: "#e05b47",
      idleSingerBrightness: 0.58,
      activeSingerBrightness: 1.10,
      carillonIdleBrightness: 0.44,
      beamAlpha: 0.22,
      poolAlpha: 0.44,
      flicker: 0.44,
      decorWashAlpha: 0.16,
      decorWashColor: "#9a3412",
      decorWashColorAlt: "#f59e0b",
      decorWashPattern: "cathedral",
      fxBoost: 1.20,
      dramaticPulse: 0.18,
      focusCarillon: false
    },
    dramatic_storm: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.86,
      dimColor: "#06081a",
      spotColor: "#38bdf8",
      spotColorAlt: "#f43f5e",
      idleSingerBrightness: 0.32,
      activeSingerBrightness: 0.94,
      carillonIdleBrightness: 0.38,
      beamAlpha: 0.24,
      poolAlpha: 0.46,
      flicker: 0.55,
      decorWashAlpha: 0.30,
      decorWashColor: "#4338ca",
      decorWashColorAlt: "#38bdf8",
      decorWashPattern: "cathedral",
      fxBoost: 1.72,
      dramaticPulse: 0.75,
      focusCarillon: false
    },
    dramatic_eclipse: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.88,
      dimColor: "#0a0414",
      spotColor: "#fbbf24",
      spotColorAlt: "#ec4899",
      idleSingerBrightness: 0.28,
      activeSingerBrightness: 1.05,
      carillonIdleBrightness: 0.35,
      beamAlpha: 0.26,
      poolAlpha: 0.50,
      flicker: 0.22,
      decorWashAlpha: 0.26,
      decorWashColor: "#7c3aed",
      decorWashColorAlt: "#fbbf24",
      decorWashPattern: "horizon",
      fxBoost: 1.75,
      dramaticPulse: 0.72,
      focusCarillon: false
    },
    twilight_williams: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.44,
      dimColor: "#17143c",
      spotColor: "#93c5fd",
      spotColorAlt: "#e879f9",
      idleSingerBrightness: 0.80,
      activeSingerBrightness: 1.08,
      carillonIdleBrightness: 0.92,
      beamAlpha: 0.16,
      poolAlpha: 0.36,
      flicker: 0.08,
      decorWashAlpha: 0.0,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "none",
      fxBoost: 1.05,
      dramaticPulse: 0.0,
      focusCarillon: true
    },
    starlight_climax: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.30,
      dimColor: "#131738",
      spotColor: "#fde047",
      spotColorAlt: "#bae6fd",
      idleSingerBrightness: 0.86,
      activeSingerBrightness: 1.14,
      carillonIdleBrightness: 0.96,
      beamAlpha: 0.22,
      poolAlpha: 0.46,
      flicker: 0.12,
      decorWashAlpha: 0.24,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "cathedral",
      fxBoost: 1.40,
      dramaticPulse: 0.18,
      focusCarillon: true
    },
    solo_spot: {
      focusMode: "solo",
      focusSingers: null,
      ambientDim: 0.86,
      dimColor: "#0b0618",
      spotColor: "#fde047",
      spotColorAlt: "#38bdf8",
      idleSingerBrightness: 0.22,
      activeSingerBrightness: 1.24,
      carillonIdleBrightness: 0.38,
      beamAlpha: 0.34,
      poolAlpha: 0.58,
      flicker: 0.14,
      decorWashAlpha: 0.0,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "none",
      fxBoost: 1.20,
      dramaticPulse: 0.15,
      focusCarillon: false
    },
    decor_reveal: {
      focusMode: "decor",
      focusSingers: null,
      ambientDim: 0.14,
      dimColor: "#141030",
      spotColor: "#93c5fd",
      spotColorAlt: "#818cf8",
      idleSingerBrightness: 0.32,
      activeSingerBrightness: 0.62,
      carillonIdleBrightness: 0.48,
      beamAlpha: 0.08,
      poolAlpha: 0.18,
      flicker: 0.06,
      decorWashAlpha: 0.46,
      decorWashColor: "#6366f1",
      decorWashColorAlt: "#38bdf8",
      decorWashPattern: "walls",
      fxBoost: 1.05,
      dramaticPulse: 0.20,
      focusCarillon: false
    },
    decor_gold: {
      focusMode: "decor",
      focusSingers: null,
      ambientDim: 0.12,
      dimColor: "#1c1208",
      spotColor: "#fbbf24",
      spotColorAlt: "#f97316",
      idleSingerBrightness: 0.48,
      activeSingerBrightness: 0.78,
      carillonIdleBrightness: 0.64,
      beamAlpha: 0.12,
      poolAlpha: 0.24,
      flicker: 0.10,
      decorWashAlpha: 0.44,
      decorWashColor: "#fbbf24",
      decorWashColorAlt: "#f97316",
      decorWashPattern: "sweep",
      fxBoost: 1.20,
      dramaticPulse: 0.25,
      focusCarillon: false
    },
    decor_cathedral: {
      focusMode: "decor",
      focusSingers: null,
      ambientDim: 0.10,
      dimColor: "#141028",
      spotColor: "#fde047",
      spotColorAlt: "#60a5fa",
      idleSingerBrightness: 0.56,
      activeSingerBrightness: 0.88,
      carillonIdleBrightness: 0.74,
      beamAlpha: 0.18,
      poolAlpha: 0.36,
      flicker: 0.10,
      decorWashAlpha: 0.52,
      decorWashColor: "#fde047",
      decorWashColorAlt: "#60a5fa",
      decorWashPattern: "cathedral",
      fxBoost: 1.50,
      dramaticPulse: 0.25,
      focusCarillon: true
    },
    fx_showcase: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.78,
      dimColor: "#0e1030",
      spotColor: "#7dd3fc",
      spotColorAlt: "#c084fc",
      idleSingerBrightness: 0.34,
      activeSingerBrightness: 0.72,
      carillonIdleBrightness: 0.38,
      beamAlpha: 0.12,
      poolAlpha: 0.24,
      flicker: 0.10,
      decorWashAlpha: 0.08,
      decorWashColor: "#38bdf8",
      decorWashColorAlt: "#c084fc",
      decorWashPattern: "none",
      fxBoost: 1.65,
      dramaticPulse: 0.30,
      focusCarillon: false
    },
    fx_snow: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.80,
      dimColor: "#081226",
      spotColor: "#bae6fd",
      spotColorAlt: "#e0f2fe",
      idleSingerBrightness: 0.36,
      activeSingerBrightness: 0.78,
      carillonIdleBrightness: 0.40,
      beamAlpha: 0.14,
      poolAlpha: 0.28,
      flicker: 0.08,
      decorWashAlpha: 0.08,
      decorWashColor: "#93c5fd",
      decorWashColorAlt: "#e0f2fe",
      decorWashPattern: "none",
      fxBoost: 1.70,
      dramaticPulse: 0.22,
      focusCarillon: false
    },
    fx_breton: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.66,
      dimColor: "#0e1a1f",
      spotColor: "#fbbf24",
      spotColorAlt: "#34d399",
      idleSingerBrightness: 0.46,
      activeSingerBrightness: 0.84,
      carillonIdleBrightness: 0.54,
      beamAlpha: 0.14,
      poolAlpha: 0.30,
      flicker: 0.12,
      decorWashAlpha: 0.14,
      decorWashColor: "#fbbf24",
      decorWashColorAlt: "#34d399",
      decorWashPattern: "horizon",
      fxBoost: 1.60,
      dramaticPulse: 0.24,
      focusCarillon: false
    },
    fx_spindle: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.84,
      dimColor: "#120a04",
      spotColor: "#fbbf24",
      spotColorAlt: "#fef3c7",
      idleSingerBrightness: 0.30,
      activeSingerBrightness: 0.66,
      carillonIdleBrightness: 0.34,
      beamAlpha: 0.16,
      poolAlpha: 0.34,
      flicker: 0.28,
      decorWashAlpha: 0.0,
      decorWashColor: "#fbbf24",
      decorWashColorAlt: "#fef3c7",
      decorWashPattern: "none",
      fxBoost: 1.75,
      dramaticPulse: 0.36,
      focusCarillon: false
    },
    fx_aurora: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.72,
      dimColor: "#0c1330",
      spotColor: "#7dd3fc",
      spotColorAlt: "#c084fc",
      idleSingerBrightness: 0.42,
      activeSingerBrightness: 0.80,
      carillonIdleBrightness: 0.46,
      beamAlpha: 0.14,
      poolAlpha: 0.28,
      flicker: 0.08,
      decorWashAlpha: 0.16,
      decorWashColor: "#60a5fa",
      decorWashColorAlt: "#fde047",
      decorWashPattern: "horizon",
      fxBoost: 1.65,
      dramaticPulse: 0.28,
      focusCarillon: false
    },
    fx_fireflies: {
      focusMode: "fx",
      focusSingers: null,
      ambientDim: 0.78,
      dimColor: "#0c1228",
      spotColor: "#7dd3fc",
      spotColorAlt: "#a5b4fc",
      idleSingerBrightness: 0.34,
      activeSingerBrightness: 0.72,
      carillonIdleBrightness: 0.38,
      beamAlpha: 0.14,
      poolAlpha: 0.28,
      flicker: 0.16,
      decorWashAlpha: 0.0,
      decorWashColor: "#7dd3fc",
      decorWashColorAlt: "#a5b4fc",
      decorWashPattern: "none",
      fxBoost: 1.62,
      dramaticPulse: 0.15,
      focusCarillon: false
    },
    festive_tutti: {
      focusMode: "choir",
      focusSingers: null,
      ambientDim: 0.24,
      dimColor: "#1a0f2e",
      spotColor: "#fde047",
      spotColorAlt: "#fb7185",
      idleSingerBrightness: 0.84,
      activeSingerBrightness: 1.16,
      carillonIdleBrightness: 0.94,
      beamAlpha: 0.22,
      poolAlpha: 0.44,
      flicker: 0.12,
      decorWashAlpha: 0.26,
      decorWashColor: "#fbbf24",
      decorWashColorAlt: "#fb7185",
      decorWashPattern: "horizon",
      fxBoost: 1.45,
      dramaticPulse: 0.22,
      focusCarillon: true
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function roundTime(t) {
    return Math.round(Math.max(0, t) * 1000) / 1000;
  }

  function formatTimecode(sec) {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    const totalSec = Math.floor(safe + 0.0001);
    const s = totalSec % 60;
    const m = Math.floor(totalSec / 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function lerpNum(a, b, t) {
    return a + (b - a) * t;
  }

  function smooth01(x) {
    const u = clamp(x, 0.0, 1.0);
    return u * u * u * (u * (u * 6.0 - 15.0) + 10.0);
  }

  function parseHexRgb(hex, fallback) {
    const clean = String(hex || "").replace("#", "").trim();
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
    } else if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
    }
    return fallback || [255, 255, 255];
  }

  function lerpHexColor(hexA, hexB, u) {
    const t = clamp(u, 0.0, 1.0);
    if (t <= 0.0) return String(hexA || "#ffffff");
    if (t >= 1.0) return String(hexB || "#ffffff");
    const a = parseHexRgb(hexA, [10, 8, 20]);
    const b = parseHexRgb(hexB, [255, 255, 255]);
    const toHex = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
    return "#" + toHex(lerpNum(a[0], b[0], t)) + toHex(lerpNum(a[1], b[1], t)) + toHex(lerpNum(a[2], b[2], t));
  }

  function wallNameToWorldDirs(wallName, uOpt, vOpt) {
    const key = String(wallName || "front").toLowerCase();
    const u = Number.isFinite(Number(uOpt)) ? Number(uOpt) : 0.5;
    const v = Number.isFinite(Number(vOpt)) ? Number(vOpt) : 0.5;
    const w2 = 1.2;
    const d2 = 1.312;
    const hFb = 1.472;
    const hCour = 1.072;
    const hJar = 0.784;
    const solDepth = 2.368;
    const pX = 0.256;
    const pY = 1.450;
    const cy = 0.6;
    const dirFromPoint = (px, py, pz) => {
      const dx = px;
      const dy = py - cy;
      const dz = pz;
      const len = Math.hypot(dx, dy, dz) || 1.0;
      return [dx / len, dy / len, dz / len];
    };
    if (key === "all4") {
      return [
        dirFromPoint(-w2 + u * 2.0 * w2, hFb * (1.0 - v), -d2),
        dirFromPoint(w2, hCour * (1.0 - v), -d2 + u * 2.0 * d2),
        dirFromPoint(w2 - u * 2.0 * w2, hFb * (1.0 - v), d2),
        dirFromPoint(-w2, hJar * (1.0 - v), d2 - u * 2.0 * d2)
      ];
    }
    if (key === "cour") return [dirFromPoint(w2, hCour * (1.0 - v), -d2 + u * 2.0 * d2)];
    if (key === "back") return [dirFromPoint(w2 - u * 2.0 * w2, hFb * (1.0 - v), d2)];
    if (key === "jar") return [dirFromPoint(-w2, hJar * (1.0 - v), d2 - u * 2.0 * d2)];
    if (key === "sol") return [dirFromPoint(-w2 + u * 2.0 * w2, 0.0, -d2 + v * solDepth)];
    if (key === "top_cour") return [dirFromPoint(pX + v * (w2 - pX), pY + v * (hCour - pY), -d2 + u * 2.0 * d2)];
    if (key === "top_jar") return [dirFromPoint(pX + v * (-w2 - pX), pY + v * (hJar - pY), d2 - u * 2.0 * d2)];
    return [dirFromPoint(-w2 + u * 2.0 * w2, hFb * (1.0 - v), -d2)];
  }

  window.initH2MontagePlayer = function initH2MontagePlayer(deps) {
    const config = (deps && deps.config) || {};
    const brume = deps && deps.brume;
    const ripple = deps && deps.ripple;
    const bebete = deps && deps.bebete;
    const kani = deps && deps.kani;
    const sauteur = deps && deps.sauteur;
    const poulpe = deps && deps.poulpe;
    const typo = deps && deps.typo;
    const dinoChoir = deps && deps.dinoChoir;
    const disableStartOverlay = Boolean(deps && deps.disableStartOverlay);
    const effectApis = { brume, ripple, bebete, kani, sauteur, poulpe, typo };

    const tracks = [];
    for (let i = 0; i < TRACK_COUNT; i++) {
      tracks.push({ index: i, muted: false, isLumaMask: false });
    }

    const clips = [];
    let nextClipId = 1;
    let currentTime = 0;
    let isPlaying = false;
    let loopEnabled = true;
    let evalCacheDirty = true;
    let exactContentDurationCache = 0;
    let triggerTypoClipsCache = [];
    let triggerRippleClipsCache = [];
    let triggerScoreClipsCache = [];
    let triggerCarillonClipsCache = [];
    let triggerTransitionClipsCache = [];
    let triggerHatClipsSortedCache = [];
    let triggerCarillonSwapClipsSortedCache = [];
    let triggerLightClipsSortedCache = [];
    const lastEffectStates = Object.create(null);

    let bebeteSimTime = -1;
    let bebeteSimSig = "";
    const bebeteFiredTriggers = new Set();
    const firedFakeoutCoughs = new Set();
    let lastFakeoutEvalTime = -1;

    // UI elements (optional, created only when DOM body exists and clips are present)
    let startOverlayEl = null;
    let barEl = null;
    let playBtnEl = null;
    let restartBtnEl = null;
    let timecodeEl = null;
    let seekEl = null;
    let chapterEl = null;
    let soundBtnEl = null;
    let collapseBtnEl = null;
    let isScrubbingBar = false;
    let isCollapsed = false;
    let barVisible = false;
    let chapters = [];
    let uiBuilt = false;
    let lastUiFrameAt = 0;
    let gestureUnlockBound = false;
    let firstGestureStartDone = false;
    const INTRO_COUGH_DURATION = 5.1;
    let introCoughActive = false;
    let introCoughElapsed = 0;
    let introBreathFired = false;
    let introCough1Fired = false;
    let introCough2Fired = false;

    function getAudioEngine() {
      return typeof window !== "undefined" ? window.H2AudioEngine : null;
    }

    function invalidateEvalCache() {
      evalCacheDirty = true;
    }

    function ensureEvalCache() {
      if (!evalCacheDirty) return;
      let maxEnd = 0;
      const typoList = [];
      const rippleList = [];
      const scoreList = [];
      const carillonList = [];
      const transitionList = [];
      const hatList = [];
      const carSwapList = [];
      const lightList = [];

      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        if (!c) continue;
        const end = c.start + c.duration;
        if (end > maxEnd) maxEnd = end;
        if (c.kind === "trigger") {
          const tt = c.triggerType;
          if (tt === "typo") typoList.push(c);
          else if (tt === "ripple") rippleList.push(c);
          else if (tt === "audio_score" || tt === "audio_drone" || tt === "audio_chord") scoreList.push(c);
          else if (tt === "choir_carillon") carillonList.push(c);
          else if (
            tt === "choir_snow" || tt === "choir_gust" || tt === "choir_spindle" ||
            tt === "choir_fx" || tt === "choir_dance" || tt === "choir_turn" ||
            tt === "choir_swap" || tt === "choir_wave" || tt === "choir_spin" ||
            tt === "choir_cleanup" || tt === "choir_fakeout"
          ) {
            transitionList.push(c);
          } else if (tt === "choir_hats") hatList.push(c);
          else if (tt === "choir_carillon_swap") carSwapList.push(c);
          else if (tt === "choir_light") lightList.push(c);
        }
      }

      const byTrack = (a, b) => a.track - b.track;
      const byStartTrack = (a, b) => (a.start - b.start) || (a.track - b.track);
      typoList.sort(byTrack);
      rippleList.sort(byTrack);
      scoreList.sort(byTrack);
      carillonList.sort(byTrack);
      transitionList.sort(byTrack);
      hatList.sort(byStartTrack);
      carSwapList.sort(byStartTrack);
      lightList.sort(byStartTrack);

      exactContentDurationCache = roundTime(maxEnd);
      triggerTypoClipsCache = typoList;
      triggerRippleClipsCache = rippleList;
      triggerScoreClipsCache = scoreList;
      triggerCarillonClipsCache = carillonList;
      triggerTransitionClipsCache = transitionList;
      triggerHatClipsSortedCache = hatList;
      triggerCarillonSwapClipsSortedCache = carSwapList;
      triggerLightClipsSortedCache = lightList;
      evalCacheDirty = false;
    }

    function getExactContentDuration() {
      ensureEvalCache();
      return exactContentDurationCache;
    }

    function getContentDuration() {
      return Math.max(4, getExactContentDuration());
    }

    function getActiveLizardTriggers() {
      const list = [];
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        if (!c || c.disabled || c.kind !== "trigger") continue;
        if (tracks[c.track] && tracks[c.track].muted) continue;
        if (c.triggerType === "lizard_enter" || c.triggerType === "lizard_exit") {
          list.push(c);
        }
      }
      list.sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
      return list;
    }

    function isDrivingBebete() {
      return Boolean(bebete && typeof bebete.resetDeterministic === "function" && getActiveLizardTriggers().length > 0);
    }

    function buildBebeteSimSignature(triggers) {
      const p = bebete && bebete.params ? bebete.params : {};
      const parts = [
        String(p.seed !== undefined ? p.seed : 42),
        String(p.count || 5),
        String(p.size || 1),
        String(p.calmMode ? 1 : 0),
        String(p.creatureType || "lizard"),
        String(p.speed || 0.65)
      ];
      for (let i = 0; i < triggers.length; i++) {
        const c = triggers[i];
        const tp = c.triggerParams || {};
        parts.push(
          c.id + "@" + c.start + ":" + c.duration + ":" + c.triggerType + ":" +
          (tp.wall || "front") + ":" + (tp.u !== undefined ? tp.u : "") + ":" +
          (tp.v !== undefined ? tp.v : "") + ":" + (tp.seed !== undefined ? tp.seed : "") + ":" +
          (tp.stagger !== undefined ? tp.stagger : "")
        );
      }
      return parts.join("|");
    }

    function fireBebeteTrigger(c) {
      if (!bebete) return;
      const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
      if (c.triggerType === "lizard_enter" && typeof bebete.triggerDoorEnter === "function") {
        bebete.triggerDoorEnter({
          wall: tp.wall || "front",
          u: tp.u !== undefined ? tp.u : 0.16,
          v: tp.v !== undefined ? tp.v : 0.08,
          duration: c.duration,
          stagger: tp.stagger !== undefined ? tp.stagger : 0.45,
          seed: tp.seed
        });
      } else if (c.triggerType === "lizard_exit" && typeof bebete.triggerDoorExit === "function") {
        bebete.triggerDoorExit({
          wall: tp.wall || "front",
          u: tp.u !== undefined ? tp.u : 0.84,
          v: tp.v !== undefined ? tp.v : 0.08,
          duration: c.duration
        });
      }
    }

    function syncDeterministicBebete(t) {
      if (!bebete || typeof bebete.resetDeterministic !== "function") return;
      const triggers = getActiveLizardTriggers();
      if (triggers.length === 0) {
        bebeteSimTime = -1;
        bebeteSimSig = "";
        bebeteFiredTriggers.clear();
        return;
      }
      const targetT = Math.max(0.0, Number(t) || 0.0);
      const sig = buildBebeteSimSignature(triggers);
      const needsReset = bebeteSimTime < 0 || targetT < bebeteSimTime - 0.0005 || sig !== bebeteSimSig;
      if (needsReset) {
        const firstEnter = triggers.find((c) => c.triggerType === "lizard_enter");
        const baseSeed = firstEnter && firstEnter.triggerParams && firstEnter.triggerParams.seed !== undefined
          ? firstEnter.triggerParams.seed
          : (bebete.params ? bebete.params.seed : 42);
        bebete.setParam("enabled", true);
        bebete.resetDeterministic(baseSeed, { startHidden: true });
        bebeteSimTime = 0.0;
        bebeteSimSig = sig;
        bebeteFiredTriggers.clear();
      }
      for (let i = 0; i < triggers.length; i++) {
        const c = triggers[i];
        if (!bebeteFiredTriggers.has(c.id) && c.start <= bebeteSimTime + 1e-4 && c.start <= targetT + 1e-4) {
          bebeteFiredTriggers.add(c.id);
          fireBebeteTrigger(c);
        }
      }
      const maxSteps = 6000;
      let steps = 0;
      while (bebeteSimTime + DETERMINISTIC_FIXED_DT <= targetT + 1e-5 && steps < maxSteps) {
        const nextT = bebeteSimTime + DETERMINISTIC_FIXED_DT;
        for (let i = 0; i < triggers.length; i++) {
          const c = triggers[i];
          if (!bebeteFiredTriggers.has(c.id) && c.start <= nextT + 1e-4) {
            bebeteFiredTriggers.add(c.id);
            fireBebeteTrigger(c);
          }
        }
        bebete.step(DETERMINISTIC_FIXED_DT);
        bebeteSimTime = nextT;
        steps++;
      }
      if (steps === 0 && targetT === 0.0) {
        bebete.step(0.0);
      }
    }

    function evaluateTypoTriggers(t) {
      if (!typo || typeof typo.setTimelineTrigger !== "function") return;
      ensureEvalCache();
      let hasAnyTypoTrigger = false;
      let activeTypo = null;
      for (let i = 0; i < triggerTypoClipsCache.length; i++) {
        const c = triggerTypoClipsCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        hasAnyTypoTrigger = true;
        if (t >= c.start && t < c.start + c.duration) {
          activeTypo = c;
          break;
        }
      }
      if (typeof typo.setTimelineControlled === "function") {
        typo.setTimelineControlled(hasAnyTypoTrigger);
      }
      if (activeTypo) {
        const tp = activeTypo.triggerParams && typeof activeTypo.triggerParams === "object" ? activeTypo.triggerParams : {};
        const textOverrides = (typeof tp.titleText === "string" || typeof tp.subtitleText === "string")
          ? { titleText: tp.titleText, subtitleText: tp.subtitleText }
          : null;
        typo.setTimelineTrigger(tp.wall || "front", t - activeTypo.start, activeTypo.duration, tp.animStyle, textOverrides);
      } else if (typeof typo.clearTimelineTriggers === "function") {
        typo.clearTimelineTriggers();
      }
    }

    function evaluateRippleTriggers(t) {
      if (!ripple || typeof ripple.setTimelineRipples !== "function") return;
      ensureEvalCache();
      const maxLife = (ripple.params && typeof ripple.params.maxLife === "number") ? ripple.params.maxLife : 4.0;
      const activeRipples = [];
      let targetOverride = null;
      for (let i = 0; i < triggerRippleClipsCache.length; i++) {
        const c = triggerRippleClipsCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        if (t < c.start) continue;
        const life = Math.min(maxLife, Math.max(0.1, Number(c.duration) || maxLife));
        if (t >= c.start + life) continue;
        const age = t - c.start;
        const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
        let dirs;
        if (tp.azDeg !== undefined && tp.elDeg !== undefined && Number.isFinite(Number(tp.azDeg)) && Number.isFinite(Number(tp.elDeg))) {
          const azRad = (Number(tp.azDeg) * Math.PI) / 180.0;
          const elRad = (Number(tp.elDeg) * Math.PI) / 180.0;
          const cosEl = Math.cos(elRad);
          dirs = [[cosEl * Math.sin(azRad), Math.sin(elRad), -cosEl * Math.cos(azRad)]];
        } else {
          dirs = wallNameToWorldDirs(tp.wall || "front", tp.u, tp.v);
        }
        if (tp.target && !targetOverride) {
          targetOverride = tp.target;
        }
        for (let dIdx = 0; dIdx < dirs.length && activeRipples.length < 6; dIdx++) {
          const d = dirs[dIdx];
          const sd = typeof ripple.worldDirToSkyDir === "function"
            ? ripple.worldDirToSkyDir(d[0], d[1], d[2])
            : d;
          activeRipples.push({ dx: sd[0], dy: sd[1], dz: sd[2], age });
        }
      }
      if (activeRipples.length > 0) {
        ripple.setTimelineRipples(activeRipples, targetOverride || "upack");
      } else if (typeof ripple.clearTimelineRipples === "function") {
        ripple.clearTimelineRipples();
      }
    }

    function evaluateAudioScoreTriggers(t, isScrub) {
      const ae = getAudioEngine();
      if (!ae || typeof ae.syncTimelineScore !== "function") return;
      ensureEvalCache();
      const scoreClips = [];
      const carillonClips = [];
      for (let i = 0; i < triggerScoreClipsCache.length; i++) {
        const c = triggerScoreClipsCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        scoreClips.push(c);
      }
      for (let i = 0; i < triggerCarillonClipsCache.length; i++) {
        const c = triggerCarillonClipsCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        carillonClips.push(c);
      }
      const playingNow = Boolean(isPlaying && !isScrub);
      const states = ae.syncTimelineScore(scoreClips, t, playingNow);
      let mergedStates = Array.isArray(states) ? states.slice() : null;
      let hasFakeoutCough = false;

      if (!playingNow || lastFakeoutEvalTime < 0 || t < lastFakeoutEvalTime - 0.05 || t > lastFakeoutEvalTime + 1.0) {
        firedFakeoutCoughs.clear();
      }
      lastFakeoutEvalTime = playingNow ? t : -1;

      if (playingNow) {
        for (let i = 0; i < triggerTransitionClipsCache.length; i++) {
          const c = triggerTransitionClipsCache[i];
          if (!c || c.triggerType !== "choir_fakeout" || !tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
          const dur = Math.max(0.2, Number(c.duration) || 4.0);
          if (t < c.start || t > c.start + dur) continue;
          const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
          const coughs = Array.isArray(tp.coughs) ? tp.coughs : [];
          const rel = t - c.start;
          for (let k = 0; k < coughs.length; k++) {
            const cg = coughs[k];
            if (!cg || typeof cg !== "object") continue;
            const off = Math.max(0.0, Number(cg.offset) || 0.0);
            const seat = clamp(Math.round(Number(cg.seat) || 0), 0, 7);
            const style = cg.style === "dry_triple" ? "dry_triple" : "deep_double";
            const gain = clamp(Number(cg.gain !== undefined ? cg.gain : 0.48), 0.1, 1.0);
            const key = String(c.id || ("fk_" + i)) + ":" + k;
            if (rel >= off && rel <= off + 0.65 && !firedFakeoutCoughs.has(key)) {
              firedFakeoutCoughs.add(key);
              if (typeof ae.playCough === "function") {
                const pan = clamp(((seat - 3) / 3) * 0.55, -0.7, 0.7);
                ae.playCough({ voiceIndex: seat, style, pan, gain });
              }
            }
            const pulses = style === "dry_triple"
              ? [[0.0, 0.14], [0.17, 0.32], [0.36, 0.63]]
              : [[0.0, 0.17], [0.22, 0.53]];
            const cRel = rel - off;
            if (cRel >= 0.0 && cRel <= pulses[pulses.length - 1][1]) {
              for (let pIdx = 0; pIdx < pulses.length; pIdx++) {
                const p0 = pulses[pIdx][0];
                const p1 = pulses[pIdx][1];
                if (cRel >= p0 && cRel <= p1) {
                  const pulseP = clamp((cRel - p0) / Math.max(0.01, p1 - p0), 0.0, 1.0);
                  const mouth = (style === "dry_triple" ? 0.70 : 0.84) * Math.sin(pulseP * Math.PI) + 0.22;
                  if (!mergedStates) mergedStates = new Array(8).fill(null);
                  while (mergedStates.length <= seat) mergedStates.push(null);
                  if (!mergedStates[seat] || !mergedStates[seat].active) {
                    mergedStates[seat] = {
                      dinoIdx: seat,
                      active: true,
                      playing: true,
                      intensity: clamp(mouth * 0.95, 0.25, 1.1),
                      dynLevel: 0.92,
                      dynamic: "f",
                      articulation: "staccato",
                      mood: "playful",
                      phraseProgress: pulseP,
                      interval: 0,
                      accentAmt: 0.95,
                      vibratoDepth: 0.12,
                      afterRest: true,
                      midi: seat <= 1 ? 45 : 64,
                      pitchNorm: seat <= 1 ? 0.22 : 0.62,
                      vowel: style === "deep_double" ? "O" : "A",
                      animStyle: "cough",
                      ornament: "none",
                      role: seat <= 1 ? "bani" : "mtkmeli",
                      noteProgress: pulseP,
                      beatPhase: pulseP,
                      triggerId: c.id || "fakeout_cough",
                      noteIdx: k * 4 + pIdx,
                      noteKey: "fakeout_cough_" + key + "_" + pIdx,
                      noteDurSec: p1 - p0,
                      mouthAmp: mouth,
                      swing: 0.0,
                      label: ""
                    };
                    hasFakeoutCough = true;
                  }
                  break;
                }
              }
            }
          }
        }
      }

      if (dinoChoir && typeof dinoChoir.setTimelineVoiceStates === "function") {
        dinoChoir.setTimelineVoiceStates(playingNow && (scoreClips.length > 0 || hasFakeoutCough) ? mergedStates : null, playingNow);
      }
      if (typeof ae.syncTimelineCarillon === "function") {
        const carState = ae.syncTimelineCarillon(carillonClips, t, playingNow);
        if (dinoChoir && typeof dinoChoir.setTimelineCarillonState === "function") {
          dinoChoir.setTimelineCarillonState(playingNow && carillonClips.length > 0 ? carState : null, playingNow);
        }
      }
    }

    function evaluateChoirLightState(t) {
      const lighting = {
        active: false,
        preset: "daylight",
        focusMode: "choir",
        focusSingers: null,
        singerFocusWeights: new Array(12).fill(1.0),
        soloStrength: 0.0,
        fxHaloAlpha: 0.0,
        dramaticPulse: 0.0,
        focusCarillon: 0.0,
        ambientDim: 0.0,
        dimColor: "#0a0814",
        spotColor: "#fde047",
        spotColorAlt: "#ffffff",
        idleSingerBrightness: 1.0,
        activeSingerBrightness: 1.0,
        carillonIdleBrightness: 1.0,
        beamAlpha: 0.0,
        poolAlpha: 0.0,
        flicker: 0.0,
        decorWashAlpha: 0.0,
        decorWashColor: "#fde047",
        decorWashColorAlt: "#60a5fa",
        decorWashPattern: "none",
        prevDecorWashPattern: "none",
        prevDecorWashAlpha: 0.0,
        prevDecorWashColor: "#fde047",
        prevDecorWashColorAlt: "#60a5fa",
        fxBoost: 1.0,
        timeSec: t
      };
      if (triggerLightClipsSortedCache.length === 0) return lighting;

      for (let i = 0; i < triggerLightClipsSortedCache.length; i++) {
        const c = triggerLightClipsSortedCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        if (t < c.start) break;
        const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
        const dur = Math.max(0.2, Number(c.duration) || 4.8);
        const presetKey = typeof tp.preset === "string" && CHOIR_LIGHT_PRESETS[tp.preset] ? tp.preset : "candle_dark";
        const basePreset = CHOIR_LIGHT_PRESETS[presetKey] || CHOIR_LIGHT_PRESETS.candle_dark;

        const targetFocusMode = typeof tp.focusMode === "string" ? tp.focusMode : String(basePreset.focusMode || "choir");
        const rawFocusSingers = tp.focusSingers !== undefined ? tp.focusSingers : basePreset.focusSingers;
        const targetFocusSingers = Array.isArray(rawFocusSingers)
          ? rawFocusSingers.map((n) => Math.round(Number(n))).filter((n) => Number.isFinite(n) && n >= 0 && n < 12)
          : null;
        const targetAmbientDim = clamp(Number(tp.ambientDim !== undefined ? tp.ambientDim : basePreset.ambientDim), 0.0, 0.92);
        const targetDimColor = String(tp.dimColor || basePreset.dimColor);
        const targetSpotColor = String(tp.spotColor || basePreset.spotColor);
        const targetSpotColorAlt = String(tp.spotColorAlt || basePreset.spotColorAlt);
        const targetIdleB = clamp(Number(tp.idleSingerBrightness !== undefined ? tp.idleSingerBrightness : basePreset.idleSingerBrightness), 0.1, 1.3);
        const targetActiveB = clamp(Number(tp.activeSingerBrightness !== undefined ? tp.activeSingerBrightness : basePreset.activeSingerBrightness), 0.2, 1.4);
        const targetCarIdleB = clamp(Number(tp.carillonIdleBrightness !== undefined ? tp.carillonIdleBrightness : basePreset.carillonIdleBrightness), 0.1, 1.3);
        const targetBeamAlpha = clamp(Number(tp.beamAlpha !== undefined ? tp.beamAlpha : basePreset.beamAlpha), 0.0, 0.5);
        const targetPoolAlpha = clamp(Number(tp.poolAlpha !== undefined ? tp.poolAlpha : basePreset.poolAlpha), 0.0, 0.8);
        const targetFlicker = clamp(Number(tp.flicker !== undefined ? tp.flicker : basePreset.flicker), 0.0, 1.0);
        const targetDecorWashAlpha = clamp(Number(tp.decorWashAlpha !== undefined ? tp.decorWashAlpha : (basePreset.decorWashAlpha || 0.0)), 0.0, 0.65);
        const targetDecorWashColor = String(tp.decorWashColor || basePreset.decorWashColor || "#fde047");
        const targetDecorWashColorAlt = String(tp.decorWashColorAlt || basePreset.decorWashColorAlt || "#60a5fa");
        const targetDecorWashPattern = String(tp.decorWashPattern || basePreset.decorWashPattern || "none");
        const targetFxBoost = clamp(Number(tp.fxBoost !== undefined ? tp.fxBoost : (basePreset.fxBoost !== undefined ? basePreset.fxBoost : 1.0)), 0.5, 1.8);
        const targetDramaticPulse = clamp(Number(tp.dramaticPulse !== undefined ? tp.dramaticPulse : (basePreset.dramaticPulse || 0.0)), 0.0, 1.0);
        const targetFocusCarillon = Boolean(tp.focusCarillon !== undefined ? tp.focusCarillon : basePreset.focusCarillon) ? 1.0 : 0.0;

        const fadeIn = Math.max(0.0, Number(tp.fadeIn !== undefined ? tp.fadeIn : 1.2));
        let w = fadeIn <= 0.001 ? 1.0 : smooth01((t - c.start) / fadeIn);
        if (tp.persistAfter === false) {
          const fadeOut = Math.max(0.05, Number(tp.fadeOut !== undefined ? tp.fadeOut : 1.5));
          if (t >= c.start + dur) {
            w = 0.0;
          } else if (t > c.start + dur - fadeOut) {
            w *= 1.0 - smooth01((t - (c.start + dur - fadeOut)) / fadeOut);
          }
        }
        w = clamp(w, 0.0, 1.0);
        if (w <= 0.0001) continue;

        const hasTargetList = Boolean(targetFocusSingers && targetFocusSingers.length > 0);
        for (let s = 0; s < 12; s++) {
          let tw = 1.0;
          if (targetFocusMode === "solo" && hasTargetList) {
            tw = targetFocusSingers.includes(s) ? 1.0 : 0.0;
          } else if (targetFocusMode === "decor" || targetFocusMode === "fx") {
            tw = 0.25;
          }
          lighting.singerFocusWeights[s] = lerpNum(lighting.singerFocusWeights[s], tw, w);
        }
        lighting.soloStrength = lerpNum(lighting.soloStrength, targetFocusMode === "solo" ? 1.0 : 0.0, w);
        lighting.fxHaloAlpha = lerpNum(lighting.fxHaloAlpha, targetFocusMode === "fx" ? 1.0 : 0.0, w);
        lighting.dramaticPulse = lerpNum(lighting.dramaticPulse, targetDramaticPulse, w);
        lighting.focusCarillon = lerpNum(lighting.focusCarillon, targetFocusCarillon, w);

        lighting.ambientDim = lerpNum(lighting.ambientDim, targetAmbientDim, w);
        lighting.dimColor = lerpHexColor(lighting.dimColor, targetDimColor, w);
        lighting.spotColor = lerpHexColor(lighting.spotColor, targetSpotColor, w);
        lighting.spotColorAlt = lerpHexColor(lighting.spotColorAlt, targetSpotColorAlt, w);
        lighting.idleSingerBrightness = lerpNum(lighting.idleSingerBrightness, targetIdleB, w);
        lighting.activeSingerBrightness = lerpNum(lighting.activeSingerBrightness, targetActiveB, w);
        lighting.carillonIdleBrightness = lerpNum(lighting.carillonIdleBrightness, targetCarIdleB, w);
        lighting.beamAlpha = lerpNum(lighting.beamAlpha, targetBeamAlpha, w);
        lighting.poolAlpha = lerpNum(lighting.poolAlpha, targetPoolAlpha, w);
        lighting.flicker = lerpNum(lighting.flicker, targetFlicker, w);
        lighting.fxBoost = lerpNum(lighting.fxBoost, targetFxBoost, w);

        if (w < 0.999 && targetDecorWashPattern !== lighting.decorWashPattern && lighting.decorWashAlpha > 0.004) {
          lighting.prevDecorWashPattern = lighting.decorWashPattern;
          lighting.prevDecorWashColor = lighting.decorWashColor;
          lighting.prevDecorWashColorAlt = lighting.decorWashColorAlt;
          lighting.prevDecorWashAlpha = lighting.decorWashAlpha * (1.0 - w);
          lighting.decorWashPattern = targetDecorWashPattern;
          lighting.decorWashColor = targetDecorWashColor;
          lighting.decorWashColorAlt = targetDecorWashColorAlt;
          lighting.decorWashAlpha = targetDecorWashAlpha * w;
        } else {
          lighting.prevDecorWashAlpha = 0.0;
          lighting.prevDecorWashPattern = "none";
          lighting.decorWashAlpha = lerpNum(lighting.decorWashAlpha, targetDecorWashAlpha, w);
          lighting.decorWashColor = lerpHexColor(lighting.decorWashColor, targetDecorWashColor, w);
          lighting.decorWashColorAlt = lerpHexColor(lighting.decorWashColorAlt, targetDecorWashColorAlt, w);
          if (w >= 0.5 || lighting.decorWashPattern === "none") {
            lighting.decorWashPattern = targetDecorWashPattern;
          }
        }

        if (w >= 0.5) {
          lighting.preset = presetKey;
          lighting.focusMode = targetFocusMode;
          lighting.focusSingers = targetFocusSingers ? targetFocusSingers.slice() : null;
        }
      }

      lighting.active = lighting.ambientDim > 0.004 ||
        lighting.beamAlpha > 0.004 ||
        lighting.poolAlpha > 0.004 ||
        lighting.decorWashAlpha > 0.004 ||
        lighting.prevDecorWashAlpha > 0.004 ||
        lighting.fxHaloAlpha > 0.004 ||
        Math.abs(lighting.idleSingerBrightness - 1.0) > 0.01 ||
        Math.abs(lighting.activeSingerBrightness - 1.0) > 0.01;
      return lighting;
    }

    function evaluateChoirTransitionTriggers(t) {
      if (!dinoChoir || typeof dinoChoir.setTimelineTransitionState !== "function") return;
      ensureEvalCache();
      let snow = null;
      let spindle = null;
      let fx = null;
      let dance = null;
      let turn = null;
      let wave = null;
      let spin = null;
      let cleanup = null;
      let fakeout = null;
      const hats = {};
      const swaps = {};

      for (let i = 0; i < triggerTransitionClipsCache.length; i++) {
        const c = triggerTransitionClipsCache[i];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
        const dur = Math.max(0.2, Number(c.duration) || 4.0);

        if (c.triggerType === "choir_snow" || c.triggerType === "choir_gust" || c.triggerType === "choir_spindle") {
          if (t >= c.start && t <= c.start + dur) {
            const age = t - c.start;
            const fadeIn = Math.max(0.05, Number(tp.fadeIn !== undefined ? tp.fadeIn : 0.75));
            const fadeOut = Math.max(0.05, Number(tp.fadeOut !== undefined ? tp.fadeOut : 1.0));
            const inEnv = smooth01(age / fadeIn);
            const outEnv = 1.0 - smooth01((age - Math.max(0.0, dur - fadeOut)) / fadeOut);
            const env = inEnv * outEnv * clamp(Number(tp.intensity !== undefined ? tp.intensity : 1.0), 0.0, 1.5);
            if (env > 0.002) {
              const defaultVar = c.triggerType === "choir_spindle"
                ? "spindle_vortex"
                : (c.triggerType === "choir_gust" ? "breton_gust" : "snow");
              if (!snow || env > snow.intensity) {
                snow = {
                  active: true,
                  variant: String(tp.variant || defaultVar),
                  intensity: env,
                  flakeCount: Number(tp.flakeCount !== undefined ? tp.flakeCount : 220),
                  wind: Number(tp.wind !== undefined ? tp.wind : 0.24),
                  speed: Number(tp.speed !== undefined ? tp.speed : 0.48),
                  localTime: age
                };
              }
              if ((c.triggerType === "choir_spindle" || tp.ribbons === true) && tp.ribbons !== false) {
                if (!spindle || env > spindle.intensity) {
                  spindle = {
                    active: true,
                    intensity: env,
                    localTime: age
                  };
                }
              }
            }
          }
        } else if (c.triggerType === "choir_swap") {
          const seatIdx = Math.round(Number(tp.seatIndex !== undefined ? tp.seatIndex : 6));
          if (Number.isFinite(seatIdx) && seatIdx >= 0 && seatIdx < 12) {
            const persistAfter = tp.persistAfter !== false;
            let prog = 0.0;
            if (t >= c.start && t < c.start + dur) {
              prog = clamp((t - c.start) / dur, 0.0, 1.0);
            } else if (t >= c.start + dur && persistAfter) {
              prog = 1.0;
            }
            if (prog > 0.0 && (!swaps[seatIdx] || prog > swaps[seatIdx].progress)) {
              swaps[seatIdx] = {
                progress: prog,
                newSpecies: String(tp.newSpecies || "pterodactyle"),
                exitDir: Number(tp.exitDir !== undefined ? tp.exitDir : 1)
              };
            }
          }
        } else if (c.triggerType === "choir_wave") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!wave) {
              wave = {
                active: true,
                progress: prog,
                cycles: Number(tp.cycles !== undefined ? tp.cycles : 2),
                bounceHeight: Number(tp.bounceHeight !== undefined ? tp.bounceHeight : 0.105),
                swayX: Number(tp.swayX !== undefined ? tp.swayX : 0.036),
                tiltDeg: Number(tp.tiltDeg !== undefined ? tp.tiltDeg : 13),
                spread: Number(tp.spread !== undefined ? tp.spread : 0.28),
                direction: Number(tp.direction !== undefined ? tp.direction : 1)
              };
            }
          }
        } else if (c.triggerType === "choir_fx") {
          if (t >= c.start && t <= c.start + dur) {
            const age = t - c.start;
            const fadeIn = Math.max(0.05, Number(tp.fadeIn !== undefined ? tp.fadeIn : 0.85));
            const fadeOut = Math.max(0.05, Number(tp.fadeOut !== undefined ? tp.fadeOut : 1.0));
            const inEnv = smooth01(age / fadeIn);
            const outEnv = 1.0 - smooth01((age - Math.max(0.0, dur - fadeOut)) / fadeOut);
            const env = inEnv * outEnv * clamp(Number(tp.intensity !== undefined ? tp.intensity : 1.0), 0.0, 1.5);
            if (env > 0.002 && (!fx || env > fx.intensity)) {
              fx = {
                active: true,
                variant: String(tp.variant || "embers"),
                intensity: env,
                count: Math.round(clamp(Number(tp.count !== undefined ? tp.count : 150), 12, 240)),
                color: String(tp.color || "#ffbe5c"),
                colorAlt: String(tp.colorAlt || "#fde047"),
                speed: Number(tp.speed !== undefined ? tp.speed : 0.65),
                groundHug: clamp(Number(tp.groundHug) || 0.0, 0.0, 1.0),
                localTime: age
              };
            }
          }
        } else if (c.triggerType === "choir_dance") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!dance) {
              dance = {
                active: true,
                style: String(tp.style || "waltz_sway"),
                progress: prog,
                cycles: Number(tp.cycles !== undefined ? tp.cycles : 3),
                amplitude: Number(tp.amplitude !== undefined ? tp.amplitude : 1.0),
                tiltDeg: Number(tp.tiltDeg !== undefined ? tp.tiltDeg : 15),
                energy: Number(tp.energy !== undefined ? tp.energy : 1.0),
                direction: Number(tp.direction !== undefined ? tp.direction : 1),
                withTable: Boolean(tp.withTable),
                localTime: t - c.start
              };
            }
            if (tp.cleanup && typeof tp.cleanup === "object" && !cleanup) {
              const cu = tp.cleanup;
              const tOrig = cu.tOrigin !== undefined ? Number(cu.tOrigin) : c.start;
              cleanup = {
                active: true,
                cleaners: Array.isArray(cu.cleaners) ? cu.cleaners : [{ seat: 1, prop: "broom" }, { seat: 3, prop: "duster" }, { seat: 6, prop: "sponge" }],
                speed: Number(cu.speed !== undefined ? cu.speed : 1.0),
                fadeIn: Number(cu.fadeIn !== undefined ? cu.fadeIn : 1.8),
                fadeOut: Number(cu.fadeOut !== undefined ? cu.fadeOut : 0.0),
                progress: prog,
                localTime: t - tOrig,
                age: t - c.start,
                duration: dur,
                finaleDance: Boolean(cu.finaleDance)
              };
            }
          }
        } else if (c.triggerType === "choir_fakeout") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!fakeout) {
              fakeout = {
                active: true,
                progress: prog,
                exitDir: Number(tp.exitDir !== undefined ? tp.exitDir : 1),
                movers: Array.isArray(tp.movers) ? tp.movers.slice() : [1, 3, 5],
                moveCarillon: tp.moveCarillon !== false,
                moveTeaTable: tp.moveTeaTable !== false,
                localTime: t - c.start,
                duration: dur
              };
            }
          }
        } else if (c.triggerType === "choir_cleanup") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!cleanup) {
              const tOrig = tp.tOrigin !== undefined ? Number(tp.tOrigin) : c.start;
              cleanup = {
                active: true,
                cleaners: Array.isArray(tp.cleaners) ? tp.cleaners : [{ seat: 1, prop: "broom" }, { seat: 3, prop: "duster" }, { seat: 6, prop: "sponge" }],
                speed: Number(tp.speed !== undefined ? tp.speed : 1.0),
                fadeIn: Number(tp.fadeIn !== undefined ? tp.fadeIn : 1.6),
                fadeOut: Number(tp.fadeOut !== undefined ? tp.fadeOut : 2.8),
                progress: prog,
                localTime: t - tOrig,
                age: t - c.start,
                duration: dur,
                finaleDance: Boolean(tp.finaleDance)
              };
            }
          }
        } else if (c.triggerType === "choir_turn") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!turn) {
              turn = {
                active: true,
                mode: String(tp.mode || "three_quarter_front"),
                progress: prog,
                angleDeg: Number(tp.angleDeg !== undefined ? tp.angleDeg : 36),
                backAngleDeg: Number(tp.backAngleDeg !== undefined ? tp.backAngleDeg : 146),
                singers: Array.isArray(tp.singers) ? tp.singers.slice() : null,
                direction: Number(tp.direction !== undefined ? tp.direction : 1),
                stagger: Number(tp.stagger !== undefined ? tp.stagger : 0.18),
                swayDeg: Number(tp.swayDeg !== undefined ? tp.swayDeg : 4.5),
                localTime: t - c.start
              };
            }
          }
        } else if (c.triggerType === "choir_spin") {
          if (t >= c.start && t <= c.start + dur) {
            const prog = clamp((t - c.start) / dur, 0.0, 1.0);
            if (!spin) {
              spin = {
                active: true,
                progress: prog,
                cycles: Number(tp.cycles !== undefined ? tp.cycles : 2),
                radiusFwd: Number(tp.radiusFwd !== undefined ? tp.radiusFwd : 0.16),
                radiusTan: Number(tp.radiusTan !== undefined ? tp.radiusTan : 0.13),
                hopHeight: Number(tp.hopHeight !== undefined ? tp.hopHeight : 0.085),
                tiltDeg: Number(tp.tiltDeg !== undefined ? tp.tiltDeg : 14)
              };
            }
          }
        }
      }

      for (let h = 0; h < triggerHatClipsSortedCache.length; h++) {
        const c = triggerHatClipsSortedCache[h];
        if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
        const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
        const dur = Math.max(0.2, Number(c.duration) || 4.0);
        if (tp.replacePrevious && t >= c.start) {
          const exitDur = Math.max(0.25, Number(tp.exitDuration !== undefined ? tp.exitDuration : 1.05));
          const keys = Object.keys(hats);
          for (let k = 0; k < keys.length; k++) {
            const seatKey = keys[k];
            const prev = hats[seatKey];
            if (prev && prev.style && prev.progress > 0.002) {
              const seatNum = Number(seatKey) || 0;
              const exitAge = t - c.start - (seatNum % 7) * 0.08;
              const exProg = exitAge <= 0 ? 0.001 : smooth01(exitAge / exitDur);
              if (exProg < 1.0) {
                hats[seatKey] = {
                  style: null,
                  progress: 0.0,
                  exitStyle: prev.style,
                  exitProgress: exProg
                };
              } else {
                delete hats[seatKey];
              }
            }
          }
        }
        const singers = Array.isArray(tp.singers) && tp.singers.length > 0 ? tp.singers : [0, 2, 5];
        const stagger = Math.max(0.0, Number(tp.stagger !== undefined ? tp.stagger : 0.45));
        const entryDelay = tp.replacePrevious ? Math.max(0.0, Number(tp.entryDelay !== undefined ? tp.entryDelay : 0.55)) : 0.0;
        const persistAfter = tp.persistAfter !== false;
        const hatStyle = String(tp.style || "santa");
        const hatDur = Math.max(0.65, (dur - entryDelay - Math.max(0, singers.length - 1) * stagger) * 0.85);
        for (let k = 0; k < singers.length; k++) {
          const seatIdx = Math.round(Number(singers[k]));
          if (!Number.isFinite(seatIdx) || seatIdx < 0 || seatIdx >= 12) continue;
          const t0 = c.start + entryDelay + k * stagger;
          let prog = 0.0;
          if (t >= t0) {
            if (t <= t0 + hatDur) {
              prog = smooth01((t - t0) / hatDur);
            } else if (persistAfter || t <= c.start + dur) {
              prog = 1.0;
            }
          }
          if (prog > 0.0) {
            const cur = hats[seatIdx];
            if (!cur || !cur.style || prog >= (cur.progress || 0.0)) {
              hats[seatIdx] = {
                style: hatStyle,
                progress: prog,
                exitStyle: cur ? cur.exitStyle : null,
                exitProgress: cur ? (cur.exitProgress || 0.0) : 0.0
              };
            }
          }
        }
      }

      let carillonSwap = null;
      if (triggerCarillonSwapClipsSortedCache.length > 0) {
        let currentSp = String((dinoChoir.params && dinoChoir.params.carillonSpecies) || "velociraptor");
        for (let k = 0; k < triggerCarillonSwapClipsSortedCache.length; k++) {
          const c = triggerCarillonSwapClipsSortedCache[k];
          if (!tracks[c.track] || tracks[c.track].muted || c.disabled) continue;
          const tp = c.triggerParams && typeof c.triggerParams === "object" ? c.triggerParams : {};
          const dur = Math.max(0.2, Number(c.duration) || 3.2);
          const nextSp = String(tp.newSpecies || "spinosaurus");
          const exitDir = Number(tp.exitDir !== undefined ? tp.exitDir : 1);
          const persistAfter = tp.persistAfter !== false;
          if (t < c.start) {
            break;
          } else if (t < c.start + dur) {
            carillonSwap = {
              progress: clamp((t - c.start) / dur, 0.0, 1.0),
              fromSpecies: currentSp,
              toSpecies: nextSp,
              exitDir
            };
            break;
          } else if (persistAfter) {
            currentSp = nextSp;
            carillonSwap = {
              progress: 1.0,
              fromSpecies: nextSp,
              toSpecies: nextSp,
              exitDir
            };
          }
        }
      }

      dinoChoir.setTimelineTransitionState({
        timeSec: t,
        snow: snow || { active: false, variant: "snow", intensity: 0.0, flakeCount: 0 },
        spindle: spindle || { active: false, intensity: 0.0 },
        fx: fx || { active: false, variant: "embers", intensity: 0.0, count: 0 },
        dance: dance || { active: false, style: "waltz_sway", progress: 0.0 },
        turn: turn || { active: false, mode: "three_quarter_front", progress: 0.0 },
        hats,
        swaps,
        carillonSwap,
        wave: wave || { active: false, progress: 0.0 },
        spin: spin || { active: false, progress: 0.0 },
        cleanup: cleanup || { active: false, progress: 0.0 },
        fakeout: fakeout || { active: false, progress: 0.0 },
        lighting: evaluateChoirLightState(t)
      });
    }

    function evaluateAtTime(t, isScrub) {
      if (typeof window !== "undefined" && window.H2AutomationCtrl && typeof window.H2AutomationCtrl.step === "function") {
        window.H2AutomationCtrl.step(0, t);
      }
      const desiredEffects = Object.create(null);
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        if (c.kind === "effect" && c.effectId && effectApis[c.effectId]) {
          if (typeof desiredEffects[c.effectId] !== "boolean") {
            desiredEffects[c.effectId] = false;
          }
        }
      }
      for (let tr = 0; tr < TRACK_COUNT; tr++) {
        if (tracks[tr].muted) continue;
        for (let i = 0; i < clips.length; i++) {
          const c = clips[i];
          if (c.track !== tr || c.kind !== "effect" || c.disabled) continue;
          if (t < c.start || t >= c.start + c.duration) continue;
          if (c.effectId && effectApis[c.effectId]) {
            desiredEffects[c.effectId] = true;
          }
        }
      }
      const effKeys = Object.keys(desiredEffects);
      for (let i = 0; i < effKeys.length; i++) {
        const key = effKeys[i];
        const api = effectApis[key];
        const nextVal = Boolean(desiredEffects[key]);
        if (lastEffectStates[key] !== nextVal && api && typeof api.setParam === "function") {
          lastEffectStates[key] = nextVal;
          api.setParam("enabled", nextVal);
        }
      }

      syncDeterministicBebete(t);
      evaluateTypoTriggers(t);
      evaluateRippleTriggers(t);
      evaluateAudioScoreTriggers(t, isScrub);
      evaluateChoirTransitionTriggers(t);
      if (isScrub && dinoChoir && typeof dinoChoir.flushTimeline === "function") {
        dinoChoir.flushTimeline();
      }
    }

    function resolveChapters(montageData) {
      if (montageData && Array.isArray(montageData.chapters) && montageData.chapters.length > 0) {
        return montageData.chapters
          .filter((ch) => ch && Number.isFinite(Number(ch.time)) && ch.label)
          .map((ch) => ({ time: Math.max(0, Number(ch.time)), label: String(ch.label) }))
          .sort((a, b) => a.time - b.time);
      }
      const sid = config && config.scenario && typeof config.scenario.id === "string"
        ? config.scenario.id
        : "";
      if (sid === "chorale_dinos_carol_georgien") {
        return CHORALE_CHAPTERS.slice();
      }
      return [];
    }

    function syncPlayerBarUi(force) {
      if (!barEl) return;
      const now = typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now()
        : Date.now();
      if (!force && now - lastUiFrameAt < 80) return;
      lastUiFrameAt = now;

      const dur = getContentDuration();
      if (playBtnEl) {
        playBtnEl.textContent = isPlaying ? "⏸" : "▶";
        playBtnEl.setAttribute("aria-label", isPlaying ? "Pause" : "Lecture");
        playBtnEl.title = isPlaying ? "Pause" : "Lecture";
        playBtnEl.classList.toggle("is-playing", isPlaying);
      }
      if (timecodeEl) {
        timecodeEl.textContent = formatTimecode(currentTime) + " / " + formatTimecode(dur);
      }
      if (seekEl && !isScrubbingBar) {
        const ratio = dur > 0 ? clamp(currentTime / dur, 0, 1) : 0;
        seekEl.value = String(Math.round(ratio * 1000));
      }
      if (chapterEl && chapters.length > 0) {
        let activeIdx = 0;
        for (let i = 0; i < chapters.length; i++) {
          if (currentTime + 0.05 >= chapters[i].time) activeIdx = i;
        }
        const targetVal = String(chapters[activeIdx].time);
        if (chapterEl.value !== targetVal) {
          chapterEl.value = targetVal;
        }
      }
      if (soundBtnEl) {
        const ae = getAudioEngine();
        const isMuted = Boolean(ae && typeof ae.isMuted === "function" && ae.isMuted());
        const acState = ae && typeof ae.getContextState === "function" ? ae.getContextState() : "running";
        const needsUnlock = !isMuted && acState !== "running";
        soundBtnEl.classList.toggle("needs-unlock", needsUnlock);
        soundBtnEl.classList.toggle("is-muted", isMuted);
        if (isMuted) {
          soundBtnEl.textContent = "🔇";
          soundBtnEl.title = "Réactiver le son";
        } else if (needsUnlock) {
          soundBtnEl.textContent = "🔊 Son";
          soundBtnEl.title = "Activer le son du navigateur";
        } else {
          soundBtnEl.textContent = "🔊";
          soundBtnEl.title = "Couper le son";
        }
      }
    }

    function bindGestureAudioUnlock() {
      if (disableStartOverlay) return;
      if (gestureUnlockBound || typeof window === "undefined" || typeof window.addEventListener !== "function") {
        return;
      }
      gestureUnlockBound = true;
      const onFirstGesture = (ev) => {
        if (startOverlayEl && !startOverlayEl.hidden) {
          return;
        }
        const ae = getAudioEngine();
        if (ae && typeof ae.unlock === "function") {
          ae.unlock();
        }
        if (!firstGestureStartDone) {
          firstGestureStartDone = true;
          const insideBar = Boolean(barEl && ev && ev.target && typeof barEl.contains === "function" && barEl.contains(ev.target));
          if (!insideBar && !isPlaying && clips.length > 0) {
            play();
          }
        }
        syncPlayerBarUi(true);
        const st = ae && typeof ae.getContextState === "function" ? ae.getContextState() : "running";
        if (firstGestureStartDone && st === "running") {
          window.removeEventListener("pointerdown", onFirstGesture, true);
          window.removeEventListener("touchstart", onFirstGesture, true);
          window.removeEventListener("touchend", onFirstGesture, true);
          window.removeEventListener("click", onFirstGesture, true);
          window.removeEventListener("keydown", onFirstGesture, true);
        }
      };
      window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchend", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("click", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("keydown", onFirstGesture, { capture: true, passive: true });
    }

    function buildPlayerBarIfNeeded() {
      if (uiBuilt || typeof document === "undefined" || !document || !document.body || typeof document.createElement !== "function") {
        return;
      }
      if (clips.length === 0) return;
      uiBuilt = true;

      const stopEvent = (ev) => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      };

      barEl = document.createElement("div");
      barEl.id = "h2-user-montage-bar";
      barEl.className = "h2-user-montage-bar";
      barEl.setAttribute("role", "region");
      barEl.setAttribute("aria-label", "Lecteur du montage");
      ["mousedown", "pointerdown", "touchstart", "touchmove", "wheel"].forEach((evt) => {
        barEl.addEventListener(evt, stopEvent, { passive: evt === "touchstart" || evt === "touchmove" || evt === "wheel" });
      });

      playBtnEl = document.createElement("button");
      playBtnEl.type = "button";
      playBtnEl.className = "h2-umb-btn h2-umb-play";
      playBtnEl.addEventListener("click", () => {
        const ae = getAudioEngine();
        if (ae && typeof ae.unlock === "function") ae.unlock();
        togglePlayPause();
      });

      restartBtnEl = document.createElement("button");
      restartBtnEl.type = "button";
      restartBtnEl.className = "h2-umb-btn";
      restartBtnEl.textContent = "↺";
      restartBtnEl.title = "Revenir au début";
      restartBtnEl.setAttribute("aria-label", "Revenir au début");
      restartBtnEl.addEventListener("click", () => {
        const ae = getAudioEngine();
        if (ae && typeof ae.unlock === "function") ae.unlock();
        setPlayheadTime(0, true);
        syncPlayerBarUi(true);
      });

      timecodeEl = document.createElement("span");
      timecodeEl.className = "h2-umb-time";

      seekEl = document.createElement("input");
      seekEl.type = "range";
      seekEl.className = "h2-umb-seek";
      seekEl.min = "0";
      seekEl.max = "1000";
      seekEl.step = "1";
      seekEl.value = "0";
      seekEl.setAttribute("aria-label", "Position dans le montage");
      seekEl.addEventListener("pointerdown", () => { isScrubbingBar = true; });
      seekEl.addEventListener("input", () => {
        isScrubbingBar = true;
        const dur = getContentDuration();
        const t = clamp((Number(seekEl.value) || 0) / 1000.0, 0, 1) * dur;
        setPlayheadTime(t, true);
      });
      const finishScrub = () => { isScrubbingBar = false; };
      seekEl.addEventListener("change", finishScrub);
      seekEl.addEventListener("pointerup", finishScrub);
      seekEl.addEventListener("touchend", finishScrub, { passive: true });

      barEl.appendChild(playBtnEl);
      barEl.appendChild(restartBtnEl);
      barEl.appendChild(timecodeEl);
      barEl.appendChild(seekEl);

      soundBtnEl = document.createElement("button");
      soundBtnEl.type = "button";
      soundBtnEl.className = "h2-umb-btn h2-umb-sound";
      soundBtnEl.addEventListener("click", () => {
        const ae = getAudioEngine();
        if (!ae) return;
        const acState = typeof ae.getContextState === "function" ? ae.getContextState() : "running";
        const muted = typeof ae.isMuted === "function" && ae.isMuted();
        if (acState !== "running" && !muted) {
          if (typeof ae.unlock === "function") ae.unlock();
          if (!isPlaying) play();
        } else if (typeof ae.setMuted === "function") {
          ae.setMuted(!muted);
          if (!muted === false && typeof ae.unlock === "function") ae.unlock();
        }
        syncPlayerBarUi(true);
      });
      barEl.appendChild(soundBtnEl);

      collapseBtnEl = document.createElement("button");
      collapseBtnEl.type = "button";
      collapseBtnEl.className = "h2-umb-btn h2-umb-collapse";
      collapseBtnEl.textContent = "▾";
      collapseBtnEl.title = "Réduire / afficher la barre";
      collapseBtnEl.setAttribute("aria-label", "Réduire la barre de lecture");
      collapseBtnEl.addEventListener("click", () => {
        isCollapsed = !isCollapsed;
        barEl.classList.toggle("is-collapsed", isCollapsed);
        collapseBtnEl.textContent = isCollapsed ? "▴" : "▾";
        if (typeof document !== "undefined" && document && document.body && document.body.classList) {
          document.body.classList.toggle("user-montage-collapsed", isCollapsed);
        }
      });
      barEl.appendChild(collapseBtnEl);

      document.body.appendChild(barEl);
      setBarVisible(barVisible);
      buildStartOverlayIfNeeded();
      bindGestureAudioUnlock();
      syncPlayerBarUi(true);
    }

    function setBarVisible(visible) {
      barVisible = Boolean(visible);
      if (barEl) {
        barEl.hidden = !barVisible;
        if (barEl.classList && typeof barEl.classList.toggle === "function") {
          barEl.classList.toggle("is-hidden", !barVisible);
        }
        if (typeof barEl.setAttribute === "function") {
          barEl.setAttribute("aria-hidden", barVisible ? "false" : "true");
        }
      }
      if (
        typeof document !== "undefined" &&
        document &&
        document.body &&
        document.body.classList &&
        typeof document.body.classList.toggle === "function"
      ) {
        document.body.classList.toggle("has-user-montage-bar", barVisible);
        if (!barVisible) {
          document.body.classList.remove("user-montage-collapsed");
        }
      }
      if (barVisible) {
        syncPlayerBarUi(true);
      }
    }

    function isBarVisible() {
      return barVisible;
    }

    function setStartOverlayVisible(visible) {
      if (!startOverlayEl) return;
      const show = Boolean(visible);
      startOverlayEl.hidden = !show;
      if (startOverlayEl.classList && typeof startOverlayEl.classList.toggle === "function") {
        startOverlayEl.classList.toggle("is-hidden", !show);
      }
      if (typeof startOverlayEl.setAttribute === "function") {
        startOverlayEl.setAttribute("aria-hidden", show ? "false" : "true");
      }
      if (
        typeof document !== "undefined" &&
        document &&
        document.body &&
        document.body.classList &&
        typeof document.body.classList.toggle === "function"
      ) {
        document.body.classList.toggle("has-user-start-overlay", show);
      }
    }

    function resetIntroCough() {
      introCoughActive = false;
      introCoughElapsed = 0;
      introBreathFired = false;
      introCough1Fired = false;
      introCough2Fired = false;
      firedFakeoutCoughs.clear();
      lastFakeoutEvalTime = -1;
    }

    function buildIntroCoughVoiceStates(elapsed) {
      const states = [null, null, null, null, null, null, null, null];
      const makeBreath = (dinoIdx, prog, mouth) => ({
        dinoIdx,
        active: true,
        playing: true,
        intensity: 0.16,
        dynLevel: 0.34,
        dynamic: "pp",
        articulation: "legato",
        mood: "calm",
        phraseProgress: prog,
        interval: 0,
        accentAmt: 0.0,
        vibratoDepth: 0.08,
        afterRest: false,
        midi: 52,
        pitchNorm: 0.35,
        vowel: "O",
        animStyle: "breath",
        ornament: "none",
        role: dinoIdx === 0 ? "bani" : "shua_khma",
        noteProgress: prog,
        beatPhase: prog,
        triggerId: "intro_breath",
        noteIdx: 0,
        noteKey: "intro_breath_" + dinoIdx,
        noteDurSec: 1.05,
        mouthAmp: mouth,
        swing: 0.0,
        label: ""
      });
      const makeCough = (dinoIdx, vowel, key, prog, mouth) => ({
        dinoIdx,
        active: true,
        playing: true,
        intensity: clamp(mouth * 0.95, 0.25, 1.1),
        dynLevel: 0.92,
        dynamic: "f",
        articulation: "staccato",
        mood: "playful",
        phraseProgress: prog,
        interval: 0,
        accentAmt: 0.95,
        vibratoDepth: 0.12,
        afterRest: true,
        midi: dinoIdx === 0 ? 45 : 64,
        pitchNorm: dinoIdx === 0 ? 0.22 : 0.62,
        vowel,
        animStyle: "cough",
        ornament: "none",
        role: dinoIdx === 0 ? "bani" : "mtkmeli",
        noteProgress: prog,
        beatPhase: prog,
        triggerId: "intro_cough",
        noteIdx: 0,
        noteKey: key,
        noteDurSec: 0.18,
        mouthAmp: mouth,
        swing: 0.0,
        label: ""
      });

      if (elapsed >= 0.90 && elapsed <= 1.95) {
        const p = clamp((elapsed - 0.90) / 1.05, 0.0, 1.0);
        const swell = Math.sin(p * Math.PI);
        const mouth = 0.08 + 0.14 * swell;
        states[0] = makeBreath(0, p, mouth);
        states[2] = makeBreath(2, p, mouth);
        states[4] = makeBreath(4, p, mouth);
      } else if (elapsed >= 2.15 && elapsed <= 2.68) {
        if (elapsed <= 2.32) {
          const p = clamp((elapsed - 2.15) / 0.17, 0.0, 1.0);
          states[0] = makeCough(0, "O", "intro_cough_1a", p, 0.72 * Math.sin(p * Math.PI) + 0.25);
        } else if (elapsed >= 2.37) {
          const p = clamp((elapsed - 2.37) / 0.31, 0.0, 1.0);
          states[0] = makeCough(0, "O", "intro_cough_1b", p, 0.96 * Math.sin(p * Math.PI) + 0.22);
        }
      } else if (elapsed >= 3.25 && elapsed <= 3.92) {
        if (elapsed <= 3.39) {
          const p = clamp((elapsed - 3.25) / 0.14, 0.0, 1.0);
          states[4] = makeCough(4, "A", "intro_cough_2a", p, 0.68 * Math.sin(p * Math.PI) + 0.22);
        } else if (elapsed >= 3.42 && elapsed <= 3.57) {
          const p = clamp((elapsed - 3.42) / 0.15, 0.0, 1.0);
          states[4] = makeCough(4, "A", "intro_cough_2b", p, 0.78 * Math.sin(p * Math.PI) + 0.22);
        } else if (elapsed >= 3.61) {
          const p = clamp((elapsed - 3.61) / 0.27, 0.0, 1.0);
          states[4] = makeCough(4, "A", "intro_cough_2c", p, 0.60 * Math.sin(p * Math.PI) + 0.18);
        }
      }
      return states;
    }

    function playWithIntroCough() {
      const ae = getAudioEngine();
      if (ae && typeof ae.unlock === "function") ae.unlock();
      currentTime = 0;
      resetIntroCough();
      if (
        dinoChoir &&
        config &&
        config.dinoChoir &&
        config.dinoChoir.enabled !== false &&
        clips.length > 0
      ) {
        introCoughActive = true;
        introCoughElapsed = 0;
        introBreathFired = false;
        introCough1Fired = false;
        introCough2Fired = false;
        isPlaying = true;
        evaluateChoirTransitionTriggers(0);
        if (typeof dinoChoir.setTimelineVoiceStates === "function") {
          dinoChoir.setTimelineVoiceStates(null, true);
        }
        syncPlayerBarUi(true);
        return true;
      }
      if (!isPlaying && clips.length > 0) {
        play();
      }
      syncPlayerBarUi(true);
      return isPlaying;
    }

    function launchFromStartOverlay(ev) {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      const ae = getAudioEngine();
      if (ae && typeof ae.unlock === "function") ae.unlock();
      firstGestureStartDone = true;
      setStartOverlayVisible(false);
      if (
        dinoChoir &&
        config &&
        config.dinoChoir &&
        config.dinoChoir.enabled !== false &&
        currentTime < 0.05 &&
        clips.length > 0
      ) {
        playWithIntroCough();
        return;
      }
      if (!isPlaying && clips.length > 0) {
        play();
      }
      syncPlayerBarUi(true);
    }

    function buildStartOverlayIfNeeded(force) {
      if (disableStartOverlay && !force) return;
      if (startOverlayEl || typeof document === "undefined" || !document || !document.body || typeof document.createElement !== "function") {
        return;
      }
      if (clips.length === 0) return;

      const stopOverlayInteraction = (ev) => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      };

      startOverlayEl = document.createElement("div");
      startOverlayEl.id = "h2-user-start-overlay";
      startOverlayEl.className = "h2-user-start-overlay";
      startOverlayEl.setAttribute("role", "dialog");
      startOverlayEl.setAttribute("aria-modal", "true");
      startOverlayEl.setAttribute("aria-label", "Lancer la lecture avec le son");

      ["mousedown", "pointerdown", "touchstart", "touchmove", "wheel"].forEach((evt) => {
        startOverlayEl.addEventListener(evt, stopOverlayInteraction, {
          passive: evt === "touchstart" || evt === "touchmove" || evt === "wheel"
        });
      });

      const cardBtn = document.createElement("button");
      cardBtn.type = "button";
      cardBtn.className = "h2-user-start-card";
      cardBtn.setAttribute("aria-label", "Lancer avec le son");

      const iconEl = document.createElement("span");
      iconEl.className = "h2-user-start-icon";
      iconEl.textContent = "▶";
      iconEl.setAttribute("aria-hidden", "true");

      const titleEl = document.createElement("span");
      titleEl.className = "h2-user-start-title";
      titleEl.textContent = "Lancer";

      const subEl = document.createElement("span");
      subEl.className = "h2-user-start-sub";
      subEl.textContent = "🔊 Mettez le son";

      const hintsEl = document.createElement("span");
      hintsEl.className = "h2-user-start-hints";

      const hintRotateEl = document.createElement("span");
      hintRotateEl.className = "h2-user-start-hint";
      hintRotateEl.textContent = "Cliquer ou toucher pour tourner";

      const hintMoveEl = document.createElement("span");
      hintMoveEl.className = "h2-user-start-hint";
      hintMoveEl.textContent = "Clic droit / zoom ou 2 doigts pour se déplacer";

      hintsEl.appendChild(hintRotateEl);
      hintsEl.appendChild(hintMoveEl);

      cardBtn.appendChild(iconEl);
      cardBtn.appendChild(titleEl);
      cardBtn.appendChild(subEl);
      cardBtn.appendChild(hintsEl);

      cardBtn.addEventListener("click", launchFromStartOverlay);
      startOverlayEl.appendChild(cardBtn);

      document.body.appendChild(startOverlayEl);
      setStartOverlayVisible(!isPlaying && !firstGestureStartDone);
    }

    function restoreMontageState(data) {
      if (!data || typeof data !== "object" || !Array.isArray(data.clips)) {
        return false;
      }
      pause();
      resetIntroCough();
      firstGestureStartDone = false;
      clips.length = 0;

      if (Array.isArray(data.tracks)) {
        for (let i = 0; i < TRACK_COUNT; i++) {
          const td = data.tracks[i];
          tracks[i].muted = Boolean(td && td.muted);
          tracks[i].isLumaMask = Boolean(td && td.isLumaMask);
        }
      } else {
        for (let i = 0; i < TRACK_COUNT; i++) {
          tracks[i].muted = false;
          tracks[i].isLumaMask = false;
        }
      }

      const st = data.settings && typeof data.settings === "object" ? data.settings : {};
      if (typeof st.loopEnabled === "boolean") {
        loopEnabled = st.loopEnabled;
      }

      for (let i = 0; i < data.clips.length; i++) {
        const rawC = data.clips[i];
        if (!rawC || typeof rawC !== "object") continue;
        const cid = typeof rawC.id === "string" && rawC.id ? rawC.id : ("mclip_" + (nextClipId++));
        const trIdx = clamp(Math.round(Number(rawC.track) || 0), 0, TRACK_COUNT - 1);
        clips.push({
          id: cid,
          track: trIdx,
          start: roundTime(Math.max(0, Number(rawC.start) || 0)),
          duration: roundTime(Math.max(MIN_CLIP_DURATION, Number(rawC.duration) || DEFAULT_CLIP_DURATION)),
          label: typeof rawC.label === "string" ? rawC.label : ("Bloc " + (i + 1)),
          kind: typeof rawC.kind === "string" ? rawC.kind : "clip",
          effectId: typeof rawC.effectId === "string" ? rawC.effectId : "",
          triggerType: typeof rawC.triggerType === "string" ? rawC.triggerType : "",
          triggerParams: rawC.triggerParams && typeof rawC.triggerParams === "object"
            ? JSON.parse(JSON.stringify(rawC.triggerParams))
            : undefined,
          disabled: Boolean(rawC.disabled)
        });
      }

      chapters = resolveChapters(data);
      invalidateEvalCache();
      const targetTime = Number.isFinite(Number(st.currentTime)) ? Math.max(0, Number(st.currentTime)) : 0;
      currentTime = roundTime(targetTime);
      evaluateAtTime(currentTime, true);
      buildPlayerBarIfNeeded();
      setStartOverlayVisible(clips.length > 0 && !isPlaying && !firstGestureStartDone);
      if (clips.length > 0) bindGestureAudioUnlock();
      syncPlayerBarUi(true);
      return true;
    }

    function setPlayheadTime(t, isScrub) {
      resetIntroCough();
      const dur = getContentDuration();
      currentTime = roundTime(clamp(Number(t) || 0, 0, dur));
      if (isScrub) {
        const ae = getAudioEngine();
        if (ae && typeof ae.stopAll === "function") ae.stopAll();
      }
      evaluateAtTime(currentTime, Boolean(isScrub));
      syncPlayerBarUi(true);
    }

    function play() {
      firstGestureStartDone = true;
      setStartOverlayVisible(false);
      if (isPlaying) return;
      const ae = getAudioEngine();
      if (ae && typeof ae.unlock === "function") ae.unlock();
      const end = getContentDuration();
      if (currentTime >= end - 0.01) {
        currentTime = 0;
      }
      isPlaying = true;
      evaluateAtTime(currentTime, false);
      syncPlayerBarUi(true);
    }

    function pause() {
      resetIntroCough();
      firstGestureStartDone = true;
      const ae = getAudioEngine();
      if (ae && typeof ae.stopAll === "function") ae.stopAll();
      if (dinoChoir && typeof dinoChoir.setTimelineVoiceStates === "function") {
        dinoChoir.setTimelineVoiceStates(null, false);
      }
      if (dinoChoir && typeof dinoChoir.setTimelineCarillonState === "function") {
        dinoChoir.setTimelineCarillonState(null, false);
      }
      if (!isPlaying) {
        syncPlayerBarUi(true);
        return;
      }
      isPlaying = false;
      syncPlayerBarUi(true);
    }

    function togglePlayPause() {
      if (isPlaying) pause();
      else play();
    }

    function step(dt) {
      if (!isPlaying) return;
      const safeDt = Math.max(0, Number(dt) || 0);
      if (introCoughActive) {
        introCoughElapsed += safeDt;
        const ae = getAudioEngine();
        if (introCoughElapsed >= 0.90 && !introBreathFired) {
          introBreathFired = true;
          if (ae && typeof ae.playBreath === "function") {
            ae.playBreath({ durSec: 1.05, pan: -0.12, gain: 0.22 });
          }
        }
        if (introCoughElapsed >= 2.15 && !introCough1Fired) {
          introCough1Fired = true;
          if (ae && typeof ae.playCough === "function") {
            ae.playCough({ voiceIndex: 0, style: "deep_double", pan: -0.78, gain: 0.44 });
          }
        }
        if (introCoughElapsed >= 3.25 && !introCough2Fired) {
          introCough2Fired = true;
          if (ae && typeof ae.playCough === "function") {
            ae.playCough({ voiceIndex: 4, style: "dry_triple", pan: 0.26, gain: 0.40 });
          }
        }
        if (dinoChoir && typeof dinoChoir.setTimelineVoiceStates === "function") {
          dinoChoir.setTimelineVoiceStates(buildIntroCoughVoiceStates(introCoughElapsed), true);
        }
        if (introCoughElapsed >= INTRO_COUGH_DURATION) {
          const overflow = introCoughElapsed - INTRO_COUGH_DURATION;
          resetIntroCough();
          if (overflow > 0) {
            currentTime = roundTime(overflow);
          }
          evaluateAtTime(currentTime, false);
          syncPlayerBarUi(true);
        }
        return;
      }
      const end = getContentDuration();
      currentTime = roundTime(currentTime + safeDt);
      if (currentTime >= end) {
        if (loopEnabled) {
          currentTime = 0;
        } else {
          currentTime = end;
          pause();
          return;
        }
      }
      evaluateAtTime(currentTime, false);
      syncPlayerBarUi(false);
    }

    if (config && config.montage && typeof config.montage === "object") {
      restoreMontageState(config.montage);
    }

    function showStartOverlay() {
      firstGestureStartDone = false;
      buildStartOverlayIfNeeded(true);
      setStartOverlayVisible(true);
    }

    function hideStartOverlay() {
      setStartOverlayVisible(false);
    }

    return {
      open: function () {},
      close: function () {},
      isOpen: () => false,
      play,
      playWithIntroCough,
      pause,
      togglePlayPause,
      setPlayheadTime,
      step,
      postTick: function () {},
      restoreMontageState,
      getExactContentDuration,
      getContentDuration,
      getClips: () => clips,
      getCurrentTime: () => currentTime,
      isPlaying: () => isPlaying,
      isIntroCoughActive: () => introCoughActive,
      setBarVisible,
      isBarVisible,
      showStartOverlay,
      hideStartOverlay,
      isDrivingBebete
    };
  };
})();
