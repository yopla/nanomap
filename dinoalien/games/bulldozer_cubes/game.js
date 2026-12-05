// Bulldozer Pous — Caisses Dino (games/bulldozer_cubes/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA = 512;
  const BAY = { x: 156, y: 424, w: 200, h: 78 };
  const COLORS = ["#38d6ff", "#818cf8", "#f472b6", "#34d399", "#fb923c", "#a78bfa", "#60a5fa"];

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

  function hitTest(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function pushPair(a, b) {
    if (!hitTest(a, b)) return;
    if (a.mass === Infinity && b.mass === Infinity) return;
    const acx = a.x + a.w * 0.5;
    const acy = a.y + a.h * 0.5;
    const bcx = b.x + b.w * 0.5;
    const bcy = b.y + b.h * 0.5;
    let dx = acx - bcx;
    let dy = acy - bcy;
    let d = Math.hypot(dx, dy);
    if (d < 0.001) {
      dx = Math.random() - 0.5;
      dy = Math.random() - 0.5;
      d = Math.hypot(dx, dy) || 1;
    }
    dx /= d;
    dy /= d;

    const ox = (a.w + b.w) * 0.5 - Math.abs(acx - bcx);
    const oy = (a.h + b.h) * 0.5 - Math.abs(acy - bcy);
    const sep = Math.min(ox, oy, 3.4);

    let aScale;
    let bScale;
    if (a.mass === Infinity) {
      aScale = 0;
      bScale = 1;
    } else if (b.mass === Infinity) {
      aScale = 1;
      bScale = 0;
    } else {
      aScale = b.mass / (a.mass + b.mass);
      bScale = a.mass / (a.mass + b.mass);
    }
    a.x += dx * sep * aScale;
    a.y += dy * sep * aScale;
    b.x -= dx * sep * bScale;
    b.y -= dy * sep * bScale;
  }

  function addSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 120;
      s.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, maxLife: 0.35, col });
    }
  }

  window.DinoAlienGames.register("bulldozer_cubes", {
    init(env) {
      const p = env.params || {};
      const targetCrates = Math.max(3, Math.floor(Number(p.targetCrates) || 5));
      const agents = [];

      // Dense crowd of small 12x12 debris blocks (faithful to pous.html)
      for (let i = 0; i < 56; i++) {
        agents.push({
          x: 56 + Math.random() * 388,
          y: 78 + Math.random() * 255,
          w: 12,
          h: 12,
          mass: 1,
          col: COLORS[i % COLORS.length],
          kind: "debris",
          done: false
        });
      }

      // Golden dino-egg crates embedded in the crowd
      for (let i = 0; i < targetCrates; i++) {
        agents.push({
          x: 78 + (i / Math.max(1, targetCrates - 1)) * 336 + (Math.random() - 0.5) * 16,
          y: 112 + (i % 2) * 98 + (Math.random() - 0.5) * 20,
          w: 20,
          h: 20,
          mass: 1.4,
          col: "#facc15",
          kind: "cargo",
          done: false
        });
      }

      // Two guide rails framing the green delivery bay
      agents.push({ x: 0, y: 410, w: 146, h: 20, mass: Infinity, col: "#334155", kind: "wall", done: false });
      agents.push({ x: 366, y: 410, w: 146, h: 20, mass: Infinity, col: "#334155", kind: "wall", done: false });

      const player = { x: 244, y: 26, w: 24, h: 24, vx: 0, vy: 0, mass: 3.6, col: "#38d6ff", kind: "player", done: false };
      agents.push(player);

      const robots = [
        { x: 110, y: 195, vx: 98, r: 14, minX: 46, maxX: 466 },
        { x: 400, y: 332, vx: -112, r: 14, minX: 46, maxX: 466 }
      ];

      return {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        agents,
        player,
        robots,
        sparks: [],
        acc: 0,
        delivered: 0,
        targetCrates,
        lives: 3,
        maxLives: 3,
        invuln: 0.9,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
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

      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

      // Move patrolling robots
      for (const rb of s.robots) {
        rb.x += rb.vx * dt;
        if (rb.x <= rb.minX && rb.vx < 0) {
          rb.x = rb.minX;
          rb.vx *= -1;
        } else if (rb.x >= rb.maxX && rb.vx > 0) {
          rb.x = rb.maxX;
          rb.vx *= -1;
        }
        const pcx = s.player.x + s.player.w * 0.5;
        const pcy = s.player.y + s.player.h * 0.5;
        if (s.invuln <= 0 && Math.hypot(rb.x - pcx, rb.y - pcy) < rb.r + 13) {
          s.lives -= 1;
          s.invuln = 1.4;
          addSparks(s, pcx, pcy, "#f43f5e", 14);
          // Knock player away from robot
          const ang = Math.atan2(pcy - rb.y, pcx - rb.x);
          s.player.x = Math.max(8, Math.min(ARENA - 8 - s.player.w, s.player.x + Math.cos(ang) * 28));
          s.player.y = Math.max(8, Math.min(ARENA - 8 - s.player.h, s.player.y + Math.sin(ang) * 28));
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Touché par les robots patrouilleurs !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Compute desired bulldozer velocity
      let vx = 0;
      let vy = 0;
      if (input.keys) {
        if (input.keys.left) vx -= 4.7;
        if (input.keys.right) vx += 4.7;
        if (input.keys.up) vy -= 4.7;
        if (input.keys.down) vy += 4.7;
      }
      if (vx !== 0 && vy !== 0) {
        vx *= 0.7071;
        vy *= 0.7071;
      }
      if (vx === 0 && vy === 0 && input.down) {
        const mx = (input.x - lay.ox) / lay.scale;
        const my = (input.y - lay.oy) / lay.scale;
        const dx = mx - (s.player.x + s.player.w * 0.5);
        const dy = my - (s.player.y + s.player.h * 0.5);
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const sp = Math.min(4.7, d * 0.25);
          vx = (dx / d) * sp;
          vy = (dy / d) * sp;
        }
      }

      // Fixed 60Hz sub-stepping for constraint solver
      s.acc += dt;
      const step = 1 / 60;
      while (s.acc >= step && !s.ended) {
        s.acc -= step;
        s.player.vx = vx;
        s.player.vy = vy;
        s.player.x += vx;
        s.player.y += vy;

        const n = s.agents.length;
        for (let iter = 0; iter < 8; iter++) {
          for (let i = 0; i < n; i++) {
            const a = s.agents[i];
            if (a.done) continue;
            for (let j = i + 1; j < n; j++) {
              const b = s.agents[j];
              if (b.done) continue;
              pushPair(a, b);
            }
            if (a.mass !== Infinity) {
              if (a.kind === "cargo") {
                // Keep golden crates away from corner softlocks so player can always push from behind
                a.x = Math.max(26, Math.min(ARENA - 26 - a.w, a.x));
                a.y = Math.max(26, Math.min(ARENA - 6 - a.h, a.y));
              } else {
                a.x = Math.max(4, Math.min(ARENA - 4 - a.w, a.x));
                a.y = Math.max(4, Math.min(ARENA - 4 - a.h, a.y));
              }
            }
          }
        }

        for (const a of s.agents) {
          if (a.kind === "cargo" && !a.done) {
            const cx = a.x + a.w * 0.5;
            const cy = a.y + a.h * 0.5;
            if (cx > BAY.x + 6 && cx < BAY.x + BAY.w - 6 && cy > BAY.y + 8 && cy < BAY.y + BAY.h) {
              a.done = true;
              s.delivered += 1;
              s.dinosSaved += 1;
              const pts = 55;
              s.score += pts;
              addSparks(s, cx, cy, "#4ade80", 14);
              if (api) {
                if (api.addScore) api.addScore(pts);
                if (api.saveDino) api.saveDino(1);
                if (api.setProgress) api.setProgress(Math.min(1, s.delivered / s.targetCrates));
                if (api.audio && api.audio.playCoin) api.audio.playCoin();
              }
              if (s.delivered >= s.targetCrates) {
                const bonus = 60 + s.lives * 25;
                s.score += bonus;
                if (api && api.addScore) api.addScore(bonus);
                s.ended = true;
                if (api && api.win) {
                  api.win("Toutes les caisses livrées !", {
                    score: s.score,
                    dinosSaved: s.dinosSaved,
                    perfect: s.lives === s.maxLives
                  });
                }
                return;
              }
            }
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

      ctx.fillStyle = "#080c17";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.fillStyle = "#0d1422";
      ctx.fillRect(lay.ox, lay.oy, lay.size, lay.size);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(lay.ox, lay.oy, lay.size, lay.size);

      // Delivery bay
      const bx = lay.ox + BAY.x * sc;
      const by = lay.oy + BAY.y * sc;
      const bw = BAY.w * sc;
      const bh = BAY.h * sc;
      ctx.fillStyle = "rgba(74,222,128,0.18)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = "#86efac";
      ctx.font = "900 " + Math.max(10, Math.round(12 * sc)) + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BAIE VERTE", bx + bw * 0.5, by + bh * 0.55);

      // Agents
      for (const a of s.agents) {
        if (a.done) continue;
        const ax = lay.ox + a.x * sc;
        const ay = lay.oy + a.y * sc;
        const aw = a.w * sc;
        const ah = a.h * sc;
        if (a.kind === "wall") {
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(ax, ay, aw, ah);
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2;
          ctx.strokeRect(ax, ay, aw, ah);
        } else if (a.kind === "debris") {
          ctx.fillStyle = a.col;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(ax, ay, aw, ah);
          ctx.globalAlpha = 1;
        } else if (a.kind === "cargo") {
          ctx.fillStyle = "#facc15";
          ctx.fillRect(ax, ay, aw, ah);
          ctx.strokeStyle = "#fef9c3";
          ctx.lineWidth = 2;
          ctx.strokeRect(ax, ay, aw, ah);
          // Mini egg/dino symbol on crate
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ax + aw * 0.5, ay + ah * 0.5, aw * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else if (a.kind === "player") {
          if (s.invuln <= 0 || Math.floor(s.time * 15) % 2 === 0) {
            ctx.fillStyle = "rgba(56,214,255,0.3)";
            ctx.fillRect(ax, ay, aw, ah);
            ctx.strokeStyle = "#38d6ff";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(ax, ay, aw, ah);
            if (window.DinoAlienVisuals) {
              window.DinoAlienVisuals.drawAlienHero(ctx, ax + aw * 0.5, ay + ah * 0.5, { scale: Math.max(0.3, sc * 0.52), time: s.time });
            }
          }
        }
      }

      // Patrolling robots
      for (const rb of s.robots) {
        const rx = lay.ox + rb.x * sc;
        const ry = lay.oy + rb.y * sc;
        const rr = rb.r * sc;
        ctx.fillStyle = "#e11d48";
        ctx.strokeStyle = "#fecdd3";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.fillRect(rx - rr * 0.45, ry - rr * 0.2, rr * 0.9, rr * 0.25);
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.fillRect(lay.ox + sp.x * sc - 2, lay.oy + sp.y * sc - 2, 4, 4);
        ctx.restore();
      }

      // HUD
      ctx.fillStyle = "#fef9c3";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "🚜 " + s.delivered + "/" + s.targetCrates + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)),
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
