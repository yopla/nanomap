// Anneaux de Landolt — Œufs en Orbite (games/anneaux_landolt/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 560;
  const VH = 440;
  const OUTER_R = 52;
  const INNER_R = 31;
  const GAP_HALF = (31 * Math.PI) / 180;
  const EGG_COLORS = ["#38d6ff", "#4ade80", "#facc15", "#f472b6", "#c084fc"];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 14);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawnRing(s) {
    const margin = OUTER_R + 18;
    let rx = margin + Math.random() * (VW - margin * 2);
    let ry = margin + Math.random() * (VH - margin * 2);
    for (let t = 0; t < 16; t++) {
      const candX = margin + Math.random() * (VW - margin * 2);
      const candY = margin + Math.random() * (VH - margin * 2);
      const farPlayer = Math.hypot(candX - s.player.x, candY - s.player.y) > OUTER_R + 58;
      const farOther = s.rings.every((r) => !r.alive || Math.hypot(candX - r.x, candY - r.y) > OUTER_R * 2 + 12);
      if (farPlayer && farOther) {
        rx = candX;
        ry = candY;
        break;
      }
    }
    const ang = Math.random() * Math.PI * 2;
    const spd = 48 + Math.random() * 34;
    s.ringSeq += 1;
    s.rings.push({
      x: rx,
      y: ry,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      rot: Math.random() * Math.PI * 2,
      va: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.55),
      outerR: OUTER_R,
      innerR: INNER_R,
      color: EGG_COLORS[s.ringSeq % EGG_COLORS.length],
      alive: true,
      alpha: 1,
      scale: 1
    });
  }

  function addBurst(s, x, y, color, count, speedMax) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * (speedMax || 130);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        r: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  function playBeep(api, freq, dur) {
    if (!api || !api.audio) return;
    if (api.audio.playNote) api.audio.playNote(freq, dur || 0.12, "triangle");
    else if (api.audio.beep) api.audio.beep(freq, dur || 0.12);
  }

  window.DinoAlienGames.register("anneaux_landolt", {
    init(env) {
      const p = (env && env.params) || {};
      const targetRings = Math.max(4, Math.floor(Number(p.targetRings) || 10));
      const maxHp = Math.max(1, Math.floor(Number(p.maxHp) || 3));
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        targetRings,
        captured: 0,
        hp: maxHp,
        maxHp,
        invuln: 1.0,
        flash: 0,
        time: 0,
        ringSeq: 0,
        done: false,
        player: {
          x: VW * 0.5,
          y: VH * 0.5,
          vx: 0,
          vy: 0,
          r: 9,
          trail: []
        },
        rings: [],
        particles: [],
        waves: []
      };
      for (let i = 0; i < 3; i++) spawnRing(s);
      return s;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const tr = getTransform(s, api);
      const px = Math.max(14, Math.min(VW - 14, (input.x - tr.ox) / tr.scale));
      const py = Math.max(14, Math.min(VH - 14, (input.y - tr.oy) / tr.scale));

      // Contrôle pointeur / tactile (suivi fluide) ou clavier
      let kx = 0, ky = 0;
      if (input.keys && input.keys.left) kx -= 1;
      if (input.keys && input.keys.right) kx += 1;
      if (input.keys && input.keys.up) ky -= 1;
      if (input.keys && input.keys.down) ky += 1;

      const boost = (input.keys && input.keys.action) ? 1.28 : 1.0;
      const pl = s.player;

      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        const spd = 285 * boost;
        pl.vx = (kx / m) * spd;
        pl.vy = (ky / m) * spd;
      } else if (input.down || Math.hypot(input.dx || 0, input.dy || 0) > 0.6) {
        const dx = px - pl.x;
        const dy = py - pl.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const spd = Math.min(340 * boost, dist * 11);
          pl.vx = (dx / dist) * spd;
          pl.vy = (dy / dist) * spd;
        } else {
          pl.vx *= 0.65;
          pl.vy *= 0.65;
        }
      } else {
        const damp = Math.exp(-8 * dt);
        pl.vx *= damp;
        pl.vy *= damp;
      }

      pl.x = Math.max(pl.r + 4, Math.min(VW - pl.r - 4, pl.x + pl.vx * dt));
      pl.y = Math.max(pl.r + 4, Math.min(VH - pl.r - 4, pl.y + pl.vy * dt));

      pl.trail.push({ x: pl.x, y: pl.y });
      if (pl.trail.length > 16) pl.trail.shift();

      // Mise à jour des anneaux C de Landolt
      for (let i = s.rings.length - 1; i >= 0; i--) {
        const r = s.rings[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.rot += r.va * dt;

        const m = r.outerR + 8;
        if (r.x < m && r.vx < 0) { r.x = m; r.vx = Math.abs(r.vx); }
        if (r.x > VW - m && r.vx > 0) { r.x = VW - m; r.vx = -Math.abs(r.vx); }
        if (r.y < m && r.vy < 0) { r.y = m; r.vy = Math.abs(r.vy); }
        if (r.y > VH - m && r.vy > 0) { r.y = VH - m; r.vy = -Math.abs(r.vy); }

        if (!r.alive) {
          r.alpha -= dt * 3.2;
          r.scale += dt * 2.4;
          if (r.alpha <= 0) s.rings.splice(i, 1);
          continue;
        }

        const dx = pl.x - r.x;
        const dy = pl.y - r.y;
        const dist = Math.hypot(dx, dy);

        // Collecte de l'œuf au cœur de l'anneau
        if (dist < r.innerR - 5) {
          r.alive = false;
          s.captured += 1;
          s.invuln = Math.max(s.invuln, 0.35);
          s.waves.push({ x: r.x, y: r.y, r: 12, maxR: 78, alpha: 1, color: "#fde047" });
          addBurst(s, r.x, r.y, r.color, 14, 150);
          if (api && api.addScore) api.addScore(100);
          if (api && api.saveDino) api.saveDino(1);
          playBeep(api, 523.25 + s.captured * 35, 0.14);

          if (s.captured >= s.targetRings) {
            if (api && api.setProgress) api.setProgress(1);
            s.done = true;
            const timeBonus = Math.round(Math.max(0, (api && api.remaining) || 0) * 6);
            if (api && api.addScore) api.addScore(timeBonus + s.hp * 40);
            if (api && api.win) {
              api.win("10 œufs extraits des anneaux !", {
                dinosSaved: s.captured,
                perfect: s.hp === s.maxHp
              });
            }
            return;
          }
        } else if (dist >= r.innerR - 2 && dist <= r.outerR + 2) {
          // Collision avec l'arc solide du C
          const ang = normAngle(Math.atan2(dy, dx) - r.rot);
          if (Math.abs(ang) > GAP_HALF) {
            // Rebond doux vers l'extérieur ou l'intérieur pour éviter de rester coincé
            const nx = dist > 0.01 ? dx / dist : 1;
            const ny = dist > 0.01 ? dy / dist : 0;
            if (dist > (r.innerR + r.outerR) * 0.5) {
              pl.x = r.x + nx * (r.outerR + pl.r + 3);
              pl.y = r.y + ny * (r.outerR + pl.r + 3);
              pl.vx = nx * 160;
              pl.vy = ny * 160;
            } else {
              pl.x = r.x + nx * (r.innerR - pl.r - 3);
              pl.y = r.y + ny * (r.innerR - pl.r - 3);
              pl.vx = -nx * 140;
              pl.vy = -ny * 140;
            }
            if (s.invuln <= 0) {
              s.hp -= 1;
              s.invuln = 1.35;
              s.flash = 0.35;
              s.waves.push({ x: pl.x, y: pl.y, r: 8, maxR: 54, alpha: 1, color: "#f87171" });
              addBurst(s, pl.x, pl.y, "#f87171", 14, 160);
              playBeep(api, 165, 0.2);
              if (s.hp <= 0) {
                if (api && api.setProgress) api.setProgress(s.captured / s.targetRings);
                s.done = true;
                if (api && api.fail) {
                  api.fail("Bouclier alien détruit sur les anneaux !", { dinosSaved: s.captured });
                }
                return;
              }
            }
          }
        }
      }

      // Maintenir jusqu'à 3 anneaux actifs (ou le restant nécessaire)
      const aliveCount = s.rings.filter((r) => r.alive).length;
      const needed = s.targetRings - s.captured;
      if (aliveCount < Math.min(3, needed)) {
        spawnRing(s);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.r += (w.maxR - w.r) * Math.min(1, dt * 8);
        w.alpha -= dt * 2.4;
        if (w.alpha <= 0) s.waves.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.captured / s.targetRings));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 30, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, "#0b1a33");
      bg.addColorStop(1, "#040812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Arène cosmique
      ctx.fillStyle = "rgba(7, 13, 28, 0.86)";
      ctx.strokeStyle = s.flash > 0 ? "#f87171" : "rgba(56, 214, 255, 0.4)";
      ctx.lineWidth = 2.5;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Grille Tron subtile
      ctx.strokeStyle = "rgba(56, 214, 255, 0.07)";
      ctx.lineWidth = 1;
      for (let x = 40; x < VW; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VH); ctx.stroke();
      }
      for (let y = 40; y < VH; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke();
      }

      // Anneaux C de Landolt + Œuf au centre
      for (const r of s.rings) {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.scale(r.scale, r.scale);
        ctx.globalAlpha = Math.max(0, r.alpha);

        // Halo interne + œuf dino
        ctx.fillStyle = "rgba(253, 224, 71, 0.12)";
        ctx.beginPath();
        ctx.arc(0, 0, r.innerR - 4, 0, Math.PI * 2);
        ctx.fill();

        if (r.alive) {
          ctx.fillStyle = r.color;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 1, 9, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.beginPath();
          ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Arc C de Landolt rotatif
        ctx.rotate(r.rot);
        ctx.beginPath();
        ctx.arc(0, 0, r.outerR, GAP_HALF, Math.PI * 2 - GAP_HALF, false);
        ctx.arc(0, 0, r.innerR, Math.PI * 2 - GAP_HALF, GAP_HALF, true);
        ctx.closePath();
        ctx.fillStyle = "rgba(226, 241, 255, 0.88)";
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Repères lumineux sur les bords de la fente
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#4ade80";
        const midR = (r.innerR + r.outerR) * 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(GAP_HALF) * midR, Math.sin(GAP_HALF) * midR, 3.5, 0, Math.PI * 2);
        ctx.arc(Math.cos(-GAP_HALF) * midR, Math.sin(-GAP_HALF) * midR, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Ondes & Particules
      for (const w of s.waves) {
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Traînée comète du joueur
      const pl = s.player;
      for (let i = 0; i < pl.trail.length; i++) {
        const t = pl.trail[i];
        const ratio = (i + 1) / pl.trail.length;
        ctx.fillStyle = s.invuln > 0 ? "rgba(250, 204, 21, 0.35)" : "rgba(56, 214, 255, 0.45)";
        ctx.globalAlpha = ratio * 0.7;
        ctx.beginPath();
        ctx.arc(t.x, t.y, pl.r * ratio, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Vaisseau / Comète alien
      const blink = s.invuln > 0 && Math.floor(s.time * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.fillStyle = "#38d6ff";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#38d6ff";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawAlienHero) {
          window.DinoAlienVisuals.drawAlienHero(ctx, pl.x, pl.y - 2, { scale: 0.42, time: s.time });
        }
      }

      if (s.flash > 0) {
        ctx.fillStyle = "rgba(248, 113, 113, " + (s.flash * 0.45).toFixed(3) + ")";
        ctx.fillRect(0, 0, VW, VH);
      }

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`🥚 Œufs ${s.captured}/${s.targetRings}`, 18, tr.hudY);

      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fca5a5" : "#4ade80";
      let hearts = "";
      for (let i = 0; i < s.maxHp; i++) hearts += i < s.hp ? "❤️" : "🖤";
      ctx.fillText(`PV ${hearts}`, s.W - 18, tr.hudY);
    }
  });
})();
