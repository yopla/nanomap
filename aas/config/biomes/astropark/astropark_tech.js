// Table d'éléments-recettes servant d'arbre technologique pour AstroPark
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});

  const FALLBACK_ELEMENTS = [
    { id: "parc_stand_frites", name: "Stand Cosmo-Frites", level: 1, icon: "🍟", color: "#ff9f1c", description: "Kiosque fumant de frites météoriques salées à la poussière d'étoiles.", recipe: [], tags: ["astropark", "craft"], park: { category: "boutique", size: "S", cost: 40, radius: 36, income: 12, capacity: 4, need: "food", appeal: 1.1, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_manege_etoile", name: "Carrousel Stellaire", level: 1, icon: "🎠", color: "#ff5c8a", description: "Manège rotatif à chevaux comètes lumineux.", recipe: [], tags: ["astropark", "craft"], park: { category: "attraction", size: "M", cost: 55, radius: 52, income: 16, capacity: 5, need: "fun", appeal: 1.3, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_cabine_soin", name: "Cabine Infirmerie", level: 1, icon: "🏥", color: "#4cc9f0", description: "Dispensaire de secours inspiré de Theme Hospital.", recipe: [], tags: ["astropark", "craft"], park: { category: "soin", size: "S", cost: 50, radius: 38, income: 15, capacity: 3, need: "health", appeal: 1.1, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_atelier_bois", name: "Atelier des Colons", level: 1, icon: "🪵", color: "#d4a373", description: "Scierie et bancs d'artisanat à la Settlers : revenu continu et coin repos.", recipe: [], tags: ["astropark", "craft"], park: { category: "infra", size: "S", cost: 45, radius: 44, income: 10, capacity: 3, need: "rest", appeal: 1.0, passiveIncome: 3, auraBonus: 0 } },

    { id: "parc_bistrot_neon", name: "Bistrot Néon", level: 2, icon: "🍔", color: "#f72585", description: "Diner rétro-galactique néon où l'on déguste des astro-burgers.", recipe: ["parc_stand_frites", "parc_manege_etoile"], tags: ["astropark", "craft"], park: { category: "boutique", size: "M", cost: 90, radius: 54, income: 24, capacity: 5, need: "food", appeal: 1.5, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_bar_vitamines", name: "Bar à Élixirs", level: 2, icon: "🧪", color: "#48cae4", description: "Comptoir d'élixirs vitaminés et smoothies curatifs.", recipe: ["parc_stand_frites", "parc_cabine_soin"], tags: ["astropark", "craft"], park: { category: "soin", size: "S", cost: 95, radius: 40, income: 26, capacity: 4, need: "health", appeal: 1.4, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_moulin_vent", name: "Moulin à Énergie", level: 2, icon: "⚙️", color: "#e9c46a", description: "Moulin civique Settlers/SimCity : revenu passif et +15% de synergie.", recipe: ["parc_stand_frites", "parc_atelier_bois"], tags: ["astropark", "craft"], park: { category: "infra", size: "M", cost: 85, radius: 50, income: 20, capacity: 3, need: "rest", appeal: 1.3, passiveIncome: 6, auraBonus: 0.15 } },
    { id: "parc_salle_gonflette", name: "Clinique Tête-Enflée", level: 2, icon: "🎈", color: "#ff6b6b", description: "Clinique culte à la Theme Hospital équipée d'un dégonfleur à vapeur.", recipe: ["parc_manege_etoile", "parc_cabine_soin"], tags: ["astropark", "craft"], park: { category: "soin", size: "M", cost: 110, radius: 56, income: 30, capacity: 4, need: "health", appeal: 1.6, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_grande_roue", name: "Grande Roue Orbitale", level: 2, icon: "🎡", color: "#ffb703", description: "Roue panoramique à nacelles multicolores.", recipe: ["parc_manege_etoile", "parc_atelier_bois"], tags: ["astropark", "craft"], park: { category: "attraction", size: "L", cost: 120, radius: 74, income: 34, capacity: 7, need: "fun", appeal: 1.9, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_fontaine_zen", name: "Thermes & Fontaine", level: 2, icon: "⛲", color: "#38e0d1", description: "Bassin thermal relaxant offrant +15% de bonus d'aura autour de lui.", recipe: ["parc_cabine_soin", "parc_atelier_bois"], tags: ["astropark", "craft"], park: { category: "infra", size: "M", cost: 100, radius: 54, income: 24, capacity: 5, need: "rest", appeal: 1.6, passiveIncome: 0, auraBonus: 0.15 } },

    { id: "parc_montagne_russe", name: "Grand Huit Comète", level: 3, icon: "🎢", color: "#ff4d6d", description: "Circuit de montagnes russes à boucles rapides très lucratif.", recipe: ["parc_grande_roue", "parc_moulin_vent"], tags: ["astropark", "craft"], park: { category: "attraction", size: "L", cost: 210, radius: 86, income: 56, capacity: 8, need: "fun", appeal: 2.5, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_palais_glaces", name: "Palais des Glaces Holo", level: 3, icon: "🍦", color: "#a8dadc", description: "Glacier cristallin servant des sorbets à l'azote liquide.", recipe: ["parc_bistrot_neon", "parc_fontaine_zen"], tags: ["astropark", "craft"], park: { category: "boutique", size: "M", cost: 180, radius: 58, income: 46, capacity: 6, need: "food", appeal: 2.1, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_labo_genie", name: "Labo Rayons-X Laser", level: 3, icon: "🔬", color: "#72efdd", description: "Centre de diagnostic laser dernier cri.", recipe: ["parc_bar_vitamines", "parc_salle_gonflette"], tags: ["astropark", "craft"], park: { category: "soin", size: "M", cost: 220, radius: 62, income: 58, capacity: 5, need: "health", appeal: 2.2, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_centrale_solaire", name: "Centrale Solaire Civique", level: 3, icon: "⚡", color: "#ffd166", description: "Grille photovoltaïque SimCity : revenu passif et +30% de synergie.", recipe: ["parc_moulin_vent", "parc_fontaine_zen"], tags: ["astropark", "craft"], park: { category: "infra", size: "L", cost: 195, radius: 72, income: 42, capacity: 4, need: "rest", appeal: 2.0, passiveIncome: 14, auraBonus: 0.30 } },
    { id: "parc_marche_colons", name: "Halle du Marché", level: 3, icon: "🏪", color: "#f4a261", description: "Grand marché animé des colons mêlant étals et taxes commerciales.", recipe: ["parc_bistrot_neon", "parc_atelier_bois"], tags: ["astropark", "craft"], park: { category: "boutique", size: "L", cost: 170, radius: 66, income: 44, capacity: 6, need: "food", appeal: 2.0, passiveIncome: 8, auraBonus: 0 } },
    { id: "parc_chateau_fantome", name: "Manoir Hanté Cosmique", level: 3, icon: "👻", color: "#b5179e", description: "Train fantôme gothique peuplé de spectres holographiques.", recipe: ["parc_grande_roue", "parc_salle_gonflette"], tags: ["astropark", "craft"], park: { category: "attraction", size: "L", cost: 230, radius: 78, income: 62, capacity: 7, need: "fun", appeal: 2.6, passiveIncome: 0, auraBonus: 0 } },

    { id: "parc_hyper_coaster", name: "Hyper-Coaster Galactique", level: 4, icon: "🚀", color: "#ff006e", description: "Merveille à propulsion magnétique à travers des anneaux orbitaux.", recipe: ["parc_montagne_russe", "parc_centrale_solaire"], tags: ["astropark", "craft"], park: { category: "merveille", size: "XL", cost: 360, radius: 108, income: 95, capacity: 10, need: "wonder", appeal: 3.5, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_hopital_futur", name: "Méga-Clinique Quantique", level: 4, icon: "🩺", color: "#00f5d4", description: "Merveille médicale de pointe régénérant toute une foule.", recipe: ["parc_labo_genie", "parc_centrale_solaire"], tags: ["astropark", "craft"], park: { category: "merveille", size: "XL", cost: 350, radius: 94, income: 90, capacity: 8, need: "health", appeal: 3.3, passiveIncome: 0, auraBonus: 0 } },
    { id: "parc_cite_doree", name: "Citadelle des Bâtisseurs", level: 4, icon: "🏰", color: "#ffbe0b", description: "Merveille civique Settlers/SimCity : 22 🪙 passifs et +25% d'aura.", recipe: ["parc_marche_colons", "parc_palais_glaces"], tags: ["astropark", "craft"], park: { category: "merveille", size: "XL", cost: 340, radius: 100, income: 88, capacity: 9, need: "wonder", appeal: 3.4, passiveIncome: 22, auraBonus: 0.25 } },
    { id: "parc_tour_astrale", name: "Tour Panoramique Suprême", level: 4, icon: "🗼", color: "#8338ec", description: "Phare cosmique rotatif visible à des kilomètres et jackpot assuré.", recipe: ["parc_chateau_fantome", "parc_montagne_russe"], tags: ["astropark", "craft"], park: { category: "merveille", size: "XL", cost: 420, radius: 90, income: 115, capacity: 12, need: "wonder", appeal: 4.0, passiveIncome: 0, auraBonus: 0 } }
  ];

  const CATEGORY_LABELS = {
    all: "Tout",
    attraction: "Attractions",
    boutique: "Boutiques",
    soin: "Soins",
    infra: "Énergie",
    merveille: "Merveilles",
  };

  const NEED_LABELS = {
    fun: "Divertissement",
    food: "Restauration",
    health: "Santé",
    rest: "Détente",
    wonder: "Émerveillement",
  };

  let structures = [];
  let byId = new Map();
  const customById = new Map();
  let tableLoaded = false;
  let loadPromise = null;

  function makeMiniGameStructId(gameKey) {
    const k = String(gameKey || "").trim();
    return k ? `minigd:${k}` : "";
  }

  function registerMiniGameStructure(game) {
    if (!game || typeof game !== "object") return null;
    const gameKey = String(game.gameKey || game.minigamePath || "").trim();
    if (!gameKey) return null;
    const id = makeMiniGameStructId(gameKey);
    const skin = game.skin && typeof game.skin === "object" ? Object.assign({}, game.skin) : null;
    const def = {
      id,
      isMiniGame: true,
      gameKey,
      minigamePath: String(game.minigamePath || "").trim(),
      showSummaryOnStart: Boolean(game.showSummaryOnStart),
      displayMode: String(game.displayMode || ""),
      skin,
      name: String(game.name || game.minigamePath || "Mini-jeu"),
      level: 2,
      icon: String(game.icon || "🕹️"),
      color: (skin && skin.tint) ? String(skin.tint) : "#38f2d4",
      description: "Attraction MiniGD importée depuis l'Esplanade.",
      recipe: [],
      tags: ["astropark", "minigd"],
      category: "attraction",
      size: "M",
      cost: 60,
      radius: 56,
      income: 22,
      capacity: 5,
      need: "fun",
      appeal: 1.8,
      passiveIncome: 0,
      auraBonus: 0,
    };
    customById.set(id, def);
    return def;
  }

  function normalizeElement(raw) {
    const level = Math.max(1, Math.min(4, Math.floor(Number(raw.level) || 1)));
    const p = (raw && raw.park && typeof raw.park === "object") ? raw.park : {};
    const recipe = Array.isArray(raw.recipe) ? raw.recipe.map((r) => String(r || "").trim()).filter(Boolean) : [];
    const defaultCost = level === 1 ? 50 : (level === 2 ? 100 : (level === 3 ? 200 : 350));
    const defaultIncome = level === 1 ? 14 : (level === 2 ? 28 : (level === 3 ? 52 : 95));
    const defaultRadius = level === 1 ? 48 : (level === 2 ? 54 : (level === 3 ? 62 : 76));
    const radius = Math.max(28, Number(p.radius ?? defaultRadius));
    const size = String(p.size || (radius <= 44 ? "S" : (radius <= 62 ? "M" : (radius <= 86 ? "L" : "XL"))));
    return {
      id: String(raw.id || "").trim(),
      name: String(raw.name || raw.id || "Structure"),
      level,
      icon: String(raw.icon || "🎡"),
      color: String(raw.color || "#ffb703"),
      description: String(raw.description || ""),
      recipe,
      tags: Array.isArray(raw.tags) ? raw.tags.slice() : ["astropark"],
      category: String(p.category || (level >= 4 ? "merveille" : "attraction")),
      size,
      cost: Math.max(1, Number(p.cost ?? defaultCost)),
      radius,
      income: Math.max(1, Number(p.income ?? defaultIncome)),
      capacity: Math.max(1, Math.floor(Number(p.capacity ?? (3 + level * 2)))),
      need: String(p.need || "fun"),
      appeal: Math.max(0.5, Number(p.appeal ?? (1 + level * 0.5))),
      passiveIncome: Math.max(0, Number(p.passiveIncome ?? 0)),
      auraBonus: Math.max(0, Number(p.auraBonus ?? 0)),
    };
  }

  function applyElementsList(rawList) {
    const list = Array.isArray(rawList) && rawList.length > 0 ? rawList : FALLBACK_ELEMENTS;
    structures = list.map(normalizeElement).filter((s) => Boolean(s.id));
    byId = new Map();
    for (const s of structures) byId.set(s.id, s);
  }

  applyElementsList(FALLBACK_ELEMENTS);

  async function loadTechTable(assetBase = "") {
    if (tableLoaded) return structures;
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      try {
        const base = String(assetBase || "");
        const isHttp = typeof window !== "undefined" && (window.location.protocol === "http:" || window.location.protocol === "https:");
        const url = `${base}config/elements/astropark_tech.json` + (isHttp ? `?_ts=${Date.now()}` : "");
        const resp = await fetch(url, { cache: "no-store" });
        if (resp.ok) {
          const data = await resp.json();
          if (data && Array.isArray(data.elements) && data.elements.length > 0) {
            applyElementsList(data.elements);
          }
        }
      } catch (_err) {
        // Fallback embarqué déjà actif
      } finally {
        tableLoaded = true;
      }
      return structures;
    })();
    return loadPromise;
  }

  function createInitialTechState() {
    const builtIds = new Set();
    const builtCounts = {};
    const unlockedIds = new Set();
    const newlyUnlockedIds = new Set();
    for (const s of structures) {
      if (s.recipe.length === 0) unlockedIds.add(s.id);
    }
    return { builtIds, builtCounts, unlockedIds, newlyUnlockedIds };
  }

  function recomputeUnlocks(techState, markNew = true) {
    const newlyUnlocked = [];
    for (const s of structures) {
      if (techState.unlockedIds.has(s.id)) continue;
      if (s.recipe.length === 0) {
        techState.unlockedIds.add(s.id);
        continue;
      }
      const allMet = s.recipe.every((reqId) => techState.builtIds.has(reqId));
      if (allMet) {
        techState.unlockedIds.add(s.id);
        if (markNew) techState.newlyUnlockedIds.add(s.id);
        newlyUnlocked.push(s);
      }
    }
    return newlyUnlocked;
  }

  function recordStructureBuilt(techState, structId) {
    const id = String(structId || "").trim();
    if (!id) return { newlyUnlocked: [] };
    const isCustom = customById.has(id) && !byId.has(id);
    techState.builtCounts[id] = (techState.builtCounts[id] || 0) + 1;
    if (isCustom) {
      return { newlyUnlocked: [] };
    }
    techState.builtIds.add(id);
    techState.newlyUnlockedIds.delete(id);
    const newlyUnlocked = recomputeUnlocks(techState, true);
    return { newlyUnlocked };
  }

  function getUnlockProgress(techState, structId) {
    const s = byId.get(structId);
    if (!s) return { unlocked: false, built: false, reqs: [], missing: [] };
    const reqs = s.recipe.map((reqId) => ({
      id: reqId,
      el: byId.get(reqId) || { id: reqId, name: reqId, icon: "❓" },
      done: techState.builtIds.has(reqId),
    }));
    const missing = reqs.filter((r) => !r.done).map((r) => r.el);
    return {
      unlocked: techState.unlockedIds.has(s.id),
      built: techState.builtIds.has(s.id),
      reqs,
      missing,
    };
  }

  function getRecipesUsing(structId) {
    return structures.filter((s) => s.recipe.includes(structId));
  }

  // Synthèse audio WebAudio légère pour construction, déblocage techno et caisse
  let audioCtx = null;
  function ensureAudio() {
    if (typeof window === "undefined") return null;
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isSfxMuted === "function") {
        if (ha.isSfxMuted()) return null;
      } else {
        const rs = localStorage.getItem("assemblage_sfx_muted");
        if (rs === "1" || (rs === null && localStorage.getItem("assemblage_audio_muted") === "1")) return null;
      }
    } catch (_e) {}
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (_e) { return null; }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, delay, dur, type = "sine", vol = 0.08) {
    const ac = ensureAudio();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + Math.max(0.03, dur) + 0.01);
  }

  function playSound(kind) {
    if (kind === "build") {
      tone(220, 0, 0.09, "triangle", 0.11);
      tone(330, 0.05, 0.11, "triangle", 0.11);
      tone(440, 0.10, 0.14, "sine", 0.10);
    } else if (kind === "unlock") {
      tone(523.25, 0.00, 0.12, "triangle", 0.11);
      tone(659.25, 0.09, 0.12, "triangle", 0.11);
      tone(783.99, 0.18, 0.14, "triangle", 0.11);
      tone(1046.5, 0.27, 0.28, "sine", 0.12);
    } else if (kind === "coin") {
      tone(987.77, 0, 0.06, "sine", 0.045);
      tone(1318.51, 0.05, 0.10, "sine", 0.045);
    } else if (kind === "demolish") {
      tone(240, 0, 0.08, "sawtooth", 0.07);
      tone(150, 0.06, 0.12, "triangle", 0.08);
    } else if (kind === "error") {
      tone(170, 0, 0.12, "sawtooth", 0.06);
    } else {
      tone(580, 0, 0.05, "sine", 0.05);
    }
  }

  A.tech = {
    CATEGORY_LABELS,
    NEED_LABELS,
    loadTechTable,
    getStructures: () => structures,
    getStructureById: (id) => byId.get(id) || customById.get(id) || null,
    makeMiniGameStructId,
    registerMiniGameStructure,
    getRecipesUsing,
    createInitialTechState,
    recomputeUnlocks,
    recordStructureBuilt,
    getUnlockProgress,
    playSound,
  };
})();
