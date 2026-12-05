// Œil de la Tornade — Vortex 3D (games/oeil_tornade/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getArkRect(W, safeTop) {
    const w = Math.min(240, Math.max(150, W * 0.42));
    const h = 38;
    return { x: W * 0.5, y: safeTop + 34, w, h };
  }

  function funnelCenterX(s, y) {
    const top = getSafeTop(s);
    const span = Math.max(120, s.H - top);
    const norm = Math.max(0, Math.min(1, (y - top) / span));
    const sway = Math.sin(s.time * 2.4 + norm * 3.4) * (20 * (1 - norm));
    return s.W * 0.5 + (s.eye.x - s.W * 0.5) * Math.pow(norm, 0.72) + sway;
  }

  function funnelRadius(s, y) {
    const top = getSafeTop(s);
    const span = Math.max(120, s.H - top);
    const norm = Math.max(0, Math.min(1, 1 - (y - top) / span));
    const base = Math.min(s.W, s.H) * 0.2;
    return 22 + norm * norm * Math.max(70, base);
  }

  function spawnEntity(W, H, safeTop, isBomb) {
    const minY = Math.max(safeTop + 140, H * 0.55);
    const maxY = Math.max(minY + 30, H - 38);
    return {
      x: 36 + Math.random() * Math.max(60, W - 72),
      y: minY + Math.random() * (maxY - minY),
      vx: (Math.random() - 0.5) * 36,
      vy: 0,
      ang: Math.random() * Math.PI * 2,
      bomb: Boolean(isBomb),
      r: isBomb ? 15 : 16
    };
  }

  window.DinoAlienGames.register("oeil_tornade", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const targetDinos = Math.max(4, Math.floor(Number(p.targetDinos) || 10));
      const bombCount = Math.max(2, Math.floor(Number(p.bombCount) || 3));
      const items = [];
      for (let i = 0; i < 5; i++) items.push(spawnEntity(W, H, safeTop, false));
      for (let i = 0; i < bombCount; i++) items.push(spawnEntity(W, H, safeTop, true));
      return {
        W,
        H,
        safeTop,
        eye: { x: W * 0.5, y: Math.max(safeTop + 160, H * 0.7), tx: W * 0.5, ty: Math.max(safeTop + 160, H * 0.7) },
        items,
        ripples: [],
        rings: Array.from({ length: 16 }, (_, i) => ({ phase: i / 16 })),
        dinosSaved: 0,
        targetDinos,
        lives: maxLives,
        maxLives,
        bombCount,
        score: 0,
        spawnCd: 0.4,
        flashT: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = getSafeTop(s);
      s.W = W;
      s.H = H;
      s.eye.x = Math.max(28, Math.min(W - 28, s.eye.x * sx));
      s.eye.y = Math.max(top + 70, Math.min(H - 28, s.eye.y * sy));
      s.eye.tx = Math.max(28, Math.min(W - 28, s.eye.tx * sx));
      s.eye.ty = Math.max(top + 70, Math.min(H - 28, s.eye.ty * sy));
      for (const it of s.items) {
        it.x = Math.max(24, Math.min(W - 24, it.x * sx));
        it.y = Math.max(top + 80, Math.min(H - 28, it.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);
      const top = getSafeTop(s);
      const ark = getArkRect(s.W, top);

      // Contrôle tactile/souris + clavier
      if (input.down || input.justDown) {
        s.eye.tx = Math.max(28, Math.min(s.W - 28, input.x));
        s.eye.ty = Math.max(top + 72, Math.min(s.H - 28, input.y));
      }
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx || ky) {
        s.eye.tx = Math.max(28, Math.min(s.W - 28, s.eye.tx + kx * 340 * dt));
        s.eye.ty = Math.max(top + 72, Math.min(s.H - 28, s.eye.ty + ky * 340 * dt));
      }

      const follow = Math.min(1, 12 * dt);
      s.eye.x += (s.eye.tx - s.eye.x) * follow;
      s.eye.y += (s.eye.ty - s.eye.y) * follow;

      const boost = (input.down || input.keys.action) ? 1.38 : 1.0;

      for (const r of s.rings) {
        r.phase = (r.phase + dt * 0.55 * boost) % 1;
      }

      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        const cx = funnelCenterX(s, it.y);
        const rad = funnelRadius(s, it.y);
        const dx = it.x - cx;
        const absDx = Math.abs(dx);
        const dyEye = Math.abs(it.y - s.eye.y);

        if (absDx < rad * 0.85 + 34 && (it.y <= s.eye.y + 70 || dyEye < 140)) {
          // Aspiration orbitale + montée vers l'arche
          it.ang += (it.bomb ? 6.5 : 8.5) * boost * dt;
          const orbitX = cx + Math.sin(it.ang) * Math.min(34, rad * 0.42);
          it.vx += (orbitX - it.x) * 7.2 * dt;
          it.vy -= (it.bomb ? 185 : 275) * boost * dt;
        } else {
          // Gravité douce vers le bas + légère dérive
          it.vy += 125 * dt;
          it.vx += Math.sin(s.time * 2 + it.ang) * 14 * dt;
        }

        it.vx *= Math.pow(0.2, dt);
        it.vy *= Math.pow(0.28, dt);
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (it.x < 22) { it.x = 22; it.vx = Math.abs(it.vx) * 0.6; }
        if (it.x > s.W - 22) { it.x = s.W - 22; it.vx = -Math.abs(it.vx) * 0.6; }
        if (it.y > s.H - 26) { it.y = s.H - 26; it.vy = -Math.abs(it.vy) * 0.3; }

        // Arrivée dans l'arche de sauvetage sous safeTop
        if (it.y <= ark.y + ark.h && it.y >= top + 4 && Math.abs(it.x - ark.x) <= ark.w * 0.52) {
          s.items.splice(i, 1);
          if (!it.bomb) {
            s.dinosSaved += 1;
            const pts = 35;
            s.score += pts;
            api.addScore(pts);
            api.saveDino(1);
            api.audio.playCoin();
            s.ripples.push({ x: it.x, y: ark.y + ark.h * 0.5, r: 10, life: 1, col: "#4ade80" });
            api.setProgress(s.dinosSaved / s.targetDinos);
            if (s.dinosSaved >= s.targetDinos) {
              const bonus = Math.round((api.remaining || 0) * 3);
              s.score += bonus;
              api.addScore(bonus);
              api.win("Tous les dinos hissés dans l'arche !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
              return;
            }
          } else {
            s.lives -= 1;
            s.flashT = 0.45;
            api.audio.playBoom();
            s.ripples.push({ x: it.x, y: ark.y + ark.h * 0.5, r: 14, life: 1, col: "#f87171" });
            if (s.lives <= 0) {
              api.fail("Arche détruite par les bombes volcaniques !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
          }
        } else if (it.y < top + 12) {
          it.y = top + 12;
          it.vy = Math.abs(it.vy) * 0.5;
        }
      }

      s.spawnCd -= dt;
      if (s.spawnCd <= 0) {
        s.spawnCd = 0.7;
        const dinosActive = s.items.filter((x) => !x.bomb).length;
        const bombsActive = s.items.filter((x) => x.bomb).length;
        if (dinosActive < 5) s.items.push(spawnEntity(s.W, s.H, top, false));
        if (bombsActive < s.bombCount) s.items.push(spawnEntity(s.W, s.H, top, true));
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].r += 80 * dt;
        s.ripples[i].life -= 2.2 * dt;
        if (s.ripples[i].life <= 0) s.ripples.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const ark = getArkRect(s.W, top);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#051126");
      g.addColorStop(0.65, "#0d213f");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.55})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // Arche de sauvetage en haut sous safeTop
      ctx.save();
      ctx.fillStyle = "rgba(52, 211, 153, 0.2)";
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ark.x - ark.w * 0.5, ark.y, ark.w, ark.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ecfdf5";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🛸 ARCHE DE SAUVETAGE", ark.x, ark.y + ark.h * 0.5);
      ctx.restore();

      // Anneaux 3D articulés de la tornade
      const minY = ark.y + ark.h + 10;
      const maxY = s.H - 22;
      for (const r of s.rings) {
        const y = maxY - r.phase * (maxY - minY);
        const cx = funnelCenterX(s, y);
        const rad = funnelRadius(s, y);
        const rot = s.time * 4 + r.phase * 7;
        ctx.save();
        ctx.strokeStyle = `rgba(103, 232, 249, ${0.22 + (1 - r.phase) * 0.45})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, y, rad, Math.max(7, rad * 0.26), Math.sin(rot) * 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Réticule de l'œil du vortex + Alien héros au centre de commande
      ctx.save();
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(s.eye.x, s.eye.y, 26 + Math.sin(s.time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.eye.x, s.eye.y, { scale: 0.62, time: s.time });
      }
      ctx.restore();

      // Dinos & bombes volcaniques
      for (const it of s.items) {
        if (it.bomb) {
          ctx.save();
          ctx.fillStyle = "#dc2626";
          ctx.strokeStyle = "#fecaca";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(it.x + 5, it.y - it.r - 3, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.font = "900 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("💣", it.x, it.y + 1);
          ctx.restore();
        } else if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, it.x, it.y, { scale: 0.56, time: s.time + it.ang, mood: it.vy < -30 ? "panic" : "normal" });
        } else {
          ctx.fillStyle = "#4ade80";
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const rp of s.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // HUD sous safeTop
      const hudY = Math.round(top + 18);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🦕 " + s.dinosSaved + "/" + s.targetDinos + "   " + "❤️".repeat(Math.max(0, s.lives)), 20, hudY);
    }
  });
})();
