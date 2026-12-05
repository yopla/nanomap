// Bélier Cinétique — Sumo Plasma (games/belier_cinetique/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA = 512;
  const RING_R = 208;

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - arenaTop - 16);
    const size = Math.min(availW, availH);
    const ox = (W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    return { top, hudY, ox, oy, size, scale: size / ARENA };
  }

  function spawnCore(s) {
    const a = Math.random() * Math.PI * 2;
    const dist = 28 + Math.random() * 88;
    s.cores.push({
      x: 256 + Math.cos(a) * dist,
      y: 256 + Math.sin(a) * dist,
      rx: 0,
      ry: 0,
      r: 18
    });
  }

  function addSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 145;
      s.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.36 + Math.random() * 0.2, maxLife: 0.56, col });
    }
  }

  window.DinoAlienGames.register("belier_cinetique", {
    init(env) {
      const p = env.params || {};
      const targetKOs = Math.max(4, Math.floor(Number(p.targetKOs) || 8));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        cx: 256,
        cy: 356,
        vx: 0,
        vy: 0,
        ang: -Math.PI / 2,
        aimX: 256,
        aimY: 180,
        thrusting: false,
        cores: [],
        mines: [
          { ang: 0, rad: 122, spd: 0.78, x: 378, y: 256 },
          { ang: Math.PI, rad: 122, spd: 0.78, x: 134, y: 256 }
        ],
        sparks: [],
        kos: 0,
        targetKOs,
        lives: maxLives,
        maxLives,
        invuln: 0.8,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
      for (let i = 0; i < 4; i++) spawnCore(state);
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, s.safeTop);
      const f = dt * 60;

      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

      // Aim + thrust from pointer or keyboard
      let kx = 0;
      let ky = 0;
      if (input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }

      if (input.down || Math.abs(input.dx || 0) > 0.5 || Math.abs(input.dy || 0) > 0.5) {
        if (Number.isFinite(input.x) && Number.isFinite(input.y)) {
          s.aimX = (input.x - lay.ox) / lay.scale;
          s.aimY = (input.y - lay.oy) / lay.scale;
        }
      }

      let thrusting = false;
      if (kx !== 0 || ky !== 0) {
        s.ang = Math.atan2(ky, kx);
        thrusting = true;
      } else {
        s.ang = Math.atan2(s.aimY - s.cy, s.aimX - s.cx);
        if (input.down || (input.keys && input.keys.action)) {
          thrusting = true;
        }
      }
      s.thrusting = thrusting;

      const fric = Math.pow(0.84, f);
      s.vx *= fric;
      s.vy *= fric;
      if (thrusting) {
        const ms = 4.9;
        s.vx = Math.cos(s.ang) * ms;
        s.vy = Math.sin(s.ang) * ms;
      }
      s.cx += s.vx * f;
      s.cy += s.vy * f;

      // Keep player inside outer ring bounce
      const pd = Math.hypot(s.cx - 256, s.cy - 256);
      if (pd > RING_R - 15) {
        const nx = (s.cx - 256) / pd;
        const ny = (s.cy - 256) / pd;
        s.cx = 256 + nx * (RING_R - 15);
        s.cy = 256 + ny * (RING_R - 15);
        s.vx *= -0.5;
        s.vy *= -0.5;
      }

      // Rival cores & momentum transfer (faithful to diia.html)
      for (let i = s.cores.length - 1; i >= 0; i--) {
        const w = s.cores[i];
        const toC = Math.atan2(256 - w.y, 256 - w.x);
        const cdist = Math.hypot(256 - w.x, 256 - w.y);
        if (cdist > 18) {
          w.rx += Math.cos(toC) * 0.11 * f;
          w.ry += Math.sin(toC) * 0.11 * f;
        }

        const d = Math.hypot(w.x - s.cx, w.y - s.cy);
        if (d < w.r + 17) {
          const nx = (w.x - s.cx) / (d || 1);
          const ny = (w.y - s.cy) / (d || 1);
          w.rx = s.vx * 2.15 + nx * 2.5;
          w.ry = s.vy * 2.15 + ny * 2.5;
          w.x = s.cx + nx * (w.r + 17.5);
          w.y = s.cy + ny * (w.r + 17.5);
          addSparks(s, (w.x + s.cx) * 0.5, (w.y + s.cy) * 0.5, "#38d6ff", 6);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }

        for (let j = i - 1; j >= 0; j--) {
          const o = s.cores[j];
          const cd = Math.hypot(w.x - o.x, w.y - o.y);
          if (cd < w.r + o.r && cd > 0.01) {
            const nx = (w.x - o.x) / cd;
            const ny = (w.y - o.y) / cd;
            const push = (w.r + o.r - cd) * 0.5;
            w.x += nx * push;
            w.y += ny * push;
            o.x -= nx * push;
            o.y -= ny * push;
            const trx = w.rx;
            const try_ = w.ry;
            w.rx = o.rx * 0.9 + nx * 1.2;
            w.ry = o.ry * 0.9 + ny * 1.2;
            o.rx = trx * 0.9 - nx * 1.2;
            o.ry = try_ * 0.9 - ny * 1.2;
          }
        }

        w.x += w.rx * f;
        w.y += w.ry * f;
        w.rx *= fric;
        w.ry *= fric;

        if (Math.hypot(w.x - 256, w.y - 256) > RING_R + 6) {
          s.kos += 1;
          s.dinosSaved += 1;
          const pts = 45;
          s.score += pts;
          addSparks(s, w.x, w.y, "#4ade80", 14);
          s.cores.splice(i, 1);
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.saveDino) api.saveDino(1);
            if (api.setProgress) api.setProgress(Math.min(1, s.kos / s.targetKOs));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.kos >= s.targetKOs) {
            const bonus = 80 + s.lives * 30;
            s.score += bonus;
            if (api && api.addScore) api.addScore(bonus);
            s.ended = true;
            if (api && api.win) {
              api.win("Arène plasma nettoyée !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
            }
            return;
          }
          spawnCore(s);
        }
      }

      // Orbiting red plasma mines
      for (const m of s.mines) {
        m.ang += m.spd * dt;
        m.x = 256 + Math.cos(m.ang) * m.rad;
        m.y = 256 + Math.sin(m.ang) * m.rad;
        if (s.invuln <= 0 && Math.hypot(s.cx - m.x, s.cy - m.y) < 26) {
          s.lives -= 1;
          s.invuln = 1.25;
          addSparks(s, s.cx, s.cy, "#f43f5e", 16);
          s.vx *= -1.4;
          s.vy *= -1.4;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Coque détruite par les mines !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, safeTop);
      const sc = lay.scale;
      const rcx = lay.ox + 256 * sc;
      const rcy = lay.oy + 256 * sc;

      ctx.fillStyle = "#080c15";
      ctx.fillRect(0, 0, s.W, s.H);

      // Sumo plasma ring
      ctx.beginPath();
      ctx.arc(rcx, rcy, RING_R * sc, 0, Math.PI * 2);
      ctx.fillStyle = "#0d1422";
      ctx.fill();
      ctx.strokeStyle = "#ff5e6c";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rcx, rcy, 48 * sc, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56,214,255,0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Orbiting mines
      for (const m of s.mines) {
        ctx.beginPath();
        ctx.arc(lay.ox + m.x * sc, lay.oy + m.y * sc, 11 * sc, 0, Math.PI * 2);
        ctx.fillStyle = "#f43f5e";
        ctx.fill();
        ctx.strokeStyle = "#fecdd3";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Rival cores
      for (const w of s.cores) {
        const wx = lay.ox + w.x * sc;
        const wy = lay.oy + w.y * sc;
        ctx.beginPath();
        ctx.arc(wx, wy, w.r * sc, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(253,224,71,0.24)";
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.fillRect(lay.ox + sp.x * sc - 2, lay.oy + sp.y * sc - 2, 4, 4);
        ctx.restore();
      }

      // Player bumper ship
      if (s.invuln <= 0 || Math.floor(s.time * 15) % 2 === 0) {
        const px = lay.ox + s.cx * sc;
        const py = lay.oy + s.cy * sc;
        ctx.beginPath();
        ctx.arc(px, py, 16 * sc, 0, Math.PI * 2);
        ctx.fillStyle = s.thrusting ? "rgba(56,214,255,0.42)" : "rgba(56,214,255,0.2)";
        ctx.fill();
        ctx.strokeStyle = "#38d6ff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(s.ang) * 20 * sc, py + Math.sin(s.ang) * 20 * sc);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), time: s.time });
        }
      }

      // HUD
      ctx.fillStyle = "#ffe4e6";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "💥 " + s.kos + "/" + s.targetKOs + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)),
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
