// Pince Foraine IK — Grue à Dinos (games/pince_foraine/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getMetrics(W, H, top) {
    const railY = top + 56;
    const chuteWallX = Math.round(Math.max(92, Math.min(176, W * 0.27)));
    const chuteY = H - 78;
    const binLeft = chuteWallX + 12;
    const binRight = W - 20;
    const floorY = H - 22;
    const wallTopY = Math.max(railY + 110, H * 0.54);
    const restY = railY + 40;
    return { railY, chuteWallX, chuteY, binLeft, binRight, floorY, wallTopY, restY };
  }

  function buildIK(count, x, y) {
    const segs = [];
    for (let i = 0; i < count; i++) {
      segs.push({ x, y: y + i * 10, len: 12, ang: Math.PI * 0.5 });
    }
    return segs;
  }

  function solveIK(segs, baseX, baseY, targetX, targetY) {
    const n = segs.length;
    const dist = Math.hypot(targetX - baseX, targetY - baseY);
    const segLen = Math.max(8, (dist + 28) / n);
    let tx = targetX;
    let ty = targetY;
    for (let i = 0; i < n; i++) {
      const seg = segs[i];
      seg.len = segLen;
      const ang = Math.atan2(ty - seg.y, tx - seg.x);
      seg.ang = ang;
      seg.x = tx - Math.cos(ang) * segLen;
      seg.y = ty - Math.sin(ang) * segLen;
      tx = seg.x;
      ty = seg.y;
    }
    segs[n - 1].x = baseX;
    segs[n - 1].y = baseY;
    for (let i = n - 2; i >= 0; i--) {
      const prev = segs[i + 1];
      segs[i].x = prev.x + Math.cos(prev.ang) * prev.len;
      segs[i].y = prev.y + Math.sin(prev.ang) * prev.len;
    }
  }

  function spawnBinItem(m, isRock, idx) {
    const span = Math.max(40, m.binRight - m.binLeft - 44);
    const cols = 4;
    const slot = idx % cols;
    const x = m.binLeft + 22 + ((slot + 0.5) / cols) * span + (Math.random() - 0.5) * 14;
    const y = m.floorY - 22 - Math.floor(idx / cols) * 34;
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      r: isRock ? 18 : 17,
      rock: Boolean(isRock),
      color: isRock ? "#64748b" : ["#4ade80", "#38bdf8", "#f472b6", "#facc15"][idx % 4],
      slipTimer: 0
    };
  }

  window.DinoAlienGames.register("pince_foraine", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const m = getMetrics(W, H, safeTop);
      const eggCount = Math.max(4, Math.floor(Number(p.eggCount) || 6));
      const rockCount = Math.max(2, Math.floor(Number(p.rockCount) || 4));
      const targetEggs = Math.max(2, Math.floor(Number(p.targetEggs) || 4));

      const items = [];
      for (let i = 0; i < eggCount; i++) items.push(spawnBinItem(m, false, i));
      for (let i = 0; i < rockCount; i++) items.push(spawnBinItem(m, true, i + eggCount));

      const startX = (m.binLeft + m.binRight) * 0.5;
      return {
        W,
        H,
        safeTop,
        carriageX: startX,
        targetX: startX,
        claw: { x: startX, y: m.restY, vx: 0, vy: 0, jaw: 0.65, grabbed: null },
        phase: "idle", // idle | down | up | carry
        ikSegs: buildIK(18, startX, m.railY),
        items,
        popups: [],
        eggsDelivered: 0,
        targetEggs,
        rocksHit: 0,
        score: 0,
        dinosSaved: 0,
        downX: 0,
        dragMoved: false,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = getSafeTop(s);
      const m = getMetrics(W, H, top);
      s.W = W;
      s.H = H;
      s.carriageX = Math.max(32, Math.min(W - 32, s.carriageX * sx));
      s.targetX = Math.max(32, Math.min(W - 32, s.targetX * sx));
      s.claw.x = Math.max(32, Math.min(W - 32, s.claw.x * sx));
      s.claw.y = Math.max(m.restY, Math.min(m.floorY - 24, s.claw.y * sy));
      for (const it of s.items) {
        it.x = Math.max(24, Math.min(W - 24, it.x * sx));
        it.y = Math.max(m.restY + 20, Math.min(m.floorY - it.r, it.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      const top = getSafeTop(s);
      const m = getMetrics(s.W, s.H, top);

      // Contrôle chariot (glisser horizontalement ou flèches gauche/droite)
      if (input.justDown) {
        s.downX = input.x;
        s.dragMoved = false;
      }
      if (input.down) {
        if (Math.abs(input.x - s.downX) > 10 || Math.abs(input.dx) > 2) {
          s.dragMoved = true;
        }
        if (s.dragMoved && (s.phase === "idle" || s.phase === "carry")) {
          s.targetX = Math.max(36, Math.min(s.W - 36, input.x));
        }
      }
      if (s.phase === "idle" || s.phase === "carry") {
        if (input.keys.left) s.targetX = Math.max(36, s.targetX - 300 * dt);
        if (input.keys.right) s.targetX = Math.min(s.W - 36, s.targetX + 300 * dt);
      }

      // Déclenchement plongée / lâcher
      const triggerAction = input.justKeys.action || (input.justUp && !s.dragMoved && input.y >= top);
      if (triggerAction) {
        if (s.phase === "idle") {
          s.phase = "down";
          s.claw.jaw = 0.72;
          api.audio.playTick();
        } else if (s.phase === "carry") {
          if (s.claw.grabbed) {
            s.claw.grabbed.vy = 40;
            s.claw.grabbed = null;
          }
          s.claw.jaw = 0.72;
          s.phase = "idle";
          api.audio.playTick();
        }
      }

      // Mouvement du chariot et ressort souple de la tête IK
      const prevCarX = s.carriageX;
      const diffX = s.targetX - s.carriageX;
      s.carriageX += Math.max(-340 * dt, Math.min(340 * dt, diffX * Math.min(1, 14 * dt)));
      const carVx = (s.carriageX - prevCarX) / Math.max(0.001, dt);

      const springK = 22;
      const damp = 7.5;
      s.claw.vx += ((s.carriageX - s.claw.x) * springK - s.claw.vx * damp - carVx * 0.12) * dt;
      s.claw.x = Math.max(30, Math.min(s.W - 30, s.claw.x + s.claw.vx * dt));

      // Machine d'état de la pince
      if (s.phase === "idle") {
        s.claw.y += (m.restY - s.claw.y) * Math.min(1, 10 * dt);
        s.claw.jaw = Math.min(0.68, s.claw.jaw + 2.5 * dt);
      } else if (s.phase === "down") {
        s.claw.y += 280 * dt;
        // Détection de saisie d'un œuf ou roche
        let caught = null;
        let bestDist = 32;
        for (const it of s.items) {
          const d = Math.hypot(it.x - s.claw.x, it.y - (s.claw.y + 22));
          if (d < it.r + 14 && d < bestDist) {
            bestDist = d;
            caught = it;
          }
        }
        const hitWall = s.claw.y > m.wallTopY - 12 && Math.abs(s.claw.x - m.chuteWallX) < 18;
        if (caught || s.claw.y >= m.floorY - 26 || hitWall) {
          if (caught) {
            s.claw.grabbed = caught;
            if (caught.rock) {
              caught.slipTimer = 0.48;
              s.rocksHit += 1;
              api.audio.playBoom();
            } else {
              api.audio.playTick();
            }
          }
          s.phase = "up";
        }
      } else if (s.phase === "up") {
        s.claw.jaw = Math.max(0.12, s.claw.jaw - 4.2 * dt);
        s.claw.y -= 255 * dt;
        if (s.claw.grabbed && s.claw.grabbed.rock) {
          s.claw.grabbed.slipTimer -= dt;
          if (s.claw.grabbed.slipTimer <= 0) {
            s.popups.push({ x: s.claw.x, y: s.claw.y, text: "🪨 TROP LOURD !", col: "#fca5a5", life: 1 });
            s.claw.grabbed.vy = 60;
            s.claw.grabbed = null;
            api.audio.playFail();
          }
        }
        if (s.claw.y <= m.restY) {
          s.claw.y = m.restY;
          s.phase = s.claw.grabbed ? "carry" : "idle";
        }
      } else if (s.phase === "carry") {
        s.claw.y += (m.restY - s.claw.y) * Math.min(1, 10 * dt);
        s.claw.jaw = 0.14;
        // Lâcher automatique au-dessus de la goulotte gauche
        if (s.claw.grabbed && s.claw.x < m.chuteWallX - 10) {
          s.claw.grabbed.vx = 0;
          s.claw.grabbed.vy = 80;
          s.claw.grabbed = null;
          s.claw.jaw = 0.72;
          s.phase = "idle";
          api.audio.playTick();
        }
      }

      solveIK(s.ikSegs, s.carriageX, m.railY, s.claw.x, s.claw.y - 10);

      // Physique des œufs et roches
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        if (s.claw.grabbed === it) {
          it.x = s.claw.x;
          it.y = s.claw.y + 24;
          it.vx = 0;
          it.vy = 0;
          continue;
        }
        it.vy += 460 * dt;
        it.vx *= Math.pow(0.2, dt);
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (it.x < 20 + it.r) { it.x = 20 + it.r; it.vx = Math.abs(it.vx) * 0.4; }
        if (it.x > s.W - 20 - it.r) { it.x = s.W - 20 - it.r; it.vx = -Math.abs(it.vx) * 0.4; }
        if (it.y > m.floorY - it.r && it.x > m.chuteWallX) {
          it.y = m.floorY - it.r;
          it.vy = -Math.abs(it.vy) * 0.2;
        }

        // Séparation avec paroi goulotte
        if (it.y + it.r > m.wallTopY && Math.abs(it.x - m.chuteWallX) < it.r + 8) {
          if (it.y < m.wallTopY + 12) {
            it.y = m.wallTopY - it.r;
            it.vy = -30;
          } else {
            it.x = it.x < m.chuteWallX ? m.chuteWallX - it.r - 8 : m.chuteWallX + it.r + 8;
            it.vx *= -0.4;
          }
        }

        // Collisions légères entre objets du bac
        for (let j = i - 1; j >= 0; j--) {
          const ot = s.items[j];
          if (s.claw.grabbed === ot) continue;
          const dx = ot.x - it.x;
          const dy = ot.y - it.y;
          const d = Math.hypot(dx, dy);
          const minD = it.r + ot.r;
          if (d < minD && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            const ov = (minD - d) * 0.5;
            it.x -= nx * ov;
            it.y -= ny * ov;
            ot.x += nx * ov;
            ot.y += ny * ov;
          }
        }

        // Chute dans la goulotte gauche
        if (it.x < m.chuteWallX - 4 && it.y >= m.chuteY) {
          s.items.splice(i, 1);
          if (!it.rock) {
            s.eggsDelivered += 1;
            s.dinosSaved += 1;
            s.score += 100;
            api.addScore(100);
            api.saveDino(1);
            api.audio.playCoin();
            s.popups.push({ x: m.chuteWallX * 0.5, y: m.chuteY - 12, text: "+100 🦕", col: "#4ade80", life: 1.1 });
            api.setProgress(Math.min(1, s.eggsDelivered / s.targetEggs));
            if (s.eggsDelivered >= s.targetEggs) {
              api.win("Tous les œufs récupérés !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.rocksHit === 0
              });
              return;
            }
          } else {
            api.audio.playFail();
            s.popups.push({ x: m.chuteWallX * 0.5, y: m.chuteY - 12, text: "ROCHE !", col: "#f87171", life: 1 });
          }
          if (s.items.filter((x) => !x.rock).length < 4) {
            s.items.push(spawnBinItem(m, false, Math.floor(Math.random() * 8)));
          }
        }
      }

      for (let i = s.popups.length - 1; i >= 0; i--) {
        s.popups[i].y -= 32 * dt;
        s.popups[i].life -= dt * 1.1;
        if (s.popups[i].life <= 0) s.popups.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const m = getMetrics(s.W, s.H, top);
      const hudY = Math.round(top + 20);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#130b24");
      g.addColorStop(1, "#0b162c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cadre forain et rail
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 3;
      ctx.strokeRect(12, top + 34, s.W - 24, s.H - top - 46);

      ctx.fillStyle = "#64748b";
      ctx.fillRect(14, m.railY - 4, s.W - 28, 8);

      // Goulotte à gauche + paroi séparatrice
      ctx.fillStyle = "rgba(52, 211, 153, 0.22)";
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2.5;
      ctx.fillRect(16, m.chuteY, m.chuteWallX - 24, m.floorY - m.chuteY + 6);
      ctx.strokeRect(16, m.chuteY, m.chuteWallX - 24, m.floorY - m.chuteY + 6);
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GOULOTTE", (16 + m.chuteWallX - 8) * 0.5, m.chuteY + 32);

      if (s.phase === "carry") {
        ctx.fillStyle = "#fde047";
        ctx.font = "900 13px system-ui, sans-serif";
        ctx.fillText("⬅️ LÂCHE ICI", (16 + m.chuteWallX - 8) * 0.5, m.chuteY - 12);
      }

      ctx.fillStyle = "#ef4444";
      ctx.fillRect(m.chuteWallX - 5, m.wallTopY, 10, s.H - m.wallTopY - 14);

      // Bac à œufs et roches
      for (const it of s.items) {
        if (it.rock) {
          ctx.save();
          ctx.fillStyle = "#475569";
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(it.x - it.r, it.y + 4);
          ctx.lineTo(it.x - it.r * 0.5, it.y - it.r * 0.9);
          ctx.lineTo(it.x + it.r * 0.6, it.y - it.r * 0.75);
          ctx.lineTo(it.x + it.r, it.y + 5);
          ctx.lineTo(it.x + it.r * 0.3, it.y + it.r * 0.9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.fillStyle = it.color;
          ctx.strokeStyle = "#fef9c3";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(it.x, it.y, it.r * 0.78, it.r * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          ctx.beginPath();
          ctx.arc(it.x - 4, it.y - 5, 3.2, 0, Math.PI * 2);
          ctx.arc(it.x + 5, it.y + 4, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Bras articulé IK souple
      for (let i = s.ikSegs.length - 1; i >= 0; i--) {
        const seg = s.ikSegs[i];
        ctx.save();
        ctx.translate(seg.x, seg.y);
        ctx.rotate(seg.ang);
        ctx.fillStyle = i % 2 === 0 ? "#c084fc" : "#38bdf8";
        ctx.fillRect(0, -3.5, seg.len + 2, 7);
        ctx.restore();
      }

      // Chariot & Alien pilote
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(s.carriageX - 18, m.railY - 10, 36, 16);
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.carriageX, m.railY - 22, { scale: 0.5, time: s.time });
        if (s.eggsDelivered > 0) {
          window.DinoAlienVisuals.drawDino(ctx, (16 + m.chuteWallX - 8) * 0.5, m.chuteY - 22, { scale: 0.52, time: s.time });
        }
      }

      // Pince et mâchoires articulées
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(s.claw.x - 14, s.claw.y - 12, 28, 18, 5);
      ctx.fill();
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(s.claw.x + side * 9, s.claw.y + 6);
        ctx.rotate(-side * s.claw.jaw);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * 10, 15);
        ctx.lineTo(-side * 4, 26);
        ctx.stroke();
        ctx.restore();
      }

      for (const pop of s.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.col;
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.fillStyle = "#e9d5ff";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🥚 " + s.eggsDelivered + "/" + s.targetEggs + "   ⭐ " + s.score, 20, hudY);
    }
  });
})();
