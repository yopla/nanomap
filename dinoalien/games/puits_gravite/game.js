// Puits de Gravité — Comète Orbitale (games/puits_gravite/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 440;
  const PLAY_H = 304;
  const VH = 356;
  const GM = 2350000;
  const SOFT = 720;
  const LAUNCH_SPEED = 205;

  const LEVELS = [
    {
      launcher: { x: 46, y: 152, dx: 1, dy: 0 },
      portal: { x: 392, y: 152, r: 20 },
      obstacles: [{ x: 220, y: 152, r: 34 }]
    },
    {
      launcher: { x: 46, y: 86, dx: 1, dy: 0.06 },
      portal: { x: 392, y: 224, r: 20 },
      obstacles: [
        { x: 192, y: 88, r: 30 },
        { x: 272, y: 210, r: 28 }
      ]
    },
    {
      launcher: { x: 46, y: 230, dx: 1, dy: -0.16 },
      portal: { x: 392, y: 84, r: 20 },
      obstacles: [
        { x: 174, y: 198, r: 28 },
        { x: 258, y: 112, r: 28 },
        { x: 318, y: 218, r: 24 }
      ]
    }
  ];

  function getTransform(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const playTop = safeTop + 40;
    const W = Math.max(240, s.W || 600);
    const H = Math.max(320, s.H || 600);
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 28);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + 18 + (availH - VH * scale) * 0.5;
    return { playTop, W, H, scale, ox, oy };
  }

  function stepGravity(x, y, vx, vy, wells, dt) {
    let ax = 0, ay = 0;
    for (const w of wells) {
      const dx = w.x - x;
      const dy = w.y - y;
      const d2 = dx * dx + dy * dy + SOFT;
      const d = Math.sqrt(d2);
      const acc = GM / d2;
      ax += (dx / d) * acc;
      ay += (dy / d) * acc;
    }
    const nvx = vx + ax * dt;
    const nvy = vy + ay * dt;
    return [x + nvx * dt, y + nvy * dt, nvx, nvy];
  }

  function launchComet(s, api) {
    if (s.done) return;
    const lv = LEVELS[s.level];
    const m = Math.hypot(lv.launcher.dx, lv.launcher.dy) || 1;
    s.comet = {
      x: lv.launcher.x + (lv.launcher.dx / m) * 18,
      y: lv.launcher.y + (lv.launcher.dy / m) * 18,
      vx: (lv.launcher.dx / m) * LAUNCH_SPEED,
      vy: (lv.launcher.dy / m) * LAUNCH_SPEED,
      life: 0,
      trail: []
    };
    s.shots += 1;
    s.autoTimer = 0;
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(340, 0.1, "triangle");
    }
  }

  function spawnBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.5, maxLife: 0.5, col
      });
    }
  }

  function canPlaceAt(lv, x, y) {
    if (x < 22 || x > VW - 22 || y < 22 || y > PLAY_H - 22) return false;
    if (Math.hypot(x - lv.launcher.x, y - lv.launcher.y) < 36) return false;
    if (Math.hypot(x - lv.portal.x, y - lv.portal.y) < lv.portal.r + 22) return false;
    for (const ob of lv.obstacles) {
      if (Math.hypot(x - ob.x, y - ob.y) < ob.r + 16) return false;
    }
    return true;
  }

  window.DinoAlienGames.register("puits_gravite", {
    init(env) {
      const p = (env && env.params) || {};
      const maxWells = Math.max(1, Math.min(4, Math.floor(Number(p.maxWells) || 3)));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        level: 0,
        maxWells,
        wells: [{ x: 220, y: 80 }],
        dragIdx: -1,
        dragMoved: false,
        pressStart: null,
        comet: null,
        shots: 0,
        autoTimer: 1.5,
        particles: [],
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
      s.time += dt;

      const prog = Math.max(0, Math.min(1, s.level / LEVELS.length));
      if (api && api.setProgress) api.setProgress(s.done ? 1 : prog);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.done) return;

      const lv = LEVELS[s.level];
      const tr = getTransform(s);
      const vx = (input.x - tr.ox) / tr.scale;
      const vy = (input.y - tr.oy) / tr.scale;

      // Bouton TIRER (virtuel: centré en bas [145..295, 314..350])
      const onFireBtn = vx >= 145 && vx <= 295 && vy >= PLAY_H + 8 && vy <= VH - 4;

      if (input.justDown) {
        if (onFireBtn) {
          launchComet(s, api);
        } else {
          let hitIdx = -1;
          for (let i = 0; i < s.wells.length; i++) {
            if (Math.hypot(vx - s.wells[i].x, vy - s.wells[i].y) <= 24) {
              hitIdx = i;
              break;
            }
          }
          if (hitIdx >= 0) {
            s.dragIdx = hitIdx;
            s.dragMoved = false;
            s.pressStart = { x: vx, y: vy };
          } else if (canPlaceAt(lv, vx, vy)) {
            if (s.wells.length < s.maxWells) {
              s.wells.push({ x: vx, y: vy });
              s.dragIdx = s.wells.length - 1;
              s.dragMoved = true;
              s.pressStart = { x: vx, y: vy };
              if (api && api.audio && api.audio.playNote) api.audio.playNote(520, 0.06, "sine");
            }
          }
        }
      }

      if (input.down && s.dragIdx >= 0 && s.wells[s.dragIdx]) {
        if (s.pressStart && Math.hypot(vx - s.pressStart.x, vy - s.pressStart.y) > 6) {
          s.dragMoved = true;
        }
        const nx = Math.max(20, Math.min(VW - 20, vx));
        const ny = Math.max(20, Math.min(PLAY_H - 20, vy));
        if (canPlaceAt(lv, nx, ny)) {
          s.wells[s.dragIdx].x = nx;
          s.wells[s.dragIdx].y = ny;
        }
      }

      if (input.justUp) {
        if (s.dragIdx >= 0 && !s.dragMoved) {
          // Tap court sur un puits existant -> le retirer
          s.wells.splice(s.dragIdx, 1);
          if (api && api.audio && api.audio.playNote) api.audio.playNote(260, 0.06, "sine");
        }
        s.dragIdx = -1;
        s.pressStart = null;
      }

      if (input.justKeys && input.justKeys.action) {
        launchComet(s, api);
      }

      // Tir automatique périodique si aucune comète en vol
      if (!s.comet) {
        s.autoTimer += dt;
        if (s.autoTimer >= 2.6) {
          launchComet(s, api);
        }
      } else {
        const steps = 4;
        const subDt = dt / steps;
        for (let k = 0; k < steps; k++) {
          if (!s.comet) break;
          const c = s.comet;
          c.life += subDt;
          const [nx, ny, nvx, nvy] = stepGravity(c.x, c.y, c.vx, c.vy, s.wells, subDt);
          c.x = nx;
          c.y = ny;
          c.vx = nvx;
          c.vy = nvy;

          if (k === 0) {
            c.trail.push({ x: c.x, y: c.y });
            if (c.trail.length > 36) c.trail.shift();
          }

          // Portail atteint
          if (Math.hypot(c.x - lv.portal.x, c.y - lv.portal.y) <= lv.portal.r + 6) {
            spawnBurst(s, lv.portal.x, lv.portal.y, "#4ade80", 16);
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.addScore) api.addScore(110);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(659.25, 0.16, "sine");
            s.comet = null;
            s.level += 1;
            if (s.level >= LEVELS.length) {
              s.done = true;
              if (api && api.setProgress) api.setProgress(1);
              if (api && api.win) {
                api.win("Toutes les comètes guidées !", {
                  dinosSaved: LEVELS.length,
                  perfect: s.shots <= 7
                });
              }
              return;
            } else {
              s.wells = [];
              s.autoTimer = 1.4;
              break;
            }
          }

          // Collision obstacle, puits central, bords ou durée max
          let crashed = c.x < -16 || c.x > VW + 16 || c.y < -16 || c.y > PLAY_H + 16 || c.life > 6.0;
          if (!crashed) {
            for (const ob of lv.obstacles) {
              if (Math.hypot(c.x - ob.x, c.y - ob.y) <= ob.r + 6) {
                crashed = true;
                break;
              }
            }
          }
          if (!crashed) {
            for (const w of s.wells) {
              if (Math.hypot(c.x - w.x, c.y - w.y) <= 10) {
                crashed = true;
                break;
              }
            }
          }
          if (crashed) {
            spawnBurst(s, Math.max(8, Math.min(VW - 8, c.x)), Math.max(8, Math.min(PLAY_H - 8, c.y)), "#f87171", 10);
            s.comet = null;
            s.autoTimer = 1.6;
            break;
          }
        }
      }
    },

    draw(ctx, s) {
      const tr = getTransform(s);
      const lv = LEVELS[Math.min(s.level, LEVELS.length - 1)];
      const bg = ctx.createRadialGradient(tr.W * 0.5, tr.H * 0.5, 20, tr.W * 0.5, tr.H * 0.5, Math.max(tr.W, tr.H) * 0.78);
      bg.addColorStop(0, "#1c1038");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, tr.W, tr.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 12, 28, 0.88)";
      ctx.strokeStyle = "rgba(168, 85, 247, 0.45)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, PLAY_H);
      ctx.strokeRect(0, 0, VW, PLAY_H);

      // Prévisualisation pointillée de la trajectoire
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      const m = Math.hypot(lv.launcher.dx, lv.launcher.dy) || 1;
      let px = lv.launcher.x + (lv.launcher.dx / m) * 18;
      let py = lv.launcher.y + (lv.launcher.dy / m) * 18;
      let pvx = (lv.launcher.dx / m) * LAUNCH_SPEED;
      let pvy = (lv.launcher.dy / m) * LAUNCH_SPEED;
      ctx.moveTo(px, py);
      for (let i = 0; i < 65; i++) {
        [px, py, pvx, pvy] = stepGravity(px, py, pvx, pvy, s.wells, 0.025);
        ctx.lineTo(px, py);
        if (px < 0 || px > VW || py < 0 || py > PLAY_H) break;
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Astéroïdes obstacles
      for (const ob of lv.obstacles) {
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Portail cible
      const pPulse = 1 + Math.sin(s.time * 4) * 0.08;
      ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lv.portal.x, lv.portal.y, lv.portal.r * pPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, lv.portal.x, lv.portal.y, { scale: 0.44, time: s.time });
      }

      // Lanceur comète
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lv.launcher.x, lv.launcher.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Puits de gravité placés
      for (const w of s.wells) {
        ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 34 + Math.sin(s.time * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#9333ea";
        ctx.strokeStyle = "#f3e8ff";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Comète en vol
      if (s.comet) {
        for (let i = 0; i < s.comet.trail.length; i++) {
          const pt = s.comet.trail[i];
          const a = (i + 1) / s.comet.trail.length;
          ctx.fillStyle = `rgba(56, 189, 248, ${(a * 0.65).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2 + a * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fef08a";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.comet.x, s.comet.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Bouton TIRER
      ctx.fillStyle = "#7e22ce";
      ctx.strokeStyle = "#e9d5ff";
      ctx.lineWidth = 2.2;
      ctx.fillRect(145, PLAY_H + 10, 150, 38);
      ctx.strokeRect(145, PLAY_H + 10, 150, 38);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚀 TIRER", 220, PLAY_H + 29);

      ctx.restore();

      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`🪐 Niveau ${Math.min(LEVELS.length, s.level + 1)}/${LEVELS.length}`, 18, tr.playTop + 4);
      ctx.textAlign = "right";
      ctx.fillStyle = "#d8b4fe";
      ctx.fillText(`Puits ${s.wells.length}/${s.maxWells}`, tr.W - 18, tr.playTop + 4);
    }
  });
})();
