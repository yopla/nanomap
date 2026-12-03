// Données FTL du biome Titanosaure FTL : salles, portes, systèmes, armes, drones, secteurs, ennemis, événements & audio
(function () {
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 202653;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // 8 salles interconnectées sur le dos du Titanosaure (centrées autour du Réacteur en 0,0)
  const ROOMS = [
    { id: "engines", name: "Moteurs", short: "MOT", icon: "🦿", x: -162, y: -86, w: 108, h: 86, system: "engines", color: "#fb923c", desc: "Propulseurs de pattes & saut FTL (+esquive)." },
    { id: "drones", name: "Drones", short: "DRN", icon: "🎯", x: -162, y: 0, w: 108, h: 86, system: "drones", color: "#a78bfa", desc: "Contrôle les drones ptérosaures de défense et réparation." },
    { id: "shields", name: "Boucliers", short: "BCL", icon: "🛡️", x: -54, y: -128, w: 108, h: 84, system: "shields", color: "#38bdf8", desc: "Dôme d'énergie dorsale (1 couche / 2 barres)." },
    { id: "reactor", name: "Réacteur", short: "REA", icon: "⚡", x: -54, y: -44, w: 108, h: 88, system: null, color: "#facc15", desc: "Cœur énergétique central (aucun système fragile)." },
    { id: "weapons", name: "Armes", short: "ARM", icon: "🔥", x: -54, y: 44, w: 108, h: 84, system: "weapons", color: "#f87171", desc: "Alimente l'armement jurassique." },
    { id: "oxygen", name: "Oxygène", short: "O₂", icon: "💨", x: 54, y: -86, w: 108, h: 86, system: "oxygen", color: "#34d399", desc: "Renouvelle l'air des 8 salles de la citadelle." },
    { id: "medbay", name: "Infirmerie", short: "INF", icon: "🩺", x: 54, y: 0, w: 108, h: 86, system: "medbay", color: "#4ade80", desc: "Soigne l'alien et les petits dinosaures présents." },
    { id: "pilot", name: "Pilotage", short: "PIL", icon: "🧠", x: 162, y: -44, w: 96, h: 88, system: "pilot", color: "#e879f9", desc: "Requis pour esquiver et déclencher le saut FTL." },
  ];

  const ROOM_BY_ID = {};
  for (const r of ROOMS) {
    r.cx = r.x + r.w * 0.5;
    r.cy = r.y + r.h * 0.5;
    ROOM_BY_ID[r.id] = r;
  }

  // 16 portes : 14 intérieures + 2 sas extérieurs sur les murs ouest de engines & drones
  const DOORS = [
    { id: "d_eng_drn", a: "engines", b: "drones", x: -108, y: 0, orient: "h", airlock: false, defaultOpen: true },
    { id: "d_eng_shd", a: "engines", b: "shields", x: -54, y: -65, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_eng_rea", a: "engines", b: "reactor", x: -54, y: -22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_drn_rea", a: "drones", b: "reactor", x: -54, y: 22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_drn_wpn", a: "drones", b: "weapons", x: -54, y: 65, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_shd_rea", a: "shields", b: "reactor", x: 0, y: -44, orient: "h", airlock: false, defaultOpen: true },
    { id: "d_rea_wpn", a: "reactor", b: "weapons", x: 0, y: 44, orient: "h", airlock: false, defaultOpen: true },
    { id: "d_shd_oxy", a: "shields", b: "oxygen", x: 54, y: -65, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_rea_oxy", a: "reactor", b: "oxygen", x: 54, y: -22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_rea_med", a: "reactor", b: "medbay", x: 54, y: 22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_wpn_med", a: "weapons", b: "medbay", x: 54, y: 65, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_oxy_med", a: "oxygen", b: "medbay", x: 108, y: 0, orient: "h", airlock: false, defaultOpen: true },
    { id: "d_oxy_pil", a: "oxygen", b: "pilot", x: 162, y: -22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_med_pil", a: "medbay", b: "pilot", x: 162, y: 22, orient: "v", airlock: false, defaultOpen: true },
    { id: "d_air_eng", a: "engines", b: null, x: -162, y: -43, orient: "v", airlock: true, defaultOpen: false },
    { id: "d_air_drn", a: "drones", b: null, x: -162, y: 43, orient: "v", airlock: true, defaultOpen: false },
  ];

  // Systèmes de la citadelle (6 alimentés + pilotage + réacteur)
  const SYSTEMS_CONFIG = {
    shields: { id: "shields", name: "Boucliers", icon: "🛡️", roomId: "shields", startLevel: 2, startPower: 2, maxCap: 6, upgradeCosts: [0, 0, 25, 35, 50, 70] },
    weapons: { id: "weapons", name: "Armes", icon: "🔥", roomId: "weapons", startLevel: 3, startPower: 3, maxCap: 6, upgradeCosts: [0, 0, 0, 30, 45, 65] },
    engines: { id: "engines", name: "Moteurs", icon: "🦿", roomId: "engines", startLevel: 2, startPower: 1, maxCap: 5, upgradeCosts: [0, 0, 20, 30, 45] },
    oxygen:  { id: "oxygen",  name: "Oxygène", icon: "💨", roomId: "oxygen",  startLevel: 1, startPower: 1, maxCap: 3, upgradeCosts: [0, 20, 35] },
    medbay:  { id: "medbay",  name: "Infirmerie", icon: "🩺", roomId: "medbay", startLevel: 1, startPower: 0, maxCap: 3, upgradeCosts: [0, 25, 45] },
    drones:  { id: "drones",  name: "Drones", icon: "🎯", roomId: "drones", startLevel: 2, startPower: 0, maxCap: 4, upgradeCosts: [0, 0, 30, 50] },
    pilot:   { id: "pilot",   name: "Pilotage", icon: "🧠", roomId: "pilot", startLevel: 1, startPower: 0, maxCap: 3, passive: true, upgradeCosts: [0, 20, 40] },
  };

  const POWERED_SYSTEM_IDS = ["shields", "weapons", "engines", "oxygen", "medbay", "drones"];

  // 7 armes jurassiques FTL
  const WEAPONS = [
    {
      id: "canon_magma",
      name: "Canon Magma II",
      icon: "🔥",
      kind: "laser",
      powerCost: 2,
      cooldown: 6.5,
      shots: 2,
      damage: 1,
      sysDamage: 1,
      ionDamage: 0,
      shieldPierce: false,
      fireChance: 0.18,
      breachChance: 0.05,
      missileCost: 0,
      color: "#fb923c",
      price: 42,
      desc: "Tire 2 boules de magma. Bon pour percer 1-2 boucliers.",
    },
    {
      id: "catapulte_epine",
      name: "Catapulte d'Épines",
      icon: "☄️",
      kind: "missile",
      powerCost: 1,
      cooldown: 7.8,
      shots: 1,
      damage: 2,
      sysDamage: 2,
      ionDamage: 0,
      shieldPierce: true,
      fireChance: 0.15,
      breachChance: 0.35,
      missileCost: 1,
      color: "#fde047",
      price: 38,
      desc: "Traverse les boucliers (1 Épine). 2 dégâts + 35% brèche.",
    },
    {
      id: "rayon_ion",
      name: "Rayon Ionique",
      icon: "⚡",
      kind: "ion",
      powerCost: 1,
      cooldown: 5.0,
      shots: 1,
      damage: 0,
      sysDamage: 0,
      ionDamage: 2,
      shieldPierce: false,
      fireChance: 0,
      breachChance: 0,
      missileCost: 0,
      color: "#38bdf8",
      price: 36,
      desc: "Paralyse boucliers ou systèmes ciblés pendant 8s (2 ion).",
    },
    {
      id: "laser_trifossile",
      name: "Salve Tri-Fossile",
      icon: "💥",
      kind: "laser",
      powerCost: 3,
      cooldown: 8.8,
      shots: 3,
      damage: 1,
      sysDamage: 1,
      ionDamage: 0,
      shieldPierce: false,
      fireChance: 0.12,
      breachChance: 0.1,
      missileCost: 0,
      color: "#f43f5e",
      price: 62,
      desc: "Rafale de 3 tirs plasma pour saturer les boucliers ennemis.",
    },
    {
      id: "lance_braise",
      name: "Lance-Braise",
      icon: "🌋",
      kind: "laser",
      powerCost: 2,
      cooldown: 7.4,
      shots: 1,
      damage: 1,
      sysDamage: 1,
      ionDamage: 0,
      shieldPierce: false,
      fireChance: 0.85,
      breachChance: 0,
      missileCost: 0,
      color: "#f97316",
      price: 44,
      desc: "Allume presque toujours un incendie dans la salle touchée.",
    },
    {
      id: "rayon_ambre",
      name: "Rayon d'Ambre",
      icon: "🔆",
      kind: "beam",
      powerCost: 2,
      cooldown: 8.2,
      shots: 1,
      damage: 2,
      sysDamage: 2,
      ionDamage: 0,
      shieldPierce: false,
      fireChance: 0.25,
      breachChance: 0,
      missileCost: 0,
      color: "#facc15",
      price: 54,
      desc: "Faisceau précis : 2 dégâts directs si boucliers tombés (ne rate jamais).",
    },
    {
      id: "bombe_spore",
      name: "Bombe Spore",
      icon: "🍄",
      kind: "missile",
      powerCost: 1,
      cooldown: 6.4,
      shots: 1,
      damage: 0,
      sysDamage: 2,
      crewDamage: 28,
      ionDamage: 0,
      shieldPierce: true,
      fireChance: 0.2,
      breachChance: 0,
      missileCost: 1,
      color: "#c084fc",
      price: 40,
      desc: "Traverse les boucliers (1 Épine) : blesse l'équipage ennemi & sabote.",
    },
  ];

  const WEAPON_BY_ID = {};
  for (const w of WEAPONS) WEAPON_BY_ID[w.id] = w;

  // Drones ptérosaures
  const DRONES = [
    {
      id: "drone_defense",
      name: "Ptéro-Intercepteur",
      icon: "🦅",
      powerCost: 2,
      price: 45,
      desc: "Patrouille autour du Titanosaure et abat les missiles/rochers ennemis.",
    },
    {
      id: "drone_reparateur",
      name: "Ptéro-Mécanicien",
      icon: "🔧",
      powerCost: 1,
      price: 35,
      desc: "Répare automatiquement les salles endommagées et les brèches.",
    },
  ];

  const DRONE_BY_ID = {};
  for (const d of DRONES) DRONE_BY_ID[d.id] = d;

  // 3 Secteurs jurassiques
  const SECTORS = [
    {
      index: 0,
      name: "Plaines du Crétacé",
      subtitle: "Secteur 1/3 • Piste verdoyante",
      groundA: "#1c382c",
      groundB: "#2c4c34",
      accent: "#4ade80",
      hazard: "clear",
      enemyScale: 1.0,
    },
    {
      index: 1,
      name: "Canyons d'Ambre & Brumes",
      subtitle: "Secteur 2/3 • Tempêtes fossiles",
      groundA: "#3b2c1d",
      groundB: "#543b24",
      accent: "#fbbf24",
      hazard: "amber",
      enemyScale: 1.25,
    },
    {
      index: 2,
      name: "Caldeira du Tyran",
      subtitle: "Secteur 3/3 • Bastion du Boss",
      groundA: "#2a1414",
      groundB: "#431a1a",
      accent: "#f87171",
      hazard: "volcanic",
      enemyScale: 1.5,
    },
  ];

  // 5 Archétypes d'ennemis géants + Boss final
  const ENEMY_TYPES = [
    {
      id: "carno_pirate",
      name: "Carnotaure Pirate",
      icon: "🦖",
      bodyType: "theropod",
      colorMain: "#b91c1c",
      colorBelly: "#fca5a5",
      colorAccent: "#fbbf24",
      hull: 11,
      shields: 1,
      evasion: 10,
      weapons: ["canon_magma"],
      hasBoarder: false,
      scrapMin: 22,
      scrapMax: 32,
      rooms: ["pilot", "shields", "weapons", "engines", "oxygen"],
    },
    {
      id: "stego_corsaire",
      name: "Stégo-Corsaire",
      icon: "🦕",
      bodyType: "stego",
      colorMain: "#7c3aed",
      colorBelly: "#ddd6fe",
      colorAccent: "#38bdf8",
      hull: 13,
      shields: 1,
      evasion: 12,
      weapons: ["rayon_ion", "canon_magma"],
      hasBoarder: false,
      scrapMin: 26,
      scrapMax: 36,
      rooms: ["pilot", "shields", "weapons", "engines", "medbay"],
    },
    {
      id: "spino_flibustier",
      name: "Spino-Flibustier",
      icon: "🐊",
      bodyType: "spino",
      colorMain: "#0f766e",
      colorBelly: "#99f6e4",
      colorAccent: "#f97316",
      hull: 14,
      shields: 2,
      evasion: 14,
      weapons: ["lance_braise", "catapulte_epine"],
      hasBoarder: true,
      scrapMin: 30,
      scrapMax: 42,
      rooms: ["pilot", "shields", "weapons", "engines", "drones"],
    },
    {
      id: "ankylo_forteresse",
      name: "Ankylo-Forteresse",
      icon: "🪨",
      bodyType: "ankylo",
      colorMain: "#854d0e",
      colorBelly: "#fde68a",
      colorAccent: "#f43f5e",
      hull: 18,
      shields: 2,
      evasion: 8,
      weapons: ["laser_trifossile"],
      hasBoarder: false,
      scrapMin: 34,
      scrapMax: 46,
      rooms: ["pilot", "shields", "weapons", "engines", "medbay"],
    },
    {
      id: "allo_eclaireur",
      name: "Allo-Éclaireur",
      icon: "⚡",
      bodyType: "theropod",
      colorMain: "#be123c",
      colorBelly: "#fda4af",
      colorAccent: "#38bdf8",
      hull: 12,
      shields: 1,
      evasion: 20,
      weapons: ["rayon_ion", "rayon_ambre"],
      hasBoarder: true,
      scrapMin: 28,
      scrapMax: 40,
      rooms: ["pilot", "shields", "weapons", "engines", "oxygen"],
    },
    {
      id: "boss_trex_chronos",
      name: "Méga-T-Rex Amiral Chronos",
      icon: "👑",
      isBoss: true,
      bodyType: "boss_rex",
      colorMain: "#991b1b",
      colorBelly: "#f59e0b",
      colorAccent: "#38bdf8",
      hull: 28,
      shields: 3,
      evasion: 16,
      weapons: ["laser_trifossile", "catapulte_epine", "rayon_ion"],
      hasBoarder: true,
      scrapMin: 80,
      scrapMax: 100,
      rooms: ["pilot", "shields", "weapons", "engines", "medbay", "drones"],
    },
  ];

  const ENEMY_BY_ID = {};
  for (const e of ENEMY_TYPES) ENEMY_BY_ID[e.id] = e;

  const ENEMY_ROOM_LAYOUT = {
    pilot:   { id: "pilot",   name: "Pilotage",  short: "PIL", icon: "🧠", rx: 70,  ry: -28, w: 62, h: 56 },
    shields: { id: "shields", name: "Boucliers", short: "BCL", icon: "🛡️", rx: 0,   ry: -64, w: 66, h: 52 },
    weapons: { id: "weapons", name: "Armes",     short: "ARM", icon: "🔥", rx: 0,   ry: 12,  w: 66, h: 52 },
    engines: { id: "engines", name: "Moteurs",   short: "MOT", icon: "🦿", rx: -72, ry: -28, w: 64, h: 56 },
    medbay:  { id: "medbay",  name: "Infirmerie",short: "INF", icon: "🩺", rx: -72, ry: 34,  w: 64, h: 48 },
    oxygen:  { id: "oxygen",  name: "Oxygène",   short: "O₂",  icon: "💨", rx: -72, ry: 34,  w: 64, h: 48 },
    drones:  { id: "drones",  name: "Drones",    short: "DRN", icon: "🎯", rx: -72, ry: 34,  w: 64, h: 48 },
  };

  // 14 événements narratifs FTL avec choix bleus pour les petits dinosaures ou systèmes
  const EVENTS = [
    {
      id: "ev_volcano_egg",
      title: "Nid Thermique sur la Crête",
      icon: "🥚",
      text: "Votre Titanosaure découvre un nid fumant près d'un geyser. Une capsule de survie préhistorique y est coincée sous des cendres brûlantes.",
      choices: [
        {
          label: "Envoyer Bronto-Pompier arroser les cendres",
          reqCrew: "tf_bronto_pompier",
          blue: true,
          outcome: "Bronto éteint les braises en un jet parfait ! Vous récupérez un trésor intact.",
          rewards: { scrap: 32, fuel: 2, missiles: 2 },
        },
        {
          label: "Forcer la capsule rapidement (risque de brûlure)",
          outcome: "Le Titanosaure encaisse quelques flammèches mais vous récupérez du matériel.",
          rewards: { scrap: 24, hull: -3 },
        },
        {
          label: "Contourner prudemment le geyser",
          outcome: "Vous poursuivez votre route sans dommage et ramassez quelques baies.",
          rewards: { fuel: 1 },
        },
      ],
    },
    {
      id: "ev_lost_dino",
      title: "Signal de Détresse d'un Petit Dino",
      icon: "🦕",
      text: "Un petit dinosaure isolé agite une balise FTL sur un piton rocheux menacé par des Raptors pirates.",
      choices: [
        {
          label: "Secourir le petit dinosaure et l'accueillir à bord",
          outcome: "Un nouveau compagnon grimpe le long de la queue du Titanosaure !",
          rewards: { recruitRandom: true, scrap: 12 },
        },
        {
          label: "Envoyer l'alien négocier un passage sûr (Vélo-Pilote)",
          reqCrew: "tf_velo_pilote",
          blue: true,
          outcome: "Vélo-Pilote effectue un vol plané spectaculaire : le rescapé vous rejoint avec des fossiles !",
          rewards: { recruitRandom: true, scrap: 25, fuel: 2 },
        },
        {
          label: "Récupérer uniquement les caisses abandonnées",
          outcome: "Vous embarquez des munitions et filez avant l'arrivée des pirates.",
          rewards: { missiles: 3, drones: 1, scrap: 14 },
        },
      ],
    },
    {
      id: "ev_amber_merchant",
      title: "Caravane d'Ambre Errante",
      icon: "💎",
      text: "Un marchand monté sur un Ptéranodon propose un échange de ressources rares contre vos baies-carburant ou vos fossiles.",
      choices: [
        {
          label: "Échanger 2 Baies contre 26 Fossiles & 2 Épines",
          reqResource: { key: "fuel", min: 2 },
          outcome: "Le troc est conclu sous les cris amicaux de votre équipage.",
          rewards: { fuel: -2, scrap: 26, missiles: 2 },
        },
        {
          label: "Payer 20 Fossiles pour réparer la carapace (+7 Coque)",
          reqResource: { key: "scrap", min: 20 },
          outcome: "Des ouvriers colmatent les écailles du Titanosaure avec de la résine dorée.",
          rewards: { scrap: -20, hull: 7 },
        },
        {
          label: "Échanger des données de capteurs (Stégo-Artilleur)",
          reqCrew: "tf_stego_artilleur",
          blue: true,
          outcome: "Stégo calibre leur balise : ils vous offrent carburant et pièce de drone !",
          rewards: { fuel: 3, drones: 1, scrap: 15 },
        },
      ],
    },
    {
      id: "ev_ancient_forge",
      title: "Forge Mégalithique Abandonnée",
      icon: "⚒️",
      text: "Une plateforme antique perchée sur des colonnes de basalte contient encore des générateurs compatibles avec votre citadelle.",
      choices: [
        {
          label: "Rexy-Mécano démonte le cœur auxiliaire",
          reqCrew: "tf_rexy_mecano",
          blue: true,
          outcome: "Rexy extrait proprement une bobine : +1 Puissance de Réacteur gratuite !",
          rewards: { reactorMax: 1, scrap: 18 },
        },
        {
          label: "Récupérer des plaques de blindage (+5 Coque, +18 Fossiles)",
          outcome: "L'équipage renforce le harnais dorsal du Titanosaure.",
          rewards: { hull: 5, scrap: 18 },
        },
        {
          label: "Fouiller l'armurerie (attention aux pièges)",
          outcome: "Une petite déflagration blesse la coque mais vous trouvez une arme ou des épines !",
          rewards: { hull: -2, missiles: 3, scrap: 22 },
        },
      ],
    },
    {
      id: "ev_healing_oasis",
      title: "Oasis Bioluminescente",
      icon: "🌿",
      text: "Votre Titanosaure s'arrête devant un lac tiède aux herbes médicinales. L'équipage et le géant reprennent leur souffle.",
      choices: [
        {
          label: "Para-Soigneur prépare un élixir complet",
          reqCrew: "tf_para_soigneur",
          blue: true,
          outcome: "Tout l'équipage retrouve 100% de ses PV et la coque du Titanosaure récupère +8 !",
          rewards: { healAllCrew: true, hull: 8, fuel: 2 },
        },
        {
          label: "Laisser le Titanosaure se reposer (+6 Coque)",
          outcome: "Le géant boit à longs traits et se remet en marche.",
          rewards: { hull: 6, healAllCrew: true },
        },
        {
          label: "Récolter des baies énergétiques (+3 Baies)",
          outcome: "Les réserves de saut FTL sont renflouées.",
          rewards: { fuel: 3, scrap: 10 },
        },
      ],
    },
    {
      id: "ev_pirate_toll",
      title: "Péage des Corsaires du Crétacé",
      icon: "🏴‍☠️",
      text: "Un dinosaure cuirassé barre le défilé et réclame un tribut de 18 Fossiles pour vous laisser passer.",
      choices: [
        {
          label: "Refuser et engager le combat !",
          outcome: "Les canons chauffent sur le dos du Titanosaure !",
          triggerCombat: true,
        },
        {
          label: "Ankylo-Garde rugit un défi intimidant",
          reqCrew: "tf_ankylo_garde",
          blue: true,
          outcome: "Impressionnés par la cuirasse d'Ankylo, les corsaires reculent et laissent 15 Fossiles !",
          rewards: { scrap: 15, fuel: 1 },
        },
        {
          label: "Payer 18 Fossiles pour éviter le combat",
          reqResource: { key: "scrap", min: 18 },
          outcome: "Vous payez le tribut et continuez sans encombre.",
          rewards: { scrap: -18 },
        },
      ],
    },
    {
      id: "ev_meteor_cache",
      title: "Cratère d'Étoiles Tombées",
      icon: "🌠",
      text: "Une météorite fumante regorge de cristaux énergétiques et d'éclats d'obsidienne.",
      choices: [
        {
          label: "Scanner et extraire avec l'Infirmerie/Drones",
          reqSystem: { id: "drones", min: 2 },
          blue: true,
          outcome: "Vos capteurs localisent le cœur pur : grosse récolte !",
          rewards: { scrap: 34, drones: 2, fuel: 1 },
        },
        {
          label: "Envoyer l'alien et l'équipage récolter à la main",
          outcome: "Récolte solide malgré quelques brûlures légères.",
          rewards: { scrap: 24, missiles: 2 },
        },
      ],
    },
    {
      id: "ev_drifting_citadel",
      title: "Épave d'une Citadelle Dorsale",
      icon: "🏚️",
      text: "Les restes d'une ancienne plate-forme FTL reposent contre un canyon. On entend des bruits métalliques à l'intérieur.",
      choices: [
        {
          label: "Explorer prudemment avec l'alien",
          outcome: "Vous trouvez un arsenal intact et du carburant !",
          rewards: { randomWeapon: true, fuel: 1, scrap: 12 },
        },
        {
          label: "Démonter la coque pour des pièces (+28 Fossiles, +1 Drone)",
          outcome: "Une découpe propre fournit d'excellents matériaux.",
          rewards: { scrap: 28, drones: 1 },
        },
      ],
    },
    {
      id: "ev_spore_cloud",
      title: "Nuage de Spores Ionisées",
      icon: "🌩️",
      text: "Un front orageux sature l'atmosphère en électricité statique. Vos systèmes vibrent.",
      choices: [
        {
          label: "Piloter à travers l'œil du cyclone (Moteurs niv. 3+)",
          reqSystem: { id: "engines", min: 3 },
          blue: true,
          outcome: "Manœuvre magistrale ! Vous rechargez les batteries et trouvez un raccourci.",
          rewards: { scrap: 26, fuel: 3 },
        },
        {
          label: "Encaisser l'orage et protéger le réacteur",
          outcome: "Le Titanosaure avance tête baissée. Légère secousse sur la coque.",
          rewards: { hull: -2, scrap: 20, fuel: 2 },
        },
        {
          label: "Faire un détour calme (-1 Baie)",
          reqResource: { key: "fuel", min: 1 },
          outcome: "Vous évitez toute perturbation.",
          rewards: { fuel: -1, scrap: 10 },
        },
      ],
    },
    {
      id: "ev_tar_pit",
      title: "Fosse de Goudron Souterraine",
      icon: "🕳️",
      text: "Des bulles de méthane affleurent sous les pattes du Titanosaure. Un squelette blindé brille au centre.",
      choices: [
        {
          label: "Harponner l'armure avec les armes",
          outcome: "Vous hissez le squelette : plein de fossiles et d'épines !",
          rewards: { scrap: 25, missiles: 2 },
        },
        {
          label: "Utiliser un Drone de récupération (-1 Pièce Drone)",
          reqResource: { key: "drones", min: 1 },
          outcome: "Le drone ramène une caisse de technologie intacte !",
          rewards: { drones: -1, scrap: 38, fuel: 2 },
        },
      ],
    },
    {
      id: "ev_rebel_scout",
      title: "Avant-Garde des Pirates du Tyran",
      icon: "🚨",
      text: "Une patrouille ennemie repère votre Titanosaure ! Ils menacent de prévenir la tempête poursuivante.",
      choices: [
        {
          label: "Les intercepter immédiatement !",
          outcome: "Alerte rouge : tout l'équipage à ses postes !",
          triggerCombat: true,
        },
        {
          label: "Les distancer au sprint (Vélo-Pilote)",
          reqCrew: "tf_velo_pilote",
          blue: true,
          outcome: "Vélo-Pilote accélère le Titanosaure et les sème dans les fourrés.",
          rewards: { fuel: 1, scrap: 14 },
        },
      ],
    },
    {
      id: "ev_sky_temple",
      title: "Sanctuaire Solaire de l'Alien",
      icon: "🛸",
      text: "Un ancien obélisque répond au signal de votre Alien ! Des glyphes lumineux s'illuminent.",
      choices: [
        {
          label: "Synchroniser la combinaison de l'Alien",
          outcome: "Une vague d'énergie répare la citadelle et augmente le réacteur !",
          rewards: { hull: 6, scrap: 22, healAllCrew: true },
        },
        {
          label: "Extraire les cristaux de focalisation",
          outcome: "Vous empochez une belle réserve de ressources FTL.",
          rewards: { scrap: 30, drones: 1 },
        },
      ],
    },
    {
      id: "ev_distress_supply",
      title: "Balise de Ravitaillement Civile",
      icon: "📦",
      text: "Un convoi de ravitaillement bloqué par un éboulement vous appelle à l'aide.",
      choices: [
        {
          label: "Dégager les rochers avec le Titanosaure (+Fossiles & Baies)",
          outcome: "Les colons reconnaissants chargent votre soute !",
          rewards: { scrap: 24, fuel: 3, missiles: 1 },
        },
        {
          label: "Soigner les blessés avec l'Infirmerie (niv. 2+)",
          reqSystem: { id: "medbay", min: 2 },
          blue: true,
          outcome: "Un spécialiste vous rejoint par gratitude !",
          rewards: { recruitRandom: true, scrap: 20 },
        },
      ],
    },
    {
      id: "ev_boss_warning",
      title: "Ombre de l'Amiral Chronos",
      icon: "👑",
      text: "Les secousses du sol trahissent l'approche du Méga-T-Rex Amiral Chronos ! Préparez vos boucliers et vos petits dinosaures.",
      choices: [
        {
          label: "Charger l'ennemi de front !",
          outcome: "Le duel final pour le contrôle de la planète commence !",
          triggerBoss: true,
        },
      ],
    },
  ];

  // Synthèse audio WebAudio
  let audioCtx = null;
  function isSfxMuted() {
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isSfxMuted === "function") return Boolean(ha.isSfxMuted());
      const rs = localStorage.getItem("assemblage_sfx_muted");
      if (rs !== null) return rs === "1";
      return localStorage.getItem("assemblage_audio_muted") === "1";
    } catch (_e) {
      return false;
    }
  }

  function getAudio() {
    if (typeof window === "undefined") return null;
    if (isSfxMuted()) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try { audioCtx = new AC(); } catch (_e) { return null; }
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_e) {}
    }
    return audioCtx;
  }

  function playSound(kind) {
    const ba = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (ba && typeof ba.triggerAccent === "function") {
      if (kind === "jump") ba.triggerAccent("ftl_jump");
      else if (kind === "victory") ba.triggerAccent("capture_success");
    }
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === "laser") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.start(now); osc.stop(now + 0.18);
      } else if (kind === "missile") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.24);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.26);
      } else if (kind === "ion") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.start(now); osc.stop(now + 0.24);
      } else if (kind === "shieldHit") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.16);
      } else if (kind === "hullHit") {
        osc.type = "square";
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now); osc.stop(now + 0.25);
      } else if (kind === "jump") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.35);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.start(now); osc.stop(now + 0.37);
      } else if (kind === "repair") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(680, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now); osc.stop(now + 0.15);
      } else if (kind === "victory") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.09);
        osc.frequency.setValueAtTime(659, now + 0.18);
        osc.frequency.setValueAtTime(880, now + 0.27);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now); osc.stop(now + 0.52);
      } else if (kind === "error") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(170, now);
        osc.frequency.setValueAtTime(130, now + 0.08);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now); osc.stop(now + 0.17);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.06);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.08);
      }
    } catch (_e) {}
  }

  TF.data = {
    clamp,
    makeRng,
    ROOMS,
    ROOM_BY_ID,
    DOORS,
    SYSTEMS_CONFIG,
    POWERED_SYSTEM_IDS,
    WEAPONS,
    WEAPON_BY_ID,
    DRONES,
    DRONE_BY_ID,
    SECTORS,
    ENEMY_TYPES,
    ENEMY_BY_ID,
    ENEMY_ROOM_LAYOUT,
    EVENTS,
    playSound,
  };
})();
