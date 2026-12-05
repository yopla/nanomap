// Tapette Alien — Essaim Piqueur (games/tapette_moustiques/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 420;
  const VH = 420;

  function getTransform(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const playTop = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { safeTop, hudY: safeTop + 20, scale, ox, oy };
  }

  function playNote(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.09, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function spawnBug(s) {
    const edge = Math.floor(Math.random() * 4);
    let x = 24;
    let y = 24;
    if (edge === 0) { x = 24 + Math.random() * (VW - 48); y = 24; }
    else if (edge === 1) { x = VW - 24; y = 24 + Math.random() * (VH - 48); }
    else if (edge === 2) { x = 24 + Math.random() * (VW - 48); y = VH - 24; }
    else { x = 24; y = 24 + Math.random() * (VH - 48); }

    const cx = VW * 0.5;
    const cy = VH * 0.5;
    return {
      x, y,
      ang: Math.atan2(cy - y, cx - x) + (Math.random() - 0.5) * 1.1,
      spd: 92 + Math.random() * 56,
      wing: Math.random() * 6,
      diving: false,
      diveDelay: 1.8 + Math.random() * 2.8
    };
  }

  function addParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 50 + Math.random() * 140;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        col
      });
    }
  }

  function performSwat(s, tx, ty, api) {
    if (s.done) return;
    s.net.x = tx;
    s.net.y = ty;
    s.net.swing = 1.0;
    s.swatZones.push({ x: tx, y: ty, r: s.hitRadius, life: 0.28, maxLife: 0.28, hit: false });

    let anyHit = false;
    for (let i = s.bugs.length - 1; i >= 0; i--) {
      const b = s.bugs[i];
      const d = Math.hypot(b.x - tx, b.y - ty);
      if (d <= s.hitRadius) {
        anyHit = true;
        s.kills += 1;
        const pts = b.diving ? 40 : 25;
        s.score += pts;
        if (api && api.addScore) api.addScore(pts);
        s.splats.push({ x: b.x, y: b.y, life: 1.2 });
        s.ripples.push({ x: b.x, y: b.y, r: 8, col: "#4ade80", life: 0.4 });
        addParticles(s, b.x, b.y, "#4ade80", 10);
        s.bugs.splice(i, 1);
        if (s.kills + s.bugs.length < s.targetKills) {
          s.bugs.push(spawnBug(s));
        }
      } else if (d <= s.hitRadius * 1.75) {
        // Near miss startles mosquito
        b.spd = 260;
        b.ang = Math.atan2(b.y - ty, b.x - tx);
        b.diving = false;
        b.diveDelay = 1.6 + Math.random() * 1.5;
        s.ripples.push({ x: b.x, y: b.y, r: 6, col: "#facc15", life: 0.32 });
      }
    }

    if (anyHit) {
      s.swatZones[s.swatZones.length - 1].hit = true;
      playNote(api, 560, 0.08, "square");
      if (s.kills >= s.targetKills && !s.done) {
        s.done = true;
        s.won = true;
        const bonus = 100 + (s.maxStings - s.stings) * 35;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        const saved = 2 + (s.stings === 0 ? 2 : 0);
        if (api && api.saveDino) api.saveDino(saved);
        if (api && api.setProgress) api.setProgress(1);
        playNote(api, 780, 0.22, "sine");
        if (api && api.win) {
          api.win("Essaim écrasé ! Le bébé dino est sain et sauf.", {
            dinosSaved: saved,
            perfect: s.stings === 0
          });
        }
      }
    } else {
      playNote(api, 190, 0.06, "triangle");
    }
  }

  window.DinoAlienGames.register("tapette_moustiques", {
    init(env) {
      const p = (env && env.params) || {};
      const targetKills = Math.max(8, Math.min(25, Math.floor(Number(p.targetKills) || 15)));
      const maxStings = Math.max(3, Math.min(8, Math.floor(Number(p.maxStings) || 5)));
      const maxBugs = Math.max(3, Math.min(7, Math.floor(Number(p.maxBugs) || 5)));
      const hitRadius = Math.max(24, Math.min(50, Number(p.hitRadius) || 36));
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        vw: VW,
        vh: VH,
        targetKills,
        maxStings,
        maxBugs,
        hitRadius,
        kills: 0,
        stings: 0,
        score: 0,
        time: 0,
        flash: 0,
        dinoHurt: 0,
        spawnCd: 0.4,
        net: { x: VW * 0.5, y: VH * 0.5, swing: 0 },
        bugs: [],
        splats: [],
        ripples: [],
        swatZones: [],
        particles: [],
        done: false,
        won: false
      };
      for (let i = 0; i < 4; i++) state.bugs.push(spawnBug(state));
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);
      if (s.dinoHurt > 0) s.dinoHurt = Math.max(0, s.dinoHurt - dt);
      if (s.net.swing > 0) s.net.swing = Math.max(0, s.net.swing - dt * 5.5);

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.kills / s.targetKills)));
      }

      for (let i = s.splats.length - 1; i >= 0; i--) {
        s.splats[i].life -= dt;
        if (s.splats[i].life <= 0) s.splats.splice(i, 1);
      }
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].r += 85 * dt;
        s.ripples[i].life -= dt;
        if (s.ripples[i].life <= 0) s.ripples.splice(i, 1);
      }
      for (let i = s.swatZones.length - 1; i >= 0; i--) {
        s.swatZones[i].life -= dt;
        if (s.swatZones[i].life <= 0) s.swatZones.splice(i, 1);
      }
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.done) return;

      const tr = getTransform(s, api);
      const vxPtr = Math.max(16, Math.min(VW - 16, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(16, Math.min(VH - 16, (input.y - tr.oy) / tr.scale));
      if (input.justDown || Math.hypot(input.dx, input.dy) > 0.6) {
        s.net.x = vxPtr;
        s.net.y = vyPtr;
      }

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.net.x = Math.max(18, Math.min(VW - 18, s.net.x + (kx / m) * 290 * dt));
        s.net.y = Math.max(18, Math.min(VH - 18, s.net.y + (ky / m) * 290 * dt));
      }

      if (input.justDown) {
        performSwat(s, vxPtr, vyPtr, api);
      } else if (input.justKeys && input.justKeys.action) {
        performSwat(s, s.net.x, s.net.y, api);
      }
      if (s.done) return;

      // Spawn bugs up to cap
      s.spawnCd -= dt;
      if (s.spawnCd <= 0 && s.bugs.length < s.maxBugs && s.kills + s.bugs.length < s.targetKills) {
        s.spawnCd = 1.1;
        s.bugs.push(spawnBug(s));
      }

      // Move mosquitoes
      const cx = VW * 0.5;
      const cy = VH * 0.5;
      for (const b of s.bugs) {
        b.wing += dt * (26 + b.spd * 0.08);
        if (b.spd > 140) b.spd = Math.max(115, b.spd - 220 * dt);

        if (!b.diving) {
          b.diveDelay -= dt;
          b.ang += (Math.random() - 0.5) * 6.5 * dt;
          if (b.diveDelay <= 0) {
            b.diving = true;
            b.ang = Math.atan2(cy - b.y, cx - b.x);
          }
        } else {
          const targetAng = Math.atan2(cy - b.y, cx - b.x);
          let da = targetAng - b.ang;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          b.ang += Math.sign(da) * Math.min(Math.abs(da), 3.4 * dt) + (Math.random() - 0.5) * 2.2 * dt;
        }

        b.x += Math.cos(b.ang) * b.spd * dt;
        b.y += Math.sin(b.ang) * b.spd * dt;

        if (b.x < 20 || b.x > VW - 20 || b.y < 20 || b.y > VH - 20) {
          b.x = Math.max(20, Math.min(VW - 20, b.x));
          b.y = Math.max(20, Math.min(VH - 20, b.y));
          b.ang = Math.atan2(cy - b.y, cx - b.x) + (Math.random() - 0.5) * 0.8;
        }

        // Sting central dino
        if (Math.hypot(b.x - cx, b.y - cy) < 28) {
          s.stings += 1;
          s.flash = 0.25;
          s.dinoHurt = 0.45;
          b.diving = false;
          b.diveDelay = 2.6 + Math.random() * 1.6;
          b.ang = Math.atan2(b.y - cy, b.x - cx);
          b.spd = 210;
          s.ripples.push({ x: cx, y: cy, r: 16, col: "#f87171", life: 0.45 });
          addParticles(s, cx, cy, "#f87171", 10);
          playNote(api, 140, 0.2, "sawtooth");

          if (s.stings >= s.maxStings && !s.done) {
            s.done = true;
            s.won = false;
            if (api && api.fail) api.fail("Le bébé dino a été piqué 5 fois !", { score: s.score });
            return;
          }
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, s.flash > 0 ? "#3f1420" : "#0b192c");
      bg.addColorStop(1, "#040711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(7, 13, 25, 0.86)";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.38)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      const cx = VW * 0.5;
      const cy = VH * 0.5;

      // Nest protection pad
      ctx.fillStyle = s.dinoHurt > 0 ? "rgba(248, 113, 113, 0.22)" : "rgba(74, 222, 128, 0.14)";
      ctx.strokeStyle = s.dinoHurt > 0 ? "#f87171" : "rgba(74, 222, 128, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Central Dino
      if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
        window.DinoAlienVisuals.drawDino(ctx, cx, cy, { scale: 0.72, time: s.time, hurt: s.dinoHurt > 0 });
      } else {
        ctx.fillStyle = s.dinoHurt > 0 ? "#f87171" : "#4ade80";
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Splats
      for (const sp of s.splats) {
        ctx.fillStyle = "rgba(74, 222, 128, " + Math.min(0.45, sp.life * 0.4) + ")";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Visible Swat Impact Zones
      for (const sz of s.swatZones) {
        const a = Math.max(0, sz.life / sz.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = sz.hit ? "rgba(74, 222, 128, 0.24)" : "rgba(56, 189, 248, 0.22)";
        ctx.strokeStyle = sz.hit ? "#4ade80" : "#facc15";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sz.x, sz.y, sz.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Alien Mosquitoes
      for (const b of s.bugs) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.ang);
        const wAmp = 7 + Math.sin(b.wing) * 5;
        ctx.strokeStyle = b.diving ? "#fca5a5" : "#bae6fd";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(2, 0); ctx.quadraticCurveTo(-8, wAmp, -3, 0);
        ctx.moveTo(2, 0); ctx.quadraticCurveTo(-8, -wAmp, -3, 0);
        ctx.stroke();

        ctx.fillStyle = b.diving ? "#ef4444" : "#facc15";
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(7, 0); ctx.lineTo(13, 0);
        ctx.stroke();
        ctx.restore();

        if (b.diving) {
          ctx.strokeStyle = "rgba(248, 113, 113, 0.65)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 15, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Ripples & Particles
      for (const rp of s.ripples) {
        ctx.globalAlpha = Math.max(0, rp.life * 2);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      // Swatter Net Reticle
      ctx.save();
      ctx.translate(s.net.x, s.net.y);
      const sq = 1 - s.net.swing * 0.25;
      ctx.scale(1 + s.net.swing * 0.15, sq);
      ctx.strokeStyle = s.net.swing > 0.1 ? "#facc15" : "rgba(125, 211, 252, 0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s.hitRadius * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
      ctx.moveTo(0, -12); ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // HUD
      ctx.fillStyle = "#fef08a";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🦟 Écrasés " + s.kills + "/" + s.targetKills, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.stings >= s.maxStings - 1 ? "#fca5a5" : "#bae6fd";
      ctx.fillText("💉 Piqûres " + s.stings + "/" + s.maxStings, s.W - 18, tr.hudY);
    }
  });
})();
