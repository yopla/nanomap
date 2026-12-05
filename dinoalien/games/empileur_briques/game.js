// Empileur Néon — Tour 15 (games/empileur_briques/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 400;
  const VH = 480;
  const BRICK_H = 24;
  const PALETTE = ["#f59e0b", "#fb7185", "#c084fc", "#38bdf8", "#2dd4bf", "#4ade80", "#facc15"];
  const NOTES = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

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

  function makeActiveBrick(floorIdx, w, baseSpeed) {
    const fromLeft = floorIdx % 2 === 1;
    const speed = Math.min(340, baseSpeed + floorIdx * 10.5);
    return {
      x: fromLeft ? 18 : VW - 18 - w,
      y: VH - 54 - floorIdx * BRICK_H,
      w,
      h: BRICK_H,
      vx: fromLeft ? speed : -speed,
      col: PALETTE[floorIdx % PALETTE.length]
    };
  }

  function spawnSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        life: 0.48,
        maxLife: 0.48,
        col
      });
    }
  }

  window.DinoAlienGames.register("empileur_briques", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetFloors = Math.max(6, Math.floor(Number(p.targetFloors) || 15));
      const baseSpeed = Math.max(100, Number(p.baseSpeed) || 175);

      const base = { x: (VW - 184) * 0.5, y: VH - 54, w: 184, h: BRICK_H, col: PALETTE[0] };
      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        stack: [base],
        active: makeActiveBrick(1, base.w, baseSpeed),
        debris: [],
        particles: [],
        camY: 0,
        floor: 0,
        targetFloors,
        baseSpeed,
        combo: 0,
        perfectCount: 0,
        bannerText: "",
        bannerTimer: 0,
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
      s.bannerTimer = Math.max(0, s.bannerTimer - dt);

      // Caméra suit la hauteur de la tour
      const targetCam = Math.max(0, (s.stack.length - 6) * BRICK_H);
      s.camY += (targetCam - s.camY) * Math.min(1, dt * 7);

      // Glissement horizontal brique active
      if (s.active) {
        s.active.x += s.active.vx * dt;
        if (s.active.x <= 14) {
          s.active.x = 14;
          s.active.vx = Math.abs(s.active.vx);
        } else if (s.active.x + s.active.w >= VW - 14) {
          s.active.x = VW - 14 - s.active.w;
          s.active.vx = -Math.abs(s.active.vx);
        }
      }

      const dropPressed = Boolean(
        input.justDown ||
        (input.justKeys && (input.justKeys.action || input.justKeys.down))
      );

      if (dropPressed && s.active) {
        const top = s.stack[s.stack.length - 1];
        const act = s.active;
        const delta = act.x - top.x;
        const overlapL = Math.max(act.x, top.x);
        const overlapR = Math.min(act.x + act.w, top.x + top.w);
        const overlapW = overlapR - overlapL;

        if (overlapW <= 2) {
          // Zéro recouvrement -> défaite
          s.debris.push({
            x: act.x, y: act.y, w: act.w, h: act.h,
            vx: act.vx * 0.25, vy: 60, rot: 0, vrot: 2.8, col: act.col
          });
          s.active = null;
          s.done = true;
          spawnSparks(s, act.x + act.w * 0.5, act.y + act.h * 0.5, "#ef4444", 16);
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (api && api.fail) {
            api.fail("Brique hors de la tour !", { floor: s.floor, dinosSaved: s.dinosSaved });
          }
          return;
        }

        let placedX = overlapL;
        let placedW = overlapW;
        if (Math.abs(delta) <= 6) {
          // Alignement parfait
          placedX = top.x;
          placedW = top.w;
          s.combo += 1;
          s.perfectCount += 1;
          s.bannerText = s.combo > 1 ? `✨ PARFAIT x${s.combo} !` : "✨ PARFAIT !";
          s.bannerTimer = 0.85;
          spawnSparks(s, placedX + placedW * 0.5, act.y, "#fde047", 14);
          if (api && api.addScore) api.addScore(45 + s.combo * 10);
        } else {
          // Tranchage du débordement
          s.combo = 0;
          const cutW = act.w - overlapW;
          const cutX = act.x < top.x ? act.x : overlapR;
          s.debris.push({
            x: cutX,
            y: act.y,
            w: cutW,
            h: act.h,
            vx: act.x < top.x ? -55 : 55,
            vy: -30,
            rot: 0,
            vrot: act.x < top.x ? -3.2 : 3.2,
            col: act.col
          });
          spawnSparks(s, cutX + cutW * 0.5, act.y + act.h * 0.5, act.col, 10);
          if (api && api.addScore) api.addScore(25);
        }

        s.stack.push({ x: placedX, y: act.y, w: placedW, h: BRICK_H, col: act.col });
        s.floor += 1;
        if (s.floor % 5 === 0) {
          s.dinosSaved += 1;
          if (api && api.saveDino) api.saveDino(1);
        }
        if (api && api.audio && api.audio.playNote) {
          api.audio.playNote(NOTES[s.floor % NOTES.length], 0.12, "triangle");
        }

        if (s.floor >= s.targetFloors) {
          s.active = null;
          s.done = true;
          if (api && api.setProgress) api.setProgress(1);
          if (api && api.addScore) api.addScore(180);
          if (api && api.audio && api.audio.playWin) api.audio.playWin();
          if (api && api.win) {
            api.win("Tour de 15 étages achevée !", {
              dinosSaved: s.dinosSaved,
              perfect: s.perfectCount >= 5,
              stars: s.perfectCount >= 6 ? 10 : 8
            });
          }
          return;
        }

        s.active = makeActiveBrick(s.floor + 1, placedW, s.baseSpeed);
      }

      // Débris qui tombent
      for (let i = s.debris.length - 1; i >= 0; i--) {
        const d = s.debris[i];
        d.vy += 680 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vrot * dt;
        if (d.y > VH + s.camY + 80) s.debris.splice(i, 1);
      }

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.vy += 260 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.floor / s.targetFloors)));
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#170e29");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      ctx.clip();

      ctx.fillStyle = "rgba(10, 14, 30, 0.88)";
      ctx.fillRect(0, 0, VW, VH);

      // Lignes d'étages
      ctx.strokeStyle = "rgba(245, 158, 11, 0.1)";
      ctx.lineWidth = 1;
      for (let y = (s.camY % BRICK_H); y < VH; y += BRICK_H) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(VW, y);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(0, s.camY);

      // Pile
      for (const b of s.stack) {
        ctx.fillStyle = b.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(b.x + 2, b.y + 2, Math.max(0, b.w - 4), 4);
      }

      // Brique active
      if (s.active) {
        const b = s.active;
        ctx.fillStyle = b.col;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      // Débris tranchés
      for (const d of s.debris) {
        ctx.save();
        ctx.translate(d.x + d.w * 0.5, d.y + d.h * 0.5);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.strokeRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.restore();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      if (s.bannerTimer > 0 && s.bannerText) {
        ctx.fillStyle = "#fde047";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.bannerText, VW * 0.5, 52);
      }

      ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      ctx.fillStyle = "#fef3c7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🧱 Étages ${s.floor}/${s.targetFloors}`, 18, lay.hudY);
      ctx.textAlign = "right";
      const wNow = s.active ? Math.round(s.active.w) : 0;
      ctx.fillStyle = wNow < 50 ? "#fca5a5" : "#fcd34d";
      ctx.fillText(s.combo >= 2 ? `🔥 Combo x${s.combo}` : `Largeur ${wNow}px`, s.W - 18, lay.hudY);
    }
  });
})();
