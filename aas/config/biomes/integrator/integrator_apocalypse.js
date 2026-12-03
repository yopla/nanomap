// Effets de destructions apocalyptiques sur la carte du biome Planète (marche & pilotage du vaisseau).
(function () {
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

  function createApocalypseSystem() {
    // Pools / listes d'événements en espace monde
    const meteors = [];
    const craters = [];
    const rifts = [];
    const lightnings = [];
    const firePillars = [];
    const shockwaves = [];
    const worldParticles = [];

    // Particules d'ambiance en espace écran (cendres & braises)
    const screenEmbers = [];
    let screenEmbersW = 0;
    let screenEmbersH = 0;

    // Timers de déclenchement
    let meteorTimer = 0.65;
    let riftTimer = 1.8;
    let lightningTimer = 2.4;
    let pillarTimer = 3.1;
    let quakeTimer = 5.5;

    // État atmosphérique global
    let flashAlpha = 0;
    let flashColor = "255, 196, 128";
    let shakeIntensity = 0;
    let shakePhase = 0;
    let apocalypsePulse = 0;
    let lastFocusX = 0;
    let lastFocusY = 0;
    let hasFocus = false;

    function reset() {
      meteors.length = 0;
      craters.length = 0;
      rifts.length = 0;
      lightnings.length = 0;
      firePillars.length = 0;
      shockwaves.length = 0;
      worldParticles.length = 0;
      screenEmbers.length = 0;
      screenEmbersW = 0;
      screenEmbersH = 0;
      meteorTimer = 0.65;
      riftTimer = 1.8;
      lightningTimer = 2.4;
      pillarTimer = 3.1;
      quakeTimer = 5.5;
      flashAlpha = 0;
      shakeIntensity = 0;
      shakePhase = 0;
      apocalypsePulse = 0;
      hasFocus = false;
    }

    function applyWrapShift(dx, dy) {
      if (!dx && !dy) return;
      for (let i = 0; i < meteors.length; i++) {
        meteors[i].tx += dx;
        meteors[i].ty += dy;
        meteors[i].sx += dx;
        meteors[i].sy += dy;
      }
      for (let i = 0; i < craters.length; i++) {
        craters[i].x += dx;
        craters[i].y += dy;
      }
      for (let i = 0; i < rifts.length; i++) {
        const r = rifts[i];
        r.x += dx;
        r.y += dy;
        for (let j = 0; j < r.points.length; j++) {
          r.points[j].x += dx;
          r.points[j].y += dy;
        }
        for (let b = 0; b < r.branches.length; b++) {
          const br = r.branches[b];
          for (let j = 0; j < br.length; j++) {
            br[j].x += dx;
            br[j].y += dy;
          }
        }
      }
      for (let i = 0; i < lightnings.length; i++) {
        lightnings[i].x += dx;
        lightnings[i].y += dy;
      }
      for (let i = 0; i < firePillars.length; i++) {
        firePillars[i].x += dx;
        firePillars[i].y += dy;
      }
      for (let i = 0; i < shockwaves.length; i++) {
        shockwaves[i].x += dx;
        shockwaves[i].y += dy;
      }
      for (let i = 0; i < worldParticles.length; i++) {
        worldParticles[i].x += dx;
        worldParticles[i].y += dy;
      }
      lastFocusX += dx;
      lastFocusY += dy;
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
      return { camX: cam.x, camY: cam.y, zoom, viewW, viewH, halfW, halfH, isPiloting, vx, vy };
    }

    function pickTargetPoint(vp, opts = {}) {
      const leadSec = vp.isPiloting ? (opts.leadSec ?? 0.55) : 0.18;
      const leadX = clamp(vp.vx * leadSec, -vp.halfW * 0.65, vp.halfW * 0.65);
      const leadY = clamp(vp.vy * leadSec, -vp.halfH * 0.65, vp.halfH * 0.65);
      const spanX = vp.halfW * (opts.spanScale ?? 0.92);
      const spanY = vp.halfH * (opts.spanScale ?? 0.92);
      const minCenterDist = opts.minCenterDist ?? (vp.isPiloting ? 95 : 70);

      for (let tries = 0; tries < 6; tries++) {
        const x = vp.camX + leadX + randRange(-spanX, spanX);
        const y = vp.camY + leadY + randRange(-spanY, spanY);
        if (Math.hypot(x - vp.camX, y - vp.camY) >= minCenterDist) {
          return { x, y };
        }
      }
      const a = Math.random() * TAU;
      const d = minCenterDist + randRange(40, Math.min(spanX, spanY) * 0.65);
      return { x: vp.camX + Math.cos(a) * d, y: vp.camY + Math.sin(a) * d };
    }

    function addShake(amount) {
      if (isReducedMotion()) return;
      shakeIntensity = Math.min(14, Math.max(shakeIntensity, amount));
    }

    function addFlash(alpha, rgbStr) {
      if (isReducedMotion()) {
        flashAlpha = Math.max(flashAlpha, alpha * 0.25);
      } else {
        flashAlpha = Math.min(0.45, Math.max(flashAlpha, alpha));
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
      const maxCap = saver ? 65 : 140;
      const count = saver ? 12 : 24;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const spd = randRange(radius * 1.1, radius * 4.2);
        const isSmoke = i >= count * 0.58;
        pushWorldParticle({
          x: x + Math.cos(a) * randRange(0, radius * 0.25),
          y: y + Math.sin(a) * randRange(0, radius * 0.25),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (isSmoke ? randRange(18, 52) : randRange(10, 45)),
          size: isSmoke ? randRange(12, 26) : randRange(3, 8),
          age: 0,
          life: isSmoke ? randRange(1.2, 2.4) : randRange(0.55, 1.35),
          kind: isSmoke ? "smoke" : (Math.random() < 0.35 ? "debris" : "fire"),
          drag: isSmoke ? 0.92 : 0.94,
          rot: Math.random() * TAU,
          vrot: randRange(-6, 6),
        }, maxCap);
      }
    }

    function spawnMeteor(vp, saver) {
      const maxMeteors = saver ? 4 : 7;
      if (meteors.length >= maxMeteors) return;
      const pt = pickTargetPoint(vp, { spanScale: 0.95, leadSec: 0.6 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.55) : 1;
      const radius = randRange(34, 62) * scaleBoost;
      const fallDur = randRange(0.85, 1.3);
      const angle = randRange(-Math.PI * 0.72, -Math.PI * 0.56);
      const dist = randRange(520, 760) * scaleBoost;
      meteors.push({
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
      const maxCraters = saver ? 9 : 16;
      if (craters.length >= maxCraters) craters.shift();
      const crackCount = saver ? 4 : 6;
      const cracks = [];
      for (let i = 0; i < crackCount; i++) {
        const baseA = (i / crackCount) * TAU + randRange(-0.35, 0.35);
        const len = radius * randRange(0.95, 1.65);
        cracks.push({
          a: baseA,
          midA: baseA + randRange(-0.22, 0.22),
          len,
        });
      }
      craters.push({
        x,
        y,
        radius,
        age: 0,
        life: randRange(18, 26),
        cracks,
        smokeTimer: 0.12,
      });
    }

    function spawnRift(vp, saver) {
      const maxRifts = saver ? 4 : 7;
      if (rifts.length >= maxRifts) rifts.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.9, leadSec: 0.5, minCenterDist: 60 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.5) : 1;
      const segs = saver ? 6 : 9;
      const segLen = randRange(24, 38) * scaleBoost;
      let dir = Math.random() * TAU;
      const points = [];
      let cx = pt.x - Math.cos(dir) * segLen * segs * 0.5;
      let cy = pt.y - Math.sin(dir) * segLen * segs * 0.5;
      points.push({ x: cx, y: cy });
      const branches = [];
      for (let i = 1; i <= segs; i++) {
        dir += randRange(-0.55, 0.55);
        cx += Math.cos(dir) * segLen;
        cy += Math.sin(dir) * segLen;
        points.push({ x: cx, y: cy });
        if (i >= 2 && i <= segs - 2 && Math.random() < 0.48) {
          const bDir = dir + (Math.random() < 0.5 ? 1 : -1) * randRange(0.55, 1.15);
          const bPts = [{ x: cx, y: cy }];
          let bx = cx, by = cy;
          const bSegs = 2 + (Math.random() < 0.5 ? 1 : 0);
          for (let j = 0; j < bSegs; j++) {
            const ba = bDir + randRange(-0.35, 0.35);
            bx += Math.cos(ba) * segLen * 0.68;
            by += Math.sin(ba) * segLen * 0.68;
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
        width: randRange(7, 13) * scaleBoost,
        age: 0,
        openDur: 1.15,
        life: randRange(15, 22),
        emberTimer: 0.15,
      });
      const dist = Math.hypot(pt.x - vp.camX, pt.y - vp.camY);
      const proximity = clamp(1 - dist / Math.max(vp.halfW * 1.4, 700), 0.15, 1);
      addShake(3.2 * proximity);
    }

    function spawnLightning(vp, saver) {
      const maxBolts = saver ? 2 : 4;
      if (lightnings.length >= maxBolts) lightnings.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.92, leadSec: 0.45, minCenterDist: 65 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.45) : 1;
      const skyH = randRange(460, 660) * scaleBoost;
      const topX = randRange(-140, 140) * scaleBoost;
      const segs = 9;
      const mainPts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const jitter = (i === 0 || i === segs) ? 0 : randRange(-38, 38) * scaleBoost;
        mainPts.push({
          dx: lerp(topX, 0, t) + jitter,
          dy: lerp(-skyH, 0, t),
        });
      }
      const forks = [];
      for (let i = 2; i <= segs - 2; i++) {
        if (Math.random() < 0.45) {
          const orig = mainPts[i];
          const side = Math.random() < 0.5 ? -1 : 1;
          forks.push([
            { dx: orig.dx, dy: orig.dy },
            { dx: orig.dx + side * randRange(28, 65) * scaleBoost, dy: orig.dy + randRange(42, 85) * scaleBoost },
            { dx: orig.dx + side * randRange(50, 110) * scaleBoost, dy: orig.dy + randRange(95, 155) * scaleBoost },
          ]);
        }
      }
      lightnings.push({
        x: pt.x,
        y: pt.y,
        mainPts,
        forks,
        age: 0,
        life: 0.55,
        hue: Math.random() < 0.55 ? "crimson" : "violet",
        radius: 34 * scaleBoost,
      });
      shockwaves.push({
        x: pt.x,
        y: pt.y,
        r: 12,
        maxR: 135 * scaleBoost,
        age: 0,
        life: 0.55,
        color: "255, 130, 195",
        lineWidth: 3.2,
      });
      const dist = Math.hypot(pt.x - vp.camX, pt.y - vp.camY);
      const proximity = clamp(1 - dist / Math.max(vp.halfW * 1.4, 700), 0.12, 1);
      addFlash(0.24 * proximity, "240, 210, 255");
      addShake(4.5 * proximity);
    }

    function spawnFirePillar(vp, saver) {
      const maxPillars = saver ? 2 : 4;
      if (firePillars.length >= maxPillars) firePillars.shift();
      const pt = pickTargetPoint(vp, { spanScale: 0.9, leadSec: 0.45, minCenterDist: 85 });
      const scaleBoost = vp.isPiloting ? clamp(1 / Math.max(0.5, vp.zoom), 1, 1.45) : 1;
      firePillars.push({
        x: pt.x,
        y: pt.y,
        age: 0,
        warnDur: 0.85,
        eruptDur: 2.3,
        fadeDur: 1.0,
        radius: randRange(26, 42) * scaleBoost,
        height: randRange(155, 240) * scaleBoost,
        sparkTimer: 0.08,
        erupted: false,
      });
    }

    function ensureScreenEmbers(viewW, viewH, saver) {
      const targetCount = isReducedMotion() ? 14 : (saver ? 26 : 54);
      if (screenEmbers.length === targetCount && Math.abs(viewW - screenEmbersW) < 40 && Math.abs(viewH - screenEmbersH) < 40) {
        return;
      }
      screenEmbersW = viewW;
      screenEmbersH = viewH;
      while (screenEmbers.length < targetCount) {
        const isAsh = Math.random() < 0.48;
        screenEmbers.push({
          x: Math.random() * viewW,
          y: Math.random() * viewH,
          vx: randRange(-32, -8),
          vy: isAsh ? randRange(18, 48) : randRange(-42, -14),
          size: isAsh ? randRange(1.8, 3.8) : randRange(1.4, 3.2),
          alpha: isAsh ? randRange(0.22, 0.48) : randRange(0.45, 0.9),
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
      apocalypsePulse = timeSec;

      // Si la caméra a sauté brutalement très loin (téléportation), on purge les vieux effets hors zone
      if (hasFocus) {
        const jumpDist = Math.hypot(vp.camX - lastFocusX, vp.camY - lastFocusY);
        if (jumpDist > Math.max(vp.halfW, vp.halfH) * 5) {
          craters.length = 0;
          rifts.length = 0;
          meteors.length = 0;
          lightnings.length = 0;
          firePillars.length = 0;
          shockwaves.length = 0;
          worldParticles.length = 0;
        }
      }
      lastFocusX = vp.camX;
      lastFocusY = vp.camY;
      hasFocus = true;

      // Cadence légèrement plus soutenue en pilotage pour compenser la vitesse et la zone couverte
      const pace = vp.isPiloting ? 1.32 : 1.0;
      const saverFactor = saver ? 0.62 : 1.0;

      meteorTimer -= stepDt * pace * saverFactor;
      if (meteorTimer <= 0) {
        spawnMeteor(vp, saver);
        meteorTimer = randRange(1.05, 2.25);
      }

      riftTimer -= stepDt * pace * saverFactor;
      if (riftTimer <= 0) {
        spawnRift(vp, saver);
        riftTimer = randRange(3.4, 5.8);
      }

      lightningTimer -= stepDt * pace * saverFactor;
      if (lightningTimer <= 0) {
        spawnLightning(vp, saver);
        lightningTimer = randRange(2.8, 5.2);
      }

      pillarTimer -= stepDt * pace * saverFactor;
      if (pillarTimer <= 0) {
        spawnFirePillar(vp, saver);
        pillarTimer = randRange(4.0, 6.8);
      }

      quakeTimer -= stepDt;
      if (quakeTimer <= 0) {
        addShake(vp.isPiloting ? 2.6 : 3.4);
        shockwaves.push({
          x: vp.camX + randRange(-vp.halfW * 0.5, vp.halfW * 0.5),
          y: vp.camY + randRange(-vp.halfH * 0.5, vp.halfH * 0.5),
          r: 20,
          maxR: Math.max(vp.halfW, vp.halfH) * 0.85,
          age: 0,
          life: 1.35,
          color: "255, 118, 56",
          lineWidth: 2.4,
        });
        quakeTimer = randRange(6.5, 11.5);
      }

      // Mise à jour des météores
      const maxCap = saver ? 65 : 140;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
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
            maxR: m.radius * 3.4,
            age: 0,
            life: 0.72,
            color: "255, 152, 64",
            lineWidth: 4.5,
          });
          shockwaves.push({
            x: m.tx,
            y: m.ty,
            r: m.radius * 0.2,
            maxR: m.radius * 2.2,
            age: 0,
            life: 0.45,
            color: "255, 232, 168",
            lineWidth: 2.8,
          });
          const dist = Math.hypot(m.tx - vp.camX, m.ty - vp.camY);
          const prox = clamp(1 - dist / Math.max(vp.halfW * 1.45, 760), 0.15, 1);
          addShake(7.8 * prox);
          addFlash(0.28 * prox, "255, 148, 72");
        } else if (m.impacted) {
          m.flashAge += stepDt;
          if (m.flashAge >= 0.48) {
            meteors.splice(i, 1);
          }
        }
      }

      // Mise à jour des cratères + fumerolles
      const cullR = Math.max(vp.halfW, vp.halfH) * 2.8 + 600;
      for (let i = craters.length - 1; i >= 0; i--) {
        const c = craters[i];
        c.age += stepDt;
        if (c.age >= c.life || Math.hypot(c.x - vp.camX, c.y - vp.camY) > cullR) {
          craters.splice(i, 1);
          continue;
        }
        c.smokeTimer -= stepDt;
        if (c.smokeTimer <= 0 && c.age < c.life * 0.75) {
          c.smokeTimer = saver ? randRange(0.45, 0.85) : randRange(0.22, 0.45);
          const isEmber = Math.random() < 0.35;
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

      // Mise à jour des failles tectoniques
      for (let i = rifts.length - 1; i >= 0; i--) {
        const r = rifts[i];
        r.age += stepDt;
        if (r.age >= r.life || Math.hypot(r.x - vp.camX, r.y - vp.camY) > cullR) {
          rifts.splice(i, 1);
          continue;
        }
        r.emberTimer -= stepDt;
        if (r.emberTimer <= 0 && r.age > 0.35 && r.age < r.life * 0.8) {
          r.emberTimer = saver ? randRange(0.38, 0.7) : randRange(0.16, 0.35);
          const pt = r.points[Math.floor(Math.random() * r.points.length)];
          if (pt) {
            pushWorldParticle({
              x: pt.x + randRange(-8, 8),
              y: pt.y + randRange(-8, 8),
              vx: randRange(-18, 18),
              vy: randRange(-48, -18),
              size: randRange(2.4, 4.8),
              age: 0,
              life: randRange(0.6, 1.25),
              kind: "fire",
              drag: 0.96,
              rot: 0,
              vrot: 0,
            }, maxCap);
          }
        }
      }

      // Mise à jour des éclairs
      for (let i = lightnings.length - 1; i >= 0; i--) {
        lightnings[i].age += stepDt;
        if (lightnings[i].age >= lightnings[i].life) {
          lightnings.splice(i, 1);
        }
      }

      // Mise à jour des colonnes de feu
      for (let i = firePillars.length - 1; i >= 0; i--) {
        const fp = firePillars[i];
        fp.age += stepDt;
        const total = fp.warnDur + fp.eruptDur + fp.fadeDur;
        if (fp.age >= total || Math.hypot(fp.x - vp.camX, fp.y - vp.camY) > cullR) {
          firePillars.splice(i, 1);
          continue;
        }
        if (!fp.erupted && fp.age >= fp.warnDur) {
          fp.erupted = true;
          shockwaves.push({
            x: fp.x,
            y: fp.y,
            r: fp.radius * 0.4,
            maxR: fp.radius * 2.8,
            age: 0,
            life: 0.6,
            color: "255, 96, 38",
            lineWidth: 3.4,
          });
          const dist = Math.hypot(fp.x - vp.camX, fp.y - vp.camY);
          const prox = clamp(1 - dist / Math.max(vp.halfW * 1.4, 700), 0.12, 1);
          addShake(4.8 * prox);
        }
        if (fp.erupted && fp.age < fp.warnDur + fp.eruptDur) {
          fp.sparkTimer -= stepDt;
          if (fp.sparkTimer <= 0) {
            fp.sparkTimer = saver ? 0.16 : 0.07;
            pushWorldParticle({
              x: fp.x + randRange(-fp.radius * 0.65, fp.radius * 0.65),
              y: fp.y - randRange(0, fp.height * 0.55),
              vx: randRange(-38, 38),
              vy: randRange(-140, -60),
              size: randRange(3, 6.5),
              age: 0,
              life: randRange(0.45, 0.95),
              kind: Math.random() < 0.28 ? "smoke" : "fire",
              drag: 0.96,
              rot: 0,
              vrot: 0,
            }, maxCap);
          }
        }
      }

      // Mise à jour des ondes de choc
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

      // Décroissance flash & tremblement
      if (flashAlpha > 0) {
        flashAlpha = Math.max(0, flashAlpha - stepDt * 1.15);
      }
      if (shakeIntensity > 0) {
        shakePhase += stepDt * 58;
        shakeIntensity = Math.max(0, shakeIntensity - stepDt * 14);
      }
    }

    // Passe SOL (sous le vaisseau et l'alien) : cratères, failles de lave, réticules d'impact, ondes sismiques
    function drawWorldBefore(ctx, timeSec, env) {
      if (!ctx) return;
      const vp = getViewportInfo(env);
      const margin = 320;
      const minX = vp.camX - vp.halfW - margin;
      const maxX = vp.camX + vp.halfW + margin;
      const minY = vp.camY - vp.halfH - margin;
      const maxY = vp.camY + vp.halfH + margin;

      ctx.save();

      // 1. Cratères fumants & magma refroidissant
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        if (c.x < minX || c.x > maxX || c.y < minY || c.y > maxY) continue;
        const fadeOut = c.age > c.life - 3.5 ? clamp((c.life - c.age) / 3.5, 0, 1) : 1;
        const heat = clamp(1 - c.age / (c.life * 0.72), 0, 1);

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.globalAlpha = fadeOut;

        // Halo carbonisé extérieur
        const rimGrad = ctx.createRadialGradient(0, 0, c.radius * 0.35, 0, 0, c.radius * 1.38);
        rimGrad.addColorStop(0, "rgba(18, 8, 6, 0.86)");
        rimGrad.addColorStop(0.55, "rgba(38, 18, 12, 0.72)");
        rimGrad.addColorStop(0.82, "rgba(22, 12, 10, 0.36)");
        rimGrad.addColorStop(1, "rgba(10, 6, 8, 0)");
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 1.38, 0, TAU);
        ctx.fill();

        // Fissures incandescentes radiales
        ctx.lineCap = "round";
        for (let k = 0; k < c.cracks.length; k++) {
          const cr = c.cracks[k];
          const mx = Math.cos(cr.midA) * cr.len * 0.55;
          const my = Math.sin(cr.midA) * cr.len * 0.55;
          const ex = Math.cos(cr.a) * cr.len;
          const ey = Math.sin(cr.a) * cr.len;

          ctx.strokeStyle = "rgba(14, 7, 6, 0.85)";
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

        // Cœur de magma en fusion
        if (heat > 0.04) {
          const glow = 0.82 + 0.18 * Math.sin(timeSec * 6.4 + i);
          const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, c.radius * 0.62);
          coreGrad.addColorStop(0, `rgba(255, 244, 178, ${(heat * 0.92 * glow).toFixed(3)})`);
          coreGrad.addColorStop(0.45, `rgba(255, 108, 28, ${(heat * 0.78 * glow).toFixed(3)})`);
          coreGrad.addColorStop(1, "rgba(180, 32, 12, 0)");
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(0, 0, c.radius * 0.62, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Failles tectoniques incandescentes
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

        // Halo thermique rouge-orangé autour de la faille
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

      // 3. Réticules d'impact des météores en approche & ombres grandissantes
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        if (m.impacted) continue;
        if (m.tx < minX || m.tx > maxX || m.ty < minY || m.ty > maxY) continue;
        const p = clamp(m.age / m.dur, 0, 1);

        ctx.save();
        ctx.translate(m.tx, m.ty);

        // Ombre projetée qui grandit à l'approche
        ctx.fillStyle = `rgba(12, 4, 4, ${(0.12 + p * 0.42).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, m.radius * (0.35 + p * 0.68), 0, TAU);
        ctx.fill();

        // Cercle d'alerte cramoisi qui se contracte
        const ringR = m.radius * (1.85 - p * 0.85);
        ctx.strokeStyle = `rgba(255, 72, 44, ${(0.35 + p * 0.6).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // Halo thermique imminent
        ctx.fillStyle = `rgba(255, 96, 36, ${(0.08 + p * 0.24).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, m.radius * p, 0, TAU);
        ctx.fill();

        ctx.restore();
      }

      // 4. Bases des colonnes de feu (avertissement au sol)
      for (let i = 0; i < firePillars.length; i++) {
        const fp = firePillars[i];
        if (fp.x < minX || fp.x > maxX || fp.y < minY || fp.y > maxY) continue;
        const total = fp.warnDur + fp.eruptDur + fp.fadeDur;
        const fadeOut = fp.age > fp.warnDur + fp.eruptDur
          ? clamp((total - fp.age) / fp.fadeDur, 0, 1)
          : 1;
        const warnT = clamp(fp.age / fp.warnDur, 0, 1);
        const pulse = 0.82 + 0.18 * Math.sin(timeSec * 14 + i);

        ctx.save();
        ctx.translate(fp.x, fp.y);
        ctx.globalAlpha = fadeOut;
        const g = ctx.createRadialGradient(0, 0, 3, 0, 0, fp.radius * 1.45);
        g.addColorStop(0, `rgba(255, 240, 160, ${(0.85 * warnT * pulse).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(255, 86, 24, ${(0.72 * warnT).toFixed(3)})`);
        g.addColorStop(1, "rgba(120, 18, 12, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, fp.radius * 1.45, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // 5. Ondes de choc au sol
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

    // Passe AÉRIENNE (par-dessus le vaisseau et l'alien) : météores en vol, boules de feu, éclairs, colonnes de feu, débris
    function drawWorldAfter(ctx, timeSec, env) {
      if (!ctx) return;
      const vp = getViewportInfo(env);
      const margin = 420;
      const minX = vp.camX - vp.halfW - margin;
      const maxX = vp.camX + vp.halfW + margin;
      const minY = vp.camY - vp.halfH - margin;
      const maxY = vp.camY + vp.halfH + margin;

      ctx.save();

      // 1. Particules d'explosion (fumée, feu, débris rocheux)
      for (let i = 0; i < worldParticles.length; i++) {
        const p = worldParticles[i];
        if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
        const t = clamp(p.age / p.life, 0, 1);
        const alpha = 1 - t;

        if (p.kind === "smoke") {
          const r = p.size * (0.75 + t * 1.15);
          ctx.fillStyle = `rgba(34, 24, 26, ${(alpha * 0.48).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
        } else if (p.kind === "debris") {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(255, ${Math.round(130 - t * 80)}, 42, ${alpha.toFixed(3)})`;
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

      // 2. Colonnes de feu en éruption
      for (let i = 0; i < firePillars.length; i++) {
        const fp = firePillars[i];
        if (!fp.erupted) continue;
        if (fp.x < minX || fp.x > maxX || fp.y < minY || fp.y > maxY) continue;
        const total = fp.warnDur + fp.eruptDur + fp.fadeDur;
        const eruptAge = fp.age - fp.warnDur;
        const riseT = clamp(eruptAge / 0.25, 0, 1);
        const fadeOut = fp.age > fp.warnDur + fp.eruptDur
          ? clamp((total - fp.age) / fp.fadeDur, 0, 1)
          : 1;
        const h = fp.height * riseT;
        const sway = Math.sin(timeSec * 9.5 + i * 2.1) * 14;
        const w = fp.radius * (0.72 + 0.14 * Math.sin(timeSec * 16 + i)) * fadeOut;

        ctx.save();
        ctx.globalAlpha = fadeOut;
        const grad = ctx.createLinearGradient(fp.x, fp.y, fp.x + sway, fp.y - h);
        grad.addColorStop(0, "rgba(255, 248, 196, 0.95)");
        grad.addColorStop(0.28, "rgba(255, 132, 32, 0.88)");
        grad.addColorStop(0.7, "rgba(210, 42, 18, 0.62)");
        grad.addColorStop(1, "rgba(42, 18, 20, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(fp.x - w, fp.y);
        ctx.quadraticCurveTo(fp.x - w * 0.7 + sway * 0.4, fp.y - h * 0.55, fp.x + sway, fp.y - h);
        ctx.quadraticCurveTo(fp.x + w * 0.7 + sway * 0.4, fp.y - h * 0.55, fp.x + w, fp.y);
        ctx.closePath();
        ctx.fill();

        // Cœur blanc-jaune
        ctx.fillStyle = "rgba(255, 250, 210, 0.75)";
        ctx.beginPath();
        ctx.moveTo(fp.x - w * 0.42, fp.y);
        ctx.quadraticCurveTo(fp.x + sway * 0.3, fp.y - h * 0.42, fp.x + sway * 0.65, fp.y - h * 0.68);
        ctx.quadraticCurveTo(fp.x + w * 0.35, fp.y - h * 0.35, fp.x + w * 0.42, fp.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Météores en chute & flash d'explosion
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        if (!m.impacted) {
          const p = clamp(m.age / m.dur, 0, 1);
          const easeP = p * p;
          const x = lerp(m.sx, m.tx, easeP);
          const y = lerp(m.sy, m.ty, easeP);
          const tailT = Math.max(0, easeP - 0.24);
          const tx = lerp(m.sx, m.tx, tailT);
          const ty = lerp(m.sy, m.ty, tailT);

          // Traînée incandescente
          const tailGrad = ctx.createLinearGradient(x, y, tx, ty);
          tailGrad.addColorStop(0, "rgba(255, 246, 198, 0.96)");
          tailGrad.addColorStop(0.35, "rgba(255, 124, 34, 0.82)");
          tailGrad.addColorStop(1, "rgba(180, 32, 16, 0)");
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = m.radius * 0.46;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Noyau incandescent du météore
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
          // Boule de feu d'impact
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

      // 4. Éclairs cataclysmiques
      for (let i = 0; i < lightnings.length; i++) {
        const l = lightnings[i];
        if (l.x < minX || l.x > maxX || l.y < minY || l.y > maxY) continue;
        const t = clamp(l.age / l.life, 0, 1);
        const flicker = t < 0.25 ? 1 : (Math.sin(timeSec * 70 + i) > -0.25 ? (1 - t) * 1.15 : (1 - t) * 0.45);
        const alpha = clamp(flicker, 0, 1);
        const glowCol = l.hue === "crimson" ? "255, 78, 118" : "196, 118, 255";

        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        const traceBolt = () => {
          ctx.beginPath();
          ctx.moveTo(l.mainPts[0].dx, l.mainPts[0].dy);
          for (let j = 1; j < l.mainPts.length; j++) {
            ctx.lineTo(l.mainPts[j].dx, l.mainPts[j].dy);
          }
        };

        // Halo externe
        ctx.strokeStyle = `rgba(${glowCol}, ${(alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 14;
        traceBolt();
        ctx.stroke();

        // Arc intermédiaire
        ctx.strokeStyle = `rgba(${glowCol}, ${(alpha * 0.88).toFixed(3)})`;
        ctx.lineWidth = 5.5;
        traceBolt();
        ctx.stroke();

        // Cœur blanc électrique
        ctx.strokeStyle = `rgba(255, 250, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.4;
        traceBolt();
        ctx.stroke();

        // Ramifications
        ctx.strokeStyle = `rgba(${glowCol}, ${(alpha * 0.72).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        for (let f = 0; f < l.forks.length; f++) {
          const fk = l.forks[f];
          ctx.beginPath();
          ctx.moveTo(fk[0].dx, fk[0].dy);
          for (let j = 1; j < fk.length; j++) {
            ctx.lineTo(fk[j].dx, fk[j].dy);
          }
          ctx.stroke();
        }

        // Flash au point d'impact
        const impGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, l.radius * (1.2 + t * 0.6));
        impGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`);
        impGrad.addColorStop(0.4, `rgba(${glowCol}, ${(alpha * 0.65).toFixed(3)})`);
        impGrad.addColorStop(1, `rgba(${glowCol}, 0)`);
        ctx.fillStyle = impGrad;
        ctx.beginPath();
        ctx.arc(0, 0, l.radius * (1.2 + t * 0.6), 0, TAU);
        ctx.fill();

        ctx.restore();
      }

      ctx.restore();
    }

    // Passe ÉCRAN : cendres & braises volantes, vignette apocalyptique, flash d'impact & tremblement léger
    function drawOverlay(ctx, viewW, viewH, timeSec, env) {
      if (!ctx || !viewW || !viewH) return;
      const vp = getViewportInfo(env);
      const saver = isBatterySaver();
      ensureScreenEmbers(viewW, viewH, saver);

      ctx.save();

      // 1. Vignette atmosphérique apocalyptique (lueur cramoisie/ambre aux bords)
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 1.45);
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
      vig.addColorStop(0.68, `rgba(92, 20, 14, ${(0.08 + pulse * 0.04).toFixed(3)})`);
      vig.addColorStop(1, `rgba(148, 34, 16, ${(0.24 + pulse * 0.07).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      // 2. Braises incandescentes & cendres dérivantes (avec effet vitesse en pilotage)
      const speedLen = vp.isPiloting ? clamp(Math.hypot(vp.vx, vp.vy) * 0.022, 0, 18) : 0;
      const spdAngle = speedLen > 1 ? Math.atan2(-vp.vy, -vp.vx) : 0;
      const cosS = Math.cos(spdAngle);
      const sinS = Math.sin(spdAngle);

      for (let i = 0; i < screenEmbers.length; i++) {
        const e = screenEmbers[i];
        const flicker = e.isAsh ? 1 : (0.65 + 0.35 * Math.sin(timeSec * 8 + e.phase));
        const a = e.alpha * flicker;
        if (e.isAsh) {
          ctx.fillStyle = `rgba(42, 34, 38, ${a.toFixed(3)})`;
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

      // 3. Flash lumineux d'impact ou d'éclair
      if (flashAlpha > 0.008) {
        ctx.fillStyle = `rgba(${flashColor}, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // 4. Bordure de secousse sismique subtile lors des gros impacts
      if (shakeIntensity > 0.45 && !isReducedMotion()) {
        const sx = Math.sin(shakePhase) * shakeIntensity;
        const sy = Math.cos(shakePhase * 1.27) * shakeIntensity;
        const borderA = clamp(shakeIntensity / 14, 0, 1) * 0.22;
        ctx.strokeStyle = `rgba(255, 96, 42, ${borderA.toFixed(3)})`;
        ctx.lineWidth = 4 + shakeIntensity * 0.5;
        ctx.strokeRect(sx * 0.4, sy * 0.4, viewW, viewH);
      }

      ctx.restore();
    }

    // Retourne les zones actives pour affichage sur la minimap Planète
    function getActiveZones() {
      const out = [];
      for (let i = 0; i < meteors.length; i++) {
        out.push({ x: meteors[i].tx, y: meteors[i].ty, kind: "meteor", radius: meteors[i].radius });
      }
      for (let i = 0; i < craters.length; i++) {
        if (craters[i].age < craters[i].life * 0.75) {
          out.push({ x: craters[i].x, y: craters[i].y, kind: "crater", radius: craters[i].radius });
        }
      }
      for (let i = 0; i < rifts.length; i++) {
        out.push({ x: rifts[i].x, y: rifts[i].y, kind: "rift", radius: 70 });
      }
      for (let i = 0; i < firePillars.length; i++) {
        out.push({ x: firePillars[i].x, y: firePillars[i].y, kind: "pillar", radius: firePillars[i].radius });
      }
      return out;
    }

    function getShakeOffset() {
      if (shakeIntensity <= 0.2 || isReducedMotion()) return { x: 0, y: 0 };
      return {
        x: Math.sin(shakePhase) * shakeIntensity,
        y: Math.cos(shakePhase * 1.27) * shakeIntensity,
      };
    }

    return {
      update,
      drawWorldBefore,
      drawWorldAfter,
      drawOverlay,
      applyWrapShift,
      getActiveZones,
      getShakeOffset,
      reset,
    };
  }

  window.AssemblageIntegratorApocalypse = {
    create: createApocalypseSystem,
  };
})();
