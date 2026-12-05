// Feuille & Pluie — Ricochets Célestes (games/feuille_pluie/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 520;
  const VH = 420;
  const MAX_ANG = 0.88;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const safeTop = getSafeTop(s, null, drawApi);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - topY - 14);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { topY, hudY, scale, ox, oy };
  }

  function spawnSplash(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI + Math.random() * Math.PI;
      const spd = 45 + Math.random() * 90;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        col
      });
    }
  }

  window.DinoAlienGames.register("feuille_pluie", {
    init(env) {
      const p = (env && env.params) || {};
      const cap = Math.max(5, Math.min(18, Math.floor(Number(p.dropsPerPot) || 10)));
      const rate = Math.max(4, Math.min(14, Number(p.spawnRate) || 8.5));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        cloudX: VW * 0.5,
        leaf: { x: VW * 0.5, y: 215, angle: 0.28, halfLen: 58 },
        dragMode: "none", // "move", "rotate", "slider"
        pots: [
          { x: 86, y: 342, w: 66, h: 42, fill: 0, cap, bloomed: false },
          { x: 260, y: 342, w: 66, h: 42, fill: 0, cap, bloomed: false },
          { x: 434, y: 342, w: 66, h: 42, fill: 0, cap, bloomed: false }
        ],
        drops: [],
        particles: [],
        spawnAcc: 0,
        spawnRate: rate,
        time: 0,
        score: 0,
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

      const tr = getTransform(s, api);
      const vx = (input.x - tr.ox) / tr.scale;
      const vy = (input.y - tr.oy) / tr.scale;

      // Contrôle pointeur : slider en bas, pointes pour incliner, ou corps pour déplacer
      if (input.justDown) {
        if (vy >= VH - 36) {
          s.dragMode = "slider";
        } else {
          const dCenter = Math.hypot(vx - s.leaf.x, vy - s.leaf.y);
          if (dCenter > 26 && dCenter < s.leaf.halfLen + 26) {
            s.dragMode = "rotate";
          } else {
            s.dragMode = "move";
          }
        }
      }
      if (input.justUp || !input.down) {
        s.dragMode = "none";
      }

      if (input.down) {
        if (s.dragMode === "slider") {
          const t = Math.max(0, Math.min(1, (vx - 90) / (VW - 180)));
          s.leaf.angle = -MAX_ANG + t * MAX_ANG * 2;
        } else if (s.dragMode === "rotate") {
          let a = Math.atan2(vy - s.leaf.y, vx - s.leaf.x);
          if (a > Math.PI * 0.5) a -= Math.PI;
          if (a < -Math.PI * 0.5) a += Math.PI;
          s.leaf.angle = Math.max(-MAX_ANG, Math.min(MAX_ANG, a));
        } else if (s.dragMode === "move") {
          s.leaf.x = Math.max(66, Math.min(VW - 66, vx));
          s.leaf.y = Math.max(115, Math.min(305, vy));
        }
      }

      // Bonus clavier
      if (input.keys.left) s.leaf.x = Math.max(66, s.leaf.x - 240 * dt);
      if (input.keys.right) s.leaf.x = Math.min(VW - 66, s.leaf.x + 240 * dt);
      if (input.keys.up) s.leaf.angle = Math.max(-MAX_ANG, s.leaf.angle - 1.7 * dt);
      if (input.keys.down) s.leaf.angle = Math.min(MAX_ANG, s.leaf.angle + 1.7 * dt);

      // Nuage mouvant en haut (reste centré entre x=185 et x=335)
      s.cloudX = VW * 0.5 + Math.sin(s.time * 0.85) * 70;
      s.spawnAcc += dt * s.spawnRate;
      while (s.spawnAcc >= 1) {
        s.spawnAcc -= 1;
        s.drops.push({
          x: s.cloudX + (Math.random() - 0.5) * 56,
          y: 66,
          vx: (Math.random() - 0.5) * 18,
          vy: 75 + Math.random() * 25,
          r: 5.5,
          bounced: false
        });
      }

      // Géométrie de la feuille
      const ca = Math.cos(s.leaf.angle);
      const sa = Math.sin(s.leaf.angle);
      const ax = s.leaf.x - ca * s.leaf.halfLen;
      const ay = s.leaf.y - sa * s.leaf.halfLen;
      const bx = s.leaf.x + ca * s.leaf.halfLen;
      const by = s.leaf.y + sa * s.leaf.halfLen;
      const abx = bx - ax;
      const aby = by - ay;
      const abLen2 = abx * abx + aby * aby || 1;

      for (let i = s.drops.length - 1; i >= 0; i--) {
        const d = s.drops[i];
        d.vy += 410 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        // Rebonds doux sur les bords latéraux
        if (d.x < 14 + d.r) { d.x = 14 + d.r; d.vx = Math.abs(d.vx) * 0.7; }
        if (d.x > VW - 14 - d.r) { d.x = VW - 14 - d.r; d.vx = -Math.abs(d.vx) * 0.7; }

        // Collision avec la feuille
        const t = Math.max(0, Math.min(1, ((d.x - ax) * abx + (d.y - ay) * aby) / abLen2));
        const cx = ax + t * abx;
        const cy = ay + t * aby;
        const dx = d.x - cx;
        const dy = d.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= d.r + 6.5) {
          let nx = dist > 0.001 ? dx / dist : -sa;
          let ny = dist > 0.001 ? dy / dist : ca;
          if (ny > 0 && d.vy > 0) {
            // Normalise vers le haut de la feuille si la goutte tombe dessus
            nx = sa;
            ny = -ca;
          }
          const vn = d.vx * nx + d.vy * ny;
          if (vn < 0) {
            d.vx = (d.vx - 2 * vn * nx) * 0.88 + nx * 85;
            d.vy = (d.vy - 2 * vn * ny) * 0.88 + ny * 85;
            d.x = cx + nx * (d.r + 8);
            d.y = cy + ny * (d.r + 8);
            d.bounced = true;
            spawnSplash(s, cx, cy, "#67e8f9", 3);
            if (api && api.audio && api.audio.playNote) {
              api.audio.playNote(580 + Math.random() * 140, 0.04, "sine");
            }
          }
        }

        // Vérification dans les 3 pots de fleurs
        let caught = false;
        for (let p = 0; p < s.pots.length; p++) {
          const pot = s.pots[p];
          if (Math.abs(d.x - pot.x) <= pot.w * 0.48 && d.y >= pot.y - 4 && d.y <= pot.y + 22) {
            caught = true;
            if (pot.fill < pot.cap) {
              pot.fill += 1;
              s.score += 12;
              if (api && api.addScore) api.addScore(12);
              spawnSplash(s, d.x, pot.y, "#38bdf8", 5);
              if (pot.fill >= pot.cap && !pot.bloomed) {
                pot.bloomed = true;
                if (api && api.saveDino) api.saveDino(1);
                if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
                spawnSplash(s, pot.x, pot.y - 16, "#4ade80", 14);
              }
            }
            break;
          }
        }
        if (caught || d.y > VH + 10) {
          s.drops.splice(i, 1);
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      let sumFrac = 0;
      let fullCount = 0;
      for (let p = 0; p < s.pots.length; p++) {
        sumFrac += Math.min(1, s.pots[p].fill / s.pots[p].cap);
        if (s.pots[p].fill >= s.pots[p].cap) fullCount++;
      }
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, sumFrac / s.pots.length));
      }

      if (fullCount === s.pots.length) {
        s.done = true;
        if (api && api.win) {
          api.win("Jardin alien arrosé !", {
            dinosSaved: s.pots.length,
            perfect: (api.remaining || 0) > 12
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#08142b");
      bg.addColorStop(1, "#04241e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 22, 36, 0.84)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Nuage pluvieux
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.cloudX - 24, 48, 20, 0, Math.PI * 2);
      ctx.arc(s.cloudX, 40, 26, 0, Math.PI * 2);
      ctx.arc(s.cloudX + 24, 48, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pots de fleurs
      for (let i = 0; i < s.pots.length; i++) {
        const pot = s.pots[i];
        const frac = Math.min(1, pot.fill / pot.cap);
        // Tige / fleur si remplissage > 0
        if (frac > 0) {
          const stemH = 10 + frac * 34;
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(pot.x, pot.y);
          ctx.lineTo(pot.x, pot.y - stemH);
          ctx.stroke();
          if (pot.bloomed) {
            ctx.fillStyle = "#f472b6";
            ctx.beginPath();
            ctx.arc(pot.x, pot.y - stemH, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(pot.x, pot.y - stemH, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Pot trapézoïdal
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = pot.bloomed ? "#4ade80" : "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pot.x - pot.w * 0.5, pot.y);
        ctx.lineTo(pot.x + pot.w * 0.5, pot.y);
        ctx.lineTo(pot.x + pot.w * 0.36, pot.y + pot.h);
        ctx.lineTo(pot.x - pot.w * 0.36, pot.y + pot.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Niveau d'eau dans le pot
        if (frac > 0) {
          const wh = pot.h * frac;
          ctx.fillStyle = "rgba(34, 211, 238, 0.72)";
          ctx.fillRect(pot.x - pot.w * 0.34, pot.y + pot.h - wh, pot.w * 0.68, wh - 2);
        }
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${Math.round(frac * 100)}%`, pot.x, pot.y + pot.h * 0.56);
      }

      // Gouttes de pluie
      for (let i = 0; i < s.drops.length; i++) {
        const d = s.drops[i];
        ctx.fillStyle = d.bounced ? "#67e8f9" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Feuille déflectrice + poignées d'inclinaison
      ctx.save();
      ctx.translate(s.leaf.x, s.leaf.y);
      ctx.rotate(s.leaf.angle);
      ctx.fillStyle = "#16a34a";
      ctx.strokeStyle = "#86efac";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s.leaf.halfLen, 0);
      ctx.quadraticCurveTo(0, -14, s.leaf.halfLen, 0);
      ctx.quadraticCurveTo(0, 14, -s.leaf.halfLen, 0);
      ctx.fill();
      ctx.stroke();
      // Nervure
      ctx.strokeStyle = "#bbf7d0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s.leaf.halfLen + 6, 0);
      ctx.lineTo(s.leaf.halfLen - 6, 0);
      ctx.stroke();
      // Poignées jaunes aux extrémités
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(-s.leaf.halfLen, 0, 6, 0, Math.PI * 2);
      ctx.arc(s.leaf.halfLen, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Particules
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      // Barre d'inclinaison en bas
      const sliderT = (s.leaf.angle + MAX_ANG) / (MAX_ANG * 2);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(90, VH - 24, VW - 180, 10);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(90, VH - 24, VW - 180, 10);
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(90 + sliderT * (VW - 180), VH - 19, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // HUD
      const fullCount = s.pots.filter((p) => p.bloomed).length;
      ctx.fillStyle = "#cffafe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🍃 Inclinaison ${Math.round((s.leaf.angle * 180) / Math.PI)}°`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#86efac";
      ctx.fillText(`🪴 Pots ${fullCount}/${s.pots.length}`, s.W - 18, tr.hudY);
    }
  });
})();
