// Percussions Zéro-G — Rythme (games/percu_zerog/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 500;
  const TRI_COLORS = ["#f87171", "#38bdf8", "#facc15", "#4ade80", "#c084fc", "#fb923c"];
  const NOTES = [196.0, 246.94, 293.66, 329.63, 392.0, 440.0, 523.25];
  const BEAT_PERIOD = 1.15;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function createTriangle(cx, cy, rad, col) {
    const nodes = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      nodes.push({
        x: cx + Math.cos(a) * rad,
        y: cy + Math.sin(a) * rad,
        vx: (Math.random() - 0.5) * 1.6,
        vy: (Math.random() - 0.5) * 1.6,
        r: rad * 0.34
      });
    }
    const rest = Math.hypot(nodes[0].x - nodes[1].x, nodes[0].y - nodes[1].y);
    return { nodes, rest, col };
  }

  function triggerPadHit(s, padIdx, api) {
    const pad = s.pads[padIdx];
    if (!pad || pad.cd > 0 || s.ended) return;
    pad.cd = 0.24;
    pad.scale = 1.85;
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(NOTES[padIdx % NOTES.length], 0.18, "triangle");
    }

    if (padIdx === s.activePadIdx) {
      const inTiming = s.beatPhase >= 0.58 || s.beatPhase <= 0.16;
      s.hits += 1;
      if (inTiming) s.perfectHits += 1;
      const pts = inTiming ? 30 : 20;
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      if (s.hits % 3 === 0 && api && api.saveDino) {
        s.dinosSaved += 1;
        api.saveDino(1);
      }
      if (api && api.setProgress) api.setProgress(Math.min(1, s.hits / s.targetHits));
      s.ripples.push({ x: pad.x, y: pad.y, r: 18, life: 1, col: inTiming ? "#facc15" : "#4ade80" });
      s.floats.push({ x: pad.x, y: pad.y - 22, text: inTiming ? "PARFAIT !" : "OK +20", life: 0.7, col: inTiming ? "#fde047" : "#86efac" });
      s.activePadIdx = (s.activePadIdx + 1 + Math.floor(Math.random() * 5)) % 7;
      s.beatPhase = 0;

      if (s.hits >= s.targetHits) {
        s.ended = true;
        const bonus = 50 + s.perfectHits * 5;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        api.win("Rythme Zéro-G maîtrisé !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.perfectHits >= Math.ceil(s.targetHits * 0.55)
        });
      }
    } else {
      s.score += 5;
      if (api && api.addScore) api.addScore(5);
      s.ripples.push({ x: pad.x, y: pad.y, r: 12, life: 1, col: "#38bdf8" });
    }
  }

  window.DinoAlienGames.register("percu_zerog", {
    init(env) {
      const p = (env && env.params) || {};
      const targetHits = Math.max(5, Math.floor(Number(p.targetHits) || 14));
      const pads = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
        pads.push({
          x: VW * 0.5 + Math.cos(a) * 164,
          y: VH * 0.5 + Math.sin(a) * 164,
          r: 23,
          scale: 1,
          cd: 0
        });
      }
      const triangles = [
        createTriangle(205, 215, 26, TRI_COLORS[0]),
        createTriangle(295, 205, 24, TRI_COLORS[1]),
        createTriangle(250, 285, 25, TRI_COLORS[2]),
        createTriangle(188, 302, 22, TRI_COLORS[3]),
        createTriangle(312, 295, 23, TRI_COLORS[4]),
        createTriangle(250, 175, 22, TRI_COLORS[5])
      ];
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        targetHits,
        pads,
        triangles,
        ripples: [],
        floats: [],
        activePadIdx: 0,
        beatPhase: 0,
        dragTriIdx: -1,
        dragNodeIdx: -1,
        ptrX: VW * 0.5,
        ptrY: VH * 0.5,
        prevPtrX: VW * 0.5,
        prevPtrY: VH * 0.5,
        hits: 0,
        perfectHits: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      s.beatPhase = (s.beatPhase + dt / BEAT_PERIOD) % 1;

      const lay = getLayout(s, null);
      const vx = Math.max(14, Math.min(VW - 14, (input.x - lay.ox) / (lay.scale || 1)));
      const vy = Math.max(14, Math.min(VH - 14, (input.y - lay.oy) / (lay.scale || 1)));

      s.prevPtrX = s.ptrX;
      s.prevPtrY = s.ptrY;
      s.ptrX = vx;
      s.ptrY = vy;

      if (input.justDown) {
        // Direct tap on active pad (or any pad)
        let hitPad = false;
        for (let pi = 0; pi < s.pads.length; pi++) {
          const pad = s.pads[pi];
          const extra = pi === s.activePadIdx ? 26 : 12;
          if (Math.hypot(vx - pad.x, vy - pad.y) <= pad.r + extra) {
            triggerPadHit(s, pi, api);
            hitPad = true;
            break;
          }
        }
        if (!hitPad) {
          let bestTi = -1;
          let bestNi = -1;
          let bestD = 38;
          for (let ti = 0; ti < s.triangles.length; ti++) {
            const tr = s.triangles[ti];
            for (let ni = 0; ni < tr.nodes.length; ni++) {
              const nd = tr.nodes[ni];
              const d = Math.hypot(nd.x - vx, nd.y - vy);
              if (d < bestD) {
                bestD = d;
                bestTi = ti;
                bestNi = ni;
              }
            }
          }
          s.dragTriIdx = bestTi;
          s.dragNodeIdx = bestNi;
        }
      }

      if (input.justUp || !input.down) {
        if (s.dragTriIdx >= 0 && s.dragNodeIdx >= 0) {
          const nd = s.triangles[s.dragTriIdx].nodes[s.dragNodeIdx];
          nd.vx += (s.ptrX - s.prevPtrX) * 0.45;
          nd.vy += (s.ptrY - s.prevPtrY) * 0.45;
        }
        s.dragTriIdx = -1;
        s.dragNodeIdx = -1;
      }

      // Keyboard controls: action hits active pad in rhythm + impulses triangles
      if (input.justKeys && input.justKeys.action) {
        triggerPadHit(s, s.activePadIdx, api);
        for (const t of s.triangles) {
          const ang = Math.random() * Math.PI * 2;
          for (const nd of t.nodes) {
            nd.vx += Math.cos(ang) * 4.2;
            nd.vy += Math.sin(ang) * 4.2;
          }
        }
      }
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if ((kx !== 0 || ky !== 0) && s.triangles.length > 0) {
        for (const nd of s.triangles[0].nodes) {
          nd.vx += kx * 14 * dt;
          nd.vy += ky * 14 * dt;
        }
      }

      if (s.dragTriIdx >= 0 && s.dragNodeIdx >= 0) {
        const nd = s.triangles[s.dragTriIdx].nodes[s.dragNodeIdx];
        nd.vx = (s.ptrX - nd.x) * 0.35;
        nd.vy = (s.ptrY - nd.y) * 0.35;
      }

      for (const p of s.pads) {
        if (p.scale > 1) p.scale = Math.max(1, p.scale - 3.5 * dt);
        if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
      }

      // Spring triangle physics
      const fScale = dt * 60;
      for (const t of s.triangles) {
        for (let i = 0; i < 3; i++) {
          const a = t.nodes[i];
          const b = t.nodes[(i + 1) % 3];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const f = (d - t.rest) * 0.08 * Math.min(1.5, fScale);
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          a.vx += fx;
          a.vy += fy;
          b.vx -= fx;
          b.vy -= fy;
        }
        for (const nd of t.nodes) {
          nd.vx *= 0.992;
          nd.vy *= 0.992;
          const sp = Math.hypot(nd.vx, nd.vy);
          if (sp > 12) {
            nd.vx *= 12 / sp;
            nd.vy *= 12 / sp;
          }
          nd.x += nd.vx * fScale;
          nd.y += nd.vy * fScale;

          if (nd.x < 14 + nd.r) { nd.x = 14 + nd.r; nd.vx = Math.abs(nd.vx) * 0.95; }
          if (nd.x > VW - 14 - nd.r) { nd.x = VW - 14 - nd.r; nd.vx = -Math.abs(nd.vx) * 0.95; }
          if (nd.y < 14 + nd.r) { nd.y = 14 + nd.r; nd.vy = Math.abs(nd.vy) * 0.95; }
          if (nd.y > VH - 14 - nd.r) { nd.y = VH - 14 - nd.r; nd.vy = -Math.abs(nd.vy) * 0.95; }

          for (let pi = 0; pi < s.pads.length; pi++) {
            const pad = s.pads[pi];
            const dx = nd.x - pad.x;
            const dy = nd.y - pad.y;
            const dist = Math.hypot(dx, dy);
            const minD = nd.r + pad.r;
            if (dist < minD && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              nd.x = pad.x + nx * minD;
              nd.y = pad.y + ny * minD;
              const vn = nd.vx * nx + nd.vy * ny;
              if (vn < 0) {
                nd.vx -= 2.05 * vn * nx;
                nd.vy -= 2.05 * vn * ny;
              }
              triggerPadHit(s, pi, api);
              if (s.ended) return;
            }
          }
        }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].r += 75 * dt;
        s.ripples[i].life -= 2.6 * dt;
        if (s.ripples[i].life <= 0) s.ripples.splice(i, 1);
      }
      for (let i = s.floats.length - 1; i >= 0; i--) {
        s.floats[i].y -= 28 * dt;
        s.floats[i].life -= dt;
        if (s.floats[i].life <= 0) s.floats.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#080b18";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#060914";
      ctx.fillRect(0, 0, VW, VH);

      // Orbit ring
      ctx.strokeStyle = "#1e3a5f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(VW * 0.5, VH * 0.5, 164, 0, Math.PI * 2);
      ctx.stroke();

      // Center dino DJ mascot
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, VW * 0.5, VH * 0.5, { scale: 0.55, doodle: false, time: s.time, mood: "happy" });
      }

      // 7 Percussion pads
      for (let i = 0; i < s.pads.length; i++) {
        const p = s.pads[i];
        const isActive = i === s.activePadIdx;
        const rad = p.r * p.scale;
        ctx.fillStyle = isActive ? "rgba(250, 204, 21, 0.38)" : "rgba(248, 113, 113, 0.16)";
        ctx.strokeStyle = isActive ? "#facc15" : "#f87171";
        ctx.lineWidth = isActive ? 3.5 : 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isActive) {
          // Closing timing ring
          const ringR = p.r + (1 - s.beatPhase) * 38;
          const inWindow = s.beatPhase >= 0.58 || s.beatPhase <= 0.16;
          ctx.strokeStyle = inWindow ? "#4ade80" : "rgba(250, 204, 21, 0.78)";
          ctx.lineWidth = inWindow ? 3.5 : 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Elastic spring triangles
      for (const t of s.triangles) {
        ctx.strokeStyle = "rgba(203, 213, 225, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.nodes[0].x, t.nodes[0].y);
        ctx.lineTo(t.nodes[1].x, t.nodes[1].y);
        ctx.lineTo(t.nodes[2].x, t.nodes[2].y);
        ctx.closePath();
        ctx.stroke();
        for (const nd of t.nodes) {
          ctx.fillStyle = t.col;
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, nd.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (s.dragTriIdx >= 0 && s.dragNodeIdx >= 0) {
        const nd = s.triangles[s.dragTriIdx].nodes[s.dragNodeIdx];
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(nd.x, nd.y);
        ctx.lineTo(s.ptrX, s.ptrY);
        ctx.stroke();
      }

      for (const rp of s.ripples) {
        ctx.strokeStyle = rp.col;
        ctx.globalAlpha = Math.max(0, rp.life);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const fl of s.floats) {
        ctx.fillStyle = fl.col;
        ctx.globalAlpha = Math.max(0, fl.life / 0.7);
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);

      ctx.restore();

      // HUD
      ctx.fillStyle = "#fef9c3";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🥁 ${s.hits}/${s.targetHits}   ✨ ${s.perfectHits}   ⭐ ${s.score}`, 18, lay.hudY);
    }
  });
})();
