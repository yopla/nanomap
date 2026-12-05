// Traversée Frogger — Rivière de Lave (games/frogger_volcan/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ROWS = 9; // 0: nids, 1..3: lave + radeaux, 4: berge centrale, 5..7: météores, 8: départ

  function computeLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const boardTop = hudY + 14;
    const boardBot = H - 14;
    const laneH = Math.max(28, (boardBot - boardTop) / ROWS);
    return { top, hudY, boardTop, boardBot, laneH };
  }

  function rowY(lay, r) {
    return lay.boardTop + (r + 0.5) * lay.laneH;
  }

  function buildLanes(W) {
    const homes = [0.22, 0.5, 0.78].map((rx) => ({
      rx,
      x: W * rx,
      w: Math.max(52, Math.min(84, W * 0.16)),
      occupied: false
    }));

    const meteors = [];
    const meteorRows = [
      { row: 5, spd: 112, count: 3, r: 15, col: "#fb7185" },
      { row: 6, spd: -96, count: 3, r: 16, col: "#f97316" },
      { row: 7, spd: 130, count: 2, r: 15, col: "#facc15" }
    ];
    for (const cfg of meteorRows) {
      const span = W + 110;
      const step = span / cfg.count;
      for (let i = 0; i < cfg.count; i++) {
        meteors.push({
          row: cfg.row,
          x: i * step + Math.random() * 26,
          vx: cfg.spd * (W >= 640 ? 1.15 : 0.92),
          r: cfg.r,
          col: cfg.col,
          rot: Math.random() * Math.PI * 2
        });
      }
    }

    const rafts = [];
    const raftRows = [
      { row: 1, spd: 78, count: 3, w: Math.max(82, Math.min(130, W * 0.24)) },
      { row: 2, spd: -88, count: 3, w: Math.max(88, Math.min(138, W * 0.25)) },
      { row: 3, spd: 70, count: 3, w: Math.max(92, Math.min(144, W * 0.26)) }
    ];
    for (const cfg of raftRows) {
      const span = W + 160;
      const step = span / cfg.count;
      for (let i = 0; i < cfg.count; i++) {
        rafts.push({
          row: cfg.row,
          x: i * step,
          w: cfg.w,
          vx: cfg.spd * (W >= 640 ? 1.15 : 0.92)
        });
      }
    }

    return { homes, meteors, rafts };
  }

  window.DinoAlienGames.register("frogger_volcan", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetHomes = Math.max(2, Math.min(3, Math.floor(Number(p.targetHomes) || 3)));
      const maxLives = Math.max(1, Math.floor(Number(p.lives) || 3));
      const lanes = buildLanes(W);
      return {
        W, H, safeTop,
        targetHomes,
        homesDone: 0,
        lives: maxLives,
        maxLives,
        px: W * 0.5,
        row: 8,
        flipX: false,
        invulnT: 0.4,
        hopAnim: 0,
        swipedThisTouch: false,
        homes: lanes.homes,
        meteors: lanes.meteors,
        rafts: lanes.rafts,
        particles: [],
        score: 0,
        dinosSaved: 0,
        maxRowReached: 8,
        time: 0
      };
    },
    resize(s, W, H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      s.W = W;
      s.H = H;
      s.px = Math.max(22, Math.min(W - 22, s.px * sx));
      for (const h of s.homes) {
        h.x = W * h.rx;
        h.w = Math.max(52, Math.min(84, W * 0.16));
      }
      for (const m of s.meteors) m.x *= sx;
      for (const rf of s.rafts) {
        rf.x *= sx;
        rf.w = Math.max(82, Math.min(144, rf.w * sx));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);
      if (s.hopAnim > 0) s.hopAnim = Math.max(0, s.hopAnim - dt * 5);

      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      const lay = computeLayout(s.W, s.H, safeTop);
      const stepX = Math.max(36, Math.min(64, s.W / 8.5));

      const addParticles = (x, y, col, count) => {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 60 + Math.random() * 140;
          s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, col });
        }
      };

      const resetDino = () => {
        s.row = 8;
        s.px = s.W * 0.5;
        s.maxRowReached = 8;
      };

      const loseLife = (msg) => {
        if (s.invulnT > 0) return;
        s.lives -= 1;
        s.invulnT = 1.0;
        addParticles(s.px, rowY(lay, s.row), "#f87171", 16);
        if (api.audio) api.audio.playFail();
        if (s.lives <= 0) {
          api.fail(msg || "Plus de vies !", { score: s.score, dinosSaved: s.dinosSaved });
          return true;
        }
        resetDino();
        return false;
      };

      const doHop = (dx, dy) => {
        s.hopAnim = 1;
        if (dx !== 0) {
          s.px = Math.max(22, Math.min(s.W - 22, s.px + dx * stepX));
          s.flipX = dx < 0;
          if (api.audio) api.audio.playTick();
        }
        if (dy !== 0) {
          const nr = Math.max(0, Math.min(8, s.row + dy));
          if (nr === 0) {
            let bestPad = null;
            let bestDist = Infinity;
            for (const h of s.homes) {
              if (h.occupied) continue;
              const d = Math.abs(s.px - h.x);
              if (d <= h.w * 0.78 && d < bestDist) {
                bestDist = d;
                bestPad = h;
              }
            }
            if (!bestPad) {
              if (api.audio) api.audio.playTick();
              return;
            }
            s.px = bestPad.x;
          }
          s.row = nr;
          if (nr < s.maxRowReached) {
            s.maxRowReached = nr;
            s.score += 10;
            api.addScore(10);
          }
          if (api.audio) api.audio.playTick();
        }
      };

      // Contrôles clavier
      if (input.justKeys.left) doHop(-1, 0);
      else if (input.justKeys.right) doHop(1, 0);
      else if (input.justKeys.up) doHop(0, -1);
      else if (input.justKeys.down) doHop(0, 1);

      // Contrôles tactiles : swipe OU tap directionnel relatif au dino
      if (input.justDown) {
        s.swipedThisTouch = false;
      }
      if (!s.swipedThisTouch) {
        if (input.swipeUp) { doHop(0, -1); s.swipedThisTouch = true; }
        else if (input.swipeDown) { doHop(0, 1); s.swipedThisTouch = true; }
        else if (input.swipeLeft) { doHop(-1, 0); s.swipedThisTouch = true; }
        else if (input.swipeRight) { doHop(1, 0); s.swipedThisTouch = true; }
      }
      if (input.justUp && !s.swipedThisTouch) {
        const dinoY = rowY(lay, s.row);
        const dx = input.x - s.px;
        const dy = input.y - dinoY;
        if (Math.hypot(dx, dy) < 16) {
          doHop(0, -1);
        } else if (Math.abs(dx) > Math.abs(dy)) {
          doHop(dx > 0 ? 1 : -1, 0);
        } else {
          doHop(0, dy > 0 ? 1 : -1);
        }
      }

      // Météores (voies 5..7)
      for (const m of s.meteors) {
        m.x += m.vx * dt;
        m.rot += (m.vx >= 0 ? 3.5 : -3.5) * dt;
        if (m.vx > 0 && m.x - m.r > s.W + 40) m.x = -m.r - 20;
        if (m.vx < 0 && m.x + m.r < -40) m.x = s.W + m.r + 20;
        if (s.row === m.row && Math.abs(s.px - m.x) < m.r + 13) {
          if (loseLife("Percuté par un météore !")) return;
        }
      }

      // Radeaux sur la rivière de lave (voies 1..3)
      let onRaft = false;
      for (const rf of s.rafts) {
        rf.x += rf.vx * dt;
        if (rf.vx > 0 && rf.x - rf.w * 0.5 > s.W + 50) rf.x = -rf.w * 0.5 - 20;
        if (rf.vx < 0 && rf.x + rf.w * 0.5 < -50) rf.x = s.W + rf.w * 0.5 + 20;
        if (s.row === rf.row && Math.abs(s.px - rf.x) <= rf.w * 0.5 + 8) {
          onRaft = true;
          s.px += rf.vx * dt;
        }
      }
      if (s.row >= 1 && s.row <= 3) {
        if (!onRaft || s.px < 10 || s.px > s.W - 10) {
          if (loseLife("Tombé dans la lave !")) return;
        }
      }

      // Nids en haut (voie 0)
      if (s.row === 0) {
        for (const h of s.homes) {
          if (!h.occupied && Math.abs(s.px - h.x) <= h.w * 0.8) {
            h.occupied = true;
            s.homesDone += 1;
            s.dinosSaved += 1;
            const pts = 95;
            s.score += pts;
            api.addScore(pts);
            api.saveDino(1);
            api.setProgress(s.homesDone / s.targetHomes);
            addParticles(h.x, rowY(lay, 0), "#4ade80", 18);
            if (api.audio) api.audio.playCoin();

            if (s.homesDone >= s.targetHomes) {
              const bonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3) + s.lives * 15;
              s.score += bonus;
              api.addScore(bonus);
              api.win("Tous les bébés dinos en sécurité !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
              return;
            }
            resetDino();
            s.invulnT = 0.45;
            break;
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
    },
    draw(ctx, s) {
      const lay = computeLayout(s.W, s.H, s.safeTop);
      ctx.fillStyle = "#110b14";
      ctx.fillRect(0, 0, s.W, s.H);

      // Bandes de terrain
      for (let r = 0; r < ROWS; r++) {
        const y = lay.boardTop + r * lay.laneH;
        if (r === 0) {
          ctx.fillStyle = "#14532d";
        } else if (r >= 1 && r <= 3) {
          const g = ctx.createLinearGradient(0, y, 0, y + lay.laneH);
          g.addColorStop(0, "#dc2626");
          g.addColorStop(0.5, "#ea580c");
          g.addColorStop(1, "#b91c1c");
          ctx.fillStyle = g;
        } else if (r === 4 || r === 8) {
          ctx.fillStyle = "#1e293b";
        } else {
          ctx.fillStyle = r % 2 === 0 ? "#271c26" : "#1f1620";
        }
        ctx.fillRect(0, y, s.W, lay.laneH + 0.5);

        if (r >= 5 && r <= 7) {
          ctx.strokeStyle = "rgba(255,255,255,0.12)";
          ctx.setLineDash([12, 12]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, y + lay.laneH);
          ctx.lineTo(s.W, y + lay.laneH);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Vagues de lave animées
      ctx.strokeStyle = "rgba(253, 224, 71, 0.25)";
      ctx.lineWidth = 2;
      for (let r = 1; r <= 3; r++) {
        const cy = rowY(lay, r);
        ctx.beginPath();
        for (let x = 0; x <= s.W; x += 28) {
          const wy = cy + Math.sin(x * 0.05 + s.time * 4 + r) * 4;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      // Nids d'arrivée (voie 0)
      for (const h of s.homes) {
        const hy = rowY(lay, 0);
        ctx.fillStyle = h.occupied ? "#22c55e" : "#0f172a";
        ctx.strokeStyle = "#86efac";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(h.x - h.w * 0.5, hy - lay.laneH * 0.4, h.w, lay.laneH * 0.8, 12);
        ctx.fill();
        ctx.stroke();
        if (h.occupied && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, h.x, hy + 2, { scale: 0.44, time: s.time });
        }
      }

      // Radeaux (voies 1..3)
      for (const rf of s.rafts) {
        const ry = rowY(lay, rf.row);
        const rh = Math.max(18, lay.laneH * 0.64);
        ctx.fillStyle = "#78350f";
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(rf.x - rf.w * 0.5, ry - rh * 0.5, rf.w, rh, 9);
        ctx.fill();
        ctx.stroke();
      }

      // Météores roulants (voies 5..7)
      for (const m of s.meteors) {
        const my = rowY(lay, m.row);
        ctx.save();
        ctx.translate(m.x, my);
        ctx.rotate(m.rot);
        ctx.fillStyle = m.col;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
        ctx.beginPath();
        ctx.arc(-4, -3, m.r * 0.28, 0, Math.PI * 2);
        ctx.arc(5, 4, m.r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dino joueur
      const py = rowY(lay, s.row);
      const hopScale = 1 + Math.sin(s.hopAnim * Math.PI) * 0.16;
      if (s.invulnT <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, s.px, py, {
            scale: Math.min(0.75, (lay.laneH / 54) * 0.68) * hopScale,
            flipX: s.flipX,
            time: s.time
          });
        }
      }

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(32, s.W - 36), rowY(lay, 8), { scale: 0.52, time: s.time });
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.45);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#dcfce7";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🐸 Nids " + s.homesDone + "/" + s.targetHomes + "  " + "❤️".repeat(Math.max(0, s.lives)) + "  ⭐ " + s.score, 22, lay.hudY);
    }
  });
})();
