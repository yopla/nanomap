// Méduses Cryo — Ascension Givrée (games/meduses_cryo/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 480;
  const VH = 580;
  const PX_PER_M = 46;
  const GRAVITY = 1060;
  const JUMP_VY = -610;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 14);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, playTop, scale, ox, oy };
  }

  function spawnSnowBurst(s, x, y, count, col) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 145;
      s.snow.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3 + Math.random() * 2.5,
        life: 1.4,
        col: col || "#e0f2fe"
      });
    }
  }

  function makeMedusa(y, prevX, preFrozen) {
    const baseX = prevX !== undefined
      ? Math.max(66, Math.min(VW - 66, prevX + (Math.random() - 0.5) * 230))
      : 70 + Math.random() * (VW - 140);
    return {
      x: baseX,
      baseX,
      y,
      baseY: y,
      w: 108,
      h: 20,
      phase: Math.random() * Math.PI * 2,
      driftAmp: 22 + Math.random() * 26,
      driftSpd: 1.0 + Math.random() * 0.7,
      frozenTimer: preFrozen ? 4.0 : 0,
      flash: 0
    };
  }

  function freezeMedusa(s, m, api) {
    if (!m) return;
    const wasFrozen = m.frozenTimer > 0.2;
    m.frozenTimer = s.freezeDuration;
    m.flash = 1.0;
    spawnSnowBurst(s, m.x, m.y, 12, "#bae6fd");
    if (!wasFrozen && api && api.addScore) api.addScore(10);
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(660, 0.09, "sine");
    }
  }

  window.DinoAlienGames.register("meduses_cryo", {
    init(env) {
      const p = (env && env.params) || {};
      const targetAlt = Math.max(15, Number(p.targetAlt) || 40);
      const freezeDuration = Math.max(2.0, Number(p.freezeDuration) || 4.0);
      const startY = 510;
      const medusas = [];
      let curY = startY - 92;
      let prevX = VW * 0.5;
      for (let i = 0; i < 24; i++) {
        const m = makeMedusa(curY, prevX, i === 0);
        medusas.push(m);
        prevX = m.baseX;
        curY -= 86 + Math.random() * 18;
      }

      const snow = [];
      for (let i = 0; i < 28; i++) {
        snow.push({
          x: Math.random() * VW,
          y: Math.random() * VH,
          vx: (Math.random() - 0.5) * 45,
          vy: 40 + Math.random() * 65,
          size: 3,
          life: 4 + Math.random() * 3,
          col: "#bae6fd"
        });
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        startY,
        targetAlt,
        freezeDuration,
        alien: { x: VW * 0.5, y: startY - 18, vx: 0, vy: JUMP_VY * 0.85, r: 16, facing: 1 },
        camY: 0,
        alt: 0,
        maxAlt: 0,
        highestMedusaY: curY,
        lastSpawnX: prevX,
        medusas,
        snow,
        steerMode: false,
        dinosSaved: 0,
        nextMilestone: 10,
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = Math.max(1, Number(W) || s.W || 600);
      s.H = Math.max(1, Number(H) || s.H || 600);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      const tr = getTransform(s, api);
      const vxPtr = Math.max(14, Math.min(VW - 14, (input.x - tr.ox) / tr.scale));
      const vyPtr = (input.y - tr.oy) / tr.scale + s.camY;

      // Tap sur une méduse -> geler en plateforme de glace
      if (input.justDown) {
        let tappedMedusa = null;
        let bestD = 48;
        for (const m of s.medusas) {
          const d = Math.hypot(vxPtr - m.x, vyPtr - m.y);
          if (d < bestD) {
            bestD = d;
            tappedMedusa = m;
          }
        }
        if (tappedMedusa) {
          freezeMedusa(s, tappedMedusa, api);
          s.steerMode = false;
        } else {
          s.steerMode = true;
        }
      }
      if (input.justUp) s.steerMode = false;

      // Bonus clavier : Espace gèle la méduse la plus proche au-dessus/autour de l'alien
      if (input.justKeys && input.justKeys.action) {
        let best = null;
        let bestD = 260;
        for (const m of s.medusas) {
          if (m.frozenTimer > 1.2) continue;
          const d = Math.hypot(m.x - s.alien.x, m.y - s.alien.y);
          if (d < bestD) {
            bestD = d;
            best = m;
          }
        }
        if (best) freezeMedusa(s, best, api);
      }

      // Guidage horizontal : glisser/maintenir ou clavier
      let dir = 0;
      if (input.keys.left) dir -= 1;
      if (input.keys.right) dir += 1;
      if (dir !== 0) {
        s.alien.vx = dir * 320;
      } else if (input.down && (s.steerMode || Math.abs(input.dx) > 1.2)) {
        const diff = vxPtr - s.alien.x;
        s.alien.vx = Math.max(-340, Math.min(340, diff * 7.5));
      } else {
        s.alien.vx *= Math.pow(0.08, dt);
      }
      if (Math.abs(s.alien.vx) > 12) s.alien.facing = s.alien.vx > 0 ? 1 : -1;

      const prevY = s.alien.y;
      s.alien.vy += GRAVITY * dt;
      s.alien.x += s.alien.vx * dt;
      s.alien.y += s.alien.vy * dt;

      // Wrap horizontal doux façon grimpeur arcade
      if (s.alien.x < -12) s.alien.x = VW + 12;
      if (s.alien.x > VW + 12) s.alien.x = -12;

      // Plateforme de glace de départ à 0m (tant qu'on reste sous 6m)
      const floorY = s.startY;
      if (s.maxAlt < 6 && s.alien.vy > 0 && prevY + s.alien.r <= floorY + 8 && s.alien.y + s.alien.r >= floorY) {
        s.alien.y = floorY - s.alien.r;
        s.alien.vy = JUMP_VY;
        spawnSnowBurst(s, s.alien.x, floorY, 8, "#7dd3fc");
      }

      // Mise à jour des méduses cryo + collision quand gelées
      for (const m of s.medusas) {
        if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 3.5);
        if (m.frozenTimer > 0) {
          m.frozenTimer = Math.max(0, m.frozenTimer - dt);
        } else {
          m.x = m.baseX + Math.sin(s.time * m.driftSpd + m.phase) * m.driftAmp;
          m.y = m.baseY + Math.cos(s.time * 2.4 + m.phase) * 5;
        }

        if (m.frozenTimer > 0 && s.alien.vy > 0) {
          const halfW = m.w * 0.5 + s.alien.r * 0.45;
          const platTop = m.y - m.h * 0.5;
          if (Math.abs(s.alien.x - m.x) <= halfW && prevY + s.alien.r <= platTop + 14 && s.alien.y + s.alien.r >= platTop) {
            s.alien.y = platTop - s.alien.r;
            s.alien.vy = JUMP_VY;
            spawnSnowBurst(s, s.alien.x, platTop, 10, "#e0f2fe");
            if (api && api.audio && api.audio.playNote) api.audio.playNote(523, 0.08, "triangle");
          }
        }
      }

      // Flocons rebondissants (esprit bouncing_snow)
      if (s.snow.length < 48 && Math.random() < 0.35) {
        s.snow.push({
          x: 16 + Math.random() * (VW - 32),
          y: s.camY - 8,
          vx: (Math.random() - 0.5) * 60,
          vy: 30 + Math.random() * 50,
          size: 3,
          life: 3.5,
          col: "#e0f2fe"
        });
      }
      for (let i = s.snow.length - 1; i >= 0; i--) {
        const fl = s.snow[i];
        fl.vy += 260 * dt;
        fl.x += fl.vx * dt;
        fl.y += fl.vy * dt;
        fl.life -= dt;
        if (fl.x < 6 || fl.x > VW - 6) fl.vx = -fl.vx;
        for (const m of s.medusas) {
          if (m.frozenTimer > 0 && fl.vy > 0 && Math.abs(fl.x - m.x) < m.w * 0.5 && Math.abs(fl.y - (m.y - 8)) < 8) {
            fl.vy = -Math.abs(fl.vy) * 0.65 - 30;
            fl.vx += (Math.random() - 0.5) * 40;
            fl.y = m.y - 10;
            break;
          }
        }
        if (fl.life <= 0 || fl.y > s.camY + VH + 30) s.snow.splice(i, 1);
      }

      // Caméra verticale & génération de méduses en altitude
      const desiredCam = s.alien.y - VH * 0.42;
      if (desiredCam < s.camY) s.camY = desiredCam;

      while (s.highestMedusaY > s.camY - 240) {
        const nextY = s.highestMedusaY - (84 + Math.random() * 20);
        const m = makeMedusa(nextY, s.lastSpawnX, false);
        s.medusas.push(m);
        s.highestMedusaY = nextY;
        s.lastSpawnX = m.baseX;
      }

      // Altitude & progression
      s.alt = Math.max(0, (s.startY - s.alien.y) / PX_PER_M);
      if (s.alt > s.maxAlt) s.maxAlt = s.alt;
      while (s.maxAlt >= s.nextMilestone) {
        s.dinosSaved += 1;
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(25);
        s.nextMilestone += 10;
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.maxAlt / s.targetAlt));
      }

      if (s.maxAlt >= s.targetAlt && !s.done) {
        s.done = true;
        const bonus = Math.round(Math.max(0, Number(api && api.remaining) || 0) * 5);
        if (api && api.addScore && bonus > 0) api.addScore(bonus);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        if (api && api.win) {
          api.win("Sommet cryo atteint !", {
            dinosSaved: s.dinosSaved,
            perfect: (Number(api && api.remaining) || 0) > 15
          });
        }
      } else if (s.alien.y > s.camY + VH + 38 && !s.done) {
        s.done = true;
        if (api && api.fail) {
          api.fail("Chute dans le gouffre glacé !", { dinosSaved: s.dinosSaved });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#071326");
      bg.addColorStop(1, "#0b223d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(tr.ox, tr.oy, VW * tr.scale, VH * tr.scale);
      ctx.clip();

      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(6, 16, 32, 0.72)";
      ctx.fillRect(0, 0, VW, VH);

      // Repères d'altitude tous les 10m
      ctx.save();
      ctx.translate(0, -s.camY);

      ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
      ctx.lineWidth = 1;
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
      ctx.textAlign = "left";
      for (let m = 10; m <= s.targetAlt; m += 10) {
        const ry = s.startY - m * PX_PER_M;
        ctx.beginPath();
        ctx.moveTo(0, ry);
        ctx.lineTo(VW, ry);
        ctx.stroke();
        ctx.fillText(`${m} m`, 10, ry - 6);
      }

      // Ligne d'arrivée 40m
      const goalY = s.startY - s.targetAlt * PX_PER_M;
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(0, goalY);
      ctx.lineTo(VW, goalY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Banquise de départ (0m)
      if (s.maxAlt < 6) {
        ctx.fillStyle = "#0284c7";
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 2;
        ctx.fillRect(14, s.startY, VW - 28, 18);
        ctx.strokeRect(14, s.startY, VW - 28, 18);
      }

      // Flocons rebondissants
      for (const fl of s.snow) {
        ctx.fillStyle = fl.col;
        ctx.fillRect(fl.x - fl.size * 0.5, fl.y - fl.size * 0.5, fl.size, fl.size);
      }

      // Méduses Cryo (AAS)
      for (const m of s.medusas) {
        if (m.y < s.camY - 60 || m.y > s.camY + VH + 60) continue;
        const frozen = m.frozenTimer > 0;
        const blink = frozen && m.frozenTimer < 0.85 && Math.floor(m.frozenTimer * 12) % 2 === 0;
        ctx.save();
        ctx.translate(m.x, m.y);
        if (frozen) {
          // Plateforme de glace cristalline
          ctx.fillStyle = blink ? "rgba(186, 230, 253, 0.45)" : "rgba(56, 189, 248, 0.85)";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5;
          ctx.fillRect(-m.w * 0.5, -10, m.w, 20);
          ctx.strokeRect(-m.w * 0.5, -10, m.w, 20);
          // Barre de durée de gel
          const ratio = Math.min(1, m.frozenTimer / s.freezeDuration);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(-m.w * 0.42, 4, m.w * 0.84 * ratio, 3);
        } else {
          // Méduse cryo flottante (tentacules + ombrelle)
          ctx.strokeStyle = "rgba(186, 230, 253, 0.78)";
          ctx.lineWidth = 2.4;
          for (const rx of [-12, -4, 4, 12]) {
            const sw = Math.sin(s.time * 4.5 + rx + m.phase) * 4.5;
            ctx.beginPath();
            ctx.moveTo(rx, 2);
            ctx.quadraticCurveTo(rx + sw, 14, rx - sw * 0.5, 24);
            ctx.stroke();
          }
          ctx.fillStyle = m.flash > 0.1 ? "#ffffff" : "rgba(125, 211, 252, 0.68)";
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -2, 24, 15, 0, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Héros Alien
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.alien.x, s.alien.y, { scale: 0.74, time: s.time });
      }
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.alien.x, s.alien.y, s.alien.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // Bordure de l'arène
      ctx.strokeStyle = "rgba(125, 211, 252, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🪼 Altitude ${Math.floor(s.maxAlt)}/${s.targetAlt} m`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText("Tap méduse = Geler 4s", s.W - 18, tr.hudY);
    }
  });
})();
