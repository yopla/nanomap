// Effets de terre apocalyptique pour le biome Lave Volcanique (config/biomes/dinodumb/dinodumb_apocalypse.js)
(function () {
  const D = (window.DinoDumbBiome = window.DinoDumbBiome || {});
  const TAU = Math.PI * 2;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  const reducedMotionQuery = (typeof window !== "undefined" && typeof window.matchMedia === "function")
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isBatterySaver() {
    try {
      return Boolean(document.body && document.body.classList.contains("battery-saver"));
    } catch (_e) {
      return false;
    }
  }

  function createVolcanoApocalypseSystem() {
    // Pools d'événements telluriques & volcaniques en espace monde
    const rifts = [];
    const magmaVents = [];
    const geysers = [];
    const bombs = [];
    const craters = [];
    const shockwaves = [];
    const worldParticles = [];

    // Particules d'ambiance en espace écran (cendres & braises volcaniques)
    const screenEmbers = [];
    let screenEmbersW = 0;
    let screenEmbersH = 0;

    // Timers de déclenchement
    let riftTimer = 0.9;
    let ventTimer = 1.4;
    let geyserTimer = 2.6;
    let bombTimer = 1.1;
    let quakeTimer = 4.8;

    // État atmosphérique global
    let flashAlpha = 0;
    let flashColor = "255, 136, 56";
    let shakeIntensity = 0;
    let shakePhase = 0;
    let lastFocusX = 0;
    let lastFocusY = 0;
    let hasFocus = false;

    function reset() {
      rifts.length = 0;
      magmaVents.length = 0;
      geysers.length = 0;
      bombs.length = 0;
      craters.length = 0;
      shockwaves.length = 0;
      worldParticles.length = 0;
      screenEmbers.length = 0;
      screenEmbersW = 0;
      screenEmbersH = 0;
      riftTimer = 0.9;
      ventTimer = 1.4;
      geyserTimer = 2.6;
      bombTimer = 1.1;
      quakeTimer = 4.8;
      flashAlpha = 0;
      shakeIntensity = 0;
      shakePhase = 0;
      hasFocus = false;
    }

    function getViewportInfo(env) {
      const cam = env && env.cam ? env.cam : { x: 0, y: 0, angle: 0 };
      const zoom = Math.max(0.25, Number(env && env.currentZoom) || 1);
      const viewW = Math.max(320, Number(env && env.viewW) || 1024);
      const viewH = Math.max(240, Number(env && env.viewH) || 720);
      const isPiloting = Boolean(
        (env && env.ship && env.ship.isPiloting)
        || (typeof document !== "undefined" && document.body && document.body.classList.contains("ship-pilot-active"))
      );
      const vx = isPiloting ? Number(env.ship?.vx || 0) : Number(env.alien?.vx || 0);
      const vy = isPiloting ? Number(env.ship?.vy || 0) : Number(env.alien?.vy || 0);
      const halfW = (viewW * 0.5) / zoom;
      const halfH = (viewH * 0.5) / zoom;
      const landingClear = Number(env && env.LANDING_CLEAR_RADIUS) || 140;
      return { camX: cam.x, camY: cam.y, zoom, viewW, viewH, halfW, halfH, isPiloting, vx, vy, landingClear };
    }

    function pickTargetPoint(vp, opts = {}) {
      const leadSec = vp.isPiloting ? (opts.leadSec ?? 0.5) : 0.16;
      const leadX = clamp(vp.vx * leadSec, -vp.halfW * 0.6, vp.halfW * 0.6);
      const leadY = clamp(vp.vy * leadSec, -vp.halfH * 0.6, vp.halfH * 0.6);
      const spanX = vp.halfW * (opts.spanScale ?? 0.92);
      const spanY = vp.halfH * (opts.spanScale ?? 0.92);
      const minCenterDist = opts.minCenterDist ?? (vp.isPiloting ? 90 : 72);
      const avoidPad = opts.avoidPad !== false;

      for (let tries = 0; tries < 8; tries++) {
        const x = vp.camX + leadX + randRange(-spanX, spanX);
        const y = vp.camY + leadY + randRange(-spanY, spanY);
        if (Math.hypot(x - vp.camX, y - vp.camY) < minCenterDist) continue;
        if (avoidPad && Math.hypot(x, y) < vp.landingClear * 0.75) continue;
        return { x, y };
      }
      const a = Math.random() * TAU;
      const d = minCenterDist + randRange(45, Math.min(spanX, spanY) * 0.65);
      return { x: vp.camX + Math.cos(a) * d, y: vp.camY + Math.sin(a) * d };
    }

    function addShake(amount) {
      if (isReducedMotion()) return;
      shakeIntensity = Math.min(13, Math.max(shakeIntensity, amount));
    }

    function addFlash(alpha, rgbStr) {
      if (isReducedMotion()) {
        flashAlpha = Math.max(flashAlpha, alpha * 0.22);
      } else {
        flashAlpha = Math.min(0.38, Math.max(flashAlpha, alpha));
      }
      if (rgbStr) flashColor = rgbStr;
    }

    function pushWorldParticle(p, maxCap) {
      if (worldParticles.length >= maxCap) {
        worldParticles.shift();
      }
      worldParticles.push(p);
    }

    function spawnExplosionBurst(x, y, radius, saver) {
      const maxCap = saver ? 65 : 145;
      const count = saver ? 12 : 24;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const spd = randRange(radius * 1.0, radius * 3.9);
        const isSmoke = i >= count * 0.56;
        pushWorldParticle({
          x: x + Math.cos(a) * randRange(0, radius * 0.28),
          y: y + Math.sin(a) * randRange(0, radius * 0.28),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (isSmoke ? randRange(18, 52) : randRange(14, 48)),
          size: isSmoke ? randRange(12, 26) : randRange(3, 8.5),
          age: 0,
          life: isSmoke ? randRange(1.2, 2.5) : randRange(0.55, 1.35),
          kind: isSmoke ? "smoke" : (Math.random() < 0.38 ? "debris" : "fire"),
          drag: isSmoke ? 0.92 : 0.94,
          rot: Math.random() * TAU,
          vrot: randRange(-6.5, 6.5),
        }, maxCap);
      }
    }

    // 1. Faille tectonique de lave qui fend la terre
    function spawnRift(vp, saver) {
      const maxRifts = saver ? 4 : 8;
      if (rifts.length >= maxRifts) rifts.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.92, leadSec: 0.45, minCenterDist: 65 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.45) : 1;
      const segs = saver ? 6 : 10;
      const segLen = randRange(24, 40) * scaleBoost;
      let dir = Math.random() * TAU;
      const points = [];
      let cx = pt.x - Math.cos(dir) * segLen * segs * 0.5;
      let cy = pt.y - Math.sin(dir) * segLen * segs * 0.5;
      points.push({ x: cx, y: cy });

      const branches = [];
      for (let i = 1; i <= segs; i++) {
        dir += randRange(-0.58, 0.58);
        cx += Math.cos(dir) * segLen;
        cy += Math.sin(dir) * segLen;
        points.push({ x: cx, y: cy });
        if (i >= 2 && i <= segs - 2 && Math.random() < 0.52) {
          const bDir = dir + (Math.random() < 0.5 ? 1 : -1) * randRange(0.52, 1.18);
          const bPts = [{ x: cx, y: cy }];
          let bx = cx;
          let by = cy;
          const bSegs = 2 + (Math.random() < 0.5 ? 1 : 0);
          for (let j = 0; j < bSegs; j++) {
            const ba = bDir + randRange(-0.38, 0.38);
            bx += Math.cos(ba) * segLen * 0.66;
            by += Math.sin(ba) * segLen * 0.66;
            bPts.push({ x: bx, y: by });
          }
          branches.push(bPts);
        }
      }

      rifts.push({
        x: pt.x,
        y: pt.y,
        points,
        branches,
        width: randRange(7, 13.5) * scaleBoost,
        age: 0,
        openDur: 1.05,
        life: randRange(16, 24),
        emberTimer: 0.14,
      });

      shockwaves.push({
        x: pt.x,
        y: pt.y,
        r: 14,
        maxR: 120 * scaleBoost,
        age: 0,
        life: 0.85,
        color: "255, 102, 34",
        lineWidth: 2.8,
      });
      const dist = Math.hypot(pt.x - vp.camX, pt.y - vp.camY);
      const prox = clamp(1 - dist / Math.max(vp.halfW * 1.4, 700), 0.15, 1);
      addShake(3.6 * prox);
    }

    // 2. Poche de croûte fracturée & magma bouillonnant
    function spawnMagmaVent(vp, saver) {
      const maxVents = saver ? 4 : 8;
      if (magmaVents.length >= maxVents) magmaVents.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.9, leadSec: 0.4, minCenterDist: 65 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.4) : 1;
      const radius = randRange(30, 56) * scaleBoost;
      const crackCount = saver ? 4 : 7;
      const cracks = [];
      for (let i = 0; i < crackCount; i++) {
        const a = (i / crackCount) * TAU + randRange(-0.32, 0.32);
        cracks.push({
          a,
          midA: a + randRange(-0.24, 0.24),
          len: radius * randRange(1.05, 1.65),
        });
      }
      magmaVents.push({
        x: pt.x,
        y: pt.y,
        radius,
        cracks,
        bubbles: [],
        bubbleTimer: 0.2,
        age: 0,
        life: randRange(13, 20),
        phase: Math.random() * TAU,
      });
    }

    // 3. Geyser de magma / colonne de feu tellurique
    function spawnGeyser(vp, saver) {
      const maxGeysers = saver ? 2 : 4;
      if (geysers.length >= maxGeysers) geysers.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.88, leadSec: 0.4, minCenterDist: 85 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.45) : 1;
      geysers.push({
        x: pt.x,
        y: pt.y,
        age: 0,
        warnDur: 0.9,
        eruptDur: 2.35,
        fadeDur: 1.0,
        radius: randRange(24, 40) * scaleBoost,
        height: randRange(150, 235) * scaleBoost,
        sparkTimer: 0.08,
        erupted: false,
      });
    }

    // 4. Bombe volcanique / météore en chute + cratère fumant
    function spawnBomb(vp, saver) {
      const maxBombs = saver ? 3 : 6;
      if (bombs.length >= maxBombs) return;
      const pt = pickTargetPoint(vp, { spanScale: 0.94, leadSec: 0.55, minCenterDist: 75 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.5) : 1;
      const radius = randRange(30, 56) * scaleBoost;
      const fallDur = randRange(0.85, 1.3);
      const angle = randRange(-Math.PI * 0.74, -Math.PI * 0.52);
      const dist = randRange(480, 720) * scaleBoost;
      bombs.push({
        tx: pt.x,
        ty: pt.y,
        sx: pt.x + Math.cos(angle) * dist,
        sy: pt.y + Math.sin(angle) * dist,
        age: 0,
        dur: fallDur,
        radius,
        impacted: false,
        flashAge: 0,
      });
    }

    function spawnCrater(x, y, radius, saver) {
      const maxCraters = saver ? 8 : 15;
      if (craters.length >= maxCraters) craters.shift();
      const crackCount = saver ? 4 : 6;
      const cracks = [];
      for (let i = 0; i < crackCount; i++) {
        const baseA = (i / crackCount) * TAU + randRange(-0.35, 0.35);
        cracks.push({
          a: baseA,
          midA: baseA + randRange(-0.24, 0.24),
          len: radius * randRange(0.95, 1.7),
        });
      }
      craters.push({
        x,
        y,
        radius,
        age: 0,
        life: randRange(18, 26),
        cracks,
        smokeTimer: 0.14,
      });
    }

    function ensureScreenEmbers(viewW, viewH, saver) {
      const targetCount = isReducedMotion() ? 14 : (saver ? 26 : 56);
      if (screenEmbers.length === targetCount && Math.abs(viewW - screenEmbersW) < 40 && Math.abs(viewH - screenEmbersH) < 40) {
        return;
      }
      screenEmbersW = viewW;
      screenEmbersH = viewH;
      while (screenEmbers.length < targetCount) {
        const isAsh = Math.random() < 0.46;
        screenEmbers.push({
          x: Math.random() * viewW,
          y: Math.random() * viewH,
          vx: randRange(-30, -8),
          vy: isAsh ? randRange(16, 44) : randRange(-44, -14),
          size: isAsh ? randRange(1.8, 3.8) : randRange(1.4, 3.2),
          alpha: isAsh ? randRange(0.24, 0.5) : randRange(0.48, 0.92),
          phase: Math.random() * TAU,
          isAsh,
        });
      }
      if (screenEmbers.length > targetCount) {
        screenEmbers.length = targetCount;
      }
    }

    function update(dt, timeSec, env) {
      const stepDt = clamp(Number(dt) || 0.016, 0, 0.08);
      if (stepDt <= 0) return;
      const vp = getViewportInfo(env);
      const saver = isBatterySaver();

      // Purge si la caméra saute brusquement très loin
      if (hasFocus) {
        const jumpDist = Math.hypot(vp.camX - lastFocusX, vp.camY - lastFocusY);
        if (jumpDist > Math.max(vp.halfW, vp.halfH) * 5) {
          rifts.length = 0;
          magmaVents.length = 0;
          geysers.length = 0;
          bombs.length = 0;
          craters.length = 0;
          shockwaves.length = 0;
          worldParticles.length = 0;
        }
      }
      lastFocusX = vp.camX;
      lastFocusY = vp.camY;
      hasFocus = true;

      const pace = vp.isPiloting ? 1.28 : 1.0;
      const saverFactor = saver ? 0.62 : 1.0;
      const rate = stepDt * pace * saverFactor;

      riftTimer -= rate;
      if (riftTimer <= 0) {
        spawnRift(vp, saver);
        riftTimer = randRange(2.8, 5.0);
      }

      ventTimer -= rate;
      if (ventTimer <= 0) {
        spawnMagmaVent(vp, saver);
        ventTimer = randRange(3.2, 5.6);
      }

      geyserTimer -= rate;
      if (geyserTimer <= 0) {
        spawnGeyser(vp, saver);
        geyserTimer = randRange(3.8, 6.4);
      }

      bombTimer -= rate;
      if (bombTimer <= 0) {
        spawnBomb(vp, saver);
        bombTimer = randRange(1.4, 2.7);
      }

      quakeTimer -= stepDt;
      if (quakeTimer <= 0) {
        addShake(vp.isPiloting ? 2.8 : 3.6);
        shockwaves.push({
          x: vp.camX + randRange(-vp.halfW * 0.45, vp.halfW * 0.45),
          y: vp.camY + randRange(-vp.halfH * 0.45, vp.halfH * 0.45),
          r: 18,
          maxR: Math.max(vp.halfW, vp.halfH) * 0.85,
          age: 0,
          life: 1.4,
          color: "255, 112, 46",
          lineWidth: 2.6,
        });
        quakeTimer = randRange(6.0, 10.5);
      }

      const maxCap = saver ? 65 : 145;
      const cullR = Math.max(vp.halfW, vp.halfH) * 2.8 + 600;

      // Mise à jour des failles tectoniques
      for (let i = rifts.length - 1; i >= 0; i--) {
        const r = rifts[i];
        r.age += stepDt;
        if (r.age >= r.life || Math.hypot(r.x - vp.camX, r.y - vp.camY) > cullR) {
          rifts.splice(i, 1);
          continue;
        }
        r.emberTimer -= stepDt;
        if (r.emberTimer <= 0 && r.age > 0.3 && r.age < r.life * 0.82) {
          r.emberTimer = saver ? randRange(0.36, 0.68) : randRange(0.15, 0.32);
          const pt = r.points[Math.floor(Math.random() * r.points.length)];
          if (pt) {
            const isSmoke = Math.random() < 0.32;
            pushWorldParticle({
              x: pt.x + randRange(-8, 8),
              y: pt.y + randRange(-8, 8),
              vx: randRange(-16, 16),
              vy: isSmoke ? randRange(-32, -14) : randRange(-50, -18),
              size: isSmoke ? randRange(10, 18) : randRange(2.4, 4.8),
              age: 0,
              life: isSmoke ? randRange(1.2, 2.0) : randRange(0.6, 1.25),
              kind: isSmoke ? "smoke" : "fire",
              drag: 0.96,
              rot: 0,
              vrot: 0,
            }, maxCap);
          }
        }
      }

      // Mise à jour des poches de magma bouillonnantes
      for (let i = magmaVents.length - 1; i >= 0; i--) {
        const v = magmaVents[i];
        v.age += stepDt;
        if (v.age >= v.life || Math.hypot(v.x - vp.camX, v.y - vp.camY) > cullR) {
          magmaVents.splice(i, 1);
          continue;
        }
        v.bubbleTimer -= stepDt;
        if (v.bubbleTimer <= 0 && v.age < v.life * 0.8) {
          v.bubbleTimer = saver ? randRange(0.55, 0.95) : randRange(0.24, 0.52);
          const ba = Math.random() * TAU;
          const bd = Math.random() * v.radius * 0.52;
          v.bubbles.push({
            dx: Math.cos(ba) * bd,
            dy: Math.sin(ba) * bd,
            maxR: randRange(4.5, 10.5),
            age: 0,
            life: randRange(0.55, 1.05),
          });
          if (v.bubbles.length > 6) v.bubbles.shift();
        }
        for (let b = v.bubbles.length - 1; b >= 0; b--) {
          const bub = v.bubbles[b];
          bub.age += stepDt;
          if (bub.age >= bub.life) {
            // Éclat de bulle de lave -> petites étincelles
            const bx = v.x + bub.dx;
            const by = v.y + bub.dy;
            const sparkCount = saver ? 1 : 2;
            for (let s = 0; s < sparkCount; s++) {
              pushWorldParticle({
                x: bx,
                y: by,
                vx: randRange(-26, 26),
                vy: randRange(-46, -18),
                size: randRange(2.0, 3.8),
                age: 0,
                life: randRange(0.45, 0.85),
                kind: "fire",
                drag: 0.95,
                rot: 0,
                vrot: 0,
              }, maxCap);
            }
            v.bubbles.splice(b, 1);
          }
        }
      }

      // Mise à jour des geysers de magma
      for (let i = geysers.length - 1; i >= 0; i--) {
        const g = geysers[i];
        g.age += stepDt;
        const total = g.warnDur + g.eruptDur + g.fadeDur;
        if (g.age >= total || Math.hypot(g.x - vp.camX, g.y - vp.camY) > cullR) {
          geysers.splice(i, 1);
          continue;
        }
        if (!g.erupted && g.age >= g.warnDur) {
          g.erupted = true;
          shockwaves.push({
            x: g.x,
            y: g.y,
            r: g.radius * 0.35,
            maxR: g.radius * 2.9,
            age: 0,
            life: 0.62,
            color: "255, 102, 36",
            lineWidth: 3.4,
          });
          const dist = Math.hypot(g.x - vp.camX, g.y - vp.camY);
          const prox = clamp(1 - dist / Math.max(vp.halfW * 1.4, 700), 0.12, 1);
          addShake(4.8 * prox);
          addFlash(0.16 * prox, "255, 128, 48");
        }
        if (g.erupted && g.age < g.warnDur + g.eruptDur) {
          g.sparkTimer -= stepDt;
          if (g.sparkTimer <= 0) {
            g.sparkTimer = saver ? 0.16 : 0.07;
            pushWorldParticle({
              x: g.x + randRange(-g.radius * 0.6, g.radius * 0.6),
              y: g.y - randRange(0, g.height * 0.55),
              vx: randRange(-42, 42),
              vy: randRange(-145, -62),
              size: randRange(3, 6.8),
              age: 0,
              life: randRange(0.45, 0.95),
              kind: Math.random() < 0.25 ? "smoke" : (Math.random() < 0.3 ? "debris" : "fire"),
              drag: 0.96,
              rot: Math.random() * TAU,
              vrot: randRange(-6, 6),
            }, maxCap);
          }
        }
      }

      // Mise à jour des bombes volcaniques
      for (let i = bombs.length - 1; i >= 0; i--) {
        const m = bombs[i];
        m.age += stepDt;
        if (!m.impacted && m.age >= m.dur) {
          m.impacted = true;
          m.flashAge = 0;
          spawnCrater(m.tx, m.ty, m.radius, saver);
          spawnExplosionBurst(m.tx, m.ty, m.radius, saver);
          shockwaves.push({
            x: m.tx,
            y: m.ty,
            r: m.radius * 0.35,
            maxR: m.radius * 3.3,
            age: 0,
            life: 0.72,
            color: "255, 142, 54",
            lineWidth: 4.2,
          });
          shockwaves.push({
            x: m.tx,
            y: m.ty,
            r: m.radius * 0.2,
            maxR: m.radius * 2.1,
            age: 0,
            life: 0.45,
            color: "255, 226, 150",
            lineWidth: 2.6,
          });
          const dist = Math.hypot(m.tx - vp.camX, m.ty - vp.camY);
          const prox = clamp(1 - dist / Math.max(vp.halfW * 1.45, 760), 0.15, 1);
          addShake(7.2 * prox);
          addFlash(0.24 * prox, "255, 138, 62");
        } else if (m.impacted) {
          m.flashAge += stepDt;
          if (m.flashAge >= 0.48) {
            bombs.splice(i, 1);
          }
        }
      }

      // Mise à jour des cratères fumants
      for (let i = craters.length - 1; i >= 0; i--) {
        const c = craters[i];
        c.age += stepDt;
        if (c.age >= c.life || Math.hypot(c.x - vp.camX, c.y - vp.camY) > cullR) {
          craters.splice(i, 1);
          continue;
        }
        c.smokeTimer -= stepDt;
        if (c.smokeTimer <= 0 && c.age < c.life * 0.76) {
          c.smokeTimer = saver ? randRange(0.45, 0.85) : randRange(0.22, 0.46);
          const isEmber = Math.random() < 0.36;
          pushWorldParticle({
            x: c.x + randRange(-c.radius * 0.45, c.radius * 0.45),
            y: c.y + randRange(-c.radius * 0.45, c.radius * 0.45),
            vx: randRange(-14, 14),
            vy: randRange(-38, -16),
            size: isEmber ? randRange(2.2, 4.2) : randRange(10, 20),
            age: 0,
            life: isEmber ? randRange(0.7, 1.3) : randRange(1.4, 2.3),
            kind: isEmber ? "fire" : "smoke",
            drag: 0.97,
            rot: 0,
            vrot: 0,
          }, maxCap);
        }
      }

      // Mise à jour des ondes sismiques
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.age += stepDt;
        if (sw.age >= sw.life) {
          shockwaves.splice(i, 1);
          continue;
        }
        const t = sw.age / sw.life;
        const ease = 1 - Math.pow(1 - t, 3);
        sw.r = lerp(12, sw.maxR, ease);
      }

      // Mise à jour des particules monde
      for (let i = worldParticles.length - 1; i >= 0; i--) {
        const p = worldParticles[i];
        p.age += stepDt;
        if (p.age >= p.life) {
          worldParticles.splice(i, 1);
          continue;
        }
        const damp = Math.pow(p.drag, stepDt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * stepDt;
        p.y += p.vy * stepDt;
        p.rot += p.vrot * stepDt;
      }

      // Mise à jour des braises / cendres écran
      ensureScreenEmbers(vp.viewW, vp.viewH, saver);
      const driftX = vp.isPiloting ? clamp(-vp.vx * 0.38, -280, 280) : 0;
      const driftY = vp.isPiloting ? clamp(-vp.vy * 0.38, -280, 280) : 0;
      for (let i = 0; i < screenEmbers.length; i++) {
        const e = screenEmbers[i];
        const wobble = Math.sin(timeSec * 2.2 + e.phase) * 18;
        e.x += (e.vx + wobble + driftX) * stepDt;
        e.y += (e.vy + driftY) * stepDt;
        if (e.x < -12) e.x += vp.viewW + 24;
        else if (e.x > vp.viewW + 12) e.x -= vp.viewW + 24;
        if (e.y < -12) e.y += vp.viewH + 24;
        else if (e.y > vp.viewH + 12) e.y -= vp.viewH + 24;
      }

      if (flashAlpha > 0) {
        flashAlpha = Math.max(0, flashAlpha - stepDt * 1.15);
      }
      if (shakeIntensity > 0) {
        shakePhase += stepDt * 58;
        shakeIntensity = Math.max(0, shakeIntensity - stepDt * 14);
      }
    }

    // Passe SOL (sous les entités) : cratères, poches de magma bouillonnantes, failles tectoniques, réticules, ondes sismiques
    function drawWorldBefore(ctx, timeSec, env) {
      if (!ctx) return;
      const vp = getViewportInfo(env);
      const margin = 340;
      const minX = vp.camX - vp.halfW - margin;
      const maxX = vp.camX + vp.halfW + margin;
      const minY = vp.camY - vp.halfH - margin;
      const maxY = vp.camY + vp.halfH + margin;

      ctx.save();

      // 1. Cratères carbonisés & fissures incandescentes
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        if (c.x < minX || c.x > maxX || c.y < minY || c.y > maxY) continue;
        const fadeOut = c.age > c.life - 3.5 ? clamp((c.life - c.age) / 3.5, 0, 1) : 1;
        const heat = clamp(1 - c.age / (c.life * 0.75), 0, 1);

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.globalAlpha = fadeOut;

        const rimGrad = ctx.createRadialGradient(0, 0, c.radius * 0.32, 0, 0, c.radius * 1.4);
        rimGrad.addColorStop(0, "rgba(16, 7, 6, 0.88)");
        rimGrad.addColorStop(0.55, "rgba(38, 16, 12, 0.74)");
        rimGrad.addColorStop(0.82, "rgba(22, 11, 10, 0.36)");
        rimGrad.addColorStop(1, "rgba(10, 6, 8, 0)");
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 1.4, 0, TAU);
        ctx.fill();

        ctx.lineCap = "round";
        for (let k = 0; k < c.cracks.length; k++) {
          const cr = c.cracks[k];
          const mx = Math.cos(cr.midA) * cr.len * 0.55;
          const my = Math.sin(cr.midA) * cr.len * 0.55;
          const ex = Math.cos(cr.a) * cr.len;
          const ey = Math.sin(cr.a) * cr.len;

          ctx.strokeStyle = "rgba(14, 6, 6, 0.86)";
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          if (heat > 0.05) {
            const pulse = 0.78 + 0.22 * Math.sin(timeSec * 5.2 + k);
            ctx.strokeStyle = `rgba(255, ${Math.round(92 + heat * 125)}, 28, ${(heat * 0.88 * pulse).toFixed(3)})`;
            ctx.lineWidth = 1.8 + heat * 1.4;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex * 0.88, ey * 0.88);
            ctx.stroke();
          }
        }

        if (heat > 0.04) {
          const glow = 0.82 + 0.18 * Math.sin(timeSec * 6.4 + i);
          const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, c.radius * 0.64);
          coreGrad.addColorStop(0, `rgba(255, 244, 178, ${(heat * 0.92 * glow).toFixed(3)})`);
          coreGrad.addColorStop(0.45, `rgba(255, 108, 28, ${(heat * 0.78 * glow).toFixed(3)})`);
          coreGrad.addColorStop(1, "rgba(180, 32, 12, 0)");
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(0, 0, c.radius * 0.64, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Poches de terre fracturée & magma bouillonnant
      for (let i = 0; i < magmaVents.length; i++) {
        const v = magmaVents[i];
        if (v.x < minX || v.x > maxX || v.y < minY || v.y > maxY) continue;
        const fadeIn = clamp(v.age / 1.1, 0, 1);
        const fadeOut = v.age > v.life - 2.8 ? clamp((v.life - v.age) / 2.8, 0, 1) : 1;
        const alpha = fadeIn * fadeOut;
        const pulse = 0.82 + 0.18 * Math.sin(timeSec * 4.6 + v.phase);

        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.globalAlpha = alpha;

        // Halo de terre brûlée
        const scorchGrad = ctx.createRadialGradient(0, 0, v.radius * 0.2, 0, 0, v.radius * 1.45);
        scorchGrad.addColorStop(0, "rgba(26, 10, 8, 0.85)");
        scorchGrad.addColorStop(0.6, "rgba(44, 16, 10, 0.52)");
        scorchGrad.addColorStop(1, "rgba(18, 8, 8, 0)");
        ctx.fillStyle = scorchGrad;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius * 1.45, 0, TAU);
        ctx.fill();

        // Veines radiales de lave
        ctx.lineCap = "round";
        for (let k = 0; k < v.cracks.length; k++) {
          const cr = v.cracks[k];
          const mx = Math.cos(cr.midA) * cr.len * 0.52;
          const my = Math.sin(cr.midA) * cr.len * 0.52;
          const ex = Math.cos(cr.a) * cr.len;
          const ey = Math.sin(cr.a) * cr.len;

          ctx.strokeStyle = "rgba(16, 6, 6, 0.88)";
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 114, 28, ${(0.82 * pulse).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex * 0.9, ey * 0.9);
          ctx.stroke();
        }

        // Bassin de magma central
        const poolGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, v.radius * 0.72);
        poolGrad.addColorStop(0, `rgba(255, 240, 164, ${(0.9 * pulse).toFixed(3)})`);
        poolGrad.addColorStop(0.5, `rgba(255, 102, 24, ${(0.78 * pulse).toFixed(3)})`);
        poolGrad.addColorStop(1, "rgba(140, 22, 10, 0)");
        ctx.fillStyle = poolGrad;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius * 0.72, 0, TAU);
        ctx.fill();

        // Bulles de lave qui gonflent et éclatent
        for (let b = 0; b < v.bubbles.length; b++) {
          const bub = v.bubbles[b];
          const bt = clamp(bub.age / bub.life, 0, 1);
          const br = bub.maxR * Math.sin(bt * Math.PI * 0.85);
          if (br <= 0.5) continue;
          ctx.fillStyle = `rgba(255, 186, 68, ${((1 - bt * 0.45) * 0.75).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(bub.dx, bub.dy, br, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 248, 198, ${((1 - bt * 0.3) * 0.9).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        ctx.restore();
      }

      // 3. Failles tectoniques incandescentes
      for (let i = 0; i < rifts.length; i++) {
        const r = rifts[i];
        if (r.x < minX - 240 || r.x > maxX + 240 || r.y < minY - 240 || r.y > maxY + 240) continue;
        const openT = clamp(r.age / r.openDur, 0, 1);
        const fadeOut = r.age > r.life - 3.2 ? clamp((r.life - r.age) / 3.2, 0, 1) : 1;
        const glowPulse = 0.8 + 0.2 * Math.sin(timeSec * 5.8 + i * 1.7);
        const w = r.width * (0.25 + 0.75 * openT);

        const traceRiftPaths = () => {
          const pts = r.points;
          const visibleSegs = Math.max(1, Math.ceil((pts.length - 1) * openT));
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j <= visibleSegs && j < pts.length; j++) {
            ctx.lineTo(pts[j].x, pts[j].y);
          }
          if (openT > 0.45) {
            for (let b = 0; b < r.branches.length; b++) {
              const br = r.branches[b];
              ctx.moveTo(br[0].x, br[0].y);
              for (let j = 1; j < br.length; j++) {
                ctx.lineTo(br[j].x, br[j].y);
              }
            }
          }
        };

        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Halo thermique autour de la faille
        ctx.strokeStyle = `rgba(255, 76, 22, ${(0.28 * glowPulse).toFixed(3)})`;
        ctx.lineWidth = w * 3.1;
        traceRiftPaths();
        ctx.stroke();

        // Bordure de croûte fracturée sombre
        ctx.strokeStyle = "rgba(18, 8, 8, 0.92)";
        ctx.lineWidth = w * 1.45;
        traceRiftPaths();
        ctx.stroke();

        // Lave en fusion
        ctx.strokeStyle = `rgba(255, 118, 26, ${(0.92 * glowPulse).toFixed(3)})`;
        ctx.lineWidth = w * 0.78;
        traceRiftPaths();
        ctx.stroke();

        // Cœur incandescent
        ctx.strokeStyle = `rgba(255, 238, 166, ${(0.88 * glowPulse).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.6, w * 0.32);
        traceRiftPaths();
        ctx.stroke();

        ctx.restore();
      }

      // 4. Réticules d'impact des bombes volcaniques en approche
      for (let i = 0; i < bombs.length; i++) {
        const m = bombs[i];
        if (m.impacted) continue;
        if (m.tx < minX || m.tx > maxX || m.ty < minY || m.ty > maxY) continue;
        const p = clamp(m.age / m.dur, 0, 1);

        ctx.save();
        ctx.translate(m.tx, m.ty);

        ctx.fillStyle = `rgba(12, 4, 4, ${(0.14 + p * 0.44).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, m.radius * (0.35 + p * 0.68), 0, TAU);
        ctx.fill();

        const ringR = m.radius * (1.8 - p * 0.82);
        ctx.strokeStyle = `rgba(255, 76, 40, ${(0.35 + p * 0.6).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(255, 96, 36, ${(0.08 + p * 0.24).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, m.radius * p, 0, TAU);
        ctx.fill();

        ctx.restore();
      }

      // 5. Bases des geysers de magma (avertissement au sol)
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        if (g.x < minX || g.x > maxX || g.y < minY || g.y > maxY) continue;
        const total = g.warnDur + g.eruptDur + g.fadeDur;
        const fadeOut = g.age > g.warnDur + g.eruptDur
          ? clamp((total - g.age) / g.fadeDur, 0, 1)
          : 1;
        const warnT = clamp(g.age / g.warnDur, 0, 1);
        const pulse = 0.82 + 0.18 * Math.sin(timeSec * 14 + i);

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.globalAlpha = fadeOut;
        const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, g.radius * 1.5);
        grad.addColorStop(0, `rgba(255, 240, 160, ${(0.86 * warnT * pulse).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(255, 86, 24, ${(0.74 * warnT).toFixed(3)})`);
        grad.addColorStop(1, "rgba(120, 18, 12, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius * 1.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // 6. Ondes sismiques au sol
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        if (sw.x < minX - sw.maxR || sw.x > maxX + sw.maxR || sw.y < minY - sw.maxR || sw.y > maxY + sw.maxR) continue;
        const t = clamp(sw.age / sw.life, 0, 1);
        const alpha = (1 - t) * (1 - t) * 0.78;
        ctx.strokeStyle = `rgba(${sw.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - t * 0.65));
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, TAU);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Passe AÉRIENNE (par-dessus les entités) : fumée, débris, geysers en éruption, bombes volcaniques en chute
    function drawWorldAfter(ctx, timeSec, env) {
      if (!ctx) return;
      const vp = getViewportInfo(env);
      const margin = 420;
      const minX = vp.camX - vp.halfW - margin;
      const maxX = vp.camX + vp.halfW + margin;
      const minY = vp.camY - vp.halfH - margin;
      const maxY = vp.camY + vp.halfH + margin;

      ctx.save();

      // 1. Particules (fumée, débris rocheux incandescents, flammèches)
      for (let i = 0; i < worldParticles.length; i++) {
        const p = worldParticles[i];
        if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
        const t = clamp(p.age / p.life, 0, 1);
        const alpha = 1 - t;

        if (p.kind === "smoke") {
          const r = p.size * (0.75 + t * 1.15);
          ctx.fillStyle = `rgba(32, 22, 24, ${(alpha * 0.48).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
        } else if (p.kind === "debris") {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(255, ${Math.round(132 - t * 80)}, 40, ${alpha.toFixed(3)})`;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.45, p.size * 1.2, p.size * 0.9);
          ctx.restore();
        } else {
          const r = p.size * (1 - t * 0.55);
          ctx.fillStyle = `rgba(255, ${Math.round(230 - t * 155)}, ${Math.round(120 - t * 100)}, ${(alpha * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU);
          ctx.fill();
        }
      }

      // 2. Geysers de magma en éruption
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        if (!g.erupted) continue;
        if (g.x < minX || g.x > maxX || g.y < minY || g.y > maxY) continue;
        const total = g.warnDur + g.eruptDur + g.fadeDur;
        const eruptAge = g.age - g.warnDur;
        const riseT = clamp(eruptAge / 0.25, 0, 1);
        const fadeOut = g.age > g.warnDur + g.eruptDur
          ? clamp((total - g.age) / g.fadeDur, 0, 1)
          : 1;
        const h = g.height * riseT;
        const sway = Math.sin(timeSec * 9.5 + i * 2.1) * 14;
        const w = g.radius * (0.72 + 0.14 * Math.sin(timeSec * 16 + i)) * fadeOut;

        ctx.save();
        ctx.globalAlpha = fadeOut;
        const grad = ctx.createLinearGradient(g.x, g.y, g.x + sway, g.y - h);
        grad.addColorStop(0, "rgba(255, 248, 196, 0.95)");
        grad.addColorStop(0.28, "rgba(255, 132, 32, 0.88)");
        grad.addColorStop(0.7, "rgba(210, 42, 18, 0.62)");
        grad.addColorStop(1, "rgba(42, 18, 20, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(g.x - w, g.y);
        ctx.quadraticCurveTo(g.x - w * 0.7 + sway * 0.4, g.y - h * 0.55, g.x + sway, g.y - h);
        ctx.quadraticCurveTo(g.x + w * 0.7 + sway * 0.4, g.y - h * 0.55, g.x + w, g.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(255, 250, 210, 0.75)";
        ctx.beginPath();
        ctx.moveTo(g.x - w * 0.42, g.y);
        ctx.quadraticCurveTo(g.x + sway * 0.3, g.y - h * 0.42, g.x + sway * 0.65, g.y - h * 0.68);
        ctx.quadraticCurveTo(g.x + w * 0.35, g.y - h * 0.35, g.x + w * 0.42, g.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Bombes volcaniques en chute & boule de feu d'impact
      for (let i = 0; i < bombs.length; i++) {
        const m = bombs[i];
        if (!m.impacted) {
          const p = clamp(m.age / m.dur, 0, 1);
          const easeP = p * p;
          const x = lerp(m.sx, m.tx, easeP);
          const y = lerp(m.sy, m.ty, easeP);
          const tailT = Math.max(0, easeP - 0.24);
          const tx = lerp(m.sx, m.tx, tailT);
          const ty = lerp(m.sy, m.ty, tailT);

          const tailGrad = ctx.createLinearGradient(x, y, tx, ty);
          tailGrad.addColorStop(0, "rgba(255, 246, 198, 0.96)");
          tailGrad.addColorStop(0.35, "rgba(255, 124, 34, 0.82)");
          tailGrad.addColorStop(1, "rgba(180, 32, 16, 0)");
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = m.radius * 0.44;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          const headR = m.radius * 0.34;
          const headGrad = ctx.createRadialGradient(x, y, 2, x, y, headR * 1.9);
          headGrad.addColorStop(0, "rgba(255, 255, 235, 1)");
          headGrad.addColorStop(0.45, "rgba(255, 166, 52, 0.92)");
          headGrad.addColorStop(1, "rgba(255, 62, 18, 0)");
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(x, y, headR * 1.9, 0, TAU);
          ctx.fill();
        } else {
          const t = clamp(m.flashAge / 0.48, 0, 1);
          const alpha = (1 - t) * (1 - t);
          const r = m.radius * (0.9 + t * 1.65);
          const blastGrad = ctx.createRadialGradient(m.tx, m.ty, 2, m.tx, m.ty, r);
          blastGrad.addColorStop(0, `rgba(255, 255, 230, ${(alpha * 0.98).toFixed(3)})`);
          blastGrad.addColorStop(0.4, `rgba(255, 148, 42, ${(alpha * 0.86).toFixed(3)})`);
          blastGrad.addColorStop(0.78, `rgba(210, 44, 18, ${(alpha * 0.45).toFixed(3)})`);
          blastGrad.addColorStop(1, "rgba(90, 14, 12, 0)");
          ctx.fillStyle = blastGrad;
          ctx.beginPath();
          ctx.arc(m.tx, m.ty, r, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // Passe ÉCRAN : vignette volcanique apocalyptique, cendres & braises volantes, flash d'impact & tremblement sismique
    function drawOverlay(ctx, viewW, viewH, timeSec, env) {
      if (!ctx || !viewW || !viewH) return;
      const vp = getViewportInfo(env);
      const saver = isBatterySaver();
      ensureScreenEmbers(viewW, viewH, saver);

      ctx.save();

      // 1. Vignette thermique apocalyptique aux bords
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 1.5);
      const maxDim = Math.max(viewW, viewH);
      const vig = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.5,
        maxDim * 0.28,
        viewW * 0.5,
        viewH * 0.5,
        maxDim * 0.76
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(0.68, `rgba(98, 22, 12, ${(0.08 + pulse * 0.04).toFixed(3)})`);
      vig.addColorStop(1, `rgba(156, 36, 16, ${(0.24 + pulse * 0.07).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      // 2. Braises & cendres dérivantes
      const speedLen = vp.isPiloting ? clamp(Math.hypot(vp.vx, vp.vy) * 0.022, 0, 18) : 0;
      const spdAngle = speedLen > 1 ? Math.atan2(-vp.vy, -vp.vx) : 0;
      const cosS = Math.cos(spdAngle);
      const sinS = Math.sin(spdAngle);

      for (let i = 0; i < screenEmbers.length; i++) {
        const e = screenEmbers[i];
        const flicker = e.isAsh ? 1 : (0.65 + 0.35 * Math.sin(timeSec * 8 + e.phase));
        const a = e.alpha * flicker;
        if (e.isAsh) {
          ctx.fillStyle = `rgba(42, 32, 36, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, TAU);
          ctx.fill();
        } else if (speedLen > 2.5) {
          ctx.strokeStyle = `rgba(255, 162, 62, ${a.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, e.size * 0.72);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x - cosS * speedLen, e.y - sinS * speedLen);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(255, 158, 56, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, TAU);
          ctx.fill();
        }
      }

      // 3. Flash thermique d'impact
      if (flashAlpha > 0.008) {
        ctx.fillStyle = `rgba(${flashColor}, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // 4. Bordure de secousse sismique lors des gros impacts
      if (shakeIntensity > 0.45 && !isReducedMotion()) {
        const sx = Math.sin(shakePhase) * shakeIntensity;
        const sy = Math.cos(shakePhase * 1.27) * shakeIntensity;
        const borderA = clamp(shakeIntensity / 13, 0, 1) * 0.22;
        ctx.strokeStyle = `rgba(255, 96, 42, ${borderA.toFixed(3)})`;
        ctx.lineWidth = 4 + shakeIntensity * 0.5;
        ctx.strokeRect(sx * 0.4, sy * 0.4, viewW, viewH);
      }

      ctx.restore();
    }

    return {
      update,
      drawWorldBefore,
      drawWorldAfter,
      drawOverlay,
      reset,
    };
  }

  D.apocalypse = {
    create: createVolcanoApocalypseSystem,
  };
})();
