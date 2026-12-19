// Moteur de rendu vectoriel + déformation marionnette courbe + spritesheets + Alien/Dinos (runtime/visuals_renderer.js)
(function () {
  const sheetImgCache = new Map();
  let lib = { visuals: {} };
  let anims = { animations: {} };
  let sheets = { sheets: [] };

  function setData(vLib, aLib, sLib) {
    if (vLib && typeof vLib === "object") lib = vLib;
    if (aLib && typeof aLib === "object") anims = aLib;
    if (sLib && typeof sLib === "object") sheets = sLib;
  }

  function subdividePolyline(pts, closed, maxSegLen) {
    const out = [];
    const n = pts.length;
    if (n < 2) return pts;
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.ceil(dist / maxSegLen));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }

  // Déformation marionnette vectorielle : utilise H2PuppetMLS (Rigide/Similitude/Affine) si présent, sinon repli RBF gaussien
  function applyPuppetPins(pts, pins, softness, pinOffsets, mode) {
    if (!Array.isArray(pins) || pins.length === 0) return pts;
    const mls = typeof window !== "undefined" ? window.H2PuppetMLS : (typeof globalThis !== "undefined" ? globalThis.H2PuppetMLS : null);
    if (mls && mode !== "rbf") {
      const mlsPins = pins.map((p) => {
        const off = pinOffsets && p.id && pinOffsets[p.id] ? pinOffsets[p.id] : [0, 0];
        const rx = Number(p.rx) || 0;
        const ry = Number(p.ry) || 0;
        return {
          rx,
          ry,
          x: rx + (Number(p.dx) || 0) + (Number(off[0]) || 0),
          y: ry + (Number(p.dy) || 0) + (Number(off[1]) || 0),
          rotDeg: Number(p.rotDeg) || 0,
          scale: p.scale !== undefined ? Number(p.scale) : 1,
          weight: p.weight !== undefined ? Number(p.weight) : 1
        };
      });
      const controls = mls.expandPins(mlsPins);
      return mls.deformPoints(pts, controls, mode || "rigid", 1.4);
    }

    const soft = Math.max(8, Number(softness) || 26);
    const twoSoft2 = 2 * soft * soft;
    const resolved = pins.map((p) => {
      const off = pinOffsets && p.id && pinOffsets[p.id] ? pinOffsets[p.id] : [0, 0];
      return {
        rx: Number(p.rx) || 0,
        ry: Number(p.ry) || 0,
        dx: (Number(p.dx) || 0) + (Number(off[0]) || 0),
        dy: (Number(p.dy) || 0) + (Number(off[1]) || 0)
      };
    });
    return pts.map(([vx, vy]) => {
      let sumW = 0;
      let dx = 0;
      let dy = 0;
      for (const p of resolved) {
        const d2 = (vx - p.rx) * (vx - p.rx) + (vy - p.ry) * (vy - p.ry);
        const w = Math.exp(-d2 / twoSoft2);
        sumW += w;
        dx += p.dx * w;
        dy += p.dy * w;
      }
      if (sumW < 0.0001) return [vx, vy];
      const blend = Math.min(1, sumW);
      return [vx + (dx / sumW) * blend, vy + (dy / sumW) * blend];
    });
  }

  function buildLayerPoints(layer) {
    const t = layer.type || "rect";
    if (t === "rect") {
      const hw = (Number(layer.w) || 40) * 0.5;
      const hh = (Number(layer.h) || 40) * 0.5;
      return { closed: true, pts: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]] };
    }
    if (t === "ellipse") {
      const rx = Number(layer.rx) || 20;
      const ry = Number(layer.ry) || 20;
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
      }
      return { closed: true, pts };
    }
    if (t === "polygon") {
      return { closed: layer.closed !== false, pts: Array.isArray(layer.pts) ? layer.pts : [] };
    }
    if (t === "bezier") {
      const nodes = Array.isArray(layer.nodes) ? layer.nodes : [];
      const closed = layer.closed !== false;
      const pts = [];
      const count = closed ? nodes.length : Math.max(0, nodes.length - 1);
      for (let i = 0; i < count; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        const p0x = Number(a.x) || 0, p0y = Number(a.y) || 0;
        const p1x = p0x + (Number(a.outX) || 0), p1y = p0y + (Number(a.outY) || 0);
        const p3x = Number(b.x) || 0, p3y = Number(b.y) || 0;
        const p2x = p3x + (Number(b.inX) || 0), p2y = p3y + (Number(b.inY) || 0);
        for (let s = 0; s < 10; s++) {
          const u = s / 10;
          const m = 1 - u;
          pts.push([
            m * m * m * p0x + 3 * m * m * u * p1x + 3 * m * u * u * p2x + u * u * u * p3x,
            m * m * m * p0y + 3 * m * m * u * p1y + 3 * m * u * u * p2y + u * u * u * p3y
          ]);
        }
      }
      if (!closed && nodes.length > 0) {
        const last = nodes[nodes.length - 1];
        pts.push([Number(last.x) || 0, Number(last.y) || 0]);
      }
      return { closed, pts };
    }
    return { closed: true, pts: [] };
  }

  function drawVisual(ctx, visualId, x, y, opts = {}) {
    const vis = lib && lib.visuals ? lib.visuals[visualId] : null;
    if (!vis || !Array.isArray(vis.layers)) return false;
    const doodle = Boolean(opts.doodle);
    const scale = Number(opts.scale) || 1;
    const flipX = opts.flipX ? -1 : 1;
    const layerOverrides = opts.layerOverrides || {};

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flipX, scale);

    for (const layer of vis.layers) {
      if (!layer || layer.visible === false) continue;
      const ov = layerOverrides[layer.name] || {};
      const lx = ov.x !== undefined ? ov.x : (Number(layer.x) || 0);
      const ly = ov.y !== undefined ? ov.y : (Number(layer.y) || 0);
      const lrot = ((ov.rot !== undefined ? ov.rot : (Number(layer.rot) || 0)) * Math.PI) / 180;
      const lsx = ov.sx !== undefined ? ov.sx : (Number(layer.sx) || 1);
      const lsy = ov.sy !== undefined ? ov.sy : (Number(layer.sy) || 1);

      const geom = buildLayerPoints(layer);
      let pts = geom.pts;
      if (pts.length < 2) continue;
      if ((Array.isArray(layer.pins) && layer.pins.length > 0) || ov.pinOffsets) {
        pts = subdividePolyline(pts, geom.closed, 7);
        pts = applyPuppetPins(pts, layer.pins || [], layer.pinSoftness || 26, ov.pinOffsets);
      }

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lrot);
      ctx.scale(lsx, lsy);
      ctx.globalAlpha = Number(layer.alpha) || 1;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      if (geom.closed) ctx.closePath();

      if (doodle) {
        if (geom.closed && layer.fill) {
          ctx.fillStyle = "#eceff3";
          ctx.fill();
        }
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = Math.max(2, Number(layer.strokeW) || 2.2);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      } else {
        if (geom.closed && layer.fill) {
          ctx.fillStyle = layer.fill;
          ctx.fill();
        }
        if (layer.stroke && (Number(layer.strokeW) || 0) > 0) {
          ctx.strokeStyle = layer.stroke;
          ctx.lineWidth = Number(layer.strokeW);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Décor hybride Volcan + Esplanade d'Assemblage (60fps, Normal & Stick/Doodle)
  let bgGradCache = null;
  function getBgGradients(ctx, W, H, horizonY) {
    if (bgGradCache && bgGradCache.ctx === ctx && bgGradCache.W === W && bgGradCache.H === H) {
      return bgGradCache;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, "#151226");
    sky.addColorStop(0.55, "#3a1628");
    sky.addColorStop(1, "#9a3412");

    const glow = ctx.createLinearGradient(0, horizonY - 110, 0, horizonY);
    glow.addColorStop(0, "rgba(255, 106, 43, 0)");
    glow.addColorStop(1, "rgba(255, 106, 43, 0.36)");

    const ground = ctx.createLinearGradient(0, horizonY, 0, H);
    ground.addColorStop(0, "#1d1a2e");
    ground.addColorStop(1, "#11101d");

    bgGradCache = { ctx, W, H, sky, glow, ground };
    return bgGradCache;
  }

  function drawVolcanoEsplanadeBg(ctx, W, H, time, doodle) {
    const t = Number(time) || 0;
    const horizonY = H * 0.68;

    if (doodle) {
      ctx.fillStyle = "#d8dce2";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(20,22,26,0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = 36; y < H; y += 36) {
        ctx.moveTo(0, y); ctx.lineTo(W, y);
      }
      ctx.stroke();
      // Silhouette volcan au trait
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(W * 0.14, horizonY - 46);
      ctx.lineTo(W * 0.26, horizonY - 115);
      ctx.lineTo(W * 0.34, horizonY - 115);
      ctx.lineTo(W * 0.50, horizonY - 34);
      ctx.lineTo(W * 0.76, horizonY - 68);
      ctx.lineTo(W, horizonY - 26);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY);
      ctx.stroke();
      return;
    }

    const grads = getBgGradients(ctx, W, H, horizonY);

    // Ciel volcanique caldeira (inspiré de DinoDumb)
    ctx.fillStyle = grads.sky;
    ctx.fillRect(0, 0, W, horizonY + 4);

    // Lueur magma à l'horizon
    ctx.fillStyle = grads.glow;
    ctx.fillRect(0, horizonY - 110, W, 110);

    // Astéroïde incandescent en haut à droite
    const ax = W * 0.80 + Math.sin(t * 0.6) * 5;
    const ay = Math.min(H * 0.20, 110 + Math.cos(t * 0.8) * 4);
    const trail = ctx.createLinearGradient(ax + 110, ay - 110, ax - 8, ay + 8);
    trail.addColorStop(0, "rgba(255,106,43,0)");
    trail.addColorStop(0.6, "rgba(255,106,43,0.34)");
    trail.addColorStop(1, "rgba(255,199,61,0.85)");
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(ax - 14, ay - 18);
    ctx.lineTo(ax + 115, ay - 125);
    ctx.lineTo(ax + 132, ay - 102);
    ctx.lineTo(ax + 16, ay + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#451a14";
    ctx.strokeStyle = "#180d10";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ax, ay, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plan lointain : volcan fumant & crêtes
    ctx.fillStyle = "rgba(24, 12, 18, 0.56)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(W * 0.12, horizonY - 52);
    ctx.lineTo(W * 0.24, horizonY - 128);
    ctx.lineTo(W * 0.33, horizonY - 128);
    ctx.lineTo(W * 0.48, horizonY - 36);
    ctx.lineTo(W * 0.72, horizonY - 76);
    ctx.lineTo(W * 0.88, horizonY - 32);
    ctx.lineTo(W, horizonY - 54);
    ctx.lineTo(W, horizonY);
    ctx.closePath();
    ctx.fill();

    // Lueur au cratère du volcan
    ctx.fillStyle = "rgba(255, 136, 56, 0.45)";
    ctx.beginPath();
    ctx.ellipse(W * 0.285, horizonY - 128, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sol Esplanade basaltique + grille néon cyan subtile (style biome_plaine_jeux)
    ctx.fillStyle = grads.ground;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    ctx.save();
    ctx.strokeStyle = "rgba(94, 242, 214, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 1; i <= 5; i++) {
      const yy = horizonY + Math.pow(i / 5, 1.45) * (H - horizonY);
      ctx.moveTo(0, yy); ctx.lineTo(W, yy);
    }
    const cols = 9;
    for (let c = 0; c <= cols; c++) {
      const topX = (c / cols) * W;
      const botX = W * 0.5 + (topX - W * 0.5) * 1.95;
      ctx.moveTo(topX, horizonY); ctx.lineTo(botX, H);
    }
    ctx.stroke();
    ctx.restore();

    // Ligne d'horizon encre + liseré cyan Esplanade
    ctx.strokeStyle = "#180d10";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY); ctx.stroke();
    ctx.strokeStyle = "rgba(94, 242, 214, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, horizonY + 2); ctx.lineTo(W, horizonY + 2); ctx.stroke();

    // Braises montantes
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const rx = hash01(i + 1.3);
      const ry = hash01(i + 17.7);
      const sp = 24 + hash01(i + 31.1) * 44;
      const y = H - (((ry * H) + t * sp) % (H + 20));
      const x = ((rx * W + Math.sin(t * 2.2 + i) * 14) % W + W) % W;
      ctx.globalAlpha = 0.4 + 0.45 * Math.sin(t * 6 + i);
      ctx.fillStyle = i % 3 === 0 ? "#ffd23f" : "#ff6a2b";
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAlienHero(ctx, x, y, opts = {}) {
    const t = Number(opts.time) || 0;
    const doodle = Boolean(opts.doodle);
    const s = Number(opts.scale) || 1;
    const sway = Math.sin(t * 4.5) * 4.2;
    const bob = Math.sin(t * 3.0) * 2.4;
    const ink = doodle ? "#14161a" : "#161326";

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);

    // Ombre au sol
    if (!doodle) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.beginPath();
      ctx.ellipse(0, 26, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottes
    ctx.fillStyle = doodle ? "#eceff3" : "#1e293b";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 8, 22, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bras verts
    ctx.fillStyle = doodle ? "#ffffff" : "#5cd661";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 16, 11, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Antennes oscillantes (signature Assemblage)
    for (const side of [-1, 1]) {
      ctx.strokeStyle = doodle ? "#14161a" : "#47b852";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(side * 7, -15);
      ctx.quadraticCurveTo(side * 12, -27, side * 15 + sway * 0.6, -35);
      ctx.stroke();
      ctx.fillStyle = doodle ? "#16a34a" : "#d1ff6b";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(side * 15 + sway * 0.6, -35, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Scaphandre bleu
    ctx.fillStyle = doodle ? "#eceff3" : "#355070";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 12, 16.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tête alien verte avec reflet
    ctx.fillStyle = doodle ? "#ffffff" : "#5cd661";
    ctx.beginPath();
    ctx.arc(0, -4, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!doodle) {
      ctx.fillStyle = "rgba(154, 248, 146, 0.55)";
      ctx.beginPath();
      ctx.arc(-4.5, -8.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grands yeux noirs brillants
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#0f1424";
      ctx.beginPath();
      ctx.ellipse(side * 6, -3, 4.1, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!doodle) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(side * 6 - 1.3, -4.8, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawDino(ctx, x, y, opts = {}) {
    const t = Number(opts.time) || 0;
    const doodle = Boolean(opts.doodle);
    const s = Number(opts.scale) || 1;
    const flipX = opts.flipX ? -1 : 1;
    const mood = opts.mood || "normal";
    const col = doodle ? "#ffffff" : (opts.color || "#6ee7b7");
    const outline = doodle ? "#14161a" : "#180d10";
    const tailWag = Math.sin(t * 7) * 5;
    const hop = Math.abs(Math.sin(t * 4.2)) * 2.5;

    ctx.save();
    ctx.translate(x, y - hop);
    ctx.scale(s * flipX, s);

    // Ombre sol
    if (!doodle) {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 31 + hop, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Queue courbée BD
    ctx.fillStyle = col;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.quadraticCurveTo(-36, 4 + tailWag, -46, -8 + tailWag);
    ctx.quadraticCurveTo(-31, 20 + tailWag * 0.4, -8, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Épines dorsales pop
    if (!doodle) {
      ctx.fillStyle = "#ffd23f";
      for (const [sx, sy] of [[-14, -6], [-10, -18], [-2, -27]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Corps "Bean Dino"
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ventre crème BD
    if (!doodle) {
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.ellipse(6, 11, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pattes
    ctx.fillStyle = col;
    for (const px of [-8, 8]) {
      ctx.beginPath();
      ctx.ellipse(px, 27, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tête
    ctx.beginPath();
    ctx.roundRect(-2, -29, 32, 23, 10);
    ctx.fill();
    ctx.stroke();

    // Oeil blanc expressif + pupille
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(17, -19, mood === "panic" ? 5.6 : 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(18.5, -19, mood === "panic" ? 2.1 : 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Sourire / Panique
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (mood === "panic") {
      ctx.arc(21, -11, 4.5, 0, Math.PI * 2);
    } else {
      ctx.arc(19, -12, 5.5, 0.15, Math.PI - 0.2);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSpriteFrame(ctx, sheetId, frameIdx, x, y, scale) {
    const sheet = (sheets.sheets || []).find((s) => s.id === sheetId);
    if (!sheet || !sheet.imagePath) return false;
    let img = sheetImgCache.get(sheet.imagePath);
    if (!img) {
      img = new Image();
      img.src = sheet.imagePath;
      sheetImgCache.set(sheet.imagePath, img);
    }
    if (!img.complete || !img.naturalWidth) return false;
    const cols = Math.max(1, Number(sheet.cols) || 1);
    const rows = Math.max(1, Number(sheet.rows) || 1);
    const total = Math.max(1, Number(sheet.frames) || (cols * rows));
    const fi = Math.abs(Math.floor(frameIdx)) % total;
    const fw = img.naturalWidth / cols;
    const fh = img.naturalHeight / rows;
    const sx = (fi % cols) * fw;
    const sy = Math.floor(fi / cols) * fh;
    const sc = Number(scale) || 1;
    ctx.drawImage(img, sx, sy, fw, fh, x - (fw * sc) * 0.5, y - (fh * sc) * 0.5, fw * sc, fh * sc);
    return true;
  }

  function drawSparkleStar(ctx, x, y, r, rot, fillColor) {
    if (r <= 0.4) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMicroRewardBadges(ctx, items, opts) {
    if (!Array.isArray(items) || items.length === 0) return;
    const o = opts || {};
    const cx = Number.isFinite(o.cx) ? o.cx : 0;
    const cy = Number.isFinite(o.cy) ? o.cy : 30;
    const maxW = Number.isFinite(o.maxW) ? o.maxW : 320;
    const elapsed = Math.max(0, Number(o.elapsed) || 0);
    const doodle = Boolean(o.doodle);
    const strokeColor = o.strokeColor || (doodle ? "#14161a" : "#180d10");

    const badgeH = doodle ? 60 : 68;
    const iconSize = doodle ? 38 : 44;
    const amtSize = doodle ? 24 : 28;
    const gap = doodle ? 12 : 14;

    const widths = items.map((it) => {
      const digits = String(Math.max(1, Number(it.amount) || 1)).length;
      return (doodle ? 104 : 116) + Math.max(0, digits - 1) * 14;
    });
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    const fitScale = totalW > maxW ? Math.max(0.55, maxW / totalW) : 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fitScale, fitScale);

    let curX = -totalW * 0.5;
    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      const bw = widths[idx];
      const bx = curX + bw * 0.5;
      curX += bw + gap;

      const delay = idx * 0.09;
      const t = elapsed - delay;
      if (t <= 0) continue;

      const p = Math.min(1, t / 0.34);
      const u = p - 1;
      const c1 = 2.4;
      const c3 = c1 + 1;
      const pop = p >= 1 ? 1 : Math.max(0.05, 1 + c3 * u * u * u + c1 * u * u);
      const alpha = Math.min(1, t / 0.09);
      const floatY = (1 - p) * 20 + Math.sin(t * 7.5 + idx * 1.4) * 2.5 * p;
      const tilt = (1 - p) * (idx % 2 === 0 ? -0.16 : 0.16) + Math.sin(t * 6.0 + idx) * 0.03 * p;
      const accent = it.color || "#ffd23f";

      ctx.save();
      ctx.translate(bx, floatY);

      // Onde de choc lumineuse à l'apparition
      if (t < 0.52) {
        const rp = t / 0.52;
        const ringR = 18 + rp * 48;
        const ringAlpha = (1 - rp) * (1 - rp) * (doodle ? 0.65 : 0.85);
        ctx.save();
        ctx.globalAlpha = ringAlpha;
        ctx.strokeStyle = doodle ? "#16a34a" : accent;
        ctx.lineWidth = Math.max(1.2, (1 - rp) * 5.5);
        if (doodle) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR * 1.25, ringR * 0.82, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Étoiles / étincelles qui jaillissent autour du badge
      if (t < 0.72) {
        const sp = t / 0.72;
        const easeOut = 1 - Math.pow(1 - sp, 2);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + idx * 0.55 + 0.35;
          const dist = 26 + easeOut * 40;
          const sx = Math.cos(ang) * dist * 1.15;
          const sy = Math.sin(ang) * dist * 0.76;
          const sr = (1 - sp) * (k % 2 === 0 ? 7.5 : 5.2);
          const col = doodle
            ? (k % 2 === 0 ? "#16a34a" : "#14161a")
            : (k % 3 === 0 ? "#fffbeb" : (k % 3 === 1 ? "#ffd23f" : accent));
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - sp);
          drawSparkleStar(ctx, sx, sy, sr, ang + sp * 2.4, col);
          ctx.restore();
        }
      }

      ctx.globalAlpha = alpha;
      ctx.rotate(tilt);
      ctx.scale(pop, pop);

      const halfW = bw * 0.5;
      const halfH = badgeH * 0.5;
      const radius = doodle ? 14 : badgeH * 0.5;

      if (!doodle) {
        // Halo doux coloré sous le badge
        ctx.save();
        ctx.globalAlpha = alpha * 0.34;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(-halfW - 5, -halfH - 5, bw + 10, badgeH + 10, radius + 5);
        ctx.fill();
        ctx.restore();

        // Ombre portée cartoon
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.roundRect(-halfW, -halfH + 4.5, bw, badgeH, radius);
        ctx.fill();

        // Fond pill doré lumineux
        const grad = ctx.createLinearGradient(0, -halfH, 0, halfH);
        grad.addColorStop(0, "#fffdf0");
        grad.addColorStop(0.45, "#ffe46b");
        grad.addColorStop(1, "#f5b82e");
        ctx.fillStyle = grad;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-halfW, -halfH, bw, badgeH, radius);
        ctx.fill();
        ctx.stroke();

        // Reflet brillant qui traverse le badge
        if (t > 0.12 && t < 0.60) {
          const shineP = (t - 0.12) / 0.48;
          const shineX = -halfW - 26 + shineP * (bw + 52);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(-halfW + 2, -halfH + 2, bw - 4, badgeH - 4, Math.max(4, radius - 2));
          ctx.clip();
          ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
          ctx.beginPath();
          ctx.moveTo(shineX - 10, -halfH - 4);
          ctx.lineTo(shineX + 12, -halfH - 4);
          ctx.lineTo(shineX - 6, halfH + 4);
          ctx.lineTo(shineX - 28, halfH + 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Style Doodle : carte encre nette avec ombre décalée
        ctx.fillStyle = "#14161a";
        ctx.fillRect(-halfW + 3, -halfH + 3, bw, badgeH);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 3;
        ctx.fillRect(-halfW, -halfH, bw, badgeH);
        ctx.strokeRect(-halfW, -halfH, bw, badgeH);
      }

      // Grande icône de l'item (sans texte de nom)
      const iconBounce = 1 + Math.sin(Math.min(1, t / 0.30) * Math.PI) * 0.16;
      ctx.save();
      ctx.translate(-bw * 0.20, 1);
      ctx.scale(iconBounce, iconBounce);
      ctx.font = `${iconSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.icon || "💎", 0, 1);
      ctx.restore();

      // Nombre gagné (+N) avec léger punch décalé
      const amtT = Math.max(0, t - 0.05);
      const amtPunch = 1 + Math.sin(Math.min(1, amtT / 0.28) * Math.PI) * 0.26;
      const amtTxt = `+${Math.max(1, Number(it.amount) || 1)}`;
      ctx.save();
      ctx.translate(bw * 0.23, 1);
      ctx.scale(amtPunch, amtPunch);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (!doodle) {
        ctx.font = `950 ${amtSize}px Fredoka, system-ui, sans-serif`;
        ctx.lineJoin = "round";
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = "#fffdf5";
        ctx.strokeText(amtTxt, 0, 1);
        ctx.fillStyle = strokeColor;
        ctx.fillText(amtTxt, 0, 1);
      } else {
        ctx.font = `900 ${amtSize}px monospace`;
        ctx.fillStyle = "#16a34a";
        ctx.fillText(amtTxt, 0, 1);
      }
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }

  window.DinoAlienVisuals = {
    setData,
    drawVisual,
    drawVolcanoEsplanadeBg,
    drawAlienHero,
    drawDino,
    drawSpriteFrame,
    drawMicroRewardBadges
  };
})();
