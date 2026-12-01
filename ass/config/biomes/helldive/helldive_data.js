// Données canoniques du biome Cratère Helldive :
// - 6 armes jouables
// - 6 stratagèmes + 1 stratagème d'extraction (Navette)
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
      description: "Obus orbital de précision détruisant nids, tourelles et Colossus.",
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
    name: "Navette d'Extraction",
    icon: "🛸",
    code: ["down", "up", "right", "down", "up"],
    callInTime: 25,
    color: "#38e0d1",
    description: "Appelle la navette Pélican sur la zone d'extraction (25s).",
  };

  // 6 types de missions avec sélection explicite parmi les 8 types de monstres
  const MISSION_TYPES = [
    {
      id: "nids",
      name: "Destruction de Nids",
      icon: "🕳️",
      objectiveType: "destroy_nests",
      monsterIds: ["hd_scarabee", "hd_eclaireur", "hd_cracheur", "hd_chargeur"],
      eliteMonsterId: "hd_titan",
      description: "Pulvérisez les cratères-nids volcaniques avant que l'essaim ne submerge le secteur.",
    },
    {
      id: "relais",
      name: "Activation de Relais Orbitaux",
      icon: "📡",
      objectiveType: "activate_terminal",
      monsterIds: ["hd_sentinelle", "hd_eclaireur", "hd_traqueur", "hd_mortier"],
      eliteMonsterId: "hd_titan",
      description: "Synchronisez les terminaux de liaison sous le feu des drones et mortiers.",
    },
    {
      id: "forage",
      name: "Forage Géologique",
      icon: "⛏️",
      objectiveType: "geological_drill",
      monsterIds: ["hd_scarabee", "hd_chargeur", "hd_mortier", "hd_cracheur"],
      eliteMonsterId: "hd_titan",
      description: "Déployez la foreuse sismique sur les poches de magma et tenez la position.",
    },
    {
      id: "purge",
      name: "Chasse au Colossus",
      icon: "💀",
      objectiveType: "kill_boss",
      monsterIds: ["hd_titan", "hd_chargeur", "hd_traqueur", "hd_cracheur"],
      eliteMonsterId: "hd_titan",
      description: "Traquez et abattez le(s) Colossus de Caldeira identifiés par le télescope.",
    },
    {
      id: "boite_noire",
      name: "Récupération Boîte Noire",
      icon: "💾",
      objectiveType: "black_box",
      monsterIds: ["hd_traqueur", "hd_sentinelle", "hd_eclaireur", "hd_scarabee"],
      eliteMonsterId: "hd_chargeur",
      description: "Récupérez la boîte noire d'une sonde écrasée et transférez-la à la station uplink.",
    },
    {
      id: "sabotage",
      name: "Sabotage d'Artillerie",
      icon: "💣",
      objectiveType: "sabotage_turret",
      monsterIds: ["hd_sentinelle", "hd_mortier", "hd_chargeur", "hd_titan"],
      eliteMonsterId: "hd_titan",
      description: "Détruisez les pylônes d'artillerie automatisés protégeant la caldeira.",
    },
  ];

  const TERRAIN_STYLES = [
    {
      id: "basalte",
      name: "Basalte Fissuré",
      groundA: [40, 26, 24],
      groundB: [62, 34, 24],
      groundC: [26, 20, 28],
      accent: "#ff6a2b",
    },
    {
      id: "cendre",
      name: "Plaine de Cendre",
      groundA: [44, 41, 46],
      groundB: [66, 52, 46],
      groundC: [29, 27, 34],
      accent: "#ffb703",
    },
    {
      id: "soufre",
      name: "Bassin Sulfureux",
      groundA: [44, 42, 24],
      groundB: [68, 56, 28],
      groundC: [26, 30, 24],
      accent: "#d9ed92",
    },
    {
      id: "obsidienne",
      name: "Cratère d'Obsidienne",
      groundA: [24, 20, 32],
      groundB: [48, 24, 34],
      groundC: [18, 16, 26],
      accent: "#ff4d6d",
    },
  ];

  const CODENAME_PREFIX = [
    "Opération", "Protocole", "Assaut", "Directive", "Secteur", "Frappe", "Aube", "Vortex",
  ];
  const CODENAME_NOUN = [
    "Magma", "Cendre Rouge", "Enclume", "Pélican", "Pyroclaste", "Obsidienne", "Foudre", "Caldeira", "Basalte", "Liberté",
  ];

  function buildObjectivesForMission(missionType, difficulty, rng) {
    const objs = [];
    if (missionType.objectiveType === "destroy_nests") {
      const count = difficulty >= 3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_nest_${i}`,
          type: "destroy_nests",
          label: `Détruire le Nid Magmatique #${i + 1}`,
          icon: "🕳️",
          hp: 160 + difficulty * 25,
          maxHp: 160 + difficulty * 25,
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "activate_terminal") {
      const count = difficulty >= 4 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_term_${i}`,
          type: "activate_terminal",
          label: `Activer le Relais Orbital #${i + 1}`,
          icon: "📡",
          progress: 0,
          duration: 5.0,
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "geological_drill") {
      objs.push({
        id: "obj_drill_0",
        type: "geological_drill",
        label: "Forage Sismique (défendre 13s)",
        icon: "⛏️",
        started: false,
        progress: 0,
        duration: 13.0,
        completed: false,
      });
      if (difficulty >= 3) {
        objs.push({
          id: "obj_drill_nest",
          type: "destroy_nests",
          label: "Purger le Nid Voisin",
          icon: "🕳️",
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
          label: `Éliminer Colossus de Caldeira #${i + 1}`,
          icon: "💀",
          completed: false,
        });
      }
    } else if (missionType.objectiveType === "black_box") {
      objs.push({
        id: "obj_bbox_pickup",
        type: "black_box_pickup",
        label: "Récupérer la Boîte Noire",
        icon: "💾",
        pickedUp: false,
        completed: false,
      });
      objs.push({
        id: "obj_bbox_deliver",
        type: "black_box_deliver",
        label: "Transmettre à la Station Uplink",
        icon: "📶",
        completed: false,
      });
    } else if (missionType.objectiveType === "sabotage_turret") {
      const count = difficulty >= 4 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        objs.push({
          id: `obj_pylon_${i}`,
          type: "sabotage_turret",
          label: `Saboter Pylône d'Artillerie #${i + 1}`,
          icon: "💣",
          hp: 200 + difficulty * 25,
          maxHp: 200 + difficulty * 25,
          fireCd: 2.2 + rng() * 1.5,
          completed: false,
        });
      }
    }

    // Secondary bonus objective on difficulty >= 3 (except drill which already adds one)
    if (difficulty >= 3 && missionType.objectiveType !== "geological_drill" && rng() < 0.72) {
      if (missionType.objectiveType !== "activate_terminal") {
        objs.push({
          id: "obj_sec_term",
          type: "activate_terminal",
          label: "Secondaire : Balise Météo",
          icon: "📡",
          progress: 0,
          duration: 4.5,
          completed: false,
        });
      } else {
        objs.push({
          id: "obj_sec_nest",
          type: "destroy_nests",
          label: "Secondaire : Détruire un Nid",
          icon: "🕳️",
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
    for (let i = 0; i < 3; i++) {
      const mType = pool[i % pool.length];
      const terrain = TERRAIN_STYLES[Math.floor(rng() * TERRAIN_STYLES.length)];
      const difficulty = Math.min(5, Math.max(1, i + 1 + Math.floor(rng() * 3)));
      const missionSeed = (baseSeed + Math.imul(i + 1, 2654435761)) >>> 0;
      const mRng = H.mulberry32(missionSeed);

      const prefix = CODENAME_PREFIX[Math.floor(mRng() * CODENAME_PREFIX.length)];
      const noun = CODENAME_NOUN[Math.floor(mRng() * CODENAME_NOUN.length)];
      const sectorCode = `${String.fromCharCode(65 + Math.floor(mRng() * 26))}-${10 + Math.floor(mRng() * 89)}`;

      // Select monster roster from the 8 monster types based on mission type + difficulty
      const monsterIds = mType.monsterIds.slice();
      if (difficulty >= 4 && mType.eliteMonsterId && !monsterIds.includes(mType.eliteMonsterId)) {
        monsterIds.push(mType.eliteMonsterId);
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
        description: mType.description,
        difficulty,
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
