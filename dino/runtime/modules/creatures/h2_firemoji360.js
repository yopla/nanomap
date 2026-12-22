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
    buildAnyTangent,
    rotateAroundAxis,
    clampInsidePlanes,
    rayRoomDistance,
    walkOnRoom,
    rotMinVec,
    worldDirToSkyLocal,
    skyLocalToWorldDir,
    walkOnSphere,
    computeScaleK,
    rayFromClient,
    MeshEmitter
  } = G;

  const STORAGE_KEY = "h2_firemoji360_params_v2";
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
  const AVG_WALL_DISTANCE = 1.28;

  const APPEAR_DURATION = 0.62;
  const APPEAR_MAX_ACTIVE = 32;
  const VANISH_DURATION = 0.62;
  const VANISH_MAX_ACTIVE = 32;
  const SWING_WAVE_START_RADIUS = 38;
  const SWING_WAVE_GROW_SPEED = 290;
  const SWING_WAVE_MAX_RADIUS = 1650;
  const FIREMOJI_MAX_PUBLIC_SLOTS = 99;
  const FIREMOJI_HOST_SLOT_ID = "0";
  const FIREMOJI_SLOT_GRACE_MS = 4000;
  const FIREMOJI_AVOID_OTHERS_MAX_ENTITIES = 36;
  const FIREMOJI_PTERO_SYNC_INTERVAL_MS = 650;
  const CROWD_SCALE_START_COUNT = 8;
  const CROWD_SCALE_MIN = 0.42;
  const CROWD_SCALE_HOST_MIN = 0.70;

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
    // Dinosaures, préhistoire & évolution
    "🦖", "🦕", "🦎", "🐊", "🐉", "🐲", "🥚", "🐣", "🦴", "🐾",
    "🌋", "🪨", "🌿", "🌴", "🌱", "🧬", "🦠", "🐙", "🪶", "🦇",
    "🔥", "💥",
    // Espace, cosmos & aliens
    "🚀", "🛸", "👽", "👾", "🤖", "🛰️", "🪐", "🌍", "🌕", "🌙",
    "☄️", "🌌", "⭐", "🌟", "✨", "💫", "🌠", "☀️", "⚡", "🔭",
    "📡", "🌀", "🔮", "💎", "🌈", "👁️"
  ];
  const DEFAULT_EMOJI_VOCABULARY = ["🦖", "🦕", "🚀", "🪐", "☄️"];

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
    georgian_g:    [293.66, 349.23, 392.0, 440.0, 466.16],
    off:           null
  };

  const DEFAULT_BUDGET = {
    globalBudgetEnabled: false,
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
    cameraMode: "center", // "center" | "free" | "drone" | "drone_tps" | "drone_crea" | "drone_look"
    droneCreaStyle: "mix", // "mix" | "cine" | "fpv" | "social"
    support: "scene", // "scene" (7 Murs) | "sky" (Sphère 360°)
    skinMode: "biogen", // "biogen" | "lizard"
    compensation: "simple", // "simple" | "exact" | "sans"
    avoidColliders: false,
    avoidOthers: true,
    turnRadius: 1.0,
    autoFollowCamera: true,
    dragSteer: false,
    compactAlienMenu: false,
    size: 1.0,
    speed: 1.0,
    radius: 6.85,
    renderStyle: "inherit",
    showHud: true,
    showNames: false,
    showEuBot: true,
    localDemoBots: 4,
    hybridPtero: false,
    hybridTache: false,
    hybridOctopus: false,
    hybridPaper: false,
    hybridTadpole: false,
    paperDiceRequiresUnlock: false,
    tacheHideDragArchi: false,
    tacheTopdownStick: true,
    walkOnRelief: false,
    walkOnArchi: false,
    walkOnMeshes: false,
    randomDiceForm: false,
    tacheCamMode: "topdown", // "topdown" | "center"
    tacheScale: 1.0,
    tacheShapeMode: "amibe", // "amibe" | "rng" | "cutout" | "worm"
    octopusScale: 1.0,
    tadpoleCamMode: "center", // "topdown" | "center"
    tadpoleScale: 1.0,
    paperCamMode: "topdown", // "topdown" | "center"
    paperScale: 1.0,
    paperMotionMode: "paper", // "paper" | "worm"
    paperShapeSource: "rng", // "rng" | "custom"
    paperCustomPoly: null,
    paperCustomWormDir: null,
    showSprites: false,
    hiddenSpriteIds: null,
    miniGameId: "accordCarillon",
    spriteMiniGames: null,
    choirPortal: null,
    decorSwitch: null,
    traitBattle: null,
    morphDuration: 3.0,
    pteroFlightMode: "fps_stick_alt",
    pteroViewMode: "tps",
    pteroSpeedTier: "normal",
    pteroScale: 0.72,
    pteroInvertPitch: false,
    pteroWallCushion: true,
    audioEnabled: true,
    swingScale: "pelog_selisir",
    hostMode: false,
    firebaseEnabled: true,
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
  const LIZARD_BASE_SCALE = 0.62;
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
    if (navigator.maxTouchPoints > 1 && /Macintosh|MacIntel/i.test(ua || navigator.platform || "")) return true;
    try {
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const minScreen = (typeof screen !== "undefined" && screen)
          ? Math.min(screen.width || 9999, screen.height || 9999)
          : 9999;
        if (coarse && minScreen <= 900) return true;
      }
    } catch (_) {}
    return false;
  }
  const IS_MOBILE = detectMobileClient();
  const MAX_EMIT_VERTS = IS_MOBILE ? 40000 : 84000;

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
    const baseRgb = isEuBot ? [0.06, 0.36, 0.96] : varyRgb01(baseSrc, hueShift, satShift, lightShift);
    const darkRgb = isEuBot ? [0.02, 0.14, 0.56] : [baseRgb[0] * 0.56, baseRgb[1] * 0.56, baseRgb[2] * 0.56];
    const crestRgb = isEuBot
      ? [1.0, 0.86, 0.06]
      : [
          Math.min(1.0, baseRgb[0] * 1.25 + 0.14),
          Math.min(1.0, baseRgb[1] * 1.25 + 0.14),
          Math.min(1.0, baseRgb[2] * 1.25 + 0.14)
        ];
    const whiteRgb = [0.97, 0.98, 1.0];
    const hueDeg = isEuBot ? 220 : Math.round(((rgbToHsl01(baseRgb[0], baseRgb[1], baseRgb[2])[0] * 360.0) % 360 + 360) % 360);
    const sizeMult = clamp(1.0 + wt.size * 0.42 * v, 0.72, 1.35);
    const stepScale = clamp(1.0 + wt.stepScale * 0.45 * v, 0.72, 1.35);
    const undulation = clamp(1.0 + wt.undulation * 0.55 * v, 0.65, 1.45);
    const speedMult = clamp(1.0 + wt.speed * 0.36 * v, 0.72, 1.35);
    const hexId = (Math.floor(Math.abs(Number(seed) || 0)) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
    return {
      baseRgb,
      darkRgb,
      crestRgb,
      whiteRgb,
      hue: hueDeg,
      sizeMult,
      stepScale,
      undulation,
      speedMult,
      crestScale: 1.0,
      code: isEuBot ? "EU-BOT" : `LZ-${hexId}`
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

  // --- Icônes doodle dessinées à la main (feutre rond, courbes organiques) ---
  const FM_DOODLE_ICONS = {
    dice:
      '<path d="M5.2 9.4 Q11.4 6.2 16.4 4.1 Q21.6 6.2 23.6 9.8 L22.1 19.6 Q17.1 22.8 11.4 24.1 Q6.9 21.8 4.4 18.6 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M5.6 9.7 Q11.6 12.1 15.8 12.6 Q19.7 11.3 23.1 9.8" stroke-width="1.95"/>' +
      '<path d="M15.8 12.6 Q14.8 18.1 11.6 23.8" stroke-width="1.95"/>' +
      '<circle cx="14.2" cy="8.1" r="1.35" fill="currentColor" stroke="none"/>' +
      '<circle cx="8.6" cy="14.4" r="1.3" fill="currentColor" stroke="none"/>' +
      '<circle cx="11.1" cy="18.6" r="1.3" fill="currentColor" stroke="none"/>' +
      '<circle cx="18.6" cy="16.1" r="1.3" fill="currentColor" stroke="none"/>' +
      '<path d="M2.6 6.4 Q3.6 4.7 4.9 4.3" opacity="0.58" stroke-width="1.65"/>',
    loupe:
      '<path d="M5.3 11.8 C5 7.1 8.8 4.1 13.1 4.6 C17.6 5.1 19.8 8.9 18.8 13.3 C17.8 17.6 13.8 19.9 9.7 18.7 C6.4 17.7 5.5 14.9 5.3 11.8 Z" fill="currentColor" fill-opacity="0.15"/>' +
      '<path d="M17.2 16.9 Q20.5 20.1 23.7 23.6"/>' +
      '<path d="M8.6 9.6 Q10.6 7.3 13.4 7.7" opacity="0.62" stroke-width="1.7"/>' +
      '<circle cx="12.1" cy="11.9" r="1.2" fill="currentColor" stroke="none" opacity="0.68"/>',
    bolt:
      '<path d="M15.6 3.5 Q10.4 9.8 6.8 15.2 Q10.5 14.8 13.4 14.9 Q11.9 19.8 10.6 24.4 Q16.8 18.2 21.1 12.6 Q17.4 12.8 14.6 12.6 Z" fill="currentColor" fill-opacity="0.32"/>',
    swirl:
      '<path d="M14.2 14.3 C14.6 12.8 16.4 12.7 16.9 14.2 C17.6 16.5 15.1 18.8 12.4 18.2 C8.8 17.3 7.6 13.1 9.5 9.6 C11.9 5.6 17.6 4.8 21.4 8.2 C25.1 11.6 24.9 17.9 21.2 21.5 C16.6 25.4 8.8 24.6 5.1 19.4"/>',
    chat:
      '<path d="M4.6 8.2 C5.2 4.8 10.1 4.1 14.8 4.6 C20.1 5.2 23.7 7.1 23.4 12.4 C23.1 17.5 19.4 19.4 14.1 19.1 L9.9 19.3 Q7.4 21.8 5.2 23.2 Q6.2 20.4 6.5 18.4 C4.3 16.8 4.1 11.9 4.6 8.2 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<circle cx="10.1" cy="12" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="14.1" cy="11.7" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="18.1" cy="12.1" r="1.2" fill="currentColor" stroke="none"/>',
    gear:
      '<path d="M12.1 4.1 Q14.3 2.9 16.2 4.3 L16.7 6.8 Q18.4 7.3 19.6 8.3 L22 7.4 Q24 8.8 23.8 11 L21.7 12.5 Q21.9 14.1 21.4 15.6 L23.5 17.2 Q23.2 19.5 21 20.5 L18.7 19.4 Q17.4 20.6 15.9 21.2 L15.7 23.7 Q13.4 24.8 11.5 23.4 L11.1 21 Q9.5 20.4 8.3 19.2 L5.9 20.1 Q3.9 18.6 4.2 16.4 L6.3 15.1 Q6.1 13.4 6.6 11.9 L4.5 10.2 Q5 7.9 7.2 7.1 L9.4 8.2 Q10.6 7.1 12 6.5 Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M10.4 13.8 C10.3 11.3 12.3 9.8 14.5 10.2 C16.9 10.6 18 12.8 17.3 15.1 C16.5 17.6 13.5 18.5 11.5 16.9 Z" fill="currentColor" fill-opacity="0.18"/>',
    alien:
      '<path d="M10.2 9.4 Q8.4 6.4 7.1 4.6"/>' +
      '<circle cx="6.8" cy="4.4" r="1.4" fill="currentColor" fill-opacity="0.4"/>' +
      '<path d="M17.8 9.2 Q19.7 6.2 21.1 4.5"/>' +
      '<circle cx="21.4" cy="4.3" r="1.4" fill="currentColor" fill-opacity="0.4"/>' +
      '<path d="M5.7 14.8 C5.5 9.6 9.4 7.4 14.2 7.7 C19.1 8 22.6 10.6 22.3 15.6 C22 20.8 18.4 24.4 13.9 24.1 C9.2 23.8 5.9 20.1 5.7 14.8 Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M8.8 14.9 C8.8 13.1 10.4 12.4 11.9 13.2 C12.9 13.8 12.8 15.8 11.4 16.6 C9.9 17.3 8.8 16.2 8.8 14.9 Z" fill="currentColor" stroke="none"/>' +
      '<path d="M15.8 14.8 C15.8 13 17.4 12.3 18.9 13.1 C19.9 13.7 19.8 15.7 18.4 16.5 C16.9 17.2 15.8 16.1 15.8 14.8 Z" fill="currentColor" stroke="none"/>' +
      '<path d="M12.2 19.8 Q14 21.1 15.8 19.7" stroke-width="1.8"/>',
    close:
      '<path d="M6.8 6.9 Q14.2 13.7 21.3 21.4" stroke-width="2.7"/>' +
      '<path d="M21.4 6.6 Q14.1 13.9 6.6 21.3" stroke-width="2.7"/>',
    send:
      '<path d="M22.1 6.4 Q22.4 13.8 20.8 15.8 Q16.6 16.4 6.2 16.1"/>' +
      '<path d="M10.8 11.4 Q7.4 14.4 5.4 16.1 Q7.8 18.1 10.9 20.9"/>',
    drag:
      '<path d="M5.6 14.1 Q13.8 12.9 21.8 14.2"/>' +
      '<path d="M17.8 9.8 Q20.4 12.3 22.4 14.1 Q20.1 16.3 17.6 18.6"/>' +
      '<path d="M9.6 10.1 Q7 12.4 5.1 14.2 Q7.4 16.4 9.7 18.5" opacity="0.65"/>',
    lizard:
      '<path d="M5.8 19.6 C4.9 15.1 9.6 16.4 11.2 14.1 C12.8 11.9 14.2 9.4 18.2 7.8 C20.4 6.9 23.1 7.6 22.8 9.8 C22.5 11.8 19.8 12.4 17.6 12.8 C15.2 13.3 14.8 15.9 12.9 18.2 C10.4 21.3 6.6 23.2 5.8 19.6 Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M13.2 10.4 L11.1 7.6 M16.4 14.9 L18.9 16.8 M11.3 16.8 L10.8 20.2 M18.9 9.2 L19.1 9.2" stroke-width="2"/>' +
      '<circle cx="19.6" cy="9.4" r="1.15" fill="currentColor" stroke="none"/>',
    octopus:
      '<path d="M7.6 12.8 C7.3 7.1 11 4.4 14.3 4.6 C17.8 4.8 20.8 7.8 20.4 12.9 C20.1 15.6 18.4 16.9 14.1 16.9 C9.8 16.9 7.8 15.6 7.6 12.8 Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M9.6 16.9 Q7.2 20.4 5.8 22.4"/>' +
      '<path d="M12.3 17.1 Q11.4 20.8 10.8 23.2"/>' +
      '<path d="M15.8 17.1 Q16.6 20.6 17.3 23.1"/>' +
      '<path d="M18.4 16.8 Q20.9 20 22.4 22.3"/>' +
      '<circle cx="11.7" cy="11.8" r="1.25" fill="currentColor" stroke="none"/>' +
      '<circle cx="16.4" cy="11.6" r="1.25" fill="currentColor" stroke="none"/>',
    topdown:
      '<path d="M4.6 5.6 Q14 4.3 23.2 5.7 Q24.1 14 22.9 22.6 Q13.9 23.7 4.7 22.3 Q3.8 13.8 4.6 5.6 Z" fill="currentColor" fill-opacity="0.12"/>' +
      '<path d="M9.6 10.1 Q14.1 9.5 18.2 10.2 Q18.7 14 18.1 18 Q14 18.6 9.8 17.9 Q9.2 14 9.6 10.1 Z" opacity="0.72" stroke-width="1.85"/>' +
      '<path d="M14 5.4 L14 9.7 M14 18.2 L14 22.4 M5.1 14 L9.4 14 M18.4 14 L22.7 14" opacity="0.5" stroke-width="1.6"/>',
    target:
      '<path d="M4.8 14.2 C4.6 8.3 8.8 4.4 14.4 4.6 C20.1 4.9 23.6 9.1 23.2 14.6 C22.8 20.1 18.6 23.6 13.4 23.2 C8.2 22.8 5 19.3 4.8 14.2 Z" fill="currentColor" fill-opacity="0.12"/>' +
      '<path d="M9.4 14.1 C9.3 11 11.4 9.1 14.2 9.4 C17.1 9.7 18.8 11.9 18.5 14.6 C18.1 17.4 15.8 19.1 13.3 18.6 C10.8 18.1 9.5 16.4 9.4 14.1 Z" stroke-width="1.85"/>' +
      '<circle cx="14.1" cy="14" r="1.5" fill="currentColor" stroke="none"/>' +
      '<path d="M14.1 2.8 L14 5.6 M14 22.4 L14.1 25.1 M2.9 14.1 L5.7 14 M22.4 14 L25.1 14.1" opacity="0.6" stroke-width="1.8"/>',
    pencil:
      '<path d="M6.4 20.8 L18.2 6.8 Q20.4 5.1 22.1 7 Q23.2 8.7 21.5 10.6 L9.9 22.9 L4.9 24 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M15.8 9.2 Q17.9 10.4 19.4 12.2" stroke-width="1.85"/>' +
      '<path d="M10.4 22.9 Q16.6 24.4 23.1 22.3" opacity="0.58" stroke-width="1.8"/>',
    scissors:
      '<path d="M5.6 18.8 C5.5 16.5 7.4 15.4 9.3 16.2 C10.8 16.9 10.8 19.5 9.1 20.5 C7.2 21.5 5.6 20.4 5.6 18.8 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M5.8 9.2 C5.7 7 7.6 6 9.4 6.9 C10.9 7.7 10.8 10.3 9.1 11.2 C7.3 12 5.9 10.9 5.8 9.2 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M10.4 10.3 Q16.2 13.8 23.1 18.6"/>' +
      '<path d="M10.2 17.7 Q16.2 13.9 22.9 9.1"/>',
    worm:
      '<path d="M5.2 18.8 C7.1 10.2 11.8 10.4 13.6 15.4 C15.4 20.6 19.9 20.5 22.6 11.6" stroke-width="4.2" opacity="0.22"/>' +
      '<path d="M5.2 18.8 C7.1 10.2 11.8 10.4 13.6 15.4 C15.4 20.6 19.9 20.5 22.6 11.6" stroke-width="2.5"/>' +
      '<circle cx="22.8" cy="10.4" r="1.2" fill="currentColor" stroke="none"/>' +
      '<path d="M8.8 12.9 L8.9 14.3 M12.2 12.8 L11.8 14.3 M16.4 17.6 L16.2 19.1" opacity="0.6" stroke-width="1.5"/>',
    amoeba:
      '<path d="M6.3 12.8 C5.5 7.4 10.5 4.4 15.1 6.2 C18.1 7.4 21.8 6.4 22.8 10.2 C23.8 14.1 21 15.2 19.9 18.4 C18.8 21.9 14.6 24.3 11.2 22.1 C8.1 20.2 7.1 17.6 6.3 12.8 Z" fill="currentColor" fill-opacity="0.2"/>' +
      '<circle cx="12.4" cy="12.6" r="1.5" fill="currentColor" stroke="none" opacity="0.72"/>' +
      '<circle cx="22.1" cy="21.4" r="2.1" fill="currentColor" fill-opacity="0.22" stroke-width="1.8"/>',
    tadpole:
      '<path d="M10.2 10.5 C10.0 6.5 18.0 6.4 18.2 10.5 C18.4 14.6 10.4 14.7 10.2 10.5 Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<circle cx="12.7" cy="9.9" r="1.15" fill="currentColor" stroke="none"/>' +
      '<circle cx="15.8" cy="9.8" r="1.15" fill="currentColor" stroke="none"/>' +
      '<path d="M14.2 13.7 C12.4 17.2 16.4 19.6 14.0 23.6" stroke-width="2.1"/>' +
      '<path d="M10.3 9.4 L6.4 7.6 L4.6 9.8 M10.2 11.3 L5.8 11.8 L4.4 14.4 M10.8 12.8 L7.4 15.4 L6.5 18.2"/>' +
      '<path d="M18.1 9.4 L22.0 7.6 L23.8 9.8 M18.2 11.3 L22.6 11.8 L24.0 14.4 M17.6 12.8 L21.0 15.4 L21.9 18.2"/>',
    paper:
      '<path d="M6.4 5.2 Q13.8 3.6 21.4 5.8 Q22.8 13.8 20.9 22.9 Q13.4 24.4 6.2 22.2 Q4.8 13.8 6.4 5.2 Z" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M9.4 10.9 Q13.8 9.9 18.1 11.1" opacity="0.65" stroke-width="1.85"/>' +
      '<path d="M9.2 15.3 Q13.1 14.6 16.4 15.5" opacity="0.65" stroke-width="1.85"/>',
    archi:
      '<path d="M4.2 10.6 Q14 4.1 23.8 10.4 Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M6.8 10.6 Q7.1 15.4 6.6 20.4 M11.8 10.7 Q12.1 15.5 11.6 20.4 M16.3 10.6 Q16.6 15.4 16.1 20.4 M21.2 10.6 Q21.5 15.4 21 20.4"/>' +
      '<path d="M3.8 21.6 Q13.9 20.4 24.2 21.8"/>',
    trash:
      '<path d="M5.6 8.2 Q14 6.8 22.4 8.3"/>' +
      '<path d="M10.4 7.7 Q11.4 4.5 14 4.5 Q16.6 4.5 17.6 7.8"/>' +
      '<path d="M7.6 8.5 Q8.1 16.2 9.1 22.6 Q14 23.7 19 22.5 Q20 16.1 20.5 8.6" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M11.6 12.1 Q11.9 16.2 12.1 19.3 M16.4 12 Q16.1 16.2 15.9 19.3" opacity="0.62" stroke-width="1.8"/>',
    check:
      '<path d="M5.2 14.8 Q8.9 18.8 11.4 21.4 Q16.4 13.8 23.1 6.2" stroke-width="2.9"/>'
  };

  function fmDoodleIcon(kind) {
    const body = FM_DOODLE_ICONS[kind] || FM_DOODLE_ICONS.target;
    return '<svg class="h2-doodle-ico h2-doodle-' + kind + '" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  // --- CSS authentique BioGen + H2 ---
  function injectStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("h2-firemoji360-styles")) return;
    const st = document.createElement("style");
    st.id = "h2-firemoji360-styles";
    st.textContent = [
      // Thème papier découpé : Théâtre de Nuit & Scotch (sans angles droits)
      ".h2-doodle-ico{display:inline-block;vertical-align:middle;overflow:visible;flex-shrink:0;transition:transform 0.16s cubic-bezier(0.22,1.32,0.36,1);}",
      ".h2-fm-round-btn .h2-doodle-ico{width:25px;height:25px;}",
      "#h2-fm-alien-btn .h2-doodle-ico{width:26px;height:26px;}",
      ".h2-fm-cam-btn .h2-doodle-ico{width:17px;height:17px;}",
      ".h2-fm-energy-pill .h2-doodle-ico{width:15px;height:15px;color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-mini-btn .h2-doodle-ico{width:15px;height:15px;vertical-align:-2px;margin-right:3px;}",
      "#h2-fm-expr-close .h2-doodle-ico,#h2-fm-chat-send .h2-doodle-ico,[data-pp-act='close'] .h2-doodle-ico{margin-right:0;}",
      ".h2-fm-round-btn:hover .h2-doodle-ico,#h2-fm-alien-btn:hover .h2-doodle-ico,.h2-fm-cam-btn:hover .h2-doodle-ico{transform:rotate(-5deg) scale(1.08);}",
      "#h2-fm-overlay{position:fixed;inset:0;pointer-events:none;z-index:1200;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}",
      ".h2-fm-tag{position:absolute;left:0;top:0;will-change:transform;padding:3px 10px;border:none;border-radius:0;background:transparent;isolation:isolate;font:700 11px/1.2 system-ui,sans-serif;color:var(--h2p-ink,#f6eed9);white-space:nowrap;filter:drop-shadow(0 3px 0 rgba(7,9,22,0.72));}",
      ".h2-fm-tag::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);clip-path:var(--h2p-cut-tag,polygon(7% 8%,52% 1%,94% 9%,99% 54%,92% 93%,46% 99%,6% 91%,1% 47%));}",
      ".h2-fm-tag.me{color:var(--h2p-mint-ink,#102a1d);}",
      ".h2-fm-tag.me::before{background-color:var(--h2p-mint,#58b882);}",
      ".h2-fm-tag.mono{color:#ffffff;}",
      ".h2-fm-tag.mono::before{background-color:#0e0e12;box-shadow:inset 0 0 0 1px #ffffff;}",
      ".h2-fm-speech{position:absolute;left:0;top:0;will-change:transform,opacity;padding:9px 15px 14px;border:none;border-radius:0;background:transparent;isolation:isolate;font-weight:700;line-height:1.22;color:var(--h2p-ink,#f6eed9);text-align:center;max-width:252px;word-break:break-word;filter:drop-shadow(0 3px 0 rgba(7,9,22,0.72));}",
      ".h2-fm-speech::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg-alt,#393066);clip-path:var(--h2p-cut-speech,polygon(3% 7%,52% 1%,96% 6%,99% 50%,95% 86%,60% 85%,48% 100%,40% 86%,4% 87%,1% 46%));}",
      ".h2-fm-speech::after{display:none;}",
      ".h2-fm-speech.chat{font-size:13.5px;font-weight:700;color:var(--h2p-ink,#f6eed9);}",
      ".h2-fm-speech.chat::before{background-color:var(--h2p-bg,#2a244f);}",

      // Barre d'actions rondes en bas à droite + pastille Énergie à gauche
      "#h2-fm-action-bar{position:fixed;bottom:16px;right:16px;z-index:2420;display:none;gap:10px;align-items:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}",
      "#h2-fm-action-bar.visible{display:flex;}",
      ".h2-fm-energy-pill{position:relative;pointer-events:auto;background:transparent;border:none;border-radius:0;isolation:isolate;padding:7px 12px;display:flex;flex-direction:column;gap:4px;min-width:88px;color:var(--h2p-ink,#f6eed9);transform:rotate(1deg);filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)) drop-shadow(0 6px 10px rgba(4,6,16,0.36)));}",
      ".h2-fm-energy-pill::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-tag,polygon(7% 8%,52% 1%,94% 9%,99% 54%,92% 93%,46% 99%,6% 91%,1% 47%));}",
      ".h2-fm-energy-pill::after{content:'';position:absolute;inset:0;z-index:-2;pointer-events:none;background:var(--h2p-rim,rgba(240,223,170,0.42));clip-path:var(--h2p-cut-tag,polygon(7% 8%,52% 1%,94% 9%,99% 54%,92% 93%,46% 99%,6% 91%,1% 47%));transform:scale(1.04) rotate(0.7deg);}",
      ".h2-fm-bhdr{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:var(--h2p-ink,#f6eed9);gap:6px;line-height:1;}",
      ".h2-fm-bbg{width:100%;height:7px;background:rgba(246,238,217,0.2);border-radius:0;overflow:hidden;clip-path:var(--h2p-cut-bar,polygon(2% 14%,48% 2%,98% 12%,99% 84%,52% 98%,1% 86%));}",
      ".h2-fm-bfill{height:100%;border-radius:0;clip-path:var(--h2p-cut-bar,polygon(2% 14%,48% 2%,98% 12%,99% 84%,52% 98%,1% 86%));transition:width 0.2s ease-out;background:var(--h2p-mint,#58b882);}",
      ".h2-fm-round-btn{position:relative;width:46px;height:46px;border-radius:0;background:transparent;border:none;isolation:isolate;color:var(--h2p-ink,#f6eed9);font-size:19px;display:flex;align-items:center;justify-content:center;cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)) drop-shadow(0 6px 10px rgba(4,6,16,0.36)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),filter 0.14s ease,opacity 0.14s ease;}",
      ".h2-fm-round-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-round,polygon(22% 4%,54% 0.5%,83% 10%,97% 36%,94% 69%,76% 94%,44% 99%,15% 87%,2% 58%,6% 26%));transition:background-color 0.14s ease;}",
      ".h2-fm-round-btn::after{content:'';position:absolute;inset:0;z-index:-2;pointer-events:none;background:var(--h2p-rim,rgba(240,223,170,0.42));clip-path:var(--h2p-cut-round,polygon(22% 4%,54% 0.5%,83% 10%,97% 36%,94% 69%,76% 94%,44% 99%,15% 87%,2% 58%,6% 26%));transform:scale(1.045) rotate(1deg);}",
      ".h2-fm-round-btn:hover{transform:translateY(-2px) rotate(-1.5deg) scale(1.04);}",
      ".h2-fm-round-btn:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
      ".h2-fm-round-btn:active{transform:translateY(1px) rotate(0.8deg) scale(0.93);}",
      ".h2-fm-round-btn.dice{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-fm-round-btn.dice::before{background-color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-round-btn.dice:hover::before{background-color:#fae68e;}",
      ".h2-fm-round-btn.dice.is-morph-locked{opacity:0.48;cursor:not-allowed;filter:saturate(0.45) var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)));transform:scale(0.94);}",
      ".h2-fm-round-btn.host-swing-holding{transform:scale(1.12) rotate(-2deg);filter:drop-shadow(0 0 18px rgba(246,222,120,0.75)) drop-shadow(0 4px 0 rgba(7,9,22,0.8));}",

      // Barre d'expression émojis (1..5) & Chat
      "#h2-fm-expr{position:fixed;left:50%;bottom:74px;transform:translateX(-50%) rotate(-0.6deg);z-index:2430;display:none;align-items:center;gap:6px;padding:9px 13px;border-radius:0;background:transparent;border:none;isolation:isolate;will-change:transform;contain:layout style;filter:drop-shadow(0 4px 0 rgba(7,9,22,0.72));}",
      "#h2-fm-expr::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:linear-gradient(180deg,rgba(255,255,255,0.04),rgba(0,0,0,0.08));clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
      "#h2-fm-expr::after{content:'';position:absolute;top:-6px;right:16px;width:36px;height:12px;transform:rotate(12deg);background:var(--h2p-tape,rgba(235,214,173,0.66));clip-path:var(--h2p-cut-tape,polygon(4% 12%,18% 4%,52% 9%,85% 2%,96% 16%,94% 52%,99% 86%,80% 94%,44% 90%,12% 97%,2% 84%,5% 48%));pointer-events:none;z-index:3;}",
      "#h2-fm-expr.visible{display:flex;}",
      ".h2-fm-emoji-btn{position:relative;width:42px;height:42px;font-size:24px;line-height:1;border-radius:0;border:none;background:transparent;isolation:isolate;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1);}",
      ".h2-fm-emoji-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);box-shadow:inset 0 -3px 0 rgba(7,9,22,0.34);clip-path:var(--h2p-cut-round,polygon(22% 4%,54% 0.5%,83% 10%,97% 36%,94% 69%,76% 94%,44% 99%,15% 87%,2% 58%,6% 26%));transition:background-color 0.14s ease;}",
      ".h2-fm-emoji-btn:hover{transform:translateY(-2px) rotate(-3deg) scale(1.1);}",
      ".h2-fm-emoji-btn:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
      "#h2-fm-chat-wrap{display:none;align-items:center;gap:6px;}",
      "#h2-fm-chat-input{width:210px;max-width:52vw;padding:8px 12px;border-radius:0;border:none;background-color:var(--h2p-bg-deep,#1d1839);background-image:var(--h2p-grain,none);color:var(--h2p-ink,#f6eed9);font:600 13px system-ui,sans-serif;clip-path:var(--h2p-cut-input,polygon(1.5% 11%,44% 2%,98.2% 9%,99% 88%,58% 98%,1% 90%));outline:none;}",
      "#h2-fm-chat-input::placeholder{color:var(--h2p-muted,#c9bfdf);opacity:0.78;}",
      "#h2-fm-chat-count{font:700 11px ui-monospace,monospace;color:var(--h2p-muted,#c9bfdf);min-width:34px;text-align:right;}",
      ".h2-fm-mini-btn{position:relative;background:transparent;color:var(--h2p-ink,#f6eed9);border:none;border-radius:0;isolation:isolate;padding:7px 12px;font:700 12px/1.1 system-ui,sans-serif;cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1);}",
      ".h2-fm-mini-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
      ".h2-fm-mini-btn:hover{transform:translateY(-1px) rotate(-1deg);}",
      ".h2-fm-mini-btn.primary{color:var(--h2p-coral-ink,#fff6ea);}",
      ".h2-fm-mini-btn.primary::before{background-color:var(--h2p-coral,#df6b61);}",

      // Modale Paramètres Écosystème & Hôte N&B
      "#h2-fm-modal{position:fixed;inset:0;z-index:2620;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(9,8,22,0.82);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);}",
      "#h2-fm-modal.visible{display:flex;}",
      ".h2-fm-modal-card{width:460px;max-width:96vw;max-height:86vh;overflow-y:auto;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);border:none;border-radius:0;clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));padding:20px;color:var(--h2p-ink,#f6eed9);filter:var(--h2p-shadow,drop-shadow(0 5px 0 rgba(7,9,22,0.72)) drop-shadow(0 12px 18px rgba(4,6,16,0.44)));transform:rotate(-0.4deg);display:flex;flex-direction:column;gap:14px;}",
      ".h2-fm-modal-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px dashed rgba(240,223,170,0.24);padding-bottom:10px;color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-sec{background-color:var(--h2p-bg-alt,#393066);background-image:var(--h2p-grain,none);border:none;border-radius:0;clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));padding:13px;display:flex;flex-direction:column;gap:8px;}",
      ".h2-fm-sec.host{background-color:#151226;border:none;outline:2px dashed rgba(246,238,217,0.45);outline-offset:-4px;}",
      ".h2-fm-sec-title{font:800 13px/1.2 system-ui,sans-serif;color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;}",
      ".h2-fm-stat-box{background-color:var(--h2p-bg-deep,#1d1839);background-image:var(--h2p-grain,none);border:none;border-radius:0;clip-path:var(--h2p-cut-tag,polygon(7% 8%,52% 1%,94% 9%,99% 54%,92% 93%,46% 99%,6% 91%,1% 47%));padding:8px 4px;text-align:center;}",
      ".h2-fm-stat-box strong{display:block;font-size:16px;color:var(--h2p-ink,#f6eed9);}",
      ".h2-fm-stat-box span{font-size:10px;color:var(--h2p-muted,#c9bfdf);}",
      ".h2-fm-pills{display:flex;flex-wrap:wrap;gap:6px;}",
      ".h2-fm-pill{position:relative;padding:6px 12px;border-radius:0;font:700 11.5px system-ui,sans-serif;background:transparent;border:none;isolation:isolate;color:var(--h2p-ink,#f6eed9);cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.7)));}",
      ".h2-fm-pill::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-tag,polygon(7% 8%,52% 1%,94% 9%,99% 54%,92% 93%,46% 99%,6% 91%,1% 47%));}",
      ".h2-fm-pill.active{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-fm-pill.active::before{background-color:var(--h2p-accent,#f6de78);}",
      "#h2-fm-modal input,#h2-fm-modal select{width:100%;box-sizing:border-box;padding:8px 11px;border-radius:0;border:none;background-color:var(--h2p-bg-deep,#1d1839);background-image:var(--h2p-grain,none);color:var(--h2p-ink,#f6eed9);font:600 12.5px system-ui,sans-serif;clip-path:var(--h2p-cut-input,polygon(1.5% 11%,44% 2%,98.2% 9%,99% 88%,58% 98%,1% 90%));outline:none;}",
      ".h2-fm-host-toggle{position:relative;width:100%;text-align:left;padding:9px 12px;border-radius:0;border:none;background:transparent;isolation:isolate;color:var(--h2p-ink,#f6eed9);font:700 12px system-ui,sans-serif;cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.7)));}",
      ".h2-fm-host-toggle::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
      ".h2-fm-host-toggle.on{color:var(--h2p-mint-ink,#102a1d);}",
      ".h2-fm-host-toggle.on::before{background-color:var(--h2p-mint,#58b882);}",

      // Écran veille & toast
      "#h2-fm-sleep{position:fixed;inset:0;z-index:2650;display:none;align-items:center;justify-content:center;background:rgba(9,8,22,0.86);}",
      "#h2-fm-sleep.visible{display:flex;}",
      ".h2-fm-sleep-card{position:relative;overflow:visible;padding:26px 30px;border-radius:0;background:transparent;border:none;isolation:isolate;text-align:center;color:var(--h2p-ink,#f6eed9);max-width:340px;font-family:system-ui,sans-serif;filter:var(--h2p-shadow,drop-shadow(0 5px 0 rgba(7,9,22,0.72)) drop-shadow(0 12px 18px rgba(4,6,16,0.44)));transform:rotate(-0.8deg);}",
      ".h2-fm-sleep-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
      ".h2-fm-sleep-card::after{content:'';position:absolute;top:-7px;left:50%;width:48px;height:13px;transform:translateX(-50%) rotate(-3.5deg);background:var(--h2p-tape,rgba(235,214,173,0.66));clip-path:var(--h2p-cut-tape,polygon(4% 12%,18% 4%,52% 9%,85% 2%,96% 16%,94% 52%,99% 86%,80% 94%,44% 90%,12% 97%,2% 84%,5% 48%));pointer-events:none;z-index:3;}",
      "#h2-fm-toast{position:fixed;left:50%;top:64px;transform:translateX(-50%) rotate(-0.7deg);z-index:2660;display:none;padding:8px 18px;max-width:92vw;text-align:center;border-radius:0;background:transparent;border:none;isolation:isolate;color:var(--h2p-accent-ink,#1e1938);font:800 12px system-ui,sans-serif;pointer-events:none;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)) drop-shadow(0 6px 10px rgba(4,6,16,0.36)));}",
      "#h2-fm-toast::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-accent,#f6de78);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-toast,polygon(3.5% 9%,34% 1.5%,71% 5%,97% 2.5%,99.2% 52%,95.5% 94%,64% 98%,28% 93%,2.2% 97%,0.4% 48%));}",
      "#h2-fm-toast.visible{display:block;}",
      "#h2-fm-alien-btn{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));left:calc(14px + env(safe-area-inset-left,0px));z-index:2620;width:44px;height:44px;border-radius:0;border:none;background:transparent;isolation:isolate;color:var(--h2p-ink,#f6eed9);font-size:20px;display:none;align-items:center;justify-content:center;cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)));user-select:none;}",
      "body.h2-is-fullscreen #h2-fm-alien-btn{top:calc(14px + max(env(safe-area-inset-top,0px),46px));}",
      "#h2-fm-alien-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-round,polygon(22% 4%,54% 0.5%,83% 10%,97% 36%,94% 69%,76% 94%,44% 99%,15% 87%,2% 58%,6% 26%));}",
      "#h2-fm-alien-btn.visible{display:flex;}",
      "#h2-fm-alien-cam{display:flex;flex-direction:column;gap:6px;margin-top:6px;padding-top:8px;border-top:2px dashed rgba(240,223,170,0.24);min-width:168px;}",
      "#h2-fm-alien-cam.is-compact{margin-top:0;padding-top:0;border-top:none;}",
      "#h2-fm-alien-cam.is-floating{position:fixed;top:calc(64px + env(safe-area-inset-top,0px));left:calc(14px + env(safe-area-inset-left,0px));z-index:2620;margin-top:0;padding:12px 10px 10px;border:none;border-radius:0;background:transparent;isolation:isolate;filter:var(--h2p-shadow,drop-shadow(0 5px 0 rgba(7,9,22,0.72)) drop-shadow(0 12px 18px rgba(4,6,16,0.44)));transform:rotate(-0.9deg);display:none;}",
      "body.h2-is-fullscreen #h2-fm-alien-cam.is-floating{top:calc(64px + max(env(safe-area-inset-top,0px),46px));}",
      "body.h2-big-ui.h2-is-fullscreen #h2-fm-alien-cam.is-floating{top:calc(82px + max(env(safe-area-inset-top,0px),46px));}",
      "#h2-fm-alien-cam.is-floating::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
      "#h2-fm-alien-cam.is-floating::after{content:'';position:absolute;top:-7px;left:50%;width:44px;height:13px;transform:translateX(-50%) rotate(-3.5deg);background:var(--h2p-tape,rgba(235,214,173,0.66));clip-path:var(--h2p-cut-tape,polygon(4% 12%,18% 4%,52% 9%,85% 2%,96% 16%,94% 52%,99% 86%,80% 94%,44% 90%,12% 97%,2% 84%,5% 48%));pointer-events:none;z-index:3;}",
      "#h2-fm-alien-cam.is-floating.visible{display:flex;}",
      "#h2-fm-alien-simple{display:flex;flex-direction:column;gap:6px;}",
      "#h2-fm-alien-advanced{display:flex;flex-direction:column;gap:6px;}",
      "#h2-fm-alien-cam:not(.is-compact) #h2-fm-alien-simple{display:none;}",
      "#h2-fm-alien-cam.is-compact #h2-fm-alien-advanced{display:none;}",
      "body.h2-user-secret-unlocked #h2-fm-alien-cam.is-compact #h2-fm-alien-advanced{display:flex;margin-top:6px;padding-top:8px;border-top:2px dashed rgba(240,223,170,0.24);}",
      "body:not(.h2-user-secret-unlocked) #alien-action-bubble.h2-fm-alien-compact-bubble > :not(#h2-fm-alien-cam):not(#h2-choir-portal-alien-menu):not(#h2-alien-update-btn){display:none !important;}",
      ".h2-fm-cam-title{font:800 10px system-ui,sans-serif;letter-spacing:0.06em;text-transform:uppercase;color:var(--h2p-muted,#c9bfdf);padding:0 4px 2px;}",
      ".h2-fm-cam-btn{position:relative;appearance:none;border:none;background:transparent;isolation:isolate;color:var(--h2p-ink,#f6eed9);border-radius:0;padding:7px 11px;font:700 12px system-ui,sans-serif;text-align:left;cursor:pointer;display:flex;align-items:center;gap:6px;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),color 0.14s ease;}",
      ".h2-fm-cam-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));transition:background-color 0.14s ease;}",
      ".h2-fm-cam-btn:hover{color:var(--h2p-accent,#f6de78);transform:translateY(-1px) rotate(-0.8deg);}",
      ".h2-fm-cam-btn:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
      ".h2-fm-cam-btn.active{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-fm-cam-btn.active::before{background-color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-cam-btn.active:hover{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-fm-cam-btn.active:hover::before{background-color:#fae68e;}",
      ".h2-fm-crea-sub{display:none;flex-direction:column;gap:5px;margin:2px 0 3px 8px;padding-left:8px;border-left:2px dashed rgba(240,223,170,0.42);}",
      ".h2-fm-crea-sub.visible{display:flex;}",
      ".h2-fm-crea-btn{position:relative;appearance:none;border:none;background:transparent;isolation:isolate;color:var(--h2p-muted,#c9bfdf);border-radius:0;padding:6px 10px;font:700 11px system-ui,sans-serif;text-align:left;cursor:pointer;display:flex;align-items:center;gap:5px;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.7)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1);}",
      ".h2-fm-crea-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg-deep,#1d1839);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
      ".h2-fm-crea-btn:hover{transform:translateY(-1px) rotate(-0.8deg);color:var(--h2p-ink,#f6eed9);}",
      ".h2-fm-crea-btn.active{color:var(--h2p-mint-ink,#102a1d);}",
      ".h2-fm-crea-btn.active::before{background-color:var(--h2p-mint,#58b882);}",
      // Modale Atelier Coupage Papier
      "#h2-fm-paper-modal{position:fixed;inset:0;z-index:2640;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(9,8,22,0.84);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);}",
      "#h2-fm-paper-modal.visible{display:flex;}",
      ".h2-fm-paper-card{width:500px;max-width:96vw;max-height:90vh;overflow-y:auto;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);border:none;border-radius:0;clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));padding:16px 18px;color:var(--h2p-ink,#f6eed9);filter:var(--h2p-shadow,drop-shadow(0 5px 0 rgba(7,9,22,0.72)) drop-shadow(0 12px 18px rgba(4,6,16,0.44)));transform:rotate(-0.4deg);display:flex;flex-direction:column;gap:10px;font-family:system-ui,sans-serif;}",
      ".h2-fm-paper-hdr{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:2px dashed rgba(240,223,170,0.24);padding-bottom:8px;color:var(--h2p-accent,#f6de78);}",
      ".h2-fm-paper-canvas{width:100%;height:auto;aspect-ratio:460/280;border-radius:0;border:none;clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));background:var(--h2p-bg-deep,#1d1839);touch-action:none;cursor:crosshair;display:block;}",
      ".h2-fm-paper-row{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".h2-fm-paper-actions{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-top:2px;}",

      // Mode GROS BOUTON (accessibilité)
      "body.h2-big-ui #h2-fm-action-bar{gap:13px;bottom:18px;right:18px;}",
      "body.h2-big-ui #h2-fm-expr{bottom:94px;}",
      "body.h2-big-ui .h2-fm-round-btn{width:64px;height:64px;font-size:28px;}",
      "body.h2-big-ui .h2-fm-round-btn .h2-doodle-ico{width:34px;height:34px;}",
      "body.h2-big-ui .h2-fm-energy-pill{padding:10px 15px;min-width:112px;}",
      "body.h2-big-ui .h2-fm-energy-pill .h2-doodle-ico{width:18px;height:18px;}",
      "body.h2-big-ui .h2-fm-bhdr{font-size:15px;}",
      "body.h2-big-ui .h2-fm-bbg{height:10px;}",
      "body.h2-big-ui #h2-fm-alien-btn{width:60px;height:60px;font-size:28px;}",
      "body.h2-big-ui #h2-fm-alien-btn .h2-doodle-ico{width:36px;height:36px;}",
      "body.h2-big-ui #h2-fm-alien-cam{min-width:220px;gap:9px;}",
      "body.h2-big-ui .h2-fm-cam-title{font-size:13.5px;}",
      "body.h2-big-ui .h2-fm-cam-btn{padding:12px 16px;font-size:16.5px;gap:9px;}",
      "body.h2-big-ui .h2-fm-cam-btn .h2-doodle-ico{width:22px;height:22px;}",
      "body.h2-big-ui .h2-fm-crea-btn{padding:10px 14px;font-size:15px;}",
      "body.h2-big-ui #h2-fm-alien-cam label,body.h2-big-ui #h2-fm-alien-cam span{font-size:15px !important;}",
      "body.h2-big-ui .h2-fm-emoji-btn{width:56px;height:56px;font-size:32px;}",
      "body.h2-big-ui .h2-fm-mini-btn{padding:11px 16px;font-size:15.5px;}",
      "body.h2-big-ui .h2-fm-pill{padding:10px 16px;font-size:15px;}",
      "body.h2-big-ui #h2-fm-toast{font-size:16px;padding:11px 22px;}",
      "body.h2-big-ui .h2-fm-paper-card{width:580px;gap:13px;}",
      "body.h2-big-ui #h2-fm-paper-modal .h2-fm-cam-btn{padding:12px 15px;font-size:16px;}",
      "@media (pointer:coarse){#h2-fm-modal,#h2-fm-paper-modal,#h2-fm-sleep{backdrop-filter:none;-webkit-backdrop-filter:none;}.h2-fm-round-btn,.h2-fm-energy-pill,#h2-fm-alien-btn,#h2-fm-alien-cam.is-floating{filter:drop-shadow(0 3px 0 rgba(7,9,22,0.72));}}",
      "#h2-fm-lz-stick{position:fixed;left:0;top:0;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;border:2px solid rgba(246,222,120,0.62);background:radial-gradient(circle,rgba(92,214,97,0.16),rgba(20,17,38,0.28));pointer-events:none;z-index:2590;display:none;will-change:transform;}",
      "#h2-fm-lz-stick-knob{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(246,222,120,0.88);border:2px solid rgba(27,22,48,0.85);box-shadow:0 2px 8px rgba(7,9,22,0.55);will-change:transform;}"
    ].join("");
    document.head.appendChild(st);
  }

  // --- Projection monde 3D -> écran 2D (pour bulles et tags éventuels) ---
  function projectWorldToScreen(worldPos, camera, canvas, rectOpt) {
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

    const rect = rectOpt || canvas.getBoundingClientRect();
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
    const isLizardUserDefault = isUserMode && params.skinMode === "lizard";
    if (isLizardUserDefault) {
      if (cfg.compactAlienMenu === undefined) params.compactAlienMenu = true;
      if (cfg.dragSteer === undefined && (!cfg.cameraMode || cfg.cameraMode === "center")) {
        params.cameraMode = "drone";
        params.dragSteer = true;
      }
    }
    const cmRaw = String(params.cameraMode || "center");
    params.cameraMode = (cmRaw === "free" || cmRaw === "drone" || cmRaw === "drone_tps" || cmRaw === "drone_crea" || cmRaw === "drone_look") ? cmRaw : "center";
    const creaRaw = String(params.droneCreaStyle || "mix");
    params.droneCreaStyle = (creaRaw === "cine" || creaRaw === "fpv" || creaRaw === "social") ? creaRaw : "mix";
    params.support = String(params.support || "scene") === "sky" ? "sky" : "scene";
    const comp = String(params.compensation || "simple");
    params.compensation = (comp === "exact" || comp === "sans") ? comp : "simple";
    params.avoidColliders = Boolean(params.avoidColliders);
    params.avoidOthers = params.avoidOthers !== false;
    params.turnRadius = clamp(Number.isFinite(Number(params.turnRadius)) ? Number(params.turnRadius) : 1.0, 0.2, 2.0);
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
    params.hybridPtero = Boolean(params.hybridPtero);
    params.hybridTache = Boolean(params.hybridTache);
    params.hybridOctopus = Boolean(params.hybridOctopus);
    params.hybridPaper = Boolean(params.hybridPaper);
    params.hybridTadpole = Boolean(params.hybridTadpole);
    params.paperDiceRequiresUnlock = Boolean(params.paperDiceRequiresUnlock);
    params.tacheHideDragArchi = Boolean(params.tacheHideDragArchi);
    params.tacheTopdownStick = params.tacheTopdownStick !== false;
    params.walkOnRelief = Boolean(params.walkOnRelief);
    params.walkOnArchi = cfg.walkOnArchi !== undefined
      ? Boolean(cfg.walkOnArchi)
      : (cfg.walkOnRelief !== undefined ? Boolean(cfg.walkOnRelief) : false);
    params.walkOnMeshes = cfg.walkOnMeshes !== undefined
      ? Boolean(cfg.walkOnMeshes)
      : (cfg.walkOnRelief !== undefined ? Boolean(cfg.walkOnRelief) : false);
    if (cfg.walkOnRelief === false && cfg.walkOnArchi === undefined && cfg.walkOnMeshes === undefined) {
      params.walkOnArchi = false;
      params.walkOnMeshes = false;
    }
    params.walkOnRelief = Boolean(params.walkOnArchi || params.walkOnMeshes);
    params.randomDiceForm = Boolean(params.randomDiceForm);
    params.tacheCamMode = String(params.tacheCamMode || "topdown") === "center" ? "center" : "topdown";
    params.tacheScale = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
    const tsmRaw = String(params.tacheShapeMode || "amibe");
    params.tacheShapeMode = (tsmRaw === "rng" || tsmRaw === "cutout" || tsmRaw === "worm") ? tsmRaw : "amibe";
    params.octopusScale = clamp(Number(params.octopusScale) || 1.0, 0.35, 2.5);
    params.tadpoleCamMode = String(params.tadpoleCamMode || "center") === "topdown" ? "topdown" : "center";
    params.tadpoleScale = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
    params.paperCamMode = String(params.paperCamMode || "topdown") === "center" ? "center" : "topdown";
    params.paperScale = clamp(Number(params.paperScale) || 1.0, 0.35, 2.5);
    params.paperMotionMode = String(params.paperMotionMode || "paper") === "worm" ? "worm" : "paper";
    params.paperShapeSource = String(params.paperShapeSource || "rng") === "custom" ? "custom" : "rng";
    params.paperCustomPoly = Array.isArray(params.paperCustomPoly) && params.paperCustomPoly.length >= 3
      ? params.paperCustomPoly.map((p) => ({ u: clamp(Number(p.u ?? p.x) || 0, -1.5, 1.5), v: clamp(Number(p.v ?? p.y) || 0, -1.5, 1.5) }))
      : null;
    if (params.paperCustomWormDir && typeof params.paperCustomWormDir === "object") {
      const wdU = Number(params.paperCustomWormDir.u);
      const wdV = Number(params.paperCustomWormDir.v);
      const wdL = Math.hypot(wdU, wdV);
      params.paperCustomWormDir = (Number.isFinite(wdL) && wdL > 1e-4) ? { u: wdU / wdL, v: wdV / wdL } : null;
    } else {
      params.paperCustomWormDir = null;
    }
    params.showSprites = Boolean(params.showSprites);
    params.hiddenSpriteIds = Array.isArray(cfg.hiddenSpriteIds)
      ? cfg.hiddenSpriteIds.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim())
      : null;
    params.miniGameId = typeof params.miniGameId === "string" && params.miniGameId ? params.miniGameId : "accordCarillon";
    params.spriteMiniGames = normalizeSpriteMiniGames(cfg.spriteMiniGames ?? params.spriteMiniGames);
    params.choirPortal = (cfg.choirPortal && typeof cfg.choirPortal === "object") ? Object.assign({}, cfg.choirPortal) : null;
    params.decorSwitch = (cfg.decorSwitch && typeof cfg.decorSwitch === "object") ? Object.assign({}, cfg.decorSwitch) : null;
    params.traitBattle = (cfg.traitBattle && typeof cfg.traitBattle === "object") ? Object.assign({}, cfg.traitBattle) : null;
    params.morphDuration = clamp(Number(params.morphDuration) || 3.0, 0.45, 6.0);
    const pfm = String(params.pteroFlightMode || "fps_stick_alt");
    params.pteroFlightMode = (pfm === "glide_steer" || pfm === "look_tap_fly" || pfm === "auto_roam" || pfm === "center") ? pfm : "fps_stick_alt";
    const pvm = String(params.pteroViewMode || "tps");
    params.pteroViewMode = (pvm === "tps_cine" || pvm === "fpv") ? pvm : "tps";
    const pst = String(params.pteroSpeedTier || "normal");
    params.pteroSpeedTier = (pst === "slow" || pst === "fast") ? pst : "normal";
    params.pteroScale = clamp(Number(params.pteroScale) || 0.72, 0.35, 2.5);
    params.pteroInvertPitch = Boolean(params.pteroInvertPitch);
    params.pteroWallCushion = params.pteroWallCushion !== false;
    params.audioEnabled = params.audioEnabled !== false;
    params.hostMode = Boolean(cfg.hostMode);
    params.firebaseEnabled = cfg.firebaseEnabled !== false;
    if (!params.firebaseEnabled) {
      params.firebase = { apiKey: "", databaseURL: "", projectId: "" };
    }

    const planes = buildRoomPlanes(walls);
    let archiComplementApi = null;
    let mesh3dProvider = null;
    let asset3dProvider = null;
    function getArchiApi() {
      return archiComplementApi || (typeof window !== "undefined" && window.H2Studio && window.H2Studio.archiComplement) || null;
    }
    const mainEmitter = MeshEmitter(MAX_EMIT_VERTS);
    const morphSnapEmitter = MeshEmitter(5200);
    let lastCapturedOcBiases = null;
    let emitter = mainEmitter;

    let crowdScaleMult = 1.0;
    let currentCrowdCount = 1;
    let simFrameIndex = 0;
    let frameCamFrustum = null;
    let lastRemoteSwingAudioMs = 0;
    let mpSpritesSyncDirty = true;
    let lastMpForSpr = null;
    let lastMpPersistFlag = null;
    let lastMpWantPaper = null;
    let lastMpPortalChoirApplied = null;
    let fmSpritesRenderedOnSelf = false;
    function getCrowdScaleForEntity(ent) {
      return (ent && (ent.monochrome || ent.isMono)) ? Math.max(crowdScaleMult, CROWD_SCALE_HOST_MIN) : crowdScaleMult;
    }
    function getEffectiveSize(ent) {
      return params.size * getCrowdScaleForEntity(ent);
    }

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

    function isLizardSky() {
      return params.support !== "scene";
    }

    function cfgAllowRoof() {
      return !(renderer && renderer.state && renderer.state.showRoof === false);
    }

    function octopusUsesReliefWalk(c) {
      if (!c || !isOctopusForm(c)) return false;
      if (c === localPlayer || c.isPlayer) return true;
      if (params.walkOnArchi || params.walkOnMeshes) return currentCrowdCount <= 16;
      return Boolean(c.isLocalEuBot && currentCrowdCount <= 10);
    }

    function entityForcesReliefWalk(entityOrForce) {
      if (entityOrForce === true) return true;
      return Boolean(entityOrForce && typeof entityOrForce === "object" && octopusUsesReliefWalk(entityOrForce));
    }

    function getArchiColliderData(forceAll = false) {
      if (!forceAll && !params.walkOnArchi) return null;
      const archi = getArchiApi();
      if (archi && (typeof archi.isActive !== "function" || archi.isActive()) && typeof archi.getColliderData === "function") {
        return archi.getColliderData() || null;
      }
      return null;
    }

    function getExtraMeshColliderSources(forceAll = false) {
      if (!forceAll && !params.walkOnMeshes) return [];
      const list = [];
      const m3d = mesh3dProvider || (typeof window !== "undefined" && window.H2Studio && window.H2Studio.mesh3d) || null;
      const a3d = asset3dProvider || (typeof window !== "undefined" && window.H2Studio && window.H2Studio.asset3d) || null;
      if (m3d && typeof m3d.getColliderData === "function" && (typeof m3d.isEnabled !== "function" || m3d.isEnabled())) {
        const cd = m3d.getColliderData();
        if (cd) list.push(cd);
      }
      if (a3d && typeof a3d.getColliderData === "function" && (typeof a3d.isEnabled !== "function" || a3d.isEnabled())) {
        const cd = a3d.getColliderData();
        if (cd) list.push(cd);
      }
      return list;
    }

    function isReliefWalkActive(entityOrForce = false) {
      const forceAll = entityForcesReliefWalk(entityOrForce);
      if ((!forceAll && !params.walkOnArchi && !params.walkOnMeshes) || isLizardSky()) return false;
      if (typeof window === "undefined" || !window.H2SurfaceSnap) return false;
      if (getArchiColliderData(forceAll)) return true;
      return getExtraMeshColliderSources(forceAll).length > 0;
    }

    function getReliefSceneContext(forceAll = false) {
      const meshSources = [];
      let replacesWalls = false;
      const ac = getArchiColliderData(forceAll);
      if (ac) {
        meshSources.push(ac);
        if (ac.replacesWalls) replacesWalls = true;
      }
      const extras = getExtraMeshColliderSources(forceAll);
      for (let i = 0; i < extras.length; i++) meshSources.push(extras[i]);
      return {
        surfaceMode: replacesWalls ? "mesh" : "mesh_walls",
        meshSources,
        wallPlanes: planes
      };
    }

    function findNearestWallIdx(pt) {
      if (!Array.isArray(planes) || planes.length === 0) return 0;
      let bestW = 0;
      let bestD = Infinity;
      for (let i = 0; i < planes.length; i++) {
        const d = Math.abs(vDot(planes[i].normal, pt) - planes[i].d);
        if (d < bestD) { bestD = d; bestW = i; }
      }
      return bestW;
    }

    function raycastActiveScene(origin, dir, maxDistOpt, forceFlatWalls, forceAll = false) {
      if (!forceFlatWalls && isReliefWalkActive(forceAll) && window.H2SurfaceSnap) {
        const sc = getReliefSceneContext(forceAll);
        const hit = window.H2SurfaceSnap.raycastSurfaces(sc, origin, dir, maxDistOpt || 25.0);
        if (hit && hit.hit) {
          return {
            hit: true,
            point: hit.point,
            normal: hit.normal,
            wallIdx: Number.isFinite(hit.wallIdx) ? (hit.wallIdx | 0) : findNearestWallIdx(hit.point),
            t: hit.dist,
            kind: hit.kind || "mesh"
          };
        }
      }
      const rh = rayRoomDistance(origin, dir, planes);
      if (rh && rh.hit) {
        const wIdx = clamp(rh.wallIdx | 0, 0, Math.max(0, planes.length - 1));
        return {
          hit: true,
          point: rh.point,
          normal: planes[wIdx] ? planes[wIdx].normal.slice() : [0, 1, 0],
          wallIdx: wIdx,
          t: rh.t,
          kind: "wall"
        };
      }
      return { hit: false, point: null, normal: null, wallIdx: 0, t: Infinity };
    }

    function getReliefCameraRefPos() {
      const scfg = getSkyConfig();
      const fallback = scfg && Array.isArray(scfg.skyCenter) ? scfg.skyCenter : [0, 0.6, 0];
      const camPose = (activeCamera && typeof activeCamera.getEffectivePose === "function")
        ? activeCamera.getEffectivePose()
        : null;
      const cp = (camPose && Array.isArray(camPose.position)) ? camPose.position : null;
      if (!cp) return fallback;
      if (Array.isArray(planes) && planes.length > 0) {
        for (let i = 0; i < planes.length; i++) {
          if (vDot(planes[i].normal, cp) - planes[i].d < -0.05) return fallback;
        }
      }
      return cp;
    }

    function isHitCameraSide(point, normal, refCamPos) {
      if (!point || !normal) return false;
      const cam = refCamPos || getReliefCameraRefPos();
      const toCam = vSub(cam, point);
      const toCamLen = Math.hypot(toCam[0], toCam[1], toCam[2]);
      if (toCamLen > 1e-4) {
        const camDot = (normal[0] * toCam[0] + normal[1] * toCam[1] + normal[2] * toCam[2]) / toCamLen;
        if (camDot < -0.06) return false;
      }
      if (Array.isArray(planes) && planes.length > 0) {
        for (let i = 0; i < planes.length; i++) {
          const pl = planes[i];
          const sd = vDot(pl.normal, point) - pl.d;
          if (sd < -0.08) return false;
          if (sd < 0.06 && vDot(normal, pl.normal) < -0.25) return false;
        }
      }
      return true;
    }

    function snapPointToRelief(pt, upHint, forwardDir, searchDist, upLift, forceAll = false) {
      const Snap = typeof window !== "undefined" ? window.H2SurfaceSnap : null;
      if (!Snap) return { hit: false, point: pt.slice(), normal: upHint.slice(), kind: "none" };
      const sc = getReliefSceneContext(forceAll);
      const refCam = getReliefCameraRefPos();
      const res = Snap.snapToSurface(sc, pt, upHint, searchDist, {
        upLift,
        forwardDir,
        probeDist: Math.max(0.032, searchDist * 0.45),
        probeHeight: Math.min(upLift || 0.04, 0.035),
        wrapUnder: false,
        cameraPos: refCam,
        cameraFacingOnly: true,
        minCamDot: -0.05
      });
      if (res && res.hit && !isHitCameraSide(res.point, res.normal, refCam)) {
        return { hit: false, point: pt.slice(), normal: upHint.slice(), kind: "none" };
      }
      return res;
    }

    function stepReliefSurfaceMove(pos, normal, wallIdx, refFwd, dist, effScaleOpt, forceAll = false) {
      let curPos = pos.slice();
      let curNorm = vNorm(normal || [0, 1, 0]);
      let outFwd = vNorm(projectToPlane(refFwd || buildAnyTangent(curNorm), curNorm));
      let hitEdge = false;
      const absD = Math.abs(dist);
      if (absD < 1e-7) {
        return { pos: curPos, normal: curNorm, forward: outFwd, wallIdx: findNearestWallIdx(curPos), hitEdge: false };
      }
      const sign = dist >= 0.0 ? 1.0 : -1.0;
      const effS = Math.max(0.35, Number(effScaleOpt) || 1.0);
      const nSteps = clamp(Math.ceil(absD / 0.018), 1, 48);
      const ds = absD / nSteps;
      const upLift = Math.max(0.036, 0.055 * effS);
      const searchDist = Math.max(0.11, 0.16 * effS);
      const Snap = window.H2SurfaceSnap;
      const sc = getReliefSceneContext(forceAll);
      const refCam = getReliefCameraRefPos();

      for (let s = 0; s < nSteps; s++) {
        const moveDir = sign >= 0.0 ? outFwd : [-outFwd[0], -outFwd[1], -outFwd[2]];
        const cand = [
          curPos[0] + moveDir[0] * ds,
          curPos[1] + moveDir[1] * ds,
          curPos[2] + moveDir[2] * ds
        ];
        const snap = Snap.snapToSurface(sc, cand, curNorm, searchDist, {
          upLift,
          forwardDir: moveDir,
          probeDist: ds * 1.65 + 0.024,
          probeHeight: 0.024,
          maxAttachDrop: forceAll ? 0.068 : 0.045,
          wrapUnder: false,
          cameraPos: refCam,
          cameraFacingOnly: true,
          minCamDot: forceAll ? -0.02 : -0.05
        });
        if (!snap || !snap.hit || !isHitCameraSide(snap.point, snap.normal, refCam)) {
          hitEdge = true;
          break;
        }
        const prevN = curNorm;
        const nextN = vNorm(snap.normal);
        const stepDelta = vSub(snap.point, curPos);
        const jumpDist = Math.hypot(stepDelta[0], stepDelta[1], stepDelta[2]);
        if (forceAll && jumpDist > Math.max(0.145, ds * 6.5) && vDot(nextN, prevN) < -0.25) {
          hitEdge = true;
          break;
        }
        if (vDot(stepDelta, moveDir) < -0.002 && vDot(nextN, prevN) > 0.88) {
          hitEdge = true;
          break;
        }
        let nextFwd = rotMinVec(outFwd, prevN, nextN);
        nextFwd = projectToPlane(nextFwd, nextN);
        if (Math.hypot(nextFwd[0], nextFwd[1], nextFwd[2]) < 1e-5) {
          nextFwd = buildAnyTangent(nextN);
        } else {
          nextFwd = vNorm(nextFwd);
        }
        curPos = snap.point.slice();
        curNorm = nextN;
        outFwd = nextFwd;
      }
      return {
        pos: curPos,
        normal: curNorm,
        forward: outFwd,
        wallIdx: findNearestWallIdx(curPos),
        hitEdge
      };
    }

    function projectSurfaceUV(originPos, originNorm, originWall, axU, axV, u, v, allowRoof) {
      if (!isReliefWalkActive() || typeof window === "undefined" || !window.H2SurfaceSnap) {
        const mv = [
          axU[0] * u + axV[0] * v,
          axU[1] * u + axV[1] * v,
          axU[2] * u + axV[2] * v
        ];
        const res = walkOnRoom(originPos, originWall | 0, axU, mv, planes, allowRoof);
        return { pos: res.pos, normal: res.normal, wallIdx: res.wallIdx, hit: true };
      }
      const Snap = window.H2SurfaceSnap;
      const sc = getReliefSceneContext();
      const nrm = vNorm(originNorm || [0, 1, 0]);
      const disp = [
        axU[0] * u + axV[0] * v,
        axU[1] * u + axV[1] * v,
        axU[2] * u + axV[2] * v
      ];
      const distUV = Math.hypot(u, v);
      const cand = [
        originPos[0] + disp[0],
        originPos[1] + disp[1],
        originPos[2] + disp[2]
      ];
      if (distUV < 1e-5) {
        return { pos: originPos.slice(), normal: nrm.slice(), wallIdx: findNearestWallIdx(originPos), hit: true };
      }
      const upLift = Math.max(0.08, distUV * 0.62 + 0.045);
      const downDist = Math.max(0.16, distUV * 0.95 + 0.08);
      const rayOrig = vAddScaled(cand, nrm, upLift);
      const mHit = Snap.raycastSurfaces(sc, rayOrig, [-nrm[0], -nrm[1], -nrm[2]], upLift + downDist);
      if (mHit && mHit.hit) {
        return {
          pos: mHit.point.slice(),
          normal: vNorm(mHit.normal),
          wallIdx: findNearestWallIdx(mHit.point),
          hit: true
        };
      }
      const srcOrig = vAddScaled(originPos, nrm, Math.max(0.055, distUV * 0.42));
      const aimPt = vAddScaled(cand, nrm, -0.04);
      const aimDir = vNorm(vSub(aimPt, srcOrig));
      const sHit = Snap.raycastSurfaces(sc, srcOrig, aimDir, Math.max(0.24, distUV * 1.45 + 0.14));
      if (sHit && sHit.hit) {
        return {
          pos: sHit.point.slice(),
          normal: vNorm(sHit.normal),
          wallIdx: findNearestWallIdx(sHit.point),
          hit: true
        };
      }
      const dirUV = vNorm(disp);
      const fSnap = snapPointToRelief(cand, nrm, dirUV, Math.max(0.16, distUV * 0.55), 0.08);
      if (fSnap && fSnap.hit) {
        return {
          pos: fSnap.point.slice(),
          normal: vNorm(fSnap.normal),
          wallIdx: findNearestWallIdx(fSnap.point),
          hit: true
        };
      }
      return { pos: cand, normal: nrm.slice(), wallIdx: originWall | 0, hit: false };
    }

    function getLizardScaleKAt(pos, u, scfg, isSkyOpt) {
      const isSky = typeof isSkyOpt === "boolean" ? isSkyOpt : isLizardSky();
      if (!isSky) return 1.0;
      if (scfg.compensation === "sans") return 1.0;
      if (scfg.compensation === "simple") return scfg.walkRadius / AVG_WALL_DISTANCE;
      return computeScaleK(true, pos, u, planes, scfg);
    }

    function xyToSurfaceDir(x, y) {
      const u = wrapX(x) / WORLD_W;
      const vNormY = clamp((clampY(y) - Y_MIN) / (Y_MAX - Y_MIN), 0.0, 1.0);
      const theta = (u - 0.5) * Math.PI * 2.0;
      const phi = LAT_MAX_RAD - vNormY * (LAT_MAX_RAD - LAT_MIN_RAD);
      const cosPhi = Math.cos(phi);
      return [cosPhi * Math.sin(theta), Math.sin(phi), -cosPhi * Math.cos(theta)];
    }

    function xyToSurfacePoint(x, y, scfg, isSkyOpt, forceAll = false) {
      const isSky = typeof isSkyOpt === "boolean" ? isSkyOpt : isLizardSky();
      const uDir = xyToSurfaceDir(x, y);
      if (isSky) {
        return {
          pos: uToSkyPos(uDir, scfg),
          u: uDir,
          normal: [-uDir[0], -uDir[1], -uDir[2]],
          wallIdx: 0
        };
      }
      const worldDir = skyLocalToWorldDir(uDir, scfg.yawDeg);
      const hit = raycastActiveScene(scfg.skyCenter, worldDir, 25.0, false, forceAll);
      if (hit && hit.hit) {
        const pt = hit.kind === "mesh" ? hit.point.slice() : clampInsidePlanes(hit.point, planes);
        const wIdx = clamp(hit.wallIdx | 0, 0, Math.max(0, planes.length - 1));
        return {
          pos: pt,
          u: uDir,
          normal: hit.normal ? hit.normal.slice() : planes[wIdx].normal.slice(),
          wallIdx: wIdx
        };
      }
      return {
        pos: [scfg.skyCenter[0], 0.02, scfg.skyCenter[2]],
        u: uDir,
        normal: [0.0, 1.0, 0.0],
        wallIdx: 0
      };
    }

    function surfacePointToXY(pos, u, scfg, isSkyOpt) {
      const isSky = typeof isSkyOpt === "boolean" ? isSkyOpt : isLizardSky();
      if (isSky) return skyLocalDirToXY(u);
      const dx = pos[0] - scfg.skyCenter[0];
      const dy = pos[1] - scfg.skyCenter[1];
      const dz = pos[2] - scfg.skyCenter[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-4) return { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
      const uLoc = worldDirToSkyLocal([dx / len, dy / len, dz / len], scfg.yawDeg);
      return skyLocalDirToXY(uLoc);
    }

    function stepLizardSurfaceMove(state, moveDir, dist, scfg, isSky, forceFlatWalls, forceAll = false) {
      const mv = [moveDir[0] * dist, moveDir[1] * dist, moveDir[2] * dist];
      if (isSky) {
        const res = walkOnSphere(state.u, moveDir, mv, scfg.walkRadius);
        return {
          pos: res.pos,
          normal: res.normal,
          forward: res.forward,
          u: res.u,
          wallIdx: 0
        };
      }
      if (!forceFlatWalls && isReliefWalkActive(forceAll)) {
        const effS = LIZARD_BASE_SCALE * getEffectiveSize(state);
        const res = stepReliefSurfaceMove(state.pos, state.normal, state.wallIdx, moveDir, dist, effS, forceAll);
        return {
          pos: res.pos,
          normal: res.normal,
          forward: res.forward,
          u: state.u,
          wallIdx: res.wallIdx,
          hitEdge: Boolean(res.hitEdge)
        };
      }
      const res = walkOnRoom(state.pos, state.wallIdx, moveDir, mv, planes, cfgAllowRoof());
      return {
        pos: res.pos,
        normal: res.normal,
        forward: res.forward,
        u: state.u,
        wallIdx: res.wallIdx
      };
    }

    function computeLizardIdealFoot(spineAnchor, ld, effSize, scfg, leadDist, isSkyOpt) {
      const isSky = typeof isSkyOpt === "boolean" ? isSkyOpt : isLizardSky();
      const kSeg = spineAnchor.scaleK * effSize;
      const segFwd = vNorm(vCross(spineAnchor.normal, spineAnchor.right));
      const dFwd = (ld.fwdBias + leadDist) * kSeg;
      const dLat = ld.latBias * kSeg;
      const mv = [
        segFwd[0] * dFwd + spineAnchor.right[0] * dLat,
        segFwd[1] * dFwd + spineAnchor.right[1] * dLat,
        segFwd[2] * dFwd + spineAnchor.right[2] * dLat
      ];
      if (isSky) {
        const res = walkOnSphere(spineAnchor.u, segFwd, mv, scfg.walkRadius);
        return { pos: res.pos, normal: res.normal, wallIdx: 0 };
      }
      if (isReliefWalkActive()) {
        const idealTarget = [
          spineAnchor.pos[0] + mv[0],
          spineAnchor.pos[1] + mv[1],
          spineAnchor.pos[2] + mv[2]
        ];
        const snap = snapPointToRelief(
          idealTarget,
          spineAnchor.normal,
          vNorm(mv),
          Math.max(0.14, 0.22 * kSeg),
          Math.max(0.055, 0.08 * kSeg)
        );
        if (snap && snap.hit) {
          return { pos: snap.point, normal: snap.normal, wallIdx: findNearestWallIdx(snap.point) };
        }
        const sc = getReliefSceneContext();
        const hipUp = vAddScaled(spineAnchor.pos, spineAnchor.normal, Math.max(0.04, 0.06 * kSeg));
        const aimDn = vAddScaled(idealTarget, spineAnchor.normal, -Math.max(0.06, 0.09 * kSeg));
        const rDir = vNorm(vSub(aimDn, hipUp));
        const rayHit = window.H2SurfaceSnap.raycastSurfaces(sc, hipUp, rDir, Math.max(0.24, 0.36 * kSeg));
        if (rayHit && rayHit.hit) {
          return { pos: rayHit.point, normal: rayHit.normal, wallIdx: findNearestWallIdx(rayHit.point) };
        }
        return { pos: idealTarget, normal: spineAnchor.normal.slice(), wallIdx: findNearestWallIdx(idealTarget) };
      }
      const wallI = clamp(spineAnchor.wallIdx | 0, 0, Math.max(0, planes.length - 1));
      const pl = planes[wallI];
      const sd = vDot(pl.normal, spineAnchor.pos) - pl.d;
      const startPt = clampInsidePlanes(vAddScaled(spineAnchor.pos, pl.normal, -sd), planes);
      const res = walkOnRoom(startPt, wallI, segFwd, mv, planes, cfgAllowRoof());
      return { pos: res.pos, normal: res.normal, wallIdx: res.wallIdx };
    }

    function solveLizardLegIK(leg, spineAnchor, effSize) {
      const ld = leg.def;
      const kSeg = spineAnchor.scaleK * effSize;
      const segFwd = vNorm(vCross(spineAnchor.normal, spineAnchor.right));
      const liftOffset = 0.010 * kSeg;
      const hipPos = spineAnchor.pos;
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

      let dispPos = leg.dispPos.slice();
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
        if (!leg.stepping) {
          leg.footPos = dispPos.slice();
        }
        toFoot = vSub(dispPos, shoulderPos);
        dist = maxReach;
      }

      const dirToFoot = [toFoot[0] / dist, toFoot[1] / dist, toFoot[2] / dist];
      const footRenderPos = vAddScaled(dispPos, leg.dispNormal, 0.003 * kSeg);
      leg.footRenderPos = footRenderPos;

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

    function updateLizardSpineFromTrail(lz, effSize, phase, undulAmp, scfg, isSkyOpt) {
      const isSky = typeof isSkyOpt === "boolean" ? isSkyOpt : isLizardSky();
      let targetS = lz.distAccum;
      let ti = lz.trail.length - 1;
      const fastK = !isSky
        ? 1.0
        : (scfg.compensation === "sans"
          ? 1.0
          : (scfg.compensation === "simple" ? (scfg.walkRadius / AVG_WALL_DISTANCE) : null));
      let mobileExactK = null;

      for (let i = 0; i < LIZARD_SPINE_COUNT; i++) {
        while (ti > 0 && lz.trail[ti - 1].s > targetS) {
          ti--;
        }
        const a = lz.trail[Math.max(0, ti - 1)];
        const b = lz.trail[ti];
        let pt = b;
        let ptWall = b ? (b.wallIdx | 0) : lz.wallIdx;
        if (a && b && Math.abs(b.s - a.s) > 1e-6) {
          const alpha = clamp((targetS - a.s) / (b.s - a.s), 0.0, 1.0);
          ptWall = alpha < 0.5 ? (a.wallIdx | 0) : (b.wallIdx | 0);
          const pos = [
            a.pos[0] + (b.pos[0] - a.pos[0]) * alpha,
            a.pos[1] + (b.pos[1] - a.pos[1]) * alpha,
            a.pos[2] + (b.pos[2] - a.pos[2]) * alpha
          ];
          const normal = vNorm([
            a.normal[0] + (b.normal[0] - a.normal[0]) * alpha,
            a.normal[1] + (b.normal[1] - a.normal[1]) * alpha,
            a.normal[2] + (b.normal[2] - a.normal[2]) * alpha
          ]);
          const right = vNorm(projectToPlane([
            a.right[0] + (b.right[0] - a.right[0]) * alpha,
            a.right[1] + (b.right[1] - a.right[1]) * alpha,
            a.right[2] + (b.right[2] - a.right[2]) * alpha
          ], normal));
          pt = { pos, normal, right, u: isSky ? vNorm(pos) : lz.u, wallIdx: ptWall };
        }
        let kSeg;
        if (fastK !== null) {
          kSeg = fastK;
        } else if (IS_MOBILE) {
          if (mobileExactK === null) mobileExactK = getLizardScaleKAt(pt.pos, pt.u || lz.u, scfg, isSky);
          kSeg = mobileExactK;
        } else {
          kSeg = getLizardScaleKAt(pt.pos, pt.u || lz.u, scfg, isSky);
        }
        const segScale = effSize * kSeg;
        const swayFactor = 0.010 + (i / LIZARD_SPINE_COUNT) * 0.028;
        const sway = Math.sin(phase - i * 0.58) * swayFactor * segScale * undulAmp;
        const n = pt.normal;
        const r = pt.right;
        const reliefClear = (!isSky && isReliefWalkActive())
          ? ((a && b && vDot(a.normal, b.normal) < 0.88 ? 0.011 : 0.004) * segScale)
          : 0.0;
        lz.spine[i].pos = [
          pt.pos[0] + r[0] * sway + n[0] * reliefClear,
          pt.pos[1] + r[1] * sway + n[1] * reliefClear,
          pt.pos[2] + r[2] * sway + n[2] * reliefClear
        ];
        lz.spine[i].normal = n;
        lz.spine[i].right = r;
        lz.spine[i].u = pt.u || lz.u;
        lz.spine[i].wallIdx = isSky ? 0 : ptWall;
        lz.spine[i].scaleK = kSeg;

        if (i < LIZARD_SPINE_COUNT - 1) {
          targetS -= LIZARD_SPINE_SEG_LENS[i] * segScale;
        }
      }
    }

    function rebuildLizardTrail(c, lz, scfg, keepCurrentPose = false) {
      const isSky = isLizardSky();
      const forceRelief = isOctopusForm(c);
      lz.supportMode = isSky ? "sky" : "scene";
      if (!keepCurrentPose) {
        const sp = xyToSurfacePoint(c.x, c.y, scfg, isSky, forceRelief);
        lz.pos = sp.pos.slice();
        lz.normal = sp.normal.slice();
        lz.u = sp.u.slice();
        lz.wallIdx = sp.wallIdx;

        const fr = xyToSphereFrame(c.x, c.y, scfg);
        const ca = Math.cos(c.angle);
        const sa = Math.sin(c.angle);
        const locFwd = [
          fr.east[0] * ca + fr.south[0] * sa,
          fr.east[1] * ca + fr.south[1] * sa,
          fr.east[2] * ca + fr.south[2] * sa
        ];
        const worldFwd = isSky ? locFwd : skyLocalToWorldDir(locFwd, scfg.yawDeg);
        const projFwd = projectToPlane(worldFwd, lz.normal);
        lz.forward = Math.hypot(projFwd[0], projFwd[1], projFwd[2]) > 1e-4 ? vNorm(projFwd) : buildAnyTangent(lz.normal);
        lz.right = vNorm(vCross(lz.forward, lz.normal));
      } else {
        lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
        lz.right = vNorm(vCross(lz.forward, lz.normal));
      }

      const kHead = getLizardScaleKAt(lz.pos, lz.u, scfg, isSky);
      const effSize = LIZARD_BASE_SCALE * lz.traits.sizeMult * getEffectiveSize(c);
      const effScale = effSize * kHead;

      lz.trail.length = 0;
      const totalSpineLen = LIZARD_SPINE_SEG_LENS.reduce((acc, v) => acc + v, 0) * effScale;
      const trailStep = Math.max(0.004, totalSpineLen / 60);
      if (!isSky && isReliefWalkActive(forceRelief)) {
        const backPts = [{
          pos: lz.pos.slice(),
          normal: lz.normal.slice(),
          right: lz.right.slice(),
          u: lz.u.slice(),
          wallIdx: lz.wallIdx,
          s: 0.0
        }];
        let curState = { pos: lz.pos.slice(), normal: lz.normal.slice(), wallIdx: lz.wallIdx, u: lz.u.slice() };
        let curFwd = lz.forward.slice();
        for (let t = 1; t <= 60; t++) {
          const res = stepLizardSurfaceMove(curState, curFwd, -trailStep, scfg, false, false, forceRelief);
          curState = { pos: res.pos, normal: res.normal, wallIdx: res.wallIdx, u: curState.u };
          curFwd = res.forward;
          const right = vNorm(vCross(res.forward, res.normal));
          backPts.push({
            pos: res.pos,
            normal: res.normal,
            right,
            u: res.u,
            wallIdx: res.wallIdx,
            s: -t * trailStep
          });
        }
        for (let t = backPts.length - 1; t >= 0; t--) {
          lz.trail.push(backPts[t]);
        }
      } else {
        for (let t = 60; t >= 0; t--) {
          const backOffset = t * trailStep;
          const res = stepLizardSurfaceMove(lz, lz.forward, -backOffset, scfg, isSky, false, forceRelief);
          const right = vNorm(vCross(res.forward, res.normal));
          lz.trail.push({
            pos: res.pos,
            normal: res.normal,
            right,
            u: res.u,
            wallIdx: res.wallIdx,
            s: -backOffset
          });
        }
      }
      lz.distAccum = 0.0;
      lz.linSpeed = 0.0;
      lz.spine[0].scaleK = kHead;
      updateLizardSpineFromTrail(lz, effSize, lz.phase, 0.0, scfg, isSky);
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const anchor = lz.spine[leg.def.spineIdx];
        const ideal = computeLizardIdealFoot(anchor, leg.def, effSize, scfg, 0.0, isSky);
        leg.footPos = ideal.pos.slice();
        leg.footNormal = ideal.normal.slice();
        leg.footWallIdx = ideal.wallIdx;
        leg.dispPos = ideal.pos.slice();
        leg.dispNormal = ideal.normal.slice();
        leg.lift = 0.0;
        leg.stepping = false;
        leg.stepT = 0.0;
        solveLizardLegIK(leg, anchor, effSize);
      }
      if (!keepCurrentPose) {
        const gp = xyToSurfacePoint(c.targetX, c.targetY, scfg, isSky, forceRelief);
        lz.clickGoalPos = gp.pos.slice();
        lz.clickGoalU = gp.u.slice();
        lz.clickGoalNormal = gp.normal ? gp.normal.slice() : [0, 1, 0];
        lz.clickGoalWallIdx = Number.isFinite(gp.wallIdx) ? (gp.wallIdx | 0) : 0;
        lz.lastTargetX = c.targetX;
        lz.lastTargetY = c.targetY;
        lz.hasGoal = wrapDist(c.x, c.y, c.targetX, c.targetY) > 10.0;
        lz.goalBestDist = Infinity;
        lz.goalStallTime = 0.0;
        lz.goalElapsed = 0.0;
      }
      lz.lastSyncedX = c.x;
      lz.lastSyncedY = c.y;
      lz.evadeCooldown = 0.0;
    }

    function ensureLizardState(c, forceRebuild = false) {
      const scfg = getSkyConfig();
      const targetMode = isLizardSky() ? "sky" : "scene";
      if (!forceRebuild && c.lizard && c.lizard.supportMode === targetMode && (c.lizard.traitsSeed !== c.seed || c.lizard.isEu !== Boolean(c.isLocalEuBot))) {
        c.lizard.traitsSeed = c.seed;
        c.lizard.isEu = Boolean(c.isLocalEuBot);
        c.lizard.traits = buildLizardTraits(c.seed, Boolean(c.isLocalEuBot));
        c.lizard.isMono = Boolean(c.monochrome);
        rebuildLizardTrail(c, c.lizard, scfg, true);
        return c.lizard;
      }
      if (!c.lizard || forceRebuild || c.lizard.supportMode !== targetMode) {
        const traits = buildLizardTraits(c.seed, Boolean(c.isLocalEuBot));
        const spine = new Array(LIZARD_SPINE_COUNT);
        for (let i = 0; i < LIZARD_SPINE_COUNT; i++) {
          spine[i] = { u: [0, 0, -1], pos: [0, 0, 0], normal: [0, 0, 1], right: [1, 0, 0], wallIdx: 0, scaleK: 1.0 };
        }
        const legs = LIZARD_LEGS_DEF.map((ld) => ({
          def: ld,
          footPos: [0, 0, 0],
          footNormal: [0, 0, 1],
          footWallIdx: 0,
          startPos: [0, 0, 0],
          startNormal: [0, 0, 1],
          targetPos: [0, 0, 0],
          targetNormal: [0, 0, 1],
          targetWallIdx: 0,
          dispPos: [0, 0, 0],
          dispNormal: [0, 0, 1],
          lift: 0.0,
          stepping: false,
          stepT: 0.0,
          shoulderPos: [0, 0, 0],
          kneePos: [0, 0, 0],
          footRenderPos: [0, 0, 0]
        }));
        c.lizard = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          isMono: Boolean(c.monochrome),
          supportMode: targetMode,
          traits,
          phase: c.swimPhase || 0.0,
          moveBlend: 0.0,
          distAccum: 0.0,
          linSpeed: 0.0,
          pos: [0, 0, 0],
          normal: [0, 0, 1],
          forward: [1, 0, 0],
          right: [0, -1, 0],
          u: [0, 0, -1],
          wallIdx: 0,
          clickGoalPos: [0, 0, 0],
          clickGoalU: [0, 0, -1],
          clickGoalNormal: [0, 1, 0],
          clickGoalWallIdx: 0,
          hasGoal: false,
          goalBestDist: Infinity,
          goalStallTime: 0.0,
          goalElapsed: 0.0,
          evadeCooldown: 0.0,
          lastTargetX: c.targetX,
          lastTargetY: c.targetY,
          trail: [],
          spine,
          legs
        };
        rebuildLizardTrail(c, c.lizard, scfg);
      }
      c.lizard.isMono = Boolean(c.monochrome);
      return c.lizard;
    }

    // =========================================================================
    // MODE HYBRIDE : PTÉROMOUCHE 3D + MORPHING POLYGONAL + SPRITES CLIQUABLES
    // =========================================================================
    const PTERO_NAMES = [
      "Ptéro", "Mouchex", "Vespera", "Zéphyr", "Rhampho", "Nébula",
      "Buzza", "Aéro", "Skydra", "Sylphe", "Moustik", "Dracofly"
    ];
    const PTERO_FB_PREFIX = "🦅";
    const TACHE_NAMES = [
      "Amiba", "Blobix", "Vacuola", "Plasmo", "Nébulia", "Myxo",
      "Sporella", "Lympha", "Gelatina", "Osmosa", "Fluida", "Protoz"
    ];
    const TACHE_FB_PREFIX = "🫧";
    const OCTOPUS_NAMES = [
      "Pioulpe", "Krakix", "Ventousa", "Tentak", "Poulpino", "Siphox",
      "Céphalo", "Mimétix", "Abyssa", "Suçor", "Octopode", "Nautix"
    ];
    const OCTOPUS_FB_PREFIX = "🐙";
    const PAPER_NAMES = [
      "Matissex", "Origamix", "Folio", "Découpia", "Cansona", "Pliage",
      "Papyrus", "Tangram", "Brutix", "Feuillet", "Facetta", "Cartonx"
    ];
    const PAPER_FB_PREFIX = "✂️";
    const TADPOLE_NAMES = [
      "Tétardix", "Gribouill", "Hexapat", "Doodlix", "Frétillo", "Pattouille",
      "Zigouig", "Bulleto", "Larvex", "Croquix", "Moustiq", "Clopino"
    ];
    const TADPOLE_FB_PREFIX = "🪲";
    const TACHE_TOPDOWN_DISTS = [0.40, 0.62, 0.94];
    const TACHE_TOPDOWN_FOVS = [58.0, 70.0, 86.0];
    const TACHE_CENTER_FOVS = [26.0, 46.0, 78.0];
    const TADPOLE_TOPDOWN_DISTS = [0.58, 0.98, 1.38];
    const TADPOLE_TOPDOWN_FOVS = [68.0, 92.0, 108.0];
    const TADPOLE_CENTER_FOVS = [44.0, 100.0, 118.0];
    const FM_SPRITE_SLOT_PREFIX = "h2_fm_sprite_";

    function getTacheCamScaleK() {
      return clamp(Math.sqrt(clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5)), 0.65, 1.55);
    }

    function getPaperCamScaleK() {
      return clamp(Math.sqrt(clamp(Number(params.paperScale) || 1.0, 0.35, 2.5)), 0.65, 1.55);
    }

    function getTadpoleCamScaleK() {
      return clamp(Math.sqrt(clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5)), 0.65, 1.55);
    }

    function isHybridPteroActive() {
      return Boolean(params.hybridPtero && params.skinMode === "lizard" && !isLizardSky());
    }

    function isHybridTacheActive() {
      return Boolean(params.hybridTache && params.skinMode === "lizard" && !isLizardSky());
    }

    function isHybridOctopusActive() {
      return Boolean(params.hybridOctopus && params.skinMode === "lizard" && !isLizardSky());
    }

    function isHybridPaperActive() {
      return Boolean(params.hybridPaper && params.skinMode === "lizard" && !isLizardSky());
    }

    function isHybridTadpoleActive() {
      return Boolean(params.hybridTadpole && params.skinMode === "lizard" && !isLizardSky());
    }

    function isAnyHybridActive() {
      return Boolean(isHybridPteroActive() || isHybridTacheActive() || isHybridOctopusActive() || isHybridPaperActive() || isHybridTadpoleActive());
    }

    function isPteroForm(c) {
      return Boolean(isHybridPteroActive() && c && c.form === "ptero");
    }

    function isTacheForm(c) {
      return Boolean(isHybridTacheActive() && c && c.form === "tache");
    }

    function isOctopusForm(c) {
      return Boolean(isHybridOctopusActive() && c && c.form === "octopus");
    }

    function isPaperForm(c) {
      return Boolean(isHybridPaperActive() && c && c.form === "paper");
    }

    function isTadpoleForm(c) {
      return Boolean(isHybridTadpoleActive() && c && c.form === "tadpole");
    }

    function isTachePaperMode(c) {
      return Boolean(c === localPlayer && isTacheForm(c) && params.tacheShapeMode && params.tacheShapeMode !== "amibe");
    }

    function isPteroFirebaseEmoji(emoji) {
      return typeof emoji === "string" && emoji.indexOf(PTERO_FB_PREFIX) === 0;
    }

    function isTacheFirebaseEmoji(emoji) {
      return typeof emoji === "string" && emoji.indexOf(TACHE_FB_PREFIX) === 0;
    }

    function isOctopusFirebaseEmoji(emoji) {
      return typeof emoji === "string" && emoji.indexOf(OCTOPUS_FB_PREFIX) === 0;
    }

    function isPaperFirebaseEmoji(emoji) {
      return typeof emoji === "string" && emoji.indexOf(PAPER_FB_PREFIX) === 0;
    }

    function isTadpoleFirebaseEmoji(emoji) {
      return typeof emoji === "string" && emoji.indexOf(TADPOLE_FB_PREFIX) === 0;
    }

    function normalizeEntityForm(form) {
      if (form === "ptero" && isHybridPteroActive()) return "ptero";
      if (form === "tache" && isHybridTacheActive()) return "tache";
      if (form === "octopus" && isHybridOctopusActive()) return "octopus";
      if (form === "paper" && isHybridPaperActive()) return "paper";
      if (form === "tadpole" && isHybridTadpoleActive()) return "tadpole";
      return "lizard";
    }

    function nextCycledHybridForm(curForm) {
      const f = normalizeEntityForm(curForm);
      const forms = getActiveHybridForms();
      if (forms.length <= 1) return "lizard";
      const hasO = isHybridOctopusActive();
      const hasP = isHybridPteroActive();
      const hasT = isHybridTacheActive();
      const hasPa = isHybridPaperActive();
      const hasTp = isHybridTadpoleActive();
      if (!hasO && !hasPa && !hasTp) {
        if (hasP && hasT) {
          if (f === "lizard") return "ptero";
          if (f === "ptero") return "tache";
          return "lizard";
        }
        if (hasP) return f === "ptero" ? "lizard" : "ptero";
        if (hasT) return f === "tache" ? "lizard" : "tache";
        return "lizard";
      }
      const idx = forms.indexOf(f);
      return forms[(idx + 1) % forms.length] || "lizard";
    }

    function createDiceUrnState() {
      return { bag: [], sig: "", init: false };
    }
    const localPlayerDiceUrn = createDiceUrnState();

    function getDiceUrnForEntity(entityOpt) {
      if (entityOpt && entityOpt !== localPlayer) {
        if (!entityOpt._diceUrn || typeof entityOpt._diceUrn !== "object") {
          entityOpt._diceUrn = createDiceUrnState();
        }
        return entityOpt._diceUrn;
      }
      return localPlayerDiceUrn;
    }

    function shuffleArrayInPlace(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    }

    function resetHybridDiceUrn(entityOpt) {
      const urn = getDiceUrnForEntity(entityOpt);
      urn.bag = [];
      urn.sig = "";
      urn.init = false;
    }

    function consumeFormFromHybridDiceUrn(form, entityOpt) {
      const urn = getDiceUrnForEntity(entityOpt);
      if (!urn.bag.length) return;
      const idx = urn.bag.indexOf(form);
      if (idx >= 0) urn.bag.splice(idx, 1);
    }

    function pickNextHybridForm(curForm, entityOpt) {
      const f = normalizeEntityForm(curForm);
      if (params.randomDiceForm) {
        const allForms = getActiveHybridForms();
        if (allForms.length > 1) {
          const urn = getDiceUrnForEntity(entityOpt);
          const sig = allForms.join("|");
          if (sig !== urn.sig) {
            urn.bag = [];
            urn.sig = sig;
            urn.init = false;
          }
          // Retirer toute forme devenue inactive
          for (let i = urn.bag.length - 1; i >= 0; i--) {
            if (allForms.indexOf(urn.bag[i]) < 0) urn.bag.splice(i, 1);
          }
          // Si l'urne est vide (ou ne contient que la forme courante), la remplir et éviter tout doublon consécutif au bord
          const hasOtherInUrn = urn.bag.some((cand) => cand !== f);
          if (!hasOtherInUrn) {
            if (!urn.init) {
              urn.init = true;
              urn.bag = shuffleArrayInPlace(allForms.filter((cand) => cand !== f));
            } else {
              urn.bag = shuffleArrayInPlace(allForms.slice());
              const topIdx = urn.bag.length - 1;
              if (topIdx > 0 && urn.bag[topIdx] === f) {
                const swapIdx = Math.floor(Math.random() * topIdx);
                const tmp = urn.bag[topIdx];
                urn.bag[topIdx] = urn.bag[swapIdx];
                urn.bag[swapIdx] = tmp;
              }
            }
          } else if (urn.bag[urn.bag.length - 1] === f) {
            const topIdx = urn.bag.length - 1;
            const others = [];
            for (let i = 0; i < topIdx; i++) {
              if (urn.bag[i] !== f) others.push(i);
            }
            const swapIdx = others[Math.floor(Math.random() * others.length)];
            const tmp = urn.bag[topIdx];
            urn.bag[topIdx] = urn.bag[swapIdx];
            urn.bag[swapIdx] = tmp;
          }
          if (urn.bag.length > 0) {
            return urn.bag.pop();
          }
        }
      }
      return nextCycledHybridForm(f);
    }

    function pteroForwardFromAngles(yawDeg, pitchDeg) {
      const yr = (yawDeg * Math.PI) / 180.0;
      const pr = (pitchDeg * Math.PI) / 180.0;
      const cp = Math.cos(pr);
      return [-Math.sin(yr) * cp, Math.sin(pr), -Math.cos(yr) * cp];
    }

    function anglesFromForward(dir) {
      const d = vNorm(dir || [0, 0, -1]);
      const yawDeg = (Math.atan2(-d[0], -d[2]) * 180.0) / Math.PI;
      const pitchDeg = (Math.asin(clamp(d[1], -0.94, 0.94)) * 180.0) / Math.PI;
      return { yawDeg, pitchDeg };
    }

    let mouchePteroApi = null;
    function getMouchePteroApi() {
      if (mouchePteroApi) return mouchePteroApi;
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.get === "function") {
        const entry = window.H2Registry.get("mouchePterodactyle");
        if (entry && entry.api) return entry.api;
      }
      return null;
    }

    function isDelegatedToMouchePtero() {
      const mp = getMouchePteroApi();
      return Boolean(
        isPteroForm(localPlayer) &&
        !(localPlayer.morph && localPlayer.morph.active) &&
        mp && typeof mp.isEnabled === "function" && mp.isEnabled()
      );
    }

    function rgb01ToHex(rgb) {
      const c0 = clamp(Math.round(((rgb && rgb[0]) || 0) * 255), 0, 255).toString(16).padStart(2, "0");
      const c1 = clamp(Math.round(((rgb && rgb[1]) || 0) * 255), 0, 255).toString(16).padStart(2, "0");
      const c2 = clamp(Math.round(((rgb && rgb[2]) || 0) * 255), 0, 255).toString(16).padStart(2, "0");
      return "#" + c0 + c1 + c2;
    }

    function activateMouchePteroForLocal() {
      const mp = getMouchePteroApi();
      if (!mp || !params.enabled || !isHybridPteroActive()) return false;
      const pt = ensurePteroState(localPlayer, false);
      const tr = pt.traits;
      // Capturer la pose caméra exacte AVANT clearDronePoseOverride() qui réinitialise droneEyePos / droneTpsLook
      const savedCamEye = droneEyePos ? droneEyePos.slice(0, 3) : null;
      const savedCamDir = (droneEyePos && droneTpsLook) ? vNorm(vSub(droneTpsLook, droneEyePos)) : null;
      clearDronePoseOverride();
      clearFmSpritesFromRenderer();
      if (domAlienCam) domAlienCam.style.display = "none";
      const nativeBubble = typeof document.getElementById === "function" ? document.getElementById("alien-action-bubble") : null;
      if (nativeBubble && nativeBubble.classList) nativeBubble.classList.remove("h2-fm-alien-compact-bubble");
      if (typeof mp.setParam === "function") {
        mp.setParam("autoArchiDetails", false);
        mp.setParam("flightMode", "fps_stick_alt");
        mp.setParam("viewMode", "tps");
        mp.setParam("speedTier", "normal");
        mp.setParam("showSprites", Boolean(params.showSprites && !portalChoirMode && !portalSuspended));
        mp.setParam("miniGameId", params.miniGameId || "accordCarillon");
        syncSpriteMiniGamesToMouchePtero(mp);
        if (tr) {
          const targetSc = (Number.isFinite(pt.syncedScale) && pt.syncedScale > 0)
            ? pt.syncedScale
            : clamp(0.55 * (tr.sizeMult || 1.0), 0.38, 1.15);
          mp.setParam("bodyColor", rgb01ToHex(tr.bodyRgb));
          mp.setParam("wingColor", rgb01ToHex(tr.wingRgb));
          mp.setParam("eyeColor", rgb01ToHex(tr.eyeRgb));
          mp.setParam("creatureScale", targetSc);
        }
      }
      if (typeof mp.setEnabled === "function") mp.setEnabled(true);
      if (typeof mp.setDronePose === "function") {
        mp.setDronePose({
          pos: pt.pos,
          yawDeg: pt.yawDeg,
          pitchDeg: pt.pitchDeg,
          rollDeg: pt.rollDeg || 0,
          wingPhase: pt.wingPhase,
          buzzPhase: pt.buzzPhase,
          camEye: savedCamEye,
          camDir: savedCamDir
        });
      }
      if (typeof window !== "undefined" && window.H2Studio && window.H2Studio.settings && typeof window.H2Studio.settings.syncUi === "function") {
        window.H2Studio.settings.syncUi();
      }
      return true;
    }

    function deactivateMouchePteroForLocal(syncPoseBack) {
      const mp = getMouchePteroApi();
      if (mp && typeof mp.isEnabled === "function" && mp.isEnabled()) {
        if (syncPoseBack && typeof mp.getDroneState === "function") {
          const ds = mp.getDroneState();
          if (ds && Array.isArray(ds.pos)) {
            const pt = ensurePteroState(localPlayer, false);
            pt.pos = ds.pos.slice(0, 3);
            pt.vel = Array.isArray(ds.vel) ? ds.vel.slice(0, 3) : [0, 0, 0];
            pt.yawDeg = Number(ds.yawDeg) || 0;
            pt.targetYawDeg = pt.yawDeg;
            pt.pitchDeg = Number(ds.pitchDeg) || 0;
            pt.targetPitchDeg = pt.pitchDeg;
            pt.rollDeg = Number(ds.rollDeg) || 0;
            if (Number.isFinite(Number(ds.wingPhase))) pt.wingPhase = Number(ds.wingPhase);
            if (Number.isFinite(Number(ds.buzzPhase))) pt.buzzPhase = Number(ds.buzzPhase);
            if (Number.isFinite(Number(ds.creatureScale))) pt.syncedScale = Number(ds.creatureScale);
            if (ds.bodyColor && pt.traits) pt.traits.bodyRgb = hexToRgb01(ds.bodyColor);
            if (ds.wingColor && pt.traits) pt.traits.wingRgb = hexToRgb01(ds.wingColor);
            if (ds.eyeColor && pt.traits) pt.traits.eyeRgb = hexToRgb01(ds.eyeColor);
          }
        }
        if (typeof mp.setEnabled === "function") mp.setEnabled(false);
      }
      if (domAlienCam) domAlienCam.style.display = "";
      syncAlienCamUi();
    }

    function encodePteroToFirebaseFields(pt) {
      const p = (pt && pt.pos) ? pt.pos : [0, 0.65, 0];
      const yaw = pt ? ((((pt.yawDeg || 0) % 360) + 360) % 360) : 0;
      return {
        x: Math.round(clamp(((p[0] + 1.6) / 3.2) * 3600.0, 0, 3600) * 10) / 10,
        y: Math.round(clamp(((p[2] + 1.6) / 3.2) * 1800.0, 0, 1800) * 10) / 10,
        targetX: Math.round(clamp((p[1] / 1.8) * 3600.0, 0, 3600) * 10) / 10,
        targetY: Math.round(clamp((yaw / 360.0) * 1800.0, 0, 1800) * 10) / 10
      };
    }

    function decodePteroFromFirebaseFields(d) {
      const px = (clamp(Number(d.x) || 1800, 0, 3600) / 3600.0) * 3.2 - 1.6;
      const pz = (clamp(Number(d.y) || 900, 0, 1800) / 1800.0) * 3.2 - 1.6;
      const py = (clamp(Number(d.targetX) || 1200, 0, 3600) / 3600.0) * 1.8;
      const yawDeg = (clamp(Number(d.targetY) || 0, 0, 1800) / 1800.0) * 360.0;
      return { pos: clampPointInsideRoom([px, py, pz], 0.14), yawDeg };
    }

    function buildPteroTraits(seed, isEu) {
      const rng = mulberry32((seed >>> 0) ^ 0x51a7c3);
      const baseHue = isEu ? 216 : (rng() * 360.0);
      const wingHue = isEu ? 48 : ((baseHue + 135 + rng() * 90) % 360.0);
      const eyeHue = isEu ? 52 : ((baseHue + 205 + rng() * 60) % 360.0);
      const bodyRgb = isEu ? [0.14, 0.42, 0.92] : hslToRgb01(baseHue, 78 + rng() * 18, 52 + rng() * 12);
      const wingRgb = isEu ? [0.96, 0.78, 0.16] : hslToRgb01(wingHue, 74 + rng() * 20, 44 + rng() * 16);
      const eyeRgb = isEu ? [0.98, 0.94, 0.38] : hslToRgb01(eyeHue, 92, 62 + rng() * 12);
      const crestRgb = hslToRgb01((wingHue + 24) % 360, 86, 58);
      return {
        hue: baseHue,
        bodyRgb,
        wingRgb,
        eyeRgb,
        crestRgb,
        wingspan: 0.84 + rng() * 0.44,
        crestScale: 0.72 + rng() * 0.72,
        beakLen: 0.86 + rng() * 0.40,
        tailLen: 0.80 + rng() * 0.50,
        eyeScale: 0.85 + rng() * 0.36,
        sizeMult: isEu ? 1.12 : (0.88 + rng() * 0.30),
        wingSpeed: 0.86 + rng() * 0.34
      };
    }

    function pickRandomRoomFlightPoint(margin) {
      const m = margin || 0.26;
      const wHalf = Math.max(0.45, ((walls && walls.width) ? walls.width * 0.001 : 2.4) * 0.5 - m);
      const dHalf = Math.max(0.45, ((walls && walls.depth) ? walls.depth * 0.001 : 2.62) * 0.5 - m);
      const raw = [
        (Math.random() * 2 - 1) * wHalf * 0.88,
        0.26 + Math.random() * 0.74,
        (Math.random() * 2 - 1) * dHalf * 0.88
      ];
      return clampPointInsideRoom(raw, m);
    }

    function ensurePteroState(c, forceRebuild) {
      if (!c.ptero || forceRebuild || c.ptero.traitsSeed !== c.seed || c.ptero.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildPteroTraits(c.seed, Boolean(c.isLocalEuBot));
        const prev = c.ptero;
        let initPos = prev && prev.pos ? prev.pos.slice() : null;
        let initYaw = prev && Number.isFinite(prev.yawDeg) ? prev.yawDeg : (Math.random() * 360 - 180);
        let initPitch = prev && Number.isFinite(prev.pitchDeg) ? prev.pitchDeg : 0;
        if (!initPos) {
          if (c.lizard && c.lizard.pos) {
            const n = c.lizard.normal || [0, 0, 1];
            initPos = clampPointInsideRoom(vAddScaled(c.lizard.pos, n, 0.16), 0.16);
            const angs = anglesFromForward(n);
            initYaw = angs.yawDeg;
            initPitch = clamp(angs.pitchDeg * 0.5, -24, 24);
          } else {
            initPos = pickRandomRoomFlightPoint(0.24);
          }
        }
        c.ptero = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          traits,
          pos: initPos,
          vel: prev && prev.vel ? prev.vel.slice() : [0, 0, 0],
          yawDeg: initYaw,
          pitchDeg: initPitch,
          rollDeg: prev ? (prev.rollDeg || 0) : 0,
          targetYawDeg: prev && Number.isFinite(prev.targetYawDeg) ? prev.targetYawDeg : initYaw,
          targetPitchDeg: prev && Number.isFinite(prev.targetPitchDeg) ? prev.targetPitchDeg : initPitch,
          wingPhase: prev ? (prev.wingPhase || 0) : (Math.random() * Math.PI * 2),
          buzzPhase: prev ? (prev.buzzPhase || 0) : (Math.random() * Math.PI * 2),
          barrelRollTimer: prev ? (prev.barrelRollTimer || 0) : 0,
          boostTimer: prev ? (prev.boostTimer || 0) : 0,
          goalPos: prev && prev.goalPos ? prev.goalPos.slice() : pickRandomRoomFlightPoint(0.28),
          nextGoalAt: prev ? (prev.nextGoalAt || 0) : 0,
          remotePos: prev ? prev.remotePos : null,
          remoteYawDeg: prev ? prev.remoteYawDeg : null
        };
      }
      return c.ptero;
    }

    function captureEmitterTriangles(em, scratchOpt) {
      const vCount = em.getCount();
      const triCount = Math.floor(vCount / 3);
      const pos = em.pos;
      const col = em.col;
      // Filtrer les ombres semi-transparentes (alpha < 0.45) pour ne capturer que les vrais polygones colorés
      if (scratchOpt) {
        const need = triCount * 13;
        if (!scratchOpt.data || scratchOpt.data.length < need) {
          scratchOpt.data = new Float32Array(Math.max(13, Math.ceil(need * 1.25)));
        }
        const out = scratchOpt.data;
        let outN = 0;
        for (let t = 0; t < triCount; t++) {
          const vi = t * 3;
          const c0 = vi * 4;
          if (col[c0 + 3] < 0.45) continue;
          const p0 = vi * 3;
          const o = outN * 13;
          out[o] = pos[p0]; out[o + 1] = pos[p0 + 1]; out[o + 2] = pos[p0 + 2];
          out[o + 3] = pos[p0 + 3]; out[o + 4] = pos[p0 + 4]; out[o + 5] = pos[p0 + 5];
          out[o + 6] = pos[p0 + 6]; out[o + 7] = pos[p0 + 7]; out[o + 8] = pos[p0 + 8];
          out[o + 9] = col[c0]; out[o + 10] = col[c0 + 1]; out[o + 11] = col[c0 + 2]; out[o + 12] = col[c0 + 3];
          outN++;
        }
        if (outN === 0 && triCount > 0) {
          for (let t = 0; t < triCount; t++) {
            const vi = t * 3;
            const c0 = vi * 4;
            const p0 = vi * 3;
            const o = t * 13;
            out[o] = pos[p0]; out[o + 1] = pos[p0 + 1]; out[o + 2] = pos[p0 + 2];
            out[o + 3] = pos[p0 + 3]; out[o + 4] = pos[p0 + 4]; out[o + 5] = pos[p0 + 5];
            out[o + 6] = pos[p0 + 6]; out[o + 7] = pos[p0 + 7]; out[o + 8] = pos[p0 + 8];
            out[o + 9] = col[c0]; out[o + 10] = col[c0 + 1]; out[o + 11] = col[c0 + 2]; out[o + 12] = col[c0 + 3];
          }
          outN = triCount;
        }
        scratchOpt.count = outN;
        scratchOpt.biases = null;
        return scratchOpt;
      }
      const kept = [];
      for (let t = 0; t < triCount; t++) {
        const c0 = (t * 3) * 4;
        if (col[c0 + 3] >= 0.45) kept.push(t);
      }
      const outN = kept.length > 0 ? kept.length : triCount;
      const data = new Float32Array(outN * 13);
      for (let k = 0; k < outN; k++) {
        const t = kept.length > 0 ? kept[k] : k;
        const vi = t * 3;
        const p0 = vi * 3;
        const p1 = (vi + 1) * 3;
        const p2 = (vi + 2) * 3;
        const c0 = vi * 4;
        const o = k * 13;
        data[o] = pos[p0]; data[o + 1] = pos[p0 + 1]; data[o + 2] = pos[p0 + 2];
        data[o + 3] = pos[p1]; data[o + 4] = pos[p1 + 1]; data[o + 5] = pos[p1 + 2];
        data[o + 6] = pos[p2]; data[o + 7] = pos[p2 + 1]; data[o + 8] = pos[p2 + 2];
        data[o + 9] = col[c0]; data[o + 10] = col[c0 + 1]; data[o + 11] = col[c0 + 2]; data[o + 12] = col[c0 + 3];
      }
      return { count: outN, data };
    }

    function drawPteroCreature3D(c, popScale, alphaMul) {
      if (c === localPlayer && isDelegatedToMouchePtero()) {
        return;
      }
      if (c === localPlayer && params.pteroViewMode === "fpv" && !(c.morph && c.morph.active)) {
        return;
      }
      const pt = ensurePteroState(c, false);
      const tr = pt.traits;
      const mono = Boolean(c.monochrome);
      const bodyCol = mono ? [0.88, 0.90, 0.93] : tr.bodyRgb;
      const wingCol = mono ? [0.58, 0.62, 0.68] : tr.wingRgb;
      const crestCol = mono ? [0.96, 0.96, 0.98] : tr.crestRgb;
      const eyeCol = mono ? [1.0, 1.0, 1.0] : tr.eyeRgb;
      const matchMp = Boolean(c === localPlayer && getMouchePteroApi());
      const sc = (Number.isFinite(pt.syncedScale) && pt.syncedScale > 0)
        ? (0.13 * pt.syncedScale * popScale)
        : (0.13 * clamp(0.55 * (tr.sizeMult || 1.0), 0.38, 1.15) * params.size * popScale * getCrowdScaleForEntity(c));

      const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.72);
      let right0 = vCross(fwd, [0, 1, 0]);
      if (Math.hypot(right0[0], right0[1], right0[2]) < 1e-4) right0 = [1, 0, 0];
      else right0 = vNorm(right0);
      const up0 = vNorm(vCross(right0, fwd));
      const barrelDeg = pt.barrelRollTimer > 0 ? (1.0 - pt.barrelRollTimer / 0.95) * 360.0 : 0.0;
      const totalRollRad = ((pt.rollDeg + barrelDeg) * Math.PI) / 180.0;
      const cr = Math.cos(totalRollRad);
      const sr = Math.sin(totalRollRad);
      const right = [
        right0[0] * cr + up0[0] * sr,
        right0[1] * cr + up0[1] * sr,
        right0[2] * cr + up0[2] * sr
      ];
      const up = [
        -right0[0] * sr + up0[0] * cr,
        -right0[1] * sr + up0[1] * cr,
        -right0[2] * sr + up0[2] * cr
      ];

      const P = (f, r, u) => [
        pt.pos[0] + (fwd[0] * f + right[0] * r + up[0] * u) * sc,
        pt.pos[1] + (fwd[1] * f + right[1] * r + up[1] * u) * sc,
        pt.pos[2] + (fwd[2] * f + right[2] * r + up[2] * u) * sc
      ];
      const triS = (a, b, d, rgb, shade, alpha) => {
        emitter.emitStyledTri(
          a, b, d, up,
          clamp(rgb[0] * shade, 0, 1),
          clamp(rgb[1] * shade, 0, 1),
          clamp(rgb[2] * shade, 0, 1),
          alpha * alphaMul
        );
      };

      // 1. Torse fuselé
      const bk = matchMp ? 1.0 : tr.beakLen;
      const nose = matchMp ? P(1.45, 0.0, 0.04) : P(1.25 * bk + 0.2, 0.0, 0.04);
      const neck = P(0.62, 0.0, 0.14);
      const backTop = P(-0.15, 0.0, 0.24);
      const belly = P(0.10, 0.0, -0.18);
      const hip = P(-0.78, 0.0, 0.02);
      const sideL = P(0.12, -0.26, 0.04);
      const sideR = P(0.12, 0.26, 0.04);
      triS(neck, sideL, backTop, bodyCol, 1.06, 1.0);
      triS(neck, backTop, sideR, bodyCol, 0.96, 1.0);
      triS(backTop, sideL, hip, bodyCol, 0.90, 1.0);
      triS(backTop, hip, sideR, bodyCol, 0.84, 1.0);
      triS(neck, belly, sideL, bodyCol, 0.74, 1.0);
      triS(neck, sideR, belly, bodyCol, 0.74, 1.0);
      triS(belly, hip, sideL, bodyCol, 0.68, 1.0);
      triS(belly, sideR, hip, bodyCol, 0.68, 1.0);

      // 2. Tête + bec + crête occipitale variable
      const headTop = P(0.86, 0.0, 0.28);
      const headL = P(0.82, -0.16, 0.10);
      const headR = P(0.82, 0.16, 0.10);
      const jaw = matchMp ? P(1.18, 0.0, -0.05) : P(1.06 * bk + 0.12, 0.0, -0.05);
      const crestTip = matchMp ? P(0.16, 0.0, 0.62) : P(0.18 - 0.12 * tr.crestScale, 0.0, 0.34 + 0.30 * tr.crestScale);
      const crestMidL = P(0.55, -0.05, 0.36);
      const crestMidR = P(0.55, 0.05, 0.36);
      const crestDrawCol = matchMp ? wingCol : crestCol;
      triS(nose, headL, headTop, bodyCol, 1.12, 1.0);
      triS(nose, headTop, headR, bodyCol, 1.02, 1.0);
      triS(nose, jaw, headL, bodyCol, 0.80, 1.0);
      triS(nose, headR, jaw, bodyCol, 0.80, 1.0);
      triS(headTop, crestMidL, crestTip, crestDrawCol, 1.18, 1.0);
      triS(headTop, crestTip, crestMidR, crestDrawCol, 1.08, 1.0);
      triS(neck, crestTip, crestMidL, crestDrawCol, 0.92, 1.0);
      triS(neck, crestMidR, crestTip, crestDrawCol, 0.92, 1.0);

      // 3. Yeux globuleux + antennes vibrantes
      const eSc = matchMp ? 1.0 : tr.eyeScale;
      for (let s = -1; s <= 1; s += 2) {
        const ec = P(0.92, s * 0.19, 0.17);
        emitter.emitDisk(ec, right, fwd, up, 0.14 * eSc * sc, 0.12 * eSc * sc, 6, eyeCol[0], eyeCol[1], eyeCol[2], 0.98 * alphaMul);
        const hi = P(0.96, s * 0.23, 0.21);
        emitter.emitDisk(hi, right, fwd, up, 0.052 * eSc * sc, 0.052 * eSc * sc, 5, 1.0, 0.95, 1.0, 0.95 * alphaMul);
        const antBase = P(1.04, s * 0.09, 0.22);
        const vib = Math.sin(pt.buzzPhase * 1.4 + s) * 0.05;
        const antTip = P(1.26, s * (0.18 + vib), 0.36);
        const antSide = P(1.12, s * 0.13, 0.26);
        triS(antBase, antTip, antSide, eyeCol, 1.1, 0.95);
      }

      // 4. Grandes ailes delta articulées (envergure variable)
      const ws = matchMp ? 1.0 : tr.wingspan;
      const flap = Math.sin(pt.wingPhase);
      const wristLift = flap * 0.46;
      const tipLift = flap * 0.88 - 0.12 * Math.cos(pt.wingPhase);
      for (let s = -1; s <= 1; s += 2) {
        const shFront = P(0.36, s * 0.22, 0.12);
        const shBack = P(-0.32, s * 0.18, 0.06);
        const wrist = P(0.32, s * 0.96 * ws, 0.18 + wristLift);
        const wingTip = P(-0.26, s * 1.88 * ws, 0.12 + tipLift);
        const trailMid = P(-0.46, s * 0.92 * ws, 0.04 + wristLift * 0.65);
        if (s > 0) {
          triS(shFront, wrist, trailMid, wingCol, 1.08, 0.96);
          triS(shFront, trailMid, shBack, wingCol, 0.94, 0.96);
          triS(wrist, wingTip, trailMid, wingCol, 1.16, 0.94);
        } else {
          triS(shFront, trailMid, wrist, wingCol, 1.08, 0.96);
          triS(shFront, shBack, trailMid, wingCol, 0.94, 0.96);
          triS(wrist, trailMid, wingTip, wingCol, 1.16, 0.94);
        }
      }

      // 5. Ailerons diaphanes rapides de mouche
      const buzz = Math.sin(pt.buzzPhase) * 0.34;
      for (let s = -1; s <= 1; s += 2) {
        const bRoot = P(-0.18, s * 0.16, 0.18);
        const bOut = P(-0.56, s * 0.72, 0.36 + buzz * s);
        const bIn = P(-0.68, s * 0.36, 0.28 - buzz * s * 0.5);
        triS(bRoot, bOut, bIn, [0.76, 0.96, 1.0], 1.12, 0.54);
      }

      // 6. Queue + gouvernail losange
      const tl = matchMp ? 1.0 : tr.tailLen;
      const tailMid = P(-0.78 - 0.38 * tl, 0.0, 0.04);
      const tailTip = P(-0.78 - 0.80 * tl, Math.sin(pt.wingPhase * 0.5) * 0.08, 0.05);
      const vaneL = P(-0.78 - 0.58 * tl, -0.17, 0.06);
      const vaneR = P(-0.78 - 0.58 * tl, 0.17, 0.06);
      triS(hip, P(-0.82, -0.06, 0.04), tailMid, bodyCol, 0.88, 1.0);
      triS(hip, tailMid, P(-0.82, 0.06, 0.04), bodyCol, 0.88, 1.0);
      triS(tailMid, vaneL, tailTip, wingCol, 1.12, 0.98);
      triS(tailMid, tailTip, vaneR, wingCol, 1.05, 0.98);
    }

    function buildTacheTraits(seed, isEu) {
      const rng = mulberry32((seed >>> 0) ^ 0x7ac4e1);
      const hue = isEu ? 214.0 : (rng() * 360.0);
      const wireRgb = isEu ? [0.42, 0.84, 1.0] : hslToRgb01(hue, 94, 68);
      const fillRgb = isEu ? [0.16, 0.50, 0.96] : hslToRgb01(hue, 86, 56);
      const baseRadius = (0.082 + rng() * 0.020) * (isEu ? 1.10 : 1.0);
      const lobeCount = 4 + Math.floor(rng() * 3);
      return {
        hue,
        wireRgb,
        fillRgb,
        baseRadius,
        lobeCount,
        wobbleSpeed: 0.85 + rng() * 0.42,
        sizeMult: isEu ? 1.08 : (0.90 + rng() * 0.24)
      };
    }

    function getEffectiveTacheRadius(tc, popScaleOpt) {
      const tr = tc.traits;
      const tScale = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
      const pop = popScaleOpt !== undefined ? popScaleOpt : 1.0;
      return tr.baseRadius * tr.sizeMult * getEffectiveSize(tc) * tScale * pop;
    }

    function tacheDropHash01(seq, seed) {
      const s = Math.sin(seq * 12.9898 + ((Number(seed) || 1) & 1023) * 0.173) * 43758.5453;
      return s - Math.floor(s);
    }

    function ensureTacheState(c, forceRebuild) {
      const lz = ensureLizardState(c, false);
      if (!c.tache || forceRebuild || c.tache.traitsSeed !== c.seed || c.tache.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildTacheTraits(c.seed, Boolean(c.isLocalEuBot));
        const rng = mulberry32((c.seed >>> 0) ^ 0x3b71a9);
        const lobes = [];
        for (let i = 0; i < traits.lobeCount; i++) {
          lobes.push({
            baseAng: (i * Math.PI * 2.0) / traits.lobeCount + (rng() - 0.5) * 0.35,
            orbitFrac: 0.24 + rng() * 0.26,
            rFrac: 0.42 + rng() * 0.18,
            freq: 0.8 + rng() * 0.85,
            phase: rng() * Math.PI * 2.0,
            u: 0.0,
            v: 0.0,
            r: traits.baseRadius * 0.5
          });
        }
        const tailLobes = [];
        for (let i = 0; i < 3; i++) {
          const latSign = i === 1 ? -1.0 : (i === 2 ? 1.0 : (rng() < 0.5 ? -1.0 : 1.0));
          tailLobes.push({
            backFrac: 0.30 + i * 0.14 + rng() * 0.10,
            latFrac: latSign * (0.18 + rng() * 0.28),
            rFrac: 0.22 + rng() * 0.14,
            stiffness: 2.8 + rng() * 2.6,
            freq: 0.75 + rng() * 0.95,
            phase: rng() * Math.PI * 2.0,
            u: 0.0,
            v: 0.0,
            r: traits.baseRadius * 0.26
          });
        }
        let initU = projectToPlane(lz.forward || [0, 0, -1], lz.normal);
        if (Math.hypot(initU[0], initU[1], initU[2]) < 1e-4) initU = buildAnyTangent(lz.normal);
        const axisU = vNorm(initU);
        const axisV = vNorm(vCross(axisU, lz.normal));
        c.tache = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          isMono: Boolean(c.monochrome),
          traits,
          phase: c.swimPhase || 0.0,
          lobes,
          tailLobes,
          axisU,
          axisV,
          prevNormal: lz.normal.slice(),
          prevPos: lz.pos.slice(),
          prevWallIdx: lz.wallIdx | 0,
          travelU: 0.0,
          travelV: 0.0,
          velU: 0.0,
          velV: 0.0,
          winOffU: 0.0,
          winOffV: 0.0,
          smoothSwing: 0.0,
          drops: [],
          dropDistAcc: 0.0,
          idleBudAcc: 0.45,
          dropSeq: 0,
          rawCenter: lz.pos.slice(),
          rawNormal: lz.normal.slice(),
          smoothCenter: lz.pos.slice(),
          smoothNormal: lz.normal.slice(),
          coveredWallsCount: 1,
          centerInit: false
        };
      }
      c.tache.isMono = Boolean(c.monochrome);
      return c.tache;
    }

    function updateTacheEntity(c, dt, scfg) {
      const lz = ensureLizardState(c, false);
      const tc = ensureTacheState(c, false);
      if (isTachePaperMode(c)) {
        updatePaperEntity(c, dt, scfg);
        const pp = ensurePaperState(c, false);
        tc.smoothCenter = pp.smoothCenter.slice();
        tc.smoothNormal = pp.smoothNormal.slice();
        tc.coveredWallsCount = pp.coveredWallsCount || 1;
        tc.centerInit = Boolean(pp.centerInit);
        return;
      }
      const tr = tc.traits;
      const safeDt = Math.min(Math.max(dt, 0.0), 0.08);
      const R = getEffectiveTacheRadius(tc, 1.0);
      const allowRoof = cfgAllowRoof();
      const fwd = lz.forward || [0, 0, -1];

      // 1. Transport parallèle du repère tangentiel (indépendant des rotations brusques de lz.forward)
      let axU = rotMinVec(tc.axisU, tc.prevNormal, lz.normal);
      axU = projectToPlane(axU, lz.normal);
      if (Math.hypot(axU[0], axU[1], axU[2]) < 1e-4) axU = buildAnyTangent(lz.normal);
      tc.axisU = vNorm(axU);
      tc.axisV = vNorm(vCross(tc.axisU, lz.normal));

      // Déplacement géodésique depuis la frame précédente dans (axisU, axisV)
      let dVec = vSub(lz.pos, tc.prevPos);
      const moveChord = Math.hypot(dVec[0], dVec[1], dVec[2]);
      let duMove = 0.0;
      let dvMove = 0.0;
      let moveLen = 0.0;
      if (moveChord > 0.65) {
        tc.drops.length = 0;
        tc.travelU = 0.0;
        tc.travelV = 0.0;
        if (tc.tailLobes) {
          for (let ti = 0; ti < tc.tailLobes.length; ti++) {
            tc.tailLobes[ti].u = 0.0;
            tc.tailLobes[ti].v = 0.0;
          }
        }
      } else if (moveChord > 1e-7) {
        if (tc.prevWallIdx !== (lz.wallIdx | 0)) {
          const midN = vNorm([
            tc.prevNormal[0] + lz.normal[0],
            tc.prevNormal[1] + lz.normal[1],
            tc.prevNormal[2] + lz.normal[2]
          ]);
          if (Math.hypot(midN[0], midN[1], midN[2]) > 1e-4) {
            dVec = rotMinVec(dVec, midN, lz.normal);
          }
          dVec = projectToPlane(dVec, lz.normal);
          const pLen = Math.hypot(dVec[0], dVec[1], dVec[2]);
          if (pLen > 1e-7) {
            const scaleG = moveChord / pLen;
            dVec = [dVec[0] * scaleG, dVec[1] * scaleG, dVec[2] * scaleG];
          }
        }
        duMove = vDot(dVec, tc.axisU);
        dvMove = vDot(dVec, tc.axisV);
        moveLen = Math.hypot(duMove, dvMove);
        tc.travelU += duMove;
        tc.travelV += dvMove;
      }
      tc.prevPos = lz.pos.slice();
      tc.prevNormal = lz.normal.slice();
      tc.prevWallIdx = lz.wallIdx | 0;

      // Filtrage continu de la vitesse, du swing et du décalage de fenêtre
      const rawVelU = vDot(fwd, tc.axisU) * lz.linSpeed;
      const rawVelV = vDot(fwd, tc.axisV) * lz.linSpeed;
      const aVel = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 7.5);
      tc.velU += (rawVelU - tc.velU) * aVel;
      tc.velV += (rawVelV - tc.velV) * aVel;
      const rawSwing = (c.swing && c.swingEnv > 0.01) ? c.swingEnv : 0.0;
      const aSw = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 10.0);
      tc.smoothSwing += (rawSwing - tc.smoothSwing) * aSw;

      const velMag = Math.hypot(tc.velU, tc.velV);
      const velDirU = velMag > 1e-4 ? tc.velU / velMag : 1.0;
      const velDirV = velMag > 1e-4 ? tc.velV / velMag : 0.0;
      const moveWeight = clamp(velMag * 1.45, 0.0, 1.0);
      const aWin = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 4.2);
      const tgtWinU = -velDirU * moveWeight * 1.45 * R;
      const tgtWinV = -velDirV * moveWeight * 1.45 * R;
      tc.winOffU += (tgtWinU - tc.winOffU) * aWin;
      tc.winOffV += (tgtWinV - tc.winOffV) * aWin;

      tc.phase += safeDt * (1.65 * tr.wobbleSpeed + velMag * 2.8);
      const swingBoost = tc.smoothSwing;
      const stretch = clamp(velMag * 0.58, 0.0, 0.30);

      for (let i = 0; i < tc.lobes.length; i++) {
        const lb = tc.lobes[i];
        const a = lb.baseAng + Math.sin(tc.phase * lb.freq * 0.65 + lb.phase) * 0.40 + swingBoost * 1.3;
        const asymMod = 0.80 + 0.24 * Math.cos(tc.phase * lb.freq + lb.phase) + 0.14 * Math.sin(tc.phase * (lb.freq * 1.63 + 0.27) - lb.phase * 0.7);
        const dist = R * lb.orbitFrac * asymMod;
        const cxL = Math.cos(a) * dist;
        const cyL = Math.sin(a) * dist;
        const proj = cxL * velDirU + cyL * velDirV;
        const perp = -cxL * velDirV + cyL * velDirU;
        const elongProj = proj * (1.0 + stretch * 0.78) + (i === 0 ? R * stretch * 0.42 : -R * stretch * 0.16);
        const sqPerp = perp * (1.0 - stretch * 0.20);
        lb.u = velDirU * elongProj - velDirV * sqPerp;
        lb.v = velDirV * elongProj + velDirU * sqPerp;
        lb.r = R * lb.rFrac * (0.90 + 0.13 * Math.sin(tc.phase * 1.15 + lb.phase) + swingBoost * 0.15);
      }

      // 1b. Lobes traînants arrière organiques (attachés avec inertie géodésique et ondulation)
      const tailLobes = tc.tailLobes || [];
      for (let ti = 0; ti < tailLobes.length; ti++) {
        const tl = tailLobes[ti];
        tl.u -= duMove;
        tl.v -= dvMove;
        const wave = Math.sin(tc.phase * tl.freq + tl.phase);
        const backDist = R * tl.backFrac * (0.55 + 0.55 * moveWeight) * (0.88 + 0.18 * Math.cos(tc.phase * tl.freq * 0.7 + tl.phase));
        const latDist = R * (tl.latFrac + wave * 0.20) * (0.45 + 0.55 * moveWeight);
        const anchU = -velDirU * backDist - velDirV * latDist;
        const anchV = -velDirV * backDist + velDirU * latDist;
        const aTl = 1.0 - Math.exp(-safeDt * tl.stiffness);
        tl.u += (anchU - tl.u) * aTl;
        tl.v += (anchV - tl.v) * aTl;
        const dTl = Math.hypot(tl.u, tl.v);
        const maxTl = 0.95 * R;
        if (dTl > maxTl && dTl > 1e-6) {
          const sTl = maxTl / dTl;
          tl.u *= sTl;
          tl.v *= sTl;
        }
        tl.r = R * tl.rFrac * (0.78 + 0.24 * moveWeight) * (0.86 + 0.18 * Math.sin(tc.phase * 1.25 + tl.phase));
      }

      // 2. Gouttelettes métaballes visqueuses (étirement et col organique attaché à l'arrière puis pincement)
      const damp = Math.exp(-safeDt * 0.55);
      for (let k = tc.drops.length - 1; k >= 0; k--) {
        const d = tc.drops[k];
        d.u += -duMove + d.vu * safeDt;
        d.v += -dvMove + d.vv * safeDt;
        d.vu *= damp;
        d.vv *= damp;
        d.age += safeDt * (d.fadeMul || 1.0);
        if (d.age >= d.maxAge) {
          tc.drops.splice(k, 1);
          continue;
        }
        const uAge = clamp(d.age / d.maxAge, 0.0, 1.0);
        if (uAge < 0.32) {
          const pullK = (1.0 - uAge / 0.32) * 0.85 * safeDt;
          const anchorU = -velDirU * 0.25 * R * moveWeight;
          const anchorV = -velDirV * 0.25 * R * moveWeight;
          d.u += (anchorU - d.u) * pullK;
          d.v += (anchorV - d.v) * pullK;
        }
        const riseT = clamp(uAge / 0.16, 0.0, 1.0);
        const rise = riseT * riseT * (3.0 - 2.0 * riseT);
        const fallT = uAge <= 0.58 ? 1.0 : clamp((1.0 - uAge) / 0.42, 0.0, 1.0);
        const fall = fallT * fallT * (3.0 - 2.0 * fallT);
        const distCore = Math.hypot(d.u - tc.winOffU, d.v - tc.winOffV);
        const spT = clamp((distCore - 2.20 * R) / Math.max(1e-4, 0.55 * R), 0.0, 1.0);
        const spatialEnv = 1.0 - spT * spT * (3.0 - 2.0 * spT);
        d.r = R * d.maxRFrac * rise * fall * spatialEnv;
      }

      const dropSoftCap = IS_MOBILE ? 8 : 16;
      const dropHardCap = IS_MOBILE ? 10 : 22;
      function enqueueTacheDrop(uStart, vStart, vu, vv, maxRFrac, maxAge, dirU, dirV, elong) {
        if (tc.drops.length >= dropSoftCap) {
          tc.drops[0].fadeMul = Math.max(tc.drops[0].fadeMul || 1.0, 2.5);
          if (tc.drops.length >= dropHardCap) tc.drops.shift();
        }
        let dU = dirU;
        let dV = dirV;
        if (dU === undefined || dV === undefined) {
          const vLen = Math.hypot(vu, vv);
          if (vLen > 1e-5) {
            dU = vu / vLen;
            dV = vv / vLen;
          } else {
            dU = 1.0;
            dV = 0.0;
          }
        }
        tc.drops.push({
          u: uStart,
          v: vStart,
          vu,
          vv,
          dirU: dU,
          dirV: dV,
          elong: elong !== undefined ? elong : 0.28,
          age: 0.0,
          maxAge,
          maxRFrac,
          fadeMul: 1.0,
          r: 0.0
        });
      }

      // Émission en mouvement : bourgeonnement visqueux à l'intérieur de la membrane arrière
      if (moveLen > 1e-6) {
        const spawnStep = Math.max(0.015, 0.50 * R);
        tc.dropDistAcc += Math.min(moveLen, spawnStep * 1.15);
        const mU = duMove / moveLen;
        const mV = dvMove / moveLen;
        let emitted = 0;
        while (tc.dropDistAcc >= spawnStep && emitted < 2) {
          tc.dropDistAcc -= spawnStep;
          tc.dropSeq++;
          emitted++;
          const h1 = tacheDropHash01(tc.dropSeq * 3 + 1, c.seed);
          const h2 = tacheDropHash01(tc.dropSeq * 3 + 2, c.seed);
          const h3 = tacheDropHash01(tc.dropSeq * 3 + 3, c.seed);
          const side = (tc.dropSeq & 1) ? 1.0 : -1.0;
          const lat = side * (0.18 + 0.34 * h1) * R;
          const back = -(0.28 + 0.18 * h3) * R;
          const driftLat = side * (0.38 + 0.30 * h2) * R;
          const driftBack = -(0.34 + 0.24 * h3) * R;
          const vu = mU * driftBack - mV * driftLat;
          const vv = mV * driftBack + mU * driftLat;
          const dLen = Math.hypot(vu, vv) || 1.0;
          enqueueTacheDrop(
            mU * back - mV * lat,
            mV * back + mU * lat,
            vu,
            vv,
            0.18 + 0.08 * h2,
            2.45 + 0.85 * h3,
            vu / dLen,
            vv / dLen,
            0.22 + 0.22 * h1
          );
        }
      }

      // Émission lente au repos pour déformer organiquement le contour même immobile
      if (lz.linSpeed < 0.06) {
        tc.idleBudAcc += safeDt;
        if (tc.idleBudAcc >= 0.85) {
          tc.idleBudAcc -= 0.85;
          tc.dropSeq++;
          const h1 = tacheDropHash01(tc.dropSeq * 5 + 1, c.seed);
          const h2 = tacheDropHash01(tc.dropSeq * 5 + 2, c.seed);
          const h3 = tacheDropHash01(tc.dropSeq * 5 + 3, c.seed);
          const ang = h1 * Math.PI * 2.0 + tc.phase * 0.15;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          enqueueTacheDrop(
            ca * 0.30 * R,
            sa * 0.30 * R,
            ca * 0.42 * R,
            sa * 0.42 * R,
            0.22 + 0.12 * h2,
            2.55,
            ca,
            sa,
            0.18 + 0.20 * h3
          );
        }
      } else {
        tc.idleBudAcc = Math.min(tc.idleBudAcc, 0.35);
      }

      // 3. Échantillonnage multi-plans pour barycentre 3D et normale moyenne pondérée
      let cx = lz.pos[0], cy = lz.pos[1], cz = lz.pos[2];
      let nx = lz.normal[0] * 1.25, ny = lz.normal[1] * 1.25, nz = lz.normal[2] * 1.25;
      let totalSamples = 1;
      const seenWalls = new Set([lz.wallIdx | 0]);
      const rings = IS_MOBILE
        ? (c !== localPlayer
          ? [{ count: 4, rad: R * 0.56, w: 1.0 }, { count: 6, rad: R * 1.06, w: 0.85 }]
          : [{ count: 6, rad: R * 0.56, w: 1.0 }, { count: 8, rad: R * 1.06, w: 0.85 }])
        : [
            { count: 8, rad: R * 0.56, w: 1.0 },
            { count: 16, rad: R * 1.06, w: 0.85 }
          ];
      for (let ri = 0; ri < rings.length; ri++) {
        const rg = rings[ri];
        for (let si = 0; si < rg.count; si++) {
          const ang = (si * Math.PI * 2.0) / rg.count;
          const su = Math.cos(ang) * rg.rad;
          const sv = Math.sin(ang) * rg.rad;
          const resS = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, tc.axisU, tc.axisV, su, sv, allowRoof);
          if (resS && resS.hit) {
            const dFromCenter = Math.hypot(
              resS.pos[0] - lz.pos[0],
              resS.pos[1] - lz.pos[1],
              resS.pos[2] - lz.pos[2]
            );
            if (dFromCenter < Math.max(0.45, rg.rad * 2.8)) {
              cx += resS.pos[0];
              cy += resS.pos[1];
              cz += resS.pos[2];
              nx += resS.normal[0] * rg.w;
              ny += resS.normal[1] * rg.w;
              nz += resS.normal[2] * rg.w;
              seenWalls.add(resS.wallIdx | 0);
              totalSamples++;
            }
          }
        }
      }
      tc.rawCenter = [cx / totalSamples, cy / totalSamples, cz / totalSamples];
      tc.rawNormal = vNorm([nx, ny, nz]);
      tc.coveredWallsCount = seenWalls.size;

      const jumpD = Math.hypot(
        tc.rawCenter[0] - tc.smoothCenter[0],
        tc.rawCenter[1] - tc.smoothCenter[1],
        tc.rawCenter[2] - tc.smoothCenter[2]
      );
      if (!tc.centerInit || jumpD > 0.65) {
        tc.smoothCenter = tc.rawCenter.slice();
        tc.smoothNormal = tc.rawNormal.slice();
        tc.centerInit = true;
      } else {
        const aC = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 11.0);
        tc.smoothCenter[0] += (tc.rawCenter[0] - tc.smoothCenter[0]) * aC;
        tc.smoothCenter[1] += (tc.rawCenter[1] - tc.smoothCenter[1]) * aC;
        tc.smoothCenter[2] += (tc.rawCenter[2] - tc.smoothCenter[2]) * aC;
        tc.smoothNormal = vNorm([
          tc.smoothNormal[0] + (tc.rawNormal[0] - tc.smoothNormal[0]) * aC,
          tc.smoothNormal[1] + (tc.rawNormal[1] - tc.smoothNormal[1]) * aC,
          tc.smoothNormal[2] + (tc.rawNormal[2] - tc.smoothNormal[2]) * aC
        ]);
      }
    }

    // Buffers statiques pré-alloués (zéro GC) pour le Marching Squares géodésique de La Tache
    const TACHE_GRID_N = IS_MOBILE ? 26 : 52;
    const TACHE_STRIDE = TACHE_GRID_N + 1;
    const TACHE_VERTS = TACHE_STRIDE * TACHE_STRIDE;
    const tcField = new Float32Array(TACHE_VERTS);
    const tcPos3 = new Float32Array(TACHE_VERTS * 3);
    const tcNorm3 = new Float32Array(TACHE_VERTS * 3);
    const tcWall = new Int32Array(TACHE_VERTS);
    const tcMapped = new Uint8Array(TACHE_VERTS);
    const tcValid = new Uint8Array(TACHE_VERTS);
    const tcEdgeE0 = { pos: [0, 0, 0], norm: [0, 1, 0] };
    const tcEdgeE1 = { pos: [0, 0, 0], norm: [0, 1, 0] };
    const tcEdgeE2 = { pos: [0, 0, 0], norm: [0, 1, 0] };
    const tcEdgeE3 = { pos: [0, 0, 0], norm: [0, 1, 0] };
    const tcLobePack = new Float32Array(32 * 3);
    const tcDropPack = new Float32Array(32 * 9);
    const tcTmpP0 = [0, 0, 0];
    const tcTmpP1 = [0, 0, 0];
    const tcTmpP2 = [0, 0, 0];
    const tcTmpP3 = [0, 0, 0];
    const tcTmpN0 = [0, 1, 0];
    const tcTmpN1 = [0, 1, 0];
    const tcTmpN2 = [0, 1, 0];

    const FM_SPRITE_QUAD_UV = new Float32Array([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]);
    FM_SPRITE_QUAD_UV._h2Version = 1;

    function drawTacheCreature3D(c, scfg, popScale, alphaMul, onlyWireForMorph, onlyFillForMorph) {
      if (isTachePaperMode(c)) {
        if (onlyFillForMorph) return;
        drawPaperCreature3D(c, scfg, popScale, alphaMul, onlyWireForMorph);
        return;
      }
      const lz = ensureLizardState(c, false);
      const tc = ensureTacheState(c, false);
      const tr = tc.traits;
      const mono = Boolean(c.monochrome);
      const wireCol = mono ? [0.96, 0.98, 1.0] : tr.wireRgb;
      const fillCol = mono ? [0.78, 0.82, 0.88] : tr.fillRgb;

      const R = getEffectiveTacheRadius(tc, popScale);
      const isRemoteTache = c !== localPlayer;
      const distToCam = Number.isFinite(c._camDist) ? c._camDist : 0.0;
      let N = TACHE_GRID_N;
      if (isRemoteTache) {
        if (IS_MOBILE) {
          if (currentCrowdCount > 24) N = 10;
          else if (currentCrowdCount > 12 || distToCam > 2.0) N = 12;
          else N = 14;
        } else {
          if (currentCrowdCount > 45 || (currentCrowdCount > 24 && distToCam > 2.0)) N = 12;
          else if (currentCrowdCount > 24 || (currentCrowdCount > 12 && distToCam > 2.0)) N = 16;
          else if (currentCrowdCount > 12 || distToCam > 2.0) N = 20;
          else N = 28;
        }
      }
      const STRIDE = N + 1;
      const baseStep = Math.max(0.0022, R * (IS_MOBILE ? 0.215 : 0.118));
      const step = isRemoteTache ? (baseStep * (TACHE_GRID_N / N)) : baseStep;
      const span = N * step;
      const rawU0 = tc.winOffU * popScale - span * 0.5;
      const rawV0 = tc.winOffV * popScale - span * 0.5;
      // Ancrage des sommets de grille sur les murs pour éliminer le glissement de maillage
      const u0Grid = popScale > 0.999 ? (Math.floor((tc.travelU + rawU0) / step) * step - tc.travelU) : rawU0;
      const v0Grid = popScale > 0.999 ? (Math.floor((tc.travelV + rawV0) / step) * step - tc.travelV) : rawV0;

      const allowRoof = cfgAllowRoof();
      const axisU = tc.axisU;
      const axisV = tc.axisV;
      const lobes = tc.lobes;
      const tailLobes = tc.tailLobes || [];
      const drops = tc.drops;
      const lobeSoft2 = 0.028 * R * R;
      const tailSoft2 = lobeSoft2 * 1.15;
      const velMagD = Math.hypot(tc.velU, tc.velV);
      const velDirU = velMagD > 1e-4 ? tc.velU / velMagD : 1.0;
      const velDirV = velMagD > 1e-4 ? tc.velV / velMagD : 0.0;
      const invR = 1.0 / Math.max(1e-4, R);
      const travU = tc.travelU;
      const travV = tc.travelV;
      const phPert = tc.phase * 0.55;

      // 1. Pré-calcul plat des lobes et gouttes (zéro lookup d'objet / clamp dans la boucle grille)
      let lobeCount = 0;
      const maxPackedLobes = 32;
      for (let i = 0; i < lobes.length && lobeCount < maxPackedLobes; i++) {
        const lb = lobes[i];
        const rEff = lb.r * popScale;
        const o = lobeCount * 3;
        tcLobePack[o] = lb.u * popScale;
        tcLobePack[o + 1] = lb.v * popScale;
        tcLobePack[o + 2] = rEff * rEff;
        lobeCount++;
      }
      let tailCount = 0;
      const tailOffset = lobeCount;
      for (let ti = 0; ti < tailLobes.length && (tailOffset + tailCount) < maxPackedLobes; ti++) {
        const tl = tailLobes[ti];
        const rEff = tl.r * popScale;
        if (rEff <= 1e-5) continue;
        const o = (tailOffset + tailCount) * 3;
        tcLobePack[o] = tl.u * popScale;
        tcLobePack[o + 1] = tl.v * popScale;
        tcLobePack[o + 2] = rEff * rEff;
        tailCount++;
      }
      let dropCount = 0;
      for (let k = 0; k < drops.length && dropCount < 32; k++) {
        const dr = drops[k];
        const rEff = dr.r * popScale;
        if (rEff <= 1e-5) continue;
        const uAge = clamp(dr.age / Math.max(0.01, dr.maxAge), 0.0, 1.0);
        const neckT = clamp(uAge / 0.38, 0.0, 1.0);
        const infR = rEff * (2.45 - 0.43 * neckT);
        const inf2 = infR * infR;
        if (inf2 <= 1e-10) continue;
        const stAmt = (dr.elong || 0.0) * (1.0 - neckT);
        const hasStretch = (stAmt > 1e-4 && (dr.dirU || dr.dirV)) ? 1.0 : 0.0;
        const o = dropCount * 9;
        tcDropPack[o] = dr.u * popScale;
        tcDropPack[o + 1] = dr.v * popScale;
        tcDropPack[o + 2] = inf2;
        tcDropPack[o + 3] = 1.0 / inf2;
        tcDropPack[o + 4] = dr.dirU || 0.0;
        tcDropPack[o + 5] = dr.dirV || 0.0;
        tcDropPack[o + 6] = hasStretch ? (1.0 / (1.0 + stAmt)) : 1.0;
        tcDropPack[o + 7] = hasStretch ? (1.0 + stAmt * 0.28) : 1.0;
        tcDropPack[o + 8] = hasStretch;
        dropCount++;
      }
      const usePerturb = !isRemoteTache || (currentCrowdCount <= 16 && distToCam <= 2.0);
      const lobeEnd3 = lobeCount * 3;
      const tailEnd3 = (tailOffset + tailCount) * 3;
      const dropEnd9 = dropCount * 9;

      // Évaluation du champ implicite métaballes unifié (lobes + traîne organique + bulles étirées)
      for (let gy = 0; gy <= N; gy++) {
        const v = v0Grid + gy * step;
        const rowOff = gy * STRIDE;
        for (let gx = 0; gx <= N; gx++) {
          const u = u0Grid + gx * step;
          let f = 0.0;
          for (let o = 0; o < lobeEnd3; o += 3) {
            const du = u - tcLobePack[o];
            const dv = v - tcLobePack[o + 1];
            f += tcLobePack[o + 2] / (du * du + dv * dv + lobeSoft2);
          }
          for (let o = lobeEnd3; o < tailEnd3; o += 3) {
            const du = u - tcLobePack[o];
            const dv = v - tcLobePack[o + 1];
            f += tcLobePack[o + 2] / (du * du + dv * dv + tailSoft2);
          }
          for (let o = 0; o < dropEnd9; o += 9) {
            const du = u - tcDropPack[o];
            const dv = v - tcDropPack[o + 1];
            let d2;
            if (tcDropPack[o + 8] > 0.5) {
              const dirU = tcDropPack[o + 4];
              const dirV = tcDropPack[o + 5];
              const pScaled = (du * dirU + dv * dirV) * tcDropPack[o + 6];
              const qScaled = (-du * dirV + dv * dirU) * tcDropPack[o + 7];
              d2 = pScaled * pScaled + qScaled * qScaled;
            } else {
              d2 = du * du + dv * dv;
            }
            if (d2 >= tcDropPack[o + 2]) continue;
            const q = 1.0 - d2 * tcDropPack[o + 3];
            f += 1.68 * q * q * q;
          }
          if (usePerturb && f > 0.35 && f < 2.2) {
            const wu = (u + travU) * invR;
            const wv = (v + travV) * invR;
            const n1 = Math.sin(wu * 3.1 + wv * 1.9 + phPert * 0.7);
            const n2 = Math.cos(wu * 2.3 - wv * 4.1 - phPert * 0.5);
            const rearDot = -(u * velDirU + v * velDirV) * invR;
            const rearW = clamp(0.45 + 0.55 * Math.max(0.0, rearDot), 0.35, 1.0);
            f *= 1.0 + (n1 * 0.6 + n2 * 0.4) * 0.15 * rearW;
          }
          const edgeDist = Math.min(gx, N - gx, gy, N - gy);
          if (edgeDist === 0) f = 0.0;
          else if (edgeDist === 1) f *= 0.45;
          else if (edgeDist === 2) f *= 0.82;
          const idx = rowOff + gx;
          tcField[idx] = f;
          tcMapped[idx] = 0;
        }
      }

      function mapGridCorner(gx, gy) {
        const idx = gy * STRIDE + gx;
        if (tcMapped[idx]) return idx;
        tcMapped[idx] = 1;
        const u = u0Grid + gx * step;
        const v = v0Grid + gy * step;
        const res = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axisU, axisV, u, v, allowRoof);
        const p3 = idx * 3;
        tcPos3[p3] = res.pos[0];
        tcPos3[p3 + 1] = res.pos[1];
        tcPos3[p3 + 2] = res.pos[2];
        tcNorm3[p3] = res.normal[0];
        tcNorm3[p3 + 1] = res.normal[1];
        tcNorm3[p3 + 2] = res.normal[2];
        tcWall[idx] = res.wallIdx | 0;
        tcValid[idx] = res.hit ? 1 : 0;
        return idx;
      }

      const reliefOn = isReliefWalkActive();
      const maxSpan = step * 3.8;

      function segTooStretched(pA, pB) {
        if (!reliefOn) return false;
        const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
        return (dx * dx + dy * dy + dz * dz) > (maxSpan * maxSpan);
      }

      function interpEdgePoint(idxA, uA, vA, idxB, uB, vB, outPt) {
        const fA = tcField[idxA];
        const fB = tcField[idxB];
        const denom = fB - fA;
        const t = Math.abs(denom) > 1e-6 ? clamp((1.0 - fA) / denom, 0.0, 1.0) : 0.5;
        const a3 = idxA * 3;
        const b3 = idxB * 3;
        const sameWall = tcWall[idxA] === tcWall[idxB];
        const normDot = tcNorm3[a3] * tcNorm3[b3] + tcNorm3[a3 + 1] * tcNorm3[b3 + 1] + tcNorm3[a3 + 2] * tcNorm3[b3 + 2];
        const pairD = Math.hypot(tcPos3[b3] - tcPos3[a3], tcPos3[b3 + 1] - tcPos3[a3 + 1], tcPos3[b3 + 2] - tcPos3[a3 + 2]);
        if (sameWall && (!reliefOn || (normDot > 0.92 && pairD <= step * 1.45))) {
          const inv = 1.0 - t;
          outPt.pos[0] = tcPos3[a3] * inv + tcPos3[b3] * t;
          outPt.pos[1] = tcPos3[a3 + 1] * inv + tcPos3[b3 + 1] * t;
          outPt.pos[2] = tcPos3[a3 + 2] * inv + tcPos3[b3 + 2] * t;
          const nrm = vNorm([
            tcNorm3[a3] * inv + tcNorm3[b3] * t,
            tcNorm3[a3 + 1] * inv + tcNorm3[b3 + 1] * t,
            tcNorm3[a3 + 2] * inv + tcNorm3[b3 + 2] * t
          ]);
          outPt.norm[0] = nrm[0];
          outPt.norm[1] = nrm[1];
          outPt.norm[2] = nrm[2];
          return;
        }
        const um = uA + (uB - uA) * t;
        const vm = vA + (vB - vA) * t;
        const res = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axisU, axisV, um, vm, allowRoof);
        outPt.pos[0] = res.pos[0];
        outPt.pos[1] = res.pos[1];
        outPt.pos[2] = res.pos[2];
        outPt.norm[0] = res.normal[0];
        outPt.norm[1] = res.normal[1];
        outPt.norm[2] = res.normal[2];
      }

      const fillLift = reliefOn ? 0.0032 : 0.0024;
      const wireLift = reliefOn ? 0.0052 : 0.0039;
      const wireHalfW = 0.00135 * clamp(getEffectiveSize(c) * (Number(params.tacheScale) || 1.0) * popScale, 0.25, 2.4);
      const fillAlpha = 0.12 * alphaMul;
      const wireAlpha = 0.94 * alphaMul;

      function emitCornerTri(aIdx, bIdx, cIdx) {
        if (reliefOn && (!tcValid[aIdx] || !tcValid[bIdx] || !tcValid[cIdx])) return;
        const a3 = aIdx * 3;
        const b3 = bIdx * 3;
        const c3 = cIdx * 3;
        tcTmpP0[0] = tcPos3[a3] + tcNorm3[a3] * fillLift;
        tcTmpP0[1] = tcPos3[a3 + 1] + tcNorm3[a3 + 1] * fillLift;
        tcTmpP0[2] = tcPos3[a3 + 2] + tcNorm3[a3 + 2] * fillLift;
        tcTmpP1[0] = tcPos3[b3] + tcNorm3[b3] * fillLift;
        tcTmpP1[1] = tcPos3[b3 + 1] + tcNorm3[b3 + 1] * fillLift;
        tcTmpP1[2] = tcPos3[b3 + 2] + tcNorm3[b3 + 2] * fillLift;
        tcTmpP2[0] = tcPos3[c3] + tcNorm3[c3] * fillLift;
        tcTmpP2[1] = tcPos3[c3 + 1] + tcNorm3[c3 + 1] * fillLift;
        tcTmpP2[2] = tcPos3[c3 + 2] + tcNorm3[c3 + 2] * fillLift;
        if (segTooStretched(tcTmpP0, tcTmpP1) || segTooStretched(tcTmpP1, tcTmpP2) || segTooStretched(tcTmpP2, tcTmpP0)) return;
        emitter.tri(tcTmpP0, tcTmpP1, tcTmpP2, fillCol[0], fillCol[1], fillCol[2], fillAlpha);
      }

      function emitMixedTri(p0, n0, p1, n1, p2, n2) {
        if (segTooStretched(p0, p1) || segTooStretched(p1, p2) || segTooStretched(p2, p0)) return;
        tcTmpP0[0] = p0[0] + n0[0] * fillLift;
        tcTmpP0[1] = p0[1] + n0[1] * fillLift;
        tcTmpP0[2] = p0[2] + n0[2] * fillLift;
        tcTmpP1[0] = p1[0] + n1[0] * fillLift;
        tcTmpP1[1] = p1[1] + n1[1] * fillLift;
        tcTmpP1[2] = p1[2] + n1[2] * fillLift;
        tcTmpP2[0] = p2[0] + n2[0] * fillLift;
        tcTmpP2[1] = p2[1] + n2[1] * fillLift;
        tcTmpP2[2] = p2[2] + n2[2] * fillLift;
        emitter.tri(tcTmpP0, tcTmpP1, tcTmpP2, fillCol[0], fillCol[1], fillCol[2], fillAlpha);
      }

      function emitCornerMixedTri(aIdx, bPt, cPt) {
        const a3 = aIdx * 3;
        tcTmpP3[0] = tcPos3[a3]; tcTmpP3[1] = tcPos3[a3 + 1]; tcTmpP3[2] = tcPos3[a3 + 2];
        tcTmpN0[0] = tcNorm3[a3]; tcTmpN0[1] = tcNorm3[a3 + 1]; tcTmpN0[2] = tcNorm3[a3 + 2];
        emitMixedTri(tcTmpP3, tcTmpN0, bPt.pos, bPt.norm, cPt.pos, cPt.norm);
      }

      function emitTwoCornerMixedTri(aIdx, bIdx, cPt) {
        const a3 = aIdx * 3;
        const b3 = bIdx * 3;
        tcTmpN1[0] = tcPos3[a3]; tcTmpN1[1] = tcPos3[a3 + 1]; tcTmpN1[2] = tcPos3[a3 + 2];
        tcTmpN0[0] = tcNorm3[a3]; tcTmpN0[1] = tcNorm3[a3 + 1]; tcTmpN0[2] = tcNorm3[a3 + 2];
        tcTmpN2[0] = tcPos3[b3]; tcTmpN2[1] = tcPos3[b3 + 1]; tcTmpN2[2] = tcPos3[b3 + 2];
        tcTmpP3[0] = tcNorm3[b3]; tcTmpP3[1] = tcNorm3[b3 + 1]; tcTmpP3[2] = tcNorm3[b3 + 2];
        emitMixedTri(tcTmpN1, tcTmpN0, tcTmpN2, tcTmpP3, cPt.pos, cPt.norm);
      }

      function emitWireSeg(pA, nA, pB, nB, halfW, r, g, b, a) {
        if (onlyFillForMorph) return;
        if (segTooStretched(pA, pB)) return;
        const dx = pB[0] - pA[0];
        const dy = pB[1] - pA[1];
        const dz = pB[2] - pA[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-5) return;
        const ux = dx / len, uy = dy / len, uz = dz / len;
        const nax = nA[0] + nB[0], nay = nA[1] + nB[1], naz = nA[2] + nB[2];
        const nl = Math.hypot(nax, nay, naz) || 1.0;
        const nmx = nax / nl, nmy = nay / nl, nmz = naz / nl;
        let sideX = uy * nmz - uz * nmy;
        let sideY = uz * nmx - ux * nmz;
        let sideZ = ux * nmy - uy * nmx;
        const sLen = Math.hypot(sideX, sideY, sideZ);
        if (sLen < 1e-5) {
          const tRef = buildAnyTangent([nmx, nmy, nmz]);
          sideX = tRef[0]; sideY = tRef[1]; sideZ = tRef[2];
        } else {
          sideX /= sLen; sideY /= sLen; sideZ /= sLen;
        }
        const sx = sideX * halfW;
        const sy = sideY * halfW;
        const sz = sideZ * halfW;
        const cap = halfW * 0.45;
        const ax = pA[0] + nA[0] * wireLift - ux * cap, ay = pA[1] + nA[1] * wireLift - uy * cap, az = pA[2] + nA[2] * wireLift - uz * cap;
        const bx = pB[0] + nB[0] * wireLift + ux * cap, by = pB[1] + nB[1] * wireLift + uy * cap, bz = pB[2] + nB[2] * wireLift + uz * cap;
        tcTmpP0[0] = ax - sx; tcTmpP0[1] = ay - sy; tcTmpP0[2] = az - sz;
        tcTmpP1[0] = ax + sx; tcTmpP1[1] = ay + sy; tcTmpP1[2] = az + sz;
        tcTmpP2[0] = bx + sx; tcTmpP2[1] = by + sy; tcTmpP2[2] = bz + sz;
        tcTmpP3[0] = bx - sx; tcTmpP3[1] = by - sy; tcTmpP3[2] = bz - sz;
        emitter.quad(tcTmpP0, tcTmpP1, tcTmpP2, tcTmpP3, r, g, b, a);
      }

      // 2. Extraction Marching Squares : intérieur 12% sans chevauchement + contour filaire pur (amibe + bulles + traînée)
      for (let gy = 0; gy < N; gy++) {
        const v0 = v0Grid + gy * step;
        const v1 = v0 + step;
        const r0 = gy * STRIDE;
        const r1 = r0 + STRIDE;
        for (let gx = 0; gx < N; gx++) {
          const i0 = r0 + gx;
          const i1 = i0 + 1;
          const i2 = r1 + gx + 1;
          const i3 = r1 + gx;
          const f0 = tcField[i0];
          const f1 = tcField[i1];
          const f2 = tcField[i2];
          const f3 = tcField[i3];
          const mask = (f0 >= 1.0 ? 8 : 0) | (f1 >= 1.0 ? 4 : 0) | (f2 >= 1.0 ? 2 : 0) | (f3 >= 1.0 ? 1 : 0);
          if (mask === 0) continue;

          if (onlyWireForMorph && mask === 15) continue;

          const u0 = u0Grid + gx * step;
          const u1 = u0 + step;
          mapGridCorner(gx, gy);
          mapGridCorner(gx + 1, gy);
          mapGridCorner(gx + 1, gy + 1);
          mapGridCorner(gx, gy + 1);

          if (mask === 15) {
            emitCornerTri(i0, i1, i2);
            emitCornerTri(i0, i2, i3);
            continue;
          }

          const needE0 = ((mask >> 3) & 1) !== ((mask >> 2) & 1);
          const needE1 = ((mask >> 2) & 1) !== ((mask >> 1) & 1);
          const needE2 = ((mask >> 1) & 1) !== (mask & 1);
          const needE3 = (mask & 1) !== ((mask >> 3) & 1);
          if (needE0) interpEdgePoint(i0, u0, v0, i1, u1, v0, tcEdgeE0);
          if (needE1) interpEdgePoint(i1, u1, v0, i2, u1, v1, tcEdgeE1);
          if (needE2) interpEdgePoint(i2, u1, v1, i3, u0, v1, tcEdgeE2);
          if (needE3) interpEdgePoint(i3, u0, v1, i0, u0, v0, tcEdgeE3);

          if (mask === 8) {
            if (!onlyWireForMorph) emitCornerMixedTri(i0, tcEdgeE0, tcEdgeE3);
            emitWireSeg(tcEdgeE3.pos, tcEdgeE3.norm, tcEdgeE0.pos, tcEdgeE0.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 4) {
            if (!onlyWireForMorph) emitCornerMixedTri(i1, tcEdgeE1, tcEdgeE0);
            emitWireSeg(tcEdgeE0.pos, tcEdgeE0.norm, tcEdgeE1.pos, tcEdgeE1.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 2) {
            if (!onlyWireForMorph) emitCornerMixedTri(i2, tcEdgeE2, tcEdgeE1);
            emitWireSeg(tcEdgeE1.pos, tcEdgeE1.norm, tcEdgeE2.pos, tcEdgeE2.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 1) {
            if (!onlyWireForMorph) emitCornerMixedTri(i3, tcEdgeE3, tcEdgeE2);
            emitWireSeg(tcEdgeE2.pos, tcEdgeE2.norm, tcEdgeE3.pos, tcEdgeE3.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 12) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i0, i1, tcEdgeE1);
              emitCornerMixedTri(i0, tcEdgeE1, tcEdgeE3);
            }
            emitWireSeg(tcEdgeE3.pos, tcEdgeE3.norm, tcEdgeE1.pos, tcEdgeE1.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 6) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i1, i2, tcEdgeE2);
              emitCornerMixedTri(i1, tcEdgeE2, tcEdgeE0);
            }
            emitWireSeg(tcEdgeE0.pos, tcEdgeE0.norm, tcEdgeE2.pos, tcEdgeE2.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 3) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i2, i3, tcEdgeE3);
              emitCornerMixedTri(i2, tcEdgeE3, tcEdgeE1);
            }
            emitWireSeg(tcEdgeE1.pos, tcEdgeE1.norm, tcEdgeE3.pos, tcEdgeE3.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 9) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i3, i0, tcEdgeE0);
              emitCornerMixedTri(i3, tcEdgeE0, tcEdgeE2);
            }
            emitWireSeg(tcEdgeE2.pos, tcEdgeE2.norm, tcEdgeE0.pos, tcEdgeE0.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 7) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i1, i2, tcEdgeE0);
              emitCornerMixedTri(i2, tcEdgeE3, tcEdgeE0);
              emitTwoCornerMixedTri(i2, i3, tcEdgeE3);
            }
            emitWireSeg(tcEdgeE0.pos, tcEdgeE0.norm, tcEdgeE3.pos, tcEdgeE3.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 11) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i2, i3, tcEdgeE1);
              emitCornerMixedTri(i3, tcEdgeE0, tcEdgeE1);
              emitTwoCornerMixedTri(i3, i0, tcEdgeE0);
            }
            emitWireSeg(tcEdgeE1.pos, tcEdgeE1.norm, tcEdgeE0.pos, tcEdgeE0.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 13) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i3, i0, tcEdgeE2);
              emitCornerMixedTri(i0, tcEdgeE1, tcEdgeE2);
              emitTwoCornerMixedTri(i0, i1, tcEdgeE1);
            }
            emitWireSeg(tcEdgeE2.pos, tcEdgeE2.norm, tcEdgeE1.pos, tcEdgeE1.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 14) {
            if (!onlyWireForMorph) {
              emitTwoCornerMixedTri(i0, i1, tcEdgeE3);
              emitCornerMixedTri(i1, tcEdgeE2, tcEdgeE3);
              emitTwoCornerMixedTri(i1, i2, tcEdgeE2);
            }
            emitWireSeg(tcEdgeE3.pos, tcEdgeE3.norm, tcEdgeE2.pos, tcEdgeE2.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
          } else if (mask === 10) {
            const cVal = 0.25 * (f0 + f1 + f2 + f3);
            if (cVal >= 1.0) {
              if (!onlyWireForMorph) {
                emitCornerMixedTri(i0, tcEdgeE0, tcEdgeE1);
                emitTwoCornerMixedTri(i0, i2, tcEdgeE1);
                emitTwoCornerMixedTri(i0, i2, tcEdgeE2);
                emitCornerMixedTri(i0, tcEdgeE2, tcEdgeE3);
              }
              emitWireSeg(tcEdgeE3.pos, tcEdgeE3.norm, tcEdgeE2.pos, tcEdgeE2.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
              emitWireSeg(tcEdgeE1.pos, tcEdgeE1.norm, tcEdgeE0.pos, tcEdgeE0.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
            } else {
              if (!onlyWireForMorph) {
                emitCornerMixedTri(i0, tcEdgeE0, tcEdgeE3);
                emitCornerMixedTri(i2, tcEdgeE2, tcEdgeE1);
              }
              emitWireSeg(tcEdgeE3.pos, tcEdgeE3.norm, tcEdgeE0.pos, tcEdgeE0.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
              emitWireSeg(tcEdgeE1.pos, tcEdgeE1.norm, tcEdgeE2.pos, tcEdgeE2.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
            }
          } else if (mask === 5) {
            const cVal = 0.25 * (f0 + f1 + f2 + f3);
            if (cVal >= 1.0) {
              if (!onlyWireForMorph) {
                emitCornerMixedTri(i1, tcEdgeE1, tcEdgeE2);
                emitTwoCornerMixedTri(i1, i3, tcEdgeE2);
                emitTwoCornerMixedTri(i1, i3, tcEdgeE3);
                emitCornerMixedTri(i1, tcEdgeE3, tcEdgeE0);
              }
              emitWireSeg(tcEdgeE0.pos, tcEdgeE0.norm, tcEdgeE3.pos, tcEdgeE3.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
              emitWireSeg(tcEdgeE2.pos, tcEdgeE2.norm, tcEdgeE1.pos, tcEdgeE1.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
            } else {
              if (!onlyWireForMorph) {
                emitCornerMixedTri(i1, tcEdgeE1, tcEdgeE0);
                emitCornerMixedTri(i3, tcEdgeE3, tcEdgeE2);
              }
              emitWireSeg(tcEdgeE0.pos, tcEdgeE0.norm, tcEdgeE1.pos, tcEdgeE1.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
              emitWireSeg(tcEdgeE2.pos, tcEdgeE2.norm, tcEdgeE3.pos, tcEdgeE3.norm, wireHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
            }
          }
        }
      }
    }

    // =========================================================================
    // POULPE MARCHEUR 3D (8 tentacules à ventouses sur Relief Archi / Mesh / 7 Murs)
    // =========================================================================
    const OCTOPUS_TENTACLE_COUNT = 8;

    function buildOctopusTraits(seed, isEu) {
      const rng = mulberry32((seed >>> 0) ^ 0x5c9a3d);
      const hue = isEu ? 216.0 : (rng() * 360.0);
      const bodyRgb = isEu ? [0.14, 0.48, 0.96] : hslToRgb01(hue, 84, 56);
      const bellyRgb = isEu ? [0.45, 0.74, 1.0] : hslToRgb01((hue + 14) % 360, 74, 68);
      const suckerRgb = isEu ? [0.98, 0.84, 0.24] : hslToRgb01((hue + 150) % 360, 92, 68);
      return {
        hue,
        bodyRgb,
        bellyRgb,
        suckerRgb,
        baseScale: isEu ? 1.08 : (0.86 + rng() * 0.26),
        wobbleSpeed: 0.9 + rng() * 0.4
      };
    }

    function getEffectiveOctopusScale(oc) {
      const tr = oc.traits;
      const oScale = clamp(Number(params.octopusScale) || 1.0, 0.35, 2.5);
      return tr.baseScale * getEffectiveSize(oc) * oScale;
    }

    function snapOctopusSurfaceTarget(originPos, originNorm, originWall, dir, idealPt, effScale, headPosOpt, allowReliefOpt = true, prevFootOpt = null) {
      if (allowReliefOpt && isReliefWalkActive(true) && window.H2SurfaceSnap) {
        const Snap = window.H2SurfaceSnap;
        const sc = getReliefSceneContext(true);
        const refCam = getReliefCameraRefPos();
        const reach = Math.max(0.06, Math.hypot(idealPt[0] - originPos[0], idealPt[1] - originPos[1], idealPt[2] - originPos[2]));
        const maxGripDist = reach * 1.48;
        const minGripDist = Math.max(0.018, 0.024 * effScale);

        const acceptGrip = (hit, minCamDotOpt) => {
          if (!hit || !hit.hit || !hit.point || !hit.normal) return false;
          const distToOrigin = Math.hypot(
            hit.point[0] - originPos[0],
            hit.point[1] - originPos[1],
            hit.point[2] - originPos[2]
          );
          if (distToOrigin < minGripDist || distToOrigin > maxGripDist) return false;
          if (Array.isArray(planes) && planes.length > 0) {
            for (let i = 0; i < planes.length; i++) {
              if (vDot(planes[i].normal, hit.point) - planes[i].d < -0.05) return false;
            }
          }
          if (refCam) {
            const toCam = vSub(refCam, hit.point);
            const tl = Math.hypot(toCam[0], toCam[1], toCam[2]);
            if (tl > 1e-4) {
              const camDot = (hit.normal[0] * toCam[0] + hit.normal[1] * toCam[1] + hit.normal[2] * toCam[2]) / tl;
              if (camDot <= (minCamDotOpt !== undefined ? minCamDotOpt : -0.34)) return false;
            }
          }
          return true;
        };

        // Sonde 1 : surface principale + enroulement doux autour des arêtes (banc / poutres)
        const h1 = Snap.snapToSurface(sc, idealPt, originNorm, Math.max(0.14, 0.22 * effScale), {
          upLift: Math.max(0.06, 0.10 * effScale),
          forwardDir: dir,
          probeDist: 0.08 * effScale,
          probeHeight: 0.03 * effScale,
          maxAttachDrop: 0.11 * effScale,
          wrapUnder: true,
          cameraPos: refCam,
          cameraFacingOnly: true,
          minCamDot: -0.34
        });
        if (acceptGrip(h1, -0.34)) {
          return { pos: h1.point.slice(), normal: vNorm(h1.normal), wallIdx: findNearestWallIdx(h1.point) };
        }

        // Sonde 2 : accroche sur le flanc vertical d'une poutre ou le rebord du banc
        const sideOrig = vAddScaled(idealPt, originNorm, -0.038 * effScale);
        const sideAim = vAddScaled(originPos, originNorm, -0.048 * effScale);
        const sideVec = vSub(sideAim, sideOrig);
        const sideLen = Math.hypot(sideVec[0], sideVec[1], sideVec[2]);
        if (sideLen > 1e-4) {
          const h2 = Snap.raycastSurfaces(sc, sideOrig, [sideVec[0] / sideLen, sideVec[1] / sideLen, sideVec[2] / sideLen], reach * 1.15);
          if (acceptGrip(h2, -0.38)) {
            return { pos: h2.point.slice(), normal: vNorm(h2.normal), wallIdx: findNearestWallIdx(h2.point) };
          }
        }

        // Sonde 3 : prises rapprochées sur le dessus de la poutre / assise du banc (0.62 et 0.38 * reach)
        const shrinkFactors = [0.62, 0.38];
        for (let fi = 0; fi < shrinkFactors.length; fi++) {
          const f = shrinkFactors[fi];
          const nearPt = [
            originPos[0] + (idealPt[0] - originPos[0]) * f,
            originPos[1] + (idealPt[1] - originPos[1]) * f,
            originPos[2] + (idealPt[2] - originPos[2]) * f
          ];
          const h3 = Snap.snapToSurface(sc, nearPt, originNorm, Math.max(0.12, 0.18 * effScale), {
            upLift: Math.max(0.05, 0.08 * effScale),
            forwardDir: dir,
            probeDist: 0.06 * effScale,
            probeHeight: 0.025 * effScale,
            maxAttachDrop: 0.09 * effScale,
            wrapUnder: true,
            cameraPos: refCam,
            cameraFacingOnly: true,
            minCamDot: -0.34
          });
          if (acceptGrip(h3, -0.34)) {
            return { pos: h3.point.slice(), normal: vNorm(h3.normal), wallIdx: findNearestWallIdx(h3.point) };
          }
        }

        // Sonde 4 : rayon oblique court depuis la tête (jamais vers le mur lointain)
        if (headPosOpt) {
          const range = Math.min(0.40, Math.max(0.24, 0.42 * effScale));
          const aim1 = vAddScaled(idealPt, originNorm, -0.08 * effScale);
          const rDir1 = vNorm(vSub(aim1, headPosOpt));
          const rHit1 = Snap.raycastSurfaces(sc, headPosOpt, rDir1, range);
          if (acceptGrip(rHit1, -0.25)) {
            return { pos: rHit1.point.slice(), normal: vNorm(rHit1.normal), wallIdx: findNearestWallIdx(rHit1.point) };
          }
          const aim2 = [
            originPos[0] * 0.45 + idealPt[0] * 0.55 - originNorm[0] * 0.10 * effScale,
            originPos[1] * 0.45 + idealPt[1] * 0.55 - originNorm[1] * 0.10 * effScale,
            originPos[2] * 0.45 + idealPt[2] * 0.55 - originNorm[2] * 0.10 * effScale
          ];
          const rDir2 = vNorm(vSub(aim2, headPosOpt));
          const rHit2 = Snap.raycastSurfaces(sc, headPosOpt, rDir2, range);
          if (acceptGrip(rHit2, -0.25)) {
            return { pos: rHit2.point.slice(), normal: vNorm(rHit2.normal), wallIdx: findNearestWallIdx(rHit2.point) };
          }
        }

        // Fallback continu (zéro flottement / zéro saut vers le vide ou un mur lointain)
        if (prevFootOpt && Array.isArray(prevFootOpt.pos)) {
          const prevDist = Math.hypot(
            prevFootOpt.pos[0] - originPos[0],
            prevFootOpt.pos[1] - originPos[1],
            prevFootOpt.pos[2] - originPos[2]
          );
          if (prevDist <= reach * 1.65) {
            return {
              pos: prevFootOpt.pos.slice(),
              normal: Array.isArray(prevFootOpt.normal) ? vNorm(prevFootOpt.normal) : originNorm.slice(),
              wallIdx: findNearestWallIdx(prevFootOpt.pos)
            };
          }
        }
        const tucked = vAddScaled(originPos, dir, 0.048 * effScale);
        const safeFallback = Array.isArray(planes) && planes.length > 0 ? clampInsidePlanes(tucked, planes) : tucked;
        return { pos: safeFallback, normal: originNorm.slice(), wallIdx: originWall | 0 };
      }
      const mv = vSub(idealPt, originPos);
      const res = walkOnRoom(originPos, originWall | 0, dir, mv, planes, cfgAllowRoof());
      return { pos: res.pos, normal: res.normal, wallIdx: res.wallIdx };
    }

    function ensureOctopusState(c, forceRebuild) {
      const lz = ensureLizardState(c, false);
      if (!c.octopus || forceRebuild || c.octopus.traitsSeed !== c.seed || c.octopus.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildOctopusTraits(c.seed, Boolean(c.isLocalEuBot));
        const effScale = traits.baseScale * getEffectiveSize(c) * clamp(Number(params.octopusScale) || 1.0, 0.35, 2.5);
        const hoverH = 0.095 * effScale;
        const nrm = vNorm(lz.normal || [0, 1, 0]);
        const fwd = vNorm(projectToPlane(lz.forward || [0, 0, -1], nrm));
        const right = vNorm(vCross(fwd, nrm));
        const headPos = vAddScaled(lz.pos, nrm, hoverH);
        const ocRelief = octopusUsesReliefWalk(c);
        const reach = 0.165 * effScale;
        const tentacles = [];
        for (let t = 0; t < OCTOPUS_TENTACLE_COUNT; t++) {
          const ang = (t * Math.PI * 2.0) / OCTOPUS_TENTACLE_COUNT;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const radial = vNorm([
            fwd[0] * ca + right[0] * sa,
            fwd[1] * ca + right[1] * sa,
            fwd[2] * ca + right[2] * sa
          ]);
          const ideal = vAddScaled(lz.pos, radial, reach);
          const snapped = snapOctopusSurfaceTarget(lz.pos, nrm, lz.wallIdx, radial, ideal, effScale, headPos, ocRelief);
          tentacles.push({
            idx: t,
            angleOffset: ang,
            noiseSeed: t * 1.37 + (c.seed % 19) * 0.17,
            rootPos: headPos.slice(),
            footPos: snapped.pos.slice(),
            footNormal: snapped.normal.slice(),
            idealPos: snapped.pos.slice(),
            idealNormal: snapped.normal.slice(),
            isStepping: false,
            stepT: 0.0,
            startPos: snapped.pos.slice(),
            startNormal: snapped.normal.slice(),
            targetPos: snapped.pos.slice(),
            targetNormal: snapped.normal.slice(),
            segments: new Array(9).fill(null).map(() => snapped.pos.slice()),
            segNormals: new Array(9).fill(null).map(() => snapped.normal.slice()),
            liftVec: [0, 0, 0]
          });
        }
        c.octopus = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          isMono: Boolean(c.monochrome),
          traits,
          phase: c.swimPhase || 0.0,
          smoothPos: lz.pos.slice(),
          smoothNormal: nrm.slice(),
          smoothForward: fwd.slice(),
          headPos,
          camPos: headPos.slice(),
          camNormal: nrm.slice(),
          camForward: fwd.slice(),
          visOffset: [0, 0, 0],
          velVec: [0, 0, 0],
          tentacles,
          lastSurfaceRelief: ocRelief && isReliefWalkActive(true),
          lastResnapAll: false
        };
      }
      c.octopus.isMono = Boolean(c.monochrome);
      return c.octopus;
    }

    function updateOctopusEntity(c, dt, scfg) {
      const lz = ensureLizardState(c, false);
      const oc = ensureOctopusState(c, false);
      const safeDt = Math.min(Math.max(dt, 0.0), 0.06);
      const effScale = getEffectiveOctopusScale(oc);
      const tr = oc.traits;
      const ocRelief = octopusUsesReliefWalk(c);
      const reliefNow = ocRelief && isReliefWalkActive(true);
      const forceResnap = Boolean(oc.lastSurfaceRelief !== reliefNow || oc.lastResnapAll);
      oc.lastSurfaceRelief = reliefNow;
      oc.lastResnapAll = false;

      const rawFwd = vNorm(projectToPlane(lz.forward || [0, 0, -1], lz.normal));
      const spd = lz.linSpeed || 0.0;
      const swingBoost = (c.swing && c.swingEnv > 0.01) ? c.swingEnv : 0.0;
      oc.phase += safeDt * (2.6 * tr.wobbleSpeed + spd * 4.5 + swingBoost * 7.0);

      if (!Array.isArray(oc.smoothPos)) oc.smoothPos = lz.pos.slice();
      if (!Array.isArray(oc.smoothForward)) oc.smoothForward = rawFwd.slice();
      if (!Array.isArray(oc.camNormal)) oc.camNormal = oc.smoothNormal.slice();
      if (!Array.isArray(oc.camForward)) oc.camForward = oc.smoothForward.slice();
      if (!Array.isArray(oc.camPos)) oc.camPos = oc.headPos.slice();

      // Normale douce pondérée fortement sur la surface sous le corps + ventouses posées uniquement (coupe l'oscillation sur arêtes)
      let nx = lz.normal[0] * 2.4, ny = lz.normal[1] * 2.4, nz = lz.normal[2] * 2.4;
      for (let t = 0; t < oc.tentacles.length; t++) {
        const tent = oc.tentacles[t];
        if (tent.isStepping) continue;
        const tn = tent.footNormal;
        nx += tn[0] * 0.22;
        ny += tn[1] * 0.22;
        nz += tn[2] * 0.22;
      }
      const tgtNorm = vNorm([nx, ny, nz]);
      const hoverH = 0.095 * effScale;
      const posGap = Math.hypot(
        lz.pos[0] - oc.smoothPos[0],
        lz.pos[1] - oc.smoothPos[1],
        lz.pos[2] - oc.smoothPos[2]
      );
      const roughHeadGap = Math.hypot(
        lz.pos[0] + tgtNorm[0] * hoverH - oc.headPos[0],
        lz.pos[1] + tgtNorm[1] * hoverH - oc.headPos[1],
        lz.pos[2] + tgtNorm[2] * hoverH - oc.headPos[2]
      );
      const doHardResnap = Boolean(forceResnap || posGap > 0.35 || roughHeadGap > 0.35);

      if (doHardResnap) {
        oc.smoothPos = lz.pos.slice();
        oc.smoothNormal = tgtNorm.slice();
        let hFwd = projectToPlane(rawFwd, oc.smoothNormal);
        oc.smoothForward = Math.hypot(hFwd[0], hFwd[1], hFwd[2]) > 1e-4 ? vNorm(hFwd) : buildAnyTangent(oc.smoothNormal);
        oc.camNormal = oc.smoothNormal.slice();
        oc.camForward = oc.smoothForward.slice();
        oc.camPos = vAddScaled(oc.smoothPos, oc.camNormal, hoverH);
        if (!Array.isArray(oc.visOffset)) oc.visOffset = [0, 0, 0];
        else { oc.visOffset[0] = 0.0; oc.visOffset[1] = 0.0; oc.visOffset[2] = 0.0; }
      } else {
        const aPos = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 9.0);
        oc.smoothPos[0] += (lz.pos[0] - oc.smoothPos[0]) * aPos;
        oc.smoothPos[1] += (lz.pos[1] - oc.smoothPos[1]) * aPos;
        oc.smoothPos[2] += (lz.pos[2] - oc.smoothPos[2]) * aPos;

        const aNorm = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 5.2);
        oc.smoothNormal = slerpUnitVec3(oc.smoothNormal, tgtNorm, aNorm);

        let tgtFwd = projectToPlane(rawFwd, oc.smoothNormal);
        tgtFwd = Math.hypot(tgtFwd[0], tgtFwd[1], tgtFwd[2]) > 1e-4 ? vNorm(tgtFwd) : buildAnyTangent(oc.smoothNormal);
        const aFwd = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 7.2);
        let nextFwd = slerpUnitVec3(oc.smoothForward, tgtFwd, aFwd);
        nextFwd = projectToPlane(nextFwd, oc.smoothNormal);
        oc.smoothForward = Math.hypot(nextFwd[0], nextFwd[1], nextFwd[2]) > 1e-4 ? vNorm(nextFwd) : buildAnyTangent(oc.smoothNormal);
      }

      const fwd = oc.smoothForward;
      const right = vNorm(vCross(fwd, oc.smoothNormal));
      const bob = Math.sin(oc.phase * 1.4) * (0.011 * effScale) + swingBoost * 0.025 * effScale;
      const tiltFwd = clamp(spd * 0.045, 0.0, 0.026) * effScale;
      const targetHead = [
        oc.smoothPos[0] + oc.smoothNormal[0] * (hoverH + bob) + fwd[0] * tiltFwd,
        oc.smoothPos[1] + oc.smoothNormal[1] * (hoverH + bob) + fwd[1] * tiltFwd,
        oc.smoothPos[2] + oc.smoothNormal[2] * (hoverH + bob) + fwd[2] * tiltFwd
      ];
      if (!Array.isArray(oc.visOffset)) oc.visOffset = [0, 0, 0];
      const scRelVis = reliefNow && window.H2SurfaceSnap ? getReliefSceneContext(true) : null;
      const refCamVis = scRelVis ? getReliefCameraRefPos() : null;
      let tOffX = 0.0, tOffY = 0.0, tOffZ = 0.0;
      if (scRelVis && refCamVis) {
        const toCam = vSub(refCamVis, targetHead);
        const toCamLen = Math.hypot(toCam[0], toCam[1], toCam[2]);
        if (toCamLen > 1e-3) {
          const camDir = [toCam[0] / toCamLen, toCam[1] / toCamLen, toCam[2] / toCamLen];
          const visHit = window.H2SurfaceSnap.raycastSurfaces(scRelVis, targetHead, camDir, Math.min(toCamLen, 0.20 * effScale));
          if (visHit && visHit.hit && visHit.dist < 0.16 * effScale) {
            const pushLen = clamp((0.16 * effScale - visHit.dist) * 0.55 + 0.018 * effScale, 0.0, 0.065 * effScale);
            const pushDir = vNorm([
              visHit.normal[0] * 0.55 + camDir[0] * 0.45,
              visHit.normal[1] * 0.55 + camDir[1] * 0.45,
              visHit.normal[2] * 0.55 + camDir[2] * 0.45
            ]);
            tOffX = pushDir[0] * pushLen;
            tOffY = pushDir[1] * pushLen;
            tOffZ = pushDir[2] * pushLen;
          }
        }
      }
      const aVis = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 6.5);
      oc.visOffset[0] += (tOffX - oc.visOffset[0]) * aVis;
      oc.visOffset[1] += (tOffY - oc.visOffset[1]) * aVis;
      oc.visOffset[2] += (tOffZ - oc.visOffset[2]) * aVis;
      const headGoal = [
        targetHead[0] + oc.visOffset[0],
        targetHead[1] + oc.visOffset[1],
        targetHead[2] + oc.visOffset[2]
      ];
      if (doHardResnap) {
        oc.headPos = headGoal.slice();
      } else {
        const aHead = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 8.5);
        oc.headPos[0] += (headGoal[0] - oc.headPos[0]) * aHead;
        oc.headPos[1] += (headGoal[1] - oc.headPos[1]) * aHead;
        oc.headPos[2] += (headGoal[2] - oc.headPos[2]) * aHead;

        // Ancre caméra dédiée découplée du bobbing et de visOffset (zéro boucle de rétroaction caméra <-> visOffset)
        const aCamN = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 3.0);
        oc.camNormal = slerpUnitVec3(oc.camNormal, oc.smoothNormal, aCamN);
        let tgtCamFwd = projectToPlane(oc.smoothForward, oc.camNormal);
        tgtCamFwd = Math.hypot(tgtCamFwd[0], tgtCamFwd[1], tgtCamFwd[2]) > 1e-4 ? vNorm(tgtCamFwd) : buildAnyTangent(oc.camNormal);
        const aCamF = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 3.6);
        let nextCamFwd = slerpUnitVec3(oc.camForward, tgtCamFwd, aCamF);
        nextCamFwd = projectToPlane(nextCamFwd, oc.camNormal);
        oc.camForward = Math.hypot(nextCamFwd[0], nextCamFwd[1], nextCamFwd[2]) > 1e-4 ? vNorm(nextCamFwd) : buildAnyTangent(oc.camNormal);
        const tgtCamPos = vAddScaled(oc.smoothPos, oc.camNormal, hoverH);
        const aCamPos = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 5.5);
        oc.camPos[0] += (tgtCamPos[0] - oc.camPos[0]) * aCamPos;
        oc.camPos[1] += (tgtCamPos[1] - oc.camPos[1]) * aCamPos;
        oc.camPos[2] += (tgtCamPos[2] - oc.camPos[2]) * aCamPos;
      }
      if (Array.isArray(planes) && planes.length > 0) {
        for (let pi = 0; pi < planes.length; pi++) {
          const pl = planes[pi];
          const sd = vDot(pl.normal, oc.headPos) - pl.d;
          if (sd < 0.02) {
            const push = 0.02 - sd;
            oc.headPos[0] += pl.normal[0] * push;
            oc.headPos[1] += pl.normal[1] * push;
            oc.headPos[2] += pl.normal[2] * push;
          }
        }
      }

      const reach = 0.165 * effScale;
      const headR = 0.056 * effScale;
      const headH = 0.072 * effScale;
      const stepDur = clamp(0.20 / Math.max(0.35, params.speed * (0.65 + spd * 1.3)), 0.08, 0.34);
      const stepHeight = (0.058 + swingBoost * 0.03) * effScale;
      const lead = stepDur * 0.55 * spd;
      const maxSimultaneous = 3;
      let steppingCount = 0;

      for (let t = 0; t < oc.tentacles.length; t++) {
        const tent = oc.tentacles[t];
        const swAng = tent.angleOffset + Math.sin(oc.phase * 0.55 + tent.noiseSeed) * (0.10 + swingBoost * 0.35);
        const ca = Math.cos(swAng), sa = Math.sin(swAng);
        const radial = vNorm([
          fwd[0] * ca + right[0] * sa,
          fwd[1] * ca + right[1] * sa,
          fwd[2] * ca + right[2] * sa
        ]);
        tent.rootPos = [
          oc.headPos[0] + radial[0] * (headR * 0.78) - oc.smoothNormal[0] * (headH * 0.22),
          oc.headPos[1] + radial[1] * (headR * 0.78) - oc.smoothNormal[1] * (headH * 0.22),
          oc.headPos[2] + radial[2] * (headR * 0.78) - oc.smoothNormal[2] * (headH * 0.22)
        ];
        const idealRaw = [
          oc.smoothPos[0] + radial[0] * reach + fwd[0] * lead,
          oc.smoothPos[1] + radial[1] * reach + fwd[1] * lead,
          oc.smoothPos[2] + radial[2] * reach + fwd[2] * lead
        ];
        const snapped = snapOctopusSurfaceTarget(
          oc.smoothPos,
          oc.smoothNormal,
          lz.wallIdx,
          radial,
          idealRaw,
          effScale,
          oc.headPos,
          ocRelief,
          { pos: tent.footPos, normal: tent.footNormal }
        );
        // Filtre anti-oscillation sur arêtes de poutre/banc quand le poulpe est presque immobile
        const prevIdeal = tent.idealPos;
        const idealJump = prevIdeal
          ? Math.hypot(snapped.pos[0] - prevIdeal[0], snapped.pos[1] - prevIdeal[1], snapped.pos[2] - prevIdeal[2])
          : 0.0;
        const prevIdealDist = prevIdeal
          ? Math.hypot(prevIdeal[0] - oc.smoothPos[0], prevIdeal[1] - oc.smoothPos[1], prevIdeal[2] - oc.smoothPos[2])
          : Infinity;
        if (!doHardResnap && prevIdeal && spd < 0.18 && idealJump > 0.085 * effScale && prevIdealDist < reach * 1.55) {
          // Conserver la prise précédente stable pour éviter le clignotement entre 2 faces
        } else {
          tent.idealPos = snapped.pos;
          tent.idealNormal = snapped.normal;
        }

        if (doHardResnap) {
          tent.isStepping = false;
          tent.stepT = 0.0;
          tent.stepDurMul = 1.0;
          tent.footPos = tent.idealPos.slice();
          tent.footNormal = tent.idealNormal.slice();
        } else if (tent.isStepping) {
          if (tent.stepT < 0.45) {
            const tgtJump = Math.hypot(
              tent.idealPos[0] - tent.targetPos[0],
              tent.idealPos[1] - tent.targetPos[1],
              tent.idealPos[2] - tent.targetPos[2]
            );
            if (tgtJump <= 0.10 * effScale) {
              const aTgt = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 12.0);
              tent.targetPos[0] += (tent.idealPos[0] - tent.targetPos[0]) * aTgt;
              tent.targetPos[1] += (tent.idealPos[1] - tent.targetPos[1]) * aTgt;
              tent.targetPos[2] += (tent.idealPos[2] - tent.targetPos[2]) * aTgt;
              tent.targetNormal = vNorm([
                tent.targetNormal[0] + (tent.idealNormal[0] - tent.targetNormal[0]) * aTgt,
                tent.targetNormal[1] + (tent.idealNormal[1] - tent.targetNormal[1]) * aTgt,
                tent.targetNormal[2] + (tent.idealNormal[2] - tent.targetNormal[2]) * aTgt
              ]);
            }
          }
          const stepChord = Math.hypot(
            tent.targetPos[0] - tent.startPos[0],
            tent.targetPos[1] - tent.startPos[1],
            tent.targetPos[2] - tent.startPos[2]
          );
          const effStepDur = Math.max(
            0.20,
            stepDur * (tent.stepDurMul || 1.0),
            stepChord / Math.max(0.85, 1.30 * effScale)
          );
          tent.stepT += safeDt / effStepDur;
          if (tent.stepT >= 1.0) {
            tent.isStepping = false;
            tent.stepT = 0.0;
            tent.stepDurMul = 1.0;
            tent.footPos = tent.targetPos.slice();
            tent.footNormal = tent.targetNormal.slice();
          } else {
            steppingCount++;
            const sp = tent.stepT * tent.stepT * (3.0 - 2.0 * tent.stepT);
            const arc = Math.sin(tent.stepT * Math.PI) * stepHeight;
            const wArc = Math.sin(sp * Math.PI) * 0.85;
            const nBlend = vNorm([
              tent.startNormal[0] * (1.0 - sp) + tent.targetNormal[0] * sp + oc.smoothNormal[0] * wArc,
              tent.startNormal[1] * (1.0 - sp) + tent.targetNormal[1] * sp + oc.smoothNormal[1] * wArc,
              tent.startNormal[2] * (1.0 - sp) + tent.targetNormal[2] * sp + oc.smoothNormal[2] * wArc
            ]);
            // Direction d'arche purement continue le long de smoothNormal (zéro bascule sur normales opposées)
            tent.footPos = [
              tent.startPos[0] + (tent.targetPos[0] - tent.startPos[0]) * sp + oc.smoothNormal[0] * arc,
              tent.startPos[1] + (tent.targetPos[1] - tent.startPos[1]) * sp + oc.smoothNormal[1] * arc,
              tent.startPos[2] + (tent.targetPos[2] - tent.startPos[2]) * sp + oc.smoothNormal[2] * arc
            ];
            tent.footNormal = nBlend;
          }
        }
      }

      // Déclencher les pas adaptatifs (tentacules les plus étirés en premier, pas rapide fluide sans téléportation)
      while (steppingCount < maxSimultaneous + 1) {
        let bestT = null;
        let maxErr = 0.0;
        let bestFast = false;
        const thresh = reach * (swingBoost > 0.1 ? 0.25 : 0.42);
        for (let t = 0; t < oc.tentacles.length; t++) {
          const tent = oc.tentacles[t];
          if (tent.isStepping) continue;
          const err = Math.hypot(
            tent.footPos[0] - tent.idealPos[0],
            tent.footPos[1] - tent.idealPos[1],
            tent.footPos[2] - tent.idealPos[2]
          );
          if (err > reach * 5.0) {
            tent.footPos = tent.idealPos.slice();
            tent.footNormal = tent.idealNormal.slice();
            continue;
          }
          if (steppingCount >= maxSimultaneous && err <= reach * 1.55) continue;
          if (err > thresh && err > maxErr) {
            maxErr = err;
            bestT = tent;
            bestFast = err > reach * 1.75;
          }
        }
        if (!bestT) break;
        bestT.isStepping = true;
        bestT.stepT = 0.0;
        bestT.stepDurMul = bestFast ? 0.85 : 1.0;
        bestT.startPos = bestT.footPos.slice();
        bestT.startNormal = bestT.footNormal.slice();
        bestT.targetPos = bestT.idealPos.slice();
        bestT.targetNormal = bestT.idealNormal.slice();
        steppingCount++;
      }

      // Courbes de Bézier cubiques des 8 tentacules + contournement anti-clipping sur arêtes saillantes
      const waveAmp = (0.010 + swingBoost * 0.014) * effScale;
      const scRel = reliefNow && window.H2SurfaceSnap ? getReliefSceneContext(true) : null;
      const footLift = 0.006 * effScale;
      for (let t = 0; t < oc.tentacles.length; t++) {
        const tent = oc.tentacles[t];
        const p0 = tent.rootPos;
        const p3 = vAddScaled(tent.footPos, tent.footNormal, footLift);
        const rOut = vNorm(vSub(p0, oc.headPos));
        const t0Dir = vNorm([
          rOut[0] * 0.72 - oc.smoothNormal[0] * 0.28,
          rOut[1] * 0.72 - oc.smoothNormal[1] * 0.28,
          rOut[2] * 0.72 - oc.smoothNormal[2] * 0.28
        ]);
        let p1 = vAddScaled(p0, t0Dir, reach * 0.48);
        let p2 = vAddScaled(p3, tent.footNormal, reach * 0.40);

        let lx = 0.0, ly = 0.0, lzLift = 0.0;
        if (scRel) {
          const chord = vSub(p3, p0);
          const chordLen = Math.hypot(chord[0], chord[1], chord[2]);
          if (chordLen > 0.03) {
            const cDir = [chord[0] / chordLen, chord[1] / chordLen, chord[2] / chordLen];
            const blockHit = window.H2SurfaceSnap.raycastSurfaces(scRel, p0, cDir, chordLen * 0.90);
            if (blockHit && blockHit.hit && blockHit.dist > 0.012 && blockHit.dist < chordLen * 0.88) {
              const liftAmt = Math.max(0.055 * effScale, (chordLen * 0.5 - blockHit.dist) * 0.35 + 0.045 * effScale);
              const liftDir = vNorm([
                blockHit.normal[0] + oc.smoothNormal[0] * 0.55,
                blockHit.normal[1] + oc.smoothNormal[1] * 0.55,
                blockHit.normal[2] + oc.smoothNormal[2] * 0.55
              ]);
              lx = liftDir[0] * liftAmt;
              ly = liftDir[1] * liftAmt;
              lzLift = liftDir[2] * liftAmt;
            } else {
              const midPt = [
                (p0[0] + p3[0]) * 0.5,
                (p0[1] + p3[1]) * 0.5,
                (p0[2] + p3[2]) * 0.5
              ];
              const mOrig = vAddScaled(midPt, oc.smoothNormal, 0.04 * effScale);
              const mHit = window.H2SurfaceSnap.raycastSurfaces(scRel, mOrig, [-oc.smoothNormal[0], -oc.smoothNormal[1], -oc.smoothNormal[2]], 0.042 * effScale);
              if (mHit && mHit.hit && mHit.dist < 0.038 * effScale) {
                const liftMid = (0.044 * effScale - mHit.dist) + 0.018 * effScale;
                lx = oc.smoothNormal[0] * liftMid;
                ly = oc.smoothNormal[1] * liftMid;
                lzLift = oc.smoothNormal[2] * liftMid;
              }
            }
          }
        }
        if (!Array.isArray(tent.liftVec)) tent.liftVec = [lx, ly, lzLift];
        else if (doHardResnap) {
          tent.liftVec[0] = lx; tent.liftVec[1] = ly; tent.liftVec[2] = lzLift;
        } else {
          const aLift = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 8.5);
          tent.liftVec[0] += (lx - tent.liftVec[0]) * aLift;
          tent.liftVec[1] += (ly - tent.liftVec[1]) * aLift;
          tent.liftVec[2] += (lzLift - tent.liftVec[2]) * aLift;
        }
        p1 = [p1[0] + tent.liftVec[0], p1[1] + tent.liftVec[1], p1[2] + tent.liftVec[2]];
        p2 = [p2[0] + tent.liftVec[0], p2[1] + tent.liftVec[1], p2[2] + tent.liftVec[2]];

        let binorm = vCross(vSub(p3, p0), oc.smoothNormal);
        if (Math.hypot(binorm[0], binorm[1], binorm[2]) < 1e-4) {
          binorm = right;
        } else {
          binorm = vNorm(binorm);
        }

        const nSeg = tent.segments.length - 1;
        for (let s = 0; s <= nSeg; s++) {
          const u = s / nSeg;
          const inv = 1.0 - u;
          const b0 = inv * inv * inv;
          const b1 = 3.0 * inv * inv * u;
          const b2 = 3.0 * inv * u * u;
          const b3 = u * u * u;
          const bx = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
          const by = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
          const bz = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
          const ph = oc.phase * 1.45 + u * 4.4 + tent.noiseSeed;
          const wFac = Math.sin(u * Math.PI) * waveAmp;
          const wLat = Math.sin(ph) * wFac;
          const wUp = (0.5 + 0.5 * Math.cos(ph * 0.82)) * wFac * 0.45;
          tent.segments[s] = [
            bx + binorm[0] * wLat + oc.smoothNormal[0] * wUp,
            by + binorm[1] * wLat + oc.smoothNormal[1] * wUp,
            bz + binorm[2] * wLat + oc.smoothNormal[2] * wUp
          ];
          tent.segNormals[s] = vNorm([
            oc.smoothNormal[0] * (1.0 - u) + tent.footNormal[0] * u,
            oc.smoothNormal[1] * (1.0 - u) + tent.footNormal[1] * u,
            oc.smoothNormal[2] * (1.0 - u) + tent.footNormal[2] * u
          ]);
        }
      }
    }

    const ocTriPool = [];
    const ocTrisActive = [];

    function drawOctopusCreature3D(c, scfg, popScale, alphaMul, forMorphCapture) {
      const lz = ensureLizardState(c, false);
      const oc = ensureOctopusState(c, false);
      const tr = oc.traits;
      const mono = Boolean(c.monochrome);
      const bodyCol = mono ? [0.88, 0.90, 0.94] : tr.bodyRgb;
      const bellyCol = mono ? [0.68, 0.72, 0.78] : tr.bellyRgb;
      const suckerCol = mono ? [1.0, 1.0, 1.0] : tr.suckerRgb;

      const effScale = getEffectiveOctopusScale(oc) * popScale;
      const nrm = vNorm(oc.smoothNormal || lz.normal || [0, 1, 0]);
      const fwd = vNorm(projectToPlane(oc.smoothForward || lz.forward || [0, 0, -1], nrm));
      const right = vNorm(vCross(fwd, nrm));
      const headC = oc.headPos || vAddScaled(lz.pos, nrm, 0.088 * effScale);
      const headR = 0.056 * effScale;
      const headH = 0.072 * effScale;
      const camPose = (activeCamera && typeof activeCamera.getEffectivePose === "function")
        ? activeCamera.getEffectivePose()
        : null;
      const camPos = (camPose && Array.isArray(camPose.position)) ? camPose.position : [0, 0.6, 0];
      const isRemoteOc = c !== localPlayer;
      const distToCam = Number.isFinite(c._camDist)
        ? c._camDist
        : Math.hypot(headC[0] - camPos[0], headC[1] - camPos[1], headC[2] - camPos[2]);
      const ocLowLod = !forMorphCapture && (IS_MOBILE ? (isRemoteOc || currentCrowdCount > 12 || distToCam > 2.0) : (isRemoteOc && (currentCrowdCount > 12 || distToCam > 2.0)));
      const ocSkipSort = !forMorphCapture && (IS_MOBILE ? isRemoteOc : (isRemoteOc && (currentCrowdCount > 10 || distToCam > 1.8)));
      let ocTriCount = 0;
      if (!ocSkipSort) ocTrisActive.length = 0;

      function pushOcTri(pA, pB, pC, r, g, b, al, bias) {
        if (ocSkipSort) {
          emitter.tri(pA, pB, pC, r, g, b, al);
          return;
        }
        const bVal = bias || 0.0;
        const cx = (pA[0] + pB[0] + pC[0]) / 3.0;
        const cy = (pA[1] + pB[1] + pC[1]) / 3.0;
        const cz = (pA[2] + pB[2] + pC[2]) / 3.0;
        const dist = Math.hypot(cx - camPos[0], cy - camPos[1], cz - camPos[2]) + bVal;
        let slot = ocTriPool[ocTriCount];
        if (!slot) {
          slot = { pA: [0, 0, 0], pB: [0, 0, 0], pC: [0, 0, 0], r: 0, g: 0, b: 0, al: 0, dist: 0, bias: 0 };
          ocTriPool[ocTriCount] = slot;
        }
        slot.pA[0] = pA[0]; slot.pA[1] = pA[1]; slot.pA[2] = pA[2];
        slot.pB[0] = pB[0]; slot.pB[1] = pB[1]; slot.pB[2] = pB[2];
        slot.pC[0] = pC[0]; slot.pC[1] = pC[1]; slot.pC[2] = pC[2];
        slot.r = r; slot.g = g; slot.b = b; slot.al = al;
        slot.dist = dist; slot.bias = bVal;
        ocTrisActive.push(slot);
        ocTriCount++;
      }

      function pushOcQuad(p0, p1, p2, p3, r, g, b, al, bias) {
        pushOcTri(p0, p1, p2, r, g, b, al, bias);
        pushOcTri(p0, p2, p3, r, g, b, al, bias);
      }

      function emitOcDisk(center, normal, rad, r, g, b, al, segs, bias) {
        let tan = projectToPlane(fwd, normal);
        if (Math.hypot(tan[0], tan[1], tan[2]) < 1e-4) tan = buildAnyTangent(normal);
        else tan = vNorm(tan);
        const bit = vNorm(vCross(normal, tan));
        const n = segs || 8;
        for (let i = 0; i < n; i++) {
          const a0 = (i * Math.PI * 2.0) / n;
          const a1 = ((i + 1) * Math.PI * 2.0) / n;
          const p0 = [
            center[0] + (tan[0] * Math.cos(a0) + bit[0] * Math.sin(a0)) * rad,
            center[1] + (tan[1] * Math.cos(a0) + bit[1] * Math.sin(a0)) * rad,
            center[2] + (tan[2] * Math.cos(a0) + bit[2] * Math.sin(a0)) * rad
          ];
          const p1 = [
            center[0] + (tan[0] * Math.cos(a1) + bit[0] * Math.sin(a1)) * rad,
            center[1] + (tan[1] * Math.cos(a1) + bit[1] * Math.sin(a1)) * rad,
            center[2] + (tan[2] * Math.cos(a1) + bit[2] * Math.sin(a1)) * rad
          ];
          pushOcTri(center, p0, p1, r, g, b, al, bias);
        }
      }

      function emitOcDome() {
        // 1. Manteau 3D du poulpe (dôme organique souple)
        const latRings = ocLowLod ? 3 : (IS_MOBILE ? 4 : 5);
        const lonSegs = ocLowLod ? 6 : (IS_MOBILE ? 8 : 10);
        const pulse = 1.0 + Math.sin(oc.phase * 1.4) * 0.05;
        for (let i = 0; i < latRings; i++) {
          const th0 = (i / latRings) * (Math.PI * 0.5);
          const th1 = ((i + 1) / latRings) * (Math.PI * 0.5);
          const z0 = Math.sin(th0) * headH;
          const z1 = Math.sin(th1) * headH;
          const r0 = Math.cos(th0) * headR * pulse;
          const r1 = Math.cos(th1) * headR * pulse;
          const shade = 0.78 + 0.22 * Math.sin((th0 + th1) * 0.5);
          const cr = clamp((bodyCol[0] * (1.0 - Math.sin(th0) * 0.16) + suckerCol[0] * Math.sin(th0) * 0.10) * shade, 0, 1);
          const cg = clamp((bodyCol[1] * (1.0 - Math.sin(th0) * 0.16) + suckerCol[1] * Math.sin(th0) * 0.10) * shade, 0, 1);
          const cb = clamp((bodyCol[2] * (1.0 - Math.sin(th0) * 0.16) + suckerCol[2] * Math.sin(th0) * 0.10) * shade, 0, 1);
          for (let j = 0; j < lonSegs; j++) {
            const ph0 = (j / lonSegs) * Math.PI * 2.0;
            const ph1 = ((j + 1) / lonSegs) * Math.PI * 2.0;
            const c0 = Math.cos(ph0), s0 = Math.sin(ph0);
            const c1 = Math.cos(ph1), s1 = Math.sin(ph1);
            const v00 = [headC[0] + (fwd[0] * c0 + right[0] * s0) * r0 + nrm[0] * z0, headC[1] + (fwd[1] * c0 + right[1] * s0) * r0 + nrm[1] * z0, headC[2] + (fwd[2] * c0 + right[2] * s0) * r0 + nrm[2] * z0];
            const v01 = [headC[0] + (fwd[0] * c1 + right[0] * s1) * r0 + nrm[0] * z0, headC[1] + (fwd[1] * c1 + right[1] * s1) * r0 + nrm[1] * z0, headC[2] + (fwd[2] * c1 + right[2] * s1) * r0 + nrm[2] * z0];
            const v10 = [headC[0] + (fwd[0] * c0 + right[0] * s0) * r1 + nrm[0] * z1, headC[1] + (fwd[1] * c0 + right[1] * s0) * r1 + nrm[1] * z1, headC[2] + (fwd[2] * c0 + right[2] * s0) * r1 + nrm[2] * z1];
            const v11 = [headC[0] + (fwd[0] * c1 + right[0] * s1) * r1 + nrm[0] * z1, headC[1] + (fwd[1] * c1 + right[1] * s1) * r1 + nrm[1] * z1, headC[2] + (fwd[2] * c1 + right[2] * s1) * r1 + nrm[2] * z1];
            pushOcQuad(v00, v01, v11, v10, cr, cg, cb, alphaMul, 0.0);
          }
        }
        emitOcDisk(headC, [-nrm[0], -nrm[1], -nrm[2]], headR * 0.90, bellyCol[0], bellyCol[1], bellyCol[2], alphaMul, ocLowLod ? 6 : (IS_MOBILE ? 6 : 10), 0.0);
      }

      function emitOcEyes() {
        // 2. Deux grands yeux orientés vers l'avant
        const eyeH = headH * 0.44;
        const eyeFwd = headR * 0.88;
        const eyeLat = headR * 0.42;
        const scR = headR * 0.24;
        const puR = scR * 0.54;
        for (let side = -1; side <= 1; side += 2) {
          const ec = [
            headC[0] + fwd[0] * eyeFwd + right[0] * (eyeLat * side) + nrm[0] * eyeH,
            headC[1] + fwd[1] * eyeFwd + right[1] * (eyeLat * side) + nrm[1] * eyeH,
            headC[2] + fwd[2] * eyeFwd + right[2] * (eyeLat * side) + nrm[2] * eyeH
          ];
          const en = vNorm([
            fwd[0] * 0.78 + right[0] * (0.34 * side) + nrm[0] * 0.32,
            fwd[1] * 0.78 + right[1] * (0.34 * side) + nrm[1] * 0.32,
            fwd[2] * 0.78 + right[2] * (0.34 * side) + nrm[2] * 0.32
          ]);
          const eyeFacesCam = vDot(en, vSub(camPos, ec)) > -0.10;
          emitOcDisk(ec, en, scR, 0.98, 0.99, 1.0, alphaMul, ocLowLod ? 5 : (IS_MOBILE ? 6 : 8), eyeFacesCam ? -0.008 * effScale : 0.004 * effScale);
          const pc = vAddScaled(vAddScaled(ec, fwd, scR * 0.16), en, 0.002);
          emitOcDisk(pc, en, puR, 0.05, 0.08, 0.12, alphaMul, ocLowLod ? 4 : (IS_MOBILE ? 5 : 6), eyeFacesCam ? -0.011 * effScale : 0.004 * effScale);
        }
      }

      function emitOcTentacles() {
        // 3. 8 tentacules en ruban 3D + ventouses posées sur les prises
        const baseW = 0.014 * effScale;
        const tipW = 0.004 * effScale;
        const tipSuckerR = 0.010 * effScale;
        const sStep = ocLowLod ? 2 : 1;
        for (let ti = 0; ti < oc.tentacles.length; ti++) {
          const tent = oc.tentacles[ti];
          const segs = tent.segments;
          const norms = tent.segNormals;
          if (!segs || segs.length < 2) continue;
          for (let s = 0; s < segs.length - 1; s += sStep) {
            const sNext = Math.min(s + sStep, segs.length - 1);
            const p0 = segs[s];
            const p1 = segs[sNext];
            const n0 = norms[s];
            const n1 = norms[sNext];
            const u0 = s / (segs.length - 1);
            const u1 = sNext / (segs.length - 1);
            const w0 = baseW + (tipW - baseW) * u0;
            const w1 = baseW + (tipW - baseW) * u1;
            const dP = vSub(p1, p0);
            const tan = Math.hypot(dP[0], dP[1], dP[2]) > 1e-4 ? vNorm(dP) : fwd;
            const lat0 = vNorm(vCross(tan, n0));
            const lat1 = vNorm(vCross(tan, n1));
            const topOff0 = w0 * 0.45;
            const topOff1 = w1 * 0.45;
            const botOff0 = w0 * 0.05;
            const botOff1 = w1 * 0.05;
            const v0L = [p0[0] - lat0[0] * w0 + n0[0] * topOff0, p0[1] - lat0[1] * w0 + n0[1] * topOff0, p0[2] - lat0[2] * w0 + n0[2] * topOff0];
            const v0R = [p0[0] + lat0[0] * w0 + n0[0] * topOff0, p0[1] + lat0[1] * w0 + n0[1] * topOff0, p0[2] + lat0[2] * w0 + n0[2] * topOff0];
            const v1L = [p1[0] - lat1[0] * w1 + n1[0] * topOff1, p1[1] - lat1[1] * w1 + n1[1] * topOff1, p1[2] - lat1[2] * w1 + n1[2] * topOff1];
            const v1R = [p1[0] + lat1[0] * w1 + n1[0] * topOff1, p1[1] + lat1[1] * w1 + n1[1] * topOff1, p1[2] + lat1[2] * w1 + n1[2] * topOff1];
            pushOcQuad(v0L, v0R, v1R, v1L, bodyCol[0], bodyCol[1], bodyCol[2], alphaMul, 0.0);

            const v0Lb = [p0[0] - lat0[0] * (w0 * 0.78) + n0[0] * botOff0, p0[1] - lat0[1] * (w0 * 0.78) + n0[1] * botOff0, p0[2] - lat0[2] * (w0 * 0.78) + n0[2] * botOff0];
            const v0Rb = [p0[0] + lat0[0] * (w0 * 0.78) + n0[0] * botOff0, p0[1] + lat0[1] * (w0 * 0.78) + n0[1] * botOff0, p0[2] + lat0[2] * (w0 * 0.78) + n0[2] * botOff0];
            const v1Lb = [p1[0] - lat1[0] * (w1 * 0.78) + n1[0] * botOff1, p1[1] - lat1[1] * (w1 * 0.78) + n1[1] * botOff1, p1[2] - lat1[2] * (w1 * 0.78) + n1[2] * botOff1];
            const v1Rb = [p1[0] + lat1[0] * (w1 * 0.78) + n1[0] * botOff1, p1[1] + lat1[1] * (w1 * 0.78) + n1[1] * botOff1, p1[2] + lat1[2] * (w1 * 0.78) + n1[2] * botOff1];
            pushOcQuad(v0Rb, v0Lb, v1Lb, v1Rb, bellyCol[0], bellyCol[1], bellyCol[2], alphaMul, 0.0);

            if (!ocLowLod && s % 2 === 1 && s < segs.length - 1) {
              const spC = vAddScaled(p0, n0, w0 * 0.04);
              emitOcDisk(spC, [-n0[0], -n0[1], -n0[2]], w0 * 0.62, suckerCol[0], suckerCol[1], suckerCol[2], alphaMul, 6, 0.0);
            }
          }
          const tipP = vAddScaled(tent.footPos, tent.footNormal, 0.0065 * effScale);
          const tipFacesCam = vDot(tent.footNormal, vSub(camPos, tipP)) > -0.05;
          emitOcDisk(tipP, tent.footNormal, tipSuckerR, suckerCol[0], suckerCol[1], suckerCol[2], alphaMul, ocLowLod ? 5 : (IS_MOBILE ? 6 : 8), 0.0);
          emitOcDisk(vAddScaled(tipP, tent.footNormal, 0.0018 * effScale), tent.footNormal, tipSuckerR * 0.42, bodyCol[0], bodyCol[1], bodyCol[2], alphaMul, ocLowLod ? 4 : (IS_MOBILE ? 5 : 6), tipFacesCam ? -0.0018 * effScale : 0.0018 * effScale);
        }
      }

      if (ocSkipSort) {
        emitOcTentacles();
        emitOcDome();
        emitOcEyes();
        return;
      }

      emitOcDome();
      emitOcEyes();
      emitOcTentacles();

      // Tri du plus loin au plus près de la caméra (car dynamicMeshes désactive depthWrite)
      // Désactivé lors de la capture de morphing pour garder des indices de facettes 100% stables
      if (!forMorphCapture) {
        ocTrisActive.sort((u, v) => v.dist - u.dist);
      } else {
        const keptBiases = [];
        for (let i = 0; i < ocTrisActive.length; i++) {
          if (ocTrisActive[i].al >= 0.45) keptBiases.push(ocTrisActive[i].bias);
        }
        if (keptBiases.length > 0) {
          lastCapturedOcBiases = new Float32Array(keptBiases);
        } else {
          lastCapturedOcBiases = new Float32Array(ocTrisActive.length);
          for (let i = 0; i < ocTrisActive.length; i++) lastCapturedOcBiases[i] = ocTrisActive[i].bias;
        }
      }
      for (let i = 0; i < ocTrisActive.length; i++) {
        const t = ocTrisActive[i];
        emitter.tri(t.pA, t.pB, t.pC, t.r, t.g, t.b, t.al);
      }
    }

    // =========================================================================
    // COUPAGE PAPIER (5e espèce : polygone RNG/dessiné extensible plaqué sur parois/reliefs/meshes)
    // =========================================================================
    function rdpSimplify2D(pts, eps) {
      if (!Array.isArray(pts) || pts.length <= 4) return pts ? pts.slice() : [];
      let maxD = 0.0;
      let splitIdx = -1;
      const a = pts[0];
      const b = pts[pts.length - 1];
      const abx = b.u - a.u;
      const aby = b.v - a.v;
      const abLen = Math.hypot(abx, aby);
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        const d = abLen > 1e-6
          ? Math.abs((p.u - a.u) * aby - (p.v - a.v) * abx) / abLen
          : Math.hypot(p.u - a.u, p.v - a.v);
        if (d > maxD) {
          maxD = d;
          splitIdx = i;
        }
      }
      if (maxD > eps && splitIdx > 0) {
        const left = rdpSimplify2D(pts.slice(0, splitIdx + 1), eps);
        const right = rdpSimplify2D(pts.slice(splitIdx), eps);
        return left.slice(0, -1).concat(right);
      }
      return [a, b];
    }

    function polySignedArea2D(pts) {
      let area2 = 0.0;
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        area2 += a.u * b.v - b.u * a.v;
      }
      return 0.5 * area2;
    }

    function segsProperlyIntersect2D(a, b, c, d) {
      const o1 = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
      const o2 = (b.u - a.u) * (d.v - a.v) - (b.v - a.v) * (d.u - a.u);
      const o3 = (d.u - c.u) * (a.v - c.v) - (d.v - c.v) * (a.u - c.u);
      const o4 = (d.u - c.u) * (b.v - c.v) - (d.v - c.v) * (b.u - c.u);
      return ((o1 > 1e-7 && o2 < -1e-7) || (o1 < -1e-7 && o2 > 1e-7)) &&
        ((o3 > 1e-7 && o4 < -1e-7) || (o3 < -1e-7 && o4 > 1e-7));
    }

    function unselfIntersectPolygon2D(rawPts) {
      if (!Array.isArray(rawPts) || rawPts.length < 3) return [];
      const pts = [];
      for (let i = 0; i < rawPts.length; i++) {
        const p = rawPts[i];
        const prev = pts.length > 0 ? pts[pts.length - 1] : null;
        if (!prev || Math.hypot(p.u - prev.u, p.v - prev.v) >= 0.015) {
          pts.push({ u: p.u, v: p.v });
        }
      }
      while (pts.length > 3 && Math.hypot(pts[0].u - pts[pts.length - 1].u, pts[0].v - pts[pts.length - 1].v) < 0.015) {
        pts.pop();
      }
      const n = pts.length;
      if (n < 4) return pts;
      for (let pass = 0; pass < 24; pass++) {
        let swapped = false;
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          for (let j = i + 2; j < n; j++) {
            if (i === 0 && j === n - 1) continue;
            const c = pts[j];
            const d = pts[(j + 1) % n];
            if (segsProperlyIntersect2D(a, b, c, d)) {
              let l = i + 1;
              let r = j;
              while (l < r) {
                const tmp = pts[l];
                pts[l] = pts[r];
                pts[r] = tmp;
                l++;
                r--;
              }
              swapped = true;
            }
          }
        }
        if (!swapped) break;
      }
      // Résolution des points de pincement (ex. figure en 8) pour éviter une aire nulle aplatie
      for (let i = 0; i < n; i++) {
        for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          if (Math.hypot(pts[i].u - pts[j].u, pts[i].v - pts[j].v) < 0.025) {
            const areaBefore = Math.abs(polySignedArea2D(pts));
            let l = i + 1;
            let r = j;
            while (l < r) {
              const tmp = pts[l]; pts[l] = pts[r]; pts[r] = tmp;
              l++; r--;
            }
            const areaAfter = Math.abs(polySignedArea2D(pts));
            if (areaAfter > areaBefore + 1e-4) {
              const ni = pts[(i + 1) % n];
              const nj = pts[(j + 1) % n];
              const di = Math.hypot(ni.u - pts[i].u, ni.v - pts[i].v) || 1.0;
              const dj = Math.hypot(nj.u - pts[j].u, nj.v - pts[j].v) || 1.0;
              pts[i] = { u: pts[i].u + ((ni.u - pts[i].u) / di) * 1e-3, v: pts[i].v + ((ni.v - pts[i].v) / di) * 1e-3 };
              pts[j] = { u: pts[j].u + ((nj.u - pts[j].u) / dj) * 1e-3, v: pts[j].v + ((nj.v - pts[j].v) / dj) * 1e-3 };
            } else {
              let rl = i + 1;
              let rr = j;
              while (rl < rr) {
                const tmp = pts[rl]; pts[rl] = pts[rr]; pts[rr] = tmp;
                rl++; rr--;
              }
            }
          }
        }
      }
      return pts;
    }

    function pruneDegeneratePolygon2D(rawPts) {
      if (!Array.isArray(rawPts) || rawPts.length < 3) return [];
      const pts = [];
      for (let i = 0; i < rawPts.length; i++) {
        const p = rawPts[i];
        if (!p || !Number.isFinite(p.u) || !Number.isFinite(p.v)) continue;
        const prev = pts.length > 0 ? pts[pts.length - 1] : null;
        if (!prev || Math.hypot(p.u - prev.u, p.v - prev.v) >= 1e-3) {
          pts.push({ u: p.u, v: p.v });
        }
      }
      while (pts.length > 3 && Math.hypot(pts[0].u - pts[pts.length - 1].u, pts[0].v - pts[pts.length - 1].v) < 1e-3) {
        pts.pop();
      }
      let changed = true;
      let guard = pts.length * 2 + 4;
      while (changed && pts.length > 3 && guard-- > 0) {
        changed = false;
        for (let i = 0; i < pts.length; i++) {
          const m = pts.length;
          if (m <= 3) break;
          const a = pts[(i - 1 + m) % m];
          const b = pts[i];
          const c = pts[(i + 1) % m];
          const abx = a.u - b.u, aby = a.v - b.v;
          const cbx = c.u - b.u, cby = c.v - b.v;
          const lenAB = Math.hypot(abx, aby);
          const lenCB = Math.hypot(cbx, cby);
          const cross = abx * cby - aby * cbx;
          const dot = abx * cbx + aby * cby;
          if (Math.abs(cross) < Math.max(1e-6, lenAB * lenCB * 0.015) && dot < 0.0) {
            pts.splice(i, 1);
            changed = true;
            break;
          }
        }
      }
      if (pts.length >= 3 && polySignedArea2D(pts) < 0) pts.reverse();
      return pts;
    }

    function computePrincipalAxis2D(pts) {
      if (!Array.isArray(pts) || pts.length < 2) return { u: 1.0, v: 0.0 };
      let mx = 0.0, my = 0.0;
      for (let i = 0; i < pts.length; i++) { mx += pts[i].u; my += pts[i].v; }
      mx /= pts.length;
      my /= pts.length;
      let cxx = 0.0, cyy = 0.0, cxy = 0.0;
      for (let i = 0; i < pts.length; i++) {
        const dx = pts[i].u - mx;
        const dy = pts[i].v - my;
        cxx += dx * dx;
        cyy += dy * dy;
        cxy += dx * dy;
      }
      if (Math.abs(cxy) < 1e-6) {
        return cxx >= cyy ? { u: 1.0, v: 0.0 } : { u: 0.0, v: 1.0 };
      }
      const ang = 0.5 * Math.atan2(2.0 * cxy, cxx - cyy);
      return { u: Math.cos(ang), v: Math.sin(ang) };
    }

    function normalizeCustomPaperPolygon(rawPts) {
      if (!Array.isArray(rawPts) || rawPts.length < 3) return null;
      const pts = [];
      for (let i = 0; i < rawPts.length; i++) {
        const r = rawPts[i];
        if (!r || typeof r !== "object") continue;
        const u = Number(r.u !== undefined ? r.u : r.x);
        const v = Number(r.v !== undefined ? r.v : r.y);
        if (!Number.isFinite(u) || !Number.isFinite(v)) continue;
        pts.push({ u, v });
      }
      if (pts.length < 3) return null;
      let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].u < minU) minU = pts[i].u;
        if (pts[i].u > maxU) maxU = pts[i].u;
        if (pts[i].v < minV) minV = pts[i].v;
        if (pts[i].v > maxV) maxV = pts[i].v;
      }
      const cx = 0.5 * (minU + maxU);
      const cy = 0.5 * (minV + maxV);
      let maxR = 1e-5;
      const centered = pts.map((p) => {
        const du = p.u - cx;
        const dv = p.v - cy;
        const r = Math.hypot(du, dv);
        if (r > maxR) maxR = r;
        return { u: du, v: dv };
      });
      const normPts = centered.map((p) => ({ u: p.u / maxR, v: p.v / maxR }));
      let eps = 0.018;
      let simplified = normPts.length > 56 ? rdpSimplify2D(normPts, eps) : normPts.slice();
      for (let guard = 0; guard < 16 && simplified.length > 56; guard++) {
        eps *= 1.22;
        simplified = rdpSimplify2D(normPts, eps);
      }
      if (simplified.length > 56) {
        const step = simplified.length / 56;
        const capped = [];
        for (let i = 0; i < 56; i++) capped.push(simplified[Math.floor(i * step)]);
        simplified = capped;
      }
      if (simplified.length < 3) simplified = normPts.slice(0, Math.min(16, normPts.length));
      if (simplified.length >= 2) {
        const first = simplified[0];
        const last = simplified[simplified.length - 1];
        if (Math.hypot(first.u - last.u, first.v - last.v) < 0.04 && simplified.length > 3) {
          simplified.pop();
        }
      }
      simplified = unselfIntersectPolygon2D(simplified);
      simplified = pruneDegeneratePolygon2D(simplified);
      if (simplified.length < 3) return null;
      if (polySignedArea2D(simplified) < 0) simplified.reverse();
      return simplified;
    }

    function buildWormPolygonFromStroke(rawPts) {
      if (!Array.isArray(rawPts) || rawPts.length < 2) return buildDefaultWormPolygon();
      const pts = [];
      for (let i = 0; i < rawPts.length; i++) {
        const r = rawPts[i];
        if (!r || typeof r !== "object") continue;
        const u = Number(r.u !== undefined ? r.u : r.x);
        const v = Number(r.v !== undefined ? r.v : r.y);
        if (!Number.isFinite(u) || !Number.isFinite(v)) continue;
        const prev = pts.length > 0 ? pts[pts.length - 1] : null;
        if (!prev || Math.hypot(u - prev.u, v - prev.v) > 1e-4) {
          pts.push({ u, v });
        }
      }
      if (pts.length < 2) return buildDefaultWormPolygon();

      let arcLen = 0.0;
      const cum = [0.0];
      let minU = pts[0].u, maxU = pts[0].u, minV = pts[0].v, maxV = pts[0].v;
      for (let i = 1; i < pts.length; i++) {
        arcLen += Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v);
        cum.push(arcLen);
        if (pts[i].u < minU) minU = pts[i].u;
        if (pts[i].u > maxU) maxU = pts[i].u;
        if (pts[i].v < minV) minV = pts[i].v;
        if (pts[i].v > maxV) maxV = pts[i].v;
      }
      if (arcLen < 1e-4) return buildDefaultWormPolygon();

      const spanBbox = Math.max(1e-4, Math.hypot(maxU - minU, maxV - minV));
      const normArea = Math.abs(polySignedArea2D(pts)) / (spanBbox * spanBbox);
      const endDist = Math.hypot(pts[0].u - pts[pts.length - 1].u, pts[0].v - pts[pts.length - 1].v);
      if (pts.length >= 4 && endDist < arcLen * 0.16 && normArea > 0.08) {
        const closedPoly = normalizeCustomPaperPolygon(pts);
        if (closedPoly && closedPoly.length >= 3) {
          return { poly: closedPoly, headDir: computePrincipalAxis2D(closedPoly) };
        }
      }

      const cx = 0.5 * (minU + maxU);
      const cy = 0.5 * (minV + maxV);
      let maxR = 1e-5;
      for (let i = 0; i < pts.length; i++) {
        const r = Math.hypot(pts[i].u - cx, pts[i].v - cy);
        if (r > maxR) maxR = r;
      }
      const fitScale = 0.86 / maxR;
      const nSpine = clamp(Math.round((arcLen * fitScale) * 9.0), 10, 22);
      let spine = [];
      let seg = 0;
      for (let k = 0; k < nSpine; k++) {
        const target = (k / (nSpine - 1)) * arcLen;
        while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
        const segLen = Math.max(1e-6, cum[seg + 1] - cum[seg]);
        const frac = clamp((target - cum[seg]) / segLen, 0.0, 1.0);
        const su = (pts[seg].u + (pts[seg + 1].u - pts[seg].u) * frac - cx) * fitScale;
        const sv = (pts[seg].v + (pts[seg + 1].v - pts[seg].v) * frac - cy) * fitScale;
        spine.push({ u: su, v: sv });
      }
      for (let sm = 0; sm < 2; sm++) {
        const next = [spine[0]];
        for (let k = 1; k < spine.length - 1; k++) {
          next.push({
            u: spine[k - 1].u * 0.22 + spine[k].u * 0.56 + spine[k + 1].u * 0.22,
            v: spine[k - 1].v * 0.22 + spine[k].v * 0.56 + spine[k + 1].v * 0.22
          });
        }
        next.push(spine[spine.length - 1]);
        spine = next;
      }

      const hdx = spine[spine.length - 1].u - spine[0].u;
      const hdy = spine[spine.length - 1].v - spine[0].v;
      const hLen = Math.hypot(hdx, hdy);
      const headDir = hLen > 1e-4 ? { u: hdx / hLen, v: hdy / hLen } : { u: 1.0, v: 0.0 };

      const leftPts = [];
      const rightPts = [];
      let lastTx = headDir.u;
      let lastTy = headDir.v;
      for (let i = 0; i < spine.length; i++) {
        const pPrev = spine[Math.max(0, i - 1)];
        const pCur = spine[i];
        const pNext = spine[Math.min(spine.length - 1, i + 1)];
        let tx = pNext.u - pPrev.u;
        let ty = pNext.v - pPrev.v;
        const tl = Math.hypot(tx, ty);
        if (tl > 1e-5) { tx /= tl; ty /= tl; lastTx = tx; lastTy = ty; }
        else { tx = lastTx; ty = lastTy; }
        const nx = -ty;
        const ny = tx;
        const t = i / (spine.length - 1);
        const halfW = (1.0 - t) * 0.042 + t * 0.085 + 0.045 * Math.sin(t * Math.PI);
        let leftW = halfW;
        let rightW = halfW;
        if (i > 0 && i < spine.length - 1) {
          const e1u = pCur.u - pPrev.u, e1v = pCur.v - pPrev.v;
          const e2u = pNext.u - pCur.u, e2v = pNext.v - pCur.v;
          const dPrev = Math.hypot(e1u, e1v);
          const dNext = Math.hypot(e2u, e2v);
          if (dPrev > 1e-5 && dNext > 1e-5) {
            const t1u = e1u / dPrev, t1v = e1v / dPrev;
            const t2u = e2u / dNext, t2v = e2v / dNext;
            const turn = t1u * t2v - t1v * t2u;
            const cosA = clamp(t1u * t2u + t1v * t2v, -1.0, 1.0);
            const sinHalf = Math.sqrt(Math.max(0.0, 0.5 * (1.0 - cosA)));
            if (sinHalf > 0.05) {
              const capW = Math.max(0.016, Math.min(halfW, (Math.min(dPrev, dNext) * 0.45) / sinHalf));
              if (turn > 0.0) leftW = capW;
              else if (turn < 0.0) rightW = capW;
            }
          }
        }
        leftPts.push({ u: pCur.u + nx * leftW, v: pCur.v + ny * leftW });
        rightPts.push({ u: pCur.u - nx * rightW, v: pCur.v - ny * rightW });
      }
      // Lissage léger des rebroussements internes dans les virages serrés
      for (let pass = 0; pass < 2; pass++) {
        for (let s = 0; s < 2; s++) {
          const arr = s === 0 ? leftPts : rightPts;
          for (let i = 1; i < arr.length; i++) {
            const su = spine[i].u - spine[i - 1].u;
            const sv = spine[i].v - spine[i - 1].v;
            const du = arr[i].u - arr[i - 1].u;
            const dv = arr[i].v - arr[i - 1].v;
            if (du * su + dv * sv < 0.0) {
              const mu = 0.5 * (arr[i - 1].u + arr[i].u);
              const mv = 0.5 * (arr[i - 1].v + arr[i].v);
              arr[i - 1].u += (mu - arr[i - 1].u) * 0.65;
              arr[i - 1].v += (mv - arr[i - 1].v) * 0.65;
              arr[i].u += (mu - arr[i].u) * 0.65;
              arr[i].v += (mv - arr[i].v) * 0.65;
            }
          }
        }
      }
      const pTail = spine[0];
      const pHead = spine[spine.length - 1];
      const tTail = {
        u: spine[1].u - pTail.u,
        v: spine[1].v - pTail.v
      };
      const tTailL = Math.hypot(tTail.u, tTail.v) || 1.0;
      const tHead = {
        u: pHead.u - spine[spine.length - 2].u,
        v: pHead.v - spine[spine.length - 2].v
      };
      const tHeadL = Math.hypot(tHead.u, tHead.v) || 1.0;
      const polyRaw = [];
      polyRaw.push({
        u: pTail.u - (tTail.u / tTailL) * 0.042,
        v: pTail.v - (tTail.v / tTailL) * 0.042
      });
      for (let i = 0; i < leftPts.length; i++) polyRaw.push(leftPts[i]);
      polyRaw.push({
        u: pHead.u + (tHead.u / tHeadL) * 0.085,
        v: pHead.v + (tHead.v / tHeadL) * 0.085
      });
      for (let i = rightPts.length - 1; i >= 0; i--) polyRaw.push(rightPts[i]);

      let pMinU = Infinity, pMaxU = -Infinity, pMinV = Infinity, pMaxV = -Infinity;
      for (let i = 0; i < polyRaw.length; i++) {
        if (polyRaw[i].u < pMinU) pMinU = polyRaw[i].u;
        if (polyRaw[i].u > pMaxU) pMaxU = polyRaw[i].u;
        if (polyRaw[i].v < pMinV) pMinV = polyRaw[i].v;
        if (polyRaw[i].v > pMaxV) pMaxV = polyRaw[i].v;
      }
      const pcx = 0.5 * (pMinU + pMaxU);
      const pcy = 0.5 * (pMinV + pMaxV);
      let pMaxR = 1e-5;
      for (let i = 0; i < polyRaw.length; i++) {
        const r = Math.hypot(polyRaw[i].u - pcx, polyRaw[i].v - pcy);
        if (r > pMaxR) pMaxR = r;
      }
      const normK = pMaxR > 1.0 ? (1.0 / pMaxR) : 1.0;
      let poly = polyRaw.map((p) => ({ u: (p.u - pcx) * normK, v: (p.v - pcy) * normK }));
      poly = unselfIntersectPolygon2D(poly);
      poly = pruneDegeneratePolygon2D(poly);
      if (poly.length < 3) return { poly: [{ u: -0.8, v: -0.1 }, { u: 0.8, v: -0.1 }, { u: 0.8, v: 0.1 }, { u: -0.8, v: 0.1 }], headDir };
      if (polySignedArea2D(poly) < 0) poly.reverse();
      return { poly, headDir };
    }

    function buildDefaultWormPolygon() {
      const sPts = [];
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        sPts.push({ u: -0.85 + t * 1.7, v: Math.sin(t * Math.PI * 2.0) * 0.24 });
      }
      return buildWormPolygonFromStroke(sPts);
    }

    function buildPaperRngPolygon(seed, archetypeOpt) {
      const rng = mulberry32(((seed >>> 0) ^ 0x71c9e3) >>> 0);
      const arch = archetypeOpt !== undefined ? (archetypeOpt & 3) : (Math.floor(rng() * 4) & 3);
      const n = arch === 1 ? (10 + Math.floor(rng() * 5)) : (7 + Math.floor(rng() * 6));
      const pts = [];
      let angAcc = 0;
      const angWeights = [];
      let wSum = 0;
      for (let i = 0; i < n; i++) {
        const w = 0.45 + rng() * 1.15;
        angWeights.push(w);
        wSum += w;
      }
      for (let i = 0; i < n; i++) {
        const a = (angAcc / Math.max(1e-4, wSum)) * Math.PI * 2.0;
        angAcc += angWeights[i];
        let r = 0.65 + rng() * 0.35;
        if (arch === 0) {
          r = 0.48 + 0.52 * Math.abs(Math.sin(a * 1.5 + rng() * 0.8));
        } else if (arch === 1) {
          r = (i % 2 === 0) ? (0.85 + rng() * 0.25) : (0.34 + rng() * 0.22);
        } else if (arch === 2) {
          r = 0.55 + 0.45 * (i === 0 ? 1.0 : rng());
        } else {
          r = 0.68 + rng() * 0.30;
        }
        let u = Math.cos(a) * r;
        let v = Math.sin(a) * r;
        if (arch === 3) {
          u *= 1.32;
          v *= 0.54;
        } else if (arch === 2 && i % 3 === 1) {
          u *= 0.72;
          v *= 1.18;
        }
        pts.push({ u, v });
      }
      return normalizeCustomPaperPolygon(pts) || [
        { u: 0.9, v: 0.0 },
        { u: 0.2, v: 0.85 },
        { u: -0.9, v: 0.35 },
        { u: -0.75, v: -0.65 },
        { u: 0.35, v: -0.8 }
      ];
    }

    function triangulateSimplePolygon2D(pts) {
      const n = pts ? pts.length : 0;
      if (n < 3) return [];
      const work = [];
      for (let i = 0; i < n; i++) work.push(i);
      if (polySignedArea2D(pts) < 0) work.reverse();
      const tris = [];
      const ptInTri = (px, py, ax, ay, bx, by, cx, cy, strict) => {
        const c1 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
        const c2 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
        const c3 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
        if (strict) return c1 > 1e-6 && c2 > 1e-6 && c3 > 1e-6;
        return c1 >= -1e-7 && c2 >= -1e-7 && c3 >= -1e-7;
      };
      const triQuality = (a, b, c, cross) => {
        const ab2 = (b.u - a.u) * (b.u - a.u) + (b.v - a.v) * (b.v - a.v);
        const bc2 = (c.u - b.u) * (c.u - b.u) + (c.v - b.v) * (c.v - b.v);
        const ca2 = (a.u - c.u) * (a.u - c.u) + (a.v - c.v) * (a.v - c.v);
        return cross / Math.max(1e-8, ab2 + bc2 + ca2);
      };
      let guard = n * n + 32;
      while (work.length > 3 && guard-- > 0) {
        const m = work.length;
        // Tier 1 : meilleure oreille strictement convexe et vide (qualité max)
        let bestK = -1;
        let bestQ = -1;
        for (let k = 0; k < m; k++) {
          const i0 = work[(k - 1 + m) % m];
          const i1 = work[k];
          const i2 = work[(k + 1) % m];
          const a = pts[i0], b = pts[i1], c = pts[i2];
          const cross = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
          if (cross <= 1e-6) continue;
          let contains = false;
          for (let j = 0; j < m; j++) {
            const idx = work[j];
            if (idx === i0 || idx === i1 || idx === i2) continue;
            if (ptInTri(pts[idx].u, pts[idx].v, a.u, a.v, b.u, b.v, c.u, c.v, false)) {
              contains = true;
              break;
            }
          }
          if (!contains) {
            const q = triQuality(a, b, c, cross);
            if (q > bestQ) { bestQ = q; bestK = k; }
          }
        }
        // Tier 2 : tolérance aux sommets colinéaires sur le bord
        if (bestK < 0) {
          for (let k = 0; k < m; k++) {
            const i0 = work[(k - 1 + m) % m];
            const i1 = work[k];
            const i2 = work[(k + 1) % m];
            const a = pts[i0], b = pts[i1], c = pts[i2];
            const cross = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
            if (cross <= 1e-7) continue;
            let contains = false;
            for (let j = 0; j < m; j++) {
              const idx = work[j];
              if (idx === i0 || idx === i1 || idx === i2) continue;
              if (ptInTri(pts[idx].u, pts[idx].v, a.u, a.v, b.u, b.v, c.u, c.v, true)) {
                contains = true;
                break;
              }
            }
            if (!contains) {
              const q = triQuality(a, b, c, cross);
              if (q > bestQ) { bestQ = q; bestK = k; }
            }
          }
        }
        if (bestK >= 0) {
          const i0 = work[(bestK - 1 + m) % m];
          const i1 = work[bestK];
          const i2 = work[(bestK + 1) % m];
          tris.push(i0, i1, i2);
          work.splice(bestK, 1);
          continue;
        }
        // Tier 3 : déblocage garanti (jamais de trou, aucune face inversée)
        let fbK = 0;
        let fbCount = Infinity;
        let fbCross = -Infinity;
        let fbAbs = Infinity;
        for (let k = 0; k < m; k++) {
          const i0 = work[(k - 1 + m) % m];
          const i1 = work[k];
          const i2 = work[(k + 1) % m];
          const a = pts[i0], b = pts[i1], c = pts[i2];
          const cross = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
          let insideCount = 0;
          if (cross > 1e-7) {
            for (let j = 0; j < m; j++) {
              const idx = work[j];
              if (idx === i0 || idx === i1 || idx === i2) continue;
              if (ptInTri(pts[idx].u, pts[idx].v, a.u, a.v, b.u, b.v, c.u, c.v, true)) {
                insideCount++;
              }
            }
          } else {
            insideCount = m + 1;
          }
          const absC = Math.abs(cross);
          const better = insideCount < fbCount ||
            (insideCount === fbCount && (
              (cross > 1e-7 && cross > fbCross) ||
              (cross <= 1e-7 && fbCross <= 1e-7 && absC < fbAbs)
            ));
          if (better) {
            fbK = k;
            fbCount = insideCount;
            fbCross = cross;
            fbAbs = absC;
          }
        }
        const i0 = work[(fbK - 1 + m) % m];
        const i1 = work[fbK];
        const i2 = work[(fbK + 1) % m];
        if (fbCross > 1e-7) tris.push(i0, i1, i2);
        work.splice(fbK, 1);
      }
      if (work.length === 3) {
        const a = pts[work[0]], b = pts[work[1]], c = pts[work[2]];
        const cross = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
        if (cross > 1e-7 || tris.length === 0) {
          tris.push(work[0], work[1], work[2]);
        }
      } else if (tris.length === 0) {
        for (let i = 1; i < n - 1; i++) tris.push(0, i, i + 1);
      }
      return tris;
    }

    function buildSubdividedPaperMesh(poly, maxEdgeNorm, maxTris) {
      const verts = poly.map((p) => ({ u: p.u, v: p.v, pA: -1, pB: -1 }));
      const contourCount = verts.length;
      let contourLoop = [];
      for (let i = 0; i < contourCount; i++) contourLoop.push(i);
      let tris = triangulateSimplePolygon2D(verts);
      const maxEdge = Math.max(0.16, Number(maxEdgeNorm) || 0.28);
      const limitTris = Math.max(32, Number(maxTris) || 340);
      const edgeKey = (a, b) => (a < b ? (a + "_" + b) : (b + "_" + a));
      const dist2 = (a, b) => {
        const du = verts[b].u - verts[a].u;
        const dv = verts[b].v - verts[a].v;
        return du * du + dv * dv;
      };
      const maxEdge2 = maxEdge * maxEdge;

      for (let pass = 0; pass < 4; pass++) {
        if (tris.length / 3 >= limitTris) break;
        const splitMid = new Map();
        let estTris = tris.length / 3;
        const markEdge = (a, b) => {
          const k = edgeKey(a, b);
          if (splitMid.has(k)) return;
          if (dist2(a, b) <= maxEdge2) return;
          if (estTris >= limitTris) return;
          const ni = verts.length;
          verts.push({
            u: (verts[a].u + verts[b].u) * 0.5,
            v: (verts[a].v + verts[b].v) * 0.5,
            pA: a,
            pB: b
          });
          splitMid.set(k, ni);
          estTris += 2;
        };
        for (let t = 0; t < tris.length; t += 3) {
          const i0 = tris[t], i1 = tris[t + 1], i2 = tris[t + 2];
          markEdge(i0, i1);
          markEdge(i1, i2);
          markEdge(i2, i0);
        }
        if (splitMid.size === 0) break;

        // Raffinement conforme red-green : 0 jonction T garantie
        const next = [];
        for (let t = 0; t < tris.length; t += 3) {
          const i0 = tris[t], i1 = tris[t + 1], i2 = tris[t + 2];
          const m01 = splitMid.get(edgeKey(i0, i1));
          const m12 = splitMid.get(edgeKey(i1, i2));
          const m20 = splitMid.get(edgeKey(i2, i0));
          const s01 = m01 !== undefined ? 1 : 0;
          const s12 = m12 !== undefined ? 1 : 0;
          const s20 = m20 !== undefined ? 1 : 0;
          const cnt = s01 + s12 + s20;
          if (cnt === 0) {
            next.push(i0, i1, i2);
          } else if (cnt === 1) {
            if (s01) next.push(i0, m01, i2, m01, i1, i2);
            else if (s12) next.push(i0, i1, m12, i0, m12, i2);
            else next.push(i0, i1, m20, m20, i1, i2);
          } else if (cnt === 2) {
            if (s01 && s12) {
              next.push(m01, i1, m12);
              if (dist2(i0, m12) <= dist2(m01, i2)) next.push(i0, m01, m12, i0, m12, i2);
              else next.push(i0, m01, i2, m01, m12, i2);
            } else if (s12 && s20) {
              next.push(m20, m12, i2);
              if (dist2(i0, m12) <= dist2(i1, m20)) next.push(i0, i1, m12, i0, m12, m20);
              else next.push(i0, i1, m20, i1, m12, m20);
            } else {
              next.push(i0, m01, m20);
              if (dist2(m01, i2) <= dist2(i1, m20)) next.push(m01, i1, i2, m01, i2, m20);
              else next.push(m01, i1, m20, i1, i2, m20);
            }
          } else {
            next.push(i0, m01, m20, m01, i1, m12, m20, m12, i2, m01, m12, m20);
          }
        }
        tris = next;

        const nextLoop = [];
        for (let i = 0; i < contourLoop.length; i++) {
          const a = contourLoop[i];
          const b = contourLoop[(i + 1) % contourLoop.length];
          nextLoop.push(a);
          const mid = splitMid.get(edgeKey(a, b));
          if (mid !== undefined) nextLoop.push(mid);
        }
        contourLoop = nextLoop;
      }

      // Lissage de qualité (bascule d'arêtes intérieures de Lawson) pour éliminer les triangles effilés
      const triQ = (ia, ib, ic) => {
        const va = verts[ia], vb = verts[ib], vc = verts[ic];
        const cr = (vb.u - va.u) * (vc.v - va.v) - (vb.v - va.v) * (vc.u - va.u);
        if (cr <= 1e-8) return -1.0;
        return cr / Math.max(1e-8, dist2(ia, ib) + dist2(ib, ic) + dist2(ic, ia));
      };
      const triCount = (tris.length / 3) | 0;
      for (let fPass = 0; fPass < 2; fPass++) {
        const edgeTris = new Map();
        const pushEdge = (u, v, opp, tIdx) => {
          const a = u < v ? u : v;
          const b = u < v ? v : u;
          const k = a + "_" + b;
          const dir = u < v ? 1 : -1;
          let list = edgeTris.get(k);
          if (!list) { list = []; edgeTris.set(k, list); }
          list.push({ a, b, opp, tIdx, dir });
        };
        for (let t = 0; t < triCount; t++) {
          const tIdx = t * 3;
          const i0 = tris[tIdx], i1 = tris[tIdx + 1], i2 = tris[tIdx + 2];
          pushEdge(i0, i1, i2, tIdx);
          pushEdge(i1, i2, i0, tIdx);
          pushEdge(i2, i0, i1, tIdx);
        }
        const touched = new Uint8Array(triCount);
        let flippedAny = false;
        for (const list of edgeTris.values()) {
          if (list.length !== 2) continue;
          const e0 = list[0];
          const e1 = list[1];
          if (e0.dir === e1.dir) continue;
          const ti0 = (e0.tIdx / 3) | 0;
          const ti1 = (e1.tIdx / 3) | 0;
          if (touched[ti0] || touched[ti1]) continue;
          const posE = e0.dir === 1 ? e0 : e1;
          const negE = e0.dir === -1 ? e0 : e1;
          const a = posE.a;
          const b = posE.b;
          const c = posE.opp;
          const d = negE.opp;
          const oldQ = Math.min(triQ(a, b, c), triQ(b, a, d));
          const newQ = Math.min(triQ(a, d, c), triQ(d, b, c));
          if (newQ > oldQ * 1.05 + 1e-6) {
            tris[posE.tIdx] = a;
            tris[posE.tIdx + 1] = d;
            tris[posE.tIdx + 2] = c;
            tris[negE.tIdx] = d;
            tris[negE.tIdx + 1] = b;
            tris[negE.tIdx + 2] = c;
            touched[ti0] = 1;
            touched[ti1] = 1;
            flippedAny = true;
          }
        }
        if (!flippedAny) break;
      }

      return { verts, tris, contourCount, contourLoop };
    }

    function buildPaperTraits(seed, isEu) {
      const rng = mulberry32(((seed >>> 0) ^ 0x41a7e9) >>> 0);
      const hue = isEu ? 216.0 : (rng() * 360.0);
      const paperRgb = isEu ? [0.16, 0.45, 0.94] : hslToRgb01(hue, 84, 60);
      const edgeRgb = isEu ? [0.98, 0.84, 0.24] : hslToRgb01((hue + 38) % 360, 92, 82);
      return {
        hue,
        paperRgb,
        edgeRgb,
        archetype: Math.floor(rng() * 4),
        wobbleSpeed: 0.9 + rng() * 0.65,
        preferWorm: rng() < 0.35
      };
    }

    function getEffectivePaperScale(pp, popScaleOpt) {
      const pop = popScaleOpt !== undefined ? popScaleOpt : 1.0;
      const useTacheSc = Boolean(isTachePaperMode(localPlayer) && (!pp || localPlayer.paper === pp));
      const baseSc = useTacheSc ? (Number(params.tacheScale) || 1.0) : (Number(params.paperScale) || 1.0);
      return clamp(getEffectiveSize(pp) * baseSc * pop, 0.16, 3.2);
    }

    function resolvePaperEntitySettings(c, tr) {
      const isTacheSub = isTachePaperMode(c);
      if (isTacheSub) {
        const mode = params.tacheShapeMode;
        const motionMode = mode === "worm" ? "worm" : "paper";
        const useCustom = (mode === "cutout" || mode === "worm") && Array.isArray(params.paperCustomPoly) && params.paperCustomPoly.length >= 3;
        return { useCustom, motionMode };
      }
      const useCustom = c === localPlayer && params.paperShapeSource === "custom" && Array.isArray(params.paperCustomPoly) && params.paperCustomPoly.length >= 3;
      const motionMode = (c === localPlayer)
        ? (params.paperMotionMode === "worm" ? "worm" : "paper")
        : (tr && tr.preferWorm ? "worm" : "paper");
      return { useCustom, motionMode };
    }

    function ensurePaperState(c, forceRebuild) {
      const lz = ensureLizardState(c, false);
      if (!c.paper || forceRebuild || c.paper.traitsSeed !== c.seed || c.paper.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildPaperTraits(c.seed, Boolean(c.isLocalEuBot));
        const rngPoly = buildPaperRngPolygon(c.seed);
        const nrm = vNorm(lz.normal || [0, 1, 0]);
        let axU = projectToPlane(lz.forward || [0, 0, -1], nrm);
        if (Math.hypot(axU[0], axU[1], axU[2]) < 1e-4) axU = buildAnyTangent(nrm);
        axU = vNorm(axU);
        const axV = vNorm(vCross(axU, nrm));
        c.paper = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          isMono: Boolean(c.monochrome),
          traits,
          rngPoly,
          meshCache: null,
          meshSourceKey: "",
          phase: c.swimPhase || 0.0,
          wormCycle: (c.seed % 100) * 0.0628,
          axisU: axU,
          axisV: axV,
          prevPos: lz.pos.slice(),
          prevNormal: nrm.slice(),
          velU: 0.0,
          velV: 0.0,
          smoothSwing: 0.0,
          springOffU: new Float32Array(64),
          springOffV: new Float32Array(64),
          springVelU: new Float32Array(64),
          springVelV: new Float32Array(64),
          smoothCenter: lz.pos.slice(),
          smoothNormal: nrm.slice(),
          centerInit: false,
          coveredWallsCount: 1
        };
      }
      c.paper.isMono = Boolean(c.monochrome);
      return c.paper;
    }

    function updatePaperEntity(c, dt, scfg) {
      const lz = ensureLizardState(c, false);
      const pp = ensurePaperState(c, false);
      const tr = pp.traits;
      const safeDt = Math.min(Math.max(dt, 0.0), 0.08);
      const allowRoof = cfgAllowRoof();
      const fwd = lz.forward || [0, 0, -1];

      let axU = rotMinVec(pp.axisU, pp.prevNormal, lz.normal);
      axU = projectToPlane(axU, lz.normal);
      if (Math.hypot(axU[0], axU[1], axU[2]) < 1e-4) axU = buildAnyTangent(lz.normal);
      pp.axisU = vNorm(axU);
      pp.axisV = vNorm(vCross(pp.axisU, lz.normal));

      const rawVelU = vDot(fwd, pp.axisU) * lz.linSpeed;
      const rawVelV = vDot(fwd, pp.axisV) * lz.linSpeed;
      const dvU = rawVelU - pp.velU;
      const dvV = rawVelV - pp.velV;
      const aVel = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 8.5);
      pp.velU += dvU * aVel;
      pp.velV += dvV * aVel;
      pp.prevPos = lz.pos.slice();
      pp.prevNormal = lz.normal.slice();

      const velMag = Math.hypot(pp.velU, pp.velV);
      const rawSwing = (c.swing && c.swingEnv > 0.01) ? c.swingEnv : 0.0;
      pp.smoothSwing += (rawSwing - pp.smoothSwing) * (1.0 - Math.exp(-Math.max(0.004, safeDt) * 10.0));
      pp.phase += safeDt * (1.85 * tr.wobbleSpeed + velMag * 3.2 + pp.smoothSwing * 6.0);
      pp.wormCycle += safeDt * (2.6 + velMag * 5.8 + pp.smoothSwing * 7.5);

      const pSett = resolvePaperEntitySettings(c, tr);
      const poly = pSett.useCustom ? params.paperCustomPoly : pp.rngPoly;
      const sprLim = pp.springOffU.length || 64;
      const nVerts = Math.min(sprLim, poly.length);
      const sprClamp = pSett.useCustom ? 0.12 : 0.35;
      const kSpr = 24.0;
      const damp = 6.2;
      for (let i = 0; i < nVerts; i++) {
        const pt = poly[i];
        const edgeInertia = 0.25 + 0.75 * Math.hypot(pt.u, pt.v);
        const fU = -dvU * 0.42 * edgeInertia - kSpr * pp.springOffU[i] - damp * pp.springVelU[i];
        const fV = -dvV * 0.42 * edgeInertia - kSpr * pp.springOffV[i] - damp * pp.springVelV[i];
        pp.springVelU[i] += fU * safeDt;
        pp.springVelV[i] += fV * safeDt;
        pp.springOffU[i] = clamp(pp.springOffU[i] + pp.springVelU[i] * safeDt, -sprClamp, sprClamp);
        pp.springOffV[i] = clamp(pp.springOffV[i] + pp.springVelV[i] * safeDt, -sprClamp, sprClamp);
      }

      const R = 0.145 * getEffectivePaperScale(pp, 1.0);
      let cx = lz.pos[0], cy = lz.pos[1], cz = lz.pos[2];
      let nx = lz.normal[0] * 1.4, ny = lz.normal[1] * 1.4, nz = lz.normal[2] * 1.4;
      let totalSamples = 1;
      const seenWalls = new Set([lz.wallIdx | 0]);
      const rings = [{ count: 8, rad: R * 0.52, w: 1.0 }, { count: 12, rad: R * 0.96, w: 0.78 }];
      for (let ri = 0; ri < rings.length; ri++) {
        const rg = rings[ri];
        for (let si = 0; si < rg.count; si++) {
          const ang = (si * Math.PI * 2.0) / rg.count;
          const su = Math.cos(ang) * rg.rad;
          const sv = Math.sin(ang) * rg.rad;
          const resS = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, pp.axisU, pp.axisV, su, sv, allowRoof);
          if (resS && resS.hit) {
            const dFromC = Math.hypot(resS.pos[0] - lz.pos[0], resS.pos[1] - lz.pos[1], resS.pos[2] - lz.pos[2]);
            if (dFromC < Math.max(0.45, rg.rad * 2.8)) {
              cx += resS.pos[0];
              cy += resS.pos[1];
              cz += resS.pos[2];
              nx += resS.normal[0] * rg.w;
              ny += resS.normal[1] * rg.w;
              nz += resS.normal[2] * rg.w;
              seenWalls.add(resS.wallIdx | 0);
              totalSamples++;
            }
          }
        }
      }
      const rawCenter = [cx / totalSamples, cy / totalSamples, cz / totalSamples];
      const rawNormal = vNorm([nx, ny, nz]);
      pp.coveredWallsCount = seenWalls.size;
      const jumpD = Math.hypot(rawCenter[0] - pp.smoothCenter[0], rawCenter[1] - pp.smoothCenter[1], rawCenter[2] - pp.smoothCenter[2]);
      if (!pp.centerInit || jumpD > 0.65) {
        pp.smoothCenter = rawCenter.slice();
        pp.smoothNormal = rawNormal.slice();
        pp.centerInit = true;
      } else {
        const aC = 1.0 - Math.exp(-Math.max(0.004, safeDt) * 11.0);
        pp.smoothCenter[0] += (rawCenter[0] - pp.smoothCenter[0]) * aC;
        pp.smoothCenter[1] += (rawCenter[1] - pp.smoothCenter[1]) * aC;
        pp.smoothCenter[2] += (rawCenter[2] - pp.smoothCenter[2]) * aC;
        pp.smoothNormal = vNorm([
          pp.smoothNormal[0] + (rawNormal[0] - pp.smoothNormal[0]) * aC,
          pp.smoothNormal[1] + (rawNormal[1] - pp.smoothNormal[1]) * aC,
          pp.smoothNormal[2] + (rawNormal[2] - pp.smoothNormal[2]) * aC
        ]);
      }
    }

    function drawPaperCreature3D(c, scfg, popScale, alphaMul, onlyWireForMorph) {
      const lz = ensureLizardState(c, false);
      const pp = ensurePaperState(c, false);
      const tr = pp.traits;
      const mono = Boolean(c.monochrome);
      const paperCol = mono ? [0.92, 0.94, 0.98] : tr.paperRgb;
      const edgeCol = mono ? [0.22, 0.25, 0.30] : tr.edgeRgb;

      const pSett = resolvePaperEntitySettings(c, tr);
      const useCustom = pSett.useCustom;
      const poly = useCustom ? params.paperCustomPoly : pp.rngPoly;
      if (!poly || poly.length < 3) return;

      const ppMaxEdge = (c !== localPlayer) ? 0.36 : (IS_MOBILE ? 0.30 : 0.26);
      const ppMaxTris = (c !== localPlayer) ? 140 : (IS_MOBILE ? 220 : 340);
      const key = (useCustom ? "C_" : "R_") + poly.length + "_" + (pp.traitsSeed | 0) + "_" + ppMaxTris;
      if (!pp.meshCache || pp.meshSourceKey !== key || pp.meshPolyRef !== poly) {
        pp.meshCache = buildSubdividedPaperMesh(poly, ppMaxEdge, ppMaxTris);
        pp.meshSourceKey = key;
        pp.meshPolyRef = poly;
      }
      const mesh = pp.meshCache;
      const R = 0.145 * getEffectivePaperScale(pp, popScale);
      const motionMode = pSett.motionMode;

      const velMag = Math.hypot(pp.velU, pp.velV);
      const fwd = lz.forward || [0, 0, -1];
      const fU = vDot(fwd, pp.axisU);
      const fV = vDot(fwd, pp.axisV);
      const fL = Math.hypot(fU, fV) || 1.0;
      const dirU = velMag > 0.02 ? (pp.velU / velMag) : (fU / fL);
      const dirV = velMag > 0.02 ? (pp.velV / velMag) : (fV / fL);
      const perpU = -dirV;
      const perpV = dirU;

      const allowRoof = cfgAllowRoof();
      const reliefOn = isReliefWalkActive();
      if (!pp.projVerts || pp.projVerts.length !== mesh.verts.length) {
        pp.projVerts = new Array(mesh.verts.length);
      }
      const projVerts = pp.projVerts;
      const swingBoost = pp.smoothSwing;
      const stretchAmp = useCustom ? clamp(velMag * 0.20, 0.0, 0.14) : clamp(velMag * 0.65, 0.0, 0.42);
      const breath = useCustom
        ? (1.0 + Math.sin(pp.phase * 1.15) * 0.02 + swingBoost * 0.06)
        : (1.0 + Math.sin(pp.phase * 1.15) * 0.035 + swingBoost * 0.16);
      const sprGain = useCustom ? 0.12 : 0.45;
      const sprLim = pp.springOffU.length || 64;
      const vCount = mesh.verts.length;
      if (!pp.tmpOffU || pp.tmpOffU.length < vCount) {
        pp.tmpOffU = new Float32Array(vCount);
        pp.tmpOffV = new Float32Array(vCount);
      }
      const offU = pp.tmpOffU;
      const offV = pp.tmpOffV;
      for (let i = 0; i < mesh.contourCount; i++) {
        offU[i] = i < sprLim ? pp.springOffU[i] * sprGain : 0.0;
        offV[i] = i < sprLim ? pp.springOffV[i] * sprGain : 0.0;
      }
      for (let i = mesh.contourCount; i < vCount; i++) {
        const bv = mesh.verts[i];
        offU[i] = (bv.pA >= 0 && bv.pB >= 0) ? 0.5 * (offU[bv.pA] + offU[bv.pB]) : 0.0;
        offV[i] = (bv.pA >= 0 && bv.pB >= 0) ? 0.5 * (offV[bv.pA] + offV[bv.pB]) : 0.0;
      }
      const wormAxis = (useCustom && params.paperCustomWormDir && Number.isFinite(params.paperCustomWormDir.u) && Number.isFinite(params.paperCustomWormDir.v))
        ? params.paperCustomWormDir
        : { u: 1.0, v: 0.0 };
      const wormPerpU = -wormAxis.v;
      const wormPerpV = wormAxis.u;

      for (let i = 0; i < vCount; i++) {
        const bv = mesh.verts[i];
        const uN = bv.u + offU[i];
        const vN = bv.v + offV[i];
        let du = 0.0;
        let dv = 0.0;
        if (motionMode === "worm") {
          // Proportions 1:1 préservées le long de l'axe dessiné + ondulation fluide
          const sAlong = uN * wormAxis.u + vN * wormAxis.v;
          const sAcross = uN * wormPerpU + vN * wormPerpV;
          const latWave = Math.sin(pp.wormCycle - sAlong * 3.0) * 0.075;
          const longWave = Math.sin(pp.wormCycle * 0.9 - sAlong * 2.2) * 0.04;
          const along = sAlong + longWave;
          const across = sAcross + latWave;
          du = (dirU * along + perpU * across) * R;
          dv = (dirV * along + perpV * across) * R;
        } else {
          // Papier simple extensible selon l'élan et la direction (ondulation spatiale continue)
          const along = (uN * dirU + vN * dirV) * (breath + stretchAmp);
          const across = (uN * perpU + vN * perpV) * (breath / Math.sqrt(1.0 + stretchAmp * 0.65));
          const flutter = Math.sin(pp.phase * 1.4 + uN * 1.6 + vN * 1.2) * (useCustom ? 0.005 : (0.018 + swingBoost * 0.055));
          du = (dirU * along + perpU * across + uN * flutter) * R;
          dv = (dirV * along + perpV * across + vN * flutter) * R;
        }
        projVerts[i] = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, pp.axisU, pp.axisV, du, dv, allowRoof);
      }

      const maxSpan = Math.max(0.28, R * 1.65);
      const fillLift = reliefOn ? 0.0052 : 0.0038;
      const wireLift = reliefOn ? 0.0074 : 0.0056;
      const fillAlpha = 0.96 * alphaMul;
      const wireAlpha = 0.96 * alphaMul;
      const wireHalfW = 0.0018 * clamp(getEffectivePaperScale(pp, popScale), 0.45, 2.4);

      for (let t = 0; t < mesh.tris.length; t += 3) {
        const a = projVerts[mesh.tris[t]];
        const b = projVerts[mesh.tris[t + 1]];
        const cV = projVerts[mesh.tris[t + 2]];
        if (reliefOn && (!a.hit || !b.hit || !cV.hit)) continue;
        if (reliefOn) {
          if (Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]) > maxSpan) continue;
          if (Math.hypot(cV.pos[0] - b.pos[0], cV.pos[1] - b.pos[1], cV.pos[2] - b.pos[2]) > maxSpan) continue;
          if (Math.hypot(a.pos[0] - cV.pos[0], a.pos[1] - cV.pos[1], a.pos[2] - cV.pos[2]) > maxSpan) continue;
        }
        const nAvg = vNorm([
          a.normal[0] + b.normal[0] + cV.normal[0],
          a.normal[1] + b.normal[1] + cV.normal[1],
          a.normal[2] + b.normal[2] + cV.normal[2]
        ]);
        const shade = 0.84 + 0.16 * clamp(nAvg[0] * 0.35 + nAvg[1] * 0.78 + nAvg[2] * 0.52, -0.5, 1.0);
        emitter.tri(
          vAddScaled(a.pos, a.normal, fillLift),
          vAddScaled(b.pos, b.normal, fillLift),
          vAddScaled(cV.pos, cV.normal, fillLift),
          clamp(paperCol[0] * shade, 0, 1),
          clamp(paperCol[1] * shade, 0, 1),
          clamp(paperCol[2] * shade, 0, 1),
          fillAlpha
        );
      }

      // Contour découpé franc autour du polygone (aligné sur les sommets subdivisés)
      const loop = (mesh.contourLoop && mesh.contourLoop.length >= 3) ? mesh.contourLoop : null;
      const loopLen = loop ? loop.length : mesh.contourCount;
      for (let i = 0; i < loopLen; i++) {
        const ia = loop ? loop[i] : i;
        const ib = loop ? loop[(i + 1) % loopLen] : ((i + 1) % mesh.contourCount);
        const va = projVerts[ia];
        const vb = projVerts[ib];
        if (reliefOn && (!va.hit || !vb.hit)) continue;
        const dx = vb.pos[0] - va.pos[0];
        const dy = vb.pos[1] - va.pos[1];
        const dz = vb.pos[2] - va.pos[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-5 || (reliefOn && len > maxSpan)) continue;
        const nAvg = vNorm([va.normal[0] + vb.normal[0], va.normal[1] + vb.normal[1], va.normal[2] + vb.normal[2]]);
        let side = vCross([dx / len, dy / len, dz / len], nAvg);
        const sLen = Math.hypot(side[0], side[1], side[2]);
        side = sLen > 1e-5 ? [side[0] / sLen, side[1] / sLen, side[2] / sLen] : buildAnyTangent(nAvg);
        const sx = side[0] * wireHalfW, sy = side[1] * wireHalfW, sz = side[2] * wireHalfW;
        const pA = vAddScaled(va.pos, va.normal, wireLift);
        const pB = vAddScaled(vb.pos, vb.normal, wireLift);
        emitter.quad(
          [pA[0] - sx, pA[1] - sy, pA[2] - sz],
          [pA[0] + sx, pA[1] + sy, pA[2] + sz],
          [pB[0] + sx, pB[1] + sy, pB[2] + sz],
          [pB[0] - sx, pB[1] - sy, pB[2] - sz],
          edgeCol[0], edgeCol[1], edgeCol[2], wireAlpha
        );
      }
    }

    // =========================================================================
    // TÊTARD DOODLE PLAT (6 pattes articulées IK 2-os + queue + visage doodle)
    // =========================================================================
    const TADPOLE_LEG_COUNT = 6;
    const TADPOLE_LEG_DEFS = [
      { pair: 0, tripod: 0, side: -1, hipAng: -0.78, restDist: 1.56, restFore: 0.56, upper: 0.62, lower: 0.64, bendSign: 1 },
      { pair: 0, tripod: 1, side:  1, hipAng:  0.78, restDist: 1.56, restFore: 0.56, upper: 0.62, lower: 0.64, bendSign: 1 },
      { pair: 1, tripod: 1, side: -1, hipAng: -1.52, restDist: 1.66, restFore: 0.02, upper: 0.64, lower: 0.66, bendSign: 1 },
      { pair: 1, tripod: 0, side:  1, hipAng:  1.52, restDist: 1.66, restFore: 0.02, upper: 0.64, lower: 0.66, bendSign: 1 },
      { pair: 2, tripod: 0, side: -1, hipAng: -2.26, restDist: 1.58, restFore: -0.58, upper: 0.62, lower: 0.66, bendSign: -1 },
      { pair: 2, tripod: 1, side:  1, hipAng:  2.26, restDist: 1.58, restFore: -0.58, upper: 0.62, lower: 0.66, bendSign: -1 }
    ];

    function buildTadpoleTraits(seed, isEu) {
      const rng = mulberry32((seed >>> 0) ^ 0x7ad901e);
      const hue = isEu ? 212.0 : (rng() * 360.0);
      const wireRgb = isEu ? [0.46, 0.86, 1.0] : hslToRgb01(hue, 92, 70);
      const fillRgb = isEu ? [0.18, 0.52, 0.96] : hslToRgb01(hue, 84, 58);
      const baseRadius = (0.068 + rng() * 0.015) * (isEu ? 1.10 : 1.0);
      return {
        hue,
        wireRgb,
        fillRgb,
        baseRadius,
        headAspect: 1.08 + rng() * 0.14,
        tailLen: 1.75 + rng() * 0.55,
        wobblePhase: rng() * Math.PI * 2.0,
        sizeMult: isEu ? 1.08 : (0.90 + rng() * 0.24)
      };
    }

    function getEffectiveTadpoleRadius(tp, popScaleOpt) {
      const tr = tp.traits;
      const tpScale = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
      const pop = popScaleOpt !== undefined ? popScaleOpt : 1.0;
      return tr.baseRadius * tr.sizeMult * getEffectiveSize(tp) * tpScale * pop;
    }

    function ensureTadpoleState(c, forceRebuild) {
      const lz = ensureLizardState(c, false);
      if (!c.tadpole || forceRebuild || c.tadpole.traitsSeed !== c.seed || c.tadpole.isEu !== Boolean(c.isLocalEuBot)) {
        const traits = buildTadpoleTraits(c.seed, Boolean(c.isLocalEuBot));
        const rng = mulberry32((c.seed >>> 0) ^ 0x6a1c5b);
        let initU = projectToPlane(lz.forward || [0, 0, -1], lz.normal);
        if (Math.hypot(initU[0], initU[1], initU[2]) < 1e-4) initU = buildAnyTangent(lz.normal);
        const axisU = vNorm(initU);
        const axisV = vNorm(vCross(axisU, lz.normal));
        const fU = vDot(lz.forward || axisU, axisU);
        const fV = vDot(lz.forward || axisU, axisV);
        const fL = Math.hypot(fU, fV) || 1.0;
        const fwdU = fU / fL;
        const fwdV = fV / fL;
        const rightU = fwdV;
        const rightV = -fwdU;
        const legs = [];
        for (let i = 0; i < TADPOLE_LEG_COUNT; i++) {
          const def = TADPOLE_LEG_DEFS[i];
          const rU = (fwdU * def.restFore + rightU * (def.side * def.restDist)) * traits.baseRadius;
          const rV = (fwdV * def.restFore + rightV * (def.side * def.restDist)) * traits.baseRadius;
          legs.push({
            def,
            footU: rU,
            footV: rV,
            startU: rU,
            startV: rV,
            targetU: rU,
            targetV: rV,
            stepping: false,
            stepT: 0.0,
            stepDur: 0.14
          });
        }
        c.tadpole = {
          traitsSeed: c.seed,
          isEu: Boolean(c.isLocalEuBot),
          isMono: Boolean(c.monochrome),
          traits,
          phase: c.swimPhase || 0.0,
          tailPhase: rng() * Math.PI * 2.0,
          blinkTimer: 2.0 + rng() * 3.0,
          blinkDur: 0.0,
          axisU,
          axisV,
          prevNormal: lz.normal.slice(),
          prevPos: lz.pos.slice(),
          prevWallIdx: lz.wallIdx | 0,
          velU: 0.0,
          velV: 0.0,
          smoothSwing: 0.0,
          legs,
          rawCenter: lz.pos.slice(),
          rawNormal: lz.normal.slice(),
          smoothCenter: lz.pos.slice(),
          smoothNormal: lz.normal.slice(),
          centerInit: false,
          // Tampons de rendu pré-alloués (zéro GC par frame)
          tmpRing: new Array(16),
          tmpTail: new Array(7),
          tmpSegA: [0, 0, 0],
          tmpSegB: [0, 0, 0],
          tmpP0: [0, 0, 0],
          tmpP1: [0, 0, 0],
          tmpP2: [0, 0, 0],
          tmpP3: [0, 0, 0],
          tmpC0: [0, 0, 0],
          tmpC1: [0, 0, 0],
          tmpC2: [0, 0, 0]
        };
      }
      c.tadpole.isMono = Boolean(c.monochrome);
      return c.tadpole;
    }

    function updateTadpoleEntity(c, dt, scfg) {
      const lz = ensureLizardState(c, false);
      const tp = ensureTadpoleState(c, false);
      const safeDt = Math.min(Math.max(dt, 0.0), 0.08);
      const R = getEffectiveTadpoleRadius(tp, 1.0);
      const fwd = lz.forward || [0, 0, -1];

      // 1. Transport parallèle du repère tangentiel (axisU, axisV)
      let axU = rotMinVec(tp.axisU, tp.prevNormal, lz.normal);
      axU = projectToPlane(axU, lz.normal);
      if (Math.hypot(axU[0], axU[1], axU[2]) < 1e-4) axU = buildAnyTangent(lz.normal);
      tp.axisU = vNorm(axU);
      tp.axisV = vNorm(vCross(tp.axisU, lz.normal));

      // Déplacement géodésique depuis la frame précédente
      let dVec = vSub(lz.pos, tp.prevPos);
      const moveChord = Math.hypot(dVec[0], dVec[1], dVec[2]);
      let duMove = 0.0;
      let dvMove = 0.0;
      let resetFeet = false;
      if (moveChord > 0.65) {
        resetFeet = true;
      } else if (moveChord > 1e-7) {
        if (tp.prevWallIdx !== (lz.wallIdx | 0)) {
          const midN = vNorm([
            tp.prevNormal[0] + lz.normal[0],
            tp.prevNormal[1] + lz.normal[1],
            tp.prevNormal[2] + lz.normal[2]
          ]);
          if (Math.hypot(midN[0], midN[1], midN[2]) > 1e-4) {
            dVec = rotMinVec(dVec, midN, lz.normal);
          }
        }
        duMove = vDot(dVec, tp.axisU);
        dvMove = vDot(dVec, tp.axisV);
      }

      const instVU = safeDt > 1e-4 ? duMove / safeDt : 0.0;
      const instVV = safeDt > 1e-4 ? dvMove / safeDt : 0.0;
      const aVel = 1.0 - Math.exp(-safeDt * 10.0);
      tp.velU += (instVU - tp.velU) * aVel;
      tp.velV += (instVV - tp.velV) * aVel;

      const isSwinging = Boolean(c.swing);
      const swingTarget = isSwinging ? clamp(c.swingEnv || 0.7, 0.0, 1.0) : 0.0;
      tp.smoothSwing += (swingTarget - tp.smoothSwing) * (1.0 - Math.exp(-safeDt * 9.0));
      const spdMag = Math.hypot(tp.velU, tp.velV);
      tp.phase += safeDt * (1.8 + spdMag * 9.0 + tp.smoothSwing * 7.5);
      tp.tailPhase += safeDt * (3.2 + spdMag * 18.0 + tp.smoothSwing * 14.0);

      // Clignement périodique des yeux doodle
      if (tp.blinkDur > 0.0) {
        tp.blinkDur = Math.max(0.0, tp.blinkDur - safeDt);
      } else {
        tp.blinkTimer -= safeDt;
        if (tp.blinkTimer <= 0.0) {
          tp.blinkDur = 0.14;
          tp.blinkTimer = 2.8 + ((Math.sin(tp.phase * 7.3 + (c.seed & 255)) * 0.5 + 0.5) * 2.8);
        }
      }

      // 2. Démarche en trépied alterné pour les 6 pattes articulées
      let fU = vDot(fwd, tp.axisU);
      let fV = vDot(fwd, tp.axisV);
      const fL = Math.hypot(fU, fV);
      if (fL > 1e-4) {
        fU /= fL;
        fV /= fL;
      } else {
        fU = 1.0;
        fV = 0.0;
      }
      const rU = fV;
      const rV = -fU;

      const legs = tp.legs;
      let tripod0Busy = false;
      let tripod1Busy = false;
      for (let i = 0; i < TADPOLE_LEG_COUNT; i++) {
        const leg = legs[i];
        if (resetFeet) {
          const restU = (fU * leg.def.restFore + rU * (leg.def.side * leg.def.restDist)) * R;
          const restV = (fV * leg.def.restFore + rV * (leg.def.side * leg.def.restDist)) * R;
          leg.footU = restU;
          leg.footV = restV;
          leg.startU = restU;
          leg.startV = restV;
          leg.targetU = restU;
          leg.targetV = restV;
          leg.stepping = false;
          leg.stepT = 0.0;
        } else {
          leg.footU -= duMove;
          leg.footV -= dvMove;
          leg.startU -= duMove;
          leg.startV -= dvMove;
          leg.targetU -= duMove;
          leg.targetV -= dvMove;
          if (leg.stepping) {
            if (leg.def.tripod === 0) tripod0Busy = true;
            else tripod1Busy = true;
          }
        }
      }

      const stepThresh = Math.max(0.016, R * 0.56);
      const strideLead = clamp(spdMag * 0.14, 0.0, R * 0.62);
      const stepDurBase = isSwinging ? 0.085 : clamp(0.155 / Math.max(0.45, params.speed * (0.7 + spdMag * 2.4)), 0.065, 0.22);
      const vDirLen = Math.hypot(tp.velU, tp.velV);
      const leadDirU = vDirLen > 0.02 ? tp.velU / vDirLen : fU;
      const leadDirV = vDirLen > 0.02 ? tp.velV / vDirLen : fV;

      for (let i = 0; i < TADPOLE_LEG_COUNT; i++) {
        const leg = legs[i];
        const def = leg.def;
        const restU = (fU * def.restFore + rU * (def.side * def.restDist)) * R;
        const restV = (fV * def.restFore + rV * (def.side * def.restDist)) * R;
        if (leg.stepping) {
          leg.stepT += safeDt / Math.max(0.04, leg.stepDur);
          if (leg.stepT >= 1.0) {
            leg.footU = leg.targetU;
            leg.footV = leg.targetV;
            leg.stepping = false;
            leg.stepT = 0.0;
          } else {
            const s = leg.stepT * leg.stepT * (3.0 - 2.0 * leg.stepT);
            leg.footU = leg.startU + (leg.targetU - leg.startU) * s;
            leg.footV = leg.startV + (leg.targetV - leg.startV) * s;
          }
        } else {
          const errU = leg.footU - restU;
          const errV = leg.footV - restV;
          const distErr = Math.hypot(errU, errV);
          const otherBusy = def.tripod === 0 ? tripod1Busy : tripod0Busy;
          const swingKick = isSwinging && distErr > stepThresh * 0.25;
          const urgent = distErr > stepThresh * 1.65;
          const maxReach = (def.upper + def.lower) * R * 1.08;
          if (urgent || distErr > maxReach || (distErr > stepThresh && !otherBusy) || swingKick) {
            leg.stepping = true;
            leg.stepT = 0.0;
            leg.stepDur = stepDurBase;
            leg.startU = leg.footU;
            leg.startV = leg.footV;
            const wiggle = isSwinging ? Math.sin(tp.phase * 3.0 + i * 1.1) * R * 0.34 : 0.0;
            leg.targetU = restU + leadDirU * (strideLead + wiggle);
            leg.targetV = restV + leadDirV * (strideLead + wiggle);
            if (def.tripod === 0) tripod0Busy = true;
            else tripod1Busy = true;
          }
        }
      }

      tp.prevNormal = lz.normal.slice();
      tp.prevPos = lz.pos.slice();
      tp.prevWallIdx = lz.wallIdx | 0;

      // 3. Centre & normale lissés pour la caméra Top-Down / Centrale
      tp.rawCenter[0] = lz.pos[0];
      tp.rawCenter[1] = lz.pos[1];
      tp.rawCenter[2] = lz.pos[2];
      tp.rawNormal[0] = lz.normal[0];
      tp.rawNormal[1] = lz.normal[1];
      tp.rawNormal[2] = lz.normal[2];
      if (!tp.centerInit || moveChord > 0.65) {
        tp.smoothCenter = tp.rawCenter.slice();
        tp.smoothNormal = tp.rawNormal.slice();
        tp.centerInit = true;
      } else {
        const aC = 1.0 - Math.exp(-safeDt * 12.0);
        tp.smoothCenter[0] += (tp.rawCenter[0] - tp.smoothCenter[0]) * aC;
        tp.smoothCenter[1] += (tp.rawCenter[1] - tp.smoothCenter[1]) * aC;
        tp.smoothCenter[2] += (tp.rawCenter[2] - tp.smoothCenter[2]) * aC;
        const nMix = [
          tp.smoothNormal[0] + (tp.rawNormal[0] - tp.smoothNormal[0]) * aC,
          tp.smoothNormal[1] + (tp.rawNormal[1] - tp.smoothNormal[1]) * aC,
          tp.smoothNormal[2] + (tp.rawNormal[2] - tp.smoothNormal[2]) * aC
        ];
        tp.smoothNormal = vNorm(nMix);
      }
    }

    function drawTadpoleCreature3D(c, scfg, popScale, alphaMul, onlyWireForMorph, onlyFillForMorph) {
      const lz = ensureLizardState(c, false);
      const tp = ensureTadpoleState(c, false);
      const tr = tp.traits;
      const mono = Boolean(c.monochrome);
      const wireCol = mono ? [0.96, 0.98, 1.0] : tr.wireRgb;
      const fillCol = mono ? [0.78, 0.82, 0.88] : tr.fillRgb;

      const R = getEffectiveTadpoleRadius(tp, popScale);
      const isRemote = c !== localPlayer;
      const headSegs = isRemote ? 10 : 14;
      const tailSegs = isRemote ? 4 : 6;
      const allowRoof = cfgAllowRoof();
      const reliefOn = isReliefWalkActive();

      const axU = tp.axisU;
      const axV = tp.axisV;
      const fwd = lz.forward || [0, 0, -1];
      let fU = vDot(fwd, axU);
      let fV = vDot(fwd, axV);
      const fL = Math.hypot(fU, fV);
      if (fL > 1e-4) {
        fU /= fL;
        fV /= fL;
      } else {
        fU = 1.0;
        fV = 0.0;
      }
      const rU = fV;
      const rV = -fU;

      const fillLift = reliefOn ? 0.0052 : 0.0038;
      const wireLift = reliefOn ? 0.0076 : 0.0058;
      const wireHalfW = Math.max(0.0018, 0.026 * R);
      const legHalfW = Math.max(0.0015, 0.021 * R);
      const fillAlpha = 0.14 * alphaMul;
      const wireAlpha = 0.96 * alphaMul;
      const maxSpan = Math.max(0.24, R * 2.4);
      const tmpP0 = tp.tmpP0;
      const tmpP1 = tp.tmpP1;
      const tmpP2 = tp.tmpP2;
      const tmpP3 = tp.tmpP3;
      const tmpC0 = tp.tmpC0;
      const tmpC1 = tp.tmpC1;
      const tmpC2 = tp.tmpC2;

      function emitRibbon(pA, nA, pB, nB, hw, lift, colR, colG, colB, a) {
        const dx = pB[0] - pA[0];
        const dy = pB[1] - pA[1];
        const dz = pB[2] - pA[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-5 || (reliefOn && len > maxSpan)) return;
        const nX = nA[0] + nB[0], nY = nA[1] + nB[1], nZ = nA[2] + nB[2];
        const nL = Math.hypot(nX, nY, nZ) || 1.0;
        const nx = nX / nL, ny = nY / nL, nz = nZ / nL;
        const tx = dx / len, ty = dy / len, tz = dz / len;
        let sx = ty * nz - tz * ny;
        let sy = tz * nx - tx * nz;
        let sz = tx * ny - ty * nx;
        const sL = Math.hypot(sx, sy, sz);
        if (sL < 1e-5) return;
        const sc = hw / sL;
        sx *= sc; sy *= sc; sz *= sc;
        const ax = pA[0] + nA[0] * lift, ay = pA[1] + nA[1] * lift, az = pA[2] + nA[2] * lift;
        const bx = pB[0] + nB[0] * lift, by = pB[1] + nB[1] * lift, bz = pB[2] + nB[2] * lift;
        tmpP0[0] = ax - sx; tmpP0[1] = ay - sy; tmpP0[2] = az - sz;
        tmpP1[0] = ax + sx; tmpP1[1] = ay + sy; tmpP1[2] = az + sz;
        tmpP2[0] = bx + sx; tmpP2[1] = by + sy; tmpP2[2] = bz + sz;
        tmpP3[0] = bx - sx; tmpP3[1] = by - sy; tmpP3[2] = bz - sz;
        emitter.quad(tmpP0, tmpP1, tmpP2, tmpP3, colR, colG, colB, a);
      }

      function emitSubdivWire(uA, vA, uB, vB, hw, colR, colG, colB, a, steps) {
        let prevPt = null;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const pt = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axU, axV, uA + (uB - uA) * t, vA + (vB - vA) * t, allowRoof);
          if (prevPt && (!reliefOn || (prevPt.hit && pt.hit))) {
            emitRibbon(prevPt.pos, prevPt.normal, pt.pos, pt.normal, hw, wireLift, colR, colG, colB, a);
          }
          prevPt = pt;
        }
      }

      function emitJointDot(uC, vC, rad, colR, colG, colB, a) {
        const pt = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axU, axV, uC, vC, allowRoof);
        if (reliefOn && !pt.hit) return;
        const n = pt.normal;
        const p = pt.pos;
        const lift = wireLift + 0.0006;
        const cx = p[0] + n[0] * lift, cy = p[1] + n[1] * lift, cz = p[2] + n[2] * lift;
        const rx = axU[0] * rad, ry = axU[1] * rad, rz = axU[2] * rad;
        const ux = axV[0] * rad, uy = axV[1] * rad, uz = axV[2] * rad;
        tmpP0[0] = cx - rx - ux; tmpP0[1] = cy - ry - uy; tmpP0[2] = cz - rz - uz;
        tmpP1[0] = cx + rx - ux; tmpP1[1] = cy + ry - uy; tmpP1[2] = cz + rz - uz;
        tmpP2[0] = cx + rx + ux; tmpP2[1] = cy + ry + uy; tmpP2[2] = cz + rz + uz;
        tmpP3[0] = cx - rx + ux; tmpP3[1] = cy - ry + uy; tmpP3[2] = cz - rz + uz;
        emitter.quad(tmpP0, tmpP1, tmpP2, tmpP3, colR, colG, colB, a);
      }

      // 1. Tête/corps rond doodle avec léger wobble organique
      const breath = 1.0 + Math.sin(tp.phase * 0.9) * 0.035 + tp.smoothSwing * 0.08;
      const headLenR = R * tr.headAspect * breath;
      const headWidR = R * breath;
      const centerPt = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axU, axV, 0.0, 0.0, allowRoof);
      const ring = tp.tmpRing;
      for (let i = 0; i < headSegs; i++) {
        const ang = (i * Math.PI * 2.0) / headSegs;
        const wob = 1.0 + 0.045 * Math.sin(ang * 3.0 + tp.phase * 1.1 + tr.wobblePhase) + 0.025 * Math.cos(ang * 2.0 - tp.phase * 0.8);
        const locF = Math.cos(ang) * headLenR * wob;
        const locR = Math.sin(ang) * headWidR * wob;
        const u = fU * locF + rU * locR;
        const v = fV * locF + rV * locR;
        ring[i] = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axU, axV, u, v, allowRoof);
      }

      if (!onlyWireForMorph) {
        tmpC0[0] = centerPt.pos[0] + centerPt.normal[0] * fillLift;
        tmpC0[1] = centerPt.pos[1] + centerPt.normal[1] * fillLift;
        tmpC0[2] = centerPt.pos[2] + centerPt.normal[2] * fillLift;
        for (let i = 0; i < headSegs; i++) {
          const aPt = ring[i];
          const bPt = ring[(i + 1) % headSegs];
          if (reliefOn && (!aPt.hit || !bPt.hit || !centerPt.hit)) continue;
          tmpC1[0] = aPt.pos[0] + aPt.normal[0] * fillLift;
          tmpC1[1] = aPt.pos[1] + aPt.normal[1] * fillLift;
          tmpC1[2] = aPt.pos[2] + aPt.normal[2] * fillLift;
          tmpC2[0] = bPt.pos[0] + bPt.normal[0] * fillLift;
          tmpC2[1] = bPt.pos[1] + bPt.normal[1] * fillLift;
          tmpC2[2] = bPt.pos[2] + bPt.normal[2] * fillLift;
          emitter.tri(tmpC0, tmpC1, tmpC2, fillCol[0], fillCol[1], fillCol[2], fillAlpha);
        }
      }
      if (onlyFillForMorph) return;

      // Contour filaire doodle de la tête
      for (let i = 0; i < headSegs; i++) {
        const aPt = ring[i];
        const bPt = ring[(i + 1) % headSegs];
        if (reliefOn && (!aPt.hit || !bPt.hit)) continue;
        emitRibbon(aPt.pos, aPt.normal, bPt.pos, bPt.normal, wireHalfW, wireLift, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
      }

      // 2. Queue de têtard ondulante en trait souple
      const tailLenM = R * tr.tailLen;
      const tailAmp = R * (0.28 + 0.16 * tp.smoothSwing);
      for (let s = 0; s <= tailSegs; s++) {
        const t = s / tailSegs;
        const backDist = headLenR * 0.90 + t * tailLenM;
        const wave = Math.sin(tp.tailPhase - t * 4.4) * tailAmp * Math.pow(t, 0.85);
        const u = -fU * backDist + rU * wave;
        const v = -fV * backDist + rV * wave;
        tp.tmpTail[s] = projectSurfaceUV(lz.pos, lz.normal, lz.wallIdx, axU, axV, u, v, allowRoof);
      }
      for (let s = 0; s < tailSegs; s++) {
        const tMid = (s + 0.5) / tailSegs;
        const aPt = tp.tmpTail[s];
        const bPt = tp.tmpTail[s + 1];
        if (reliefOn && (!aPt.hit || !bPt.hit)) continue;
        const hw = wireHalfW * (1.28 - 0.82 * tMid);
        emitRibbon(aPt.pos, aPt.normal, bPt.pos, bPt.normal, hw, wireLift, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
      }

      // 3. 6 pattes articulées IK 2-os planaires (hanche -> genou -> pied)
      const legs = tp.legs;
      const subdivSteps = isRemote ? 1 : 2;
      for (let i = 0; i < TADPOLE_LEG_COUNT; i++) {
        const leg = legs[i];
        const def = leg.def;
        const hipAng = def.hipAng;
        const hipLocF = Math.cos(hipAng) * headLenR * 0.92;
        const hipLocR = Math.sin(hipAng) * headWidR * 0.92;
        const hU = fU * hipLocF + rU * hipLocR;
        const hV = fV * hipLocF + rV * hipLocR;

        const footU = leg.footU * popScale;
        const footV = leg.footV * popScale;
        const stepLiftArc = leg.stepping ? Math.sin(leg.stepT * Math.PI) * R * 0.16 : 0.0;
        const fEffU = footU + fU * stepLiftArc * 0.3;
        const fEffV = footV + fV * stepLiftArc * 0.3;

        const L1 = def.upper * R * 1.15;
        const L2 = def.lower * R * 1.15;
        const dx = fEffU - hU;
        const dy = fEffV - hV;
        let d = Math.hypot(dx, dy);
        const maxD = Math.max(1e-4, (L1 + L2) * 0.98);
        const minD = Math.max(1e-4, Math.abs(L1 - L2) + 0.002);
        d = clamp(d, minD, maxD);
        const invRaw = Math.hypot(dx, dy) > 1e-5 ? (1.0 / Math.hypot(dx, dy)) : 0.0;
        const ux = invRaw > 0 ? dx * invRaw : rU * def.side;
        const uy = invRaw > 0 ? dy * invRaw : rV * def.side;
        const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2.0 * L1 * d), -1.0, 1.0);
        const sinA = Math.sqrt(Math.max(0.0, 1.0 - cosA * cosA));
        // Choisir la perpendiculaire qui plie le genou vers l'avant (paires 0/1) ou vers l'arrière (paire 2)
        let px = -uy;
        let py = ux;
        const prefDirU = fU * def.bendSign;
        const prefDirV = fV * def.bendSign;
        if (px * prefDirU + py * prefDirV < 0.0) {
          px = -px;
          py = -py;
        }
        const kU = hU + (ux * cosA + px * sinA) * L1;
        const kV = hV + (uy * cosA + py * sinA) * L1;
        const tipU = hU + ux * d;
        const tipV = hV + uy * d;

        emitSubdivWire(hU, hV, kU, kV, legHalfW, wireCol[0], wireCol[1], wireCol[2], wireAlpha, subdivSteps);
        emitSubdivWire(kU, kV, tipU, tipV, legHalfW * 0.86, wireCol[0], wireCol[1], wireCol[2], wireAlpha, subdivSteps);
        emitJointDot(kU, kV, legHalfW * 1.45, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
        emitJointDot(tipU, tipV, legHalfW * 1.65, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
      }

      // 4. Visage doodle : 2 yeux (clignement / joie swing) + petit sourire
      const isBlinking = tp.blinkDur > 0.0;
      const isHappy = tp.smoothSwing > 0.20;
      const eyeFwd = headLenR * 0.36;
      const eyeLat = headWidR * 0.36;
      const eyeRad = R * 0.14;
      for (let side = -1; side <= 1; side += 2) {
        const eU = fU * eyeFwd + rU * (side * eyeLat);
        const eV = fV * eyeFwd + rV * (side * eyeLat);
        if (isHappy) {
          // Arc de joie ^
          emitSubdivWire(eU - rU * eyeRad * 0.9, eV - rV * eyeRad * 0.9, eU + fU * eyeRad * 0.7, eV + fV * eyeRad * 0.7, wireHalfW * 0.85, wireCol[0], wireCol[1], wireCol[2], wireAlpha, 1);
          emitSubdivWire(eU + fU * eyeRad * 0.7, eV + fV * eyeRad * 0.7, eU + rU * eyeRad * 0.9, eV + rV * eyeRad * 0.9, wireHalfW * 0.85, wireCol[0], wireCol[1], wireCol[2], wireAlpha, 1);
        } else if (isBlinking) {
          emitSubdivWire(eU - rU * eyeRad * 0.9, eV - rV * eyeRad * 0.9, eU + rU * eyeRad * 0.9, eV + rV * eyeRad * 0.9, wireHalfW * 0.85, wireCol[0], wireCol[1], wireCol[2], wireAlpha, 1);
        } else {
          emitJointDot(eU, eV, eyeRad, wireCol[0], wireCol[1], wireCol[2], wireAlpha);
        }
      }
      // Petit sourire doodle à l'avant du visage
      const mouthFwd = headLenR * 0.62;
      const mouthW = headWidR * 0.24;
      const mouthDip = headLenR * (isHappy ? 0.14 : 0.08);
      const mL_U = fU * mouthFwd - rU * mouthW;
      const mL_V = fV * mouthFwd - rV * mouthW;
      const mM_U = fU * (mouthFwd - mouthDip);
      const mM_V = fV * (mouthFwd - mouthDip);
      const mR_U = fU * mouthFwd + rU * mouthW;
      const mR_V = fV * mouthFwd + rV * mouthW;
      emitSubdivWire(mL_U, mL_V, mM_U, mM_V, wireHalfW * 0.72, wireCol[0], wireCol[1], wireCol[2], wireAlpha, 1);
      emitSubdivWire(mM_U, mM_V, mR_U, mR_V, wireHalfW * 0.72, wireCol[0], wireCol[1], wireCol[2], wireAlpha, 1);
    }

    function captureCreatureGeometry(c, form, scfg, scratchOpt) {
      const prevEm = emitter;
      emitter = morphSnapEmitter;
      morphSnapEmitter.reset();
      morphSnapEmitter.setStyle("fill");
      lastCapturedOcBiases = null;
      try {
        if (form === "ptero") {
          drawPteroCreature3D(c, 1.0, 1.0);
        } else if (form === "tache") {
          drawTacheCreature3D(c, scfg, 1.0, 1.0, true);
        } else if (form === "octopus") {
          drawOctopusCreature3D(c, scfg, 1.0, 1.0, true);
        } else if (form === "paper") {
          drawPaperCreature3D(c, scfg, 1.0, 1.0, true);
        } else if (form === "tadpole") {
          drawTadpoleCreature3D(c, scfg, 1.0, 1.0, true, false);
        } else {
          const fr = xyToSphereFrame(c.x, c.y, scfg);
          drawLizardCreature3D(c, fr, scfg, 1.0, 1.0);
        }
      } catch (_) {}
      const snap = captureEmitterTriangles(morphSnapEmitter, (form === "octopus" && lastCapturedOcBiases) ? null : scratchOpt);
      if (form === "octopus" && lastCapturedOcBiases && snap) {
        snap.biases = lastCapturedOcBiases;
      }
      emitter = prevEm;
      return snap;
    }

    function captureActiveMorphGeometry(c, scfg) {
      if (!c || !c.morph || !c.morph.active) return null;
      const tmpEm = MeshEmitter(5200);
      tmpEm.setStyle("fill");
      try {
        drawMorphCreature3D(c, scfg, 1.0, 1.0, tmpEm);
      } catch (_) {}
      const snap = captureEmitterTriangles(tmpEm);
      return (snap && snap.count > 0) ? snap : null;
    }

    function findLandingWallForPtero(pt, forceFlatWalls, forceAll = false) {
      const pos = pt && pt.pos ? pt.pos : [0, 0.65, 0];
      const fwd = pt ? pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.45) : [0, 0, -1];
      if (!forceFlatWalls && isReliefWalkActive(forceAll) && window.H2SurfaceSnap) {
        const sc = getReliefSceneContext(forceAll);
        const dirs = [
          fwd,
          [0, -1, 0],
          vNorm([fwd[0], -0.45, fwd[2]])
        ];
        let bestHit = null;
        for (let i = 0; i < dirs.length; i++) {
          const h = window.H2SurfaceSnap.raycastSurfaces(sc, pos, dirs[i], 3.5);
          if (h && h.hit && (!bestHit || h.dist < bestHit.dist)) {
            bestHit = h;
          }
        }
        if (bestHit) {
          const n = vNorm(bestHit.normal);
          return { point: bestHit.point.slice(), normal: n, wallIdx: findNearestWallIdx(bestHit.point) };
        }
      }
      // Privilégier le mur le plus proche (ou très proche devant) pour que le lézard apparaisse près de la ptéromouche
      let bestDist = Infinity;
      let bestWall = 0;
      let bestPt = pos.slice();
      for (let i = 0; i < planes.length; i++) {
        const pl = planes[i];
        const sd = vDot(pl.normal, pos) - pl.d;
        if (sd >= 0 && sd < bestDist) {
          bestDist = sd;
          bestWall = i;
          bestPt = vAddScaled(pos, pl.normal, -sd);
        }
      }
      const rayHit = rayRoomDistance(pos, fwd, planes);
      if (rayHit && rayHit.hit && rayHit.t <= Math.min(0.85, bestDist * 1.45)) {
        bestWall = clamp(rayHit.wallIdx | 0, 0, Math.max(0, planes.length - 1));
        bestPt = rayHit.point;
      }
      const wallIdx = clamp(bestWall | 0, 0, Math.max(0, planes.length - 1));
      const normal = planes[wallIdx] ? planes[wallIdx].normal.slice() : [0, 0, 1];
      const point = clampInsidePlanes(bestPt, planes);
      return { point, normal, wallIdx };
    }

    function smootherstep01(x) {
      const t = clamp(x, 0.0, 1.0);
      return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    }

    // Transition caméra Bézier lors d'une métamorphose locale ou d'un clic sur sprite
    const camMorphTransition = {
      active: false,
      elapsed: 0.0,
      duration: 1.05,
      fromEye: [0, 0.6, 0],
      ctrlEye: [0, 0.6, 0],
      fromLook: [0, 0.6, -1],
      fromUp: [0, 1, 0],
      fromFov: 60.0,
      targetFov: 74.0
    };

    function startCameraMorphTransition(toForm, anchorPos, anchorNormal, targetEyeOpt, preCamPoseOpt) {
      if (!activeCamera) return;
      const curPose = preCamPoseOpt
        ? { position: preCamPoseOpt.eye, direction: preCamPoseOpt.dir, up: preCamPoseOpt.up }
        : (typeof activeCamera.getEffectivePose === "function"
          ? activeCamera.getEffectivePose()
          : { position: activeCamera.position ? activeCamera.position.slice() : [0, 0.6, 0], direction: [0, 0, -1], up: [0, 1, 0] });
      const curEye = preCamPoseOpt ? preCamPoseOpt.eye.slice(0, 3) : (droneEyePos ? droneEyePos.slice() : curPose.position.slice(0, 3));
      const curDir = vNorm(curPose.direction || [0, 0, -1]);
      camMorphTransition.fromEye = curEye;
      camMorphTransition.fromLook = vAddScaled(curEye, curDir, 0.65);
      camMorphTransition.fromUp = preCamPoseOpt ? preCamPoseOpt.up.slice(0, 3) : (droneTpsUp ? droneTpsUp.slice() : (curPose.up ? curPose.up.slice(0, 3) : [0, 1, 0]));
      camMorphTransition.fromFov = preCamPoseOpt ? preCamPoseOpt.fov : (Number(activeCamera.fov) || 62.0);
      camMorphTransition.targetFov = toForm === "ptero"
        ? 78.0
        : (toForm === "tadpole"
          ? (params.tadpoleCamMode === "center" ? TADPOLE_CENTER_FOVS[focusZoomLevel] : TADPOLE_TOPDOWN_FOVS[focusZoomLevel])
          : ((toForm === "tache" || toForm === "paper")
            ? ((toForm === "paper" ? params.paperCamMode : params.tacheCamMode) === "center" ? TACHE_CENTER_FOVS[focusZoomLevel] : TACHE_TOPDOWN_FOVS[focusZoomLevel])
            : 58.0));
      const dstEye = Array.isArray(targetEyeOpt) ? targetEyeOpt : curEye;
      let side = vCross(curDir, [0, 1, 0]);
      side = Math.hypot(side[0], side[1], side[2]) > 1e-4 ? vNorm(side) : [1, 0, 0];
      // Point de contrôle entre les deux positions CAMÉRA (jamais à travers la créature)
      let mid = [
        (curEye[0] + dstEye[0]) * 0.5 + side[0] * (toForm === "ptero" ? 0.14 : -0.12) + (anchorNormal ? anchorNormal[0] * 0.14 : 0),
        (curEye[1] + dstEye[1]) * 0.5 + 0.08,
        (curEye[2] + dstEye[2]) * 0.5 + side[2] * (toForm === "ptero" ? 0.14 : -0.12) + (anchorNormal ? anchorNormal[2] * 0.14 : 0)
      ];
      // Garantir que ctrlEye reste bien dégagé de anchorPos (>= 0.42m)
      if (anchorPos) {
        const away = vSub(mid, anchorPos);
        const aLen = Math.hypot(away[0], away[1], away[2]);
        if (aLen < 0.42) {
          const pushDir = aLen > 1e-4 ? [away[0] / aLen, away[1] / aLen, away[2] / aLen] : (anchorNormal || [0, 0, 1]);
          mid = vAddScaled(anchorPos, pushDir, 0.44);
        }
      }
      camMorphTransition.ctrlEye = clampPointInsideRoom(mid, 0.16);
      camMorphTransition.elapsed = 0.0;
      camMorphTransition.duration = params.morphDuration || 3.0;
      camMorphTransition.active = true;
    }

    function slerpUnitVec3(a, b, t) {
      const an = vNorm(a || [0, 0, -1]);
      const bn = vNorm(b || [0, 0, -1]);
      const dot = clamp(an[0] * bn[0] + an[1] * bn[1] + an[2] * bn[2], -1.0, 1.0);
      if (dot > 0.9995) {
        return vNorm([
          an[0] + (bn[0] - an[0]) * t,
          an[1] + (bn[1] - an[1]) * t,
          an[2] + (bn[2] - an[2]) * t
        ]);
      }
      if (dot < -0.999) {
        const axis = buildAnyTangent(an);
        return vNorm(rotateAroundAxis(an, axis, Math.PI * t));
      }
      const theta = Math.acos(dot) * clamp(t, 0.0, 1.0);
      const rel = vNorm([
        bn[0] - an[0] * dot,
        bn[1] - an[1] * dot,
        bn[2] - an[2] * dot
      ]);
      const cs = Math.cos(theta);
      const sn = Math.sin(theta);
      return vNorm([
        an[0] * cs + rel[0] * sn,
        an[1] * cs + rel[1] * sn,
        an[2] * cs + rel[2] * sn
      ]);
    }

    const alienCamTransition = {
      active: false,
      elapsed: 0.0,
      duration: 0.78,
      fromEye: [0.0, 0.6, 0.0],
      fromDir: [0.0, 0.0, -1.0],
      fromUp: [0.0, 1.0, 0.0],
      fromFov: 60.0,
      underlyingOverride: null,
      underlyingFov: 60.0,
      underlyingPos: null
    };

    function captureLiveCamState() {
      if (!activeCamera) {
        return {
          eye: [0.0, 0.6, 0.0],
          dir: [0.0, 0.0, -1.0],
          up: [0.0, 1.0, 0.0],
          fov: 60.0
        };
      }
      const ep = typeof activeCamera.getEffectivePose === "function"
        ? activeCamera.getEffectivePose()
        : {
            position: activeCamera.position ? activeCamera.position.slice(0, 3) : [0.0, 0.6, 0.0],
            direction: typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : [0.0, 0.0, -1.0],
            up: [0.0, 1.0, 0.0]
          };
      return {
        eye: ep && Array.isArray(ep.position) ? ep.position.slice(0, 3) : [0.0, 0.6, 0.0],
        dir: vNorm((ep && ep.direction) || [0.0, 0.0, -1.0]),
        up: vNorm((ep && ep.up) || [0.0, 1.0, 0.0]),
        fov: Number(activeCamera.fov) || 60.0
      };
    }

    function isCenterModeActiveForCamTransition() {
      if (isPteroForm(localPlayer)) return params.pteroFlightMode === "center";
      if (isTacheForm(localPlayer)) return params.tacheCamMode === "center";
      if (isPaperForm(localPlayer)) return params.paperCamMode === "center";
      if (isTadpoleForm(localPlayer)) return params.tadpoleCamMode === "center";
      return params.cameraMode === "center";
    }

    function unwrapAlienCamTransitionBeforeStep() {
      if (!alienCamTransition.active || !activeCamera) return;
      if (activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
        activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
      }
      if (Number.isFinite(alienCamTransition.underlyingFov)) {
        activeCamera.fov = alienCamTransition.underlyingFov;
      }
      if (Array.isArray(alienCamTransition.underlyingPos) && Array.isArray(activeCamera.position)) {
        activeCamera.position[0] = alienCamTransition.underlyingPos[0];
        activeCamera.position[1] = alienCamTransition.underlyingPos[1];
        activeCamera.position[2] = alienCamTransition.underlyingPos[2];
      }
    }

    function applyAlienCamTransitionAfterStep(dt) {
      if (!alienCamTransition.active || !activeCamera) return;
      if (isCenterModeActiveForCamTransition() || params.cameraMode === "drone") {
        if (Number.isFinite(Number(activeCamera.targetYawDeg))) activeCamera.yawDeg = Number(activeCamera.targetYawDeg);
        if (Number.isFinite(Number(activeCamera.targetPitchDeg))) activeCamera.pitchDeg = Number(activeCamera.targetPitchDeg);
        if (Number.isFinite(Number(activeCamera.targetFov))) activeCamera.fov = Number(activeCamera.targetFov);
      }
      const dst = captureLiveCamState();
      alienCamTransition.underlyingOverride = (activeCamera._poseOverride && !activeCamera._poseOverride._alienBlend)
        ? activeCamera._poseOverride
        : null;
      alienCamTransition.underlyingFov = dst.fov;
      alienCamTransition.underlyingPos = Array.isArray(activeCamera.position) ? activeCamera.position.slice(0, 3) : null;

      alienCamTransition.elapsed += Math.max(0.0, Number(dt) || 0.0);
      const raw = clamp(alienCamTransition.elapsed / Math.max(0.12, alienCamTransition.duration), 0.0, 1.0);
      if (raw >= 1.0) {
        alienCamTransition.active = false;
        if (activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
        return;
      }
      const u = smootherstep01(raw);
      const inv = 1.0 - u;
      const fromE = alienCamTransition.fromEye;
      const toE = dst.eye;
      const dist = Math.hypot(toE[0] - fromE[0], toE[1] - fromE[1], toE[2] - fromE[2]);
      let ctrl = [
        (fromE[0] + toE[0]) * 0.5,
        (fromE[1] + toE[1]) * 0.5,
        (fromE[2] + toE[2]) * 0.5
      ];
      if (dist > 0.12) {
        let side = vCross(alienCamTransition.fromDir, [0.0, 1.0, 0.0]);
        side = Math.hypot(side[0], side[1], side[2]) > 1e-4 ? vNorm(side) : [1.0, 0.0, 0.0];
        ctrl[0] += side[0] * 0.10;
        ctrl[1] += 0.06;
        ctrl[2] += side[2] * 0.10;
        const focusPt = typeof api !== "undefined" && typeof api.getFocusPoint === "function" ? api.getFocusPoint() : null;
        if (focusPt) {
          const dFrom = Math.hypot(fromE[0] - focusPt[0], fromE[1] - focusPt[1], fromE[2] - focusPt[2]);
          const dTo = Math.hypot(toE[0] - focusPt[0], toE[1] - focusPt[1], toE[2] - focusPt[2]);
          if (dFrom > 0.28 && dTo > 0.28) {
            const away = vSub(ctrl, focusPt);
            const aLen = Math.hypot(away[0], away[1], away[2]);
            if (aLen < 0.34) {
              const pushDir = aLen > 1e-4 ? [away[0] / aLen, away[1] / aLen, away[2] / aLen] : [0.0, 1.0, 0.0];
              ctrl = vAddScaled(focusPt, pushDir, 0.36);
            }
          }
        }
        ctrl = clampPointInsideRoom(ctrl, 0.12);
      }
      const blendedEye = [
        inv * inv * fromE[0] + 2.0 * inv * u * ctrl[0] + u * u * toE[0],
        inv * inv * fromE[1] + 2.0 * inv * u * ctrl[1] + u * u * toE[1],
        inv * inv * fromE[2] + 2.0 * inv * u * ctrl[2] + u * u * toE[2]
      ];
      const blendedDir = slerpUnitVec3(alienCamTransition.fromDir, dst.dir, u);
      const rawUp = slerpUnitVec3(alienCamTransition.fromUp, dst.up, u);
      const projUp = projectToPlane(rawUp, blendedDir);
      const blendedUp = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? vNorm(projUp) : buildAnyTangent(blendedDir);
      const blendedFov = alienCamTransition.fromFov * inv + dst.fov * u;
      activeCamera._poseOverride = {
        _alienBlend: true,
        position: blendedEye,
        direction: blendedDir,
        up: blendedUp
      };
      activeCamera.fov = blendedFov;
    }

    function beginAlienCamTransition(prePose, durationOpt) {
      if (!activeCamera || !prePose) return;
      if (!(localPlayer && localPlayer.morph && localPlayer.morph.active)) {
        camMorphTransition.active = false;
      }
      alienCamTransition.active = true;
      alienCamTransition.elapsed = 0.0;
      alienCamTransition.duration = clamp(Number(durationOpt) || 0.78, 0.25, 1.8);
      alienCamTransition.fromEye = prePose.eye.slice(0, 3);
      alienCamTransition.fromDir = prePose.dir.slice(0, 3);
      alienCamTransition.fromUp = prePose.up.slice(0, 3);
      alienCamTransition.fromFov = Number(prePose.fov) || 60.0;
      alienCamTransition.underlyingOverride = (activeCamera._poseOverride && !activeCamera._poseOverride._alienBlend)
        ? activeCamera._poseOverride
        : null;
      alienCamTransition.underlyingFov = Number(activeCamera.fov) || alienCamTransition.fromFov;
      alienCamTransition.underlyingPos = Array.isArray(activeCamera.position) ? activeCamera.position.slice(0, 3) : null;
      applyAlienCamTransitionAfterStep(0.0);
    }

    function startCreatureMorph(c, targetForm, scfg, options) {
      if (!c || !isAnyHybridActive()) return;
      const opts = options || {};
      const fromForm = normalizeEntityForm(c.form);
      const toForm = normalizeEntityForm(targetForm);
      // Capturer la pose caméra exacte avant désactivation éventuelle de mouchePterodactyle
      let preCamPose = null;
      if (c === localPlayer && activeCamera) {
        preCamPose = captureLiveCamState();
        alienCamTransition.active = false;
        if (activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
      }
      if (c === localPlayer && fromForm === "ptero" && isDelegatedToMouchePtero()) {
        deactivateMouchePteroForLocal(true);
      }
      const wasMorphing = Boolean(c.morph && c.morph.active);
      const fromSnap = (wasMorphing ? captureActiveMorphGeometry(c, scfg) : null) || captureCreatureGeometry(c, fromForm, scfg);

      let anchorPos = [0, 0.65, 0];
      let anchorNormal = [0, 0, 1];
      let anchorFwd = [0, 0, -1];
      if (fromForm === "tache") {
        const tcFrom = ensureTacheState(c, false);
        const lzFrom = ensureLizardState(c, false);
        anchorPos = tcFrom.smoothCenter ? tcFrom.smoothCenter.slice() : lzFrom.pos.slice();
        anchorNormal = tcFrom.smoothNormal ? tcFrom.smoothNormal.slice() : lzFrom.normal.slice();
        anchorFwd = lzFrom.forward ? lzFrom.forward.slice() : [0, 0, -1];
      } else if (fromForm === "paper") {
        const ppFrom = ensurePaperState(c, false);
        const lzFrom = ensureLizardState(c, false);
        anchorPos = ppFrom.smoothCenter ? ppFrom.smoothCenter.slice() : lzFrom.pos.slice();
        anchorNormal = ppFrom.smoothNormal ? ppFrom.smoothNormal.slice() : lzFrom.normal.slice();
        anchorFwd = lzFrom.forward ? lzFrom.forward.slice() : [0, 0, -1];
      } else if (fromForm === "tadpole") {
        const tpFrom = ensureTadpoleState(c, false);
        const lzFrom = ensureLizardState(c, false);
        anchorPos = tpFrom.smoothCenter ? tpFrom.smoothCenter.slice() : lzFrom.pos.slice();
        anchorNormal = tpFrom.smoothNormal ? tpFrom.smoothNormal.slice() : lzFrom.normal.slice();
        anchorFwd = lzFrom.forward ? lzFrom.forward.slice() : [0, 0, -1];
      } else if (fromForm === "octopus") {
        const ocFrom = ensureOctopusState(c, false);
        const lzFrom = ensureLizardState(c, false);
        anchorPos = ocFrom.headPos ? ocFrom.headPos.slice() : lzFrom.pos.slice();
        anchorNormal = ocFrom.smoothNormal ? ocFrom.smoothNormal.slice() : lzFrom.normal.slice();
        anchorFwd = lzFrom.forward ? lzFrom.forward.slice() : [0, 0, -1];
      } else if (fromForm === "lizard") {
        const lz = ensureLizardState(c, false);
        anchorPos = (lz.spine && lz.spine[1]) ? lz.spine[1].pos.slice() : lz.pos.slice();
        anchorNormal = (lz.spine && lz.spine[1]) ? lz.spine[1].normal.slice() : lz.normal.slice();
        anchorFwd = lz.forward ? lz.forward.slice() : [0, 0, -1];
      } else if (c.ptero) {
        anchorPos = c.ptero.pos.slice();
        anchorFwd = pteroForwardFromAngles(c.ptero.yawDeg, c.ptero.pitchDeg * 0.5);
      }

      // Appliquer le nouveau seed / traits avant de construire la cible
      if (opts.newSeed !== undefined && opts.newSeed !== null) {
        c.seed = opts.newSeed;
      }
      c.form = toForm;

      let morphStartPos = null;
      let morphEndPos = null;
      function snapLzToNearestFlatWall(lz) {
        if (!Array.isArray(planes) || planes.length === 0) return;
        const nearW = findNearestWallIdx(lz.pos);
        const plN = planes[nearW];
        if (plN && Math.abs(vDot(plN.normal, lz.pos) - plN.d) > 0.02) {
          const sdW = vDot(plN.normal, lz.pos) - plN.d;
          lz.pos = clampInsidePlanes(vAddScaled(lz.pos, plN.normal, -sdW), planes);
          lz.normal = plN.normal.slice();
          lz.wallIdx = nearW;
          let fProj = projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal);
          if (Math.hypot(fProj[0], fProj[1], fProj[2]) < 1e-4) fProj = buildAnyTangent(lz.normal);
          lz.forward = vNorm(fProj);
          lz.right = vNorm(vCross(lz.forward, lz.normal));
        }
      }
      if (toForm === "ptero") {
        const pt = ensurePteroState(c, true);
        const trPt = pt.traits;
        pt.syncedScale = clamp(
          0.55 * ((trPt && trPt.sizeMult) || 1.0) * (Number(params.size) || 1.0) * getCrowdScaleForEntity(c),
          0.38,
          1.15
        );
        if (opts.remotePose) {
          pt.pos = opts.remotePose.pos.slice();
          pt.yawDeg = opts.remotePose.yawDeg;
          pt.targetYawDeg = opts.remotePose.yawDeg;
        } else {
          // Naissance tout près du lézard (0.09m du mur) puis glisse en douceur jusqu'à 0.30m du mur
          const startP = clampPointInsideRoom(vAddScaled(anchorPos, anchorNormal, 0.09), 0.12);
          const toCenter = vSub([0, 0.64, 0], anchorPos);
          const cLen = Math.hypot(toCenter[0], toCenter[1], toCenter[2]);
          const inDir = cLen > 0.08 ? [toCenter[0] / cLen, toCenter[1] / cLen, toCenter[2] / cLen] : anchorNormal;
          const endP = clampPointInsideRoom([
            anchorPos[0] + (anchorNormal[0] * 0.68 + inDir[0] * 0.32) * 0.32,
            clamp(anchorPos[1] + (anchorNormal[1] * 0.60 + inDir[1] * 0.40) * 0.24 + 0.05, 0.28, 1.04),
            anchorPos[2] + (anchorNormal[2] * 0.68 + inDir[2] * 0.32) * 0.32
          ], 0.24);
          if (endP[2] > 0.88 && endP[1] < 0.36) endP[1] = 0.36;
          morphStartPos = startP;
          morphEndPos = endP;
          pt.pos = startP.slice();
          // Orienter la Ptéromouche dans un cap quasi-parallèle au mur / vers l'intérieur afin que la caméra TPS derrière elle reste libre dans la salle
          let tangH = [anchorFwd[0], 0.0, anchorFwd[2]];
          if (Math.hypot(tangH[0], tangH[2]) < 0.08) {
            tangH = [-anchorNormal[2], 0.0, anchorNormal[0]];
          }
          if (Math.hypot(tangH[0], tangH[2]) < 0.08) tangH = [1.0, 0.0, 0.0];
          tangH = vNorm(tangH);
          let launchDir = vNorm([
            tangH[0] * 0.78 + inDir[0] * 0.22,
            clamp(inDir[1] * 0.12, -0.08, 0.08),
            tangH[2] * 0.78 + inDir[2] * 0.22
          ]);
          // Vérifier que l'œil TPS derrière endP (-launchDir * 0.42) n'est pas écrasé contre le mur ; sinon inverser la tangente
          const testEye1 = [endP[0] - launchDir[0] * 0.42, endP[1] + 0.10, endP[2] - launchDir[2] * 0.42];
          const clamped1 = clampPointInsideRoom(testEye1, 0.16);
          const err1 = Math.hypot(clamped1[0] - testEye1[0], clamped1[1] - testEye1[1], clamped1[2] - testEye1[2]);
          if (err1 > 0.05) {
            const altDir = vNorm([-tangH[0] * 0.78 + inDir[0] * 0.22, launchDir[1], -tangH[2] * 0.78 + inDir[2] * 0.22]);
            const testEye2 = [endP[0] - altDir[0] * 0.42, endP[1] + 0.10, endP[2] - altDir[2] * 0.42];
            const clamped2 = clampPointInsideRoom(testEye2, 0.16);
            const err2 = Math.hypot(clamped2[0] - testEye2[0], clamped2[1] - testEye2[1], clamped2[2] - testEye2[2]);
            if (err2 < err1) launchDir = altDir;
          }
          const angs = anglesFromForward(launchDir);
          pt.yawDeg = angs.yawDeg;
          pt.targetYawDeg = angs.yawDeg;
          pt.pitchDeg = clamp(angs.pitchDeg, -10, 10);
          pt.targetPitchDeg = pt.pitchDeg;
          pt.rollDeg = 0;
          pt.barrelRollTimer = 0.0;
          pt.boostTimer = 0.0;
          pt.goalPos = pickRandomRoomFlightPoint(0.26);
        }
      } else if (toForm === "tache") {
        const flatModeTc = !isReliefWalkActive(false);
        if (fromForm === "ptero") {
          const landing = findLandingWallForPtero(c.ptero, flatModeTc, false);
          morphStartPos = anchorPos.slice();
          const wp = surfacePointToXY(landing.point, [0, 0, -1], scfg, false);
          c.x = wrapX(wp.x);
          c.y = clampY(wp.y);
          c.targetX = c.x;
          c.targetY = c.y;
          const lz = ensureLizardState(c, false);
          lz.pos = landing.point.slice();
          lz.normal = landing.normal.slice();
          lz.wallIdx = landing.wallIdx;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          rebuildLizardTrail(c, lz, scfg, true);
        } else {
          const lz = ensureLizardState(c, false);
          if (flatModeTc) {
            snapLzToNearestFlatWall(lz);
          } else {
            const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.45, 0.25, false);
            if (snapR && snapR.hit) {
              lz.pos = snapR.point.slice();
              lz.normal = vNorm(snapR.normal);
              lz.wallIdx = findNearestWallIdx(lz.pos);
              lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          }
        }
        const tc = ensureTacheState(c, true);
        if (isTachePaperMode(c)) ensurePaperState(c, true);
        updateTacheEntity(c, 0.016, scfg);
        morphStartPos = morphStartPos || anchorPos.slice();
        morphEndPos = tc.smoothCenter.slice();
        anchorPos = tc.smoothCenter.slice();
        anchorNormal = tc.smoothNormal.slice();
      } else if (toForm === "paper") {
        const flatModePp = !isReliefWalkActive(false);
        if (fromForm === "ptero") {
          const landing = findLandingWallForPtero(c.ptero, flatModePp, false);
          morphStartPos = anchorPos.slice();
          const wp = surfacePointToXY(landing.point, [0, 0, -1], scfg, false);
          c.x = wrapX(wp.x);
          c.y = clampY(wp.y);
          c.targetX = c.x;
          c.targetY = c.y;
          const lz = ensureLizardState(c, false);
          lz.pos = landing.point.slice();
          lz.normal = landing.normal.slice();
          lz.wallIdx = landing.wallIdx;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          rebuildLizardTrail(c, lz, scfg, true);
        } else {
          const lz = ensureLizardState(c, false);
          if (flatModePp) {
            snapLzToNearestFlatWall(lz);
          } else {
            const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.45, 0.25, false);
            if (snapR && snapR.hit) {
              lz.pos = snapR.point.slice();
              lz.normal = vNorm(snapR.normal);
              lz.wallIdx = findNearestWallIdx(lz.pos);
              lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          }
        }
        const ppNew = ensurePaperState(c, true);
        updatePaperEntity(c, 0.016, scfg);
        morphStartPos = morphStartPos || anchorPos.slice();
        morphEndPos = ppNew.smoothCenter.slice();
        anchorPos = ppNew.smoothCenter.slice();
        anchorNormal = ppNew.smoothNormal.slice();
      } else if (toForm === "tadpole") {
        const flatModeTp = !isReliefWalkActive(false);
        if (fromForm === "ptero") {
          const landing = findLandingWallForPtero(c.ptero, flatModeTp, false);
          morphStartPos = anchorPos.slice();
          const wp = surfacePointToXY(landing.point, [0, 0, -1], scfg, false);
          c.x = wrapX(wp.x);
          c.y = clampY(wp.y);
          c.targetX = c.x;
          c.targetY = c.y;
          const lz = ensureLizardState(c, false);
          lz.pos = landing.point.slice();
          lz.normal = landing.normal.slice();
          lz.wallIdx = landing.wallIdx;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          rebuildLizardTrail(c, lz, scfg, true);
        } else {
          const lz = ensureLizardState(c, false);
          if (flatModeTp) {
            snapLzToNearestFlatWall(lz);
          } else {
            const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.45, 0.25, false);
            if (snapR && snapR.hit) {
              lz.pos = snapR.point.slice();
              lz.normal = vNorm(snapR.normal);
              lz.wallIdx = findNearestWallIdx(lz.pos);
              lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          }
        }
        const tpNew = ensureTadpoleState(c, true);
        updateTadpoleEntity(c, 0.016, scfg);
        morphStartPos = morphStartPos || anchorPos.slice();
        morphEndPos = tpNew.smoothCenter.slice();
        anchorPos = tpNew.smoothCenter.slice();
        anchorNormal = tpNew.smoothNormal.slice();
      } else if (toForm === "octopus") {
        const lz = ensureLizardState(c, false);
        if (fromForm === "ptero") {
          const landing = findLandingWallForPtero(c.ptero, false, true);
          morphStartPos = anchorPos.slice();
          lz.pos = landing.point.slice();
          lz.normal = landing.normal.slice();
          lz.wallIdx = landing.wallIdx;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
          lz.right = vNorm(vCross(lz.forward, lz.normal));
          const wp = surfacePointToXY(landing.point, [0, 0, -1], scfg, false);
          c.x = wrapX(wp.x);
          c.y = clampY(wp.y);
          c.targetX = c.x;
          c.targetY = c.y;
          lz.lastSyncedX = c.x;
          lz.lastSyncedY = c.y;
        } else if (((c === localPlayer || c.isPlayer) || ((params.walkOnArchi || params.walkOnMeshes) && currentCrowdCount <= 16) || Boolean(c.isLocalEuBot && currentCrowdCount <= 10)) && isReliefWalkActive(true)) {
          const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.55, 0.30, true);
          if (snapR && snapR.hit) {
            lz.pos = snapR.point.slice();
            lz.normal = vNorm(snapR.normal);
            lz.wallIdx = findNearestWallIdx(lz.pos);
            lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
            lz.right = vNorm(vCross(lz.forward, lz.normal));
          }
        }
        const ocNew = ensureOctopusState(c, true);
        updateOctopusEntity(c, 0.016, scfg);
        morphStartPos = morphStartPos || anchorPos.slice();
        morphEndPos = ocNew.headPos ? ocNew.headPos.slice() : lz.pos.slice();
        anchorPos = morphEndPos.slice();
        anchorNormal = ocNew.smoothNormal ? ocNew.smoothNormal.slice() : lz.normal.slice();
      } else {
        if (fromForm === "ptero") {
          // Atterrissage fluide sur le relief / mur le plus proche de la ptéromouche
          const landing = findLandingWallForPtero(c.ptero, false, false);
          morphStartPos = anchorPos.slice();
          morphEndPos = landing.point.slice();
          anchorPos = landing.point.slice();
          anchorNormal = landing.normal.slice();
          const lz = ensureLizardState(c, false);
          lz.pos = landing.point.slice();
          lz.normal = landing.normal.slice();
          lz.wallIdx = landing.wallIdx;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          const wp = surfacePointToXY(landing.point, [0, 0, -1], scfg, false);
          c.x = wrapX(wp.x);
          c.y = clampY(wp.y);
          c.targetX = c.x;
          c.targetY = c.y;
          rebuildLizardTrail(c, lz, scfg, true);
          morphEndPos = (lz.spine && lz.spine[1]) ? lz.spine[1].pos.slice() : landing.point.slice();
          anchorPos = morphEndPos.slice();
        } else {
          const lz = ensureLizardState(c, false);
          if (!isReliefWalkActive(false)) {
            snapLzToNearestFlatWall(lz);
          } else if (fromForm === "tache") {
            const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.45, 0.25, false);
            if (snapR && snapR.hit) {
              lz.pos = snapR.point.slice();
              lz.normal = vNorm(snapR.normal);
              lz.wallIdx = findNearestWallIdx(lz.pos);
            }
          }
          rebuildLizardTrail(c, lz, scfg, true);
          morphStartPos = anchorPos.slice();
          morphEndPos = (lz.spine && lz.spine[1]) ? lz.spine[1].pos.slice() : lz.pos.slice();
          anchorPos = morphEndPos.slice();
          anchorNormal = (lz.spine && lz.spine[1]) ? lz.spine[1].normal.slice() : lz.normal.slice();
        }
      }

      const flashColor = toForm === "ptero"
        ? (c.ptero && c.ptero.traits ? c.ptero.traits.eyeRgb : [0.35, 0.96, 0.85])
        : (toForm === "tache"
          ? (c.tache && c.tache.traits ? c.tache.traits.wireRgb : [0.36, 0.94, 0.82])
          : (toForm === "paper"
            ? (c.paper && c.paper.traits ? c.paper.traits.edgeRgb : [0.98, 0.84, 0.24])
            : (toForm === "tadpole"
              ? (c.tadpole && c.tadpole.traits ? c.tadpole.traits.wireRgb : [0.55, 0.92, 0.68])
              : (toForm === "octopus"
                ? (c.octopus && c.octopus.traits ? c.octopus.traits.suckerRgb : [0.99, 0.86, 0.28])
                : (c.lizard && c.lizard.traits ? c.lizard.traits.crestRgb : [0.98, 0.88, 0.45])))));

      c.morph = {
        active: true,
        elapsed: 0.0,
        duration: params.morphDuration || 3.0,
        fromForm,
        toForm,
        fromSnap,
        startPos: morphStartPos,
        endPos: morphEndPos,
        startVel: (fromForm === "ptero" && c.ptero && Array.isArray(c.ptero.vel)) ? c.ptero.vel.slice(0, 3) : [0, 0, 0],
        flashColor: c.monochrome ? [1, 1, 1] : flashColor,
        seed: (c.seed >>> 0) ^ 0x9e3779b9
      };
      c.appearAnim = null;

      if (c === localPlayer) {
        if (preCamPose) {
          droneEyePos = preCamPose.eye.slice();
          droneTpsLook = vAddScaled(preCamPose.eye, preCamPose.dir, 0.65);
          droneTpsUp = preCamPose.up.slice();
          if (activeCamera) {
            activeCamera.fov = preCamPose.fov;
            activeCamera.targetFov = preCamPose.fov;
          }
        }
        if (toForm === "ptero") {
          params.pteroFlightMode = "fps_stick_alt";
          params.pteroViewMode = "tps";
          params.pteroSpeedTier = "normal";
        } else if (toForm === "tache") {
          params.tacheCamMode = "topdown";
          params.dragSteer = true;
          focusZoomLevel = 1;
          focusNeedsResetToClose = true;
          lastFocusFov = -1.0;
          tacheCamUp = null;
          prevTacheCamDir = null;
          resetTacheLoupeUserView(true);
          tacheCamDist = TACHE_TOPDOWN_DISTS[1] * getTacheCamScaleK();
          if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
            activeCamera.setCameraModeKey("tache_topdown");
          }
        } else if (toForm === "paper") {
          params.paperCamMode = "topdown";
          params.dragSteer = true;
          focusZoomLevel = 1;
          focusNeedsResetToClose = true;
          lastFocusFov = -1.0;
          tacheCamUp = null;
          prevTacheCamDir = null;
          resetTacheLoupeUserView(true);
          tacheCamDist = TACHE_TOPDOWN_DISTS[1] * getPaperCamScaleK();
          if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
            activeCamera.setCameraModeKey("tache_topdown");
          }
        } else if (toForm === "tadpole") {
          params.tadpoleCamMode = "center";
          params.dragSteer = true;
          resetLizardStick();
          focusZoomLevel = 1;
          focusNeedsResetToClose = true;
          lastFocusFov = -1.0;
          tacheCamUp = null;
          prevTacheCamDir = null;
          resetTacheLoupeUserView(true);
          tacheCamDist = TADPOLE_TOPDOWN_DISTS[1] * getTadpoleCamScaleK();
          if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
            activeCamera.setCameraModeKey("center");
          }
        } else if (toForm === "octopus") {
          params.cameraMode = "drone_tps";
          params.dragSteer = true;
          focusZoomLevel = 1;
          focusNeedsResetToClose = true;
          lastFocusFov = -1.0;
          updateCameraLockFlags();
          if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
            activeCamera.setCameraModeKey("octopus_drone_tps");
          }
        } else {
          params.cameraMode = "drone";
          params.dragSteer = true;
          focusZoomLevel = 1;
          focusNeedsResetToClose = true;
          lastFocusFov = -1.0;
          updateCameraLockFlags();
          if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
            activeCamera.setCameraModeKey("drone");
          }
        }
        syncAlienCamUi();
        if (typeof window !== "undefined" && window.H2Studio && window.H2Studio.settings && typeof window.H2Studio.settings.syncUi === "function") {
          window.H2Studio.settings.syncUi();
        }
        let plannedEndEye = null;
        if (toForm === "ptero" && c.ptero && morphEndPos) {
          const lf = pteroForwardFromAngles(c.ptero.yawDeg, c.ptero.pitchDeg * 0.65);
          plannedEndEye = clampPointInsideRoom([
            morphEndPos[0] - lf[0] * 0.42,
            morphEndPos[1] - lf[1] * (0.42 * 0.65) + 0.10,
            morphEndPos[2] - lf[2] * 0.42
          ], 0.14);
        } else if (toForm === "tache" && c.tache) {
          const distTc = TACHE_TOPDOWN_DISTS[focusZoomLevel] * getTacheCamScaleK();
          plannedEndEye = params.tacheCamMode === "center"
            ? scfg.skyCenter.slice()
            : clampPointInsideRoom(vAddScaled(c.tache.smoothCenter, c.tache.smoothNormal, distTc), 0.10);
        } else if (toForm === "paper" && c.paper) {
          const distPp = TACHE_TOPDOWN_DISTS[focusZoomLevel] * getPaperCamScaleK();
          plannedEndEye = params.paperCamMode === "center"
            ? scfg.skyCenter.slice()
            : clampPointInsideRoom(vAddScaled(c.paper.smoothCenter, c.paper.smoothNormal, distPp), 0.10);
        } else if (toForm === "tadpole" && c.tadpole) {
          const distTp = TADPOLE_TOPDOWN_DISTS[focusZoomLevel] * getTadpoleCamScaleK();
          plannedEndEye = params.tadpoleCamMode === "center"
            ? scfg.skyCenter.slice()
            : clampPointInsideRoom(vAddScaled(c.tadpole.smoothCenter, c.tadpole.smoothNormal, distTp), 0.10);
        } else {
          const poseEst = getDroneAnchorPose(scfg);
          const steadyEst = computeSteadyDronePose(scfg, params.cameraMode, poseEst);
          plannedEndEye = steadyEst.eye;
        }
        startCameraMorphTransition(toForm, morphStartPos || anchorPos, anchorNormal, plannedEndEye, preCamPose);
        if (params.audioEnabled) {
          playLocalSwingSound(currentSwingScale);
        }
      }
    }

    const morphToScratch = { count: 0, data: null, biases: null };
    const morphTriPool = [];
    const morphTrisActive = [];
    const morphTmpV0 = [0, 0, 0];
    const morphTmpV1 = [0, 0, 0];
    const morphTmpV2 = [0, 0, 0];

    function drawMorphCreature3D(c, scfg, popScale, alphaMul, targetEmitterOpt) {
      const m = c.morph;
      if (!m || !m.active) return;
      const outEm = targetEmitterOpt || mainEmitter;
      const u = clamp(m.elapsed / Math.max(0.15, m.duration), 0.0, 1.0);
      const uSmooth = smootherstep01(u);
      // Courbe encore plus douce au décollage (dérivée quasi nulle sur les premières 400ms pour des coutures imperceptibles)
      const uGentle = Math.pow(uSmooth, 1.32);
      // Petite dérive d'inertie amortie à 0 avant settleU si on vient d'un vol Ptéromouche
      const sv = m.startVel || [0, 0, 0];
      const inertiaFade = 1.0 - smootherstep01(clamp((u - 0.78) / 0.14, 0.0, 1.0));
      const inertiaK = m.fromForm === "ptero" ? (m.elapsed * Math.pow(1.0 - uSmooth, 2.2) * 0.45 * inertiaFade) : 0.0;
      const inX = sv[0] * inertiaK;
      const inY = sv[1] * inertiaK;
      const inZ = sv[2] * inertiaK;
      const settleU = 0.94;
      // Raccord bit-à-bit poulpe : une fois tous les triangles posés à settleU et inertie éteinte, déléguer au rendu live
      if (m.toForm === "octopus" && u >= settleU && Math.abs(inertiaK) < 1e-5) {
        const prevEm = emitter;
        emitter = outEm;
        try {
          drawOctopusCreature3D(c, scfg, popScale, alphaMul, false);
        } finally {
          emitter = prevEm;
        }
        return;
      }
      // Raccord bit-à-bit amibe / papier / têtard : déléguer au rendu live dès settleU
      if ((m.toForm === "tache" || m.toForm === "paper" || m.toForm === "tadpole") && u >= settleU && Math.abs(inertiaK) < 1e-5) {
        const prevEm = emitter;
        emitter = outEm;
        try {
          if (m.toForm === "tache") drawTacheCreature3D(c, scfg, popScale, alphaMul, false, false);
          else if (m.toForm === "tadpole") drawTadpoleCreature3D(c, scfg, popScale, alphaMul, false, false);
          else drawPaperCreature3D(c, scfg, popScale, alphaMul, false);
        } finally {
          emitter = prevEm;
        }
        return;
      }
      // Fondu progressif de l'intérieur translucide de l'amibe / du têtard entre u = 0.68 et settleU (évite le pop à u = 1.0)
      if ((m.toForm === "tache" && !isTachePaperMode(c) || m.toForm === "tadpole") && u > 0.68) {
        const fillFade = smootherstep01(clamp((u - 0.68) / Math.max(0.05, settleU - 0.68), 0.0, 1.0));
        if (fillFade > 0.01) {
          const prevEm = emitter;
          emitter = outEm;
          try {
            if (m.toForm === "tadpole") drawTadpoleCreature3D(c, scfg, popScale, alphaMul * fillFade, false, true);
            else drawTacheCreature3D(c, scfg, popScale, alphaMul * fillFade, false, true);
          } finally {
            emitter = prevEm;
          }
        }
      }
      // Glissement doux de la Ptéromouche depuis la position exacte du lézard vers sa position de décollage proche
      if (m.toForm === "ptero" && c.ptero && m.startPos && m.endPos) {
        const invS = 1.0 - uGentle;
        c.ptero.pos[0] = m.startPos[0] * invS + m.endPos[0] * uGentle;
        c.ptero.pos[1] = m.startPos[1] * invS + m.endPos[1] * uGentle + Math.sin(Math.PI * uGentle) * 0.032;
        c.ptero.pos[2] = m.startPos[2] * invS + m.endPos[2] * uGentle;
      }
      let toSnap;
      if (IS_MOBILE && c !== localPlayer) {
        if (!m._cachedToSnap || (simFrameIndex - (m._cachedToSnapFrame || -99)) >= 2) {
          m._cachedToSnap = captureCreatureGeometry(c, m.toForm, scfg);
          m._cachedToSnapFrame = simFrameIndex;
        }
        toSnap = m._cachedToSnap;
      } else {
        toSnap = captureCreatureGeometry(c, m.toForm, scfg, morphToScratch);
      }
      const fromSnap = m.fromSnap;
      const fromN = fromSnap ? fromSnap.count : 0;
      const toN = toSnap ? toSnap.count : 0;
      const total = Math.max(fromN, toN);
      if (total <= 0) return;

      const fData = fromSnap ? fromSnap.data : null;
      const tData = toSnap ? toSnap.data : null;
      const fl = m.flashColor || [1, 1, 1];
      const sortForOctopus = m.toForm === "octopus" && !(IS_MOBILE && c !== localPlayer);
      if (sortForOctopus) morphTrisActive.length = 0;
      let morphTriCount = 0;
      const camPoseM = (sortForOctopus && activeCamera && typeof activeCamera.getEffectivePose === "function")
        ? activeCamera.getEffectivePose()
        : null;
      const camPosM = (camPoseM && Array.isArray(camPoseM.position)) ? camPoseM.position : [0, 0.6, 0];
      const effSz = getEffectiveSize(c);

      for (let i = 0; i < total; i++) {
        // Pseudo-aléatoire stable + vague ordonnée douce de la tête vers la queue
        const h1 = (((i * 2654435761 + m.seed) >>> 0) % 1000) / 1000.0;
        const h2 = (((i * 2246822519 + m.seed * 3) >>> 0) % 1000) / 1000.0;
        const h3 = (((i * 3266489917 + m.seed * 7) >>> 0) % 1000) / 1000.0;
        const waveFrac = total > 1 ? (i / (total - 1)) : 0.0;
        const delay = 0.04 + waveFrac * 0.20 + h1 * 0.10;
        const rawU = clamp((u - delay) / Math.max(0.14, settleU - delay), 0.0, 1.0);
        const lu = Math.pow(smootherstep01(rawU), 1.2);
        const arc = Math.sin(Math.PI * lu);

        const fi = fromN > 0 ? Math.floor((i * fromN) / total) * 13 : -1;
        const tiIdx = toN > 0 ? Math.floor((i * toN) / total) : -1;
        const ti = tiIdx >= 0 ? tiIdx * 13 : -1;
        const isDupTarget = tiIdx >= 0 && i > 0 && Math.floor(((i - 1) * toN) / total) === tiIdx;

        let ax0, ay0, az0, ax1, ay1, az1, ax2, ay2, az2, ar, ag, ab, aa;
        if (fi >= 0) {
          ax0 = fData[fi]; ay0 = fData[fi + 1]; az0 = fData[fi + 2];
          ax1 = fData[fi + 3]; ay1 = fData[fi + 4]; az1 = fData[fi + 5];
          ax2 = fData[fi + 6]; ay2 = fData[fi + 7]; az2 = fData[fi + 8];
          ar = fData[fi + 9]; ag = fData[fi + 10]; ab = fData[fi + 11]; aa = Math.max(0.85, fData[fi + 12]);
        } else {
          ax0 = ax1 = ax2 = 0; ay0 = ay1 = ay2 = 0.6; az0 = az1 = az2 = 0;
          ar = fl[0]; ag = fl[1]; ab = fl[2]; aa = 0.0;
        }

        let bx0, by0, bz0, bx1, by1, bz1, bx2, by2, bz2, br, bg, bb, ba;
        if (ti >= 0) {
          bx0 = tData[ti]; by0 = tData[ti + 1]; bz0 = tData[ti + 2];
          bx1 = tData[ti + 3]; by1 = tData[ti + 4]; bz1 = tData[ti + 5];
          bx2 = tData[ti + 6]; by2 = tData[ti + 7]; bz2 = tData[ti + 8];
          br = tData[ti + 9]; bg = tData[ti + 10]; bb = tData[ti + 11]; ba = tData[ti + 12];
        } else {
          bx0 = bx1 = bx2 = ax0; by0 = by1 = by2 = ay0; bz0 = bz1 = bz2 = az0;
          br = fl[0]; bg = fl[1]; bb = fl[2]; ba = 0.0;
        }

        const inv = 1.0 - lu;
        const al = clamp((aa * inv + ba * lu) * alphaMul * (isDupTarget ? (1.0 - lu) : 1.0), 0, 1);
        if (al <= 0.02) continue;

        const x0 = ax0 * inv + bx0 * lu + inX, y0 = ay0 * inv + by0 * lu + inY, z0 = az0 * inv + bz0 * lu + inZ;
        const x1 = ax1 * inv + bx1 * lu + inX, y1 = ay1 * inv + by1 * lu + inY, z1 = az1 * inv + bz1 * lu + inZ;
        const x2 = ax2 * inv + bx2 * lu + inX, y2 = ay2 * inv + by2 * lu + inY, z2 = az2 * inv + bz2 * lu + inZ;

        const cx = (x0 + x1 + x2) / 3.0;
        const cy = (y0 + y1 + y2) / 3.0;
        const cz = (z0 + z1 + z2) / 3.0;
        const swirlAng = h2 * Math.PI * 2.0 + lu * 4.2;
        const burstR = arc * (0.045 + 0.075 * h3) * effSz;
        const ox = Math.cos(swirlAng) * burstR;
        const oy = (h1 - 0.35) * burstR * 1.15;
        const oz = Math.sin(swirlAng) * burstR;

        const spin = arc * Math.PI * (0.95 + 0.9 * h2);
        const cs = Math.cos(spin);
        const sn = Math.sin(spin);
        const sn45 = sn * 0.45;

        const d0x = x0 - cx, d0y = y0 - cy, d0z = z0 - cz;
        const r0x = d0x * cs - d0z * sn, r0z = d0x * sn + d0z * cs;
        const v0x = cx + ox + r0x, v0y = cy + oy + d0y * cs - r0z * sn45, v0z = cz + oz + d0y * sn45 + r0z * cs;

        const d1x = x1 - cx, d1y = y1 - cy, d1z = z1 - cz;
        const r1x = d1x * cs - d1z * sn, r1z = d1x * sn + d1z * cs;
        const v1x = cx + ox + r1x, v1y = cy + oy + d1y * cs - r1z * sn45, v1z = cz + oz + d1y * sn45 + r1z * cs;

        const d2x = x2 - cx, d2y = y2 - cy, d2z = z2 - cz;
        const r2x = d2x * cs - d2z * sn, r2z = d2x * sn + d2z * cs;
        const v2x = cx + ox + r2x, v2y = cy + oy + d2y * cs - r2z * sn45, v2z = cz + oz + d2y * sn45 + r2z * cs;

        const glow = arc * arc * 0.72;
        const invGlow = 1.0 - glow;
        const glowAdd = glow * 0.25;
        const rr = clamp((ar * inv + br * lu) * invGlow + fl[0] * glow + glowAdd, 0, 1);
        const gg = clamp((ag * inv + bg * lu) * invGlow + fl[1] * glow + glowAdd, 0, 1);
        const bb2 = clamp((ab * inv + bb * lu) * invGlow + fl[2] * glow + glowAdd, 0, 1);
        if (sortForOctopus) {
          const mcx = (v0x + v1x + v2x) / 3.0;
          const mcy = (v0y + v1y + v2y) / 3.0;
          const mcz = (v0z + v1z + v2z) / 3.0;
          const triBias = (toSnap && toSnap.biases && tiIdx >= 0 && tiIdx < toSnap.biases.length) ? (toSnap.biases[tiIdx] * lu) : 0.0;
          let mt = morphTriPool[morphTriCount];
          if (!mt) {
            mt = { v0: [0, 0, 0], v1: [0, 0, 0], v2: [0, 0, 0], rr: 0, gg: 0, bb2: 0, al: 0, dist: 0 };
            morphTriPool[morphTriCount] = mt;
          }
          mt.v0[0] = v0x; mt.v0[1] = v0y; mt.v0[2] = v0z;
          mt.v1[0] = v1x; mt.v1[1] = v1y; mt.v1[2] = v1z;
          mt.v2[0] = v2x; mt.v2[1] = v2y; mt.v2[2] = v2z;
          mt.rr = rr; mt.gg = gg; mt.bb2 = bb2; mt.al = al;
          mt.dist = Math.hypot(mcx - camPosM[0], mcy - camPosM[1], mcz - camPosM[2]) + triBias;
          morphTrisActive.push(mt);
          morphTriCount++;
        } else {
          morphTmpV0[0] = v0x; morphTmpV0[1] = v0y; morphTmpV0[2] = v0z;
          morphTmpV1[0] = v1x; morphTmpV1[1] = v1y; morphTmpV1[2] = v1z;
          morphTmpV2[0] = v2x; morphTmpV2[1] = v2y; morphTmpV2[2] = v2z;
          outEm.tri(morphTmpV0, morphTmpV1, morphTmpV2, rr, gg, bb2, al);
        }
      }
      if (sortForOctopus) {
        morphTrisActive.sort((uA, uB) => uB.dist - uA.dist);
        for (let k = 0; k < morphTrisActive.length; k++) {
          const mt = morphTrisActive[k];
          outEm.tri(mt.v0, mt.v1, mt.v2, mt.rr, mt.gg, mt.bb2, mt.al);
        }
      }
    }

    // --- Sprites 3D face-caméra cliquables (hérités de Balade Mouche-Ptérodactyle) ---
    const fmSprites = [
      { id: "totem_echo", title: "Écho Harmonique", subtitle: "Tap : accord & pirouette", icon: "🎵", kind: "interaction", actionType: "harmonic_spin", clickable: true, pos: [-0.46, 0.72, -0.82], restNormal: [0.28, -0.05, 0.96], size: 0.11, tendency: 0.78, standoff: 0.38, palette: ["#38f2c8", "#164e63", "#fef08a"] },
      { id: "luciole_alcove", title: "Luciole d'Alcôve", subtitle: "Tap : halo & onde 3D", icon: "✨", kind: "interaction", actionType: "alcove_bloom", clickable: true, pos: [-0.92, 0.54, 0.06], restNormal: [0.98, 0.04, -0.12], size: 0.10, tendency: 0.74, standoff: 0.36, palette: ["#f472b6", "#3b0764", "#fbcfe8"] },
      { id: "atelier_papier", title: "Atelier Papier", subtitle: "Tap : découper & plier", icon: "✂️", kind: "interaction", actionType: "paper_cutout", clickable: true, pos: [0.46, 0.70, 0.62], restNormal: [-0.35, 0.05, -0.93], size: 0.12, tendency: 0.80, standoff: 0.38, palette: ["#facc15", "#422006", "#fef9c3"] },
      { id: "portail_minijeu", title: "Portail Mini-Jeu", subtitle: "Tap : raccord & jouer", icon: "🎮", kind: "minigame", actionType: "minigame", clickable: true, pos: [0.78, 0.68, -0.22], restNormal: [-0.94, -0.04, 0.34], size: 0.12, tendency: 0.80, standoff: 0.38, palette: ["#fb923c", "#431407", "#fde68a"] },
      { id: "spore_charpente", title: "Spore de Charpente", subtitle: "", icon: "🌿", kind: "decor", actionType: "none", clickable: false, pos: [0.22, 1.12, 0.20], restNormal: [-0.20, -0.45, -0.87], size: 0.17, tendency: 0.52, standoff: 0.50, palette: ["#a3e635", "#1a2e05", "#ecfccb"] },
      { id: "lanterne_gradin", title: "Lueur du Banc", subtitle: "", icon: "🏮", kind: "decor", actionType: "none", clickable: false, pos: [-0.28, 0.48, 0.84], restNormal: [0.18, 0.16, -0.97], size: 0.15, tendency: 0.60, standoff: 0.46, palette: ["#60a5fa", "#172554", "#dbeafe"] }
    ].map((sp, idx) => Object.assign({}, sp, {
      slotId: FM_SPRITE_SLOT_PREFIX + sp.id,
      canvas: null,
      phase: idx * 1.37,
      pulse: 0.0,
      version: 1
    }));

    function normalizeSpriteMiniGames(raw) {
      if (!Array.isArray(raw) || raw.length === 0) return null;
      const out = [];
      for (let i = 0; i < raw.length; i++) {
        const it = raw[i];
        if (!it || typeof it !== "object") continue;
        const spriteId = typeof it.spriteId === "string" ? it.spriteId.trim() : "";
        const gameId = typeof it.gameId === "string" ? it.gameId.trim() : "";
        if (!spriteId || !gameId) continue;
        const copy = { spriteId, gameId };
        if (typeof it.title === "string") copy.title = it.title;
        if (typeof it.subtitle === "string") copy.subtitle = it.subtitle;
        if (typeof it.icon === "string") copy.icon = it.icon;
        if (Array.isArray(it.pos) && it.pos.length >= 3) copy.pos = it.pos.slice(0, 3).map(Number);
        if (Array.isArray(it.restNormal) && it.restNormal.length >= 3) copy.restNormal = it.restNormal.slice(0, 3).map(Number);
        if (Number.isFinite(Number(it.size))) copy.size = Number(it.size);
        if (Number.isFinite(Number(it.tendency))) copy.tendency = Number(it.tendency);
        if (Number.isFinite(Number(it.standoff))) copy.standoff = Number(it.standoff);
        if (typeof it.style === "string" && it.style.trim()) copy.style = it.style.trim();
        if (it.moonFlip !== undefined) copy.moonFlip = Boolean(it.moonFlip);
        if (it.upright !== undefined) copy.upright = Boolean(it.upright);
        if (it.grounded !== undefined) copy.grounded = Boolean(it.grounded);
        if (Array.isArray(it.palette) && it.palette.length > 0) copy.palette = it.palette.slice();
        if (Array.isArray(it.campfireOptions) && it.campfireOptions.length > 0) {
          copy.campfireOptions = it.campfireOptions
            .filter((op) => op && typeof op === "object")
            .map((op) => ({
              id: String(op.id || op.gameId || op.kind || ""),
              kind: String(op.kind || "minigame"),
              gameId: typeof op.gameId === "string" ? op.gameId.trim() : "",
              icon: typeof op.icon === "string" ? op.icon : "✨",
              title: typeof op.title === "string" ? op.title : "",
              subtitle: typeof op.subtitle === "string" ? op.subtitle : ""
            }))
            .filter((op) => op.title);
        }
        out.push(copy);
      }
      return out.length > 0 ? out : null;
    }

    function drawFourPointStar(ctx, x, y, outerR, innerR, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const rr = k % 2 === 0 ? outerR : innerR;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const moonSpriteLayerCache = new Map();

    function drawMoonConstellationsSpriteCanvas(ctx, w, h, spSpec, animTime, isFocused) {
      if (!ctx) return;
      const cw = Math.max(64, Number(w) || 256);
      const ch = Math.max(64, Number(h) || 256);
      const t = Number(animTime) || 0.0;
      const cx = cw * 0.5;
      const cy = ch * 0.44;
      const flip = Boolean(spSpec && spSpec.moonFlip);
      const label = String((spSpec && spSpec.title) || "Constellations").trim();
      const canUseCache = typeof document !== "undefined" && typeof document.createElement === "function" && typeof ctx.drawImage === "function";

      const orbits = [
        { rx: 82, ry: 29, tilt: -0.36, speed: 0.95, count: 3, offset: 0.0, colors: ["#ffffff", "#fef08a", "#bae6fd"] },
        { rx: 70, ry: 37, tilt: 0.42, speed: -0.68, count: 3, offset: 1.05, colors: ["#fef08a", "#ffffff", "#e0f2fe"] }
      ];

      const drawOrbitHalfTo = (targetCtx, isFront) => {
        targetCtx.save();
        targetCtx.strokeStyle = isFront ? "rgba(224, 242, 254, 0.24)" : "rgba(186, 230, 253, 0.13)";
        targetCtx.lineWidth = isFront ? 1.5 : 1.1;
        for (let oi = 0; oi < orbits.length; oi++) {
          const ob = orbits[oi];
          targetCtx.save();
          targetCtx.translate(cx, cy);
          targetCtx.rotate(ob.tilt);
          targetCtx.beginPath();
          if (typeof targetCtx.ellipse === "function") {
            targetCtx.ellipse(0, 0, ob.rx, ob.ry, 0, isFront ? 0 : Math.PI, isFront ? Math.PI : Math.PI * 2, false);
          }
          targetCtx.stroke();
          targetCtx.restore();
        }
        targetCtx.restore();
      };

      const drawMoonBgTo = (targetCtx) => {
        if (typeof targetCtx.createRadialGradient === "function") {
          const hr = cw * 0.41;
          const hg = targetCtx.createRadialGradient(cx, cy, hr * 0.06, cx, cy, hr);
          hg.addColorStop(0.0, isFocused ? "rgba(254, 240, 138, 0.34)" : "rgba(254, 240, 138, 0.20)");
          hg.addColorStop(0.45, "rgba(186, 230, 253, 0.16)");
          hg.addColorStop(1.0, "rgba(12, 30, 61, 0.0)");
          targetCtx.fillStyle = hg;
          targetCtx.beginPath();
          targetCtx.arc(cx, cy, hr, 0, Math.PI * 2);
          targetCtx.fill();
        }
        drawOrbitHalfTo(targetCtx, false);
      };

      const drawMoonBodyTo = (targetCtx) => {
        const R1 = 46;
        const R2 = 38;
        const dx = flip ? -22 : 22;
        const dy = -10;
        const d = Math.hypot(dx, dy);
        const ux = dx / d;
        const uy = dy / d;
        const aInt = (R1 * R1 - R2 * R2 + d * d) / (2 * d);
        const hInt = Math.sqrt(Math.max(0, R1 * R1 - aInt * aInt));
        const p1x = aInt * ux - hInt * uy;
        const p1y = aInt * uy + hInt * ux;
        const p2x = aInt * ux + hInt * uy;
        const p2y = aInt * uy - hInt * ux;
        const a1 = Math.atan2(p1y, p1x);
        const a2 = Math.atan2(p2y, p2x);
        const b1 = Math.atan2(p1y - dy, p1x - dx);
        const b2 = Math.atan2(p2y - dy, p2x - dx);

        targetCtx.save();
        targetCtx.translate(cx, cy);
        if (typeof targetCtx.createRadialGradient === "function") {
          const mg = targetCtx.createRadialGradient(flip ? 14 : -14, 4, 6, 0, 0, 68);
          mg.addColorStop(0.0, isFocused ? "rgba(255, 251, 235, 0.56)" : "rgba(254, 240, 138, 0.42)");
          mg.addColorStop(0.55, "rgba(250, 204, 21, 0.14)");
          mg.addColorStop(1.0, "rgba(250, 204, 21, 0.0)");
          targetCtx.fillStyle = mg;
          targetCtx.beginPath();
          targetCtx.arc(0, 0, 68, 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.save();
        targetCtx.translate(3, 4);
        targetCtx.fillStyle = "rgba(10, 14, 34, 0.26)";
        targetCtx.beginPath();
        targetCtx.arc(0, 0, R1, a1, a2, false);
        targetCtx.arc(dx, dy, R2, b2, b1, true);
        targetCtx.closePath();
        targetCtx.fill();
        targetCtx.restore();

        const moonGrad = typeof targetCtx.createLinearGradient === "function"
          ? targetCtx.createLinearGradient(flip ? 38 : -38, -42, flip ? -20 : 20, 44)
          : null;
        if (moonGrad) {
          moonGrad.addColorStop(0.0, "#fffbeb");
          moonGrad.addColorStop(0.42, "#fef08a");
          moonGrad.addColorStop(0.78, "#facc15");
          moonGrad.addColorStop(1.0, "#eab308");
          targetCtx.fillStyle = moonGrad;
        } else {
          targetCtx.fillStyle = "#fef08a";
        }
        targetCtx.beginPath();
        targetCtx.arc(0, 0, R1, a1, a2, false);
        targetCtx.arc(dx, dy, R2, b2, b1, true);
        targetCtx.closePath();
        targetCtx.fill();

        targetCtx.strokeStyle = isFocused ? "#ffffff" : "rgba(255, 251, 235, 0.85)";
        targetCtx.lineWidth = isFocused ? 2.6 : 1.6;
        targetCtx.beginPath();
        targetCtx.arc(0, 0, R1 - 1.5, a1 + 0.08, a2 - 0.08, false);
        targetCtx.stroke();
        targetCtx.restore();
      };

      const drawMoonFgTo = (targetCtx) => {
        drawOrbitHalfTo(targetCtx, true);
        if (label) {
          const pillW = Math.min(cw - 20, 154);
          const pillH = 28;
          drawFmSpritePaperTag(targetCtx, cw * 0.5, ch - 20, pillW, pillH, label, {
            isFocused,
            fontSize: 13.5,
            tilt: -0.024
          });
        }
      };

      let layers = null;
      if (canUseCache) {
        const key = cw + "|" + ch + "|" + (isFocused ? "1" : "0") + "|" + (flip ? "1" : "0") + "|" + label;
        layers = moonSpriteLayerCache.get(key);
        if (!layers) {
          const mkLayer = (drawFn) => {
            const c = document.createElement("canvas");
            c.width = cw;
            c.height = ch;
            const lc = c.getContext("2d");
            if (lc) drawFn(lc);
            return lc ? c : null;
          };
          layers = {
            bg: mkLayer(drawMoonBgTo),
            moon: mkLayer(drawMoonBodyTo),
            fg: mkLayer(drawMoonFgTo)
          };
          if (layers.bg && layers.moon && layers.fg) {
            if (moonSpriteLayerCache.size > 12) moonSpriteLayerCache.clear();
            moonSpriteLayerCache.set(key, layers);
          } else {
            layers = null;
          }
        }
      }

      ctx.clearRect(0, 0, cw, ch);

      const backStars = [];
      const frontStars = [];
      for (let oi = 0; oi < orbits.length; oi++) {
        const ob = orbits[oi];
        const ct = Math.cos(ob.tilt);
        const st = Math.sin(ob.tilt);
        for (let k = 0; k < ob.count; k++) {
          const base = ob.offset + (k / ob.count) * Math.PI * 2;
          const a = base + t * ob.speed;
          const lx = Math.cos(a) * ob.rx;
          const ly = Math.sin(a) * ob.ry;
          const z = Math.sin(a);
          const sx = cx + lx * ct - ly * st;
          const sy = cy + lx * st + ly * ct;

          const aTrail = a - 0.18 * (ob.speed >= 0 ? 1 : -1);
          const tlx = Math.cos(aTrail) * ob.rx;
          const tly = Math.sin(aTrail) * ob.ry;
          const tx = cx + tlx * ct - tly * st;
          const ty = cy + tlx * st + tly * ct;

          const twinkle = 0.78 + 0.22 * Math.sin(t * 3.4 + k * 2.1 + oi * 1.7);
          const depthScale = 0.68 + 0.44 * (z * 0.5 + 0.5);
          const entry = {
            x: sx,
            y: sy,
            tx,
            ty,
            z,
            r: (k === 0 ? 11.5 : 8.5) * depthScale * twinkle,
            rot: t * (ob.speed * 0.6) + k * 0.7,
            color: ob.colors[k % ob.colors.length],
            alpha: clamp(0.45 + 0.55 * (z * 0.5 + 0.5), 0.35, 1.0) * twinkle
          };
          if (z < 0) backStars.push(entry);
          else frontStars.push(entry);
        }
      }

      const drawStarList = (list, withLinks) => {
        if (withLinks && list.length >= 2) {
          ctx.save();
          ctx.strokeStyle = "rgba(254, 249, 195, 0.36)";
          ctx.lineWidth = 1.25;
          for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
              const dist = Math.hypot(list[j].x - list[i].x, list[j].y - list[i].y);
              if (dist < 118) {
                ctx.beginPath();
                ctx.moveTo(list[i].x, list[i].y);
                ctx.lineTo(list[j].x, list[j].y);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          ctx.save();
          ctx.globalAlpha = s.alpha * 0.42;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.tx, s.ty, Math.max(1.4, s.r * 0.22), 0, Math.PI * 2);
          ctx.fill();
          if (IS_MOBILE) {
            ctx.globalAlpha = s.alpha * 0.24;
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 1.75, 0, Math.PI * 2);
            ctx.fill();
          } else if (typeof ctx.createRadialGradient === "function") {
            const gr = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 2.1);
            gr.addColorStop(0.0, s.color);
            gr.addColorStop(1.0, "rgba(255,255,255,0)");
            ctx.globalAlpha = s.alpha * 0.55;
            ctx.fillStyle = gr;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = s.alpha;
          drawFourPointStar(ctx, s.x, s.y, s.r, s.r * 0.30, s.rot, s.color);
          ctx.restore();
        }
      };

      if (layers) ctx.drawImage(layers.bg, 0, 0, cw, ch);
      else drawMoonBgTo(ctx);
      drawStarList(backStars, false);

      if (layers) ctx.drawImage(layers.moon, 0, 0, cw, ch);
      else drawMoonBodyTo(ctx);

      drawStarList(frontStars, true);
      if (layers) ctx.drawImage(layers.fg, 0, 0, cw, ch);
      else drawMoonFgTo(ctx);
    }

    const campfireSpriteBaseCache = new Map();

    function drawCampfireBraisesSpriteCanvas(ctx, w, h, spSpec, animTime, isFocused) {
      if (!ctx) return;
      const cw = Math.max(64, Number(w) || 256);
      const ch = Math.max(64, Number(h) || 256);
      const t = Number(animTime) || 0.0;
      const cx = cw * 0.5;
      const pulse = 0.88 + 0.12 * Math.sin(t * 7.2) + 0.05 * Math.sin(t * 13.5);
      const label = String((spSpec && spSpec.title) || "Braises").trim();
      const canUseCache = typeof document !== "undefined" && typeof document.createElement === "function" && typeof ctx.drawImage === "function";

      const drawCampfireBaseTo = (targetCtx) => {
        const stones = [
          { x: cx - 58, y: 237, rx: 14, ry: 8.5, rot: -0.18, c: "#334155" },
          { x: cx - 34, y: 232, rx: 12, ry: 7.5, rot: 0.08, c: "#475569" },
          { x: cx + 34, y: 232, rx: 12.5, ry: 7.5, rot: -0.10, c: "#475569" },
          { x: cx + 58, y: 237, rx: 14, ry: 8.5, rot: 0.20, c: "#334155" },
          { x: cx - 26, y: 247, rx: 15, ry: 8.5, rot: 0.10, c: "#475569" },
          { x: cx + 26, y: 247, rx: 15, ry: 8.5, rot: -0.10, c: "#334155" }
        ];
        for (let i = 0; i < 4; i++) {
          const st = stones[i];
          targetCtx.save();
          targetCtx.translate(st.x, st.y);
          targetCtx.rotate(st.rot);
          targetCtx.fillStyle = st.c;
          targetCtx.beginPath();
          targetCtx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.fillStyle = "rgba(251, 146, 60, 0.34)";
          targetCtx.beginPath();
          targetCtx.ellipse(st.x < cx ? 3 : -3, -2, st.rx * 0.55, st.ry * 0.42, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.restore();
        }
        const drawLog = (x, y, len, thick, angle, emberRight) => {
          targetCtx.save();
          targetCtx.translate(x, y);
          targetCtx.rotate(angle);
          const hw = len * 0.5;
          const hh = thick * 0.5;
          targetCtx.fillStyle = "#5c2d16";
          targetCtx.beginPath();
          if (typeof targetCtx.roundRect === "function") targetCtx.roundRect(-hw, -hh, len, thick, hh * 0.72);
          else targetCtx.rect(-hw, -hh, len, thick);
          targetCtx.fill();
          targetCtx.fillStyle = "#7c3f1d";
          targetCtx.fillRect(-hw + 8, -hh + 2, len - 16, thick * 0.38);
          targetCtx.fillStyle = "rgba(154, 82, 40, 0.65)";
          targetCtx.fillRect(-hw + 12, -hh + 2, len - 24, 3);
          targetCtx.fillStyle = "#ea580c";
          targetCtx.beginPath();
          targetCtx.ellipse(emberRight ? hw - 5 : -hw + 5, 0, 5.5, hh * 0.78, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.restore();
        };
        drawLog(cx - 10, 229, 98, 17, 0.25, true);
        drawLog(cx + 12, 230, 96, 17, -0.26, false);
        drawLog(cx, 236, 74, 14, 0.04, true);

        for (let i = 4; i < stones.length; i++) {
          const st = stones[i];
          targetCtx.save();
          targetCtx.translate(st.x, st.y);
          targetCtx.rotate(st.rot);
          targetCtx.fillStyle = st.c;
          targetCtx.beginPath();
          targetCtx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.fillStyle = "rgba(253, 186, 116, 0.30)";
          targetCtx.beginPath();
          targetCtx.ellipse(0, -3, st.rx * 0.56, st.ry * 0.38, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.restore();
        }
        if (label) {
          const pillW = Math.min(cw - 22, 130);
          const pillH = 26;
          drawFmSpritePaperTag(targetCtx, cw * 0.5, 19, pillW, pillH, label, {
            isFocused,
            fontSize: 13.5,
            tilt: 0.022
          });
        }
      };

      let baseCanvas = null;
      if (canUseCache) {
        const key = cw + "|" + ch + "|" + (isFocused ? "1" : "0") + "|" + label;
        baseCanvas = campfireSpriteBaseCache.get(key) || null;
        if (!baseCanvas) {
          const c = document.createElement("canvas");
          c.width = cw;
          c.height = ch;
          const bc = c.getContext("2d");
          if (bc) {
            drawCampfireBaseTo(bc);
            if (campfireSpriteBaseCache.size > 8) campfireSpriteBaseCache.clear();
            campfireSpriteBaseCache.set(key, c);
            baseCanvas = c;
          }
        }
      }

      ctx.clearRect(0, 0, cw, ch);

      // 1. Halo chaud au sol (ancré tout en bas du canvas) + lueur ambiante derrière les flammes
      if (IS_MOBILE) {
        ctx.save();
        ctx.translate(cx, 238);
        ctx.scale(1.0, 22.0 / 86.0);
        ctx.fillStyle = isFocused ? "rgba(254, 240, 138, 0.20)" : "rgba(251, 146, 60, 0.16)";
        ctx.beginPath();
        ctx.arc(0, 0, 82 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(234, 88, 12, 0.16)";
        ctx.beginPath();
        ctx.arc(0, 0, 52 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        const rAmb = 84 * (0.94 + 0.06 * pulse);
        ctx.fillStyle = isFocused ? "rgba(254, 240, 138, 0.15)" : "rgba(253, 186, 116, 0.11)";
        ctx.beginPath();
        ctx.arc(cx, 178, rAmb, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(249, 115, 22, 0.10)";
        ctx.beginPath();
        ctx.arc(cx, 182, rAmb * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (typeof ctx.createRadialGradient === "function") {
        ctx.save();
        ctx.translate(cx, 238);
        ctx.scale(1.0, 22.0 / 86.0);
        const gg = ctx.createRadialGradient(0, 0, 8, 0, 0, 86 * pulse);
        gg.addColorStop(0.0, isFocused ? "rgba(254, 240, 138, 0.52)" : "rgba(251, 146, 60, 0.36)");
        gg.addColorStop(0.55, "rgba(234, 88, 12, 0.18)");
        gg.addColorStop(1.0, "rgba(234, 88, 12, 0.0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(0, 0, 86 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const fg = ctx.createRadialGradient(cx, 184, 8, cx, 178, 92 * (0.94 + 0.06 * pulse));
        fg.addColorStop(0.0, isFocused ? "rgba(254, 240, 138, 0.34)" : "rgba(253, 186, 116, 0.22)");
        fg.addColorStop(0.55, "rgba(249, 115, 22, 0.10)");
        fg.addColorStop(1.0, "rgba(249, 115, 22, 0.0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(cx, 178, 92 * (0.94 + 0.06 * pulse), 0, Math.PI * 2);
        ctx.fill();
      }

      if (baseCanvas) ctx.drawImage(baseCanvas, 0, 0, cw, ch);
      else drawCampfireBaseTo(ctx);

      // Braises pulsantes sous les flammes
      const embersBed = [
        { x: cx - 22, y: 226, r: 10, c: "#dc2626" },
        { x: cx - 6, y: 228, r: 12, c: "#f97316" },
        { x: cx + 12, y: 227, r: 11, c: "#dc2626" },
        { x: cx + 2, y: 225, r: 7, c: "#fde047" },
        { x: cx - 14, y: 224, r: 6, c: "#f97316" }
      ];
      for (let i = 0; i < embersBed.length; i++) {
        const eb = embersBed[i];
        const glow = 0.78 + 0.22 * Math.sin(t * 6.5 + i * 1.4);
        ctx.save();
        ctx.globalAlpha = glow;
        ctx.fillStyle = eb.c;
        ctx.beginPath();
        ctx.ellipse(eb.x, eb.y, eb.r * 1.2, eb.r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }


      // 4. Flammes animées 3 couches (courbes de Bézier ondulantes)
      const drawFlameLayer = (baseY, halfW, height, swayFreq, swayAmp, phase, stops) => {
        const tipX = cx + Math.sin(t * swayFreq + phase) * swayAmp + Math.sin(t * swayFreq * 1.7 + phase) * (swayAmp * 0.35);
        const tipY = baseY - height * (0.94 + 0.08 * Math.sin(t * (swayFreq * 1.25) + phase));
        const grad = typeof ctx.createLinearGradient === "function"
          ? ctx.createLinearGradient(cx, baseY, tipX, tipY)
          : null;
        if (grad) {
          for (let si = 0; si < stops.length; si++) grad.addColorStop(stops[si][0], stops[si][1]);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = stops[0][1];
        }
        ctx.beginPath();
        ctx.moveTo(cx, baseY + 6);
        ctx.bezierCurveTo(
          cx - halfW * 1.22, baseY - height * 0.14,
          cx - halfW * 0.96 + Math.sin(t * swayFreq * 0.9 + phase) * 5, baseY - height * 0.62,
          tipX, tipY
        );
        ctx.bezierCurveTo(
          cx + halfW * 0.96 + Math.cos(t * swayFreq * 1.1 + phase) * 5, baseY - height * 0.60,
          cx + halfW * 1.22, baseY - height * 0.14,
          cx, baseY + 6
        );
        ctx.closePath();
        ctx.fill();
      };

      // Deux flammèches latérales
      const drawSideFlame = (ox, baseY, halfW, height, phase) => {
        const tipX = ox + Math.sin(t * 6.4 + phase) * 8;
        const tipY = baseY - height * (0.92 + 0.10 * Math.sin(t * 8.1 + phase));
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(ox - halfW * 0.5, baseY + 2);
        ctx.quadraticCurveTo(ox - halfW * 1.2, baseY - height * 0.5, tipX, tipY);
        ctx.quadraticCurveTo(ox + halfW * 1.1, baseY - height * 0.45, ox + halfW * 0.5, baseY + 2);
        ctx.closePath();
        ctx.fill();
      };
      drawSideFlame(cx - 28, 220, 15, 58, 0.7);
      drawSideFlame(cx + 29, 221, 14, 52, 2.3);

      // Couche externe rouge-orangée
      drawFlameLayer(222, 42, 108, 5.4, 11, 0.0, [
        [0.0, "#ea580c"],
        [0.52, "#f97316"],
        [1.0, "#fb923c"]
      ]);
      // Couche médiane ambre-or
      drawFlameLayer(222, 28, 82, 6.8, 8, 1.3, [
        [0.0, "#f59e0b"],
        [0.55, "#facc15"],
        [1.0, "#fef08a"]
      ]);
      // Cœur lumineux crème
      drawFlameLayer(221, 15, 50, 8.2, 5, 2.4, [
        [0.0, "#fffbeb"],
        [0.65, "#fef9c3"],
        [1.0, "#fef08a"]
      ]);

      // 5. 7 étincelles / braises montantes en boucle continue
      const sparks = [
        { seed: 0.04, speed: 0.46, amp: 24, ox: -10, r: 3.4, c: "#fef08a" },
        { seed: 0.19, speed: 0.52, amp: 30, ox: 12, r: 2.8, c: "#fb923c" },
        { seed: 0.34, speed: 0.40, amp: 20, ox: -4, r: 3.8, c: "#ffffff" },
        { seed: 0.49, speed: 0.58, amp: 34, ox: 18, r: 2.6, c: "#fef08a" },
        { seed: 0.63, speed: 0.44, amp: 26, ox: -18, r: 3.1, c: "#fb923c" },
        { seed: 0.77, speed: 0.55, amp: 22, ox: 6, r: 2.5, c: "#fde68a" },
        { seed: 0.91, speed: 0.48, amp: 28, ox: 0, r: 3.2, c: "#fef08a" }
      ];
      for (let i = 0; i < sparks.length; i++) {
        const spk = sparks[i];
        const life = (t * spk.speed + spk.seed) % 1.0;
        const sy = 212.0 + (42.0 - 212.0) * life;
        const sx = cx + spk.ox + Math.sin(life * 7.5 + spk.seed * 12.0) * spk.amp * (0.35 + life * 0.65);
        const fade = life < 0.15 ? life / 0.15 : (1.0 - life) / 0.85;
        const sr = spk.r * (0.55 + 0.55 * (1.0 - life));
        ctx.save();
        if (IS_MOBILE) {
          ctx.globalAlpha = clamp(fade, 0, 1) * 0.30;
          ctx.fillStyle = spk.c;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (typeof ctx.createRadialGradient === "function") {
          ctx.globalAlpha = clamp(fade, 0, 1) * 0.92;
          const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sr * 2.8);
          sg.addColorStop(0.0, spk.c);
          sg.addColorStop(1.0, "rgba(251, 146, 60, 0.0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = clamp(fade, 0, 1) * 0.92;
        ctx.fillStyle = spk.c;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function resolveSpriteMiniGameVisuals(item) {
      if (item && item.style === "moon_constellations") {
        return {
          customRenderCanvas: drawMoonConstellationsSpriteCanvas,
          animatedCanvas: true,
          animFps: 24,
          moonFlip: Boolean(item.moonFlip)
        };
      }
      if (item && item.style === "campfire_braises") {
        return {
          customRenderCanvas: drawCampfireBraisesSpriteCanvas,
          animatedCanvas: true,
          animFps: 24,
          upright: true,
          grounded: true
        };
      }
      return {};
    }

    let domCampfireModal = null;
    let campfireModalEsc = null;

    function closeCampfireOptionsModal() {
      if (domCampfireModal && domCampfireModal.classList) domCampfireModal.classList.remove("open");
      if (campfireModalEsc && typeof window !== "undefined") {
        window.removeEventListener("keydown", campfireModalEsc, true);
        campfireModalEsc = null;
      }
    }

    function launchCampfireMiniGameWithFocus(spriteItem, gameId) {
      const targetSp = fmSprites.find((s) => s.id === spriteItem.spriteId);
      if (targetSp) {
        const clone = Object.assign({}, targetSp, {
          immediateModal: false,
          onTrigger: null,
          actionType: "minigame",
          miniGameId: gameId || targetSp.miniGameId || "braises"
        });
        triggerFmSprite(clone);
      } else {
        launchFmMiniGame(gameId || "braises");
      }
    }

    function openCampfireOptionsModal(spriteItem) {
      const opts = Array.isArray(spriteItem && spriteItem.campfireOptions) ? spriteItem.campfireOptions : [];
      if (opts.length < 2 || typeof document === "undefined" || !document.body) {
        launchCampfireMiniGameWithFocus(spriteItem || {}, (spriteItem && spriteItem.gameId) || "braises");
        return;
      }
      if (!document.getElementById("h2-campfire-modal-styles") && document.head) {
        const st = document.createElement("style");
        st.id = "h2-campfire-modal-styles";
        st.textContent = [
          "#h2-campfire-options-modal{position:fixed;inset:0;z-index:2860;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,0.68);backdrop-filter:blur(6px);padding:16px;}",
          "#h2-campfire-options-modal.open{display:flex;}",
          ".h2-cf-card{position:relative;isolation:isolate;width:min(360px,92vw);padding:22px 20px 18px;color:var(--h2p-ink,#f6eed9);font-family:system-ui,-apple-system,sans-serif;text-align:center;display:flex;flex-direction:column;gap:10px;filter:var(--h2p-shadow,drop-shadow(0 6px 0 rgba(7,9,22,0.78)) drop-shadow(0 16px 28px rgba(4,6,16,0.52)));}",
          ".h2-cf-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
          ".h2-cf-title{font-size:19px;font-weight:800;color:var(--h2p-accent,#f6de78);margin:0;}",
          ".h2-cf-sub{font-size:13px;font-weight:700;color:var(--h2p-muted,#c9bfdf);margin:0 0 2px;}",
          ".h2-cf-btn{position:relative;isolation:isolate;appearance:none;background:transparent;border:none;padding:12px 14px;font:800 13.5px system-ui,-apple-system,sans-serif;color:var(--h2p-ink,#f6eed9);cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.72)));transition:transform 0.14s ease;}",
          ".h2-cf-btn::before{content:'';position:absolute;inset:0;z-index:-1;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
          ".h2-cf-btn:hover{transform:translateY(-1px) rotate(-0.5deg);}",
          ".h2-cf-btn-sub{font-size:11.5px;font-weight:600;color:var(--h2p-muted,#c9bfdf);}",
          ".h2-cf-cancel{align-items:center;text-align:center;color:var(--h2p-muted,#c9bfdf);margin-top:2px;}"
        ].join("\n");
        document.head.appendChild(st);
      }
      if (!domCampfireModal) {
        domCampfireModal = document.createElement("div");
        domCampfireModal.id = "h2-campfire-options-modal";
        domCampfireModal.setAttribute("role", "dialog");
        domCampfireModal.setAttribute("aria-modal", "true");
        domCampfireModal.addEventListener("click", (e) => {
          if (e.target === domCampfireModal) closeCampfireOptionsModal();
        });
        document.body.appendChild(domCampfireModal);
      }
      const listHtml = opts.map((op, i) => (
        '<button type="button" class="h2-cf-btn" data-cf-opt-idx="' + i + '">' +
        '<span>' + (op.icon || "✨") + " " + op.title + "</span>" +
        (op.subtitle ? ('<span class="h2-cf-btn-sub">' + op.subtitle + "</span>") : "") +
        "</button>"
      )).join("");
      domCampfireModal.innerHTML = [
        '<div class="h2-cf-card">',
        '  <h3 class="h2-cf-title">🔥 ' + (spriteItem.title || "Feu de camp") + "</h3>",
        '  <p class="h2-cf-sub">Choisis ton activité</p>',
        listHtml,
        '  <button type="button" class="h2-cf-btn h2-cf-cancel" data-cf-cancel="1"><span>Fermer</span></button>',
        "</div>"
      ].join("");
      domCampfireModal.querySelectorAll("[data-cf-opt-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-cf-opt-idx"));
          const chosen = opts[idx];
          closeCampfireOptionsModal();
          if (!chosen) return;
          if (chosen.kind === "trait_battle") {
            const tb = (typeof window !== "undefined" && window.H2Studio) ? window.H2Studio.traitBattle : null;
            if (tb && typeof tb.openLobby === "function") {
              tb.openLobby();
            } else {
              showToast("⚔️ Combat de traits indisponible dans cette vue");
            }
          } else {
            launchCampfireMiniGameWithFocus(spriteItem, chosen.gameId || spriteItem.gameId || "braises");
          }
        });
      });
      const cancelBtn = domCampfireModal.querySelector("[data-cf-cancel]");
      if (cancelBtn) cancelBtn.addEventListener("click", closeCampfireOptionsModal);
      domCampfireModal.classList.add("open");
      if (typeof window !== "undefined" && !campfireModalEsc) {
        campfireModalEsc = (e) => {
          if (e.key === "Escape") closeCampfireOptionsModal();
        };
        window.addEventListener("keydown", campfireModalEsc, true);
      }
    }

    function applySpriteMiniGamesToFmSprites() {
      if (!Array.isArray(params.spriteMiniGames)) return;
      for (let i = 0; i < params.spriteMiniGames.length; i++) {
        const item = params.spriteMiniGames[i];
        const visuals = resolveSpriteMiniGameVisuals(item);
        const hasCampfireMenu = Array.isArray(item.campfireOptions) && item.campfireOptions.length >= 2;
        const menuProps = hasCampfireMenu
          ? { immediateModal: true, onTrigger: () => openCampfireOptionsModal(item) }
          : { immediateModal: false, onTrigger: null };
        const existing = fmSprites.find((s) => s.id === item.spriteId);
        if (existing) {
          if (item.title !== undefined) existing.title = item.title;
          if (item.subtitle !== undefined) existing.subtitle = item.subtitle;
          if (item.icon !== undefined) existing.icon = item.icon;
          existing.kind = "minigame";
          existing.actionType = "minigame";
          existing.miniGameId = item.gameId;
          existing.clickable = true;
          if (Array.isArray(item.palette)) existing.palette = item.palette.slice();
          if (Array.isArray(item.pos)) existing.pos = item.pos.slice(0, 3);
          if (Array.isArray(item.restNormal)) existing.restNormal = item.restNormal.slice(0, 3);
          if (Number.isFinite(item.size)) existing.size = item.size;
          if (Number.isFinite(item.tendency)) existing.tendency = item.tendency;
          if (Number.isFinite(item.standoff)) existing.standoff = item.standoff;
          Object.assign(existing, visuals, menuProps);
          if (item.upright !== undefined) existing.upright = Boolean(item.upright);
          if (item.grounded !== undefined) existing.grounded = Boolean(item.grounded);
          existing.canvas = null;
          existing.lastAnimCanvasAt = -10;
          existing.version = (existing.version || 0) + 1;
        } else {
          fmSprites.push(Object.assign({
            id: item.spriteId,
            title: item.title || item.gameId,
            subtitle: item.subtitle || "Tap : raccord & jouer",
            icon: item.icon || "🎮",
            kind: "minigame",
            actionType: "minigame",
            miniGameId: item.gameId,
            clickable: true,
            pos: Array.isArray(item.pos) ? item.pos.slice(0, 3) : [0.0, 0.70, -0.80],
            restNormal: Array.isArray(item.restNormal) ? item.restNormal.slice(0, 3) : [0.0, 0.0, 1.0],
            size: Number.isFinite(item.size) ? item.size : 0.12,
            tendency: Number.isFinite(item.tendency) ? item.tendency : 0.80,
            standoff: Number.isFinite(item.standoff) ? item.standoff : 0.38,
            upright: item.upright !== undefined ? Boolean(item.upright) : Boolean(visuals.upright),
            grounded: item.grounded !== undefined ? Boolean(item.grounded) : Boolean(visuals.grounded),
            palette: Array.isArray(item.palette) ? item.palette.slice() : ["#fb923c", "#431407", "#fde68a"],
            slotId: FM_SPRITE_SLOT_PREFIX + item.spriteId,
            canvas: null,
            lastAnimCanvasAt: -10,
            phase: fmSprites.length * 1.37,
            pulse: 0.0,
            version: 1
          }, visuals, menuProps));
        }
      }
    }

    function renderChoirPortalSpriteCanvas(ctx, w, h, sprite, phase, isFocused) {
      if (typeof window !== "undefined" && window.H2ChoirPortal && typeof window.H2ChoirPortal.drawChoirAlienSpriteCanvas === "function") {
        window.H2ChoirPortal.drawChoirAlienSpriteCanvas(ctx, w, h, sprite, phase, isFocused);
      }
    }

    function triggerChoirPortalSprite() {
      if (typeof window !== "undefined" && window.H2Studio && window.H2Studio.choirPortal && typeof window.H2Studio.choirPortal.openConfirmModal === "function") {
        window.H2Studio.choirPortal.openConfirmModal();
      }
    }

    function onPaperSpriteStart() {
      unlockPaperForDiceFromSprite(false);
    }

    function onPaperSpriteTrigger() {
      openPaperCutoutModal({ fromSprite: true });
    }

    function drawDecorSwitchAlienSpriteCanvas(ctx, w, h, spSpec, _animTime, isFocused) {
      if (!ctx) return;
      const cw = Math.max(64, Number(w) || 256);
      const ch = Math.max(64, Number(h) || 256);
      const activeAlt = Boolean(
        typeof window !== "undefined" &&
        window.H2Studio &&
        window.H2Studio.decorSwitch &&
        typeof window.H2Studio.decorSwitch.getState === "function" &&
        window.H2Studio.decorSwitch.getState().activeAlt
      );
      const bodyCol = activeAlt ? "#5ef2d6" : "#c084fc";
      const bellyCol = activeAlt ? "#fde047" : "#f472b6";
      const outlineCol = "#221036";
      const accentOrb = activeAlt ? "#c084fc" : "#fef08a";
      const cx = cw * 0.5;

      ctx.clearRect(0, 0, cw, ch);
      ctx.save();

      // Ombre douce ancrée au sol
      ctx.save();
      ctx.fillStyle = "rgba(14, 8, 28, 0.42)";
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") ctx.ellipse(cx, ch - 12, cw * 0.24, ch * 0.045, 0, 0, Math.PI * 2);
      else ctx.arc(cx, ch - 12, cw * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Halo nuage papier découpé derrière l'alien
      ctx.save();
      ctx.globalAlpha = isFocused ? 0.42 : 0.24;
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(cx - 28, ch * 0.56, 36, 0, Math.PI * 2);
      ctx.arc(cx + 26, ch * 0.54, 34, 0, Math.PI * 2);
      ctx.arc(cx, ch * 0.48, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Petite planète à anneau flottante (symbole du switch décor)
      const px = cx + 56;
      const py = ch * 0.40;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.32);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") ctx.ellipse(0, 0, 22, 7.5, 0, 0, Math.PI * 2);
      else ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = bellyCol;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Deux antennes spirales recourbées avec petites billes lumineuses
      ctx.save();
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 20, ch * 0.36);
      ctx.quadraticCurveTo(cx - 48, ch * 0.22, cx - 34, ch * 0.16);
      ctx.moveTo(cx + 20, ch * 0.36);
      ctx.quadraticCurveTo(cx + 48, ch * 0.22, cx + 34, ch * 0.16);
      ctx.stroke();
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.fillStyle = accentOrb;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx - 34, ch * 0.16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 34, ch * 0.16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Petites jambes en papier découpé
      ctx.save();
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - 22, ch * 0.80);
      ctx.lineTo(cx - 28, ch - 14);
      ctx.lineTo(cx - 10, ch - 14);
      ctx.lineTo(cx - 6, ch * 0.80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 6, ch * 0.80);
      ctx.lineTo(cx + 10, ch - 14);
      ctx.lineTo(cx + 28, ch - 14);
      ctx.lineTo(cx + 22, ch * 0.80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Corps triangulaire/poire en papier découpé (forme distincte de l'alien bleu rond)
      ctx.save();
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = isFocused ? "#fef08a" : outlineCol;
      ctx.lineWidth = isFocused ? 4.2 : 3.4;
      ctx.beginPath();
      ctx.moveTo(cx, ch * 0.25);
      ctx.lineTo(cx + 46, ch * 0.44);
      ctx.lineTo(cx + 50, ch * 0.72);
      ctx.lineTo(cx + 32, ch * 0.84);
      ctx.lineTo(cx - 32, ch * 0.84);
      ctx.lineTo(cx - 50, ch * 0.72);
      ctx.lineTo(cx - 46, ch * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ventre pastel contrasté
      ctx.fillStyle = bellyCol;
      ctx.beginPath();
      ctx.moveTo(cx - 24, ch * 0.64);
      ctx.lineTo(cx + 24, ch * 0.64);
      ctx.lineTo(cx + 18, ch * 0.81);
      ctx.lineTo(cx - 18, ch * 0.81);
      ctx.closePath();
      ctx.fill();

      // 3 yeux ronds en triangle (signature alien switch décor)
      const eyes = [
        [cx, ch * 0.39, 9.5],
        [cx - 21, ch * 0.50, 8.2],
        [cx + 21, ch * 0.50, 8.2]
      ];
      for (let i = 0; i < eyes.length; i++) {
        const [ex, ey, er] = eyes[i];
        ctx.fillStyle = "#fff8eb";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = outlineCol;
        ctx.beginPath();
        ctx.arc(ex + 1.2, ey + 0.8, er * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - 1.5, ey - 1.8, er * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Petit sourire espiègle
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 12, ch * 0.61);
      ctx.quadraticCurveTo(cx, ch * 0.67, cx + 12, ch * 0.61);
      ctx.stroke();

      // Bras gauche tenant un nuage de transition luma
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 42, ch * 0.62);
      ctx.lineTo(cx - 64, ch * 0.56);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(cx - 72, ch * 0.55, 8.5, 0, Math.PI * 2);
      ctx.arc(cx - 63, ch * 0.50, 7.5, 0, Math.PI * 2);
      ctx.arc(cx - 56, ch * 0.57, 7.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Cartouche vectoriel 4 angles sans angle droit en haut
      const label = String((spSpec && spSpec.title) || "Décor").trim();
      if (label && typeof window !== "undefined" && window.H2VectorTag && typeof window.H2VectorTag.draw === "function") {
        window.H2VectorTag.draw(ctx, cx, 18, Math.min(cw - 20, 148), 26, label, {
          isFocused,
          bgColor: "rgba(24, 14, 48, 0.88)",
          borderColor: isFocused ? "#fef08a" : bodyCol,
          textColor: isFocused ? "#fef08a" : "#f8fafc",
          fontSize: 11.2,
          lineWidth: isFocused ? 2.4 : 1.9,
          tilt: 0.018
        });
      }
      ctx.restore();
    }

    function renderDecorSwitchSpriteCanvas(ctx, w, h, sprite, phase, isFocused) {
      drawDecorSwitchAlienSpriteCanvas(ctx, w, h, sprite, phase, isFocused);
    }

    function triggerDecorSwitchSprite() {
      const ds = (typeof window !== "undefined" && window.H2Studio) ? window.H2Studio.decorSwitch : null;
      if (!ds) return;
      if (typeof ds.openModal === "function") {
        ds.openModal();
      } else if (typeof ds.toggle === "function") {
        ds.toggle();
      }
    }

    function buildDecorSwitchSpriteSpec() {
      const ds = params.decorSwitch;
      if (!ds || !ds.enabled) return null;
      const spriteId = typeof ds.spriteId === "string" && ds.spriteId.trim() ? ds.spriteId.trim() : "switch_decor_alien";
      return {
        id: spriteId,
        title: ds.title || "Décor",
        subtitle: ds.subtitle || "Tap : changer de monde",
        icon: "🛸",
        kind: "interaction",
        actionType: "decor_switch",
        immediateModal: true,
        clickable: true,
        pos: Array.isArray(ds.pos) && ds.pos.length >= 3 ? ds.pos.slice(0, 3).map(Number) : [-0.88, 0.19, -1.04],
        restNormal: Array.isArray(ds.restNormal) && ds.restNormal.length >= 3 ? ds.restNormal.slice(0, 3).map(Number) : [0.68, 0.0, 0.73],
        size: Number.isFinite(Number(ds.size)) ? Number(ds.size) : 0.20,
        tendency: Number.isFinite(Number(ds.tendency)) ? Number(ds.tendency) : 0.65,
        standoff: Number.isFinite(Number(ds.standoff)) ? Number(ds.standoff) : 0.50,
        upright: ds.upright !== false,
        grounded: ds.grounded !== false,
        palette: Array.isArray(ds.palette) && ds.palette.length > 0 ? ds.palette.slice() : ["#c084fc", "#1e1036", "#fef08a"],
        customRenderCanvas: renderDecorSwitchSpriteCanvas,
        onTrigger: triggerDecorSwitchSprite
      };
    }

    function ensureDecorSwitchSprite() {
      const spec = buildDecorSwitchSpriteSpec();
      if (!spec) return;
      const existing = fmSprites.find((s) => s.id === spec.id);
      if (existing) {
        Object.assign(existing, spec);
        existing.canvas = null;
        existing.version = (existing.version || 0) + 1;
      } else {
        fmSprites.push(Object.assign({}, spec, {
          slotId: FM_SPRITE_SLOT_PREFIX + spec.id,
          canvas: null,
          phase: fmSprites.length * 1.37,
          pulse: 0.0,
          version: 1
        }));
      }
    }

    function buildChoirPortalSpriteSpec() {
      const cp = params.choirPortal;
      if (!cp || !cp.enabled) return null;
      const spriteId = typeof cp.spriteId === "string" && cp.spriteId.trim() ? cp.spriteId.trim() : "portail_chorale_alien";
      return {
        id: spriteId,
        title: cp.title || "Chorale",
        subtitle: cp.subtitle || "Tap : entrer en chorale",
        icon: "👽",
        kind: "interaction",
        actionType: "choir_portal",
        immediateModal: true,
        clickable: true,
        pos: Array.isArray(cp.pos) && cp.pos.length >= 3 ? cp.pos.slice(0, 3).map(Number) : [0.88, 0.19, -1.04],
        restNormal: Array.isArray(cp.restNormal) && cp.restNormal.length >= 3 ? cp.restNormal.slice(0, 3).map(Number) : [-0.68, 0.0, 0.73],
        size: Number.isFinite(Number(cp.size)) ? Number(cp.size) : 0.20,
        tendency: Number.isFinite(Number(cp.tendency)) ? Number(cp.tendency) : 0.65,
        standoff: Number.isFinite(Number(cp.standoff)) ? Number(cp.standoff) : 0.50,
        upright: cp.upright !== false,
        grounded: cp.grounded !== false,
        palette: Array.isArray(cp.palette) && cp.palette.length > 0 ? cp.palette.slice() : ["#a8d5ea", "#0c1e3d", "#e0f2fe"],
        customRenderCanvas: renderChoirPortalSpriteCanvas,
        onTrigger: triggerChoirPortalSprite
      };
    }

    function ensureChoirPortalSprite() {
      const spec = buildChoirPortalSpriteSpec();
      if (!spec) return;
      const existing = fmSprites.find((s) => s.id === spec.id);
      if (existing) {
        Object.assign(existing, spec);
        existing.canvas = null;
        existing.version = (existing.version || 0) + 1;
      } else {
        fmSprites.push(Object.assign({}, spec, {
          slotId: FM_SPRITE_SLOT_PREFIX + spec.id,
          canvas: null,
          phase: fmSprites.length * 1.37,
          pulse: 0.0,
          version: 1
        }));
      }
    }

    function syncSpriteMiniGamesToMouchePtero(mp) {
      if (!mp || typeof mp.addSprite !== "function") return;
      if (Array.isArray(params.spriteMiniGames)) {
        for (let i = 0; i < params.spriteMiniGames.length; i++) {
          const item = params.spriteMiniGames[i];
          const visuals = resolveSpriteMiniGameVisuals(item);
          const hasCampfireMenu = Array.isArray(item.campfireOptions) && item.campfireOptions.length >= 2;
          const menuProps = hasCampfireMenu
            ? { immediateModal: true, onTrigger: () => openCampfireOptionsModal(item) }
            : { immediateModal: false, onTrigger: null };
          mp.addSprite(Object.assign({
            id: item.spriteId,
            title: item.title,
            subtitle: item.subtitle,
            icon: item.icon,
            kind: "minigame",
            actionType: "minigame",
            miniGameId: item.gameId,
            clickable: true,
            pos: item.pos,
            restNormal: item.restNormal,
            size: item.size,
            tendency: item.tendency,
            standoff: item.standoff,
            upright: item.upright,
            grounded: item.grounded,
            palette: item.palette
          }, visuals, menuProps));
        }
      }
      const cpSpec = buildChoirPortalSpriteSpec();
      if (cpSpec) {
        mp.addSprite(cpSpec);
      }
      const dsSpec = buildDecorSwitchSpriteSpec();
      if (dsSpec) {
        mp.addSprite(dsSpec);
      }
      if (typeof mp.removeSprite === "function" && Array.isArray(params.hiddenSpriteIds)) {
        for (let i = 0; i < params.hiddenSpriteIds.length; i++) {
          mp.removeSprite(params.hiddenSpriteIds[i]);
        }
      }
    }

    applySpriteMiniGamesToFmSprites();
    ensureChoirPortalSprite();
    ensureDecorSwitchSprite();

    const spriteFocus = {
      active: false,
      mode: "none", // "to_sprite" | "hold_sprite" | "return"
      elapsed: 0.0,
      holdElapsed: 0.0,
      duration: 0.95,
      spriteId: "",
      fromEye: [0, 0.6, 0],
      ctrlEye: [0, 0.6, 0],
      toEye: [0, 0.6, 0],
      fromDir: [0, 0, -1],
      toDir: [0, 0, -1],
      fromUp: [0, 1, 0],
      toUp: [0, 1, 0],
      fromLook: [0, 0.6, -1],
      toLook: [0, 0.6, -1],
      fromFov: 68.0,
      toFov: 56.0,
      savedFov: 68.0,
      savedCenterPos: [0, 0.6, 0],
      savedYawDeg: 0.0,
      savedPitchDeg: 0.0,
      hasModalOrGame: false,
      pendingMiniGame: false,
      waitingMiniGameClose: false,
      miniGameId: "",
      autoEnabledMiniGameId: "",
      pendingPaperModal: false,
      waitingPaperModal: false
    };

    const fmSpriteBursts = [];

    function drawFmSpritePaperTag(ctx, cx, cy, w, h, label, opts) {
      const o = opts || {};
      const isFocused = Boolean(o.isFocused);
      const fontSize = Number(o.fontSize) || 12.5;
      const tilt = Number(o.tilt) || -0.02;
      if (typeof window !== "undefined" && window.H2VectorTag && typeof window.H2VectorTag.draw === "function") {
        window.H2VectorTag.draw(ctx, cx, cy, w, h, label, {
          isFocused,
          fontSize,
          tilt,
          bgColor: isFocused ? "#3b336b" : "#221e42",
          borderColor: isFocused ? "#f6de78" : "rgba(240, 223, 170, 0.68)",
          textColor: isFocused ? "#f6de78" : "#f6eed9"
        });
        return;
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.fillStyle = isFocused ? "#3b336b" : "#2a244f";
      ctx.beginPath();
      ctx.rect(-w * 0.5, -h * 0.5, w, h);
      ctx.fill();
      ctx.restore();
    }

    function buildFmSpriteCanvas(sp, animTime) {
      if (typeof document === "undefined") return null;
      const S = 256;
      const physS = IS_MOBILE ? 160 : 256;
      const cvs = sp.canvas || document.createElement("canvas");
      if (cvs.width !== physS) cvs.width = physS;
      if (cvs.height !== physS) cvs.height = physS;
      const ctx = cvs.getContext("2d");
      if (!ctx) {
        cvs._h2Version = sp.version || 1;
        return cvs;
      }
      if (typeof ctx.setTransform === "function") {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, physS, physS);
        if (physS !== S) {
          const sc = physS / S;
          ctx.setTransform(sc, 0, 0, sc, 0, 0);
        }
      } else {
        ctx.clearRect(0, 0, S, S);
      }
      if (typeof sp.customRenderCanvas === "function") {
        sp.customRenderCanvas(ctx, S, S, sp, Number(animTime) || 0, false);
        cvs._h2Version = sp.version || 1;
        return cvs;
      }
      const pal = sp.palette || ["#38f2c8", "#0f172a", "#fef08a"];
      const grad = ctx.createRadialGradient(128, 118, 12, 128, 118, 108);
      grad.addColorStop(0.0, pal[2] || "#ffffff");
      grad.addColorStop(0.42, pal[0] || "#38f2c8");
      grad.addColorStop(0.84, pal[1] || "#0f172a");
      grad.addColorStop(1.0, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(128, 118, 104, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = sp.clickable ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.42)";
      ctx.lineWidth = sp.clickable ? 6 : 3;
      ctx.beginPath();
      ctx.arc(128, 118, sp.clickable ? 82 : 74, 0, Math.PI * 2);
      ctx.stroke();

      if (typeof sp.customDrawIcon === "function") {
        sp.customDrawIcon(ctx, 128, 114, 58);
      } else {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "700 68px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(sp.icon || "✨", 128, 114);
      }

      if (sp.clickable && sp.title) {
        drawFmSpritePaperTag(ctx, 128, 216, 216, 46, sp.title, {
          isFocused: Boolean(sp.isFocused),
          fontSize: 20,
          tilt: -0.018
        });
      }
      cvs._h2Version = sp.version || 1;
      return cvs;
    }

    function clearFmSpritesFromRenderer() {
      fmSpritesRenderedOnSelf = false;
      if (!renderer) return;
      for (let i = 0; i < fmSprites.length; i++) {
        if (typeof renderer.setDynamicTexturedQuad === "function") {
          renderer.setDynamicTexturedQuad(fmSprites[i].slotId, null, null, 0, null, 0, "scene");
        } else if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(fmSprites[i].slotId);
        }
      }
    }

    function isFmSpriteVisible(sp) {
      if (!sp) return false;
      if (Array.isArray(params.hiddenSpriteIds) && params.hiddenSpriteIds.includes(sp.id)) return false;
      if (sp.actionType === "paper_cutout") return isHybridPaperActive();
      return true;
    }

    function hitTestFmSprite(ray) {
      if (portalChoirMode || !params.showSprites || !ray) return null;
      let best = null;
      for (let i = 0; i < fmSprites.length; i++) {
        const sp = fmSprites[i];
        if (!sp.clickable || !isFmSpriteVisible(sp)) continue;
        const oc = vSub(sp.pos, ray.origin);
        const camDist = Math.hypot(oc[0], oc[1], oc[2]);
        const minClickDist = Math.max(0.40, sp.size * 2.1);
        if (camDist < minClickDist) continue;
        const t = vDot(oc, ray.dir);
        if (t < minClickDist || t > 5.0) continue;
        const hitPt = vAddScaled(ray.origin, ray.dir, t);
        const dist = Math.hypot(hitPt[0] - sp.pos[0], hitPt[1] - sp.pos[1], hitPt[2] - sp.pos[2]);
        const hitR = sp.size * (IS_MOBILE ? 1.45 : 1.18);
        if (dist <= hitR && (!best || t < best.dist)) {
          best = { sprite: sp, dist: t };
        }
      }
      return best;
    }

    function triggerFmSprite(sp) {
      if (!sp) return;
      sp.pulse = 1.0;
      fmSpriteBursts.push({
        pos: sp.pos.slice(),
        color: hexToRgb01((sp.palette && sp.palette[0]) || "#38f2c8"),
        age: 0.0,
        maxAge: 1.0
      });
      if (params.audioEnabled) playLocalSwingSound(currentSwingScale);
      if (sp.immediateModal === true && typeof sp.onTrigger === "function") {
        sp.onTrigger(sp);
        return;
      }
      if (sp.actionType === "harmonic_spin") {
        if (isPteroForm(localPlayer) && localPlayer.ptero) {
          localPlayer.ptero.barrelRollTimer = 0.95;
        } else {
          startCreatureSwing(localPlayer);
        }
        showToast("🎵 " + sp.title + " — Pirouette harmonique !");
      } else if (sp.actionType === "alcove_bloom") {
        showToast("✨ " + sp.title + " — Onde lumineuse !");
      } else if (sp.actionType === "paper_cutout") {
        const justUnlocked = unlockPaperForDiceFromSprite(true);
        showToast(justUnlocked
          ? "✂️ " + sp.title + " — Coupage Papier débloqué dans le dé 🎲 !"
          : "✂️ " + sp.title + " — Atelier Coupage Papier !");
      } else if (sp.actionType === "minigame") {
        // Transition directe vers le mini-jeu sans toast technique
      }

      if (activeCamera) {
        const livePose = captureLiveCamState();
        const wasAlreadyFocusing = Boolean(spriteFocus.active);
        alienCamTransition.active = false;
        if (activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
        const curEye = livePose.eye.slice(0, 3);
        const curDir = vNorm(livePose.dir || [0, 0, -1]);
        const curUp = (Array.isArray(livePose.up) && Math.hypot(livePose.up[0], livePose.up[1], livePose.up[2]) > 1e-4)
          ? vNorm(livePose.up)
          : [0, 1, 0];
        const n = vNorm(sp.restNormal || [0, 0, 1]);
        const targetEye = clampPointInsideRoom(vAddScaled(sp.pos, n, sp.standoff || 0.38), 0.16);
        const toDir = vNorm(vSub(sp.pos, targetEye));
        const travelDist = Math.hypot(
          targetEye[0] - curEye[0],
          targetEye[1] - curEye[1],
          targetEye[2] - curEye[2]
        );
        const turnDeg = (Math.acos(clamp(vDot(curDir, toDir), -1.0, 1.0)) * 180.0) / Math.PI;
        const arcLift = clamp(travelDist * 0.12 + 0.04, 0.03, 0.14);
        const mid = [
          (curEye[0] + targetEye[0]) * 0.5,
          (curEye[1] + targetEye[1]) * 0.5 + arcLift,
          (curEye[2] + targetEye[2]) * 0.5
        ];
        if (!wasAlreadyFocusing) {
          spriteFocus.savedFov = Number(livePose.fov) || 68.0;
          spriteFocus.savedCenterPos = Array.isArray(activeCamera.position)
            ? activeCamera.position.slice(0, 3)
            : curEye.slice(0, 3);
          spriteFocus.savedYawDeg = Number(activeCamera.yawDeg) || 0.0;
          spriteFocus.savedPitchDeg = Number(activeCamera.pitchDeg) || 0.0;
        }
        spriteFocus.active = true;
        spriteFocus.mode = "to_sprite";
        spriteFocus.elapsed = 0.0;
        spriteFocus.holdElapsed = 0.0;
        spriteFocus.duration = clamp(0.75 + travelDist * 0.24 + turnDeg / 260.0, 0.78, 1.35);
        spriteFocus.spriteId = sp.id;
        spriteFocus.fromEye = curEye;
        spriteFocus.ctrlEye = clampPointInsideRoom(mid, 0.16);
        spriteFocus.toEye = targetEye;
        spriteFocus.fromDir = curDir;
        spriteFocus.toDir = toDir;
        spriteFocus.fromUp = curUp;
        spriteFocus.toUp = [0, 1, 0];
        spriteFocus.fromLook = vAddScaled(curEye, curDir, 0.8);
        spriteFocus.toLook = sp.pos.slice();
        spriteFocus.fromFov = Number(livePose.fov) || 68.0;
        spriteFocus.toFov = clamp((spriteFocus.savedFov || spriteFocus.fromFov) * 0.86, 48.0, 68.0);
        spriteFocus.hasModalOrGame = (sp.actionType === "minigame" || sp.actionType === "paper_cutout");
        spriteFocus.pendingMiniGame = sp.actionType === "minigame";
        spriteFocus.miniGameId = sp.actionType === "minigame" ? String(sp.miniGameId || params.miniGameId || "accordCarillon") : "";
        spriteFocus.waitingMiniGameClose = false;
        spriteFocus.pendingPaperModal = sp.actionType === "paper_cutout";
        spriteFocus.waitingPaperModal = false;
      } else if (sp.actionType === "paper_cutout") {
        openPaperCutoutModal({ fromSprite: true });
      }
    }

    function launchFmMiniGame(forcedGameId) {
      const targetGame = String(forcedGameId || spriteFocus.miniGameId || params.miniGameId || "accordCarillon");
      const host = (typeof window !== "undefined" && window.H2MiniGameHost) ? window.H2MiniGameHost : null;
      const reg = (typeof window !== "undefined" && window.H2Registry) ? window.H2Registry : null;
      const wasGameEnabled = Boolean(reg && typeof reg.isEnabled === "function" && reg.isEnabled(targetGame));
      if (host && typeof host.openGame === "function" && host.openGame(targetGame)) {
        spriteFocus.waitingMiniGameClose = true;
        spriteFocus.autoEnabledMiniGameId = wasGameEnabled ? "" : targetGame;
        return true;
      }
      if (reg && typeof reg.setEnabled === "function") {
        reg.setEnabled(targetGame, true);
        spriteFocus.waitingMiniGameClose = true;
        spriteFocus.autoEnabledMiniGameId = wasGameEnabled ? "" : targetGame;
        return true;
      }
      showToast("🎮 Mini-jeu indisponible dans cette vue");
      return false;
    }

    function renderFmSprites(dt, camPose) {
      if (portalChoirMode || !params.showSprites || !renderer || typeof renderer.setDynamicTexturedQuad !== "function") {
        if (fmSpritesRenderedOnSelf) clearFmSpritesFromRenderer();
        return;
      }
      fmSpritesRenderedOnSelf = true;
      const eye = camPose ? camPose.position : [0, 0.6, 0];
      const camDir = camPose && Array.isArray(camPose.direction) ? camPose.direction : null;
      let mobileAnimWinnerIdx = -1;
      if (IS_MOBILE) {
        let worstOverdue = -1;
        for (let i = 0; i < fmSprites.length; i++) {
          const sp = fmSprites[i];
          if (!isFmSpriteVisible(sp) || !sp.animatedCanvas || !sp.canvas) continue;
          const inFront = camDir
            ? vDot(vSub(sp.pos, eye), camDir) > -0.25
            : true;
          if (!inFront) continue;
          const rawFps = Math.max(4, Number(sp.animFps) || 24);
          const minStep = 1.0 / Math.min(rawFps, 12);
          const overdue = (simTime - (typeof sp.lastAnimCanvasAt === "number" ? sp.lastAnimCanvasAt : -10)) - minStep;
          if (overdue >= 0 && overdue > worstOverdue) {
            worstOverdue = overdue;
            mobileAnimWinnerIdx = i;
          }
        }
      }
      for (let i = 0; i < fmSprites.length; i++) {
        const sp = fmSprites[i];
        if (!isFmSpriteVisible(sp)) {
          if (typeof renderer.setDynamicTexturedQuad === "function") {
            renderer.setDynamicTexturedQuad(sp.slotId, null, null, 0, null, 0, "scene");
          }
          continue;
        }
        if (!sp.canvas) {
          sp.canvas = buildFmSpriteCanvas(sp, simTime + sp.phase);
          sp.lastAnimCanvasAt = simTime;
        } else if (sp.animatedCanvas) {
          if (IS_MOBILE) {
            if (i === mobileAnimWinnerIdx) {
              sp.version = (sp.version || 1) + 1;
              sp.lastAnimCanvasAt = simTime;
              buildFmSpriteCanvas(sp, simTime + sp.phase);
            }
          } else {
            const inFront = camDir
              ? vDot(vSub(sp.pos, eye), camDir) > -0.25
              : true;
            const minStep = 1.0 / Math.max(4, Number(sp.animFps) || 24);
            if (inFront && (simTime - (typeof sp.lastAnimCanvasAt === "number" ? sp.lastAnimCanvasAt : -10)) >= minStep) {
              sp.version = (sp.version || 1) + 1;
              sp.lastAnimCanvasAt = simTime;
              buildFmSpriteCanvas(sp, simTime + sp.phase);
            }
          }
        }
        if (!sp.canvas) continue;
        sp.pulse = Math.max(0, sp.pulse - dt * 1.4);
        const bob = sp.grounded ? 0.0 : Math.sin(simTime * 2.1 + sp.phase) * (sp.upright ? 0.004 : 0.018);
        const pos = [sp.pos[0], sp.pos[1] + bob, sp.pos[2]];
        const toCam = vNorm(vSub(eye, pos));
        const restN = vNorm(sp.restNormal || [0, 0, 1]);
        const tend = clamp(sp.tendency || 0.72, 0.0, 1.0);
        const faceN = sp.upright
          ? vNorm([
              restN[0] * (1.0 - tend) + toCam[0] * tend,
              0.0,
              restN[2] * (1.0 - tend) + toCam[2] * tend
            ])
          : vNorm([
              restN[0] * (1.0 - tend) + toCam[0] * tend,
              restN[1] * (1.0 - tend) + toCam[1] * tend,
              restN[2] * (1.0 - tend) + toCam[2] * tend
            ]);
        let right = vCross([0, 1, 0], faceN);
        if (Math.hypot(right[0], right[1], right[2]) < 1e-4) right = [1, 0, 0];
        right = vNorm(right);
        const up = vNorm(vCross(faceN, right));
        const half = sp.size * (1.0 + sp.pulse * 0.24);
        const p0 = [pos[0] - right[0] * half - up[0] * half, pos[1] - right[1] * half - up[1] * half, pos[2] - right[2] * half - up[2] * half];
        const p1 = [pos[0] + right[0] * half - up[0] * half, pos[1] + right[1] * half - up[1] * half, pos[2] + right[2] * half - up[2] * half];
        const p2 = [pos[0] + right[0] * half + up[0] * half, pos[1] + right[1] * half + up[1] * half, pos[2] + right[2] * half + up[2] * half];
        const p3 = [pos[0] - right[0] * half + up[0] * half, pos[1] - right[1] * half + up[1] * half, pos[2] - right[2] * half + up[2] * half];
        if (!sp.quadPos) sp.quadPos = new Float32Array(18);
        const qp = sp.quadPos;
        qp[0] = p0[0]; qp[1] = p0[1]; qp[2] = p0[2];
        qp[3] = p1[0]; qp[4] = p1[1]; qp[5] = p1[2];
        qp[6] = p2[0]; qp[7] = p2[1]; qp[8] = p2[2];
        qp[9] = p0[0]; qp[10] = p0[1]; qp[11] = p0[2];
        qp[12] = p2[0]; qp[13] = p2[1]; qp[14] = p2[2];
        qp[15] = p3[0]; qp[16] = p3[1]; qp[17] = p3[2];
        const camDistFm = Math.hypot(sp.pos[0] - eye[0], sp.pos[1] - eye[1], sp.pos[2] - eye[2]);
        const fadeStartFm = Math.max(0.55, sp.size * 3.0);
        const fadeEndFm = Math.max(0.24, sp.size * 1.25);
        const isFocusedFm = Boolean(spriteFocus.active && spriteFocus.spriteId === sp.id);
        const proxAlphaFm = isFocusedFm ? 1.0 : clamp((camDistFm - fadeEndFm) / Math.max(0.05, fadeStartFm - fadeEndFm), 0.0, 1.0);
        if (proxAlphaFm < 0.02) {
          renderer.setDynamicTexturedQuad(sp.slotId, null, null, 0, null, 0, "scene");
          continue;
        }
        renderer.setDynamicTexturedQuad(sp.slotId, qp, FM_SPRITE_QUAD_UV, 6, sp.canvas, (sp.clickable ? 0.98 : 0.85) * proxAlphaFm, "scene");
      }
      // Anneaux 3D lors des clics sur sprites
      for (let i = fmSpriteBursts.length - 1; i >= 0; i--) {
        const b = fmSpriteBursts[i];
        b.age += dt;
        if (b.age >= b.maxAge) {
          fmSpriteBursts.splice(i, 1);
          continue;
        }
        const k = b.age / b.maxAge;
        const r = 0.05 + k * 0.24;
        const alpha = (1.0 - k) * 0.85;
        mainEmitter.emitRing(b.pos, [0, 1, 0], [1, 0, 0], [0, 0, 1], r, r + 0.012, 18, b.color[0], b.color[1], b.color[2], alpha);
      }
    }

    // Contrôle de vol 3D pour le joueur local en forme Ptéromouche
    const pteroKeys = { fwd: false, back: false, left: false, right: false, up: false, down: false };
    const pteroDrag = { active: false, startX: 0, startY: 0, dx: 0, dy: 0 };

    function updatePteroEntity(c, dt, isLocal) {
      const pt = ensurePteroState(c, false);
      const tr = pt.traits;
      const spdMult = clamp(Number(params.speed) || 1.0, 0.25, 3.0);
      if (pt.barrelRollTimer > 0) pt.barrelRollTimer = Math.max(0, pt.barrelRollTimer - dt);
      if (pt.boostTimer > 0) pt.boostTimer = Math.max(0, pt.boostTimer - dt);

      if (isLocal) {
        // Pilotage 1 doigt selon pteroFlightMode + clavier ZQSD/WASD/Flèches
        const tierMul = params.pteroSpeedTier === "slow" ? 0.62 : (params.pteroSpeedTier === "fast" ? 1.48 : 1.0);
        const pitchSign = params.pteroInvertPitch ? 1.0 : -1.0;
        let yawRate = 0.0;
        let pitchInput = 0.0;
        let throttle = params.pteroFlightMode === "glide_steer" ? 0.78 : (params.pteroFlightMode === "auto_roam" ? 0.68 : 0.44);

        if (params.pteroFlightMode === "auto_roam" && !pteroDrag.active) {
          const tNow = nowPerf();
          const toGoal = vSub(pt.goalPos || [0, 0.65, 0], pt.pos);
          if (Math.hypot(toGoal[0], toGoal[1], toGoal[2]) < 0.26 || tNow >= (pt.nextGoalAt || 0)) {
            pt.goalPos = pickRandomRoomFlightPoint(0.28);
            pt.nextGoalAt = tNow + 3000 + Math.random() * 3200;
          }
          const dirG = vNorm(vSub(pt.goalPos, pt.pos));
          const angs = anglesFromForward(dirG);
          const dyaw = ((angs.yawDeg - pt.targetYawDeg + 540) % 360) - 180;
          pt.targetYawDeg += clamp(dyaw, -110 * dt, 110 * dt);
          pitchInput = clamp(angs.pitchDeg, -26, 26);
        } else if (pteroDrag.active) {
          const nx = clamp(pteroDrag.dx / 74.0, -1.0, 1.0);
          const ny = clamp(pteroDrag.dy / 74.0, -1.0, 1.0);
          yawRate -= nx * 135.0;
          pitchInput += pitchSign * ny * 44.0;
          throttle = clamp(0.45 + Math.hypot(nx, ny) * 0.70, 0.45, 1.18);
        }
        if (pteroKeys.left) yawRate += 110.0;
        if (pteroKeys.right) yawRate -= 110.0;
        if (pteroKeys.up) pitchInput += 36.0;
        if (pteroKeys.down) pitchInput -= 36.0;
        if (pteroKeys.fwd) throttle = 1.15;
        if (pteroKeys.back) throttle = 0.20;
        if (pt.boostTimer > 0) throttle = Math.max(throttle, 1.32);

        pt.targetYawDeg += yawRate * dt;
        const desiredPitch = (pteroDrag.active || pteroKeys.up || pteroKeys.down || params.pteroFlightMode === "auto_roam")
          ? clamp(pitchInput, -40.0, 40.0)
          : pt.targetPitchDeg * Math.exp(-dt * 2.2);
        pt.targetPitchDeg = desiredPitch;

        const yawPrev = pt.yawDeg;
        const yawSmooth = 1.0 - Math.exp(-dt * 7.5);
        pt.yawDeg += (pt.targetYawDeg - pt.yawDeg) * yawSmooth;
        pt.pitchDeg += (pt.targetPitchDeg - pt.pitchDeg) * (1.0 - Math.exp(-dt * 6.5));
        const yawDelta = (pt.yawDeg - yawPrev) / Math.max(0.008, dt);
        const targetRoll = clamp(-yawDelta * 0.34, -36.0, 36.0);
        pt.rollDeg += (targetRoll - pt.rollDeg) * (1.0 - Math.exp(-dt * 6.0));

        const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg);
        const flySpeed = 0.42 * throttle * tierMul * spdMult;
        const marginRoom = params.pteroWallCushion ? 0.24 : 0.14;
        let nextPos = [
          pt.pos[0] + fwd[0] * flySpeed * dt,
          pt.pos[1] + fwd[1] * flySpeed * dt + Math.sin(simTime * 2.6) * 0.012 * dt,
          pt.pos[2] + fwd[2] * flySpeed * dt
        ];
        const clamped = clampPointInsideRoom(nextPos, marginRoom);
        const pushed = Math.hypot(clamped[0] - nextPos[0], clamped[1] - nextPos[1], clamped[2] - nextPos[2]);
        if (pushed > 0.004 && params.pteroWallCushion && !pteroDrag.active) {
          const toCenter = vSub([0, 0.64, 0], clamped);
          const angs = anglesFromForward(toCenter);
          const diff = ((angs.yawDeg - pt.targetYawDeg + 540) % 360) - 180;
          pt.targetYawDeg += diff * Math.min(1.0, dt * 2.8);
        }
        pt.pos = clamped;
      } else if (c.isBot || c.isLocalEuBot) {
        // Vol autonome fluide dans la salle pour les bots
        const tNow = nowPerf();
        const toGoal = vSub(pt.goalPos || [0, 0.65, 0], pt.pos);
        const distG = Math.hypot(toGoal[0], toGoal[1], toGoal[2]);
        if (distG < 0.24 || tNow >= (pt.nextGoalAt || 0)) {
          pt.goalPos = pickRandomRoomFlightPoint(0.24);
          pt.nextGoalAt = tNow + 2800 + Math.random() * 3400;
        }
        const dirG = vNorm(vSub(pt.goalPos, pt.pos));
        const angs = anglesFromForward(dirG);
        let dyaw = ((angs.yawDeg - pt.yawDeg + 540) % 360) - 180;
        const stepYaw = clamp(dyaw, -120 * dt, 120 * dt);
        pt.yawDeg += stepYaw;
        pt.pitchDeg += (clamp(angs.pitchDeg, -32, 32) - pt.pitchDeg) * (1.0 - Math.exp(-dt * 4.0));
        pt.rollDeg += (clamp(-stepYaw / Math.max(0.008, dt) * 0.28, -30, 30) - pt.rollDeg) * (1.0 - Math.exp(-dt * 5.0));
        const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg);
        const flySpeed = (c.isLocalEuBot ? 0.36 : 0.32) * spdMult;
        pt.pos = clampPointInsideRoom([
          pt.pos[0] + fwd[0] * flySpeed * dt,
          pt.pos[1] + fwd[1] * flySpeed * dt + Math.sin(simTime * 3.1 + (c.seed & 15)) * 0.015 * dt,
          pt.pos[2] + fwd[2] * flySpeed * dt
        ], 0.16);
      } else if (pt.remotePos) {
        // Interpolation fluide pour les joueurs distants Firebase en vol
        const lerpA = 1.0 - Math.exp(-dt * 6.5);
        pt.pos[0] += (pt.remotePos[0] - pt.pos[0]) * lerpA;
        pt.pos[1] += (pt.remotePos[1] - pt.pos[1]) * lerpA;
        pt.pos[2] += (pt.remotePos[2] - pt.pos[2]) * lerpA;
        if (Number.isFinite(pt.remoteYawDeg)) {
          const dyaw = ((pt.remoteYawDeg - pt.yawDeg + 540) % 360) - 180;
          pt.yawDeg += dyaw * lerpA;
          pt.rollDeg += (clamp(-dyaw * 0.6, -28, 28) - pt.rollDeg) * lerpA;
        }
      }

      pt.wingPhase += dt * 9.2 * tr.wingSpeed * (pt.boostTimer > 0 ? 1.45 : 1.0);
      pt.buzzPhase += dt * 46.0;
    }

    function forEachLizardOtherSample(selfC, allEntities, paramsRef, cb) {
      if (!Array.isArray(allEntities) || allEntities.length < 2) return;
      for (let oi = 0; oi < allEntities.length; oi++) {
        const oc = allEntities[oi];
        if (!oc || oc === selfC || isPteroForm(oc)) continue;
        if (isTacheForm(oc) && oc.tache) {
          const otc = oc.tache;
          const tSc = clamp(Number(paramsRef.tacheScale) || 1.0, 0.35, 2.5);
          const tRad = (otc.traits ? otc.traits.baseRadius * otc.traits.sizeMult : 0.09) * paramsRef.size * tSc * 1.15;
          cb(oc, otc.smoothCenter || (oc.lizard ? oc.lizard.pos : [0, 0.6, 0]), tRad, oi);
          continue;
        }
        if (isPaperForm(oc) && oc.paper) {
          const opp = oc.paper;
          const pSc = clamp(Number(paramsRef.paperScale) || 1.0, 0.35, 2.5);
          const pRad = 0.145 * paramsRef.size * pSc * 1.15;
          cb(oc, opp.smoothCenter || (oc.lizard ? oc.lizard.pos : [0, 0.6, 0]), pRad, oi);
          continue;
        }
        if (isTadpoleForm(oc) && oc.tadpole) {
          const otp = oc.tadpole;
          const tpSc = clamp(Number(paramsRef.tadpoleScale) || 1.0, 0.35, 2.5);
          const tpRad = (otp.traits ? otp.traits.baseRadius * otp.traits.sizeMult : 0.075) * paramsRef.size * tpSc * 1.35;
          cb(oc, otp.smoothCenter || (oc.lizard ? oc.lizard.pos : [0, 0.6, 0]), tpRad, oi);
          continue;
        }
        if (isOctopusForm(oc) && oc.octopus) {
          const ooc = oc.octopus;
          const oSc = clamp(Number(paramsRef.octopusScale) || 1.0, 0.35, 2.5);
          const oRad = (ooc.traits ? ooc.traits.baseScale : 1.0) * 0.14 * paramsRef.size * oSc;
          cb(oc, ooc.headPos || (oc.lizard ? oc.lizard.pos : [0, 0.6, 0]), oRad, oi);
          continue;
        }
        if (!oc.lizard) continue;
        const olz = oc.lizard;
        const oScale = Math.max(0.025, LIZARD_BASE_SCALE * olz.traits.sizeMult * paramsRef.size);
        const ok = (olz.spine && olz.spine[1]) ? olz.spine[1].scaleK : 1.0;
        const oRad = 0.095 * oScale * ok;
        if (olz.spine && olz.spine.length >= 11) {
          cb(oc, olz.spine[1].pos, oRad, oi);
          cb(oc, olz.spine[5].pos, oRad * 0.95, oi);
          cb(oc, olz.spine[10].pos, oRad * 0.72, oi);
        } else {
          cb(oc, olz.pos, oRad, oi);
        }
      }
    }

    function evalLizardOtherClearance(candPos, selfRadius, selfC, allEntities) {
      let minClear = Infinity;
      forEachLizardOtherSample(selfC, allEntities, params, (_oc, sPos, sR) => {
        const d = Math.hypot(candPos[0] - sPos[0], candPos[1] - sPos[1], candPos[2] - sPos[2]);
        const clr = d - (selfRadius + sR);
        if (clr < minClear) minClear = clr;
      });
      return minClear;
    }

    function updatePhysicsLizard(c, dt, allEntities) {
      const scfg = getSkyConfig();
      const isSky = isLizardSky();
      const isTacheEntity = isTacheForm(c);
      const isPaperEntity = isPaperForm(c);
      const isTadpoleEntity = isTadpoleForm(c);
      const isOctopusEntity = isOctopusForm(c);
      const octoRelief = octopusUsesReliefWalk(c);
      const entityRelief = isReliefWalkActive(c);
      const lz = ensureLizardState(c, false);
      if (!isOctopusEntity && lz.edgeTurnRem) lz.edgeTurnRem = 0.0;
      if (lz.lastSyncedX !== undefined && wrapDist(lz.lastSyncedX, lz.lastSyncedY, c.x, c.y) > 45.0) {
        rebuildLizardTrail(c, lz, scfg);
      } else if (!isSky && !isTacheEntity && !isOctopusEntity && !isPaperEntity && !isTadpoleEntity && lz.trail && lz.trail.length > 0) {
        const lastTr = lz.trail[lz.trail.length - 1];
        if (lastTr && lastTr.pos && Math.hypot(lz.pos[0] - lastTr.pos[0], lz.pos[1] - lastTr.pos[1], lz.pos[2] - lastTr.pos[2]) > 0.12) {
          rebuildLizardTrail(c, lz, scfg, true);
        }
      }
      const tr = lz.traits;
      const isSwinging = Boolean(c.swing);

      // Synchroniser une nouvelle cible XY (clic, wander bot ou réseau) vers la surface active
      if (lz.lastTargetX !== c.targetX || lz.lastTargetY !== c.targetY) {
        const gp = xyToSurfacePoint(c.targetX, c.targetY, scfg, isSky, octoRelief);
        lz.clickGoalPos = gp.pos.slice();
        lz.clickGoalU = gp.u.slice();
        lz.clickGoalNormal = gp.normal ? gp.normal.slice() : [0, 1, 0];
        lz.clickGoalWallIdx = Number.isFinite(gp.wallIdx) ? (gp.wallIdx | 0) : 0;
        lz.lastTargetX = c.targetX;
        lz.lastTargetY = c.targetY;
        lz.hasGoal = true;
        lz.goalBestDist = Infinity;
        lz.goalStallTime = 0.0;
        lz.goalElapsed = 0.0;
      }

      if ((lz.evadeCooldown || 0) > 0.0) {
        lz.evadeCooldown = Math.max(0.0, lz.evadeCooldown - dt);
      }

      const kHead = getLizardScaleKAt(lz.pos, lz.u, scfg, isSky);
      const effSize = LIZARD_BASE_SCALE * tr.sizeMult * getEffectiveSize(c);
      const effScale = effSize * kHead;
      const bodyRadM = isSky ? Math.max(0.008, (scfg.walkRadius * Math.PI * 2.0) / WORLD_W) : 0.0022;
      const maxSpdM = Math.max(0.10, 0.58 * params.speed * tr.speedMult * kHead * (c.isPlayer ? 1.08 : 0.92) * (isTacheEntity ? 0.72 : ((isPaperEntity || isTadpoleEntity) ? 0.78 : (isOctopusEntity ? 0.80 : 1.0))));
      const turnRadiusParam = clamp(Number.isFinite(Number(params.turnRadius)) ? Number(params.turnRadius) : 1.0, 0.2, 2.0);
      const minTurnRadius = turnRadiusParam * 0.22 * effScale;
      const isGazeFollowEntity = Boolean(
        c === localPlayer &&
        !isSky &&
        (isTacheCenterCamMode() || isTadpoleCenterCamMode())
      );
      const arriveDist = isGazeFollowEntity
        ? 0.032
        : Math.max(0.065 * effScale, minTurnRadius * 0.48);

      let wantsMove = false;
      let desiredDir = lz.forward.slice();
      let goalDist = 0.0;
      let stickDriven = false;
      let stickSpeedMul = 1.0;

      if (
        c.isPlayer &&
        !isSwinging &&
        !isPaperEntity &&
        !isTadpoleEntity &&
        (
          (!isTacheEntity && !isOctopusEntity && (isLizardFollowStickMode() || isLizardCenterStickMode())) ||
          (isOctopusEntity && isOctopusStickTpsMode()) ||
          (isTacheEntity && isTacheStickTopdownMode())
        ) &&
        lizardStick.active &&
        lizardStick.mag > 0.05
      ) {
        lz.hasGoal = false;
        const camPoseStick = activeCamera && typeof activeCamera.getEffectivePose === "function"
          ? activeCamera.getEffectivePose()
          : null;
        let fwdBasis;
        let rightBasisOverride = null;
        if (isTacheEntity && isTacheStickTopdownMode()) {
          // En vue dessus orthogonale, camDir pointe selon -lz.normal : projeter tacheCamUp (ou cam.up) donne le haut écran
          const upRef = (tacheCamUp && Math.hypot(tacheCamUp[0], tacheCamUp[1], tacheCamUp[2]) > 1e-4)
            ? tacheCamUp
            : ((camPoseStick && Array.isArray(camPoseStick.up) && camPoseStick.up.length >= 3) ? camPoseStick.up : [0, 1, 0]);
          const upProj = projectToPlane(upRef, lz.normal);
          const upLen = Math.hypot(upProj[0], upProj[1], upProj[2]);
          fwdBasis = upLen > 1e-4 ? [upProj[0] / upLen, upProj[1] / upLen, upProj[2] / upLen] : lz.forward.slice();
        } else if (!isTacheEntity && !isOctopusEntity && isLizardCenterStickMode()) {
          // En Caméra centrale + stick : utiliser directement l'axe droite écran projeté sur le mur/sol/plafond
          // puis fwdBasis = lz.normal × rightBasis pour une correspondance haut/bas/gauche/droite exacte sur les 7 murs
          const camDirC = (camPoseStick && Array.isArray(camPoseStick.direction) && camPoseStick.direction.length >= 3)
            ? vNorm(camPoseStick.direction)
            : lz.forward;
          const camUpC = (camPoseStick && Array.isArray(camPoseStick.up) && camPoseStick.up.length >= 3)
            ? vNorm(camPoseStick.up)
            : [0, 1, 0];
          let camRightC = vCross(camDirC, camUpC);
          const crLen = Math.hypot(camRightC[0], camRightC[1], camRightC[2]);
          camRightC = crLen > 1e-4 ? [camRightC[0] / crLen, camRightC[1] / crLen, camRightC[2] / crLen] : [1, 0, 0];
          const rProj = projectToPlane(camRightC, lz.normal);
          const rLen = Math.hypot(rProj[0], rProj[1], rProj[2]);
          if (rLen > 1e-4) {
            rightBasisOverride = [rProj[0] / rLen, rProj[1] / rLen, rProj[2] / rLen];
            fwdBasis = vNorm(vCross(lz.normal, rightBasisOverride));
          } else {
            const upProjC = projectToPlane(camUpC, lz.normal);
            const upLenC = Math.hypot(upProjC[0], upProjC[1], upProjC[2]);
            fwdBasis = upLenC > 1e-4 ? [upProjC[0] / upLenC, upProjC[1] / upLenC, upProjC[2] / upLenC] : lz.forward.slice();
          }
        } else {
          const camDirStick = ((isOctopusEntity || (!isTacheEntity && isLizardFollowStickMode())) && Array.isArray(ocTpsCamFwd))
            ? (Math.abs(tpsOrbitYaw) > 1e-4
              ? projectToPlane(rotateAroundAxis(ocTpsCamFwd, lz.normal, tpsOrbitYaw), lz.normal)
              : ocTpsCamFwd)
            : ((camPoseStick && Array.isArray(camPoseStick.direction) && camPoseStick.direction.length >= 3)
              ? camPoseStick.direction
              : lz.forward);
          const fwdProj = projectToPlane(camDirStick, lz.normal);
          const fwdLen = Math.hypot(fwdProj[0], fwdProj[1], fwdProj[2]);
          fwdBasis = fwdLen > 1e-4
            ? [fwdProj[0] / fwdLen, fwdProj[1] / fwdLen, fwdProj[2] / fwdLen]
            : lz.forward.slice();
        }
        const rightBasis = rightBasisOverride || vNorm(vCross(fwdBasis, lz.normal));
        const sx = lizardStick.nx;
        const sy = lizardStick.ny;
        const rawDir = [
          fwdBasis[0] * sy + rightBasis[0] * sx,
          fwdBasis[1] * sy + rightBasis[1] * sx,
          fwdBasis[2] * sy + rightBasis[2] * sx
        ];
        const rawLen = Math.hypot(rawDir[0], rawDir[1], rawDir[2]);
        if (rawLen > 1e-5) {
          desiredDir = [rawDir[0] / rawLen, rawDir[1] / rawLen, rawDir[2] / rawLen];
          wantsMove = true;
          stickDriven = true;
          stickSpeedMul = 0.28 + 0.72 * clamp(lizardStick.mag, 0.0, 1.0);
          goalDist = 1.5;
        }
      } else if (!isSwinging && lz.hasGoal) {
        if (isSky) {
          goalDist = Math.acos(clamp(vDot(lz.u, lz.clickGoalU), -1.0, 1.0)) * scfg.walkRadius;
          const goalPos3 = uToSkyPos(lz.clickGoalU, scfg);
          const toGoal = vSub(goalPos3, lz.pos);
          const p = projectToPlane(toGoal, lz.normal);
          const pl = Math.hypot(p[0], p[1], p[2]);
          if (pl > 1e-5) desiredDir = [p[0] / pl, p[1] / pl, p[2] / pl];
        } else {
          const allowRoof = cfgAllowRoof();
          if (!allowRoof && lz.clickGoalWallIdx >= 0 && planes[lz.clickGoalWallIdx] && planes[lz.clickGoalWallIdx].isRoof) {
            // Reprojeter une cible posée sur un toit désactivé vers la paroi marchable la plus proche
            let bestW = -1;
            let bestD = Infinity;
            for (let j = 0; j < planes.length; j++) {
              if (planes[j].isRoof) continue;
              const sd = Math.abs(vDot(planes[j].normal, lz.clickGoalPos) - planes[j].d);
              if (sd < bestD) { bestD = sd; bestW = j; }
            }
            if (bestW >= 0) {
              const plW = planes[bestW];
              const sd = vDot(plW.normal, lz.clickGoalPos) - plW.d;
              lz.clickGoalPos = clampInsidePlanes(vAddScaled(lz.clickGoalPos, plW.normal, -sd), planes);
              lz.clickGoalNormal = plW.normal.slice();
              lz.clickGoalWallIdx = bestW;
            }
          }
          const toGoal = vSub(lz.clickGoalPos, lz.pos);
          goalDist = Math.hypot(toGoal[0], toGoal[1], toGoal[2]);
          const p = projectToPlane(toGoal, lz.normal);
          const pl = Math.hypot(p[0], p[1], p[2]);
          const normalOff = vDot(toGoal, lz.normal);
          const gNorm = Array.isArray(lz.clickGoalNormal) ? lz.clickGoalNormal : null;
          const isOppositeWall = Boolean(gNorm && vDot(lz.normal, gNorm) < -0.45);
          const sameSideRelief = entityRelief && Boolean(gNorm && vDot(lz.normal, gNorm) > 0.25);
          const isSteepOffWall = !sameSideRelief && normalOff > Math.max(0.16, arriveDist * 2.0) && pl < normalOff * 0.72;
          if ((isOppositeWall || isSteepOffWall) && !sameSideRelief && Array.isArray(planes) && planes.length > 1) {
            // Éviter la boucle d'aller-retour sous un mur opposé / plafond : viser la paroi de pont la plus courte
            let bestBridge = -1;
            let bestCost = Infinity;
            for (let j = 0; j < planes.length; j++) {
              if (!entityRelief && j === lz.wallIdx) continue;
              const plJ = planes[j];
              if (!allowRoof && plJ.isRoof) continue;
              if (Math.abs(vDot(plJ.normal, lz.normal)) > 0.75) continue;
              const dPos = Math.max(0.0, vDot(plJ.normal, lz.pos) - plJ.d);
              const dGoal = Math.max(0.0, vDot(plJ.normal, lz.clickGoalPos) - plJ.d);
              const dirToJ = projectToPlane([-plJ.normal[0], -plJ.normal[1], -plJ.normal[2]], lz.normal);
              const dirLen = Math.hypot(dirToJ[0], dirToJ[1], dirToJ[2]);
              if (dirLen < 1e-4) continue;
              const alignBonus = vDot(lz.forward, [dirToJ[0] / dirLen, dirToJ[1] / dirLen, dirToJ[2] / dirLen]) * 0.18;
              const cost = dPos + dGoal - alignBonus;
              if (cost < bestCost) {
                bestCost = cost;
                bestBridge = j;
              }
            }
            if (bestBridge >= 0) {
              const bn = planes[bestBridge].normal;
              const bridgeDir = projectToPlane([-bn[0], -bn[1], -bn[2]], lz.normal);
              const bl = Math.hypot(bridgeDir[0], bridgeDir[1], bridgeDir[2]);
              if (bl > 1e-5) desiredDir = [bridgeDir[0] / bl, bridgeDir[1] / bl, bridgeDir[2] / bl];
            } else if (pl > 1e-5) {
              desiredDir = [p[0] / pl, p[1] / pl, p[2] / pl];
            }
          } else if (pl > 1e-5) {
            desiredDir = [p[0] / pl, p[1] / pl, p[2] / pl];
          }
        }
        if (goalDist > arriveDist) {
          wantsMove = true;
          lz.goalElapsed = (lz.goalElapsed || 0.0) + dt;
          if (goalDist < (lz.goalBestDist ?? Infinity) - 0.015 * effScale) {
            lz.goalBestDist = goalDist;
            lz.goalStallTime = 0.0;
          } else {
            lz.goalStallTime = (lz.goalStallTime || 0.0) + dt;
          }
          if (!isGazeFollowEntity && (lz.goalStallTime > 2.2 || lz.goalElapsed > 14.0)) {
            lz.hasGoal = false;
            wantsMove = false;
          }
        } else {
          lz.hasGoal = false;
        }
      }

      // Évitement entre bébêtes (répulsion douce + dépassement latéral, comme h2_bebete.js)
      // En suivi du centre de la vue (Amibe / Têtard), laisser la créature rejoindre le centre sans se faire repousser par un bot
      const avoidOthersActive = Boolean(!isGazeFollowEntity && params.avoidOthers && Array.isArray(allEntities) && allEntities.length > 1 && allEntities.length <= FIREMOJI_AVOID_OTHERS_MAX_ENTITIES);
      const selfAvoidRadius = 0.115 * effScale;
      let otherRepelDir = null;
      let otherMaxProx = 0.0;
      if (avoidOthersActive) {
        let rx = 0.0;
        let ry = 0.0;
        let rz = 0.0;
        forEachLizardOtherSample(c, allEntities, params, (_oc, samplePos, sampleR, oi) => {
          const reqDist = selfAvoidRadius + sampleR;
          const detectDist = reqDist * 2.35;
          const away = [lz.pos[0] - samplePos[0], lz.pos[1] - samplePos[1], lz.pos[2] - samplePos[2]];
          const dist = Math.hypot(away[0], away[1], away[2]);
          if (dist >= detectDist) return;

          const awayTang = projectToPlane(away, lz.normal);
          const awayLen = Math.hypot(awayTang[0], awayTang[1], awayTang[2]);
          let awayDir;
          if (awayLen > 1e-4) {
            awayDir = [awayTang[0] / awayLen, awayTang[1] / awayLen, awayTang[2] / awayLen];
          } else {
            const ang = ((oi % 2 === 0) ? 1.0 : -1.0) * 1.5708;
            awayDir = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, ang), lz.normal));
          }
          const prox = clamp((detectDist - dist) / Math.max(1e-4, detectDist - reqDist * 0.72), 0.0, 2.0);
          if (prox > otherMaxProx) otherMaxProx = prox;
          const weight = prox * prox;
          const headOn = -vDot(lz.forward, awayDir);
          const sideVec = vNorm(vCross(lz.normal, awayDir));
          const sideBias = headOn > 0.2 ? 0.62 * headOn : 0.16;
          rx += (awayDir[0] + sideVec[0] * sideBias) * weight;
          ry += (awayDir[1] + sideVec[1] * sideBias) * weight;
          rz += (awayDir[2] + sideVec[2] * sideBias) * weight;
        });
        const rLen = Math.hypot(rx, ry, rz);
        if (rLen > 1e-4) {
          otherRepelDir = [rx / rLen, ry / rLen, rz / rLen];
          const blend = otherMaxProx >= 0.85 ? 0.94 : clamp(otherMaxProx * 0.86, 0.0, 0.90);
          const mixed = [
            desiredDir[0] * (1.0 - blend) + otherRepelDir[0] * blend,
            desiredDir[1] * (1.0 - blend) + otherRepelDir[1] * blend,
            desiredDir[2] * (1.0 - blend) + otherRepelDir[2] * blend
          ];
          const mLen = Math.hypot(mixed[0], mixed[1], mixed[2]);
          desiredDir = mLen > 1e-4 ? [mixed[0] / mLen, mixed[1] / mLen, mixed[2] / mLen] : otherRepelDir;
          if (!wantsMove && !c.isPlayer && otherMaxProx > 0.72 && (lz.evadeCooldown || 0.0) <= 0.0) {
            const evadeStep = stepLizardSurfaceMove(lz, otherRepelDir, Math.max(0.18 * effScale, 0.16), scfg, isSky, false, isOctopusEntity);
            lz.clickGoalPos = evadeStep.pos.slice();
            lz.clickGoalU = evadeStep.u.slice();
            lz.clickGoalNormal = evadeStep.normal ? evadeStep.normal.slice() : lz.normal.slice();
            lz.clickGoalWallIdx = Number.isFinite(evadeStep.wallIdx) ? (evadeStep.wallIdx | 0) : lz.wallIdx;
            lz.hasGoal = true;
            lz.goalBestDist = Infinity;
            lz.goalStallTime = 0.0;
            lz.goalElapsed = 0.0;
            lz.evadeCooldown = 1.8;
            wantsMove = true;
          }
        }
      }

      // Évitement Pass Collider (3 palpeurs : centre, avant-gauche, avant-droite)
      const avoidActive = Boolean(params.avoidColliders && collider && collider.hasAnyCollider());
      const inColNow = avoidActive && collider.samplePoint(isSky, lz.pos, lz.wallIdx, lz.u, scfg.yawDeg);
      let colliderTriggered = false;
      if (avoidActive && !inColNow) {
        const probeDist = Math.max(0.08, 0.18 * effScale);
        const dirCenter = lz.forward;
        const dirLeft = vNorm(rotateAroundAxis(lz.forward, lz.normal, 0.66));
        const dirRight = vNorm(rotateAroundAxis(lz.forward, lz.normal, -0.66));
        const pC = stepLizardSurfaceMove(lz, dirCenter, probeDist, scfg, isSky, false, isOctopusEntity);
        if (collider.samplePoint(isSky, pC.pos, pC.wallIdx, pC.u, scfg.yawDeg)) {
          colliderTriggered = true;
          const pL = stepLizardSurfaceMove(lz, dirLeft, probeDist, scfg, isSky, false, isOctopusEntity);
          const pR = stepLizardSurfaceMove(lz, dirRight, probeDist, scfg, isSky, false, isOctopusEntity);
          const hitL = collider.samplePoint(isSky, pL.pos, pL.wallIdx, pL.u, scfg.yawDeg);
          const hitR = collider.samplePoint(isSky, pR.pos, pR.wallIdx, pR.u, scfg.yawDeg);
          const signIdx = (c.seed & 1) === 0 ? 1.0 : -1.0;
          let avoidAng = 0.0;
          if (!hitL && hitR) avoidAng = 1.31;
          else if (hitL && !hitR) avoidAng = -1.31;
          else if (!hitL && !hitR) avoidAng = 1.31 * signIdx;
          else avoidAng = 2.35 * signIdx;
          desiredDir = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, avoidAng), lz.normal));
        }
      }

      // Si la cible est occupée par une autre bébête ou un collider et qu'on ne progresse plus, s'arrêter proprement
      if (wantsMove && !isGazeFollowEntity && goalDist < Math.max(0.32 * effScale, selfAvoidRadius * 3.2) && (otherMaxProx > 0.65 || colliderTriggered) && (lz.goalStallTime || 0.0) > 0.75) {
        lz.hasGoal = false;
        wantsMove = false;
      }

      // Transition douce d'accélération / freinage (zéro crispation)
      const targetBlend = (wantsMove && !isSwinging) ? 1.0 : 0.0;
      lz.moveBlend += (targetBlend - lz.moveBlend) * (1.0 - Math.exp(-dt * (targetBlend > 0.5 ? 8.0 : 7.0)));
      if (!wantsMove && lz.moveBlend < 0.004) lz.moveBlend = 0.0;

      c.isMoving = Boolean(wantsMove && !isSwinging);
      const sinAng = vDot(vCross(lz.forward, desiredDir), lz.normal);
      const cosAng = clamp(vDot(lz.forward, desiredDir), -1.0, 1.0);
      const angDiff = Math.atan2(sinAng, cosAng);
      const nearGoal = wantsMove && !stickDriven && goalDist < Math.max(0.28 * effScale, minTurnRadius * 2.5);
      const centerStickLiz = !isTacheEntity && !isOctopusEntity && isLizardCenterStickMode() && stickDriven;
      const minAlign = (((isOctopusEntity || isTacheEntity) && stickDriven) || centerStickLiz) ? 0.12 : (stickDriven ? 0.32 : (nearGoal ? 0.22 : 0.55));
      const alignFactor = clamp(minAlign + (1.0 - minAlign) * Math.max(0.0, (cosAng + 1.0) * 0.5), minAlign, 1.0);
      const targetLin = wantsMove
        ? (stickDriven ? (maxSpdM * stickSpeedMul) : Math.min(maxSpdM, Math.max(0.10 * effScale, goalDist * 2.2))) * alignFactor
        : 0.0;
      lz.linSpeed += (targetLin - lz.linSpeed) * Math.min(1.0, dt * 11.0);
      if (!wantsMove && lz.linSpeed < 0.004) lz.linSpeed = 0.0;

      // Virage doux autour de la normale (zéro écrasement de l'échine, sans orbite autour de la cible)
      let turnRate = c.isPlayer ? 6.5 : 4.8;
      if (isTacheEntity && stickDriven) {
        turnRate = Math.max(turnRate, 11.0);
      } else if (centerStickLiz) {
        turnRate = Math.max(turnRate, 10.0);
      } else if (isOctopusEntity && stickDriven) {
        turnRate = Math.max(turnRate, 8.5);
      }
      if (otherRepelDir) turnRate = Math.max(turnRate, 5.2 + Math.min(otherMaxProx, 1.5) * 2.2);
      if (minTurnRadius > 1e-4 && !(((isOctopusEntity || isTacheEntity) && stickDriven) || centerStickLiz || isGazeFollowEntity)) {
        const urgent = colliderTriggered || otherMaxProx > 0.75;
        let effMinR = urgent ? minTurnRadius * 0.68 : minTurnRadius;
        if (nearGoal) {
          effMinR = Math.min(effMinR, Math.max(0.04 * effScale, goalDist * 0.45));
        }
        const effSpdForTurn = Math.max(0.08 * kHead, lz.linSpeed);
        turnRate = Math.min(turnRate, effSpdForTurn / Math.max(0.025, effMinR));
      }
      if (isOctopusEntity && Math.abs(lz.edgeTurnRem || 0.0) > 1e-3) {
        const maxEdgeTurn = Math.max(turnRate * 1.45, 5.4) * dt;
        const dEdge = clamp(lz.edgeTurnRem, -maxEdgeTurn, maxEdgeTurn);
        lz.forward = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, dEdge), lz.normal));
        lz.right = vNorm(vCross(lz.forward, lz.normal));
        lz.edgeTurnRem -= dEdge;
      } else if (lz.moveBlend > 0.015) {
        const maxTurn = turnRate * dt * lz.moveBlend;
        const dAng = clamp(angDiff, -maxTurn, maxTurn);
        lz.forward = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, dAng), lz.normal));
        lz.right = vNorm(vCross(lz.forward, lz.normal));
      } else if (isSwinging) {
        const swSpin = Math.sin((c.swingEnv || 0) * Math.PI * 2.0) * 2.2 * dt;
        lz.forward = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, swSpin), lz.normal));
        lz.right = vNorm(vCross(lz.forward, lz.normal));
      }

      // Avancée stricte le long de lz.forward avec glissement en cas d'obstacle
      let stepDist = lz.linSpeed * dt * lz.moveBlend;
      const currClear = avoidOthersActive ? evalLizardOtherClearance(lz.pos, selfAvoidRadius, c, allEntities) : Infinity;

      function isMoveBlocked(cand) {
        if (avoidActive && !inColNow && collider.samplePoint(isSky, cand.pos, cand.wallIdx, cand.u, scfg.yawDeg)) {
          return true;
        }
        if (avoidOthersActive) {
          const nxtClear = evalLizardOtherClearance(cand.pos, selfAvoidRadius, c, allEntities);
          if (nxtClear < 0.0 && nxtClear <= currClear + 1e-4) return true;
        }
        return false;
      }

      let res = null;
      if (stepDist > 1e-6) {
        res = stepLizardSurfaceMove(lz, lz.forward, stepDist, scfg, isSky, false, octoRelief);
        if (!isSky && entityRelief && res && res.hitEdge && (!c.isPlayer || !ptrDragSteerActive)) {
          const turnSign = (c.seed & 1) === 0 ? 1.0 : -1.0;
          if (isOctopusEntity) {
            const edgeSign = Math.abs(lz.edgeTurnRem || 0.0) > 0.15 ? Math.sign(lz.edgeTurnRem) : turnSign;
            const initTurn = edgeSign * 0.14;
            res.forward = vNorm(projectToPlane(rotateAroundAxis(res.forward, res.normal, initTurn), res.normal));
            if (Math.abs(lz.edgeTurnRem || 0.0) < 0.35) {
              lz.edgeTurnRem = edgeSign * 1.75;
            }
            lz.linSpeed *= 0.65;
            lz.hasGoal = false;
          } else {
            const reflFwd = vNorm(projectToPlane(rotateAroundAxis(res.forward, res.normal, turnSign * 2.0), res.normal));
            res.forward = reflFwd;
            lz.linSpeed *= 0.35;
            lz.hasGoal = false;
          }
        }
        if (isMoveBlocked(res)) {
          const slideSign = (c.seed & 1) === 0 ? 1.0 : -1.0;
          const candidates = [];
          if (otherRepelDir) candidates.push(otherRepelDir);
          candidates.push(
            vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, 1.047 * slideSign), lz.normal)),
            vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, -1.047 * slideSign), lz.normal)),
            vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, 1.832 * slideSign), lz.normal)),
            vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, -1.832 * slideSign), lz.normal))
          );
          let found = null;
          for (let ci = 0; ci < candidates.length; ci++) {
            const candRes = stepLizardSurfaceMove(lz, candidates[ci], stepDist, scfg, isSky, false, octoRelief);
            if (!isMoveBlocked(candRes)) { found = candRes; break; }
          }
          if (found) {
            res = found;
          } else {
            stepDist = 0.0;
            const pivSign = otherRepelDir ? (vDot(vCross(lz.forward, otherRepelDir), lz.normal) >= 0.0 ? 1.0 : -1.0) : slideSign;
            lz.forward = vNorm(projectToPlane(rotateAroundAxis(lz.forward, lz.normal, pivSign * turnRate * 3.0 * dt), lz.normal));
            lz.right = vNorm(vCross(lz.forward, lz.normal));
            res = null;
          }
        }
      }

      if (res) {
        lz.pos = res.pos;
        lz.normal = res.normal;
        lz.forward = res.forward;
        lz.right = vNorm(vCross(lz.forward, lz.normal));
        if (isSky) lz.u = res.u;
        else lz.wallIdx = res.wallIdx;
      } else if (!isSky && !entityRelief && Array.isArray(planes) && planes.length > 0) {
        const curPl = planes[clamp(lz.wallIdx | 0, 0, planes.length - 1)];
        const offWall = curPl ? Math.abs(vDot(curPl.normal, lz.pos) - curPl.d) : Infinity;
        if (offWall > 0.015) {
          const wI = findNearestWallIdx(lz.pos);
          const pl = planes[wI];
          if (pl) {
            const sd = vDot(pl.normal, lz.pos) - pl.d;
            lz.pos = clampInsidePlanes(vAddScaled(lz.pos, pl.normal, -sd), planes);
            lz.normal = pl.normal.slice();
            lz.wallIdx = wI;
            let fProj = projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal);
            if (Math.hypot(fProj[0], fProj[1], fProj[2]) < 1e-4) fProj = buildAnyTangent(lz.normal);
            lz.forward = vNorm(fProj);
            lz.right = vNorm(vCross(lz.forward, lz.normal));
          }
        }
      }
      if (!isSky && entityRelief && Array.isArray(planes) && planes.length > 0) {
        const refCam = getReliefCameraRefPos();
        if (!isHitCameraSide(lz.pos, lz.normal, refCam)) {
          let needsHardRecover = true;
          if (isOctopusEntity) {
            let outsideRoom = false;
            for (let wi = 0; wi < planes.length; wi++) {
              if (vDot(planes[wi].normal, lz.pos) - planes[wi].d < -0.05) { outsideRoom = true; break; }
            }
            const toCam = vSub(refCam, lz.pos);
            const tl = Math.hypot(toCam[0], toCam[1], toCam[2]);
            const camDot = tl > 1e-4 ? (lz.normal[0] * toCam[0] + lz.normal[1] * toCam[1] + lz.normal[2] * toCam[2]) / tl : 1.0;
            // Face rasante de banc ou de poutre à l'intérieur de la salle : ne pas téléporter sur un mur !
            if (!outsideRoom && camDot >= -0.45) {
              needsHardRecover = false;
            } else {
              const resnap = snapPointToRelief(lz.pos, [0, 1, 0], lz.forward, 0.25, 0.10, true);
              if (resnap && resnap.hit) {
                lz.pos = resnap.point.slice();
                lz.normal = vNorm(resnap.normal);
                lz.wallIdx = findNearestWallIdx(lz.pos);
                let fProj = projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal);
                if (Math.hypot(fProj[0], fProj[1], fProj[2]) < 1e-4) fProj = buildAnyTangent(lz.normal);
                lz.forward = vNorm(fProj);
                lz.right = vNorm(vCross(lz.forward, lz.normal));
                needsHardRecover = false;
              }
            }
          }
          if (needsHardRecover) {
            lz.pos = clampInsidePlanes(lz.pos, planes);
            let bestW = findNearestWallIdx(lz.pos);
            let bestD = Infinity;
            for (let wi = 0; wi < planes.length; wi++) {
              const pl = planes[wi];
              const toCam = vSub(refCam, lz.pos);
              if (vDot(pl.normal, toCam) < 0.0) continue;
              const dAbs = Math.abs(vDot(pl.normal, lz.pos) - pl.d);
              if (dAbs < bestD) { bestD = dAbs; bestW = wi; }
            }
            const safePl = planes[bestW];
            if (safePl && vDot(lz.normal, safePl.normal) < 0.0) {
              const sd = vDot(safePl.normal, lz.pos) - safePl.d;
              lz.pos = clampInsidePlanes(vAddScaled(lz.pos, safePl.normal, -sd), planes);
              lz.normal = safePl.normal.slice();
              lz.wallIdx = bestW;
              let fProj = projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal);
              if (Math.hypot(fProj[0], fProj[1], fProj[2]) < 1e-4) fProj = buildAnyTangent(lz.normal);
              lz.forward = vNorm(fProj);
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          }
        }
      }

      lz.distAccum += stepDist;
      const spdNorm = clamp(lz.linSpeed / Math.max(0.05, maxSpdM), 0.0, 1.4);
      const swingBoost = isSwinging ? (0.45 + 1.15 * (c.swingEnv || 0) * Math.min(1.6, c.swingLegAmp || 1)) : 0.0;
      const phaseRate = ((0.45 + 3.65 * lz.moveBlend) + spdNorm * 6.5 + swingBoost * 10.5) * (0.65 + tr.undulation * 0.35);
      lz.phase += dt * phaseRate;
      const effUndul = tr.undulation * Math.max(0.06 + 0.94 * lz.moveBlend, swingBoost * 1.45);

      if (!isTacheEntity && !isOctopusEntity && !isPaperEntity && !isTadpoleEntity) {
        const lastTrail = lz.trail[lz.trail.length - 1];
        const minSpacing = Math.max(0.005, 0.010 * effScale);
        if (!lastTrail || (lz.distAccum - lastTrail.s) >= minSpacing) {
          lz.trail.push({
            pos: lz.pos.slice(),
            normal: lz.normal.slice(),
            right: lz.right.slice(),
            u: lz.u.slice(),
            wallIdx: isSky ? 0 : lz.wallIdx,
            s: lz.distAccum
          });
          if (lz.trail.length > 240) lz.trail.shift();
        }

        lz.spine[0].scaleK = kHead;
        updateLizardSpineFromTrail(lz, effSize, lz.phase, effUndul, scfg, isSky);
      } else if (lz.spine && lz.spine[1]) {
        lz.spine[1].pos = lz.pos.slice();
        lz.spine[1].normal = lz.normal.slice();
        lz.spine[1].right = lz.right.slice();
        lz.spine[1].wallIdx = lz.wallIdx;
        lz.spine[1].scaleK = kHead;
      }

      // Synchroniser c.x / c.y pour réseau, focus caméra & clics
      const syncedXY = surfacePointToXY(lz.pos, lz.u, scfg, isSky);
      c.x = syncedXY.x;
      c.y = syncedXY.y;
      lz.lastSyncedX = syncedXY.x;
      lz.lastSyncedY = syncedXY.y;
      c.speed = lz.linSpeed / Math.max(1e-4, bodyRadM);
      const fLocal = isSky ? lz.forward : worldDirToSkyLocal(lz.forward, scfg.yawDeg);
      const frOut = xyToSphereFrame(c.x, c.y, scfg);
      c.angle = Math.atan2(vDot(fLocal, frOut.south), vDot(fLocal, frOut.east));

      // 4 pattes ancrées sur la surface (trot diagonal par paires, IK 2 os Al-Kashi)
      if (isTacheEntity || isOctopusEntity || isTadpoleEntity) return;
      const stepDur = isSwinging ? 0.08 : clamp(0.14 / Math.max(0.35, params.speed * (0.55 + spdNorm * 0.85)), 0.06, 0.28);
      let pair0Busy = false;
      let pair1Busy = false;
      for (let i = 0; i < lz.legs.length; i++) {
        if (lz.legs[i].stepping) {
          if (lz.legs[i].def.pair === 0) pair0Busy = true;
          else pair1Busy = true;
        }
      }
      const leadFactor = 0.040 * tr.stepScale * lz.moveBlend;
      for (let i = 0; i < lz.legs.length; i++) {
        const leg = lz.legs[i];
        const anchor = lz.spine[leg.def.spineIdx];
        const kSeg = anchor.scaleK * effSize;
        const reachThresh = 0.048 * kSeg * tr.stepScale;
        const stepHeight = (isSwinging ? 0.036 : 0.024) * kSeg * tr.stepScale;
        const maxReach = (leg.def.upper + leg.def.lower) * kSeg * 0.94;
        const ideal = computeLizardIdealFoot(anchor, leg.def, effSize, scfg, leadFactor, isSky);

        if (leg.stepping) {
          if (leg.stepT < 0.6) {
            leg.targetPos = ideal.pos.slice();
            leg.targetNormal = ideal.normal.slice();
            leg.targetWallIdx = ideal.wallIdx;
          }
          leg.stepT += dt / stepDur;
          if (leg.stepT >= 1.0) {
            leg.stepping = false;
            leg.stepT = 1.0;
            leg.footPos = leg.targetPos.slice();
            leg.footNormal = leg.targetNormal.slice();
            leg.footWallIdx = leg.targetWallIdx;
            leg.dispPos = leg.footPos.slice();
            leg.dispNormal = leg.footNormal.slice();
            leg.lift = 0.0;
          } else {
            const s = leg.stepT * leg.stepT * (3.0 - 2.0 * leg.stepT);
            leg.dispPos = [
              leg.startPos[0] + (leg.targetPos[0] - leg.startPos[0]) * s,
              leg.startPos[1] + (leg.targetPos[1] - leg.startPos[1]) * s,
              leg.startPos[2] + (leg.targetPos[2] - leg.startPos[2]) * s
            ];
            leg.dispNormal = vNorm([
              leg.startNormal[0] + (leg.targetNormal[0] - leg.startNormal[0]) * s,
              leg.startNormal[1] + (leg.targetNormal[1] - leg.startNormal[1]) * s,
              leg.startNormal[2] + (leg.targetNormal[2] - leg.startNormal[2]) * s
            ]);
            leg.lift = Math.sin(leg.stepT * Math.PI) * stepHeight;
            leg.dispPos = vAddScaled(leg.dispPos, leg.dispNormal, leg.lift);
          }
        } else {
          const err = Math.hypot(
            ideal.pos[0] - leg.footPos[0],
            ideal.pos[1] - leg.footPos[1],
            ideal.pos[2] - leg.footPos[2]
          );
          const oppBusy = leg.def.pair === 0 ? pair1Busy : pair0Busy;
          if (err > maxReach * 1.65) {
            leg.footPos = ideal.pos.slice();
            leg.footNormal = ideal.normal.slice();
            leg.footWallIdx = ideal.wallIdx;
          } else if (err > reachThresh * 1.75 || (err > reachThresh && !oppBusy)) {
            leg.stepping = true;
            leg.stepT = 0.0;
            leg.startPos = leg.footPos.slice();
            leg.startNormal = leg.footNormal.slice();
            leg.targetPos = ideal.pos.slice();
            leg.targetNormal = ideal.normal.slice();
            leg.targetWallIdx = ideal.wallIdx;
            if (leg.def.pair === 0) pair0Busy = true;
            else pair1Busy = true;
          }
          leg.dispPos = leg.footPos.slice();
          leg.dispNormal = leg.footNormal.slice();
          leg.lift = 0.0;
        }
        solveLizardLegIK(leg, anchor, effSize);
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
        form: "lizard",
        ptero: null,
        morph: null,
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

      if (params.skinMode !== "lizard") {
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

    function updateCreature(c, dt, allEntities) {
      if (c.appearAnim) {
        c.appearAnim.elapsed += dt;
        if (c.appearAnim.elapsed >= c.appearAnim.duration) c.appearAnim = null;
      }
      updateCreatureSwing(c, dt);
      if (params.skinMode === "lizard") {
        updatePhysicsLizard(c, dt, allEntities);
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

    let paperDiceUnlocked = !params.paperDiceRequiresUnlock;

    function isPaperUnlockedForDice() {
      return Boolean(isHybridPaperActive() && (!params.paperDiceRequiresUnlock || paperDiceUnlocked));
    }

    function unlockPaperForDiceFromSprite(silent) {
      if (!isHybridPaperActive()) return false;
      const wasUnlocked = Boolean(paperDiceUnlocked);
      paperDiceUnlocked = true;
      if (!wasUnlocked && !silent) {
        showToast("✂️ Atelier Papier — Coupage Papier débloqué dans le dé 🎲 !");
      }
      return !wasUnlocked;
    }

    let hybridInitialSpawnDone = false;
    function getActiveHybridForms() {
      const forms = ["lizard"];
      if (isHybridOctopusActive()) forms.push("octopus");
      if (isHybridPteroActive()) forms.push("ptero");
      if (isHybridTacheActive()) forms.push("tache");
      if (isHybridTadpoleActive()) forms.push("tadpole");
      if (isPaperUnlockedForDice()) forms.push("paper");
      return forms;
    }

    function applyRandomHybridInitialSpawn() {
      if (!isAnyHybridActive()) return;
      hybridInitialSpawnDone = true;
      const rx = Math.random() * WORLD_W;
      const ry = Y_MIN + 140 + Math.random() * (Y_MAX - Y_MIN - 280);
      localPlayer.x = wrapX(rx);
      localPlayer.y = clampY(ry);
      localPlayer.targetX = localPlayer.x;
      localPlayer.targetY = localPlayer.y;
      const forms = getActiveHybridForms();
      const startForm = forms[Math.floor(Math.random() * forms.length)] || "lizard";
      localPlayer.form = startForm;
      localPlayer.morph = null;
      resetHybridDiceUrn();
      if (startForm === "ptero") {
        const pt = ensurePteroState(localPlayer, true);
        pt.pos = pickRandomRoomFlightPoint(0.28);
        pt.yawDeg = Math.random() * 360.0 - 180.0;
        pt.targetYawDeg = pt.yawDeg;
        pt.pitchDeg = (Math.random() - 0.5) * 14.0;
        pt.targetPitchDeg = pt.pitchDeg;
        pt.rollDeg = 0.0;
        pt.goalPos = pickRandomRoomFlightPoint(0.28);
        localPlayer.emoji = (PTERO_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10);
        params.pteroFlightMode = "fps_stick_alt";
        params.pteroViewMode = "tps";
        params.pteroSpeedTier = "normal";
        if (params.enabled) activateMouchePteroForLocal();
      } else if (startForm === "tache") {
        deactivateMouchePteroForLocal(false);
        localPlayer.emoji = (TACHE_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10);
        ensureLizardState(localPlayer, true);
        ensureTacheState(localPlayer, true);
        updateTacheEntity(localPlayer, 0.016, getSkyConfig());
        params.tacheCamMode = params.tacheCamMode === "center" ? "center" : "topdown";
        params.dragSteer = true;
      } else if (startForm === "paper") {
        deactivateMouchePteroForLocal(false);
        localPlayer.emoji = (PAPER_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10);
        ensureLizardState(localPlayer, true);
        ensurePaperState(localPlayer, true);
        updatePaperEntity(localPlayer, 0.016, getSkyConfig());
        params.paperCamMode = params.paperCamMode === "center" ? "center" : "topdown";
        params.dragSteer = true;
      } else if (startForm === "tadpole") {
        deactivateMouchePteroForLocal(false);
        localPlayer.emoji = (TADPOLE_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10);
        ensureLizardState(localPlayer, true);
        ensureTadpoleState(localPlayer, true);
        updateTadpoleEntity(localPlayer, 0.016, getSkyConfig());
        params.tadpoleCamMode = params.tadpoleCamMode === "topdown" ? "topdown" : "center";
        params.dragSteer = true;
        if (params.tadpoleCamMode === "center" && activeCamera) {
          activeCamera.fov = TADPOLE_CENTER_FOVS[1];
          activeCamera.targetFov = TADPOLE_CENTER_FOVS[1];
        }
      } else if (startForm === "octopus") {
        deactivateMouchePteroForLocal(false);
        localPlayer.emoji = (OCTOPUS_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10);
        ensureLizardState(localPlayer, true);
        ensureOctopusState(localPlayer, true);
        updateOctopusEntity(localPlayer, 0.016, getSkyConfig());
        params.cameraMode = "drone_tps";
        params.dragSteer = true;
        if (activeCamera && typeof activeCamera.setCameraModeKey === "function") {
          activeCamera.setCameraModeKey("octopus_drone_tps");
        }
      } else {
        deactivateMouchePteroForLocal(false);
        localPlayer.emoji = localPlayer.genome.code;
        ensureLizardState(localPlayer, true);
        params.cameraMode = "drone";
        params.dragSteer = true;
      }
      droneEyePos = null;
      droneTpsLook = null;
      droneTpsUp = null;
      resetDroneSmoothState();
      syncCameraSmoothModeKey();
      syncAlienCamUi();
    }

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
    let currentVocabulary = (
      Array.isArray(savedProfile.vocabulary) &&
      savedProfile.vocabulary.length === 5 &&
      savedProfile.vocabulary.every((e) => EMOJI_VOCABULARY_RESERVE.includes(e))
    )
      ? savedProfile.vocabulary.slice()
      : DEFAULT_EMOJI_VOCABULARY.slice();
    let selectedEmojis = [];
    let pendingVocabEvolution = false;
    let isCameraCentered = false;
    let isZoomedIn = false;
    let focusZoomLevel = 1; // 0: proche, 1: normal, 2: très large / dézoomé
    let droneDistMult = 1.0;
    let focusNeedsResetToClose = true;
    let lastFocusFov = -1.0;

    // Veille auto
    let isSleeping = false;
    let lastActivityMs = Date.now();
    let hiddenSinceMs = 0;
    let lastMiniGameInputMs = 0;
    let lastMiniGameHeartbeatMs = 0;
    let wasMiniGameOpen = false;
    let lastDocMoveActivityMs = 0;
    let lastGhostPurgeMs = 0;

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
    let fbInfoConnRef = null;
    let fbInfoConnHandler = null;
    let fbInitializedUsers = false;
    let needsRemakeOnNextClick = false;
    let fbSlotId = null;
    let fbOnDisconnectSlotId = null;
    let fbUnloadedSlot = false;
    let fbClaimingSlot = false;
    let fbEvicted = false;
    let lastPteroSyncMs = 0;
    let fbUiRefreshTimer = null;
    let fbSleepOfflineTimer = null;
    const slotSnapshots = new Map();
    let hostPurgeArmed = false;
    let hostPurgeTimer = null;

    // Pointeur direct sur canvas
    const activePointers = new Map();
    let ptrDownStart = { x: 0, y: 0, time: 0 };
    let ptrDragged = false;
    let ptrPinched = false;
    let ptrDragSteerActive = false;
    let octoHoldFollowActive = false;
    let ptrDragSteerMoved = false;
    let ptrDragSteerStartedOnSelf = false;
    let ptrDragSteerStartedOnOther = false;
    let ptrLastDragSteerMs = 0;
    let ptrLastDragRippleMs = 0;
    let ptrLastDragSyncMs = 0;
    let ptrLastPinchEndMs = 0;
    let ptrPreDragTarget = null;
    const lizardStick = {
      active: false,
      startX: 0,
      startY: 0,
      dx: 0,
      dy: 0,
      nx: 0,
      ny: 0,
      mag: 0,
      moved: false
    };
    let domLzStick = null;
    let domLzStickKnob = null;
    let lzStickHudVisible = false;

    function isLizardFollowStickMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        params.cameraMode === "drone_tps" &&
        !isPteroForm(localPlayer) &&
        !isTacheForm(localPlayer) &&
        !isPaperForm(localPlayer) &&
        !isTadpoleForm(localPlayer) &&
        !isOctopusForm(localPlayer)
      );
    }

    function isOctopusStickTpsMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        params.cameraMode === "drone_tps" &&
        isOctopusForm(localPlayer)
      );
    }

    function isAnyStickTpsMode() {
      return isLizardFollowStickMode() || isOctopusStickTpsMode();
    }

    function isOctopusCenterCamMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        isOctopusForm(localPlayer) &&
        params.cameraMode === "center"
      );
    }

    function isTacheCenterCamMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        isTacheForm(localPlayer) &&
        params.tacheCamMode === "center"
      );
    }

    function isTadpoleCenterCamMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        isTadpoleForm(localPlayer) &&
        params.tadpoleCamMode === "center"
      );
    }

    function isFreeLookCenterCamMode() {
      return isOctopusCenterCamMode() || isTacheCenterCamMode() || isTadpoleCenterCamMode();
    }

    function isTacheStickTopdownMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        !isSleeping &&
        isTacheForm(localPlayer) &&
        params.tacheCamMode === "topdown" &&
        params.tacheTopdownStick !== false
      );
    }

    function isLizardCenterStickMode() {
      return Boolean(
        params.enabled &&
        !portalSuspended &&
        params.cameraMode === "center" &&
        Boolean(params.dragSteer) &&
        !isPteroForm(localPlayer) &&
        !isTacheForm(localPlayer) &&
        !isPaperForm(localPlayer) &&
        !isTadpoleForm(localPlayer) &&
        !isOctopusForm(localPlayer)
      );
    }

    function isAnyDirectionalStickMode() {
      return isAnyStickTpsMode() || isTacheStickTopdownMode() || isLizardCenterStickMode();
    }

    function ensureLizardStickHud() {
      if (domLzStick || typeof document === "undefined" || !document.body) return domLzStick;
      domLzStick = document.createElement("div");
      domLzStick.id = "h2-fm-lz-stick";
      domLzStickKnob = document.createElement("div");
      domLzStickKnob.id = "h2-fm-lz-stick-knob";
      domLzStick.appendChild(domLzStickKnob);
      document.body.appendChild(domLzStick);
      return domLzStick;
    }

    function updateLizardStickHud() {
      if (!lizardStick.active || !lizardStick.moved) {
        if (domLzStick && lzStickHudVisible) {
          domLzStick.style.display = "none";
          lzStickHudVisible = false;
        }
        return;
      }
      ensureLizardStickHud();
      if (!domLzStick || !domLzStickKnob) return;
      if (!lzStickHudVisible) {
        domLzStick.style.display = "block";
        lzStickHudVisible = true;
      }
      domLzStick.style.transform = "translate3d(" + lizardStick.startX.toFixed(1) + "px," + lizardStick.startY.toFixed(1) + "px,0)";
      const kx = lizardStick.nx * 30.0;
      const ky = -lizardStick.ny * 30.0;
      domLzStickKnob.style.transform = "translate3d(" + kx.toFixed(1) + "px," + ky.toFixed(1) + "px,0)";
    }

    function resetLizardStick() {
      lizardStick.active = false;
      lizardStick.dx = 0;
      lizardStick.dy = 0;
      lizardStick.nx = 0;
      lizardStick.ny = 0;
      lizardStick.mag = 0;
      lizardStick.moved = false;
      if (domLzStick && lzStickHudVisible) {
        domLzStick.style.display = "none";
        lzStickHudVisible = false;
      }
    }

    // DOM Elements
    let domOverlay = null;
    let domActionBar = null;
    let domEnergyBar = null;
    let domEnergyNum = null;
    let domDiceBtn = null;
    let lastEnergyPct = -1;
    let lastEnergyText = "";
    let lastDiceLocked = null;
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
      const isTacheCenter = (isTacheForm(localPlayer) && params.tacheCamMode === "center")
        || (isPaperForm(localPlayer) && params.paperCamMode === "center")
        || (isTadpoleForm(localPlayer) && params.tadpoleCamMode === "center")
        || (isPteroForm(localPlayer) && params.pteroFlightMode === "center");
      if (params.cameraMode !== "center" && !isTacheCenter) return;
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

    let wallBakeHooks = null;
    let savedSkyWallsState = null;
    let droneEyePos = null;
    let droneTpsLook = null;
    let droneTpsUp = null;
    let droneEyeVel = [0, 0, 0];
    let droneLookVel = [0, 0, 0];
    let droneAutoLookPos = null;
    let droneAutoLookVel = [0, 0, 0];
    let ocTpsCamFwd = null;
    let ocTpsPrevNormal = null;
    let tpsOrbitYaw = 0.0;
    let tpsOrbitPitch = 0.0;
    let tpsOrbitTargetYaw = 0.0;
    let tpsOrbitTargetPitch = 0.0;
    let tpsPrevPoseFwd = null;
    const tpsCamDrag = { active: false, pointerId: -1, lastX: 0, lastY: 0 };

    function parallelTransportTangent(vec, fromNorm, toNorm) {
      let out = vec ? vec.slice() : buildAnyTangent(toNorm);
      if (fromNorm && toNorm) {
        const d = clamp(vDot(fromNorm, toNorm), -1.0, 1.0);
        if (d < 0.99999 && d > -0.9999) {
          const axis = vCross(fromNorm, toNorm);
          const aLen = Math.hypot(axis[0], axis[1], axis[2]);
          if (aLen > 1e-5) {
            out = rotateAroundAxis(out, [axis[0] / aLen, axis[1] / aLen, axis[2] / aLen], Math.acos(d));
          }
        }
      }
      const proj = projectToPlane(out, toNorm);
      const pLen = Math.hypot(proj[0], proj[1], proj[2]);
      return pLen > 1e-4 ? [proj[0] / pLen, proj[1] / pLen, proj[2] / pLen] : buildAnyTangent(toNorm);
    }

    function resetTpsUserOrbit(immediate) {
      tpsOrbitTargetYaw = 0.0;
      tpsOrbitTargetPitch = 0.0;
      tpsPrevPoseFwd = null;
      if (immediate) {
        tpsOrbitYaw = 0.0;
        tpsOrbitPitch = 0.0;
        ocTpsCamFwd = null;
        ocTpsPrevNormal = null;
      }
    }

    function applyTpsOrbitDrag(dx, dy) {
      const invMode = activeCamera && activeCamera.invertDragMode ? activeCamera.invertDragMode : "none";
      const dirX = (invMode === "both" || invMode === "x") ? -1.0 : 1.0;
      const dirY = (invMode === "both" || invMode === "y") ? -1.0 : 1.0;
      const dYaw = dx * 0.0065 * dirX;
      const dPitch = -dy * 0.0052 * dirY;
      tpsOrbitTargetYaw += dYaw;
      tpsOrbitTargetPitch = clamp(tpsOrbitTargetPitch + dPitch, -0.42, 0.85);
      focusNeedsResetToClose = true;
      lastActivityMs = Date.now();
    }

    function resetDroneSmoothState() {
      droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
      droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
      droneAutoLookPos = null;
      droneAutoLookVel[0] = 0; droneAutoLookVel[1] = 0; droneAutoLookVel[2] = 0;
      resetTpsUserOrbit(true);
    }
    function smoothDampVec3(cur, vel, target, smoothTime, maxSpeed, dt) {
      const st = Math.max(0.04, smoothTime);
      const omega = 2.0 / st;
      const x = omega * dt;
      const exp = 1.0 / (1.0 + x + 0.48 * x * x + 0.235 * x * x * x);
      let cx = cur[0] - target[0], cy = cur[1] - target[1], cz = cur[2] - target[2];
      const maxChg = maxSpeed * st;
      const chgLen = Math.hypot(cx, cy, cz);
      if (chgLen > maxChg && chgLen > 1e-6) {
        const sc = maxChg / chgLen;
        cx *= sc; cy *= sc; cz *= sc;
      }
      const tx = cur[0] - cx, ty = cur[1] - cy, tz = cur[2] - cz;
      const tmpX = (vel[0] + omega * cx) * dt;
      const tmpY = (vel[1] + omega * cy) * dt;
      const tmpZ = (vel[2] + omega * cz) * dt;
      vel[0] = (vel[0] - omega * tmpX) * exp;
      vel[1] = (vel[1] - omega * tmpY) * exp;
      vel[2] = (vel[2] - omega * tmpZ) * exp;
      let ox = tx + (cx + tmpX) * exp;
      let oy = ty + (cy + tmpY) * exp;
      let oz = tz + (cz + tmpZ) * exp;
      if ((target[0] - cur[0]) * (ox - target[0]) + (target[1] - cur[1]) * (oy - target[1]) + (target[2] - cur[2]) * (oz - target[2]) > 0.0) {
        ox = target[0]; oy = target[1]; oz = target[2];
        vel[0] = 0; vel[1] = 0; vel[2] = 0;
      }
      cur[0] = ox; cur[1] = oy; cur[2] = oz;
    }
    let tacheCamUp = null;
    let prevTacheCamDir = null;
    let tacheCamDist = TACHE_TOPDOWN_DISTS[1];
    const TACHE_ORBIT_MAX_RAD = 0.92;
    let tacheUserZoomMul = 1.0;
    let tacheOrbitTargetX = 0.0;
    let tacheOrbitTargetY = 0.0;
    let tacheOrbitX = 0.0;
    let tacheOrbitY = 0.0;
    let tachePinchDist = 0.0;
    let tachePinchMidX = 0.0;
    let tachePinchMidY = 0.0;
    let ptrLastX = 0.0;
    let ptrLastY = 0.0;
    const tacheCamDrag = { active: false, pointerId: -1, lastX: 0.0, lastY: 0.0 };

    function resetTacheLoupeUserView(immediate) {
      tacheUserZoomMul = 1.0;
      tacheOrbitTargetX = 0.0;
      tacheOrbitTargetY = 0.0;
      if (immediate) {
        tacheOrbitX = 0.0;
        tacheOrbitY = 0.0;
      }
    }

    function isFlatTopdownActive() {
      return Boolean(
        params.enabled &&
        !isSleeping &&
        !isDelegatedToMouchePtero() &&
        ((isTacheForm(localPlayer) && params.tacheCamMode === "topdown") ||
         (isPaperForm(localPlayer) && params.paperCamMode === "topdown") ||
         (isTadpoleForm(localPlayer) && params.tadpoleCamMode === "topdown"))
      );
    }

    function applyTacheOrbitDrag(dx, dy) {
      const invMode = activeCamera && activeCamera.invertDragMode ? activeCamera.invertDragMode : "none";
      const dirX = (invMode === "both" || invMode === "x") ? -1.0 : 1.0;
      const dirY = (invMode === "both" || invMode === "y") ? -1.0 : 1.0;
      const sens = 0.0055;
      let nx = tacheOrbitTargetX + dx * sens * dirX;
      let ny = tacheOrbitTargetY - dy * sens * dirY;
      const rad = Math.hypot(nx, ny);
      if (rad > TACHE_ORBIT_MAX_RAD && rad > 1e-6) {
        const s = TACHE_ORBIT_MAX_RAD / rad;
        nx *= s;
        ny *= s;
      }
      tacheOrbitTargetX = nx;
      tacheOrbitTargetY = ny;
      focusNeedsResetToClose = true;
      lastActivityMs = Date.now();
    }
    let droneCreaTime = 0.0;
    let droneCreaShotIdx = 0;
    let droneCreaShotTimer = 0.0;
    let droneCreaLastWallIdx = -1;
    let droneCreaPrevFwd = null;
    let droneCreaBankRad = 0.0;
    let droneCreaSide = 1.0;
    let droneCreaFov = 68.0;
    let domAlienBtn = null;
    let domAlienCam = null;
    let alienCamOpen = false;

    function clampPointInsideRoom(pt, margin) {
      const out = [pt[0], pt[1], pt[2]];
      const m = Number.isFinite(margin) ? margin : 0.22;
      if (!Array.isArray(planes) || planes.length === 0) return out;
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < planes.length; i++) {
          const pl = planes[i];
          const sd = vDot(pl.normal, out) - pl.d;
          if (sd < m) {
            const push = m - sd;
            out[0] += pl.normal[0] * push;
            out[1] += pl.normal[1] * push;
            out[2] += pl.normal[2] * push;
          }
        }
      }
      return out;
    }

    function getDroneAnchorPose(scfg) {
      if (isPteroForm(localPlayer)) {
        const pt = ensurePteroState(localPlayer, false);
        const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.65);
        return { pos: pt.pos.slice(), normal: [0, 1, 0], fwd };
      }
      if (isTacheForm(localPlayer)) {
        const tc = ensureTacheState(localPlayer, false);
        const lz = ensureLizardState(localPlayer, false);
        return {
          pos: tc.smoothCenter ? tc.smoothCenter.slice() : lz.pos.slice(),
          normal: tc.smoothNormal ? tc.smoothNormal.slice() : lz.normal.slice(),
          fwd: lz.forward ? lz.forward.slice() : [0, 0, -1]
        };
      }
      if (isPaperForm(localPlayer)) {
        const pp = ensurePaperState(localPlayer, false);
        const lz = ensureLizardState(localPlayer, false);
        return {
          pos: pp.smoothCenter ? pp.smoothCenter.slice() : lz.pos.slice(),
          normal: pp.smoothNormal ? pp.smoothNormal.slice() : lz.normal.slice(),
          fwd: lz.forward ? lz.forward.slice() : [0, 0, -1]
        };
      }
      if (isTadpoleForm(localPlayer)) {
        const tp = ensureTadpoleState(localPlayer, false);
        const lz = ensureLizardState(localPlayer, false);
        return {
          pos: tp.smoothCenter ? tp.smoothCenter.slice() : lz.pos.slice(),
          normal: tp.smoothNormal ? tp.smoothNormal.slice() : lz.normal.slice(),
          fwd: lz.forward ? lz.forward.slice() : [0, 0, -1]
        };
      }
      if (isOctopusForm(localPlayer)) {
        const oc = ensureOctopusState(localPlayer, false);
        const lz = ensureLizardState(localPlayer, false);
        return {
          pos: (oc.camPos || oc.headPos || lz.pos).slice(),
          normal: (oc.camNormal || oc.smoothNormal || lz.normal).slice(),
          fwd: (oc.camForward || oc.smoothForward || lz.forward || [0, 0, -1]).slice()
        };
      }
      if (params.skinMode === "lizard" && !isLizardSky()) {
        const lz = ensureLizardState(localPlayer, false);
        const head = (lz.spine && lz.spine[1]) ? lz.spine[1] : null;
        const pos = head ? head.pos : lz.pos;
        const normal = head ? head.normal : lz.normal;
        const fwd = lz.forward || [0, 0, -1];
        return { pos, normal, fwd };
      }
      const fr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
      const pos = fr.worldPos || fr.pos;
      const toCenter = vSub(scfg.skyCenter, pos);
      const len = Math.hypot(toCenter[0], toCenter[1], toCenter[2]);
      const normal = len > 1e-4 ? [toCenter[0] / len, toCenter[1] / len, toCenter[2] / len] : [0, 0, 1];
      const fwd = vNorm(projectToPlane([
        fr.east[0] * Math.cos(localPlayer.angle) + fr.south[0] * Math.sin(localPlayer.angle),
        fr.east[1] * Math.cos(localPlayer.angle) + fr.south[1] * Math.sin(localPlayer.angle),
        fr.east[2] * Math.cos(localPlayer.angle) + fr.south[2] * Math.sin(localPlayer.angle)
      ], normal));
      return { pos, normal, fwd };
    }

    function computeSteadyDronePose(scfg, mode, pose) {
      const isSkyNow = params.skinMode !== "lizard" || isLizardSky();
      if (mode === "center") {
        return {
          eye: scfg.skyCenter.slice(),
          look: pose.pos.slice(),
          up: [0, 1, 0],
          usesPoseOverride: false
        };
      }
      if (mode === "drone_tps" || mode === "drone_crea") {
        const baseScaleMul = isSkyNow ? clamp(scfg.walkRadius / AVG_WALL_DISTANCE, 0.7, 2.2) : 1.0;
        const scaleMul = baseScaleMul * droneDistMult;
        const desired = [
          pose.pos[0] + pose.normal[0] * (0.28 * scaleMul) - pose.fwd[0] * (0.44 * scaleMul),
          pose.pos[1] + pose.normal[1] * (0.28 * scaleMul) - pose.fwd[1] * (0.44 * scaleMul),
          pose.pos[2] + pose.normal[2] * (0.28 * scaleMul) - pose.fwd[2] * (0.44 * scaleMul)
        ];
        const eye = isSkyNow ? desired : clampPointInsideRoom(desired, 0.16);
        const look = [
          pose.pos[0] + pose.fwd[0] * (0.34 * scaleMul) + pose.normal[0] * (0.06 * scaleMul),
          pose.pos[1] + pose.fwd[1] * (0.34 * scaleMul) + pose.normal[1] * (0.06 * scaleMul),
          pose.pos[2] + pose.fwd[2] * (0.34 * scaleMul) + pose.normal[2] * (0.06 * scaleMul)
        ];
        return {
          eye,
          look,
          up: pose.normal.slice(),
          usesPoseOverride: true
        };
      }
      const desired = [
        pose.pos[0] + pose.normal[0] * (0.48 * droneDistMult) - pose.fwd[0] * (0.34 * droneDistMult),
        pose.pos[1] + pose.normal[1] * (0.48 * droneDistMult) - pose.fwd[1] * (0.34 * droneDistMult),
        pose.pos[2] + pose.normal[2] * (0.48 * droneDistMult) - pose.fwd[2] * (0.34 * droneDistMult)
      ];
      return {
        eye: isSkyNow ? desired : clampPointInsideRoom(desired, 0.22),
        look: [
          pose.pos[0] + pose.fwd[0] * 0.14 + pose.normal[0] * 0.04,
          pose.pos[1] + pose.fwd[1] * 0.14 + pose.normal[1] * 0.04,
          pose.pos[2] + pose.fwd[2] * 0.14 + pose.normal[2] * 0.04
        ],
        up: [0, 1, 0],
        usesPoseOverride: false
      };
    }

    function applyBakedWallsState(enableBaked) {
      if (!renderer || !renderer.state) return;
      if (enableBaked) {
        if (!savedSkyWallsState) {
          savedSkyWallsState = {
            skyAlpha: typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0,
            showSkySphere: renderer.state.showSkySphere !== false,
            wallAlpha: typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.12
          };
        }
        let bakedOk = false;
        if (wallBakeHooks && typeof wallBakeHooks.bakeSkyToWalls === "function") {
          bakedOk = Boolean(wallBakeHooks.bakeSkyToWalls());
        }
        if (bakedOk) {
          renderer.state.wallAlpha = 1.0;
          renderer.state.skyAlpha = 0.0;
          renderer.state.showSkySphere = false;
        }
      } else if (savedSkyWallsState) {
        if (wallBakeHooks && typeof wallBakeHooks.restoreDefaultWalls === "function") {
          wallBakeHooks.restoreDefaultWalls();
        }
        renderer.state.wallAlpha = savedSkyWallsState.wallAlpha;
        renderer.state.skyAlpha = savedSkyWallsState.skyAlpha;
        renderer.state.showSkySphere = savedSkyWallsState.showSkySphere;
        savedSkyWallsState = null;
      }
    }

    function closeAlienMenu() {
      alienCamOpen = false;
      if (domAlienCam && domAlienCam.classList && typeof domAlienCam.classList.remove === "function") {
        domAlienCam.classList.remove("visible");
      }
      if (typeof window !== "undefined" && window.H2Action && typeof window.H2Action.closeBubble === "function") {
        window.H2Action.closeBubble();
      } else if (typeof document !== "undefined" && typeof document.getElementById === "function") {
        const nativeBubble = document.getElementById("alien-action-bubble");
        if (nativeBubble && nativeBubble.classList && typeof nativeBubble.classList.remove === "function") {
          nativeBubble.classList.remove("open");
        }
        const alienBtn = document.getElementById("alien-action-btn");
        if (alienBtn && typeof alienBtn.setAttribute === "function") {
          alienBtn.setAttribute("aria-expanded", "false");
        }
      }
    }

    function syncAlienCamUi() {
      if (!domAlienCam) return;
      const delegatedMp = isDelegatedToMouchePtero();
      const isPteroNow = isPteroForm(localPlayer);
      const isTacheNow = !isPteroNow && isTacheForm(localPlayer);
      const isPaperNow = !isPteroNow && !isTacheNow && isPaperForm(localPlayer);
      const isTadpoleNow = !isPteroNow && !isTacheNow && !isPaperNow && isTadpoleForm(localPlayer);
      const isOctopusNow = !isPteroNow && !isTacheNow && !isPaperNow && !isTadpoleNow && isOctopusForm(localPlayer);
      const isCompact = Boolean(params.compactAlienMenu) && !isPteroNow && !delegatedMp;
      domAlienCam.style.display = delegatedMp ? "none" : "";
      domAlienCam.classList.toggle("is-compact", isCompact);
      domAlienCam.classList.toggle("is-ptero", isPteroNow);
      domAlienCam.classList.toggle("is-tache", isTacheNow);
      domAlienCam.classList.toggle("is-paper", isPaperNow);
      domAlienCam.classList.toggle("is-tadpole", isTadpoleNow);
      domAlienCam.classList.toggle("is-octopus", isOctopusNow);
      const nativeBubble = typeof document.getElementById === "function"
        ? document.getElementById("alien-action-bubble")
        : null;
      if (nativeBubble && nativeBubble.classList) {
        nativeBubble.classList.toggle("h2-fm-alien-compact-bubble", isCompact && Boolean(params.enabled));
      }
      if (delegatedMp) return;
      const lizSimple = domAlienCam.querySelector("#h2-fm-alien-simple");
      const lizAdv = domAlienCam.querySelector("#h2-fm-alien-advanced");
      const pteroWrap = domAlienCam.querySelector("#h2-fm-alien-ptero");
      const tacheWrap = domAlienCam.querySelector("#h2-fm-alien-tache");
      const paperWrap = domAlienCam.querySelector("#h2-fm-alien-paper");
      const tadpoleWrap = domAlienCam.querySelector("#h2-fm-alien-tadpole");
      const octopusWrap = domAlienCam.querySelector("#h2-fm-alien-octopus");
      if (lizSimple) lizSimple.style.display = (isPteroNow || isTacheNow || isPaperNow || isTadpoleNow || isOctopusNow) ? "none" : "";
      if (lizAdv) lizAdv.style.display = (isPteroNow || isTacheNow || isPaperNow || isTadpoleNow || isOctopusNow) ? "none" : "";
      if (pteroWrap) pteroWrap.style.display = isPteroNow ? "flex" : "none";
      if (tacheWrap) tacheWrap.style.display = isTacheNow ? "flex" : "none";
      if (paperWrap) paperWrap.style.display = isPaperNow ? "flex" : "none";
      if (tadpoleWrap) tadpoleWrap.style.display = isTadpoleNow ? "flex" : "none";
      if (octopusWrap) octopusWrap.style.display = isOctopusNow ? "flex" : "none";
      if (tadpoleWrap && isTadpoleNow) {
        const tpCamBtns = tadpoleWrap.querySelectorAll("[data-fm-tp-cam]");
        for (let i = 0; i < tpCamBtns.length; i++) {
          tpCamBtns[i].classList.toggle("active", tpCamBtns[i].getAttribute("data-fm-tp-cam") === params.tadpoleCamMode);
        }
        const tpSl = tadpoleWrap.querySelector("#h2-fm-tp-scale-slider");
        const tpSlVal = tadpoleWrap.querySelector("#h2-fm-tp-scale-val");
        const tpScCur = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
        if (tpSl) tpSl.value = String(tpScCur.toFixed(2));
        if (tpSlVal) tpSlVal.textContent = tpScCur.toFixed(2) + "x";
      }
      if (paperWrap && isPaperNow) {
        const ppCamBtns = paperWrap.querySelectorAll("[data-fm-pp-cam]");
        for (let i = 0; i < ppCamBtns.length; i++) {
          ppCamBtns[i].classList.toggle("active", ppCamBtns[i].getAttribute("data-fm-pp-cam") === params.paperCamMode);
        }
        const ppMotBtns = paperWrap.querySelectorAll("[data-fm-pp-motion]");
        for (let i = 0; i < ppMotBtns.length; i++) {
          ppMotBtns[i].classList.toggle("active", ppMotBtns[i].getAttribute("data-fm-pp-motion") === params.paperMotionMode);
        }
        const ppShpBtns = paperWrap.querySelectorAll("[data-fm-pp-shape]");
        for (let i = 0; i < ppShpBtns.length; i++) {
          ppShpBtns[i].classList.toggle("active", ppShpBtns[i].getAttribute("data-fm-pp-shape") === params.paperShapeSource);
        }
        const ppDragBtn = paperWrap.querySelector('[data-fm-pp-tog="drag"]');
        if (ppDragBtn) ppDragBtn.classList.toggle("active", Boolean(params.dragSteer));
        const ppArchiBtn = paperWrap.querySelector('[data-fm-pp-tog="archi"]');
        if (ppArchiBtn) {
          const archi = getArchiApi();
          ppArchiBtn.classList.toggle("active", Boolean(archi && typeof archi.isActive === "function" && archi.isActive()));
        }
        const ppSl = paperWrap.querySelector("#h2-fm-pp-scale-slider");
        const ppSlVal = paperWrap.querySelector("#h2-fm-pp-scale-val");
        const ppScCur = clamp(Number(params.paperScale) || 1.0, 0.35, 2.5);
        if (ppSl) ppSl.value = String(ppScCur.toFixed(2));
        if (ppSlVal) ppSlVal.textContent = ppScCur.toFixed(2) + "x";
      }
      if (octopusWrap && isOctopusNow) {
        const ocPreBtns = octopusWrap.querySelectorAll("[data-fm-oc-preset]");
        for (let i = 0; i < ocPreBtns.length; i++) {
          const pk = ocPreBtns[i].getAttribute("data-fm-oc-preset");
          const active =
            (pk === "drone_drag" && params.cameraMode === "drone" && Boolean(params.dragSteer)) ||
            (pk === "drone" && params.cameraMode === "drone" && !params.dragSteer) ||
            ((pk === "stick_tps" || pk === "drone_tps_drag") && params.cameraMode === "drone_tps" && Boolean(params.dragSteer)) ||
            (pk === "center" && params.cameraMode === "center");
          ocPreBtns[i].classList.toggle("active", active);
        }
        const ocSl = octopusWrap.querySelector("#h2-fm-oc-scale-slider");
        const ocSlVal = octopusWrap.querySelector("#h2-fm-oc-scale-val");
        const ocScCur = clamp(Number(params.octopusScale) || 1.0, 0.35, 2.5);
        if (ocSl) ocSl.value = String(ocScCur.toFixed(2));
        if (ocSlVal) ocSlVal.textContent = ocScCur.toFixed(2) + "x";
      }
      if (tacheWrap) {
        const tcPilotScene = tacheWrap.querySelector("#h2-fm-tc-pilot-scene");
        if (tcPilotScene) {
          const hideTcPilotArchi = Boolean(params.tacheHideDragArchi);
          tcPilotScene.style.display = hideTcPilotArchi ? "none" : "flex";
          tcPilotScene.hidden = hideTcPilotArchi;
        }
      }
      if (tacheWrap && isTacheNow) {
        const tcCamBtns = tacheWrap.querySelectorAll("[data-fm-tc-cam]");
        for (let i = 0; i < tcCamBtns.length; i++) {
          tcCamBtns[i].classList.toggle("active", tcCamBtns[i].getAttribute("data-fm-tc-cam") === params.tacheCamMode);
        }
        const tcDragBtn = tacheWrap.querySelector('[data-fm-tc-tog="drag"]');
        if (tcDragBtn) tcDragBtn.classList.toggle("active", Boolean(params.dragSteer));
        const tcArchiBtn = tacheWrap.querySelector('[data-fm-tc-tog="archi"]');
        if (tcArchiBtn) {
          const archi = getArchiApi();
          tcArchiBtn.classList.toggle("active", Boolean(archi && typeof archi.isActive === "function" && archi.isActive()));
        }
        const tcSl = tacheWrap.querySelector("#h2-fm-tc-scale-slider");
        const tcSlVal = tacheWrap.querySelector("#h2-fm-tc-scale-val");
        const tcScCur = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
        if (tcSl) tcSl.value = String(tcScCur.toFixed(2));
        if (tcSlVal) tcSlVal.textContent = tcScCur.toFixed(2) + "x";
      }
      if (pteroWrap && isPteroNow) {
        const mBtns = pteroWrap.querySelectorAll("[data-fm-pt-mode]");
        for (let i = 0; i < mBtns.length; i++) {
          mBtns[i].classList.toggle("active", mBtns[i].getAttribute("data-fm-pt-mode") === params.pteroFlightMode);
        }
        const vBtns = pteroWrap.querySelectorAll("[data-fm-pt-view]");
        for (let i = 0; i < vBtns.length; i++) {
          vBtns[i].classList.toggle("active", params.pteroFlightMode !== "center" && vBtns[i].getAttribute("data-fm-pt-view") === params.pteroViewMode);
        }
        const sBtns = pteroWrap.querySelectorAll("[data-fm-pt-spd]");
        for (let i = 0; i < sBtns.length; i++) {
          sBtns[i].classList.toggle("active", sBtns[i].getAttribute("data-fm-pt-spd") === params.pteroSpeedTier);
        }
        const tBtns = pteroWrap.querySelectorAll("[data-fm-pt-tog]");
        for (let i = 0; i < tBtns.length; i++) {
          const k = tBtns[i].getAttribute("data-fm-pt-tog");
          if (k === "archi") {
            const archi = getArchiApi();
            tBtns[i].classList.toggle("active", Boolean(archi && typeof archi.isActive === "function" && archi.isActive()));
          } else if (k === "invertPitch") {
            tBtns[i].classList.toggle("active", Boolean(params.pteroInvertPitch));
          } else if (k === "wallCushion") {
            tBtns[i].classList.toggle("active", Boolean(params.pteroWallCushion));
          } else if (k === "showSprites") {
            tBtns[i].classList.toggle("active", Boolean(params.showSprites));
          }
        }
        const sl = pteroWrap.querySelector("#h2-fm-pt-scale-slider");
        const slVal = pteroWrap.querySelector("#h2-fm-pt-scale-val");
        const scCur = clamp(Number(params.pteroScale) || 0.72, 0.35, 2.5);
        if (sl) sl.value = String(scCur.toFixed(2));
        if (slVal) slVal.textContent = scCur.toFixed(2) + "x";
      }
      const presetBtns = domAlienCam.querySelectorAll("[data-fm-preset]");
      for (let i = 0; i < presetBtns.length; i++) {
        const pb = presetBtns[i];
        const pk = pb.getAttribute("data-fm-preset");
        const active =
          (pk === "drone_drag" && params.cameraMode === "drone" && Boolean(params.dragSteer)) ||
          (pk === "drone" && params.cameraMode === "drone" && !params.dragSteer) ||
          (pk === "drone_tps_drag" && params.cameraMode === "drone_tps" && Boolean(params.dragSteer)) ||
          (pk === "center_stick" && params.cameraMode === "center" && Boolean(params.dragSteer));
        pb.classList.toggle("active", active);
      }
      const btns = domAlienCam.querySelectorAll("[data-fm-cam]");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.getAttribute("data-fm-cam") === params.cameraMode;
        b.classList.toggle("active", active);
      }
      const dragBtn = domAlienCam.querySelector("[data-fm-drag]");
      if (dragBtn) {
        dragBtn.classList.toggle("active", Boolean(params.dragSteer));
        dragBtn.innerHTML = fmDoodleIcon(params.skinMode === "lizard" ? "lizard" : "drag") + " Clic &amp; glissé";
      }
      const archiBtn = domAlienCam.querySelector("[data-fm-archi]");
      if (archiBtn) {
        const archi = getArchiApi();
        const archiOn = Boolean(archi && typeof archi.isActive === "function" && archi.isActive());
        archiBtn.classList.toggle("active", archiOn);
      }
      const creaSub = domAlienCam.querySelector("#h2-fm-crea-sub");
      if (creaSub) {
        creaSub.classList.toggle("visible", params.cameraMode === "drone_crea");
      }
      const creaBtns = domAlienCam.querySelectorAll("[data-fm-crea]");
      for (let i = 0; i < creaBtns.length; i++) {
        const cb = creaBtns[i];
        cb.classList.toggle("active", cb.getAttribute("data-fm-crea") === params.droneCreaStyle);
      }
    }

    function applyAlienPresetInternal(presetKey, smoothTransition) {
      const sm = Boolean(smoothTransition);
      if (presetKey === "drone_drag") {
        setCameraModeInternal("drone", sm);
        setDragSteerInternal(true, false);
      } else if (presetKey === "drone") {
        setCameraModeInternal("drone", sm);
        setDragSteerInternal(false, false);
      } else if (presetKey === "stick_tps" || presetKey === "drone_tps_drag") {
        setCameraModeInternal("drone_tps", sm);
        setDragSteerInternal(true, false);
      } else if (presetKey === "center_stick") {
        setCameraModeInternal("center", sm);
        setDragSteerInternal(true, false);
      }
      syncAlienCamUi();
    }

    function setDroneCreaStyleInternal(nextStyle, smoothTransition) {
      const s = (nextStyle === "cine" || nextStyle === "fpv" || nextStyle === "social") ? nextStyle : "mix";
      const sm = Boolean(smoothTransition);
      const changed = params.droneCreaStyle !== s || params.cameraMode !== "drone_crea";
      const prePose = (sm && changed) ? captureLiveCamState() : null;
      if (sm && changed) {
        alienCamTransition.active = false;
        if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
      }
      params.droneCreaStyle = s;
      droneCreaShotTimer = 0.0;
      if (params.cameraMode !== "drone_crea") {
        setCameraModeInternal("drone_crea", false);
      } else {
        if (sm && changed) {
          droneEyePos = null;
          droneTpsLook = null;
          droneTpsUp = null;
          resetDroneSmoothState();
          updateDroneCamera(0.016);
        }
        syncAlienCamUi();
      }
      if (prePose) {
        beginAlienCamTransition(prePose, 0.78);
      }
    }

    function setDragSteerInternal(on) {
      params.dragSteer = Boolean(on);
      if (!params.dragSteer) {
        ptrDragSteerActive = false;
        ptrDragSteerMoved = false;
        ptrDragSteerStartedOnSelf = false;
        ptrDragSteerStartedOnOther = false;
      }
      syncAlienCamUi();
    }

    function updateCameraLockFlags() {
      if (!activeCamera) return;
      const locked = Boolean(params.enabled && !portalSuspended && params.cameraMode !== "free");
      activeCamera._firemojiCenterLock = locked;
      activeCamera.lockEyeToCenter = locked;
      activeCamera._externalTwoFingerMove = Boolean(isOctopusCenterCamMode());
    }

    function clearDronePoseOverride() {
      if (activeCamera) activeCamera._poseOverride = null;
      droneTpsLook = null;
      droneTpsUp = null;
      resetDroneSmoothState();
    }

    function resolveCameraSmoothModeKey() {
      if (isTacheForm(localPlayer) && params.hybridTache) {
        return params.tacheCamMode === "center" ? "center" : "tache_topdown";
      }
      if (isPaperForm(localPlayer) && params.hybridPaper) {
        return params.paperCamMode === "center" ? "center" : "tache_topdown";
      }
      if (isTadpoleForm(localPlayer) && params.hybridTadpole) {
        return params.tadpoleCamMode === "center" ? "center" : "tache_topdown";
      }
      const mode = params.cameraMode || "center";
      if (isOctopusForm(localPlayer) && (mode === "drone" || mode === "drone_tps" || mode === "drone_crea" || mode === "drone_look")) {
        return "octopus_" + mode;
      }
      return mode;
    }

    function syncCameraSmoothModeKey() {
      if (activeCamera) activeCamera._externalTwoFingerMove = Boolean(isOctopusCenterCamMode());
      if (!activeCamera || typeof activeCamera.setCameraModeKey !== "function") return;
      const k = resolveCameraSmoothModeKey();
      if (activeCamera.activeCameraMode !== k) {
        activeCamera.setCameraModeKey(k);
      }
    }

    function setCameraModeInternal(nextMode, showFeedback) {
      resetLizardStick();
      const prevMode = params.cameraMode;
      const mode = (nextMode === "free" || nextMode === "drone" || nextMode === "drone_tps" || nextMode === "drone_crea" || nextMode === "drone_look") ? nextMode : "center";
      const smooth = Boolean(showFeedback);
      let prevCamPose = null;
      if (activeCamera && prevMode !== mode) {
        prevCamPose = captureLiveCamState();
        if (smooth) {
          alienCamTransition.active = false;
          if (activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
            activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
          }
        }
      }
      params.cameraMode = mode;
      focusNeedsResetToClose = true;
      lastFocusFov = -1.0;
      updateCameraLockFlags();
      syncCameraSmoothModeKey();
      const scfg = getSkyConfig();
      const smoothExitTps = Boolean(
        !smooth &&
        prevCamPose &&
        (prevMode === "drone_tps" || prevMode === "drone_crea") &&
        (mode === "drone" || mode === "drone_look")
      );

      if (mode !== "drone_tps" && mode !== "drone_crea" && !smoothExitTps) {
        clearDronePoseOverride();
      }

      if (mode === "center") {
        applyBakedWallsState(false);
        droneEyePos = null;
        resetDroneSmoothState();
        isCameraCentered = true;
        refreshCameraEyeAlignment();
        if (smooth && prevCamPose && activeCamera) {
          const poseC = getDroneAnchorPose(scfg);
          aimCameraAtPoint(poseC.pos, 58.0, true, 0.016);
          activeCamera.yawDeg = activeCamera.targetYawDeg;
          activeCamera.pitchDeg = activeCamera.targetPitchDeg;
          activeCamera.fov = activeCamera.targetFov || 58.0;
          beginAlienCamTransition(prevCamPose, 0.80);
        }
      } else {
        applyBakedWallsState(true);
        if (mode === "free") {
          isCameraCentered = false;
          droneEyePos = null;
          resetDroneSmoothState();
          if (prevCamPose && activeCamera) {
            if (Array.isArray(activeCamera.position)) activeCamera.position = prevCamPose.eye.slice(0, 3);
            if (Array.isArray(activeCamera.pivot)) activeCamera.pivot = prevCamPose.eye.slice(0, 3);
            if (Array.isArray(activeCamera.targetPivot)) activeCamera.targetPivot = prevCamPose.eye.slice(0, 3);
            if (Array.isArray(activeCamera.altOffset)) activeCamera.altOffset = [0.0, 0.0, 0.0];
            if (Array.isArray(activeCamera.targetAltOffset)) activeCamera.targetAltOffset = [0.0, 0.0, 0.0];
            activeCamera.orbitDistance = 0.0;
            activeCamera.targetOrbitDistance = 0.0;
            const dF = vNorm(prevCamPose.dir || [0.0, 0.0, -1.0]);
            const yFree = (Math.atan2(-dF[0], -dF[2]) * 180.0) / Math.PI;
            const pFree = clamp((Math.asin(clamp(dF[1], -1.0, 1.0)) * 180.0) / Math.PI, -85.0, 85.0);
            activeCamera.yawDeg = activeCamera.targetYawDeg = yFree;
            activeCamera.pitchDeg = activeCamera.targetPitchDeg = pFree;
            activeCamera.fov = activeCamera.targetFov = prevCamPose.fov;
            if (smooth) {
              beginAlienCamTransition(prevCamPose, 0.55);
            }
          }
        } else {
          // Drone auto, Drone TPS, Drone Créatif ou Drone regard libre
          isCameraCentered = (mode === "drone" || mode === "drone_tps" || mode === "drone_crea");
          if (activeCamera) {
            activeCamera.viewMode = "center";
            activeCamera.orbitDistance = 0.0;
            activeCamera.targetOrbitDistance = 0.0;
            if (Array.isArray(activeCamera.altOffset)) { activeCamera.altOffset[0] = 0; activeCamera.altOffset[1] = 0; activeCamera.altOffset[2] = 0; }
            if (Array.isArray(activeCamera.targetAltOffset)) { activeCamera.targetAltOffset[0] = 0; activeCamera.targetAltOffset[1] = 0; activeCamera.targetAltOffset[2] = 0; }
            if (Array.isArray(activeCamera.rigOffset)) { activeCamera.rigOffset[0] = 0; activeCamera.rigOffset[1] = 0; activeCamera.rigOffset[2] = 0; }
            if (prevCamPose && !smooth) {
              droneEyePos = prevCamPose.eye.slice(0, 3);
            } else if (!smooth && Array.isArray(activeCamera.position)) {
              droneEyePos = activeCamera.position.slice(0, 3);
            } else {
              droneEyePos = null;
              resetDroneSmoothState();
            }
          }
          const pose = getDroneAnchorPose(scfg);
          if (smoothExitTps) {
            const targetEye = clampPointInsideRoom([
              pose.pos[0] + pose.normal[0] * (0.48 * droneDistMult) - pose.fwd[0] * (0.34 * droneDistMult),
              pose.pos[1] + pose.normal[1] * (0.48 * droneDistMult) - pose.fwd[1] * (0.34 * droneDistMult),
              pose.pos[2] + pose.normal[2] * (0.48 * droneDistMult) - pose.fwd[2] * (0.34 * droneDistMult)
            ], 0.22);
            startCameraMorphTransition("lizard", pose.pos, pose.normal, targetEye, prevCamPose);
            camMorphTransition.duration = 1.25;
            camMorphTransition.targetFov = prevCamPose.fov;
          } else if (mode === "drone_tps" || mode === "drone_crea") {
            const curPose = (!smooth && activeCamera && typeof activeCamera.getEffectivePose === "function")
              ? activeCamera.getEffectivePose()
              : null;
            if (curPose && Array.isArray(curPose.position) && Array.isArray(curPose.direction) && Array.isArray(curPose.up)) {
              droneEyePos = curPose.position.slice(0, 3);
              droneTpsLook = [
                curPose.position[0] + curPose.direction[0] * 0.85,
                curPose.position[1] + curPose.direction[1] * 0.85,
                curPose.position[2] + curPose.direction[2] * 0.85
              ];
              droneTpsUp = curPose.up.slice(0, 3);
              droneCreaFov = Number(activeCamera.fov) || 68.0;
            } else {
              const isSkyNow = params.skinMode !== "lizard" || isLizardSky();
              const scaleMul = isSkyNow ? clamp(scfg.walkRadius / AVG_WALL_DISTANCE, 0.7, 2.2) : 1.0;
              const rawEye = [
                pose.pos[0] + pose.normal[0] * (0.28 * scaleMul) - pose.fwd[0] * (0.44 * scaleMul),
                pose.pos[1] + pose.normal[1] * (0.28 * scaleMul) - pose.fwd[1] * (0.44 * scaleMul),
                pose.pos[2] + pose.normal[2] * (0.28 * scaleMul) - pose.fwd[2] * (0.44 * scaleMul)
              ];
              droneEyePos = isSkyNow ? rawEye : clampPointInsideRoom(rawEye, 0.16);
              droneTpsLook = [
                pose.pos[0] + pose.fwd[0] * (0.34 * scaleMul) + pose.normal[0] * (0.06 * scaleMul),
                pose.pos[1] + pose.fwd[1] * (0.34 * scaleMul) + pose.normal[1] * (0.06 * scaleMul),
                pose.pos[2] + pose.fwd[2] * (0.34 * scaleMul) + pose.normal[2] * (0.06 * scaleMul)
              ];
              droneTpsUp = pose.normal.slice();
              droneCreaFov = 68.0;
            }
            droneCreaPrevFwd = pose.fwd.slice();
            droneCreaBankRad = 0.0;
            droneCreaShotTimer = 0.0;
            if (activeCamera) {
              activeCamera.targetFov = 68;
              if (smooth) activeCamera.fov = 68;
            }
            updateDroneCamera(0.016);
            if (smooth && prevCamPose) {
              beginAlienCamTransition(prevCamPose, 0.80);
            }
          } else {
            if (smooth && prevCamPose && activeCamera) {
              const targetEye = clampPointInsideRoom([
                pose.pos[0] + pose.normal[0] * (0.48 * droneDistMult) - pose.fwd[0] * (0.34 * droneDistMult),
                pose.pos[1] + pose.normal[1] * (0.48 * droneDistMult) - pose.fwd[1] * (0.34 * droneDistMult),
                pose.pos[2] + pose.normal[2] * (0.48 * droneDistMult) - pose.fwd[2] * (0.34 * droneDistMult)
              ], 0.22);
              droneEyePos = targetEye.slice(0, 3);
              if (Array.isArray(activeCamera.position)) activeCamera.position = targetEye.slice(0, 3);
              if (Array.isArray(activeCamera.pivot)) activeCamera.pivot = targetEye.slice(0, 3);
              if (Array.isArray(activeCamera.targetPivot)) activeCamera.targetPivot = targetEye.slice(0, 3);
            }
            const lookPt = [
              pose.pos[0] + pose.fwd[0] * 0.14 + pose.normal[0] * 0.04,
              pose.pos[1] + pose.fwd[1] * 0.14 + pose.normal[1] * 0.04,
              pose.pos[2] + pose.fwd[2] * 0.14 + pose.normal[2] * 0.04
            ];
            aimCameraAtPoint(lookPt, 68, true, 0.016);
            if (smooth && prevCamPose && activeCamera) {
              activeCamera.yawDeg = activeCamera.targetYawDeg;
              activeCamera.pitchDeg = activeCamera.targetPitchDeg;
              activeCamera.fov = activeCamera.targetFov || 68.0;
              beginAlienCamTransition(prevCamPose, 0.80);
            }
          }
        }
      }

      syncAlienCamUi();
    }

    function findNearestCreatureForCrea(selfPos, scfg, isSkyNow) {
      let best = null;
      let bestDist = Infinity;
      const checkList = [];
      remotePlayers.forEach((p) => checkList.push(p));
      for (let i = 0; i < demoBots.length; i++) checkList.push(demoBots[i]);
      if (euBot) checkList.push(euBot);
      for (let i = 0; i < checkList.length; i++) {
        const oc = checkList[i];
        if (!oc || oc === localPlayer) continue;
        let oPos = null;
        if (params.skinMode === "lizard" && !isSkyNow && oc.lizard) {
          oPos = (oc.lizard.spine && oc.lizard.spine[1]) ? oc.lizard.spine[1].pos : oc.lizard.pos;
        } else {
          const fr = xyToSphereFrame(oc.x, oc.y, scfg);
          oPos = fr.worldPos || fr.pos;
        }
        if (!oPos) continue;
        const d = Math.hypot(oPos[0] - selfPos[0], oPos[1] - selfPos[1], oPos[2] - selfPos[2]);
        if (d < bestDist) {
          bestDist = d;
          best = { c: oc, pos: oPos, dist: d };
        }
      }
      return best;
    }

    function setTacheCamModeInternal(nextMode, smoothTransition) {
      resetLizardStick();
      const prevMode = params.tacheCamMode;
      const targetMode = String(nextMode || "topdown") === "center" ? "center" : "topdown";
      const smooth = Boolean(smoothTransition);
      const prePose = (smooth && prevMode !== targetMode) ? captureLiveCamState() : null;
      if (prePose) {
        alienCamTransition.active = false;
        if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
      }
      params.tacheCamMode = targetMode;
      if (params.tacheHideDragArchi && isTacheForm(localPlayer) && !params.dragSteer) {
        params.dragSteer = true;
      }
      focusZoomLevel = 1;
      focusNeedsResetToClose = true;
      lastFocusFov = -1.0;
      resetTacheLoupeUserView(true);
      tacheCamDist = TACHE_TOPDOWN_DISTS[1] * getTacheCamScaleK();
      updateCameraLockFlags();
      const tc = ensureTacheState(localPlayer, false);
      if (params.tacheCamMode === "center") {
        camMorphTransition.active = false;
        clearDronePoseOverride();
        droneEyePos = null;
        tacheCamUp = null;
        prevTacheCamDir = null;
        isCameraCentered = true;
        applyBakedWallsState(false);
        refreshCameraEyeAlignment();
        aimCameraAtPoint(tc.smoothCenter, TACHE_CENTER_FOVS[focusZoomLevel], true, 0.016);
        if (prePose && activeCamera) {
          activeCamera.yawDeg = activeCamera.targetYawDeg;
          activeCamera.pitchDeg = activeCamera.targetPitchDeg;
          activeCamera.fov = activeCamera.targetFov || TACHE_CENTER_FOVS[focusZoomLevel];
          beginAlienCamTransition(prePose, 0.80);
        }
      } else {
        applyBakedWallsState(true);
        isCameraCentered = true;
        if (prePose) {
          droneEyePos = null;
          droneTpsLook = null;
          tacheCamUp = null;
          prevTacheCamDir = null;
        }
        if (activeCamera) {
          activeCamera.targetFov = TACHE_TOPDOWN_FOVS[focusZoomLevel];
          if (prePose) activeCamera.fov = TACHE_TOPDOWN_FOVS[focusZoomLevel];
        }
        updateDroneCamera(0.016);
        if (prePose) {
          beginAlienCamTransition(prePose, 0.80);
        }
      }
      syncCameraSmoothModeKey();
      syncAlienCamUi();
    }

    function setPaperCamModeInternal(nextMode, smoothTransition) {
      const prevMode = params.paperCamMode;
      const targetMode = String(nextMode || "topdown") === "center" ? "center" : "topdown";
      const smooth = Boolean(smoothTransition);
      const prePose = (smooth && prevMode !== targetMode) ? captureLiveCamState() : null;
      if (prePose) {
        alienCamTransition.active = false;
        if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
      }
      params.paperCamMode = targetMode;
      focusZoomLevel = 1;
      focusNeedsResetToClose = true;
      lastFocusFov = -1.0;
      resetTacheLoupeUserView(true);
      tacheCamDist = TACHE_TOPDOWN_DISTS[1] * getPaperCamScaleK();
      updateCameraLockFlags();
      const pp = ensurePaperState(localPlayer, false);
      if (params.paperCamMode === "center") {
        camMorphTransition.active = false;
        clearDronePoseOverride();
        droneEyePos = null;
        tacheCamUp = null;
        prevTacheCamDir = null;
        isCameraCentered = true;
        applyBakedWallsState(false);
        refreshCameraEyeAlignment();
        aimCameraAtPoint(pp.smoothCenter, TACHE_CENTER_FOVS[focusZoomLevel], true, 0.016);
        if (prePose && activeCamera) {
          activeCamera.yawDeg = activeCamera.targetYawDeg;
          activeCamera.pitchDeg = activeCamera.targetPitchDeg;
          activeCamera.fov = activeCamera.targetFov || TACHE_CENTER_FOVS[focusZoomLevel];
          beginAlienCamTransition(prePose, 0.80);
        }
      } else {
        applyBakedWallsState(true);
        isCameraCentered = true;
        if (prePose) {
          droneEyePos = null;
          droneTpsLook = null;
          tacheCamUp = null;
          prevTacheCamDir = null;
        }
        if (activeCamera) {
          activeCamera.targetFov = TACHE_TOPDOWN_FOVS[focusZoomLevel];
          if (prePose) activeCamera.fov = TACHE_TOPDOWN_FOVS[focusZoomLevel];
        }
        updateDroneCamera(0.016);
        if (prePose) {
          beginAlienCamTransition(prePose, 0.80);
        }
      }
      syncCameraSmoothModeKey();
      syncAlienCamUi();
    }

    function setTadpoleCamModeInternal(nextMode, smoothTransition) {
      resetLizardStick();
      const prevMode = params.tadpoleCamMode;
      const targetMode = String(nextMode || "center") === "topdown" ? "topdown" : "center";
      const smooth = Boolean(smoothTransition);
      const prePose = (smooth && prevMode !== targetMode) ? captureLiveCamState() : null;
      if (prePose) {
        alienCamTransition.active = false;
        if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
          activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
        }
      }
      params.tadpoleCamMode = targetMode;
      focusZoomLevel = 1;
      focusNeedsResetToClose = true;
      lastFocusFov = -1.0;
      resetTacheLoupeUserView(true);
      tacheCamDist = TADPOLE_TOPDOWN_DISTS[1] * getTadpoleCamScaleK();
      updateCameraLockFlags();
      const tp = ensureTadpoleState(localPlayer, false);
      if (params.tadpoleCamMode === "center") {
        camMorphTransition.active = false;
        clearDronePoseOverride();
        droneEyePos = null;
        tacheCamUp = null;
        prevTacheCamDir = null;
        isCameraCentered = true;
        applyBakedWallsState(false);
        refreshCameraEyeAlignment();
        aimCameraAtPoint(tp.smoothCenter, TADPOLE_CENTER_FOVS[focusZoomLevel], true, 0.016);
        if (prePose && activeCamera) {
          activeCamera.yawDeg = activeCamera.targetYawDeg;
          activeCamera.pitchDeg = activeCamera.targetPitchDeg;
          activeCamera.fov = activeCamera.targetFov || TADPOLE_CENTER_FOVS[focusZoomLevel];
          beginAlienCamTransition(prePose, 0.80);
        }
      } else {
        applyBakedWallsState(true);
        isCameraCentered = true;
        if (prePose) {
          droneEyePos = null;
          droneTpsLook = null;
          tacheCamUp = null;
          prevTacheCamDir = null;
        }
        if (activeCamera) {
          activeCamera.targetFov = TADPOLE_TOPDOWN_FOVS[focusZoomLevel];
          if (prePose) activeCamera.fov = TADPOLE_TOPDOWN_FOVS[focusZoomLevel];
        }
        updateDroneCamera(0.016);
        if (prePose) {
          beginAlienCamTransition(prePose, 0.80);
        }
      }
      syncCameraSmoothModeKey();
      syncAlienCamUi();
    }

    function updateDroneCamera(dt) {
      if (!activeCamera) return;
      syncCameraSmoothModeKey();
      const mode = params.cameraMode;
      const pteroActive = isPteroForm(localPlayer);
      const tacheActive = isTacheForm(localPlayer);
      const paperActive = isPaperForm(localPlayer);
      const tadpoleActive = isTadpoleForm(localPlayer);
      if (!spriteFocus.active && !camMorphTransition.active && !pteroActive && !tacheActive && !paperActive && !tadpoleActive && mode !== "drone" && mode !== "drone_tps" && mode !== "drone_crea" && mode !== "drone_look") return;

      // 0a. Raccord caméra Bézier C² sans couture vers / depuis un Sprite 3D cliqué
      if (spriteFocus.active) {
        spriteFocus.elapsed += dt;
        const applyCamPose = (eye, dirIn, upIn, fov) => {
          const dir = vNorm(dirIn || [0, 0, -1]);
          const projUp = projectToPlane(upIn || [0, 1, 0], dir);
          const up = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? vNorm(projUp) : buildAnyTangent(dir);
          droneEyePos = eye.slice();
          droneTpsLook = vAddScaled(eye, dir, 0.8);
          droneTpsUp = up.slice();
          if (Array.isArray(activeCamera.position)) {
            activeCamera.position[0] = eye[0]; activeCamera.position[1] = eye[1]; activeCamera.position[2] = eye[2];
          }
          if (Array.isArray(activeCamera.pivot)) {
            activeCamera.pivot[0] = eye[0]; activeCamera.pivot[1] = eye[1]; activeCamera.pivot[2] = eye[2];
          }
          if (Array.isArray(activeCamera.targetPivot)) {
            activeCamera.targetPivot[0] = eye[0]; activeCamera.targetPivot[1] = eye[1]; activeCamera.targetPivot[2] = eye[2];
          }
          activeCamera.orbitDistance = 0.0;
          activeCamera.targetOrbitDistance = 0.0;
          activeCamera.fov = fov;
          activeCamera.targetFov = fov;
          activeCamera._poseOverride = { position: eye.slice(), direction: dir, up };
          const yDeg = (Math.atan2(-dir[0], -dir[2]) * 180.0) / Math.PI;
          const pDeg = clamp((Math.asin(clamp(dir[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
          activeCamera.yawDeg = yDeg; activeCamera.targetYawDeg = yDeg;
          activeCamera.pitchDeg = pDeg; activeCamera.targetPitchDeg = pDeg;
        };
        if (spriteFocus.mode === "to_sprite") {
          const raw = clamp(spriteFocus.elapsed / Math.max(0.2, spriteFocus.duration), 0.0, 1.0);
          const u = smootherstep01(raw);
          const inv = 1.0 - u;
          const eye = [
            inv * inv * spriteFocus.fromEye[0] + 2 * inv * u * spriteFocus.ctrlEye[0] + u * u * spriteFocus.toEye[0],
            inv * inv * spriteFocus.fromEye[1] + 2 * inv * u * spriteFocus.ctrlEye[1] + u * u * spriteFocus.toEye[1],
            inv * inv * spriteFocus.fromEye[2] + 2 * inv * u * spriteFocus.ctrlEye[2] + u * u * spriteFocus.toEye[2]
          ];
          const curDir = slerpUnitVec3(spriteFocus.fromDir, spriteFocus.toDir, u);
          const curUp = slerpUnitVec3(spriteFocus.fromUp, spriteFocus.toUp, u);
          const fov = spriteFocus.fromFov * inv + spriteFocus.toFov * u;
          applyCamPose(clampPointInsideRoom(eye, 0.14), curDir, curUp, fov);
          if (raw >= 1.0) {
            spriteFocus.mode = "hold_sprite";
            spriteFocus.holdElapsed = 0.0;
            if (spriteFocus.pendingMiniGame) {
              spriteFocus.pendingMiniGame = false;
              launchFmMiniGame();
            }
            if (spriteFocus.pendingPaperModal) {
              spriteFocus.pendingPaperModal = false;
              openPaperCutoutModal({ fromSprite: true });
              spriteFocus.waitingPaperModal = paperModalOpen;
            }
          }
          return;
        }
        if (spriteFocus.mode === "hold_sprite") {
          spriteFocus.holdElapsed += dt;
          applyCamPose(spriteFocus.toEye, spriteFocus.toDir, spriteFocus.toUp, spriteFocus.toFov);
          let miniGameStillOpen = false;
          let justClosedInteractive = false;
          if (spriteFocus.waitingMiniGameClose) {
            const host = (typeof window !== "undefined" && window.H2MiniGameHost) ? window.H2MiniGameHost : null;
            const reg = (typeof window !== "undefined" && window.H2Registry) ? window.H2Registry : null;
            const activeGameId = spriteFocus.miniGameId || params.miniGameId || "accordCarillon";
            if (host && typeof host.isAnyActive === "function") {
              miniGameStillOpen = Boolean(host.isAnyActive());
            } else {
              const mg = reg && typeof reg.get === "function" ? reg.get(activeGameId) : null;
              miniGameStillOpen = Boolean(mg && typeof mg.isEnabled === "function" && mg.isEnabled());
            }
            if (!miniGameStillOpen) {
              spriteFocus.waitingMiniGameClose = false;
              justClosedInteractive = true;
              if (spriteFocus.autoEnabledMiniGameId && reg && typeof reg.setModuleEnabled === "function") {
                reg.setModuleEnabled(spriteFocus.autoEnabledMiniGameId, false);
              }
              spriteFocus.autoEnabledMiniGameId = "";
            }
          }
          if (spriteFocus.waitingPaperModal && !paperModalOpen) {
            spriteFocus.waitingPaperModal = false;
            justClosedInteractive = true;
          }
          const readyToReturn = !miniGameStillOpen && !spriteFocus.waitingPaperModal && (
            justClosedInteractive ||
            spriteFocus.hasModalOrGame ||
            spriteFocus.holdElapsed >= 1.15
          );
          if (readyToReturn) {
            const prePose = {
              eye: spriteFocus.toEye.slice(0, 3),
              dir: spriteFocus.toDir.slice(0, 3),
              up: spriteFocus.toUp.slice(0, 3),
              fov: spriteFocus.toFov
            };
            const restoreFov = Number(spriteFocus.savedFov) || 62.0;
            const savedCenter = Array.isArray(spriteFocus.savedCenterPos) ? spriteFocus.savedCenterPos.slice(0, 3) : [0, 0.6, 0];
            spriteFocus.active = false;
            spriteFocus.mode = "none";
            spriteFocus.hasModalOrGame = false;
            camMorphTransition.active = false;

            // Pré-positionner la caméra sous-jacente à sa pose cible exacte pour un fondu C² sans couture
            activeCamera.fov = restoreFov;
            activeCamera.targetFov = restoreFov;
            activeCamera._poseOverride = null;
            if (isCenterModeActiveForCamTransition()) {
              clearDronePoseOverride();
              if (Array.isArray(activeCamera.position)) {
                activeCamera.position[0] = savedCenter[0];
                activeCamera.position[1] = savedCenter[1];
                activeCamera.position[2] = savedCenter[2];
              }
              if (Array.isArray(activeCamera.pivot)) {
                activeCamera.pivot[0] = savedCenter[0];
                activeCamera.pivot[1] = savedCenter[1];
                activeCamera.pivot[2] = savedCenter[2];
              }
              if (Array.isArray(activeCamera.targetPivot)) {
                activeCamera.targetPivot[0] = savedCenter[0];
                activeCamera.targetPivot[1] = savedCenter[1];
                activeCamera.targetPivot[2] = savedCenter[2];
              }
              activeCamera.orbitDistance = 0.0;
              activeCamera.targetOrbitDistance = 0.0;
              activeCamera.yawDeg = activeCamera.targetYawDeg = Number(spriteFocus.savedYawDeg) || 0.0;
              activeCamera.pitchDeg = activeCamera.targetPitchDeg = Number(spriteFocus.savedPitchDeg) || 0.0;
              refreshCameraEyeAlignment();
            } else if (!isPteroForm(localPlayer) && !isTacheForm(localPlayer) && !isPaperForm(localPlayer) && !isTadpoleForm(localPlayer)) {
              const scfgRet = getSkyConfig();
              const steady = computeSteadyDronePose(scfgRet, params.cameraMode, getDroneAnchorPose(scfgRet));
              droneEyePos = steady.eye.slice(0, 3);
              droneTpsLook = steady.look.slice(0, 3);
              droneTpsUp = steady.up.slice(0, 3);
              droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
              droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
              droneAutoLookPos = null;
              droneAutoLookVel[0] = 0; droneAutoLookVel[1] = 0; droneAutoLookVel[2] = 0;
            } else {
              droneEyePos = null;
              droneTpsLook = null;
              droneTpsUp = null;
              tacheCamUp = null;
              prevTacheCamDir = null;
            }
            const retDist = Math.hypot(
              savedCenter[0] - prePose.eye[0],
              savedCenter[1] - prePose.eye[1],
              savedCenter[2] - prePose.eye[2]
            );
            const retDur = clamp(0.85 + retDist * 0.22, 0.85, 1.30);
            beginAlienCamTransition(prePose, retDur);
          }
          return;
        }
      }

      // 0b. Caméra vol libre TPS / Ciné / FPV / Centrale quand le joueur local est en Ptéromouche
      if (isPteroForm(localPlayer)) {
        const pt = ensurePteroState(localPlayer, false);
        if (params.pteroFlightMode === "center") {
          clearDronePoseOverride();
          isCameraCentered = true;
          refreshCameraEyeAlignment();
          aimCameraAtPoint(pt.pos, null, false, dt);
          return;
        }
        const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.65);
        let rightVec = vCross(fwd, [0, 1, 0]);
        if (Math.hypot(rightVec[0], rightVec[1], rightVec[2]) < 1e-4) rightVec = [1, 0, 0];
        else rightVec = vNorm(rightVec);

        const viewM = params.pteroViewMode || "tps";
        let desiredEye;
        let desiredLook;
        if (viewM === "fpv") {
          desiredEye = clampPointInsideRoom([
            pt.pos[0] + fwd[0] * 0.06,
            pt.pos[1] + 0.03,
            pt.pos[2] + fwd[2] * 0.06
          ], 0.12);
          desiredLook = [
            desiredEye[0] + fwd[0] * 0.8,
            desiredEye[1] + fwd[1] * 0.8,
            desiredEye[2] + fwd[2] * 0.8
          ];
        } else {
          const isCine = viewM === "tps_cine";
          // Constantes alignées au millimètre sur computeFlightCameraPose de h2_mouche_pterodactyle.js
          const backDist = (isCine ? 0.52 : 0.42) * (focusZoomLevel === 0 ? 0.85 : (focusZoomLevel === 2 ? 1.35 : 1.0));
          const upOff = isCine ? 0.13 : 0.10;
          const sideOff = isCine ? Math.sin(simTime * 0.55) * 0.14 : 0.0;
          desiredEye = clampPointInsideRoom([
            pt.pos[0] - fwd[0] * backDist + rightVec[0] * sideOff,
            pt.pos[1] - fwd[1] * (backDist * 0.65) + upOff,
            pt.pos[2] - fwd[2] * backDist + rightVec[2] * sideOff
          ], 0.14);
          // Garantir une distance mini caméra <-> ptéromouche pour qu'elle reste toujours visible devant l'objectif
          const eyeToPt = vSub(pt.pos, desiredEye);
          const eyeDist = Math.hypot(eyeToPt[0], eyeToPt[1], eyeToPt[2]);
          if (eyeDist < 0.24) {
            const toCenter = vSub([0, 0.64, 0], pt.pos);
            const cLen = Math.hypot(toCenter[0], toCenter[1], toCenter[2]);
            const fallbackDir = cLen > 0.05 ? [toCenter[0] / cLen, toCenter[1] / cLen, toCenter[2] / cLen] : rightVec;
            desiredEye = clampPointInsideRoom([
              pt.pos[0] + fallbackDir[0] * 0.36,
              clamp(pt.pos[1] + 0.10, 0.18, 1.2),
              pt.pos[2] + fallbackDir[2] * 0.36
            ], 0.14);
          }
          desiredLook = [
            pt.pos[0] + fwd[0] * 0.65,
            pt.pos[1] + fwd[1] * 0.65 + 0.01,
            pt.pos[2] + fwd[2] * 0.65
          ];
        }
        const targetFov = viewM === "fpv" ? 82.0 : 78.0;

        if (camMorphTransition.active) {
          const lm = localPlayer.morph && localPlayer.morph.active ? localPlayer.morph : null;
          if (lm) {
            camMorphTransition.elapsed = lm.elapsed;
            camMorphTransition.duration = lm.duration;
          } else {
            camMorphTransition.elapsed += dt;
          }
          const raw = clamp(camMorphTransition.elapsed / Math.max(0.2, camMorphTransition.duration), 0.0, 1.0);
          const u = smootherstep01(raw);
          const inv = 1.0 - u;
          // Pendant la métamorphose Lézard -> Ptéromouche, viser d'abord la nuée de polygones (pt.pos)
          // puis glisser en douceur vers le point de visée TPS exact (+0.65 devant) dans le dernier quart
          const aimBlend = smootherstep01((raw - 0.65) / 0.35);
          const morphTargetLook = [
            pt.pos[0] * (1.0 - aimBlend) + desiredLook[0] * aimBlend,
            pt.pos[1] * (1.0 - aimBlend) + desiredLook[1] * aimBlend,
            pt.pos[2] * (1.0 - aimBlend) + desiredLook[2] * aimBlend
          ];
          const finalEndPos = (lm && lm.endPos) ? lm.endPos : pt.pos;
          const endEyeExact = clampPointInsideRoom([
            finalEndPos[0] - fwd[0] * 0.42,
            finalEndPos[1] - fwd[1] * (0.42 * 0.65) + 0.10,
            finalEndPos[2] - fwd[2] * 0.42
          ], 0.14);
          droneEyePos = clampPointInsideRoom([
            inv * inv * camMorphTransition.fromEye[0] + 2 * inv * u * camMorphTransition.ctrlEye[0] + u * u * endEyeExact[0],
            inv * inv * camMorphTransition.fromEye[1] + 2 * inv * u * camMorphTransition.ctrlEye[1] + u * u * endEyeExact[1],
            inv * inv * camMorphTransition.fromEye[2] + 2 * inv * u * camMorphTransition.ctrlEye[2] + u * u * endEyeExact[2]
          ], 0.14);
          droneTpsLook = [
            camMorphTransition.fromLook[0] * inv + morphTargetLook[0] * u,
            camMorphTransition.fromLook[1] * inv + morphTargetLook[1] * u,
            camMorphTransition.fromLook[2] * inv + morphTargetLook[2] * u
          ];
          droneTpsUp = vNorm([
            camMorphTransition.fromUp[0] * inv,
            camMorphTransition.fromUp[1] * inv + u,
            camMorphTransition.fromUp[2] * inv
          ]);
          const f = camMorphTransition.fromFov * inv + targetFov * u;
          activeCamera.fov = f;
          activeCamera.targetFov = f;
          if (!lm && raw >= 1.0) camMorphTransition.active = false;
        } else {
          const aPos = 1.0 - Math.exp(-Math.max(0.004, dt) * 6.5);
          const aLook = 1.0 - Math.exp(-Math.max(0.004, dt) * 8.5);
          if (!droneEyePos) droneEyePos = desiredEye.slice();
          else {
            droneEyePos[0] += (desiredEye[0] - droneEyePos[0]) * aPos;
            droneEyePos[1] += (desiredEye[1] - droneEyePos[1]) * aPos;
            droneEyePos[2] += (desiredEye[2] - droneEyePos[2]) * aPos;
          }
          if (!droneTpsLook) droneTpsLook = desiredLook.slice();
          else {
            droneTpsLook[0] += (desiredLook[0] - droneTpsLook[0]) * aLook;
            droneTpsLook[1] += (desiredLook[1] - droneTpsLook[1]) * aLook;
            droneTpsLook[2] += (desiredLook[2] - droneTpsLook[2]) * aLook;
          }
          droneTpsUp = [0, 1, 0];
          const curF = Number(activeCamera.fov) || 74.0;
          const nextF = curF + (targetFov - curF) * (1.0 - Math.exp(-dt * 4.5));
          activeCamera.fov = nextF;
          activeCamera.targetFov = nextF;
        }

        const dir = vNorm(vSub(droneTpsLook, droneEyePos));
        const right = vNorm(vCross(dir, droneTpsUp));
        const bankRad = (pt.rollDeg * 0.25 * Math.PI) / 180.0;
        const finalUp = vNorm([
          droneTpsUp[0] * Math.cos(bankRad) + right[0] * Math.sin(bankRad),
          droneTpsUp[1] * Math.cos(bankRad) + right[1] * Math.sin(bankRad),
          droneTpsUp[2] * Math.cos(bankRad) + right[2] * Math.sin(bankRad)
        ]);
        if (Array.isArray(activeCamera.position)) {
          activeCamera.position[0] = droneEyePos[0]; activeCamera.position[1] = droneEyePos[1]; activeCamera.position[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.pivot)) {
          activeCamera.pivot[0] = droneEyePos[0]; activeCamera.pivot[1] = droneEyePos[1]; activeCamera.pivot[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.targetPivot)) {
          activeCamera.targetPivot[0] = droneEyePos[0]; activeCamera.targetPivot[1] = droneEyePos[1]; activeCamera.targetPivot[2] = droneEyePos[2];
        }
        activeCamera.orbitDistance = 0.0;
        activeCamera.targetOrbitDistance = 0.0;
        activeCamera._poseOverride = { position: droneEyePos.slice(), direction: dir, up: finalUp };
        const yDeg = (Math.atan2(-dir[0], -dir[2]) * 180.0) / Math.PI;
        const pDeg = clamp((Math.asin(clamp(dir[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
        activeCamera.yawDeg = yDeg; activeCamera.targetYawDeg = yDeg;
        activeCamera.pitchDeg = pDeg; activeCamera.targetPitchDeg = pDeg;
        return;
      }

      // 0c. Caméra La Tache / Coupage Papier / Têtard Doodle : Top-Down orthogonale multi-plans ou Caméra Centrale zoomée
      if (tacheActive || paperActive || tadpoleActive) {
        const flatEnt = paperActive ? ensurePaperState(localPlayer, false) : (tadpoleActive ? ensureTadpoleState(localPlayer, false) : ensureTacheState(localPlayer, false));
        const lz = ensureLizardState(localPlayer, false);
        const camModeFlat = paperActive ? params.paperCamMode : (tadpoleActive ? params.tadpoleCamMode : params.tacheCamMode);
        const camScaleK = paperActive ? getPaperCamScaleK() : (tadpoleActive ? getTadpoleCamScaleK() : getTacheCamScaleK());
        const useBakedInCenter = false;
        if (camModeFlat === "center") {
          if (camMorphTransition.active) {
            const lmTcC = localPlayer.morph && localPlayer.morph.active ? localPlayer.morph : null;
            if (lmTcC) {
              camMorphTransition.elapsed = lmTcC.elapsed;
              camMorphTransition.duration = lmTcC.duration;
            } else {
              camMorphTransition.elapsed += dt;
            }
            const rawC = clamp(camMorphTransition.elapsed / Math.max(0.2, camMorphTransition.duration), 0.0, 1.0);
            const uC = smootherstep01(rawC);
            const invC = 1.0 - uC;
            const scfgC = getSkyConfig();
            const skyCtrC = (scfgC && Array.isArray(scfgC.skyCenter)) ? scfgC.skyCenter : [0, 0.6, 0];
            const liveLookC = flatEnt.smoothCenter.slice();
            const swarmLookC = (lmTcC && lmTcC.startPos)
              ? [
                  lmTcC.startPos[0] * invC + liveLookC[0] * uC,
                  lmTcC.startPos[1] * invC + liveLookC[1] * uC,
                  lmTcC.startPos[2] * invC + liveLookC[2] * uC
                ]
              : liveLookC;
            droneEyePos = clampPointInsideRoom([
              invC * invC * camMorphTransition.fromEye[0] + 2 * invC * uC * camMorphTransition.ctrlEye[0] + uC * uC * skyCtrC[0],
              invC * invC * camMorphTransition.fromEye[1] + 2 * invC * uC * camMorphTransition.ctrlEye[1] + uC * uC * skyCtrC[1],
              invC * invC * camMorphTransition.fromEye[2] + 2 * invC * uC * camMorphTransition.ctrlEye[2] + uC * uC * skyCtrC[2]
            ], 0.10);
            droneTpsLook = [
              camMorphTransition.fromLook[0] * invC + swarmLookC[0] * uC,
              camMorphTransition.fromLook[1] * invC + swarmLookC[1] * uC,
              camMorphTransition.fromLook[2] * invC + swarmLookC[2] * uC
            ];
            droneTpsUp = slerpUnitVec3(camMorphTransition.fromUp, [0, 1, 0], uC);
            const centerFovArr = tadpoleActive ? TADPOLE_CENTER_FOVS : TACHE_CENTER_FOVS;
            const targetFovC = centerFovArr[focusZoomLevel] || centerFovArr[1];
            const fC = camMorphTransition.fromFov * invC + targetFovC * uC;
            activeCamera.fov = fC;
            activeCamera.targetFov = fC;
            const rawDirC = vSub(droneTpsLook, droneEyePos);
            const dirLenC = Math.hypot(rawDirC[0], rawDirC[1], rawDirC[2]);
            const dirC = dirLenC > 1e-5 ? [rawDirC[0] / dirLenC, rawDirC[1] / dirLenC, rawDirC[2] / dirLenC] : [0, 0, -1];
            let upOrthoC = projectToPlane(droneTpsUp, dirC);
            const upLenC = Math.hypot(upOrthoC[0], upOrthoC[1], upOrthoC[2]);
            const finalUpC = upLenC > 1e-4 ? [upOrthoC[0] / upLenC, upOrthoC[1] / upLenC, upOrthoC[2] / upLenC] : [0, 1, 0];
            if (Array.isArray(activeCamera.position)) {
              activeCamera.position[0] = droneEyePos[0]; activeCamera.position[1] = droneEyePos[1]; activeCamera.position[2] = droneEyePos[2];
            }
            if (Array.isArray(activeCamera.pivot)) {
              activeCamera.pivot[0] = droneEyePos[0]; activeCamera.pivot[1] = droneEyePos[1]; activeCamera.pivot[2] = droneEyePos[2];
            }
            if (Array.isArray(activeCamera.targetPivot)) {
              activeCamera.targetPivot[0] = droneEyePos[0]; activeCamera.targetPivot[1] = droneEyePos[1]; activeCamera.targetPivot[2] = droneEyePos[2];
            }
            activeCamera.orbitDistance = 0.0;
            activeCamera.targetOrbitDistance = 0.0;
            activeCamera._poseOverride = { position: droneEyePos.slice(), direction: dirC, up: finalUpC };
            const yDegC = (Math.atan2(-dirC[0], -dirC[2]) * 180.0) / Math.PI;
            const pDegC = clamp((Math.asin(clamp(dirC[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
            activeCamera.yawDeg = yDegC; activeCamera.targetYawDeg = yDegC;
            activeCamera.pitchDeg = pDegC; activeCamera.targetPitchDeg = pDegC;
            if (!lmTcC && rawC >= 1.0) {
              camMorphTransition.active = false;
              clearDronePoseOverride();
              applyBakedWallsState(useBakedInCenter);
              refreshCameraEyeAlignment();
            }
            return;
          }
          clearDronePoseOverride();
          applyBakedWallsState(useBakedInCenter);
          refreshCameraEyeAlignment();
          if ((tacheActive || tadpoleActive) && !isSleeping && !portalChoirMode) {
            // Amibe / Têtard en caméra centrale : caméra 100% libre, la créature rampe vers le centre de la vue (avec petite zone morte)
            const poseGaze = typeof activeCamera.getEffectivePose === "function"
              ? activeCamera.getEffectivePose()
              : {
                  position: activeCamera.position ? activeCamera.position.slice(0, 3) : [0, 0.6, 0],
                  direction: typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : [0, 0, -1]
                };
            const gazeEye = poseGaze && Array.isArray(poseGaze.position) ? poseGaze.position : [0, 0.6, 0];
            const gazeDir = vNorm((poseGaze && Array.isArray(poseGaze.direction)) ? poseGaze.direction : [0, 0, -1]);
            const gazeHit = raycastActiveScene(gazeEye, gazeDir, 25.0, false, false);
            if (gazeHit && gazeHit.hit) {
              const hitPt = gazeHit.kind === "mesh" ? gazeHit.point.slice() : clampInsidePlanes(gazeHit.point, planes);
              const curRef = (flatEnt && Array.isArray(flatEnt.smoothCenter)) ? flatEnt.smoothCenter : lz.pos;
              const dGaze = Math.hypot(hitPt[0] - curRef[0], hitPt[1] - curRef[1], hitPt[2] - curRef[2]);
              if (dGaze > 0.035) {
                const hitWallIdx = clamp(gazeHit.wallIdx | 0, 0, Math.max(0, planes.length - 1));
                const hitNorm = gazeHit.normal ? gazeHit.normal.slice() : planes[hitWallIdx].normal.slice();
                const scfgG = getSkyConfig();
                const wpG = surfacePointToXY(hitPt, [0, 0, -1], scfgG, false);
                const prevGoal = lz.clickGoalPos;
                const goalMoved = !prevGoal || Math.hypot(hitPt[0] - prevGoal[0], hitPt[1] - prevGoal[1], hitPt[2] - prevGoal[2]) > 0.025;
                localPlayer.targetX = wrapX(wpG.x);
                localPlayer.targetY = clampY(wpG.y);
                lz.clickGoalPos = hitPt;
                lz.clickGoalNormal = hitNorm;
                lz.clickGoalWallIdx = hitWallIdx;
                lz.hasGoal = true;
                lz.goalElapsed = 0.0;
                lz.goalStallTime = 0.0;
                if (goalMoved) lz.goalBestDist = Infinity;
                lz.lastTargetX = localPlayer.targetX;
                lz.lastTargetY = localPlayer.targetY;
              } else {
                lz.hasGoal = false;
                lz.goalElapsed = 0.0;
                lz.goalStallTime = 0.0;
                lz.goalBestDist = Infinity;
              }
            }
          } else if (isCameraCentered && params.autoFollowCamera !== false && !(isFreeLookCenterCamMode() && activePointers.size > 0)) {
            aimCameraAtPoint(flatEnt.smoothCenter, null, false, dt);
          }
          return;
        }
        applyBakedWallsState(true);
        const tdDistArr = tadpoleActive ? TADPOLE_TOPDOWN_DISTS : TACHE_TOPDOWN_DISTS;
        const tdFovArr = tadpoleActive ? TADPOLE_TOPDOWN_FOVS : TACHE_TOPDOWN_FOVS;
        const baseDist = (tdDistArr[focusZoomLevel] || tdDistArr[1]) * camScaleK;
        const baseFov = tdFovArr[focusZoomLevel] || tdFovArr[1];
        const targetDist = clamp(baseDist * tacheUserZoomMul, 0.24 * camScaleK, (tadpoleActive ? 2.15 : 1.85) * camScaleK);
        const targetFov = clamp(baseFov * Math.pow(tacheUserZoomMul, 0.35), 34.0, tadpoleActive ? 122.0 : 104.0);
        const aZoom = 1.0 - Math.exp(-Math.max(0.004, dt) * 8.0);
        const aOrb = 1.0 - Math.exp(-Math.max(0.004, dt) * 10.0);
        tacheCamDist += (targetDist - tacheCamDist) * aZoom;
        const isUserRotatingLoupe = Boolean(
          tacheCamDrag.active ||
          activePointers.size >= 2 ||
          (ptrDragged && !ptrDragSteerActive)
        );
        if (!isUserRotatingLoupe && (Math.abs(tacheOrbitTargetX) > 1e-5 || Math.abs(tacheOrbitTargetY) > 1e-5)) {
          const smValTc = (activeCamera && typeof activeCamera.getSmoothForMode === "function")
            ? activeCamera.getSmoothForMode("tache_topdown")
            : 0.75;
          const returnRate = 18.0 * Math.exp(-2.55 * clamp(smValTc, 0.0, 1.5)) + 0.45;
          const decay = Math.exp(-Math.max(0.004, dt) * returnRate);
          tacheOrbitTargetX *= decay;
          tacheOrbitTargetY *= decay;
          if (Math.hypot(tacheOrbitTargetX, tacheOrbitTargetY) < 1e-4) {
            tacheOrbitTargetX = 0.0;
            tacheOrbitTargetY = 0.0;
          }
        }
        tacheOrbitX += (tacheOrbitTargetX - tacheOrbitX) * aOrb;
        tacheOrbitY += (tacheOrbitTargetY - tacheOrbitY) * aOrb;

        const sn = vNorm(flatEnt.smoothNormal);
        const baseDir = [-sn[0], -sn[1], -sn[2]];
        if (!tacheCamUp || !prevTacheCamDir) {
          let initUp = projectToPlane([0, 1, 0], baseDir);
          if (Math.hypot(initUp[0], initUp[1], initUp[2]) < 1e-3 && camMorphTransition.active) {
            initUp = projectToPlane(camMorphTransition.fromUp, baseDir);
            if (Math.hypot(initUp[0], initUp[1], initUp[2]) < 1e-3) {
              initUp = projectToPlane(vSub(camMorphTransition.fromLook, camMorphTransition.fromEye), baseDir);
            }
          }
          if (Math.hypot(initUp[0], initUp[1], initUp[2]) < 1e-3) {
            initUp = projectToPlane(lz.forward || [0, 0, -1], baseDir);
          }
          tacheCamUp = Math.hypot(initUp[0], initUp[1], initUp[2]) > 1e-4 ? vNorm(initUp) : [0, 0, -1];
          prevTacheCamDir = baseDir.slice();
        } else {
          tacheCamUp = rotMinVec(tacheCamUp, prevTacheCamDir, baseDir);
          let orthoUp = projectToPlane(tacheCamUp, baseDir);
          if (Math.hypot(orthoUp[0], orthoUp[1], orthoUp[2]) < 1e-4) {
            orthoUp = buildAnyTangent(baseDir);
          }
          tacheCamUp = vNorm(orthoUp);
          const horiz = 1.0 - Math.abs(vDot(baseDir, [0, 1, 0]));
          if (horiz > 0.25) {
            const worldUpProj = projectToPlane([0, 1, 0], baseDir);
            const wLen = Math.hypot(worldUpProj[0], worldUpProj[1], worldUpProj[2]);
            if (wLen > 1e-4) {
              const wUpN = [worldUpProj[0] / wLen, worldUpProj[1] / wLen, worldUpProj[2] / wLen];
              if (vDot(tacheCamUp, wUpN) > -0.15) {
                const upBlend = 1.0 - Math.exp(-Math.max(0.004, dt) * 2.8 * horiz);
                tacheCamUp = vNorm([
                  tacheCamUp[0] + (wUpN[0] - tacheCamUp[0]) * upBlend,
                  tacheCamUp[1] + (wUpN[1] - tacheCamUp[1]) * upBlend,
                  tacheCamUp[2] + (wUpN[2] - tacheCamUp[2]) * upBlend
                ]);
              }
            }
          }
          prevTacheCamDir = baseDir.slice();
        }

        const rawRight = vCross(baseDir, tacheCamUp);
        const rLen = Math.hypot(rawRight[0], rawRight[1], rawRight[2]);
        const baseRight = rLen > 1e-4 ? [rawRight[0] / rLen, rawRight[1] / rLen, rawRight[2] / rLen] : buildAnyTangent(sn);
        const orbAng = Math.hypot(tacheOrbitX, tacheOrbitY);
        let eyeDir = sn;
        if (orbAng > 1e-4) {
          const sinA = Math.sin(orbAng) / orbAng;
          const cosA = Math.cos(orbAng);
          eyeDir = vNorm([
            sn[0] * cosA + (baseRight[0] * tacheOrbitX + tacheCamUp[0] * tacheOrbitY) * sinA,
            sn[1] * cosA + (baseRight[1] * tacheOrbitX + tacheCamUp[1] * tacheOrbitY) * sinA,
            sn[2] * cosA + (baseRight[2] * tacheOrbitX + tacheCamUp[2] * tacheOrbitY) * sinA
          ]);
        }
        const desiredLook = flatEnt.smoothCenter.slice();
        const desiredEye = clampPointInsideRoom(vAddScaled(desiredLook, eyeDir, tacheCamDist), 0.10);
        const rawDesiredDir = vSub(desiredLook, desiredEye);
        const dLen = Math.hypot(rawDesiredDir[0], rawDesiredDir[1], rawDesiredDir[2]);
        const desiredDir = dLen > 1e-5 ? [rawDesiredDir[0] / dLen, rawDesiredDir[1] / dLen, rawDesiredDir[2] / dLen] : baseDir;

        if (camMorphTransition.active) {
          const lmTc = localPlayer.morph && localPlayer.morph.active ? localPlayer.morph : null;
          if (lmTc) {
            camMorphTransition.elapsed = lmTc.elapsed;
            camMorphTransition.duration = lmTc.duration;
          } else {
            camMorphTransition.elapsed += dt;
          }
          const raw = clamp(camMorphTransition.elapsed / Math.max(0.2, camMorphTransition.duration), 0.0, 1.0);
          const u = smootherstep01(raw);
          const inv = 1.0 - u;
          const swarmPos = (lmTc && lmTc.startPos)
            ? [
                lmTc.startPos[0] * inv + desiredLook[0] * u,
                lmTc.startPos[1] * inv + desiredLook[1] * u,
                lmTc.startPos[2] * inv + desiredLook[2] * u
              ]
            : desiredLook;
          droneEyePos = clampPointInsideRoom([
            inv * inv * camMorphTransition.fromEye[0] + 2 * inv * u * camMorphTransition.ctrlEye[0] + u * u * desiredEye[0],
            inv * inv * camMorphTransition.fromEye[1] + 2 * inv * u * camMorphTransition.ctrlEye[1] + u * u * desiredEye[1],
            inv * inv * camMorphTransition.fromEye[2] + 2 * inv * u * camMorphTransition.ctrlEye[2] + u * u * desiredEye[2]
          ], 0.10);
          droneTpsLook = [
            camMorphTransition.fromLook[0] * inv + swarmPos[0] * u,
            camMorphTransition.fromLook[1] * inv + swarmPos[1] * u,
            camMorphTransition.fromLook[2] * inv + swarmPos[2] * u
          ];
          droneTpsUp = slerpUnitVec3(camMorphTransition.fromUp, tacheCamUp, u);
          const f = camMorphTransition.fromFov * inv + targetFov * u;
          activeCamera.fov = f;
          activeCamera.targetFov = f;
          if (!lmTc && raw >= 1.0) camMorphTransition.active = false;
        } else {
          const aEye = 1.0 - Math.exp(-Math.max(0.004, dt) * 7.5);
          const aLook = 1.0 - Math.exp(-Math.max(0.004, dt) * 9.5);
          if (!droneEyePos) droneEyePos = desiredEye.slice();
          else {
            droneEyePos[0] += (desiredEye[0] - droneEyePos[0]) * aEye;
            droneEyePos[1] += (desiredEye[1] - droneEyePos[1]) * aEye;
            droneEyePos[2] += (desiredEye[2] - droneEyePos[2]) * aEye;
          }
          if (!droneTpsLook) droneTpsLook = desiredLook.slice();
          else {
            droneTpsLook[0] += (desiredLook[0] - droneTpsLook[0]) * aLook;
            droneTpsLook[1] += (desiredLook[1] - droneTpsLook[1]) * aLook;
            droneTpsLook[2] += (desiredLook[2] - droneTpsLook[2]) * aLook;
          }
          droneTpsUp = tacheCamUp.slice();
          const curF = Number(activeCamera.fov) || targetFov;
          const nextF = curF + (targetFov - curF) * (1.0 - Math.exp(-Math.max(0.004, dt) * 6.0));
          activeCamera.fov = nextF;
          activeCamera.targetFov = targetFov;
        }

        const rawDirTc = vSub(droneTpsLook, droneEyePos);
        const dirLenTc = Math.hypot(rawDirTc[0], rawDirTc[1], rawDirTc[2]);
        const dirTc = dirLenTc > 1e-5 ? [rawDirTc[0] / dirLenTc, rawDirTc[1] / dirLenTc, rawDirTc[2] / dirLenTc] : desiredDir;
        let upOrthoTc = projectToPlane(droneTpsUp || tacheCamUp, dirTc);
        const upLenTc = Math.hypot(upOrthoTc[0], upOrthoTc[1], upOrthoTc[2]);
        const finalUpTc = upLenTc > 1e-4 ? [upOrthoTc[0] / upLenTc, upOrthoTc[1] / upLenTc, upOrthoTc[2] / upLenTc] : tacheCamUp;
        if (Array.isArray(activeCamera.position)) {
          activeCamera.position[0] = droneEyePos[0]; activeCamera.position[1] = droneEyePos[1]; activeCamera.position[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.pivot)) {
          activeCamera.pivot[0] = droneEyePos[0]; activeCamera.pivot[1] = droneEyePos[1]; activeCamera.pivot[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.targetPivot)) {
          activeCamera.targetPivot[0] = droneEyePos[0]; activeCamera.targetPivot[1] = droneEyePos[1]; activeCamera.targetPivot[2] = droneEyePos[2];
        }
        activeCamera.orbitDistance = 0.0;
        activeCamera.targetOrbitDistance = 0.0;
        activeCamera._poseOverride = { position: droneEyePos.slice(), direction: dirTc, up: finalUpTc };
        const yDegTc = (Math.atan2(-dirTc[0], -dirTc[2]) * 180.0) / Math.PI;
        const pDegTc = clamp((Math.asin(clamp(dirTc[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
        activeCamera.yawDeg = yDegTc; activeCamera.targetYawDeg = yDegTc;
        activeCamera.pitchDeg = pDegTc; activeCamera.targetPitchDeg = pDegTc;
        return;
      }

      // Transition caméra complète Bézier + quintique au retour Ptéromouche -> Lézard
      if (camMorphTransition.active) {
        const lmRet = localPlayer.morph && localPlayer.morph.active ? localPlayer.morph : null;
        if (lmRet) {
          camMorphTransition.elapsed = lmRet.elapsed;
          camMorphTransition.duration = lmRet.duration;
        } else {
          camMorphTransition.elapsed += dt;
        }
        const raw = clamp(camMorphTransition.elapsed / Math.max(0.2, camMorphTransition.duration), 0.0, 1.0);
        const u = smootherstep01(raw);
        const inv = 1.0 - u;
        const scfgRet = getSkyConfig();
        const poseRet = getDroneAnchorPose(scfgRet);
        const endPose = computeSteadyDronePose(scfgRet, mode, poseRet);
        const targetEyeRet = endPose.eye;
        const endLook = endPose.look;
        const endUp = endPose.up;
        // Regarder le barycentre vivant qui converge exactement vers endLook à u=1.0
        const swarmPos = (lmRet && lmRet.startPos)
          ? [
              lmRet.startPos[0] * inv + endLook[0] * u,
              lmRet.startPos[1] * inv + endLook[1] * u,
              lmRet.startPos[2] * inv + endLook[2] * u
            ]
          : endLook;
        const prevMorphEye = droneEyePos ? droneEyePos.slice() : null;
        droneEyePos = (mode === "center")
          ? [
              inv * inv * camMorphTransition.fromEye[0] + 2 * inv * u * camMorphTransition.ctrlEye[0] + u * u * targetEyeRet[0],
              inv * inv * camMorphTransition.fromEye[1] + 2 * inv * u * camMorphTransition.ctrlEye[1] + u * u * targetEyeRet[1],
              inv * inv * camMorphTransition.fromEye[2] + 2 * inv * u * camMorphTransition.ctrlEye[2] + u * u * targetEyeRet[2]
            ]
          : clampPointInsideRoom([
              inv * inv * camMorphTransition.fromEye[0] + 2 * inv * u * camMorphTransition.ctrlEye[0] + u * u * targetEyeRet[0],
              inv * inv * camMorphTransition.fromEye[1] + 2 * inv * u * camMorphTransition.ctrlEye[1] + u * u * targetEyeRet[1],
              inv * inv * camMorphTransition.fromEye[2] + 2 * inv * u * camMorphTransition.ctrlEye[2] + u * u * targetEyeRet[2]
            ], 0.16);
        if (prevMorphEye && dt > 1e-4) {
          const mvx = (droneEyePos[0] - prevMorphEye[0]) / dt;
          const mvy = (droneEyePos[1] - prevMorphEye[1]) / dt;
          const mvz = (droneEyePos[2] - prevMorphEye[2]) / dt;
          const mvLen = Math.hypot(mvx, mvy, mvz);
          const mvCap = mvLen > 1.5 ? 1.5 / mvLen : 1.0;
          droneEyeVel[0] = mvx * mvCap;
          droneEyeVel[1] = mvy * mvCap;
          droneEyeVel[2] = mvz * mvCap;
        } else {
          droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
        }
        droneTpsLook = [
          camMorphTransition.fromLook[0] * inv + swarmPos[0] * u,
          camMorphTransition.fromLook[1] * inv + swarmPos[1] * u,
          camMorphTransition.fromLook[2] * inv + swarmPos[2] * u
        ];
        const dirRet = vNorm(vSub(droneTpsLook, droneEyePos));
        let upRet = projectToPlane([
          camMorphTransition.fromUp[0] * inv + endUp[0] * u,
          camMorphTransition.fromUp[1] * inv + endUp[1] * u,
          camMorphTransition.fromUp[2] * inv + endUp[2] * u
        ], dirRet);
        upRet = Math.hypot(upRet[0], upRet[1], upRet[2]) > 1e-4 ? vNorm(upRet) : endUp.slice();
        droneTpsUp = upRet;
        const f = camMorphTransition.fromFov * inv + camMorphTransition.targetFov * u;
        activeCamera.fov = f;
        activeCamera.targetFov = f;
        if (Array.isArray(activeCamera.position)) {
          activeCamera.position[0] = droneEyePos[0]; activeCamera.position[1] = droneEyePos[1]; activeCamera.position[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.pivot)) {
          activeCamera.pivot[0] = droneEyePos[0]; activeCamera.pivot[1] = droneEyePos[1]; activeCamera.pivot[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.targetPivot)) {
          activeCamera.targetPivot[0] = droneEyePos[0]; activeCamera.targetPivot[1] = droneEyePos[1]; activeCamera.targetPivot[2] = droneEyePos[2];
        }
        activeCamera.orbitDistance = 0.0;
        activeCamera.targetOrbitDistance = 0.0;
        activeCamera._poseOverride = { position: droneEyePos.slice(), direction: dirRet, up: upRet };
        const horizRet = Math.hypot(dirRet[0], dirRet[2]);
        const yDeg = (Math.atan2(-dirRet[0], -dirRet[2]) * 180.0) / Math.PI;
        const pDeg = clamp((Math.atan2(dirRet[1], horizRet) * 180.0) / Math.PI, -85.0, 85.0);
        activeCamera.yawDeg = yDeg; activeCamera.targetYawDeg = yDeg;
        activeCamera.pitchDeg = pDeg; activeCamera.targetPitchDeg = pDeg;
        if (!lmRet && raw >= 1.0) {
          if (typeof activeCamera.resetSway === "function") activeCamera.resetSway();
          if (Array.isArray(activeCamera.altOffset)) { activeCamera.altOffset[0] = 0; activeCamera.altOffset[1] = 0; activeCamera.altOffset[2] = 0; }
          if (Array.isArray(activeCamera.targetAltOffset)) { activeCamera.targetAltOffset[0] = 0; activeCamera.targetAltOffset[1] = 0; activeCamera.targetAltOffset[2] = 0; }
          activeCamera.yawDeg = yDeg;
          activeCamera.targetYawDeg = yDeg;
          activeCamera.pitchDeg = pDeg;
          activeCamera.targetPitchDeg = pDeg;
          droneCreaFov = f;
          camMorphTransition.active = false;
          droneAutoLookPos = null;
          droneAutoLookVel[0] = 0; droneAutoLookVel[1] = 0; droneAutoLookVel[2] = 0;
          droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
          if (!endPose.usesPoseOverride) {
            clearDronePoseOverride();
          }
        }
        return;
      }
      const scfg = getSkyConfig();
      const pose = getDroneAnchorPose(scfg);
      const isTps = mode === "drone_tps";
      const isCrea = mode === "drone_crea";
      const isSkyNow = params.skinMode !== "lizard" || isLizardSky();
      const targetDistMult = focusZoomLevel === 0 ? 0.72 : (focusZoomLevel === 2 ? 1.72 : 1.0);
      droneDistMult += (targetDistMult - droneDistMult) * (1.0 - Math.exp(-Math.max(0.004, dt) * 4.5));
      const baseScaleMul = ((isTps || isCrea) && isSkyNow) ? clamp(scfg.walkRadius / AVG_WALL_DISTANCE, 0.7, 2.2) : 1.0;
      const scaleMul = baseScaleMul * droneDistMult;

      const isOctoCam = isOctopusForm(localPlayer);
      const smoothModeKey = (isOctoCam && (mode === "drone" || mode === "drone_tps" || mode === "drone_crea" || mode === "drone_look"))
        ? ("octopus_" + mode)
        : mode;
      if (activeCamera && typeof activeCamera.setCameraModeKey === "function" && activeCamera.activeCameraMode !== smoothModeKey) {
        activeCamera.setCameraModeKey(smoothModeKey);
      }
      const smVal = (activeCamera && typeof activeCamera.getSmoothForMode === "function")
        ? activeCamera.getSmoothForMode(smoothModeKey)
        : (isOctoCam ? 1.0 : 1.0);
      const smClamped = clamp(smVal, 0.0, 1.5);
      const posRate = 14.0 * Math.exp(-2.55 * smClamped) + (isTps ? 0.48 : (isCrea ? 0.42 : 0.38));
      const alpha = 1.0 - Math.exp(-Math.max(0.004, dt) * posRate);
      const safeCamDt = Math.max(0.004, Math.min(dt, 0.06));

      if (isCrea) {
        droneCreaTime += dt;
        const style = params.droneCreaStyle || "mix";
        const right = vNorm(vCross(pose.fwd, pose.normal));
        const curWallIdx = (localPlayer.lizard && !isSkyNow) ? (localPlayer.lizard.wallIdx | 0) : 0;
        const isMoving = Boolean(localPlayer.isMoving);
        const isSwinging = Boolean(localPlayer.swing);
        const spdRatio = clamp((localPlayer.lizard ? localPlayer.lizard.linSpeed : (localPlayer.speed / 245.0)) * 1.4, 0.0, 1.0);

        // Banking angulaire doux dans les virages
        if (droneCreaPrevFwd) {
          const turnCross = vCross(droneCreaPrevFwd, pose.fwd);
          const signedTurn = vDot(turnCross, pose.normal);
          const angVel = signedTurn / Math.max(0.008, dt);
          const targetBank = clamp(-angVel * 0.22, -0.42, 0.42);
          droneCreaBankRad += (targetBank - droneCreaBankRad) * (1.0 - Math.exp(-dt * 5.2));
        }
        droneCreaPrevFwd = pose.fwd.slice();

        // Changement de plan périodique (ou sur changement de paroi)
        droneCreaShotTimer += dt;
        const wallChanged = curWallIdx !== droneCreaLastWallIdx && droneCreaLastWallIdx >= 0;
        droneCreaLastWallIdx = curWallIdx;
        if (droneCreaShotTimer > 6.2 || (wallChanged && droneCreaShotTimer > 2.4)) {
          droneCreaShotTimer = 0.0;
          droneCreaShotIdx = (droneCreaShotIdx + 1) % 4;
          if (droneCreaShotIdx % 2 === 1) droneCreaSide = -droneCreaSide;
        }

        let desiredRaw = null;
        let targetLook = null;
        let targetUp = pose.normal.slice();
        let targetFov = 68.0;
        let bankMul = 0.0;
        let upRateMul = 1.0;

        // 1. Détection de rencontre (styles "social" ou "mix")
        let inEncounter = false;
        if (style === "social" || style === "mix") {
          const near = findNearestCreatureForCrea(pose.pos, scfg, isSkyNow);
          const socialRange = (isSwinging || Boolean(localPlayer.speechBubble) || (near && (near.c.swing || near.c.speechBubble)))
            ? (1.55 * scaleMul)
            : (1.05 * scaleMul);
          if (near && near.dist < socialRange) {
            inEncounter = true;
            const mid = [
              (pose.pos[0] + near.pos[0]) * 0.5,
              (pose.pos[1] + near.pos[1]) * 0.5,
              (pose.pos[2] + near.pos[2]) * 0.5
            ];
            const sep = vSub(near.pos, pose.pos);
            let perp = projectToPlane(vCross(pose.normal, sep), pose.normal);
            const pLen = Math.hypot(perp[0], perp[1], perp[2]);
            perp = pLen > 1e-4 ? [perp[0] / pLen, perp[1] / pLen, perp[2] / pLen] : right;
            if (droneEyePos && vDot(perp, vSub(droneEyePos, mid)) < 0) {
              perp = [-perp[0], -perp[1], -perp[2]];
            }
            const distCam = clamp(near.dist * 0.95 + 0.36, 0.46, 1.15) * scaleMul;
            desiredRaw = [
              mid[0] + perp[0] * distCam + pose.normal[0] * (0.28 * scaleMul),
              mid[1] + perp[1] * distCam + pose.normal[1] * (0.28 * scaleMul),
              mid[2] + perp[2] * distCam + pose.normal[2] * (0.28 * scaleMul)
            ];
            targetLook = [
              mid[0] + pose.normal[0] * (0.05 * scaleMul),
              mid[1] + pose.normal[1] * (0.05 * scaleMul),
              mid[2] + pose.normal[2] * (0.05 * scaleMul)
            ];
            targetFov = 58.0;
          }
        }

        // 2. Orbite contemplative au repos ou pendant un swing (hors FPV pur)
        if (!inEncounter && style !== "fpv" && (!isMoving || isSwinging)) {
          const ang = droneCreaTime * (isSwinging ? 0.85 : 0.46);
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const rad = (isSwinging ? 0.52 : 0.48) * scaleMul;
          const upH = (isSwinging ? 0.24 : 0.20) * scaleMul;
          desiredRaw = [
            pose.pos[0] + (pose.fwd[0] * ca + right[0] * sa) * rad + pose.normal[0] * upH,
            pose.pos[1] + (pose.fwd[1] * ca + right[1] * sa) * rad + pose.normal[1] * upH,
            pose.pos[2] + (pose.fwd[2] * ca + right[2] * sa) * rad + pose.normal[2] * upH
          ];
          targetLook = [
            pose.pos[0] + pose.normal[0] * (0.05 * scaleMul),
            pose.pos[1] + pose.normal[1] * (0.05 * scaleMul),
            pose.pos[2] + pose.normal[2] * (0.05 * scaleMul)
          ];
          targetFov = isSwinging ? 62.0 : 60.0;
        } else if (!inEncounter && style === "fpv") {
          // 3. FPV Cinématique & Apesanteur
          const latShift = -droneCreaBankRad * 0.24 * scaleMul;
          desiredRaw = [
            pose.pos[0] - pose.fwd[0] * (0.36 * scaleMul) + pose.normal[0] * (0.19 * scaleMul) + right[0] * latShift,
            pose.pos[1] - pose.fwd[1] * (0.36 * scaleMul) + pose.normal[1] * (0.19 * scaleMul) + right[1] * latShift,
            pose.pos[2] - pose.fwd[2] * (0.36 * scaleMul) + pose.normal[2] * (0.19 * scaleMul) + right[2] * latShift
          ];
          targetLook = [
            pose.pos[0] + pose.fwd[0] * (0.48 * scaleMul) + pose.normal[0] * (0.05 * scaleMul),
            pose.pos[1] + pose.fwd[1] * (0.48 * scaleMul) + pose.normal[1] * (0.05 * scaleMul),
            pose.pos[2] + pose.fwd[2] * (0.48 * scaleMul) + pose.normal[2] * (0.05 * scaleMul)
          ];
          targetFov = 66.0 + spdRatio * 16.0;
          bankMul = 1.0;
          upRateMul = 0.42; // apesanteur fluide lors des transitions mur -> plafond
        } else if (!inEncounter) {
          // 4. Ciné multi-plans (et Mix en déplacement, ou Social hors rencontre)
          const shot = style === "social" ? 3 : droneCreaShotIdx;
          if (shot === 0) {
            // Ras-du-sol contre-plongée devant / 3/4 avant
            desiredRaw = [
              pose.pos[0] + pose.fwd[0] * (0.42 * scaleMul) + right[0] * (0.24 * droneCreaSide * scaleMul) + pose.normal[0] * (0.11 * scaleMul),
              pose.pos[1] + pose.fwd[1] * (0.42 * scaleMul) + right[1] * (0.24 * droneCreaSide * scaleMul) + pose.normal[1] * (0.11 * scaleMul),
              pose.pos[2] + pose.fwd[2] * (0.42 * scaleMul) + right[2] * (0.24 * droneCreaSide * scaleMul) + pose.normal[2] * (0.11 * scaleMul)
            ];
            targetLook = [
              pose.pos[0] + pose.fwd[0] * (0.06 * scaleMul) + pose.normal[0] * (0.06 * scaleMul),
              pose.pos[1] + pose.fwd[1] * (0.06 * scaleMul) + pose.normal[1] * (0.06 * scaleMul),
              pose.pos[2] + pose.fwd[2] * (0.06 * scaleMul) + pose.normal[2] * (0.06 * scaleMul)
            ];
            targetFov = 74.0 + spdRatio * 6.0;
          } else if (shot === 1) {
            // Travelling latéral parallèle
            desiredRaw = [
              pose.pos[0] + right[0] * (0.58 * droneCreaSide * scaleMul) + pose.fwd[0] * (0.10 * scaleMul) + pose.normal[0] * (0.22 * scaleMul),
              pose.pos[1] + right[1] * (0.58 * droneCreaSide * scaleMul) + pose.fwd[1] * (0.10 * scaleMul) + pose.normal[1] * (0.22 * scaleMul),
              pose.pos[2] + right[2] * (0.58 * droneCreaSide * scaleMul) + pose.fwd[2] * (0.10 * scaleMul) + pose.normal[2] * (0.22 * scaleMul)
            ];
            targetLook = [
              pose.pos[0] + pose.fwd[0] * (0.18 * scaleMul) + pose.normal[0] * (0.04 * scaleMul),
              pose.pos[1] + pose.fwd[1] * (0.18 * scaleMul) + pose.normal[1] * (0.04 * scaleMul),
              pose.pos[2] + pose.fwd[2] * (0.18 * scaleMul) + pose.normal[2] * (0.04 * scaleMul)
            ];
            targetFov = 64.0;
          } else if (shot === 2) {
            // Plongée aérienne
            desiredRaw = [
              pose.pos[0] - pose.fwd[0] * (0.28 * scaleMul) + pose.normal[0] * (0.85 * scaleMul) + right[0] * (0.18 * droneCreaSide * scaleMul),
              pose.pos[1] - pose.fwd[1] * (0.28 * scaleMul) + pose.normal[1] * (0.85 * scaleMul) + right[1] * (0.18 * droneCreaSide * scaleMul),
              pose.pos[2] - pose.fwd[2] * (0.28 * scaleMul) + pose.normal[2] * (0.85 * scaleMul) + right[2] * (0.18 * droneCreaSide * scaleMul)
            ];
            targetLook = [
              pose.pos[0] + pose.fwd[0] * (0.12 * scaleMul),
              pose.pos[1] + pose.fwd[1] * (0.12 * scaleMul),
              pose.pos[2] + pose.fwd[2] * (0.12 * scaleMul)
            ];
            targetFov = 70.0;
          } else {
            // Poursuite 3/4 arrière dynamique
            desiredRaw = [
              pose.pos[0] - pose.fwd[0] * (0.48 * scaleMul) + right[0] * (0.22 * droneCreaSide * scaleMul) + pose.normal[0] * (0.26 * scaleMul),
              pose.pos[1] - pose.fwd[1] * (0.48 * scaleMul) + right[1] * (0.22 * droneCreaSide * scaleMul) + pose.normal[1] * (0.26 * scaleMul),
              pose.pos[2] - pose.fwd[2] * (0.48 * scaleMul) + right[2] * (0.22 * droneCreaSide * scaleMul) + pose.normal[2] * (0.26 * scaleMul)
            ];
            targetLook = [
              pose.pos[0] + pose.fwd[0] * (0.36 * scaleMul) + pose.normal[0] * (0.05 * scaleMul),
              pose.pos[1] + pose.fwd[1] * (0.36 * scaleMul) + pose.normal[1] * (0.05 * scaleMul),
              pose.pos[2] + pose.fwd[2] * (0.36 * scaleMul) + pose.normal[2] * (0.05 * scaleMul)
            ];
            targetFov = 68.0 + spdRatio * 10.0;
          }
          bankMul = style === "mix" ? 0.55 : 0.0;
        }

        const targetEye = isSkyNow ? desiredRaw : clampPointInsideRoom(desiredRaw, 0.16);
        const alphaPosCrea = 1.0 - Math.exp(-Math.max(0.004, dt) * (posRate * (style === "fpv" ? 1.35 : 0.88)));
        const alphaLookCrea = 1.0 - Math.exp(-Math.max(0.004, dt) * (posRate * 1.25));
        const alphaUpCrea = 1.0 - Math.exp(-Math.max(0.004, dt) * (posRate * 0.95 * upRateMul));

        if (!droneEyePos) {
          droneEyePos = targetEye.slice();
          droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
        } else if (isOctoCam) {
          const smoothTimeEye = clamp(1.15 / Math.max(0.45, posRate), 0.28, 1.25);
          smoothDampVec3(droneEyePos, droneEyeVel, targetEye, smoothTimeEye, 2.6 * scaleMul, safeCamDt);
        } else {
          droneEyePos[0] += (targetEye[0] - droneEyePos[0]) * alphaPosCrea;
          droneEyePos[1] += (targetEye[1] - droneEyePos[1]) * alphaPosCrea;
          droneEyePos[2] += (targetEye[2] - droneEyePos[2]) * alphaPosCrea;
        }
        if (!droneTpsLook) {
          droneTpsLook = targetLook.slice();
          droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
        } else if (isOctoCam) {
          const smoothTimeLook = clamp(1.15 / Math.max(0.45, posRate), 0.28, 1.25) * 0.75;
          smoothDampVec3(droneTpsLook, droneLookVel, targetLook, smoothTimeLook, 2.8 * scaleMul, safeCamDt);
        } else {
          droneTpsLook[0] += (targetLook[0] - droneTpsLook[0]) * alphaLookCrea;
          droneTpsLook[1] += (targetLook[1] - droneTpsLook[1]) * alphaLookCrea;
          droneTpsLook[2] += (targetLook[2] - droneTpsLook[2]) * alphaLookCrea;
        }
        if (!droneTpsUp) {
          droneTpsUp = targetUp.slice();
        } else if (isOctoCam) {
          droneTpsUp = slerpUnitVec3(droneTpsUp, targetUp, Math.min(alphaUpCrea, 1.0 - Math.exp(-safeCamDt * 2.4)));
        } else {
          const ux = droneTpsUp[0] + (targetUp[0] - droneTpsUp[0]) * alphaUpCrea;
          const uy = droneTpsUp[1] + (targetUp[1] - droneTpsUp[1]) * alphaUpCrea;
          const uz = droneTpsUp[2] + (targetUp[2] - droneTpsUp[2]) * alphaUpCrea;
          const uLen = Math.hypot(ux, uy, uz);
          droneTpsUp = uLen > 1e-4 ? [ux / uLen, uy / uLen, uz / uLen] : targetUp.slice();
        }

        const rawDir = vSub(droneTpsLook, droneEyePos);
        const dirLen = Math.hypot(rawDir[0], rawDir[1], rawDir[2]);
        const dir = dirLen > 1e-5 ? [rawDir[0] / dirLen, rawDir[1] / dirLen, rawDir[2] / dirLen] : pose.fwd.slice();
        let upOrtho = projectToPlane(droneTpsUp, dir);
        let upLen = Math.hypot(upOrtho[0], upOrtho[1], upOrtho[2]);
        if (upLen < 1e-4) {
          upOrtho = projectToPlane(pose.normal, dir);
          upLen = Math.hypot(upOrtho[0], upOrtho[1], upOrtho[2]);
        }
        let finalUp = upLen > 1e-4 ? [upOrtho[0] / upLen, upOrtho[1] / upLen, upOrtho[2] / upLen] : [0, 1, 0];
        if (Math.abs(droneCreaBankRad * bankMul) > 1e-4) {
          finalUp = vNorm(rotateAroundAxis(finalUp, dir, droneCreaBankRad * bankMul));
        }

        const creaFovOff = focusZoomLevel === 0 ? -10.0 : (focusZoomLevel === 2 ? 24.0 : 0.0);
        const effTargetFov = clamp(targetFov + creaFovOff, 35.0, 108.0);
        droneCreaFov += (effTargetFov - droneCreaFov) * (1.0 - Math.exp(-Math.max(0.004, dt) * 2.8));
        activeCamera.fov = droneCreaFov;
        activeCamera.targetFov = droneCreaFov;

        if (Array.isArray(activeCamera.position)) {
          activeCamera.position[0] = droneEyePos[0];
          activeCamera.position[1] = droneEyePos[1];
          activeCamera.position[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.pivot)) {
          activeCamera.pivot[0] = droneEyePos[0];
          activeCamera.pivot[1] = droneEyePos[1];
          activeCamera.pivot[2] = droneEyePos[2];
        }
        if (Array.isArray(activeCamera.targetPivot)) {
          activeCamera.targetPivot[0] = droneEyePos[0];
          activeCamera.targetPivot[1] = droneEyePos[1];
          activeCamera.targetPivot[2] = droneEyePos[2];
        }
        activeCamera.orbitDistance = 0.0;
        activeCamera.targetOrbitDistance = 0.0;
        activeCamera._poseOverride = {
          position: [droneEyePos[0], droneEyePos[1], droneEyePos[2]],
          direction: dir,
          up: finalUp
        };
        const yawDeg = (Math.atan2(-dir[0], -dir[2]) * 180.0) / Math.PI;
        const pitchDeg = clamp((Math.asin(clamp(dir[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
        activeCamera.yawDeg = yawDeg;
        activeCamera.targetYawDeg = yawDeg;
        activeCamera.pitchDeg = pitchDeg;
        activeCamera.targetPitchDeg = pitchDeg;
        return;
      }

      const isUserOrbitingTps = Boolean(isTps && (activePointers.size >= 2 || tpsCamDrag.active));
      const upOff = isTps ? (0.28 * scaleMul) : (0.48 * droneDistMult);
      const backOff = isTps ? (0.44 * scaleMul) : (0.34 * droneDistMult);
      let camFwd = pose.fwd;
      let effUp = upOff;
      let effBack = backOff;
      let tpsElev = 0.0;
      let tpsBaseElev = 0.0;
      if (isTps) {
        if (!isUserOrbitingTps) {
          const isMovingTps = Boolean((lizardStick.active && lizardStick.mag > 0.05) || (localPlayer && localPlayer.isMoving));
          const pitchRetRate = isOctoCam ? (isMovingTps ? 0.95 : 0.25) : (isMovingTps ? 0.90 : 0.35);
          const yawRetRate = isOctoCam ? (isMovingTps ? 0.65 : 0.20) : (isMovingTps ? 0.75 : 0.35);
          tpsOrbitTargetPitch *= Math.exp(-safeCamDt * pitchRetRate);
          tpsOrbitTargetYaw *= Math.exp(-safeCamDt * yawRetRate);
          if (Math.abs(tpsOrbitTargetPitch) < 1e-4) tpsOrbitTargetPitch = 0.0;
          if (Math.abs(tpsOrbitTargetYaw) < 1e-4) tpsOrbitTargetYaw = 0.0;
        }
        const aOrbTps = 1.0 - Math.exp(-safeCamDt * 12.0);
        tpsOrbitYaw += (tpsOrbitTargetYaw - tpsOrbitYaw) * aOrbTps;
        tpsOrbitPitch += (tpsOrbitTargetPitch - tpsOrbitPitch) * aOrbTps;
        const dist = Math.hypot(backOff, upOff);
        tpsBaseElev = Math.atan2(upOff, backOff);
        tpsElev = clamp(tpsBaseElev + tpsOrbitPitch, 0.14, 1.42);
        effUp = dist * Math.sin(tpsElev);
        effBack = dist * Math.cos(tpsElev);
        if (isOctoCam || isLizardFollowStickMode()) {
          if (!ocTpsCamFwd || !ocTpsPrevNormal) {
            const p0 = projectToPlane(pose.fwd, pose.normal);
            const p0Len = Math.hypot(p0[0], p0[1], p0[2]);
            ocTpsCamFwd = p0Len > 1e-4 ? [p0[0] / p0Len, p0[1] / p0Len, p0[2] / p0Len] : buildAnyTangent(pose.normal);
            ocTpsPrevNormal = pose.normal.slice();
          } else {
            ocTpsCamFwd = parallelTransportTangent(ocTpsCamFwd, ocTpsPrevNormal, pose.normal);
            ocTpsPrevNormal = pose.normal.slice();
          }
          if (lizardStick.active && activePointers.size === 1 && lizardStick.ny > 0.45 && Math.abs(lizardStick.nx) > 0.20) {
            const assistAng = -lizardStick.nx * (lizardStick.ny - 0.45) * 0.85 * safeCamDt;
            const rotAssist = projectToPlane(rotateAroundAxis(ocTpsCamFwd, pose.normal, assistAng), pose.normal);
            const raLen = Math.hypot(rotAssist[0], rotAssist[1], rotAssist[2]);
            if (raLen > 1e-4) ocTpsCamFwd = [rotAssist[0] / raLen, rotAssist[1] / raLen, rotAssist[2] / raLen];
          } else if (!isOctoCam && !lizardStick.active && !isUserOrbitingTps) {
            // Lézard TPS au repos : ramener doucement l'axe caméra derrière le lézard (sans perturber le stick arrière)
            const pf = projectToPlane(pose.fwd, pose.normal);
            const pfLen = Math.hypot(pf[0], pf[1], pf[2]);
            if (pfLen > 1e-4) {
              const pfN = [pf[0] / pfLen, pf[1] / pfLen, pf[2] / pfLen];
              const retA = 1.0 - Math.exp(-safeCamDt * 0.85);
              const bl = projectToPlane([
                ocTpsCamFwd[0] + (pfN[0] - ocTpsCamFwd[0]) * retA,
                ocTpsCamFwd[1] + (pfN[1] - ocTpsCamFwd[1]) * retA,
                ocTpsCamFwd[2] + (pfN[2] - ocTpsCamFwd[2]) * retA
              ], pose.normal);
              const blLen = Math.hypot(bl[0], bl[1], bl[2]);
              if (blLen > 1e-4) ocTpsCamFwd = [bl[0] / blLen, bl[1] / blLen, bl[2] / blLen];
            }
          }
          if (Math.abs(tpsOrbitYaw) > 1e-5) {
            const orbOc = projectToPlane(rotateAroundAxis(ocTpsCamFwd, pose.normal, tpsOrbitYaw), pose.normal);
            const oLenOc = Math.hypot(orbOc[0], orbOc[1], orbOc[2]);
            camFwd = oLenOc > 1e-4 ? [orbOc[0] / oLenOc, orbOc[1] / oLenOc, orbOc[2] / oLenOc] : ocTpsCamFwd;
          } else {
            camFwd = ocTpsCamFwd;
          }
        } else {
          if (tpsPrevPoseFwd && (Math.abs(tpsOrbitTargetYaw) > 1e-4 || Math.abs(tpsOrbitYaw) > 1e-4)) {
            const prevProj = projectToPlane(tpsPrevPoseFwd, pose.normal);
            const prevLen = Math.hypot(prevProj[0], prevProj[1], prevProj[2]);
            const curProj = projectToPlane(pose.fwd, pose.normal);
            const curLen = Math.hypot(curProj[0], curProj[1], curProj[2]);
            if (prevLen > 1e-4 && curLen > 1e-4) {
              const pN = [prevProj[0] / prevLen, prevProj[1] / prevLen, prevProj[2] / prevLen];
              const cN = [curProj[0] / curLen, curProj[1] / curLen, curProj[2] / curLen];
              const dLizardYaw = Math.atan2(vDot(vCross(pN, cN), pose.normal), clamp(vDot(pN, cN), -1.0, 1.0));
              let nextTarget = tpsOrbitTargetYaw - dLizardYaw;
              let nextCur = tpsOrbitYaw - dLizardYaw;
              const diff = ((((nextTarget - nextCur) + Math.PI) % (Math.PI * 2.0)) + Math.PI * 2.0) % (Math.PI * 2.0) - Math.PI;
              nextCur = ((((nextCur + Math.PI) % (Math.PI * 2.0)) + Math.PI * 2.0) % (Math.PI * 2.0)) - Math.PI;
              nextTarget = nextCur + diff;
              tpsOrbitYaw = nextCur;
              tpsOrbitTargetYaw = nextTarget;
            }
          }
          if (lizardStick.active && Math.abs(tpsOrbitTargetYaw) < 0.04) {
            tpsOrbitTargetYaw = 0.0;
          }
          tpsPrevPoseFwd = pose.fwd.slice();
          if (Math.abs(tpsOrbitYaw) > 1e-5) {
            const orb = projectToPlane(rotateAroundAxis(pose.fwd, pose.normal, tpsOrbitYaw), pose.normal);
            const oLen = Math.hypot(orb[0], orb[1], orb[2]);
            camFwd = oLen > 1e-4 ? [orb[0] / oLen, orb[1] / oLen, orb[2] / oLen] : pose.fwd;
          }
        }
      }
      const desiredRaw = [
        pose.pos[0] + pose.normal[0] * effUp - camFwd[0] * effBack,
        pose.pos[1] + pose.normal[1] * effUp - camFwd[1] * effBack,
        pose.pos[2] + pose.normal[2] * effUp - camFwd[2] * effBack
      ];
      const targetEye = isSkyNow ? desiredRaw : clampPointInsideRoom(desiredRaw, isTps ? 0.16 : 0.22);
      if (!droneEyePos) {
        droneEyePos = targetEye.slice();
        droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
      } else if (isOctoCam || (isTps && isLizardFollowStickMode())) {
        const smoothTimeEye = isUserOrbitingTps ? 0.14 : clamp(1.25 / Math.max(0.45, posRate), 0.30, 1.35);
        smoothDampVec3(droneEyePos, droneEyeVel, targetEye, smoothTimeEye, 2.5 * scaleMul, safeCamDt);
      } else {
        const eyeAlpha = isUserOrbitingTps ? Math.max(alpha, 1.0 - Math.exp(-safeCamDt * 12.0)) : alpha;
        droneEyePos[0] += (targetEye[0] - droneEyePos[0]) * eyeAlpha;
        droneEyePos[1] += (targetEye[1] - droneEyePos[1]) * eyeAlpha;
        droneEyePos[2] += (targetEye[2] - droneEyePos[2]) * eyeAlpha;
      }
      if (Array.isArray(activeCamera.position)) {
        activeCamera.position[0] = droneEyePos[0];
        activeCamera.position[1] = droneEyePos[1];
        activeCamera.position[2] = droneEyePos[2];
      }
      if (Array.isArray(activeCamera.pivot)) {
        activeCamera.pivot[0] = droneEyePos[0];
        activeCamera.pivot[1] = droneEyePos[1];
        activeCamera.pivot[2] = droneEyePos[2];
      }
      if (Array.isArray(activeCamera.targetPivot)) {
        activeCamera.targetPivot[0] = droneEyePos[0];
        activeCamera.targetPivot[1] = droneEyePos[1];
        activeCamera.targetPivot[2] = droneEyePos[2];
      }
      activeCamera.orbitDistance = 0.0;
      activeCamera.targetOrbitDistance = 0.0;

      if (isTps) {
        const lookAhead = isOctoCam
          ? (0.16 * scaleMul)
          : (0.34 * clamp(Math.cos(tpsElev) / Math.max(0.2, Math.cos(tpsBaseElev)), 0.15, 1.0) * scaleMul);
        const targetLook = [
          pose.pos[0] + camFwd[0] * lookAhead + pose.normal[0] * (0.06 * scaleMul),
          pose.pos[1] + camFwd[1] * lookAhead + pose.normal[1] * (0.06 * scaleMul),
          pose.pos[2] + camFwd[2] * lookAhead + pose.normal[2] * (0.06 * scaleMul)
        ];
        const alphaOri = 1.0 - Math.exp(-Math.max(0.004, dt) * (posRate * 1.2));
        if (!droneTpsLook) {
          droneTpsLook = targetLook.slice();
          droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
        } else if (isOctoCam) {
          const smoothTimeLook = isUserOrbitingTps ? 0.12 : clamp(0.90 / Math.max(0.45, posRate), 0.22, 0.95);
          smoothDampVec3(droneTpsLook, droneLookVel, targetLook, smoothTimeLook, 2.8 * scaleMul, safeCamDt);
        } else {
          const lookAlpha = isUserOrbitingTps ? Math.max(alphaOri, 1.0 - Math.exp(-safeCamDt * 14.0)) : alphaOri;
          droneTpsLook[0] += (targetLook[0] - droneTpsLook[0]) * lookAlpha;
          droneTpsLook[1] += (targetLook[1] - droneTpsLook[1]) * lookAlpha;
          droneTpsLook[2] += (targetLook[2] - droneTpsLook[2]) * lookAlpha;
        }
        if (!droneTpsUp) {
          droneTpsUp = pose.normal.slice();
        } else if (isOctoCam) {
          const aUpOc = 1.0 - Math.exp(-safeCamDt * Math.min(posRate * 0.8, 2.5));
          droneTpsUp = slerpUnitVec3(droneTpsUp, pose.normal, aUpOc);
        } else {
          const ux = droneTpsUp[0] + (pose.normal[0] - droneTpsUp[0]) * alphaOri;
          const uy = droneTpsUp[1] + (pose.normal[1] - droneTpsUp[1]) * alphaOri;
          const uz = droneTpsUp[2] + (pose.normal[2] - droneTpsUp[2]) * alphaOri;
          const uLen = Math.hypot(ux, uy, uz);
          droneTpsUp = uLen > 1e-4 ? [ux / uLen, uy / uLen, uz / uLen] : pose.normal.slice();
        }
        const rawDir = vSub(droneTpsLook, droneEyePos);
        const dirLen = Math.hypot(rawDir[0], rawDir[1], rawDir[2]);
        const dir = dirLen > 1e-5 ? [rawDir[0] / dirLen, rawDir[1] / dirLen, rawDir[2] / dirLen] : pose.fwd.slice();
        let upOrtho = projectToPlane(droneTpsUp, dir);
        let upLen = Math.hypot(upOrtho[0], upOrtho[1], upOrtho[2]);
        if (upLen < 1e-4) {
          upOrtho = projectToPlane(pose.normal, dir);
          upLen = Math.hypot(upOrtho[0], upOrtho[1], upOrtho[2]);
        }
        const finalUp = upLen > 1e-4 ? [upOrtho[0] / upLen, upOrtho[1] / upLen, upOrtho[2] / upLen] : [0, 1, 0];
        activeCamera._poseOverride = {
          position: [droneEyePos[0], droneEyePos[1], droneEyePos[2]],
          direction: dir,
          up: finalUp
        };
        const yawDeg = (Math.atan2(-dir[0], -dir[2]) * 180.0) / Math.PI;
        const pitchDeg = clamp((Math.asin(clamp(dir[1], -1.0, 1.0)) * 180.0) / Math.PI, -86.0, 86.0);
        activeCamera.yawDeg = yawDeg;
        activeCamera.targetYawDeg = yawDeg;
        activeCamera.pitchDeg = pitchDeg;
        activeCamera.targetPitchDeg = pitchDeg;
      } else if (mode === "drone") {
        const lookPt = [
          pose.pos[0] + pose.fwd[0] * 0.14 + pose.normal[0] * 0.04,
          pose.pos[1] + pose.fwd[1] * 0.14 + pose.normal[1] * 0.04,
          pose.pos[2] + pose.fwd[2] * 0.14 + pose.normal[2] * 0.04
        ];
        if (isOctoCam) {
          if (!droneAutoLookPos) {
            droneAutoLookPos = lookPt.slice();
            droneAutoLookVel[0] = 0; droneAutoLookVel[1] = 0; droneAutoLookVel[2] = 0;
          } else {
            const smoothTimeAutoLook = clamp(0.82 / Math.max(0.45, posRate), 0.20, 0.85);
            smoothDampVec3(droneAutoLookPos, droneAutoLookVel, lookPt, smoothTimeAutoLook, 3.0, safeCamDt);
          }
          aimCameraAtPoint(droneAutoLookPos, null, false, dt);
        } else {
          aimCameraAtPoint(lookPt, null, false, dt);
        }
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
        if (isAnyHybridActive()) {
          const forms = getActiveHybridForms();
          b.form = forms[i % forms.length] || "lizard";
          if (b.form === "ptero") {
            ensurePteroState(b, true);
            b.name = PTERO_NAMES[i % PTERO_NAMES.length] + "_" + Math.floor(10 + Math.random() * 89);
          } else if (b.form === "tache") {
            ensureLizardState(b, true);
            ensureTacheState(b, true);
            updateTacheEntity(b, 0.016, getSkyConfig());
            b.name = TACHE_NAMES[i % TACHE_NAMES.length] + "_" + Math.floor(10 + Math.random() * 89);
          } else if (b.form === "paper") {
            ensureLizardState(b, true);
            ensurePaperState(b, true);
            updatePaperEntity(b, 0.016, getSkyConfig());
            b.name = PAPER_NAMES[i % PAPER_NAMES.length] + "_" + Math.floor(10 + Math.random() * 89);
          } else if (b.form === "tadpole") {
            ensureLizardState(b, true);
            ensureTadpoleState(b, true);
            updateTadpoleEntity(b, 0.016, getSkyConfig());
            b.name = TADPOLE_NAMES[i % TADPOLE_NAMES.length] + "_" + Math.floor(10 + Math.random() * 89);
          } else if (b.form === "octopus") {
            ensureLizardState(b, true);
            ensureOctopusState(b, true);
            updateOctopusEntity(b, 0.016, getSkyConfig());
            b.name = OCTOPUS_NAMES[i % OCTOPUS_NAMES.length] + "_" + Math.floor(10 + Math.random() * 89);
          }
          b.nextMorphAt = nowPerf() + 14000 + Math.random() * 18000;
        }
        demoBots.push(b);
      }
      if (params.showEuBot && !euBot) {
        euBot = spawnLocalEuBot();
        if (isAnyHybridActive()) {
          euBot.nextMorphAt = nowPerf() + 18000 + Math.random() * 14000;
        }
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
    function isGlobalBudgetEnabled() {
      return Boolean(params.budget && params.budget.globalBudgetEnabled === true);
    }

    function consumeActionToken() {
      if (userCredits < 1) return false;
      if (isGlobalBudgetEnabled() && globalCredits < 1) return false;
      userCredits = Math.max(0, userCredits - 1);
      if (isGlobalBudgetEnabled() && !fbConnected) globalCredits = Math.max(0, globalCredits - 1);
      return true;
    }

    function isDiceMorphLocked() {
      const lm = localPlayer && localPlayer.morph;
      if (!lm || !lm.active) return false;
      const dur = Math.max(0.15, Number(lm.duration) || Number(params.morphDuration) || 2.4);
      return (Number(lm.elapsed) || 0) < dur * 0.5;
    }

    function rollNewRandomCreature(isInitialOrReset = false, forcedFormOpt = null, rollOpts = null) {
      if (!isInitialOrReset && rollOpts && rollOpts.fromDiceUi && isDiceMorphLocked()) {
        return false;
      }
      lastActivityMs = Date.now();
      const skipToken = Boolean(rollOpts && rollOpts.skipToken);
      if (!isInitialOrReset && !skipToken) {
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
      let nextHybridForm = localPlayer.form || "lizard";
      if (isInitialOrReset) {
        resetHybridDiceUrn();
      } else if (isAnyHybridActive()) {
        if (forcedFormOpt === "tache" && isHybridTacheActive()) {
          nextHybridForm = "tache";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else if (forcedFormOpt === "ptero" && isHybridPteroActive()) {
          nextHybridForm = "ptero";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else if (forcedFormOpt === "octopus" && isHybridOctopusActive()) {
          nextHybridForm = "octopus";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else if (forcedFormOpt === "paper" && isHybridPaperActive()) {
          nextHybridForm = "paper";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else if (forcedFormOpt === "tadpole" && isHybridTadpoleActive()) {
          nextHybridForm = "tadpole";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else if (forcedFormOpt === "lizard") {
          nextHybridForm = "lizard";
          consumeFormFromHybridDiceUrn(nextHybridForm);
        } else {
          nextHybridForm = pickNextHybridForm(localPlayer.form);
        }
      }
      const pool = (isHybridPteroActive() && nextHybridForm === "ptero")
        ? PTERO_NAMES
        : ((isHybridTacheActive() && nextHybridForm === "tache")
          ? TACHE_NAMES
          : ((isHybridPaperActive() && nextHybridForm === "paper")
            ? PAPER_NAMES
            : ((isHybridTadpoleActive() && nextHybridForm === "tadpole")
              ? TADPOLE_NAMES
              : ((isHybridOctopusActive() && nextHybridForm === "octopus")
                ? OCTOPUS_NAMES
                : (params.skinMode === "lizard"
                  ? LIZARD_NAMES
                  : (NAMES_BY_TYPE[chosenType] || NAMES_BY_TYPE.C))))));
      const newName = pool[Math.floor(rng() * pool.length)] + "_" + Math.floor(10 + rng() * 89);

      if (!isInitialOrReset && isAnyHybridActive()) {
        localPlayer.type = chosenType;
        localPlayer.genome = newGenome;
        localPlayer.emoji = nextHybridForm === "ptero"
          ? (PTERO_FB_PREFIX + newGenome.code).slice(0, 10)
          : (nextHybridForm === "tache"
            ? (TACHE_FB_PREFIX + newGenome.code).slice(0, 10)
            : (nextHybridForm === "paper"
              ? (PAPER_FB_PREFIX + newGenome.code).slice(0, 10)
              : (nextHybridForm === "tadpole"
                ? (TADPOLE_FB_PREFIX + newGenome.code).slice(0, 10)
                : (nextHybridForm === "octopus" ? (OCTOPUS_FB_PREFIX + newGenome.code).slice(0, 10) : newGenome.code))));
        localPlayer.name = newName;
        localPlayer.swimPhase = rng() * Math.PI * 2;
        localPlayer.pulsePhase = rng() * Math.PI * 2;
        localPlayer.gaitPhase = rng() * Math.PI * 2;
        startCreatureMorph(localPlayer, nextHybridForm, getSkyConfig(), { newSeed });
      } else {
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
      }

      // Réinitialisation du vocabulaire + bulles d'émergence
      const shuffled = EMOJI_VOCABULARY_RESERVE.slice().sort(() => Math.random() - 0.5);
      currentVocabulary = shuffled.slice(0, 5);
      selectedEmojis = [];
      pendingVocabEvolution = false;
      renderExpressionChoices();

      saveProfile();
      updateTopHudUi();
      if (!(localPlayer.morph && localPlayer.morph.active)) {
        spawnAppearEffect(localPlayer);
      }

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
      if (fbConnected && fbDb && fbUid && fbSlotId !== null && !isSleeping) {
        try {
          const ts = window.firebase.database.ServerValue.TIMESTAMP;
          fbDb.ref("slots/" + fbSlotId).update({
            ownerUid: fbUid,
            swing: { seed, ts },
            actionCount: localPlayer.actionCount,
            updatedAt: ts,
            lastInputAt: ts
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
      const wasFollowing = targetFollowCreature !== null;
      const wasOpen = targetedForExpr !== null || (domExpr && domExpr.classList.contains("visible"));
      if (wasOpen) pendingVocabEvolution = true;
      targetFollowCreature = null;
      if (wasFollowing) {
        localPlayer.targetX = localPlayer.x;
        localPlayer.targetY = localPlayer.y;
      }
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
      if (!fbConnected || !fbDb || !fbUid || fbSlotId === null || isSleeping) return;
      try {
        const ts = window.firebase.database.ServerValue.TIMESTAMP;
        fbDb.ref("slots/" + fbSlotId).update({
          ownerUid: fbUid,
          speech: {
            text,
            count,
            mode: mode === "chat" ? "chat" : "emoji",
            timestamp: ts
          },
          actionCount: localPlayer.actionCount,
          updatedAt: ts,
          lastInputAt: ts
        }).catch(() => {});
      } catch (_) {}
    }

    // --- Caméra 360° : orientation & Focus 🎯 2 niveaux (34° / 64°) ---
    function aimCameraAtPoint(worldPos, fovOpt, snapImmediate, dt) {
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
        const isOctoFollow = isOctopusForm(localPlayer) && (params.cameraMode === "drone" || params.cameraMode === "drone_tps" || params.cameraMode === "drone_crea" || params.cameraMode === "drone_look");
        const followSmoothKey = isOctoFollow ? ("octopus_" + params.cameraMode) : params.cameraMode;
        const smVal = (activeCamera && typeof activeCamera.getSmoothForMode === "function")
          ? activeCamera.getSmoothForMode(followSmoothKey)
          : (isOctoFollow ? 1.0 : 1.0);
        const followRate = 18.0 * Math.exp(-2.55 * clamp(smVal, 0.0, 1.5)) + 0.45;
        const followAlpha = 1.0 - Math.exp(-Math.max(0.004, Number(dt) || 0.016) * followRate);
        activeCamera.targetYawDeg = curTYaw + dTYaw * followAlpha;
        activeCamera.targetPitchDeg = clamp(curTPitch + (desiredPitch - curTPitch) * followAlpha, -85.0, 85.0);
      }
      if (typeof fovOpt === "number" && Number.isFinite(fovOpt)) {
        activeCamera.targetFov = clamp(fovOpt, activeCamera.fovMin || 15, activeCamera.fovMax || 132);
      }
      return true;
    }

    function focusCameraOnLocal() {
      if (!activeCamera) return;
      const curTargetFov = Number(activeCamera.targetFov ?? activeCamera.fov) || 68.0;
      const fovChangedManually = lastFocusFov > 0 && Math.abs(curTargetFov - lastFocusFov) > 4.0;

      if (isTacheForm(localPlayer) || isPaperForm(localPlayer) || isTadpoleForm(localPlayer)) {
        const isPaperLoc = isPaperForm(localPlayer);
        const isTadpoleLoc = !isPaperLoc && isTadpoleForm(localPlayer);
        const flatLoc = isPaperLoc ? ensurePaperState(localPlayer, false) : (isTadpoleLoc ? ensureTadpoleState(localPlayer, false) : ensureTacheState(localPlayer, false));
        const camModeLoc = isPaperLoc ? params.paperCamMode : (isTadpoleLoc ? params.tadpoleCamMode : params.tacheCamMode);
        const scfgTc = getSkyConfig();
        const targetPtTc = flatLoc.smoothCenter ? flatLoc.smoothCenter.slice() : (localPlayer.lizard ? localPlayer.lizard.pos : [0, 0.6, 0]);
        if (camModeLoc === "center") {
          refreshCameraEyeAlignment();
          const fwdTc = typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : [0, 0, -1];
          const eyeTc = activeCamera.position || scfgTc.skyCenter || [0, 0.6, 0];
          const toCTc = vNorm([targetPtTc[0] - eyeTc[0], targetPtTc[1] - eyeTc[1], targetPtTc[2] - eyeTc[2]]);
          const alignedTc = vDot(fwdTc, toCTc) > 0.94;
          if (focusNeedsResetToClose || fovChangedManually || !alignedTc) {
            focusZoomLevel = 0;
          } else {
            focusZoomLevel = (focusZoomLevel + 1) % 3;
          }
          focusNeedsResetToClose = false;
          const nextFovTc = (isTadpoleLoc ? TADPOLE_CENTER_FOVS : TACHE_CENTER_FOVS)[focusZoomLevel];
          lastFocusFov = nextFovTc;
          isZoomedIn = focusZoomLevel === 0;
          isCameraCentered = true;
          aimCameraAtPoint(targetPtTc, nextFovTc, true);
        } else {
          const userMovedLoupe = Math.abs(tacheUserZoomMul - 1.0) > 0.05 || Math.hypot(tacheOrbitTargetX, tacheOrbitTargetY) > 0.04;
          if (focusNeedsResetToClose || fovChangedManually || userMovedLoupe) {
            focusZoomLevel = 0;
          } else {
            focusZoomLevel = (focusZoomLevel + 1) % 3;
          }
          focusNeedsResetToClose = false;
          resetTacheLoupeUserView(false);
          const nextFovTc = (isTadpoleLoc ? TADPOLE_TOPDOWN_FOVS : TACHE_TOPDOWN_FOVS)[focusZoomLevel];
          lastFocusFov = nextFovTc;
          isZoomedIn = focusZoomLevel === 0;
          isCameraCentered = true;
          activeCamera.targetFov = clamp(nextFovTc, activeCamera.fovMin || 15, activeCamera.fovMax || 132);
        }
        return;
      }

      const mode = params.cameraMode;
      const isDroneMode = (mode === "drone" || mode === "drone_tps" || mode === "drone_crea" || mode === "drone_look");

      if (isDroneMode) {
        if (focusNeedsResetToClose || fovChangedManually) {
          focusZoomLevel = 0;
        } else {
          focusZoomLevel = (focusZoomLevel + 1) % 3;
        }
        focusNeedsResetToClose = false;
        const droneFovs = [52.0, 68.0, 98.0];
        const nextFov = droneFovs[focusZoomLevel];
        lastFocusFov = nextFov;
        isZoomedIn = focusZoomLevel === 0;
        isCameraCentered = (mode !== "drone_look");
        if (mode === "drone_tps") resetTpsUserOrbit(false);
        activeCamera.targetFov = clamp(nextFov, activeCamera.fovMin || 15, activeCamera.fovMax || 132);
        return;
      }

      refreshCameraEyeAlignment();
      const scfg = getSkyConfig();
      let targetPt;
      if (isOctopusForm(localPlayer)) {
        const ocLoc = ensureOctopusState(localPlayer, false);
        const lz = ensureLizardState(localPlayer, false);
        targetPt = ocLoc.camPos || ocLoc.headPos || lz.pos;
      } else if (params.skinMode === "lizard" && !isLizardSky()) {
        const lz = ensureLizardState(localPlayer, false);
        targetPt = (lz.spine && lz.spine[1]) ? lz.spine[1].pos : lz.pos;
      } else {
        const fr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
        targetPt = fr.worldPos || fr.pos;
      }
      const fwd = typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : [0, 0, -1];
      const eye = activeCamera.position || scfg.skyCenter || [0, 0.6, 0];
      const toC = vNorm([targetPt[0] - eye[0], targetPt[1] - eye[1], targetPt[2] - eye[2]]);
      const aligned = vDot(fwd, toC) > 0.94;
      if (focusNeedsResetToClose || fovChangedManually || !aligned) {
        focusZoomLevel = 0;
      } else {
        focusZoomLevel = (focusZoomLevel + 1) % 3;
      }
      focusNeedsResetToClose = false;
      const centerFovs = [36.0, 66.0, 98.0];
      const nextFov = centerFovs[focusZoomLevel];
      lastFocusFov = nextFov;
      isZoomedIn = focusZoomLevel === 0;
      isCameraCentered = true;
      aimCameraAtPoint(targetPt, nextFov, true);
    }

    // --- Firebase RTDB (Public Anonyme & Hôte N&B) ---
    function hasFirebaseConfig() {
      return Boolean(params.firebaseEnabled !== false && params.firebase && params.firebase.apiKey && params.firebase.databaseURL);
    }

    function isValidSlotId(slotId) {
      return typeof slotId === "string" && /^(0|[1-9][0-9]?)$/.test(slotId);
    }

    function scheduleFirebaseUiRefresh() {
      if (fbUiRefreshTimer) return;
      fbUiRefreshTimer = setTimeout(() => {
        fbUiRefreshTimer = null;
        updateTopHudUi();
        updateModalUi();
      }, 250);
    }

    function buildLocalSlotPayload(forceFull, markInput) {
      const ts = window.firebase.database.ServerValue.TIMESTAMP;
      const localIsPtero = isPteroForm(localPlayer);
      const localIsTache = isTacheForm(localPlayer);
      const localIsPaper = isPaperForm(localPlayer);
      const localIsTadpole = isTadpoleForm(localPlayer);
      const localIsOctopus = isOctopusForm(localPlayer);
      const ptFields = localIsPtero ? encodePteroToFirebaseFields(localPlayer.ptero) : null;
      const fbEmoji = localIsPtero
        ? (PTERO_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10)
        : (localIsTache
          ? (TACHE_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10)
          : (localIsPaper
            ? (PAPER_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10)
            : (localIsTadpole
              ? (TADPOLE_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10)
              : (localIsOctopus
                ? (OCTOPUS_FB_PREFIX + String(localPlayer.genome.code || "C")).slice(0, 10)
                : String(localPlayer.emoji || localPlayer.genome.code).slice(0, 10)))));
      const payload = {
        ownerUid: fbUid,
        name: localPlayer.name.slice(0, 25),
        emoji: fbEmoji,
        creatureType: localPlayer.type,
        seed: localPlayer.seed,
        x: ptFields ? ptFields.x : (Math.round(wrapX(localPlayer.x) * 10) / 10),
        y: ptFields ? ptFields.y : (Math.round(clampY(localPlayer.y) * 10) / 10),
        targetX: ptFields ? ptFields.targetX : (Math.round(wrapX(localPlayer.targetX) * 10) / 10),
        targetY: ptFields ? ptFields.targetY : (Math.round(clampY(localPlayer.targetY) * 10) / 10),
        speed: clamp(Math.round(localPlayer.maxSpeed), 10, 1000),
        actionCount: localPlayer.actionCount,
        online: true,
        is_bot: false,
        monochrome: Boolean(params.hostMode && fbHostAuthenticated && fbHostMonoEnabled),
        updatedAt: ts
      };
      if (forceFull || markInput) {
        payload.lastInputAt = ts;
      }
      if (forceFull) {
        payload.createdAt = ts;
      }
      return payload;
    }

    function releaseOwnedSlotIfAny(slotId) {
      if (!fbDb || !fbUid || !isValidSlotId(slotId)) return Promise.resolve();
      try {
        return fbDb.ref("slots/" + slotId).transaction((cur) => {
          if (cur && typeof cur === "object" && cur.ownerUid === fbUid) {
            return null;
          }
          return;
        }).catch(() => {});
      } catch (_) {
        return Promise.resolve();
      }
    }

    function isAnyMiniGameOpen() {
      try {
        const host = (typeof window !== "undefined" && window.H2MiniGameHost) ? window.H2MiniGameHost : null;
        return Boolean(host && typeof host.isAnyActive === "function" && host.isAnyActive());
      } catch (_) {
        return false;
      }
    }

    function notifyExternalActivity(fromMiniGame) {
      const now = Date.now();
      lastActivityMs = now;
      if (fromMiniGame) {
        lastMiniGameInputMs = now;
      }
    }

    function sendFirebaseSlotHeartbeat() {
      if (!fbConnected || !fbDb || !fbUid || fbSlotId === null || isSleeping) return;
      const ts = (typeof window !== "undefined" && window.firebase && window.firebase.database && window.firebase.database.ServerValue)
        ? window.firebase.database.ServerValue.TIMESTAMP
        : Date.now();
      const nowHb = Date.now();
      lastFirebaseWriteMs = nowHb;
      try {
        const p = fbDb.ref("slots/" + fbSlotId).update({ updatedAt: ts, lastInputAt: ts });
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}
    }

    function cancelSlotOnDisconnect(slotIdOpt) {
      const target = slotIdOpt || fbOnDisconnectSlotId;
      if (!fbDb || !isValidSlotId(target)) {
        if (!slotIdOpt) fbOnDisconnectSlotId = null;
        return;
      }
      try {
        const od = fbDb.ref("slots/" + target).onDisconnect();
        if (od && typeof od.cancel === "function") {
          const p = od.cancel();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch (_) {}
      if (!slotIdOpt || fbOnDisconnectSlotId === target) {
        fbOnDisconnectSlotId = null;
      }
    }

    function armSlotOnDisconnect(slotId) {
      if (!fbDb || !isValidSlotId(slotId)) return;
      if (fbOnDisconnectSlotId && fbOnDisconnectSlotId !== slotId) {
        cancelSlotOnDisconnect(fbOnDisconnectSlotId);
      }
      try {
        const od = fbDb.ref("slots/" + slotId).onDisconnect();
        if (od && typeof od.remove === "function") {
          const p = od.remove();
          if (p && typeof p.catch === "function") p.catch(() => {});
          fbOnDisconnectSlotId = slotId;
        }
      } catch (_) {}
    }

    function purgeStaleRemotePlayers(nowMs) {
      const ghostMs = (Number(params.budget.webGhostTimeoutMin) || 6.0) * 60000.0;
      if (ghostMs <= 0 || remotePlayers.size === 0) return 0;
      let removed = 0;
      for (const [slotId, rp] of Array.from(remotePlayers.entries())) {
        if (!rp || slotId === FIREMOJI_HOST_SLOT_ID || rp.isBot) continue;
        const snap = slotSnapshots.get(slotId);
        const activityTs = (snap && Number(snap.lastInputAt || snap.updatedAt || 0)) || Number(rp.lastRemoteActivityMs || 0);
        if (activityTs > 0 && (nowMs - activityTs) > ghostMs) {
          spawnVanishEffect(rp);
          remotePlayers.delete(slotId);
          removed++;
        }
      }
      if (removed > 0) scheduleFirebaseUiRefresh();
      return removed;
    }

    function syncLocalPlayerToFirebase(forceFull, markInput = true) {
      if (!fbConnected || !fbDb || !fbUid || isSleeping) return;
      if (fbSlotId === null) {
        if (!fbClaimingSlot) claimFirebaseSlot();
        return;
      }
      if (portalChoirMode) {
        if (forceFull === "heartbeat") {
          lastActivityMs = Date.now();
          sendFirebaseSlotHeartbeat();
        }
        return;
      }
      const now = Date.now();
      if (markInput) lastActivityMs = now;
      const minDelay = Number(params.budget.rulesRateLimitMs) || 250;
      if (!forceFull && now - lastFirebaseWriteMs < minDelay) return;
      lastFirebaseWriteMs = now;

      const ref = fbDb.ref("slots/" + fbSlotId);
      const payload = buildLocalSlotPayload(Boolean(forceFull), Boolean(markInput));
      if (forceFull) {
        ref.set(payload).catch(() => {});
      } else {
        ref.update(payload).catch(() => {});
      }
    }

    function handleRemoteSlotUpsert(slotId, d) {
      if (!isValidSlotId(slotId) || !d || typeof d !== "object") return;
      slotSnapshots.set(slotId, d);
      if (slotId === fbSlotId) {
        if (d.ownerUid && d.ownerUid !== fbUid) {
          const prevSlot = fbSlotId;
          cancelSlotOnDisconnect(prevSlot);
          fbSlotId = null;
          fbEvicted = true;
          enterSleepMode("Ta créature a cédé sa place (#" + prevSlot + ") après inactivité — touche l'écran pour revenir !", { evicted: true, skipRemove: true });
          return;
        }
        if (needsRemakeOnNextClick) needsRemakeOnNextClick = false;
        return;
      }
      if (params.budget.syncRemoteAvatars === false) {
        remotePlayers.clear();
        scheduleFirebaseUiRefresh();
        return;
      }
      if (d.ownerUid === fbUid) return;
      const nowMs = Date.now();
      const ghostMs = (Number(params.budget.webGhostTimeoutMin) || 6.0) * 60000.0;
      const activityTs = Number(d.lastInputAt || d.updatedAt || 0);
      if (ghostMs > 0 && activityTs > 0 && nowMs - activityTs > ghostMs && !d.is_bot && slotId !== FIREMOJI_HOST_SLOT_ID) {
        return;
      }

      const type = CREATURE_TYPES.includes(d.creatureType) ? d.creatureType : "C";
      const seed = Number(d.seed) || 12345;
      const remoteIsPtero = isHybridPteroActive() && isPteroFirebaseEmoji(d.emoji);
      const remoteIsTache = !remoteIsPtero && isHybridTacheActive() && isTacheFirebaseEmoji(d.emoji);
      const remoteIsPaper = !remoteIsPtero && !remoteIsTache && isHybridPaperActive() && isPaperFirebaseEmoji(d.emoji);
      const remoteIsTadpole = !remoteIsPtero && !remoteIsTache && !remoteIsPaper && isHybridTadpoleActive() && isTadpoleFirebaseEmoji(d.emoji);
      const remoteIsOctopus = !remoteIsPtero && !remoteIsTache && !remoteIsPaper && !remoteIsTadpole && isHybridOctopusActive() && isOctopusFirebaseEmoji(d.emoji);
      const remotePteroPose = remoteIsPtero ? decodePteroFromFirebaseFields(d) : null;
      const nextOwnerUid = String(d.ownerUid || "");

      let rp = remotePlayers.get(slotId);
      if (rp && rp.ownerUid && nextOwnerUid && rp.ownerUid !== nextOwnerUid) {
        spawnVanishEffect(rp);
        remotePlayers.delete(slotId);
        rp = null;
      }
      if (!rp) {
        rp = createCreature(slotId, wrapX(d.x), clampY(d.y), type, false, String(d.name || "Visiteur"), seed);
        rp.ownerUid = nextOwnerUid;
        rp.targetX = wrapX(d.targetX ?? d.x);
        rp.targetY = clampY(d.targetY ?? d.y);
        rp.maxSpeed = clamp(Number(d.speed) || 245, 40, 900);
        rp.monochrome = Boolean(d.monochrome);
        rp.isBot = Boolean(d.is_bot);
        rp.online = d.online !== false;
        rp.lastRemoteActivityMs = activityTs || nowMs;
        if (remoteIsPtero && remotePteroPose) {
          rp.form = "ptero";
          const rpt = ensurePteroState(rp, true);
          rpt.pos = remotePteroPose.pos.slice();
          rpt.remotePos = remotePteroPose.pos.slice();
          rpt.yawDeg = remotePteroPose.yawDeg;
          rpt.remoteYawDeg = remotePteroPose.yawDeg;
        } else if (remoteIsTache) {
          rp.form = "tache";
          ensureLizardState(rp, true);
          ensureTacheState(rp, true);
          updateTacheEntity(rp, 0.016, getSkyConfig());
        } else if (remoteIsPaper) {
          rp.form = "paper";
          ensureLizardState(rp, true);
          ensurePaperState(rp, true);
          updatePaperEntity(rp, 0.016, getSkyConfig());
        } else if (remoteIsTadpole) {
          rp.form = "tadpole";
          ensureLizardState(rp, true);
          ensureTadpoleState(rp, true);
          updateTadpoleEntity(rp, 0.016, getSkyConfig());
        } else if (remoteIsOctopus) {
          rp.form = "octopus";
          ensureLizardState(rp, true);
          ensureOctopusState(rp, true);
          updateOctopusEntity(rp, 0.016, getSkyConfig());
        }
        remotePlayers.set(slotId, rp);
        spawnAppearEffect(rp);
        if (fbInitializedUsers && params.hostMode && fbHostAuthenticated && fbJoinNotifEnabled && !d.is_bot) {
          showToast("👋 Nouveau connecté : " + rp.name);
          playHostJoinSound();
        }
      } else {
        rp.ownerUid = nextOwnerUid || rp.ownerUid;
        rp.name = String(d.name || rp.name);
        rp.monochrome = Boolean(d.monochrome);
        rp.online = d.online !== false;
        rp.lastRemoteActivityMs = activityTs || nowMs;
        const prevForm = normalizeEntityForm(rp.form);
        const nextForm = remoteIsPtero ? "ptero" : (remoteIsTache ? "tache" : (remoteIsPaper ? "paper" : (remoteIsTadpole ? "tadpole" : (remoteIsOctopus ? "octopus" : "lizard"))));
        if (isAnyHybridActive() && prevForm !== nextForm) {
          rp.type = type;
          rp.genome = createRandomGenomeByType(type, mulberry32(seed));
          if (currentCrowdCount > 18 || countActiveMorphs() >= 3) {
            rp.seed = seed;
            rp.form = nextForm;
            rp.morph = null;
            initCreatureStructure(rp);
            if (nextForm === "ptero") {
              const rpt = ensurePteroState(rp, true);
              if (remotePteroPose) {
                rpt.pos = remotePteroPose.pos.slice();
                rpt.remotePos = remotePteroPose.pos.slice();
                rpt.yawDeg = remotePteroPose.yawDeg;
                rpt.remoteYawDeg = remotePteroPose.yawDeg;
              }
            } else if (nextForm === "tache") {
              ensureLizardState(rp, true);
              ensureTacheState(rp, true);
            } else if (nextForm === "paper") {
              ensureLizardState(rp, true);
              ensurePaperState(rp, true);
            } else if (nextForm === "tadpole") {
              ensureLizardState(rp, true);
              ensureTadpoleState(rp, true);
            } else if (nextForm === "octopus") {
              ensureLizardState(rp, true);
              ensureOctopusState(rp, true);
            } else {
              ensureLizardState(rp, true);
            }
            rp.appearAnim = { elapsed: 0, duration: 0.42, spinDir: (seed & 1) ? 1 : -1 };
          } else {
            startCreatureMorph(rp, nextForm, getSkyConfig(), { newSeed: seed, remotePose: remotePteroPose });
          }
        } else if (rp.type !== type || rp.seed !== seed) {
          const rng = mulberry32(seed);
          rp.type = type;
          rp.seed = seed;
          rp.genome = createRandomGenomeByType(type, rng);
          initCreatureStructure(rp);
          if (nextForm === "ptero") ensurePteroState(rp, true);
          else if (nextForm === "tache") ensureTacheState(rp, true);
          else if (nextForm === "paper") ensurePaperState(rp, true);
          else if (nextForm === "octopus") ensureOctopusState(rp, true);
        }
        if (nextForm === "ptero" && remotePteroPose) {
          const rpt = ensurePteroState(rp, false);
          rpt.remotePos = remotePteroPose.pos.slice();
          rpt.remoteYawDeg = remotePteroPose.yawDeg;
        } else {
          rp.targetX = wrapX(d.targetX ?? d.x);
          rp.targetY = clampY(d.targetY ?? d.y);
        }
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
        if (params.audioEnabled) {
          const minSwingAudioGap = currentCrowdCount > 30 ? 450 : (currentCrowdCount > 12 ? 220 : 0);
          const nowAudMs = Date.now();
          if (minSwingAudioGap === 0 || nowAudMs - lastRemoteSwingAudioMs >= minSwingAudioGap) {
            lastRemoteSwingAudioMs = nowAudMs;
            playLocalSwingSound(currentSwingScale, { requireRunningAudio: true });
          }
        }
      }
      scheduleFirebaseUiRefresh();
    }

    function handleRemoteSlotRemoved(slotId) {
      if (!isValidSlotId(slotId)) return;
      slotSnapshots.delete(slotId);
      if (slotId === fbSlotId) {
        if (params.hostMode && fbHostAuthenticated) {
          needsRemakeOnNextClick = true;
        } else if (fbInitializedUsers) {
          cancelSlotOnDisconnect(slotId);
          fbSlotId = null;
          fbEvicted = true;
          enterSleepMode("La salle a été réinitialisée — touche l'écran pour revenir !", { evicted: true, skipRemove: true });
        }
        return;
      }
      if (remotePlayers.has(slotId)) {
        const old = remotePlayers.get(slotId);
        if (old) spawnVanishEffect(old);
        remotePlayers.delete(slotId);
        scheduleFirebaseUiRefresh();
      }
    }

    function detachFirebaseListeners() {
      if (fbUsersRef) { try { fbUsersRef.off(); } catch (_) {} fbUsersRef = null; }
      if (fbMetaRef) { try { fbMetaRef.off(); } catch (_) {} fbMetaRef = null; }
      if (fbInfoConnRef) {
        try {
          if (fbInfoConnHandler) fbInfoConnRef.off("value", fbInfoConnHandler);
          else fbInfoConnRef.off();
        } catch (_) {}
        fbInfoConnRef = null;
        fbInfoConnHandler = null;
      }
      if (fbUiRefreshTimer) { clearTimeout(fbUiRefreshTimer); fbUiRefreshTimer = null; }
    }

    function attachFirebaseListeners() {
      if (!fbDb || !fbUid) return;
      detachFirebaseListeners();
      try {
        if (params.hostMode && fbHostAuthenticated) {
          fbDb.ref("meta/chatMode").onDisconnect().set(false);
          fbDb.ref("meta/swingWave").onDisconnect().remove();
        }
      } catch (_) {}
      try {
        fbInfoConnRef = fbDb.ref(".info/connected");
        fbInfoConnHandler = (snap) => {
          if (snap && snap.val() === true && fbConnected && !isSleeping) {
            if (fbSlotId !== null) armSlotOnDisconnect(fbSlotId);
            if (params.hostMode && fbHostAuthenticated) {
              try {
                fbDb.ref("meta/chatMode").onDisconnect().set(false);
                fbDb.ref("meta/swingWave").onDisconnect().remove();
              } catch (_) {}
            }
          }
        };
        fbInfoConnRef.on("value", fbInfoConnHandler);
      } catch (_) {
        fbInfoConnRef = null;
        fbInfoConnHandler = null;
      }

      fbMetaRef = fbDb.ref("meta");
      fbMetaRef.on("value", (snap) => {
        const meta = snap.val() || {};
        if (meta.budget && typeof meta.budget === "object") {
          const b = meta.budget;
          if (isGlobalBudgetEnabled()) {
            if (typeof b.globalCredits === "number") globalCredits = b.globalCredits;
            if (typeof b.globalCreditsMax === "number") params.budget.globalCreditsMax = b.globalCreditsMax;
          }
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

      fbUsersRef = fbDb.ref("slots");
      fbInitializedUsers = false;
      fbUsersRef.on("child_added", (snap) => handleRemoteSlotUpsert(snap.key, snap.val()));
      fbUsersRef.on("child_changed", (snap) => handleRemoteSlotUpsert(snap.key, snap.val()));
      fbUsersRef.on("child_removed", (snap) => handleRemoteSlotRemoved(snap.key));
      fbUsersRef.once("value", () => {
        fbInitializedUsers = true;
        scheduleFirebaseUiRefresh();
      });
    }

    function claimFirebaseSlot() {
      if (!fbConnected || !fbDb || !fbUid || isSleeping) return Promise.resolve(null);
      if (params.hostMode && fbHostAuthenticated) {
        fbSlotId = FIREMOJI_HOST_SLOT_ID;
        fbUnloadedSlot = false;
        fbEvicted = false;
        fbClaimingSlot = false;
        armSlotOnDisconnect(FIREMOJI_HOST_SLOT_ID);
        attachFirebaseListeners();
        lastFirebaseWriteMs = Date.now();
        fbDb.ref("slots/" + FIREMOJI_HOST_SLOT_ID).set(buildLocalSlotPayload(true, true)).catch(() => {});
        updateTopHudUi();
        return Promise.resolve(FIREMOJI_HOST_SLOT_ID);
      }
      if (fbClaimingSlot) return Promise.resolve(fbSlotId);
      fbClaimingSlot = true;

      return fbDb.ref("slots").once("value").then(async (snap) => {
        if (!fbConnected || isSleeping || !fbDb || !fbUid) {
          fbClaimingSlot = false;
          return null;
        }
        const raw = (snap && typeof snap.val === "function" ? snap.val() : null) || {};
        slotSnapshots.clear();

        let ownCand = null;
        const emptyIds = [];
        const botCands = [];
        const humanCands = [];
        for (let i = 1; i <= FIREMOJI_MAX_PUBLIC_SLOTS; i++) {
          const sid = String(i);
          const entry = raw[sid];
          if (!entry || typeof entry !== "object") {
            emptyIds.push({ id: sid, isEviction: false, isBotEviction: false });
          } else {
            slotSnapshots.set(sid, entry);
            if (entry.ownerUid === fbUid) {
              ownCand = { id: sid, isEviction: false, isBotEviction: false, ownerUid: fbUid };
            } else if (entry.is_bot) {
              botCands.push({
                id: sid,
                isEviction: true,
                isBotEviction: true,
                ownerUid: String(entry.ownerUid || ""),
                lastInputAt: Number(entry.lastInputAt || entry.updatedAt || 0)
              });
            } else {
              humanCands.push({
                id: sid,
                isEviction: true,
                isBotEviction: false,
                ownerUid: String(entry.ownerUid || ""),
                lastInputAt: Number(entry.lastInputAt || entry.updatedAt || 0),
                offlineScore: entry.online === false ? 0 : 1
              });
            }
          }
        }
        for (let i = emptyIds.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = emptyIds[i];
          emptyIds[i] = emptyIds[j];
          emptyIds[j] = tmp;
        }
        botCands.sort((a, b) => a.lastInputAt - b.lastInputAt);
        humanCands.sort((a, b) => (a.lastInputAt - b.lastInputAt) || (a.offlineScore - b.offlineScore));

        const candidates = [];
        if (ownCand) candidates.push(ownCand);
        for (let i = 0; i < emptyIds.length; i++) candidates.push(emptyIds[i]);
        for (let i = 0; i < botCands.length; i++) candidates.push(botCands[i]);
        for (let i = 0; i < humanCands.length; i++) candidates.push(humanCands[i]);
        const maxAttempts = Math.min(8, candidates.length);

        for (let k = 0; k < maxAttempts; k++) {
          if (!fbConnected || isSleeping || !fbDb || !fbUid) {
            fbClaimingSlot = false;
            return null;
          }
          const cand = candidates[k];
          try {
            const res = await fbDb.ref("slots/" + cand.id).transaction((cur) => {
              if (cur === null) {
                return buildLocalSlotPayload(true, true);
              }
              if (typeof cur === "object" && cur.ownerUid === fbUid) {
                return buildLocalSlotPayload(true, true);
              }
              if (typeof cur === "object" && cur.is_bot === true) {
                return buildLocalSlotPayload(true, true);
              }
              if (cand.isEviction && typeof cur === "object" && !cur.is_bot) {
                const curTs = Number(cur.lastInputAt || cur.updatedAt || 0);
                if (cur.ownerUid === cand.ownerUid && curTs === cand.lastInputAt) {
                  return buildLocalSlotPayload(true, true);
                }
              }
              return;
            });
            if (res && res.committed) {
              fbSlotId = cand.id;
              fbUnloadedSlot = false;
              fbEvicted = false;
              fbClaimingSlot = false;
              lastFirebaseWriteMs = Date.now();
              lastActivityMs = Date.now();
              armSlotOnDisconnect(fbSlotId);
              attachFirebaseListeners();
              updateTopHudUi();
              showToast("Connecté #" + fbSlotId);
              return fbSlotId;
            }
          } catch (_) {}
        }

        fbClaimingSlot = false;
        fbSlotId = null;
        fbEvicted = true;
        enterSleepMode("Salle complète (99/99 places actives) — touche l'écran dans un instant pour entrer !", { evicted: true, skipRemove: true });
        return null;
      }).catch(() => {
        fbClaimingSlot = false;
        return null;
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
          claimFirebaseSlot();
        }).catch(() => {
          fbConnecting = false;
          showToast("🔴 Non connecté");
        });
      }).catch(() => {
        fbConnecting = false;
        showToast("🔴 Non connecté");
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
      claimFirebaseSlot().then(() => {
        if (fbDb) fbDb.ref("meta/hostSession").set(fbHostSessionId).catch(() => {});
      });
      updateTopHudUi();
      updateModalUi();
      updateHostActionButtons();
      showToast("⚫ Hôte N&B connecté (" + fbUid.slice(0, 8) + "…)");
    }

    function disconnectFirebase() {
      detachFirebaseListeners();
      if (fbSleepOfflineTimer) { clearTimeout(fbSleepOfflineTimer); fbSleepOfflineTimer = null; }
      cancelSlotOnDisconnect(fbSlotId);
      if (fbDb && fbUid && fbSlotId !== null) {
        releaseOwnedSlotIfAny(fbSlotId);
      }
      fbSlotId = null;
      fbUnloadedSlot = false;
      fbClaimingSlot = false;
      fbEvicted = false;
      fbConnected = false;
      fbConnecting = false;
      remotePlayers.clear();
      slotSnapshots.clear();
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

    function enterSleepMode(reason, opts) {
      if (isSleeping) return;
      isSleeping = true;
      if (fbSleepOfflineTimer) { clearTimeout(fbSleepOfflineTimer); fbSleepOfflineTimer = null; }
      detachFirebaseListeners();
      const skipRemove = Boolean(opts && opts.skipRemove);
      const prevSlot = fbSlotId;
      cancelSlotOnDisconnect(prevSlot);
      fbSlotId = null;
      fbUnloadedSlot = false;
      fbClaimingSlot = false;
      remotePlayers.clear();
      slotSnapshots.clear();
      if (fbDb) {
        if (!skipRemove && fbUid && prevSlot !== null) {
          let settled = false;
          const finishOffline = () => {
            if (settled) return;
            settled = true;
            if (fbSleepOfflineTimer) { clearTimeout(fbSleepOfflineTimer); fbSleepOfflineTimer = null; }
            if (isSleeping && fbDb) {
              try { fbDb.goOffline(); } catch (_) {}
            }
          };
          fbSleepOfflineTimer = setTimeout(finishOffline, 450);
          releaseOwnedSlotIfAny(prevSlot).then(finishOffline, finishOffline);
        } else {
          try { fbDb.goOffline(); } catch (_) {}
        }
      }
      if (domSleep) {
        const msgEl = domSleep.querySelector(".h2-fm-sleep-msg");
        if (msgEl) msgEl.textContent = reason || "Connexion mise en veille pour préserver le réseau.";
        domSleep.classList.add("visible");
      }
    }

    function wakeFromSleep() {
      if (!isSleeping) return;
      if (fbSleepOfflineTimer) { clearTimeout(fbSleepOfflineTimer); fbSleepOfflineTimer = null; }
      isSleeping = false;
      fbEvicted = false;
      lastActivityMs = Date.now();
      hiddenSinceMs = 0;
      if (domSleep) domSleep.classList.remove("visible");
      if (fbDb) {
        try { fbDb.goOnline(); } catch (_) {}
        claimFirebaseSlot();
      }
    }

    // --- Modale Atelier Coupage Papier (dessin polygone libre + choix Papier simple / Ver + Poly RNG) ---
    let domPaperModal = null;
    let paperModalOpen = false;
    let paperDraftCutoutPoly = null;
    let paperDraftWormPoly = null;
    let paperDraftWormDir = null;
    let paperDraftMode = "amibe"; // "amibe" | "rng" | "cutout" | "worm"
    let paperModalFromTache = false;
    let paperPreviewSeed = 101;
    let paperModalSyncFn = null;

    function closePaperCutoutModal(willMorphAway) {
      paperModalOpen = false;
      if (domPaperModal) domPaperModal.classList.remove("visible");
      if (spriteFocus.waitingPaperModal) spriteFocus.waitingPaperModal = false;
      if (willMorphAway) {
        spriteFocus.active = false;
        spriteFocus.mode = "none";
      } else if (isDelegatedToMouchePtero()) {
        const mpRet = getMouchePteroApi();
        if (mpRet && typeof mpRet.returnToFlight === "function") mpRet.returnToFlight();
      }
    }

    function ensurePaperCutoutModal() {
      if (domPaperModal || typeof document === "undefined" || !document.body) return domPaperModal;
      const ov = document.createElement("div");
      ov.id = "h2-fm-paper-modal";
      ov.innerHTML = [
        '<div class="h2-fm-paper-card" role="dialog" aria-modal="true" aria-label="Éditer la forme">',
        '  <div class="h2-fm-paper-hdr">',
        '    <div>',
        '      <strong style="font-size:14px;color:#fef08a;display:inline-flex;align-items:center;gap:6px;">' + fmDoodleIcon("pencil") + ' Éditer la forme</strong>',
        '      <div style="font-size:11px;color:#94a3b8;">Dessine directement dans la zone ou choisis un mode</div>',
        '    </div>',
        '    <button type="button" class="h2-fm-mini-btn" data-pp-act="close" title="Fermer">' + fmDoodleIcon("close") + '</button>',
        '  </div>',
        '  <canvas class="h2-fm-paper-canvas" width="460" height="280"></canvas>',
        '  <div class="h2-fm-paper-row" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">',
        '    <button type="button" class="h2-fm-cam-btn" data-pp-mode="rng" data-pp-shape="rng">' + fmDoodleIcon("dice") + ' Forme coupée RNG</button>',
        '    <button type="button" class="h2-fm-cam-btn" data-pp-mode="cutout" data-pp-shape="custom">' + fmDoodleIcon("scissors") + ' Découper une forme</button>',
        '    <button type="button" class="h2-fm-cam-btn" data-pp-mode="worm" data-pp-motion="worm">' + fmDoodleIcon("worm") + ' Dessiner un ver</button>',
        '    <button type="button" class="h2-fm-cam-btn" data-pp-mode="amibe">' + fmDoodleIcon("amoeba") + ' Amibe</button>',
        '  </div>',
        '  <div class="h2-fm-paper-actions">',
        '    <div style="display:flex;gap:6px;flex-wrap:wrap;">',
        '      <button type="button" class="h2-fm-mini-btn" data-pp-act="clear">' + fmDoodleIcon("trash") + ' Effacer</button>',
        '    </div>',
        '    <div style="display:flex;gap:6px;">',
        '      <button type="button" class="h2-fm-mini-btn" data-pp-act="cancel">Annuler</button>',
        '      <button type="button" class="h2-fm-mini-btn primary" data-pp-act="apply">' + fmDoodleIcon("check") + ' Appliquer</button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join("");

      const stop = (ev) => { if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation(); };
      ov.addEventListener("pointerdown", stop);
      ov.addEventListener("pointermove", stop);
      ov.addEventListener("pointerup", stop);
      ov.addEventListener("wheel", stop);

      const cvs = ov.querySelector(".h2-fm-paper-canvas");
      const c2d = cvs && typeof cvs.getContext === "function" ? cvs.getContext("2d") : null;
      const W = 460;
      const Hc = 280;
      let drawingPts = [];
      let isDrawing = false;

      function drawPadPreview() {
        if (!c2d) return;
        c2d.clearRect(0, 0, W, Hc);
        c2d.fillStyle = "#0b1220";
        c2d.fillRect(0, 0, W, Hc);
        c2d.strokeStyle = "rgba(148,163,184,0.12)";
        c2d.lineWidth = 1;
        for (let gx = 20; gx < W; gx += 24) {
          c2d.beginPath(); c2d.moveTo(gx, 0); c2d.lineTo(gx, Hc); c2d.stroke();
        }
        for (let gy = 20; gy < Hc; gy += 24) {
          c2d.beginPath(); c2d.moveTo(0, gy); c2d.lineTo(W, gy); c2d.stroke();
        }
        c2d.strokeStyle = "rgba(250,204,21,0.18)";
        c2d.beginPath(); c2d.moveTo(W * 0.5, 14); c2d.lineTo(W * 0.5, Hc - 14); c2d.stroke();
        c2d.beginPath(); c2d.moveTo(14, Hc * 0.5); c2d.lineTo(W - 14, Hc * 0.5); c2d.stroke();

        const cx = W * 0.5;
        const cy = Hc * 0.5;
        const rad = Math.min(W, Hc) * 0.36;
        if (isDrawing && drawingPts.length >= 2) {
          c2d.strokeStyle = "#fde047";
          c2d.lineWidth = paperDraftMode === "worm" ? 12 : 2.5;
          c2d.lineCap = "round";
          c2d.lineJoin = "round";
          c2d.beginPath();
          for (let i = 0; i < drawingPts.length; i++) {
            const p = drawingPts[i];
            if (i === 0) c2d.moveTo(p.x, p.y);
            else c2d.lineTo(p.x, p.y);
          }
          c2d.stroke();
          return;
        }
        const drawHint = (txt) => {
          if (typeof c2d.fillText === "function") {
            c2d.fillStyle = "rgba(203,213,225,0.75)";
            c2d.font = "12px system-ui, sans-serif";
            c2d.textAlign = "center";
            c2d.fillText(txt, cx, cy + 4);
          }
        };
        if (paperDraftMode === "amibe") {
          c2d.fillStyle = "rgba(56,189,248,0.16)";
          c2d.strokeStyle = "#7dd3fc";
          c2d.lineWidth = 2.4;
          c2d.beginPath();
          const segs = 40;
          for (let i = 0; i <= segs; i++) {
            const a = (i / segs) * Math.PI * 2.0;
            const rr = rad * (0.68 + 0.16 * Math.sin(a * 3.0 + 0.4) + 0.08 * Math.cos(a * 5.0 - 0.7));
            const px = cx + Math.cos(a) * rr;
            const py = cy + Math.sin(a) * rr;
            if (i === 0) c2d.moveTo(px, py);
            else c2d.lineTo(px, py);
          }
          c2d.closePath();
          c2d.fill();
          c2d.stroke();
          c2d.fillStyle = "rgba(125,211,252,0.35)";
          c2d.beginPath(); c2d.arc(cx - rad * 0.2, cy - rad * 0.12, rad * 0.16, 0, Math.PI * 2); c2d.fill();
          c2d.beginPath(); c2d.arc(cx + rad * 0.22, cy + rad * 0.18, rad * 0.10, 0, Math.PI * 2); c2d.fill();
          drawHint("Amibe organique (dessine pour découper)");
          return;
        }
        let previewPoly = null;
        let fillCol = "rgba(250,204,21,0.26)";
        let strokeCol = "#fde047";
        if (paperDraftMode === "rng") {
          previewPoly = buildPaperRngPolygon(paperPreviewSeed);
          fillCol = "rgba(56,189,248,0.24)";
          strokeCol = "#7dd3fc";
        } else if (paperDraftMode === "worm") {
          previewPoly = (Array.isArray(paperDraftWormPoly) && paperDraftWormPoly.length >= 3) ? paperDraftWormPoly : null;
          fillCol = "rgba(134,239,172,0.28)";
          strokeCol = "#86efac";
          if (!previewPoly) {
            drawHint("Trace un trait libre pour dessiner un ver");
            return;
          }
        } else {
          previewPoly = (Array.isArray(paperDraftCutoutPoly) && paperDraftCutoutPoly.length >= 3) ? paperDraftCutoutPoly : null;
          if (!previewPoly) {
            drawHint("Dessine un contour pour découper la forme");
            return;
          }
        }
        if (previewPoly && previewPoly.length >= 3) {
          c2d.fillStyle = fillCol;
          c2d.strokeStyle = strokeCol;
          c2d.lineWidth = 2.4;
          c2d.beginPath();
          for (let i = 0; i < previewPoly.length; i++) {
            const px = cx + previewPoly[i].u * rad;
            const py = cy + previewPoly[i].v * rad;
            if (i === 0) c2d.moveTo(px, py);
            else c2d.lineTo(px, py);
          }
          c2d.closePath();
          c2d.fill();
          c2d.stroke();
          c2d.fillStyle = "#f8fafc";
          for (let i = 0; i < previewPoly.length; i++) {
            const px = cx + previewPoly[i].u * rad;
            const py = cy + previewPoly[i].v * rad;
            c2d.fillRect(px - 2.0, py - 2.0, 4, 4);
          }
        }
      }

      function syncModalUi() {
        const mBtns = ov.querySelectorAll("[data-pp-mode]");
        for (let i = 0; i < mBtns.length; i++) {
          mBtns[i].classList.toggle("active", mBtns[i].getAttribute("data-pp-mode") === paperDraftMode);
        }
        drawPadPreview();
      }
      paperModalSyncFn = syncModalUi;

      if (cvs && typeof cvs.addEventListener === "function") {
        const getPt = (e) => {
          const rect = typeof cvs.getBoundingClientRect === "function"
            ? cvs.getBoundingClientRect()
            : { left: 0, top: 0, width: W, height: Hc };
          const sx = W / Math.max(1, rect.width || W);
          const sy = Hc / Math.max(1, rect.height || Hc);
          return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
        };
        cvs.addEventListener("pointerdown", (e) => {
          stop(e);
          isDrawing = true;
          drawingPts = [getPt(e)];
          drawPadPreview();
        });
        cvs.addEventListener("pointermove", (e) => {
          if (!isDrawing) return;
          stop(e);
          const pt = getPt(e);
          const last = drawingPts[drawingPts.length - 1];
          if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3.5) {
            drawingPts.push(pt);
            drawPadPreview();
          }
        });
        const finishDraw = (e) => {
          if (!isDrawing) return;
          stop(e);
          isDrawing = false;
          if (drawingPts.length >= 2) {
            if (paperDraftMode === "worm") {
              const worm = buildWormPolygonFromStroke(drawingPts);
              if (worm && Array.isArray(worm.poly) && worm.poly.length >= 3) {
                paperDraftWormPoly = worm.poly;
                paperDraftWormDir = worm.headDir;
              }
            } else if (drawingPts.length >= 3) {
              if (paperDraftMode === "amibe" || paperDraftMode === "rng") {
                paperDraftMode = "cutout";
              }
              const norm = normalizeCustomPaperPolygon(drawingPts);
              if (norm) {
                paperDraftCutoutPoly = norm;
              }
            }
          }
          drawingPts = [];
          syncModalUi();
        };
        cvs.addEventListener("pointerup", finishDraw);
        cvs.addEventListener("pointercancel", finishDraw);
      }

      ov.addEventListener("click", (ev) => {
        stop(ev);
        if (ev.target === ov) {
          closePaperCutoutModal();
          return;
        }
        const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
        if (!btn) return;
        const modeAttr = btn.getAttribute("data-pp-mode");
        if (modeAttr) {
          if (modeAttr === "rng") {
            paperPreviewSeed = Math.floor(Math.random() * 0xffffff);
            paperDraftMode = "rng";
          } else if (modeAttr === "cutout") {
            paperDraftMode = "cutout";
          } else if (modeAttr === "worm") {
            paperDraftMode = "worm";
          } else if (modeAttr === "amibe") {
            paperDraftMode = "amibe";
          }
          syncModalUi();
          return;
        }
        const act = btn.getAttribute("data-pp-act");
        if (act === "close" || act === "cancel") {
          closePaperCutoutModal();
        } else if (act === "clear") {
          if (paperDraftMode === "worm") {
            paperDraftWormPoly = null;
            paperDraftWormDir = null;
          } else if (paperDraftMode === "cutout") {
            paperDraftCutoutPoly = null;
          } else {
            paperDraftCutoutPoly = null;
            paperDraftWormPoly = null;
            paperDraftWormDir = null;
            paperDraftMode = "cutout";
          }
          syncModalUi();
        } else if (act === "apply") {
          const nextMode = (paperDraftMode === "rng" || paperDraftMode === "cutout" || paperDraftMode === "worm") ? paperDraftMode : "amibe";
          let activePoly = null;
          let activeWormDir = null;
          if (nextMode === "worm") {
            if (Array.isArray(paperDraftWormPoly) && paperDraftWormPoly.length >= 3) {
              activePoly = paperDraftWormPoly.map((p) => ({ u: p.u, v: p.v }));
              activeWormDir = paperDraftWormDir ? { u: paperDraftWormDir.u, v: paperDraftWormDir.v } : { u: 1.0, v: 0.0 };
            } else {
              const defW = buildDefaultWormPolygon();
              activePoly = defW.poly;
              activeWormDir = defW.headDir;
            }
          } else if (nextMode === "cutout") {
            activePoly = (Array.isArray(paperDraftCutoutPoly) && paperDraftCutoutPoly.length >= 3)
              ? paperDraftCutoutPoly.map((p) => ({ u: p.u, v: p.v }))
              : buildPaperRngPolygon(paperPreviewSeed);
          }

          if (paperModalFromTache || !isHybridPaperActive()) {
            params.tacheShapeMode = nextMode;
            if (nextMode === "worm") {
              params.paperMotionMode = "worm";
              params.paperShapeSource = "custom";
              params.paperCustomPoly = activePoly;
              params.paperCustomWormDir = activeWormDir;
            } else if (nextMode === "cutout") {
              params.paperMotionMode = "paper";
              params.paperShapeSource = "custom";
              params.paperCustomPoly = activePoly;
              params.paperCustomWormDir = null;
            } else if (nextMode === "rng") {
              params.paperMotionMode = "paper";
              params.paperShapeSource = "rng";
              params.paperCustomWormDir = null;
              localPlayer.seed = paperPreviewSeed;
            } else {
              params.paperMotionMode = "paper";
            }
            closePaperCutoutModal(false);
            if (isHybridTacheActive() && !isTacheForm(localPlayer)) {
              rollNewRandomCreature(false, "tache", { skipToken: true });
            }
            if (nextMode === "rng") {
              localPlayer.seed = paperPreviewSeed;
            }
            if (nextMode !== "amibe") {
              ensurePaperState(localPlayer, true);
              if (localPlayer.paper) {
                localPlayer.paper.meshCache = null;
                localPlayer.paper.meshPolyRef = null;
              }
            } else if (localPlayer.paper) {
              localPlayer.paper.meshCache = null;
              localPlayer.paper.meshPolyRef = null;
            }
            syncAlienCamUi();
            persistStudioParams();
          } else if (nextMode === "amibe") {
            params.tacheShapeMode = "amibe";
            closePaperCutoutModal(isHybridTacheActive() && !isTacheForm(localPlayer));
            if (isHybridTacheActive() && !isTacheForm(localPlayer)) {
              rollNewRandomCreature(false, "tache", { skipToken: true });
            }
            syncAlienCamUi();
            persistStudioParams();
          } else {
            params.paperMotionMode = nextMode === "worm" ? "worm" : "paper";
            if (activePoly) {
              params.paperCustomPoly = activePoly;
              params.paperShapeSource = "custom";
              params.paperCustomWormDir = nextMode === "worm" ? activeWormDir : null;
            } else {
              params.paperShapeSource = "rng";
              params.paperCustomWormDir = null;
            }
            closePaperCutoutModal(isHybridPaperActive() && !isPaperForm(localPlayer));
            if (isHybridPaperActive()) {
              if (!isPaperForm(localPlayer)) {
                rollNewRandomCreature(false, "paper", { skipToken: true });
              }
              if (nextMode === "rng") {
                localPlayer.seed = paperPreviewSeed;
              }
              ensurePaperState(localPlayer, true);
              if (localPlayer.paper) {
                localPlayer.paper.meshCache = null;
                localPlayer.paper.meshPolyRef = null;
              }
            }
            syncAlienCamUi();
            persistStudioParams();
          }
          closeAlienMenu();
        }
      });

      document.body.appendChild(ov);
      domPaperModal = ov;
      return domPaperModal;
    }

    function openPaperCutoutModal(opts) {
      if (opts && opts.fromSprite) {
        unlockPaperForDiceFromSprite(true);
      }
      paperModalFromTache = Boolean(opts && opts.fromTache);
      const ov = ensurePaperCutoutModal();
      if (paperModalFromTache || !isHybridPaperActive()) {
        paperDraftMode = params.tacheShapeMode || "amibe";
      } else {
        paperDraftMode = params.paperMotionMode === "worm"
          ? "worm"
          : (params.paperShapeSource === "custom" ? "cutout" : "rng");
      }
      const savedPoly = Array.isArray(params.paperCustomPoly) && params.paperCustomPoly.length >= 3
        ? params.paperCustomPoly.map((p) => ({ u: p.u, v: p.v }))
        : null;
      paperDraftCutoutPoly = (paperDraftMode === "worm") ? null : savedPoly;
      paperDraftWormPoly = (paperDraftMode === "worm") ? savedPoly : null;
      paperDraftWormDir = params.paperCustomWormDir ? { u: params.paperCustomWormDir.u, v: params.paperCustomWormDir.v } : null;
      paperPreviewSeed = (localPlayer.seed >>> 0) || 101;
      paperModalOpen = true;
      if (ov) ov.classList.add("visible");
      if (paperModalSyncFn) paperModalSyncFn();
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

      if (!domAlienCam) {
        const nativeBubble = typeof document.getElementById === "function"
          ? document.getElementById("alien-action-bubble")
          : null;
        domAlienCam = document.createElement("div");
        domAlienCam.id = "h2-fm-alien-cam";
        domAlienCam.innerHTML = [
          '<div id="h2-fm-alien-simple">',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-preset="drone_drag">' + fmDoodleIcon("drag") + ' Glisser</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-preset="drone_tps_drag">' + fmDoodleIcon("lizard") + ' Suivre</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-preset="center_stick">' + fmDoodleIcon("target") + ' Cam centrale + stick</button>',
          '</div>',
          '<div id="h2-fm-alien-advanced">',
          '  <div class="h2-fm-cam-title">Caméra</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="center">🎯 Cam centrale</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="free">🕊️ Cam libre</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="drone">🛸 Drone 100%</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="drone_tps">🦎 Drone TPS (derrière)</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="drone_crea">🎬 Drone 100% créa</button>',
          '  <div class="h2-fm-crea-sub" id="h2-fm-crea-sub">',
          '    <button type="button" class="h2-fm-crea-btn" data-fm-crea="mix">✨ Mix complet</button>',
          '    <button type="button" class="h2-fm-crea-btn" data-fm-crea="cine">🎬 Ciné multi-plans</button>',
          '    <button type="button" class="h2-fm-crea-btn" data-fm-crea="fpv">🌀 FPV apesanteur</button>',
          '    <button type="button" class="h2-fm-crea-btn" data-fm-crea="social">🤝 Rencontres (2-shot)</button>',
          '  </div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-cam="drone_look">🛸👀 Drone regard libre</button>',
          '  <div class="h2-fm-cam-title" style="margin-top:4px;">Pilotage</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-drag="toggle">🦎 Clic &amp; glissé</button>',
          '  <div class="h2-fm-cam-title" style="margin-top:4px;">Scène</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-archi="toggle">🏛️ Détails archi</button>',
          '</div>',
          '<div id="h2-fm-alien-ptero" style="display:none;flex-direction:column;gap:5px;">',
          '  <div class="user-secret-setting" style="display:flex;flex-direction:column;gap:5px;">',
          '  <div class="h2-fm-cam-title">🛸 Vol Mobile 1 Doigt</div>',
          '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-mode="fps_stick_alt">🎮 Stick FPS Alt</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-mode="glide_steer">🪁 Vol plané</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-mode="look_tap_fly">👆 Regard + Tap</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-mode="auto_roam">🌀 Balade auto</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-mode="center" style="grid-column:1/-1;text-align:center;">🎯 Cam centrale fixe</button>',
          '  </div>',
          '  <div class="h2-fm-cam-title" style="margin-top:3px;">🎥 Vue &amp; Vitesse</div>',
          '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-view="tps">🦖 TPS</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-view="tps_cine">🎬 Ciné</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-view="fpv">👀 FPV</button>',
          '  </div>',
          '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-spd="slow">🐢 Doux</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-spd="normal">⚡ Normal</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-spd="fast">🚀 Vif</button>',
          '  </div>',
          '  <div class="h2-fm-cam-title" style="margin-top:3px;">⚙️ Options Scène &amp; Tactile</div>',
          '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-tog="invertPitch">↕️ Pitch avion</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-tog="wallCushion">🛡️ Coussin murs</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-tog="archi">🏛️ Détails archi</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pt-tog="showSprites">✨ Sprites 3D</button>',
          '  </div>',
          '  </div>',
          '  <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">',
          '    <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;"><label for="h2-fm-pt-scale-slider">Taille Ptéromouche</label><span id="h2-fm-pt-scale-val">0.72x</span></div>',
          '    <input id="h2-fm-pt-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="0.72" />',
          '  </div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pt-act="recenter">' + fmDoodleIcon("target") + ' Recentrer</button>',
          '</div>',
          '<div id="h2-fm-alien-tache" style="display:none;flex-direction:column;gap:5px;">',
          '  <div class="h2-fm-cam-title">Vue La Tache</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-tc-cam="topdown">' + fmDoodleIcon("topdown") + ' Vue dessus</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-tc-cam="center">' + fmDoodleIcon("target") + ' Caméra centrale</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-tc-act="edit_shape">' + fmDoodleIcon("pencil") + ' Éditer la forme</button>',
          '  <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">',
          '    <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;"><label for="h2-fm-tc-scale-slider">Taille Tache</label><span id="h2-fm-tc-scale-val">1.00x</span></div>',
          '    <input id="h2-fm-tc-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="1.00" />',
          '  </div>',
          '  <div id="h2-fm-tc-pilot-scene" style="display:flex;flex-direction:column;gap:5px;">',
          '    <div class="h2-fm-cam-title" style="margin-top:3px;">Pilotage &amp; Scène</div>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-tc-tog="drag">' + fmDoodleIcon("drag") + ' Clic &amp; glissé</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-tc-tog="archi">' + fmDoodleIcon("archi") + ' Détails archi</button>',
          '  </div>',
          '</div>',
          '<div id="h2-fm-alien-paper" style="display:none;flex-direction:column;gap:5px;">',
          '  <div class="h2-fm-cam-title">Vue Coupage Papier</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pp-cam="topdown">' + fmDoodleIcon("topdown") + ' Top-Down (angle droit)</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pp-cam="center">' + fmDoodleIcon("target") + ' Caméra centrale (zoom)</button>',
          '  <div class="h2-fm-cam-title" style="margin-top:3px;">Mouvement</div>',
          '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pp-motion="paper">' + fmDoodleIcon("paper") + ' Papier</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pp-motion="worm">' + fmDoodleIcon("worm") + ' Ver</button>',
          '  </div>',
          '  <div class="h2-fm-cam-title" style="margin-top:3px;">Découpe</div>',
          '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pp-shape="rng">' + fmDoodleIcon("dice") + ' Poly RNG</button>',
          '    <button type="button" class="h2-fm-cam-btn" data-fm-pp-shape="custom">' + fmDoodleIcon("scissors") + ' Dessiné</button>',
          '  </div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pp-act="atelier">' + fmDoodleIcon("pencil") + ' Ouvrir l\'Atelier Découpe</button>',
          '  <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">',
          '    <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;"><label for="h2-fm-pp-scale-slider">Taille Papier</label><span id="h2-fm-pp-scale-val">1.00x</span></div>',
          '    <input id="h2-fm-pp-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="1.00" />',
          '  </div>',
          '  <div class="h2-fm-cam-title" style="margin-top:3px;">Pilotage &amp; Scène</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pp-tog="drag">' + fmDoodleIcon("drag") + ' Clic &amp; glissé</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-pp-tog="archi">' + fmDoodleIcon("archi") + ' Détails archi</button>',
          '</div>',
          '<div id="h2-fm-alien-octopus" style="display:none;flex-direction:column;gap:5px;">',
          '  <div class="h2-fm-cam-title">Vue Poulpe Marcheur</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-oc-preset="stick_tps">' + fmDoodleIcon("octopus") + ' Suivre</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-oc-preset="center">' + fmDoodleIcon("target") + ' Caméra centrale</button>',
          '  <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">',
          '    <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;"><label for="h2-fm-oc-scale-slider">Taille Poulpe</label><span id="h2-fm-oc-scale-val">1.00x</span></div>',
          '    <input id="h2-fm-oc-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="1.00" />',
          '  </div>',
          '</div>',
          '<div id="h2-fm-alien-tadpole" style="display:none;flex-direction:column;gap:5px;">',
          '  <div class="h2-fm-cam-title">Vue Têtard Doodle</div>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-tp-cam="center">' + fmDoodleIcon("target") + ' Caméra centrale</button>',
          '  <button type="button" class="h2-fm-cam-btn" data-fm-tp-cam="topdown">' + fmDoodleIcon("topdown") + ' Vue dessus</button>',
          '  <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">',
          '    <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;"><label for="h2-fm-tp-scale-slider">Taille Têtard</label><span id="h2-fm-tp-scale-val">1.00x</span></div>',
          '    <input id="h2-fm-tp-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="1.00" />',
          '  </div>',
          '</div>'
        ].join("");
        const presetBtns = domAlienCam.querySelectorAll("[data-fm-preset]");
        for (let i = 0; i < presetBtns.length; i++) {
          const pb = presetBtns[i];
          pb.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const pk = pb.getAttribute("data-fm-preset") || "drone_drag";
            applyAlienPresetInternal(pk, true);
            persistStudioParams();
            closeAlienMenu();
          });
        }
        const camBtns = domAlienCam.querySelectorAll("[data-fm-cam]");
        for (let i = 0; i < camBtns.length; i++) {
          const b = camBtns[i];
          b.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const m = b.getAttribute("data-fm-cam") || "center";
            setCameraModeInternal(m, true);
            persistStudioParams();
            if (m !== "drone_crea") closeAlienMenu();
          });
        }
        const creaBtns = domAlienCam.querySelectorAll("[data-fm-crea]");
        for (let i = 0; i < creaBtns.length; i++) {
          const cb = creaBtns[i];
          cb.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const s = cb.getAttribute("data-fm-crea") || "mix";
            setDroneCreaStyleInternal(s, true);
            persistStudioParams();
            closeAlienMenu();
          });
        }
        const dragBtn = domAlienCam.querySelector("[data-fm-drag]");
        if (dragBtn) {
          dragBtn.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            setDragSteerInternal(!params.dragSteer, true);
            persistStudioParams();
            closeAlienMenu();
          });
        }
        const archiBtn = domAlienCam.querySelector("[data-fm-archi]");
        if (archiBtn) {
          archiBtn.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const archi = getArchiApi();
            if (archi && typeof archi.isActive === "function") {
              const nextOn = !archi.isActive();
              if (nextOn && typeof archi.setState === "function") {
                archi.setState({
                  reliefWalls: true,
                  trusses: true,
                  bench: true,
                  benchMask: true,
                  audio: true,
                  baes: false,
                  style: "decor",
                  showEdges: false,
                  opacity: 1.0
                }, { silent: true });
              } else if (typeof archi.setAll === "function") {
                archi.setAll(false, { silent: true });
              }
              api.notifyReliefChanged();
              syncAlienCamUi();
            }
            closeAlienMenu();
          });
        }
        const pteroWrap = domAlienCam.querySelector("#h2-fm-alien-ptero");
        if (pteroWrap) {
          pteroWrap.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
            if (!btn) return;
            const pm = btn.getAttribute("data-fm-pt-mode");
            if (pm) {
              const changed = pm !== params.pteroFlightMode;
              const prePose = changed ? captureLiveCamState() : null;
              if (prePose) {
                alienCamTransition.active = false;
                if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
                  activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
                }
              }
              params.pteroFlightMode = pm;
              if (prePose && isPteroForm(localPlayer)) {
                const ptLoc = ensurePteroState(localPlayer, false);
                if (pm === "center") {
                  clearDronePoseOverride();
                  droneEyePos = null;
                  droneTpsLook = null;
                  droneTpsUp = null;
                  isCameraCentered = true;
                  refreshCameraEyeAlignment();
                  aimCameraAtPoint(ptLoc.pos, 64.0, true, 0.016);
                  if (activeCamera) {
                    activeCamera.yawDeg = activeCamera.targetYawDeg;
                    activeCamera.pitchDeg = activeCamera.targetPitchDeg;
                    activeCamera.fov = activeCamera.targetFov || 64.0;
                  }
                } else {
                  droneEyePos = null;
                  droneTpsLook = null;
                  droneTpsUp = null;
                  const tgtF = params.pteroViewMode === "fpv" ? 82.0 : 78.0;
                  if (activeCamera) {
                    activeCamera.targetFov = tgtF;
                    activeCamera.fov = tgtF;
                  }
                  updateDroneCamera(0.016);
                }
                beginAlienCamTransition(prePose, 0.78);
              }
              syncAlienCamUi();
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const pv = btn.getAttribute("data-fm-pt-view");
            if (pv) {
              const changed = pv !== params.pteroViewMode || params.pteroFlightMode === "center";
              const prePose = changed ? captureLiveCamState() : null;
              if (prePose) {
                alienCamTransition.active = false;
                if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
                  activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
                }
              }
              params.pteroViewMode = pv;
              if (params.pteroFlightMode === "center") params.pteroFlightMode = "fps_stick_alt";
              if (prePose && isPteroForm(localPlayer)) {
                droneEyePos = null;
                droneTpsLook = null;
                droneTpsUp = null;
                const tgtF = pv === "fpv" ? 82.0 : 78.0;
                if (activeCamera) {
                  activeCamera.targetFov = tgtF;
                  activeCamera.fov = tgtF;
                }
                updateDroneCamera(0.016);
                beginAlienCamTransition(prePose, 0.75);
              }
              syncAlienCamUi();
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const ps = btn.getAttribute("data-fm-pt-spd");
            if (ps) {
              params.pteroSpeedTier = ps;
              syncAlienCamUi();
              closeAlienMenu();
              return;
            }
            const ptog = btn.getAttribute("data-fm-pt-tog");
            if (ptog === "archi") {
              const archi = getArchiApi();
              if (archi && typeof archi.isActive === "function") {
                const nextOn = !archi.isActive();
                if (nextOn && typeof archi.setState === "function") {
                  archi.setState({ reliefWalls: true, trusses: true, bench: true, benchMask: true, audio: true, baes: false, style: "decor", showEdges: false, opacity: 1.0, reliefAccent: 0.48 }, { silent: true });
                } else if (typeof archi.setAll === "function") {
                  archi.setAll(false, { silent: true });
                }
                api.notifyReliefChanged();
                syncAlienCamUi();
              }
              closeAlienMenu();
              return;
            }
            if (ptog === "invertPitch") {
              params.pteroInvertPitch = !params.pteroInvertPitch;
              syncAlienCamUi();
              closeAlienMenu();
              return;
            }
            if (ptog === "wallCushion") {
              params.pteroWallCushion = !params.pteroWallCushion;
              syncAlienCamUi();
              closeAlienMenu();
              return;
            }
            if (ptog === "showSprites") {
              params.showSprites = !params.showSprites;
              mpSpritesSyncDirty = true;
              if (!params.showSprites && fmSpritesRenderedOnSelf) clearFmSpritesFromRenderer();
              syncAlienCamUi();
              closeAlienMenu();
              return;
            }
            const pact = btn.getAttribute("data-fm-pt-act");
            if (pact === "recenter" && localPlayer.ptero) {
              const prePose = captureLiveCamState();
              alienCamTransition.active = false;
              if (activeCamera && activeCamera._poseOverride && activeCamera._poseOverride._alienBlend) {
                activeCamera._poseOverride = alienCamTransition.underlyingOverride || null;
              }
              localPlayer.ptero.pos = [0, 0.65, 0.12];
              localPlayer.ptero.yawDeg = 0;
              localPlayer.ptero.targetYawDeg = 0;
              localPlayer.ptero.pitchDeg = 0;
              localPlayer.ptero.targetPitchDeg = 0;
              localPlayer.ptero.rollDeg = 0;
              if (params.pteroFlightMode !== "center") {
                droneEyePos = null;
                droneTpsLook = null;
                droneTpsUp = null;
                updateDroneCamera(0.016);
              }
              beginAlienCamTransition(prePose, 0.72);
              closeAlienMenu();
            }
          });
          const sl = pteroWrap.querySelector("#h2-fm-pt-scale-slider");
          if (sl) {
            sl.addEventListener("input", (ev) => {
              if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
              params.pteroScale = clamp(Number(sl.value) || 0.72, 0.35, 2.5);
              syncAlienCamUi();
            });
          }
        }
        const tacheWrap = domAlienCam.querySelector("#h2-fm-alien-tache");
        if (tacheWrap) {
          tacheWrap.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
            if (!btn) return;
            const tcCam = btn.getAttribute("data-fm-tc-cam");
            if (tcCam) {
              setTacheCamModeInternal(tcCam, true);
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const tcAct = btn.getAttribute("data-fm-tc-act");
            if (tcAct === "edit_shape") {
              openPaperCutoutModal({ fromTache: true });
              closeAlienMenu();
              return;
            }
            const tcTog = btn.getAttribute("data-fm-tc-tog");
            if ((tcTog === "drag" || tcTog === "archi") && params.tacheHideDragArchi) {
              return;
            }
            if (tcTog === "drag") {
              setDragSteerInternal(!params.dragSteer, true);
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            if (tcTog === "archi") {
              const archi = getArchiApi();
              if (archi && typeof archi.isActive === "function") {
                const nextOn = !archi.isActive();
                if (nextOn && typeof archi.setState === "function") {
                  archi.setState({ reliefWalls: true, trusses: true, bench: true, benchMask: true, audio: true, baes: false, style: "decor", showEdges: false, opacity: 1.0, reliefAccent: 0.48 }, { silent: true });
                } else if (typeof archi.setAll === "function") {
                  archi.setAll(false, { silent: true });
                }
                api.notifyReliefChanged();
                syncAlienCamUi();
              }
              closeAlienMenu();
            }
          });
          const tcSl = tacheWrap.querySelector("#h2-fm-tc-scale-slider");
          if (tcSl) {
            tcSl.addEventListener("input", (ev) => {
              if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
              params.tacheScale = clamp(Number(tcSl.value) || 1.0, 0.35, 2.5);
              syncAlienCamUi();
              persistStudioParams();
            });
          }
        }
        const paperWrap = domAlienCam.querySelector("#h2-fm-alien-paper");
        if (paperWrap) {
          paperWrap.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
            if (!btn) return;
            const ppCam = btn.getAttribute("data-fm-pp-cam");
            if (ppCam) {
              setPaperCamModeInternal(ppCam, true);
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const ppMot = btn.getAttribute("data-fm-pp-motion");
            if (ppMot) {
              params.paperMotionMode = ppMot === "worm" ? "worm" : "paper";
              syncAlienCamUi();
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const ppShp = btn.getAttribute("data-fm-pp-shape");
            if (ppShp) {
              if (ppShp === "custom" && (!Array.isArray(params.paperCustomPoly) || params.paperCustomPoly.length < 3)) {
                openPaperCutoutModal();
                closeAlienMenu();
                return;
              }
              params.paperShapeSource = ppShp === "custom" ? "custom" : "rng";
              if (localPlayer.paper) localPlayer.paper.meshCache = null;
              syncAlienCamUi();
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            const ppAct = btn.getAttribute("data-fm-pp-act");
            if (ppAct === "atelier") {
              openPaperCutoutModal();
              closeAlienMenu();
              return;
            }
            const ppTog = btn.getAttribute("data-fm-pp-tog");
            if (ppTog === "drag") {
              setDragSteerInternal(!params.dragSteer, true);
              persistStudioParams();
              closeAlienMenu();
              return;
            }
            if (ppTog === "archi") {
              const archi = getArchiApi();
              if (archi && typeof archi.isActive === "function") {
                const nextOn = !archi.isActive();
                if (nextOn && typeof archi.setState === "function") {
                  archi.setState({ reliefWalls: true, trusses: true, bench: true, benchMask: true, audio: true, baes: false, style: "decor", showEdges: false, opacity: 1.0, reliefAccent: 0.48 }, { silent: true });
                } else if (typeof archi.setAll === "function") {
                  archi.setAll(false, { silent: true });
                }
                api.notifyReliefChanged();
                syncAlienCamUi();
              }
              closeAlienMenu();
            }
          });
          const ppSl = paperWrap.querySelector("#h2-fm-pp-scale-slider");
          if (ppSl) {
            ppSl.addEventListener("input", (ev) => {
              if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
              params.paperScale = clamp(Number(ppSl.value) || 1.0, 0.35, 2.5);
              syncAlienCamUi();
              persistStudioParams();
            });
          }
        }
        const octopusWrap = domAlienCam.querySelector("#h2-fm-alien-octopus");
        if (octopusWrap) {
          octopusWrap.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
            if (!btn) return;
            const ocPre = btn.getAttribute("data-fm-oc-preset");
            if (ocPre) {
              if (ocPre === "center") {
                setCameraModeInternal("center", true);
              } else {
                applyAlienPresetInternal(ocPre, true);
              }
              persistStudioParams();
              closeAlienMenu();
              return;
            }
          });
          const ocSl = octopusWrap.querySelector("#h2-fm-oc-scale-slider");
          if (ocSl) {
            ocSl.addEventListener("input", (ev) => {
              if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
              params.octopusScale = clamp(Number(ocSl.value) || 1.0, 0.35, 2.5);
              syncAlienCamUi();
              persistStudioParams();
            });
          }
        }
        const tadpoleWrap = domAlienCam.querySelector("#h2-fm-alien-tadpole");
        if (tadpoleWrap) {
          tadpoleWrap.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
            if (!btn) return;
            const tpCam = btn.getAttribute("data-fm-tp-cam");
            if (tpCam) {
              setTadpoleCamModeInternal(tpCam, true);
              persistStudioParams();
              closeAlienMenu();
              return;
            }
          });
          const tpSl = tadpoleWrap.querySelector("#h2-fm-tp-scale-slider");
          if (tpSl) {
            tpSl.addEventListener("input", (ev) => {
              if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
              params.tadpoleScale = clamp(Number(tpSl.value) || 1.0, 0.35, 2.5);
              syncAlienCamUi();
              persistStudioParams();
            });
          }
        }
        if (nativeBubble && typeof nativeBubble.appendChild === "function") {
          nativeBubble.appendChild(domAlienCam);
        } else {
          domAlienCam.classList.add("is-floating");
          domAlienBtn = document.createElement("button");
          domAlienBtn.id = "h2-fm-alien-btn";
          domAlienBtn.type = "button";
          domAlienBtn.title = "Modes caméra (Alien)";
          domAlienBtn.innerHTML = fmDoodleIcon("alien");
          let floatingAlienClicks = [];
          domAlienBtn.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            const nowMs = nowPerf();
            floatingAlienClicks.push(nowMs);
            while (floatingAlienClicks.length > 0 && nowMs - floatingAlienClicks[0] > 2000) {
              floatingAlienClicks.shift();
            }
            if (floatingAlienClicks.length >= 5) {
              floatingAlienClicks = [];
              if (typeof document !== "undefined" && document.body) {
                const unlocked = document.body.classList.toggle("h2-user-secret-unlocked");
                if (unlocked) {
                  alienCamOpen = true;
                  if (domAlienCam) domAlienCam.classList.add("visible");
                }
                showToast(unlocked ? "Paramètres cachés déverrouillés" : "Paramètres cachés masqués");
              }
              return;
            }
            alienCamOpen = !alienCamOpen;
            if (domAlienCam) domAlienCam.classList.toggle("visible", alienCamOpen);
          });
          document.body.appendChild(domAlienBtn);
          document.body.appendChild(domAlienCam);
        }
        syncAlienCamUi();
      }

      if (!domActionBar) {
        const showSettingsBtn = !isUserMode || Boolean(params.hostMode);
        domActionBar = document.createElement("div");
        domActionBar.id = "h2-fm-action-bar";
        const btnsHtml = [
          '<div class="h2-fm-energy-pill" id="h2-fm-energy-pill" title="Énergie d\'action">',
          '  <div class="h2-fm-bhdr"><span>' + fmDoodleIcon("bolt") + '</span><span id="h2-fm-user-num">15/15</span></div>',
          '  <div class="h2-fm-bbg"><div class="h2-fm-bfill" id="h2-fm-user-bar"></div></div>',
          '</div>',
          '<button class="h2-fm-round-btn dice" id="h2-fm-btn-dice" type="button" title="Tirer une nouvelle bestiole (C·F·G·H)">' + fmDoodleIcon("dice") + '</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-center" type="button" title="Viser / Zoomer sur ma créature">' + fmDoodleIcon("loupe") + '</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-host-swing" type="button" title="Maintenir pour Onde Swing 360° (Hôte)" style="display:none;">' + fmDoodleIcon("swirl") + '</button>',
          '<button class="h2-fm-round-btn" id="h2-fm-btn-host-chat" type="button" title="Écrire un message (Mode Chat)" style="display:none;">' + fmDoodleIcon("chat") + '</button>'
        ];
        if (showSettingsBtn) {
          btnsHtml.push('<button class="h2-fm-round-btn" id="h2-fm-btn-settings" type="button" title="Paramètres Écosystème &amp; Hôte">' + fmDoodleIcon("gear") + '</button>');
        }
        domActionBar.innerHTML = btnsHtml.join("");
        document.body.appendChild(domActionBar);
        domEnergyBar = domActionBar.querySelector("#h2-fm-user-bar");
        domEnergyNum = domActionBar.querySelector("#h2-fm-user-num");
        domDiceBtn = domActionBar.querySelector("#h2-fm-btn-dice");
        lastEnergyPct = -1;
        lastEnergyText = "";
        lastDiceLocked = null;

        if (domDiceBtn) {
          domDiceBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            unlockSwingAudioOnGesture();
            rollNewRandomCreature(false, null, { fromDiceUi: true });
            updateHudGauges();
          });
        }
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
        const btnSettings = domActionBar.querySelector("#h2-fm-btn-settings");
        if (btnSettings) {
          btnSettings.addEventListener("click", (e) => {
            e.stopPropagation();
            updateModalUi();
            if (domModal) domModal.classList.add("visible");
          });
        }
      }

      if (!domExpr) {
        domExpr = document.createElement("div");
        domExpr.id = "h2-fm-expr";
        domExpr.innerHTML = [
          '<div id="h2-fm-expr-choices" style="display:flex;gap:6px;"></div>',
          '<div id="h2-fm-chat-wrap">',
          '  <input id="h2-fm-chat-input" type="text" maxlength="60" placeholder="Écrire un message (60 car.)…" autocomplete="off" />',
          '  <span id="h2-fm-chat-count">0/60</span>',
          '  <button id="h2-fm-chat-send" class="h2-fm-mini-btn primary" type="button">' + fmDoodleIcon("send") + '</button>',
          '</div>',
          '<button id="h2-fm-expr-close" class="h2-fm-mini-btn" type="button">' + fmDoodleIcon("close") + '</button>'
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
            '    <div><div style="font-size:11px;opacity:0.8;margin-bottom:4px;">gamme</div><select id="h2-fm-h-scale"><option value="pelog_selisir">Selisir</option><option value="slendro">Sléndro</option><option value="pelog_tembung">Tembung</option><option value="pelog_bem">Bem</option><option value="georgian_g">Géorgienne</option><option value="off">Off</option></select></div>',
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
            remotePlayers.forEach((rp, slotId) => {
              if (slotId !== FIREMOJI_HOST_SLOT_ID && !rp.isBot && wrapDist(rp.x, rp.y, WORLD_W * 0.5, WORLD_H * 0.5) < 420) {
                nulls[slotId] = null;
                count++;
              }
            });
            if (count > 0) fbDb.ref("slots").update(nulls).catch(() => {});
            showToast("🎯 Purgé au centre : " + count);
          });
          domModal.querySelector("#h2-fm-h-purge-inact").addEventListener("click", () => {
            if (!fbDb || !fbHostAuthenticated) return;
            fbDb.ref("slots").once("value").then((snap) => {
              const raw = snap.val() || {};
              const nulls = {};
              const nowMs = Date.now();
              let count = 0;
              Object.keys(raw).forEach((slotId) => {
                if (slotId === FIREMOJI_HOST_SLOT_ID) return;
                const d = raw[slotId];
                const actTs = d ? Number(d.lastInputAt || d.updatedAt || 0) : 0;
                if (d && !d.is_bot && actTs > 0 && (nowMs - actTs) > 600000) {
                  nulls[slotId] = null;
                  count++;
                }
              });
              if (count > 0) fbDb.ref("slots").update(nulls).catch(() => {});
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
            fbDb.ref("slots").remove().then(() => {
              fbSlotId = FIREMOJI_HOST_SLOT_ID;
              syncLocalPlayerToFirebase(true);
              showToast("🧹 Base /slots (0..99) purgée");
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
        domSleep.innerHTML = '<div class="h2-fm-sleep-card"><h3 style="margin:0 0 8px;">💤 Mise en veille</h3><p class="h2-fm-sleep-msg" style="margin:0 0 14px;font-size:13px;opacity:0.85;"></p><button id="h2-fm-wake-btn" class="h2-fm-mini-btn primary" type="button">⚡ Reprendre la session</button></div>';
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
      const vocabKey = currentVocabulary.join("|");
      if (box._vocabKey === vocabKey && box.children && box.children.length === currentVocabulary.length) return;
      box._vocabKey = vocabKey;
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
      // Le cadre supérieur de la bestiole est retiré ; seule la barre d'énergie reste en bas à gauche des boutons.
    }

    function updateHudGauges() {
      if (!domActionBar || !params.enabled) return;
      const uMax = Math.max(1, Number(params.budget.userCreditsMax) || 15);
      const pct = Math.round(clamp(userCredits / uMax, 0, 1) * 100);
      const txt = `${Math.floor(userCredits)}/${uMax}`;
      if (domEnergyBar && pct !== lastEnergyPct) {
        lastEnergyPct = pct;
        domEnergyBar.style.width = pct + "%";
      }
      if (domEnergyNum && txt !== lastEnergyText) {
        lastEnergyText = txt;
        domEnergyNum.textContent = txt;
      }
      const diceLocked = isDiceMorphLocked();
      if (domDiceBtn && diceLocked !== lastDiceLocked) {
        lastDiceLocked = diceLocked;
        if (domDiceBtn.classList && typeof domDiceBtn.classList.toggle === "function") {
          domDiceBtn.classList.toggle("is-morph-locked", diceLocked);
        }
        if (typeof domDiceBtn.setAttribute === "function") {
          domDiceBtn.setAttribute("aria-disabled", diceLocked ? "true" : "false");
        }
      }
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
      if (domActionBar) domActionBar.classList.toggle("visible", show);
      if (domAlienBtn) domAlienBtn.classList.toggle("visible", show);
      if (!show && domAlienCam && domAlienCam.classList && typeof domAlienCam.classList.contains === "function" && domAlienCam.classList.contains("is-floating")) {
        alienCamOpen = false;
        domAlienCam.classList.remove("visible");
      }
      if (!params.enabled) {
        if (domExpr) domExpr.classList.remove("visible");
        if (domModal) domModal.classList.remove("visible");
        if (domOverlay) domOverlay.style.display = "none";
      } else if (domOverlay) {
        domOverlay.style.display = "block";
      }
      syncAlienCamUi();
      const mpHud = getMouchePteroApi();
      if (mpHud && typeof mpHud.refreshReverseBadgeLayout === "function") {
        mpHud.refreshReverseBadgeLayout();
      }
    }

    // --- Primitives de rendu 3D tangentiel haute-fidélité ---
    function emitLocalPt(fr, lx, ly, lift) {
      const s = PX_TO_M * params.size * (fr.crowdMul || 1.0) * fr.scaleK;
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
      if (lz.lastSyncedX !== undefined && wrapDist(lz.lastSyncedX, lz.lastSyncedY, c.x, c.y) > 45.0) {
        rebuildLizardTrail(c, lz, scfg);
      }
      const tr = lz.traits;
      const mono = Boolean(c.monochrome);
      const isEu = Boolean(c.isLocalEuBot);
      const baseRgb = mono ? [0.88, 0.90, 0.93] : tr.baseRgb;
      const darkRgb = mono ? [0.24, 0.26, 0.30] : tr.darkRgb;
      const crestRgb = mono ? [1.0, 1.0, 1.0] : tr.crestRgb;
      const whiteRgb = mono ? [0.96, 0.96, 0.96] : (tr.whiteRgb || [0.97, 0.98, 1.0]);
      const effSize = LIZARD_BASE_SCALE * tr.sizeMult * getEffectiveSize(c) * popScale;
      const spine = lz.spine;
      const lizLowLod = c !== localPlayer && (currentCrowdCount > 24 || (Number.isFinite(c._camDist) && c._camDist > 2.2));
      const diskSegs = lizLowLod ? 4 : (IS_MOBILE ? 5 : 6);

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
      if (!lizLowLod) {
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
          emitter.emitDisk(fc, fn, rr, ff, fRadius, fRadius, diskSegs, 0, 0, 0, (leg.stepping ? 0.16 : 0.25) * alphaMul);
        }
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

        if (!lizLowLod) {
          const jDir = vNorm(projectToPlane(dirUpper, legNorm));
          const jSide = vNorm(vCross(jDir, legNorm));
          const kneeRgb = (isEu && !mono) ? whiteRgb : [baseRgb[0] * 0.85, baseRgb[1] * 0.85, baseRgb[2] * 0.85];
          emitter.emitDisk(kneePos, legNorm, jSide, jDir, limbW2 * 1.15, limbW2 * 1.15, diskSegs, kneeRgb[0], kneeRgb[1], kneeRgb[2], 0.98 * alphaMul);
        }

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
        const euWhiteBand = isEu && !mono && (i === 2 || i === 5 || i === 8 || i === 11);
        const lCol = euWhiteBand ? whiteRgb : [baseRgb[0] * stripe, baseRgb[1] * stripe, baseRgb[2] * stripe];
        const rCol = euWhiteBand ? [0.86, 0.91, 1.0] : [darkRgb[0] * stripe, darkRgb[1] * stripe, darkRgb[2] * stripe];
        emitter.quad(l0, c0, c1, l1, lCol[0], lCol[1], lCol[2], alphaMul);
        emitter.quad(c0, r0, r1, c1, rCol[0], rCol[1], rCol[2], alphaMul);

        if (i >= 2 && i <= 9) {
          const finH = isEu ? 0.013 : 0.008;
          const fin0 = vAddScaled(c0, s0.normal, finH * k0);
          const fin1 = vAddScaled(c1, s1.normal, finH * k1);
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
        emitter.emitDisk(eCenter, head.normal, head.right, eyeForward, eyeR, eyeR, diskSegs, 0.98, 0.96, 0.85, alphaMul);
        const pCenter = vAddScaled(eCenter, head.normal, 0.003 * kh);
        emitter.emitDisk(pCenter, head.normal, head.right, eyeForward, eyeR * 0.52, eyeR * 0.52, diskSegs, 0.05, 0.06, 0.08, alphaMul);
      }
    }

    function emitEuStarCrown3D(c, scfg, popScale, alphaMul) {
      if (!c || !c.isLocalEuBot) return;
      const mono = Boolean(c.monochrome);
      const safeDir = (vec, fallback) => {
        if (!vec) return fallback.slice();
        const l = Math.hypot(vec[0], vec[1], vec[2]);
        return l > 1e-4 ? [vec[0] / l, vec[1] / l, vec[2] / l] : fallback.slice();
      };
      const safeTangent = (vec, nrm) => {
        const p = projectToPlane(vec, nrm);
        const l = Math.hypot(p[0], p[1], p[2]);
        return l > 1e-4 ? [p[0] / l, p[1] / l, p[2] / l] : buildAnyTangent(nrm);
      };

      let headCenter;
      let nrm;
      let fwd;
      let right;
      let orbitR;
      let baseLift;
      let starScale;

      if (isPteroForm(c)) {
        const pt = ensurePteroState(c, false);
        const tr = pt.traits;
        const sc = (Number.isFinite(pt.syncedScale) && pt.syncedScale > 0
          ? (0.13 * pt.syncedScale * popScale)
          : (0.13 * clamp(0.55 * (tr.sizeMult || 1.0), 0.38, 1.15) * params.size * popScale)) * getCrowdScaleForEntity(c);
        const fwd0 = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.72);
        let right0 = vCross(fwd0, [0, 1, 0]);
        right0 = Math.hypot(right0[0], right0[1], right0[2]) < 1e-4 ? [1, 0, 0] : vNorm(right0);
        const up0 = vNorm(vCross(right0, fwd0));
        const barrelDeg = pt.barrelRollTimer > 0 ? (1.0 - pt.barrelRollTimer / 0.95) * 360.0 : 0.0;
        const totalRollRad = ((pt.rollDeg + barrelDeg) * Math.PI) / 180.0;
        const cr = Math.cos(totalRollRad);
        const sr = Math.sin(totalRollRad);
        right = [
          right0[0] * cr + up0[0] * sr,
          right0[1] * cr + up0[1] * sr,
          right0[2] * cr + up0[2] * sr
        ];
        nrm = [
          -right0[0] * sr + up0[0] * cr,
          -right0[1] * sr + up0[1] * cr,
          -right0[2] * sr + up0[2] * cr
        ];
        fwd = fwd0;
        headCenter = [
          pt.pos[0] + (fwd[0] * 0.84 + nrm[0] * 0.24) * sc,
          pt.pos[1] + (fwd[1] * 0.84 + nrm[1] * 0.24) * sc,
          pt.pos[2] + (fwd[2] * 0.84 + nrm[2] * 0.24) * sc
        ];
        orbitR = Math.max(0.058, 0.72 * sc);
        baseLift = Math.max(0.032, 0.36 * sc);
        starScale = Math.max(0.68, sc * 8.5);
      } else if (isOctopusForm(c)) {
        const lz = ensureLizardState(c, false);
        const oc = ensureOctopusState(c, false);
        const effScale = getEffectiveOctopusScale(oc) * popScale;
        nrm = safeDir(oc.smoothNormal || lz.normal, [0, 1, 0]);
        fwd = safeTangent(lz.forward || [0, 0, -1], nrm);
        right = safeDir(vCross(fwd, nrm), buildAnyTangent(nrm));
        headCenter = oc.headPos ? oc.headPos.slice() : vAddScaled(lz.pos, nrm, 0.088 * effScale);
        orbitR = Math.max(0.072, 0.056 * effScale * 1.48);
        baseLift = 0.072 * effScale * 0.92;
        starScale = Math.max(0.75, effScale * 0.95);
      } else if (isTacheForm(c)) {
        const lz = ensureLizardState(c, false);
        const tc = ensureTacheState(c, false);
        const R = getEffectiveTacheRadius(tc, popScale);
        nrm = safeDir(tc.smoothNormal || lz.normal, [0, 1, 0]);
        fwd = safeTangent(lz.forward || [0, 0, -1], nrm);
        right = safeDir(vCross(fwd, nrm), buildAnyTangent(nrm));
        headCenter = vAddScaled(tc.smoothCenter || lz.pos, fwd, R * 0.32);
        orbitR = Math.max(0.062, R * 0.72);
        baseLift = Math.max(0.036, R * 0.42);
        starScale = Math.max(0.72, R * 8.2);
      } else if (isPaperForm(c)) {
        const lz = ensureLizardState(c, false);
        const pp = ensurePaperState(c, false);
        const R = 0.145 * getEffectivePaperScale(pp, popScale);
        nrm = safeDir(pp.smoothNormal || lz.normal, [0, 1, 0]);
        fwd = safeTangent(lz.forward || [0, 0, -1], nrm);
        right = safeDir(vCross(fwd, nrm), buildAnyTangent(nrm));
        headCenter = vAddScaled(pp.smoothCenter || lz.pos, fwd, R * 0.24);
        orbitR = Math.max(0.064, R * 0.56);
        baseLift = Math.max(0.038, R * 0.30);
        starScale = Math.max(0.75, R * 5.6);
      } else if (isTadpoleForm(c)) {
        const lz = ensureLizardState(c, false);
        const tp = ensureTadpoleState(c, false);
        const R = getEffectiveTadpoleRadius(tp, popScale);
        nrm = safeDir(tp.smoothNormal || lz.normal, [0, 1, 0]);
        fwd = safeTangent(lz.forward || [0, 0, -1], nrm);
        right = safeDir(vCross(fwd, nrm), buildAnyTangent(nrm));
        headCenter = vAddScaled(tp.smoothCenter || lz.pos, fwd, R * 0.35);
        orbitR = Math.max(0.062, R * 0.90);
        baseLift = Math.max(0.036, R * 0.45);
        starScale = Math.max(0.72, R * 8.6);
      } else {
        const lz = ensureLizardState(c, false);
        const spine = lz.spine;
        if (!spine || spine.length < 2) return;
        const head = spine[1];
        const snout = spine[0];
        const effSize = LIZARD_BASE_SCALE * getEffectiveSize(c) * lz.traits.sizeMult * popScale;
        const kh = effSize * head.scaleK;
        headCenter = head.pos;
        nrm = safeDir(head.normal, [0, 1, 0]);
        fwd = safeDir(vSub(snout.pos, head.pos), safeTangent(lz.forward || [0, 0, -1], nrm));
        right = safeDir(head.right, safeDir(vCross(fwd, nrm), buildAnyTangent(nrm)));
        orbitR = 0.062 * kh;
        baseLift = 0.048 * kh;
        starScale = kh;
      }

      const camPose = (activeCamera && typeof activeCamera.getEffectivePose === "function")
        ? activeCamera.getEffectivePose()
        : null;
      const camPos = (camPose && Array.isArray(camPose.position)) ? camPose.position : null;

      const starCount = 7;
      const spin = simTime * 1.15 + (c.swing ? (c.swingEnv || 0) * 3.2 : 0.0);
      const rLong = 0.0175 * starScale;
      const rShort = 0.0052 * starScale;
      const rDiag = 0.0110 * starScale;
      const goldRgb = [1.0, 0.84, 0.10];
      const whiteRgb = [0.98, 0.99, 1.0];

      for (let si = 0; si < starCount; si++) {
        const ang = (si / starCount) * Math.PI * 2.0 + spin;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const bob = Math.sin(simTime * 3.4 + si * 1.3) * 0.0055 * starScale;
        const scCenter = [
          headCenter[0] + (right[0] * ca + fwd[0] * sa) * orbitR + nrm[0] * (baseLift + bob),
          headCenter[1] + (right[1] * ca + fwd[1] * sa) * orbitR + nrm[1] * (baseLift + bob),
          headCenter[2] + (right[2] * ca + fwd[2] * sa) * orbitR + nrm[2] * (baseLift + bob)
        ];
        const isWhiteStar = (si % 2 === 1);
        const sCol = mono ? [1.0, 1.0, 1.0] : (isWhiteStar ? whiteRgb : goldRgb);
        const cCol = mono ? [1.0, 1.0, 1.0] : (isWhiteStar ? goldRgb : whiteRgb);

        let faceNorm = nrm;
        let ax1 = right;
        let ax2 = fwd;
        if (camPos) {
          const toCam = vSub(camPos, scCenter);
          if (Math.hypot(toCam[0], toCam[1], toCam[2]) > 1e-4) {
            faceNorm = vNorm(toCam);
            let sAx1 = vCross(nrm, faceNorm);
            if (Math.hypot(sAx1[0], sAx1[1], sAx1[2]) < 1e-4) {
              sAx1 = vCross(right, faceNorm);
            }
            if (Math.hypot(sAx1[0], sAx1[1], sAx1[2]) < 1e-4) {
              sAx1 = buildAnyTangent(faceNorm);
            } else {
              sAx1 = vNorm(sAx1);
            }
            ax1 = sAx1;
            ax2 = safeDir(vCross(faceNorm, ax1), buildAnyTangent(faceNorm));
          }
        }

        const hP = vAddScaled(scCenter, ax1, rLong);
        const hM = vAddScaled(scCenter, ax1, -rLong);
        const vS = vAddScaled(scCenter, ax2, rShort);
        const vN = vAddScaled(scCenter, ax2, -rShort);
        emitter.tri(hM, vS, hP, sCol[0], sCol[1], sCol[2], 0.98 * alphaMul);
        emitter.tri(hM, hP, vN, sCol[0], sCol[1], sCol[2], 0.98 * alphaMul);

        const vP = vAddScaled(scCenter, ax2, rLong);
        const vM = vAddScaled(scCenter, ax2, -rLong);
        const hS = vAddScaled(scCenter, ax1, rShort);
        const hN = vAddScaled(scCenter, ax1, -rShort);
        emitter.tri(vM, hS, vP, sCol[0], sCol[1], sCol[2], 0.98 * alphaMul);
        emitter.tri(vM, vP, hN, sCol[0], sCol[1], sCol[2], 0.98 * alphaMul);

        const lift = 0.0015 * starScale;
        const dA = [
          scCenter[0] + (ax1[0] + ax2[0]) * 0.7071 * rDiag + faceNorm[0] * lift,
          scCenter[1] + (ax1[1] + ax2[1]) * 0.7071 * rDiag + faceNorm[1] * lift,
          scCenter[2] + (ax1[2] + ax2[2]) * 0.7071 * rDiag + faceNorm[2] * lift
        ];
        const dB = [
          scCenter[0] + (-ax1[0] + ax2[0]) * 0.7071 * rDiag + faceNorm[0] * lift,
          scCenter[1] + (-ax1[1] + ax2[1]) * 0.7071 * rDiag + faceNorm[1] * lift,
          scCenter[2] + (-ax1[2] + ax2[2]) * 0.7071 * rDiag + faceNorm[2] * lift
        ];
        const dC = [
          scCenter[0] + (-ax1[0] - ax2[0]) * 0.7071 * rDiag + faceNorm[0] * lift,
          scCenter[1] + (-ax1[1] - ax2[1]) * 0.7071 * rDiag + faceNorm[1] * lift,
          scCenter[2] + (-ax1[2] - ax2[2]) * 0.7071 * rDiag + faceNorm[2] * lift
        ];
        const dD = [
          scCenter[0] + (ax1[0] - ax2[0]) * 0.7071 * rDiag + faceNorm[0] * lift,
          scCenter[1] + (ax1[1] - ax2[1]) * 0.7071 * rDiag + faceNorm[1] * lift,
          scCenter[2] + (ax1[2] - ax2[2]) * 0.7071 * rDiag + faceNorm[2] * lift
        ];
        emitter.quad(dA, dB, dC, dD, cCol[0], cCol[1], cCol[2], 0.96 * alphaMul);
      }
    }

    function drawCreature3D(c, scfg, isMe) {
      const g = c.genome;
      const mono = Boolean(c.monochrome);
      const isLiz = params.skinMode === "lizard";
      const isLizScene = isLiz && !isLizardSky();
      const lzState = isLiz ? ensureLizardState(c, false) : null;
      const lizHue = lzState ? lzState.traits.hue : null;
      let fr;
      if (isLizScene && isTacheForm(c) && c.tache) {
        const tcFr = c.tache;
        const tPos = tcFr.smoothCenter || (lzState ? lzState.pos : [0, 0.6, 0]);
        const tNorm = tcFr.smoothNormal || (lzState ? lzState.normal : [0, 1, 0]);
        const tRight = lzState ? lzState.right : buildAnyTangent(tNorm);
        fr = {
          pos: tPos,
          worldPos: tPos,
          normal: tNorm,
          east: tRight,
          south: vNorm(vCross(tNorm, tRight)),
          scaleK: lzState && lzState.spine && lzState.spine[1] ? lzState.spine[1].scaleK : 1.0
        };
      } else if (isLizScene && isPaperForm(c) && c.paper) {
        const ppFr = c.paper;
        const pPos = ppFr.smoothCenter || (lzState ? lzState.pos : [0, 0.6, 0]);
        const pNorm = ppFr.smoothNormal || (lzState ? lzState.normal : [0, 1, 0]);
        const pRight = lzState ? lzState.right : buildAnyTangent(pNorm);
        fr = {
          pos: pPos,
          worldPos: pPos,
          normal: pNorm,
          east: pRight,
          south: vNorm(vCross(pNorm, pRight)),
          scaleK: lzState && lzState.spine && lzState.spine[1] ? lzState.spine[1].scaleK : 1.0
        };
      } else if (isLizScene && isTadpoleForm(c) && c.tadpole) {
        const tpFr = c.tadpole;
        const tpPos = tpFr.smoothCenter || (lzState ? lzState.pos : [0, 0.6, 0]);
        const tpNorm = tpFr.smoothNormal || (lzState ? lzState.normal : [0, 1, 0]);
        const tpRight = lzState ? lzState.right : buildAnyTangent(tpNorm);
        fr = {
          pos: tpPos,
          worldPos: tpPos,
          normal: tpNorm,
          east: tpRight,
          south: vNorm(vCross(tpNorm, tpRight)),
          scaleK: lzState && lzState.spine && lzState.spine[1] ? lzState.spine[1].scaleK : 1.0
        };
      } else if (isLizScene && lzState && lzState.spine && lzState.spine[1]) {
        const sp1 = lzState.spine[1];
        fr = {
          pos: sp1.pos,
          worldPos: sp1.pos,
          normal: sp1.normal,
          east: sp1.right,
          south: vNorm(vCross(sp1.normal, sp1.right)),
          scaleK: sp1.scaleK
        };
      } else {
        fr = xyToSphereFrame(c.x, c.y, scfg);
      }
      fr.crowdMul = getCrowdScaleForEntity(c);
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
        if (c.morph && c.morph.active) {
          drawMorphCreature3D(c, scfg, 1.0, faded ? 0.42 : 1.0);
        } else if (isPteroForm(c)) {
          drawPteroCreature3D(c, popScale, alphaMul);
        } else if (isTacheForm(c)) {
          drawTacheCreature3D(c, scfg, popScale, alphaMul, false);
        } else if (isPaperForm(c)) {
          drawPaperCreature3D(c, scfg, popScale, alphaMul, false);
        } else if (isTadpoleForm(c)) {
          drawTadpoleCreature3D(c, scfg, popScale, alphaMul, false, false);
        } else if (isOctopusForm(c)) {
          drawOctopusCreature3D(c, scfg, popScale, alphaMul);
        } else {
          drawLizardCreature3D(c, fr, scfg, popScale, alphaMul);
        }
        if (c.isLocalEuBot) {
          emitEuStarCrown3D(c, scfg, popScale, alphaMul);
        }
        return fr;
      }

      const drawAngleOffset = popRot;
      const sc = popScale;

      if (c.isLocalEuBot) {
        // Pattes du génome + disque EU bleu/blanc/jaune à 12 étoiles dorées déformable
        const rimCol = mono ? [0.95, 0.95, 0.95, 0.95 * alphaMul] : [0.98, 0.99, 1.0, 0.96 * alphaMul];
        const legCol = mono ? [0.7, 0.7, 0.7, 0.9 * alphaMul] : [0.10, 0.44, 0.98, 0.95 * alphaMul];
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

    function buildFrameCamFrustum() {
      if (!activeCamera) return null;
      const pose = typeof activeCamera.getEffectivePose === "function"
        ? activeCamera.getEffectivePose()
        : {
            position: activeCamera.position || null,
            direction: typeof activeCamera.getLookDirection === "function" ? activeCamera.getLookDirection() : null,
            up: [0, 1, 0],
            fov: activeCamera.fov
          };
      if (!pose || !Array.isArray(pose.position) || !Array.isArray(pose.direction)) return null;
      const fLen = Math.hypot(pose.direction[0], pose.direction[1], pose.direction[2]);
      if (!Number.isFinite(fLen) || fLen < 1e-4) return null;
      const fwd = [pose.direction[0] / fLen, pose.direction[1] / fLen, pose.direction[2] / fLen];
      const upRef = Array.isArray(pose.up) ? pose.up : [0, 1, 0];
      let right = vCross(fwd, upRef);
      const rLen = Math.hypot(right[0], right[1], right[2]);
      if (rLen < 1e-4) right = buildAnyTangent(fwd);
      else right = [right[0] / rLen, right[1] / rLen, right[2] / rLen];
      const up = vCross(right, fwd);
      const fovDeg = Number(pose.fov || activeCamera.fov) || 75;
      const tanHalfY = Math.tan((fovDeg * Math.PI) / 360.0);
      const aspect = Number(activeCamera.aspect)
        || (activeCanvas ? (activeCanvas.clientWidth / Math.max(1, activeCanvas.clientHeight)) : 1.77)
        || 1.77;
      return {
        eye: pose.position,
        fwd,
        right,
        up,
        tanHalfX: tanHalfY * aspect,
        tanHalfY
      };
    }

    function evalEntityFrustum(c, camF) {
      if (!c) return false;
      if (!camF || c === localPlayer || c.isPlayer || c.monochrome || params.skinMode !== "lizard" || isLizardSky()) {
        c._inFrustum = true;
        c._camDist = 0;
        return true;
      }
      let pt = null;
      if (isPteroForm(c) && c.ptero && Array.isArray(c.ptero.pos)) pt = c.ptero.pos;
      else if (isOctopusForm(c) && c.octopus && Array.isArray(c.octopus.headPos)) pt = c.octopus.headPos;
      else if (isTacheForm(c) && c.tache && Array.isArray(c.tache.smoothCenter)) pt = c.tache.smoothCenter;
      else if (isPaperForm(c) && c.paper && Array.isArray(c.paper.smoothCenter)) pt = c.paper.smoothCenter;
      else if (isTadpoleForm(c) && c.tadpole && Array.isArray(c.tadpole.smoothCenter)) pt = c.tadpole.smoothCenter;
      else if (c.lizard && Array.isArray(c.lizard.pos)) pt = c.lizard.pos;
      if (!pt) {
        c._inFrustum = true;
        c._camDist = 0;
        return true;
      }
      const dx = pt[0] - camF.eye[0];
      const dy = pt[1] - camF.eye[1];
      const dz = pt[2] - camF.eye[2];
      const dist = Math.hypot(dx, dy, dz);
      const z = dx * camF.fwd[0] + dy * camF.fwd[1] + dz * camF.fwd[2];
      const boundR = 0.55;
      let inFrustum = true;
      if (z < -boundR) {
        inFrustum = false;
      } else if (z > 0.05) {
        const x = dx * camF.right[0] + dy * camF.right[1] + dz * camF.right[2];
        const y = dx * camF.up[0] + dy * camF.up[1] + dz * camF.up[2];
        if (Math.abs(x) > z * camF.tanHalfX * 1.28 + boundR || Math.abs(y) > z * camF.tanHalfY * 1.28 + boundR) {
          inFrustum = false;
        }
      }
      c._camDist = dist;
      c._inFrustum = inFrustum;
      return inFrustum;
    }

    function countActiveMorphs() {
      let n = 0;
      if (localPlayer && localPlayer.morph && localPlayer.morph.active) n++;
      remotePlayers.forEach((rp) => { if (rp && rp.morph && rp.morph.active) n++; });
      for (let i = 0; i < demoBots.length; i++) {
        if (demoBots[i] && demoBots[i].morph && demoBots[i].morph.active) n++;
      }
      if (euBot && euBot.morph && euBot.morph.active) n++;
      return n;
    }

    function getAllEntities() {
      if (portalChoirMode) return [localPlayer];
      const list = [localPlayer];
      remotePlayers.forEach((rp) => list.push(rp));
      for (let i = 0; i < demoBots.length; i++) list.push(demoBots[i]);
      if (euBot) list.push(euBot);
      return list;
    }

    function getPairMinSeparation() {
      return params.skinMode === "lizard"
        ? Math.max(32.0, 86.0 * LIZARD_BASE_SCALE * params.size * crowdScaleMult)
        : Math.max(46.0, MIN_SEPARATION * crowdScaleMult);
    }

    function nudgeTargetAwayFromOthers(srcCreature, tx, ty, allEntities) {
      let rx = wrapX(tx);
      let ry = clampY(ty);
      const minSep = getPairMinSeparation() * 1.35;
      for (let i = 0; i < allEntities.length; i++) {
        const o = allEntities[i];
        if (!o || o === srcCreature) continue;
        const m = metricDelta(o.x, o.y, rx, ry);
        const d = Math.hypot(m.dx, m.dy);
        if (d < minSep) {
          const ux = d > 1e-3 ? m.dx / d : Math.cos(i * 1.9);
          const uy = d > 1e-3 ? m.dy / d : Math.sin(i * 1.9);
          const pushed = stepXYByTangent(o.x, o.y, ux * minSep, uy * minSep, 1.0);
          rx = pushed.x;
          ry = pushed.y;
        }
      }
      return { x: rx, y: ry };
    }

    function resolveCollisions(entities, dt) {
      if (params.skinMode === "lizard" || entities.length > FIREMOJI_AVOID_OTHERS_MAX_ENTITIES) return;
      const blend = clamp(dt * 9.5, 0.18, 0.65);
      const sep = getPairMinSeparation();
      for (let i = 0; i < entities.length; i++) {
        for (let j = i + 1; j < entities.length; j++) {
          const a = entities[i];
          const b = entities[j];
          const m = metricDelta(b.x, b.y, a.x, a.y);
          const dist = Math.hypot(m.dx, m.dy);
          if (dist < sep) {
            const nx = dist > 0.1 ? m.dx / dist : Math.cos(i * 1.7 + j);
            const ny = dist > 0.1 ? m.dy / dist : Math.sin(i * 1.7 + j);
            const push = (sep - dist) * blend * 0.55;
            const pa = stepXYByTangent(a.x, a.y, nx * push, ny * push, 1.0);
            const pb = stepXYByTangent(b.x, b.y, -nx * push, -ny * push, 1.0);
            a.x = pa.x;
            a.y = pa.y;
            b.x = pb.x;
            b.y = pb.y;
          }
        }
      }
    }

    let cachedCanvasRect = null;
    let cachedCanvasRectAt = 0;
    let cachedCanvasRectKey = "";

    function updateOverlayTags(renderedFrames) {
      if (!domOverlay || !activeCamera || !activeCanvas) return;
      let hasAnySpeech = false;
      if (!params.showNames && tagEls.size === 0 && speechEls.size === 0) {
        for (let i = 0; i < renderedFrames.length; i++) {
          if (renderedFrames[i].c.speechBubble) { hasAnySpeech = true; break; }
        }
        if (!hasAnySpeech) return;
      }
      const tNow = nowPerf();
      const vw = (typeof window !== "undefined" && window.innerWidth) || 0;
      const vh = (typeof window !== "undefined" && window.innerHeight) || 0;
      const rectKey = String(activeCanvas.width || 0) + "x" + String(activeCanvas.height || 0) + "@" + String(vw) + "x" + String(vh);
      if (!cachedCanvasRect || cachedCanvasRectKey !== rectKey || tNow - cachedCanvasRectAt > 500) {
        cachedCanvasRect = typeof activeCanvas.getBoundingClientRect === "function" ? activeCanvas.getBoundingClientRect() : null;
        cachedCanvasRectKey = rectKey;
        cachedCanvasRectAt = tNow;
      }
      const rect = cachedCanvasRect;
      const activeTagIds = new Set();
      const activeSpeechIds = new Set();

      for (let i = 0; i < renderedFrames.length; i++) {
        const { c, fr } = renderedFrames[i];
        const needTag = Boolean(params.showNames && c.name);
        const needSpeech = Boolean(c.speechBubble);
        if (!needTag && !needSpeech) continue;
        const scr = projectWorldToScreen(fr.worldPos || fr.pos, activeCamera, activeCanvas, rect);
        if (!scr) continue;

        if (needTag) {
          activeTagIds.add(c.id);
          let el = tagEls.get(c.id);
          if (!el) {
            el = document.createElement("div");
            el.className = "h2-fm-tag";
            domOverlay.appendChild(el);
            tagEls.set(c.id, el);
          }
          if (el._lastText !== c.name) {
            el.textContent = c.name;
            el._lastText = c.name;
          }
          const isMe = c === localPlayer;
          if (el._lastMe !== isMe) {
            el.classList.toggle("me", isMe);
            el._lastMe = isMe;
          }
          const isMono = Boolean(c.monochrome);
          if (el._lastMono !== isMono) {
            el.classList.toggle("mono", isMono);
            el._lastMono = isMono;
          }
          const tagTransform = `translate3d(${Math.round(scr.x)}px, ${Math.round(scr.y - 24)}px, 0) translate(-50%, -100%)`;
          if (el._lastTransform !== tagTransform) {
            el.style.transform = tagTransform;
            el._lastTransform = tagTransform;
          }
        }

        if (needSpeech) {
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
            if (sel._lastText !== c.speechBubble.text) {
              sel.textContent = c.speechBubble.text;
              sel._lastText = c.speechBubble.text;
            }
            if (sel._lastChat !== isChat) {
              sel.classList.toggle("chat", isChat);
              sel._lastChat = isChat;
            }
            const nextFs = isChat ? "13.5px" : (fontSizes[cnt - 1] + "px");
            if (sel._lastFontSize !== nextFs) {
              sel.style.fontSize = nextFs;
              sel._lastFontSize = nextFs;
            }
            const nextOp = String(clamp(rem / 500, 0, 1).toFixed(2));
            if (sel._lastOpacity !== nextOp) {
              sel.style.opacity = nextOp;
              sel._lastOpacity = nextOp;
            }
            const sy = Math.round(scr.y - (c.isLocalEuBot ? 42 : 34) + Math.sin(tNow * 0.005) * 3);
            const speechTransform = `translate3d(${Math.round(scr.x)}px, ${sy}px, 0) translate(-50%, -115%)`;
            if (sel._lastTransform !== speechTransform) {
              sel.style.transform = speechTransform;
              sel._lastTransform = speechTransform;
            }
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

    let portalSuspended = false;
    let portalChoirMode = false;
    let portalTransitionLock = false;
    let portalSavedChoirState = null;
    let portalSavedPteroDelegated = false;
    let lastPortalHeartbeatMs = 0;

    function setPortalTransitionLock(flag) {
      portalTransitionLock = Boolean(flag);
      if (portalTransitionLock) {
        alienCamTransition.active = false;
      }
    }

    function computePortalTargetCamPose() {
      const scfg = getSkyConfig();
      const mp = getMouchePteroApi();
      const finishPose = (pos, dirIn, upIn, fov, usesPoseOverride) => {
        const safePos = (Array.isArray(pos) && pos.length >= 3) ? pos.slice(0, 3) : [0, 0.58, 1.12];
        const dir = (Array.isArray(dirIn) && dirIn.length >= 3 && Math.hypot(dirIn[0], dirIn[1], dirIn[2]) > 1e-5)
          ? vNorm(dirIn)
          : [0, -0.14, -0.99];
        const rawUp = (Array.isArray(upIn) && upIn.length >= 3 && Math.hypot(upIn[0], upIn[1], upIn[2]) > 1e-4)
          ? vNorm(upIn)
          : [0, 1, 0];
        const projUp = projectToPlane(rawUp, dir);
        const up = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? vNorm(projUp) : buildAnyTangent(dir);
        const safeFov = Number.isFinite(Number(fov)) ? Number(fov) : 62.0;
        const yawDeg = (Math.atan2(-dir[0], -dir[2]) * 180.0) / Math.PI;
        const pitchDeg = clamp((Math.asin(clamp(dir[1], -1.0, 1.0)) * 180.0) / Math.PI, -85.0, 85.0);
        return {
          position: safePos,
          direction: dir,
          up,
          fov: safeFov,
          yawDeg,
          pitchDeg,
          usesPoseOverride: Boolean(usesPoseOverride)
        };
      };

      if (isDelegatedToMouchePtero() && mp && typeof mp.getSteadyCameraPose === "function") {
        const mpPose = mp.getSteadyCameraPose();
        if (mpPose) {
          return finishPose(mpPose.position, mpPose.direction, mpPose.up, mpPose.fov, mpPose.usesPoseOverride);
        }
      }

      if (isTacheForm(localPlayer) || isPaperForm(localPlayer) || isTadpoleForm(localPlayer)) {
        const isPap = isPaperForm(localPlayer);
        const isTad = !isPap && isTadpoleForm(localPlayer);
        const camModeFlat = isPap ? params.paperCamMode : (isTad ? params.tadpoleCamMode : params.tacheCamMode);
        const scaleK = isPap ? getPaperCamScaleK() : (isTad ? getTadpoleCamScaleK() : getTacheCamScaleK());
        const anchor = getDroneAnchorPose(scfg);
        if (camModeFlat === "center") {
          const eye = scfg.skyCenter ? scfg.skyCenter.slice(0, 3) : [0, 0.6, 0];
          const dir = vSub(anchor.pos, eye);
          const fovFallback = isTad ? TADPOLE_CENTER_FOVS[1] : 62.0;
          return finishPose(eye, dir, [0, 1, 0], activeCamera ? activeCamera.fov : fovFallback, false);
        }
        const zoomArr = isTad
          ? TADPOLE_TOPDOWN_DISTS
          : ((typeof TACHE_TOPDOWN_DISTS !== "undefined" && Array.isArray(TACHE_TOPDOWN_DISTS))
            ? TACHE_TOPDOWN_DISTS
            : [0.68, 0.96, 1.32]);
        const dist = (zoomArr[clamp(focusZoomLevel, 0, zoomArr.length - 1)] || zoomArr[1] || 0.96) * scaleK;
        const n = vNorm(anchor.normal || [0, 1, 0]);
        const eye = clampPointInsideRoom(vAddScaled(anchor.pos, n, dist), 0.16);
        const dir = vSub(anchor.pos, eye);
        const upRef = (anchor.fwd && Math.hypot(anchor.fwd[0], anchor.fwd[1], anchor.fwd[2]) > 1e-4) ? anchor.fwd : [0, 1, 0];
        const res = finishPose(eye, dir, upRef, activeCamera ? activeCamera.fov : 62.0, true);
        droneEyePos = res.position.slice(0, 3);
        droneTpsLook = anchor.pos.slice(0, 3);
        droneTpsUp = res.up.slice(0, 3);
        return res;
      }

      if (isPteroForm(localPlayer) && localPlayer.ptero) {
        const pt = localPlayer.ptero;
        if (params.pteroFlightMode === "center") {
          const eye = scfg.skyCenter ? scfg.skyCenter.slice(0, 3) : [0, 0.6, 0];
          const dir = vSub(pt.pos, eye);
          return finishPose(eye, dir, [0, 1, 0], 64.0, false);
        }
        const fwd = pteroForwardFromAngles(pt.yawDeg, pt.pitchDeg * 0.65);
        const viewM = params.pteroViewMode || "tps";
        const eye = viewM === "fpv"
          ? clampPointInsideRoom([pt.pos[0] + fwd[0] * 0.06, pt.pos[1] + 0.03, pt.pos[2] + fwd[2] * 0.06], 0.14)
          : clampPointInsideRoom([pt.pos[0] - fwd[0] * 0.44, pt.pos[1] + 0.14 - fwd[1] * 0.24, pt.pos[2] - fwd[2] * 0.44], 0.16);
        const look = viewM === "fpv"
          ? [pt.pos[0] + fwd[0] * 0.85, pt.pos[1] + 0.03 + fwd[1] * 0.85, pt.pos[2] + fwd[2] * 0.85]
          : [pt.pos[0] + fwd[0] * 0.28, pt.pos[1] + 0.02, pt.pos[2] + fwd[2] * 0.28];
        const fov = viewM === "fpv" ? 82.0 : 78.0;
        const res = finishPose(eye, vSub(look, eye), [0, 1, 0], fov, true);
        droneEyePos = res.position.slice(0, 3);
        droneTpsLook = look.slice(0, 3);
        droneTpsUp = res.up.slice(0, 3);
        return res;
      }

      const steady = computeSteadyDronePose(scfg, params.cameraMode, getDroneAnchorPose(scfg));
      const fov = Number(activeCamera && activeCamera.targetFov) || Number(activeCamera && activeCamera.fov) || 62.0;
      const res = finishPose(steady.eye, vSub(steady.look, steady.eye), steady.up, fov, Boolean(steady.usesPoseOverride));
      droneEyePos = res.position.slice(0, 3);
      droneTpsLook = steady.look.slice(0, 3);
      droneTpsUp = res.up.slice(0, 3);
      return res;
    }

    function syncCameraAfterPortalSwap() {
      spriteFocus.active = false;
      spriteFocus.mode = "none";
      spriteFocus.hasModalOrGame = false;
      camMorphTransition.active = false;
      alienCamTransition.active = false;
      droneEyeVel[0] = 0; droneEyeVel[1] = 0; droneEyeVel[2] = 0;
      droneLookVel[0] = 0; droneLookVel[1] = 0; droneLookVel[2] = 0;
      droneAutoLookPos = null;
      droneAutoLookVel[0] = 0; droneAutoLookVel[1] = 0; droneAutoLookVel[2] = 0;
      tacheCamUp = null;
      prevTacheCamDir = null;
      const scfgNow = getSkyConfig();
      if (isOctopusForm(localPlayer) && localPlayer.octopus) {
        updateOctopusEntity(localPlayer, 0.016, scfgNow);
      } else if (isTacheForm(localPlayer) && localPlayer.tache) {
        updateTacheEntity(localPlayer, 0.016, scfgNow);
      } else if (isPaperForm(localPlayer) && localPlayer.paper) {
        updatePaperEntity(localPlayer, 0.016, scfgNow);
      } else if (isTadpoleForm(localPlayer) && localPlayer.tadpole) {
        updateTadpoleEntity(localPlayer, 0.016, scfgNow);
      }
      computePortalTargetCamPose();
    }

    function setPortalChoirMode(active, opts) {
      const next = Boolean(active);
      if (next === portalChoirMode) return;
      mpSpritesSyncDirty = true;
      const o = opts && typeof opts === "object" ? opts : {};
      const mp = getMouchePteroApi();
      const scfg = getSkyConfig();

      if (next) {
        const lzCur = localPlayer.lizard || null;
        const ptCur = localPlayer.ptero || null;
        const mpParams = mp && typeof mp.getParams === "function" ? mp.getParams() : null;
        portalSavedChoirState = {
          x: localPlayer.x,
          y: localPlayer.y,
          targetX: localPlayer.targetX,
          targetY: localPlayer.targetY,
          lizard: lzCur ? {
            pos: Array.isArray(lzCur.pos) ? lzCur.pos.slice(0, 3) : null,
            normal: Array.isArray(lzCur.normal) ? lzCur.normal.slice(0, 3) : null,
            forward: Array.isArray(lzCur.forward) ? lzCur.forward.slice(0, 3) : null,
            right: Array.isArray(lzCur.right) ? lzCur.right.slice(0, 3) : null,
            wallIdx: lzCur.wallIdx | 0
          } : null,
          ptero: ptCur ? {
            pos: Array.isArray(ptCur.pos) ? ptCur.pos.slice(0, 3) : null,
            yawDeg: Number(ptCur.yawDeg) || 0,
            pitchDeg: Number(ptCur.pitchDeg) || 0
          } : null,
          mpDroneState: (mp && typeof mp.getDroneState === "function") ? mp.getDroneState() : null,
          prevMesh3dProvider: mesh3dProvider,
          mpShowSprites: mpParams ? Boolean(mpParams.showSprites) : true,
          mpWasEnabled: Boolean(mp && typeof mp.isEnabled === "function" && mp.isEnabled())
        };
        portalChoirMode = true;
        if (o.mesh3d) {
          mesh3dProvider = o.mesh3d;
        }
        clearFmSpritesFromRenderer();
        if (mp) {
          if (typeof mp.setPersistentSprites === "function") mp.setPersistentSprites(false);
          if (typeof mp.setParam === "function") mp.setParam("showSprites", false);
        }
        if (isPteroForm(localPlayer) && localPlayer.ptero) {
          localPlayer.ptero.pos = [0.0, 0.55, 0.55];
          localPlayer.ptero.yawDeg = 0;
          localPlayer.ptero.pitchDeg = -4;
          if (mp && typeof mp.setDronePose === "function") {
            mp.setDronePose({ pos: [0.0, 0.55, 0.55], yawDeg: 0, pitchDeg: -4, rollDeg: 0 });
          }
        } else {
          const lz = ensureLizardState(localPlayer, false);
          lz.pos = [0.0, 0.0, 0.35];
          lz.normal = [0, 1, 0];
          lz.forward = [0, 0, -1];
          lz.right = [1, 0, 0];
          lz.wallIdx = 4;
          lz.hasGoal = false;
          lz.linSpeed = 0.0;
          const wp = surfacePointToXY(lz.pos, [0, 0, -1], scfg, false);
          localPlayer.x = wrapX(wp.x);
          localPlayer.y = clampY(wp.y);
          localPlayer.targetX = localPlayer.x;
          localPlayer.targetY = localPlayer.y;
          lz.lastTargetX = localPlayer.targetX;
          lz.lastTargetY = localPlayer.targetY;
          if (localPlayer.octopus) localPlayer.octopus.lastResnapAll = true;
          if (localPlayer.tache) localPlayer.tache.centerInit = false;
          if (localPlayer.paper) localPlayer.paper.centerInit = false;
          rebuildLizardTrail(localPlayer, lz, scfg, true);
        }
        syncCameraAfterPortalSwap();
        lastPortalHeartbeatMs = Date.now();
        lastActivityMs = lastPortalHeartbeatMs;
        if (domActionBar) domActionBar.style.display = "";
        if (domAlienBtn) domAlienBtn.style.display = "";
        if (domOverlay) domOverlay.style.display = "";
        if (domAlienCam) domAlienCam.style.display = "";
        updateHudVisibility();
        syncAlienCamUi();
        updateHudGauges();
      } else {
        const saved = portalSavedChoirState;
        portalChoirMode = false;
        portalSavedChoirState = null;
        if (saved) {
          mesh3dProvider = saved.prevMesh3dProvider || null;
          localPlayer.x = saved.x;
          localPlayer.y = saved.y;
          localPlayer.targetX = saved.targetX;
          localPlayer.targetY = saved.targetY;
          if (saved.lizard && localPlayer.lizard) {
            if (saved.lizard.pos) localPlayer.lizard.pos = saved.lizard.pos.slice(0, 3);
            if (saved.lizard.normal) localPlayer.lizard.normal = saved.lizard.normal.slice(0, 3);
            if (saved.lizard.forward) localPlayer.lizard.forward = saved.lizard.forward.slice(0, 3);
            if (saved.lizard.right) localPlayer.lizard.right = saved.lizard.right.slice(0, 3);
            localPlayer.lizard.wallIdx = saved.lizard.wallIdx | 0;
            localPlayer.lizard.hasGoal = false;
            localPlayer.lizard.linSpeed = 0.0;
            localPlayer.lizard.lastTargetX = localPlayer.targetX;
            localPlayer.lizard.lastTargetY = localPlayer.targetY;
          }
          if (saved.ptero && localPlayer.ptero) {
            if (saved.ptero.pos) localPlayer.ptero.pos = saved.ptero.pos.slice(0, 3);
            localPlayer.ptero.yawDeg = saved.ptero.yawDeg;
            localPlayer.ptero.pitchDeg = saved.ptero.pitchDeg;
          }
          if (saved.mpDroneState && mp && typeof mp.setDronePose === "function") {
            mp.setDronePose(saved.mpDroneState);
          }
          if (localPlayer.octopus) localPlayer.octopus.lastResnapAll = true;
          if (localPlayer.tache) localPlayer.tache.centerInit = false;
          if (localPlayer.paper) localPlayer.paper.centerInit = false;
          if (localPlayer.lizard) {
            rebuildLizardTrail(localPlayer, localPlayer.lizard, scfg, true);
          }
          if (mp && typeof mp.setParam === "function") {
            mp.setParam("showSprites", saved.mpShowSprites);
          }
          if (mp && typeof mp.setPersistentSprites === "function") {
            mp.setPersistentSprites(Boolean(params.showSprites && !isDelegatedToMouchePtero()));
          }
        }
        syncCameraAfterPortalSwap();
        lastActivityMs = Date.now();
        mpSpritesSyncDirty = true;
        lastMpPersistFlag = null;
        lastMpPortalChoirApplied = null;
        const mpRestore = getMouchePteroApi();
        if (mpRestore && typeof mpRestore.setParam === "function") {
          mpRestore.setParam("showSprites", Boolean(params.showSprites));
        }
        if (domActionBar) domActionBar.style.display = "";
        if (domAlienBtn) domAlienBtn.style.display = "";
        if (domOverlay) domOverlay.style.display = "";
        if (domAlienCam) domAlienCam.style.display = "";
        updateHudVisibility();
        syncAlienCamUi();
        updateHudGauges();
        syncLocalPlayerToFirebase(true, true);
      }
    }

    function setPortalSuspended(flag) {
      const next = Boolean(flag);
      if (next === portalSuspended) return;
      portalSuspended = next;
      if (next) {
        portalSavedPteroDelegated = isDelegatedToMouchePtero();
        const mp = getMouchePteroApi();
        if (mp) {
          if (typeof mp.setPersistentSprites === "function") mp.setPersistentSprites(false);
          if (typeof mp.setParam === "function") mp.setParam("showSprites", false);
          if (typeof mp.setEnabled === "function") mp.setEnabled(false);
        }
        if (renderer && typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(SLOT_ID, null, null, 0, "sky");
        }
        clearFmSpritesFromRenderer();
        clearDronePoseOverride();
        if (activeCamera) {
          activeCamera._firemojiCenterLock = false;
          activeCamera.lockEyeToCenter = false;
        }
        activePointers.clear();
        ptrDragSteerActive = false;
        ptrDragSteerMoved = false;
        ptrDragged = false;
        ptrPinched = false;
        resetLizardStick();
        tacheCamDrag.active = false;
        tacheCamDrag.pointerId = -1;
        if (domActionBar) domActionBar.style.display = "none";
        if (domAlienBtn) domAlienBtn.style.display = "none";
        if (domOverlay) domOverlay.style.display = "none";
        if (domAlienCam) domAlienCam.style.display = "none";
        if (domExpr) domExpr.classList.remove("visible");
        const nativeBubble = (typeof document !== "undefined" && typeof document.getElementById === "function")
          ? document.getElementById("alien-action-bubble")
          : null;
        if (nativeBubble && nativeBubble.classList) {
          nativeBubble.classList.remove("h2-fm-alien-compact-bubble");
        }
        lastPortalHeartbeatMs = Date.now();
        lastActivityMs = lastPortalHeartbeatMs;
      } else {
        lastActivityMs = Date.now();
        mpSpritesSyncDirty = true;
        lastMpPersistFlag = null;
        lastMpPortalChoirApplied = null;
        const mpRestore = getMouchePteroApi();
        if (mpRestore && typeof mpRestore.setParam === "function") {
          mpRestore.setParam("showSprites", Boolean(params.showSprites));
        }
        if (domActionBar) domActionBar.style.display = "";
        if (domAlienBtn) domAlienBtn.style.display = "";
        if (domOverlay) domOverlay.style.display = "";
        if (domAlienCam) domAlienCam.style.display = "";
        updateHudVisibility();
        syncAlienCamUi();
        updateHudGauges();
        if (portalSavedPteroDelegated) {
          activateMouchePteroForLocal();
        }
        portalSavedPteroDelegated = false;
        updateCameraLockFlags();
      }
    }

    // --- Boucle step(dt) ---
    function step(dt) {
      if (portalSuspended) {
        const nowMs = Date.now();
        lastActivityMs = nowMs;
        if (fbConnected && fbDb && fbUid && fbSlotId !== null && !isSleeping) {
          if (nowMs - lastPortalHeartbeatMs >= 25000) {
            lastPortalHeartbeatMs = nowMs;
            syncLocalPlayerToFirebase(false, true);
          }
        }
        return;
      }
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
      const occCount = fbConnected ? (remotePlayers.size + (fbSlotId !== null ? 1 : 0)) : getAllEntities().length;
      simFrameIndex++;
      currentCrowdCount = occCount;
      const targetCrowd = occCount <= CROWD_SCALE_START_COUNT
        ? 1.0
        : clamp(Math.sqrt(CROWD_SCALE_START_COUNT / occCount), CROWD_SCALE_MIN, 1.0);
      crowdScaleMult += (targetCrowd - crowdScaleMult) * (1.0 - Math.exp(-safeDt * 2.8));

      // Recharge des budgets
      const uRate = Math.max(0.2, Number(params.budget.userRechargeSec) || 2.5);
      userRechargeAcc += safeDt;
      if (userRechargeAcc >= uRate) {
        userRechargeAcc -= uRate;
        userCredits = Math.min(Number(params.budget.userCreditsMax) || 15, userCredits + (Number(params.budget.userRechargeAmount) || 1));
      }
      if (isGlobalBudgetEnabled() && !fbConnected) {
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

      // Maintien discret du slot Firebase en mode chorale (sans écraser la position salle principale)
      const nowLoopMs = Date.now();
      const mgOpen = isAnyMiniGameOpen();
      if (mgOpen && !wasMiniGameOpen) {
        notifyExternalActivity(true);
        lastMiniGameHeartbeatMs = 0;
      }
      wasMiniGameOpen = mgOpen;

      if (portalChoirMode && fbConnected && fbDb && fbUid && fbSlotId !== null && !isSleeping) {
        lastActivityMs = nowLoopMs;
        if (nowLoopMs - lastPortalHeartbeatMs >= 25000) {
          lastPortalHeartbeatMs = nowLoopMs;
          syncLocalPlayerToFirebase("heartbeat", true);
        }
      } else if (mgOpen && fbConnected && fbDb && fbUid && fbSlotId !== null && !isSleeping && !(typeof document !== "undefined" && document.hidden)) {
        const afkLimMs = Math.max(30000, (Number(params.budget.sleepAfkMin) || 5.0) * 60000);
        if (nowLoopMs - Math.max(lastMiniGameInputMs, lastActivityMs) < afkLimMs && nowLoopMs - lastMiniGameHeartbeatMs >= 25000) {
          lastMiniGameHeartbeatMs = nowLoopMs;
          sendFirebaseSlotHeartbeat();
        }
      }

      // Purge périodique locale des fantômes dépassant webGhostTimeoutMin
      if (fbConnected && !isSleeping && nowLoopMs - lastGhostPurgeMs >= 15000) {
        lastGhostPurgeMs = nowLoopMs;
        purgeStaleRemotePlayers(nowLoopMs);
      }

      // Suivi d'une autre créature (désactivé en mode chorale)
      if (!portalChoirMode && targetFollowCreature) {
        const alive = targetFollowCreature === euBot || demoBots.includes(targetFollowCreature) || remotePlayers.has(targetFollowCreature.id);
        if (alive) {
          const dx = wrapDx(localPlayer.x, targetFollowCreature.x);
          const dy = targetFollowCreature.y - localPlayer.y;
          const d = Math.hypot(dx, dy);
          if (d > FOLLOW_STOP_DIST * 1.08) {
            const dirX = d > 0.001 ? dx / d : 1;
            const dirY = d > 0.001 ? dy / d : 0;
            localPlayer.targetX = wrapX(targetFollowCreature.x - dirX * FOLLOW_STOP_DIST);
            localPlayer.targetY = clampY(targetFollowCreature.y - dirY * FOLLOW_STOP_DIST);
            const nowMs = Date.now();
            if (nowMs - lastFollowSyncMs > (Number(params.budget.followSyncIntervalMs) || 1000)) {
              lastFollowSyncMs = nowMs;
              syncLocalPlayerToFirebase(false, false);
            }
          }
        } else {
          targetFollowCreature = null;
          closeExpressionMenu();
        }
      }

      // IA des bots démo + bot EU (désactivée en mode chorale)
      const entities = getAllEntities();
      const scfgBot = (!portalChoirMode && isAnyHybridActive()) ? getSkyConfig() : null;
      if (!portalChoirMode) for (let i = 0; i < demoBots.length; i++) {
        const b = demoBots[i];
        if (scfgBot && b.nextMorphAt && tNow >= b.nextMorphAt) {
          b.nextMorphAt = tNow + 18000 + Math.random() * 20000;
          const nextF = pickNextHybridForm(b.form, b);
          const nSeed = Math.floor(Math.random() * 0xffffff);
          startCreatureMorph(b, nextF, scfgBot, { newSeed: nSeed });
        }
        if (tNow >= b.nextWanderAt) {
          b.nextWanderAt = tNow + 1800 + Math.random() * 3500;
          const a = Math.random() * Math.PI * 2;
          const dist = 160 + Math.random() * 440;
          const rndGoal = stepXYByTangent(b.x, b.y, Math.cos(a) * dist, Math.sin(a) * dist, 1.0);
          const safeGoal = nudgeTargetAwayFromOthers(b, rndGoal.x, rndGoal.y, entities);
          b.targetX = safeGoal.x;
          b.targetY = safeGoal.y;
        }
      }
      if (!portalChoirMode && euBot) {
        if (scfgBot && euBot.nextMorphAt && tNow >= euBot.nextMorphAt) {
          euBot.nextMorphAt = tNow + 20000 + Math.random() * 18000;
          const nextF = pickNextHybridForm(euBot.form, euBot);
          startCreatureMorph(euBot, nextF, scfgBot, { newSeed: Math.floor(Math.random() * 0xffffff) });
        } else if (euBot.nextSkinAt && tNow >= euBot.nextSkinAt) {
          rerollLocalEuBotSkin(euBot);
        }
        if (euBot.nextSwingAt && tNow >= euBot.nextSwingAt) {
          euBot.nextSwingAt = tNow + 12000 + Math.random() * 14000;
          startCreatureSwing(euBot);
        }
        if (tNow >= euBot.nextWanderAt) {
          euBot.nextWanderAt = tNow + 2200 + Math.random() * 3600;
          const a = Math.random() * Math.PI * 2;
          const dist = 180 + Math.random() * 420;
          const rndGoal = stepXYByTangent(euBot.x, euBot.y, Math.cos(a) * dist, Math.sin(a) * dist, 1.0);
          const safeGoal = nudgeTargetAwayFromOthers(euBot, rndGoal.x, rndGoal.y, entities);
          euBot.targetX = safeGoal.x;
          euBot.targetY = safeGoal.y;
        }
      }

      frameCamFrustum = buildFrameCamFrustum();
      for (let i = 0; i < entities.length; i++) {
        const ec = entities[i];
        evalEntityFrustum(ec, frameCamFrustum);
        if (ec === localPlayer || ec.isPlayer || (!IS_MOBILE && (ec.isLocalEuBot || occCount <= 12))) {
          ec._stepThisFrame = true;
          ec._stepDt = safeDt;
          ec._accDt = 0;
        } else if (IS_MOBILE && ec._inFrustum === false) {
          ec._accDt = (ec._accDt || 0) + safeDt;
          if ((simFrameIndex + i) % 3 === 0) {
            ec._stepThisFrame = true;
            ec._stepDt = Math.min(0.08, ec._accDt);
            ec._accDt = 0;
          } else {
            ec._stepThisFrame = false;
            ec._stepDt = 0;
          }
        } else if (ec.isLocalEuBot || occCount <= 12) {
          ec._stepThisFrame = true;
          ec._stepDt = safeDt;
          ec._accDt = 0;
        } else {
          let stride = 1;
          if (ec._inFrustum === false && occCount > 12) stride = 4;
          else if (occCount > 45 && (ec._camDist || 0) > 1.8) stride = 3;
          else if (occCount > 24) stride = 2;
          ec._accDt = (ec._accDt || 0) + safeDt;
          if (stride === 1 || ((simFrameIndex + i) % stride === 0)) {
            ec._stepThisFrame = true;
            ec._stepDt = Math.min(0.08, ec._accDt);
            ec._accDt = 0;
          } else {
            ec._stepThisFrame = false;
            ec._stepDt = 0;
          }
        }
      }

      if (params.skinMode === "lizard") {
        const scfgPre = getSkyConfig();
        for (let i = 0; i < entities.length; i++) {
          const ec = entities[i];
          if (ec.morph && ec.morph.active) {
            ec.morph.elapsed += safeDt;
            if (ec.morph.elapsed >= ec.morph.duration) {
              if (ec.morph.toForm === "ptero" && ec.ptero && ec.morph.endPos) {
                ec.ptero.pos = ec.morph.endPos.slice();
              }
              if (ec === localPlayer && camMorphTransition.active) {
                camMorphTransition.elapsed = camMorphTransition.duration;
                if (ec.form === "ptero") updateDroneCamera(0.004);
              }
              ec.morph.active = false;
              ec.morph = null;
              if (ec === localPlayer && ec.form === "ptero") {
                activateMouchePteroForLocal();
              }
            }
          }
          if (isPteroForm(ec)) {
            if (ec.morph && ec.morph.active) {
              // Pendant le morphing vers Ptéromouche, battre des ailes tout en laissant drawMorphCreature3D guider la trajectoire fluide
              const ptM = ensurePteroState(ec, false);
              ptM.wingPhase += safeDt * 11.5 * (ptM.traits ? ptM.traits.wingSpeed : 1.0);
              ptM.buzzPhase += safeDt * 48.0;
            } else if (ec === localPlayer && isDelegatedToMouchePtero()) {
              const mp = getMouchePteroApi();
              if (mp && typeof mp.getDroneState === "function") {
                const ds = mp.getDroneState();
                if (ds && Array.isArray(ds.pos)) {
                  const lpt = ensurePteroState(localPlayer, false);
                  lpt.pos = ds.pos.slice(0, 3);
                  lpt.yawDeg = Number(ds.yawDeg) || 0;
                  lpt.pitchDeg = Number(ds.pitchDeg) || 0;
                  lpt.rollDeg = Number(ds.rollDeg) || 0;
                }
              }
            } else if (ec._stepThisFrame) {
              updatePteroEntity(ec, ec._stepDt, ec === localPlayer);
            }
          } else {
            const elz = ensureLizardState(ec, false);
            if (elz.lastSyncedX !== undefined && wrapDist(elz.lastSyncedX, elz.lastSyncedY, ec.x, ec.y) > 45.0) {
              rebuildLizardTrail(ec, elz, scfgPre);
            }
          }
        }
        if (isPteroForm(localPlayer) && fbConnected) {
          const nowPteroMs = Date.now();
          if (nowPteroMs - lastPteroSyncMs >= FIREMOJI_PTERO_SYNC_INTERVAL_MS) {
            lastPteroSyncMs = nowPteroMs;
            syncLocalPlayerToFirebase(false, false);
          }
        }
      }
      for (let i = 0; i < entities.length; i++) {
        const ent = entities[i];
        if (!isPteroForm(ent) && ent._stepThisFrame) updateCreature(ent, ent._stepDt, entities);
      }
      resolveCollisions(entities, safeDt);
      if (isHybridTacheActive()) {
        const scfgTcStep = getSkyConfig();
        for (let i = 0; i < entities.length; i++) {
          const ent = entities[i];
          if (isTacheForm(ent) && ent._stepThisFrame) {
            updateTacheEntity(ent, ent._stepDt, scfgTcStep);
          }
        }
      }
      if (isHybridPaperActive()) {
        const scfgPpStep = getSkyConfig();
        for (let i = 0; i < entities.length; i++) {
          const ent = entities[i];
          if (isPaperForm(ent) && ent._stepThisFrame) {
            updatePaperEntity(ent, ent._stepDt, scfgPpStep);
          }
        }
      }
      if (isHybridTadpoleActive()) {
        const scfgTpStep = getSkyConfig();
        for (let i = 0; i < entities.length; i++) {
          const ent = entities[i];
          if (isTadpoleForm(ent) && ent._stepThisFrame) {
            updateTadpoleEntity(ent, ent._stepDt, scfgTpStep);
          }
        }
      }
      if (isHybridOctopusActive()) {
        const scfgOcStep = getSkyConfig();
        for (let i = 0; i < entities.length; i++) {
          const ent = entities[i];
          if (isOctopusForm(ent) && ent._stepThisFrame) {
            updateOctopusEntity(ent, ent._stepDt, scfgOcStep);
          }
        }
      }

      // Armer le suivi du doigt par appui maintenu en Caméra centrale Poulpe (~450 ms sans bouger)
      if (
        !octoHoldFollowActive &&
        isOctopusCenterCamMode() &&
        activePointers.size === 1 &&
        !ptrDragged &&
        !ptrPinched &&
        !ptrDragSteerActive &&
        ptrDownStart &&
        (nowPerf() - ptrDownStart.time) >= 450 &&
        !isStudioToolBlockingTap()
      ) {
        octoHoldFollowActive = true;
        ptrDragSteerActive = true;
        ptrDragSteerMoved = true;
        isCameraCentered = true;
        if (activeCamera && typeof activeCamera.cancelDrag === "function") activeCamera.cancelDrag();
        steerLocalPlayerToScreen(ptrLastX, ptrLastY, boundCanvas, activeCamera, true);
      }

      // Suivi caméra selon le mode actif (ne pas interférer si délégué au module Mouche-Ptérodactyle ou en vol Street View portail)
      if (!isDelegatedToMouchePtero() && !portalTransitionLock) {
        unwrapAlienCamTransitionBeforeStep();
        if (spriteFocus.active || camMorphTransition.active || isPteroForm(localPlayer) || isTacheForm(localPlayer) || isPaperForm(localPlayer) || isTadpoleForm(localPlayer) || params.cameraMode === "drone" || params.cameraMode === "drone_tps" || params.cameraMode === "drone_crea" || params.cameraMode === "drone_look") {
          updateDroneCamera(safeDt);
        } else if (params.cameraMode === "center" && isCameraCentered && params.autoFollowCamera !== false && activeCamera && !(isFreeLookCenterCamMode() && activePointers.size > 0 && !octoHoldFollowActive)) {
          const scfg = getSkyConfig();
          let followPt;
          if (isOctopusForm(localPlayer)) {
            const ocLoc = ensureOctopusState(localPlayer, false);
            const lzLoc = ensureLizardState(localPlayer, false);
            followPt = ocLoc.camPos || ocLoc.headPos || lzLoc.pos;
          } else if (params.skinMode === "lizard" && !isLizardSky()) {
            const lzLoc = ensureLizardState(localPlayer, false);
            followPt = (lzLoc.spine && lzLoc.spine[1]) ? lzLoc.spine[1].pos : lzLoc.pos;
          } else {
            const lfr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
            followPt = lfr.worldPos || lfr.pos;
          }
          aimCameraAtPoint(followPt, null, false, safeDt);
        }
        applyAlienCamTransitionAfterStep(safeDt);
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

      // --- Émission 3D sur la Sphère 360° ou sur les 7 Murs ---
      emitter.reset();
      emitter.setStyle(params.renderStyle === "inherit" ? G.getGlobalStyle() : params.renderStyle);
      const scfg = getSkyConfig();
      const activeLayer = (params.skinMode === "lizard" && !isLizardSky()) ? "scene" : "sky";

      if (activeLayer === "sky") {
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
      } else {
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          if (!rp.pos3D || !rp.normal3D) continue;
          const rr = rp.radius * PX_TO_M;
          const rOut = (rp.radius + 2.2) * PX_TO_M;
          emitter.emitRing(rp.pos3D, rp.normal3D, rp.right3D, rp.fwd3D, rr, rOut, 16, 0.43, 0.91, 0.71, rp.alpha);
        }
      }

      // Rendu des créatures (frustum culling + priorité par distance pour MAX_EMIT_VERTS)
      frameCamFrustum = buildFrameCamFrustum();
      const visibleEntities = [];
      for (let i = 0; i < entities.length; i++) {
        const c = entities[i];
        if (evalEntityFrustum(c, frameCamFrustum)) {
          visibleEntities.push(c);
        }
      }
      // Tri des autres créatures du plus loin au plus près, et localPlayer EN DERNIER
      // pour que le Poulpe/Lézard/Amibe du joueur passe toujours au premier plan des bots.
      if (visibleEntities.length > 1) {
        const others = [];
        let hasLocal = false;
        for (let i = 0; i < visibleEntities.length; i++) {
          const c = visibleEntities[i];
          if (c === localPlayer) hasLocal = true;
          else others.push(c);
        }
        if (others.length > 19) {
          others.sort((a, b) => (a._camDist || 0) - (b._camDist || 0));
          others.length = 19;
        }
        others.sort((a, b) => (b._camDist || 0) - (a._camDist || 0));
        visibleEntities.length = 0;
        for (let i = 0; i < others.length; i++) visibleEntities.push(others[i]);
        if (hasLocal) visibleEntities.push(localPlayer);
      }
      const renderedFrames = [];
      for (let i = 0; i < visibleEntities.length; i++) {
        const c = visibleEntities[i];
        const fr = drawCreature3D(c, scfg, c === localPlayer);
        renderedFrames.push({ c, fr });
      }

      // Si mouchePterodactyle est présent, utiliser SES sprites persistants (mêmes textures en continu dans toute la scène)
      const mpForSpr = getMouchePteroApi();
      const useMpPersistentSprites = Boolean(mpForSpr && typeof mpForSpr.setPersistentSprites === "function");
      if (useMpPersistentSprites) {
        if (portalChoirMode) {
          if (lastMpPortalChoirApplied !== true || lastMpForSpr !== mpForSpr) {
            mpForSpr.setPersistentSprites(false);
            if (typeof mpForSpr.setParam === "function") mpForSpr.setParam("showSprites", false);
            if (fmSpritesRenderedOnSelf) clearFmSpritesFromRenderer();
            lastMpForSpr = mpForSpr;
            lastMpPersistFlag = false;
            lastMpPortalChoirApplied = true;
            mpSpritesSyncDirty = true;
          }
        } else {
          const wantPaper = Boolean(isHybridPaperActive() && params.showSprites);
          const wantPersist = Boolean(params.enabled && params.showSprites && activeLayer === "scene");
          if (mpSpritesSyncDirty || lastMpForSpr !== mpForSpr || lastMpPortalChoirApplied === true || lastMpWantPaper !== wantPaper) {
            if (params.showSprites) {
              syncSpriteMiniGamesToMouchePtero(mpForSpr);
            }
            if (typeof mpForSpr.addSprite === "function" && typeof mpForSpr.removeSprite === "function") {
              if (wantPaper) {
                const papSp = fmSprites.find((s) => s.id === "atelier_papier");
                if (papSp) {
                  mpForSpr.addSprite(Object.assign({}, papSp, {
                    actionType: "custom_modal",
                    onStart: onPaperSpriteStart,
                    onTrigger: onPaperSpriteTrigger
                  }));
                }
              } else {
                mpForSpr.removeSprite("atelier_papier");
              }
            }
            mpSpritesSyncDirty = false;
            lastMpForSpr = mpForSpr;
            lastMpWantPaper = wantPaper;
            lastMpPortalChoirApplied = false;
          }
          if (lastMpPersistFlag !== wantPersist) {
            mpForSpr.setPersistentSprites(wantPersist);
            lastMpPersistFlag = wantPersist;
          }
          if (fmSpritesRenderedOnSelf) clearFmSpritesFromRenderer();
        }
      } else if (!portalChoirMode && params.showSprites && activeLayer === "scene" && !isDelegatedToMouchePtero()) {
        const camPose = activeCamera && typeof activeCamera.getEffectivePose === "function"
          ? activeCamera.getEffectivePose()
          : { position: activeCamera && activeCamera.position ? activeCamera.position : [0, 0.6, 0] };
        renderFmSprites(safeDt, camPose);
      } else if (fmSpritesRenderedOnSelf) {
        clearFmSpritesFromRenderer();
      }

      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(
          SLOT_ID,
          emitter.pos,
          emitter.col,
          emitter.getCount(),
          activeLayer,
          activeLayer === "scene" ? { priority: 10 } : undefined
        );
      }

      updateOverlayTags(renderedFrames);
      updateHudGauges();
    }

    // --- Interaction Clic / Tap directe sur la Sphère 360° ---
    function handleWorldTap(clientX, clientY, canvasOpt, cameraOpt) {
      if (!params.enabled || isSleeping || portalSuspended) return false;
      unlockSwingAudioOnGesture();
      if (params.showSprites) {
        const sprRay = rayFromClient(clientX, clientY, canvasOpt || activeCanvas, cameraOpt || activeCamera);
        const sprHit = hitTestFmSprite(sprRay);
        if (sprHit && sprHit.sprite) {
          triggerFmSprite(sprHit.sprite);
          return true;
        }
      }
      if (isPteroForm(localPlayer)) {
        const ptRay = rayFromClient(clientX, clientY, canvasOpt || activeCanvas, cameraOpt || activeCamera);
        if (ptRay && localPlayer.ptero) {
          const hit = rayRoomDistance(ptRay.origin, ptRay.dir, planes);
          const aimPt = hit && hit.hit ? hit.point : vAddScaled(ptRay.origin, ptRay.dir, 1.4);
          const dir = vSub(aimPt, localPlayer.ptero.pos);
          if (Math.hypot(dir[0], dir[1], dir[2]) > 0.05) {
            const angs = anglesFromForward(dir);
            localPlayer.ptero.targetYawDeg = angs.yawDeg;
            localPlayer.ptero.targetPitchDeg = clamp(angs.pitchDeg, -38, 38);
            localPlayer.ptero.boostTimer = 0.55;
            if (params.audioEnabled) playLocalSwingSound(currentSwingScale);
            syncLocalPlayerToFirebase(false);
          }
        }
        return true;
      }
      lastActivityMs = Date.now();
      const cam = cameraOpt || activeCamera;
      const cvs = canvasOpt || activeCanvas;
      const ray = rayFromClient(clientX, clientY, cvs, cam);
      if (!ray) return false;
      const scfg = getSkyConfig();
      const isLizScene = params.skinMode === "lizard" && !isLizardSky();
      let sceneHitPt = null;
      let sceneHitNorm = null;
      let wp;
      if (isLizScene) {
        const hit = raycastActiveScene(ray.origin, ray.dir, 25.0, false, isOctopusForm(localPlayer));
        if (!hit || !hit.hit) return false;
        sceneHitPt = hit.kind === "mesh" ? hit.point.slice() : clampInsidePlanes(hit.point, planes);
        sceneHitNorm = hit.normal ? hit.normal.slice() : planes[clamp(hit.wallIdx | 0, 0, Math.max(0, planes.length - 1))].normal.slice();
        wp = surfacePointToXY(sceneHitPt, [0, 0, -1], scfg, false);
      } else {
        wp = rayToXY(ray.origin, ray.dir);
      }

      if (needsRemakeOnNextClick) {
        needsRemakeOnNextClick = false;
        syncLocalPlayerToFirebase(true);
      }

      // 1. Détection de clic sur une créature (bot ou joueur distant) ou sur soi
      let clickedCreature = null;
      const isLizMode = params.skinMode === "lizard";
      let bestDist = isLizMode ? 40.0 : 58.0;
      let bestDist3D = Math.max(0.11, 0.24 * LIZARD_BASE_SCALE * params.size * crowdScaleMult);
      const others = [];
      if (!portalChoirMode) {
        remotePlayers.forEach((p) => others.push(p));
        for (let i = 0; i < demoBots.length; i++) others.push(demoBots[i]);
        if (euBot) others.push(euBot);
      }

      if (isLizScene && sceneHitPt) {
        for (let i = 0; i < others.length; i++) {
          const p = others[i];
          const pPos = (isTacheForm(p) && p.tache)
            ? p.tache.smoothCenter
            : ((isPaperForm(p) && p.paper)
              ? p.paper.smoothCenter
              : ((isTadpoleForm(p) && p.tadpole)
                ? p.tadpole.smoothCenter
                : ((p.lizard && p.lizard.spine && p.lizard.spine[1]) ? p.lizard.spine[1].pos : (p.lizard ? p.lizard.pos : null))));
          if (!pPos) continue;
          const d3 = Math.hypot(pPos[0] - sceneHitPt[0], pPos[1] - sceneHitPt[1], pPos[2] - sceneHitPt[2]);
          const tSc = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
          const pSc = clamp(Number(params.paperScale) || 1.0, 0.35, 2.5);
          const tpSc = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
          const effSz = getEffectiveSize(p);
          const maxR = isTacheForm(p)
            ? Math.max(0.11, 0.17 * effSz * tSc)
            : (isPaperForm(p) ? Math.max(0.11, 0.17 * effSz * pSc) : (isTadpoleForm(p) ? Math.max(0.11, 0.16 * effSz * tpSc) : Math.max(0.11, 0.24 * LIZARD_BASE_SCALE * effSz)));
          if (d3 < maxR && d3 < bestDist3D) {
            bestDist3D = d3;
            clickedCreature = p;
          }
        }
        const lpLz = localPlayer.lizard;
        const lpPos = (isTacheForm(localPlayer) && localPlayer.tache)
          ? localPlayer.tache.smoothCenter
          : ((isPaperForm(localPlayer) && localPlayer.paper)
            ? localPlayer.paper.smoothCenter
            : ((isTadpoleForm(localPlayer) && localPlayer.tadpole)
              ? localPlayer.tadpole.smoothCenter
              : ((lpLz && lpLz.spine && lpLz.spine[1]) ? lpLz.spine[1].pos : (lpLz ? lpLz.pos : null))));
        const tScSelf = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
        const pScSelf = clamp(Number(params.paperScale) || 1.0, 0.35, 2.5);
        const tpScSelf = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
        const effSzSelf = getEffectiveSize(localPlayer);
        const selfHitR = isTacheForm(localPlayer)
          ? Math.max(0.11, 0.17 * effSzSelf * tScSelf)
          : (isPaperForm(localPlayer) ? Math.max(0.11, 0.17 * effSzSelf * pScSelf) : (isTadpoleForm(localPlayer) ? Math.max(0.11, 0.16 * effSzSelf * tpScSelf) : Math.max(0.11, 0.22 * LIZARD_BASE_SCALE * effSzSelf)));
        if (lpPos) {
          const dSelf3 = Math.hypot(lpPos[0] - sceneHitPt[0], lpPos[1] - sceneHitPt[1], lpPos[2] - sceneHitPt[2]);
          if (dSelf3 < selfHitR && dSelf3 <= bestDist3D) {
            if (isFreeLookCenterCamMode()) isCameraCentered = true;
            triggerOwnSwing();
            return true;
          }
        }
      } else {
        for (let i = 0; i < others.length; i++) {
          const p = others[i];
          const d = wrapDist(p.x, p.y, wp.x, wp.y);
          if (d < bestDist) {
            bestDist = d;
            clickedCreature = p;
          }
        }

        const distSelf = wrapDist(localPlayer.x, localPlayer.y, wp.x, wp.y);
        if (distSelf < (isLizMode ? 36.0 : 52.0) && distSelf <= bestDist) {
          if (isFreeLookCenterCamMode()) isCameraCentered = true;
          triggerOwnSwing();
          return true;
        }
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
      const clickSep = getPairMinSeparation();
      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        const m = metricDelta(p.x, p.y, targetX, targetY);
        const d = Math.hypot(m.dx, m.dy);
        if (d < clickSep) {
          const nx = d > 0.001 ? m.dx / d : 1;
          const ny = d > 0.001 ? m.dy / d : 0;
          const pushed = stepXYByTangent(p.x, p.y, nx * clickSep, ny * clickSep, 1.0);
          targetX = pushed.x;
          targetY = pushed.y;
        }
      }

      const dz = Number(params.budget.deadzonePx) || 0;
      if (dz > 0 && wrapDist(localPlayer.targetX, localPlayer.targetY, targetX, targetY) < dz) {
        if (isFreeLookCenterCamMode()) isCameraCentered = true;
        return true;
      }
      if (!consumeActionToken()) {
        showToast("⚡ Énergie en recharge…");
        return true;
      }

      localPlayer.actionCount += 1;
      localPlayer.targetX = targetX;
      localPlayer.targetY = targetY;
      if (isLizScene && sceneHitPt && sceneHitNorm) {
        const lzLoc = ensureLizardState(localPlayer, false);
        lzLoc.clickGoalPos = sceneHitPt.slice();
        lzLoc.clickGoalNormal = sceneHitNorm.slice();
        const hitW = raycastActiveScene(ray.origin, ray.dir, 25.0, false, isOctopusForm(localPlayer));
        lzLoc.clickGoalWallIdx = (hitW && hitW.hit) ? clamp(hitW.wallIdx | 0, 0, Math.max(0, planes.length - 1)) : lzLoc.wallIdx;
        lzLoc.hasGoal = true;
        lzLoc.edgeTurnRem = 0.0;
        lzLoc.goalBestDist = Infinity;
        lzLoc.goalStallTime = 0.0;
        lzLoc.goalElapsed = 0.0;
        lzLoc.lastTargetX = targetX;
        lzLoc.lastTargetY = targetY;
        const rt = buildAnyTangent(sceneHitNorm);
        const fw = vNorm(vCross(sceneHitNorm, rt));
        ripples.push({
          x: targetX,
          y: targetY,
          pos3D: vAddScaled(sceneHitPt, sceneHitNorm, 0.004),
          normal3D: sceneHitNorm,
          right3D: rt,
          fwd3D: fw,
          radius: 5,
          alpha: 0.95
        });
      } else {
        ripples.push({ x: targetX, y: targetY, radius: 5, alpha: 0.95 });
      }
      isCameraCentered = true;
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
      if (st.jellySphereRing && typeof st.jellySphereRing.isDrawActive === "function" && st.jellySphereRing.isDrawActive()) return true;
      if (st.droneProjector && typeof st.droneProjector.isAimActive === "function" && st.droneProjector.isAimActive()) return true;
      if (typeof document !== "undefined") {
        const modals = ["settings-drawer", "library-modal", "rack-modal", "scenario-modal", "montage-drawer", "visuals-modal"];
        for (let i = 0; i < modals.length; i++) {
          const el = document.getElementById(modals[i]);
          if (el && el.classList.contains("open")) return true;
        }
      }
      if (domModal && domModal.classList.contains("visible")) return true;
      if (paperModalOpen) return true;
      return false;
    }

    function hitTestPointerTargets(clientX, clientY, cvs, cam) {
      const ray = rayFromClient(clientX, clientY, cvs, cam);
      if (!ray) return { hitSelf: false, hitOther: false };
      const scfg = getSkyConfig();
      const isLizMode = params.skinMode === "lizard";
      const isLizScene = isLizMode && !isLizardSky();
      const others = [];
      if (!portalChoirMode) {
        remotePlayers.forEach((p) => others.push(p));
        for (let i = 0; i < demoBots.length; i++) others.push(demoBots[i]);
        if (euBot) others.push(euBot);
      }

      if (isLizScene) {
        const hit = raycastActiveScene(ray.origin, ray.dir, 25.0, false, isOctopusForm(localPlayer));
        if (!hit || !hit.hit) return { hitSelf: false, hitOther: false };
        const sceneHitPt = hit.kind === "mesh" ? hit.point.slice() : clampInsidePlanes(hit.point, planes);
        let bestOther = Math.max(0.11, 0.24 * LIZARD_BASE_SCALE * params.size * crowdScaleMult);
        let hitOther = false;
        for (let i = 0; i < others.length; i++) {
          const op = others[i];
          const pPos = (isTacheForm(op) && op.tache)
            ? op.tache.smoothCenter
            : ((isPaperForm(op) && op.paper)
              ? op.paper.smoothCenter
              : ((isTadpoleForm(op) && op.tadpole)
                ? op.tadpole.smoothCenter
                : ((op.lizard && op.lizard.spine && op.lizard.spine[1]) ? op.lizard.spine[1].pos : (op.lizard ? op.lizard.pos : null))));
          if (!pPos) continue;
          const d3 = Math.hypot(pPos[0] - sceneHitPt[0], pPos[1] - sceneHitPt[1], pPos[2] - sceneHitPt[2]);
          if (d3 < bestOther) { bestOther = d3; hitOther = true; }
        }
        const lpLz = localPlayer.lizard;
        const lpPos = (isTacheForm(localPlayer) && localPlayer.tache)
          ? localPlayer.tache.smoothCenter
          : ((isPaperForm(localPlayer) && localPlayer.paper)
            ? localPlayer.paper.smoothCenter
            : ((isTadpoleForm(localPlayer) && localPlayer.tadpole)
              ? localPlayer.tadpole.smoothCenter
              : ((lpLz && lpLz.spine && lpLz.spine[1]) ? lpLz.spine[1].pos : (lpLz ? lpLz.pos : null))));
        const tScSelf = clamp(Number(params.tacheScale) || 1.0, 0.35, 2.5);
        const pScSelf = clamp(Number(params.paperScale) || 1.0, 0.35, 2.5);
        const tpScSelf = clamp(Number(params.tadpoleScale) || 1.0, 0.35, 2.5);
        const effSzSelf = getEffectiveSize(localPlayer);
        const selfHitR = isTacheForm(localPlayer)
          ? Math.max(0.13, 0.17 * effSzSelf * tScSelf)
          : (isPaperForm(localPlayer) ? Math.max(0.13, 0.17 * effSzSelf * pScSelf) : (isTadpoleForm(localPlayer) ? Math.max(0.13, 0.16 * effSzSelf * tpScSelf) : Math.max(0.13, 0.26 * LIZARD_BASE_SCALE * effSzSelf)));
        let hitSelf = false;
        if (lpPos) {
          const dSelf3 = Math.hypot(lpPos[0] - sceneHitPt[0], lpPos[1] - sceneHitPt[1], lpPos[2] - sceneHitPt[2]);
          if (dSelf3 < selfHitR && dSelf3 <= bestOther) hitSelf = true;
        }
        return { hitSelf, hitOther: !hitSelf && hitOther };
      }

      const wp = rayToXY(ray.origin, ray.dir);
      let bestDist = isLizMode ? 40.0 : 58.0;
      let hitOther = false;
      for (let i = 0; i < others.length; i++) {
        const d = wrapDist(others[i].x, others[i].y, wp.x, wp.y);
        if (d < bestDist) { bestDist = d; hitOther = true; }
      }
      const distSelf = wrapDist(localPlayer.x, localPlayer.y, wp.x, wp.y);
      const hitSelf = distSelf < (isLizMode ? 42.0 : 56.0) && distSelf <= bestDist;
      return { hitSelf, hitOther: !hitSelf && hitOther };
    }

    function steerLocalPlayerToScreen(clientX, clientY, cvs, cam, isInitialPress) {
      if (!params.enabled || isSleeping) return false;
      const ray = rayFromClient(clientX, clientY, cvs, cam);
      if (!ray) return false;
      lastActivityMs = Date.now();
      const scfg = getSkyConfig();
      const isLizScene = params.skinMode === "lizard" && !isLizardSky();
      let sceneHitPt = null;
      let sceneHitNorm = null;
      let sceneHitWallIdx = 0;
      let wp;
      if (isLizScene) {
        const hit = raycastActiveScene(ray.origin, ray.dir, 25.0, false, isOctopusForm(localPlayer));
        if (!hit || !hit.hit) return false;
        sceneHitPt = hit.kind === "mesh" ? hit.point.slice() : clampInsidePlanes(hit.point, planes);
        sceneHitWallIdx = clamp(hit.wallIdx | 0, 0, Math.max(0, planes.length - 1));
        sceneHitNorm = hit.normal ? hit.normal.slice() : planes[sceneHitWallIdx].normal.slice();
        wp = surfacePointToXY(sceneHitPt, [0, 0, -1], scfg, false);
      } else {
        wp = rayToXY(ray.origin, ray.dir);
      }

      if (needsRemakeOnNextClick) {
        needsRemakeOnNextClick = false;
        syncLocalPlayerToFirebase(true);
      }

      targetFollowCreature = null;
      closeExpressionMenu();

      const targetX = wrapX(wp.x);
      const targetY = clampY(wp.y);
      localPlayer.targetX = targetX;
      localPlayer.targetY = targetY;

      const tNow = nowPerf();
      if (isLizScene && sceneHitPt && sceneHitNorm) {
        const lzLoc = ensureLizardState(localPlayer, false);
        lzLoc.clickGoalPos = sceneHitPt.slice();
        lzLoc.clickGoalNormal = sceneHitNorm.slice();
        lzLoc.clickGoalWallIdx = sceneHitWallIdx;
        lzLoc.hasGoal = true;
        lzLoc.edgeTurnRem = 0.0;
        lzLoc.goalBestDist = Infinity;
        lzLoc.goalStallTime = 0.0;
        lzLoc.goalElapsed = 0.0;
        lzLoc.lastTargetX = targetX;
        lzLoc.lastTargetY = targetY;
        if (isInitialPress || (tNow - ptrLastDragRippleMs) >= 140) {
          ptrLastDragRippleMs = tNow;
          const rt = buildAnyTangent(sceneHitNorm);
          const fw = vNorm(vCross(sceneHitNorm, rt));
          ripples.push({
            x: targetX,
            y: targetY,
            pos3D: vAddScaled(sceneHitPt, sceneHitNorm, 0.004),
            normal3D: sceneHitNorm,
            right3D: rt,
            fwd3D: fw,
            radius: isInitialPress ? 5 : 3.5,
            alpha: isInitialPress ? 0.92 : 0.58
          });
        }
      } else if (isInitialPress || (tNow - ptrLastDragRippleMs) >= 140) {
        ptrLastDragRippleMs = tNow;
        ripples.push({ x: targetX, y: targetY, radius: isInitialPress ? 5 : 3.5, alpha: isInitialPress ? 0.92 : 0.58 });
      }

      if (params.cameraMode === "center" && params.autoFollowCamera !== false) {
        isCameraCentered = true;
      }
      if (isInitialPress || (tNow - ptrLastDragSyncMs) >= 250) {
        ptrLastDragSyncMs = tNow;
        syncLocalPlayerToFirebase(false);
      }
      return true;
    }

    function capturePreDragTarget() {
      const lz = localPlayer && localPlayer.lizard ? localPlayer.lizard : null;
      return {
        targetX: localPlayer.targetX,
        targetY: localPlayer.targetY,
        hasGoal: lz ? Boolean(lz.hasGoal) : false,
        clickGoalPos: lz && Array.isArray(lz.clickGoalPos) ? lz.clickGoalPos.slice() : null,
        clickGoalU: lz && Array.isArray(lz.clickGoalU) ? lz.clickGoalU.slice() : null,
        clickGoalNormal: lz && Array.isArray(lz.clickGoalNormal) ? lz.clickGoalNormal.slice() : null,
        clickGoalWallIdx: lz ? (lz.clickGoalWallIdx | 0) : 0,
        lastTargetX: lz ? lz.lastTargetX : localPlayer.targetX,
        lastTargetY: lz ? lz.lastTargetY : localPlayer.targetY
      };
    }

    function restorePreDragTarget() {
      if (!ptrPreDragTarget) return;
      const snap = ptrPreDragTarget;
      ptrPreDragTarget = null;
      localPlayer.targetX = snap.targetX;
      localPlayer.targetY = snap.targetY;
      const lz = localPlayer && localPlayer.lizard ? localPlayer.lizard : null;
      if (lz) {
        lz.hasGoal = snap.hasGoal;
        if (snap.clickGoalPos) lz.clickGoalPos = snap.clickGoalPos.slice();
        if (snap.clickGoalU) lz.clickGoalU = snap.clickGoalU.slice();
        if (snap.clickGoalNormal) lz.clickGoalNormal = snap.clickGoalNormal.slice();
        lz.clickGoalWallIdx = snap.clickGoalWallIdx;
        lz.lastTargetX = snap.lastTargetX;
        lz.lastTargetY = snap.lastTargetY;
      }
    }

    function onCanvasPointerDown(e) {
      if (!params.enabled || isSleeping || portalSuspended || isDelegatedToMouchePtero()) return;
      if (e.pointerType === "mouse" && (e.button === 2 || (e.button === 0 && e.ctrlKey))) {
        if ((isFlatTopdownActive() || isAnyStickTpsMode()) && !e.shiftKey && !isStudioToolBlockingTap()) {
          const dragObj = isFlatTopdownActive() ? tacheCamDrag : tpsCamDrag;
          dragObj.active = true;
          dragObj.pointerId = e.pointerId;
          dragObj.lastX = e.clientX;
          dragObj.lastY = e.clientY;
          if (boundCanvas && typeof boundCanvas.setPointerCapture === "function") {
            try { boundCanvas.setPointerCapture(e.pointerId); } catch (_) {}
          }
        }
        return;
      }
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.shiftKey || isStudioToolBlockingTap()) return;
      const tNow = nowPerf();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        ptrDownStart = { x: e.clientX, y: e.clientY, time: tNow };
        ptrLastX = e.clientX;
        ptrLastY = e.clientY;
        ptrDragged = false;
        ptrPinched = false;
        ptrDragSteerActive = false;
        octoHoldFollowActive = false;
        ptrDragSteerMoved = false;
        ptrDragSteerStartedOnSelf = false;
        ptrDragSteerStartedOnOther = false;
        ptrPreDragTarget = capturePreDragTarget();
        if (isPteroForm(localPlayer) && (tNow - ptrLastPinchEndMs) > 220) {
          if (activeCamera && typeof activeCamera.cancelDrag === "function") activeCamera.cancelDrag();
          pteroDrag.active = true;
          pteroDrag.startX = e.clientX;
          pteroDrag.startY = e.clientY;
          pteroDrag.dx = 0;
          pteroDrag.dy = 0;
          ptrDragSteerActive = true;
          ptrDragSteerStartedOnSelf = false;
          ptrDragSteerStartedOnOther = false;
        } else if (isAnyDirectionalStickMode() && (tNow - ptrLastPinchEndMs) > 220) {
          if (activeCamera && typeof activeCamera.cancelDrag === "function") activeCamera.cancelDrag();
          const hit = hitTestPointerTargets(e.clientX, e.clientY, boundCanvas, activeCamera);
          lizardStick.active = true;
          lizardStick.startX = e.clientX;
          lizardStick.startY = e.clientY;
          lizardStick.dx = 0;
          lizardStick.dy = 0;
          lizardStick.nx = 0;
          lizardStick.ny = 0;
          lizardStick.mag = 0;
          lizardStick.moved = false;
          ptrDragSteerActive = true;
          ptrDragSteerStartedOnSelf = hit.hitSelf;
          ptrDragSteerStartedOnOther = hit.hitOther;
        } else if (params.dragSteer && !isFreeLookCenterCamMode() && (tNow - ptrLastPinchEndMs) > 220) {
          if (activeCamera && typeof activeCamera.cancelDrag === "function") activeCamera.cancelDrag();
          const hit = hitTestPointerTargets(e.clientX, e.clientY, boundCanvas, activeCamera);
          ptrDragSteerActive = true;
          ptrDragSteerStartedOnSelf = hit.hitSelf;
          ptrDragSteerStartedOnOther = hit.hitOther;
        }
      } else if (activePointers.size >= 2) {
        ptrPinched = true;
        ptrDragSteerActive = false;
        ptrDragSteerMoved = false;
        resetLizardStick();
        isCameraCentered = false;
        focusNeedsResetToClose = true;
        const ptrArr = Array.from(activePointers.values());
        tachePinchDist = Math.hypot(ptrArr[1].x - ptrArr[0].x, ptrArr[1].y - ptrArr[0].y);
        tachePinchMidX = 0.5 * (ptrArr[0].x + ptrArr[1].x);
        tachePinchMidY = 0.5 * (ptrArr[0].y + ptrArr[1].y);
        if (tNow - ptrDownStart.time < 280) {
          restorePreDragTarget();
        }
      }
    }

    function applyOctoCenterTwoFingerMove(dDist, dMidX, dMidY) {
      if (!activeCamera || !isOctopusCenterCamMode()) return;
      const scfg = getSkyConfig();
      const baseEye = Array.isArray(scfg.skyCenter) ? scfg.skyCenter : [0.0, 0.6, 0.0];
      const curOff = Array.isArray(activeCamera.targetAltOffset) ? activeCamera.targetAltOffset : [0.0, 0.0, 0.0];
      const h = Math.max((boundCanvas && boundCanvas.clientHeight) || (typeof window !== "undefined" ? window.innerHeight : 0) || 600, 220);
      const fwd = typeof activeCamera.getLookDirection === "function" ? vNorm(activeCamera.getLookDirection()) : [0.0, 0.0, -1.0];
      let right = vCross(fwd, [0.0, 1.0, 0.0]);
      const rLen = Math.hypot(right[0], right[1], right[2]);
      right = rLen > 1e-4 ? [right[0] / rLen, right[1] / rLen, right[2] / rLen] : [1.0, 0.0, 0.0];
      const dollyStep = Number.isFinite(dDist) ? (dDist / h) * 2.8 : 0.0;
      const panStep = Number.isFinite(dMidX) ? (-dMidX / h) * 2.4 : 0.0;
      // Sens inversé type « attraper la scène » : glisser vers le bas monte la caméra (+Y), vers le haut la descend (-Y)
      const liftStep = Number.isFinite(dMidY) ? (dMidY / h) * 2.2 : 0.0;
      const rawEye = [
        baseEye[0] + (curOff[0] || 0.0) + fwd[0] * dollyStep + right[0] * panStep,
        baseEye[1] + (curOff[1] || 0.0) + fwd[1] * dollyStep + right[1] * panStep + liftStep,
        baseEye[2] + (curOff[2] || 0.0) + fwd[2] * dollyStep + right[2] * panStep
      ];
      const clamped = clampPointInsideRoom(rawEye, 0.16);
      const nextOff = [
        clamped[0] - baseEye[0],
        clamped[1] - baseEye[1],
        clamped[2] - baseEye[2]
      ];
      if (Array.isArray(activeCamera.targetAltOffset)) {
        activeCamera.targetAltOffset[0] = nextOff[0];
        activeCamera.targetAltOffset[1] = nextOff[1];
        activeCamera.targetAltOffset[2] = nextOff[2];
      } else {
        activeCamera.targetAltOffset = nextOff;
      }
      if (!Array.isArray(activeCamera.altOffset)) {
        activeCamera.altOffset = nextOff.slice();
      }
      if (Array.isArray(activeCamera.pivot)) {
        activeCamera.pivot[0] = baseEye[0];
        activeCamera.pivot[1] = baseEye[1];
        activeCamera.pivot[2] = baseEye[2];
      }
      if (Array.isArray(activeCamera.targetPivot)) {
        activeCamera.targetPivot[0] = baseEye[0];
        activeCamera.targetPivot[1] = baseEye[1];
        activeCamera.targetPivot[2] = baseEye[2];
      }
      activeCamera.orbitDistance = 0.0;
      activeCamera.targetOrbitDistance = 0.0;
      lastActivityMs = Date.now();
    }

    function onCanvasPointerMove(e) {
      if (portalSuspended) return;
      if (tacheCamDrag.active && e.pointerId === tacheCamDrag.pointerId) {
        if (isFlatTopdownActive()) {
          applyTacheOrbitDrag(e.clientX - tacheCamDrag.lastX, e.clientY - tacheCamDrag.lastY);
        }
        tacheCamDrag.lastX = e.clientX;
        tacheCamDrag.lastY = e.clientY;
        return;
      }
      if (tpsCamDrag.active && e.pointerId === tpsCamDrag.pointerId) {
        if (isAnyStickTpsMode()) {
          applyTpsOrbitDrag(e.clientX - tpsCamDrag.lastX, e.clientY - tpsCamDrag.lastY);
        }
        tpsCamDrag.lastX = e.clientX;
        tpsCamDrag.lastY = e.clientY;
        return;
      }
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const tNow = nowPerf();
      if (activePointers.size >= 2 || ptrPinched) {
        ptrPinched = true;
        ptrDragSteerActive = false;
        ptrDragSteerMoved = false;
        resetLizardStick();
        isCameraCentered = false;
        focusNeedsResetToClose = true;
        if (activePointers.size >= 2 && isFlatTopdownActive()) {
          const ptrArr = Array.from(activePointers.values());
          const dist = Math.hypot(ptrArr[1].x - ptrArr[0].x, ptrArr[1].y - ptrArr[0].y);
          const midX = 0.5 * (ptrArr[0].x + ptrArr[1].x);
          const midY = 0.5 * (ptrArr[0].y + ptrArr[1].y);
          if (tachePinchDist > 4 && dist > 4) {
            tacheUserZoomMul = clamp(tacheUserZoomMul * (tachePinchDist / dist), 0.52, 2.40);
            applyTacheOrbitDrag(midX - tachePinchMidX, midY - tachePinchMidY);
          }
          tachePinchDist = dist;
          tachePinchMidX = midX;
          tachePinchMidY = midY;
        } else if (activePointers.size >= 2 && isAnyStickTpsMode()) {
          const ptrArr = Array.from(activePointers.values());
          const midX = 0.5 * (ptrArr[0].x + ptrArr[1].x);
          const midY = 0.5 * (ptrArr[0].y + ptrArr[1].y);
          applyTpsOrbitDrag(midX - tachePinchMidX, midY - tachePinchMidY);
          tachePinchMidX = midX;
          tachePinchMidY = midY;
        } else if (activePointers.size >= 2 && isOctopusCenterCamMode()) {
          const ptrArr = Array.from(activePointers.values());
          const dist = Math.hypot(ptrArr[1].x - ptrArr[0].x, ptrArr[1].y - ptrArr[0].y);
          const midX = 0.5 * (ptrArr[0].x + ptrArr[1].x);
          const midY = 0.5 * (ptrArr[0].y + ptrArr[1].y);
          if (tachePinchDist > 4 && dist > 4) {
            applyOctoCenterTwoFingerMove(dist - tachePinchDist, midX - tachePinchMidX, midY - tachePinchMidY);
          }
          tachePinchDist = dist;
          tachePinchMidX = midX;
          tachePinchMidY = midY;
        }
        return;
      }
      if ((tNow - ptrLastPinchEndMs) <= 220) return;
      const moveDist = Math.hypot(e.clientX - ptrDownStart.x, e.clientY - ptrDownStart.y);
      if (ptrDragSteerActive) {
        if (activeCamera && typeof activeCamera.cancelDrag === "function") activeCamera.cancelDrag();
        if (moveDist > 7) ptrDragSteerMoved = true;
        if (pteroDrag.active) {
          pteroDrag.dx = e.clientX - pteroDrag.startX;
          pteroDrag.dy = e.clientY - pteroDrag.startY;
          return;
        }
        if (lizardStick.active) {
          const dx = e.clientX - lizardStick.startX;
          const dy = e.clientY - lizardStick.startY;
          lizardStick.dx = dx;
          lizardStick.dy = dy;
          const maxR = 54.0;
          const deadR = 6.0;
          const dist = Math.hypot(dx, dy);
          if (dist > 7) {
            lizardStick.moved = true;
            ptrDragSteerMoved = true;
          }
          if (dist > deadR) {
            const clamped = Math.min(dist, maxR);
            const normMag = (clamped - deadR) / (maxR - deadR);
            lizardStick.nx = (dx / dist) * normMag;
            lizardStick.ny = (-dy / dist) * normMag;
            lizardStick.mag = normMag;
          } else {
            lizardStick.nx = 0;
            lizardStick.ny = 0;
            lizardStick.mag = 0;
          }
          updateLizardStickHud();
          lastActivityMs = Date.now();
          if (lizardStick.moved && (tNow - ptrLastDragSyncMs) >= 250) {
            ptrLastDragSyncMs = tNow;
            syncLocalPlayerToFirebase(false);
          }
          return;
        }
        if (ptrDragSteerMoved && (tNow - ptrLastDragSteerMs) >= 24) {
          ptrLastDragSteerMs = tNow;
          steerLocalPlayerToScreen(e.clientX, e.clientY, boundCanvas, activeCamera, false);
        }
        return;
      }
      if (!ptrDragged && moveDist > 8) {
        ptrDragged = true;
        isCameraCentered = false;
        focusNeedsResetToClose = true;
        if (isFreeLookCenterCamMode() && alienCamTransition.active) {
          alienCamTransition.active = false;
        }
      }
      if (ptrDragged && isFlatTopdownActive()) {
        applyTacheOrbitDrag(e.clientX - ptrLastX, e.clientY - ptrLastY);
      }
      ptrLastX = e.clientX;
      ptrLastY = e.clientY;
    }

    function onCanvasPointerUp(e) {
      if (tacheCamDrag.active && e.pointerId === tacheCamDrag.pointerId) {
        tacheCamDrag.active = false;
        tacheCamDrag.pointerId = -1;
        return;
      }
      if (tpsCamDrag.active && e.pointerId === tpsCamDrag.pointerId) {
        tpsCamDrag.active = false;
        tpsCamDrag.pointerId = -1;
        return;
      }
      if (tpsCamDrag.active && e.pointerId === tpsCamDrag.pointerId) {
        if (isAnyStickTpsMode()) {
          applyTpsOrbitDrag(e.clientX - tpsCamDrag.lastX, e.clientY - tpsCamDrag.lastY);
        }
        tpsCamDrag.lastX = e.clientX;
        tpsCamDrag.lastY = e.clientY;
        return;
      }
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) tachePinchDist = 0.0;
      if (activePointers.size === 0) {
        const tNow = nowPerf();
        const elapsed = tNow - ptrDownStart.time;
        const wasPinch = ptrPinched;
        const wasDrag = ptrDragged;
        const wasSteer = ptrDragSteerActive;
        const wasSteerMoved = ptrDragSteerMoved;
        const startedSelf = ptrDragSteerStartedOnSelf;
        const startedOther = ptrDragSteerStartedOnOther;
        const wasPteroDrag = pteroDrag.active;
        const wasLizardStick = lizardStick.active;
        const wasLizardStickMoved = lizardStick.moved;
        pteroDrag.active = false;
        pteroDrag.dx = 0;
        pteroDrag.dy = 0;
        resetLizardStick();
        ptrPinched = false;
        ptrDragged = false;
        ptrDragSteerActive = false;
        ptrDragSteerMoved = false;
        ptrDragSteerStartedOnSelf = false;
        ptrDragSteerStartedOnOther = false;
        ptrPreDragTarget = null;
        if (wasPinch) {
          ptrLastPinchEndMs = tNow;
          return;
        }
        if ((tNow - ptrLastPinchEndMs) <= 220) return;
        if (wasSteer) {
          if (wasLizardStick && wasLizardStickMoved) {
            if (localPlayer && localPlayer.lizard) localPlayer.lizard.hasGoal = false;
            syncLocalPlayerToFirebase(false);
          } else if (!wasSteerMoved && elapsed < 900 && !isStudioToolBlockingTap() && !e.shiftKey) {
            if (wasPteroDrag) {
              handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera);
            } else if (startedSelf) {
              triggerOwnSwing();
            } else if (startedOther) {
              handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera);
            } else if (wasLizardStick) {
              if (params.showSprites) handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera);
            } else {
              if (!params.showSprites || !handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera)) {
                steerLocalPlayerToScreen(e.clientX, e.clientY, boundCanvas, activeCamera, true);
              }
            }
          } else if (wasSteerMoved) {
            syncLocalPlayerToFirebase(false);
          }
          return;
        }
        const maxTapMs = isFreeLookCenterCamMode() ? 380 : 900;
        if (!wasDrag && elapsed < maxTapMs && !isStudioToolBlockingTap() && !e.shiftKey) {
          handleWorldTap(e.clientX, e.clientY, boundCanvas, activeCamera);
        }
      }
    }

    function onCanvasWheel(e) {
      if (!params.enabled || portalSuspended) return;
      if (isFlatTopdownActive() && e && Number.isFinite(e.deltaY)) {
        const wheelStep = e.ctrlKey ? 0.0045 : 0.0014;
        tacheUserZoomMul = clamp(tacheUserZoomMul * Math.exp(e.deltaY * wheelStep), 0.52, 2.40);
        focusNeedsResetToClose = true;
        lastActivityMs = Date.now();
        return;
      }
      isCameraCentered = false;
      focusNeedsResetToClose = true;
      lastActivityMs = Date.now();
    }

    function onPteroKey(ev, isDown) {
      if (!params.enabled || !isPteroForm(localPlayer)) return;
      const tag = ev.target && ev.target.tagName ? String(ev.target.tagName).toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const code = ev.code || "";
      if (code === "KeyW" || code === "ArrowUp") pteroKeys.fwd = isDown;
      else if (code === "KeyS" || code === "ArrowDown") pteroKeys.back = isDown;
      else if (code === "KeyA" || code === "ArrowLeft") pteroKeys.left = isDown;
      else if (code === "KeyD" || code === "ArrowRight") pteroKeys.right = isDown;
      else if (code === "Space" || code === "KeyE") pteroKeys.up = isDown;
      else if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyC") pteroKeys.down = isDown;
    }
    const onPteroKeyDown = (ev) => onPteroKey(ev, true);
    const onPteroKeyUp = (ev) => onPteroKey(ev, false);

    const onDocMiniGameInput = () => {
      if (!isAnyMiniGameOpen()) return;
      notifyExternalActivity(true);
    };
    const onDocMiniGameMove = () => {
      if (!isAnyMiniGameOpen()) return;
      const now = Date.now();
      if (now - lastDocMoveActivityMs < 1000) return;
      lastDocMoveActivityMs = now;
      notifyExternalActivity(true);
    };
    const handlePageUnload = () => {
      if (!fbConnected || !fbDb || !fbUid || fbSlotId === null || isSleeping) return;
      const sid = fbSlotId;
      fbUnloadedSlot = true;
      cancelSlotOnDisconnect(sid);
      try {
        const p = fbDb.ref("slots/" + sid).remove();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}
    };
    const handlePageShow = (ev) => {
      if (!fbUnloadedSlot || !(ev && ev.persisted)) return;
      if (fbConnected && !isSleeping && fbDb) {
        fbUnloadedSlot = false;
        fbSlotId = null;
        claimFirebaseSlot();
      }
    };
    let lifecycleListenersBound = false;
    function bindLifecycleListeners() {
      if (lifecycleListenersBound) return;
      lifecycleListenersBound = true;
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("pointerdown", onDocMiniGameInput, true);
        document.addEventListener("touchstart", onDocMiniGameInput, true);
        document.addEventListener("keydown", onDocMiniGameInput, true);
        document.addEventListener("pointermove", onDocMiniGameMove, true);
      }
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("pagehide", handlePageUnload);
        window.addEventListener("beforeunload", handlePageUnload);
        window.addEventListener("pageshow", handlePageShow);
      }
    }
    function unbindLifecycleListeners() {
      if (!lifecycleListenersBound) return;
      lifecycleListenersBound = false;
      if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
        document.removeEventListener("pointerdown", onDocMiniGameInput, true);
        document.removeEventListener("touchstart", onDocMiniGameInput, true);
        document.removeEventListener("keydown", onDocMiniGameInput, true);
        document.removeEventListener("pointermove", onDocMiniGameMove, true);
      }
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("pagehide", handlePageUnload);
        window.removeEventListener("beforeunload", handlePageUnload);
        window.removeEventListener("pageshow", handlePageShow);
      }
    }
    bindLifecycleListeners();

    function bindCanvasListeners(cvs) {
      if (!cvs || typeof cvs.addEventListener !== "function" || boundCanvas === cvs) return;
      unbindCanvasListeners();
      boundCanvas = cvs;
      cvs.addEventListener("pointerdown", onCanvasPointerDown, { passive: true });
      cvs.addEventListener("pointermove", onCanvasPointerMove, { passive: true });
      cvs.addEventListener("pointerup", onCanvasPointerUp, { passive: true });
      cvs.addEventListener("pointercancel", onCanvasPointerUp, { passive: true });
      cvs.addEventListener("wheel", onCanvasWheel, { passive: true });
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("keydown", onPteroKeyDown);
        window.addEventListener("keyup", onPteroKeyUp);
      }
    }

    function unbindCanvasListeners() {
      tacheCamDrag.active = false;
      tacheCamDrag.pointerId = -1;
      tpsCamDrag.active = false;
      tpsCamDrag.pointerId = -1;
      tachePinchDist = 0.0;
      if (!boundCanvas || typeof boundCanvas.removeEventListener !== "function") return;
      boundCanvas.removeEventListener("pointerdown", onCanvasPointerDown);
      boundCanvas.removeEventListener("pointermove", onCanvasPointerMove);
      boundCanvas.removeEventListener("pointerup", onCanvasPointerUp);
      boundCanvas.removeEventListener("pointercancel", onCanvasPointerUp);
      boundCanvas.removeEventListener("wheel", onCanvasWheel);
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("keydown", onPteroKeyDown);
        window.removeEventListener("keyup", onPteroKeyUp);
      }
      boundCanvas = null;
    }

    function persistStudioParams() {
      if (isUserMode) return;
      saveStored(STORAGE_KEY, {
        support: params.support,
        skinMode: params.skinMode,
        compensation: params.compensation,
        avoidColliders: params.avoidColliders,
        avoidOthers: params.avoidOthers,
        turnRadius: params.turnRadius,
        autoFollowCamera: params.autoFollowCamera,
        dragSteer: params.dragSteer,
        compactAlienMenu: params.compactAlienMenu,
        droneCreaStyle: params.droneCreaStyle,
        size: params.size,
        speed: params.speed,
        radius: params.radius,
        renderStyle: params.renderStyle,
        showHud: params.showHud,
        showNames: params.showNames,
        showEuBot: params.showEuBot,
        localDemoBots: params.localDemoBots,
        audioEnabled: params.audioEnabled,
        swingScale: params.swingScale,
        tacheScale: params.tacheScale,
        tacheShapeMode: params.tacheShapeMode,
        octopusScale: params.octopusScale,
        paperScale: params.paperScale,
        paperMotionMode: params.paperMotionMode,
        paperShapeSource: params.paperShapeSource
      });
      // firebaseEnabled n'est pas persisté quand cfg.firebaseEnabled === false
    }

    const api = {
      id: "firemoji360",
      setCamera(camera, canvas) {
        if (activeCamera && activeCamera !== camera) {
          activeCamera._firemojiCenterLock = false;
          activeCamera._externalTwoFingerMove = false;
          activeCamera._poseOverride = null;
        }
        activeCamera = camera;
        activeCanvas = canvas;
        updateCameraLockFlags();
        if (canvas) bindCanvasListeners(canvas);
        if (params.enabled) {
          if (isTacheForm(localPlayer)) setTacheCamModeInternal(params.tacheCamMode);
          else if (isPaperForm(localPlayer)) setPaperCamModeInternal(params.paperCamMode);
          else if (isTadpoleForm(localPlayer)) setTadpoleCamModeInternal(params.tadpoleCamMode);
          else if (params.cameraMode === "center") refreshCameraEyeAlignment();
          else setCameraModeInternal(params.cameraMode, false);
        }
      },
      setWallBakeHooks(hooks) {
        wallBakeHooks = hooks && typeof hooks === "object" ? hooks : null;
        if (params.enabled && params.cameraMode !== "center") {
          applyBakedWallsState(true);
        }
      },
      setArchiComplement(archi) {
        archiComplementApi = archi && typeof archi === "object" ? archi : null;
        api.notifyReliefChanged();
        syncAlienCamUi();
      },
      setMeshProviders(m3d, a3d) {
        mesh3dProvider = m3d && typeof m3d === "object" ? m3d : null;
        asset3dProvider = a3d && typeof a3d === "object" ? a3d : null;
        api.notifyReliefChanged();
      },
      notifyReliefChanged() {
        if (params.skinMode !== "lizard" || isLizardSky()) {
          syncAlienCamUi();
          return;
        }
        const scfgR = getSkyConfig();
        const ents = getAllEntities();
        for (let i = 0; i < ents.length; i++) {
          const ent = ents[i];
          if (!ent || isPteroForm(ent)) continue;
          const lz = ent.lizard;
          if (!lz) continue;
          const forceAll = isOctopusForm(ent);
          const reliefOn = isReliefWalkActive(ent);
          if (reliefOn) {
            const snapR = snapPointToRelief(lz.pos, lz.normal, lz.forward, 0.55, 0.30, forceAll);
            if (snapR && snapR.hit) {
              lz.pos = snapR.point.slice();
              lz.normal = vNorm(snapR.normal);
              lz.wallIdx = findNearestWallIdx(lz.pos);
              lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          } else {
            const wI = findNearestWallIdx(lz.pos);
            const pl = planes[wI];
            if (pl) {
              const sd = vDot(pl.normal, lz.pos) - pl.d;
              lz.pos = clampInsidePlanes(vAddScaled(lz.pos, pl.normal, -sd), planes);
              lz.normal = pl.normal.slice();
              lz.wallIdx = wI;
              lz.forward = vNorm(projectToPlane(lz.forward || buildAnyTangent(lz.normal), lz.normal));
              lz.right = vNorm(vCross(lz.forward, lz.normal));
            }
          }
          if (isOctopusForm(ent) && ent.octopus) {
            ent.octopus.lastResnapAll = true;
            updateOctopusEntity(ent, 0.016, scfgR);
          } else if (isTacheForm(ent) && ent.tache) {
            ent.tache.centerInit = false;
            updateTacheEntity(ent, 0.016, scfgR);
          } else if (isPaperForm(ent) && ent.paper) {
            ent.paper.centerInit = false;
            updatePaperEntity(ent, 0.016, scfgR);
          } else if (isTadpoleForm(ent) && ent.tadpole) {
            ent.tadpole.centerInit = false;
            updateTadpoleEntity(ent, 0.016, scfgR);
          } else {
            rebuildLizardTrail(ent, lz, scfgR, true);
          }
        }
        syncAlienCamUi();
      },
      setMouchePterodactyle(mpApi) {
        mouchePteroApi = mpApi && typeof mpApi === "object" ? mpApi : null;
        mpSpritesSyncDirty = true;
        lastMpForSpr = null;
        lastMpPersistFlag = null;
        if (params.enabled && isPteroForm(localPlayer) && !(localPlayer.morph && localPlayer.morph.active)) {
          activateMouchePteroForLocal();
        }
      },
      onSkyImageReady() {
        if (params.enabled && params.cameraMode !== "center") {
          applyBakedWallsState(true);
        }
      },
      getCameraMode() {
        return params.cameraMode;
      },
      setCameraMode(mode) {
        setCameraModeInternal(mode, false);
        persistStudioParams();
      },
      isCameraEyeLocked() {
        return Boolean(params.enabled && !portalSuspended && params.cameraMode !== "free");
      },
      isDragSteerActive() {
        return Boolean(params.enabled && !portalSuspended && params.dragSteer && !isFreeLookCenterCamMode());
      },
      setDragSteer(on) {
        setDragSteerInternal(on, false);
        persistStudioParams();
      },
      setEnabled(on) {
        params.enabled = Boolean(on);
        updateCameraLockFlags();
        if (params.enabled) {
          if (isTacheForm(localPlayer)) setTacheCamModeInternal(params.tacheCamMode);
          else if (isPaperForm(localPlayer)) setPaperCamModeInternal(params.paperCamMode);
          else if (isTadpoleForm(localPlayer)) setTadpoleCamModeInternal(params.tadpoleCamMode);
          else if (params.cameraMode === "center") refreshCameraEyeAlignment();
          else setCameraModeInternal(params.cameraMode, false);
        } else {
          clearDronePoseOverride();
          applyBakedWallsState(false);
        }
        updateHudVisibility();
        if (!params.enabled) {
          const mpOff = getMouchePteroApi();
          if (mpOff && typeof mpOff.setPersistentSprites === "function") mpOff.setPersistentSprites(false);
          deactivateMouchePteroForLocal(false);
        } else if (isPteroForm(localPlayer) && !(localPlayer.morph && localPlayer.morph.active)) {
          activateMouchePteroForLocal();
        }
        if (!params.enabled && renderer && typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(SLOT_ID, null, null, 0, api.getLayer());
          clearFmSpritesFromRenderer();
        }
      },
      isEnabled() {
        return Boolean(params.enabled);
      },
      getLayer() {
        return (params.skinMode === "lizard" && params.support === "scene") ? "scene" : "sky";
      },
      getParams() {
        return Object.assign({}, params);
      },
      setParam(key, value) {
        if (key === "enabled") {
          api.setEnabled(value);
          return;
        }
        if (key === "cameraMode") {
          setCameraModeInternal(String(value || "center"), false);
        } else if (key === "support") {
          const nextSup = String(value || "sky") === "scene" ? "scene" : "sky";
          params.support = nextSup;
          mpSpritesSyncDirty = true;
          if (params.skinMode === "lizard") {
            const ents = getAllEntities();
            for (let i = 0; i < ents.length; i++) ensureLizardState(ents[i], true);
          }
          if (params.enabled) refreshCameraEyeAlignment();
        } else if (key === "avoidColliders") {
          params.avoidColliders = Boolean(value);
        } else if (key === "avoidOthers") {
          params.avoidOthers = Boolean(value);
        } else if (key === "turnRadius") {
          params.turnRadius = clamp(Number.isFinite(Number(value)) ? Number(value) : 1.0, 0.2, 2.0);
        } else if (key === "skinMode") {
          const nextMode = String(value || "biogen") === "lizard" ? "lizard" : "biogen";
          params.skinMode = nextMode;
          mpSpritesSyncDirty = true;
          if (nextMode === "lizard") {
            const ents = getAllEntities();
            for (let i = 0; i < ents.length; i++) ensureLizardState(ents[i], true);
          }
          if (params.enabled) refreshCameraEyeAlignment();
          updateTopHudUi();
          updateModalUi();
          syncAlienCamUi();
        } else if (key === "dragSteer") {
          setDragSteerInternal(Boolean(value), false);
        } else if (key === "compactAlienMenu") {
          params.compactAlienMenu = Boolean(value);
          syncAlienCamUi();
        } else if (key === "droneCreaStyle") {
          setDroneCreaStyleInternal(String(value || "mix"), false);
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
        } else if (key === "hybridPtero") {
          const prevHybrid = Boolean(params.hybridPtero);
          params.hybridPtero = Boolean(value);
          if (!params.hybridPtero && localPlayer.form === "ptero") {
            localPlayer.form = "lizard";
            localPlayer.morph = null;
          }
          if (!params.hybridPtero && !params.hybridTache && !params.hybridOctopus && !params.hybridPaper && !params.hybridTadpole) {
            hybridInitialSpawnDone = false;
          } else if (params.hybridPtero && (!prevHybrid || !hybridInitialSpawnDone)) {
            applyRandomHybridInitialSpawn();
          }
          rebuildBots();
          syncAlienCamUi();
        } else if (key === "hybridTache") {
          const prevTache = Boolean(params.hybridTache);
          params.hybridTache = Boolean(value);
          if (!params.hybridTache && localPlayer.form === "tache") {
            localPlayer.form = "lizard";
            localPlayer.morph = null;
          }
          if (!params.hybridPtero && !params.hybridTache && !params.hybridOctopus && !params.hybridPaper && !params.hybridTadpole) {
            hybridInitialSpawnDone = false;
          } else if (params.hybridTache && (!prevTache || !hybridInitialSpawnDone)) {
            applyRandomHybridInitialSpawn();
          }
          rebuildBots();
          syncAlienCamUi();
        } else if (key === "hybridOctopus") {
          const prevOc = Boolean(params.hybridOctopus);
          params.hybridOctopus = Boolean(value);
          if (!params.hybridOctopus && localPlayer.form === "octopus") {
            localPlayer.form = "lizard";
            localPlayer.morph = null;
          }
          if (!params.hybridPtero && !params.hybridTache && !params.hybridOctopus && !params.hybridPaper && !params.hybridTadpole) {
            hybridInitialSpawnDone = false;
          } else if (params.hybridOctopus && (!prevOc || !hybridInitialSpawnDone)) {
            applyRandomHybridInitialSpawn();
          }
          rebuildBots();
          syncAlienCamUi();
        } else if (key === "hybridPaper") {
          const prevPp = Boolean(params.hybridPaper);
          params.hybridPaper = Boolean(value);
          mpSpritesSyncDirty = true;
          if (!params.hybridPaper && localPlayer.form === "paper") {
            localPlayer.form = "lizard";
            localPlayer.morph = null;
          }
          if (!params.hybridPtero && !params.hybridTache && !params.hybridOctopus && !params.hybridPaper && !params.hybridTadpole) {
            hybridInitialSpawnDone = false;
          } else if (params.hybridPaper && (!prevPp || !hybridInitialSpawnDone)) {
            applyRandomHybridInitialSpawn();
          }
          rebuildBots();
          syncAlienCamUi();
        } else if (key === "hybridTadpole") {
          const prevTp = Boolean(params.hybridTadpole);
          params.hybridTadpole = Boolean(value);
          if (!params.hybridTadpole && localPlayer.form === "tadpole") {
            localPlayer.form = "lizard";
            localPlayer.morph = null;
          }
          if (!params.hybridPtero && !params.hybridTache && !params.hybridOctopus && !params.hybridPaper && !params.hybridTadpole) {
            hybridInitialSpawnDone = false;
          } else if (params.hybridTadpole && (!prevTp || !hybridInitialSpawnDone)) {
            applyRandomHybridInitialSpawn();
          }
          rebuildBots();
          syncAlienCamUi();
        } else if (key === "paperDiceRequiresUnlock") {
          params.paperDiceRequiresUnlock = Boolean(value);
          if (!params.paperDiceRequiresUnlock) {
            paperDiceUnlocked = true;
          } else {
            paperDiceUnlocked = false;
            if (localPlayer.form === "paper") {
              const avail = getActiveHybridForms();
              const fallback = avail[0] || "lizard";
              localPlayer.form = fallback;
              localPlayer.morph = null;
              ensureLizardState(localPlayer, true);
              if (fallback === "tache") ensureTacheState(localPlayer, true);
              else if (fallback === "octopus") ensureOctopusState(localPlayer, true);
              else if (fallback === "tadpole") ensureTadpoleState(localPlayer, true);
              else if (fallback === "ptero") ensurePteroState(localPlayer, true);
              syncAlienCamUi();
            }
            resetHybridDiceUrn();
          }
        } else if (key === "tacheHideDragArchi") {
          params.tacheHideDragArchi = Boolean(value);
          if (params.tacheHideDragArchi && isTacheForm(localPlayer) && !params.dragSteer) {
            params.dragSteer = true;
          }
          syncAlienCamUi();
        } else if (key === "tacheTopdownStick") {
          params.tacheTopdownStick = Boolean(value);
          if (!params.tacheTopdownStick) resetLizardStick();
          syncAlienCamUi();
        } else if (key === "walkOnRelief") {
          const on = Boolean(value);
          params.walkOnRelief = on;
          params.walkOnArchi = on;
          params.walkOnMeshes = on;
          api.notifyReliefChanged();
        } else if (key === "walkOnArchi") {
          params.walkOnArchi = Boolean(value);
          params.walkOnRelief = Boolean(params.walkOnArchi || params.walkOnMeshes);
          api.notifyReliefChanged();
        } else if (key === "walkOnMeshes") {
          params.walkOnMeshes = Boolean(value);
          params.walkOnRelief = Boolean(params.walkOnArchi || params.walkOnMeshes);
          api.notifyReliefChanged();
        } else if (key === "randomDiceForm") {
          params.randomDiceForm = Boolean(value);
        } else if (key === "tacheCamMode") {
          setTacheCamModeInternal(String(value || "topdown"));
        } else if (key === "tacheScale") {
          params.tacheScale = clamp(Number(value) || 1.0, 0.35, 2.5);
          syncAlienCamUi();
        } else if (key === "tacheShapeMode") {
          const tsm = String(value || "amibe");
          params.tacheShapeMode = (tsm === "rng" || tsm === "cutout" || tsm === "worm") ? tsm : "amibe";
          if (localPlayer.paper) localPlayer.paper.meshCache = null;
          syncAlienCamUi();
        } else if (key === "octopusScale") {
          params.octopusScale = clamp(Number(value) || 1.0, 0.35, 2.5);
          syncAlienCamUi();
        } else if (key === "tadpoleCamMode") {
          setTadpoleCamModeInternal(String(value || "center"));
        } else if (key === "tadpoleScale") {
          params.tadpoleScale = clamp(Number(value) || 1.0, 0.35, 2.5);
          syncAlienCamUi();
        } else if (key === "paperCamMode") {
          setPaperCamModeInternal(String(value || "topdown"));
        } else if (key === "paperScale") {
          params.paperScale = clamp(Number(value) || 1.0, 0.35, 2.5);
          syncAlienCamUi();
        } else if (key === "paperMotionMode") {
          params.paperMotionMode = String(value || "paper") === "worm" ? "worm" : "paper";
          syncAlienCamUi();
        } else if (key === "paperShapeSource") {
          params.paperShapeSource = String(value || "rng") === "custom" ? "custom" : "rng";
          if (localPlayer.paper) localPlayer.paper.meshCache = null;
          syncAlienCamUi();
        } else if (key === "paperCustomPoly") {
          const normP = normalizeCustomPaperPolygon(value);
          params.paperCustomPoly = normP;
          if (normP) params.paperShapeSource = "custom";
          if (localPlayer.paper) localPlayer.paper.meshCache = null;
          syncAlienCamUi();
        } else if (key === "showSprites") {
          params.showSprites = Boolean(value);
          mpSpritesSyncDirty = true;
          if (!params.showSprites && fmSpritesRenderedOnSelf) clearFmSpritesFromRenderer();
        } else if (key === "hiddenSpriteIds") {
          params.hiddenSpriteIds = Array.isArray(value)
            ? value.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim())
            : null;
          mpSpritesSyncDirty = true;
        } else if (key === "miniGameId") {
          params.miniGameId = typeof value === "string" && value ? value : "accordCarillon";
        } else if (key === "spriteMiniGames") {
          params.spriteMiniGames = normalizeSpriteMiniGames(value);
          applySpriteMiniGamesToFmSprites();
          mpSpritesSyncDirty = true;
        } else if (key === "choirPortal") {
          params.choirPortal = (value && typeof value === "object") ? Object.assign({}, value) : null;
          ensureChoirPortalSprite();
          mpSpritesSyncDirty = true;
        } else if (key === "decorSwitch") {
          params.decorSwitch = (value && typeof value === "object") ? Object.assign({}, value) : null;
          ensureDecorSwitchSprite();
          mpSpritesSyncDirty = true;
        } else if (key === "traitBattle") {
          params.traitBattle = (value && typeof value === "object") ? Object.assign({}, value) : null;
        } else if (key === "morphDuration") {
          params.morphDuration = clamp(Number(value) || 3.0, 0.45, 6.0);
        } else if (key === "pteroFlightMode") {
          const pfm = String(value || "fps_stick_alt");
          params.pteroFlightMode = (pfm === "glide_steer" || pfm === "look_tap_fly" || pfm === "auto_roam" || pfm === "center") ? pfm : "fps_stick_alt";
          syncAlienCamUi();
        } else if (key === "pteroViewMode") {
          const pvm = String(value || "tps");
          params.pteroViewMode = (pvm === "tps_cine" || pvm === "fpv") ? pvm : "tps";
          syncAlienCamUi();
        } else if (key === "pteroSpeedTier") {
          const pst = String(value || "normal");
          params.pteroSpeedTier = (pst === "slow" || pst === "fast") ? pst : "normal";
          syncAlienCamUi();
        } else if (key === "pteroScale") {
          params.pteroScale = clamp(Number(value) || 0.72, 0.35, 2.5);
          syncAlienCamUi();
        } else if (key === "pteroInvertPitch") {
          params.pteroInvertPitch = Boolean(value);
          syncAlienCamUi();
        } else if (key === "pteroWallCushion") {
          params.pteroWallCushion = Boolean(value);
          syncAlienCamUi();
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
        } else if (key === "firebaseEnabled") {
          params.firebaseEnabled = Boolean(value);
          if (!params.firebaseEnabled) {
            disconnectFirebase();
          } else if (params.enabled && hasFirebaseConfig() && !fbConnected) {
            connectFirebase();
          }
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
        if (isPteroForm(localPlayer) && localPlayer.ptero) {
          return localPlayer.ptero.pos.slice();
        }
        if (isTacheForm(localPlayer) && localPlayer.tache && localPlayer.tache.smoothCenter) {
          return localPlayer.tache.smoothCenter.slice();
        }
        if (isPaperForm(localPlayer) && localPlayer.paper && localPlayer.paper.smoothCenter) {
          return localPlayer.paper.smoothCenter.slice();
        }
        if (isTadpoleForm(localPlayer) && localPlayer.tadpole && localPlayer.tadpole.smoothCenter) {
          return localPlayer.tadpole.smoothCenter.slice();
        }
        if (isOctopusForm(localPlayer) && localPlayer.octopus && localPlayer.octopus.headPos) {
          return localPlayer.octopus.headPos.slice();
        }
        if (params.skinMode === "lizard" && !isLizardSky()) {
          const lz = ensureLizardState(localPlayer, false);
          return (lz.spine && lz.spine[1]) ? lz.spine[1].pos : lz.pos;
        }
        const fr = xyToSphereFrame(localPlayer.x, localPlayer.y, scfg);
        return fr.worldPos || fr.pos;
      },
      getFocusTarget() {
        return { pos: api.getFocusPoint(), label: "FireMoji 360°" };
      },
      focusCamera: focusCameraOnLocal,
      reroll: (opts) => rollNewRandomCreature(false, null, opts),
      isDiceMorphLocked: () => isDiceMorphLocked(),
      morphToTache: () => rollNewRandomCreature(false, "tache"),
      morphToOctopus: () => rollNewRandomCreature(false, "octopus"),
      morphToPaper: () => rollNewRandomCreature(false, "paper"),
      morphToTadpole: () => rollNewRandomCreature(false, "tadpole"),
      openPaperCutoutPad: (opts) => openPaperCutoutModal(opts),
      isPaperDiceUnlocked: () => isPaperUnlockedForDice(),
      setPortalSuspended,
      isPortalSuspended: () => portalSuspended,
      setPortalChoirMode,
      isPortalChoirMode: () => portalChoirMode,
      getFirebaseDatabase: () => fbDb || null,
      getFirebaseUid: () => fbUid || "",
      isFirebaseHost: () => Boolean(params.hostMode && fbHostAuthenticated),
      getFirebaseHostUid: () => (params.firebase && params.firebase.hostUid) ? String(params.firebase.hostUid) : "",
      getLocalPlayerProfile: () => ({
        name: String((localPlayer && localPlayer.name) || "Joueur"),
        emoji: String((localPlayer && localPlayer.emoji) || "🦖"),
        uid: fbUid || ""
      }),
      ensureFirebaseConnected: () => {
        if (!fbConnected && !fbConnecting && hasFirebaseConfig()) connectFirebase();
      },
      notifyActivity: (fromMiniGame) => notifyExternalActivity(Boolean(fromMiniGame)),
      setPortalTransitionLock,
      computePortalTargetCamPose,
      triggerFmSpriteById(id) {
        if (portalChoirMode) return false;
        const sp = fmSprites.find((item) => item && item.id === id);
        if (!sp || !isFmSpriteVisible(sp)) return false;
        triggerFmSprite(sp);
        return true;
      },
      setPaperCustomPolygon(pts) {
        const normP = normalizeCustomPaperPolygon(pts);
        if (!normP) return false;
        params.paperCustomPoly = normP;
        params.paperShapeSource = "custom";
        if (localPlayer.paper) localPlayer.paper.meshCache = null;
        syncAlienCamUi();
        persistStudioParams();
        return true;
      },
      morphToForm: (f) => rollNewRandomCreature(false, f),
      triggerSwing: triggerOwnSwing,
      getLocalPlayer() { return localPlayer; },
      getStateSnapshot() {
        return {
          skinMode: params.skinMode,
          localPlayer,
          demoBots,
          euBot,
          remoteCount: remotePlayers.size,
          slotId: fbSlotId,
          maxPublicSlots: FIREMOJI_MAX_PUBLIC_SLOTS,
          crowdScale: crowdScaleMult,
          isSleeping,
          evicted: fbEvicted,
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
        const mpDest = getMouchePteroApi();
        if (mpDest && typeof mpDest.setPersistentSprites === "function") mpDest.setPersistentSprites(false);
        deactivateMouchePteroForLocal(false);
        if (activeCamera) {
          activeCamera._firemojiCenterLock = false;
          activeCamera._externalTwoFingerMove = false;
        }
        clearFmSpritesFromRenderer();
        applyBakedWallsState(false);
        unbindLifecycleListeners();
        unbindCanvasListeners();
        disconnectFirebase();
        if (domOverlay) { domOverlay.remove(); domOverlay = null; }
        if (domActionBar) { domActionBar.remove(); domActionBar = null; }
        if (domAlienBtn) { domAlienBtn.remove(); domAlienBtn = null; }
        if (domAlienCam) { domAlienCam.remove(); domAlienCam = null; }
        domEnergyBar = null;
        domEnergyNum = null;
        domDiceBtn = null;
        lastDiceLocked = null;
        if (domExpr) { domExpr.remove(); domExpr = null; }
        if (domModal) { domModal.remove(); domModal = null; }
        if (domPaperModal) { domPaperModal.remove(); domPaperModal = null; }
        paperModalOpen = false;
        closeCampfireOptionsModal();
        if (domCampfireModal) { domCampfireModal.remove(); domCampfireModal = null; }
        if (domSleep) { domSleep.remove(); domSleep = null; }
        if (domToast) { domToast.remove(); domToast = null; }
      }
    };

    if (isAnyHybridActive()) {
      applyRandomHybridInitialSpawn();
    }
    return api;
  };
})();
