// Pong Téléport — Portails Warp (games/pong_memoire/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const padX = Math.max(16, Math.min(36, W * 0.04));
    const hudY = Math.round(top + 22);
    const arenaTop = top + 36;
    const arenaBottom = H - 20;
    const arenaH = Math.max(220, arenaBottom - arenaTop);
    const arenaW = Math.max(200, W - padX * 2);
    const paddleY = arenaBottom - 38;
    const paddleW = Math.max(82, Math.min(132, arenaW * 0.24));
    const paddleH = 16;
    return { top, padX, hudY, arenaTop, arenaBottom, arenaW, arenaH, paddleY, paddleW, paddleH };
  }

  function buildBricks(layout) {
    const bricks = [];
    const cols = layout.arenaW > 460 ? 7 : 5;
    const rows = 2;
    const gap = 8;
    const margin = 16;
    const bw = (layout.arenaW - margin * 2 - gap * (cols - 1)) / cols;
    const bh = 18;
    const startY = layout.arenaTop + 24;
    const colors = ["#60a5fa", "#38bdf8", "#a78bfa", "#34d399", "#fbbf24"];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: layout.padX + margin + c * (bw + gap) + bw * 0.5,
          y: startY + r * (bh + gap) + bh * 0.5,
          w: bw,
          h: bh,
          star: (r + c) % 2 === 0,
          col: colors[(r * cols + c) % colors.length]
        });
      }
    }
    return bricks;
  }

  function buildPortals(layout) {
    const cy = layout.arenaTop + layout.arenaH * 0.48;
    const span = Math.min(layout.arenaW * 0.28, 170);
    const cx = layout.padX + layout.arenaW * 0.5;
    const r = Math.max(20, Math.min(28, layout.arenaW * 0.055));
    return [
      { x: cx - span, y: cy - 22, r, col: "#60a5fa", glow: "#3b82f6" },
      { x: cx + span, y: cy + 22, r, col: "#c084fc", glow: "#a855f7" }
    ];
  }

  function addSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 170;
      s.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.42, maxLife: 0.42, col });
    }
  }

  function resetBall(s, layout) {
    s.ball.mode = "AIM";
    s.ball.aimTimer = 0.65;
    s.ball.x = s.px;
    s.ball.y = layout.paddleY - layout.paddleH * 0.5 - s.ball.r - 3;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.ball.warpCd = 0;
    s.ball.trail = [];
  }

  function launchBall(s) {
    if (s.ball.mode !== "AIM") return;
    s.ball.mode = "PLAY";
    const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
    s.ball.vx = Math.cos(angle) * s.ball.speed;
    s.ball.vy = Math.sin(angle) * s.ball.speed;
  }

  window.DinoAlienGames.register("pong_memoire", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const layout = getLayout(W, H, safeTop);
      const maxLives = Math.max(1, Math.floor(Number(p.lives) || 3));
      const baseSpeed = Math.max(220, Number(p.ballSpeed) || 315);
      const s = {
        W, H, safeTop,
        px: W * 0.5,
        lives: maxLives,
        maxLives,
        returns: 0,
        targetReturns: Math.max(5, Math.floor(Number(p.targetReturns) || 10)),
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        flashT: 0,
        bricks: buildBricks(layout),
        portals: buildPortals(layout),
        sparks: [],
        ball: {
          x: W * 0.5,
          y: layout.paddleY - 18,
          vx: 0,
          vy: 0,
          r: 10,
          speed: baseSpeed,
          baseSpeed,
          mode: "AIM",
          aimTimer: 0.65,
          warpCd: 0,
          trail: []
        }
      };
      resetBall(s, layout);
      return s;
    },
    resize(s, W, H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      s.W = W;
      s.H = H;
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      s.safeTop = safeTop;
      const layout = getLayout(W, H, safeTop);
      s.px = Math.max(layout.padX + layout.paddleW * 0.5, Math.min(W - layout.padX - layout.paddleW * 0.5, s.px * sx));
      s.portals = buildPortals(layout);
      if (s.ball.mode === "AIM") {
        s.ball.x = s.px;
        s.ball.y = layout.paddleY - layout.paddleH * 0.5 - s.ball.r - 3;
      } else {
        s.ball.x = Math.max(layout.padX + s.ball.r, Math.min(W - layout.padX - s.ball.r, s.ball.x * sx));
        s.ball.y = Math.max(layout.arenaTop + s.ball.r, Math.min(layout.paddleY - 6, s.ball.y));
      }
      if (s.bricks.length === 0) s.bricks = buildBricks(layout);
      else {
        const fresh = buildBricks(layout);
        for (let i = 0; i < s.bricks.length && i < fresh.length; i++) {
          s.bricks[i].x = fresh[i].x;
          s.bricks[i].y = fresh[i].y;
          s.bricks[i].w = fresh[i].w;
          s.bricks[i].h = fresh[i].h;
        }
      }
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);

      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      s.safeTop = safeTop;
      const layout = getLayout(s.W, s.H, safeTop);
      const minX = layout.padX + layout.paddleW * 0.5;
      const maxX = s.W - layout.padX - layout.paddleW * 0.5;

      // Mouvement tactile/souris + clavier
      if (input.down || Math.abs(input.dx) > 0.5) {
        if (input.down) {
          s.px = Math.max(minX, Math.min(maxX, input.x));
        }
      }
      const keySpd = Math.max(340, layout.arenaW * 0.85);
      if (input.keys && input.keys.left) s.px = Math.max(minX, s.px - keySpd * dt);
      if (input.keys && input.keys.right) s.px = Math.min(maxX, s.px + keySpd * dt);

      if (input.justDown || input.justRightDown || (input.justKeys && input.justKeys.action)) {
        if (s.ball.mode === "AIM") {
          launchBall(s);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }

      // Animation des 2 portails warp (légère oscillation orbitale)
      const cy = layout.arenaTop + layout.arenaH * 0.48;
      const span = Math.min(layout.arenaW * 0.27, 165);
      const cx = layout.padX + layout.arenaW * 0.5;
      s.portals[0].x = cx - span + Math.cos(s.time * 1.4) * 14;
      s.portals[0].y = cy - 22 + Math.sin(s.time * 1.8) * 16;
      s.portals[1].x = cx + span - Math.cos(s.time * 1.4) * 14;
      s.portals[1].y = cy + 22 - Math.sin(s.time * 1.8) * 16;

      if (s.ball.mode === "AIM") {
        s.ball.x = s.px;
        s.ball.y = layout.paddleY - layout.paddleH * 0.5 - s.ball.r - 3;
        s.ball.aimTimer -= dt;
        if (s.ball.aimTimer <= 0) {
          launchBall(s);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      } else {
        if (s.ball.warpCd > 0) s.ball.warpCd = Math.max(0, s.ball.warpCd - dt);
        const steps = 3;
        const sdt = dt / steps;
        for (let step = 0; step < steps; step++) {
          const prevY = s.ball.y;
          s.ball.x += s.ball.vx * sdt;
          s.ball.y += s.ball.vy * sdt;

          // Murs gauche / droit / haut
          if (s.ball.x - s.ball.r < layout.padX) {
            s.ball.x = layout.padX + s.ball.r;
            s.ball.vx = Math.abs(s.ball.vx);
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          } else if (s.ball.x + s.ball.r > s.W - layout.padX) {
            s.ball.x = s.W - layout.padX - s.ball.r;
            s.ball.vx = -Math.abs(s.ball.vx);
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }
          if (s.ball.y - s.ball.r < layout.arenaTop) {
            s.ball.y = layout.arenaTop + s.ball.r;
            s.ball.vy = Math.abs(s.ball.vy);
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }

          // Téléportation entre les 2 portails wormhole en conservant la vitesse
          if (s.ball.warpCd <= 0) {
            for (let pi = 0; pi < 2; pi++) {
              const srcP = s.portals[pi];
              const dstP = s.portals[1 - pi];
              const d = Math.hypot(s.ball.x - srcP.x, s.ball.y - srcP.y);
              if (d <= srcP.r + s.ball.r * 0.4) {
                const spd = Math.hypot(s.ball.vx, s.ball.vy) || s.ball.speed;
                const dirX = s.ball.vx / spd;
                const dirY = s.ball.vy / spd;
                addSparks(s, srcP.x, srcP.y, srcP.col, 10);
                s.ball.x = dstP.x + dirX * (dstP.r + s.ball.r + 4);
                s.ball.y = dstP.y + dirY * (dstP.r + s.ball.r + 4);
                s.ball.warpCd = 0.28;
                addSparks(s, dstP.x, dstP.y, dstP.col, 12);
                s.score += 10;
                if (api && api.addScore) api.addScore(10);
                if (api && api.audio && api.audio.playNote) api.audio.playNote(740, 0.12, "sine");
                break;
              }
            }
          }

          // Briques / étoiles bonus en haut
          for (let i = s.bricks.length - 1; i >= 0; i--) {
            const br = s.bricks[i];
            const hw = br.w * 0.5 + s.ball.r;
            const hh = br.h * 0.5 + s.ball.r;
            const dx = s.ball.x - br.x;
            const dy = s.ball.y - br.y;
            if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
              if (Math.abs(dx / hw) > Math.abs(dy / hh)) s.ball.vx *= -1;
              else s.ball.vy *= -1;
              const pts = br.star ? 30 : 20;
              s.score += pts;
              s.dinosSaved += 1;
              if (api) {
                if (api.addScore) api.addScore(pts);
                if (api.saveDino) api.saveDino(1);
                if (api.audio && api.audio.playNote) api.audio.playNote(br.star ? 880 : 620, 0.1, "triangle");
              }
              addSparks(s, br.x, br.y, br.col, 10);
              s.bricks.splice(i, 1);
              if (s.bricks.length === 0) s.bricks = buildBricks(layout);
              break;
            }
          }

          // Collision raquette
          const pTop = layout.paddleY - layout.paddleH * 0.5;
          if (
            s.ball.vy > 0 &&
            prevY + s.ball.r <= pTop + 10 &&
            s.ball.y + s.ball.r >= pTop &&
            Math.abs(s.ball.x - s.px) <= layout.paddleW * 0.5 + s.ball.r
          ) {
            const rel = Math.max(-1, Math.min(1, (s.ball.x - s.px) / (layout.paddleW * 0.5)));
            s.ball.speed = Math.min(500, s.ball.speed + 14);
            const bounceAngle = -Math.PI * 0.5 + rel * 0.92;
            s.ball.vx = Math.cos(bounceAngle) * s.ball.speed;
            s.ball.vy = Math.sin(bounceAngle) * s.ball.speed;
            s.ball.y = pTop - s.ball.r - 1;

            s.returns += 1;
            const pts = 30;
            s.score += pts;
            s.dinosSaved += 1;
            if (api) {
              if (api.addScore) api.addScore(pts);
              if (api.saveDino) api.saveDino(1);
              if (api.setProgress) api.setProgress(Math.min(1, s.returns / s.targetReturns));
              if (api.audio && api.audio.playCoin) api.audio.playCoin();
            }
            addSparks(s, s.ball.x, pTop, "#60a5fa", 10);

            if (s.returns >= s.targetReturns) {
              s.ended = true;
              const perfect = s.lives === s.maxLives;
              const bonus = s.lives * 30;
              s.score += bonus;
              if (api) {
                if (api.addScore) api.addScore(bonus);
                if (api.win) api.win("10 balles warp renvoyées !", { score: s.score, dinosSaved: s.dinosSaved, perfect });
              }
              return;
            }
          }

          // Balle perdue sous le nid dino
          if (s.ball.y - s.ball.r > layout.arenaBottom) {
            s.lives -= 1;
            s.flashT = 0.45;
            addSparks(s, s.ball.x, layout.arenaBottom - 10, "#ef4444", 16);
            if (api && api.audio && api.audio.playFail) api.audio.playFail();
            if (s.lives <= 0) {
              s.ended = true;
              if (api && api.fail) api.fail("Nid dino touché !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
            s.ball.speed = Math.max(s.ball.baseSpeed, s.ball.speed - 25);
            resetBall(s, layout);
            break;
          }
        }

        s.ball.trail.push({ x: s.ball.x, y: s.ball.y });
        if (s.ball.trail.length > 9) s.ball.trail.shift();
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
      const layout = getLayout(s.W, s.H, safeTop);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#050b1b");
      g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cadre arène
      ctx.strokeStyle = s.flashT > 0 ? "#ef4444" : "rgba(96,165,250,0.45)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(layout.padX, layout.arenaTop, layout.arenaW, layout.arenaH);

      // Ligne nid dino en bas
      ctx.strokeStyle = "rgba(52,211,153,0.45)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(layout.padX + 4, layout.arenaBottom - 12);
      ctx.lineTo(s.W - layout.padX - 4, layout.arenaBottom - 12);
      ctx.stroke();
      ctx.setLineDash([]);

      // Petits dinos du nid en bas
      if (window.DinoAlienVisuals) {
        const count = Math.max(0, s.lives);
        for (let i = 0; i < count; i++) {
          const dx = layout.padX + 26 + i * 32;
          window.DinoAlienVisuals.drawDino(ctx, dx, layout.arenaBottom - 12, { scale: 0.45, mood: s.flashT > 0 ? "panic" : "happy", time: s.time + i });
        }
      }

      // Briques et étoiles
      for (const br of s.bricks) {
        ctx.fillStyle = br.col;
        ctx.beginPath();
        ctx.roundRect(br.x - br.w * 0.5, br.y - br.h * 0.5, br.w, br.h, 5);
        ctx.fill();
        if (br.star) {
          ctx.fillStyle = "#fef08a";
          ctx.font = "bold 12px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("★", br.x, br.y + 1);
        }
      }

      // Portails wormhole
      for (let i = 0; i < s.portals.length; i++) {
        const pt = s.portals[i];
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, pt.r * 1.4);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.35, pt.col);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, pt.r * 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(s.time * (i === 0 ? 3.2 : -3.2));
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Lien subtil entre les 2 portails
      ctx.save();
      ctx.strokeStyle = "rgba(167,139,250,0.22)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(s.portals[0].x, s.portals[0].y);
      ctx.lineTo(s.portals[1].x, s.portals[1].y);
      ctx.stroke();
      ctx.restore();

      // Raquette et alien
      ctx.save();
      ctx.fillStyle = "#60a5fa";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(s.px - layout.paddleW * 0.5, layout.paddleY - layout.paddleH * 0.5, layout.paddleW, layout.paddleH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, layout.paddleY + 14, { scale: 0.48, time: s.time });
      }

      // Traînée + balle
      for (let i = 0; i < s.ball.trail.length; i++) {
        const t = s.ball.trail[i];
        ctx.fillStyle = "rgba(96,165,250," + ((i + 1) / s.ball.trail.length * 0.35).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(t.x, t.y, s.ball.r * ((i + 1) / s.ball.trail.length), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // HUD sous safeTop
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("🏓 " + s.returns + "/" + s.targetReturns + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)), layout.padX, layout.hudY);
    }
  });
})();
