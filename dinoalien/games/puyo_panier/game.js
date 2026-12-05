// Puyo-Pac — Panier Soft-Body (games/puyo_panier/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getArena(W, H, top) {
    const pad = 14;
    const minY = top + 40;
    const aw = Math.max(180, W - pad * 2);
    const ah = Math.max(200, H - pad - minY);
    return { x: pad, y: minY, w: aw, h: ah };
  }

  function buildWalls(ar) {
    const wallH = Math.max(14, Math.min(22, ar.h * 0.04));
    const wallW = Math.max(46, ar.w * 0.22);
    const midW = Math.max(16, Math.min(24, ar.w * 0.045));
    const midH = Math.max(70, ar.h * 0.30);
    return [
      { x: ar.x + ar.w * 0.16, y: ar.y + ar.h * 0.24, w: wallW, h: wallH },
      { x: ar.x + ar.w * 0.84 - wallW, y: ar.y + ar.h * 0.24, w: wallW, h: wallH },
      { x: ar.x + ar.w * 0.16, y: ar.y + ar.h * 0.74 - wallH, w: wallW, h: wallH },
      { x: ar.x + ar.w * 0.84 - wallW, y: ar.y + ar.h * 0.74 - wallH, w: wallW, h: wallH },
      { x: ar.x + ar.w * 0.5 - midW * 0.5, y: ar.y + ar.h * 0.5 - midH * 0.5, w: midW, h: midH }
    ];
  }

  function createBlob(x, y) {
    const count = 14;
    const baseR = 20;
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      nodes.push({ ax: Math.cos(a), ay: Math.sin(a), r: baseR, vr: 0 });
    }
    return { x, y, vx: 0, vy: 0, baseR, nodes };
  }

  function freePos(ar, walls, margin) {
    const m = margin || 28;
    for (let t = 0; t < 40; t++) {
      const x = ar.x + m + Math.random() * Math.max(20, ar.w - m * 2);
      const y = ar.y + 72 + Math.random() * Math.max(20, ar.h - 72 - m);
      let hit = false;
      for (const w of walls) {
        if (x > w.x - 18 && x < w.x + w.w + 18 && y > w.y - 18 && y < w.y + w.h + 18) {
          hit = true;
          break;
        }
      }
      if (!hit) return { x, y };
    }
    return { x: ar.x + ar.w * 0.2, y: ar.y + ar.h * 0.5 };
  }

  function spawnFeed(ar, walls) {
    const p = freePos(ar, walls, 26);
    return { x: p.x, y: p.y, r: 8, pulse: Math.random() * 6 };
  }

  function resolveCircleWalls(ent, radius, ar, walls) {
    let hit = false;
    if (ent.x < ar.x + radius + 4) { ent.x = ar.x + radius + 4; ent.vx = Math.abs(ent.vx) * 0.65; hit = true; }
    if (ent.x > ar.x + ar.w - radius - 4) { ent.x = ar.x + ar.w - radius - 4; ent.vx = -Math.abs(ent.vx) * 0.65; hit = true; }
    if (ent.y < ar.y + radius + 4) { ent.y = ar.y + radius + 4; ent.vy = Math.abs(ent.vy) * 0.65; hit = true; }
    if (ent.y > ar.y + ar.h - radius - 4) { ent.y = ar.y + ar.h - radius - 4; ent.vy = -Math.abs(ent.vy) * 0.65; hit = true; }

    for (const w of walls) {
      const cx = Math.max(w.x, Math.min(w.x + w.w, ent.x));
      const cy = Math.max(w.y, Math.min(w.y + w.h, ent.y));
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 0.0001) {
        const nx = dx / d;
        const ny = dy / d;
        ent.x += nx * (radius - d);
        ent.y += ny * (radius - d);
        const vn = ent.vx * nx + ent.vy * ny;
        if (vn < 0) {
          ent.vx -= 1.55 * vn * nx;
          ent.vy -= 1.55 * vn * ny;
        }
        hit = true;
      }
    }
    return hit;
  }

  window.DinoAlienGames.register("puyo_panier", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const ar = getArena(W, H, safeTop);
      const walls = buildWalls(ar);
      const targetSpores = Math.max(4, Math.floor(Number(p.targetSpores) || 12));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));

      const blob = createBlob(ar.x + ar.w * 0.5, ar.y + ar.h * 0.86);
      const basket = { x: ar.x + ar.w * 0.5, y: ar.y + 36, vx: Math.max(85, ar.w * 0.22), r: 28 };

      const feeds = [];
      for (let i = 0; i < 7; i++) feeds.push(spawnFeed(ar, walls));

      const ghosts = [
        { x: ar.x + ar.w * 0.14, y: ar.y + ar.h * 0.38, vx: 94, vy: 62, r: 14, phase: 0 },
        { x: ar.x + ar.w * 0.86, y: ar.y + ar.h * 0.38, vx: -88, vy: 74, r: 14, phase: 2.1 },
        { x: ar.x + ar.w * 0.14, y: ar.y + ar.h * 0.64, vx: 82, vy: -78, r: 14, phase: 4.2 }
      ];

      return {
        W,
        H,
        safeTop,
        arena: ar,
        walls,
        blob,
        basket,
        feeds,
        ghosts,
        bursts: [],
        targetSpores,
        maxLives,
        lives: maxLives,
        delivered: 0,
        carried: 0,
        score: 0,
        dinosSaved: 0,
        invuln: 0.6,
        dashCd: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      const oldAr = s.arena || getArena(s.W || W, s.H || H, getSafeTop(s));
      s.W = W;
      s.H = H;
      const top = getSafeTop(s);
      const newAr = getArena(W, H, top);
      const sx = oldAr.w > 0 ? newAr.w / oldAr.w : 1;
      const sy = oldAr.h > 0 ? newAr.h / oldAr.h : 1;

      s.arena = newAr;
      s.walls = buildWalls(newAr);

      const mapX = (v) => Math.max(newAr.x + 18, Math.min(newAr.x + newAr.w - 18, newAr.x + (v - oldAr.x) * sx));
      const mapY = (v) => Math.max(newAr.y + 18, Math.min(newAr.y + newAr.h - 18, newAr.y + (v - oldAr.y) * sy));

      s.blob.x = mapX(s.blob.x);
      s.blob.y = mapY(s.blob.y);
      s.basket.x = mapX(s.basket.x);
      s.basket.y = newAr.y + 36;
      for (const f of s.feeds) {
        f.x = mapX(f.x);
        f.y = mapY(f.y);
      }
      for (const g of s.ghosts) {
        g.x = mapX(g.x);
        g.y = mapY(g.y);
      }
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      s.invuln = Math.max(0, s.invuln - dt);
      s.dashCd = Math.max(0, s.dashCd - dt);

      const ar = s.arena;
      const blob = s.blob;

      // Dash elastique sur clic initial ou touche action
      if ((input.justDown || input.justKeys.action) && s.dashCd <= 0) {
        s.dashCd = 0.72;
        let dx = input.down || input.justDown ? (input.x - blob.x) : blob.vx;
        let dy = input.down || input.justDown ? (input.y - blob.y) : blob.vy;
        if (input.keys.left) dx = -1;
        if (input.keys.right) dx = 1;
        if (input.keys.up) dy = -1;
        if (input.keys.down) dy = 1;
        const m = Math.hypot(dx, dy);
        if (m > 0.01) {
          blob.vx += (dx / m) * 260;
          blob.vy += (dy / m) * 260;
          for (const n of blob.nodes) n.vr += 130;
          s.bursts.push({ x: blob.x, y: blob.y, r: 12, life: 1, col: "#67e8f9" });
          if (api && api.audio) api.audio.playTick();
        }
      }

      // Pilotage clavier ou pointeur
      let ax = 0;
      let ay = 0;
      if (input.keys.left) ax -= 1;
      if (input.keys.right) ax += 1;
      if (input.keys.up) ay -= 1;
      if (input.keys.down) ay += 1;

      if (ax !== 0 || ay !== 0) {
        const m = Math.hypot(ax, ay) || 1;
        blob.vx += (ax / m) * 820 * dt;
        blob.vy += (ay / m) * 820 * dt;
      } else if (input.down) {
        const dx = input.x - blob.x;
        const dy = input.y - blob.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const pull = Math.min(1, d / 70);
          blob.vx += (dx / d) * 820 * pull * dt;
          blob.vy += (dy / d) * 820 * pull * dt;
        }
      }

      blob.vx *= Math.pow(0.16, dt);
      blob.vy *= Math.pow(0.16, dt);
      blob.x += blob.vx * dt;
      blob.y += blob.vy * dt;

      if (resolveCircleWalls(blob, blob.baseR, ar, s.walls)) {
        for (const n of blob.nodes) {
          const dot = n.ax * blob.vx + n.ay * blob.vy;
          n.vr += dot * 0.08;
        }
      }

      // Ressort Soft-Body
      const targetR = 19 + Math.min(11, s.carried * 1.6);
      blob.baseR += (targetR - blob.baseR) * 4 * dt;
      const speed = Math.hypot(blob.vx, blob.vy);
      for (let i = 0; i < blob.nodes.length; i++) {
        const n = blob.nodes[i];
        const stretch = speed > 5 ? ((n.ax * blob.vx + n.ay * blob.vy) / speed) * Math.min(7, speed * 0.022) : 0;
        const rest = blob.baseR + stretch;
        n.vr += ((rest - n.r) * 165 - n.vr * 8.5) * dt;
        n.r = Math.max(10, n.r + n.vr * dt);
      }

      // Panier mobile en haut de l'arene
      s.basket.x += s.basket.vx * dt;
      const bMin = ar.x + s.basket.r + 12;
      const bMax = ar.x + ar.w - s.basket.r - 12;
      if (s.basket.x < bMin) { s.basket.x = bMin; s.basket.vx = Math.abs(s.basket.vx); }
      if (s.basket.x > bMax) { s.basket.x = bMax; s.basket.vx = -Math.abs(s.basket.vx); }

      // Recolte des spores
      for (let i = s.feeds.length - 1; i >= 0; i--) {
        const f = s.feeds[i];
        f.pulse += dt * 4;
        if (Math.hypot(f.x - blob.x, f.y - blob.y) < blob.baseR + f.r + 5) {
          s.carried += 1;
          s.score += 15;
          api.addScore(15);
          for (const n of blob.nodes) n.vr += 65;
          s.bursts.push({ x: f.x, y: f.y, r: 6, life: 1, col: "#facc15" });
          if (api && api.audio) api.audio.playCoin();
          s.feeds.splice(i, 1);
          s.feeds.push(spawnFeed(ar, s.walls));
        }
      }

      // Livraison dans le panier vert
      if (s.carried > 0 && Math.hypot(s.basket.x - blob.x, s.basket.y - blob.y) < blob.baseR + s.basket.r + 4) {
        const batch = s.carried;
        s.delivered += batch;
        const pts = batch * 30;
        s.score += pts;
        api.addScore(pts);
        s.dinosSaved += batch;
        api.saveDino(batch);
        s.bursts.push({ x: s.basket.x, y: s.basket.y, r: 16, life: 1, col: "#4ade80" });
        if (api && api.audio) api.audio.playNote(680, 0.09, "triangle");
        s.carried = 0;
        for (const n of blob.nodes) n.vr -= 70;
      }

      api.setProgress(Math.min(1, s.delivered / s.targetSpores));

      if (s.delivered >= s.targetSpores) {
        const bonus = 80;
        s.score += bonus;
        api.addScore(bonus);
        s.ended = true;
        api.win("Moisson Puyo réussie !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
        return;
      }

      // Puyos rouges herisses (fantomes patrouilleurs)
      for (const g of s.ghosts) {
        g.phase += dt * 3;
        const dx = blob.x - g.x;
        const dy = blob.y - g.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 165) {
          g.vx += (dx / d) * 115 * dt;
          g.vy += (dy / d) * 115 * dt;
        }
        const sp = Math.hypot(g.vx, g.vy);
        if (sp > 140) { g.vx = (g.vx / sp) * 140; g.vy = (g.vy / sp) * 140; }
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        resolveCircleWalls(g, g.r, ar, s.walls);

        if (s.invuln <= 0 && Math.hypot(g.x - blob.x, g.y - blob.y) < blob.baseR + g.r - 2) {
          s.lives -= 1;
          s.invuln = 1.5;
          s.carried = Math.max(0, s.carried - 1);
          blob.vx = ((blob.x - g.x) / d) * 250;
          blob.vy = ((blob.y - g.y) / d) * 250;
          for (const n of blob.nodes) n.vr += 150;
          s.bursts.push({ x: blob.x, y: blob.y, r: 14, life: 1, col: "#f87171" });
          if (api && api.audio) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Écrasé par les puyos rouges !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      for (let i = s.bursts.length - 1; i >= 0; i--) {
        s.bursts[i].r += 110 * dt;
        s.bursts[i].life -= 2.3 * dt;
        if (s.bursts[i].life <= 0) s.bursts.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const hudY = Math.round(top + 20);
      const ar = s.arena;
      const blob = s.blob;

      ctx.fillStyle = "#060914";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.strokeStyle = "#1e3a5f";
      ctx.lineWidth = 3;
      ctx.strokeRect(ar.x, ar.y, ar.w, ar.h);

      // Murs
      for (const w of s.walls) {
        ctx.fillStyle = "#162640";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.6;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Panier vert
      ctx.save();
      ctx.fillStyle = "rgba(74, 222, 128, 0.2)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(s.basket.x, s.basket.y, s.basket.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#86efac";
      ctx.font = "800 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PANIER", s.basket.x, s.basket.y);
      ctx.restore();

      // Spores dorees
      for (const f of s.feeds) {
        const r = f.r + Math.sin(f.pulse) * 1.4;
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(f.x - 2, f.y - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // SoftBody Blob
      if (s.invuln <= 0 || Math.floor(s.invuln * 12) % 2 === 0) {
        const pts = blob.nodes.map((n) => ({ x: blob.x + n.ax * n.r, y: blob.y + n.ay * n.r }));
        ctx.fillStyle = s.carried > 0 ? "rgba(56, 214, 255, 0.36)" : "rgba(103, 232, 249, 0.26)";
        ctx.strokeStyle = s.carried > 0 ? "#facc15" : "#67e8f9";
        ctx.lineWidth = 3;
        ctx.beginPath();
        const len = pts.length;
        ctx.moveTo((pts[len - 1].x + pts[0].x) * 0.5, (pts[len - 1].y + pts[0].y) * 0.5);
        for (let i = 0; i < len; i++) {
          const p1 = pts[i];
          const p2 = pts[(i + 1) % len];
          ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spores portees a l'interieur
        for (let k = 0; k < Math.min(6, s.carried); k++) {
          const ang = s.time * 3 + (k / Math.max(1, Math.min(6, s.carried))) * Math.PI * 2;
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(blob.x + Math.cos(ang) * 9, blob.y + Math.sin(ang) * 9, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, blob.x, blob.y, { scale: 0.65, time: s.time });
        }
      }

      // Puyos rouges herisses
      for (const g of s.ghosts) {
        ctx.save();
        ctx.fillStyle = "rgba(239, 68, 68, 0.88)";
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const spikes = 10;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = g.phase * 0.4 + (i / (spikes * 2)) * Math.PI * 2;
          const rad = i % 2 === 0 ? g.r + 3 : g.r * 0.82;
          const px = g.x + Math.cos(ang) * rad;
          const py = g.y + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(g.x - 4.2, g.y - 2, 2.8, 0, Math.PI * 2);
        ctx.arc(g.x + 4.2, g.y - 2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.arc(g.x - 4.2, g.y - 2, 1.3, 0, Math.PI * 2);
        ctx.arc(g.x + 4.2, g.y - 2, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const b of s.bursts) {
        ctx.save();
        ctx.strokeStyle = b.col;
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#86efac";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🫧 " + s.delivered + "/" + s.targetSpores + "  •  Portées:" + s.carried + "  " + "❤️".repeat(Math.max(0, s.lives)),
        20,
        hudY
      );
    }
  });
})();
