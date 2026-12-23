/*
 * GALACTIC V1 — Hybrid Nano Banana WebP Sprites + Procedural Space-Vector Fallback
 * - Supports "image" mode (lightweight optimized WebP sprites) and "vector" mode (pure Canvas2D 60 FPS geometric art).
 * - Automatically falls back to procedural vector rendering while any sprite is still loading or if loading fails,
 *   then seamlessly upgrades as soon as onload fires.
 */
(function (global) {
  "use strict";

  const ART_MODE_KEY = "galactic_v1_art_mode";
  const ASSET_BASE = (
    typeof global.location !== "undefined" &&
    global.location &&
    typeof global.location.pathname === "string" &&
    global.location.pathname.indexOf("/archive/") !== -1
  ) ? "../" : "";

  const CARD_IMGS = Object.create(null);
  const DIST_IMGS = Object.create(null);
  const UI_IMGS = Object.create(null);
  const loadListeners = [];
  const modeListeners = [];

  let artMode = "image";
  try {
    if (global.localStorage) {
      const saved = global.localStorage.getItem(ART_MODE_KEY);
      if (saved === "vector" || saved === "image") artMode = saved;
    }
  } catch (_) {}

  function notifyLoadListeners() {
    for (let i = 0; i < loadListeners.length; i++) {
      try { loadListeners[i](artMode); } catch (_) {}
    }
  }

  function onAssetLoad(cb) {
    if (typeof cb === "function" && loadListeners.indexOf(cb) === -1) {
      loadListeners.push(cb);
    }
  }

  function onArtModeChange(cb) {
    if (typeof cb === "function" && modeListeners.indexOf(cb) === -1) {
      modeListeners.push(cb);
    }
  }

  function getArtMode() {
    return artMode;
  }

  function setArtMode(nextMode) {
    const norm = nextMode === "vector" ? "vector" : "image";
    const changed = norm !== artMode;
    artMode = norm;
    try {
      if (global.localStorage) global.localStorage.setItem(ART_MODE_KEY, artMode);
    } catch (_) {}
    if (changed) {
      for (let i = 0; i < modeListeners.length; i++) {
        try { modeListeners[i](artMode); } catch (_) {}
      }
      notifyLoadListeners();
    }
    return artMode;
  }

  function getAssetBase() {
    return ASSET_BASE;
  }

  function getCachedImage(cache, key, src) {
    if (typeof Image === "undefined") return null;
    let entry = cache[key];
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false, failed: false, src };
      img.decoding = "async";
      img.onload = function () {
        entry.ready = true;
        notifyLoadListeners();
      };
      img.onerror = function () {
        entry.failed = true;
        entry.ready = true;
        notifyLoadListeners();
      };
      img.src = src;
      cache[key] = entry;
    }
    return entry;
  }

  function isEntryDrawable(entry) {
    return Boolean(entry && entry.ready && !entry.failed && entry.img && entry.img.naturalWidth > 0);
  }

  function getUiSpriteSrc(relPath) {
    if (artMode !== "image" || !relPath) return null;
    const fullSrc = ASSET_BASE + relPath;
    const entry = getCachedImage(UI_IMGS, relPath, fullSrc);
    return isEntryDrawable(entry) ? fullSrc : null;
  }

  function isCardSpriteReady(cardId, stageId) {
    if (artMode !== "image") return false;
    const sid = stageId || "N0";
    const key = cardId + "-" + sid;
    const entry = getCachedImage(CARD_IMGS, key, ASSET_BASE + "assets/cards/" + key + ".webp");
    return isEntryDrawable(entry);
  }

  function isDistrictSpriteReady(districtId) {
    if (artMode !== "image") return false;
    const entry = getCachedImage(DIST_IMGS, districtId, ASSET_BASE + "assets/sectors_hex/" + districtId + ".webp");
    return isEntryDrawable(entry);
  }

  function drawCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || w;
    const ih = img.naturalHeight || h;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) * 0.5;
    const dy = y + (h - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function stageLevel(stageId) {
    if (!stageId) return 0;
    if (stageId.startsWith("N3")) return 3;
    if (stageId.startsWith("N2")) return 2;
    if (stageId.startsWith("N1")) return 1;
    return 0;
  }

  function poly(ctx, cx, cy, r, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (rot || 0) + (Math.PI * 2 * i) / sides;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t) {
    const rad = Math.max(w, h) * 0.74;
    const g = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy, rad);
    g.addColorStop(0, accent + (lvl >= 3 ? "46" : lvl === 2 ? "32" : lvl === 1 ? "22" : "16"));
    g.addColorStop(0.65, "rgba(10,16,30,0.88)");
    g.addColorStop(1, "rgba(5,8,17,0.97)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 0.5, cy - h * 0.5, w, h);

    // Telemetry rings
    ctx.strokeStyle = accent + "1c";
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const rr = 20 + i * 16 + Math.sin(t * 1.1 + i) * (lvl >= 2 ? 1.5 : 0.5);
      ctx.beginPath();
      ctx.arc(cx, cy - 4, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle micro-stars
    ctx.fillStyle = "rgba(226,232,240,0.35)";
    for (let i = 0; i < 5; i++) {
      const sx = cx + Math.cos(i * 2.3 + 0.4) * (w * 0.32);
      const sy = cy - 10 + Math.sin(i * 1.9 + 0.7) * (h * 0.28);
      ctx.beginPath();
      ctx.arc(sx, sy, 1 + (i % 2) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const ART = {
    // 1. FOR_COEUR: Captive solar core
    for_coeur(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Magnetic cradle
      ctx.strokeStyle = accent + "88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, oy, 32, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, oy, 32, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      if (lvl >= 1) {
        ctx.strokeStyle = isB ? "#38bdf8" : "#fde68a";
        ctx.lineWidth = 1.8;
        poly(ctx, cx, oy, 23 + lvl * 2, 6, t * 0.65);
        ctx.stroke();
      }
      if (lvl >= 2) {
        ctx.strokeStyle = isB ? "#38bdf8" : "#c084fc";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, oy, 36, 13, t * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        if (lvl >= 3) {
          ctx.beginPath();
          ctx.ellipse(cx, oy, 36, 13, -t * 0.8 + Math.PI / 3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      const pulse = 0.75 + 0.25 * Math.sin(t * 3.4);
      const coreR = (7 + lvl * 3.2) * (0.92 + pulse * 0.12);
      ctx.fillStyle = lvl >= 3 ? "#fef08a" : accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12 + lvl * 5;
      ctx.beginPath();
      ctx.arc(cx, oy, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    },

    // 2. FOR_ESSAIM: Mining drone squadron around a crystalline asteroid
    for_essaim(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Central asteroid polyhedron
      ctx.fillStyle = "rgba(192,132,252,0.22)";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      poly(ctx, cx, oy, 14 + lvl * 2, lvl >= 2 ? 6 : 5, 0.3 + t * 0.15);
      ctx.fill();
      ctx.stroke();

      const count = 2 + lvl * 2;
      for (let i = 0; i < count; i++) {
        const a = t * 1.1 + (Math.PI * 2 * i) / count;
        const rad = 26 + (i % 2) * 7;
        const dx = cx + Math.cos(a) * rad;
        const dy = oy + Math.sin(a) * rad * 0.76;
        if (lvl >= 1) {
          ctx.strokeStyle = accent + "77";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(cx, oy);
          ctx.stroke();
        }
        ctx.fillStyle = i % 2 === 0 ? accent : "#facc15";
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 3. FOR_RELAIS: Hyperphase antenna & warp rings
    for_relais(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isA = stageId === "N2a";
      const oy = cy - 2;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Pylon spire
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 16, oy + 26);
      ctx.lineTo(cx, oy - 26);
      ctx.lineTo(cx + 16, oy + 26);
      ctx.stroke();

      for (let i = 0; i <= lvl; i++) {
        const ry = oy + 12 - i * 10;
        const rw = 24 - i * 3 + Math.sin(t * 2.5 + i) * 2;
        ctx.strokeStyle = i === lvl && isA ? "#84cc16" : "#22d3ee";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, ry, Math.max(8, rw), 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "#e0f2fe";
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cx, oy - 26, 4 + lvl, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    },

    // 4. BIO_SERRE: Zero-G botanical biosphere
    bio_serre(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Geodesic dome
      ctx.strokeStyle = accent + "99";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, oy, 28 + lvl * 2, 0, Math.PI * 2);
      ctx.stroke();

      const leaves = 2 + lvl * 2;
      for (let i = 0; i < leaves; i++) {
        const a = t * 0.45 + (Math.PI * 2 * i) / leaves;
        const lx = cx + Math.cos(a) * (12 + lvl * 2);
        const ly = oy + Math.sin(a) * (12 + lvl * 2);
        ctx.fillStyle = i % 2 === 0 ? "#84cc16aa" : "#2dd4bf99";
        ctx.strokeStyle = "#d9f99d";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 8 + lvl, 4.5, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    },

    // 5. BIO_CORAIL: Singing crystalline coral
    bio_corail(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy + 16;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      const branches = 3 + lvl * 2;
      for (let i = 0; i < branches; i++) {
        const spread = ((i / (branches - 1)) - 0.5) * 1.5;
        const len = 24 + (i % 2) * 10 + lvl * 5;
        const sway = Math.sin(t * 2 + i) * 0.08;
        const tx = cx + Math.sin(spread + sway) * len;
        const ty = oy - Math.cos(spread + sway) * len;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4 - (i % 2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, oy);
        ctx.quadraticCurveTo(cx + spread * 14, oy - len * 0.5, tx, ty);
        ctx.stroke();

        ctx.fillStyle = lvl >= 2 ? "#facc15" : "#99f6e4";
        ctx.beginPath();
        ctx.arc(tx, ty, 3 + (lvl >= 3 ? 1.5 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 6. BIO_MEDUSE: Diplomatic jellyfish trading post
    bio_meduse(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 6 + Math.sin(t * 2.1) * 3;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Bell dome
      ctx.fillStyle = accent + "44";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, oy, 18 + lvl * 3, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tentacles
      const tents = 3 + lvl * 2;
      for (let i = 0; i < tents; i++) {
        const tx0 = cx - (12 + lvl * 2) + (i * (24 + lvl * 4)) / Math.max(1, tents - 1);
        ctx.strokeStyle = i % 2 === 0 ? accent : "#fde047";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx0, oy);
        ctx.quadraticCurveTo(
          tx0 + Math.sin(t * 3 + i) * 6,
          oy + 13,
          tx0 - Math.sin(t * 3 + i) * 4,
          oy + 25 + lvl * 2
        );
        ctx.stroke();
      }
    },

    // 7. OBS_MATRICE: K.O.S.M.O. quantum AI core
    obs_matrice(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      poly(ctx, cx, oy, 24 + lvl * 3, 6, t * 0.35);
      ctx.stroke();

      if (lvl >= 1) {
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 1.5;
        poly(ctx, cx, oy, 16 + lvl * 2, 6, -t * 0.6);
        ctx.stroke();
      }

      // Friendly/ironic AI eye
      ctx.fillStyle = "#082f49";
      ctx.beginPath();
      ctx.arc(cx, oy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lvl >= 3 ? "#facc15" : "#38bdf8";
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(t * 1.3) * 2, oy + Math.sin(t * 1.7) * 1.5, 4.5 + lvl * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    },

    // 8. OBS_ANTENNE: Tachyon hexagonal mirror telescope
    obs_antenne(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      const cells = lvl === 0 ? [[0, 0]] : [[0, 0], [0, -18], [16, -9], [16, 9], [0, 18], [-16, 9], [-16, -9]];
      for (let i = 0; i < cells.length; i++) {
        const [dx, dy] = cells[i];
        ctx.fillStyle = i === 0 ? "#818cf866" : accent + "33";
        ctx.strokeStyle = i === 0 ? "#e0e7ff" : accent;
        ctx.lineWidth = 1.6;
        poly(ctx, cx + dx, oy + dy, 9.5, 6, Math.PI / 6);
        ctx.fill();
        ctx.stroke();
      }

      if (lvl >= 2) {
        ctx.strokeStyle = "#84cc16";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, oy, 33 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    },

    // 9. OBS_SONDE: Astral probe launcher
    obs_sonde(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Radar sweep circle
      ctx.strokeStyle = accent + "88";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(cx, oy, 26, 0, Math.PI * 2);
      ctx.stroke();

      const sweep = t * 1.8;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, oy);
      ctx.lineTo(cx + Math.cos(sweep) * 26, oy + Math.sin(sweep) * 26);
      ctx.stroke();

      // Orbiting probe blips
      const probes = 1 + lvl;
      for (let i = 0; i < probes; i++) {
        const a = -t * 1.1 + (i * Math.PI * 2) / probes;
        const px = cx + Math.cos(a) * 17;
        const py = oy + Math.sin(a) * 17;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 10. ARC_STELE: Precursor binary monolith
    arc_stele(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Basalt obelisk
      ctx.fillStyle = "rgba(30,18,52,0.92)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 16, oy + 28);
      ctx.lineTo(cx - 12, oy - 24);
      ctx.lineTo(cx, oy - 32);
      ctx.lineTo(cx + 12, oy - 24);
      ctx.lineTo(cx + 16, oy + 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing binary distich lines
      const rows = 2 + lvl * 2;
      for (let i = 0; i < rows; i++) {
        const ly = oy - 16 + i * 8;
        const glow = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.strokeStyle = i % 2 === 0 ? "#facc15" : accent;
        ctx.globalAlpha = 0.55 + glow * 0.45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 7, ly);
        ctx.lineTo(cx + 7, ly);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    // 11. ARC_CHAMBRE: Vault of Echoes
    arc_chambre(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      for (let i = 0; i <= lvl + 1; i++) {
        ctx.strokeStyle = i % 2 === 0 ? accent : "#c084fc";
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(cx, oy, 10 + i * 8, t * (i % 2 ? 0.8 : -0.8), t * (i % 2 ? 0.8 : -0.8) + Math.PI * 1.45);
        ctx.stroke();
      }

      // Relic star in center
      ctx.fillStyle = "#facc15";
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 12;
      poly(ctx, cx, oy, 7 + lvl * 1.5, 4, t * 0.5);
      ctx.fill();
      ctx.shadowBlur = 0;
    },

    // 12. ARC_PORTAIL: Origin Stargate monument
    arc_portail(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const oy = cy - 4;
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Outer stargate ring
      ctx.strokeStyle = lvl >= 2 ? "#facc15" : accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, oy, 28, 0, Math.PI * 2);
      ctx.stroke();

      // Chevrons around gate
      const chevrons = 3 + lvl * 2;
      for (let i = 0; i < chevrons; i++) {
        const a = (Math.PI * 2 * i) / chevrons - Math.PI / 2;
        const gx = cx + Math.cos(a) * 28;
        const gy = oy + Math.sin(a) * 28;
        ctx.fillStyle = lvl >= 3 ? "#fef08a" : accent;
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (lvl >= 1) {
        const hg = ctx.createRadialGradient(cx, oy, 2, cx, oy, 23);
        hg.addColorStop(0, lvl >= 3 ? "rgba(254,240,138,0.85)" : "rgba(56,189,248,0.55)");
        hg.addColorStop(1, "rgba(244,63,94,0.08)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(cx, oy, 22 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  function drawCardArt(ctx, cardId, stageId, x, y, w, h, t, accent) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const sid = stageId || "N0";
    const acc = accent || "#38bdf8";
    const key = cardId + "-" + sid;
    const entry = artMode === "image"
      ? getCachedImage(CARD_IMGS, key, ASSET_BASE + "assets/cards/" + key + ".webp")
      : null;

    let renderedMode = "vector";
    if (isEntryDrawable(entry)) {
      ctx.fillStyle = "#060b16";
      ctx.fillRect(x, y, w, h);
      drawCover(ctx, entry.img, x, y, w, h);

      const lvl = stageLevel(sid);
      if (lvl >= 2) {
        const pulse = 0.08 + 0.05 * Math.sin((t || 0) * 2.4);
        const aura = ctx.createRadialGradient(
          x + w * 0.5, y + h * 0.44, 4,
          x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.62
        );
        aura.addColorStop(0, acc + (lvl >= 3 ? "30" : "1e"));
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = Math.min(1, pulse * 6);
        ctx.fillStyle = aura;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      renderedMode = "image";
    } else {
      // Instant vector fallback while sprite is loading, if loading failed, or in "vector" mode
      const fn = ART[cardId] || ART.for_coeur;
      fn(ctx, x + w * 0.5, y + h * 0.5, w, h, sid, t || 0, acc);
    }

    // Soft edge vignette so overlaid badges stay ultra-legible
    const vg = ctx.createRadialGradient(
      x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.28,
      x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, "rgba(6,10,18,0)");
    vg.addColorStop(1, renderedMode === "image" ? "rgba(6,10,18,0.46)" : "rgba(6,10,18,0.52)");
    ctx.fillStyle = vg;
    ctx.fillRect(x, y, w, h);

    ctx.restore();
    return renderedMode;
  }

  // Procedural nebula atmosphere inside each Macro-Hex Sector
  const SECTOR_NEBULA = {
    forge:        { c1: "rgba(245,158,11,0.22)", c2: "rgba(244,63,94,0.10)", ring: "rgba(251,191,36,0.14)" },
    biodome:      { c1: "rgba(132,204,22,0.20)", c2: "rgba(45,212,191,0.11)", ring: "rgba(163,230,53,0.14)" },
    observatoire: { c1: "rgba(56,189,248,0.22)", c2: "rgba(99,102,241,0.11)", ring: "rgba(34,211,238,0.15)" },
    archives:     { c1: "rgba(192,132,252,0.22)", c2: "rgba(250,204,21,0.09)", ring: "rgba(216,180,254,0.14)" }
  };

  function drawDistrictBg(ctx, districtId, x, y, w, h, accent, isActive) {
    const entry = artMode === "image"
      ? getCachedImage(DIST_IMGS, districtId, ASSET_BASE + "assets/sectors_hex/" + districtId + ".webp")
      : null;

    if (isEntryDrawable(entry)) {
      ctx.save();
      drawCover(ctx, entry.img, x, y, w, h);
      const veil = ctx.createRadialGradient(
        x + w * 0.5, y + h * 0.48, w * 0.08,
        x + w * 0.5, y + h * 0.5, w * 0.58
      );
      veil.addColorStop(0, isActive ? "rgba(8,14,28,0.20)" : "rgba(6,10,20,0.34)");
      veil.addColorStop(1, isActive ? "rgba(6,11,22,0.56)" : "rgba(5,9,18,0.72)");
      ctx.fillStyle = veil;
      ctx.fillRect(x, y, w, h);

      if (isActive && accent) {
        const halo = ctx.createRadialGradient(
          x + w * 0.5, y + h * 0.48, w * 0.05,
          x + w * 0.5, y + h * 0.5, w * 0.5
        );
        halo.addColorStop(0, accent + "22");
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
      return "image";
    }

    // Instant procedural nebula fallback while loading, on error, or in "vector" mode
    const pal = SECTOR_NEBULA[districtId] || SECTOR_NEBULA.observatoire;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    ctx.save();
    const g = ctx.createRadialGradient(cx - w * 0.12, cy - h * 0.1, 16, cx, cy, w * 0.54);
    g.addColorStop(0, pal.c1);
    g.addColorStop(0.55, pal.c2);
    g.addColorStop(1, isActive ? "rgba(8,15,28,0.92)" : "rgba(6,11,22,0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    // Subtle orbital coordinate rings
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = 1.2;
    for (const frac of [0.26, 0.39]) {
      ctx.beginPath();
      ctx.arc(cx, cy + 18, w * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return "vector";
  }

  function resetFailedAssets() {
    let removed = 0;
    for (const cache of [CARD_IMGS, DIST_IMGS, UI_IMGS]) {
      for (const key of Object.keys(cache)) {
        if (cache[key] && cache[key].failed) {
          delete cache[key];
          removed += 1;
        }
      }
    }
    if (removed > 0) notifyLoadListeners();
    return removed;
  }

  global.GALACTIC_CARD_ART = {
    drawCardArt,
    drawDistrictBg,
    stageLevel,
    getArtMode,
    setArtMode,
    getAssetBase,
    getUiSpriteSrc,
    isCardSpriteReady,
    isDistrictSpriteReady,
    onAssetLoad,
    onArtModeChange,
    resetFailedAssets
  };
})(window);
