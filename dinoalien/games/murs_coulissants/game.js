// Murs Coulissants — Saut Néon (games/murs_coulissants/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 400;
  const VH = 440;
  const ROW_GAP = 64;

  function getTransform(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const playTop = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { safeTop, hudY: safeTop + 20, scale, ox, oy };
  }

  function addParticles(s, x, y, col, count, spd) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.85) * (spd || 140);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        col
      });
    }
  }

  function playNote(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.1, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function makeWalls(targetRows) {
    const rows = [];
    for (let i = 1; i <= targetRows; i++) {
      const difficulty = i / targetRows;
      const maxHalf = Math.max(38, 62 - difficulty * 18);
      const minHalf = Math.max(4, 14 - difficulty * 10);
      const mode = i % 3 === 0 ? "shift" : "jaws";
      rows.push({
        index: i,
        y: -i * ROW_GAP,
        mode,
        center: VW * 0.5 + (Math.random() - 0.5) * 60,
        cxVel: (mode === "shift" ? 95 + difficulty * 80 : 35 + difficulty * 35) * (i % 2 === 0 ? 1 : -1),
        gapHalf: minHalf + Math.random() * (maxHalf - minHalf),
        gVel: (mode === "jaws" ? 72 + difficulty * 65 : 28) * (Math.random() < 0.5 ? 1 : -1),
        minHalf,
        maxHalf,
        clapped: false,
        cleared: false
      });
    }
    return rows;
  }

  function getWallBounds(w) {
    const leftEdge = Math.max(12, w.center - w.gapHalf);
    const rightEdge = Math.min(VW - 12, w.center + w.gapHalf);
    return { leftEdge, rightEdge };
  }

  function startJump(s, api) {
    if (s.done || s.jumping || s.row >= s.targetRows) return;
    s.jumping = true;
    s.jumpT = 0;
    s.jumpFromRow = s.row;
    s.jumpToRow = s.row + 1;
    s.jumpChecked = false;
    s.jumpRebound = false;
    playNote(api, 440, 0.08, "triangle");
  }

  window.DinoAlienGames.register("murs_coulissants", {
    init(env) {
      const p = (env && env.params) || {};
      const targetRows = Math.max(8, Math.min(20, Math.floor(Number(p.targetRows) || 15)));
      const hearts = Math.max(2, Math.min(5, Math.floor(Number(p.hearts) || 3)));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        vw: VW,
        vh: VH,
        targetRows,
        row: 0,
        playerX: VW * 0.5,
        playerY: 32,
        camY: 32 - VH * 0.78,
        hearts,
        maxHearts: hearts,
        jumping: false,
        jumpT: 0,
        jumpFromRow: 0,
        jumpToRow: 1,
        jumpChecked: false,
        jumpRebound: false,
        invuln: 0,
        flash: 0,
        score: 0,
        time: 0,
        walls: makeWalls(targetRows),
        particles: [],
        popups: [],
        done: false,
        won: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      // Update sliding wall pairs
      for (const w of s.walls) {
        w.center += w.cxVel * dt;
        const margin = Math.max(46, w.maxHalf + 18);
        if (w.center < margin) {
          w.center = margin;
          w.cxVel = Math.abs(w.cxVel);
          addParticles(s, 14, w.y, "#22d3ee", 5, 80);
        } else if (w.center > VW - margin) {
          w.center = VW - margin;
          w.cxVel = -Math.abs(w.cxVel);
          addParticles(s, VW - 14, w.y, "#22d3ee", 5, 80);
        }

        w.gapHalf += w.gVel * dt;
        if (w.gapHalf <= w.minHalf) {
          w.gapHalf = w.minHalf;
          w.gVel = Math.abs(w.gVel);
          if (!w.clapped && w.minHalf < 12) {
            w.clapped = true;
            addParticles(s, w.center, w.y, "#38bdf8", 8, 110);
          }
        } else if (w.gapHalf >= w.maxHalf) {
          w.gapHalf = w.maxHalf;
          w.gVel = -Math.abs(w.gVel);
          w.clapped = false;
        }
      }

      // Particles & popups
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pp = s.popups[i];
        pp.y -= 34 * dt;
        pp.life -= dt;
        if (pp.life <= 0) s.popups.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.row / s.targetRows)));
      }
      if (s.done) return;

      const tr = getTransform(s, api);
      // Horizontal steering (drag or keyboard)
      let kx = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (kx !== 0) {
        s.playerX += kx * 230 * dt;
      } else if (input.down && Math.abs(input.dx) > 0.2) {
        s.playerX += input.dx / Math.max(0.25, tr.scale);
      }
      s.playerX = Math.max(24, Math.min(VW - 24, s.playerX));

      // Trigger leap on tap, swipeUp, up key, or action/space
      if (input.justDown || input.swipeUp || (input.justKeys && (input.justKeys.up || input.justKeys.action))) {
        startJump(s, api);
      }

      if (s.jumping) {
        const jumpDur = 0.14;
        s.jumpT += dt / jumpDur;
        const fromY = 32 - s.jumpFromRow * ROW_GAP;
        const toY = 32 - s.jumpToRow * ROW_GAP;

        if (!s.jumpChecked && s.jumpT >= 0.45) {
          s.jumpChecked = true;
          const wall = s.walls[s.jumpToRow - 1];
          if (wall) {
            const b = getWallBounds(wall);
            const margin = 10;
            if (s.playerX - margin < b.leftEdge || s.playerX + margin > b.rightEdge) {
              // Hit sliding neon wall!
              s.jumpRebound = true;
              s.hearts -= 1;
              s.invuln = 0.65;
              s.flash = 0.28;
              addParticles(s, s.playerX, wall.y, "#f87171", 18, 170);
              s.popups.push({ x: s.playerX, y: wall.y - 12, text: "CHOC ! -1 ❤️", col: "#f87171", life: 0.8 });
              playNote(api, 140, 0.22, "sawtooth");
              if (s.hearts <= 0) {
                s.done = true;
                s.won = false;
                if (api && api.fail) api.fail("Écrasé contre les murs néon !", { score: s.score });
                return;
              }
            }
          }
        }

        if (s.jumpT >= 1) {
          s.jumping = false;
          s.jumpT = 0;
          if (s.jumpRebound) {
            s.row = Math.max(0, s.jumpFromRow);
            s.playerY = 32 - s.row * ROW_GAP;
          } else {
            s.row = s.jumpToRow;
            s.playerY = toY;
            const wall = s.walls[s.row - 1];
            if (wall && !wall.cleared) {
              wall.cleared = true;
              s.score += 50;
              if (api && api.addScore) api.addScore(50);
              addParticles(s, s.playerX, s.playerY, "#4ade80", 10, 120);
              playNote(api, 520 + s.row * 22, 0.08, "sine");
            }
            if (s.row >= s.targetRows && !s.done) {
              s.done = true;
              s.won = true;
              const bonus = 120 + s.hearts * 45;
              s.score += bonus;
              if (api && api.addScore) api.addScore(bonus);
              const saved = 2 + (s.hearts === s.maxHearts ? 1 : 0);
              if (api && api.saveDino) api.saveDino(saved);
              if (api && api.setProgress) api.setProgress(1);
              playNote(api, 780, 0.24, "sine");
              if (api && api.win) {
                api.win("15 rangées franchies !", {
                  dinosSaved: saved,
                  perfect: s.hearts === s.maxHearts
                });
              }
              return;
            }
          }
        } else {
          const t = s.jumpRebound ? Math.max(0, 1 - s.jumpT) : s.jumpT;
          s.playerY = fromY + (toY - fromY) * t;
        }
      }

      const targetCam = s.playerY - VH * 0.78;
      s.camY += (targetCam - s.camY) * Math.min(1, dt * 10);
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, s.flash > 0 ? "#38111b" : "#061121");
      bg.addColorStop(1, "#030712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 16, 32, 0.85)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Clip playfield
      ctx.beginPath();
      ctx.rect(1, 1, VW - 2, VH - 2);
      ctx.clip();

      ctx.save();
      ctx.translate(0, -s.camY);

      // Safe row guides + finish line
      for (let r = 0; r <= s.targetRows; r++) {
        const ly = 32 - r * ROW_GAP;
        if (ly < s.camY - 50 || ly > s.camY + VH + 50) continue;
        ctx.strokeStyle = r === s.targetRows ? "#4ade80" : "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = r === s.targetRows ? 3 : 1;
        ctx.beginPath();
        ctx.moveTo(10, ly);
        ctx.lineTo(VW - 10, ly);
        ctx.stroke();

        if (r === s.targetRows) {
          ctx.fillStyle = "rgba(74, 222, 128, 0.15)";
          ctx.fillRect(10, ly - 24, VW - 20, 24);
          ctx.fillStyle = "#86efac";
          ctx.font = "800 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🥚 LIGNE D'ARRIVÉE — NID DINO", VW * 0.5, ly - 8);
        }
      }

      // Sliding Neon Wall Pairs
      for (const w of s.walls) {
        if (w.y < s.camY - 40 || w.y > s.camY + VH + 40) continue;
        const b = getWallBounds(w);
        const h = 22;
        const yTop = w.y - h * 0.5;
        const activeTarget = w.index === s.row + 1;
        const col = w.cleared ? "#4ade80" : (activeTarget ? "#22d3ee" : "#38bdf8");

        // Left wall
        if (b.leftEdge > 6) {
          ctx.fillStyle = w.cleared ? "rgba(22, 163, 74, 0.28)" : "rgba(8, 145, 178, 0.38)";
          ctx.strokeStyle = col;
          ctx.lineWidth = activeTarget ? 2.5 : 1.8;
          ctx.fillRect(6, yTop, b.leftEdge - 6, h);
          ctx.strokeRect(6, yTop, b.leftEdge - 6, h);
        }
        // Right wall
        if (VW - 6 - b.rightEdge > 6) {
          ctx.fillStyle = w.cleared ? "rgba(22, 163, 74, 0.28)" : "rgba(8, 145, 178, 0.38)";
          ctx.strokeStyle = col;
          ctx.lineWidth = activeTarget ? 2.5 : 1.8;
          ctx.fillRect(b.rightEdge, yTop, VW - 6 - b.rightEdge, h);
          ctx.strokeRect(b.rightEdge, yTop, VW - 6 - b.rightEdge, h);
        }

        // Row label
        ctx.fillStyle = "rgba(226, 232, 240, 0.6)";
        ctx.font = "700 10px monospace";
        ctx.textAlign = "left";
        ctx.fillText("#" + w.index, 12, w.y + 4);
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      // Player Frog / Alien Jumper
      const jumpScale = s.jumping ? 1 + Math.sin(s.jumpT * Math.PI) * 0.35 : 1;
      const blink = s.invuln > 0 && Math.floor(s.time * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(s.playerX, s.playerY);
        ctx.scale(jumpScale, jumpScale);
        if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawAlienHero) {
          window.DinoAlienVisuals.drawAlienHero(ctx, 0, 0, { scale: 0.56, time: s.time });
        } else {
          ctx.fillStyle = "#4ade80";
          ctx.strokeStyle = "#dcfce7";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(13, 11);
          ctx.lineTo(-13, 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Popups
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const pp of s.popups) {
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.fillStyle = pp.col;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      ctx.restore();

      // HUD
      ctx.fillStyle = "#cffafe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🧱 Rangée " + s.row + "/" + s.targetRows, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hearts <= 1 ? "#fca5a5" : "#f472b6";
      ctx.fillText("❤️ ".repeat(Math.max(0, s.hearts)).trim() || "💔", s.W - 18, tr.hudY);
    }
  });
})();
