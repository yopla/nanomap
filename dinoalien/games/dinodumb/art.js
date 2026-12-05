// Helpers dessin cartoon pour DinoDumb (games/dinodumb/art.js)
(function () {
  const Art = (window.DinoDumbArt = window.DinoDumbArt || {});
  const OUTLINE = "#180d10";
  Art.OUTLINE = OUTLINE;

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  Art.drawBackground = function (ctx, W, H, topCol, botCol, groundCol, groundY, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, groundY + 4);

    // Lueur de magma à l'horizon
    const glow = ctx.createLinearGradient(0, groundY - 95, 0, groundY);
    glow.addColorStop(0, "rgba(255, 106, 43, 0)");
    glow.addColorStop(1, "rgba(255, 106, 43, 0.32)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, groundY - 95, W, 95);

    // Crêtes lointaines & volcan fumant (style DinoDumb Assemblage)
    ctx.fillStyle = "rgba(24, 12, 14, 0.48)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W * 0.12, groundY - 56);
    ctx.lineTo(W * 0.25, groundY - 120);
    ctx.lineTo(W * 0.34, groundY - 120);
    ctx.lineTo(W * 0.50, groundY - 38);
    ctx.lineTo(W * 0.72, groundY - 76);
    ctx.lineTo(W * 0.88, groundY - 34);
    ctx.lineTo(W, groundY - 54);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 106, 43, 0.38)";
    ctx.beginPath();
    ctx.ellipse(W * 0.295, groundY - 120, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Second plan de crêtes rocheuses
    ctx.fillStyle = "rgba(38, 20, 18, 0.76)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.18, groundY - 38, W * 0.42, groundY - 14);
    ctx.quadraticCurveTo(W * 0.68, groundY - 50, W, groundY - 12);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    // Sol basaltique + fissures de magma
    ctx.fillStyle = groundCol;
    ctx.fillRect(0, groundY, W, H - groundY);
    if (H - groundY > 28) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 106, 43, 0.48)";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(42, groundY + 24);
      ctx.lineTo(86, groundY + 36);
      ctx.lineTo(118, groundY + 22);
      ctx.moveTo(W - 140, groundY + 38);
      ctx.lineTo(W - 92, groundY + 26);
      ctx.lineTo(W - 58, groundY + 44);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    // Braises d'ambiance légères (60fps)
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const rx = hash01(i + 1.1);
      const ry = hash01(i + 13.7);
      const sp = 28 + hash01(i + 29.3) * 42;
      const y = groundY - (((ry * groundY) + time * sp) % (groundY + 20));
      const x = ((rx * W + Math.sin(time * 2 + i) * 12) % W + W) % W;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 6 + i);
      ctx.fillStyle = i % 3 === 0 ? "#fde047" : "#fb923c";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  Art.drawDino = function (ctx, x, y, opts = {}) {
    if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
      window.DinoAlienVisuals.drawDino(ctx, x, y, Object.assign({ doodle: false }, opts));
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = opts.color || "#4ade80";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  Art.drawAlien = function (ctx, x, y, opts = {}) {
    if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawAlienHero === "function") {
      window.DinoAlienVisuals.drawAlienHero(ctx, x, y, Object.assign({ doodle: false }, opts));
    }
  };

  Art.drawFlame = function (ctx, x, y, scale, time) {
    const s = scale || 1;
    const flick = Math.sin(time * 18) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -32 + flick);
    ctx.quadraticCurveTo(22, -6, 14, 18);
    ctx.quadraticCurveTo(0, 26, -14, 18);
    ctx.quadraticCurveTo(-22, -6, 0, -32 + flick);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(0, -14 - flick * 0.5);
    ctx.quadraticCurveTo(10, 2, 6, 15);
    ctx.quadraticCurveTo(0, 20, -6, 15);
    ctx.quadraticCurveTo(-10, 2, 0, -14 - flick * 0.5);
    ctx.fill();
    ctx.restore();
  };

  Art.drawMeteor = function (ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = "#fb923c";
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#57534e";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = r * (0.85 + 0.2 * Math.sin(i * 2.4));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Art.drawEgg = function (ctx, x, y, scale, cracked) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.arc(-5, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(6, 5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    if (cracked) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(3, 4);
      ctx.lineTo(12, -2);
      ctx.stroke();
    }
    ctx.restore();
  };

  Art.drawSpeech = function (ctx, x, y, text, bg) {
    ctx.save();
    ctx.font = "900 18px system-ui, sans-serif";
    const w = Math.max(84, ctx.measureText(text).width + 26);
    ctx.fillStyle = bg || "#fef3c7";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, y - 22, w, 38, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = OUTLINE;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y - 3);
    ctx.restore();
  };
})();
