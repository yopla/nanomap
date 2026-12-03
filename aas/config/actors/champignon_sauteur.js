// Acteur : Champignon Sauteur (config/actors/champignon_sauteur.js)
// Mob fongique texturé et modelé en couleur se déplaçant par sauts élastiques
// avec pied strictement posé et ancré au sol (z = 0 au repos, à l'armement,
// à l'impulsion et à la réception — jamais flottant).
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const U = A.utils || {};

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function lerpAngle(a, b, t) {
    if (U.lerpAngle) return U.lerpAngle(a, b, t);
    const twoPi = Math.PI * 2;
    const diff = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
    return a + diff * t;
  }
  function mixRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }
  function shadeRGB(c, amount) {
    if (amount >= 0) {
      return [lerp(c[0], 255, amount), lerp(c[1], 255, amount), lerp(c[2], 255, amount)];
    }
    const f = 1 + amount;
    return [c[0] * f, c[1] * f, c[2] * f];
  }
  function rgbStr(c, a = 1) {
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${clamp(a, 0, 1).toFixed(3)})`;
  }

  // 4 palettes chromatiques fongiques riches (modelé chaud/froid + lueurs bioluminescentes)
  const PALETTES = [
    {
      // Améthyste Néon (majoritaire, fidèle à spore_rodeur)
      capBase: [152, 74, 232],
      capLight: [212, 148, 255],
      capDark: [78, 30, 138],
      gill: [52, 24, 92],
      gillGlow: [94, 244, 212],
      stemBase: [228, 208, 242],
      stemLight: [250, 242, 255],
      stemShadow: [148, 122, 186],
      moss: [74, 178, 126],
      spot: [112, 250, 214],
      eyeGlow: [255, 102, 152],
    },
    {
      // Corail-Magenta
      capBase: [226, 68, 138],
      capLight: [255, 148, 182],
      capDark: [122, 26, 76],
      gill: [88, 22, 62],
      gillGlow: [255, 198, 118],
      stemBase: [244, 214, 206],
      stemLight: [255, 244, 236],
      stemShadow: [174, 126, 138],
      moss: [88, 186, 118],
      spot: [124, 244, 236],
      eyeGlow: [255, 220, 108],
    },
    {
      // Turquoise Abyssal
      capBase: [38, 174, 178],
      capLight: [118, 244, 226],
      capDark: [18, 86, 108],
      gill: [18, 62, 82],
      gillGlow: [152, 255, 148],
      stemBase: [206, 236, 232],
      stemLight: [240, 255, 250],
      stemShadow: [118, 162, 170],
      moss: [96, 196, 112],
      spot: [176, 255, 122],
      eyeGlow: [255, 128, 168],
    },
    {
      // Ambre Spore
      capBase: [228, 118, 64],
      capLight: [255, 192, 112],
      capDark: [128, 46, 34],
      gill: [92, 34, 34],
      gillGlow: [255, 218, 118],
      stemBase: [242, 222, 196],
      stemLight: [255, 248, 232],
      stemShadow: [172, 136, 112],
      moss: [82, 174, 108],
      spot: [255, 132, 204],
      eyeGlow: [112, 248, 232],
    },
  ];

  const sporeBursts = [];
  const groundRings = [];
  const capSpriteCache = new Map();
  const CAP_CACHE_DPR = 2;
  const CAP_REF_RX = 23;
  const CAP_REF_RY = 13.5;

  function reset() {
    sporeBursts.length = 0;
    groundRings.length = 0;
  }

  function getPaletteCss(pal) {
    if (pal._css) return pal._css;
    pal._css = {
      stemBase: rgbStr(pal.stemBase),
      stemLight: rgbStr(pal.stemLight, 0.85),
      stemLightCollar: rgbStr(pal.stemLight, 0.92),
      stemShadow: rgbStr(pal.stemShadow, 0.72),
      stemShadowLine: rgbStr(pal.stemShadow, 0.58),
      stemShadowCollar: rgbStr(pal.stemShadow, 0.85),
      stemTopShadow: rgbStr(shadeRGB(pal.stemShadow, -0.22), 0.45),
      capBase: rgbStr(pal.capBase),
      moss: rgbStr(pal.moss, 0.92),
      mossSolid: rgbStr(pal.moss, 0.95),
      eyeGlow: rgbStr(pal.eyeGlow, 0.96),
    };
    return pal._css;
  }

  function getCapSpriteKey(pal, flashBucket) {
    return (
      pal.capBase[0] + "," + pal.capBase[1] + "," + pal.capBase[2] + "|" +
      pal.spot[0] + "," + pal.spot[1] + "," + pal.spot[2] + "|" +
      flashBucket
    );
  }

  // Pré-rend le chapeau sculpté complet (lamelles, dôme, modelé 3 tons, nervures, taches)
  // dans un petit canvas mis en cache par palette : élimine 2 ctx.clip() + ~45 draw calls / frame / mob.
  function getCapSprite(pal, flashAmount) {
    if (typeof document === "undefined") return null;
    const flashBucket = flashAmount > 0.08 ? Math.min(3, Math.ceil(flashAmount * 3)) : 0;
    const key = getCapSpriteKey(pal, flashBucket);
    const hit = capSpriteCache.get(key);
    if (hit) return hit;

    const flash = flashBucket / 3 * 0.78;
    const mixW = (col) => (flash > 0 ? mixRGB(col, [255, 255, 255], flash) : col);
    const capBaseCol = mixW(pal.capBase);
    const capLightCol = mixW(pal.capLight);
    const capDarkCol = mixW(pal.capDark);
    const gillCol = mixW(pal.gill);
    const gillGlowCol = mixW(pal.gillGlow);
    const spotCol = mixW(pal.spot);

    const capRx = CAP_REF_RX;
    const capRy = CAP_REF_RY;
    const padX = 6;
    const padTop = 6;
    const padBot = 12;
    const logicalW = Math.ceil((capRx + padX) * 2);
    const logicalH = Math.ceil(capRy * 1.55 + padTop + padBot);
    const pivotX = logicalW * 0.5;
    const pivotY = Math.ceil(capRy * 1.48 + padTop);

    const cv = document.createElement("canvas");
    cv.width = Math.ceil(logicalW * CAP_CACHE_DPR);
    cv.height = Math.ceil(logicalH * CAP_CACHE_DPR);
    const g = cv.getContext("2d");
    if (!g) return null;

    g.scale(CAP_CACHE_DPR, CAP_CACHE_DPR);
    g.translate(pivotX, pivotY);

    const ink = "#181126";
    const neckHalfW = 4.8;

    // 1. Dessous du chapeau + lamelles radiales bioluminescentes
    const underY = 2.0;
    const underRy = capRy * 0.42;
    g.fillStyle = rgbStr(gillCol);
    g.beginPath();
    g.ellipse(0, underY, capRx * 0.96, underRy, 0, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.clip();
    g.fillStyle = rgbStr(gillGlowCol, 0.28);
    g.beginPath();
    g.ellipse(0, underY, capRx * 0.68, underRy * 0.72, 0, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = rgbStr(gillGlowCol, 0.46);
    g.lineWidth = 1.0;
    g.beginPath();
    const gillCount = 12;
    for (let i = 0; i <= gillCount; i++) {
      const ang = (Math.PI * i) / gillCount;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      g.moveTo(ca * neckHalfW * 0.65, underY + sa * 1.2);
      g.lineTo(ca * capRx * 0.95, underY + sa * underRy * 0.96);
    }
    g.stroke();
    g.restore();

    g.strokeStyle = ink;
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, underY, capRx * 0.96, underRy, 0, 0, Math.PI);
    g.stroke();

    // 2. Dôme du chapeau (silhouette festonnée + modelé 3 tons)
    const domeTopY = -capRy * 1.42;
    g.beginPath();
    g.moveTo(-capRx, 1.2);
    g.bezierCurveTo(-capRx * 1.04, -capRy * 0.62, -capRx * 0.56, domeTopY, 0, domeTopY);
    g.bezierCurveTo(capRx * 0.56, domeTopY, capRx * 1.04, -capRy * 0.62, capRx, 1.2);
    g.quadraticCurveTo(capRx * 0.62, 4.4, capRx * 0.28, 3.0);
    g.quadraticCurveTo(0, 4.8, -capRx * 0.28, 3.0);
    g.quadraticCurveTo(-capRx * 0.62, 4.4, -capRx, 1.2);
    g.closePath();
    g.fillStyle = rgbStr(capBaseCol);
    g.fill();

    g.save();
    g.clip();

    g.fillStyle = rgbStr(capDarkCol, 0.72);
    g.beginPath();
    g.ellipse(capRx * 0.24, capRy * 0.16, capRx * 0.96, capRy * 0.92, -0.15, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = rgbStr(capBaseCol, 0.94);
    g.beginPath();
    g.ellipse(-capRx * 0.14, -capRy * 0.42, capRx * 0.88, capRy * 0.86, -0.1, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = rgbStr(capLightCol, 0.68);
    g.beginPath();
    g.ellipse(-capRx * 0.26, -capRy * 0.68, capRx * 0.56, capRy * 0.48, -0.25, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "rgba(255, 255, 255, 0.34)";
    g.beginPath();
    g.ellipse(-capRx * 0.34, -capRy * 0.88, capRx * 0.24, capRy * 0.16, -0.35, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = rgbStr(capDarkCol, 0.28);
    g.lineWidth = 1.0;
    g.beginPath();
    for (const rFrac of [-0.58, -0.24, 0.24, 0.58]) {
      g.moveTo(0, domeTopY * 0.85);
      g.quadraticCurveTo(capRx * rFrac * 0.72, -capRy * 0.52, capRx * rFrac, 3.2);
    }
    g.stroke();

    g.strokeStyle = rgbStr(gillGlowCol, 0.42);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-capRx * 0.92, 1.5);
    g.quadraticCurveTo(0, 4.2, capRx * 0.92, 1.5);
    g.stroke();

    // Taches bioluminescentes en relief
    const spots = [
      { u: -0.46, v: -0.26, rx: 0.17, ry: 0.11, rot: -0.35 },
      { u: 0.42, v: -0.22, rx: 0.16, ry: 0.10, rot: 0.32 },
      { u: -0.14, v: -0.58, rx: 0.14, ry: 0.09, rot: -0.1 },
      { u: 0.22, v: -0.52, rx: 0.11, ry: 0.075, rot: 0.22 },
      { u: -0.66, v: 0.04, rx: 0.11, ry: 0.07, rot: -0.5 },
      { u: 0.64, v: 0.06, rx: 0.10, ry: 0.065, rot: 0.48 },
    ];
    for (const sp of spots) {
      const sx = sp.u * capRx;
      const sy = (sp.v * 0.9 - 0.28) * capRy;
      const srx = sp.rx * capRx;
      const sry = sp.ry * capRy;
      g.fillStyle = rgbStr(capDarkCol, 0.55);
      g.beginPath();
      g.ellipse(sx + 0.7, sy + 0.9, srx * 1.12, sry * 1.12, sp.rot, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = rgbStr(spotCol, 0.90);
      g.beginPath();
      g.ellipse(sx, sy, srx, sry, sp.rot, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "rgba(255, 255, 255, 0.65)";
      g.beginPath();
      g.ellipse(sx - srx * 0.25, sy - sry * 0.25, srx * 0.42, sry * 0.38, sp.rot, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    g.strokeStyle = ink;
    g.lineWidth = 2.0;
    g.lineJoin = "round";
    g.stroke();

    const entry = { canvas: cv, logicalW, logicalH, pivotX, pivotY, refRx: capRx, refRy: capRy };
    if (capSpriteCache.size >= 48) {
      const oldest = capSpriteCache.keys().next().value;
      if (oldest !== undefined) capSpriteCache.delete(oldest);
    }
    capSpriteCache.set(key, entry);
    return entry;
  }

  function buildPaletteFromTint(tintHex) {
    if (!tintHex || !U.hexToRgb) return null;
    const base = U.hexToRgb(tintHex, [152, 74, 232]);
    return {
      capBase: base,
      capLight: shadeRGB(base, 0.42),
      capDark: shadeRGB(base, -0.46),
      gill: mixRGB(shadeRGB(base, -0.58), [36, 20, 56], 0.4),
      gillGlow: [115, 246, 214],
      stemBase: mixRGB(base, [238, 232, 244], 0.78),
      stemLight: [252, 248, 255],
      stemShadow: mixRGB(base, [132, 118, 164], 0.68),
      moss: [74, 178, 126],
      spot: [115, 248, 214],
      eyeGlow: [255, 102, 152],
    };
  }

  function spawnSporeBurst(x, y, z, col, count, scale = 1, upBoost = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (24 + Math.random() * 88) * scale;
      sporeBursts.push({
        x,
        y,
        z: Math.max(0, z),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: (42 + Math.random() * 82) * scale * upBoost,
        r: (2.2 + Math.random() * 3.4) * scale,
        life: 0.36 + Math.random() * 0.28,
        maxLife: 0.64,
        col,
      });
    }
  }

  function spawnGroundRing(x, y, rStart, rEnd, col, duration = 0.30) {
    groundRings.push({
      x,
      y,
      rStart,
      rEnd,
      life: duration,
      maxLife: duration,
      col,
    });
  }

  function createHopper(x, y, rng, opts) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    const cfg = typeof opts === "number" ? { hp: opts } : (opts || {});
    const maxHp = Math.max(1, Number(cfg.hp ?? cfg.maxHp ?? 28));
    const scale = Math.max(0.25, Number(cfg.scale ?? 1.0)) * (0.92 + rFn() * 0.18);
    const speed = Math.max(15, Number(cfg.speed ?? 95));
    const aggroRadius = Math.max(0, Number(cfg.aggroRadius ?? 240));
    const attackPower = Math.max(1, Number(cfg.attackPower ?? 8));
    const attackRate = Math.max(0.2, Number(cfg.attackRate ?? 1.1));
    const tintHex = String(cfg.tintOverride || (cfg._overrides && cfg._overrides.tint) || "").trim();
    const overridePalette = buildPaletteFromTint(tintHex);
    const roll = rFn();
    const palIdx = roll < 0.45 ? 0 : (roll < 0.68 ? 1 : (roll < 0.86 ? 2 : 3));
    const palette = overridePalette || PALETTES[palIdx];

    // Dispositions déterministes de taches sur le chapeau (nx, ny normalisés sur dôme, taille)
    const spots = [
      { u: -0.46, v: -0.26, rx: 0.17, ry: 0.11, rot: -0.35 },
      { u: 0.42, v: -0.22, rx: 0.16, ry: 0.10, rot: 0.32 },
      { u: -0.14, v: -0.58, rx: 0.14, ry: 0.09, rot: -0.1 },
      { u: 0.22, v: -0.52, rx: 0.11, ry: 0.075, rot: 0.22 },
      { u: -0.66, v: 0.04, rx: 0.11, ry: 0.07, rot: -0.5 },
      { u: 0.64, v: 0.06, rx: 0.10, ry: 0.065, rot: 0.48 },
    ];

    // Petits bourgeons/mousses à la base du pied (ancrage visuel au sol)
    const baseClumps = [];
    const clumpCount = 3 + Math.floor(rFn() * 2);
    for (let i = 0; i < clumpCount; i++) {
      baseClumps.push({
        side: (i - (clumpCount - 1) * 0.5) * 0.72 + (rFn() - 0.5) * 0.18,
        h: 3.5 + rFn() * 3.5,
        w: 3.0 + rFn() * 2.2,
        isMiniCap: i === 0 && rFn() < 0.65,
      });
    }

    return {
      x,
      y,
      z: 0,
      footX: x,
      footY: y,
      homeX: x,
      homeY: y,
      takeoffX: x,
      takeoffY: y,
      landX: x,
      landY: y,
      hopDirX: 1,
      hopDirY: 0,
      hopDist: 0,
      jumpHeight: 46 * scale,
      facing: rFn() * Math.PI * 2,
      scale,
      speed,
      aggroRadius,
      attackPower,
      attackRate,
      capRx: (21 + rFn() * 3) * scale,
      capRy: (12.5 + rFn() * 1.5) * scale,
      stemH: (18 + rFn() * 3) * scale,
      stemW: (11.5 + rFn() * 1.5) * scale,
      palette,
      spots,
      baseClumps,
      hp: maxHp,
      maxHp,
      mode: "patrol", // patrol | chase
      state: "idle", // idle | crouch | launch | air | land
      stateT: 0,
      stateDur: 0.35 + rFn() * 0.65,
      stemScaleX: 1,
      stemScaleY: 1,
      capScaleX: 1,
      capScaleY: 1,
      capTilt: 0,
      leanX: 0,
      leanY: 0,
      eyeSquint: 0,
      blinkTimer: 1.6 + rFn() * 3.4,
      isBlinking: false,
      blinkT: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      attackCd: 0,
      phase: rFn() * Math.PI * 2,
    };
  }

  function applyDamageToOne(m, dmg, knockX = 0, knockY = 0) {
    if (!m) return { hit: false, killed: false };
    const sc = m.scale || 1;
    const kLen = Math.hypot(knockX, knockY);
    if (kLen > 0.001) {
      const nx = knockX / kLen;
      const ny = knockY / kLen;
      m.knockVx += nx * 165;
      m.knockVy += ny * 165;
      m.facing = Math.atan2(-ny, -nx);
    }
    m.hp = Math.max(0, (m.hp ?? 28) - Number(dmg || 0));
    m.hitFlash = 1.0;
    spawnSporeBurst(m.x, m.y, m.z + m.stemH * 0.8, m.palette.spot, 7, sc * 0.85, 1.0);
    if (m.hp <= 0) {
      spawnSporeBurst(m.x, m.y, m.z + m.stemH * 0.8, m.palette.capLight, 16, sc * 1.15, 1.25);
      spawnGroundRing(m.x, m.y, 6 * sc, 34 * sc, m.palette.spot, 0.34);
      return { hit: true, killed: true };
    }
    return { hit: true, killed: false };
  }

  function chooseNextHopTarget(m, alien, nearScreenEdge) {
    const sc = m.scale || 1;
    const dxA = alien ? alien.x - m.x : 9999;
    const dyA = alien ? alien.y - m.y : 9999;
    const distA = Math.hypot(dxA, dyA);

    if (alien && distA < m.aggroRadius && !nearScreenEdge) {
      m.mode = "chase";
      const ang = Math.atan2(dyA, dxA) + (Math.random() - 0.5) * 0.32;
      const maxHop = clamp(m.speed * 0.92, 64, 118) * sc;
      const desiredHop = distA < 28 ? 22 * sc : Math.min(maxHop, Math.max(42 * sc, distA * 0.62));
      m.takeoffX = m.x;
      m.takeoffY = m.y;
      m.landX = m.x + Math.cos(ang) * desiredHop;
      m.landY = m.y + Math.sin(ang) * desiredHop;
      m.hopDist = Math.hypot(m.landX - m.takeoffX, m.landY - m.takeoffY);
      m.hopDirX = Math.cos(ang);
      m.hopDirY = Math.sin(ang);
      m.jumpHeight = (44 + Math.min(24, m.hopDist * 0.24)) * sc;
      m.facing = ang;
    } else {
      m.mode = "patrol";
      const toHomeA = Math.atan2(m.homeY - m.y, m.homeX - m.x);
      const distHome = Math.hypot(m.homeX - m.x, m.homeY - m.y);
      const ang = distHome > 180
        ? toHomeA + (Math.random() - 0.5) * 0.9
        : Math.random() * Math.PI * 2;
      const hop = (46 + Math.random() * 44) * sc;
      m.takeoffX = m.x;
      m.takeoffY = m.y;
      m.landX = m.x + Math.cos(ang) * hop;
      m.landY = m.y + Math.sin(ang) * hop;
      m.hopDist = hop;
      m.hopDirX = Math.cos(ang);
      m.hopDirY = Math.sin(ang);
      m.jumpHeight = (36 + Math.random() * 14) * sc;
      m.facing = ang;
    }
  }

  function tryMeleeImpact(m, env) {
    const alien = env && env.alien;
    if (!alien || m.attackCd > 0) return;
    const dx = alien.x - m.x;
    const dy = alien.y - m.y;
    const dist = Math.hypot(dx, dy);
    const hitRange = (m.capRx || 21) + 22;
    if (dist <= hitRange) {
      m.attackCd = 1.05 / Math.max(0.25, m.attackRate || 1.0);
      if (typeof env.applyAlienKnockback === "function") {
        env.applyAlienKnockback(dx, dy, 28 + (m.attackPower || 8) * 0.8);
      }
      spawnSporeBurst(m.x, m.y, 8 * (m.scale || 1), m.palette.eyeGlow, 8, (m.scale || 1) * 0.9, 1.1);
    }
  }

  function updateOne(m, dt, timeSec, env, params) {
    if (timeSec && typeof timeSec === "object" && (env === undefined || typeof env === "object")) {
      params = env;
      env = timeSec;
      timeSec = env.timeSec || 0;
    }
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const alien = env && env.alien;
    const isNearEdge = env && typeof env.isPointNearScreenEdge === "function"
      ? (x, y) => env.isPointNearScreenEdge(x, y, 64)
      : () => false;

    const targetMaxHp = params && params.hp !== undefined ? Math.max(1, Number(params.hp)) : null;
    if (targetMaxHp !== null) {
      if (m.hp === m.maxHp && m.maxHp !== targetMaxHp) {
        m.maxHp = targetMaxHp;
        m.hp = targetMaxHp;
      } else {
        m.maxHp = targetMaxHp;
        m.hp = Math.min(m.hp, m.maxHp);
      }
    }

    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
    if (m.attackCd > 0) m.attackCd = Math.max(0, m.attackCd - safeDt);

    // Clignement des yeux au repos
    if (!m.isBlinking) {
      m.blinkTimer -= safeDt;
      if (m.blinkTimer <= 0) {
        m.isBlinking = true;
        m.blinkT = 0;
        m.blinkTimer = 2.0 + Math.random() * 3.8;
      }
    } else {
      m.blinkT += safeDt * 7.5;
      if (m.blinkT >= 1) {
        m.isBlinking = false;
        m.blinkT = 0;
      }
    }

    // Recul suite à un tir : déplace ensemble corps + ancrage pour ne jamais désolidariser le pied
    if (Math.abs(m.knockVx) > 0.5 || Math.abs(m.knockVy) > 0.5) {
      const kdx = m.knockVx * safeDt;
      const kdy = m.knockVy * safeDt;
      m.x += kdx;
      m.y += kdy;
      m.footX += kdx;
      m.footY += kdy;
      m.takeoffX += kdx;
      m.takeoffY += kdy;
      m.landX += kdx;
      m.landY += kdy;
      const damp = Math.exp(-8.5 * safeDt);
      m.knockVx *= damp;
      m.knockVy *= damp;
    }

    const sc = m.scale || 1;
    const nearEdge = isNearEdge(m.x, m.y);
    const dxA = alien ? alien.x - m.x : 9999;
    const dyA = alien ? alien.y - m.y : 9999;
    const distA = Math.hypot(dxA, dyA);
    const hasAggro = Boolean(alien && distA < m.aggroRadius && !nearEdge);

    m.stateT += safeDt;

    if (m.state === "idle") {
      m.z = 0;
      m.footX = m.x;
      m.footY = m.y;
      if (hasAggro) {
        m.facing = lerpAngle(m.facing, Math.atan2(dyA, dxA), clamp(safeDt * 8, 0, 1));
      }
      const breathe = Math.sin((timeSec || 0) * 3.6 + m.phase);
      m.stemScaleX = 1 + breathe * 0.035;
      m.stemScaleY = 1 - breathe * 0.04;
      m.capScaleX = 1 - breathe * 0.025;
      m.capScaleY = 1 + breathe * 0.025;
      m.capTilt = Math.sin((timeSec || 0) * 2.1 + m.phase) * 0.04;
      m.leanX = Math.cos(m.facing) * 1.2 * sc;
      m.leanY = Math.sin(m.facing) * 0.6 * sc;
      m.eyeSquint = 0;

      // Si l'alien s'approche alors qu'il est au repos, démarre le saut plus vite
      if (hasAggro && m.stateT > 0.14) {
        m.stateDur = Math.min(m.stateDur, 0.22);
      }
      if (m.stateT >= m.stateDur) {
        chooseNextHopTarget(m, alien, nearEdge);
        m.state = "crouch";
        m.stateT = 0;
        m.stateDur = m.mode === "chase" ? 0.21 : 0.26;
      }
    } else if (m.state === "crouch") {
      // Pied strictement verrouillé au sol à (footX, footY, z = 0)
      m.z = 0;
      m.x = m.takeoffX;
      m.y = m.takeoffY;
      m.footX = m.takeoffX;
      m.footY = m.takeoffY;
      const p = clamp(m.stateT / m.stateDur, 0, 1);
      const e = smoothstep(0, 1, p);
      m.stemScaleY = lerp(1.0, 0.54, e);
      m.stemScaleX = lerp(1.0, 1.34, e);
      m.capScaleY = lerp(1.0, 0.84, e);
      m.capScaleX = lerp(1.0, 1.15, e);
      m.leanX = m.hopDirX * 3.8 * sc * e;
      m.leanY = m.hopDirY * 2.2 * sc * e;
      m.capTilt = m.hopDirX * 0.14 * e;
      m.eyeSquint = e * 0.72;

      if (p >= 1) {
        m.state = "launch";
        m.stateT = 0;
        m.stateDur = 0.095;
      }
    } else if (m.state === "launch") {
      // Pied toujours collé au point d'appui au sol pendant l'extension d'impulsion !
      m.z = 0;
      m.x = m.takeoffX;
      m.y = m.takeoffY;
      m.footX = m.takeoffX;
      m.footY = m.takeoffY;
      const p = clamp(m.stateT / m.stateDur, 0, 1);
      const e = p * (2 - p);
      m.stemScaleY = lerp(0.54, 1.40, e);
      m.stemScaleX = lerp(1.34, 0.72, e);
      m.capScaleY = lerp(0.84, 1.14, e);
      m.capScaleX = lerp(1.15, 0.88, e);
      m.leanX = m.hopDirX * lerp(3.8, 8.5, e) * sc;
      m.leanY = m.hopDirY * lerp(2.2, 4.5, e) * sc;
      m.capTilt = m.hopDirX * lerp(0.14, 0.22, e);
      m.eyeSquint = lerp(0.72, 0.1, e);

      if (p >= 1) {
        spawnGroundRing(m.takeoffX, m.takeoffY, 4 * sc, 20 * sc, m.palette.spot, 0.26);
        spawnSporeBurst(m.takeoffX, m.takeoffY, 1, m.palette.moss, 4, sc * 0.65, 0.65);
        m.state = "air";
        m.stateT = 0;
        m.stateDur = clamp(0.42 + (m.hopDist / Math.max(40, m.speed * sc)) * 0.12, 0.42, 0.56);
      }
    } else if (m.state === "air") {
      const p = clamp(m.stateT / m.stateDur, 0, 1);
      // Trajectoire horizontale et arc parabolique pur
      m.x = lerp(m.takeoffX, m.landX, p);
      m.y = lerp(m.takeoffY, m.landY, p);
      m.footX = m.x;
      m.footY = m.y;
      m.z = 4 * m.jumpHeight * p * (1 - p);

      // Étirement au décollage -> détente en apogée -> pied tendu vers le bas avant réception
      if (p < 0.45) {
        const u = p / 0.45;
        m.stemScaleY = lerp(1.36, 1.06, u);
        m.stemScaleX = lerp(0.76, 0.96, u);
        m.capScaleY = lerp(1.12, 1.02, u);
        m.capScaleX = lerp(0.90, 0.98, u);
      } else {
        const u = (p - 0.45) / 0.55;
        m.stemScaleY = lerp(1.06, 1.24, u);
        m.stemScaleX = lerp(0.96, 0.84, u);
        m.capScaleY = lerp(1.02, 1.08, u);
        m.capScaleX = lerp(0.98, 0.94, u);
      }
      const arcSlope = (1 - 2 * p);
      m.leanX = m.hopDirX * (6.0 * arcSlope) * sc;
      m.leanY = m.hopDirY * (3.0 * arcSlope) * sc;
      m.capTilt = m.hopDirX * (0.20 * arcSlope);
      m.eyeSquint = -0.25; // Yeux grands ouverts en plein vol

      if (m.mode === "chase" && m.z < 18 * sc) {
        tryMeleeImpact(m, env);
      }

      if (p >= 1) {
        m.x = m.landX;
        m.y = m.landY;
        m.footX = m.landX;
        m.footY = m.landY;
        m.z = 0;
        spawnGroundRing(m.landX, m.landY, 5 * sc, 26 * sc, m.palette.spot, 0.30);
        spawnSporeBurst(m.landX, m.landY, 1, m.palette.spot, 5, sc * 0.75, 0.85);
        if (m.mode === "chase") {
          tryMeleeImpact(m, env);
        }
        m.state = "land";
        m.stateT = 0;
        m.stateDur = 0.26;
      }
    } else if (m.state === "land") {
      // Semelle strictement posée à z = 0 pendant l'écrasement & le rebond élastique du chapeau
      m.z = 0;
      m.x = m.landX;
      m.y = m.landY;
      m.footX = m.landX;
      m.footY = m.landY;
      const p = clamp(m.stateT / m.stateDur, 0, 1);
      // Courbe d'amorti : 1.0 -> 0.56 (impact) -> 1.07 (rebond) -> 1.0
      let sy;
      if (p < 0.28) {
        sy = lerp(1.0, 0.56, smoothstep(0, 1, p / 0.28));
      } else if (p < 0.72) {
        sy = lerp(0.56, 1.07, smoothstep(0, 1, (p - 0.28) / 0.44));
      } else {
        sy = lerp(1.07, 1.0, smoothstep(0, 1, (p - 0.72) / 0.28));
      }
      m.stemScaleY = sy;
      m.stemScaleX = clamp(1 / Math.sqrt(sy), 0.76, 1.36);
      m.capScaleY = lerp(0.86, 1.0, smoothstep(0, 1, p));
      m.capScaleX = lerp(1.16, 1.0, smoothstep(0, 1, p));
      m.leanX = m.hopDirX * (1 - p) * 2.4 * sc;
      m.leanY = m.hopDirY * (1 - p) * 1.2 * sc;
      m.capTilt = m.hopDirX * -0.10 * (1 - p);
      m.eyeSquint = (1 - p) * 0.45;

      if (p >= 1) {
        m.state = "idle";
        m.stateT = 0;
        m.stateDur = hasAggro ? (0.12 + Math.random() * 0.14) : (0.45 + Math.random() * 0.95);
        m.stemScaleX = 1;
        m.stemScaleY = 1;
        m.capScaleX = 1;
        m.capScaleY = 1;
        m.capTilt = 0;
        m.leanX = 0;
        m.leanY = 0;
        m.eyeSquint = 0;
      }
    }
  }

  function updateEffects(dt) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const g = 290;
    for (let i = sporeBursts.length - 1; i >= 0; i--) {
      const s = sporeBursts[i];
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.vz -= g * safeDt;
      s.z = Math.max(0, s.z + s.vz * safeDt);
      const damp = Math.exp(-3.4 * safeDt);
      s.vx *= damp;
      s.vy *= damp;
      s.life -= safeDt;
      if (s.life <= 0) sporeBursts.splice(i, 1);
    }
    for (let i = groundRings.length - 1; i >= 0; i--) {
      const r = groundRings[i];
      r.life -= safeDt;
      if (r.life <= 0) groundRings.splice(i, 1);
    }
  }

  // Dessine le champignon avec sa semelle de pied ancrée exactement à (footScreenX, footScreenY)
  // et le sommet du pied à (topScreenX, topScreenY).
  // Optimisé mobile : 0 ctx.clip(), chapeau pré-rendu en cache sprite, couleurs pré-calculées.
  function renderMushroomBody(ctx, m, footScreenX, footScreenY, topScreenX, topScreenY, sc, timeSec, env) {
    const pal = m.palette;
    const flash = m.hitFlash > 0.06 ? m.hitFlash * 0.78 : 0;
    const css = flash > 0 ? null : getPaletteCss(pal);
    const mixWhite = (col) => (flash > 0 ? mixRGB(col, [255, 255, 255], flash) : col);

    const stemBaseCss = css ? css.stemBase : rgbStr(mixWhite(pal.stemBase));
    const stemLightCss = css ? css.stemLight : rgbStr(mixWhite(pal.stemLight), 0.85);
    const stemLightCollarCss = css ? css.stemLightCollar : rgbStr(mixWhite(pal.stemLight), 0.92);
    const stemShadowCss = css ? css.stemShadow : rgbStr(mixWhite(pal.stemShadow), 0.72);
    const stemShadowLineCss = css ? css.stemShadowLine : rgbStr(mixWhite(pal.stemShadow), 0.58);
    const stemShadowCollarCss = css ? css.stemShadowCollar : rgbStr(mixWhite(pal.stemShadow), 0.85);
    const stemTopShadowCss = css ? css.stemTopShadow : rgbStr(shadeRGB(mixWhite(pal.stemShadow), -0.22), 0.45);
    const capBaseCss = css ? css.capBase : rgbStr(mixWhite(pal.capBase));
    const mossCss = css ? css.moss : rgbStr(mixWhite(pal.moss), 0.92);
    const mossSolidCss = css ? css.mossSolid : rgbStr(mixWhite(pal.moss), 0.95);
    const eyeGlowCss = css ? css.eyeGlow : rgbStr(pal.eyeGlow, 0.96);

    const ink = "#181126";
    const invBaseScale = 1 / (m.scale || 1);
    const stemHalfW = Math.max(3, m.stemW * 0.5 * m.stemScaleX * (sc * invBaseScale));
    const baseBulgeW = stemHalfW * 1.48;
    const neckHalfW = stemHalfW * 0.78;
    const midX = (footScreenX + topScreenX) * 0.5 - m.leanX * 0.25 * (sc * invBaseScale);
    const midY = (footScreenY + topScreenY) * 0.5;

    // 1. Base moussue / volva au contact du sol (ancrage ferme à footScreenX, footScreenY)
    ctx.save();
    ctx.strokeStyle = ink;
    for (const cl of m.baseClumps) {
      const cx = footScreenX + cl.side * baseBulgeW * 0.85;
      const cy = footScreenY + 0.5 * sc;
      if (cl.isMiniCap) {
        ctx.fillStyle = stemBaseCss;
        ctx.lineWidth = Math.max(0.8, 1.1 * sc);
        ctx.beginPath();
        ctx.rect(cx - 1.6 * sc, cy - 4.2 * sc, 3.2 * sc, 4.4 * sc);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = capBaseCss;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 4.5 * sc, 4.0 * sc, 2.5 * sc, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = mossCss;
        ctx.lineWidth = Math.max(0.8, 1.0 * sc);
        ctx.beginPath();
        ctx.ellipse(cx, cy - cl.h * 0.25 * sc, cl.w * sc, cl.h * 0.55 * sc, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 2. Pied modelé en Bézier (sans ctx.clip() : ombres et reflets inscrits dans le volume du pied)
    const soleY = footScreenY + 0.8 * sc;
    const ctrlLowY = footScreenY - (footScreenY - topScreenY) * 0.22;
    ctx.beginPath();
    ctx.moveTo(footScreenX - baseBulgeW, soleY);
    ctx.quadraticCurveTo(footScreenX, soleY + 3.2 * sc, footScreenX + baseBulgeW, soleY);
    ctx.bezierCurveTo(
      footScreenX + baseBulgeW * 1.05, ctrlLowY,
      midX + stemHalfW * 0.95, midY,
      topScreenX + neckHalfW, topScreenY
    );
    ctx.lineTo(topScreenX - neckHalfW, topScreenY);
    ctx.bezierCurveTo(
      midX - stemHalfW * 0.95, midY,
      footScreenX - baseBulgeW * 1.05, ctrlLowY,
      footScreenX - baseBulgeW, soleY
    );
    ctx.closePath();
    ctx.fillStyle = stemBaseCss;
    ctx.fill();

    // Ombre volumique côté droit du pied (épouse le bord droit du pied, 0 clip)
    ctx.fillStyle = stemShadowCss;
    ctx.beginPath();
    ctx.moveTo(footScreenX + baseBulgeW * 0.14, soleY + 1.2 * sc);
    ctx.quadraticCurveTo(footScreenX + baseBulgeW * 0.62, soleY + 1.6 * sc, footScreenX + baseBulgeW * 0.98, soleY);
    ctx.bezierCurveTo(
      footScreenX + baseBulgeW * 1.02, ctrlLowY,
      midX + stemHalfW * 0.92, midY,
      topScreenX + neckHalfW * 0.96, topScreenY
    );
    ctx.lineTo(topScreenX + neckHalfW * 0.08, topScreenY);
    ctx.quadraticCurveTo(midX + stemHalfW * 0.24, midY, footScreenX + baseBulgeW * 0.14, soleY + 1.2 * sc);
    ctx.closePath();
    ctx.fill();

    // Reflet clair côté gauche
    ctx.fillStyle = stemLightCss;
    ctx.beginPath();
    ctx.moveTo(footScreenX - baseBulgeW * 0.72, soleY);
    ctx.quadraticCurveTo(midX - stemHalfW * 0.62, midY, topScreenX - neckHalfW * 0.58, topScreenY);
    ctx.lineTo(topScreenX - neckHalfW * 0.22, topScreenY);
    ctx.quadraticCurveTo(midX - stemHalfW * 0.25, midY, footScreenX - baseBulgeW * 0.34, soleY);
    ctx.closePath();
    ctx.fill();

    // Ombre portée du chapeau sur le haut du pied
    ctx.fillStyle = stemTopShadowCss;
    ctx.beginPath();
    ctx.ellipse(topScreenX, topScreenY + 2.5 * sc, neckHalfW * 1.05, 4.2 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stries fibreuses longitudinales groupées en 1 seul stroke
    ctx.strokeStyle = stemShadowLineCss;
    ctx.lineWidth = Math.max(0.7, 1.0 * sc);
    ctx.beginPath();
    for (const frac of [-0.36, 0.02, 0.38]) {
      ctx.moveTo(footScreenX + baseBulgeW * frac, soleY - 1.5 * sc);
      ctx.quadraticCurveTo(
        midX + stemHalfW * frac * 0.9, midY,
        topScreenX + neckHalfW * frac * 0.85, topScreenY + 2 * sc
      );
    }
    ctx.stroke();

    // Collerette / anneau texturé sous les lamelles
    ctx.fillStyle = stemLightCollarCss;
    ctx.strokeStyle = stemShadowCollarCss;
    ctx.lineWidth = Math.max(0.8, 1.1 * sc);
    ctx.beginPath();
    ctx.ellipse(topScreenX, topScreenY + 4.5 * sc, neckHalfW * 1.12, 2.6 * sc, m.capTilt * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Contour encre du pied
    ctx.beginPath();
    ctx.moveTo(footScreenX - baseBulgeW, soleY);
    ctx.quadraticCurveTo(footScreenX, soleY + 3.2 * sc, footScreenX + baseBulgeW, soleY);
    ctx.bezierCurveTo(
      footScreenX + baseBulgeW * 1.05, ctrlLowY,
      midX + stemHalfW * 0.95, midY,
      topScreenX + neckHalfW, topScreenY
    );
    ctx.lineTo(topScreenX - neckHalfW, topScreenY);
    ctx.bezierCurveTo(
      midX - stemHalfW * 0.95, midY,
      footScreenX - baseBulgeW * 1.05, ctrlLowY,
      footScreenX - baseBulgeW, soleY
    );
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, 1.8 * sc);
    ctx.lineJoin = "round";
    ctx.stroke();

    // Petits crampons/racines devant la semelle
    ctx.fillStyle = mossSolidCss;
    ctx.beginPath();
    ctx.ellipse(footScreenX - baseBulgeW * 0.55, soleY - 0.3 * sc, 2.6 * sc, 1.4 * sc, -0.2, 0, Math.PI * 2);
    ctx.ellipse(footScreenX + baseBulgeW * 0.58, soleY - 0.2 * sc, 2.3 * sc, 1.3 * sc, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // 3. Chapeau pré-rendu en sprite mis en cache (1 drawImage au lieu de 2 ctx.clip() + ~45 appels)
    const capRx = m.capRx * m.capScaleX * (sc * invBaseScale);
    const capRy = m.capRy * m.capScaleY * (sc * invBaseScale);

    ctx.translate(topScreenX, topScreenY);
    if (m.capTilt) ctx.rotate(m.capTilt);

    const capSprite = getCapSprite(pal, m.hitFlash || 0);
    if (capSprite) {
      const sx = capRx / capSprite.refRx;
      const sy = capRy / capSprite.refRy;
      ctx.drawImage(
        capSprite.canvas,
        -capSprite.pivotX * sx,
        -capSprite.pivotY * sy,
        capSprite.logicalW * sx,
        capSprite.logicalH * sy
      );
    }

    // 4. Yeux expressifs sous l'ombre du rebord (orientés vers la cible / le saut)
    const alien = env && env.alien;
    const lookAng = (m.mode === "chase" && alien)
      ? Math.atan2(alien.y - m.y, alien.x - m.x)
      : m.facing;
    const lookDx = Math.cos(lookAng);
    const lookDy = Math.sin(lookAng);
    const blinkScale = m.isBlinking ? Math.max(0.12, Math.abs(Math.cos(m.blinkT * Math.PI))) : 1;
    const squintScale = clamp(1 - m.eyeSquint * 0.62, 0.34, 1.24) * blinkScale;

    const faceCenterX = lookDx * 3.4 * sc;
    const faceCenterY = 6.2 * sc;
    const eyeSep = 4.6 * sc;
    const eyeR = 2.8 * sc;
    const eyeRy = eyeR * squintScale;

    // Orbites ombrées (batchées en 1 fill)
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(faceCenterX - eyeSep, faceCenterY, eyeR * 1.25, eyeRy * 1.25, 0, 0, Math.PI * 2);
    ctx.moveTo(faceCenterX + eyeSep + eyeR * 1.25, faceCenterY);
    ctx.ellipse(faceCenterX + eyeSep, faceCenterY, eyeR * 1.25, eyeRy * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclères lumineuses (batchées en 1 fill)
    ctx.fillStyle = m.mode === "chase" ? eyeGlowCss : "#f6fffc";
    ctx.beginPath();
    ctx.ellipse(faceCenterX - eyeSep, faceCenterY, eyeR, eyeRy, 0, 0, Math.PI * 2);
    ctx.moveTo(faceCenterX + eyeSep + eyeR, faceCenterY);
    ctx.ellipse(faceCenterX + eyeSep, faceCenterY, eyeR, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupilles (batchées en 1 fill)
    const pupOx = lookDx * eyeR * 0.28;
    const pupOy = lookDy * eyeRy * 0.22;
    ctx.fillStyle = "#170d24";
    ctx.beginPath();
    ctx.ellipse(faceCenterX - eyeSep + pupOx, faceCenterY + pupOy, eyeR * 0.54, eyeRy * 0.54, 0, 0, Math.PI * 2);
    ctx.moveTo(faceCenterX + eyeSep + pupOx + eyeR * 0.54, faceCenterY + pupOy);
    ctx.ellipse(faceCenterX + eyeSep + pupOx, faceCenterY + pupOy, eyeR * 0.54, eyeRy * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Reflets (batchés en 1 fill)
    const refOx = -eyeR * 0.24;
    const refOy = -eyeRy * 0.26;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(faceCenterX - eyeSep + refOx, faceCenterY + refOy, eyeR * 0.26, eyeRy * 0.26, 0, 0, Math.PI * 2);
    ctx.moveTo(faceCenterX + eyeSep + refOx + eyeR * 0.26, faceCenterY + refOy);
    ctx.ellipse(faceCenterX + eyeSep + refOx, faceCenterY + refOy, eyeR * 0.26, eyeRy * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHpBar(ctx, cx, topY, m, sc) {
    if (m.hp >= m.maxHp) return;
    const bw = 28 * sc;
    const bh = Math.max(2.5, 4 * sc);
    const bx = cx - bw * 0.5;
    const by = topY - m.capRy * 1.65 - 10 * sc;
    const ratio = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = "rgba(8, 12, 16, 0.78)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = ratio < 0.4 ? "#ff6b7a" : "#73fad1";
    ctx.fillRect(bx, by, bw * ratio, bh);
  }

  function drawOne(ctx, m, timeSec, env) {
    const sc = m.scale || 1;
    // Ombre strictement au sol à (m.x, m.y)
    const shScale = clamp(1 - m.z * 0.007, 0.42, 1.0);
    const shAlpha = clamp(0.36 * (1 - m.z * 0.006), 0.12, 0.36);
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 18, ${shAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 1.5 * sc, m.capRx * 0.88 * shScale, m.capRx * 0.40 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Semelle du pied : quand z === 0 (idle, crouch, launch, land), footScreenY === m.footY === m.y !
    const footScreenX = m.z > 0 ? m.x : m.footX;
    const footScreenY = (m.z > 0 ? m.y : m.footY) - m.z * 0.85;
    const stemLen = m.stemH * m.stemScaleY;
    const topScreenX = footScreenX + m.leanX;
    const topScreenY = footScreenY - stemLen + m.leanY * 0.35;

    renderMushroomBody(ctx, m, footScreenX, footScreenY, topScreenX, topScreenY, sc, timeSec, env);
    drawHpBar(ctx, topScreenX, topScreenY, m, sc);
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec, env) {
    const actualEnv = (env && typeof env === "object") ? env : (timeSec && typeof timeSec === "object" ? timeSec : null);
    const actualTime = typeof timeSec === "number" ? timeSec : (actualEnv ? actualEnv.timeSec || 0 : 0);
    const sc = m.scale || 1;

    // 1. Ombre au sol projetée à z = 0
    const groundPt = projectPoint(m.x, m.y, 0);
    const gsc = groundPt.scale;
    const shScale = clamp(1 - m.z * 0.007, 0.42, 1.0);
    const shAlpha = clamp(0.36 * (1 - m.z * 0.006), 0.12, 0.36);
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 18, ${shAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      groundPt.x,
      groundPt.y + 1.5 * sc * gsc,
      m.capRx * 0.88 * shScale * gsc,
      m.capRx * 0.40 * shScale * gsc * (1 - 0.22 * eased),
      0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 2. Semelle du pied projetée en 2.5D : à z = 0 quand au sol (aucun flottement !)
    const fxWorld = m.z > 0 ? m.x : m.footX;
    const fyWorld = m.z > 0 ? m.y : m.footY;
    const footPt = projectPoint(fxWorld, fyWorld, m.z);
    const stemLen = m.stemH * m.stemScaleY;
    const topPt = projectPoint(fxWorld + m.leanX, fyWorld + m.leanY * 0.35, m.z + stemLen);
    const effSc = sc * footPt.scale;

    renderMushroomBody(ctx, m, footPt.x, footPt.y, topPt.x, topPt.y, effSc, actualTime, actualEnv);
    drawHpBar(ctx, topPt.x, topPt.y, m, effSc);
  }

  function drawEffects(ctx, env) {
    const bounds = U.getViewBounds ? U.getViewBounds(env, 140) : null;
    for (const r of groundRings) {
      if (bounds && U.isPointVisible && !U.isPointVisible(r.x, r.y, bounds, r.rEnd + 8)) continue;
      const p = 1 - clamp(r.life / r.maxLife, 0, 1);
      const rad = lerp(r.rStart, r.rEnd, smoothstep(0, 1, p));
      ctx.strokeStyle = rgbStr(r.col, (1 - p) * 0.62);
      ctx.lineWidth = Math.max(1.0, 2.2 * (1 - p * 0.5));
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const s of sporeBursts) {
      if (bounds && U.isPointVisible && !U.isPointVisible(s.x, s.y, bounds, s.r * 2 + 12)) continue;
      const a = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = rgbStr(s.col, a * 0.88);
      ctx.beginPath();
      ctx.arc(s.x, s.y - s.z * 0.85, s.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function collect25DEffects(push, bounds) {
    for (const r of groundRings) {
      if (bounds && U.isPointVisible && !U.isPointVisible(r.x, r.y, bounds, (r.rEnd || 28) + 8)) continue;
      push(r.y - 1, (ctx, projectPoint) => {
        const pt = projectPoint(r.x, r.y, 0);
        const p = 1 - clamp(r.life / r.maxLife, 0, 1);
        const rad = lerp(r.rStart, r.rEnd, smoothstep(0, 1, p)) * pt.scale;
        ctx.strokeStyle = rgbStr(r.col, (1 - p) * 0.62);
        ctx.lineWidth = Math.max(1.0, 2.2 * (1 - p * 0.5) * pt.scale);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, rad, rad * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }, r.x);
    }
    for (const s of sporeBursts) {
      if (bounds && U.isPointVisible && !U.isPointVisible(s.x, s.y, bounds, (s.r || 10) + 12)) continue;
      push(s.y, (ctx, projectPoint) => {
        const pt = projectPoint(s.x, s.y, s.z);
        const a = clamp(s.life / s.maxLife, 0, 1);
        ctx.fillStyle = rgbStr(s.col, a * 0.88);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, s.r * (0.45 + 0.55 * a) * pt.scale, 0, Math.PI * 2);
        ctx.fill();
      }, s.x);
    }
  }

  A["champignon_sauteur"] = {
    id: "champignon_sauteur",
    name: "Champignon Sauteur",
    reset,
    create: createHopper,
    updateOne,
    updateEffects,
    drawOne,
    drawEffects,
    draw25D,
    collect25DEffects,
    applyDamageToOne,
  };
})();
