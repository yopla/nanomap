// Moteur partagé Course 2D + variantes de conduite inspirées d'Assemblage (games/course_dino/art.js)
(function () {
  const OUTLINE = "#180d10";

  const VEHICLE_PRESETS = {
    kart: {
      id: "kart", name: "Karting Arcade",
      maxSpeed: 285, acceleration: 360, turnSpeed: 4.1,
      traction: 0.84, driftFactor: 0.86, naturalFriction: 0.985, mass: 0.8,
      color: "#38d6ff", accent: "#0f172a", length: 34, width: 22, livery: "stripes"
    },
    sport_gt: {
      id: "sport_gt", name: "Sport GT",
      maxSpeed: 315, acceleration: 330, turnSpeed: 3.6,
      traction: 0.78, driftFactor: 0.82, naturalFriction: 0.988, mass: 1.2,
      color: "#268cf2", accent: "#191919", length: 40, width: 23, livery: "chevron"
    },
    drift: {
      id: "drift", name: "Drift Machine",
      maxSpeed: 300, acceleration: 370, turnSpeed: 4.3,
      traction: 0.48, driftFactor: 0.62, naturalFriction: 0.987, mass: 1.0,
      color: "#fa8c19", accent: "#191919", length: 38, width: 22, livery: "stripes"
    },
    f1: {
      id: "f1", name: "Monoplace F1",
      maxSpeed: 345, acceleration: 460, turnSpeed: 4.6,
      traction: 0.93, driftFactor: 0.94, naturalFriction: 0.99, mass: 0.7,
      color: "#26d966", accent: "#0d0d0d", length: 44, width: 22, livery: "neon"
    },
    truck: {
      id: "truck", name: "Poids Lourd",
      maxSpeed: 255, acceleration: 220, turnSpeed: 2.7,
      traction: 0.86, driftFactor: 0.84, naturalFriction: 0.982, mass: 2.2,
      color: "#8059bf", accent: "#261b3a", length: 48, width: 26, livery: "classic"
    },
    hovercraft: {
      id: "hovercraft", name: "Aéroglisseur",
      maxSpeed: 305, acceleration: 320, turnSpeed: 4.0,
      traction: 0.14, driftFactor: 0.22, naturalFriction: 0.993, mass: 0.9,
      color: "#33d9d9", accent: "#194d66", length: 36, width: 26, livery: "neon"
    },
    micro_rc: {
      id: "micro_rc", name: "Micro RC",
      maxSpeed: 360, acceleration: 420, turnSpeed: 5.2,
      traction: 0.86, driftFactor: 0.88, naturalFriction: 0.978, mass: 0.45,
      color: "#f2d926", accent: "#191919", length: 28, width: 18, livery: "chevron"
    }
  };

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function needsBottomDeck(controlType) {
    return controlType === "steering_wheel"
      || controlType === "slider_tilt"
      || controlType === "buttons_dpad"
      || controlType === "joystick";
  }

  function buildTrack(W, H, safeTop, trackStyle, trackWidth, controlType, cameraRotates) {
    const top = Math.max(108, Number(safeTop) || 108);
    const bottomDeck = needsBottomDeck(controlType) ? 108 : 22;
    const halfBand = Math.max(28, (trackWidth || 84) * 0.5);
    const cx = W * 0.5;
    let rx, ry, cy;

    if (cameraRotates) {
      // Circuit plus vaste pour la caméra rotative qui suit le véhicule
      rx = Math.max(210, Math.min(340, Math.max(W, H) * 0.42));
      ry = Math.max(170, Math.min(270, Math.max(W, H) * 0.34));
      cy = H * 0.5;
    } else {
      const topLimit = top + 28 + halfBand;
      const botLimit = H - bottomDeck - halfBand;
      const availHalfY = Math.max(48, (botLimit - topLimit) * 0.5);
      const availHalfX = Math.max(70, W * 0.5 - 24 - halfBand);
      rx = Math.min(W * 0.36, availHalfX);
      ry = Math.min(H * 0.29, availHalfY);
      cy = Math.max(topLimit + ry, (topLimit + botLimit) * 0.5);
    }

    const N = 96;
    const pts = [];
    for (let i = 0; i < N; i++) {
      // Départ en haut (-PI/2) dans le sens horaire
      const t = -Math.PI * 0.5 + (i / N) * Math.PI * 2;
      let mod = 1.0;
      if (trackStyle === "classic") {
        mod = 1.0 + 0.12 * Math.cos(2 * t) - 0.09 * Math.sin(3 * t);
      } else if (trackStyle === "technical") {
        mod = 1.0 + 0.18 * Math.cos(2 * t) + 0.08 * Math.sin(4 * t);
      }
      pts.push({
        x: cx + Math.cos(t) * rx * mod,
        y: cy + Math.sin(t) * ry * mod,
        t
      });
    }
    const startPt = pts[0];
    const nextPt = pts[1];
    const startAngle = Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x);
    return { cx, cy, rx, ry, top, bottomDeck, pts, startAngle, halfBand };
  }

  function findClosestTrackIndex(pts, x, y) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const dx = x - pts[i].x;
      const dy = y - pts[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return { idx: bestIdx, dist: Math.sqrt(bestD2) };
  }

  function getWidgetLayout(W, H, controlType) {
    if (controlType === "steering_wheel") {
      return { cx: W * 0.5, cy: H - 58, r: 44 };
    }
    if (controlType === "joystick") {
      return { cx: W * 0.5, cy: H - 60, r: 44 };
    }
    if (controlType === "slider_tilt") {
      const w = Math.min(340, W - 56);
      return { x: W * 0.5 - w * 0.5, y: H - 54, w, h: 36 };
    }
    if (controlType === "buttons_dpad") {
      const btnW = Math.min(116, W * 0.27);
      const btnH = 62;
      const y = H - btnH - 16;
      return {
        left: { x: 18, y, w: btnW, h: btnH },
        right: { x: W - 18 - btnW, y, w: btnW, h: btnH },
        boost: { x: W * 0.5 - 46, y: y + 6, w: 92, h: btnH - 12 }
      };
    }
    return {};
  }

  function createMicrogame(cfg) {
    const vehicle = Object.assign(
      {},
      VEHICLE_PRESETS[cfg.vehicle || "kart"] || VEHICLE_PRESETS.kart,
      cfg.vehicleOverride || {}
    );
    const controlType = cfg.controlType || "follow_finger";
    const trackStyle = cfg.trackStyle || "oval";
    const cameraRotates = Boolean(cfg.cameraRotates);
    const trackWidth = Number(cfg.trackWidth) || (cameraRotates ? 116 : 86);
    const nWayDirections = Math.max(4, Number(cfg.nWayDirections) || 8);
    const speedMult = Number(cfg.speedMultiplier) || 1.0;

    return {
      defaultWin: false,
      config: cfg,
      init(env) {
        const W = env.W || 600;
        const H = env.H || 600;
        const safeTop = Math.max(108, Number(env.safeTop) || 108);
        const speedScale = Math.min(1.25, Math.max(0.85, Number(env.speed) || 1.0));
        const tr = buildTrack(W, H, safeTop, trackStyle, trackWidth, controlType, cameraRotates);
        const p0 = tr.pts[0];
        const dinoIdxs = [
          Math.floor(tr.pts.length * 0.26),
          Math.floor(tr.pts.length * 0.54),
          Math.floor(tr.pts.length * 0.80)
        ];
        return {
          W, H, safeTop,
          controlType,
          trackStyle,
          cameraRotates,
          trackWidth,
          nWayDirections,
          speedMult: speedMult * speedScale,
          vehicle,
          modeLabel: cfg.modeLabel || controlType,
          bgTop: cfg.bgTop || "#161a24",
          bgBot: cfg.bgBot || "#0c1018",
          trackColor: cfg.trackColor || "#3b4659",
          curbColor: cfg.curbColor || "#facc15",
          tr,
          x: p0.x,
          y: p0.y,
          vx: Math.cos(tr.startAngle) * (controlType === "slingshot" ? 110 : 70),
          vy: Math.sin(tr.startAngle) * (controlType === "slingshot" ? 110 : 70),
          angle: tr.startAngle,
          steerInput: 0,
          throttleInput: 0,
          isDrifting: false,
          onTrack: true,
          boostTimer: 0,
          boostCd: 0,
          wheelAngle: 0,
          sliderVal: 0,
          joyDx: 0,
          joyDy: 0,
          joyActive: false,
          nWayOrigin: null,
          nWayCur: null,
          nWaySector: -1,
          slingPulling: false,
          slingStartX: 0,
          slingStartY: 0,
          slingPullX: 0,
          slingPullY: 0,
          slingShots: 0,
          splitSide: 0,
          dpadSide: 0,
          closestIdx: 0,
          maxIdxReached: 0,
          passedHalf: false,
          dinos: dinoIdxs.map((idx) => ({ idx, got: false })),
          savedCount: 0,
          skids: [],
          sparks: [],
          time: 0
        };
      },

      resize(s, W, H) {
        const oldTr = s.tr;
        const relX = (s.x - oldTr.cx) / Math.max(1, oldTr.rx);
        const relY = (s.y - oldTr.cy) / Math.max(1, oldTr.ry);
        s.W = W;
        s.H = H;
        s.tr = buildTrack(W, H, s.safeTop, s.trackStyle, s.trackWidth, s.controlType, s.cameraRotates);
        s.x = s.tr.cx + relX * s.tr.rx;
        s.y = s.tr.cy + relY * s.tr.ry;
      },

      update(dt, s, input, api) {
        s.time += dt;
        const v = s.vehicle;
        const maxSpd = v.maxSpeed * s.speedMult;

        if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
        if (s.boostCd > 0) s.boostCd = Math.max(0, s.boostCd - dt);
        if ((input.justKeys.action || input.justRightDown) && s.boostCd <= 0 && s.controlType !== "slingshot") {
          s.boostTimer = 0.75;
          s.boostCd = 2.0;
          if (api.audio) api.audio.playTick();
        }

        let steer = 0;
        let throttle = 0;
        let targetAng = null;
        let simDt = dt;

        // Clavier toujours supporté en complément
        if (input.keys.left) steer -= 1;
        if (input.keys.right) steer += 1;
        if (input.keys.up) throttle += 1;
        if (input.keys.down) throttle -= 0.6;

        s.splitSide = 0;
        s.dpadSide = 0;

        const W = api.W || s.W;
        const H = api.H || s.H;
        const layout = getWidgetLayout(W, H, s.controlType);

        if (s.controlType === "follow_finger") {
          throttle = Math.max(throttle, 0.72);
          if (input.down) {
            const dx = input.x - s.x;
            const dy = input.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 14) {
              const tAng = Math.atan2(dy, dx);
              const diff = wrapAngle(tAng - s.angle);
              steer = clamp(diff * 2.2, -1, 1);
              throttle = clamp(dist / 130, 0.45, 1.0);
            }
          }
        } else if (s.controlType === "split_touch") {
          throttle = Math.max(throttle, 0.92);
          if (input.down) {
            if (input.x < W * 0.5) {
              steer = -1;
              s.splitSide = -1;
            } else {
              steer = 1;
              s.splitSide = 1;
            }
          }
        } else if (s.controlType === "steering_wheel") {
          throttle = Math.max(throttle, 0.88);
          if (input.down) {
            const dx = input.x - layout.cx;
            const dy = input.y - layout.cy;
            const dist = Math.hypot(dx, dy);
            if (dist > 6) {
              // Angle par rapport au haut du volant (-PI/2)
              const raw = wrapAngle(Math.atan2(dy, dx) + Math.PI * 0.5);
              steer = clamp(raw / 1.15, -1, 1);
            } else {
              steer = clamp(dx / 40, -1, 1);
            }
          }
          s.wheelAngle += (steer * 1.45 - s.wheelAngle) * Math.min(1, dt * 14);
        } else if (s.controlType === "slider_tilt") {
          throttle = Math.max(throttle, 0.86);
          if (input.down) {
            const norm = ((input.x - layout.x) / Math.max(1, layout.w)) * 2 - 1;
            s.sliderVal = clamp(norm, -1, 1);
            steer = s.sliderVal;
          } else if (steer !== 0) {
            s.sliderVal = steer;
          } else {
            s.sliderVal *= Math.pow(0.08, dt);
          }
        } else if (s.controlType === "buttons_dpad") {
          throttle = Math.max(throttle, 0.90);
          if (input.down) {
            const bBoost = layout.boost;
            if (input.x >= bBoost.x && input.x <= bBoost.x + bBoost.w && input.y >= bBoost.y && input.y <= bBoost.y + bBoost.h) {
              if (s.boostCd <= 0) {
                s.boostTimer = 0.75;
                s.boostCd = 2.0;
                if (api.audio) api.audio.playTick();
              }
            } else if (input.x < W * 0.5) {
              steer = -1;
              s.dpadSide = -1;
            } else {
              steer = 1;
              s.dpadSide = 1;
            }
          }
        } else if (s.controlType === "joystick") {
          if (input.down) {
            const dx = input.x - layout.cx;
            const dy = input.y - layout.cy;
            const dist = Math.hypot(dx, dy);
            const maxR = layout.r;
            const clamped = Math.min(maxR, dist);
            const ang = Math.atan2(dy, dx);
            s.joyDx = Math.cos(ang) * clamped;
            s.joyDy = Math.sin(ang) * clamped;
            s.joyActive = true;
            if (dist > 8) {
              targetAng = ang;
              throttle = clamp(dist / maxR, 0.45, 1.0);
            }
          } else {
            s.joyDx *= Math.pow(0.01, dt);
            s.joyDy *= Math.pow(0.01, dt);
            s.joyActive = false;
            if (steer !== 0 || throttle !== 0) {
              throttle = Math.max(throttle, 0.85);
            } else {
              throttle = 0.35;
            }
          }
        } else if (s.controlType === "floating_n_way") {
          const count = s.nWayDirections;
          const stepAng = (Math.PI * 2) / count;
          if (input.justDown) {
            s.nWayOrigin = { x: input.x, y: input.y };
            s.nWayCur = { x: input.x, y: input.y };
            s.nWaySector = -1;
          }
          if (input.down && s.nWayOrigin) {
            s.nWayCur = { x: input.x, y: input.y };
            const dx = input.x - s.nWayOrigin.x;
            const dy = input.y - s.nWayOrigin.y;
            const dist = Math.hypot(dx, dy);
            if (dist >= 14) {
              const rawAng = Math.atan2(dy, dx);
              const k = Math.round(rawAng / stepAng);
              s.nWaySector = ((k % count) + count) % count;
              targetAng = k * stepAng;
              throttle = clamp(dist / 74, 0.55, 1.0);
            }
          } else {
            s.nWayOrigin = null;
            s.nWayCur = null;
            s.nWaySector = -1;
            if (input.keys.left || input.keys.right || input.keys.up || input.keys.down) {
              const kx = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
              const ky = (input.keys.down ? 1 : 0) - (input.keys.up ? 1 : 0);
              if (kx !== 0 || ky !== 0) {
                const rawAng = Math.atan2(ky, kx);
                const k = Math.round(rawAng / stepAng);
                targetAng = k * stepAng;
                throttle = 0.95;
              }
            }
          }
        } else if (s.controlType === "slingshot") {
          if (input.justDown) {
            s.slingPulling = true;
            s.slingStartX = input.x;
            s.slingStartY = input.y;
            s.slingPullX = 0;
            s.slingPullY = 0;
          }
          if (s.slingPulling && input.down) {
            // Tire en arrière -> lance vers l'opposé
            const dx = s.slingStartX - input.x;
            const dy = s.slingStartY - input.y;
            const maxPull = 140;
            const d = Math.hypot(dx, dy);
            if (d > maxPull) {
              s.slingPullX = (dx / d) * maxPull;
              s.slingPullY = (dy / d) * maxPull;
            } else {
              s.slingPullX = dx;
              s.slingPullY = dy;
            }
            if (d > 8) {
              s.angle = Math.atan2(s.slingPullY, s.slingPullX);
            }
            simDt = dt * 0.25; // Ralenti de visée comme dans Assemblage
          } else if (s.slingPulling && !input.down) {
            const d = Math.hypot(s.slingPullX, s.slingPullY);
            if (d > 10) {
              const ratio = Math.pow(clamp(d / 140, 0, 1), 1.1);
              const impulse = 190 + ratio * 490 * s.speedMult;
              const ang = Math.atan2(s.slingPullY, s.slingPullX);
              s.vx = Math.cos(ang) * impulse;
              s.vy = Math.sin(ang) * impulse;
              s.angle = ang;
              s.slingShots += 1;
              if (api.audio) api.audio.playTick();
              for (let i = 0; i < 10; i++) {
                const a = ang + Math.PI + (Math.random() - 0.5) * 0.9;
                const sp = 60 + Math.random() * 140;
                s.sparks.push({ x: s.x, y: s.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, color: "#fde047" });
              }
            }
            s.slingPulling = false;
            s.slingPullX = 0;
            s.slingPullY = 0;
          }
          // Fallback clavier en mode fronde
          if (steer !== 0) s.angle += steer * 3.6 * dt;
          if (input.justKeys.action || input.justKeys.up) {
            const imp = 460 * s.speedMult;
            s.vx = Math.cos(s.angle) * imp;
            s.vy = Math.sin(s.angle) * imp;
            if (api.audio) api.audio.playTick();
          }
        }

        // Application direction / physique
        if (s.controlType !== "slingshot") {
          if (targetAng !== null) {
            const diff = wrapAngle(targetAng - s.angle);
            const maxTurn = v.turnSpeed * 1.45 * simDt;
            s.angle = wrapAngle(s.angle + clamp(diff * 8 * simDt, -maxTurn, maxTurn));
            steer = clamp(diff * 1.8, -1, 1);
          } else {
            s.angle = wrapAngle(s.angle + steer * v.turnSpeed * simDt);
          }

          const boostMult = s.boostTimer > 0 ? 1.42 : 1.0;
          const offTrackMult = s.onTrack ? 1.0 : 0.72;
          const accel = v.acceleration * s.speedMult * boostMult * offTrackMult;

          const fx = Math.cos(s.angle);
          const fy = Math.sin(s.angle);
          s.vx += fx * throttle * accel * simDt;
          s.vy += fy * throttle * accel * simDt;

          // Décomposition vitesse longitudinale / latérale (physique traction / drift Assemblage)
          let fwd = s.vx * fx + s.vy * fy;
          let lat = -s.vx * fy + s.vy * fx;

          const curTraction = (Math.abs(steer) > 0.55 && v.driftFactor < v.traction) ? v.driftFactor : v.traction;
          const latKeep = Math.pow(Math.max(0.02, 1.0 - curTraction), simDt * 8.5);
          lat *= latKeep;

          const cap = maxSpd * boostMult * offTrackMult;
          fwd = clamp(fwd, -cap * 0.4, cap);

          s.vx = fx * fwd - fy * lat;
          s.vy = fy * fwd + fx * lat;

          const fric = Math.pow(v.naturalFriction, simDt * 60);
          s.vx *= fric;
          s.vy *= fric;

          s.isDrifting = Math.abs(lat) > 42 && Math.hypot(s.vx, s.vy) > 95;
        } else {
          // Physique fronde : glisse + friction douce
          const fric = Math.pow(0.982, simDt * 60);
          s.vx *= fric;
          s.vy *= fric;
          const spd = Math.hypot(s.vx, s.vy);
          if (spd > 20 && !s.slingPulling) {
            s.angle = Math.atan2(s.vy, s.vx);
          }
          s.isDrifting = false;
        }

        s.steerInput = steer;
        s.throttleInput = throttle;

        // Intégration position + rebonds bords
        s.x += s.vx * simDt;
        s.y += s.vy * simDt;

        if (!s.cameraRotates) {
          const minX = 18;
          const maxX = W - 18;
          const minY = s.tr.top + 14;
          const maxY = H - s.tr.bottomDeck - 10;
          const bounce = s.controlType === "slingshot" ? 0.78 : 0.35;
          if (s.x < minX) { s.x = minX; s.vx = Math.abs(s.vx) * bounce; }
          if (s.x > maxX) { s.x = maxX; s.vx = -Math.abs(s.vx) * bounce; }
          if (s.y < minY) { s.y = minY; s.vy = Math.abs(s.vy) * bounce; }
          if (s.y > maxY) { s.y = maxY; s.vy = -Math.abs(s.vy) * bounce; }
        } else {
          // En caméra rotative, borne souple autour du circuit
          const maxR = Math.max(s.tr.rx, s.tr.ry) + s.tr.halfBand + 110;
          const dx = s.x - s.tr.cx;
          const dy = s.y - s.tr.cy;
          const d = Math.hypot(dx, dy);
          if (d > maxR) {
            s.x = s.tr.cx + (dx / d) * maxR;
            s.y = s.tr.cy + (dy / d) * maxR;
            s.vx *= 0.6;
            s.vy *= 0.6;
          }
        }

        // Traces de drift & étincelles
        if (s.isDrifting || s.boostTimer > 0) {
          const perpX = -Math.sin(s.angle) * (v.width * 0.34);
          const perpY = Math.cos(s.angle) * (v.width * 0.34);
          const backX = -Math.cos(s.angle) * (v.length * 0.38);
          const backY = -Math.sin(s.angle) * (v.length * 0.38);
          s.skids.push({ x: s.x + backX + perpX, y: s.y + backY + perpY, life: 0.75 });
          s.skids.push({ x: s.x + backX - perpX, y: s.y + backY - perpY, life: 0.75 });
          if (s.skids.length > 90) s.skids.splice(0, s.skids.length - 90);
          if (Math.random() < 0.55) {
            s.sparks.push({
              x: s.x + backX,
              y: s.y + backY,
              vx: -s.vx * 0.25 + (Math.random() - 0.5) * 70,
              vy: -s.vy * 0.25 + (Math.random() - 0.5) * 70,
              life: 0.28,
              color: s.boostTimer > 0 ? "#38bdf8" : "#fb923c"
            });
          }
        }
        for (let i = s.skids.length - 1; i >= 0; i--) {
          s.skids[i].life -= dt;
          if (s.skids[i].life <= 0) s.skids.splice(i, 1);
        }
        for (let i = s.sparks.length - 1; i >= 0; i--) {
          const sp = s.sparks[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          if (sp.life <= 0) s.sparks.splice(i, 1);
        }

        // Progression sur le circuit
        const cl = findClosestTrackIndex(s.tr.pts, s.x, s.y);
        s.closestIdx = cl.idx;
        s.onTrack = cl.dist <= s.tr.halfBand * 1.08;
        const N = s.tr.pts.length;

        if (cl.idx > N * 0.38 && cl.idx < N * 0.68) {
          s.passedHalf = true;
        }
        if (s.passedHalf && (cl.idx >= N - 5 || cl.idx <= 5) && cl.dist <= s.tr.halfBand * 1.45) {
          api.win(cfg.winMsg || "Tour bouclé !");
          return;
        }

        // Ramassage des dinos sur la piste
        for (const d of s.dinos) {
          if (d.got) continue;
          const pt = s.tr.pts[d.idx];
          if (Math.hypot(s.x - pt.x, s.y - pt.y) < 34) {
            d.got = true;
            s.savedCount += 1;
            if (api.audio) api.audio.playCoin();
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * Math.PI * 2;
              s.sparks.push({ x: pt.x, y: pt.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: 0.4, color: "#4ade80" });
            }
          }
        }
      },

      draw(ctx, s, api) {
        drawRaceScene(ctx, s, api);
      }
    };
  }

  function drawCar(ctx, v, boostActive, isHovercraft, time) {
    const hw = v.length * 0.5;
    const hh = v.width * 0.5;

    if (isHovercraft) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 214, 255, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw + 5 + Math.sin(time * 12) * 2, hh + 5 + Math.sin(time * 12) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Flamme turbo
    if (boostActive) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(-hw, -hh * 0.45);
      ctx.lineTo(-hw - 16 - Math.random() * 8, 0);
      ctx.lineTo(-hw, hh * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    // Roues (sauf aéroglisseur)
    if (!isHovercraft) {
      ctx.fillStyle = "#111827";
      const rw = Math.max(7, v.length * 0.22);
      const rh = 4.5;
      ctx.fillRect(hw * 0.25, -hh - 2.5, rw, rh);
      ctx.fillRect(hw * 0.25, hh - 2, rw, rh);
      ctx.fillRect(-hw * 0.72, -hh - 2.5, rw, rh);
      ctx.fillRect(-hw * 0.72, hh - 2, rw, rh);
    }

    // Carrosserie
    ctx.fillStyle = v.color;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, v.length, v.width, isHovercraft ? 12 : 6);
    ctx.fill();
    ctx.stroke();

    // Livrée
    if (v.livery === "stripes") {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(-hw + 3, -3.5, v.length - 6, 2.5);
      ctx.fillRect(-hw + 3, 1.5, v.length - 6, 2.5);
    } else if (v.livery === "chevron") {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, -hh + 4);
      ctx.lineTo(hw - 5, 0);
      ctx.lineTo(-2, hh - 4);
      ctx.stroke();
    } else if (v.livery === "neon") {
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw + 3, -hh + 3, v.length - 6, v.width - 6);
    }

    // Pare-brise / cockpit
    ctx.fillStyle = v.accent || "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-2, -hh * 0.62, hw * 0.62, hh * 1.24, 4);
    ctx.fill();
  }

  function drawTrackWorld(ctx, s, api) {
    const pts = s.tr.pts;
    if (!pts || pts.length < 3) return;

    // Bordure extérieure (vibreurs)
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = s.trackWidth + 14;
    ctx.stroke();

    ctx.strokeStyle = s.curbColor;
    ctx.lineWidth = s.trackWidth + 6;
    ctx.setLineDash([14, 14]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Asphalte
    ctx.strokeStyle = s.trackColor;
    ctx.lineWidth = s.trackWidth;
    ctx.stroke();

    // Ligne centrale pointillée
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 14]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ligne départ / arrivée (damier au point 0)
    const p0 = pts[0];
    const p1 = pts[1];
    const tang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    ctx.save();
    ctx.translate(p0.x, p0.y);
    ctx.rotate(tang + Math.PI * 0.5);
    const half = s.trackWidth * 0.5;
    const sq = 8;
    for (let y = -half; y < half; y += sq) {
      const idx = Math.floor((y + half) / sq);
      ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : "#111827";
      ctx.fillRect(-sq, y, sq, Math.min(sq, half - y));
      ctx.fillStyle = idx % 2 === 0 ? "#111827" : "#ffffff";
      ctx.fillRect(0, y, sq, Math.min(sq, half - y));
    }
    // Flèche de sens sur la piste
    ctx.fillStyle = s.passedHalf ? "#4ade80" : "#facc15";
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(10, -8);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Traces de drift
    for (const sk of s.skids) {
      ctx.fillStyle = `rgba(15, 23, 42, ${Math.max(0, sk.life * 0.55)})`;
      ctx.beginPath();
      ctx.arc(sk.x, sk.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dinos à évacuer
    for (const d of s.dinos) {
      if (d.got) continue;
      const pt = pts[d.idx];
      ctx.save();
      ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 20 + Math.sin(s.time * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
        window.DinoAlienVisuals.drawDino(ctx, pt.x, pt.y, { scale: 0.56, time: s.time });
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Visée élastique / fronde
    if (s.controlType === "slingshot" && s.slingPulling) {
      const pullDist = Math.hypot(s.slingPullX, s.slingPullY);
      if (pullDist > 6) {
        const ratio = clamp(pullDist / 140, 0, 1);
        ctx.save();
        // Élastique tiré derrière la voiture
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.slingPullX * 0.75, s.y - s.slingPullY * 0.75);
        ctx.stroke();
        // Trajectoire prédictive devant
        ctx.strokeStyle = ratio > 0.75 ? "#fb7185" : "#38bdf8";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.slingPullX * 1.45, s.y + s.slingPullY * 1.45);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Étincelles
    for (const sp of s.sparks) {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = clamp(sp.life * 2.5, 0, 1);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Véhicule
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    drawCar(ctx, s.vehicle, s.boostTimer > 0, s.vehicle.id === "hovercraft", s.time);
    ctx.restore();
  }

  function drawControlWidget(ctx, s, W, H) {
    const layout = getWidgetLayout(W, H, s.controlType);

    if (s.controlType === "split_touch") {
      // Zones gauche / droite subtiles
      ctx.save();
      ctx.fillStyle = s.splitSide < 0 ? "rgba(56, 214, 255, 0.16)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(0, s.tr.top, W * 0.5, H - s.tr.top);
      ctx.fillStyle = s.splitSide > 0 ? "rgba(56, 214, 255, 0.16)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(W * 0.5, s.tr.top, W * 0.5, H - s.tr.top);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(W * 0.5, s.tr.top + 12);
      ctx.lineTo(W * 0.5, H - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "900 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = s.splitSide < 0 ? "#38bdf8" : "rgba(255,255,255,0.28)";
      ctx.fillText("◀", W * 0.14, H - 28);
      ctx.fillStyle = s.splitSide > 0 ? "#38bdf8" : "rgba(255,255,255,0.28)";
      ctx.fillText("▶", W * 0.86, H - 28);
      ctx.restore();
    } else if (s.controlType === "steering_wheel") {
      ctx.save();
      ctx.translate(layout.cx, layout.cy);
      // Fond semi-transparent
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.beginPath();
      ctx.arc(0, 0, layout.r + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(s.wheelAngle);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, layout.r, 0, Math.PI * 2);
      ctx.stroke();
      // Repère haut rouge
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, layout.r, -Math.PI * 0.5 - 0.28, -Math.PI * 0.5 + 0.28);
      ctx.stroke();
      // Branches du volant
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-layout.r + 4, 0);
      ctx.lineTo(layout.r - 4, 0);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, layout.r - 4);
      ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (s.controlType === "joystick") {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = s.joyActive ? "#fa8c19" : "rgba(255,255,255,0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(layout.cx, layout.cy, layout.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fa8c19";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(layout.cx + s.joyDx, layout.cy + s.joyDy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (s.controlType === "slider_tilt") {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      ctx.strokeStyle = "rgba(192, 132, 252, 0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(layout.x, layout.y - 16, layout.w, 32, 16);
      ctx.fill();
      ctx.stroke();
      // Repère central
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(layout.x + layout.w * 0.5, layout.y - 12);
      ctx.lineTo(layout.x + layout.w * 0.5, layout.y + 12);
      ctx.stroke();
      // Curseur
      const kx = layout.x + (s.sliderVal * 0.5 + 0.5) * layout.w;
      ctx.fillStyle = "#c084fc";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(kx, layout.y, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (s.controlType === "buttons_dpad") {
      const drawBtn = (b, txt, active, accent) => {
        ctx.save();
        ctx.fillStyle = active ? accent : "rgba(15, 23, 42, 0.85)";
        ctx.strokeStyle = active ? "#ffffff" : accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? "#0f172a" : "#f8fafc";
        ctx.font = "900 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(txt, b.x + b.w * 0.5, b.y + b.h * 0.62);
        ctx.restore();
      };
      drawBtn(layout.left, "◀", s.dpadSide < 0, "#38bdf8");
      drawBtn(layout.right, "▶", s.dpadSide > 0, "#38bdf8");
      drawBtn(layout.boost, s.boostCd <= 0 ? "⚡" : "…", s.boostTimer > 0, "#facc15");
    } else if (s.controlType === "floating_n_way" && s.nWayOrigin) {
      const ox = s.nWayOrigin.x;
      const oy = s.nWayOrigin.y;
      const r = 56;
      const count = s.nWayDirections;
      const step = (Math.PI * 2) / count;
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.68)";
      ctx.strokeStyle = "#33d9d9";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < count; i++) {
        const a0 = i * step - step * 0.5;
        const a1 = a0 + step;
        if (i === s.nWaySector) {
          ctx.fillStyle = "rgba(51, 217, 217, 0.42)";
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.arc(ox, oy, r, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(51, 217, 217, 0.28)";
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a0) * r, oy + Math.sin(a0) * r);
        ctx.stroke();
      }
      if (s.nWayCur) {
        ctx.fillStyle = "#33d9d9";
        ctx.beginPath();
        ctx.arc(s.nWayCur.x, s.nWayCur.y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawRaceScene(ctx, s, api) {
    const W = api.W || s.W;
    const H = api.H || s.H;
    const top = Math.max(108, Number(api.safeTop || s.safeTop) || 108);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, s.bgTop);
    grad.addColorStop(1, s.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (s.cameraRotates) {
      ctx.translate(W * 0.5, (top + (H - s.tr.bottomDeck)) * 0.52);
      ctx.rotate(-s.angle - Math.PI * 0.5);
      ctx.translate(-s.x, -s.y);
    }
    drawTrackWorld(ctx, s, api);
    ctx.restore();

    drawControlWidget(ctx, s, W, H);

    // Mini badge de mode & progression en haut
    ctx.save();
    ctx.font = "900 15px Fredoka, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#fef08a";
    const statusTxt = s.passedHalf ? "🏁 File vers l'arrivée !" : "🏎️ " + s.modeLabel;
    ctx.fillText(statusTxt + "   🦕 " + s.savedCount + "/3", 20, Math.round(top + 20));
    if (s.isDrifting) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#fb923c";
      ctx.fillText("🔥 DRIFT !", W - 20, Math.round(top + 20));
    } else if (s.boostTimer > 0) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("⚡ TURBO !", W - 20, Math.round(top + 20));
    }
    ctx.restore();
  }

  window.CourseDinoEngine = {
    VEHICLE_PRESETS,
    createMicrogame,
    drawRaceScene,
    getWidgetLayout
  };
})();
