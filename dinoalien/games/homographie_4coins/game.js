// Calibreur 4 Coins — Holo-Grille (games/homographie_4coins/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getBounds(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const padX = Math.max(24, W * 0.06);
    const areaTop = top + 46;
    const areaBottom = H - 28;
    const areaW = Math.max(180, W - padX * 2);
    const areaH = Math.max(200, areaBottom - areaTop);
    const cx = padX + areaW * 0.5;
    const cy = areaTop + areaH * 0.52;
    const span = Math.min(areaW, areaH) * 0.42;
    return { top, hudY: Math.round(top + 22), padX, areaTop, areaBottom, areaW, areaH, cx, cy, span };
  }

  function bilinear(pts, u, v) {
    const p0 = pts[0], p1 = pts[1], p2 = pts[2], p3 = pts[3];
    const a = (1 - u) * (1 - v);
    const b = u * (1 - v);
    const c = u * v;
    const d = (1 - u) * v;
    return {
      x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
      y: a * p0.y + b * p1.y + c * p2.y + d * p3.y
    };
  }

  function buildStage(stageIdx, W, H, safeTop) {
    const b = getBounds(W, H, safeTop);
    const r = b.span;
    let targetRel;
    let label;
    if (stageIdx === 0) {
      // Trapèze
      label = "Trapèze";
      targetRel = [
        { x: -0.62, y: -0.78 },
        { x: 0.62, y: -0.78 },
        { x: 0.95, y: 0.78 },
        { x: -0.95, y: 0.78 }
      ];
    } else if (stageIdx === 1) {
      // Losange penché
      label = "Losange penché";
      targetRel = [
        { x: 0.06, y: -0.92 },
        { x: 0.92, y: -0.14 },
        { x: -0.06, y: 0.92 },
        { x: -0.92, y: 0.14 }
      ];
    } else {
      // Perspective
      label = "Perspective";
      targetRel = [
        { x: -0.88, y: -0.46 },
        { x: 0.56, y: -0.92 },
        { x: 0.92, y: 0.68 },
        { x: -0.52, y: 0.88 }
      ];
    }
    const targets = targetRel.map((pt) => ({ x: b.cx + pt.x * r, y: b.cy + pt.y * r }));
    const initScale = 0.68;
    const handles = [
      { x: b.cx - r * initScale, y: b.cy - r * initScale },
      { x: b.cx + r * initScale, y: b.cy - r * initScale },
      { x: b.cx + r * initScale, y: b.cy + r * initScale },
      { x: b.cx - r * initScale, y: b.cy + r * initScale }
    ];
    return { label, targets, handles };
  }

  function computeAccuracy(handles, targets, span) {
    let sum = 0;
    for (let i = 0; i < 4; i++) {
      sum += Math.hypot(handles[i].x - targets[i].x, handles[i].y - targets[i].y);
    }
    const avg = sum / 4;
    const ref = Math.max(80, span * 1.15);
    return Math.max(0, Math.min(1, 1 - avg / ref));
  }

  function drawHoloGrid(ctx, pts, steps, strokeCol, fillCol, dashed) {
    ctx.save();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = dashed ? 2 : 1.8;
    if (dashed) ctx.setLineDash([7, 5]);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = bilinear(pts, t, 0);
      const b = bilinear(pts, t, 1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const c = bilinear(pts, 0, t);
      const d = bilinear(pts, 1, t);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  window.DinoAlienGames.register("homographie_4coins", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const b = getBounds(W, H, safeTop);
      const st = buildStage(0, W, H, safeTop);
      return {
        W, H, safeTop,
        stage: 0,
        targetStages: Math.max(1, Math.floor(Number(p.targetStages) || 3)),
        threshold: Math.max(0.8, Math.min(0.98, Number(p.threshold) || 0.9)),
        gridSteps: Math.max(3, Math.floor(Number(p.gridSteps) || 4)),
        stageLabel: st.label,
        targets: st.targets,
        handles: st.handles,
        dragIdx: -1,
        selectedIdx: 0,
        accuracy: computeAccuracy(st.handles, st.targets, b.span),
        lockT: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const oldB = getBounds(oldW || s.W || W, oldH || s.H || H, safeTop);
      const newB = getBounds(W, H, safeTop);
      const scale = oldB.span > 0 ? newB.span / oldB.span : 1;
      s.W = W;
      s.H = H;
      s.safeTop = safeTop;
      for (let i = 0; i < 4; i++) {
        s.targets[i].x = newB.cx + (s.targets[i].x - oldB.cx) * scale;
        s.targets[i].y = newB.cy + (s.targets[i].y - oldB.cy) * scale;
        s.handles[i].x = Math.max(18, Math.min(W - 18, newB.cx + (s.handles[i].x - oldB.cx) * scale));
        s.handles[i].y = Math.max(newB.areaTop, Math.min(newB.areaBottom, newB.cy + (s.handles[i].y - oldB.cy) * scale));
      }
      s.accuracy = computeAccuracy(s.handles, s.targets, newB.span);
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      s.safeTop = safeTop;
      const b = getBounds(s.W, s.H, safeTop);

      // Souris / Tactile : glisser une des 4 poignées
      if (input.justDown) {
        let best = -1;
        let bestD = 38;
        for (let i = 0; i < 4; i++) {
          const d = Math.hypot(input.x - s.handles[i].x, input.y - s.handles[i].y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        s.dragIdx = best;
        if (best >= 0) {
          s.selectedIdx = best;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }
      if (input.down && s.dragIdx >= 0) {
        s.handles[s.dragIdx].x = Math.max(18, Math.min(s.W - 18, input.x));
        s.handles[s.dragIdx].y = Math.max(b.areaTop, Math.min(b.areaBottom, input.y));
      }
      if (input.justUp) {
        s.dragIdx = -1;
      }

      // Clavier : Espace change la poignée active, flèches déplacent la poignée
      if (input.justKeys && input.justKeys.action) {
        s.selectedIdx = (s.selectedIdx + 1) % 4;
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }
      if (input.keys) {
        const kSpd = Math.max(170, b.span * 1.15);
        const h = s.handles[s.selectedIdx];
        if (input.keys.left) h.x = Math.max(18, h.x - kSpd * dt);
        if (input.keys.right) h.x = Math.min(s.W - 18, h.x + kSpd * dt);
        if (input.keys.up) h.y = Math.max(b.areaTop, h.y - kSpd * dt);
        if (input.keys.down) h.y = Math.min(b.areaBottom, h.y + kSpd * dt);
      }

      s.accuracy = computeAccuracy(s.handles, s.targets, b.span);
      const overallProgress = (s.stage + Math.min(1, s.accuracy / s.threshold)) / s.targetStages;
      if (api && api.setProgress) api.setProgress(Math.min(0.99, overallProgress));

      if (s.accuracy >= s.threshold) {
        s.lockT += dt;
        if (s.lockT >= 0.25) {
          const pts = 110;
          s.score += pts;
          s.dinosSaved += 1;
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.saveDino) api.saveDino(1);
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          s.stage += 1;
          if (s.stage >= s.targetStages) {
            s.ended = true;
            if (api && api.setProgress) api.setProgress(1);
            const perfect = s.time <= 22;
            if (api && api.win) api.win("3 hologrammes dinos alignés !", { score: s.score, dinosSaved: s.dinosSaved, perfect });
            return;
          }
          const next = buildStage(s.stage, s.W, s.H, safeTop);
          s.stageLabel = next.label;
          s.targets = next.targets;
          s.handles = next.handles;
          s.dragIdx = -1;
          s.lockT = 0;
          s.accuracy = computeAccuracy(s.handles, s.targets, b.span);
        }
      } else {
        s.lockT = 0;
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const b = getBounds(s.W, s.H, safeTop);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#120826");
      g.addColorStop(1, "#090d1f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cible en pointillés
      drawHoloGrid(ctx, s.targets, s.gridSteps, "rgba(250,204,21,0.65)", "rgba(250,204,21,0.08)", true);
      for (let i = 0; i < 4; i++) {
        const tp = s.targets[i];
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), tp.x, tp.y);
      }

      // Grille holographique déformée + dino au centre bilinéaire
      const locked = s.accuracy >= s.threshold;
      const strokeCol = locked ? "#4ade80" : "#c084fc";
      const fillCol = locked ? "rgba(74,222,128,0.18)" : "rgba(168,85,247,0.16)";
      drawHoloGrid(ctx, s.handles, s.gridSteps, strokeCol, fillCol, false);

      const center = bilinear(s.handles, 0.5, 0.5);
      const quadDiag = Math.hypot(s.handles[2].x - s.handles[0].x, s.handles[2].y - s.handles[0].y);
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, center.x, center.y, {
          scale: Math.max(0.45, Math.min(1.15, quadDiag / 220)),
          color: locked ? "#4ade80" : "#c084fc",
          mood: locked ? "happy" : "normal",
          time: s.time
        });
      }

      // 4 poignées lumineuses
      for (let i = 0; i < 4; i++) {
        const hp = s.handles[i];
        const active = i === s.dragIdx || i === s.selectedIdx;
        ctx.save();
        ctx.fillStyle = locked ? "#4ade80" : (active ? "#fde047" : "#a855f7");
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = active ? 3 : 2;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, active ? 15 : 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#090d1f";
        ctx.font = "900 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), hp.x, hp.y + 0.5);
        ctx.restore();
      }

      // HUD sous safeTop
      const pct = Math.round(s.accuracy * 100);
      ctx.fillStyle = locked ? "#4ade80" : "#e9d5ff";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("📐 " + (s.stage + 1) + "/" + s.targetStages + " (" + s.stageLabel + ")  •  " + pct + "%", b.padX, b.hudY);
    }
  });
})();
