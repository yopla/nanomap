// Dash Comète — Éclats Fractals (games/dash_fractal/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 520;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function spawnEnemy(s) {
    const armored = Math.random() < 0.22;
    const cols = 4 + Math.floor(Math.random() * 4);
    const rows = 4 + Math.floor(Math.random() * 3);
    const w = cols * 10;
    const h = rows * 10;
    const cells = [];
    for (let i = 0; i < cols * rows; i++) {
      cells.push(armored ? (i % 2 === 0 ? "#ef4444" : "#991b1b") : `hsl(${Math.floor(Math.random() * 360)}, 85%, 60%)`);
    }
    s.enemies.push({
      x: 12 + Math.random() * (VW - w - 24),
      y: -h,
      w,
      h,
      cols,
      rows,
      vy: armored ? 1.45 + Math.random() * 0.9 : 1.65 + Math.random() * 1.5,
      armored,
      cells
    });
  }

  function spawnFractalBox(s, x, y, vx, vy, r, color) {
    if (s.fractalBoxes.length >= 76) return;
    s.fractalBoxes.push({
      x,
      y,
      vx,
      vy,
      r,
      rot: 0,
      vr: (Math.random() > 0.5 ? 1 : -1) * 10,
      color,
      age: 0
    });
  }

  function splitFractalBox(s, b, bounceDir) {
    if (b.r <= 5 || s.fractalBoxes.length >= 72) return;
    for (let i = 0; i < 4; i++) {
      const nr = b.r / (1.35 + Math.random() * 0.65);
      let nvx;
      let nvy;
      if (bounceDir === "wall") {
        nvx = -b.vx * (0.4 + Math.random() * 1.1);
        nvy = b.vy * (0.7 + Math.random() * 0.3) - 1.2;
      } else {
        nvx = (b.vx || (Math.random() - 0.5) * 4) * (0.5 + Math.random() * 1.1) + (Math.random() - 0.5) * 3;
        nvy = -Math.abs(b.vy || 6) * (0.45 + Math.random() * 0.35);
      }
      spawnFractalBox(s, b.x, b.y, nvx, nvy, nr, b.color);
    }
  }

  function addPts(s, pts, api) {
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    if (api && api.setProgress) api.setProgress(Math.min(1, s.score / s.targetScore));
  }

  function shatterEnemy(s, en, fromBox, api) {
    if (!fromBox && en.armored) {
      if (s.invulnT <= 0) {
        s.hp -= 1;
        s.invulnT = 0.7;
        s.combo = 0;
        if (api && api.audio && api.audio.playFail) api.audio.playFail();
        if (s.hp <= 0) {
          s.ended = true;
          api.fail("Bouclier brisé sur un bloc blindé !", { score: s.score, dinosSaved: s.dinosSaved });
        }
      }
      return false;
    }

    s.combo = Math.min(9, s.combo + 1);
    const pts = (en.armored ? 36 : 20) + s.combo * 4;
    addPts(s, pts, api);
    if (api && api.audio && api.audio.playBoom) api.audio.playBoom();

    for (let r = 0; r < en.rows; r++) {
      for (let c = 0; c < en.cols; c++) {
        s.shards.push({
          x: en.x + c * 10,
          y: en.y + r * 10,
          s: 8,
          vx: (Math.random() - 0.5) * 10,
          vy: -Math.random() * 9,
          color: en.cells[r * en.cols + c]
        });
      }
    }
    for (let k = 0; k < Math.min(3, s.combo); k++) {
      s.numParts.push({
        x: en.x + en.w * 0.5,
        y: en.y + en.h * 0.5,
        vx: Math.random() * 8 - 4,
        vy: -Math.random() * 7 - 2,
        n: s.combo,
        color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 68%)`
      });
    }
    return true;
  }

  window.DinoAlienGames.register("dash_fractal", {
    init(env) {
      const p = (env && env.params) || {};
      const targetScore = Math.max(100, Number(p.targetScore) || 350);
      const maxHp = Math.max(2, Math.floor(Number(p.maxHp) || 4));
      const parts = [];
      for (let i = 0; i < 36; i++) {
        parts.push({ x: VW * 0.5, y: VH * 0.68, s: Math.max(2.4, 8.5 - i * 0.15), alpha: 1 - i / 38 });
      }
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        targetScore,
        score: 0,
        hp: maxHp,
        maxHp,
        combo: 0,
        dinosSaved: 0,
        player: { dx: VW * 0.5, dy: VH * 0.68, isMoving: false, parts, hitRects: [] },
        drag: { active: false, sx: 0, sy: 0, cx: 0, cy: 0 },
        enemies: [],
        shards: [],
        numParts: [],
        fractalBoxes: [],
        spawnTimer: 0.65,
        invulnT: 0,
        time: 0,
        ended: false
      };
      spawnEnemy(state);
      spawnEnemy(state);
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
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      const lay = getLayout(s, null);
      const vx = Math.max(8, Math.min(VW - 8, (input.x - lay.ox) / (lay.scale || 1)));
      const vy = Math.max(8, Math.min(VH - 8, (input.y - lay.oy) / (lay.scale || 1)));
      const fScale = dt * 60;

      // Pointer slingshot + dash
      if (input.justDown) {
        s.drag.active = true;
        s.drag.sx = s.drag.cx = vx;
        s.drag.sy = s.drag.cy = vy;
      } else if (input.down && s.drag.active) {
        s.drag.cx = vx;
        s.drag.cy = vy;
      }

      if ((input.justUp || !input.down) && s.drag.active) {
        s.drag.active = false;
        const dx = s.drag.sx - s.drag.cx;
        const dy = s.drag.sy - s.drag.cy;
        if (Math.hypot(dx, dy) > 16) {
          const color = `hsl(${Math.floor(Math.random() * 360)}, 90%, 62%)`;
          spawnFractalBox(s, s.drag.sx, s.drag.sy, dx * 0.14, dy * 0.14, 22, color);
          s.player.isMoving = true;
          s.player.dx = Math.max(16, Math.min(VW - 16, s.drag.sx + dx * 0.8));
          s.player.dy = Math.max(16, Math.min(VH - 16, s.drag.sy + dy * 0.8));
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        } else {
          s.combo = 0;
          s.player.isMoving = true;
          s.player.dx = s.drag.cx;
          s.player.dy = s.drag.cy;
        }
      }

      // Keyboard controls
      let km = false;
      if (input.keys.left) { s.player.dx = Math.max(12, s.player.dx - 420 * dt); km = true; }
      if (input.keys.right) { s.player.dx = Math.min(VW - 12, s.player.dx + 420 * dt); km = true; }
      if (input.keys.up) { s.player.dy = Math.max(12, s.player.dy - 420 * dt); km = true; }
      if (input.keys.down) { s.player.dy = Math.min(VH - 12, s.player.dy + 420 * dt); km = true; }
      if (km) s.player.isMoving = true;

      if (input.justKeys && input.justKeys.action) {
        const head = s.player.parts[0];
        const color = `hsl(${Math.floor(Math.random() * 360)}, 90%, 62%)`;
        spawnFractalBox(s, head.x, head.y, (Math.random() - 0.5) * 5, -9.5, 22, color);
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      // Trailing comet + swept hit interpolation
      const parts = s.player.parts;
      const tailEnd = parts[parts.length - 1];
      const pastX = parts[0].x;
      const pastY = parts[0].y;
      if (Math.abs((s.player.dx - parts[0].x) / 3) < 0.25 && Math.abs((s.player.dy - parts[0].y) / 3) < 0.25) {
        s.player.isMoving = false;
      }
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += ((s.player.dx - p.x) / (3 + i * 0.1)) * Math.min(1.5, fScale);
        p.y += ((s.player.dy - p.y) / (3 + i * 0.1)) * Math.min(1.5, fScale);
      }

      s.player.hitRects = [];
      const head = parts[0];
      const distMove = Math.hypot(head.x - pastX, head.y - pastY);
      const steps = Math.max(1, Math.ceil(distMove / 6));
      for (let st = 0; st <= steps; st++) {
        const t = st / steps;
        s.player.hitRects.push({
          x: pastX + (head.x - pastX) * t - 7,
          y: pastY + (head.y - pastY) * t - 7,
          w: 14,
          h: 14
        });
      }
      if (s.player.isMoving) {
        s.player.hitRects.push({ x: tailEnd.x - 4, y: tailEnd.y - 4, w: 8, h: 8 });
      }

      // Spawner
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = Math.max(0.55, 1.0 - s.time * 0.008);
        if (s.enemies.length < 7) spawnEnemy(s);
      }

      // Fractal boxes
      for (let i = s.fractalBoxes.length - 1; i >= 0; i--) {
        const b = s.fractalBoxes[i];
        b.age += dt;
        b.vy += 0.32 * fScale;
        b.x += b.vx * fScale;
        b.y += b.vy * fScale;
        b.rot += b.vr * fScale;

        let removed = false;
        for (let j = s.enemies.length - 1; j >= 0; j--) {
          const en = s.enemies[j];
          if (b.x + b.r > en.x && b.x - b.r < en.x + en.w && b.y + b.r > en.y && b.y - b.r < en.y + en.h) {
            shatterEnemy(s, en, true, api);
            s.enemies.splice(j, 1);
            splitFractalBox(s, b, "floor");
            s.fractalBoxes.splice(i, 1);
            removed = true;
            break;
          }
        }
        if (removed) continue;

        if (b.x > VW || b.x < 0) {
          b.x = Math.max(0, Math.min(VW, b.x));
          splitFractalBox(s, b, "wall");
          s.fractalBoxes.splice(i, 1);
        } else if (b.y > VH - b.r) {
          b.y = VH - b.r;
          splitFractalBox(s, b, "floor");
          s.fractalBoxes.splice(i, 1);
        }
      }

      // Mosaic blocks
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i];
        en.y += en.vy * fScale;

        let hitByPlayer = false;
        if (s.player.isMoving || distMove > 1.5) {
          for (const hr of s.player.hitRects) {
            if (hr.x < en.x + en.w && hr.x + hr.w > en.x && hr.y < en.y + en.h && hr.y + hr.h > en.y) {
              hitByPlayer = true;
              break;
            }
          }
        }
        if (hitByPlayer) {
          shatterEnemy(s, en, false, api);
          s.enemies.splice(i, 1);
          if (s.ended) return;
          continue;
        }

        if (en.y > VH) {
          if (!en.armored) {
            s.hp -= 1;
            if (api && api.audio && api.audio.playFail) api.audio.playFail();
            if (s.hp <= 0) {
              s.ended = true;
              api.fail("Les cristaux ont percé la base !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
          }
          s.enemies.splice(i, 1);
        }
      }

      // Shards & combo numbers
      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        sh.vy += 0.45 * fScale;
        sh.x += sh.vx * fScale;
        sh.y += sh.vy * fScale;
        if (sh.y > VH + 10 || sh.x < -20 || sh.x > VW + 20) {
          addPts(s, 1, api);
          s.shards.splice(i, 1);
        }
      }
      for (let i = s.numParts.length - 1; i >= 0; i--) {
        const np = s.numParts[i];
        np.vy += 0.38 * fScale;
        np.x += np.vx * fScale;
        np.y += np.vy * fScale;
        if (np.y > VH + 20) {
          addPts(s, 5, api);
          s.numParts.splice(i, 1);
        }
      }

      if (s.score >= s.targetScore && !s.ended) {
        s.ended = true;
        s.dinosSaved += 2;
        if (api && api.saveDino) api.saveDino(2);
        const bonus = s.hp * 25;
        addPts(s, bonus, api);
        api.win("Cristaux pulvérisés !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.hp === s.maxHp
        });
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#080c18";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#060c18";
      ctx.fillRect(0, 0, VW, VH);

      // Enemies
      for (const en of s.enemies) {
        for (let r = 0; r < en.rows; r++) {
          for (let c = 0; c < en.cols; c++) {
            ctx.fillStyle = en.cells[r * en.cols + c];
            ctx.fillRect(en.x + c * 10, en.y + r * 10, 9, 9);
          }
        }
        ctx.strokeStyle = en.armored ? "#fecaca" : "rgba(255,255,255,0.45)";
        ctx.lineWidth = en.armored ? 2 : 1;
        ctx.strokeRect(en.x, en.y, en.w, en.h);
        if (en.armored) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 14px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("☠", en.x + en.w * 0.5, en.y + en.h * 0.5 + 5);
        }
      }

      // Shards
      for (const sh of s.shards) {
        ctx.fillStyle = sh.color;
        ctx.fillRect(sh.x, sh.y, sh.s, sh.s);
      }

      // Combo numbers
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "center";
      for (const np of s.numParts) {
        ctx.fillStyle = np.color;
        ctx.fillText(String(np.n), np.x, np.y);
      }

      // Fractal boxes
      for (const b of s.fractalBoxes) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate((b.rot * Math.PI) / 180);
        ctx.fillStyle = b.color;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2);
        ctx.strokeRect(-b.r, -b.r, b.r * 2, b.r * 2);
        ctx.restore();
      }

      // Slingshot aim preview
      if (s.drag.active && Math.hypot(s.drag.cx - s.drag.sx, s.drag.cy - s.drag.sy) > 16) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(s.drag.sx, s.drag.sy);
        ctx.lineTo(s.drag.cx, s.drag.cy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = "#f43f5e";
        ctx.strokeRect(s.drag.sx - 18, s.drag.sy - 18, 36, 36);
      }

      // Comet trail + Alien Hero head
      for (let i = s.player.parts.length - 1; i >= 0; i--) {
        const p = s.player.parts[i];
        ctx.fillStyle = `rgba(244, 63, 94, ${p.alpha})`;
        ctx.fillRect(p.x - p.s * 0.5, p.y - p.s * 0.5, p.s, p.s);
      }
      const head = s.player.parts[0];
      if (window.DinoAlienVisuals) {
        ctx.save();
        if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
        window.DinoAlienVisuals.drawAlienHero(ctx, head.x, head.y, { scale: 0.52, doodle: false, time: s.time });
        ctx.restore();
      } else {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(244, 63, 94, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);

      ctx.restore();

      // HUD
      ctx.fillStyle = "#ffe4e6";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`☄️ ${s.score}/${s.targetScore}   🛡️ ${s.hp}   ×${Math.max(1, s.combo)}`, 18, lay.hudY);
    }
  });
})();
