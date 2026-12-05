// Cercle de Commandement — Drones (games/cercle_drones/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA = 512;
  const AURA_R = 128;

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - arenaTop - 16);
    const size = Math.min(availW, availH);
    const ox = (W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    return { top, hudY, ox, oy, size, scale: size / ARENA };
  }

  function spawnTarget(s) {
    const x = 52 + Math.random() * (ARENA - 104);
    const y = 52 + Math.random() * (ARENA - 104);
    const a = Math.random() * Math.PI * 2;
    const spd = 24 + Math.random() * 26;
    s.targets.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      hp: 100,
      maxHp: 100,
      charge: 0,
      maxCharge: 10.0,
      r: 16
    });
  }

  function addSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 130;
      s.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.2, maxLife: 0.55, col });
    }
  }

  window.DinoAlienGames.register("cercle_drones", {
    init(env) {
      const p = env.params || {};
      const targetCount = Math.max(5, Math.floor(Number(p.targetCount) || 12));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        cursorX: 256,
        cursorY: 256,
        drones: [
          { x: 224, y: 256, ax: 256, ay: 256, locked: null },
          { x: 288, y: 256, ax: 256, ay: 256, locked: null },
          { x: 256, y: 288, ax: 256, ay: 256, locked: null }
        ],
        targets: [],
        sparks: [],
        spawnTimer: 1.5,
        destroyed: 0,
        targetCount,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
      for (let i = 0; i < 3; i++) spawnTarget(state);
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, s.safeTop);
      const f = dt * 60;

      // Keyboard movement for command circle
      let kx = 0;
      let ky = 0;
      if (input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky) || 1;
        s.cursorX = Math.max(0, Math.min(ARENA, s.cursorX + (kx / mag) * 340 * dt));
        s.cursorY = Math.max(0, Math.min(ARENA, s.cursorY + (ky / mag) * 340 * dt));
      } else if (input.down || input.justDown || Math.abs(input.dx || 0) > 0.2 || Math.abs(input.dy || 0) > 0.2) {
        if (Number.isFinite(input.x) && Number.isFinite(input.y)) {
          s.cursorX = Math.max(0, Math.min(ARENA, (input.x - lay.ox) / lay.scale));
          s.cursorY = Math.max(0, Math.min(ARENA, (input.y - lay.oy) / lay.scale));
        }
      }

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.targets.length < 5 && s.destroyed + s.targets.length < s.targetCount) {
        spawnTarget(s);
        s.spawnTimer = 1.7;
      }

      // Move targets & charge danger countdown
      for (let i = s.targets.length - 1; i >= 0; i--) {
        const t = s.targets[i];
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (t.x < 34 || t.x > ARENA - 34) {
          t.vx *= -1;
          t.x = Math.max(34, Math.min(ARENA - 34, t.x));
        }
        if (t.y < 34 || t.y > ARENA - 34) {
          t.vy *= -1;
          t.y = Math.max(34, Math.min(ARENA - 34, t.y));
        }
        t.charge += dt;
        if (t.charge >= t.maxCharge) {
          s.lives -= 1;
          addSparks(s, t.x, t.y, "#f43f5e", 16);
          s.targets.splice(i, 1);
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Bouclier percé par les cibles !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
          if (s.targets.length === 0 && s.destroyed < s.targetCount) spawnTarget(s);
        }
      }

      // Command aura lock-on logic (faithful to att.html)
      for (let di = 0; di < s.drones.length; di++) {
        const dr = s.drones[di];
        const dCursor = Math.hypot(s.cursorX - dr.x, s.cursorY - dr.y);
        let ax = s.cursorX;
        let ay = s.cursorY;
        let lockedTarget = null;

        if (dCursor < AURA_R) {
          let bestD = AURA_R;
          for (const t of s.targets) {
            const dtC = Math.hypot(s.cursorX - t.x, s.cursorY - t.y);
            if (dtC < bestD) {
              bestD = dtC;
              lockedTarget = t;
            }
          }
          if (lockedTarget) {
            ax = lockedTarget.x;
            ay = lockedTarget.y;
          }
        }

        dr.ax = ax;
        dr.ay = ay;
        dr.locked = lockedTarget;

        let d = Math.hypot(ax - dr.x, ay - dr.y);
        if (d < 34) {
          if (lockedTarget) {
            lockedTarget.hp -= 56 * dt;
            if (Math.random() < 0.32) addSparks(s, lockedTarget.x, lockedTarget.y, "#fde047", 1);
          }
          d = 0;
        }
        const ms = Math.min(8, d) * f;
        if (ms > 0.01) {
          const ta = Math.atan2(ay - dr.y, ax - dr.x);
          dr.x += Math.cos(ta) * ms;
          dr.y += Math.sin(ta) * ms;
        }

        // Separation between drones
        for (let dj = di + 1; dj < s.drones.length; dj++) {
          const o = s.drones[dj];
          const sd = Math.hypot(dr.x - o.x, dr.y - o.y) || 1;
          if (sd < 24) {
            const push = (24 - sd) * 0.25;
            const nx = (dr.x - o.x) / sd;
            const ny = (dr.y - o.y) / sd;
            dr.x += nx * push;
            dr.y += ny * push;
            o.x -= nx * push;
            o.y -= ny * push;
          }
        }
      }

      // Check destroyed targets
      for (let i = s.targets.length - 1; i >= 0; i--) {
        if (s.targets[i].hp <= 0) {
          const t = s.targets[i];
          s.destroyed += 1;
          const pts = 40;
          s.score += pts;
          addSparks(s, t.x, t.y, "#4ade80", 14);
          s.targets.splice(i, 1);

          if (s.destroyed % 2 === 0) {
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
          }
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.setProgress) api.setProgress(Math.min(1, s.destroyed / s.targetCount));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.destroyed >= s.targetCount) {
            const bonus = 80 + s.lives * 30;
            s.score += bonus;
            if (api && api.addScore) api.addScore(bonus);
            s.ended = true;
            if (api && api.win) {
              api.win("Toutes les cibles neutralisées !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
            }
            return;
          } else if (s.targets.length < 2 && s.destroyed + s.targets.length < s.targetCount) {
            spawnTarget(s);
          }
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, safeTop);
      const sc = lay.scale;

      ctx.fillStyle = "#070c16";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.fillStyle = "#0d1422";
      ctx.fillRect(lay.ox, lay.oy, lay.size, lay.size);
      ctx.strokeStyle = "#38d6ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(lay.ox, lay.oy, lay.size, lay.size);

      ctx.save();
      ctx.beginPath();
      ctx.rect(lay.ox, lay.oy, lay.size, lay.size);
      ctx.clip();

      const anyLocked = s.drones.some((dr) => dr.locked);
      const cx = lay.ox + s.cursorX * sc;
      const cy = lay.oy + s.cursorY * sc;

      // Command aura (128px scaled)
      ctx.beginPath();
      ctx.arc(cx, cy, AURA_R * sc, 0, Math.PI * 2);
      ctx.fillStyle = anyLocked ? "rgba(253,224,71,0.09)" : "rgba(56,214,255,0.07)";
      ctx.fill();
      ctx.strokeStyle = anyLocked ? "#fde047" : "#38d6ff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Targets
      for (const t of s.targets) {
        const tx = lay.ox + t.x * sc;
        const ty = lay.oy + t.y * sc;
        const chargeRatio = Math.min(1, t.charge / t.maxCharge);

        ctx.beginPath();
        ctx.arc(tx, ty, (t.r + 7) * sc, -Math.PI / 2, -Math.PI / 2 + chargeRatio * Math.PI * 2);
        ctx.strokeStyle = chargeRatio > 0.7 ? "#f43f5e" : "#fb923c";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(tx, ty, t.r * sc, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(244,63,94,0.28)";
        ctx.fill();
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.stroke();

        const bw = 28 * sc;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(tx - bw * 0.5, ty - (t.r + 12) * sc, bw, 4 * sc);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(tx - bw * 0.5, ty - (t.r + 12) * sc, bw * Math.max(0, t.hp / t.maxHp), 4 * sc);
      }

      // Drones & beams
      for (const dr of s.drones) {
        const dx = lay.ox + dr.x * sc;
        const dy = lay.oy + dr.y * sc;
        if (dr.locked && Math.hypot(dr.locked.x - dr.x, dr.locked.y - dr.y) < 38) {
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(lay.ox + dr.locked.x * sc, lay.oy + dr.locked.y * sc);
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(dx, dy, 9 * sc, 0, Math.PI * 2);
        ctx.fillStyle = dr.locked ? "#fde047" : "#38d6ff";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.fillRect(lay.ox + sp.x * sc - 2, lay.oy + sp.y * sc - 2, 4, 4);
        ctx.restore();
      }

      // Command node / Hero
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, cx, cy, { scale: Math.max(0.28, sc * 0.45), time: s.time });
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, 6 * sc, 0, Math.PI * 2);
        ctx.strokeStyle = anyLocked ? "#fde047" : "#aef0ff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "🎯 " + s.destroyed + "/" + s.targetCount + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)),
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
