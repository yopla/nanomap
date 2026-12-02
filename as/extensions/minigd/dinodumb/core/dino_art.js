// Bibliothèque de dessin cartoon style Dumb Ways to Die — Ambiance Caldeira Volcanique & Armageddon
(function () {
  const OUTLINE = "#180d10";

  const PALETTE = {
    volcanic: { skyTop: "#1f1116", skyBot: "#9a3412", ground: "#261614", crack: "#ff6a2b" },
    meteor_dusk: { skyTop: "#1b1122", skyBot: "#b8381d", ground: "#2b1715", crack: "#ffc73d" },
    ash_storm: { skyTop: "#191724", skyBot: "#5c3034", ground: "#24191c", crack: "#fb923c" },
    lava_sea: { skyTop: "#241117", skyBot: "#9a2c17", ground: "#3d1e14", crack: "#ffc73d" },
    impact_winter: { skyTop: "#181826", skyBot: "#473142", ground: "#282230", crack: "#ff8a4c" },
    sulfur_crater: { skyTop: "#211514", skyBot: "#853816", ground: "#2e1b15", crack: "#f59e0b" },
  };

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function drawEmbers(ctx, W, H, time, count = 16, color = "#ff8a3d") {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = hash01(i + 1.3);
      const ry = hash01(i + 17.7);
      const sp = 28 + hash01(i + 31.1) * 52;
      const y = H - (((ry * H) + time * sp) % (H + 20));
      const sway = Math.sin(time * (2.2 + rx * 2.5) + i) * 14;
      const x = ((rx * W + sway) % W + W) % W;
      const r = 1.8 + hash01(i + 53.9) * 2.6;
      const pulse = 0.45 + 0.55 * Math.sin(time * 7 + i * 1.9);
      ctx.globalAlpha = pulse * 0.85;
      ctx.fillStyle = i % 3 === 0 ? "#ffc73d" : color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAshRain(ctx, W, H, time, wind = 1) {
    ctx.save();
    ctx.strokeStyle = "rgba(254, 215, 170, 0.24)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 28; i++) {
      const sx = hash01(i * 3.1 + 7);
      const sy = hash01(i * 5.7 + 13);
      const sp = 260 + hash01(i + 19) * 180;
      const py = ((sy * H + time * sp) % (H + 40)) - 20;
      const px = (((sx * W + time * sp * 0.35 * wind) % (W + 40)) + W + 40) % (W + 40) - 20;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 10 * wind, py - 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLightning(ctx, x1, y1, x2, y2, seed = 0, glowColor = "#fde047") {
    ctx.save();
    const steps = 6;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      const jitter = (hash01(seed * 19 + i * 7.3) - 0.5) * 44;
      pts.push({ x: bx + jitter, y: by });
    }
    pts.push({ x: x2, y: y2 });

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Halo externe
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 14;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Trait encre
    ctx.globalAlpha = 1;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 9;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Cœur lumineux
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  }

  function drawLavaSurface(ctx, W, H, topY, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, topY, 0, H);
    grad.addColorStop(0, "#ea580c");
    grad.addColorStop(0.35, "#c2410c");
    grad.addColorStop(1, "#7c1d12");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, topY);
    for (let x = 0; x <= W; x += 24) {
      const wy = topY + Math.sin(x * 0.045 + time * 4.5) * 5 + Math.cos(x * 0.09 - time * 3.1) * 2.5;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Crête brillante de lave
    ctx.strokeStyle = "#ffc73d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const wy = topY + Math.sin(x * 0.045 + time * 4.5) * 5 + Math.cos(x * 0.09 - time * 3.1) * 2.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const wy = topY + Math.sin(x * 0.045 + time * 4.5) * 5 + Math.cos(x * 0.09 - time * 3.1) * 2.5;
      if (x === 0) ctx.moveTo(x, wy - 2);
      else ctx.lineTo(x, wy - 2);
    }
    ctx.stroke();

    // Croûtes de basalte + bulles incandescentes
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 112 + time * (i % 2 === 0 ? 14 : -10)) % (W + 80) + W + 80) % (W + 80) - 40;
      const by = topY + 26 + (i % 3) * 26 + Math.sin(time * 4 + i) * 5;
      ctx.fillStyle = "#3d1e14";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(bx, by, 22 + (i % 2) * 8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const bubX = 48 + i * 96;
      const bubY = topY + 18 + Math.sin(time * 5.2 + i * 1.7) * 7;
      const bubR = 7 + Math.max(0, Math.sin(time * 4.2 + i * 2.1)) * 6;
      ctx.fillStyle = "#ffc73d";
      ctx.beginPath();
      ctx.arc(bubX, bubY, bubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAsteroidSky(ctx, W, H, time) {
    ctx.save();
    const ax = W * 0.78 + Math.sin(time * 0.6) * 6;
    const ay = Math.min(H * 0.24, 118 + Math.cos(time * 0.8) * 4);

    // Traînée incandescente diagonale
    const trailGrad = ctx.createLinearGradient(ax + 120, ay - 120, ax - 10, ay + 10);
    trailGrad.addColorStop(0, "rgba(255, 106, 43, 0)");
    trailGrad.addColorStop(0.55, "rgba(255, 106, 43, 0.35)");
    trailGrad.addColorStop(1, "rgba(255, 199, 61, 0.82)");
    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.moveTo(ax - 18, ay - 22);
    ctx.lineTo(ax + 135, ay - 150);
    ctx.lineTo(ax + 155, ay - 120);
    ctx.lineTo(ax + 20, ay + 18);
    ctx.closePath();
    ctx.fill();

    // Halo
    const halo = ctx.createRadialGradient(ax, ay, 8, ax, ay, 52);
    halo.addColorStop(0, "rgba(255, 199, 61, 0.5)");
    halo.addColorStop(1, "rgba(255, 106, 43, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ax, ay, 52, 0, Math.PI * 2);
    ctx.fill();

    // Noyau rocheux
    ctx.fillStyle = "#451a14";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ax, ay, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff6a2b";
    ctx.beginPath();
    ctx.arc(ax - 6, ay + 5, 7, 0, Math.PI * 2);
    ctx.arc(ax + 8, ay - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRock(ctx, x, y, r, rot = 0, molten = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = molten ? "#451a14" : "#3d2622";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    const sides = 7;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rad = r * (0.78 + hash01(i * 4.3 + r) * 0.28);
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (molten) {
      ctx.strokeStyle = "#ff6a2b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.2);
      ctx.lineTo(0, r * 0.08);
      ctx.lineTo(r * 0.4, -r * 0.25);
      ctx.moveTo(0, r * 0.08);
      ctx.lineTo(r * 0.15, r * 0.45);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#6b473e";
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.25, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTornado(ctx, x, baseY, height, width, time) {
    ctx.save();
    const layers = 9;
    for (let i = 0; i < layers; i++) {
      const frac = i / (layers - 1);
      const ly = baseY - frac * height;
      const w = width * (0.24 + frac * 0.76);
      const sway = Math.sin(time * 8 + i * 0.9) * (8 + frac * 14);
      ctx.fillStyle = i % 2 === 0 ? "rgba(61, 30, 20, 0.88)" : "rgba(180, 62, 24, 0.85)";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + sway, ly, w, 12 + frac * 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackground(ctx, W, H, topCol, botCol, groundCol, groundY = 440, opts = {}) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, topCol || PALETTE.volcanic.skyTop);
    grad.addColorStop(1, botCol || PALETTE.volcanic.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, groundY + 4);

    // Lueur de magma à l'horizon
    const glow = ctx.createLinearGradient(0, groundY - 95, 0, groundY);
    glow.addColorStop(0, "rgba(255, 106, 43, 0)");
    glow.addColorStop(1, "rgba(255, 106, 43, 0.28)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, groundY - 95, W, 95);

    if (opts.meteorSky) {
      drawAsteroidSky(ctx, W, H, opts.time || 0);
    }

    // Plan lointain de crêtes & volcan fumant
    ctx.fillStyle = "rgba(24, 12, 14, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W * 0.12, groundY - 58);
    ctx.lineTo(W * 0.25, groundY - 122);
    ctx.lineTo(W * 0.34, groundY - 122);
    ctx.lineTo(W * 0.50, groundY - 38);
    ctx.lineTo(W * 0.72, groundY - 78);
    ctx.lineTo(W * 0.88, groundY - 34);
    ctx.lineTo(W, groundY - 56);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    // Lueur au sommet du volcan lointain
    ctx.fillStyle = "rgba(255, 106, 43, 0.35)";
    ctx.beginPath();
    ctx.ellipse(W * 0.295, groundY - 122, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Second plan de crêtes rocheuses
    ctx.fillStyle = "rgba(38, 20, 18, 0.74)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.18, groundY - 40, W * 0.42, groundY - 14);
    ctx.quadraticCurveTo(W * 0.68, groundY - 52, W, groundY - 12);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    if (opts.ashRain) {
      drawAshRain(ctx, W, groundY, opts.time || 0, opts.wind || 1);
    }

    // Sol basaltique
    ctx.fillStyle = groundCol || PALETTE.volcanic.ground;
    ctx.fillRect(0, groundY, W, H - groundY);

    // Fissures de magma discrètes dans le sol
    if (opts.lavaCracks !== false && H - groundY > 28) {
      ctx.save();
      ctx.strokeStyle = opts.crackColor || "rgba(255, 106, 43, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(42, groundY + 26);
      ctx.lineTo(86, groundY + 38);
      ctx.lineTo(118, groundY + 24);
      ctx.moveTo(W - 140, groundY + 42);
      ctx.lineTo(W - 92, groundY + 28);
      ctx.lineTo(W - 58, groundY + 48);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    if (opts.time !== undefined && opts.embers !== false) {
      drawEmbers(ctx, W, H, opts.time, opts.emberCount || 14);
    }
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

    // Ombre chaude au sol si pas de saut custom
    if (!opts.noShadow) {
      ctx.fillStyle = "rgba(12, 6, 8, 0.42)";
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

    // Petits bras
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
    ctx.fillStyle = "#ff6a2b";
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

    ctx.fillStyle = "#ffc73d";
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
    ctx.fillStyle = "rgba(255, 106, 43, 0.85)";
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.3);
    ctx.lineTo(-r * 2.5 * pulse, -r * 1.4);
    ctx.lineTo(-r * 1.75 * pulse, -r * 0.1);
    ctx.lineTo(-r * 2.25 * pulse, r * 0.7);
    ctx.lineTo(-r * 0.6, r * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 199, 61, 0.85)";
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.2);
    ctx.lineTo(-r * 1.55 * pulse, -r * 0.65);
    ctx.lineTo(-r * 1.35 * pulse, r * 0.25);
    ctx.closePath();
    ctx.fill();

    // Corps rocheux sombre
    ctx.fillStyle = "#451a14";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Veines magma + cratères
    ctx.strokeStyle = "#ff6a2b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0);
    ctx.lineTo(0, r * 0.22);
    ctx.lineTo(r * 0.48, -r * 0.18);
    ctx.stroke();

    ctx.fillStyle = "#261210";
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.25, r * 0.26, 0, Math.PI * 2);
    ctx.arc(r * 0.15, -r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVolcano(ctx, x, y, w = 220, h = 160, rumble = 0, erupting = false, time = 0) {
    ctx.save();
    const rx = rumble > 0 ? Math.sin(time * 48) * rumble * 6 : 0;
    ctx.translate(x + rx, y);

    // Volutes de fumée au-dessus du cratère
    for (let i = 0; i < 3; i++) {
      const cycle = (time * 0.7 + i * 0.33) % 1;
      const sy = -h - 18 - cycle * 64;
      const sx = Math.sin(time * 3 + i * 2) * 14 * cycle;
      ctx.fillStyle = `rgba(120, 72, 64, ${0.42 * (1 - cycle)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 14 + cycle * 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cône volcanique basalte
    ctx.fillStyle = "#33201d";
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

    // Coulées de lave sur le flanc
    ctx.fillStyle = "#ff6a2b";
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, -h + 4);
    ctx.quadraticCurveTo(-w * 0.12, -h * 0.55, -w * 0.22, -h * 0.18);
    ctx.quadraticCurveTo(-w * 0.06, -h * 0.38, w * 0.02, -h + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffc73d";
    ctx.beginPath();
    ctx.moveTo(w * 0.06, -h + 4);
    ctx.quadraticCurveTo(w * 0.14, -h * 0.62, w * 0.18, -h * 0.35);
    ctx.quadraticCurveTo(w * 0.08, -h * 0.55, w * 0.01, -h + 4);
    ctx.closePath();
    ctx.fill();

    // Lave dans le cratère
    ctx.fillStyle = "#ff6a2b";
    ctx.beginPath();
    ctx.ellipse(0, -h, w * 0.17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (erupting) {
      ctx.fillStyle = "#fa3d38";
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
    ctx.fillStyle = "#ff6a2b";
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

    ctx.fillStyle = "#ffc73d";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpeechBubble(ctx, x, y, text, bgColor = "#fff1dc", textColor = OUTLINE) {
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

  function drawStarBurst(ctx, x, y, r, color = "#ffc73d", time = 0) {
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
      : kind === "swipe_down" ? "⬇️ GLISSE BAS"
      : "👆 TAPOTE !";
    drawSpeechBubble(ctx, 0, 0, label, "#ffc73d", OUTLINE);
    ctx.restore();
  }

  window.DinoDumbArt = {
    OUTLINE,
    PALETTE,
    drawBackground,
    drawEmbers,
    drawAshRain,
    drawLightning,
    drawLavaSurface,
    drawAsteroidSky,
    drawRock,
    drawTornado,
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
