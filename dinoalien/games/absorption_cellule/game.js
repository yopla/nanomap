// Absorption Cellulaire — Mare Cosmique (games/absorption_cellule/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function makeCell(W, H, safeTop, playerR, forceEdible, fromEdge) {
    const minY = safeTop + 56;
    const maxY = Math.max(minY + 40, H - 30);
    const edible = forceEdible || Math.random() < 0.65;
    const r = edible
      ? Math.max(6, Math.min(playerR - 2.2, 6 + Math.random() * Math.max(4, playerR - 8)))
      : Math.min(54, playerR + 4 + Math.random() * 16);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = (48 + Math.random() * 68) * (edible ? 1.05 : 0.85);
    const x = fromEdge
      ? (dir > 0 ? -r - 8 : W + r + 8)
      : (30 + Math.random() * Math.max(40, W - 60));
    const y = minY + Math.random() * (maxY - minY);
    return {
      x,
      y,
      vx: dir * speed,
      vy: (Math.random() - 0.5) * 38,
      r,
      golden: edible && Math.random() < 0.35
    };
  }

  window.DinoAlienGames.register("absorption_cellule", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const startR = Number(p.startRadius) || 14;
      const targetR = Number(p.targetRadius) || 42;
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const count = Math.max(10, Math.floor(Number(p.cellCount) || 16));
      const cells = [];
      for (let i = 0; i < count; i++) {
        cells.push(makeCell(W, H, safeTop, startR, i < 9, false));
      }
      return {
        W,
        H,
        safeTop,
        player: {
          x: W * 0.5,
          y: Math.max(safeTop + 120, (safeTop + 44 + H) * 0.5),
          vx: 0,
          vy: 0,
          r: startR,
          targetVisualR: startR
        },
        startR,
        targetR,
        lives: maxLives,
        maxLives,
        invuln: 0.5,
        cells,
        pops: [],
        score: 0,
        eaten: 0,
        dinosSaved: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = getSafeTop(s);
      s.W = W;
      s.H = H;
      s.player.x = Math.max(20, Math.min(W - 20, s.player.x * sx));
      s.player.y = Math.max(top + 48, Math.min(H - 20, s.player.y * sy));
      for (const c of s.cells) {
        c.x = Math.max(0, Math.min(W, c.x * sx));
        c.y = Math.max(top + 48, Math.min(H - 16, c.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      const top = getSafeTop(s);
      const minY = top + 44;

      // Contrôle tactile/souris + clavier
      const pl = s.player;
      let ax = 0;
      let ay = 0;
      if (input.keys.left) ax -= 1;
      if (input.keys.right) ax += 1;
      if (input.keys.up) ay -= 1;
      if (input.keys.down) ay += 1;

      const turbo = (input.keys.action || input.down) ? 1.25 : 1.0;
      const maxSpd = 215 * turbo;

      if (ax !== 0 || ay !== 0) {
        const len = Math.hypot(ax, ay) || 1;
        pl.vx += (ax / len) * 680 * dt;
        pl.vy += (ay / len) * 680 * dt;
      } else if (input.down) {
        const dx = input.x - pl.x;
        const dy = input.y - pl.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          pl.vx += (dx / d) * 680 * dt;
          pl.vy += (dy / d) * 680 * dt;
        }
      }

      pl.vx *= Math.pow(0.14, dt);
      pl.vy *= Math.pow(0.14, dt);
      const curSpd = Math.hypot(pl.vx, pl.vy);
      if (curSpd > maxSpd) {
        pl.vx = (pl.vx / curSpd) * maxSpd;
        pl.vy = (pl.vy / curSpd) * maxSpd;
      }

      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;

      // Enveloppement torique sous safeTop
      if (pl.x < -pl.r) pl.x = s.W + pl.r;
      if (pl.x > s.W + pl.r) pl.x = -pl.r;
      if (pl.y < minY - pl.r) pl.y = s.H + pl.r;
      if (pl.y > s.H + pl.r) pl.y = minY - pl.r;

      if (pl.r < pl.targetVisualR) {
        pl.r = Math.min(pl.targetVisualR, pl.r + 18 * dt);
      }

      // Mise à jour des cellules et collisions
      let smallCount = 0;
      for (let i = s.cells.length - 1; i >= 0; i--) {
        const c = s.cells[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;

        if (c.x < -c.r - 12) c.x = s.W + c.r + 10;
        if (c.x > s.W + c.r + 12) c.x = -c.r - 10;
        if (c.y < minY + c.r) { c.y = minY + c.r; c.vy = Math.abs(c.vy); }
        if (c.y > s.H - c.r) { c.y = s.H - c.r; c.vy = -Math.abs(c.vy); }

        if (c.r <= pl.r) smallCount += 1;

        const d = Math.hypot(c.x - pl.x, c.y - pl.y);
        if (d < pl.r + c.r - 3) {
          if (pl.r >= c.r) {
            // Absorption !
            s.pops.push({ x: c.x, y: c.y, r: c.r, life: 1, col: c.golden ? "#fde047" : "#4ade80" });
            const gainR = c.golden ? 3.2 : 2.3;
            pl.targetVisualR = Math.min(s.targetR + 2, pl.targetVisualR + gainR);
            s.eaten += 1;
            const pts = c.golden ? 35 : 25;
            s.score += pts;
            api.addScore(pts);
            if (c.golden || s.eaten % 2 === 0) {
              s.dinosSaved += 1;
              api.saveDino(1);
            }
            api.audio.playCoin();
            s.cells.splice(i, 1);
            s.cells.push(makeCell(s.W, s.H, top, pl.targetVisualR, smallCount < 8, true));
          } else if (s.invuln <= 0) {
            // Collision avec plus gros -> -1 vie
            s.lives -= 1;
            s.invuln = 1.25;
            const nx = (pl.x - c.x) / (d || 1);
            const ny = (pl.y - c.y) / (d || 1);
            pl.vx = nx * 240;
            pl.vy = ny * 240;
            s.pops.push({ x: pl.x, y: pl.y, r: pl.r, life: 1, col: "#f87171" });
            api.audio.playBoom();
            if (s.lives <= 0) {
              api.fail("Cellule absorbée par un prédateur !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
          }
        }
      }

      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].r += 55 * dt;
        s.pops[i].life -= 2.4 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      const ratio = Math.max(0, Math.min(1, (pl.targetVisualR - s.startR) / Math.max(1, s.targetR - s.startR)));
      api.setProgress(ratio);

      if (pl.targetVisualR >= s.targetR) {
        const bonus = 100;
        s.score += bonus;
        api.addScore(bonus);
        s.dinosSaved += 2;
        api.saveDino(2);
        api.win("Méga-cellule cosmique complète !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(top + 20);
      const pl = s.player;

      const g = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.7);
      g.addColorStop(0, "#0b2239");
      g.addColorStop(1, "#040915");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Ligne limite sous safeTop
      ctx.strokeStyle = "rgba(52, 211, 153, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, top + 42);
      ctx.lineTo(s.W, top + 42);
      ctx.stroke();

      for (const pp of s.pops) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.strokeStyle = pp.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Cellules
      for (const c of s.cells) {
        const danger = c.r > pl.r;
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        if (danger) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
          ctx.strokeStyle = "#f87171";
        } else if (c.golden) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.34)";
          ctx.strokeStyle = "#fde047";
        } else {
          ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
          ctx.strokeStyle = "#34d399";
        }
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();
        if (danger) {
          ctx.fillStyle = "#fecaca";
          ctx.font = `800 ${Math.max(10, Math.min(18, Math.floor(c.r * 0.7)))}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(Math.round(c.r)), c.x, c.y);
        } else if (c.golden && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, c.x, c.y, { scale: Math.max(0.28, c.r / 38), time: s.time });
        }
        ctx.restore();
      }

      // Cellule Alien du joueur
      if (s.invuln <= 0 || Math.floor(s.time * 14) % 2 === 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
        ctx.fill();
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = 3;
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, pl.x, pl.y, { scale: Math.max(0.45, Math.min(1.1, pl.r / 32)), time: s.time });
        }
        ctx.restore();
      }

      const pct = Math.min(100, Math.round(((pl.targetVisualR - s.startR) / Math.max(1, s.targetR - s.startR)) * 100));
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🫧 " + pct + "%   " + "❤️".repeat(Math.max(0, s.lives)), 20, hudY);
    }
  });
})();
