// Moteur principal Assemblage (jeu, rendu Canvas 2D, sauvegardes, scénarios, extensions & boucle).
(async () => {
  const BOOT_DATA = window.__ASSEMBLAGE_BOOT_DATA || {};
  const SCENARIO_META = BOOT_DATA.scenarioMeta || { id: "base", name: "Campagne de base", assetBase: "" };
  const ASSET_BASE = String(SCENARIO_META?.assetBase || "");
  window.ASSEMBLAGE_ASSET_BASE = ASSET_BASE;
  window.ASSEMBLAGE_SCENARIO_ID = String(SCENARIO_META?.id || "base");

  // Découpes courbes Bézier SVG (objectBoundingBox) pour le thème papier découpé D4×D0 (60 FPS mobile)
  (function ensurePaperCutSvgDefs() {
    if (typeof document === "undefined" || !document.body || document.getElementById("assemblage-paper-defs")) return;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.id = "assemblage-paper-defs";
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;";
    svg.innerHTML = `<defs>
      <clipPath id="paper-cut-panel" clipPathUnits="objectBoundingBox">
        <path d="M 0.032,0.012 Q 0.50,0.000 0.968,0.014 Q 0.999,0.032 0.996,0.50 Q 0.998,0.968 0.966,0.989 Q 0.50,1.000 0.032,0.986 Q 0.001,0.966 0.004,0.50 Q 0.002,0.034 0.032,0.012 Z" />
      </clipPath>
      <clipPath id="paper-cut-panel-alt" clipPathUnits="objectBoundingBox">
        <path d="M 0.028,0.015 Q 0.48,0.000 0.966,0.011 Q 0.998,0.030 0.995,0.48 Q 0.999,0.966 0.970,0.986 Q 0.52,1.000 0.034,0.989 Q 0.002,0.970 0.005,0.52 Q 0.001,0.032 0.028,0.015 Z" />
      </clipPath>
      <clipPath id="paper-cut-card-a" clipPathUnits="objectBoundingBox">
        <path d="M 0.06,0.02 Q 0.52,0.00 0.95,0.03 Q 1.00,0.07 0.99,0.52 Q 0.99,0.94 0.94,0.98 Q 0.48,1.00 0.05,0.97 Q 0.00,0.93 0.01,0.48 Q 0.01,0.06 0.06,0.02 Z" />
      </clipPath>
      <clipPath id="paper-cut-card-b" clipPathUnits="objectBoundingBox">
        <path d="M 0.05,0.03 Q 0.48,0.00 0.94,0.02 Q 0.99,0.06 0.99,0.48 Q 1.00,0.93 0.95,0.97 Q 0.52,1.00 0.06,0.98 Q 0.01,0.94 0.01,0.52 Q 0.00,0.07 0.05,0.03 Z" />
      </clipPath>
      <clipPath id="paper-cut-btn" clipPathUnits="objectBoundingBox">
        <path d="M 0.06,0.04 Q 0.50,0.00 0.95,0.05 Q 1.00,0.14 0.99,0.50 Q 1.00,0.88 0.94,0.96 Q 0.50,1.00 0.05,0.95 Q 0.00,0.86 0.01,0.50 Q 0.00,0.12 0.06,0.04 Z" />
      </clipPath>
      <clipPath id="paper-cut-btn-alt" clipPathUnits="objectBoundingBox">
        <path d="M 0.05,0.05 Q 0.50,0.00 0.94,0.04 Q 1.00,0.12 0.99,0.50 Q 1.00,0.86 0.95,0.95 Q 0.50,1.00 0.06,0.96 Q 0.00,0.88 0.01,0.50 Q 0.00,0.14 0.05,0.05 Z" />
      </clipPath>
    </defs>`;
    document.body.prepend(svg);
  })();

  const bootLoadingOverlayEl = document.getElementById("boot-loading-overlay");
  const bootLoadingStatusEl = document.getElementById("boot-loading-status");
  let bootLoadingHidden = false;
  function setBootLoadingStatus(text) {
    if (bootLoadingStatusEl && !bootLoadingHidden && text) {
      bootLoadingStatusEl.textContent = String(text);
    }
  }
  function hideBootLoadingOverlay() {
    if (bootLoadingHidden) return;
    bootLoadingHidden = true;
    if (!bootLoadingOverlayEl) return;
    bootLoadingOverlayEl.classList.add("boot-hidden");
    setTimeout(() => {
      try { bootLoadingOverlayEl.remove(); } catch (_e) {}
    }, 320);
  }

  // Mémorisation et reprise automatique du dernier scénario actif (évite de revenir au scénario d'origine à la réouverture)
  const LAST_SCENARIO_KEY = "assemblage_last_scenario_v1";
  const BOOT_SCENARIO_ID = String(SCENARIO_META?.id || "base");
  try {
    const bootUrlParams = new URLSearchParams(window.location.search);
    const isSwitched = bootUrlParams.get("switched") === "1";
    const isDirect = bootUrlParams.get("direct") === "1";
    const isRestart = bootUrlParams.get("restart") === "1";
    const hasTransferred = Boolean(window.__ASSEMBLAGE_TRANSFERRED_STATE);
    if (isSwitched || isDirect) {
      try { window.localStorage.setItem(LAST_SCENARIO_KEY, BOOT_SCENARIO_ID); } catch (_) {}
      try {
        bootUrlParams.delete("switched");
        bootUrlParams.delete("direct");
        const cleanQs = bootUrlParams.toString();
        const cleanUrl = `${window.location.pathname}${cleanQs ? `?${cleanQs}` : ""}${window.location.hash || ""}`;
        window.history.replaceState({}, "", cleanUrl);
      } catch (_) {}
    } else if (!isRestart && !hasTransferred && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
      let savedSid = "";
      try { savedSid = String(window.localStorage.getItem(LAST_SCENARIO_KEY) || "").trim(); } catch (_) {}
      let targetSid = savedSid;
      if (!targetSid && BOOT_SCENARIO_ID === "base") {
        let defaultSid = String(SCENARIO_META?.defaultScenarioId || "").trim();
        const manifestCandidates = ASSET_BASE
          ? [`${ASSET_BASE}config/scenarios/manifest.json`]
          : ["config/scenarios/manifest.json", "export/web/config/scenarios/manifest.json"];
        for (const mUrl of manifestCandidates) {
          try {
            const mRes = await fetch(mUrl, { cache: "no-store" });
            if (mRes.ok) {
              const mData = await mRes.json();
              if (mData && typeof mData === "object" && Object.prototype.hasOwnProperty.call(mData, "defaultScenarioId")) {
                defaultSid = String(mData.defaultScenarioId || "").trim();
              }
              break;
            }
          } catch (_) {}
        }
        targetSid = defaultSid;
      }
      if (targetSid && targetSid !== BOOT_SCENARIO_ID) {
        const enc = encodeURIComponent(targetSid);
        const candidates = targetSid === "base"
          ? (ASSET_BASE ? [`${ASSET_BASE}index.html`] : ["index.html"])
          : (ASSET_BASE ? [`../${enc}/index.html`] : [`scenarios/${enc}/index.html`, `export/web/scenarios/${enc}/index.html`]);
        for (const c of candidates) {
          try {
            const res = await fetch(c, { method: "HEAD", cache: "no-store" });
            if (res.ok) {
              const sep = c.includes("?") ? "&" : "?";
              window.location.replace(`${c}${sep}switched=1`);
              return;
            }
          } catch (_) {}
        }
        if (savedSid) {
          try { window.localStorage.setItem(LAST_SCENARIO_KEY, BOOT_SCENARIO_ID); } catch (_) {}
        }
      }
    }
  } catch (_) {}

  const GAME_CONFIG = BOOT_DATA.gameConfig || {};
  const app = {
    consts: {
      SCENARIO_META,
      ASSET_BASE,
      CURRENT_SCENARIO_ID: String(SCENARIO_META?.id || "base"),
      BOOT_SCENARIO_ID,
      LAST_SCENARIO_KEY,
      CHUNK_SIZE: 512,
      TILE_COUNT: 8,
      TILE_SIZE: 512 / 8,
      LANDING_CLEAR_RADIUS: 230,
      SHIP_CLICK_RADIUS: 86,
      SHIP_COLLISION_RADIUS: 66,
      ALIEN_RADIUS: 15,
      SHIP_CONTACT_ENTER_DIST: 66 + 15 + 4,
      SHIP_CONTACT_EXIT_DIST: 66 + 15 + 4 + 13,
      ANCHOR_PIXELS_PER_METER: 18,
      DEFAULT_ANCHOR_DISCOVERY_RADIUS_M: 14,
      LEVEL_FILTER_MENU: "menu",
      DOUBLE_TAP_WINDOW_MS: 340,
      SAVE_VERSION: 1,
      DEFAULT_SLOTS: ["slot_1", "slot_2", "slot_3"],
      ID_ALIASES: {},
      AUTOSAVE_INTERVAL_SEC: 5,
      JOY_MAX_RADIUS: 56,
      JOY_DEADZONE: 8,
      ZOOM_FACTORS: [1.0, 0.55, 0.32],
      EXT_FETCH_CONCURRENCY: 6,
      EXT_HTML_CHECK_COOLDOWN_MS: 30000,
      EXT_HTML_AUTO_CHECK_MAX: 40,
      HOT_REFRESH_COOLDOWN_MS: 3000,
      pairKey: (a, b) => (a <= b ? `${a}|${b}` : `${b}|${a}`),
      isTagIngredient: (ing) => String(ing || "").trim().startsWith("#"),
    },
    dom: {},
    data: {
      gameConfig: GAME_CONFIG,
      elementsData: BOOT_DATA.elementsData || { version: 1, elements: [] },
      baseElementsData: BOOT_DATA.elementsData || { version: 1, elements: [] },
      extensionsData: BOOT_DATA.extensionsData || { version: 1, extensions: [] },
      anchorsData: BOOT_DATA.anchorsData || { version: 1, anchors: [] },
      tagsData: BOOT_DATA.tagsData || { version: 1, tags: [] },
      actorsData: BOOT_DATA.actorsData || { version: 1, actors: [] },
      dialoguesData: BOOT_DATA.dialoguesData || { version: 1, dialogues: [] },
      questsData: BOOT_DATA.questsData || { version: 1, quests: [] },
      rewardsData: BOOT_DATA.rewardsData || {},
      visualPacksManifest: BOOT_DATA.visualPacksManifest || { version: 1, packs: [] },
      minigdManifest: BOOT_DATA.minigdManifest || { version: 1, games: [] },
      visualsLibrary: { version: 1, visuals: {} },
      animationsLibrary: { version: 1, symbols: {} },
      lastRemoteSnaps: {
        cfg: "",
        elems: "",
        exts: "",
        anchors: "",
        actors: "",
        dialogues: "",
        quests: "",
        tags: "",
        rewards: "",
        visuals: "",
        minigd: "",
      },
    },
    state: {
      biomes: [],
      activeBiome: null,
      activeBiomeId: "",
      previousBiomeId: null,
      activeBiomeTheme: "astral",
      activeBiomeGeneratorId: "biome_base",
      worldSeed: 4242,
      rockDensity: 1.0,
      crystalDensity: 1.0,
      rockPlantDensity: 1.0,
      biomeScale: 1.0,
      groundColA: [43, 36, 61],
      groundColB: [71, 54, 46],
      groundColC: [33, 56, 56],
      accentRgb: [56, 224, 209],
      elementsList: [],
      maxElementLevel: 1,
      activeLevel1Elements: [],
      maxCollectedChunks: Math.max(0, Math.floor(Number(GAME_CONFIG.maxCollectedChunks ?? 1000))),
      maxDecoratedChunks: Math.max(0, Math.floor(Number(GAME_CONFIG.maxDecoratedChunks ?? 500))),
      moveSpeed: 240,
      deadzonePx: 14,
      craftLongPressMs: 150,
      camSmooth: 6.5,
      camZoom: 1.0,
      archipelLayoutSalt: Math.floor(Math.random() * 0x7fffffff),
      showCompass: true,
      showShipCompassNeedle: true,
      shipTitle: "VAISSEAU",
      shipSubtitle: "Systèmes nominaux • Base (0, 0)",
      exitBtnText: "Sortir",
      viewW: window.innerWidth,
      viewH: window.innerHeight,
      batterySaver: (() => { try { return localStorage.getItem("assemblage_battery_saver_v1") === "1"; } catch (_) { return false; } })(),
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      safeTop: 0,
      safeRight: 0,
      mainLoopReady: false,
      zoomStep: 0,
      currentZoom: 1.0,
      uiOpen: false,
      settingsOpen: false,
      shipViewMode: "hub",
      shipPilotActive: false,
      extTitleCardOpen: false,
      currentTitleCardItem: null,
      extModalOpen: false,
      extModalCloseButtonOnly: false,
      extFrameOpen: false,
      fsPaused: false,
      slotA: "",
      slotB: "",
      inspectedId: "",
      showAllDiscovered: false,
      showCraftHints: false,
      showDescDetails: false,
      showUses: false,
      levelFilter: 0,
      pendingChunkRefresh: false,
      lastCenterKey: "",
      hintDismissed: false,
      useJoystick: false,
      compassAngle: 0,
      isHoveredShip: false,
      shipContactLocked: false,
      isHolding: false,
      moveTouchId: null,
      hasTarget: false,
      targetWorldX: 115,
      targetWorldY: 70,
      clickRippleTime: 0,
      pointerScreenX: 0,
      pointerScreenY: 0,
      lastTouchMs: 0,
      uiCloseInputGuardUntilMs: 0,
      joyActive: false,
      joyTouchId: null,
      joyOriginX: 0,
      joyOriginY: 0,
      joyKnobX: 0,
      joyKnobY: 0,
      joyDirX: 0,
      joyDirY: 0,
      joyMag: 0,
      currentFrameTimeSec: 0,
      alienKnockbackVx: 0,
      alienKnockbackVy: 0,
      alienKnockbackTimer: 0,
      alienHitFlash: 0,
      currentSlotId: "slot_1",
      currentSlotCreatedAt: "",
      bootSaveLoaded: false,
      playTimeSec: 0,
      autosaveDirty: false,
      autosaveTimer: 0,
      lastSavedPosX: 115,
      lastSavedPosY: 70,
      isSwitchingScenario: false,
      p2pSoloSnapshot: null,
      slotBiomeSeeds: {},
      shipPosByBiome: {},
    },
    world: {},
    api: {},
  };
  const SCENARIO_STORAGE_SUFFIX = (SCENARIO_META?.id && SCENARIO_META.id !== "base") ? `${SCENARIO_META.id}_` : "";
  app.consts.SAVE_KEY_PREFIX = `assemblage_save_v1_${SCENARIO_STORAGE_SUFFIX}`;
  app.consts.SAVE_LAST_KEY = SCENARIO_STORAGE_SUFFIX ? `assemblage_last_slot_v1_${SCENARIO_META.id}` : "assemblage_last_slot_v1";
  app.consts.JOYSTICK_STORAGE_KEY = SCENARIO_STORAGE_SUFFIX ? `assemblage_use_joystick_${SCENARIO_META.id}` : "assemblage_use_joystick";

  window.AssemblageMiniGDManifest = app.data.minigdManifest;

  const {
    AssemblageVisuals,
    fetchJsonNoCache,
    extractEmbeddedJsonFromHtml,
    fetchEmbeddedDataFromHtml,
  } = window.AssemblageRuntime.createVisualsLoader({
    getAssetBase: () => ASSET_BASE,
    getManifest: () => app.data.visualPacksManifest,
    setManifest: (m) => { app.data.visualPacksManifest = m; },
    getVisualsLibrary: () => app.data.visualsLibrary,
    getAnimationsLibrary: () => app.data.animationsLibrary,
  });
  app.world.AssemblageVisuals = AssemblageVisuals;
  app.api.fetchJsonNoCache = fetchJsonNoCache;
  app.api.extractEmbeddedJsonFromHtml = extractEmbeddedJsonFromHtml;
  app.api.fetchEmbeddedDataFromHtml = fetchEmbeddedDataFromHtml;

  // En HTTP/HTTPS (ou pop-up blob avec <base href="http...">) : charge les JSON externes en priorité
  const canFetchRemoteJson = (
    window.location.protocol === "http:" ||
    window.location.protocol === "https:" ||
    (window.location.protocol === "blob:" && Boolean(document.querySelector('base[href^="http"]')))
  );
  if (canFetchRemoteJson) {
    setBootLoadingStatus("Chargement de la configuration…");
    const [remoteCfg, remoteElems, remoteExts, remoteAnchors, remoteActors, remoteDialogues, remoteQuests, remoteTags, remoteRewards, remotePacksManifest, remoteScenarioMiniGD, remoteGlobalMiniGD] = await Promise.all([
      fetchJsonNoCache("game_config.json"),
      fetchJsonNoCache("config/elements/elements_data.json"),
      fetchJsonNoCache("config/extensions.json"),
      fetchJsonNoCache("config/anchors.json"),
      fetchJsonNoCache("config/actors.json"),
      fetchJsonNoCache("config/dialogues.json"),
      fetchJsonNoCache("config/quests.json"),
      fetchJsonNoCache("config/tags.json"),
      fetchJsonNoCache("config/rewards.json"),
      fetchJsonNoCache("config/visuals/manifest.json"),
      fetchJsonNoCache("config/minigd_manifest.json"),
      fetchJsonNoCache(`${ASSET_BASE}extensions/minigd/manifest.json`),
    ]);
    const remoteMiniGDManifest = (remoteScenarioMiniGD && Array.isArray(remoteScenarioMiniGD.games)) ? remoteScenarioMiniGD : remoteGlobalMiniGD;
    if (remoteCfg && typeof remoteCfg === "object") {
      Object.assign(GAME_CONFIG, remoteCfg);
      app.data.lastRemoteSnaps.cfg = JSON.stringify(remoteCfg);
    }
    if (remoteElems && Array.isArray(remoteElems.elements)) {
      app.data.elementsData = remoteElems;
      app.data.baseElementsData = remoteElems;
      app.data.lastRemoteSnaps.elems = JSON.stringify(remoteElems);
    }
    if (remoteExts && Array.isArray(remoteExts.extensions)) {
      app.data.extensionsData = remoteExts;
      app.data.lastRemoteSnaps.exts = JSON.stringify(remoteExts);
      if (window.AssemblageMinigdVotes) window.AssemblageMinigdVotes.configureFromExtensions(app.data.extensionsData);
    }
    if (remoteAnchors && Array.isArray(remoteAnchors.anchors)) {
      app.data.anchorsData = remoteAnchors;
      app.data.lastRemoteSnaps.anchors = JSON.stringify(remoteAnchors);
    }
    if (remoteActors && Array.isArray(remoteActors.actors)) {
      app.data.actorsData = remoteActors;
      app.data.lastRemoteSnaps.actors = JSON.stringify(remoteActors);
    }
    if (remoteDialogues && Array.isArray(remoteDialogues.dialogues)) {
      app.data.dialoguesData = remoteDialogues;
      app.data.lastRemoteSnaps.dialogues = JSON.stringify(remoteDialogues);
    }
    if (remoteQuests && Array.isArray(remoteQuests.quests)) {
      app.data.questsData = remoteQuests;
      app.data.lastRemoteSnaps.quests = JSON.stringify(remoteQuests);
    }
    if (remoteTags && Array.isArray(remoteTags.tags)) {
      app.data.tagsData = remoteTags;
      app.data.lastRemoteSnaps.tags = JSON.stringify(remoteTags);
    }
    if (remoteRewards && typeof remoteRewards === "object") {
      app.data.rewardsData = remoteRewards;
      app.data.lastRemoteSnaps.rewards = JSON.stringify(remoteRewards);
    }
    if (remotePacksManifest && Array.isArray(remotePacksManifest.packs)) {
      AssemblageVisuals.setManifest(remotePacksManifest);
      app.data.lastRemoteSnaps.visuals = JSON.stringify(remotePacksManifest);
    }
    if (remoteMiniGDManifest && Array.isArray(remoteMiniGDManifest.games)) {
      app.data.minigdManifest = remoteMiniGDManifest;
      window.AssemblageMiniGDManifest = remoteMiniGDManifest;
      app.data.lastRemoteSnaps.minigd = JSON.stringify(remoteMiniGDManifest);
    }
    await AssemblageVisuals.preloadCore();
  }
  if (!app.data.lastRemoteSnaps.cfg) app.data.lastRemoteSnaps.cfg = JSON.stringify(GAME_CONFIG);
  if (!app.data.lastRemoteSnaps.elems) app.data.lastRemoteSnaps.elems = JSON.stringify(app.data.baseElementsData);
  if (!app.data.lastRemoteSnaps.exts) app.data.lastRemoteSnaps.exts = JSON.stringify(app.data.extensionsData);
  if (window.AssemblageMinigdVotes) window.AssemblageMinigdVotes.configureFromExtensions(app.data.extensionsData);
  if (!app.data.lastRemoteSnaps.anchors) app.data.lastRemoteSnaps.anchors = JSON.stringify(app.data.anchorsData);
  if (!app.data.lastRemoteSnaps.actors) app.data.lastRemoteSnaps.actors = JSON.stringify(app.data.actorsData);
  if (!app.data.lastRemoteSnaps.dialogues) app.data.lastRemoteSnaps.dialogues = JSON.stringify(app.data.dialoguesData);
  if (!app.data.lastRemoteSnaps.quests) app.data.lastRemoteSnaps.quests = JSON.stringify(app.data.questsData);
  if (!app.data.lastRemoteSnaps.tags) app.data.lastRemoteSnaps.tags = JSON.stringify(app.data.tagsData);
  if (!app.data.lastRemoteSnaps.rewards) app.data.lastRemoteSnaps.rewards = JSON.stringify(app.data.rewardsData);
  if (!app.data.lastRemoteSnaps.visuals) app.data.lastRemoteSnaps.visuals = JSON.stringify(app.data.visualPacksManifest);
  if (!app.data.lastRemoteSnaps.minigd) app.data.lastRemoteSnaps.minigd = JSON.stringify(app.data.minigdManifest);

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const hintEl = document.getElementById("hint");
  const toastEl = document.getElementById("toast");
  const overlayEl = document.getElementById("ship-overlay");
  const shipTitleEl = document.getElementById("ship-title");
  const shipStatsEl = document.getElementById("ship-stats");
  const shipBackBtnEl = document.getElementById("ship-back-btn");
  const exitBtnEl = document.getElementById("exit-btn");
  const shipViewHubEl = document.getElementById("ship-view-hub");
  const shipViewCraftEl = document.getElementById("ship-view-craft");
  const shipViewBiomesEl = document.getElementById("ship-view-biomes");
  const shipViewSavesEl = document.getElementById("ship-view-saves");
  const hubBiomeBadgeEl = document.getElementById("hub-biome-badge");
  const hubCraftBtnEl = document.getElementById("hub-craft-btn");
  const hubBiomesBtnEl = document.getElementById("hub-biomes-btn");
  const hubSavesBtnEl = document.getElementById("hub-saves-btn");
  const hubIntegratorMapBtnEl = null;
  const shipHubChoicesRefEl = document.querySelector("#ship-view-hub .hub-choices");
  let hubIntegratorPilotBtnEl = document.getElementById("hub-integrator-pilot-btn");
  if (!hubIntegratorPilotBtnEl && shipHubChoicesRefEl) {
    hubIntegratorPilotBtnEl = document.createElement("button");
    hubIntegratorPilotBtnEl.id = "hub-integrator-pilot-btn";
    hubIntegratorPilotBtnEl.className = "hub-btn integrator-pilot";
    hubIntegratorPilotBtnEl.type = "button";
    hubIntegratorPilotBtnEl.style.display = "none";
    hubIntegratorPilotBtnEl.innerHTML = `<span class="hub-btn-icon">🚀</span><span class="hub-btn-title">PILOTER VAISSEAU</span><span class="hub-btn-sub">Piloter sur la carte</span>`;
    shipHubChoicesRefEl.appendChild(hubIntegratorPilotBtnEl);
  }
  let shipViewIntegratorMapEl = document.getElementById("ship-view-integrator-map");
  const shipCardEl = document.getElementById("ship-card");
  if (!shipViewIntegratorMapEl && shipCardEl) {
    shipViewIntegratorMapEl = document.createElement("div");
    shipViewIntegratorMapEl.id = "ship-view-integrator-map";
    shipViewIntegratorMapEl.innerHTML = `
      <div class="integrator-map-canvas-wrap">
        <canvas id="integrator-map-canvas"></canvas>
      </div>
    `;
    shipCardEl.appendChild(shipViewIntegratorMapEl);
  }
  let shipPilotHudEl = document.getElementById("ship-pilot-hud");
  if (!shipPilotHudEl && document.body) {
    shipPilotHudEl = document.createElement("div");
    shipPilotHudEl.id = "ship-pilot-hud";
    if (canvas && canvas.parentNode === document.body) {
      canvas.insertAdjacentElement("afterend", shipPilotHudEl);
    } else {
      document.body.appendChild(shipPilotHudEl);
    }
  }
  const integratorMapCanvasEl = document.getElementById("integrator-map-canvas");
  const biomesListEl = document.getElementById("biomes-list");
  const savesInfoEl = document.getElementById("saves-info");
  const savesFeedbackEl = document.getElementById("saves-feedback");
  const savesListEl = document.getElementById("saves-list");
  const saveNowBtnEl = document.getElementById("save-now-btn");
  const saveExportBtnEl = document.getElementById("save-export-btn");
  const saveImportBtnEl = document.getElementById("save-import-btn");
  const saveTextBtnEl = document.getElementById("save-text-btn");
  const saveImportInputEl = document.getElementById("save-import-input");
  const slotAEl = document.getElementById("slot-a");
  const slotBEl = document.getElementById("slot-b");
  const assembleBtnEl = document.getElementById("assemble-btn");
  const benchFeedbackEl = document.getElementById("bench-feedback");
  const filterDiscoveredBtnEl = document.getElementById("filter-discovered-btn");
  const craftHintsBtnEl = document.getElementById("craft-hints-btn");
  const lvlBarEl = document.getElementById("lvl-bar");
  const gridWrapEl = document.querySelector("#ship-view-craft .grid-wrap");
  const elementsGridEl = document.getElementById("elements-grid");
  const emptyMsgEl = document.getElementById("empty-msg");
  const descPanelEl = document.getElementById("desc-panel");
  const descTitleEl = document.getElementById("desc-title");
  const descBodyEl = document.getElementById("desc-body");
  const descColRightEl = descPanelEl ? descPanelEl.querySelector(".desc-col-right") : null;
  const descDetailsBtnEl = document.getElementById("desc-details-btn");
  const descDetailsEl = document.getElementById("desc-details");
  const descRecipeEl = document.getElementById("desc-recipe");
  const descUsesBtnEl = document.getElementById("desc-uses-btn");
  const descUsesEl = document.getElementById("desc-uses");
  const descExtActionsEl = document.getElementById("desc-ext-actions");
  const extElementActions = [];
  const descCloseBtnEl = document.getElementById("desc-close-btn");
  const dragGhostEl = document.getElementById("drag-ghost");
  const settingsBtnEl = document.getElementById("settings-btn");
  const settingsOverlayEl = document.getElementById("settings-overlay");
  const settingsCloseBtnEl = document.getElementById("settings-close-btn");
  const joystickToggleEl = document.getElementById("joystick-toggle");
  const settingsAudioRowEl = document.getElementById("settings-audio-row");
  const settingsMusicMuteBtnEl = document.getElementById("settings-music-mute-btn");
  const settingsSfxMuteBtnEl = document.getElementById("settings-sfx-mute-btn");
  const largeTextToggleEl = document.getElementById("large-text-toggle");
  const settingsReturnShipBtnEl = document.getElementById("settings-return-ship-btn");
  const settingsScenarioRowEl = document.getElementById("settings-scenario-row");
  const settingsScenarioSelectEl = document.getElementById("settings-scenario-select");
  const settingsScenarioConfirmEl = document.getElementById("settings-scenario-confirm");
  const settingsScenarioCancelBtnEl = document.getElementById("settings-scenario-cancel-btn");
  const settingsScenarioResumeBtnEl = document.getElementById("settings-scenario-resume-btn");
  const settingsScenarioRestartBtnEl = document.getElementById("settings-scenario-restart-btn");
  const settingsRestartBtnEl = document.getElementById("settings-restart-btn");
  const settingsRestartConfirmEl = document.getElementById("settings-restart-confirm");
  const settingsRestartCancelBtnEl = document.getElementById("settings-restart-cancel-btn");
  const settingsRestartConfirmBtnEl = document.getElementById("settings-restart-confirm-btn");

  // Elements & Recipes index (base + couche d'éléments ajoutés par les extensions actives)
  const extensionElementsByFile = new Map(); // extKey -> Array<Element>
  const knownExtensionElementIdsByExt = new Map(); // extKey -> Set<elementId> (protège l'inventaire si l'extension est temporairement inactive)
  const elementsById = new Map();
  const recipeMap = new Map();
  const tagRecipes = [];
  const level1Elements = [];
  const inventory = new Map();
  const discovered = new Set();
  const crafted = new Set();
  const unlockedRecipes = new Set();
  const collectedChunks = new Map(); // "biomeId|cx,cy" -> bitmask
  const collectedChunkOrder = []; // LRU (plus ancien en tête, plus récent en queue)
  const pinnedChunks = new Map(); // "biomeId|cx,cy" -> Set<ownerKey>
  const failedRecipes = new Set();
  const chunks = new Map();
  const resolvedAnchorsById = new Map();
  const discoveredAnchorsByBiome = new Map();
  const ship = {
    x: 0,
    y: 0,
    rot: -Math.PI * 0.5,
    vx: 0,
    vy: 0,
    isPiloting: false,
    thrusterPower: 0,
    isDrifting: false,
    isBoosting: false,
  };
  const alien = {
    x: 115, y: 70,
    vx: 0, vy: 0,
    facing: Math.PI * 0.25,
    walkCycle: 0,
    distance: 0
  };
  const cam = { x: alien.x, y: alien.y, angle: 0 };
  const lastMoveDir = { x: 0, y: 0, active: false };
  const keys = new Set();
  const extClaimedTouchIds = new Set();
  const activeExtensions = new Map();
  const loadingExtensions = new Set();
  const loadingExtensionFiles = new Map();
  const loadedExtensionHtmlHash = new Map();
  const loadedExtensionDeps = new Map();
  const loadedExtensionStyles = new Map();
  const titleCardQueue = [];
  const titleCardCloseListeners = new Set();
  const extensionStates = new Map();
  const unlockedBiomes = new Set();
  const lockedBiomes = new Set();
  const campaignFlags = new Map();
  const campaignStats = new Map();
  const minigdResults = new Map();
  const biomeStates = new Map();

  Object.assign(app.dom, {
    canvas, ctx, hintEl, toastEl, overlayEl, shipTitleEl, shipStatsEl, shipBackBtnEl, exitBtnEl,
    shipViewHubEl, shipViewCraftEl, shipViewBiomesEl, shipViewSavesEl, shipViewIntegratorMapEl, shipPilotHudEl,
    hubBiomeBadgeEl, hubCraftBtnEl, hubBiomesBtnEl, hubSavesBtnEl, hubIntegratorMapBtnEl, hubIntegratorPilotBtnEl,
    integratorMapCanvasEl,
    biomesListEl, savesInfoEl, savesFeedbackEl, savesListEl,
    saveNowBtnEl, saveExportBtnEl, saveImportBtnEl, saveTextBtnEl, saveImportInputEl,
    slotAEl, slotBEl, assembleBtnEl, benchFeedbackEl,
    filterDiscoveredBtnEl, craftHintsBtnEl,
    lvlBarEl, gridWrapEl, elementsGridEl, emptyMsgEl,
    descPanelEl, descTitleEl, descBodyEl, descColRightEl, descDetailsBtnEl, descDetailsEl,
    descRecipeEl, descUsesBtnEl, descUsesEl, descExtActionsEl, descCloseBtnEl, dragGhostEl,
    settingsBtnEl, settingsOverlayEl, settingsCloseBtnEl, joystickToggleEl,
    settingsAudioRowEl, settingsMusicMuteBtnEl, settingsSfxMuteBtnEl, largeTextToggleEl, settingsReturnShipBtnEl,
    settingsScenarioRowEl, settingsScenarioSelectEl, settingsScenarioConfirmEl,
    settingsScenarioCancelBtnEl, settingsScenarioResumeBtnEl, settingsScenarioRestartBtnEl,
    settingsRestartBtnEl, settingsRestartConfirmEl, settingsRestartCancelBtnEl, settingsRestartConfirmBtnEl,
  });

  Object.assign(app.world, {
    ship, alien, cam, lastMoveDir, chunks, pinnedChunks, collectedChunks, collectedChunkOrder,
    inventory, discovered, crafted, unlockedRecipes, failedRecipes, elementsById, recipeMap, tagRecipes, level1Elements,
    extensionElementsByFile, knownExtensionElementIdsByExt, resolvedAnchorsById, discoveredAnchorsByBiome,
    extensionStates, unlockedBiomes, lockedBiomes, campaignFlags, campaignStats, minigdResults, biomeStates,
    activeExtensions, loadingExtensions, loadedExtensionHtmlHash, loadedExtensionDeps, loadedExtensionStyles,
    extElementActions, extClaimedTouchIds, titleCardQueue, titleCardCloseListeners, keys,
  });

  const {
    elementMatchesIngredient,
    findRecipeResult,
    sanitizeExtensionElement,
    rebuildElementsIndex,
    getActiveElementsSpriteSheetId,
    isPixelSpriteSheet,
    ensureElementsSpriteSheetLoaded,
    getElementSpriteInfo,
    escapeHtmlText,
    renderElementIconHtml,
    getActiveBiomesSpriteSheetId,
    ensureBiomesSpriteSheetLoaded,
    getBiomeSpriteInfo,
    renderBiomeIconHtml,
    formatBiomeInlineHtml,
    formatElementInlineHtml,
    formatRichElementTextHtml,
    enrichDomEmojis,
    refreshWorldAndUiAfterElementsChange,
  } = Object.assign(app.api, window.AssemblageRuntime.createElementsAndSprites(app));

  // Option 1 + 2 : Bitmask par chunk + LRU borné avant repousse + chunks pérennes (habillages)

  function makeChunkMaskKey(biomeId, cx, cy) {
    return `${biomeId}|${cx},${cy}`;
  }
  function getEffectiveCollectedChunksLimit() {
    return Math.max(0, app.state.maxCollectedChunks - pinnedChunks.size);
  }
  function getChunkMask(biomeId, cx, cy) {
    if (pinnedChunks.has(makeChunkMaskKey(biomeId, cx, cy))) return 0x7FFFFFFF;
    if (app.state.maxCollectedChunks <= 0) return 0;
    return collectedChunks.get(makeChunkMaskKey(biomeId, cx, cy)) || 0;
  }
  function enforceCollectedChunksLimit() {
    const limit = getEffectiveCollectedChunksLimit();
    if (limit <= 0) {
      collectedChunks.clear();
      collectedChunkOrder.length = 0;
      return;
    }
    while (collectedChunkOrder.length > limit) {
      const evicted = collectedChunkOrder.shift();
      collectedChunks.delete(evicted);
    }
  }
  function markPickupCollected(biomeId, cx, cy, pickupIdx) {
    const key = makeChunkMaskKey(biomeId, cx, cy);
    if (pinnedChunks.has(key)) return;
    if (getEffectiveCollectedChunksLimit() <= 0 || pickupIdx < 0 || pickupIdx > 30) return;
    const prev = collectedChunks.get(key) || 0;
    collectedChunks.set(key, prev | (1 << pickupIdx));
    const idx = collectedChunkOrder.indexOf(key);
    if (idx >= 0) collectedChunkOrder.splice(idx, 1);
    collectedChunkOrder.push(key);
    enforceCollectedChunksLimit();
  }
  function isChunkPinned(biomeId, cx, cy) {
    return pinnedChunks.has(makeChunkMaskKey(biomeId, cx, cy));
  }
  function isChunkPinnedByOther(biomeId, cx, cy, excludeOwnerKey) {
    const owners = pinnedChunks.get(makeChunkMaskKey(biomeId, cx, cy));
    if (!owners || owners.size === 0) return false;
    for (const ow of owners) {
      if (ow !== excludeOwnerKey) return true;
    }
    return false;
  }
  function getPinnedChunkKeys(biomeId = app.state.activeBiomeId) {
    const prefix = `${String(biomeId || "")}|`;
    const out = [];
    for (const key of pinnedChunks.keys()) {
      if (!key.startsWith(prefix)) continue;
      const parts = key.slice(prefix.length).split(",");
      if (parts.length === 2) {
        out.push({ cx: Number(parts[0]) | 0, cy: Number(parts[1]) | 0 });
      }
    }
    return out;
  }
  function refreshLoadedChunksForKeys(keysSet) {
    if (!keysSet || keysSet.size === 0) return;
    const prefix = `${app.state.activeBiomeId}|`;
    for (const fullKey of keysSet) {
      if (!fullKey.startsWith(prefix)) continue;
      const coordKey = fullKey.slice(prefix.length);
      if (!chunks.has(coordKey)) continue;
      const parts = coordKey.split(",");
      if (parts.length !== 2) continue;
      chunks.set(coordKey, generateChunk(Number(parts[0]) | 0, Number(parts[1]) | 0));
    }
  }
  function setPinnedChunksForOwner(ownerKey, chunkList) {
    const owner = String(ownerKey || "").trim();
    if (!owner) return;
    const touched = new Set();
    for (const [key, owners] of Array.from(pinnedChunks.entries())) {
      if (owners.has(owner)) {
        owners.delete(owner);
        touched.add(key);
        if (owners.size === 0) pinnedChunks.delete(key);
      }
    }
    if (Array.isArray(chunkList)) {
      for (const item of chunkList) {
        if (!item) continue;
        const bid = String(item.biomeId || app.state.activeBiomeId || "");
        if (!bid) continue;
        const cx = Number(item.cx) | 0;
        const cy = Number(item.cy) | 0;
        const key = makeChunkMaskKey(bid, cx, cy);
        let owners = pinnedChunks.get(key);
        if (!owners) {
          owners = new Set();
          pinnedChunks.set(key, owners);
        }
        owners.add(owner);
        touched.add(key);
        if (collectedChunks.has(key)) {
          collectedChunks.delete(key);
          const idx = collectedChunkOrder.indexOf(key);
          if (idx >= 0) collectedChunkOrder.splice(idx, 1);
        }
      }
    }
    enforceCollectedChunksLimit();
    refreshLoadedChunksForKeys(touched);
  }
  function clearPinnedChunksByPrefix(prefix) {
    const p = String(prefix || "");
    if (!p) return;
    const touched = new Set();
    for (const [key, owners] of Array.from(pinnedChunks.entries())) {
      for (const ow of Array.from(owners)) {
        if (ow.startsWith(p)) {
          owners.delete(ow);
          touched.add(key);
        }
      }
      if (owners.size === 0) pinnedChunks.delete(key);
    }
    refreshLoadedChunksForKeys(touched);
  }
  function inspectChunkPickups(biomeId, cx, cy) {
    const bid = String(biomeId || app.state.activeBiomeId || "");
    const cxi = Number(cx) | 0;
    const cyi = Number(cy) | 0;
    if (isChunkPinned(bid, cxi, cyi)) {
      return { remaining: 0, cleared: true, pinned: true };
    }
    if (bid === app.state.activeBiomeId) {
      const coordKey = `${cxi},${cyi}`;
      if (chunks.has(coordKey)) {
        const ch = chunks.get(coordKey);
        const list = Array.isArray(ch?.pickups) ? ch.pickups : [];
        let rem = 0;
        for (let i = 0; i < list.length; i++) {
          if (!list[i].collected) rem++;
        }
        return { remaining: rem, cleared: rem === 0, pinned: false };
      }
      const env = Object.assign({}, getBiomeGeneratorEnv(), { dryRun: true });
      const gen = getActiveBiomeGenerator(env.generator);
      const tmp = (gen && typeof gen.generateChunk === "function") ? gen.generateChunk(cxi, cyi, env) : null;
      const list = Array.isArray(tmp?.pickups) ? tmp.pickups : [];
      let rem = 0;
      for (let i = 0; i < list.length; i++) {
        if (!list[i].collected) rem++;
      }
      return { remaining: rem, cleared: rem === 0, pinned: false };
    }
    return { remaining: 0, cleared: true, pinned: false };
  }
  function isPositionWalkable(wx, wy) {
    const gen = getActiveBiomeGenerator();
    if (gen && typeof gen.isWalkable === "function") {
      return Boolean(gen.isWalkable(wx, wy, getBiomeGeneratorEnv()));
    }
    return true;
  }
  function exportCollectedChunksLRU() {
    if (app.state.maxCollectedChunks <= 0) return [];
    const out = [];
    for (const key of collectedChunkOrder) {
      const mask = collectedChunks.get(key) || 0;
      if (mask <= 0) continue;
      const sep = key.indexOf("|");
      if (sep < 0) continue;
      const bid = key.slice(0, sep);
      const parts = key.slice(sep + 1).split(",");
      if (parts.length === 2) out.push([bid, Number(parts[0]) | 0, Number(parts[1]) | 0, mask]);
    }
    return out;
  }
  function importCollectedChunksLRU(entries) {
    collectedChunks.clear();
    collectedChunkOrder.length = 0;
    if (getEffectiveCollectedChunksLimit() <= 0 || !Array.isArray(entries)) return;
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length !== 4) continue;
      const bid = String(entry[0] || "");
      const cx = Number(entry[1]) | 0;
      const cy = Number(entry[2]) | 0;
      const mask = (Number(entry[3]) | 0) & 0x7FFFFFFF;
      if (!bid || mask <= 0) continue;
      const key = makeChunkMaskKey(bid, cx, cy);
      if (pinnedChunks.has(key)) continue;
      if (!collectedChunks.has(key)) collectedChunkOrder.push(key);
      collectedChunks.set(key, mask);
    }
    enforceCollectedChunksLimit();
  }

  const { LEVEL_FILTER_MENU, DOUBLE_TAP_WINDOW_MS, pairKey } = app.consts;
  let toastTimer = null;

  function showToast(msg, opts = null) {
    const raw = String(msg ?? "");
    if (opts && opts.html) {
      toastEl.innerHTML = raw;
    } else {
      toastEl.innerHTML = formatRichElementTextHtml(raw, 20);
    }
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2300);
  }

  function getQty(id) { return inventory.get(id) || 0; }
  function addItem(id, amount = 1) {
    if (!elementsById.has(id) || amount <= 0) return false;
    const isNew = !discovered.has(id);
    inventory.set(id, getQty(id) + amount);
    discovered.add(id);
    if (typeof emitHostEvent === "function") {
      emitHostEvent("item:added", { id, amount, isNew });
    }
    return isNew;
  }
  function consumeItem(id, amount = 1) {
    const cur = getQty(id);
    if (cur < amount) return false;
    if (cur - amount <= 0) inventory.delete(id);
    else inventory.set(id, cur - amount);
    return true;
  }
  function canAffordPair(a, b) {
    if (!a || !b) return false;
    return a === b ? getQty(a) >= 2 : (getQty(a) >= 1 && getQty(b) >= 1);
  }

  const {
    CHUNK_SIZE,
    TILE_COUNT,
    TILE_SIZE,
    LANDING_CLEAR_RADIUS,
    SHIP_CLICK_RADIUS,
    SHIP_COLLISION_RADIUS,
    ALIEN_RADIUS,
    SHIP_CONTACT_ENTER_DIST,
    SHIP_CONTACT_EXIT_DIST,
  } = app.consts;

  function hexToRgb(hex, fallback) {
    if (typeof hex !== "string") return fallback;
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  const DEFAULT_BIOMES = [
    {
      id: "plaine_astrale",
      name: "Plaines Astrales",
      icon: "🌌",
      description: "Plaines violettes et moussues parsemées de cratères et de spores bioluminescentes.",
      theme: "astral",
      generator: "biome_base",
      worldSeed: Math.floor(Number(GAME_CONFIG.worldSeed ?? 4242)),
      rockDensity: Number(GAME_CONFIG.rockDensity ?? 1.0),
      crystalDensity: Number(GAME_CONFIG.crystalDensity ?? 1.0),
      rockPlantDensity: Number(GAME_CONFIG.rockPlantDensity ?? 1.0),
      biomeScale: Number(GAME_CONFIG.biomeScale ?? 1.0),
      groundColorA: "#2b243d",
      groundColorB: "#47352e",
      groundColorC: "#213838",
      accentColor: "#38e0d1"
    }
  ];
  app.consts.DEFAULT_BIOMES = DEFAULT_BIOMES;

  app.state.biomes = (Array.isArray(GAME_CONFIG.biomes) && GAME_CONFIG.biomes.length > 0)
    ? GAME_CONFIG.biomes
    : DEFAULT_BIOMES;

  function getBiomeById(id) {
    return app.state.biomes.find(b => b && b.id === id) || app.state.biomes[0];
  }

  function getElementBiomeSpawns(el) {
    const out = [];
    const seen = new Set();
    const lvl = Math.max(1, Number(el && el.level) || 1);
    if (el && Array.isArray(el.biomeSpawns)) {
      for (const raw of el.biomeSpawns) {
        if (!raw || typeof raw !== "object") continue;
        const b = String(raw.biome || "").trim();
        if (!b || seen.has(b)) continue;
        seen.add(b);
        const w = Math.max(0.1, Math.min(1000, Number(raw.weight ?? 100) || 100));
        const show = raw.showInBiomeMenu !== undefined ? Boolean(raw.showInBiomeMenu) : true;
        out.push({ biome: b, weight: w, showInBiomeMenu: show });
      }
    } else if (el) {
      let legacy = [];
      if (Array.isArray(el.biomes)) {
        legacy = el.biomes.map(x => String(x || "").trim()).filter(Boolean);
      }
      if (legacy.length === 0 && el.biome) {
        legacy = String(el.biome).split(",").map(x => x.trim()).filter(Boolean);
      }
      for (const b of legacy) {
        if (!seen.has(b)) {
          seen.add(b);
          out.push({ biome: b, weight: 100, showInBiomeMenu: true });
        }
      }
    }
    if (lvl === 1 && out.length === 0) {
      out.push({ biome: "plaine_astrale", weight: 100, showInBiomeMenu: true });
    }
    return out;
  }

  function getElementSpawnForBiome(el, biomeId) {
    const spawns = getElementBiomeSpawns(el);
    if (!biomeId) return spawns[0] || null;
    let allFallback = null;
    for (const sp of spawns) {
      if (sp.biome === biomeId) return sp;
      if (sp.biome === "all" && !allFallback) allFallback = sp;
    }
    return allFallback;
  }

  function getLevel1ElementsForBiome(biomeId) {
    if (!biomeId) return level1Elements.slice();
    return level1Elements.filter(el => Boolean(getElementSpawnForBiome(el, biomeId)));
  }

  function getSpawnableElementsForBiome(biomeId) {
    const filtered = [];
    for (const el of app.state.elementsList) {
      const sp = getElementSpawnForBiome(el, biomeId);
      if (sp) {
        filtered.push(Object.assign({}, el, {
          spawnWeight: Number(sp.weight ?? 100),
          showInBiomeMenu: sp.showInBiomeMenu !== undefined ? Boolean(sp.showInBiomeMenu) : true
        }));
      }
    }
    return filtered;
  }

  function getBiomeMenuElementsForBiome(biomeId) {
    const n1 = [];
    const other = [];
    for (const el of getSpawnableElementsForBiome(biomeId)) {
      if (!el.showInBiomeMenu) continue;
      if (Number(el.level) === 1) n1.push(el);
      else other.push(el);
    }
    other.sort((a, b) => {
      const la = Number(a.level) || 2;
      const lb = Number(b.level) || 2;
      if (la !== lb) return la - lb;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    return { n1, other };
  }

  const {
    DEFAULT_BIOME_GENERATOR,
    loadedBiomeGenHtmlHash,
    loadedBiomeGenDeps,
    normalizeBiomeGeneratorId,
    getBiomeGeneratorUrl,
    hashBiomeGenHtml,
    resolveBiomeRelativeUrl,
    getBiomeLoadingUi,
    fallbackBiomeLoadingUi,
    ensureBiomeGeneratorLoaded,
    getActiveBiomeGenerator,
  } = window.AssemblageRuntime.createBiomeLoader({
    defaultGeneratorId: "biome_base",
    getAssetBase: () => ASSET_BASE,
    getActiveBiomeGeneratorId: () => app.state.activeBiomeGeneratorId,
  });
  app.world.loadedBiomeGenHtmlHash = loadedBiomeGenHtmlHash;
  app.world.loadedBiomeGenDeps = loadedBiomeGenDeps;

  const {
    getActorModule,
    ensureActorScriptLoaded,
    ensureActorsLoadedForList,
    reloadModifiedActorScripts,
  } = window.AssemblageRuntime.createActorLoader({
    getAssetBase: () => ASSET_BASE,
  });

  app.state.activeBiome = getBiomeById(String(GAME_CONFIG.activeBiomeId || app.state.biomes[0].id));
  app.state.activeBiomeId = app.state.activeBiome.id;
  app.state.previousBiomeId = null;
  app.state.activeBiomeTheme = app.state.activeBiome.theme || "astral";
  app.state.activeBiomeGeneratorId = normalizeBiomeGeneratorId(app.state.activeBiome.generator);
  app.state.worldSeed = Math.floor(Number(app.state.activeBiome.worldSeed ?? 4242));
  app.state.rockDensity = Math.max(0, Math.min(2.5, Number(app.state.activeBiome.rockDensity ?? 1.0)));
  app.state.crystalDensity = Math.max(0, Math.min(2.5, Number(app.state.activeBiome.crystalDensity ?? 1.0)));
  app.state.rockPlantDensity = Math.max(0, Math.min(2.5, Number(app.state.activeBiome.rockPlantDensity ?? (app.state.activeBiomeId === "plaine_astrale" ? 1.0 : 0.0))));
  app.state.biomeScale = Math.max(0.25, Math.min(4.0, Number(app.state.activeBiome.biomeScale ?? 1.0)));
  app.state.groundColA = hexToRgb(app.state.activeBiome.groundColorA, [43, 36, 61]);
  app.state.groundColB = hexToRgb(app.state.activeBiome.groundColorB, [71, 54, 46]);
  app.state.groundColC = hexToRgb(app.state.activeBiome.groundColorC, [33, 56, 56]);
  app.state.accentRgb = hexToRgb(app.state.activeBiome.accentColor, [56, 224, 209]);
  app.state.activeLevel1Elements = getSpawnableElementsForBiome(app.state.activeBiomeId);
  app.state.shipViewMode = "hub";

  const THEME_FALLBACK_PALETTES = {
    volcanic:    { groundA: [38, 22, 20], groundB: [61, 30, 20], groundC: [28, 26, 36], accent: [255, 106, 43] },
    glacial:     { groundA: [26, 42, 61], groundB: [39, 63, 89], groundC: [22, 51, 66], accent: [123, 227, 255] },
    fungal:      { groundA: [26, 38, 31], groundB: [44, 31, 54], groundC: [23, 51, 42], accent: [182, 109, 255] },
    marais:      { groundA: [34, 51, 38], groundB: [59, 58, 38], groundC: [22, 43, 41], accent: [155, 229, 100] },
    plaine_jeux: { groundA: [28, 45, 59], groundB: [41, 60, 77], groundC: [27, 58, 58], accent: [94, 242, 214] },
    default:     { groundA: [43, 36, 61], groundB: [71, 54, 46], groundC: [33, 56, 56], accent: [56, 224, 209] },
  };
  app.consts.THEME_FALLBACK_PALETTES = THEME_FALLBACK_PALETTES;

  function applyActiveBiomeParams(biomeId) {
    const nextBiome = getBiomeById(biomeId);
    const nextGenId = normalizeBiomeGeneratorId(nextBiome.generator);
    if (app.state.activeBiomeId && nextBiome && nextBiome.id && nextBiome.id !== app.state.activeBiomeId) {
      app.state.previousBiomeId = app.state.activeBiomeId;
      if (nextGenId === "biome_plaine_jeux" || nextGenId === "biome_archipel" || nextBiome.id === "archipel_corallien") {
        app.state.archipelLayoutSalt = (app.state.archipelLayoutSalt + 1 + Math.floor(Math.random() * 9973)) >>> 0;
      }
    }
    app.state.activeBiome = nextBiome;
    app.state.activeBiomeId = nextBiome.id;
    app.state.activeBiomeTheme = nextBiome.theme || "astral";
    app.state.activeBiomeGeneratorId = nextGenId;
    app.state.worldSeed = Math.floor(Number(nextBiome.worldSeed ?? 4242));
    app.state.rockDensity = Math.max(0, Math.min(2.5, Number(nextBiome.rockDensity ?? 1.0)));
    app.state.crystalDensity = Math.max(0, Math.min(2.5, Number(nextBiome.crystalDensity ?? 1.0)));
    app.state.rockPlantDensity = Math.max(0, Math.min(2.5, Number(nextBiome.rockPlantDensity ?? (nextBiome.id === "plaine_astrale" ? 1.0 : 0.0))));
    app.state.biomeScale = Math.max(0.25, Math.min(4.0, Number(nextBiome.biomeScale ?? 1.0)));
    const fb = THEME_FALLBACK_PALETTES[app.state.activeBiomeTheme] || THEME_FALLBACK_PALETTES.default;
    app.state.groundColA = hexToRgb(nextBiome.groundColorA, fb.groundA);
    app.state.groundColB = hexToRgb(nextBiome.groundColorB, fb.groundB);
    app.state.groundColC = hexToRgb(nextBiome.groundColorC, fb.groundC);
    app.state.accentRgb = hexToRgb(nextBiome.accentColor, fb.accent);
    app.state.activeLevel1Elements = getSpawnableElementsForBiome(app.state.activeBiomeId);
    resolveAnchors();
    if (!app.state.suppressAutoBiomeLoad && typeof ensureBiomeGeneratorLoaded === "function" && (!window.AssemblageBiomeGenerators || !window.AssemblageBiomeGenerators[app.state.activeBiomeGeneratorId])) {
      const targetGenId = app.state.activeBiomeGeneratorId;
      ensureBiomeGeneratorLoaded(targetGenId).then((loaded) => {
        if (app.state.isProgressiveChunkLoading || (app.state.shipFlightAnim && app.state.shipFlightAnim.phase === "transit" && !app.state.shipFlightAnim.swapDone)) {
          return;
        }
        if (loaded && app.state.activeBiomeGeneratorId === targetGenId && typeof chunks !== "undefined" && typeof updateChunks === "function" && typeof alien !== "undefined") {
          resolveAnchors();
          if (typeof clearAllChunkActors === "function") clearAllChunkActors();
          chunks.clear();
          app.state.lastCenterKey = "";
          updateChunks(alien.x, alien.y);
          requestPausedRedraw();
          if (typeof ensureActorsLoadedForList === "function" && hostActorsApi) {
            ensureActorsLoadedForList(hostActorsApi.getForBiome(app.state.activeBiomeId)).catch(() => {});
          }
          if (typeof syncBiomeDefaultParallax25D === "function") {
            syncBiomeDefaultParallax25D();
          }
        }
      }).finally(() => {
        if (typeof getBiomeLoadingUi === "function") {
          const loadingUi = getBiomeLoadingUi(targetGenId);
          if (loadingUi && !app.state.isProgressiveChunkLoading) loadingUi.hide();
        }
      });
    }
    if (typeof syncBiomeDefaultParallax25D === "function") {
      syncBiomeDefaultParallax25D();
    }
  }

  const { ANCHOR_PIXELS_PER_METER, DEFAULT_ANCHOR_DISCOVERY_RADIUS_M } = app.consts;

  const {
    getDiscoveredAnchorSet,
    discoverAnchor,
    isAnchorDiscovered,
    getDiscoveredAnchors,
    exportDiscoveredAnchorsObj,
    importDiscoveredAnchorsObj,
    hashAnchorSeed,
    nextAnchorPrng,
    anchorMatchesBiome,
    resolveAnchors,
    getDistanceToAnchorMeters,
  } = Object.assign(app.api, window.AssemblageRuntime.createAnchorsManager(app));

  applyActiveBiomeParams(app.state.activeBiomeId);

  function applyGameConfigParams() {
    app.state.maxCollectedChunks = Math.max(0, Math.floor(Number(GAME_CONFIG.maxCollectedChunks ?? 1000)));
    app.state.maxDecoratedChunks = Math.max(0, Math.floor(Number(GAME_CONFIG.maxDecoratedChunks ?? 500)));
    enforceCollectedChunksLimit();
    app.state.biomes = (Array.isArray(GAME_CONFIG.biomes) && GAME_CONFIG.biomes.length > 0)
      ? GAME_CONFIG.biomes
      : DEFAULT_BIOMES;
    app.state.moveSpeed = Math.max(60, Math.min(800, Number(GAME_CONFIG.moveSpeed ?? 240)));
    app.state.deadzonePx = Math.max(0, Math.min(120, Number(GAME_CONFIG.deadzonePx ?? 14)));
    app.state.craftLongPressMs = Math.max(0, Math.min(800, Math.round(Number(GAME_CONFIG.craftLongPressMs ?? 150))));
    app.state.camSmooth = Math.max(1, Math.min(25, Number(GAME_CONFIG.cameraSmoothing ?? 6.5)));
    app.state.camZoom = Math.max(0.4, Math.min(2.5, Number(GAME_CONFIG.cameraZoom ?? 1.0)));
    app.state.showCompass = GAME_CONFIG.showCompass !== false;
    app.state.shipTitle = String(GAME_CONFIG.shipTitle || "VAISSEAU");
    app.state.shipSubtitle = String(GAME_CONFIG.shipSubtitle || "Systèmes nominaux • Base (0, 0)");
    app.state.exitBtnText = String(GAME_CONFIG.exitButtonText || "Sortir");
    shipTitleEl.textContent = app.state.shipTitle;
    exitBtnEl.setAttribute("aria-label", app.state.exitBtnText);
    if (window.AssemblageBiomeIntegrator && typeof window.AssemblageBiomeIntegrator.invalidateCache === "function") {
      window.AssemblageBiomeIntegrator.invalidateCache();
    }
    applyActiveBiomeParams(app.state.activeBiomeId);
  }

  function isIntegratedBiome(b) {
    if (!b || typeof b !== "object") return false;
    if (b.isIntegrator === true) return true;
    const gen = String(b.generator || "").trim().toLowerCase();
    return gen === "integrator/biome_integrator" || gen === "biome_integrator";
  }

  function setShipPosition(nx, ny, opts = {}) {
    let x = Number.isFinite(Number(nx)) ? Number(nx) : 0;
    let y = Number.isFinite(Number(ny)) ? Number(ny) : 0;
    const apiInt = window.AssemblageBiomeIntegrator;
    if (isIntegratedBiome(app.state.activeBiome) && apiInt && typeof apiInt.buildLayout === "function" && typeof apiInt.wrapWorldPos === "function") {
      const layout = apiInt.buildLayout(GAME_CONFIG.biomeIntegrator || {}, app.state.biomes);
      const wrapped = apiInt.wrapWorldPos(x, y, layout, 140);
      x = wrapped.x;
      y = wrapped.y;
    }
    ship.x = x;
    ship.y = y;
    if (app.state.activeBiomeId) {
      app.state.shipPosByBiome[app.state.activeBiomeId] = { x, y };
    }
    if (opts && opts.moveAlien) {
      alien.x = x + 115;
      alien.y = y + 70;
      alien.vx = 0;
      alien.vy = 0;
      if (opts.snapCamera !== false) {
        cam.x = alien.x;
        cam.y = alien.y;
      }
      app.state.hasTarget = false;
      app.state.shipContactLocked = false;
    }
    if (opts && opts.clearChunks) {
      chunks.clear();
      app.state.lastCenterKey = "";
      app.state.pendingChunkRefresh = false;
      if (typeof clearAllChunkActors === "function") clearAllChunkActors();
      updateChunks(alien.x, alien.y);
    }
    app.state.autosaveDirty = true;
  }

  function playShipFlightSfx(kind) {
    try {
      const ha = (app.world && app.world.hostAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.hostAudio) || null;
      if (ha && typeof ha.isSfxMuted === "function" && ha.isSfxMuted()) {
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = (ha && typeof ha.getContext === "function")
        ? ha.getContext({ channel: "sfx" })
        : new AC();
      if (!ac) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const now = ac.currentTime;

      // 1. Turbine plasma sci-fi (duo sawtooth + quinte triangle filtrée résonante)
      const osc = ac.createOscillator();
      const oscHarm = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();
      osc.type = kind === "takeoff" ? "sawtooth" : "triangle";
      oscHarm.type = "sine";
      filter.type = "lowpass";
      filter.Q.setValueAtTime(3.2, now);

      // 2. Souffle propulseur filtré
      const noiseDur = kind === "takeoff" ? 1.05 : 0.92;
      const noiseLen = Math.max(256, Math.floor(ac.sampleRate * noiseDur));
      const nBuf = ac.createBuffer(1, noiseLen, ac.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) nData[i] = Math.random() * 2 - 1;
      const nSrc = ac.createBufferSource();
      nSrc.buffer = nBuf;
      const nFlt = ac.createBiquadFilter();
      nFlt.type = "bandpass";
      nFlt.Q.setValueAtTime(1.4, now);
      const nGain = ac.createGain();

      if (kind === "takeoff") {
        osc.frequency.setValueAtTime(68, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.98);
        oscHarm.frequency.setValueAtTime(136, now);
        oscHarm.frequency.exponentialRampToValueAtTime(720, now + 0.98);
        filter.frequency.setValueAtTime(240, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.98);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.06);

        nFlt.frequency.setValueAtTime(320, now);
        nFlt.frequency.exponentialRampToValueAtTime(2200, now + 0.95);
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.065, now + 0.22);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
      } else {
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(62, now + 0.85);
        oscHarm.frequency.setValueAtTime(620, now);
        oscHarm.frequency.exponentialRampToValueAtTime(124, now + 0.85);
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(200, now + 0.85);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.082, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);

        nFlt.frequency.setValueAtTime(1900, now);
        nFlt.frequency.exponentialRampToValueAtTime(380, now + 0.82);
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.055, now + 0.15);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.90);

        // Petit verrouillage sas pneumatique en fin d'atterrissage
        const lockOsc = ac.createOscillator();
        const lockG = ac.createGain();
        lockOsc.type = "sine";
        lockOsc.frequency.setValueAtTime(520, now + 0.78);
        lockOsc.frequency.exponentialRampToValueAtTime(880, now + 0.88);
        lockG.gain.setValueAtTime(0.0001, now + 0.78);
        lockG.gain.linearRampToValueAtTime(0.045, now + 0.80);
        lockG.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
        lockOsc.connect(lockG);
        lockG.connect(ac.destination);
        lockOsc.start(now + 0.78);
        lockOsc.stop(now + 0.98);
      }
      osc.connect(filter);
      oscHarm.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      nSrc.connect(nFlt);
      nFlt.connect(nGain);
      nGain.connect(ac.destination);
      osc.start(now);
      oscHarm.start(now);
      nSrc.start(now);
      osc.stop(now + 1.12);
      oscHarm.stop(now + 1.12);
    } catch (_e) {}
  }

  function setShipFlightBodyClasses(active, warp) {
    if (typeof document === "undefined" || !document.body) return;
    document.body.classList.toggle("assemblage-ship-flight-active", Boolean(active));
    document.body.classList.toggle("assemblage-ship-flight-warp", Boolean(warp));
  }

  function startShipFlightTransition(toX, toY, opts = {}) {
    if (app.state.shipPilotActive) {
      stopShipPilot({ land: false });
    }
    if (app.state.shipFlightAnim && typeof app.state.shipFlightAnim.resolveFlight === "function") {
      try { app.state.shipFlightAnim.resolveFlight({ completed: false, replaced: true }); } catch (_e) {}
    }
    const tx = Number.isFinite(Number(toX)) ? Number(toX) : Number(ship.x || 0);
    const ty = Number.isFinite(Number(toY)) ? Number(toY) : Number(ship.y || 0);
    const stars = [];
    for (let i = 0; i < 60; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.7 + Math.random() * 1.6,
        len: 14 + Math.random() * 34,
        alpha: 0.35 + Math.random() * 0.65,
      });
    }
    if (Math.hypot(cam.x - ship.x, cam.y - ship.y) > 900) {
      cam.x = ship.x;
      cam.y = ship.y;
      updateChunks(ship.x, ship.y);
    }
    cancelActivePointer();
    alien.vx = 0;
    alien.vy = 0;
    app.state.hasTarget = false;
    app.state.shipContactLocked = true;
    const skipTakeoffLift = Boolean(opts.skipTakeoffLift ?? isActiveSpaceshipHidden());
    const takeoffEnd = skipTakeoffLift ? 0.35 : 1.05;
    const minTransitDur = Number.isFinite(Number(opts.minTransitDur))
      ? Math.max(0.15, Number(opts.minTransitDur))
      : 0.40;
    setInteractionsLocked("ship_flight", true);
    setShipFlightBodyClasses(true, false);

    return new Promise((resolve) => {
      app.state.shipFlightAnim = {
        t: 0,
        phase: "takeoff",
        takeoffEnd,
        minTransitDur,
        transitElapsed: 0,
        landingElapsed: 0,
        landingDur: 1.10,
        skipTakeoffLift,
        skipLandingDrop: false,
        fromX: Number(ship.x || 0),
        fromY: Number(ship.y || 0),
        toX: tx,
        toY: ty,
        hasCustomSwap: typeof opts.onTransitSwap === "function",
        onTransitSwap: typeof opts.onTransitSwap === "function" ? opts.onTransitSwap : null,
        swapped: false,
        swapDone: false,
        landingSfxPlayed: false,
        altitude: 0,
        thrusterPower: 0,
        shake: 0,
        dustProgress: 0,
        fadeAlpha: 0,
        alienAlpha: 0,
        destinationLabel: String(opts.destinationLabel || "Planète"),
        destinationHtml: String(opts.destinationHtml || opts.destinationLabel || "Planète"),
        destinationAccent: String(opts.destinationAccent || "").trim(),
        showArrivalToast: opts.showArrivalToast !== false,
        stars,
        resolveFlight: resolve,
      };
      playShipFlightSfx("takeoff");
      const ba = (app.world && app.world.biomeAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio) || null;
      if (ba && typeof ba.triggerFlightPhase === "function") ba.triggerFlightPhase("takeoff");
    });
  }

  function updateShipFlightAnim(dt) {
    const f = app.state.shipFlightAnim;
    if (!f) return false;
    f.t += dt;
    const baseZoom = getTargetZoom();
    const camT = 1 - Math.exp(-8 * dt);

    if (f.phase === "takeoff") {
      if (f.t < f.takeoffEnd) {
        if (f.skipTakeoffLift) {
          f.altitude = 0;
          f.thrusterPower = 0;
          f.shake = 0;
          f.dustProgress = 0;
          f.alienAlpha = 0;
          f.fadeAlpha = clamp(f.t / Math.max(0.1, f.takeoffEnd), 0, 1);
        } else {
          const lift = f.t <= 0.22 ? 0 : Math.pow((f.t - 0.22) / Math.max(0.01, f.takeoffEnd - 0.22), 2.4);
          f.altitude = clamp(lift, 0, 1);
          f.thrusterPower = f.t <= 0.22 ? (f.t / 0.22) : 1.0;
          f.shake = f.t <= 0.45 ? (1 - f.t / 0.45) * 6.0 : 0;
          f.dustProgress = clamp(f.t / 0.78, 0, 1);
          f.fadeAlpha = f.t > 0.74 ? clamp((f.t - 0.74) / Math.max(0.01, f.takeoffEnd - 0.74), 0, 1) : 0;
          f.alienAlpha = 0;
          cam.x = lerp(cam.x, ship.x, camT);
          cam.y = lerp(cam.y, ship.y, camT);
          app.state.currentZoom = lerp(app.state.currentZoom, baseZoom * (1 - 0.22 * f.altitude), camT);
        }
        setShipFlightBodyClasses(true, f.fadeAlpha > 0.15);
        return true;
      }
      f.phase = "transit";
      const baTransit = (app.world && app.world.biomeAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio) || null;
      if (baTransit && typeof baTransit.triggerFlightPhase === "function") baTransit.triggerFlightPhase("transit");
    }

    if (f.phase === "transit") {
      f.transitElapsed += dt;
      f.altitude = 1;
      f.thrusterPower = 1;
      f.shake = 0;
      f.dustProgress = 0;
      f.fadeAlpha = 1;
      f.alienAlpha = 0;
      setShipFlightBodyClasses(true, true);
      if (!f.swapped) {
        f.swapped = true;
        if (f.hasCustomSwap) {
          Promise.resolve()
            .then(() => f.onTransitSwap())
            .catch((err) => {
              console.warn("[ShipFlight] onTransitSwap error:", err);
              return null;
            })
            .then((res) => {
              if (app.state.shipFlightAnim !== f) return;
              const hideShipNow = Boolean((res && res.skipLandingDrop) || isActiveSpaceshipHidden());
              f.skipLandingDrop = hideShipNow;
              f.landingDur = hideShipNow ? 0.34 : 1.10;
              cam.x = ship.x;
              cam.y = ship.y;
              const z = getTargetZoom();
              app.state.currentZoom = hideShipNow ? z : (z * 0.78);
              f.swapDone = true;
            });
        } else {
          setShipPosition(f.toX, f.toY, { moveAlien: true, clearChunks: true });
          saveCurrentSlot(true);
          cam.x = ship.x;
          cam.y = ship.y;
          app.state.currentZoom = baseZoom * 0.78;
          f.swapDone = true;
        }
      }
      if (!f.swapDone || f.transitElapsed < f.minTransitDur) {
        return true;
      }
      f.phase = "landing";
      f.landingElapsed = 0;
    }

    if (f.phase === "landing") {
      if (!f.landingSfxPlayed) {
        f.landingSfxPlayed = true;
        playShipFlightSfx("landing");
        const baLand = (app.world && app.world.biomeAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio) || null;
        if (baLand && typeof baLand.triggerFlightPhase === "function") baLand.triggerFlightPhase("landing");
      }
      f.landingElapsed += dt;
      const lt = f.landingElapsed;
      if (lt < f.landingDur) {
        if (f.skipLandingDrop) {
          f.fadeAlpha = clamp(1 - lt / Math.max(0.1, f.landingDur * 0.85), 0, 1);
          f.altitude = 0;
          f.thrusterPower = 0;
          f.dustProgress = 0;
          f.shake = 0;
          f.alienAlpha = 1;
        } else {
          const descentDur = 0.82;
          f.fadeAlpha = lt < 0.26 ? clamp(1 - lt / 0.26, 0, 1) : 0;
          const u = clamp(lt / descentDur, 0, 1);
          f.altitude = Math.pow(1 - u, 2.5);
          f.thrusterPower = lt < descentDur
            ? (0.35 + 0.65 * (1 - u * 0.5))
            : clamp(1 - (lt - descentDur) / 0.18, 0, 1);
          if (lt >= descentDur) {
            f.dustProgress = clamp((lt - descentDur) / 0.28, 0, 1);
            f.shake = lt < descentDur + 0.2 ? (1 - (lt - descentDur) / 0.2) * 5.5 : 0;
          } else {
            f.dustProgress = 0;
            f.shake = 0;
          }
          f.alienAlpha = lt >= descentDur + 0.03 ? clamp((lt - (descentDur + 0.03)) / 0.25, 0, 1) : 0;
          const targetCamX = lt >= descentDur + 0.03 ? alien.x : ship.x;
          const targetCamY = lt >= descentDur + 0.03 ? alien.y : ship.y;
          cam.x = lerp(cam.x, targetCamX, camT);
          cam.y = lerp(cam.y, targetCamY, camT);
          app.state.currentZoom = lerp(app.state.currentZoom, baseZoom * (1 - 0.22 * f.altitude), camT);
        }
        setShipFlightBodyClasses(true, f.fadeAlpha > 0.15);
        return true;
      }
    }

    app.state.shipFlightAnim = null;
    app.state.shipContactLocked = false;
    setInteractionsLocked("ship_flight", false);
    setShipFlightBodyClasses(false, false);
    if (f.showArrivalToast) {
      showToast(`🛸 Atterrissage : ${f.destinationHtml} !`, { html: true });
    }
    emitHostEvent("ship:flight_ended", { biomeId: app.state.activeBiomeId });
    if (titleCardQueue.length > 0 && !app.state.extTitleCardOpen) {
      showNextTitleCard();
    }
    if (typeof f.resolveFlight === "function") {
      try { f.resolveFlight({ completed: true }); } catch (_e) {}
    }
    return false;
  }

  exitBtnEl.textContent = "✕";
  exitBtnEl.classList.add("icon-close-lg");
  applyGameConfigParams();

  const BATTERY_SAVER_STORAGE_KEY = "assemblage_battery_saver_v1";
  function computeTargetDpr() {
    const raw = window.devicePixelRatio || 1;
    if (app.state.batterySaver) return Math.min(raw, 1.25);
    const isCoarseMobile = Boolean(
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      (navigator.maxTouchPoints > 0 && Math.min(window.innerWidth || 0, window.innerHeight || 0) <= 900)
    );
    return Math.min(raw, isCoarseMobile ? 1.5 : 2);
  }
  function setBatterySaver(enabled, showFeedback = false) {
    const next = Boolean(enabled);
    app.state.batterySaver = next;
    try { localStorage.setItem(BATTERY_SAVER_STORAGE_KEY, next ? "1" : "0"); } catch (_) {}
    resize();
    if (showFeedback && typeof showToast === "function") {
      showToast(next ? "🔋 Mode Éco batterie activé (30 FPS)" : "⚡ Mode fluide activé (60 FPS)");
    }
  }
  app.api.setBatterySaver = setBatterySaver;
  app.api.isBatterySaver = () => Boolean(app.state.batterySaver);

  function resize() {
    app.state.viewW = window.innerWidth;
    app.state.viewH = window.innerHeight;
    app.state.dpr = computeTargetDpr();
    const rootStyle = getComputedStyle(document.documentElement);
    app.state.safeTop = parseFloat(rootStyle.getPropertyValue("--sat")) || 0;
    app.state.safeRight = parseFloat(rootStyle.getPropertyValue("--sar")) || 0;
    app.state.safeLeft = parseFloat(rootStyle.getPropertyValue("--sal")) || 0;
    app.state.safeBottom = parseFloat(rootStyle.getPropertyValue("--sab")) || 0;
    canvas.width = Math.floor(app.state.viewW * app.state.dpr);
    canvas.height = Math.floor(app.state.viewH * app.state.dpr);
    if (app.state.mainLoopReady && isGamePaused() && pausedFrameRendered) {
      pausedFrameRendered = false;
      scheduleMainFrame();
    }
  }

  function getSettingsSafeZone() {
    const safeTop = app.state.safeTop || 0;
    const safeLeft = app.state.safeLeft || 0;
    const safeRight = app.state.safeRight || 0;
    const safeBottom = app.state.safeBottom || 0;
    const vw = app.state.viewW || window.innerWidth || 1024;
    const size = vw <= 720 ? 46 : 44;
    const gap = 10;
    const left = Math.max(12, Math.ceil(safeLeft));
    const top = Math.max(12, Math.ceil(safeTop));
    return {
      left,
      top,
      size,
      gap,
      clearLeft: left + size + gap,
      clearTop: top + size + gap,
      safeTop,
      safeLeft,
      safeRight,
      safeBottom,
    };
  }
  window.AssemblageRuntime = window.AssemblageRuntime || {};
  window.AssemblageRuntime.getSettingsSafeZone = getSettingsSafeZone;
  window.AssemblageRuntime.getBiomeState = (key) => {
    const k = String(key || "").trim();
    return (k && biomeStates.has(k)) ? biomeStates.get(k) : null;
  };
  window.AssemblageRuntime.setBiomeState = (key, val) => {
    const k = String(key || "").trim();
    if (!k) return;
    if (val && typeof val === "object") {
      biomeStates.set(k, val);
    } else {
      biomeStates.delete(k);
    }
    app.state.autosaveDirty = true;
  };
  app.api.getSettingsSafeZone = getSettingsSafeZone;
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => {
    resize();
    setTimeout(resize, 120);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
  }
  resize();

  // Deterministic PRNG (Mulberry32)
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerpAngle(a, b, t) {
    const twoPi = Math.PI * 2;
    const diff = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
    return a + diff * t;
  }
  function rgbStr(c, a = 1) {
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  }

  function worldToScreenPos(wx, wy) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    let rx = dx;
    let ry = dy;
    if (cam.angle) {
      const c = Math.cos(cam.angle);
      const s = Math.sin(cam.angle);
      rx = dx * c - dy * s;
      ry = dx * s + dy * c;
    }
    return {
      x: app.state.viewW * 0.5 + rx * app.state.currentZoom,
      y: app.state.viewH * 0.5 + ry * app.state.currentZoom,
    };
  }

  function isPointNearScreenEdge(wx, wy, marginPx = 72) {
    const sp = worldToScreenPos(wx, wy);
    return (
      sp.x <= marginPx ||
      sp.x >= app.state.viewW - marginPx ||
      sp.y <= marginPx ||
      sp.y >= app.state.viewH - marginPx
    );
  }

  function stopAlienMovement() {
    alien.vx = 0;
    alien.vy = 0;
    app.state.hasTarget = false;
    app.state.isHolding = false;
    app.state.joyActive = false;
    app.state.joyDirX = 0;
    app.state.joyDirY = 0;
    app.state.joyMag = 0;
  }

  function applyAlienKnockback(dx, dy, distPx = 46, opts = null) {
    stopAlienMovement();
    const len = Math.hypot(dx, dy);
    if (len > 0.001) {
      const speed = Math.max(120, distPx * 6.2);
      app.state.alienKnockbackVx = (dx / len) * speed;
      app.state.alienKnockbackVy = (dy / len) * speed;
      app.state.alienKnockbackTimer = (opts && Number.isFinite(opts.duration)) ? opts.duration : 0.24;
      if (!opts || opts.flash !== false) {
        app.state.alienHitFlash = 1.0;
      }
    }
  }

  function isActiveSpaceshipHidden() {
    const g = getActiveBiomeGenerator();
    return Boolean(g && typeof g.isSpaceshipHidden === "function" && g.isSpaceshipHidden(getBiomeGeneratorEnv()));
  }

  // Objet d'environnement persistant réutilisé entre appels (évite d'allouer ~65 champs + ~20 closures par chunk/frame).
  let _biomeGenEnv = null;
  function getBiomeGeneratorEnv(timeSecOverride) {
    const s = app.state;
    if (!_biomeGenEnv) {
      _biomeGenEnv = {
        CHUNK_SIZE,
        TILE_COUNT,
        TILE_SIZE,
        LANDING_CLEAR_RADIUS,
        worldSeed: s.worldSeed,
        rockDensity: s.rockDensity,
        crystalDensity: s.crystalDensity,
        rockPlantDensity: s.rockPlantDensity,
        biomeScale: s.biomeScale,
        biomeId: s.activeBiomeId,
        theme: s.activeBiomeTheme,
        generator: s.activeBiomeGeneratorId,
        biome: s.activeBiome,
        groundColA: s.groundColA,
        groundColB: s.groundColB,
        groundColC: s.groundColC,
        accentRgb: s.accentRgb,
        spawnableElements: s.activeLevel1Elements,
        elementsById,
        timeSec: timeSecOverride !== undefined ? timeSecOverride : s.currentFrameTimeSec,
        ship,
        shipX: ship.x,
        shipY: ship.y,
        allBiomes: s.biomes,
        biomeIntegrator: GAME_CONFIG.biomeIntegrator || null,
        getSpawnableElementsForBiome,
        getBiomeById,
        alien,
        cam,
        canvas,
        useJoystick: s.useJoystick,
        hasTarget: s.hasTarget,
        targetWorldX: s.targetWorldX,
        targetWorldY: s.targetWorldY,
        viewW: s.viewW,
        viewH: s.viewH,
        currentZoom: s.currentZoom,
        chunks,
        screenToWorld,
        worldToScreen: worldToScreenPos,
        isPointNearScreenEdge,
        stopAlienMovement,
        applyAlienKnockback,
        setGamePaused: (reason, paused) => setGamePaused(reason, paused),
        isGamePaused: () => isGamePaused(),
        isInteractionsLocked: () => isInteractionsLocked(),
        isPausedExternally: (ownKey) => {
          const k = String(ownKey || "");
          for (const r of gamePausedReasons) {
            if (r !== k) return true;
          }
          return false;
        },
        showToast: (msg, opts) => showToast(msg, opts),
        openShipUI: (initialView) => openShipUI(initialView),
        travelToBiome: (biomeId) => travelToBiome(biomeId),
        getPreviousBiomeId: () => app.state.previousBiomeId,
        returnToPreviousBiome: () => {
          const currentId = app.state.activeBiomeId;
          const biomes = app.state.biomes;
          const candidates = [
            app.state.previousBiomeId,
            String(GAME_CONFIG.activeBiomeId || ""),
            biomes[0] ? biomes[0].id : "",
            ...biomes.map((b) => (b && b.id) || ""),
          ].filter(Boolean);
          for (const cid of candidates) {
            if (cid === currentId) continue;
            const b = biomes.find((x) => x && x.id === cid);
            if (b && !isBiomeLocked(b)) {
              return travelToBiome(b.id);
            }
          }
          openShipUI("biomes");
        },
        getService: (name) => (typeof hostServicesMap !== "undefined" && hostServicesMap ? hostServicesMap.get(String(name || "").trim()) || null : null),
        getFlag: (key, fallback = false) => (campaignFlags.has(String(key || "").trim()) ? campaignFlags.get(String(key || "").trim()) : fallback),
        setFlag: (key, val = true, persist = false) => {
          if (hostProgressApi && typeof hostProgressApi.setFlag === "function") {
            return hostProgressApi.setFlag(key, val, persist);
          }
          const k = String(key || "").trim();
          if (k) campaignFlags.set(k, val);
          return val;
        },
        getBiomeState: (key) => {
          const k = String(key || "").trim();
          return (k && biomeStates.has(k)) ? biomeStates.get(k) : null;
        },
        setBiomeState: (key, val) => {
          const k = String(key || "").trim();
          if (!k) return;
          if (val && typeof val === "object") {
            biomeStates.set(k, val);
          } else {
            biomeStates.delete(k);
          }
          app.state.autosaveDirty = true;
        },
        clearBiomeState: (key) => {
          const k = String(key || "").trim();
          if (k && biomeStates.has(k)) {
            biomeStates.delete(k);
            app.state.autosaveDirty = true;
          }
        },
        onHostEvent: (eventName, fn) => onHostEvent(eventName, fn),
        emitHostEvent: (eventName, payload, opts) => emitHostEvent(eventName, payload, opts),
        getResolvedAnchor: (aid) => resolvedAnchorsById.get(String(aid || "").trim()) || null,
        rebuildChunks: () => {
          chunks.clear();
          app.state.lastCenterKey = "";
          app.state.pendingChunkRefresh = false;
          updateChunks(alien.x, alien.y);
        },
        teleportAlien: (wx, wy) => {
          alien.x = Number(wx) || 0;
          alien.y = Number(wy) || 0;
          alien.vx = 0;
          alien.vy = 0;
          stopAlienMovement();
          cam.x = alien.x;
          cam.y = alien.y;
          app.state.shipContactLocked = false;
          chunks.clear();
          app.state.lastCenterKey = "";
          app.state.pendingChunkRefresh = false;
          updateChunks(alien.x, alien.y);
        },
        grantMissionReward: (count = 2, opts = {}) => {
          if (rewardManager && typeof rewardManager.grantBiomeMissionReward === "function") {
            return rewardManager.grantBiomeMissionReward(app.state.activeBiomeId, count, opts);
          }
          const pool = (Array.isArray(app.state.activeLevel1Elements) && app.state.activeLevel1Elements.length > 0)
            ? app.state.activeLevel1Elements
            : app.state.elementsList;
          const granted = [];
          if (!Array.isArray(pool) || pool.length === 0) return granted;
          const n = Math.max(1, Math.floor(Number(count) || 1));
          for (let i = 0; i < n; i++) {
            const el = pool[Math.floor(Math.random() * pool.length)];
            if (!el || !el.id) continue;
            addItem(el.id, 1);
            granted.push({ id: el.id, name: el.name || el.id, icon: el.icon || "✨" });
          }
          if (granted.length > 0) {
            app.state.autosaveDirty = true;
            syncUnlockedExtensions(false);
          }
          return granted;
        },
        spawnElementDrops: (elementId, count = 1, wx = null, wy = null, opts = {}) => {
          const el = elementsById.get(String(elementId || "").trim());
          if (!el) return 0;
          const total = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)));
          const originX = Number.isFinite(Number(wx)) ? Number(wx) : (alien ? Number(alien.x) || 0 : 0);
          const originY = Number.isFinite(Number(wy)) ? Number(wy) : (alien ? Number(alien.y) || 0 : 0);
          if (rewardManager && typeof rewardManager.spawnRewardDrop === "function") {
            const baseAngle = Math.random() * Math.PI * 2;
            for (let i = 0; i < total; i++) {
              rewardManager.spawnRewardDrop(el, {
                x: originX,
                y: originY,
                qty: 1,
                forceItem: true,
                emitCollected: opts.emitCollected !== false,
                dropIndex: i,
                dropTotal: total,
                baseAngle,
                source: opts.source || "biome_rescue",
                sourceId: opts.sourceId || app.state.activeBiomeId,
                biomeId: app.state.activeBiomeId,
                silent: Boolean(opts.silent),
              });
            }
            return total;
          }
          const isNew = addItem(el.id, total);
          app.state.autosaveDirty = true;
          if (opts.emitCollected !== false) {
            emitHostEvent("element:collected", {
              id: el.id,
              isNew: Boolean(isNew),
              biomeId: app.state.activeBiomeId,
              x: originX,
              y: originY,
            });
          }
          syncUnlockedExtensions(false);
          return total;
        },
        grantActivityLoot: (opts = {}) => (
          rewardManager && typeof rewardManager.grantActivityLoot === "function"
            ? rewardManager.grantActivityLoot(Object.assign({ biomeId: app.state.activeBiomeId }, opts || {}))
            : []
        ),
        createActivityLootTracker: (opts = {}) => (
          rewardManager && typeof rewardManager.createActivityLootTracker === "function"
            ? rewardManager.createActivityLootTracker(Object.assign({ biomeId: app.state.activeBiomeId }, opts || {}))
            : null
        ),
        recordMiniGDResult: (targetKey, result = {}) => {
          if (hostProgressApi && typeof hostProgressApi.recordMiniGDResult === "function") {
            return hostProgressApi.recordMiniGDResult(targetKey, result);
          }
          return null;
        },
        checkColliderHit: (wx, wy, r = 0) => {
          if (!isActiveSpaceshipHidden() && Math.hypot(wx - ship.x, wy - ship.y) <= SHIP_COLLISION_RADIUS + r) return true;
          const cx = Math.floor(wx / CHUNK_SIZE);
          const cy = Math.floor(wy / CHUNK_SIZE);
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const ch = chunks.get((cx + dx) + "," + (cy + dy));
              if (!ch || !ch.colliders) continue;
              for (const col of ch.colliders) {
                if (Math.hypot(wx - col.x, wy - col.y) <= col.r + r) return true;
              }
            }
          }
          return false;
        },
        getChunkMask,
        drawPickups,
        hasActorCatalog: Boolean(app.data.actorsData && Array.isArray(app.data.actorsData.actors) && app.data.actorsData.actors.length > 0),
        getActorConfig: (actorId) => {
          if (!hostActorsApi || typeof hostActorsApi.getForBiome !== "function") return null;
          return hostActorsApi.getForBiome(app.state.activeBiomeId).find((a) => a && a.id === actorId) || null;
        },
        onActorKilled: (actorId, wx, wy, opts = null) => {
          if (hostActorsApi && typeof hostActorsApi.recordKill === "function") {
            const recOpts = opts && typeof opts === "object"
              ? { ...opts, biomeId: app.state.activeBiomeId }
              : { biomeId: app.state.activeBiomeId };
            hostActorsApi.recordKill(actorId, wx, wy, recOpts);
          }
        },
        emitActorDamaged: (payload) => {
          emitHostEvent("actor:damaged", payload);
        },
        getAssetBase: () => ASSET_BASE,
        getAllActors: () => (app.data.actorsData && Array.isArray(app.data.actorsData.actors) ? app.data.actorsData.actors.slice() : []),
        getActorModule: (idOrScript) => (typeof getActorModule === "function" ? getActorModule(idOrScript) : null),
        ensureActorScriptLoaded: (script) => (typeof ensureActorScriptLoaded === "function" ? ensureActorScriptLoaded(script) : Promise.resolve(null)),
      };
    }
    const e = _biomeGenEnv;
    e.worldSeed = s.worldSeed;
    e.rockDensity = s.rockDensity;
    e.crystalDensity = s.crystalDensity;
    e.rockPlantDensity = s.rockPlantDensity;
    e.biomeScale = s.biomeScale;
    e.biomeId = s.activeBiomeId;
    e.theme = s.activeBiomeTheme;
    e.generator = s.activeBiomeGeneratorId;
    e.biome = s.activeBiome;
    e.groundColA = s.groundColA;
    e.groundColB = s.groundColB;
    e.groundColC = s.groundColC;
    e.accentRgb = s.accentRgb;
    e.spawnableElements = s.activeLevel1Elements;
    e.timeSec = timeSecOverride !== undefined ? timeSecOverride : s.currentFrameTimeSec;
    e.shipX = ship.x;
    e.shipY = ship.y;
    e.allBiomes = s.biomes;
    e.biomeIntegrator = GAME_CONFIG.biomeIntegrator || null;
    e.useJoystick = s.useJoystick;
    e.hasTarget = s.hasTarget;
    e.targetWorldX = s.targetWorldX;
    e.targetWorldY = s.targetWorldY;
    e.viewW = s.viewW;
    e.viewH = s.viewH;
    e.currentZoom = s.currentZoom;
    e.hasActorCatalog = Boolean(app.data.actorsData && Array.isArray(app.data.actorsData.actors) && app.data.actorsData.actors.length > 0);
    return e;
  }

  function sampleBiome(wx, wy) {
    const gen = getActiveBiomeGenerator();
    return (gen && typeof gen.sampleBiome === "function") ? gen.sampleBiome(wx, wy, getBiomeGeneratorEnv()) : 0;
  }
  function sampleElev(wx, wy) {
    const gen = getActiveBiomeGenerator();
    return (gen && typeof gen.sampleElev === "function") ? gen.sampleElev(wx, wy, getBiomeGeneratorEnv()) : 0;
  }
  function sampleDetail(wx, wy) {
    const gen = getActiveBiomeGenerator();
    return (gen && typeof gen.sampleDetail === "function") ? gen.sampleDetail(wx, wy, getBiomeGeneratorEnv()) : 0;
  }
  function sampleGroundColor(wx, wy) {
    const gen = getActiveBiomeGenerator();
    return (gen && typeof gen.sampleGroundColor === "function")
      ? gen.sampleGroundColor(wx, wy, getBiomeGeneratorEnv())
      : rgbStr(app.state.groundColA);
  }

  function generateChunk(cx, cy) {
    const env = getBiomeGeneratorEnv();
    const gen = getActiveBiomeGenerator(env.generator);
    if (gen && typeof gen.generateChunk === "function") {
      return gen.generateChunk(cx, cy, env);
    }
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const fallbackColor = rgbStr(app.state.groundColA);
    const tiles = new Array(TILE_COUNT * TILE_COUNT).fill(fallbackColor);
    return {
      cx, cy, ox, oy,
      generator: env.generator,
      theme: app.state.activeBiomeTheme,
      accent: app.state.accentRgb,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      pickups: [],
      colliders: []
    };
  }

  // Camera zoom levels cycled by clicking the compass: normal -> zoom out 1 -> zoom out 2 -> normal
  const { ZOOM_FACTORS, JOY_MAX_RADIUS, JOY_DEADZONE, JOYSTICK_STORAGE_KEY } = app.consts;
  function getResponsiveZoomFactor() {
    const { viewW, viewH } = app.state;
    if (viewH > viewW && viewW < 500) {
      return clamp(viewW / 480, 0.76, 1.0);
    }
    const refSize = 660;
    const effSize = Math.sqrt(Math.max(1, viewW) * Math.max(1, viewH));
    if (effSize <= refSize) return 1.0;
    return Math.min(2.1, Math.pow(effSize / refSize, 0.55));
  }
  app.state.currentZoom = app.state.camZoom * getResponsiveZoomFactor();
  function getTargetZoom() { return app.state.camZoom * getResponsiveZoomFactor() * ZOOM_FACTORS[app.state.zoomStep]; }
  function resetZoomToAlien() { if (app.state.zoomStep !== 0) app.state.zoomStep = 0; }

  function updateChunks(px, py) {
    if (app.state.isProgressiveChunkLoading) return;
    const cx = Math.floor(px / CHUNK_SIZE);
    const cy = Math.floor(py / CHUNK_SIZE);
    const minZoom = Math.max(0.2, Math.min(app.state.currentZoom, getTargetZoom()));
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    const is25D = Boolean((p25d && p25d.isActive()) || window.Assemblage25DActive);
    const viewSpan = (cam.angle || is25D)
      ? Math.hypot(app.state.viewW, app.state.viewH) * 0.5
      : Math.max(app.state.viewW, app.state.viewH) * 0.5;
    const neededR = Math.ceil(viewSpan / (minZoom * CHUNK_SIZE)) + 1;
    const loadR = Math.max(3, Math.min(7, neededR));
    const unloadR = loadR + 2;
    const key = cx + "," + cy + "," + loadR;
    if (key === app.state.lastCenterKey) return;
    app.state.lastCenterKey = key;

    for (let dy = -loadR; dy <= loadR; dy++) {
      for (let dx = -loadR; dx <= loadR; dx++) {
        const k = (cx + dx) + "," + (cy + dy);
        if (!chunks.has(k)) {
          chunks.set(k, generateChunk(cx + dx, cy + dy));
          if (typeof spawnActorsForChunk === "function") spawnActorsForChunk(cx + dx, cy + dy);
        }
      }
    }
    for (const [k, ch] of chunks.entries()) {
      if (Math.abs(ch.cx - cx) > unloadR || Math.abs(ch.cy - cy) > unloadR) {
        if (ch._staticCanvas) { ch._staticCanvas.width = 0; ch._staticCanvas.height = 0; ch._staticCanvas = null; }
        if (ch._ground25DCanvas) { ch._ground25DCanvas.width = 0; ch._ground25DCanvas.height = 0; ch._ground25DCanvas = null; }
        if (ch.staticCanvas) { ch.staticCanvas.width = 0; ch.staticCanvas.height = 0; ch.staticCanvas = null; }
        chunks.delete(k);
        if (typeof unloadActorsForChunk === "function") unloadActorsForChunk(k);
      }
    }
  }

  async function updateChunksProgressive(px, py, onProgress) {
    const cx = Math.floor(px / CHUNK_SIZE);
    const cy = Math.floor(py / CHUNK_SIZE);
    const minZoom = Math.max(0.2, Math.min(app.state.currentZoom, getTargetZoom()));
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    const is25D = Boolean((p25d && p25d.isActive()) || window.Assemblage25DActive);
    const viewSpan = (cam.angle || is25D)
      ? Math.hypot(app.state.viewW, app.state.viewH) * 0.5
      : Math.max(app.state.viewW, app.state.viewH) * 0.5;
    const neededR = Math.ceil(viewSpan / (minZoom * CHUNK_SIZE)) + 1;
    const loadR = Math.max(3, Math.min(5, neededR));
    const unloadR = loadR + 2;
    const key = cx + "," + cy + "," + loadR;

    const pending = [];
    for (let dy = -loadR; dy <= loadR; dy++) {
      for (let dx = -loadR; dx <= loadR; dx++) {
        const k = (cx + dx) + "," + (cy + dy);
        if (!chunks.has(k)) {
          pending.push({ x: cx + dx, y: cy + dy, k, d2: dx * dx + dy * dy });
        }
      }
    }
    pending.sort((a, b) => a.d2 - b.d2);

    const total = pending.length;
    const yieldFrame = () => new Promise((resolve) => {
      let settled = false;
      const doneYield = () => {
        if (settled) return;
        settled = true;
        clearTimeout(fallbackTimer);
        resolve();
      };
      const fallbackTimer = setTimeout(doneYield, 60);
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(doneYield);
      } else {
        setTimeout(doneYield, 0);
      }
    });

    app.state.isProgressiveChunkLoading = true;
    try {
      if (typeof onProgress === "function") {
        try { onProgress(0, 0, total); } catch (_e) {}
      }

      if (total > 0) {
        // Laisse le navigateur peindre le cadre de chargement + 0% avant de lancer le calcul
        await yieldFrame();
        let done = 0;
        const budgetMs = 16;
        while (done < total) {
          const tStart = performance.now();
          while (done < total) {
            const item = pending[done];
            if (!chunks.has(item.k)) {
              chunks.set(item.k, generateChunk(item.x, item.y));
              if (typeof spawnActorsForChunk === "function") spawnActorsForChunk(item.x, item.y);
            }
            done++;
            if (performance.now() - tStart >= budgetMs) break;
          }
          const pct = Math.min(100, Math.round((done / total) * 100));
          if (typeof onProgress === "function") {
            try { onProgress(pct, done, total); } catch (_e) {}
          }
          if (done < total) {
            await yieldFrame();
          }
        }
      } else if (typeof onProgress === "function") {
        try { onProgress(100, 0, 0); } catch (_e) {}
      }

      app.state.lastCenterKey = key;
      for (const [k, ch] of chunks.entries()) {
        if (Math.abs(ch.cx - cx) > unloadR || Math.abs(ch.cy - cy) > unloadR) {
          if (ch._staticCanvas) { ch._staticCanvas.width = 0; ch._staticCanvas.height = 0; ch._staticCanvas = null; }
          if (ch._ground25DCanvas) { ch._ground25DCanvas.width = 0; ch._ground25DCanvas.height = 0; ch._ground25DCanvas = null; }
          if (ch.staticCanvas) { ch.staticCanvas.width = 0; ch.staticCanvas.height = 0; ch.staticCanvas = null; }
          chunks.delete(k);
          if (typeof unloadActorsForChunk === "function") unloadActorsForChunk(k);
        }
      }
    } finally {
      app.state.isProgressiveChunkLoading = false;
    }
  }

  // Game state (alien spawns clearly beside the spaceship)
  try {
    app.state.useJoystick = localStorage.getItem(JOYSTICK_STORAGE_KEY) === "1";
  } catch (_) {}
  app.state.compassAngle = Math.atan2(-alien.y, -alien.x);

  const gamePausedReasons = new Set();
  let pauseStartedAtMs = null;
  let pausedTotalOffsetMs = 0;
  let mainRafId = null;
  let pausedFrameRendered = false;
  function scheduleMainFrame() {
    if (mainRafId === null) {
      mainRafId = requestAnimationFrame(frame);
    }
  }
  function isGamePaused() { return gamePausedReasons.size > 0; }
  function setGamePaused(reason, paused) {
    const key = String(reason || "default");
    const wasPaused = isGamePaused();
    if (paused) gamePausedReasons.add(key);
    else gamePausedReasons.delete(key);
    const nowPaused = isGamePaused();
    if (!wasPaused && nowPaused) {
      pauseStartedAtMs = performance.now();
      pausedFrameRendered = false;
      cancelActivePointer();
      alien.vx = 0;
      alien.vy = 0;
      keys.clear();
    } else if (wasPaused && !nowPaused) {
      if (pauseStartedAtMs !== null) {
        pausedTotalOffsetMs += (performance.now() - pauseStartedAtMs);
        pauseStartedAtMs = null;
      }
      cancelActivePointer();
      alien.vx = 0;
      alien.vy = 0;
      keys.clear();
      app.state.uiCloseInputGuardUntilMs = performance.now() + 200;
      pausedFrameRendered = false;
      lastTs = null;
      scheduleMainFrame();
    } else if (wasPaused && nowPaused && !paused) {
      requestPausedRedraw();
    }
  }
  function requestPausedRedraw() {
    if (!app.state.mainLoopReady) return;
    pausedFrameRendered = false;
    if (mainRafId === null) {
      scheduleMainFrame();
    }
  }
  function isAnyUIOpen() {
    const s = app.state;
    const questSvc = (app.world && app.world.hostServicesMap) ? app.world.hostServicesMap.get("quests") : null;
    const journalOpen = Boolean(questSvc && typeof questSvc.isJournalOpen === "function" && questSvc.isJournalOpen());
    const questNotifOpen = Boolean(questSvc && typeof questSvc.isNotifOpen === "function" && questSvc.isNotifOpen());
    return s.uiOpen || s.settingsOpen || s.extTitleCardOpen || s.extModalOpen || s.extFrameOpen || s.fsPaused || Boolean(s.shipFlightAnim) || journalOpen || questNotifOpen || isGamePaused();
  }

  const interactionLockReasons = new Set();
  function isInteractionsLocked() { return interactionLockReasons.size > 0; }
  function releaseBiomePointersOnly() {
    const activeGen = getActiveBiomeGenerator();
    if (biomeClaimedPointer) {
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        activeGen.onPointerUp(getBiomeGeneratorEnv(), biomeClaimedTouchId);
      }
      biomeClaimedPointer = false;
      biomeClaimedTouchId = null;
    }
    if (biomeClaimedTouchIds.size > 0) {
      const ids = Array.from(biomeClaimedTouchIds);
      biomeClaimedTouchIds.clear();
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        const env = getBiomeGeneratorEnv();
        for (const id of ids) {
          activeGen.onPointerUp(env, id);
        }
      }
    }
  }
  function setInteractionsLocked(reason, locked) {
    const key = String(reason || "default");
    const wasLocked = isInteractionsLocked();
    if (locked) interactionLockReasons.add(key);
    else interactionLockReasons.delete(key);
    const nowLocked = isInteractionsLocked();
    if (!wasLocked && nowLocked) {
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.add("assemblage-interactions-locked");
      }
      try { if (typeof closeSettingsConfirmBubble === "function") closeSettingsConfirmBubble(); } catch (_) {}
      try { if (typeof alienBubblesService !== "undefined" && alienBubblesService && typeof alienBubblesService.close === "function") alienBubblesService.close(); } catch (_) {}
      try { releaseBiomePointersOnly(); } catch (_) {}
      app.state.isHoveredShip = false;
      emitHostEvent("game:interactions_lock_changed", { locked: true });
    } else if (wasLocked && !nowLocked) {
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.remove("assemblage-interactions-locked");
      }
      emitHostEvent("game:interactions_lock_changed", { locked: false });
    }
  }

  function updateHintText() {
    hintEl.textContent = app.state.useJoystick
      ? "Posez le doigt pour faire apparaître le joystick • Récoltez les ressources • Appuyez sur le vaisseau pour assembler"
      : "Touchez l'écran pour déplacer l'alien • Récoltez les ressources • Appuyez sur le vaisseau pour assembler";
  }
  function setUseJoystick(enabled, persist = true) {
    app.state.useJoystick = Boolean(enabled);
    if (joystickToggleEl) joystickToggleEl.checked = app.state.useJoystick;
    if (persist) {
      try {
        localStorage.setItem(JOYSTICK_STORAGE_KEY, app.state.useJoystick ? "1" : "0");
      } catch (_) {}
    }
    cancelActivePointer();
    updateHintText();
    emitHostEvent("settings:joystick_changed", { enabled: app.state.useJoystick });
    if (typeof syncUnlockedExtensions === "function") syncUnlockedExtensions(false);
  }
  joystickToggleEl.checked = app.state.useJoystick;
  updateHintText();

  function getCompassLayout() {
    const { viewW, viewH, safeRight, safeTop } = app.state;
    const isNarrowPortrait = viewH > viewW && viewW <= 500;
    const r = isNarrowPortrait ? 30 : 34;
    return {
      cx: viewW - (isNarrowPortrait ? 46 : 58) - safeRight,
      cy: (isNarrowPortrait ? 52 : 56) + safeTop,
      r
    };
  }

  function isPointOnCompass(sx, sy) {
    if (!app.state.showCompass) return false;
    const activeGen = getActiveBiomeGenerator();
    const customTarget = (activeGen && typeof activeGen.getCompassTarget === "function")
      ? activeGen.getCompassTarget(getBiomeGeneratorEnv())
      : null;
    const bbisSvc = hostServicesMap.get("boussole_bis");
    const hasExtraNeedles = Boolean(bbisSvc && typeof bbisSvc.hasActiveArrows === "function" && bbisSvc.hasActiveArrows());
    const hasMainNeedle = Boolean(app.state.showShipCompassNeedle !== false && (customTarget || !isActiveSpaceshipHidden()));
    if (!hasMainNeedle && !hasExtraNeedles) return false;
    const { cx, cy, r } = getCompassLayout();
    const inNeedle = Math.hypot(sx - cx, sy - cy) <= r + 10;
    const inLabel = Math.abs(sx - cx) <= 44 && sy >= cy && sy <= cy + r + 42;
    return inNeedle || inLabel;
  }

  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function baseScreenToWorld(sx, sy) {
    const rx = (sx - app.state.viewW * 0.5) / app.state.currentZoom;
    const ry = (sy - app.state.viewH * 0.5) / app.state.currentZoom;
    if (!cam.angle) {
      return { x: cam.x + rx, y: cam.y + ry };
    }
    const c = Math.cos(cam.angle);
    const s = Math.sin(cam.angle);
    return {
      x: cam.x + rx * c + ry * s,
      y: cam.y - rx * s + ry * c
    };
  }

  function screenToWorld(sx, sy) {
    return runHook("screenToWorld", baseScreenToWorld, sx, sy);
  }

  const {
    validateSlots,
    renderSlotButton,
    renderWorkbench,
    renderToolbar,
    getElementActionsFor,
    hasElementAction,
    getUsesOf,
    isDeadEndElement,
    isFailedRecipePair,
    getFailedPartnerNamesForCard,
    renderDescriptionPanel,
    getHoveredSlot,
    updateDragHoverVisual,
    positionDragGhost,
    activateDragVisual,
    dropElementOnSlot,
    flashSlotPlaced,
    placeElementInSlot,
    placeElementInNextSlot,
    clearPendingGridTouch,
    endDrag,
    getRemainingQty,
    beginDragCandidate,
    findDragTouch,
    renderGrid,
    onElementCardClick,
    spawnCraftSparkles,
    animateAndFocusNewElement,
    switchShipView,
    renderBiomesView,
    openTroisChoixEditorFromBiomeMenu,
    travelToBiome,
    renderShipUI,
    openShipUI,
    closeShipUI,
  } = Object.assign(app.api, window.AssemblageRuntime.createShipUI(app));

  // --- Système de sauvegarde multi-slots (localStorage + validation MAJ) ---
  const { SAVE_KEY_PREFIX, SAVE_LAST_KEY, AUTOSAVE_INTERVAL_SEC } = app.consts;

  const {
    getGameVersion,
    mapToPlainObj,
    computeContentHash,
    defaultSlotName,
    storageGet,
    storageSet,
    storageRemove,
    buildSavePayload,
    validateAndPrepareSave,
    showSaveFeedback,
    saveCurrentSlot,
    applySlotBiomeSeeds,
    randomizeBiomeSeeds,
    applySaveObject,
    loadSlot,
    startNewGame,
    deleteSlot,
    exportSaveToFile,
    importSaveFromFile,
    formatPlayTime,
    renderSavesView,
  } = Object.assign(app.api, window.AssemblageRuntime.createSavesManager(app));

  let biomeClaimedPointer = false;
  let biomeClaimedTouchId = null;
  const biomeClaimedTouchIds = new Set();

  function cancelActivePointer() {
    app.state.isHolding = false;
    app.state.moveTouchId = null;
    app.state.hasTarget = false;
    app.state.joyActive = false;
    app.state.joyTouchId = null;
    app.state.joyDirX = 0;
    app.state.joyDirY = 0;
    app.state.joyMag = 0;
    const activeGen = getActiveBiomeGenerator();
    if (biomeClaimedPointer) {
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        activeGen.onPointerUp(getBiomeGeneratorEnv(), biomeClaimedTouchId);
      }
      biomeClaimedPointer = false;
      biomeClaimedTouchId = null;
    }
    if (biomeClaimedTouchIds.size > 0) {
      const ids = Array.from(biomeClaimedTouchIds);
      biomeClaimedTouchIds.clear();
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        const env = getBiomeGeneratorEnv();
        for (const id of ids) {
          activeGen.onPointerUp(env, id);
        }
      }
    }
  }

  function hasUnsavedProgress() {
    if (app.state.autosaveDirty) return true;
    return Math.hypot(alien.x - app.state.lastSavedPosX, alien.y - app.state.lastSavedPosY) >= 8;
  }

  const CURRENT_SCENARIO_ID = app.consts.CURRENT_SCENARIO_ID;

  const {
    resetSettingsRestartConfirm,
    urlExistsHead,
    resolveScenarioTargetUrl,
    refreshAvailableScenarios,
    resetSettingsScenarioConfirm,
    renderSettingsScenarioSelector,
    openScenarioSwitchConfirm,
    navigateToScenario,
    isPositionBlockedNearShip,
    returnAlienToShipDistance,
    restartGameFromSettings,
    openSettingsUI,
    closeSettingsUI,
    closeSettingsConfirmBubble,
    enableSwipeSwitch,
  } = Object.assign(app.api, window.AssemblageRuntime.createSettingsUI(app));

  // --- Pilotage du vaisseau directement sur la carte principale (Biome Intégré) ---
  function getIntegratorLayoutForPilot() {
    if (!isIntegratedBiome(app.state.activeBiome)) return null;
    const apiInt = window.AssemblageBiomeIntegrator;
    if (!apiInt || typeof apiInt.buildLayout !== "function") return null;
    return apiInt.buildLayout(GAME_CONFIG.biomeIntegrator || {}, app.state.biomes);
  }

  const shipPilotCtrl = (window.AssemblageRuntime && typeof window.AssemblageRuntime.createShipPilotController === "function" && shipPilotHudEl)
    ? window.AssemblageRuntime.createShipPilotController({
        hudEl: shipPilotHudEl,
        canvasEl: canvas,
        getLayout: getIntegratorLayoutForPilot,
        getViewSize: () => ({ w: app.state.viewW || window.innerWidth || 800, h: app.state.viewH || window.innerHeight || 600 }),
        getCamAngle: () => Number(cam.angle || 0),
        worldToScreen: (wx, wy) => worldToScreenPos(wx, wy),
        screenToWorld: (sx, sy) => screenToWorld(sx, sy),
        isInputBlocked: () => Boolean(isAnyUIOpen() || isInteractionsLocked()),
        shouldIgnoreCanvasPointer: (px, py) => Boolean(
          typeof alienBubblesService !== "undefined"
          && alienBubblesService
          && typeof alienBubblesService.isHitTargetOrBubble === "function"
          && alienBubblesService.isHitTargetOrBubble(px, py)
        ),
        onControlModeChanged: (mode) => {
          if (mode && mode.label) {
            showToast(`🎮 Conduite : ${mode.label}`);
          }
        },
      })
    : null;

  function startShipPilot() {
    if (!shipPilotCtrl) return false;
    if (!isIntegratedBiome(app.state.activeBiome)) return false;
    if (isInteractionsLocked()) return false;
    if (app.state.uiOpen) {
      closeShipUI();
    }
    if (!window.AssemblageBiomeIntegrator && typeof ensureBiomeGeneratorLoaded === "function") {
      ensureBiomeGeneratorLoaded(app.state.activeBiomeGeneratorId || "integrator/biome_integrator").catch(() => {});
    }
    cancelActivePointer();
    if (typeof alienBubblesService !== "undefined" && alienBubblesService && typeof alienBubblesService.close === "function") {
      alienBubblesService.close();
    }
    keys.clear();
    alien.vx = 0;
    alien.vy = 0;
    app.state.hasTarget = false;
    app.state.shipContactLocked = true;
    app.state.isHoveredShip = false;
    app.state.shipPilotActive = true;
    ship.isPiloting = true;
    ship.vx = 0;
    ship.vy = 0;
    ship.rot = -Math.PI * 0.5;
    ship.thrusterPower = 0.2;
    ship.isDrifting = false;
    ship.isBoosting = false;
    shipPilotCtrl.activate({ x: ship.x, y: ship.y });
    emitHostEvent("ship:pilot_started", { biomeId: app.state.activeBiomeId });
    if (typeof app.api.hotRefreshRemoteData === "function") {
      app.api.hotRefreshRemoteData(false, { fromShip: true });
    }
    return true;
  }

  function stopShipPilot(opts = {}) {
    if (!app.state.shipPilotActive) return false;
    if (typeof alienBubblesService !== "undefined" && alienBubblesService && typeof alienBubblesService.close === "function") {
      alienBubblesService.close();
    }
    if (shipPilotCtrl) shipPilotCtrl.deactivate();
    app.state.shipPilotActive = false;
    ship.isPiloting = false;
    ship.vx = 0;
    ship.vy = 0;
    ship.thrusterPower = 0;
    ship.isDrifting = false;
    ship.isBoosting = false;
    const camSvc = hostServicesMap.get("camera");
    if (!(camSvc && typeof camSvc.isRotating === "function" && camSvc.isRotating())) {
      cam.angle = 0;
    }
    if (opts.land !== false) {
      setShipPosition(ship.x, ship.y, { moveAlien: true, snapCamera: false, clearChunks: false });
      updateChunks(alien.x, alien.y);
      saveCurrentSlot(true);
      const layout = getIntegratorLayoutForPilot();
      const apiInt = window.AssemblageBiomeIntegrator;
      const info = (apiInt && layout && typeof apiInt.sampleAt === "function")
        ? apiInt.sampleAt(ship.x, ship.y, layout)
        : null;
      const destBiome = info && info.primary && info.primary.biome ? info.primary.biome : null;
      const bHtml = destBiome ? formatBiomeInlineHtml(destBiome, 20) : "Planète";
      showToast(`🛸 Atterrissage : ${bHtml} !`, { html: true });
    }
    emitHostEvent("ship:pilot_stopped", { biomeId: app.state.activeBiomeId, x: ship.x, y: ship.y });
    return true;
  }

  function drawShipPilotWorldEffects(drawCtx) {
    if (app.state.shipPilotActive && shipPilotCtrl && typeof shipPilotCtrl.drawWorldEffects === "function") {
      shipPilotCtrl.drawWorldEffects(drawCtx);
    }
  }

  function drawShipPilotScreenOverlay(drawCtx, viewW, viewH) {
    if (app.state.shipPilotActive && shipPilotCtrl && typeof shipPilotCtrl.drawScreenOverlay === "function") {
      shipPilotCtrl.drawScreenOverlay(drawCtx, viewW, viewH);
    }
  }

  Object.assign(app.api, {
    startShipPilot,
    stopShipPilot,
    drawShipPilotWorldEffects,
    drawShipPilotScreenOverlay,
  });

  function handlePressStart(clientX, clientY, touchId = null) {
    if (isAnyUIOpen() || app.state.shipPilotActive || performance.now() < app.state.uiCloseInputGuardUntilMs) return;
    const pos = getCanvasPos(clientX, clientY);
    const locked = isInteractionsLocked();

    if (!locked) {
      // Compass click cycles zoom: normal -> zoom out 1 -> zoom out 2 -> normal
      if (isPointOnCompass(pos.x, pos.y)) {
        app.state.zoomStep = (app.state.zoomStep + 1) % app.consts.ZOOM_FACTORS.length;
        cancelActivePointer();
        return;
      }

      const wCheck = screenToWorld(pos.x, pos.y);
      if (!isActiveSpaceshipHidden() && Math.hypot(wCheck.x - ship.x, wCheck.y - ship.y) <= app.consts.SHIP_CLICK_RADIUS) {
        openShipUI();
        return;
      }

      const activeGen = getActiveBiomeGenerator();
      if (activeGen && typeof activeGen.onPointerDown === "function") {
        if (activeGen.onPointerDown(wCheck.x, wCheck.y, pos.x, pos.y, touchId, getBiomeGeneratorEnv()) === true) {
          if (!isAnyUIOpen()) {
            if (touchId !== null && activeGen.supportsMultiTouch) {
              biomeClaimedTouchIds.add(touchId);
            } else {
              biomeClaimedPointer = true;
              biomeClaimedTouchId = touchId;
            }
          }
          return;
        }
      }
    }

    const w = screenToWorld(pos.x, pos.y);

    if (app.state.useJoystick) {
      if (touchId !== null && app.state.joyActive && app.state.joyTouchId !== null && app.state.joyTouchId !== touchId) {
        return;
      }
      app.state.joyActive = true;
      app.state.joyTouchId = touchId;
      app.state.joyOriginX = pos.x;
      app.state.joyOriginY = pos.y;
      app.state.joyKnobX = pos.x;
      app.state.joyKnobY = pos.y;
      app.state.joyDirX = 0;
      app.state.joyDirY = 0;
      app.state.joyMag = 0;
      app.state.isHolding = false;
      app.state.hasTarget = false;
      return;
    }

    if (touchId !== null && app.state.isHolding && app.state.moveTouchId !== null && app.state.moveTouchId !== touchId) {
      return;
    }

    resetZoomToAlien();
    app.state.isHolding = true;
    app.state.moveTouchId = touchId;
    app.state.pointerScreenX = pos.x;
    app.state.pointerScreenY = pos.y;
    app.state.targetWorldX = w.x;
    app.state.targetWorldY = w.y;
    app.state.hasTarget = true;
    app.state.clickRippleTime = 0.45;
  }

  function handleBiomeTouchMove(clientX, clientY, touchId) {
    if (isAnyUIOpen()) return;
    const pos = getCanvasPos(clientX, clientY);
    const w = screenToWorld(pos.x, pos.y);
    const activeGen = getActiveBiomeGenerator();
    if (activeGen && typeof activeGen.onPointerMove === "function") {
      activeGen.onPointerMove(w.x, w.y, pos.x, pos.y, getBiomeGeneratorEnv(), touchId);
    }
  }

  function handlePressMove(clientX, clientY, touchId = null) {
    if (app.state.shipPilotActive) {
      app.state.isHoveredShip = false;
      return;
    }
    const pos = getCanvasPos(clientX, clientY);
    if (!isAnyUIOpen()) {
      const w = screenToWorld(pos.x, pos.y);
      if (biomeClaimedPointer) {
        const activeGen = getActiveBiomeGenerator();
        if (activeGen && typeof activeGen.onPointerMove === "function") {
          activeGen.onPointerMove(w.x, w.y, pos.x, pos.y, getBiomeGeneratorEnv(), touchId);
        }
        return;
      }
      app.state.isHoveredShip = !isInteractionsLocked() && !isActiveSpaceshipHidden() && !isPointOnCompass(pos.x, pos.y) && Math.hypot(w.x - ship.x, w.y - ship.y) <= app.consts.SHIP_CLICK_RADIUS;
      if (app.state.useJoystick) {
        if (app.state.joyActive) {
          const dx = pos.x - app.state.joyOriginX;
          const dy = pos.y - app.state.joyOriginY;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, app.consts.JOY_MAX_RADIUS);
          app.state.joyKnobX = app.state.joyOriginX + (dist > 0.001 ? (dx / dist) * clamped : 0);
          app.state.joyKnobY = app.state.joyOriginY + (dist > 0.001 ? (dy / dist) * clamped : 0);
          if (dist > app.consts.JOY_DEADZONE) {
            app.state.joyDirX = dx / dist;
            app.state.joyDirY = dy / dist;
            const rawMag = clamp((dist - app.consts.JOY_DEADZONE) / (app.consts.JOY_MAX_RADIUS - app.consts.JOY_DEADZONE), 0, 1);
            app.state.joyMag = 0.3 + 0.7 * rawMag;
            resetZoomToAlien();
          } else {
            app.state.joyDirX = 0;
            app.state.joyDirY = 0;
            app.state.joyMag = 0;
          }
        }
      } else if (app.state.isHolding) {
        app.state.pointerScreenX = pos.x;
        app.state.pointerScreenY = pos.y;
        app.state.targetWorldX = w.x;
        app.state.targetWorldY = w.y;
        app.state.hasTarget = true;
        resetZoomToAlien();
      }
    } else {
      app.state.isHoveredShip = false;
    }
  }

  function handlePressEnd(touchId = null) {
    if (biomeClaimedPointer) {
      const activeGen = getActiveBiomeGenerator();
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        activeGen.onPointerUp(getBiomeGeneratorEnv(), touchId);
      }
      biomeClaimedPointer = false;
      biomeClaimedTouchId = null;
      return;
    }
    app.state.isHolding = false;
    app.state.moveTouchId = null;
    app.state.joyActive = false;
    app.state.joyTouchId = null;
    app.state.joyDirX = 0;
    app.state.joyDirY = 0;
    app.state.joyMag = 0;
    // In tap-to-move mode, keep hasTarget = true so quick taps walk smoothly to the destination.
  }

  function handleBiomeTouchEnd(e) {
    if (biomeClaimedTouchIds.size === 0) return;
    const activeGen = getActiveBiomeGenerator();
    const env = getBiomeGeneratorEnv();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const id = e.changedTouches[i].identifier;
      if (biomeClaimedTouchIds.has(id)) {
        biomeClaimedTouchIds.delete(id);
        if (activeGen && typeof activeGen.onPointerUp === "function") {
          activeGen.onPointerUp(env, id);
        }
      }
    }
    if (e.touches.length === 0 && biomeClaimedTouchIds.size > 0) {
      const remaining = Array.from(biomeClaimedTouchIds);
      biomeClaimedTouchIds.clear();
      if (activeGen && typeof activeGen.onPointerUp === "function") {
        for (const id of remaining) {
          activeGen.onPointerUp(env, id);
        }
      }
    }
  }

  // Universal Mouse + Touch events (100% compatible Safari, Chrome, Firefox, iOS, Android, iframes)
  window.addEventListener("touchstart", () => {
    app.state.lastTouchMs = performance.now();
  }, { passive: true, capture: true });
  window.addEventListener("touchend", () => {
    app.state.lastTouchMs = performance.now();
  }, { passive: true, capture: true });
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });
  canvas.addEventListener("mousedown", (e) => {
    if (performance.now() - app.state.lastTouchMs < 500) return;
    if (e.button !== 0) return;
    handlePressStart(e.clientX, e.clientY, null);
  });
  window.addEventListener("mousemove", (e) => {
    if (performance.now() - app.state.lastTouchMs < 500) return;
    handlePressMove(e.clientX, e.clientY, null);
  });
  window.addEventListener("mouseup", (e) => {
    if (performance.now() - app.state.lastTouchMs < 500) return;
    if (e.button !== 0) return;
    handlePressEnd(null);
  });

  canvas.addEventListener("touchstart", (e) => {
    if (e.changedTouches.length === 0) return;
    app.state.lastTouchMs = performance.now();
    e.preventDefault();
    const activeGen = getActiveBiomeGenerator();
    const biomeMultiTouch = Boolean(activeGen && activeGen.supportsMultiTouch);
    if (!biomeMultiTouch) {
      if (biomeClaimedPointer && biomeClaimedTouchId !== null) return;
      if (app.state.useJoystick && app.state.joyActive && app.state.joyTouchId !== null) return;
      if (!app.state.useJoystick && app.state.isHolding && app.state.moveTouchId !== null) return;
    }
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (extClaimedTouchIds.has(t.identifier)) continue;
      if (biomeClaimedTouchIds.has(t.identifier)) continue;
      handlePressStart(t.clientX, t.clientY, t.identifier);
      if (!biomeMultiTouch) break;
    }
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 0) return;
    app.state.lastTouchMs = performance.now();
    e.preventDefault();
    if (biomeClaimedTouchIds.size > 0) {
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (biomeClaimedTouchIds.has(t.identifier)) {
          handleBiomeTouchMove(t.clientX, t.clientY, t.identifier);
        }
      }
    }
    const activeId = biomeClaimedPointer ? biomeClaimedTouchId : (app.state.useJoystick ? app.state.joyTouchId : app.state.moveTouchId);
    if (activeId === null) return;
    let found = null;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === activeId) { found = e.touches[i]; break; }
    }
    if (!found) return;
    handlePressMove(found.clientX, found.clientY, activeId);
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => {
    app.state.lastTouchMs = performance.now();
    handleBiomeTouchEnd(e);
    const activeId = biomeClaimedPointer ? biomeClaimedTouchId : (app.state.useJoystick ? app.state.joyTouchId : app.state.moveTouchId);
    if (activeId === null) return;
    let ended = e.touches.length === 0;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeId) { ended = true; break; }
    }
    if (!ended) return;
    handlePressEnd(activeId);
  });
  canvas.addEventListener("touchcancel", (e) => {
    app.state.lastTouchMs = performance.now();
    handleBiomeTouchEnd(e);
    const activeId = biomeClaimedPointer ? biomeClaimedTouchId : (app.state.useJoystick ? app.state.joyTouchId : app.state.moveTouchId);
    if (activeId === null) return;
    let ended = e.touches.length === 0;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeId) { ended = true; break; }
    }
    if (!ended) return;
    handlePressEnd(activeId);
  });

  let backNavigation = null;

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (backNavigation && typeof backNavigation.handleBack === "function") {
        if (backNavigation.handleBack("escape")) {
          e.preventDefault();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        }
        return;
      }
      if (isInteractionsLocked()) return;
      const questSvc = hostServicesMap.get("quests");
      const dialogueSvc = hostServicesMap.get("dialogue");
      if (app.state.extTitleCardOpen) {
        if (!(app.state.currentTitleCardItem && app.state.currentTitleCardItem.requireValidationButton)) {
          closeTitleCard("escape");
        }
      }
      else if (questSvc && typeof questSvc.isNotifOpen === "function" && questSvc.isNotifOpen()) questSvc.dismissNotification();
      else if (questSvc && typeof questSvc.isJournalOpen === "function" && questSvc.isJournalOpen()) questSvc.toggleJournal(false);
      else if (dialogueSvc && typeof dialogueSvc.isOpen === "function" && dialogueSvc.isOpen()) dialogueSvc.close();
      else if (app.state.extFrameOpen) closeExtFrame();
      else if (app.state.extModalOpen) {
        if (!app.state.extModalCloseButtonOnly) closeExtModal();
      }
      else if (app.state.settingsOpen) closeSettingsUI();
      else if (closeSettingsConfirmBubble()) {}
      else if (app.state.uiOpen) closeShipUI();
      else if (app.state.shipPilotActive) stopShipPilot({ land: true });
      return;
    }
    if (isGamePaused()) return;
    const k = e.key.toLowerCase();
    if (isInteractionsLocked()) {
      if (k === "arrowleft" || k === "arrowright" || k === "arrowup" || k === "arrowdown" || k === "w" || k === "a" || k === "s" || k === "d" || k === "z" || k === "q") {
        keys.add(k);
      }
      return;
    }
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => { keys.delete(e.key.toLowerCase()); });

  function resolveCollisions() {
    // Spaceship hull collision
    if (!isActiveSpaceshipHidden()) {
      const dxShip = alien.x - ship.x;
      const dyShip = alien.y - ship.y;
      const dShip = Math.hypot(dxShip, dyShip);
      const minShip = app.consts.SHIP_COLLISION_RADIUS + app.consts.ALIEN_RADIUS;
      if (dShip < minShip && dShip > 0.001) {
        const nx = dxShip / dShip;
        const ny = dyShip / dShip;
        alien.x = ship.x + nx * minShip;
        alien.y = ship.y + ny * minShip;
      }
    }
    // Nearby chunk colliders
    const cx = Math.floor(alien.x / app.consts.CHUNK_SIZE);
    const cy = Math.floor(alien.y / app.consts.CHUNK_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = chunks.get((cx + dx) + "," + (cy + dy));
        if (!ch) continue;
        for (const col of ch.colliders) {
          const rx = alien.x - col.x;
          const ry = alien.y - col.y;
          const d = Math.hypot(rx, ry);
          const minD = col.r + app.consts.ALIEN_RADIUS;
          if (d < minD && d > 0.001) {
            alien.x = col.x + (rx / d) * minD;
            alien.y = col.y + (ry / d) * minD;
          }
        }
      }
    }
  }

  function discardChunkPickup(ch, p) {
    if (!p || p.collected) return false;
    p.collected = true;
    if (ch) {
      markPickupCollected(app.state.activeBiomeId, ch.cx, ch.cy, p.index);
    }
    app.state.autosaveDirty = true;
    return true;
  }

  function collectChunkPickup(ch, p, opts = {}) {
    if (!p || p.collected) return false;
    p.collected = true;
    markPickupCollected(app.state.activeBiomeId, ch.cx, ch.cy, p.index);
    app.state.autosaveDirty = true;
    const isNew = addItem(p.elementId, 1);
    const el = elementsById.get(p.elementId);
    if (el && !opts.silentToast) {
      const baseToast = isNew
        ? `✨ Nouveau ! +1 ${formatElementInlineHtml(el, 20)}`
        : `+1 ${formatElementInlineHtml(el, 20)} (×${getQty(el.id)})`;
      const prefix = typeof opts.toastPrefix === "string" && opts.toastPrefix.trim()
        ? `${opts.toastPrefix.trim()} `
        : "";
      showToast(`${prefix}${baseToast}`, { html: true });
    }
    runHook("onCollect", () => {}, p.elementId, isNew, {
      biomeId: app.state.activeBiomeId,
      cx: ch.cx,
      cy: ch.cy,
      pickupIdx: p.index,
      x: p.x,
      y: p.y,
    });
    emitHostEvent("element:collected", { id: p.elementId, isNew, biomeId: app.state.activeBiomeId, x: p.x, y: p.y });
    syncUnlockedExtensions(false);
    return true;
  }

  function update(dt, timeSec) {
    if (app.state.shipPilotActive && shipPilotCtrl) {
      if (!isIntegratedBiome(app.state.activeBiome)) {
        stopShipPilot({ land: false });
      } else {
        const res = shipPilotCtrl.step(dt);
        if (res) {
          ship.x = res.x;
          ship.y = res.y;
          ship.vx = res.vx;
          ship.vy = res.vy;
          ship.rot = res.rot;
          ship.isPiloting = true;
          ship.thrusterPower = res.thrusterPower;
          const wasBoosting = Boolean(ship.isBoosting);
          ship.isDrifting = res.isDrifting;
          ship.isBoosting = res.isBoosting;
          if (!wasBoosting && ship.isBoosting) {
            const baBoost = (app.world && app.world.biomeAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio) || null;
            if (baBoost && typeof baBoost.triggerAccent === "function") baBoost.triggerAccent("ship_boost");
          }
          if (app.state.activeBiomeId) {
            app.state.shipPosByBiome[app.state.activeBiomeId] = { x: ship.x, y: ship.y };
          }
          alien.x = ship.x;
          alien.y = ship.y;
          alien.vx = 0;
          alien.vy = 0;
          const camT = 1 - Math.exp(-Math.max(8, app.state.camSmooth) * dt);
          if (res.jumped) {
            cam.x = ship.x;
            cam.y = ship.y;
          } else {
            cam.x = lerp(cam.x, ship.x, camT);
            cam.y = lerp(cam.y, ship.y, camT);
          }
          if (res.cameraRotates) {
            cam.angle = lerpAngle(cam.angle, res.targetCamRot, clamp(dt * 8, 0, 1));
          } else {
            cam.angle = 0;
          }
          app.state.currentZoom = lerp(app.state.currentZoom, getTargetZoom() * res.zoomFactor, camT);
          updateChunks(ship.x, ship.y);
          const pilotGen = getActiveBiomeGenerator();
          if (pilotGen && typeof pilotGen.update === "function") {
            pilotGen.update(dt, timeSec, getBiomeGeneratorEnv(timeSec));
          }
          if (!isAnyUIOpen()) {
            app.state.playTimeSec += dt;
            if (!app.state.autosaveDirty && Math.hypot(ship.x - app.state.lastSavedPosX, ship.y - app.state.lastSavedPosY) >= 48) {
              app.state.autosaveDirty = true;
            }
            if (app.state.autosaveDirty) {
              app.state.autosaveTimer += dt;
              if (app.state.autosaveTimer >= app.consts.AUTOSAVE_INTERVAL_SEC) {
                app.state.autosaveTimer = 0;
                saveCurrentSlot(true);
              }
            }
          }
        }
        return;
      }
    }

    let dirX = 0, dirY = 0;
    let moveScale = 1;

    if (!isAnyUIOpen()) {
      if (!app.state.useJoystick && app.state.isHolding) {
        const w = screenToWorld(app.state.pointerScreenX, app.state.pointerScreenY);
        app.state.targetWorldX = w.x;
        app.state.targetWorldY = w.y;
        app.state.hasTarget = true;
      }

      let kbX = 0, kbY = 0;
      if (keys.has("arrowleft") || keys.has("a") || keys.has("q")) kbX -= 1;
      if (keys.has("arrowright") || keys.has("d")) kbX += 1;
      if (keys.has("arrowup") || keys.has("w") || keys.has("z")) kbY -= 1;
      if (keys.has("arrowdown") || keys.has("s")) kbY += 1;
      const kl = Math.hypot(kbX, kbY);

      if (kl > 0.01) {
        app.state.hasTarget = false;
        const sx = kbX / kl, sy = kbY / kl;
        if (cam.angle) {
          const c = Math.cos(cam.angle), s = Math.sin(cam.angle);
          dirX = sx * c + sy * s;
          dirY = -sx * s + sy * c;
        } else {
          dirX = sx;
          dirY = sy;
        }
        moveScale = 1;
        resetZoomToAlien();
      } else if (app.state.useJoystick && app.state.joyActive && app.state.joyMag > 0) {
        if (cam.angle) {
          const c = Math.cos(cam.angle), s = Math.sin(cam.angle);
          dirX = app.state.joyDirX * c + app.state.joyDirY * s;
          dirY = -app.state.joyDirX * s + app.state.joyDirY * c;
        } else {
          dirX = app.state.joyDirX;
          dirY = app.state.joyDirY;
        }
        moveScale = app.state.joyMag;
        resetZoomToAlien();
      } else if (!app.state.useJoystick && app.state.hasTarget) {
        const dx = app.state.targetWorldX - alien.x;
        const dy = app.state.targetWorldY - alien.y;
        const dist = Math.hypot(dx, dy);
        const stopDist = Math.max(app.state.deadzonePx, 8);
        if (dist > stopDist) {
          dirX = dx / dist;
          dirY = dy / dist;
          moveScale = 1;
        } else if (!app.state.isHolding) {
          app.state.hasTarget = false;
        }
      }
    }

    lastMoveDir.x = dirX;
    lastMoveDir.y = dirY;
    lastMoveDir.active = (dirX !== 0 || dirY !== 0);

    const accel = 1400;
    const fric = 1600;
    const prevX = alien.x, prevY = alien.y;

    if (app.state.alienHitFlash > 0) app.state.alienHitFlash = Math.max(0, app.state.alienHitFlash - dt * 4.5);

    if (app.state.alienKnockbackTimer > 0) {
      app.state.alienKnockbackTimer = Math.max(0, app.state.alienKnockbackTimer - dt);
      const decay = Math.exp(-8.5 * dt);
      app.state.alienKnockbackVx *= decay;
      app.state.alienKnockbackVy *= decay;
      alien.vx = app.state.alienKnockbackVx;
      alien.vy = app.state.alienKnockbackVy;
    } else if (dirX !== 0 || dirY !== 0) {
      const tx = dirX * app.state.moveSpeed * moveScale;
      const ty = dirY * app.state.moveSpeed * moveScale;
      const dvx = tx - alien.vx, dvy = ty - alien.vy;
      const dv = Math.hypot(dvx, dvy);
      const step = accel * dt;
      if (dv <= step) { alien.vx = tx; alien.vy = ty; }
      else { alien.vx += (dvx / dv) * step; alien.vy += (dvy / dv) * step; }
      alien.facing = lerpAngle(alien.facing, Math.atan2(dirY, dirX), clamp(dt * 12, 0, 1));
    } else {
      const spd = Math.hypot(alien.vx, alien.vy);
      const step = fric * dt;
      if (spd <= step) { alien.vx = 0; alien.vy = 0; }
      else { alien.vx -= (alien.vx / spd) * step; alien.vy -= (alien.vy / spd) * step; }
    }

    alien.x += alien.vx * dt;
    alien.y += alien.vy * dt;
    let wrapShiftX = 0;
    let wrapShiftY = 0;
    const activeGen = getActiveBiomeGenerator();
    if (activeGen && typeof activeGen.resolveTerrainConstraint === "function") {
      const constraintEnv = getBiomeGeneratorEnv(timeSec);
      constraintEnv.applyTopologyWrap = (shiftX, shiftY, wrapOpts = {}) => {
        const sx = Number(shiftX) || 0;
        const sy = Number(shiftY) || 0;
        wrapShiftX += sx;
        wrapShiftY += sy;
        if (wrapOpts && wrapOpts.snapCamera) {
          cam.x = alien.x;
          cam.y = alien.y;
        } else {
          cam.x += sx;
          cam.y += sy;
        }
        if (app.state.hasTarget) {
          if (wrapOpts && Number.isFinite(wrapOpts.newTargetX) && Number.isFinite(wrapOpts.newTargetY)) {
            app.state.targetWorldX = wrapOpts.newTargetX;
            app.state.targetWorldY = wrapOpts.newTargetY;
          } else {
            app.state.targetWorldX += sx;
            app.state.targetWorldY += sy;
          }
        }
        app.state.lastCenterKey = "";
        updateChunks(alien.x, alien.y);
      };
      activeGen.resolveTerrainConstraint(alien, prevX, prevY, constraintEnv);
    }
    resolveCollisions();
    const isTransitSwapping = Boolean(
      app.state.isProgressiveChunkLoading
      || (app.state.shipFlightAnim && app.state.shipFlightAnim.phase === "transit" && !app.state.shipFlightAnim.swapDone)
    );
    if (!isTransitSwapping && activeGen && typeof activeGen.update === "function") {
      activeGen.update(dt, timeSec, getBiomeGeneratorEnv(timeSec));
    }

    const moved = Math.hypot((alien.x - wrapShiftX) - prevX, (alien.y - wrapShiftY) - prevY);
    alien.distance += moved;
    const speedNow = Math.hypot(alien.vx, alien.vy);
    if (speedNow > 15) {
      const prevStepIdx = Math.floor(alien.walkCycle / Math.PI);
      alien.walkCycle += dt * (speedNow / app.state.moveSpeed) * 12;
      const nextStepIdx = Math.floor(alien.walkCycle / Math.PI);
      if (nextStepIdx !== prevStepIdx && !app.state.shipFlightAnim && !ship.isPiloting && !app.state.uiOpen && !app.state.settingsOpen) {
        const haStep = (app.world && app.world.hostAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.hostAudio) || null;
        if (haStep && typeof haStep.playSfx === "function") {
          haStep.playSfx("step", { biomeId: app.state.activeBiomeId });
        }
      }
    } else {
      alien.walkCycle = lerp(alien.walkCycle, 0, clamp(dt * 6, 0, 1));
    }

    if (app.state.shipFlightAnim) {
      updateShipFlightAnim(dt);
    } else {
      const camT = 1 - Math.exp(-app.state.camSmooth * dt);
      cam.x = lerp(cam.x, alien.x, camT);
      cam.y = lerp(cam.y, alien.y, camT);
      app.state.currentZoom = lerp(app.state.currentZoom, getTargetZoom(), camT);
    }

    if (!isTransitSwapping && !app.state.isProgressiveChunkLoading) {
      updateChunks(
        app.state.shipFlightAnim ? ship.x : alien.x,
        app.state.shipFlightAnim ? ship.y : alien.y
      );
    }

    // Collect nearby Level 1 pickups
    if (!isAnyUIOpen()) {
      app.state.playTimeSec += dt;
      if (!isInteractionsLocked()) {
        const pcx = Math.floor(alien.x / app.consts.CHUNK_SIZE);
        const pcy = Math.floor(alien.y / app.consts.CHUNK_SIZE);
        let pickupIntercepted = false;
        for (let dy = -1; dy <= 1 && !pickupIntercepted; dy++) {
          for (let dx = -1; dx <= 1 && !pickupIntercepted; dx++) {
            const ch = chunks.get((pcx + dx) + "," + (pcy + dy));
            if (!ch || !ch.pickups) continue;
            for (const p of ch.pickups) {
              if (p.collected) continue;
              if (Math.hypot(alien.x - p.x, alien.y - p.y) <= 36) {
                if (activeGen && typeof activeGen.onBeforeCollectPickup === "function") {
                  const intercepted = activeGen.onBeforeCollectPickup(
                    p,
                    ch,
                    getBiomeGeneratorEnv(timeSec),
                    (collectOpts) => collectChunkPickup(ch, p, collectOpts),
                    () => discardChunkPickup(ch, p)
                  );
                  if (intercepted === true) {
                    pickupIntercepted = true;
                    break;
                  }
                }
                collectChunkPickup(ch, p);
              }
            }
          }
        }
      }
      extCheckAccum += dt;
      if (extCheckAccum >= 0.5) {
        extCheckAccum = 0;
        syncUnlockedExtensions(false);
      }
      if (!app.state.autosaveDirty && Math.hypot(alien.x - app.state.lastSavedPosX, alien.y - app.state.lastSavedPosY) >= 24) {
        app.state.autosaveDirty = true;
      }
      if (app.state.autosaveDirty) {
        app.state.autosaveTimer += dt;
        if (app.state.autosaveTimer >= app.consts.AUTOSAVE_INTERVAL_SEC) {
          app.state.autosaveTimer = 0;
          saveCurrentSlot(true);
        }
      }
    }

    const shipDx = ship.x - alien.x;
    const shipDy = ship.y - alien.y;
    const toShipDist = Math.hypot(shipDx, shipDy);
    if (!isAnyUIOpen() && !isInteractionsLocked() && !isActiveSpaceshipHidden()) {
      if (toShipDist <= app.consts.SHIP_CONTACT_ENTER_DIST) {
        if (!app.state.shipContactLocked) {
          app.state.shipContactLocked = true;
          openShipUI();
        }
      } else if (toShipDist >= app.consts.SHIP_CONTACT_EXIT_DIST) {
        app.state.shipContactLocked = false;
      }
    }
    const activeCompassTarget = (activeGen && typeof activeGen.getCompassTarget === "function")
      ? activeGen.getCompassTarget(getBiomeGeneratorEnv(timeSec))
      : null;
    if (activeCompassTarget && Number.isFinite(activeCompassTarget.x) && Number.isFinite(activeCompassTarget.y)) {
      const cdx = activeCompassTarget.x - alien.x;
      const cdy = activeCompassTarget.y - alien.y;
      if (Math.hypot(cdx, cdy) > 4) {
        app.state.compassAngle = lerpAngle(app.state.compassAngle, Math.atan2(cdy, cdx), clamp(dt * 10, 0, 1));
      }
    } else if (toShipDist > 4) {
      app.state.compassAngle = lerpAngle(app.state.compassAngle, Math.atan2(shipDy, shipDx), clamp(dt * 10, 0, 1));
    }

    if (!isInteractionsLocked() && resolvedAnchorsById.size > 0) {
      const discRadiusPx = app.consts.DEFAULT_ANCHOR_DISCOVERY_RADIUS_M * app.consts.ANCHOR_PIXELS_PER_METER;
      for (const a of resolvedAnchorsById.values()) {
        if (Math.hypot(alien.x - a.x, alien.y - a.y) <= discRadiusPx) {
          discoverAnchor(a.id, app.state.activeBiomeId);
        }
      }
    }

    if (!app.state.hintDismissed && alien.distance > 80) {
      app.state.hintDismissed = true;
      hintEl.style.opacity = "0";
    }
  }

  const {
    drawPickups,
    drawChunk,
    drawAnchors,
    drawSpaceship,
    drawAlien,
    formatCompactMeters,
    drawCompass,
    drawJoystick,
    drawWorld,
    drawShipFlightOverlay,
    triggerVideoGlitch,
    drawVideoGlitchOverlay,
  } = Object.assign(app.api, window.AssemblageRuntime.createCanvasRenderer(app));
  window.AssemblageRuntime.triggerVideoGlitch = triggerVideoGlitch;

  // --- Système d'extensions HTML (chargement par nom de fichier, hooks d'interception & carton titre) ---
  const settingsExtSlotEl = document.getElementById("settings-extensions-slot");
  const extTitleCardOverlayEl = document.getElementById("ext-titlecard-overlay");
  const extTitleCardEl = document.getElementById("ext-titlecard");
  const extTcBadgeEl = document.getElementById("ext-tc-badge");
  const extTcIconEl = document.getElementById("ext-tc-icon");
  const extTcTitleEl = document.getElementById("ext-tc-title");
  const extTcDescEl = document.getElementById("ext-tc-desc");
  const extTcFileEl = document.getElementById("ext-tc-file");
  const extTcCloseBtnEl = document.getElementById("ext-tc-close-btn");
  const extTcSkipAllBtnEl = document.getElementById("ext-tc-skip-all-btn");
  const extModalOverlayEl = document.getElementById("ext-modal-overlay");
  const extModalTitleEl = document.getElementById("ext-modal-title");
  const extModalBodyEl = document.getElementById("ext-modal-body");
  const extModalCloseBtnEl = document.getElementById("ext-modal-close");
  const extFrameOverlayEl = document.getElementById("ext-frame-overlay");
  const extFrameTitleEl = document.getElementById("ext-frame-title");
  const extFrameCloseBtnEl = document.getElementById("ext-frame-close");
  const extFrameIframeEl = document.getElementById("ext-frame-iframe");
  const shipHubChoicesEl = document.querySelector("#ship-view-hub .hub-choices");

  Object.assign(app.dom, {
    settingsExtSlotEl, extTitleCardOverlayEl, extTitleCardEl, extTcBadgeEl, extTcIconEl,
    extTcTitleEl, extTcDescEl, extTcFileEl, extTcCloseBtnEl, extTcSkipAllBtnEl,
    extModalOverlayEl, extModalTitleEl, extModalBodyEl, extModalCloseBtnEl,
    extFrameOverlayEl, extFrameTitleEl, extFrameCloseBtnEl, extFrameIframeEl,
    shipHubChoicesEl,
  });

  const isExtensionUnlockedFn = (f) => {
    const k = String(f || "");
    if (!k) return false;
    const def = getExtensionsByFilenameMap().get(k);
    const st = (def ? extensionStates.get(getExtKey(def)) : null) || extensionStates.get(k);
    return Boolean(st && st.unlocked);
  };

  function hashExtensionHtml(str) {
    const s = String(str || "");
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `${s.length}:${(h >>> 0).toString(36)}`;
  }

  window.AssemblageExtensions = window.AssemblageExtensions || {};
  const hookWrappers = new Map(); // hookName -> Array<{ id, fn }>
  let nextHookId = 1;
  let extSlotGeneration = 0;
  let titleCardTimer = null;
  let extCheckAccum = 0;

  function getExtKey(extDef) {
    if (!extDef || typeof extDef !== "object") return "";
    const id = String(extDef.id || "").trim();
    if (id) return id;
    return String(extDef.filename || "").trim();
  }

  let cachedExtListRef = null;
  let cachedExtByFilename = new Map();
  function getExtensionsByFilenameMap() {
    const list = Array.isArray(app.data.extensionsData?.extensions) ? app.data.extensionsData.extensions : [];
    if (list !== cachedExtListRef) {
      cachedExtListRef = list;
      cachedExtByFilename = new Map();
      for (const extDef of list) {
        const key = getExtKey(extDef);
        const fname = String(extDef?.filename || "");
        if (key) cachedExtByFilename.set(key, extDef);
        if (fname && !cachedExtByFilename.has(fname)) cachedExtByFilename.set(fname, extDef);
      }
    }
    return cachedExtByFilename;
  }

  async function runWithConcurrency(items, limit, worker) {
    if (!Array.isArray(items) || items.length === 0) return;
    const cap = Math.max(1, Math.min(limit || 6, items.length));
    let cursor = 0;
    const runners = [];
    for (let i = 0; i < cap; i++) {
      runners.push((async () => {
        while (cursor < items.length) {
          const idx = cursor++;
          await worker(items[idx], idx);
        }
      })());
    }
    await Promise.all(runners);
  }

  let pendingElementsRefreshTimer = null;
  let pendingElementsRefreshOpts = { pruneState: false, refreshChunks: false };
  function scheduleElementsRefresh({ pruneState = false, refreshChunks = true } = {}) {
    pendingElementsRefreshOpts.pruneState = pendingElementsRefreshOpts.pruneState || Boolean(pruneState);
    pendingElementsRefreshOpts.refreshChunks = pendingElementsRefreshOpts.refreshChunks || Boolean(refreshChunks);
    if (pendingElementsRefreshTimer !== null) return;
    pendingElementsRefreshTimer = setTimeout(() => {
      const opts = pendingElementsRefreshOpts;
      pendingElementsRefreshTimer = null;
      pendingElementsRefreshOpts = { pruneState: false, refreshChunks: false };
      refreshWorldAndUiAfterElementsChange(opts);
    }, 30);
  }

  function runHook(name, baseFn, ...args) {
    const list = hookWrappers.get(name);
    if (!list || list.length === 0) return baseFn(...args);
    let idx = list.length - 1;
    const invoke = (...callArgs) => {
      if (idx < 0) return baseFn(...callArgs);
      const entry = list[idx--];
      try {
        return entry.fn(invoke, ...callArgs);
      } catch (err) {
        console.error(`[Extension Hook ${name}]`, err);
        return invoke(...callArgs);
      }
    };
    return invoke(...args);
  }

  function addHookWrapper(name, wrapperFn, priority = 0) {
    const id = nextHookId++;
    const prio = Number.isFinite(Number(priority)) ? Number(priority) : 0;
    if (!hookWrappers.has(name)) hookWrappers.set(name, []);
    const list = hookWrappers.get(name);
    list.push({ id, fn: wrapperFn, priority: prio });
    list.sort((a, b) => (a.priority - b.priority) || (a.id - b.id));
    return () => {
      const cur = hookWrappers.get(name);
      if (!cur) return;
      const i = cur.findIndex(x => x.id === id);
      if (i >= 0) cur.splice(i, 1);
    };
  }

  let rewardManager = null;
  const {
    itemMatchesTag,
    hostTagsApi,
    emitHostEvent,
    onHostEvent,
    hostServicesMap,
    worldEntitiesMap,
    worldEntities,
    actorKillsById,
    hostActorsApi,
    spawnActorsForChunk,
    unloadActorsForChunk,
    clearAllChunkActors,
    respawnAllLoadedChunkActors,
    hostAudio,
    getOrCreateHudSlot,
  } = window.AssemblageRuntime.createHostCore({
    getTagsData: () => app.data.tagsData,
    getAnchorsData: () => app.data.anchorsData,
    getActorsData: () => app.data.actorsData,
    getMiniGDManifest: () => app.data.minigdManifest,
    getElementsList: () => app.state.elementsList,
    getElementsById: () => elementsById,
    getActiveBiomeId: () => app.state.activeBiomeId,
    getWorldSeed: () => app.state.worldSeed,
    getActiveBiomeGenerator,
    getBiomeGeneratorEnv,
    getActorModule,
    ensureActorScriptLoaded,
    getChunks: () => chunks,
    getAlien: () => alien,
    CHUNK_SIZE: app.consts.CHUNK_SIZE,
    LANDING_CLEAR_RADIUS: app.consts.LANDING_CLEAR_RADIUS,
    addItem,
    onMobKilledReward: (aid, eff, meta) => (rewardManager ? rewardManager.grantMobReward(aid, eff, meta) : []),
    showToast,
    markAutosaveDirty: () => { app.state.autosaveDirty = true; },
    syncUnlockedExtensions: (...args) => syncUnlockedExtensions(...args),
  });
  if (typeof window.AssemblageRuntime.createRewardManager === "function") {
    rewardManager = window.AssemblageRuntime.createRewardManager({
      getRewardsData: () => app.data.rewardsData,
      getElementsList: () => app.state.elementsList,
      getElementsById: () => elementsById,
      getInventory: () => inventory,
      getDiscovered: () => discovered,
      getCrafted: () => crafted,
      getUnlockedRecipes: () => unlockedRecipes,
      getActiveBiomeId: () => app.state.activeBiomeId,
      getActorArchetype: (aid) => (hostActorsApi && typeof hostActorsApi.get === "function" ? hostActorsApi.get(aid) : null),
      getMiniGDManifest: () => app.data.minigdManifest,
      addItem,
      formatElementInlineHtml,
      escapeHtmlText,
      showToast,
      emitHostEvent,
      markAutosaveDirty: () => { app.state.autosaveDirty = true; },
      renderShipUI: () => { if (app.state.uiOpen) renderShipUI(); },
      syncUnlockedExtensions: (...args) => syncUnlockedExtensions(...args),
      worldEntities,
      getAlien: () => alien,
      getCam: () => cam,
      getElementSpriteInfo,
      hostAudio,
    });
    hostServicesMap.set("rewards", rewardManager);
  }
  const biomeAudio = (typeof window.AssemblageRuntime.createBiomeAudio === "function")
    ? window.AssemblageRuntime.createBiomeAudio({
      hostAudio,
      onHostEvent,
      emitHostEvent,
      getActiveBiome: () => app.state.activeBiome,
      getActiveBiomeId: () => app.state.activeBiomeId,
      getAlien: () => alien,
      getActiveBiomeGenerator,
      getBiomeGeneratorEnv,
      isIntegratedBiome,
    })
    : null;
  if (typeof onHostEvent === "function" && typeof triggerVideoGlitch === "function") {
    onHostEvent("audio:glitch", (payload) => {
      triggerVideoGlitch(payload || {});
    });
  }
  if (biomeAudio) {
    window.AssemblageRuntime.biomeAudio = biomeAudio;
    hostServicesMap.set("biomeAudio", biomeAudio);
  }
  Object.assign(app.world, {
    rewardManager,
    hostTagsApi,
    emitHostEvent,
    onHostEvent,
    hostServicesMap,
    worldEntitiesMap,
    worldEntities,
    actorKillsById,
    hostActorsApi,
    hostAudio,
    biomeAudio,
  });
  if (typeof app.api.syncAudioMuteButtons === "function") {
    app.api.syncAudioMuteButtons();
  }
  function unlockRecipe(eid) {
    const key = String(eid || "").trim();
    if (!key || !elementsById.has(key)) return false;
    const alreadyKnown = crafted.has(key) || unlockedRecipes.has(key);
    if (!crafted.has(key)) {
      unlockedRecipes.add(key);
    }
    app.state.autosaveDirty = true;
    saveCurrentSlot(true);
    emitHostEvent("recipe:unlocked", { id: key, isNew: !alreadyKnown });
    return !alreadyKnown;
  }

  Object.assign(app.api, {
    itemMatchesTag,
    emitHostEvent,
    onHostEvent,
    spawnActorsForChunk,
    unloadActorsForChunk,
    clearAllChunkActors,
    respawnAllLoadedChunkActors,
    getOrCreateHudSlot,
    unlockRecipe,
  });
  if (typeof window.AssemblageRuntime.createDialogueRunner === "function") {
    const dialogueService = window.AssemblageRuntime.createDialogueRunner({
      getDialoguesData: () => app.data.dialoguesData,
      getActorsData: () => app.data.actorsData,
      getElementsById: () => elementsById,
      formatElementInlineHtml,
      formatRichTextHtml: formatRichElementTextHtml,
      getFlag: (k, fb = false) => (campaignFlags.has(String(k)) ? campaignFlags.get(String(k)) : fb),
      setFlag: (k, v = true) => hostProgressApi.setFlag(k, v, true),
      getStat: (k) => Number(campaignStats.get(String(k)) || 0),
      getQty,
      addItem,
      consumeItem,
      unlockRecipe,
      getActorKills: (aid) => Number(actorKillsById.get(String(aid || "")) || 0),
      emitHostEvent,
      showToast,
      setGamePaused,
      isInteractionsLocked: () => isInteractionsLocked(),
      syncUnlockedExtensions: (...args) => syncUnlockedExtensions(...args),
    });
    hostServicesMap.set("dialogue", dialogueService);
  }
  // Bulles d'actions contextuelles au clic sur l'alien (icône uniquement dans chaque bulle)
  const alienBubblesService = (() => {
    const actions = new Map();
    const dismissListeners = new Map();
    let alienScreenX = -9999;
    let alienScreenY = -9999;
    let alienScreenRadius = 0;
    let bubblesOpen = false;
    let onlyBubbleIds = null;
    let bubblesOpenedAt = 0;
    let autoShowOpenedAt = 0;
    let wasAutoShowing = false;
    let autoShowSuppressed = false;
    let isHoveringAlien = false;
    let hoveredBubbleId = null;
    let renderedBubbles = [];
    let lastTouchMs = 0;

    function clampVal(v, lo, hi) {
      return Math.max(lo, Math.min(hi, v));
    }

    function hexToRgba(hex, alpha) {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
      if (!m) return `rgba(56, 232, 255, ${alpha})`;
      const n = parseInt(m[1], 16);
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    }

    function getVisibleActions() {
      const list = [];
      for (const a of actions.values()) {
        if (!a) continue;
        try {
          if (typeof a.isVisible === "function" && !a.isVisible()) continue;
        } catch (_) {
          continue;
        }
        list.push(a);
      }
      list.sort((a, b) => (a.order - b.order) || String(a.id).localeCompare(String(b.id)));
      return list;
    }

    function getAutoShowActions(allVisible) {
      const list = [];
      for (const a of allVisible) {
        if (!a || typeof a.autoShow !== "function") continue;
        try {
          if (a.autoShow()) list.push(a);
        } catch (_) {}
      }
      return list;
    }

    function getActionBadge(action) {
      if (!action || typeof action.badge !== "function") return null;
      try {
        const val = action.badge();
        if (val === null || val === undefined || val === false || val === "" || val === 0) return null;
        return val;
      } catch (_) {
        return null;
      }
    }

    function isAlienTapDelegatedToBiome() {
      const activeGen = getActiveBiomeGenerator();
      return Boolean(activeGen && typeof activeGen.handlesAlienTap === "function" && activeGen.handlesAlienTap());
    }

    function stopAlienMovement() {
      handlePressEnd();
      app.state.hasTarget = false;
      app.state.clickRippleTime = 0;
      keys.clear();
      alien.vx = 0;
      alien.vy = 0;
    }

    function close() {
      bubblesOpen = false;
      onlyBubbleIds = null;
      hoveredBubbleId = null;
      renderedBubbles = [];
    }

    function open(opts = null) {
      let filterIds = null;
      if (opts && Array.isArray(opts.onlyIds)) {
        const cleaned = opts.onlyIds.map((id) => String(id || "").trim()).filter(Boolean);
        if (cleaned.length > 0) filterIds = new Set(cleaned);
      } else if (opts && opts.onlyId) {
        const onlyId = String(opts.onlyId).trim();
        if (onlyId) filterIds = new Set([onlyId]);
      }
      const visible = getVisibleActions();
      const filtered = filterIds ? visible.filter((a) => filterIds.has(a.id)) : visible;
      if (filtered.length === 0 || isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) {
        return false;
      }
      onlyBubbleIds = filterIds;
      bubblesOpen = true;
      bubblesOpenedAt = app.state.currentFrameTimeSec || 0;
      return true;
    }

    function isHitAlien(sx, sy) {
      return alienScreenRadius > 0 && Math.hypot(sx - alienScreenX, sy - alienScreenY) <= alienScreenRadius;
    }

    function hitTestBubble(sx, sy) {
      if (renderedBubbles.length === 0) return null;
      const pad = 5;
      for (let i = renderedBubbles.length - 1; i >= 0; i--) {
        const item = renderedBubbles[i];
        const r = item.rect;
        if (sx >= r.x - pad && sx <= r.x + r.w + pad && sy >= r.y - pad && sy <= r.y + r.h + pad) {
          return item;
        }
      }
      return null;
    }

    function notifyAlienDismiss() {
      for (const fn of dismissListeners.values()) {
        if (typeof fn !== "function") continue;
        try {
          fn();
        } catch (err) {
          console.error("[AlienBubbles] onAlienDismiss error:", err);
        }
      }
    }

    function handlePointerPress(pos, e) {
      const visible = getVisibleActions();
      if (visible.length === 0) {
        if (bubblesOpen) close();
        return false;
      }
      if (!app.state.shipPilotActive && isPointOnCompass(pos.x, pos.y)) {
        if (bubblesOpen) close();
        return false;
      }
      const hitB = hitTestBubble(pos.x, pos.y);
      if (hitB) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stopAlienMovement();
        close();
        autoShowSuppressed = false;
        if (typeof hitB.action.onClick === "function") {
          try { hitB.action.onClick(); } catch (err) { console.error("[AlienBubbles] onClick error:", err); }
        }
        return true;
      }
      if (isHitAlien(pos.x, pos.y)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stopAlienMovement();
        const hadVisibleBubbles = bubblesOpen || renderedBubbles.length > 0;
        if (hadVisibleBubbles) {
          close();
          autoShowSuppressed = true;
          notifyAlienDismiss();
        } else {
          onlyBubbleIds = null;
          bubblesOpen = true;
          autoShowSuppressed = false;
          bubblesOpenedAt = app.state.currentFrameTimeSec || 0;
        }
        return true;
      }
      if (bubblesOpen) {
        close();
      }
      return false;
    }

    canvas.addEventListener("touchstart", (e) => {
      lastTouchMs = performance.now();
      if (isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) {
        if (bubblesOpen) close();
        return;
      }
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const pos = getCanvasPos(t.clientX, t.clientY);
        if (handlePointerPress(pos, e)) return;
      }
    }, { capture: true, passive: false });

    canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (performance.now() - lastTouchMs < 500) return;
      if (isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) {
        if (bubblesOpen) close();
        return;
      }
      const pos = getCanvasPos(e.clientX, e.clientY);
      handlePointerPress(pos, e);
    }, true);

    window.addEventListener("mousemove", (e) => {
      if (performance.now() - lastTouchMs < 500) return;
      const visible = getVisibleActions();
      if (visible.length === 0 || isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) {
        if (isHoveringAlien || hoveredBubbleId) {
          isHoveringAlien = false;
          hoveredBubbleId = null;
          canvas.style.cursor = "";
        }
        return;
      }
      const pos = getCanvasPos(e.clientX, e.clientY);
      const blockedByCompass = !app.state.shipPilotActive && isPointOnCompass(pos.x, pos.y);
      const hitB = blockedByCompass ? null : hitTestBubble(pos.x, pos.y);
      const hitA = !blockedByCompass && !hitB && isHitAlien(pos.x, pos.y);
      const wasInteractive = isHoveringAlien || Boolean(hoveredBubbleId);
      const isInteractive = hitA || Boolean(hitB);
      isHoveringAlien = hitA;
      hoveredBubbleId = hitB ? hitB.action.id : null;
      if (isInteractive !== wasInteractive) {
        canvas.style.cursor = isInteractive ? "pointer" : "";
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape" && bubblesOpen) {
        close();
      }
    });

    function drawHoverHint(drawCtx, sx, sy, scale) {
      if (!isHoveringAlien || isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) return;
      const visible = getVisibleActions();
      if (visible.length === 0) return;
      const tNow = app.state.currentFrameTimeSec || 0;
      const pulse = 0.5 + 0.5 * Math.sin(tNow * 5.0);
      const ringR = (app.state.shipPilotActive ? 74 : 23) * scale + pulse * 2.5;
      const firstCol = typeof visible[0].color === "function" ? visible[0].color() : (visible[0].color || "#38e8ff");
      drawCtx.save();
      drawCtx.strokeStyle = hexToRgba(firstCol, 0.72);
      drawCtx.lineWidth = 2;
      drawCtx.beginPath();
      drawCtx.arc(sx, sy, ringR, 0, Math.PI * 2);
      drawCtx.stroke();
      drawCtx.restore();
    }

    function traceSpeechBubblePath(drawCtx, x, y, w, h, radius, tailX, tailH, tailHalfW) {
      const r = Math.min(radius, w * 0.5, h * 0.5);
      const left = x;
      const top = y;
      const right = x + w;
      const bottom = y + h;
      const minTx = left + r + tailHalfW;
      const maxTx = right - r - tailHalfW;
      const tx = (minTx <= maxTx) ? clampVal(tailX, minTx, maxTx) : (left + w * 0.5);

      drawCtx.beginPath();
      drawCtx.moveTo(left + r, top);
      drawCtx.lineTo(right - r, top);
      drawCtx.quadraticCurveTo(right, top, right, top + r);
      drawCtx.lineTo(right, bottom - r);
      drawCtx.quadraticCurveTo(right, bottom, right - r, bottom);
      drawCtx.lineTo(tx + tailHalfW, bottom);
      drawCtx.lineTo(tx, bottom + tailH);
      drawCtx.lineTo(tx - tailHalfW, bottom);
      drawCtx.lineTo(left + r, bottom);
      drawCtx.quadraticCurveTo(left, bottom, left, bottom - r);
      drawCtx.lineTo(left, top + r);
      drawCtx.quadraticCurveTo(left, top, left + r, top);
      drawCtx.closePath();
      return tx;
    }

    // Tracking 2.5D via billboard source
    const p25dSvc = hostServicesMap.get("parallax25d");
    const billboardCollector = (pushBillboard) => {
      pushBillboard(alien.y - 0.12, (bCtx, projectPoint) => {
        const pt = projectPoint(alien.x, alien.y, 16);
        alienScreenX = pt.x;
        alienScreenY = pt.y;
        alienScreenRadius = app.state.shipPilotActive ? Math.max(48, 72 * pt.scale) : Math.max(24, 32 * pt.scale);
        drawHoverHint(bCtx, pt.x, pt.y, pt.scale);
      }, alien.x);
    };
    if (p25dSvc && typeof p25dSvc.registerSource === "function") {
      p25dSvc.registerSource("__core__:alien_bubbles_hitbox", billboardCollector);
    } else {
      window.Assemblage25DBillboardSources = window.Assemblage25DBillboardSources || new Map();
      window.Assemblage25DBillboardSources.set("__core__:alien_bubbles_hitbox", billboardCollector);
    }

    function update2DScreenPosAndHover(drawCtx) {
      const p25d = hostServicesMap.get("parallax25d");
      if ((p25d && typeof p25d.isActive === "function" && p25d.isActive()) || window.Assemblage25DActive) return;
      const sp = worldToScreenPos(alien.x, alien.y);
      const zoom = app.state.currentZoom || 1;
      alienScreenX = sp.x;
      alienScreenY = sp.y;
      alienScreenRadius = app.state.shipPilotActive ? Math.max(48, 72 * zoom) : Math.max(24, 30 * zoom);
      drawHoverHint(drawCtx, sp.x, sp.y, zoom);
    }

    function drawBubbles(drawCtx, timeSec) {
      const allVisible = getVisibleActions();
      let visible = [];
      let isAutoMode = false;
      if (bubblesOpen) {
        visible = onlyBubbleIds ? allVisible.filter((a) => onlyBubbleIds.has(a.id)) : allVisible;
      } else {
        visible = autoShowSuppressed ? [] : getAutoShowActions(allVisible);
        isAutoMode = visible.length > 0;
      }
      if (visible.length === 0 || isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome() || alienScreenRadius <= 0) {
        if (bubblesOpen) close();
        else renderedBubbles = [];
        wasAutoShowing = false;
        return;
      }
      if (isAutoMode) {
        if (!wasAutoShowing) {
          autoShowOpenedAt = timeSec || 0;
          wasAutoShowing = true;
        }
      } else {
        wasAutoShowing = false;
      }

      const vw = app.state.viewW || window.innerWidth;
      const w = 44;
      const h = 38;
      const radius = 14;
      const tailH = 7;
      const tailHalfW = 5;
      const gap = 10;
      const totalW = visible.length * w + Math.max(0, visible.length - 1) * gap;
      const safe = getSettingsSafeZone();
      let startX = clampVal(Math.round(alienScreenX - totalW * 0.5), 10, Math.max(10, vw - totalW - 10));
      const minY = Math.max(10, Math.ceil(safe.safeTop) + 8);
      const maxXAllowed = Math.max(10, vw - totalW - 10);
      const openedAt = isAutoMode ? autoShowOpenedAt : bubblesOpenedAt;

      const nextRendered = [];
      for (let i = 0; i < visible.length; i++) {
        const action = visible[i];
        const accent = (typeof action.color === "function" ? action.color() : action.color) || "#38e8ff";
        const badgeVal = getActionBadge(action);
        const isHover = hoveredBubbleId === action.id;
        const bob = Math.sin((timeSec || 0) * 3.5 + i * 0.75) * 2.0;
        const tipY = alienScreenY - alienScreenRadius - 10 + bob;
        const baseBy = Math.max(minY, Math.round(tipY - h - tailH));
        let rowStartX = startX;
        let by = baseBy;
        if (baseBy < safe.clearTop && rowStartX < safe.clearLeft) {
          const shiftedX = Math.min(maxXAllowed, safe.clearLeft);
          if (shiftedX >= safe.clearLeft) {
            rowStartX = shiftedX;
          } else {
            by = Math.max(baseBy, safe.clearTop);
          }
        }
        const bx = rowStartX + i * (w + gap);
        const rect = { x: bx, y: by, w, h: h + tailH };
        nextRendered.push({ action, rect });

        const elapsed = Math.max(0, (timeSec || 0) - openedAt - i * 0.03);
        const t = clampVal(elapsed / 0.16, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        const pulse = (badgeVal !== null || isAutoMode) ? (0.5 + 0.5 * Math.sin((timeSec || 0) * 4.5)) : 0;
        const popScale = 0.84 + 0.16 * ease + (isHover ? 0.06 : pulse * 0.03);

        drawCtx.save();
        const pivotX = clampVal(alienScreenX, bx + radius + tailHalfW, bx + w - radius - tailHalfW);
        const pivotY = by + h + tailH;
        drawCtx.globalAlpha = ease;
        drawCtx.translate(pivotX, pivotY);
        drawCtx.scale(popScale, popScale);
        drawCtx.translate(-pivotX, -pivotY);

        // Ombre portée + halo léger sans shadowBlur (évite un flou Canvas2D coûteux à chaque frame)
        drawCtx.save();
        drawCtx.translate(0, 4);
        traceSpeechBubblePath(drawCtx, bx, by, w, h, radius, alienScreenX, tailH, tailHalfW);
        drawCtx.fillStyle = "rgba(0, 0, 0, 0.34)";
        drawCtx.fill();
        drawCtx.restore();

        traceSpeechBubblePath(drawCtx, bx, by, w, h, radius, alienScreenX, tailH, tailHalfW);
        if (isHover || badgeVal !== null) {
          drawCtx.strokeStyle = hexToRgba(accent, isHover ? 0.32 : (0.16 + pulse * 0.16));
          drawCtx.lineWidth = isHover ? 7 : (5 + pulse * 2.5);
          drawCtx.stroke();
        }
        drawCtx.fillStyle = isHover ? "rgba(19, 41, 69, 0.98)" : "rgba(12, 27, 49, 0.96)";
        drawCtx.fill();

        drawCtx.strokeStyle = (isHover || badgeVal !== null) ? accent : hexToRgba(accent, 0.78);
        drawCtx.lineWidth = isHover ? 2 : (badgeVal !== null ? 1.85 : 1.5);
        drawCtx.stroke();

        // Icône uniquement dans la bulle
        const iconText = String((typeof action.icon === "function" ? action.icon() : action.icon) || "✨");
        drawCtx.font = "20px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
        drawCtx.textAlign = "center";
        drawCtx.textBaseline = "middle";
        drawCtx.fillStyle = "#ffffff";
        drawCtx.fillText(iconText, bx + w * 0.5, by + h * 0.5 + 1);

        // Pastille de notification éventuelle en coin haut droit de la bulle
        if (badgeVal !== null) {
          const badgeText = typeof badgeVal === "number" && badgeVal > 9 ? "9+" : String(badgeVal);
          const badgeCx = bx + w - 2;
          const badgeCy = by + 2;
          const badgeR = badgeText.length > 1 ? 10 : 8.5;
          drawCtx.beginPath();
          drawCtx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
          drawCtx.fillStyle = "#ff5e6c";
          drawCtx.fill();
          drawCtx.lineWidth = 2;
          drawCtx.strokeStyle = "#161326";
          drawCtx.stroke();
          drawCtx.font = "900 10.5px 'Fredoka', 'Nunito', system-ui, -apple-system, sans-serif";
          drawCtx.textAlign = "center";
          drawCtx.textBaseline = "middle";
          drawCtx.fillStyle = "#ffffff";
          drawCtx.fillText(badgeText, badgeCx, badgeCy + 0.5);
        }

        drawCtx.restore();
      }
      renderedBubbles = nextRendered;
    }

    return {
      register(def) {
        if (!def || !def.id) return;
        const id = String(def.id).trim();
        if (!id) return;
        const hasAutoShow = typeof def.autoShow === "function";
        if (hasAutoShow) autoShowSuppressed = false;
        actions.set(id, {
          id,
          icon: typeof def.icon === "function" ? def.icon : String(def.icon || "✨"),
          color: def.color || "#38e8ff",
          order: Number.isFinite(Number(def.order)) ? Number(def.order) : 50,
          isVisible: typeof def.isVisible === "function" ? def.isVisible : null,
          autoShow: hasAutoShow ? def.autoShow : null,
          badge: typeof def.badge === "function" ? def.badge : null,
          onClick: typeof def.onClick === "function" ? def.onClick : null,
        });
      },
      unregister(id) {
        const key = String(id || "").trim();
        actions.delete(key);
        if (hoveredBubbleId === key) hoveredBubbleId = null;
        if (getVisibleActions().length === 0) {
          close();
          autoShowSuppressed = false;
        }
      },
      open,
      close,
      isOpen: () => bubblesOpen,
      setAutoShowSuppressed: (flag) => {
        autoShowSuppressed = Boolean(flag);
      },
      onAlienDismiss(id, fn) {
        const key = String(id || "").trim();
        if (!key || typeof fn !== "function") return;
        dismissListeners.set(key, fn);
      },
      offAlienDismiss(id) {
        const key = String(id || "").trim();
        if (!key) return;
        dismissListeners.delete(key);
      },
      isHitTargetOrBubble: (sx, sy) => {
        if (isAnyUIOpen() || isInteractionsLocked() || isAlienTapDelegatedToBiome()) return false;
        if (hitTestBubble(sx, sy)) return true;
        return getVisibleActions().length > 0 && isHitAlien(sx, sy);
      },
      update2DScreenPosAndHover,
      drawBubbles,
    };
  })();
  hostServicesMap.set("alien_bubbles", alienBubblesService);

  alienBubblesService.register({
    id: "ship_pilot_exit",
    icon: "👽",
    color: "#5cebc9",
    order: 1,
    isVisible: () => Boolean(app.state.shipPilotActive),
    onClick: () => {
      stopShipPilot({ land: true });
    },
  });

  if (typeof window.AssemblageRuntime.createQuestManager === "function") {
    const questService = window.AssemblageRuntime.createQuestManager({
      getQuestsData: () => app.data.questsData,
      getFlag: (k, fb = false) => (campaignFlags.has(String(k)) ? campaignFlags.get(String(k)) : fb),
      setFlag: (k, v = true) => hostProgressApi.setFlag(k, v, true),
      getStat: (k) => Number(campaignStats.get(String(k)) || 0),
      addItem,
      onHostEvent,
      emitHostEvent,
      showToast,
      alienBubbles: alienBubblesService,
      getService: (name) => hostServicesMap.get(String(name || "").trim()) || null,
      getElementsById: () => elementsById,
      formatElementInlineHtml,
      formatRichTextHtml: formatRichElementTextHtml,
      renderBiomeIconHtml,
      rewardManager,
      hostAudio,
      isExtensionUnlocked: isExtensionUnlockedFn,
      hasElement: (eid) => {
        const key = String(eid || "").trim();
        return Boolean(key && (discovered.has(key) || getQty(key) > 0));
      },
      getElementQty: (eid) => Number(getQty(String(eid || "").trim()) || 0),
      isAnchorDiscovered: (aid) => {
        const key = String(aid || "").trim();
        if (!key) return false;
        for (const set of discoveredAnchorsByBiome.values()) {
          if (set && set.has(key)) return true;
        }
        return false;
      },
      setGamePaused,
      getAnchorsData: () => app.data.anchorsData,
      getResolvedAnchor: (aid) => resolvedAnchorsById.get(String(aid || "").trim()) || null,
      getActiveBiomeId: () => app.state.activeBiomeId,
      getBiomes: () => app.state.biomes,
      getShipPosition: () => ({ x: Number(ship.x || 0), y: Number(ship.y || 0) }),
      isSpaceshipHidden: () => isActiveSpaceshipHidden(),
    });
    hostServicesMap.set("quests", questService);
  }
  // Progression globale : flags, stats, résultats MiniGD & récompenses génériques
  const hostProgressApi = {
    getFlag: (key, fallback = false) => (campaignFlags.has(String(key)) ? campaignFlags.get(String(key)) : fallback),
    setFlag(key, value = true, persist = true) {
      const k = String(key || "").trim();
      if (!k) return;
      if (value === null || value === undefined || value === false) campaignFlags.delete(k);
      else campaignFlags.set(k, value);
      emitHostEvent("progress:flag", { key: k, value });
      if (persist) saveCurrentSlot(true);
      syncUnlockedExtensions(false);
    },
    getAllFlags: () => mapToPlainObj(campaignFlags),
    getStat: (key) => Number(campaignStats.get(String(key)) || 0),
    setStat(key, value, persist = true) {
      const k = String(key || "").trim();
      const v = Number(value);
      if (!k || !Number.isFinite(v)) return;
      campaignStats.set(k, v);
      emitHostEvent("progress:stat", { key: k, value: v });
      if (persist) saveCurrentSlot(true);
      syncUnlockedExtensions(false);
    },
    incStat(key, delta = 1, persist = true) {
      const k = String(key || "").trim();
      if (!k) return 0;
      const next = Number(campaignStats.get(k) || 0) + (Number(delta) || 0);
      campaignStats.set(k, next);
      emitHostEvent("progress:stat", { key: k, value: next, delta });
      if (persist) saveCurrentSlot(true);
      syncUnlockedExtensions(false);
      return next;
    },
    getAllStats: () => mapToPlainObj(campaignStats),
    getMiniGDResult(targetKey) {
      const k = String(targetKey || "").trim();
      if (!k) return null;
      return minigdResults.get(k) || minigdResults.get(k.split("#")[0]) || null;
    },
    getAllMiniGDResults: () => mapToPlainObj(minigdResults),
    recordMiniGDResult(targetKey, result = {}) {
      const rawKey = String(targetKey || "").trim();
      if (!rawKey) return null;
      const baseKey = rawKey.split("#")[0];
      const won = Boolean(result.won);
      const score = Number.isFinite(Number(result.score)) ? Number(result.score) : 0;
      const updateKey = (k) => {
        const prev = minigdResults.get(k) || { plays: 0, wins: 0, bestScore: 0, lastWon: false, lastScore: 0, lastPlayedAt: "" };
        const isFirstWin = won && prev.wins === 0;
        const next = {
          plays: prev.plays + 1,
          wins: prev.wins + (won ? 1 : 0),
          bestScore: Math.max(prev.bestScore, score),
          lastWon: won,
          lastScore: score,
          lastPlayedAt: new Date().toISOString(),
        };
        minigdResults.set(k, next);
        return { record: next, isFirstWin };
      };
      const primary = updateKey(rawKey);
      if (baseKey && baseKey !== rawKey) updateKey(baseKey);
      emitHostEvent("minigd:result", { target: rawKey, basePath: baseKey, won, score, isFirstWin: primary.isFirstWin, record: primary.record, raw: result });
      if (rewardManager && typeof rewardManager.grantMiniGameReward === "function") {
        rewardManager.grantMiniGameReward(rawKey, {
          won,
          score,
          isFirstWin: primary.isFirstWin,
          basePath: baseKey,
          biomeId: app.state.activeBiomeId,
        });
      }
      saveCurrentSlot(true);
      syncUnlockedExtensions(false);
      return primary;
    },
    grantRewards(rewards, opts = {}) {
      if (!rewards || typeof rewards !== "object") return [];
      const granted = [];
      const grantedHtml = [];
      const isFirstWin = Boolean(opts.isFirstWin);
      const score = Number(opts.score || 0);
      if (rewards.minScoreForReward && score < Number(rewards.minScoreForReward)) return granted;
      const itemBatches = [];
      if (isFirstWin && Array.isArray(rewards.firstWinItems)) itemBatches.push(...rewards.firstWinItems);
      if (Array.isArray(rewards.winItems)) itemBatches.push(...rewards.winItems);
      for (const it of itemBatches) {
        if (!it || !it.id) continue;
        const qty = Math.max(1, Number(it.qty || it.count || 1));
        addItem(String(it.id), qty);
        const el = elementsById.get(String(it.id));
        granted.push(`+${qty} ${el ? `${el.icon} ${el.name}` : it.id}`);
        grantedHtml.push(`+${qty} ${el ? formatElementInlineHtml(el, 18) : escapeHtmlText(it.id)}`);
      }
      if (rewards.setFlag) hostProgressApi.setFlag(rewards.setFlag, true, false);
      if (rewards.incStat) hostProgressApi.incStat(rewards.incStat, 1, false);
      if (rewards.unlockBiome) {
        const bid = String(rewards.unlockBiome).trim();
        if (bid && !unlockedBiomes.has(bid)) {
          unlockedBiomes.add(bid);
          const b = app.state.biomes.find((x) => x && x.id === bid);
          const bTxt = `🌍 ${b ? b.name : bid}`;
          granted.push(bTxt);
          grantedHtml.push(escapeHtmlText(bTxt));
        }
      }
      if (rewards.unlockExtension) {
        unlockExtensionByFilename(String(rewards.unlockExtension), true);
      }
      if (granted.length > 0) {
        renderShipUI();
        saveCurrentSlot(true);
        syncUnlockedExtensions(false);
        showToast(`🎁 Récompense : ${grantedHtml.join(" • ")}`, { html: true });
      }
      return granted;
    },
  };
  app.world.hostProgressApi = hostProgressApi;

  function hasMeaningfulExtensionState(st) {
    if (!st || typeof st !== "object") return false;
    if (st.unlocked || st.permanently_disabled || st.manually_locked || st.enabled === false) return true;
    if (st.state && typeof st.state === "object" && Object.keys(st.state).length > 0) return true;
    return false;
  }

  function exportExtensionStatesObj() {
    const out = {};
    for (const [fname, st] of extensionStates.entries()) {
      if (!hasMeaningfulExtensionState(st)) continue;
      out[fname] = {
        unlocked: Boolean(st.unlocked),
        enabled: st.enabled === undefined ? true : Boolean(st.enabled),
        unlocked_at: String(st.unlocked_at || ""),
        condition_sig: String(st.condition_sig || ""),
        deactivate_sig: String(st.deactivate_sig || ""),
        permanently_disabled: Boolean(st.permanently_disabled),
        manually_locked: Boolean(st.manually_locked),
        state: (st.state && typeof st.state === "object") ? st.state : {},
      };
    }
    return out;
  }

  function importExtensionStatesObj(obj) {
    extensionStates.clear();
    if (!obj || typeof obj !== "object") return;
    for (const [fname, st] of Object.entries(obj)) {
      if (!fname || !hasMeaningfulExtensionState(st)) continue;
      extensionStates.set(String(fname), {
        unlocked: Boolean(st.unlocked),
        enabled: st.enabled === undefined ? true : Boolean(st.enabled),
        unlocked_at: String(st.unlocked_at || ""),
        condition_sig: String(st.condition_sig || ""),
        deactivate_sig: String(st.deactivate_sig || ""),
        permanently_disabled: Boolean(st.permanently_disabled),
        manually_locked: Boolean(st.manually_locked),
        state: (st.state && typeof st.state === "object") ? JSON.parse(JSON.stringify(st.state)) : {},
      });
    }
  }

  function getExtensionStateRecord(filename) {
    if (!extensionStates.has(filename)) {
      extensionStates.set(filename, { unlocked: false, enabled: true, unlocked_at: "", condition_sig: "", deactivate_sig: "", permanently_disabled: false, manually_locked: false, state: {} });
    }
    return extensionStates.get(filename);
  }

  function ensureSettingsExtContainer() {
    let sec = settingsExtSlotEl.querySelector(".settings-ext-section");
    if (!sec) {
      sec = document.createElement("div");
      sec.className = "settings-ext-section";
      const heading = document.createElement("div");
      heading.className = "settings-ext-heading";
      heading.textContent = "🧩 EXTENSIONS ACTIVÉES";
      sec.appendChild(heading);
      const searchInp = document.createElement("input");
      searchInp.type = "search";
      searchInp.className = "settings-ext-search";
      searchInp.placeholder = "🔍 Filtrer les options d'extensions...";
      searchInp.style.cssText = "display:none;width:100%;margin:4px 0 8px 0;padding:7px 10px;border-radius:8px;border:1px solid rgba(115,250,209,0.28);background:rgba(10,18,32,0.85);color:#eefcff;font-size:12.5px;outline:none;";
      searchInp.addEventListener("input", () => {
        const q = searchInp.value.trim().toLowerCase();
        sec.querySelectorAll("[data-ext-setting]").forEach((row) => {
          const txt = (row.textContent || "").toLowerCase();
          row.style.display = (!q || txt.includes(q)) ? "" : "none";
        });
      });
      sec.appendChild(searchInp);
      settingsExtSlotEl.appendChild(sec);
    }
    const rowsCount = sec.querySelectorAll("[data-ext-setting]").length;
    const searchEl = sec.querySelector(".settings-ext-search");
    if (searchEl) searchEl.style.display = rowsCount >= 6 ? "" : "none";
    return sec;
  }

  function cleanupSettingsExtContainerIfEmpty() {
    const sec = settingsExtSlotEl.querySelector(".settings-ext-section");
    if (sec && sec.querySelectorAll("[data-ext-setting]").length === 0) {
      sec.remove();
    }
  }

  function showExtModal({ icon = "🧩", title = "Extension", html = "", text = "", onMount = null, closeButtonOnly = false }) {
    extModalTitleEl.innerHTML = formatRichElementTextHtml(`${icon} ${title}`, 20);
    if (html) extModalBodyEl.innerHTML = html;
    else extModalBodyEl.innerHTML = formatRichElementTextHtml(text, 18);
    app.state.extModalOpen = true;
    app.state.extModalCloseButtonOnly = Boolean(closeButtonOnly);
    setGamePaused("ext_modal", true);
    extModalOverlayEl.classList.add("open");
    if (typeof onMount === "function") {
      try { onMount(extModalBodyEl); } catch (e) { console.error(e); }
    }
    if (typeof enrichDomEmojis === "function") {
      try { enrichDomEmojis(extModalBodyEl, 18); } catch (_e) {}
    }
    if (typeof app.api.syncHistoryGuard === "function") app.api.syncHistoryGuard();
    return extModalBodyEl;
  }

  function closeExtModal() {
    app.state.extModalOpen = false;
    app.state.extModalCloseButtonOnly = false;
    setGamePaused("ext_modal", false);
    extModalOverlayEl.classList.remove("open");
  }

  extModalCloseBtnEl.addEventListener("click", closeExtModal);
  extModalOverlayEl.addEventListener("click", (e) => {
    if (e.target === extModalOverlayEl && !app.state.extModalCloseButtonOnly) closeExtModal();
  });

  function openExtFrame({ filename = "", icon = "🧩", title = "Module" } = {}) {
    if (!filename) return;
    extFrameTitleEl.textContent = `${icon} ${title}`;
    extFrameIframeEl.src = `${ASSET_BASE}extensions/${encodeURIComponent(filename)}`;
    app.state.extFrameOpen = true;
    setGamePaused("ext_frame", true);
    if (biomeAudio && typeof biomeAudio.setExternalFrameActive === "function") {
      biomeAudio.setExternalFrameActive(true);
    }
    extFrameOverlayEl.classList.add("open");
    if (typeof app.api.syncHistoryGuard === "function") app.api.syncHistoryGuard();
    extFrameIframeEl.onload = () => {
      try {
        extFrameIframeEl.contentWindow.postMessage({
          channel: "assemblage_host",
          event: "frame_init",
          slotId: app.state.currentSlotId,
          filename,
          state: getExtensionStateRecord(filename).state,
        }, "*");
      } catch (_e) {}
    };
  }

  function closeExtFrame() {
    app.state.extFrameOpen = false;
    setGamePaused("ext_frame", false);
    if (biomeAudio && typeof biomeAudio.setExternalFrameActive === "function") {
      biomeAudio.setExternalFrameActive(false);
    }
    extFrameOverlayEl.classList.remove("open");
    extFrameIframeEl.src = "about:blank";
  }

  extFrameCloseBtnEl.addEventListener("click", closeExtFrame);
  extFrameOverlayEl.addEventListener("click", (e) => { if (e.target === extFrameOverlayEl) closeExtFrame(); });

  function updateTitleCardSkipBtn() {
    if (!extTcSkipAllBtnEl) return;
    if (titleCardQueue.length > 0) {
      extTcSkipAllBtnEl.textContent = `Tout passer (${titleCardQueue.length + 1})`;
      extTcSkipAllBtnEl.style.display = "inline-block";
    } else {
      extTcSkipAllBtnEl.style.display = "none";
    }
  }

  function interpolateExtText(template, extDef, extraVars = null) {
    const raw = String(template ?? "");
    const fname = String(extDef?.filename || "");
    const name = String(extDef?.name || fname);
    const icon = String(extDef?.icon || "🧩");
    let out = raw
      .replaceAll("{filename}", fname)
      .replaceAll("{name}", name)
      .replaceAll("{icon}", icon);
    if (extraVars && typeof extraVars === "object") {
      for (const [k, v] of Object.entries(extraVars)) {
        out = out.replaceAll(`{${k}}`, String(v ?? ""));
      }
    }
    return out;
  }

  function buildExtTitleCardOptions(extDef, overrides = null) {
    const fname = String(extDef?.filename || "");
    const ui = (extDef && typeof extDef.ui === "object" && extDef.ui) ? extDef.ui : {};
    const rawBadge = String(ui.titleCardBadge || "").trim();
    const rawTitle = String(ui.titleCardTitle || "").trim();
    const rawText = String(ui.titleCardText || "").trim();
    const rawBtn = String(ui.titleCardButtonText || "").trim();
    const durationVal = (ui.titleCardDurationMs !== undefined && ui.titleCardDurationMs !== null)
      ? Math.max(0, Number(ui.titleCardDurationMs))
      : 6500;
    const finalDurationMs = Number.isFinite(durationVal) ? durationVal : 6500;
    const base = {
      filename: fname,
      badge: rawBadge ? interpolateExtText(rawBadge, extDef) : "NOUVELLE EXTENSION ACTIVÉE",
      icon: extDef?.icon || "🧩",
      title: rawTitle ? interpolateExtText(rawTitle, extDef) : (extDef?.name || fname),
      description: rawText ? interpolateExtText(rawText, extDef) : (extDef?.description || extDef?.activationBehavior || ""),
      buttonText: rawBtn ? interpolateExtText(rawBtn, extDef) : "Continuer",
      showFile: ui.titleCardShowFile !== false,
      durationMs: finalDurationMs,
      requireValidationButton: ui.titleCardRequireButton === true || finalDurationMs === 0,
      accentColor: extDef?.accentColor || "#73fad1",
    };
    return overrides ? Object.assign(base, overrides) : base;
  }

  function buildExtToastMessage(extDef) {
    const fname = String(extDef?.filename || "");
    const ui = (extDef && typeof extDef.ui === "object" && extDef.ui) ? extDef.ui : {};
    const customToast = String(ui.toastText || "").trim();
    if (customToast) return interpolateExtText(customToast, extDef);
    return `${extDef?.icon || "🧩"} Extension activée : ${extDef?.name || fname}`;
  }

  function notifyTitleCardClosed(item, reason) {
    if (!item) return;
    for (const listener of Array.from(titleCardCloseListeners)) {
      try { listener(item, reason); } catch (err) { console.error("[TitleCard listener]", err); }
    }
  }

  function showNextTitleCard() {
    if (app.state.extTitleCardOpen || titleCardQueue.length === 0 || app.state.shipFlightAnim) return;
    const item = titleCardQueue.shift();
    app.state.currentTitleCardItem = item;
    setGamePaused("title_card", true);
    extTitleCardEl.style.setProperty("--ext-accent", item.accentColor || "#73fad1");
    extTcBadgeEl.textContent = item.badge || "NOUVELLE EXTENSION ACTIVÉE";
    extTcIconEl.textContent = item.icon || "🧩";
    extTcTitleEl.textContent = item.title || item.filename || "Extension";
    extTcDescEl.style.whiteSpace = "pre-line";
    extTcDescEl.textContent = item.description || "";
    extTcFileEl.textContent = item.fileLabel || `📄 ${item.filename || ""}`;
    extTcFileEl.style.display = (item.showFile === false) ? "none" : "";
    extTcCloseBtnEl.textContent = item.buttonText || "Continuer";
    updateTitleCardSkipBtn();
    app.state.extTitleCardOpen = true;
    extTitleCardOverlayEl.classList.add("open");
    const baCard = (app.world && app.world.biomeAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio) || null;
    if (baCard && typeof baCard.triggerAccent === "function") baCard.triggerAccent("extension_reveal");
    if (titleCardTimer) { clearTimeout(titleCardTimer); titleCardTimer = null; }
    const dur = (item.durationMs !== undefined && item.durationMs !== null) ? Number(item.durationMs) : 6500;
    if (Number.isFinite(dur) && dur > 0) {
      titleCardTimer = setTimeout(() => closeTitleCard("timeout"), dur);
    }
  }

  function closeTitleCard(reason = "button") {
    const closedItem = app.state.currentTitleCardItem;
    app.state.currentTitleCardItem = null;
    if (titleCardTimer) { clearTimeout(titleCardTimer); titleCardTimer = null; }
    app.state.extTitleCardOpen = false;
    extTitleCardOverlayEl.classList.remove("open");
    if (closedItem) notifyTitleCardClosed(closedItem, reason);
    if (titleCardQueue.length > 0) {
      setTimeout(showNextTitleCard, 220);
    } else {
      setGamePaused("title_card", false);
    }
  }

  function skipAllTitleCards() {
    const skippedItems = [];
    if (app.state.currentTitleCardItem) skippedItems.push(app.state.currentTitleCardItem);
    while (titleCardQueue.length > 0) skippedItems.push(titleCardQueue.shift());
    app.state.currentTitleCardItem = null;
    if (titleCardTimer) { clearTimeout(titleCardTimer); titleCardTimer = null; }
    app.state.extTitleCardOpen = false;
    extTitleCardOverlayEl.classList.remove("open");
    updateTitleCardSkipBtn();
    for (const item of skippedItems) {
      notifyTitleCardClosed(item, "skip_all");
    }
    setGamePaused("title_card", false);
  }

  extTcCloseBtnEl.addEventListener("click", () => closeTitleCard("button"));
  if (extTcSkipAllBtnEl) extTcSkipAllBtnEl.addEventListener("click", skipAllTitleCards);
  extTitleCardOverlayEl.addEventListener("click", (e) => {
    if (e.target === extTitleCardOverlayEl) {
      if (app.state.currentTitleCardItem && app.state.currentTitleCardItem.requireValidationButton) return;
      closeTitleCard("backdrop");
    }
  });

  function queueTitleCard(opts) {
    titleCardQueue.push(opts);
    if (app.state.extTitleCardOpen) updateTitleCardSkipBtn();
    else showNextTitleCard();
  }

  const {
    createScopedHost,
    iframeBridgeHosts,
  } = Object.assign(app.api, window.AssemblageRuntime.createScopedHostFactory(app));

  function finalizeDeactivateExtension(extKey) {
    const rec = activeExtensions.get(extKey);
    if (!rec) return;
    const fname = String(rec.extDef?.filename || extKey);
    const mod = window.AssemblageExtensions[fname];
    if (mod && typeof mod.onDeactivate === "function") {
      try { mod.onDeactivate(rec.scopedHost, rec.extDef); } catch (e) { console.error(e); }
    }
    for (const fn of rec.cleanups) {
      try { fn(); } catch (e) { console.error(e); }
    }
    const stillUsesFile = Array.from(activeExtensions.entries()).some(([k, r]) => k !== extKey && String(r.extDef?.filename || k) === fname);
    if (!stillUsesFile) {
      document.querySelectorAll(`style[data-ext-file="${fname}"]`).forEach(el => el.remove());
    }
    if (rec.iframe) rec.iframe.remove();
    iframeBridgeHosts.delete(extKey);
    activeExtensions.delete(extKey);
    if (fname === "parallaxe_25d.html" && typeof syncBiomeDefaultParallax25D === "function") {
      syncBiomeDefaultParallax25D();
    }
  }

  function deactivateExtension(extKey, opts = null) {
    const rec = activeExtensions.get(extKey);
    if (!rec) return;
    const immediate = Boolean(opts && opts.immediate);
    const ls = rec.lifecycleState;
    if (!immediate && ls && ls.outDuration > 0 && ls.alpha > 0.001) {
      ls.deactivating = true;
      return;
    }
    finalizeDeactivateExtension(extKey);
  }

  function updateExtensionLifecycles(dt) {
    if (activeExtensions.size === 0) return;
    const safeDt = Math.max(0, Number(dt) || 0);
    const toFinalize = [];
    for (const [extKey, rec] of activeExtensions.entries()) {
      const ls = rec && rec.lifecycleState;
      if (!ls) continue;
      if (ls.deactivating) {
        if (ls.outDuration > 0) {
          ls.alpha = Math.max(0, ls.alpha - safeDt / ls.outDuration);
        } else {
          ls.alpha = 0;
        }
        if (ls.alpha <= 0.001) {
          ls.alpha = 0;
          toFinalize.push(extKey);
        }
      } else if (ls.alpha < 1) {
        if (ls.inDuration > 0) {
          ls.alpha = Math.min(1, ls.alpha + safeDt / ls.inDuration);
        } else {
          ls.alpha = 1;
        }
      }
    }
    for (const extKey of toFinalize) {
      finalizeDeactivateExtension(extKey);
    }
  }

  function deactivateAllExtensions() {
    extSlotGeneration++;
    loadingExtensions.clear();
    for (const k of Array.from(activeExtensions.keys())) {
      deactivateExtension(k, { immediate: true });
    }
    if (settingsExtSlotEl) {
      settingsExtSlotEl.querySelectorAll("[data-ext-setting]").forEach((el) => el.remove());
      cleanupSettingsExtContainerIfEmpty();
    }
  }

  function resetRuntimeForNewGame() {
    if (app.state.shipPilotActive && typeof stopShipPilot === "function") {
      try { stopShipPilot({ land: false }); } catch (_e) {}
    }
    if (app.state.shipFlightAnim) {
      const f = app.state.shipFlightAnim;
      app.state.shipFlightAnim = null;
      if (f && typeof f.resolveFlight === "function") {
        try { f.resolveFlight({ completed: false, cancelled: true }); } catch (_e) {}
      }
      setGamePaused("biome_travel", false);
    }
    if (typeof closeExtModal === "function") {
      try { closeExtModal(); } catch (_e) {}
    }
    if (typeof closeExtFrame === "function") {
      try { closeExtFrame(); } catch (_e) {}
    }
    titleCardQueue.length = 0;
    app.state.currentTitleCardItem = null;
    if (titleCardTimer) { clearTimeout(titleCardTimer); titleCardTimer = null; }
    app.state.extTitleCardOpen = false;
    if (extTitleCardOverlayEl) extTitleCardOverlayEl.classList.remove("open");
    if (typeof updateTitleCardSkipBtn === "function") updateTitleCardSkipBtn();
    setGamePaused("title_card", false);

    const dlgSvc = hostServicesMap.get("dialogue");
    if (dlgSvc && typeof dlgSvc.reset === "function") {
      try { dlgSvc.reset(); } catch (_e) {}
    } else if (dlgSvc && typeof dlgSvc.close === "function") {
      try { dlgSvc.close(); } catch (_e) {}
    }
    const qSvc = hostServicesMap.get("quests");
    if (qSvc && typeof qSvc.reset === "function") {
      try { qSvc.reset(); } catch (_e) {}
    }
    const bubblesSvc = hostServicesMap.get("alien_bubbles");
    if (bubblesSvc && typeof bubblesSvc.close === "function") {
      try { bubblesSvc.close(); } catch (_e) {}
    }
    const interludeSvc = hostServicesMap.get("ingameInterludes") || (window.AssemblageRuntime && window.AssemblageRuntime.ingameInterludes);
    if (interludeSvc && typeof interludeSvc.stop === "function") {
      try { interludeSvc.stop(); } catch (_e) {}
    }
    if (window.AssemblageCinematics && typeof window.AssemblageCinematics.stopOverlay === "function") {
      try { window.AssemblageCinematics.stopOverlay(); } catch (_e) {}
    }

    for (const reason of Array.from(gamePausedReasons)) {
      if (reason !== "page_hidden" && reason !== "fs_pause") {
        gamePausedReasons.delete(reason);
      }
    }
    if (typeof interactionLockReasons !== "undefined" && interactionLockReasons && typeof interactionLockReasons.clear === "function") {
      interactionLockReasons.clear();
    }
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.remove("assemblage-interactions-locked");
    }

    extElementActions.length = 0;
    extClaimedTouchIds.clear();
    keys.clear();

    app.state.slotA = "";
    app.state.slotB = "";
    app.state.inspectedId = "";
    app.state.shipViewMode = "hub";
    app.state.levelFilter = 0;
    app.state.showDescDetails = false;
    app.state.showUses = false;
    app.state.showShipCompassNeedle = true;
    app.state.alienKnockbackVx = 0;
    app.state.alienKnockbackVy = 0;
    app.state.alienKnockbackTimer = 0;
    app.state.alienHitFlash = 0;
    app.state.hasTarget = false;
    app.state.isHolding = false;
    app.state.joyActive = false;
    app.state.moveTouchId = null;
    app.state.joyTouchId = null;
    app.state.clickRippleTime = 0;
    app.state.p2pSoloSnapshot = null;

    if (ship) {
      ship.x = 0;
      ship.y = 0;
      ship.vx = 0;
      ship.vy = 0;
      ship.angle = 0;
      ship.isPiloting = false;
      ship.thrusterPower = 0;
      ship.isDrifting = false;
      ship.isBoosting = false;
    }
    if (cam) cam.angle = 0;
    window.AssemblageBoatSwimActive = false;
    window.AssemblageBoatSwimMode = "foot";
  }

  async function loadAndActivateExtension(extDef, isFreshUnlock, forceReload = false, isSilentRestore = false) {
    const filename = String(extDef?.filename || "");
    const extKey = getExtKey(extDef);
    if (!filename || !extKey || activeExtensions.has(extKey) || loadingExtensions.has(extKey)) return;
    loadingExtensions.add(extKey);
    const gen = extSlotGeneration;

    const { scopedHost, cleanups, lifecycleState } = createScopedHost(extKey, extDef);
    const url = `${ASSET_BASE}extensions/${encodeURIComponent(filename)}`;
    const baseDir = `${ASSET_BASE}extensions/`;
    const isHttp = (window.location.protocol === "http:" || window.location.protocol === "https:");
    const fetchUrl = isHttp ? `${url}?_ts=${Date.now()}` : url;

    const injectCachedStyles = () => {
      const styles = loadedExtensionStyles.get(filename);
      if (!Array.isArray(styles) || styles.length === 0) return;
      document.querySelectorAll(`style[data-ext-file="${filename}"]`).forEach(el => el.remove());
      for (const cssText of styles) {
        const clone = document.createElement("style");
        clone.dataset.extFile = filename;
        clone.textContent = cssText;
        document.head.appendChild(clone);
      }
    };

    const finishActivateModule = (mod) => {
      if (gen !== extSlotGeneration) return;
      const st = getExtensionStateRecord(extKey);
      if (st.permanently_disabled || evaluateDeactivateCondition(extDef)) return;
      if (filename === "parallaxe_25d.html") {
        const silentSt = extensionStates.get("__biome_default_parallax25d__");
        const silentOverrides = silentSt && silentSt.state && typeof silentSt.state.biomeOverrides === "object"
          ? silentSt.state.biomeOverrides
          : null;
        if (silentOverrides) {
          st.state = st.state && typeof st.state === "object" ? st.state : {};
          const curOverrides = (st.state.biomeOverrides && typeof st.state.biomeOverrides === "object")
            ? st.state.biomeOverrides
            : {};
          st.state.biomeOverrides = Object.assign({}, silentOverrides, curOverrides);
        }
        disposeSilentParallax25D();
      }
      injectCachedStyles();
      activeExtensions.set(extKey, { cleanups, iframe: null, scopedHost, extDef, lifecycleState });
      if (mod && typeof mod.onActivate === "function") {
        try {
          mod.onActivate(scopedHost, Object.assign({}, extDef, { id: extKey, isFreshUnlock, isSilentRestore }));
        } catch (err) {
          console.error(`[Extension ${extKey}] onActivate error:`, err);
        }
      }
    };

    try {
      // Si déjà chargé dans le registre global (sauf si rechargement forcé à chaud)
      if (!forceReload && window.AssemblageExtensions[filename]) {
        finishActivateModule(window.AssemblageExtensions[filename]);
        loadingExtensions.delete(extKey);
        return;
      }

      // Déduplication des fetchs simultanés du même fichier (ex: 61 instances de visuel_sur_ancre.html)
      if (!forceReload && loadingExtensionFiles.has(filename)) {
        await loadingExtensionFiles.get(filename);
        if (gen !== extSlotGeneration) return;
        if (window.AssemblageExtensions[filename]) {
          finishActivateModule(window.AssemblageExtensions[filename]);
          loadingExtensions.delete(extKey);
          return;
        }
      }

      const fileLoadPromise = (async () => {
        const resp = await fetch(fetchUrl, { cache: "no-store" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const htmlText = await resp.text();
        if (gen !== extSlotGeneration) return;
        const doc = new DOMParser().parseFromString(htmlText, "text/html");

        const extractedStyles = [];
        doc.querySelectorAll("style").forEach(st => {
          if (st.textContent) extractedStyles.push(st.textContent);
        });
        loadedExtensionStyles.set(filename, extractedStyles);

        const depUrls = [];
        let combinedSource = htmlText;
        const scripts = Array.from(doc.querySelectorAll("script"));
        const scriptBodies = [];
        for (const sc of scripts) {
          const stype = String(sc.getAttribute("type") || "").trim().toLowerCase();
          if (sc.hasAttribute("data-assemblage-ui-schema") || (stype && stype !== "text/javascript" && stype !== "application/javascript")) {
            continue;
          }
          const srcAttr = sc.getAttribute("src");
          if (srcAttr) {
            const depUrl = resolveBiomeRelativeUrl(baseDir, srcAttr);
            if (!depUrl) continue;
            const depFetchUrl = isHttp ? `${depUrl}?_ts=${Date.now()}` : depUrl;
            const depResp = await fetch(depFetchUrl, { cache: "no-store" });
            if (!depResp.ok) throw new Error(`HTTP ${depResp.status} (${depUrl})`);
            const depCode = await depResp.text();
            if (gen !== extSlotGeneration) return;
            depUrls.push(depUrl);
            combinedSource += "\n/*DEP:" + depUrl + "*/\n" + depCode;
            if (depCode.trim()) scriptBodies.push(depCode);
          } else if (sc.textContent && sc.textContent.trim()) {
            scriptBodies.push(sc.textContent);
          }
        }
        loadedExtensionDeps.set(filename, depUrls);
        loadedExtensionHtmlHash.set(filename, hashExtensionHtml(combinedSource));
        for (const code of scriptBodies) {
          const fn = new Function("host", "ext", code);
          fn(scopedHost, extDef);
        }
      })();
      loadingExtensionFiles.set(filename, fileLoadPromise);
      try {
        await fileLoadPromise;
      } finally {
        if (loadingExtensionFiles.get(filename) === fileLoadPromise) {
          loadingExtensionFiles.delete(filename);
        }
      }
      if (gen !== extSlotGeneration) return;
      finishActivateModule(window.AssemblageExtensions[filename] || null);
    } catch (_fetchErr) {
      if (gen !== extSlotGeneration) return;
      const st = getExtensionStateRecord(extKey);
      if (st.permanently_disabled || evaluateDeactivateCondition(extDef)) return;
      // Fallback file:// via iframe + postMessage
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.dataset.extFile = filename;
      iframe.src = url;
      iframeBridgeHosts.set(extKey, scopedHost);
      activeExtensions.set(extKey, { cleanups, iframe, scopedHost, extDef, lifecycleState });
      iframe.addEventListener("load", () => {
        try {
          iframe.contentWindow.postMessage({
            channel: "assemblage_host",
            event: "init",
            ext: Object.assign({}, extDef, { id: extKey, isFreshUnlock, isSilentRestore }),
            state: scopedHost.state.get(),
          }, "*");
        } catch (e) { console.error(e); }
      });
      document.body.appendChild(iframe);
    } finally {
      loadingExtensions.delete(extKey);
    }
  }

  let silentParallax25DRec = null;
  let silentParallax25DLoading = false;

  function isBiomeDefaultParallax25DActive() {
    const bid = String(app.state.activeBiomeId || "").trim();
    const genId = String(app.state.activeBiomeGeneratorId || "").trim();
    const activeGen = typeof getActiveBiomeGenerator === "function" ? getActiveBiomeGenerator() : null;
    const activeBiome = app.state.activeBiome || null;
    const theme = String((activeBiome && activeBiome.theme) || "").trim();
    return Boolean(
      (activeGen && activeGen.defaultParallax25D === true) ||
      (activeBiome && activeBiome.defaultParallax25D === true) ||
      genId === "dinopok/biome_dinopok" ||
      genId === "biome_dinopok" ||
      bid === "jurassik_decale" ||
      bid === "jungle_fongique" ||
      theme === "fungal"
    );
  }

  function hasRealParallax25DExtension() {
    for (const rec of activeExtensions.values()) {
      if (rec && rec.extDef && String(rec.extDef.filename || "") === "parallaxe_25d.html") {
        return true;
      }
    }
    const realDef = typeof getExtensionsByFilenameMap === "function"
      ? getExtensionsByFilenameMap().get("parallaxe_25d.html")
      : null;
    if (realDef && loadingExtensions.has(getExtKey(realDef))) {
      return true;
    }
    return false;
  }

  function disposeSilentParallax25D() {
    if (!silentParallax25DRec) return;
    const rec = silentParallax25DRec;
    silentParallax25DRec = null;
    for (const fn of rec.cleanups) {
      try { fn(); } catch (e) { console.error(e); }
    }
  }

  async function ensureSilentParallax25D() {
    if (silentParallax25DRec || silentParallax25DLoading) return;
    if (typeof app.api.createScopedHost !== "function") return;
    if (!isBiomeDefaultParallax25DActive() || hasRealParallax25DExtension()) return;
    silentParallax25DLoading = true;
    const filename = "parallaxe_25d.html";
    const baseDef = (typeof getExtensionsByFilenameMap === "function" ? getExtensionsByFilenameMap().get(filename) : null)
      || { filename, name: "Parallaxe 2.5D", priority: 0 };
    const silentDef = Object.assign({}, baseDef, {
      id: "__biome_default_parallax25d__",
      filename,
      __biomeDefaultOnly: true,
    });
    const { scopedHost, cleanups } = app.api.createScopedHost("__biome_default_parallax25d__", silentDef);
    try {
      let mod = window.AssemblageExtensions[filename] || null;
      if (!mod) {
        const url = `${ASSET_BASE}extensions/${encodeURIComponent(filename)}`;
        const isHttp = (window.location.protocol === "http:" || window.location.protocol === "https:");
        const fetchUrl = isHttp ? `${url}?_ts=${Date.now()}` : url;
        const resp = await fetch(fetchUrl, { cache: "no-store" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const htmlText = await resp.text();
        const doc = new DOMParser().parseFromString(htmlText, "text/html");
        const scripts = Array.from(doc.querySelectorAll("script"));
        for (const sc of scripts) {
          const stype = String(sc.getAttribute("type") || "").trim().toLowerCase();
          if (sc.hasAttribute("data-assemblage-ui-schema") || (stype && stype !== "text/javascript" && stype !== "application/javascript")) {
            continue;
          }
          if (!sc.getAttribute("src") && sc.textContent && sc.textContent.trim()) {
            const fn = new Function("host", "ext", sc.textContent);
            fn(scopedHost, silentDef);
          }
        }
        mod = window.AssemblageExtensions[filename] || null;
      }
      if (!isBiomeDefaultParallax25DActive() || hasRealParallax25DExtension() || silentParallax25DRec) {
        for (const fn of cleanups) { try { fn(); } catch (_e) {} }
        return;
      }
      silentParallax25DRec = { scopedHost, cleanups, extDef: silentDef };
      if (mod && typeof mod.onActivate === "function") {
        mod.onActivate(scopedHost, silentDef);
      }
      if (typeof requestPausedRedraw === "function") requestPausedRedraw();
    } catch (_err) {
      for (const fn of cleanups) { try { fn(); } catch (_e) {} }
    } finally {
      silentParallax25DLoading = false;
    }
  }

  function syncBiomeDefaultParallax25D() {
    if (typeof app.api.createScopedHost !== "function") return;
    if (hasRealParallax25DExtension()) {
      disposeSilentParallax25D();
      const p25dSvc = hostServicesMap.get("parallax25d");
      if (p25dSvc && typeof p25dSvc.syncBiomeDefault === "function") {
        p25dSvc.syncBiomeDefault(true);
      }
      return;
    }
    if (isBiomeDefaultParallax25DActive()) {
      ensureSilentParallax25D();
    } else {
      disposeSilentParallax25D();
    }
  }

  Object.assign(app.api, {
    normalizeBiomeGeneratorId,
    getBiomeGeneratorUrl,
    hashBiomeGenHtml,
    resolveBiomeRelativeUrl,
    getBiomeLoadingUi,
    fallbackBiomeLoadingUi,
    ensureBiomeGeneratorLoaded,
    getActiveBiomeGenerator,
    getActorModule,
    ensureActorScriptLoaded,
    ensureActorsLoadedForList,
    reloadModifiedActorScripts,
    makeChunkMaskKey,
    markPickupCollected,
    isChunkPinned,
    isChunkPinnedByOther,
    getPinnedChunkKeys,
    setPinnedChunksForOwner,
    clearPinnedChunksByPrefix,
    inspectChunkPickups,
    isPositionWalkable,
    exportCollectedChunksLRU,
    importCollectedChunksLRU,
    showToast,
    getQty,
    addItem,
    consumeItem,
    canAffordPair,
    getSpawnableElementsForBiome,
    getLevel1ElementsForBiome,
    getBiomeById,
    getElementBiomeSpawns,
    getBiomeMenuElementsForBiome,
    isIntegratedBiome,
    setShipPosition,
    startShipFlightTransition,
    applyGameConfigParams,
    applyActiveBiomeParams,
    syncBiomeDefaultParallax25D,
    updateChunks,
    updateChunksProgressive,
    cancelActivePointer,
    hasUnsavedProgress,
    handlePressEnd,
    getCanvasPos,
    screenToWorld,
    worldToScreenPos,
    isAnyUIOpen,
    isGamePaused,
    hasPauseReason: (reason) => gamePausedReasons.has(String(reason || "default")),
    setGamePaused,
    isInteractionsLocked,
    setInteractionsLocked,
    requestPausedRedraw,
    getCompassLayout,
    isPointOnCompass,
    isActiveSpaceshipHidden,
    getBiomeGeneratorEnv,
    resetZoomToAlien,
    setUseJoystick,
    rgbStr,
    getExtKey,
    getExtensionsByFilenameMap,
    isExtensionUnlockedFn,
    hashExtensionHtml,
    runWithConcurrency,
    scheduleElementsRefresh,
    runHook,
    addHookWrapper,
    getExtensionStateRecord,
    exportExtensionStatesObj,
    importExtensionStatesObj,
    ensureSettingsExtContainer,
    cleanupSettingsExtContainerIfEmpty,
    showExtModal,
    closeExtModal,
    openExtFrame,
    closeExtFrame,
    interpolateExtText,
    buildExtTitleCardOptions,
    buildExtToastMessage,
    queueTitleCard,
    closeTitleCard,
    deactivateExtension,
    loadAndActivateExtension,
    deactivateAllExtensions,
    resetRuntimeForNewGame,
    syncBiomeDefaultParallax25D,
    syncBiomeAudioImmediate: () => {
      if (biomeAudio && typeof biomeAudio.syncBiome === "function") {
        biomeAudio.syncBiome(app.state.activeBiomeId, { immediate: true });
      }
    },
  });

  const {
    evaluateSingleConditionRaw,
    evaluateSingleCondition,
    getExtraConditions,
    combineWithExtraConditions,
    conditionUsesType,
    serializeConditionForSig,
    evaluateExtensionCondition,
    evaluateDeactivateCondition,
    getExtensionConditionSignature,
    getExtensionDeactivateSignature,
    revokeChangedExtensions,
    unlockExtensionByFilename,
    lockExtensionByFilename,
    unlockBiomeById,
    lockBiomeById,
    isBiomeLocked,
    syncUnlockedBiomes,
    syncUnlockedExtensions,
  } = Object.assign(app.api, window.AssemblageRuntime.createConditionsEngine(app));

  const {
    isLocalDevEnvironment,
    hotRefreshRemoteData,
    tryRefreshExtensionsManifestFromDisk,
  } = Object.assign(app.api, window.AssemblageRuntime.createHotReloadManager(app));

  backNavigation = (window.AssemblageRuntime && typeof window.AssemblageRuntime.createBackNavigation === "function")
    ? window.AssemblageRuntime.createBackNavigation(app)
    : null;
  if (backNavigation) {
    Object.assign(app.api, {
      syncHistoryGuard: backNavigation.syncHistoryGuard,
      disableBackGuardForNavigation: backNavigation.disableBackGuardForNavigation,
      ensureHistoryGuard: backNavigation.ensureHistoryGuard,
    });
    hostServicesMap.set("backNavigation", backNavigation);
    window.AssemblageRuntime.backNavigation = backNavigation;
  }

  window.AssemblageHost = {
    version: 1,
    getExtensions: () => (Array.isArray(app.data.extensionsData?.extensions) ? app.data.extensionsData.extensions : []),
    getStates: exportExtensionStatesObj,
    checkNow: () => syncUnlockedExtensions(false),
    refreshRemote: (opts = null) => hotRefreshRemoteData(true, opts),
    unlockExtension: unlockExtensionByFilename,
    lockExtension: lockExtensionByFilename,
    unlockBiome: unlockBiomeById,
    lockBiome: lockBiomeById,
    openExtensionFrame: openExtFrame,
    closeExtensionFrame: closeExtFrame,
    getBiomeGenerators: () => window.AssemblageBiomeGenerators,
    loadBiomeGenerator: ensureBiomeGeneratorLoaded,
    tags: hostTagsApi,
    actors: hostActorsApi,
    hooks: { wrap: addHookWrapper },
  };

  const {
    notifyOpenerState,
    requestScreenWakeLock,
    releaseScreenWakeLock,
  } = window.AssemblageRuntime.initFullscreenAndWakeLock({
    getCurrentScenarioId: () => app.consts.CURRENT_SCENARIO_ID,
    getCurrentSlotId: () => app.state.currentSlotId,
    getUseJoystick: () => app.state.useJoystick,
    setUseJoystick: (v, persist) => setUseJoystick(v, persist),
    getFsPaused: () => app.state.fsPaused,
    setFsPaused: (v) => { app.state.fsPaused = Boolean(v); },
    buildSavePayload,
    saveCurrentSlot,
    applySaveObject,
    showToast,
  });
  app.api.notifyOpenerState = notifyOpenerState;
  setBootLoadingStatus("Chargement du biome…");
  if (app.state.activeBiomeGeneratorId !== "biome_base") {
    await ensureBiomeGeneratorLoaded("biome_base", false, null);
  }
  await ensureBiomeGeneratorLoaded(app.state.activeBiomeGeneratorId, false, null);
  if ((app.state.activeBiomeGeneratorId === "biome_archipel" || app.state.activeBiomeGeneratorId === "biome_plaine_jeux") && window.AssemblageMinigdVotes) {
    await window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 2000, force: false }).catch(() => null);
  }
  resolveAnchors();

  async function loadBootBiomeWithNotice() {
    try {
      const targetGenId = app.state.activeBiomeGeneratorId;
      const bName = (app.state.activeBiome && (app.state.activeBiome.name || app.state.activeBiome.id)) || "biome";
      let loadingUi = getBiomeLoadingUi(targetGenId);
      if (!bootLoadingHidden) {
        setBootLoadingStatus(`Chargement : ${bName}…`);
      } else if (loadingUi) {
        await loadingUi.show(app.state.activeBiome, "Chargement des modules du biome…");
      } else if (fallbackBiomeLoadingUi) {
        await fallbackBiomeLoadingUi.show(app.state.activeBiome, "Chargement du biome…", { delayMs: 160 });
      }
      await ensureBiomeGeneratorLoaded(targetGenId, false, bootLoadingHidden ? app.state.activeBiome : null);
      loadingUi = getBiomeLoadingUi(targetGenId);
      const activeGen = getActiveBiomeGenerator(targetGenId);
      const showProg = Boolean(activeGen && activeGen.showLoadingDuringTransit);
      if (!bootLoadingHidden) {
        setBootLoadingStatus("Génération du terrain… 0%");
      } else if (loadingUi) {
        if (fallbackBiomeLoadingUi) fallbackBiomeLoadingUi.hide({ immediate: true });
        await loadingUi.show(app.state.activeBiome, "Génération du terrain…", { delayMs: 0, progress: 0 });
        await loadingUi.waitFrame();
      } else if (fallbackBiomeLoadingUi && fallbackBiomeLoadingUi.isActive()) {
        fallbackBiomeLoadingUi.update("Génération du terrain…", 0);
        await fallbackBiomeLoadingUi.waitFrame();
      }
      if (typeof ensureActorsLoadedForList === "function" && hostActorsApi) {
        await ensureActorsLoadedForList(hostActorsApi.getForBiome(app.state.activeBiomeId));
      }
      if ((targetGenId === "biome_archipel" || targetGenId === "biome_plaine_jeux") && window.AssemblageMinigdVotes) {
        await window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 1800, force: false }).catch(() => null);
      }
      resolveAnchors();
      if (typeof clearAllChunkActors === "function") clearAllChunkActors();
      chunks.clear();
      app.state.lastCenterKey = "";
      if (showProg || !bootLoadingHidden || (loadingUi && loadingUi.isVisible && loadingUi.isVisible())) {
        await updateChunksProgressive(alien.x, alien.y, (pct) => {
          if (!bootLoadingHidden) {
            setBootLoadingStatus(`Génération du terrain… ${pct}%`);
          } else if (loadingUi) {
            loadingUi.update(`Génération du terrain…`, pct);
          } else if (fallbackBiomeLoadingUi && fallbackBiomeLoadingUi.isActive()) {
            fallbackBiomeLoadingUi.update(`Génération du terrain…`, pct);
          }
        });
      } else {
        updateChunks(alien.x, alien.y);
      }
      requestPausedRedraw();
    } finally {
      const loadingUi = getBiomeLoadingUi(app.state.activeBiomeGeneratorId);
      if (loadingUi) loadingUi.hide();
      if (fallbackBiomeLoadingUi) fallbackBiomeLoadingUi.hide(loadingUi ? { immediate: true } : {});
    }
  }

  if (typeof ensureActorsLoadedForList === "function" && hostActorsApi) {
    await ensureActorsLoadedForList(hostActorsApi.getForBiome(app.state.activeBiomeId));
  }

  let lastTs = null;
  app.state.bootSaveLoaded = true;
  const transferredState = window.__ASSEMBLAGE_TRANSFERRED_STATE;
  if (transferredState && typeof transferredState === "object" && transferredState.payload) {
    if (typeof transferredState.useJoystick === "boolean") {
      setUseJoystick(transferredState.useJoystick, false);
    }
    app.state.suppressAutoBiomeLoad = true;
    let appliedTransferred = false;
    try {
      appliedTransferred = applySaveObject(transferredState.payload, transferredState.slotId || "slot_1", true);
    } finally {
      app.state.suppressAutoBiomeLoad = false;
    }
    if (!appliedTransferred) {
      updateChunks(alien.x, alien.y);
      syncUnlockedExtensions(false);
    } else {
      await loadBootBiomeWithNotice();
      saveCurrentSlot(true, app.state.currentSlotId);
    }
  } else {
    const bootParams = new URLSearchParams(window.location.search);
    const bootForceRestart = bootParams.get("restart") === "1";
    if (bootForceRestart) {
      try {
        bootParams.delete("restart");
        const cleanQs = bootParams.toString();
        const cleanUrl = `${window.location.pathname}${cleanQs ? `?${cleanQs}` : ""}${window.location.hash || ""}`;
        window.history.replaceState({}, "", cleanUrl);
      } catch (_) {}
    }
    app.state.currentSlotId = storageGet(app.consts.SAVE_LAST_KEY) || "slot_1";
    if (bootForceRestart) {
      app.state.suppressAutoBiomeLoad = true;
      try { startNewGame(app.state.currentSlotId); } finally { app.state.suppressAutoBiomeLoad = false; }
      if (!window.AssemblageBiomeGenerators[app.state.activeBiomeGeneratorId]) {
        await loadBootBiomeWithNotice();
      }
    } else if (storageGet(app.consts.SAVE_KEY_PREFIX + app.state.currentSlotId)) {
      app.state.suppressAutoBiomeLoad = true;
      try { loadSlot(app.state.currentSlotId, true); } finally { app.state.suppressAutoBiomeLoad = false; }
      if (!window.AssemblageBiomeGenerators[app.state.activeBiomeGeneratorId]) {
        await loadBootBiomeWithNotice();
      }
    } else {
      randomizeBiomeSeeds();
      applyActiveBiomeParams(app.state.activeBiomeId);
      const bootGen = getActiveBiomeGenerator();
      if (bootGen && typeof bootGen.reset === "function") {
        try { bootGen.reset(); } catch (_e) {}
      }
      if (typeof clearAllChunkActors === "function") clearAllChunkActors();
      chunks.clear();
      app.state.lastCenterKey = "";
      updateChunks(alien.x, alien.y);
      syncUnlockedExtensions(false);
    }
  }
  if (backNavigation && typeof backNavigation.init === "function") {
    backNavigation.init();
  }
  const bootQuestSvc = hostServicesMap.get("quests");
  if (bootQuestSvc && typeof bootQuestSvc.evaluateAutoStarts === "function") {
    bootQuestSvc.evaluateAutoStarts(true);
    if (typeof bootQuestSvc.refreshJournalUi === "function") bootQuestSvc.refreshJournalUi();
  }
  syncBiomeDefaultParallax25D();
  if (biomeAudio && typeof biomeAudio.syncBiome === "function") {
    biomeAudio.syncBiome(app.state.activeBiomeId, { immediate: true });
  }
  function handlePageHidden(isUnload) {
    if (!app.state.isSwitchingScenario && hasUnsavedProgress()) saveCurrentSlot(true);
    notifyOpenerState(isUnload ? "assemblage_popup_closed" : "assemblage_state_sync");
    setGamePaused("page_hidden", true);
    if (biomeAudio && typeof biomeAudio.suspend === "function") biomeAudio.suspend();
    hostAudio.suspend();
    releaseScreenWakeLock();
  }

  function handlePageVisible() {
    setGamePaused("page_hidden", false);
    hostAudio.resume();
    if (biomeAudio && typeof biomeAudio.resume === "function") biomeAudio.resume();
    requestScreenWakeLock();
  }

  window.addEventListener("beforeunload", () => {
    handlePageHidden(true);
  });
  window.addEventListener("pagehide", () => {
    handlePageHidden(true);
  });
  window.addEventListener("pageshow", () => {
    if (!document.hidden) handlePageVisible();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      handlePageHidden(false);
    } else {
      handlePageVisible();
    }
  });

  function frame(now) {
    mainRafId = null;
    const shipFlightRunning = Boolean(app.state.shipFlightAnim) && !gamePausedReasons.has("page_hidden");
    const pausedNow = isGamePaused() && !shipFlightRunning;
    if (pausedNow && pausedFrameRendered) {
      return;
    }

    // Plafond FPS (60 FPS par défaut pour éviter 120 Hz sur ProMotion/mobile, 30 FPS en mode Éco batterie).
    if (!pausedNow && lastTs !== null) {
      const targetFps = app.state.batterySaver ? 30 : 60;
      const minFrameMs = (1000 / targetFps) - 1.5;
      if ((now - lastTs) < minFrameMs) {
        scheduleMainFrame();
        return;
      }
    }

    const dt = lastTs === null ? (1 / 60) : Math.max(0.001, Math.min((now - lastTs) / 1000, 0.05));
    lastTs = now;
    const effectiveNowMs = (pausedNow && pauseStartedAtMs !== null)
      ? (pauseStartedAtMs - pausedTotalOffsetMs)
      : (now - pausedTotalOffsetMs);
    const timeSec = effectiveNowMs / 1000;
    app.state.currentFrameTimeSec = timeSec;
    if (!pausedNow) {
      if (app.state.clickRippleTime > 0) app.state.clickRippleTime = Math.max(0, app.state.clickRippleTime - dt);
      updateExtensionLifecycles(dt);
      runHook("update", update, dt, timeSec);
      worldEntities.updateAll(dt, timeSec);
    }

    ctx.setTransform(app.state.dpr, 0, 0, app.state.dpr, 0, 0);
    ctx.fillStyle = "#14121f";
    ctx.fillRect(0, 0, app.state.viewW, app.state.viewH);

    runHook("drawWorld", drawWorld, timeSec);

    // Superposition météo / atmosphère du générateur de biome
    const overlayGen = getActiveBiomeGenerator();
    if (overlayGen && typeof overlayGen.drawOverlay === "function") {
      overlayGen.drawOverlay(ctx, app.state.viewW, app.state.viewH, timeSec, getBiomeGeneratorEnv(timeSec));
    }

    if (app.state.shipPilotActive) {
      drawShipPilotScreenOverlay(ctx, app.state.viewW, app.state.viewH);
    }

    // Screen-space HUD
    alienBubblesService.update2DScreenPosAndHover(ctx);
    runHook("drawCompass", drawCompass);
    drawJoystick();
    alienBubblesService.drawBubbles(ctx, timeSec);
    runHook("drawHudAfter", () => {}, timeSec);
    if (app.state.shipFlightAnim && typeof drawShipFlightOverlay === "function") {
      drawShipFlightOverlay(timeSec);
    }
    if (typeof drawVideoGlitchOverlay === "function") {
      drawVideoGlitchOverlay(pausedNow ? 0 : dt);
    }

    if (pausedNow) {
      pausedFrameRendered = true;
    } else {
      pausedFrameRendered = false;
      scheduleMainFrame();
    }
  }
  if (typeof app.api.preloadActiveSpriteSheets === "function") {
    setBootLoadingStatus("Chargement des vignettes…");
    await app.api.preloadActiveSpriteSheets(4000);
  }
  app.state.mainLoopReady = true;
  scheduleMainFrame();
  hideBootLoadingOverlay();

  window.AssemblageRuntime.initDebugPanel({
    getResolvedAnchorsById: () => resolvedAnchorsById,
    getMiniGDManifest: () => app.data.minigdManifest,
    getExtensionsData: () => app.data.extensionsData,
    getExtKey,
    getActiveExtensions: () => activeExtensions,
    getHostProgressApi: () => hostProgressApi,
    getWorldEntitiesMap: () => worldEntitiesMap,
    getAlien: () => alien,
    getCam: () => cam,
    updateChunks,
    updateChunksProgressive,
    showToast,
    getElementsList: () => app.state.elementsList,
    addItem,
    renderShipUI,
    saveCurrentSlot,
    syncUnlockedExtensions,
    getLockedBiomes: () => lockedBiomes,
    getUnlockedBiomes: () => unlockedBiomes,
    getBiomes: () => app.state.biomes,
    renderBiomesView,
    deactivateExtension,
    unlockExtensionByFilename,
  });
})();