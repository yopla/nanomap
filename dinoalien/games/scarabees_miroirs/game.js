// Scarabées Miroirs — Laser Ricochet (games/scarabees_miroirs/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 540;
  const VH = 420;
  const EMITTER_X = VW * 0.5;
  const EMITTER_Y = VH - 28;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(180, s.H - playTop - 14);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, playTop, scale, ox, oy };
  }

  function distPointSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function getScarabMirrorSeg(sc) {
    const nx = Math.cos(sc.facing);
    const ny = Math.sin(sc.facing);
    const tx = -ny;
    const ty = nx;
    const cx = sc.x + nx * 14;
    const cy = sc.y + ny * 14;
    const halfW = 24;
    return {
      ax: cx - tx * halfW,
      ay: cy - ty * halfW,
      bx: cx + tx * halfW,
      by: cy + ty * halfW,
      nx,
      ny
    };
  }

  function traceRay(s, startX, startY, startAng, maxBounces) {
    const pts = [{ x: startX, y: startY }];
    const hitScarabs = [];
    let ox = startX;
    let oy = startY;
    let dx = Math.cos(startAng);
    let dy = Math.sin(startAng);

    const walls = [
      { x0: 10, y0: 10, x1: VW - 10, y1: 10, nx: 0, ny: 1 },
      { x0: VW - 10, y0: 10, x1: VW - 10, y1: VH - 10, nx: -1, ny: 0 },
      { x0: VW - 10, y0: VH - 10, x1: 10, y1: VH - 10, nx: 0, ny: -1 },
      { x0: 10, y0: VH - 10, x1: 10, y1: 10, nx: 1, ny: 0 }
    ];

    for (let b = 0; b <= maxBounces; b++) {
      let bestT = 900;
      let hitNx = 0;
      let hitNy = 0;
      let hitKind = "none";
      let hitScarab = null;

      // Murs de l'arène
      for (const w of walls) {
        const sx = w.x1 - w.x0;
        const sy = w.y1 - w.y0;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-6) continue;
        const t = ((w.x0 - ox) * sy - (w.y0 - oy) * sx) / denom;
        const u = ((w.x0 - ox) * dy - (w.y0 - oy) * dx) / denom;
        if (t > 2 && t < bestT && u >= 0 && u <= 1) {
          bestT = t;
          hitNx = w.nx;
          hitNy = w.ny;
          hitKind = "wall";
          hitScarab = null;
        }
      }

      // Blocs d'obsidienne absorbants (slab ray-AABB)
      for (const blk of s.blocks) {
        const invX = dx !== 0 ? 1 / dx : 1e9;
        const invY = dy !== 0 ? 1 / dy : 1e9;
        const tx1 = (blk.x - ox) * invX;
        const tx2 = (blk.x + blk.w - ox) * invX;
        const ty1 = (blk.y - oy) * invY;
        const ty2 = (blk.y + blk.h - oy) * invY;
        const tmin = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
        const tmax = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
        if (tmax >= Math.max(2, tmin) && tmin > 2 && tmin < bestT) {
          bestT = tmin;
          hitKind = "absorb";
          hitScarab = null;
        }
      }

      // Carapaces réfléchissantes des scarabées-miroirs
      for (const sc of s.scarabs) {
        const seg = getScarabMirrorSeg(sc);
        const sx = seg.bx - seg.ax;
        const sy = seg.by - seg.ay;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-6) continue;
        const t = ((seg.ax - ox) * sy - (seg.ay - oy) * sx) / denom;
        const u = ((seg.ax - ox) * dy - (seg.ay - oy) * dx) / denom;
        if (t > 2 && t < bestT && u >= 0 && u <= 1) {
          bestT = t;
          hitNx = seg.nx;
          hitNy = seg.ny;
          if (hitNx * dx + hitNy * dy > 0) {
            hitNx = -hitNx;
            hitNy = -hitNy;
          }
          hitKind = "scarab";
          hitScarab = sc;
        }
      }

      const hx = ox + dx * bestT;
      const hy = oy + dy * bestT;
      pts.push({ x: hx, y: hy });
      if (hitScarab) hitScarabs.push(hitScarab);

      if (hitKind === "absorb" || hitKind === "none") break;

      const dot = dx * hitNx + dy * hitNy;
      dx = dx - 2 * dot * hitNx;
      dy = dy - 2 * dot * hitNy;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      ox = hx;
      oy = hy;
    }

    return { pts, hitScarabs };
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 140;
      s.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.5, maxLife: 0.5, col });
    }
  }

  function fireLaser(s, api) {
    if (s.shotsUsed >= s.maxShots || s.done) return;
    s.shotsUsed += 1;
    const res = traceRay(s, EMITTER_X, EMITTER_Y, s.aimAng, 5);
    s.activeBeam = { pts: res.pts, life: 0.48, maxLife: 0.48 };

    for (const sc of res.hitScarabs) {
      sc.shieldFlash = 1.0;
      spawnParticles(s, sc.x, sc.y, "#f9a8d4", 10);
    }
    for (let i = 1; i < res.pts.length; i++) {
      spawnParticles(s, res.pts[i].x, res.pts[i].y, "#38bdf8", 6);
    }

    let hitCount = 0;
    for (const cr of s.crystals) {
      if (cr.hit) continue;
      for (let i = 0; i < res.pts.length - 1; i++) {
        if (distPointSeg(cr.x, cr.y, res.pts[i].x, res.pts[i].y, res.pts[i + 1].x, res.pts[i + 1].y) <= cr.r + 4) {
          cr.hit = true;
          s.crystalsHit += 1;
          hitCount += 1;
          const pts = 25 + i * 15;
          if (api && api.addScore) api.addScore(pts);
          if (s.crystalsHit % 2 === 0) {
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
          }
          spawnParticles(s, cr.x, cr.y, "#fde047", 16);
          break;
        }
      }
    }

    if (api && api.audio) {
      if (hitCount > 0 && api.audio.playCoin) api.audio.playCoin();
      else if (api.audio.playNote) api.audio.playNote(520, 0.1, "sawtooth");
    }
  }

  window.DinoAlienGames.register("scarabees_miroirs", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCrystals = Math.max(3, Math.floor(Number(p.targetCrystals) || 6));
      const maxShots = Math.max(6, Math.floor(Number(p.maxShots) || 12));

      const scarabs = [
        { cx: 140, cy: 140, rx: 45, ry: 22, phase: 0.0, spd: 1.0, facing: 0.55, rotSpd: 0.45, tint: "#38bdf8", shieldFlash: 0, x: 140, y: 140 },
        { cx: 400, cy: 140, rx: 45, ry: 22, phase: 1.8, spd: -1.1, facing: 2.55, rotSpd: -0.45, tint: "#2dd4bf", shieldFlash: 0, x: 400, y: 140 },
        { cx: 270, cy: 205, rx: 70, ry: 26, phase: 0.9, spd: 0.9, facing: 1.57, rotSpd: 0.5, tint: "#818cf8", shieldFlash: 0, x: 270, y: 205 },
        { cx: 120, cy: 285, rx: 32, ry: 30, phase: 2.5, spd: 1.2, facing: -0.6, rotSpd: -0.5, tint: "#f472b6", shieldFlash: 0, x: 120, y: 285 },
        { cx: 420, cy: 285, rx: 32, ry: 30, phase: 4.1, spd: -1.2, facing: -2.5, rotSpd: 0.5, tint: "#38bdf8", shieldFlash: 0, x: 420, y: 285 }
      ];

      const crystals = [
        { x: 64,  y: 72,  r: 15, hit: false, phase: 0.2 },
        { x: 270, y: 58,  r: 15, hit: false, phase: 1.1 },
        { x: 476, y: 72,  r: 15, hit: false, phase: 2.0 },
        { x: 64,  y: 210, r: 15, hit: false, phase: 2.9 },
        { x: 476, y: 210, r: 15, hit: false, phase: 3.8 },
        { x: 270, y: 132, r: 15, hit: false, phase: 4.7 }
      ].slice(0, targetCrystals);

      const blocks = [
        { x: 196, y: 272, w: 34, h: 40 },
        { x: 310, y: 272, w: 34, h: 40 }
      ];

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        aimAng: -Math.PI * 0.5,
        aiming: false,
        scarabs,
        crystals,
        blocks,
        activeBeam: null,
        previewPts: [],
        particles: [],
        targetCrystals,
        crystalsHit: 0,
        maxShots,
        shotsUsed: 0,
        dinosSaved: 0,
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = Math.max(1, Number(W) || s.W || 600);
      s.H = Math.max(1, Number(H) || s.H || 600);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      const tr = getTransform(s, api);
      const vxPtr = (input.x - tr.ox) / tr.scale;
      const vyPtr = (input.y - tr.oy) / tr.scale;

      // Mouvement des scarabées-miroirs
      for (const sc of s.scarabs) {
        if (sc.shieldFlash > 0) sc.shieldFlash = Math.max(0, sc.shieldFlash - dt * 3.2);
        const t = s.time * sc.spd + sc.phase;
        sc.x = sc.cx + Math.cos(t) * sc.rx;
        sc.y = sc.cy + Math.sin(t) * sc.ry;
        sc.facing += sc.rotSpd * dt;
      }

      // Visée au pointeur ou clavier
      if (input.down || Math.hypot(input.dx, input.dy) > 0.6) {
        let ang = Math.atan2(vyPtr - EMITTER_Y, vxPtr - EMITTER_X);
        if (ang > -0.1) ang = ang > Math.PI * 0.5 ? -Math.PI + 0.1 : -0.1;
        s.aimAng = ang;
      }
      s.aiming = Boolean(input.down);

      if (input.keys.left) s.aimAng = Math.max(-Math.PI + 0.1, s.aimAng - 1.9 * dt);
      if (input.keys.right) s.aimAng = Math.min(-0.1, s.aimAng + 1.9 * dt);

      if (input.justUp || (input.justKeys && input.justKeys.action)) {
        fireLaser(s, api);
      }

      // Prévisualisation courte du laser (1 rebond)
      s.previewPts = traceRay(s, EMITTER_X, EMITTER_Y, s.aimAng, 1).pts;

      if (s.activeBeam) {
        s.activeBeam.life -= dt;
        if (s.activeBeam.life <= 0) s.activeBeam = null;
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.crystalsHit / s.targetCrystals));
      }

      if (s.crystalsHit >= s.targetCrystals && !s.done) {
        s.done = true;
        const shotsLeft = s.maxShots - s.shotsUsed;
        const bonus = shotsLeft * 20 + Math.round(Math.max(0, Number(api && api.remaining) || 0) * 3);
        if (api && api.addScore && bonus > 0) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.win) {
          api.win("Cristaux pulvérisés par ricochet !", {
            dinosSaved: s.dinosSaved + 1,
            perfect: s.shotsUsed <= 6
          });
        }
      } else if (s.shotsUsed >= s.maxShots && !s.activeBeam && !s.done) {
        s.done = true;
        if (api && api.fail) {
          api.fail("Plus de tirs laser !", { dinosSaved: s.dinosSaved });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#0b1a2e");
      bg.addColorStop(1, "#050912");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(6, 12, 24, 0.86)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.fillRect(10, 10, VW - 20, VH - 20);
      ctx.strokeRect(10, 10, VW - 20, VH - 20);

      // Blocs obsidienne
      for (const blk of s.blocks) {
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.fillRect(blk.x, blk.y, blk.w, blk.h);
        ctx.strokeRect(blk.x, blk.y, blk.w, blk.h);
      }

      // Cristaux dinos
      for (const cr of s.crystals) {
        if (cr.hit) continue;
        const pulse = Math.sin(s.time * 4 + cr.phase) * 2;
        ctx.save();
        ctx.translate(cr.x, cr.y);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.beginPath();
        ctx.arc(0, 0, cr.r + 5 + pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -cr.r);
        ctx.lineTo(cr.r * 0.75, 0);
        ctx.lineTo(0, cr.r);
        ctx.lineTo(-cr.r * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Scarabées-Miroirs (AAS)
      for (const sc of s.scarabs) {
        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.rotate(sc.facing);
        ctx.fillStyle = sc.tint;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(0, 12);
        ctx.lineTo(-15, 0);
        ctx.lineTo(0, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Carapace-miroir frontale orientée
        const seg = getScarabMirrorSeg(sc);
        ctx.strokeStyle = sc.shieldFlash > 0.1 ? "#fde047" : "#f9a8d4";
        ctx.lineWidth = 4.5 + sc.shieldFlash * 2.5;
        ctx.beginPath();
        ctx.moveTo(seg.ax, seg.ay);
        ctx.lineTo(seg.bx, seg.by);
        ctx.stroke();
      }

      // Ligne de visée pointillée
      if (s.previewPts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = s.aiming ? "rgba(253, 224, 71, 0.65)" : "rgba(125, 211, 252, 0.28)";
        ctx.lineWidth = s.aiming ? 2 : 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(s.previewPts[0].x, s.previewPts[0].y);
        for (let i = 1; i < s.previewPts.length; i++) ctx.lineTo(s.previewPts[i].x, s.previewPts[i].y);
        ctx.stroke();
        ctx.restore();
      }

      // Faisceau laser tiré
      if (s.activeBeam && s.activeBeam.pts.length >= 2) {
        const a = Math.max(0, s.activeBeam.life / s.activeBeam.maxLife);
        const pts = s.activeBeam.pts;
        ctx.save();
        ctx.globalAlpha = a * 0.45;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();

        ctx.globalAlpha = a;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        ctx.restore();
      }

      // Émetteur laser + Héros Alien
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, EMITTER_X - 30, EMITTER_Y - 4, { scale: 0.56, time: s.time });
      }
      ctx.save();
      ctx.translate(EMITTER_X, EMITTER_Y);
      ctx.rotate(s.aimAng);
      ctx.fillStyle = "#0ea5e9";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -8, 26, 16);
      ctx.strokeRect(-10, -8, 26, 16);
      ctx.restore();

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      const leftShots = Math.max(0, s.maxShots - s.shotsUsed);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`💎 Cristaux ${s.crystalsHit}/${s.targetCrystals}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = leftShots <= 3 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`🔫 Tirs ${leftShots}/${s.maxShots}`, s.W - 18, tr.hudY);
    }
  });
})();
