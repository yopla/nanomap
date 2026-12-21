// Runner partagé H2 pour les Mini-jeux Best-Of (DinoAlien & Assemblage) :
// - Pont 100% compatible avec DinoAlienGames (init / resize / update / draw / safeTop / input / api)
// - Rendu tableau 3D thématique sur les 7 Murs ou SkySphere 360° via H2MiniGameHost
// - Ouverture plein écran par clic long + HUD adaptatif + carte de fin + sortie propre
(function () {
  if (window.H2MiniGameArcade) return;

  const DIFFICULTY_MULT = {
    cool: 1.35,
    normal: 1.0,
    turbo: 0.78
  };

  const MGA_DOODLE_ICONS = {
    audioOn:
      '<path d="M13.1 6.4 Q9.8 9.2 7.6 10.5 Q4.7 10.2 3.8 11.1 Q3.4 14.3 4 17.2 Q5.4 17.9 7.8 17.6 Q10.2 19.4 13.1 21.9 Q13.8 14.2 13.1 6.4 Z" fill="currentColor" fill-opacity="0.16"></path>' +
      '<path d="M17.6 10.4 Q20.1 13.9 17.4 17.7"></path>' +
      '<path d="M21.1 7.2 Q25.3 13.8 21 20.8" opacity="0.65"></path>',
    audioOff:
      '<path d="M13.1 6.4 Q9.8 9.2 7.6 10.5 Q4.7 10.2 3.8 11.1 Q3.4 14.3 4 17.2 Q5.4 17.9 7.8 17.6 Q10.2 19.4 13.1 21.9 Q13.8 14.2 13.1 6.4 Z" fill="currentColor" fill-opacity="0.16"></path>' +
      '<path d="M17.8 10.6 Q21.1 14 23.8 17.4"></path>' +
      '<path d="M23.7 10.5 Q20.8 14.2 17.6 17.5"></path>',
    restart:
      '<path d="M21.6 11.2 A8.2 8.2 0 1 0 21.2 18.2"></path>' +
      '<path d="M17.6 7.4 L22.1 11.4 L17.4 12.6"></path>',
    close:
      '<path d="M6.8 6.9 Q14.2 13.7 21.3 21.4" stroke-width="2.9"></path>' +
      '<path d="M21.4 6.6 Q14.1 13.9 6.6 21.3" stroke-width="2.9"></path>',
    back:
      '<path d="M22.2 14.2 Q14.4 13.7 6.2 14.1"></path>' +
      '<path d="M11.8 8.3 Q8.4 11.3 5.9 14.1 Q8.7 16.9 12.1 19.9"></path>',
    star:
      '<path d="M14.1 3.8 L17.1 10.2 L24 10.9 L18.8 15.6 L20.3 22.6 L14 19 L7.7 22.5 L9.2 15.6 L4 10.8 L11 10.1 Z" fill="currentColor" fill-opacity="0.24"></path>',
    timer:
      '<path d="M10.4 4.2 Q14 3.4 17.6 4.3"></path>' +
      '<path d="M14 4.2 L14 6.9"></path>' +
      '<path d="M6.4 15.4 C6.1 10.1 9.6 6.6 14.2 6.8 C18.9 7 22.1 10.7 21.6 15.7 C21.2 20.6 17.7 23.8 13.6 23.4 C9.5 23 6.7 19.9 6.4 15.4 Z" fill="currentColor" fill-opacity="0.16"></path>' +
      '<path d="M14 10.8 L14 15.3 L17.2 17.1"></path>'
  };

  function mgaDoodleIcon(kind) {
    const body = MGA_DOODLE_ICONS[kind] || MGA_DOODLE_ICONS.star;
    return '<svg class="h2-doodle-ico h2-doodle-' + kind + '" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function cloneJson(obj, fallback) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return fallback;
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }
  }

  function drawMotif(ctx, motif, W, H, t, accent, hovered) {
    const cx = W * 0.5;
    const cy = H * 0.54;
    const pulse = hovered ? 1.08 + 0.04 * Math.sin(t * 7) : 1.0 + 0.03 * Math.sin(t * 2.6);
    const V = window.DinoAlienVisuals;

    ctx.save();
    if (motif === "race") {
      // Piste boucle + bolide néon
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, W * 0.32, H * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, W * 0.32, H * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const a = t * 2.2;
      const carX = cx + Math.cos(a) * W * 0.32;
      const carY = cy + Math.sin(a) * H * 0.24;
      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, -18, -10, 36, 20, 6);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(6, -6, 6, 12);
      ctx.restore();
    } else if (motif === "tactics") {
      // Grille tactique + unités bleues/rouges
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((W / 6) * i, 40);
        ctx.lineTo((W / 6) * i, H - 30);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, (H / 6) * i);
        ctx.lineTo(W - 30, (H / 6) * i);
        ctx.stroke();
      }
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 46 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 1.1 + (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#fb7185";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 95, cy + Math.sin(a) * 70, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motif === "lander") {
      // Terrain lunaire + plateforme + atterrisseur
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H * 0.72);
      ctx.lineTo(W * 0.28, H * 0.66);
      ctx.lineTo(W * 0.36, H * 0.76);
      ctx.lineTo(W * 0.64, H * 0.76);
      ctx.lineTo(W * 0.78, H * 0.62);
      ctx.lineTo(W, H * 0.72);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(W * 0.37, H * 0.75, W * 0.26, 8);
      const ly = cy - 42 + Math.sin(t * 2.4) * 18;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx, ly - 24);
      ctx.lineTo(cx + 22, ly + 12);
      ctx.lineTo(cx - 22, ly + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(cx - 8, ly + 13);
      ctx.lineTo(cx + 8, ly + 13);
      ctx.lineTo(cx, ly + 28 + Math.sin(t * 25) * 6);
      ctx.fill();
    } else if (motif === "chimes") {
      // Anneaux cristallins concentriques
      for (let i = 0; i < 4; i++) {
        const rx = cx + Math.sin(t * 1.4 + i * 1.2) * 85;
        const ry = cy - 50 + i * 38;
        ctx.strokeStyle = i % 2 === 0 ? "#a78bfa" : "#67e8f9";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 34, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (V && typeof V.drawAlienHero === "function") {
        V.drawAlienHero(ctx, cx, cy + 52, { scale: 0.78, time: t });
      }
    } else if (motif === "gravity") {
      // Puits gravitationnels + orbite soucoupe
      for (let i = 0; i < 2; i++) {
        const gx = i === 0 ? cx - 95 : cx + 95;
        const gy = i === 0 ? cy - 25 : cy + 35;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 58);
        g.addColorStop(0, accent);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, 58, 0, Math.PI * 2);
        ctx.fill();
      }
      const sa = t * 1.9;
      const sx = cx + Math.cos(sa) * 115;
      const sy = cy + Math.sin(sa * 2) * 52;
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.ellipse(sx, sy, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.beginPath();
      ctx.arc(sx, sy - 5, 10, Math.PI, 0);
      ctx.fill();
    } else if (motif === "embers") {
      // Lucioles & braises lumineuses
      for (let i = 0; i < 18; i++) {
        const px = ((i * 73 + t * (28 + (i % 4) * 12)) % (W - 40)) + 20;
        const py = H - ((i * 59 + t * (45 + (i % 5) * 14)) % (H - 40)) - 20;
        ctx.fillStyle = i % 5 === 0 ? "#a855f7" : (i % 2 === 0 ? "#fb923c" : "#fde047");
        ctx.beginPath();
        ctx.arc(px, py, 4 + (i % 3) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motif === "bomber") {
      // Grille blocs + bombe pulsante
      const cell = 42;
      const ox = cx - cell * 2.5;
      const oy = cy - cell * 2;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 5; c++) {
          ctx.fillStyle = (r % 2 === 1 && c % 2 === 1) ? "#475569" : ((r + c) % 2 === 0 ? "#1e1b2e" : "#27223b");
          ctx.fillRect(ox + c * cell, oy + r * cell, cell - 2, cell - 2);
        }
      }
      const bScale = 1 + 0.16 * Math.abs(Math.sin(t * 7));
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * bScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (motif === "dungeon3d") {
      // Couloir perspective 3D + idole dorée
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const inset = 36 + i * 36;
        ctx.strokeRect(inset, inset + 20, W - inset * 2, H - inset * 2 - 20);
      }
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(cx, cy + Math.sin(t * 3) * 6, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === "dojo") {
      // Dojo martial JCLCN
      ctx.fillStyle = "#451a03";
      ctx.fillRect(24, cy + 46, W - 48, 22);
      ctx.strokeStyle = "rgba(247, 201, 36, 0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 88, cy - 34, 176, 80);
      if (V && typeof V.drawDino === "function") {
        V.drawDino(ctx, cx, cy + 16, { scale: 1.0, color: "#f7c924", mood: hovered ? "panic" : "happy", time: t });
      }
    } else if (motif === "ftl") {
      // Titanosaure spatial + saut hyperespace
      for (let i = 0; i < 20; i++) {
        const sx = (i * 89 + t * 140) % W;
        const sy = (i * 53) % H;
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(sx, sy, 14, 2);
      }
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, cx - 95, cy - 30, 190, 68, 22);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 60, cy - 12, 38, 28);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(cx + 16, cy - 12, 38, 28);
    } else if (motif === "helldive") {
      // Cratère + balise d'extraction
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      const r = 42 + ((t * 45) % 45);
      ctx.globalAlpha = Math.max(0.15, 1 - (r - 42) / 45);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === "pinball") {
      // Bumpers + flippers + bille
      const bumpers = [[cx - 58, cy - 42], [cx + 58, cy - 42], [cx, cy + 4]];
      for (let i = 0; i < bumpers.length; i++) {
        ctx.fillStyle = i === 2 ? "#fde047" : accent;
        ctx.beginPath();
        ctx.arc(bumpers[i][0], bumpers[i][1], 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#fff8f0";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 72, cy + 88);
      ctx.lineTo(cx - 22, cy + 102);
      ctx.moveTo(cx + 72, cy + 88);
      ctx.lineTo(cx + 22, cy + 102);
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(cx + Math.cos(t * 4) * 44, cy - 18 + Math.sin(t * 5.3) * 32, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === "qix") {
      // Découpe géométrique Qix + étincelle
      ctx.fillStyle = "rgba(16, 185, 129, 0.28)";
      ctx.fillRect(46, 72, W * 0.45, H * 0.56);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(46, 72, W - 92, H - 122);
      const qx = cx + Math.cos(t * 2.5) * 65;
      const qy = cy + Math.sin(t * 3.1) * 52;
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(qx - 18, qy - 12);
      ctx.lineTo(qx + 18, qy + 12);
      ctx.moveTo(qx + 18, qy - 12);
      ctx.lineTo(qx - 18, qy + 12);
      ctx.stroke();
    } else if (motif === "billiards") {
      // Tapis billard + poches + billes
      ctx.fillStyle = "#065f46";
      drawRoundedRect(ctx, 42, 74, W - 84, H - 126, 18);
      ctx.fill();
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 10;
      ctx.stroke();
      const balls = [[cx - 56, cy, "#fff"], [cx + 28, cy - 18, "#f59e0b"], [cx + 52, cy + 14, "#38bdf8"], [cx + 24, cy + 26, "#f43f5e"]];
      for (const b of balls) {
        ctx.fillStyle = b[2];
        ctx.beginPath();
        ctx.arc(b[0], b[1], 14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motif === "tron") {
      // Motos-lumière & rubans néon
      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(56, cy + 60);
      ctx.lineTo(cx - 20, cy + 60);
      ctx.lineTo(cx - 20, cy - 30);
      ctx.lineTo(cx + 60, cy - 30);
      ctx.stroke();
      ctx.strokeStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(W - 56, cy - 65);
      ctx.lineTo(cx + 35, cy - 65);
      ctx.lineTo(cx + 35, cy + 45);
      ctx.stroke();
    } else if (motif === "laser") {
      // Faisceau laser rebondissant sur miroirs
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(54, cy + 60);
      ctx.lineTo(cx - 35, cy + 60);
      ctx.lineTo(cx - 35, cy - 55);
      ctx.lineTo(W - 60, cy - 55);
      ctx.stroke();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 50, cy + 45);
      ctx.lineTo(cx - 20, cy + 75);
      ctx.moveTo(cx - 50, cy - 40);
      ctx.lineTo(cx - 20, cy - 70);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(W - 60, cy - 55, 14 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === "fluidZen") {
      // Ondes zen + dinos apaisés
      for (let i = 0; i < 3; i++) {
        const rr = ((t * 48 + i * 38) % 115) + 12;
        ctx.strokeStyle = "#5eead4";
        ctx.globalAlpha = Math.max(0.08, 1 - rr / 130);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (V && typeof V.drawDino === "function") {
        V.drawDino(ctx, cx - 58, cy + 38, { scale: 0.72, color: "#38bdf8", mood: "happy", time: t });
        V.drawDino(ctx, cx + 58, cy + 38, { scale: 0.72, color: "#6ee7b7", mood: "happy", time: t + 0.8 });
      }
    } else if (motif === "drumsZen") {
      // Cristaux musicaux vibrants
      const cols = ["#f59e0b", "#38bdf8", "#a855f7", "#4ade80"];
      for (let i = 0; i < 4; i++) {
        const px = cx - 96 + i * 64;
        const py = cy + (i % 2 === 0 ? -18 : 22);
        const r = 24 + Math.sin(t * 4 + i * 1.4) * 4;
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motif === "constellations") {
      // Ciel nocturne + étoiles scintillantes reliées en constellation
      const pts = [
        [cx - 98, cy + 24],
        [cx - 56, cy - 34],
        [cx - 10, cy + 4],
        [cx + 38, cy - 42],
        [cx + 86, cy - 6],
        [cx + 62, cy + 44]
      ];
      ctx.strokeStyle = "#5ef2d6";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.72 + Math.sin(t * 2.4) * 0.18;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
      for (let i = 0; i < pts.length; i++) {
        const pulse = 1 + 0.18 * Math.sin(t * 3 + i * 1.1);
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 11 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#e0f2fe";
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 5 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function createTableauDrawer(themeSpec) {
    const tSpec = themeSpec || {};
    const bgTop = tSpec.bgTop || "#1a1428";
    const bgBot = tSpec.bgBot || "#0b0914";
    const accent = tSpec.accentColor || "#38bdf8";
    const motif = tSpec.motif || "tactics";
    const subtitle = tSpec.subtitle || "";

    return function drawTableau(ctx, rect, timeSec, info) {
      if (!ctx || !rect) return;
      const W = rect.w;
      const H = rect.h;
      ctx.save();
      ctx.translate(rect.x, rect.y);

      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bgTop);
      g.addColorStop(1, bgBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Étoiles subtiles en fond
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      for (let i = 0; i < 14; i++) {
        const sx = ((i * 97 + 23) % (W - 20)) + 10;
        const sy = ((i * 61 + 41) % (H - 40)) + 16;
        const sr = 1.1 + 0.8 * Math.sin(timeSec * 2 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.6, sr), 0, Math.PI * 2);
        ctx.fill();
      }

      drawMotif(ctx, motif, W, H, timeSec, accent, Boolean(info && info.hovered));

      if (subtitle) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        drawRoundedRect(ctx, 18, H - 42, W - 36, 28, 8);
        ctx.fill();
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "700 13px Fredoka, Nunito, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(subtitle, W * 0.5, H - 28);
      }

      ctx.restore();
    };
  }

  function registerArcadeGame(spec) {
    if (!window.H2MiniGameHost || !spec || !spec.id || !spec.gameId) return false;

    const isNoTimer = Boolean(spec.noTimer);
    const hasMicrogames = Boolean(spec.hasMicrogames);
    const basePlacement = Object.assign(
      {
        wall: "FRONT",
        u: 0.5,
        v: 0.5,
        yawDeg: 0,
        pitchDeg: 0,
        scale: 0.52,
        frameStyle: "neon"
      },
      spec.defaultPlacement || {}
    );

    const defaultParams = Object.assign(
      {},
      basePlacement,
      {
        difficulty: "normal",
        soundEnabled: true
      },
      spec.defaultParams || {}
    );

    const extraSchema = [];
    if (!isNoTimer) {
      extraSchema.push({
        key: "difficulty",
        label: "Difficulté",
        type: "select",
        options: [
          { value: "cool", label: "Cool (+35% temps)" },
          { value: "normal", label: "Normale" },
          { value: "turbo", label: "Turbo (-22% temps)" }
        ]
      });
    }
    extraSchema.push({ key: "soundEnabled", label: "Audio mini-jeu", type: "boolean" });
    if (Array.isArray(spec.extraSchema)) {
      for (let i = 0; i < spec.extraSchema.length; i++) {
        extraSchema.push(spec.extraSchema[i]);
      }
    }

    function mount(containerEl, hostApi) {
      const AudioMod = window.DinoAlienAudio || null;
      const VisualsMod = window.DinoAlienVisuals || null;
      const def = window.DinoAlienGames && typeof window.DinoAlienGames.get === "function"
        ? window.DinoAlienGames.get(spec.gameId)
        : null;

      const cfg = (hostApi && hostApi.params) || {};
      const accent = spec.accentColor || "#38bdf8";
      const useSceneBackdrop = Boolean(spec.sceneBackdrop || (hostApi && hostApi.sceneBackdrop));

      const root = document.createElement("div");
      root.className = "h2-mg-arcade" + (useSceneBackdrop ? " is-scene-backdrop" : "");
      root.style.setProperty("--mga-accent", accent);
      root.innerHTML = [
        '<canvas class="h2-mga-canvas"></canvas>',
        '<div class="h2-mga-hud" data-role="hud">',
        '  <div class="h2-mga-group">',
        '    <div class="h2-mga-pill h2-mga-title" data-role="titlePill"></div>',
        '    <div class="h2-mga-score-wrap">',
        '      <button class="h2-mga-pill h2-mga-score" type="button" data-role="scorePill" title="Score" aria-label="Score" aria-expanded="false">' + mgaDoodleIcon("star") + '<span data-role="scoreVal">0</span></button>',
        '      <div class="h2-mga-hs-pop" data-role="hsPopover" role="status" aria-live="polite">',
        '        <span class="h2-mga-hs-crown" aria-hidden="true">👑</span>',
        '        <span class="h2-mga-hs-text" data-role="hsPopText">Aucun record encore</span>',
        '      </div>',
        '    </div>',
        '  </div>',
        '  <div class="h2-mga-group">',
        '    <button class="h2-mga-btn h2-mga-icon-btn" type="button" data-role="audioBtn" title="Audio" aria-label="Audio">' + mgaDoodleIcon("audioOn") + '</button>',
        '    <button class="h2-mga-btn h2-mga-icon-btn" type="button" data-role="restartBtn" title="Recommencer" aria-label="Recommencer">' + mgaDoodleIcon("restart") + '</button>',
        '    <button class="h2-mga-btn h2-mga-exit-btn" type="button" data-role="exitBtn" title="Sortir du mini-jeu" aria-label="Sortir du mini-jeu">' + mgaDoodleIcon("close") + '<span>Sortir</span></button>',
        '  </div>',
        '</div>',
        '<div class="h2-mga-timer-wrap" data-role="timerWrap">',
        '  <span class="h2-mga-timer-icon">' + mgaDoodleIcon("timer") + '</span>',
        '  <div class="h2-mga-timer-track"><div class="h2-mga-timer-fill" data-role="timerFill"></div></div>',
        '</div>',
        '<div class="h2-mga-overlay" data-role="endOverlay">',
        '  <div class="h2-mga-card">',
        '    <div class="h2-mga-card-title" data-role="endTitle">FIN DE PARTIE</div>',
        '    <div class="h2-mga-card-sub" data-role="endSub"></div>',
        '    <div class="h2-mga-stats">',
        '      <div class="h2-mga-stat"><div class="h2-mga-stat-val" data-role="endScore">0</div><div class="h2-mga-stat-lbl">Score</div></div>',
        '      <div class="h2-mga-stat"><div class="h2-mga-stat-val" data-role="endBest">0</div><div class="h2-mga-stat-lbl" data-role="endBestLbl">Record</div></div>',
        '    </div>',
        '    <div class="h2-mga-record-wrap" data-role="recordWrap" style="display:none;flex-direction:column;gap:6px;margin:2px 0 8px;padding:8px 10px;background:rgba(29,24,57,0.72);border:1.5px solid rgba(246,222,120,0.55);border-radius:10px;align-items:center;">',
        '      <div style="font:800 11.5px system-ui,-apple-system,sans-serif;color:#f6de78;letter-spacing:0.02em;">👑 Nouveau record ! Ton nom (5 car. max)</div>',
        '      <div style="display:flex;gap:6px;align-items:center;justify-content:center;width:100%;">',
        '        <input type="text" maxlength="5" autocomplete="off" spellcheck="false" data-role="recordNameInput" placeholder="DINO" style="width:110px;text-align:center;text-transform:uppercase;font:800 15px system-ui,-apple-system,sans-serif;letter-spacing:0.12em;padding:5px 8px;border-radius:8px;border:1.5px solid rgba(246,222,120,0.68);background:#1b1636;color:#f6eed9;outline:none;" />',
        '        <button type="button" data-role="recordSaveBtn" style="padding:6px 12px;border-radius:8px;border:none;background:#f6de78;color:#1e1938;font:800 13px system-ui,-apple-system,sans-serif;cursor:pointer;">OK</button>',
        '      </div>',
        '    </div>',
        '    <div class="h2-mga-actions">',
        '      <button class="h2-mga-btn-primary" type="button" data-role="replayBtn">' + mgaDoodleIcon("restart") + '<span>Rejouer</span></button>',
        '      <button class="h2-mga-btn-secondary" type="button" data-role="returnBtn">' + mgaDoodleIcon("back") + '<span data-role="returnLabel">Retour</span></button>',
        '    </div>',
        '  </div>',
        '</div>',
        '<div class="h2-mga-overlay h2-mga-rules-overlay" data-role="rulesOverlay">',
        '  <div class="h2-mga-card h2-mga-rules-card" role="dialog" aria-modal="true" aria-label="Règles du jeu">',
        '    <div class="h2-mga-card-title" data-role="rulesTitle">Règles</div>',
        '    <div class="h2-mga-card-sub" data-role="rulesSub"></div>',
        '    <ul class="h2-mga-rules-list" data-role="rulesList"></ul>',
        '    <div class="h2-mga-actions">',
        '      <button class="h2-mga-btn-primary" type="button" data-role="rulesPlayBtn"><span data-role="rulesPlayLabel">Jouer</span></button>',
        '      <button class="h2-mga-btn-secondary" type="button" data-role="rulesExitBtn">' + mgaDoodleIcon("back") + '<span data-role="rulesExitLabel">Sortir</span></button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join("");
      containerEl.appendChild(root);

      const canvas = root.querySelector(".h2-mga-canvas");
      const ctx = canvas.getContext("2d");
      const hudEl = root.querySelector('[data-role="hud"]');
      const titlePill = root.querySelector('[data-role="titlePill"]');
      const scorePill = root.querySelector('[data-role="scorePill"]');
      const scoreValEl = root.querySelector('[data-role="scoreVal"]');
      const hsPopover = root.querySelector('[data-role="hsPopover"]');
      const hsPopText = root.querySelector('[data-role="hsPopText"]');
      const audioBtn = root.querySelector('[data-role="audioBtn"]');
      const restartBtn = root.querySelector('[data-role="restartBtn"]');
      const exitBtn = root.querySelector('[data-role="exitBtn"]');
      const timerWrap = root.querySelector('[data-role="timerWrap"]');
      const timerFill = root.querySelector('[data-role="timerFill"]');
      const endOverlay = root.querySelector('[data-role="endOverlay"]');
      const endTitle = root.querySelector('[data-role="endTitle"]');
      const endSub = root.querySelector('[data-role="endSub"]');
      const endScoreEl = root.querySelector('[data-role="endScore"]');
      const endBestEl = root.querySelector('[data-role="endBest"]');
      const endBestLblEl = root.querySelector('[data-role="endBestLbl"]');
      const recordWrapEl = root.querySelector('[data-role="recordWrap"]');
      const recordNameInput = root.querySelector('[data-role="recordNameInput"]');
      const recordSaveBtn = root.querySelector('[data-role="recordSaveBtn"]');
      const replayBtn = root.querySelector('[data-role="replayBtn"]');
      const returnBtn = root.querySelector('[data-role="returnBtn"]');
      const returnLabelEl = root.querySelector('[data-role="returnLabel"]');
      const rulesOverlay = root.querySelector('[data-role="rulesOverlay"]');
      const rulesTitleEl = root.querySelector('[data-role="rulesTitle"]');
      const rulesSubEl = root.querySelector('[data-role="rulesSub"]');
      const rulesListEl = root.querySelector('[data-role="rulesList"]');
      const rulesPlayBtn = root.querySelector('[data-role="rulesPlayBtn"]');
      const rulesPlayLabelEl = root.querySelector('[data-role="rulesPlayLabel"]');
      const rulesExitBtn = root.querySelector('[data-role="rulesExitBtn"]');
      const rulesExitLabelEl = root.querySelector('[data-role="rulesExitLabel"]');

      const hasRulesModal = Boolean(spec.rulesModal && typeof spec.rulesModal === "object");
      let rulesDismissedOnce = false;
      let hsPopTimer = null;

      if (hasRulesModal) {
        const rm = spec.rulesModal;
        if (rulesTitleEl) rulesTitleEl.textContent = String(rm.title || spec.shortTitle || spec.label || spec.id);
        if (rulesSubEl) {
          rulesSubEl.textContent = String(rm.subtitle || "");
          rulesSubEl.style.display = rm.subtitle ? "" : "none";
        }
        if (rulesPlayLabelEl) rulesPlayLabelEl.textContent = String(rm.playLabel || "Jouer");
        else if (rulesPlayBtn) rulesPlayBtn.textContent = String(rm.playLabel || "Jouer");
        if (rulesExitLabelEl) rulesExitLabelEl.textContent = String(rm.exitLabel || "Sortir");
        if (rulesListEl && Array.isArray(rm.items) && typeof document !== "undefined" && typeof document.createElement === "function") {
          rulesListEl.innerHTML = "";
          for (let i = 0; i < rm.items.length; i++) {
            const it = rm.items[i];
            if (!it) continue;
            const li = document.createElement("li");
            li.className = "h2-mga-rules-item";
            const ico = document.createElement("span");
            ico.className = "h2-mga-rules-ico";
            ico.textContent = String(it.icon || "•");
            const txt = document.createElement("span");
            txt.className = "h2-mga-rules-txt";
            txt.textContent = String(typeof it === "string" ? it : (it.text || ""));
            li.appendChild(ico);
            li.appendChild(txt);
            rulesListEl.appendChild(li);
          }
        }
      }

      const useFirebaseHighScore = Boolean(spec.firebaseHighScore);
      const hsMetaKey = "h2_mg_highscore_meta_v1_" + spec.id;
      const lastPlayerNameKey = "h2_mg_player_name_v1";
      const fbHsPath = "minigames/" + spec.id + "/highScore";
      let fbHsRef = null;
      let fbHsHandler = null;
      let pendingRecordScore = 0;

      function sanitizeChampionName(raw) {
        let s = String(raw || "").trim().toUpperCase();
        if (typeof s.normalize === "function") {
          s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        }
        return s.replace(/[^A-Z0-9 _-]/g, "").trim().slice(0, 5);
      }

      function loadLocalHsMeta() {
        try {
          if (typeof localStorage === "undefined") return { score: 0, name: "" };
          const raw = localStorage.getItem(hsMetaKey);
          if (!raw) return { score: 0, name: "" };
          const parsed = JSON.parse(raw);
          return {
            score: Math.max(0, Math.floor(Number(parsed && parsed.score) || 0)),
            name: sanitizeChampionName(parsed && parsed.name)
          };
        } catch (_) {
          return { score: 0, name: "" };
        }
      }

      function saveLocalHsMeta(score, name) {
        try {
          if (typeof localStorage === "undefined") return;
          localStorage.setItem(hsMetaKey, JSON.stringify({
            score: Math.max(0, Math.floor(Number(score) || 0)),
            name: sanitizeChampionName(name),
            updatedAt: Date.now()
          }));
        } catch (_) {}
      }

      function loadLastPlayerName() {
        try {
          if (typeof localStorage === "undefined") return "";
          return sanitizeChampionName(localStorage.getItem(lastPlayerNameKey) || "");
        } catch (_) {
          return "";
        }
      }

      function saveLastPlayerName(name) {
        try {
          if (typeof localStorage === "undefined") return;
          const clean = sanitizeChampionName(name);
          if (clean) localStorage.setItem(lastPlayerNameKey, clean);
        } catch (_) {}
      }

      function getFiremojiApi() {
        try {
          const reg = typeof window !== "undefined" ? window.H2Registry : null;
          if (!reg || typeof reg.get !== "function") return null;
          const entry = reg.get("firemoji360");
          return entry && entry.api ? entry.api : entry;
        } catch (_) {}
        return null;
      }

      function getFiremojiFirebaseDb() {
        try {
          const api = getFiremojiApi();
          if (api && typeof api.getFirebaseDatabase === "function") {
            return api.getFirebaseDatabase() || null;
          }
        } catch (_) {}
        return null;
      }

      function getFiremojiFirebaseUid() {
        try {
          const api = getFiremojiApi();
          if (api && typeof api.getFirebaseUid === "function") {
            return String(api.getFirebaseUid() || "");
          }
        } catch (_) {}
        return "";
      }

      const hsRecord = useFirebaseHighScore ? loadLocalHsMeta() : { score: 0, name: "" };

      function formatHsPopoverText() {
        if (hsRecord.score > 0) {
          return hsRecord.name ? ("Record : " + hsRecord.score + " · " + hsRecord.name) : ("Record : " + hsRecord.score);
        }
        return "Aucun record encore";
      }

      function setHsPopoverOpen(open) {
        if (!hsPopover) return;
        if (hsPopTimer) { clearTimeout(hsPopTimer); hsPopTimer = null; }
        const show = Boolean(open && useFirebaseHighScore);
        if (hsPopover.classList) {
          hsPopover.classList.toggle("is-open", show);
        }
        if (scorePill && typeof scorePill.setAttribute === "function") {
          scorePill.setAttribute("aria-expanded", show ? "true" : "false");
        }
        if (show) {
          if (hsPopText) hsPopText.textContent = formatHsPopoverText();
          hsPopTimer = setTimeout(() => {
            hsPopTimer = null;
            if (!unmounted) setHsPopoverOpen(false);
          }, 4000);
        }
      }

      function syncHsToGameState() {
        if (!useFirebaseHighScore) return;
        if (state.gameState && typeof state.gameState === "object") {
          state.gameState.highScore = hsRecord.score;
          state.gameState.highScoreName = hsRecord.name;
        }
        if (endBestEl) endBestEl.textContent = String(hsRecord.score);
        if (endBestLblEl) {
          endBestLblEl.textContent = hsRecord.name ? ("Record · " + hsRecord.name) : "Record";
        }
        if (hsPopText) {
          hsPopText.textContent = formatHsPopoverText();
        }
      }

      function writeHighScoreToFirebase(score, name) {
        if (!useFirebaseHighScore) return;
        const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
        const cleanName = sanitizeChampionName(name);
        if (cleanScore < hsRecord.score) return;
        hsRecord.score = cleanScore;
        hsRecord.name = cleanName || hsRecord.name;
        saveLocalHsMeta(hsRecord.score, hsRecord.name);
        syncHsToGameState();
        const db = getFiremojiFirebaseDb();
        if (db && typeof db.ref === "function") {
          try {
            const payload = {
              score: hsRecord.score,
              name: hsRecord.name,
              updatedAt: (typeof window !== "undefined" && window.firebase && window.firebase.database && window.firebase.database.ServerValue)
                ? window.firebase.database.ServerValue.TIMESTAMP
                : Date.now()
            };
            const ownerUid = getFiremojiFirebaseUid();
            if (ownerUid) payload.ownerUid = ownerUid;
            const p = db.ref(fbHsPath).set(payload);
            if (p && typeof p.catch === "function") p.catch(() => {});
          } catch (_) {}
        }
      }

      function attachFirebaseHighScoreListener() {
        if (!useFirebaseHighScore || fbHsRef) return;
        const db = getFiremojiFirebaseDb();
        if (!db || typeof db.ref !== "function") return;
        try {
          fbHsRef = db.ref(fbHsPath);
          fbHsHandler = (snap) => {
            if (!snap || typeof snap.val !== "function") return;
            const val = snap.val();
            if (!val || typeof val !== "object") return;
            const rScore = Math.max(0, Math.floor(Number(val.score) || 0));
            const rName = sanitizeChampionName(val.name);
            if (rScore > hsRecord.score || (rScore === hsRecord.score && rName && rName !== hsRecord.name)) {
              hsRecord.score = rScore;
              hsRecord.name = rName;
              saveLocalHsMeta(hsRecord.score, hsRecord.name);
              syncHsToGameState();
            }
          };
          fbHsRef.on("value", fbHsHandler);
        } catch (_) {
          fbHsRef = null;
          fbHsHandler = null;
        }
      }

      function commitRecordNameFromInput() {
        if (!useFirebaseHighScore || pendingRecordScore <= 0 || !recordNameInput) return;
        const chosen = sanitizeChampionName(recordNameInput.value);
        if (chosen) {
          saveLastPlayerName(chosen);
          writeHighScoreToFirebase(pendingRecordScore, chosen);
        }
        pendingRecordScore = 0;
        if (recordWrapEl) recordWrapEl.style.display = "none";
      }

      if (useFirebaseHighScore) {
        if (scorePill) {
          if (scorePill.classList) scorePill.classList.add("is-interactive");
          scorePill.title = "Voir le record";
          if (typeof scorePill.setAttribute === "function") {
            scorePill.setAttribute("aria-label", "Score et record");
          }
        }
        attachFirebaseHighScoreListener();
      }

      titlePill.textContent = (spec.icon ? spec.icon + " " : "") + (spec.shortTitle || spec.label || spec.id);
      if (spec.hideTitlePill && titlePill) titlePill.style.display = "none";
      if (spec.hideScorePill && scorePill) scorePill.style.display = "none";
      if (spec.hideAudioBtn && audioBtn) audioBtn.style.display = "none";
      if (typeof spec.returnLabel === "string" && spec.returnLabel.trim()) {
        if (returnLabelEl) returnLabelEl.textContent = spec.returnLabel.trim();
        else if (returnBtn) returnBtn.textContent = spec.returnLabel.trim();
      }

      let viewW = 800;
      let viewH = 600;
      let safeTop = isNoTimer ? 84 : 108;
      let rafId = 0;
      let lastTs = 0;
      let unmounted = false;

      const diffId = String(cfg.difficulty || "normal");
      const timeMult = DIFFICULTY_MULT[diffId] || 1.0;

      const state = {
        time: 0,
        elapsed: 0,
        duration: (isNoTimer || hasMicrogames) ? 0 : Math.max(8, (Number(spec.durationSec) || 40) * timeMult),
        progress: 0,
        score: 0,
        dinosSaved: 0,
        finished: false,
        won: false,
        awaitingRules: false,
        endMsg: "",
        hudTimerOverride: hasMicrogames ? { visible: true, ratio: 1 } : null,
        gameState: null
      };

      const input = {
        x: 400,
        y: 300,
        down: false,
        justDown: false,
        justUp: false,
        rightDown: false,
        justRightDown: false,
        justRightUp: false,
        button: 0,
        dx: 0,
        dy: 0,
        rubEnergy: 0,
        swipeUp: false,
        swipeDown: false,
        swipeLeft: false,
        swipeRight: false,
        _prevX: 400,
        _prevY: 300,
        _downX: 400,
        _downY: 300,
        _swiped: false,
        keys: { left: false, right: false, up: false, down: false, action: false },
        justKeys: { left: false, right: false, up: false, down: false, action: false }
      };

      if (AudioMod && typeof AudioMod.setEnabled === "function") {
        AudioMod.setEnabled(cfg.soundEnabled !== false);
      }

      function syncAudioBtn() {
        if (!audioBtn || !AudioMod) return;
        const enabled = Boolean(AudioMod.isEnabled());
        audioBtn.innerHTML = mgaDoodleIcon(enabled ? "audioOn" : "audioOff");
        if (audioBtn.classList && typeof audioBtn.classList.toggle === "function") {
          audioBtn.classList.toggle("is-muted", !enabled);
        }
      }

      function measureSafeTop() {
        const timerShown = state.hudTimerOverride
          ? Boolean(state.hudTimerOverride.visible)
          : (!isNoTimer && state.duration > 0);
        const fallback = timerShown ? 108 : 84;
        const target = (timerShown && timerWrap) ? timerWrap : hudEl;
        if (target && typeof target.getBoundingClientRect === "function" && canvas && typeof canvas.getBoundingClientRect === "function") {
          const cr = canvas.getBoundingClientRect();
          const tr = target.getBoundingClientRect();
          if (tr && Number.isFinite(tr.bottom) && tr.height > 0 && tr.bottom > 0 && tr.bottom < viewH * 0.45) {
            return Math.max(fallback, Math.ceil(tr.bottom - (cr.top || 0)) + 14);
          }
        }
        return fallback;
      }

      function updateHudUi() {
        if (!spec.hideScorePill) {
          const scoreLabel = isNoTimer ? "Mode Zen" : String(state.score);
          if (scoreValEl) {
            scoreValEl.textContent = scoreLabel;
          } else {
            scorePill.textContent = scoreLabel;
          }
        }
        const timerShown = state.hudTimerOverride
          ? Boolean(state.hudTimerOverride.visible)
          : (!isNoTimer && state.duration > 0);
        if (timerWrap) {
          timerWrap.classList.toggle("is-hidden", !timerShown);
        }
        if (timerShown && timerFill) {
          const ratio = state.hudTimerOverride
            ? clamp(state.hudTimerOverride.ratio, 0, 1)
            : clamp(1 - state.elapsed / Math.max(0.1, state.duration), 0, 1);
          timerFill.style.width = (ratio * 100).toFixed(1) + "%";
          timerFill.style.background = ratio > 0.45 ? "#58b882" : (ratio > 0.22 ? "#f6de78" : "#df6b61");
        }
      }

      function resetInputTransients() {
        input.justDown = false;
        input.justUp = false;
        input.justRightDown = false;
        input.justRightUp = false;
        input.swipeUp = false;
        input.swipeDown = false;
        input.swipeLeft = false;
        input.swipeRight = false;
        input.justKeys.left = false;
        input.justKeys.right = false;
        input.justKeys.up = false;
        input.justKeys.down = false;
        input.justKeys.action = false;
      }

      function resize() {
        const rect = (root && typeof root.getBoundingClientRect === "function")
          ? root.getBoundingClientRect()
          : { width: window.innerWidth || 800, height: window.innerHeight || 600 };
        const isMobileClient = (() => {
          try {
            const nav = typeof navigator !== "undefined" ? navigator : null;
            const ua = (nav && nav.userAgent) ? nav.userAgent : "";
            const platform = (nav && nav.platform) ? nav.platform : "";
            const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
            if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
            if (platform === "MacIntel" && touchPoints > 1) return true;
            if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
              const coarse = window.matchMedia("(pointer: coarse)").matches;
              const minScreen = (typeof screen !== "undefined" && screen)
                ? Math.min(screen.width || 9999, screen.height || 9999)
                : 9999;
              if (coarse && minScreen <= 900) return true;
            }
          } catch (_) {}
          return false;
        })();
        const dpr = Math.min(isMobileClient ? 1.25 : 2, window.devicePixelRatio || 1);
        const prevW = viewW;
        const prevH = viewH;
        viewW = Math.max(320, Math.round(rect.width || window.innerWidth || 800));
        viewH = Math.max(320, Math.round(rect.height || window.innerHeight || 600));
        canvas.width = Math.round(viewW * dpr);
        canvas.height = Math.round(viewH * dpr);
        if (ctx && typeof ctx.setTransform === "function") {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        safeTop = measureSafeTop();
        if (state.gameState && typeof state.gameState === "object") {
          const oldW = state.gameState.W || prevW || viewW;
          const oldH = state.gameState.H || prevH || viewH;
          state.gameState.W = viewW;
          state.gameState.H = viewH;
          state.gameState.safeTop = safeTop;
          if (def && typeof def.resize === "function") {
            def.resize(state.gameState, viewW, viewH, oldW, oldH);
          }
        }
      }

      function finishGame(won, msg) {
        if (state.finished) return;
        state.finished = true;
        state.won = Boolean(won);
        state.endMsg = msg || (won ? "Mission accomplie !" : "Temps écoulé !");
        const rem = (isNoTimer || hasMicrogames || state.duration <= 0)
          ? 0
          : Math.max(0, state.duration - state.elapsed);
        const bonus = state.won ? Math.round(100 + Math.min(90, rem) * 5) : Math.round(state.progress * 50);
        const finalScore = Math.max(state.score, bonus);
        state.score = finalScore;
        const prevBest = useFirebaseHighScore
          ? Math.max(hsRecord.score, (hostApi && typeof hostApi.getBestScore === "function") ? (Number(hostApi.getBestScore()) || 0) : 0)
          : 0;
        const bestLocal = (hostApi && typeof hostApi.saveBestScore === "function")
          ? hostApi.saveBestScore(finalScore)
          : finalScore;
        const best = useFirebaseHighScore ? Math.max(bestLocal, prevBest) : bestLocal;

        if (AudioMod) {
          if (state.won && typeof AudioMod.playWin === "function") AudioMod.playWin();
          else if (!state.won && typeof AudioMod.playFail === "function") AudioMod.playFail();
        }

        endTitle.textContent = state.won ? "🏆 VICTOIRE !" : "💥 FIN DE PARTIE";
        endTitle.className = "h2-mga-card-title " + (state.won ? "is-win" : "is-lose");
        endSub.textContent = state.endMsg;
        endScoreEl.textContent = String(finalScore);
        endBestEl.textContent = String(best);

        if (useFirebaseHighScore) {
          attachFirebaseHighScoreListener();
          if (finalScore > prevBest && finalScore > 0) {
            const defaultName = loadLastPlayerName() || hsRecord.name || "";
            pendingRecordScore = finalScore;
            writeHighScoreToFirebase(finalScore, defaultName);
            if (recordNameInput) {
              recordNameInput.value = defaultName;
              setTimeout(() => {
                if (!unmounted && recordNameInput && typeof recordNameInput.focus === "function") {
                  try { recordNameInput.focus(); } catch (_) {}
                }
              }, 80);
            }
            if (recordWrapEl) recordWrapEl.style.display = "flex";
          } else {
            pendingRecordScore = 0;
            if (recordWrapEl) recordWrapEl.style.display = "none";
          }
          syncHsToGameState();
        }
        endOverlay.classList.add("is-open");
        updateHudUi();
      }

      function dismissRulesModal() {
        if (!state.awaitingRules) return;
        state.awaitingRules = false;
        rulesDismissedOnce = true;
        if (rulesOverlay && rulesOverlay.classList) rulesOverlay.classList.remove("is-open");
        if (AudioMod && typeof AudioMod.unlock === "function") AudioMod.unlock();
        resetInputTransients();
      }

      function startRun(opts) {
        state.elapsed = 0;
        state.progress = 0;
        state.score = 0;
        state.dinosSaved = 0;
        state.finished = false;
        state.won = false;
        state.endMsg = "";
        state.hudTimerOverride = hasMicrogames ? { visible: true, ratio: 1 } : null;
        state.duration = (isNoTimer || hasMicrogames) ? 0 : Math.max(8, (Number(spec.durationSec) || 40) * timeMult);
        pendingRecordScore = 0;
        if (recordWrapEl) recordWrapEl.style.display = "none";
        endOverlay.classList.remove("is-open");
        setHsPopoverOpen(false);
        const shouldShowRules = Boolean(hasRulesModal && opts && opts.showRules && !rulesDismissedOnce);
        state.awaitingRules = shouldShowRules;
        if (rulesOverlay && rulesOverlay.classList) {
          rulesOverlay.classList.toggle("is-open", shouldShowRules);
        }
        safeTop = measureSafeTop();

        const meta = Object.assign(
          {
            id: spec.gameId,
            name: spec.label || spec.id,
            icon: spec.icon || "🎮",
            noTimer: isNoTimer,
            durationSec: Number(spec.durationSec) || 40
          },
          cloneJson(spec.gameMeta || {}, {})
        );
        const mergedParams = Object.assign({}, meta.params || {}, cfg || {}, {
          sceneBackdrop: useSceneBackdrop
        });
        const forcedMicroId = String(cfg.forcedMicroId || "");

        if (def && typeof def.init === "function") {
          state.gameState = def.init({
            W: viewW,
            H: viewH,
            safeTop,
            params: mergedParams,
            meta,
            forcedMicroId,
            mode: "color",
            difficulty: diffId,
            timeMult,
            gainMult: 1.0,
            audio: AudioMod,
            visuals: VisualsMod
          });
          if (state.gameState && typeof state.gameState === "object") {
            state.gameState.safeTop = safeTop;
          }
        } else {
          state.gameState = { W: viewW, H: viewH, safeTop };
        }
        if (useFirebaseHighScore) {
          attachFirebaseHighScoreListener();
          syncHsToGameState();
        }
        resetInputTransients();
        updateHudUi();
      }

      function stepFrame(dt) {
        if (unmounted) return;
        state.time += dt;

        input.dx = input.x - input._prevX;
        input.dy = input.y - input._prevY;
        input.rubEnergy = Math.hypot(input.dx, input.dy);
        input._prevX = input.x;
        input._prevY = input.y;
        if (input.down && !input._swiped) {
          const sdx = input.x - input._downX;
          const sdy = input.y - input._downY;
          if (Math.abs(sdy) > 28 && Math.abs(sdy) >= Math.abs(sdx)) {
            if (sdy < 0) input.swipeUp = true; else input.swipeDown = true;
            input._swiped = true;
          } else if (Math.abs(sdx) > 28 && Math.abs(sdx) > Math.abs(sdy)) {
            if (sdx < 0) input.swipeLeft = true; else input.swipeRight = true;
            input._swiped = true;
          }
        }

        safeTop = measureSafeTop();
        if (state.gameState && typeof state.gameState === "object") {
          state.gameState.safeTop = safeTop;
        }

        if (!state.finished && !state.awaitingRules && def) {
          if (!hasMicrogames) {
            state.elapsed += dt;
          }
          const gameApi = {
            W: viewW,
            H: viewH,
            safeTop,
            time: state.time,
            elapsed: state.elapsed,
            duration: state.duration,
            remaining: (isNoTimer || hasMicrogames || state.duration <= 0) ? 999 : Math.max(0, state.duration - state.elapsed),
            isPauseGame: isNoTimer,
            noTimer: isNoTimer,
            audio: AudioMod,
            visuals: VisualsMod,
            addScore(n) {
              if (isNoTimer) return;
              state.score = Math.max(0, state.score + Math.round(Number(n) || 0));
            },
            saveDino(n) {
              if (isNoTimer) return;
              state.dinosSaved += Math.max(0, Math.round(Number(n) || 1));
            },
            setProgress(p) {
              const n = Number(p);
              if (Number.isFinite(n)) state.progress = clamp(n, 0, 1);
            },
            setHudTimer(ratio, visible) {
              state.hudTimerOverride = {
                visible: visible !== false,
                ratio: clamp(ratio, 0, 1)
              };
            },
            setHudHint() {},
            grantMicrogameReward(_microId, res) {
              if (res && res.won) {
                return [{ icon: "⭐", amount: 1, color: accent }];
              }
              return [];
            },
            win(msg) { finishGame(true, msg); },
            fail(msg) { finishGame(false, msg); }
          };

          if (typeof def.update === "function") {
            def.update(dt, state.gameState, input, gameApi);
          }
          if (!state.finished && !isNoTimer && !hasMicrogames && state.duration > 0 && state.elapsed >= state.duration) {
            finishGame(false, "Temps écoulé !");
          }
          updateHudUi();
        }

        if (ctx && def && typeof def.draw === "function") {
          const drawApi = {
            W: viewW,
            H: viewH,
            safeTop,
            time: state.time,
            sceneBackdrop: useSceneBackdrop,
            audio: AudioMod,
            visuals: VisualsMod
          };
          ctx.save();
          ctx.clearRect(0, 0, viewW, viewH);
          def.draw(ctx, state.gameState, drawApi);
          ctx.restore();
        }

        resetInputTransients();
      }

      function canvasCoords(clientX, clientY) {
        const r = canvas && typeof canvas.getBoundingClientRect === "function"
          ? canvas.getBoundingClientRect()
          : { left: 0, top: 0, width: viewW, height: viewH };
        const w = r.width || viewW || 1;
        const h = r.height || viewH || 1;
        return {
          x: ((clientX - (r.left || 0)) / w) * viewW,
          y: ((clientY - (r.top || 0)) / h) * viewH
        };
      }

      const onPointerDown = (e) => {
        if (AudioMod && typeof AudioMod.unlock === "function") AudioMod.unlock();
        setHsPopoverOpen(false);
        if (state.awaitingRules) return;
        if (e.pointerType === "touch") return;
        const p = canvasCoords(e.clientX, e.clientY);
        input.x = p.x;
        input.y = p.y;
        input._prevX = p.x;
        input._prevY = p.y;
        input.button = e.button || 0;
        if (e.button === 2) {
          input.rightDown = true;
          input.justRightDown = true;
          return;
        }
        input._downX = p.x;
        input._downY = p.y;
        input._swiped = false;
        input.down = true;
        input.justDown = true;
      };
      const onPointerMove = (e) => {
        if (e.pointerType === "touch") return;
        const p = canvasCoords(e.clientX, e.clientY);
        input.x = p.x;
        input.y = p.y;
      };
      const onPointerUp = (e) => {
        if (e.pointerType === "touch") return;
        const p = canvasCoords(e.clientX, e.clientY);
        input.x = p.x;
        input.y = p.y;
        if (e.button === 2) {
          if (input.rightDown) input.justRightUp = true;
          input.rightDown = false;
          return;
        }
        if (input.down) input.justUp = true;
        input.down = false;
      };
      const onTouchStart = (e) => {
        if (AudioMod && typeof AudioMod.unlock === "function") AudioMod.unlock();
        setHsPopoverOpen(false);
        if (state.awaitingRules) return;
        if (e.cancelable) e.preventDefault();
        const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (!t) return;
        const p = canvasCoords(t.clientX, t.clientY);
        input.x = p.x;
        input.y = p.y;
        input._prevX = p.x;
        input._prevY = p.y;
        input._downX = p.x;
        input._downY = p.y;
        input._swiped = false;
        input.down = true;
        input.justDown = true;
      };
      const isUiControlTarget = (ev) => Boolean(
        ev && ev.target && typeof ev.target.closest === "function" &&
        ev.target.closest("button, a, input, select, textarea, [data-role='hud'], [data-role='endOverlay'], [data-role='rulesOverlay'], [data-role='hsPopover']")
      );
      const onTouchMove = (e) => {
        if (isUiControlTarget(e)) return;
        if (e.cancelable) e.preventDefault();
        const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        if (!t) return;
        const p = canvasCoords(t.clientX, t.clientY);
        input.x = p.x;
        input.y = p.y;
      };
      const onTouchEnd = (e) => {
        if (!isUiControlTarget(e) && e.cancelable) e.preventDefault();
        const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (t) {
          const p = canvasCoords(t.clientX, t.clientY);
          input.x = p.x;
          input.y = p.y;
        }
        if (!e.touches || e.touches.length === 0) {
          if (input.down) input.justUp = true;
          input.down = false;
        }
      };
      const onContextMenu = (e) => { e.preventDefault(); };

      const onKeyDown = (e) => {
        if (AudioMod && typeof AudioMod.unlock === "function") AudioMod.unlock();
        const k = e.key;
        if (state.awaitingRules) {
          if (k === "Enter" || k === " ") {
            if (e && typeof e.preventDefault === "function") e.preventDefault();
            dismissRulesModal();
          }
          return;
        }
        if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "a" || k === "A") {
          if (!input.keys.left) input.justKeys.left = true;
          input.keys.left = true;
        } else if (k === "ArrowRight" || k === "d" || k === "D") {
          if (!input.keys.right) input.justKeys.right = true;
          input.keys.right = true;
        } else if (k === "ArrowUp" || k === "z" || k === "Z" || k === "w" || k === "W") {
          if (!input.keys.up) input.justKeys.up = true;
          input.keys.up = true;
        } else if (k === "ArrowDown" || k === "s" || k === "S") {
          if (!input.keys.down) input.justKeys.down = true;
          input.keys.down = true;
        } else if (k === " " || k === "Enter") {
          e.preventDefault();
          if (!input.keys.action) input.justKeys.action = true;
          input.keys.action = true;
        }
      };
      const onKeyUp = (e) => {
        const k = e.key;
        if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "a" || k === "A") input.keys.left = false;
        else if (k === "ArrowRight" || k === "d" || k === "D") input.keys.right = false;
        else if (k === "ArrowUp" || k === "z" || k === "Z" || k === "w" || k === "W") input.keys.up = false;
        else if (k === "ArrowDown" || k === "s" || k === "S") input.keys.down = false;
        else if (k === " " || k === "Enter") input.keys.action = false;
      };

      function exitToH2() {
        commitRecordNameFromInput();
        if (hostApi && typeof hostApi.exit === "function") {
          hostApi.exit({
            won: state.won,
            score: state.score
          });
        }
      }

      if (recordSaveBtn) {
        recordSaveBtn.addEventListener("click", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          commitRecordNameFromInput();
        });
      }
      if (recordNameInput) {
        recordNameInput.addEventListener("keydown", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          if (e && e.key === "Enter") {
            commitRecordNameFromInput();
          }
        });
      }

      const onScorePillClick = (e) => {
        if (!useFirebaseHighScore) return;
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        syncHsToGameState();
        const isOpen = Boolean(hsPopover && hsPopover.classList && hsPopover.classList.contains("is-open"));
        setHsPopoverOpen(!isOpen);
      };
      if (scorePill && useFirebaseHighScore) {
        scorePill.addEventListener("click", onScorePillClick);
      }
      if (rulesPlayBtn) {
        rulesPlayBtn.addEventListener("click", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          dismissRulesModal();
        });
      }
      if (rulesExitBtn) {
        rulesExitBtn.addEventListener("click", (e) => {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          exitToH2();
        });
      }

      audioBtn.addEventListener("click", () => {
        if (!AudioMod) return;
        AudioMod.unlock();
        AudioMod.setEnabled(!AudioMod.isEnabled());
        syncAudioBtn();
      });
      restartBtn.addEventListener("click", () => {
        if (AudioMod) AudioMod.unlock();
        startRun({ showRules: false });
      });
      exitBtn.addEventListener("click", (e) => {
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        exitToH2();
      });
      replayBtn.addEventListener("click", () => {
        commitRecordNameFromInput();
        if (AudioMod) AudioMod.unlock();
        startRun({ showRules: false });
      });
      returnBtn.addEventListener("click", exitToH2);

      canvas.addEventListener("touchstart", onTouchStart, { passive: false });
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("touchend", onTouchEnd, { passive: false });
      window.addEventListener("touchcancel", onTouchEnd, { passive: false });
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("contextmenu", onContextMenu);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("resize", resize);

      function loop(ts) {
        if (unmounted) return;
        if (!lastTs) lastTs = ts;
        const dt = clamp((ts - lastTs) / 1000, 0.001, 0.05);
        lastTs = ts;
        stepFrame(dt);
        if (typeof requestAnimationFrame === "function") {
          rafId = requestAnimationFrame(loop);
        }
      }

      resize();
      syncAudioBtn();
      startRun({ showRules: true });
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(loop);
      }

      return function unmount() {
        unmounted = true;
        if (hsPopTimer) { clearTimeout(hsPopTimer); hsPopTimer = null; }
        commitRecordNameFromInput();
        if (scorePill && useFirebaseHighScore) {
          scorePill.removeEventListener("click", onScorePillClick);
        }
        if (fbHsRef && fbHsHandler && typeof fbHsRef.off === "function") {
          try { fbHsRef.off("value", fbHsHandler); } catch (_) {}
        }
        fbHsRef = null;
        fbHsHandler = null;
        if (rafId && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
        canvas.removeEventListener("touchstart", onTouchStart);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", onTouchEnd);
        window.removeEventListener("touchcancel", onTouchEnd);
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", resize);
        if (root.parentElement) root.parentElement.removeChild(root);
      };
    }

    return window.H2MiniGameHost.registerGame({
      id: spec.id,
      label: spec.label,
      desc: spec.desc,
      icon: spec.icon || "🎮",
      accentColor: spec.accentColor || "#38bdf8",
      scriptFile: spec.scriptFile,
      kbEstimate: Number(spec.kbEstimate) || 45,
      tags: Array.isArray(spec.tags) ? spec.tags : ["minijeu", "interactif", "7murs", "360"],
      aspect: Number(spec.aspect) || 1.0,
      sceneBackdrop: Boolean(spec.sceneBackdrop),
      defaultParams,
      extraSchema,
      drawTableau: createTableauDrawer(spec.tableau || { accentColor: spec.accentColor }),
      mount
    });
  }

  window.H2MiniGameArcade = {
    registerArcadeGame,
    createTableauDrawer
  };
})();
