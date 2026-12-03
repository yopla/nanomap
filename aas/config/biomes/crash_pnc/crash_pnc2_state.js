// État, dramaturgie, hotspots et bulles évolutives de la 2e épave PnC : Sonde Sélène (config/biomes/crash_pnc/crash_pnc2_state.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  const STAGE_W = 1280;
  const STAGE_H = 720;
  const MIN_ZOOM = 1.0;
  const MAX_ZOOM = 3.0;
  const DEFAULT_ZOOM = 2.0;

  const GLYPHS = [
    { id: 0, symbol: "☾", name: "Indigo", color: "#818cf8", glow: "rgba(129, 140, 248, 0.55)" },
    { id: 1, symbol: "✦", name: "Or", color: "#fbbf24", glow: "rgba(251, 191, 36, 0.55)" },
    { id: 2, symbol: "☀", name: "Corail", color: "#fb7185", glow: "rgba(251, 113, 133, 0.55)" },
  ];
  const TARGET_CODE = [2, 0, 1]; // ☀ Corail · ☾ Indigo · ✦ Or

  const SCENES = {
    hull: {
      id: "hull",
      idx: 0,
      shortTitle: "1 · Coque Solaire",
      title: "1 · La Coque Solaire",
      camLabel: "Plan large orbital",
      defaultSpawn: { x: 255, y: 560 },
      walkBounds: { minX: 115, maxX: 1135, minY: 505, maxY: 615 },
    },
    lab: {
      id: "lab",
      idx: 1,
      shortTitle: "2 · Labo Cryo",
      title: "2 · Labo Cryo",
      camLabel: "Contre-plongée prismatique",
      defaultSpawn: { x: 320, y: 588 },
      walkBounds: { minX: 155, maxX: 1110, minY: 525, maxY: 625 },
    },
    bridge: {
      id: "bridge",
      idx: 2,
      shortTitle: "3 · Coupole",
      title: "3 · Coupole Boîte Noire",
      camLabel: "Plongée zénithale",
      defaultSpawn: { x: 420, y: 515 },
      walkBounds: { minX: 245, maxX: 1035, minY: 345, maxY: 590 },
    },
  };

  function createDefaultSceneCamera(sceneId) {
    const sc = SCENES[sceneId] || SCENES.hull;
    return {
      zoom: DEFAULT_ZOOM,
      panX: sc.defaultSpawn.x - STAGE_W * 0.5,
      panY: (sc.defaultSpawn.y - 55) - STAGE_H * 0.5,
    };
  }

  function clampCamera(camera, viewW, viewH) {
    if (!camera) return { zoom: 1, panX: 0, panY: 0 };
    const vw = Math.max(1, Number(viewW) || STAGE_W);
    const vh = Math.max(1, Number(viewH) || STAGE_H);
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(camera.zoom) || 1));
    const baseScale = Math.min(vw / STAGE_W, vh / STAGE_H);
    const scale = baseScale * zoom;
    const visStageW = vw / scale;
    const visStageH = vh / scale;
    const maxPanX = Math.max(0, (STAGE_W - visStageW) * 0.5);
    const maxPanY = Math.max(0, (STAGE_H - visStageH) * 0.5);
    camera.zoom = zoom;
    camera.panX = Math.max(-maxPanX, Math.min(maxPanX, Number(camera.panX) || 0));
    camera.panY = Math.max(-maxPanY, Math.min(maxPanY, Number(camera.panY) || 0));
    return camera;
  }

  function computeStageTransform(viewW, viewH, camera) {
    const vw = Math.max(1, Number(viewW) || STAGE_W);
    const vh = Math.max(1, Number(viewH) || STAGE_H);
    const baseScale = Math.min(vw / STAGE_W, vh / STAGE_H);
    const cam = camera ? clampCamera(camera, vw, vh) : { zoom: 1, panX: 0, panY: 0 };
    const scale = baseScale * cam.zoom;
    const offsetX = (vw - STAGE_W * scale) * 0.5 - cam.panX * scale;
    const offsetY = (vh - STAGE_H * scale) * 0.5 - cam.panY * scale;
    return {
      baseScale,
      zoom: cam.zoom,
      scale,
      offsetX,
      offsetY,
      viewW: vw,
      viewH: vh,
      toStage(sx, sy) {
        return {
          x: (sx - offsetX) / scale,
          y: (sy - offsetY) / scale,
        };
      },
      toScreen(vx, vy) {
        return {
          x: offsetX + vx * scale,
          y: offsetY + vy * scale,
        };
      },
    };
  }

  function getDramaturgyAct(state) {
    if (state.solved) {
      return {
        act: 3,
        roman: "ACTE IV",
        title: "Boîte Noire Sélène Décryptée",
        objective: "Le registre de la Sonde Sélène est décodé ! Repartez dans l'archipel.",
        color: "#4ade80",
      };
    }
    if (state.lensPlaced && (state.hasKey || state.vaultUnlocked)) {
      return {
        act: 2,
        roman: "ACTE III",
        title: "Chant des Résonateurs",
        objective: !state.vaultUnlocked
          ? "Déverrouillez la Boîte Noire dans la Coupole avec la Clé Harmonique."
          : "Accordez les 3 résonateurs sur ☀ Corail · ☾ Indigo · ✦ Or puis décodez.",
        color: "#fbbf24",
      };
    }
    if (state.hasLens || state.lensPlaced || state.visitedScenes.lab || state.visitedScenes.bridge) {
      return {
        act: 1,
        roman: "ACTE II",
        title: "Rayon & Givre",
        objective: !state.lensPlaced
          ? "Insérez la Lentille Prisme dans l'émetteur du Labo Cryo."
          : "Récupérez la Clé Harmonique dans la capsule dégelée et lisez la fresque.",
        color: "#38f2e6",
      };
    }
    return {
      act: 0,
      roman: "ACTE I",
      title: "Silence Cryogénique",
      objective: "Inspectez la Sonde Sélène pour récupérer une lentille et entrer à bord.",
      color: "#818cf8",
    };
  }

  function getHotspotsForScene(state) {
    if (state.scene === "hull") {
      return [
        {
          id: "distress_dish",
          label: "Parabole Sélène",
          hint: state.solved ? "Télémétrie décodée" : "Écouter l'écho orbital",
          x: 112,
          y: 418,
          w: 115,
          h: 150,
          approachX: 225,
          approachY: 562,
          kind: "inspect",
        },
        {
          id: "solar_mirror",
          label: state.hasLens ? "Voile solaire démonté" : "Voile & Prisme",
          hint: state.hasLens ? "Lentille déjà récupérée" : "Récupérer la Lentille Prisme",
          x: 418,
          y: 468,
          w: 150,
          h: 98,
          approachX: 492,
          approachY: 565,
          kind: state.hasLens ? "inspect" : "pickup",
        },
        {
          id: "breach_lab",
          label: "Sas du Labo Cryo",
          hint: "Tableau 2 · Contre-plongée",
          x: 716,
          y: 356,
          w: 164,
          h: 170,
          approachX: 785,
          approachY: 548,
          kind: "exit",
        },
        {
          id: "dome_hatch",
          label: "Coupole d'Observation",
          hint: "Tableau 3 · Plongée",
          x: 938,
          y: 256,
          w: 168,
          h: 150,
          approachX: 985,
          approachY: 525,
          kind: "exit",
        },
      ];
    }

    if (state.scene === "lab") {
      return [
        {
          id: "laser_emitter",
          label: state.lensPlaced ? "Émetteur prismatique actif" : "Émetteur optique",
          hint: state.lensPlaced
            ? "Faisceau focalisé sur la glace"
            : (state.hasLens ? "Insérer la Lentille Prisme" : "Lentille manquante"),
          x: 220,
          y: 342,
          w: 132,
          h: 154,
          approachX: 305,
          approachY: 552,
          kind: "puzzle",
        },
        {
          id: "cryo_capsule",
          label: state.hasKey ? "Capsule dégelée (vide)" : "Capsule cryogénique",
          hint: !state.lensPlaced
            ? "Scellée par une gangue de glace"
            : (state.hasKey ? "Clé déjà récupérée" : "Extraire la Clé Harmonique"),
          x: 452,
          y: 374,
          w: 128,
          h: 140,
          approachX: 515,
          approachY: 554,
          kind: state.lensPlaced && !state.hasKey ? "pickup" : "inspect",
        },
        {
          id: "star_mural",
          label: "Fresque Stellaire",
          hint: state.lensPlaced ? "Lire la séquence ☀ · ☾ · ✦" : "Plongée dans l'ombre",
          x: 615,
          y: 122,
          w: 245,
          h: 215,
          approachX: 725,
          approachY: 545,
          kind: "inspect",
        },
        {
          id: "exit_hull",
          label: "Vers la Coque",
          hint: "Tableau 1 · Plan large",
          x: 78,
          y: 448,
          w: 116,
          h: 185,
          approachX: 185,
          approachY: 590,
          kind: "exit",
        },
        {
          id: "exit_bridge",
          label: "Ascenseur Coupole",
          hint: "Tableau 3 · Plongée",
          x: 1005,
          y: 262,
          w: 145,
          h: 280,
          approachX: 1045,
          approachY: 565,
          kind: "exit",
        },
      ];
    }

    // scene === "bridge"
    return [
      {
        id: "vault_box",
        label: state.vaultUnlocked ? "Boîte Noire déverrouillée" : "Boîte Noire Sélène",
        hint: state.vaultUnlocked
          ? "Module harmonique ouvert"
          : (state.hasKey ? "Insérer la Clé Harmonique" : "Verrouillée (Clé requise)"),
        x: 224,
        y: 394,
        w: 140,
        h: 116,
        approachX: 335,
        approachY: 472,
        kind: "puzzle",
      },
      {
        id: "orion_holo",
        label: "Hologramme ORION-4",
        hint: "Parler au veilleur de sonde",
        x: 342,
        y: 175,
        w: 162,
        h: 160,
        approachX: 430,
        approachY: 382,
        kind: "talk",
      },
      {
        id: "chime_0",
        label: `Résonateur 1 (${GLYPHS[state.chimes[0]].symbol})`,
        hint: state.vaultUnlocked ? "Cliquer pour accorder" : "Boîte verrouillée",
        x: 525,
        y: 228,
        w: 76,
        h: 82,
        approachX: 563,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "chime_1",
        label: `Résonateur 2 (${GLYPHS[state.chimes[1]].symbol})`,
        hint: state.vaultUnlocked ? "Cliquer pour accorder" : "Boîte verrouillée",
        x: 612,
        y: 228,
        w: 76,
        h: 82,
        approachX: 650,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "chime_2",
        label: `Résonateur 3 (${GLYPHS[state.chimes[2]].symbol})`,
        hint: state.vaultUnlocked ? "Cliquer pour accorder" : "Boîte verrouillée",
        x: 699,
        y: 228,
        w: 76,
        h: 82,
        approachX: 737,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "decode_btn",
        label: state.solved ? "Boîte Noire décodée" : "DÉCODER",
        hint: state.solved ? "Signal Sélène rétabli !" : "Valider l'accord céleste",
        x: 565,
        y: 318,
        w: 170,
        h: 44,
        approachX: 650,
        approachY: 382,
        kind: "puzzle",
      },
      {
        id: "exit_hull_top",
        label: "Sas Coque Solaire",
        hint: "Tableau 1 · Plan large",
        x: 164,
        y: 512,
        w: 145,
        h: 102,
        approachX: 280,
        approachY: 550,
        kind: "exit",
      },
      {
        id: "exit_lab_top",
        label: "Descente Labo Cryo",
        hint: "Tableau 2 · Contre-plongée",
        x: 942,
        y: 486,
        w: 152,
        h: 120,
        approachX: 965,
        approachY: 538,
        kind: "exit",
      },
    ];
  }

  function getAlienBubbles(state) {
    const act = getDramaturgyAct(state).act;

    if (act === 0) {
      return [
        { id: "scan", icon: "📡", label: "Scanner", accent: "#38f2e6" },
        { id: "observe", icon: "🔎", label: "Observer", accent: "#818cf8" },
        { id: "open_ship", icon: "🏝️", label: "Archipel", accent: "#fbbf24" },
      ];
    }

    if (act === 1) {
      const bubbles = [
        { id: "scan", icon: "📡", label: "Radar", accent: "#38f2e6" },
      ];
      if (state.scene === "lab" && state.hasLens && !state.lensPlaced) {
        bubbles.push({ id: "use_lens", icon: "🔍", label: "Prisme", accent: "#fbbf24" });
      } else {
        bubbles.push({ id: "search_clue", icon: "🧭", label: "Piste", accent: "#fbbf24" });
      }
      bubbles.push({ id: "call_orion", icon: "💬", label: "ORION-4", accent: "#818cf8" });
      return bubbles;
    }

    if (act === 2) {
      const bubbles = [
        { id: "recall_code", icon: "🎵", label: "Code", accent: "#fbbf24" },
      ];
      if (state.scene === "bridge") {
        if (state.hasKey && !state.vaultUnlocked) {
          bubbles.push({ id: "unlock_vault", icon: "🔑", label: "Ouvrir", accent: "#4ade80" });
        } else {
          bubbles.push({ id: "auto_tune", icon: "⚡", label: "Accorder", accent: "#4ade80" });
        }
      } else {
        bubbles.push({ id: "go_bridge", icon: "🛰️", label: "Coupole", accent: "#38f2e6" });
      }
      bubbles.push({ id: "call_orion", icon: "💬", label: "ORION-4", accent: "#818cf8" });
      return bubbles;
    }

    return [
      { id: "dance", icon: "🎉", label: "Célébrer", accent: "#4ade80" },
      { id: "open_ship", icon: "🏝️", label: "Archipel", accent: "#38f2e6" },
      { id: "replay", icon: "🔄", label: "Rejouer", accent: "#fbbf24" },
    ];
  }

  function createInitialState() {
    const stars = [];
    for (let i = 0; i < 75; i++) {
      stars.push({
        x: Math.random() * STAGE_W,
        y: Math.random() * 350,
        r: 0.7 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 2.2,
      });
    }

    return {
      scene: "hull",
      visitedScenes: { hull: true, lab: false, bridge: false },
      alien: {
        x: SCENES.hull.defaultSpawn.x,
        y: SCENES.hull.defaultSpawn.y,
        targetX: SCENES.hull.defaultSpawn.x,
        targetY: SCENES.hull.defaultSpawn.y,
        facing: 1,
        walkCycle: 0,
        pose: "scan",
        poseTimer: 1.4,
        blinkTimer: 2.0,
        pendingAction: null,
      },
      hasLens: false,
      lensPlaced: false,
      hasKey: false,
      patternSeen: false,
      vaultUnlocked: false,
      orionTalkCount: 0,
      chimes: [0, 1, 2],
      solved: false,
      rewardGranted: false,
      introTimer: 1.6,
      transition: {
        active: false,
        phase: "idle",
        t: 0,
        nextScene: "hull",
        spawnX: 255,
        spawnY: 560,
      },
      radarPulse: 0,
      codeHoloTimer: 0,
      bubblesOpen: false,
      bubblesAnim: 0,
      lastActSeen: 0,
      hasNewBubbleBadge: true,
      hoveredBubbleId: null,
      hoveredHotspotId: null,
      hoveredAlien: false,
      hoveredHudId: null,
      pointerNormX: 0,
      pointerNormY: 0,
      dialogue: {
        speaker: "ALIEN",
        text: "Une vieille Sonde Sélène prise dans le givre lunaire ! Elle cache une autre Boîte Noire.",
        shownChars: 0,
        timer: 9.0,
        accent: "#fbbf24",
      },
      flakes: [],
      sparks: [],
      stars,
      confetti: [],
      ripples: [],
      stepSfxCooldown: 0,
      hudRects: [],
      camera: createDefaultSceneCamera("hull"),
      sceneCameras: {
        hull: createDefaultSceneCamera("hull"),
        lab: createDefaultSceneCamera("lab"),
        bridge: createDefaultSceneCamera("bridge"),
      },
      _getAlienBubbles: getAlienBubbles,
      _glyphs: GLYPHS,
      _targetCode: TARGET_CODE,
    };
  }

  C.pnc2StateMod = {
    STAGE_W,
    STAGE_H,
    MIN_ZOOM,
    MAX_ZOOM,
    DEFAULT_ZOOM,
    GLYPHS,
    TARGET_CODE,
    SCENES,
    createDefaultSceneCamera,
    clampCamera,
    computeStageTransform,
    createInitialState,
    getDramaturgyAct,
    getHotspotsForScene,
    getAlienBubbles,
  };
})();
