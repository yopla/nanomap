// Module Chorale Papier Découpé (6 Dinosaures + Alien Soliste)
// Direction artistique inspirée des références « papier découpé mat aux ciseaux » (zéro contour d'encrage) :
// silhouettes organiques 3/4 profil convergentes vers l'Alien bleu glacé central à 3 antennes,
// mâchoires articulées synchronisées à la partition, grain papier mat, et immobilité stricte hors chant en Play.
(function () {
  const DEFAULTS = {
    enabled: false,
    count: 7,
    followMesh3d: true,
    dinoScale: 1.0,
    seatOffsetY: 0.0,
    planeForwardOffset: 0.045,
    billboardPitchTilt: 0.25,
    opacity: 1.0,
    vectorDrawings: true,
    doodleBoil: true,
    idleSway: 1.0,
    cameraSway: 0.42,
    audioEnabled: true,
    volume: 0.78,
    reverbMix: 0.34,
    georgianIntonation: true,
    autoPlayScoreInUserMode: false,
    puppetWarp: true,
    puppetMode: "rigid",
    puppetUseInternalMesh: true,
    puppetStrength: 1.0,
    showPuppetMesh: false,
    sizeVariety: 1.0,
    positionVariety: 1.0,
    seatProfiles: null,
    shadowEnabled: true,
    shadowOpacity: 0.68,
    teaTableEnabled: true,
    teaTableScale: 1.0,
    teaTableX: 0.0,
    teaTableZ: -0.44,
    teaSteamEnabled: true,
    carillonEnabled: false,
    carillonScale: 1.0,
    carillonX: 0.44,
    carillonZ: -0.54,
    carillonSpecies: "velociraptor",
    carillonVolume: 0.85
  };

  // Profils par chaise : variété marquée de taille (très grand/gros jusqu'à tout petit), bases ancrées sur l'assise (offsetY <= 0)
  const DEFAULT_SEAT_PROFILES = [
    { scaleMult: 1.60, scaleX: 1.04, scaleY: 1.18, offsetX: -0.028, offsetY: -0.015, offsetFwd: 0.025, tiltDeg: 2 },
    { scaleMult: 1.40, scaleX: 1.16, scaleY: 1.00, offsetX: 0.022, offsetY: -0.018, offsetFwd: 0.068, tiltDeg: -3 },
    { scaleMult: 1.16, scaleX: 1.02, scaleY: 1.04, offsetX: -0.024, offsetY: -0.008, offsetFwd: 0.075, tiltDeg: 4 },
    { scaleMult: 0.72, scaleX: 1.08, scaleY: 0.88, offsetX: 0.028, offsetY: -0.006, offsetFwd: 0.072, tiltDeg: -4 },
    { scaleMult: 1.28, scaleX: 0.96, scaleY: 1.10, offsetX: 0.026, offsetY: -0.010, offsetFwd: 0.032, tiltDeg: -3 },
    { scaleMult: 0.80, scaleX: 0.96, scaleY: 1.04, offsetX: -0.018, offsetY: -0.004, offsetFwd: 0.055, tiltDeg: 2 },
    { scaleMult: 0.58, scaleX: 1.14, scaleY: 0.86, offsetX: -0.036, offsetY: -0.008, offsetFwd: 0.064, tiltDeg: 5 },
    { scaleMult: 0.88, scaleX: 1.02, scaleY: 0.98, offsetX: 0.018, offsetY: -0.004, offsetFwd: 0.040, tiltDeg: -4 }
  ];

  // Palettes inspirées des frames PNG de référence (papier Canson mat doux et lumineux)
  // Gauche (0,1,2) : profil 3/4 droite | Centre (3) : Stégosaure | Droite (4,5,6) : Alien décentré à l'index 5
  const DINO_SPECIES = [
    {
      id: "diplodocus",
      name: "Diplodocus",
      roleLabel: "Bani · Bourdon",
      role: "bani",
      isAlien: false,
      facing: 1,
      body: "#98c94b",
      shade: "#76a636",
      highlight: "#b2dc68",
      belly: "#e5f09e",
      bellyShade: "#d0de7e",
      accent: "#6fb83c",
      accentAlt: "#e5f09e",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#b8e986",
      defaultStyle: "drone"
    },
    {
      id: "triceratops",
      name: "Tricératops",
      roleLabel: "Shua Khma I",
      role: "shua_khma",
      isAlien: false,
      facing: 1,
      body: "#4a8ec2",
      shade: "#3b77a8",
      highlight: "#69abd9",
      belly: "#b8dff5",
      bellyShade: "#98c9e8",
      accent: "#f6f3e4",
      accentAlt: "#79b8e6",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#7dd3fc",
      defaultStyle: "crescendo"
    },
    {
      id: "trex",
      name: "T-Rex",
      roleLabel: "Mtkmeli · Carillon",
      role: "mtkmeli",
      isAlien: false,
      facing: 1,
      body: "#e05b47",
      shade: "#bd4232",
      highlight: "#ee7b69",
      belly: "#f4d678",
      bellyShade: "#e3bc58",
      accent: "#3d8db8",
      accentAlt: "#2b6f96",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#fda4af",
      defaultStyle: "ostinato"
    },
    {
      id: "stegosaure",
      name: "Stégosaure",
      roleLabel: "Shua Khma II",
      role: "shua_khma",
      isAlien: false,
      facing: -1,
      body: "#3ea86b",
      shade: "#2c8652",
      highlight: "#5cc287",
      belly: "#9fe0b0",
      bellyShade: "#80c994",
      accent: "#eba038",
      accentAlt: "#e3694b",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#6ee7b7",
      defaultStyle: "chime"
    },
    {
      id: "parasaurolophus",
      name: "Parasaurolophus",
      roleLabel: "Mtkmeli II · Cloche",
      role: "mtkmeli",
      isAlien: false,
      facing: -1,
      body: "#eb9c38",
      shade: "#ca7d24",
      highlight: "#f4b661",
      belly: "#fae094",
      bellyShade: "#edd077",
      accent: "#8763ab",
      accentAlt: "#a47ec9",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#fde047",
      defaultStyle: "bell"
    },
    {
      id: "alien",
      name: "Alien Cosmique",
      roleLabel: "Krimanchuli · Soliste",
      role: "krimanchuli",
      isAlien: true,
      facing: 0,
      body: "#a8d5ea",
      shade: "#82b5d1",
      highlight: "#cae8f7",
      belly: "#d8effa",
      bellyShade: "#9acae2",
      accent: "#f5fbff",
      accentAlt: "#fde047",
      eye: "#151c2e",
      mouthIn: "#4a1632",
      tongue: "#f48fb1",
      glow: "#bae6fd",
      defaultStyle: "krimanchuli"
    },
    {
      id: "ankylosaure",
      name: "Ankylosaure",
      roleLabel: "Bani · Rythme",
      role: "bani",
      isAlien: false,
      facing: -1,
      body: "#d972a6",
      shade: "#b55284",
      highlight: "#e894be",
      belly: "#f7e29c",
      bellyShade: "#e7c979",
      accent: "#8fd1e8",
      accentAlt: "#fae6a0",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f48fb1",
      glow: "#f9a8d4",
      defaultStyle: "ostinato"
    },
    {
      id: "pterodactyle",
      name: "Ptérodactyle",
      roleLabel: "Soprano Ailée",
      role: "krimanchuli",
      isAlien: false,
      facing: -1,
      body: "#a46cc9",
      shade: "#814ba6",
      highlight: "#bf91de",
      belly: "#f4e8b8",
      bellyShade: "#e3d196",
      accent: "#4aa668",
      accentAlt: "#82d49a",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f48fb1",
      glow: "#d8b4fe",
      defaultStyle: "tremolo"
    },
    {
      id: "velociraptor",
      name: "Vélociraptor",
      roleLabel: "Carillon · Véloce",
      role: "mtkmeli",
      isAlien: false,
      facing: -1,
      body: "#42b89a",
      shade: "#2d8e74",
      highlight: "#66d4b7",
      belly: "#e8f5a8",
      bellyShade: "#d0e088",
      accent: "#f6c945",
      accentAlt: "#f0804b",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#86efac",
      defaultStyle: "ostinato"
    },
    {
      id: "spinosaurus",
      name: "Spinosaure",
      roleLabel: "Carillon · Voile",
      role: "mtkmeli",
      isAlien: false,
      facing: -1,
      body: "#e89f48",
      shade: "#c27b29",
      highlight: "#f5bc71",
      belly: "#fae3a2",
      bellyShade: "#ebd080",
      accent: "#e05b47",
      accentAlt: "#fae094",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#fdba74",
      defaultStyle: "bell"
    },
    {
      id: "pachycephalosaure",
      name: "Pachycéphalosaure",
      roleLabel: "Carillon · Dôme",
      role: "shua_khma",
      isAlien: false,
      facing: -1,
      body: "#9b72c4",
      shade: "#7a53a3",
      highlight: "#ba96de",
      belly: "#f2dc9b",
      bellyShade: "#e0c67c",
      accent: "#f7d86a",
      accentAlt: "#e879a0",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#d8b4fe",
      defaultStyle: "chime"
    },
    {
      id: "brachiosaure",
      name: "Brachiosaure",
      roleLabel: "Carillon · Céleste",
      role: "shua_khma",
      isAlien: false,
      facing: -1,
      body: "#ef946c",
      shade: "#cf724b",
      highlight: "#f7b292",
      belly: "#fcedc0",
      bellyShade: "#ebd69b",
      accent: "#7bc4e8",
      accentAlt: "#f7d86a",
      eye: "#161c2e",
      mouthIn: "#5a1828",
      tongue: "#f2849e",
      glow: "#fbcfe8",
      defaultStyle: "crescendo"
    }
  ];

  const CARILLON_ROSTER = ["velociraptor", "spinosaurus", "ankylosaure", "pachycephalosaure", "brachiosaure"];

  function findSpeciesById(id) {
    const clean = String(id || "");
    for (let i = 0; i < DINO_SPECIES.length; i++) {
      if (DINO_SPECIES[i].id === clean) return DINO_SPECIES[i];
    }
    return DINO_SPECIES[8] || DINO_SPECIES[0];
  }

  const CANVAS_W = 512;
  const CANVAS_H = 600;
  function getSpeciesHeadroomPadY(sp) {
    if (!sp || !sp.id) return 0;
    return (sp.id === "diplodocus" || sp.id === "brachiosaure") ? 120 : 0;
  }
  const SHADOW_W = 256;
  const SHADOW_H = 300;
  const REDRAW_INTERVAL = 1.0 / 32.0;
  const QUAD_UVS = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1
  ]);
  QUAD_UVS._h2Version = 1;
  const PAPER_CONTACT_SHADOW = "rgba(14, 10, 30, 0.16)";
  const SHADOW_SEGS = 20;
  const SHADOW_RING_COS = new Float64Array(SHADOW_SEGS + 1);
  const SHADOW_RING_SIN = new Float64Array(SHADOW_SEGS + 1);
  for (let s = 0; s <= SHADOW_SEGS; s++) {
    const th = (s * Math.PI * 2) / SHADOW_SEGS;
    SHADOW_RING_COS[s] = Math.cos(th);
    SHADOW_RING_SIN[s] = Math.sin(th);
  }
  const SHADOW_RINGS = [
    [0.0, 0.36, 1.0, 0.72],
    [0.36, 0.72, 0.72, 0.28],
    [0.72, 1.0, 0.28, 0.0]
  ];
  const VERTS_PER_ELLIPSE = SHADOW_SEGS * SHADOW_RINGS.length * 6;
  const SHADOW_CAST_X = 0.34;
  const SHADOW_CAST_Z = -0.38;
  const SNOW_FLAKE_COUNT = 240;
  const FX_MAX_COUNT = 240;

  function detectLowPowerDevice() {
    try {
      const nav = typeof navigator !== "undefined" ? navigator : null;
      const ua = (nav && nav.userAgent) ? nav.userAgent : "";
      const platform = (nav && nav.platform) ? nav.platform : "";
      const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
      const isMobileUa = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isIPadDesktopUa = platform === "MacIntel" && touchPoints > 1;
      if (isMobileUa || isIPadDesktopUa) return true;

      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
        const minScreen = (typeof screen !== "undefined" && screen)
          ? Math.min(screen.width || 9999, screen.height || 9999)
          : 9999;
        if (coarsePointer && minScreen <= 900) return true;
      }

      if (nav && typeof nav.deviceMemory === "number" && nav.deviceMemory > 0 && nav.deviceMemory <= 3) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function hexToRgb01(hex) {
    const clean = String(hex || "#ffffff").replace("#", "");
    if (clean.length !== 6) return [1, 1, 1];
    const r = parseInt(clean.slice(0, 2), 16) / 255.0;
    const g = parseInt(clean.slice(2, 4), 16) / 255.0;
    const b = parseInt(clean.slice(4, 6), 16) / 255.0;
    return [Number.isFinite(r) ? r : 1, Number.isFinite(g) ? g : 1, Number.isFinite(b) ? b : 1];
  }

  function buildSnowFlakeTable() {
    let seed = 133791;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296.0;
    };
    const palette = ["#fffdf8", "#eff6ff", "#dbeafe", "#e0f2fe"];
    const flakes = [];
    for (let i = 0; i < SNOW_FLAKE_COUNT; i++) {
      const rgb = hexToRgb01(palette[i % palette.length]);
      flakes.push({
        x0: (rand() - 0.5) * 2.28,
        y0: rand() * 1.48,
        z0: (rand() - 0.5) * 2.36,
        size: 0.011 + rand() * 0.014,
        speed: 0.25 + rand() * 0.28,
        swayAmpX: 0.03 + rand() * 0.06,
        swayAmpZ: 0.02 + rand() * 0.05,
        swayFreq: 0.9 + rand() * 1.4,
        phase: rand() * Math.PI * 2.0,
        spinSpeed: (rand() - 0.5) * 2.2,
        r: rgb[0],
        g: rgb[1],
        b: rgb[2],
        alpha: 0.68 + rand() * 0.26
      });
    }
    return flakes;
  }
  const SNOW_FLAKES = buildSnowFlakeTable();
  const BRETON_GUST_PALETTE = [
    "#f6c945",
    "#fffaf0",
    "#e8a825",
    "#1e293b",
    "#fde68a",
    "#f8fafc"
  ].map(hexToRgb01);
  const SPINDLE_VORTEX_PALETTE = [
    "#fbbf24",
    "#fef3c7",
    "#2dd4bf",
    "#4338ca",
    "#f59e0b",
    "#fffdf7"
  ].map(hexToRgb01);

  function buildFxSeedTable() {
    let seed = 884217;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296.0;
    };
    const seeds = [];
    for (let i = 0; i < FX_MAX_COUNT; i++) {
      seeds.push({
        x0: (rand() - 0.5) * 2.16,
        y0: 0.08 + rand() * 1.28,
        z0: (rand() - 0.5) * 2.24,
        angle0: rand() * Math.PI * 2.0,
        radius: 0.34 + rand() * 0.78,
        size: 0.008 + rand() * 0.014,
        speed: 0.35 + rand() * 0.65,
        freq: 0.8 + rand() * 2.2,
        phase: rand() * Math.PI * 2.0,
        spinSpeed: (rand() - 0.5) * 3.8,
        alpha: 0.58 + rand() * 0.36
      });
    }
    return seeds;
  }
  const FX_SEEDS = buildFxSeedTable();

  // ==================== TABLE BASSE 3D & SERVICE À THÉ PAPIER/CÉRAMIQUE MAT ====================

  let cachedTeaAtlasCanvas = null;

  function createTeaAtlasCanvas() {
    if (cachedTeaAtlasCanvas) return cachedTeaAtlasCanvas;
    const cols = [
      ["#dfaa76", "#b87a48", "#8b542b", "#f0c796"], // 0: Chêne miel plateau
      ["#9d6539", "#744422", "#4e2b12", "#b37c4e"], // 1: Noyer pieds & dessous-de-plat
      ["#fffaf0", "#efe5d5", "#d9cbb7", "#ffffff"], // 2: Napperon crème festonné
      ["#6ec4b4", "#459688", "#2d6d62", "#f6e7c8"], // 3: Théière sauge-turquoise
      ["#fffdf7", "#efe7d8", "#d7ccb8", "#ffffff"], // 4: Porcelaine ivoire
      ["#d47632", "#a54d1b", "#752e0c", "#ef9b56"], // 5: Thé ambré chaud
      ["#fce27c", "#dbb43f", "#ab851e", "#fff1b8"], // 6: Tasse jaune bouton-d'or
      ["#f5a08e", "#da7360", "#ad4d3e", "#ffd0c4"], // 7: Tasse corail doux
      ["#a4dbf4", "#70b2d4", "#4683a6", "#d8f1fc"], // 8: Tasse bleu glacier
      ["#d8bff2", "#ab89ce", "#7e5ca3", "#efe2fc"], // 9: Tasse lavande pastel
      ["#e25252", "#b52d2d", "#821818", "#f4cd68"], // 10: Boîte à thé rouge festif & or
      ["#f3ca70", "#cb993e", "#986a1f", "#fae1a2"]  // 11: Or / biscuits sablés
    ];
    let c;
    if (typeof document !== "undefined" && document.createElement) {
      c = document.createElement("canvas");
    } else {
      c = { width: 512, height: 512, getContext: () => null };
    }
    c.width = 512;
    c.height = 512;
    c._h2Version = 1;
    const ctx = c.getContext ? c.getContext("2d") : null;
    if (ctx) {
      const colW = 512 / cols.length;
      for (let i = 0; i < cols.length; i++) {
        const pal = cols[i];
        const x0 = Math.floor(i * colW);
        const w = Math.ceil(colW) + 1;
        if (typeof ctx.createLinearGradient === "function") {
          const g = ctx.createLinearGradient(0, 0, 0, 512);
          g.addColorStop(0.0, pal[0]);
          g.addColorStop(0.55, pal[1]);
          g.addColorStop(1.0, pal[2]);
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = pal[1];
        }
        ctx.fillRect(x0, 0, w, 512);

        // Motifs mats discrets (veinures bois, ruban or, dentelle) sans aucun ctx.stroke()
        if (i === 0 || i === 1) {
          ctx.fillStyle = i === 0 ? "rgba(110, 62, 26, 0.16)" : "rgba(48, 24, 10, 0.18)";
          for (let gIdx = 0; gIdx < 5; gIdx++) {
            const gx = x0 + ((gIdx * 9 + 4) % Math.max(8, w - 4));
            ctx.fillRect(gx, 0, 2, 512);
          }
        } else if (i === 2) {
          ctx.fillStyle = "rgba(210, 192, 168, 0.28)";
          for (let y = 16; y < 512; y += 28) {
            ctx.fillRect(x0 + 4, y, Math.max(4, w - 8), 3);
          }
        } else if (i === 3 || i === 10) {
          ctx.fillStyle = pal[3];
          ctx.fillRect(x0, 196, w, 34);
        }
      }
    }
    cachedTeaAtlasCanvas = c;
    return c;
  }

  function buildTeaTableGeometry(cx, floorY, cz, scaleVal) {
    const s = clamp(Number(scaleVal) || 1.0, 0.4, 2.0);
    const pos = [];
    const uv = [];
    const steamSources = [];
    const matCount = 12;
    const lx = 0.38, ly = 0.84, lz = 0.38;
    const lLen = Math.hypot(lx, ly, lz);
    const Lx = lx / lLen, Ly = ly / lLen, Lz = lz / lLen;

    function pushTri(ax, ay, az, bx, by, bz, dx, dy, dz, matCol, vBias) {
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = dx - ax, vy = dy - ay, vz = dz - az;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz);
      if (nLen < 1e-8) return;
      nx /= nLen; ny /= nLen; nz /= nLen;
      const ndotl = nx * Lx + ny * Ly + nz * Lz;
      const lit = clamp(0.56 + 0.44 * ndotl + (vBias || 0.0), 0.14, 0.94);
      const vCoord = 1.0 - lit;
      const uMin = (matCol + 0.14) / matCount;
      const uMax = (matCol + 0.86) / matCount;
      const uMid = (uMin + uMax) * 0.5;
      pos.push(ax, ay, az, bx, by, bz, dx, dy, dz);
      uv.push(uMin, vCoord, uMax, vCoord, uMid, clamp(vCoord + 0.02, 0.04, 0.96));
    }

    function pushQuad(a, b, c, d, matCol) {
      pushTri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], matCol);
      pushTri(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], matCol);
    }

    function pushDisc(ox, oy, oz, rx, rz, segs, matCol, topFace) {
      const n = segs || 16;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const x0 = ox + Math.cos(a0) * rx;
        const z0 = oz + Math.sin(a0) * rz;
        const x1 = ox + Math.cos(a1) * rx;
        const z1 = oz + Math.sin(a1) * rz;
        if (topFace !== false) {
          pushTri(ox, oy, oz, x1, oy, z1, x0, oy, z0, matCol);
        } else {
          pushTri(ox, oy, oz, x0, oy, z0, x1, oy, z1, matCol);
        }
      }
    }

    function pushLathe(ox, oy, oz, profile, segs, matCol, rxMult, rzMult) {
      const n = segs || 16;
      const rxM = rxMult !== undefined ? rxMult : 1.0;
      const rzM = rzMult !== undefined ? rzMult : 1.0;
      for (let p = 0; p < profile.length - 1; p++) {
        const r0 = profile[p][0], y0 = oy + profile[p][1];
        const r1 = profile[p + 1][0], y1 = oy + profile[p + 1][1];
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2;
          const a1 = ((i + 1) / n) * Math.PI * 2;
          const c0 = Math.cos(a0), s0 = Math.sin(a0);
          const c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p00 = [ox + c0 * r0 * rxM, y0, oz + s0 * r0 * rzM];
          const p10 = [ox + c1 * r0 * rxM, y0, oz + s1 * r0 * rzM];
          const p11 = [ox + c1 * r1 * rxM, y1, oz + s1 * r1 * rzM];
          const p01 = [ox + c0 * r1 * rxM, y1, oz + s0 * r1 * rzM];
          if (r0 > 1e-5 || r1 > 1e-5) {
            pushQuad(p00, p01, p11, p10, matCol);
          }
        }
      }
    }

    function pushTube(pts, radii, segs, matCol) {
      if (!pts || pts.length < 2) return;
      const n = segs || 8;
      const rings = [];
      for (let i = 0; i < pts.length; i++) {
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(pts.length - 1, i + 1)];
        const tang = vNorm([pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]]);
        const ref = Math.abs(tang[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const sideA = vNorm(vCross(tang, ref));
        const sideB = vNorm(vCross(tang, sideA));
        const rad = Array.isArray(radii) ? radii[Math.min(i, radii.length - 1)] : radii;
        const ring = [];
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2;
          const ca = Math.cos(a) * rad;
          const sa = Math.sin(a) * rad;
          ring.push([
            pts[i][0] + sideA[0] * ca + sideB[0] * sa,
            pts[i][1] + sideA[1] * ca + sideB[1] * sa,
            pts[i][2] + sideA[2] * ca + sideB[2] * sa
          ]);
        }
        rings.push(ring);
      }
      for (let i = 0; i < rings.length - 1; i++) {
        const rA = rings[i];
        const rB = rings[i + 1];
        for (let j = 0; j < n; j++) {
          const jNext = (j + 1) % n;
          pushQuad(rA[j], rA[jNext], rB[jNext], rB[j], matCol);
        }
      }
    }

    const topY = floorY + 0.198 * s;

    // 1. TABLE BASSE OVALE EN BOIS CHALEUREUX + NAPPERON CRÈME
    const rxTbl = 0.275 * s;
    const rzTbl = 0.168 * s;
    pushLathe(cx, floorY, cz, [
      [0.94, 0.175 * s],
      [1.00, 0.184 * s],
      [1.00, 0.196 * s],
      [0.97, 0.198 * s]
    ], 24, 1, rxTbl, rzTbl);
    pushDisc(cx, topY, cz, rxTbl * 0.97, rzTbl * 0.97, 24, 0, true);
    pushDisc(cx, floorY + 0.175 * s, cz, rxTbl * 0.94, rzTbl * 0.94, 24, 1, false);
    // Ceinture sous le plateau
    pushLathe(cx, floorY, cz, [
      [0.78, 0.156 * s],
      [0.80, 0.176 * s]
    ], 20, 1, rxTbl, rzTbl);

    // 4 pieds fuselés + traverses bois
    const legSpecs = [
      [-0.182 * s, -0.098 * s, -0.152 * s, -0.076 * s],
      [0.182 * s, -0.098 * s, 0.152 * s, -0.076 * s],
      [0.182 * s, 0.098 * s, 0.152 * s, 0.076 * s],
      [-0.182 * s, 0.098 * s, -0.152 * s, 0.076 * s]
    ];
    for (let i = 0; i < legSpecs.length; i++) {
      const l = legSpecs[i];
      pushTube([
        [cx + l[0], floorY + 0.002, cz + l[1]],
        [cx + (l[0] + l[2]) * 0.5, floorY + 0.09 * s, cz + (l[1] + l[3]) * 0.5],
        [cx + l[2], floorY + 0.176 * s, cz + l[3]]
      ], [0.009 * s, 0.012 * s, 0.015 * s], 8, 1);
    }
    pushTube([
      [cx - 0.165 * s, floorY + 0.056 * s, cz],
      [cx + 0.165 * s, floorY + 0.056 * s, cz]
    ], [0.006 * s, 0.006 * s], 6, 1);

    // Napperon crème légèrement surélevé au centre
    const clothY = topY + 0.002 * s;
    pushLathe(cx, clothY, cz, [
      [0.215 * s, 0.0],
      [0.212 * s, 0.002 * s]
    ], 22, 2, 1.0, 0.60);
    pushDisc(cx, clothY + 0.002 * s, cz, 0.212 * s, 0.212 * s * 0.60, 22, 2, true);

    const surfY = clothY + 0.002 * s;
    const wareParts = [];

    // 2. THÉIÈRE SAUGE-TURQUOISE AVEC BEC, ANSE & DESSOUS-DE-PLAT
    const tpStart = pos.length;
    const tpX = cx - 0.058 * s;
    const tpZ = cz - 0.018 * s;
    // Dessous-de-plat en noyer
    pushLathe(tpX, surfY, tpZ, [[0.058 * s, 0], [0.058 * s, 0.005 * s]], 16, 1, 1, 1);
    pushDisc(tpX, surfY + 0.005 * s, tpZ, 0.058 * s, 0.058 * s, 16, 1, true);
    const potBaseY = surfY + 0.005 * s;
    // Corps galbé de la théière
    pushLathe(tpX, potBaseY, tpZ, [
      [0.036 * s, 0.0],
      [0.054 * s, 0.024 * s],
      [0.058 * s, 0.048 * s],
      [0.046 * s, 0.074 * s],
      [0.031 * s, 0.090 * s],
      [0.035 * s, 0.094 * s]
    ], 16, 3, 1, 1);
    // Couvercle porcelaine + bouton doré
    pushLathe(tpX, potBaseY, tpZ, [
      [0.033 * s, 0.094 * s],
      [0.022 * s, 0.105 * s],
      [0.009 * s, 0.110 * s]
    ], 14, 4, 1, 1);
    pushLathe(tpX, potBaseY, tpZ, [
      [0.009 * s, 0.110 * s],
      [0.011 * s, 0.118 * s],
      [0.002 * s, 0.123 * s]
    ], 10, 11, 1, 1);
    // Bec verseur courbé vers +X
    pushTube([
      [tpX + 0.046 * s, potBaseY + 0.034 * s, tpZ],
      [tpX + 0.072 * s, potBaseY + 0.052 * s, tpZ],
      [tpX + 0.086 * s, potBaseY + 0.078 * s, tpZ],
      [tpX + 0.095 * s, potBaseY + 0.090 * s, tpZ]
    ], [0.013 * s, 0.010 * s, 0.0075 * s, 0.0055 * s], 8, 3);
    steamSources.push([tpX + 0.095 * s, potBaseY + 0.094 * s, tpZ]);
    // Anse courbée côté -X
    pushTube([
      [tpX - 0.040 * s, potBaseY + 0.076 * s, tpZ],
      [tpX - 0.078 * s, potBaseY + 0.078 * s, tpZ],
      [tpX - 0.082 * s, potBaseY + 0.046 * s, tpZ],
      [tpX - 0.048 * s, potBaseY + 0.024 * s, tpZ]
    ], [0.007 * s, 0.0075 * s, 0.007 * s, 0.007 * s], 8, 3);
    wareParts.push({ kind: "teapot", startFloat: tpStart, endFloat: pos.length, x: tpX, y: surfY, z: tpZ, hop: 0.042, tilt: 0.22, phase: 0.0 });

    // 3. QUATRE TASSES PASTEL SUR SOUCOUPES AVEC THÉ AMBRÉ CHAUD
    const cups = [
      { ox: -0.155, oz: 0.056, mat: 6, rot: 0.5 },
      { ox: -0.042, oz: 0.088, mat: 7, rot: 1.9 },
      { ox: 0.082, oz: 0.080, mat: 8, rot: -1.6 },
      { ox: 0.180, oz: 0.022, mat: 9, rot: -0.6 }
    ];
    for (let i = 0; i < cups.length; i++) {
      const cupStart = pos.length;
      const cp = cups[i];
      const uX = cx + cp.ox * s;
      const uZ = cz + cp.oz * s;
      // Soucoupe porcelaine
      pushLathe(uX, surfY, uZ, [
        [0.022 * s, 0.0],
        [0.036 * s, 0.005 * s],
        [0.037 * s, 0.007 * s],
        [0.020 * s, 0.003 * s]
      ], 14, 4, 1, 1);
      // Tasse colorée
      const cY = surfY + 0.004 * s;
      pushLathe(uX, cY, uZ, [
        [0.014 * s, 0.0],
        [0.022 * s, 0.016 * s],
        [0.024 * s, 0.033 * s],
        [0.021 * s, 0.033 * s],
        [0.018 * s, 0.022 * s]
      ], 12, cp.mat, 1, 1);
      // Thé ambré fumant
      pushDisc(uX, cY + 0.029 * s, uZ, 0.020 * s, 0.020 * s, 12, 5, true);
      // Petite anse orientée
      const cosC = Math.cos(cp.rot), sinC = Math.sin(cp.rot);
      pushTube([
        [uX + cosC * 0.021 * s, cY + 0.026 * s, uZ + sinC * 0.021 * s],
        [uX + cosC * 0.033 * s, cY + 0.022 * s, uZ + sinC * 0.033 * s],
        [uX + cosC * 0.031 * s, cY + 0.010 * s, uZ + sinC * 0.031 * s],
        [uX + cosC * 0.017 * s, cY + 0.009 * s, uZ + sinC * 0.017 * s]
      ], [0.0035 * s, 0.0035 * s, 0.0035 * s, 0.0035 * s], 6, cp.mat);
      steamSources.push([uX, cY + 0.033 * s, uZ]);
      wareParts.push({ kind: "cup", startFloat: cupStart, endFloat: pos.length, x: uX, y: surfY, z: uZ, hop: 0.034, tilt: 0.19, phase: (i + 1) * 0.85 });
    }

    // 4. POT À LAIT PORCELAINE (GAUCHE)
    const mkStart = pos.length;
    const mkX = cx - 0.172 * s;
    const mkZ = cz - 0.034 * s;
    pushLathe(mkX, surfY, mkZ, [
      [0.016 * s, 0.0],
      [0.023 * s, 0.016 * s],
      [0.017 * s, 0.038 * s],
      [0.021 * s, 0.048 * s]
    ], 12, 4, 1, 1);
    pushDisc(mkX, surfY + 0.043 * s, mkZ, 0.016 * s, 0.016 * s, 10, 4, true);
    pushTube([
      [mkX - 0.016 * s, surfY + 0.038 * s, mkZ],
      [mkX - 0.030 * s, surfY + 0.032 * s, mkZ],
      [mkX - 0.026 * s, surfY + 0.014 * s, mkZ],
      [mkX - 0.018 * s, surfY + 0.012 * s, mkZ]
    ], [0.0035 * s, 0.0035 * s, 0.0035 * s, 0.0035 * s], 6, 4);
    wareParts.push({ kind: "milk_jug", startFloat: mkStart, endFloat: pos.length, x: mkX, y: surfY, z: mkZ, hop: 0.026, tilt: 0.15, phase: 2.1 });

    // 5. BOÎTE À THÉ FESTIVE ROUGE & OR (FOND GAUCHE)
    const tinStart = pos.length;
    const tinX = cx - 0.128 * s;
    const tinZ = cz - 0.088 * s;
    pushLathe(tinX, surfY, tinZ, [
      [0.026 * s, 0.0],
      [0.026 * s, 0.056 * s]
    ], 14, 10, 1, 1);
    pushLathe(tinX, surfY, tinZ, [
      [0.028 * s, 0.055 * s],
      [0.028 * s, 0.066 * s],
      [0.004 * s, 0.070 * s]
    ], 14, 11, 1, 1);
    wareParts.push({ kind: "tea_tin", startFloat: tinStart, endFloat: pos.length, x: tinX, y: surfY, z: tinZ, hop: 0.020, tilt: 0.10, phase: 3.0 });

    // 6. SUCRIER PORCELAINE & COUVERCLE CORAIL (FOND DROITE)
    const sugStart = pos.length;
    const sugX = cx + 0.045 * s;
    const sugZ = cz - 0.074 * s;
    pushLathe(sugX, surfY, sugZ, [
      [0.018 * s, 0.0],
      [0.028 * s, 0.016 * s],
      [0.024 * s, 0.030 * s]
    ], 12, 4, 1, 1);
    pushLathe(sugX, surfY, sugZ, [
      [0.025 * s, 0.030 * s],
      [0.015 * s, 0.040 * s],
      [0.006 * s, 0.044 * s]
    ], 12, 7, 1, 1);
    pushLathe(sugX, surfY, sugZ, [
      [0.006 * s, 0.044 * s],
      [0.008 * s, 0.049 * s],
      [0.001 * s, 0.052 * s]
    ], 8, 11, 1, 1);
    wareParts.push({ kind: "sugar_bowl", startFloat: sugStart, endFloat: pos.length, x: sugX, y: surfY, z: sugZ, hop: 0.024, tilt: 0.14, phase: 1.4 });

    // 7. ASSIETTE DE BISCUITS & MACARONS PASTEL (DROITE)
    const plStart = pos.length;
    const plX = cx + 0.126 * s;
    const plZ = cz - 0.018 * s;
    pushLathe(plX, surfY, plZ, [
      [0.036 * s, 0.0],
      [0.055 * s, 0.006 * s],
      [0.056 * s, 0.009 * s],
      [0.034 * s, 0.004 * s]
    ], 16, 4, 1, 1);
    pushDisc(plX, surfY + 0.004 * s, plZ, 0.036 * s, 0.036 * s, 14, 4, true);

    const treats = [
      { ox: -0.016, oz: -0.010, mat: 11, r: 0.013, h: 0.011 },
      { ox: 0.016, oz: -0.012, mat: 7, r: 0.013, h: 0.012 },
      { ox: 0.012, oz: 0.016, mat: 6, r: 0.012, h: 0.011 },
      { ox: -0.015, oz: 0.015, mat: 9, r: 0.012, h: 0.012 }
    ];
    for (let i = 0; i < treats.length; i++) {
      const tr = treats[i];
      const tx = plX + tr.ox * s;
      const tz = plZ + tr.oz * s;
      const ty = surfY + 0.005 * s;
      pushLathe(tx, ty, tz, [
        [tr.r * 0.85 * s, 0.0],
        [tr.r * s, tr.h * 0.5 * s],
        [tr.r * 0.78 * s, tr.h * s],
        [0.001 * s, tr.h * 1.05 * s]
      ], 10, tr.mat, 1, 1);
    }
    wareParts.push({ kind: "biscuit_plate", startFloat: plStart, endFloat: pos.length, x: plX, y: surfY, z: plZ, hop: 0.018, tilt: 0.09, phase: 2.5 });

    const posArr = new Float32Array(pos);
    const uvArr = new Float32Array(uv);
    posArr._h2Version = 1;
    uvArr._h2Version = 1;

    return {
      positions: posArr,
      uvs: uvArr,
      vertexCount: (posArr.length / 3) | 0,
      steamSources,
      wareParts,
      center: [cx, floorY + 0.12 * s, cz],
      scale: s,
      rxTbl,
      rzTbl
    };
  }

  // ==================== CARILLON 3D PROCÉDURAL (PORTIQUE BOIS + 8 TUBES LAITON) ====================

  let cachedCarillonAtlasCanvas = null;

  function createCarillonAtlasCanvas() {
    if (cachedCarillonAtlasCanvas) return cachedCarillonAtlasCanvas;
    const cols = [
      ["#845331", "#5f371c", "#3e220f", "#a36d46"], // 0: Noyer portique
      ["#dba164", "#b67a40", "#895626", "#f0be88"], // 1: Chêne miel traverses
      ["#fde68a", "#eab308", "#a16207", "#fef9c3"], // 2: Laiton doré tubes
      ["#fff7cc", "#facc15", "#ca8a04", "#ffffff"], // 3: Reflet laiton brillant
      ["#e11d48", "#be123c", "#881337", "#fda4af"], // 4: Feutre & cordons carmin
      ["#6ee7b7", "#10b981", "#047857", "#d1fae5"], // 5: Capuchon menthe
      ["#93c5fd", "#3b82f6", "#1d4ed8", "#dbeafe"], // 6: Capuchon ciel
      ["#fda4af", "#f43f5e", "#be123c", "#ffe4e6"], // 7: Capuchon corail
      ["#d8b4fe", "#a855f7", "#7e22ce", "#f3e8ff"]  // 8: Capuchon lavande
    ];
    let c;
    if (typeof document !== "undefined" && document.createElement) {
      c = document.createElement("canvas");
    } else {
      c = { width: 512, height: 512, getContext: () => null };
    }
    c.width = 512;
    c.height = 512;
    c._h2Version = 1;
    const ctx = c.getContext ? c.getContext("2d") : null;
    if (ctx) {
      const colW = 512 / cols.length;
      for (let i = 0; i < cols.length; i++) {
        const pal = cols[i];
        const x0 = Math.floor(i * colW);
        const w = Math.ceil(colW) + 1;
        if (typeof ctx.createLinearGradient === "function") {
          const g = ctx.createLinearGradient(0, 0, 0, 512);
          g.addColorStop(0.0, pal[0]);
          g.addColorStop(0.55, pal[1]);
          g.addColorStop(1.0, pal[2]);
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = pal[1];
        }
        ctx.fillRect(x0, 0, w, 512);
        if (i === 0 || i === 1) {
          ctx.fillStyle = "rgba(48, 24, 10, 0.16)";
          for (let gIdx = 0; gIdx < 4; gIdx++) {
            const gx = x0 + ((gIdx * 11 + 5) % Math.max(8, w - 4));
            ctx.fillRect(gx, 0, 2, 512);
          }
        } else if (i === 2 || i === 3) {
          ctx.fillStyle = pal[3];
          ctx.fillRect(x0 + Math.floor(w * 0.25), 0, Math.max(3, Math.floor(w * 0.22)), 512);
        }
      }
    }
    cachedCarillonAtlasCanvas = c;
    return c;
  }

  function buildCarillonStandGeometry(cx, floorY, cz, yawRad, scaleVal) {
    const s = clamp(Number(scaleVal) || 1.0, 0.4, 2.2);
    const cosY = Math.cos(yawRad || 0.0);
    const sinY = Math.sin(yawRad || 0.0);
    const toWorld = (lx, ly, lz) => [
      cx + lx * cosY + lz * sinY,
      floorY + ly,
      cz - lx * sinY + lz * cosY
    ];

    const pos = [];
    const uv = [];
    const barCenters = [];
    const matCount = 9;
    const lxDir = 0.36, lyDir = 0.85, lzDir = 0.38;
    const lLen = Math.hypot(lxDir, lyDir, lzDir);
    const Lx = lxDir / lLen, Ly = lyDir / lLen, Lz = lzDir / lLen;

    function pushTriW(pa, pb, pd, matCol, vBias) {
      const ux = pb[0] - pa[0], uy = pb[1] - pa[1], uz = pb[2] - pa[2];
      const vx = pd[0] - pa[0], vy = pd[1] - pa[1], vz = pd[2] - pa[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz);
      if (nLen < 1e-8) return;
      nx /= nLen; ny /= nLen; nz /= nLen;
      const ndotl = nx * Lx + ny * Ly + nz * Lz;
      const lit = clamp(0.58 + 0.42 * ndotl + (vBias || 0.0), 0.14, 0.94);
      const vCoord = 1.0 - lit;
      const uMin = (matCol + 0.14) / matCount;
      const uMax = (matCol + 0.86) / matCount;
      const uMid = (uMin + uMax) * 0.5;
      pos.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], pd[0], pd[1], pd[2]);
      uv.push(uMin, vCoord, uMax, vCoord, uMid, clamp(vCoord + 0.02, 0.04, 0.96));
    }

    function pushQuadL(a, b, c, d, matCol, vBias) {
      const wa = toWorld(a[0], a[1], a[2]);
      const wb = toWorld(b[0], b[1], b[2]);
      const wc = toWorld(c[0], c[1], c[2]);
      const wd = toWorld(d[0], d[1], d[2]);
      pushTriW(wa, wb, wc, matCol, vBias);
      pushTriW(wa, wc, wd, matCol, vBias);
    }

    function pushBoxL(x0, y0, z0, x1, y1, z1, matCol) {
      pushQuadL([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], matCol);
      pushQuadL([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], matCol);
      pushQuadL([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], matCol);
      pushQuadL([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], matCol);
      pushQuadL([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], matCol);
      pushQuadL([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], matCol);
    }

    function pushCylL(ox, y0, y1, oz, rBot, rTop, segs, matCol, vBias) {
      const n = segs || 10;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        pushQuadL(
          [ox + c0 * rBot, y0, oz + s0 * rBot],
          [ox + c1 * rBot, y0, oz + s1 * rBot],
          [ox + c1 * rTop, y1, oz + s1 * rTop],
          [ox + c0 * rTop, y1, oz + s0 * rTop],
          matCol,
          vBias
        );
        const wTop = toWorld(ox, y1, oz);
        const wT0 = toWorld(ox + c0 * rTop, y1, oz + s0 * rTop);
        const wT1 = toWorld(ox + c1 * rTop, y1, oz + s1 * rTop);
        pushTriW(wTop, wT1, wT0, matCol, vBias);
        const wBot = toWorld(ox, y0, oz);
        const wB0 = toWorld(ox + c0 * rBot, y0, oz + s0 * rBot);
        const wB1 = toWorld(ox + c1 * rBot, y0, oz + s1 * rBot);
        pushTriW(wBot, wB0, wB1, matCol, vBias);
      }
    }

    function pushStrutL(p0, p1, rad, segs, matCol) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const tang = vNorm([dx, dy, dz]);
      const ref = Math.abs(tang[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const sA = vNorm(vCross(tang, ref));
      const sB = vNorm(vCross(tang, sA));
      const n = segs || 8;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const c0 = Math.cos(a0) * rad, sn0 = Math.sin(a0) * rad;
        const c1 = Math.cos(a1) * rad, sn1 = Math.sin(a1) * rad;
        pushQuadL(
          [p0[0] + sA[0] * c0 + sB[0] * sn0, p0[1] + sA[1] * c0 + sB[1] * sn0, p0[2] + sA[2] * c0 + sB[2] * sn0],
          [p0[0] + sA[0] * c1 + sB[0] * sn1, p0[1] + sA[1] * c1 + sB[1] * sn1, p0[2] + sA[2] * c1 + sB[2] * sn1],
          [p1[0] + sA[0] * c1 + sB[0] * sn1, p1[1] + sA[1] * c1 + sB[1] * sn1, p1[2] + sA[2] * c1 + sB[2] * sn1],
          [p1[0] + sA[0] * c0 + sB[0] * sn0, p1[1] + sA[1] * c0 + sB[1] * sn0, p1[2] + sA[2] * c0 + sB[2] * sn0],
          matCol
        );
      }
    }

    const halfW = 0.165 * s;
    const halfD = 0.082 * s;
    const topY = 0.275 * s;
    const postTopX = halfW * 0.88;

    // 1. Patins de sol et portique en A (Noyer & Chêne miel)
    for (let side = -1; side <= 1; side += 2) {
      const sx = side * halfW;
      pushBoxL(sx - 0.014 * s, 0.0, -halfD, sx + 0.014 * s, 0.018 * s, halfD, 0);
      pushStrutL([sx, 0.014 * s, -halfD * 0.72], [side * postTopX, topY, 0.0], 0.011 * s, 8, 0);
      pushStrutL([sx, 0.014 * s, halfD * 0.72], [side * postTopX, topY, 0.0], 0.011 * s, 8, 0);
      pushCylL(side * postTopX, topY, topY + 0.022 * s, 0.0, 0.013 * s, 0.005 * s, 8, 2, 0.08);
    }

    // Traverses inférieures & barre supérieure de suspension
    pushBoxL(-halfW * 0.96, 0.056 * s, -0.010 * s, halfW * 0.96, 0.072 * s, 0.010 * s, 1);
    pushBoxL(-postTopX - 0.020 * s, topY - 0.016 * s, -0.016 * s, postTopX + 0.020 * s, topY + 0.008 * s, 0.016 * s, 0);
    // Bandeau feutre carmin sous la poutre
    pushBoxL(-postTopX + 0.010 * s, topY - 0.022 * s, -0.011 * s, postTopX - 0.010 * s, topY - 0.015 * s, 0.011 * s, 4);

    // 2. 8 tubes de carillon gradués en laiton doré avec cordons carmin & capuchons pastel
    for (let b = 0; b < 8; b++) {
      const frac = b / 7.0;
      const bx = lerp(-0.118 * s, 0.118 * s, frac);
      const tubeLen = lerp(0.155 * s, 0.072 * s, frac);
      const yTop = 0.242 * s;
      const yBot = yTop - tubeLen;
      const rad = lerp(0.0092 * s, 0.0074 * s, frac);

      // Cordon carmin
      pushCylL(bx, yTop, topY - 0.018 * s, 0.0, 0.0022 * s, 0.0022 * s, 6, 4);
      // Capuchon coloré
      pushCylL(bx, yTop, yTop + 0.008 * s, 0.0, rad * 1.08, rad * 0.65, 8, 5 + (b % 4), 0.05);
      // Tube laiton brillant
      pushCylL(bx, yBot, yTop, 0.0, rad, rad, 10, b % 2 === 0 ? 2 : 3, 0.06);

      barCenters.push(toWorld(bx, (yTop + yBot) * 0.5, 0.0));
    }

    const posArr = new Float32Array(pos);
    const uvArr = new Float32Array(uv);
    posArr._h2Version = 1;
    uvArr._h2Version = 1;

    return {
      positions: posArr,
      uvs: uvArr,
      vertexCount: (posArr.length / 3) | 0,
      barCenters,
      center: [cx, floorY + 0.14 * s, cz],
      scale: s,
      halfW,
      halfD
    };
  }

  function appendSoftEllipseShadow(posArr, colArr, vCursor, cx, y, cz, rx, rz, rotRad, coreAlpha, r, g, b, segStep) {
    if (coreAlpha <= 0.002 || rx <= 0.001 || rz <= 0.001) return vCursor;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const step = segStep === 2 ? 2 : 1;
    for (let ring = 0; ring < SHADOW_RINGS.length; ring++) {
      const r0 = SHADOW_RINGS[ring][0];
      const r1 = SHADOW_RINGS[ring][1];
      const a0 = coreAlpha * SHADOW_RINGS[ring][2];
      const a1 = coreAlpha * SHADOW_RINGS[ring][3];
      for (let s = 0; s < SHADOW_SEGS; s += step) {
        const c0 = SHADOW_RING_COS[s];
        const s0 = SHADOW_RING_SIN[s];
        const c1 = SHADOW_RING_COS[s + step];
        const s1 = SHADOW_RING_SIN[s + step];
        const x0i = c0 * rx * r0, z0i = s0 * rz * r0;
        const x1i = c1 * rx * r0, z1i = s1 * rz * r0;
        const x0o = c0 * rx * r1, z0o = s0 * rz * r1;
        const x1o = c1 * rx * r1, z1o = s1 * rz * r1;

        let pOff = vCursor * 3, cOff = vCursor * 4;
        posArr[pOff] = cx + x0i * cosR + z0i * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x0i * sinR + z0i * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a0;

        pOff += 3; cOff += 4;
        posArr[pOff] = cx + x0o * cosR + z0o * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x0o * sinR + z0o * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a1;

        pOff += 3; cOff += 4;
        posArr[pOff] = cx + x1o * cosR + z1o * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x1o * sinR + z1o * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a1;

        pOff += 3; cOff += 4;
        posArr[pOff] = cx + x0i * cosR + z0i * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x0i * sinR + z0i * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a0;

        pOff += 3; cOff += 4;
        posArr[pOff] = cx + x1o * cosR + z1o * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x1o * sinR + z1o * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a1;

        pOff += 3; cOff += 4;
        posArr[pOff] = cx + x1i * cosR + z1i * sinR; posArr[pOff + 1] = y; posArr[pOff + 2] = cz - x1i * sinR + z1i * cosR;
        colArr[cOff] = r; colArr[cOff + 1] = g; colArr[cOff + 2] = b; colArr[cOff + 3] = a0;

        vCursor += 6;
      }
    }
    return vCursor;
  }

  let cachedPaperGrainCanvas = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  function smoothFactor(dt, rate) {
    return 1.0 - Math.exp(-Math.max(0.0, Number(dt) || 0.0) * rate);
  }

  function vNorm(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    if (l < 1e-6) return [0, 0, 1];
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function vCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  // Primitives PAPIER DÉCOUPÉ AUX CISEAUX (ZÉRO ctx.stroke, courbes Catmull-Rom organiques)
  function fillPoly(ctx, pts, fill, opts) {
    if (!pts || pts.length < 3) return;
    const sharp = Boolean(opts && opts.sharp);
    ctx._sharpFlag = sharp;
    ctx.beginPath();
    const n = pts.length;
    if (!sharp && n >= 4 && typeof ctx.bezierCurveTo === "function") {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[(i + 2) % n];
        ctx.bezierCurveTo(
          p1[0] + (p2[0] - p0[0]) / 6,
          p1[1] + (p2[1] - p0[1]) / 6,
          p2[0] - (p3[0] - p1[0]) / 6,
          p2[1] - (p3[1] - p1[1]) / 6,
          p2[0],
          p2[1]
        );
      }
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx._sharpFlag = false;
  }

  function cutoutPoly(ctx, pts, fill, shadowOpts, opts) {
    if (!pts || pts.length < 3) return;
    if (shadowOpts) {
      const dx = shadowOpts.dx !== undefined ? shadowOpts.dx : 2.0;
      const dy = shadowOpts.dy !== undefined ? shadowOpts.dy : 3.0;
      const col = shadowOpts.color || PAPER_CONTACT_SHADOW;
      ctx.save();
      ctx.translate(dx, dy);
      fillPoly(ctx, pts, col, opts);
      ctx.restore();
    }
    fillPoly(ctx, pts, fill, opts);
  }

  function ovalPts(cx, cy, rx, ry, steps, rotRad) {
    const pts = [];
    const n = steps || 16;
    const rot = rotRad || 0.0;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      pts.push([cx + px * c - py * s, cy + px * s + py * c]);
    }
    return pts;
  }

  function applyWarmPaperLighting(ctx) {
    if (!ctx || typeof ctx.createLinearGradient !== "function" || typeof ctx.fillRect !== "function") return;
    try {
      let grad = ctx._h2WarmGrad;
      if (!grad) {
        grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0.0, "rgba(255, 244, 200, 0.13)");
        grad.addColorStop(0.52, "rgba(255, 244, 200, 0.0)");
        grad.addColorStop(1.0, "rgba(18, 12, 38, 0.17)");
        ctx._h2WarmGrad = grad;
      }
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    } catch (_) {}
  }

  function applyPaperGrain(ctx) {
    if (!ctx || typeof ctx.createPattern !== "function" || typeof ctx.fillRect !== "function") return;
    if (typeof document === "undefined" || !document.createElement) return;
    try {
      let pat = ctx._h2GrainPat;
      if (!pat) {
        if (!cachedPaperGrainCanvas) {
          const g = document.createElement("canvas");
          g.width = 64;
          g.height = 64;
          const gc = g.getContext ? g.getContext("2d") : null;
          if (!gc || typeof gc.fillRect !== "function") return;
          for (let i = 0; i < 220; i++) {
            const x = ((i * 37) % 64);
            const y = ((i * 53) % 64);
            const w = (i % 3) + 1;
            const h = ((i + 1) % 2) + 1;
            gc.fillStyle = i % 2 === 0 ? "rgba(255, 250, 232, 0.085)" : "rgba(18, 12, 34, 0.075)";
            gc.fillRect(x, y, w, h);
          }
          cachedPaperGrainCanvas = g;
        }
        pat = ctx.createPattern(cachedPaperGrainCanvas, "repeat");
        if (!pat) return;
        ctx._h2GrainPat = pat;
      }
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    } catch (_) {
      // Ignore gracefully in restricted/mock environments
    }
  }

  // ==================== ÉTAT D'ANIMATION À RESSORTS (TRANSITIONS FLUIDES, IMMOBILE HORS PLAY) ====================

  function makeAnimState(idx) {
    return {
      singEnv: 0.0,
      singClock: 0.0,
      prevActive: false,
      prevVoiceActive: false,
      prevVowel: "",
      prevNoteKey: "",
      prevRenderedNoteKey: "",
      onsetKick: 0.0,
      onsetVel: 0.0,
      squash: 0.0,
      squashVel: 0.0,
      mouthOpen: 0.0,
      mouthWidth: 0.45,
      antennaAngle: 0.0,
      antennaVel: 0.0,
      blinkTimer: 1.4 + (idx * 0.63) % 2.1,
      blinkVal: 0.0,
      headTilt: 0.0,
      headPitch: 0.0,
      smoothPitch: 0.5,
      smoothDyn: 0.0,
      smoothAccent: 0.0,
      smoothVibrato: 0.0,
      smoothInterval: 0.0,
      moodJoy: 0.0,
      moodLament: 0.0,
      moodWhisper: 0.0,
      moodHeroic: 0.0,
      artStaccato: 0.0,
      artLegato: 0.0,
      artMarcato: 0.0,
      artTremolo: 0.0,
      currentMood: "neutral",
      currentDynamic: "mf",
      currentArticulation: "normal",
      eyeHappy: 0.0,
      hatProgress: 0.0,
      hatStyle: "santa",
      exitingHatStyle: null,
      exitingHatExit: 0.0,
      transitionMotion: 0.0,
      backView: false,
      roarEnv: 0.0,
      gestureEnergy: 0.0,
      motionPause: 0.0,
      carillonBarSmooth: 3.5,
      carillonStrikePulse: 0.0,
      carillonLastHand: 0,
      carillonChord: false,
      smoothPins: null,
      settledRest: false,
      redrawAccum: (idx % 2) * (1.0 / 60.0),
      pendingPuppetDt: 0.0,
      forceNextDraw: false
    };
  }

  function updateAnimState(anim, voice, dt, idx) {
    const safeDt = clamp(Number(dt) || 0.016, 0.0, 0.1);
    const active = Boolean(voice && voice.active);
    const intensity = active ? clamp(Number(voice.intensity) || 0.72, 0.0, 1.35) : 0.0;
    const dynLevel = active ? clamp(voice.dynLevel !== undefined ? Number(voice.dynLevel) : intensity, 0.0, 1.35) : 0.0;
    const vowel = (voice && voice.vowel) || "A";
    const pitchNorm = clamp(Number(voice && voice.pitchNorm) || 0.5, 0.0, 1.0);
    const ornament = (voice && voice.ornament) || "";
    const animStyle = (voice && voice.animStyle) || "idle";
    const dynamicTag = active ? String(voice.dynamic || "mf").toLowerCase() : "mf";
    const artTag = active ? String(voice.articulation || "normal").toLowerCase() : "normal";
    const moodTag = active ? String(voice.mood || "neutral").toLowerCase() : "neutral";
    const accentTarget = active ? clamp(Number(voice.accentAmt) || 0.0, 0.0, 1.2) : 0.0;
    const vibTarget = active ? clamp(Number(voice.vibratoDepth) || 0.35, 0.0, 1.5) : 0.0;
    const rawInterval = active ? clamp((Number(voice.interval) || 0.0) / 12.0, -1.0, 1.0) : 0.0;
    const absIntervalSemis = active ? Math.abs(Number(voice && voice.interval) || 0.0) : 0.0;
    const noteDur = active ? Math.max(0.0, Number(voice && voice.noteDurSec) || 0.0) : 0.0;
    const noteProg = active ? clamp(Number(voice && voice.noteProgress) || 0.0, 0.0, 1.0) : 0.0;
    const noteKey = active ? String(voice.noteKey || ((voice.triggerId || "") + ":" + (voice.noteIdx ?? "") + ":" + vowel)) : "";

    anim.currentDynamic = dynamicTag;
    anim.currentArticulation = artTag;
    anim.currentMood = moodTag;

    anim.smoothPitch = lerp(anim.smoothPitch, active ? pitchNorm : 0.5, smoothFactor(safeDt, 9.5));
    anim.smoothDyn = lerp(anim.smoothDyn, dynLevel, smoothFactor(safeDt, active ? 10.5 : 7.5));
    if (!active && anim.smoothDyn < 0.004) anim.smoothDyn = 0.0;

    anim.smoothAccent = lerp(anim.smoothAccent, accentTarget, smoothFactor(safeDt, 12.0));
    anim.smoothVibrato = lerp(anim.smoothVibrato, vibTarget, smoothFactor(safeDt, 10.0));
    anim.smoothInterval = lerp(anim.smoothInterval, 0.0, smoothFactor(safeDt, 5.5));

    const isCarillon = Boolean(voice && voice.isCarillon);

    // Contrôle sélectif de la gesticulation & pauses expressives de mouvement
    const cyc = Math.sin((anim.singClock || 0.0) * 0.72 + idx * 1.85);
    let targetGesture = 0.0;
    let targetPause = 0.0;
    if (active) {
      if (isCarillon) {
        targetGesture = clamp(0.58 + dynLevel * 0.42, 0.58, 1.0);
        targetPause = 0.0;
      } else {
        const heldNote = noteDur >= 0.65 && noteProg > 0.22 ? smoothstep(0.22, 0.48, noteProg) : 0.0;
        const calmStyle = (artTag === "whisper" || artTag === "legato" || artTag === "tenuto" || artTag === "fermata" || moodTag === "lament" || moodTag === "whisper" || dynamicTag === "pp" || dynamicTag === "ppp") ? 0.72 : 0.0;
        const dynTrig = smoothstep(0.68, 1.12, dynLevel);
        const accTrig = (artTag === "marcato" || artTag === "accent" || dynamicTag === "sfz" || dynamicTag === "fp" || accentTarget > 0.45 || absIntervalSemis >= 5) ? 0.90 : 0.0;
        const punct = smoothstep(0.62, 0.95, cyc) * (dynamicTag === "pp" || dynamicTag === "ppp" ? 0.15 : 0.68) * (1.0 - calmStyle * 0.78) * (1.0 - heldNote * 0.75);
        const baseCalm = (artTag === "whisper" || artTag === "lament" || moodTag === "lament" || moodTag === "whisper") ? 0.06 : 0.16;
        targetGesture = clamp(Math.max(baseCalm, dynTrig * 0.95, accTrig, punct), 0.0, 1.0);

        const restWindow = smoothstep(-0.15, -0.65, cyc) * 0.75;
        const peakRelease = smoothstep(0.35, 0.75, Math.max(targetGesture, anim.gestureEnergy || 0.0));
        targetPause = clamp(Math.max(heldNote * 0.88, calmStyle, restWindow) * (1.0 - peakRelease * 0.92), 0.0, 0.96);
      }
    }
    if (isCarillon && active) {
      const targetBar = clamp(Number(voice.barIndex !== undefined ? voice.barIndex : 3.5), 0.0, 7.0);
      anim.carillonBarSmooth = lerp(anim.carillonBarSmooth !== undefined ? anim.carillonBarSmooth : 3.5, targetBar, smoothFactor(safeDt, 14.0));
    }
    const gestRate = active ? (targetGesture > (anim.gestureEnergy || 0.0) ? 6.5 : 3.2) : 6.8;
    anim.gestureEnergy = lerp(anim.gestureEnergy || 0.0, targetGesture, smoothFactor(safeDt, gestRate));
    if (!active && anim.gestureEnergy < 0.004) anim.gestureEnergy = 0.0;
    const pauseRate = active ? (targetPause > (anim.motionPause || 0.0) ? 4.5 : 7.5) : 7.5;
    anim.motionPause = lerp(anim.motionPause || 0.0, targetPause, smoothFactor(safeDt, pauseRate));
    if (!active && anim.motionPause < 0.004) anim.motionPause = 0.0;

    const isJoy = active && (moodTag === "joyful" || moodTag === "playful" || moodTag === "ecstatic" || moodTag === "triumphant" || (moodTag === "neutral" && (animStyle === "bell" || animStyle === "chime" || animStyle === "krimanchuli" || animStyle === "yodel")));
    const isLament = active && (moodTag === "lament" || moodTag === "mysterious");
    const isWhisper = active && (moodTag === "whisper" || moodTag === "tender" || artTag === "whisper" || dynamicTag === "pp" || dynamicTag === "ppp");
    const isHeroic = active && (moodTag === "heroic" || moodTag === "triumphant" || moodTag === "solemn" || dynamicTag === "ff" || dynamicTag === "fff" || dynamicTag === "sfz");
    const isRoar = active && (artTag === "roar" || artTag === "rohar" || ornament === "roar" || ornament === "rohar");
    anim.roarEnv = lerp(anim.roarEnv || 0.0, isRoar ? 1.0 : 0.0, smoothFactor(safeDt, isRoar ? 14.0 : 6.5));
    if (!isRoar && anim.roarEnv < 0.004) anim.roarEnv = 0.0;

    const moodRate = active ? 8.5 : 7.0;
    anim.moodJoy = lerp(anim.moodJoy, isJoy ? 1.0 : 0.0, smoothFactor(safeDt, moodRate));
    anim.moodLament = lerp(anim.moodLament, isLament ? 1.0 : 0.0, smoothFactor(safeDt, moodRate));
    anim.moodWhisper = lerp(anim.moodWhisper, isWhisper ? 1.0 : 0.0, smoothFactor(safeDt, moodRate));
    anim.moodHeroic = lerp(anim.moodHeroic, isHeroic ? 1.0 : 0.0, smoothFactor(safeDt, moodRate));

    const artRate = active ? 10.5 : 8.0;
    anim.artStaccato = lerp(anim.artStaccato, active && artTag === "staccato" ? 1.0 : 0.0, smoothFactor(safeDt, artRate));
    anim.artLegato = lerp(anim.artLegato, active && (artTag === "legato" || artTag === "tenuto" || artTag === "gliss" || artTag === "fermata") ? 1.0 : 0.0, smoothFactor(safeDt, artRate));
    anim.artMarcato = lerp(anim.artMarcato, active && (artTag === "marcato" || artTag === "accent" || dynamicTag === "sfz" || dynamicTag === "fp") ? 1.0 : 0.0, smoothFactor(safeDt, artRate));
    anim.artTremolo = lerp(anim.artTremolo, active && (artTag === "tremolo" || ornament === "krimanchuli" || ornament === "yodel") ? 1.0 : 0.0, smoothFactor(safeDt, artRate));

    if (active && (!anim.prevActive || noteKey !== anim.prevNoteKey)) {
      let atkScale = lerp(0.35, 1.55, smoothstep(0.18, 1.15, dynLevel));
      if (artTag === "whisper" || dynamicTag === "pp" || dynamicTag === "ppp") atkScale *= 0.25;
      else if (artTag === "legato" || artTag === "tenuto" || artTag === "gliss") atkScale *= 0.42;
      else if (artTag === "staccato") atkScale *= 0.78;
      else if (isRoar) atkScale *= 2.15;
      else if (artTag === "marcato" || artTag === "accent" || dynamicTag === "sfz" || dynamicTag === "fp") atkScale *= 1.65;

      if (isCarillon) {
        atkScale = Math.max(atkScale, 0.72);
        anim.carillonStrikePulse = clamp(0.65 + dynLevel * 0.42, 0.60, 1.15);
        anim.carillonLastHand = (Number(voice.malletHand) || 0) % 2;
        anim.carillonChord = Boolean(
          (Array.isArray(voice.barIndices) && voice.barIndices.length >= 2) ||
          (Array.isArray(voice.midis) && voice.midis.length >= 2)
        );
      }

      const gestAtkMul = lerp(0.28, 1.15, targetGesture);
      anim.onsetVel += (2.0 + intensity * 1.4) * atkScale * gestAtkMul;
      anim.squashVel += (1.5 + intensity * 0.9) * atkScale * gestAtkMul;
      anim.antennaVel += (idx % 2 === 0 ? 1 : -1) * (3.6 + anim.smoothPitch * 2.4) * clamp(atkScale, 0.28, 1.5) * gestAtkMul;
      if (Math.abs(rawInterval) > 0.05) {
        anim.smoothInterval = clamp(anim.smoothInterval + rawInterval * 0.85, -1.0, 1.0);
      }
    }
    anim.carillonStrikePulse = (anim.carillonStrikePulse || 0.0) * Math.exp(-safeDt * 6.2);
    if (anim.carillonStrikePulse < 0.008) anim.carillonStrikePulse = 0.0;
    if (!active && (anim.singEnv || 0.0) <= 0.004 && anim.carillonStrikePulse === 0.0) {
      anim.carillonBarSmooth = lerp(anim.carillonBarSmooth !== undefined ? anim.carillonBarSmooth : 3.5, 3.5, smoothFactor(safeDt, 8.0));
      if (Math.abs((anim.carillonBarSmooth || 3.5) - 3.5) < 0.02) anim.carillonBarSmooth = 3.5;
    }
    anim.prevActive = active;
    anim.prevVowel = vowel;
    anim.prevNoteKey = noteKey;

    const envRate = active ? (artTag === "staccato" ? 15.0 : (artTag === "legato" || artTag === "whisper" ? 8.5 : 11.5)) : 7.5;
    anim.singEnv = lerp(anim.singEnv, intensity, smoothFactor(safeDt, envRate));
    if (!active && anim.singEnv < 0.004) {
      anim.singEnv = 0.0;
    }

    const transMotion = clamp(Number(anim.transitionMotion) || 0.0, 0.0, 1.0);
    const hasResidualMotion = active ||
      anim.singEnv > 0.004 ||
      anim.smoothDyn > 0.004 ||
      (anim.gestureEnergy || 0.0) > 0.004 ||
      (anim.motionPause || 0.0) > 0.004 ||
      (anim.carillonStrikePulse || 0.0) > 0.008 ||
      anim.mouthOpen > 0.008 ||
      Math.abs(anim.onsetKick) > 0.004 ||
      Math.abs(anim.onsetVel) > 0.01 ||
      Math.abs(anim.squash) > 0.004 ||
      Math.abs(anim.squashVel) > 0.01 ||
      Math.abs(anim.headTilt) > 0.004 ||
      Math.abs(anim.headPitch) > 0.004 ||
      Math.abs(anim.antennaAngle) > 0.004 ||
      anim.eyeHappy > 0.008 ||
      anim.moodJoy > 0.008 ||
      anim.moodLament > 0.008 ||
      anim.moodWhisper > 0.008 ||
      anim.moodHeroic > 0.008 ||
      transMotion > 0.002;

    if (!hasResidualMotion) {
      anim.singEnv = 0.0;
      anim.smoothDyn = 0.0;
      anim.smoothAccent = 0.0;
      anim.smoothVibrato = 0.0;
      anim.smoothInterval = 0.0;
      anim.moodJoy = 0.0;
      anim.moodLament = 0.0;
      anim.moodWhisper = 0.0;
      anim.moodHeroic = 0.0;
      anim.artStaccato = 0.0;
      anim.artLegato = 0.0;
      anim.artMarcato = 0.0;
      anim.artTremolo = 0.0;
      anim.onsetKick = 0.0;
      anim.onsetVel = 0.0;
      anim.squash = 0.0;
      anim.squashVel = 0.0;
      anim.mouthOpen = 0.0;
      anim.mouthWidth = 0.45;
      anim.antennaAngle = 0.0;
      anim.antennaVel = 0.0;
      anim.blinkVal = 0.0;
      anim.headTilt = 0.0;
      anim.headPitch = 0.0;
      anim.eyeHappy = 0.0;
      anim.smoothPitch = 0.5;
      anim.gestureEnergy = 0.0;
      anim.motionPause = 0.0;
      anim.carillonBarSmooth = 3.5;
      anim.carillonStrikePulse = 0.0;
      anim.carillonLastHand = 0;
      anim.carillonChord = false;
      return;
    }

    anim.singClock += safeDt;
    anim.settledRest = false;
    const sc = anim.singClock;

    const kSpring = artTag === "staccato" ? 125.0 : 95.0;
    const damp = artTag === "staccato" ? 19.0 : 17.5;
    anim.onsetVel += (-kSpring * anim.onsetKick - damp * anim.onsetVel) * safeDt;
    anim.onsetKick += anim.onsetVel * safeDt;

    anim.squashVel += (-115.0 * anim.squash - 18.5 * anim.squashVel) * safeDt;
    anim.squash += anim.squashVel * safeDt;

    const gestCtrl = clamp(anim.gestureEnergy || 0.0, 0.0, 1.0);
    const pauseCtrl = clamp(anim.motionPause || 0.0, 0.0, 1.0);
    const antFreq = 3.5 + gestCtrl * 3.0 + anim.artTremolo * 6.5;
    const antAmp = (0.14 + anim.singEnv * 0.16 + anim.smoothVibrato * 0.08) * (0.22 + 0.78 * gestCtrl) * (1.0 - pauseCtrl * 0.72) * (1.0 - anim.moodLament * 0.45);
    const antTarget = active ? Math.sin(sc * antFreq + idx) * antAmp : 0.0;
    anim.antennaVel += (135.0 * (antTarget - anim.antennaAngle) - 11.5 * anim.antennaVel) * safeDt;
    anim.antennaAngle += anim.antennaVel * safeDt;

    anim.blinkTimer -= safeDt;
    if (anim.blinkTimer <= 0.0) {
      anim.blinkTimer = 2.1 + ((Math.sin(sc * 7.1 + idx * 1.9) + 1.0) * 1.4);
      anim.blinkVal = 1.0;
    } else {
      anim.blinkVal = Math.max(0.0, anim.blinkVal - safeDt * 6.5);
    }

    let targetOpen = 0.0;
    let targetWidth = 0.45;
    if (active) {
      const dynMouthScale = lerp(0.42, 1.24, smoothstep(0.15, 1.15, dynLevel));
      const mAmp = clamp((voice.mouthAmp !== undefined ? Number(voice.mouthAmp) : intensity) * dynMouthScale, 0.0, 1.32);
      const vibAmp = (0.025 + anim.smoothVibrato * 0.065) * mAmp;
      const vibFreq = 18.0 + anim.artTremolo * 12.0;
      const vib = Math.sin(sc * vibFreq) * vibAmp;
      if (vowel === "O") {
        targetOpen = (0.85 * mAmp + vib);
        targetWidth = 0.50;
      } else if (vowel === "A") {
        targetOpen = (1.05 * mAmp + vib);
        targetWidth = 0.90;
      } else if (vowel === "E") {
        targetOpen = (0.65 * mAmp + vib);
        targetWidth = 0.98;
      } else if (vowel === "I") {
        targetOpen = (0.44 * mAmp + vib);
        targetWidth = 1.08;
      } else if (vowel === "U") {
        targetOpen = (0.50 * mAmp + vib);
        targetWidth = 0.34;
      }
      if (isRoar) {
        targetOpen = clamp(Math.max(targetOpen, 1.18 + Math.sin(sc * 28.0) * 0.12), 0.98, 1.28);
        targetWidth = 1.02;
      } else {
        targetOpen = clamp(targetOpen, 0.04, 1.24);
      }
    }
    const mRate = active ? (13.0 + anim.artStaccato * 7.0) : 10.5;
    anim.mouthOpen = lerp(anim.mouthOpen, targetOpen, smoothFactor(safeDt, mRate));
    anim.mouthWidth = lerp(anim.mouthWidth, targetWidth, smoothFactor(safeDt, 11.5));
    if (!active && anim.mouthOpen < 0.008) anim.mouthOpen = 0.0;

    const env = clamp(anim.singEnv, 0.0, 1.0);
    const happySuppress = clamp(anim.moodLament * 0.95 + anim.moodWhisper * 0.65, 0.0, 0.96);
    const happyTarget = smoothstep(0.14, 0.70, env) * (1.0 - happySuppress) * (0.65 + anim.moodJoy * 0.35);
    anim.eyeHappy = lerp(anim.eyeHappy, happyTarget, smoothFactor(safeDt, 9.0));
    if (!active && anim.eyeHappy < 0.008) anim.eyeHappy = 0.0;

    const spNorm = clamp(anim.smoothPitch, 0.0, 1.0);
    const dynHeadAmp = lerp(0.32, 1.38, smoothstep(0.16, 1.15, anim.smoothDyn || env));
    const headFreq = lerp(3.4, 1.8, anim.moodLament + pauseCtrl * 0.35) + anim.artStaccato * 2.0 * gestCtrl;
    const headOscMul = lerp(1.0, 0.16, pauseCtrl) * lerp(0.38, 1.0, gestCtrl);
    const walkTilt = transMotion > 0.002 ? Math.sin(sc * 8.5 + idx) * (0.06 * transMotion) : 0.0;
    const walkPitch = transMotion > 0.002 ? Math.cos(sc * 8.5 + idx) * (0.04 * transMotion) : 0.0;
    const lamentBow = anim.moodLament * 0.095;
    const heroicLift = anim.moodHeroic * -0.09 - clamp(anim.smoothInterval, -0.5, 1.0) * 0.07;
    const roarTilt = isRoar ? (Math.sin(sc * 30.0 + idx) * 0.085) : 0.0;
    const roarPitch = isRoar ? (-0.25 + Math.sin(sc * 24.0) * 0.055) : 0.0;
    const targetTilt = (Math.sin(sc * headFreq + idx * 1.3) * (0.045 + spNorm * 0.045) * dynHeadAmp * headOscMul + anim.onsetKick * 0.045 + anim.moodWhisper * 0.065 + roarTilt) * env + walkTilt;
    const targetPitch = ((-0.03 - spNorm * 0.13 - anim.onsetKick * 0.06) * dynHeadAmp + lamentBow + heroicLift + roarPitch) * env + walkPitch;
    anim.headTilt = lerp(anim.headTilt, targetTilt, smoothFactor(safeDt, 9.0));
    anim.headPitch = lerp(anim.headPitch, targetPitch, smoothFactor(safeDt, 9.0));
  }

  function makeDinoCanvas(w, h) {
    const cw = w || CANVAS_W;
    const ch = h || CANVAS_H;
    if (typeof document !== "undefined" && document.createElement) {
      const c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      c._h2Version = 1;
      return c;
    }
    return {
      width: cw,
      height: ch,
      _h2Version: 1,
      getContext: () => null
    };
  }

  // ==================== YEUX, BOUCHES & BONNET DE NOËL PAPIER DÉCOUPÉ ====================

  // Œil expressif façon papier découpé : morphing émotionnel selon la nuance (joie, lamentation, murmure, héroïque, zéro stroke)
  function drawPaperDotEye(ctx, x, y, r, sp, anim, voice) {
    const active = Boolean(voice && voice.active);
    const pitchNorm = clamp(anim && anim.smoothPitch !== undefined ? anim.smoothPitch : (Number(voice && voice.pitchNorm) || 0.5), 0.0, 1.0);
    const env = clamp(anim ? anim.singEnv : 0.0, 0.0, 1.0);
    const mJoy = clamp(anim ? (anim.moodJoy || 0.0) : 0.0, 0.0, 1.0);
    const mLament = clamp(anim ? (anim.moodLament || 0.0) : 0.0, 0.0, 1.0);
    const mWhisper = clamp(anim ? (anim.moodWhisper || 0.0) : 0.0, 0.0, 1.0);
    const mHeroic = clamp(anim ? (anim.moodHeroic || 0.0) : 0.0, 0.0, 1.0);
    const intJump = clamp(anim ? (anim.smoothInterval || 0.0) : 0.0, -1.0, 1.0);
    const prevAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1.0;

    // Joue rosée papier découpé (plus vive en joie/forte, douce en murmure, effacée en lamentation)
    const blushBase = 0.14 + env * (0.30 + mJoy * 0.14 - mLament * 0.18 - mWhisper * 0.08);
    ctx.save();
    ctx.globalAlpha = prevAlpha * clamp(blushBase, 0.04, 0.52);
    fillPoly(ctx, ovalPts(x - r * 1.15, y + r * 2.1, r * 1.4, r * 0.82, 10, 0), "#f472b6");
    ctx.restore();

    const happy = clamp(Math.max(anim ? (anim.eyeHappy || 0.0) : 0.0, anim ? (anim.blinkVal || 0.0) : 0.0), 0.0, 1.0);
    const highSquint = active ? clamp((pitchNorm - 0.65) * 0.45, 0.0, 0.25) : 0.0;
    const rx = r * (1.0 + highSquint * 0.14);
    const ry = r * (1.0 - highSquint * 0.40) * (1.0 + env * 0.08 + Math.max(0, intJump) * 0.12);

    const ovalFade = 1.0 - smoothstep(0.42, 0.88, happy);
    if (ovalFade > 0.02) {
      const ryCur = lerp(ry, Math.max(2.0, r * 0.24), smoothstep(0.0, 0.78, happy));
      const yCur = y - happy * r * 0.12;
      ctx.save();
      ctx.globalAlpha = prevAlpha * ovalFade;
      fillPoly(ctx, ovalPts(x, yCur, rx, ryCur, 12, 0), sp.eye);
      const specAlpha = 1.0 - smoothstep(0.12, 0.55, happy);
      if (specAlpha > 0.02) {
        ctx.globalAlpha = prevAlpha * ovalFade * specAlpha;
        fillPoly(ctx, ovalPts(x + rx * 0.28, yCur - ryCur * 0.30, Math.max(1.8, rx * 0.28), Math.max(1.8, ryCur * 0.28), 8, 0), "#fffef9");
      }
      // Paupière mélancolique papier découpé inclinée (mode mineur / lamentation)
      if (mLament > 0.04) {
        ctx.globalAlpha = prevAlpha * ovalFade * smoothstep(0.04, 0.65, mLament);
        const drop = r * 0.58 * mLament;
        fillPoly(ctx, [
          [x - rx * 1.15, y - ry * 1.25],
          [x + rx * 1.15, y - ry * 1.25],
          [x + rx * 1.10, y - ry * 0.25 + drop],
          [x - rx * 1.10, y - ry * 0.72 + drop * 0.35]
        ], sp.body);
      }
      ctx.restore();
    }

    const crescentFade = smoothstep(0.24, 0.84, happy);
    if (crescentFade > 0.02) {
      const arch = r * lerp(0.18, 0.62, smoothstep(0.24, 1.0, happy));
      ctx.save();
      ctx.globalAlpha = prevAlpha * crescentFade;
      fillPoly(ctx, [
        [x - rx * 1.15, y + 1.5],
        [x - rx * 0.45, y - arch],
        [x + rx * 0.45, y - arch],
        [x + rx * 1.15, y + 1.5],
        [x + rx * 0.85, y + r * 0.34],
        [x, y - arch * 0.26],
        [x - rx * 0.85, y + r * 0.34]
      ], sp.eye);
      ctx.restore();
    }

    // Sourcil papier découpé expressif (zéro stroke) : relevé en joie/saut, froncé en héroïque, tombant en lamentation
    const browFade = smoothstep(0.05, 0.45, Math.max(mLament, mHeroic, Math.max(0, intJump)));
    if (browFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = prevAlpha * browFade * 0.92;
      const yLift = -r * 1.52 - Math.max(0, intJump) * r * 0.55;
      const slope = (mHeroic - mLament) * r * 0.42;
      fillPoly(ctx, [
        [x - rx * 0.95, y + yLift - slope],
        [x + rx * 0.95, y + yLift + slope],
        [x + rx * 0.88, y + yLift + slope + 2.8],
        [x - rx * 0.88, y + yLift - slope + 2.8]
      ], sp.shade);
      ctx.restore();
    }
  }

  // Bonnet de Noël en papier découpé mat (zéro stroke, zéro fondu transparent), animation fluide de descente & pose
  function drawPaperSantaHat(ctx, x, y, scale, rotRad, progress, anim) {
    const p = clamp(Number(progress) || 0.0, 0.0, 1.0);
    if (p <= 0.002) return;
    const dropT = smoothstep(0.0, 0.78, p);
    const settleT = smoothstep(0.62, 1.0, p);
    const bounce = Math.sin(clamp((p - 0.60) / 0.40, 0.0, 1.0) * Math.PI) * 0.11;
    const offY = -(1.0 - dropT) * 42.0 - bounce * 10.0;
    const tilt = (1.0 - dropT) * 0.34 + Math.sin(p * Math.PI * 2.0) * (1.0 - settleT) * 0.10;
    const sc = (scale || 0.9) * 1.18 * lerp(0.28, 1.0, smoothstep(0.0, 0.42, p));
    const tipSway = (anim ? (anim.headTilt || 0.0) * 14.0 : 0.0) + Math.sin(p * Math.PI) * 4.5;

    ctx.save();
    ctx.translate(x, y + offY);
    ctx.rotate((rotRad || 0.0) + tilt);
    ctx.scale(sc, sc);

    // Halo festif chaleureux derrière le bonnet de Noël pour le mettre en évidence
    if (typeof ctx.createRadialGradient === "function") {
      const hg = ctx.createRadialGradient(-8, -24, 6, -8, -24, 58);
      hg.addColorStop(0, "rgba(255, 232, 160, 0.44)");
      hg.addColorStop(0.6, "rgba(255, 110, 110, 0.16)");
      hg.addColorStop(1, "rgba(255, 232, 160, 0.0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(-8, -24, 58, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. Pointe retombante arrière rouge vif Canson
    cutoutPoly(ctx, [
      [-10, -52],
      [-36 + tipSway * 0.5, -56],
      [-55 + tipSway, -25],
      [-40 + tipSway * 0.7, -14],
      [-20, -36]
    ], "#c41e26", { dx: 1.5, dy: 2.5 });

    // 2. Cône principal rouge Noël éclatant + reflet lumineux
    cutoutPoly(ctx, [
      [-36, -2],
      [-25, -33],
      [-4, -56],
      [20, -42],
      [34, -2],
      [0, 7]
    ], "#e62e36", { dx: 2.0, dy: 3.0 });
    fillPoly(ctx, [
      [-8, -10],
      [-2, -42],
      [14, -34],
      [20, -8]
    ], "#ff6468");
    // Petit ruban doré festif juste au-dessus de la fourrure
    fillPoly(ctx, [
      [-32, -5],
      [30, -5],
      [31, -10],
      [-31, -10]
    ], "#fde047");

    // 3. Bordure fourrure blanche généreuse en nuage papier découpé
    const puffs = [
      [-30, 1, 15, 11],
      [-15, -2, 16, 12],
      [0, -3, 17, 12],
      [16, -2, 16, 12],
      [30, 1, 14, 11]
    ];
    for (let i = 0; i < puffs.length; i++) {
      const pf = puffs[i];
      cutoutPoly(ctx, ovalPts(pf[0], pf[1], pf[2], pf[3], 10, 0), "#ffffff", { dx: 1.5, dy: 2.2 });
    }
    fillPoly(ctx, ovalPts(0, 3, 30, 7.0, 12, 0), "#f6efe4");

    // 4. Gros pompon blanc lumineux + petite étoile dorée au bout de la pointe tombante
    const px = -53 + tipSway;
    const py = -23;
    cutoutPoly(ctx, ovalPts(px, py, 13.5, 13.5, 12, 0), "#ffffff", { dx: 1.5, dy: 2.2 });
    fillPoly(ctx, ovalPts(px + 2, py + 2.5, 8.5, 7.5, 10, 0), "#f2eadc");
    drawPaperStar(ctx, px - 1, py - 2, 6.2, (anim ? (anim.singClock || 0.0) * 1.2 : 0.0), "#fde047");

    ctx.restore();
  }

  // Coiffe bigoudène en dentelle & ruban velours papier découpé mat (zéro stroke, zéro fondu transparent)
  function drawPaperBigoudeneHat(ctx, x, y, scale, rotRad, progress, anim) {
    const p = clamp(Number(progress) || 0.0, 0.0, 1.0);
    if (p <= 0.002) return;
    const dropT = smoothstep(0.0, 0.78, p);
    const settleT = smoothstep(0.62, 1.0, p);
    const bounce = Math.sin(clamp((p - 0.60) / 0.40, 0.0, 1.0) * Math.PI) * 0.11;
    const offY = -(1.0 - dropT) * 44.0 - bounce * 10.0;
    const tilt = (1.0 - dropT) * 0.28 + Math.sin(p * Math.PI * 2.0) * (1.0 - settleT) * 0.08;
    const sc = (scale || 0.9) * lerp(0.28, 1.0, smoothstep(0.0, 0.42, p));
    const flutter = Math.sin((anim ? (anim.singClock || 0.0) : 0.0) * 5.2) * 3.0;
    const tipSway = (anim ? (anim.headTilt || 0.0) * 10.0 : 0.0) + Math.sin(p * Math.PI) * 3.5 + flutter;

    ctx.save();
    ctx.translate(x, y + offY);
    ctx.rotate((rotRad || 0.0) + tilt);
    ctx.scale(sc, sc);

    // 1. Rubans de velours noir flottants à l'arrière du crâne
    cutoutPoly(ctx, [
      [-18, -2],
      [-42 + tipSway * 0.45, 6],
      [-58 + tipSway, 18],
      [-48 + tipSway * 0.8, 25],
      [-28 + tipSway * 0.35, 13],
      [-14, 5]
    ], "#1e2030", { dx: 1.5, dy: 2.2 });
    fillPoly(ctx, [
      [-22, 1],
      [-48 + tipSway * 0.85, 16],
      [-44 + tipSway * 0.85, 20],
      [-20, 6]
    ], "#343852");

    cutoutPoly(ctx, [
      [-14, 2],
      [-32 + tipSway * 0.4, 15],
      [-45 + tipSway * 0.9, 30],
      [-36 + tipSway * 0.75, 34],
      [-22 + tipSway * 0.3, 21],
      [-10, 7]
    ], "#1e2030", { dx: 1.5, dy: 2.2 });

    // 2. Haute cheminée cylindrique en dentelle blanc-crème mat (y = -4 .. -88)
    const laceSway = tipSway * 0.28;
    cutoutPoly(ctx, [
      [-18, -4],
      [-17 + laceSway * 0.4, -46],
      [-16 + laceSway, -88],
      [16 + laceSway, -88],
      [17 + laceSway * 0.4, -46],
      [18, -4]
    ], "#fffdf7", { dx: 2.0, dy: 3.0 });

    // Ombre latérale douce & reflet papier côté lumière
    fillPoly(ctx, [
      [-17 + laceSway * 0.1, -6],
      [-16 + laceSway * 0.45, -46],
      [-15 + laceSway * 0.95, -86],
      [-6 + laceSway * 0.85, -86],
      [-7 + laceSway * 0.4, -46],
      [-8, -6]
    ], "#efe7d9");
    fillPoly(ctx, [
      [5 + laceSway * 0.1, -6],
      [6 + laceSway * 0.45, -46],
      [5 + laceSway * 0.95, -86],
      [13 + laceSway * 0.95, -86],
      [14 + laceSway * 0.45, -46],
      [14, -6]
    ], "#ffffff");

    // 3. Galon doré délicat au-dessus du serre-tête
    fillPoly(ctx, [
      [-18, -6],
      [18, -6],
      [18, -11],
      [-18, -11]
    ], "#e6c87a");

    // 4. Trois rangées de losanges brodés ajourés en papier découpé
    const rowsY = [-24, -48, -70];
    const colsX = [-8, 0, 8];
    for (let r = 0; r < rowsY.length; r++) {
      const ry = rowsY[r];
      const sw = laceSway * ((Math.abs(ry) - 4) / 84.0);
      for (let c = 0; c < colsX.length; c++) {
        const cx = colsX[c] + sw;
        fillPoly(ctx, [
          [cx, ry - 6],
          [cx + 4.5, ry],
          [cx, ry + 6],
          [cx - 4.5, ry]
        ], "#e4d9c7", { sharp: true });
        fillPoly(ctx, [
          [cx, ry - 2.6],
          [cx + 2.0, ry],
          [cx, ry + 2.6],
          [cx - 2.0, ry]
        ], "#fffdf9", { sharp: true });
      }
    }

    // 5. Couronne festonnée au sommet de la coiffe (5 festons)
    for (let k = -2; k <= 2; k++) {
      const px = k * 7.2 + laceSway;
      const py = -88 + Math.abs(k) * 0.7;
      cutoutPoly(ctx, ovalPts(px, py, 5.2, 4.4, 8, 0), "#fffdf9", { dx: 1.0, dy: 1.5 });
    }

    // 6. Bandeau serre-tête en velours sombre courbé sur le front
    cutoutPoly(ctx, [
      [-23, 3],
      [-20, -6],
      [0, -9],
      [20, -6],
      [23, 3],
      [0, 5]
    ], "#1e2030", { dx: 1.5, dy: 2.2 });
    fillPoly(ctx, [
      [-16, -2],
      [-12, -6],
      [0, -7.5],
      [12, -6],
      [16, -2],
      [0, -3.5]
    ], "#383d59");

    ctx.restore();
  }

  // Chapeau breton plat à guides velours & boucle dorée en papier découpé mat (zéro stroke)
  function drawPaperBretonHat(ctx, x, y, scale, rotRad, progress, anim) {
    const p = clamp(Number(progress) || 0.0, 0.0, 1.0);
    if (p <= 0.002) return;
    const dropT = smoothstep(0.0, 0.78, p);
    const settleT = smoothstep(0.62, 1.0, p);
    const bounce = Math.sin(clamp((p - 0.60) / 0.40, 0.0, 1.0) * Math.PI) * 0.11;
    const offY = -(1.0 - dropT) * 44.0 - bounce * 10.0;
    const tilt = (1.0 - dropT) * 0.28 + Math.sin(p * Math.PI * 2.0) * (1.0 - settleT) * 0.08;
    const sc = (scale || 0.9) * lerp(0.28, 1.0, smoothstep(0.0, 0.42, p));
    const flutter = Math.sin((anim ? (anim.singClock || 0.0) : 0.0) * 5.2) * 3.0;
    const tipSway = (anim ? (anim.headTilt || 0.0) * 10.0 : 0.0) + Math.sin(p * Math.PI) * 3.5 + flutter;

    ctx.save();
    ctx.translate(x, y + offY);
    ctx.rotate((rotRad || 0.0) + tilt);
    ctx.scale(sc, sc);

    // 1. Guides (rubans de velours noir) flottant à l'arrière
    cutoutPoly(ctx, [
      [-18, -1],
      [-38 + tipSway * 0.45, 7],
      [-56 + tipSway, 17],
      [-47 + tipSway * 0.8, 24],
      [-28 + tipSway * 0.35, 12],
      [-14, 4]
    ], "#181926", { dx: 1.5, dy: 2.2 });
    fillPoly(ctx, [
      [-21, 1.5],
      [-48 + tipSway * 0.85, 15],
      [-44 + tipSway * 0.85, 19],
      [-19, 5]
    ], "#323650");

    cutoutPoly(ctx, [
      [-14, 2],
      [-32 + tipSway * 0.4, 14],
      [-46 + tipSway * 0.9, 28],
      [-37 + tipSway * 0.75, 32],
      [-22 + tipSway * 0.3, 19],
      [-10, 6]
    ], "#181926", { dx: 1.5, dy: 2.2 });

    // 2. Large bord plat en feutre breton sombre
    cutoutPoly(ctx, [
      [-36, 1],
      [-30, -4.5],
      [0, -6],
      [30, -4.5],
      [36, 1],
      [28, 4.5],
      [0, 5.5],
      [-28, 4.5]
    ], "#1c1e2e", { dx: 2.0, dy: 3.0 });
    fillPoly(ctx, [
      [-32, -1],
      [-20, -4],
      [20, -4],
      [32, -1],
      [20, 1],
      [-20, 1]
    ], "#2f334d");

    // 3. Calotte basse plate et arrondie
    cutoutPoly(ctx, [
      [-21, -1],
      [-20, -18],
      [-14, -26],
      [14, -26],
      [20, -18],
      [21, -1]
    ], "#23263a", { dx: 1.8, dy: 2.6 });
    fillPoly(ctx, [
      [-18, -3],
      [-17, -17],
      [-12, -24],
      [-2, -24],
      [-4, -3]
    ], "#383d5c");

    // 4. Ruban velours ambre-or & boucle bretonne dorée centrée + fuseau diagonal
    fillPoly(ctx, [
      [-21, -2],
      [21, -2],
      [20, -9],
      [-20, -9]
    ], "#eab308");
    fillPoly(ctx, [
      [-6, -11],
      [6, -11],
      [6, -1],
      [-6, -1]
    ], "#fef08a", { sharp: true });
    fillPoly(ctx, [
      [-3, -8.5],
      [3, -8.5],
      [3, -3.5],
      [-3, -3.5]
    ], "#23263a", { sharp: true });
    fillPoly(ctx, [
      [10, -15],
      [19, -22],
      [21, -19.5],
      [12, -12.5]
    ], "#fde68a");

    ctx.restore();
  }

  // Chapeau Alien Soucoupe Volante en papier découpé mat (zéro stroke)
  function drawPaperAlienUfoHat(ctx, x, y, scale, rotRad, progress, anim) {
    const p = clamp(Number(progress) || 0.0, 0.0, 1.0);
    if (p <= 0.002) return;
    const dropT = smoothstep(0.0, 0.78, p);
    const settleT = smoothstep(0.62, 1.0, p);
    const bounce = Math.sin(clamp((p - 0.60) / 0.40, 0.0, 1.0) * Math.PI) * 0.12;
    const offY = -(1.0 - dropT) * 44.0 - bounce * 10.0;
    const tilt = (1.0 - dropT) * 0.28 + Math.sin(p * Math.PI * 2.0) * (1.0 - settleT) * 0.09;
    const sc = (scale || 0.9) * 1.05 * lerp(0.28, 1.0, smoothstep(0.0, 0.42, p));
    const clk = anim ? (anim.singClock || 0.0) : 0.0;
    const antWob = Math.sin(clk * 4.8) * 0.16 + (anim ? (anim.headTilt || 0.0) * 0.4 : 0.0);

    ctx.save();
    ctx.translate(x, y + offY);
    ctx.rotate((rotRad || 0.0) + tilt);
    ctx.scale(sc, sc);

    // 1. Deux petites antennes cosmiques sur le dôme
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.translate(s * 14, -36);
      ctx.rotate(s * 0.34 + antWob * s);
      cutoutPoly(ctx, [[-2.6, 4], [2.6, 4], [1.8, -26], [-1.8, -26]], "#38bdf8", { dx: 1.2, dy: 1.8 });
      cutoutPoly(ctx, ovalPts(0, -28, 7.2, 7.2, 10, 0), "#bef264", { dx: 1.2, dy: 1.8 });
      fillPoly(ctx, ovalPts(-2, -30, 2.8, 2.8, 8, 0), "#ffffff");
      ctx.restore();
    }

    // 2. Dôme de cockpit turquoise lumineux
    cutoutPoly(ctx, [
      [-26, -12],
      [-22, -32],
      [-10, -44],
      [10, -44],
      [22, -32],
      [26, -12]
    ], "#67e8f9", { dx: 1.8, dy: 2.5 });
    fillPoly(ctx, ovalPts(-7, -28, 9, 6, 10, -0.35), "#e0f2fe");

    // 3. Disque soucoupe papier découpé violet-acier + rebord lumineux
    cutoutPoly(ctx, ovalPts(0, -8, 46, 14, 16, 0), "#4c1d95", { dx: 2.0, dy: 3.0 });
    cutoutPoly(ctx, ovalPts(0, -11, 42, 11, 16, 0), "#7c3aed", { dx: 1.5, dy: 2.0 });
    fillPoly(ctx, ovalPts(0, -14, 30, 5.5, 12, 0), "#a78bfa");

    // 4. Hublots lumineux clignotants autour de la soucoupe
    const lights = [-26, -10, 10, 26];
    for (let i = 0; i < lights.length; i++) {
      const pulse = 0.55 + 0.45 * Math.sin(clk * 6.0 + i * 1.4);
      const col = i % 2 === 0 ? (pulse > 0.65 ? "#fef08a" : "#fde047") : (pulse > 0.65 ? "#67e8f9" : "#34d399");
      fillPoly(ctx, ovalPts(lights[i], -10, 4.6, 3.6, 8, 0), col);
    }

    ctx.restore();
  }

  // Chapeau Alien Couronne à 3 Antennes & Anneau de Saturne en papier découpé mat (zéro stroke)
  function drawPaperAlienCrownHat(ctx, x, y, scale, rotRad, progress, anim) {
    const p = clamp(Number(progress) || 0.0, 0.0, 1.0);
    if (p <= 0.002) return;
    const dropT = smoothstep(0.0, 0.78, p);
    const settleT = smoothstep(0.62, 1.0, p);
    const bounce = Math.sin(clamp((p - 0.60) / 0.40, 0.0, 1.0) * Math.PI) * 0.12;
    const offY = -(1.0 - dropT) * 44.0 - bounce * 10.0;
    const tilt = (1.0 - dropT) * 0.28 + Math.sin(p * Math.PI * 2.0) * (1.0 - settleT) * 0.09;
    const sc = (scale || 0.9) * 1.06 * lerp(0.28, 1.0, smoothstep(0.0, 0.42, p));
    const clk = anim ? (anim.singClock || 0.0) : 0.0;
    const antWob = Math.sin(clk * 5.2) * 0.14 + (anim ? (anim.headTilt || 0.0) * 0.35 : 0.0);

    ctx.save();
    ctx.translate(x, y + offY);
    ctx.rotate((rotRad || 0.0) + tilt);
    ctx.scale(sc, sc);

    // 1. Trois antennes cosmiques rayonnantes avec orbes brillants
    const ants = [
      { bx: -20, by: -20, ang: -0.42, len: 36, col: "#34d399" },
      { bx: 0, by: -26, ang: 0.0, len: 42, col: "#fde047" },
      { bx: 20, by: -20, ang: 0.42, len: 36, col: "#38bdf8" }
    ];
    for (let i = 0; i < ants.length; i++) {
      const a = ants[i];
      ctx.save();
      ctx.translate(a.bx, a.by);
      ctx.rotate(a.ang + antWob * (i === 1 ? -0.7 : 1.0));
      cutoutPoly(ctx, [[-3.0, 4], [3.0, 4], [2.0, -a.len], [-2.0, -a.len]], "#1d4ed8", { dx: 1.2, dy: 1.8 });
      cutoutPoly(ctx, ovalPts(0, -a.len - 4, 8.5, 8.5, 10, 0), a.col, { dx: 1.2, dy: 1.8 });
      fillPoly(ctx, ovalPts(-2.5, -a.len - 6.5, 3.2, 3.2, 8, 0), "#ffffff");
      ctx.restore();
    }

    // 2. Calotte cosmique bleu nuit + anneau orbital incliné
    cutoutPoly(ctx, [
      [-32, -2],
      [-26, -24],
      [0, -32],
      [26, -24],
      [32, -2],
      [0, 6]
    ], "#1e3a8a", { dx: 2.0, dy: 2.8 });
    fillPoly(ctx, ovalPts(0, -14, 22, 9, 12, 0), "#3b82f6");

    // 3. Anneau de Saturne doré-menthe en diagonale + gemme centrale
    ctx.save();
    ctx.rotate(-0.18);
    cutoutPoly(ctx, ovalPts(0, -8, 42, 7.5, 14, 0), "#22d3ee", { dx: 1.2, dy: 1.8 });
    fillPoly(ctx, ovalPts(0, -8, 30, 4.2, 12, 0), "#1e3a8a");
    ctx.restore();

    drawPaperStar(ctx, 0, -10, 8.5, clk * 1.4, "#fef08a");

    ctx.restore();
  }

  function resolveHeadgearDrawFn(style) {
    if (style === "alien_ufo") return drawPaperAlienUfoHat;
    if (style === "alien_antennas") return drawPaperAlienCrownHat;
    if (style === "bigoudene") return drawPaperBigoudeneHat;
    if (style === "chapeau_breton") return drawPaperBretonHat;
    return drawPaperSantaHat;
  }

  // Dessine la coiffe active et, lors d'un changement de style, l'envol au vent de la précédente
  function drawChoirHeadgear(ctx, x, y, scale, rotRad, anim) {
    if (!anim) return;
    if (anim.exitingHatStyle && anim.exitingHatExit > 0.002 && anim.exitingHatExit < 0.999) {
      const ex = smoothstep(0.0, 1.0, clamp(anim.exitingHatExit, 0.0, 1.0));
      const exitFn = resolveHeadgearDrawFn(anim.exitingHatStyle);
      const exX = x + ex * 155.0;
      const exY = y - ex * 195.0 - Math.sin(ex * Math.PI) * 38.0;
      const exScale = (scale || 0.9) * lerp(1.0, 0.58, smoothstep(0.55, 1.0, ex));
      const exRot = (rotRad || 0.0) + ex * 1.9;
      exitFn(ctx, exX, exY, exScale, exRot, 1.0, anim);
    }
    if (anim.hatProgress > 0.002) {
      const activeFn = resolveHeadgearDrawFn(anim.hatStyle);
      activeFn(ctx, x, y, scale, rotRad, anim.hatProgress, anim);
    }
  }

  // Grands yeux en amande bleu-nuit de l'Alien (fidèles à frame_01450.png, avec nuances émotionnelles)
  function drawAlienAlmondEye(ctx, cx, cy, rx, ry, rotRad, sp, anim, voice) {
    const active = Boolean(voice && voice.active);
    const pitchNorm = clamp(anim && anim.smoothPitch !== undefined ? anim.smoothPitch : (Number(voice && voice.pitchNorm) || 0.5), 0.0, 1.0);
    const blink = anim ? anim.blinkVal : 0.0;
    const happy = clamp(anim ? (anim.eyeHappy || 0.0) : 0.0, 0.0, 1.0);
    const mLament = clamp(anim ? (anim.moodLament || 0.0) : 0.0, 0.0, 1.0);
    const mHeroic = clamp(anim ? (anim.moodHeroic || 0.0) : 0.0, 0.0, 1.0);
    const squint = active ? clamp((pitchNorm - 0.62) * 0.35 + happy * 0.24, 0.0, 0.44) : 0.0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad - mLament * (cx < 0 ? 0.16 : -0.16) + mHeroic * (cx < 0 ? -0.10 : 0.10));

    const openY = ry * (1.0 - blink * 0.86 - squint * 0.35);
    if (blink > 0.72) {
      fillPoly(ctx, [
        [-rx, 2], [0, -ry * 0.35], [rx, 2],
        [rx * 0.85, 6], [0, -ry * 0.05], [-rx * 0.85, 6]
      ], sp.eye);
      ctx.restore();
      return;
    }

    // Forme d'amande lisse à 14 sommets
    fillPoly(ctx, ovalPts(0, 0, rx, openY, 14, 0), sp.eye);
    // Double éclat blanc doux (élargi en extase / fortissimo)
    const starBoost = 1.0 + mHeroic * 0.22 + happy * 0.18 - mLament * 0.25;
    fillPoly(ctx, ovalPts(-rx * 0.22, -openY * 0.28, rx * 0.24 * starBoost, openY * 0.24 * starBoost, 10, 0), "#ffffff");
    fillPoly(ctx, ovalPts(rx * 0.28, openY * 0.22, rx * 0.10 * starBoost, openY * 0.10 * starBoost, 8, 0), "#e0f2fe");

    // Paupière rêveuse / triste en lamentation
    if (mLament > 0.05) {
      fillPoly(ctx, [
        [-rx * 1.05, -ry * 1.10],
        [rx * 1.05, -ry * 1.10],
        [rx * 1.02, -openY * (0.25 - mLament * 0.45)],
        [-rx * 1.02, -openY * (0.55 - mLament * 0.35)]
      ], sp.body);
    }
    ctx.restore();
  }

  // Bouche chanteuse frontale (utilisée sur l'Alien) : fermée hors chant, modulée A/E/I/O/U en chant
  function drawFrontPaperMouth(ctx, cx, cy, maxW, maxH, sp, anim) {
    const open = clamp(anim.mouthOpen, 0.0, 1.2);
    const w = maxW * clamp(anim.mouthWidth, 0.32, 1.15);
    const prevAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1.0;

    const closeAlpha = 1.0 - smoothstep(0.015, 0.085, open);
    if (closeAlpha > 0.02) {
      const cw = maxW * 0.58;
      ctx.save();
      ctx.globalAlpha = prevAlpha * closeAlpha;
      fillPoly(ctx, [
        [cx - cw, cy - 1.5],
        [cx - cw * 0.4, cy + 1.0],
        [cx, cy + 1.8],
        [cx + cw * 0.4, cy + 1.0],
        [cx + cw, cy - 1.5],
        [cx + cw * 0.8, cy + 2.4],
        [cx, cy + 4.2],
        [cx - cw * 0.8, cy + 2.4]
      ], sp.eye);
      ctx.restore();
    }

    const openAlpha = smoothstep(0.015, 0.08, open);
    if (openAlpha > 0.02) {
      const h = Math.max(3.6, maxH * open);
      ctx.save();
      ctx.globalAlpha = prevAlpha * openAlpha;
      fillPoly(ctx, ovalPts(cx, cy + h * 0.12, w, h, 14, 0), sp.mouthIn);
      const tongueFade = smoothstep(5.5, 9.5, h);
      if (tongueFade > 0.02) {
        ctx.globalAlpha = prevAlpha * openAlpha * tongueFade;
        fillPoly(ctx, [
          [cx - w * 0.62, cy + h * 0.55],
          [cx, cy + h * 0.22],
          [cx + w * 0.62, cy + h * 0.55],
          [cx, cy + h * 0.96]
        ], sp.tongue);
      }
      ctx.restore();
    }
  }

  // ==================== SILHOUETTES DE PROFIL 3/4 (DESSINÉES EN +X, MIROIR PROPRE POUR DROITE) ====================

  function computeGestFactor(anim) {
    if (!anim) return 0.0;
    const transM = clamp(anim.transitionMotion || 0.0, 0.0, 1.0);
    const gest = clamp(Math.max(anim.gestureEnergy || 0.0, transM), 0.0, 1.0);
    const pauseDamp = 1.0 - clamp(anim.motionPause || 0.0, 0.0, 1.0) * 0.82 * (1.0 - transM);
    return clamp(gest * pauseDamp, 0.0, 1.0);
  }

  // Corps assis de profil générique (queue + dos + ventre clair + patte arrière & patte avant assise sur la chaise 3D)
  function drawProfileSeatedBody(ctx, sp, anim, idx, cfg) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveEnv = clamp(Math.max(env, (anim.transitionMotion || 0.0) * 0.85), 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.30, moveEnv);
    const gestF = computeGestFactor(anim);
    const beat = Math.sin(sc * 2.8 + idx * 1.1) * moveSmooth * (0.14 + 0.86 * gestF);
    const tap = Math.abs(Math.sin(sc * Math.PI * 1.4 + idx)) * (3.5 + (anim.transitionMotion || 0.0) * 6.0) * smoothstep(0.05, 0.40, moveEnv) * (0.12 + 0.88 * gestF);
    const tailWag = Math.sin(sc * 2.5 + idx) * (0.07 * moveSmooth) * (0.15 + 0.85 * gestF);

    // Ombre au niveau de l'assise sur le coussin 3D
    fillPoly(ctx, ovalPts(252, 540, 88, 16, 12, 0), "rgba(10, 8, 24, 0.24)");

    // 1. Queue effilée derrière le dos (gauche en local avant miroir)
    ctx.save();
    ctx.translate(210, 486);
    ctx.rotate(tailWag);
    if (cfg.tailType === "club") {
      fillPoly(ctx, [
        [0, -20], [-82, -16], [-118, -32], [-108, -8], [-58, 12], [0, 18]
      ], sp.shade);
      cutoutPoly(ctx, ovalPts(-120, -24, 24, 18, 10, -0.2), sp.accent, { dx: 2, dy: 3 });
      fillPoly(ctx, ovalPts(-124, -28, 10, 8, 8, -0.2), sp.accentAlt);
    } else if (cfg.tailType === "spiked") {
      fillPoly(ctx, [
        [0, -22], [-72, -16], [-128, -40], [-98, -4], [-52, 16], [0, 20]
      ], sp.shade);
      fillPoly(ctx, [[-82, -20], [-92, -50], [-68, -24]], sp.accent, { sharp: true });
      fillPoly(ctx, [[-108, -30], [-120, -58], [-94, -32]], sp.accentAlt, { sharp: true });
    } else {
      const tipY = cfg.tailTipY !== undefined ? cfg.tailTipY : -62;
      fillPoly(ctx, [
        [0, -24], [-64, -14], [-112, tipY + 12], [-132, tipY],
        [-102, tipY + 26], [-56, 18], [0, 22]
      ], sp.shade);
    }
    ctx.restore();

    // 2. Patte arrière plus sombre (en retrait)
    fillPoly(ctx, [
      [252, 474], [304, 484], [312, 534], [254, 536], [244, 502]
    ], sp.shade);

    const isBackView = Boolean(anim && anim.backView);

    // 3. Triangles / plaques dorsales découpés glissés derrière le dos (ou devant en vue 3/4 dos)
    const drawSpikes = () => {
      if (!cfg.backSpikes) return;
      for (let i = 0; i < cfg.backSpikes.length; i++) {
        const b = cfg.backSpikes[i];
        const wob = Math.sin(sc * 3.4 + i) * 0.03 * moveSmooth * (0.2 + 0.8 * gestF);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot + wob);
        const col = i % 2 === 0 ? sp.accent : (sp.accentAlt || sp.accent);
        const h = b.h || 28;
        const w = b.w || 16;
        fillPoly(ctx, [[-w, 6], [0, -h], [w, 6]], col, { sharp: true });
        ctx.restore();
      }
    };
    if (!isBackView) drawSpikes();

    // 4. Corps principal dodu & souple (polygone organique)
    const wBoost = cfg.wideBody ? 16 : 0;
    const bodyPts = [
      [210 - wBoost * 0.5, 344],
      [266 + wBoost * 0.4, 336],
      [306 + wBoost, 370],
      [320 + wBoost, 434],
      [306 + wBoost * 0.8, 498],
      [258, 524],
      [204 - wBoost * 0.5, 514],
      [182 - wBoost * 0.6, 466],
      [184 - wBoost * 0.5, 404]
    ];
    cutoutPoly(ctx, bodyPts, sp.body, { dx: 3, dy: 4 });

    if (isBackView) {
      // Verso papier découpé : bande dorsale ombrée + crêtes/plaques dorsales au premier plan
      const dorsalPts = [
        [206 - wBoost * 0.4, 356],
        [244, 350],
        [258, 404],
        [254, 468],
        [232, 512],
        [196 - wBoost * 0.4, 494],
        [186 - wBoost * 0.5, 436]
      ];
      cutoutPoly(ctx, dorsalPts, sp.shade, { dx: -1.5, dy: 2.0 });
      drawSpikes();
    } else {
      // 5. Ventre clair découpé sur la face avant droite (3/4 profil)
      const bellyPts = [
        [258, 352],
        [294 + wBoost * 0.7, 380],
        [308 + wBoost * 0.8, 436],
        [294 + wBoost * 0.6, 488],
        [258, 508],
        [234, 484],
        [230, 428],
        [238, 376]
      ];
      cutoutPoly(ctx, bellyPts, sp.belly, { dx: -1.5, dy: 2.0 });
    }

    // 6. Patte avant assise avec genou arrondi, griffes ivoire et pied qui tape en chant
    ctx.save();
    ctx.translate(232, 496 - tap);
    ctx.rotate(beat * 0.055);
    cutoutPoly(ctx, [
      [-28, -28], [20, -24], [36, 12], [44, 32],
      [18, 42], [-22, 40], [-36, 14]
    ], isBackView ? sp.shade : sp.body, { dx: 2, dy: 3 });
    if (!isBackView) {
      fillPoly(ctx, ovalPts(-2, -4, 14, 10, 10, -0.2), sp.highlight);
      if (!cfg.hideToes) {
        for (let t = 0; t < 3; t++) {
          fillPoly(ctx, ovalPts(10 + t * 12, 39, 5.2, 4.2, 8, 0), "#fff6df");
        }
      }
    }
    ctx.restore();

    // 7. Petit bras avant sur le ventre / levé en chantant (masqué en vue 3/4 dos)
    if (!isBackView) {
      const armRot = lerp(0.08, -0.18 + Math.sin(sc * 3.8 + idx) * 0.14 * gestF, moveSmooth);
      ctx.save();
      ctx.translate(278, 396);
      ctx.rotate(armRot);
      const armLen = cfg.shortArm ? 34 : 52;
      cutoutPoly(ctx, [
        [-8, -10], [armLen, -6], [armLen + 8, 6],
        [armLen - 4, 16], [-10, 12]
      ], sp.highlight, { dx: 2, dy: 3 });
      ctx.restore();
    }
  }

  // Tête 3/4 profil à mâchoire inférieure articulée ("attache parisienne" papier)
  function drawHingedProfileHead(ctx, sp, anim, voice, cx, cy, cfg) {
    const pitchLift = anim.headPitch * 0.65 - clamp(anim.mouthOpen, 0.0, 1.0) * 0.08;
    const jawRad = clamp(anim.mouthOpen, 0.0, 1.15) * (cfg.maxJawRad || 0.44);
    const snoutW = cfg.snoutW || 72;
    const snoutH = cfg.snoutH || 28;
    const headRx = cfg.headRx || 44;
    const prevAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1.0;

    ctx.save();
    ctx.translate(cx, cy + anim.headPitch * 16);
    ctx.rotate(anim.headTilt + pitchLift);

    const isBackView = Boolean(anim && anim.backView);

    // Intérieur de bouche sombre & langue (fondu progressif, masqué en vue 3/4 dos)
    const mouthFade = isBackView ? 0.0 : smoothstep(0.012, 0.065, jawRad);
    if (mouthFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = prevAlpha * mouthFade;
      fillPoly(ctx, [
        [-6, 0],
        [snoutW * 0.88, -6],
        [snoutW * 0.72, Math.sin(jawRad) * snoutW * 0.85 + 14],
        [-4, 22]
      ], sp.mouthIn);
      const tongueFade = smoothstep(0.06, 0.18, jawRad);
      if (tongueFade > 0.02) {
        const ty = Math.sin(jawRad) * snoutW * 0.35 + 8;
        ctx.globalAlpha = prevAlpha * mouthFade * tongueFade;
        fillPoly(ctx, [
          [12, 16],
          [snoutW * 0.56, ty],
          [snoutW * 0.66, ty + 10],
          [14, 22]
        ], sp.tongue);
      }
      ctx.restore();
    }

    // Mâchoire inférieure qui pivote autour de (0, 8)
    ctx.save();
    ctx.translate(0, 8);
    ctx.rotate(isBackView ? jawRad * 0.35 : jawRad);
    const teethScale = isBackView ? 0.0 : smoothstep(0.05, 0.16, jawRad);
    if (cfg.teeth && teethScale > 0.03) {
      for (let t = 0; t < 3; t++) {
        const tx = 24 + t * (snoutW * 0.22);
        fillPoly(ctx, [[tx - 5, 0], [tx + 5, 0], [tx, -9 * teethScale]], "#fffdf7", { sharp: true });
      }
    }
    cutoutPoly(ctx, [
      [-headRx * 0.52, -4],
      [snoutW * 0.84, -4],
      [snoutW * 0.80, 14],
      [snoutW * 0.35, 22],
      [-headRx * 0.45, 20]
    ], cfg.jawColor || sp.shade, { dx: 2, dy: 3 });
    ctx.restore();

    // Éléments derrière le crâne (collerette / crête / cornes arrière)
    if (cfg.drawBehindHead) {
      cfg.drawBehindHead(ctx, sp, anim);
    }

    // Crâne + museau supérieur articulé
    const upperPts = cfg.upperHeadPts || [
      [-headRx, 14],
      [-headRx * 0.92, -24],
      [-headRx * 0.35, -46],
      [headRx * 0.35, -42],
      [snoutW, -snoutH * 0.45],
      [snoutW * 1.04, 6],
      [snoutW * 0.35, 12],
      [-headRx * 0.4, 16]
    ];
    cutoutPoly(ctx, upperPts, sp.body, { dx: 2, dy: 3 });

    if (isBackView) {
      // Verso crâne papier découpé : ombre occipitale douce, sans yeux ni bouche
      fillPoly(ctx, ovalPts(-headRx * 0.28, -12, headRx * 0.55, headRx * 0.42, 10, -0.2), sp.shade);
    } else {
      if (cfg.teeth && teethScale > 0.03) {
        for (let t = 0; t < 4; t++) {
          const tx = 20 + t * (snoutW * 0.19);
          fillPoly(ctx, [[tx - 5.5, 8], [tx + 5.5, 8], [tx, 8 + 11 * teethScale]], "#fffdf7", { sharp: true });
        }
      }

      // Petite narine / détail devant
      if (cfg.nostril !== false) {
        fillPoly(ctx, ovalPts(snoutW * 0.80, -6, 3.2, 2.2, 8, 0), sp.shade);
      }

      // Décors avant-tête (cornes frontales Tricératops, etc.)
      if (cfg.drawFrontHead) {
        cfg.drawFrontHead(ctx, sp, anim);
      }

      // Fin sourire fermé au repos (fondu fluide à l'ouverture)
      const closedSmileFade = 1.0 - smoothstep(0.015, 0.075, jawRad);
      if (closedSmileFade > 0.02) {
        ctx.save();
        ctx.globalAlpha = prevAlpha * closedSmileFade;
        fillPoly(ctx, [
          [10, 8], [snoutW * 0.80, 5.5], [snoutW * 0.78, 8.5], [10, 10.5]
        ], sp.eye);
        ctx.restore();
      }

      // Petit œil noir rond expressif (style album découpé)
      drawPaperDotEye(ctx, cfg.eyeX || 6, cfg.eyeY || -18, cfg.eyeR || 7.5, sp, anim, voice);

      // Effet visuel de rugissement papier découpé (ondes sonores & rayons de souffle jaillissant de la gueule)
      const rEnv = clamp(anim ? (anim.roarEnv || 0.0) : 0.0, 0.0, 1.0);
      if (rEnv > 0.03) {
        const scR = anim.singClock || 0.0;
        const mouthX = snoutW * 1.06;
        const mouthY = 8 + Math.sin(jawRad) * snoutW * 0.25;
        ctx.save();
        ctx.translate(mouthX, mouthY);
        for (let w = 0; w < 3; w++) {
          const waveLife = (scR * 2.6 + w * 0.33) % 1.0;
          const dist = 12 + waveLife * 62;
          const halfSpan = (14 + waveLife * 30) * (0.65 + 0.35 * rEnv);
          const thick = (7.5 - waveLife * 4.0) * rEnv;
          const wAlpha = Math.sin(waveLife * Math.PI) * rEnv * 0.92;
          if (wAlpha > 0.03 && thick > 1.2) {
            ctx.save();
            ctx.globalAlpha = prevAlpha * wAlpha;
            const col = w === 0 ? "#fde047" : (w === 1 ? "#fb923c" : "#fff7d6");
            // Arc papier découpé en croissant net (zéro stroke)
            fillPoly(ctx, [
              [dist - thick * 0.4, -halfSpan],
              [dist + thick * 1.1, -halfSpan * 0.45],
              [dist + thick * 1.5, 0],
              [dist + thick * 1.1, halfSpan * 0.45],
              [dist - thick * 0.4, halfSpan],
              [dist - thick * 0.9, halfSpan * 0.42],
              [dist + thick * 0.2, 0],
              [dist - thick * 0.9, -halfSpan * 0.42]
            ], col, { sharp: true });
            ctx.restore();
          }
        }
        // Petits éclats radiaux autour du souffle
        for (let r = 0; r < 4; r++) {
          const ang = -0.68 + r * 0.45 + Math.sin(scR * 12.0 + r) * 0.06;
          const rDist = 20 + ((scR * 3.1 + r * 0.25) % 1.0) * 52;
          const rLen = (14 + (r % 2) * 8) * rEnv;
          ctx.save();
          ctx.rotate(ang);
          ctx.globalAlpha = prevAlpha * rEnv * 0.85;
          fillPoly(ctx, [
            [rDist, -3.5 * rEnv],
            [rDist + rLen, 0],
            [rDist, 3.5 * rEnv]
          ], r % 2 === 0 ? "#fef08a" : "#fdba74", { sharp: true });
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // Coiffe attachée au crâne (suit le mouvement et la marionnette MLS)
    if (anim && (anim.hatProgress > 0.002 || (anim.exitingHatStyle && anim.exitingHatExit > 0.002 && anim.exitingHatExit < 0.999))) {
      drawChoirHeadgear(
        ctx,
        cfg.hatX !== undefined ? cfg.hatX : -6,
        cfg.hatY !== undefined ? cfg.hatY : -36,
        cfg.hatScale !== undefined ? cfg.hatScale : 0.88,
        cfg.hatRot !== undefined ? cfg.hatRot : -0.18,
        anim
      );
    }

    ctx.restore();
  }

  // ==================== DESSIN DES 7 PERSONNAGES + 8E OPTIONNEL ====================

  function drawDiplodocus(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.30, env);
    const gestF = computeGestFactor(anim);
    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "long", tailTipY: -86 });

    // Taches olive papier découpé sur la hanche
    fillPoly(ctx, ovalPts(208, 418, 12, 16, 10, 0.2), sp.shade);
    fillPoly(ctx, ovalPts(224, 384, 9, 12, 10, 0.1), sp.shade);

    // Très long cou gracieux en S montant haut comme Vue 1 & Vue 2
    const neckSway = (Math.sin(sc * 2.1 + idx) * 8.0 * (0.22 + 0.78 * gestF) + anim.onsetKick * 5.0) * moveSmooth;
    const hx = 286 + neckSway;
    const hy = 92 + anim.headPitch * 14;
    cutoutPoly(ctx, [
      [222, 368],
      [230, 260],
      [hx - 32, 186],
      [hx - 24, hy + 16],
      [hx + 16, hy + 10],
      [hx + 14, 186],
      [278 + neckSway * 0.45, 258],
      [284, 368]
    ], sp.body, { dx: 2, dy: 3 });

    // Taches rondes olive le long du cou
    fillPoly(ctx, ovalPts(248 + neckSway * 0.3, 278, 8, 11, 10, 0.15), sp.shade);
    fillPoly(ctx, ovalPts(262 + neckSway * 0.65, 196, 7, 10, 10, 0.2), sp.shade);

    // Petite tête douce de Diplodocus
    drawHingedProfileHead(ctx, sp, anim, voice, hx + 6, hy, {
      headRx: 34,
      snoutW: 54,
      snoutH: 22,
      maxJawRad: 0.38,
      jawColor: sp.belly,
      eyeX: 10,
      eyeY: -15,
      eyeR: 7.0,
      hatX: -8,
      hatY: -36,
      hatScale: 0.78,
      hatRot: -0.18
    });
  }

  function drawTriceratops(ctx, sp, anim, voice, idx) {
    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "long", tailTipY: -46, wideBody: true });

    // Cou court épais
    cutoutPoly(ctx, [[216, 355], [222, 272], [296, 272], [298, 358]], sp.body, { dx: 2, dy: 2 });

    drawHingedProfileHead(ctx, sp, anim, voice, 272, 248, {
      headRx: 48,
      snoutW: 74,
      snoutH: 32,
      maxJawRad: 0.40,
      eyeX: 14,
      eyeY: -18,
      eyeR: 7.6,
      hatX: -14,
      hatY: -40,
      hatScale: 0.94,
      hatRot: -0.22,
      drawBehindHead(c, spec) {
        // Large collerette festonnée découpée aux ciseaux
        const frillPts = [];
        for (let i = 0; i <= 10; i++) {
          const ang = lerp(-Math.PI * 1.08, -Math.PI * 0.26, i / 10);
          const rad = i % 2 === 0 ? 104 : 88;
          frillPts.push([-14 + Math.cos(ang) * rad, 4 + Math.sin(ang) * rad]);
        }
        frillPts.push([12, 24], [-48, 38]);
        cutoutPoly(c, frillPts, spec.shade, { dx: 3, dy: 4 }, { sharp: true });
        const inner = [];
        for (let i = 0; i <= 8; i++) {
          const ang = lerp(-Math.PI * 1.0, -Math.PI * 0.32, i / 8);
          const rad = i % 2 === 0 ? 80 : 68;
          inner.push([-14 + Math.cos(ang) * rad, 4 + Math.sin(ang) * rad]);
        }
        inner.push([4, 18], [-36, 26]);
        fillPoly(c, inner, spec.accentAlt, { sharp: true });
      },
      drawFrontHead(c, spec) {
        // 2 cornes frontales ivoire + corne nasale nettes
        cutoutPoly(c, [[-6, -34], [48, -90], [18, -24]], spec.accent, { dx: 2, dy: 2 }, { sharp: true });
        cutoutPoly(c, [[16, -28], [64, -78], [34, -16]], spec.accent, { dx: 2, dy: 2 }, { sharp: true });
        cutoutPoly(c, [[52, -12], [78, -46], [70, -4]], spec.accent, { dx: 1.5, dy: 2 }, { sharp: true });
      }
    });
  }

  function drawTRex(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    // Pointes dorsales triangulaires bleu ciel le long du dos & de la queue (exact style Vue 3)
    drawProfileSeatedBody(ctx, sp, anim, idx, {
      tailType: "long",
      tailTipY: -54,
      shortArm: true,
      backSpikes: [
        { x: 186, y: 404, rot: -1.15, h: 25, w: 13 },
        { x: 182, y: 444, rot: -1.35, h: 23, w: 12 },
        { x: 196, y: 368, rot: -0.90, h: 27, w: 14 },
        { x: 218, y: 334, rot: -0.65, h: 25, w: 13 }
      ]
    });

    // Cou musclé
    const gestF = computeGestFactor(anim);
    const lean = Math.sin(sc * 2.4 + idx) * 3.5 * smoothstep(0.0, 0.30, env) * (0.20 + 0.80 * gestF);
    cutoutPoly(ctx, [
      [212, 358], [220, 256], [286 + lean, 256], [292, 362]
    ], sp.body, { dx: 2, dy: 3 });

    // Pointes bleues sur la nuque
    fillPoly(ctx, [[222, 284], [196, 272], [222, 304]], sp.accent, { sharp: true });
    fillPoly(ctx, [[220, 318], [192, 308], [220, 338]], sp.accent, { sharp: true });

    // Grosse tête expressive à crocs triangulaires nets (Vue 3)
    drawHingedProfileHead(ctx, sp, anim, voice, 266 + lean, 228, {
      headRx: 48,
      snoutW: 86,
      snoutH: 36,
      maxJawRad: 0.50,
      teeth: true,
      eyeX: 12,
      eyeY: -20,
      eyeR: 8.2,
      hatX: -8,
      hatY: -38,
      hatScale: 0.96,
      hatRot: -0.16,
      drawBehindHead(c, spec) {
        fillPoly(c, [[-34, -34], [-60, -52], [-24, -18]], spec.accent, { sharp: true });
        fillPoly(c, [[-14, -44], [-36, -66], [-2, -40]], spec.accent, { sharp: true });
      }
    });
  }

  // Alien fidèle à Vue 1 & Vue 3 : bleu glacier, 3 antennes lumineuses, joues rosées, yeux en amande
  function drawAlien(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const active = Boolean(voice && voice.active);
    const moveSmooth = smoothstep(0.0, 0.30, env);
    const gestF = computeGestFactor(anim);

    // Ombre au sol sur le coussin
    fillPoly(ctx, ovalPts(256, 540, 66, 14, 10, 0), "rgba(10, 8, 24, 0.24)");

    const hoverY = (Math.sin(sc * 2.4) * 3.0 * (0.25 + 0.75 * gestF) - 7.5) * moveSmooth;

    ctx.save();
    ctx.translate(0, hoverY);

    // Petites jambes assises / flottantes bleu clair doux
    for (let s = -1; s <= 1; s += 2) {
      const footTap = s < 0 ? Math.abs(Math.sin(sc * Math.PI * 2.4)) * 6.0 * smoothstep(0.08, 0.42, env) : 0.0;
      cutoutPoly(ctx, [
        [256 + s * 14, 462],
        [256 + s * 40, 466],
        [256 + s * 44, 518 - footTap],
        [256 + s * 18, 520 - footTap]
      ], sp.shade, { dx: 2, dy: 3 });
      fillPoly(ctx, ovalPts(256 + s * 32, 522 - footTap, 16, 9, 10, 0), sp.body);
    }

    // Corps fin en goutte allongée bleu glacé
    cutoutPoly(ctx, [
      [256, 312],
      [292, 342],
      [302, 422],
      [286, 482],
      [256, 492],
      [226, 482],
      [210, 422],
      [220, 342]
    ], sp.body, { dx: 2, dy: 3 });
    const isBackView = Boolean(anim && anim.backView);
    if (isBackView) {
      fillPoly(ctx, ovalPts(256, 412, 28, 56, 12, 0), sp.shade);
    } else {
      fillPoly(ctx, ovalPts(256, 410, 26, 54, 12, 0), sp.belly);
    }

    // Petits bras fins qui dirigent pendant le chant (gesticulation sélective)
    for (let s = -1; s <= 1; s += 2) {
      const targetArmRot = s * (-0.36 - env * 0.18 * gestF + Math.sin(sc * 4.0 + (s > 0 ? 1.2 : 0)) * (0.22 * env * gestF));
      const armRot = lerp(s * 0.22, targetArmRot, moveSmooth);
      ctx.save();
      ctx.translate(256 + s * 36, 356);
      ctx.rotate(armRot);
      cutoutPoly(ctx, [
        [0, -7], [s * 54, -4], [s * 58, 7], [0, 8]
      ], sp.highlight, { dx: 1.5, dy: 2.5 });
      fillPoly(ctx, ovalPts(s * 58, 2, 10, 8, 8, 0), sp.accent);
      ctx.restore();
    }

    // Cou fin
    fillPoly(ctx, [[242, 282], [270, 282], [274, 334], [238, 334]], sp.shade);

    // Tête goutte-ovale + 3 ANTENNES COURBÉES & ORBES LUMINEUSES (Vue 3)
    ctx.save();
    ctx.translate(256, 208 + anim.headPitch * 16);
    ctx.rotate(anim.headTilt * 1.15);

    const antSpecs = [
      { bx: -42, by: -66, baseAng: -0.46, len: 56, factor: 1.0 },
      { bx: 0, by: -80, baseAng: 0.0, len: 62, factor: -0.7 },
      { bx: 42, by: -66, baseAng: 0.46, len: 56, factor: -1.0 }
    ];
    for (let a = 0; a < antSpecs.length; a++) {
      const ant = antSpecs[a];
      ctx.save();
      ctx.translate(ant.bx, ant.by);
      ctx.rotate(ant.baseAng + anim.antennaAngle * ant.factor);
      cutoutPoly(ctx, [[-3.8, 4], [3.8, 4], [2.4, -ant.len], [-2.4, -ant.len]], sp.shade, { dx: 1.5, dy: 2 });
      const orbR = 12.0 + env * 3.0;
      if (typeof ctx.createRadialGradient === "function") {
        const g = ctx.createRadialGradient(0, -ant.len - 4, 2, 0, -ant.len - 4, orbR * 2.1);
        g.addColorStop(0, "rgba(255, 248, 196, 0.65)");
        g.addColorStop(1, "rgba(255, 248, 196, 0.0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -ant.len - 4, orbR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      cutoutPoly(ctx, ovalPts(0, -ant.len - 4, orbR, orbR, 12, 0), "#fff9d6", { dx: 1.5, dy: 2 });
      fillPoly(ctx, ovalPts(-3, -ant.len - 7, orbR * 0.38, orbR * 0.38, 8, 0), "#ffffff");
      ctx.restore();
    }

    const headPts = [
      [0, -86],
      [48, -76],
      [78, -42],
      [82, 4],
      [60, 48],
      [26, 76],
      [0, 82],
      [-26, 76],
      [-60, 48],
      [-82, 4],
      [-78, -42],
      [-48, -76]
    ];
    cutoutPoly(ctx, headPts, sp.body, { dx: 3, dy: 4 });
    if (isBackView) {
      // Verso crâne Alien : galbe dorsal doux + arête nuque, sans yeux ni bouche
      fillPoly(ctx, ovalPts(0, 6, 48, 52, 12, 0), sp.shade);
      fillPoly(ctx, ovalPts(-12, -42, 26, 14, 12, -0.25), sp.highlight);
    } else {
      fillPoly(ctx, ovalPts(-14, -46, 30, 18, 12, -0.3), sp.highlight);

      // Joues rosées douces (visibles même au repos comme Vue 3)
      ctx.save();
      ctx.globalAlpha = clamp(0.26 + env * 0.28, 0.22, 0.56);
      fillPoly(ctx, ovalPts(-48, 28, 14, 8, 10, 0), "#f472b6");
      fillPoly(ctx, ovalPts(48, 28, 14, 8, 10, 0), "#f472b6");
      ctx.restore();

      drawAlienAlmondEye(ctx, -36, -6, 26, 19, 0.32, sp, anim, voice);
      drawAlienAlmondEye(ctx, 36, -6, 26, 19, -0.32, sp, anim, voice);

      drawFrontPaperMouth(ctx, 0, 48, 22, 22, sp, anim);
    }

    if (anim && (anim.hatProgress > 0.002 || (anim.exitingHatStyle && anim.exitingHatExit > 0.002 && anim.exitingHatExit < 0.999))) {
      drawChoirHeadgear(ctx, 2, -76, 1.02, 0.14, anim);
    }

    ctx.restore();
    ctx.restore();
  }

  function drawParasaurolophus(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    drawProfileSeatedBody(ctx, sp, anim, idx, {
      tailType: "long",
      tailTipY: -58,
      backSpikes: [
        { x: 192, y: 382, rot: -1.0, h: 20, w: 11 },
        { x: 206, y: 348, rot: -0.75, h: 22, w: 12 }
      ]
    });

    // Cou élancé incliné vers l'avant
    const gestF = computeGestFactor(anim);
    const sway = Math.sin(sc * 2.2 + idx) * 5.5 * smoothstep(0.0, 0.30, env) * (0.20 + 0.80 * gestF);
    const hx = 274 + sway;
    const hy = 178 + anim.headPitch * 14;
    cutoutPoly(ctx, [
      [226, 366], [234, 260], [hx - 20, hy + 18], [hx + 18, hy + 12],
      [284, 266], [290, 368]
    ], sp.body, { dx: 2, dy: 3 });

    fillPoly(ctx, [[234, 288], [210, 280], [232, 308]], sp.accent, { sharp: true });
    fillPoly(ctx, [[232, 322], [208, 316], [230, 340]], sp.accentAlt, { sharp: true });

    drawHingedProfileHead(ctx, sp, anim, voice, hx + 4, hy, {
      headRx: 38,
      snoutW: 68,
      snoutH: 24,
      maxJawRad: 0.42,
      eyeX: 12,
      eyeY: -16,
      eyeR: 7.4,
      hatX: -4,
      hatY: -36,
      hatScale: 0.85,
      hatRot: -0.12,
      drawBehindHead(c, spec) {
        cutoutPoly(c, [
          [-8, -32], [-104, -80], [-110, -56], [-24, -4]
        ], spec.accent, { dx: 2, dy: 3 });
        fillPoly(c, [[-14, -26], [-92, -68], [-94, -56], [-20, -14]], spec.accentAlt);
      }
    });
  }

  // Stégosaure quadrupède trapu & mignon assis sur le coussin (fidèle à Vue 1 & Vue 3)
  function drawStegosaure(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveEnv = clamp(Math.max(env, (anim.transitionMotion || 0.0) * 0.85), 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.30, moveEnv);
    const gestF = computeGestFactor(anim);
    const tailWag = Math.sin(sc * 2.6 + idx) * (0.08 * moveSmooth) * (0.16 + 0.84 * gestF);
    const tap = Math.abs(Math.sin(sc * Math.PI * 1.4 + idx)) * (3.0 + (anim.transitionMotion || 0.0) * 5.0) * smoothstep(0.06, 0.40, moveEnv) * (0.12 + 0.88 * gestF);

    fillPoly(ctx, ovalPts(246, 540, 102, 16, 12, 0), "rgba(10, 8, 24, 0.24)");

    // Queue basse à piquants
    ctx.save();
    ctx.translate(182, 488);
    ctx.rotate(tailWag);
    fillPoly(ctx, [[0, -18], [-64, -12], [-96, -24], [-74, 8], [-34, 18], [0, 20]], sp.shade);
    fillPoly(ctx, [[-56, -16], [-66, -42], [-42, -18]], sp.accent, { sharp: true });
    fillPoly(ctx, [[-76, -20], [-88, -46], [-64, -22]], sp.accentAlt, { sharp: true });
    ctx.restore();

    // Grandes plaques dorsales en losange ambre & corail le long du dos bombé (Vue 3)
    const plates = [
      { x: 186, y: 446, rot: -0.65, h: 34, w: 18 },
      { x: 214, y: 416, rot: -0.35, h: 46, w: 22 },
      { x: 248, y: 404, rot: -0.05, h: 50, w: 23 },
      { x: 282, y: 414, rot: 0.25, h: 42, w: 19 }
    ];
    for (let i = 0; i < plates.length; i++) {
      const pl = plates[i];
      const wob = Math.sin(sc * 3.4 + i) * 0.035 * moveSmooth * (0.2 + 0.8 * gestF);
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.rotate(pl.rot + wob);
      const col = i % 2 === 0 ? sp.accent : sp.accentAlt;
      cutoutPoly(ctx, [[-pl.w * 0.65, 8], [-pl.w * 0.9, -pl.h * 0.45], [0, -pl.h], [pl.w * 0.9, -pl.h * 0.45], [pl.w * 0.65, 8]], col, { dx: 1.5, dy: 2 }, { sharp: true });
      ctx.restore();
    }

    // Pattes arrière en retrait
    fillPoly(ctx, [[192, 480], [224, 480], [228, 534], [190, 534]], sp.shade);
    fillPoly(ctx, [[276, 484], [306, 484], [308, 534], [274, 534]], sp.shade);

    // Corps quadrupède bombé et bas (y = 400..512)
    cutoutPoly(ctx, [
      [172, 476],
      [188, 430],
      [226, 404],
      [272, 404],
      [310, 428],
      [320, 472],
      [296, 504],
      [204, 504]
    ], sp.body, { dx: 3, dy: 4 });

    // Ventre clair + taches corail/ambre sur le flanc (Vue 3)
    cutoutPoly(ctx, [
      [204, 488], [238, 470], [286, 468], [308, 484], [292, 504], [216, 504]
    ], sp.belly, { dx: -1, dy: 2 });
    fillPoly(ctx, ovalPts(234, 444, 13, 9, 10, -0.2), sp.accentAlt);
    fillPoly(ctx, ovalPts(264, 438, 11, 8, 10, 0.15), sp.accent);

    // Pattes avant trapues avec griffes ivoire
    for (let l = 0; l < 2; l++) {
      const lx = l === 0 ? 212 : 284;
      const ly = l === 1 ? 506 - tap : 506;
      cutoutPoly(ctx, [[lx - 18, ly - 24], [lx + 18, ly - 24], [lx + 22, ly + 26], [lx - 20, ly + 26]], sp.highlight, { dx: 2, dy: 3 });
      for (let t = 0; t < 3; t++) {
        fillPoly(ctx, ovalPts(lx - 8 + t * 9, ly + 24, 4.5, 3.6, 8, 0), "#fff6df");
      }
    }

    // Petite tête joyeuse relevée vers la droite
    drawHingedProfileHead(ctx, sp, anim, voice, 326, 412, {
      headRx: 36,
      snoutW: 54,
      snoutH: 22,
      maxJawRad: 0.40,
      eyeX: 10,
      eyeY: -13,
      eyeR: 7.2,
      hatX: -4,
      hatY: -34,
      hatScale: 0.78,
      hatRot: -0.16
    });
  }

  // Ankylosaure tout petit & trapu quadrupède à carapace hérissée (Vue 1 & Vue 2)
  function drawAnkylosaure(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveEnv = clamp(Math.max(env, (anim.transitionMotion || 0.0) * 0.9), 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.30, moveEnv);
    const gestF = computeGestFactor(anim);
    const tailWag = Math.sin(sc * 2.8 + idx) * (0.09 * moveSmooth) * (0.16 + 0.84 * gestF);
    const tap = Math.abs(Math.sin(sc * Math.PI * 1.4 + idx)) * (2.8 + (anim.transitionMotion || 0.0) * 6.5) * smoothstep(0.05, 0.38, moveEnv) * (0.12 + 0.88 * gestF);

    fillPoly(ctx, ovalPts(246, 540, 98, 14, 12, 0), "rgba(10, 8, 24, 0.24)");

    // Queue à massue bleu ciel
    ctx.save();
    ctx.translate(182, 492);
    ctx.rotate(tailWag);
    fillPoly(ctx, [[0, -14], [-64, -10], [-88, -18], [-82, 4], [-46, 12], [0, 14]], sp.shade);
    cutoutPoly(ctx, ovalPts(-90, -10, 20, 15, 10, -0.2), sp.accent, { dx: 2, dy: 2 });
    fillPoly(ctx, ovalPts(-94, -14, 9, 7, 8, -0.2), sp.accentAlt);
    ctx.restore();

    // Pattes arrière
    fillPoly(ctx, [[194, 488], [224, 488], [226, 535], [192, 535]], sp.shade);
    fillPoly(ctx, [[274, 488], [304, 488], [306, 535], [272, 535]], sp.shade);

    // Corps rose pastel trapu + dôme carapace bleu glacé
    cutoutPoly(ctx, [
      [174, 486],
      [190, 444],
      [230, 424],
      [274, 424],
      [308, 444],
      [316, 484],
      [294, 512],
      [204, 512]
    ], sp.body, { dx: 3, dy: 4 });

    cutoutPoly(ctx, [
      [182, 466], [202, 426], [250, 412], [296, 428], [308, 464], [250, 474]
    ], sp.accent, { dx: 2, dy: 3 });

    // Petits piquants crème sur la carapace
    const shellSpikes = [[206, 428], [234, 416], [264, 418], [290, 434]];
    for (let i = 0; i < shellSpikes.length; i++) {
      const sk = shellSpikes[i];
      fillPoly(ctx, [[sk[0] - 10, sk[1] + 4], [sk[0], sk[1] - 18], [sk[0] + 10, sk[1] + 4]], sp.accentAlt, { sharp: true });
    }

    // Pattes avant trapues
    for (let l = 0; l < 2; l++) {
      const lx = l === 0 ? 212 : 282;
      const ly = l === 1 ? 512 - tap : 512;
      cutoutPoly(ctx, [[lx - 16, ly - 20], [lx + 16, ly - 20], [lx + 19, ly + 22], [lx - 18, ly + 22]], sp.highlight, { dx: 2, dy: 3 });
    }

    drawHingedProfileHead(ctx, sp, anim, voice, 326, 440, {
      headRx: 36,
      snoutW: 52,
      snoutH: 22,
      maxJawRad: 0.38,
      eyeX: 10,
      eyeY: -12,
      eyeR: 7.4,
      hatX: -4,
      hatY: -32,
      hatScale: 0.76,
      hatRot: -0.16,
      drawBehindHead(c, spec) {
        cutoutPoly(c, [[-22, -28], [-48, -46], [-16, -14]], spec.accent, { dx: 2, dy: 2 }, { sharp: true });
        cutoutPoly(c, [[-28, -6], [-52, -10], [-24, 10]], spec.accentAlt, { dx: 2, dy: 2 }, { sharp: true });
      }
    });
  }

  function drawPterodactyle(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveEnv = clamp(Math.max(env, anim.transitionMotion || 0.0), 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.25, moveEnv);
    const gestF = computeGestFactor(anim);
    // Grande aile découpée en papier dans le dos (style frame_00800.png)
    const wingBeatFreq = (anim.transitionMotion || 0.0) > 0.02 ? 12.0 : 3.2;
    const wingLift = Math.sin(sc * wingBeatFreq) * ((0.09 + (anim.transitionMotion || 0.0) * 0.28) * moveSmooth * (0.18 + 0.82 * gestF));
    ctx.save();
    ctx.translate(210, 382);
    ctx.rotate(-0.18 - wingLift);
    cutoutPoly(ctx, [
      [0, -16], [-132, -96], [-116, -24], [-72, 16], [-12, 34]
    ], sp.shade, { dx: 2, dy: 3 });
    ctx.restore();

    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "short", tailTipY: -18 });
    cutoutPoly(ctx, [[226, 360], [234, 264], [282, 268], [286, 362]], sp.body, { dx: 2, dy: 3 });

    drawHingedProfileHead(ctx, sp, anim, voice, 264, 240, {
      headRx: 36,
      snoutW: 78,
      snoutH: 20,
      maxJawRad: 0.40,
      jawColor: "#f3c95b",
      eyeX: 8,
      eyeY: -16,
      eyeR: 7.2,
      hatX: 2,
      hatY: -36,
      hatScale: 0.82,
      hatRot: -0.14,
      drawBehindHead(c, spec, aState) {
        cutoutPoly(c, [[-12, -32], [-74, -64], [-22, -6]], spec.shade, { dx: 2, dy: 2 });
        if (!aState || aState.hatProgress < 0.08) {
          // Petit chapeau pointu rayé si le bonnet de Noël n'est pas porté
          cutoutPoly(c, [[-18, -36], [4, -76], [24, -34]], spec.accent, { dx: 1.5, dy: 2 });
          fillPoly(c, [[-8, -50], [4, -72], [14, -48]], spec.accentAlt);
        }
      }
    });
  }

  function drawVelociraptor(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const gestF = computeGestFactor(anim);
    drawProfileSeatedBody(ctx, sp, anim, idx, {
      tailType: "long",
      tailTipY: -78,
      backSpikes: [
        { x: 190, y: 396, rot: -1.10, h: 22, w: 10 },
        { x: 204, y: 358, rot: -0.82, h: 24, w: 11 }
      ]
    });

    const lean = Math.sin(sc * 2.8 + idx) * 4.5 * smoothstep(0.0, 0.30, env) * (0.20 + 0.80 * gestF);
    const hx = 278 + lean;
    const hy = 204 + anim.headPitch * 14;
    cutoutPoly(ctx, [
      [226, 364], [234, 272], [hx - 20, hy + 18], [hx + 16, hy + 14],
      [284, 276], [290, 366]
    ], sp.body, { dx: 2, dy: 3 });

    // Rayures tigrées papier découpé sur le cou
    fillPoly(ctx, [[236, 316], [268, 308], [266, 322], [234, 330]], sp.shade);
    fillPoly(ctx, [[242, 274], [274, 266], [272, 280], [240, 288]], sp.shade);

    drawHingedProfileHead(ctx, sp, anim, voice, hx + 6, hy, {
      headRx: 38,
      snoutW: 82,
      snoutH: 24,
      maxJawRad: 0.44,
      teeth: true,
      eyeX: 10,
      eyeY: -16,
      eyeR: 7.4,
      hatX: -6,
      hatY: -36,
      hatScale: 0.84,
      hatRot: -0.16,
      drawBehindHead(c, spec) {
        // Panache de plumes safran & corail derrière le crâne
        cutoutPoly(c, [[-12, -32], [-66, -78], [-32, -22]], spec.accent, { dx: 2, dy: 2 }, { sharp: true });
        cutoutPoly(c, [[-22, -20], [-82, -52], [-34, -4]], spec.accentAlt, { dx: 2, dy: 2 }, { sharp: true });
        cutoutPoly(c, [[-26, -6], [-72, -22], [-28, 12]], spec.accent, { dx: 1.5, dy: 2 }, { sharp: true });
      }
    });
  }

  function drawSpinosaurus(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const gestF = computeGestFactor(anim);

    // Grande voile dorsale papier découpé en éventail rayé derrière le dos
    const sailWob = Math.sin(sc * 2.2 + idx) * 0.03 * smoothstep(0.0, 0.30, env) * (0.2 + 0.8 * gestF);
    ctx.save();
    ctx.translate(216, 408);
    ctx.rotate(sailWob);
    cutoutPoly(ctx, [
      [-14, 78], [-64, 38], [-92, -36], [-62, -108], [-10, -138], [32, -96], [28, 12]
    ], sp.accent, { dx: 3, dy: 4 });
    cutoutPoly(ctx, [
      [-10, 56], [-48, 22], [-66, -34], [-44, -84], [-4, -106], [22, -74], [20, 8]
    ], sp.accentAlt, { dx: 1.5, dy: 2 });
    fillPoly(ctx, [[-10, 34], [-34, 8], [-44, -36], [-26, -72], [4, -76], [16, -42]], sp.shade);
    ctx.restore();

    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "long", tailTipY: -64, wideBody: true });

    const lean = Math.sin(sc * 2.3 + idx) * 4.0 * smoothstep(0.0, 0.30, env) * (0.20 + 0.80 * gestF);
    const hx = 272 + lean;
    const hy = 218 + anim.headPitch * 14;
    cutoutPoly(ctx, [
      [220, 360], [228, 268], [hx - 24, hy + 16], [hx + 18, hy + 12],
      [288, 272], [292, 364]
    ], sp.body, { dx: 2, dy: 3 });

    drawHingedProfileHead(ctx, sp, anim, voice, hx + 4, hy, {
      headRx: 40,
      snoutW: 92,
      snoutH: 25,
      maxJawRad: 0.42,
      teeth: true,
      eyeX: 12,
      eyeY: -16,
      eyeR: 7.4,
      hatX: -8,
      hatY: -36,
      hatScale: 0.88,
      hatRot: -0.15,
      drawBehindHead(c, spec) {
        cutoutPoly(c, [[-10, -34], [-48, -68], [-22, -16]], spec.accent, { dx: 2, dy: 2 }, { sharp: true });
      }
    });
  }

  function drawPachycephalosaure(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const gestF = computeGestFactor(anim);
    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "long", tailTipY: -44, wideBody: true });

    const lean = Math.sin(sc * 2.5 + idx) * 3.5 * smoothstep(0.0, 0.30, env) * (0.20 + 0.80 * gestF);
    cutoutPoly(ctx, [
      [220, 362], [228, 274], [286 + lean, 274], [292, 364]
    ], sp.body, { dx: 2, dy: 3 });

    drawHingedProfileHead(ctx, sp, anim, voice, 268 + lean, 244, {
      headRx: 46,
      snoutW: 58,
      snoutH: 26,
      maxJawRad: 0.38,
      eyeX: 12,
      eyeY: -12,
      eyeR: 7.6,
      hatX: -4,
      hatY: -54,
      hatScale: 0.88,
      hatRot: -0.14,
      drawBehindHead(c, spec) {
        // Couronne de petites cornes papier découpé à la base du dôme
        const spikes = [[-36, -24], [-46, -6], [-42, 12], [-18, -38]];
        for (let k = 0; k < spikes.length; k++) {
          const sk = spikes[k];
          fillPoly(c, [[sk[0] + 10, sk[1] + 6], [sk[0] - 18, sk[1] - 10], [sk[0] + 12, sk[1] - 8]], spec.accentAlt, { sharp: true });
        }
      },
      drawFrontHead(c, spec) {
        // Gros dôme osseux doré bombé au sommet du crâne
        cutoutPoly(c, [
          [-34, -22], [-22, -52], [4, -64], [30, -52], [42, -24], [14, -14], [-14, -14]
        ], spec.accent, { dx: 2, dy: 3 });
        fillPoly(c, ovalPts(2, -40, 20, 11, 10, -0.1), "#fff6c4");
      }
    });
  }

  function drawBrachiosaure(ctx, sp, anim, voice, idx) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const moveSmooth = smoothstep(0.0, 0.30, env);
    const gestF = computeGestFactor(anim);
    drawProfileSeatedBody(ctx, sp, anim, idx, { tailType: "long", tailTipY: -72 });

    fillPoly(ctx, ovalPts(214, 412, 13, 16, 10, 0.2), sp.accent);
    fillPoly(ctx, ovalPts(234, 378, 9, 11, 10, -0.1), sp.accentAlt);

    const neckSway = (Math.sin(sc * 2.0 + idx) * 7.5 * (0.22 + 0.78 * gestF) + anim.onsetKick * 4.5) * moveSmooth;
    const hx = 282 + neckSway;
    const hy = 104 + anim.headPitch * 14;
    cutoutPoly(ctx, [
      [220, 368],
      [228, 266],
      [hx - 30, 194],
      [hx - 22, hy + 18],
      [hx + 18, hy + 12],
      [hx + 16, 194],
      [280 + neckSway * 0.45, 264],
      [288, 368]
    ], sp.body, { dx: 2, dy: 3 });

    fillPoly(ctx, ovalPts(248 + neckSway * 0.3, 280, 8, 12, 10, 0.12), sp.accent);
    fillPoly(ctx, ovalPts(262 + neckSway * 0.65, 202, 7, 10, 10, 0.18), sp.accentAlt);

    drawHingedProfileHead(ctx, sp, anim, voice, hx + 6, hy, {
      headRx: 36,
      snoutW: 56,
      snoutH: 22,
      maxJawRad: 0.38,
      bellyColor: sp.belly,
      eyeX: 12,
      eyeY: -13,
      eyeR: 7.0,
      hatX: -6,
      hatY: -44,
      hatScale: 0.78,
      hatRot: -0.16,
      drawFrontHead(c, spec) {
        // Crête nasale caractéristique du Brachiosaure
        cutoutPoly(c, [[-12, -24], [6, -50], [28, -40], [34, -16], [10, -16]], spec.highlight, { dx: 1.5, dy: 2 });
        fillPoly(c, ovalPts(10, -34, 9, 6, 8, -0.2), spec.accent);
      }
    });
  }

  // Paire de mailloches bois & feutre du carillonneur (ZERO ctx.stroke)
  function drawCarillonMallets(ctx, sp, anim, carillonVoice) {
    const active = Boolean(carillonVoice && carillonVoice.active);
    const barIdx = active ? clamp(Number(carillonVoice.barIndex) || 0, 0, 7) : 3;
    const rawBarList = active && Array.isArray(carillonVoice && carillonVoice.barIndices) && carillonVoice.barIndices.length > 0
      ? carillonVoice.barIndices
      : [barIdx];
    const barMin = clamp(Math.min(...rawBarList), 0, 7);
    const barMax = clamp(Math.max(...rawBarList), 0, 7);
    const isChord = active && (
      rawBarList.length >= 2 ||
      (Array.isArray(carillonVoice && carillonVoice.midis) && carillonVoice.midis.length >= 2) ||
      Boolean(anim && anim.carillonChord)
    );
    const hand = active ? (Number(carillonVoice.malletHand) || 0) % 2 : 0;
    const prog = active ? clamp(Number(carillonVoice.noteProgress) || 0.0, 0.0, 1.0) : 1.0;
    const env = clamp(anim ? anim.singEnv : 0.0, 0.0, 1.0);
    const kick = clamp(anim ? (anim.onsetKick || 0.0) : 0.0, 0.0, 1.5);
    const strikeImp = clamp(anim ? (anim.carillonStrikePulse || 0.0) : 0.0, 0.0, 1.15);
    const dir = sp.facing === -1 ? -1 : 1;

    ctx.save();
    if (sp.facing === -1) {
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
      ctx.translate(-256, 0);
    }

    const baseStrikeCurve = active ? Math.max(Math.sin(Math.min(1.0, prog * 1.85) * Math.PI), strikeImp * 0.92) : 0.0;

    for (let m = 0; m < 2; m++) {
      const mBar = isChord ? (m === 0 ? barMin : barMax) : barIdx;
      const reachOffset = (mBar - 3.5) * 5.2;
      const isStriking = active && (isChord || m === hand);
      const chordPhase = isChord ? (m === 0 ? baseStrikeCurve : Math.sin(Math.min(1.0, Math.max(0.0, (prog - 0.05) * 1.85)) * Math.PI)) : baseStrikeCurve;
      const strikeCurve = isStriking ? Math.max(chordPhase, strikeImp * (m === hand ? 0.92 : 0.72)) : 0.0;

      const baseX = m === 0 ? 298 : 272;
      const baseY = m === 0 ? 402 : 422;
      const restAngle = m === 0 ? -0.38 : -0.16;
      const strikeLift = isStriking
        ? (-0.48 + strikeCurve * 0.82 + kick * 0.16 + reachOffset * 0.008)
        : (active ? (-0.22 - 0.14 * env * Math.sin((anim.singClock || 0) * 3.8 + m) + strikeImp * 0.08) : 0.0);
      const len = 84 + (isStriking ? Math.abs(reachOffset) * 0.75 + strikeCurve * 6.0 : 0);

      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(restAngle + strikeLift);
      // Manche en bois
      cutoutPoly(ctx, [
        [-4, -4], [len, -2.5], [len, 2.5], [-4, 4]
      ], "#b4783e", { dx: 1.5, dy: 2.5 });
      fillPoly(ctx, [
        [2, -2], [len - 4, -1.2], [len - 4, 0.8], [2, 1.2]
      ], "#e6b47a");
      // Tête feutre carmin + halo ivoire
      cutoutPoly(ctx, ovalPts(len + 4, 0, 11, 9, 10, 0), m === 0 ? "#e11d48" : "#f59e0b", { dx: 1.5, dy: 2 });
      fillPoly(ctx, ovalPts(len + 2, -2, 5, 4, 8, 0), "#fff7ed");

      // Étoile d'impact dorée au moment de la frappe
      if (isStriking && strikeCurve > 0.22) {
        ctx.save();
        ctx.globalAlpha = clamp((strikeCurve - 0.18) * 1.15, 0.0, 0.95);
        drawPaperStar(ctx, len + 18, -4, 15 * strikeCurve, (anim.singClock || 0) * 3.5 * dir + m, "#fde047");
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCleaningProp(ctx, sp, anim, propType) {
    const strength = clamp(anim && anim.cleanupStrength !== undefined ? Number(anim.cleanupStrength) : 1.0, 0.0, 1.0);
    if (strength <= 0.02 || !propType) return;
    const phase = (anim && Number(anim.cleanupPhase)) || 0.0;
    const dir = sp && sp.facing === -1 ? -1 : 1;

    ctx.save();
    if (dir === -1) {
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
      ctx.translate(-256, 0);
    }
    ctx.globalAlpha *= smoothstep(0.0, 0.25, strength);

    if (propType === "broom") {
      // Balai en bois & paille — passe en mode "sabre laser Star Wars" avant le retour aux chaises
      const saber = clamp(anim && anim.cleanupSaber !== undefined ? Number(anim.cleanupSaber) : 0.0, 0.0, 1.0);
      const sweep = Math.sin(phase * 5.2) * 0.42;
      const fig8X = Math.sin(phase * 6.4) * 34.0 * saber;
      const fig8Y = Math.sin(phase * 12.8) * 18.0 * saber;
      const bx = lerp(292, 266, saber) + fig8X;
      const by = lerp(392, 326, saber) + fig8Y;
      const jediSpin = phase * 11.4 + Math.sin(phase * 5.2) * 1.45;
      const rotAngle = saber > 0.02 ? lerp(0.28 + sweep, jediSpin, smoothstep(0.0, 0.55, saber)) : (0.28 + sweep);

      ctx.save();
      ctx.translate(bx, by);

      // Traînées lumineuses circulaires façon sabre laser en moulinet Star Wars
      if (saber > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < 3; k++) {
          const arcStart = rotAngle - 0.15 - k * 0.55;
          const arcEnd = arcStart - 1.15;
          const rad = 82 + k * 14;
          ctx.beginPath();
          ctx.arc(0, 0, rad, arcEnd, arcStart);
          ctx.strokeStyle = k === 0
            ? `rgba(125, 211, 252, ${(0.55 * saber).toFixed(3)})`
            : (k === 1
              ? `rgba(56, 189, 248, ${(0.36 * saber).toFixed(3)})`
              : `rgba(254, 240, 138, ${(0.28 * saber).toFixed(3)})`);
          ctx.lineWidth = (18 - k * 4.5) * saber;
          ctx.lineCap = "round";
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.rotate(rotAngle);

      // Halo plasma sabre laser le long du manche en mode Star Wars
      if (saber > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.42 * saber).toFixed(3)})`;
        ctx.fillRect(-13, -74, 26, 148);
        ctx.fillStyle = `rgba(224, 242, 254, ${(0.68 * saber).toFixed(3)})`;
        ctx.fillRect(-6, -68, 12, 136);
        ctx.restore();
      }

      // Manche en bois chaud
      cutoutPoly(ctx, [
        [-4.5, -56], [4.5, -56], [3.5, 62], [-3.5, 62]
      ], "#b4783e", { dx: 1.5, dy: 2.5 });
      fillPoly(ctx, [
        [-2.0, -52], [1.8, -52], [1.4, 58], [-1.5, 58]
      ], saber > 0.25 ? "#e0f2fe" : "#e6b47a");
      // Ligature rouge
      cutoutPoly(ctx, [
        [-11, 56], [11, 56], [14, 70], [-14, 70]
      ], "#dc2626", { dx: 1.5, dy: 2.0 });
      // Touffe de paille dorée découpée
      cutoutPoly(ctx, [
        [-14, 68], [14, 68], [28, 108], [16, 113], [8, 106], [0, 114], [-8, 106], [-18, 113], [-27, 107]
      ], "#f59e0b", { dx: 1.8, dy: 2.5 });
      fillPoly(ctx, [
        [-9, 71], [9, 71], [17, 101], [5, 99], [0, 104], [-7, 99], [-16, 101]
      ], "#fde047");
      // Petites poussières / étincelles plasma balayées
      const spk = 0.5 + 0.5 * Math.sin(phase * 8.4);
      if (spk > 0.25 || saber > 0.15) {
        const starMul = 1.0 + saber * 0.9;
        drawPaperStar(ctx, 26 * (sweep >= 0 ? 1 : -1), 112, 8.5 * Math.max(spk, saber) * starMul, phase * 3.0, "#fef08a");
        drawPaperStar(ctx, 38 * (sweep >= 0 ? -1 : 1), 104, 6.0 * (1.2 - spk * 0.5) * starMul, -phase * 2.4, "#7dd3fc");
        if (saber > 0.15) {
          drawPaperStar(ctx, -18, -68, 11.0 * saber, phase * 9.0, "#bae6fd");
          drawPaperStar(ctx, 22, -46, 8.5 * saber, -phase * 7.5, "#fef08a");
        }
      }
      ctx.restore();
    } else if (propType === "duster") {
      // Plumeau multicolore agité avec entrain
      const flick = Math.sin(phase * 7.4) * 0.48;
      ctx.save();
      ctx.translate(296, 396);
      ctx.rotate(-0.48 + flick);
      // Manche verni
      cutoutPoly(ctx, [
        [-4, -22], [4, -22], [3.5, 48], [-3.5, 48]
      ], "#854d0e", { dx: 1.5, dy: 2.2 });
      // Panache de 5 plumes papier découpé
      const cols = ["#38bdf8", "#f472b6", "#facc15", "#a78bfa", "#34d399"];
      for (let p = 0; p < 5; p++) {
        const ang = (p - 2) * 0.34 + Math.sin(phase * 9.0 + p) * 0.08;
        ctx.save();
        ctx.translate(0, -24);
        ctx.rotate(ang);
        cutoutPoly(ctx, ovalPts(0, -26, 12, 28, 10, 0), cols[p], { dx: 1.4, dy: 2.0 });
        ctx.restore();
      }
      drawPaperStar(ctx, Math.sin(phase * 6.0) * 18, -68, 9.5, phase * 4.0, "#ffffff");
      ctx.restore();
    } else if (propType === "sponge") {
      // Éponge jaune + bulles de savon flottantes
      const rubX = Math.cos(phase * 5.8) * 18.0;
      const rubY = Math.sin(phase * 5.8) * 12.0;
      ctx.save();
      ctx.translate(302 + rubX, 404 + rubY);
      ctx.rotate(Math.sin(phase * 5.8) * 0.24);
      // Dessus abrasif vert
      cutoutPoly(ctx, [
        [-22, -16], [22, -16], [20, -6], [-20, -6]
      ], "#22c55e", { dx: 1.4, dy: 2.0 });
      // Corps jaune alvéolé
      cutoutPoly(ctx, [
        [-22, -8], [22, -8], [21, 16], [-21, 16]
      ], "#facc15", { dx: 1.6, dy: 2.4 });
      fillPoly(ctx, ovalPts(-10, 4, 4.2, 3.2, 8, 0), "#eab308");
      fillPoly(ctx, ovalPts(6, 7, 3.6, 2.8, 8, 0), "#eab308");
      fillPoly(ctx, ovalPts(13, 1, 3.0, 2.4, 8, 0), "#eab308");
      // Bulles de savon ascendantes
      for (let b = 0; b < 4; b++) {
        const life = (phase * 0.9 + b * 0.25) % 1.0;
        const bx = (b % 2 === 0 ? 1 : -1) * (14 + b * 7) + Math.sin(phase * 4.0 + b) * 5;
        const by = -18 - life * 58;
        const br = (7.5 - b * 1.1) * Math.sin(life * Math.PI);
        if (br > 1.5) {
          ctx.save();
          ctx.globalAlpha *= clamp(Math.sin(life * Math.PI) * 0.85, 0.0, 1.0);
          fillPoly(ctx, ovalPts(bx, by, br, br, 10, 0), "#bae6fd");
          fillPoly(ctx, ovalPts(bx - br * 0.32, by - br * 0.32, br * 0.35, br * 0.28, 8, 0), "#ffffff");
          ctx.restore();
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCoughPuffs(ctx, sp, anim, voice) {
    if (!voice || !voice.active || voice.animStyle !== "cough") return;
    const prog = clamp(Number(voice.noteProgress) || 0.0, 0.0, 1.0);
    const amp = clamp(Number(voice.mouthAmp) || (anim ? anim.mouthOpen : 0.0), 0.0, 1.4);
    const dir = sp && sp.facing === -1 ? -1 : 1;
    const isDry = sp && sp.id !== "diplodocus" && sp.id !== "ankylosaure";

    ctx.save();
    const baseX = isDry ? (256 + dir * 68) : (256 + dir * 72);
    const baseY = isDry ? 182 : 168;
    const spread = 14 + prog * (isDry ? 66 : 58);

    const puffs = [
      { dx: dir * (spread * 0.55), dy: -4 - prog * 18, rx: 14 + prog * 12, ry: 11 + prog * 9, col: "#f8fafc", a: 0.85 },
      { dx: dir * (spread * 0.95), dy: -12 - prog * 28, rx: 11 + prog * 14, ry: 9 + prog * 11, col: "#e2e8f0", a: 0.74 },
      { dx: dir * (spread * 1.28), dy: 4 - prog * 14, rx: 8 + prog * 10, ry: 7 + prog * 8, col: "#cbd5e1", a: 0.62 }
    ];

    const envFade = Math.sin(clamp(prog, 0.05, 0.95) * Math.PI) * clamp(0.45 + amp * 0.55, 0.0, 1.0);
    for (let i = 0; i < puffs.length; i++) {
      const pf = puffs[i];
      ctx.save();
      ctx.globalAlpha *= clamp(pf.a * envFade, 0.0, 1.0);
      fillPoly(ctx, ovalPts(baseX + pf.dx, baseY + pf.dy, pf.rx, pf.ry, 10, i * 0.4), pf.col);
      ctx.restore();
    }
    ctx.restore();
  }

  // ==================== OVERLAYS MUSICAUX PAPIER DÉCOUPÉ (ÉTOILES PNG & NOTES) ====================

  // Étoile découpée à 5 branches légèrement organiques (exact style plafond frame_00800.png)
  function drawPaperStar(ctx, x, y, r, rot, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
      const rad = i % 2 === 0 ? r * (1.0 + (i % 4 === 0 ? 0.08 : -0.04)) : r * 0.44;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    cutoutPoly(ctx, pts, fill, { dx: 1.5, dy: 2.0 }, { sharp: true });
    ctx.restore();
  }

  function drawOrigamiNote(ctx, x, y, scale, fill, darkFill, isDouble) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    fillPoly(ctx, [[-12, 10], [2, 2], [11, 10], [-3, 18]], fill, { sharp: false });
    fillPoly(ctx, [[5, 8], [11, 8], [11, -30], [5, -30]], darkFill, { sharp: true });
    fillPoly(ctx, [[11, -30], [28, -17], [24, -6], [11, -15]], fill, { sharp: true });
    if (isDouble) {
      fillPoly(ctx, [[11, -13], [25, -2], [21, 7], [11, -1]], fill, { sharp: true });
    }
    ctx.restore();
  }

  // Filaments fins d'aura lumineuse animés sans gros halo opaque (zéro stroke)
  function drawFineAuraFilaments(ctx, idx, sp, anim) {
    const env = clamp(anim ? anim.singEnv : 0.0, 0.0, 1.0);
    const fade = smoothstep(0.015, 0.25, env);
    if (fade <= 0.01) return;

    const sc = anim.singClock || 0.0;
    const dyn = clamp(anim.smoothDyn || env, 0.0, 1.35);
    const mLament = clamp(anim.moodLament || 0.0, 0.0, 1.0);
    const mWhisper = clamp(anim.moodWhisper || 0.0, 0.0, 1.0);
    const mHeroic = clamp(anim.moodHeroic || 0.0, 0.0, 1.0);
    const vib = clamp(anim.smoothVibrato || 0.35, 0.0, 1.5);
    const auraColor = mLament > 0.45
      ? "#a5b4fc"
      : (mHeroic > 0.45 && dyn > 0.78 ? "#fde047" : sp.glow);
    const prevAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1.0;

    const count = mWhisper > 0.55 ? 2 : (mLament > 0.5 ? 3 : (dyn > 0.88 ? 5 : 4));
    const speed = lerp(0.85, 0.42, mLament) + vib * 0.28;

    for (let f = 0; f < count; f++) {
      const life = (sc * speed + f * (1.0 / count) + idx * 0.23) % 1.0;
      const envLife = Math.sin(life * Math.PI);
      if (envLife <= 0.04) continue;
      const side = f % 2 === 0 ? -1 : 1;
      const baseX = 256 + side * (104 + (f % 3) * 18 + Math.sin(life * Math.PI * 2 + sc * 3.0) * 14);
      const yBottom = 468 - life * 240;
      const len = 56 + dyn * 28;
      const thick = 2.1 + dyn * 1.1;
      const steps = 6;
      const leftPts = [];
      const rightPts = [];
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const py = yBottom - u * len;
        const wave = Math.sin(u * Math.PI * 2.2 - sc * 6.5 + f * 1.7) * (8.0 + vib * 4.0) * Math.sin(u * Math.PI);
        const px = baseX + wave;
        const wCur = thick * Math.sin(u * Math.PI);
        leftPts.push([px - wCur, py]);
        rightPts.unshift([px + wCur, py]);
      }
      ctx.save();
      ctx.globalAlpha = prevAlpha * clamp(envLife * (0.58 - mWhisper * 0.22 + dyn * 0.14) * fade, 0.0, 0.78);
      fillPoly(ctx, leftPts.concat(rightPts), auraColor);
      ctx.restore();
    }

    // Petits éclats losanges fins en orbite autour de la silhouette
    const sparkCount = mWhisper > 0.55 ? 2 : 4;
    for (let k = 0; k < sparkCount; k++) {
      const life = (sc * (1.1 - mLament * 0.4) + k * (1.0 / sparkCount) + idx * 0.31) % 1.0;
      const ang = sc * 1.4 + k * ((Math.PI * 2) / sparkCount) + idx;
      const rx = 122 + Math.sin(life * Math.PI) * 26;
      const ry = 155 + dyn * 18;
      const sx = 256 + Math.cos(ang) * rx;
      const sy = 310 + Math.sin(ang) * ry - life * 38;
      const sr = (3.4 + dyn * 1.8) * Math.sin(life * Math.PI);
      if (sr > 1.2) {
        ctx.save();
        ctx.globalAlpha = prevAlpha * clamp(Math.sin(life * Math.PI) * 0.72 * fade, 0.0, 0.82);
        fillPoly(ctx, [
          [sx, sy - sr * 1.6],
          [sx + sr * 0.9, sy],
          [sx, sy + sr * 1.6],
          [sx - sr * 0.9, sy]
        ], auraColor, { sharp: true });
        ctx.restore();
      }
    }
  }

  function drawPaperSingOverlay(ctx, idx, sp, anim, voice) {
    const sc = anim.singClock;
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const overlayFade = smoothstep(0.02, 0.26, env);

    // Aucun élément flottant hors chant en Play
    if (overlayFade <= 0.01) {
      return;
    }

    const dyn = clamp(anim.smoothDyn || env, 0.0, 1.35);
    const mLament = clamp(anim.moodLament || 0.0, 0.0, 1.0);
    const mWhisper = clamp(anim.moodWhisper || 0.0, 0.0, 1.0);
    const mHeroic = clamp(anim.moodHeroic || 0.0, 0.0, 1.0);
    const aStacc = clamp(anim.artStaccato || 0.0, 0.0, 1.0);
    const sizeMult = lerp(0.58, 1.25, smoothstep(0.20, 1.10, dyn));

    ctx.save();

    // Arcs d'onde sonore papier découpé uniquement en fortissimo / accentuation héroïque (0 stroke)
    const arcAlpha = smoothstep(0.75, 1.12, dyn + anim.smoothAccent * 0.35 + mHeroic * 0.25) * 0.55 * overlayFade;
    if (arcAlpha > 0.03) {
      for (let side = -1; side <= 1; side += 2) {
        const pulse = (sc * 2.2 + (side > 0 ? 0.4 : 0.0)) % 1.0;
        const dist = 128 + pulse * 58;
        ctx.save();
        ctx.translate(256 + side * dist, 200);
        ctx.scale(side, 1);
        ctx.globalAlpha = arcAlpha * Math.sin(pulse * Math.PI);
        fillPoly(ctx, [
          [0, -28], [16, -12], [20, 0], [16, 12], [0, 28],
          [7, 12], [11, 0], [7, -12]
        ], mHeroic > 0.5 ? "#fde047" : sp.glow);
        ctx.restore();
      }
    }

    // Étoiles papier dorées (joie/ff) ou flocons lunaires bleu-lavande (lamentation) ou 1 étincelle (murmure)
    const starCount = mWhisper > 0.55 ? 1 : (dyn > 0.92 || sp.isAlien ? 4 : 3);
    for (let s = 0; s < starCount; s++) {
      const speedMul = lerp(0.95, 0.42, mLament) * (1.0 + aStacc * 0.35);
      const life = (sc * speedMul + s * (1.0 / Math.max(1, starCount)) + idx * 0.17) % 1.0;
      const side = s % 2 === 0 ? 1 : -1;
      const sx = 256 + side * (88 + life * 72) + Math.sin(sc * 4.0 + s) * (10 - mLament * 4);
      const sy = mLament > 0.55 ? (115 + life * 115) : (200 - life * (110 + dyn * 35));
      const sr = (s === 0 ? 17 : 12.5) * sizeMult * Math.sin(life * Math.PI);
      if (sr > 2.2) {
        ctx.save();
        ctx.globalAlpha = clamp(Math.sin(life * Math.PI) * (0.92 - mWhisper * 0.45) * overlayFade, 0.0, 1.0);
        const col = mLament > 0.55
          ? (s % 2 === 0 ? "#a5b4fc" : "#cbd5e1")
          : (s % 2 === 0 ? "#fde047" : (sp.isAlien ? "#93c5fd" : sp.belly));
        drawPaperStar(ctx, sx, sy, sr, sc * (1.4 - mLament * 0.8) * side + s, col);
        ctx.restore();
      }
    }

    // Notes origami modulées par l'articulation & la dynamique
    const nCount = mWhisper > 0.55 ? 1 : (dyn > 0.88 || aStacc > 0.5 ? 3 : 2);
    for (let k = 0; k < nCount; k++) {
      const life = (sc * (1.05 - mLament * 0.45 + aStacc * 0.35) + k * (1.0 / Math.max(1, nCount)) + idx * 0.29) % 1.0;
      const side = k % 2 === 0 ? -1 : 1;
      const nx = 256 + side * (84 + life * 82) + Math.cos(sc * 4.8 + k) * 8;
      const ny = mLament > 0.55 ? (135 + life * 105) : (218 - life * (120 + dyn * 32));
      ctx.save();
      ctx.globalAlpha = clamp(Math.sin(life * Math.PI) * (0.88 - mWhisper * 0.42) * overlayFade, 0.0, 1.0);
      const noteFill = mLament > 0.55 ? "#93c5fd" : sp.highlight;
      drawOrigamiNote(ctx, nx, ny, (0.62 + life * 0.18) * sizeMult, noteFill, sp.shade, dyn > 0.80 && k === 1);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSpeciesCharacter(ctx, idx, sp, anim, voice) {
    const sq = clamp(anim.squash, -0.35, 0.35);
    const dyn = clamp(anim.smoothDyn || anim.singEnv, 0.0, 1.35);
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const roarEnv = clamp(anim.roarEnv || 0.0, 0.0, 1.0);
    const breath = Math.sin((anim.singClock || 0.0) * 1.45 + idx) * 0.015 * env;
    const dynScaleY = 1.0 + lerp(-0.04, 0.08, smoothstep(0.20, 1.15, dyn)) * env + breath + roarEnv * 0.14;
    const dynScaleX = 1.0 + lerp(-0.03, 0.05, smoothstep(0.20, 1.15, dyn)) * env - breath * 0.45 + roarEnv * 0.08;
    const liftMul = lerp(0.35, 1.45, smoothstep(0.20, 1.15, dyn));
    const bounceY = (-Math.abs(anim.onsetKick) * 4.5 - env * 3.4) * liftMul - roarEnv * 22.0 + (anim.moodLament || 0.0) * 4.5 * env;
    const postureTilt = ((anim.moodWhisper || 0.0) * 0.045 - (anim.moodHeroic || 0.0) * 0.045 - roarEnv * 0.075 + (anim.moodLament || 0.0) * 0.035) * (sp.facing === -1 ? -1 : 1) * env;

    ctx.save();
    ctx.translate(256, 520 + bounceY);
    ctx.rotate(postureTilt);
    ctx.scale(dynScaleX - sq * 0.06, dynScaleY + sq * 0.09);
    ctx.translate(-256, -520);

    // Orientation chorale convergente : gauche -> centre (+1), Alien face (0), droite -> centre (-1)
    if (sp.facing === -1) {
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
      ctx.translate(-256, 0);
    }

    if (sp.id === "diplodocus") drawDiplodocus(ctx, sp, anim, voice, idx);
    else if (sp.id === "triceratops") drawTriceratops(ctx, sp, anim, voice, idx);
    else if (sp.id === "trex") drawTRex(ctx, sp, anim, voice, idx);
    else if (sp.id === "alien") drawAlien(ctx, sp, anim, voice, idx);
    else if (sp.id === "parasaurolophus") drawParasaurolophus(ctx, sp, anim, voice, idx);
    else if (sp.id === "stegosaure") drawStegosaure(ctx, sp, anim, voice, idx);
    else if (sp.id === "ankylosaure") drawAnkylosaure(ctx, sp, anim, voice, idx);
    else if (sp.id === "velociraptor") drawVelociraptor(ctx, sp, anim, voice, idx);
    else if (sp.id === "spinosaurus") drawSpinosaurus(ctx, sp, anim, voice, idx);
    else if (sp.id === "pachycephalosaure") drawPachycephalosaure(ctx, sp, anim, voice, idx);
    else if (sp.id === "brachiosaure") drawBrachiosaure(ctx, sp, anim, voice, idx);
    else drawPterodactyle(ctx, sp, anim, voice, idx);

    ctx.restore();
  }

  function stepSmoothPuppetPins(anim, restPins, targetPins, dt) {
    if (!targetPins || !restPins) return { pins: restPins || [], maxDelta: 0 };
    if (!anim.smoothPins || anim.smoothPins.length !== targetPins.length) {
      anim.smoothPins = restPins.map((p) => ({
        id: p.id,
        rx: p.rx,
        ry: p.ry,
        x: p.rx,
        y: p.ry,
        rotDeg: 0,
        scale: 1,
        weight: p.weight,
        locked: Boolean(p.locked)
      }));
    }
    const f = smoothFactor(dt || 0.016, 12.0);
    let maxDelta = 0;
    for (let i = 0; i < targetPins.length; i++) {
      const cur = anim.smoothPins[i];
      const tgt = targetPins[i];
      if (tgt.locked || restPins[i].locked) {
        cur.x = restPins[i].rx;
        cur.y = restPins[i].ry;
        cur.rotDeg = 0;
        cur.scale = 1;
        continue;
      }
      cur.x = lerp(cur.x, tgt.x, f);
      cur.y = lerp(cur.y, tgt.y, f);
      cur.rotDeg = lerp(cur.rotDeg, tgt.rotDeg, f);
      cur.scale = lerp(cur.scale, tgt.scale, f);
      const dist = Math.hypot(cur.x - restPins[i].rx, cur.y - restPins[i].ry) + Math.abs(cur.rotDeg) * 0.35 + Math.abs(cur.scale - 1) * 40.0;
      if (dist > maxDelta) maxDelta = dist;
    }
    if (maxDelta <= 0.12 && targetPins === restPins) {
      for (let i = 0; i < restPins.length; i++) {
        anim.smoothPins[i].x = restPins[i].rx;
        anim.smoothPins[i].y = restPins[i].ry;
        anim.smoothPins[i].rotDeg = 0;
        anim.smoothPins[i].scale = 1;
      }
      maxDelta = 0;
    }
    return { pins: anim.smoothPins, maxDelta };
  }

  function renderDinoFrame(canvas, idx, sp, anim, voice, params, shadowCanvas, dt, stageLightCtx, quality) {
    const ctx = canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) return;

    const q = quality || {};
    const isLowPower = Boolean(q.lowPower);
    const subdivStep = Math.max(8, Number(q.puppetSubdivStep) || 16);
    const cw = canvas.width || CANVAS_W;
    const ch = canvas.height || CANVAS_H;
    const sx = cw / CANVAS_W;
    const sy = ch / CANVAS_H;

    if (typeof ctx.setTransform === "function") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    if (sx !== 1 || sy !== 1) {
      ctx.scale(sx, sy);
    }

    const pe = getPuppetEngine();
    const wantPuppet = Boolean(pe && params && params.puppetWarp !== false && (!isLowPower || params.showPuppetMesh));
    let usePuppet = false;
    let rig = null;
    let livePins = null;

    if (wantPuppet) {
      rig = getSpeciesPuppetRig(sp, idx, q);
      const strength = clamp(Number(params.puppetStrength !== undefined ? params.puppetStrength : 1.0), 0, 2.0);
      const targetPins = computeMusicalPuppetPins(rig.restPins, sp, anim, voice, idx, strength);
      const smoothed = stepSmoothPuppetPins(anim, rig.restPins, targetPins, dt);
      livePins = smoothed.pins;
      usePuppet = anim.singEnv > 0.004 || (anim.transitionMotion || 0.0) > 0.004 || smoothed.maxDelta > 0.12 || Boolean(params.showPuppetMesh);
    }

    const headroomPadY = getSpeciesHeadroomPadY(sp);
    ctx.save();
    if (headroomPadY > 0) {
      ctx.scale(1.0, CANVAS_H / (CANVAS_H + headroomPadY));
      ctx.translate(0, headroomPadY);
    }

    if (usePuppet && rig && livePins) {
      const controls = pe.expandPins(livePins);
      const mode = params.puppetMode || "rigid";
      const useMesh = params.puppetUseInternalMesh !== false && Boolean(rig.mesh && rig.mesh.verts.length > 0);
      const useFastMesh = useMesh && Boolean(rig.deformer && typeof pe.deformMeshVerticesFast === "function" && typeof pe.deformPolylineViaMesh === "function");
      if (useFastMesh) {
        pe.deformMeshVerticesFast(rig.deformer, livePins, mode, rig.defX, rig.defY);
      }
      const rec = createPolyRecorder();
      drawSpeciesCharacter(rec.ctx, idx, sp, anim, voice);

      for (let i = 0; i < rec.polys.length; i++) {
        const poly = rec.polys[i];
        const sub = pe.subdividePolyline(poly.pts, true, subdivStep);
        if (sub.length < 3) continue;
        const defPts = useFastMesh
          ? pe.deformPolylineViaMesh(sub, rig.mesh, rig.geoTable, rig.defX, rig.defY, controls, mode, 1.4)
          : (useMesh
            ? pe.deformPointsWithMesh(sub, rig.mesh, rig.geoTable, controls, mode, 1.4)
            : pe.deformPoints(sub, controls, mode, 1.4));
        ctx.save();
        ctx.globalAlpha *= poly.alpha;
        ctx.beginPath();
        pe.traceSmoothPath(ctx, defPts, true, !poly.sharp);
        ctx.fillStyle = poly.fill;
        ctx.fill();
        ctx.restore();
      }

      if (params.showPuppetMesh && useMesh) {
        let defMeshVerts;
        if (useFastMesh) {
          defMeshVerts = new Array(rig.mesh.verts.length);
          for (let vi = 0; vi < defMeshVerts.length; vi++) {
            defMeshVerts[vi] = [rig.defX[vi], rig.defY[vi]];
          }
        } else {
          defMeshVerts = pe.deformMeshVertices(rig.mesh, rig.geoTable, controls, mode, 1.4);
        }
        pe.drawInternalMesh(ctx, defMeshVerts, rig.mesh.triangles, {
          showWire: true,
          wireColor: "rgba(126, 224, 255, 0.45)",
          lineWidth: 1.1
        });
      }
    } else {
      drawSpeciesCharacter(ctx, idx, sp, anim, voice);
    }

    if (voice && voice.isCarillon) {
      drawCarillonMallets(ctx, sp, anim, voice);
    }

    if (anim && anim.cleanupProp && (anim.cleanupStrength || 0.0) > 0.05) {
      drawCleaningProp(ctx, sp, anim, anim.cleanupProp);
    }

    if (voice && voice.active && voice.animStyle === "cough") {
      drawCoughPuffs(ctx, sp, anim, voice);
    }

    ctx.restore();

    applyWarmPaperLighting(ctx);
    if (!isLowPower) {
      applyPaperGrain(ctx);
    }

    if (stageLightCtx && (stageLightCtx.active || (stageLightCtx.ambientDim || 0) > 0.004) && typeof ctx.fillRect === "function") {
      try {
        const b = clamp(Number(stageLightCtx.brightness !== undefined ? stageLightCtx.brightness : 1.0), 0.1, 1.3);
        if (b < 0.99) {
          ctx.save();
          ctx.globalCompositeOperation = "source-atop";
          ctx.globalAlpha = clamp((1.0 - b) * 0.92, 0.0, 0.86);
          ctx.fillStyle = String(stageLightCtx.dimColor || "#090712");
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.restore();
        }
        const rimStrength = clamp(
          Math.max(
            stageLightCtx.ambientDim || 0.0,
            stageLightCtx.decorWashAlpha || 0.0,
            (stageLightCtx.beamAlpha || 0.0) * 1.8
          ),
          0.0,
          1.0
        );
        if (rimStrength > 0.004 && typeof ctx.createLinearGradient === "function" && stageLightCtx.spotColor) {
          let spotGrad = ctx._h2SpotGradColor === stageLightCtx.spotColor ? ctx._h2SpotGrad : null;
          if (!spotGrad) {
            const spotRgb = hexToRgb01(stageLightCtx.spotColor);
            const sr = Math.round(spotRgb[0] * 255);
            const sg = Math.round(spotRgb[1] * 255);
            const sb = Math.round(spotRgb[2] * 255);
            spotGrad = ctx.createLinearGradient(0, 24, 0, CANVAS_H * 0.86);
            spotGrad.addColorStop(0.0, `rgba(${sr}, ${sg}, ${sb}, 1.0)`);
            spotGrad.addColorStop(0.55, `rgba(${sr}, ${sg}, ${sb}, 0.35)`);
            spotGrad.addColorStop(1.0, `rgba(${sr}, ${sg}, ${sb}, 0.0)`);
            ctx._h2SpotGradColor = stageLightCtx.spotColor;
            ctx._h2SpotGrad = spotGrad;
          }
          ctx.save();
          ctx.globalCompositeOperation = "source-atop";
          ctx.globalAlpha = clamp(rimStrength * (0.10 + 0.18 * smoothstep(0.05, 0.85, anim.singEnv || 0.0)), 0.0, 0.28);
          ctx.fillStyle = spotGrad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.restore();
        }
      } catch (_) {}
    }

    const dynH = clamp(anim.smoothDyn || anim.singEnv, 0.0, 1.35);
    const useStageSpotAura = Boolean(stageLightCtx && (stageLightCtx.ambientDim > 0.18 || stageLightCtx.focusMode === "solo") && (anim.moodLament || 0.0) <= 0.45 && stageLightCtx.spotColor);
    const auraColor = (anim.moodLament || 0.0) > 0.45
      ? "#93a5fd"
      : (useStageSpotAura
        ? stageLightCtx.spotColor
        : ((anim.moodHeroic || 0.0) > 0.45 && dynH > 0.85 ? "#fde047" : sp.glow));
    const auraFade = smoothstep(0.015, 0.25, anim.singEnv);
    const effShadow = clamp(Number(params && params.shadowOpacity !== undefined ? params.shadowOpacity : 0.68), 0.0, 1.0);
    const needTmpCanvas = !isLowPower && Boolean(shadowCanvas && typeof ctx.drawImage === "function" &&
      (auraFade > 0.02 || ((!params || params.shadowEnabled !== false) && effShadow > 0.005)));

    if (needTmpCanvas) {
      try {
        const sctx = shadowCanvas.getContext ? shadowCanvas.getContext("2d") : null;
        if (sctx && typeof sctx.drawImage === "function") {
          const sw = shadowCanvas.width || CANVAS_W;
          const sh = shadowCanvas.height || CANVAS_H;
          // 1. Aura fine animée épousant la silhouette (sans gros halo ovale derrière le dino)
          if (auraFade > 0.02) {
            const sc = anim.singClock || 0.0;
            const vib = clamp(anim.smoothVibrato || 0.35, 0.0, 1.5);
            const rimR = 2.4 + dynH * 2.1 + Math.sin(sc * (5.2 + vib * 4.5) + idx) * 0.9;
            sctx.save();
            sctx.globalCompositeOperation = "source-over";
            sctx.clearRect(0, 0, sw, sh);
            sctx.drawImage(canvas, 0, 0, sw, sh);
            sctx.globalCompositeOperation = "source-in";
            sctx.fillStyle = auraColor;
            sctx.fillRect(0, 0, sw, sh);
            sctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = "destination-over";
            if (isLowPower) {
              ctx.globalAlpha = clamp((0.46 + dynH * 0.24) * auraFade, 0.0, 0.62);
              for (let a = 0; a < 2; a++) {
                const ang = a * Math.PI + sc * 1.4;
                ctx.drawImage(shadowCanvas, Math.cos(ang) * rimR, Math.sin(ang) * rimR, CANVAS_W, CANVAS_H);
              }
            } else {
              ctx.globalAlpha = clamp((0.41 + dynH * 0.23) * auraFade, 0.0, 0.58);
              for (let a = 0; a < 4; a++) {
                const ang = (a / 4) * Math.PI * 2 + sc * 1.4;
                ctx.drawImage(shadowCanvas, Math.cos(ang) * rimR, Math.sin(ang) * rimR, CANVAS_W, CANVAS_H);
              }
            }
            ctx.restore();
          }

          // 2. Filaments d'aura fine animés autour de la silhouette
          if (auraFade > 0.02) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-over";
            drawFineAuraFilaments(ctx, idx, sp, anim);
            ctx.restore();
          }

          // 3. Ombre portée papier découpé derrière le personnage et son aura fine
          if ((!params || params.shadowEnabled !== false) && effShadow > 0.005) {
            sctx.save();
            sctx.globalCompositeOperation = "source-over";
            sctx.clearRect(0, 0, sw, sh);
            sctx.drawImage(canvas, 0, 0, sw, sh);
            sctx.globalCompositeOperation = "source-in";
            sctx.fillStyle = "#120c1c";
            sctx.fillRect(0, 0, sw, sh);
            sctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = "destination-over";
            if (isLowPower) {
              ctx.globalAlpha = clamp(0.36 * effShadow, 0.0, 0.58);
              ctx.drawImage(shadowCanvas, 10, 12, CANVAS_W, CANVAS_H);
            } else {
              ctx.globalAlpha = clamp(0.30 * effShadow, 0.0, 0.55);
              ctx.drawImage(shadowCanvas, 9, 11, CANVAS_W, CANVAS_H);
              ctx.globalAlpha = clamp(0.14 * effShadow, 0.0, 0.30);
              ctx.drawImage(shadowCanvas, 14, 17, CANVAS_W, CANVAS_H);
            }
            ctx.restore();
          }
        }
      } catch (_) {}
    } else if (auraFade > 0.02) {
      drawFineAuraFilaments(ctx, idx, sp, anim);
    }

    if (params.vectorDrawings !== false && !(voice && (voice.animStyle === "cough" || voice.animStyle === "breath"))) {
      drawPaperSingOverlay(ctx, idx, sp, anim, voice);
    }
    ctx.restore();
  }

  // ==================== MARIONNETTE VECTORIELLE MLS & MAILLAGE INTERNE ====================

  const speciesPuppetRigCache = new Map();

  function getPuppetEngine() {
    if (typeof window !== "undefined" && window.H2PuppetMLS) return window.H2PuppetMLS;
    if (typeof globalThis !== "undefined" && globalThis.H2PuppetMLS) return globalThis.H2PuppetMLS;
    return null;
  }

  function createPolyRecorder() {
    const polys = [];
    const stack = [];
    let m = [1, 0, 0, 1, 0, 0];
    let curPath = [];
    let curFill = "#ffffff";
    let curAlpha = 1.0;

    function mulMatrix(a, b) {
      return [
        a[0] * b[0] + a[2] * b[1],
        a[1] * b[0] + a[3] * b[1],
        a[0] * b[2] + a[2] * b[3],
        a[1] * b[2] + a[3] * b[3],
        a[0] * b[4] + a[2] * b[5] + a[4],
        a[1] * b[4] + a[3] * b[5] + a[5]
      ];
    }

    const ctx = {
      _sharpFlag: false,
      get fillStyle() { return curFill; },
      set fillStyle(v) { curFill = v; },
      get globalAlpha() { return curAlpha; },
      set globalAlpha(v) { curAlpha = Number(v); },
      save() {
        stack.push({ m: m.slice(), curFill, curAlpha });
      },
      restore() {
        const s = stack.pop();
        if (s) {
          m = s.m;
          curFill = s.curFill;
          curAlpha = s.curAlpha;
        }
      },
      translate(x, y) {
        m = mulMatrix(m, [1, 0, 0, 1, Number(x) || 0, Number(y) || 0]);
      },
      rotate(rad) {
        const c = Math.cos(rad), s = Math.sin(rad);
        m = mulMatrix(m, [c, s, -s, c, 0, 0]);
      },
      scale(sx, sy) {
        m = mulMatrix(m, [Number(sx) || 0, 0, 0, Number(sy) || 0, 0, 0]);
      },
      beginPath() { curPath = []; },
      moveTo(x, y) { curPath.push([x, y]); },
      lineTo(x, y) { curPath.push([x, y]); },
      quadraticCurveTo(cx, cy, x, y) { curPath.push([x, y]); },
      bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { curPath.push([x, y]); },
      closePath() {},
      fill() {
        if (curPath.length > 1) {
          const p0 = curPath[0], pN = curPath[curPath.length - 1];
          if (Math.hypot(p0[0] - pN[0], p0[1] - pN[1]) < 1e-4) curPath.pop();
        }
        if (curPath.length < 3) return;
        const worldPts = new Array(curPath.length);
        for (let i = 0; i < curPath.length; i++) {
          const lx = curPath[i][0], ly = curPath[i][1];
          worldPts[i] = [m[0] * lx + m[2] * ly + m[4], m[1] * lx + m[3] * ly + m[5]];
        }
        polys.push({ pts: worldPts, closed: true, fill: curFill, alpha: curAlpha, sharp: Boolean(ctx._sharpFlag), stroke: "none", strokeW: 0 });
      }
    };
    return { ctx, polys };
  }

  function buildSpeciesRestPins(sp) {
    if (sp.id === "alien") {
      return [
        { id: "seat", rx: 256, ry: 505, x: 256, y: 505, rotDeg: 0, scale: 1, weight: 1.8, locked: true },
        { id: "torso", rx: 256, ry: 405, x: 256, y: 405, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "head", rx: 256, ry: 208, x: 256, y: 208, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "armL", rx: 166, ry: 356, x: 166, y: 356, rotDeg: 0, scale: 1, weight: 1.0 },
        { id: "armR", rx: 346, ry: 356, x: 346, y: 356, rotDeg: 0, scale: 1, weight: 1.0 },
        { id: "antL", rx: 184, ry: 102, x: 184, y: 102, rotDeg: 0, scale: 1, weight: 0.9 },
        { id: "antC", rx: 256, ry: 70, x: 256, y: 70, rotDeg: 0, scale: 1, weight: 0.9 },
        { id: "antR", rx: 328, ry: 102, x: 328, y: 102, rotDeg: 0, scale: 1, weight: 0.9 }
      ];
    }
    const fx = (x) => (sp.facing === -1 ? 512 - x : x);
    if (sp.id === "diplodocus" || sp.id === "brachiosaure") {
      const hy = sp.id === "brachiosaure" ? 104 : 92;
      return [
        { id: "seat", rx: fx(250), ry: 512, x: fx(250), y: 512, rotDeg: 0, scale: 1, weight: 1.8, locked: true },
        { id: "chest", rx: fx(260), ry: 415, x: fx(260), y: 415, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "neckLow", rx: fx(256), ry: 300, x: fx(256), y: 300, rotDeg: 0, scale: 1, weight: 1.1 },
        { id: "neckHigh", rx: fx(274), ry: 196, x: fx(274), y: 196, rotDeg: 0, scale: 1, weight: 1.1 },
        { id: "head", rx: fx(290), ry: hy, x: fx(290), y: hy, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "tail", rx: fx(108), ry: 436, x: fx(108), y: 436, rotDeg: 0, scale: 1, weight: 1.0 },
        { id: "arm", rx: fx(322), ry: 396, x: fx(322), y: 396, rotDeg: 0, scale: 1, weight: 0.9 },
        { id: "foot", rx: fx(250), ry: 526, x: fx(250), y: 526, rotDeg: 0, scale: 1, weight: 1.8, locked: true }
      ];
    }
    if (sp.id === "stegosaure" || sp.id === "ankylosaure") {
      const backY = sp.id === "stegosaure" ? 430 : 445;
      const headY = sp.id === "stegosaure" ? 410 : 440;
      const tailY = sp.id === "stegosaure" ? 472 : 482;
      return [
        { id: "seat", rx: fx(246), ry: 515, x: fx(246), y: 515, rotDeg: 0, scale: 1, weight: 1.8, locked: true },
        { id: "back", rx: fx(246), ry: backY, x: fx(246), y: backY, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "head", rx: fx(328), ry: headY, x: fx(328), y: headY, rotDeg: 0, scale: 1, weight: 1.2 },
        { id: "tail", rx: fx(128), ry: tailY, x: fx(128), y: tailY, rotDeg: 0, scale: 1, weight: 1.0 },
        { id: "foot", rx: fx(260), ry: 528, x: fx(260), y: 528, rotDeg: 0, scale: 1, weight: 1.8, locked: true }
      ];
    }
    const neckY = sp.id === "parasaurolophus" ? 275 : (sp.id === "velociraptor" || sp.id === "spinosaurus" ? 288 : 308);
    const headX = sp.id === "parasaurolophus" || sp.id === "velociraptor" ? 278 : 268;
    const headY = sp.id === "parasaurolophus" ? 178 : (sp.id === "velociraptor" ? 204 : (sp.id === "spinosaurus" ? 218 : 234));
    return [
      { id: "seat", rx: fx(250), ry: 512, x: fx(250), y: 512, rotDeg: 0, scale: 1, weight: 1.8, locked: true },
      { id: "chest", rx: fx(260), ry: 415, x: fx(260), y: 415, rotDeg: 0, scale: 1, weight: 1.2 },
      { id: "neck", rx: fx(258), ry: neckY, x: fx(258), y: neckY, rotDeg: 0, scale: 1, weight: 1.1 },
      { id: "head", rx: fx(headX), ry: headY, x: fx(headX), y: headY, rotDeg: 0, scale: 1, weight: 1.2 },
      { id: "tail", rx: fx(108), ry: 436, x: fx(108), y: 436, rotDeg: 0, scale: 1, weight: 1.0 },
      { id: "arm", rx: fx(322), ry: 396, x: fx(322), y: 396, rotDeg: 0, scale: 1, weight: 0.9 },
      { id: "foot", rx: fx(250), ry: 526, x: fx(250), y: 526, rotDeg: 0, scale: 1, weight: 1.8, locked: true }
    ];
  }

  function getSpeciesPuppetRig(sp, idx, quality) {
    const q = quality || {};
    const isLowPower = Boolean(q.lowPower);
    const cellSize = Math.max(12, Number(q.puppetCellSize) || 18);
    const subdivStep = Math.max(8, Number(q.puppetSubdivStep) || 16);
    const key = sp.id + "_" + sp.facing + (isLowPower ? "_lp" : "");
    if (speciesPuppetRigCache.has(key)) return speciesPuppetRigCache.get(key);
    const pe = getPuppetEngine();
    const restPins = buildSpeciesRestPins(sp);
    const rec = createPolyRecorder();
    const restAnim = makeAnimState(idx);
    drawSpeciesCharacter(rec.ctx, idx, sp, restAnim, { active: false });
    const restGeoms = rec.polys.map((p) => ({
      closed: true,
      fill: p.fill,
      stroke: "none",
      strokeW: 0,
      pts: pe.subdividePolyline(p.pts, true, subdivStep)
    }));
    const mesh = pe.buildInternalMesh(restGeoms, { cellSize });
    const geoTable = pe.computeGeodesicPinTable(mesh, restPins);
    const deformer = typeof pe.prepareMeshDeformer === "function"
      ? pe.prepareMeshDeformer(mesh, geoTable, restPins, 1.4)
      : null;
    const nVerts = mesh && mesh.verts ? mesh.verts.length : 0;
    const rig = {
      restPins,
      mesh,
      geoTable,
      deformer,
      defX: new Float32Array(nVerts),
      defY: new Float32Array(nVerts)
    };
    speciesPuppetRigCache.set(key, rig);
    return rig;
  }

  function computeMusicalPuppetPins(restPins, sp, anim, voice, idx, strength) {
    const env = clamp(anim.singEnv, 0.0, 1.0);
    const transM = clamp(anim.transitionMotion || 0.0, 0.0, 1.0);
    const motionEnv = clamp(Math.max(env, transM * 0.72), 0.0, 1.0);
    if (motionEnv <= 0.004 || strength <= 1e-4) {
      return restPins;
    }
    const sc = anim.singClock;
    const kick = anim.onsetKick || 0;
    const pitchNorm = clamp(anim.smoothPitch !== undefined ? anim.smoothPitch : (Number(voice && voice.pitchNorm) || 0.5), 0.0, 1.0);
    const dir = sp.facing === -1 ? -1 : 1;

    const dyn = clamp(anim.smoothDyn || env, 0.0, 1.35);
    const dynFactor = transM > env ? 1.0 : lerp(0.28, 1.55, smoothstep(0.15, 1.15, dyn));
    const poseStr = smoothstep(0.0, 0.22, motionEnv) * strength * dynFactor;
    const gestEnergy = clamp(Math.max(anim.gestureEnergy || 0.0, transM), 0.0, 1.0);
    const pauseAmt = clamp(anim.motionPause || 0.0, 0.0, 1.0) * (1.0 - transM);
    const oscStr = poseStr * (0.14 + 0.86 * gestEnergy) * (1.0 - pauseAmt * 0.84);

    const aLeg = clamp(anim.artLegato || 0.0, 0.0, 1.0);
    const aStacc = clamp(anim.artStaccato || 0.0, 0.0, 1.0);
    const aMarc = clamp(anim.artMarcato || 0.0, 0.0, 1.0);
    const aTrem = clamp(anim.artTremolo || 0.0, 0.0, 1.0);
    const mLament = clamp(anim.moodLament || 0.0, 0.0, 1.0);
    const mHeroic = clamp(anim.moodHeroic || 0.0, 0.0, 1.0);
    const iJump = clamp(anim.smoothInterval || 0.0, -1.0, 1.0);
    const grooveFreq = lerp(2.8, 1.9, aLeg * 0.7 + mLament * 0.3) + aStacc * 1.7;
    const marcBoost = 1.0 + aMarc * 0.55 + (anim.smoothAccent || 0.0) * 0.30;
    const tremJitter = aTrem > 0.05 ? Math.sin(sc * 16.0 + idx) * 1.8 * aTrem * motionEnv * (0.2 + 0.8 * gestEnergy) * (1.0 - pauseAmt * 0.7) : 0.0;
    const isCarillon = Boolean(voice && voice.isCarillon);
    const barNorm = isCarillon ? (((anim.carillonBarSmooth !== undefined ? anim.carillonBarSmooth : (Number(voice.barIndex) || 3.5)) - 3.5) / 3.5) : 0.0;
    const strikeImp = isCarillon ? clamp(anim.carillonStrikePulse || 0.0, 0.0, 1.15) : 0.0;

    return restPins.map((p) => {
      if (p.locked) {
        return { id: p.id, rx: p.rx, ry: p.ry, x: p.rx, y: p.ry, rotDeg: 0, scale: 1, weight: p.weight, locked: true };
      }
      let dx = 0, dy = 0, rotDeg = 0, scale = 1.0;
      if (sp.id === "alien") {
        if (p.id === "torso") {
          dx = Math.sin(sc * grooveFreq) * (4.5 + aLeg * 3.0) * oscStr;
          dy = (-2.5 * marcBoost + Math.sin(sc * grooveFreq * 2.0) * (1.8 + aStacc * 2.0)) * oscStr + mLament * 4.5 * poseStr;
          scale = 1 + (0.018 * Math.sin(sc * 1.45 + idx) * poseStr) + (0.035 + mHeroic * 0.025) * Math.sin(sc * 3.2) * oscStr;
        } else if (p.id === "head") {
          dx = Math.sin(sc * grooveFreq + 0.4) * (6.5 + aLeg * 3.0) * oscStr + tremJitter * 0.7;
          dy = (-7 - pitchNorm * 9 - iJump * 10 + mLament * 9 - mHeroic * 7) * poseStr - (kick * 5 * marcBoost) * oscStr;
          rotDeg = Math.sin(sc * (grooveFreq + 0.4)) * (4.5 + aLeg * 2.5) * oscStr + (mLament * 6 - mHeroic * 5) * poseStr;
          scale = 1 + (0.03 + anim.mouthOpen * 0.05) * poseStr;
        } else if (p.id === "armL") {
          dx = (-6 * (1 - mLament * 0.5)) * poseStr - Math.cos(sc * (3.6 + aStacc * 1.8)) * (8 + mHeroic * 5) * oscStr;
          dy = (-8 + mHeroic * -10 + mLament * 14) * poseStr + Math.sin(sc * (3.6 + aStacc * 1.8)) * (9 + aStacc * 4) * oscStr;
          rotDeg = -10 * Math.sin(sc * (3.6 + aStacc * 1.8)) * oscStr;
        } else if (p.id === "armR") {
          dx = (6 * (1 - mLament * 0.5)) * poseStr + Math.cos(sc * (3.6 + aStacc * 1.8) + 1.0) * (8 + mHeroic * 5) * oscStr;
          dy = (-8 + mHeroic * -10 + mLament * 14) * poseStr - Math.sin(sc * (3.6 + aStacc * 1.8) + 1.0) * (9 + aStacc * 4) * oscStr;
          rotDeg = 10 * Math.sin(sc * (3.6 + aStacc * 1.8) + 1.0) * oscStr;
        } else if (p.id === "antL" || p.id === "antC" || p.id === "antR") {
          const ph = p.id === "antL" ? 0 : (p.id === "antC" ? 1.1 : 2.2);
          dx = (Math.sin(sc * (4.6 + aTrem * 4.5) + ph) * (8 + aTrem * 4) + anim.antennaAngle * 16) * oscStr + tremJitter;
          dy = (-6 - mHeroic * 4 + mLament * 9) * poseStr + (Math.cos(sc * 4.4 + ph) * 5 - kick * 5 * marcBoost) * oscStr;
          rotDeg = Math.sin(sc * (4.6 + aTrem * 3.5) + ph) * (8 + aTrem * 4) * oscStr;
        }
      } else if (sp.id === "stegosaure" || sp.id === "ankylosaure") {
        if (p.id === "back") {
          dx = dir * Math.sin(sc * grooveFreq + idx) * (3.2 + aMarc * 2.5) * oscStr;
          dy = (-2.8 * Math.abs(Math.sin(sc * grooveFreq + idx)) - kick * 2.5 * marcBoost) * oscStr;
          scale = 1 + (0.018 * Math.sin(sc * 1.45 + idx) * poseStr) + (0.032 + mHeroic * 0.024) * Math.sin(sc * 3.2 + idx) * oscStr;
          if (isCarillon) {
            dx += barNorm * 9.0 * poseStr;
            dy += strikeImp * 5.5 * poseStr;
          }
        } else if (p.id === "head") {
          dx = dir * (4 * poseStr + (Math.sin(sc * grooveFreq + idx) * (4.8 + aLeg * 2.5) + kick * 4 * marcBoost) * oscStr) + tremJitter;
          dy = (-9 - pitchNorm * 9 - iJump * 8 + mLament * 9 - mHeroic * 6) * poseStr - (kick * 4.5 * marcBoost) * oscStr;
          rotDeg = dir * (-7 - pitchNorm * 7 + mLament * 9 - mHeroic * 7) * poseStr + dir * Math.sin(sc * 2.8 + idx) * 4.2 * oscStr;
          scale = 1 + (0.03 + anim.mouthOpen * 0.05) * poseStr;
          if (isCarillon) {
            dx += barNorm * 13.0 * poseStr;
            dy += strikeImp * 8.5 * poseStr;
            rotDeg += dir * (strikeImp * 8.0 - pitchNorm * 6.0) * poseStr;
          }
        } else if (p.id === "tail") {
          dx = -dir * (4 * poseStr + Math.cos(sc * (3.2 + aStacc * 2.0) + idx) * 5 * oscStr);
          dy = (Math.sin(sc * (3.2 + aStacc * 2.0) + idx) * (8 - mLament * 4)) * oscStr + mLament * 8 * poseStr;
          rotDeg = -dir * Math.sin(sc * (3.2 + aStacc * 2.0) + idx) * (8 - mLament * 3) * oscStr;
          if (isCarillon) {
            dx -= barNorm * 6.0 * poseStr;
            rotDeg -= dir * strikeImp * 5.0 * poseStr;
          }
        } else if (p.id === "foot") {
          dy = -Math.abs(Math.sin(sc * (Math.PI * 1.4 + aStacc * 2.0) + idx)) * (3.5 + aStacc * 3 + aMarc * 2.5) * (1 - mLament * 0.6) * oscStr;
        }
      } else {
        if (p.id === "chest") {
          dx = dir * (Math.sin(sc * grooveFreq + idx) * (3.8 + aLeg * 2.5) + kick * 3 * marcBoost) * oscStr;
          dy = (-2.4 * Math.abs(Math.sin(sc * grooveFreq + idx))) * oscStr + (-mHeroic * 4.5 + mLament * 4.5) * poseStr;
          scale = 1 + (0.018 * Math.sin(sc * 1.45 + idx) * poseStr) + (0.032 + mHeroic * 0.024) * Math.sin(sc * 3.2 + idx) * oscStr;
          if (isCarillon) {
            dx += barNorm * 9.0 * poseStr;
            dy += strikeImp * 5.5 * poseStr;
          }
        } else if (p.id === "neck" || p.id === "neckLow") {
          dx = dir * (Math.sin(sc * grooveFreq + idx * 0.9) * (7.0 + aLeg * 4.0) + kick * 4.5 * marcBoost) * oscStr;
          dy = (-5 - pitchNorm * 5 - iJump * 7 + mLament * 7) * poseStr;
          rotDeg = dir * Math.sin(sc * grooveFreq + idx) * (4.2 + aLeg * 2.5) * oscStr;
          if (isCarillon) {
            dx += barNorm * 10.0 * poseStr;
            dy += strikeImp * 6.0 * poseStr;
          }
        } else if (p.id === "neckHigh") {
          dx = dir * (Math.sin(sc * grooveFreq + idx * 0.9 - 0.7) * (10 + aLeg * 5) + kick * 5.5 * marcBoost) * oscStr + tremJitter * 0.6;
          dy = (-7 - pitchNorm * 8 - iJump * 11 + mLament * 10) * poseStr;
          rotDeg = dir * Math.sin(sc * grooveFreq + idx - 0.7) * (5 + aLeg * 3) * oscStr;
          if (isCarillon) {
            dx += barNorm * 12.0 * poseStr;
            dy += strikeImp * 7.5 * poseStr;
          }
        } else if (p.id === "head") {
          dx = dir * (Math.sin(sc * grooveFreq + idx * 0.9 - 0.5) * (9 + aLeg * 4.5) + kick * 5.5 * marcBoost) * oscStr + tremJitter;
          dy = (-9 - pitchNorm * 12 - iJump * 14 + mLament * 12 - mHeroic * 8) * poseStr - (kick * 6 * marcBoost) * oscStr;
          rotDeg = dir * (-6 - pitchNorm * 9 + mLament * 11 - mHeroic * 8) * poseStr + dir * Math.sin(sc * 2.8 + idx) * 4.8 * oscStr;
          scale = 1 + (0.03 + anim.mouthOpen * 0.06) * poseStr;
          if (isCarillon) {
            dx += barNorm * 13.0 * poseStr;
            dy += strikeImp * 8.5 * poseStr;
            rotDeg += dir * (strikeImp * 8.0 - pitchNorm * 6.0) * poseStr;
          }
        } else if (p.id === "tail") {
          dx = -dir * (5 * poseStr + Math.cos(sc * (3.2 + aStacc * 1.8) + idx) * 7 * oscStr);
          dy = (Math.sin(sc * (3.2 + aStacc * 1.8) + idx) * (10 - mLament * 5)) * oscStr + mLament * 10 * poseStr;
          rotDeg = -dir * Math.sin(sc * (3.2 + aStacc * 1.8) + idx) * (9 - mLament * 4) * oscStr;
          if (isCarillon) {
            dx -= barNorm * 6.5 * poseStr;
            rotDeg -= dir * strikeImp * 5.5 * poseStr;
          }
        } else if (p.id === "arm") {
          dx = dir * (4.5 * (1 - mLament * 0.5) * poseStr + Math.cos(sc * (3.8 + aStacc * 1.6) + idx) * (6.5 + mHeroic * 4) * oscStr);
          dy = (-8 - mHeroic * 8 + mLament * 12) * poseStr + Math.sin(sc * (3.8 + aStacc * 1.6) + idx) * (8 + aStacc * 3) * oscStr;
          rotDeg = dir * Math.sin(sc * (3.8 + aStacc * 1.6) + idx) * (9 + mHeroic * 4) * oscStr;
          if (isCarillon) {
            dx += dir * (barNorm * 8.0 + strikeImp * 7.0) * poseStr;
            dy += (-10.0 + strikeImp * 20.0) * poseStr;
            rotDeg += dir * (-12.0 + strikeImp * 26.0) * poseStr;
          }
        } else if (p.id === "foot") {
          dy = -Math.abs(Math.sin(sc * (Math.PI * 1.4 + aStacc * 2.0) + idx)) * (4 + aStacc * 3.5 + aMarc * 3) * (1 - mLament * 0.65) * oscStr;
        }
      }
      return {
        id: p.id,
        rx: p.rx,
        ry: p.ry,
        x: p.rx + dx,
        y: p.ry + dy,
        rotDeg,
        scale,
        weight: p.weight,
        locked: false
      };
    });
  }

  function computeFallbackChairArc(n, meshCfg) {
    const cfg = meshCfg || {};
    const radius = clamp(Number(cfg.arcRadius) || 1.0, 0.25, 8.0);
    const spanDeg = clamp(Number(cfg.arcSpanDeg) || 146.0, 10.0, 340.0);
    const centerDeg = Number(cfg.arcCenterDeg) || 0.0;
    const basePos = [Number(cfg.posX) || 0.0, Number(cfg.posY) || 0.0, Number(cfg.posZ) || 0.06];
    const scale = clamp(Number(cfg.scale) || 0.9, 0.05, 10.0);
    const spanRad = (spanDeg * Math.PI) / 180.0;
    const centerRad = (centerDeg * Math.PI) / 180.0;

    const list = [];
    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0.5 : i / (n - 1);
      const angle = centerRad + (frac - 0.5) * spanRad;
      const x = basePos[0] + Math.sin(angle) * radius;
      const z = basePos[2] - Math.cos(angle) * radius;
      const y = basePos[1];
      const yawRad = cfg.arcFaceCenter !== false ? -angle : ((Number(cfg.rotYDeg) || 0.0) * Math.PI) / 180.0;
      const seatH = 0.24 * scale;
      list.push({
        index: i,
        pos: [x, y, z],
        seatPos: [x, y + seatH, z],
        yawRad,
        forward: [-Math.sin(yawRad), 0.0, Math.cos(yawRad)],
        scale,
        chairHeight: 0.44 * scale,
        seatHeight: seatH
      });
    }
    return list;
  }

  window.createH2DinoChoir = function createH2DinoChoir(renderer, opts) {
    const o = opts || {};
    const camera = o.camera || null;
    const mesh3d = o.mesh3d || null;
    const config = o.config || {};
    const userMode = Boolean(o.userMode);

    const params = Object.assign({}, DEFAULTS, o.initialCfg || config.dinoChoir || {});
    const isLowPower = typeof o.lowPower === "boolean" ? o.lowPower : detectLowPowerDevice();
    const dinoCanvasW = isLowPower ? 256 : CANVAS_W;
    const dinoCanvasH = isLowPower ? 300 : CANVAS_H;
    const shadowCanvasW = isLowPower ? 128 : SHADOW_W;
    const shadowCanvasH = isLowPower ? 150 : SHADOW_H;
    const redrawInterval = isLowPower ? (1.0 / 12.0) : REDRAW_INTERVAL;
    const maxRedrawsPerFrame = isLowPower ? 1 : 2;
    const puppetCellSize = isLowPower ? 28 : 18;
    const puppetSubdivStep = isLowPower ? 28 : 16;
    const particleScale = isLowPower ? 0.45 : 1.0;
    const lightQuantStep = isLowPower ? 12 : 40;
    const ellipseSegStep = isLowPower ? 2 : 1;
    const renderQuality = {
      lowPower: isLowPower,
      puppetCellSize,
      puppetSubdivStep
    };
    const SLOT_PREFIX = "h2_dino_choir_";
    const SHADOW_SLOT_ID = "h2_dino_choir_shadows";
    const SNOW_SLOT_ID = "h2_dino_choir_snow";
    const SPINDLE_SLOT_ID = "h2_dino_choir_spindle";
    const FX_SLOT_ID = "h2_dino_choir_fx";
    const STAGE_DIM_SLOT_ID = "h2_dino_choir_stage_dim";
    const STAGE_LIGHTS_SLOT_ID = "h2_dino_choir_stage_lights";
    const TEA_TABLE_SLOT_ID = "h2_dino_choir_tea_table";
    const TEA_SHADOW_SLOT_ID = "h2_dino_choir_tea_shadow";
    const TEA_STEAM_SLOT_ID = "h2_dino_choir_tea_steam";
    const CARILLON_STAND_SLOT_ID = "h2_dino_choir_carillon_stand";
    const CARILLON_PLAYER_SLOT_ID = "h2_dino_choir_carillon_player";
    const CARILLON_SHADOW_SLOT_ID = "h2_dino_choir_carillon_shadow";
    const CARILLON_FX_SLOT_ID = "h2_dino_choir_carillon_fx";

    const dinoSlots = [];
    const timelineVoices = new Array(12).fill(null);
    const localBurstTimers = new Float32Array(12);
    const localBurstNotes = new Array(12).fill(null);
    const initCarillonSp = findSpeciesById(params.carillonSpecies);
    const carillonPlayer = {
      idx: 8,
      baseSpecies: initCarillonSp,
      species: initCarillonSp,
      swapAlpha: 1.0,
      swapWorldPos: null,
      swapTiltDeg: 0.0,
      swapProgress: 0.0,
      anim: makeAnimState(8),
      canvas: makeDinoCanvas(dinoCanvasW, dinoCanvasH),
      shadowCanvas: makeDinoCanvas(shadowCanvasW, shadowCanvasH),
      quadPositions: new Float32Array(18),
      corners: null,
      center: [0.44, 0.3, -0.64],
      right: [1, 0, 0],
      up: [0, 1, 0],
      normal: [0, 0, 1],
      halfW: 0.14,
      halfH: 0.17
    };
    const barGlows = new Float32Array(8);
    let timelineCarillonVoice = null;
    let carillonTimelinePlaying = false;
    let localCarillonBurstTimer = 0.0;
    let localCarillonBurstVoice = null;
    let lastCarillonNoteKey = "";
    let carillonGeomCache = null;
    let carillonGeomKey = "";
    let carillonMeshVersion = 1;
    let carillonShadowPositions = null;
    let carillonShadowColors = null;
    let carillonShadowKey = "";
    let carillonFxPositions = null;
    let carillonFxColors = null;
    let carillonFxClock = 0.0;
    let shadowPositions = null;
    let shadowColors = null;
    let snowPositions = null;
    let snowColors = null;
    let spindlePositions = null;
    let spindleColors = null;
    let fxPositions = null;
    let fxColors = null;
    let stageDimPositions = null;
    let stageDimColors = null;
    let stageDimKey = "";
    let stageLightsPositions = null;
    let stageLightsColors = null;
    let camSwayActive = false;
    let camSwayPhase = 0.0;
    const camSwayCur = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]; // x, y, z, yaw, pitch, roll
    let stageDimPresent = false;
    let stageLightClock = 0.0;
    let fxLocalTime = 0.0;
    let teaShadowPositions = null;
    let teaShadowColors = null;
    let teaShadowKey = "";
    let teaSteamPositions = null;
    let teaSteamColors = null;
    let teaGeomCache = null;
    let teaGeomKey = "";
    let teaMeshVersion = 1;
    let teaAnimPositions = null;
    let teaDancingNow = false;
    let teaDanceOffset = [0.0, 0.0, 0.0];
    let teaSteamClock = 0.0;
    let transitionState = null;
    let snowLocalTime = 0.0;
    let drawAccum = 0.0;
    let dynMeshAccum = 1.0;
    let spatialAccum = 1.0;
    let lastStepDt = 0.016;
    let currentFrameRedrawBudgetLeft = maxRedrawsPerFrame;
    let timelinePlaying = false;
    let userAutoStarted = false;

    function getAudioEngine() {
      return typeof window !== "undefined" ? window.H2AudioEngine : null;
    }

    function syncAudioSettings() {
      const ae = getAudioEngine();
      if (!ae) return;
      if (typeof ae.setMuted === "function") ae.setMuted(!params.enabled || !params.audioEnabled);
      if (typeof ae.setMasterVolume === "function") ae.setMasterVolume(params.volume);
      if (typeof ae.setReverbMix === "function") ae.setReverbMix(params.reverbMix);
      if (typeof ae.setGeorgianIntonation === "function") ae.setGeorgianIntonation(params.georgianIntonation !== false);
      if ((!params.enabled || !params.audioEnabled) && typeof ae.resetSpatialMix === "function") {
        ae.resetSpatialMix();
      }
    }

    function ensureDinoSlots(n) {
      while (dinoSlots.length < n) {
        const idx = dinoSlots.length;
        const sp = DINO_SPECIES[idx % DINO_SPECIES.length];
        dinoSlots.push({
          idx,
          baseSpecies: sp,
          species: sp,
          profileIdx: idx,
          swapAlpha: 1.0,
          swapWorldPos: null,
          waveOffset: null,
          swapTiltDeg: 0.0,
          anim: Object.assign(makeAnimState(idx), {
            redrawAccum: isLowPower ? ((idx / Math.max(1, n)) * redrawInterval) : 0.0
          }),
          canvas: makeDinoCanvas(dinoCanvasW, dinoCanvasH),
          shadowCanvas: makeDinoCanvas(shadowCanvasW, shadowCanvasH),
          quadPositions: new Float32Array(18),
          corners: null,
          center: [0, 0.4, -0.9],
          right: [1, 0, 0],
          up: [0, 1, 0],
          halfW: 0.175,
          halfH: 0.215
        });
      }
    }

    function clearAllSlots() {
      if (!renderer) return;
      for (let i = 0; i < 12; i++) {
        const sid = SLOT_PREFIX + i;
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(sid);
        } else if (typeof renderer.setDynamicTexturedQuad === "function") {
          renderer.setDynamicTexturedQuad(sid, null, null, 0, null, 0, "scene");
        }
      }
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(SHADOW_SLOT_ID);
        renderer.removeSlot(SNOW_SLOT_ID);
        renderer.removeSlot(SPINDLE_SLOT_ID);
        renderer.removeSlot(FX_SLOT_ID);
        renderer.removeSlot(STAGE_DIM_SLOT_ID);
        renderer.removeSlot(STAGE_LIGHTS_SLOT_ID);
        renderer.removeSlot(TEA_TABLE_SLOT_ID);
        renderer.removeSlot(TEA_SHADOW_SLOT_ID);
        renderer.removeSlot(TEA_STEAM_SLOT_ID);
      } else {
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(SHADOW_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(SNOW_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(SPINDLE_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(FX_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(STAGE_DIM_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(STAGE_LIGHTS_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(TEA_SHADOW_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(TEA_STEAM_SLOT_ID, null, null, 0, "scene");
        }
        if (typeof renderer.setSolidMesh === "function") {
          renderer.setSolidMesh(TEA_TABLE_SLOT_ID, null, null, 0, null, 0);
        }
      }
      stageDimPresent = false;
      clearCarillonSlots();
    }

    function clearCarillonSlots() {
      if (!renderer) return;
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(CARILLON_STAND_SLOT_ID);
        renderer.removeSlot(CARILLON_PLAYER_SLOT_ID);
        renderer.removeSlot(CARILLON_SHADOW_SLOT_ID);
        renderer.removeSlot(CARILLON_FX_SLOT_ID);
      } else {
        if (typeof renderer.setSolidMesh === "function") {
          renderer.setSolidMesh(CARILLON_STAND_SLOT_ID, null, null, 0, null, 0);
        }
        if (typeof renderer.setDynamicTexturedQuad === "function") {
          renderer.setDynamicTexturedQuad(CARILLON_PLAYER_SLOT_ID, null, null, 0, null, 0, "scene");
        }
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(CARILLON_SHADOW_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(CARILLON_FX_SLOT_ID, null, null, 0, "scene");
        }
      }
    }

    function computeCarillonPlacement(anchors) {
      const mCfg = config.mesh3d || {};
      const floorY = (anchors && anchors[0] && anchors[0].pos) ? (Number(anchors[0].pos[1]) || 0.0) : (Number(mCfg.posY) || 0.0);
      const baseX = Number(mCfg.posX) || 0.0;
      const standX = baseX + (params.carillonX !== undefined ? Number(params.carillonX) : 0.44);
      const standZ = params.carillonZ !== undefined ? Number(params.carillonZ) : -0.54;
      const scale = clamp(Number(params.carillonScale !== undefined ? params.carillonScale : 1.0) * (Number(params.dinoScale) || 1.0), 0.4, 2.2);
      const yawRad = Math.atan2(-standX, Math.max(0.25, -standZ + 0.35));
      const backX = -Math.sin(yawRad);
      const backZ = -Math.cos(yawRad);
      const playerDist = 0.115 * scale;
      const playerPos = [standX + backX * playerDist, floorY + 0.04 * scale, standZ + backZ * playerDist];
      return {
        floorY,
        standX,
        standZ,
        scale,
        yawRad,
        playerAnchor: {
          pos: [playerPos[0], floorY, playerPos[2]],
          seatPos: playerPos,
          scale: 0.86 * scale,
          yawRad,
          forward: [-backX, 0.0, -backZ]
        }
      };
    }

    function buildCarillonPlayerQuad(anchor, camPos, scaleVal, swapWorldPos, swapTiltDeg, outPositions, anim) {
      const posScale = anchor.scale || (0.86 * scaleVal);
      const isSwapping = Array.isArray(swapWorldPos);
      const pitchTilt = clamp(Number(params.billboardPitchTilt) ?? 0.25, 0.0, 1.0);
      const rawSp = isSwapping ? swapWorldPos : (anchor.seatPos || [0.44, 0.04, -0.64]);
      const animActive = Boolean(!isSwapping && anim && ((anim.singEnv || 0.0) > 0.004 || (anim.carillonStrikePulse || 0.0) > 0.008));
      const strikeP = animActive ? clamp(anim.carillonStrikePulse || 0.0, 0.0, 1.15) : 0.0;
      const barSmooth = animActive ? clamp(anim.carillonBarSmooth !== undefined ? anim.carillonBarSmooth : 3.5, 0.0, 7.0) : 3.5;
      const barNorm = (barSmooth - 3.5) / 3.5;

      const sp = animActive ? [rawSp[0], rawSp[1] + 0.011 * posScale * strikeP, rawSp[2]] : rawSp;
      const dx = camPos[0] - sp[0];
      const dy = camPos[1] - sp[1];
      const dz = camPos[2] - sp[2];
      const toCam = vNorm([dx, dy, dz]);

      let rx = dz;
      let rz = -dx;
      const rLen = Math.hypot(rx, rz);
      if (rLen < 1e-5) {
        rx = 1.0;
        rz = 0.0;
      } else {
        rx /= rLen;
        rz /= rLen;
      }
      const baseRight = [rx, 0.0, rz];
      const camUp = vCross(toCam, baseRight);
      const baseUp = vNorm([
        camUp[0] * pitchTilt,
        (1.0 - pitchTilt) + camUp[1] * pitchTilt,
        camUp[2] * pitchTilt
      ]);

      const strikeTiltDeg = animActive ? (barNorm * 4.5 + ((anim.carillonLastHand || 0) % 2 === 0 ? 1 : -1) * strikeP * 3.5) : 0.0;
      const tiltRad = (((swapTiltDeg || 0.0) + strikeTiltDeg) * Math.PI) / 180.0;
      const ct = Math.cos(tiltRad);
      const st = Math.sin(tiltRad);
      const right = [
        baseRight[0] * ct + baseUp[0] * st,
        baseRight[1] * ct + baseUp[1] * st,
        baseRight[2] * ct + baseUp[2] * st
      ];
      const up = [
        baseUp[0] * ct - baseRight[0] * st,
        baseUp[1] * ct - baseRight[1] * st,
        baseUp[2] * ct - baseRight[2] * st
      ];

      const latShift = animActive ? (barNorm * 0.020 * posScale) : 0.0;
      const halfW = 0.165 * posScale;
      const totalH = 0.40 * posScale;
      const halfH = totalH * 0.5;
      const bx = sp[0] + baseRight[0] * latShift;
      const by = sp[1] - 0.025 * posScale;
      const bz = sp[2] + baseRight[2] * latShift;
      const cx = bx + up[0] * halfH;
      const cy = by + up[1] * halfH;
      const cz = bz + up[2] * halfH;

      const tl = [cx - right[0] * halfW + up[0] * halfH, cy - right[1] * halfW + up[1] * halfH, cz - right[2] * halfW + up[2] * halfH];
      const tr = [cx + right[0] * halfW + up[0] * halfH, cy + right[1] * halfW + up[1] * halfH, cz + right[2] * halfW + up[2] * halfH];
      const br = [cx + right[0] * halfW - up[0] * halfH, cy + right[1] * halfW - up[1] * halfH, cz + right[2] * halfW - up[2] * halfH];
      const bl = [cx - right[0] * halfW - up[0] * halfH, cy - right[1] * halfW - up[1] * halfH, cz - right[2] * halfW - up[2] * halfH];

      const positions = outPositions || new Float32Array(18);
      positions[0] = tl[0]; positions[1] = tl[1]; positions[2] = tl[2];
      positions[3] = tr[0]; positions[4] = tr[1]; positions[5] = tr[2];
      positions[6] = br[0]; positions[7] = br[1]; positions[8] = br[2];
      positions[9] = tl[0]; positions[10] = tl[1]; positions[11] = tl[2];
      positions[12] = br[0]; positions[13] = br[1]; positions[14] = br[2];
      positions[15] = bl[0]; positions[16] = bl[1]; positions[17] = bl[2];

      const cdx = camPos[0] - cx;
      const cdy = camPos[1] - cy;
      const cdz = camPos[2] - cz;
      return {
        positions,
        corners: [tl, tr, br, bl],
        center: [cx, cy, cz],
        basePos: [bx, by, bz],
        right,
        up,
        normal: toCam,
        halfW,
        halfH,
        distSq: cdx * cdx + cdy * cdy + cdz * cdz
      };
    }

    function resolveCarillonVoiceState() {
      const sp = carillonPlayer.species || findSpeciesById(params.carillonSpecies);
      if (localCarillonBurstTimer > 0.0 && localCarillonBurstVoice) {
        return localCarillonBurstVoice;
      }
      if ((carillonTimelinePlaying || timelinePlaying) && timelineCarillonVoice && timelineCarillonVoice.active && timelineCarillonVoice.playing !== false) {
        return Object.assign({}, timelineCarillonVoice, {
          isCarillon: true,
          vowel: "E",
          mouthAmp: clamp((Number(timelineCarillonVoice.intensity) || 0.72) * 0.32, 0.12, 0.45),
          animStyle: sp.defaultStyle
        });
      }
      return {
        active: false,
        isCarillon: true,
        intensity: 0.0,
        vowel: "O",
        animStyle: "idle",
        barIndex: 3,
        malletHand: 0,
        noteProgress: 1.0
      };
    }

    function prepareCarillonFrame(camPos, alpha, anchors, lightState, allowDynMesh) {
      if (!renderer || !params.carillonEnabled) {
        clearCarillonSlots();
        return null;
      }

      const place = computeCarillonPlacement(anchors);
      const nextKey = `${place.standX.toFixed(4)}|${place.floorY.toFixed(4)}|${place.standZ.toFixed(4)}|${place.yawRad.toFixed(4)}|${place.scale.toFixed(4)}`;
      if (!carillonGeomCache || carillonGeomKey !== nextKey) {
        carillonGeomCache = buildCarillonStandGeometry(place.standX, place.floorY, place.standZ, place.yawRad, place.scale);
        carillonMeshVersion++;
        carillonGeomCache.positions._h2Version = carillonMeshVersion;
        carillonGeomCache.uvs._h2Version = carillonMeshVersion;
        carillonGeomKey = nextKey;
      }

      if (typeof renderer.setSolidMesh === "function") {
        renderer.setSolidMesh(
          CARILLON_STAND_SLOT_ID,
          carillonGeomCache.positions,
          carillonGeomCache.uvs,
          carillonGeomCache.vertexCount,
          createCarillonAtlasCanvas(),
          alpha,
          null
        );
      }

      const cvs = resolveCarillonVoiceState();
      const cvsKey = cvs.active ? String(cvs.noteKey || ((cvs.triggerId || "") + ":" + (cvs.noteIdx ?? ""))) : "";
      const wasSettled = Boolean(carillonPlayer.anim.settledRest);
      const voiceChanged = Boolean(cvs.active) !== Boolean(carillonPlayer.anim.prevVoiceActive) || cvsKey !== carillonPlayer.anim.prevRenderedNoteKey;
      carillonPlayer.anim.prevVoiceActive = Boolean(cvs.active);
      carillonPlayer.anim.prevRenderedNoteKey = cvsKey;

      updateAnimState(carillonPlayer.anim, cvs, lastStepDt, 8);

      const quad = buildCarillonPlayerQuad(place.playerAnchor, camPos, place.scale, carillonPlayer.swapWorldPos, carillonPlayer.swapTiltDeg, carillonPlayer.quadPositions, carillonPlayer.anim);
      carillonPlayer.corners = quad.corners;
      carillonPlayer.center = quad.center;
      carillonPlayer.right = quad.right;
      carillonPlayer.up = quad.up;
      carillonPlayer.normal = quad.normal;
      carillonPlayer.halfW = quad.halfW;
      carillonPlayer.halfH = quad.halfH;

      for (let b = 0; b < 8; b++) {
        barGlows[b] *= Math.exp(-lastStepDt * 4.2);
        if (barGlows[b] < 0.01) barGlows[b] = 0.0;
      }
      if (cvs.active && cvsKey && cvsKey !== lastCarillonNoteKey) {
        lastCarillonNoteKey = cvsKey;
        const glowVal = clamp(0.68 + (Number(cvs.intensity) || 0.7) * 0.45, 0.55, 1.2);
        const bars = Array.isArray(cvs.barIndices) && cvs.barIndices.length > 0
          ? cvs.barIndices
          : [clamp(Math.round(Number(cvs.barIndex) || 0), 0, 7)];
        for (let k = 0; k < bars.length; k++) {
          const bIdx = clamp(Math.round(Number(bars[k]) || 0), 0, 7);
          barGlows[bIdx] = glowVal;
        }
      } else if (!cvs.active) {
        lastCarillonNoteKey = "";
      }

      const pinsMoving = Boolean(carillonPlayer.anim.smoothPins && carillonPlayer.anim.smoothPins.some((p) =>
        Math.hypot(p.x - p.rx, p.y - p.ry) > 0.12 || Math.abs(p.rotDeg) > 0.25 || Math.abs(p.scale - 1.0) > 0.003
      ));
      const isAtRestNow = !cvs.active &&
        carillonPlayer.anim.singEnv === 0.0 &&
        carillonPlayer.anim.smoothDyn === 0.0 &&
        (carillonPlayer.anim.gestureEnergy || 0.0) === 0.0 &&
        (carillonPlayer.anim.motionPause || 0.0) === 0.0 &&
        (carillonPlayer.anim.carillonStrikePulse || 0.0) <= 0.008 &&
        carillonPlayer.anim.mouthOpen === 0.0 &&
        carillonPlayer.anim.eyeHappy === 0.0 &&
        carillonPlayer.anim.moodJoy <= 0.008 &&
        carillonPlayer.anim.moodLament <= 0.008 &&
        carillonPlayer.anim.moodWhisper <= 0.008 &&
        carillonPlayer.anim.moodHeroic <= 0.008 &&
        Math.abs(carillonPlayer.anim.onsetKick) === 0.0 &&
        Math.abs(carillonPlayer.anim.squash) === 0.0 &&
        Math.abs(carillonPlayer.anim.headTilt) === 0.0 &&
        Math.abs(carillonPlayer.anim.headPitch) === 0.0 &&
        Math.abs(carillonPlayer.anim.antennaAngle) === 0.0 &&
        (carillonPlayer.anim.transitionMotion || 0.0) <= 0.002 &&
        !pinsMoving;

      const cAnim = carillonPlayer.anim;
      let carillonStageLightCtx = null;
      if (lightState) {
        const carSing = smoothstep(0.02, 0.28, cAnim.singEnv || 0.0);
        let carB = lerp(lightState.carillonIdleBrightness, lightState.activeSingerBrightness, carSing);
        if (lightState.focusMode === "solo" && Array.isArray(lightState.focusSingers) && lightState.focusSingers.length > 0) {
          carB *= 0.78;
        }
        const carLightKey = `${Math.round(lightState.ambientDim * lightQuantStep)}|${Math.round(carB * lightQuantStep)}|${lightState.focusMode}|${lightState.spotColor}|${lightState.dimColor}|${Math.round((lightState.decorWashAlpha || 0) * lightQuantStep * 0.5)}`;
        if (cAnim.lastStageLightKey !== carLightKey) {
          cAnim.lastStageLightKey = carLightKey;
          cAnim.settledRest = false;
          if (!isLowPower || (cAnim.singEnv || 0.0) <= 0.004) {
            cAnim.forceNextDraw = true;
          }
        }
        carillonStageLightCtx = {
          active: true,
          focusMode: lightState.focusMode,
          ambientDim: lightState.ambientDim,
          decorWashAlpha: lightState.decorWashAlpha,
          beamAlpha: lightState.beamAlpha,
          brightness: carB,
          dimColor: lightState.dimColor,
          spotColor: lightState.spotColor
        };
      } else if (cAnim.lastStageLightKey) {
        cAnim.lastStageLightKey = "";
        cAnim.settledRest = false;
        cAnim.forceNextDraw = true;
      }

      cAnim.pendingPuppetDt = (cAnim.pendingPuppetDt || 0.0) + lastStepDt;
      cAnim.redrawAccum = (cAnim.redrawAccum || 0.0) + lastStepDt;
      const wantsCadenceDraw = !isAtRestNow && cAnim.redrawAccum >= redrawInterval;
      const priorityDraw = Boolean(voiceChanged || (isAtRestNow && !wasSettled));
      const optionalDraw = Boolean(cAnim.forceNextDraw || wantsCadenceDraw);
      const redrawCandidate = (priorityDraw || optionalDraw) ? {
        idx: 8,
        isCarillon: true,
        slot: carillonPlayer,
        vs: cvs,
        lightCtx: carillonStageLightCtx,
        isAtRestNow,
        priorityDraw,
        freshStrike: Boolean(cvs.active && voiceChanged)
      } : null;

      if (allowDynMesh !== false && typeof renderer.setDynamicMesh === "function") {
        const effShadow = clamp(Number(params.shadowOpacity ?? 0.68), 0.0, 1.0) * alpha;
        if (params.shadowEnabled !== false && effShadow > 0.005) {
          const nextCarShKey = `${place.standX.toFixed(4)}|${place.floorY.toFixed(4)}|${place.standZ.toFixed(4)}|${place.yawRad.toFixed(4)}|${place.scale.toFixed(4)}|${quad.center[0].toFixed(4)}|${quad.center[1].toFixed(4)}|${quad.center[2].toFixed(4)}|${effShadow.toFixed(3)}`;
          if (carillonShadowKey !== nextCarShKey) {
            carillonShadowKey = nextCarShKey;
            if (!carillonShadowPositions || carillonShadowPositions.length < VERTS_PER_ELLIPSE * 2 * 3) {
              carillonShadowPositions = new Float32Array(VERTS_PER_ELLIPSE * 2 * 3);
              carillonShadowColors = new Float32Array(VERTS_PER_ELLIPSE * 2 * 4);
            }
            const rSh = 16 / 255, gSh = 11 / 255, bSh = 28 / 255;
            const castAngle = Math.atan2(SHADOW_CAST_X, SHADOW_CAST_Z);
            const rCfgSh = config.room || {};
            const rScaleSh = Number(rCfgSh.scale) || 0.001;
            const w2Wall = ((Number(rCfgSh.width) || 2400.0) * 0.5) * rScaleSh;
            const d2Wall = ((Number(rCfgSh.depth) || 2624.0) * 0.5) * rScaleSh;
            let vSh = appendSoftEllipseShadow(
              carillonShadowPositions,
              carillonShadowColors,
              0,
              place.standX + 0.12 * place.scale * SHADOW_CAST_X,
              place.floorY + 0.0048,
              place.standZ + 0.12 * place.scale * SHADOW_CAST_Z,
              carillonGeomCache.halfW * 1.15,
              carillonGeomCache.halfD * 1.45,
              place.yawRad,
              0.46 * effShadow,
              rSh, gSh, bSh,
              ellipseSegStep
            );
            const insideRoom = Math.abs(quad.center[0]) <= w2Wall + 0.04 && Math.abs(quad.center[2]) <= d2Wall + 0.04;
            const hAboveFloor = Math.max(0.12, quad.center[1] - place.floorY);
            vSh = appendSoftEllipseShadow(
              carillonShadowPositions,
              carillonShadowColors,
              vSh,
              quad.center[0] + hAboveFloor * SHADOW_CAST_X,
              place.floorY + 0.0052,
              quad.center[2] + hAboveFloor * SHADOW_CAST_Z,
              quad.halfW * 0.92,
              quad.halfW * 0.85 + quad.halfH * 0.36,
              castAngle,
              insideRoom ? 0.44 * effShadow : 0.0,
              rSh, gSh, bSh,
              ellipseSegStep
            );
            renderer.setDynamicMesh(CARILLON_SHADOW_SLOT_ID, carillonShadowPositions, carillonShadowColors, vSh, "scene");
          }
        } else {
          carillonShadowKey = "";
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(CARILLON_SHADOW_SLOT_ID);
          } else {
            renderer.setDynamicMesh(CARILLON_SHADOW_SLOT_ID, null, null, 0, "scene");
          }
        }

        let anyGlow = false;
        for (let b = 0; b < 8; b++) {
          if (barGlows[b] > 0.01) { anyGlow = true; break; }
        }
        if (anyGlow && alpha > 0.02 && carillonGeomCache.barCenters.length === 8) {
          const vertsPerBar = 12; // 2 losanges dorés par tube actif
          const needed = 8 * vertsPerBar;
          if (!carillonFxPositions || carillonFxPositions.length < needed * 3) {
            carillonFxPositions = new Float32Array(needed * 3);
            carillonFxColors = new Float32Array(needed * 4);
          }
          let vFx = 0;
          for (let b = 0; b < 8; b++) {
            const g = barGlows[b];
            if (g <= 0.01) continue;
            const bc = carillonGeomCache.barCenters[b];
            const dx = camPos[0] - bc[0];
            const dz = camPos[2] - bc[2];
            const dLen = Math.hypot(dx, dz) || 1.0;
            const rx = dz / dLen;
            const rz = -dx / dLen;
            for (let k = 0; k < 2; k++) {
              const ang = carillonFxClock * 3.8 + b * 0.9 + k * Math.PI;
              const offR = Math.cos(ang) * 0.018 * place.scale;
              const offY = (0.015 + Math.sin(ang * 1.4) * 0.022 + (1.0 - Math.min(1.0, g)) * 0.03) * place.scale;
              const px = bc[0] + rx * offR;
              const py = bc[1] + offY;
              const pz = bc[2] + rz * offR;
              const sz = (0.011 + 0.008 * Math.min(1.0, g)) * place.scale;
              const aFx = clamp(g * 0.88 * alpha, 0.0, 0.95);
              const pts = [
                [0, sz * 1.4], [sz * 0.85, 0], [0, -sz * 1.4],
                [0, sz * 1.4], [0, -sz * 1.4], [-sz * 0.85, 0]
              ];
              for (let vi = 0; vi < 6; vi++) {
                const pOff = vFx * 3;
                const cOff = vFx * 4;
                carillonFxPositions[pOff] = px + rx * pts[vi][0];
                carillonFxPositions[pOff + 1] = py + pts[vi][1];
                carillonFxPositions[pOff + 2] = pz + rz * pts[vi][0];
                carillonFxColors[cOff] = 1.0;
                carillonFxColors[cOff + 1] = k === 0 ? 0.90 : 0.97;
                carillonFxColors[cOff + 2] = k === 0 ? 0.34 : 0.72;
                carillonFxColors[cOff + 3] = aFx;
                vFx++;
              }
            }
          }
          renderer.setDynamicMesh(CARILLON_FX_SLOT_ID, carillonFxPositions, carillonFxColors, vFx, "scene");
        } else if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(CARILLON_FX_SLOT_ID);
        } else {
          renderer.setDynamicMesh(CARILLON_FX_SLOT_ID, null, null, 0, "scene");
        }
      }

      return { slotId: CARILLON_PLAYER_SLOT_ID, idx: 8, slot: carillonPlayer, quad, anchor: place.playerAnchor, redrawCandidate };
    }

    function computeChairAnchors() {
      const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
      if (params.followMesh3d && mesh3d && typeof mesh3d.getInstanceTransforms === "function") {
        const list = mesh3d.getInstanceTransforms();
        if (Array.isArray(list) && list.length > 0) {
          return list.slice(0, n);
        }
      }
      return computeFallbackChairArc(n, config.mesh3d || {});
    }

    function getCameraPose() {
      if (camera && typeof camera.getEffectivePose === "function") {
        return camera.getEffectivePose();
      }
      return {
        position: [0.0, 0.6, 0.0],
        direction: [0.0, 0.0, -1.0],
        up: [0.0, 1.0, 0.0]
      };
    }

    function resolveSeatProfile(idx, profileIdxOverride) {
      const pIdx = profileIdxOverride !== undefined ? profileIdxOverride : idx;
      const custom = Array.isArray(params.seatProfiles) && params.seatProfiles[idx] && profileIdxOverride === undefined ? params.seatProfiles[idx] : null;
      const raw = custom || DEFAULT_SEAT_PROFILES[pIdx % DEFAULT_SEAT_PROFILES.length];
      const sizeVar = clamp(params.sizeVariety !== undefined ? Number(params.sizeVariety) : 1.0, 0.0, 1.5);
      const posVar = clamp(params.positionVariety !== undefined ? Number(params.positionVariety) : 1.0, 0.0, 1.5);
      const baseFwd = Number(params.planeForwardOffset ?? 0.045);
      const rawScaleMult = Number(raw.scaleMult !== undefined ? raw.scaleMult : 1.0);
      const rawScaleX = Number(raw.scaleX !== undefined ? raw.scaleX : 1.0);
      const rawScaleY = Number(raw.scaleY !== undefined ? raw.scaleY : 1.0);
      return {
        scaleMult: clamp(1.0 + (rawScaleMult - 1.0) * sizeVar, 0.35, 2.4),
        scaleX: clamp(1.0 + (rawScaleX - 1.0) * sizeVar, 0.65, 1.6),
        scaleY: clamp(1.0 + (rawScaleY - 1.0) * sizeVar, 0.65, 1.6),
        offsetX: (Number(raw.offsetX) || 0.0) * posVar,
        offsetY: (Number(raw.offsetY) || 0.0) * posVar,
        offsetFwd: baseFwd + ((raw.offsetFwd !== undefined ? Number(raw.offsetFwd) : baseFwd) - baseFwd) * posVar,
        tiltDeg: (Number(raw.tiltDeg) || 0.0) * posVar
      };
    }

    function getRoomCornerPos(exitDir, floorY, heightOff) {
      const rCfg = config.room || {};
      const rScale = Number(rCfg.scale) || 0.001;
      const w2 = ((Number(rCfg.width) || 2400.0) * 0.5) * rScale;
      const d2 = ((Number(rCfg.depth) || 2624.0) * 0.5) * rScale;
      const dir = exitDir >= 0 ? 1 : -1;
      return [dir * (w2 + 0.16), floorY + (heightOff || 0.0), -(d2 + 0.16)];
    }

    function buildBillboardQuad(anchor, camPos, idx, swapWorldPos, swapTiltDeg, profileIdxOverride, waveOffset, outPositions, turnYawDeg, speciesOverride) {
      const prof = resolveSeatProfile(idx || 0, profileIdxOverride);
      const posScale = anchor.scale || 1.0;
      const baseScale = clamp(Number(params.dinoScale) || 1.0, 0.25, 3.0) * posScale;
      const effScaleX = baseScale * prof.scaleMult * prof.scaleX;
      const effScaleY = baseScale * prof.scaleMult * prof.scaleY;
      const headroomPadY = getSpeciesHeadroomPadY(speciesOverride);
      const headroomRatio = (CANVAS_H + headroomPadY) / CANVAS_H;
      const seatOffY = Number(params.seatOffsetY) || 0.0;
      const isSwapping = Array.isArray(swapWorldPos);
      const fwdOff = isSwapping ? 0.0 : prof.offsetFwd * baseScale;
      const pitchTilt = clamp(Number(params.billboardPitchTilt) ?? 0.25, 0.0, 1.0);

      const sp = isSwapping ? swapWorldPos : (anchor.seatPos || anchor.pos || [0, 0.2, -0.9]);
      const dx = camPos[0] - sp[0];
      const dy = camPos[1] - sp[1];
      const dz = camPos[2] - sp[2];
      const toCam = vNorm([dx, dy, dz]);

      let rx = dz;
      let rz = -dx;
      const rLen = Math.hypot(rx, rz);
      if (rLen < 1e-5) {
        rx = 1.0;
        rz = 0.0;
      } else {
        rx /= rLen;
        rz /= rLen;
      }
      const turnDeg = Number(turnYawDeg) || 0.0;
      let baseRight = [rx, 0.0, rz];
      let quadNormal = toCam;
      if (Math.abs(turnDeg) > 1e-4) {
        const turnRad = (turnDeg * Math.PI) / 180.0;
        const hLen = Math.hypot(dx, dz);
        const hCamX = hLen > 1e-5 ? dx / hLen : 0.0;
        const hCamZ = hLen > 1e-5 ? dz / hLen : 1.0;
        const cosTurn = Math.cos(turnRad);
        const sinTurn = Math.sin(turnRad);
        baseRight = [
          rx * cosTurn + hCamX * sinTurn,
          0.0,
          rz * cosTurn + hCamZ * sinTurn
        ];
        quadNormal = vNorm([
          toCam[0] * cosTurn - rx * sinTurn,
          toCam[1],
          toCam[2] * cosTurn - rz * sinTurn
        ]);
      }
      const camUp = vCross(toCam, [rx, 0.0, rz]);
      const baseUp = vNorm([
        camUp[0] * pitchTilt,
        (1.0 - pitchTilt) + camUp[1] * pitchTilt,
        camUp[2] * pitchTilt
      ]);

      const tiltRad = ((prof.tiltDeg + (swapTiltDeg || 0.0)) * Math.PI) / 180.0;
      const ct = Math.cos(tiltRad);
      const st = Math.sin(tiltRad);
      const right = [
        baseRight[0] * ct + baseUp[0] * st,
        baseRight[1] * ct + baseUp[1] * st,
        baseRight[2] * ct + baseUp[2] * st
      ];
      const up = [
        baseUp[0] * ct - baseRight[0] * st,
        baseUp[1] * ct - baseRight[1] * st,
        baseUp[2] * ct - baseRight[2] * st
      ];

      const halfW = 0.175 * effScaleX;
      const totalH = 0.43 * effScaleY * headroomRatio;
      const offX = isSwapping ? 0.0 : prof.offsetX * posScale;
      // Ancrage garanti sur l'assise de la chaise : jamais de flottement positif au-dessus du support
      const offY = isSwapping ? 0.0 : Math.min(0.0, prof.offsetY * posScale);
      const wx = Array.isArray(waveOffset) ? (Number(waveOffset[0]) || 0.0) : 0.0;
      const wy = Array.isArray(waveOffset) ? (Number(waveOffset[1]) || 0.0) : 0.0;
      const wz = Array.isArray(waveOffset) ? (Number(waveOffset[2]) || 0.0) : 0.0;
      const bx = sp[0] + toCam[0] * fwdOff + baseRight[0] * offX + wx;
      const by = sp[1] + seatOffY + offY - 0.042 * effScaleY + wy;
      const bz = sp[2] + toCam[2] * fwdOff + baseRight[2] * offX + wz;

      const cx = bx + up[0] * (totalH * 0.5);
      const cy = by + up[1] * (totalH * 0.5);
      const cz = bz + up[2] * (totalH * 0.5);
      const halfH = totalH * 0.5;

      const tl = [cx - right[0] * halfW + up[0] * halfH, cy - right[1] * halfW + up[1] * halfH, cz - right[2] * halfW + up[2] * halfH];
      const tr = [cx + right[0] * halfW + up[0] * halfH, cy + right[1] * halfW + up[1] * halfH, cz + right[2] * halfW + up[2] * halfH];
      const br = [cx + right[0] * halfW - up[0] * halfH, cy + right[1] * halfW - up[1] * halfH, cz + right[2] * halfW - up[2] * halfH];
      const bl = [cx - right[0] * halfW - up[0] * halfH, cy - right[1] * halfW - up[1] * halfH, cz - right[2] * halfW - up[2] * halfH];

      const positions = outPositions || new Float32Array(18);
      positions[0] = tl[0]; positions[1] = tl[1]; positions[2] = tl[2];
      positions[3] = tr[0]; positions[4] = tr[1]; positions[5] = tr[2];
      positions[6] = br[0]; positions[7] = br[1]; positions[8] = br[2];
      positions[9] = tl[0]; positions[10] = tl[1]; positions[11] = tl[2];
      positions[12] = br[0]; positions[13] = br[1]; positions[14] = br[2];
      positions[15] = bl[0]; positions[16] = bl[1]; positions[17] = bl[2];

      const cdx = camPos[0] - cx;
      const cdy = camPos[1] - cy;
      const cdz = camPos[2] - cz;
      const distSq = cdx * cdx + cdy * cdy + cdz * cdz;
      return {
        positions,
        corners: [tl, tr, br, bl],
        center: [cx, cy, cz],
        basePos: [bx, by, bz],
        right,
        up,
        normal: quadNormal,
        halfW,
        halfH,
        scaleMult: prof.scaleMult,
        seatOffset: [prof.offsetX, prof.offsetY, prof.offsetFwd, prof.tiltDeg],
        distSq
      };
    }

    function resolveVoiceState(idx) {
      const slot = dinoSlots[idx];
      const sp = (slot && slot.species) || DINO_SPECIES[idx % DINO_SPECIES.length];
      if (localBurstTimers[idx] > 0.0) {
        return localBurstNotes[idx] || {
          dinoIdx: idx,
          active: true,
          intensity: clamp(localBurstTimers[idx] / 0.65, 0.25, 1.0),
          vowel: "A",
          animStyle: sp.defaultStyle,
          ornament: sp.isAlien ? "krimanchuli" : "bell",
          pitchNorm: 0.6
        };
      }
      if (timelinePlaying) {
        const tl = timelineVoices[idx];
        if (tl && tl.active && tl.playing !== false) return tl;
      }
      return { dinoIdx: idx, active: false, intensity: 0.0, vowel: "O", animStyle: "idle" };
    }

    function updateSnowMesh(camPos, snowState, lightState) {
      if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
      const intensity = snowState && snowState.active ? clamp(Number(snowState.intensity) || 0.0, 0.0, 1.5) : 0.0;
      if (intensity <= 0.002) {
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(SNOW_SLOT_ID);
        } else {
          renderer.setDynamicMesh(SNOW_SLOT_ID, null, null, 0, "scene");
        }
        return;
      }

      const fxBoost = lightState ? clamp(Number(lightState.fxBoost) || 1.0, 0.6, 1.65) : 1.0;
      const boostTint = clamp((fxBoost - 1.0) * 0.45, 0.0, 0.35);
      const rawCount = clamp(Math.round(Number(snowState.flakeCount) || 220), 12, SNOW_FLAKE_COUNT);
      const count = isLowPower ? Math.max(12, Math.round(rawCount * particleScale)) : rawCount;
      const vertsPerFlake = 6; // Étoile hexagonale papier découpé = 2 triangles inversés
      const neededVerts = count * vertsPerFlake;
      if (!snowPositions || snowPositions.length < neededVerts * 3) {
        snowPositions = new Float32Array(SNOW_FLAKE_COUNT * vertsPerFlake * 3);
        snowColors = new Float32Array(SNOW_FLAKE_COUNT * vertsPerFlake * 4);
      }

      const t = Number(snowState.localTime !== undefined ? snowState.localTime : snowLocalTime) || 0.0;
      const wind = Number(snowState.wind !== undefined ? snowState.wind : 0.22);
      const speedScale = Number(snowState.speed !== undefined ? snowState.speed : 0.48) / 0.48;
      const variant = String(snowState.variant || "snow");
      const heightSpan = 1.50;
      const yMin = 0.02;
      let vCursor = 0;

      if (variant === "breton_gust") {
        const widthSpan = 2.36;
        const xMin = -widthSpan * 0.5;
        const windDir = wind >= 0 ? 1.0 : -1.0;
        const windMag = Math.max(0.4, Math.abs(wind));

        for (let i = 0; i < count; i++) {
          const f = SNOW_FLAKES[i];
          const rawX = f.x0 + t * (0.72 + f.speed * 0.9) * windMag * windDir;
          const px = ((rawX - xMin) % widthSpan + widthSpan) % widthSpan + xMin;
          const rawY = f.y0 + Math.sin(t * (2.2 + f.swayFreq) + f.phase + f.x0 * 2.4) * 0.14 + t * 0.08 * speedScale;
          const wrapY = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          const pz = f.z0 + Math.cos(t * f.swayFreq * 1.1 + f.phase) * f.swayAmpZ * 1.4;

          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;

          const topFade = smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, wrapY);
          const floorFade = smoothstep(yMin, yMin + 0.12, wrapY);
          const alpha = clamp(f.alpha * intensity * topFade * floorFade * fxBoost, 0.0, 1.0);
          const rot = f.phase + t * f.spinSpeed * 2.8;
          const sz = f.size;
          const hw = sz * 0.62;
          const hh = sz * 1.48;
          const cr = Math.cos(rot);
          const sr = Math.sin(rot);
          const pal = BRETON_GUST_PALETTE[i % BRETON_GUST_PALETTE.length];

          // Losange / pétale d'ajonc papier découpé = 2 triangles partageant l'axe central
          const localPts = [
            [0, hh], [hw, 0], [0, -hh],
            [0, hh], [0, -hh], [-hw, 0]
          ];
          for (let k = 0; k < 6; k++) {
            const ox = localPts[k][0];
            const oy = localPts[k][1];
            const lx = ox * cr - oy * sr;
            const ly = ox * sr + oy * cr;
            const pOff = vCursor * 3;
            const cOff = vCursor * 4;
            snowPositions[pOff] = px + rx * lx;
            snowPositions[pOff + 1] = wrapY + ly;
            snowPositions[pOff + 2] = pz + rz * lx;
            snowColors[cOff] = lerp(pal[0], 1.0, boostTint);
            snowColors[cOff + 1] = lerp(pal[1], 1.0, boostTint);
            snowColors[cOff + 2] = lerp(pal[2], 1.0, boostTint);
            snowColors[cOff + 3] = alpha;
            vCursor++;
          }
        }

        renderer.setDynamicMesh(SNOW_SLOT_ID, snowPositions, snowColors, vCursor, "scene");
        return;
      }

      if (variant === "spindle_vortex") {
        const windDir = wind >= 0 ? 1.0 : -1.0;
        const windMag = Math.max(0.45, Math.abs(wind));
        for (let i = 0; i < count; i++) {
          const f = SNOW_FLAKES[i];
          const r = 0.24 + ((i * 0.6180339887) % 1.0) * 0.96;
          const rawY = f.y0 + t * (0.22 + f.speed * 0.36) * speedScale;
          const wrapY = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          const theta = f.phase + (i % 2 === 0 ? 0.0 : Math.PI) + t * (1.35 + f.speed * 1.45) * windMag * windDir + wrapY * 2.2;
          const px = Math.cos(theta) * r;
          const pz = -0.32 + Math.sin(theta) * r;

          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;

          const topFade = smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, wrapY);
          const floorFade = smoothstep(yMin, yMin + 0.12, wrapY);
          const alpha = clamp(f.alpha * intensity * topFade * floorFade * fxBoost, 0.0, 1.0);
          const rot = f.phase + t * f.spinSpeed * 3.2;
          const sz = f.size;
          const hw = sz * 0.54;
          const hh = sz * 1.65;
          const cr = Math.cos(rot);
          const sr = Math.sin(rot);
          const pal = SPINDLE_VORTEX_PALETTE[i % SPINDLE_VORTEX_PALETTE.length];

          const localPts = [
            [0, hh], [hw, 0], [0, -hh],
            [0, hh], [0, -hh], [-hw, 0]
          ];
          for (let k = 0; k < 6; k++) {
            const ox = localPts[k][0];
            const oy = localPts[k][1];
            const lx = ox * cr - oy * sr;
            const ly = ox * sr + oy * cr;
            const pOff = vCursor * 3;
            const cOff = vCursor * 4;
            snowPositions[pOff] = px + rx * lx;
            snowPositions[pOff + 1] = wrapY + ly;
            snowPositions[pOff + 2] = pz + rz * lx;
            snowColors[cOff] = lerp(pal[0], 1.0, boostTint);
            snowColors[cOff + 1] = lerp(pal[1], 1.0, boostTint);
            snowColors[cOff + 2] = lerp(pal[2], 1.0, boostTint);
            snowColors[cOff + 3] = alpha;
            vCursor++;
          }
        }

        renderer.setDynamicMesh(SNOW_SLOT_ID, snowPositions, snowColors, vCursor, "scene");
        return;
      }

      for (let i = 0; i < count; i++) {
        const f = SNOW_FLAKES[i];
        const rawY = f.y0 - t * f.speed * speedScale;
        const wrapY = ((rawY % heightSpan) + heightSpan) % heightSpan + yMin;
        const px = f.x0 + Math.sin(t * f.swayFreq + f.phase) * f.swayAmpX + Math.sin(t * 0.45 + f.phase * 0.7) * wind * 0.35;
        const pz = f.z0 + Math.cos(t * f.swayFreq * 0.8 + f.phase) * f.swayAmpZ;

        const dx = camPos[0] - px;
        const dz = camPos[2] - pz;
        const dLen = Math.hypot(dx, dz) || 1.0;
        const rx = dz / dLen;
        const rz = -dx / dLen;

        const topFade = smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, wrapY);
        const floorFade = smoothstep(yMin, yMin + 0.12, wrapY);
        const alpha = clamp(f.alpha * intensity * topFade * floorFade * fxBoost, 0.0, 1.0);
        const rot = f.phase + t * f.spinSpeed;
        const sz = f.size;

        for (let tri = 0; tri < 2; tri++) {
          const baseAng = rot + (tri === 1 ? Math.PI / 3.0 : 0.0);
          for (let k = 0; k < 3; k++) {
            const ang = baseAng + (k * Math.PI * 2.0) / 3.0;
            const lx = Math.cos(ang) * sz;
            const ly = Math.sin(ang) * sz;
            const pOff = vCursor * 3;
            const cOff = vCursor * 4;
            snowPositions[pOff] = px + rx * lx;
            snowPositions[pOff + 1] = wrapY + ly;
            snowPositions[pOff + 2] = pz + rz * lx;
            snowColors[cOff] = lerp(f.r, 1.0, boostTint);
            snowColors[cOff + 1] = lerp(f.g, 1.0, boostTint);
            snowColors[cOff + 2] = lerp(f.b, 1.0, boostTint);
            snowColors[cOff + 3] = alpha;
            vCursor++;
          }
        }
      }

      renderer.setDynamicMesh(SNOW_SLOT_ID, snowPositions, snowColors, vCursor, "scene");
    }

    function updateSpindleRibbons(camPos, spindleState, items, anchors, lightState) {
      if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
      const intensity = spindleState && spindleState.active ? clamp(Number(spindleState.intensity) || 0.0, 0.0, 1.5) : 0.0;
      if (intensity <= 0.002 || !items || items.length === 0) {
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(SPINDLE_SLOT_ID);
        } else {
          renderer.setDynamicMesh(SPINDLE_SLOT_ID, null, null, 0, "scene");
        }
        return;
      }

      const fxBoost = lightState ? clamp(Number(lightState.fxBoost) || 1.0, 0.6, 1.65) : 1.0;
      const boostTint = clamp((fxBoost - 1.0) * 0.45, 0.0, 0.35);
      const segs = 10;
      const neededVerts = items.length * segs * 6;
      if (!spindlePositions || spindlePositions.length < neededVerts * 3) {
        spindlePositions = new Float32Array(neededVerts * 3);
        spindleColors = new Float32Array(neededVerts * 4);
      }

      const tblX = Number(params.teaTableX) || 0.0;
      const tblZ = Number(params.teaTableZ !== undefined ? params.teaTableZ : -0.44);
      const floorY = (anchors && anchors[0] && anchors[0].pos) ? (Number(anchors[0].pos[1]) || 0.0) : 0.0;
      const t = Number(spindleState.localTime !== undefined ? spindleState.localTime : snowLocalTime) || 0.0;
      const hubY = floorY + 0.36 + Math.sin(t * 2.6) * 0.035;
      const gold = [0.984, 0.749, 0.141];
      const linen = [0.996, 0.953, 0.780];
      let vCursor = 0;

      for (let sIdx = 0; sIdx < items.length; sIdx++) {
        const it = items[sIdx];
        const dstX = it.quad.center[0];
        const dstY = it.quad.center[1] - it.quad.halfH * 0.08;
        const dstZ = it.quad.center[2];
        const dx = dstX - tblX;
        const dz = dstZ - tblZ;
        const hLen = Math.hypot(dx, dz) || 1.0;
        const tx = dz / hLen;
        const tz = -dx / hLen;
        const col = (it.idx % 2 === 0) ? gold : linen;

        for (let sg = 0; sg < segs; sg++) {
          const f0 = sg / segs;
          const f1 = (sg + 1) / segs;
          const env0 = Math.sin(f0 * Math.PI);
          const env1 = Math.sin(f1 * Math.PI);
          const lift0 = env0 * (0.14 + 0.04 * Math.sin(t * 3.4 + it.idx));
          const lift1 = env1 * (0.14 + 0.04 * Math.sin(t * 3.4 + it.idx));
          const lat0 = Math.sin(f0 * Math.PI * 2.0 - t * 4.2 + it.idx * 0.9) * 0.045 * env0;
          const lat1 = Math.sin(f1 * Math.PI * 2.0 - t * 4.2 + it.idx * 0.9) * 0.045 * env1;

          const p0x = lerp(tblX, dstX, f0) + tx * lat0;
          const p0y = lerp(hubY, dstY, f0) + lift0;
          const p0z = lerp(tblZ, dstZ, f0) + tz * lat0;
          const p1x = lerp(tblX, dstX, f1) + tx * lat1;
          const p1y = lerp(hubY, dstY, f1) + lift1;
          const p1z = lerp(tblZ, dstZ, f1) + tz * lat1;

          const cdx = camPos[0] - p0x;
          const cdz = camPos[2] - p0z;
          const cLen = Math.hypot(cdx, cdz) || 1.0;
          const rx = cdz / cLen;
          const rz = -cdx / cLen;

          const w0 = 0.005 + 0.008 * env0;
          const w1 = 0.005 + 0.008 * env1;
          const a0 = clamp(intensity * (0.35 + 0.55 * env0) * fxBoost, 0.0, 0.96);
          const a1 = clamp(intensity * (0.35 + 0.55 * env1) * fxBoost, 0.0, 0.96);

          const verts = [
            [p0x - rx * w0, p0y, p0z - rz * w0, a0],
            [p0x + rx * w0, p0y, p0z + rz * w0, a0],
            [p1x + rx * w1, p1y, p1z + rz * w1, a1],
            [p0x - rx * w0, p0y, p0z - rz * w0, a0],
            [p1x + rx * w1, p1y, p1z + rz * w1, a1],
            [p1x - rx * w1, p1y, p1z - rz * w1, a1]
          ];
          for (let k = 0; k < 6; k++) {
            const pOff = vCursor * 3;
            const cOff = vCursor * 4;
            spindlePositions[pOff] = verts[k][0];
            spindlePositions[pOff + 1] = verts[k][1];
            spindlePositions[pOff + 2] = verts[k][2];
            spindleColors[cOff] = lerp(col[0], 1.0, boostTint);
            spindleColors[cOff + 1] = lerp(col[1], 1.0, boostTint);
            spindleColors[cOff + 2] = lerp(col[2], 1.0, boostTint);
            spindleColors[cOff + 3] = verts[k][3];
            vCursor++;
          }
        }
      }

      renderer.setDynamicMesh(SPINDLE_SLOT_ID, spindlePositions, spindleColors, vCursor, "scene");
    }

    function updateChoirFxMesh(camPos, fxState, lightState, alpha) {
      if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
      const rawIntensity = fxState && fxState.active ? clamp(Number(fxState.intensity) || 0.0, 0.0, 1.5) : 0.0;
      if (rawIntensity <= 0.002) {
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(FX_SLOT_ID);
        } else {
          renderer.setDynamicMesh(FX_SLOT_ID, null, null, 0, "scene");
        }
        return;
      }

      const fxBoost = lightState ? clamp(Number(lightState.fxBoost) || 1.0, 0.6, 1.65) : 1.0;
      const boostTint = clamp((fxBoost - 1.0) * 0.40, 0.0, 0.35);
      const intensity = rawIntensity * fxBoost * clamp(alpha, 0.0, 1.0);
      const variant = String(fxState.variant || "embers");
      const rawCount = clamp(Math.round(Number(fxState.count) || 150), 12, FX_MAX_COUNT);
      const count = isLowPower ? Math.max(12, Math.round(rawCount * particleScale)) : rawCount;
      const t = Number(fxState.localTime !== undefined ? fxState.localTime : fxLocalTime) || 0.0;
      const speedScale = clamp(Number(fxState.speed !== undefined ? fxState.speed : 0.65), 0.1, 2.5);
      const colA = hexToRgb01(fxState.color || "#ffbe5c");
      const colB = hexToRgb01(fxState.colorAlt || "#fde047");

      const maxVerts = Math.max(FX_MAX_COUNT * 6, 1800);
      if (!fxPositions || fxPositions.length < maxVerts * 3) {
        fxPositions = new Float32Array(maxVerts * 3);
        fxColors = new Float32Array(maxVerts * 4);
      }

      let vCursor = 0;
      const pushVert = (px, py, pz, r, g, b, a) => {
        const pOff = vCursor * 3;
        const cOff = vCursor * 4;
        fxPositions[pOff] = px;
        fxPositions[pOff + 1] = py;
        fxPositions[pOff + 2] = pz;
        fxColors[cOff] = r;
        fxColors[cOff + 1] = g;
        fxColors[cOff + 2] = b;
        fxColors[cOff + 3] = a;
        vCursor++;
      };

      const heightSpan = 1.42;
      const yMin = 0.05;

      if (variant === "aurora") {
        const ribbonCount = 4;
        const segs = 18;
        for (let rIdx = 0; rIdx < ribbonCount; rIdx++) {
          const baseRadius = 0.90 + rIdx * 0.06;
          const baseY = 0.62 + (rIdx % 2) * 0.10;
          const ribbonH = 0.68;
          const phase = rIdx * 1.57;
          const mixCol = rIdx / Math.max(1, ribbonCount - 1);
          const rc = lerp(colA[0], colB[0], mixCol);
          const gc = lerp(colA[1], colB[1], mixCol);
          const bc = lerp(colA[2], colB[2], mixCol);

          for (let s = 0; s < segs; s++) {
            const u0 = s / segs;
            const u1 = (s + 1) / segs;
            const th0 = u0 * Math.PI * 2.0 + phase + t * 0.14 * speedScale * (rIdx % 2 === 0 ? 1 : -1);
            const th1 = u1 * Math.PI * 2.0 + phase + t * 0.14 * speedScale * (rIdx % 2 === 0 ? 1 : -1);
            const rad0 = baseRadius + Math.sin(u0 * Math.PI * 4.0 + t * 1.1 * speedScale + phase) * 0.12;
            const rad1 = baseRadius + Math.sin(u1 * Math.PI * 4.0 + t * 1.1 * speedScale + phase) * 0.12;
            const x0 = Math.cos(th0) * rad0;
            const z0 = -0.18 + Math.sin(th0) * rad0;
            const x1 = Math.cos(th1) * rad1;
            const z1 = -0.18 + Math.sin(th1) * rad1;
            const waveY0 = Math.sin(u0 * Math.PI * 6.0 - t * 1.6 * speedScale + rIdx) * 0.08;
            const waveY1 = Math.sin(u1 * Math.PI * 6.0 - t * 1.6 * speedScale + rIdx) * 0.08;
            const yBot0 = baseY + waveY0;
            const yBot1 = baseY + waveY1;
            const yMid0 = yBot0 + ribbonH * 0.45;
            const yMid1 = yBot1 + ribbonH * 0.45;
            const yTop0 = yBot0 + ribbonH;
            const yTop1 = yBot1 + ribbonH;

            const shimmer0 = 0.65 + 0.35 * Math.sin(u0 * Math.PI * 4.0 + t * 2.1 + rIdx);
            const shimmer1 = 0.65 + 0.35 * Math.sin(u1 * Math.PI * 4.0 + t * 2.1 + rIdx);
            const aMid0 = clamp(0.24 * intensity * shimmer0, 0.0, 0.46);
            const aMid1 = clamp(0.24 * intensity * shimmer1, 0.0, 0.46);
            const r0 = lerp(rc, colB[0], 0.5 + 0.5 * Math.sin(u0 * Math.PI * 2.0 + t));
            const g0 = lerp(gc, colB[1], 0.5 + 0.5 * Math.sin(u0 * Math.PI * 2.0 + t));
            const b0 = lerp(bc, colB[2], 0.5 + 0.5 * Math.sin(u0 * Math.PI * 2.0 + t));

            // Bande basse (bot alpha=0 -> mid alpha=aMid)
            pushVert(x0, yBot0, z0, r0, g0, b0, 0.0);
            pushVert(x1, yBot1, z1, r0, g0, b0, 0.0);
            pushVert(x1, yMid1, z1, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid1);
            pushVert(x0, yBot0, z0, r0, g0, b0, 0.0);
            pushVert(x1, yMid1, z1, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid1);
            pushVert(x0, yMid0, z0, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid0);

            // Bande haute (mid alpha=aMid -> top alpha=0)
            pushVert(x0, yMid0, z0, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid0);
            pushVert(x1, yMid1, z1, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid1);
            pushVert(x1, yTop1, z1, r0, g0, b0, 0.0);
            pushVert(x0, yMid0, z0, lerp(r0, 1.0, boostTint), lerp(g0, 1.0, boostTint), lerp(b0, 1.0, boostTint), aMid0);
            pushVert(x1, yTop1, z1, r0, g0, b0, 0.0);
            pushVert(x0, yTop0, z0, r0, g0, b0, 0.0);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "lightning_storm") {
        const groundHug = clamp(Number(fxState.groundHug) || 0.0, 0.0, 1.0);
        const rCfg = config.room || {};
        const rScale = Number(rCfg.scale) || 0.001;
        const peakX = (Number(rCfg.peakX) || 252) * rScale * 0.25;
        const peakY = ((Number(rCfg.peakY) || 1452) * rScale) - 0.04;
        const boltCount = 4;
        const segs = 8;
        for (let b = 0; b < boltCount; b++) {
          const flashGate = Math.pow(0.5 + 0.5 * Math.sin(t * (7.5 + b * 2.3) + b * 1.9), 4.0);
          const flashWave = 0.25 + 0.75 * flashGate;
          const ang = -Math.PI * 0.82 + (b / (boltCount - 1)) * Math.PI * 0.64 + Math.sin(Math.floor(t * 6.0) + b * 3.1) * 0.14;
          const boltRad = lerp(1.02, 0.72, groundHug);
          const endX = Math.cos(ang) * boltRad;
          const endZ = lerp(-0.15, -0.30, groundHug) + Math.sin(ang) * boltRad;
          const startOff = lerp(0.10, 0.06, groundHug);
          const startX = lerp(peakX, 0.0, groundHug) + Math.cos(ang) * startOff;
          const startZ = lerp(-0.22, -0.34, groundHug) + Math.sin(ang) * startOff;
          const startY = lerp(peakY, 0.34, groundHug);
          const endY = lerp(0.08 + (b % 2) * 0.10, 0.03 + (b % 2) * 0.04, groundHug);
          const jitterAmp = lerp(1.0, 0.60, groundHug);
          let prevX = startX, prevY = startY, prevZ = startZ;
          for (let sg = 1; sg <= segs; sg++) {
            const f = sg / segs;
            const jitterEnv = Math.sin(f * Math.PI) * jitterAmp;
            const jSeed = Math.sin(t * 18.0 + sg * 4.7 + b * 11.3);
            const kSeed = Math.cos(t * 15.0 + sg * 6.1 + b * 7.9);
            const nx = lerp(startX, endX, f) + jSeed * 0.11 * jitterEnv;
            const ny = lerp(startY, endY, f);
            const nz = lerp(startZ, endZ, f) + kSeed * 0.09 * jitterEnv;
            const dxC = camPos[0] - nx;
            const dzC = camPos[2] - nz;
            const dLen = Math.hypot(dxC, dzC) || 1.0;
            const rx = dzC / dLen;
            const rz = -dxC / dLen;
            const wCore = lerp(0.008, 0.0055, groundHug) * (1.15 - f * 0.45);
            const wGlow = wCore * lerp(3.0, 2.4, groundHug);
            const aCore = clamp(lerp(0.92, 0.78, groundHug) * intensity * flashWave, 0.0, 1.0);
            const aGlow = clamp(lerp(0.36, 0.28, groundHug) * intensity * flashWave, 0.0, 0.65);

            // Halo externe coloré
            pushVert(prevX - rx * wGlow, prevY, prevZ - rz * wGlow, colA[0], colA[1], colA[2], aGlow);
            pushVert(prevX + rx * wGlow, prevY, prevZ + rz * wGlow, colA[0], colA[1], colA[2], aGlow);
            pushVert(nx + rx * wGlow, ny, nz + rz * wGlow, colB[0], colB[1], colB[2], aGlow);
            pushVert(prevX - rx * wGlow, prevY, prevZ - rz * wGlow, colA[0], colA[1], colA[2], aGlow);
            pushVert(nx + rx * wGlow, ny, nz + rz * wGlow, colB[0], colB[1], colB[2], aGlow);
            pushVert(nx - rx * wGlow, ny, nz - rz * wGlow, colB[0], colB[1], colB[2], aGlow);

            // Coeur électrique blanc-bleu vif
            pushVert(prevX - rx * wCore, prevY, prevZ - rz * wCore, 1.0, 1.0, 1.0, aCore);
            pushVert(prevX + rx * wCore, prevY, prevZ + rz * wCore, 1.0, 1.0, 1.0, aCore);
            pushVert(nx + rx * wCore, ny, nz + rz * wCore, 0.95, 0.98, 1.0, aCore);
            pushVert(prevX - rx * wCore, prevY, prevZ - rz * wCore, 1.0, 1.0, 1.0, aCore);
            pushVert(nx + rx * wCore, ny, nz + rz * wCore, 0.95, 0.98, 1.0, aCore);
            pushVert(nx - rx * wCore, ny, nz - rz * wCore, 0.95, 0.98, 1.0, aCore);

            prevX = nx; prevY = ny; prevZ = nz;
          }
        }
        const sparkCap = Math.round(lerp(130, 56, groundHug));
        const sparkCount = Math.min(count, sparkCap);
        const sparkYSpan = lerp(1.28, 0.34, groundHug);
        const sparkYBase = lerp(0.08, 0.03, groundHug);
        for (let i = 0; i < sparkCount; i++) {
          const s = FX_SEEDS[i];
          const orbAng = s.angle0 + t * s.speed * 2.8 * speedScale;
          const r = s.radius * lerp(1.0, 0.72, groundHug) + Math.sin(t * 4.5 + s.phase) * lerp(0.16, 0.08, groundHug);
          const px = Math.cos(orbAng) * r;
          const pz = lerp(-0.18, -0.30, groundHug) + Math.sin(orbAng) * r;
          const py = sparkYBase + (((s.y0 + t * s.speed * 0.8) % sparkYSpan + sparkYSpan) % sparkYSpan);
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const flick = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 14.0 + s.phase), 2.0);
          const a = clamp(s.alpha * intensity * flick, 0.0, 1.0);
          const sz = s.size * lerp(0.95, 0.78, groundHug);
          const rc = i % 2 === 0 ? colA[0] : colB[0];
          const gc = i % 2 === 0 ? colA[1] : colB[1];
          const bc = i % 2 === 0 ? colA[2] : colB[2];
          const pts = [[0, sz * 1.6], [sz * 0.7, 0], [0, -sz * 1.6], [0, sz * 1.6], [0, -sz * 1.6], [-sz * 0.7, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "shockwave_rings") {
        const ringCount = 4;
        const segs = 24;
        for (let rIdx = 0; rIdx < ringCount; rIdx++) {
          const life = (t * 0.65 * speedScale + rIdx / ringCount) % 1.0;
          const radIn = 0.10 + life * 1.02;
          const radOut = radIn + 0.065 + life * 0.04;
          const ry = 0.04 + life * 0.42 + rIdx * 0.03;
          const ringAlpha = clamp(Math.sin(life * Math.PI) * 0.68 * intensity, 0.0, 0.85);
          const rc = lerp(colA[0], colB[0], life);
          const gc = lerp(colA[1], colB[1], life);
          const bc = lerp(colA[2], colB[2], life);
          for (let s = 0; s < segs; s++) {
            const a0 = (s / segs) * Math.PI * 2.0;
            const a1 = ((s + 1) / segs) * Math.PI * 2.0;
            const c0 = Math.cos(a0), s0 = Math.sin(a0);
            const c1 = Math.cos(a1), s1 = Math.sin(a1);
            const ix0 = c0 * radIn, iz0 = -0.35 + s0 * radIn;
            const ix1 = c1 * radIn, iz1 = -0.35 + s1 * radIn;
            const ox0 = c0 * radOut, oz0 = -0.35 + s0 * radOut;
            const ox1 = c1 * radOut, oz1 = -0.35 + s1 * radOut;
            pushVert(ix0, ry, iz0, rc, gc, bc, ringAlpha * 0.2);
            pushVert(ox0, ry + 0.012, oz0, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), ringAlpha);
            pushVert(ox1, ry + 0.012, oz1, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), ringAlpha);
            pushVert(ix0, ry, iz0, rc, gc, bc, ringAlpha * 0.2);
            pushVert(ox1, ry + 0.012, oz1, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), ringAlpha);
            pushVert(ix1, ry, iz1, rc, gc, bc, ringAlpha * 0.2);
          }
        }
        const streakCount = Math.min(count, 120);
        for (let i = 0; i < streakCount; i++) {
          const s = FX_SEEDS[i];
          const life = (t * 0.9 * speedScale + s.phase / (Math.PI * 2.0)) % 1.0;
          const r = 0.18 + life * 0.95;
          const px = Math.cos(s.angle0) * r;
          const pz = -0.35 + Math.sin(s.angle0) * r;
          const py = 0.06 + life * 1.15;
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const a = clamp(Math.sin(life * Math.PI) * s.alpha * intensity, 0.0, 0.95);
          const hw = s.size * 0.45;
          const hh = s.size * 2.2;
          const rc = i % 2 === 0 ? colA[0] : colB[0];
          const gc = i % 2 === 0 ? colA[1] : colB[1];
          const bc = i % 2 === 0 ? colA[2] : colB[2];
          const pts = [[0, hh], [hw, 0], [0, -hh], [0, hh], [0, -hh], [-hw, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "eclipse_halo") {
        const segs = 32;
        const ringY = 0.72;
        const ringZ = -1.08;
        const radIn = 0.50;
        const radOut = 0.62;
        const pulse = 0.82 + 0.18 * Math.sin(t * 2.8);
        const aRing = clamp(0.72 * intensity * pulse, 0.0, 0.92);
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2.0 + t * 0.35 * speedScale;
          const a1 = ((s + 1) / segs) * Math.PI * 2.0 + t * 0.35 * speedScale;
          const m0 = 0.5 + 0.5 * Math.sin(a0 * 2.0 + t * 1.5);
          const rc = lerp(colA[0], colB[0], m0);
          const gc = lerp(colA[1], colB[1], m0);
          const bc = lerp(colA[2], colB[2], m0);
          const ix0 = Math.cos(a0) * radIn, iy0 = ringY + Math.sin(a0) * radIn;
          const ix1 = Math.cos(a1) * radIn, iy1 = ringY + Math.sin(a1) * radIn;
          const ox0 = Math.cos(a0) * radOut, oy0 = ringY + Math.sin(a0) * radOut;
          const ox1 = Math.cos(a1) * radOut, oy1 = ringY + Math.sin(a1) * radOut;
          pushVert(ix0, iy0, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aRing);
          pushVert(ox0, oy0, ringZ, rc, gc, bc, 0.0);
          pushVert(ox1, oy1, ringZ, rc, gc, bc, 0.0);
          pushVert(ix0, iy0, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aRing);
          pushVert(ox1, oy1, ringZ, rc, gc, bc, 0.0);
          pushVert(ix1, iy1, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aRing);
        }
        const bladeCount = 12;
        for (let b = 0; b < bladeCount; b++) {
          const ang = (b / bladeCount) * Math.PI * 2.0 + t * 0.22 * speedScale;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const tx = -sa, ty = ca;
          const rStart = 0.54, rEnd = 1.06;
          const w0 = 0.025, w1 = 0.095;
          const rc = b % 2 === 0 ? colA[0] : colB[0];
          const gc = b % 2 === 0 ? colA[1] : colB[1];
          const bc = b % 2 === 0 ? colA[2] : colB[2];
          const ab = clamp(0.32 * intensity * pulse, 0.0, 0.56);
          const p0L = [ca * rStart - tx * w0, ringY + sa * rStart - ty * w0, ringZ + 0.02];
          const p0R = [ca * rStart + tx * w0, ringY + sa * rStart + ty * w0, ringZ + 0.02];
          const p1R = [ca * rEnd + tx * w1, ringY + sa * rEnd + ty * w1, ringZ + 0.14];
          const p1L = [ca * rEnd - tx * w1, ringY + sa * rEnd - ty * w1, ringZ + 0.14];
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p1R[0], p1R[1], p1R[2], rc, gc, bc, 0.0);
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
          pushVert(p1R[0], p1R[1], p1R[2], rc, gc, bc, 0.0);
          pushVert(p1L[0], p1L[1], p1L[2], rc, gc, bc, 0.0);
          // 2e bande symétrique intérieure pour l'effet couronne
          pushVert(p0L[0] * 0.92, lerp(ringY, p0L[1], 0.92), ringZ + 0.01, rc, gc, bc, ab * 0.5);
          pushVert(p0R[0] * 0.92, lerp(ringY, p0R[1], 0.92), ringZ + 0.01, rc, gc, bc, ab * 0.5);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p0L[0] * 0.92, lerp(ringY, p0L[1], 0.92), ringZ + 0.01, rc, gc, bc, ab * 0.5);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
        }
        const moteCount = Math.min(count, 130);
        for (let i = 0; i < moteCount; i++) {
          const s = FX_SEEDS[i];
          const rawY = s.y0 + t * s.speed * 0.34 * speedScale;
          const py = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          const px = s.x0 + Math.sin(t * s.freq + s.phase) * 0.12;
          const pz = s.z0 + Math.cos(t * s.freq * 0.8 + s.phase) * 0.12;
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const tw = 0.45 + 0.55 * Math.sin(t * 3.8 + s.phase);
          const a = clamp(s.alpha * intensity * tw * smoothstep(yMin, yMin + 0.14, py) * smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, py), 0.0, 0.94);
          const sz = s.size * 0.92;
          const rc = i % 2 === 0 ? colA[0] : colB[0];
          const gc = i % 2 === 0 ? colA[1] : colB[1];
          const bc = i % 2 === 0 ? colA[2] : colB[2];
          const pts = [[0, sz * 1.4], [sz * 0.85, 0], [0, -sz * 1.4], [0, sz * 1.4], [0, -sz * 1.4], [-sz * 0.85, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "eclipse_morph") {
        const ringY = 0.72;
        const ringZ = -1.08;
        const morph = smoothstep(0.0, 14.0, t);
        const pulse = 0.82 + 0.18 * Math.sin(t * 3.1);
        const colCyan = [0.22, 0.74, 0.97];

        // 1. Roue externe modulée développant des festons/engrenages gothiques façon Elfman (36 * 6 = 216 sommets)
        const outerSegs = 36;
        const outerSpin = t * (0.35 + morph * 0.25) * speedScale;
        const aOuter = clamp((0.72 + morph * 0.12) * intensity * pulse, 0.0, 0.94);
        for (let s = 0; s < outerSegs; s++) {
          if (vCursor + 6 > maxVerts) break;
          const a0 = (s / outerSegs) * Math.PI * 2.0 + outerSpin;
          const a1 = ((s + 1) / outerSegs) * Math.PI * 2.0 + outerSpin;
          const modIn0 = morph * 0.032 * Math.sin(a0 * 6.0 - t * 1.6);
          const modIn1 = morph * 0.032 * Math.sin(a1 * 6.0 - t * 1.6);
          const radIn0 = 0.50 + modIn0;
          const radIn1 = 0.50 + modIn1;
          const tooth0 = morph * (0.09 * Math.sin(a0 * 12.0 + t * 2.2) + 0.04 * Math.cos(a0 * 6.0 - t * 1.4));
          const tooth1 = morph * (0.09 * Math.sin(a1 * 12.0 + t * 2.2) + 0.04 * Math.cos(a1 * 6.0 - t * 1.4));
          const radOut0 = 0.62 + morph * 0.06 + tooth0;
          const radOut1 = 0.62 + morph * 0.06 + tooth1;
          const m0 = 0.5 + 0.5 * Math.sin(a0 * 2.0 + t * 1.7);
          const cShift = morph * (0.35 + 0.35 * Math.cos(a0 * 3.0 - t * 1.2));
          const rc = lerp(lerp(colA[0], colB[0], m0), colCyan[0], cShift);
          const gc = lerp(lerp(colA[1], colB[1], m0), colCyan[1], cShift);
          const bc = lerp(lerp(colA[2], colB[2], m0), colCyan[2], cShift);
          const ix0 = Math.cos(a0) * radIn0, iy0 = ringY + Math.sin(a0) * radIn0;
          const ix1 = Math.cos(a1) * radIn1, iy1 = ringY + Math.sin(a1) * radIn1;
          const ox0 = Math.cos(a0) * radOut0, oy0 = ringY + Math.sin(a0) * radOut0;
          const ox1 = Math.cos(a1) * radOut1, oy1 = ringY + Math.sin(a1) * radOut1;
          pushVert(ix0, iy0, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aOuter);
          pushVert(ox0, oy0, ringZ, rc, gc, bc, 0.0);
          pushVert(ox1, oy1, ringZ, rc, gc, bc, 0.0);
          pushVert(ix0, iy0, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aOuter);
          pushVert(ox1, oy1, ringZ, rc, gc, bc, 0.0);
          pushVert(ix1, iy1, ringZ, lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), aOuter);
        }

        // 2. Seconde roue concentrique contre-rotative façon mécanisme d'horloge (28 * 6 = 168 sommets)
        const innerSegs = 28;
        const innerSpin = -t * 0.62 * speedScale;
        const aInner = clamp((0.25 + 0.75 * morph) * 0.68 * intensity * pulse, 0.0, 0.90);
        if (aInner > 0.02) {
          for (let s = 0; s < innerSegs; s++) {
            if (vCursor + 6 > maxVerts) break;
            const a0 = (s / innerSegs) * Math.PI * 2.0 + innerSpin;
            const a1 = ((s + 1) / innerSegs) * Math.PI * 2.0 + innerSpin;
            const rI0 = 0.25 + 0.03 * Math.sin(a0 * 7.0 + t * 2.5);
            const rI1 = 0.25 + 0.03 * Math.sin(a1 * 7.0 + t * 2.5);
            const rO0 = 0.35 + morph * 0.055 * Math.cos(a0 * 7.0 + t * 2.5);
            const rO1 = 0.35 + morph * 0.055 * Math.cos(a1 * 7.0 + t * 2.5);
            const m0 = 0.5 + 0.5 * Math.cos(a0 * 3.0 - t * 2.1);
            const rc = lerp(colB[0], colCyan[0], m0 * morph);
            const gc = lerp(colB[1], colCyan[1], m0 * morph);
            const bc = lerp(colB[2], colCyan[2], m0 * morph);
            pushVert(Math.cos(a0) * rI0, ringY + Math.sin(a0) * rI0, ringZ + 0.015, rc, gc, bc, aInner);
            pushVert(Math.cos(a0) * rO0, ringY + Math.sin(a0) * rO0, ringZ + 0.015, rc, gc, bc, aInner * 0.2);
            pushVert(Math.cos(a1) * rO1, ringY + Math.sin(a1) * rO1, ringZ + 0.015, rc, gc, bc, aInner * 0.2);
            pushVert(Math.cos(a0) * rI0, ringY + Math.sin(a0) * rI0, ringZ + 0.015, rc, gc, bc, aInner);
            pushVert(Math.cos(a1) * rO1, ringY + Math.sin(a1) * rO1, ringZ + 0.015, rc, gc, bc, aInner * 0.2);
            pushVert(Math.cos(a1) * rI1, ringY + Math.sin(a1) * rI1, ringZ + 0.015, rc, gc, bc, aInner);
          }
        }

        // 3. 12 rayons-spirales modulés qui se vrillent et respirent (12 * 12 = 144 sommets)
        const bladeCount = 12;
        for (let b = 0; b < bladeCount; b++) {
          if (vCursor + 12 > maxVerts) break;
          const angBase = (b / bladeCount) * Math.PI * 2.0 + t * (0.22 + morph * 0.24) * speedScale;
          const twist = morph * 0.42 * Math.sin(t * 1.8 + b * 0.9);
          const angTip = angBase + twist;
          const ca0 = Math.cos(angBase), sa0 = Math.sin(angBase);
          const tx0 = -sa0, ty0 = ca0;
          const ca1 = Math.cos(angTip), sa1 = Math.sin(angTip);
          const tx1 = -sa1, ty1 = ca1;
          const rStart = 0.54;
          const rEnd = 1.04 + morph * 0.14 * Math.sin(t * 2.4 + b);
          const w0 = 0.025 + morph * 0.012;
          const w1 = 0.095 + morph * 0.035;
          const rc = b % 3 === 0 ? colA[0] : (b % 3 === 1 ? colB[0] : colCyan[0]);
          const gc = b % 3 === 0 ? colA[1] : (b % 3 === 1 ? colB[1] : colCyan[1]);
          const bc = b % 3 === 0 ? colA[2] : (b % 3 === 1 ? colB[2] : colCyan[2]);
          const ab = clamp(0.34 * intensity * pulse, 0.0, 0.58);
          const p0L = [ca0 * rStart - tx0 * w0, ringY + sa0 * rStart - ty0 * w0, ringZ + 0.02];
          const p0R = [ca0 * rStart + tx0 * w0, ringY + sa0 * rStart + ty0 * w0, ringZ + 0.02];
          const p1R = [ca1 * rEnd + tx1 * w1, ringY + sa1 * rEnd + ty1 * w1, ringZ + 0.14];
          const p1L = [ca1 * rEnd - tx1 * w1, ringY + sa1 * rEnd - ty1 * w1, ringZ + 0.14];
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p1R[0], p1R[1], p1R[2], rc, gc, bc, 0.0);
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
          pushVert(p1R[0], p1R[1], p1R[2], rc, gc, bc, 0.0);
          pushVert(p1L[0], p1L[1], p1L[2], rc, gc, bc, 0.0);
          pushVert(p0L[0] * 0.90, lerp(ringY, p0L[1], 0.90), ringZ + 0.01, rc, gc, bc, ab * 0.52);
          pushVert(p0R[0] * 0.90, lerp(ringY, p0R[1], 0.90), ringZ + 0.01, rc, gc, bc, ab * 0.52);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p0L[0] * 0.90, lerp(ringY, p0L[1], 0.90), ringZ + 0.01, rc, gc, bc, ab * 0.52);
          pushVert(p0R[0], p0R[1], p0R[2], rc, gc, bc, ab);
          pushVert(p0L[0], p0L[1], p0L[2], rc, gc, bc, ab);
        }

        // 4. Poussières orbitales autour de la roue transformée (<= 100 * 6 = 600 sommets)
        const moteCount = Math.min(count, 100);
        for (let i = 0; i < moteCount; i++) {
          if (vCursor + 6 > maxVerts) break;
          const s = FX_SEEDS[i];
          const orbAng = s.angle0 + t * (0.45 + s.speed * 0.65) * speedScale;
          const orbR = 0.28 + (i % 9) * 0.095 + Math.sin(t * 2.2 + s.phase) * 0.06;
          const px = Math.cos(orbAng) * orbR;
          const py = clamp(ringY + Math.sin(orbAng) * orbR * 0.82, yMin, yMin + heightSpan);
          const pz = ringZ + 0.08 + ((i % 5) - 2) * 0.06;
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const tw = 0.48 + 0.52 * Math.sin(t * 4.4 + s.phase);
          const a = clamp(s.alpha * intensity * tw, 0.0, 0.95);
          const sz = s.size * (0.9 + morph * 0.25);
          const rc = i % 3 === 0 ? colA[0] : (i % 3 === 1 ? colB[0] : colCyan[0]);
          const gc = i % 3 === 0 ? colA[1] : (i % 3 === 1 ? colB[1] : colCyan[1]);
          const bc = i % 3 === 0 ? colA[2] : (i % 3 === 1 ? colB[2] : colCyan[2]);
          const pts = [[0, sz * 1.4], [sz * 0.85, 0], [0, -sz * 1.4], [0, sz * 1.4], [0, -sz * 1.4], [-sz * 0.85, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "cathedral_rays") {
        const rCfg = config.room || {};
        const rScale = Number(rCfg.scale) || 0.001;
        const peakX = (Number(rCfg.peakX) || 252) * rScale * 0.3;
        const peakY = ((Number(rCfg.peakY) || 1452) * rScale) - 0.04;
        const rayCount = 10;
        for (let r = 0; r < rayCount; r++) {
          const ang = -Math.PI * 0.92 + (r / (rayCount - 1)) * Math.PI * 0.84 + Math.sin(t * 0.45 + r) * 0.04;
          const dist = 1.06;
          const bx = Math.cos(ang) * dist;
          const bz = -0.10 + Math.sin(ang) * dist;
          const tx = peakX + Math.cos(ang) * 0.14;
          const ty = peakY;
          const tz = -0.25 + Math.sin(ang) * 0.14;
          const by = 0.04;
          const dxC = camPos[0] - bx;
          const dzC = camPos[2] - bz;
          const dLen = Math.hypot(dxC, dzC) || 1.0;
          const rx = dzC / dLen;
          const rz = -dxC / dLen;
          const topW = 0.035;
          const botW = 0.15;
          const mix = r % 2 === 0 ? 0.15 : 0.85;
          const rc = lerp(colA[0], colB[0], mix);
          const gc = lerp(colA[1], colB[1], mix);
          const bc = lerp(colA[2], colB[2], mix);
          const pulse = 0.70 + 0.30 * Math.sin(t * 1.4 + r * 0.9);
          const aTop = clamp(0.24 * intensity * pulse, 0.0, 0.42);
          const aMid = clamp(0.14 * intensity * pulse, 0.0, 0.28);

          const mx = lerp(tx, bx, 0.55);
          const my = lerp(ty, by, 0.55);
          const mz = lerp(tz, bz, 0.55);
          const midW = lerp(topW, botW, 0.55);

          pushVert(tx - rx * topW, ty, tz - rz * topW, rc, gc, bc, aTop);
          pushVert(tx + rx * topW, ty, tz + rz * topW, rc, gc, bc, aTop);
          pushVert(mx + rx * midW, my, mz + rz * midW, rc, gc, bc, aMid);
          pushVert(tx - rx * topW, ty, tz - rz * topW, rc, gc, bc, aTop);
          pushVert(mx + rx * midW, my, mz + rz * midW, rc, gc, bc, aMid);
          pushVert(mx - rx * midW, my, mz - rz * midW, rc, gc, bc, aMid);

          pushVert(mx - rx * midW, my, mz - rz * midW, rc, gc, bc, aMid);
          pushVert(mx + rx * midW, my, mz + rz * midW, rc, gc, bc, aMid);
          pushVert(bx + rx * botW, by, bz + rz * botW, rc, gc, bc, 0.0);
          pushVert(mx - rx * midW, my, mz - rz * midW, rc, gc, bc, aMid);
          pushVert(bx + rx * botW, by, bz + rz * botW, rc, gc, bc, 0.0);
          pushVert(bx - rx * botW, by, bz - rz * botW, rc, gc, bc, 0.0);
        }

        const moteCount = Math.min(count, 140);
        for (let i = 0; i < moteCount; i++) {
          const s = FX_SEEDS[i];
          const rawY = s.y0 + t * s.speed * 0.28 * speedScale;
          const py = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          const px = s.x0 + Math.sin(t * s.freq * 0.7 + s.phase) * 0.08;
          const pz = s.z0 + Math.cos(t * s.freq * 0.6 + s.phase) * 0.08;
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const twinkle = 0.45 + 0.55 * Math.sin(t * 3.4 + s.phase);
          const a = clamp(s.alpha * intensity * twinkle * smoothstep(yMin, yMin + 0.14, py) * smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, py), 0.0, 0.92);
          const sz = s.size * 0.85;
          const rc = i % 2 === 0 ? colA[0] : colB[0];
          const gc = i % 2 === 0 ? colA[1] : colB[1];
          const bc = i % 2 === 0 ? colA[2] : colB[2];
          const pts = [[0, sz * 1.4], [sz * 0.85, 0], [0, -sz * 1.4], [0, sz * 1.4], [0, -sz * 1.4], [-sz * 0.85, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, boostTint), lerp(gc, 1.0, boostTint), lerp(bc, 1.0, boostTint), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      if (variant === "shooting_stars") {
        // Pluie d'étoiles filantes diagonales avec traînées lumineuses dans le ciel de la salle
        const starCount = clamp(Math.round(count / 4), 10, 24);
        const tailSegs = 5;
        for (let i = 0; i < starCount; i++) {
          if (vCursor + 36 > maxVerts) break;
          const s = FX_SEEDS[i];
          const cycleDur = (1.35 + (i % 7) * 0.26) / Math.max(0.35, speedScale);
          const localC = ((t + s.phase * 1.9 + i * 0.43) % cycleDur + cycleDur) % cycleDur;
          const activeFrac = 0.64;
          const u = localC / (cycleDur * activeFrac);
          if (u > 1.0) continue;

          // Trajectoire en arc dans la moitié supérieure de la pièce (autour et au-dessus de la chorale)
          const dirSign = (i % 3 === 0) ? -1.0 : 1.0;
          const baseAz = -1.35 + ((i * 0.6180339) % 1.0) * 2.70;
          const az0 = baseAz - dirSign * 0.68;
          const az1 = baseAz + dirSign * 0.68;
          const az = lerp(az0, az1, u);
          const radius = 1.25 + (i % 4) * 0.18;
          const y0 = 1.18 + (i % 5) * 0.11;
          const y1 = 0.48 + (i % 4) * 0.12;
          const px = Math.sin(az) * radius;
          const pz = -Math.cos(az) * radius;
          const py = lerp(y0, y1, u) + Math.sin(u * Math.PI) * 0.08;

          const uPrev = Math.max(0.0, u - 0.16);
          const azPrev = lerp(az0, az1, uPrev);
          const tx = Math.sin(azPrev) * radius - px;
          const tz = -Math.cos(azPrev) * radius - pz;
          const ty = (lerp(y0, y1, uPrev) + Math.sin(uPrev * Math.PI) * 0.08) - py;
          const tLen = Math.hypot(tx, ty, tz) || 0.001;
          const ux = tx / tLen;
          const uy = ty / tLen;
          const uz = tz / tLen;

          // Vecteur perpendiculaire face caméra pour épaissir la traînée
          const vx = camPos[0] - px;
          const vy = camPos[1] - py;
          const vz = camPos[2] - pz;
          let sx = uy * vz - uz * vy;
          let sy = uz * vx - ux * vz;
          let sz = ux * vy - uy * vx;
          const sLen = Math.hypot(sx, sy, sz) || 1.0;
          sx /= sLen; sy /= sLen; sz /= sLen;

          const env = Math.sin(u * Math.PI);
          const headAlpha = clamp(env * intensity * 1.15, 0.0, 1.0);
          const coreCol = (i % 2 === 0) ? colA : colB;
          const tailLen = 0.42 + (i % 3) * 0.11;
          const baseHalfW = 0.015 + (i % 3) * 0.004;

          // Traînée cométaire en 5 segments dégradés
          for (let seg = 0; seg < tailSegs; seg++) {
            const f0 = seg / tailSegs;
            const f1 = (seg + 1) / tailSegs;
            const p0x = px + ux * tailLen * f0;
            const p0y = py + uy * tailLen * f0;
            const p0z = pz + uz * tailLen * f0;
            const p1x = px + ux * tailLen * f1;
            const p1y = py + uy * tailLen * f1;
            const p1z = pz + uz * tailLen * f1;
            const w0 = baseHalfW * (1.0 - f0 * 0.85);
            const w1 = baseHalfW * (1.0 - f1 * 0.92);
            const a0 = headAlpha * Math.pow(1.0 - f0, 1.55) * 0.88;
            const a1 = headAlpha * Math.pow(1.0 - f1, 1.55) * 0.88;
            const r0 = lerp(1.0, coreCol[0], f0);
            const g0 = lerp(1.0, coreCol[1], f0);
            const b0 = lerp(1.0, coreCol[2], f0);
            const r1 = lerp(1.0, coreCol[0], f1);
            const g1 = lerp(1.0, coreCol[1], f1);
            const b1 = lerp(1.0, coreCol[2], f1);

            pushVert(p0x + sx * w0, p0y + sy * w0, p0z + sz * w0, r0, g0, b0, a0);
            pushVert(p0x - sx * w0, p0y - sy * w0, p0z - sz * w0, r0, g0, b0, a0);
            pushVert(p1x + sx * w1, p1y + sy * w1, p1z + sz * w1, r1, g1, b1, a1);

            pushVert(p0x - sx * w0, p0y - sy * w0, p0z - sz * w0, r0, g0, b0, a0);
            pushVert(p1x - sx * w1, p1y - sy * w1, p1z - sz * w1, r1, g1, b1, a1);
            pushVert(p1x + sx * w1, p1y + sy * w1, p1z + sz * w1, r1, g1, b1, a1);
          }

          // Étoile brillante en tête (losange blanc-or)
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const headSz = 0.032 + (i % 3) * 0.008;
          const hPts = [[0, headSz], [headSz, 0], [0, -headSz], [0, headSz], [0, -headSz], [-headSz, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * hPts[k][0], py + hPts[k][1], pz + rz * hPts[k][0], 1.0, 0.99, 0.92, headAlpha);
          }
        }

        // Poussière d'étoiles scintillantes en arrière-plan
        const dustCount = Math.min(48, Math.floor((maxVerts - vCursor) / 6));
        for (let i = 0; i < dustCount; i++) {
          const s = FX_SEEDS[i + 24];
          const px = s.x0 * 1.15;
          const py = 0.45 + (s.y0 % 1.05);
          const pz = s.z0 * 1.15;
          const dx = camPos[0] - px;
          const dz = camPos[2] - pz;
          const dLen = Math.hypot(dx, dz) || 1.0;
          const rx = dz / dLen;
          const rz = -dx / dLen;
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (3.2 + s.freq) + s.phase), 2.0);
          const a = clamp(s.alpha * intensity * (0.15 + 0.85 * tw), 0.0, 0.9);
          const sz = s.size * (0.55 + 0.65 * tw);
          const rc = i % 2 === 0 ? colA[0] : colB[0];
          const gc = i % 2 === 0 ? colA[1] : colB[1];
          const bc = i % 2 === 0 ? colA[2] : colB[2];
          const pts = [[0, sz * 1.3], [sz * 0.85, 0], [0, -sz * 1.3], [0, sz * 1.3], [0, -sz * 1.3], [-sz * 0.85, 0]];
          for (let k = 0; k < 6; k++) {
            pushVert(px + rx * pts[k][0], py + pts[k][1], pz + rz * pts[k][0], lerp(rc, 1.0, 0.4), lerp(gc, 1.0, 0.4), lerp(bc, 1.0, 0.4), a);
          }
        }
        renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
        return;
      }

      const goldTone = [1.0, 0.88, 0.42];
      const ivoryTone = [1.0, 0.98, 0.92];

      for (let i = 0; i < count; i++) {
        const s = FX_SEEDS[i];
        let px = s.x0;
        let py = s.y0;
        let pz = s.z0;
        let hw = s.size * 0.72;
        let hh = s.size * 1.45;
        let rot = s.phase + t * s.spinSpeed;
        let a = s.alpha * intensity;
        let rc = i % 2 === 0 ? colA[0] : colB[0];
        let gc = i % 2 === 0 ? colA[1] : colB[1];
        let bc = i % 2 === 0 ? colA[2] : colB[2];

        if (variant === "fireflies") {
          const orbAng = s.angle0 + t * s.speed * 0.65 * speedScale;
          const r = s.radius + Math.sin(t * 0.9 + s.phase) * 0.14;
          px = Math.cos(orbAng) * r;
          pz = -0.18 + Math.sin(orbAng) * r;
          py = 0.16 + ((s.y0 + Math.sin(t * s.freq + s.phase) * 0.22) % 1.15);
          const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (2.4 + s.freq) + s.phase), 1.6);
          a = clamp(s.alpha * intensity * (0.18 + 0.82 * pulse), 0.0, 1.0);
          const sz = s.size * (0.7 + 0.55 * pulse);
          hw = sz * 0.95;
          hh = sz * 1.15;
          rot = t * 1.2 + s.phase;
        } else if (variant === "confetti_petals") {
          const rawY = s.y0 - t * (0.28 + s.speed * 0.35) * speedScale;
          py = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          px = s.x0 + Math.sin(t * (1.4 + s.freq * 0.6) + s.phase) * 0.16;
          pz = s.z0 + Math.cos(t * (1.2 + s.freq * 0.5) + s.phase) * 0.14;
          const topFade = smoothstep(heightSpan + yMin, heightSpan + yMin - 0.14, py);
          const floorFade = smoothstep(yMin, yMin + 0.12, py);
          a = clamp(s.alpha * intensity * topFade * floorFade, 0.0, 1.0);
          hw = s.size * 0.68;
          hh = s.size * 1.55;
          rot = s.phase + t * s.spinSpeed * 2.2;
          const palPick = i % 4;
          if (palPick === 2) { rc = goldTone[0]; gc = goldTone[1]; bc = goldTone[2]; }
          else if (palPick === 3) { rc = ivoryTone[0]; gc = ivoryTone[1]; bc = ivoryTone[2]; }
        } else {
          // "embers" (défaut) : braises & étincelles ascendantes hélicoïdales
          const rawY = s.y0 + t * (0.30 + s.speed * 0.42) * speedScale;
          py = ((rawY - yMin) % heightSpan + heightSpan) % heightSpan + yMin;
          const swirl = t * (0.85 + s.freq * 0.4) + s.phase;
          px = s.x0 + Math.sin(swirl) * 0.12;
          pz = s.z0 + Math.cos(swirl * 0.85) * 0.12;
          const flicker = 0.55 + 0.45 * Math.sin(t * (4.5 + s.freq * 2.0) + s.phase);
          const topFade = smoothstep(heightSpan + yMin, heightSpan + yMin - 0.18, py);
          const floorFade = smoothstep(yMin, yMin + 0.10, py);
          a = clamp(s.alpha * intensity * flicker * topFade * floorFade, 0.0, 1.0);
          hw = s.size * 0.55;
          hh = s.size * 1.55;
        }

        const dx = camPos[0] - px;
        const dz = camPos[2] - pz;
        const dLen = Math.hypot(dx, dz) || 1.0;
        const rx = dz / dLen;
        const rz = -dx / dLen;
        const cr = Math.cos(rot);
        const sr = Math.sin(rot);
        const rFin = lerp(rc, 1.0, boostTint);
        const gFin = lerp(gc, 1.0, boostTint);
        const bFin = lerp(bc, 1.0, boostTint);

        const localPts = [
          [0, hh], [hw, 0], [0, -hh],
          [0, hh], [0, -hh], [-hw, 0]
        ];
        for (let k = 0; k < 6; k++) {
          const ox = localPts[k][0];
          const oy = localPts[k][1];
          const lx = ox * cr - oy * sr;
          const ly = ox * sr + oy * cr;
          pushVert(px + rx * lx, py + ly, pz + rz * lx, rFin, gFin, bFin, a);
        }
      }

      renderer.setDynamicMesh(FX_SLOT_ID, fxPositions, fxColors, vCursor, "scene");
    }

    function clearTeaTableSlots() {
      teaShadowKey = "";
      if (!renderer) return;
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(TEA_TABLE_SLOT_ID);
        renderer.removeSlot(TEA_SHADOW_SLOT_ID);
        renderer.removeSlot(TEA_STEAM_SLOT_ID);
      } else {
        if (typeof renderer.setSolidMesh === "function") {
          renderer.setSolidMesh(TEA_TABLE_SLOT_ID, null, null, 0, null, 0);
        }
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(TEA_SHADOW_SLOT_ID, null, null, 0, "scene");
          renderer.setDynamicMesh(TEA_STEAM_SLOT_ID, null, null, 0, "scene");
        }
      }
    }

    function computeFakeoutCurves(progressVal) {
      const u = clamp(Number(progressVal) || 0.0, 0.0, 1.0);
      const outProg = smoothstep(0.0, 0.42, u);
      const retProg = smoothstep(0.58, 0.94, u);
      const moveEnv = clamp(outProg * (1.0 - retProg), 0.0, 1.0);
      const pauseU = clamp((u - 0.42) / 0.16, 0.0, 1.0);
      const pauseWobble = Math.sin(pauseU * Math.PI);
      const stepDist = clamp(u / 0.42, 0.0, 1.0) + clamp((u - 0.58) / 0.36, 0.0, 1.0);
      return { u, moveEnv, pauseWobble, stepDist };
    }

    function updateTeaTable(camPos, alpha, anchors, allowDynMesh) {
      if (!renderer || params.teaTableEnabled === false) {
        clearTeaTableSlots();
        return;
      }

      const mCfg = config.mesh3d || {};
      const floorY = (anchors && anchors[0] && anchors[0].pos) ? (Number(anchors[0].pos[1]) || 0.0) : (Number(mCfg.posY) || 0.0);
      const baseX = Number(mCfg.posX) || 0.0;
      const tblX = baseX + (Number(params.teaTableX) || 0.0);
      const tblZ = params.teaTableZ !== undefined ? Number(params.teaTableZ) : -0.44;
      const tblScale = clamp(Number(params.teaTableScale !== undefined ? params.teaTableScale : 1.0) * (Number(params.dinoScale) || 1.0), 0.4, 2.0);
      const nextKey = `${tblX.toFixed(4)}|${floorY.toFixed(4)}|${tblZ.toFixed(4)}|${tblScale.toFixed(4)}`;

      if (!teaGeomCache || teaGeomKey !== nextKey) {
        teaGeomCache = buildTeaTableGeometry(tblX, floorY, tblZ, tblScale);
        teaMeshVersion++;
        teaGeomCache.positions._h2Version = teaMeshVersion;
        teaGeomCache.uvs._h2Version = teaMeshVersion;
        teaGeomKey = nextKey;
        teaAnimPositions = null;
      }

      // Animation "danse avec la table" quand choir_dance est en style "table_dance" (ou withTable)
      // + rebond rythmique de la vaisselle (tasses, théière, etc.) pendant la danse, le ménage ou le chant
      const dance = transitionState && transitionState.dance && transitionState.dance.active ? transitionState.dance : null;
      const cleanup = transitionState && transitionState.cleanup && transitionState.cleanup.active ? transitionState.cleanup : null;
      const wave = transitionState && transitionState.wave && transitionState.wave.active ? transitionState.wave : null;
      const fakeout = transitionState && transitionState.fakeout && transitionState.fakeout.active && transitionState.fakeout.moveTeaTable !== false ? transitionState.fakeout : null;
      const fakeoutCurve = fakeout ? computeFakeoutCurves(fakeout.progress) : null;
      const isTableDance = Boolean(dance && (String(dance.style || "") === "table_dance" || dance.withTable));
      let dOffX = 0.0;
      let dHopY = 0.0;
      let dOffZ = 0.0;
      let dYaw = 0.0;
      let dRoll = 0.0;
      let activeTablePositions = teaGeomCache.positions;
      teaDancingNow = false;

      let tableEnv = 0.0;
      if (isTableDance) {
        const u = clamp(Number(dance.progress) || 0.0, 0.0, 1.0);
        const sm = (x) => {
          const c = clamp(x, 0.0, 1.0);
          return c * c * c * (c * (c * 6.0 - 15.0) + 10.0);
        };
        tableEnv = sm(u / 0.14) * (1.0 - sm((u - 0.86) / 0.14));
        if (tableEnv > 1e-4) {
          const cycles = Math.max(0.5, Number(dance.cycles) || 4.0);
          const amp = clamp(Number(dance.amplitude !== undefined ? dance.amplitude : 1.0), 0.1, 2.0);
          const dir = Number(dance.direction !== undefined ? dance.direction : 1) >= 0 ? 1 : -1;
          const ph = u * Math.PI * 2.0 * cycles;
          dHopY = Math.pow(Math.abs(Math.sin(ph)), 1.4) * 0.068 * amp * tableEnv;
          dOffX = Math.sin(ph * 0.5) * 0.095 * amp * tableEnv * dir;
          dOffZ = Math.cos(ph * 0.5) * 0.055 * amp * tableEnv;
          dYaw = Math.sin(ph * 0.5) * 0.38 * amp * tableEnv * dir;
          dRoll = Math.sin(ph) * 0.14 * amp * tableEnv;
          teaDancingNow = true;
        }
      }
      if (fakeoutCurve && fakeoutCurve.moveEnv > 1e-4) {
        const fEnv = fakeoutCurve.moveEnv;
        const exitDir = Number(fakeout.exitDir !== undefined ? fakeout.exitDir : 1) >= 0 ? 1 : -1;
        const hopPhase = fakeoutCurve.stepDist * Math.PI * 5.0;
        dOffX += exitDir * 0.24 * fEnv;
        dOffZ += -0.10 * fEnv;
        dHopY += Math.abs(Math.sin(hopPhase)) * 0.026 * (1.0 - fakeoutCurve.pauseWobble * 0.8) * fEnv;
        dYaw += exitDir * 0.34 * fEnv + fakeoutCurve.pauseWobble * Math.sin(fakeoutCurve.u * Math.PI * 16.0) * 0.09;
        dRoll += exitDir * 0.07 * Math.sin(hopPhase) * fEnv;
      }

      // Énergie de rebond de la vaisselle sur la table (tasses, théière, sucrier...)
      let wareEnergy = 0.0;
      let warePhaseBase = teaSteamClock * Math.PI * (100.0 / 60.0);
      if (dance) {
        const u = clamp(Number(dance.progress) || 0.0, 0.0, 1.0);
        const env = clamp(Math.min(u / 0.08, (1.0 - u) / 0.08), 0.0, 1.0);
        const amp = clamp(Number(dance.amplitude !== undefined ? dance.amplitude : 1.0), 0.2, 2.0);
        wareEnergy = Math.max(wareEnergy, env * amp);
        const cycles = Math.max(1.0, Number(dance.cycles) || 4.0);
        warePhaseBase = u * Math.PI * 2.0 * cycles * 2.0;
      }
      if (fakeoutCurve && fakeoutCurve.moveEnv > 1e-4) {
        wareEnergy = Math.max(wareEnergy, fakeoutCurve.moveEnv * 0.65);
      }
      if (cleanup) {
        const u = clamp(Number(cleanup.progress) || 0.0, 0.0, 1.0);
        const env = clamp(Math.min(u / 0.05, (1.0 - u) / 0.08), 0.0, 1.0);
        wareEnergy = Math.max(wareEnergy, (cleanup.finaleDance ? 1.15 : 0.72) * env);
      }
      if (wave) {
        const u = clamp(Number(wave.progress) || 0.0, 0.0, 1.0);
        const env = clamp(Math.min(u / 0.08, (1.0 - u) / 0.08), 0.0, 1.0);
        wareEnergy = Math.max(wareEnergy, 0.78 * env);
      }
      if (wareEnergy < 0.05 && timelinePlaying) {
        const ae = getAudioEngine();
        const vs = ae && typeof ae.getVoiceStates === "function" ? ae.getVoiceStates() : null;
        const cs = ae && typeof ae.getCarillonState === "function" ? ae.getCarillonState() : null;
        let activeSum = 0.0;
        if (Array.isArray(vs)) {
          for (let i = 0; i < vs.length; i++) {
            if (vs[i] && vs[i].singing) activeSum += Number(vs[i].intensity) || 0.5;
          }
        }
        if (cs && cs.active && cs.playing) activeSum += 0.6;
        if (activeSum > 0.2) {
          wareEnergy = Math.max(wareEnergy, clamp(activeSum * 0.22, 0.0, 0.85));
        }
      }

      const wareParts = teaGeomCache.wareParts;
      const doTableMotion = (isTableDance && tableEnv > 1e-4) || Boolean(fakeoutCurve && fakeoutCurve.moveEnv > 1e-4);
      const doWareBounce = Boolean(wareParts && wareParts.length && wareEnergy > 1e-3);
      if (doTableMotion || doWareBounce) {
        const srcPos = teaGeomCache.positions;
        if (allowDynMesh === false && teaAnimPositions && teaAnimPositions.length === srcPos.length) {
          activeTablePositions = teaAnimPositions;
        } else {
          if (!teaAnimPositions || teaAnimPositions.length !== srcPos.length) {
            teaAnimPositions = new Float32Array(srcPos.length);
          }
          teaAnimPositions.set(srcPos);

          if (doWareBounce) {
            for (let p = 0; p < wareParts.length; p++) {
              const wp = wareParts[p];
              const ph = warePhaseBase + wp.phase;
              const hop = Math.pow(Math.abs(Math.sin(ph)), 1.3) * wp.hop * tblScale * wareEnergy;
              const roll = Math.sin(ph * 0.5) * wp.tilt * Math.min(1.3, wareEnergy);
              const yaw = Math.cos(ph * 0.5) * wp.tilt * 0.7 * Math.min(1.3, wareEnergy);
              const cr = Math.cos(roll);
              const sr = Math.sin(roll);
              const cyw = Math.cos(yaw);
              const syw = Math.sin(yaw);
              for (let k = wp.startFloat; k < wp.endFloat; k += 3) {
                const lx = srcPos[k] - wp.x;
                const ly = srcPos[k + 1] - wp.y;
                const lz = srcPos[k + 2] - wp.z;
                const rx = lx * cr - ly * sr;
                const ry = lx * sr + ly * cr;
                const wx = rx * cyw + lz * syw;
                const wz = -rx * syw + lz * cyw;
                teaAnimPositions[k] = wp.x + wx;
                teaAnimPositions[k + 1] = wp.y + ry + hop;
                teaAnimPositions[k + 2] = wp.z + wz;
              }
            }
          }

          if (doTableMotion) {
            const cy = Math.cos(dYaw);
            const sy = Math.sin(dYaw);
            const cr = Math.cos(dRoll);
            const sr = Math.sin(dRoll);
            for (let k = 0; k < srcPos.length; k += 3) {
              const lx = teaAnimPositions[k] - tblX;
              const ly = teaAnimPositions[k + 1] - floorY;
              const lz = teaAnimPositions[k + 2] - tblZ;
              // Inclinaison rythmique (roll) puis pivot yaw autour de la base de la table
              const rx = lx * cr - ly * sr;
              const ry = lx * sr + ly * cr;
              const wx = rx * cy + lz * sy;
              const wz = -rx * sy + lz * cy;
              teaAnimPositions[k] = tblX + wx + dOffX;
              teaAnimPositions[k + 1] = floorY + ry + dHopY;
              teaAnimPositions[k + 2] = tblZ + wz + dOffZ;
            }
          }

          teaMeshVersion++;
          teaAnimPositions._h2Version = teaMeshVersion;
          activeTablePositions = teaAnimPositions;
        }
      }
      teaDanceOffset[0] = dOffX;
      teaDanceOffset[1] = dHopY;
      teaDanceOffset[2] = dOffZ;

      const teaAtlas = createTeaAtlasCanvas();
      if (typeof renderer.setSolidMesh === "function") {
        renderer.setSolidMesh(
          TEA_TABLE_SLOT_ID,
          activeTablePositions,
          teaGeomCache.uvs,
          teaGeomCache.vertexCount,
          teaAtlas,
          alpha,
          null
        );
      }

      if (typeof renderer.setDynamicMesh === "function") {
        const effShadow = clamp(Number(params.shadowOpacity ?? 0.68), 0.0, 1.0) * alpha;
        if (params.shadowEnabled !== false && effShadow > 0.005) {
          const nextTeaShKey = `${nextKey}|${effShadow.toFixed(3)}|${dOffX.toFixed(3)}|${dHopY.toFixed(3)}|${dOffZ.toFixed(3)}`;
          if (teaShadowKey !== nextTeaShKey) {
            teaShadowKey = nextTeaShKey;
            if (!teaShadowPositions || teaShadowPositions.length < VERTS_PER_ELLIPSE * 3) {
              teaShadowPositions = new Float32Array(VERTS_PER_ELLIPSE * 3);
              teaShadowColors = new Float32Array(VERTS_PER_ELLIPSE * 4);
            }
            const shX = tblX + dOffX + (0.14 * tblScale + dHopY * 0.45) * SHADOW_CAST_X;
            const shZ = tblZ + dOffZ + (0.14 * tblScale + dHopY * 0.45) * SHADOW_CAST_Z;
            const hopSpread = 1.0 + dHopY * 1.4;
            const hopFade = clamp(1.0 - dHopY * 2.2, 0.55, 1.0);
            const vSh = appendSoftEllipseShadow(
              teaShadowPositions,
              teaShadowColors,
              0,
              shX,
              floorY + 0.0046,
              shZ,
              teaGeomCache.rxTbl * 1.12 * hopSpread,
              teaGeomCache.rzTbl * 1.18 * hopSpread,
              0.0,
              0.48 * effShadow * hopFade,
              16 / 255,
              11 / 255,
              28 / 255,
              ellipseSegStep
            );
            renderer.setDynamicMesh(TEA_SHADOW_SLOT_ID, teaShadowPositions, teaShadowColors, vSh, "scene");
          }
        } else {
          teaShadowKey = "";
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(TEA_SHADOW_SLOT_ID);
          } else {
            renderer.setDynamicMesh(TEA_SHADOW_SLOT_ID, null, null, 0, "scene");
          }
        }

        if (params.teaSteamEnabled !== false && teaGeomCache.steamSources.length > 0 && alpha > 0.02) {
          if (allowDynMesh !== false) {
          const srcs = teaGeomCache.steamSources;
          const segsPerWisp = 6;
          const neededVerts = srcs.length * segsPerWisp * 6;
          if (!teaSteamPositions || teaSteamPositions.length < neededVerts * 3) {
            teaSteamPositions = new Float32Array(neededVerts * 3);
            teaSteamColors = new Float32Array(neededVerts * 4);
          }
          let vSt = 0;
          const tSt = teaSteamClock;
          for (let sIdx = 0; sIdx < srcs.length; sIdx++) {
            const rawSrc = srcs[sIdx];
            const src = teaDancingNow
              ? [rawSrc[0] + dOffX, rawSrc[1] + dHopY, rawSrc[2] + dOffZ]
              : rawSrc;
            const dx = camPos[0] - src[0];
            const dz = camPos[2] - src[2];
            const dLen = Math.hypot(dx, dz) || 1.0;
            const rx = dz / dLen;
            const rz = -dx / dLen;
            const maxH = (sIdx === 0 ? 0.095 : 0.068) * tblScale;
            for (let sg = 0; sg < segsPerWisp; sg++) {
              const f0 = sg / segsPerWisp;
              const f1 = (sg + 1) / segsPerWisp;
              const y0 = src[1] + f0 * maxH;
              const y1 = src[1] + f1 * maxH;
              const sway0 = Math.sin(tSt * 2.6 - f0 * 4.5 + sIdx * 1.4) * 0.010 * tblScale * f0;
              const sway1 = Math.sin(tSt * 2.6 - f1 * 4.5 + sIdx * 1.4) * 0.010 * tblScale * f1;
              const w0 = (0.004 + 0.008 * Math.sin(f0 * Math.PI)) * tblScale;
              const w1 = (0.004 + 0.008 * Math.sin(f1 * Math.PI)) * tblScale;
              const a0 = Math.sin(f0 * Math.PI) * 0.24 * alpha;
              const a1 = Math.sin(f1 * Math.PI) * 0.24 * alpha;

              const x0L = src[0] + rx * (sway0 - w0), z0L = src[2] + rz * (sway0 - w0);
              const x0R = src[0] + rx * (sway0 + w0), z0R = src[2] + rz * (sway0 + w0);
              const x1L = src[0] + rx * (sway1 - w1), z1L = src[2] + rz * (sway1 - w1);
              const x1R = src[0] + rx * (sway1 + w1), z1R = src[2] + rz * (sway1 + w1);

              const verts = [
                [x0L, y0, z0L, a0], [x0R, y0, z0R, a0], [x1R, y1, z1R, a1],
                [x0L, y0, z0L, a0], [x1R, y1, z1R, a1], [x1L, y1, z1L, a1]
              ];
              for (let k = 0; k < 6; k++) {
                const pOff = vSt * 3;
                const cOff = vSt * 4;
                teaSteamPositions[pOff] = verts[k][0];
                teaSteamPositions[pOff + 1] = verts[k][1];
                teaSteamPositions[pOff + 2] = verts[k][2];
                teaSteamColors[cOff] = 1.0;
                teaSteamColors[cOff + 1] = 0.99;
                teaSteamColors[cOff + 2] = 0.96;
                teaSteamColors[cOff + 3] = verts[k][3];
                vSt++;
              }
            }
          }
          renderer.setDynamicMesh(TEA_STEAM_SLOT_ID, teaSteamPositions, teaSteamColors, vSt, "scene");
          }
        } else if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(TEA_STEAM_SLOT_ID);
        } else {
          renderer.setDynamicMesh(TEA_STEAM_SLOT_ID, null, null, 0, "scene");
        }
      }
    }

    function getEffectiveStageLighting() {
      const l = transitionState && transitionState.lighting ? transitionState.lighting : null;
      if (!l) return null;
      const ambientDim = clamp(Number(l.ambientDim) || 0.0, 0.0, 0.92);
      const beamAlpha = clamp(Number(l.beamAlpha) || 0.0, 0.0, 0.5);
      const poolAlpha = clamp(Number(l.poolAlpha) || 0.0, 0.0, 0.8);
      const decorWashAlpha = clamp(Number(l.decorWashAlpha) || 0.0, 0.0, 0.65);
      const prevDecorWashAlpha = clamp(Number(l.prevDecorWashAlpha) || 0.0, 0.0, 0.65);
      const fxHaloAlpha = clamp(Number(l.fxHaloAlpha !== undefined ? l.fxHaloAlpha : (l.focusMode === "fx" ? 1.0 : 0.0)), 0.0, 1.0);
      const idleSingerBrightness = clamp(Number(l.idleSingerBrightness !== undefined ? l.idleSingerBrightness : 0.56), 0.1, 1.3);
      const activeSingerBrightness = clamp(Number(l.activeSingerBrightness !== undefined ? l.activeSingerBrightness : 1.05), 0.2, 1.4);
      if (
        ambientDim <= 0.004 &&
        beamAlpha <= 0.004 &&
        poolAlpha <= 0.004 &&
        decorWashAlpha <= 0.004 &&
        prevDecorWashAlpha <= 0.004 &&
        fxHaloAlpha <= 0.004 &&
        Math.abs(idleSingerBrightness - 1.0) <= 0.01 &&
        Math.abs(activeSingerBrightness - 1.0) <= 0.01
      ) {
        return null;
      }
      const focusMode = String(l.focusMode || "choir");
      const focusSingers = Array.isArray(l.focusSingers)
        ? l.focusSingers.map((n) => Math.round(Number(n))).filter((n) => Number.isFinite(n) && n >= 0 && n < 12)
        : null;
      const hasFocusList = Boolean(focusSingers && focusSingers.length > 0);
      const singerFocusWeights = new Array(12);
      for (let s = 0; s < 12; s++) {
        if (Array.isArray(l.singerFocusWeights) && l.singerFocusWeights.length > s && Number.isFinite(Number(l.singerFocusWeights[s]))) {
          singerFocusWeights[s] = clamp(Number(l.singerFocusWeights[s]), 0.0, 1.0);
        } else if (focusMode === "solo" && hasFocusList) {
          singerFocusWeights[s] = focusSingers.includes(s) ? 1.0 : 0.0;
        } else if (focusMode === "decor" || focusMode === "fx") {
          singerFocusWeights[s] = 0.25;
        } else {
          singerFocusWeights[s] = 1.0;
        }
      }
      const soloStrength = clamp(Number(l.soloStrength !== undefined ? l.soloStrength : (focusMode === "solo" ? 1.0 : 0.0)), 0.0, 1.0);
      const dramaticPulse = clamp(Number(l.dramaticPulse || 0.0), 0.0, 1.0);
      const focusCarillon = clamp(Number(l.focusCarillon !== undefined ? (typeof l.focusCarillon === "boolean" ? (l.focusCarillon ? 1.0 : 0.0) : l.focusCarillon) : 0.0), 0.0, 1.0);
      return {
        active: true,
        preset: String(l.preset || "candle_dark"),
        focusMode,
        focusSingers: hasFocusList ? focusSingers : null,
        singerFocusWeights,
        soloStrength,
        fxHaloAlpha,
        dramaticPulse,
        focusCarillon,
        ambientDim,
        dimColor: String(l.dimColor || "#090712"),
        spotColor: String(l.spotColor || "#ffbe5c"),
        spotColorAlt: String(l.spotColorAlt || "#f59e0b"),
        idleSingerBrightness,
        activeSingerBrightness,
        carillonIdleBrightness: clamp(Number(l.carillonIdleBrightness !== undefined ? l.carillonIdleBrightness : 0.35), 0.1, 1.3),
        beamAlpha,
        poolAlpha,
        flicker: clamp(Number(l.flicker !== undefined ? l.flicker : 0.32), 0.0, 1.0),
        decorWashAlpha,
        decorWashColor: String(l.decorWashColor || "#fde047"),
        decorWashColorAlt: String(l.decorWashColorAlt || "#60a5fa"),
        decorWashPattern: String(l.decorWashPattern || "none"),
        prevDecorWashPattern: String(l.prevDecorWashPattern || "none"),
        prevDecorWashAlpha,
        prevDecorWashColor: String(l.prevDecorWashColor || "#fde047"),
        prevDecorWashColorAlt: String(l.prevDecorWashColorAlt || "#60a5fa"),
        fxBoost: clamp(Number(l.fxBoost !== undefined ? l.fxBoost : 1.0), 0.5, 1.8),
        timeSec: Number(l.timeSec !== undefined ? l.timeSec : stageLightClock) || 0.0
      };
    }

    function updateStageDimMesh(camPos, lightState, alpha) {
      if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
      const effDim = lightState ? clamp(lightState.ambientDim * alpha, 0.0, 0.92) : 0.0;
      if (effDim <= 0.004) {
        if (stageDimPresent) {
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(STAGE_DIM_SLOT_ID);
          } else {
            renderer.setDynamicMesh(STAGE_DIM_SLOT_ID, null, null, 0, "scene");
          }
          stageDimPresent = false;
        }
        stageDimKey = "";
        return;
      }

      if (!stageDimPresent) {
        const orderedOverlaySlots = [STAGE_LIGHTS_SLOT_ID, SNOW_SLOT_ID, SPINDLE_SLOT_ID, FX_SLOT_ID];
        for (let s = 0; s < orderedOverlaySlots.length; s++) {
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(orderedOverlaySlots[s]);
          } else {
            renderer.setDynamicMesh(orderedOverlaySlots[s], null, null, 0, "scene");
          }
        }
        stageDimPresent = true;
        stageDimKey = "";
      }

      const lonSegs = 16;
      const latSegs = 10;
      const neededVerts = lonSegs * latSegs * 6;
      if (!stageDimPositions || stageDimPositions.length < neededVerts * 3) {
        stageDimPositions = new Float32Array(neededVerts * 3);
        stageDimColors = new Float32Array(neededVerts * 4);
      }
      // Rayon adapté au FOV/aspect courant pour ne jamais être coupé par le near plane (0.05)
      // au dézoom max (132°), tout en restant devant la table à thé (~0.42 m) et les chaises.
      const fovDeg = clamp(Number(camera && camera.fov) || 86.0, 15.0, 145.0);
      const aspect = clamp(Number(camera && camera.aspect) || 1.78, 0.5, 3.0);
      const nearPlane = 0.055;
      const halfH = nearPlane * Math.tan((fovDeg * 0.5) * Math.PI / 180.0);
      const halfW = halfH * aspect;
      const minSafeRadius = Math.hypot(nearPlane, halfW, halfH) * 1.12;
      const radius = clamp(Math.max(0.24, minSafeRadius), 0.24, 0.39);
      const cx = camPos[0] || 0.0;
      const cy = camPos[1] || 0.6;
      const cz = camPos[2] || 0.0;
      const nextDimKey = `${cx.toFixed(3)}|${cy.toFixed(3)}|${cz.toFixed(3)}|${radius.toFixed(3)}|${lightState.dimColor}|${effDim.toFixed(3)}`;
      if (stageDimKey === nextDimKey) {
        return;
      }
      stageDimKey = nextDimKey;
      const rgb = hexToRgb01(lightState.dimColor);
      let vCursor = 0;

      const pushVert = (px, py, pz) => {
        const pOff = vCursor * 3;
        const cOff = vCursor * 4;
        stageDimPositions[pOff] = px;
        stageDimPositions[pOff + 1] = py;
        stageDimPositions[pOff + 2] = pz;
        stageDimColors[cOff] = rgb[0];
        stageDimColors[cOff + 1] = rgb[1];
        stageDimColors[cOff + 2] = rgb[2];
        stageDimColors[cOff + 3] = effDim;
        vCursor++;
      };

      for (let lat = 0; lat < latSegs; lat++) {
        const phi0 = (lat / latSegs) * Math.PI;
        const phi1 = ((lat + 1) / latSegs) * Math.PI;
        const y0 = cy + Math.cos(phi0) * radius;
        const r0 = Math.sin(phi0) * radius;
        const y1 = cy + Math.cos(phi1) * radius;
        const r1 = Math.sin(phi1) * radius;
        for (let lon = 0; lon < lonSegs; lon++) {
          const th0 = (lon / lonSegs) * Math.PI * 2.0;
          const th1 = ((lon + 1) / lonSegs) * Math.PI * 2.0;
          const c0 = Math.cos(th0), s0 = Math.sin(th0);
          const c1 = Math.cos(th1), s1 = Math.sin(th1);
          const p00x = cx + c0 * r0, p00z = cz + s0 * r0;
          const p10x = cx + c1 * r0, p10z = cz + s1 * r0;
          const p01x = cx + c0 * r1, p01z = cz + s0 * r1;
          const p11x = cx + c1 * r1, p11z = cz + s1 * r1;

          pushVert(p00x, y0, p00z);
          pushVert(p01x, y1, p01z);
          pushVert(p11x, y1, p11z);
          pushVert(p00x, y0, p00z);
          pushVert(p11x, y1, p11z);
          pushVert(p10x, y0, p10z);
        }
      }

      renderer.setDynamicMesh(STAGE_DIM_SLOT_ID, stageDimPositions, stageDimColors, vCursor, "scene");
    }

    function updateStageLightsMesh(camPos, lightState, alpha, items, anchors, carillonItem) {
      if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
      const hasAnyLightGeo = Boolean(
        lightState && (
          lightState.beamAlpha > 0.004 ||
          lightState.poolAlpha > 0.004 ||
          (lightState.decorWashAlpha > 0.004 && lightState.decorWashPattern !== "none") ||
          (lightState.prevDecorWashAlpha > 0.004 && lightState.prevDecorWashPattern !== "none") ||
          lightState.fxHaloAlpha > 0.004 ||
          lightState.focusMode === "fx"
        )
      );
      if (!hasAnyLightGeo || !items || items.length === 0) {
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(STAGE_LIGHTS_SLOT_ID);
        } else {
          renderer.setDynamicMesh(STAGE_LIGHTS_SLOT_ID, null, null, 0, "scene");
        }
        return;
      }

      const targets = items.slice();
      if (carillonItem && carillonItem.quad && carillonItem.slot) {
        const carSingEnv = (carillonItem.slot.anim && carillonItem.slot.anim.singEnv) || 0.0;
        if (carSingEnv > 0.02 || lightState.carillonIdleBrightness >= 0.45 || lightState.focusCarillon > 0.2) {
          targets.push(carillonItem);
        }
      }

      const coneSides = isLowPower ? 6 : 8;
      const ringSegs = isLowPower ? 12 : 24;
      const vertsPerTarget = VERTS_PER_ELLIPSE + coneSides * 3 * 6 * 2 + ringSegs * 6 + 5 * 6;
      const decorReserve = 1600;
      const fxHaloReserve = VERTS_PER_ELLIPSE + coneSides * 2 * 6;
      const neededVerts = targets.length * vertsPerTarget + decorReserve + fxHaloReserve;
      if (!stageLightsPositions || stageLightsPositions.length < neededVerts * 3) {
        stageLightsPositions = new Float32Array(neededVerts * 3);
        stageLightsColors = new Float32Array(neededVerts * 4);
      }

      const spotRgb = hexToRgb01(lightState.spotColor);
      const spotAltRgb = hexToRgb01(lightState.spotColorAlt);
      const t = stageLightClock > 0.0 ? stageLightClock : (lightState.timeSec || 0.0);
      const dramWave = 1.0 + (lightState.dramaticPulse || 0.0) * 0.35 * Math.sin(t * 5.2);
      let vCursor = 0;

      const pushColVert = (px, py, pz, r, g, b, a) => {
        const pOff = vCursor * 3;
        const cOff = vCursor * 4;
        stageLightsPositions[pOff] = px;
        stageLightsPositions[pOff + 1] = py;
        stageLightsPositions[pOff + 2] = pz;
        stageLightsColors[cOff] = r;
        stageLightsColors[cOff + 1] = g;
        stageLightsColors[cOff + 2] = b;
        stageLightsColors[cOff + 3] = a;
        vCursor++;
      };

      const pushQuad = (p00, p10, p11, p01, r, g, b, a00, a10, a11, a01) => {
        pushColVert(p00[0], p00[1], p00[2], r, g, b, a00);
        pushColVert(p10[0], p10[1], p10[2], r, g, b, a10);
        pushColVert(p11[0], p11[1], p11[2], r, g, b, a11);
        pushColVert(p00[0], p00[1], p00[2], r, g, b, a00);
        pushColVert(p11[0], p11[1], p11[2], r, g, b, a11);
        pushColVert(p01[0], p01[1], p01[2], r, g, b, a01);
      };

      // A. Lumières architecturales sur les 4 murs (crossfade dual-pattern sans coupure)
      const rCfg = config.room || {};
      const rScale = Number(rCfg.scale) || 0.001;
      const w2 = Math.max(0.5, ((Number(rCfg.width) || 2400) * 0.5) * rScale - 0.045);
      const d2 = Math.max(0.5, ((Number(rCfg.depth) || 2624) * 0.5) * rScale - 0.045);
      const hFront = (Number(rCfg.heightFrontBack) || 1472) * rScale - 0.04;
      const hCour = (Number(rCfg.heightCour) || 1072) * rScale - 0.04;
      const hJar = (Number(rCfg.heightJar) || 784) * rScale - 0.04;
      const peakX = (Number(rCfg.peakX) || 252) * rScale * 0.85;
      const peakY = (Number(rCfg.peakY) || 1452) * rScale - 0.03;
      const rawW2 = Math.max(0.5, ((Number(rCfg.width) || 2400) * 0.5) * rScale);
      const rawPeakX = (Number(rCfg.peakX) || 252) * rScale;
      const rawPeakY = (Number(rCfg.peakY) || 1452) * rScale;
      const rawHCour = (Number(rCfg.heightCour) || 1072) * rScale;
      const rawHJar = (Number(rCfg.heightJar) || 784) * rScale;
      const roofYAtX = (x) => {
        if (x <= rawPeakX) {
          const u = clamp((x + rawW2) / Math.max(0.05, rawPeakX + rawW2), 0.0, 1.0);
          return rawHJar + (rawPeakY - rawHJar) * u;
        }
        const u = clamp((x - rawPeakX) / Math.max(0.05, rawW2 - rawPeakX), 0.0, 1.0);
        return rawPeakY + (rawHCour - rawPeakY) * u;
      };

      const wallPt = (wIdx, u, y) => {
        if (wIdx === 0) return [lerp(-w2, w2, u), y, -d2];
        if (wIdx === 1) return [w2, y, lerp(-d2, d2, u)];
        if (wIdx === 2) return [lerp(w2, -w2, u), y, d2];
        return [-w2, y, lerp(d2, -d2, u)];
      };
      const wallHeight = (wIdx) => (wIdx === 1 ? hCour : (wIdx === 3 ? hJar : hFront));

      const emitDecorWashPattern = (pat, washAlpha, colAHex, colBHex) => {
        const decorA = clamp(washAlpha * alpha * dramWave, 0.0, 0.65);
        if (decorA <= 0.004 || !pat || pat === "none") return;
        const dRgbA = hexToRgb01(colAHex || "#fde047");
        const dRgbB = hexToRgb01(colBHex || "#60a5fa");

        if (pat === "walls") {
          for (let wIdx = 0; wIdx < 4; wIdx++) {
            const hTop = wallHeight(wIdx);
            const hMid = hTop * 0.52;
            const mix = 0.5 + 0.5 * Math.sin(t * 0.9 + wIdx * 1.57);
            const rW = lerp(dRgbA[0], dRgbB[0], mix);
            const gW = lerp(dRgbA[1], dRgbB[1], mix);
            const bW = lerp(dRgbA[2], dRgbB[2], mix);
            const aPeak = clamp(decorA * (0.78 + 0.22 * Math.sin(t * 1.2 + wIdx)), 0.0, 0.60);
            pushQuad(wallPt(wIdx, 0.02, 0.04), wallPt(wIdx, 0.98, 0.04), wallPt(wIdx, 0.98, hMid), wallPt(wIdx, 0.02, hMid), rW, gW, bW, 0.0, 0.0, aPeak, aPeak);
            pushQuad(wallPt(wIdx, 0.02, hMid), wallPt(wIdx, 0.98, hMid), wallPt(wIdx, 0.98, hTop), wallPt(wIdx, 0.02, hTop), rW, gW, bW, aPeak, aPeak, 0.0, 0.0);
          }
        } else if (pat === "cathedral") {
          for (let wIdx = 0; wIdx < 4; wIdx++) {
            const hTop = wallHeight(wIdx);
            for (let s = 0; s < 3; s++) {
              const uC = 0.20 + s * 0.30 + Math.sin(t * 0.55 + wIdx + s) * 0.03;
              const topHalf = 0.055;
              const botHalf = 0.14;
              const mix = (wIdx + s) % 2 === 0 ? 0.15 : 0.85;
              const rW = lerp(dRgbA[0], dRgbB[0], mix);
              const gW = lerp(dRgbA[1], dRgbB[1], mix);
              const bW = lerp(dRgbA[2], dRgbB[2], mix);
              const pulse = 0.72 + 0.28 * Math.sin(t * 1.3 + wIdx * 1.1 + s * 1.7);
              const aTop = clamp(decorA * 0.95 * pulse, 0.0, 0.60);
              const aMid = clamp(decorA * 0.52 * pulse, 0.0, 0.40);
              const yMid = hTop * 0.48;
              const uMidL = clamp(uC - lerp(topHalf, botHalf, 0.5), 0.01, 0.99);
              const uMidR = clamp(uC + lerp(topHalf, botHalf, 0.5), 0.01, 0.99);
              const pTopL = [peakX * 0.25 + wallPt(wIdx, clamp(uC - topHalf, 0.01, 0.99), hTop)[0] * 0.75, Math.min(peakY, hTop), wallPt(wIdx, clamp(uC - topHalf, 0.01, 0.99), hTop)[2] * 0.85];
              const pTopR = [peakX * 0.25 + wallPt(wIdx, clamp(uC + topHalf, 0.01, 0.99), hTop)[0] * 0.75, Math.min(peakY, hTop), wallPt(wIdx, clamp(uC + topHalf, 0.01, 0.99), hTop)[2] * 0.85];
              pushQuad(wallPt(wIdx, uMidL, yMid), wallPt(wIdx, uMidR, yMid), pTopR, pTopL, rW, gW, bW, aMid, aMid, aTop, aTop);
              pushQuad(wallPt(wIdx, clamp(uC - botHalf, 0.01, 0.99), 0.04), wallPt(wIdx, clamp(uC + botHalf, 0.01, 0.99), 0.04), wallPt(wIdx, uMidR, yMid), wallPt(wIdx, uMidL, yMid), rW, gW, bW, 0.0, 0.0, aMid, aMid);
            }
          }
        } else if (pat === "sweep") {
          const sweepCount = 6;
          for (let k = 0; k < sweepCount; k++) {
            const ang = t * 0.55 + (k * Math.PI * 2.0) / sweepCount;
            const dx = Math.cos(ang);
            const dz = Math.sin(ang);
            const tx = Math.abs(dx) > 1e-4 ? (w2 / Math.abs(dx)) : 1e6;
            const tz = Math.abs(dz) > 1e-4 ? (d2 / Math.abs(dz)) : 1e6;
            let wIdx = 0;
            let u = 0.5;
            if (tz <= tx) {
              const hitX = dx * tz;
              if (dz < 0) { wIdx = 0; u = (hitX + w2) / (2.0 * w2); }
              else { wIdx = 2; u = (w2 - hitX) / (2.0 * w2); }
            } else {
              const hitZ = dz * tx;
              if (dx > 0) { wIdx = 1; u = (hitZ + d2) / (2.0 * d2); }
              else { wIdx = 3; u = (d2 - hitZ) / (2.0 * d2); }
            }
            const uL = clamp(u - 0.14, 0.01, 0.99);
            const uR = clamp(u + 0.14, 0.01, 0.99);
            const hTop = wallHeight(wIdx);
            const rW = k % 2 === 0 ? dRgbA[0] : dRgbB[0];
            const gW = k % 2 === 0 ? dRgbA[1] : dRgbB[1];
            const bW = k % 2 === 0 ? dRgbA[2] : dRgbB[2];
            const aSweep = clamp(decorA * 0.92, 0.0, 0.58);
            const apex = [peakX * 0.2, peakY * 0.94, 0.0];
            const pL = wallPt(wIdx, uL, 0.08);
            const pR = wallPt(wIdx, uR, 0.08);
            const pTL = wallPt(wIdx, uL, hTop * 0.85);
            const pTR = wallPt(wIdx, uR, hTop * 0.85);
            pushQuad(pL, pR, pTR, pTL, rW, gW, bW, 0.0, 0.0, aSweep * 0.65, aSweep * 0.65);
            pushQuad(pTL, pTR, apex, apex, rW, gW, bW, aSweep * 0.65, aSweep * 0.65, aSweep, aSweep);
          }
        } else if (pat === "horizon") {
          for (let wIdx = 0; wIdx < 4; wIdx++) {
            const hTop = Math.min(wallHeight(wIdx), 1.02);
            const yBot = 0.12;
            const yMid = lerp(yBot, hTop, 0.48);
            const segs = 4;
            for (let s = 0; s < segs; s++) {
              const u0 = 0.02 + (s / segs) * 0.96;
              const u1 = 0.02 + ((s + 1) / segs) * 0.96;
              const m0 = 0.5 + 0.5 * Math.sin(t * 1.4 + wIdx * 1.5 + u0 * 3.14);
              const rW = lerp(dRgbA[0], dRgbB[0], m0);
              const gW = lerp(dRgbA[1], dRgbB[1], m0);
              const bW = lerp(dRgbA[2], dRgbB[2], m0);
              const aH = clamp(decorA * (0.72 + 0.28 * Math.sin(t * 1.8 + s + wIdx)), 0.0, 0.56);
              pushQuad(wallPt(wIdx, u0, yBot), wallPt(wIdx, u1, yBot), wallPt(wIdx, u1, yMid), wallPt(wIdx, u0, yMid), rW, gW, bW, 0.0, 0.0, aH, aH);
              pushQuad(wallPt(wIdx, u0, yMid), wallPt(wIdx, u1, yMid), wallPt(wIdx, u1, hTop), wallPt(wIdx, u0, hTop), rW, gW, bW, aH, aH, 0.0, 0.0);
            }
          }
        } else if (pat === "floor_rim") {
          for (let wIdx = 0; wIdx < 4; wIdx++) {
            const hTop = Math.min(wallHeight(wIdx), 0.36);
            const yBot = 0.04;
            const yMid = lerp(yBot, hTop, 0.44);
            const segs = 4;
            for (let s = 0; s < segs; s++) {
              const u0 = 0.02 + (s / segs) * 0.96;
              const u1 = 0.02 + ((s + 1) / segs) * 0.96;
              const m0 = 0.5 + 0.5 * Math.sin(t * 1.6 + wIdx * 1.3 + u0 * 3.14);
              const rW = lerp(dRgbA[0], dRgbB[0], m0);
              const gW = lerp(dRgbA[1], dRgbB[1], m0);
              const bW = lerp(dRgbA[2], dRgbB[2], m0);
              const aH = clamp(decorA * 0.72 * (0.75 + 0.25 * Math.sin(t * 2.1 + s + wIdx)), 0.0, 0.42);
              pushQuad(wallPt(wIdx, u0, yBot), wallPt(wIdx, u1, yBot), wallPt(wIdx, u1, yMid), wallPt(wIdx, u0, yMid), rW, gW, bW, 0.0, 0.0, aH, aH);
              pushQuad(wallPt(wIdx, u0, yMid), wallPt(wIdx, u1, yMid), wallPt(wIdx, u1, hTop), wallPt(wIdx, u0, hTop), rW, gW, bW, aH, aH, 0.0, 0.0);
            }
          }
        }
      };

      if (lightState.prevDecorWashAlpha > 0.004 && lightState.prevDecorWashPattern !== "none") {
        emitDecorWashPattern(lightState.prevDecorWashPattern, lightState.prevDecorWashAlpha, lightState.prevDecorWashColor, lightState.prevDecorWashColorAlt);
      }
      if (lightState.decorWashAlpha > 0.004 && lightState.decorWashPattern !== "none") {
        emitDecorWashPattern(lightState.decorWashPattern, lightState.decorWashAlpha, lightState.decorWashColor, lightState.decorWashColorAlt);
      }

      // B. Halo central de scène lorsque le focus est sur les FX (fondu continu via fxHaloAlpha)
      const fxHaloW = lightState.fxHaloAlpha > 0.004 ? lightState.fxHaloAlpha : (lightState.focusMode === "fx" ? 1.0 : 0.0);
      if (fxHaloW > 0.004) {
        const floorY = (anchors && anchors[0] && anchors[0].pos) ? (Number(anchors[0].pos[1]) || 0.0) : 0.0;
        const fxPulse = (0.85 + 0.15 * Math.sin(t * 2.2)) * dramWave * fxHaloW;
        const fxPoolA = clamp(0.32 * fxPulse * alpha, 0.0, 0.50);
        vCursor = appendSoftEllipseShadow(
          stageLightsPositions,
          stageLightsColors,
          vCursor,
          0.0,
          floorY + 0.011,
          -0.32,
          0.82,
          0.72,
          0.0,
          fxPoolA,
          spotRgb[0], spotRgb[1], spotRgb[2],
          ellipseSegStep
        );
        const fxBeamA = clamp(0.14 * fxPulse * alpha, 0.0, 0.26);
        for (let s = 0; s < coneSides; s++) {
          const a0 = (s / coneSides) * Math.PI * 2.0;
          const a1 = ((s + 1) / coneSides) * Math.PI * 2.0;
          const c0 = Math.cos(a0), s0 = Math.sin(a0);
          const c1 = Math.cos(a1), s1 = Math.sin(a1);
          const rTop = 0.14;
          const rBot = 0.78;
          const yTop = 1.44;
          const yBot = floorY + 0.03;
          pushQuad(
            [c0 * rTop, yTop, -0.32 + s0 * rTop],
            [c1 * rTop, yTop, -0.32 + s1 * rTop],
            [c1 * rBot, yBot, -0.32 + s1 * rBot],
            [c0 * rBot, yBot, -0.32 + s0 * rBot],
            spotAltRgb[0], spotAltRgb[1], spotAltRgb[2],
            fxBeamA * 0.7, fxBeamA * 0.7, 0.0, 0.0
          );
        }
      }

      // C. Flaques, anneaux de poursuite & double cône des chanteurs / carillon
      const soloStr = clamp(Number(lightState.soloStrength) || 0.0, 0.0, 1.0);
      for (let i = 0; i < targets.length; i++) {
        const it = targets[i];
        const quad = it.quad;
        const anim = (it.slot && it.slot.anim) ? it.slot.anim : {};
        const anchor = it.anchor || (anchors && anchors[it.idx]) || {};
        const floorY = anchor.pos ? (Number(anchor.pos[1]) || 0.0) : 0.0;
        const singBoost = smoothstep(0.02, 0.30, anim.singEnv || 0.0);
        const isCarillonTarget = Boolean(it.slotId && it.slotId === CARILLON_PLAYER_SLOT_ID);
        const fWeight = isCarillonTarget
          ? Math.max(lightState.focusCarillon || 0.0, 1.0 - soloStr)
          : (lightState.singerFocusWeights && lightState.singerFocusWeights[it.idx] !== undefined ? lightState.singerFocusWeights[it.idx] : 1.0);
        const soloScale = lerp(0.10, 1.55, fWeight);
        let focusScale = lerp(1.0, soloScale, soloStr);
        if (lightState.focusMode === "decor") {
          focusScale *= 0.68;
        } else if (lightState.focusMode === "fx") {
          focusScale *= 0.78;
        }
        const soloFocus = soloStr * fWeight;
        const flickerMod = (1.0 +
          Math.sin(t * 7.3 + it.idx * 2.1) * 0.08 * lightState.flicker +
          Math.sin(t * 13.1 + it.idx * 1.3) * 0.04 * lightState.flicker) * (1.0 + (lightState.dramaticPulse || 0.0) * 0.18 * Math.sin(t * 5.2 + it.idx));

        const altBlend = clamp((it.idx === 5 ? 0.55 : (it.idx % 2 === 1 ? 0.25 : 0.0)) + singBoost * 0.35, 0.0, 1.0);
        const rC = lerp(spotRgb[0], spotAltRgb[0], altBlend);
        const gC = lerp(spotRgb[1], spotAltRgb[1], altBlend);
        const bC = lerp(spotRgb[2], spotAltRgb[2], altBlend);

        const cx = quad.center[0];
        const cz = quad.center[2];

        // 1. Flaque lumineuse douce au sol sous le chanteur + anneau cible pour les solos
        if (lightState.poolAlpha > 0.004) {
          const poolA = clamp(lightState.poolAlpha * (0.45 + 0.65 * singBoost) * focusScale * flickerMod * alpha, 0.0, 0.72);
          if (poolA > 0.004) {
            vCursor = appendSoftEllipseShadow(
              stageLightsPositions,
              stageLightsColors,
              vCursor,
              cx,
              floorY + 0.009,
              cz,
              quad.halfW * (1.28 + singBoost * 0.38) * (soloFocus > 0.35 ? 1.18 : 1.0),
              quad.halfW * (1.08 + singBoost * 0.32) * (soloFocus > 0.35 ? 1.18 : 1.0),
              anchor.yawRad || 0.0,
              poolA,
              rC, gC, bC,
              ellipseSegStep
            );
          }
          if (soloFocus > 0.25) {
            const ringRIn = quad.halfW * (0.98 + 0.08 * Math.sin(t * 3.0));
            const ringROut = ringRIn + 0.032;
            const ringA = clamp(soloFocus * 0.62 * alpha, 0.0, 0.75);
            for (let s = 0; s < ringSegs; s++) {
              const a0 = (s / ringSegs) * Math.PI * 2.0;
              const a1 = ((s + 1) / ringSegs) * Math.PI * 2.0;
              const c0 = Math.cos(a0), s0 = Math.sin(a0);
              const c1 = Math.cos(a1), s1 = Math.sin(a1);
              pushQuad(
                [cx + c0 * ringRIn, floorY + 0.012, cz + s0 * ringRIn],
                [cx + c0 * ringROut, floorY + 0.012, cz + s0 * ringROut],
                [cx + c1 * ringROut, floorY + 0.012, cz + s1 * ringROut],
                [cx + c1 * ringRIn, floorY + 0.012, cz + s1 * ringRIn],
                lerp(rC, 1.0, 0.55), lerp(gC, 1.0, 0.55), lerp(bC, 1.0, 0.55),
                ringA * 0.25, ringA, ringA, ringA * 0.25
              );
            }
          }
        }

        // 2. Cône de projecteur volumétrique (+ cœur concentré pour poursuite solo)
        if (lightState.beamAlpha > 0.004) {
          const beamA = clamp(lightState.beamAlpha * (0.42 + 0.78 * singBoost) * focusScale * flickerMod * alpha, 0.0, 0.48);
          if (beamA > 0.004) {
            const topX = cx * 0.72;
            const rTop = 0.045;
            const roofMaxY = Math.min(roofYAtX(topX - rTop), roofYAtX(topX + rTop)) - 0.025;
            const topY = Math.max(floorY + 0.45, Math.min(1.42, roofMaxY));
            const topZ = cz * 0.72;
            const botY = floorY + 0.03;
            const rBot = quad.halfW * (1.35 + singBoost * 0.30);
            const hiX = lerp(topX, cx, 0.16);
            const hiY = lerp(topY, botY, 0.16);
            const hiZ = lerp(topZ, cz, 0.16);
            const rHi = lerp(rTop, rBot, 0.16);
            const midX = lerp(topX, cx, 0.55);
            const midY = lerp(topY, botY, 0.55);
            const midZ = lerp(topZ, cz, 0.55);
            const rMid = lerp(rTop, rBot, 0.55);

            const rings = [
              { x: topX, y: topY, z: topZ, r: rTop, a: 0.0 },
              { x: hiX, y: hiY, z: hiZ, r: rHi, a: beamA * 0.82 },
              { x: midX, y: midY, z: midZ, r: rMid, a: beamA * 0.45 },
              { x: cx, y: botY, z: cz, r: rBot, a: 0.0 }
            ];
            for (let band = 0; band < 3; band++) {
              const ra = rings[band];
              const rb = rings[band + 1];
              for (let s = 0; s < coneSides; s++) {
                const a0 = (s / coneSides) * Math.PI * 2.0;
                const a1 = ((s + 1) / coneSides) * Math.PI * 2.0;
                const c0 = Math.cos(a0), s0 = Math.sin(a0);
                const c1 = Math.cos(a1), s1 = Math.sin(a1);
                const ax0 = ra.x + c0 * ra.r, az0 = ra.z + s0 * ra.r;
                const ax1 = ra.x + c1 * ra.r, az1 = ra.z + s1 * ra.r;
                const bx0 = rb.x + c0 * rb.r, bz0 = rb.z + s0 * rb.r;
                const bx1 = rb.x + c1 * rb.r, bz1 = rb.z + s1 * rb.r;
                pushColVert(ax0, ra.y, az0, rC, gC, bC, ra.a);
                pushColVert(bx0, rb.y, bz0, rC, gC, bC, rb.a);
                pushColVert(bx1, rb.y, bz1, rC, gC, bC, rb.a);
                pushColVert(ax0, ra.y, az0, rC, gC, bC, ra.a);
                pushColVert(bx1, rb.y, bz1, rC, gC, bC, rb.a);
                pushColVert(ax1, ra.y, az1, rC, gC, bC, ra.a);
              }
            }

            if (soloFocus > 0.35) {
              const coreA = clamp(beamA * 0.88 * soloFocus, 0.0, 0.36);
              const coreRings = [
                { x: topX, y: topY, z: topZ, r: 0.024, a: 0.0 },
                { x: hiX, y: hiY, z: hiZ, r: lerp(0.024, quad.halfW * 0.85, 0.16), a: coreA * 0.88 },
                { x: midX, y: midY, z: midZ, r: quad.halfW * 0.42, a: coreA * 0.50 },
                { x: cx, y: botY, z: cz, r: quad.halfW * 0.85, a: 0.0 }
              ];
              const rcCore = lerp(rC, 1.0, 0.65);
              const gcCore = lerp(gC, 1.0, 0.65);
              const bcCore = lerp(bC, 1.0, 0.65);
              for (let band = 0; band < 3; band++) {
                const ra = coreRings[band];
                const rb = coreRings[band + 1];
                for (let s = 0; s < coneSides; s++) {
                  const a0 = (s / coneSides) * Math.PI * 2.0;
                  const a1 = ((s + 1) / coneSides) * Math.PI * 2.0;
                  const c0 = Math.cos(a0), s0 = Math.sin(a0);
                  const c1 = Math.cos(a1), s1 = Math.sin(a1);
                  const ax0 = ra.x + c0 * ra.r, az0 = ra.z + s0 * ra.r;
                  const ax1 = ra.x + c1 * ra.r, az1 = ra.z + s1 * ra.r;
                  const bx0 = rb.x + c0 * rb.r, bz0 = rb.z + s0 * rb.r;
                  const bx1 = rb.x + c1 * rb.r, bz1 = rb.z + s1 * rb.r;
                  pushColVert(ax0, ra.y, az0, rcCore, gcCore, bcCore, ra.a);
                  pushColVert(bx0, rb.y, bz0, rcCore, gcCore, bcCore, rb.a);
                  pushColVert(bx1, rb.y, bz1, rcCore, gcCore, bcCore, rb.a);
                  pushColVert(ax0, ra.y, az0, rcCore, gcCore, bcCore, ra.a);
                  pushColVert(bx1, rb.y, bz1, rcCore, gcCore, bcCore, rb.a);
                  pushColVert(ax1, ra.y, az1, rcCore, gcCore, bcCore, ra.a);
                }
              }
            }

            // 3. Poussières dorées / étincelles flottantes dans le faisceau actif
            const moteLimit = isLowPower
              ? 0
              : (soloFocus > 0.35
                ? 5
                : (singBoost > 0.15 && focusScale > 0.4 ? 3 : 0));
            if (moteLimit > 0) {
              const dxC = camPos[0] - cx;
              const dzC = camPos[2] - cz;
              const dLen = Math.hypot(dxC, dzC) || 1.0;
              const rx = dzC / dLen;
              const rz = -dxC / dLen;
              const moteBoost = soloFocus > 0.35 ? Math.max(0.75, singBoost) : singBoost;
              for (let m = 0; m < moteLimit; m++) {
                const life = (t * 0.42 + m * (1.0 / moteLimit) + it.idx * 0.17) % 1.0;
                const orbitAng = t * 1.1 + m * 2.1 + it.idx;
                const radM = quad.halfW * (0.28 + 0.36 * Math.sin(life * Math.PI));
                const mx = cx + Math.cos(orbitAng) * radM;
                const my = floorY + 0.18 + life * 0.65;
                const mz = cz + Math.sin(orbitAng) * radM;
                const sz = 0.008 + moteBoost * 0.006;
                const mAlpha = clamp(Math.sin(life * Math.PI) * moteBoost * 0.72 * alpha, 0.0, 0.85);
                const pts = [
                  [0, sz * 1.4], [sz * 0.85, 0], [0, -sz * 1.4],
                  [0, sz * 1.4], [0, -sz * 1.4], [-sz * 0.85, 0]
                ];
                for (let k = 0; k < 6; k++) {
                  pushColVert(mx + rx * pts[k][0], my + pts[k][1], mz + rz * pts[k][0], rC, gC, bC, mAlpha);
                }
              }
            }
          }
        }
      }

      renderer.setDynamicMesh(STAGE_LIGHTS_SLOT_ID, stageLightsPositions, stageLightsColors, vCursor, "scene");
    }

    function updateQuads(forceDraw) {
      if (!renderer || typeof renderer.setDynamicTexturedQuad !== "function") return;
      if (!params.enabled) {
        clearAllSlots();
        return;
      }

      const anchors = computeChairAnchors();
      const n = anchors.length;
      ensureDinoSlots(n);

      const pose = getCameraPose();
      const camPos = pose.position || [0.0, 0.6, 0.0];
      const alpha = clamp(Number(params.opacity) ?? 1.0, 0.0, 1.0);
      const lightState = getEffectiveStageLighting();

      updateStageDimMesh(camPos, lightState, alpha);
      currentFrameRedrawBudgetLeft = maxRedrawsPerFrame;
      const doDynMeshTick = Boolean(forceDraw || !isLowPower || dynMeshAccum >= 0.048);

      const items = [];
      const redrawCandidates = [];
      for (let i = 0; i < n; i++) {
        const slot = dinoSlots[i];
        const quad = buildBillboardQuad(anchors[i], camPos, i, slot.swapWorldPos, slot.swapTiltDeg, slot.profileIdx, slot.waveOffset, slot.quadPositions, slot.turnYawDeg || 0.0, slot.species);
        slot.corners = quad.corners;
        slot.center = quad.center;
        slot.basePos = quad.basePos;
        slot.right = quad.right;
        slot.up = quad.up;
        slot.normal = quad.normal;
        slot.halfW = quad.halfW;
        slot.halfH = quad.halfH;
        slot.scaleMult = quad.scaleMult;
        slot.seatOffset = quad.seatOffset;

        const vs = resolveVoiceState(i);
        const vsKey = vs.active ? String(vs.noteKey || ((vs.triggerId || "") + ":" + (vs.noteIdx ?? "") + ":" + (vs.vowel || ""))) : "";
        const wasSettled = Boolean(slot.anim.settledRest);
        const voiceChanged = Boolean(vs.active) !== Boolean(slot.anim.prevVoiceActive) || vsKey !== slot.anim.prevRenderedNoteKey;
        slot.anim.prevVoiceActive = Boolean(vs.active);
        slot.anim.prevRenderedNoteKey = vsKey;

        updateAnimState(slot.anim, vs, lastStepDt, i);

        let singerLightCtx = null;
        if (lightState) {
          const singFactor = smoothstep(0.02, 0.28, slot.anim.singEnv || 0.0);
          const fWeight = lightState.singerFocusWeights && lightState.singerFocusWeights[i] !== undefined
            ? lightState.singerFocusWeights[i]
            : 1.0;
          const soloStr = clamp(Number(lightState.soloStrength) || 0.0, 0.0, 1.0);
          const baseB = lerp(lightState.idleSingerBrightness, lightState.activeSingerBrightness, singFactor);
          const soloFocusedB = lerp(lightState.idleSingerBrightness, lightState.activeSingerBrightness, Math.max(0.72, singFactor));
          const soloDimmedB = lightState.idleSingerBrightness * (0.65 + 0.20 * singFactor);
          const soloTargetB = lerp(soloDimmedB, soloFocusedB, fWeight);
          const roarPop = clamp(slot.anim.roarEnv || 0.0, 0.0, 1.0);
          const singerB = clamp(lerp(baseB, soloTargetB, soloStr) + roarPop * 0.28, 0.1, 1.35);
          const stageLightKey = `${Math.round(lightState.ambientDim * lightQuantStep)}|${Math.round(singerB * lightQuantStep)}|${lightState.focusMode}|${Math.round(fWeight * lightQuantStep * 0.5)}|${Math.round(soloStr * lightQuantStep * 0.5)}|${lightState.spotColor}|${lightState.dimColor}|${Math.round((lightState.decorWashAlpha || 0) * lightQuantStep * 0.5)}`;
          if (slot.anim.lastStageLightKey !== stageLightKey) {
            slot.anim.lastStageLightKey = stageLightKey;
            slot.anim.settledRest = false;
            if (!isLowPower || (slot.anim.singEnv || 0.0) <= 0.004) {
              slot.anim.forceNextDraw = true;
            }
          }
          singerLightCtx = {
            active: true,
            focusMode: lightState.focusMode,
            ambientDim: lightState.ambientDim,
            decorWashAlpha: lightState.decorWashAlpha,
            beamAlpha: lightState.beamAlpha,
            brightness: singerB,
            dimColor: lightState.dimColor,
            spotColor: lightState.spotColor
          };
        } else if (slot.anim.lastStageLightKey) {
          slot.anim.lastStageLightKey = "";
          slot.anim.settledRest = false;
          slot.anim.forceNextDraw = true;
        }

        const pinsMoving = Boolean(slot.anim.smoothPins && slot.anim.smoothPins.some((p) =>
          Math.hypot(p.x - p.rx, p.y - p.ry) > 0.12 || Math.abs(p.rotDeg) > 0.25 || Math.abs(p.scale - 1.0) > 0.003
        ));
        const isAtRestNow = !vs.active &&
          slot.anim.singEnv === 0.0 &&
          slot.anim.smoothDyn === 0.0 &&
          (slot.anim.gestureEnergy || 0.0) === 0.0 &&
          (slot.anim.motionPause || 0.0) === 0.0 &&
          slot.anim.mouthOpen === 0.0 &&
          slot.anim.eyeHappy === 0.0 &&
          slot.anim.moodJoy <= 0.008 &&
          slot.anim.moodLament <= 0.008 &&
          slot.anim.moodWhisper <= 0.008 &&
          slot.anim.moodHeroic <= 0.008 &&
          Math.abs(slot.anim.onsetKick) === 0.0 &&
          Math.abs(slot.anim.squash) === 0.0 &&
          Math.abs(slot.anim.headTilt) === 0.0 &&
          Math.abs(slot.anim.headPitch) === 0.0 &&
          Math.abs(slot.anim.antennaAngle) === 0.0 &&
          (slot.anim.transitionMotion || 0.0) <= 0.002 &&
          (slot.anim.exitingHatExit || 0.0) <= 0.002 &&
          !pinsMoving;

        slot.anim.pendingPuppetDt = (slot.anim.pendingPuppetDt || 0.0) + lastStepDt;
        slot.anim.redrawAccum = (slot.anim.redrawAccum || 0.0) + lastStepDt;
        const wantsCadenceDraw = !isAtRestNow && slot.anim.redrawAccum >= redrawInterval;
        const priorityDraw = Boolean(voiceChanged || (isAtRestNow && !wasSettled));
        if (forceDraw || priorityDraw || slot.anim.forceNextDraw || wantsCadenceDraw) {
          redrawCandidates.push({
            idx: i,
            isCarillon: false,
            slot,
            vs,
            lightCtx: singerLightCtx,
            isAtRestNow,
            priorityDraw,
            freshStrike: false
          });
        }

        items.push({ idx: i, slot, quad, anchor: anchors[i] });
      }

      const carillonPrep = prepareCarillonFrame(camPos, alpha, anchors, lightState, doDynMeshTick);
      const carillonItem = carillonPrep ? {
        slotId: carillonPrep.slotId,
        idx: carillonPrep.idx,
        slot: carillonPrep.slot,
        quad: carillonPrep.quad,
        anchor: carillonPrep.anchor
      } : null;
      if (carillonPrep && (forceDraw || carillonPrep.redrawCandidate)) {
        redrawCandidates.push(carillonPrep.redrawCandidate || {
          idx: 8,
          isCarillon: true,
          slot: carillonPlayer,
          vs: resolveCarillonVoiceState(),
          lightCtx: null,
          isAtRestNow: false,
          priorityDraw: true,
          freshStrike: false
        });
      }

      if (redrawCandidates.length > 0) {
        if (!forceDraw && redrawCandidates.length > maxRedrawsPerFrame) {
          redrawCandidates.sort((a, b) => {
            const sa = (a.slot.anim.redrawAccum || 0.0) + (a.freshStrike ? 0.220 : (a.priorityDraw ? 0.020 : 0.0));
            const sb = (b.slot.anim.redrawAccum || 0.0) + (b.freshStrike ? 0.220 : (b.priorityDraw ? 0.020 : 0.0));
            return sb - sa;
          });
        }
        for (let c = 0; c < redrawCandidates.length; c++) {
          const m = redrawCandidates[c];
          if (!forceDraw && currentFrameRedrawBudgetLeft <= 0) {
            if (m.priorityDraw) m.slot.anim.forceNextDraw = true;
            continue;
          }
          const drawDt = clamp(m.slot.anim.pendingPuppetDt || lastStepDt, 0.001, 0.1);
          renderDinoFrame(m.slot.canvas, m.idx, m.slot.species, m.slot.anim, m.vs, params, m.slot.shadowCanvas, drawDt, m.lightCtx, renderQuality);
          m.slot.canvas._h2Version = (m.slot.canvas._h2Version || 1) + 1;
          m.slot.anim.settledRest = m.isAtRestNow;
          m.slot.anim.pendingPuppetDt = 0.0;
          m.slot.anim.redrawAccum = 0.0;
          m.slot.anim.forceNextDraw = false;
          if (!forceDraw) {
            currentFrameRedrawBudgetLeft = Math.max(0, currentFrameRedrawBudgetLeft - 1);
          }
        }
      }

      if (doDynMeshTick && typeof renderer.setDynamicMesh === "function") {
        const effShadow = clamp(Number(params.shadowOpacity ?? 0.68), 0.0, 1.0) * alpha;
        if (params.shadowEnabled !== false && effShadow > 0.005 && items.length > 0) {
          const maxVerts = items.length * VERTS_PER_ELLIPSE * 2;
          if (!shadowPositions || shadowPositions.length < maxVerts * 3) {
            shadowPositions = new Float32Array(maxVerts * 3);
            shadowColors = new Float32Array(maxVerts * 4);
          }
          let vCursor = 0;
          const rSh = 16 / 255;
          const gSh = 11 / 255;
          const bSh = 28 / 255;
          const castAngle = Math.atan2(SHADOW_CAST_X, SHADOW_CAST_Z);
          const rCfgSh = config.room || {};
          const rScaleSh = Number(rCfgSh.scale) || 0.001;
          const w2Wall = ((Number(rCfgSh.width) || 2400.0) * 0.5) * rScaleSh;
          const d2Wall = ((Number(rCfgSh.depth) || 2624.0) * 0.5) * rScaleSh;
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const anchor = it.anchor || {};
            const quad = it.quad;
            const anim = it.slot.anim;
            const floorY = anchor.pos ? Number(anchor.pos[1]) || 0.0 : 0.0;
            const seatY = anchor.seatPos ? Number(anchor.seatPos[1]) || (floorY + 0.22) : (floorY + 0.22);
            const insideRoom = Math.abs(quad.center[0]) <= w2Wall + 0.04 && Math.abs(quad.center[2]) <= d2Wall + 0.04;
            const shRoomFade = insideRoom ? 1.0 : 0.0;
            const hAboveFloor = Math.max(0.15, quad.center[1] - floorY);
            const singPulse = 1.0 + clamp(anim.singEnv || 0.0, 0.0, 1.0) * 0.07;

            // 1. Ombre portée au sol (projection décalée uniforme avec les chaises 3D)
            vCursor = appendSoftEllipseShadow(
              shadowPositions,
              shadowColors,
              vCursor,
              quad.center[0] + hAboveFloor * SHADOW_CAST_X,
              floorY + 0.0054,
              quad.center[2] + hAboveFloor * SHADOW_CAST_Z,
              quad.halfW * 0.96 * singPulse,
              (quad.halfW * 0.92 + quad.halfH * 0.42) * singPulse,
              castAngle,
              0.46 * effShadow * shRoomFade,
              rSh,
              gSh,
              bSh,
              ellipseSegStep
            );

            // 2. Ombre de contact sur l'assise de la chaise (profondeur Z-bufférée avec le dossier)
            const sp = anchor.seatPos || [quad.center[0], seatY, quad.center[2]];
            const fx = anchor.forward ? anchor.forward[0] : 0.0;
            const fz = anchor.forward ? anchor.forward[2] : 0.0;
            const distFromSeat = Array.isArray(it.slot.swapWorldPos) ? Math.hypot(quad.center[0] - sp[0], quad.center[2] - sp[2]) : 0.0;
            const seatFade = clamp(1.0 - distFromSeat * 4.0, 0.0, 1.0);
            vCursor = appendSoftEllipseShadow(
              shadowPositions,
              shadowColors,
              vCursor,
              sp[0] + fx * 0.015,
              seatY + 0.010,
              sp[2] + fz * 0.015,
              clamp(quad.halfW * 0.74, 0.08, 0.21),
              clamp(quad.halfW * 0.56, 0.06, 0.16),
              anchor.yawRad || 0.0,
              0.52 * effShadow * seatFade,
              rSh,
              gSh,
              bSh,
              ellipseSegStep
            );
          }
          renderer.setDynamicMesh(SHADOW_SLOT_ID, shadowPositions, shadowColors, vCursor, "scene");
        } else if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(SHADOW_SLOT_ID);
        } else {
          renderer.setDynamicMesh(SHADOW_SLOT_ID, null, null, 0, "scene");
        }
      }

      if (doDynMeshTick) {
        updateSnowMesh(camPos, transitionState && transitionState.snow, lightState);
        updateSpindleRibbons(camPos, transitionState && transitionState.spindle, items, anchors, lightState);
        updateChoirFxMesh(camPos, transitionState && transitionState.fx, lightState, alpha);
      }
      updateTeaTable(camPos, alpha, anchors, doDynMeshTick);
      if (doDynMeshTick) {
        updateStageLightsMesh(camPos, lightState, alpha, items, anchors, carillonItem);
        dynMeshAccum = 0.0;
      }
      if (carillonItem) {
        items.push(carillonItem);
      }

      items.sort((a, b) => b.quad.distSq - a.quad.distSq);

      for (let i = n; i < 12; i++) {
        const sid = SLOT_PREFIX + i;
        if (typeof renderer.removeSlot === "function") renderer.removeSlot(sid);
      }
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const quadAlpha = clamp(alpha * (it.slot.swapAlpha !== undefined ? it.slot.swapAlpha : 1.0), 0.0, 1.0);
        const sid = it.slotId || (SLOT_PREFIX + it.idx);
        renderer.setDynamicTexturedQuad(
          sid,
          it.quad.positions,
          QUAD_UVS,
          6,
          it.slot.canvas,
          quadAlpha,
          "scene"
        );
      }
    }

    function setTimelineTransitionState(state) {
      const prevLight = transitionState && transitionState.lighting ? transitionState.lighting : null;
      transitionState = state || null;
      const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
      ensureDinoSlots(n);
      let anyDirty = false;
      const nextLight = getEffectiveStageLighting();
      const prevFocusKey = prevLight && Array.isArray(prevLight.focusSingers) ? prevLight.focusSingers.join(",") : "";
      const nextFocusKey = nextLight && Array.isArray(nextLight.focusSingers) ? nextLight.focusSingers.join(",") : "";
      const lightingChanged = Boolean(prevLight && prevLight.active) !== Boolean(nextLight && nextLight.active) ||
        (nextLight && prevLight && (
          prevLight.preset !== nextLight.preset ||
          (prevLight.focusMode || "choir") !== (nextLight.focusMode || "choir") ||
          prevFocusKey !== nextFocusKey ||
          Math.abs((prevLight.soloStrength || 0) - (nextLight.soloStrength || 0)) > 0.01 ||
          Math.abs((prevLight.fxHaloAlpha || 0) - (nextLight.fxHaloAlpha || 0)) > 0.01 ||
          Math.abs((prevLight.dramaticPulse || 0) - (nextLight.dramaticPulse || 0)) > 0.01 ||
          Math.abs((prevLight.ambientDim || 0) - (nextLight.ambientDim || 0)) > 0.004 ||
          Math.abs((prevLight.beamAlpha || 0) - (nextLight.beamAlpha || 0)) > 0.004 ||
          Math.abs((prevLight.poolAlpha || 0) - (nextLight.poolAlpha || 0)) > 0.004 ||
          Math.abs((prevLight.decorWashAlpha || 0) - (nextLight.decorWashAlpha || 0)) > 0.004 ||
          Math.abs((prevLight.prevDecorWashAlpha || 0) - (nextLight.prevDecorWashAlpha || 0)) > 0.004 ||
          Math.abs((prevLight.fxBoost || 1) - (nextLight.fxBoost || 1)) > 0.02 ||
          Math.abs((prevLight.idleSingerBrightness || 1) - (nextLight.idleSingerBrightness || 1)) > 0.01 ||
          Math.abs((prevLight.activeSingerBrightness || 1) - (nextLight.activeSingerBrightness || 1)) > 0.01 ||
          Math.abs((prevLight.carillonIdleBrightness || 1) - (nextLight.carillonIdleBrightness || 1)) > 0.01 ||
          prevLight.spotColor !== nextLight.spotColor ||
          prevLight.spotColorAlt !== nextLight.spotColorAlt ||
          prevLight.dimColor !== nextLight.dimColor ||
          prevLight.decorWashColor !== nextLight.decorWashColor ||
          prevLight.decorWashColorAlt !== nextLight.decorWashColorAlt ||
          (prevLight.decorWashPattern || "none") !== (nextLight.decorWashPattern || "none") ||
          (prevLight.prevDecorWashPattern || "none") !== (nextLight.prevDecorWashPattern || "none")
        ));
      if (lightingChanged) {
        anyDirty = true;
      }
      const hats = transitionState && transitionState.hats ? transitionState.hats : {};
      const swaps = transitionState && transitionState.swaps ? transitionState.swaps : {};
      const wave = transitionState && transitionState.wave && transitionState.wave.active ? transitionState.wave : null;
      const spin = transitionState && transitionState.spin && transitionState.spin.active ? transitionState.spin : null;
      const dance = transitionState && transitionState.dance && transitionState.dance.active ? transitionState.dance : null;
      const turn = transitionState && transitionState.turn && transitionState.turn.active ? transitionState.turn : null;
      const cleanup = transitionState && transitionState.cleanup && transitionState.cleanup.active ? transitionState.cleanup : null;
      const fakeout = transitionState && transitionState.fakeout && transitionState.fakeout.active ? transitionState.fakeout : null;
      const fakeoutCurve = fakeout ? computeFakeoutCurves(fakeout.progress) : null;
      const fakeoutMovers = new Set(
        fakeout && Array.isArray(fakeout.movers) && fakeout.movers.length
          ? fakeout.movers.map((v) => Math.round(Number(v)))
          : [1, 3, 5]
      );
      const cleanerBySeat = new Map();
      if (cleanup && Array.isArray(cleanup.cleaners)) {
        for (let k = 0; k < cleanup.cleaners.length; k++) {
          const item = cleanup.cleaners[k];
          if (item && Number.isFinite(Number(item.seat))) {
            cleanerBySeat.set(Math.round(Number(item.seat)), String(item.prop || "broom"));
          }
        }
      }
      const anchors = computeChairAnchors();

      for (let i = 0; i < dinoSlots.length; i++) {
        const slot = dinoSlots[i];
        const rawHat = hats[i];
        let nextHat = 0.0;
        let nextHatStyle = "santa";
        let nextExitStyle = null;
        let nextExitProg = 0.0;
        if (typeof rawHat === "number") {
          nextHat = clamp(rawHat || 0.0, 0.0, 1.0);
        } else if (rawHat && typeof rawHat === "object") {
          nextHat = clamp(Number(rawHat.progress) || 0.0, 0.0, 1.0);
          nextHatStyle = String(rawHat.style || "santa");
          nextExitStyle = rawHat.exitStyle ? String(rawHat.exitStyle) : null;
          nextExitProg = nextExitStyle ? clamp(Number(rawHat.exitProgress) || 0.0, 0.0, 1.0) : 0.0;
        }
        if (
          Math.abs((slot.anim.hatProgress || 0.0) - nextHat) > 1e-4 ||
          (slot.anim.hatStyle || "santa") !== nextHatStyle ||
          (slot.anim.exitingHatStyle || null) !== nextExitStyle ||
          Math.abs((slot.anim.exitingHatExit || 0.0) - nextExitProg) > 1e-4
        ) {
          slot.anim.hatProgress = nextHat;
          slot.anim.hatStyle = nextHatStyle;
          slot.anim.exitingHatStyle = nextExitStyle;
          slot.anim.exitingHatExit = nextExitProg;
          slot.anim.settledRest = false;
          slot.anim.forceNextDraw = true;
          anyDirty = true;
        }

        const sw = swaps[i];
        let nextSpecies = slot.baseSpecies;
        let nextProfileIdx = slot.idx;
        const nextAlpha = 1.0; // Zéro fondu transparent sur les transitions : sortie/entrée physique par les angles
        let nextWorldPos = null;
        let nextWaveOffset = null;
        let nextTilt = 0.0;
        let nextTurnYaw = 0.0;
        let nextTransMotion = 0.0;
        let nextCleanupProp = null;
        let nextCleanupPhase = 0.0;
        let nextCleanupStrength = 0.0;
        let nextCleanupSaber = 0.0;

        if (sw && sw.progress > 0.0) {
          const p = clamp(Number(sw.progress) || 0.0, 0.0, 1.0);
          const exitDir = Number(sw.exitDir !== undefined ? sw.exitDir : 1) >= 0 ? 1 : -1;
          const foundIdx = DINO_SPECIES.findIndex((s) => s.id === sw.newSpecies);
          const newSp = foundIdx >= 0 ? DINO_SPECIES[foundIdx] : DINO_SPECIES[7];
          const newProfIdx = foundIdx >= 0 ? foundIdx : 7;
          const anch = anchors[i] || { pos: [0, 0, -0.9], seatPos: [0, 0.22, -0.9] };
          const seatP = anch.seatPos || anch.pos || [0, 0.22, -0.9];
          const floorY = anch.pos ? (Number(anch.pos[1]) || 0.0) : 0.0;

          if (p < 0.5) {
            nextSpecies = slot.baseSpecies;
            nextProfileIdx = slot.idx;
            const u = smoothstep(0.0, 0.49, p);
            const cornerExit = getRoomCornerPos(exitDir, floorY, 0.06);
            const hopY = Math.abs(Math.sin(u * Math.PI * 4.0)) * 0.055 * (1.0 - u * 0.25);
            nextWorldPos = [
              lerp(seatP[0], cornerExit[0], u),
              lerp(seatP[1], cornerExit[1], u) + hopY,
              lerp(seatP[2], cornerExit[2], u)
            ];
            nextTilt = exitDir * 10.0 * Math.sin(u * Math.PI);
            nextTransMotion = Math.sin(u * Math.PI);
          } else if (p < 1.0) {
            nextSpecies = newSp;
            nextProfileIdx = newProfIdx;
            const v = smoothstep(0.50, 1.0, p);
            const cornerEnter = getRoomCornerPos(exitDir, floorY, 0.56);
            const flyArcY = Math.sin(v * Math.PI) * 0.10;
            nextWorldPos = [
              lerp(cornerEnter[0], seatP[0], v),
              lerp(cornerEnter[1], seatP[1], v) + flyArcY,
              lerp(cornerEnter[2], seatP[2], v)
            ];
            nextTilt = -exitDir * 14.0 * (1.0 - v);
            nextTransMotion = Math.sin(v * Math.PI);
          } else {
            nextSpecies = newSp;
            nextProfileIdx = newProfIdx;
            nextWorldPos = null;
          }
        }

        if (wave && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const u = clamp(Number(wave.progress) || 0.0, 0.0, 1.0);
          const env = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.84, 1.0, u));
          if (env > 1e-4) {
            const cycles = Math.max(0.5, Number(wave.cycles) || 2.0);
            const tiltAmp = clamp(Number(wave.tiltDeg !== undefined ? wave.tiltDeg : 15.0), 0.0, 30.0);
            const spread = clamp(Number(wave.spread !== undefined ? wave.spread : 0.28), 0.0, 1.0);
            const dir = Number(wave.direction !== undefined ? wave.direction : 1) >= 0 ? 1 : -1;
            const normI = dinoSlots.length > 1 ? i / (dinoSlots.length - 1) : 0.5;
            const ord = dir >= 0 ? normI : (1.0 - normI);
            const phase = u * Math.PI * 2.0 * cycles - ord * Math.PI * 2.0 * spread * cycles;
            // Base accrochée à la chaise : la vague pivote autour de l'assise
            nextTilt = Math.cos(phase) * tiltAmp * env;
            nextTransMotion = Math.max(nextTransMotion, env * 0.78);
          }
        }

        if (spin && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const u = clamp(Number(spin.progress) || 0.0, 0.0, 1.0);
          const env = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.84, 1.0, u));
          if (env > 1e-4) {
            const cycles = Math.max(0.5, Number(spin.cycles) || 2.0);
            const tiltAmp = clamp(Number(spin.tiltDeg !== undefined ? spin.tiltDeg : 16.0), 0.0, 30.0);
            const parity = (i % 2 === 0) ? 1.0 : -1.0;
            const ang = u * Math.PI * 2.0 * cycles + i * 0.52;
            // Base accrochée à la chaise : balancement croisé autour de l'assise
            nextTilt += Math.cos(ang) * parity * tiltAmp * env;
            nextTransMotion = Math.max(nextTransMotion, env * 0.84);
          }
        }

        if (dance && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const u = clamp(Number(dance.progress) || 0.0, 0.0, 1.0);
          const smoother01 = (x) => {
            const c = clamp(x, 0.0, 1.0);
            return c * c * c * (c * (c * 6.0 - 15.0) + 10.0);
          };
          const env = smoother01(u / 0.16) * (1.0 - smoother01((u - 0.84) / 0.16));
          if (env > 1e-4) {
            const style = String(dance.style || "waltz_sway");
            const cycles = Math.max(0.5, Number(dance.cycles) || 3.0);
            const amp = clamp(Number(dance.amplitude !== undefined ? dance.amplitude : 1.0), 0.1, 2.0);
            const tiltAmp = clamp(Number(dance.tiltDeg !== undefined ? dance.tiltDeg : 15.0), 0.0, 30.0);
            const dir = Number(dance.direction !== undefined ? dance.direction : 1) >= 0 ? 1 : -1;
            const normI = dinoSlots.length > 1 ? i / (dinoSlots.length - 1) : 0.5;
            const ord = dir >= 0 ? normI : (1.0 - normI);
            const parity = (i % 2 === 0) ? 1.0 : -1.0;

            let dTilt = 0.0;
            let mot = 0.78;

            // Toutes les danses gardent la base accrochée à la chaise (pivot autour du socle [bx, by, bz])
            if (style === "table_dance") {
              const phase = u * Math.PI * 2.0 * cycles;
              const sideLead = (normI - 0.5) * 2.0;
              dTilt = (Math.sin(phase) * 0.82 * parity + Math.sin(phase * 0.5) * 0.45 * sideLead * dir) * tiltAmp * amp * env;
              mot = 0.94;
            } else if (style === "festnoz_chain") {
              const phase = u * Math.PI * 2.0 * cycles - ord * Math.PI * 2.0 * 0.32 * cycles;
              dTilt = Math.sin(phase) * tiltAmp * amp * env;
              mot = 0.90;
            } else if (style === "canon_cascade") {
              const span = 0.65;
              const rawLocal = u * cycles * 1.4 - ord * span;
              const cycPhase = rawLocal - Math.floor(rawLocal);
              if (rawLocal >= 0.0 && cycPhase <= span) {
                const b = cycPhase / span;
                const bell = Math.sin(b * Math.PI);
                dTilt = Math.sin(b * Math.PI * 2.0) * tiltAmp * amp * env;
                mot = 0.92 * bell;
              } else {
                const idlePhase = u * Math.PI * 2.0 * cycles + i * 0.5;
                dTilt = Math.sin(idlePhase) * tiltAmp * 0.35 * amp * env;
                mot = 0.45;
              }
            } else if (style === "cathedral_rise") {
              const phase = u * Math.PI * 2.0 * cycles;
              const swingPhase = phase * 2.0 + (i === 5 ? 0.0 : parity * 0.45);
              dTilt = (Math.sin(phase) * 0.68 * (normI - 0.5) * 2.0 + Math.cos(swingPhase * 0.5) * 0.82 * parity) * tiltAmp * amp * env;
              mot = 0.92;
            } else if (style === "swing_steps") {
              const phase = u * Math.PI * 2.0 * cycles + i * 0.35;
              dTilt = Math.sin(phase) * tiltAmp * parity * amp * env;
              mot = 0.95;
              if (!cleanerBySeat.has(i)) {
                const anch = anchors[i] || { pos: [0, 0, -0.9], seatPos: [0, 0.22, -0.9] };
                const seatP = anch.seatPos || anch.pos || [0, 0.22, -0.9];
                const stepX = Math.sin(phase) * 0.095 * parity * amp * env;
                const hopY = Math.abs(Math.sin(phase * 2.0)) * 0.048 * amp * env;
                const stepZ = 0.11 * env + Math.cos(phase * 2.0) * 0.032 * env;
                nextWorldPos = [
                  seatP[0] + stepX,
                  seatP[1] + hopY,
                  seatP[2] + stepZ
                ];
                nextTurnYaw += Math.sin(phase) * 14.0 * env;
              }
            } else {
              // "waltz_sway" (valse gracieuse 3/4)
              const phase = u * Math.PI * 2.0 * cycles + (i === 5 ? 0.0 : parity * 0.28);
              dTilt = Math.cos(phase) * tiltAmp * parity * amp * env;
              mot = 0.82;
            }

            nextTilt += dTilt;
            nextTransMotion = Math.max(nextTransMotion, env * mot);
          }
        }

        if (turn && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const singersFilter = Array.isArray(turn.singers) && turn.singers.length > 0 ? turn.singers : null;
          const isIncluded = !singersFilter || singersFilter.includes(i);
          if (isIncluded) {
            const rawU = clamp(Number(turn.progress) || 0.0, 0.0, 1.0);
            const smoother01 = (x) => {
              const c = clamp(x, 0.0, 1.0);
              return c * c * c * (c * (c * 6.0 - 15.0) + 10.0);
            };
            const dir = Number(turn.direction !== undefined ? turn.direction : 1) >= 0 ? 1 : -1;
            const normI = dinoSlots.length > 1 ? i / (dinoSlots.length - 1) : 0.5;
            const ord = dir >= 0 ? normI : (1.0 - normI);
            const stagger = clamp(Number(turn.stagger !== undefined ? turn.stagger : 0.18), 0.0, 0.42);
            const localSpan = Math.max(0.28, 1.0 - stagger);
            const localU = clamp((rawU - ord * stagger) / localSpan, 0.0, 1.0);
            const ramp = 0.30;
            const env = smoother01(localU / ramp) * (1.0 - smoother01((localU - (1.0 - ramp)) / ramp));
            if (env > 1e-4) {
              const mode = String(turn.mode || "three_quarter_front");
              const frontDeg = clamp(Number(turn.angleDeg !== undefined ? turn.angleDeg : 36.0), 0.0, 82.0);
              const backDeg = clamp(Number(turn.backAngleDeg !== undefined ? turn.backAngleDeg : 146.0), 100.0, 168.0);
              const swayDeg = clamp(Number(turn.swayDeg !== undefined ? turn.swayDeg : 4.5), 0.0, 15.0);
              const parity = (i % 2 === 0) ? 1.0 : -1.0;
              const sideSign = i < 3 ? 1.0 : (i > 3 ? -1.0 : dir);
              let targetDeg = frontDeg * sideSign * dir;
              if (mode === "three_quarter_back") {
                targetDeg = backDeg * sideSign * dir;
              } else if (mode === "alternating_3q") {
                targetDeg = (i % 2 === 0 ? backDeg : frontDeg) * sideSign * dir;
              } else if (mode === "wave_3q") {
                targetDeg = (i % 3 === 1 ? backDeg : frontDeg) * parity * dir;
              }
              const breatheSway = Math.sin(localU * Math.PI * 2.0 + i * 0.7) * swayDeg * env;
              nextTurnYaw = targetDeg * env + breatheSway;
              nextTransMotion = Math.max(nextTransMotion, env * 0.45);
            }
          }
        }

        if (cleanup && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const dur = Math.max(0.5, Number(cleanup.duration) || 28.0);
          const age = Math.max(0.0, Number(cleanup.age) || 0.0);
          const fadeIn = Math.max(0.0, Number(cleanup.fadeIn !== undefined ? cleanup.fadeIn : 1.6));
          const fadeOut = Math.max(0.0, Number(cleanup.fadeOut !== undefined ? cleanup.fadeOut : 2.8));
          const inEnv = fadeIn > 0.01 ? smoothstep(0.0, fadeIn, age) : 1.0;
          const outEnv = fadeOut > 0.01 ? (1.0 - smoothstep(Math.max(0.0, dur - fadeOut), dur, age)) : 1.0;
          const cEnv = clamp(inEnv * outEnv, 0.0, 1.0);
          // Mode "balai Star Wars" dans les dernières secondes juste avant le retour aux chaises
          const saberEnd = Math.max(0.0, dur - fadeOut + 0.45);
          const saberStart = Math.max(0.0, dur - fadeOut - 6.8);
          const saberRaw = cleanup.finaleDance
            ? smoothstep(saberStart, saberStart + 0.85, age) * (1.0 - smoothstep(Math.max(saberStart + 1.0, saberEnd - 0.9), saberEnd, age))
            : 0.0;
          const saberEnv = clamp(saberRaw * cEnv, 0.0, 1.0);
          if (cEnv > 1e-4) {
            const lt = (Number(cleanup.localTime) || 0.0) * (Number(cleanup.speed) || 1.0);
            if (cleanerBySeat.has(i)) {
              const prop = cleanerBySeat.get(i);
              const anch = anchors[i] || { pos: [0, 0, -0.9], seatPos: [0, 0.22, -0.9] };
              const seatP = anch.seatPos || anch.pos || [0, 0.22, -0.9];
              const floorY = anch.pos ? (Number(anch.pos[1]) || 0.0) : 0.0;
              let tx = seatP[0];
              let ty = seatP[1];
              let tz = seatP[2];
              if (prop === "broom") {
                const baseTx = -0.34 + 0.36 * Math.sin(lt * 0.44);
                const baseTz = -0.02 + 0.26 * Math.cos(lt * 0.58);
                const baseTy = floorY + 0.03 + Math.abs(Math.sin(lt * 4.2)) * 0.032;
                // Fentes et sauts dynamiques Jedi au centre-devant pendant le moulinet Star Wars
                const jediTx = -0.06 + 0.26 * Math.sin(lt * 3.2);
                const jediTz = 0.08 + 0.14 * Math.cos(lt * 4.4);
                const jediTy = floorY + 0.04 + Math.pow(Math.abs(Math.sin(lt * 5.4)), 1.3) * 0.085;
                tx = lerp(baseTx, jediTx, saberEnv);
                tz = lerp(baseTz, jediTz, saberEnv);
                ty = lerp(baseTy, jediTy, saberEnv);
                nextCleanupSaber = saberEnv;
              } else if (prop === "duster") {
                tx = 0.06 + 0.42 * Math.sin(lt * 0.38 + 1.1);
                tz = -0.24 + 0.22 * Math.sin(lt * 0.68);
                ty = floorY + 0.04 + Math.abs(Math.sin(lt * 4.8 + 0.7)) * 0.038;
              } else {
                tx = 0.36 + 0.30 * Math.cos(lt * 0.46);
                tz = 0.04 + 0.24 * Math.sin(lt * 0.62);
                ty = floorY + 0.10 + Math.sin(lt * 2.6) * 0.055;
              }
              nextWorldPos = [
                lerp(seatP[0], tx, cEnv),
                lerp(seatP[1], ty, cEnv),
                lerp(seatP[2], tz, cEnv)
              ];
              nextTilt += (Math.sin(lt * 5.2 + i) * 11.0 + (prop === "broom" ? Math.sin(lt * 9.6) * 14.0 * saberEnv : 0.0)) * cEnv;
              nextTurnYaw += (Math.cos(lt * 0.44 + i) * 18.0 + (prop === "broom" ? Math.sin(lt * 4.8) * 28.0 * saberEnv : 0.0)) * cEnv;
              nextTransMotion = Math.max(nextTransMotion, cEnv * 0.92);
              nextCleanupProp = prop;
              nextCleanupPhase = lt;
              nextCleanupStrength = cEnv;
            } else if (cleanup.finaleDance) {
              nextTilt += Math.sin(lt * 3.8 + i) * 10.0 * cEnv;
              nextTransMotion = Math.max(nextTransMotion, cEnv * 0.62);
            }
          }
        }

        if (fakeoutCurve && fakeoutCurve.moveEnv > 1e-4 && fakeoutMovers.has(i) && (!sw || sw.progress <= 0.0 || sw.progress >= 1.0)) {
          const anch = anchors[i] || { pos: [0, 0, -0.9], seatPos: [0, 0.22, -0.9] };
          const seatP = anch.seatPos || anch.pos || [0, 0.22, -0.9];
          const floorY = anch.pos ? (Number(anch.pos[1]) || 0.0) : 0.0;
          const exitDir = Number(fakeout.exitDir !== undefined ? fakeout.exitDir : 1) >= 0 ? 1 : -1;
          const dirSeat = (i < 3 ? -1 : 1) * exitDir;
          const cornerExit = getRoomCornerPos(dirSeat, floorY, 0.04);
          const fEnv = fakeoutCurve.moveEnv;
          const travel = fEnv * 0.42;
          const hopY = Math.abs(Math.sin(fakeoutCurve.stepDist * Math.PI * 5.0 + i * 0.6)) * 0.032 * (1.0 - fakeoutCurve.pauseWobble * 0.8) * fEnv;
          nextWorldPos = [
            lerp(seatP[0], cornerExit[0], travel),
            lerp(seatP[1], cornerExit[1], travel) + hopY,
            lerp(seatP[2], cornerExit[2], travel)
          ];
          const walkSign = fakeoutCurve.u < 0.5 ? 1.0 : -0.85;
          nextTilt += dirSeat * 10.0 * fEnv * walkSign + fakeoutCurve.pauseWobble * dirSeat * 6.0;
          nextTurnYaw += dirSeat * 22.0 * fEnv + fakeoutCurve.pauseWobble * Math.sin(fakeoutCurve.u * Math.PI * 16.0) * 14.0;
          nextTransMotion = Math.max(nextTransMotion, fEnv * 0.85);
        }

        if (nextLight && nextLight.soloStrength > 0.005) {
          const fw = nextLight.singerFocusWeights ? nextLight.singerFocusWeights[i] : 1.0;
          if (fw > 0.5) {
            const pop = nextLight.soloStrength * (fw - 0.5) * 2.0;
            // Base accrochée à la chaise : le soliste s'anime sur son siège sans décoller
            nextTransMotion = Math.max(nextTransMotion, pop * 0.48);
          }
        }

        if (slot.species.id !== nextSpecies.id) {
          slot.species = nextSpecies;
          slot.anim.smoothPins = null;
          slot.anim.settledRest = false;
          slot.anim.forceNextDraw = true;
          anyDirty = true;
        }
        const prevW = slot.swapWorldPos;
        const posChanged = Boolean(prevW) !== Boolean(nextWorldPos) ||
          (prevW && nextWorldPos && (
            Math.abs(prevW[0] - nextWorldPos[0]) > 1e-4 ||
            Math.abs(prevW[1] - nextWorldPos[1]) > 1e-4 ||
            Math.abs(prevW[2] - nextWorldPos[2]) > 1e-4
          ));
        const prevWave = slot.waveOffset;
        const waveChanged = Boolean(prevWave) !== Boolean(nextWaveOffset) ||
          (prevWave && nextWaveOffset && (
            Math.abs(prevWave[0] - nextWaveOffset[0]) > 1e-4 ||
            Math.abs(prevWave[1] - nextWaveOffset[1]) > 1e-4 ||
            Math.abs(prevWave[2] - nextWaveOffset[2]) > 1e-4
          ));
        const nextBackView = Math.abs(nextTurnYaw) > 90.0;
        const cleanupChanged = (slot.anim.cleanupProp || null) !== nextCleanupProp ||
          Math.abs((slot.anim.cleanupStrength || 0.0) - nextCleanupStrength) > 1e-4 ||
          Math.abs((slot.anim.cleanupSaber || 0.0) - nextCleanupSaber) > 1e-4;
        const propPresenceChanged = Boolean(slot.anim.cleanupProp) !== Boolean(nextCleanupProp);
        const discreteFlip = propPresenceChanged || Boolean(slot.anim.backView) !== nextBackView;
        if (Math.abs(slot.swapAlpha - nextAlpha) > 1e-4 || posChanged || waveChanged ||
            cleanupChanged || nextCleanupStrength > 0.05 ||
            Math.abs((slot.swapTiltDeg || 0.0) - nextTilt) > 1e-3 ||
            Math.abs((slot.turnYawDeg || 0.0) - nextTurnYaw) > 1e-3 ||
            Boolean(slot.anim.backView) !== nextBackView ||
            Math.abs((slot.anim.transitionMotion || 0.0) - nextTransMotion) > 1e-4) {
          slot.anim.settledRest = false;
          if (discreteFlip) {
            slot.anim.forceNextDraw = true;
          }
          anyDirty = true;
        }
        slot.profileIdx = nextProfileIdx;
        slot.swapAlpha = nextAlpha;
        slot.swapWorldPos = nextWorldPos;
        slot.waveOffset = nextWaveOffset;
        slot.swapTiltDeg = nextTilt;
        slot.turnYawDeg = nextTurnYaw;
        slot.anim.backView = nextBackView;
        slot.anim.transitionMotion = nextTransMotion;
        slot.anim.cleanupProp = nextCleanupProp;
        slot.anim.cleanupPhase = nextCleanupPhase;
        slot.anim.cleanupStrength = nextCleanupStrength;
        slot.anim.cleanupSaber = nextCleanupSaber;
      }

      const cSwap = transitionState && transitionState.carillonSwap ? transitionState.carillonSwap : null;
      let nextCarSp = carillonPlayer.baseSpecies;
      let nextCarPos = null;
      let nextCarTilt = 0.0;
      let nextCarMotion = 0.0;
      let nextCarProg = 0.0;

      if (cSwap && cSwap.progress > 0.0) {
        nextCarProg = clamp(Number(cSwap.progress) || 0.0, 0.0, 1.0);
        const exitDir = Number(cSwap.exitDir !== undefined ? cSwap.exitDir : 1) >= 0 ? 1 : -1;
        const fromSp = findSpeciesById(cSwap.fromSpecies || params.carillonSpecies);
        const toSp = findSpeciesById(cSwap.toSpecies || params.carillonSpecies);
        const place = computeCarillonPlacement(anchors);
        const restPos = place.playerAnchor.seatPos;
        if (nextCarProg < 0.5) {
          nextCarSp = fromSp;
          const u = smoothstep(0.0, 0.49, nextCarProg);
          const cornerExit = getRoomCornerPos(exitDir, place.floorY, 0.04);
          const hopY = Math.abs(Math.sin(u * Math.PI * 4.0)) * 0.055 * (1.0 - u * 0.25);
          nextCarPos = [
            lerp(restPos[0], cornerExit[0], u),
            lerp(restPos[1], cornerExit[1], u) + hopY,
            lerp(restPos[2], cornerExit[2], u)
          ];
          nextCarTilt = exitDir * 11.0 * Math.sin(u * Math.PI);
          nextCarMotion = Math.sin(u * Math.PI);
        } else if (nextCarProg < 1.0) {
          nextCarSp = toSp;
          const v = smoothstep(0.50, 1.0, nextCarProg);
          const cornerEnter = getRoomCornerPos(exitDir, place.floorY, 0.04);
          const hopY = Math.abs(Math.sin(v * Math.PI * 4.0)) * 0.055 * (1.0 - v * 0.25);
          nextCarPos = [
            lerp(cornerEnter[0], restPos[0], v),
            lerp(cornerEnter[1], restPos[1], v) + hopY,
            lerp(cornerEnter[2], restPos[2], v)
          ];
          nextCarTilt = -exitDir * 11.0 * (1.0 - v);
          nextCarMotion = Math.sin(v * Math.PI);
        } else {
          nextCarSp = toSp;
          nextCarPos = null;
        }
      } else if (fakeoutCurve && fakeoutCurve.moveEnv > 1e-4 && fakeout.moveCarillon !== false) {
        const place = computeCarillonPlacement(anchors);
        const restPos = place.playerAnchor.seatPos;
        const exitDir = Number(fakeout.exitDir !== undefined ? fakeout.exitDir : 1) >= 0 ? 1 : -1;
        const cornerExit = getRoomCornerPos(exitDir, place.floorY, 0.04);
        const fEnv = fakeoutCurve.moveEnv;
        const travel = fEnv * 0.38;
        const hopY = Math.abs(Math.sin(fakeoutCurve.stepDist * Math.PI * 5.0)) * 0.034 * (1.0 - fakeoutCurve.pauseWobble * 0.8) * fEnv;
        nextCarPos = [
          lerp(restPos[0], cornerExit[0], travel),
          lerp(restPos[1], cornerExit[1], travel) + hopY,
          lerp(restPos[2], cornerExit[2], travel)
        ];
        const walkSign = fakeoutCurve.u < 0.5 ? 1.0 : -0.85;
        nextCarTilt = exitDir * 9.5 * fEnv * walkSign + fakeoutCurve.pauseWobble * exitDir * 5.0;
        nextCarMotion = Math.max(nextCarMotion, fEnv * 0.85);
      }

      if (carillonPlayer.species.id !== nextCarSp.id) {
        carillonPlayer.species = nextCarSp;
        carillonPlayer.anim.smoothPins = null;
        carillonPlayer.anim.settledRest = false;
        carillonPlayer.anim.forceNextDraw = true;
        anyDirty = true;
      }
      const prevCP = carillonPlayer.swapWorldPos;
      const carPosChanged = Boolean(prevCP) !== Boolean(nextCarPos) ||
        (prevCP && nextCarPos && (
          Math.abs(prevCP[0] - nextCarPos[0]) > 1e-4 ||
          Math.abs(prevCP[1] - nextCarPos[1]) > 1e-4 ||
          Math.abs(prevCP[2] - nextCarPos[2]) > 1e-4
        ));
      if (carPosChanged ||
          Math.abs((carillonPlayer.swapTiltDeg || 0.0) - nextCarTilt) > 1e-3 ||
          Math.abs((carillonPlayer.anim.transitionMotion || 0.0) - nextCarMotion) > 1e-4) {
        carillonPlayer.anim.settledRest = false;
        anyDirty = true;
      }
      carillonPlayer.swapAlpha = 1.0;
      carillonPlayer.swapProgress = nextCarProg;
      carillonPlayer.swapWorldPos = nextCarPos;
      carillonPlayer.swapTiltDeg = nextCarTilt;
      carillonPlayer.anim.transitionMotion = nextCarMotion;
      if (params.enabled && lightingChanged) {
        for (let i = 0; i < dinoSlots.length; i++) {
          const sl = dinoSlots[i];
          if (sl && sl.anim) {
            sl.anim.settledRest = false;
            if ((sl.anim.singEnv || 0.0) <= 0.004) {
              sl.anim.forceNextDraw = true;
            }
          }
        }
        carillonPlayer.anim.settledRest = false;
        if ((carillonPlayer.anim.singEnv || 0.0) <= 0.004) {
          carillonPlayer.anim.forceNextDraw = true;
        }
      }
    }

    function setTimelineCarillonState(state, playingFlag) {
      const wasCarPlaying = carillonTimelinePlaying;
      const playing = typeof playingFlag === "boolean"
        ? playingFlag
        : Boolean(state && state.active && state.playing !== false);
      carillonTimelinePlaying = playing;
      timelineCarillonVoice = playing && state && state.active ? Object.assign({}, state) : null;
      if (!playing) {
        localCarillonBurstTimer = 0.0;
        localCarillonBurstVoice = null;
        lastCarillonNoteKey = "";
        barGlows.fill(0.0);
        if (renderer) {
          if (typeof renderer.removeSlot === "function") renderer.removeSlot(CARILLON_FX_SLOT_ID);
          else if (typeof renderer.setDynamicMesh === "function") renderer.setDynamicMesh(CARILLON_FX_SLOT_ID, null, null, 0, "scene");
        }
        const a = carillonPlayer.anim;
        if (a) {
          a.singEnv = 0.0;
          a.prevActive = false;
          a.prevVoiceActive = false;
          a.prevNoteKey = "";
          a.prevRenderedNoteKey = "";
          a.onsetKick = 0.0;
          a.onsetVel = 0.0;
          a.squash = 0.0;
          a.squashVel = 0.0;
          a.mouthOpen = 0.0;
          a.mouthWidth = 0.45;
          a.antennaAngle = 0.0;
          a.antennaVel = 0.0;
          a.blinkVal = 0.0;
          a.headTilt = 0.0;
          a.headPitch = 0.0;
          a.smoothPitch = 0.5;
          a.smoothDyn = 0.0;
          a.smoothAccent = 0.0;
          a.smoothVibrato = 0.0;
          a.smoothInterval = 0.0;
          a.moodJoy = 0.0;
          a.moodLament = 0.0;
          a.moodWhisper = 0.0;
          a.moodHeroic = 0.0;
          a.artStaccato = 0.0;
          a.artLegato = 0.0;
          a.artMarcato = 0.0;
          a.artTremolo = 0.0;
          a.eyeHappy = 0.0;
          a.gestureEnergy = 0.0;
          a.motionPause = 0.0;
          a.transitionMotion = 0.0;
          a.carillonBarSmooth = 3.5;
          a.carillonStrikePulse = 0.0;
          a.carillonLastHand = 0;
          a.carillonChord = false;
          a.smoothPins = null;
          a.settledRest = false;
          a.forceNextDraw = true;
        }
        if (params.enabled && (wasCarPlaying || (a && !a.settledRest))) {
          lastStepDt = 0.016;
          updateQuads(true);
        }
      }
    }

    function cycleCarillonPlayer() {
      const curId = carillonPlayer.baseSpecies ? carillonPlayer.baseSpecies.id : String(params.carillonSpecies || CARILLON_ROSTER[0]);
      const idx = CARILLON_ROSTER.indexOf(curId);
      const nextId = CARILLON_ROSTER[(idx + 1) % CARILLON_ROSTER.length];
      setParam("carillonSpecies", nextId);
      const sp = findSpeciesById(nextId);
      localCarillonBurstTimer = 0.85;
      localCarillonBurstVoice = {
        active: true,
        isCarillon: true,
        intensity: 0.92,
        vowel: "E",
        mouthAmp: 0.30,
        animStyle: sp.defaultStyle,
        barIndex: (idx + 2) % 8,
        malletHand: (idx + 1) % 2,
        noteProgress: 0.15,
        noteKey: "cycle:" + nextId + ":" + Date.now()
      };
      const ae = getAudioEngine();
      if (ae && params.audioEnabled && typeof ae.playCarillonPreview === "function") {
        ae.playCarillonPreview({ gain: 0.24 * clamp(Number(params.carillonVolume ?? 0.85), 0.1, 1.5) });
      }
      if (params.enabled) updateQuads(true);
      return nextId;
    }

    function setTimelineVoiceStates(states, playingFlag) {
      const wasPlaying = timelinePlaying;
      if (typeof playingFlag === "boolean") {
        timelinePlaying = playingFlag;
      } else {
        timelinePlaying = Array.isArray(states) && states.some((s) => Boolean(s && s.active && s.playing !== false));
      }
      for (let i = 0; i < timelineVoices.length; i++) {
        timelineVoices[i] = timelinePlaying && Array.isArray(states) && states[i] ? Object.assign({}, states[i]) : null;
      }
      if (!timelinePlaying) {
        for (let i = 0; i < localBurstTimers.length; i++) {
          localBurstTimers[i] = 0.0;
          localBurstNotes[i] = null;
        }
        for (let i = 0; i < dinoSlots.length; i++) {
          const slot = dinoSlots[i];
          const a = slot && slot.anim;
          if (slot) slot.anim.transitionMotion = 0.0;
          if (a) {
            a.singEnv = 0.0;
            a.prevActive = false;
            a.prevVoiceActive = false;
            a.prevNoteKey = "";
            a.prevRenderedNoteKey = "";
            a.onsetKick = 0.0;
            a.onsetVel = 0.0;
            a.squash = 0.0;
            a.squashVel = 0.0;
            a.mouthOpen = 0.0;
            a.mouthWidth = 0.45;
            a.antennaAngle = 0.0;
            a.antennaVel = 0.0;
            a.blinkVal = 0.0;
            a.headTilt = 0.0;
            a.headPitch = 0.0;
            a.smoothPitch = 0.5;
            a.smoothDyn = 0.0;
            a.smoothAccent = 0.0;
            a.smoothVibrato = 0.0;
            a.smoothInterval = 0.0;
            a.moodJoy = 0.0;
            a.moodLament = 0.0;
            a.moodWhisper = 0.0;
            a.moodHeroic = 0.0;
            a.artStaccato = 0.0;
            a.artLegato = 0.0;
            a.artMarcato = 0.0;
            a.artTremolo = 0.0;
            a.eyeHappy = 0.0;
            a.gestureEnergy = 0.0;
            a.motionPause = 0.0;
            a.smoothPins = null;
            a.settledRest = false;
            a.forceNextDraw = true;
          }
        }
        if (params.enabled && wasPlaying) {
          lastStepDt = 0.016;
          updateQuads(true);
        }
      }
    }

    function flushTimeline() {
      if (params.enabled) {
        updateQuads(true);
      }
    }

    function triggerBurst() {
      const ae = getAudioEngine();
      const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
      const georgianChord = [43, 55, 62, 58, 67, 74, 50];
      const vowels = ["O", "E", "A", "U", "E", "I", "O"];
      if (ae && params.audioEnabled) {
        ae.unlock();
      }
      for (let i = 0; i < n; i++) {
        const slot = dinoSlots[i];
        const sp = (slot && slot.species) || DINO_SPECIES[i % DINO_SPECIES.length];
        localBurstTimers[i] = 0.85;
        localBurstNotes[i] = {
          dinoIdx: i,
          active: true,
          intensity: 0.95,
          vowel: vowels[i % vowels.length],
          animStyle: sp.defaultStyle,
          ornament: sp.isAlien ? "krimanchuli" : "bell",
          role: sp.role,
          pitchNorm: sp.isAlien ? 0.9 : 0.62
        };
        if (ae && params.audioEnabled && typeof ae.playNote === "function") {
          ae.playNote({
            midi: georgianChord[i % georgianChord.length],
            durSec: 0.85,
            vowel: vowels[i % vowels.length],
            role: sp.role,
            voiceIndex: i,
            ornament: sp.isAlien ? "krimanchuli" : "bell",
            pan: (i / Math.max(1, n - 1) - 0.5) * 1.56,
            gain: 0.18
          });
        }
      }
      if (params.enabled) updateQuads(true);
    }

    function pickInteractiveTarget(clientX, clientY, canvasEl, camArg) {
      if (!params.enabled || !canvasEl) return null;
      const activeCam = camArg || camera;
      if (!activeCam || typeof activeCam.getEffectivePose !== "function") return null;
      const rect = canvasEl.getBoundingClientRect ? canvasEl.getBoundingClientRect() : { left: 0, top: 0, width: 800, height: 600 };
      if (!rect.width || !rect.height) return null;

      const ndcX = ((clientX - rect.left) / rect.width) * 2.0 - 1.0;
      const ndcY = 1.0 - ((clientY - rect.top) / rect.height) * 2.0;
      const pose = activeCam.getEffectivePose();
      const orig = pose.position;
      const fwd = vNorm(pose.direction);
      const rightCam = vNorm(vCross(fwd, pose.up || [0, 1, 0]));
      const upCam = vNorm(vCross(rightCam, fwd));
      const fovRad = ((Number(activeCam.fov) || 75) * Math.PI) / 180.0;
      const tanHalf = Math.tan(fovRad * 0.5);
      const aspect = activeCam.aspect || (rect.width / rect.height);
      const rayDir = vNorm([
        fwd[0] + rightCam[0] * ndcX * tanHalf * aspect + upCam[0] * ndcY * tanHalf,
        fwd[1] + rightCam[1] * ndcX * tanHalf * aspect + upCam[1] * ndcY * tanHalf,
        fwd[2] + rightCam[2] * ndcX * tanHalf * aspect + upCam[2] * ndcY * tanHalf
      ]);

      const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
      let bestHit = null;
      let bestDist = Infinity;

      for (let i = 0; i < Math.min(n, dinoSlots.length); i++) {
        const s = dinoSlots[i];
        if (!s || !s.normal || !s.center) continue;
        const denom = s.normal[0] * rayDir[0] + s.normal[1] * rayDir[1] + s.normal[2] * rayDir[2];
        if (Math.abs(denom) < 1e-5) continue;
        const diff = [s.center[0] - orig[0], s.center[1] - orig[1], s.center[2] - orig[2]];
        const tHit = (diff[0] * s.normal[0] + diff[1] * s.normal[1] + diff[2] * s.normal[2]) / denom;
        if (tHit <= 0.05 || tHit >= bestDist) continue;
        const hitPt = [orig[0] + rayDir[0] * tHit, orig[1] + rayDir[1] * tHit, orig[2] + rayDir[2] * tHit];
        const rel = [hitPt[0] - s.center[0], hitPt[1] - s.center[1], hitPt[2] - s.center[2]];
        const lx = rel[0] * s.right[0] + rel[1] * s.right[1] + rel[2] * s.right[2];
        const ly = rel[0] * s.up[0] + rel[1] * s.up[1] + rel[2] * s.up[2];
        if (Math.abs(lx) <= s.halfW && Math.abs(ly) <= s.halfH) {
          bestDist = tHit;
          const sp = s.species || DINO_SPECIES[i % DINO_SPECIES.length];
          bestHit = {
            kind: "singer",
            idx: i,
            label: sp && sp.name ? sp.name : ("Chanteur " + (i + 1)),
            center: s.center.slice(),
            lx,
            ly,
            dist: tHit
          };
        }
      }

      if (params.carillonEnabled && carillonPlayer && carillonPlayer.normal && carillonPlayer.center) {
        const denom = carillonPlayer.normal[0] * rayDir[0] + carillonPlayer.normal[1] * rayDir[1] + carillonPlayer.normal[2] * rayDir[2];
        if (Math.abs(denom) >= 1e-5) {
          const diff = [carillonPlayer.center[0] - orig[0], carillonPlayer.center[1] - orig[1], carillonPlayer.center[2] - orig[2]];
          const tHit = (diff[0] * carillonPlayer.normal[0] + diff[1] * carillonPlayer.normal[1] + diff[2] * carillonPlayer.normal[2]) / denom;
          if (tHit > 0.05 && tHit < bestDist) {
            const hitPt = [orig[0] + rayDir[0] * tHit, orig[1] + rayDir[1] * tHit, orig[2] + rayDir[2] * tHit];
            const rel = [hitPt[0] - carillonPlayer.center[0], hitPt[1] - carillonPlayer.center[1], hitPt[2] - carillonPlayer.center[2]];
            const lx = rel[0] * carillonPlayer.right[0] + rel[1] * carillonPlayer.right[1] + rel[2] * carillonPlayer.right[2];
            const ly = rel[0] * carillonPlayer.up[0] + rel[1] * carillonPlayer.up[1] + rel[2] * carillonPlayer.up[2];
            if (Math.abs(lx) <= carillonPlayer.halfW * 1.15 && Math.abs(ly) <= carillonPlayer.halfH * 1.15) {
              bestDist = tHit;
              bestHit = {
                kind: "carillon",
                idx: 8,
                label: "Carillon",
                center: carillonPlayer.center.slice(),
                lx,
                ly,
                dist: tHit
              };
            }
          }
        }
      }

      if (params.teaTableEnabled !== false && teaGeomCache && Array.isArray(teaGeomCache.center)) {
        const tc = teaGeomCache.center;
        const radius = 0.22 * clamp(Number(params.teaTableScale) || 1.0, 0.4, 2.2);
        const ocx = orig[0] - tc[0];
        const ocy = orig[1] - tc[1];
        const ocz = orig[2] - tc[2];
        const b = ocx * rayDir[0] + ocy * rayDir[1] + ocz * rayDir[2];
        const c = ocx * ocx + ocy * ocy + ocz * ocz - radius * radius;
        const disc = b * b - c;
        if (disc >= 0.0) {
          const tSphere = -b - Math.sqrt(disc);
          const tHit = tSphere > 0.05 ? tSphere : (-b + Math.sqrt(disc));
          if (tHit > 0.05 && tHit < bestDist) {
            bestDist = tHit;
            bestHit = {
              kind: "teaTable",
              idx: -1,
              label: "Table à thé",
              center: tc.slice(),
              lx: 0.0,
              ly: 0.0,
              dist: tHit
            };
          }
        }
      }

      return bestHit;
    }

    function getDefaultOrbitPivot() {
      if (params.teaTableEnabled !== false && teaGeomCache && Array.isArray(teaGeomCache.center)) {
        const c = teaGeomCache.center;
        return [c[0], Math.max(0.32, c[1] + 0.16), c[2]];
      }
      return [0.0, 0.42, -0.44];
    }

    function getAltWalkTarget(clientX, clientY, canvasEl, camArg) {
      const hit = pickInteractiveTarget(clientX, clientY, canvasEl, camArg);
      if (!hit || !Array.isArray(hit.center)) return null;
      const mCfg = config.mesh3d || {};
      const choirCenterX = Number(mCfg.posX) || 0.0;
      const choirCenterZ = 0.04;
      if (hit.kind === "singer") {
        let inX = choirCenterX - hit.center[0];
        let inZ = choirCenterZ - hit.center[2];
        const len = Math.hypot(inX, inZ);
        if (len > 1e-4) {
          inX /= len;
          inZ /= len;
        } else {
          inX = 0.0;
          inZ = 1.0;
        }
        return {
          kind: "singer",
          idx: hit.idx,
          label: hit.label,
          pivot: hit.center.slice(),
          standPos: [
            hit.center[0] + inX * 0.52,
            clamp(hit.center[1] + 0.06, 0.34, 0.84),
            hit.center[2] + inZ * 0.52
          ],
          lookAt: hit.center.slice()
        };
      }
      if (hit.kind === "carillon") {
        let inX = choirCenterX - hit.center[0];
        let inZ = choirCenterZ - hit.center[2];
        const len = Math.hypot(inX, inZ);
        if (len > 1e-4) {
          inX /= len;
          inZ /= len;
        } else {
          inX = 0.0;
          inZ = 1.0;
        }
        return {
          kind: "carillon",
          idx: 8,
          label: hit.label,
          pivot: hit.center.slice(),
          standPos: [
            hit.center[0] + inX * 0.54,
            clamp(hit.center[1] + 0.08, 0.36, 0.78),
            hit.center[2] + inZ * 0.54
          ],
          lookAt: hit.center.slice()
        };
      }
      if (hit.kind === "teaTable") {
        return {
          kind: "teaTable",
          idx: -1,
          label: hit.label,
          pivot: hit.center.slice(),
          standPos: [
            hit.center[0],
            clamp(hit.center[1] + 0.32, 0.40, 0.72),
            hit.center[2] + 0.54
          ],
          lookAt: hit.center.slice()
        };
      }
      return null;
    }

    function onPointerDown(clientX, clientY, canvasEl, camArg) {
      const hit = pickInteractiveTarget(clientX, clientY, canvasEl, camArg);
      if (!hit) return false;

      if (hit.kind === "carillon") {
        const barIdx = clamp(Math.round(((hit.lx / Math.max(0.05, carillonPlayer.halfW)) * 0.5 + 0.5) * 7.0), 0, 7);
        localCarillonBurstTimer = 0.85;
        localCarillonBurstVoice = {
          active: true,
          isCarillon: true,
          intensity: 0.96,
          vowel: "E",
          mouthAmp: 0.32,
          animStyle: carillonPlayer.species.defaultStyle,
          barIndex: barIdx,
          malletHand: barIdx % 2,
          noteProgress: 0.12,
          noteKey: "click_car:" + barIdx + ":" + Date.now()
        };
        const ae = getAudioEngine();
        if (ae && params.audioEnabled && typeof ae.playCarillonPreview === "function") {
          ae.playCarillonPreview({ gain: 0.24 * clamp(Number(params.carillonVolume ?? 0.85), 0.1, 1.5) });
        }
        updateQuads(true);
        return true;
      }

      if (hit.kind === "singer") {
        const bestIdx = hit.idx;
        const slot = dinoSlots[bestIdx];
        const sp = (slot && slot.species) || DINO_SPECIES[bestIdx % DINO_SPECIES.length];
        localBurstTimers[bestIdx] = 0.82;
        localBurstNotes[bestIdx] = {
          dinoIdx: bestIdx,
          active: true,
          intensity: 0.98,
          vowel: ["O", "E", "A", "U", "E", "I", "O"][bestIdx % 7],
          animStyle: sp.defaultStyle,
          ornament: sp.isAlien ? "krimanchuli" : "bell",
          role: sp.role,
          pitchNorm: sp.isAlien ? 0.9 : 0.65
        };
        const ae = getAudioEngine();
        if (ae && params.audioEnabled && typeof ae.playPreviewNote === "function") {
          ae.playPreviewNote(bestIdx);
        }
        updateQuads(true);
        return true;
      }
      return false;
    }

    function setParam(key, val) {
      if (!(key in params)) return;
      params[key] = val;
      if (!config.dinoChoir || typeof config.dinoChoir !== "object") config.dinoChoir = {};
      config.dinoChoir[key] = val;
      if (key === "enabled" || key === "audioEnabled" || key === "volume" || key === "reverbMix" || key === "georgianIntonation") {
        syncAudioSettings();
        if (key === "enabled" && !val) {
          const ae = getAudioEngine();
          if (ae && typeof ae.stopAll === "function") ae.stopAll();
          clearAllSlots();
        }
      }
      if (key === "carillonSpecies") {
        carillonPlayer.baseSpecies = findSpeciesById(val);
        carillonPlayer.species = carillonPlayer.baseSpecies;
        carillonPlayer.anim.smoothPins = null;
        carillonPlayer.anim.settledRest = false;
      }
      if (key === "shadowEnabled" || key === "shadowOpacity") {
        for (let i = 0; i < dinoSlots.length; i++) {
          if (dinoSlots[i] && dinoSlots[i].anim) dinoSlots[i].anim.settledRest = false;
        }
        carillonPlayer.anim.settledRest = false;
      }
      if (key === "enabled" && !val && camSwayActive) {
        camSwayActive = false;
        camSwayCur.fill(0.0);
        if (camera && typeof camera.resetSway === "function") camera.resetSway();
      }
      if (params.enabled) {
        updateQuads(true);
      }
    }

    function setParams(next) {
      if (!next || typeof next !== "object") return;
      Object.keys(next).forEach((k) => {
        if (k in params && next[k] !== undefined) params[k] = next[k];
      });
      if ("carillonSpecies" in next) {
        carillonPlayer.baseSpecies = findSpeciesById(params.carillonSpecies);
        carillonPlayer.species = carillonPlayer.baseSpecies;
        carillonPlayer.anim.smoothPins = null;
        carillonPlayer.anim.settledRest = false;
      }
      if ("shadowEnabled" in next || "shadowOpacity" in next) {
        for (let i = 0; i < dinoSlots.length; i++) {
          if (dinoSlots[i] && dinoSlots[i].anim) dinoSlots[i].anim.settledRest = false;
        }
        carillonPlayer.anim.settledRest = false;
      }
      if (!config.dinoChoir || typeof config.dinoChoir !== "object") config.dinoChoir = {};
      Object.assign(config.dinoChoir, params);
      syncAudioSettings();
      if (!params.enabled) clearAllSlots();
      else updateQuads(true);
    }

    function updateCameraSway(dt) {
      if (!camera) return;
      const swayAmt = clamp(Number(params.cameraSway !== undefined ? params.cameraSway : 0.42), 0.0, 2.0);
      const isTop = typeof camera.isTopView === "function" ? camera.isTopView() : (camera.viewMode === "top");
      if (!params.enabled || isTop || swayAmt <= 0.001) {
        if (camSwayActive) {
          camSwayActive = false;
          camSwayCur.fill(0.0);
          if (typeof camera.resetSway === "function") camera.resetSway();
        }
        return;
      }

      let activeCount = 0;
      let energySum = 0.0;
      let bassEnergy = 0.0;
      let accentMax = 0.0;
      let swingMax = 0.0;
      let sideSum = 0.0;
      let beatFreqHz = 1.05;

      const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
      if (timelinePlaying) {
        for (let i = 0; i < n; i++) {
          const v = timelineVoices[i];
          if (!v || !v.active) continue;
          activeCount++;
          const e = clamp(Number(v.intensity) || Number(v.dynLevel) || 0.5, 0.0, 1.35);
          energySum += e;
          if (v.role === "bani") {
            bassEnergy = Math.max(bassEnergy, e);
          }
          if (Number(v.accentAmt) > accentMax) accentMax = Number(v.accentAmt);
          if (Number(v.swing) > swingMax) swingMax = Number(v.swing);
          const normSide = n > 1 ? ((i / (n - 1)) * 2.0 - 1.0) : 0.0;
          sideSum += normSide * e;
          if (v.noteDurSec > 0.08 && v.noteDurSec < 4.0) {
            beatFreqHz = clamp(0.36 / Math.max(0.34, Math.min(1.4, v.noteDurSec)), 0.36, 0.95);
          }
        }
      }

      const dance = transitionState && transitionState.dance && transitionState.dance.active ? transitionState.dance : null;
      let danceBoost = 0.0;
      if (dance) {
        const u = clamp(Number(dance.progress) || 0.0, 0.0, 1.0);
        danceBoost = Math.sin(u * Math.PI) * clamp(Number(dance.energy !== undefined ? dance.energy : 1.0), 0.2, 1.6);
      }

      const activeEnergy = activeCount > 0 ? clamp(energySum / 3.4, 0.0, 1.25) : 0.0;
      const sideBias = energySum > 0.05 ? clamp(sideSum / energySum, -1.0, 1.0) : 0.0;
      const musicalDrive = clamp(activeEnergy + danceBoost * 0.45, 0.0, 1.45);

      let tx = 0.0;
      let ty = 0.0;
      let tz = 0.0;
      let tYaw = 0.0;
      let tPitch = 0.0;
      let tRoll = 0.0;

      if (musicalDrive > 0.02) {
        const pace = beatFreqHz * (0.72 + swingMax * 0.20 + danceBoost * 0.12);
        camSwayPhase += dt * Math.PI * pace;
        const groove = 0.85 + swingMax * 0.40 + danceBoost * 0.26;
        const swingWave = Math.sin(camSwayPhase) + swingMax * 0.24 * Math.sin(camSwayPhase * 2.0 - 0.55);
        const bassPulse = bassEnergy * (0.5 + 0.5 * Math.sin(camSwayPhase * 2.0)) + accentMax * 0.18;

        tx = (swingWave * 0.028 * groove + sideBias * 0.012 * activeEnergy) * musicalDrive * swayAmt;
        ty = (Math.sin(camSwayPhase * 2.0) * 0.0085 * groove + bassPulse * 0.0075) * musicalDrive * swayAmt;
        tz = (Math.cos(camSwayPhase * 0.5) * 0.012 + bassPulse * 0.0065) * musicalDrive * swayAmt;
        tRoll = (swingWave * (0.72 + swingMax * 0.62 + danceBoost * 0.40)) * musicalDrive * swayAmt;
        tYaw = (Math.sin(camSwayPhase * 0.5 + 0.35) * (0.88 + swingMax * 0.42) + sideBias * 0.75 * activeEnergy) * musicalDrive * swayAmt;
        tPitch = (Math.sin(camSwayPhase * 2.0 - 0.35) * (0.38 + swingMax * 0.30) + bassPulse * 0.26) * musicalDrive * swayAmt;
      }

      const alpha = clamp(dt * 2.6, 0.0, 1.0);
      camSwayCur[0] = lerp(camSwayCur[0], clamp(tx, -0.07, 0.07), alpha);
      camSwayCur[1] = lerp(camSwayCur[1], clamp(ty, -0.038, 0.038), alpha);
      camSwayCur[2] = lerp(camSwayCur[2], clamp(tz, -0.045, 0.045), alpha);
      camSwayCur[3] = lerp(camSwayCur[3], clamp(tYaw, -2.6, 2.6), alpha);
      camSwayCur[4] = lerp(camSwayCur[4], clamp(tPitch, -1.8, 1.8), alpha);
      camSwayCur[5] = lerp(camSwayCur[5], clamp(tRoll, -2.2, 2.2), alpha);

      if (Array.isArray(camera.swayPos)) {
        camera.swayPos[0] = camSwayCur[0];
        camera.swayPos[1] = camSwayCur[1];
        camera.swayPos[2] = camSwayCur[2];
      }
      camera.swayYawDeg = camSwayCur[3];
      camera.swayPitchDeg = camSwayCur[4];
      camera.swayRollDeg = camSwayCur[5];
      camSwayActive = true;
    }

    function step(dt) {
      if (!params.enabled) {
        if (camSwayActive) {
          camSwayActive = false;
          camSwayCur.fill(0.0);
          if (camera && typeof camera.resetSway === "function") camera.resetSway();
        }
        return;
      }
      const safeDt = clamp(Number(dt) || 0.016, 0.0, 0.1);
      lastStepDt = safeDt;
      drawAccum += safeDt;
      dynMeshAccum += safeDt;
      spatialAccum += safeDt;

      for (let i = 0; i < localBurstTimers.length; i++) {
        if (localBurstTimers[i] > 0.0) {
          localBurstTimers[i] = Math.max(0.0, localBurstTimers[i] - safeDt);
        }
      }
      if (localCarillonBurstTimer > 0.0) {
        localCarillonBurstTimer = Math.max(0.0, localCarillonBurstTimer - safeDt);
        if (localCarillonBurstTimer <= 0.0) localCarillonBurstVoice = null;
      }
      if (params.carillonEnabled) {
        carillonFxClock += safeDt;
      }

      if (transitionState && ((transitionState.snow && transitionState.snow.active && transitionState.snow.localTime === undefined) || (transitionState.spindle && transitionState.spindle.active && transitionState.spindle.localTime === undefined))) {
        snowLocalTime += safeDt;
      }
      if (transitionState && transitionState.fx && transitionState.fx.active && transitionState.fx.localTime === undefined) {
        fxLocalTime += safeDt;
      }
      if (params.teaTableEnabled !== false && params.teaSteamEnabled !== false) {
        teaSteamClock += safeDt;
      }
      if (getEffectiveStageLighting()) {
        stageLightClock += safeDt;
      }

      // En mode User, le montage attend toujours le 1er clic utilisateur sur #h2-user-start-overlay
      // afin de déverrouiller WebAudio, même si autoPlayScoreInUserMode est resté à true dans une config.
      if (userMode && params.autoPlayScoreInUserMode && !userAutoStarted) {
        userAutoStarted = true;
      }

      updateQuads(false);
      updateCameraSway(safeDt);

      const ae = getAudioEngine();
      if (ae && params.audioEnabled && typeof ae.updateSpatialMix === "function" && (!isLowPower || spatialAccum >= 0.1)) {
        spatialAccum = 0.0;
        const pose = getCameraPose();
        const n = clamp(Math.round(Number(params.count) || 7), 1, 12);
        const voicePositions = [];
        for (let i = 0; i < Math.min(n, dinoSlots.length); i++) {
          const sl = dinoSlots[i];
          voicePositions.push(sl && Array.isArray(sl.center) ? sl.center : null);
        }
        const carPos = (params.carillonEnabled && carillonPlayer && Array.isArray(carillonPlayer.center))
          ? carillonPlayer.center
          : null;
        ae.updateSpatialMix(pose, voicePositions, carPos);
      }
    }

    function getDebugState() {
      const pe = getPuppetEngine();
      const snowCfg = transitionState && transitionState.snow ? transitionState.snow : null;
      const spindleCfg = transitionState && transitionState.spindle ? transitionState.spindle : null;
      const fxCfg = transitionState && transitionState.fx ? transitionState.fx : null;
      const danceCfg = transitionState && transitionState.dance ? transitionState.dance : null;
      const turnCfg = transitionState && transitionState.turn ? transitionState.turn : null;
      const fakeoutCfg = transitionState && transitionState.fakeout ? transitionState.fakeout : null;
      const lightCfg = getEffectiveStageLighting();
      return {
        enabled: Boolean(params.enabled),
        lowPower: isLowPower,
        canvasSize: [dinoCanvasW, dinoCanvasH],
        count: clamp(Math.round(Number(params.count) || 7), 1, 12),
        puppetActive: Boolean(pe && params.puppetWarp !== false && (!isLowPower || params.showPuppetMesh)),
        lighting: lightCfg ? {
          active: true,
          preset: lightCfg.preset,
          focusMode: lightCfg.focusMode,
          focusSingers: lightCfg.focusSingers ? lightCfg.focusSingers.slice() : null,
          soloStrength: lightCfg.soloStrength,
          fxHaloAlpha: lightCfg.fxHaloAlpha,
          dramaticPulse: lightCfg.dramaticPulse,
          ambientDim: lightCfg.ambientDim,
          dimColor: lightCfg.dimColor,
          spotColor: lightCfg.spotColor,
          spotColorAlt: lightCfg.spotColorAlt,
          idleSingerBrightness: lightCfg.idleSingerBrightness,
          activeSingerBrightness: lightCfg.activeSingerBrightness,
          carillonIdleBrightness: lightCfg.carillonIdleBrightness,
          beamAlpha: lightCfg.beamAlpha,
          poolAlpha: lightCfg.poolAlpha,
          decorWashAlpha: lightCfg.decorWashAlpha,
          decorWashPattern: lightCfg.decorWashPattern,
          fxBoost: lightCfg.fxBoost
        } : {
          active: false,
          preset: "daylight",
          focusMode: "choir",
          focusSingers: null,
          soloStrength: 0.0,
          fxHaloAlpha: 0.0,
          dramaticPulse: 0.0,
          ambientDim: 0.0,
          dimColor: "#0a0814",
          spotColor: "#fde047",
          spotColorAlt: "#ffffff",
          idleSingerBrightness: 1.0,
          activeSingerBrightness: 1.0,
          carillonIdleBrightness: 1.0,
          beamAlpha: 0.0,
          poolAlpha: 0.0,
          decorWashAlpha: 0.0,
          decorWashPattern: "none",
          fxBoost: 1.0
        },
        teaTable: {
          enabled: params.teaTableEnabled !== false,
          center: teaGeomCache ? teaGeomCache.center.slice() : null,
          dancing: Boolean(teaDancingNow),
          danceOffset: teaDanceOffset.slice(),
          vertexCount: teaGeomCache && params.teaTableEnabled !== false ? teaGeomCache.vertexCount : 0,
          steamSources: teaGeomCache && params.teaTableEnabled !== false ? teaGeomCache.steamSources.length : 0
        },
        carillon: {
          enabled: Boolean(params.carillonEnabled),
          species: carillonPlayer.species ? carillonPlayer.species.id : "velociraptor",
          baseSpecies: carillonPlayer.baseSpecies ? carillonPlayer.baseSpecies.id : "velociraptor",
          swapProgress: carillonPlayer.swapProgress || 0.0,
          swapAlpha: carillonPlayer.swapAlpha !== undefined ? carillonPlayer.swapAlpha : 1.0,
          standVertexCount: carillonGeomCache && params.carillonEnabled ? carillonGeomCache.vertexCount : 0,
          barCount: carillonGeomCache && params.carillonEnabled ? carillonGeomCache.barCenters.length : 0,
          center: carillonPlayer.center ? carillonPlayer.center.slice() : null,
          active: Boolean(((carillonTimelinePlaying || timelinePlaying) && timelineCarillonVoice && timelineCarillonVoice.active) || localCarillonBurstTimer > 0.0),
          barIndex: timelineCarillonVoice && timelineCarillonVoice.active ? (timelineCarillonVoice.barIndex || 0) : 0,
          malletHand: timelineCarillonVoice && timelineCarillonVoice.active ? (timelineCarillonVoice.malletHand || 0) : 0,
          anim: carillonPlayer.anim ? {
            singEnv: carillonPlayer.anim.singEnv,
            singClock: carillonPlayer.anim.singClock,
            onsetKick: carillonPlayer.anim.onsetKick,
            carillonBarSmooth: carillonPlayer.anim.carillonBarSmooth,
            carillonStrikePulse: carillonPlayer.anim.carillonStrikePulse,
            carillonLastHand: carillonPlayer.anim.carillonLastHand,
            carillonChord: Boolean(carillonPlayer.anim.carillonChord),
            settledRest: Boolean(carillonPlayer.anim.settledRest)
          } : null
        },
        snow: snowCfg ? {
          active: Boolean(snowCfg.active),
          variant: String(snowCfg.variant || "snow"),
          intensity: Number(snowCfg.intensity) || 0.0,
          flakeCount: clamp(Math.round(Number(snowCfg.flakeCount) || 220), 12, SNOW_FLAKE_COUNT)
        } : { active: false, variant: "snow", intensity: 0.0, flakeCount: 0 },
        spindle: {
          active: Boolean(spindleCfg && spindleCfg.active),
          intensity: Number(spindleCfg && spindleCfg.intensity) || 0.0
        },
        fx: fxCfg && fxCfg.active ? {
          active: true,
          variant: String(fxCfg.variant || "embers"),
          intensity: Number(fxCfg.intensity) || 0.0,
          count: clamp(Math.round(Number(fxCfg.count) || 150), 12, FX_MAX_COUNT),
          groundHug: clamp(Number(fxCfg.groundHug) || 0.0, 0.0, 1.0)
        } : { active: false, variant: "embers", intensity: 0.0, count: 0, groundHug: 0.0 },
        dance: danceCfg && danceCfg.active ? {
          active: true,
          style: String(danceCfg.style || "waltz_sway"),
          progress: Number(danceCfg.progress) || 0.0
        } : { active: false, style: "waltz_sway", progress: 0.0 },
        turn: turnCfg && turnCfg.active ? {
          active: true,
          mode: String(turnCfg.mode || "three_quarter_front"),
          progress: Number(turnCfg.progress) || 0.0
        } : { active: false, mode: "three_quarter_front", progress: 0.0 },
        fakeout: fakeoutCfg && fakeoutCfg.active ? {
          active: true,
          progress: Number(fakeoutCfg.progress) || 0.0
        } : { active: false, progress: 0.0 },
        slots: dinoSlots.map((s) => {
          const rigKey = s.species.id + "_" + s.species.facing + (isLowPower ? "_lp" : "");
          const rig = speciesPuppetRigCache.get(rigKey);
          return {
            idx: s.idx,
            species: s.species.id,
            baseSpecies: s.baseSpecies ? s.baseSpecies.id : s.species.id,
            swapAlpha: s.swapAlpha !== undefined ? s.swapAlpha : 1.0,
            turnYawDeg: s.turnYawDeg || 0.0,
            backView: Boolean(s.anim && s.anim.backView),
            hatProgress: s.anim ? (s.anim.hatProgress || 0.0) : 0.0,
            hatStyle: s.anim ? (s.anim.hatStyle || "santa") : "santa",
            exitingHatExit: s.anim ? (s.anim.exitingHatExit || 0.0) : 0.0,
            center: s.center ? s.center.slice() : null,
            basePos: s.basePos ? s.basePos.slice() : null,
            normal: s.normal ? s.normal.slice() : null,
            corners: s.corners ? s.corners.map((c) => c.slice()) : null,
            scaleMult: s.scaleMult !== undefined ? s.scaleMult : 1.0,
            halfW: s.halfW,
            halfH: s.halfH,
            seatOffset: s.seatOffset ? s.seatOffset.slice() : null,
            meshTriangles: rig && rig.mesh ? rig.mesh.triangles.length : 0,
            anim: s.anim ? {
              singEnv: s.anim.singEnv,
              singClock: s.anim.singClock,
              mouthOpen: s.anim.mouthOpen,
              mouthWidth: s.anim.mouthWidth,
              onsetKick: s.anim.onsetKick,
              antennaAngle: s.anim.antennaAngle,
              eyeHappy: s.anim.eyeHappy,
              smoothDyn: s.anim.smoothDyn,
              gestureEnergy: s.anim.gestureEnergy || 0.0,
              motionPause: s.anim.motionPause || 0.0,
              moodJoy: s.anim.moodJoy,
              moodLament: s.anim.moodLament,
              moodWhisper: s.anim.moodWhisper,
              moodHeroic: s.anim.moodHeroic,
              currentDynamic: s.anim.currentDynamic,
              currentArticulation: s.anim.currentArticulation,
              currentMood: s.anim.currentMood,
              settledRest: Boolean(s.anim.settledRest)
            } : null
          };
        })
      };
    }

    let prewarmHandle = null;
    let prewarmHandleIsIdle = false;
    let choirDisposed = false;

    function cancelPuppetRigPrewarm() {
      if (prewarmHandle === null || typeof window === "undefined") {
        prewarmHandle = null;
        return;
      }
      if (prewarmHandleIsIdle && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(prewarmHandle);
      } else if (!prewarmHandleIsIdle && typeof window.clearTimeout === "function") {
        window.clearTimeout(prewarmHandle);
      }
      prewarmHandle = null;
      prewarmHandleIsIdle = false;
    }

    function collectPrewarmSpeciesList() {
      const seen = new Set();
      const list = [];
      const addEntry = (sp, idx) => {
        if (!sp || !sp.id) return;
        const cacheKey = sp.id + "_" + sp.facing + (isLowPower ? "_lp" : "");
        if (seen.has(cacheKey)) return;
        seen.add(cacheKey);
        list.push({ sp, idx, cacheKey });
      };
      for (let i = 0; i < dinoSlots.length; i++) {
        if (dinoSlots[i] && dinoSlots[i].species) addEntry(dinoSlots[i].species, i);
      }
      if (carillonPlayer && carillonPlayer.species) {
        addEntry(carillonPlayer.species, 8);
      }
      const mClips = config && config.montage && Array.isArray(config.montage.clips) ? config.montage.clips : [];
      for (let i = 0; i < mClips.length; i++) {
        const mc = mClips[i];
        if (mc && (mc.triggerType === "choir_carillon_swap" || mc.triggerType === "choir_swap") && mc.triggerParams && mc.triggerParams.newSpecies) {
          const seatIdx = (mc.triggerType === "choir_swap" && mc.triggerParams.seatIndex !== undefined)
            ? Math.round(Number(mc.triggerParams.seatIndex))
            : 8;
          addEntry(findSpeciesById(mc.triggerParams.newSpecies), seatIdx);
        }
      }
      const defaultSwapIds = ["velociraptor", "spinosaurus", "ankylosaure", "pachycephalosaure", "brachiosaure", "pterodactyle"];
      for (let i = 0; i < defaultSwapIds.length; i++) {
        addEntry(findSpeciesById(defaultSwapIds[i]), 8);
      }
      return list;
    }

    function prewarmNextPuppetRig() {
      if (choirDisposed || isLowPower || params.puppetWarp === false || !getPuppetEngine()) return false;
      const list = collectPrewarmSpeciesList();
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!speciesPuppetRigCache.has(item.cacheKey)) {
          getSpeciesPuppetRig(item.sp, item.idx, renderQuality);
          return true;
        }
      }
      return false;
    }

    function prewarmPuppetRigs() {
      cancelPuppetRigPrewarm();
      let built = 0;
      while (prewarmNextPuppetRig()) {
        built++;
      }
      return built;
    }

    function schedulePuppetRigPrewarm() {
      if (choirDisposed || isLowPower || params.puppetWarp === false || !getPuppetEngine()) return;
      if (prewarmHandle !== null || typeof window === "undefined") return;
      const stepPrewarm = () => {
        prewarmHandle = null;
        prewarmHandleIsIdle = false;
        if (choirDisposed) return;
        const builtOne = prewarmNextPuppetRig();
        if (builtOne) {
          schedulePuppetRigPrewarm();
        }
      };
      if (typeof window.requestIdleCallback === "function") {
        prewarmHandleIsIdle = true;
        prewarmHandle = window.requestIdleCallback(stepPrewarm, { timeout: 250 });
      } else if (typeof window.setTimeout === "function") {
        prewarmHandleIsIdle = false;
        prewarmHandle = window.setTimeout(stepPrewarm, 32);
      }
    }

    function dispose() {
      choirDisposed = true;
      cancelPuppetRigPrewarm();
    }

    syncAudioSettings();
    if (params.enabled) {
      updateQuads(true);
      schedulePuppetRigPrewarm();
    }

    return {
      params,
      species: DINO_SPECIES,
      isEnabled: () => Boolean(params.enabled),
      setEnabled(flag) { setParam("enabled", Boolean(flag)); },
      setParam,
      setParams,
      getParams: () => Object.assign({}, params),
      setTimelineVoiceStates,
      setTimelineCarillonState,
      setTimelineTransitionState,
      flushTimeline,
      cycleCarillonPlayer,
      prewarmPuppetRigs,
      dispose,
      triggerBurst,
      onPointerDown,
      getAltWalkTarget,
      getDefaultOrbitPivot,
      step,
      getDebugState
    };
  };
})();
