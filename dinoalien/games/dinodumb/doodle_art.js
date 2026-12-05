// Helpers dessin Stick/Doodle (fond gris, traits noir/blanc, primitives simples)
(function () {
  const DArt = (window.DinoDumbDoodleArt = window.DinoDumbDoodleArt || {});
  const BG = "#d8dce2";
  const INK = "#14161a";
  const PAPER_LIGHT = "#eceff3";
  const ACCENT_GOOD = "#16a34a";
  const ACCENT_BAD = "#dc2626";

  DArt.BG = BG;
  DArt.INK = INK;
  DArt.ACCENT_GOOD = ACCENT_GOOD;
  DArt.ACCENT_BAD = ACCENT_BAD;

  DArt.drawPaperBg = function (ctx, W, H, groundY) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    // Légères lignes de carnet grises
    ctx.strokeStyle = "rgba(20,22,26,0.08)";
    ctx.lineWidth = 1;
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    if (typeof groundY === "number") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(W, groundY);
      ctx.stroke();
    }
  };

  DArt.drawDino = function (ctx, x, y, opts = {}) {
    if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
      window.DinoAlienVisuals.drawDino(ctx, x, y, Object.assign({ doodle: true }, opts));
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = PAPER_LIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  DArt.drawAlien = function (ctx, x, y, opts = {}) {
    if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawAlienHero === "function") {
      window.DinoAlienVisuals.drawAlienHero(ctx, x, y, Object.assign({ doodle: true }, opts));
    }
  };

  DArt.drawFlame = function (ctx, x, y, scale, time) {
    const s = scale || 1;
    const wob = Math.sin(time * 16) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#f4f6f8";
    ctx.strokeStyle = ACCENT_BAD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -30 + wob);
    ctx.lineTo(14, 14);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  DArt.drawMeteor = function (ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = PAPER_LIGHT;
    ctx.strokeStyle = ACCENT_BAD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.4);
    ctx.lineTo(r * 0.4, r * 0.4);
    ctx.moveTo(r * 0.4, -r * 0.4);
    ctx.lineTo(-r * 0.4, r * 0.4);
    ctx.stroke();
    ctx.restore();
  };

  DArt.drawEgg = function (ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  DArt.drawLabel = function (ctx, x, y, text, color) {
    ctx.save();
    ctx.font = "900 17px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color || INK;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
})();
