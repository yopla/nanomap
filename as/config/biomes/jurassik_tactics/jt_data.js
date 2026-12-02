// Données tactiques HoMM × XCOM pour Jurassik Tactics (20 dinos + 3 pouvoirs chacun, 6 sorts du Héros Alien, régions, POIs, audio)
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const dinoMod = (typeof window !== "undefined" && window.AssemblageActors && window.AssemblageActors["dinopok_dinos"]) || {};

  const TYPES = dinoMod.TYPES || {
    feu:     { id: "feu",     label: "Feu",     icon: "🔥", color: "#ff6b35", bg: "rgba(255,107,53,0.18)" },
    eau:     { id: "eau",     label: "Eau",     icon: "💧", color: "#38bdf8", bg: "rgba(56,189,248,0.18)" },
    plante:  { id: "plante",  label: "Plante",  icon: "🌿", color: "#4ade80", bg: "rgba(74,222,128,0.18)" },
    electro: { id: "electro", label: "Électro", icon: "⚡", color: "#facc15", bg: "rgba(250,204,21,0.18)" },
    psy:     { id: "psy",     label: "Psy",     icon: "🔮", color: "#c084fc", bg: "rgba(192,132,252,0.18)" },
    roche:   { id: "roche",   label: "Roche",   icon: "🪨", color: "#d6a87c", bg: "rgba(214,168,124,0.18)" },
  };

  const DINO_SPECIES = Array.isArray(dinoMod.DINO_SPECIES) ? dinoMod.DINO_SPECIES : [];
  const DINO_BY_ID = dinoMod.DINO_BY_ID || {};
  const getTypeMultiplier = typeof dinoMod.getTypeMultiplier === "function"
    ? dinoMod.getTypeMultiplier
    : (() => 1.0);

  // Métadonnées tactiques HoMM × XCOM pour chacune des 20 espèces de dinopok_dinos.js
  const TACTICAL_META = {
    dp_grillorex:       { tier: 2, baseStack: 4, role: "Assaut",    moveRange: 4, basicRange: 1, def: 9,  goldCost: 120, crystalCost: 0 },
    dp_splashodocus:    { tier: 2, baseStack: 4, role: "Artilleur", moveRange: 3, basicRange: 5, def: 10, goldCost: 130, crystalCost: 0 },
    dp_brocoraptor:     { tier: 1, baseStack: 5, role: "Éclaireur", moveRange: 5, basicRange: 1, def: 7,  goldCost: 95,  crystalCost: 0 },
    dp_discostego:      { tier: 2, baseStack: 4, role: "Artilleur", moveRange: 3, basicRange: 5, def: 10, goldCost: 135, crystalCost: 1 },
    dp_triceraweb:      { tier: 3, baseStack: 4, role: "Soutien",   moveRange: 4, basicRange: 5, def: 12, goldCost: 155, crystalCost: 1 },
    dp_ankylopuff:      { tier: 3, baseStack: 3, role: "Tank",      moveRange: 3, basicRange: 1, def: 16, goldCost: 165, crystalCost: 1 },
    dp_ptero_espresso:  { tier: 2, baseStack: 5, role: "Aérien",    moveRange: 6, basicRange: 4, def: 6,  goldCost: 125, crystalCost: 0 },
    dp_spinosurf:       { tier: 3, baseStack: 4, role: "Assaut",    moveRange: 4, basicRange: 4, def: 10, goldCost: 150, crystalCost: 1 },
    dp_parasolophus:    { tier: 1, baseStack: 5, role: "Soutien",   moveRange: 4, basicRange: 4, def: 9,  goldCost: 105, crystalCost: 0 },
    dp_pachycasque:     { tier: 2, baseStack: 4, role: "Tank",      moveRange: 4, basicRange: 1, def: 13, goldCost: 135, crystalCost: 0 },
    dp_brachiothe:      { tier: 3, baseStack: 3, role: "Soutien",   moveRange: 3, basicRange: 1, def: 13, goldCost: 160, crystalCost: 1 },
    dp_compy_ninja:     { tier: 2, baseStack: 7, role: "Éclaireur", moveRange: 6, basicRange: 4, def: 6,  goldCost: 130, crystalCost: 1 },
    dp_plesio_jukebox:  { tier: 2, baseStack: 4, role: "Soutien",   moveRange: 4, basicRange: 5, def: 10, goldCost: 130, crystalCost: 0 },
    dp_carno_piment:    { tier: 3, baseStack: 4, role: "Assaut",    moveRange: 4, basicRange: 1, def: 10, goldCost: 165, crystalCost: 1 },
    dp_therizicoiff:    { tier: 3, baseStack: 4, role: "Éclaireur", moveRange: 5, basicRange: 1, def: 9,  goldCost: 155, crystalCost: 1 },
    dp_dimetro_solaire: { tier: 3, baseStack: 4, role: "Artilleur", moveRange: 4, basicRange: 5, def: 10, goldCost: 155, crystalCost: 1 },
    dp_iguanopizza:     { tier: 1, baseStack: 5, role: "Artilleur", moveRange: 4, basicRange: 5, def: 8,  goldCost: 110, crystalCost: 0 },
    dp_mosasavon:       { tier: 2, baseStack: 4, role: "Assaut",    moveRange: 5, basicRange: 4, def: 9,  goldCost: 135, crystalCost: 0 },
    dp_archeo_dj:       { tier: 3, baseStack: 4, role: "Aérien",    moveRange: 6, basicRange: 5, def: 8,  goldCost: 165, crystalCost: 2 },
    dp_giganoto_cristal:{ tier: 4, baseStack: 2, role: "Colosse",   moveRange: 4, basicRange: 4, def: 17, goldCost: 240, crystalCost: 3 },
  };

  function buildTacticalAbility(move, sp) {
    const kind = move.kind || "projectile";
    const basePower = Number(move.power) || 0;
    const ab = {
      id: move.id,
      name: move.name,
      type: move.type || sp.type || "feu",
      kind,
      power: basePower,
      color: move.color || "#fbbf24",
      vfx: move.vfx || "projectile",
      desc: move.desc || "",
      apCost: 1,
      endsTurn: true,
      cooldownMax: 2,
      targetMode: "enemy", // enemy | tile | ally | self
      range: 5,
      aoeRadius: 0,
      needsLos: true,
      noRetaliation: true,
      coverPenaltyFactor: 1.0,
      dashToTarget: false,
      teleportBehind: false,
      lineBeam: false,
      coneSpread: false,
      knockback: 0,
      breakHalfCover: false,
      shieldAmount: Number(move.shieldAmount) || 0,
      healAmount: Number(move.healAmount) || 0,
      buffPower: Number(move.buffPower) || 0,
      buffSpeed: Number(move.buffSpeed) || 0,
      buffDur: Number(move.buffDur) || 2,
      slowDur: Number(move.slowDur) || 0,
      icon: "✨",
    };

    switch (kind) {
      case "melee_dash":
        ab.icon = "💨";
        ab.targetMode = "enemy";
        ab.range = 3;
        ab.cooldownMax = 2;
        ab.dashToTarget = true;
        ab.needsLos = false;
        ab.noRetaliation = false; // Charge mêlée peut provoquer riposte (sauf si cible meurt)
        ab.coverPenaltyFactor = 0.25;
        ab.knockback = 0;
        break;
      case "projectile":
        ab.icon = "🎯";
        ab.targetMode = "enemy";
        ab.range = 6;
        ab.cooldownMax = 1;
        ab.needsLos = true;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 1.0;
        break;
      case "spread":
        ab.icon = "☄️";
        ab.targetMode = "enemy";
        ab.range = 5;
        ab.aoeRadius = 1;
        ab.cooldownMax = 2;
        ab.coneSpread = true;
        ab.power = Math.round(Math.max(18, basePower * 1.65));
        ab.needsLos = true;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 0.5;
        break;
      case "beam":
        ab.icon = "⚡";
        ab.targetMode = "tile";
        ab.range = 6;
        ab.cooldownMax = 2;
        ab.lineBeam = true;
        ab.needsLos = true;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 0.4;
        break;
      case "aoe_wave":
        ab.icon = "🌊";
        ab.targetMode = basePower > 0 ? "self" : "self";
        ab.range = 0;
        ab.aoeRadius = 2;
        ab.cooldownMax = 3;
        ab.needsLos = false;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 0.0;
        ab.knockback = 1;
        break;
      case "aoe_stomp":
        ab.icon = "💥";
        ab.targetMode = "self";
        ab.range = 0;
        ab.aoeRadius = 2;
        ab.cooldownMax = 3;
        ab.needsLos = false;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 0.0;
        ab.breakHalfCover = true;
        ab.slowDur = ab.slowDur || 1;
        break;
      case "aoe_spin":
        ab.icon = "🌀";
        ab.targetMode = "self";
        ab.range = 0;
        ab.aoeRadius = 1;
        ab.cooldownMax = 2;
        ab.needsLos = false;
        ab.noRetaliation = true;
        ab.coverPenaltyFactor = 0.0;
        break;
      case "teleport_strike":
        ab.icon = "🥷";
        ab.targetMode = "enemy";
        ab.range = 5;
        ab.cooldownMax = 3;
        ab.teleportBehind = true;
        ab.needsLos = false;
        ab.noRetaliation = true; // Attaque surprise dans le dos
        ab.coverPenaltyFactor = 0.0;
        break;
      case "shield":
        ab.icon = "🛡️";
        ab.targetMode = "ally";
        ab.range = 3;
        ab.aoeRadius = basePower > 0 ? 2 : 0;
        ab.cooldownMax = 3;
        ab.needsLos = false;
        ab.noRetaliation = true;
        break;
      case "heal":
        ab.icon = "💚";
        ab.targetMode = "ally";
        ab.range = 3;
        ab.aoeRadius = basePower > 0 ? 2 : 0;
        ab.cooldownMax = 3;
        ab.needsLos = false;
        ab.noRetaliation = true;
        break;
      case "buff":
        ab.icon = "🔥";
        ab.targetMode = "self";
        ab.range = 0;
        ab.cooldownMax = 3;
        ab.apCost = 0;
        ab.endsTurn = false; // Action gratuite XCOM !
        ab.needsLos = false;
        ab.noRetaliation = true;
        break;
      default:
        break;
    }
    return ab;
  }

  const TACTICAL_SPECS = {};
  const TACTICAL_LIST = [];

  for (const sp of DINO_SPECIES) {
    const meta = TACTICAL_META[sp.id] || {
      tier: 2, baseStack: 4, role: "Assaut", moveRange: 4, basicRange: 1, def: 9, goldCost: 120, crystalCost: 0,
    };
    const tInfo = TYPES[sp.type] || TYPES.feu;
    const abilities = (Array.isArray(sp.moves) ? sp.moves : []).map((m) => buildTacticalAbility(m, sp));
    const spec = {
      id: sp.id,
      dexNum: sp.dexNum,
      name: sp.name,
      icon: sp.icon,
      type: sp.type,
      typeInfo: tInfo,
      tagline: sp.tagline,
      flying: Boolean(sp.flying),
      rare: Boolean(sp.rare),
      tier: meta.tier,
      role: meta.role,
      baseStack: meta.baseStack,
      unitHp: Math.round(sp.hp * 0.45), // PV par créature du stack
      unitAtk: sp.attack,
      unitDef: meta.def,
      moveRange: meta.moveRange,
      basicRange: meta.basicRange,
      initiative: sp.speed,
      goldCost: meta.goldCost,
      crystalCost: meta.crystalCost,
      colorMain: sp.colorMain,
      colorBelly: sp.colorBelly,
      colorAccent: sp.colorAccent,
      abilities,
    };
    TACTICAL_SPECS[sp.id] = spec;
    TACTICAL_LIST.push(spec);
  }

  // Sorts du Héros Alien (1 sort par round, style Heroes of Might & Magic)
  const HERO_SPELLS = [
    {
      id: "spell_haste",
      name: "Hâte Jurassique",
      icon: "⚡",
      manaCost: 6,
      targetMode: "ally",
      aoeRadius: 0,
      color: "#facc15",
      desc: "Octroie +35% d'Initiative, +2 cases de mouvement et +1 PA immédiat si c'est le tour de l'escadron ciblé.",
    },
    {
      id: "spell_stone_skin",
      name: "Peau de Granit",
      icon: "🪨",
      manaCost: 6,
      targetMode: "ally",
      aoeRadius: 0,
      color: "#d6a87c",
      desc: "Enveloppe un escadron allié d'un bouclier minéral (+45 PV bouclier) et +6 Défense pendant 2 tours.",
    },
    {
      id: "spell_meteor",
      name: "Pluie de Météores",
      icon: "☄️",
      manaCost: 12,
      targetMode: "tile",
      aoeRadius: 1,
      color: "#ff595e",
      desc: "Frappe une zone 3×3 avec des météores ardents (dégâts de Feu massifs qui ignorent le couvert et brisent les demi-couverts).",
    },
    {
      id: "spell_frost",
      name: "Gel Cryogénique",
      icon: "❄️",
      manaCost: 8,
      targetMode: "enemy",
      aoeRadius: 1,
      color: "#38bdf8",
      desc: "Gèle un escadron ennemi et les cases voisines : dégâts d'Eau, -40% Initiative et -2 mouvement pendant 2 tours.",
    },
    {
      id: "spell_resurrect",
      name: "Régénération Primordiale",
      icon: "🌿",
      manaCost: 10,
      targetMode: "ally",
      aoeRadius: 0,
      color: "#4ade80",
      desc: "Soigne fortement un escadron allié et ressuscite jusqu'aux effectifs initiaux de la bataille.",
    },
    {
      id: "spell_blessing",
      name: "Bénédiction Astrale",
      icon: "✨",
      manaCost: 8,
      targetMode: "ally",
      aoeRadius: 2,
      color: "#c084fc",
      desc: "Bénit tous les alliés dans un rayon de 2 cases : +25% Attaque, +2 Moral et +2 Chance pendant 2 tours.",
    },
  ];

  // 5 Points d'Intérêt HoMM capturables sur la carte 20x20
  const POI_TYPES = {
    morale_shrine: {
      id: "morale_shrine",
      name: "Autel de Moral",
      icon: "🚩",
      color: "#fbbf24",
      desc: "+2 Moral permanent pour la bataille à toute l'armée du contrôleur.",
    },
    mana_spring: {
      id: "mana_spring",
      name: "Fontaine de Mana",
      icon: "💧",
      color: "#38bdf8",
      desc: "+4 Mana du Héros à la capture et +2 Mana par round.",
    },
    crystal_mine: {
      id: "crystal_mine",
      name: "Mine de Cristaux",
      icon: "💎",
      color: "#c084fc",
      desc: "+2 Cristaux à la capture et +1 Cristal +15 Or par round.",
    },
    luck_obelisk: {
      id: "luck_obelisk",
      name: "Obélisque de Chance",
      icon: "🍀",
      color: "#4ade80",
      desc: "+2 Chance & +12% Critique à toute l'armée du contrôleur.",
    },
    reinforce_camp: {
      id: "reinforce_camp",
      name: "Nid de Renforts",
      icon: "🥚",
      color: "#fb7185",
      desc: "Ajoute +1 créature à l'escadron qui le capture (une fois par bataille).",
    },
  };

  // 5 Régions thématiques de la campagne (boucle infinie avec difficulté croissante)
  const REGIONS = [
    {
      id: "prairie",
      name: "Vallée des Fougères",
      icon: "🌿",
      groundA: "#243b2a",
      groundB: "#2a4530",
      highCol: "#375639",
      waterCol: "#1b5878",
      accent: "#4ade80",
      pool: ["dp_brocoraptor", "dp_iguanopizza", "dp_parasolophus", "dp_grillorex", "dp_pachycasque"],
    },
    {
      id: "lagune",
      name: "Lagune de Corail",
      icon: "🌊",
      groundA: "#1e3a42",
      groundB: "#254952",
      highCol: "#3c6966",
      waterCol: "#0e7490",
      accent: "#38bdf8",
      pool: ["dp_splashodocus", "dp_spinosurf", "dp_plesio_jukebox", "dp_mosasavon", "dp_parasolophus"],
    },
    {
      id: "ambre",
      name: "Canyon d'Ambre",
      icon: "🏜️",
      groundA: "#3d2c1e",
      groundB: "#4a3523",
      highCol: "#63462c",
      waterCol: "#8f3b1b",
      accent: "#f59e0b",
      pool: ["dp_ptero_espresso", "dp_ankylopuff", "dp_carno_piment", "dp_dimetro_solaire", "dp_pachycasque"],
    },
    {
      id: "ruines",
      name: "Citadelle Astrale",
      icon: "🔮",
      groundA: "#251f38",
      groundB: "#2e2645",
      highCol: "#3f345e",
      waterCol: "#1e3a5f",
      accent: "#c084fc",
      pool: ["dp_discostego", "dp_triceraweb", "dp_compy_ninja", "dp_archeo_dj", "dp_therizicoiff"],
    },
    {
      id: "cristal",
      name: "Sanctuaire Géode",
      icon: "💎",
      groundA: "#1c2233",
      groundB: "#262d42",
      highCol: "#3b3a5e",
      waterCol: "#312e81",
      accent: "#f472b6",
      pool: ["dp_giganoto_cristal", "dp_carno_piment", "dp_archeo_dj", "dp_brachiothe", "dp_spinosurf"],
    },
  ];

  // Synthétiseur WebAudio léger (muet si AudioContext absent/bloqué)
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

  function getAudioCtx() {
    if (isSfxMuted()) return null;
    if (audioCtx) return audioCtx;
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      audioCtx = new AC();
      return audioCtx;
    } catch (_e) {
      return null;
    }
  }

  function playSound(kind) {
    const ba = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (ba && typeof ba.triggerAccent === "function") {
      if (kind === "crit") ba.triggerAccent("tactical_crit");
      else if (kind === "victory") ba.triggerAccent("capture_success");
    }
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === "click") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (kind === "step") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (kind === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (kind === "crit") {
        osc.type = "square";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (kind === "miss") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (kind === "spell" || kind === "buff") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (kind === "victory") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.1);
        osc.frequency.setValueAtTime(659, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.46);
      } else if (kind === "overwatch") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(510, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (_e) {}
  }

  JT.data = {
    TYPES,
    DINO_SPECIES,
    DINO_BY_ID,
    TACTICAL_SPECS,
    TACTICAL_LIST,
    HERO_SPELLS,
    POI_TYPES,
    REGIONS,
    getTypeMultiplier,
    playSound,
  };
})();
