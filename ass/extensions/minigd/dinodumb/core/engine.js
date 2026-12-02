// Moteur principal Dino Ways to Die (extensions/minigd/dinodumb/core/engine.js)
(function () {
  const STAGE_SIZE = 600;
  const BEST_KEY = "dinodumb_best_score";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const livesEl = document.getElementById("livesPill");
  const scoreEl = document.getElementById("scorePill");
  const speedEl = document.getElementById("speedPill");
  const audioBtn = document.getElementById("btnAudio");
  const restartBtn = document.getElementById("btnRestart");
  const exitBtn = document.getElementById("btnExit");
  const verbWrap = document.getElementById("verbWrap");
  const verbBanner = document.getElementById("verbBanner");
  const hintPill = document.getElementById("hintPill");
  const timerWrap = document.getElementById("timerWrap");
  const timerFill = document.getElementById("timerFill");

  const gameoverOverlay = document.getElementById("gameoverOverlay");
  const goTitle = document.getElementById("goTitle");
  const goSubtitle = document.getElementById("goSubtitle");
  const goScore = document.getElementById("goScore");
  const goBest = document.getElementById("goBest");
  const goSurvived = document.getElementById("goSurvived");
  const goDeathQuote = document.getElementById("goDeathQuote");
  const goBadges = document.getElementById("goBadges");
  const btnReplay = document.getElementById("btnReplay");
  const btnReturnBiome = document.getElementById("btnReturnBiome");
  const pauseOverlay = document.getElementById("pauseOverlay");

  const AudioMod = window.DinoDumbAudio;
  const ArtMod = window.DinoDumbArt;
  const AllGames = Array.isArray(window.DinoDumbGames) ? window.DinoDumbGames : [];

  let viewW = 600;
  let viewH = 600;
  let stageScale = 1;
  let stageOx = 0;
  let stageOy = 0;

  let bag = [];
  let lastGameId = "";

  const input = {
    x: 300,
    y: 300,
    down: false,
    justDown: false,
    justUp: false,
    dx: 0,
    dy: 0,
    rubEnergy: 0,
    swipeUp: false,
    swipeDown: false,
    _prevX: 300,
    _prevY: 300,
    _downY: 300,
    _swipedThisPress: false,
    keys: { left: false, right: false, up: false, down: false, action: false },
    justKeys: { left: false, right: false, up: false, down: false, action: false },
  };

  let state = {
    phase: "intermission", // intermission | playing | result | gameover
    lives: 3,
    maxLives: 3,
    score: 0,
    survived: 0,
    speed: 1.0,
    speedUpBanner: false,
    time: 0,
    phaseTimer: 0,
    currentGame: null,
    gameState: null,
    elapsed: 0,
    duration: 4.5,
    outcome: "playing",
    resultMsg: "",
    lastDeathLine: "",
    history: [],
    shakeTimer: 0,
    shakeIntensity: 0,
    confetti: [],
    started: false,
    lastTickSec: -1,
    rescueMode: false,
    rescueTarget: 0,
    rescueLootName: "",
    rescueLootIcon: "💎",
  };

  const sdk = window.AssemblageMiniGDSDK.create({
    id: "dinodumb",
    defaultParams: {
      lives: 3,
      baseDurationMult: 1.0,
      speedStep: 0.12,
      maxSpeed: 1.9,
      targetScore: 12,
      soundEnabled: true,
      rescueMode: false,
      rescueChainCount: 0,
      rescueLootName: "",
      rescueLootIcon: "💎",
    },
    defaultTexts: {
      victoryTitle: "EXTINCTION ÉVITÉE !",
      defeatTitle: "EXTINCTION TOTALE !",
      replayButtonLabel: "↻ Rejouer (Ordre aléatoire)",
      returnButtonLabel: "🚀 Retour au biome",
      speedUpLabel: "⚡ PLUS VITE !",
      endReturnHint: "Cliquez pour revenir au jeu principal",
    },
    onConfig(params) {
      if (params.soundEnabled !== undefined) {
        AudioMod.setEnabled(Boolean(params.soundEnabled));
        syncAudioBtn();
      }
      state.rescueMode = Boolean(params.rescueMode);
      state.rescueTarget = state.rescueMode
        ? Math.max(1, Math.min(5, Math.floor(Number(params.rescueChainCount) || 3)))
        : 0;
      state.rescueLootName = String(params.rescueLootName || "Loot").trim();
      state.rescueLootIcon = String(params.rescueLootIcon || "💎").trim() || "💎";
      if (restartBtn) {
        restartBtn.style.display = state.rescueMode ? "none" : "";
      }
      if (!state.started) {
        state.maxLives = state.rescueMode
          ? Math.max(1, Math.min(3, Number(params.lives) || 1))
          : Math.max(1, Math.min(6, Number(params.lives) || 3));
        state.lives = state.maxLives;
        renderHud();
      }
    },
    onStart() {
      state.started = true;
      pauseOverlay.classList.remove("open");
      AudioMod.unlock();
      if (state.phase === "intermission" && !state.currentGame) {
        startNewRun();
      }
    },
    onPause(paused) {
      pauseOverlay.classList.toggle("open", Boolean(paused) && state.phase !== "gameover");
    },
    onReset() {
      startNewRun();
    },
    onAudioToggle(enabled) {
      AudioMod.setEnabled(enabled);
      syncAudioBtn();
    },
    onDestroy() {
      cancelAnimationFrame(rafId);
    },
  });

  function getBestScore() {
    try {
      return Math.max(0, Number(localStorage.getItem(BEST_KEY) || 0));
    } catch (_e) {
      return 0;
    }
  }

  function saveBestScore(val) {
    try {
      const prev = getBestScore();
      if (val > prev) localStorage.setItem(BEST_KEY, String(val));
    } catch (_e) {}
  }

  function refillBag() {
    bag = AllGames.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    if (bag.length > 1 && bag[bag.length - 1].id === lastGameId) {
      const swapIdx = Math.floor(Math.random() * (bag.length - 1));
      const tmp = bag[bag.length - 1];
      bag[bag.length - 1] = bag[swapIdx];
      bag[swapIdx] = tmp;
    }
  }

  function drawNextGame() {
    if (bag.length === 0) refillBag();
    const next = bag.pop();
    if (next) lastGameId = next.id;
    return next;
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = Math.max(320, window.innerWidth || 600);
    viewH = Math.max(320, window.innerHeight || 600);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const topReserve = 104;
    const botReserve = 48;
    const availW = Math.max(240, viewW - 16);
    const availH = Math.max(240, viewH - topReserve - botReserve);
    stageScale = Math.min(availW / STAGE_SIZE, availH / STAGE_SIZE);
    stageOx = (viewW - STAGE_SIZE * stageScale) * 0.5;
    stageOy = topReserve + (availH - STAGE_SIZE * stageScale) * 0.5;
  }

  function syncAudioBtn() {
    audioBtn.textContent = AudioMod.isEnabled() ? "🔊" : "🔇";
  }

  function renderHud() {
    let eggs = "";
    for (let i = 0; i < state.maxLives; i++) {
      const lost = i >= state.lives;
      eggs += `<span class="life-egg${lost ? " lost" : ""}">${lost ? "🍳" : "🥚"}</span>`;
    }
    livesEl.innerHTML = eggs;
    if (state.rescueMode) {
      scoreEl.textContent = `🆘 ${state.survived}/${state.rescueTarget}`;
      speedEl.textContent = `${state.rescueLootIcon} ${state.rescueLootName}`;
    } else {
      scoreEl.textContent = `🦕 ${state.score}`;
      speedEl.textContent = `⚡ x${state.speed.toFixed(1)}`;
    }
  }

  function makeApi() {
    return {
      W: STAGE_SIZE,
      H: STAGE_SIZE,
      get time() { return state.time; },
      get elapsed() { return state.elapsed; },
      get duration() { return state.duration; },
      get progress() { return Math.min(1, state.elapsed / Math.max(0.1, state.duration)); },
      get speed() { return state.speed; },
      get outcome() { return state.outcome; },
      get resultTime() { return state.phase === "result" ? state.phaseTimer : 0; },
      audio: AudioMod,
      art: ArtMod,
      shake(intensity = 10) {
        state.shakeTimer = 0.28;
        state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
      },
      win(msg = "BIEN JOUÉ !") {
        if (state.outcome !== "playing") return;
        endMicrogame(true, msg);
      },
      fail(msg = "OUPS !") {
        if (state.outcome !== "playing") return;
        endMicrogame(false, msg);
      },
    };
  }

  function spawnConfetti() {
    const cols = ["#ffc73d", "#ff6a2b", "#4ade80", "#fed7aa", "#f472b6"];
    state.confetti = [];
    for (let i = 0; i < 36; i++) {
      state.confetti.push({
        x: 300 + (Math.random() - 0.5) * 260,
        y: 260 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 420,
        vy: -180 - Math.random() * 260,
        c: cols[i % cols.length],
        r: 5 + Math.random() * 6,
      });
    }
  }

  function endMicrogame(won, msg) {
    state.outcome = won ? "win" : "fail";
    state.resultMsg = msg || (won ? "SAUVÉ !" : "AÏE !");
    state.phase = "result";
    state.phaseTimer = 0;
    state.history.push({
      id: state.currentGame ? state.currentGame.id : "",
      title: state.currentGame ? state.currentGame.title : "Micro-jeu",
      won,
    });

    if (won) {
      state.score += 1;
      state.survived += 1;
      if (state.rescueMode) {
        state.resultMsg = state.survived >= state.rescueTarget
          ? `🎉 ${state.rescueLootIcon} SAUVÉ !`
          : `✅ ${state.survived}/${state.rescueTarget} — SUITE !`;
      }
      AudioMod.playWin();
      spawnConfetti();
    } else {
      state.lives = Math.max(0, state.lives - 1);
      state.lastDeathLine = (state.currentGame && state.currentGame.deathLine) || msg;
      if (state.rescueMode) {
        state.resultMsg = "💥 RATÉ ! LOOT PERDU !";
      }
      AudioMod.playFail();
    }

    renderHud();
    sdk.sendStats(
      state.rescueMode
        ? `Sauvetage ${state.survived}/${state.rescueTarget} • ${state.rescueLootIcon} ${state.rescueLootName}`
        : `Score ${state.score} • Vies ${state.lives}/${state.maxLives} • x${state.speed.toFixed(1)}`
    );
  }

  function queueNextMicrogame() {
    if (state.rescueMode) {
      if (state.lives <= 0) {
        state.phase = "gameover";
        sdk.finish({
          won: false,
          score: state.survived,
          stats: {
            rescueMode: true,
            rescued: false,
            chainCount: state.rescueTarget,
            survived: state.survived,
          },
        });
        return;
      }
      if (state.survived >= state.rescueTarget) {
        state.phase = "gameover";
        sdk.finish({
          won: true,
          score: state.survived,
          stats: {
            rescueMode: true,
            rescued: true,
            chainCount: state.rescueTarget,
            survived: state.survived,
          },
        });
        return;
      }
      state.speed = Math.min(1.45, 1.0 + state.survived * 0.08);
      state.speedUpBanner = false;
      state.currentGame = drawNextGame();
      state.phase = "intermission";
      state.phaseTimer = 0;
      verbWrap.classList.add("hidden");
      timerWrap.classList.add("hidden");
      renderHud();
      return;
    }

    if (state.lives <= 0) {
      openGameOver();
      return;
    }
    const step = Number(sdk.params.speedStep) || 0.12;
    const maxSpd = Number(sdk.params.maxSpeed) || 1.9;
    const targetSpeed = Math.min(maxSpd, 1.0 + Math.floor(state.survived / 4) * step);
    state.speedUpBanner = targetSpeed > state.speed + 0.001;
    state.speed = targetSpeed;
    if (state.speedUpBanner) {
      speedEl.classList.add("pulse");
      AudioMod.playSpeedUp();
      setTimeout(() => speedEl.classList.remove("pulse"), 900);
    }

    state.currentGame = drawNextGame();
    state.phase = "intermission";
    state.phaseTimer = 0;
    verbWrap.classList.add("hidden");
    timerWrap.classList.add("hidden");
    renderHud();
  }

  function beginActiveMicrogame() {
    if (!state.currentGame) return;
    const mult = Math.max(0.5, Number(sdk.params.baseDurationMult) || 1.0);
    state.duration = Math.max(2.0, (state.currentGame.duration * mult) / state.speed);
    state.elapsed = 0;
    state.outcome = "playing";
    state.resultMsg = "";
    state.lastTickSec = -1;
    state.confetti = [];
    state.phase = "playing";
    state.phaseTimer = 0;
    state.gameState = state.currentGame.init(makeApi());

    verbBanner.textContent = state.currentGame.verb || state.currentGame.title;
    hintPill.textContent = state.currentGame.hint || "";
    verbWrap.classList.remove("hidden");
    timerWrap.classList.remove("hidden");
    AudioMod.playStart();
  }

  function openGameOver() {
    state.phase = "gameover";
    verbWrap.classList.add("hidden");
    timerWrap.classList.add("hidden");
    saveBestScore(state.score);
    const best = getBestScore();
    const target = Math.max(1, Number(sdk.params.targetScore) || 12);
    const won = state.score >= target;

    goTitle.textContent = won
      ? (sdk.texts.victoryTitle || "EXTINCTION ÉVITÉE !")
      : (sdk.texts.defeatTitle || "EXTINCTION TOTALE !");
    goTitle.style.color = won ? "#16a34a" : "#ef4444";
    goSubtitle.textContent = won
      ? `Bravo ! Tu as survécu à ${state.survived} catastrophes jurassiques !`
      : `Les dinosaures ont encore trouvé une façon stupide de disparaître…`;
    goScore.textContent = String(state.score);
    goBest.textContent = String(best);
    goSurvived.textContent = String(state.survived);
    goDeathQuote.textContent = state.lastDeathLine
      ? `💀 Dernière gaffe : « ${state.lastDeathLine} »`
      : "💀 Extinction express !";

    goBadges.innerHTML = state.history.slice(-18).map((h) =>
      `<span class="run-badge ${h.won ? "won" : "lost"}">${h.won ? "✅" : "💥"} ${h.title}</span>`
    ).join("");

    btnReplay.textContent = sdk.texts.replayButtonLabel || "↻ Rejouer (Ordre aléatoire)";
    btnReturnBiome.textContent = sdk.texts.returnButtonLabel || "🚀 Retour au biome";
    gameoverOverlay.classList.add("open");
  }

  function startNewRun() {
    gameoverOverlay.classList.remove("open");
    pauseOverlay.classList.remove("open");
    state.rescueMode = Boolean(sdk.params.rescueMode);
    state.rescueTarget = state.rescueMode
      ? Math.max(1, Math.min(5, Math.floor(Number(sdk.params.rescueChainCount) || 3)))
      : 0;
    state.rescueLootName = String(sdk.params.rescueLootName || "Loot").trim();
    state.rescueLootIcon = String(sdk.params.rescueLootIcon || "💎").trim() || "💎";
    state.maxLives = state.rescueMode
      ? Math.max(1, Math.min(3, Number(sdk.params.lives) || 1))
      : Math.max(1, Math.min(6, Number(sdk.params.lives) || 3));
    state.lives = state.maxLives;
    state.score = 0;
    state.survived = 0;
    state.speed = 1.0;
    state.history = [];
    state.lastDeathLine = "";
    state.currentGame = null;
    state.started = true;
    bag = [];
    refillBag();
    queueNextMicrogame();
  }

  function toStageCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: Math.max(0, Math.min(STAGE_SIZE, (sx - stageOx) / stageScale)),
      y: Math.max(0, Math.min(STAGE_SIZE, (sy - stageOy) / stageScale)),
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    AudioMod.unlock();
    const p = toStageCoords(e.clientX, e.clientY);
    input.x = p.x;
    input.y = p.y;
    input._prevX = p.x;
    input._prevY = p.y;
    input._downY = p.y;
    input._swipedThisPress = false;
    input.down = true;
    input.justDown = true;
  });

  window.addEventListener("pointermove", (e) => {
    const p = toStageCoords(e.clientX, e.clientY);
    input.x = p.x;
    input.y = p.y;
  });

  window.addEventListener("pointerup", () => {
    if (input.down) input.justUp = true;
    input.down = false;
  });
  window.addEventListener("pointercancel", () => {
    input.down = false;
  });

  window.addEventListener("keydown", (e) => {
    AudioMod.unlock();
    const k = e.key;
    if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "a" || k === "A") {
      if (!input.keys.left) input.justKeys.left = true;
      input.keys.left = true;
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
      if (!input.keys.right) input.justKeys.right = true;
      input.keys.right = true;
    } else if (k === "ArrowUp" || k === "z" || k === "Z" || k === "w" || k === "W") {
      if (!input.keys.up) input.justKeys.up = true;
      input.keys.up = true;
    } else if (k === "ArrowDown" || k === "s" || k === "S") {
      if (!input.keys.down) input.justKeys.down = true;
      input.keys.down = true;
    } else if (k === " " || k === "Enter") {
      e.preventDefault();
      if (!input.keys.action) input.justKeys.action = true;
      input.keys.action = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "a" || k === "A") input.keys.left = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") input.keys.right = false;
    else if (k === "ArrowUp" || k === "z" || k === "Z" || k === "w" || k === "W") input.keys.up = false;
    else if (k === "ArrowDown" || k === "s" || k === "S") input.keys.down = false;
    else if (k === " " || k === "Enter") input.keys.action = false;
  });

  audioBtn.addEventListener("click", () => {
    AudioMod.unlock();
    const next = !AudioMod.isEnabled();
    AudioMod.setEnabled(next);
    sdk.sendAudioState(next);
    syncAudioBtn();
  });

  restartBtn.addEventListener("click", () => {
    AudioMod.unlock();
    startNewRun();
  });

  exitBtn.addEventListener("click", () => {
    if (state.rescueMode) {
      sdk.finish({
        won: false,
        score: state.survived,
        stats: {
          rescueMode: true,
          rescued: false,
          aborted: true,
          chainCount: state.rescueTarget,
          survived: state.survived,
        },
      });
      return;
    }
    sdk.exit();
  });

  btnReplay.addEventListener("click", () => {
    AudioMod.unlock();
    startNewRun();
  });

  btnReturnBiome.addEventListener("click", () => {
    const target = Math.max(1, Number(sdk.params.targetScore) || 12);
    sdk.finish({
      won: state.score >= target,
      score: state.score,
      stats: {
        survived: state.survived,
        maxSpeed: Number(state.speed.toFixed(2)),
        bestScore: getBestScore(),
      },
    });
  });

  function updateFrame(dt) {
    input.dx = input.x - input._prevX;
    input.dy = input.y - input._prevY;
    input.rubEnergy = Math.hypot(input.dx, input.dy);
    input._prevX = input.x;
    input._prevY = input.y;

    if (input.down && !input._swipedThisPress && input._downY - input.y > 38) {
      input.swipeUp = true;
      input._swipedThisPress = true;
    } else if (input.down && !input._swipedThisPress && input.y - input._downY > 38) {
      input.swipeDown = true;
      input._swipedThisPress = true;
    }

    if (!sdk.isPaused()) {
      state.time += dt;
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

      if (state.phase === "intermission") {
        state.phaseTimer += dt;
        const interDur = getIntermissionDuration();
        if (state.phaseTimer >= interDur) {
          beginActiveMicrogame();
        }
      } else if (state.phase === "playing" && state.currentGame) {
        state.elapsed += dt;
        const rem = Math.max(0, state.duration - state.elapsed);
        const frac = rem / Math.max(0.1, state.duration);
        timerFill.style.width = `${Math.max(0, Math.min(100, frac * 100)).toFixed(1)}%`;
        timerFill.style.background = frac > 0.5 ? "#4ade80" : (frac > 0.25 ? "#fde047" : "#ef4444");

        const secLeft = Math.ceil(rem);
        if (rem <= 2.2 && secLeft !== state.lastTickSec && secLeft > 0) {
          state.lastTickSec = secLeft;
          AudioMod.playTick();
        }

        const api = makeApi();
        state.currentGame.update(dt * state.speed, state.gameState, input, api);

        if (state.outcome === "playing" && state.elapsed >= state.duration) {
          if (state.currentGame.defaultWin) {
            endMicrogame(true, "SURVÉCU !");
          } else {
            endMicrogame(false, "TEMPS ÉCOULÉ !");
          }
        }
      } else if (state.phase === "result") {
        state.phaseTimer += dt;
        for (const c of state.confetti) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 680 * dt;
        }
        if (state.phaseTimer >= 0.95) {
          queueNextMicrogame();
        }
      }
    }

    input.justDown = false;
    input.justUp = false;
    input.swipeUp = false;
    input.swipeDown = false;
    input.justKeys = { left: false, right: false, up: false, down: false, action: false };
  }

  function getIntermissionDuration() {
    if (state.rescueMode) return 1.55;
    return state.speedUpBanner ? 2.75 : 2.35;
  }

  function wrapCanvasText(text, maxWidth) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function drawIntermission() {
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, "#1c1118");
    grad.addColorStop(0.55, "#521c18");
    grad.addColorStop(1, "#9a3412");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(stageOx, stageOy);
    ctx.scale(stageScale, stageScale);

    // Décor Armageddon en arrière-plan
    ArtMod.drawBackground(ctx, STAGE_SIZE, STAGE_SIZE, "#1c1118", "#9a3412", "#261614", 512, {
      time: state.time,
      meteorSky: true,
      emberCount: 18,
    });

    // Dinos de la parade en bas
    const species = ["trex", "triceratops", "stego", "raptor", "bronto"];
    const colors = ["#4ade80", "#38bdf8", "#fbbf24", "#f472b6", "#fb923c"];
    if (state.rescueMode) {
      const nDinos = Math.max(1, state.rescueTarget);
      const spacing = Math.min(108, 440 / nDinos);
      const baseDx = 300 - ((nDinos - 1) * spacing) * 0.5;
      for (let i = 0; i < nDinos; i++) {
        const bx = baseDx + i * spacing;
        const done = i < state.survived;
        const active = i === state.survived;
        const bounce = active ? Math.abs(Math.sin(state.time * 7)) * 16 : (done ? 6 : 0);
        ArtMod.drawBeanDino(ctx, bx, 488 - bounce, {
          species: species[i % species.length],
          color: colors[i % colors.length],
          scale: nDinos > 3 ? 0.72 : 0.84,
          mood: done ? "happy" : (active ? "nervous" : "idle"),
          time: state.time + i,
        });
      }
      ArtMod.drawSpeechBubble(
        ctx,
        300,
        44,
        `🆘 SAUVETAGE ${Math.min(state.rescueTarget, state.survived + 1)}/${state.rescueTarget} • ${state.rescueLootIcon} ${state.rescueLootName}`,
        "#fa3d38",
        "#fff8f0"
      );
    } else {
      for (let i = 0; i < 3; i++) {
        const bx = 180 + i * 120;
        const alive = i < state.lives;
        const bounce = alive ? Math.abs(Math.sin(state.time * 6 + i)) * 14 : 0;
        ArtMod.drawBeanDino(ctx, bx, 488 - bounce, {
          species: species[i],
          color: colors[i],
          scale: 0.86,
          mood: alive ? "happy" : "dead",
          time: state.time + i,
        });
      }

      if (state.speedUpBanner) {
        ArtMod.drawSpeechBubble(ctx, 300, 44, sdk.texts.speedUpLabel || "⚡ PLUS VITE !", "#ff6a2b", "#fff8f0");
      }
    }

    if (state.currentGame) {
      const game = state.currentGame;
      const cardW = 520;
      const cardH = 266;
      const cardX = (STAGE_SIZE - cardW) * 0.5;
      const cardY = (state.speedUpBanner || state.rescueMode) ? 96 : 82;

      // Ombre et carte de présentation Caldeira
      ctx.fillStyle = "rgba(18, 8, 8, 0.65)";
      ctx.beginPath();
      ctx.roundRect(cardX, cardY + 8, cardW, cardH, 24);
      ctx.fill();

      ctx.fillStyle = "#2b1715";
      ctx.strokeStyle = "#ff6a2b";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 24);
      ctx.fill();
      ctx.stroke();

      // Bandeau titre en haut de la carte
      ArtMod.drawSpeechBubble(
        ctx,
        300,
        cardY,
        `PROCHAIN : ${game.title.toUpperCase()}`,
        "#ffc73d",
        "#180d10"
      );

      // Verbe d'action principal (auto-ajusté en taille)
      const verbText = (game.verb || game.title || "").toUpperCase();
      let verbFontSize = 28;
      ctx.font = `900 ${verbFontSize}px system-ui, sans-serif`;
      while (verbFontSize > 18 && ctx.measureText(verbText).width > cardW - 44) {
        verbFontSize -= 2;
        ctx.font = `900 ${verbFontSize}px system-ui, sans-serif`;
      }
      ctx.fillStyle = "#fff8f0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(verbText, 300, cardY + 62);

      // Pastille d'interaction (geste / contrôle)
      if (game.hint) {
        ArtMod.drawSpeechBubble(ctx, 300, cardY + 114, game.hint, "#3d1e14", "#ffc73d");
      }

      // Explication concise de l'interaction avant le lancement
      const howText = game.how || "";
      if (howText) {
        ctx.font = "700 17px system-ui, sans-serif";
        ctx.fillStyle = "#fed7aa";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lines = wrapCanvasText(howText, cardW - 56).slice(0, 2);
        const startY = lines.length > 1 ? cardY + 162 : cardY + 172;
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], 300, startY + i * 24);
        }
      }

      // Barre de décompte avant le lancement
      const interDur = getIntermissionDuration();
      const remFrac = Math.max(0, Math.min(1, 1 - state.phaseTimer / Math.max(0.1, interDur)));
      const barW = cardW - 64;
      const barH = 14;
      const barX = cardX + 32;
      const barY = cardY + cardH - 34;

      ctx.fillStyle = "#1c1211";
      ctx.strokeStyle = ArtMod.OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 999);
      ctx.fill();
      ctx.stroke();

      if (remFrac > 0.01) {
        ctx.fillStyle = remFrac > 0.45 ? "#4ade80" : (remFrac > 0.2 ? "#ffc73d" : "#fa3d38");
        ctx.beginPath();
        ctx.roundRect(barX + 2, barY + 2, Math.max(8, (barW - 4) * remFrac), barH - 4, 999);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawFrame() {
    if (state.phase === "intermission") {
      drawIntermission();
      return;
    }

    const bg = (state.currentGame && state.currentGame.bg) || ["#1f1116", "#7c2d12", "#261614"];
    const fullGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    fullGrad.addColorStop(0, bg[0]);
    fullGrad.addColorStop(0.75, bg[1]);
    fullGrad.addColorStop(1, bg[2]);
    ctx.fillStyle = fullGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.28);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    ctx.translate(stageOx, stageOy);
    ctx.scale(stageScale, stageScale);

    ctx.beginPath();
    ctx.rect(0, 0, STAGE_SIZE, STAGE_SIZE);
    ctx.clip();

    if (state.currentGame && state.gameState) {
      state.currentGame.draw(ctx, state.gameState, makeApi());
    }

    if (state.phase === "result") {
      for (const c of state.confetti) {
        ctx.fillStyle = c.c;
        ctx.strokeStyle = ArtMod.OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const col = state.outcome === "win" ? "#4ade80" : "#ef4444";
      const txtCol = state.outcome === "win" ? "#052e16" : "#ffffff";
      ArtMod.drawSpeechBubble(ctx, 300, 105, state.resultMsg, col, txtCol);
    }

    ctx.restore();
  }

  let lastTs = 0;
  let rafId = 0;

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    updateFrame(dt);
    drawFrame();
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  document.body.classList.toggle("is-embedded", sdk.isEmbedded());
  resize();
  syncAudioBtn();

  sdk.ready({
    capabilities: { audio: true },
  });

  if (!sdk.isEmbedded()) {
    startNewRun();
  } else {
    renderHud();
  }

  rafId = requestAnimationFrame(loop);
})();
