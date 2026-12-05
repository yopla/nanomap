// Démon de Maxwell — Sas des Œufs (games/maxwell_demon/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getTopY(safeTop, H) {
    const base = Math.round(Math.max(108, Number(safeTop) || 108) + 48);
    return Math.min(base, Math.max(116, (H || 600) - 185));
  }

  function clampGateY(y, H, gateHeight, safeTop) {
    const topY = getTopY(safeTop, H);
    const botY = Math.max(topY + 80, H - 65);
    const half = Math.min(gateHeight * 0.5, (botY - topY) * 0.5);
    return Math.max(topY + half, Math.min(botY - half, y));
  }

  window.DinoAlienGames.register("maxwell_demon", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const topY = getTopY(safeTop, H);
      const botY = Math.max(topY + 80, H - 65);
      const pairCount = Math.max(2, Math.min(7, Math.floor(Number(p.pairCount) || 4)));
      const spd = Number(p.particleSpeed) || 155;
      const items = [];
      for (let i = 0; i < pairCount * 2; i++) {
        const isBlue = i < pairCount;
        // On place volontairement la moitié du mauvais côté au départ
        const startLeft = i % 2 === 0;
        const a = Math.random() * Math.PI * 2;
        items.push({
          kind: isBlue ? "egg" : "lava",
          x: startLeft ? 70 + Math.random() * (W * 0.5 - 110) : W * 0.5 + 40 + Math.random() * (W * 0.5 - 110),
          y: topY + 24 + Math.random() * Math.max(40, botY - topY - 48),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 14
        });
      }
      const gateHeight = Number(p.gateHeight) || 110;
      return {
        W, H, safeTop,
        gateOpen: false,
        gateHeight,
        gateY: clampGateY((topY + botY) * 0.5, H, gateHeight, safeTop),
        items,
        sortedRatio: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const topY = getTopY(s.safeTop, H);
      const botY = Math.max(topY + 80, H - 65);
      s.gateY = clampGateY((Number.isFinite(s.gateY) ? s.gateY : oldH * 0.5) * sy, H, s.gateHeight, s.safeTop);
      for (const it of s.items) {
        it.x = Math.max(34 + it.r, Math.min(W - 34 - it.r, it.x * sx));
        it.y = Math.max(topY + it.r, Math.min(botY - it.r, it.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      s.gateOpen = Boolean(input.down || input.keys.action);
      if (input.down && input.dy) {
        s.gateY += input.dy;
      }
      const gateSpeed = 320;
      if (input.keys.up) s.gateY -= gateSpeed * dt;
      if (input.keys.down) s.gateY += gateSpeed * dt;
      s.gateY = clampGateY(s.gateY, s.H, s.gateHeight, s.safeTop);

      const midX = s.W * 0.5;
      const topY = getTopY(s.safeTop, s.H);
      const botY = Math.max(topY + 80, s.H - 65);
      const gateTop = s.gateY - s.gateHeight * 0.5;
      const gateBot = s.gateY + s.gateHeight * 0.5;

      let sorted = 0;
      for (const it of s.items) {
        const prevX = it.x;
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (it.x < 34 + it.r) { it.x = 34 + it.r; it.vx = Math.abs(it.vx); }
        if (it.x > s.W - 34 - it.r) { it.x = s.W - 34 - it.r; it.vx = -Math.abs(it.vx); }
        if (it.y < topY + it.r) { it.y = topY + it.r; it.vy = Math.abs(it.vy); }
        if (it.y > botY - it.r) { it.y = botY - it.r; it.vy = -Math.abs(it.vy); }

        // Collision mur central si porte fermée ou hors ouverture
        const crossed = (prevX < midX && it.x >= midX - it.r) || (prevX > midX && it.x <= midX + it.r);
        const inGate = s.gateOpen && it.y > gateTop + it.r && it.y < gateBot - it.r;
        if (crossed && !inGate) {
          if (prevX < midX) it.x = midX - it.r - 1;
          else it.x = midX + it.r + 1;
          it.vx = -it.vx;
        }

        const ok = (it.kind === "egg" && it.x < midX) || (it.kind === "lava" && it.x > midX);
        if (ok) sorted += 1;
      }

      s.sortedRatio = sorted / Math.max(1, s.items.length);
      api.setProgress(Math.max(0, (s.sortedRatio - 0.5) / 0.5));
      if (sorted === s.items.length) {
        const eggs = s.items.filter((i) => i.kind === "egg").length;
        api.saveDino(eggs);
        api.addScore(150);
        api.win("Sas parfaitement trié !", { dinosSaved: eggs, perfect: true });
      }
    },
    draw(ctx, s) {
      const midX = s.W * 0.5;
      const topY = getTopY(s.safeTop, s.H);
      const botY = Math.max(topY + 80, s.H - 65);
      ctx.fillStyle = "#0b1e36";
      ctx.fillRect(0, 0, midX, s.H);
      ctx.fillStyle = "#2b1215";
      ctx.fillRect(midX, 0, midX, s.H);

      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 4;
      ctx.strokeRect(30, topY, s.W - 60, botY - topY);

      const gateY = clampGateY(Number.isFinite(s.gateY) ? s.gateY : (topY + botY) * 0.5, s.H, s.gateHeight, s.safeTop);
      const gateTop = gateY - s.gateHeight * 0.5;
      const gateBot = gateY + s.gateHeight * 0.5;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(midX, topY);
      ctx.lineTo(midX, gateTop);
      ctx.moveTo(midX, gateBot);
      ctx.lineTo(midX, botY);
      ctx.stroke();

      if (!s.gateOpen) {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(midX, gateTop);
        ctx.lineTo(midX, gateBot);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(74, 222, 128, 0.45)";
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(midX, gateTop);
        ctx.lineTo(midX, gateBot);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Butées coulissantes de la porte
      ctx.fillStyle = s.gateOpen ? "#4ade80" : "#facc15";
      ctx.fillRect(midX - 8, gateTop - 4, 16, 8);
      ctx.fillRect(midX - 8, gateBot - 4, 16, 8);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, midX, topY - 26, { scale: 0.72, time: s.time });
      }

      for (const it of s.items) {
        ctx.fillStyle = it.kind === "egg" ? "#38bdf8" : "#ef4444";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = "#bae6fd";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🥚 ŒUFS BLEUS", midX * 0.5, botY + 26);
      ctx.fillStyle = "#fecaca";
      ctx.fillText("🔥 LAVE ROUGE", midX * 1.5, botY + 26);
    }
  });
})();
