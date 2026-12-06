// Boucle principale 60fps, écrans & orchestration DinoAlien (runtime/app.js)
(function () {
  const BOOT = window.__DINOALIEN_BOOT_DATA || {};
  const CFG = BOOT.studioConfig || {};
  const ITEMS = Array.isArray(BOOT.items) ? BOOT.items : [];
  const TAGS = Array.isArray(BOOT.tags) ? BOOT.tags : [];
  const JOURNEY_CFG = BOOT.journey || {};
  const GAMES_META = Array.isArray(BOOT.minigames) ? BOOT.minigames : [];

  function getGameSyncKey(g) {
    if (!g) return "";
    return String(g.uid || g.id || "");
  }

  function readGameMapEntry(map, g) {
    if (!map || !g) return null;
    if (g.uid && map[g.uid] !== undefined) return map[g.uid];
    if (g.id && map[g.id] !== undefined) return map[g.id];
    return null;
  }

  function getGameHighScoreConfig(g) {
    if (!g || typeof g !== "object") {
      return { enabled: false, stars: false, time: false };
    }
    if (g.highScore && typeof g.highScore === "object") {
      const enabled = Boolean(g.highScore.enabled);
      const stars = enabled && Boolean(g.highScore.stars);
      const time = enabled && Boolean(g.highScore.time);
      return { enabled: enabled && (stars || time), stars, time };
    }
    if (Array.isArray(g.pauseHighScores)) {
      const stars = g.pauseHighScores.some((s) => s && s.metric === "stars");
      const time = g.pauseHighScores.some((s) => s && s.metric === "time");
      return { enabled: stars || time, stars, time };
    }
    const tagHelper = window.DinoAlienTags;
    const isRest = typeof g.restGame === "boolean"
      ? g.restGame
      : Boolean(
          g.isPause || g.noTimer || (Array.isArray(g.tags) && (tagHelper ? tagHelper.tagsMatch(g.tags, "pause") : g.tags.includes("pause")))
        );
    if (isRest) return { enabled: false, stars: false, time: false };
    return { enabled: true, stars: true, time: true };
  }

  const gameHighScoreConfigs = {};
  for (const g of GAMES_META) {
    if (!g || typeof g !== "object") continue;
    const cfg = getGameHighScoreConfig(g);
    if (g.uid) gameHighScoreConfigs[g.uid] = cfg;
    if (g.id) gameHighScoreConfigs[g.id] = cfg;
  }

  const Audio = window.DinoAlienAudio;
  const Visuals = window.DinoAlienVisuals;
  const Rewards = window.DinoAlienRewards;
  const Sync = window.DinoAlienSync;

  Visuals.setData(BOOT.visuals, BOOT.animations, BOOT.spritesheets);
  Rewards.configure({
    items: ITEMS,
    rewardsByGame: BOOT.rewardsByGame || {},
    microgamesRewards: BOOT.microgamesRewards || {},
    scoring: CFG.scoring || {}
  });
  Sync.configure(Object.assign({}, CFG.firebase || {}, {
    scoreResetEpoch: Number((CFG.scoring && CFG.scoring.scoreResetEpoch) || 1),
    gameHighScoreConfigs
  }));
  if (typeof Sync.seedTagsFromBoot === "function") {
    Sync.seedTagsFromBoot(TAGS, GAMES_META);
  }
  if (typeof Sync.fetchTags === "function" && Sync.isFirebaseActive()) {
    Sync.fetchTags().catch(() => {});
  }

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d", { alpha: false }) || canvas.getContext("2d");

  const screenHome = document.getElementById("screen-home");
  const screenTry = document.getElementById("screen-try");
  const screenIntro = document.getElementById("screen-intro");
  const screenOutro = document.getElementById("screen-outro");
  const screenPause = document.getElementById("screen-pause");
  const screenPauseTags = document.getElementById("screen-pause-tags");
  const screenRest = document.getElementById("screen-rest");
  const screenGameover = document.getElementById("screen-gameover");
  const screenCustom = document.getElementById("screen-custom");
  const screenRank = document.getElementById("screen-rank");
  const screenSettings = document.getElementById("screen-settings");

  const hudEl = document.getElementById("game-hud");
  const hudTimerWrap = document.getElementById("hud-timer-wrap");
  const hudTimerFill = document.getElementById("hud-timer-fill");
  const introTimerFill = document.getElementById("intro-timer-fill");
  const hudHint = document.getElementById("hud-hint");
  const btnHomeFullscreen = document.getElementById("btn-home-fullscreen");
  const btnSettingsFullscreen = document.getElementById("btn-settings-fullscreen");
  const settingsFsState = document.getElementById("settings-fs-state");
  const versionBadge = document.getElementById("version-badge");
  const fpsBadge = document.getElementById("fps-badge");
  const switchShowFps = document.getElementById("switch-show-fps");
  const switchAudio = document.getElementById("switch-audio");
  const switchDoodle = document.getElementById("switch-doodle");
  const btnSettingsHome = document.getElementById("btn-settings-home");
  const btnDiffEasy = document.getElementById("btn-diff-easy");
  const btnDiffNormal = document.getElementById("btn-diff-normal");
  const homeDifficultyHint = document.getElementById("home-difficulty-hint");

  if (versionBadge && CFG.version) {
    versionBadge.textContent = "v" + String(CFG.version).replace(/^v/, "");
  }

  // Plein écran responsive (menu principal + paramètres ; masqué uniquement sur iPhone/iPod ou absence d'API Fullscreen)
  const fullscreenButtons = [btnHomeFullscreen, btnSettingsFullscreen].filter(Boolean);

  function isFullscreenSupported() {
    const ua = navigator.userAgent || "";
    const plat = navigator.platform || "";
    if (/iPhone|iPod/i.test(ua) || /iPhone|iPod/i.test(plat)) return false;
    const el = document.documentElement;
    const hasFs = Boolean(el && (el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen));
    if (!hasFs) return false;
    if (document.fullscreenEnabled === false && document.webkitFullscreenEnabled === false) return false;
    return true;
  }

  function isFullScreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  function syncFsUi() {
    const active = isFullScreenActive();
    const label = active ? "Quitter le plein écran" : "Plein écran";
    for (const btn of fullscreenButtons) {
      const iconEnter = typeof btn.querySelector === "function" ? btn.querySelector(".fs-icon-enter") : null;
      const iconExit = typeof btn.querySelector === "function" ? btn.querySelector(".fs-icon-exit") : null;
      if (iconEnter && iconEnter.style) iconEnter.style.display = active ? "none" : "block";
      if (iconExit && iconExit.style) iconExit.style.display = active ? "block" : "none";
      if (btn.classList) btn.classList.toggle("is-active", active);
      if (typeof btn.setAttribute === "function") {
        btn.setAttribute("aria-pressed", String(active));
        if (btn === btnHomeFullscreen) {
          btn.setAttribute("aria-label", label);
          btn.setAttribute("title", label);
        }
      }
    }
    if (settingsFsState) {
      settingsFsState.textContent = active ? "Activé" : "Fenêtré";
    }
  }

  function toggleFullscreen(e) {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    const el = document.documentElement;
    if (!isFullScreenActive()) {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else if (el.mozRequestFullScreen) el.mozRequestFullScreen();
      else if (el.msRequestFullscreen) el.msRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
      else if (document.msExitFullscreen) document.msExitFullscreen();
    }
  }

  if (fullscreenButtons.length > 0) {
    if (!isFullscreenSupported()) {
      for (const btn of fullscreenButtons) {
        if (btn.classList) btn.classList.add("hidden");
        else if (btn.style) btn.style.display = "none";
      }
    } else {
      syncFsUi();
      for (const btn of fullscreenButtons) {
        btn.addEventListener("click", toggleFullscreen);
      }
      const onFsChange = () => { syncFsUi(); resizeCanvas(); };
      document.addEventListener("fullscreenchange", onFsChange);
      document.addEventListener("webkitfullscreenchange", onFsChange);
      document.addEventListener("mozfullscreenchange", onFsChange);
      document.addEventListener("MSFullscreenChange", onFsChange);
    }
  }

  let viewW = 600;
  let viewH = 600;
  let currentDpr = 1;
  let canvasRect = { left: 0, top: 0, width: 600, height: 600 };
  let currentSafeTop = 108;
  let appState = null;

  function measureSafeTop() {
    const timerShown = appState
      ? (appState.hudTimerOverride
          ? Boolean(appState.hudTimerOverride.visible)
          : !(appState.noTimer || appState.duration <= 0))
      : true;
    const fallback = timerShown ? 108 : 84;
    const cTop = (canvasRect && Number.isFinite(canvasRect.top)) ? canvasRect.top : 0;
    const targetEl = (timerShown && hudTimerWrap) ? hudTimerWrap : hudEl;
    if (targetEl && typeof targetEl.getBoundingClientRect === "function") {
      const r = targetEl.getBoundingClientRect();
      if (r && Number.isFinite(r.bottom) && r.height > 0 && r.bottom > 0 && r.bottom < viewH * 0.45) {
        // +14px = 4px d'ombre portée sous la barre + 10px de marge visuelle
        return Math.max(fallback, Math.ceil(r.bottom - cTop) + 14);
      }
    }
    return fallback;
  }

  function isMobileViewport(w, h) {
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;
    const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    return (coarse || hasTouch) && Math.min(w, h) <= 900;
  }

  function measureViewport() {
    const shell = document.getElementById("app-shell");
    let rawW = window.innerWidth || 600;
    let rawH = window.innerHeight || 600;
    if (shell && typeof shell.getBoundingClientRect === "function") {
      const sr = shell.getBoundingClientRect();
      if (sr && sr.width > 0 && sr.height > 0) {
        rawW = sr.width;
        rawH = sr.height;
      }
    } else if (canvas && typeof canvas.getBoundingClientRect === "function") {
      const cr = canvas.getBoundingClientRect();
      if (cr && cr.width > 0 && cr.height > 0) {
        rawW = cr.width;
        rawH = cr.height;
      }
    }
    const w = Math.max(160, Math.round(rawW));
    const h = Math.max(160, Math.round(rawH));
    const maxDpr = isMobileViewport(w, h) ? 1.5 : 2;
    return {
      w,
      h,
      dpr: Math.min(maxDpr, window.devicePixelRatio || 1)
    };
  }

  function refreshCanvasRect() {
    if (canvas && typeof canvas.getBoundingClientRect === "function") {
      const r = canvas.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) {
        canvasRect = r;
        return;
      }
    }
    canvasRect = { left: 0, top: 0, width: viewW, height: viewH };
  }

  function resizeCanvas(force) {
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
    const m = measureViewport();
    const prevW = viewW;
    const prevH = viewH;
    const sizeChanged = (m.w !== viewW || m.h !== viewH);
    const dprChanged = (m.dpr !== currentDpr);
    if (!force && !sizeChanged && !dprChanged) {
      refreshCanvasRect();
      fitVisibleOverlays();
      return;
    }

    viewW = m.w;
    viewH = m.h;
    currentDpr = m.dpr;
    canvas.width = Math.round(viewW * currentDpr);
    canvas.height = Math.round(viewH * currentDpr);
    ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    refreshCanvasRect();

    if (sizeChanged && appState) {
      currentSafeTop = measureSafeTop();
      if (appState.gameState && typeof appState.gameState === "object") {
        const oldW = appState.gameState.W || prevW || viewW;
        const oldH = appState.gameState.H || prevH || viewH;
        appState.gameState.W = viewW;
        appState.gameState.H = viewH;
        appState.gameState.safeTop = currentSafeTop;
        if (appState.currentDef && typeof appState.currentDef.resize === "function") {
          appState.currentDef.resize(appState.gameState, viewW, viewH, oldW, oldH);
        }
      }
      if (Array.isArray(appState.outroParticles) && prevW > 0 && prevH > 0) {
        const sx = viewW / prevW;
        const sy = viewH / prevH;
        for (const p of appState.outroParticles) {
          p.x *= sx;
          p.y *= sy;
        }
      }
    }
    fitVisibleOverlays();
  }

  const ALL_OVERLAY_SCREENS = [
    screenHome, screenTry, screenIntro, screenOutro,
    screenPause, screenRest, screenGameover, screenCustom, screenRank, screenSettings
  ];

  function fitOverlayScreen(screenEl) {
    if (!screenEl || !screenEl.classList) return;
    if (typeof screenEl.classList.contains === "function" && screenEl.classList.contains("hidden")) return;
    const card = screenEl.firstElementChild;
    if (!card || !card.style || typeof window.getComputedStyle !== "function") return;
    if (screenEl === screenTry) {
      card.style.scale = "1";
      return;
    }
    if (screenEl === screenPause) {
      card.style.scale = "1";
      const cs = window.getComputedStyle(screenEl);
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const availW = Math.max(120, (screenEl.clientWidth || viewW) - padL - padR);
      const availH = Math.max(120, (screenEl.clientHeight || viewH) - padT - padB);
      const natW = Math.max(card.offsetWidth || 0, card.scrollWidth || 0);
      const natH = Math.max(card.offsetHeight || 0, card.scrollHeight || 0);
      if (natW > 0 && natH > 0) {
        const s = Math.min(1, availW / natW, availH / natH);
        card.style.scale = s < 0.999 ? s.toFixed(4) : "1";
      }
      return;
    }
    card.style.scale = "1";
    const cs = window.getComputedStyle(screenEl);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const padT = parseFloat(cs.paddingTop) || 0;
    const padB = parseFloat(cs.paddingBottom) || 0;
    const screenW = screenEl.clientWidth || viewW;
    const screenH = screenEl.clientHeight || viewH;
    const availW = Math.max(120, screenW - padL - padR - 12);
    const availH = Math.max(120, screenH - padT - padB - 12);
    const natW = Math.max(card.offsetWidth || 0, card.scrollWidth || 0);
    const natH = Math.max(card.offsetHeight || 0, card.scrollHeight || 0);
    if (natW <= 0 || natH <= 0) return;
    const scale = Math.min(1, availW / natW, availH / natH);
    card.style.scale = scale < 0.999 ? scale.toFixed(4) : "1";
  }

  function fitVisibleOverlays() {
    for (const el of ALL_OVERLAY_SCREENS) {
      if (el && el.classList && typeof el.classList.contains === "function" && !el.classList.contains("hidden")) {
        fitOverlayScreen(el);
      }
    }
  }

  function showOverlay(screenEl) {
    if (!screenEl || !screenEl.classList) return;
    screenEl.classList.remove("hidden");
    fitOverlayScreen(screenEl);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => fitOverlayScreen(screenEl));
    }
  }

  // Verrouillage strict anti-scroll (souris, trackpad, tactile, clavier virtuel)
  // sauf à l'intérieur des listes explicitement scrollables (ex: menu Essayer sur mobile)
  function isInsideScrollableContainer(target) {
    if (!target || typeof target.closest !== "function") return false;
    const box = target.closest("[data-allow-scroll='true'], .try-menu");
    if (!box) return false;
    return (box.scrollHeight || 0) > (box.clientHeight || 0) + 1;
  }
  function isNativeFormControl(target) {
    if (!target || typeof target.closest !== "function") return false;
    return Boolean(target.closest("input, textarea, select, option"));
  }

  // Empêcher la vibration haptique / le menu natif de clic long sur mobile
  // (Android Chrome / Safari iOS déclenchent un retour haptique si touchstart n'est pas intercepté)
  let activeTouchTap = null;
  document.addEventListener("touchstart", (e) => {
    if (!e || !e.cancelable) return;
    const target = e.target;
    if (isNativeFormControl(target) || isInsideScrollableContainer(target)) {
      activeTouchTap = null;
      return;
    }
    e.preventDefault();
    if (!e.touches || e.touches.length !== 1) {
      activeTouchTap = null;
      return;
    }
    if (target === canvas || (target && typeof target.closest === "function" && target.closest("#game-canvas, [data-no-synth-click='true']"))) {
      activeTouchTap = null;
      return;
    }
    const t = e.touches[0];
    activeTouchTap = {
      id: t.identifier,
      startX: t.clientX,
      startY: t.clientY,
      target: target,
      moved: false
    };
  }, { passive: false });

  window.addEventListener("wheel", (e) => {
    if (isInsideScrollableContainer(e && e.target)) return;
    if (e && e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener("touchmove", (e) => {
    if (activeTouchTap && e && e.touches) {
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === activeTouchTap.id) {
          if (Math.hypot(t.clientX - activeTouchTap.startX, t.clientY - activeTouchTap.startY) > 14) {
            activeTouchTap.moved = true;
          }
          break;
        }
      }
    }
    if (isInsideScrollableContainer(e && e.target)) return;
    const tag = e && e.target && e.target.tagName;
    if (tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") {
      if (e && e.cancelable) e.preventDefault();
    }
  }, { passive: false });
  document.addEventListener("touchend", (e) => {
    if (!activeTouchTap || !e || !e.changedTouches) return;
    let matched = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchTap.id) {
        matched = e.changedTouches[i];
        break;
      }
    }
    if (!matched) return;
    const tap = activeTouchTap;
    activeTouchTap = null;
    if (tap.moved) return;

    const releaseEl = (typeof document.elementFromPoint === "function")
      ? document.elementFromPoint(matched.clientX, matched.clientY)
      : tap.target;
    const interactiveSelector = "button, a, label, [role='button']";
    const startInteractive = (tap.target && typeof tap.target.closest === "function")
      ? tap.target.closest(interactiveSelector)
      : null;
    const endInteractive = (releaseEl && typeof releaseEl.closest === "function")
      ? releaseEl.closest(interactiveSelector)
      : null;

    if (startInteractive) {
      if (startInteractive !== endInteractive || startInteractive.disabled) return;
      if (typeof startInteractive.click === "function") startInteractive.click();
      return;
    }

    const clickTarget = (releaseEl && tap.target && releaseEl === tap.target) ? tap.target : (releaseEl || tap.target);
    if (!clickTarget) return;
    if (typeof clickTarget.click === "function") {
      clickTarget.click();
    } else if (typeof clickTarget.dispatchEvent === "function") {
      clickTarget.dispatchEvent(new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: matched.clientX,
        clientY: matched.clientY
      }));
    }
  }, { passive: true });
  document.addEventListener("touchcancel", () => {
    activeTouchTap = null;
  }, { passive: true });
  window.addEventListener("scroll", () => {
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  }, { passive: true });
  resizeCanvas(true);
  window.addEventListener("resize", () => resizeCanvas(false));
  window.addEventListener("orientationchange", () => resizeCanvas(false));
  if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
    window.visualViewport.addEventListener("resize", () => resizeCanvas(false));
  }
  if (typeof ResizeObserver === "function") {
    const obsTarget = document.getElementById("app-shell") || canvas;
    if (obsTarget) {
      try {
        const ro = new ResizeObserver(() => resizeCanvas(false));
        ro.observe(obsTarget);
      } catch (_err) {}
    }
  }

  // Empêcher le menu contextuel navigateur, la sélection et le drag (clic droit utilisable dans les jeux)
  document.addEventListener("contextmenu", (e) => {
    if (!isNativeFormControl(e && e.target)) e.preventDefault();
  });
  document.addEventListener("selectstart", (e) => {
    if (!isNativeFormControl(e && e.target)) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => {
    if (!isNativeFormControl(e && e.target)) e.preventDefault();
  });

  // État d'entrée unifié tactile + souris (clic gauche & clic droit) + clavier
  const input = {
    x: viewW * 0.5, y: viewH * 0.5,
    down: false, justDown: false, justUp: false,
    rightDown: false, justRightDown: false, justRightUp: false,
    button: 0,
    dx: 0, dy: 0, rubEnergy: 0,
    swipeUp: false, swipeDown: false, swipeLeft: false, swipeRight: false,
    _prevX: viewW * 0.5, _prevY: viewH * 0.5, _downX: 0, _downY: 0, _swiped: false,
    keys: { left: false, right: false, up: false, down: false, action: false },
    justKeys: { left: false, right: false, up: false, down: false, action: false }
  };

  function toCanvasCoords(clientX, clientY) {
    const r = canvasRect;
    const sx = (r.width > 0) ? (viewW / r.width) : 1;
    const sy = (r.height > 0) ? (viewH / r.height) : 1;
    return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy };
  }

  canvas.addEventListener("pointerdown", (e) => {
    Audio.unlock();
    const p = toCanvasCoords(e.clientX, e.clientY);
    input.x = p.x; input.y = p.y;
    input._prevX = p.x; input._prevY = p.y;
    input.button = e.button;
    if (e.button === 2) {
      e.preventDefault();
      input.rightDown = true;
      input.justRightDown = true;
      return;
    }
    input._downX = p.x; input._downY = p.y;
    input._swiped = false;
    input.down = true;
    input.justDown = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = toCanvasCoords(e.clientX, e.clientY);
    input.x = p.x; input.y = p.y;
  });
  function releasePointerInput(e) {
    if (e && e.button === 2) {
      if (input.rightDown) input.justRightUp = true;
      input.rightDown = false;
      return;
    }
    if (input.down) input.justUp = true;
    input.down = false;
  }
  window.addEventListener("pointerup", releasePointerInput);
  window.addEventListener("pointercancel", releasePointerInput);

  function mapKey(code, isDown) {
    const k = input.keys;
    const jk = input.justKeys;
    if (code === "ArrowLeft" || code === "KeyA") { if (isDown && !k.left) jk.left = true; k.left = isDown; }
    if (code === "ArrowRight" || code === "KeyD") { if (isDown && !k.right) jk.right = true; k.right = isDown; }
    if (code === "ArrowUp" || code === "KeyW") { if (isDown && !k.up) jk.up = true; k.up = isDown; }
    if (code === "ArrowDown" || code === "KeyS") { if (isDown && !k.down) jk.down = true; k.down = isDown; }
    if (code === "Space" || code === "Enter") { if (isDown && !k.action) jk.action = true; k.action = isDown; }
  }
  window.addEventListener("keydown", (e) => mapKey(e.code, true));
  window.addEventListener("keyup", (e) => mapKey(e.code, false));

  let renderMode = (CFG.defaultRenderMode === "doodle") ? "doodle" : "normal";
  let userCustomJourney = Object.assign({}, JOURNEY_CFG);
  let journey = window.DinoAlienJourney.createJourneyManager(userCustomJourney, GAMES_META);

  appState = {
    screen: "home", // home | intro | playing | outro | paused | rest | gameover
    time: 0,
    currentMeta: null,
    currentDef: null,
    gameState: null,
    elapsed: 0,
    duration: 30,
    progress: 0,
    currentGameItems: {},
    isPauseGame: false,
    noTimer: false,
    usesMicroTimer: false,
    hudTimerOverride: null,
    tryMode: false,
    introLeft: 2.8,
    introTotal: 2.8,
    introPaused: false,
    introNoTimer: false,
    pendingPauseGame: null,
    outroLeft: 0,
    outroAuto: false,
    outroGuard: 0,
    outroWon: false,
    outroParticles: [],
    outroShake: 0,
    outroPendingEnd: false,
    currentLaunchOptions: null,
    preGameRunSnapshot: null,
    run: {
      lives: 3,
      score: 0,
      dinosSaved: 0,
      gamesPlayed: 0,
      items: {}
    }
  };

  function applyRenderMode(mode) {
    renderMode = mode === "doodle" ? "doodle" : "normal";
    document.body.classList.toggle("doodle-mode", renderMode === "doodle");
    const btnTog = document.getElementById("btn-toggle-doodle");
    if (btnTog) btnTog.textContent = renderMode === "doodle" ? "🎨 Normal" : "✏️ Stick/Doodle";
    if (switchDoodle) switchDoodle.checked = (renderMode === "doodle");
    const doodleStateEl = document.getElementById("settings-doodle-state");
    if (doodleStateEl) doodleStateEl.textContent = renderMode === "doodle" ? "✏️ Doodle" : "🎨 Normal";
  }
  applyRenderMode(renderMode);

  function syncAudioUi() {
    const enabled = Audio.isEnabled();
    if (switchAudio) switchAudio.checked = enabled;
  }
  syncAudioUi();

  // Niveau de difficulté (Normal par défaut ; Facile = temps ×1.25 et gains ÷2)
  const DIFFICULTY_STORAGE_KEY = "dinoalien_difficulty";
  const DIFFICULTIES = {
    normal: { id: "normal", label: "Moyen", timeMult: 1.0, gainMult: 1.0, hint: "⏱️ Temps ×1 • 💎 Gains ×1" },
    easy: { id: "easy", label: "Facile", timeMult: 1.25, gainMult: 0.5, hint: "⏱️ Temps ×1,25 • 💎 Gains ÷2" }
  };
  let difficultyId = "normal";

  function getDifficulty() {
    return DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
  }

  function applyDifficulty(id, persist) {
    difficultyId = (id === "easy") ? "easy" : "normal";
    const diff = getDifficulty();
    if (typeof Rewards.setGainMultiplier === "function") {
      Rewards.setGainMultiplier(diff.gainMult);
    }
    if (btnDiffEasy) {
      btnDiffEasy.classList.toggle("is-active", difficultyId === "easy");
      if (typeof btnDiffEasy.setAttribute === "function") btnDiffEasy.setAttribute("aria-checked", String(difficultyId === "easy"));
    }
    if (btnDiffNormal) {
      btnDiffNormal.classList.toggle("is-active", difficultyId === "normal");
      if (typeof btnDiffNormal.setAttribute === "function") btnDiffNormal.setAttribute("aria-checked", String(difficultyId === "normal"));
    }
    if (homeDifficultyHint) {
      homeDifficultyHint.textContent = diff.hint;
      homeDifficultyHint.classList.toggle("is-easy", difficultyId === "easy");
    }
    if (persist) {
      try { localStorage.setItem(DIFFICULTY_STORAGE_KEY, difficultyId); } catch (_err) {}
    }
  }

  try {
    const savedDiff = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    applyDifficulty(savedDiff === "easy" ? "easy" : "normal", false);
  } catch (_err) {
    applyDifficulty("normal", false);
  }

  // Suivi FPS ultra-léger (pire estimation + clic pour réinitialiser)
  const FPS_STORAGE_KEY = "dinoalien_show_fps";
  let showFps = false;
  let fpsFrames = 0;
  let fpsAccumMs = 0;
  let fpsWorstFrameMs = 0;
  let fpsWorst = Infinity;
  let fpsWarmup = 0;

  function resetFpsStats() {
    fpsFrames = 0;
    fpsAccumMs = 0;
    fpsWorstFrameMs = 0;
    fpsWorst = Infinity;
    fpsWarmup = 2;
    if (fpsBadge) fpsBadge.textContent = "min -- | -- fps";
  }

  function setShowFps(enabled) {
    showFps = Boolean(enabled);
    if (switchShowFps) switchShowFps.checked = showFps;
    if (fpsBadge) fpsBadge.classList.toggle("hidden", !showFps);
    try { localStorage.setItem(FPS_STORAGE_KEY, showFps ? "1" : "0"); } catch (_err) {}
    if (showFps) resetFpsStats();
  }

  try {
    setShowFps(localStorage.getItem(FPS_STORAGE_KEY) === "1");
  } catch (_err) {
    setShowFps(false);
  }

  let settingsOpen = false;
  let settingsReturnScreen = null;

  function openSettings() {
    if (!screenSettings) return;
    if (!settingsOpen) {
      settingsReturnScreen = appState.screen;
      if (appState.screen === "playing" || appState.screen === "intro" || appState.screen === "outro") {
        appState.screen = "paused";
      }
      settingsOpen = true;
    }
    syncAudioUi();
    syncFsUi();
    if (switchDoodle) switchDoodle.checked = (renderMode === "doodle");
    if (switchShowFps) switchShowFps.checked = showFps;
    if (btnSettingsHome) {
      btnSettingsHome.classList.toggle("hidden", settingsReturnScreen === "home");
    }
    showOverlay(screenSettings);
  }

  function closeSettings() {
    if (!settingsOpen) return;
    settingsOpen = false;
    if (screenSettings) screenSettings.classList.add("hidden");
    if (appState.screen === "paused" && (settingsReturnScreen === "playing" || settingsReturnScreen === "intro" || settingsReturnScreen === "outro")) {
      appState.screen = settingsReturnScreen;
    }
    settingsReturnScreen = null;
  }

  function hideAllOverlays() {
    settingsOpen = false;
    settingsReturnScreen = null;
    if (hudEl) hudEl.classList.remove("hud-over-outro");
    [screenHome, screenTry, screenIntro, screenOutro, screenPause, screenPauseTags, screenRest, screenGameover, screenCustom, screenRank, screenSettings].forEach((el) => {
      if (el) el.classList.add("hidden");
    });
  }

  function refreshHomeProfile() {
    const prof = Sync.getProfile();
    const rankLabel = document.getElementById("home-rank-label");
    if (rankLabel) {
      const n = (prof && prof.name) ? String(prof.name).trim() : "";
      rankLabel.textContent = n || "Scores";
    }
    const bar = document.getElementById("home-profile-bar");
    if (bar) {
      bar.innerHTML = `<span class="pill">🦕 ${prof.bestDinosSaved}</span><span class="pill">💎 ${prof.highGain}</span>`;
    }
  }

  const TRY_SCROLL_STORAGE_KEY = "dinoalien_try_scroll_top";
  let tryMenuOpen = false;
  let tryMicroGameMeta = null;
  let tryMenuScrollTop = 0;
  let tryMenuRestoringScroll = false;
  let tryMenuRestoreSeq = 0;

  try {
    if (typeof sessionStorage !== "undefined") {
      const savedTryScroll = Number(sessionStorage.getItem(TRY_SCROLL_STORAGE_KEY));
      if (Number.isFinite(savedTryScroll) && savedTryScroll > 0) {
        tryMenuScrollTop = savedTryScroll;
      }
    }
  } catch (_err) {}

  function isElementHidden(el) {
    return Boolean(el && el.classList && typeof el.classList.contains === "function" && el.classList.contains("hidden"));
  }

  function isTryGameListVisible() {
    const menuEl = document.getElementById("home-try-menu");
    if (!tryMenuOpen || tryMicroGameMeta || !screenTry || !menuEl) return false;
    if (isElementHidden(screenTry) || isElementHidden(menuEl)) return false;
    return true;
  }

  function saveTryMenuScroll() {
    if (tryMenuRestoringScroll || !isTryGameListVisible()) return;
    const menuEl = document.getElementById("home-try-menu");
    if (!menuEl) return;
    const top = Math.max(0, Number(menuEl.scrollTop) || 0);
    tryMenuScrollTop = top;
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(TRY_SCROLL_STORAGE_KEY, String(Math.round(top)));
      }
    } catch (_err) {}
  }

  function restoreTryMenuScroll() {
    const menuEl = document.getElementById("home-try-menu");
    if (!menuEl || !isTryGameListVisible()) return;
    const target = Math.max(0, Number(tryMenuScrollTop) || 0);
    const seq = ++tryMenuRestoreSeq;
    tryMenuRestoringScroll = true;
    menuEl.scrollTop = target;
    tryMenuRestoringScroll = false;
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        if (seq !== tryMenuRestoreSeq || !isTryGameListVisible()) return;
        const latestTarget = Math.max(0, Number(tryMenuScrollTop) || 0);
        tryMenuRestoringScroll = true;
        menuEl.scrollTop = latestTarget;
        tryMenuRestoringScroll = false;
      });
    }
  }

  function getAvailableMicrogames(meta) {
    if (!meta || !Array.isArray(meta.microgames)) return [];
    return meta.microgames.filter((m) => m && m.enabled !== false && (!window.DinoAlienMicrogames || window.DinoAlienMicrogames.get(m.id)));
  }

  function showTryGameList() {
    tryMicroGameMeta = null;
    const headEl = document.getElementById("try-screen-head");
    const titleEl = document.getElementById("try-screen-title");
    const menuEl = document.getElementById("home-try-menu");
    const pickerEl = document.getElementById("try-micro-picker");
    if (titleEl) {
      titleEl.textContent = "";
      if (titleEl.classList) titleEl.classList.add("hidden");
    }
    if (headEl && headEl.classList) headEl.classList.remove("has-title");
    if (menuEl && menuEl.classList) {
      menuEl.classList.remove("hidden");
    }
    if (pickerEl && pickerEl.classList) pickerEl.classList.add("hidden");
    if (tryMenuOpen) {
      fitOverlayScreen(screenTry);
      restoreTryMenuScroll();
    }
  }

  function updateTryMicroHint() {
    const selectEl = document.getElementById("try-micro-select");
    const hintEl = document.getElementById("try-micro-hint");
    if (!selectEl || !hintEl || !tryMicroGameMeta) return;
    const val = selectEl.value || "";
    if (!val) {
      const count = Math.max(1, Math.min(12, Math.floor(Number((tryMicroGameMeta.params && tryMicroGameMeta.params.microCount) || 4))));
      hintEl.textContent = `Série aléatoire de ${count} micro-jeux`;
      return;
    }
    const micros = getAvailableMicrogames(tryMicroGameMeta);
    const chosen = micros.find((m) => m.id === val);
    if (!chosen) {
      hintEl.textContent = "";
      return;
    }
    const parts = [];
    if (chosen.gesture) parts.push(chosen.gesture);
    if (Number(chosen.durationSec) > 0) parts.push(`${Number(chosen.durationSec).toFixed(1).replace(/\.0$/, "")}s`);
    hintEl.textContent = parts.join(" • ");
  }

  function openTryMicroPicker(meta) {
    const micros = getAvailableMicrogames(meta);
    if (micros.length === 0) {
      closeTryMenu();
      startTryGame(meta);
      return;
    }
    saveTryMenuScroll();
    tryMicroGameMeta = meta;
    const headEl = document.getElementById("try-screen-head");
    const titleEl = document.getElementById("try-screen-title");
    const menuEl = document.getElementById("home-try-menu");
    const pickerEl = document.getElementById("try-micro-picker");
    const questionEl = document.getElementById("try-micro-question");
    const selectEl = document.getElementById("try-micro-select");

    const label = meta.shortTitle || meta.name || meta.id;
    if (titleEl) {
      titleEl.textContent = `${meta.icon || "🦕"} ${label}`;
      if (titleEl.classList) titleEl.classList.remove("hidden");
    }
    if (headEl && headEl.classList) headEl.classList.add("has-title");
    if (questionEl) questionEl.textContent = `Quel micro-jeu ${label} veux-tu tester ?`;
    if (selectEl) {
      selectEl.innerHTML = "";
      const allOpt = document.createElement("option");
      allOpt.value = "";
      allOpt.textContent = "🎲 Tous (série aléatoire)";
      selectEl.appendChild(allOpt);
      micros.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.verb ? `${m.title || m.id} — ${m.verb}` : (m.title || m.id);
        selectEl.appendChild(opt);
      });
      selectEl.value = "";
    }
    if (menuEl && menuEl.classList) menuEl.classList.add("hidden");
    if (pickerEl && pickerEl.classList) pickerEl.classList.remove("hidden");
    updateTryMicroHint();
    fitOverlayScreen(screenTry);
    if (selectEl && typeof selectEl.focus === "function") {
      try { selectEl.focus(); } catch (_err) {}
    }
  }

  function closeTryMenu() {
    saveTryMenuScroll();
    tryMenuOpen = false;
    showTryGameList();
    const btn = document.getElementById("btn-home-try");
    if (screenTry) screenTry.classList.add("hidden");
    if (btn) {
      btn.textContent = "🎮 Essayer";
      if (typeof btn.setAttribute === "function") btn.setAttribute("aria-expanded", "false");
    }
  }

  function populateTryMenu() {
    const menu = document.getElementById("home-try-menu");
    if (!menu) return;
    menu.innerHTML = "";
    const list = GAMES_META.filter((g) => g && g.enabled !== false && (!window.DinoAlienGames || window.DinoAlienGames.get(g.id)));
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "try-menu-empty";
      empty.textContent = "Aucun mini-jeu disponible";
      menu.appendChild(empty);
      return;
    }
    list.forEach((g) => {
      const item = document.createElement("button");
      item.type = "button";
      const hasMicros = getAvailableMicrogames(g).length > 0;
      item.className = hasMicros ? "try-menu-item has-subgames" : "try-menu-item";
      if (typeof item.setAttribute === "function") {
        item.setAttribute("role", "menuitem");
        if (hasMicros) {
          item.setAttribute("aria-haspopup", "listbox");
          item.setAttribute("title", "Dérouler les micro-jeux");
        }
      }
      const isPause = journey.isPauseGame(g);
      const shortName = g.shortTitle || g.name || g.id;
      item.innerHTML = `<span class="try-item-icon">${g.icon || "🎮"}</span><span class="try-item-name">${shortName}</span>${isPause ? `<span class="try-item-badge">Repos</span>` : ""}${hasMicros ? `<span class="try-item-arrow" aria-hidden="true">▾</span>` : ""}`;
      item.addEventListener("click", (e) => {
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        if (hasMicros) {
          Audio.playTick();
          openTryMicroPicker(g);
          return;
        }
        closeTryMenu();
        startTryGame(g);
      });
      menu.appendChild(item);
    });
  }

  function toggleTryMenu(e) {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    const btn = document.getElementById("btn-home-try");
    if (!screenTry) return;
    if (tryMenuOpen) {
      closeTryMenu();
      return;
    }
    populateTryMenu();
    showTryGameList();
    tryMenuOpen = true;
    showOverlay(screenTry);
    restoreTryMenuScroll();
    if (btn) {
      btn.textContent = "🎮 Essayer";
      if (typeof btn.setAttribute === "function") btn.setAttribute("aria-expanded", "true");
    }
  }

  function startTryGame(meta, options) {
    if (!meta) return;
    Audio.unlock();
    closeTryMenu();
    appState.tryMode = true;
    if (typeof Rewards.resetCarry === "function") Rewards.resetCarry();
    appState.run = {
      lives: Math.max(1, Number(userCustomJourney.maxLives) || 3),
      score: 0,
      stars: 0,
      dinosSaved: 0,
      gamesPlayed: 0,
      items: {}
    };
    launchGameMeta(meta, options);
  }

  function showHome() {
    appState.screen = "home";
    appState.tryMode = false;
    appState.currentMeta = null;
    appState.currentDef = null;
    appState.currentLaunchOptions = null;
    appState.preGameRunSnapshot = null;
    appState.gameState = null;
    appState.progress = 0;
    appState.currentGameItems = {};
    appState.isPauseGame = false;
    appState.noTimer = false;
    appState.introNoTimer = false;
    appState.pendingPauseGame = null;
    appState.usesMicroTimer = false;
    appState.hudTimerOverride = null;
    appState.outroAuto = false;
    appState.outroPendingEnd = false;
    closeTryMenu();
    hideAllOverlays();
    hudEl.classList.add("hidden");
    hudHint.classList.add("hidden");
    refreshHomeProfile();
    showOverlay(screenHome);
  }

  let hudTimerVisible = null;
  function updateHud() {
    const ov = appState.hudTimerOverride;
    const shouldShow = ov
      ? Boolean(ov.visible)
      : !(appState.noTimer || appState.duration <= 0);
    if (shouldShow !== hudTimerVisible) {
      hudTimerVisible = shouldShow;
      hudTimerWrap.style.visibility = shouldShow ? "visible" : "hidden";
    }
    if (shouldShow) {
      const ratio = ov
        ? Math.max(0, Math.min(1, Number(ov.ratio) || 0))
        : Math.max(0, 1 - appState.elapsed / Math.max(0.1, appState.duration));
      hudTimerFill.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
  }

  function getBagTotal(bag) {
    if (!bag) return 0;
    let sum = 0;
    for (const v of Object.values(bag)) {
      sum += Math.max(0, Math.floor(Number(v) || 0));
    }
    return sum;
  }

  function mergeIntoBag(target, gained) {
    if (!target || !gained) return;
    for (const [k, v] of Object.entries(gained)) {
      const amt = Math.max(0, Math.floor(Number(v) || 0));
      if (amt > 0) target[k] = (target[k] || 0) + amt;
    }
  }

  function mergeItems(gained) {
    if (!gained) return;
    mergeIntoBag(appState.run.items, gained);
  }

  function cloneRunState(run) {
    const r = run || {};
    return {
      lives: r.lives,
      score: r.score,
      stars: r.stars || 0,
      dinosSaved: r.dinosSaved,
      gamesPlayed: r.gamesPlayed,
      items: Object.assign({}, r.items || {})
    };
  }

  function rollbackCurrentGameItems() {
    const cur = appState.currentGameItems;
    const bag = appState.run && appState.run.items;
    if (!cur || !bag) return;
    for (const [k, v] of Object.entries(cur)) {
      const amt = Math.max(0, Math.floor(Number(v) || 0));
      if (amt > 0 && bag[k] !== undefined) {
        bag[k] = Math.max(0, Math.floor(Number(bag[k]) || 0) - amt);
      }
    }
    appState.currentGameItems = {};
  }

  function launchGameMeta(meta, options) {
    if (!meta) { showRestScreen(journey.getPausePool()); return; }
    const def = window.DinoAlienGames && window.DinoAlienGames.get(meta.id);
    if (!def) { advanceJourney(); return; }

    const opts = options || {};
    const diff = getDifficulty();
    appState.currentMeta = meta;
    appState.currentDef = def;
    appState.currentLaunchOptions = opts.forcedMicroId ? { forcedMicroId: opts.forcedMicroId } : {};
    appState.preGameRunSnapshot = cloneRunState(appState.run);
    const hasMicrogames = meta.id === "dinodumb" || (Array.isArray(meta.microgames) && meta.microgames.length > 0);
    appState.isPauseGame = journey.isPauseGame(meta);
    appState.noTimer = Boolean(meta.noTimer);
    appState.usesMicroTimer = hasMicrogames;
    appState.hudTimerOverride = hasMicrogames ? { visible: true, ratio: 1 } : null;
    const baseDuration = (appState.noTimer || hasMicrogames) ? 0 : Math.max(4, Number(meta.durationSec) || 30);
    appState.duration = (appState.noTimer || hasMicrogames) ? 0 : baseDuration * diff.timeMult;
    appState.elapsed = 0;
    appState.progress = 0;
    appState.currentGameItems = {};
    hideAllOverlays();
    hudEl.classList.remove("hidden");
    hudHint.textContent = "";
    hudHint.classList.add("hidden");
    updateHud();
    currentSafeTop = measureSafeTop();

    appState.gameState = def.init({
      W: viewW,
      H: viewH,
      safeTop: currentSafeTop,
      params: meta.params || {},
      meta,
      forcedMicroId: opts.forcedMicroId || "",
      mode: renderMode,
      difficulty: diff.id,
      timeMult: diff.timeMult,
      gainMult: diff.gainMult,
      audio: Audio,
      visuals: Visuals
    });
    if (appState.gameState && typeof appState.gameState === "object") {
      appState.gameState.safeTop = currentSafeTop;
    }

    const skipIntro = Boolean(opts.skipIntro) || Boolean(meta.skipIntro) || (Array.isArray(meta.microgames) && meta.microgames.length > 0);

    // Pour les macro-mini-jeux (ex: DinoDumb), on n'affiche pas le carton d'intro général :
    // on passe directement en jeu pour laisser le carton d'intro propre au micro-jeu.
    if (skipIntro) {
      appState.screen = "playing";
      return;
    }

    // Modale d'intro : si introDurationSec == 0, le temps est indéfini (fermeture au clic / OK)
    appState.screen = "intro";
    const hasMetaIntro = meta.introDurationSec !== undefined && meta.introDurationSec !== null && meta.introDurationSec !== "";
    const hasJourneyIntro = userCustomJourney.introDurationSec !== undefined && userCustomJourney.introDurationSec !== null && userCustomJourney.introDurationSec !== "";
    const rawIntro = hasMetaIntro
      ? Number(meta.introDurationSec)
      : (hasJourneyIntro ? Number(userCustomJourney.introDurationSec) : 2.8);
    const introSec = Number.isFinite(rawIntro) ? Math.max(0, rawIntro) : 2.8;
    const isIndefiniteIntro = introSec <= 0;
    appState.introNoTimer = isIndefiniteIntro;
    appState.introTotal = isIndefiniteIntro ? 0 : Math.max(0.4, introSec);
    appState.introLeft = appState.introTotal;
    appState.introPaused = false;
    const introTimerBar = document.getElementById("intro-timer-bar");
    const introBarEl = introTimerFill || document.getElementById("intro-timer-fill");
    const okBtn = document.getElementById("btn-intro-ok");
    const clickHintEl = document.getElementById("intro-click-hint");
    if (screenIntro && screenIntro.classList) {
      screenIntro.classList.toggle("intro-no-timer", isIndefiniteIntro);
    }
    if (introTimerBar && introTimerBar.classList) {
      introTimerBar.classList.toggle("hidden", isIndefiniteIntro);
    }
    if (introBarEl) {
      introBarEl.style.transform = "scaleX(1)";
      if (introBarEl.parentElement) introBarEl.parentElement.classList.remove("intro-timer-paused");
    }
    if (okBtn) {
      okBtn.textContent = "OK";
      if (okBtn.classList) okBtn.classList.remove("hidden");
    }
    if (clickHintEl && clickHintEl.classList) {
      clickHintEl.classList.toggle("hidden", !isIndefiniteIntro || appState.isPauseGame);
    }

    document.getElementById("intro-icon").textContent = meta.icon || "🦕";
    document.getElementById("intro-gesture").textContent = appState.isPauseGame
      ? (meta.name || meta.gesture || "Pause")
      : (meta.gesture || "Tapote / Glisse");
    document.getElementById("intro-goal").textContent = appState.isPauseGame
      ? (meta.description || meta.goal || "Profite de cette pause libre sans chrono !")
      : (meta.goal || "Sauve les dinos !");
    const introCard = screenIntro.querySelector(".intro-card");
    if (introCard && introCard.style && typeof introCard.style.setProperty === "function") {
      introCard.style.setProperty("--intro-accent", meta.accentColor || "#ff6a2b");
    }

    showOverlay(screenIntro);
  }

  function startPlayingFromIntro() {
    if (appState.screen !== "intro") return;
    appState.screen = "playing";
    hideAllOverlays();
  }

  function resolveItemEntries(gainedMap) {
    const out = [];
    if (!gainedMap) return out;
    for (const [id, amt] of Object.entries(gainedMap)) {
      const n = Number(amt || 0);
      if (n <= 0) continue;
      const meta = ITEMS.find((it) => it.id === id) || { id, icon: "💎", shortLabel: id, color: "#ffd23f" };
      out.push({ id, icon: meta.icon || "💎", shortLabel: meta.shortLabel || meta.name || id, color: meta.color || "#ffd23f", amount: n });
    }
    return out;
  }

  function loseRandomResource() {
    const bag = appState.run && appState.run.items ? appState.run.items : null;
    if (!bag) return null;
    const owned = Object.entries(bag).filter(([, amt]) => Number(amt || 0) > 0);
    if (owned.length === 0) return null;
    const [id, rawAmt] = owned[Math.floor(Math.random() * owned.length)];
    const before = Math.floor(Number(rawAmt) || 0);
    const after = Math.max(0, before - 1);
    bag[id] = after;
    const meta = ITEMS.find((it) => it.id === id) || { id, icon: "💎", shortLabel: id, color: "#ffd23f" };
    return {
      id,
      icon: meta.icon || "💎",
      shortLabel: meta.shortLabel || meta.name || id,
      color: meta.color || "#ffd23f",
      amount: 1,
      before,
      after
    };
  }

  function spawnOutroParticles(won, lostEntry, skipDur) {
    const arr = [];
    if (lostEntry) {
      const dur = Math.max(0.55, Number(skipDur) || 1.0);
      const cols = [lostEntry.color || "#ff6a2b", "#ff5e6c", "#ffd23f", "#fb923c"];
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 85 + Math.random() * 190;
        const life = dur * (0.65 + Math.random() * 0.45);
        arr.push({
          x: viewW * 0.5,
          y: viewH * 0.5,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 110,
          size: 5 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          color: cols[i % cols.length],
          life,
          maxLife: life
        });
      }
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.85 + (i / 4) * (Math.PI * 0.7) + (Math.random() - 0.5) * 0.25;
        const sp = 110 + Math.random() * 110;
        const life = dur * (0.85 + Math.random() * 0.25);
        arr.push({
          x: viewW * 0.5 + (Math.random() - 0.5) * 32,
          y: viewH * 0.52,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 70,
          size: 22 + Math.random() * 10,
          rot: (Math.random() - 0.5) * 0.5,
          vrot: (Math.random() - 0.5) * 6,
          color: lostEntry.color || "#ff5e6c",
          emoji: lostEntry.icon || "💎",
          life,
          maxLife: life
        });
      }
      return arr;
    }
    const count = won ? 46 : 22;
    const cols = won ? ["#5ef2d6", "#ffd23f", "#38e59d", "#ff6a2b", "#c084fc"] : ["#ff5e6c", "#ff6a2b", "#475569"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (won ? 140 : 90) + Math.random() * 240;
      const life = 0.9 + Math.random() * 0.8;
      arr.push({
        x: viewW * 0.5,
        y: viewH * 0.45,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (won ? 120 : 40),
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: cols[i % cols.length],
        life,
        maxLife: life
      });
    }
    return arr;
  }

  function proceedAfterOutro() {
    if (appState.screen !== "outro" || appState.outroGuard > 0) return;
    hideAllOverlays();
    if (appState.tryMode) {
      showHome();
      return;
    }
    if (appState.outroPendingEnd) {
      endRun(appState.outroWon);
      return;
    }
    advanceJourney();
  }

  function restartCurrentGameFromOutro() {
    if (appState.screen !== "outro" || appState.outroGuard > 0) return;
    const meta = appState.currentMeta;
    if (!meta) {
      proceedAfterOutro();
      return;
    }
    const launchOpts = Object.assign({}, appState.currentLaunchOptions || {}, { skipIntro: true });
    appState.outroAuto = false;
    appState.outroLeft = 0;
    appState.outroPendingEnd = false;
    input.justDown = false;
    input.justUp = false;
    input.justKeys.action = false;
    Audio.unlock();
    Audio.playTick();
    if (appState.tryMode) {
      startTryGame(meta, launchOpts);
      return;
    }
    if (appState.preGameRunSnapshot) {
      appState.run = cloneRunState(appState.preGameRunSnapshot);
    } else {
      rollbackCurrentGameItems();
    }
    launchGameMeta(meta, launchOpts);
  }

  function finishCurrentGame(won, msg, extra) {
    const stats = extra || {};
    if (appState.screen !== "playing" && appState.screen !== "paused" && !(stats.skipped && appState.screen === "intro")) return;
    const g = appState.currentMeta;
    appState.run.gamesPlayed += 1;

    let lostEntry = null;
    if (!appState.isPauseGame) {
      if (won) {
        Audio.playWin();
        appState.run.score += Math.round(50 * getDifficulty().gainMult);
      } else if (!stats.skipped) {
        Audio.playFail();
        appState.run.lives = Math.max(0, appState.run.lives - 1);
      } else {
        rollbackCurrentGameItems();
        if (userCustomJourney.skipCostsResource !== false) {
          lostEntry = loseRandomResource();
        }
        if (lostEntry && typeof Audio.playLoseItem === "function") {
          Audio.playLoseItem();
        } else {
          Audio.playTick();
        }
      }
    }

    let gainedMap = {};
    let gameRecRes = null;
    if (g && !appState.isPauseGame && !stats.skipped) {
      const computedTimeRatio = stats.timeRatio !== undefined
        ? Math.max(0, Math.min(1, Number(stats.timeRatio) || 0))
        : (appState.duration > 0 ? Math.max(0, 1 - appState.elapsed / appState.duration) : 0);
      const computedProgress = stats.progress !== undefined
        ? Math.max(0, Math.min(1, Number(stats.progress) || 0))
        : (won ? 1 : appState.progress);
      const fbRatings = (Sync && typeof Sync.getGlobalGameRatings === "function")
        ? Sync.getGlobalGameRatings(getGameSyncKey(g))
        : null;
      gainedMap = Rewards.evaluateMinigame(g.id, {
        won: Boolean(won),
        perfect: Boolean(stats.perfect),
        score: stats.score !== undefined ? stats.score : appState.run.score,
        timeRatio: computedTimeRatio,
        progress: computedProgress,
        dinosSaved: stats.dinosSaved || 0,
        stars: stats.stars,
        alreadyEarned: getBagTotal(appState.currentGameItems),
        firebaseRatings: fbRatings,
        skipped: Boolean(stats.skipped)
      });
      mergeIntoBag(appState.currentGameItems, gainedMap);
      mergeItems(gainedMap);

      const elapsedSec = Math.max(0.1, Math.round((Number(appState.elapsed) || 0) * 10) / 10);
      const totalItems = getBagTotal(appState.currentGameItems);
      const minStars = Number(Rewards.MIN_STARS_PER_MINIGAME) || 1;
      const maxStars = getGameMaxStars(g);
      // Autant d'étoiles que d'items gagnés (entre 1 et 10 par jeu)
      const stars = Math.max(minStars, Math.min(maxStars, totalItems));
      const hsCfg = getGameHighScoreConfig(g);
      if (!appState.tryMode) {
        appState.run.stars = (appState.run.stars || 0) + stars;
        const canUpdateProgress = typeof Sync.updateRunProgress === "function";
        if (hsCfg.enabled && typeof Sync.recordGameResult === "function") {
          gameRecRes = Sync.recordGameResult(getGameSyncKey(g), {
            won: Boolean(won),
            stars: hsCfg.stars ? stars : 0,
            timeSec: hsCfg.time ? elapsedSec : null,
            trackStars: hsCfg.stars,
            trackTime: hsCfg.time,
            deferPush: canUpdateProgress
          });
        } else {
          gameRecRes = {
            last: { won: Boolean(won), stars, timeSec: elapsedSec },
            isNewRecord: { stars: false, time: false, any: false }
          };
        }
        if (canUpdateProgress) {
          const curHighGain = Rewards.computeHighGain(appState.run.items, appState.run.dinosSaved, appState.run.score, getDifficulty().gainMult);
          Sync.updateRunProgress({
            stars: appState.run.stars,
            highGain: curHighGain,
            dinosSaved: appState.run.dinosSaved,
            items: appState.run.items
          });
        }
      } else {
        gameRecRes = {
          last: { won: Boolean(won), stars, timeSec: elapsedSec },
          isNewRecord: { stars: false, time: false, any: false }
        };
      }
    }

    const willEnd = !appState.tryMode && !appState.isPauseGame && journey.checkEndOfRun(appState.run);
    const rawJump = (g && g.outroJumpTime !== undefined) ? g.outroJumpTime : userCustomJourney.outroJumpTime;
    const jumpTime = Math.max(0, Number(rawJump) || 0);
    const skipDur = Math.max(0.1, Number(userCustomJourney.skipDurationSec !== undefined ? userCustomJourney.skipDurationSec : 1.0) || 1.0);
    const isSkip = Boolean(stats.skipped && !won);
    const isPauseEnd = Boolean(appState.isPauseGame);
    appState.screen = "outro";
    appState.outroWon = Boolean(won);
    appState.outroPendingEnd = willEnd;
    appState.outroAuto = isPauseEnd ? false : (stats.skipped ? true : (jumpTime > 0));
    appState.outroLeft = isPauseEnd ? 0 : (stats.skipped ? skipDur : jumpTime);
    appState.outroGuard = stats.skipped ? 0.15 : 0.25;
    appState.outroParticles = spawnOutroParticles(Boolean(won), lostEntry, skipDur);
    appState.outroShake = (won || stats.skipped) ? 0 : 0.35;

    const card = document.getElementById("outro-card");
    const emojiEl = document.getElementById("outro-emoji");
    const titleEl = document.getElementById("outro-title");
    const msgEl = document.getElementById("outro-msg");
    const itemsWrap = document.getElementById("outro-items-wrap");
    const itemsLabelEl = itemsWrap ? itemsWrap.querySelector(".outro-items-label") : null;
    const itemsEl = document.getElementById("outro-items");
    const outroActionsEl = document.getElementById("outro-actions");
    const hintEl = document.getElementById("outro-tap-hint") || (card ? card.querySelector(".outro-tap-hint") : null);
    if (outroActionsEl && outroActionsEl.classList) {
      outroActionsEl.classList.toggle("hidden", isSkip);
    }
    if (hintEl) {
      if (appState.outroAuto) {
        hintEl.textContent = `Suite dans ${appState.outroLeft.toFixed(1)}s (ou clic)`;
        if (hintEl.classList) hintEl.classList.remove("hidden");
      } else {
        hintEl.textContent = "";
        if (hintEl.classList) hintEl.classList.add("hidden");
      }
    }

    card.classList.remove("outro-win", "outro-fail", "outro-skip");
    if (card.style && typeof card.style.setProperty === "function") {
      card.style.setProperty("--skip-dur", skipDur.toFixed(2) + "s");
    }
    void card.offsetWidth;
    card.classList.add(won ? "outro-win" : (isSkip ? "outro-skip" : "outro-fail"));
    emojiEl.textContent = isPauseEnd ? "🌿" : (won ? "🎉" : (isSkip ? "⏭️" : "💥"));
    titleEl.textContent = isPauseEnd ? "PAUSE TERMINÉE" : (won ? "VICTOIRE !" : (isSkip ? "PASSÉ !" : "RATÉ !"));
    msgEl.textContent = isPauseEnd
      ? "On reprend le parcours !"
      : (isSkip
        ? (lostEntry ? "Coût du passage : -1 ressource au hasard" : "Aucune ressource à perdre")
        : (msg || (won ? "Dinos sauvés !" : "On fera mieux au suivant !")));

    const outroPerfEl = document.getElementById("outro-perf");
    if (outroPerfEl) {
      const hsCfg = getGameHighScoreConfig(g);
      if (!isSkip && !isPauseEnd && hsCfg.enabled && gameRecRes && gameRecRes.last) {
        const pills = [];
        if (hsCfg.stars) {
          const maxStars = getGameMaxStars(g);
          const st = gameRecRes.last.stars || 0;
          pills.push(`<span class="outro-perf-pill">${formatStarsText(st, maxStars)}</span>`);
        }
        if (hsCfg.time) {
          const timeStr = gameRecRes.last.timeSec ? `${gameRecRes.last.timeSec.toFixed(1)}s` : "—";
          pills.push(`<span class="outro-perf-pill">⏱️ ${timeStr}</span>`);
        }
        if (gameRecRes.isNewRecord && gameRecRes.isNewRecord.any) {
          pills.push(`<span class="outro-perf-pill is-record">🏆 Nouveau record !</span>`);
        }
        if (pills.length > 0) {
          outroPerfEl.innerHTML = pills.join("");
          outroPerfEl.classList.remove("hidden");
        } else {
          outroPerfEl.innerHTML = "";
          outroPerfEl.classList.add("hidden");
        }
      } else {
        outroPerfEl.innerHTML = "";
        outroPerfEl.classList.add("hidden");
      }
    }

    const entries = resolveItemEntries(appState.currentGameItems);
    itemsWrap.classList.remove("outro-items-loss");
    if (!isSkip && !isPauseEnd && entries.length > 0) {
      if (itemsLabelEl) itemsLabelEl.textContent = "ITEMS GAGNÉS";
      itemsWrap.classList.remove("hidden");
      itemsEl.innerHTML = entries.map((it, idx) =>
        `<div class="outro-item-badge" style="animation-delay:${(idx * 0.09).toFixed(2)}s" title="${it.shortLabel}" aria-label="${it.shortLabel} +${it.amount}"><span class="outro-item-icon">${it.icon}</span><span class="outro-item-gain">+${it.amount}</span></div>`
      ).join("");
    } else if (isSkip && lostEntry) {
      if (itemsLabelEl) itemsLabelEl.textContent = "RESSOURCE PERDUE";
      itemsWrap.classList.remove("hidden");
      itemsWrap.classList.add("outro-items-loss");
      itemsEl.innerHTML = `
        <div class="outro-item-badge outro-item-loss" style="--loss-color:${lostEntry.color}">
          <span class="loss-icon">${lostEntry.icon}</span>
          <span class="loss-name">${lostEntry.shortLabel}</span>
          <span class="loss-count"><s class="loss-before">×${lostEntry.before}</s><span class="loss-arrow">→</span><strong class="loss-after">×${lostEntry.after}</strong></span>
          <span class="loss-delta">-1</span>
        </div>`;
    } else {
      itemsWrap.classList.add("hidden");
      itemsEl.innerHTML = "";
    }

    hideAllOverlays();
    updateHud();
    showOverlay(screenOutro);
    if (hudEl) hudEl.classList.add("hud-over-outro");
  }

  function advanceJourney() {
    const step = journey.nextStep();
    if (step.kind === "rest") {
      showRestScreen(step.pauseGames, step.pauseGame);
    } else {
      launchGameMeta(step.game);
    }
  }

  function renderItemsStrip(containerId, itemsMap, onlyEarned, iconOnly) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const list = onlyEarned
      ? ITEMS.filter((it) => Number((itemsMap && itemsMap[it.id]) || 0) > 0)
      : ITEMS;
    if (onlyEarned && list.length === 0) {
      el.innerHTML = "";
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    el.innerHTML = list.map((it) => {
      const n = (itemsMap && itemsMap[it.id]) || 0;
      if (iconOnly) {
        const label = it.shortLabel || it.name || it.id;
        return `<div class="stat-box stat-box-compact" title="${label}" aria-label="${label} : ${n}"><span class="stat-box-icon">${it.icon}</span><strong>${n}</strong></div>`;
      }
      return `<div class="stat-box">${it.icon} ${it.shortLabel} <strong>×${n}</strong></div>`;
    }).join("");
  }

  function showRestScreen(pauseGames, chosenPauseGame) {
    appState.screen = "rest";
    hideAllOverlays();
    hudEl.classList.add("hidden");
    hudHint.classList.add("hidden");

    const pool = Array.isArray(pauseGames) ? pauseGames : journey.getPausePool();
    const chosen = chosenPauseGame
      || (typeof journey.pickPauseGame === "function" ? journey.pickPauseGame() : null)
      || (pool && pool.length > 0 ? pool[0] : null);
    appState.pendingPauseGame = chosen;

    const restStatsEl = document.getElementById("rest-stats");
    const restItemsEl = document.getElementById("rest-items");
    if (restItemsEl) {
      restItemsEl.innerHTML = "";
      restItemsEl.classList.add("hidden");
    }
    if (restStatsEl) {
      const lives = appState.run.lives;
      const stars = appState.run.stars || 0;
      restStatsEl.innerHTML = `
        <div class="stat-box" aria-label="Vies : ${lives}">❤️ ${lives}</div>
        <button id="btn-rest-stars" type="button" class="stat-box stat-box-btn" aria-expanded="false" aria-label="Étoiles : ${stars} — voir le détail des items" title="Voir le détail des items">⭐ ${stars} <span class="stat-caret" aria-hidden="true">▾</span></button>
      `;
      const starsBtn = document.getElementById("btn-rest-stars");
      if (starsBtn && restItemsEl) {
        const closeItemsPanel = () => {
          restItemsEl.classList.add("hidden");
          starsBtn.classList.remove("is-open");
          starsBtn.setAttribute("aria-expanded", "false");
          fitOverlayScreen(screenRest);
        };
        starsBtn.addEventListener("click", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          const isOpen = !restItemsEl.classList.contains("hidden");
          if (isOpen) {
            closeItemsPanel();
          } else {
            const earned = ITEMS.filter((it) => Number((appState.run.items && appState.run.items[it.id]) || 0) > 0);
            if (earned.length > 0) {
              restItemsEl.innerHTML = earned.map((it) => {
                const n = Number(appState.run.items[it.id]) || 0;
                const label = it.shortLabel || it.name || it.id;
                return `<div class="pause-gem-badge" title="${label} ×${n}" aria-label="${label} : ${n}"><span class="pause-gem-ico">${it.icon}</span><span class="pause-gem-qty">×${n}</span></div>`;
              }).join("");
            } else {
              restItemsEl.innerHTML = `<div class="pause-items-empty">Aucun item gagné dans ce run</div>`;
            }
            restItemsEl.classList.remove("hidden");
            starsBtn.classList.add("is-open");
            starsBtn.setAttribute("aria-expanded", "true");
            fitOverlayScreen(screenRest);
          }
          Audio.playTick();
        });
        screenRest.onclick = (e) => {
          if (restItemsEl.classList.contains("hidden")) return;
          const target = e && e.target;
          if (target && typeof target.closest === "function" && (target.closest("#rest-items") || target.closest("#btn-rest-stars") || target.closest("#btn-rest-ok"))) {
            return;
          }
          closeItemsPanel();
        };
      }
    }

    showOverlay(screenRest);
  }

  function endRun(wonLast) {
    appState.screen = "gameover";
    hideAllOverlays();
    hudEl.classList.add("hidden");
    hudHint.classList.add("hidden");

    const runStars = Math.max(0, Math.round(Number(appState.run.stars) || 0));
    const totalRunItems = getBagTotal(appState.run.items);
    const highGain = Rewards.computeHighGain(appState.run.items, appState.run.dinosSaved, appState.run.score, getDifficulty().gainMult);
    Sync.publishRun({
      stars: runStars,
      highGain,
      dinosSaved: appState.run.dinosSaved,
      score: appState.run.score,
      items: appState.run.items
    });

    document.getElementById("gameover-title").textContent =
      appState.run.lives > 0 && wonLast ? "🎉 Mission Accomplie !" : "☄️ Fin de Parcours !";
    document.getElementById("gameover-summary").innerHTML = `
      <div class="stat-box">⭐ Étoiles : ${runStars}</div>
      <div class="stat-box">💎 Items : ${totalRunItems}</div>
      <div class="stat-box">🦕 Dinos sauvés : ${appState.run.dinosSaved}</div>
    `;
    renderItemsStrip("gameover-items", appState.run.items, true);
    showOverlay(screenGameover);
  }

  let startingRun = false;

  async function startNewRun() {
    if (startingRun) return;
    startingRun = true;
    try {
      const vf = userCustomJourney.voteFilter;
      if (vf && vf.scope === "total" && Array.isArray(vf.types) && vf.types.length > 0 && Sync) {
        let fetchedAll = false;
        if (typeof Sync.fetchAllRatings === "function") {
          try {
            const res = await Sync.fetchAllRatings();
            fetchedAll = Boolean(res && res.ok);
          } catch (_e) {}
        }
        if (!fetchedAll && typeof Sync.fetchGameRatings === "function") {
          try {
            await Promise.all(GAMES_META.map((g) => Sync.fetchGameRatings(getGameSyncKey(g))));
          } catch (_e) {}
        }
      }
      startNewRunNow();
    } finally {
      startingRun = false;
    }
  }

  function startNewRunNow() {
    Audio.unlock();
    closeTryMenu();
    appState.tryMode = false;
    if (typeof Rewards.resetCarry === "function") Rewards.resetCarry();
    journey = window.DinoAlienJourney.createJourneyManager(userCustomJourney, GAMES_META);
    const vf = userCustomJourney.voteFilter;
    if (vf && Array.isArray(vf.types) && vf.types.length > 0 && typeof journey.getActivePool === "function" && journey.getActivePool().length === 0) {
      if (typeof window.alert === "function") {
        window.alert("Aucun mini-jeu ne correspond au filtre de votes sélectionné.");
      }
      return;
    }
    appState.run = {
      lives: Math.max(1, Number(userCustomJourney.maxLives) || 3),
      score: 0,
      stars: 0,
      dinosSaved: 0,
      gamesPlayed: 0,
      items: {}
    };
    if (typeof Sync.registerPlayer === "function") {
      Sync.registerPlayer();
    }
    advanceJourney();
  }

  let pauseSessionId = 0;
  let pauseReturnScreen = "playing";

  function openPause() {
    if (appState.screen !== "playing" && appState.screen !== "intro" && appState.screen !== "outro") return;
    pauseSessionId += 1;
    const myPauseSession = pauseSessionId;
    pauseReturnScreen = appState.screen === "outro" ? "outro" : "playing";
    if (pauseReturnScreen === "outro") {
      if (screenOutro) screenOutro.classList.add("hidden");
      if (hudEl) hudEl.classList.remove("hud-over-outro");
    }
    appState.screen = "paused";
    const g = appState.currentMeta;
    const r = appState.run;
    const statsEl = document.getElementById("pause-run-stats");
    const runItemsEl = document.getElementById("pause-run-items");
    if (runItemsEl) {
      runItemsEl.innerHTML = "";
      runItemsEl.classList.add("hidden");
    }
    if (statsEl) {
      const totalRunGems = getBagTotal(r.items);
      statsEl.innerHTML = `
        <div id="pause-stat-heart" class="stat-box">❤️ ${r.lives}</div>
        <div id="pause-stat-star" class="stat-box">⭐ ${r.stars || 0}</div>
        <button id="btn-pause-gems" type="button" class="stat-box stat-box-btn" aria-expanded="false" title="Voir les items gagnés du run">💎 ${totalRunGems} <span class="stat-caret" aria-hidden="true">▾</span></button>
      `;
      const heartEl = document.getElementById("pause-stat-heart");
      const starEl = document.getElementById("pause-stat-star");
      let tagSecretStep = 0;
      const handleTagSecretTap = (kind, e) => {
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        const expected = tagSecretStep % 2 === 0 ? "heart" : "star";
        if (kind === expected) {
          tagSecretStep += 1;
          if (tagSecretStep >= 6) {
            tagSecretStep = 0;
            Audio.playTick();
            openPauseTagsModal(g, activeMicro);
          }
        } else {
          tagSecretStep = kind === "heart" ? 1 : 0;
        }
      };
      if (heartEl) heartEl.addEventListener("click", (e) => handleTagSecretTap("heart", e));
      if (starEl) starEl.addEventListener("click", (e) => handleTagSecretTap("star", e));
      const gemsBtn = document.getElementById("btn-pause-gems");
      if (gemsBtn && runItemsEl) {
        const closeGemsPopover = () => {
          runItemsEl.classList.add("hidden");
          gemsBtn.classList.remove("is-open");
          gemsBtn.setAttribute("aria-expanded", "false");
        };
        gemsBtn.addEventListener("click", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          const isOpen = !runItemsEl.classList.contains("hidden");
          if (isOpen) {
            closeGemsPopover();
          } else {
            const earned = ITEMS.filter((it) => Number((r.items && r.items[it.id]) || 0) > 0);
            if (earned.length > 0) {
              runItemsEl.innerHTML = earned.map((it) => {
                const n = Number(r.items[it.id]) || 0;
                const label = it.shortLabel || it.name || it.id;
                return `<div class="pause-gem-badge" title="${label} ×${n}" aria-label="${label} : ${n}"><span class="pause-gem-ico">${it.icon}</span><span class="pause-gem-qty">×${n}</span></div>`;
              }).join("");
              runItemsEl.classList.remove("hidden");
            } else {
              runItemsEl.innerHTML = `<div class="pause-items-empty">Aucun item gagné dans ce run</div>`;
              runItemsEl.classList.remove("hidden");
            }
            gemsBtn.classList.add("is-open");
            gemsBtn.setAttribute("aria-expanded", "true");
          }
          Audio.playTick();
        });
        screenPause.onclick = (e) => {
          if (runItemsEl.classList.contains("hidden")) return;
          const target = e && e.target;
          if (target && typeof target.closest === "function" && (target.closest("#pause-run-items") || target.closest("#btn-pause-gems"))) {
            return;
          }
          closeGemsPopover();
        };
      }
    }
    const gs = appState.gameState;
    const isMicroHost = Boolean(g && (g.id === "dinodumb" || (Array.isArray(g.microgames) && g.microgames.length > 0)));
    const activeMicro = isMicroHost && gs && gs.currentMeta ? gs.currentMeta : null;
    const shortTitle = g ? (g.shortTitle || g.name || g.id || "Pause") : "Pause";
    const shortTitleEl = document.getElementById("pause-short-title");
    if (shortTitleEl) {
      shortTitleEl.textContent = g && g.icon ? `${g.icon} ${shortTitle}` : shortTitle;
    }
    const nameEl = document.getElementById("pause-game-name");
    if (nameEl) {
      if (activeMicro) {
        const microTitle = activeMicro.title || activeMicro.verb || activeMicro.id || "";
        const microTotal = Number(gs.microTotal) || 0;
        const microIndex = microTotal > 0
          ? Math.max(1, Math.min(microTotal, gs.phase === "result" ? Number(gs.doneCount || 0) : Number(gs.doneCount || 0) + 1))
          : 0;
        const microPrefix = microTotal > 1 ? `Micro-jeu ${microIndex}/${microTotal}` : "Micro-jeu";
        nameEl.textContent = microTitle ? `${microPrefix} : ${microTitle}` : microPrefix;
        nameEl.classList.remove("hidden");
      } else {
        nameEl.textContent = "";
        nameEl.classList.add("hidden");
      }
    }
    let pauseDesc = g ? (g.description || g.goal || "") : "";
    if (activeMicro && activeMicro.description) {
      pauseDesc = activeMicro.description;
    }
    const descEl = document.getElementById("pause-game-desc");
    if (descEl) {
      descEl.textContent = pauseDesc;
      descEl.classList.toggle("hidden", !pauseDesc);
    }

    const controlsBox = document.getElementById("pause-controls-box");
    const controlsGestureEl = document.getElementById("pause-controls-gesture");
    const controlsGoalEl = document.getElementById("pause-controls-goal");
    const controlsGesture = activeMicro
      ? (activeMicro.gesture || (g && g.gesture) || "")
      : ((g && g.gesture) || "");
    const controlsGoal = activeMicro
      ? (activeMicro.verb || "")
      : ((g && g.goal && g.goal !== pauseDesc) ? g.goal : "");
    if (controlsGestureEl) {
      controlsGestureEl.textContent = controlsGesture;
      controlsGestureEl.classList.toggle("hidden", !controlsGesture);
    }
    if (controlsGoalEl) {
      controlsGoalEl.textContent = controlsGoal;
      controlsGoalEl.classList.toggle("hidden", !controlsGoal);
    }
    if (controlsBox) {
      controlsBox.classList.toggle("hidden", !controlsGesture && !controlsGoal);
    }

    const grid = document.getElementById("pause-rating-grid");
    grid.innerHTML = "";
    const gSyncKey = getGameSyncKey(g);
    const curRatings = gSyncKey ? Sync.getGameRatings(gSyncKey) : {};
    const curGlobalRatings = (gSyncKey && typeof Sync.getGlobalGameRatings === "function") ? Sync.getGlobalGameRatings(gSyncKey) : {};
    const rateRefs = {};

    const updateBtnVisual = (itemId, localVal, globalVal, pulseGlobal) => {
      const ref = rateRefs[itemId];
      if (!ref) return;
      const loc = Math.max(0, Math.round(Number(localVal) || 0));
      const glob = Math.max(0, Math.round(Number(globalVal) || 0));
      ref.localVal = loc;
      ref.globalVal = glob;
      ref.btn.classList.toggle("voted", loc > 0);
      ref.countEl.textContent = String(loc);
      ref.globalEl.textContent = `(${glob})`;
      ref.btn.title = `${ref.label} — Moi : ${loc} • Collectif : ${glob}`;
      if (typeof ref.btn.setAttribute === "function") {
        ref.btn.setAttribute("aria-label", `${ref.label}, moi ${loc}, collectif ${glob}`);
      }
      if (pulseGlobal && ref.globalEl.classList) {
        ref.globalEl.classList.remove("is-updated");
        void ref.globalEl.offsetWidth;
        ref.globalEl.classList.add("is-updated");
      }
    };

    ITEMS.forEach((it) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rate-btn";
      const label = it.name || it.shortLabel || it.id;
      const cnt = Math.max(0, Math.round(Number(curRatings[it.id]) || 0));
      const globCnt = Math.max(0, Math.round(Number(curGlobalRatings[it.id] !== undefined ? curGlobalRatings[it.id] : cnt) || 0));
      btn.innerHTML = `<span class="rate-icon">${it.icon}</span><span class="rate-scores"><small class="rate-count">${cnt}</small><small class="rate-global" title="Score collectif Firebase">(${globCnt})</small></span>`;

      const countEl = btn.querySelector(".rate-count");
      const globalEl = btn.querySelector(".rate-global");
      rateRefs[it.id] = { btn, countEl, globalEl, label, localVal: cnt, globalVal: globCnt };
      updateBtnVisual(it.id, cnt, globCnt, false);

      let holdTimer = null;
      let longTriggered = false;

      const applyDelta = (delta) => {
        if (!gSyncKey) return;
        const res = Sync.voteItem(gSyncKey, it.id, delta, (syncedGlobal) => {
          if (myPauseSession !== pauseSessionId) return;
          const ref = rateRefs[it.id];
          if (ref) {
            updateBtnVisual(it.id, ref.localVal, syncedGlobal, false);
          }
        });
        updateBtnVisual(it.id, res.local, res.global, res.appliedDelta !== 0);
        Audio.playTick();
      };

      btn.setAttribute("data-no-synth-click", "true");
      let touchDown = false;
      const cancelHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
      };

      btn.addEventListener("pointerdown", (e) => {
        if (e && e.button === 2) return;
        longTriggered = false;
        touchDown = Boolean(e && e.pointerType === "touch");
        cancelHold();
        holdTimer = setTimeout(() => {
          holdTimer = null;
          longTriggered = true;
          touchDown = false;
          applyDelta(-1);
        }, 450);
      });
      btn.addEventListener("pointerup", () => {
        const wasTouch = touchDown;
        touchDown = false;
        cancelHold();
        if (wasTouch && !longTriggered) {
          applyDelta(1);
        }
      });
      btn.addEventListener("pointerleave", () => {
        touchDown = false;
        cancelHold();
      });
      btn.addEventListener("pointercancel", () => {
        touchDown = false;
        cancelHold();
      });
      btn.addEventListener("contextmenu", (e) => {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        cancelHold();
        applyDelta(-1);
      });
      btn.addEventListener("click", (e) => {
        if (longTriggered) {
          e.preventDefault();
          longTriggered = false;
          return;
        }
        applyDelta(1);
      });
      grid.appendChild(btn);
    });

    if (gSyncKey && typeof Sync.fetchGameRatings === "function") {
      Sync.fetchGameRatings(gSyncKey).then((freshGlobal) => {
        if (myPauseSession !== pauseSessionId || !freshGlobal) return;
        ITEMS.forEach((it) => {
          const ref = rateRefs[it.id];
          if (!ref) return;
          const gVal = freshGlobal[it.id] !== undefined ? Number(freshGlobal[it.id]) : 0;
          updateBtnVisual(it.id, ref.localVal, gVal, false);
        });
      }).catch(() => {});
    }

    renderPauseHighScores(g, null);
    showOverlay(screenPause);

    if (getGameHighScoreConfig(g).enabled && typeof Sync.fetchLeaderboard === "function") {
      Sync.fetchLeaderboard().then((board) => {
        if (myPauseSession !== pauseSessionId) return;
        renderPauseHighScores(g, board);
        fitOverlayScreen(screenPause);
      }).catch(() => {});
    }
  }

  // ==========================================================================
  // Menu secret de gestion des Tags en Pause (unifié & synchronisé Firebase)
  // ==========================================================================
  let pauseTagsCtx = {
    gameMeta: null,
    microMeta: null,
    scope: "mini", // "micro" | "mini"
    expandedParents: new Set(),
    bound: false
  };

  function formatTagChipDisplay(tid, catalog) {
    const td = (catalog && catalog[tid] && typeof catalog[tid] === "object")
      ? catalog[tid]
      : { label: tid, icon: "🏷️", color: "#38bdf8" };
    const icon = td.icon || "🏷️";
    const lbl = td.label || tid;
    const parsed = typeof Sync.parseTag === "function" ? Sync.parseTag(tid) : { full: tid, parent: tid, sub: "", isSubtag: false };
    if (parsed.isSubtag) {
      const parTd = catalog && catalog[parsed.parent] && typeof catalog[parsed.parent] === "object" ? catalog[parsed.parent] : null;
      const parLbl = (parTd && parTd.label) || parsed.parent;
      if (String(lbl).includes(":")) return `${icon} ${lbl}`;
      return `${icon} ${parLbl} › ${lbl}`;
    }
    return `${icon} ${lbl}`;
  }

  function setPauseTagsStatus(msg, isError) {
    const el = document.getElementById("pause-tags-status");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
  }

  function getActivePauseTagsList() {
    if (!pauseTagsCtx.gameMeta) return [];
    if (pauseTagsCtx.scope === "micro" && pauseTagsCtx.microMeta) {
      return typeof Sync.getMicrogameTags === "function"
        ? Sync.getMicrogameTags(pauseTagsCtx.gameMeta, pauseTagsCtx.microMeta)
        : [];
    }
    return typeof Sync.getMinigameTags === "function"
      ? Sync.getMinigameTags(pauseTagsCtx.gameMeta)
      : [];
  }

  function toggleActivePauseTag(tid, enabled) {
    if (!pauseTagsCtx.gameMeta || !tid) return;
    if (pauseTagsCtx.scope === "micro" && pauseTagsCtx.microMeta) {
      if (typeof Sync.toggleMicrogameTag === "function") {
        Sync.toggleMicrogameTag(pauseTagsCtx.gameMeta, pauseTagsCtx.microMeta, tid, enabled);
      }
    } else if (typeof Sync.toggleMinigameTag === "function") {
      Sync.toggleMinigameTag(pauseTagsCtx.gameMeta, tid, enabled);
    }
    renderPauseTagsModal();
    persistPauseTagsToFirebase();
  }

  function persistPauseTagsToFirebase() {
    if (typeof Sync.saveTags !== "function" || !Sync.isFirebaseActive()) {
      setPauseTagsStatus("⚠️ Firebase désactivé (modifications locales uniquement)", true);
      return;
    }
    setPauseTagsStatus("⏳ Synchronisation Firebase...", false);
    Sync.saveTags().then((res) => {
      if (res && res.ok) {
        setPauseTagsStatus("☁️ Synchronisé avec Firebase (/studioTags)", false);
      } else {
        const errTxt = (res && res.error) ? ` (${res.error})` : "";
        setPauseTagsStatus(`❌ Erreur synchro Firebase${errTxt}`, true);
      }
    }).catch(() => {
      setPauseTagsStatus("❌ Erreur réseau Firebase", true);
    });
  }

  function renderPauseTagsModal() {
    if (!screenPauseTags || !pauseTagsCtx.gameMeta) return;
    const targetNameEl = document.getElementById("pause-tags-target-name");
    const scopeBar = document.getElementById("pause-tags-scope-bar");
    const btnScopeMicro = document.getElementById("btn-tags-scope-micro");
    const btnScopeMini = document.getElementById("btn-tags-scope-mini");
    const assignedEl = document.getElementById("pause-tags-assigned");
    const availableEl = document.getElementById("pause-tags-available");
    const inputEl = document.getElementById("pause-tags-input");

    const g = pauseTagsCtx.gameMeta;
    const mc = pauseTagsCtx.microMeta;
    if (scopeBar) {
      scopeBar.classList.toggle("hidden", !mc);
    }
    if (btnScopeMicro) btnScopeMicro.classList.toggle("is-active", pauseTagsCtx.scope === "micro");
    if (btnScopeMini) btnScopeMini.classList.toggle("is-active", pauseTagsCtx.scope === "mini");

    if (targetNameEl) {
      if (pauseTagsCtx.scope === "micro" && mc) {
        const mTitle = mc.title || mc.verb || mc.id || "Micro-jeu";
        targetNameEl.textContent = `⚡ ${mTitle} (${g.name || g.id})`;
      } else {
        targetNameEl.textContent = `${g.icon || "🎮"} ${g.name || g.id}`;
      }
    }

    const catalog = typeof Sync.getTagCatalog === "function" ? Sync.getTagCatalog() : {};
    const assigned = getActivePauseTagsList();
    const sortFn = typeof Sync.sortTagIdsHierarchical === "function"
      ? Sync.sortTagIdsHierarchical
      : (a) => a.slice().sort();
    const sortedAssigned = sortFn(assigned);

    // 1. En haut : tags associés
    if (assignedEl) {
      assignedEl.innerHTML = "";
      if (sortedAssigned.length === 0) {
        const empty = document.createElement("div");
        empty.className = "pause-tags-empty";
        empty.textContent = "Aucun tag associé pour le moment.";
        assignedEl.appendChild(empty);
      } else {
        for (const tid of sortedAssigned) {
          const td = catalog[tid] || { label: tid, icon: "🏷️", color: "#38bdf8" };
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "pause-tag-chip is-assigned";
          chip.style.setProperty("--tag-col", td.color || "#38bdf8");
          chip.title = `Retirer le tag "${tid}"`;
          chip.innerHTML = `<span class="pause-tag-chip-lbl"></span><span class="pause-tag-chip-x" aria-hidden="true">✕</span>`;
          chip.querySelector(".pause-tag-chip-lbl").textContent = formatTagChipDisplay(tid, catalog);
          chip.addEventListener("click", () => {
            Audio.playTick();
            toggleActivePauseTag(tid, false);
          });
          assignedEl.appendChild(chip);
        }
      }
    }

    // 2. En dessous : tags disponibles déjà là (parents + tiroir de sous-tags au clic sur '>')
    if (availableEl) {
      availableEl.innerHTML = "";
      const allIds = sortFn(Object.keys(catalog).concat(assigned));
      if (allIds.length === 0) {
        const empty = document.createElement("div");
        empty.className = "pause-tags-empty";
        empty.textContent = "Aucun tag dans le catalogue.";
        availableEl.appendChild(empty);
      } else {
        const parseFn = typeof Sync.parseTag === "function"
          ? Sync.parseTag
          : (id) => ({ full: id, parent: id, sub: "", isSubtag: false });
        const parentIds = [];
        const subtagsByParent = {};
        for (const tid of allIds) {
          const parsed = parseFn(tid);
          if (parsed.isSubtag) {
            if (!subtagsByParent[parsed.parent]) subtagsByParent[parsed.parent] = [];
            subtagsByParent[parsed.parent].push(tid);
            if (!parentIds.includes(parsed.parent)) parentIds.push(parsed.parent);
          } else {
            if (!parentIds.includes(tid)) parentIds.push(tid);
          }
        }

        for (const tid of parentIds) {
          const td = catalog[tid] || { label: tid, icon: "🏷️", color: "#38bdf8" };
          const isAssigned = assigned.includes(tid);
          const subtags = subtagsByParent[tid] || [];
          const isExpanded = subtags.length > 0 && pauseTagsCtx.expandedParents.has(tid);

          const wrap = document.createElement("div");
          wrap.className = `pause-tag-avail-item${isAssigned ? " is-assigned" : ""}${isExpanded ? " is-expanded" : ""}`;
          wrap.style.setProperty("--tag-col", td.color || "#38bdf8");

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pause-tag-avail-btn";
          btn.title = isAssigned ? `Retirer "${tid}"` : `Associer "${tid}"`;
          const check = isAssigned ? "✓ " : "";
          btn.textContent = `${check}${formatTagChipDisplay(tid, catalog)}`;
          btn.addEventListener("click", () => {
            Audio.playTick();
            toggleActivePauseTag(tid, !isAssigned);
          });
          wrap.appendChild(btn);

          const subBtn = document.createElement("button");
          subBtn.type = "button";
          subBtn.className = "pause-tag-sub-btn";
          subBtn.textContent = "+:";
          subBtn.title = `Créer un sous-tag de "${tid}" (${tid}:...)`;
          subBtn.addEventListener("click", (e) => {
            if (e && typeof e.stopPropagation === "function") e.stopPropagation();
            Audio.playTick();
            if (inputEl) {
              inputEl.value = `${tid}:`;
              inputEl.focus();
              if (typeof inputEl.setSelectionRange === "function") {
                inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
              }
            }
          });
          wrap.appendChild(subBtn);

          if (subtags.length > 0) {
            const expandBtn = document.createElement("button");
            expandBtn.type = "button";
            expandBtn.className = `pause-tag-expand-btn${isExpanded ? " is-open" : ""}`;
            expandBtn.textContent = isExpanded ? "▾" : ">";
            expandBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
            expandBtn.title = isExpanded
              ? `Masquer les ${subtags.length} sous-tag(s) de "${tid}"`
              : `Afficher les ${subtags.length} sous-tag(s) existant(s) de "${tid}"`;
            expandBtn.addEventListener("click", (e) => {
              if (e && typeof e.stopPropagation === "function") e.stopPropagation();
              Audio.playTick();
              if (pauseTagsCtx.expandedParents.has(tid)) {
                pauseTagsCtx.expandedParents.delete(tid);
              } else {
                pauseTagsCtx.expandedParents.add(tid);
              }
              renderPauseTagsModal();
            });
            wrap.appendChild(expandBtn);
          }

          availableEl.appendChild(wrap);

          if (isExpanded) {
            const drawer = document.createElement("div");
            drawer.className = "pause-tag-sub-drawer";
            drawer.style.setProperty("--tag-col", td.color || "#38bdf8");

            const drawerLbl = document.createElement("span");
            drawerLbl.className = "pause-tag-sub-drawer-lbl";
            drawerLbl.textContent = `↳ ${td.label || tid} :`;
            drawer.appendChild(drawerLbl);

            for (const subTid of subtags) {
              const subTd = catalog[subTid] || { label: subTid, icon: td.icon || "🏷️", color: td.color || "#38bdf8" };
              const subParsed = parseFn(subTid);
              const subAssigned = assigned.includes(subTid);
              const subChip = document.createElement("button");
              subChip.type = "button";
              subChip.className = `pause-tag-sub-chip${subAssigned ? " is-assigned" : ""}`;
              subChip.style.setProperty("--tag-col", subTd.color || td.color || "#38bdf8");
              subChip.title = subAssigned ? `Retirer "${subTid}"` : `Associer "${subTid}"`;
              const subLabel = subTd.label && !String(subTd.label).includes(":") ? subTd.label : (subParsed.sub || subTid);
              subChip.textContent = `${subAssigned ? "✓ " : ""}${subTd.icon || "🏷️"} ${subLabel}`;
              subChip.addEventListener("click", () => {
                Audio.playTick();
                toggleActivePauseTag(subTid, !subAssigned);
              });
              drawer.appendChild(subChip);
            }

            availableEl.appendChild(drawer);
          }
        }
      }
    }
  }

  function bindPauseTagsEventsOnce() {
    if (pauseTagsCtx.bound || !screenPauseTags) return;
    pauseTagsCtx.bound = true;

    const btnClose = document.getElementById("btn-pause-tags-close");
    const btnScopeMicro = document.getElementById("btn-tags-scope-micro");
    const btnScopeMini = document.getElementById("btn-tags-scope-mini");
    const addForm = document.getElementById("pause-tags-add-form");
    const inputEl = document.getElementById("pause-tags-input");
    const colonBtn = document.getElementById("btn-pause-tags-colon");

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        Audio.playTick();
        closePauseTagsModal();
      });
    }
    screenPauseTags.addEventListener("click", (e) => {
      if (e.target === screenPauseTags) {
        Audio.playTick();
        closePauseTagsModal();
      }
    });
    if (btnScopeMicro) {
      btnScopeMicro.addEventListener("click", () => {
        if (!pauseTagsCtx.microMeta) return;
        pauseTagsCtx.scope = "micro";
        Audio.playTick();
        renderPauseTagsModal();
      });
    }
    if (btnScopeMini) {
      btnScopeMini.addEventListener("click", () => {
        pauseTagsCtx.scope = "mini";
        Audio.playTick();
        renderPauseTagsModal();
      });
    }
    if (colonBtn && inputEl) {
      colonBtn.addEventListener("click", () => {
        const val = inputEl.value;
        if (!val.includes(":")) {
          inputEl.value = val.trim() + ":";
        }
        inputEl.focus();
        if (typeof inputEl.setSelectionRange === "function") {
          inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
        }
      });
    }
    if (addForm && inputEl) {
      addForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = inputEl.value.trim();
        if (!raw) return;
        const tid = typeof Sync.upsertTag === "function" ? Sync.upsertTag(raw, raw, "", "") : "";
        if (!tid) return;
        const parsedNew = typeof Sync.parseTag === "function" ? Sync.parseTag(tid) : null;
        if (parsedNew && parsedNew.isSubtag && parsedNew.parent) {
          pauseTagsCtx.expandedParents.add(parsedNew.parent);
        }
        inputEl.value = "";
        Audio.playTick();
        toggleActivePauseTag(tid, true);
      });
    }
  }

  function openPauseTagsModal(gameMeta, activeMicro) {
    if (!screenPauseTags || !gameMeta) return;
    bindPauseTagsEventsOnce();
    pauseTagsCtx.gameMeta = gameMeta;
    pauseTagsCtx.microMeta = activeMicro || null;
    pauseTagsCtx.scope = activeMicro ? "micro" : "mini";

    const inputEl = document.getElementById("pause-tags-input");
    if (inputEl) inputEl.value = "";

    screenPauseTags.classList.remove("hidden");
    renderPauseTagsModal();

    if (typeof Sync.fetchTags === "function" && Sync.isFirebaseActive()) {
      setPauseTagsStatus("⏳ Chargement Firebase (/studioTags)...", false);
      Sync.fetchTags(true).then((res) => {
        if (screenPauseTags.classList.contains("hidden")) return;
        if (res && res.ok) {
          setPauseTagsStatus("☁️ Synchronisé avec Firebase (/studioTags)", false);
          renderPauseTagsModal();
        } else {
          const errTxt = (res && res.error) ? ` (${res.error})` : "";
          setPauseTagsStatus(`⚠️ Hors ligne / cache local${errTxt}`, true);
        }
      }).catch(() => {
        setPauseTagsStatus("⚠️ Hors ligne / cache local", true);
      });
    } else {
      setPauseTagsStatus("⚠️ Firebase désactivé (mode local)", true);
    }
  }

  function closePauseTagsModal() {
    if (!screenPauseTags) return;
    screenPauseTags.classList.add("hidden");
  }

  function renderPauseHighScores(g, board) {
    const wrap = document.getElementById("pause-highscores");
    if (!wrap) return;
    const hsCfg = getGameHighScoreConfig(g);
    if (!g || !hsCfg.enabled) {
      wrap.innerHTML = "";
      wrap.classList.add("hidden");
      return;
    }

    const existingSpecs = Array.isArray(g.pauseHighScores) ? g.pauseHighScores : [];
    const configured = [];
    const seen = new Set();
    for (const s of existingSpecs) {
      if (!s || typeof s !== "object") continue;
      if (s.metric === "stars" && hsCfg.stars && !seen.has("stars")) {
        configured.push(s);
        seen.add("stars");
      } else if (s.metric === "time" && hsCfg.time && !seen.has("time")) {
        configured.push(s);
        seen.add("time");
      }
    }
    if (hsCfg.stars && !seen.has("stars")) {
      configured.push({ metric: "stars", icon: "⭐", label: "Étoile record" });
    }
    if (hsCfg.time && !seen.has("time")) {
      configured.push({ metric: "time", icon: "⏱️", label: "Temps record" });
    }

    const prof = Sync.getProfile();
    const myRec = readGameMapEntry(prof && prof.gameRecords, g) || {};
    const globalGames = typeof Sync.getGlobalGameRecords === "function" ? Sync.getGlobalGameRecords() : {};
    const gRec = readGameMapEntry(globalGames, g) || {};
    const maxStars = getGameMaxStars(g);

    const pills = configured.map((spec) => {
      if (!spec || typeof spec !== "object") return "";
      const metric = String(spec.metric || "");
      const icon = spec.icon || (metric === "time" ? "⏱️" : "⭐");
      const label = spec.label || (metric === "time" ? "Temps record" : "Étoile record");
      let valText = "—";
      let holder = "";
      let mineText = "";

      if (metric === "stars") {
        const gv = gRec.bestStars && gRec.bestStars.value > 0 ? gRec.bestStars.value : 0;
        if (gv > 0) {
          valText = formatStarsText(gv, maxStars);
          holder = gRec.bestStars.name || "";
        }
        if (myRec.bestStars > 0) mineText = `Moi : ${myRec.bestStars}/${maxStars}`;
      } else if (metric === "time") {
        const gv = gRec.bestTimeSec && gRec.bestTimeSec.value ? gRec.bestTimeSec.value : null;
        if (gv !== null) {
          valText = formatSecText(gv);
          holder = gRec.bestTimeSec.name || "";
        }
        if (myRec.bestTimeSec) mineText = `Moi : ${formatSecText(myRec.bestTimeSec)}`;
      } else {
        return "";
      }

      const subParts = [];
      if (holder) subParts.push(holder);
      if (mineText) subParts.push(mineText);
      const subText = subParts.join(" • ");

      return `<div class="pause-hs-pill" title="High score Firebase • ${label}">
        <span class="pause-hs-label">${icon} ${label}</span>
        <strong class="pause-hs-val">${valText}</strong>
        ${subText ? `<span class="pause-hs-sub">${subText}</span>` : ""}
      </div>`;
    }).filter(Boolean);

    if (pills.length === 0) {
      wrap.innerHTML = "";
      wrap.classList.add("hidden");
    } else {
      wrap.innerHTML = pills.join("");
      wrap.classList.remove("hidden");
    }
  }

  function openCustomModal() {
    const hc = userCustomJourney.homeCustomization || {};
    const form = document.getElementById("custom-form");
    form.innerHTML = "";
    if (hc.allowEndCondition !== false) {
      form.innerHTML += `<div class="custom-row"><label>Fin de partie</label><select id="cust-end">
        <option value="lives" ${userCustomJourney.endCondition === "lives" ? "selected" : ""}>Vies limitées</option>
        <option value="target_dinos" ${userCustomJourney.endCondition === "target_dinos" ? "selected" : ""}>Objectif N dinos</option>
        <option value="infinite" ${userCustomJourney.endCondition === "infinite" ? "selected" : ""}>Mode Infini</option>
      </select></div>`;
    }
    if (hc.allowLives !== false) {
      form.innerHTML += `<div class="custom-row"><label>Vies départ</label><input id="cust-lives" type="number" min="1" max="9" value="${userCustomJourney.maxLives || 3}"/></div>`;
    }
    if (hc.allowPauseInterval !== false) {
      form.innerHTML += `<div class="custom-row"><label>Pause min / max</label><span>
        <input id="cust-pmin" type="number" min="1" max="10" style="width:58px" value="${userCustomJourney.pauseMinInterval || 3}"/>
        <input id="cust-pmax" type="number" min="1" max="15" style="width:58px" value="${userCustomJourney.pauseMaxInterval || 5}"/>
      </span></div>`;
    }
    if (hc.allowTagFilter !== false) {
      const tagHelper = window.DinoAlienTags;
      const visibleTags = TAGS.filter((t) => {
        if (!t || !t.id) return false;
        return tagHelper ? !tagHelper.tagMatches(t.id, "pause") : t.id !== "pause";
      });
      const byId = new Map(visibleTags.map((t) => [t.id, t]));
      const expanded = visibleTags.slice();
      if (tagHelper) {
        for (const t of visibleTags) {
          const p = tagHelper.parseTag(t.id);
          if (p.isSubtag && !byId.has(p.parent)) {
            const virtualParent = { id: p.parent, label: p.parent, icon: t.icon || "🏷️" };
            byId.set(p.parent, virtualParent);
            expanded.push(virtualParent);
          }
        }
      }
      const orderedTags = tagHelper ? tagHelper.sortTagObjectsHierarchical(expanded) : expanded;
      const opts = [`<option value="">Tous les thèmes</option>`].concat(
        orderedTags.map((t) => {
          const isSub = tagHelper ? tagHelper.isSubTag(t.id) : String(t.id).includes(":");
          const prefix = isSub ? "&nbsp;&nbsp;↳ " : "";
          return `<option value="${t.id}" ${userCustomJourney.tagFilter === t.id ? "selected" : ""}>${prefix}${t.icon || "🏷️"} ${t.label || t.id}</option>`;
        })
      ).join("");
      form.innerHTML += `<div class="custom-row"><label>Filtre Tag</label><select id="cust-tag">${opts}</select></div>`;
    }
    {
      const vf = userCustomJourney.voteFilter || { types: [], threshold: 0 };
      const types = Array.isArray(vf.types) ? vf.types : [];
      const chk = (id, label) => `<label style="display:inline-flex;align-items:center;gap:4px;margin:2px 8px 2px 0"><input type="checkbox" class="cust-vote-type" value="${id}" ${types.includes(id) ? "checked" : ""}/> ${label}</label>`;
      const boxes = chk("none", "Non voté") + ITEMS.map((it) => chk(it.id, `${it.icon || it.emoji || ""} ${it.label || it.name || it.id}`)).join("");
      const sc = vf.scope === "total" ? "total" : "player";
      form.innerHTML += `<div class="custom-row"><label>Votes de</label><select id="cust-vote-scope"><option value="player" ${sc === "player" ? "selected" : ""}>Joueur</option><option value="total" ${sc === "total" ? "selected" : ""}>Total (tous les joueurs)</option></select></div>`;
      form.innerHTML += `<div class="custom-row"><label>Filtre votes</label><div>${boxes}</div></div>
        <div class="custom-row"><label>Seuil (votes &gt;)</label><input id="cust-vote-thr" type="number" min="0" style="width:70px" value="${Math.max(0, Number(vf.threshold) || 0)}"/></div>`;
    }
    showOverlay(screenCustom);
  }

  window.DinoAlienGetGameRatings = (g, scope) => {
    if (!g || !Sync) return {};
    const keys = [];
    if (g.uid) keys.push(String(g.uid));
    if (g.id && !keys.includes(String(g.id))) keys.push(String(g.id));
    if (keys.length === 0) return {};
    const getter = (scope === "total" && typeof Sync.getGlobalGameRatings === "function")
      ? Sync.getGlobalGameRatings
      : (typeof Sync.getGameRatings === "function" ? Sync.getGameRatings : null);
    if (!getter) return {};
    if (keys.length === 1) return getter(keys[0]) || {};
    const merged = {};
    for (const k of keys) {
      const map = getter(k) || {};
      for (const [itemId, val] of Object.entries(map)) {
        const n = Math.max(0, Number(val) || 0);
        if (n > 0) merged[itemId] = (Number(merged[itemId]) || 0) + n;
      }
    }
    return merged;
  };

  let selectedRankItemId = null;

  function getGameMaxStars(g) {
    if (g && g.id && Rewards && typeof Rewards.getGameMaxStars === "function") {
      return Math.max(1, Math.round(Number(Rewards.getGameMaxStars(g.id)) || 10));
    }
    return Math.max(1, Math.round(Number(Rewards && Rewards.MAX_STARS_PER_MINIGAME) || 10));
  }

  function formatStarsText(n, maxStars) {
    const cap = Math.max(1, Math.round(Number(maxStars) || 10));
    const c = Math.max(0, Math.min(cap, Math.round(Number(n) || 0)));
    if (cap > 5) return `⭐ ${c}/${cap}`;
    return "⭐".repeat(c) + "☆".repeat(cap - c);
  }

  function formatSecText(val) {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? `${n.toFixed(1)}s` : "—";
  }

  function renderRankItemDetail(itemId, prof, globalHighs, board) {
    const detailEl = document.getElementById("rank-item-detail");
    if (!detailEl) return;
    const it = ITEMS.find((x) => x.id === itemId);
    if (!it) {
      detailEl.innerHTML = "";
      detailEl.classList.add("hidden");
      fitOverlayScreen(screenRank);
      return;
    }
    const lastRunMap = (prof && prof.lastRunItems) || {};
    const bestMap = (prof && prof.bestItems) || {};
    const lastScore = Number(lastRunMap[it.id] || 0);
    const personalBest = Number(bestMap[it.id] || 0);
    const globalEntry = globalHighs && globalHighs[it.id];
    const globalBest = globalEntry ? Number(globalEntry.score || 0) : 0;
    const globalHolder = globalEntry && globalBest > 0 && globalEntry.name ? globalEntry.name : "";
    const label = it.name || it.shortLabel || it.id;

    const rows = Array.isArray(board) ? board : (typeof Sync.getCachedBoard === "function" ? Sync.getCachedBoard() : []);
    const rankedForItem = rows
      .map((r) => ({
        name: (r && r.name) || "Pilote Alien",
        val: Math.max(0, Number(r && r.bestItems && r.bestItems[it.id]) || 0)
      }))
      .filter((x) => x.val > 0)
      .sort((a, b) => b.val - a.val)
      .slice(0, 5);
    const itemBoardHtml = rankedForItem.length > 0
      ? `<div class="rank-board" style="margin-top:8px;">${rankedForItem.map((r, idx) =>
          `<div class="rank-row"><span>#${idx + 1} ${r.name}</span><span>${it.icon} ${r.val}</span></div>`
        ).join("")}</div>`
      : "";

    detailEl.innerHTML = `
      <div class="rank-detail-head">
        <span class="rank-detail-icon">${it.icon}</span>
        <strong class="rank-detail-name">${label}</strong>
      </div>
      <div class="rank-detail-stats">
        <div class="rank-detail-stat">
          <span class="rank-detail-label">Dernière run</span>
          <strong class="rank-detail-val">${lastScore}</strong>
        </div>
        <div class="rank-detail-stat is-personal">
          <span class="rank-detail-label">Mon record</span>
          <strong class="rank-detail-val">${personalBest}</strong>
        </div>
        <div class="rank-detail-stat is-global">
          <span class="rank-detail-label">Record global</span>
          <strong class="rank-detail-val">${globalBest}</strong>
          ${globalHolder ? `<small class="rank-detail-holder">${globalHolder}</small>` : ""}
        </div>
      </div>
      ${itemBoardHtml}
    `;
    detailEl.classList.remove("hidden");
    fitOverlayScreen(screenRank);
  }

  function renderRankItems(prof, globalHighs, board) {
    const container = document.getElementById("rank-my-items");
    if (!container) return;
    const bestMap = (prof && prof.bestItems) || {};
    container.innerHTML = "";
    container.classList.remove("hidden");
    ITEMS.forEach((it) => {
      const bestVal = Number(bestMap[it.id] || 0);
      const label = it.name || it.shortLabel || it.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stat-box stat-box-compact rank-item-btn" + (selectedRankItemId === it.id ? " is-selected" : "");
      btn.title = `${label} — High score de run perso : ${bestVal}`;
      if (typeof btn.setAttribute === "function") {
        btn.setAttribute("aria-label", `${label} : high score de run perso ${bestVal}`);
        btn.setAttribute("aria-pressed", String(selectedRankItemId === it.id));
      }
      btn.innerHTML = `<span class="stat-box-icon">${it.icon}</span><strong>${bestVal}</strong>`;
      btn.addEventListener("click", () => {
        selectedRankItemId = (selectedRankItemId === it.id) ? null : it.id;
        Audio.playTick();
        renderRankItems(prof, globalHighs, board);
        renderRankItemDetail(selectedRankItemId, prof, globalHighs, board);
      });
      container.appendChild(btn);
    });
  }

  async function openRankModal() {
    const prof = Sync.getProfile();
    document.getElementById("input-player-name").value = prof.name || "Pilote Alien";

    const renderSummary = (p) => {
      const summaryEl = document.getElementById("rank-personal-summary");
      if (!summaryEl) return;
      summaryEl.innerHTML = `
        <div class="rank-personal-pill">⭐ Meilleur run : <strong>${(p && p.bestRunStars) || 0}</strong></div>
      `;
    };
    renderSummary(prof);

    let globalHighs = typeof Sync.getGlobalBestItems === "function" ? Sync.getGlobalBestItems() : {};
    let cachedBoard = typeof Sync.getCachedBoard === "function" ? Sync.getCachedBoard() : [];
    renderRankItems(prof, globalHighs, cachedBoard);
    renderRankItemDetail(selectedRankItemId, prof, globalHighs, cachedBoard);
    showOverlay(screenRank);

    const board = await Sync.fetchLeaderboard();
    const freshProf = Sync.getProfile();
    renderSummary(freshProf);
    globalHighs = typeof Sync.getGlobalBestItems === "function" ? Sync.getGlobalBestItems() : {};
    renderRankItems(freshProf, globalHighs, board);
    renderRankItemDetail(selectedRankItemId, freshProf, globalHighs, board);

    const boardEl = document.getElementById("rank-board");
    const maxRows = viewH < 640 ? 4 : 6;
    const visibleBoard = board.slice(0, maxRows);
    boardEl.innerHTML = visibleBoard.length === 0
      ? `<div class="muted-text">Aucun score enregistré pour le moment. Lance une partie !</div>`
      : visibleBoard.map((r, idx) => `<div class="rank-row"><span>#${idx + 1} ${r.name}</span><span>⭐ ${r.bestRunStars || 0}</span></div>`).join("");
    fitOverlayScreen(screenRank);
  }

  // Changement aléatoire du sprite de titre au clic (mode urne : tirage sans remise)
  const HOME_TITLE_SPRITES = [
    "assets/title_dino_alien.png",
    "assets/title_dino_alien_2.png",
    "assets/title_dino_alien_3.png",
    "assets/title_dino_alien_4.png"
  ];
  const homeTitleSprite = document.getElementById("home-title-sprite");
  let homeTitleCurrentIdx = 0;
  let homeTitleUrn = [];

  function shuffleIndices(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function refillHomeTitleUrn(initial) {
    const pool = [];
    for (let i = 0; i < HOME_TITLE_SPRITES.length; i++) {
      if (initial && i === homeTitleCurrentIdx) continue;
      pool.push(i);
    }
    shuffleIndices(pool);
    // Évite de retomber immédiatement sur le sprite actuellement affiché lors d'un remplissage d'urne
    if (!initial && pool.length > 1 && pool[pool.length - 1] === homeTitleCurrentIdx) {
      const swapIdx = Math.floor(Math.random() * (pool.length - 1));
      const tmp = pool[pool.length - 1];
      pool[pool.length - 1] = pool[swapIdx];
      pool[swapIdx] = tmp;
    }
    homeTitleUrn = pool;
  }

  function cycleHomeTitleSprite(e) {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    if (!homeTitleSprite || HOME_TITLE_SPRITES.length < 2) return;
    if (homeTitleUrn.length === 0) {
      refillHomeTitleUrn(false);
    }
    const nextIdx = homeTitleUrn.pop();
    if (typeof nextIdx !== "number") return;
    homeTitleCurrentIdx = nextIdx;
    if (homeTitleSprite.parentElement) {
      homeTitleSprite.parentElement.classList.remove("is-fallback");
    }
    homeTitleSprite.style.display = "";
    homeTitleSprite.src = HOME_TITLE_SPRITES[nextIdx];
    homeTitleSprite.classList.remove("is-switching");
    void homeTitleSprite.offsetWidth;
    homeTitleSprite.classList.add("is-switching");
    Audio.unlock();
    Audio.playTick();
  }

  if (homeTitleSprite) {
    refillHomeTitleUrn(true);
    for (let i = 1; i < HOME_TITLE_SPRITES.length; i++) {
      const preloadImg = new Image();
      preloadImg.src = HOME_TITLE_SPRITES[i];
    }
    homeTitleSprite.addEventListener("click", cycleHomeTitleSprite);
    homeTitleSprite.addEventListener("keydown", (e) => {
      if (e && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        cycleHomeTitleSprite(e);
      }
    });
  }

  // Câblage boutons UI
  document.getElementById("btn-go").addEventListener("click", startNewRun);
  if (btnDiffEasy) {
    btnDiffEasy.addEventListener("click", () => {
      applyDifficulty("easy", true);
      Audio.playTick();
    });
  }
  if (btnDiffNormal) {
    btnDiffNormal.addEventListener("click", () => {
      applyDifficulty("normal", true);
      Audio.playTick();
    });
  }
  const btnHomeTry = document.getElementById("btn-home-try");
  if (btnHomeTry) btnHomeTry.addEventListener("click", toggleTryMenu);
  const btnTryClose = document.getElementById("btn-try-close");
  if (btnTryClose) btnTryClose.addEventListener("click", closeTryMenu);
  const homeTryMenuEl = document.getElementById("home-try-menu");
  if (homeTryMenuEl) {
    homeTryMenuEl.addEventListener("scroll", saveTryMenuScroll, { passive: true });
  }
  const tryMicroSelect = document.getElementById("try-micro-select");
  if (tryMicroSelect) tryMicroSelect.addEventListener("change", updateTryMicroHint);
  const btnTryMicroBack = document.getElementById("btn-try-micro-back");
  if (btnTryMicroBack) {
    btnTryMicroBack.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      Audio.playTick();
      showTryGameList();
    });
  }
  const btnTryMicroGo = document.getElementById("btn-try-micro-go");
  if (btnTryMicroGo) {
    btnTryMicroGo.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      if (!tryMicroGameMeta) return;
      const chosenMeta = tryMicroGameMeta;
      const forcedMicroId = tryMicroSelect ? (tryMicroSelect.value || "") : "";
      closeTryMenu();
      startTryGame(chosenMeta, forcedMicroId ? { forcedMicroId } : {});
    });
  }
  if (screenTry) {
    screenTry.addEventListener("click", (e) => {
      if (e && e.target === screenTry) closeTryMenu();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e && e.code === "Escape") {
      if (settingsOpen) { closeSettings(); return; }
      if (tryMenuOpen) { closeTryMenu(); return; }
      if (screenRank && screenRank.classList && !screenRank.classList.contains("hidden")) {
        screenRank.classList.add("hidden");
      }
    }
  });

  // Bouton retour mobile (History API) : ouvre le menu Paramètres, et le ferme si on reclique dessus.
  const BACK_GUARD_MAX_DEPTH = 6;
  let backGuardArmed = false;
  let backGuardLastDepth = 0;
  let backGuardLastPushAt = 0;

  function getBackGuardDepth(st) {
    return (st && typeof st === "object" && st.__dinoAlienBackGuard === true)
      ? Math.max(1, Number(st.depth) || 1)
      : 0;
  }

  function hasTransientUserActivation() {
    try {
      return Boolean(typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.isActive);
    } catch (_e) {
      return false;
    }
  }

  function pushBackGuardEntry(force) {
    if (typeof window === "undefined" || !window.history || typeof window.history.pushState !== "function") {
      return false;
    }
    if (!force && !hasTransientUserActivation()) return false;
    const curDepth = getBackGuardDepth(window.history.state);
    if (curDepth >= BACK_GUARD_MAX_DEPTH) {
      backGuardLastDepth = curDepth;
      backGuardArmed = true;
      return true;
    }
    try {
      if (!backGuardArmed && curDepth === 0 && !(window.history.state && window.history.state.__dinoAlienBackGuardBase)) {
        if (typeof window.history.replaceState === "function") {
          window.history.replaceState({ __dinoAlienBackGuardBase: true, depth: 0 }, "");
        }
      }
      const nextDepth = curDepth + 1;
      window.history.pushState({ __dinoAlienBackGuard: true, depth: nextDepth }, "");
      backGuardLastDepth = nextDepth;
      backGuardArmed = true;
      backGuardLastPushAt = Date.now();
      return true;
    } catch (_e) {
      return false;
    }
  }

  (function initMobileBackNavigation() {
    if (typeof window === "undefined" || !window.history) return;
    const initDepth = getBackGuardDepth(window.history.state);
    if (initDepth > 0) {
      backGuardArmed = true;
      backGuardLastDepth = initDepth;
    }

    const onPointerGesture = () => {
      const curDepth = getBackGuardDepth(window.history.state);
      if (curDepth === 0 || (curDepth < BACK_GUARD_MAX_DEPTH && (Date.now() - backGuardLastPushAt) > 250)) {
        pushBackGuardEntry(true);
      }
    };
    const onClickOrKeyGesture = () => {
      if (getBackGuardDepth(window.history.state) < BACK_GUARD_MAX_DEPTH) {
        pushBackGuardEntry(true);
      }
    };

    window.addEventListener("pointerdown", onPointerGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", onPointerGesture, { capture: true, passive: true });
    window.addEventListener("click", onClickOrKeyGesture, { passive: true });
    window.addEventListener("keydown", onClickOrKeyGesture, { capture: true, passive: true });

    window.addEventListener("popstate", (ev) => {
      if (!backGuardArmed) return;
      const newDepth = getBackGuardDepth(ev && ev.state);
      if (newDepth > backGuardLastDepth) {
        backGuardLastDepth = newDepth;
        return;
      }
      backGuardLastDepth = newDepth;
      if (settingsOpen) {
        closeSettings();
      } else {
        openSettings();
        if (newDepth === 0) {
          pushBackGuardEntry(true);
        }
      }
    });
  })();
  const btnHomeSettings = document.getElementById("btn-home-settings");
  if (btnHomeSettings) btnHomeSettings.addEventListener("click", openSettings);
  const btnHudSettings = document.getElementById("btn-hud-settings");
  if (btnHudSettings) btnHudSettings.addEventListener("click", openSettings);
  const btnSettingsDone = document.getElementById("btn-settings-done");
  if (btnSettingsDone) btnSettingsDone.addEventListener("click", closeSettings);
  if (btnSettingsHome) btnSettingsHome.addEventListener("click", showHome);
  if (screenSettings) {
    screenSettings.addEventListener("click", (e) => {
      if (e && e.target === screenSettings) closeSettings();
    });
  }
  if (switchShowFps) {
    switchShowFps.addEventListener("change", () => setShowFps(Boolean(switchShowFps.checked)));
  }
  if (switchAudio) {
    switchAudio.addEventListener("change", () => {
      Audio.setEnabled(Boolean(switchAudio.checked));
      syncAudioUi();
    });
  }
  if (switchDoodle) {
    switchDoodle.addEventListener("change", () => applyRenderMode(switchDoodle.checked ? "doodle" : "normal"));
  }
  if (fpsBadge) {
    fpsBadge.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      resetFpsStats();
    });
  }
  document.getElementById("btn-intro-ok").addEventListener("click", (e) => {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    startPlayingFromIntro();
  });
  if (screenIntro) {
    screenIntro.addEventListener("click", () => {
      if (appState.screen === "intro" && appState.introNoTimer) {
        startPlayingFromIntro();
      }
    });
  }
  const introCardEl = screenIntro ? screenIntro.querySelector(".intro-card") : null;
  if (introCardEl) {
    introCardEl.addEventListener("click", (e) => {
      if (appState.screen !== "intro") return;
      if (appState.introNoTimer) {
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        startPlayingFromIntro();
        return;
      }
      appState.introPaused = !appState.introPaused;
      const bar = document.getElementById("intro-timer-fill");
      if (bar && bar.parentElement) bar.parentElement.classList.toggle("intro-timer-paused", appState.introPaused);
      const okBtn = document.getElementById("btn-intro-ok");
      if (okBtn) okBtn.textContent = appState.introPaused ? "⏸ OK (Commencer)" : "OK";
      Audio.playTick();
    });
  }
  const btnOutroOk = document.getElementById("btn-outro-ok");
  if (btnOutroOk) {
    btnOutroOk.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      proceedAfterOutro();
    });
  }
  const btnOutroRestart = document.getElementById("btn-outro-restart");
  if (btnOutroRestart) {
    btnOutroRestart.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      restartCurrentGameFromOutro();
    });
  }
  if (screenOutro) {
    screenOutro.addEventListener("click", (e) => {
      const target = e && e.target;
      if (target && typeof target.closest === "function" && target.closest("#btn-outro-restart")) {
        return;
      }
      if (appState.outroAuto || !target || target === screenOutro) {
        proceedAfterOutro();
      }
    });
  }
  document.getElementById("btn-pause").addEventListener("click", openPause);
  document.getElementById("btn-pause-resume").addEventListener("click", () => {
    screenPause.classList.add("hidden");
    if (pauseReturnScreen === "outro") {
      appState.screen = "outro";
      appState.outroGuard = Math.max(appState.outroGuard || 0, 0.25);
      if (hudEl) hudEl.classList.add("hud-over-outro");
      showOverlay(screenOutro);
    } else {
      appState.screen = "playing";
    }
    pauseReturnScreen = "playing";
  });
  document.getElementById("btn-skip").addEventListener("click", () => {
    if (appState.screen === "outro") { proceedAfterOutro(); return; }
    finishCurrentGame(appState.isPauseGame, "Passé", { skipped: true });
  });
  const btnToggleDoodle = document.getElementById("btn-toggle-doodle");
  if (btnToggleDoodle) btnToggleDoodle.addEventListener("click", () => applyRenderMode(renderMode === "doodle" ? "normal" : "doodle"));
  const btnRestOk = document.getElementById("btn-rest-ok");
  if (btnRestOk) {
    btnRestOk.addEventListener("click", () => {
      const pg = appState.pendingPauseGame;
      appState.pendingPauseGame = null;
      if (pg) {
        launchGameMeta(pg);
      } else {
        advanceJourney();
      }
    });
  }
  document.getElementById("btn-gameover-home").addEventListener("click", showHome);
  document.getElementById("btn-gameover-replay").addEventListener("click", startNewRun);
  document.getElementById("btn-home-custom").addEventListener("click", openCustomModal);
  document.getElementById("btn-custom-close").addEventListener("click", () => screenCustom.classList.add("hidden"));
  document.getElementById("btn-custom-reset").addEventListener("click", () => { userCustomJourney = Object.assign({}, JOURNEY_CFG); applyDifficulty("normal", true); screenCustom.classList.add("hidden"); });
  document.getElementById("btn-custom-save").addEventListener("click", () => {
    const endEl = document.getElementById("cust-end");
    const livEl = document.getElementById("cust-lives");
    const pminEl = document.getElementById("cust-pmin");
    const pmaxEl = document.getElementById("cust-pmax");
    const tagEl = document.getElementById("cust-tag");
    if (endEl) userCustomJourney.endCondition = endEl.value;
    if (livEl) userCustomJourney.maxLives = Math.max(1, Number(livEl.value) || 3);
    if (pminEl) userCustomJourney.pauseMinInterval = Math.max(1, Number(pminEl.value) || 3);
    if (pmaxEl) userCustomJourney.pauseMaxInterval = Math.max(userCustomJourney.pauseMinInterval, Number(pmaxEl.value) || 5);
    if (tagEl) userCustomJourney.tagFilter = tagEl.value;
    const thrEl = document.getElementById("cust-vote-thr");
    const scopeEl = document.getElementById("cust-vote-scope");
    userCustomJourney.voteFilter = {
      scope: scopeEl ? scopeEl.value : "player",
      types: Array.from(document.querySelectorAll(".cust-vote-type:checked")).map((c) => c.value),
      threshold: thrEl ? Math.max(0, Number(thrEl.value) || 0) : 0
    };
    screenCustom.classList.add("hidden");
  });
  document.getElementById("btn-home-rank").addEventListener("click", openRankModal);
  document.getElementById("btn-rank-close").addEventListener("click", () => screenRank.classList.add("hidden"));
  if (screenRank) {
    screenRank.addEventListener("click", (e) => {
      if (e && e.target === screenRank) screenRank.classList.add("hidden");
    });
  }
  function flashPlayerNameOk() {
    const inputEl = document.getElementById("input-player-name");
    if (!inputEl) return;
    inputEl.classList.remove("is-flash-ok");
    void inputEl.offsetWidth;
    inputEl.classList.add("is-flash-ok");
    clearTimeout(flashPlayerNameOk._timer);
    flashPlayerNameOk._timer = setTimeout(() => {
      inputEl.classList.remove("is-flash-ok");
    }, 600);
  }
  async function handleSavePlayerName() {
    const inputEl = document.getElementById("input-player-name");
    const rawName = inputEl ? inputEl.value : "";
    if (!String(rawName || "").trim()) return;
    Audio.playTick();
    await Sync.setPlayerName(rawName);
    refreshHomeProfile();
    flashPlayerNameOk();
    await openRankModal();
  }
  document.getElementById("btn-save-name").addEventListener("click", handleSavePlayerName);
  const inputPlayerNameEl = document.getElementById("input-player-name");
  if (inputPlayerNameEl) {
    inputPlayerNameEl.addEventListener("keydown", (e) => {
      if (e && e.key === "Enter") {
        e.preventDefault();
        handleSavePlayerName();
      }
    });
  }

  // Boucle 60fps
  let lastTs = performance.now();
  function tick(now) {
    const rawMs = now - lastTs;
    lastTs = now;
    if (showFps) {
      if (fpsWarmup > 0) {
        fpsWarmup -= 1;
      } else if (rawMs > 0 && rawMs < 500) {
        fpsFrames += 1;
        fpsAccumMs += rawMs;
        if (rawMs > fpsWorstFrameMs) fpsWorstFrameMs = rawMs;
        if (fpsAccumMs >= 500) {
          const avgFps = (fpsFrames * 1000) / fpsAccumMs;
          const worstInstant = fpsWorstFrameMs > 0 ? (1000 / fpsWorstFrameMs) : avgFps;
          const worstSample = avgFps < worstInstant ? avgFps : worstInstant;
          if (worstSample < fpsWorst) fpsWorst = worstSample;
          if (fpsBadge) {
            fpsBadge.textContent = "min " + Math.round(fpsWorst) + " | " + Math.round(avgFps) + " fps";
          }
          fpsFrames = 0;
          fpsAccumMs = 0;
          fpsWorstFrameMs = 0;
        }
      }
    }

    ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    appState.time += dt;

    input.dx = input.x - input._prevX;
    input.dy = input.y - input._prevY;
    input.rubEnergy = Math.hypot(input.dx, input.dy);
    input._prevX = input.x;
    input._prevY = input.y;
    if (input.down && !input._swiped) {
      const sdx = input.x - input._downX;
      const sdy = input.y - input._downY;
      if (Math.abs(sdy) > 36) {
        if (sdy < 0) input.swipeUp = true; else input.swipeDown = true;
        input._swiped = true;
      } else if (Math.abs(sdx) > 36) {
        if (sdx < 0) input.swipeLeft = true; else input.swipeRight = true;
        input._swiped = true;
      }
    }

    if (appState.screen === "intro") {
      if (appState.introNoTimer) {
        if (input.justKeys.action) startPlayingFromIntro();
      } else if (!appState.introPaused) {
        appState.introLeft -= dt;
        const pct = Math.max(0, appState.introLeft / Math.max(0.1, appState.introTotal));
        if (introTimerFill) introTimerFill.style.transform = "scaleX(" + pct.toFixed(4) + ")";
        if (appState.introLeft <= 0) startPlayingFromIntro();
      }
    } else if (appState.screen === "outro") {
      appState.outroGuard = Math.max(0, appState.outroGuard - dt);
      appState.outroShake = Math.max(0, appState.outroShake - dt);
      for (const p of appState.outroParticles) {
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.life -= dt;
      }
      if (appState.outroAuto) {
        appState.outroLeft -= dt;
        if (appState.outroLeft <= 0) {
          appState.outroGuard = 0;
          proceedAfterOutro();
        }
      }
      if (appState.outroGuard <= 0 && input.justKeys.action) {
        const activeId = (typeof document !== "undefined" && document.activeElement) ? document.activeElement.id : "";
        if (activeId !== "btn-outro-restart") {
          proceedAfterOutro();
        }
      }
    } else if (appState.screen === "playing" && appState.currentDef) {
      if (!appState.usesMicroTimer) {
        appState.elapsed += dt;
      }
      currentSafeTop = measureSafeTop();
      if (appState.gameState && typeof appState.gameState === "object") {
        appState.gameState.safeTop = currentSafeTop;
      }
      const gameApi = {
        W: viewW,
        H: viewH,
        safeTop: currentSafeTop,
        time: appState.time,
        elapsed: appState.elapsed,
        duration: appState.duration,
        remaining: (appState.noTimer || appState.usesMicroTimer || appState.duration <= 0) ? 999 : Math.max(0, appState.duration - appState.elapsed),
        isPauseGame: appState.isPauseGame,
        noTimer: appState.noTimer,
        audio: Audio,
        visuals: Visuals,
        addScore(n) {
          if (appState.isPauseGame) return;
          appState.run.score += Math.round((Number(n) || 0) * getDifficulty().gainMult);
        },
        saveDino(n) {
          if (appState.isPauseGame) return;
          appState.run.dinosSaved += Math.max(0, Math.round(Number(n) || 1));
        },
        setProgress(p) {
          const n = Number(p);
          if (Number.isFinite(n)) {
            appState.progress = Math.max(0, Math.min(1, n));
          }
        },
        setHudTimer(ratio, visible) {
          appState.hudTimerOverride = {
            visible: visible !== false,
            ratio: Math.max(0, Math.min(1, Number(ratio) || 0))
          };
        },
        setHudHint(_txt) {
          hudHint.textContent = "";
          hudHint.classList.add("hidden");
        },
        grantMicrogameReward(microId, res) {
          if (appState.isPauseGame) return [];
          const maxCap = Number(Rewards.MAX_ITEMS_PER_MINIGAME) || 10;
          const remainingBudget = Math.max(0, maxCap - getBagTotal(appState.currentGameItems));
          if (remainingBudget <= 0) return [];
          const gained = Rewards.evaluateMicrogame(microId, Object.assign({}, res, { maxTotal: remainingBudget }));
          mergeIntoBag(appState.currentGameItems, gained);
          mergeItems(gained);
          return resolveItemEntries(gained);
        },
        win(msg, stats) { finishCurrentGame(true, msg, stats); },
        fail(msg, stats) { finishCurrentGame(false, msg, stats); }
      };
      if (typeof appState.currentDef.update === "function") {
        appState.currentDef.update(dt, appState.gameState, input, gameApi);
      }
      if (!appState.noTimer && !appState.usesMicroTimer && appState.duration > 0 && appState.elapsed >= appState.duration) {
        finishCurrentGame(false, "Temps écoulé !");
      }
      updateHud();
    }

    // Rendu Canvas
    if ((appState.screen === "playing" || appState.screen === "paused" || appState.screen === "intro" || appState.screen === "outro") && appState.currentDef) {
      const doodleFn = renderMode === "doodle" && window.DinoAlienDoodles && window.DinoAlienDoodles.get(appState.currentMeta.id);
      currentSafeTop = measureSafeTop();
      if (appState.gameState && typeof appState.gameState === "object") {
        appState.gameState.safeTop = currentSafeTop;
      }
      const drawApi = { W: viewW, H: viewH, safeTop: currentSafeTop, time: appState.time, audio: Audio, visuals: Visuals };
      ctx.save();
      if (appState.screen === "outro" && appState.outroShake > 0) {
        const mag = appState.outroShake * 24;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      if (typeof doodleFn === "function") {
        doodleFn(ctx, appState.gameState, drawApi);
      } else if (typeof appState.currentDef.draw === "function") {
        appState.currentDef.draw(ctx, appState.gameState, drawApi);
      }
      ctx.restore();

      if (appState.screen === "outro") {
        for (const p of appState.outroParticles) {
          if (p.life <= 0) continue;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.emoji) {
            const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.1, p.maxLife || 1)));
            ctx.globalAlpha = alpha;
            ctx.font = `bold ${Math.round(p.size)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(p.emoji, 0, 0);
          } else {
            ctx.fillStyle = renderMode === "doodle" ? (appState.outroWon ? "#16a34a" : "#dc2626") : p.color;
            ctx.strokeStyle = "#180d10";
            ctx.lineWidth = 2;
            ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
            ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
          }
          ctx.restore();
        }
      }
    } else {
      // Fond vivant Volcan + Esplanade (style Assemblage)
      Visuals.drawVolcanoEsplanadeBg(ctx, viewW, viewH, appState.time, renderMode === "doodle");
      Visuals.drawAlienHero(ctx, viewW * 0.22, viewH * 0.72, { scale: 1.75, doodle: renderMode === "doodle", time: appState.time });
      Visuals.drawDino(ctx, viewW * 0.78, viewH * 0.74, { scale: 1.55, doodle: renderMode === "doodle", flipX: true, mood: "happy", time: appState.time });
    }

    // Reset des états impulsionnels
    input.justDown = false;
    input.justUp = false;
    input.justRightDown = false;
    input.justRightUp = false;
    input.swipeUp = false;
    input.swipeDown = false;
    input.swipeLeft = false;
    input.swipeRight = false;
    input.justKeys.left = false;
    input.justKeys.right = false;
    input.justKeys.up = false;
    input.justKeys.down = false;
    input.justKeys.action = false;

    requestAnimationFrame(tick);
  }

  populateTryMenu();
  refreshHomeProfile();
  fitVisibleOverlays();
  requestAnimationFrame(tick);
})();
