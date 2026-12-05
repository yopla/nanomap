// Rideaux Danmaku — Cœur Néon (games/rideaux_danmaku/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const W = Math.max(280, Number(s && s.W) || 600);
    const H = Math.max(360, Number(s && s.H) || 600);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 16);
    return { W, H, safeTop, topY, botY, playH: botY - topY, hudY: safeTop + 20 };
  }

  function emitSparks(s, x, y, col, n) {
    for (let i = 0; i < n && s.sparks.length < 110; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      s.sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        col
      });
    }
  }

  function spawnStarCurtain(s, b) {
    const big = Math.random() < 0.45;
    const count = big ? 25 : 20;
    const starSize = Math.min(b.W, b.playH) * (big ? 0.14 : 0.095);
    const cx = 70 + Math.random() * Math.max(60, b.W - 140);
    const cy = b.topY + 55 + Math.random() * Math.max(40, b.playH * 0.32);
    const angles = big
      ? [270 + 144 + 180, 270 + 288 + 180, 270 + 72 + 180, 270 + 216 + 180, 270 + 180]
      : [270 + 216, 270 + 72, 270 + 288, 270 + 144, 270];
    const verts = angles.map((a) => ({
      x: Math.cos((a * Math.PI) / 180) * starSize,
      y: Math.sin((a * Math.PI) / 180) * starSize
    }));
    const slideAng = Math.random() * Math.PI * 2;
    s.starPatterns.push({
      cx, cy, verts, count, idx: 0, timer: 0, big,
      slideVx: Math.cos(slideAng) * 38,
      slideVy: Math.sin(slideAng) * 38,
      wait: []
    });
  }

  function spawnSpiralBurst(s, b) {
    const cx = b.W * (0.2 + Math.random() * 0.6);
    const cy = b.topY + 46 + Math.random() * Math.max(30, b.playH * 0.2);
    const arms = 6 + (s.survived > 18 ? 2 : 0);
    const base = s.spiralAngle;
    s.spiralAngle += 0.42;
    const spd = 125 + Math.min(55, s.survived * 1.5);
    for (let k = 0; k < arms; k++) {
      const a = base + (k * Math.PI * 2) / arms;
      s.bullets.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        phase: 2,
        age: 0,
        r: 5,
        col: k % 2 === 0 ? "#38bdf8" : "#c084fc",
        grazed: false
      });
    }
  }

  function spawnFragment(s, b) {
    if (s.fragments.length >= 3) return;
    const m = 38;
    let fx = m + Math.random() * Math.max(40, b.W - m * 2);
    let fy = b.topY + m + Math.random() * Math.max(40, b.playH - m * 2);
    if (Math.hypot(fx - s.player.x, fy - s.player.y) < 85) {
      fx = s.player.x > b.W * 0.5 ? m + 35 : b.W - m - 35;
    }
    s.fragments.push({
      x: fx, y: fy,
      vx: (Math.random() - 0.5) * 34,
      vy: (Math.random() - 0.5) * 34,
      r: 11,
      pulse: Math.random() * Math.PI * 2
    });
  }

  window.DinoAlienGames.register("rideaux_danmaku", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(360, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const surviveSec = Math.max(15, Number(p.surviveSec) || 35);
      const hpMax = Math.max(1, Math.floor(Number(p.hpMax) || 3));

      const s = {
        W, H, safeTop,
        surviveSec,
        hp: hpMax,
        hpMax,
        survived: 0,
        fragmentsGot: 0,
        grazeCount: 0,
        score: 0,
        time: 0,
        invuln: 0.9,
        flash: 0,
        starTimer: 0.4,
        spiralTimer: 1.0,
        spiralAngle: 0,
        fragTimer: 0.3,
        done: false,
        player: { x: W * 0.5, y: H * 0.72, tx: W * 0.5, ty: H * 0.72, r: 5.5 },
        bullets: [],
        starPatterns: [],
        fragments: [],
        sparks: []
      };

      const b = getBounds(s);
      s.player.x = b.W * 0.5;
      s.player.y = b.topY + b.playH * 0.72;
      s.player.tx = s.player.x;
      s.player.ty = s.player.y;
      spawnStarCurtain(s, b);
      for (let i = 0; i < 2; i++) spawnFragment(s, b);
      return s;
    },

    resize(s, W, H, oldW, oldH) {
      if (!s) return;
      const oldB = getBounds({ W: oldW || s.W, H: oldH || s.H, safeTop: s.safeTop });
      const newB = getBounds({ W, H, safeTop: s.safeTop });
      const sx = oldB.W > 0 ? newB.W / oldB.W : 1;
      const sy = oldB.playH > 0 ? newB.playH / oldB.playH : 1;

      const mx = (x) => Math.max(16, Math.min(newB.W - 16, (Number.isFinite(x) ? x : oldB.W * 0.5) * sx));
      const my = (y) => Math.max(newB.topY + 16, Math.min(newB.botY - 16, newB.topY + ((Number.isFinite(y) ? y : oldB.topY + oldB.playH * 0.6) - oldB.topY) * sy));

      s.W = newB.W;
      s.H = newB.H;
      s.player.x = mx(s.player.x);
      s.player.y = my(s.player.y);
      s.player.tx = mx(s.player.tx);
      s.player.ty = my(s.player.ty);

      for (const bl of s.bullets) { bl.x = mx(bl.x); bl.y = my(bl.y); }
      for (const fr of s.fragments) { fr.x = mx(fr.x); fr.y = my(fr.y); }
      for (const sp of s.starPatterns) { sp.cx = mx(sp.cx); sp.cy = my(sp.cy); }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      const b = getBounds(s);
      s.time += dt;
      s.survived += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const m = 16;
      const clampX = (x) => Math.max(m, Math.min(b.W - m, x));
      const clampY = (y) => Math.max(b.topY + m, Math.min(b.botY - m, y));

      // Déplacement précis (suivi du doigt + clavier)
      let kx = 0, ky = 0;
      if (input && input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky) || 1;
        s.player.x = clampX(s.player.x + (kx / mag) * 280 * dt);
        s.player.y = clampY(s.player.y + (ky / mag) * 280 * dt);
        s.player.tx = s.player.x;
        s.player.ty = s.player.y;
      } else if (input && (input.down || input.justDown || Math.hypot(input.dx || 0, input.dy || 0) > 0.4)) {
        s.player.tx = clampX(Number.isFinite(input.x) ? input.x : s.player.tx);
        s.player.ty = clampY(Number.isFinite(input.y) ? input.y : s.player.ty);
        const dx = s.player.tx - s.player.x;
        const dy = s.player.ty - s.player.y;
        const dist = Math.hypot(dx, dy);
        const maxStep = 410 * dt;
        if (dist > maxStep) {
          s.player.x += (dx / dist) * maxStep;
          s.player.y += (dy / dist) * maxStep;
        } else {
          s.player.x = s.player.tx;
          s.player.y = s.player.ty;
        }
      }

      const diff = 1 + (s.survived / s.surviveSec) * 0.65;

      // Émetteurs géométriques (étoiles + spirales)
      s.starTimer -= dt;
      if (s.starTimer <= 0 && s.starPatterns.length < 2 && s.bullets.length < 130) {
        spawnStarCurtain(s, b);
        s.starTimer = Math.max(2.1, 3.6 - diff * 0.8);
      }

      s.spiralTimer -= dt;
      if (s.spiralTimer <= 0 && s.bullets.length < 140) {
        spawnSpiralBurst(s, b);
        s.spiralTimer = Math.max(0.95, 1.75 - diff * 0.42);
      }

      // Déploiement des rideaux en étoile
      for (let i = s.starPatterns.length - 1; i >= 0; i--) {
        const sp = s.starPatterns[i];
        sp.timer += dt;
        while (sp.timer >= 0.028 && sp.idx < sp.count) {
          sp.timer -= 0.028;
          const perEdge = sp.count / 5;
          const edge = Math.floor(sp.idx / perEdge);
          const frac = (sp.idx % perEdge) / perEdge;
          const v0 = sp.verts[edge];
          const v1 = sp.verts[(edge + 4) % 5];
          const px = sp.cx + v0.x + (v1.x - v0.x) * frac;
          const py = sp.cy + v0.y + (v1.y - v0.y) * frac;
          const moveAng = ((-sp.idx / sp.count) * 720 + 135) * (sp.big ? -1 : 1) * (Math.PI / 180);
          const spd = (sp.big ? 88 : 106) * (0.9 + diff * 0.14);
          const bl = {
            x: px, y: py,
            vx: sp.slideVx, vy: sp.slideVy,
            nextVx: Math.cos(moveAng) * spd,
            nextVy: Math.sin(moveAng) * spd,
            age: 0, phase: 0,
            r: 5,
            col: sp.big ? "#60a5fa" : "#f472b6",
            grazed: false
          };
          s.bullets.push(bl);
          sp.wait.push(bl);
          sp.idx += 1;
        }
        if (sp.idx >= sp.count) {
          for (const wb of sp.wait) wb.phase = 1;
          s.starPatterns.splice(i, 1);
        }
      }

      // Mise à jour des projectiles & collisions cœur central
      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const bl = s.bullets[i];
        if (bl.phase === 0) {
          bl.age += dt;
          const decay = Math.max(0.12, 1 - bl.age * 1.1);
          bl.x += bl.vx * decay * dt;
          bl.y += bl.vy * decay * dt;
        } else if (bl.phase === 1) {
          bl.age += dt;
          const ramp = Math.min(1, bl.age * 1.5);
          bl.vx = bl.nextVx * ramp;
          bl.vy = bl.nextVy * ramp;
          bl.x += bl.vx * dt;
          bl.y += bl.vy * dt;
        } else {
          bl.x += bl.vx * dt;
          bl.y += bl.vy * dt;
        }

        if (bl.x < -30 || bl.x > b.W + 30 || bl.y < b.topY - 30 || bl.y > b.botY + 30) {
          s.bullets.splice(i, 1);
          continue;
        }

        const d = Math.hypot(bl.x - s.player.x, bl.y - s.player.y);
        if (!bl.grazed && d < s.player.r + bl.r + 16 && d >= s.player.r + bl.r) {
          bl.grazed = true;
          s.grazeCount += 1;
          s.score += 8;
          if (api && api.addScore) api.addScore(8);
          emitSparks(s, (bl.x + s.player.x) * 0.5, (bl.y + s.player.y) * 0.5, "#38bdf8", 3);
        }

        if (d < s.player.r + bl.r - 0.5 && s.invuln <= 0) {
          s.hp = Math.max(0, s.hp - 1);
          s.invuln = 1.4;
          s.flash = 0.45;
          emitSparks(s, s.player.x, s.player.y, "#fb7185", 18);
          if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
          // Purge locale pour éviter double-coup
          for (let j = s.bullets.length - 1; j >= 0; j--) {
            if (Math.hypot(s.bullets[j].x - s.player.x, s.bullets[j].y - s.player.y) < 88) {
              s.bullets.splice(j, 1);
            }
          }
          if (s.hp <= 0 && !s.done) {
            s.done = true;
            if (api && api.fail) {
              api.fail("Cœur touché par le rideau néon !", {
                survived: Math.floor(s.survived),
                fragments: s.fragmentsGot
              });
            }
            return;
          }
          break;
        }
      }

      // Fragments dorés à collecter
      s.fragTimer -= dt;
      if (s.fragTimer <= 0) {
        spawnFragment(s, b);
        s.fragTimer = 1.45;
      }
      for (let i = s.fragments.length - 1; i >= 0; i--) {
        const fr = s.fragments[i];
        fr.pulse += dt * 4.5;
        fr.x += fr.vx * dt;
        fr.y += fr.vy * dt;
        if (fr.x < 28 || fr.x > b.W - 28) { fr.vx *= -1; fr.x = Math.max(28, Math.min(b.W - 28, fr.x)); }
        if (fr.y < b.topY + 28 || fr.y > b.botY - 28) { fr.vy *= -1; fr.y = Math.max(b.topY + 28, Math.min(b.botY - 28, fr.y)); }

        if (Math.hypot(fr.x - s.player.x, fr.y - s.player.y) < fr.r + 16) {
          s.fragmentsGot += 1;
          s.score += 55;
          if (api && api.addScore) api.addScore(55);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          emitSparks(s, fr.x, fr.y, "#fde047", 12);
          s.fragments.splice(i, 1);
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      const prog = Math.min(1, s.survived / s.surviveSec);
      if (api && api.setProgress) api.setProgress(prog);

      if (s.survived >= s.surviveSec && !s.done) {
        s.done = true;
        const bonus = s.hp * 60 + s.fragmentsGot * 20;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(2);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Rideaux néon maîtrisés !", {
            dinosSaved: 2,
            perfect: s.hp === s.hpMax && s.fragmentsGot >= 4,
            stars: Math.min(10, 6 + s.hp + Math.min(3, Math.floor(s.fragmentsGot / 2)))
          });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      ctx.fillStyle = "#050914";
      ctx.fillRect(0, 0, b.W, b.H);

      // Grille d'arène
      ctx.strokeStyle = "rgba(192, 132, 252, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 40; x < b.W; x += 56) {
        ctx.beginPath(); ctx.moveTo(x, b.topY); ctx.lineTo(x, b.botY); ctx.stroke();
      }
      for (let y = b.topY + 40; y < b.botY; y += 56) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(b.W, y); ctx.stroke();
      }

      // Fragments dorés
      for (const fr of s.fragments) {
        const r = fr.r + Math.sin(fr.pulse) * 1.8;
        ctx.save();
        ctx.translate(fr.x, fr.y);
        ctx.rotate(s.time * 2.2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.beginPath(); ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(r * 0.78, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.78, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Balles géométriques danmaku
      for (const bl of s.bullets) {
        ctx.fillStyle = bl.col;
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r + 2.5, 0, Math.PI * 2);
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r * 0.45, 0, Math.PI * 2); ctx.fill();
      }

      // Étincelles
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
        ctx.restore();
      }

      // Alien + cœur/hitbox centrale très lisible
      ctx.save();
      if (s.invuln > 0 && Math.floor(s.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.player.x, s.player.y, { scale: 0.68, time: s.time });
      }
      // Aura de graze
      ctx.strokeStyle = "rgba(56, 214, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(s.player.x, s.player.y, s.player.r + 14, 0, Math.PI * 2); ctx.stroke();
      // Petit cœur/hitbox centrale bien visible
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(s.player.x, s.player.y, s.player.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${s.flash * 0.45})`;
        ctx.fillRect(0, 0, b.W, b.H);
      }

      // HUD
      const left = Math.max(0, Math.ceil(s.surviveSec - s.survived));
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#f9a8d4";
      ctx.fillText(`☄️ Survie ${left}s`, 18, b.hudY);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`✨ Fragments ${s.fragmentsGot}`, b.W * 0.52, b.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fb7185" : "#86efac";
      ctx.fillText(`🛡️ ${s.hp}/${s.hpMax}`, b.W - 18, b.hudY);
    }
  });
})();
