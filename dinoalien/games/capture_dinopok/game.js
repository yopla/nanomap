// Dino Capture — Capsules Sauvages (games/capture_dinopok/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  const SPECIES = [
    { id: "grillorex", name: "Grillorex", type: "Feu", icon: "🦖", main: "#e63946", belly: "#ffb703", acc: "#fb8500", feat: "bbq" },
    { id: "splashodocus", name: "Splashodocus", type: "Eau", icon: "🦕", main: "#0096c7", belly: "#90e0ef", acc: "#ffd166", feat: "duck" },
    { id: "brocoraptor", name: "Brocoraptor", type: "Plante", icon: "🥦", main: "#2d936c", belly: "#b7e4c7", acc: "#70e000", feat: "broco" },
    { id: "discostego", name: "Discostégo", type: "Électro", icon: "🪩", main: "#7209b7", belly: "#f72585", acc: "#facc15", feat: "disco" },
    { id: "tricerabug", name: "Tricérabug", type: "Électro", icon: "📡", main: "#3a86ff", belly: "#bde0fe", acc: "#ffbe0b", feat: "wifi" },
    { id: "ankylopuff", name: "Ankylopuff", type: "Roche", icon: "🛋️", main: "#bc6c25", belly: "#fefae0", acc: "#dda15e", feat: "puff" }
  ];

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const W = Math.max(280, Number(s && s.W) || 600);
    const H = Math.max(360, Number(s && s.H) || 600);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 220));
    const botY = Math.max(topY + 180, H - 16);
    return { W, H, safeTop, topY, botY, playH: botY - topY, hudY: safeTop + 20 };
  }

  function spawnWildDino(s, b) {
    const sp = SPECIES[s.speciesIdx % SPECIES.length];
    s.speciesIdx += 1;
    const agility = 1 + s.captured * 0.18;
    s.dino = {
      sp,
      x: b.W * 0.5,
      y: b.topY + b.playH * 0.36,
      baseY: b.topY + b.playH * 0.36,
      phase: Math.random() * Math.PI * 2,
      freq: (1.55 + Math.random() * 0.45) * agility,
      ampX: Math.min(185, (b.W - 120) * 0.42),
      r: 32,
      dodgeFlash: 0,
      capturedAnim: 0
    };
    s.aimFrac = 1.0;
    s.capsule = null;
  }

  function emitParticles(s, x, y, col, count) {
    for (let i = 0; i < count && s.particles.length < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 145;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        col
      });
    }
  }

  function launchCapsule(s, b, tx, api) {
    if (s.capsule || s.done) return;
    const clampedX = Math.max(40, Math.min(b.W - 40, tx));
    s.capsule = {
      sx: b.W * 0.5,
      sy: b.botY - 46,
      tx: clampedX,
      ty: s.dino.y,
      x: b.W * 0.5,
      y: b.botY - 46,
      t: 0,
      dur: 0.28,
      state: "fly",
      shakeTimer: 0,
      shakes: 0,
      aimQuality: 1 - s.aimFrac,
      success: false
    };
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  function drawSpeciesDino(ctx, d, t) {
    const sp = d.sp;
    const hop = Math.abs(Math.sin(t * 5.2)) * 4;
    ctx.save();
    ctx.translate(d.x, d.y - hop);
    if (d.dodgeFlash > 0) ctx.globalAlpha = 0.65;

    // Ombre
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 34 + hop, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Queue + accessoire arrière
    ctx.fillStyle = sp.main;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.quadraticCurveTo(-40, 4 + Math.sin(t * 6) * 5, -46, -6);
    ctx.quadraticCurveTo(-32, 22, -10, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (sp.feat === "puff") {
      ctx.fillStyle = sp.acc;
      ctx.beginPath(); ctx.arc(-46, -6, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Corps principal
    ctx.fillStyle = sp.main;
    ctx.beginPath();
    ctx.ellipse(0, 8, 24, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ventre
    ctx.fillStyle = sp.belly;
    ctx.beginPath();
    ctx.ellipse(4, 12, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Accessoires signature
    if (sp.feat === "bbq") {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-7, 6, 22, 10);
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(0, 5, 4 + Math.sin(t * 14) * 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (sp.feat === "duck") {
      ctx.fillStyle = "#facc15";
      ctx.beginPath(); ctx.ellipse(0, 14, 29, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (sp.feat === "broco") {
      ctx.fillStyle = sp.acc;
      for (const bx of [-10, -2, 6]) {
        ctx.beginPath(); ctx.arc(bx, -26, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (sp.feat === "disco") {
      ctx.fillStyle = t % 0.4 < 0.2 ? "#38bdf8" : "#facc15";
      for (const [dx, dy] of [[-14, -12], [-8, -22], [2, -26]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (sp.feat === "wifi") {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.2;
      for (let w = 1; w <= 3; w++) {
        ctx.beginPath();
        ctx.arc(6, -32, w * 5, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
      }
    }

    // Tête expressive
    ctx.fillStyle = sp.main;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-2, -28, 30, 22, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(16, -18, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(17.5, -18, 2.5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  window.DinoAlienGames.register("capture_dinopok", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(360, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetCaptures = Math.max(3, Math.floor(Number(p.targetCaptures) || 5));

      const s = {
        W, H, safeTop,
        targetCaptures,
        captured: 0,
        throws: 0,
        perfectThrows: 0,
        speciesIdx: Math.floor(Math.random() * SPECIES.length),
        aimFrac: 1.0,
        time: 0,
        feedbackText: "",
        feedbackCol: "#fde047",
        feedbackTimer: 0,
        dragStart: null,
        capsule: null,
        dino: null,
        particles: [],
        done: false
      };

      const b = getBounds(s);
      spawnWildDino(s, b);
      return s;
    },

    resize(s, W, H) {
      if (!s) return;
      s.W = Math.max(280, Number(W) || 600);
      s.H = Math.max(360, Number(H) || 600);
      const b = getBounds(s);
      if (s.dino) {
        s.dino.baseY = b.topY + b.playH * 0.36;
        s.dino.y = s.dino.baseY;
        s.dino.ampX = Math.min(185, (b.W - 120) * 0.42);
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      const b = getBounds(s);
      s.time += dt;
      if (s.feedbackTimer > 0) s.feedbackTimer = Math.max(0, s.feedbackTimer - dt);

      // Mouvement d'esquive du dino sauvage (sauf quand enfermé dans la capsule)
      if (s.dino && (!s.capsule || s.capsule.state === "fly")) {
        s.dino.phase += dt * s.dino.freq;
        s.dino.x = b.W * 0.5 + Math.sin(s.dino.phase) * s.dino.ampX + Math.sin(s.dino.phase * 2.1) * 26;
        s.dino.y = s.dino.baseY + Math.cos(s.dino.phase * 1.6) * Math.min(28, b.playH * 0.08);
        if (s.dino.dodgeFlash > 0) s.dino.dodgeFlash = Math.max(0, s.dino.dodgeFlash - dt);
      }

      // Rétrécissement continu de l'anneau de visée
      if (!s.capsule) {
        s.aimFrac -= dt * 0.68;
        if (s.aimFrac < 0.14) s.aimFrac = 1.0;

        if (input && input.justDown) {
          s.dragStart = { x: input.x, y: input.y };
        }

        if (input && input.swipeUp) {
          s.dragStart = null;
          s.throws += 1;
          launchCapsule(s, b, s.dino.x + (input.dx || 0) * 0.4, api);
        } else if (input && input.justUp) {
          const st = s.dragStart;
          s.dragStart = null;
          const dyDrag = st ? (st.y - input.y) : 0;
          const distDrag = st ? Math.hypot(input.x - st.x, input.y - st.y) : 0;
          s.throws += 1;
          if (dyDrag > 26) {
            // Swipe haut manuel vers la position visée ou le dino
            const biasX = Math.abs(input.x - s.dino.x) < 95 ? s.dino.x : input.x;
            launchCapsule(s, b, biasX, api);
          } else if (distDrag <= 28) {
            // Tap au bon timing -> lancer précis
            launchCapsule(s, b, s.dino.x, api);
          }
        } else if (input && input.justKeys && (input.justKeys.action || input.justKeys.up)) {
          s.throws += 1;
          launchCapsule(s, b, s.dino.x, api);
        }
      } else {
        const cap = s.capsule;
        if (cap.state === "fly") {
          cap.t = Math.min(1, cap.t + dt / cap.dur);
          const u = cap.t;
          cap.x = cap.sx + (cap.tx - cap.sx) * u;
          cap.y = cap.sy + (cap.ty - cap.sy) * u - Math.sin(u * Math.PI) * 75;
          if (cap.t >= 1) {
            const dist = Math.hypot(cap.tx - s.dino.x, cap.ty - s.dino.y);
            if (dist <= s.dino.r + 42) {
              cap.state = "shake";
              cap.shakeTimer = 0.45;
              cap.shakes = 0;
              cap.x = s.dino.x;
              cap.y = s.dino.y;
              cap.success = cap.aimQuality >= 0.42 || Math.random() < (0.55 + cap.aimQuality * 0.45);
              if (cap.aimQuality >= 0.58) s.perfectThrows += 1;
              emitParticles(s, cap.x, cap.y, "#38bdf8", 14);
            } else {
              s.feedbackText = "Raté ! Il a esquivé !";
              s.feedbackCol = "#fb7185";
              s.feedbackTimer = 0.75;
              s.dino.dodgeFlash = 0.3;
              s.capsule = null;
              if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
            }
          }
        } else if (cap.state === "shake") {
          cap.shakeTimer -= dt;
          if (cap.shakeTimer <= 0) {
            if (cap.success) {
              s.captured += 1;
              const pts = cap.aimQuality >= 0.58 ? 140 : 95;
              if (api && api.addScore) api.addScore(pts);
              if (api && api.saveDino) api.saveDino(1);
              if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
              s.feedbackText = cap.aimQuality >= 0.58 ? `✨ ${s.dino.sp.name} capturé (PARFAIT) !` : `✅ ${s.dino.sp.name} capturé !`;
              s.feedbackCol = "#4ade80";
              s.feedbackTimer = 0.95;
              emitParticles(s, cap.x, cap.y, "#fde047", 18);
              if (s.captured >= s.targetCaptures && !s.done) {
                s.done = true;
                if (api && api.setProgress) api.setProgress(1);
                if (api && api.audio && api.audio.playWin) api.audio.playWin();
                if (api && api.win) {
                  api.win("5 dinos sauvages capturés !", {
                    dinosSaved: s.captured,
                    perfect: s.perfectThrows >= 3,
                    stars: Math.min(10, 7 + Math.min(3, s.perfectThrows))
                  });
                }
                return;
              }
              spawnWildDino(s, b);
            } else {
              s.feedbackText = "Libéré ! Attends le petit anneau !";
              s.feedbackCol = "#fbbf24";
              s.feedbackTimer = 0.85;
              s.capsule = null;
              if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
            }
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.captured / s.targetCaptures));
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      const grad = ctx.createLinearGradient(0, b.topY, 0, b.botY);
      grad.addColorStop(0, "#0b1e26");
      grad.addColorStop(0.55, "#143524");
      grad.addColorStop(1, "#0b1a16");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, b.W, b.H);

      // Cercle d'arène prairie néon
      ctx.strokeStyle = "rgba(74, 222, 128, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(b.W * 0.5, b.topY + b.playH * 0.42, Math.min(230, b.W * 0.44), 52, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Dino sauvage + anneau de visée rétrécissant
      if (s.dino && (!s.capsule || s.capsule.state === "fly")) {
        drawSpeciesDino(ctx, s.dino, s.time);

        const maxR = 66;
        const curR = 14 + (maxR - 14) * s.aimFrac;
        const good = s.aimFrac <= 0.46;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.dino.x, s.dino.y, maxR, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = good ? "#4ade80" : "#facc15";
        ctx.lineWidth = good ? 4 : 2.5;
        ctx.beginPath(); ctx.arc(s.dino.x, s.dino.y, curR, 0, Math.PI * 2); ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${s.dino.sp.icon} ${s.dino.sp.name} (${s.dino.sp.type})`, s.dino.x, s.dino.y - 76);
      }

      // Particules
      for (const pt of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Dino-Capsule (prête en bas ou en vol/secousse)
      const drawCap = (cx, cy, r, rot) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };

      if (s.capsule) {
        const cap = s.capsule;
        const scaleR = cap.state === "fly" ? 20 - cap.t * 6 : 16;
        const rot = cap.state === "fly" ? cap.t * 10 : Math.sin(s.time * 26) * 0.45;
        drawCap(cap.x, cap.y, scaleR, rot);
      } else {
        const pulseY = b.botY - 46 + Math.sin(s.time * 4) * 3;
        ctx.strokeStyle = "rgba(56, 214, 255, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(b.W * 0.5, pulseY, 27, 0, Math.PI * 2); ctx.stroke();
        drawCap(b.W * 0.5, pulseY, 20, 0);
        ctx.fillStyle = "#bae6fd";
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⬆️ SWIPE HAUT OU TAPOTE", b.W * 0.5, b.botY - 12);
      }

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(46, b.W * 0.14), b.botY - 40, { scale: 0.72, time: s.time });
      }

      if (s.feedbackTimer > 0 && s.feedbackText) {
        ctx.fillStyle = s.feedbackCol;
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.feedbackText, b.W * 0.5, b.topY + b.playH * 0.64);
      }

      // HUD
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#4ade80";
      ctx.fillText(`🦖 Captures ${s.captured}/${s.targetCaptures}`, 18, b.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.aimFrac <= 0.46 ? "#4ade80" : "#fde047";
      ctx.fillText(s.aimFrac <= 0.46 ? "🎯 ZONE PARFAITE !" : "⏳ Vise l'anneau...", b.W - 18, b.hudY);
    }
  });
})();
