// Alien multi-angles et mini-bulles d'action évolutives (config/biomes/crash_pnc/crash_pnc_alien.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function getAlienScaleForScene(sceneId) {
    if (sceneId === "engine") return 1.55; // Contre-plongée : alien plus proche au premier plan
    if (sceneId === "lab") return 1.52;
    if (sceneId === "cockpit" || sceneId === "bridge") return 1.08; // Plongée zénithale : vue de dessus 3/4
    return 1.24; // Plan large latéral
  }

  function getAlienHitRadius(state) {
    return 44 * getAlienScaleForScene(state.scene);
  }

  function hitTestAlien(vx, vy, state) {
    const dx = vx - state.alien.x;
    const dy = vy - (state.alien.y - 24 * getAlienScaleForScene(state.scene));
    return Math.hypot(dx, dy) <= getAlienHitRadius(state);
  }

  function drawAlienInScene(ctx, state, timeSec) {
    const a = state.alien;
    const sc = getAlienScaleForScene(state.scene);
    const isTopDown = state.scene === "cockpit" || state.scene === "bridge";
    const isLowAngle = state.scene === "engine" || state.scene === "lab";
    const danceJump = a.pose === "dance" ? Math.abs(Math.sin(timeSec * 8)) * 16 : 0;
    const coughShake = a.pose === "cough" ? Math.sin(timeSec * 36) * 2.5 : 0;
    const stride = Math.sin(a.walkCycle) * 7;
    const bob = Math.abs(Math.cos(a.walkCycle)) * 3;
    const dir = a.facing >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(a.x + coughShake, a.y - danceJump);
    ctx.scale(sc, sc);

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(0, 8 + danceJump * 0.5, 22, isTopDown ? 15 : 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle click invitation / hover aura around alien
    if (state.hoveredAlien || state.hasNewBubbleBadge || state.bubblesOpen) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
      ctx.strokeStyle = state.bubblesOpen
        ? "rgba(56, 242, 230, 0.85)"
        : (state.hasNewBubbleBadge
          ? `rgba(255, 183, 3, ${(0.45 + pulse * 0.45).toFixed(2)})`
          : "rgba(110, 245, 210, 0.7)");
      ctx.lineWidth = state.hoveredAlien ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, 29 + pulse * 3, isTopDown ? 22 + pulse * 2 : 11 + pulse * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isTopDown) {
      // Plongée zénithale : corps compact vu de 3/4 dessus
      ctx.fillStyle = "#2e3857";
      ctx.beginPath();
      ctx.arc(-8, 6 + stride * 0.4, 5.5, 0, Math.PI * 2);
      ctx.arc(8, 6 - stride * 0.4, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Backpack behind
      ctx.fillStyle = "#3d5c85";
      ctx.beginPath();
      ctx.arc(-dir * 5, 4, 11, 0, Math.PI * 2);
      ctx.fill();

      // Torso
      ctx.fillStyle = "#527aa8";
      ctx.beginPath();
      ctx.arc(0, -4 - bob * 0.4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#293d5c";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Arms
      ctx.fillStyle = "#6bdb6b";
      ctx.beginPath();
      ctx.arc(-14, -4 - stride * 0.4, 4.8, 0, Math.PI * 2);
      ctx.arc(14, -4 + stride * 0.4, 4.8, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = "#5cd661";
      ctx.beginPath();
      ctx.arc(dir * 2, -16 - bob * 0.5, 13, 0, Math.PI * 2);
      ctx.fill();

      // Antennae
      const sway = Math.sin(timeSec * 4.5) * 2.5;
      for (const side of [-1, 1]) {
        ctx.strokeStyle = "#47b852";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(dir * 2 + side * 6, -24);
        ctx.lineTo(dir * 2 + side * 11 + sway, -36);
        ctx.stroke();
        ctx.fillStyle = state.radarPulse > 0 ? "#38f2e6" : "#d1ff6b";
        ctx.beginPath();
        ctx.arc(dir * 2 + side * 11 + sway, -36, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyes
      ctx.fillStyle = "#0f1424";
      ctx.beginPath();
      ctx.arc(dir * 5 - 4.5, -18, 3.5, 0, Math.PI * 2);
      ctx.arc(dir * 5 + 4.5, -18, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(dir * 5 - 5.2, -19, 1.2, 0, Math.PI * 2);
      ctx.arc(dir * 5 + 3.8, -19, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Standing side/3-4 silhouette (Crater lateral or Engine low-angle)
      // Feet
      ctx.fillStyle = "#2e3857";
      ctx.beginPath();
      ctx.ellipse(-7 + stride * 0.6, 2, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(7 - stride * 0.6, 2, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Backpack
      ctx.fillStyle = "#3d5c85";
      roundRectPath(ctx, -dir * 16 - 5, -28 - bob, 14, 22, 6);
      ctx.fill();

      // Torso
      ctx.fillStyle = "#527aa8";
      ctx.beginPath();
      ctx.ellipse(0, -16 - bob, 14, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#293d5c";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Raised arms if dancing or scanning
      const armLift = (a.pose === "dance" || a.pose === "scan") ? -14 : 0;
      ctx.fillStyle = "#6bdb6b";
      ctx.beginPath();
      ctx.arc(-14, -15 - bob + armLift - stride * 0.4, 4.6, 0, Math.PI * 2);
      ctx.arc(14, -15 - bob + armLift + stride * 0.4, 4.6, 0, Math.PI * 2);
      ctx.fill();

      // Held wrench visual if carried and inspecting
      if (state.hasWrench && a.pose === "tool") {
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dir * 14, -18 - bob);
        ctx.lineTo(dir * 28, -28 - bob);
        ctx.stroke();
      }

      // Head
      const headY = -36 - bob;
      ctx.fillStyle = "#5cd661";
      ctx.beginPath();
      ctx.arc(dir * 2, headY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(136, 248, 130, 0.72)";
      ctx.beginPath();
      ctx.arc(dir * 1 - 2, headY - 3, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Antennae
      const sway = Math.sin(timeSec * 4.5 + a.walkCycle * 0.4) * 2.5;
      for (const side of [-1, 1]) {
        const bx = dir * 2 + side * 6;
        const by = headY - 10;
        const tx = bx + side * 5 + sway;
        const ty = by - 12;
        ctx.strokeStyle = "#47b852";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = state.radarPulse > 0 ? "#38f2e6" : "#d1ff6b";
        ctx.beginPath();
        ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyes (in low-angle Engine view, alien looks slightly upward toward the core)
      if (!isLowAngle || dir !== 0) {
        const blink = a.blinkTimer > 0 && a.blinkTimer < 0.12;
        const eyeY = headY + (isLowAngle ? -3.5 : 0);
        const ex1 = dir * 4 - 4.5;
        const ex2 = dir * 4 + 4.5;
        if (blink) {
          ctx.strokeStyle = "#0f1424";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ex1 - 3, eyeY);
          ctx.lineTo(ex1 + 3, eyeY);
          ctx.moveTo(ex2 - 3, eyeY);
          ctx.lineTo(ex2 + 3, eyeY);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#0f1424";
          ctx.beginPath();
          ctx.arc(ex1, eyeY, 3.6, 0, Math.PI * 2);
          ctx.arc(ex2, eyeY, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex1 - 1, eyeY - 1.2, 1.3, 0, Math.PI * 2);
          ctx.arc(ex2 - 1, eyeY - 1.2, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Antenna radar wave effect
    if (state.radarPulse > 0) {
      const k = 1 - (state.radarPulse % 1);
      ctx.strokeStyle = `rgba(56, 242, 230, ${(Math.min(1, state.radarPulse) * (1 - k) * 0.7).toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -48, 12 + k * 72, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Badge prompting the player that new bubbles evolved
    if (state.hasNewBubbleBadge && !state.bubblesOpen) {
      const floatY = Math.sin(timeSec * 4) * 3;
      ctx.save();
      ctx.translate(22, -56 + floatY);
      ctx.fillStyle = "rgba(18, 14, 34, 0.92)";
      ctx.strokeStyle = "#ffb703";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💭", 0, 1);
      ctx.restore();
    }

    ctx.restore();
  }

  function computeBubbleLayouts(state, timeSec) {
    const bubbles = typeof state._getAlienBubbles === "function"
      ? state._getAlienBubbles(state)
      : C.stateMod.getAlienBubbles(state);
    const anim = state.bubblesAnim;
    if (anim <= 0.01 || bubbles.length === 0) return [];

    const sc = getAlienScaleForScene(state.scene);
    const anchorX = state.alien.x;
    const anchorY = state.alien.y - 68 * sc;
    const radius = 92 + (bubbles.length > 3 ? 12 : 0);
    const count = bubbles.length;
    const span = count >= 4 ? Math.PI * 0.92 : Math.PI * 0.76;
    const startAngle = -Math.PI * 0.5 - span * 0.5;
    const step = count > 1 ? span / (count - 1) : 0;

    const layouts = [];
    for (let i = 0; i < count; i++) {
      const b = bubbles[i];
      const ang = count === 1 ? -Math.PI * 0.5 : startAngle + i * step;
      const floatOff = Math.sin(timeSec * 3.2 + i * 1.4) * 3;
      const rawX = anchorX + Math.cos(ang) * radius * anim;
      const rawY = anchorY + Math.sin(ang) * (radius * 0.88) * anim + floatOff;
      const w = 108;
      const h = 40;
      const cx = Math.max(70 + w * 0.5, Math.min(C.stateMod.STAGE_W - 70 - w * 0.5, rawX));
      const cy = Math.max(96 + h * 0.5, Math.min(C.stateMod.STAGE_H - 96 - h * 0.5, rawY));
      layouts.push({
        ...b,
        cx,
        cy,
        w,
        h,
        anchorX,
        anchorY,
        alpha: Math.min(1, anim * 1.25),
      });
    }
    return layouts;
  }

  function drawAlienBubbles(ctx, state, timeSec) {
    // Remembered holographic code bubble when alien activates "Code"
    if (state.codeHoloTimer > 0) {
      const sc = getAlienScaleForScene(state.scene);
      const hx = state.alien.x;
      const hy = state.alien.y - 108 * sc + Math.sin(timeSec * 4) * 4;
      const alpha = Math.min(1, state.codeHoloTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(12, 18, 34, 0.92)";
      roundRectPath(ctx, hx - 86, hy - 26, 172, 52, 18);
      ctx.fill();
      ctx.strokeStyle = "#38f2e6";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.font = "900 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const glyphs = state._glyphs || C.stateMod.GLYPHS;
      const targetCode = state._targetCode || C.stateMod.TARGET_CODE;
      for (let i = 0; i < 3; i++) {
        const g = glyphs[targetCode[i]];
        ctx.fillStyle = g.color;
        ctx.fillText(g.symbol, hx - 46 + i * 46, hy);
      }
      ctx.restore();
    }

    const layouts = computeBubbleLayouts(state, timeSec);
    if (layouts.length === 0) return;

    for (const b of layouts) {
      const isHover = state.hoveredBubbleId === b.id;
      const scale = isHover ? 1.08 : 1.0;

      ctx.save();
      ctx.globalAlpha = b.alpha;

      // Mini thought-bubble connector dots (o O)
      for (let d = 1; d <= 2; d++) {
        const t = d * 0.28;
        const dx = b.anchorX + (b.cx - b.anchorX) * t;
        const dy = b.anchorY + (b.cy - b.anchorY) * t;
        ctx.fillStyle = "rgba(24, 18, 44, 0.9)";
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2 + d * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Bubble pill
      ctx.translate(b.cx, b.cy);
      ctx.scale(scale, scale);

      ctx.fillStyle = isHover ? "rgba(28, 22, 54, 0.98)" : "rgba(16, 12, 34, 0.92)";
      roundRectPath(ctx, -b.w * 0.5, -b.h * 0.5, b.w, b.h, 20);
      ctx.fill();

      ctx.strokeStyle = isHover ? "#ffffff" : b.accent;
      ctx.lineWidth = isHover ? 2.6 : 2;
      ctx.stroke();

      ctx.font = "16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(b.icon, -b.w * 0.5 + 11, 1);

      ctx.fillStyle = "#f4f7ff";
      ctx.font = "800 12.5px system-ui, -apple-system, sans-serif";
      ctx.fillText(b.label, -b.w * 0.5 + 34, 1);

      ctx.restore();
    }
  }

  function hitTestAlienBubbles(vx, vy, state, timeSec) {
    const layouts = computeBubbleLayouts(state, timeSec);
    for (let i = layouts.length - 1; i >= 0; i--) {
      const b = layouts[i];
      if (
        vx >= b.cx - b.w * 0.54 &&
        vx <= b.cx + b.w * 0.54 &&
        vy >= b.cy - b.h * 0.56 &&
        vy <= b.cy + b.h * 0.56
      ) {
        return b;
      }
    }
    return null;
  }

  C.alienRenderer = {
    getAlienHitRadius,
    hitTestAlien,
    drawAlienInScene,
    computeBubbleLayouts,
    drawAlienBubbles,
    hitTestAlienBubbles,
  };
})();
