// Berger de Boids — Sanctuaire Dino (games/berger_boids/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const BOID_COLORS = ["#4ade80", "#38bdf8", "#a3e635", "#2dd4bf"];

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, s.W || 600);
    const H = Math.max(320, s.H || 600);
    const left = 22;
    const right = W - 22;
    const top = topY + 28;
    const bot = H - 22;
    const sancR = Math.max(58, Math.min(92, Math.min(right - left, bot - top) * 0.16));
    const sancX = right - sancR - 22;
    const sancY = (top + bot) * 0.5;
    return { topY, W, H, left, right, top, bot, sancX, sancY, sancR };
  }

  function limitVec(vx, vy, maxVal) {
    const mag = Math.hypot(vx, vy);
    if (mag > maxVal && mag > 0.0001) {
      const k = maxVal / mag;
      return [vx * k, vy * k];
    }
    return [vx, vy];
  }

  window.DinoAlienGames.register("berger_boids", {
    init(env) {
      const p = (env && env.params) || {};
      const count = Math.max(8, Math.min(25, Math.floor(Number(p.boidCount) || 15)));
      const target = Math.max(5, Math.min(count, Math.floor(Number(p.targetCount) || 12)));
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const dummy = { W, H, safeTop };
      const b = getBounds(dummy);

      const boids = [];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 45;
        boids.push({
          x: b.left + 30 + Math.random() * Math.max(60, (b.sancX - b.sancR - b.left - 60)),
          y: b.top + 30 + Math.random() * Math.max(60, b.bot - b.top - 60),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          col: BOID_COLORS[i % BOID_COLORS.length],
          inPen: false,
          phase: Math.random() * Math.PI * 2
        });
      }

      return {
        W, H, safeTop,
        boidCount: count,
        targetCount: target,
        boids,
        insideCount: 0,
        cursor: { x: b.left + (b.right - b.left) * 0.3, y: (b.top + b.bot) * 0.5, active: false },
        particles: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const b = getBounds(s);
      for (const bd of s.boids) {
        bd.x = Math.max(b.left + 12, Math.min(b.right - 12, bd.x * sx));
        bd.y = Math.max(b.top + 12, Math.min(b.bot - 12, bd.y * sy));
      }
      s.cursor.x = Math.max(b.left, Math.min(b.right, s.cursor.x * sx));
      s.cursor.y = Math.max(b.top, Math.min(b.bot, s.cursor.y * sy));
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      const b = getBounds(s);

      // Contrôle pointeur + clavier
      if (input.down || Math.hypot(input.dx, input.dy) > 0.5) {
        s.cursor.x = Math.max(b.left, Math.min(b.right, input.x));
        s.cursor.y = Math.max(b.top, Math.min(b.bot, input.y));
      }
      let kx = 0, ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.cursor.x = Math.max(b.left, Math.min(b.right, s.cursor.x + (kx / m) * 280 * dt));
        s.cursor.y = Math.max(b.top, Math.min(b.bot, s.cursor.y + (ky / m) * 280 * dt));
      }
      s.cursor.active = Boolean(input.down || (input.keys && input.keys.action));

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const repelR = s.cursor.active ? 130 : 90;
      const repelStrength = s.cursor.active ? 460 : 185;
      let inside = 0;

      for (let i = 0; i < s.boids.length; i++) {
        const me = s.boids[i];
        let sepX = 0, sepY = 0;
        let aliX = 0, aliY = 0, aliN = 0;
        let cohX = 0, cohY = 0, cohN = 0;

        for (let j = 0; j < s.boids.length; j++) {
          if (i === j) continue;
          const ot = s.boids[j];
          const dx = ot.x - me.x;
          const dy = ot.y - me.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 32 && dist > 0.001) {
            const push = (32 - dist) / 32;
            sepX -= (dx / dist) * push;
            sepY -= (dy / dist) * push;
          }
          if (dist < 78) {
            aliX += ot.vx;
            aliY += ot.vy;
            aliN++;
          }
          if (dist < 100) {
            cohX += ot.x;
            cohY += ot.y;
            cohN++;
          }
        }

        let ax = sepX * 260;
        let ay = sepY * 260;

        if (aliN > 0) {
          ax += (aliX / aliN - me.vx) * 1.4;
          ay += (aliY / aliN - me.vy) * 1.4;
        }
        if (cohN > 0) {
          ax += ((cohX / cohN) - me.x) * 1.3;
          ay += ((cohY / cohN) - me.y) * 1.3;
        }

        // Répulsion du berger (pointeur)
        const cdx = me.x - s.cursor.x;
        const cdy = me.y - s.cursor.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist < repelR && cdist > 0.001) {
          const f = Math.pow(1 - cdist / repelR, 1.35) * repelStrength;
          ax += (cdx / cdist) * f;
          ay += (cdy / cdist) * f;
        }

        // Attraction douce si dans le sanctuaire (confort)
        const sdx = b.sancX - me.x;
        const sdy = b.sancY - me.y;
        const sdist = Math.hypot(sdx, sdy);
        const wasIn = me.inPen;
        me.inPen = sdist <= b.sancR - 6;
        if (me.inPen) {
          inside++;
          ax += sdx * 2.2 - me.vx * 0.9;
          ay += sdy * 2.2 - me.vy * 0.9;
          if (!wasIn) {
            if (api && api.addScore) api.addScore(15);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(523.25, 0.08, "sine");
            for (let k = 0; k < 5; k++) {
              const a = Math.random() * Math.PI * 2;
              s.particles.push({
                x: me.x, y: me.y,
                vx: Math.cos(a) * 55, vy: Math.sin(a) * 55,
                life: 0.4, maxLife: 0.4, col: "#4ade80"
              });
            }
          }
        }

        // Évitement doux des bords
        const margin = 36;
        if (me.x < b.left + margin) ax += (b.left + margin - me.x) * 9;
        if (me.x > b.right - margin) ax -= (me.x - (b.right - margin)) * 9;
        if (me.y < b.top + margin) ay += (b.top + margin - me.y) * 9;
        if (me.y > b.bot - margin) ay -= (me.y - (b.bot - margin)) * 9;

        me.vx += ax * dt;
        me.vy += ay * dt;

        const maxSpd = me.inPen ? 85 : 175;
        const minSpd = me.inPen ? 15 : 55;
        [me.vx, me.vy] = limitVec(me.vx, me.vy, maxSpd);
        const curSpd = Math.hypot(me.vx, me.vy);
        if (curSpd < minSpd && curSpd > 0.001) {
          me.vx = (me.vx / curSpd) * minSpd;
          me.vy = (me.vy / curSpd) * minSpd;
        }

        me.x += me.vx * dt;
        me.y += me.vy * dt;

        if (me.x < b.left + 10) { me.x = b.left + 10; me.vx = Math.abs(me.vx); }
        if (me.x > b.right - 10) { me.x = b.right - 10; me.vx = -Math.abs(me.vx); }
        if (me.y < b.top + 10) { me.y = b.top + 10; me.vy = Math.abs(me.vy); }
        if (me.y > b.bot - 10) { me.y = b.bot - 10; me.vy = -Math.abs(me.vy); }
      }

      s.insideCount = inside;
      const prog = Math.max(0, Math.min(1, inside / Math.max(1, s.targetCount)));
      if (api && api.setProgress) api.setProgress(s.done ? 1 : prog);

      if (!s.done && inside >= s.targetCount) {
        s.done = true;
        if (api && api.saveDino) api.saveDino(inside);
        if (api && api.addScore) api.addScore(140 + inside * 10);
        if (api && api.win) {
          api.win(`${inside} bébés dinos au sanctuaire !`, {
            dinosSaved: inside,
            perfect: inside >= s.boidCount - 1
          });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      const bg = ctx.createRadialGradient(b.sancX, b.sancY, 20, b.W * 0.5, b.H * 0.5, Math.max(b.W, b.H) * 0.78);
      bg.addColorStop(0, "#0b2a22");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, b.W, b.H);

      // Cadre d'arène
      ctx.strokeStyle = "rgba(74, 222, 128, 0.3)";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.left, b.top, b.right - b.left, b.bot - b.top);

      // Sanctuaire lumineux
      const pulse = 1 + Math.sin(s.time * 3.5) * 0.04;
      ctx.save();
      ctx.fillStyle = "rgba(74, 222, 128, 0.14)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.sancX, b.sancY, b.sancR * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(167, 243, 208, 0.45)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(b.sancX, b.sancY, b.sancR * 0.72, s.time * 0.4, s.time * 0.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#bbf7d0";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SANCTUAIRE", b.sancX, b.sancY - b.sancR - 10);
      ctx.restore();

      // Aura de répulsion du curseur
      const auraR = s.cursor.active ? 115 : 70;
      ctx.save();
      ctx.strokeStyle = s.cursor.active ? "#38bdf8" : "rgba(56, 189, 248, 0.5)";
      ctx.fillStyle = s.cursor.active ? "rgba(56, 189, 248, 0.14)" : "rgba(56, 189, 248, 0.05)";
      ctx.lineWidth = s.cursor.active ? 2.8 : 1.6;
      ctx.beginPath();
      ctx.arc(s.cursor.x, s.cursor.y, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.cursor.x, s.cursor.y, { scale: 0.5, time: s.time });
      }
      ctx.restore();

      // Boids (bébés dinos)
      for (const bd of s.boids) {
        const ang = Math.atan2(bd.vy, bd.vx);
        ctx.save();
        ctx.translate(bd.x, bd.y);
        ctx.rotate(ang);
        ctx.fillStyle = bd.inPen ? "#fde047" : bd.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-9, -7);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(4, -2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // HUD
      ctx.fillStyle = "#dcfce7";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`🐣 Dans l'enclos : ${s.insideCount}/${s.targetCount}`, b.left, b.topY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
      ctx.fillText(s.cursor.active ? "⚡ Répulsion forte" : "Maintiens pour pousser fort", b.right, b.topY + 12);
    }
  });
})();
