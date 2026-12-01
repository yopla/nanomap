// Bibliothèque de dessin cartoon style Dumb Ways to Die pour dinosaures
(function () {
  const OUTLINE = "#1e1b2e";

  function drawBackground(ctx, W, H, topCol, botCol, groundCol, groundY = 440) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, topCol || "#7dd3fc");
    grad.addColorStop(1, botCol || "#fef08a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, groundY + 4);

    // Collines douces en arrière-plan
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.25, groundY - 55, W * 0.55, groundY - 12);
    ctx.quadraticCurveTo(W * 0.8, groundY - 46, W, groundY - 10);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    // Sol
    ctx.fillStyle = groundCol || "#86efac";
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();
  }

  function drawBeanDino(ctx, x, y, opts = {}) {
    const species = opts.species || "trex";
    const color = opts.color || "#6ee7b7";
    const bellyColor = opts.bellyColor || "#fef9c3";
    const scale = opts.scale !== undefined ? opts.scale : 1;
    const flipX = opts.flipX ? -1 : 1;
    const mood = opts.mood || "happy";
    const t = opts.time || 0;
    const angle = opts.angle || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale * flipX, scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Ombre au sol si pas de saut custom
    if (!opts.noShadow) {
      ctx.fillStyle = "rgba(30, 27, 46, 0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 52, 34, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const wobble = mood === "panic" ? Math.sin(t * 28) * 3 : (mood === "sneak" ? Math.sin(t * 10) * 1.5 : Math.sin(t * 5) * 1.5);

    // Queue selon espèce
    ctx.fillStyle = mood === "crispy" ? "#374151" : (mood === "frozen" ? "#93c5fd" : color);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.5;
    if (species === "bronto" || species === "plesio") {
      ctx.beginPath();
      ctx.moveTo(-26, 20);
      ctx.quadraticCurveTo(-68, 22, -74, 4);
      ctx.quadraticCurveTo(-56, 36, -24, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (species === "ankylo") {
      ctx.beginPath();
      ctx.moveTo(-26, 22);
      ctx.lineTo(-64, 16);
      ctx.lineTo(-64, 28);
      ctx.lineTo(-24, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(-68, 21, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species !== "ptero") {
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.quadraticCurveTo(-58, 12 + wobble, -62, -4 + wobble);
      ctx.quadraticCurveTo(-48, 32, -22, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Crête / Plaques / Ailes arrière
    if (species === "stego" || species === "spino") {
      const plates = species === "spino" ? 4 : 5;
      for (let i = 0; i < plates; i++) {
        const px = -24 + i * 11;
        const py = -34 - Math.sin((i / (plates - 1)) * Math.PI) * 12;
        ctx.fillStyle = species === "spino" ? "#fb7185" : "#fbbf24";
        ctx.beginPath();
        if (species === "spino") {
          ctx.arc(px, py + 6, 11, Math.PI, 0);
        } else {
          ctx.moveTo(px - 7, py + 12);
          ctx.lineTo(px, py - 4);
          ctx.lineTo(px + 7, py + 12);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
      }
    } else if (species === "ptero") {
      const flap = Math.sin(t * 16) * 18;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(-56, -24 + flap, -66, 6 + flap * 0.6);
      ctx.quadraticCurveTo(-38, 16, -16, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Pattes
    const step = mood === "panic" ? Math.sin(t * 24) * 7 : (mood === "sneak" ? Math.sin(t * 9) * 5 : 0);
    ctx.fillStyle = mood === "crispy" ? "#374151" : color;
    ctx.beginPath();
    ctx.roundRect(-20, 32 + step * 0.5, 13, 19, 6);
    ctx.roundRect(7, 32 - step * 0.5, 13, 19, 6);
    ctx.fill();
    ctx.stroke();

    // Corps haricot (Bean body)
    const bodyCol = mood === "crispy" ? "#4b5563" : (mood === "frozen" ? "#bae6fd" : color);
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    if (species === "bronto") {
      ctx.roundRect(-30, -24, 60, 68, 30);
    } else {
      ctx.roundRect(-32, -40 + wobble * 0.3, 64, 82, 32);
    }
    ctx.fill();
    ctx.stroke();

    // Cou long pour bronto / plesio
    if (species === "bronto" || species === "plesio") {
      ctx.beginPath();
      ctx.roundRect(-10, -76, 30, 58, 15);
      ctx.fill();
      ctx.stroke();
    }

    // Ventre clair
    ctx.fillStyle = mood === "crispy" ? "#6b7280" : bellyColor;
    ctx.beginPath();
    ctx.ellipse(6, 14, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tête / Accessoires d'espèce
    const headY = (species === "bronto" || species === "plesio") ? -62 : -22 + wobble * 0.3;
    const headX = (species === "bronto" || species === "plesio") ? 8 : 6;

    if (species === "triceratops") {
      // Collerette & cornes
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(-14, headY - 6, 22, Math.PI * 0.7, Math.PI * 1.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.moveTo(22, headY - 8);
      ctx.lineTo(42, headY - 18);
      ctx.lineTo(28, headY - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(24, headY + 4);
      ctx.lineTo(38, headY - 1);
      ctx.lineTo(26, headY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (species === "para") {
      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.moveTo(-4, headY - 14);
      ctx.lineTo(-32, headY - 30);
      ctx.lineTo(-14, headY - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (species === "ptero") {
      // Bec + crête
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(24, headY - 4);
      ctx.lineTo(52, headY + 4);
      ctx.lineTo(22, headY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-6, headY - 16);
      ctx.lineTo(-26, headY - 26);
      ctx.lineTo(-10, headY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Petits bras T-Rex / Raptor
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (mood === "panic") {
      ctx.moveTo(24, 4);
      ctx.lineTo(42, -14 + Math.sin(t * 26) * 5);
      ctx.moveTo(-22, 6);
      ctx.lineTo(-38, -12 - Math.sin(t * 26) * 5);
    } else {
      ctx.moveTo(24, 6);
      ctx.lineTo(36, 13);
    }
    ctx.stroke();

    // Yeux expressifs
    const eyeLX = headX - 8;
    const eyeRX = headX + 12;
    const eyeY = headY;
    if (mood === "dead" || mood === "crispy") {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.5;
      for (const ex of [eyeLX, eyeRX]) {
        ctx.beginPath();
        ctx.moveTo(ex - 5, eyeY - 5);
        ctx.lineTo(ex + 5, eyeY + 5);
        ctx.moveTo(ex + 5, eyeY - 5);
        ctx.lineTo(ex - 5, eyeY + 5);
        ctx.stroke();
      }
    } else if (mood === "cool") {
      ctx.fillStyle = "#111827";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(eyeLX - 8, eyeY - 6, 15, 11, 3);
      ctx.roundRect(eyeRX - 6, eyeY - 6, 15, 11, 3);
      ctx.fill();
      ctx.stroke();
    } else if (mood === "dizzy") {
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      for (const [idx, ex] of [eyeLX, eyeRX].entries()) {
        ctx.beginPath();
        ctx.arc(ex, eyeY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(ex + Math.cos(t * 10 + idx) * 2.5, eyeY + Math.sin(t * 10 + idx) * 2.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
      }
    } else {
      const rEye = mood === "panic" ? 8.5 : 7;
      for (const ex of [eyeLX, eyeRX]) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ex, eyeY, rEye, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(ex + 1.5, eyeY, mood === "panic" ? 2.4 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bouche
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    if (mood === "panic" || mood === "chomp") {
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.ellipse(headX + 3, headY + 15, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Petites dents blanches
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(headX - 3, headY + 9);
      ctx.lineTo(headX, headY + 14);
      ctx.lineTo(headX + 3, headY + 9);
      ctx.moveTo(headX + 4, headY + 9);
      ctx.lineTo(headX + 7, headY + 14);
      ctx.lineTo(headX + 10, headY + 9);
      ctx.fill();
    } else if (mood === "happy" || mood === "cool") {
      ctx.beginPath();
      ctx.arc(headX + 2, headY + 11, 7, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (mood === "sneeze") {
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY + 14);
      ctx.quadraticCurveTo(headX + 3, headY + 10, headX + 10, headY + 14);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY + 14);
      ctx.lineTo(headX + 9, headY + 14);
      ctx.stroke();
    }

    // Aile avant pour ptéro
    if (species === "ptero") {
      const flap = Math.sin(t * 16) * 18;
      ctx.fillStyle = color;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.quadraticCurveTo(-48, 2 + flap, -58, 24 + flap * 0.5);
      ctx.quadraticCurveTo(-30, 26, -6, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFlame(ctx, x, y, scale = 1, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const flicker = Math.sin(time * 24 + x) * 4;
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.quadraticCurveTo(-20, -14, -4 + flicker * 0.4, -28);
    ctx.quadraticCurveTo(6, -12, 10, -24 - flicker * 0.3);
    ctx.quadraticCurveTo(22, -6, 15, 10);
    ctx.quadraticCurveTo(0, 18, -16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-7, -8, 1 + flicker * 0.3, -15);
    ctx.quadraticCurveTo(9, -5, 8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMeteor(ctx, x, y, r = 28, angle = 0, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Traînée de feu
    const pulse = 1 + Math.sin(time * 22) * 0.14;
    ctx.fillStyle = "rgba(249, 115, 22, 0.78)";
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.3);
    ctx.lineTo(-r * 2.4 * pulse, -r * 1.4);
    ctx.lineTo(-r * 1.7 * pulse, -r * 0.1);
    ctx.lineTo(-r * 2.2 * pulse, r * 0.7);
    ctx.lineTo(-r * 0.6, r * 0.85);
    ctx.closePath();
    ctx.fill();

    // Corps rocheux
    ctx.fillStyle = "#78350f";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cratères
    ctx.fillStyle = "#451a03";
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.25, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.15, -r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVolcano(ctx, x, y, w = 220, h = 160, rumble = 0, erupting = false, time = 0) {
    ctx.save();
    const rx = rumble > 0 ? Math.sin(time * 48) * rumble * 6 : 0;
    ctx.translate(x + rx, y);

    // Cône volcanique
    ctx.fillStyle = "#57534e";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, 0);
    ctx.lineTo(-w * 0.18, -h);
    ctx.lineTo(w * 0.18, -h);
    ctx.lineTo(w * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lave dans le cratère
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.ellipse(0, -h, w * 0.17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (erupting) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-w * 0.12, -h);
      ctx.quadraticCurveTo(-w * 0.25, -h - 90, -w * 0.35, -h - 60);
      ctx.lineTo(0, -h - 110);
      ctx.lineTo(w * 0.35, -h - 60);
      ctx.quadraticCurveTo(w * 0.25, -h - 90, w * 0.12, -h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawExplosion(ctx, x, y, r, progress) {
    ctx.save();
    ctx.translate(x, y);
    const s = Math.sin(Math.min(1, progress) * Math.PI * 0.85) * r;
    const spikes = 12;
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes;
      const rad = i % 2 === 0 ? s : s * 0.56;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpeechBubble(ctx, x, y, text, bgColor = "#ffffff", textColor = OUTLINE) {
    ctx.save();
    ctx.font = "900 18px system-ui, sans-serif";
    const w = Math.max(84, ctx.measureText(text).width + 26);
    const h = 38;
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  function drawStarBurst(ctx, x, y, r, color = "#fde047", time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.6);
    ctx.fillStyle = color;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    const pts = 10;
    for (let i = 0; i < pts * 2; i++) {
      const a = (i * Math.PI) / pts;
      const rad = i % 2 === 0 ? r : r * 0.62;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGestureBadge(ctx, x, y, kind, time = 0) {
    ctx.save();
    const bob = Math.sin(time * 8) * 5;
    ctx.translate(x, y + bob);
    const label = kind === "rub" ? "↔️ FROTTE !"
      : kind === "hold" ? "👇 MAINTIENS"
      : kind === "dont" ? "🚫 TOUCHE PAS !"
      : kind === "swipe_up" ? "⬆️ GLISSE HAUT"
      : "👆 TAPOTE !";
    drawSpeechBubble(ctx, 0, 0, label, "#fef08a", OUTLINE);
    ctx.restore();
  }

  window.DinoDumbArt = {
    OUTLINE,
    drawBackground,
    drawBeanDino,
    drawFlame,
    drawMeteor,
    drawVolcano,
    drawExplosion,
    drawSpeechBubble,
    drawStarBurst,
    drawGestureBadge,
  };
})();
