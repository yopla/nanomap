// Moteur d'animations FX vectorielles pour les 60 attaques des 20 dinosaures (2D & 2.5D)
// (config/actors/dinopok_vfx.js)
(function () {
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }

  function mapPt(projFn, wx, wy, z) {
    if (typeof projFn === "function") return projFn(wx, wy, z || 0);
    return { x: wx, y: wy - (z || 0) * 0.55, scale: 1 };
  }

  function drawStar(ctx, x, y, outerR, innerR, points, rot) {
    ctx.beginPath();
    const total = points * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (rot || 0) + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawHex(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (rot || 0) + (i * Math.PI) / 3;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawLeaf(ctx, x, y, len, wid, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.closePath();
    ctx.restore();
  }

  // --- 1. RAYONS VECTORIELS ANIMÉS ---
  function drawBeam(ctx, b, timeSec, projFn) {
    const prog = 1 - clamp(b.life / Math.max(0.01, b.maxLife), 0, 1);
    const alpha = clamp(1 - prog * 0.85, 0, 1);
    const zStart = b.z1 !== undefined ? b.z1 : 14;
    const zEnd = b.z2 !== undefined ? b.z2 : 14;
    const p1 = mapPt(projFn, b.x1, b.y1, zStart);
    const p2 = mapPt(projFn, b.x2, b.y2, zEnd);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const sc = (p1.scale + p2.scale) * 0.5;
    const vfx = b.vfx || "";
    const w = (b.width || 10) * sc * (1 - prog * 0.35);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);

    if (vfx === "water_beam") {
      // Jet haute pression sinusoïdal + hélice d'écume + gerbe à l'impact
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = w * 1.45;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = Math.max(2, w * 0.48);
      ctx.beginPath();
      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const wave = Math.sin(t * 14 - timeSec * 24) * w * 0.55;
        if (i === 0) ctx.moveTo(0, wave);
        else ctx.lineTo(t * len, wave);
      }
      ctx.stroke();

      // Anneaux de pression le long du jet
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6 * sc;
      for (let i = 0; i < 4; i++) {
        const rx = ((i * 0.25 + prog * 0.9) % 1) * len;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 3 * sc, w * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Éclaboussure terminale
      ctx.fillStyle = "#bae6fd";
      for (let i = 0; i < 5; i++) {
        const sa = -1.1 + i * 0.55;
        const sr = (10 + prog * 18) * sc;
        ctx.beginPath();
        ctx.arc(len + Math.cos(sa) * sr, Math.sin(sa) * sr, 3.2 * sc * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (vfx === "disco_beam") {
      // Faisceau stroboscopique arc-en-ciel + losanges miroir
      const cols = ["#f72585", "#facc15", "#4cc9f0"];
      for (let c = 0; c < 3; c++) {
        const off = (c - 1) * w * 0.42;
        ctx.strokeStyle = cols[c];
        ctx.lineWidth = Math.max(2, w * 0.42);
        ctx.beginPath();
        ctx.moveTo(0, off);
        ctx.lineTo(len, off * 1.4);
        ctx.stroke();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, w * 0.24);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 0.22 + prog * 0.6) % 1) * len;
        const sy = Math.sin(i * 2.1 + timeSec * 12) * w * 0.6;
        ctx.fillStyle = "#ffffff";
        drawStar(ctx, sx, sy, 6 * sc, 2 * sc, 4, timeSec * 8 + i);
        ctx.fill();
      }
    } else if (vfx === "fire_beam") {
      // Langues de flammes dentelées + anneaux de chaleur
      ctx.fillStyle = "#ff5400";
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.5);
      const segs = 12;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        const amp = w * (0.65 + 0.45 * Math.sin(i * 1.9 - timeSec * 28));
        ctx.lineTo(t * len, (i % 2 === 0 ? -1 : 1) * amp);
      }
      ctx.lineTo(len, 0);
      ctx.lineTo(0, w * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(2, w * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
    } else if (vfx === "solar_beam") {
      // Rayon photovoltaïque doré + arcs électriques sinusoïdaux + hexagones
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = w * 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.0 * sc;
      ctx.beginPath();
      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const jy = (i === 0 || i === segs) ? 0 : Math.sin(i * 2.7 + timeSec * 36) * w * 0.95;
        if (i === 0) ctx.moveTo(0, jy);
        else ctx.lineTo(t * len, jy);
      }
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, w * 0.35);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.6 * sc;
      drawHex(ctx, len, 0, (10 + prog * 14) * sc, prog * 2);
      ctx.stroke();
    } else if (vfx === "atomic_beam") {
      // Souffle Atomique de Godzilla : énorme faisceau bleu-cyan nucléaire + éclairs + anneaux
      ctx.strokeStyle = "rgba(0, 245, 212, 0.35)";
      ctx.lineWidth = w * 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = w * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(3, w * 0.65);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.2 * sc;
      ctx.beginPath();
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const jy = (i === 0 || i === segs) ? 0 : Math.sin(i * 3.1 - timeSec * 42) * w * 1.2;
        if (i === 0) ctx.moveTo(0, jy);
        else ctx.lineTo(t * len, jy);
      }
      ctx.stroke();

      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 2.0 * sc;
      for (let i = 0; i < 5; i++) {
        const rx = ((i * 0.2 + prog * 1.1) % 1) * len;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 5 * sc, w * 1.15, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (vfx === "supernova_beam") {
      // Rayon Supernova d'Astrodon : faisceau violet-or + étoiles tournantes
      ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
      ctx.lineWidth = w * 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = w * 1.45;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(2.5, w * 0.52);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const sx = ((i * 0.18 + prog * 0.8) % 1) * len;
        const sy = Math.sin(i * 2.4 + timeSec * 14) * w * 0.9;
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ffffff";
        drawStar(ctx, sx, sy, 8 * sc, 3 * sc, 4, timeSec * 7 + i);
        ctx.fill();
      }
    } else {
      // Faisceau déploiement / rappel ou générique stylisé
      ctx.strokeStyle = b.color || "#4ade80";
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, w * 0.36);
      ctx.setLineDash([10 * sc, 6 * sc]);
      ctx.lineDashOffset = -timeSec * 80;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // --- 2. ONDES AOE / PIÉTINEMENTS / TOUPIES VECTORIELLES ---
  function drawAoeWave(ctx, w, timeSec, projFn) {
    const prog = 1 - clamp(w.life / Math.max(0.01, w.maxLife), 0, 1);
    const alpha = clamp(1 - prog, 0, 1);
    const pt = mapPt(projFn, w.x, w.y, 4);
    const sc = pt.scale;
    const is25d = typeof projFn === "function";
    const pitchY = is25d ? 0.64 : 1.0;
    const rad = Math.max(10, (w.r || lerp(16, w.maxR || 130, prog)) * sc);
    const vfx = w.vfx || "";
    const col = w.color || "#fde047";

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);

    if (vfx === "smoke_buff" || vfx === "tea_steam" || vfx === "spray_slow") {
      // Nuages épicés / vapeur de thé / brume pailletée en papier découpé
      const puffs = 8;
      for (let i = 0; i < puffs; i++) {
        const a = (i / puffs) * Math.PI * 2 + prog * 0.8;
        const dist = rad * (0.45 + 0.45 * Math.sin(i * 1.7 + prog * 3));
        const px = Math.cos(a) * dist;
        const py = Math.sin(a) * dist * pitchY - prog * 14 * sc;
        const pr = (12 + (i % 3) * 5) * sc * (1 - prog * 0.35);
        ctx.fillStyle = vfx === "tea_steam" ? "rgba(217, 237, 146, 0.55)" : col;
        ctx.strokeStyle = "#1b1424";
        ctx.lineWidth = 1.0 * sc;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (vfx === "disco_spin" || vfx === "whirlpool" || vfx === "telekinesis") {
      // Spirale tournante / tourbillon / vortex psychique
      const arms = vfx === "disco_spin" ? 6 : 4;
      for (let k = 0; k < arms; k++) {
        const baseA = (k / arms) * Math.PI * 2 + prog * 9;
        ctx.strokeStyle = k % 2 === 0 ? col : "#ffffff";
        ctx.lineWidth = (3.4 * alpha + 1) * sc;
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const a = baseA + t * 2.2;
          const rr = rad * (0.18 + t * 0.85);
          const sx = Math.cos(a) * rr;
          const sy = Math.sin(a) * rr * pitchY;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      if (vfx === "disco_spin") {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + prog * 7;
          ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#4cc9f0";
          drawStar(ctx, Math.cos(a) * rad * 0.78, Math.sin(a) * rad * 0.78 * pitchY, 7 * sc, 2.5 * sc, 4, a);
          ctx.fill();
        }
      }
    } else if (vfx === "porcelain_stomp" || vfx === "dj_drop" || vfx === "stomp_dust" || vfx === "oven_burst") {
      if (vfx === "porcelain_stomp") {
        // Toile de craquelures porcelaine bleu/blanc + pétales floraux volants
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 3.2 * alpha * sc;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, rad * pitchY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.6 * sc;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * rad * 0.45, Math.sin(a) * rad * 0.45 * pitchY);
          ctx.lineTo(Math.cos(a + 0.16) * rad * 0.85, Math.sin(a + 0.16) * rad * 0.85 * pitchY);
          ctx.stroke();
        }
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + prog * 1.5;
          ctx.fillStyle = i % 2 === 0 ? "#e07a5f" : "#ffffff";
          drawLeaf(ctx, Math.cos(a) * rad * 0.72, Math.sin(a) * rad * 0.72 * pitchY - prog * 14 * sc, 9 * sc, 4 * sc, a + prog * 4);
          ctx.fill();
        }
      } else if (vfx === "dj_drop") {
        // Colonne néon verticale descendante + barres d'égaliseur radiales
        const beamH = (1 - prog * 0.4) * 90 * sc;
        const grad = ctx.createLinearGradient(0, -beamH, 0, 0);
        grad.addColorStop(0, "rgba(255, 0, 110, 0)");
        grad.addColorStop(1, "rgba(128, 255, 219, 0.7)");
        ctx.fillStyle = grad;
        ctx.fillRect(-16 * sc, -beamH, 32 * sc, beamH);
        const bars = 12;
        for (let i = 0; i < bars; i++) {
          const a = (i / bars) * Math.PI * 2;
          const bh = (8 + Math.abs(Math.sin(i * 1.9 + timeSec * 20)) * 18) * sc;
          ctx.strokeStyle = i % 2 === 0 ? "#ff006e" : "#80ffdb";
          ctx.lineWidth = 3 * sc;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad * 0.7, Math.sin(a) * rad * 0.7 * pitchY);
          ctx.lineTo(Math.cos(a) * rad * 0.7, Math.sin(a) * rad * 0.7 * pitchY - bh);
          ctx.stroke();
        }
      } else {
        // stomp_dust / oven_burst : frappe sismique / fissures radiales / braises
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5 * alpha * sc;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, rad * pitchY, 0, 0, Math.PI * 2);
        ctx.stroke();
        const spikes = 10;
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2;
          const r0 = rad * 0.35;
          const r1 = rad * (0.95 + (i % 2) * 0.18);
          ctx.strokeStyle = vfx === "oven_burst" ? "#fde047" : col;
          ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * pitchY);
          ctx.lineTo(Math.cos(a + 0.12) * ((r0 + r1) * 0.5), Math.sin(a + 0.12) * ((r0 + r1) * 0.5) * pitchY);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * pitchY);
          ctx.stroke();
        }
      }
    } else if (vfx === "water_ring") {
      // Vague festonnée façon papier découpé + gouttes d'écume
      ctx.strokeStyle = "#00b4d8";
      ctx.lineWidth = 3.6 * alpha * sc;
      ctx.beginPath();
      const segs = 24;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const rr = rad * (0.92 + 0.08 * Math.sin(a * 8 - timeSec * 12));
        const wx = Math.cos(a) * rr;
        const wy = Math.sin(a) * rr * pitchY;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + prog * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * 0.96, Math.sin(a) * rad * 0.96 * pitchY, 3.6 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (vfx === "soap_wave") {
      // Anneau de mousse bouillonnante + grappe de bulles irisées
      ctx.strokeStyle = "#a5f3fc";
      ctx.lineWidth = 2.6 * alpha * sc;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * pitchY, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + prog * 1.4;
        const br = (5 + (i % 3) * 3) * sc;
        const bx = Math.cos(a) * rad * (0.78 + (i % 2) * 0.16);
        const by = Math.sin(a) * rad * (0.78 + (i % 2) * 0.16) * pitchY;
        ctx.fillStyle = "rgba(224, 247, 255, 0.55)";
        ctx.strokeStyle = i % 2 === 0 ? "#f472b6" : "#38bdf8";
        ctx.lineWidth = 1.3 * sc;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (vfx === "shock_slow") {
      // Anneau d'éclair en zigzag électrique + étincelles
      ctx.strokeStyle = "#4cc9f0";
      ctx.lineWidth = 2.6 * alpha * sc;
      ctx.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const zig = i % 2 === 0 ? 1.07 : 0.91;
        const px = Math.cos(a) * rad * zig;
        const py = Math.sin(a) * rad * zig * pitchY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + timeSec * 5;
        drawStar(ctx, Math.cos(a) * rad, Math.sin(a) * rad * pitchY, 6 * sc, 2 * sc, 4, a);
        ctx.fill();
      }
    } else if (vfx === "sonic_flower" || vfx === "bass_wave" || vfx === "psy_wave") {
      // Doubles anneaux rythmiques + ornements (notes, pétales)
      for (let ring = 0; ring < 2; ring++) {
        const rr = rad * (1 - ring * 0.28);
        ctx.strokeStyle = ring === 0 ? col : "#ffffff";
        ctx.lineWidth = (4 - ring * 1.8) * alpha * sc;
        ctx.beginPath();
        ctx.ellipse(0, 0, rr, rr * pitchY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const items = 6;
      for (let i = 0; i < items; i++) {
        const a = (i / items) * Math.PI * 2 + timeSec * 2.5;
        const ix = Math.cos(a) * rad * 0.86;
        const iy = Math.sin(a) * rad * 0.86 * pitchY;
        ctx.fillStyle = col;
        if (vfx === "sonic_flower") {
          drawLeaf(ctx, ix, iy, 10 * sc, 4 * sc, a);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(ix, iy, 3.8 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(ix + 2 * sc, iy - 9 * sc, 1.8 * sc, 9 * sc);
        }
      }
    } else {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.2 * alpha * sc;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * pitchY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.globalAlpha = alpha * 0.14;
      ctx.fill();
    }
    ctx.restore();
  }

  // --- 3. FX VECTORIELS D'ATTAQUES MÉLÉE / TÉLÉPORT / BOUCLIER / SOIN / BUFF ---
  function drawAttackFx(ctx, fx, timeSec, projFn) {
    const prog = 1 - clamp(fx.life / Math.max(0.01, fx.maxLife), 0, 1);
    const alpha = clamp(1 - prog * 0.9, 0, 1);
    const pt = mapPt(projFn, fx.x, fx.y, fx.z || 14);
    const sc = pt.scale;
    const vfx = fx.vfx || "";
    const col = fx.color || "#fde047";
    const ang = Number(fx.angle) || 0;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Téléportation ninja_blink : trait d'ombre entre départ et arrivée + étoiles
    if (vfx === "ninja_blink" && fx.x1 !== undefined && fx.y1 !== undefined) {
      const pStart = mapPt(projFn, fx.x1, fx.y1, 14);
      const pEnd = mapPt(projFn, fx.tx !== undefined ? fx.tx : fx.x, fx.ty !== undefined ? fx.ty : fx.y, 14);
      ctx.strokeStyle = "#ff006e";
      ctx.lineWidth = (7 * alpha) * sc;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();

      // Nuage de fumée au départ + entaille en croix à l'arrivée
      ctx.fillStyle = "#5a189a";
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + prog * 3;
        ctx.beginPath();
        ctx.arc(pStart.x + Math.cos(a) * 14 * prog * sc, pStart.y + Math.sin(a) * 14 * prog * sc, 7 * alpha * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3 * sc;
      const sLen = 24 * easeOutCubic(prog) * sc;
      ctx.beginPath();
      ctx.moveTo(pEnd.x - sLen, pEnd.y - sLen);
      ctx.lineTo(pEnd.x + sLen, pEnd.y + sLen);
      ctx.moveTo(pEnd.x + sLen, pEnd.y - sLen);
      ctx.lineTo(pEnd.x - sLen, pEnd.y + sLen);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.translate(pt.x, pt.y);

    // Boucliers / Soins / Buffs dédiés
    if (fx.kind === "shield" || fx.kind === "heal" || fx.kind === "buff") {
      const r = (fx.radius || 32) * sc;
      if (vfx === "hex_shield" || vfx === "geode_shield") {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6 * sc;
        drawHex(ctx, 0, 0, r * (0.75 + prog * 0.55), prog * 1.4);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.globalAlpha = alpha * 0.22;
        ctx.fill();
      } else if (vfx === "stone_nap") {
        // Pétales minéraux polygonaux + glyphes Zzz flottants
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + prog * 0.6;
          const dist = r * (0.85 - prog * 0.22);
          ctx.fillStyle = i % 2 === 0 ? "#dda15e" : "#faedcd";
          ctx.strokeStyle = "#1b1424";
          ctx.lineWidth = 1.2 * sc;
          drawHex(ctx, Math.cos(a) * dist, Math.sin(a) * dist, 7 * sc, a);
          ctx.fill();
          ctx.stroke();
        }
        ctx.font = `900 ${Math.round(13 * sc)}px system-ui, sans-serif`;
        ctx.fillStyle = "#fefae0";
        ctx.fillText("Zzz", 8 * sc, (-14 - prog * 22) * sc);
      } else if (vfx === "bubble_shield") {
        // Dôme bulle irisé avec croissant spéculaire + micro-bulles montantes
        const br = r * (0.8 + prog * 0.35);
        ctx.fillStyle = "rgba(114, 239, 221, 0.2)";
        ctx.strokeStyle = "#72efdd";
        ctx.lineWidth = 2.6 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 2.2 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.72, -Math.PI * 0.85, -Math.PI * 0.35);
        ctx.stroke();
      } else if (vfx === "parasol_shield") {
        // Ombrelle 6 panneaux rayés rouge/jaune qui s'ouvre et tourne en fleur
        const pr = r * (0.45 + easeOutCubic(prog) * 0.65);
        ctx.save();
        ctx.rotate(prog * 2.4);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 === 0 ? "#ff595e" : "#ffca3a";
          ctx.strokeStyle = "#1b1424";
          ctx.lineWidth = 1.1 * sc;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, pr, (i * Math.PI * 2) / 6, ((i + 1) * Math.PI * 2) / 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else if (vfx === "siren_buff") {
        // 2 faisceaux lumineux de gyrophare ambre/rouge en rotation + arcs sonores
        ctx.save();
        ctx.rotate(prog * 7);
        for (const side of [-1, 1]) {
          ctx.fillStyle = side > 0 ? "rgba(255, 84, 0, 0.5)" : "rgba(255, 209, 0, 0.5)";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r * 1.25, side > 0 ? -0.35 : Math.PI - 0.35, side > 0 ? 0.35 : Math.PI + 0.35);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = "#ffd100";
        ctx.lineWidth = 2 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.6 + prog * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      } else if (vfx === "mirage_shield") {
        // 3 silhouettes fantômes violettes qui se dédoublent + étoiles fumée
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + prog * 4;
          const dist = r * 0.72 * easeOutCubic(prog);
          ctx.fillStyle = "rgba(157, 78, 221, 0.42)";
          ctx.strokeStyle = "#ff006e";
          ctx.lineWidth = 1.5 * sc;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, 11 * sc, 15 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (vfx === "caffeine_aura") {
        // Chevrons vitesse expresso + volutes de vapeur + éclairs dorés
        for (let i = 0; i < 3; i++) {
          const cy = (10 - i * 12 - prog * 24) * sc;
          ctx.strokeStyle = i % 2 === 0 ? "#ffbe0b" : "#b07d62";
          ctx.lineWidth = 2.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-16 * sc, cy + 7 * sc);
          ctx.lineTo(0, cy);
          ctx.lineTo(16 * sc, cy + 7 * sc);
          ctx.stroke();
        }
      } else if (vfx === "tempo_buff") {
        // Barres d'égaliseur néon en cercle + croches musicales
        const bars = 8;
        for (let i = 0; i < bars; i++) {
          const a = (i / bars) * Math.PI * 2 + prog * 2;
          const bh = (8 + Math.abs(Math.sin(timeSec * 18 + i)) * 12) * sc;
          ctx.strokeStyle = i % 2 === 0 ? "#ffd166" : "#06d6a0";
          ctx.lineWidth = 3 * sc;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75);
          ctx.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75 - bh);
          ctx.stroke();
        }
      } else if (vfx === "chili_rage") {
        // Couronne de flammes pimentées dentelées + éclairs rouges montants
        const flames = 10;
        ctx.fillStyle = "#ff0054";
        ctx.strokeStyle = "#fca311";
        ctx.lineWidth = 1.6 * sc;
        ctx.beginPath();
        for (let i = 0; i <= flames * 2; i++) {
          const a = (i / (flames * 2)) * Math.PI * 2 + prog * 3;
          const rr = i % 2 === 0 ? r * (0.95 + prog * 0.35) : r * 0.55;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (vfx === "sun_heal" || vfx === "pollen_heal" || vfx === "zen_heal" || vfx === "solar_heal") {
        const rays = 8;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4 * sc;
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2 + prog * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
          ctx.lineTo(Math.cos(a) * r * (0.9 + prog * 0.45), Math.sin(a) * r * (0.9 + prog * 0.45));
          ctx.stroke();
        }
        // Croix de soin montantes
        ctx.fillStyle = "#4ade80";
        for (let i = 0; i < 3; i++) {
          const cx = (i - 1) * 14 * sc;
          const cy = (-10 - prog * 26 - i * 4) * sc;
          ctx.fillRect(cx - 1.5 * sc, cy - 5 * sc, 3 * sc, 10 * sc);
          ctx.fillRect(cx - 5 * sc, cy - 1.5 * sc, 10 * sc, 3 * sc);
        }
      } else {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.7 + prog * 0.55), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Attaques mêlée / dash orientées selon `angle`
    ctx.rotate(ang);
    const reach = (34 + prog * 18) * sc;

    if (vfx === "bite_fire" || vfx === "crystal_bite") {
      // Mâchoire vectorielle qui se referme + éclats
      const snap = (1 - easeOutCubic(prog)) * 0.65;
      const toothCol = vfx === "crystal_bite" ? "#e0aaff" : "#fde047";
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * snap);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#1b1424";
        ctx.lineWidth = 1.2 * sc;
        ctx.beginPath();
        ctx.moveTo(4 * sc, side * 12 * sc);
        ctx.lineTo(reach * 0.95, 0);
        ctx.lineTo(14 * sc, side * 2 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crocs
        ctx.fillStyle = toothCol;
        for (let t = 0; t < 3; t++) {
          const tx = (12 + t * 7) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 2.5 * sc, side * 5 * sc);
          ctx.lineTo(tx, -side * 3 * sc);
          ctx.lineTo(tx + 2.5 * sc, side * 5 * sc);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (vfx === "scissor_slash" || vfx === "chili_dash" || vfx === "fire_dash") {
      // Doubles lames / balafres en X + gerbe d'étincelles
      const slashLen = 30 * easeOutCubic(prog) * sc;
      for (const side of [-1, 1]) {
        ctx.strokeStyle = vfx === "scissor_slash" ? "#f8fafc" : col;
        ctx.lineWidth = (4.5 * alpha) * sc;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(8 * sc, side * 16 * sc);
        ctx.quadraticCurveTo(22 * sc, 0, 8 * sc + slashLen, -side * 16 * sc);
        ctx.stroke();
      }
    } else if (vfx === "leaf_dash" || vfx === "coffee_dash") {
      // Lignes de vitesse aérodynamiques + feuilles ou grains
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6 * sc;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-18 * sc, i * 7 * sc);
        ctx.lineTo(reach * 0.7, i * 7 * sc);
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const lx = lerp(-12, 26, i / 3) * sc;
        const ly = Math.sin(i * 2.4 + prog * 8) * 14 * sc;
        ctx.fillStyle = vfx === "leaf_dash" ? "#70e000" : "#6f4e37";
        drawLeaf(ctx, lx, ly, 9 * sc, 4 * sc, prog * 5 + i);
        ctx.fill();
      }
    } else if (vfx === "spark_dash") {
      // Chevrons Wi-Fi 5G + éclairs
      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 2.6 * sc;
      for (let i = 0; i < 3; i++) {
        const cr = (12 + i * 9 + prog * 10) * sc;
        ctx.beginPath();
        ctx.arc(0, 0, cr, -0.75, 0.75);
        ctx.stroke();
      }
    } else if (vfx === "surf_dash" || vfx === "soap_dash") {
      // Vague en croissant papier découpé + bulles d'écume
      ctx.fillStyle = col;
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.8 * sc;
      ctx.beginPath();
      ctx.arc(10 * sc, 0, 24 * sc, -1.1, 1.1);
      ctx.quadraticCurveTo(22 * sc, 0, 10 * sc, -22 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (vfx === "roll_dash") {
      // Roue matelassée dorée en rotation + nuages velours
      ctx.save();
      ctx.translate(10 * sc, 0);
      ctx.rotate(prog * 10);
      ctx.strokeStyle = "#e9c46a";
      ctx.lineWidth = 3.2 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, 20 * sc, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = "#fefae0";
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 16 * sc, Math.sin(a) * 16 * sc, 4.5 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (vfx === "helmet_bash") {
      // Étoile d'impact BD + boulons/écrous volants
      ctx.fillStyle = "#ffd100";
      ctx.strokeStyle = "#1b1424";
      ctx.lineWidth = 1.4 * sc;
      drawStar(ctx, 18 * sc, 0, 20 * sc * (0.6 + prog * 0.5), 9 * sc, 7, prog * 3);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = -0.8 + i * 0.8;
        const bx = (20 + prog * 26) * Math.cos(a) * sc;
        const by = (20 + prog * 26) * Math.sin(a) * sc;
        ctx.fillStyle = "#94a3b8";
        drawHex(ctx, bx, by, 4 * sc, prog * 6 + i);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#1b1424";
      ctx.lineWidth = 1.4 * sc;
      drawStar(ctx, 18 * sc, 0, 20 * sc * (0.6 + prog * 0.5), 9 * sc, 7, prog * 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- 4. PROJECTILES VECTORIELS + TRAÎNÉE + OMBRE PORTÉE ---
  function drawProjectile(ctx, p, timeSec, projFn) {
    const pt = mapPt(projFn, p.x, p.y, p.z !== undefined ? p.z : 14);
    const gPt = mapPt(projFn, p.x, p.y, 0);
    const sc = pt.scale;
    const r = (p.r || 8) * sc;
    const vfx = p.vfx || p.kind || "";

    // Traînée vectorielle
    if (Array.isArray(p.trail) && p.trail.length > 1) {
      ctx.save();
      for (let i = 0; i < p.trail.length - 1; i++) {
        const t0 = mapPt(projFn, p.trail[i].x, p.trail[i].y, p.z !== undefined ? p.z : 14);
        const t1 = mapPt(projFn, p.trail[i + 1].x, p.trail[i + 1].y, p.z !== undefined ? p.z : 14);
        const f = (i + 1) / p.trail.length;
        ctx.strokeStyle = p.color || "#fde047";
        ctx.globalAlpha = f * 0.45;
        ctx.lineWidth = Math.max(1.2, r * 0.9 * f);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x, t1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ombre portée au sol
    ctx.save();
    ctx.fillStyle = "rgba(14, 10, 22, 0.25)";
    ctx.beginPath();
    ctx.ellipse(gPt.x, gPt.y + 2 * gPt.scale, r * 0.85, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(p.rot || 0);
    ctx.fillStyle = p.color || "#fde047";
    ctx.strokeStyle = "#1b1424";
    ctx.lineWidth = Math.max(0.9, 1.25 * sc);

    if (vfx === "shuriken" || vfx === "quartz_shard") {
      drawStar(ctx, 0, 0, r * 1.48, r * 0.42, 4, 0);
      ctx.fill();
      ctx.stroke();
    } else if (vfx === "skewer") {
      // Brochette enflammée
      ctx.fillStyle = "#d97706";
      ctx.fillRect(-r * 1.4, -1.3 * sc, r * 2.8, 2.6 * sc);
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = i === 0 ? "#ef4444" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(i * r * 0.6, 0, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (vfx === "floret") {
      // Fleurette de brocoli
      ctx.fillStyle = "#15803d";
      ctx.fillRect(-r * 0.9, -2 * sc, r * 0.7, 4 * sc);
      ctx.fillStyle = "#70e000";
      for (const [fx, fy, fr] of [[0.2, -0.35, 0.52], [0.2, 0.35, 0.52], [0.55, 0, 0.56]]) {
        ctx.beginPath();
        ctx.arc(fx * r, fy * r, fr * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (vfx === "pixel_bolt") {
      // Paquet pixelisé Wi-Fi cyan/jaune
      ctx.fillStyle = "#00f5d4";
      ctx.fillRect(-r * 1.1, -r * 0.55, r * 2.2, r * 1.1);
      ctx.strokeRect(-r * 1.1, -r * 0.55, r * 2.2, r * 1.1);
      ctx.fillStyle = "#ffbe0b";
      ctx.fillRect(-r * 0.4, -r * 0.25, r * 0.8, r * 0.5);
    } else if (vfx === "bean_spread") {
      // Grain de café torréfié ardent
      ctx.fillStyle = "#6f4e37";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.1, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.quadraticCurveTo(0, r * 0.25, r * 0.7, 0);
      ctx.stroke();
    } else if (vfx === "fin_disc" || vfx === "feather_laser") {
      // Croissant tranchant ou plume néon
      ctx.beginPath();
      ctx.moveTo(-r * 1.3, -r * 0.4);
      ctx.quadraticCurveTo(r * 0.4, -r * 0.9, r * 1.4, 0);
      ctx.quadraticCurveTo(r * 0.4, r * 0.9, -r * 1.3, r * 0.4);
      ctx.quadraticCurveTo(-r * 0.4, 0, -r * 1.3, -r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (vfx === "rock_debris") {
      // Bloc de basalte polygonal
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.5);
      ctx.lineTo(0, -r * 1.1);
      ctx.lineTo(r * 1.05, -r * 0.2);
      ctx.lineTo(r * 0.6, r * 0.95);
      ctx.lineTo(-r * 0.8, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (vfx === "pizza_disc" || vfx === "vinyl_disc") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = vfx === "pizza_disc" ? "#e63946" : "#16121c";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (vfx === "bubble_spread") {
      ctx.fillStyle = "rgba(224, 247, 255, 0.55)";
      ctx.strokeStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (vfx === "electric_orb") {
      ctx.fillStyle = "#4cc9f0";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#facc15";
      drawStar(ctx, 0, 0, r * 1.45, r * 0.55, 5, timeSec * 10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- 5. PARTICULES VECTORIELLES VARIÉES ---
  function drawParticle(ctx, pt, projFn) {
    const a = clamp(pt.life / Math.max(0.01, pt.maxLife), 0, 1);
    const pos = mapPt(projFn, pt.x, pt.y, pt.z !== undefined ? pt.z : 10);
    const sc = pos.scale;
    const rad = Math.max(1.2, (pt.r || 3.5) * a * sc);
    const shape = pt.shape || "circle";

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(pos.x, pos.y);
    if (pt.rot) ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color || "#ffffff";
    ctx.strokeStyle = pt.color || "#ffffff";

    if (shape === "star") {
      drawStar(ctx, 0, 0, rad * 1.45, rad * 0.52, 4, 0);
      ctx.fill();
    } else if (shape === "leaf") {
      drawLeaf(ctx, 0, 0, rad * 2.2, rad * 0.9, 0);
      ctx.fill();
    } else if (shape === "diamond" || shape === "shard") {
      ctx.beginPath();
      ctx.moveTo(0, -rad * 1.4);
      ctx.lineTo(rad * 0.9, 0);
      ctx.lineTo(0, rad * 1.4);
      ctx.lineTo(-rad * 0.9, 0);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "spark") {
      ctx.lineWidth = Math.max(1.2, rad * 0.45);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-rad * 1.6, 0);
      ctx.lineTo(rad * 1.6, 0);
      ctx.stroke();
    } else if (shape === "ring" || shape === "bubble") {
      ctx.lineWidth = Math.max(1.1, 1.4 * sc);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.25, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function spawnImpactBurst(particlesArr, x, y, atkType, vfx, fallbackColor) {
    if (!Array.isArray(particlesArr)) return;
    const shapeMap = {
      feu: "diamond",
      eau: "bubble",
      plante: "leaf",
      electro: "spark",
      psy: "star",
      roche: "shard",
    };
    const shape = shapeMap[atkType] || "star";
    const col = fallbackColor || "#fde047";
    const count = 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 75 + Math.random() * 95;
      particlesArr.push({
        x,
        y,
        z: 12 + Math.random() * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 20 + Math.random() * 40,
        r: 3 + Math.random() * 3.5,
        rot: a,
        vrot: (Math.random() - 0.5) * 10,
        shape: i % 3 === 0 ? "star" : shape,
        color: i % 2 === 0 ? col : "#fffdf7",
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.55,
      });
    }
  }

  function drawBossExplosion(ctx, exp, timeSec, projFn) {
    if (!exp) return;
    const prog = 1 - clamp(exp.life / Math.max(0.01, exp.maxLife), 0, 1);
    const alpha = clamp(1 - Math.pow(prog, 1.6), 0, 1);
    const gPt = mapPt(projFn, exp.x, exp.y, 0);
    const midPt = mapPt(projFn, exp.x, exp.y, 26);
    const topPt = mapPt(projFn, exp.x, exp.y, 290);
    const sc = gPt.scale;
    const is25d = typeof projFn === "function";
    const pitchY = is25d ? 0.62 : 1.0;
    const cols = exp.colors || ["#fde047", "#38bdf8", "#f97316"];
    const c0 = cols[0] || "#fde047";
    const c1 = cols[1] || "#38bdf8";
    const c2 = cols[2] || "#f97316";

    ctx.save();

    // 1. Grande colonne de lumière céleste montant du boss vaincu
    const colAlpha = clamp(1 - prog * 1.15, 0, 1);
    if (colAlpha > 0.02) {
      const colW = (52 * (1 - prog * 0.55) + Math.sin(timeSec * 28) * 6) * sc;
      const grad = ctx.createLinearGradient(gPt.x, gPt.y, topPt.x, topPt.y);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.22, c0);
      grad.addColorStop(0.65, c1);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = colAlpha * 0.82;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(gPt.x - colW, gPt.y);
      ctx.lineTo(gPt.x + colW, gPt.y);
      ctx.lineTo(topPt.x + colW * 0.35, topPt.y);
      ctx.lineTo(topPt.x - colW * 0.35, topPt.y);
      ctx.closePath();
      ctx.fill();

      // Cœur blanc incandescent de la colonne
      ctx.globalAlpha = colAlpha * 0.95;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(gPt.x - colW * 0.34, gPt.y);
      ctx.lineTo(gPt.x + colW * 0.34, gPt.y);
      ctx.lineTo(topPt.x + colW * 0.1, topPt.y);
      ctx.lineTo(topPt.x - colW * 0.1, topPt.y);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Rayons de supernova rotatifs à l'épicentre
    const rayAlpha = clamp(1 - prog * 1.25, 0, 1);
    if (rayAlpha > 0.02) {
      ctx.save();
      ctx.translate(midPt.x, midPt.y);
      ctx.rotate(timeSec * 1.45);
      const numRays = 12;
      const maxLen = (70 + easeOutCubic(prog) * 210) * sc;
      for (let i = 0; i < numRays; i++) {
        const a = (i / numRays) * Math.PI * 2;
        const rLen = maxLen * (i % 2 === 0 ? 1.0 : 0.68);
        const spread = 0.085;
        ctx.globalAlpha = rayAlpha * (i % 2 === 0 ? 0.65 : 0.42);
        ctx.fillStyle = i % 3 === 0 ? "#ffffff" : (i % 3 === 1 ? c0 : c1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - spread) * rLen, Math.sin(a - spread) * rLen);
        ctx.lineTo(Math.cos(a + spread) * rLen, Math.sin(a + spread) * rLen);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Trois ondes de choc concentriques géantes au sol
    for (let k = 0; k < 3; k++) {
      const localP = clamp((prog - k * 0.11) / 0.78, 0, 1);
      if (localP <= 0 || localP >= 1) continue;
      const rRing = (28 + easeOutCubic(localP) * (240 + k * 55)) * sc;
      const rAlpha = (1 - localP) * 0.9;
      ctx.globalAlpha = rAlpha;
      ctx.strokeStyle = k === 0 ? "#ffffff" : (k === 1 ? c0 : c2);
      ctx.lineWidth = Math.max(2, (11 - k * 2.5) * (1 - localP * 0.7) * sc);
      ctx.beginPath();
      ctx.ellipse(gPt.x, gPt.y, rRing, rRing * pitchY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Anneaux d'énergie ascendants autour du pilier
    for (let r = 0; r < 4; r++) {
      const rp = clamp((prog * 1.4 - r * 0.14), 0, 1);
      if (rp <= 0 || rp >= 1) continue;
      const rPt = mapPt(projFn, exp.x, exp.y, rp * 220);
      const rr = (66 - rp * 22) * rPt.scale;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.88;
      ctx.strokeStyle = r % 2 === 0 ? "#fde047" : c1;
      ctx.lineWidth = Math.max(1.8, 3.8 * rPt.scale);
      ctx.beginPath();
      ctx.ellipse(rPt.x, rPt.y, rr, rr * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Étoile centrale brillante qui implose puis s'efface
    const coreScale = prog < 0.18 ? (prog / 0.18) : (1 - (prog - 0.18) / 0.82);
    if (coreScale > 0.02) {
      const cr = (54 * coreScale) * sc;
      ctx.globalAlpha = clamp(alpha * 1.15, 0, 1);
      ctx.fillStyle = c0;
      drawStar(ctx, midPt.x, midPt.y, cr * 1.35, cr * 0.55, 8, -timeSec * 3.5);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(midPt.x, midPt.y, cr * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  const vfxMod = {
    drawBeam,
    drawAoeWave,
    drawAttackFx,
    drawProjectile,
    drawParticle,
    spawnImpactBurst,
    drawBossExplosion,
  };

  if (typeof window !== "undefined") {
    window.DinopokVFX = vfxMod;
    window.AssemblageActors = window.AssemblageActors || {};
    if (window.AssemblageActors["dinopok_dinos"]) {
      window.AssemblageActors["dinopok_dinos"].vfx = vfxMod;
    }
  }
})();
