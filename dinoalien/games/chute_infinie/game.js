// Chute Infinie — Puits Laser (games/chute_infinie/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 400;
  const VH = 480;
  const FLOOR_PX = 58;
  const COLORS = ["#38bdf8", "#818cf8", "#2dd4bf", "#f472b6"];

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - topY - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { safeTop, hudY, topY, scale, ox, oy };
  }

  function makePlatform(y, floorIdx, prevGapX) {
    const twoGaps = floorIdx % 3 === 1;
    const gapW = Math.max(72, 88 - Math.min(14, floorIdx * 0.25));
    const gaps = [];
    if (twoGaps) {
      const g1 = 36 + Math.random() * (VW * 0.42 - gapW - 36);
      const g2 = VW * 0.54 + Math.random() * (VW * 0.46 - gapW - 36);
      gaps.push({ x: g1, w: gapW }, { x: g2, w: gapW });
    } else {
      let gx = 24 + Math.random() * (VW - gapW - 48);
      if (Number.isFinite(prevGapX) && Math.abs(gx - prevGapX) < 55) {
        gx = prevGapX < VW * 0.5 ? Math.min(VW - gapW - 24, prevGapX + 120) : Math.max(24, prevGapX - 120);
      }
      gaps.push({ x: gx, w: gapW });
    }
    const segs = [];
    let cursor = 0;
    for (const g of gaps) {
      if (g.x > cursor + 2) segs.push({ x: cursor, w: g.x - cursor });
      cursor = g.x + g.w;
    }
    if (cursor < VW - 2) segs.push({ x: cursor, w: VW - cursor });
    return {
      y,
      h: 14,
      floorIdx,
      gaps,
      segs,
      col: COLORS[floorIdx % COLORS.length],
      passed: false
    };
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        life: 0.45,
        maxLife: 0.45,
        col
      });
    }
  }

  window.DinoAlienGames.register("chute_infinie", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetDepth = Math.max(20, Math.floor(Number(p.targetDepth) || 60));
      const baseSpeed = Math.max(70, Number(p.baseSpeed) || 108);

      const platforms = [];
      let prevGap = VW * 0.5 - 40;
      for (let i = 0; i < 8; i++) {
        const y = 175 + i * FLOOR_PX;
        const pf = makePlatform(y, i + 1, prevGap);
        prevGap = pf.gaps[0].x;
        platforms.push(pf);
      }

      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        dino: { x: VW * 0.5, y: 118, vx: 0, vy: 0, r: 14, facing: 1, onGround: false },
        platforms,
        nextFloorIdx: 9,
        prevGapX: prevGap,
        scrollPx: 0,
        depth: 0,
        targetDepth,
        baseSpeed,
        targetX: null,
        particles: [],
        flash: 0,
        dinosSaved: 0,
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;
      s.flash = Math.max(0, s.flash - dt * 2.5);

      const lay = getLayout(s, api);
      const vxPtr = Math.max(14, Math.min(VW - 14, (input.x - lay.ox) / lay.scale));

      if (input.justDown) {
        s.targetX = vxPtr;
      } else if (input.down) {
        s.targetX = vxPtr;
      }

      // Contrôle horizontal (clavier + pointeur)
      const moveSpeed = 320;
      let moveDir = 0;
      if (input.keys && input.keys.left) moveDir -= 1;
      if (input.keys && input.keys.right) moveDir += 1;

      if (moveDir !== 0) {
        s.targetX = null;
        s.dino.vx = moveDir * moveSpeed;
      } else if (s.targetX !== null) {
        const diff = s.targetX - s.dino.x;
        if (Math.abs(diff) <= 5) {
          s.dino.vx *= 0.6;
          if (!input.down) s.targetX = null;
        } else {
          s.dino.vx = Math.sign(diff) * Math.min(moveSpeed, Math.abs(diff) * 14);
        }
      } else {
        s.dino.vx *= Math.pow(0.001, dt);
      }

      if (Math.abs(s.dino.vx) > 15) {
        s.dino.facing = s.dino.vx > 0 ? 1 : -1;
      }

      // Vitesse de montée des plateformes (+ accélération si le dino descend bas)
      const rushBonus = s.dino.y > VH * 0.66 ? ((s.dino.y - VH * 0.66) / (VH * 0.34)) * 75 : 0;
      const scrollSpeed = s.baseSpeed + Math.min(68, s.depth * 1.1) + rushBonus;

      s.scrollPx += scrollSpeed * dt;
      const prevDepth = Math.floor(s.depth);
      s.depth = Math.min(s.targetDepth, s.scrollPx / FLOOR_PX);
      const newDepth = Math.floor(s.depth);
      if (newDepth > prevDepth) {
        if (api && api.addScore) api.addScore((newDepth - prevDepth) * 10);
        if (newDepth % 15 === 0) {
          s.dinosSaved += 1;
          if (api && api.saveDino) api.saveDino(1);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        }
      }

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.depth / s.targetDepth)));
      }

      // Mouvement plateformes
      for (const pf of s.platforms) {
        pf.y -= scrollSpeed * dt;
        if (!pf.passed && pf.y < s.dino.y) {
          pf.passed = true;
          spawnParticles(s, s.dino.x, pf.y, pf.col, 5);
        }
      }
      while (s.platforms.length > 0 && s.platforms[0].y < -25) {
        s.platforms.shift();
      }
      while (s.platforms.length < 9) {
        const lastY = s.platforms.length > 0 ? s.platforms[s.platforms.length - 1].y : VH;
        const pf = makePlatform(Math.max(VH + 16, lastY + FLOOR_PX), s.nextFloorIdx++, s.prevGapX);
        s.prevGapX = pf.gaps[0].x;
        s.platforms.push(pf);
      }

      // Physique dino
      const prevY = s.dino.y;
      s.dino.x += s.dino.vx * dt;
      s.dino.x = Math.max(s.dino.r + 4, Math.min(VW - s.dino.r - 4, s.dino.x));

      s.dino.vy = Math.min(540, s.dino.vy + 1080 * dt);
      s.dino.y += s.dino.vy * dt;
      s.dino.onGround = false;

      for (const pf of s.platforms) {
        const top = pf.y;
        if (prevY + s.dino.r <= top + 8 && s.dino.y + s.dino.r >= top && s.dino.vy >= 0) {
          for (const seg of pf.segs) {
            if (s.dino.x + s.dino.r * 0.55 > seg.x && s.dino.x - s.dino.r * 0.55 < seg.x + seg.w) {
              s.dino.y = top - s.dino.r;
              s.dino.vy = -scrollSpeed;
              s.dino.onGround = true;
              break;
            }
          }
        }
      }

      // Sol bas de puits (rebond/tampon air)
      if (s.dino.y + s.dino.r > VH - 10) {
        s.dino.y = VH - 10 - s.dino.r;
        s.dino.vy = 0;
      }

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // Échec : écrasé contre les pics laser en haut
      if (s.dino.y - s.dino.r <= 20) {
        s.done = true;
        s.flash = 1;
        spawnParticles(s, s.dino.x, 22, "#ef4444", 16);
        if (api && api.audio && api.audio.playFail) api.audio.playFail();
        if (api && api.fail) {
          api.fail("Écrasé contre les pics laser !", { depth: Math.floor(s.depth), dinosSaved: s.dinosSaved });
        }
        return;
      }

      // Victoire : profondeur 60 atteinte
      if (s.depth >= s.targetDepth) {
        s.done = true;
        s.dinosSaved += 1;
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(180);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Puits traversé jusqu'à 60 m !", {
            dinosSaved: s.dinosSaved,
            perfect: api.remaining > 12,
            stars: api.remaining > 14 ? 10 : 8
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#090d1e");
      bg.addColorStop(1, "#030712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      // Cadre du puits
      ctx.fillStyle = "rgba(10, 16, 36, 0.88)";
      ctx.fillRect(0, 0, VW, VH);

      // Repères de profondeur défilants
      ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
      ctx.lineWidth = 1;
      const gridOffset = s.scrollPx % FLOOR_PX;
      for (let y = FLOOR_PX - gridOffset; y < VH; y += FLOOR_PX) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(VW, y);
        ctx.stroke();
      }

      // Plateformes néon
      for (const pf of s.platforms) {
        for (const seg of pf.segs) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
          ctx.strokeStyle = pf.col;
          ctx.lineWidth = 2.4;
          ctx.fillRect(seg.x, pf.y, seg.w, pf.h);
          ctx.strokeRect(seg.x, pf.y, seg.w, pf.h);
          ctx.fillStyle = pf.col;
          ctx.fillRect(seg.x + 2, pf.y + 2, Math.max(0, seg.w - 4), 3);
        }
      }

      // Pics laser au plafond
      const pulse = 0.65 + 0.35 * Math.sin(s.time * 10);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.28 * pulse})`;
      ctx.fillRect(0, 0, VW, 26);
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x < VW; x += 20) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 10, 20);
        ctx.lineTo(x + 20, 0);
      }
      ctx.fill();
      ctx.stroke();

      // Zone d'alerte si le dino approche du plafond
      if (s.dino.y < 85) {
        const warn = (85 - s.dino.y) / 65;
        ctx.fillStyle = `rgba(239, 68, 68, ${0.22 * warn})`;
        ctx.fillRect(0, 0, VW, VH);
      }

      // Dino
      if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
        window.DinoAlienVisuals.drawDino(ctx, s.dino.x, s.dino.y, {
          scale: 0.46,
          flipX: s.dino.facing < 0,
          mood: s.dino.y < 85 ? "sad" : "happy",
          color: "#4ade80",
          time: s.time
        });
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(s.dino.x, s.dino.y, s.dino.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = s.flash > 0 ? "#ef4444" : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🪂 Profondeur ${Math.floor(s.depth)}/${s.targetDepth} m`, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.dino.y < 85 ? "#fca5a5" : "#7dd3fc";
      ctx.fillText(s.dino.y < 85 ? "⚠️ PICS PROCHES" : "⬇️ Chute libre", s.W - 18, lay.hudY);
    }
  });
})();
