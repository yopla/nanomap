// Golem Gravité — Orbite Planétoïde (games/golem_gravite/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 560;
  const VH = 440;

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

  function findNearestPlanet(planets, x, y) {
    let best = planets[0];
    let bestSurfaceDist = Infinity;
    for (const pl of planets) {
      const d = Math.hypot(x - pl.x, y - pl.y) - pl.r;
      if (d < bestSurfaceDist) {
        bestSurfaceDist = d;
        best = pl;
      }
    }
    return { planet: best, surfaceDist: bestSurfaceDist };
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 120;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55,
        maxLife: 0.55,
        col
      });
    }
  }

  window.DinoAlienGames.register("golem_gravite", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCrystals = Math.max(4, Math.floor(Number(p.targetCrystals) || 8));
      const maxHp = Math.max(1, Math.floor(Number(p.maxHp) || 3));

      const planets = [
        { id: 0, x: 148, y: 298, r: 54, col: "#1e3a5f", rim: "#38bdf8" },
        { id: 1, x: 412, y: 298, r: 54, col: "#1b3348", rim: "#2dd4bf" },
        { id: 2, x: 280, y: 126, r: 58, col: "#2e1f47", rim: "#a78bfa" }
      ];

      const crystals = [
        { x: 148, y: 212, got: false, phase: 0.0 },
        { x: 64,  y: 298, got: false, phase: 0.9 },
        { x: 230, y: 318, got: false, phase: 1.7 },
        { x: 412, y: 212, got: false, phase: 2.4 },
        { x: 496, y: 298, got: false, phase: 3.1 },
        { x: 332, y: 318, got: false, phase: 3.9 },
        { x: 280, y: 38,  got: false, phase: 4.6 },
        { x: 196, y: 126, got: false, phase: 5.3 }
      ].slice(0, targetCrystals);

      const stars = [];
      for (let i = 0; i < 45; i++) {
        stars.push({ x: Math.random() * VW, y: Math.random() * VH, s: 1 + Math.random() * 1.6 });
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        planets,
        crystals,
        stars,
        particles: [],
        player: {
          x: planets[0].x,
          y: planets[0].y - planets[0].r - 13,
          vx: 0,
          vy: 0,
          r: 13,
          grounded: true,
          planetId: 0
        },
        golem: {
          x: 280,
          y: 230,
          orbitAng: 0,
          state: "patrol",
          stateT: 0,
          burstRing: 0,
          r: 22
        },
        targetCrystals,
        collected: 0,
        hp: maxHp,
        maxHp,
        invuln: 0,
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
      dt = Math.min(0.04, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

      const plObj = s.player;
      const tr = getTransform(s, api);
      const vxPtr = Math.max(10, Math.min(VW - 10, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(10, Math.min(VH - 10, (input.y - tr.oy) / tr.scale));

      const nearest = findNearestPlanet(s.planets, plObj.x, plObj.y);
      const curPl = nearest.planet;
      plObj.planetId = curPl.id;

      const toCenterAng = Math.atan2(curPl.y - plObj.y, curPl.x - plObj.x);
      const gx = Math.cos(toCenterAng);
      const gy = Math.sin(toCenterAng);
      // Tangential direction (clockwise around planetoid)
      const tx = -gy;
      const ty = gx;

      plObj.grounded = nearest.surfaceDist <= plObj.r + 3.5;

      let walkDir = 0;
      if (input.keys.left) walkDir -= 1;
      if (input.keys.right) walkDir += 1;

      if (input.down && walkDir === 0) {
        const pAng = Math.atan2(plObj.y - curPl.y, plObj.x - curPl.x);
        const mAng = Math.atan2(vyPtr - curPl.y, vxPtr - curPl.x);
        let diff = mAng - pAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (diff > 0.12) walkDir = 1;
        else if (diff < -0.12) walkDir = -1;
      }

      // Jump triggers: Space/Up, swipeUp, or tapping away from surface / directly on player
      const ptrDistFromPl = Math.hypot(vxPtr - curPl.x, vyPtr - curPl.y);
      const tapOnPlayer = Math.hypot(vxPtr - plObj.x, vyPtr - plObj.y) < 28;
      const pointerJump = input.justDown && (ptrDistFromPl > curPl.r + 44 || tapOnPlayer);
      const keyJump = input.justKeys && (input.justKeys.up || input.justKeys.action);

      if (plObj.grounded && (pointerJump || keyJump || input.swipeUp)) {
        let jx = -gx;
        let jy = -gy;
        if (pointerJump && !tapOnPlayer) {
          const dxp = vxPtr - plObj.x;
          const dyp = vyPtr - plObj.y;
          const dlen = Math.hypot(dxp, dyp) || 1;
          jx = dxp / dlen;
          jy = dyp / dlen;
        }
        plObj.vx = jx * 355;
        plObj.vy = jy * 355;
        plObj.grounded = false;
        spawnParticles(s, plObj.x, plObj.y, "#38bdf8", 8);
        if (api && api.audio && api.audio.playNote) api.audio.playNote(440, 0.08, "triangle");
      }

      if (plObj.grounded) {
        const walkSpd = 175;
        plObj.vx = tx * walkDir * walkSpd + gx * 25;
        plObj.vy = ty * walkDir * walkSpd + gy * 25;
      } else {
        // Radial gravity toward nearest planetoid + air control
        const grav = 390;
        plObj.vx += gx * grav * dt;
        plObj.vy += gy * grav * dt;
        if (walkDir !== 0) {
          plObj.vx += tx * walkDir * 210 * dt;
          plObj.vy += ty * walkDir * 210 * dt;
        }
        if (input.down) {
          const dxp = vxPtr - plObj.x;
          const dyp = vyPtr - plObj.y;
          const dl = Math.hypot(dxp, dyp) || 1;
          plObj.vx += (dxp / dl) * 140 * dt;
          plObj.vy += (dyp / dl) * 140 * dt;
        }
        plObj.vx *= Math.pow(0.86, dt);
        plObj.vy *= Math.pow(0.86, dt);
      }

      plObj.x += plObj.vx * dt;
      plObj.y += plObj.vy * dt;

      // Soft arena containment
      if (plObj.x < plObj.r + 8) { plObj.x = plObj.r + 8; plObj.vx = Math.abs(plObj.vx) * 0.5; }
      if (plObj.x > VW - plObj.r - 8) { plObj.x = VW - plObj.r - 8; plObj.vx = -Math.abs(plObj.vx) * 0.5; }
      if (plObj.y < plObj.r + 8) { plObj.y = plObj.r + 8; plObj.vy = Math.abs(plObj.vy) * 0.5; }
      if (plObj.y > VH - plObj.r - 8) { plObj.y = VH - plObj.r - 8; plObj.vy = -Math.abs(plObj.vy) * 0.5; }

      // Surface collision on all planetoids
      for (const pl of s.planets) {
        const dx = plObj.x - pl.x;
        const dy = plObj.y - pl.y;
        const d = Math.hypot(dx, dy) || 1;
        const minR = pl.r + plObj.r;
        if (d < minR) {
          const nx = dx / d;
          const ny = dy / d;
          plObj.x = pl.x + nx * minR;
          plObj.y = pl.y + ny * minR;
          const radial = plObj.vx * nx + plObj.vy * ny;
          if (radial < 0) {
            plObj.vx -= radial * nx;
            plObj.vy -= radial * ny;
          }
          plObj.grounded = true;
        }
      }

      // Golem Gravité state machine (patrol -> pull -> burst -> cooldown)
      const g = s.golem;
      if (g.burstRing > 0) g.burstRing = Math.max(0, g.burstRing - dt * 2.2);
      g.stateT += dt;
      const gdx = plObj.x - g.x;
      const gdy = plObj.y - g.y;
      const gDist = Math.hypot(gdx, gdy) || 1;

      if (g.state === "patrol") {
        g.orbitAng += dt * 0.85;
        g.x = 280 + Math.cos(g.orbitAng) * 82;
        g.y = 228 + Math.sin(g.orbitAng * 1.3) * 58;
        if (gDist < 185) {
          g.state = "pull";
          g.stateT = 0;
        }
      } else if (g.state === "pull") {
        if (gDist < 205 && gDist > 26) {
          plObj.vx -= (gdx / gDist) * 195 * dt;
          plObj.vy -= (gdy / gDist) * 195 * dt;
        }
        if (g.stateT >= 0.85) {
          g.state = "burst";
          g.stateT = 0;
          g.burstRing = 1.0;
          if (gDist < 72 && s.invuln <= 0) {
            s.hp -= 1;
            s.invuln = 1.25;
            plObj.vx += (gdx / gDist) * 260;
            plObj.vy += (gdy / gDist) * 260;
            spawnParticles(s, plObj.x, plObj.y, "#f43f5e", 14);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(150, 0.2, "sawtooth");
          }
        }
      } else if (g.state === "burst") {
        if (g.stateT >= 0.35) {
          g.state = "cooldown";
          g.stateT = 0;
        }
      } else if (g.state === "cooldown") {
        if (g.stateT >= 1.35) {
          g.state = "patrol";
          g.stateT = 0;
        }
      }

      // Direct contact with Golem
      if (gDist < g.r + plObj.r - 2 && s.invuln <= 0) {
        s.hp -= 1;
        s.invuln = 1.25;
        plObj.vx = (gdx / gDist) * 260;
        plObj.vy = (gdy / gDist) * 260;
        spawnParticles(s, plObj.x, plObj.y, "#f43f5e", 14);
        if (api && api.audio && api.audio.playNote) api.audio.playNote(150, 0.2, "sawtooth");
      }

      // Crystals collection
      for (const cr of s.crystals) {
        if (cr.got) continue;
        if (Math.hypot(cr.x - plObj.x, cr.y - plObj.y) < plObj.r + 14) {
          cr.got = true;
          s.collected += 1;
          if (api && api.addScore) api.addScore(20);
          if (s.collected % 2 === 0) {
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
          }
          spawnParticles(s, cr.x, cr.y, "#fde047", 12);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.collected / s.targetCrystals));
      }

      if (s.hp <= 0 && !s.done) {
        s.done = true;
        if (api && api.fail) {
          api.fail("Terrassé par le Golem Gravité !", { dinosSaved: s.dinosSaved });
        }
      } else if (s.collected >= s.targetCrystals && !s.done) {
        s.done = true;
        const bonus = s.hp * 25 + Math.round(Math.max(0, Number(api && api.remaining) || 0) * 4);
        if (api && api.addScore && bonus > 0) api.addScore(bonus);
        if (api && api.win) {
          api.win("Cristaux orbitaux sécurisés !", {
            dinosSaved: s.dinosSaved,
            perfect: s.hp === s.maxHp
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#141834");
      bg.addColorStop(1, "#060913");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 12, 26, 0.8)";
      ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
      for (const st of s.stars) ctx.fillRect(st.x, st.y, st.s, st.s);

      // Planétoïdes & anneaux orbitaux
      for (const pl of s.planets) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r + 32, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = pl.col;
        ctx.strokeStyle = pl.rim;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cristaux
      for (const cr of s.crystals) {
        if (cr.got) continue;
        const pulse = Math.sin(s.time * 5 + cr.phase) * 2.5;
        ctx.save();
        ctx.translate(cr.x, cr.y + pulse);
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Golem Gravité (AAS)
      const g = s.golem;
      ctx.save();
      ctx.translate(g.x, g.y);
      if (g.state === "pull") {
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(18, 66 - g.stateT * 42), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (g.burstRing > 0.05) {
        ctx.strokeStyle = "#38bdf8";
        ctx.globalAlpha = g.burstRing;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, (1 - g.burstRing) * 76 + 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = g.state === "cooldown" ? "#64748b" : "#e879f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 11, 0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = g.state === "cooldown" ? "#475569" : "#c084fc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + s.time * 0.4;
        const px = Math.cos(a) * 19;
        const py = Math.sin(a) * 19;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Joueur (Alien)
      const plObj = s.player;
      const blink = s.invuln > 0 && Math.floor(s.invuln * 14) % 2 === 0;
      if (!blink) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, plObj.x, plObj.y, { scale: 0.64, time: s.time });
        }
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(plObj.x, plObj.y, plObj.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`💎 Cristaux ${s.collected}/${s.targetCrystals}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`❤️ PV ${s.hp}/${s.maxHp}`, s.W - 18, tr.hudY);
    }
  });
})();
