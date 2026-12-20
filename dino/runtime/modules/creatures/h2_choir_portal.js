// Portail interactif Chorale Dinos & Alien (lazy-load + modale OK/Annuler + transition Street View + maintien Firebase).
(function () {
  if (typeof window === "undefined") return;

  const STYLE_ID = "h2-choir-portal-styles";
  const MODAL_ID = "h2-choir-portal-modal";
  const VEIL_ID = "h2-choir-portal-veil";
  const ALIEN_MENU_ID = "h2-choir-portal-alien-menu";
  const BUBBLE_CLASS = "h2-choir-portal-bubble";

  function detectMobileOrCoarse() {
    try {
      const nav = typeof navigator !== "undefined" ? navigator : null;
      const ua = (nav && nav.userAgent) ? nav.userAgent : "";
      const platform = (nav && nav.platform) ? nav.platform : "";
      const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
      if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
      if (platform === "MacIntel" && touchPoints > 1) return true;
      if (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) return true;
    } catch (_) {}
    return false;
  }
  const IS_MOBILE_OR_COARSE = detectMobileOrCoarse();

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }

  function vDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function projectToPlane(v, n) {
    const d = vDot(v, n);
    return [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d];
  }

  function slerpDir(a, b, t) {
    const na = vNorm(a);
    const nb = vNorm(b);
    let dot = clamp(vDot(na, nb), -1, 1);
    if (dot > 0.9995) {
      return vNorm([lerp(na[0], nb[0], t), lerp(na[1], nb[1], t), lerp(na[2], nb[2], t)]);
    }
    if (dot < -0.9995) {
      return vNorm([lerp(na[0], nb[0], t) + 1e-3, lerp(na[1], nb[1], t) + 1e-3, lerp(na[2], nb[2], t)]);
    }
    const theta = Math.acos(dot);
    const sinT = Math.sin(theta);
    const w0 = Math.sin((1 - t) * theta) / sinT;
    const w1 = Math.sin(t * theta) / sinT;
    return vNorm([
      na[0] * w0 + nb[0] * w1,
      na[1] * w0 + nb[1] * w1,
      na[2] * w0 + nb[2] * w1
    ]);
  }

  function vNorm(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    if (!Number.isFinite(l) || l < 1e-6) return [0, 0, -1];
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function dirFromAngles(yawDeg, pitchDeg) {
    const yr = (yawDeg * Math.PI) / 180.0;
    const pr = (pitchDeg * Math.PI) / 180.0;
    return vNorm([
      -Math.sin(yr) * Math.cos(pr),
      Math.sin(pr),
      -Math.cos(yr) * Math.cos(pr)
    ]);
  }

  function anglesFromDir(d) {
    const n = vNorm(d);
    return {
      yawDeg: (Math.atan2(-n[0], -n[2]) * 180.0) / Math.PI,
      pitchDeg: clamp((Math.asin(clamp(n[1], -0.999, 0.999)) * 180.0) / Math.PI, -85, 85)
    };
  }

  // Palette exacte et primitives papier-découpé de l'Alien (id: "alien") dans h2_dino_choir.js
  const CHOIR_ALIEN_PALETTE = {
    body: "#a8d5ea",
    shade: "#82b5d1",
    highlight: "#cae8f7",
    belly: "#d8effa",
    accent: "#f5fbff",
    eye: "#151c2e",
    glow: "#bae6fd"
  };
  const PAPER_CONTACT_SHADOW = "rgba(14, 10, 30, 0.16)";

  function fillPoly(ctx, pts, fill) {
    if (!pts || pts.length < 3) return;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  function cutoutPoly(ctx, pts, fill, shadowOpts) {
    if (!pts || pts.length < 3) return;
    if (shadowOpts) {
      const dx = shadowOpts.dx !== undefined ? shadowOpts.dx : 2.0;
      const dy = shadowOpts.dy !== undefined ? shadowOpts.dy : 3.0;
      const col = shadowOpts.color || PAPER_CONTACT_SHADOW;
      ctx.save();
      ctx.translate(dx, dy);
      fillPoly(ctx, pts, col);
      ctx.restore();
    }
    fillPoly(ctx, pts, fill);
  }

  function ovalPts(cx, cy, rx, ry, steps, rotRad) {
    const pts = [];
    const n = steps || 16;
    const rot = rotRad || 0.0;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      pts.push([cx + px * c - py * s, cy + px * s + py * c]);
    }
    return pts;
  }

  function drawChoirAlienAlmondEye(ctx, cx, cy, rx, ry, rotRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);
    fillPoly(ctx, ovalPts(0, 0, rx, ry, 14, 0), CHOIR_ALIEN_PALETTE.eye);
    fillPoly(ctx, ovalPts(-rx * 0.22, -ry * 0.28, rx * 0.24, ry * 0.24, 10, 0), "#ffffff");
    fillPoly(ctx, ovalPts(rx * 0.28, ry * 0.22, rx * 0.10, ry * 0.10, 8, 0), "#e0f2fe");
    ctx.restore();
  }

  function drawChoirAlienSmile(ctx, cx, cy, maxW) {
    const cw = maxW * 0.58;
    fillPoly(ctx, [
      [cx - cw, cy - 1.5],
      [cx - cw * 0.4, cy + 1.0],
      [cx, cy + 1.8],
      [cx + cw * 0.4, cy + 1.0],
      [cx + cw, cy - 1.5],
      [cx + cw * 0.8, cy + 2.4],
      [cx, cy + 4.2],
      [cx - cw * 0.8, cy + 2.4]
    ], CHOIR_ALIEN_PALETTE.eye);
  }

  function drawChoirAlienHead(ctx, sp) {
    const antSpecs = [
      { bx: -42, by: -66, baseAng: -0.46, len: 56 },
      { bx: 0, by: -80, baseAng: 0.0, len: 62 },
      { bx: 42, by: -66, baseAng: 0.46, len: 56 }
    ];
    for (let a = 0; a < antSpecs.length; a++) {
      const ant = antSpecs[a];
      ctx.save();
      ctx.translate(ant.bx, ant.by);
      ctx.rotate(ant.baseAng);
      cutoutPoly(ctx, [[-3.8, 4], [3.8, 4], [2.4, -ant.len], [-2.4, -ant.len]], sp.shade, { dx: 1.5, dy: 2 });
      const orbR = 12.0;
      if (typeof ctx.createRadialGradient === "function") {
        const g = ctx.createRadialGradient(0, -ant.len - 4, 2, 0, -ant.len - 4, orbR * 2.1);
        g.addColorStop(0, "rgba(255, 248, 196, 0.65)");
        g.addColorStop(1, "rgba(255, 248, 196, 0.0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -ant.len - 4, orbR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      cutoutPoly(ctx, ovalPts(0, -ant.len - 4, orbR, orbR, 12, 0), "#fff9d6", { dx: 1.5, dy: 2 });
      fillPoly(ctx, ovalPts(-3, -ant.len - 7, orbR * 0.38, orbR * 0.38, 8, 0), "#ffffff");
      ctx.restore();
    }

    const headPts = [
      [0, -86],
      [48, -76],
      [78, -42],
      [82, 4],
      [60, 48],
      [26, 76],
      [0, 82],
      [-26, 76],
      [-60, 48],
      [-82, 4],
      [-78, -42],
      [-48, -76]
    ];
    cutoutPoly(ctx, headPts, sp.body, { dx: 3, dy: 4 });
    fillPoly(ctx, ovalPts(-14, -46, 30, 18, 12, -0.3), sp.highlight);

    // Joues rosées douces
    ctx.save();
    ctx.globalAlpha = 0.34;
    fillPoly(ctx, ovalPts(-48, 28, 14, 8, 10, 0), "#f472b6");
    fillPoly(ctx, ovalPts(48, 28, 14, 8, 10, 0), "#f472b6");
    ctx.restore();

    drawChoirAlienAlmondEye(ctx, -36, -6, 26, 19, 0.32);
    drawChoirAlienAlmondEye(ctx, 36, -6, 26, 19, -0.32);
    drawChoirAlienSmile(ctx, 0, 48, 22);
  }

  function drawAlienPortrait(ctx, cx, cy, r) {
    if (!ctx) return;
    const sp = CHOIR_ALIEN_PALETTE;
    const s = Math.max(8, Number(r) || 44) / 118.0;
    ctx.save();
    ctx.translate(cx, cy + 32 * s);
    ctx.scale(s, s);

    // Cou / haut des épaules papier-découpé
    fillPoly(ctx, [[-14, 74], [14, 74], [18, 122], [-18, 122]], sp.shade);
    cutoutPoly(ctx, [
      [0, 102],
      [34, 126],
      [42, 152],
      [-42, 152],
      [-34, 126]
    ], sp.body, { dx: 2, dy: 3 });

    drawChoirAlienHead(ctx, sp);
    ctx.restore();
  }

  // Sprite corps entier papier-découpé fidèle à drawAlien() de h2_dino_choir.js (sans pastille ni cercle)
  function drawChoirAlienSpriteCanvas(ctx, w, h, spSpec, _pulsePhase, isFocused) {
    if (!ctx) return;
    const cw = Math.max(64, Number(w) || 256);
    const ch = Math.max(64, Number(h) || 256);
    const sp = CHOIR_ALIEN_PALETTE;
    ctx.clearRect(0, 0, cw, ch);

    // Très léger halo diffus derrière la tête/antennes pour détacher la silhouette de la porte (aucune bordure ni disque)
    if (typeof ctx.createRadialGradient === "function") {
      const hx = cw * 0.5;
      const hy = ch * 0.34;
      const hr = cw * 0.36;
      const hg = ctx.createRadialGradient(hx, hy, hr * 0.08, hx, hy, hr);
      hg.addColorStop(0.0, isFocused ? "rgba(224, 242, 254, 0.38)" : "rgba(186, 230, 253, 0.24)");
      hg.addColorStop(0.58, "rgba(186, 230, 253, 0.08)");
      hg.addColorStop(1.0, "rgba(186, 230, 253, 0.0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Transformation exacte de l'espace logique 512×600 de drawAlien() ancrée en bas du canvas (pieds & ombre posés au sol)
    const s = (ch * 0.80) / 506.0;
    const tx = cw * 0.5 - 256.0 * s;
    const ty = ch * 0.145 - 48.0 * s;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(s, s);

    // 1. Ombre au sol
    fillPoly(ctx, ovalPts(256, 540, 66, 14, 10, 0), "rgba(10, 8, 24, 0.24)");

    // 2. Jambes
    for (let side = -1; side <= 1; side += 2) {
      cutoutPoly(ctx, [
        [256 + side * 14, 462],
        [256 + side * 40, 466],
        [256 + side * 44, 518],
        [256 + side * 18, 520]
      ], sp.shade, { dx: 2, dy: 3 });
      fillPoly(ctx, ovalPts(256 + side * 32, 522, 16, 9, 10, 0), sp.body);
    }

    // 3. Corps en goutte + ventre
    cutoutPoly(ctx, [
      [256, 312],
      [292, 342],
      [302, 422],
      [286, 482],
      [256, 492],
      [226, 482],
      [210, 422],
      [220, 342]
    ], sp.body, { dx: 2, dy: 3 });
    fillPoly(ctx, ovalPts(256, 410, 26, 54, 12, 0), sp.belly);

    // 4. Petits bras fins (un bras légèrement levé comme chef de chœur / salut)
    for (let side = -1; side <= 1; side += 2) {
      const armRot = side === -1 ? -0.22 : -0.42;
      ctx.save();
      ctx.translate(256 + side * 36, 356);
      ctx.rotate(armRot);
      cutoutPoly(ctx, [
        [0, -7], [side * 54, -4], [side * 58, 7], [0, 8]
      ], sp.highlight, { dx: 1.5, dy: 2.5 });
      fillPoly(ctx, ovalPts(side * 58, 2, 10, 8, 8, 0), sp.accent);
      ctx.restore();
    }

    // 5. Cou fin
    fillPoly(ctx, [[242, 282], [270, 282], [274, 334], [238, 334]], sp.shade);

    // 6. Tête + 3 antennes lumineuses + joues + yeux en amande + sourire
    ctx.save();
    ctx.translate(256, 208);
    drawChoirAlienHead(ctx, sp);
    ctx.restore();

    ctx.restore();

    // Petites notes de musique discrètes autour de la silhouette
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff9d6";
    ctx.globalAlpha = 0.92;
    ctx.font = "700 22px system-ui, -apple-system, sans-serif";
    ctx.fillText("♪", cw * 0.80, ch * 0.24);
    ctx.fillStyle = sp.glow;
    ctx.globalAlpha = 0.86;
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText("♫", cw * 0.20, ch * 0.34);
    ctx.restore();

    // Cartouche vectoriel 4 angles sans angle droit au-dessus des antennes
    const label = String((spSpec && spSpec.title) || "Chorale").trim();
    if (label) {
      const pillW = Math.min(cw - 20, 168);
      const pillH = 26;
      const py = 5;
      if (typeof window !== "undefined" && window.H2VectorTag && typeof window.H2VectorTag.draw === "function") {
        window.H2VectorTag.draw(ctx, cw * 0.5, py + pillH * 0.5, pillW, pillH, label, {
          isFocused,
          bgColor: "rgba(9, 14, 26, 0.84)",
          borderColor: isFocused ? "#ffffff" : sp.body,
          textColor: isFocused ? "#f6de78" : "#f8fafc",
          fontSize: 11.2,
          lineWidth: isFocused ? 2.4 : 1.9,
          tilt: -0.018
        });
      } else {
        const px = (cw - pillW) * 0.5;
        ctx.save();
        ctx.fillStyle = "rgba(9, 14, 26, 0.78)";
        ctx.strokeStyle = isFocused ? "#ffffff" : sp.body;
        ctx.lineWidth = isFocused ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.rect(px, py, pillW, pillH);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function injectStylesOnce() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById && document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "#" + MODAL_ID + "{position:fixed;inset:0;z-index:2850;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,0.68);backdrop-filter:blur(6px);padding:16px;}",
      "@media (pointer: coarse){#" + MODAL_ID + "{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(6,10,24,0.84);}}",
      "#" + MODAL_ID + ".open{display:flex;}",
      ".h2-cp-card{position:relative;isolation:isolate;width:min(380px,92vw);background:transparent;border:none;border-radius:0;padding:24px 20px 20px;color:var(--h2p-ink,#f6eed9);font-family:system-ui,-apple-system,sans-serif;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;filter:var(--h2p-shadow,drop-shadow(0 6px 0 rgba(7,9,22,0.78)) drop-shadow(0 16px 28px rgba(4,6,16,0.52)));}",
      ".h2-cp-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
      ".h2-cp-card::after{content:'';position:absolute;top:-7px;left:50%;transform:translateX(-50%) rotate(-3deg);width:48px;height:14px;background:var(--h2p-tape,rgba(235,214,173,0.68));clip-path:var(--h2p-cut-tape,polygon(4% 12%,18% 4%,52% 9%,85% 2%,96% 16%,94% 52%,99% 86%,80% 94%,44% 90%,12% 97%,2% 84%,5% 48%));pointer-events:none;z-index:2;}",
      ".h2-cp-portrait{width:96px;height:96px;display:block;border-radius:50%;background:radial-gradient(circle at 50% 42%,rgba(246,222,120,0.22),rgba(29,24,57,0.12) 70%);}",
      ".h2-cp-title{font-size:19px;font-weight:800;letter-spacing:-0.01em;color:var(--h2p-accent,#f6de78);margin:0;}",
      ".h2-cp-msg{font-size:14.5px;font-weight:700;color:var(--h2p-ink,#f6eed9);margin:2px 0 2px;line-height:1.38;}",
      ".h2-cp-actions{display:flex;flex-direction:column;gap:8px;width:100%;margin-top:6px;}",
      ".h2-cp-actions-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;}",
      ".h2-cp-btn{position:relative;isolation:isolate;appearance:none;background:transparent;border:none;border-radius:0;padding:11px 14px;font:800 13.5px system-ui,-apple-system,sans-serif;cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),opacity 0.15s ease,color 0.14s ease;}",
      ".h2-cp-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));transition:background-color 0.14s ease;}",
      ".h2-cp-btn:hover{transform:translateY(-1px) rotate(-0.8deg);}",
      ".h2-cp-btn:active{transform:scale(0.96);}",
      ".h2-cp-btn:disabled{opacity:0.65;cursor:wait;}",
      ".h2-cp-btn-cancel{color:var(--h2p-muted,#c9bfdf);width:100%;}",
      ".h2-cp-btn-cancel::before{background-color:var(--h2p-btn-bg,#3b336b);}",
      ".h2-cp-btn-cancel:hover{color:var(--h2p-ink,#f6eed9);}",
      ".h2-cp-btn-cancel:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
      ".h2-cp-btn-walk{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-cp-btn-walk::before{background-color:var(--h2p-accent,#f6de78);}",
      ".h2-cp-btn-walk:hover::before{background-color:#fae68e;}",
      ".h2-cp-btn-sit{color:#11231b;}",
      ".h2-cp-btn-sit::before{background-color:var(--h2p-mint,#58b882);}",
      ".h2-cp-btn-sit:hover::before{background-color:#6fd098;}",
      "@keyframes h2CpAlienWave{0%{transform:scale(0.92);opacity:0.95;}100%{transform:scale(2.35);opacity:0;}}",
      "body.h2-cp-modal-open #alien-action-btn,body.h2-cp-modal-open #h2-fm-alien-btn{z-index:2860 !important;filter:none !important;pointer-events:auto;}",
      "body.h2-cp-modal-open #alien-action-bubble{z-index:2865 !important;}",
      "body.h2-cp-modal-open #alien-action-btn::before,body.h2-cp-modal-open #alien-action-btn::after,body.h2-cp-modal-open #h2-fm-alien-btn::after{content:'';position:absolute;inset:-2px;border-radius:50%;border:2.5px solid #f6de78;box-shadow:0 0 12px rgba(246,222,120,0.65);pointer-events:none;z-index:-1;animation:h2CpAlienWave 1.6s cubic-bezier(0.18,0.62,0.32,1) infinite;}",
      "body.h2-cp-modal-open #alien-action-btn::after{animation-delay:0.8s;border-color:#7dd3fc;box-shadow:0 0 12px rgba(125,211,252,0.65);}",
      "#" + VEIL_ID + "{position:fixed;inset:0;z-index:2800;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 48%,rgba(224,242,254,0.92),rgba(12,30,61,0.96) 62%,rgba(4,9,22,0.98));}",
      "#" + ALIEN_MENU_ID + "{display:none;flex-direction:column;gap:8px;padding:6px 4px 10px;min-width:178px;font-family:system-ui,-apple-system,sans-serif;order:-1;border-bottom:2px dashed rgba(240,223,170,0.24);margin-bottom:6px;}",
      "#alien-action-bubble." + BUBBLE_CLASS + " #" + ALIEN_MENU_ID + "{display:flex !important;}",
      "#alien-action-bubble." + BUBBLE_CLASS + ".h2-cp-seated #" + ALIEN_MENU_ID + "{border-bottom:none;margin-bottom:0;padding-bottom:4px;}",
      "#alien-action-bubble." + BUBBLE_CLASS + ".h2-cp-seated > .alien-bubble-word{display:none !important;}",
      ".h2-cp-alien-title{font-size:12px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--h2p-accent,#f6de78);text-align:center;margin-bottom:2px;}",
      ".h2-cp-alien-btn{position:relative;isolation:isolate;appearance:none;border:none;border-radius:0;background:transparent;padding:9px 14px;color:var(--h2p-ink,#f6eed9);font:800 13px system-ui,-apple-system,sans-serif;cursor:pointer;text-align:center;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),color 0.14s ease;}",
      ".h2-cp-alien-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));transition:background-color 0.14s ease;}",
      ".h2-cp-alien-btn:hover{transform:translateY(-1px) rotate(-0.8deg);}",
      ".h2-cp-alien-btn-exit{color:#fff;}",
      ".h2-cp-alien-btn-exit::before{background-color:#d95b54;}",
      ".h2-cp-alien-btn-exit:hover::before{background-color:#e86e67;}",
      "body.h2-big-ui #" + ALIEN_MENU_ID + "{min-width:216px;gap:10px;}",
      "body.h2-big-ui .h2-cp-alien-title{font-size:14.5px;}",
      "body.h2-big-ui .h2-cp-alien-btn{padding:12px 16px;font-size:16px;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function getExportVersion(config) {
    try {
      const v = (config && config.export && typeof config.export.version === "string"
        ? config.export.version
        : (window.__H2_CONFIG__ && window.__H2_CONFIG__.export && typeof window.__H2_CONFIG__.export.version === "string"
          ? window.__H2_CONFIG__.export.version
          : ""));
      return v.trim();
    } catch (_) {
      return "";
    }
  }

  function withExportVersion(url, config) {
    const clean = typeof url === "string" ? url.trim() : "";
    if (!clean) return "";
    if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(clean) || /[?&]v=/.test(clean)) {
      return clean;
    }
    const ver = getExportVersion(config);
    if (!ver) return clean;
    return clean + (clean.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(ver);
  }

  function loadScriptOnce(relPath, checkGlobal, config) {
    if (typeof checkGlobal === "function" && checkGlobal()) {
      return Promise.resolve();
    }
    if (typeof document === "undefined" || !document.head) {
      return Promise.reject(new Error("DOM indisponible pour charger " + relPath));
    }
    const cache = (window._h2ChoirLazyScripts = window._h2ChoirLazyScripts || {});
    if (cache[relPath]) return cache[relPath];
    cache[relPath] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = withExportVersion("runtime/" + relPath, config);
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => {
        delete cache[relPath];
        reject(new Error("Impossible de charger " + relPath));
      };
      document.head.appendChild(s);
    });
    return cache[relPath];
  }

  function createChoirPortal(deps) {
    const d = deps && typeof deps === "object" ? deps : {};
    const renderer = d.renderer || null;
    const camera = d.camera || null;
    const canvas = d.canvas || null;
    const config = d.config || {};
    const firemoji = d.firemoji || null;
    const archiComplement = d.archiComplement || null;
    const showToast = typeof d.showToast === "function" ? d.showToast : function () {};

    const fmCfg = (config && config.firemoji360 && typeof config.firemoji360 === "object") ? config.firemoji360 : {};
    const rawPortalCfg = (fmCfg.choirPortal && typeof fmCfg.choirPortal === "object") ? fmCfg.choirPortal : {};
    const portalCfg = Object.assign({
      enabled: true,
      scenarioId: "chorale_dinos_carol_georgien",
      scenarioUrl: "assets/scenarios/chorale_dinos_carol_georgien.h2.json",
      modelUrl: "assets/models/chaise_dott.glb",
      autoPlay: true,
      keepFirebaseAlive: true,
      title: "Chorale",
      greetingText: "Gaumarjos ! Écoute la chorale des dinos & de l'Alien !",
      subtitle: "6 dinos, l'Alien soliste, 7 chaises 3D et la polyphonie Carol géorgienne."
    }, rawPortalCfg);

    let inChoir = false;
    let choirEntryMode = "walk"; // "walk" (balade) | "sit" (s'asseoir)
    let preloadPromise = null;
    let preloaded = false;
    let choirCfg = null;
    let portalMesh3d = d.existingMesh3d || null;
    let portalDinoChoir = d.existingDinoChoir || null;
    let portalMontage = d.existingMontage || null;
    let ownsMesh3d = false;
    let ownsDinoChoir = false;
    let ownsMontage = false;

    let savedEvolveCam = null;
    let savedArchiState = null;
    let savedCamFlags = null;

    let modalEl = null;
    let walkBtnEl = null;
    let sitBtnEl = null;
    let veilEl = null;
    let alienMenuEl = null;
    let modalOpen = false;
    let escListener = null;

    const transition = {
      active: false,
      dir: "enter", // "enter" | "exit"
      elapsed: 0.0,
      duration: 1.15,
      swapped: false,
      fromEye: [0, 0.6, 0],
      fromDir: [0, 0, -1],
      fromUp: [0, 1, 0],
      fromFov: 58.0,
      portalEye: [0, 0.72, -1.04],
      portalDir: [0, 0.04, -1],
      targetEye: [0, 0.58, 1.12],
      targetDir: [0, -0.14, -0.99],
      targetUp: [0, 1, 0],
      targetYawDeg: 0,
      targetPitchDeg: -8,
      targetFov: 68.0,
      targetUsesPoseOverride: false,
      underlyingOverride: null
    };

    function captureCurrentCam() {
      if (!camera) {
        return {
          position: [0, 0.6, 0],
          direction: [0, 0, -1],
          up: [0, 1, 0],
          yawDeg: 0,
          pitchDeg: -2,
          fov: 58
        };
      }
      const pose = typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : {
            position: Array.isArray(camera.position) ? camera.position.slice(0, 3) : [0, 0.6, 0],
            direction: typeof camera.getLookDirection === "function" ? camera.getLookDirection() : dirFromAngles(camera.yawDeg || 0, camera.pitchDeg || 0),
            up: [0, 1, 0],
            fov: camera.fov
          };
      const pos = Array.isArray(pose.position) ? pose.position.slice(0, 3) : [0, 0.6, 0];
      const dir = vNorm(Array.isArray(pose.direction) ? pose.direction : [0, 0, -1]);
      const rawUp = Array.isArray(pose.up) && pose.up.length >= 3 && Math.hypot(pose.up[0], pose.up[1], pose.up[2]) > 1e-4
        ? vNorm(pose.up)
        : [0, 1, 0];
      const projUp = projectToPlane(rawUp, dir);
      const up = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? vNorm(projUp) : [0, 1, 0];
      const ang = anglesFromDir(dir);
      return {
        position: pos,
        direction: dir,
        up,
        yawDeg: ang.yawDeg,
        pitchDeg: ang.pitchDeg,
        fov: Number(pose.fov || camera.fov) || 58
      };
    }

    function getChoirTargetCamPose() {
      const w = (typeof window !== "undefined" && Number(window.innerWidth)) || (canvas && Number(canvas.clientWidth)) || 1280;
      const h = (typeof window !== "undefined" && Number(window.innerHeight)) || (canvas && Number(canvas.clientHeight)) || 720;
      const isPortrait = h > w;
      const camCfg = (choirCfg && choirCfg.camera && typeof choirCfg.camera === "object") ? choirCfg.camera : {};
      const pos = isPortrait
        ? (Array.isArray(camCfg.portraitPosition) ? camCfg.portraitPosition.slice(0, 3) : [0, 0.56, 1.02])
        : (Array.isArray(camCfg.position) ? camCfg.position.slice(0, 3) : [0, 0.58, 1.12]);
      const pitchDeg = isPortrait ? (Number(camCfg.portraitPitchDeg) || -7) : (Number(camCfg.pitchDeg) || -8);
      const yawDeg = Number(camCfg.yawDeg) || 0;
      const fov = isPortrait ? (Number(camCfg.portraitFov) || 74) : (Number(camCfg.fov) || 68);
      return {
        position: pos,
        direction: dirFromAngles(yawDeg, pitchDeg),
        yawDeg,
        pitchDeg,
        fov
      };
    }

    async function fetchChoirScenario() {
      if (choirCfg) return choirCfg;
      const urls = [];
      if (portalCfg.scenarioUrl) urls.push(portalCfg.scenarioUrl);
      const fallbackUrl = "config/scenarios/" + String(portalCfg.scenarioId || "chorale_dinos_carol_georgien") + ".h2.json";
      if (urls.indexOf(fallbackUrl) < 0) urls.push(fallbackUrl);

      let lastErr = null;
      for (let i = 0; i < urls.length; i++) {
        try {
          if (typeof fetch !== "function") throw new Error("fetch indisponible");
          const resp = await fetch(withExportVersion(urls[i], config), { cache: "no-store" });
          if (resp && resp.ok) {
            choirCfg = await resp.json();
            return choirCfg;
          }
          lastErr = new Error("HTTP " + (resp ? resp.status : "?") + " sur " + urls[i]);
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error("Scénario Chorale introuvable");
    }

    function preload() {
      if (preloaded) return Promise.resolve(true);
      if (preloadPromise) return preloadPromise;

      preloadPromise = (async () => {
        const scenarioPromise = fetchChoirScenario();
        const scriptsPromise = (async () => {
          await loadScriptOnce("engines/h2_audio_engine.js", () => Boolean(window.H2AudioEngine), config);
          await loadScriptOnce("engines/h2_engine_puppet_mls.js", () => Boolean(window.H2PuppetMLS), config);
          await loadScriptOnce("modules/space3d/h2_mesh3d.js", () => typeof window.createH2Mesh3D === "function", config);
          await loadScriptOnce("modules/creatures/h2_dino_choir.js", () => typeof window.createH2DinoChoir === "function", config);
          await loadScriptOnce("core/h2_montage_player.js", () => typeof window.initH2MontagePlayer === "function" || Boolean(portalMontage), config);
        })();

        const [loadedCfg] = await Promise.all([scenarioPromise, scriptsPromise]);
        choirCfg = loadedCfg;

        const mCfg = (choirCfg && choirCfg.mesh3d && typeof choirCfg.mesh3d === "object") ? choirCfg.mesh3d : {};
        const modelUrl = portalCfg.modelUrl || mCfg.modelUrl || "assets/models/chaise_dott.glb";

        const silentToast = function () {};
        if (!portalMesh3d && typeof window.createH2Mesh3D === "function") {
          portalMesh3d = window.createH2Mesh3D(renderer, {
            config: choirCfg,
            userMode: true,
            initialCfg: Object.assign({}, mCfg, { enabled: false, modelUrl }),
            showToast: silentToast
          });
          ownsMesh3d = true;
        }
        if (portalMesh3d && typeof portalMesh3d.loadFromUrl === "function" && modelUrl) {
          try {
            await portalMesh3d.loadFromUrl(modelUrl, mCfg.modelName || "chaise_dott.glb");
          } catch (_) {}
        }

        const cCfg = (choirCfg && choirCfg.dinoChoir && typeof choirCfg.dinoChoir === "object") ? choirCfg.dinoChoir : {};
        if (!portalDinoChoir && typeof window.createH2DinoChoir === "function") {
          portalDinoChoir = window.createH2DinoChoir(renderer, {
            camera,
            mesh3d: portalMesh3d,
            config: choirCfg,
            userMode: true,
            initialCfg: Object.assign({}, cCfg, { enabled: false }),
            showToast: silentToast
          });
          ownsDinoChoir = true;
        }
        if (portalDinoChoir && typeof portalDinoChoir.prewarmPuppetRigs === "function") {
          try { portalDinoChoir.prewarmPuppetRigs(); } catch (_) {}
        }

        if (!portalMontage && typeof window.initH2MontagePlayer === "function") {
          portalMontage = window.initH2MontagePlayer({
            config: choirCfg,
            renderer,
            dinoChoir: portalDinoChoir,
            disableStartOverlay: true,
            showToast: silentToast
          });
          ownsMontage = true;
        }
        if (portalMontage) {
          if (choirCfg && choirCfg.montage && typeof portalMontage.restoreMontageState === "function") {
            portalMontage.restoreMontageState(choirCfg.montage);
          }
          if (typeof portalMontage.setBarVisible === "function") {
            portalMontage.setBarVisible(false);
          }
        }

        preloaded = true;
        return true;
      })().catch((err) => {
        preloadPromise = null;
        throw err;
      });

      return preloadPromise;
    }

    function ensureVeil() {
      if (veilEl || typeof document === "undefined" || !document.body) return veilEl;
      injectStylesOnce();
      veilEl = document.createElement("div");
      veilEl.id = VEIL_ID;
      document.body.appendChild(veilEl);
      return veilEl;
    }

    function ensureAlienMenu() {
      if (typeof document === "undefined" || typeof document.getElementById !== "function") return null;
      const bubble = document.getElementById("alien-action-bubble");
      if (!bubble) return null;
      injectStylesOnce();
      if (!alienMenuEl) {
        alienMenuEl = document.getElementById(ALIEN_MENU_ID) || document.createElement("div");
        alienMenuEl.id = ALIEN_MENU_ID;
        alienMenuEl.innerHTML = [
          '<div class="h2-cp-alien-title">Chorale</div>',
          '<button type="button" class="h2-cp-alien-btn h2-cp-alien-btn-exit" data-cp-role="exit">Quitter</button>'
        ].join("");
        const exitBtn = alienMenuEl.querySelector('[data-cp-role="exit"]');
        if (exitBtn) {
          exitBtn.addEventListener("click", (ev) => {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            exitChoir();
          });
        }
        if (!alienMenuEl.parentNode) {
          if (bubble.firstChild && typeof bubble.insertBefore === "function") {
            bubble.insertBefore(alienMenuEl, bubble.firstChild);
          } else {
            bubble.appendChild(alienMenuEl);
          }
        }
      }
      return alienMenuEl;
    }

    function setAlienMenuActive(active, isSeated) {
      if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
      const bubble = document.getElementById("alien-action-bubble");
      if (active) {
        ensureAlienMenu();
        if (bubble && bubble.classList) {
          bubble.classList.add(BUBBLE_CLASS);
          bubble.classList.toggle("h2-cp-seated", Boolean(isSeated));
        }
      } else {
        if (bubble && bubble.classList) {
          bubble.classList.remove(BUBBLE_CLASS);
          bubble.classList.remove("h2-cp-seated");
        }
      }
    }

    function setConfirmBtnsState(loading, activeMode) {
      if (walkBtnEl) {
        walkBtnEl.disabled = Boolean(loading);
        walkBtnEl.textContent = (loading && activeMode === "walk") ? "Chargement…" : "Balade";
      }
      if (sitBtnEl) {
        sitBtnEl.disabled = Boolean(loading);
        sitBtnEl.textContent = (loading && activeMode === "sit") ? "Chargement…" : "S'asseoir";
      }
    }

    async function handleConfirmChoice(mode) {
      const targetMode = mode === "sit" ? "sit" : "walk";
      if (window.H2AudioEngine && typeof window.H2AudioEngine.ensureRunning === "function") {
        try { window.H2AudioEngine.ensureRunning(); } catch (_) {}
      }
      if (!preloaded) {
        setConfirmBtnsState(true, targetMode);
      }
      try {
        await preload();
        if (window.H2AudioEngine && typeof window.H2AudioEngine.ensureRunning === "function") {
          try { window.H2AudioEngine.ensureRunning(); } catch (_) {}
        }
        choirEntryMode = targetMode;
        closeConfirmModal();
        startTransition("enter");
      } catch (err) {
        setConfirmBtnsState(false, null);
        showToast("Impossible de charger la chorale (" + (err && err.message ? err.message : "réseau") + ")");
      }
    }

    function ensureConfirmModal() {
      if (modalEl || typeof document === "undefined" || !document.body) return modalEl;
      injectStylesOnce();
      modalEl = document.createElement("div");
      modalEl.id = MODAL_ID;
      modalEl.setAttribute("role", "dialog");
      modalEl.setAttribute("aria-modal", "true");
      modalEl.innerHTML = [
        '<div class="h2-cp-card">',
        '  <canvas class="h2-cp-portrait" width="96" height="96"></canvas>',
        '  <div class="h2-cp-title">Chorale</div>',
        '  <p class="h2-cp-msg">Veux-tu entrer dans la chorale ?</p>',
        '  <div class="h2-cp-actions">',
        '    <div class="h2-cp-actions-row">',
        '      <button type="button" class="h2-cp-btn h2-cp-btn-sit" data-cp-action="sit">S\'asseoir</button>',
        '    </div>',
        '    <button type="button" class="h2-cp-btn h2-cp-btn-cancel" data-cp-action="cancel">Annuler</button>',
        '  </div>',
        '</div>'
      ].join("");
      const cvs = modalEl.querySelector(".h2-cp-portrait");
      if (cvs && typeof cvs.getContext === "function") {
        const c2d = cvs.getContext("2d");
        if (c2d) drawAlienPortrait(c2d, 48, 48, 38);
      }
      const cancelBtn = modalEl.querySelector('[data-cp-action="cancel"]');
      walkBtnEl = modalEl.querySelector('[data-cp-action="walk"]');
      sitBtnEl = modalEl.querySelector('[data-cp-action="sit"]');
      if (cancelBtn) {
        cancelBtn.addEventListener("click", (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          closeConfirmModal();
        });
      }
      if (walkBtnEl) {
        walkBtnEl.addEventListener("click", (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          handleConfirmChoice("walk");
        });
      }
      if (sitBtnEl) {
        sitBtnEl.addEventListener("click", (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          handleConfirmChoice("sit");
        });
      }
      modalEl.addEventListener("click", (ev) => {
        if (ev && ev.target === modalEl) closeConfirmModal();
      });
      document.body.appendChild(modalEl);
      return modalEl;
    }

    function openConfirmModal() {
      if (transition.active || inChoir) return false;
      ensureConfirmModal();
      if (modalEl && modalEl.classList) modalEl.classList.add("open");
      if (typeof document !== "undefined" && document.body && document.body.classList) {
        document.body.classList.add("h2-cp-modal-open");
      }
      setConfirmBtnsState(false, null);
      modalOpen = true;
      // Préchargement silencieux pendant que l'utilisateur lit la modale
      preload().catch(() => {});
      if (typeof window !== "undefined" && typeof window.addEventListener === "function" && !escListener) {
        escListener = (ev) => {
          if (ev && ev.key === "Escape" && modalOpen) {
            ev.preventDefault();
            closeConfirmModal();
          }
        };
        window.addEventListener("keydown", escListener, true);
      }
      return true;
    }

    function closeConfirmModal() {
      modalOpen = false;
      if (modalEl && modalEl.classList) modalEl.classList.remove("open");
      if (typeof document !== "undefined" && document.body && document.body.classList) {
        document.body.classList.remove("h2-cp-modal-open");
      }
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function" && escListener) {
        window.removeEventListener("keydown", escListener, true);
        escListener = null;
      }
    }

    function applySwapAtPeak(dir) {
      if (dir === "enter") {
        if (window.H2Action && typeof window.H2Action.closeBubble === "function") {
          try { window.H2Action.closeBubble(); } catch (_) {}
        }
        if (archiComplement && typeof archiComplement.getState === "function") {
          savedArchiState = archiComplement.getState();
          if (typeof archiComplement.setAll === "function") archiComplement.setAll(false, { silent: true });
        }
        const isSeated = choirEntryMode === "sit";
        if (firemoji) {
          if (isSeated) {
            if (typeof firemoji.setPortalSuspended === "function") {
              firemoji.setPortalSuspended(true);
            }
          } else {
            if (typeof firemoji.setPortalChoirMode === "function") {
              firemoji.setPortalChoirMode(true, { mesh3d: portalMesh3d });
            } else if (typeof firemoji.setPortalSuspended === "function") {
              firemoji.setPortalSuspended(true);
            }
          }
        }
        if (isSeated && camera) {
          savedCamFlags = {
            lockEyeToCenter: Boolean(camera.lockEyeToCenter),
            firemojiCenterLock: Boolean(camera._firemojiCenterLock),
            zoomFovOnly: Boolean(camera.zoomFovOnly),
            viewMode: camera.viewMode || "center",
            resolveAltTarget: camera.resolveAltTarget,
            getDefaultAltPivot: camera.getDefaultAltPivot,
            sensitivity: Number(camera.sensitivity) || 1.0,
            invertDrag: Boolean(camera.invertDrag),
            invertDragMode: camera.invertDragMode || "none",
            activeCameraMode: camera.activeCameraMode || "center"
          };
          camera.lockEyeToCenter = false;
          camera._firemojiCenterLock = false;
          camera.zoomFovOnly = false;
          if (camera.viewMode === "top") camera.viewMode = "center";
          camera.resolveAltTarget = (clientX, clientY, canvasEl) => (
            portalDinoChoir &&
            (typeof portalDinoChoir.isEnabled !== "function" || portalDinoChoir.isEnabled()) &&
            typeof portalDinoChoir.getAltWalkTarget === "function"
              ? portalDinoChoir.getAltWalkTarget(clientX, clientY, canvasEl, camera)
              : null
          );
          camera.getDefaultAltPivot = () => (
            portalDinoChoir &&
            (typeof portalDinoChoir.isEnabled !== "function" || portalDinoChoir.isEnabled()) &&
            typeof portalDinoChoir.getDefaultOrbitPivot === "function"
              ? portalDinoChoir.getDefaultOrbitPivot()
              : null
          );
          camera.invertDrag = Boolean(choirCfg && choirCfg.camera && choirCfg.camera.invertDrag);
          if (typeof camera.setInvertDragMode === "function") {
            camera.setInvertDragMode(camera.invertDrag ? "both" : "none");
          } else {
            camera.invertDragMode = camera.invertDrag ? "both" : "none";
          }
          const choirSens = choirCfg && choirCfg.camera && Number.isFinite(Number(choirCfg.camera.sensitivity))
            ? Number(choirCfg.camera.sensitivity)
            : 0.95;
          camera.sensitivity = choirSens;
          if (typeof camera.setCameraModeKey === "function") {
            camera.setCameraModeKey("free");
          }
        }
        if (portalMesh3d) {
          if (choirCfg && choirCfg.mesh3d && typeof portalMesh3d.setParams === "function") {
            portalMesh3d.setParams(Object.assign({}, choirCfg.mesh3d, {
              modelUrl: portalCfg.modelUrl || choirCfg.mesh3d.modelUrl,
              enabled: true
            }));
          } else if (typeof portalMesh3d.setEnabled === "function") {
            portalMesh3d.setEnabled(true);
          }
        }
        if (portalDinoChoir) {
          if (choirCfg && choirCfg.dinoChoir && typeof portalDinoChoir.setParams === "function") {
            portalDinoChoir.setParams(Object.assign({}, choirCfg.dinoChoir, { enabled: true }));
          } else if (typeof portalDinoChoir.setEnabled === "function") {
            portalDinoChoir.setEnabled(true);
          }
        }
        if (portalMontage && typeof portalMontage.setBarVisible === "function") {
          portalMontage.setBarVisible(true);
        }
        if (isSeated && portalMontage) {
          if (typeof portalMontage.pause === "function") portalMontage.pause();
          if (typeof portalMontage.setPlayheadTime === "function") portalMontage.setPlayheadTime(0);
          if (typeof portalMontage.showStartOverlay === "function") portalMontage.showStartOverlay();
        } else if (portalCfg.autoPlay !== false && portalMontage) {
          if (typeof portalMontage.hideStartOverlay === "function") portalMontage.hideStartOverlay();
          if (typeof portalMontage.playWithIntroCough === "function") {
            portalMontage.playWithIntroCough();
          } else {
            if (typeof portalMontage.setPlayheadTime === "function") portalMontage.setPlayheadTime(0);
            if (typeof portalMontage.play === "function") portalMontage.play();
          }
        }
        inChoir = true;
        setAlienMenuActive(true, isSeated);
        const exactEnterDst = (!isSeated && firemoji && typeof firemoji.computePortalTargetCamPose === "function")
          ? firemoji.computePortalTargetCamPose()
          : null;
        const dst = exactEnterDst || getChoirTargetCamPose();
        transition.targetEye = dst.position.slice(0, 3);
        transition.targetDir = dst.direction.slice(0, 3);
        transition.targetUp = (dst.up && dst.up.length >= 3) ? dst.up.slice(0, 3) : [0, 1, 0];
        transition.targetYawDeg = dst.yawDeg;
        transition.targetPitchDeg = dst.pitchDeg;
        transition.targetFov = dst.fov;
        transition.targetUsesPoseOverride = Boolean(!isSeated && exactEnterDst && exactEnterDst.usesPoseOverride);
      } else {
        const wasSeated = choirEntryMode === "sit";
        if (portalMontage) {
          if (typeof portalMontage.hideStartOverlay === "function") portalMontage.hideStartOverlay();
          if (typeof portalMontage.pause === "function") portalMontage.pause();
          if (typeof portalMontage.setPlayheadTime === "function") portalMontage.setPlayheadTime(0);
          if (typeof portalMontage.setBarVisible === "function") portalMontage.setBarVisible(false);
        }
        if (portalDinoChoir) {
          if (typeof portalDinoChoir.setTimelineVoiceStates === "function") portalDinoChoir.setTimelineVoiceStates(null, false);
          if (typeof portalDinoChoir.setTimelineCarillonState === "function") portalDinoChoir.setTimelineCarillonState(null, false);
          if (typeof portalDinoChoir.setTimelineTransitionState === "function") portalDinoChoir.setTimelineTransitionState(null);
          if (typeof portalDinoChoir.flushTimeline === "function") portalDinoChoir.flushTimeline();
          if (typeof portalDinoChoir.setEnabled === "function") portalDinoChoir.setEnabled(false);
        }
        if (window.H2AudioEngine && typeof window.H2AudioEngine.stopAll === "function") {
          try { window.H2AudioEngine.stopAll(); } catch (_) {}
        }
        if (portalMesh3d && typeof portalMesh3d.setEnabled === "function") {
          portalMesh3d.setEnabled(false);
        }
        if (typeof document !== "undefined" && document.body && document.body.classList) {
          document.body.classList.remove("has-user-montage-bar", "user-montage-collapsed", "has-user-start-overlay");
        }
        if (camera && typeof camera.resetSway === "function") {
          try { camera.resetSway(); } catch (_) {}
        }
        if (savedCamFlags && camera) {
          camera.lockEyeToCenter = savedCamFlags.lockEyeToCenter;
          camera._firemojiCenterLock = savedCamFlags.firemojiCenterLock;
          camera.zoomFovOnly = savedCamFlags.zoomFovOnly;
          if (savedCamFlags.viewMode) camera.viewMode = savedCamFlags.viewMode;
          camera.resolveAltTarget = savedCamFlags.resolveAltTarget;
          camera.getDefaultAltPivot = savedCamFlags.getDefaultAltPivot;
          camera.sensitivity = savedCamFlags.sensitivity;
          camera.invertDrag = savedCamFlags.invertDrag;
          if (typeof camera.setInvertDragMode === "function") {
            camera.setInvertDragMode(savedCamFlags.invertDragMode);
          } else {
            camera.invertDragMode = savedCamFlags.invertDragMode;
          }
          if (typeof camera.setCameraModeKey === "function" && savedCamFlags.activeCameraMode) {
            camera.setCameraModeKey(savedCamFlags.activeCameraMode);
          }
          savedCamFlags = null;
        }
        inChoir = false;
        setAlienMenuActive(false, false);
        if (archiComplement && savedArchiState && typeof archiComplement.setState === "function") {
          archiComplement.setState(savedArchiState, { silent: true });
          savedArchiState = null;
        }
        if (firemoji) {
          if (wasSeated) {
            if (typeof firemoji.setPortalSuspended === "function") {
              firemoji.setPortalSuspended(false);
            }
          } else {
            if (typeof firemoji.setPortalChoirMode === "function") {
              firemoji.setPortalChoirMode(false);
            } else if (typeof firemoji.setPortalSuspended === "function") {
              firemoji.setPortalSuspended(false);
            }
          }
        }
        const exactExitDst = (firemoji && typeof firemoji.computePortalTargetCamPose === "function")
          ? firemoji.computePortalTargetCamPose()
          : null;
        const ret = exactExitDst || savedEvolveCam || captureCurrentCam();
        transition.targetEye = ret.position.slice(0, 3);
        transition.targetDir = ret.direction.slice(0, 3);
        transition.targetUp = (ret.up && ret.up.length >= 3) ? ret.up.slice(0, 3) : [0, 1, 0];
        transition.targetYawDeg = ret.yawDeg;
        transition.targetPitchDeg = ret.pitchDeg;
        transition.targetFov = ret.fov;
        transition.targetUsesPoseOverride = Boolean(exactExitDst && exactExitDst.usesPoseOverride);
      }
    }

    function startTransition(dir) {
      if (transition.active) return false;
      ensureVeil();
      const cur = captureCurrentCam();
      if (dir === "enter") {
        savedEvolveCam = cur;
        const dst = getChoirTargetCamPose();
        transition.targetEye = dst.position;
        transition.targetDir = dst.direction;
        transition.targetUp = [0, 1, 0];
        transition.targetYawDeg = dst.yawDeg;
        transition.targetPitchDeg = dst.pitchDeg;
        transition.targetFov = dst.fov;
      } else {
        const ret = savedEvolveCam || cur;
        transition.targetEye = ret.position.slice(0, 3);
        transition.targetDir = ret.direction.slice(0, 3);
        transition.targetUp = (ret.up && ret.up.length >= 3) ? ret.up.slice(0, 3) : [0, 1, 0];
        transition.targetYawDeg = ret.yawDeg;
        transition.targetPitchDeg = ret.pitchDeg;
        transition.targetFov = ret.fov;
      }
      transition.active = true;
      transition.dir = dir;
      if (firemoji && typeof firemoji.setPortalTransitionLock === "function") {
        firemoji.setPortalTransitionLock(true);
      }
      transition.elapsed = 0.0;
      transition.duration = 0.90;
      transition.swapped = false;
      transition.underlyingOverride = null;
      transition.targetUsesPoseOverride = false;
      transition.fromEye = cur.position.slice(0, 3);
      transition.fromDir = cur.direction.slice(0, 3);
      transition.fromUp = (cur.up && cur.up.length >= 3) ? cur.up.slice(0, 3) : [0, 1, 0];
      transition.fromFov = cur.fov;
      transition.portalEye = cur.position.slice(0, 3);
      transition.portalDir = cur.direction.slice(0, 3);
      return true;
    }

    function enterChoir(mode) {
      if (inChoir || transition.active) return Promise.resolve(false);
      choirEntryMode = mode === "sit" ? "sit" : "walk";
      return preload().then(() => startTransition("enter"));
    }

    function exitChoir() {
      if (!inChoir || transition.active) return false;
      if (window.H2Action && typeof window.H2Action.closeBubble === "function") {
        try { window.H2Action.closeBubble(); } catch (_) {}
      }
      return startTransition("exit");
    }

    function step(dt) {
      const safeDt = Math.min(0.08, Math.max(0.0, Number(dt) || 0.016));

      if (inChoir || (transition.active && transition.swapped && transition.dir === "enter")) {
        if (ownsMesh3d && portalMesh3d && typeof portalMesh3d.step === "function") portalMesh3d.step(safeDt);
        if (ownsMontage && portalMontage && typeof portalMontage.step === "function") portalMontage.step(safeDt);
        if (ownsDinoChoir && portalDinoChoir && typeof portalDinoChoir.step === "function") portalDinoChoir.step(safeDt);
      }

      if (!transition.active) return;

      transition.elapsed += safeDt;
      const u = clamp(transition.elapsed / Math.max(0.1, transition.duration), 0.0, 1.0);
      const peak = 0.50;

      if (u >= peak && !transition.swapped) {
        transition.swapped = true;
        applySwapAtPeak(transition.dir);
      }

      // Capturer la pose live de la caméra sous-jacente (ex: drone/firemoji) après le swap pour un raccord sans couture
      if (u >= peak && transition.swapped && camera) {
        if (camera._poseOverride && camera._poseOverride._owner !== "choirPortal") {
          const ov = camera._poseOverride;
          transition.underlyingOverride = ov;
          if (Array.isArray(ov.position) && ov.position.length >= 3) {
            transition.targetEye = ov.position.slice(0, 3);
          }
          if (Array.isArray(ov.direction) && ov.direction.length >= 3) {
            transition.targetDir = vNorm(ov.direction);
          }
          if (Array.isArray(ov.up) && ov.up.length >= 3 && Math.hypot(ov.up[0], ov.up[1], ov.up[2]) > 1e-4) {
            transition.targetUp = vNorm(ov.up);
          }
          if (Number.isFinite(Number(ov.fov))) {
            transition.targetFov = Number(ov.fov);
          } else if (Number.isFinite(Number(camera.targetFov))) {
            transition.targetFov = Number(camera.targetFov);
          }
        } else {
          transition.underlyingOverride = null;
        }
      }

      let veilAlpha = 0.0;
      let camEye;
      let camDir;
      let camUp;
      let camFov;

      if (u < peak) {
        // Phase 1 : caméra immobile pendant la montée du voile opaque (zéro saut ni traversée de mur)
        const k = smoothstep(u / peak);
        veilAlpha = k;
        camEye = transition.fromEye.slice(0, 3);
        camDir = transition.fromDir.slice(0, 3);
        camUp = (transition.fromUp || [0, 1, 0]).slice(0, 3);
        camFov = transition.fromFov;
      } else {
        // Phase 2 : caméra déjà posée exactement sur la cible sous le voile + légère respiration FOV
        const k = smoothstep((u - peak) / (1.0 - peak));
        veilAlpha = 1.0 - k;
        camEye = transition.targetEye.slice(0, 3);
        camDir = vNorm(transition.targetDir || [0, 0, -1]);
        camUp = (transition.targetUp || [0, 1, 0]).slice(0, 3);
        camFov = lerp(transition.targetFov + 1.5, transition.targetFov, k);
      }
      const projCamUp = projectToPlane(camUp, camDir);
      camUp = Math.hypot(projCamUp[0], projCamUp[1], projCamUp[2]) > 1e-4 ? vNorm(projCamUp) : [0, 1, 0];

      if (veilEl && veilEl.style) {
        veilEl.style.opacity = veilAlpha.toFixed(3);
        if (IS_MOBILE_OR_COARSE) {
          veilEl.style.backdropFilter = "none";
        } else {
          veilEl.style.backdropFilter = veilAlpha > 0.02 ? ("blur(" + (veilAlpha * 10.0).toFixed(1) + "px)") : "none";
        }
      }

      if (camera) {
        camera.fov = camFov;
        camera._poseOverride = {
          _owner: "choirPortal",
          position: camEye,
          direction: camDir,
          up: camUp,
          fov: camFov
        };
      }

      if (u >= 1.0) {
        transition.active = false;
        if (firemoji && typeof firemoji.setPortalTransitionLock === "function") {
          firemoji.setPortalTransitionLock(false);
        }
        if (veilEl && veilEl.style) {
          veilEl.style.opacity = "0";
          veilEl.style.backdropFilter = "none";
        }
        if (camera) {
          if (transition.targetUsesPoseOverride) {
            const ovEye = transition.targetEye.slice(0, 3);
            const ovDir = vNorm(transition.targetDir || [0, 0, -1]);
            const ovProjUp = projectToPlane(transition.targetUp || [0, 1, 0], ovDir);
            const ovUp = Math.hypot(ovProjUp[0], ovProjUp[1], ovProjUp[2]) > 1e-4 ? vNorm(ovProjUp) : [0, 1, 0];
            camera._poseOverride = {
              position: ovEye,
              direction: ovDir,
              up: ovUp
            };
            camera.fov = camera.targetFov = transition.targetFov;
          } else {
            if (camera._poseOverride && camera._poseOverride._owner === "choirPortal") {
              camera._poseOverride = null;
            }
            if (Array.isArray(camera.position)) {
              camera.position[0] = transition.targetEye[0];
              camera.position[1] = transition.targetEye[1];
              camera.position[2] = transition.targetEye[2];
            }
            if (Array.isArray(camera.pivot)) {
              camera.pivot[0] = transition.targetEye[0];
              camera.pivot[1] = transition.targetEye[1];
              camera.pivot[2] = transition.targetEye[2];
            }
            if (Array.isArray(camera.targetPivot)) {
              camera.targetPivot[0] = transition.targetEye[0];
              camera.targetPivot[1] = transition.targetEye[1];
              camera.targetPivot[2] = transition.targetEye[2];
            }
            camera.orbitDistance = 0.0;
            camera.targetOrbitDistance = 0.0;
            if (Array.isArray(camera.altOffset)) {
              camera.altOffset[0] = 0.0; camera.altOffset[1] = 0.0; camera.altOffset[2] = 0.0;
            }
            if (Array.isArray(camera.targetAltOffset)) {
              camera.targetAltOffset[0] = 0.0; camera.targetAltOffset[1] = 0.0; camera.targetAltOffset[2] = 0.0;
            }
            const finalAng = anglesFromDir(transition.targetDir);
            camera.yawDeg = camera.targetYawDeg = finalAng.yawDeg;
            camera.pitchDeg = camera.targetPitchDeg = finalAng.pitchDeg;
            camera.fov = camera.targetFov = transition.targetFov;
          }
        }
        transition.underlyingOverride = null;
        if (transition.dir === "enter" && choirEntryMode !== "sit" && portalCfg.autoPlay !== false && portalMontage) {
          const alreadyPlaying = typeof portalMontage.isPlaying === "function" && portalMontage.isPlaying();
          if (!alreadyPlaying) {
            if (typeof portalMontage.playWithIntroCough === "function") {
              portalMontage.playWithIntroCough();
            } else {
              if (typeof portalMontage.setPlayheadTime === "function") portalMontage.setPlayheadTime(0);
              if (typeof portalMontage.play === "function") portalMontage.play();
            }
          }
        }
      }
    }

    function onPointerDown(x, y, cvs, cam) {
      if (inChoir && portalDinoChoir && typeof portalDinoChoir.isEnabled === "function" && portalDinoChoir.isEnabled() && typeof portalDinoChoir.onPointerDown === "function") {
        return Boolean(portalDinoChoir.onPointerDown(x, y, cvs || canvas, cam || camera));
      }
      return false;
    }

    return {
      isInChoir: () => inChoir,
      isTransitioning: () => transition.active,
      preload,
      openConfirmModal,
      closeConfirmModal,
      enterChoir,
      exitChoir,
      step,
      onPointerDown,
      getState: () => ({
        inChoir,
        entryMode: choirEntryMode,
        transitioning: transition.active,
        transitionDir: transition.dir,
        preloaded,
        modalOpen,
        mesh3dEnabled: Boolean(portalMesh3d && typeof portalMesh3d.isEnabled === "function" && portalMesh3d.isEnabled()),
        dinoChoirEnabled: Boolean(portalDinoChoir && typeof portalDinoChoir.isEnabled === "function" && portalDinoChoir.isEnabled()),
        montagePlaying: Boolean(portalMontage && typeof portalMontage.isPlaying === "function" && portalMontage.isPlaying()),
        introCoughActive: Boolean(portalMontage && typeof portalMontage.isIntroCoughActive === "function" && portalMontage.isIntroCoughActive()),
        ownsMesh3d,
        ownsDinoChoir,
        ownsMontage,
        keepAvatarInChoir: choirEntryMode !== "sit"
      })
    };
  }

  window.H2ChoirPortal = {
    drawAlienPortrait,
    drawChoirAlienSpriteCanvas,
    createChoirPortal
  };
})();
