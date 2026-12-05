// Voile d'Algues — Perles Suspendues (games/voile_algues/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 380;
  const VH = 430;
  const COLS = 17;
  const ROWS = 10;
  const SPACING = 20;
  const START_X = (VW - (COLS - 1) * SPACING) * 0.5;
  const START_Y = 46;
  const COLLECTOR = { x: 75, y: 378, w: 230, h: 36 };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 10);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function segDistSq(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return wx * wx + wy * wy;
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return (px - bx) * (px - bx) + (py - by) * (py - by);
    const t = c1 / c2;
    const qx = ax + t * vx;
    const qy = ay + t * vy;
    return (px - qx) * (px - qx) + (py - qy) * (py - qy);
  }

  function buildCloth(s) {
    s.points = [];
    s.links = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = START_X + c * SPACING;
        const y = START_Y + r * SPACING;
        const pinned = (r === 0 && (c % 2 === 0 || c === COLS - 1));
        s.points.push({ x, y, ox: x, oy: y, pinned, basePin: pinned, r, c });
      }
    }
    const idx = (r, c) => r * COLS + c;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (c > 0) s.links.push({ a: idx(r, c), b: idx(r, c - 1), len: SPACING, alive: true });
        if (r > 0) s.links.push({ a: idx(r, c), b: idx(r - 1, c), len: SPACING, alive: true });
      }
    }
  }

  function spawnItem(s, kind) {
    const isMine = kind === "mine";
    s.items.push({
      x: START_X + 26 + Math.random() * ((COLS - 1) * SPACING - 52),
      y: 16,
      vx: (Math.random() - 0.5) * 26,
      vy: 24 + Math.random() * 18,
      r: isMine ? 9.5 : 8.5,
      kind: isMine ? "mine" : "pearl",
      age: 0
    });
  }

  function applyPin(s, vx, vy, api) {
    let best = null;
    let bestD = 24;
    for (const p of s.points) {
      if (p.basePin) continue;
      const d = Math.hypot(p.x - vx, p.y - vy);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) {
      best.pinned = !best.pinned;
      best.ox = best.x;
      best.oy = best.y;
      s.ripples.push({ x: best.x, y: best.y, r: 4, life: 1, col: best.pinned ? "#fde047" : "#38bdf8" });
      if (api && api.audio && api.audio.playTick) api.audio.playTick();
    }
  }

  window.DinoAlienGames.register("voile_algues", {
    init(env) {
      const p = (env && env.params) || {};
      const targetPearls = Math.max(3, Math.floor(Number(p.targetPearls) || 8));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        collector: COLLECTOR,
        points: [],
        links: [],
        items: [],
        ripples: [],
        tool: "cut",
        ptr: { x: VW * 0.5, y: VH * 0.38, px: VW * 0.5, py: VH * 0.38 },
        targetPearls,
        pearls: 0,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        spawnTimer: 0,
        flashT: 0,
        time: 0,
        ended: false
      };
      buildCloth(state);
      for (let i = 0; i < 4; i++) spawnItem(state, "pearl");
      spawnItem(state, "mine");
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);

      const tr = getTransform(s, api);
      const vxPtr = Math.max(4, Math.min(VW - 4, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(4, Math.min(VH - 4, (input.y - tr.oy) / tr.scale));

      // Bouton basculer Couper / Épingler en haut à droite du canvas virtuel
      const modePill = { x: VW - 96, y: 6, w: 90, h: 24 };
      let clickedPill = false;
      if (input.justDown) {
        if (vxPtr >= modePill.x && vxPtr <= modePill.x + modePill.w && vyPtr >= modePill.y && vyPtr <= modePill.y + modePill.h) {
          s.tool = s.tool === "cut" ? "pin" : "cut";
          clickedPill = true;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }
      if (input.justRightDown) {
        s.tool = s.tool === "cut" ? "pin" : "cut";
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      s.ptr.px = s.ptr.x;
      s.ptr.py = s.ptr.y;

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(8, Math.min(VW - 8, s.ptr.x + (kx / m) * 260 * dt));
        s.ptr.y = Math.max(8, Math.min(VH - 8, s.ptr.y + (ky / m) * 260 * dt));
      } else if (input.down || input.justDown || Math.hypot(input.dx, input.dy) > 0.5) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
      }

      if ((input.justDown && !clickedPill && s.tool === "pin") || (input.justKeys && input.justKeys.action && s.tool === "pin")) {
        applyPin(s, s.ptr.x, s.ptr.y, api);
      }

      // Apparition de perles et mines
      s.spawnTimer += dt;
      if (s.spawnTimer >= 1.15) {
        s.spawnTimer = 0;
        const pearlCount = s.items.filter((it) => it.kind === "pearl").length;
        const mineCount = s.items.filter((it) => it.kind === "mine").length;
        if (pearlCount < 6) spawnItem(s, "pearl");
        if (mineCount < 3 && Math.random() < 0.45) spawnItem(s, "mine");
      }

      const activeCut = s.tool === "cut" && (input.down || input.keys.action);
      const breeze = Math.sin(s.time * 2.1) * 24;
      const dragWave = !activeCut && (Math.hypot(s.ptr.x - s.ptr.px, s.ptr.y - s.ptr.py) > 0.6 || kx !== 0 || ky !== 0);

      for (const p of s.points) {
        if (p.pinned) continue;
        let vx = (p.x - p.ox) * 0.985;
        let vy = (p.y - p.oy) * 0.985;
        p.ox = p.x;
        p.oy = p.y;

        const dMouse = Math.hypot(p.x - s.ptr.x, p.y - s.ptr.y);
        if (dragWave && dMouse < 38) {
          vx += (s.ptr.x - s.ptr.px) * 0.42;
          vy += (s.ptr.y - s.ptr.py) * 0.42;
        }
        const waveY = Math.cos(s.time * 3.0 + p.c * 0.45) * 12;
        p.x += vx + breeze * dt * dt * 18;
        p.y += vy + (430 + waveY * 2) * dt * dt;

        if (p.x < 8) p.x = 8;
        if (p.x > VW - 8) p.x = VW - 8;
        if (p.y > VH - 14) p.y = VH - 14;
      }

      // Tranchage des algues sous le trajet de la lame
      if (activeCut) {
        const steps = Math.max(1, Math.min(6, Math.ceil(Math.hypot(s.ptr.x - s.ptr.px, s.ptr.y - s.ptr.py) / 8)));
        let cutAny = false;
        for (let st = 0; st <= steps; st++) {
          const t = st / steps;
          const bx = s.ptr.px + (s.ptr.x - s.ptr.px) * t;
          const by = s.ptr.py + (s.ptr.y - s.ptr.py) * t;
          for (const l of s.links) {
            if (!l.alive) continue;
            const a = s.points[l.a];
            const b = s.points[l.b];
            if (segDistSq(bx, by, a.x, a.y, b.x, b.y) < 150) {
              l.alive = false;
              cutAny = true;
              s.ripples.push({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, r: 3, life: 0.65, col: "#34d399" });
            }
          }
        }
        if (cutAny && api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      // Solveur Verlet (4 itérations)
      for (let it = 0; it < 4; it++) {
        for (const l of s.links) {
          if (!l.alive) continue;
          const p1 = s.points[l.a];
          const p2 = s.points[l.b];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          if (d > SPACING * 3.4) {
            l.alive = false;
            continue;
          }
          const diff = (l.len - d) / d;
          if (p1.pinned && p2.pinned) continue;
          if (p1.pinned) {
            p2.x -= dx * diff;
            p2.y -= dy * diff;
          } else if (p2.pinned) {
            p1.x += dx * diff;
            p1.y += dy * diff;
          } else {
            p1.x += dx * diff * 0.5;
            p1.y += dy * diff * 0.5;
            p2.x -= dx * diff * 0.5;
            p2.y -= dy * diff * 0.5;
          }
        }
      }

      // Physique des perles et mines
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        it.age += dt;
        it.vy += 175 * dt;
        it.vx *= Math.pow(0.8, dt);
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (it.x < it.r + 6) { it.x = it.r + 6; it.vx = Math.abs(it.vx) * 0.6; }
        if (it.x > VW - it.r - 6) { it.x = VW - it.r - 6; it.vx = -Math.abs(it.vx) * 0.6; }

        for (const l of s.links) {
          if (!l.alive) continue;
          const a = s.points[l.a];
          const b = s.points[l.b];
          const minX = Math.min(a.x, b.x) - it.r;
          const maxX = Math.max(a.x, b.x) + it.r;
          const minY = Math.min(a.y, b.y) - it.r;
          const maxY = Math.max(a.y, b.y) + it.r;
          if (it.x < minX || it.x > maxX || it.y < minY || it.y > maxY) continue;
          const vx = b.x - a.x;
          const vy = b.y - a.y;
          const len2 = vx * vx + vy * vy || 1;
          const t = Math.max(0, Math.min(1, ((it.x - a.x) * vx + (it.y - a.y) * vy) / len2));
          const qx = a.x + t * vx;
          const qy = a.y + t * vy;
          const dx = it.x - qx;
          const dy = it.y - qy;
          const dist = Math.hypot(dx, dy);
          if (dist < it.r + 2.5 && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const pen = it.r + 2.5 - dist;
            it.x += nx * pen * 0.75;
            it.y += ny * pen * 0.75;
            const vn = it.vx * nx + it.vy * ny;
            if (vn < 0) {
              it.vx -= 1.25 * vn * nx;
              it.vy -= 1.25 * vn * ny;
            }
            if (!a.pinned) { a.x -= nx * pen * 0.14; a.y -= ny * pen * 0.14; }
            if (!b.pinned) { b.x -= nx * pen * 0.14; b.y -= ny * pen * 0.14; }
          }
        }

        // Bassin collecteur vert
        if (it.y + it.r >= COLLECTOR.y && it.y - it.r <= COLLECTOR.y + COLLECTOR.h &&
            it.x >= COLLECTOR.x && it.x <= COLLECTOR.x + COLLECTOR.w) {
          if (it.kind === "pearl") {
            s.pearls += 1;
            const pts = 40;
            s.score += pts;
            if (api && api.addScore) api.addScore(pts);
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
            if (api && api.setProgress) api.setProgress(Math.min(1, s.pearls / s.targetPearls));
            s.ripples.push({ x: it.x, y: COLLECTOR.y, r: 6, life: 1, col: "#4ade80" });
            if (s.pearls >= s.targetPearls && !s.ended) {
              const bonus = 100 + s.lives * 25;
              s.score += bonus;
              if (api && api.addScore) api.addScore(bonus);
              s.ended = true;
              if (api && api.win) {
                api.win("Perles récoltées dans le bassin !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved,
                  perfect: s.lives === s.maxLives
                });
              }
              return;
            }
          } else {
            s.lives -= 1;
            s.flashT = 0.45;
            if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
            s.ripples.push({ x: it.x, y: COLLECTOR.y, r: 8, life: 1, col: "#f87171" });
            if (s.lives <= 0 && !s.ended) {
              s.ended = true;
              if (api && api.fail) {
                api.fail("Trop de mines tombées dans le bassin !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved
                });
              }
              return;
            }
          }
          s.items.splice(i, 1);
          continue;
        }

        if (it.y > VH + 18 || (it.kind === "mine" && it.age > 12)) {
          s.items.splice(i, 1);
        }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 58 * dt;
        rp.life -= 2.0 * dt;
        if (rp.life <= 0) s.ripples.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      // Fond océan bioluminescent
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#041b24");
      bg.addColorStop(1, "#030b14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Cadre subtil
      ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, VW - 4, VH - 4);

      // Bassin vert collecteur
      ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2.5;
      ctx.fillRect(COLLECTOR.x, COLLECTOR.y, COLLECTOR.w, COLLECTOR.h);
      ctx.strokeRect(COLLECTOR.x, COLLECTOR.y, COLLECTOR.w, COLLECTOR.h);
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BASSIN VERT — PERLES", COLLECTOR.x + COLLECTOR.w * 0.5, COLLECTOR.y + COLLECTOR.h * 0.5);

      // Dino allié à côté du bassin
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, 36, VH - 26, { scale: 0.48, time: s.time });
      }

      // Algues (liens Verlet)
      ctx.lineCap = "round";
      for (const l of s.links) {
        if (!l.alive) continue;
        const a = s.points[l.a];
        const b = s.points[l.b];
        const stretch = Math.hypot(a.x - b.x, a.y - b.y) / SPACING;
        ctx.strokeStyle = stretch > 1.75 ? "#fb7185" : (stretch > 1.3 ? "#a3e635" : "#10b981");
        ctx.lineWidth = stretch > 1.75 ? 1.5 : 2.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Épingles du voile
      for (const p of s.points) {
        if (!p.pinned) continue;
        ctx.fillStyle = p.basePin ? "#38bdf8" : "#fde047";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Perles dorées et mines rouges
      for (const it of s.items) {
        ctx.save();
        ctx.translate(it.x, it.y);
        if (it.kind === "pearl") {
          ctx.fillStyle = "#fde047";
          ctx.strokeStyle = "#fef9c3";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(-it.r * 0.3, -it.r * 0.3, it.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.strokeStyle = "#fecaca";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + s.time * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (it.r - 1), Math.sin(ang) * (it.r - 1));
            ctx.lineTo(Math.cos(ang) * (it.r + 4), Math.sin(ang) * (it.r + 4));
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Ondes
      for (const rp of s.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Curseur lame / épingle
      ctx.strokeStyle = s.tool === "cut" ? "#fb7185" : "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.ptr.x, s.ptr.y, 11, 0, Math.PI * 2);
      ctx.stroke();

      // Pilule Couper / Épingler
      const modePill = { x: VW - 96, y: 6, w: 90, h: 24 };
      ctx.fillStyle = s.tool === "cut" ? "rgba(127, 29, 29, 0.85)" : "rgba(30, 58, 138, 0.85)";
      ctx.strokeStyle = s.tool === "cut" ? "#fb7185" : "#fde047";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(modePill.x, modePill.y, modePill.w, modePill.h, 8);
      else ctx.rect(modePill.x, modePill.y, modePill.w, modePill.h);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.tool === "cut" ? "✂️ Couper" : "📌 Épingler", modePill.x + modePill.w * 0.5, modePill.y + modePill.h * 0.5);

      ctx.restore();

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.5})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#d1fae5";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🫧 Perles ${s.pearls}/${s.targetPearls}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#a7f3d0";
      ctx.fillText(`💣 Vies ${s.lives}/${s.maxLives}`, s.W - 18, tr.hudY);
    }
  });
})();
