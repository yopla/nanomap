/*
 * SSSA V7 Grand Jeu — 8 Districts (Face A & Face B), 23 Evolving Cards,
 * 6 Synergy Links, 5 Permanent Passives, 19-Cell Radar, 12 Reserves, 9 Developments.
 * Merges full authentic PDF Lore database from window.SSSA_V7_LORE.
 */
(function (global) {
  "use strict";

  const LORE_DB = global.SSSA_V7_LORE || {
    ASSISTANT_INTRO: { code: "BONSOIR", title: "Assistant Digital", text: "" },
    WORLD_LORE: {}, DISTRICT_FLAVOR: {}, CARD_FLAVOR: {}, DEV_FLAVOR: {}, LINK_FLAVOR: {},
    CLUES: {}, PROGRESS: {}, LORE: {}, STUDY_TABLE: {}, CHALLENGES: []
  };

  const WORLD = { w: 2900, h: 1330, sectorW: 1450 };
  const MACRO_R = 340;
  const CARD_R = 130;
  const EXT_CARD_R = 112;
  const SAT_R = 82;

  function mkHex(cx, cy, r) {
    return { cx, cy, r, rect: { x: cx - r, y: cy - r, w: r * 2, h: r * 2 } };
  }

  // ==================== DIFFICULTY MODES (Facile vs Normal) ====================
  const DIFFICULTIES = {
    easy:   { id: "easy",   label: "Facile", startIph: 7, tier3Iph: 1, desc: "7 IPH · +1 IPH sur les 9 dévs" },
    normal: { id: "normal", label: "Normal", startIph: 6, tier3Iph: 1, desc: "6 IPH · Équilibre PDF (+2★ palier 3)" }
  };

  // ==================== 8 DISTRICTS (INTERLOCKED MACRO-HEX HONEYCOMB) ====================
  const DISTRICTS = [
    // ----- ROW 0 (y = 400): Labo · Ateliers | Spatioport · Académie -----
    {
      id: "labo", sector: "A", title: "LABO ÉNERGÉTIQUE", short: "LABO",
      accent: "#f5a623", glyph: "energy",
      center: { x: 380, y: 400 }, radius: MACRO_R, headerPos: { x: 380, y: 176 },
      rect: { x: 70, y: 50, w: 620, h: 700 }, maxSockets: 6, headerY: 176,
      cardIds: ["lab_foyer", "lab_relais", "lab_piege"]
    },
    {
      id: "jardins", sector: "A", title: "JARDINS & ANALYSE", short: "JARDINS",
      accent: "#84cc16", glyph: "plant",
      center: { x: 686, y: 929 }, radius: MACRO_R, headerPos: { x: 686, y: 705 },
      rect: { x: 376, y: 579, w: 620, h: 700 }, maxSockets: 6, headerY: 705,
      cardIds: ["jar_flore", "jar_couveuse", "jar_bosquet"]
    },
    {
      id: "ateliers", sector: "A", title: "ATELIERS & AMBASSADE", short: "ATELIERS",
      accent: "#a78bfa", glyph: "device",
      center: { x: 991, y: 400 }, radius: MACRO_R, headerPos: { x: 991, y: 176 },
      rect: { x: 681, y: 50, w: 620, h: 700 }, maxSockets: 6, headerY: 176,
      cardIds: ["ate_foire", "ate_astro", "ate_cristal"]
    },
    {
      id: "geo", sector: "A", title: "GÉOGRAPHIE & FAUNE", short: "GÉO",
      accent: "#f97316", glyph: "animal",
      center: { x: 1297, y: 929 }, radius: MACRO_R, headerPos: { x: 1297, y: 705 },
      rect: { x: 987, y: 579, w: 620, h: 700 }, maxSockets: 6, headerY: 705,
      cardIds: ["geo_tiges", "geo_faune", "geo_tribus"]
    },

    // ----- ROW 1 (y = 929, stagger +306): Jardins · Géo | Xénologie · Extracteur -----
    {
      id: "spatioport", sector: "B", title: "SPATIOPORT · TERRE", short: "PORT",
      accent: "#38bdf8", glyph: "iph",
      center: { x: 1602, y: 400 }, radius: MACRO_R, headerPos: { x: 1602, y: 176 },
      rect: { x: 1292, y: 50, w: 620, h: 700 }, maxSockets: 6, headerY: 176,
      cardIds: ["spa_serre", "spa_zoo", "spa_marche"]
    },
    {
      id: "xenologie", sector: "B", title: "XÉNOLOGIE · SPONGIEUX", short: "XÉNO",
      accent: "#14b8a6", glyph: "xeno",
      center: { x: 1908, y: 929 }, radius: MACRO_R, headerPos: { x: 1908, y: 705 },
      rect: { x: 1598, y: 579, w: 620, h: 700 }, maxSockets: 6, headerY: 705,
      cardIds: ["xen_spongieux", "xen_entites", "xen_biblio"]
    },
    {
      id: "academie", sector: "B", title: "ACADÉMIE MYTHOLOGIQUE", short: "MYTHE",
      accent: "#c084fc", glyph: "artefact",
      center: { x: 2213, y: 400 }, radius: MACRO_R, headerPos: { x: 2213, y: 176 },
      rect: { x: 1903, y: 50, w: 620, h: 700 }, maxSockets: 6, headerY: 176,
      cardIds: ["aca_culte", "aca_guilde", "aca_root"]
    },
    {
      id: "extracteur", sector: "B", title: "EXTRACTEUR · RADAR", short: "RADAR",
      accent: "#22d3ee", glyph: "probe",
      center: { x: 2519, y: 929 }, radius: MACRO_R, headerPos: { x: 2519, y: 705 },
      rect: { x: 2209, y: 579, w: 620, h: 700 }, maxSockets: 6, headerY: 705,
      cardIds: ["ext_turbine", "ext_sonde"]
    }
  ];

  // ==================== 23 EVOLVING CARDS ====================
  const CARDS = [
    // ---------- LABO ÉNERGÉTIQUE ----------
    {
      id: "lab_foyer", district: "labo", title: "FOYER LOCAL", accent: "#f5a623",
      ...mkHex(260, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { energy: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 9 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { energy: 2 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { energy: 2 }, loreId: 120 },
          { to: "N2b", branchTag: "N2b", cost: { energy: 1, matter: 1 }, loreId: 398, instantGain: { knowledge: 1 } }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { energy: 2, matter: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { energy: 2, matter: 1 }, loreId: 446, unlocksPerm: "labo_energy_boost" }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { energy: 1, knowledge: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { energy: 2, knowledge: 1 }, loreId: 446, unlocksPerm: "labo_energy_boost" }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { energy: 2, matter: 1, knowledge: 1 }, permLabel: "+1⚡/Labo", next: [] }
      }
    },
    {
      id: "lab_relais", district: "labo", title: "RELAIS PHASE", accent: "#22d3ee",
      ...mkHex(500, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { energy: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 46 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { energy: 1, matter: 1 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { energy: 1, researcher: 1 }, unlocksLink: "labo_relay", loreId: 274 },
          { to: "N2b", branchTag: "N2b", cost: { energy: 2 }, unlocksLink: "labo_phase", loreId: 446 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { energy: 2 }, next: [
          { to: "N3", branchTag: "N3", cost: { energy: 2, plant: 1 }, unlocksLink: "labo_phase", loreId: 227 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { matter: 1, energy: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { energy: 2, strati: 1 }, unlocksLink: "labo_relay", loreId: 182 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { energy: 2, matter: 1 }, next: [] }
      }
    },
    {
      id: "lab_piege", district: "labo", title: "PIÈGE À VENT", accent: "#fbbf24",
      ...mkHex(380, 544, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { matter: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 335 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { matter: 1, energy: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { energy: 2, matter: 1 }, loreId: 255, instantGain: { artefact: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { matter: 2, energy: 1 }, next: [] }
      }
    },

    // ---------- JARDINS & ANALYSE ----------
    {
      id: "jar_flore", district: "jardins", title: "FLORE FLOTTANTE", accent: "#84cc16",
      ...mkHex(566, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { plant: 1 }, gaugeId: "jar_plant", next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1 }, loreId: 440 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plant: 2 }, gaugeId: "jar_plant", next: [
          { to: "N2a", branchTag: "N2a", cost: { plant: 2 }, loreId: 259, unlocksLink: "bio_earth" },
          { to: "N2b", branchTag: "N2b", cost: { plant: 1, energy: 1 }, loreId: 78, unlocksLink: "bio_earth" }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { plant: 2, knowledge: 1 }, gaugeId: "jar_plant", next: [
          { to: "N3", branchTag: "N3", cost: { plant: 2, energy: 1 }, loreId: 83 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { plant: 2, energy: 1 }, gaugeId: "jar_plant", next: [
          { to: "N3", branchTag: "N3", cost: { plant: 2, knowledge: 1 }, loreId: 83 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { plant: 2, knowledge: 1, energy: 1 }, gaugeId: "jar_plant", next: [] }
      }
    },
    {
      id: "jar_couveuse", district: "jardins", title: "COUVEUSE XÉNO", accent: "#2dd4bf",
      ...mkHex(806, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { plant: 1 }, gaugeId: "jar_plant", next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1, energy: 1 }, loreId: 100 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plant: 1, knowledge: 1 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { plant: 1, energy: 1 }, reqLink: "labo_relay", loreId: 259 },
          { to: "N2b", branchTag: "N2b", cost: { plant: 2 }, loreId: 112 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 3, gain: { knowledge: 2, energy: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { knowledge: 2, matter: 1 }, instantGain: { artefact: 1 }, loreId: 204 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { plant: 1, knowledge: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { plant: 2, matter: 1 }, instantGain: { artefact: 1 }, loreId: 220 }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { knowledge: 2, matter: 1 }, next: [] }
      }
    },
    {
      id: "jar_bosquet", district: "jardins", title: "BOSQUET CHANTANT", accent: "#bef264",
      ...mkHex(686, 1073, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { knowledge: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1 }, loreId: 201 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { knowledge: 1, diplo: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { plant: 1, energy: 1 }, loreId: 119 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { knowledge: 2, diplo: 1 }, next: [] }
      }
    },

    // ---------- ATELIERS & AMBASSADE ----------
    {
      id: "ate_foire", district: "ateliers", title: "AMBASSADE", accent: "#fb7185",
      ...mkHex(871, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { diplo: 1 }, warehouseId: "ate_wh", next: [
          { to: "N1", branchTag: "N1", cost: { researcher: 1 }, loreId: 102 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { diplo: 1, researcher: 1 }, warehouseId: "ate_wh", next: [
          { to: "N2a", branchTag: "N2a", cost: { diplo: 1, researcher: 1 }, loreId: 228 },
          { to: "N2b", branchTag: "N2b", cost: { energy: 1, researcher: 1 }, loreId: 269, instantGain: { researcher: 1 } }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { diplo: 2, researcher: 1 }, warehouseId: "ate_wh", next: [
          { to: "N3", branchTag: "N3", cost: { diplo: 2, energy: 1 }, loreId: 205 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { researcher: 2 }, warehouseId: "ate_wh", next: [
          { to: "N3", branchTag: "N3", cost: { researcher: 2, energy: 1 }, loreId: 249 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { diplo: 2, researcher: 2 }, warehouseId: "ate_wh", next: [] }
      }
    },
    {
      id: "ate_astro", district: "ateliers", title: "ASTRO-LABO", accent: "#a78bfa",
      ...mkHex(1111, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { researcher: 1 }, warehouseId: "ate_wh", next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 118 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { researcher: 1, knowledge: 1 }, warehouseId: "ate_wh", next: [
          { to: "N2", branchTag: "N2", cost: { researcher: 1, knowledge: 1 }, loreId: 462, unlocksPerm: "ate_evo_discount", instantGain: { matter: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { researcher: 2, knowledge: 1 }, warehouseId: "ate_wh", permLabel: "−1 évo", next: [] }
      }
    },
    {
      id: "ate_cristal", district: "ateliers", title: "ATELIER CRISTAL", accent: "#facc15",
      ...mkHex(991, 544, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { knowledge: 1 }, warehouseId: "ate_wh", next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1, researcher: 1 }, loreId: 226 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { knowledge: 1, matter: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { knowledge: 1, matter: 1 }, loreId: 180, instantGain: { artefact: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { artefact: 1, knowledge: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { matter: 2, energy: 1 }, loreId: 425 }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { artefact: 1, matter: 1, knowledge: 1 }, next: [] }
      }
    },

    // ---------- GÉOGRAPHIE & FAUNE ----------
    {
      id: "geo_tiges", district: "geo", title: "TIGES & PLATEAUX", accent: "#f97316",
      ...mkHex(1177, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { strati: 1 }, gaugeId: "ext_strati", next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 320 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { strati: 1, plant: 1 }, next: [
          { to: "N2a", branchTag: "N2a", cost: { strati: 1, energy: 1 }, loreId: 140, unlocksLink: "geo_routes" },
          { to: "N2b", branchTag: "N2b", cost: { strati: 1, researcher: 1 }, loreId: 282, unlocksLink: "geo_routes" }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { strati: 2, knowledge: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { strati: 2, plant: 1 }, loreId: 60 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { strati: 1, diplo: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { strati: 2, diplo: 1 }, loreId: 472 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { strati: 2, matter: 1 }, next: [] }
      }
    },
    {
      id: "geo_faune", district: "geo", title: "FAUNE & BESTIOLES", accent: "#fb923c",
      ...mkHex(1417, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { animal: 1 }, gaugeId: "geo_animal", next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1 }, loreId: 173 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { animal: 1, knowledge: 1 }, gaugeId: "geo_animal", next: [
          { to: "N2a", branchTag: "N2a", cost: { animal: 1, plant: 1 }, loreId: 312 },
          { to: "N2b", branchTag: "N2b", cost: { animal: 1, energy: 1 }, loreId: 248 }
        ] },
        N2a: { level: 2, label: "N2a", vp: 2, gain: { animal: 2, diplo: 1 }, gaugeId: "geo_animal", next: [
          { to: "N3", branchTag: "N3", cost: { animal: 2, knowledge: 1 }, loreId: 67 }
        ] },
        N2b: { level: 2, label: "N2b", vp: 2, gain: { animal: 1, strati: 1 }, gaugeId: "geo_animal", next: [
          { to: "N3", branchTag: "N3", cost: { animal: 2, strati: 1 }, loreId: 326 }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { animal: 2, artefact: 1 }, gaugeId: "geo_animal", next: [] }
      }
    },
    {
      id: "geo_tribus", district: "geo", title: "TRIBUS MOBILIS", accent: "#fde047",
      ...mkHex(1297, 1073, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { animal: 1 }, gaugeId: "geo_animal", next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1 }, loreId: 317 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plant: 1, animal: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { animal: 1, plant: 1 }, loreId: 192 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { plant: 1, diplo: 1 }, next: [
          { to: "N3", branchTag: "N3", cost: { plant: 2, diplo: 1 }, loreId: 429 }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { plant: 2, knowledge: 1, matter: 1 }, next: [] }
      }
    },

    // ---------- FACE B: SPATIOPORT · TERRE ----------
    {
      id: "spa_serre", district: "spatioport", title: "SERRE TERRESTRE", accent: "#38bdf8",
      ...mkHex(1482, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { knowledge: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { plant: 1, energy: 1 }, loreId: 377 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { plant: 1, knowledge: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { plant: 2 }, reqLink: "bio_earth", loreId: 133, unlocksPerm: "spa_earth_know" }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { plant: 2, knowledge: 1 }, permLabel: "+1🌐/Port", next: [] }
      }
    },
    {
      id: "spa_zoo", district: "spatioport", title: "ZOO TERRESTRE", accent: "#fb7185",
      ...mkHex(1722, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { animal: 1 }, gaugeId: "geo_animal", next: [
          { to: "N1", branchTag: "N1", cost: { animal: 1, energy: 1 }, loreId: 280 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { animal: 1, diplo: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { animal: 2 }, loreId: 453, instantGain: { artefact: 1 } }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { animal: 1, diplo: 1, matter: 1 }, next: [] }
      }
    },
    {
      id: "spa_marche", district: "spatioport", title: "MARCHÉ & MICRO-FLUX", accent: "#c084fc",
      ...mkHex(1602, 544, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { matter: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { diplo: 1 }, loreId: 54 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { matter: 1, researcher: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { matter: 1, diplo: 1 }, reqLink: "geo_routes", loreId: 380, instantGain: { matter: 2 } }
        ] },
        N2: { level: 2, label: "N2", vp: 4, gain: { matter: 2, diplo: 1 }, next: [] }
      }
    },

    // ---------- FACE B: XÉNOLOGIE · SPONGIEUX ----------
    {
      id: "xen_spongieux", district: "xenologie", title: "SPONGIEUX", accent: "#14b8a6",
      ...mkHex(1788, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { xeno: 1 }, gaugeId: "xen_xeno", next: [
          { to: "N1", branchTag: "N1", cost: { xeno: 1 }, loreId: 160 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { xeno: 1, knowledge: 1 }, gaugeId: "xen_xeno", next: [
          { to: "N2", branchTag: "N2", cost: { xeno: 1, diplo: 1 }, loreId: 491, unlocksLink: "xeno_interface", unlocksPerm: "xeno_reserve_bonus" }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { xeno: 2, knowledge: 1 }, gaugeId: "xen_xeno", permLabel: "+1◎/Rés.", next: [
          { to: "N3", branchTag: "N3", cost: { xeno: 2, matter: 1 }, loreId: 329 }
        ] },
        N3: { level: 3, label: "N3", vp: 5, gain: { xeno: 2, matter: 1, knowledge: 1 }, gaugeId: "xen_xeno", next: [] }
      }
    },
    {
      id: "xen_entites", district: "xenologie", title: "ENTITÉS-VIES", accent: "#5eead4",
      ...mkHex(2028, 865, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { xeno: 1 }, gaugeId: "xen_xeno", next: [
          { to: "N1", branchTag: "N1", cost: { xeno: 1 }, loreId: 114 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { xeno: 1, matter: 1 }, gaugeId: "xen_xeno", next: [
          { to: "N2", branchTag: "N2", cost: { xeno: 2 }, loreId: 300 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { xeno: 1, matter: 1, diplo: 1 }, gaugeId: "xen_xeno", next: [] }
      }
    },
    {
      id: "xen_biblio", district: "xenologie", title: "CAFÉ & PISCINE", accent: "#22d3ee",
      ...mkHex(1908, 1073, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { diplo: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { diplo: 1 }, loreId: 126 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { diplo: 1, knowledge: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { knowledge: 1, xeno: 1 }, loreId: 399 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { knowledge: 2, xeno: 1 }, next: [] }
      }
    },

    // ---------- FACE B: ACADÉMIE MYTHOLOGIQUE ----------
    {
      id: "aca_culte", district: "academie", title: "CROYANCES & CULTE", accent: "#c084fc",
      ...mkHex(2093, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { xeno: 1 }, gaugeId: "xen_xeno", next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 }, loreId: 85 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { xeno: 1, diplo: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { xeno: 1, diplo: 1 }, reqLink: "xeno_interface", loreId: 88, instantGain: { matter: 2 } }
        ] },
        N2: { level: 2, label: "N2", vp: 4, gain: { xeno: 2, artefact: 1 }, next: [] }
      }
    },
    {
      id: "aca_guilde", district: "academie", title: "GUILDE ARCHITECTE", accent: "#fbbf24",
      ...mkHex(2333, 336, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { researcher: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { researcher: 1 }, loreId: 121 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { researcher: 1, strati: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { researcher: 1, strati: 1 }, loreId: 132 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { researcher: 2, matter: 1 }, next: [] }
      }
    },
    {
      id: "aca_root", district: "academie", title: "INCANTATION · ROOT", accent: "#f43f5e",
      ...mkHex(2213, 544, CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { matter: 1 }, next: [
          { to: "N1", branchTag: "N1", cost: { xeno: 1 }, loreId: 469 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { matter: 1, xeno: 1 }, next: [
          { to: "N2", branchTag: "N2", cost: { xeno: 1, matter: 1 }, loreId: 350, unlocksLink: "root_tentacles", unlocksPerm: "root_link_matter" }
        ] },
        N2: { level: 2, label: "N2", vp: 3, gain: { matter: 2 }, permLabel: "+1◆/2 liens", next: [
          { to: "N3", branchTag: "N3", cost: { matter: 2, xeno: 2 }, instantGain: { artefact: 2 }, loreId: 130 }
        ] },
        N3: { level: 3, label: "N3", vp: 6, gain: { matter: 2, artefact: 1 }, next: [] }
      }
    },

    // ---------- FACE B: EXTRACTEUR · RADAR ----------
    {
      id: "ext_turbine", district: "extracteur", title: "TURBINE", accent: "#fb923c",
      ...mkHex(2377, 873, EXT_CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, gain: { strati: 1 }, gaugeId: "ext_strati", next: [
          { to: "N1", branchTag: "N1", cost: { energy: 1 } }
        ] },
        N1: { level: 1, label: "N1", vp: 1, gain: { strati: 1, matter: 1 }, gaugeId: "ext_strati", next: [
          { to: "N2", branchTag: "N2", cost: { strati: 1, energy: 1 }, reqLink: "root_tentacles", loreId: 325 }
        ] },
        N2: { level: 2, label: "N2", vp: 2, gain: { strati: 2, matter: 1 }, gaugeId: "ext_strati", next: [
          { to: "N3", branchTag: "N3", cost: { strati: 2, matter: 1 }, instantGain: { artefact: 1 } }
        ] },
        N3: { level: 3, label: "N3", vp: 4, gain: { strati: 2, matter: 2 }, gaugeId: "ext_strati", next: [] }
      }
    },
    {
      id: "ext_sonde", district: "extracteur", title: "SONDE SONAR", accent: "#22d3ee",
      ...mkHex(2493, 1079, EXT_CARD_R), start: "N0",
      stages: {
        N0: { level: 0, label: "N0", vp: 0, probe: 1, gain: {}, next: [
          { to: "N1", branchTag: "N1", cost: { strati: 1 }, loreId: 73 }
        ] },
        N1: { level: 1, label: "N1", vp: 1, probe: 2, gain: {}, next: [
          { to: "N2", branchTag: "N2", cost: { energy: 1, strati: 1 }, reqLink: "labo_phase", instantGain: { artefact: 1 }, loreId: 129 }
        ] },
        N2: { level: 2, label: "N2", vp: 3, probe: 2, gain: { matter: 1 }, next: [] }
      }
    }
  ];

  // 6 Cross-District Synergy Links
  const LINKS = [
    { id: "labo_relay",     fromCard: "lab_relais",    toCard: "jar_couveuse", color: "#84cc16" },
    { id: "labo_phase",     fromCard: "lab_relais",    toCard: "ext_sonde",    color: "#22d3ee" },
    { id: "geo_routes",     fromCard: "geo_tiges",     toCard: "spa_marche",   color: "#f97316" },
    { id: "bio_earth",      fromCard: "jar_flore",     toCard: "spa_serre",    color: "#38bdf8" },
    { id: "xeno_interface", fromCard: "xen_spongieux", toCard: "aca_culte",    color: "#14b8a6" },
    { id: "root_tentacles", fromCard: "aca_root",      toCard: "ext_turbine",  color: "#f43f5e" }
  ];

  // ==================== EMBEDDED GAUGES & WAREHOUSE (SATELLITE MINI-HEXES) ====================
  const GAUGES = {
    jar_plant:    { id: "jar_plant",    district: "jardins",    res: "plant",    capacity: 4, ...mkHex(490,  1055, SAT_R) },
    geo_animal:   { id: "geo_animal",   district: "geo",        res: "animal",   capacity: 4, ...mkHex(1101, 1055, SAT_R) },
    xen_xeno:     { id: "xen_xeno",     district: "xenologie",  res: "xeno",     capacity: 4, ...mkHex(1712, 1055, SAT_R) },
    ext_strati:   { id: "ext_strati",   district: "extracteur", res: "strati",   capacity: 3, ...mkHex(2321, 1057, 78) },
    aca_artefact: { id: "aca_artefact", district: "academie",   res: "artefact", capacity: 2, ...mkHex(2017, 526,  SAT_R) }
  };

  const WAREHOUSES = {
    ate_wh: {
      id: "ate_wh", district: "ateliers",
      cols: [
        { res: "researcher", capacity: 3 },
        { res: "diplo",      capacity: 3 },
        { res: "knowledge",  capacity: 3 }
      ],
      ...mkHex(795, 526, SAT_R)
    }
  };

  // ==================== 19-CELL RADAR (FACE B -> EXTRACTEUR) ====================
  const RADAR_CENTER = { x: 2651, y: 903, outerR: 134 };

  function buildRadarCells() {
    const cx = RADAR_CENTER.x;
    const cy = RADAR_CENTER.y;
    const cells = [];

    cells.push({
      id: "r0", ring: 0, idx: 0, x: cx, y: cy, r: 23,
      cost: { energy: 1 }, gain: { artefact: 1, matter: 1 }, loreId: 350,
      startOpen: false, neighbors: ["r1_0", "r1_1", "r1_2", "r1_3", "r1_4", "r1_5"]
    });

    const r1Specs = [
      { gain: { matter: 1 }, loreId: 94 },
      { gain: { knowledge: 1 }, cost: { energy: 1 }, loreId: 393 },
      { gain: { strati: 1 }, loreId: 119 },
      { gain: { matter: 1 }, cost: { energy: 1 }, loreId: 395 },
      { gain: { knowledge: 1 }, loreId: 350 },
      { gain: { strati: 1, energy: 1 }, loreId: 447 }
    ];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const spec = r1Specs[i];
      cells.push({
        id: `r1_${i}`, ring: 1, idx: i,
        x: Math.round(cx + Math.cos(a) * 60),
        y: Math.round(cy + Math.sin(a) * 60),
        r: 19, cost: spec.cost || null, gain: spec.gain, loreId: spec.loreId || null,
        startOpen: false,
        neighbors: ["r0", `r1_${(i + 5) % 6}`, `r1_${(i + 1) % 6}`, `r2_${i * 2}`, `r2_${(i * 2 + 1) % 12}`, `r2_${(i * 2 + 11) % 12}`]
      });
    }

    const r2Specs = [
      { gain: { strati: 1 }, startOpen: true },
      { gain: { energy: 1 }, loreId: 115 },
      { gain: { matter: 1 }, loreId: 257 },
      { gain: { plant: 1 }, loreId: 288 },
      { gain: { strati: 1 }, loreId: 2 },
      { gain: { knowledge: 1 }, loreId: 261 },
      { gain: { matter: 1 }, startOpen: true },
      { gain: { diplo: 1 }, loreId: 99 },
      { gain: { xeno: 1 }, loreId: 392 },
      { gain: { plant: 1 }, loreId: 78 },
      { gain: { animal: 1 }, loreId: 379 },
      { gain: { energy: 1, strati: 1 }, loreId: 445 }
    ];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 - Math.PI / 2;
      const spec = r2Specs[i];
      const r1A = Math.floor(i / 2);
      const r1B = i % 2 === 1 ? (r1A + 1) % 6 : null;
      const nbrs = [`r2_${(i + 11) % 12}`, `r2_${(i + 1) % 12}`, `r1_${r1A}`];
      if (r1B !== null) nbrs.push(`r1_${r1B}`);
      cells.push({
        id: `r2_${i}`, ring: 2, idx: i,
        x: Math.round(cx + Math.cos(a) * 113),
        y: Math.round(cy + Math.sin(a) * 113),
        r: 16.5, cost: null, gain: spec.gain, loreId: spec.loreId || null,
        startOpen: Boolean(spec.startOpen), neighbors: nbrs
      });
    }

    return cells;
  }

  const RADAR_CELLS = buildRadarCells();

  // ==================== 12 STATION RESERVES (3 unlocked + 9 locked) ====================
  const RESERVES = [
    { id: "res_matter",       res: "matter",     capacity: 6, unlockedStart: true,  startFilled: 1 },
    { id: "res_researcher",   res: "researcher", capacity: 6, unlockedStart: true,  startFilled: 3 },
    { id: "res_energy",       res: "energy",     capacity: 6, unlockedStart: true,  startFilled: 1 },
    { id: "res_plant",        res: "plant",      capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_animal",       res: "animal",     capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_knowledge",    res: "knowledge",  capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_diplo",        res: "diplo",      capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_strati",       res: "strati",     capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_xeno",         res: "xeno",       capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_artefact",     res: "artefact",   capacity: 4, unlockedStart: false, startFilled: 0 },
    { id: "res_matter_2",     res: "matter",     capacity: 6, unlockedStart: false, startFilled: 0 },
    { id: "res_researcher_2", res: "researcher", capacity: 6, unlockedStart: false, startFilled: 0 }
  ];

  // ==================== 9 DEVELOPMENTS (Balanced 33-resource curve; Artefact sinks on Tier 3!) ====================
  const DEVELOPMENTS = [
    { id: "irr_1", group: "irrigation", tier: 1, cost: { energy: 1, plant: 2 },                iphGain: 1, vp: 1 },
    { id: "irr_2", group: "irrigation", tier: 2, cost: { researcher: 2, energy: 1, plant: 1 }, iphGain: 1, vp: 1 },
    { id: "irr_3", group: "irrigation", tier: 3, cost: { plant: 2, diplo: 2 },                 iphGain: 1, vp: 2 },
    { id: "mat_1", group: "matiere",    tier: 1, cost: { matter: 1, energy: 2 },               iphGain: 1, vp: 1 },
    { id: "mat_2", group: "matiere",    tier: 2, cost: { knowledge: 2, researcher: 2 },        iphGain: 1, vp: 1 },
    { id: "mat_3", group: "matiere",    tier: 3, cost: { strati: 2, diplo: 1, artefact: 1 },   iphGain: 1, vp: 2 },
    { id: "sym_1", group: "symbiose",   tier: 1, cost: { animal: 2, plant: 1 },                iphGain: 1, vp: 1 },
    { id: "sym_2", group: "symbiose",   tier: 2, cost: { xeno: 2, knowledge: 1, energy: 1 },   iphGain: 1, vp: 1 },
    { id: "sym_3", group: "symbiose",   tier: 3, cost: { xeno: 2, animal: 1, artefact: 1 },    iphGain: 1, vp: 2 }
  ];

  // ==================== A–P CARTOGRAPHY GRID (sssa.pdf Page 3: M–P / I–L / E–H / A–D) ====================
  const MAP_ZONES = [
    // Row 0 (Face B top)
    { code: "M", row: 0, col: 0, sector: "B", districtId: "spatioport", cardIds: ["spa_serre", "spa_zoo"], label: "Serre & Zoo" },
    { code: "N", row: 0, col: 1, sector: "B", districtId: "spatioport", cardIds: ["spa_marche"], label: "Marché & Flux" },
    { code: "O", row: 0, col: 2, sector: "B", districtId: "academie", cardIds: ["aca_culte", "aca_guilde"], label: "Culte & Guilde" },
    { code: "P", row: 0, col: 3, sector: "B", districtId: "academie", cardIds: ["aca_root"], label: "Incantation Root" },
    // Row 1 (Face B bottom)
    { code: "I", row: 1, col: 0, sector: "B", districtId: "xenologie", cardIds: ["xen_spongieux", "xen_entites"], label: "Spongieux" },
    { code: "J", row: 1, col: 1, sector: "B", districtId: "xenologie", cardIds: ["xen_biblio"], label: "Café & Piscine" },
    { code: "K", row: 1, col: 2, sector: "B", districtId: "extracteur", cardIds: ["ext_turbine", "ext_sonde"], label: "Turbine & Sonde" },
    { code: "L", row: 1, col: 3, sector: "B", districtId: "extracteur", cardIds: [], focusPoint: { x: 2651, y: 903 }, label: "Radar 19 Poches" },
    // Row 2 (Face A top)
    { code: "E", row: 2, col: 0, sector: "A", districtId: "labo", cardIds: ["lab_foyer", "lab_relais"], label: "Foyer & Relais" },
    { code: "F", row: 2, col: 1, sector: "A", districtId: "labo", cardIds: ["lab_piege"], label: "Piège à Vent" },
    { code: "G", row: 2, col: 2, sector: "A", districtId: "ateliers", cardIds: ["ate_foire", "ate_astro"], label: "Ambassade & Astro" },
    { code: "H", row: 2, col: 3, sector: "A", districtId: "ateliers", cardIds: ["ate_cristal"], label: "Atelier Cristal" },
    // Row 3 (Face A bottom)
    { code: "A", row: 3, col: 0, sector: "A", districtId: "jardins", cardIds: ["jar_flore", "jar_couveuse"], label: "Flore & Couveuse" },
    { code: "B", row: 3, col: 1, sector: "A", districtId: "jardins", cardIds: ["jar_bosquet"], label: "Bosquet Chantant" },
    { code: "C", row: 3, col: 2, sector: "A", districtId: "geo", cardIds: ["geo_tiges", "geo_faune"], label: "Tiges & Faune" },
    { code: "D", row: 3, col: 3, sector: "A", districtId: "geo", cardIds: ["geo_tribus"], label: "Tribus Mobilis" }
  ];

  global.SSSA_V7_DATA = {
    WORLD,
    DISTRICTS,
    CARDS,
    LINKS,
    GAUGES,
    WAREHOUSES,
    RADAR_CENTER,
    RADAR_CELLS,
    RESERVES,
    DEVELOPMENTS,
    DIFFICULTIES,
    MAP_ZONES,
    ASSISTANT_INTRO: LORE_DB.ASSISTANT_INTRO,
    WORLD_LORE: LORE_DB.WORLD_LORE || {},
    DISTRICT_FLAVOR: LORE_DB.DISTRICT_FLAVOR || {},
    CARD_FLAVOR: LORE_DB.CARD_FLAVOR || {},
    DEV_FLAVOR: LORE_DB.DEV_FLAVOR || {},
    LINK_FLAVOR: LORE_DB.LINK_FLAVOR || {},
    CLUES: LORE_DB.CLUES,
    PROGRESS: LORE_DB.PROGRESS,
    LORE: LORE_DB.LORE,
    STUDY_TABLE: LORE_DB.STUDY_TABLE,
    CHALLENGES: LORE_DB.CHALLENGES
  };
})(window);
