// État, dramaturgie, hotspots et bulles évolutives du biome Épave (config/biomes/crash_pnc/crash_pnc_state.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  const STAGE_W = 1280;
  const STAGE_H = 720;
  const MIN_ZOOM = 1.0;
  const MAX_ZOOM = 3.0;
  const DEFAULT_ZOOM = 2.0;

  const GLYPHS = [
    { id: 0, symbol: "▲", name: "Cyan", color: "#38f2e6", glow: "rgba(56, 242, 230, 0.55)" },
    { id: 1, symbol: "●", name: "Ambre", color: "#ffb703", glow: "rgba(255, 183, 3, 0.55)" },
    { id: 2, symbol: "◆", name: "Émeraude", color: "#4ade80", glow: "rgba(74, 222, 128, 0.55)" },
  ];
  const TARGET_CODE = [0, 1, 2];

  const SCENES = {
    crater: {
      id: "crater",
      idx: 0,
      shortTitle: "1 · Cratère",
      title: "1 · Le Cratère",
      camLabel: "Plan large latéral",
      defaultSpawn: { x: 250, y: 560 },
      walkBounds: { minX: 110, maxX: 1120, minY: 505, maxY: 610 },
    },
    engine: {
      id: "engine",
      idx: 1,
      shortTitle: "2 · Réacteur",
      title: "2 · Brèche Réacteur",
      camLabel: "Contre-plongée",
      defaultSpawn: { x: 340, y: 590 },
      walkBounds: { minX: 160, maxX: 1100, minY: 525, maxY: 625 },
    },
    cockpit: {
      id: "cockpit",
      idx: 2,
      shortTitle: "3 · Cockpit",
      title: "3 · Le Cockpit",
      camLabel: "Plongée zénithale",
      defaultSpawn: { x: 420, y: 510 },
      walkBounds: { minX: 250, maxX: 1030, minY: 345, maxY: 585 },
    },
  };

  function createDefaultSceneCamera(sceneId) {
    const sc = SCENES[sceneId] || SCENES.crater;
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

  function createInitialState() {
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: Math.random() * STAGE_W,
        y: Math.random() * 340,
        r: 0.8 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.5,
      });
    }

    return {
      scene: "crater",
      visitedScenes: { crater: true, engine: false, cockpit: false },
      alien: {
        x: SCENES.crater.defaultSpawn.x,
        y: SCENES.crater.defaultSpawn.y,
        targetX: SCENES.crater.defaultSpawn.x,
        targetY: SCENES.crater.defaultSpawn.y,
        facing: 1,
        walkCycle: 0,
        pose: "cough",
        poseTimer: 1.8,
        blinkTimer: 2.2,
        pendingAction: null,
      },
      hasWrench: false,
      hasFuse: false,
      beaconChecked: false,
      valvePurged: false,
      fuseInserted: false,
      codeSeen: false,
      novaTalkCount: 0,
      dials: [1, 2, 0],
      solved: false,
      rewardGranted: false,
      glitchIntensity: 1.0,
      introTimer: 1.8,
      transition: {
        active: false,
        phase: "idle",
        t: 0,
        nextScene: "crater",
        spawnX: 250,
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
      selectedItem: null,
      dialogue: {
        speaker: "ALIEN",
        text: "Koff… koff… Le vaisseau fume encore et le signal glitch ! Touchez-moi pour ouvrir mes bulles d'action.",
        shownChars: 0,
        timer: 9.0,
        accent: "#38f2e6",
      },
      smoke: [],
      sparks: [],
      steam: [],
      stars,
      confetti: [],
      ripples: [],
      stepSfxCooldown: 0,
      hudRects: [],
      camera: createDefaultSceneCamera("crater"),
      sceneCameras: {
        crater: createDefaultSceneCamera("crater"),
        engine: createDefaultSceneCamera("engine"),
        cockpit: createDefaultSceneCamera("cockpit"),
      },
    };
  }

  function getDramaturgyAct(state) {
    if (state.solved) {
      return {
        act: 3,
        roman: "ACTE IV",
        title: "Vaisseau Stabilisé",
        objective: "Le signal est rétabli ! Célébrez ou repartez explorer.",
        color: "#4ade80",
      };
    }
    if (state.fuseInserted) {
      return {
        act: 2,
        roman: "ACTE III",
        title: "Fréquence du Noyau",
        objective: "Réglez les 3 cadrans du Cockpit sur ▲ Cyan · ● Ambre · ◆ Émeraude.",
        color: "#38f2e6",
      };
    }
    if (state.hasWrench || state.hasFuse || state.valvePurged || state.visitedScenes.engine || state.visitedScenes.cockpit) {
      return {
        act: 1,
        roman: "ACTE II",
        title: "Dans la Brèche",
        objective: !state.valvePurged
          ? "Purgez la valve du Réacteur avec la Clé magnétique."
          : (!state.hasFuse ? "Trouvez un Fusible à plasma dans la boîte noire du Cockpit." : "Insérez le Fusible à plasma dans le boîtier du Réacteur."),
        color: "#ffb703",
      };
    }
    return {
      act: 0,
      roman: "ACTE I",
      title: "Chute & Brouillard",
      objective: "Fouillez l'épave du Cratère pour trouver un outil et entrer dans le vaisseau.",
      color: "#ff5c8a",
    };
  }

  function getHotspotsForScene(state) {
    if (state.scene === "crater") {
      return [
        {
          id: "beacon",
          label: "Balise de détresse",
          hint: state.solved ? "Signal nominal" : "Inspecter le signal",
          x: 112,
          y: 445,
          w: 92,
          h: 132,
          approachX: 222,
          approachY: 562,
          kind: "inspect",
        },
        {
          id: "debris_panel",
          label: state.hasWrench ? "Trappe fouillée" : "Trappe & câble",
          hint: state.hasWrench ? "Déjà récupéré" : "Fouiller les débris",
          x: 418,
          y: 472,
          w: 144,
          h: 95,
          approachX: 486,
          approachY: 565,
          kind: state.hasWrench ? "inspect" : "pickup",
        },
        {
          id: "hull_crack",
          label: "Brèche Réacteur",
          hint: "Tableau 2 · Contre-plongée",
          x: 720,
          y: 356,
          w: 162,
          h: 168,
          approachX: 785,
          approachY: 545,
          kind: "exit",
        },
        {
          id: "canopy_entry",
          label: "Verrière Cockpit",
          hint: "Tableau 3 · Plongée",
          x: 938,
          y: 256,
          w: 168,
          h: 146,
          approachX: 985,
          approachY: 525,
          kind: "exit",
        },
      ];
    }

    if (state.scene === "engine") {
      return [
        {
          id: "steam_valve",
          label: state.valvePurged ? "Valve purgée" : "Valve vapeur",
          hint: state.valvePurged
            ? "Pression retombée"
            : (state.hasWrench ? "Utiliser la Clé magnétique" : "Bloquée par la pression"),
          x: 215,
          y: 332,
          w: 128,
          h: 158,
          approachX: 300,
          approachY: 550,
          kind: "puzzle",
        },
        {
          id: "fuse_box",
          label: state.fuseInserted ? "Boîtier alimenté" : "Boîtier fusibles",
          hint: !state.valvePurged
            ? "Jet de vapeur brûlant !"
            : (state.fuseInserted
              ? "Fusible à plasma actif"
              : (state.hasFuse ? "Insérer le Fusible à plasma" : "Fusible manquant")),
          x: 446,
          y: 374,
          w: 120,
          h: 132,
          approachX: 505,
          approachY: 552,
          kind: "puzzle",
        },
        {
          id: "glitch_core",
          label: "Noyau Glitch",
          hint: state.fuseInserted ? "Lire le code ▲ · ● · ◆" : "Examiner le cœur instable",
          x: 560,
          y: 112,
          w: 220,
          h: 224,
          approachX: 665,
          approachY: 545,
          kind: "inspect",
        },
        {
          id: "exit_crater",
          label: "Vers le Cratère",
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
          id: "exit_cockpit",
          label: "Échelle Cockpit",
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

    // scene === "cockpit"
    return [
      {
        id: "black_box",
        label: state.hasFuse ? "Boîte noire ouverte" : "Boîte noire",
        hint: state.hasFuse ? "Journal de crash lu" : "Ouvrir le compartiment",
        x: 225,
        y: 398,
        w: 136,
        h: 114,
        approachX: 335,
        approachY: 472,
        kind: state.hasFuse ? "inspect" : "pickup",
      },
      {
        id: "nova_holo",
        label: "Hologramme NOVA-9",
        hint: "Parler à l'IA de bord",
        x: 342,
        y: 175,
        w: 162,
        h: 160,
        approachX: 430,
        approachY: 382,
        kind: "talk",
      },
      {
        id: "dial_0",
        label: `Cadran 1 (${GLYPHS[state.dials[0]].symbol})`,
        hint: state.fuseInserted ? "Cliquer pour changer le glyphe" : "Hors tension",
        x: 525,
        y: 228,
        w: 76,
        h: 82,
        approachX: 563,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "dial_1",
        label: `Cadran 2 (${GLYPHS[state.dials[1]].symbol})`,
        hint: state.fuseInserted ? "Cliquer pour changer le glyphe" : "Hors tension",
        x: 612,
        y: 228,
        w: 76,
        h: 82,
        approachX: 650,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "dial_2",
        label: `Cadran 3 (${GLYPHS[state.dials[2]].symbol})`,
        hint: state.fuseInserted ? "Cliquer pour changer le glyphe" : "Hors tension",
        x: 699,
        y: 228,
        w: 76,
        h: 82,
        approachX: 737,
        approachY: 368,
        kind: "dial",
      },
      {
        id: "sync_btn",
        label: state.solved ? "Système synchronisé" : "SYNCHRONISER",
        hint: state.solved ? "Vaisseau réparé !" : "Valider la fréquence",
        x: 565,
        y: 318,
        w: 170,
        h: 44,
        approachX: 650,
        approachY: 382,
        kind: "puzzle",
      },
      {
        id: "exit_crater_top",
        label: "Écoutille Cratère",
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
        id: "exit_engine_top",
        label: "Trappe Réacteur",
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
    const actInfo = getDramaturgyAct(state);
    const act = actInfo.act;

    if (act === 0) {
      return [
        { id: "breathe", icon: "😮‍💨", label: "Souffler", accent: "#ff7aa2" },
        { id: "scan", icon: "📡", label: "Scanner", accent: "#38f2e6" },
        { id: "observe", icon: "🔎", label: "Observer", accent: "#c084fc" },
      ];
    }

    if (act === 1) {
      const bubbles = [
        { id: "scan", icon: "📡", label: "Radar", accent: "#38f2e6" },
      ];
      if (state.scene === "engine" && state.hasWrench && !state.valvePurged) {
        bubbles.push({ id: "use_wrench", icon: "🔧", label: "Purger", accent: "#ffb703" });
      } else if (state.scene === "engine" && state.valvePurged && state.hasFuse && !state.fuseInserted) {
        bubbles.push({ id: "use_fuse", icon: "⚡", label: "Fusible", accent: "#4ade80" });
      } else if (state.hasWrench || state.hasFuse) {
        bubbles.push({ id: "check_bag", icon: "🧰", label: "Outils", accent: "#ffb703" });
      } else {
        bubbles.push({ id: "search_clue", icon: "🧭", label: "Piste", accent: "#ffb703" });
      }
      bubbles.push({ id: "call_nova", icon: "💬", label: "NOVA-9", accent: "#c084fc" });
      return bubbles;
    }

    if (act === 2) {
      const bubbles = [
        { id: "recall_code", icon: "🧠", label: "Code", accent: "#38f2e6" },
      ];
      if (state.scene === "cockpit") {
        bubbles.push({ id: "auto_align", icon: "⚡", label: "Ajuster", accent: "#4ade80" });
      } else {
        bubbles.push({ id: "go_cockpit", icon: "🚀", label: "Cockpit", accent: "#ffb703" });
      }
      bubbles.push({ id: "call_nova", icon: "💬", label: "NOVA-9", accent: "#c084fc" });
      bubbles.push({ id: "scan", icon: "📡", label: "Scanner", accent: "#38f2e6" });
      return bubbles;
    }

    // act === 3 (Solved)
    return [
      { id: "dance", icon: "🎉", label: "Célébrer", accent: "#4ade80" },
      { id: "open_ship", icon: "🏝️", label: "Archipel", accent: "#38f2e6" },
      { id: "replay", icon: "🔄", label: "Rejouer", accent: "#ffb703" },
    ];
  }

  C.stateMod = {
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
