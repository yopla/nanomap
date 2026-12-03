// Données canoniques du biome Cratère :
// - 6 armes jouables
// - 6 stratagèmes + 1 stratagème d'extraction (Ptérodactyle géant)
// - 6 archétypes de missions + sélection des 8 types de monstres selon le type de mission
// - Générateur procédural de lots de 3 missions
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});

  const WEAPONS = [
    {
      id: "liberator",
      name: "AR-19 Libérateur",
      shortName: "Libérateur",
      icon: "🔫",
      category: "Fusil d'assaut",
      description: "Automatique polyvalent à haute cadence et recul maîtrisé.",
      damage: 18,
      fireRate: 9.5,
      magSize: 32,
      reloadTime: 1.5,
      projSpeed: 760,
      pellets: 1,
      spread: 0.05,
      range: 540,
      color: "#ffb703",
      armorPiercing: false,
      explosiveRadius: 0,
      isLaser: false,
      isFlame: false,
      sfx: "shot_rifle",
    },
    {
      id: "breaker",
      name: "SG-225 Concasseur",
      shortName: "Concasseur",
      icon: "💥",
      category: "Fusil à pompe auto",
      description: "Projette 6 plombs dévastateurs à courte et moyenne portée.",
      damage: 11,
      fireRate: 3.2,
      magSize: 14,
      reloadTime: 1.8,
      projSpeed: 640,
      pellets: 6,
      spread: 0.34,
      range: 340,
      color: "#fb8500",
      armorPiercing: false,
      explosiveRadius: 0,
      isLaser: false,
      isFlame: false,
      sfx: "shot_shotgun",
    },
    {
      id: "railgun",
      name: "RX-1 Railgun",
      shortName: "Railgun",
      icon: "⚡",
      category: "Canon électromagnétique",
      description: "Perce les ennemis en ligne et traverse les blindages lourds.",
      damage: 85,
      fireRate: 1.15,
      magSize: 6,
      reloadTime: 2.0,
      projSpeed: 1250,
      pellets: 1,
      spread: 0.008,
      range: 740,
      color: "#00f5d4",
      armorPiercing: true,
      piercing: true,
      explosiveRadius: 0,
      isLaser: false,
      isFlame: false,
      sfx: "shot_railgun",
    },
    {
      id: "flamethrower",
      name: "FLAM-40 Incinérateur",
      shortName: "Incinérateur",
      icon: "🔥",
      category: "Lance-flammes",
      description: "Enflamme les nuées et applique des dégâts de brûlure continus.",
      damage: 12,
      fireRate: 14.0,
      magSize: 60,
      reloadTime: 2.2,
      projSpeed: 390,
      pellets: 2,
      spread: 0.24,
      range: 255,
      color: "#ff5400",
      armorPiercing: false,
      explosiveRadius: 0,
      burnDuration: 2.8,
      burnDps: 15,
      isLaser: false,
      isFlame: true,
      sfx: "shot_flame",
    },
    {
      id: "laser_scythe",
      name: "LAS-5 Faux Laser",
      shortName: "Faux Laser",
      icon: "🔦",
      category: "Rayon continu",
      description: "Faisceau instantané à munitions infinies (gérer la surchauffe).",
      damage: 58, // DPS
      fireRate: 15.0,
      magSize: 100,
      reloadTime: 2.4,
      projSpeed: 0,
      pellets: 1,
      spread: 0,
      range: 520,
      color: "#ffbe0b",
      armorPiercing: false,
      explosiveRadius: 0,
      isLaser: true,
      isFlame: false,
      sfx: "shot_laser",
    },
    {
      id: "plasma_punisher",
      name: "PLAS-1 Érupteur",
      shortName: "Érupteur",
      icon: "🟣",
      category: "Mortier plasma",
      description: "Orbes énergétiques explosifs efficaces contre groupes et blindés.",
      damage: 48,
      fireRate: 2.0,
      magSize: 10,
      reloadTime: 1.9,
      projSpeed: 530,
      pellets: 1,
      spread: 0.03,
      range: 490,
      color: "#c77dff",
      armorPiercing: true,
      explosiveRadius: 72,
      isLaser: false,
      isFlame: false,
      sfx: "shot_plasma",
    },
  ];

  const STRATAGEMS = [
    {
      id: "orbital_strike",
      name: "Frappe Orbitale",
      icon: "☄️",
      code: ["right", "right", "up"],
      cooldown: 18,
      callInTime: 2.2,
      radius: 165,
      damage: 260,
      color: "#ff4d6d",
      description: "Obus orbital de précision détruisant failles magmatiques, obélisques et Colosses.",
    },
    {
      id: "eagle_cluster",
      name: "Bombardement en Tapis",
      icon: "💣",
      code: ["up", "right", "down", "down", "right"],
      cooldown: 16,
      callInTime: 2.0,
      radius: 95,
      damage: 135,
      color: "#ff9f1c",
      description: "L'Aigle largue 5 bombes en ligne devant la balise.",
    },
    {
      id: "gatling_turret",
      name: "Tourelle Gatling",
      icon: "🎯",
      code: ["down", "up", "right", "left"],
      cooldown: 24,
      callInTime: 2.4,
      duration: 26,
      radius: 340,
      damage: 16,
      color: "#4cc9f0",
      description: "Déploie une tourelle automatique qui balaie les monstres proches.",
    },
    {
      id: "shield_dome",
      name: "Dôme Bouclier",
      icon: "🛡️",
      code: ["down", "down", "left", "right", "left", "right"],
      cooldown: 26,
      callInTime: 2.0,
      duration: 20,
      radius: 140,
      color: "#48cae4",
      description: "Champ protecteur bloquant les tirs ennemis et régénérant le bouclier.",
    },
    {
      id: "napalm_barrage",
      name: "Mur de Napalm",
      icon: "🔥",
      code: ["right", "right", "down", "up"],
      cooldown: 17,
      callInTime: 2.0,
      duration: 11,
      radius: 85,
      color: "#fb5607",
      description: "Crée une ligne de 4 brasiers volcaniques brûlant et ralentissant les ennemis.",
    },
    {
      id: "resupply_pod",
      name: "Pod de Ravitaillement",
      icon: "📦",
      code: ["down", "down", "up", "right"],
      cooldown: 22,
      callInTime: 2.2,
      radius: 95,
      damage: 110,
      color: "#80ed99",
      description: "Soigne 100% PV, recharge l'arme et ajoute +50 bouclier.",
    },
  ];

  const EXTRACTION_STRATAGEM = {
    id: "extraction_shuttle",
    name: "Ptérodactyle Géant",
    icon: "🦅",
    code: ["down", "up", "right", "down", "up"],
    callInTime: 25,
    color: "#38e0d1",
    description: "Appelle le ptérodactyle géant d'évacuation sur la zone d'extraction (25s).",
  };

  // 6 types de missions adaptés à la fin des dinosaures (sauvetage de dinos, nids, œufs, failles magmatiques)
  const MISSION_TYPES = [
    {
      id: "sauvetage_dinos",
      name: "Sauvetage de Dinosaures",
      icon: "🦕",
      objectiveType: "rescue_dino",
      monsterIds: ["hd_sentinelle", "hd_eclaireur", "hd_traqueur", "hd_mortier"],
      eliteMonsterId: "hd_titan",
      description: "Téléportez les dinosaures piégés par les coulées de lave avant la pluie de cendres.",
    },
    {
      id: "sauvetage_nids",
      name: "Protection de Nids d'Œufs",
      icon: "🥚",
      objectiveType: "protect_nest",
      monsterIds: ["hd_scarabee", "hd_chargeur", "hd_mortier", "hd_cracheur"],
      eliteMonsterId: "hd_titan",
      description: "Déployez un bouclier thermique sur le nid de dinosaures et repoussez les entités de feu.",
    },
    {
      id: "sauvetage_oeuf",
      name: "Évacuation d'Œuf Royal",
      icon: "🦖",
      objectiveType: "egg_evac",
      monsterIds: ["hd_traqueur", "hd_sentinelle", "hd_eclaireur", "hd_scarabee"],
      eliteMonsterId: "hd_chargeur",
      description: "Récupérez l'œuf de T-Rex intact dans la zone d'impact et portez-le à la capsule Arche.",
    },
    {
      id: "failles_magma",
      name: "Colmatage de Failles Magmatiques",
      icon: "🌋",
      objectiveType: "seal_fissure",
      monsterIds: ["hd_scarabee", "hd_eclaireur", "hd_cracheur", "hd_chargeur"],
      eliteMonsterId: "hd_titan",
      description: "Pulvérisez les failles volcaniques qui déversent des entités de feu sur la vallée des dinos.",
    },
    {
      id: "chasse_colosse",
      name: "Chasse au Colosse Pyroclastique",
      icon: "☄️",
      objectiveType: "kill_boss",
      monsterIds: ["hd_titan", "hd_chargeur", "hd_traqueur", "hd_cracheur"],
      eliteMonsterId: "hd_titan",
      description: "Abattez le Colosse de Feu et de Roche qui menace les derniers troupeaux de la caldeira.",
    },
    {
      id: "geysers_meteoriques",
      name: "Destruction d'Obélisques Météoriques",
      icon: "🪨",
      objectiveType: "destroy_geyser",
      monsterIds: ["hd_sentinelle", "hd_mortier", "hd_chargeur", "hd_titan"],
      eliteMonsterId: "hd_titan",
      description: "Détruisez les éclats météoriques incandescents qui bombardent les refuges de dinosaures.",
    },
  ];

  const TERRAIN_STYLES = [
    {
      id: "basalte",
      name: "Vallée du Crétacé Brûlée",
      groundA: [40, 26, 24],
      groundB: [62, 34, 24],
      groundC: [26, 20, 28],
      accent: "#ff6a2b",
    },
    {
      id: "cendre",
      name: "Plaine de Cendre Fossile",
      groundA: [44, 41, 46],
      groundB: [66, 52, 46],
      groundC: [29, 27, 34],
      accent: "#ffb703",
    },
    {
      id: "soufre",
      name: "Bassin Sulfureux Jurassique",
      groundA: [44, 42, 24],
      groundB: [68, 56, 28],
      groundC: [26, 30, 24],
      accent: "#d9ed92",
    },
    {
      id: "obsidienne",
      name: "Cratère de Chicxulub",
      groundA: [24, 20, 32],
      groundB: [48, 24, 34],
      groundC: [18, 16, 26],
      accent: "#ff4d6d",
    },
  ];

  const CODENAME_PREFIX = [
    "Arche", "Sauvetage", "Dernier", "Refuge", "Aube", "Opération", "Protocole", "Exode",
  ];
  const CODENAME_NOUN = [
    "Crétacé", "Tricéra", "Bronto", "Chicxulub", "Ambre", "Pyroclaste", "Cendre Rouge", "Caldeira", "Fossile", "Nid d'Or",
  ];

  const RESCUE_DINO_ROSTER = [
    { species: "triceratops", name: "Tricératops", icon: "🦕" },
    { species: "bronto", name: "Brontosaure", icon: "🦕" },
    { species: "stego", name: "Stégosaure", icon: "🦖" },
    { species: "rex_baby", name: "Bébé T-Rex", icon: "🦖" },
  ];

  function buildObjectivesForMission(missionType, difficulty, rng) {
    const objs = [];
    if (missionType.objectiveType === "seal_fissure") {
      const count = difficulty >= 3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_fissure_${i}`,
          type: "seal_fissure",
          label: `Colmater Faille de Magma #${i + 1}`,
          icon: "🌋",
          hp: 160 + difficulty * 25,
          maxHp: 160 + difficulty * 25,
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "rescue_dino") {
      const count = difficulty >= 4 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const sp = RESCUE_DINO_ROSTER[Math.floor(rng() * RESCUE_DINO_ROSTER.length)];
        objs.push({
          id: `obj_dino_${i}`,
          type: "rescue_dino",
          species: sp.species,
          label: `Sauver ${sp.name} #${i + 1}`,
          icon: sp.icon,
          progress: 0,
          duration: 5.0,
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "protect_nest") {
      objs.push({
        id: "obj_nest_0",
        type: "protect_nest",
        label: "Protéger le Nid d'Œufs (13s)",
        icon: "🥚",
        started: false,
        progress: 0,
        duration: 13.0,
        completed: false,
      });
      if (difficulty >= 3) {
        objs.push({
          id: "obj_nest_fissure",
          type: "seal_fissure",
          label: "Colmater la Faille Voisine",
          icon: "🌋",
          hp: 150 + difficulty * 20,
          maxHp: 150 + difficulty * 20,
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "kill_boss") {
      const count = difficulty >= 4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_boss_${i}`,
          type: "kill_boss",
          label: `Abattre Colosse Pyroclastique #${i + 1}`,
          icon: "👹",
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "egg_evac") {
      objs.push({
        id: "obj_egg_pickup",
        type: "egg_pickup",
        label: "Récupérer l'Œuf de T-Rex",
        icon: "🥚",
        pickedUp: false,
        completed: false,
      });
      objs.push({
        id: "obj_egg_deliver",
        type: "egg_deliver",
        label: "Déposer à la Capsule Arche",
        icon: "🛸",
        completed: false,
      });
    } else if (missionType.objectiveType === "destroy_geyser") {
      const count = difficulty >= 4 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_geyser_${i}`,
          type: "destroy_geyser",
          label: `Détruire Obélisque Météorique #${i + 1}`,
          icon: "🪨",
          hp: 200 + difficulty * 25,
          maxHp: 200 + difficulty * 25,
          fireCd: 2.2 + rng() * 1.5,
          completed: false,
        });
      }
    }

    // Secondary bonus objective on difficulty >= 3 (except protect_nest which already adds one)
    if (difficulty >= 3 && missionType.objectiveType !== "protect_nest" && rng() < 0.72) {
      if (missionType.objectiveType !== "rescue_dino") {
        const sp = RESCUE_DINO_ROSTER[Math.floor(rng() * RESCUE_DINO_ROSTER.length)];
        objs.push({
          id: "obj_sec_dino",
          type: "rescue_dino",
          species: sp.species,
          label: `Secondaire : Sauver ${sp.name}`,
          icon: sp.icon,
          progress: 0,
          duration: 4.5,
          completed: false,
        });
      } else {
        objs.push({
          id: "obj_sec_fissure",
          type: "seal_fissure",
          label: "Secondaire : Colmater une Faille",
          icon: "🌋",
          hp: 150,
          maxHp: 150,
          completed: false,
        });
      }
    }
    return objs;
  }

  function generateMissionBatch(batchSeed) {
    const baseSeed = (Number(batchSeed) || Date.now()) >>> 0;
    const rng = H.mulberry32(baseSeed);

    // Shuffle mission types so the 3 proposed missions are varied
    const pool = MISSION_TYPES.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const batch = [];
    const cheatIdx = Math.floor(rng() * 3);
    const nonBossPool = pool.filter((mt) => mt.objectiveType !== "kill_boss");
    for (let i = 0; i < 3; i++) {
      const isCheat = i === cheatIdx;
      let mType = pool[i % pool.length];
      if (isCheat && mType.objectiveType === "kill_boss" && nonBossPool.length > 0) {
        mType = nonBossPool[Math.floor(rng() * nonBossPool.length)];
      }
      const terrain = TERRAIN_STYLES[Math.floor(rng() * TERRAIN_STYLES.length)];
      const difficulty = isCheat ? 0 : Math.min(5, Math.max(1, i + 1 + Math.floor(rng() * 3)));
      const missionSeed = (baseSeed + Math.imul(i + 1, 2654435761)) >>> 0;
      const mRng = H.mulberry32(missionSeed);

      const prefix = CODENAME_PREFIX[Math.floor(mRng() * CODENAME_PREFIX.length)];
      const noun = CODENAME_NOUN[Math.floor(mRng() * CODENAME_NOUN.length)];
      const sectorCode = `${String.fromCharCode(65 + Math.floor(mRng() * 26))}-${10 + Math.floor(mRng() * 89)}`;

      // Select monster roster from the 8 monster types based on mission type + difficulty
      let monsterIds;
      if (isCheat) {
        const lightPool = mType.monsterIds.filter((id) => id !== "hd_titan" && id !== "hd_chargeur");
        const nonBoss = mType.monsterIds.filter((id) => id !== "hd_titan");
        const basePool = lightPool.length > 0 ? lightPool : nonBoss;
        monsterIds = basePool.slice(0, 2);
      } else {
        monsterIds = mType.monsterIds.slice();
        if (difficulty >= 4 && mType.eliteMonsterId && !monsterIds.includes(mType.eliteMonsterId)) {
          monsterIds.push(mType.eliteMonsterId);
        }
      }

      const objectives = buildObjectivesForMission(mType, difficulty, mRng);

      batch.push({
        id: `mission_${missionSeed}`,
        seed: missionSeed,
        codename: `${prefix} ${noun}`,
        sectorCode,
        typeId: mType.id,
        typeName: mType.name,
        icon: mType.icon,
        description: isCheat
          ? `${mType.description} (Mission Cheat 0★ : très peu d'ennemis sur la carte.)`
          : mType.description,
        difficulty,
        isCheat,
        noMobs: false,
        terrainStyle: terrain,
        monsterIds,
        objectives,
      });
    }
    return batch;
  }

  H.data = {
    WEAPONS,
    STRATAGEMS,
    EXTRACTION_STRATAGEM,
    MISSION_TYPES,
    TERRAIN_STYLES,
    generateMissionBatch,
  };
})();
