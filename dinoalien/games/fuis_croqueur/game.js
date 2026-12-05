// Fuis le Croqueur — Sillage d'Énergie (games/fuis_croqueur/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const W = Math.max(280, Number(s && s.W) || 600);
    const H = Math.max(360, Number(s && s.H) || 600);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 18);
    return { W, H, safeTop, topY, botY, playH: botY - topY, hudY: safeTop + 20 };
  }

  function spawnBerry(s, b) {
    const m = 36;
    let bestX = m + Math.random() * Math.max(40, b.W - m * 2);
    let bestY = b.topY + m + Math.random() * Math.max(40, b.playH - m * 2);
    for (let t = 0; t < 18; t++) {
      const cx = m + Math.random() * Math.max(40, b.W - m * 2);
      const cy = b.topY + m + Math.random() * Math.max(40, b.playH - m * 2);
      if (Math.hypot(cx - s.player.x, cy - s.player.y) > 90 &&
          Math.hypot(cx - s.croq.x, cy - s.croq.y) > 70) {
        bestX = cx;
        bestY = cy;
        break;
      }
    }
    s.berries.push({ x: bestX, y: bestY, pulse: Math.random() * Math.PI * 2, r: 10 });
  }

  window.DinoAlienGames.register("fuis_croqueur", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(360, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetBerries = Math.max(5, Math.floor(Number(p.targetBerries) || 12));

      const s = {
        W, H, safeTop,
        targetBerries,
        collected: 0,
        score: 0,
        time: 0,
        graceTimer: 1.1,
        done: false,
        player: { x: W * 0.5, y: H * 0.55, tx: W * 0.5, ty: H * 0.55, r: 14 },
        croq: { x: W * 0.2, y: H * 0.35, ang: 0, mouth: 0, r: 20, active: false },
        trail: [],
        berries: [],
        ripples: []
      };

      const b = getBounds(s);
      s.player.x = b.W * 0.52;
      s.player.y = b.topY + b.playH * 0.55;
      s.player.tx = s.player.x;
      s.player.ty = s.player.y;
      s.croq.x = Math.max(40, s.player.x - 160);
      s.croq.y = s.player.y;

      // Amorcer un court sillage initial entre le Croqueur et l'Alien
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        s.trail.push({
          x: s.croq.x + (s.player.x - s.croq.x) * t,
          y: s.croq.y + (s.player.y - s.croq.y) * t
        });
      }

      for (let i = 0; i < 4; i++) spawnBerry(s, b);
      return s;
    },

    resize(s, W, H, oldW, oldH) {
      if (!s) return;
      const oldB = getBounds({ W: oldW || s.W, H: oldH || s.H, safeTop: s.safeTop });
      const newB = getBounds({ W, H, safeTop: s.safeTop });
      const sx = oldB.W > 0 ? newB.W / oldB.W : 1;
      const sy = oldB.playH > 0 ? newB.playH / oldB.playH : 1;

      const mapX = (x) => Math.max(22, Math.min(newB.W - 22, (Number.isFinite(x) ? x : oldB.W * 0.5) * sx));
      const mapY = (y) => Math.max(newB.topY + 22, Math.min(newB.botY - 22, newB.topY + ((Number.isFinite(y) ? y : oldB.topY + oldB.playH * 0.5) - oldB.topY) * sy));

      s.W = newB.W;
      s.H = newB.H;
      s.player.x = mapX(s.player.x);
      s.player.y = mapY(s.player.y);
      s.player.tx = mapX(s.player.tx);
      s.player.ty = mapY(s.player.ty);
      s.croq.x = mapX(s.croq.x);
      s.croq.y = mapY(s.croq.y);

      for (const pt of s.trail) {
        pt.x = mapX(pt.x);
        pt.y = mapY(pt.y);
      }
      for (const br of s.berries) {
        br.x = mapX(br.x);
        br.y = mapY(br.y);
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      const b = getBounds(s);
      s.time += dt;
      if (s.graceTimer > 0) s.graceTimer = Math.max(0, s.graceTimer - dt);

      const m = 22;
      const clampX = (x) => Math.max(m, Math.min(b.W - m, x));
      const clampY = (y) => Math.max(b.topY + m, Math.min(b.botY - m, y));

      // Contrôle pointeur + clavier
      let kx = 0, ky = 0;
      if (input && input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky) || 1;
        s.player.tx = clampX(s.player.x + (kx / mag) * 320 * dt);
        s.player.ty = clampY(s.player.y + (ky / mag) * 320 * dt);
      } else if (input && (input.down || input.justDown || Math.hypot(input.dx || 0, input.dy || 0) > 0.5)) {
        s.player.tx = clampX(Number.isFinite(input.x) ? input.x : s.player.tx);
        s.player.ty = clampY(Number.isFinite(input.y) ? input.y : s.player.ty);
      }

      const pdx = s.player.tx - s.player.x;
      const pdy = s.player.ty - s.player.y;
      const pdist = Math.hypot(pdx, pdy);
      const alienSpeed = 305;
      const maxStep = alienSpeed * dt;
      if (pdist > maxStep) {
        s.player.x += (pdx / pdist) * maxStep;
        s.player.y += (pdy / pdist) * maxStep;
      } else {
        s.player.x = s.player.tx;
        s.player.y = s.player.ty;
      }
      s.player.x = clampX(s.player.x);
      s.player.y = clampY(s.player.y);

      // Enregistrement du sillage (échantillonné tous les ~6 px)
      const lastPt = s.trail[s.trail.length - 1];
      if (!lastPt || Math.hypot(s.player.x - lastPt.x, s.player.y - lastPt.y) >= 6) {
        s.trail.push({ x: s.player.x, y: s.player.y });
        if (s.trail.length > 900) s.trail.shift();
      }

      // Progression du Croqueur le long du sillage avec vitesse croissante
      const prog = Math.min(1, s.collected / s.targetBerries);
      const croqSpeed = 195 + prog * 78 + Math.min(42, s.time * 1.15);
      if (s.graceTimer <= 0) {
        s.croq.active = true;
        let remain = croqSpeed * dt;
        while (remain > 0 && s.trail.length > 0) {
          const nxt = s.trail[0];
          const dx = nxt.x - s.croq.x;
          const dy = nxt.y - s.croq.y;
          const d = Math.hypot(dx, dy);
          if (d <= remain) {
            if (d > 0.5) s.croq.ang = Math.atan2(dy, dx);
            s.croq.x = nxt.x;
            s.croq.y = nxt.y;
            s.trail.shift();
            remain -= d;
          } else {
            s.croq.ang = Math.atan2(dy, dx);
            s.croq.x += (dx / d) * remain;
            s.croq.y += (dy / d) * remain;
            remain = 0;
          }
        }
        // Si sillage épuisé (joueur immobile), foncer vers le joueur
        if (s.trail.length === 0 && remain > 0) {
          const dx = s.player.x - s.croq.x;
          const dy = s.player.y - s.croq.y;
          const d = Math.hypot(dx, dy) || 1;
          s.croq.ang = Math.atan2(dy, dx);
          s.croq.x += (dx / d) * remain;
          s.croq.y += (dy / d) * remain;
        }
      }
      s.croq.mouth += dt * (12 + prog * 6);

      // Collecte des baies lumineuses
      for (let i = s.berries.length - 1; i >= 0; i--) {
        const br = s.berries[i];
        br.pulse += dt * 4.5;
        if (Math.hypot(br.x - s.player.x, br.y - s.player.y) < s.player.r + br.r + 8) {
          s.berries.splice(i, 1);
          s.collected += 1;
          s.score += 65;
          if (api && api.addScore) api.addScore(65);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          s.ripples.push({ x: br.x, y: br.y, r: 8, life: 1, col: "#fde047" });
          if (s.collected + s.berries.length < s.targetBerries) {
            spawnBerry(s, b);
          }
        }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 75 * dt;
        rp.life -= 2.4 * dt;
        if (rp.life <= 0) s.ripples.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.collected / s.targetBerries));
      }

      if (s.collected >= s.targetBerries && !s.done) {
        s.done = true;
        if (api && api.saveDino) api.saveDino(2);
        if (api && api.addScore) api.addScore(120);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Croqueur semé et 12 baies récoltées !", {
            dinosSaved: 2,
            perfect: true,
            stars: 10
          });
        }
        return;
      }

      // Collision avec le Croqueur (y compris si l'alien recoupe son propre sillage devant lui)
      if (s.croq.active && Math.hypot(s.croq.x - s.player.x, s.croq.y - s.player.y) < 26 && !s.done) {
        s.done = true;
        if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
        if (api && api.fail) {
          api.fail("Le Croqueur t'a rattrapé !", { collected: s.collected });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      ctx.fillStyle = "#060914";
      ctx.fillRect(0, 0, b.W, b.H);

      // Cadre d'arène néon
      ctx.fillStyle = "#0b1224";
      ctx.fillRect(10, b.topY, b.W - 20, b.playH);
      ctx.strokeStyle = "rgba(56, 214, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(10, b.topY, b.W - 20, b.playH);

      // Sillage en pointillés lumineux
      if (s.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(226, 241, 255, 0.72)";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(s.croq.x, s.croq.y);
        for (let i = 0; i < s.trail.length; i++) {
          ctx.lineTo(s.trail[i].x, s.trail[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Baies lumineuses
      for (const br of s.berries) {
        const r = br.r + Math.sin(br.pulse) * 1.6;
        ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
        ctx.beginPath(); ctx.arc(br.x, br.y, r + 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(br.x, br.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath(); ctx.ellipse(br.x + 2, br.y - r, 4, 2.5, -0.4, 0, Math.PI * 2); ctx.fill();
      }

      // Ondes
      for (const rp of s.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Alien joueur
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.player.x, s.player.y, { scale: 0.72, time: s.time });
      } else {
        ctx.fillStyle = "#38d6ff";
        ctx.beginPath(); ctx.arc(s.player.x, s.player.y, 12, 0, Math.PI * 2); ctx.fill();
      }

      // Croqueur néon (mâchoire animée)
      const open = 0.16 + Math.abs(Math.sin(s.croq.mouth)) * 0.56;
      ctx.save();
      ctx.translate(s.croq.x, s.croq.y);
      ctx.rotate(s.croq.ang);
      if (s.graceTimer > 0) ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#fb7185";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s.croq.r, open, Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#060914";
      ctx.beginPath(); ctx.arc(4, -9, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // HUD
      const prog = Math.min(1, s.collected / s.targetBerries);
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`🍓 Baies ${s.collected}/${s.targetBerries}`, 18, b.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = prog > 0.65 ? "#fb7185" : "#bae6fd";
      ctx.fillText(s.graceTimer > 0 ? "⏳ Départ..." : `👾 Vitesse Croqueur ${Math.round(100 + prog * 40)}%`, b.W - 18, b.hudY);
    }
  });
})();
