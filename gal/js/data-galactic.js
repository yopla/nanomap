/*
 * GALACTIC V1 — Données complètes du jeu (L'entre-deux Main Alien <-> SSSA)
 * - 1 Plateau unique (4 Secteurs hexagonaux en constellation 2x2)
 * - 12 Cartes évolutives (N0 -> N1 -> N2/N2a/N2b -> N3)
 * - 5 Ressources (plasma, alloy, biomass, data, relic)
 * - 4 Liens de synergie (L1..L4) & 3 Passifs permanents (P1..P3)
 * - Mini-Scan Stellaire à 7 Astres (1 noyau + 6 astres périphériques)
 * - 7 Soutes de Vaisseau (3 ouvertes + 4 verrouillées) + 2 Capsules tampons sur plateau
 * - 6 Protocoles de Vaisseau (3 branches x 2 paliers)
 */
(function (global) {
  "use strict";

  const LORE_DB = global.GALACTIC_LORE || {
    ASSISTANT_INTRO: { code: "KOSMO-9", title: "K.O.S.M.O.", text: "" },
    WORLD_LORE: {}, SECTOR_FLAVOR: {}, CARD_FLAVOR: {},
    CLUES: {}, PROGRESS: {}, STUDY_TABLE: {}, LORE: {}, CHALLENGES: []
  };

  // Single-board compact constellation world (no Face A / Face B split needed!)
  const WORLD = { w: 1740, h: 1270 };
  const MACRO_R = 325;
  const CARD_R = 120;
  const OBS_CARD_R = 100;
  const SAT_R = 74;

  function mkHex(cx, cy, r) {
    return { cx, cy, r, rect: { x: cx - r, y: cy - r, w: r * 2, h: r * 2 } };
  }

  const DIFFICULTIES = {
    easy:   { id: "easy",   label: "Exploration (Facile)", startJumps: 6, desc: "6 Sauts au départ · Idéal pour flâner dans l'amas" },
    normal: { id: "normal", label: "Standard (Normal)",    startJumps: 5, desc: "5 Sauts au départ · Équilibre tactique Galactic" }
  };

  // ==================== 4 SECTORS (SINGLE-BOARD HONEYCOMB CONSTELLATION) ====================
  const SECTORS = [
    {
      id: "forge",
      code: "S-I",
      title: "PROPULSION & FORGE",
      short: "FORGE",
      accent: "#f59e0b",
      glyph: "plasma",
      center: { x: 430, y: 380 },
      radius: MACRO_R,
      headerPos: { x: 430, y: 162 },
      rect: { x: 110, y: 50, w: 640, h: 660 },
      maxSockets: 5,
      cardIds: ["for_coeur", "for_essaim", "for_relais"]
    },
    {
      id: "biodome",
      code: "S-II",
      title: "BIODÔME & NÉBULEUSE",
      short: "BIODÔME",
      accent: "#84cc16",
      glyph: "biomass",
      center: { x: 1014, y: 380 },
      radius: MACRO_R,
      headerPos: { x: 1014, y: 162 },
      rect: { x: 694, y: 50, w: 640, h: 660 },
      maxSockets: 5,
      cardIds: ["bio_serre", "bio_corail", "bio_meduse"]
    },
    {
      id: "observatoire",
      code: "S-III",
      title: "OBSERVATOIRE & IA",
      short: "OBSERV.",
      accent: "#38bdf8",
      glyph: "data",
      center: { x: 722, y: 886 },
      radius: MACRO_R,
      headerPos: { x: 722, y: 668 },
      rect: { x: 300, y: 556, w: 750, h: 660 },
      maxSockets: 5,
      cardIds: ["obs_matrice", "obs_antenne", "obs_sonde"]
    },
    {
      id: "archives",
      code: "S-IV",
      title: "ARCHIVES PRÉCURSEURS",
      short: "ARCHIVES",
      accent: "#c084fc",
      glyph: "relic",
      center: { x: 1306, y: 886 },
      radius: MACRO_R,
      headerPos: { x: 1306, y: 668 },
      rect: { x: 986, y: 556, w: 640, h: 660 },
      maxSockets: 5,
      cardIds: ["arc_stele", "arc_chambre", "arc_portail"]
    }
  ];

  // ==================== 12 EVOLVING CARDS ====================
  const CARDS = [
    // ---------- 1. PROPULSION & FORGE ----------
    {
      id: "for_coeur",
      district: "forge",
      title: "CŒUR SOLAIRE",
      accent: "#f59e0b",
      ...mkHex(316, 314, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { plasma: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { plasma: 1 }, loreId: 11 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plasma: 2 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { plasma: 2 },
            instantGain: { alloy: 1 } },
          { to: "N2b", branchTag: "N2b", cost: { plasma: 1, alloy: 1 },
            instantGain: { data: 1 } }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { plasma: 2, alloy: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { plasma: 2, alloy: 1 }, unlocksPerm: "forge_plasma_boost" }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { plasma: 2, data: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { plasma: 2, data: 1 }, unlocksPerm: "forge_plasma_boost" }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { plasma: 2, alloy: 1, data: 1 }, permLabel: "+1⚡/Forge", next: [] }
      }
    },
    {
      id: "for_essaim",
      district: "forge",
      title: "ESSAIM FOREUR",
      accent: "#fb923c",
      ...mkHex(544, 314, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { alloy: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { plasma: 1 }, loreId: 14 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { alloy: 2 }, next: [
          { to: "N2", branchTag: "N2", cost: { plasma: 1, alloy: 1 }, instantGain: { relic: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 2, gain: { alloy: 2, plasma: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { alloy: 2, plasma: 1 }, loreId: 48 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { alloy: 2, relic: 1 }, next: [] }
      }
    },
    {
      id: "for_relais",
      district: "forge",
      title: "RELAIS HYPERPHASE",
      accent: "#22d3ee",
      ...mkHex(430, 512, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { plasma: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { alloy: 1 }, loreId: 16 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plasma: 1, alloy: 1 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { plasma: 1, biomass: 1 }, unlocksLink: "link_corail", loreId: 33 },
          { to: "N2b", branchTag: "N2b", cost: { plasma: 2 }, unlocksLink: "link_sonde", loreId: 33 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { plasma: 2 }, next: [
          { to: "N3", branchTag: "N3", cost: { plasma: 1, alloy: 1 }, unlocksLink: "link_sonde" }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { alloy: 2 }, next: [
          { to: "N3", branchTag: "N3", cost: { plasma: 1, biomass: 1 }, unlocksLink: "link_corail" }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { plasma: 2, alloy: 1 }, next: [] }
      }
    },

    // ---------- 2. BIODÔME & NÉBULEUSE ----------
    {
      id: "bio_serre",
      district: "biodome",
      title: "JARDIN ZÉRO-G",
      accent: "#84cc16",
      ...mkHex(900, 314, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { biomass: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { biomass: 1 }, loreId: 15 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { biomass: 2 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { biomass: 2 }, unlocksLink: "link_antenne" },
          { to: "N2b", branchTag: "N2b", cost: { biomass: 1, plasma: 1 }, unlocksLink: "link_antenne" }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { biomass: 2, data: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { biomass: 2, plasma: 1 }, loreId: 56 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { biomass: 2, plasma: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { biomass: 2, data: 1 }, loreId: 56 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { biomass: 2, data: 1, plasma: 1 }, next: [] }
      }
    },
    {
      id: "bio_corail",
      district: "biodome",
      title: "CORAIL CHANTANT",
      accent: "#2dd4bf",
      ...mkHex(1128, 314, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { biomass: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { plasma: 1 } }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { biomass: 1, data: 1 }, gaugeId: "obs_data", next: [
          { to: "N2a", branchTag: "N2a", cost: { biomass: 1, plasma: 1 }, reqLink: "link_corail", loreId: 41 },
          { to: "N2b", branchTag: "N2b", cost: { biomass: 2 }, loreId: 41 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 3, gain: { data: 2, biomass: 1 }, gaugeId: "obs_data", next: [
          { to: "N3", branchTag: "N3", cost: { data: 2, biomass: 1 }, instantGain: { relic: 1 } }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { biomass: 2 }, next: [
          { to: "N3", branchTag: "N3", cost: { biomass: 2, alloy: 1 }, instantGain: { relic: 1 } }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { data: 2, relic: 1 }, gaugeId: "arc_relic", next: [] }
      }
    },
    {
      id: "bio_meduse",
      district: "biodome",
      title: "COMPTOIR MÉDUSE",
      accent: "#fb7185",
      ...mkHex(1014, 512, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { alloy: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { biomass: 1 }, loreId: 22 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { biomass: 1, alloy: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { biomass: 1, alloy: 1 }, loreId: 42, unlocksPerm: "meduse_discount", instantGain: { data: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { biomass: 1, alloy: 1, data: 1 }, permLabel: "−1 coût N2/N3", next: [] }
      }
    },

    // ---------- 3. OBSERVATOIRE & IA (with 7-Star Scan!) ----------
    {
      id: "obs_matrice",
      district: "observatoire",
      title: "MATRICE K.O.S.M.O.",
      accent: "#38bdf8",
      ...mkHex(602, 800, OBS_CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { data: 1 }, gaugeId: "obs_data", next: [
          { to: "N1", branchTag: "N1", cost: { plasma: 1 }, loreId: 19 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { data: 2 }, gaugeId: "obs_data", next: [
          { to: "N2", branchTag: "N2", cost: { data: 1, alloy: 1 }, unlocksPerm: "kosmo_soute_bonus" }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { data: 2, plasma: 1 }, gaugeId: "obs_data", permLabel: "+1🌐/Soute", next: [
          { to: "N3", branchTag: "N3", cost: { data: 2, plasma: 1 }, loreId: 61 }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { data: 2, relic: 1 }, gaugeId: "obs_data", next: [] }
      }
    },
    {
      id: "obs_antenne",
      district: "observatoire",
      title: "TÉLESCOPE TACHYON",
      accent: "#818cf8",
      ...mkHex(610, 1012, OBS_CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { data: 1 }, gaugeId: "obs_data", next: [
          { to: "N1", branchTag: "N1", cost: { alloy: 1 }, loreId: 26 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { data: 1, alloy: 1 }, gaugeId: "obs_data", next: [
          { to: "N2", branchTag: "N2", cost: { data: 1, biomass: 1 }, reqLink: "link_antenne", instantGain: { relic: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 4, gain: { data: 2, alloy: 1 }, gaugeId: "obs_data", next: [] }
      }
    },
    {
      id: "obs_sonde",
      district: "observatoire",
      title: "SONDE ASTRALE",
      accent: "#2dd4bf",
      ...mkHex(822, 1012, OBS_CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, probe: 1, gain: {}, next: [
          { to: "N1", branchTag: "N1", cost: { alloy: 1 } }
        ] },
        N1: { level: 1, label: "N1", vp: 1, probe: 2, gain: {}, next: [
          { to: "N2", branchTag: "N2", cost: { plasma: 1, data: 1 }, reqLink: "link_sonde", loreId: 54, instantGain: { relic: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, probe: 2, gain: { data: 1 }, gaugeId: "obs_data", next: [] }
      }
    },

    // ---------- 4. ARCHIVES PRÉCURSEURS ----------
    {
      id: "arc_stele",
      district: "archives",
      title: "STÈLE BINAIRE",
      accent: "#c084fc",
      ...mkHex(1192, 822, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { data: 1 }, gaugeId: "obs_data", next: [
          { to: "N1", branchTag: "N1", cost: { plasma: 1 }, loreId: 17 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { data: 1, alloy: 1 }, gaugeId: "obs_data", next: [
          { to: "N2a", branchTag: "N2a", cost: { data: 1, alloy: 1 }, unlocksLink: "link_voute", loreId: 35 },
          { to: "N2b", branchTag: "N2b", cost: { data: 1, biomass: 1 }, unlocksLink: "link_voute", instantGain: { relic: 1 }, loreId: 35 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { data: 2, relic: 1 }, gaugeId: "arc_relic", next: [
          { to: "N3", branchTag: "N3", cost: { data: 2, alloy: 1 } }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { alloy: 1, relic: 1 }, gaugeId: "arc_relic", next: [
          { to: "N3", branchTag: "N3", cost: { alloy: 2, data: 1 } }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { relic: 2, data: 1 }, gaugeId: "arc_relic", next: [] }
      }
    },
    {
      id: "arc_chambre",
      district: "archives",
      title: "VOÛTE DES ÉCHOS",
      accent: "#facc15",
      ...mkHex(1420, 822, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { alloy: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { data: 1 }, loreId: 28 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { relic: 1 }, gaugeId: "arc_relic", next: [
          { to: "N2", branchTag: "N2", cost: { alloy: 1, data: 1 }, reqLink: "link_voute", instantGain: { relic: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 4, gain: { relic: 1, data: 1 }, gaugeId: "arc_relic", next: [] }
      }
    },
    {
      id: "arc_portail",
      district: "archives",
      title: "PORTAIL ORIGINE",
      accent: "#f43f5e",
      ...mkHex(1306, 1020, CARD_R),
      start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { plasma: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { alloy: 1, plasma: 1 } }
        ] },
        N1: { level: 1, label: "N1", vp: 2, gain: { plasma: 1, relic: 1 }, gaugeId: "arc_relic", next: [
          { to: "N2", branchTag: "N2", cost: { alloy: 2, data: 1 }, instantGain: { relic: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 4, gain: { relic: 1, alloy: 1 }, gaugeId: "arc_relic", next: [
          { to: "N3", branchTag: "N3", cost: { plasma: 2, relic: 2 }, loreId: 72 }
        ] },
        N3: { level: 3, label: "N3", vp: 7, gain: { relic: 2, plasma: 1 }, gaugeId: "arc_relic", next: [] }
      }
    }
  ];

  // ==================== 4 SYNERGY LINKS (L1..L4) ====================
  const LINKS = [
    { id: "link_corail",  code: "L1", label: "Relais -> Corail",    fromCard: "for_relais", toCard: "bio_corail",  color: "#2dd4bf" },
    { id: "link_sonde",   code: "L2", label: "Relais -> Sonde",     fromCard: "for_relais", toCard: "obs_sonde",   color: "#22d3ee" },
    { id: "link_antenne", code: "L3", label: "Jardin -> Télescope", fromCard: "bio_serre",  toCard: "obs_antenne", color: "#84cc16" },
    { id: "link_voute",   code: "L4", label: "Stèle -> Voûte",      fromCard: "arc_stele",  toCard: "arc_chambre", color: "#c084fc" }
  ];

  // ==================== 3 PERMANENT PASSIVES ====================
  const PERMS = {
    forge_plasma_boost: { id: "forge_plasma_boost", code: "P1", label: "+1 Plasma / activ. Forge" },
    meduse_discount:    { id: "meduse_discount",    code: "P2", label: "-1 ressource au choix (évo N2/N3)" },
    kosmo_soute_bonus:  { id: "kosmo_soute_bonus",  code: "P3", label: "+1 Données / Soute débloquée" }
  };

  // ==================== 2 SATELLITE BUFFER CAPSULES (So Data & Relics store from Turn 1!) ====================
  const GAUGES = {
    obs_data:  { id: "obs_data",  district: "observatoire", label: "Tampon IA",     short: "T", res: "data",  capacity: 3, ...mkHex(354, 898, SAT_R) },
    arc_relic: { id: "arc_relic", district: "archives",     label: "Coffre Astral", short: "C", res: "relic", capacity: 3, ...mkHex(1468, 548, SAT_R) }
  };

  // ==================== 7-STAR ASTRAL SCAN (Inside Observatoire, top-right) ====================
  const RADAR_CENTER = { x: 846, y: 804, outerR: 98 };

  function buildStarScanCells() {
    const cx = RADAR_CENTER.x;
    const cy = RADAR_CENTER.y;
    const cells = [];

    // Central star: Noyau Hélios-K
    cells.push({
      id: "s0",
      name: "Noyau Hélios-K",
      ring: 0,
      idx: 0,
      x: cx,
      y: cy,
      r: 23,
      cost: { plasma: 1 },
      gain: { relic: 1, data: 1 },
      loreId: 66,
      startOpen: false,
      neighbors: ["s1_0", "s1_1", "s1_2", "s1_3", "s1_4", "s1_5"]
    });

    const ringSpecs = [
      { name: "Balise d'Entrée",   gain: { plasma: 1, alloy: 1 }, startOpen: true,  loreId: null },
      { name: "Nébuleuse d'Ambre", gain: { biomass: 1 },          startOpen: false, loreId: 20 },
      { name: "Courrier-Z",        gain: { alloy: 1 },            startOpen: false, loreId: 23 },
      { name: "Relais Frontière",  gain: { data: 1 },             startOpen: true,  loreId: null },
      { name: "Lune Chantante",    gain: { data: 1, biomass: 1 }, startOpen: false, loreId: 30, cost: { plasma: 1 } },
      { name: "Bouée Municipale",  gain: { relic: 1 },            startOpen: false, loreId: 45, cost: { data: 1 } }
    ];

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const spec = ringSpecs[i];
      cells.push({
        id: `s1_${i}`,
        name: spec.name,
        ring: 1,
        idx: i,
        x: Math.round(cx + Math.cos(a) * 63),
        y: Math.round(cy + Math.sin(a) * 63),
        r: 19,
        cost: spec.cost || null,
        gain: spec.gain,
        loreId: spec.loreId || null,
        startOpen: Boolean(spec.startOpen),
        neighbors: ["s0", `s1_${(i + 5) % 6}`, `s1_${(i + 1) % 6}`]
      });
    }

    return cells;
  }

  const RADAR_CELLS = buildStarScanCells();

  // ==================== 7 SHIP CARGO HOLDS ("SOUTES" — 3 open + 4 locked) ====================
  const RESERVES = [
    { id: "res_plasma",    label: "Soute Plasma I",    res: "plasma",  capacity: 5, unlockedStart: true,  startFilled: 2 },
    { id: "res_alloy",     label: "Soute Alliage",     res: "alloy",   capacity: 5, unlockedStart: true,  startFilled: 2 },
    { id: "res_biomass",   label: "Soute Biomasse I",  res: "biomass", capacity: 5, unlockedStart: true,  startFilled: 1 },
    { id: "res_data",      label: "Banque Données",    res: "data",    capacity: 5, unlockedStart: false, startFilled: 0 },
    { id: "res_relic",     label: "Chambre Reliques",  res: "relic",   capacity: 4, unlockedStart: false, startFilled: 0 },
    { id: "res_plasma_2",  label: "Soute Plasma II",   res: "plasma",  capacity: 5, unlockedStart: false, startFilled: 0 },
    { id: "res_biomass_2", label: "Soute Biomasse II", res: "biomass", capacity: 5, unlockedStart: false, startFilled: 0 }
  ];

  // ==================== 6 SHIP PROTOCOLS (3 branches x 2 tiers; 4 needed to open all 7 Soutes!) ====================
  const DEVELOPMENTS = [
    { id: "prop_1", group: "propulsion",  title: "Voile Ionique",       tier: 1, cost: { plasma: 2, alloy: 1 },             jumpGain: 1, vp: 1 },
    { id: "prop_2", group: "propulsion",  title: "Tuyère Hyperphase",   tier: 2, cost: { plasma: 2, data: 2 },              jumpGain: 1, vp: 2 },
    { id: "exo_1",  group: "exobiologie", title: "Cycle Symbiotique",   tier: 1, cost: { biomass: 2, plasma: 1 },           jumpGain: 1, vp: 1 },
    { id: "exo_2",  group: "exobiologie", title: "Chœur Cnidaires",     tier: 2, cost: { biomass: 2, alloy: 1, relic: 1 },  jumpGain: 1, vp: 2 },
    { id: "sing_1", group: "singularite", title: "Compilateur Quantique",tier: 1, cost: { alloy: 2, data: 1 },              jumpGain: 1, vp: 1 },
    { id: "sing_2", group: "singularite", title: "Accord Précurseur",   tier: 2, cost: { data: 2, relic: 2 },               jumpGain: 1, vp: 3 }
  ];

  // ==================== 4-SECTOR QUICK MAP ZONES (A–D) ====================
  const MAP_ZONES = [
    { code: "A", row: 0, col: 0, districtId: "forge",        cardIds: ["for_coeur", "for_essaim", "for_relais"],    label: "Forge & Relais" },
    { code: "B", row: 0, col: 1, districtId: "biodome",      cardIds: ["bio_serre", "bio_corail", "bio_meduse"],    label: "Biodôme & Méduses" },
    { code: "C", row: 1, col: 0, districtId: "observatoire", cardIds: ["obs_matrice", "obs_antenne", "obs_sonde"],  label: "Observatoire & Scan 7" },
    { code: "D", row: 1, col: 1, districtId: "archives",     cardIds: ["arc_stele", "arc_chambre", "arc_portail"],  label: "Archives & Portail" }
  ];

  global.GALACTIC_DATA = {
    WORLD,
    DISTRICTS: SECTORS,
    SECTORS,
    CARDS,
    LINKS,
    PERMS,
    GAUGES,
    WAREHOUSES: {},
    RADAR_CENTER,
    RADAR_CELLS,
    RESERVES,
    DEVELOPMENTS,
    DIFFICULTIES,
    MAP_ZONES,
    ASSISTANT_INTRO: LORE_DB.ASSISTANT_INTRO,
    WORLD_LORE: LORE_DB.WORLD_LORE || {},
    SECTOR_FLAVOR: LORE_DB.SECTOR_FLAVOR || {},
    CARD_FLAVOR: LORE_DB.CARD_FLAVOR || {},
    CLUES: LORE_DB.CLUES || {},
    PROGRESS: LORE_DB.PROGRESS || {},
    STUDY_TABLE: LORE_DB.STUDY_TABLE || {},
    LORE: LORE_DB.LORE || {},
    CHALLENGES: LORE_DB.CHALLENGES || []
  };
})(window);
