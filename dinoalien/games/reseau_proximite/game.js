// Réseau de Proximité — Arcs & Relais (games/reseau_proximite/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 540;
  const VH = 400;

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

  function segIntersectsCircle(x1, y1, x2, y2, cx, cy, cr) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return Math.hypot(cx - x1, cy - y1) <= cr;
    const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / len2));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    return Math.hypot(cx - px, cy - py) < cr;
  }

  function canLink(a, b, range, blockers) {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > range) return false;
    for (let i = 0; i < blockers.length; i++) {
      const bl = blockers[i];
      if (segIntersectsCircle(a.x, a.y, b.x, b.y, bl.x, bl.y, bl.r)) return false;
    }
    return true;
  }

  function buildLevel(idx) {
    if (idx === 0) {
      return {
        range: 150,
        source: { x: 76, y: 200, r: 22, kind: "source", powered: true },
        lamps: [
          { x: 462, y: 88, r: 21, kind: "lamp", powered: false },
          { x: 472, y: 200, r: 21, kind: "lamp", powered: false },
          { x: 462, y: 312, r: 21, kind: "lamp", powered: false }
        ],
        blockers: [
          { x: 270, y: 200, r: 42 }
        ],
        relays: [
          { x: 165, y: 120, r: 17, kind: "relay", powered: false },
          { x: 165, y: 280, r: 17, kind: "relay", powered: false },
          { x: 265, y: 95, r: 17, kind: "relay", powered: false },
          { x: 265, y: 305, r: 17, kind: "relay", powered: false },
          { x: 350, y: 200, r: 17, kind: "relay", powered: false }
        ]
      };
    }
    return {
      range: 140,
      source: { x: 76, y: 90, r: 22, kind: "source", powered: true },
      lamps: [
        { x: 462, y: 90, r: 21, kind: "lamp", powered: false },
        { x: 462, y: 312, r: 21, kind: "lamp", powered: false },
        { x: 140, y: 318, r: 21, kind: "lamp", powered: false }
      ],
      blockers: [
        { x: 245, y: 155, r: 36 },
        { x: 335, y: 248, r: 36 }
      ],
      relays: [
        { x: 165, y: 95, r: 17, kind: "relay", powered: false },
        { x: 110, y: 200, r: 17, kind: "relay", powered: false },
        { x: 255, y: 60, r: 17, kind: "relay", powered: false },
        { x: 240, y: 315, r: 17, kind: "relay", powered: false },
        { x: 360, y: 130, r: 17, kind: "relay", powered: false }
      ]
    };
  }

  function loadLevel(s, idx) {
    const lv = buildLevel(idx);
    s.level = idx;
    s.range = lv.range;
    s.source = lv.source;
    s.lamps = lv.lamps;
    s.blockers = lv.blockers;
    s.relays = lv.relays;
    s.selectedIdx = 0;
    s.dragIdx = -1;
    s.holdTimer = 0;
    s.edges = [];
    s.litCount = 0;
    recomputeNetwork(s);
  }

  function clampRelay(r, blockers) {
    r.x = Math.max(30, Math.min(VW - 30, r.x));
    r.y = Math.max(30, Math.min(VH - 30, r.y));
    for (let i = 0; i < blockers.length; i++) {
      const bl = blockers[i];
      const dx = r.x - bl.x;
      const dy = r.y - bl.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = bl.r + r.r + 4;
      if (d < minD) {
        r.x = Math.max(30, Math.min(VW - 30, bl.x + (dx / d) * minD));
        r.y = Math.max(30, Math.min(VH - 30, bl.y + (dy / d) * minD));
      }
    }
  }

  function recomputeNetwork(s) {
    const all = [s.source].concat(s.relays, s.lamps);
    for (let i = 0; i < all.length; i++) {
      all[i].powered = i === 0;
    }
    const edges = [];
    const adj = all.map(() => []);
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        if (canLink(all[i], all[j], s.range, s.blockers)) {
          adj[i].push(j);
          adj[j].push(i);
          edges.push({ a: all[i], b: all[j], powered: false });
        }
      }
    }
    const queue = [0];
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      const nbrs = adj[u];
      for (let k = 0; k < nbrs.length; k++) {
        const v = nbrs[k];
        if (!all[v].powered) {
          all[v].powered = true;
          queue.push(v);
        }
      }
    }
    for (let i = 0; i < edges.length; i++) {
      edges[i].powered = edges[i].a.powered && edges[i].b.powered;
    }
    s.edges = edges;
    let lit = 0;
    for (let i = 0; i < s.lamps.length; i++) {
      if (s.lamps[i].powered) lit++;
    }
    s.litCount = lit;
  }

  function spawnBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        col
      });
    }
  }

  window.DinoAlienGames.register("reseau_proximite", {
    init(env) {
      const p = (env && env.params) || {};
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        totalLevels: Math.max(1, Math.min(2, Math.floor(Number(p.levels) || 2))),
        holdTarget: Math.max(0.3, Number(p.holdSec) || 0.65),
        level: 0,
        range: 150,
        source: null,
        lamps: [],
        blockers: [],
        relays: [],
        edges: [],
        selectedIdx: 0,
        dragIdx: -1,
        holdTimer: 0,
        litCount: 0,
        prevLitCount: 0,
        flash: 0,
        particles: [],
        time: 0,
        score: 0,
        done: false
      };
      loadLevel(s, 0);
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
      s.flash = Math.max(0, s.flash - dt * 2.5);

      const tr = getTransform(s, api);
      const vx = (input.x - tr.ox) / tr.scale;
      const vy = (input.y - tr.oy) / tr.scale;

      if (input.justDown) {
        let best = -1;
        let bestD = 36;
        for (let i = 0; i < s.relays.length; i++) {
          const d = Math.hypot(vx - s.relays[i].x, vy - s.relays[i].y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (best >= 0) {
          s.dragIdx = best;
          s.selectedIdx = best;
        }
      }
      if (input.justUp || !input.down) {
        s.dragIdx = -1;
      }
      if (s.dragIdx >= 0 && s.relays[s.dragIdx]) {
        const r = s.relays[s.dragIdx];
        r.x = vx;
        r.y = vy;
        clampRelay(r, s.blockers);
      }

      // Bonus clavier : Tab/Action pour changer de relais, flèches pour déplacer
      if (input.justKeys && input.justKeys.action && s.relays.length > 0) {
        s.selectedIdx = (s.selectedIdx + 1) % s.relays.length;
      }
      if (s.relays[s.selectedIdx]) {
        let kx = 0, ky = 0;
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
        if (kx !== 0 || ky !== 0) {
          const m = Math.hypot(kx, ky) || 1;
          const r = s.relays[s.selectedIdx];
          r.x += (kx / m) * 210 * dt;
          r.y += (ky / m) * 210 * dt;
          clampRelay(r, s.blockers);
        }
      }

      recomputeNetwork(s);
      if (s.litCount > s.prevLitCount) {
        if (api && api.audio && api.audio.playNote) api.audio.playNote(523.25 + s.litCount * 80, 0.12, "triangle");
      }
      s.prevLitCount = s.litCount;

      if (s.litCount === s.lamps.length) {
        s.holdTimer += dt;
        if (s.holdTimer >= s.holdTarget) {
          s.flash = 1;
          for (let i = 0; i < s.lamps.length; i++) {
            spawnBurst(s, s.lamps[i].x, s.lamps[i].y, "#4ade80", 14);
          }
          s.score += 120;
          if (api && api.addScore) api.addScore(120);
          if (api && api.saveDino) api.saveDino(s.lamps.length);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();

          if (s.level + 1 < s.totalLevels) {
            loadLevel(s, s.level + 1);
            s.prevLitCount = s.litCount;
          } else {
            s.done = true;
            if (api && api.setProgress) api.setProgress(1);
            if (api && api.win) {
              api.win("Réseau électrique complet !", {
                dinosSaved: s.totalLevels * 3,
                perfect: (api.remaining || 0) > 15
              });
            }
            return;
          }
        }
      } else {
        s.holdTimer = Math.max(0, s.holdTimer - dt * 1.5);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const lvFrac = (s.litCount / Math.max(1, s.lamps.length)) * 0.7 + (s.holdTimer / s.holdTarget) * 0.3;
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, (s.level + lvFrac) / s.totalLevels));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#0b1a2e");
      bg.addColorStop(1, "#040812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 17, 34, 0.88)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Portée du relais actif / survolé
      const activeRelay = s.dragIdx >= 0 ? s.relays[s.dragIdx] : s.relays[s.selectedIdx];
      if (activeRelay) {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
        ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(activeRelay.x, activeRelay.y, s.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Brouilleurs magnétiques (obstacles)
      for (let i = 0; i < s.blockers.length; i++) {
        const bl = s.blockers[i];
        ctx.save();
        ctx.fillStyle = "rgba(127, 29, 29, 0.55)";
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(252, 165, 165, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bl.x - bl.r * 0.45, bl.y - bl.r * 0.45);
        ctx.lineTo(bl.x + bl.r * 0.45, bl.y + bl.r * 0.45);
        ctx.moveTo(bl.x + bl.r * 0.45, bl.y - bl.r * 0.45);
        ctx.lineTo(bl.x - bl.r * 0.45, bl.y + bl.r * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      // Arcs électriques entre nœuds proches
      for (let i = 0; i < s.edges.length; i++) {
        const e = s.edges[i];
        ctx.save();
        ctx.strokeStyle = e.powered ? "#38bdf8" : "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = e.powered ? 3.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        if (e.powered) {
          const steps = 5;
          const dx = e.b.x - e.a.x;
          const dy = e.b.y - e.a.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          for (let k = 1; k < steps; k++) {
            const t = k / steps;
            const jitter = Math.sin(s.time * 28 + i * 3.1 + k * 4.7) * 5.5;
            ctx.lineTo(e.a.x + dx * t + nx * jitter, e.a.y + dy * t + ny * jitter);
          }
        }
        ctx.lineTo(e.b.x, e.b.y);
        ctx.stroke();
        ctx.restore();
      }

      // Générateur source
      if (s.source) {
        const src = s.source;
        ctx.fillStyle = "#0ea5e9";
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(src.x, src.y, src.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, src.x, src.y - 2, { scale: 0.42, time: s.time });
        }
      }

      // Relais mobiles
      for (let i = 0; i < s.relays.length; i++) {
        const r = s.relays[i];
        const isHeld = i === s.dragIdx;
        const isSel = i === s.selectedIdx;
        ctx.fillStyle = r.powered ? "#0284c7" : "#1e293b";
        ctx.strokeStyle = isHeld ? "#fde047" : (r.powered ? "#7dd3fc" : (isSel ? "#94a3b8" : "#475569"));
        ctx.lineWidth = isHeld ? 3.5 : 2.4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = r.powered ? "#fef08a" : "#64748b";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cocons-lampes cibles
      const holdPct = Math.min(1, s.holdTimer / s.holdTarget);
      for (let i = 0; i < s.lamps.length; i++) {
        const lm = s.lamps[i];
        ctx.fillStyle = lm.powered ? "rgba(74, 222, 128, 0.25)" : "rgba(30, 41, 59, 0.7)";
        ctx.strokeStyle = lm.powered ? "#4ade80" : "#64748b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, lm.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (lm.powered && holdPct > 0) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, lm.r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + holdPct * Math.PI * 2);
          ctx.stroke();
        }
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, lm.x, lm.y + 4, { scale: 0.38, happy: lm.powered, time: s.time });
        }
      }

      // Particules
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(74, 222, 128, ${s.flash * 0.28})`;
        ctx.fillRect(0, 0, VW, VH);
      }
      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🔌 Niveau ${s.level + 1}/${s.totalLevels}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.litCount === s.lamps.length ? "#86efac" : "#bae6fd";
      ctx.fillText(`💡 Cocons ${s.litCount}/${s.lamps.length}`, s.W - 18, tr.hudY);
    }
  });
})();
