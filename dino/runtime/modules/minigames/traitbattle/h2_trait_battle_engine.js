// Moteur pur de Combat de Traits H2 (fusion ref/cs7L_golan_levin_battle + ref/hJFx-golan) :
// - Arène normalisée [0..1] x [0..1] correspondant aux 4 côtés du SOL (BACK, FRONT, JAR, COUR)
// - Traits lissés à épaisseur calligraphique (hJFx.as) qui avancent en boucle en répétant le geste (cs7L.as)
// - Collisions tête/segment -> désintégration rapide (cs7L.as)
// - Deux modes : Chrono Points ("points") et Survie PV ("hp")
// - Bot fantôme solo en miroir temporisé façon cs7L.as lorsqu'un seul humain joue
(function (root) {
  const SEATS = [
    { id: 0, wall: "BACK", label: "Sud", fullLabel: "Sud (BACK)", color: "#38bdf8", glow: "rgba(56,189,248,0.45)", edge: "bottom", up: [0, 0, -1] },
    { id: 1, wall: "FRONT", label: "Nord", fullLabel: "Nord (FRONT)", color: "#fb7185", glow: "rgba(251,113,133,0.45)", edge: "top", up: [0, 0, 1] },
    { id: 2, wall: "JAR", label: "Ouest", fullLabel: "Ouest (JAR)", color: "#4ade80", glow: "rgba(74,222,128,0.45)", edge: "left", up: [1, 0, 0] },
    { id: 3, wall: "COUR", label: "Est", fullLabel: "Est (COUR)", color: "#facc15", glow: "rgba(250,204,21,0.45)", edge: "right", up: [-1, 0, 0] }
  ];

  const FIXED_DT = 1 / 60;
  const MAX_STROKES_PER_SEAT = 4;
  const MAX_POINTS_PER_STROKE = 40;
  const MIN_POINT_DIST = 0.008;
  const MIN_STROKE_LENGTH = 0.03;
  const SMOOTH_WEIGHT = 12;
  const ADVANCE_GROWTH = 1.005;
  const MAX_STEP_DELTA = 0.95;
  const HIT_DIST = 0.024;
  const LAUNCH_BAND = 0.48;
  const OUT_BOUNDS_MIN = -0.18;
  const OUT_BOUNDS_MAX = 1.18;

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function pointToSegDist(x0, y0, x1, y1, px, py) {
    const vx = x1 - x0;
    const vy = y1 - y0;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-10) return Math.hypot(px - x0, py - y0);
    let t = ((px - x0) * vx + (py - y0) * vy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = x0 + vx * t;
    const cy = y0 + vy * t;
    return Math.hypot(px - cx, py - cy);
  }

  function clampStartToSeatZone(seatId, x, y) {
    let cx = clamp(x, 0.02, 0.98);
    let cy = clamp(y, 0.02, 0.98);
    if (seatId === 0) cy = clamp(cy, 1.0 - LAUNCH_BAND, 0.97);
    else if (seatId === 1) cy = clamp(cy, 0.03, LAUNCH_BAND);
    else if (seatId === 2) cx = clamp(cx, 0.03, LAUNCH_BAND);
    else if (seatId === 3) cx = clamp(cx, 1.0 - LAUNCH_BAND, 0.97);
    return { x: cx, y: cy };
  }

  function smoothStrokePoints(pts) {
    const n = pts.length;
    if (n < 4) return;
    const scale = 1.0 / (SMOOTH_WEIGHT + 2);
    for (let i = 1; i < n - 2; i++) {
      const lo = pts[i - 1];
      const c = pts[i];
      const hi = pts[i + 1];
      c.x = (lo.x + SMOOTH_WEIGHT * c.x + hi.x) * scale;
      c.y = (lo.y + SMOOTH_WEIGHT * c.y + hi.y) * scale;
    }
  }

  function updateStrokePressures(pts) {
    const n = pts.length;
    if (n === 0) return;
    if (n === 1) {
      pts[0].p = 1.0;
      return;
    }
    const u = (2 * Math.PI) / (n - 1);
    for (let i = 0; i < n; i++) {
      const val = (1.0 - Math.cos(i * u)) * 0.5;
      pts[i].p = Math.sqrt(Math.max(0, val));
    }
  }

  function strokePolylineLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return len;
  }

  function getOrderedStrokePoints(stroke) {
    const n = stroke.pts.length;
    if (n === 0) return [];
    const out = new Array(n);
    let idx = stroke.startPnt % n;
    if (idx < 0) idx += n;
    for (let i = 0; i < n; i++) {
      out[i] = stroke.pts[idx];
      idx++;
      if (idx >= n) idx = 0;
    }
    return out;
  }

  function transformPointForBot(seatFrom, seatTo, x, y) {
    // Miroir central simple pour rejouer le geste d'un humain depuis le camp opposé
    if ((seatFrom ^ 1) === seatTo) {
      return { x: 1.0 - x, y: 1.0 - y };
    }
    return { x: 1.0 - y, y: x };
  }

  function createEngine(opts) {
    const o = opts || {};
    let mode = o.mode === "hp" ? "hp" : "points";
    let roundDurationSec = clamp(o.roundDurationSec ?? 60, 15, 300);
    let initialHp = Math.round(clamp(o.initialHp ?? 100, 20, 500));
    let damagePerHit = Math.round(clamp(o.damagePerHit ?? 10, 5, 100));
    let fillBots = Boolean(o.fillBots);

    let phase = "lobby"; // "lobby" | "countdown" | "playing" | "ended"
    let round = 0;
    let tickCount = 0;
    let accumulator = 0;
    let countdownLeft = 0;
    let timeLeft = roundDurationSec;
    let winnerSeat = -1;
    let isDraw = false;
    let nextStrokeSeq = 1;

    const seats = SEATS.map((meta) => ({
      id: meta.id,
      active: false,
      isBot: false,
      uid: "",
      name: meta.label,
      emoji: "",
      score: 0,
      hp: initialHp,
      alive: true,
      damageFlash: 0
    }));

    let strokes = [];
    let pendingEvents = [];
    let botRecordQueue = []; // { fireAtTick, botSeat, pts }
    let botNextTicks = [70, 95, 120, 145];
    let soloBotSeat = -1;
    let soloHumanSeat = -1;

    function resetSeatStats(s) {
      s.score = 0;
      s.hp = initialHp;
      s.alive = true;
      s.damageFlash = 0;
    }

    function setConfig(cfg) {
      if (!cfg || typeof cfg !== "object") return;
      if (cfg.mode === "hp" || cfg.mode === "points") mode = cfg.mode;
      if (Number.isFinite(Number(cfg.roundDurationSec))) {
        roundDurationSec = clamp(cfg.roundDurationSec, 15, 300);
      }
      if (Number.isFinite(Number(cfg.initialHp))) {
        initialHp = Math.round(clamp(cfg.initialHp, 20, 500));
      }
      if (Number.isFinite(Number(cfg.damagePerHit))) {
        damagePerHit = Math.round(clamp(cfg.damagePerHit, 5, 100));
      }
      if (cfg.fillBots !== undefined) {
        fillBots = Boolean(cfg.fillBots);
      }
    }

    function fillEmptySeatsWithBots() {
      const botNames = ["Bot Sud", "Bot Nord", "Bot Ouest", "Bot Est"];
      for (let i = 0; i < 4; i++) {
        const s = seats[i];
        if (!s.active) {
          setSeatOccupant(i, {
            isBot: true,
            uid: "bot_" + i,
            name: botNames[i],
            emoji: "🤖"
          });
        }
      }
    }

    function setSeatOccupant(seatId, info) {
      const idx = seatId | 0;
      if (idx < 0 || idx > 3) return false;
      const s = seats[idx];
      if (!info) {
        s.active = false;
        s.isBot = false;
        s.uid = "";
        s.name = SEATS[idx].label;
        s.emoji = "";
        resetSeatStats(s);
        if (soloBotSeat === idx) soloBotSeat = -1;
        return true;
      }
      const nextUid = String(info.uid || (info.isBot ? ("bot_" + idx) : ""));
      const isNewOccupant = !s.active || s.uid !== nextUid || s.isBot !== Boolean(info.isBot);
      s.active = true;
      s.isBot = Boolean(info.isBot);
      s.uid = nextUid;
      s.name = String(info.name || (s.isBot ? "Fantôme" : SEATS[idx].label)).slice(0, 24);
      s.emoji = String(info.emoji || (s.isBot ? "👻" : "")).slice(0, 8);
      if (isNewOccupant) {
        resetSeatStats(s);
        strokes = strokes.filter((st) => st.ownerSeat !== idx);
      }
      return true;
    }

    function clearBots() {
      for (let i = 0; i < 4; i++) {
        if (seats[i].isBot) setSeatOccupant(i, null);
      }
      strokes = strokes.filter((st) => !st.isBotGhost);
      soloBotSeat = -1;
      soloHumanSeat = -1;
      botRecordQueue = [];
    }

    function ensureSoloBotIfNeeded() {
      const humans = seats.filter((s) => s.active && !s.isBot);
      if (humans.length === 1) {
        const human = humans[0];
        const opp = human.id ^ 1;
        soloHumanSeat = human.id;
        soloBotSeat = opp;
        if (!seats[opp].active || seats[opp].isBot) {
          setSeatOccupant(opp, {
            isBot: true,
            uid: "bot_ghost_" + opp,
            name: "Fantôme",
            emoji: "👻"
          });
        }
        return opp;
      }
      if (humans.length >= 2) {
        clearBots();
      }
      return -1;
    }

    function startRound(optsStart) {
      const os = optsStart || {};
      if (os.mode || os.fillBots !== undefined) setConfig(os);
      if (fillBots) {
        fillEmptySeatsWithBots();
      } else {
        ensureSoloBotIfNeeded();
      }
      round++;
      tickCount = 0;
      accumulator = 0;
      strokes = [];
      pendingEvents = [];
      botRecordQueue = [];
      botNextTicks = [60, 90, 120, 150];
      winnerSeat = -1;
      isDraw = false;
      timeLeft = roundDurationSec;
      for (let i = 0; i < 4; i++) resetSeatStats(seats[i]);
      if (os.skipCountdown) {
        phase = "playing";
        countdownLeft = 0;
      } else {
        phase = "countdown";
        countdownLeft = clamp(os.countdownSec ?? 2.4, 0.5, 5.0);
      }
      pendingEvents.push({ kind: "round_start", round, mode });
    }

    function returnToLobby() {
      phase = "lobby";
      strokes = [];
      botRecordQueue = [];
      winnerSeat = -1;
      isDraw = false;
      timeLeft = roundDurationSec;
      countdownLeft = 0;
      for (let i = 0; i < 4; i++) resetSeatStats(seats[i]);
    }

    function countActiveStrokesForSeat(seatId) {
      let c = 0;
      for (let i = 0; i < strokes.length; i++) {
        if (strokes[i].ownerSeat === seatId) c++;
      }
      return c;
    }

    function beginStroke(seatId, x, y, forcedStrokeId, optsStroke) {
      const sid = seatId | 0;
      if (sid < 0 || sid > 3) return null;
      const seat = seats[sid];
      if (!seat.active) return null;
      if (mode === "hp" && !seat.alive) return null;
      if (phase !== "playing" && !(optsStroke && optsStroke.allowOutsidePlay)) return null;

      // Si déjà au max, retire le plus ancien trait mobile de ce joueur
      if (countActiveStrokesForSeat(sid) >= MAX_STROKES_PER_SEAT) {
        const oldIdx = strokes.findIndex((st) => st.ownerSeat === sid && st.moving);
        if (oldIdx >= 0) strokes.splice(oldIdx, 1);
        else return null;
      }

      const id = forcedStrokeId ? String(forcedStrokeId) : ("s" + sid + "_" + (nextStrokeSeq++));
      const existing = strokes.find((st) => st.id === id);
      if (existing) return existing.id;

      const ignoreZone = Boolean(optsStroke && optsStroke.ignoreZone);
      const startPt = ignoreZone
        ? { x: clamp(x, 0.02, 0.98), y: clamp(y, 0.02, 0.98) }
        : clampStartToSeatZone(sid, x, y);

      const stroke = {
        id,
        ownerSeat: sid,
        pts: [{ x: startPt.x, y: startPt.y, p: 0.4 }],
        startPnt: 0,
        topPnt: 0,
        moving: false,
        isHit: false,
        isAttack: true,
        isBotGhost: Boolean(seat.isBot)
      };
      strokes.push(stroke);
      return id;
    }

    function appendStrokePoint(strokeId, x, y) {
      const stroke = strokes.find((st) => st.id === strokeId);
      if (!stroke || stroke.moving) return false;
      if (stroke.pts.length >= MAX_POINTS_PER_STROKE) return false;
      const cx = clamp(x, 0.01, 0.99);
      const cy = clamp(y, 0.01, 0.99);
      const last = stroke.pts[stroke.pts.length - 1];
      if (Math.hypot(cx - last.x, cy - last.y) < MIN_POINT_DIST) return false;
      stroke.pts.push({ x: cx, y: cy, p: 0.5 });
      smoothStrokePoints(stroke.pts);
      updateStrokePressures(stroke.pts);
      stroke.topPnt = stroke.pts.length - 1;
      return true;
    }

    function finishStroke(strokeId, optsFinish) {
      const idx = strokes.findIndex((st) => st.id === strokeId);
      if (idx < 0) return false;
      const stroke = strokes[idx];
      if (stroke.moving) return true;
      const totalLen = strokePolylineLength(stroke.pts);
      if (stroke.pts.length < 3 || totalLen < MIN_STROKE_LENGTH) {
        strokes.splice(idx, 1);
        return false;
      }
      smoothStrokePoints(stroke.pts);
      updateStrokePressures(stroke.pts);
      stroke.moving = true;
      stroke.isAttack = true;
      stroke.startPnt = 0;
      stroke.topPnt = stroke.pts.length - 1;
      pendingEvents.push({
        kind: "launch",
        seat: stroke.ownerSeat,
        x: stroke.pts[stroke.topPnt].x,
        y: stroke.pts[stroke.topPnt].y
      });

      // Enregistre le geste humain pour le bot opposé façon cs7L.as (solo ou mode Écran Arène)
      const fromBot = Boolean(optsFinish && optsFinish.fromBot) || stroke.isBotGhost;
      const oppSeat = stroke.ownerSeat ^ 1;
      if (!fromBot && seats[oppSeat] && seats[oppSeat].active && seats[oppSeat].isBot && (soloBotSeat === oppSeat || fillBots)) {
        const delayTicks = Math.max(70, 125 - Math.min(45, (round - 1) * 12));
        botRecordQueue.push({
          fireAtTick: tickCount + delayTicks,
          botSeat: oppSeat,
          pts: stroke.pts.map((pt) => transformPointForBot(stroke.ownerSeat, oppSeat, pt.x, pt.y))
        });
        if (botRecordQueue.length > 12) botRecordQueue.shift();
      }
      return true;
    }

    function pickBotTargetSeat(botSeat) {
      const cands = [];
      for (let i = 0; i < 4; i++) {
        if (i === botSeat) continue;
        const s = seats[i];
        if (s.active && (mode !== "hp" || s.alive)) cands.push(i);
      }
      if (cands.length === 0) return botSeat ^ 1;
      return cands[Math.floor(Math.random() * cands.length)];
    }

    function getEdgeAnchor(seatId) {
      const t = 0.18 + Math.random() * 0.64;
      if (seatId === 0) return { x: t, y: 0.90 };
      if (seatId === 1) return { x: t, y: 0.10 };
      if (seatId === 2) return { x: 0.10, y: t };
      return { x: 0.90, y: t };
    }

    function spawnBotAttackStroke(botSeat, targetSeat, ptsOpt) {
      if (!seats[botSeat] || !seats[botSeat].active || !seats[botSeat].isBot) return false;
      if (mode === "hp" && !seats[botSeat].alive) return false;
      if (countActiveStrokesForSeat(botSeat) >= MAX_STROKES_PER_SEAT - 1) return false;

      let pts = ptsOpt;
      if (!Array.isArray(pts) || pts.length < 4) {
        const tgt = (typeof targetSeat === "number" && targetSeat >= 0 && targetSeat <= 3 && targetSeat !== botSeat)
          ? targetSeat
          : pickBotTargetSeat(botSeat);
        const start = getEdgeAnchor(botSeat);
        const goal = getEdgeAnchor(tgt);
        const dx = goal.x - start.x;
        const dy = goal.y - start.y;
        const dLen = Math.hypot(dx, dy) || 1;
        const dirX = dx / dLen;
        const dirY = dy / dLen;
        const perpX = -dirY;
        const perpY = dirX;
        const segLen = 0.24 + Math.random() * 0.06;
        const sway = (Math.random() - 0.5) * 0.14;
        pts = [];
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const wave = Math.sin(t * Math.PI) * sway;
          pts.push({
            x: clamp(start.x + dirX * segLen * t + perpX * wave, 0.04, 0.96),
            y: clamp(start.y + dirY * segLen * t + perpY * wave, 0.04, 0.96)
          });
        }
      }
      const id = beginStroke(botSeat, pts[0].x, pts[0].y, null, { ignoreZone: true });
      if (!id) return false;
      for (let i = 1; i < pts.length; i++) {
        appendStrokePoint(id, pts[i].x, pts[i].y);
      }
      return finishStroke(id, { fromBot: true });
    }

    function applyBoundaryHit(stroke, hitSeat, hx, hy) {
      const target = seats[hitSeat];
      const attacker = seats[stroke.ownerSeat];
      if (!target || !target.active) return;
      if (mode === "hp" && !target.alive) return;

      stroke.isAttack = false;
      target.damageFlash = 1.0;

      if (hitSeat === stroke.ownerSeat) {
        if (mode === "points") {
          target.score = Math.max(0, target.score - 1);
        } else {
          target.hp = Math.max(0, target.hp - damagePerHit);
          if (target.hp <= 0) {
            target.alive = false;
            pendingEvents.push({ kind: "elim", seat: hitSeat, x: hx, y: hy });
          }
        }
        pendingEvents.push({ kind: "self", seat: hitSeat, x: hx, y: hy });
      } else {
        if (attacker && attacker.active) {
          attacker.score += 1;
        }
        if (mode === "hp") {
          target.hp = Math.max(0, target.hp - damagePerHit);
          if (target.hp <= 0) {
            target.alive = false;
            pendingEvents.push({ kind: "elim", seat: hitSeat, x: hx, y: hy });
          }
        }
        pendingEvents.push({ kind: "hit", seat: hitSeat, attackerSeat: stroke.ownerSeat, x: hx, y: hy });
      }
    }

    function checkCollisionsForStroke(stroke) {
      const head = stroke.pts[stroke.topPnt];
      if (!head) return;
      for (let oi = 0; oi < strokes.length; oi++) {
        const other = strokes[oi];
        if (other === stroke || !other.moving || other.isHit) continue;
        const pts = getOrderedStrokePoints(other);
        for (let i = 0; i < pts.length - 1; i++) {
          const d = pointToSegDist(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, head.x, head.y);
          if (d < HIT_DIST) {
            stroke.isHit = true;
            pendingEvents.push({ kind: "clash", x: head.x, y: head.y, seat: stroke.ownerSeat });
            return;
          }
        }
      }
    }

    function computeEndState() {
      const activeSeats = seats.filter((s) => s.active);
      if (activeSeats.length === 0) {
        winnerSeat = -1;
        isDraw = true;
        return;
      }
      if (mode === "hp") {
        const alive = activeSeats.filter((s) => s.alive);
        if (alive.length === 1) {
          winnerSeat = alive[0].id;
          isDraw = false;
        } else if (alive.length === 0) {
          winnerSeat = -1;
          isDraw = true;
        }
        return;
      }
      let bestScore = -Infinity;
      let leaders = [];
      for (let i = 0; i < activeSeats.length; i++) {
        const s = activeSeats[i];
        if (s.score > bestScore) {
          bestScore = s.score;
          leaders = [s.id];
        } else if (s.score === bestScore) {
          leaders.push(s.id);
        }
      }
      if (leaders.length === 1) {
        winnerSeat = leaders[0];
        isDraw = false;
      } else {
        winnerSeat = -1;
        isDraw = true;
      }
    }

    function stepFixedTick() {
      // Décroissance flash d'impact (façon cs7L.as)
      for (let i = 0; i < 4; i++) {
        if (seats[i].damageFlash > 0) {
          seats[i].damageFlash = Math.max(0, seats[i].damageFlash * 0.92 - 0.015);
        }
      }

      if (phase === "countdown") {
        countdownLeft -= FIXED_DT;
        if (countdownLeft <= 0) {
          countdownLeft = 0;
          phase = "playing";
          pendingEvents.push({ kind: "go" });
        }
        return;
      }

      if (phase !== "playing") return;

      tickCount++;

      // Rejeu miroir en file pour les bots actifs
      while (botRecordQueue.length > 0 && botRecordQueue[0].fireAtTick <= tickCount) {
        const item = botRecordQueue.shift();
        if (seats[item.botSeat] && seats[item.botSeat].active && seats[item.botSeat].isBot) {
          spawnBotAttackStroke(item.botSeat, -1, item.pts);
          botNextTicks[item.botSeat] = tickCount + 125;
        }
      }
      // Tirs périodiques pour tous les bots actifs sur les 4 côtés
      for (let i = 0; i < 4; i++) {
        const s = seats[i];
        if (!s.active || !s.isBot) continue;
        if (mode === "hp" && !s.alive) continue;
        if (tickCount >= botNextTicks[i]) {
          spawnBotAttackStroke(i, -1, null);
          botNextTicks[i] = tickCount + 110 + Math.floor(Math.random() * 90);
        }
      }

      // Chrono en mode points
      if (mode === "points") {
        timeLeft -= FIXED_DT;
        if (timeLeft <= 0) {
          timeLeft = 0;
          phase = "ended";
          computeEndState();
          pendingEvents.push({ kind: "round_end", winnerSeat, isDraw, mode });
          return;
        }
      }

      // Mise à jour des traits (fidèle à cs7L.as : 1 pas d'avancée toutes les 2 frames)
      const advanceThisTick = (tickCount & 1) === 0;
      for (let si = strokes.length - 1; si >= 0; si--) {
        const st = strokes[si];
        if (!st.pts || st.pts.length === 0) {
          strokes.splice(si, 1);
          continue;
        }
        if (!st.moving) continue;

        if (st.isHit) {
          for (let k = 0; k < 2; k++) {
            if (st.pts.length === 0) break;
            const rmIdx = st.startPnt % st.pts.length;
            st.pts.splice(rmIdx, 1);
            if (st.startPnt >= st.pts.length) st.startPnt = 0;
          }
          if (st.pts.length < 2) {
            strokes.splice(si, 1);
          } else {
            st.topPnt = (st.startPnt - 1 + st.pts.length) % st.pts.length;
          }
          continue;
        }

        if (advanceThisTick) {
          if (st.pts.length < 3) {
            strokes.splice(si, 1);
            continue;
          }
          checkCollisionsForStroke(st);
          if (st.isHit) continue;

          const len = st.pts.length;
          const mi = (st.startPnt - 1 + len) % len;
          const pl = (st.startPnt + 1) % len;
          let lx = (st.pts[mi].x - st.pts[st.startPnt].x) * ADVANCE_GROWTH;
          let ly = (st.pts[mi].y - st.pts[st.startPnt].y) * ADVANCE_GROWTH;
          const dLen = Math.hypot(lx, ly);
          if (dLen > MAX_STEP_DELTA) {
            const sc = MAX_STEP_DELTA / dLen;
            lx *= sc;
            ly *= sc;
          }
          st.pts[st.startPnt].x = st.pts[pl].x + lx;
          st.pts[st.startPnt].y = st.pts[pl].y + ly;

          st.startPnt++;
          if (st.startPnt >= st.pts.length) {
            const del = Math.floor(st.pts.length / 20) + 1;
            st.pts.splice(Math.max(0, st.pts.length - del), del);
            st.startPnt = 0;
          }
          if (st.pts.length < 3) {
            strokes.splice(si, 1);
            continue;
          }
          st.topPnt = (st.startPnt - 1 + st.pts.length) % st.pts.length;
        }

        // Vérification impact sur les 4 bords du SOL
        const head = st.pts[st.topPnt];
        if (st.isAttack && head) {
          if (head.y >= 1.0 && head.x >= 0 && head.x <= 1.0 && seats[0].active) {
            applyBoundaryHit(st, 0, clamp(head.x, 0, 1), 1.0);
          } else if (head.y <= 0.0 && head.x >= 0 && head.x <= 1.0 && seats[1].active) {
            applyBoundaryHit(st, 1, clamp(head.x, 0, 1), 0.0);
          } else if (head.x <= 0.0 && head.y >= 0 && head.y <= 1.0 && seats[2].active) {
            applyBoundaryHit(st, 2, 0.0, clamp(head.y, 0, 1));
          } else if (head.x >= 1.0 && head.y >= 0 && head.y <= 1.0 && seats[3].active) {
            applyBoundaryHit(st, 3, 1.0, clamp(head.y, 0, 1));
          }
        }

        // Suppression quand tout le trait est sorti de l'arène
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < st.pts.length; i++) {
          const p = st.pts[i];
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        if (minX > OUT_BOUNDS_MAX || maxX < OUT_BOUNDS_MIN || minY > OUT_BOUNDS_MAX || maxY < OUT_BOUNDS_MIN) {
          strokes.splice(si, 1);
        }
      }

      // Fin de manche en mode survie PV
      if (mode === "hp") {
        const activeSeats = seats.filter((s) => s.active);
        const alive = activeSeats.filter((s) => s.alive);
        if (activeSeats.length >= 2 && alive.length <= 1) {
          phase = "ended";
          computeEndState();
          pendingEvents.push({ kind: "round_end", winnerSeat, isDraw, mode });
        }
      }
    }

    function step(dt) {
      const safeDt = clamp(dt, 0, 0.1);
      accumulator += safeDt;
      let steps = 0;
      while (accumulator >= FIXED_DT && steps < 6) {
        stepFixedTick();
        accumulator -= FIXED_DT;
        steps++;
      }
      if (steps >= 6) accumulator = 0;
      const ev = pendingEvents;
      pendingEvents = [];
      return ev;
    }

    function exportSnapshot() {
      const q = (v) => Math.round(clamp(v, -0.3, 1.3) * 1000);
      return {
        t: tickCount,
        p: phase,
        m: mode,
        r: round,
        cd: Math.round(countdownLeft * 100) / 100,
        tl: Math.round(timeLeft * 10) / 10,
        ws: winnerSeat,
        dr: isDraw ? 1 : 0,
        ih: initialHp,
        fb: fillBots ? 1 : 0,
        se: seats.map((s) => ({
          a: s.active ? 1 : 0,
          b: s.isBot ? 1 : 0,
          u: s.uid,
          n: s.name,
          e: s.emoji,
          sc: s.score,
          hp: s.hp,
          al: s.alive ? 1 : 0,
          fl: Math.round(s.damageFlash * 100) / 100
        })),
        st: strokes.map((st) => {
          const ordered = getOrderedStrokePoints(st);
          const ptsFlat = new Array(ordered.length * 2);
          for (let i = 0; i < ordered.length; i++) {
            ptsFlat[i * 2] = q(ordered[i].x);
            ptsFlat[i * 2 + 1] = q(ordered[i].y);
          }
          return {
            i: st.id,
            o: st.ownerSeat,
            mv: st.moving ? 1 : 0,
            ht: st.isHit ? 1 : 0,
            at: st.isAttack ? 1 : 0,
            bg: st.isBotGhost ? 1 : 0,
            pt: ptsFlat
          };
        })
      };
    }

    function importSnapshot(snap) {
      if (!snap || typeof snap !== "object") return false;
      tickCount = Number(snap.t) || 0;
      if (snap.p === "lobby" || snap.p === "countdown" || snap.p === "playing" || snap.p === "ended") {
        phase = snap.p;
      }
      if (snap.m === "points" || snap.m === "hp") mode = snap.m;
      round = Number(snap.r) || 0;
      countdownLeft = Math.max(0, Number(snap.cd) || 0);
      timeLeft = Math.max(0, Number(snap.tl) || 0);
      winnerSeat = Number.isFinite(Number(snap.ws)) ? (Number(snap.ws) | 0) : -1;
      isDraw = Boolean(snap.dr);
      if (Number.isFinite(Number(snap.ih))) initialHp = Math.max(20, Number(snap.ih) | 0);
      if (snap.fb !== undefined) fillBots = Boolean(snap.fb);
      if (Array.isArray(snap.se)) {
        for (let i = 0; i < Math.min(4, snap.se.length); i++) {
          const src = snap.se[i];
          const dst = seats[i];
          if (!src) continue;
          dst.active = Boolean(src.a);
          dst.isBot = Boolean(src.b);
          dst.uid = String(src.u || "");
          dst.name = String(src.n || SEATS[i].label);
          dst.emoji = String(src.e || "");
          dst.score = Math.max(0, Number(src.sc) || 0);
          dst.hp = Math.max(0, Number(src.hp) || 0);
          dst.alive = Boolean(src.al);
          dst.damageFlash = clamp(src.fl || 0, 0, 1);
        }
      }
      if (Array.isArray(snap.st)) {
        strokes = snap.st.map((raw) => {
          const flat = Array.isArray(raw.pt) ? raw.pt : [];
          const pts = [];
          for (let i = 0; i + 1 < flat.length; i += 2) {
            pts.push({ x: flat[i] / 1000, y: flat[i + 1] / 1000, p: 0.5 });
          }
          updateStrokePressures(pts);
          return {
            id: String(raw.i || ""),
            ownerSeat: clamp(raw.o || 0, 0, 3) | 0,
            pts,
            startPnt: 0,
            topPnt: Math.max(0, pts.length - 1),
            moving: Boolean(raw.mv),
            isHit: Boolean(raw.ht),
            isAttack: Boolean(raw.at),
            isBotGhost: Boolean(raw.bg)
          };
        }).filter((st) => st.pts.length > 0);
      }
      return true;
    }

    function getState() {
      return {
        phase,
        mode,
        round,
        tickCount,
        countdownLeft,
        timeLeft,
        roundDurationSec,
        initialHp,
        damagePerHit,
        winnerSeat,
        isDraw,
        soloBotSeat,
        fillBots,
        seats: seats.map((s) => Object.assign({}, s)),
        strokes: strokes.map((st) => ({
          id: st.id,
          ownerSeat: st.ownerSeat,
          moving: st.moving,
          isHit: st.isHit,
          isAttack: st.isAttack,
          isBotGhost: st.isBotGhost,
          pts: getOrderedStrokePoints(st)
        }))
      };
    }

    return {
      SEATS,
      setConfig,
      setSeatOccupant,
      fillEmptySeatsWithBots,
      clearBots,
      ensureSoloBotIfNeeded,
      startRound,
      returnToLobby,
      beginStroke,
      appendStrokePoint,
      finishStroke,
      step,
      exportSnapshot,
      importSnapshot,
      getState
    };
  }

  const api = {
    SEATS,
    LAUNCH_BAND,
    clampStartToSeatZone,
    getOrderedStrokePoints,
    createEngine
  };

  if (root) root.H2TraitBattleEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
