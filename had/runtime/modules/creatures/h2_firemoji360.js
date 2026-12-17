// Module H2 : FireMoji 360° (BioGen — Écosystème Multijoueur Procédural C · F · G · H)
// Transposition complète et fidèle de FireMoji en 360° natif (3600×1800, wrap horizontal sans couture) :
// - Génomes complets C (ArthroGen), F (WalkerGen FABRIK 2D), G (AquaSims 6 démarches), H (HydroStroke) + Bot local EU
// - Danse Swing (3 modes chorégraphiques), bulles, empreintes, vortex, ondes d'eau, appear/vanish, swingWave & impacts
// - Rendu 3D tangentiel haute-fidélité sur la Sphère 360° (H2CreatureGeom + compensation simple / exact / sans)
// - Synthèse audio Gamelan (Gangsa/Gender + flûte Suling + carillon Hôte) via Web Audio API
// - Clic/tap direct sur sphère, suivi caméra 360° fluide, focus 🎯 à 2 niveaux (46° / 90°)
// - HUD BioGen authentique avec mini-canvas 2D temps réel, barre d'expression évolutive (1..5 émojis / Chat 60 car.) & modale Hôte N&B
// - Synchronisation temps réel Firebase RTDB (projet adscft)
(function () {
  "use strict";

  const G = window.H2CreatureGeom;
  if (!G) return;

  const {
    clamp,
    hexToRgb01,
    loadStored,
    saveStored,
    vSub,
    vCross,
    vNorm,
    vDot,
    vAddScaled,
    projectToPlane,
    buildRoomPlanes,
    worldDirToSkyLocal,
    skyLocalToWorldDir,
    walkOnSphere,
    computeScaleK,
    rayFromClient,
    MeshEmitter
  } = G;

  const STORAGE_KEY = "h2_firemoji360_params_v1";
  const PROFILE_KEY = "h2_firemoji360_profile_v1";
  const SLOT_ID = "firemoji360";

  // Espace 360° natif (ratio 2:1 équirectangulaire, bouclage continu sur X)
  const WORLD_W = 3600.0;
  const WORLD_H = 1800.0;
  const LAT_MIN_RAD = (-76.0 * Math.PI) / 180.0;
  const LAT_MAX_RAD = (76.0 * Math.PI) / 180.0;
  const Y_MIN = 90.0;
  const Y_MAX = WORLD_H - 90.0;
  const PX_TO_M = 0.0022;
  const MIN_SEPARATION = 88.0;
  const FOLLOW_STOP_DIST = 115.0;
  const MAX_EMIT_VERTS = 96000;

  const APPEAR_DURATION = 0.62;
  const APPEAR_MAX_ACTIVE = 32;
  const VANISH_DURATION = 0.62;
  const VANISH_MAX_ACTIVE = 32;
  const SWING_WAVE_START_RADIUS = 38;
  const SWING_WAVE_GROW_SPEED = 290;
  const SWING_WAVE_MAX_RADIUS = 1650;

  const FIREBASE_SDK_URLS = [
    "https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js",
    "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth-compat.js",
    "https://www.gstatic.com/firebasejs/10.8.0/firebase-database-compat.js"
  ];

  const CREATURE_TYPES = ["C", "F", "G", "H"];

  const TYPE_DESCRIPTIONS = {
    C: { label: "ArthroGen (Plates)", badgeClass: "type-C" },
    F: { label: "WalkerGen (IK Walk)", badgeClass: "type-F" },
    G: { label: "AquaSims (Karl Sims)", badgeClass: "type-G" },
    H: { label: "HydroStroke (Paddles)", badgeClass: "type-H" }
  };

  const NAMES_BY_TYPE = {
    C: ["Triops", "Isopoda", "Nauplius", "Limulus", "Artemia", "Marella", "Hallucigenia", "Ostracoda"],
    F: ["Opilion", "Pycnogon", "Tardigrade", "Hexapod", "Octopod", "Decapod", "Solifuge", "Amblypygi"],
    G: ["Sims_Frog", "BlockSwimmer", "PaddleWalker", "ScullBot", "ClapBug", "QuadHopper", "TriHinge", "VortexClaw"],
    H: ["Notonecta", "Dytiscus", "Gyrinus", "Corixa", "Nectocaris", "Eurypterus", "Halobates", "Belostoma"]
  };

  const FLAT_PALETTES_G = [
    { name: "Turquoise & Corail", body: "#2dd4bf", rear: "#0d9488", legs: "#fb7185", accent: "#fef08a" },
    { name: "Ambre Abyssal",      body: "#fb923c", rear: "#c2410c", legs: "#38bdf8", accent: "#ffffff" },
    { name: "Néon Outremer",      body: "#38bdf8", rear: "#0284c7", legs: "#facc15", accent: "#f472b6" },
    { name: "Ultraviolet",        body: "#c084fc", rear: "#7e22ce", legs: "#4ade80", accent: "#fef08a" },
    { name: "Rubis & Cyan",       body: "#f43f5e", rear: "#9f1239", legs: "#2dd4bf", accent: "#fde047" },
    { name: "Chloro-Menthe",      body: "#4ade80", rear: "#15803d", legs: "#facc15", accent: "#ffffff" },
    { name: "Ivoire Polaire",     body: "#e2e8f0", rear: "#64748b", legs: "#fb923c", accent: "#0ea5e9" },
    { name: "Cobalt Doré",        body: "#60a5fa", rear: "#1d4ed8", legs: "#fde047", accent: "#fb7185" }
  ];

  const MONO_PALETTE_G = {
    body: "#e2e8f0",
    rear: "#94a3b8",
    legs: "#cbd5e1",
    accent: "#ffffff"
  };

  const SIMS_GAIT_SHORT = [
    "Brasse Frog",
    "Galop Bond",
    "Kayak Zigzag",
    "Clap-Pince",
    "Moulineuse",
    "Blocs S-Wave"
  ];

  const EMOJI_VOCABULARY_RESERVE = [
    "✨", "🫧", "🌊", "🐟", "💫", "🌿", "🦑", "💖", "🌀", "💎",
    "🐚", "🦀", "🔮", "🌟", "🌙", "💧", "☀️", "🐙", "🌺", "🍃",
    "🔥", "⚡", "👁️", "🪐", "🐬", "🦞", "🐋", "🍄", "🌸", "⚓",
    "☄️", "🪄", "🛸", "🐢", "🦐", "🧬", "🪸", "🪼", "🪨", "🌈"
  ];

  const FULL_EMOJI_DICTIONARY = [
    "😀","😃","😄","😁","😆","😅","🤣","😂","🙂","🙃","😉","😊","😇","🥰","😍","🤩","😘","😗","😚","😙",
    "🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🤫","🤔","🤐","🤨","😐","😑","😶","😏","😒","🙄","😬",
    "😮‍💨","😌","😔","😪","🤤","😴","🥳","🥸","😎","🤓","🧐","😮","😯","😲","😳","🥺","🤯","🤠","👻","👽",
    "👾","🤖","😺","😸","😹","😻","😼","👋","🤚","🖐️","✋","🖖","👌","🤌","🤏","✌️","🤞","🤟","🤘","🤙",
    "👍","👎","✊","👊","👏","🙌","👐","🤲","🤝","🙏","💪","🧠","👀","👁️","🐶","🐱","🐭","🐹","🐰","🦊",
    "🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵","🐔","🐧","🐦","🐤","🦆","🦅","🦉","🦇","🐺","🐗","🐴",
    "🦄","🐝","🪱","🐛","🦋","🐌","🐞","🐜","🪲","🪳","🦟","🦗","🕷️","🦂","🐢","🐍","🦎","🦖","🦕","🐙",
    "🦑","🦐","🦞","🦀","🐡","🐠","🐟","🐬","🐳","🐋","🦈","🐊","🦓","🦍","🐘","🦒","🦘","🐪","🦚","🦜",
    "🦢","🦩","🕊️","🐉","🐲","🌵","🎄","🌲","🌳","🌴","🌱","🌿","☘️","🍀","🎋","🍃","🍂","🍁","🍄","🐚",
    "🪨","💐","🌷","🌹","🌺","🌸","🌼","🌻","🌞","🌝","🌛","🌜","🌚","🌕","🌙","🌎","🌍","🌏","🪐","💫",
    "⭐","🌟","✨","⚡","☄️","💥","🔥","🌪️","🌈","☀️","🌤️","⛅","☁️","🌧️","⛈️","🌩️","❄️","🌬️","💨","💧",
    "💦","🫧","🌊","🌫️","🍏","🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🫐","🍒","🍑","🥭","🍍","🥥","🥝",
    "🍅","🥑","🌶️","🌽","🥕","🍕","🍩","🍪","🧁","🎂","🎵","🎶","🎼","🔔","🥁","🎸","🎹","🎺","🎻","🪕",
    "🎯","🎲","🧩","🪩","🎨","🧵","🪡","🧶","👑","💎","🔮","🪄","🛸","🚀","⛵","⚓","🗽","🗿","🌋","🏔️",
    "❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💖","💘","💝","💟","☮️","☯️","⚛️","♾️","🌐","🌀","💤",
    "🔴","🟠","🟡","🟢","🔵","🟣","⚫","⚪","🇪🇺","🇫🇷","🇩🇪","🇮🇹","🇪🇸","🇧🇪","🇳🇱","🇵🇹","🇬🇷","🪸","🪼","🎭"
  ].filter((e) => e && !/[A-Za-z0-9]/.test(e));

  const SWING_AUDIO_SCALES = {
    pelog_selisir: [293.66, 314.5, 349.23, 444.0, 471.5],
    slendro:       [261.63, 301.2, 346.8, 399.3, 459.7],
    pelog_tembung: [277.18, 296.0, 349.23, 392.0, 440.0],
    pelog_bem:     [261.63, 281.0, 313.5, 392.0, 421.0],
    off:           null
  };

  const DEFAULT_BUDGET = {
    userCreditsMax: 15,
    userRechargeAmount: 1,
    userRechargeSec: 2.5,
    globalCreditsMax: 115,
    globalRechargeAmount: 3,
    globalRechargeSec: 2.0,
    deadzonePx: 15.0,
    followSyncIntervalMs: 1000,
    rulesRateLimitMs: 250,
    sleepBackgroundSec: 60,
    sleepAfkMin: 5.0,
    webGhostTimeoutMin: 6.0,
    playerSpeed: 245.0,
    syncRemoteAvatars: true
  };

  const DEFAULT_PARAMS = {
    enabled: false,
    skinMode: "biogen", // "biogen" | "lizard"
    compensation: "simple", // "simple" | "exact" | "sans"
    autoFollowCamera: true,
    size: 1.0,
    speed: 1.0,
    radius: 6.85,
    renderStyle: "inherit",
    showHud: true,
    showNames: false,
    showEuBot: true,
    localDemoBots: 4,
    audioEnabled: true,
    swingScale: "pelog_selisir",
    hostMode: false,
    firebase: {
      apiKey: "",
      databaseURL: "",
      projectId: "adscft"
    },
    budget: Object.assign({}, DEFAULT_BUDGET)
  };

  // --- Constantes anatomiques exactes du Lézard Dinoscopique (cf. h2_bebete.js / dinoscopique_user_v02) ---
  const LIZARD_SPINE_COUNT = 16;
  const LIZARD_SPINE_WIDTHS = [
    0.022, 0.036, 0.028, 0.044, 0.052, 0.054, 0.048, 0.040,
    0.031, 0.024, 0.018, 0.014, 0.010, 0.007, 0.004, 0.0015
  ];
  const LIZARD_SPINE_HEIGHTS = [
    0.016, 0.028, 0.024, 0.036, 0.042, 0.044, 0.038, 0.032,
    0.024, 0.018, 0.014, 0.010, 0.007, 0.005, 0.003, 0.0012
  ];
  const LIZARD_SPINE_SEG_LENS = [
    0.030, 0.032, 0.034, 0.038, 0.040, 0.040, 0.038, 0.038,
    0.038, 0.038, 0.038, 0.038, 0.038, 0.036, 0.034
  ];
  const LIZARD_LEGS_DEF = [
    { spineIdx: 3, rootFwd: 0.0, rootLat: -0.0317, side: -1, fwdBias: 0.036, latBias: -0.105, bendFwd: -1.0, upper: 0.068, lower: 0.072, pair: 0 },
    { spineIdx: 3, rootFwd: 0.0, rootLat:  0.0317, side:  1, fwdBias: 0.036, latBias:  0.105, bendFwd: -1.0, upper: 0.068, lower: 0.072, pair: 1 },
    { spineIdx: 7, rootFwd: 0.0, rootLat: -0.0288, side: -1, fwdBias: -0.018, latBias: -0.108, bendFwd: 1.0, upper: 0.072, lower: 0.076, pair: 1 },
    { spineIdx: 7, rootFwd: 0.0, rootLat:  0.0288, side:  1, fwdBias: -0.018, latBias:  0.108, bendFwd: 1.0, upper: 0.072, lower: 0.076, pair: 0 }
  ];
  const LIZARD_BASE_HEX = "#46f0a8";
  const LIZARD_BASE_SCALE = 1.0;
  const LIZARD_VARIATION = 0.35;
  const LIZARD_WALKER_TRAITS = [
    { size: 0.00, hue: 0.00, lightness: 0.00, speed: 0.00, stepScale: 0.00, undulation: 0.00 },
    { size: -0.78, hue: 0.72, lightness: -0.45, speed: 0.82, stepScale: -0.52, undulation: 0.62 },
    { size: 0.68, hue: -0.66, lightness: 0.55, speed: -0.58, stepScale: 0.88, undulation: -0.84 },
    { size: -0.38, hue: 0.38, lightness: 0.85, speed: -0.92, stepScale: 0.42, undulation: 0.94 },
    { size: 0.96, hue: -0.95, lightness: -0.75, speed: 0.44, stepScale: -0.86, undulation: -0.40 },
    { size: -0.95, hue: 0.98, lightness: 0.30, speed: 0.96, stepScale: 0.64, undulation: -0.96 }
  ];
  const LIZARD_NAMES = [
    "Lacerta", "Dinolezard", "Scincus", "Varanus", "Iguana", "Anolis",
    "Agama", "Gekko", "Draco", "Podarcis", "Chamaeleo", "Sauria"
  ];
  const LAT_METRIC = ((LAT_MAX_RAD - LAT_MIN_RAD) / (Y_MAX - Y_MIN)) / ((Math.PI * 2.0) / WORLD_W);

  function phiAtY(y) {
    const vNormY = clamp((clampY(y) - Y_MIN) / (Y_MAX - Y_MIN), 0.0, 1.0);
    return LAT_MAX_RAD - vNormY * (LAT_MAX_RAD - LAT_MIN_RAD);
  }

  function cosLatAtY(y) {
    return Math.max(0.24, Math.cos(phiAtY(y)));
  }

  function metricDelta(fromX, fromY, toX, toY) {
    return {
      dx: wrapDx(fromX, toX) * cosLatAtY(fromY),
      dy: (toY - fromY) * LAT_METRIC
    };
  }

  function stepXYByTangent(x, y, dxTang, dyTang, mult = 1.0) {
    const cLat = cosLatAtY(y);
    return {
      x: wrapX(x + (dxTang * mult) / cLat),
      y: clampY(y + (dyTang * mult) / LAT_METRIC)
    };
  }

  function nowPerf() {
    return typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();
  }

  function detectMobileClient() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
    return navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua);
  }
  const IS_MOBILE = detectMobileClient();

  // --- Utilitaires mathématiques 360° & couleurs ---
  function wrapX(x) {
    let v = Number(x) || 0.0;
    v = v % WORLD_W;
    if (v < 0.0) v += WORLD_W;
    return v;
  }

  function clampY(y) {
    return clamp(Number(y) || WORLD_H * 0.5, Y_MIN, Y_MAX);
  }

  function wrapDx(fromX, toX) {
    let dx = wrapX(toX) - wrapX(fromX);
    if (dx > WORLD_W * 0.5) dx -= WORLD_W;
    if (dx < -WORLD_W * 0.5) dx += WORLD_W;
    return dx;
  }

  function wrapDist(x1, y1, x2, y2) {
    return Math.hypot(wrapDx(x1, x2), y2 - y1);
  }

  function normalizeAngle(a) {
    let v = Number(a) || 0;
    while (v > Math.PI) v -= Math.PI * 2;
    while (v < -Math.PI) v += Math.PI * 2;
    return v;
  }

  function mulberry32(seed) {
    let a = (Number(seed) >>> 0) || 123456;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 0;
    if (!str) return 42;
    for (let i = 0; i < str.length; i++) {
      h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    }
    return h;
  }

  function hslToRgb01(hDeg, sPct, lPct) {
    const h = (((hDeg % 360) + 360) % 360) / 360;
    const s = clamp(sPct / 100, 0, 1);
    const l = clamp(lPct / 100, 0, 1);
    if (s <= 1e-4) return [l, l, l];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return [hue2rgb(h + 1 / 3), hue2rgb(h), hue2rgb(h - 1 / 3)];
  }

  function hexRgb(hex) {
    return hexToRgb01(hex);
  }

  function rgbToHsl01(r, g, b) {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const l = (mx + mn) * 0.5;
    let h = 0.0;
    let s = 0.0;
    const d = mx - mn;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6.0 : 0.0);
      else if (mx === g) h = (b - r) / d + 2.0;
      else h = (r - g) / d + 4.0;
      h /= 6.0;
    }
    return [h, s, l];
  }

  function varyRgb01(baseRgb, hueShift, satShift, lightShift) {
    const hsl = rgbToHsl01(baseRgb[0], baseRgb[1], baseRgb[2]);
    const hDeg = (hsl[0] + hueShift) * 360.0;
    const sPct = hsl[1] > 0.04 ? clamp((hsl[1] + satShift) * 100.0, 12.0, 100.0) : hsl[1] * 100.0;
    const lPct = clamp((hsl[2] + lightShift) * 100.0, 10.0, 92.0);
    return hslToRgb01(hDeg, sPct, lPct);
  }

  function buildLizardTraits(seed, isEuBot) {
    const rng = mulberry32(seed || 42);
    const baseSrc = hexToRgb01(LIZARD_BASE_HEX);
    const traitIdx = Math.abs(Math.floor(Number(seed) || 0)) % LIZARD_WALKER_TRAITS.length;
    const wt = LIZARD_WALKER_TRAITS[traitIdx];
    const v = LIZARD_VARIATION;
    const hueShift = isEuBot ? 0.0 : (wt.hue * 0.16 * v + (rng() - 0.5) * 0.02);
    const lightShift = wt.lightness * 0.14 * v;
    const satShift = -wt.lightness * 0.08 * v;
    const baseRgb = varyRgb01(baseSrc, hueShift, satShift, lightShift);
    const darkRgb = [baseRgb[0] * 0.56, baseRgb[1] * 0.56, baseRgb[2] * 0.56];
    const crestRgb = [
      Math.min(1.0, baseRgb[0] * 1.25 + 0.14),
      Math.min(1.0, baseRgb[1] * 1.25 + 0.14),
      Math.min(1.0, baseRgb[2] * 1.25 + 0.14)
    ];
    const hueDeg = Math.round(((rgbToHsl01(baseRgb[0], baseRgb[1], baseRgb[2])[0] * 360.0) % 360 + 360) % 360);
    const sizeMult = clamp(1.0 + wt.size * 0.42 * v, 0.72, 1.35);
    const stepScale = clamp(1.0 + wt.stepScale * 0.45 * v, 0.72, 1.35);
    const undulation = clamp(1.0 + wt.undulation * 0.55 * v, 0.65, 1.45);
    const speedMult = clamp(1.0 + wt.speed * 0.36 * v, 0.72, 1.35);
    const hexId = (Math.floor(Math.abs(Number(seed) || 0)) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
    return {
      baseRgb,
      darkRgb,
      crestRgb,
      hue: hueDeg,
      sizeMult,
      stepScale,
      undulation,
      speedMult,
      crestScale: 1.0,
      code: `LZ-${hexId}`
    };
  }

  function localToWorldMetric(c, lx, ly) {
    const cos = Math.cos(c.angle);
    const sin = Math.sin(c.angle);
    const tx = lx * cos - ly * sin;
    const ty = lx * sin + ly * cos;
    return stepXYByTangent(c.x, c.y, tx, ty, 1.0);
  }

  // --- Générateurs de génomes exacts (C, F, G, H) ---
  function generateGenomeC(rng = Math.random) {
    const hue = Math.floor(rng() * 360);
    const accentHue = (hue + 35 + Math.floor(rng() * 55)) % 360;
    const numSegments = 2 + Math.floor(rng() * 4);
    const shapeMode = Math.floor(rng() * 4);
    const legScale = 0.55 + rng() * 0.55;
    const swimFreq = 9.0 + rng() * 3.5;
    const waveAmp = 0.16 + rng() * 0.12;
    const hasAntennae = rng() > 0.25;
    const tailFork = rng() > 0.3;

    const segments = [];
    for (let i = 0; i < numSegments; i++) {
      const t = numSegments === 1 ? 0 : i / (numSegments - 1);
      const sizeCurve = i === 0 ? 1.15 : 1.05 - t * 0.48;
      const radius = Math.max(9, Math.round(18 * sizeCurve));
      let primType = "trapezoid";
      if (shapeMode === 0) {
        primType = i === 0 ? "headDome" : (i === numSegments - 1 ? "tailCone" : "trapezoid");
      } else if (shapeMode === 1) {
        primType = i === 0 ? "diamondWide" : "diamond";
      } else if (shapeMode === 2) {
        primType = "hexWide";
      } else {
        primType = i === 0 ? "headDome" : "pill";
      }
      const legPairs = (i === 0 && numSegments > 2) ? 1 : (i === numSegments - 1 && numSegments >= 4 ? 1 : 2);
      const legLength = (11 + radius * 0.55) * legScale;
      segments.push({
        radius,
        spacing: Math.max(12, radius * 1.12),
        primType,
        legPairs,
        legLength
      });
    }
    const codeHex = (((hue & 0xff) << 8) | ((numSegments & 0xf) << 4) | (shapeMode & 0xf)).toString(16).toUpperCase().padStart(4, "0");
    return {
      type: "C",
      hue,
      accentHue,
      numSegments,
      shapeMode,
      legScale,
      swimFreq,
      waveAmp,
      hasAntennae,
      tailFork,
      segments,
      code: `C-${codeHex}`
    };
  }

  function generateGenomeF(rng = Math.random) {
    const hue = Math.floor(rng() * 360);
    const accentHue = (hue + 38 + Math.floor(rng() * 55)) % 360;
    const legPairs = 2 + Math.floor(rng() * 5);
    const legSegments = 2 + Math.floor(rng() * 3);
    const numPlates = 1 + Math.floor(rng() * 3);
    const shapeMode = Math.floor(rng() * 4);
    const legSpanScale = 0.8 + rng() * 0.45;
    const plates = [];
    const baseRadius = 15 + Math.min(6, legPairs * 1.1);

    for (let i = 0; i < numPlates; i++) {
      const scale = i === 0 ? 1.0 : (i === 1 ? 0.92 : 0.82);
      const r = Math.round(baseRadius * scale);
      let primType = "hex";
      if (shapeMode === 0) primType = "hex";
      else if (shapeMode === 1) primType = "diamond";
      else if (shapeMode === 2) primType = i === 0 ? "dome" : "trapezoid";
      else primType = "capsule";
      plates.push({ r, primType, localX: 0 });
    }
    if (numPlates === 1) {
      plates[0].localX = 0;
    } else if (numPlates === 2) {
      plates[0].localX = plates[0].r * 0.65;
      plates[1].localX = -plates[1].r * 0.75;
    } else {
      plates[0].localX = plates[0].r * 1.25;
      plates[1].localX = 0;
      plates[2].localX = -plates[2].r * 1.3;
    }
    const totalLegLength = (34 + legPairs * 2.5) * legSpanScale;
    const segLengths = [];
    for (let s = 0; s < legSegments; s++) {
      const weight = legSegments === 2 ? (s === 0 ? 0.48 : 0.52)
        : legSegments === 3 ? (s === 0 ? 0.34 : (s === 1 ? 0.36 : 0.30))
        : (s === 0 ? 0.26 : (s === 1 ? 0.28 : (s === 2 ? 0.25 : 0.21)));
      segLengths.push(totalLegLength * weight);
    }
    return {
      type: "F",
      hue,
      accentHue,
      legPairs,
      legSegments,
      numPlates,
      shapeMode,
      legSpanScale,
      plates,
      totalLegLength,
      segLengths,
      code: `F-${legPairs * 2}P${legSegments}A`
    };
  }

  function generateGenomeG(rng = Math.random) {
    const r = () => rng();
    const gaitMode = Math.floor(r() * 6);
    const paletteIdx = Math.floor(r() * FLAT_PALETTES_G.length);
    const legPairs = gaitMode === 3 ? (1 + Math.floor(r() * 2)) : (2 + Math.floor(r() * 3));
    return {
      type: "G",
      paletteIdx,
      gaitMode,
      bodyShape: Math.floor(r() * 5),
      legPairs,
      legStyle: Math.floor(r() * 4),
      tailStyle: gaitMode === 5 ? 0 : Math.floor(r() * 4),
      eyeStyle: Math.floor(r() * 3),
      legLength: Number((0.85 + r() * 0.55).toFixed(2)),
      bodyScale: Number((0.88 + r() * 0.32).toFixed(2)),
      gaitTempo: Number((0.85 + r() * 0.45).toFixed(2)),
      hasFeelers: r() > 0.35,
      code: `G-M${gaitMode + 1}-${legPairs * 2}P`
    };
  }

  function generateGenomeH(rng = Math.random) {
    const hue = Math.floor(rng() * 360);
    const accentHue = (hue + 42 + Math.floor(rng() * 55)) % 360;
    const legPairs = 1 + Math.floor(rng() * 6);
    const legSegments = 2 + Math.floor(rng() * 4);
    const strokeStyle = Math.floor(rng() * 3);
    const numPlates = 1 + Math.floor(rng() * 3);
    const shapeMode = Math.floor(rng() * 4);
    const legSpanScale = 0.85 + rng() * 0.45;
    const plates = [];
    const baseRadius = 15 + Math.min(7, legPairs * 1.15);

    for (let i = 0; i < numPlates; i++) {
      const scale = i === 0 ? 1.0 : (i === 1 ? 0.90 : 0.78);
      const r = Math.round(baseRadius * scale);
      let primType = "hex";
      if (shapeMode === 0) primType = "hex";
      else if (shapeMode === 1) primType = "diamond";
      else if (shapeMode === 2) primType = i === 0 ? "dome" : "trapezoid";
      else primType = "capsule";
      plates.push({ r, primType, localX: 0 });
    }
    if (numPlates === 1) {
      plates[0].localX = 0;
    } else if (numPlates === 2) {
      plates[0].localX = plates[0].r * 0.65;
      plates[1].localX = -plates[1].r * 0.72;
    } else {
      plates[0].localX = plates[0].r * 1.22;
      plates[1].localX = 0;
      plates[2].localX = -plates[2].r * 1.25;
    }
    const totalLegLength = (36 + legPairs * 2.0 + legSegments * 4.0) * legSpanScale;
    const segLengths = [];
    let weightSum = 0;
    const rawWeights = [];
    for (let s = 0; s < legSegments; s++) {
      const w = Math.pow(0.88, s);
      rawWeights.push(w);
      weightSum += w;
    }
    for (let s = 0; s < legSegments; s++) {
      segLengths.push(totalLegLength * (rawWeights[s] / weightSum));
    }
    return {
      type: "H",
      hue,
      accentHue,
      legPairs,
      legSegments,
      strokeStyle,
      numPlates,
      shapeMode,
      legSpanScale,
      plates,
      totalLegLength,
      segLengths,
      swimFreq: 1.05 + rng() * 0.65,
      code: `H-${legPairs * 2}R${legSegments}A`
    };
  }

  function createRandomGenomeByType(forcedType = null, rng = Math.random) {
    const t = CREATURE_TYPES.includes(forcedType)
      ? forcedType
      : CREATURE_TYPES[Math.floor(rng() * CREATURE_TYPES.length)];
    if (t === "C") return generateGenomeC(rng);
    if (t === "F") return generateGenomeF(rng);
    if (t === "G") return generateGenomeG(rng);
    return generateGenomeH(rng);
  }

  // --- Synthèse audio Gamelan (Gangsa / Gender + Flûte Balinaise Suling + Carillon Hôte) ---
  let swingAudioCtx = null;
  let swingAudioMaster = null;
  let swingNoiseBuffer = null;
  let swingAudioActiveVoices = 0;

  function ensureSwingAudioContext() {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!swingAudioCtx) {
      try {
        swingAudioCtx = new AudioCtx();
        swingAudioMaster = swingAudioCtx.createGain();
        swingAudioMaster.gain.value = 0.24;
        swingAudioMaster.connect(swingAudioCtx.destination);
      } catch (_) {
        swingAudioCtx = null;
        swingAudioMaster = null;
        return null;
      }
    }
    if (swingAudioCtx && swingAudioCtx.state === "suspended") {
      try { swingAudioCtx.resume().catch(() => {}); } catch (_) {}
    }
    return swingAudioCtx;
  }

  function unlockSwingAudioOnGesture() {
    const ctx = ensureSwingAudioContext();
    if (ctx && ctx.state === "suspended") {
      try { ctx.resume().catch(() => {}); } catch (_) {}
    }
  }

  function getSwingNoiseBuffer(ctx) {
    if (swingNoiseBuffer && swingNoiseBuffer.sampleRate === ctx.sampleRate) return swingNoiseBuffer;
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    swingNoiseBuffer = buf;
    return buf;
  }

  function playLocalSwingSound(scaleOverride = null, options = null) {
    const scaleKey = scaleOverride || "pelog_selisir";
    const notes = SWING_AUDIO_SCALES[scaleKey];
    if (!notes || !notes.length) return;
    if (swingAudioActiveVoices >= 4) return;

    const ctx = ensureSwingAudioContext();
    if (!ctx || !swingAudioMaster) return;
    if (options && options.requireRunningAudio && ctx.state !== "running") return;

    const now = ctx.currentTime + 0.005;
    const baseFreq = notes[Math.floor(Math.random() * notes.length)];
    const isFlute = Math.random() < 0.42;
    const octPool = isFlute ? [1, 1, 2] : [0.5, 1, 1, 2];
    let freq = baseFreq * octPool[Math.floor(Math.random() * octPool.length)];
    while (freq < (isFlute ? 300 : 195)) freq *= 2;
    while (freq > 1380) freq *= 0.5;
    freq *= Math.pow(2, ((Math.random() - 0.5) * 12) / 1200);

    swingAudioActiveVoices++;
    let released = false;
    const releaseVoice = () => {
      if (!released) {
        released = true;
        swingAudioActiveVoices = Math.max(0, swingAudioActiveVoices - 1);
      }
    };

    try {
      if (!isFlute) {
        // Métallophone de Gamelan (Gangsa / Gender) avec battement "ombak" + partiel bronze
        const decay = 0.85 + Math.random() * 1.05;
        const ombakHz = 2.6 + Math.random() * 3.4;
        const partialRatio = 2.70 + Math.random() * 0.16;
        const peakGain = 0.24 + Math.random() * 0.12;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peakGain, now + 0.005);
        env.gain.exponentialRampToValueAtTime(0.0008, now + decay);
        env.connect(swingAudioMaster);

        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(freq, now);
        osc1.connect(env);

        const osc2 = ctx.createOscillator();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq + ombakHz, now);
        const g2 = ctx.createGain();
        g2.gain.value = 0.65;
        osc2.connect(g2);
        g2.connect(env);

        const osc3 = ctx.createOscillator();
        osc3.type = "sine";
        osc3.frequency.setValueAtTime(freq * partialRatio, now);
        const g3 = ctx.createGain();
        g3.gain.setValueAtTime(peakGain * (0.22 + Math.random() * 0.16), now);
        g3.gain.exponentialRampToValueAtTime(0.0005, now + 0.15 + Math.random() * 0.16);
        osc3.connect(g3);
        g3.connect(swingAudioMaster);

        const stopAt = now + decay + 0.04;
        osc1.onended = releaseVoice;
        osc1.start(now);
        osc2.start(now);
        osc3.start(now);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        osc3.stop(now + 0.36);
      } else {
        // Flûte balinaise (Suling) : glide + 2e harmonique + vibrato LFO + souffle filtré
        const dur = 0.72 + Math.random() * 0.55;
        const attack = 0.07 + Math.random() * 0.06;
        const peakGain = 0.20 + Math.random() * 0.10;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peakGain, now + attack);
        env.gain.setValueAtTime(peakGain * 0.85, now + Math.max(attack + 0.05, dur * 0.52));
        env.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        env.connect(swingAudioMaster);

        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * (0.955 + Math.random() * 0.025), now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + attack);
        osc.connect(env);

        const oscH2 = ctx.createOscillator();
        oscH2.type = "triangle";
        oscH2.frequency.setValueAtTime(freq * 2, now);
        const gH2 = ctx.createGain();
        gH2.gain.value = 0.10 + Math.random() * 0.08;
        oscH2.connect(gH2);
        gH2.connect(env);

        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 4.2 + Math.random() * 1.8;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = freq * (0.007 + Math.random() * 0.006);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const noise = ctx.createBufferSource();
        noise.buffer = getSwingNoiseBuffer(ctx);
        noise.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(freq * (1.0 + Math.random() * 0.5), now);
        bp.Q.value = 9 + Math.random() * 6;
        const gNoise = ctx.createGain();
        gNoise.gain.setValueAtTime(0.0001, now);
        gNoise.gain.linearRampToValueAtTime(0.045 + Math.random() * 0.03, now + attack * 0.8);
        gNoise.gain.exponentialRampToValueAtTime(0.0005, now + dur);
        noise.connect(bp);
        bp.connect(gNoise);
        gNoise.connect(swingAudioMaster);

        const stopAt = now + dur + 0.04;
        osc.onended = releaseVoice;
        osc.start(now);
        oscH2.start(now);
        lfo.start(now);
        noise.start(now);
        osc.stop(stopAt);
        oscH2.stop(stopAt);
        lfo.stop(stopAt);
        noise.stop(stopAt);
      }
    } catch (_) {
      releaseVoice();
    }
  }

  let lastJoinSoundAt = 0;
  function playHostJoinSound(force = false) {
    const tNow = nowPerf();
    if (!force && tNow - lastJoinSoundAt < 1800) return;
    lastJoinSoundAt = tNow;
    const ctx = ensureSwingAudioContext();
    if (!ctx || !swingAudioMaster) return;
    const trigger = () => {
      const now = ctx.currentTime + 0.01;
      [587.33, 880.0].forEach((freq, idx) => {
        try {
          const t0 = now + idx * 0.085;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.13, t0 + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.38);
          gain.connect(swingAudioMaster);
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t0);
          osc.connect(gain);
          osc.start(t0);
          osc.stop(t0 + 0.40);
        } catch (_) {}
      });
    };
    if (ctx.state === "suspended") {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  // --- Chargement dynamique Firebase Compat SDK 10.8.0 ---
  let firebaseLoadPromise = null;
  function loadFirebaseSdk() {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return Promise.reject(new Error("DOM indisponible"));
    }
    if (window.firebase && window.firebase.auth && window.firebase.database) {
      return Promise.resolve(window.firebase);
    }
    if (firebaseLoadPromise) return firebaseLoadPromise;
    firebaseLoadPromise = FIREBASE_SDK_URLS.reduce((chain, url) => {
      return chain.then(() => new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = url;
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("Impossible de charger " + url));
        document.head.appendChild(s);
      }));
    }, Promise.resolve()).then(() => window.firebase);
    return firebaseLoadPromise;
  }

  // --- Rendu 2D sur le mini-canvas HUD (fidèle à firemoji_embed.html) ---
  function drawMiniPlateC(ctx, type, r) {
    ctx.beginPath();
    if (type === "headDome") {
      ctx.moveTo(r * 1.15, 0);
      ctx.quadraticCurveTo(r * 1.1, r * 1.25, -r * 0.75, r * 1.1);
      ctx.lineTo(-r * 0.55, 0);
      ctx.lineTo(-r * 0.75, -r * 1.1);
      ctx.quadraticCurveTo(r * 1.1, -r * 1.25, r * 1.15, 0);
      ctx.closePath();
    } else if (type === "trapezoid") {
      ctx.moveTo(r * 0.75, -r * 0.95);
      ctx.lineTo(r * 0.75, r * 0.95);
      ctx.lineTo(-r * 0.75, r * 1.12);
      ctx.lineTo(-r * 0.75, -r * 1.12);
      ctx.closePath();
    } else if (type === "tailCone") {
      ctx.moveTo(r * 0.8, -r * 0.85);
      ctx.lineTo(r * 0.8, r * 0.85);
      ctx.lineTo(-r * 1.25, 0);
      ctx.closePath();
    } else if (type === "diamondWide" || type === "diamond") {
      ctx.moveTo(r * 1.1, 0);
      ctx.lineTo(0, r * 1.08);
      ctx.lineTo(-r * 0.98, 0);
      ctx.lineTo(0, -r * 1.08);
      ctx.closePath();
    } else if (type === "hexWide") {
      ctx.moveTo(r * 0.9, -r * 0.55);
      ctx.lineTo(r * 0.9, r * 0.55);
      ctx.lineTo(0, r * 1.1);
      ctx.lineTo(-r * 0.9, r * 0.55);
      ctx.lineTo(-r * 0.9, -r * 0.55);
      ctx.lineTo(0, -r * 1.1);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, r * 0.92, r * 1.05, 0, 0, Math.PI * 2);
    }
  }

  function drawMiniBodyPlateFH(ctx, type, r) {
    ctx.beginPath();
    if (type === "hex") {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = Math.cos(a) * r * 1.06;
        const py = Math.sin(a) * r * 0.92;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (type === "diamond") {
      ctx.moveTo(r * 1.2, 0);
      ctx.lineTo(0, r * 1.02);
      ctx.lineTo(-r * 1.18, 0);
      ctx.lineTo(0, -r * 1.02);
      ctx.closePath();
    } else if (type === "dome") {
      ctx.moveTo(r * 1.15, 0);
      ctx.quadraticCurveTo(r * 1.05, r * 1.15, -r * 0.8, r * 1.0);
      ctx.lineTo(-r * 0.8, -r * 1.0);
      ctx.quadraticCurveTo(r * 1.05, -r * 1.15, r * 1.15, 0);
      ctx.closePath();
    } else if (type === "trapezoid") {
      ctx.moveTo(r * 0.85, -r * 0.95);
      ctx.lineTo(r * 0.85, r * 0.95);
      ctx.lineTo(-r * 0.85, r * 0.78);
      ctx.lineTo(-r * 0.85, -r * 0.78);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, r * 1.08, r * 0.92, 0, 0, Math.PI * 2);
    }
  }

  function drawMiniLizard2D(ctx, w, h, c) {
    const tr = (c.lizard && c.lizard.traits) ? c.lizard.traits : buildLizardTraits(c.seed, Boolean(c.isLocalEuBot));
    const mono = Boolean(c.monochrome);
    const baseCol = mono ? "rgb(225,229,236)" : `rgb(${Math.round(tr.baseRgb[0] * 255)},${Math.round(tr.baseRgb[1] * 255)},${Math.round(tr.baseRgb[2] * 255)})`;
    const darkCol = mono ? "rgb(74,78,86)" : `rgb(${Math.round(tr.darkRgb[0] * 255)},${Math.round(tr.darkRgb[1] * 255)},${Math.round(tr.darkRgb[2] * 255)})`;
    const crestCol = mono ? "#ffffff" : `rgb(${Math.round(tr.crestRgb[0] * 255)},${Math.round(tr.crestRgb[1] * 255)},${Math.round(tr.crestRgb[2] * 255)})`;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(0.56, 0.56);
    ctx.rotate(c.angle || 0);

    const ph = (c.lizard && typeof c.lizard.phase === "number") ? c.lizard.phase : (c.swimPhase || 0);
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const px = 18 - i * 4.4;
      const sway = Math.sin(ph - i * 0.58) * (0.9 + (i / 12) * 3.8);
      const ww = LIZARD_SPINE_WIDTHS[Math.min(LIZARD_SPINE_COUNT - 1, Math.round((i / 11) * 14))] * 145;
      pts.push({ x: px, y: sway, w: ww });
    }

    // 4 pattes coudées
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const legSpecs = [
      { idx: 3, side: -1, reach: 14, bend: -4 },
      { idx: 3, side: 1, reach: 14, bend: -4 },
      { idx: 6, side: -1, reach: 14, bend: 4 },
      { idx: 6, side: 1, reach: 14, bend: 4 }
    ];
    for (let i = 0; i < legSpecs.length; i++) {
      const ls = legSpecs[i];
      const hip = pts[ls.idx];
      const stride = Math.sin(ph + ((i === 0 || i === 3) ? 0 : Math.PI)) * 4.5;
      ctx.strokeStyle = darkCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y + ls.side * hip.w * 0.65);
      ctx.lineTo(hip.x + ls.bend + stride * 0.4, hip.y + ls.side * (hip.w + 8.5));
      ctx.lineTo(hip.x + stride, hip.y + ls.side * (hip.w + ls.reach));
      ctx.stroke();
    }

    // Corps & queue effilée (2 flancs)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      ctx.fillStyle = (i % 2 === 0) ? baseCol : darkCol;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - a.w);
      ctx.lineTo(b.x, b.y - b.w);
      ctx.lineTo(b.x, b.y + b.w);
      ctx.lineTo(a.x, a.y + a.w);
      ctx.closePath();
      ctx.fill();
    }

    // Crête dorsale
    ctx.strokeStyle = crestCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 2; i <= 8; i++) {
      if (i === 2) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    // Yeux sur la tête
    const hd = pts[1];
    ctx.fillStyle = "#faf5d8";
    ctx.beginPath();
    ctx.arc(hd.x + 1.5, hd.y - hd.w * 0.68, 2.4, 0, Math.PI * 2);
    ctx.arc(hd.x + 1.5, hd.y + hd.w * 0.68, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b0f14";
    ctx.beginPath();
    ctx.arc(hd.x + 2.1, hd.y - hd.w * 0.68, 1.2, 0, Math.PI * 2);
    ctx.arc(hd.x + 2.1, hd.y + hd.w * 0.68, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMiniCreaturePreview2D(ctx, w, h, c, skinMode = "biogen") {
    if (!ctx || !c || !c.genome) return;
    ctx.clearRect(0, 0, w, h);
    if (skinMode === "lizard") {
      drawMiniLizard2D(ctx, w, h, c);
      return;
    }
    const g = c.genome;
    const mono = Boolean(c.monochrome);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(0.46, 0.46);
    ctx.rotate(c.angle || 0);

    if (c.type === "C") {
      const segs = g.segments || [];
      let cx = ((segs.length - 1) * 14) * 0.5;
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const wy = Math.sin((c.swimPhase || 0) - i * 0.9) * 5.0;
        const px = cx - i * 16;
        ctx.save();
        ctx.translate(px, wy);
        ctx.strokeStyle = `hsla(${g.accentHue}, ${mono ? 0 : 85}%, 66%, 0.9)`;
        ctx.lineWidth = 2.6;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, side * seg.radius * 0.7);
          ctx.lineTo(-4, side * (seg.radius + seg.legLength * 0.75));
          ctx.stroke();
        }
        ctx.fillStyle = `hsl(${(g.hue + i * 6) % 360}, ${mono ? 0 : 78}%, ${Math.round(54 - i * 5)}%)`;
        ctx.strokeStyle = `hsla(${g.hue}, ${mono ? 0 : 95}%, 80%, 0.9)`;
        ctx.lineWidth = 2;
        drawMiniPlateC(ctx, seg.primType, seg.radius);
        ctx.fill();
        ctx.stroke();
        if (i === 0) {
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(seg.radius * 0.38, -seg.radius * 0.46, 3.2, 0, Math.PI * 2);
          ctx.arc(seg.radius * 0.38, seg.radius * 0.46, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (c.type === "F" || c.type === "H") {
      const span = g.totalLegLength * 0.78;
      const pairs = g.legPairs || 2;
      ctx.strokeStyle = `hsl(${g.accentHue}, ${mono ? 0 : 82}%, 62%)`;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      for (let p = 0; p < pairs; p++) {
        const frac = pairs === 1 ? 0 : (p / (pairs - 1)) * 2 - 1;
        const hx = frac * 14;
        const wave = Math.sin((c.swimCycle || 0) * Math.PI * 2 + p) * 10;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(hx, side * 10);
          ctx.lineTo(hx + wave * 0.5, side * (14 + span * 0.45));
          ctx.lineTo(hx + wave, side * (14 + span * 0.85));
          ctx.stroke();
        }
      }
      for (let i = g.plates.length - 1; i >= 0; i--) {
        const pl = g.plates[i];
        ctx.save();
        ctx.translate(pl.localX, 0);
        ctx.fillStyle = `hsl(${(g.hue + i * 8) % 360}, ${mono ? 0 : 78}%, ${52 - i * 8}%)`;
        ctx.strokeStyle = `hsla(${g.hue}, ${mono ? 0 : 95}%, 82%, 0.92)`;
        ctx.lineWidth = 2;
        drawMiniBodyPlateFH(ctx, pl.primType, pl.r);
        ctx.fill();
        ctx.stroke();
        if (i === 0) {
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(pl.r * 0.45, -pl.r * 0.42, 3.2, 0, Math.PI * 2);
          ctx.arc(pl.r * 0.45, pl.r * 0.42, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else {
      const pal = mono ? MONO_PALETTE_G : FLAT_PALETTES_G[g.paletteIdx % FLAT_PALETTES_G.length];
      const sc = g.bodyScale || 1.0;
      ctx.strokeStyle = pal.legs;
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      for (let p = 0; p < (g.legPairs || 2); p++) {
        const hx = p === 0 ? 7 * sc : -7 * sc;
        const sw = Math.sin((c.gaitPhase || 0) + p) * 8;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(hx, side * 11 * sc);
          ctx.lineTo(hx + sw, side * 26 * sc);
          ctx.stroke();
        }
      }
      ctx.fillStyle = pal.body;
      ctx.strokeStyle = "#030812";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20 * sc, 13 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(10 * sc, -5 * sc, 3.2 * sc, 0, Math.PI * 2);
      ctx.arc(10 * sc, 5 * sc, 3.2 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- CSS authentique BioGen + H2 ---
  function injectStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("h2-firemoji360-styles")) return;
    const st = document.createElement("style");
    st.id = "h2-firemoji360-styles";
    st.textContent = [
      "#h2-fm-overlay{position:fixed;inset:0;pointer-events:none;z-index:1200;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}",
      ".h2-fm-tag{position:absolute;transform:translate(-50%,-100%);padding:2px 8px;border-radius:999px;font:700 11px/1.2 system-ui,sans-serif;color:#e2f1ff;background:rgba(8,14,26,0.72);border:1px solid rgba(110,200,255,0.35);white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,0.8);}",
      ".h2-fm-tag.me{border-color:#6fe8b4;color:#d9ffef;background:rgba(10,36,28,0.84);}",
      ".h2-fm-tag.mono{border-color:#ffffff;color:#ffffff;background:rgba(12,12,12,0.9);}",
      ".h2-fm-speech{position:absolute;transform:translate(-50%,-115%);padding:7px 13px;border-radius:12px;font-weight:700;line-height:1.22;color:#f8fafc;background:rgba(15,23,42,0.92);border:1.5px solid rgba(56,189,248,0.68);box-shadow:0 6px 22px rgba(0,0,0,0.48);text-align:center;max-width:248px;word-break:break-word;transition:opacity 120ms linear;}",
      ".h2-fm-speech::after{content:'';position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid rgba(56,189,248,0.75);}",
      ".h2-fm-speech.chat{font-size:13.5px;font-weight:600;border-color:rgba(248,250,252,0.75);background:rgba(15,23,42,0.95);}",
      ".h2-fm-speech.chat::after{border-top-color:rgba(248,250,252,0.78);}",

      // HUD supérieur BioGen
      "#h2-fm-top-hud{position:fixed;top:12px;left:12px;z-index:2410;display:none;pointer-events:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}",
      "#h2-fm-top-hud.visible{display:block;}",
      "#h2-fm-top-hud.studio-offset{top:56px;}",
      ".h2-fm-hud-card{pointer-events:auto;background:rgba(8,14,26,0.76);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:7px 11px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 32px rgba(0,0,0,0.45);max-width:calc(100vw - 24px);flex-wrap:wrap;color:#e2e8f0;}",
      ".h2-fm-avatar-btn{width:46px;height:46px;border-radius:13px;background:rgba(0,0,0,0.38);border:1px solid rgba(255,255,255,0.16);display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;overflow:hidden;transition:transform 0.2s,border-color 0.2s;}",
      ".h2-fm-avatar-btn:hover{transform:scale(1.06);border-color:rgba(56,189,248,0.6);}",
      ".h2-fm-user-details{display:flex;flex-direction:column;gap:2px;min-width:110px;}",
      ".h2-fm-name-row{display:flex;align-items:center;gap:6px;}",
      ".h2-fm-uname{font-size:13px;font-weight:700;color:#fff;white-space:nowrap;max-width:128px;overflow:hidden;text-overflow:ellipsis;}",
      ".h2-fm-tpill{font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:99px;text-transform:uppercase;letter-spacing:0.4px;}",
      ".h2-fm-tpill.type-C{background:rgba(20,184,166,0.22);color:#2dd4bf;border:1px solid rgba(45,212,191,0.4);}",
      ".h2-fm-tpill.type-F{background:rgba(249,115,22,0.22);color:#fb923c;border:1px solid rgba(251,146,60,0.4);}",
      ".h2-fm-tpill.type-G{background:rgba(168,85,247,0.22);color:#c084fc;border:1px solid rgba(192,132,252,0.4);}",
      ".h2-fm-tpill.type-H{background:rgba(56,189,248,0.22);color:#38bdf8;border:1px solid rgba(56,189,248,0.4);}",
      ".h2-fm-tpill.type-LIZARD{background:rgba(70,240,168,0.20);color:#46f0a8;border:1px solid rgba(70,240,168,0.45);}",
      ".h2-fm-eco-row{display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;}",
      ".h2-fm-dot{width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 8px #10b981;display:inline-block;}",
      ".h2-fm-dot.offline{background:#f59e0b;box-shadow:0 0 8px #f59e0b;}",
      ".h2-fm-budgets{display:flex;align-items:center;gap:10px;padding-left:10px;border-left:1px solid rgba(255,255,255,0.1);}",
      ".h2-fm-bbox{display:flex;flex-direction:column;gap:3px;min-width:74px;}",
      ".h2-fm-bhdr{display:flex;justify-content:space-between;font-size:10px;font-weight:700;text-transform:uppercase;color:#cbd5e1;gap:6px;}",
      ".h2-fm-bbg{width:100%;height:5px;background:rgba(255,255,255,0.1);border-radius:99px;overflow:hidden;}",
      ".h2-fm-bfill{height:100%;border-radius:99px;transition:width 0.2s ease-out;background:linear-gradient(90deg,#10b981,#34d399);}",
      ".h2-fm-bfill.net{background:linear-gradient(90deg,#38bdf8,#818cf8);}",
      ".h2-fm-dna{padding-left:10px;border-left:1px solid rgba(255,255,255,0.1);display:flex;flex-direction:column;gap:1px;}",
      ".h2-fm-dna-lbl{font-size:11px;font-weight:700;color:#7dd3fc;}",
      ".h2-fm-dna-code{font-family:ui-monospace,monospace;font-size:10.5px;color:#94a3b8;}",

      // Barre d'actions rondes en bas à droite
      "#h2-fm-action-bar{position:fixed;bottom:16px;right:16px;z-index:2420;display:none;gap:9px;align-items:center;}",
      "#h2-fm-action-bar.visible{display:flex;}",
      ".h2-fm-round-btn{width:46px;height:46px;border-radius:50%;background:rgba(15,23,42,0.86);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.18);color:#fff;font-size:19px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,0.4);transition:transform 0.16s,border-color 0.2s;}",
      ".h2-fm-round-btn:hover{transform:translateY(-2px);border-color:rgba(56,189,248,0.65);}",
      ".h2-fm-round-btn:active{transform:scale(0.93);}",
      ".h2-fm-round-btn.dice{background:linear-gradient(135deg,rgba(14,165,233,0.92),rgba(139,92,246,0.92));border-color:rgba(255,255,255,0.38);}",
      ".h2-fm-round-btn.host-swing-holding{transform:scale(1.12);border-color:#ffffff;box-shadow:0 0 22px rgba(255,255,255,0.65);}",

      // Barre d'expression émojis (1..5) & Chat
      "#h2-fm-expr{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:2430;display:none;align-items:center;gap:6px;padding:7px 11px;border-radius:18px;background:rgba(10,16,30,0.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(56,189,248,0.45);box-shadow:0 10px 28px rgba(0,0,0,0.55);}",
      "#h2-fm-expr.visible{display:flex;}",
      ".h2-fm-emoji-btn{width:42px;height:42px;font-size:24px;line-height:1;border-radius:12px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform 0.12s,background 0.12s;}",
      ".h2-fm-emoji-btn:hover{background:rgba(56,189,248,0.22);transform:scale(1.1);}",
      "#h2-fm-chat-wrap{display:none;align-items:center;gap:6px;}",
      "#h2-fm-chat-input{width:210px;max-width:52vw;padding:7px 10px;border-radius:11px;border:1px solid rgba(255,255,255,0.28);background:#0f172a;color:#fff;font:600 13px system-ui,sans-serif;}",
      "#h2-fm-chat-count{font:600 11px ui-monospace,monospace;color:#94a3b8;min-width:34px;text-align:right;}",
      ".h2-fm-mini-btn{background:rgba(255,255,255,0.1);color:#f1f5f9;border:1px solid rgba(255,255,255,0.22);border-radius:10px;padding:6px 10px;font:700 12px/1.1 system-ui,sans-serif;cursor:pointer;}",
      ".h2-fm-mini-btn.primary{background:#0ea5e9;border-color:#7dd3fc;color:#fff;}",

      // Modale Paramètres Écosystème & Hôte N&B
      "#h2-fm-modal{position:fixed;inset:0;z-index:2620;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(3,7,18,0.72);backdrop-filter:blur(8px);}",
      "#h2-fm-modal.visible{display:flex;}",
      ".h2-fm-modal-card{width:460px;max-width:96vw;max-height:86vh;overflow-y:auto;background:#0f172a;border:1px solid rgba(255,255,255,0.16);border-radius:20px;padding:18px;color:#e2e8f0;box-shadow:0 24px 64px rgba(0,0,0,0.7);display:flex;flex-direction:column;gap:14px;}",
      ".h2-fm-modal-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:10px;}",
      ".h2-fm-sec{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;}",
      ".h2-fm-sec.host{border-color:rgba(255,255,255,0.38);background:rgba(15,15,20,0.88);}",
      ".h2-fm-sec-title{font:700 13px/1.2 system-ui,sans-serif;color:#f8fafc;}",
      ".h2-fm-stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;}",
      ".h2-fm-stat-box{background:rgba(0,0,0,0.32);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:7px 4px;text-align:center;}",
      ".h2-fm-stat-box strong{display:block;font-size:16px;}",
      ".h2-fm-stat-box span{font-size:10px;color:#94a3b8;}",
      ".h2-fm-pills{display:flex;flex-wrap:wrap;gap:6px;}",
      ".h2-fm-pill{padding:5px 10px;border-radius:999px;font:600 11.5px system-ui,sans-serif;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);color:#cbd5e1;cursor:pointer;}",
      ".h2-fm-pill.active{background:#0ea5e9;border-color:#7dd3fc;color:#fff;}",
      "#h2-fm-modal input,#h2-fm-modal select{width:100%;box-sizing:border-box;padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,0.2);background:#020617;color:#fff;font:600 12.5px system-ui,sans-serif;}",
      ".h2-fm-host-toggle{width:100%;text-align:left;padding:8px 11px;border-radius:10px;border:1px solid rgba(255,255,255,0.24);background:rgba(255,255,255,0.06);color:#f8fafc;font:600 12px system-ui,sans-serif;cursor:pointer;}",
      ".h2-fm-host-toggle.on{background:rgba(255,255,255,0.16);border-color:#fff;}",

      // Écran veille & toast
      "#h2-fm-sleep{position:fixed;inset:0;z-index:2650;display:none;align-items:center;justify-content:center;background:rgba(4,8,18,0.84);backdrop-filter:blur(8px);}",
      "#h2-fm-sleep.visible{display:flex;}",
      ".h2-fm-sleep-card{padding:24px 28px;border-radius:18px;background:#0f172a;border:1px solid rgba(56,189,248,0.45);text-align:center;color:#e2f1ff;max-width:340px;font-family:system-ui,sans-serif;}",
      "#h2-fm-toast{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:2660;display:none;padding:7px 15px;border-radius:999px;background:rgba(15,23,42,0.94);border:1px solid rgba(111,232,180,0.55);color:#f8fafc;font:700 12px system-ui,sans-serif;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,0.45);}",
      "#h2-fm-toast.visible{display:block;}",

      "@media (max-width:720px){.h2-fm-budgets,.h2-fm-dna{display:none;}.h2-fm-hud-card{padding:5px 8px;gap:8px;}}"
    ].join("");
    document.head.appendChild(st);
  }

  // --- Projection monde 3D -> écran 2D (pour bulles et tags éventuels) ---
  function projectWorldToScreen(worldPos, camera, canvas) {
    if (!camera || !canvas || !window.H2Math) return null;
    const pose = typeof camera.getEffectivePose === "function"
      ? camera.getEffectivePose()
      : {
          position: camera.position || [0, 0.6, 0],
          direction: camera.getLookDirection ? camera.getLookDirection() : [0, 0, -1],
          up: [0, 1, 0]
        };
    const eye = pose.position;
    const fwd = pose.direction;
    const upRef = pose.up || [0, 1, 0];
    const right = vNorm(vCross(fwd, upRef));
    const up = vCross(right, fwd);

    const dx = worldPos[0] - eye[0];
    const dy = worldPos[1] - eye[1];
    const dz = worldPos[2] - eye[2];
    const zCam = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
    if (zCam <= 0.12) return null;

    const xCam = dx * right[0] + dy * right[1] + dz * right[2];
    const yCam = dx * up[0] + dy * up[1] + dz * up[2];
    const tanHalf = Math.tan(((Number(camera.fov) || 75) * Math.PI) / 360.0);
    const aspect = Number(camera.aspect) || (canvas.clientWidth / Math.max(1, canvas.clientHeight)) || 1.77;

    const ndcX = xCam / (zCam * tanHalf * aspect);
    const ndcY = yCam / (zCam * tanHalf);
    if (Math.abs(ndcX) > 1.18 || Math.abs(ndcY) > 1.18) return null;

    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (ndcX * 0.5 + 0.5) * rect.width,
      y: rect.top + (0.5 - ndcY * 0.5) * rect.height,
      z: zCam
    };
  }

  window.createH2Firemoji360 = function createH2Firemoji360(renderer, walls, collider, initialCfg) {
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const isUserMode = Boolean(cfg.userMode);
    const stored = isUserMode ? null : loadStored(STORAGE_KEY);
    const params = Object.assign({}, DEFAULT_PARAMS, stored || {}, cfg);
    params.firebase = Object.assign({}, DEFAULT_PARAMS.firebase, (stored && stored.firebase) || {}, cfg.firebase || {});
    params.budget = Object.assign({}, DEFAULT_BUDGET, (stored && stored.budget) || {}, cfg.budget || {});
    params.enabled = Boolean(cfg.enabled);
    params.skinMode = String(params.skinMode || "biogen") === "lizard" ? "lizard" : "biogen";
    const comp = String(params.compensation || "simple");
    params.compensation = (comp === "exact" || comp === "sans") ? comp : "simple";
    params.autoFollowCamera = params.autoFollowCamera !== false;
    params.size = clamp(Number(params.size) || 1.0, 0.35, 3.0);
    params.speed = clamp(Number(params.speed) || 1.0, 0.25, 3.0);
    params.radius = clamp(Number(params.radius) || 6.85, 2.5, 12.0);
    params.renderStyle = (params.renderStyle === "fill" || params.renderStyle === "cutout" || params.renderStyle === "doodle")
      ? params.renderStyle
      : "inherit";
    params.showHud = params.showHud !== false;
    params.showNames = Boolean(params.showNames);
    params.showEuBot = params.showEuBot !== false;
    params.localDemoBots = clamp(Math.round(Number(params.localDemoBots ?? 4)), 0, 12);
    params.audioEnabled = params.audioEnabled !== false;
    params.hostMode = Boolean(cfg.hostMode);

    const planes = buildRoomPlanes(walls);
    const emitter = MeshEmitter(MAX_EMIT_VERTS);

    let activeCamera = null;
    let activeCanvas = null;
    let boundCanvas = null;
    let wasEnabled = false;
    let simTime = 0.0;

    // État des effets 360°
    const footprints = [];
    const bubbles = [];
    const vortexRings = [];
    const waterWaves = [];
    const ripples = [];
    const appearEffects = [];
    const vanishEffects = [];
    const swingWaveHits = [];

    const swingWave = {
      active: false,
      ending: false,
      fadeAlpha: 0.0,
      x: WORLD_W * 0.5,
      y: WORLD_H * 0.5,
      currentRadius: 0.0,
      startRadius: SWING_WAVE_START_RADIUS,
      growSpeed: SWING_WAVE_GROW_SPEED,
      maxRadius: SWING_WAVE_MAX_RADIUS,
      waveId: 0,
      seed: 1,
      triggeredIds: new Set(),
      isLocalHost: false
    };

    // Cinématique inverse FABRIK 2D pour Type F (en coordonnées déroulées autour de c.x, c.y)
    function solveLegFABRIK(rootX, rootY, footX, footY, segLengths, kneeDirAngle) {
      const n = segLengths.length;
      const pts = new Array(n + 1);
      const dx = footX - rootX;
      const dy = footY - rootY;
      const dist = Math.hypot(dx, dy) || 0.0001;
      let totalLen = 0;
      for (let i = 0; i < n; i++) totalLen += segLengths[i];

      pts[0] = { x: rootX, y: rootY };
      for (let i = 1; i <= n; i++) {
        const frac = i / n;
        const bendOffset = Math.sin(frac * Math.PI) * totalLen * 0.28;
        pts[i] = {
          x: rootX + dx * frac + Math.cos(kneeDirAngle) * bendOffset,
          y: rootY + dy * frac + Math.sin(kneeDirAngle) * bendOffset
        };
      }

      if (dist >= totalLen * 0.995) {
        let cx = rootX;
        let cy = rootY;
        const ux = dx / dist;
        const uy = dy / dist;
        for (let i = 0; i < n; i++) {
          cx += ux * segLengths[i];
          cy += uy * segLengths[i];
          pts[i + 1] = { x: cx, y: cy };
        }
        return pts;
      }

      for (let iter = 0; iter < 4; iter++) {
        pts[n].x = footX;
        pts[n].y = footY;
        for (let i = n - 1; i >= 0; i--) {
          const vx = pts[i].x - pts[i + 1].x;
          const vy = pts[i].y - pts[i + 1].y;
          const d = Math.hypot(vx, vy) || 0.0001;
          const len = segLengths[i];
          pts[i].x = pts[i + 1].x + (vx / d) * len;
          pts[i].y = pts[i + 1].y + (vy / d) * len;
        }
        pts[0].x = rootX;
        pts[0].y = rootY;
        for (let i = 0; i < n; i++) {
          const vx = pts[i + 1].x - pts[i].x;
          const vy = pts[i + 1].y - pts[i].y;
          const d = Math.hypot(vx, vy) || 0.0001;
          const len = segLengths[i];
          pts[i + 1].x = pts[i].x + (vx / d) * len;
          pts[i + 1].y = pts[i].y + (vy / d) * len;
        }
      }
      return pts;
    }

    function updateLegsIK_F(c, dt, emitFootprints = true) {
      const g = c.genome;
      const isSwinging = Boolean(c.swing && c.swingEnv > 0.01);
      const maxStretch = g.totalLegLength * 0.96;
      const stepTriggerDist = g.totalLegLength * (isSwinging ? 0.20 : 0.36);

      const steppingInGroup = [0, 0];
      for (const leg of c.legs) {
        if (leg.isStepping) steppingInGroup[leg.gaitGroup]++;
      }

      for (const leg of c.legs) {
        const ca = Math.cos(c.angle);
        const sa = Math.sin(c.angle);
        const hipRelX = leg.anchorLocalX * ca - leg.anchorLocalY * sa;
        const hipRelY = leg.anchorLocalX * sa + leg.anchorLocalY * ca;
        let restX = leg.restLocalX;
        let restY = leg.restLocalY;
        if (isSwinging) {
          const kick = Math.sin(c.swing.legPhase + leg.pairIndex * 1.45 + leg.side * 1.65) * 9.5 * (c.swingLegAmp || 1) * c.swingEnv;
          const splay = Math.cos(c.swing.legPhase * 0.8 + leg.pairIndex) * 5.5 * (c.swingLegAmp || 1) * c.swingEnv;
          restX += kick;
          restY += leg.side * splay;
        }
        const idealRelX = restX * ca - restY * sa;
        const idealRelY = restX * sa + restY * ca;

        // Dérouler le pied en delta métrique autour de (c.x, c.y)
        const footDelta = metricDelta(c.x, c.y, leg.footX, leg.footY);
        let footRelX = footDelta.dx;
        let footRelY = footDelta.dy;

        if (leg.isStepping) {
          leg.stepProgress += dt / leg.stepDuration;
          const leadTime = leg.stepDuration * 0.55;
          const targetRelX = idealRelX + c.vx * leadTime;
          const targetRelY = idealRelY + c.vy * leadTime;
          const targetW = stepXYByTangent(c.x, c.y, targetRelX, targetRelY, 1.0);
          leg.stepTargetX = targetW.x;
          leg.stepTargetY = targetW.y;

          const startDelta = metricDelta(c.x, c.y, leg.stepStartX, leg.stepStartY);
          if (leg.stepProgress >= 1) {
            leg.stepProgress = 1;
            leg.isStepping = false;
            footRelX = targetRelX;
            footRelY = targetRelY;
            leg.footX = targetW.x;
            leg.footY = targetW.y;
            leg.liftHeight = 0;

            if (emitFootprints && (c.isPlayer || Math.random() < 0.35)) {
              const maxFp = IS_MOBILE ? 100 : 220;
              if (footprints.length >= maxFp) footprints.shift();
              footprints.push({
                x: leg.footX,
                y: clampY(leg.footY),
                r: 2.3,
                alpha: 0.45,
                hue: g.hue,
                life: 1.5,
                maxLife: 1.5
              });
            }
          } else {
            const t = leg.stepProgress;
            const smooth = t * t * (3 - 2 * t);
            footRelX = startDelta.dx + (targetRelX - startDelta.dx) * smooth;
            footRelY = startDelta.dy + (targetRelY - startDelta.dy) * smooth;
            const stepW = stepXYByTangent(c.x, c.y, footRelX, footRelY, 1.0);
            leg.footX = stepW.x;
            leg.footY = stepW.y;
            leg.liftHeight = Math.sin(t * Math.PI) * (isSwinging ? 14.5 : 9.5);
          }
        } else {
          leg.liftHeight = 0;
          const distFromIdeal = Math.hypot(idealRelX - footRelX, idealRelY - footRelY);
          const distFromHip = Math.hypot(hipRelX - footRelX, hipRelY - footRelY);
          const otherGroupBusy = steppingInGroup[1 - leg.gaitGroup] > 0;
          const emergency = distFromHip > maxStretch;
          const wantsStep = distFromIdeal > stepTriggerDist && !otherGroupBusy;
          const settleAtRest = !c.isMoving && c.speed < 8 && distFromIdeal > g.totalLegLength * 0.22 && !otherGroupBusy;

          if (emergency || wantsStep || settleAtRest) {
            leg.isStepping = true;
            leg.stepProgress = 0;
            const speedFactor = Math.min(1, c.speed / Math.max(1, c.maxSpeed));
            leg.stepDuration = isSwinging ? 0.08 : Math.max(0.09, 0.17 - speedFactor * 0.06);
            leg.stepStartX = leg.footX;
            leg.stepStartY = leg.footY;
            const leadTime = leg.stepDuration * 0.65;
            const nextW = stepXYByTangent(c.x, c.y, idealRelX + c.vx * leadTime, idealRelY + c.vy * leadTime, 1.0);
            leg.stepTargetX = nextW.x;
            leg.stepTargetY = nextW.y;
            steppingInGroup[leg.gaitGroup]++;
          }
        }

        const kneeDirAngle = c.angle + leg.side * (Math.PI * 0.42) - leg.side * leg.splayAngle * 0.5;
        // Joints résolus en coordonnées locales tangentes (relatives à (0, 0), stockées + c.x/c.y pour Draw)
        const solved = solveLegFABRIK(
          hipRelX,
          hipRelY,
          footRelX,
          footRelY - leg.liftHeight,
          g.segLengths,
          kneeDirAngle
        );
        leg.joints = solved.map((pt) => ({ x: c.x + pt.x, y: c.y + pt.y }));
      }
    }

    function initLegsF(c) {
      const g = c.genome;
      c.legs = [];
      const pairs = g.legPairs;
      const frontLimit = g.plates[0].localX + g.plates[0].r * 0.35;
      const backPlate = g.plates[g.plates.length - 1];
      const backLimit = backPlate.localX - backPlate.r * 0.35;

      for (let p = 0; p < pairs; p++) {
        const t = pairs === 1 ? 0.5 : p / (pairs - 1);
        const anchorLocalX = frontLimit * (1 - t) + backLimit * t;
        let localWidth = g.plates[0].r * 0.78;
        for (const pl of g.plates) {
          if (Math.abs(anchorLocalX - pl.localX) <= pl.r * 1.1) {
            localWidth = pl.r * 0.8;
            break;
          }
        }
        const splayAngle = (0.5 - t) * 0.85;
        const restReach = g.totalLegLength * 0.72;

        for (const side of [-1, 1]) {
          const sideIdx = side === -1 ? 0 : 1;
          const gaitGroup = (p + sideIdx) % 2;
          const anchorLocalY = side * localWidth;
          const restLocalX = anchorLocalX + Math.sin(splayAngle) * restReach;
          const restLocalY = anchorLocalY + side * Math.cos(splayAngle) * restReach;
          const wf = localToWorldMetric(c, restLocalX, restLocalY);
          c.legs.push({
            pairIndex: p,
            side,
            gaitGroup,
            splayAngle,
            anchorLocalX,
            anchorLocalY,
            restLocalX,
            restLocalY,
            footX: wrapX(wf.x),
            footY: wf.y,
            isStepping: false,
            stepProgress: 0,
            stepDuration: 0.16,
            stepStartX: wrapX(wf.x),
            stepStartY: wf.y,
            stepTargetX: wrapX(wf.x),
            stepTargetY: wf.y,
            liftHeight: 0,
            joints: []
          });
        }
      }
      updateLegsIK_F(c, 0.016, false);
    }

    function updateHydroLegs_H(c, dt, emitWaterEffects = true) {
      const g = c.genome;
      const cosBody = Math.cos(c.angle);
      const sinBody = Math.sin(c.angle);
      const powerSplit = 0.45;
      const swingSweepBoost = 1 + (c.swingEnv || 0) * Math.min(1.6, c.swingLegAmp || 0) * 0.42;
      let totalWaterImpulse = 0;

      for (const leg of c.legs) {
        const phase = (c.swimCycle + leg.phaseOffset) % 1.0;
        const nSegs = g.segLengths.length;
        let shoulderSweep = 0;
        const jointCurve = [];

        if (phase < powerSplit) {
          const u = phase / powerSplit;
          leg.isPullingWater = true;
          shoulderSweep = Math.cos(u * Math.PI) * 1.05 * swingSweepBoost;
          const strokeSpeed = Math.sin(u * Math.PI);
          leg.waterForce = strokeSpeed;
          leg.webExpansion = Math.min(1, Math.pow(strokeSpeed, 0.6) * (1 + (c.swingEnv || 0) * 0.35));
          totalWaterImpulse += strokeSpeed;

          for (let s = 1; s < nSegs; s++) {
            const distRatio = s / (nSegs - 1);
            const scoopAngle = -Math.sin(u * Math.PI * 2) * (0.28 + distRatio * 0.22);
            jointCurve.push(leg.side * scoopAngle);
          }

          if (emitWaterEffects && c.isSwimming && u >= 0.35 && !leg.spawnedWaveThisStroke) {
            leg.spawnedWaveThisStroke = true;
            const pts = leg.joints;
            if (pts && pts.length >= 2) {
              const tip = pts[pts.length - 1];
              const tipW = stepXYByTangent(c.x, c.y, tip.x - c.x, tip.y - c.y, 1.0);
              const pushAngle = c.angle + Math.PI + leg.side * 0.22;
              const pushSpeed = 80 + c.speed * 0.35;
              const maxWaves = IS_MOBILE ? 35 : 80;
              if (waterWaves.length >= maxWaves) waterWaves.shift();
              waterWaves.push({
                x: tipW.x,
                y: tipW.y,
                vx: Math.cos(pushAngle) * pushSpeed,
                vy: Math.sin(pushAngle) * pushSpeed,
                angle: pushAngle,
                r: 7 * g.legSpanScale,
                radius: 7 * g.legSpanScale,
                growRate: 26 * g.legSpanScale,
                life: 0.45,
                maxLife: 0.45,
                hue: g.accentHue
              });
            }
          }
        } else {
          const u = (phase - powerSplit) / (1 - powerSplit);
          leg.isPullingWater = false;
          leg.waterForce = 0;
          leg.webExpansion = 0.05;
          leg.spawnedWaveThisStroke = false;
          shoulderSweep = -Math.cos(u * Math.PI) * 1.05;
          const foldIntensity = Math.sin(u * Math.PI);
          for (let s = 1; s < nSegs; s++) {
            const distRatio = s / (nSegs - 1);
            jointCurve.push(leg.side * foldIntensity * (0.65 + distRatio * 0.55));
          }
        }

        // Coordonnées locales déroulées autour de (c.x, c.y)
        const rootX = c.x + leg.anchorLocalX * cosBody - leg.anchorLocalY * sinBody;
        const rootY = c.y + leg.anchorLocalX * sinBody + leg.anchorLocalY * cosBody;
        const pts = [{ x: rootX, y: rootY }];
        let curX = rootX;
        let curY = rootY;
        let currentAngle = c.angle + leg.side * (Math.PI * 0.5) - leg.side * (leg.baseReachAngle + shoulderSweep);
        for (let s = 0; s < nSegs; s++) {
          if (s > 0) currentAngle += jointCurve[s - 1];
          const len = g.segLengths[s];
          curX += Math.cos(currentAngle) * len;
          curY += Math.sin(currentAngle) * len;
          pts.push({ x: curX, y: curY, angle: currentAngle });
        }
        leg.joints = pts;
      }
      return totalWaterImpulse / Math.max(1, c.legs.length);
    }

    function initLegsH(c) {
      const g = c.genome;
      c.legs = [];
      const pairs = g.legPairs;
      const frontLimit = g.plates[0].localX + g.plates[0].r * 0.38;
      const backPlate = g.plates[g.plates.length - 1];
      const backLimit = backPlate.localX - backPlate.r * 0.38;

      for (let p = 0; p < pairs; p++) {
        const t = pairs === 1 ? 0.5 : p / (pairs - 1);
        const anchorLocalX = frontLimit * (1 - t) + backLimit * t;
        let localWidth = g.plates[0].r * 0.78;
        for (const pl of g.plates) {
          if (Math.abs(anchorLocalX - pl.localX) <= pl.r * 1.1) {
            localWidth = pl.r * 0.82;
            break;
          }
        }
        const baseReachAngle = (0.45 - t) * 0.65;
        for (const side of [-1, 1]) {
          let phaseOffset = 0;
          if (g.strokeStyle === 0) phaseOffset = p * 0.12;
          else if (g.strokeStyle === 1) phaseOffset = (pairs - 1 - p) * (0.75 / Math.max(1, pairs));
          else phaseOffset = p * 0.2 + (side === 1 ? 0.5 : 0);

          c.legs.push({
            pairIndex: p,
            side,
            anchorLocalX,
            anchorLocalY: side * localWidth,
            baseReachAngle,
            phaseOffset,
            isPullingWater: false,
            waterForce: 0,
            webExpansion: 0,
            joints: [],
            spawnedWaveThisStroke: false
          });
        }
      }
      updateHydroLegs_H(c, 0, false);
    }

    // --- Cinématique 3D en espace Sky-Local (cohérent avec mvpSky du backend) du Lézard Dinoscopique ---
    function uToSkyPos(u, scfg) {
      return [
        u[0] * scfg.walkRadius,
        u[1] * scfg.walkRadius,
        u[2] * scfg.walkRadius
      ];
    }

    function getLizardScaleK(u, scfg) {
      const pos = uToSkyPos(u, scfg);
      return computeScaleK(true, pos, u, planes, scfg);
    }

    function computeLizardIdealFoot(spineAnchor, ld, effSize, scfg, leadDist) {
      const kSeg = spineAnchor.scaleK * effSize;
      const segFwd = vNorm(vCross(spineAnchor.normal, spineAnchor.right));
      const dFwd = (ld.fwdBias + leadDist) * kSeg;
      const dLat = ld.latBias * kSeg;
      const mv = [
        segFwd[0] * dFwd + spineAnchor.right[0] * dLat,
        segFwd[1] * dFwd + spineAnchor.right[1] * dLat,
        segFwd[2] * dFwd + spineAnchor.right[2] * dLat
      ];
      const res = walkOnSphere(spineAnchor.u, segFwd, mv, scfg.walkRadius);
      return { u: res.u, normal: res.normal };
    }

    function solveLizardLegIK(leg, spineAnchor, effSize, scfg) {
      const ld = leg.def;
      const kSeg = spineAnchor.scaleK * effSize;
      const segFwd = vNorm(vCross(spineAnchor.normal, spineAnchor.right));
      const liftOffset = 0.010 * kSeg;
      const hipPos = uToSkyPos(spineAnchor.u, scfg);
      const shoulderPos = [
        hipPos[0] + segFwd[0] * (ld.rootFwd * kSeg) + spineAnchor.right[0] * (ld.rootLat * kSeg) + spineAnchor.normal[0] * liftOffset,
        hipPos[1] + segFwd[1] * (ld.rootFwd * kSeg) + spineAnchor.right[1] * (ld.rootLat * kSeg) + spineAnchor.normal[1] * liftOffset,
        hipPos[2] + segFwd[2] * (ld.rootFwd * kSeg) + spineAnchor.right[2] * (ld.rootLat * kSeg) + spineAnchor.normal[2] * liftOffset
      ];
      leg.shoulderPos = shoulderPos;

      const L1 = ld.upper * kSeg;
      const L2 = ld.lower * kSeg;
      const maxReach = (L1 + L2) * 0.94;
      const minReach = Math.max(Math.abs(L1 - L2) + 0.002 * kSeg, (L1 + L2) * 0.04);

      let dispPos = vAddScaled(uToSkyPos(leg.dispU, scfg), leg.dispNormal, leg.lift * kSeg);
      let toFoot = vSub(dispPos, shoulderPos);
      let dist = Math.hypot(toFoot[0], toFoot[1], toFoot[2]);
      if (dist < 1e-5) {
        const fbDir = vNorm([spineAnchor.right[0] * ld.side, spineAnchor.right[1] * ld.side, spineAnchor.right[2] * ld.side]);
        dispPos = vAddScaled(shoulderPos, fbDir, minReach);
        toFoot = vSub(dispPos, shoulderPos);
        dist = minReach;
      } else if (dist > maxReach) {
        const inv = maxReach / dist;
        dispPos = [
          shoulderPos[0] + toFoot[0] * inv,
          shoulderPos[1] + toFoot[1] * inv,
          shoulderPos[2] + toFoot[2] * inv
        ];
        toFoot = vSub(dispPos, shoulderPos);
        dist = maxReach;
      }

      const dirToFoot = [toFoot[0] / dist, toFoot[1] / dist, toFoot[2] / dist];
      const footRenderPos = vAddScaled(dispPos, leg.dispNormal, 0.003 * kSeg);
      leg.footRenderPos = footRenderPos;
      leg.dispPos = dispPos;

      const toRender = vSub(footRenderPos, shoulderPos);
      const rDist = Math.max(1e-5, Math.hypot(toRender[0], toRender[1], toRender[2]));
      const dirIK = rDist > maxReach ? dirToFoot : [toRender[0] / rDist, toRender[1] / rDist, toRender[2] / rDist];
      const dIK = clamp(rDist, minReach, maxReach);
      if (rDist > maxReach) {
        leg.footRenderPos = vAddScaled(shoulderPos, dirIK, maxReach);
      }

      const legNorm = vNorm([
        spineAnchor.normal[0] + leg.dispNormal[0],
        spineAnchor.normal[1] + leg.dispNormal[1],
        spineAnchor.normal[2] + leg.dispNormal[2]
      ]);

      let bendTang = vCross(legNorm, dirIK);
      if (Math.hypot(bendTang[0], bendTang[1], bendTang[2]) < 1e-4) {
        bendTang = projectToPlane(spineAnchor.right, dirIK);
      }
      bendTang = vNorm(bendTang);

      const prefDir = [
        segFwd[0] * ld.bendFwd + spineAnchor.right[0] * (0.28 * ld.side),
        segFwd[1] * ld.bendFwd + spineAnchor.right[1] * (0.28 * ld.side),
        segFwd[2] * ld.bendFwd + spineAnchor.right[2] * (0.28 * ld.side)
      ];
      if (vDot(bendTang, prefDir) < 0.0) {
        bendTang = [-bendTang[0], -bendTang[1], -bendTang[2]];
      }

      const liftOrthoRaw = projectToPlane(legNorm, dirIK);
      const liftOrthoLen = Math.hypot(liftOrthoRaw[0], liftOrthoRaw[1], liftOrthoRaw[2]);
      const bendDir = liftOrthoLen > 1e-4
        ? vNorm([
            bendTang[0] + (liftOrthoRaw[0] / liftOrthoLen) * 0.16,
            bendTang[1] + (liftOrthoRaw[1] / liftOrthoLen) * 0.16,
            bendTang[2] + (liftOrthoRaw[2] / liftOrthoLen) * 0.16
          ])
        : bendTang;

      const cosLaw = clamp((L1 * L1 + dIK * dIK - L2 * L2) / (2.0 * L1 * dIK), -1.0, 1.0);
      const d1 = L1 * cosLaw;
      const h = Math.sqrt(Math.max(0.0, L1 * L1 - d1 * d1));
      leg.kneePos = [
        shoulderPos[0] + dirIK[0] * d1 + bendDir[0] * h,
        shoulderPos[1] + dirIK[1] * d1 + bendDir[1] * h,
        shoulderPos[2] + dirIK[2] * d1 + bendDir[2] * h
      ];
    }

    function updateLizardSpineFromTrail(lz, effSize, phase, undulAmp, scfg) {
      let targetS = lz.distAccum;
      let ti = lz.trail.length - 1;
      for (let i = 0; i < LIZARD_SPINE_COUNT; i++) {
        while (ti > 0 && lz.trail[ti - 1].s > targetS) {
          ti--;
        }
        const a = lz.trail[Math.max(0, ti - 1)];
        const b = lz.trail[ti];
        let uPt = b.u;
        let normal = b.normal;
        let right = b.right;
        if (a && b && Math.abs(b.s - a.s) > 1e-6) {
          const alpha = clamp((targetS - a.s) / (b.s - a.s), 0.0, 1.0);
          uPt = vNorm([
            a.u[0] + (b.u[0] - a.u[0]) * alpha,
            a.u[1] + (b.u[1] - a.u[1]) * alpha,
            a.u[2] + (b.u[2] - a.u[2]) * alpha
          ]);
          normal = [-uPt[0], -uPt[1], -uPt[2]];
          right = vNorm(projectToPlane([
            a.right[0] + (b.right[0] - a.right[0]) * alpha,
            a.right[1] + (b.right[1] - a.right[1]) * alpha,
            a.right[2] + (b.right[2] - a.right[2]) * alpha
          ], normal));
        }
        const kSeg = getLizardScaleK(uPt, scfg);
        const effScale = effSize * kSeg;
        const swayFactor = 0.010 + (i / LIZARD_SPINE_COUNT) * 0.028;
        const sway = Math.sin(phase - i * 0.58) * swayFactor * effScale * undulAmp;
        const swayRes = walkOnSphere(uPt, vNorm(vCross(normal, right)), [right[0] * sway, right[1] * sway, right[2] * sway], scfg.walkRadius);
        lz.spine[i].u = swayRes.u;
        lz.spine[i].pos = uToSkyPos(swayRes.u, scfg);
        lz.spine[i].normal = swayRes.normal;
        lz.spine[i].right = vNorm(projectToPlane(right, swayRes.normal));
        lz.spine[i].scaleK = kSeg;

        if (i < LIZARD_SPINE_COUNT - 1) {
          targetS -= LIZARD_SPINE_SEG_LENS[i] * effScale;
        }
      }
    }

    function rebuildLizardTrail(c, lz, scfg) {
      const fr = xyToSphereFrame(c.x, c.y, scfg);
      const uCenter = [-fr.normal[0], -fr.normal[1], -fr.normal[2]];
      const ca = Math.cos(c.angle);
      const sa = Math.sin(c.angle);
      const fwdCenter = vNorm([
        fr.east[0] * ca + fr.south[0] * sa,
        fr.east[1] * ca + fr.south[1] * sa,
        fr.east[2] * ca + fr.south[2] * sa
      ]);
      const effSize = LIZARD_BASE_SCALE * lz.traits.sizeMult * params.size;
      const effScaleHead = effSize * fr.scaleK;
      const headLead = 0.14 * effScaleHead;
      const headRes = walkOnSphere(uCenter, fwdCenter, [fwdCenter[0] * headLead, fwdCenter[1] * headLead, fwdCenter[2] * headLead], scfg.walkRadius);

      lz.trail.length = 0;
      const totalSpineLen = LIZARD_SPINE_SEG_LENS.reduce((acc, v) => acc + v, 0) * effScaleHead;
      const trailStep = Math.max(0.004, totalSpineLen / 60);
      for (let t = 60; t >= 0; t--) {
        const backOffset = t * trailStep;
        const res = walkOnSphere(headRes.u, headRes.forward, [-headRes.forward[0] * backOffset, -headRes.forward[1] * backOffset, -headRes.forward[2] * backOffset], scfg.walkRadius);
        const right = vNorm(vCross(res.forward, res.normal));
        lz.trail.push({ u: res.u, normal: res.normal, right, s: -backOffset });
      }
      lz.distAccum = 0.0;
      lz.lastHeadU = headRes.u.slice();
      updateLizardSpineFromTrail(lz, effSize, lz.phase, 0.0, scfg);
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const anchor = lz.spine[leg.def.spineIdx];
        const ideal = computeLizardIdealFoot(anchor, leg.def, effSize, scfg, 0.0);
        leg.footU = ideal.u.slice();
        leg.footNormal = ideal.normal.slice();
        leg.dispU = ideal.u.slice();
        leg.dispNormal = ideal.normal.slice();
        leg.lift = 0.0;
        leg.stepping = false;
        leg.stepT = 0.0;
        solveLizardLegIK(leg, anchor, effSize, scfg);
      }
    }

    function ensureLizardState(c, forceRebuild = false) {
      const scfg = getSkyConfig();
      if (!c.lizard || forceRebuild || c.lizard.traitsSeed !== c.seed || c.lizard.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildLizardTraits(c.seed, Boolean(c.isLocalEuBot));
        const spine = new Array(LIZARD_SPINE_COUNT);
        for (let i = 0; i < LIZARD_SPINE_COUNT; i++) {
          spine[i] = { u: [0, 0, -1], pos: [0, 0, 0], normal: [0, 0, 1], right: [1, 0, 0], scaleK: 1.0 };
        }
        const legs = LIZARD_LEGS_DEF.map((ld) => ({
          def: ld,
          footU: [0, 0, -1],
          footNormal: [0, 0, 1],
          startU: [0, 0, -1],
          startNormal: [0, 0, 1],
          targetU: [0, 0, -1],
          targetNormal: [0, 0, 1],
          dispU: [0, 0, -1],
          dispNormal: [0, 0, 1],
          lift: 0.0,
          stepping: false,
          stepT: 0.0,
          shoulderPos: [0, 0, 0],
          kneePos: [0, 0, 0],
          footRenderPos: [0, 0, 0],
          dispPos: [0, 0, 0]
        }));
        c.lizard = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          traits,
          phase: c.swimPhase || 0.0,
          moveBlend: 0.0,
          distAccum: 0.0,
          lastHeadU: null,
          trail: [],
          spine,
          legs
        };
        rebuildLizardTrail(c, c.lizard, scfg);
      }
      return c.lizard;
    }

    function updatePhysicsLizard(c, dt) {
      const mDelta = metricDelta(c.x, c.y, c.targetX, c.targetY);
      const dx = mDelta.dx;
      const dy = mDelta.dy;
      const dist = Math.hypot(dx, dy);
      const scfg = getSkyConfig();
      const lz = ensureLizardState(c, false);
      const tr = lz.traits;
      const maxSpd = c.maxSpeed * params.speed * tr.speedMult;
      const isSwinging = Boolean(c.swing);
      const frPre = xyToSphereFrame(c.x, c.y, scfg);
      const effSize = LIZARD_BASE_SCALE * tr.sizeMult * params.size;
      const effScaleHead = effSize * frPre.scaleK;
      const bodyRadM = Math.max(0.01, (scfg.walkRadius * Math.PI * 2.0) / WORLD_W);

      if (isSwinging) {
        c.isMoving = false;
        c.speed *= Math.pow(0.03, dt);
      } else if (dist > 8) {
        c.isMoving = true;
        const desiredAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(desiredAngle - c.angle);
        const targetSpeed = Math.min(maxSpd, dist * 2.3);
        c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 8.5);
        // Limitation douce par le rayon de braquage minimal Dinoscopique (turnRadius = 1.0)
        const minTurnRadius = 0.48 * effScaleHead;
        const linSpdM = Math.max(0.18 * frPre.scaleK, c.speed * bodyRadM);
        const maxTurnRate = Math.min(3.8, linSpdM / Math.max(0.04, minTurnRadius));
        const dAng = clamp(diff, -maxTurnRate * dt, maxTurnRate * dt);
        c.angle = normalizeAngle(c.angle + dAng);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
      } else {
        c.isMoving = false;
        c.speed *= Math.pow(0.03, dt);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
      }

      const fr = xyToSphereFrame(c.x, c.y, scfg);
      const uCenter = [-fr.normal[0], -fr.normal[1], -fr.normal[2]];
      const ca = Math.cos(c.angle);
      const sa = Math.sin(c.angle);
      const fwdCenter = vNorm([
        fr.east[0] * ca + fr.south[0] * sa,
        fr.east[1] * ca + fr.south[1] * sa,
        fr.east[2] * ca + fr.south[2] * sa
      ]);
      const headLead = 0.14 * effSize * fr.scaleK;
      const headRes = walkOnSphere(uCenter, fwdCenter, [fwdCenter[0] * headLead, fwdCenter[1] * headLead, fwdCenter[2] * headLead], scfg.walkRadius);

      const dotH = lz.lastHeadU ? clamp(vDot(lz.lastHeadU, headRes.u), -1.0, 1.0) : 0.0;
      const arcStep = lz.lastHeadU ? Math.acos(dotH) * scfg.walkRadius : 99.0;
      if (arcStep > 0.75 * scfg.walkRadius) {
        rebuildLizardTrail(c, lz, scfg);
        return;
      }

      // Enregistrer l'avancement dans le sillage 3D si déplacement effectif
      const fwdMove = vDot(vSub(headRes.u, lz.lastHeadU), headRes.forward) * scfg.walkRadius;
      const effArc = fwdMove >= -0.005 ? arcStep : 0.0;
      if (effArc > 1e-4) {
        lz.distAccum += effArc;
        lz.lastHeadU = headRes.u.slice();
        const right = vNorm(vCross(headRes.forward, headRes.normal));
        const lastT = lz.trail[lz.trail.length - 1];
        const minSpacing = Math.max(0.005, 0.010 * effSize * fr.scaleK);
        if (!lastT || (lz.distAccum - lastT.s) >= minSpacing) {
          lz.trail.push({ u: headRes.u.slice(), normal: headRes.normal.slice(), right, s: lz.distAccum });
          if (lz.trail.length > 180) lz.trail.shift();
        }
      }

      const spdNorm = clamp(c.speed / Math.max(1.0, maxSpd), 0.0, 1.4);
      const targetBlend = (c.isMoving || isSwinging) ? 1.0 : 0.0;
      lz.moveBlend = (typeof lz.moveBlend === "number" ? lz.moveBlend : 0.0) +
        (targetBlend - (typeof lz.moveBlend === "number" ? lz.moveBlend : 0.0)) * (1.0 - Math.exp(-dt * (targetBlend > 0.5 ? 8.0 : 6.0)));
      const swingBoost = isSwinging ? (0.45 + 1.15 * (c.swingEnv || 0) * Math.min(1.6, c.swingLegAmp || 1)) : 0.0;
      const phaseRate = (spdNorm * 8.2 + swingBoost * 10.5) * (0.7 + tr.undulation * 0.3) * Math.max(0.05, lz.moveBlend);
      lz.phase += dt * phaseRate;
      const undulAmp = tr.undulation * Math.max(lz.moveBlend * (0.25 + 0.75 * spdNorm), swingBoost * 1.45);
      updateLizardSpineFromTrail(lz, effSize, lz.phase, undulAmp, scfg);

      // 4 pattes ancrées sur la sphère (trot diagonal par paires, IK 2 os Al-Kashi)
      const stepDur = isSwinging ? 0.08 : clamp(0.14 / Math.max(0.35, params.speed * (0.55 + spdNorm * 0.85)), 0.06, 0.24);
      let pair0Busy = false;
      let pair1Busy = false;
      for (let i = 0; i < lz.legs.length; i++) {
        if (lz.legs[i].stepping) {
          if (lz.legs[i].def.pair === 0) pair0Busy = true;
          else pair1Busy = true;
        }
      }
      const leadFactor = 0.040 * tr.stepScale * (c.isMoving ? spdNorm : 0.0);
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const anchor = lz.spine[leg.def.spineIdx];
        const kSeg = anchor.scaleK * effSize;
        const reachThresh = 0.048 * kSeg * tr.stepScale;
        const stepHeight = (isSwinging ? 0.036 : 0.024) * kSeg * tr.stepScale;
        const maxReach = (leg.def.upper + leg.def.lower) * kSeg * 0.94;
        const ideal = computeLizardIdealFoot(anchor, leg.def, effSize, scfg, leadFactor);

        if (leg.stepping) {
          if (leg.stepT < 0.6) {
            leg.targetU = ideal.u.slice();
            leg.targetNormal = ideal.normal.slice();
          }
          leg.stepT += dt / stepDur;
          if (leg.stepT >= 1.0) {
            leg.stepping = false;
            leg.stepT = 1.0;
            leg.footU = leg.targetU.slice();
            leg.footNormal = leg.targetNormal.slice();
            leg.dispU = leg.footU.slice();
            leg.dispNormal = leg.footNormal.slice();
            leg.lift = 0.0;
            if (c.isPlayer || Math.random() < 0.35) {
              const maxFp = IS_MOBILE ? 100 : 220;
              if (footprints.length >= maxFp) footprints.shift();
              const fpXY = skyLocalDirToXY(leg.footU);
              footprints.push({
                x: fpXY.x,
                y: clampY(fpXY.y),
                r: 2.4,
                alpha: 0.42,
                hue: tr.hue,
                life: 1.4,
                maxLife: 1.4
              });
            }
          } else {
            const s = leg.stepT * leg.stepT * (3.0 - 2.0 * leg.stepT);
            leg.dispU = vNorm([
              leg.startU[0] + (leg.targetU[0] - leg.startU[0]) * s,
              leg.startU[1] + (leg.targetU[1] - leg.startU[1]) * s,
              leg.startU[2] + (leg.targetU[2] - leg.startU[2]) * s
            ]);
            leg.dispNormal = [-leg.dispU[0], -leg.dispU[1], -leg.dispU[2]];
            leg.lift = Math.sin(leg.stepT * Math.PI) * (stepHeight / Math.max(1e-4, kSeg));
          }
        } else {
          const arcErr = Math.acos(clamp(vDot(ideal.u, leg.footU), -1.0, 1.0)) * scfg.walkRadius;
          const oppBusy = leg.def.pair === 0 ? pair1Busy : pair0Busy;
          if (arcErr > maxReach * 1.65) {
            leg.footU = ideal.u.slice();
            leg.footNormal = ideal.normal.slice();
          } else if (arcErr > reachThresh * 1.75 || (arcErr > reachThresh && !oppBusy)) {
            leg.stepping = true;
            leg.stepT = 0.0;
            leg.startU = leg.footU.slice();
            leg.startNormal = leg.footNormal.slice();
            leg.targetU = ideal.u.slice();
            leg.targetNormal = ideal.normal.slice();
            if (leg.def.pair === 0) pair0Busy = true;
            else pair1Busy = true;
          }
          leg.dispU = leg.footU.slice();
          leg.dispNormal = leg.footNormal.slice();
          leg.lift = 0.0;
        }
        solveLizardLegIK(leg, anchor, effSize, scfg);
      }
    }

    function initCreatureStructure(c) {
      const g = c.genome;
      c.type = g.type;
      c.joints = [];
      c.legs = [];
      if (g.type === "C") {
        for (let i = 0; i < g.numSegments; i++) {
          c.joints.push({
            x: wrapX(c.x - Math.cos(c.angle) * (i * 18)),
            y: clampY(c.y - Math.sin(c.angle) * (i * 18)),
            angle: c.angle
          });
        }
      } else if (g.type === "F") {
        initLegsF(c);
      } else if (g.type === "H") {
        initLegsH(c);
      }
      if (params.skinMode === "lizard") {
        ensureLizardState(c, true);
      }
    }

    function createCreature(id, x, y, forcedType = null, isPlayer = false, customName = null, customSeed = null, customGenome = null) {
      const seed = (typeof customSeed === "number" && !Number.isNaN(customSeed))
        ? customSeed
        : Math.floor(Math.random() * 0xffffff);
      const rng = mulberry32(seed);
      const genome = customGenome || createRandomGenomeByType(forcedType, rng);
      const t = genome.type;
      const pool = NAMES_BY_TYPE[t] || NAMES_BY_TYPE.C;
      const name = customName || (pool[Math.floor(rng() * pool.length)] + "_" + Math.floor(10 + rng() * 89));
      const angle = rng() * Math.PI * 2;
      const c = {
        id,
        type: t,
        name,
        seed,
        genome,
        emoji: genome.code,
        x: wrapX(x),
        y: clampY(y),
        vx: 0,
        vy: 0,
        targetX: wrapX(x),
        targetY: clampY(y),
        angle,
        angularVel: 0,
        speed: 0,
        maxSpeed: isPlayer ? (Number(params.budget.playerSpeed) || 245) : (155 + Math.random() * 75),
        swimPhase: rng() * Math.PI * 2,
        pulsePhase: rng() * Math.PI * 2,
        swimCycle: rng(),
        gaitPhase: rng() * Math.PI * 2,
        headJointAngle: 0,
        rearJointAngle: 0,
        bodyCompress: 0,
        strideRippleCooldown: 0,
        joints: [],
        legs: [],
        isMoving: false,
        isSwimming: false,
        isPlayer,
        monochrome: false,
        online: true,
        actionCount: 0,
        swing: null,
        swingEnv: 0,
        swingLegAmp: 0,
        lastSwingTs: 0,
        appearAnim: null,
        speechBubble: null,
        nextWanderAt: nowPerf() + 800 + Math.random() * 2400
      };
      initCreatureStructure(c);
      return c;
    }

    // --- Danse Swing (3 modes chorégraphiques) ---
    function startCreatureSwing(c, customSeed = null) {
      if (!c) return null;
      const seed = (typeof customSeed === "number" && !Number.isNaN(customSeed))
        ? (Math.floor(Math.abs(customSeed)) >>> 0)
        : ((Math.floor(Math.random() * 0x7fffffff) + 1) >>> 0);
      const rng = mulberry32(seed);
      const duration = 0.78 + rng() * 0.54;
      const dir = rng() < 0.5 ? 1 : -1;
      const amplitude = 0.65 + rng() * 0.80;
      const modeRoll = rng();

      let turns = 1;
      let orbitRadius = 0;
      let legAmp = 1.0;
      let wiggleAmp = 0.1;

      if (modeRoll < 0.42) {
        turns = 1;
        orbitRadius = rng() * 6 * amplitude;
        legAmp = (0.75 + rng() * 0.65) * amplitude;
        wiggleAmp = 0.08 * amplitude;
      } else if (modeRoll < 0.78) {
        turns = 1;
        orbitRadius = (11 + rng() * 17) * amplitude;
        legAmp = (0.65 + rng() * 0.70) * amplitude;
        wiggleAmp = 0.12 * amplitude;
      } else {
        turns = rng() < 0.45 ? 1 : 0;
        orbitRadius = rng() < 0.5 ? 0 : (5 + rng() * 10) * amplitude;
        legAmp = (1.15 + rng() * 0.65) * amplitude;
        wiggleAmp = (0.30 + rng() * 0.25) * amplitude;
      }

      const baseAngle = c.swing ? c.swing.baseAngle : c.angle;
      const anchorX = c.swing ? c.swing.anchorX : c.x;
      const anchorY = c.swing ? c.swing.anchorY : c.y;

      c.swing = {
        seed,
        duration,
        elapsed: 0,
        dir,
        amplitude,
        turns,
        totalAngle: dir * Math.PI * 2 * turns,
        orbitRadius,
        orbitStartAngle: baseAngle + dir * Math.PI * 0.5,
        anchorX,
        anchorY,
        baseAngle,
        legAmp,
        wiggleAmp,
        legPhase: rng() * Math.PI * 2
      };
      c.swingEnv = 0;
      c.swingLegAmp = legAmp;
      ripples.push({ x: c.x, y: c.y, radius: 10, alpha: 0.72 });
      return seed;
    }

    function updateCreatureSwing(c, dt) {
      const s = c && c.swing;
      if (!s) {
        if (c) {
          c.swingEnv = 0;
          c.swingLegAmp = 0;
        }
        return false;
      }
      s.elapsed += dt;
      const t = Math.min(1, s.elapsed / s.duration);
      const smoothT = t * t * (3 - 2 * t);
      const env = Math.sin(t * Math.PI);

      c.swingEnv = env;
      c.swingLegAmp = s.legAmp;
      s.legPhase += dt * (11 + 8 * s.legAmp);

      const wiggle = Math.sin(t * Math.PI * 6) * s.wiggleAmp * env;
      c.angle = normalizeAngle(s.baseAngle + s.totalAngle * smoothT + wiggle);

      if (s.orbitRadius > 0.5) {
        const orbitAng = s.orbitStartAngle + s.dir * Math.PI * 2 * smoothT;
        const prevX = c.x;
        const prevY = c.y;
        const offX = (Math.cos(orbitAng) - Math.cos(s.orbitStartAngle)) * s.orbitRadius;
        const offY = (Math.sin(orbitAng) - Math.sin(s.orbitStartAngle)) * s.orbitRadius;
        const nxt = stepXYByTangent(s.anchorX, s.anchorY, offX, offY, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
        const dv = metricDelta(prevX, prevY, c.x, c.y);
        c.vx = dt > 0.0001 ? dv.dx / dt : 0;
        c.vy = dt > 0.0001 ? dv.dy / dt : 0;
      } else {
        c.vx = 0;
        c.vy = 0;
      }

      if (t >= 1) {
        c.swing = null;
        c.swingEnv = 0;
        c.swingLegAmp = 0;
        c.vx = 0;
        c.vy = 0;
        return false;
      }
      return true;
    }

    // --- Physique des 4 familles ---
    function updatePhysicsC(c, dt) {
      const md = metricDelta(c.x, c.y, c.targetX, c.targetY);
      const dx = md.dx;
      const dy = md.dy;
      const dist = Math.hypot(dx, dy);
      const g = c.genome;
      const isSwinging = Boolean(c.swing);
      const maxSpd = c.maxSpeed * params.speed;

      if (isSwinging) {
        c.isMoving = false;
        c.speed *= Math.pow(0.04, dt);
        const swingBoost = 0.4 + (c.swingEnv || 0) * Math.min(1.8, c.swingLegAmp || 1);
        c.swimPhase += dt * (g.swimFreq * 2.15) * swingBoost;
      } else if (dist > 8) {
        c.isMoving = true;
        const desiredAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(desiredAngle - c.angle);
        c.angle = normalizeAngle(c.angle + diff * Math.min(1, dt * 6.8));
        c.pulsePhase += dt * g.swimFreq;
        const stridePulse = 0.8 + 0.28 * Math.sin(c.pulsePhase * 2);
        const targetSpeed = Math.min(maxSpd, dist * 2.3) * stridePulse;
        c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 8.5);

        const waddle = Math.cos(c.swimPhase) * 0.12 * (c.speed / Math.max(1, maxSpd));
        const moveAngle = c.angle + waddle;
        const nxt = stepXYByTangent(c.x, c.y, Math.cos(moveAngle) * c.speed * dt, Math.sin(moveAngle) * c.speed * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
        c.swimPhase += dt * (g.swimFreq * 1.65) * (0.4 + 0.85 * (c.speed / Math.max(1, maxSpd)));

        if (Math.random() < 0.24 && c.joints.length > 0) {
          const maxBubbles = IS_MOBILE ? 75 : 160;
          if (bubbles.length >= maxBubbles) bubbles.shift();
          const tailJoint = c.joints[c.joints.length - 1];
          bubbles.push({
            x: wrapX(tailJoint.x + (Math.random() - 0.5) * 10),
            y: clampY(tailJoint.y + (Math.random() - 0.5) * 10),
            vx: -Math.cos(c.angle) * 15 + (Math.random() - 0.5) * 10,
            vy: -Math.sin(c.angle) * 15 + (Math.random() - 0.5) * 10,
            r: 1.5 + Math.random() * 2.3,
            alpha: 0.85,
            life: 0.45,
            maxLife: 0.45,
            hue: g.hue
          });
        }
      } else {
        c.isMoving = false;
        c.speed *= Math.pow(0.05, dt);
        const nxt = stepXYByTangent(c.x, c.y, Math.cos(c.angle) * c.speed * dt, Math.sin(c.angle) * c.speed * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
        c.swimPhase += dt * 2.2;
      }

      const joints = c.joints;
      if (joints.length > 0) {
        joints[0].x = c.x;
        joints[0].y = c.y;
        joints[0].angle = c.angle + Math.sin(c.swimPhase) * (isSwinging ? 0.16 : 0.08);
        const moveRatio = Math.min(1, c.speed / Math.max(1, maxSpd * 0.6));
        const swingWaveBoost = isSwinging ? (0.45 + 0.95 * (c.swingEnv || 0) * Math.min(1.5, c.swingLegAmp || 1)) : 0;
        const amp = g.waveAmp * Math.max(0.2 + 0.8 * moveRatio, swingWaveBoost);

        for (let i = 1; i < joints.length; i++) {
          const prev = joints[i - 1];
          const curr = joints[i];
          const spacing = g.segments[i - 1].spacing;
          const jDelta = metricDelta(curr.x, curr.y, prev.x, prev.y);
          let segAngle = Math.atan2(jDelta.dy, jDelta.dx);
          const waveOffset = Math.sin(c.swimPhase - i * 0.9) * amp;
          const targetAngle = normalizeAngle(prev.angle + waveOffset);
          segAngle = normalizeAngle(segAngle + normalizeAngle(targetAngle - segAngle) * 0.5);
          curr.angle = segAngle;
          const posC = stepXYByTangent(prev.x, prev.y, -Math.cos(segAngle) * spacing, -Math.sin(segAngle) * spacing, 1.0);
          curr.x = posC.x;
          curr.y = posC.y;
        }
      }
    }

    function updatePhysicsF(c, dt) {
      const md = metricDelta(c.x, c.y, c.targetX, c.targetY);
      const dx = md.dx;
      const dy = md.dy;
      const dist = Math.hypot(dx, dy);
      const maxSpd = c.maxSpeed * params.speed;

      if (c.swing) {
        c.isMoving = false;
        c.speed *= Math.pow(0.02, dt);
      } else if (dist > 6) {
        c.isMoving = true;
        const desiredAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(desiredAngle - c.angle);
        c.angle = normalizeAngle(c.angle + diff * Math.min(1, dt * 6.5));
        const targetSpeed = Math.min(maxSpd, dist * 2.4);
        c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 9);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
      } else {
        c.isMoving = false;
        c.speed *= Math.pow(0.02, dt);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
      }
      updateLegsIK_F(c, dt, true);
    }

    function evaluateSimsOscillator(phase, dutyCycle = 0.35) {
      const norm = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const tau = norm / (Math.PI * 2);
      if (tau < dutyCycle) {
        const p = tau / dutyCycle;
        return { swing: Math.cos(p * Math.PI), extension: 1.0, thrust: Math.sin(p * Math.PI) };
      }
      const r = (tau - dutyCycle) / (1 - dutyCycle);
      const fold = Math.sin(r * Math.PI);
      return { swing: -Math.cos(r * Math.PI), extension: 1.0 - fold * 0.55, thrust: -0.08 * fold };
    }

    function computeLimbKinematicsG(creature, pairIndex, side) {
      const g = creature.genome;
      const gait = g.gaitMode || 0;
      const phase = creature.gaitPhase;
      const swingBoost = 1 + (creature.swingEnv || 0) * Math.min(1.6, creature.swingLegAmp || 0) * 0.52;
      let res;
      if (gait === 0) {
        const osc = evaluateSimsOscillator(phase - pairIndex * 0.35, 0.32);
        res = { swingAngle: osc.swing * 0.72, extension: osc.extension, thrust: Math.max(0, osc.thrust) };
      } else if (gait === 1) {
        const isRearHalf = pairIndex >= Math.ceil((g.legPairs || 2) / 2);
        const osc = evaluateSimsOscillator(phase + (isRearHalf ? Math.PI : 0), 0.38);
        res = { swingAngle: osc.swing * 0.68, extension: osc.extension, thrust: Math.max(0, osc.thrust) };
      } else if (gait === 2) {
        const osc = evaluateSimsOscillator(phase + (side === 1 ? 0 : Math.PI) - pairIndex * 0.45, 0.36);
        res = { swingAngle: osc.swing * 0.78, extension: osc.extension, thrust: Math.max(0, osc.thrust) };
      } else if (gait === 3) {
        const osc = evaluateSimsOscillator(phase - pairIndex * 0.2, 0.24);
        res = { swingAngle: osc.swing * 0.95 - 0.25, extension: 0.75 + 0.25 * osc.extension, thrust: Math.pow(Math.max(0, osc.thrust), 1.4) * 1.35 };
      } else if (gait === 4) {
        const spiralOffset = pairIndex * 1.1 + (side === 1 ? 0 : 2.1);
        res = {
          swingAngle: Math.sin(phase - spiralOffset) * 0.85,
          extension: 0.65 + 0.35 * Math.max(0, Math.sin(phase - spiralOffset + 0.8)),
          thrust: Math.max(0, Math.sin(phase - spiralOffset))
        };
      } else {
        const wave = Math.sin(phase - pairIndex * 0.9 + (side === 1 ? 0 : Math.PI));
        res = { swingAngle: wave * 0.52, extension: 0.85, thrust: Math.abs(Math.cos(phase - pairIndex * 0.9)) * 0.7 };
      }
      if (swingBoost > 1.001) res.swingAngle *= swingBoost;
      return res;
    }

    function updatePhysicsG(creature, dt) {
      const g = creature.genome;
      const gait = g.gaitMode || 0;
      const scale = g.bodyScale || 1.0;
      const md = metricDelta(creature.x, creature.y, creature.targetX, creature.targetY);
      const dx = md.dx;
      const dy = md.dy;
      const dist = Math.hypot(dx, dy);
      const maxSpd = creature.maxSpeed * params.speed;

      const isSwinging = Boolean(creature.swing);
      const wantsToMove = !isSwinging && dist > 10;
      creature.isMoving = wantsToMove;

      const tempo = g.gaitTempo || 1.0;
      const baseFreq = gait === 3 ? 5.2 : (gait === 0 ? 5.8 : 7.2);
      if (isSwinging) {
        const swingRate = 9.5 + 8.5 * Math.min(1.6, creature.swingLegAmp || 1);
        creature.gaitPhase += swingRate * (0.45 + (creature.swingEnv || 0)) * dt;
        const danceAmp = 0.26 + 0.34 * (creature.swingEnv || 0) * Math.min(1.5, creature.swingLegAmp || 1);
        creature.headJointAngle = Math.sin(creature.gaitPhase * 1.1) * danceAmp;
        creature.rearJointAngle = -Math.sin(creature.gaitPhase * 1.1 - 0.8) * danceAmp * 1.25;
        creature.bodyCompress = Math.sin(creature.gaitPhase * 2) * 0.14 * (creature.swingEnv || 0);
        creature.speed *= Math.pow(0.05, dt);
        return;
      }
      creature.gaitPhase += (wantsToMove ? baseFreq * tempo : 1.3 * tempo) * dt;

      let leftThrustSum = 0;
      let rightThrustSum = 0;
      const pairs = g.legPairs || 2;
      for (let i = 0; i < pairs; i++) {
        leftThrustSum += computeLimbKinematicsG(creature, i, -1).thrust;
        rightThrustSum += computeLimbKinematicsG(creature, i, 1).thrust;
      }
      leftThrustSum /= pairs;
      rightThrustSum /= pairs;

      let bodyHingeThrust = 0;
      if (gait === 1) {
        creature.headJointAngle = Math.sin(creature.gaitPhase) * (wantsToMove ? 0.32 : 0.06);
        creature.rearJointAngle = -Math.sin(creature.gaitPhase - 0.8) * (wantsToMove ? 0.48 : 0.08);
        creature.bodyCompress = Math.sin(creature.gaitPhase) * (wantsToMove ? 0.14 : 0.02);
        bodyHingeThrust = Math.max(0, Math.cos(creature.gaitPhase - 0.5)) * 0.45;
      } else if (gait === 5) {
        const amp = wantsToMove ? 0.58 : 0.12;
        creature.headJointAngle = Math.sin(creature.gaitPhase + 0.9) * amp;
        creature.rearJointAngle = Math.sin(creature.gaitPhase - 1.1) * (amp * 1.15);
        creature.bodyCompress = 0;
        bodyHingeThrust = Math.abs(Math.cos(creature.gaitPhase)) * 0.65;
      } else if (gait === 3) {
        const clapWave = Math.sin(creature.gaitPhase);
        creature.headJointAngle = 0;
        creature.rearJointAngle = clapWave * 0.18;
        creature.bodyCompress = -Math.max(0, clapWave) * (wantsToMove ? 0.16 : 0.02);
        bodyHingeThrust = Math.max(0, clapWave) * 0.55;
      } else {
        creature.headJointAngle = (rightThrustSum - leftThrustSum) * 0.25;
        creature.rearJointAngle = (leftThrustSum - rightThrustSum) * 0.38;
        creature.bodyCompress = (leftThrustSum + rightThrustSum) * 0.05;
      }

      if (wantsToMove) {
        const desiredAngle = Math.atan2(dy, dx);
        const angleDiff = normalizeAngle(desiredAngle - creature.angle);
        const asymmetryTorque = (leftThrustSum - rightThrustSum) * (gait === 2 ? 4.2 : (gait === 4 ? 5.0 : 2.1));
        const sWaveYaw = gait === 5 ? Math.cos(creature.gaitPhase) * 2.8 : 0;
        creature.angularVel = angleDiff * 5.2 + asymmetryTorque + sWaveYaw;
        creature.angle = normalizeAngle(creature.angle + creature.angularVel * dt);

        const combinedThrust = (leftThrustSum + rightThrustSum) * 0.55 + bodyHingeThrust;
        const gaitMultiplier = gait === 3 ? 1.85 : (gait === 0 ? 1.55 : 1.28);
        const approach = Math.min(1, dist / 65);
        const instForce = maxSpd * (0.18 + combinedThrust * gaitMultiplier) * approach;
        const waterDrag = (gait === 0 || gait === 3) ? 4.2 : 6.5;
        creature.speed += (instForce - creature.speed) * Math.min(1, waterDrag * dt);
        const nxt = stepXYByTangent(creature.x, creature.y, Math.cos(creature.angle) * creature.speed * dt, Math.sin(creature.angle) * creature.speed * dt, 1.0);
        creature.x = nxt.x;
        creature.y = nxt.y;

        creature.strideRippleCooldown -= dt;
        if (creature.strideRippleCooldown <= 0 && combinedThrust > 0.42) {
          creature.strideRippleCooldown = (gait === 0 || gait === 3) ? 0.18 : 0.11;
          const pal = FLAT_PALETTES_G[g.paletteIdx % FLAT_PALETTES_G.length];
          const maxVortex = IS_MOBILE ? 35 : 80;
          if (vortexRings.length >= maxVortex) vortexRings.shift();
          const vPos = stepXYByTangent(creature.x, creature.y, -Math.cos(creature.angle) * (22 * scale), -Math.sin(creature.angle) * (22 * scale), 1.0);
          vortexRings.push({
            x: vPos.x,
            y: vPos.y,
            vx: Math.cos(creature.angle + Math.PI) * 28,
            vy: Math.sin(creature.angle + Math.PI) * 28,
            r: 4 * scale,
            maxRadius: 14 * scale,
            alpha: 0.65,
            life: 0.45,
            maxLife: 0.45,
            color: pal.legs
          });
        }
      } else {
        creature.speed *= Math.pow(0.08, dt);
        if (creature.speed > 1) {
          const nxt = stepXYByTangent(creature.x, creature.y, Math.cos(creature.angle) * creature.speed * dt, Math.sin(creature.angle) * creature.speed * dt, 1.0);
          creature.x = nxt.x;
          creature.y = nxt.y;
        } else {
          creature.speed = 0;
        }
      }
    }

    function updatePhysicsH(c, dt) {
      const md = metricDelta(c.x, c.y, c.targetX, c.targetY);
      const dx = md.dx;
      const dy = md.dy;
      const dist = Math.hypot(dx, dy);
      const g = c.genome;
      const maxSpd = c.maxSpeed * params.speed;

      if (c.swing) {
        c.isSwimming = false;
        c.speed *= Math.pow(0.08, dt);
        const rate = (1.35 + 1.15 * Math.min(1.6, c.swingLegAmp || 1)) * (0.45 + (c.swingEnv || 0));
        c.swimCycle = (c.swimCycle + dt * rate) % 1.0;
        updateHydroLegs_H(c, dt, false);
        return;
      }

      if (dist > 14) {
        c.isSwimming = true;
        const desiredAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(desiredAngle - c.angle);
        c.angle = normalizeAngle(c.angle + diff * Math.min(1, dt * 5.5));
        const distFactor = Math.min(1, dist / 110);
        c.swimCycle = (c.swimCycle + dt * (g.swimFreq || 1.2) * (0.65 + 0.6 * distFactor)) % 1.0;
        const waterThrust = updateHydroLegs_H(c, dt, true);
        const strokeAcceleration = waterThrust * maxSpd * 3.8 * distFactor;
        c.speed += strokeAcceleration * dt;
        c.speed *= Math.pow(0.18, dt);
        c.speed = Math.min(maxSpd * 1.25, c.speed);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
      } else {
        c.isSwimming = false;
        c.speed *= Math.pow(0.12, dt);
        c.vx = Math.cos(c.angle) * c.speed;
        c.vy = Math.sin(c.angle) * c.speed;
        const nxt = stepXYByTangent(c.x, c.y, c.vx * dt, c.vy * dt, 1.0);
        c.x = nxt.x;
        c.y = nxt.y;
        c.swimCycle = (c.swimCycle + dt * 0.35) % 1.0;
        updateHydroLegs_H(c, dt, false);
      }
    }

    function updateCreature(c, dt) {
      if (c.appearAnim) {
        c.appearAnim.elapsed += dt;
        if (c.appearAnim.elapsed >= c.appearAnim.duration) c.appearAnim = null;
      }
      updateCreatureSwing(c, dt);
      if (params.skinMode === "lizard") {
        updatePhysicsLizard(c, dt);
        return;
      }
      if (c.type === "C") updatePhysicsC(c, dt);
      else if (c.type === "F") updatePhysicsF(c, dt);
      else if (c.type === "G") updatePhysicsG(c, dt);
      else updatePhysicsH(c, dt);
    }

    // --- État principal du joueur, des bots et du réseau Firebase ---
    const savedProfile = loadStored(PROFILE_KEY) || {};
    const initType = CREATURE_TYPES.includes(savedProfile.type)
      ? savedProfile.type
      : CREATURE_TYPES[Math.floor(Math.random() * 4)];
    const initSeed = Number(savedProfile.seed) || Math.floor(Math.random() * 0xffffff);
    const localPlayer = createCreature(
      "local_me",
      Number.isFinite(Number(savedProfile.x)) ? Number(savedProfile.x) : WORLD_W * 0.5,
      Number.isFinite(Number(savedProfile.y)) ? Number(savedProfile.y) : WORLD_H * 0.5,
      initType,
      true,
      savedProfile.name || null,
      initSeed
    );
    localPlayer.targetX = localPlayer.x;
    localPlayer.targetY = localPlayer.y;

    const remotePlayers = new Map();
    const demoBots = [];
    let euBot = null;

    let userCredits = Number(params.budget.userCreditsMax) || 15;
    let globalCredits = Number(params.budget.globalCreditsMax) || 115;
    let userRechargeAcc = 0.0;
    let globalRechargeAcc = 0.0;
    let lastFirebaseWriteMs = 0;
    let lastFollowSyncMs = 0;
    let targetFollowCreature = null;
    let targetedForExpr = null;
    let chatModeEnabled = false;
    let currentSwingScale = String(params.swingScale || "pelog_selisir");
    let familyFilter = "ALL";
    let currentVocabulary = Array.isArray(savedProfile.vocabulary) && savedProfile.vocabulary.length === 5
      ? savedProfile.vocabulary.slice()
      : ["✨", "🫧", "🌊", "🐟", "💫"];
    let selectedEmojis = [];
    let pendingVocabEvolution = false;
    let isCameraCentered = false;
    let isZoomedIn = false;

    // Veille auto
    let isSleeping = false;
    let lastActivityMs = Date.now();
    let hiddenSinceMs = 0;

    // Firebase RTDB
    let fbApp = null;
    let fbAuth = null;
    let fbDb = null;
    let fbUid = null;
    let fbConnected = false;
    let fbConnecting = false;
    let fbHostAuthenticated = false;
    let fbHostMonoEnabled = true;
    let fbHostSessionId = "";
    let fbJoinNotifEnabled = true;
    let fbUsersRef = null;
    let fbMetaRef = null;
    let fbInitializedUsers = false;
    let needsRemakeOnNextClick = false;
    let hostPurgeArmed = false;
    let hostPurgeTimer = null;

    // Pointeur direct sur canvas
    const activePointers = new Map();
    let ptrDownStart = { x: 0, y: 0, time: 0 };
    let ptrDragged = false;
    let ptrPinched = false;

    // DOM Elements
    let domOverlay = null;
    let domTopHud = null;
    let domMiniCanvas = null;
    let domMiniCtx = null;
    let lastMiniDrawAt = 0;
    let domActionBar = null;
    let domExpr = null;
    let domModal = null;
    let domSleep = null;
    let domToast = null;
    let toastTimer = null;
    const tagEls = new Map();
    const speechEls = new Map();

    function getSkyConfig() {
      const st = (renderer && renderer.state) || null;
      const sky = !st && renderer && typeof renderer.getSkyConfig === "function" ? renderer.getSkyConfig() : null;
      const src = st || sky || {};
      const skyCenter = Array.isArray(src.skyCenter)
        ? src.skyCenter.slice(0, 3)
        : (Array.isArray(src.center) ? src.center.slice(0, 3) : [0.0, 0.6, 0.0]);
      return {
        skyCenter,
        yawDeg: Number(src.skyYawDeg ?? src.yawDeg) || 0.0,
        walkRadius: clamp(Number(params.radius) || 6.85, 2.5, 12.0),
        compensation: params.compensation || "simple"
      };
    }

    function refreshCameraEyeAlignment() {
      if (!activeCamera) return;
      const scfg = getSkyConfig();
      if (typeof activeCamera.snapEyeToCenter === "function") {
        activeCamera.snapEyeToCenter(scfg.skyCenter);
      } else {
        if (Array.isArray(activeCamera.pivot)) activeCamera.pivot = scfg.skyCenter.slice();
        if (Array.isArray(activeCamera.targetPivot)) activeCamera.targetPivot = scfg.skyCenter.slice();
        if (Array.isArray(activeCamera.altOffset)) activeCamera.altOffset = [0.0, 0.0, 0.0];
        if (Array.isArray(activeCamera.targetAltOffset)) activeCamera.targetAltOffset = [0.0, 0.0, 0.0];
        if (Array.isArray(activeCamera.position)) activeCamera.position = scfg.skyCenter.slice();
        activeCamera.orbitDistance = 0.0;
        activeCamera.targetOrbitDistance = 0.0;
      }
    }

    function skyLocalDirToXY(uVec) {
      const theta = Math.atan2(uVec[0], -uVec[2]);
      const phi = Math.asin(clamp(uVec[1], -1.0, 1.0));
      let u = theta / (Math.PI * 2.0) + 0.5;
      if (u < 0.0) u += 1.0;
      if (u >= 1.0) u -= 1.0;
      const vNormY = clamp((LAT_MAX_RAD - phi) / (LAT_MAX_RAD - LAT_MIN_RAD), 0.0, 1.0);
      return {
        x: u * WORLD_W,
        y: Y_MIN + vNormY * (Y_MAX - Y_MIN)
      };
    }

    // Repère Sky-Local exact (cohérent avec mvpSky des backends : East = +X, South = +Y, Normal = vers le centre)
    function xyToSphereFrame(x, y, scfg) {
      const u = wrapX(x) / WORLD_W;
      const vNormY = clamp((clampY(y) - Y_MIN) / (Y_MAX - Y_MIN), 0.0, 1.0);
      const theta = (u - 0.5) * Math.PI * 2.0;
      const phi = LAT_MAX_RAD - vNormY * (LAT_MAX_RAD - LAT_MIN_RAD);
      const cosPhi = Math.cos(phi);
      const localDir = [cosPhi * Math.sin(theta), Math.sin(phi), -cosPhi * Math.cos(theta)];
      const r = scfg.walkRadius;
      const pos = [localDir[0] * r, localDir[1] * r, localDir[2] * r];
      const worldDir = skyLocalToWorldDir(localDir, scfg.yawDeg);
      const worldPos = [
        scfg.skyCenter[0] + worldDir[0] * r,
        scfg.skyCenter[1] + worldDir[1] * r,
        scfg.skyCenter[2] + worldDir[2] * r
      ];
      const normal = [-localDir[0], -localDir[1], -localDir[2]];
      const east = [Math.cos(theta), 0.0, Math.sin(theta)];
      const south = vNorm(vCross(east, normal));
      const scaleK = computeScaleK(true, pos, localDir, planes, scfg);
      return { pos, worldPos, normal, east, south, localDir, cosPhi: Math.max(0.24, cosPhi), scaleK };
    }

    function rayToXY(origin, dir) {
      const scfg = getSkyConfig();
      const d = vNorm(dir || [0, 0, -1]);
      let hitWorldDir = d;
      if (Array.isArray(origin)) {
        const ocx = (Number(origin[0]) || 0.0) - scfg.skyCenter[0];
        const ocy = (Number(origin[1]) || 0.0) - scfg.skyCenter[1];
        const ocz = (Number(origin[2]) || 0.0) - scfg.skyCenter[2];
        const b = ocx * d[0] + ocy * d[1] + ocz * d[2];
        const c = (ocx * ocx + ocy * ocy + ocz * ocz) - scfg.walkRadius * scfg.walkRadius;
        const disc = b * b - c;
        if (disc >= 0.0) {
          const t = -b + Math.sqrt(disc);
          if (t > 0.01) {
            hitWorldDir = vNorm([ocx + d[0] * t, ocy + d[1] * t, ocz + d[2] * t]);
          }
        }
      }
      const uVec = worldDirToSkyLocal(hitWorldDir, scfg.yawDeg);
      return skyLocalDirToXY(uVec);
    }

    function showToast(msg) {
      if (!domToast) return;
      domToast.textContent = String(msg || "");
      domToast.classList.add("visible");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (domToast) domToast.classList.remove("visible");
      }, 2600);
    }

    function saveProfile() {
      saveStored(PROFILE_KEY, {
        name: localPlayer.name,
        type: localPlayer.type,
        seed: localPlayer.seed,
        x: Math.round(localPlayer.x),
        y: Math.round(localPlayer.y),
        vocabulary: currentVocabulary
      });
    }

    // --- Effets Appear / Vanish / SwingWaveHits ---
    function spawnAppearEffect(creature) {
      if (!creature || isSleeping) return;
      const spinDir = Math.random() < 0.5 ? -1 : 1;
      creature.appearAnim = { elapsed: 0, duration: APPEAR_DURATION * 0.72, spinDir };
      if (appearEffects.length >= APPEAR_MAX_ACTIVE) appearEffects.shift();
      const sparkCount = appearEffects.length > 14 ? 3 : 6;
      const sparks = new Array(sparkCount);
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < sparkCount; i++) {
        const a = baseAngle + (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const dist = 24 + Math.random() * 26;
        sparks[i] = { vx: Math.cos(a) * dist, vy: Math.sin(a) * dist, r: 2.2 + Math.random() * 2.2 };
      }
      const hue = (creature.genome && typeof creature.genome.hue === "number") ? Math.round(creature.genome.hue) : 199;
      appearEffects.push({
        x: creature.x,
        y: creature.y,
        elapsed: 0,
        duration: APPEAR_DURATION,
        hue,
        mono: Boolean(creature.monochrome),
        baseRadius: creature.type === "H" ? 24 : 20,
        sparks
      });
    }

    function spawnVanishEffect(creature) {
      if (!creature || isSleeping) return;
      if (vanishEffects.length >= VANISH_MAX_ACTIVE) vanishEffects.shift();
      const sparkCount = vanishEffects.length > 14 ? 3 : 6;
      const sparks = new Array(sparkCount);
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < sparkCount; i++) {
        const a = baseAngle + (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const dist = 26 + Math.random() * 28;
        sparks[i] = { vx: Math.cos(a) * dist, vy: Math.sin(a) * dist, r: 2.2 + Math.random() * 2.2 };
      }
      const hue = (creature.genome && typeof creature.genome.hue === "number") ? Math.round(creature.genome.hue) : 199;
      vanishEffects.push({
        x: creature.x,
        y: creature.y,
        elapsed: 0,
        duration: VANISH_DURATION,
        hue,
        mono: Boolean(creature.monochrome),
        baseRadius: creature.type === "H" ? 24 : 20,
        sparks
      });
    }

    function spawnSwingWaveHit(c) {
      if (!c) return;
      const hue = (c.genome && typeof c.genome.hue === "number") ? c.genome.hue : 195;
      swingWaveHits.push({
        x: c.x,
        y: c.y,
        elapsed: 0,
        duration: 0.72,
        hue,
        mono: Boolean(c.monochrome)
      });
    }

    function applySwingWaveToCreatures() {
      const r = swingWave.currentRadius;
      const triggerIfInside = (c, key) => {
        if (!c || !key || swingWave.triggeredIds.has(key)) return;
        const d = wrapDist(c.x, c.y, swingWave.x, swingWave.y);
        if (d <= r) {
          swingWave.triggeredIds.add(key);
          const cSeed = (((swingWave.seed || 1) ^ Math.abs(hashString(String(key)))) >>> 0) || 1;
          startCreatureSwing(c, cSeed);
          spawnSwingWaveHit(c);
          if (c === localPlayer && params.audioEnabled) {
            playLocalSwingSound(currentSwingScale, { requireRunningAudio: true });
          }
        }
      };
      triggerIfInside(localPlayer, fbUid || "self");
      remotePlayers.forEach((rp, uid) => triggerIfInside(rp, uid));
      for (let i = 0; i < demoBots.length; i++) triggerIfInside(demoBots[i], demoBots[i].id);
      if (euBot) triggerIfInside(euBot, euBot.id);
    }

    // --- Bot local EU ---
    function scaleEuBotGenome(g) {
      const s = 1.15;
      if (g.type === "C" && Array.isArray(g.segments)) {
        g.segments.forEach((seg) => {
          seg.radius = Math.round(seg.radius * s);
          seg.spacing = seg.spacing * s;
          seg.legLength = seg.legLength * s;
        });
      } else if ((g.type === "F" || g.type === "H") && Array.isArray(g.plates)) {
        g.plates.forEach((pl) => { pl.r = Math.round(pl.r * s); pl.localX *= s; });
        g.totalLegLength *= s;
        if (Array.isArray(g.segLengths)) g.segLengths = g.segLengths.map((l) => l * s);
      } else if (g.type === "G") {
        g.bodyScale = (g.bodyScale || 1.0) * s;
        g.legLength = (g.legLength || 1.0) * s;
      }
      return g;
    }

    function spawnLocalEuBot() {
      const rng = mulberry32(20260509 + Math.floor(Math.random() * 9999));
      const genome = scaleEuBotGenome(createRandomGenomeByType(null, rng));
      const bot = createCreature(
        "local_eu_bot",
        wrapX(WORLD_W * 0.5 + 240),
        WORLD_H * 0.5 - 60,
        genome.type,
        false,
        "Co-Vision EU",
        20260509,
        genome
      );
      bot.isLocalEuBot = true;
      bot.maxSpeed = 180;
      bot.nextSkinAt = nowPerf() + 26000 + Math.random() * 14000;
      bot.nextSwingAt = nowPerf() + 9000 + Math.random() * 10000;
      return bot;
    }

    function rerollLocalEuBotSkin(bot) {
      if (!bot) return;
      const g = scaleEuBotGenome(createRandomGenomeByType(null, Math.random));
      bot.type = g.type;
      bot.genome = g;
      bot.seed = Math.floor(Math.random() * 0xffffff);
      initCreatureStructure(bot);
      bot.nextSkinAt = nowPerf() + 24000 + Math.random() * 16000;
    }

    function rebuildBots() {
      demoBots.length = 0;
      const count = fbConnected ? 0 : params.localDemoBots;
      for (let i = 0; i < count; i++) {
        const b = createCreature(
          "demo_" + i,
          Math.random() * WORLD_W,
          Y_MIN + 180 + Math.random() * (Y_MAX - Y_MIN - 360),
          CREATURE_TYPES[i % 4],
          false
        );
        b.isBot = true;
        demoBots.push(b);
      }
      if (params.showEuBot && !euBot) {
        euBot = spawnLocalEuBot();
      } else if (!params.showEuBot) {
        euBot = null;
      }
    }

    function scheduleEuBotEmojiReply(userEmojisSnapshot) {
      if (!euBot || !userEmojisSnapshot || !userEmojisSnapshot.length) return;
      const isTarget = (targetedForExpr === euBot) || (targetFollowCreature === euBot);
      const d = wrapDist(localPlayer.x, localPlayer.y, euBot.x, euBot.y);
      if (!isTarget && d > 280) return;

      if (euBot.pendingEmojiTimer) clearTimeout(euBot.pendingEmojiTimer);
      const delayMs = userEmojisSnapshot.length >= 5 ? 320 : 720;
      euBot.pendingEmojiTimer = setTimeout(() => {
        euBot.pendingEmojiTimer = null;
        if (isSleeping || !euBot) return;
        const count = Math.max(1, Math.min(7, userEmojisSnapshot.length));
        const reply = [];
        for (let i = 0; i < count; i++) {
          reply.push(FULL_EMOJI_DICTIONARY[Math.floor(Math.random() * FULL_EMOJI_DICTIONARY.length)]);
        }
        const tNow = nowPerf();
        euBot.speechBubble = {
          text: reply.join(""),
          count: reply.length,
          mode: "emoji",
          createdAt: tNow,
          expiresAt: tNow + 4000
        };
      }, delayMs);
    }

    function triggerEuBotSwingResponseIfClose() {
      if (!euBot) return;
      if (wrapDist(localPlayer.x, localPlayer.y, euBot.x, euBot.y) > 220) return;
      if (euBot.pendingSwingTimer) clearTimeout(euBot.pendingSwingTimer);
      euBot.pendingSwingTimer = setTimeout(() => {
        euBot.pendingSwingTimer = null;
        if (isSleeping || !euBot) return;
        startCreatureSwing(euBot);
        if (params.audioEnabled && !params.hostMode) {
          playLocalSwingSound(currentSwingScale, { requireRunningAudio: true });
        }
        euBot.nextSwingAt = nowPerf() + 11000 + Math.random() * 11000;
      }, 200 + Math.random() * 140);
    }

    // --- Actions Joueur (Dé, Swing, Expressions, Chat, Caméra 360°) ---
    function consumeActionToken() {
      if (userCredits < 1 || globalCredits < 1) return false;
      userCredits = Math.max(0, userCredits - 1);
      if (!fbConnected) globalCredits = Math.max(0, globalCredits - 1);
      return true;
    }

    function rollNewRandomCreature(isInitialOrReset = false) {
      lastActivityMs = Date.now();
      if (!isInitialOrReset) {
        if (!consumeActionToken()) {
          showToast("⚡ Énergie en recharge…");
          return;
        }
        localPlayer.actionCount += 1;
      }
      const chosenType = familyFilter === "ALL"
        ? CREATURE_TYPES[Math.floor(Math.random() * 4)]
        : familyFilter;
      const newSeed = Math.floor(Math.random() * 0xffffff);
      const rng = mulberry32(newSeed);
      const newGenome = createRandomGenomeByType(chosenType, rng);
      const pool = params.skinMode === "lizard"
        ? LIZARD_NAMES
        : (NAMES_BY_TYPE[chosenType] || NAMES_BY_TYPE.C);
      const newName = pool[Math.floor(rng() * pool.length)] + "_" + Math.floor(10 + rng() * 89);

      localPlayer.type = chosenType;
      localPlayer.seed = newSeed;
      localPlayer.genome = newGenome;
      localPlayer.emoji = newGenome.code;
      localPlayer.name = newName;
      localPlayer.swimPhase = rng() * Math.PI * 2;
      localPlayer.pulsePhase = rng() * Math.PI * 2;
      localPlayer.gaitPhase = rng() * Math.PI * 2;
      localPlayer.headJointAngle = 0;
      localPlayer.rearJointAngle = 0;
      localPlayer.bodyCompress = 0;
      initCreatureStructure(localPlayer);

      // Réinitialisation du vocabulaire + bulles d'émergence
      const shuffled = EMOJI_VOCABULARY_RESERVE.slice().sort(() => Math.random() - 0.5);
      currentVocabulary = shuffled.slice(0, 5);
      selectedEmojis = [];
      pendingVocabEvolution = false;
      renderExpressionChoices();

      saveProfile();
      updateTopHudUi();
      spawnAppearEffect(localPlayer);

      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        bubbles.push({
          x: localPlayer.x,
          y: localPlayer.y,
          vx: Math.cos(ang) * (40 + Math.random() * 60),
          vy: Math.sin(ang) * (40 + Math.random() * 60),
          r: 3 + Math.random() * 4.5,
          alpha: 1.0,
          life: 0.75,
          maxLife: 0.75,
          hue: newGenome.hue || 195
        });
      }
      syncLocalPlayerToFirebase(true);
    }

    function triggerOwnSwing() {
      const tNow = nowPerf();
      if (localPlayer._lastSwingAt && tNow - localPlayer._lastSwingAt < 220) return;
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return;
      }
      localPlayer._lastSwingAt = tNow;
      lastActivityMs = Date.now();
      const seed = startCreatureSwing(localPlayer);
      if (params.audioEnabled) playLocalSwingSound(currentSwingScale);
      triggerEuBotSwingResponseIfClose();
      localPlayer.actionCount += 1;
      if (fbConnected && fbDb && fbUid && !isSleeping) {
        try {
          fbDb.ref("users/" + fbUid).update({
            swing: { seed, ts: window.firebase.database.ServerValue.TIMESTAMP },
            actionCount: localPlayer.actionCount,
            updatedAt: window.firebase.database.ServerValue.TIMESTAMP
          }).catch(() => {});
        } catch (_) {}
      }
    }

    function evolveVocabulary() {
      const avail = EMOJI_VOCABULARY_RESERVE.filter((e) => !currentVocabulary.includes(e));
      if (avail.length) {
        const pick = avail[Math.floor(Math.random() * avail.length)];
        const idx = Math.floor(Math.random() * currentVocabulary.length);
        currentVocabulary[idx] = pick;
        saveProfile();
        renderExpressionChoices();
      }
    }

    function shouldUseChatInputForTarget(target) {
      if (!chatModeEnabled) return false;
      if (params.hostMode && fbHostAuthenticated) return true;
      if (target && target.monochrome === true) return true;
      return false;
    }

    function openExpressionMenu(target) {
      if (pendingVocabEvolution || (targetedForExpr && targetedForExpr !== target)) {
        evolveVocabulary();
        pendingVocabEvolution = false;
      } else {
        renderExpressionChoices();
      }
      targetedForExpr = target;
      selectedEmojis = [];
      if (domExpr) domExpr.classList.add("visible");
      refreshExpressionBarMode();
    }

    function closeExpressionMenu() {
      const wasOpen = targetedForExpr !== null || (domExpr && domExpr.classList.contains("visible"));
      if (wasOpen) pendingVocabEvolution = true;
      targetedForExpr = null;
      selectedEmojis = [];
      if (domExpr) domExpr.classList.remove("visible");
    }

    function refreshExpressionBarMode() {
      if (!domExpr) return;
      const choicesEl = domExpr.querySelector("#h2-fm-expr-choices");
      const chatWrap = domExpr.querySelector("#h2-fm-chat-wrap");
      const chatInp = domExpr.querySelector("#h2-fm-chat-input");
      if (!choicesEl || !chatWrap) return;
      const useChat = shouldUseChatInputForTarget(targetedForExpr);
      choicesEl.style.display = useChat ? "none" : "flex";
      chatWrap.style.display = useChat ? "flex" : "none";
      if (useChat && domExpr.classList.contains("visible") && chatInp) {
        setTimeout(() => { try { chatInp.focus(); } catch (_) {} }, 35);
      }
    }

    function triggerEmojiExpression(emoji) {
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return;
      }
      lastActivityMs = Date.now();
      localPlayer.actionCount += 1;
      const tNow = nowPerf();
      if (!localPlayer.speechBubble || localPlayer.speechBubble.mode === "chat" || tNow >= localPlayer.speechBubble.expiresAt || selectedEmojis.length >= 5) {
        selectedEmojis = [];
      }
      selectedEmojis.push(emoji);
      const text = selectedEmojis.join("");
      const count = selectedEmojis.length;
      localPlayer.speechBubble = {
        text,
        count,
        mode: "emoji",
        createdAt: tNow,
        expiresAt: tNow + 4000
      };
      publishSpeechFirebase(text, count, "emoji");
      scheduleEuBotEmojiReply(selectedEmojis.slice());
      if (count >= 5) closeExpressionMenu();
    }

    function submitChatMessage() {
      if (!shouldUseChatInputForTarget(targetedForExpr)) {
        showToast("🔒 Mode Chat désactivé");
        refreshExpressionBarMode();
        return;
      }
      const chatInp = domExpr && domExpr.querySelector("#h2-fm-chat-input");
      const cntEl = domExpr && domExpr.querySelector("#h2-fm-chat-count");
      if (!chatInp) return;
      const raw = String(chatInp.value || "").replace(/\s+/g, " ").trim().substring(0, 60);
      if (!raw) return;
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return;
      }
      localPlayer.actionCount += 1;
      lastActivityMs = Date.now();
      const tNow = nowPerf();
      localPlayer.speechBubble = {
        text: raw,
        count: 1,
        mode: "chat",
        createdAt: tNow,
        expiresAt: tNow + 6500
      };
      publishSpeechFirebase(raw, 1, "chat");
      chatInp.value = "";
      if (cntEl) cntEl.textContent = "0/60";
      closeExpressionMenu();
    }

    function publishSpeechFirebase(text, count, mode) {
      if (!fbConnected || !fbDb || !fbUid || isSleeping) return;
      try {
        fbDb.ref("users/" + fbUid).update({
          speech: {
            text,
            count,
            mode: mode === "chat" ? "chat" : "emoji",
            timestamp: window.firebase.database.ServerValue.TIMESTAMP
          },
          actionCount: localPlayer.actionCount,
          updatedAt: window.firebase.database.ServerValue.TIMESTAMP
        }).catch(() => {});
      } catch (_) {}
    }

    // --- Caméra 360° : orientation & Focus 🎯 2 niveaux (46° / 90°) ---
    function aimCameraAtPoint(worldPos, fovOpt, snapImmediate) {
      if (!activeCamera || !Array.isArray(worldPos)) return false;
      const eye = activeCamera.position || [0, 0.6, 0];
      const dx = worldPos[0] - eye[0];
      const dy = worldPos[1] - eye[1];
      const dz = worldPos[2] - eye[2];
      const horiz = Math.hypot(dx, dz);
      if (horiz < 1e-6 && Math.abs(dy) < 1e-6) return false;
      const desiredYaw = Math.atan2(-dx, -dz) * (180.0 / Math.PI);
      const desiredPitch = clamp(Math.atan2(dy, horiz) * (180.0 / Math.PI), -85.0, 85.0);
      const curYaw = Number(activeCamera.yawDeg) || 0.0;
      const deltaYaw = ((((desiredYaw - curYaw) % 360.0) + 540.0) % 360.0) - 180.0;

      if (snapImmediate) {
        activeCamera.targetYawDeg = curYaw + deltaYaw;
        activeCamera.targetPitchDeg = desiredPitch;
      } else {
        const curTYaw = Number(activeCamera.targetYawDeg ?? curYaw);
        const curTPitch = Number(activeCamera.targetPitchDeg ?? activeCamera.pitchDeg ?? 0);
        const dTYaw = ((((desiredYaw - curTYaw) % 360.0) + 540.0) % 360.0) - 180.0;
        activeCamera.targetYawDeg = curTYaw + dTYaw * 0.18;
        activeCamera.targetPitchDeg = clamp(curTPitch + (desiredPitch - curTPitch) * 0.18, -85.0, 85.0);
      }
      if (typeof fovOpt === "number" && Number.isFinite(fovOpt)) {
        activeCamera.targetFov = clamp(fovOpt, activeCamera.fovMin || 15, activeCamera.fovMax || 132);
      }
      return true;
    }

    function focusCameraOnLocal() {
      if (!activeCamera) return;
      refreshCameraEyeAlignment();
      const scfg = getSkyConfig();
      const fr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
      const targetPt = fr.worldPos || fr.pos;
      const curFov = Number(activeCamera.fov) || 75;
      const fwd = typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : [0, 0, -1];
      const eye = activeCamera.position || scfg.skyCenter || [0, 0.6, 0];
      const toC = vNorm([targetPt[0] - eye[0], targetPt[1] - eye[1], targetPt[2] - eye[2]]);
      const aligned = vDot(fwd, toC) > 0.94;
      const nextFov = (aligned && curFov < 56.0) ? 90.0 : 46.0;
      isZoomedIn = nextFov < 60.0;
      isCameraCentered = true;
      aimCameraAtPoint(targetPt, nextFov, true);
    }

    // --- Firebase RTDB (Public Anonyme & Hôte N&B) ---
    function hasFirebaseConfig() {
      return Boolean(params.firebase && params.firebase.apiKey && params.firebase.databaseURL);
    }

    function syncLocalPlayerToFirebase(forceFull) {
      if (!fbConnected || !fbDb || !fbUid || isSleeping) return;
      const now = Date.now();
      const minDelay = Number(params.budget.rulesRateLimitMs) || 250;
      if (!forceFull && now - lastFirebaseWriteMs < minDelay) return;
      lastFirebaseWriteMs = now;

      const ts = window.firebase.database.ServerValue.TIMESTAMP;
      const ref = fbDb.ref("users/" + fbUid);
      const payload = {
        name: localPlayer.name.slice(0, 25),
        emoji: String(localPlayer.emoji || localPlayer.genome.code).slice(0, 10),
        creatureType: localPlayer.type,
        seed: localPlayer.seed,
        x: Math.round(wrapX(localPlayer.x) * 10) / 10,
        y: Math.round(clampY(localPlayer.y) * 10) / 10,
        targetX: Math.round(wrapX(localPlayer.targetX) * 10) / 10,
        targetY: Math.round(clampY(localPlayer.targetY) * 10) / 10,
        speed: clamp(Math.round(localPlayer.maxSpeed), 10, 1000),
        actionCount: localPlayer.actionCount,
        online: true,
        is_bot: false,
        monochrome: Boolean(params.hostMode && fbHostAuthenticated && fbHostMonoEnabled),
        updatedAt: ts
      };
      if (forceFull) {
        payload.createdAt = ts;
        ref.set(payload).catch(() => {});
      } else {
        ref.update(payload).catch(() => {});
      }
    }

    function attachFirebaseListeners() {
      if (!fbDb || !fbUid) return;
      const ts = window.firebase.database.ServerValue.TIMESTAMP;
      try {
        fbDb.ref("users/" + fbUid).onDisconnect().remove();
        fbDb.ref("presence/" + fbUid).set({ online: true, updatedAt: ts }).catch(() => {});
        fbDb.ref("presence/" + fbUid).onDisconnect().remove();
        if (params.hostMode && fbHostAuthenticated) {
          fbDb.ref("meta/chatMode").onDisconnect().set(false);
          fbDb.ref("meta/swingWave").onDisconnect().remove();
        }
      } catch (_) {}

      fbMetaRef = fbDb.ref("meta");
      fbMetaRef.on("value", (snap) => {
        const meta = snap.val() || {};
        if (meta.budget && typeof meta.budget === "object") {
          const b = meta.budget;
          if (typeof b.globalCredits === "number") globalCredits = b.globalCredits;
          if (typeof b.globalCreditsMax === "number") params.budget.globalCreditsMax = b.globalCreditsMax;
          if (typeof b.userCreditsMax === "number") params.budget.userCreditsMax = b.userCreditsMax;
          if (typeof b.userRechargeAmount === "number") params.budget.userRechargeAmount = b.userRechargeAmount;
          if (typeof b.userRechargeSec === "number") params.budget.userRechargeSec = b.userRechargeSec;
          if (typeof b.deadzonePx === "number") params.budget.deadzonePx = b.deadzonePx;
          if (typeof b.rulesRateLimitMs === "number") params.budget.rulesRateLimitMs = b.rulesRateLimitMs;
          if (typeof b.syncRemoteAvatars === "boolean") params.budget.syncRemoteAvatars = b.syncRemoteAvatars;
        }
        chatModeEnabled = Boolean(meta.chatMode);
        if (typeof meta.swingScale === "string" && SWING_AUDIO_SCALES[meta.swingScale] !== undefined) {
          currentSwingScale = meta.swingScale;
        }
        if (meta.swingWave && meta.swingWave.active && meta.swingWave.waveId !== swingWave.waveId) {
          swingWave.active = true;
          swingWave.ending = false;
          swingWave.fadeAlpha = 1.0;
          swingWave.isLocalHost = false;
          swingWave.waveId = Number(meta.swingWave.waveId) || Date.now();
          swingWave.seed = Number(meta.swingWave.seed) || 1;
          swingWave.x = wrapX(meta.swingWave.x);
          swingWave.y = clampY(meta.swingWave.y);
          swingWave.currentRadius = Number(meta.swingWave.startRadius) || SWING_WAVE_START_RADIUS;
          swingWave.growSpeed = Number(meta.swingWave.growSpeed) || SWING_WAVE_GROW_SPEED;
          swingWave.maxRadius = Number(meta.swingWave.maxRadius) || SWING_WAVE_MAX_RADIUS;
          swingWave.triggeredIds.clear();
        } else if ((!meta.swingWave || !meta.swingWave.active) && !swingWave.isLocalHost && swingWave.active) {
          swingWave.active = false;
          swingWave.ending = true;
        }
        if (params.hostMode && fbHostAuthenticated && meta.hostSession && fbHostSessionId && meta.hostSession !== fbHostSessionId) {
          showToast("⚠️ Session Hôte reprise sur un autre appareil");
          enterSleepMode("Session Hôte ouverte sur un autre appareil.");
        }
        updateModalUi();
        refreshExpressionBarMode();
      });

      fbUsersRef = fbDb.ref("users");
      fbInitializedUsers = false;
      fbUsersRef.on("value", (snap) => {
        if (params.budget.syncRemoteAvatars === false) {
          remotePlayers.clear();
          updateTopHudUi();
          return;
        }
        const raw = snap.val() || {};
        const seen = new Set();
        const nowMs = Date.now();
        const ghostMs = (Number(params.budget.webGhostTimeoutMin) || 6.0) * 60000.0;
        Object.keys(raw).forEach((uid) => {
          if (uid === fbUid) {
            if (needsRemakeOnNextClick && raw[uid]) needsRemakeOnNextClick = false;
            return;
          }
          const d = raw[uid];
          if (!d || typeof d !== "object") return;
          if (ghostMs > 0 && d.updatedAt && nowMs - Number(d.updatedAt) > ghostMs && !d.is_bot) return;
          seen.add(uid);
          const type = CREATURE_TYPES.includes(d.creatureType) ? d.creatureType : "C";
          const seed = Number(d.seed) || 12345;
          let rp = remotePlayers.get(uid);
          if (!rp) {
            rp = createCreature(uid, wrapX(d.x), clampY(d.y), type, false, String(d.name || "Visiteur"), seed);
            rp.targetX = wrapX(d.targetX ?? d.x);
            rp.targetY = clampY(d.targetY ?? d.y);
            rp.maxSpeed = clamp(Number(d.speed) || 245, 40, 900);
            rp.monochrome = Boolean(d.monochrome);
            rp.isBot = Boolean(d.is_bot);
            rp.online = d.online !== false;
            remotePlayers.set(uid, rp);
            spawnAppearEffect(rp);
            if (fbInitializedUsers && params.hostMode && fbHostAuthenticated && fbJoinNotifEnabled && !d.is_bot) {
              showToast("👋 Nouveau connecté : " + rp.name);
              playHostJoinSound();
            }
          } else {
            rp.name = String(d.name || rp.name);
            rp.monochrome = Boolean(d.monochrome);
            rp.online = d.online !== false;
            if (rp.type !== type || rp.seed !== seed) {
              const rng = mulberry32(seed);
              rp.type = type;
              rp.seed = seed;
              rp.genome = createRandomGenomeByType(type, rng);
              initCreatureStructure(rp);
            }
            rp.targetX = wrapX(d.targetX ?? d.x);
            rp.targetY = clampY(d.targetY ?? d.y);
            rp.maxSpeed = clamp(Number(d.speed) || 245, 40, 900);
          }
          if (d.speech && d.speech.text && d.speech.timestamp && d.speech.timestamp !== rp._lastSpeechTs) {
            rp._lastSpeechTs = d.speech.timestamp;
            const tNow = nowPerf();
            const isChat = d.speech.mode === "chat";
            rp.speechBubble = {
              text: String(d.speech.text),
              count: Number(d.speech.count) || 1,
              mode: isChat ? "chat" : "emoji",
              createdAt: tNow,
              expiresAt: tNow + (isChat ? 6500 : 4000)
            };
          }
          if (d.swing && d.swing.ts && d.swing.ts !== rp.lastSwingTs) {
            rp.lastSwingTs = d.swing.ts;
            startCreatureSwing(rp, d.swing.seed || null);
            if (params.audioEnabled) playLocalSwingSound(currentSwingScale, { requireRunningAudio: true });
          }
        });
        for (const uid of Array.from(remotePlayers.keys())) {
          if (!seen.has(uid)) {
            const old = remotePlayers.get(uid);
            if (old) spawnVanishEffect(old);
            remotePlayers.delete(uid);
          }
        }
        if (fbUid && !raw[fbUid] && fbInitializedUsers) {
          needsRemakeOnNextClick = true;
        }
        fbInitializedUsers = true;
        updateTopHudUi();
        updateModalUi();
      });
    }

    function connectFirebase() {
      if (!hasFirebaseConfig() || fbConnecting || fbConnected) return;
      fbConnecting = true;
      loadFirebaseSdk().then((fb) => {
        const appName = "h2_firemoji360_" + String(params.firebase.projectId || "adscft");
        fbApp = fb.apps.find((a) => a.name === appName) || fb.initializeApp({
          apiKey: params.firebase.apiKey,
          databaseURL: params.firebase.databaseURL,
          projectId: params.firebase.projectId || "adscft"
        }, appName);
        fbAuth = fbApp.auth();
        fbDb = fbApp.database();

        if (params.hostMode) {
          fbConnecting = false;
          if (fbAuth.currentUser && !fbAuth.currentUser.isAnonymous) {
            completeHostSignIn(fbAuth.currentUser);
          } else {
            updateModalUi();
            if (domModal) domModal.classList.add("visible");
          }
          return;
        }

        fbAuth.signInAnonymously().then((cred) => {
          fbUid = cred.user.uid;
          fbConnected = true;
          fbConnecting = false;
          demoBots.length = 0;
          attachFirebaseListeners();
          syncLocalPlayerToFirebase(true);
          updateTopHudUi();
          showToast("🔥 Connecté à FireMoji 360° (" + (params.firebase.projectId || "adscft") + ")");
        }).catch((err) => {
          fbConnecting = false;
          showToast("⚠️ Firebase Auth : " + (err && err.message ? err.message : "erreur"));
        });
      }).catch((err) => {
        fbConnecting = false;
        showToast("⚠️ SDK Firebase indisponible : " + (err && err.message ? err.message : ""));
      });
    }

    function completeHostSignIn(user) {
      fbUid = user.uid;
      fbConnected = true;
      fbHostAuthenticated = true;
      localPlayer.monochrome = fbHostMonoEnabled;
      localPlayer.name = "Hôte N&B";
      fbHostSessionId = "host_" + Date.now() + "_" + Math.floor(Math.random() * 9999);
      demoBots.length = 0;
      attachFirebaseListeners();
      if (fbDb) fbDb.ref("meta/hostSession").set(fbHostSessionId).catch(() => {});
      syncLocalPlayerToFirebase(true);
      updateTopHudUi();
      updateModalUi();
      updateHostActionButtons();
      showToast("⚫ Hôte N&B connecté (" + fbUid.slice(0, 8) + "…)");
    }

    function disconnectFirebase() {
      if (fbUsersRef) { try { fbUsersRef.off(); } catch (_) {} fbUsersRef = null; }
      if (fbMetaRef) { try { fbMetaRef.off(); } catch (_) {} fbMetaRef = null; }
      if (fbDb && fbUid) {
        try {
          fbDb.ref("users/" + fbUid).remove();
          fbDb.ref("presence/" + fbUid).remove();
        } catch (_) {}
      }
      fbConnected = false;
      fbConnecting = false;
      remotePlayers.clear();
      updateTopHudUi();
    }

    function startHostSwingWave() {
      if (!params.hostMode || !fbHostAuthenticated) return;
      if (swingWave.active && swingWave.isLocalHost) return;
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return;
      }
      lastActivityMs = Date.now();
      const waveId = Date.now();
      const seed = ((Math.floor(Math.random() * 0x7fffffff) + 1) >>> 0);
      swingWave.active = true;
      swingWave.ending = false;
      swingWave.fadeAlpha = 1.0;
      swingWave.isLocalHost = true;
      swingWave.waveId = waveId;
      swingWave.seed = seed;
      swingWave.x = localPlayer.x;
      swingWave.y = localPlayer.y;
      swingWave.currentRadius = SWING_WAVE_START_RADIUS;
      swingWave.growSpeed = SWING_WAVE_GROW_SPEED;
      swingWave.maxRadius = SWING_WAVE_MAX_RADIUS;
      swingWave.triggeredIds.clear();
      applySwingWaveToCreatures();

      const btnSw = domActionBar && domActionBar.querySelector("#h2-fm-btn-host-swing");
      if (btnSw) btnSw.classList.add("host-swing-holding");

      if (fbConnected && fbDb && !isSleeping) {
        fbDb.ref("meta/swingWave").set({
          active: true,
          x: Math.round(localPlayer.x),
          y: Math.round(localPlayer.y),
          startRadius: SWING_WAVE_START_RADIUS,
          growSpeed: SWING_WAVE_GROW_SPEED,
          maxRadius: SWING_WAVE_MAX_RADIUS,
          seed,
          waveId,
          startedAt: window.firebase.database.ServerValue.TIMESTAMP
        }).catch(() => {});
      }
    }

    function stopHostSwingWave() {
      const btnSw = domActionBar && domActionBar.querySelector("#h2-fm-btn-host-swing");
      if (btnSw) btnSw.classList.remove("host-swing-holding");
      if (!swingWave.isLocalHost || !swingWave.active) return;
      swingWave.active = false;
      swingWave.ending = true;
      if (fbConnected && fbDb && !isSleeping) {
        fbDb.ref("meta/swingWave").set({
          active: false,
          x: Math.round(swingWave.x),
          y: Math.round(swingWave.y),
          finalRadius: Math.round(swingWave.currentRadius),
          seed: swingWave.seed,
          waveId: swingWave.waveId,
          endedAt: window.firebase.database.ServerValue.TIMESTAMP
        }).catch(() => {});
      }
    }

    function enterSleepMode(reason) {
      if (isSleeping) return;
      isSleeping = true;
      if (fbDb && fbUid) {
        try {
          fbDb.ref("users/" + fbUid).remove();
          fbDb.ref("presence/" + fbUid).remove();
          fbDb.goOffline();
        } catch (_) {}
      }
      if (domSleep) {
        const msgEl = domSleep.querySelector(".h2-fm-sleep-msg");
        if (msgEl) msgEl.textContent = reason || "Connexion mise en veille pour préserver le réseau.";
        domSleep.classList.add("visible");
      }
    }

    function wakeFromSleep() {
      if (!isSleeping) return;
      isSleeping = false;
      lastActivityMs = Date.now();
      hiddenSinceMs = 0;
      if (domSleep) domSleep.classList.remove("visible");
      if (fbDb) {
        try { fbDb.goOnline(); } catch (_) {}
        syncLocalPlayerToFirebase(true);
      }
    }

    // --- Construction DOM : Top HUD, Barre d'actions, Barre d'expression, Modale Écosystème/Hôte ---
    function ensureDom() {
      if (typeof document === "undefined" || !document.body) return;
      injectStyles();

      if (!domOverlay) {
        domOverlay = document.createElement("div");
        domOverlay.id = "h2-fm-overlay";
        document.body.appendChild(domOverlay);
      }

      if (!domToast) {
        domToast = document.createElement("div");
        domToast.id = "h2-fm-toast";
        document.body.appendChild(domToast);
      }

      if (!domTopHud) {
        domTopHud = document.createElement("div");
        domTopHud.id = "h2-fm-top-hud";
        if (!isUserMode) domTopHud.classList.add("studio-offset");
        domTopHud.innerHTML = [
          '<div class="h2-fm-hud-card">',
          '  <div class="h2-fm-avatar-btn" id="h2-fm-bubble-roll" title="Cliquer pour générer une nouvelle créature (C, F, G, H)">',
          '    <canvas id="h2-fm-mini-canvas" width="48" height="48"></canvas>',
          '  </div>',
          '  <div class="h2-fm-user-details">',
          '    <div class="h2-fm-name-row">',
          '      <span class="h2-fm-uname" id="h2-fm-uname">Specimen</span>',
          '      <span class="h2-fm-tpill type-C" id="h2-fm-tpill">TYPE C</span>',
          '    </div>',
          '    <div class="h2-fm-eco-row">',
          '      <span class="h2-fm-dot offline" id="h2-fm-dot"></span>',
          '      <span id="h2-fm-fauna">1 créature</span>',
          '    </div>',
          '  </div>',
          '  <div class="h2-fm-budgets">',
          '    <div class="h2-fm-bbox">',
          '      <div class="h2-fm-bhdr"><span>Energy</span><span id="h2-fm-user-num">15/15</span></div>',
          '      <div class="h2-fm-bbg"><div class="h2-fm-bfill" id="h2-fm-user-bar"></div></div>',
          '    </div>',
          '    <div class="h2-fm-bbox">',
          '      <div class="h2-fm-bhdr"><span>Network</span><span id="h2-fm-net-num">115/115</span></div>',
          '      <div class="h2-fm-bbg"><div class="h2-fm-bfill net" id="h2-fm-net-bar"></div></div>',
          '    </div>',
          '  </div>',
          '  <div class="h2-fm-dna">',
          '    <span class="h2-fm-dna-lbl" id="h2-fm-morph">ArthroGen</span>',
          '    <span class="h2-fm-dna-code" id="h2-fm-dna">#C-0000</span>',
          '  </div>',
          '</div>'
        ].join("");
        document.body.appendChild(domTopHud);
        domMiniCanvas = domTopHud.querySelector("#h2-fm-mini-canvas");
        domMiniCtx = domMiniCanvas ? domMiniCanvas.getContext("2d") : null;
        domTopHud.querySelector("#h2-fm-bubble-roll").addEventListener("click", (e) => {
          e.stopPropagation();
          unlockSwingAudioOnGesture();
          rollNewRandomCreature(false);
        });
      }

      if (!domActionBar) {
        domActionBar = document.createElement("div");
        domActionBar.id = "h2-fm-action-bar";
        domActionBar.innerHTML = [
          '<button class="h2-fm-round-btn dice" id="h2-fm-btn-dice" type="button" title="Tirer une nouvelle bestiole (C·F·G·H)">🎲</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-center" type="button" title="Viser / Zoomer sur ma créature">🎯</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-host-swing" type="button" title="Maintenir pour Onde Swing 360° (Hôte)" style="display:none;">🌀</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-host-chat" type="button" title="Écrire un message (Mode Chat)" style="display:none;">💬</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-settings" type="button" title="Paramètres Écosystème &amp; Hôte">⚙️</button>'
        ].join("");
        document.body.appendChild(domActionBar);

        domActionBar.querySelector("#h2-fm-btn-dice").addEventListener("click", (e) => {
          e.stopPropagation();
          unlockSwingAudioOnGesture();
          rollNewRandomCreature(false);
        });
        domActionBar.querySelector("#h2-fm-btn-center").addEventListener("click", (e) => {
          e.stopPropagation();
          unlockSwingAudioOnGesture();
          lastActivityMs = Date.now();
          focusCameraOnLocal();
        });
        const btnSw = domActionBar.querySelector("#h2-fm-btn-host-swing");
        if (btnSw) {
          btnSw.addEventListener("pointerdown", (e) => { e.stopPropagation(); unlockSwingAudioOnGesture(); startHostSwingWave(); });
          btnSw.addEventListener("pointerup", (e) => { e.stopPropagation(); stopHostSwingWave(); });
          btnSw.addEventListener("pointercancel", () => stopHostSwingWave());
          btnSw.addEventListener("pointerleave", () => stopHostSwingWave());
        }
        const btnChat = domActionBar.querySelector("#h2-fm-btn-host-chat");
        if (btnChat) {
          btnChat.addEventListener("click", (e) => {
            e.stopPropagation();
            if (!chatModeEnabled || !fbHostAuthenticated) return;
            openExpressionMenu(localPlayer);
          });
        }
        domActionBar.querySelector("#h2-fm-btn-settings").addEventListener("click", (e) => {
          e.stopPropagation();
          updateModalUi();
          if (domModal) domModal.classList.add("visible");
        });
      }

      if (!domExpr) {
        domExpr = document.createElement("div");
        domExpr.id = "h2-fm-expr";
        domExpr.innerHTML = [
          '<div id="h2-fm-expr-choices" style="display:flex;gap:6px;"></div>',
          '<div id="h2-fm-chat-wrap">',
          '  <input id="h2-fm-chat-input" type="text" maxlength="60" placeholder="Écrire un message (60 car.)…" autocomplete="off" />',
          '  <span id="h2-fm-chat-count">0/60</span>',
          '  <button id="h2-fm-chat-send" class="h2-fm-mini-btn primary" type="button">↵</button>',
          '</div>',
          '<button id="h2-fm-expr-close" class="h2-fm-mini-btn" type="button">✕</button>'
        ].join("");
        document.body.appendChild(domExpr);

        const chatInp = domExpr.querySelector("#h2-fm-chat-input");
        const chatCnt = domExpr.querySelector("#h2-fm-chat-count");
        chatInp.addEventListener("input", () => {
          if (chatCnt) chatCnt.textContent = String((chatInp.value || "").length) + "/60";
        });
        chatInp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); submitChatMessage(); }
          else if (e.key === "Escape") closeExpressionMenu();
        });
        domExpr.querySelector("#h2-fm-chat-send").addEventListener("click", (e) => {
          e.stopPropagation();
          submitChatMessage();
        });
        domExpr.querySelector("#h2-fm-expr-close").addEventListener("click", (e) => {
          e.stopPropagation();
          closeExpressionMenu();
        });
        renderExpressionChoices();
      }

      if (!domModal) {
        domModal = document.createElement("div");
        domModal.id = "h2-fm-modal";
        domModal.innerHTML = [
          '<div class="h2-fm-modal-card">',
          '  <div class="h2-fm-modal-hdr"><strong>⚙️ FireMoji 360° — Écosystème</strong><button id="h2-fm-m-close" class="h2-fm-mini-btn primary" type="button">Fermer</button></div>',
          params.hostMode ? [
            '<div class="h2-fm-sec host">',
            '  <div style="display:flex;justify-content:space-between;align-items:center;"><span class="h2-fm-sec-title">⚫ Contrôle Hôte Noir &amp; Blanc</span><span id="h2-fm-h-pill" style="font-size:11px;opacity:0.85;">Non connecté</span></div>',
            '  <div id="h2-fm-h-login" style="display:flex;flex-direction:column;gap:7px;">',
            '    <input id="h2-fm-h-email" type="email" placeholder="Email Firebase Auth…" autocomplete="username" />',
            '    <input id="h2-fm-h-pass" type="password" placeholder="Mot de passe…" autocomplete="current-password" />',
            '    <button id="h2-fm-h-signin" class="h2-fm-mini-btn primary" type="button">🔐 Se connecter (Hôte)</button>',
            '  </div>',
            '  <div id="h2-fm-h-panel" style="display:none;flex-direction:column;gap:8px;">',
            '    <div style="display:flex;align-items:center;gap:6px;font-size:11px;"><span>UID :</span><code id="h2-fm-h-uid" style="flex:1;overflow:hidden;text-overflow:ellipsis;">-</code><button id="h2-fm-h-copy-uid" class="h2-fm-mini-btn" type="button">Copier</button></div>',
            '    <button id="h2-fm-h-mono" class="h2-fm-host-toggle on" type="button">⚫ Avatar Noir &amp; Blanc : ACTIVÉ</button>',
            '    <button id="h2-fm-h-chat" class="h2-fm-host-toggle" type="button">💬 Mode Chat : DÉSACTIVÉ</button>',
            '    <button id="h2-fm-h-bell" class="h2-fm-host-toggle on" type="button">🔔 Carillon nouveaux connectés : ACTIVÉ</button>',
            '    <div><div style="font-size:11px;opacity:0.8;margin-bottom:4px;">🎵 Gamme audio Gamelan / Suling</div><select id="h2-fm-h-scale"><option value="pelog_selisir">Pélog Selisir (Bali)</option><option value="slendro">Sléndro (Java/Bali)</option><option value="pelog_tembung">Pélog Tembung (Bali)</option><option value="pelog_bem">Pélog Bem (Java)</option><option value="off">🔇 Silencieux (Off)</option></select></div>',
            '    <div style="display:flex;gap:6px;flex-wrap:wrap;">',
            '      <button id="h2-fm-h-purge-center" class="h2-fm-mini-btn" type="button" style="flex:1;">🎯 Purger centre</button>',
            '      <button id="h2-fm-h-purge-inact" class="h2-fm-mini-btn" type="button" style="flex:1;">⏱️ Inactifs &gt;10m</button>',
            '      <button id="h2-fm-h-purge-all" class="h2-fm-mini-btn" type="button" style="flex:1;border-color:#f87171;color:#fecaca;">🗑️ Tout purger</button>',
            '    </div>',
            '    <button id="h2-fm-h-signout" class="h2-fm-mini-btn" type="button">Déconnexion Hôte</button>',
            '  </div>',
            '</div>'
          ].join("") : "",
          '  <div class="h2-fm-sec">',
          '    <div class="h2-fm-sec-title">📊 Créatures actives (360°)</div>',
          '    <div class="h2-fm-stats-grid">',
          '      <div class="h2-fm-stat-box"><strong style="color:#2dd4bf;" id="h2-fm-sc">0</strong><span>Type C</span></div>',
          '      <div class="h2-fm-stat-box"><strong style="color:#fb923c;" id="h2-fm-sf">0</strong><span>Type F</span></div>',
          '      <div class="h2-fm-stat-box"><strong style="color:#c084fc;" id="h2-fm-sg">0</strong><span>Type G</span></div>',
          '      <div class="h2-fm-stat-box"><strong style="color:#38bdf8;" id="h2-fm-sh">0</strong><span>Type H</span></div>',
          '    </div>',
          '  </div>',
          '  <div class="h2-fm-sec">',
          '    <div class="h2-fm-sec-title">🧬 Filtre du Dé 🎲 (C · F · G · H)</div>',
          '    <div class="h2-fm-pills" id="h2-fm-filter-pills">',
          '      <button class="h2-fm-pill active" data-f="ALL" type="button">Mixte (C·F·G·H)</button>',
          '      <button class="h2-fm-pill" data-f="C" type="button">Type C</button>',
          '      <button class="h2-fm-pill" data-f="F" type="button">Type F</button>',
          '      <button class="h2-fm-pill" data-f="G" type="button">Type G</button>',
          '      <button class="h2-fm-pill" data-f="H" type="button">Type H</button>',
          '    </div>',
          '  </div>',
          '  <div class="h2-fm-sec">',
          '    <div class="h2-fm-sec-title">🏷️ Nom de votre créature</div>',
          '    <div style="display:flex;gap:7px;"><input id="h2-fm-name-inp" type="text" maxlength="20" placeholder="Nom de votre créature…" /><button id="h2-fm-name-save" class="h2-fm-mini-btn primary" type="button">OK</button></div>',
          '    <button id="h2-fm-reset-prof" class="h2-fm-mini-btn" type="button" style="margin-top:4px;color:#fca5a5;border-color:rgba(248,113,113,0.35);">💀 Réinitialiser mon profil local</button>',
          '  </div>',
          '</div>'
        ].join("");
        document.body.appendChild(domModal);

        domModal.addEventListener("click", (e) => {
          if (e.target === domModal) domModal.classList.remove("visible");
        });
        domModal.querySelector("#h2-fm-m-close").addEventListener("click", () => domModal.classList.remove("visible"));
        domModal.querySelectorAll("#h2-fm-filter-pills .h2-fm-pill").forEach((btn) => {
          btn.addEventListener("click", () => {
            familyFilter = btn.getAttribute("data-f") || "ALL";
            domModal.querySelectorAll("#h2-fm-filter-pills .h2-fm-pill").forEach((b) => {
              b.classList.toggle("active", b === btn);
            });
          });
        });
        domModal.querySelector("#h2-fm-name-save").addEventListener("click", () => {
          const inp = domModal.querySelector("#h2-fm-name-inp");
          const val = inp ? inp.value.trim().slice(0, 20) : "";
          if (!val) return;
          localPlayer.name = val;
          saveProfile();
          updateTopHudUi();
          syncLocalPlayerToFirebase(false);
          showToast("🏷️ Nom mis à jour : " + val);
        });
        domModal.querySelector("#h2-fm-reset-prof").addEventListener("click", () => {
          rollNewRandomCreature(true);
          domModal.classList.remove("visible");
        });

        if (params.hostMode) {
          domModal.querySelector("#h2-fm-h-signin").addEventListener("click", () => {
            if (!fbAuth) { showToast("⚠️ Configurez Firebase (adscft) d'abord"); return; }
            const em = domModal.querySelector("#h2-fm-h-email").value.trim();
            const pw = domModal.querySelector("#h2-fm-h-pass").value;
            if (!em || !pw) return;
            fbAuth.signInWithEmailAndPassword(em, pw).then((cred) => {
              completeHostSignIn(cred.user);
            }).catch((err) => {
              showToast("❌ " + (err && err.message ? err.message : "Échec connexion"));
            });
          });
          domModal.querySelector("#h2-fm-h-copy-uid").addEventListener("click", () => {
            if (fbUid && navigator.clipboard) navigator.clipboard.writeText(fbUid).catch(() => {});
            showToast("📋 UID Hôte copié");
          });
          domModal.querySelector("#h2-fm-h-mono").addEventListener("click", () => {
            fbHostMonoEnabled = !fbHostMonoEnabled;
            localPlayer.monochrome = fbHostAuthenticated && fbHostMonoEnabled;
            syncLocalPlayerToFirebase(false);
            updateModalUi();
          });
          domModal.querySelector("#h2-fm-h-chat").addEventListener("click", () => {
            if (fbDb && fbHostAuthenticated) fbDb.ref("meta/chatMode").set(!chatModeEnabled).catch(() => {});
          });
          domModal.querySelector("#h2-fm-h-bell").addEventListener("click", () => {
            fbJoinNotifEnabled = !fbJoinNotifEnabled;
            updateModalUi();
          });
          domModal.querySelector("#h2-fm-h-scale").addEventListener("change", (e) => {
            if (fbDb && fbHostAuthenticated) fbDb.ref("meta/swingScale").set(e.target.value).catch(() => {});
          });
          domModal.querySelector("#h2-fm-h-purge-center").addEventListener("click", () => {
            if (!fbDb || !fbHostAuthenticated) return;
            const nulls = {};
            let count = 0;
            remotePlayers.forEach((rp, uid) => {
              if (!rp.isBot && wrapDist(rp.x, rp.y, WORLD_W * 0.5, WORLD_H * 0.5) < 420) {
                nulls[uid] = null;
                count++;
              }
            });
            if (count > 0) fbDb.ref("users").update(nulls).catch(() => {});
            showToast("🎯 Purgé au centre : " + count);
          });
          domModal.querySelector("#h2-fm-h-purge-inact").addEventListener("click", () => {
            if (!fbDb || !fbHostAuthenticated) return;
            fbDb.ref("users").once("value").then((snap) => {
              const raw = snap.val() || {};
              const nulls = {};
              const nowMs = Date.now();
              let count = 0;
              Object.keys(raw).forEach((uid) => {
                if (uid === fbUid) return;
                const d = raw[uid];
                if (d && !d.is_bot && d.updatedAt && (nowMs - Number(d.updatedAt)) > 600000) {
                  nulls[uid] = null;
                  count++;
                }
              });
              if (count > 0) fbDb.ref("users").update(nulls).catch(() => {});
              showToast("⏱️ Inactifs purgés : " + count);
            }).catch(() => {});
          });
          domModal.querySelector("#h2-fm-h-purge-all").addEventListener("click", (e) => {
            if (!fbDb || !fbHostAuthenticated) return;
            const btn = e.target;
            if (!hostPurgeArmed) {
              hostPurgeArmed = true;
              btn.textContent = "⚠️ Confirmer ?";
              if (hostPurgeTimer) clearTimeout(hostPurgeTimer);
              hostPurgeTimer = setTimeout(() => {
                hostPurgeArmed = false;
                btn.textContent = "🗑️ Tout purger";
              }, 3500);
              return;
            }
            hostPurgeArmed = false;
            btn.textContent = "🗑️ Tout purger";
            fbDb.ref("users").remove().then(() => {
              syncLocalPlayerToFirebase(true);
              showToast("🧹 Base /users purgée");
            }).catch(() => {});
          });
          domModal.querySelector("#h2-fm-h-signout").addEventListener("click", () => {
            if (fbAuth) fbAuth.signOut().catch(() => {});
            fbHostAuthenticated = false;
            localPlayer.monochrome = false;
            updateHostActionButtons();
            updateModalUi();
          });
        }
      }

      if (!domSleep) {
        domSleep = document.createElement("div");
        domSleep.id = "h2-fm-sleep";
        domSleep.innerHTML = '<div class="h2-fm-sleep-card"><h3 style="margin:0 0 8px;">💤 FireMoji 360° en veille</h3><p class="h2-fm-sleep-msg" style="margin:0 0 14px;font-size:13px;opacity:0.85;"></p><button id="h2-fm-wake-btn" class="h2-fm-mini-btn primary" type="button">⚡ Reprendre la session</button></div>';
        document.body.appendChild(domSleep);
        domSleep.querySelector("#h2-fm-wake-btn").addEventListener("click", wakeFromSleep);
      }
      updateTopHudUi();
      updateHostActionButtons();
    }

    function renderExpressionChoices() {
      if (!domExpr) return;
      const box = domExpr.querySelector("#h2-fm-expr-choices");
      if (!box) return;
      box.innerHTML = "";
      currentVocabulary.forEach((em) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "h2-fm-emoji-btn";
        b.textContent = em;
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          unlockSwingAudioOnGesture();
          triggerEmojiExpression(em);
        });
        box.appendChild(b);
      });
    }

    function updateHostActionButtons() {
      if (!domActionBar) return;
      const btnSw = domActionBar.querySelector("#h2-fm-btn-host-swing");
      const btnCh = domActionBar.querySelector("#h2-fm-btn-host-chat");
      const showHost = Boolean(params.hostMode && fbHostAuthenticated);
      if (btnSw) btnSw.style.display = showHost ? "flex" : "none";
      if (btnCh) btnCh.style.display = (showHost && chatModeEnabled) ? "flex" : "none";
    }

    function updateTopHudUi() {
      if (!domTopHud) return;
      const isLiz = params.skinMode === "lizard";
      const t = localPlayer.type;
      const info = TYPE_DESCRIPTIONS[t] || TYPE_DESCRIPTIONS.C;
      const un = domTopHud.querySelector("#h2-fm-uname");
      const tp = domTopHud.querySelector("#h2-fm-tpill");
      const mp = domTopHud.querySelector("#h2-fm-morph");
      const dna = domTopHud.querySelector("#h2-fm-dna");
      const dot = domTopHud.querySelector("#h2-fm-dot");
      const fauna = domTopHud.querySelector("#h2-fm-fauna");
      if (un) un.textContent = localPlayer.name;
      if (isLiz) {
        const tr = ensureLizardState(localPlayer, false).traits;
        if (tp) { tp.textContent = "LÉZARD"; tp.className = "h2-fm-tpill type-LIZARD"; }
        if (mp) mp.textContent = "Dinoscopique";
        if (dna) dna.textContent = "#" + tr.code;
      } else {
        if (tp) { tp.textContent = "TYPE " + t; tp.className = "h2-fm-tpill " + info.badgeClass; }
        if (mp) mp.textContent = info.label;
        if (dna) dna.textContent = "#" + (localPlayer.genome ? localPlayer.genome.code : "C");
      }
      if (dot) dot.classList.toggle("offline", !fbConnected);
      const totalPlayers = 1 + remotePlayers.size;
      const totalCreatures = totalPlayers + demoBots.length + (euBot ? 1 : 0);
      if (fauna) fauna.textContent = `${totalCreatures} ${isLiz ? "lézards" : "créatures"} (${totalPlayers} j.)`;
    }

    function updateHudGauges() {
      if (!domTopHud || !params.enabled) return;
      const uMax = Math.max(1, Number(params.budget.userCreditsMax) || 15);
      const gMax = Math.max(1, Number(params.budget.globalCreditsMax) || 115);
      const uBar = domTopHud.querySelector("#h2-fm-user-bar");
      const gBar = domTopHud.querySelector("#h2-fm-net-bar");
      const uNum = domTopHud.querySelector("#h2-fm-user-num");
      const gNum = domTopHud.querySelector("#h2-fm-net-num");
      if (uBar) uBar.style.width = Math.round(clamp(userCredits / uMax, 0, 1) * 100) + "%";
      if (gBar) gBar.style.width = Math.round(clamp(globalCredits / gMax, 0, 1) * 100) + "%";
      if (uNum) uNum.textContent = `${Math.floor(userCredits)}/${uMax}`;
      if (gNum) gNum.textContent = `${Math.floor(globalCredits)}/${gMax}`;
    }

    function updateModalUi() {
      if (!domModal) return;
      const counts = { C: 0, F: 0, G: 0, H: 0 };
      if (counts[localPlayer.type] !== undefined) counts[localPlayer.type]++;
      remotePlayers.forEach((p) => { if (counts[p.type] !== undefined) counts[p.type]++; });
      for (const b of demoBots) { if (counts[b.type] !== undefined) counts[b.type]++; }
      if (euBot && counts[euBot.type] !== undefined) counts[euBot.type]++;

      const sc = domModal.querySelector("#h2-fm-sc");
      const sf = domModal.querySelector("#h2-fm-sf");
      const sg = domModal.querySelector("#h2-fm-sg");
      const sh = domModal.querySelector("#h2-fm-sh");
      if (params.skinMode === "lizard") {
        // En mode Lézard Dinoscopique, garder la compatibilité stats tout en indiquant les lézards
        const total = counts.C + counts.F + counts.G + counts.H;
        if (sc) sc.textContent = String(counts.C);
        if (sf) sf.textContent = String(counts.F);
        if (sg) sg.textContent = String(counts.G);
        if (sh) sh.textContent = String(counts.H);
        const scBox = sc && sc.parentElement && sc.parentElement.querySelector("span");
        const sfBox = sf && sf.parentElement && sf.parentElement.querySelector("span");
        const sgBox = sg && sg.parentElement && sg.parentElement.querySelector("span");
        const shBox = sh && sh.parentElement && sh.parentElement.querySelector("span");
        if (scBox) scBox.textContent = `Lézards (${total})`;
        if (sfBox) sfBox.textContent = "Souche F";
        if (sgBox) sgBox.textContent = "Souche G";
        if (shBox) shBox.textContent = "Souche H";
      } else {
        if (sc) sc.textContent = String(counts.C);
        if (sf) sf.textContent = String(counts.F);
        if (sg) sg.textContent = String(counts.G);
        if (sh) sh.textContent = String(counts.H);
      }

      const inpName = domModal.querySelector("#h2-fm-name-inp");
      if (inpName && document.activeElement !== inpName) inpName.value = localPlayer.name;

      if (params.hostMode) {
        const pill = domModal.querySelector("#h2-fm-h-pill");
        const login = domModal.querySelector("#h2-fm-h-login");
        const panel = domModal.querySelector("#h2-fm-h-panel");
        const uidEl = domModal.querySelector("#h2-fm-h-uid");
        if (pill) pill.textContent = fbHostAuthenticated ? "Connecté Hôte" : "Non connecté";
        if (login) login.style.display = fbHostAuthenticated ? "none" : "flex";
        if (panel) panel.style.display = fbHostAuthenticated ? "flex" : "none";
        if (uidEl) uidEl.textContent = fbUid || "-";
        const monoBtn = domModal.querySelector("#h2-fm-h-mono");
        if (monoBtn) {
          monoBtn.textContent = "⚫ Avatar Noir & Blanc : " + (fbHostMonoEnabled ? "ACTIVÉ" : "DÉSACTIVÉ");
          monoBtn.classList.toggle("on", fbHostMonoEnabled);
        }
        const chatBtn = domModal.querySelector("#h2-fm-h-chat");
        if (chatBtn) {
          chatBtn.textContent = "💬 Mode Chat : " + (chatModeEnabled ? "ACTIVÉ" : "DÉSACTIVÉ");
          chatBtn.classList.toggle("on", chatModeEnabled);
        }
        const bellBtn = domModal.querySelector("#h2-fm-h-bell");
        if (bellBtn) {
          bellBtn.textContent = "🔔 Carillon nouveaux connectés : " + (fbJoinNotifEnabled ? "ACTIVÉ" : "DÉSACTIVÉ");
          bellBtn.classList.toggle("on", fbJoinNotifEnabled);
        }
        const scSel = domModal.querySelector("#h2-fm-h-scale");
        if (scSel) scSel.value = currentSwingScale;
      }
      updateHostActionButtons();
    }

    function updateHudVisibility() {
      const show = Boolean(params.enabled && params.showHud);
      if (domTopHud) {
        domTopHud.classList.toggle("visible", show);
        domTopHud.classList.toggle("studio-offset", !isUserMode);
      }
      if (domActionBar) domActionBar.classList.toggle("visible", show);
      if (!params.enabled) {
        if (domExpr) domExpr.classList.remove("visible");
        if (domModal) domModal.classList.remove("visible");
        if (domOverlay) domOverlay.style.display = "none";
      } else if (domOverlay) {
        domOverlay.style.display = "block";
      }
    }

    // --- Primitives de rendu 3D tangentiel haute-fidélité ---
    function emitLocalPt(fr, lx, ly, lift) {
      const s = PX_TO_M * params.size * fr.scaleK;
      return [
        fr.pos[0] + fr.east[0] * (lx * s) + fr.south[0] * (ly * s) + fr.normal[0] * (lift * s),
        fr.pos[1] + fr.east[1] * (lx * s) + fr.south[1] * (ly * s) + fr.normal[1] * (lift * s),
        fr.pos[2] + fr.east[2] * (lx * s) + fr.south[2] * (ly * s) + fr.normal[2] * (lift * s)
      ];
    }

    function transform2D(px, py, cx, cy, ang, sx = 1, sy = 1) {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const lx = px * sx;
      const ly = py * sy;
      return [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
    }

    function emitPoly3D(fr, pts2D, fillCol, strokeCol, strokeW, lift) {
      if (pts2D.length < 3) return;
      let mx = 0;
      let my = 0;
      for (let i = 0; i < pts2D.length; i++) {
        mx += pts2D[i][0];
        my += pts2D[i][1];
      }
      mx /= pts2D.length;
      my /= pts2D.length;

      if (fillCol) {
        const cPt = emitLocalPt(fr, mx, my, lift);
        const wPts = new Array(pts2D.length);
        for (let i = 0; i < pts2D.length; i++) wPts[i] = emitLocalPt(fr, pts2D[i][0], pts2D[i][1], lift);
        for (let i = 0; i < wPts.length; i++) {
          const next = wPts[(i + 1) % wPts.length];
          emitter.tri(cPt, wPts[i], next, fillCol[0], fillCol[1], fillCol[2], fillCol[3]);
        }
      }
      if (strokeCol && strokeW > 0) {
        const hw = strokeW * 0.5;
        for (let i = 0; i < pts2D.length; i++) {
          const a = pts2D[i];
          const b = pts2D[(i + 1) % pts2D.length];
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const l = Math.hypot(dx, dy);
          if (l < 1e-3) continue;
          const nx = (-dy / l) * hw;
          const ny = (dx / l) * hw;
          emitter.quad(
            emitLocalPt(fr, a[0] + nx, a[1] + ny, lift + 0.15),
            emitLocalPt(fr, a[0] - nx, a[1] - ny, lift + 0.15),
            emitLocalPt(fr, b[0] - nx, b[1] - ny, lift + 0.15),
            emitLocalPt(fr, b[0] + nx, b[1] + ny, lift + 0.15),
            strokeCol[0], strokeCol[1], strokeCol[2], strokeCol[3]
          );
        }
      }
    }

    function emitDisk2D(fr, cx, cy, rx, ry, segs, col, lift, ang = 0) {
      const center = emitLocalPt(fr, cx, cy, lift);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = new Array(segs);
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const lx = Math.cos(a) * rx;
        const ly = Math.sin(a) * ry;
        pts[i] = emitLocalPt(fr, cx + lx * ca - ly * sa, cy + lx * sa + ly * ca, lift);
      }
      for (let i = 0; i < segs; i++) {
        emitter.tri(center, pts[i], pts[(i + 1) % segs], col[0], col[1], col[2], col[3]);
      }
    }

    function emitLine2D(fr, x0, y0, x1, y1, width, col, lift) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l = Math.hypot(dx, dy);
      if (l < 1e-3) return;
      const hw = width * 0.5;
      const nx = (-dy / l) * hw;
      const ny = (dx / l) * hw;
      emitter.quad(
        emitLocalPt(fr, x0 + nx, y0 + ny, lift),
        emitLocalPt(fr, x0 - nx, y0 - ny, lift),
        emitLocalPt(fr, x1 - nx, y1 - ny, lift),
        emitLocalPt(fr, x1 + nx, y1 + ny, lift),
        col[0], col[1], col[2], col[3]
      );
    }

    function emitArc2D(fr, cx, cy, rIn, rOut, aStart, aEnd, segs, col, lift) {
      for (let i = 0; i < segs; i++) {
        const t0 = aStart + ((aEnd - aStart) * i) / segs;
        const t1 = aStart + ((aEnd - aStart) * (i + 1)) / segs;
        const c0 = Math.cos(t0), s0 = Math.sin(t0);
        const c1 = Math.cos(t1), s1 = Math.sin(t1);
        emitter.quad(
          emitLocalPt(fr, cx + c0 * rIn, cy + s0 * rIn, lift),
          emitLocalPt(fr, cx + c0 * rOut, cy + s0 * rOut, lift),
          emitLocalPt(fr, cx + c1 * rOut, cy + s1 * rOut, lift),
          emitLocalPt(fr, cx + c1 * rIn, cy + s1 * rIn, lift),
          col[0], col[1], col[2], col[3]
        );
      }
    }

    function getPlatePolygonC(primType, r) {
      if (primType === "headDome") {
        return [[r * 1.15, 0], [r * 0.65, r * 0.85], [-r * 0.75, r * 1.05], [-r * 0.55, 0], [-r * 0.75, -r * 1.05], [r * 0.65, -r * 0.85]];
      }
      if (primType === "trapezoid") {
        return [[r * 0.75, -r * 0.95], [r * 0.75, r * 0.95], [-r * 0.75, r * 1.12], [-r * 0.75, -r * 1.12]];
      }
      if (primType === "tailCone") {
        return [[r * 0.8, -r * 0.85], [r * 0.8, r * 0.85], [-r * 1.25, 0]];
      }
      if (primType === "diamondWide") {
        return [[r * 1.2, 0], [0, r * 1.15], [-r * 0.95, 0], [0, -r * 1.15]];
      }
      if (primType === "diamond") {
        return [[r * 1.0, 0], [0, r * 1.05], [-r * 1.0, 0], [0, -r * 1.05]];
      }
      if (primType === "hexWide") {
        return [[r * 0.9, -r * 0.55], [r * 0.9, r * 0.55], [0, r * 1.1], [-r * 0.9, r * 0.55], [-r * 0.9, -r * 0.55], [0, -r * 1.1]];
      }
      const pts = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        pts.push([Math.cos(a) * r * 0.92, Math.sin(a) * r * 1.05]);
      }
      return pts;
    }

    function getPlatePolygonFH(primType, r) {
      if (primType === "hex") {
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          pts.push([Math.cos(a) * r * 1.06, Math.sin(a) * r * 0.92]);
        }
        return pts;
      }
      if (primType === "diamond") {
        return [[r * 1.2, 0], [0, r * 1.02], [-r * 1.18, 0], [0, -r * 1.02]];
      }
      if (primType === "dome") {
        return [[r * 1.15, 0], [r * 0.55, r * 0.92], [-r * 0.8, r * 1.0], [-r * 0.8, -r * 1.0], [r * 0.55, -r * 0.92]];
      }
      if (primType === "trapezoid") {
        return [[r * 0.85, -r * 0.95], [r * 0.85, r * 0.95], [-r * 0.85, r * 0.78], [-r * 0.85, -r * 0.78]];
      }
      const pts = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        pts.push([Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.92]);
      }
      return pts;
    }

    function drawEyes3D(fr, cx, cy, ang, eyeX, eyeY, eyeR, colSclera, colPupil, lift) {
      for (const side of [-1, 1]) {
        const pe = transform2D(eyeX, side * eyeY, cx, cy, ang);
        const pp = transform2D(eyeX + eyeR * 0.35, side * eyeY, cx, cy, ang);
        emitDisk2D(fr, pe[0], pe[1], eyeR, eyeR, 8, colSclera, lift);
        emitDisk2D(fr, pp[0], pp[1], eyeR * 0.52, eyeR * 0.52, 7, colPupil, lift + 0.3);
      }
    }

    function drawLizardCreature3D(c, fr, scfg, popScale, alphaMul) {
      const lz = ensureLizardState(c, false);
      const tr = lz.traits;
      const mono = Boolean(c.monochrome);
      const baseRgb = mono ? [0.88, 0.90, 0.93] : tr.baseRgb;
      const darkRgb = mono ? [0.24, 0.26, 0.30] : tr.darkRgb;
      const crestRgb = mono ? [1.0, 1.0, 1.0] : tr.crestRgb;
      const effSize = LIZARD_BASE_SCALE * tr.sizeMult * params.size * popScale;
      const spine = lz.spine;

      // 1. Ombre portée ruban sous les 15 segments (ordre peintre exact de h2_bebete.js)
      for (let i = 0; i < LIZARD_SPINE_COUNT - 1; i++) {
        const s0 = spine[i];
        const s1 = spine[i + 1];
        const w0 = LIZARD_SPINE_WIDTHS[i] * effSize * s0.scaleK * 1.22;
        const w1 = LIZARD_SPINE_WIDTHS[i + 1] * effSize * s1.scaleK * 1.22;
        emitter.emitSegmentRibbon(
          s0.pos, s0.normal, [s0.right[0] * w0, s0.right[1] * w0, s0.right[2] * w0],
          s1.pos, s1.normal, [s1.right[0] * w1, s1.right[1] * w1, s1.right[2] * w1],
          0.0, 0.0, 0.0, 0.28 * alphaMul, 0.002 * effSize * s0.scaleK
        );
      }

      // 2. Ombres sous les 4 pieds (avant toutes les pattes IK, comme emitLegsSet)
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const hip = spine[leg.def.spineIdx];
        const kSeg = hip.scaleK * effSize;
        const fRadius = (leg.stepping ? 0.011 : 0.015) * kSeg;
        const fn = leg.dispNormal;
        const fRef = projectToPlane(vSub(leg.dispPos, leg.kneePos), fn);
        const ff = Math.hypot(fRef[0], fRef[1], fRef[2]) > 1e-5 ? vNorm(fRef) : vNorm(projectToPlane(vCross(fn, hip.right), fn));
        const rr = vNorm(vCross(ff, fn));
        const fc = vAddScaled(leg.dispPos, fn, 0.0015 * kSeg);
        emitter.emitDisk(fc, fn, rr, ff, fRadius, fRadius, 6, 0, 0, 0, (leg.stepping ? 0.16 : 0.25) * alphaMul);
      }

      // 3. Les 4 pattes IK reptiliennes + genoux + griffes triangulaires
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const hip = spine[leg.def.spineIdx];
        const kSeg = hip.scaleK * effSize;
        const hipPos = leg.shoulderPos;
        const kneePos = leg.kneePos;
        const footPos = leg.footRenderPos;
        const legNorm = vNorm([
          hip.normal[0] + leg.dispNormal[0],
          hip.normal[1] + leg.dispNormal[1],
          hip.normal[2] + leg.dispNormal[2]
        ]);
        const limbW1 = 0.0115 * kSeg;
        const limbW2 = 0.0085 * kSeg;
        const limbW3 = 0.0060 * kSeg;

        const dirUpper = vSub(kneePos, hipPos);
        const sideUCand = vCross(dirUpper, hip.normal);
        const sideU = Math.hypot(sideUCand[0], sideUCand[1], sideUCand[2]) > 1e-5
          ? vNorm(sideUCand)
          : vNorm(projectToPlane(hip.right, hip.normal));

        const dirLower = vSub(footPos, kneePos);
        const sideLCand = vCross(dirLower, leg.dispNormal);
        let sideL = Math.hypot(sideLCand[0], sideLCand[1], sideLCand[2]) > 1e-5
          ? vNorm(sideLCand)
          : sideU.slice();
        if (vDot(sideU, sideL) < 0.0) sideL = [-sideL[0], -sideL[1], -sideL[2]];
        const kSum = [sideU[0] + sideL[0], sideU[1] + sideL[1], sideU[2] + sideL[2]];
        const sideK = Math.hypot(kSum[0], kSum[1], kSum[2]) > 1e-5 ? vNorm(kSum) : sideU;

        const hL = vAddScaled(hipPos, sideU, -limbW1);
        const hR = vAddScaled(hipPos, sideU, limbW1);
        const kL = vAddScaled(kneePos, sideK, -limbW2);
        const kR = vAddScaled(kneePos, sideK, limbW2);
        emitter.quad(hL, hR, kR, kL, darkRgb[0], darkRgb[1], darkRgb[2], 0.98 * alphaMul);

        const fL = vAddScaled(footPos, sideL, -limbW3);
        const fR = vAddScaled(footPos, sideL, limbW3);
        emitter.quad(kL, kR, fR, fL, baseRgb[0], baseRgb[1], baseRgb[2], 0.98 * alphaMul);

        const jDir = vNorm(projectToPlane(dirUpper, legNorm));
        const jSide = vNorm(vCross(jDir, legNorm));
        emitter.emitDisk(kneePos, legNorm, jSide, jDir, limbW2 * 1.15, limbW2 * 1.15, 6, baseRgb[0] * 0.85, baseRgb[1] * 0.85, baseRgb[2] * 0.85, 0.98 * alphaMul);

        const fProj = projectToPlane(dirLower, leg.dispNormal);
        const fDir = Math.hypot(fProj[0], fProj[1], fProj[2]) > 1e-5
          ? vNorm(fProj)
          : vNorm(projectToPlane(vCross(leg.dispNormal, hip.right), leg.dispNormal));
        const fSide = vNorm(vCross(fDir, leg.dispNormal));
        const pawLen = 0.016 * kSeg;
        const pawW = 0.013 * kSeg;
        const pTip = vAddScaled(footPos, fDir, pawLen);
        const pL = vAddScaled(vAddScaled(footPos, fDir, pawLen * 0.35), fSide, -pawW);
        const pR = vAddScaled(vAddScaled(footPos, fDir, pawLen * 0.35), fSide, pawW);
        emitter.tri(footPos, pL, pTip, crestRgb[0], crestRgb[1], crestRgb[2], 0.98 * alphaMul);
        emitter.tri(footPos, pTip, pR, crestRgb[0], crestRgb[1], crestRgb[2], 0.98 * alphaMul);
      }

      // 4. Corps facetté 3D à arête dorsale + rayures + crête dorsale (identique à emitLizard)
      for (let i = 0; i < LIZARD_SPINE_COUNT - 1; i++) {
        const s0 = spine[i];
        const s1 = spine[i + 1];
        const k0 = effSize * s0.scaleK;
        const k1 = effSize * s1.scaleK;
        const w0 = LIZARD_SPINE_WIDTHS[i] * k0;
        const w1 = LIZARD_SPINE_WIDTHS[i + 1] * k1;
        const h0 = LIZARD_SPINE_HEIGHTS[i] * k0;
        const h1 = LIZARD_SPINE_HEIGHTS[i + 1] * k1;
        const lift0 = 0.004 * k0;
        const lift1 = 0.004 * k1;

        const l0 = [s0.pos[0] - s0.right[0] * w0 + s0.normal[0] * lift0, s0.pos[1] - s0.right[1] * w0 + s0.normal[1] * lift0, s0.pos[2] - s0.right[2] * w0 + s0.normal[2] * lift0];
        const r0 = [s0.pos[0] + s0.right[0] * w0 + s0.normal[0] * lift0, s0.pos[1] + s0.right[1] * w0 + s0.normal[1] * lift0, s0.pos[2] + s0.right[2] * w0 + s0.normal[2] * lift0];
        const c0 = [s0.pos[0] + s0.normal[0] * (h0 + lift0), s0.pos[1] + s0.normal[1] * (h0 + lift0), s0.pos[2] + s0.normal[2] * (h0 + lift0)];

        const l1 = [s1.pos[0] - s1.right[0] * w1 + s1.normal[0] * lift1, s1.pos[1] - s1.right[1] * w1 + s1.normal[1] * lift1, s1.pos[2] - s1.right[2] * w1 + s1.normal[2] * lift1];
        const r1 = [s1.pos[0] + s1.right[0] * w1 + s1.normal[0] * lift1, s1.pos[1] + s1.right[1] * w1 + s1.normal[1] * lift1, s1.pos[2] + s1.right[2] * w1 + s1.normal[2] * lift1];
        const c1 = [s1.pos[0] + s1.normal[0] * (h1 + lift1), s1.pos[1] + s1.normal[1] * (h1 + lift1), s1.pos[2] + s1.normal[2] * (h1 + lift1)];

        const stripe = (i % 2 === 0) ? 1.0 : 0.86;
        emitter.quad(l0, c0, c1, l1, baseRgb[0] * stripe, baseRgb[1] * stripe, baseRgb[2] * stripe, alphaMul);
        emitter.quad(c0, r0, r1, c1, darkRgb[0] * stripe, darkRgb[1] * stripe, darkRgb[2] * stripe, alphaMul);

        if (i >= 2 && i <= 9) {
          const fin0 = vAddScaled(c0, s0.normal, 0.008 * k0);
          const fin1 = vAddScaled(c1, s1.normal, 0.008 * k1);
          emitter.quad(c0, fin0, fin1, c1, crestRgb[0], crestRgb[1], crestRgb[2], 0.95 * alphaMul);
        }
      }

      // 5. Yeux Dinoscopiques sur la tête (vertèbre 1)
      const head = spine[1];
      const snout = spine[0];
      const kh = effSize * head.scaleK;
      const eyeR = 0.0085 * kh;
      const eyeForward = vNorm(vSub(snout.pos, head.pos));
      for (let side = -1; side <= 1; side += 2) {
        const eCenter = [
          head.pos[0] + head.right[0] * (0.024 * side * kh) + head.normal[0] * (0.025 * kh) + eyeForward[0] * (0.008 * kh),
          head.pos[1] + head.right[1] * (0.024 * side * kh) + head.normal[1] * (0.025 * kh) + eyeForward[1] * (0.008 * kh),
          head.pos[2] + head.right[2] * (0.024 * side * kh) + head.normal[2] * (0.025 * kh) + eyeForward[2] * (0.008 * kh)
        ];
        emitter.emitDisk(eCenter, head.normal, head.right, eyeForward, eyeR, eyeR, 6, 0.98, 0.96, 0.85, alphaMul);
        const pCenter = vAddScaled(eCenter, head.normal, 0.003 * kh);
        emitter.emitDisk(pCenter, head.normal, head.right, eyeForward, eyeR * 0.52, eyeR * 0.52, 6, 0.05, 0.06, 0.08, alphaMul);
      }
    }

    function drawCreature3D(c, scfg, isMe) {
      const fr = xyToSphereFrame(c.x, c.y, scfg);
      const g = c.genome;
      const mono = Boolean(c.monochrome);
      const isLiz = params.skinMode === "lizard";
      const lizHue = isLiz ? ensureLizardState(c, false).traits.hue : null;
      const faded = !isMe && c.online === false;
      let alphaMul = faded ? 0.42 : 1.0;
      let popScale = 1.0;
      let popRot = 0.0;
      if (c.appearAnim) {
        const t = clamp(c.appearAnim.elapsed / c.appearAnim.duration, 0, 1);
        const inv = 1 - t;
        const easeOut = 1 - inv * inv * inv;
        alphaMul *= Math.min(1, t / 0.55);
        popScale = 0.38 + 0.62 * easeOut + Math.sin(t * Math.PI) * 0.08 * inv;
        popRot = inv * inv * 0.32 * c.appearAnim.spinDir;
      }

      // Anneau Hôte N&B (pulsant en Mode Chat) et anneau joueur discret (uniquement en BioGen)
      if (mono) {
        const tNow = nowPerf();
        const pulse = chatModeEnabled ? (0.55 + 0.35 * Math.sin(tNow * 0.005)) : 0.36;
        const ringR = chatModeEnabled ? (34 + Math.sin(tNow * 0.005) * 3) : 31;
        emitArc2D(fr, 0, 0, ringR, ringR + (chatModeEnabled ? 2.6 : 1.8), 0, Math.PI * 2, 24, [1, 1, 1, pulse * alphaMul], 0.8);
        if (chatModeEnabled) {
          emitArc2D(fr, 0, 0, ringR + 4.5, ringR + 6.0, 0, Math.PI * 2, 24, [1, 1, 1, pulse * 0.34 * alphaMul], 0.8);
        }
      } else if (isMe && !isLiz) {
        const hc = hslToRgb01(g.hue || 195, 95, 65);
        emitArc2D(fr, 0, 0, 32, 34, 0, Math.PI * 2, 22, [hc[0], hc[1], hc[2], 0.34 * alphaMul], 0.6);
      }

      // Arcs lumineux pendant le Swing
      if (c.swing && c.swingEnv > 0.02) {
        const env = c.swingEnv;
        const hue = isLiz ? (lizHue || 154) : (typeof g.hue === "number" ? g.hue : 195);
        const arcR = 26 + env * 12;
        const startA = c.angle - Math.PI * 0.65;
        const c1 = mono ? [1, 1, 1] : hslToRgb01(hue, 95, 74);
        const c2 = mono ? [1, 1, 1] : hslToRgb01((hue + 40) % 360, 95, 78);
        emitArc2D(fr, 0, 0, arcR, arcR + 2.4, startA, startA + Math.PI * 1.15, 16, [c1[0], c1[1], c1[2], env * 0.65 * alphaMul], 1.1);
        emitArc2D(fr, 0, 0, arcR + 5.5, arcR + 7.2, startA + Math.PI, startA + Math.PI * 1.9, 14, [c2[0], c2[1], c2[2], env * 0.35 * alphaMul], 1.1);
      }

      if (isLiz) {
        drawLizardCreature3D(c, fr, scfg, popScale, alphaMul);
        return fr;
      }

      const drawAngleOffset = popRot;
      const sc = popScale;

      if (c.isLocalEuBot) {
        // Pattes du génome + disque EU à 12 étoiles dorées déformable
        const rimCol = mono ? [0.95, 0.95, 0.95, 0.9] : [...hslToRgb01(g.hue || 45, 95, 76), 0.9];
        const legCol = mono ? [0.7, 0.7, 0.7, 0.9] : [...hslToRgb01(g.accentHue || 200, 88, 65), 0.9];
        const pairs = g.legPairs || 3;
        for (let p = 0; p < pairs; p++) {
          const frac = pairs === 1 ? 0 : (p / (pairs - 1)) * 2 - 1;
          const hx = frac * 16;
          const sw = Math.sin(simTime * 5.0 + p * 1.1) * 10;
          for (const side of [-1, 1]) {
            const p0 = transform2D(hx, side * 18, 0, 0, c.angle + drawAngleOffset, sc, sc);
            const p1 = transform2D(hx + sw * 0.5, side * 30, 0, 0, c.angle + drawAngleOffset, sc, sc);
            const p2 = transform2D(hx + sw, side * 44, 0, 0, c.angle + drawAngleOffset, sc, sc);
            emitLine2D(fr, p0[0], p0[1], p1[0], p1[1], 3.4, legCol, 1.2);
            emitLine2D(fr, p1[0], p1[1], p2[0], p2[1], 2.5, rimCol, 1.3);
          }
        }
        const spdRatio = Math.min(1, c.speed / Math.max(1, c.maxSpeed));
        const breath = Math.sin(simTime * 3.2 + (c.pulsePhase || 0)) * 0.04;
        const stretch = 1 + breath + Math.sin(simTime * 7.0) * (0.045 + 0.1 * spdRatio + 0.14 * (c.swingEnv || 0));
        const squash = 1 / Math.sqrt(Math.max(0.72, stretch));
        const bodyR = 26 * sc;
        emitDisk2D(fr, 0, 0, bodyR * stretch, bodyR * squash, 20, [0.0, 0.20, 0.60, 0.98 * alphaMul], 2.4, c.angle);
        emitArc2D(fr, 0, 0, bodyR - 1.5, bodyR + 1.2, 0, Math.PI * 2, 22, rimCol, 2.7);
        let logoRot = Math.sin(simTime * 4.5) * (0.06 + 0.12 * spdRatio);
        if (c.swing) {
          const tS = Math.min(1, c.swing.elapsed / Math.max(0.001, c.swing.duration));
          logoRot += c.swing.totalAngle * (tS * tS * (3 - 2 * tS));
        }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5 + logoRot;
          emitDisk2D(fr, Math.cos(a) * bodyR * 0.68, Math.sin(a) * bodyR * 0.68, 2.6 * sc, 2.6 * sc, 6, [1.0, 0.80, 0.0, alphaMul], 3.0);
        }
        return fr;
      }

      if (c.type === "C") {
        const joints = c.joints || [];
        const legCol = [...hslToRgb01(g.accentHue, mono ? 0 : 85, 66), 0.9 * alphaMul];
        const footCol = [...hslToRgb01(g.hue, mono ? 0 : 95, 78), 0.95 * alphaMul];
        const legSwingBoost = 1 + (c.swingEnv || 0) * Math.min(1.6, c.swingLegAmp || 0) * 0.72;

        if (g.tailFork && joints.length > 0) {
          const tj = joints[joints.length - 1];
          const td = metricDelta(c.x, c.y, tj.x, tj.y);
          const tdx = td.dx;
          const tdy = td.dy;
          const tailR = g.segments[joints.length - 1].radius;
          const spread = 0.35 + Math.sin(c.swimPhase) * 0.08;
          const o = transform2D(-tailR * 0.6, 0, tdx, tdy, tj.angle + drawAngleOffset, sc, sc);
          const f1 = transform2D(-tailR * 1.7, -tailR * spread * 2.2, tdx, tdy, tj.angle + drawAngleOffset, sc, sc);
          const f2 = transform2D(-tailR * 1.7, tailR * spread * 2.2, tdx, tdy, tj.angle + drawAngleOffset, sc, sc);
          emitLine2D(fr, o[0], o[1], f1[0], f1[1], 2.5, legCol, 1.3);
          emitLine2D(fr, o[0], o[1], f2[0], f2[1], 2.5, legCol, 1.3);
        }

        for (let i = joints.length - 1; i >= 0; i--) {
          const j = joints[i];
          const seg = g.segments[i];
          const jd = metricDelta(c.x, c.y, j.x, j.y);
          const jx = jd.dx * sc;
          const jy = jd.dy * sc;
          const ang = j.angle + drawAngleOffset;
          const t = joints.length === 1 ? 0 : i / (joints.length - 1);

          // Pattes articulées fémur + tibia
          for (let p = 0; p < seg.legPairs; p++) {
            const offsetX = seg.legPairs > 1 ? (p === 0 ? seg.radius * 0.28 : -seg.radius * 0.28) : 0;
            const femurLen = seg.legLength * 0.55;
            const tibiaLen = seg.legLength * 0.55;
            const phaseBase = c.swimPhase - (i * 1.15 + p * 0.55);
            for (const side of [-1, 1]) {
              const sp = phaseBase + (side === 1 ? Math.PI * 0.65 : 0);
              const sw = Math.sin(sp) * 0.58 * legSwingBoost;
              const kb = (0.35 + 0.35 * Math.cos(sp)) * (-side) * (0.7 + 0.3 * legSwingBoost);
              const rx = offsetX;
              const ry = side * seg.radius * 0.82;
              const fa = side * Math.PI * 0.5 + sw * side;
              const kx = rx + Math.cos(fa) * femurLen;
              const ky = ry + Math.sin(fa) * femurLen;
              const ta = fa + kb;
              const fx = kx + Math.cos(ta) * tibiaLen;
              const fy = ky + Math.sin(ta) * tibiaLen;
              const w0 = transform2D(rx, ry, jx, jy, ang, sc, sc);
              const w1 = transform2D(kx, ky, jx, jy, ang, sc, sc);
              const w2 = transform2D(fx, fy, jx, jy, ang, sc, sc);
              emitLine2D(fr, w0[0], w0[1], w1[0], w1[1], 2.6, legCol, 1.1);
              emitLine2D(fr, w1[0], w1[1], w2[0], w2[1], 2.3, legCol, 1.1);
              emitDisk2D(fr, w2[0], w2[1], 2.1 * sc, 2.1 * sc, 6, footCol, 1.4);
            }
          }

          if (i === 0 && g.hasAntennae) {
            const antWave = Math.sin(c.swimPhase * 0.8) * 0.18;
            for (const side of [-1, 1]) {
              const a0 = transform2D(seg.radius * 0.8, side * seg.radius * 0.35, jx, jy, ang, sc, sc);
              const a1 = transform2D(seg.radius * 1.45, side * seg.radius * (0.85 + side * antWave), jx, jy, ang, sc, sc);
              const a2 = transform2D(seg.radius * 1.85, side * seg.radius * (0.55 + side * antWave), jx, jy, ang, sc, sc);
              emitLine2D(fr, a0[0], a0[1], a1[0], a1[1], 2.0, legCol, 1.8);
              emitLine2D(fr, a1[0], a1[1], a2[0], a2[1], 1.7, legCol, 1.8);
            }
          }

          const lightness = Math.round(54 - t * 14);
          const fillC = [...hslToRgb01((g.hue + i * 6) % 360, mono ? 0 : 78, lightness), alphaMul];
          const strokeC = [...hslToRgb01(g.hue, mono ? 0 : 95, 80), 0.9 * alphaMul];
          const polyLocal = getPlatePolygonC(seg.primType, seg.radius).map((pt) => transform2D(pt[0], pt[1], jx, jy, ang, sc, sc));
          emitPoly3D(fr, polyLocal, fillC, strokeC, 2.0, 2.0 + (joints.length - i) * 0.15);

          if (i === 0) {
            const eyeR = Math.max(2.8, seg.radius * 0.18) * sc;
            drawEyes3D(fr, jx, jy, ang, seg.radius * 0.38 * sc, seg.radius * 0.48 * sc, eyeR, [0.97, 0.98, 0.99, alphaMul], [0.03, 0.06, 0.10, alphaMul], 3.1);
          }
        }
      } else if (c.type === "F") {
        // Pattes FABRIK (joints stockés en coordonnées déroulées autour de c.x, c.y)
        for (const leg of c.legs) {
          const pts = leg.joints;
          if (!pts || pts.length < 2) continue;
          const fd = metricDelta(c.x, c.y, leg.footX, leg.footY);
          const fx = fd.dx * sc;
          const fy = fd.dy * sc;
          emitDisk2D(fr, fx, fy + 2, leg.isStepping ? 2.5 : 3.6, leg.isStepping ? 2.5 : 3.6, 7, [0, 0, 0, (leg.isStepping ? 0.28 : 0.48) * alphaMul], 0.4);

          for (let s = 0; s < pts.length - 1; s++) {
            const x1 = (pts[s].x - c.x) * sc;
            const y1 = (pts[s].y - c.y) * sc;
            const x2 = (pts[s + 1].x - c.x) * sc;
            const y2 = (pts[s + 1].y - c.y) * sc;
            const thick = Math.max(2.2, 4.6 - s * 0.85) * sc;
            const scCol = [...hslToRgb01((g.accentHue + s * 10) % 360, mono ? 0 : 82, 52 + s * 6), alphaMul];
            emitLine2D(fr, x1, y1, x2, y2, thick, scCol, 1.2);
          }
          for (let s = 1; s < pts.length - 1; s++) {
            const jCol = [...hslToRgb01(g.hue, mono ? 0 : 90, 76), alphaMul];
            emitDisk2D(fr, (pts[s].x - c.x) * sc, (pts[s].y - c.y) * sc, 2.5 * sc, 2.5 * sc, 6, jCol, 1.5);
          }
          const tip = pts[pts.length - 1];
          const tipCol = leg.isStepping ? (mono ? [1, 1, 1, alphaMul] : [1.0, 0.94, 0.54, alphaMul]) : [...hslToRgb01(g.hue, mono ? 0 : 95, 82), alphaMul];
          emitDisk2D(fr, (tip.x - c.x) * sc, (tip.y - c.y) * sc, 3.6 * sc, 3.6 * sc, 7, tipCol, 1.7);
        }

        const ang = c.angle + drawAngleOffset;
        for (let i = g.plates.length - 1; i >= 0; i--) {
          const pl = g.plates[i];
          const fillC = [...hslToRgb01((g.hue + i * 8) % 360, mono ? 0 : 78, 52 - i * 8), alphaMul];
          const strokeC = [...hslToRgb01(g.hue, mono ? 0 : 95, 82), 0.92 * alphaMul];
          const poly = getPlatePolygonFH(pl.primType, pl.r).map((pt) => transform2D(pl.localX + pt[0], pt[1], 0, 0, ang, sc, sc));
          emitPoly3D(fr, poly, fillC, strokeC, 2.0, 2.2 + (g.plates.length - i) * 0.2);
          if (i === 0) {
            const eyeR = Math.max(2.8, pl.r * 0.18) * sc;
            drawEyes3D(fr, 0, 0, ang, (pl.localX + pl.r * 0.45) * sc, pl.r * 0.42 * sc, eyeR, [0.97, 0.98, 0.99, alphaMul], [0.03, 0.06, 0.10, alphaMul], 3.2);
          }
        }
      } else if (c.type === "G") {
        const pal = mono ? MONO_PALETTE_G : FLAT_PALETTES_G[g.paletteIdx % FLAT_PALETTES_G.length];
        const cBody = [...hexRgb(pal.body), alphaMul];
        const cRear = [...hexRgb(pal.rear), alphaMul];
        const cLegs = [...hexRgb(pal.legs), alphaMul];
        const cAcc = [...hexRgb(pal.accent), alphaMul];
        const cDark = [0.015, 0.03, 0.07, alphaMul];
        const scaleG = (g.bodyScale || 1.0) * sc;
        const sx = (1 + (c.bodyCompress || 0)) * scaleG;
        const sy = (1 - (c.bodyCompress || 0) * 0.5) * scaleG;
        const ang = c.angle + drawAngleOffset;

        const pairs = g.legPairs || 2;
        const legLen = g.legLength || 1.0;
        const startX = pairs === 1 ? 2 : 9;
        const endX = pairs === 1 ? 2 : -12;
        const spanX = startX - endX;

        for (let i = 0; i < pairs; i++) {
          const frac = pairs === 1 ? 0.5 : i / (pairs - 1);
          const ax = startX - frac * spanX;
          const ay = 11.5 - Math.abs(frac - 0.35) * 4.0;
          for (const side of [-1, 1]) {
            const kin = computeLimbKinematicsG(c, i, side);
            const sw = kin.swingAngle;
            const ext = kin.extension;
            if (g.legStyle === 0) {
              const femurL = 10.5 * legLen;
              const tibiaL = 12.0 * legLen * ext;
              const fa = side * (Math.PI * 0.5 - sw);
              const kb = side * (0.35 + (1 - ext) * 1.45);
              const kx = ax + Math.cos(fa) * femurL;
              const ky = side * ay + Math.sin(fa) * femurL;
              const fx = kx + Math.cos(fa + kb) * tibiaL;
              const fy = ky + Math.sin(fa + kb) * tibiaL;
              const p0 = transform2D(ax, side * ay, 0, 0, ang, sx, sy);
              const p1 = transform2D(kx, ky, 0, 0, ang, sx, sy);
              const p2 = transform2D(fx, fy, 0, 0, ang, sx, sy);
              emitLine2D(fr, p0[0], p0[1], p1[0], p1[1], 5.0 * scaleG, cDark, 1.0);
              emitLine2D(fr, p1[0], p1[1], p2[0], p2[1], 5.0 * scaleG, cDark, 1.0);
              emitLine2D(fr, p0[0], p0[1], p1[0], p1[1], 3.0 * scaleG, cLegs, 1.2);
              emitLine2D(fr, p1[0], p1[1], p2[0], p2[1], 3.0 * scaleG, cLegs, 1.2);
              emitDisk2D(fr, p1[0], p1[1], 2.1 * scaleG, 2.1 * scaleG, 7, cAcc, 1.5);
            } else {
              const la = side * (Math.PI * 0.48 - sw);
              const reach = (g.legStyle === 1 ? 16.5 : 18.0) * legLen * ext;
              const pts = [
                [0, -2.5],
                [reach * 0.7, side * -3.6],
                [reach, side * 2.8],
                [reach * 0.45, 2.2]
              ].map((pt) => {
                const rpt = transform2D(pt[0], pt[1], ax, side * ay, la, 1, 1);
                return transform2D(rpt[0], rpt[1], 0, 0, ang, sx, sy);
              });
              emitPoly3D(fr, pts, cLegs, cDark, 1.5, 1.2);
              const hp = transform2D(ax, side * ay, 0, 0, ang, sx, sy);
              emitDisk2D(fr, hp[0], hp[1], 2.0 * scaleG, 2.0 * scaleG, 6, cAcc, 1.5);
            }
          }
        }

        // Bloc arrière articulé
        if (g.tailStyle !== 3 || g.gaitMode === 5) {
          const tAng = c.rearJointAngle || 0;
          const tailPoly = (g.tailStyle === 1)
            ? [[1, 7.5], [-17, 0], [1, -7.5]]
            : (g.tailStyle === 2)
              ? [[1, 5.5], [-14, 8.5], [-8, 0], [-14, -8.5], [1, -5.5]]
              : [[-14, -7.5], [1, -7.5], [1, 7.5], [-14, 7.5]];
          const wTail = tailPoly.map((pt) => {
            const r = transform2D(pt[0], pt[1], -16.5, 0, tAng, 1, 1);
            return transform2D(r[0], r[1], 0, 0, ang, sx, sy);
          });
          emitPoly3D(fr, wTail, cRear, cDark, 1.6, 1.8);
          const hp = transform2D(-16.5, 0, 0, 0, ang, sx, sy);
          emitDisk2D(fr, hp[0], hp[1], 2.4 * scaleG, 2.4 * scaleG, 7, cAcc, 2.6);
        }

        // Carapace / Blocs centraux
        if (g.bodyShape === 0) {
          const bPts = [[-16, -11.5], [6, -11.5], [6, 11.5], [-16, 11.5]].map((p) => transform2D(p[0], p[1], 0, 0, ang, sx, sy));
          emitPoly3D(fr, bPts, cBody, cDark, 1.8, 2.2);
          const hPts = [[-2, -9.5], [13, -9.5], [13, 9.5], [-2, 9.5]].map((pt) => {
            const r = transform2D(pt[0], pt[1], 6, 0, c.headJointAngle || 0, 1, 1);
            return transform2D(r[0], r[1], 0, 0, ang, sx, sy);
          });
          emitPoly3D(fr, hPts, cBody, cDark, 1.8, 2.4);
          const hp = transform2D(6, 0, 0, 0, ang, sx, sy);
          emitDisk2D(fr, hp[0], hp[1], 2.3 * scaleG, 2.3 * scaleG, 7, cAcc, 2.8);
        } else {
          const bPoly = g.bodyShape === 1
            ? [[21, 0], [-1, 15.5], [-18, 0], [-1, -15.5]]
            : g.bodyShape === 2
              ? [[19, 0], [11, 14.5], [-12, 14.5], [-17, 8], [-17, -8], [-12, -14.5], [11, -14.5]]
              : g.bodyShape === 3
                ? [[18, -10], [18, 10], [-18, 10], [-18, -10]]
                : [[19, 0], [8, 13.5], [-12, 13.5], [-19, 0], [-12, -13.5], [8, -13.5]];
          emitPoly3D(fr, bPoly.map((p) => transform2D(p[0], p[1], 0, 0, ang, sx, sy)), cBody, cDark, 1.8, 2.2);
        }

        // Yeux G
        const hOff = g.bodyShape === 0 ? (c.headJointAngle || 0) : 0;
        for (const side of [-1, 1]) {
          const el = g.bodyShape === 0 ? transform2D(5, side * 5.2, 6, 0, hOff, 1, 1) : [11, side * 5.2];
          const ew = transform2D(el[0], el[1], 0, 0, ang, sx, sy);
          const pw = transform2D(el[0] + 1, el[1], 0, 0, ang, sx, sy);
          emitDisk2D(fr, ew[0], ew[1], 3.2 * scaleG, 3.2 * scaleG, 8, cAcc, 3.1);
          emitDisk2D(fr, pw[0], pw[1], 1.5 * scaleG, 1.5 * scaleG, 7, cDark, 3.3);
        }
      } else {
        // Type H : HydroStroke (rames articulées, membranes palmées, pointes nageoires & corps contourné)
        for (const leg of c.legs) {
          const pts = leg.joints;
          if (!pts || pts.length < 2) continue;
          if (leg.isPullingWater && leg.webExpansion > 0.12) {
            const webCol = [...hslToRgb01(g.accentHue, mono ? 0 : 95, 68), (0.18 + leg.webExpansion * 0.34) * alphaMul];
            const poly = pts.map((p) => [(p.x - c.x) * sc, (p.y - c.y) * sc]);
            const mid = pts[Math.floor(pts.length / 2)];
            const last = pts[pts.length - 1];
            const trailA = (last.angle || 0) + leg.side * Math.PI * 0.5;
            const bulge = (8 + leg.webExpansion * 10) * g.legSpanScale;
            poly.push([(mid.x - c.x + Math.cos(trailA) * bulge) * sc, (mid.y - c.y + Math.sin(trailA) * bulge) * sc]);
            emitPoly3D(fr, poly, webCol, null, 0, 0.9);
          }
          for (let s = 0; s < pts.length - 1; s++) {
            const thick = Math.max(2.0, 4.8 - s * 0.72) * sc;
            const lgt = leg.isPullingWater ? (60 + s * 5) : (44 + s * 4);
            const sCol = [...hslToRgb01((g.accentHue + s * 8) % 360, mono ? 0 : 85, lgt), alphaMul];
            emitLine2D(fr, (pts[s].x - c.x) * sc, (pts[s].y - c.y) * sc, (pts[s + 1].x - c.x) * sc, (pts[s + 1].y - c.y) * sc, thick, sCol, 1.3);
          }
          const tip = pts[pts.length - 1];
          const prev = pts[pts.length - 2];
          const tipA = tip.angle !== undefined ? tip.angle : Math.atan2(tip.y - prev.y, tip.x - prev.x);
          const finL = (8.5 + leg.webExpansion * 3.5) * g.legSpanScale;
          const finS = (1.5 + leg.webExpansion * 6.2) * g.legSpanScale;
          const finPoly = [[0, 0], [finL * 0.75, -finS], [finL, 0], [finL * 0.75, finS]].map((pt) =>
            transform2D(pt[0], pt[1], (tip.x - c.x) * sc, (tip.y - c.y) * sc, tipA, sc, sc)
          );
          const finFill = leg.isPullingWater
            ? [...hslToRgb01(g.hue, mono ? 0 : 95, 76), 0.92 * alphaMul]
            : [...hslToRgb01(g.accentHue, mono ? 0 : 70, 55), 0.65 * alphaMul];
          emitPoly3D(fr, finPoly, finFill, [...hslToRgb01(g.hue, mono ? 0 : 95, 88), 0.9 * alphaMul], 1.2, 1.5);
        }

        const ang = c.angle + drawAngleOffset;
        for (let i = g.plates.length - 1; i >= 0; i--) {
          const pl = g.plates[i];
          const fillC = [...hslToRgb01((g.hue + i * 8) % 360, mono ? 0 : 78, 52 - i * 8), alphaMul];
          const strokeC = [...hslToRgb01(g.hue, mono ? 0 : 95, 82), 0.92 * alphaMul];
          const poly = getPlatePolygonFH(pl.primType, pl.r).map((pt) => transform2D(pl.localX + pt[0], pt[1], 0, 0, ang, sc, sc));
          emitPoly3D(fr, poly, fillC, strokeC, 2.0, 2.2 + (g.plates.length - i) * 0.2);
          if (i === 0) {
            const eyeR = Math.max(2.8, pl.r * 0.18) * sc;
            drawEyes3D(fr, 0, 0, ang, (pl.localX + pl.r * 0.45) * sc, pl.r * 0.42 * sc, eyeR, [0.97, 0.98, 0.99, alphaMul], [0.02, 0.06, 0.10, alphaMul], 3.2);
          }
        }
      }
      return fr;
    }

    function getAllEntities() {
      const list = [localPlayer];
      remotePlayers.forEach((rp) => list.push(rp));
      for (let i = 0; i < demoBots.length; i++) list.push(demoBots[i]);
      if (euBot) list.push(euBot);
      return list;
    }

    function resolveCollisions(entities, dt) {
      const blend = clamp(dt * 8.0, 0.15, 0.6);
      for (let i = 0; i < entities.length; i++) {
        for (let j = i + 1; j < entities.length; j++) {
          const a = entities[i];
          const b = entities[j];
          const dx = wrapDx(b.x, a.x);
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < MIN_SEPARATION) {
            const nx = dist > 0.1 ? dx / dist : Math.cos(i * 1.7 + j);
            const ny = dist > 0.1 ? dy / dist : Math.sin(i * 1.7 + j);
            const push = (MIN_SEPARATION - dist) * blend * 0.5;
            a.x = wrapX(a.x + nx * push);
            a.y = clampY(a.y + ny * push);
            b.x = wrapX(b.x - nx * push);
            b.y = clampY(b.y - ny * push);
          }
        }
      }
    }

    function updateOverlayTags(renderedFrames) {
      if (!domOverlay || !activeCamera || !activeCanvas) return;
      const activeTagIds = new Set();
      const activeSpeechIds = new Set();
      const tNow = nowPerf();

      for (let i = 0; i < renderedFrames.length; i++) {
        const { c, fr } = renderedFrames[i];
        const scr = projectWorldToScreen(fr.worldPos || fr.pos, activeCamera, activeCanvas);
        if (!scr) continue;

        if (params.showNames && c.name) {
          activeTagIds.add(c.id);
          let el = tagEls.get(c.id);
          if (!el) {
            el = document.createElement("div");
            el.className = "h2-fm-tag";
            domOverlay.appendChild(el);
            tagEls.set(c.id, el);
          }
          el.textContent = c.name;
          el.classList.toggle("me", c === localPlayer);
          el.classList.toggle("mono", Boolean(c.monochrome));
          el.style.left = Math.round(scr.x) + "px";
          el.style.top = Math.round(scr.y - 24) + "px";
        }

        if (c.speechBubble) {
          const rem = c.speechBubble.expiresAt - tNow;
          if (rem <= 0) {
            c.speechBubble = null;
          } else if (c.speechBubble.mode !== "chat" || chatModeEnabled) {
            activeSpeechIds.add(c.id);
            let sel = speechEls.get(c.id);
            if (!sel) {
              sel = document.createElement("div");
              sel.className = "h2-fm-speech";
              domOverlay.appendChild(sel);
              speechEls.set(c.id, sel);
            }
            const isChat = c.speechBubble.mode === "chat";
            const fontSizes = [38, 30, 24, 19, 16, 13, 11];
            const cnt = Math.max(1, Math.min(7, c.speechBubble.count || Array.from(c.speechBubble.text).length));
            sel.textContent = c.speechBubble.text;
            sel.classList.toggle("chat", isChat);
            sel.style.fontSize = isChat ? "13.5px" : (fontSizes[cnt - 1] + "px");
            sel.style.opacity = String(clamp(rem / 500, 0, 1).toFixed(2));
            sel.style.left = Math.round(scr.x) + "px";
            sel.style.top = Math.round(scr.y - (c.isLocalEuBot ? 42 : 34) + Math.sin(tNow * 0.005) * 3) + "px";
          }
        }
      }

      for (const [id, el] of tagEls.entries()) {
        if (!activeTagIds.has(id)) { el.remove(); tagEls.delete(id); }
      }
      for (const [id, el] of speechEls.entries()) {
        if (!activeSpeechIds.has(id)) { el.remove(); speechEls.delete(id); }
      }
    }

    // --- Boucle step(dt) ---
    function step(dt) {
      if (!params.enabled) {
        if (wasEnabled) {
          wasEnabled = false;
          if (renderer && typeof renderer.setDynamicMesh === "function") {
            renderer.setDynamicMesh(SLOT_ID, null, null, 0, "sky");
          }
          updateHudVisibility();
        }
        return;
      }

      if (!wasEnabled) {
        wasEnabled = true;
        refreshCameraEyeAlignment();
        ensureDom();
        rebuildBots();
        updateHudVisibility();
        if (hasFirebaseConfig() && !fbConnected && !fbConnecting) {
          connectFirebase();
        }
      }

      const safeDt = Math.min(0.08, Math.max(0.0, Number(dt) || 0.016));
      simTime += safeDt;
      const tNow = nowPerf();

      // Recharge des budgets
      const uRate = Math.max(0.2, Number(params.budget.userRechargeSec) || 2.5);
      userRechargeAcc += safeDt;
      if (userRechargeAcc >= uRate) {
        userRechargeAcc -= uRate;
        userCredits = Math.min(Number(params.budget.userCreditsMax) || 15, userCredits + (Number(params.budget.userRechargeAmount) || 1));
      }
      if (!fbConnected) {
        const gRate = Math.max(0.2, Number(params.budget.globalRechargeSec) || 2.0);
        globalRechargeAcc += safeDt;
        if (globalRechargeAcc >= gRate) {
          globalRechargeAcc -= gRate;
          globalCredits = Math.min(Number(params.budget.globalCreditsMax) || 115, globalCredits + (Number(params.budget.globalRechargeAmount) || 3));
        }
      }

      // Veille auto AFK / Arrière-plan
      if (fbConnected && !isSleeping && typeof document !== "undefined") {
        const nowMs = Date.now();
        if (document.hidden) {
          if (!hiddenSinceMs) hiddenSinceMs = nowMs;
          const bgLim = (Number(params.budget.sleepBackgroundSec) || 60) * 1000;
          if (bgLim > 0 && nowMs - hiddenSinceMs > bgLim) {
            enterSleepMode("Onglet en arrière-plan depuis plus de " + Math.round(bgLim / 1000) + " s.");
          }
        } else {
          hiddenSinceMs = 0;
          const afkLim = (Number(params.budget.sleepAfkMin) || 5.0) * 60000;
          if (afkLim > 0 && nowMs - lastActivityMs > afkLim) {
            enterSleepMode("Inactivité détectée (" + Math.round(afkLim / 60000) + " min).");
          }
        }
      }

      // Suivi d'une autre créature
      if (targetFollowCreature) {
        const alive = targetFollowCreature === euBot || demoBots.includes(targetFollowCreature) || remotePlayers.has(targetFollowCreature.id);
        if (alive) {
          const dx = wrapDx(localPlayer.x, targetFollowCreature.x);
          const dy = targetFollowCreature.y - localPlayer.y;
          const d = Math.hypot(dx, dy);
          if (d > FOLLOW_STOP_DIST) {
            const dirX = d > 0.001 ? dx / d : 1;
            const dirY = d > 0.001 ? dy / d : 0;
            localPlayer.targetX = wrapX(targetFollowCreature.x - dirX * FOLLOW_STOP_DIST);
            localPlayer.targetY = clampY(targetFollowCreature.y - dirY * FOLLOW_STOP_DIST);
            const nowMs = Date.now();
            if (nowMs - lastFollowSyncMs > (Number(params.budget.followSyncIntervalMs) || 1000)) {
              lastFollowSyncMs = nowMs;
              syncLocalPlayerToFirebase(false);
            }
          }
        } else {
          targetFollowCreature = null;
          closeExpressionMenu();
        }
      }

      // IA des bots démo + bot EU
      for (let i = 0; i < demoBots.length; i++) {
        const b = demoBots[i];
        if (tNow >= b.nextWanderAt) {
          b.nextWanderAt = tNow + 1800 + Math.random() * 3500;
          const a = Math.random() * Math.PI * 2;
          const dist = 160 + Math.random() * 440;
          b.targetX = wrapX(b.x + Math.cos(a) * dist);
          b.targetY = clampY(b.y + Math.sin(a) * dist);
        }
      }
      if (euBot) {
        if (euBot.nextSkinAt && tNow >= euBot.nextSkinAt) rerollLocalEuBotSkin(euBot);
        if (euBot.nextSwingAt && tNow >= euBot.nextSwingAt) {
          euBot.nextSwingAt = tNow + 12000 + Math.random() * 14000;
          startCreatureSwing(euBot);
        }
        if (tNow >= euBot.nextWanderAt) {
          euBot.nextWanderAt = tNow + 2200 + Math.random() * 3600;
          const a = Math.random() * Math.PI * 2;
          const dist = 180 + Math.random() * 420;
          euBot.targetX = wrapX(euBot.x + Math.cos(a) * dist);
          euBot.targetY = clampY(euBot.y + Math.sin(a) * dist);
        }
      }

      const entities = getAllEntities();
      for (let i = 0; i < entities.length; i++) updateCreature(entities[i], safeDt);
      resolveCollisions(entities, safeDt);

      // Suivi caméra 360° fluide lorsque isCameraCentered est actif
      if (isCameraCentered && params.autoFollowCamera !== false && activeCamera) {
        const scfg = getSkyConfig();
        const lfr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
        aimCameraAtPoint(lfr.worldPos || lfr.pos, null, false);
      }

      // Mise à jour Onde Swing Hôte
      if (swingWave.active) {
        swingWave.currentRadius = Math.min(swingWave.maxRadius, swingWave.currentRadius + swingWave.growSpeed * safeDt);
        applySwingWaveToCreatures();
        if (swingWave.currentRadius >= swingWave.maxRadius) {
          swingWave.active = false;
          swingWave.ending = true;
        }
      } else if (swingWave.ending) {
        applySwingWaveToCreatures();
        swingWave.fadeAlpha -= safeDt * 1.6;
        if (swingWave.fadeAlpha <= 0) {
          swingWave.ending = false;
          swingWave.fadeAlpha = 0;
        }
      }

      // Mise à jour des particules & effets
      for (let i = footprints.length - 1; i >= 0; i--) {
        footprints[i].life -= safeDt;
        if (footprints[i].life <= 0) footprints.splice(i, 1);
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x = wrapX(b.x + b.vx * safeDt);
        b.y = clampY(b.y + b.vy * safeDt);
        b.life -= safeDt;
        if (b.life <= 0) bubbles.splice(i, 1);
      }
      for (let i = vortexRings.length - 1; i >= 0; i--) {
        const v = vortexRings[i];
        v.x = wrapX(v.x + v.vx * safeDt);
        v.y = clampY(v.y + v.vy * safeDt);
        v.life -= safeDt;
        if (v.life <= 0) vortexRings.splice(i, 1);
      }
      for (let i = waterWaves.length - 1; i >= 0; i--) {
        const w = waterWaves[i];
        w.x = wrapX(w.x + w.vx * safeDt);
        w.y = clampY(w.y + w.vy * safeDt);
        w.radius += w.growRate * safeDt;
        w.life -= safeDt;
        if (w.life <= 0) waterWaves.splice(i, 1);
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].radius += 42 * safeDt;
        ripples[i].alpha -= 1.3 * safeDt;
        if (ripples[i].alpha <= 0) ripples.splice(i, 1);
      }
      for (let i = appearEffects.length - 1; i >= 0; i--) {
        appearEffects[i].elapsed += safeDt;
        if (appearEffects[i].elapsed >= appearEffects[i].duration) appearEffects.splice(i, 1);
      }
      for (let i = vanishEffects.length - 1; i >= 0; i--) {
        vanishEffects[i].elapsed += safeDt;
        if (vanishEffects[i].elapsed >= vanishEffects[i].duration) vanishEffects.splice(i, 1);
      }
      for (let i = swingWaveHits.length - 1; i >= 0; i--) {
        swingWaveHits[i].elapsed += safeDt;
        if (swingWaveHits[i].elapsed >= swingWaveHits[i].duration) swingWaveHits.splice(i, 1);
      }

      // --- Émission 3D sur la Sphère 360° ---
      emitter.reset();
      emitter.setStyle(params.renderStyle === "inherit" ? G.getGlobalStyle() : params.renderStyle);
      const scfg = getSkyConfig();

      // Empreintes (Type F)
      for (let i = 0; i < footprints.length; i++) {
        const fp = footprints[i];
        const ffr = xyToSphereFrame(fp.x, fp.y, scfg);
        const a = (fp.life / fp.maxLife) * fp.alpha;
        const col = [...hslToRgb01(fp.hue, 70, 62), a];
        emitDisk2D(ffr, 0, 0, fp.r, fp.r, 6, col, 0.2);
      }
      // Ondes d'eau (Type H)
      for (let i = 0; i < waterWaves.length; i++) {
        const w = waterWaves[i];
        const wfr = xyToSphereFrame(w.x, w.y, scfg);
        const a = (w.life / w.maxLife) * 0.52;
        const col = [...hslToRgb01(w.hue, 88, 70), a];
        emitArc2D(wfr, 0, 0, w.radius, w.radius + 2.2, w.angle - 0.85, w.angle + 0.85, 8, col, 0.5);
      }
      // Vortex (Type G)
      for (let i = 0; i < vortexRings.length; i++) {
        const v = vortexRings[i];
        const vfr = xyToSphereFrame(v.x, v.y, scfg);
        const t = 1 - v.life / v.maxLife;
        const rad = v.r + (v.maxRadius - v.r) * t;
        const c = hexRgb(v.color);
        emitArc2D(vfr, 0, 0, rad, rad + 1.8, 0, Math.PI * 2, 10, [c[0], c[1], c[2], (1 - t) * 0.6], 0.5);
      }
      // Bulles (Type C)
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const bfr = xyToSphereFrame(b.x, b.y, scfg);
        const a = (b.life / b.maxLife) * 0.65;
        const col = [...hslToRgb01(b.hue || 195, 90, 76), a];
        emitDisk2D(bfr, 0, 0, b.r, b.r, 6, col, 0.8);
      }
      // Ripples (clics)
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const rfr = xyToSphereFrame(rp.x, rp.y, scfg);
        emitArc2D(rfr, 0, 0, rp.radius, rp.radius + 2.2, 0, Math.PI * 2, 18, [0.43, 0.91, 0.71, rp.alpha], 0.6);
      }
      // Appear & Vanish effects (anneau + cœur + spores)
      for (let i = 0; i < appearEffects.length; i++) {
        const e = appearEffects[i];
        const afr = xyToSphereFrame(e.x, e.y, scfg);
        const t = clamp(e.elapsed / e.duration, 0, 1);
        const inv = 1 - t;
        const easeOut = 1 - inv * inv;
        const col = e.mono ? [0.97, 0.98, 0.99] : hslToRgb01(e.hue, 92, 76);
        const ringR = e.baseRadius * 0.45 + easeOut * 34;
        emitArc2D(afr, 0, 0, ringR, ringR + 2.2, 0, Math.PI * 2, 18, [col[0], col[1], col[2], 0.72 * inv * inv], 1.2);
        const conv = 1 - easeOut;
        const spAlpha = Math.sin(t * Math.PI) * 0.85;
        for (let j = 0; j < e.sparks.length; j++) {
          const sp = e.sparks[j];
          emitDisk2D(afr, sp.vx * conv, sp.vy * conv, sp.r, sp.r, 5, [col[0], col[1], col[2], spAlpha], 1.5);
        }
      }
      for (let i = 0; i < vanishEffects.length; i++) {
        const e = vanishEffects[i];
        const vfr = xyToSphereFrame(e.x, e.y, scfg);
        const t = clamp(e.elapsed / e.duration, 0, 1);
        const inv = 1 - t;
        const easeOut = 1 - inv * inv;
        const col = e.mono ? [0.95, 0.97, 0.99] : hslToRgb01(e.hue, 88, 72);
        const ringR = e.baseRadius * 0.65 + easeOut * 38;
        emitArc2D(vfr, 0, 0, ringR, ringR + 2.2, 0, Math.PI * 2, 18, [col[0], col[1], col[2], 0.72 * inv * inv], 1.2);
        for (let j = 0; j < e.sparks.length; j++) {
          const sp = e.sparks[j];
          emitDisk2D(vfr, sp.vx * easeOut, sp.vy * easeOut, sp.r * (0.3 + 0.7 * inv), sp.r * (0.3 + 0.7 * inv), 5, [col[0], col[1], col[2], 0.85 * inv], 1.5);
        }
      }
      // Onde SwingWave Hôte (anneau principal + halo rotatif pointillé)
      if ((swingWave.active || swingWave.ending) && swingWave.fadeAlpha > 0.01) {
        const wfr = xyToSphereFrame(swingWave.x, swingWave.y, scfg);
        const alpha = clamp(swingWave.fadeAlpha, 0, 1);
        const r = Math.max(10, swingWave.currentRadius);
        emitArc2D(wfr, 0, 0, r - 2.0, r + 2.2, 0, Math.PI * 2, 36, [0.97, 0.98, 1.0, 0.88 * alpha], 1.8);
        if (swingWave.active) {
          const rot = simTime * 1.4;
          for (let s = 0; s < 16; s++) {
            const a0 = rot + (s * Math.PI * 2) / 16;
            emitArc2D(wfr, 0, 0, r + 5, r + 7.2, a0, a0 + 0.22, 2, [0.49, 0.83, 0.99, 0.6 * alpha], 1.8);
          }
        }
      }
      // Impacts SwingWaveHits
      for (let i = 0; i < swingWaveHits.length; i++) {
        const h = swingWaveHits[i];
        const hfr = xyToSphereFrame(h.x, h.y, scfg);
        const t = clamp(h.elapsed / h.duration, 0, 1);
        const inv = 1 - t;
        const col = h.mono ? [1, 1, 1] : hslToRgb01(h.hue, 92, 76);
        const r = 14 + t * 34;
        emitArc2D(hfr, 0, 0, r, r + 2.4, 0, Math.PI * 2, 16, [col[0], col[1], col[2], inv * 0.85], 1.8);
      }

      // Rendu des créatures
      const renderedFrames = [];
      for (let i = 0; i < entities.length; i++) {
        const c = entities[i];
        const fr = drawCreature3D(c, scfg, c === localPlayer);
        renderedFrames.push({ c, fr });
      }

      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(SLOT_ID, emitter.pos, emitter.col, emitter.getCount(), "sky");
      }

      updateOverlayTags(renderedFrames);
      updateHudGauges();

      // Mini-canvas HUD animé (~30 FPS)
      if (domMiniCtx && domMiniCanvas && params.showHud && tNow - lastMiniDrawAt >= (IS_MOBILE ? 66 : 33)) {
        lastMiniDrawAt = tNow;
        drawMiniCreaturePreview2D(domMiniCtx, domMiniCanvas.width, domMiniCanvas.height, localPlayer, params.skinMode);
      }
    }

    // --- Interaction Clic / Tap directe sur la Sphère 360° ---
    function handleWorldTap(clientX, clientY, canvasOpt, cameraOpt) {
      if (!params.enabled || isSleeping) return false;
      unlockSwingAudioOnGesture();
      lastActivityMs = Date.now();
      const cam = cameraOpt || activeCamera;
      const cvs = canvasOpt || activeCanvas;
      const ray = rayFromClient(clientX, clientY, cvs, cam);
      if (!ray) return false;
      const wp = rayToXY(ray.origin, ray.dir);

      if (needsRemakeOnNextClick) {
        needsRemakeOnNextClick = false;
        syncLocalPlayerToFirebase(true);
      }

      // 1. Détection de clic sur une créature (bot ou joueur distant) ou sur soi
      let clickedCreature = null;
      let bestDist = 58.0;
      const others = [];
      remotePlayers.forEach((p) => others.push(p));
      for (let i = 0; i < demoBots.length; i++) others.push(demoBots[i]);
      if (euBot) others.push(euBot);

      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        const d = wrapDist(p.x, p.y, wp.x, wp.y);
        if (d < bestDist) {
          bestDist = d;
          clickedCreature = p;
        }
      }

      const distSelf = wrapDist(localPlayer.x, localPlayer.y, wp.x, wp.y);
      if (distSelf < 52.0 && distSelf <= bestDist) {
        triggerOwnSwing();
        return true;
      }

      if (clickedCreature) {
        if (!consumeActionToken()) {
          showToast("⚡ Énergie en recharge…");
          return true;
        }
        targetFollowCreature = clickedCreature;
        openExpressionMenu(clickedCreature);
        const dx = wrapDx(localPlayer.x, clickedCreature.x);
        const dy = clickedCreature.y - localPlayer.y;
        const d = Math.hypot(dx, dy);
        const dirX = d > 0.001 ? dx / d : 1;
        const dirY = d > 0.001 ? dy / d : 0;
        const followX = wrapX(clickedCreature.x - dirX * FOLLOW_STOP_DIST);
        const followY = clampY(clickedCreature.y - dirY * FOLLOW_STOP_DIST);
        localPlayer.actionCount += 1;
        localPlayer.targetX = followX;
        localPlayer.targetY = followY;
        isCameraCentered = true;
        ripples.push({ x: clickedCreature.x, y: clickedCreature.y, radius: 8, alpha: 0.95 });
        syncLocalPlayerToFirebase(false);
        return true;
      }

      // 2. Clic dans l'espace 360° : déplacement + recentrage caméra fluide (sans changer le FOV)
      targetFollowCreature = null;
      closeExpressionMenu();

      let targetX = wrapX(wp.x);
      let targetY = clampY(wp.y);
      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        const dx = wrapDx(p.x, targetX);
        const dy = targetY - p.y;
        const d = Math.hypot(dx, dy);
        if (d < MIN_SEPARATION) {
          const nx = d > 0.001 ? dx / d : 1;
          const ny = d > 0.001 ? dy / d : 0;
          targetX = wrapX(p.x + nx * MIN_SEPARATION);
          targetY = clampY(p.y + ny * MIN_SEPARATION);
        }
      }

      const dz = Number(params.budget.deadzonePx) || 0;
      if (dz > 0 && wrapDist(localPlayer.targetX, localPlayer.targetY, targetX, targetY) < dz) {
        return true;
      }
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return true;
      }

      localPlayer.actionCount += 1;
      localPlayer.targetX = targetX;
      localPlayer.targetY = targetY;
      isCameraCentered = true;
      ripples.push({ x: targetX, y: targetY, radius: 5, alpha: 0.95 });
      syncLocalPlayerToFirebase(false);
      return true;
    }

    function isStudioToolBlockingTap() {
      const st = typeof window !== "undefined" ? window.H2Studio : null;
      if (!st) return false;
      if (st.collider && typeof st.collider.isEditActive === "function" && st.collider.isEditActive()) return true;
      if (st.eatMap && typeof st.eatMap.isEditActive === "function" && st.eatMap.isEditActive()) return true;
      if (st.paint && typeof st.paint.isDrawActive === "function" && st.paint.isDrawActive()) return true;
      if (st.fur && typeof st.fur.isDrawActive === "function" && st.fur.isDrawActive()) return true;
      if (st.physCutout && typeof st.physCutout.isDrawActive === "function" && st.physCutout.isDrawActive()) return true;
      if (st.droneProjector && typeof st.droneProjector.isAimActive === "function" && st.droneProjector.isAimActive()) return true;
      if (typeof document !== "undefined") {
        const modals = ["settings-drawer", "library-modal", "rack-modal", "scenario-modal", "montage-drawer", "visuals-modal"];
        for (let i = 0; i < modals.length; i++) {
          const el = document.getElementById(modals[i]);
          if (el && el.classList.contains("open")) return true;
        }
      }
      if (domModal && domModal.classList.contains("visible")) return true;
      return false;
    }

    function onCanvasPointerDown(e) {
      if (!params.enabled || isSleeping) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.shiftKey || isStudioToolBlockingTap()) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        ptrDownStart = { x: e.clientX, y: e.clientY, time: nowPerf() };
        ptrDragged = false;
        ptrPinched = false;
      } else if (activePointers.size >= 2) {
        ptrPinched = true;
        isCameraCentered = false;
      }
    }

    function onCanvasPointerMove(e) {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size >= 2) {
        ptrPinched = true;
        isCameraCentered = false;
        return;
      }
      if (!ptrDragged && Math.hypot(e.clientX - ptrDownStart.x, e.clientY - ptrDownStart.y) > 8) {
        ptrDragged = true;
        isCameraCentered = false;
      }
    }

    function onCanvasPointerUp(e) {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        const elapsed = nowPerf() - ptrDownStart.time;
        const wasPinch = ptrPinched;
        const wasDrag = ptrDragged;
        ptrPinched = false;
        ptrDragged = false;
        if (!wasDrag && !wasPinch && elapsed < 900 && !isStudioToolBlockingTap() && !e.shiftKey) {
          handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera);
        }
      }
    }

    function onCanvasWheel() {
      if (!params.enabled) return;
      isCameraCentered = false;
      lastActivityMs = Date.now();
    }

    function bindCanvasListeners(cvs) {
      if (!cvs || typeof cvs.addEventListener !== "function" || boundCanvas === cvs) return;
      unbindCanvasListeners();
      boundCanvas = cvs;
      cvs.addEventListener("pointerdown", onCanvasPointerDown, { passive: true });
      cvs.addEventListener("pointermove", onCanvasPointerMove, { passive: true });
      cvs.addEventListener("pointerup", onCanvasPointerUp, { passive: true });
      cvs.addEventListener("pointercancel", onCanvasPointerUp, { passive: true });
      cvs.addEventListener("wheel", onCanvasWheel, { passive: true });
    }

    function unbindCanvasListeners() {
      if (!boundCanvas || typeof boundCanvas.removeEventListener !== "function") return;
      boundCanvas.removeEventListener("pointerdown", onCanvasPointerDown);
      boundCanvas.removeEventListener("pointermove", onCanvasPointerMove);
      boundCanvas.removeEventListener("pointerup", onCanvasPointerUp);
      boundCanvas.removeEventListener("pointercancel", onCanvasPointerUp);
      boundCanvas.removeEventListener("wheel", onCanvasWheel);
      boundCanvas = null;
    }

    function persistStudioParams() {
      if (isUserMode) return;
      saveStored(STORAGE_KEY, {
        skinMode: params.skinMode,
        compensation: params.compensation,
        autoFollowCamera: params.autoFollowCamera,
        size: params.size,
        speed: params.speed,
        radius: params.radius,
        renderStyle: params.renderStyle,
        showHud: params.showHud,
        showNames: params.showNames,
        showEuBot: params.showEuBot,
        localDemoBots: params.localDemoBots,
        audioEnabled: params.audioEnabled,
        swingScale: params.swingScale
      });
    }

    const api = {
      id: "firemoji360",
      setCamera(camera, canvas) {
        if (activeCamera && activeCamera !== camera) {
          activeCamera._firemojiCenterLock = false;
        }
        activeCamera = camera;
        activeCanvas = canvas;
        if (activeCamera) activeCamera._firemojiCenterLock = Boolean(params.enabled);
        if (canvas) bindCanvasListeners(canvas);
        if (params.enabled) refreshCameraEyeAlignment();
      },
      setEnabled(on) {
        params.enabled = Boolean(on);
        if (activeCamera) activeCamera._firemojiCenterLock = Boolean(params.enabled);
        if (params.enabled) refreshCameraEyeAlignment();
        updateHudVisibility();
        if (!params.enabled && renderer && typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(SLOT_ID, null, null, 0, "sky");
        }
      },
      isEnabled() {
        return Boolean(params.enabled);
      },
      getLayer() {
        return "sky";
      },
      getParams() {
        return Object.assign({}, params);
      },
      setParam(key, value) {
        if (key === "enabled") {
          api.setEnabled(value);
          return;
        }
        if (key === "skinMode") {
          const nextMode = String(value || "biogen") === "lizard" ? "lizard" : "biogen";
          params.skinMode = nextMode;
          if (nextMode === "lizard") {
            const ents = getAllEntities();
            for (let i = 0; i < ents.length; i++) ensureLizardState(ents[i], true);
          }
          if (params.enabled) refreshCameraEyeAlignment();
          updateTopHudUi();
          updateModalUi();
        } else if (key === "compensation") {
          const c = String(value || "simple");
          params.compensation = (c === "exact" || c === "sans") ? c : "simple";
          if (params.enabled) refreshCameraEyeAlignment();
        } else if (key === "autoFollowCamera") {
          params.autoFollowCamera = Boolean(value);
        } else if (key === "size") {
          params.size = clamp(Number(value) || 1.0, 0.35, 3.0);
        } else if (key === "speed") {
          params.speed = clamp(Number(value) || 1.0, 0.25, 3.0);
        } else if (key === "radius") {
          params.radius = clamp(Number(value) || 6.85, 2.5, 12.0);
          if (params.enabled) refreshCameraEyeAlignment();
        } else if (key === "renderStyle") {
          params.renderStyle = (value === "fill" || value === "cutout" || value === "doodle") ? value : "inherit";
        } else if (key === "showHud") {
          params.showHud = Boolean(value);
          updateHudVisibility();
        } else if (key === "showNames") {
          params.showNames = Boolean(value);
        } else if (key === "showEuBot") {
          params.showEuBot = Boolean(value);
          rebuildBots();
        } else if (key === "localDemoBots") {
          params.localDemoBots = clamp(Math.round(Number(value) || 0), 0, 12);
          rebuildBots();
        } else if (key === "audioEnabled") {
          params.audioEnabled = Boolean(value);
        } else if (key === "swingScale") {
          const sc = String(value || "pelog_selisir");
          if (SWING_AUDIO_SCALES[sc] !== undefined) {
            params.swingScale = sc;
            currentSwingScale = sc;
          }
        } else if (key === "hostMode") {
          params.hostMode = Boolean(value);
        } else if (key === "firebase" && value && typeof value === "object") {
          params.firebase = Object.assign({}, params.firebase, value);
          if (params.enabled && hasFirebaseConfig() && !fbConnected) connectFirebase();
        } else if (key === "budget" && value && typeof value === "object") {
          params.budget = Object.assign({}, params.budget, value);
        }
        persistStudioParams();
      },
      getFocusPoint() {
        const scfg = getSkyConfig();
        const fr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
        return fr.worldPos || fr.pos;
      },
      getFocusTarget() {
        return { pos: api.getFocusPoint(), label: "FireMoji 360°" };
      },
      focusCamera: focusCameraOnLocal,
      reroll: () => rollNewRandomCreature(false),
      triggerSwing: triggerOwnSwing,
      getLocalPlayer() { return localPlayer; },
      getStateSnapshot() {
        return {
          skinMode: params.skinMode,
          localPlayer,
          demoBots,
          euBot,
          remoteCount: remotePlayers.size,
          footprints: footprints.length,
          bubbles: bubbles.length,
          vortexRings: vortexRings.length,
          waterWaves: waterWaves.length,
          isCameraCentered,
          isZoomedIn
        };
      },
      step,
      onShortTap(clientX, clientY, canvas, camera) {
        return handleWorldTap(clientX, clientY, canvas || activeCanvas, camera || activeCamera);
      },
      onPointerDown() {},
      onPointerMove() {},
      onPointerUp() {},
      destroy() {
        if (activeCamera) activeCamera._firemojiCenterLock = false;
        unbindCanvasListeners();
        disconnectFirebase();
        if (domOverlay) { domOverlay.remove(); domOverlay = null; }
        if (domTopHud) { domTopHud.remove(); domTopHud = null; }
        if (domActionBar) { domActionBar.remove(); domActionBar = null; }
        if (domExpr) { domExpr.remove(); domExpr = null; }
        if (domModal) { domModal.remove(); domModal = null; }
        if (domSleep) { domSleep.remove(); domSleep = null; }
        if (domToast) { domToast.remove(); domToast = null; }
      }
    };

    return api;
  };
})();
