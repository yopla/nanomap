// Rendu Stick/Doodle pour l'orchestrateur DinoDumb (games/dinodumb/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("dinodumb", function (ctx, s, api) {
    const drawMicro = s.currentMeta && window.DinoAlienMicroDoodles.get(s.currentMeta.id);
    const microApi = {
      W: s.W,
      H: s.H,
      safeTop: Math.max(108, Number((api && api.safeTop) || s.safeTop) || 108),
      time: s.time,
      elapsed: s.elapsed,
      duration: s.duration,
      remaining: Math.max(0, s.duration - s.elapsed),
      outcome: s.outcome,
      art: window.DinoDumbArt,
      doodleArt: window.DinoDumbDoodleArt
    };

    if (typeof drawMicro === "function") {
      drawMicro(ctx, s.microState, microApi);
    } else {
      window.DinoDumbDoodleArt.drawPaperBg(ctx, s.W, s.H, s.H * 0.75);
    }

    ctx.save();
    ctx.font = "900 15px monospace";
    ctx.fillStyle = "#14161a";
    ctx.textAlign = "left";
    ctx.fillText("DINOS:" + s.wonCount + "/" + s.microTotal + "  VIES:" + s.lives, 22, Math.round(microApi.safeTop + 20));
    ctx.restore();

    if (s.phase === "banner" && s.currentMeta) {
      const L = s.bannerLayout || {
        cx: s.W * 0.5,
        cy: Math.max(Math.max(108, Number(s.safeTop) || 108) + 115, s.H * 0.47),
        bw: Math.min(s.W - 28, 620),
        bh: 210,
        btnX: -110,
        btnY: 42,
        btnW: 220,
        btnH: 46
      };
      s._bannerRot = 0;
      const bx = L.cx - L.bw * 0.5;
      const by = L.cy - L.bh * 0.5;
      ctx.save();
      ctx.fillStyle = "#eceff3";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3;
      ctx.fillRect(bx, by, L.bw, L.bh);
      ctx.strokeRect(bx, by, L.bw, L.bh);
      ctx.fillStyle = "#14161a";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.font = "900 26px monospace";
      ctx.fillText(s.currentMeta.verb || s.currentMeta.title, L.cx, L.cy - L.bh * 0.22, L.bw - 24);
      ctx.font = "700 15px monospace";
      ctx.fillText(s.currentMeta.gesture || "", L.cx, L.cy - L.bh * 0.02, L.bw - 24);
      // Barre de timer de présentation (Doodle)
      if (!s.bannerNoTimer) {
        const ratio = Math.max(0, Math.min(1, s.phaseTimer / Math.max(0.1, s.bannerTotal || 1.4)));
        const barW = Math.max(100, L.bw - 48);
        const barH = 12;
        const barX = L.cx - barW * 0.5;
        const barY = L.cy + L.bh * 0.06;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = s.bannerPaused ? "#94a3b8" : "#14161a";
        ctx.fillRect(barX, barY, barW * ratio, barH);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#14161a";
        ctx.strokeRect(barX, barY, barW, barH);
      }
      // Bouton OK (Doodle)
      const okX = L.cx + L.btnX;
      const okY = L.cy + L.btnY;
      ctx.fillStyle = "#14161a";
      ctx.fillRect(okX + 3, okY + 4, L.btnW, L.btnH);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3;
      ctx.fillRect(okX, okY, L.btnW, L.btnH);
      ctx.strokeRect(okX, okY, L.btnW, L.btnH);
      ctx.fillStyle = "#14161a";
      ctx.font = s.bannerPaused ? "900 15px monospace" : "900 20px monospace";
      ctx.textBaseline = "middle";
      ctx.fillText(s.bannerPaused ? "[ ⏸ OK (JOUER) ]" : "[ OK ]", L.cx, okY + L.btnH * 0.5 + 1, L.btnW - 16);
      ctx.restore();
    } else if (s.phase === "result") {
      const won = s.outcome === "win";
      for (const p of (s.resultParticles || [])) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.strokeStyle = won ? "#16a34a" : "#dc2626";
        ctx.lineWidth = 2;
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      }
      const hasItems = won && s.lastGainedItems && s.lastGainedItems.length > 0;
      const boxH = hasItems ? 172 : 96;
      const elapsed = Math.max(0, (s.resultDur || 1.15) - (s.phaseTimer || 0));
      ctx.save();
      ctx.fillStyle = "#f4f6f8";
      ctx.strokeStyle = won ? "#16a34a" : "#dc2626";
      ctx.lineWidth = 4;
      ctx.fillRect(42, s.H * 0.47 - boxH * 0.5, s.W - 84, boxH);
      ctx.strokeRect(42, s.H * 0.47 - boxH * 0.5, s.W - 84, boxH);
      ctx.fillStyle = won ? "#16a34a" : "#dc2626";
      ctx.textAlign = "center";
      ctx.font = "900 26px monospace";
      ctx.fillText((won ? "OK: " : "RATE: ") + s.resultMsg, s.W * 0.5, s.H * 0.47 - boxH * 0.5 + 46);
      if (hasItems && window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawMicroRewardBadges === "function") {
        window.DinoAlienVisuals.drawMicroRewardBadges(ctx, s.lastGainedItems, {
          cx: s.W * 0.5,
          cy: s.H * 0.47 + 22,
          maxW: s.W - 104,
          elapsed,
          doodle: true
        });
      }
      ctx.restore();
    }
  });
})();
