// Tranche Météores — Lame Néon (games/tranche_meteores/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ITEM_COLORS = {
    egg: { fill: "#22d3ee", rim: "#a5f3fc", glow: "#06b6d4" },
    meteor: { fill: "#fb923c", rim: "#fed7aa", glow: "#f97316" },
    crystal: { fill: "#c084fc", rim: "#f5d0fe", glow: "#a855f7" },
    gold: { fill: "#facc15", rim: "#fef9c3", glow: "#eab308" }
  };

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, Number(s && s.W) || 600);
    const H = Math.max(topY + 180, Number(s && s.H) || 600);
    const botY = H - 24;
    return { safeTop, topY, botY, W, H, playH: Math.max(160, botY - topY) };
  }

  function segCircleHit(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) {
      return Math.hypot(cx - x1, cy - y1) <= r;
    }
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    return Math.hypot(cx - px, cy - py) <= r;
  }

  function spawnWave(s, b) {
    const count = 1 + Math.floor(Math.random() * 3);
    const gravity = Math.max(460, b.playH * 1.45);
    for (let i = 0; i < count; i++) {
      const margin = Math.min(90, b.W * 0.16);
      const x = margin + Math.random() * Math.max(40, b.W - margin * 2);
      const y = b.botY + 26;
      const targetX = b.W * 0.25 + Math.random() * (b.W * 0.5);
      const peakH = b.playH * (0.58 + Math.random() * 0.28);
      const vy = -Math.sqrt(2 * gravity * peakH);
      const flightTime = (2 * Math.abs(vy)) / gravity;
      const vx = (targetX - x) / Math.max(0.6, flightTime);

      const roll = Math.random();
      let kind = "egg";
      if (roll < 0.22) kind = "bomb";
      else if (roll < 0.33) kind = "gold";
      else if (roll < 0.58) kind = "crystal";
      else if (roll < 0.80) kind = "meteor";

      s.items.push({
        id: s.nextId++,
        kind,
        x,
        y,
        vx,
        vy,
        r: kind === "bomb" ? 23 : (kind === "gold" ? 21 : 25),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.2,
        sliced: false
      });
    }
  }

  function emitParticles(s, x, y, col, count, speedScale) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (60 + Math.random() * 190) * (speedScale || 1);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        col
      });
    }
  }

  function sliceItem(s, it, cutAngle, api) {
    if (it.sliced || s.done) return;
    it.sliced = true;

    if (it.kind === "bomb") {
      s.bombsHit += 1;
      s.combo = 0;
      s.flashTimer = 0.28;
      s.flashCol = "#ef4444";
      s.shakeTimer = 0.28;
      emitParticles(s, it.x, it.y, "#ef4444", 22, 1.35);
      emitParticles(s, it.x, it.y, "#facc15", 12, 1.0);
      if (api && api.audio && api.audio.beep) api.audio.beep(130, 0.2);
      if (s.bombsHit >= s.maxBombs) {
        s.done = true;
        api.fail("3 bombes percutées !", { slices: s.slices, score: s.score });
      }
      return;
    }

    const gain = it.kind === "gold" ? 2 : 1;
    s.slices += gain;
    if (s.comboTimer > 0) s.combo += 1;
    else s.combo = 1;
    s.comboTimer = 0.38;

    const pts = (it.kind === "gold" ? 30 : 15) + Math.min(30, (s.combo - 1) * 8);
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    if (it.kind === "egg" || it.kind === "gold") {
      s.dinosSaved += 1;
      if (api && api.saveDino) api.saveDino(1);
    }
    if (api && api.audio && api.audio.play) api.audio.play("slice");

    const palette = ITEM_COLORS[it.kind] || ITEM_COLORS.egg;
    emitParticles(s, it.x, it.y, palette.fill, 14, 1.0);
    emitParticles(s, it.x, it.y, "#ffffff", 6, 0.8);

    // Deux moitiés qui s'écartent perpendiculairement à la ligne de coupe
    const nx = -Math.sin(cutAngle);
    const ny = Math.cos(cutAngle);
    for (const side of [-1, 1]) {
      s.halves.push({
        kind: it.kind,
        x: it.x + nx * side * 4,
        y: it.y + ny * side * 4,
        vx: it.vx * 0.65 + nx * side * (95 + Math.random() * 45),
        vy: it.vy * 0.65 + ny * side * (70 + Math.random() * 35) - 35,
        r: it.r,
        rot: cutAngle,
        vrot: side * (3.5 + Math.random() * 2.5),
        side,
        life: 0.95,
        maxLife: 0.95
      });
    }

    s.slashes.push({
      x: it.x,
      y: it.y,
      ang: cutAngle,
      len: it.r * 2.6,
      life: 0.22,
      maxLife: 0.22,
      col: palette.rim
    });

    if (s.combo >= 3) {
      s.popups.push({
        x: it.x,
        y: it.y - 18,
        text: `COMBO x${s.combo}!`,
        life: 0.65,
        maxLife: 0.65,
        col: "#facc15"
      });
    }

    if (s.slices >= s.targetSlices && !s.done) {
      s.done = true;
      api.setProgress(1);
      api.addScore(100 + (s.maxBombs - s.bombsHit) * 25);
      api.win("Météores tranchés !", {
        dinosSaved: s.dinosSaved,
        perfect: s.bombsHit === 0
      });
    }
  }

  window.DinoAlienGames.register("tranche_meteores", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const state = {
        W,
        H,
        safeTop,
        targetSlices: Math.max(8, Math.floor(Number(p.targetSlices) || 20)),
        maxBombs: Math.max(1, Math.floor(Number(p.maxBombs) || 3)),
        spawnInterval: Math.max(0.55, Number(p.spawnInterval) || 1.05),
        slices: 0,
        bombsHit: 0,
        score: 0,
        dinosSaved: 0,
        combo: 0,
        comboTimer: 0,
        spawnTimer: 0.25,
        nextId: 1,
        items: [],
        halves: [],
        particles: [],
        trail: [],
        slashes: [],
        popups: [],
        cursor: { x: W * 0.5, y: H * 0.55, prevX: W * 0.5, prevY: H * 0.55 },
        flashTimer: 0,
        flashCol: "#ef4444",
        shakeTimer: 0,
        time: 0,
        done: false
      };
      return state;
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      for (const it of s.items) {
        it.x = Math.max(24, Math.min(W - 24, it.x * sx));
        it.y = Math.max(120, Math.min(H + 40, it.y * sy));
      }
      for (const hf of s.halves) {
        hf.x *= sx;
        hf.y *= sy;
      }
      s.cursor.x = Math.max(20, Math.min(W - 20, s.cursor.x * sx));
      s.cursor.y = Math.max(120, Math.min(H - 20, s.cursor.y * sy));
      s.cursor.prevX = s.cursor.x;
      s.cursor.prevY = s.cursor.y;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.comboTimer > 0) s.comboTimer = Math.max(0, s.comboTimer - dt);
      if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - dt);
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);

      const b = getBounds(s);
      const gravity = Math.max(460, b.playH * 1.45);

      // Spawner de vagues
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnWave(s, b);
        const speedUp = Math.min(0.32, (s.slices / s.targetSlices) * 0.25);
        s.spawnTimer = Math.max(0.55, s.spawnInterval - speedUp + Math.random() * 0.25);
      }

      // Entrée pointeur & clavier
      let slashing = false;
      let x0 = s.cursor.x;
      let y0 = s.cursor.y;
      let x1 = x0;
      let y1 = y0;

      if (input.down || input.justDown) {
        x0 = input.justDown ? input.x : (input.x - (input.dx || 0));
        y0 = input.justDown ? input.y : (input.y - (input.dy || 0));
        x1 = input.x;
        y1 = input.y;
        s.cursor.x = x1;
        s.cursor.y = y1;
        if (Math.hypot(x1 - x0, y1 - y0) > 2 || input.justDown) {
          slashing = true;
        }
      } else {
        let kx = 0;
        let ky = 0;
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
        if (kx !== 0 || ky !== 0 || input.keys.action || input.justKeys.action) {
          const m = Math.hypot(kx, ky) || 1;
          x0 = s.cursor.x;
          y0 = s.cursor.y;
          s.cursor.x = Math.max(20, Math.min(b.W - 20, s.cursor.x + (kx / m) * 520 * dt));
          s.cursor.y = Math.max(b.topY, Math.min(b.botY, s.cursor.y + (ky / m) * 520 * dt));
          x1 = s.cursor.x;
          y1 = s.cursor.y;
          slashing = Boolean(input.keys.action || input.justKeys.action || kx !== 0 || ky !== 0);
        }
      }

      if (slashing) {
        s.trail.push({ x: x1, y: y1, life: 0.16, maxLife: 0.16 });
        const cutAngle = Math.hypot(x1 - x0, y1 - y0) > 1 ? Math.atan2(y1 - y0, x1 - x0) : -0.45;
        for (const it of s.items) {
          if (it.sliced) continue;
          if (segCircleHit(x0, y0, x1, y1, it.x, it.y, it.r + 8)) {
            sliceItem(s, it, cutAngle, api);
            if (s.done) return;
          }
        }
      }

      // Mise à jour des objets en vol
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.vy += gravity * dt;
        it.rot += it.vrot * dt;
        if (it.x < it.r && it.vx < 0) it.vx = -it.vx * 0.7;
        if (it.x > b.W - it.r && it.vx > 0) it.vx = -it.vx * 0.7;
        if (it.sliced || it.y > b.H + 80) {
          s.items.splice(i, 1);
        }
      }

      // Moitiés tranchées
      for (let i = s.halves.length - 1; i >= 0; i--) {
        const hf = s.halves[i];
        hf.x += hf.vx * dt;
        hf.y += hf.vy * dt;
        hf.vy += gravity * dt;
        hf.rot += hf.vrot * dt;
        hf.life -= dt;
        if (hf.life <= 0 || hf.y > b.H + 80) s.halves.splice(i, 1);
      }

      // Particules, traînée, slashs, popups
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].life -= dt;
        if (s.trail[i].life <= 0) s.trail.splice(i, 1);
      }
      for (let i = s.slashes.length - 1; i >= 0; i--) {
        s.slashes[i].life -= dt;
        if (s.slashes[i].life <= 0) s.slashes.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        s.popups[i].y -= 36 * dt;
        s.popups[i].life -= dt;
        if (s.popups[i].life <= 0) s.popups.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.slices / s.targetSlices));
    },

    draw(ctx, s) {
      const b = getBounds(s);
      ctx.save();
      if (s.shakeTimer > 0) {
        const mag = s.shakeTimer * 24;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const bg = ctx.createLinearGradient(0, 0, 0, b.H);
      bg.addColorStop(0, "#070b1a");
      bg.addColorStop(1, "#130b24");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, b.W, b.H);

      // Étoiles de fond subtiles
      ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 173) % Math.max(100, Math.floor(b.W)));
        const sy = ((i * 257 + Math.floor(s.time * 12)) % Math.max(100, Math.floor(b.H)));
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Moitiés découpées
      for (const hf of s.halves) {
        const palette = ITEM_COLORS[hf.kind] || ITEM_COLORS.egg;
        ctx.save();
        ctx.globalAlpha = Math.max(0, hf.life / hf.maxLife);
        ctx.translate(hf.x, hf.y);
        ctx.rotate(hf.rot);
        ctx.fillStyle = palette.fill;
        ctx.strokeStyle = palette.rim;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (hf.side < 0) ctx.arc(0, 0, hf.r, Math.PI, Math.PI * 2);
        else ctx.arc(0, 0, hf.r, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Objets entiers
      for (const it of s.items) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        if (it.kind === "bomb") {
          ctx.fillStyle = "#1e1b2e";
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Pointes
          ctx.fillStyle = "#ef4444";
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * it.r, Math.sin(a) * it.r, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          // Étincelle de mèche
          const pulse = 4 + Math.sin(s.time * 24) * 2;
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(0, -it.r - 4, pulse, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const palette = ITEM_COLORS[it.kind] || ITEM_COLORS.egg;
          ctx.fillStyle = palette.glow;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(0, 0, it.r + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.fillStyle = palette.fill;
          ctx.strokeStyle = palette.rim;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          if (it.kind === "egg" || it.kind === "gold") {
            ctx.ellipse(0, 0, it.r * 0.82, it.r * 1.06, 0, 0, Math.PI * 2);
          } else if (it.kind === "crystal") {
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3;
              const rx = Math.cos(a) * it.r;
              const ry = Math.sin(a) * it.r;
              if (k === 0) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
          } else {
            ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particules et traits de coupe
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const sl of s.slashes) {
        ctx.globalAlpha = Math.max(0, sl.life / sl.maxLife);
        ctx.strokeStyle = sl.col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sl.x - Math.cos(sl.ang) * sl.len * 0.5, sl.y - Math.sin(sl.ang) * sl.len * 0.5);
        ctx.lineTo(sl.x + Math.cos(sl.ang) * sl.len * 0.5, sl.y + Math.sin(sl.ang) * sl.len * 0.5);
        ctx.stroke();
      }
      if (s.trail.length > 1) {
        for (let i = 1; i < s.trail.length; i++) {
          const p0 = s.trail[i - 1];
          const p1 = s.trail[i];
          ctx.globalAlpha = Math.max(0, p1.life / p1.maxLife);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2 + (p1.life / p1.maxLife) * 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Popups combo
      ctx.textAlign = "center";
      ctx.font = "900 18px system-ui, sans-serif";
      for (const pop of s.popups) {
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = pop.col;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      if (s.flashTimer > 0) {
        ctx.fillStyle = s.flashCol;
        ctx.globalAlpha = s.flashTimer * 1.1;
        ctx.fillRect(0, 0, b.W, b.H);
        ctx.globalAlpha = 1;
      }

      // HUD
      const hudY = b.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`🗡️ Tranches ${s.slices}/${s.targetSlices}`, 18, hudY);

      ctx.textAlign = "right";
      ctx.fillStyle = s.bombsHit >= s.maxBombs - 1 ? "#fca5a5" : "#e2e8f0";
      ctx.fillText(`💣 Bombes ${s.bombsHit}/${s.maxBombs}`, b.W - 18, hudY);

      ctx.restore();
    }
  });
})();
