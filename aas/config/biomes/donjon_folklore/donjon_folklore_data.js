// Données de l'Abri Souterrain : 12 modules, table des 26 éléments & audio
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});

  const FALLBACK_ELEMENTS = [
    { id: "df_pierre", name: "Pierre Brute", level: 1, icon: "🪨", color: "#94a3b8", description: "Blocs de granit brut extraits en creusant les galeries de l'abri.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 4 } },
    { id: "df_racine", name: "Bois Racinaire", level: 1, icon: "🪵", color: "#b88454", description: "Racines souterraines résistantes récupérées sous les cendres pour l'étayage.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 5 } },
    { id: "df_minerai_fer", name: "Minerai de Fer", level: 1, icon: "⛓️", color: "#cbd5e1", description: "Filon métallifère extrait des parois rocheuses pour la Fonderie de Blindage.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 7 } },
    { id: "df_pepite_or", name: "Pépite & Alliage", level: 1, icon: "🪙", color: "#fbbf24", description: "Or natif et métaux conducteurs précieux arrachés aux filons profonds.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 14 } },
    { id: "df_champignon", name: "Spore & Champignon", level: 1, icon: "🍄", color: "#f472b6", description: "Champignon bioluminescent cultivé dans la Serre Hydro-Fongique.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 6 } },
    { id: "df_eclat_mana", name: "Éclat d'Éther", level: 1, icon: "💎", color: "#c084fc", description: "Cristal d'éther vibrant d'énergie techno-magique, base des circuits runiques.", recipe: [], tags: ["donjon_folklore", "ressource"], dungeon: { role: "raw", room: "", workTime: 1.0, goldValue: 16 } },

    { id: "df_pierre_taillee", name: "Dalle de Renfort", level: 2, icon: "🧱", color: "#cbd5e1", description: "Blocs de béton-granit équarris à l'Atelier d'Étayage pour sécuriser les galeries.", recipe: ["df_pierre", "df_pierre"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "scierie", workTime: 3.2, goldValue: 14 } },
    { id: "df_planches", name: "Poutre d'Étayage", level: 2, icon: "🪚", color: "#d97706", description: "Poutres renforcées débitées à partir de bois racinaire sur cale de pierre.", recipe: ["df_racine", "df_pierre"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "scierie", workTime: 3.0, goldValue: 15 } },
    { id: "df_lingot_fer", name: "Plaque de Blindage", level: 2, icon: "🔩", color: "#94a3b8", description: "Minerai fondu à la Fonderie de Blindage puis laminé en plaque d'acier.", recipe: ["df_minerai_fer", "df_racine"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "fonderie", workTime: 3.6, goldValue: 20 } },
    { id: "df_piece_or", name: "Jeton de l'Abri", level: 2, icon: "💰", color: "#facc15", description: "Jeton d'échange et de rationnement frappé pour l'Entrepôt de Ressources.", recipe: ["df_pepite_or", "df_minerai_fer"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "tresor", workTime: 3.4, goldValue: 34 } },
    { id: "df_festin_fongique", name: "Ration Fongique", level: 2, icon: "🍲", color: "#fb7185", description: "Bouillon nutritif de champignons purifiés mijotés à la Serre Hydro-Fongique.", recipe: ["df_champignon", "df_racine"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "couvoir", workTime: 2.8, goldValue: 18 } },
    { id: "df_charme_bois", name: "Couchette Pressurisée", level: 2, icon: "🛏️", color: "#a78bfa", description: "Couchette isolée thermiquement offrant un repos sûr dans les Dortoirs & Docks.", recipe: ["df_racine", "df_racine"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "antre", workTime: 3.0, goldValue: 16 } },
    { id: "df_encre_runique", name: "Circuit Runique", level: 2, icon: "🖋️", color: "#818cf8", description: "Encre conductrice mêlant spores bioluminescentes et poussière d'éther.", recipe: ["df_eclat_mana", "df_champignon"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "bibliotheque", workTime: 3.5, goldValue: 28 } },
    { id: "df_cristal_taille", name: "Cristal d'Éther Pur", level: 2, icon: "🔮", color: "#38bdf8", description: "Gemme d'éther taillée et stabilisée à la Distillerie d'Éther.", recipe: ["df_eclat_mana", "df_pierre"], tags: ["donjon_folklore", "craft"], dungeon: { role: "refined", room: "alchimie", workTime: 3.6, goldValue: 28 } },

    { id: "df_arme_forgee", name: "Arme de Sas", level: 3, icon: "⚔️", color: "#f87171", description: "Équipement défensif en acier blindé monté sur composite pour repousser les pillards.", recipe: ["df_lingot_fer", "df_planches"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "fonderie", workTime: 4.4, goldValue: 48 } },
    { id: "df_grimoire", name: "Archive d'Avant-Chute", level: 3, icon: "📜", color: "#c084fc", description: "Manuel technique gravé à l'encre runique préservant le savoir d'avant l'apocalypse.", recipe: ["df_encre_runique", "df_planches"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "bibliotheque", workTime: 4.6, goldValue: 55 } },
    { id: "df_elixir_folklore", name: "Sérum Antiradiation", level: 3, icon: "🧪", color: "#34d399", description: "Sérum décontaminant distillé à travers un cristal d'éther pur.", recipe: ["df_festin_fongique", "df_cristal_taille"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "alchimie", workTime: 4.5, goldValue: 58 } },
    { id: "df_coffre_royal", name: "Caisse Blindée de Réserves", level: 3, icon: "📦", color: "#fbbf24", description: "Conteneur scellé de dalles et d'acier protégeant les réserves vitales de l'abri.", recipe: ["df_piece_or", "df_pierre_taillee"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "tresor", workTime: 4.2, goldValue: 72 } },
    { id: "df_bain_thermal", name: "Vapeur Décontaminante", level: 3, icon: "♨️", color: "#2dd4bf", description: "Bain de vapeur purifiée qui élimine les cendres et restaure l'énergie des survivants.", recipe: ["df_charme_bois", "df_cristal_taille"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "thermes", workTime: 4.0, goldValue: 54 } },
    { id: "df_mecanisme", name: "Filtre & Module Méca", level: 3, icon: "⚙️", color: "#eab308", description: "Ensemble de filtres à air et engrenages de précision pour l'Atelier de Récupération.", recipe: ["df_lingot_fer", "df_pierre_taillee"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "atelier", workTime: 4.4, goldValue: 50 } },
    { id: "df_talisman", name: "Balise Runique de Sas", level: 3, icon: "🧿", color: "#60a5fa", description: "Émetteur gravé au circuit runique qui stabilise les boucliers du Cœur Réacteur.", recipe: ["df_piece_or", "df_encre_runique"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "sanctuaire", workTime: 4.8, goldValue: 78 } },
    { id: "df_banquet_royal", name: "Festin du Réfectoire", level: 3, icon: "🍖", color: "#fb923c", description: "Grand repas chaud partagé au Réfectoire pour souder le moral des survivants.", recipe: ["df_festin_fongique", "df_piece_or"], tags: ["donjon_folklore", "craft"], dungeon: { role: "advanced", room: "taverne", workTime: 4.2, goldValue: 65 } },

    { id: "df_coeur_arcanique", name: "Noyau d'Éther Hybride", level: 4, icon: "✨", color: "#e879f9", description: "Cellule énergétique ultime combinant archives d'avant-chute et sérum d'éther.", recipe: ["df_grimoire", "df_elixir_folklore"], tags: ["donjon_folklore", "craft"], dungeon: { role: "relic", room: "sanctuaire", workTime: 6.0, goldValue: 145 } },
    { id: "df_couronne_donjon", name: "Égide du Sas Principal", level: 4, icon: "🛡️", color: "#fde047", description: "Armature blindée suprême protégeant le Poste de Protection et l'entrée de l'abri.", recipe: ["df_coffre_royal", "df_arme_forgee"], tags: ["donjon_folklore", "craft"], dungeon: { role: "relic", room: "caserne", workTime: 6.0, goldValue: 160 } },
    { id: "df_automate_runique", name: "Drone-Automate d'Éther", level: 4, icon: "🤖", color: "#38bdf8", description: "Serviteur robotique autonome propulsé par module mécanique et balise runique.", recipe: ["df_mecanisme", "df_talisman"], tags: ["donjon_folklore", "craft"], dungeon: { role: "relic", room: "atelier", workTime: 6.0, goldValue: 155 } },
    { id: "df_festin_immortel", name: "Élixir de Renaissance", level: 4, icon: "🌟", color: "#f472b6", description: "Ration de fête et soin thermal régénérant toute la communauté de l'abri.", recipe: ["df_banquet_royal", "df_bain_thermal"], tags: ["donjon_folklore", "craft"], dungeon: { role: "relic", room: "taverne", workTime: 6.0, goldValue: 150 } }
  ];

  // 12 modules d'Abri Souterrain post-apocalyptique (ids conservés pour compatibilité)
  const ROOMS = [
    {
      id: "antre",
      name: "Dortoirs & Docks",
      icon: "🛏️",
      color: "#38bdf8",
      floorColor: "#1e293b",
      trimColor: "#38bdf8",
      costGold: 20,
      costItems: { df_pierre: 1 },
      capBonus: 2,
      moraleBonus: 2,
      kingdomImpact: { armee: 0.8, peuple: 0.6 },
      attracts: ["df_etre_kobold", "df_etre_domovoi"],
      description: "Couchettes pressurisées et bornes de charge de l'abri (+2 capacité par case)."
    },
    {
      id: "couvoir",
      name: "Serre Hydro-Fongique",
      icon: "🍄",
      color: "#f472b6",
      floorColor: "#1b333d",
      trimColor: "#ec4899",
      costGold: 25,
      costItems: { df_racine: 1 },
      capBonus: 0,
      moraleBonus: 2,
      kingdomImpact: { peuple: 1.4 },
      attracts: ["df_etre_kodama", "df_etre_chaneque"],
      description: "Cultive des spores et champignons nutritifs à l'abri des pluies acides pour nourrir les survivants."
    },
    {
      id: "tresor",
      name: "Entrepôt de Ressources",
      icon: "📦",
      color: "#fbbf24",
      floorColor: "#332813",
      trimColor: "#f59e0b",
      costGold: 25,
      costItems: { df_pierre: 1 },
      capBonus: 0,
      moraleBonus: 3,
      kingdomImpact: { tresor: 1.5 },
      attracts: ["df_etre_leprechaun", "df_etre_ekeko"],
      description: "Stocke, trie et rationne les réserves vitales et les matériaux récupérés de l'abri."
    },
    {
      id: "scierie",
      name: "Atelier d'Étayage",
      icon: "🪚",
      color: "#d97706",
      floorColor: "#2e241b",
      trimColor: "#d97706",
      costGold: 30,
      costItems: { df_pierre: 1, df_racine: 1 },
      capBonus: 0,
      moraleBonus: 1,
      kingdomImpact: { peuple: 0.7, tresor: 0.7 },
      attracts: ["df_etre_korrigane", "df_etre_leshy"],
      description: "Débite poutres et dalles de renfort pour stabiliser les galeries de l'abri contre les secousses."
    },
    {
      id: "fonderie",
      name: "Fonderie de Blindage",
      icon: "🔥",
      color: "#f97316",
      floorColor: "#361e16",
      trimColor: "#ea580c",
      costGold: 40,
      costItems: { df_pierre: 2 },
      capBonus: 0,
      moraleBonus: 1,
      kingdomImpact: { armee: 1.4 },
      attracts: ["df_etre_djinn"],
      description: "Fond le minerai en plaques d'acier pour blinder les sas et l'équipement de protection."
    },
    {
      id: "atelier",
      name: "Atelier de Récupération",
      icon: "⚙️",
      color: "#eab308",
      floorColor: "#282824",
      trimColor: "#eab308",
      costGold: 45,
      costItems: { df_pierre: 1, df_racine: 1 },
      capBonus: 0,
      moraleBonus: 2,
      kingdomImpact: { savoir: 0.8, tresor: 0.7 },
      attracts: ["df_etre_anansi", "df_etre_nisse"],
      description: "Assemble filtres à air, engrenages et drones de maintenance à partir de pièces récupérées."
    },
    {
      id: "bibliotheque",
      name: "Labo Science & Magie",
      icon: "🧪",
      color: "#818cf8",
      floorColor: "#1b203d",
      trimColor: "#6366f1",
      costGold: 45,
      costItems: { df_racine: 1 },
      capBonus: 0,
      moraleBonus: 3,
      kingdomImpact: { savoir: 1.5 },
      attracts: ["df_etre_kitsune", "df_etre_simurgh"],
      description: "Préserve les archives d'avant la chute et marie science appliquée et runes d'éther."
    },
    {
      id: "alchimie",
      name: "Distillerie d'Éther",
      icon: "⚗️",
      color: "#38bdf8",
      floorColor: "#142938",
      trimColor: "#0ea5e9",
      costGold: 50,
      costItems: { df_pierre: 1 },
      capBonus: 0,
      moraleBonus: 2,
      kingdomImpact: { savoir: 1.3 },
      attracts: ["df_etre_quetzal"],
      description: "Raffine les cristaux d'éther en sérums antiradiation et élixirs techno-magiques."
    },
    {
      id: "thermes",
      name: "Station Décontamination",
      icon: "♨️",
      color: "#2dd4bf",
      floorColor: "#143033",
      trimColor: "#14b8a6",
      costGold: 45,
      costItems: { df_pierre: 2 },
      capBonus: 0,
      moraleBonus: 5,
      kingdomImpact: { peuple: 1.3 },
      attracts: ["df_etre_huldra", "df_etre_naga"],
      description: "Douches à vapeur purifiée et soins de décontamination restaurant l'énergie des survivants."
    },
    {
      id: "taverne",
      name: "Réfectoire de l'Abri",
      icon: "🍲",
      color: "#fb923c",
      floorColor: "#332219",
      trimColor: "#ea580c",
      costGold: 50,
      costItems: { df_racine: 2 },
      capBonus: 0,
      moraleBonus: 6,
      kingdomImpact: { peuple: 1.5 },
      attracts: ["df_etre_dokkaebi"],
      description: "Foyer chaleureux où les survivants partagent rations chaudes et espoir malgré le ciel gris."
    },
    {
      id: "caserne",
      name: "Poste de Protection",
      icon: "🛡️",
      color: "#f43f5e",
      floorColor: "#331923",
      trimColor: "#e11d48",
      costGold: 55,
      costItems: { df_pierre: 2 },
      capBonus: 0,
      moraleBonus: 2,
      kingdomImpact: { armee: 1.6 },
      attracts: ["df_etre_taniwha", "df_etre_bunyip"],
      description: "Poste de garde, radars et sas blindés pour protéger l'abri des pillards et tempêtes."
    },
    {
      id: "sanctuaire",
      name: "Cœur Réacteur Arcanique",
      icon: "⚛️",
      color: "#e879f9",
      floorColor: "#29183b",
      trimColor: "#c084fc",
      costGold: 70,
      costItems: { df_pierre: 2 },
      capBonus: 1,
      moraleBonus: 5,
      kingdomImpact: { savoir: 1.0, tresor: 0.8 },
      attracts: ["df_etre_qilin"],
      description: "Réacteur hybride science & magie qui alimente tout l'abri (+1 capacité par case)."
    }
  ];

  const ROOM_BY_ID = {};
  for (const r of ROOMS) ROOM_BY_ID[r.id] = r;

  let elements = [];
  let elementById = new Map();
  let tableLoaded = false;
  let loadPromise = null;

  function normalizeElement(raw) {
    const level = Math.max(1, Math.min(4, Math.floor(Number(raw.level) || 1)));
    const d = (raw && raw.dungeon && typeof raw.dungeon === "object") ? raw.dungeon : {};
    const recipe = Array.isArray(raw.recipe) ? raw.recipe.map((r) => String(r || "").trim()).filter(Boolean) : [];
    return {
      id: String(raw.id || "").trim(),
      name: String(raw.name || raw.id || "Élément"),
      level,
      icon: String(raw.icon || "🔹"),
      color: String(raw.color || "#c084fc"),
      description: String(raw.description || ""),
      recipe,
      tags: Array.isArray(raw.tags) ? raw.tags.slice() : ["donjon_folklore"],
      role: String(d.role || (level === 1 ? "raw" : (level === 2 ? "refined" : (level === 3 ? "advanced" : "relic")))),
      room: String(d.room || ""),
      workTime: Math.max(0.8, Number(d.workTime || (level * 1.4))),
      goldValue: Math.max(1, Number(d.goldValue || level * 12)),
    };
  }

  function applyElementsList(rawList) {
    const list = Array.isArray(rawList) && rawList.length > 0 ? rawList : FALLBACK_ELEMENTS;
    elements = list.map(normalizeElement).filter((e) => Boolean(e.id));
    elementById = new Map();
    for (const el of elements) elementById.set(el.id, el);
  }

  applyElementsList(FALLBACK_ELEMENTS);

  async function loadElementsTable(assetBase = "") {
    if (tableLoaded) return elements;
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      try {
        const base = String(assetBase || "");
        const isHttp = typeof window !== "undefined" && (window.location.protocol === "http:" || window.location.protocol === "https:");
        const url = `${base}config/elements/donjon_folklore.json` + (isHttp ? `?_ts=${Date.now()}` : "");
        const resp = await fetch(url, { cache: "no-store" });
        if (resp.ok) {
          const data = await resp.json();
          if (data && Array.isArray(data.elements) && data.elements.length > 0) {
            applyElementsList(data.elements);
          }
        }
      } catch (_err) {
        // Fallback embarqué actif
      } finally {
        tableLoaded = true;
      }
      return elements;
    })();
    return loadPromise;
  }

  function getRecipesForRoom(roomId) {
    return elements.filter((el) => el.recipe.length === 2 && el.room === roomId);
  }

  function getCraftableElements() {
    return elements.filter((el) => el.recipe.length === 2);
  }

  function getRawElements() {
    return elements.filter((el) => el.level === 1);
  }

  // Synthèse audio WebAudio légère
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

  function tone(freq, delay, dur, type = "sine", vol = 0.07) {
    const ac = ensureAudio();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + Math.max(0.03, dur) + 0.01);
  }

  function playSound(kind) {
    if (kind === "dig") {
      tone(140, 0, 0.05, "triangle", 0.06);
      tone(100, 0.03, 0.05, "square", 0.03);
    } else if (kind === "crumble") {
      tone(190, 0, 0.07, "triangle", 0.09);
      tone(120, 0.04, 0.12, "sawtooth", 0.05);
    } else if (kind === "build") {
      tone(240, 0, 0.08, "triangle", 0.09);
      tone(360, 0.05, 0.11, "triangle", 0.09);
    } else if (kind === "convert") {
      tone(440, 0, 0.08, "sine", 0.08);
      tone(587.3, 0.06, 0.11, "triangle", 0.08);
      tone(880, 0.12, 0.14, "sine", 0.07);
    } else if (kind === "summon") {
      tone(392, 0, 0.12, "triangle", 0.09);
      tone(523.25, 0.08, 0.14, "triangle", 0.09);
      tone(783.99, 0.16, 0.24, "sine", 0.1);
    } else if (kind === "coin") {
      tone(987.77, 0, 0.05, "sine", 0.05);
      tone(1318.51, 0.04, 0.09, "sine", 0.05);
    } else if (kind === "notif") {
      tone(659.25, 0, 0.07, "sine", 0.045);
      tone(880, 0.06, 0.11, "sine", 0.045);
    } else if (kind === "error") {
      tone(165, 0, 0.12, "sawtooth", 0.06);
    } else {
      tone(540, 0, 0.04, "sine", 0.045);
    }
  }

  DF.data = {
    ROOMS,
    ROOM_BY_ID,
    getRoomById: (id) => ROOM_BY_ID[id] || null,
    loadElementsTable,
    getElements: () => elements,
    getElementById: (id) => elementById.get(id) || null,
    getRecipesForRoom,
    getCraftableElements,
    getRawElements,
    playSound,
  };
})();
