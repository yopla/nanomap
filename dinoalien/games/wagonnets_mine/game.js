// Wagonnets de la Mine — Aiguillages Folklore (games/wagonnets_mine/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 560;
  const VH = 440;

  const DEPOTS = [
    { id: 0, nodeId: 4, col: "#38bdf8", glow: "rgba(56,189,248,0.28)", icon: "💎", label: "Éther", folk: "Kobold" },
    { id: 1, nodeId: 5, col: "#fbbf24", glow: "rgba(251,191,36,0.28)", icon: "🪙", label: "Or", folk: "Leprechaun" },
    { id: 2, nodeId: 6, col: "#f472b6", glow: "rgba(244,114,182,0.28)", icon: "🍄", label: "Spore", folk: "Nisse" },
    { id: 3, nodeId: 7, col: "#4ade80", glow: "rgba(74,222,128,0.28)", icon: "🍀", label: "Jade", folk: "Korrigane" }
  ];

  const NODES = [
    { id: 0, x: 46,  y: 220, isSwitch: false },
    { id: 1, x: 170, y: 220, isSwitch: true, keyHint: "1" },
    { id: 2, x: 325, y: 125, isSwitch: true, keyHint: "2" },
    { id: 3, x: 325, y: 315, isSwitch: true, keyHint: "3" },
    { id: 4, x: 500, y: 74,  isSwitch: false, depot: 0 },
    { id: 5, x: 500, y: 172, isSwitch: false, depot: 1 },
    { id: 6, x: 500, y: 268, isSwitch: false, depot: 2 },
    { id: 7, x: 500, y: 366, isSwitch: false, depot: 3 }
  ];

  const EDGES = [
    [0, 1],
    [1, 2], [1, 3],
    [2, 4], [2, 5],
    [3, 6], [3, 7]
  ];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(180, s.H - playTop - 16);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, playTop, scale, ox, oy };
  }

  function edgeLen(ei) {
    const e = EDGES[ei];
    return Math.hypot(NODES[e[1]].x - NODES[e[0]].x, NODES[e[1]].y - NODES[e[0]].y) || 1;
  }

  function posOnEdge(ei, t) {
    const a = NODES[EDGES[ei][0]];
    const b = NODES[EDGES[ei][1]];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      ang: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 125;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55,
        maxLife: 0.55,
        col
      });
    }
  }

  function toggleSwitch(s, nodeId, api) {
    const sw = s.switches[nodeId];
    if (!sw) return;
    sw.idx = (sw.idx + 1) % sw.outEdges.length;
    sw.flash = 1.0;
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(nodeId === 1 ? 392 : (nodeId === 2 ? 494 : 587), 0.08, "triangle");
    }
  }

  function spawnCart(s) {
    const depotId = Math.floor(Math.random() * DEPOTS.length);
    const d = DEPOTS[depotId];
    s.carts.push({
      edge: 0,
      t: 0,
      depotId,
      col: d.col,
      icon: d.icon,
      speed: s.cartSpeed * (0.94 + Math.min(0.28, s.delivered * 0.015)),
      bob: Math.random() * Math.PI * 2
    });
  }

  window.DinoAlienGames.register("wagonnets_mine", {
    init(env) {
      const p = (env && env.params) || {};
      const switches = {};
      for (const n of NODES) {
        if (!n.isSwitch) continue;
        const outEdges = [];
        for (let i = 0; i < EDGES.length; i++) {
          if (EDGES[i][0] === n.id) outEdges.push(i);
        }
        switches[n.id] = { outEdges, idx: 0, flash: 0 };
      }
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        switches,
        selectedSwitch: 1,
        carts: [],
        particles: [],
        popups: [],
        delivered: 0,
        targetDelivered: Math.max(6, Math.floor(Number(p.targetDelivered) || 15)),
        errors: 0,
        maxErrors: Math.max(2, Math.floor(Number(p.maxErrors) || 3)),
        cartSpeed: Number(p.cartSpeed) || 108,
        spawnTimer: 0.25,
        time: 0,
        shakeT: 0,
        dinosSaved: 0,
        done: false
      };
      spawnCart(s);
      return s;
    },

    resize(s, W, H) {
      s.W = Math.max(1, Number(W) || s.W || 600);
      s.H = Math.max(1, Number(H) || s.H || 600);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.shakeT > 0) s.shakeT = Math.max(0, s.shakeT - dt);
      for (const id of [1, 2, 3]) {
        if (s.switches[id].flash > 0) s.switches[id].flash = Math.max(0, s.switches[id].flash - dt * 3.5);
      }

      const tr = getTransform(s, api);
      const vxPtr = (input.x - tr.ox) / tr.scale;
      const vyPtr = (input.y - tr.oy) / tr.scale;

      // Pointer tap on switches (generous radius)
      if (input.justDown) {
        let bestId = -1;
        let bestD = 90;
        for (const n of NODES) {
          if (!n.isSwitch) continue;
          const d = Math.hypot(vxPtr - n.x, vyPtr - n.y);
          if (d < bestD) {
            bestD = d;
            bestId = n.id;
          }
        }
        if (bestId >= 0) {
          s.selectedSwitch = bestId;
          toggleSwitch(s, bestId, api);
        }
      }

      // Keyboard bonus: arrows select switch, action toggles
      if (input.justKeys) {
        if (input.justKeys.left) s.selectedSwitch = 1;
        if (input.justKeys.up) s.selectedSwitch = 2;
        if (input.justKeys.down) s.selectedSwitch = 3;
        if (input.justKeys.right) s.selectedSwitch = s.selectedSwitch === 1 ? 2 : (s.selectedSwitch === 2 ? 3 : 1);
        if (input.justKeys.action) toggleSwitch(s, s.selectedSwitch, api);
      }

      // Spawn carts at mine entrance
      s.spawnTimer -= dt;
      const interval = Math.max(1.45, 2.25 - s.delivered * 0.045);
      if (s.spawnTimer <= 0 && s.carts.length < 4) {
        spawnCart(s);
        s.spawnTimer = interval;
      }

      // Advance carts
      for (let i = s.carts.length - 1; i >= 0; i--) {
        const c = s.carts[i];
        c.bob += dt * 10;
        const len = edgeLen(c.edge);
        c.t += (c.speed * dt) / len;
        if (c.t >= 1) {
          const endNodeId = EDGES[c.edge][1];
          const sw = s.switches[endNodeId];
          if (sw) {
            c.edge = sw.outEdges[sw.idx];
            c.t = 0;
          } else {
            const node = NODES[endNodeId];
            const depIdx = node.depot;
            if (depIdx === c.depotId) {
              s.delivered += 1;
              if (api && api.addScore) api.addScore(15);
              if (s.delivered % 3 === 0) {
                s.dinosSaved += 1;
                if (api && api.saveDino) api.saveDino(1);
              }
              if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
              spawnParticles(s, node.x, node.y, c.col, 14);
              s.popups.push({ x: node.x - 14, y: node.y - 16, text: "+15", col: "#4ade80", life: 0.75 });
            } else {
              s.errors += 1;
              s.shakeT = 0.28;
              if (api && api.audio && api.audio.playNote) api.audio.playNote(140, 0.2, "sawtooth");
              spawnParticles(s, node.x, node.y, "#ef4444", 16);
              s.popups.push({ x: node.x - 16, y: node.y - 16, text: "ERREUR!", col: "#f87171", life: 0.9 });
            }
            s.carts.splice(i, 1);
          }
        }
      }

      // Particles & popups
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pp = s.popups[i];
        pp.y -= 26 * dt;
        pp.life -= dt;
        if (pp.life <= 0) s.popups.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.delivered / s.targetDelivered));
      }

      if (s.errors >= s.maxErrors && !s.done) {
        s.done = true;
        if (api && api.fail) {
          api.fail("Trop de wagonnets déroutés !", { dinosSaved: s.dinosSaved });
        }
      } else if (s.delivered >= s.targetDelivered && !s.done) {
        s.done = true;
        const bonus = Math.round(Math.max(0, Number(api && api.remaining) || 0) * 4);
        if (api && api.addScore && bonus > 0) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.win) {
          api.win("Mine folklore approvisionnée !", {
            dinosSaved: s.dinosSaved + 1,
            perfect: s.errors === 0
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      // Fond caverne folklore
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#121024");
      bg.addColorStop(1, "#080b14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      const sxOff = s.shakeT > 0 ? Math.sin(s.time * 55) * 4 : 0;
      ctx.translate(tr.ox + sxOff, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Cadre mine
      ctx.fillStyle = "rgba(18, 22, 38, 0.88)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.32)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Traverses de bois sous les rails + voies
      for (let i = 0; i < EDGES.length; i++) {
        const a = NODES[EDGES[i][0]];
        const b = NODES[EDGES[i][1]];
        const sw = s.switches[a.id];
        const active = !sw || sw.outEdges[sw.idx] === i;
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const len = edgeLen(i);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);

        ctx.strokeStyle = active ? "rgba(180, 130, 80, 0.45)" : "rgba(100, 116, 139, 0.18)";
        ctx.lineWidth = 3;
        for (let d = 14; d < len - 10; d += 18) {
          const px = a.x + Math.cos(ang) * d;
          const py = a.y + Math.sin(ang) * d;
          ctx.beginPath();
          ctx.moveTo(px - nx * 8, py - ny * 8);
          ctx.lineTo(px + nx * 8, py + ny * 8);
          ctx.stroke();
        }

        ctx.strokeStyle = active ? "#38bdf8" : "#24324a";
        ctx.lineWidth = active ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Tunnel d'entrée + Héros Alien
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(NODES[0].x, NODES[0].y, 24, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, NODES[0].x + 2, NODES[0].y - 42, { scale: 0.65, time: s.time });
      }

      // Dépôts folklore à droite
      for (const d of DEPOTS) {
        const n = NODES[d.nodeId];
        ctx.fillStyle = d.glow;
        ctx.strokeStyle = d.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(n.x - 16, n.y - 26, 56, 52, 10) : ctx.rect(n.x - 16, n.y - 26, 56, 52);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.icon, n.x + 12, n.y - 4);
        ctx.fillStyle = d.col;
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.fillText(d.folk, n.x + 12, n.y + 17);
      }

      // Aiguillages SPAWN interactifs
      for (const n of NODES) {
        if (!n.isSwitch) continue;
        const sw = s.switches[n.id];
        const isSel = s.selectedSwitch === n.id;
        ctx.fillStyle = sw.flash > 0.1 ? "#1e3a5f" : "#0f172a";
        ctx.strokeStyle = isSel ? "#fde047" : "#38bdf8";
        ctx.lineWidth = isSel ? 3 : 2.2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let k = 0; k < sw.outEdges.length; k++) {
          const pos = posOnEdge(sw.outEdges[k], 0.1);
          const active = k === sw.idx;
          ctx.strokeStyle = active ? "#4ade80" : "#475569";
          ctx.lineWidth = active ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(n.x + Math.cos(pos.ang) * (active ? 16 : 11), n.y + Math.sin(pos.ang) * (active ? 16 : 11));
          ctx.stroke();
        }
      }

      // Wagonnets
      for (const c of s.carts) {
        const p = posOnEdge(c.edge, c.t);
        const bobY = Math.sin(c.bob) * 1.4;
        ctx.save();
        ctx.translate(p.x, p.y + bobY);
        ctx.rotate(p.ang);
        ctx.fillStyle = c.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.fillRect(-14, -10, 28, 20);
        ctx.strokeRect(-14, -10, 28, 20);
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-8, 10, 3.5, 0, Math.PI * 2);
        ctx.arc(8, 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.font = "13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(c.icon, p.x, p.y + bobY - 1);
      }

      // Particules & Popups
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const pp of s.popups) {
        ctx.globalAlpha = Math.min(1, pp.life * 2);
        ctx.fillStyle = pp.col;
        ctx.font = "800 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.fillStyle = "#fef3c7";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🚂 Livrés ${s.delivered}/${s.targetDelivered}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.errors >= s.maxErrors - 1 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`⚠️ Erreurs ${s.errors}/${s.maxErrors}`, s.W - 18, tr.hudY);
    }
  });
})();
