// Fouet Fibres IK — Éclats Dorés (games/fouet_fibres/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function buildStrands(cx, cy, segLen) {
    const strands = [];
    const strandCount = 6;
    const segCount = 12;
    for (let s = 0; s < strandCount; s++) {
      const pts = [];
      for (let i = 0; i < segCount; i++) {
        pts.push({ x: cx, y: cy + i * segLen * 0.85, px: cx, py: cy + i * segLen * 0.85 });
      }
      strands.push({
        pts,
        segLen: segLen + (s % 2) * 1.4,
        phase: (s / strandCount) * Math.PI * 2,
        hue: 280 + s * 14
      });
    }
    return strands;
  }

  function spawnEnemy(W, H, top, root) {
    const minY = top + 44;
    const side = Math.floor(Math.random() * 4);
    let x = W * 0.5;
    let y = minY + 20;
    if (side === 0) { x = 16 + Math.random() * Math.max(20, W - 32); y = minY + 12; }
    else if (side === 1) { x = W - 16; y = minY + 12 + Math.random() * Math.max(20, H - minY - 28); }
    else if (side === 2) { x = 16 + Math.random() * Math.max(20, W - 32); y = H - 16; }
    else { x = 16; y = minY + 12 + Math.random() * Math.max(20, H - minY - 28); }

    const ang = Math.atan2(root.y - y, root.x - x);
    const sp = 56 + Math.random() * 34;
    return { x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 11 };
  }

  window.DinoAlienGames.register("fouet_fibres", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const minY = safeTop + 42;
      const cx = W * 0.5;
      const cy = minY + (H - minY) * 0.5;
      const targetBreak = Math.max(4, Math.floor(Number(p.targetBreak) || 12));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const segLen = Math.max(9.5, Math.min(13.5, Math.min(W, H - minY) * 0.025));

      const root = { x: cx, y: cy, vx: 0, vy: 0 };
      const enemies = [];
      for (let i = 0; i < 4; i++) enemies.push(spawnEnemy(W, H, safeTop, root));

      return {
        W,
        H,
        safeTop,
        root,
        ptr: { x: cx, y: cy },
        strands: buildStrands(cx, cy, segLen),
        enemies,
        shards: [],
        bursts: [],
        targetBreak,
        maxLives,
        lives: maxLives,
        smashed: 0,
        collected: 0,
        score: 0,
        dinosSaved: 0,
        invuln: 0.6,
        spawnT: 0,
        suctionActive: false,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      const oldW = s.W || W;
      const oldH = s.H || H;
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = getSafeTop(s);
      const minY = top + 44;
      s.W = W;
      s.H = H;
      const clampX = (x) => Math.max(18, Math.min(W - 18, x * sx));
      const clampY = (y) => Math.max(minY, Math.min(H - 18, y * sy));
      s.root.x = clampX(s.root.x);
      s.root.y = clampY(s.root.y);
      s.ptr.x = clampX(s.ptr.x);
      s.ptr.y = clampY(s.ptr.y);
      for (const st of s.strands) {
        for (const pt of st.pts) {
          pt.x = clampX(pt.x);
          pt.y = clampY(pt.y);
          pt.px = pt.x;
          pt.py = pt.y;
        }
      }
      for (const e of s.enemies) {
        e.x = clampX(e.x);
        e.y = clampY(e.y);
      }
      for (const sh of s.shards) {
        sh.x = clampX(sh.x);
        sh.y = clampY(sh.y);
      }
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      s.invuln = Math.max(0, s.invuln - dt);
      const top = getSafeTop(s);
      const minY = top + 44;

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(20, Math.min(s.W - 20, s.ptr.x + (kx / m) * 360 * dt));
        s.ptr.y = Math.max(minY + 8, Math.min(s.H - 20, s.ptr.y + (ky / m) * 360 * dt));
      } else if (input.down || Math.abs(input.dx || 0) > 0.2 || Math.abs(input.dy || 0) > 0.2) {
        s.ptr.x = Math.max(20, Math.min(s.W - 20, input.x));
        s.ptr.y = Math.max(minY + 8, Math.min(s.H - 20, input.y));
      }

      const oldX = s.root.x;
      const oldY = s.root.y;
      s.root.x += (s.ptr.x - s.root.x) * Math.min(1, 14 * dt);
      s.root.y += (s.ptr.y - s.root.y) * Math.min(1, 14 * dt);
      s.root.vx = (s.root.x - oldX) / Math.max(0.001, dt);
      s.root.vy = (s.root.y - oldY) / Math.max(0.001, dt);
      const rootSpeed = Math.hypot(s.root.vx, s.root.vy);

      const suctionActive = !!(input.keys.action || input.rightDown || (input.down && rootSpeed < 55));
      s.suctionActive = suctionActive;

      // Fibres IK
      for (const st of s.strands) {
        const pts = st.pts;
        pts[0].px = pts[0].x;
        pts[0].py = pts[0].y;
        pts[0].x = s.root.x + Math.cos(s.time * 3 + st.phase) * 5;
        pts[0].y = s.root.y + Math.sin(s.time * 3 + st.phase) * 5;

        for (let i = 1; i < pts.length; i++) {
          const p = pts[i];
          const prev = pts[i - 1];
          p.px = p.x;
          p.py = p.y;
          if (suctionActive) {
            const ang = s.time * 5.2 + st.phase + i * 0.35;
            p.x += (s.root.x + Math.cos(ang) * (14 + i * 3.4) - p.x) * 8 * dt;
            p.y += (s.root.y + Math.sin(ang) * (14 + i * 3.4) - p.y) * 8 * dt;
          } else {
            p.x += Math.cos(s.time * 4 + st.phase + i * 0.4) * 34 * dt;
            p.y += Math.sin(s.time * 4 + st.phase + i * 0.4) * 34 * dt;
          }
          const dx = p.x - prev.x;
          const dy = p.y - prev.y;
          const d = Math.hypot(dx, dy) || 0.001;
          p.x = prev.x + (dx / d) * st.segLen;
          p.y = prev.y + (dy / d) * st.segLen;
        }
      }

      s.spawnT += dt;
      if (s.spawnT >= 1.15 && s.enemies.length < 7) {
        s.spawnT = 0;
        s.enemies.push(spawnEnemy(s.W, s.H, top, s.root));
      }

      // Spores rouges vs fouet & noyau
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        const dx = s.root.x - e.x;
        const dy = s.root.y - e.y;
        const dCore = Math.hypot(dx, dy) || 1;
        e.vx += ((dx / dCore) * 76 - e.vx * 0.5) * dt;
        e.vy += ((dy / dCore) * 76 - e.vy * 0.5) * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        let hitWhip = false;
        for (const st of s.strands) {
          for (let k = 2; k < st.pts.length; k++) {
            const pt = st.pts[k];
            const segSpeed = Math.hypot(pt.x - pt.px, pt.y - pt.py) / Math.max(0.001, dt);
            if ((segSpeed > 52 || rootSpeed > 52) && Math.hypot(e.x - pt.x, e.y - pt.y) < e.r + 10) {
              hitWhip = true;
              break;
            }
          }
          if (hitWhip) break;
        }

        if (hitWhip) {
          s.smashed += 1;
          s.score += 20;
          api.addScore(20);
          s.bursts.push({ x: e.x, y: e.y, r: 6, life: 1, col: "#e879f9" });
          if (api && api.audio) api.audio.playNote(520 + (s.smashed % 5) * 45, 0.07, "triangle");
          const dropN = s.shards.length < 22 ? 2 : 1;
          for (let shIdx = 0; shIdx < dropN; shIdx++) {
            const ang = Math.random() * Math.PI * 2;
            s.shards.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * (50 + Math.random() * 55),
              vy: Math.sin(ang) * (50 + Math.random() * 55),
              r: 6.5
            });
          }
          s.enemies.splice(i, 1);
          continue;
        }

        if (s.invuln <= 0 && dCore < e.r + 13) {
          s.lives -= 1;
          s.invuln = 1.3;
          s.bursts.push({ x: s.root.x, y: s.root.y, r: 10, life: 1, col: "#ef4444" });
          if (api && api.audio) api.audio.playBoom();
          s.enemies.splice(i, 1);
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Noyau brisé par les spores rouges !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Eclats dores & aspiration
      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        sh.vx *= Math.pow(0.25, dt);
        sh.vy *= Math.pow(0.25, dt);
        const dx = s.root.x - sh.x;
        const dy = s.root.y - sh.y;
        const d = Math.hypot(dx, dy) || 1;
        const pullRadius = suctionActive ? 220 : 105;
        if (d < pullRadius) {
          const pull = suctionActive ? (460 * (1 - d / 240) + 130) : (220 * (1 - d / 120) + 70);
          sh.vx += (dx / d) * pull * dt;
          sh.vy += (dy / d) * pull * dt;
        }
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        if (sh.x < 12) { sh.x = 12; sh.vx = Math.abs(sh.vx); }
        if (sh.x > s.W - 12) { sh.x = s.W - 12; sh.vx = -Math.abs(sh.vx); }
        if (sh.y < minY) { sh.y = minY; sh.vy = Math.abs(sh.vy); }
        if (sh.y > s.H - 12) { sh.y = s.H - 12; sh.vy = -Math.abs(sh.vy); }

        if (d < 22) {
          s.collected += 1;
          s.score += 14;
          api.addScore(14);
          if (s.collected % 2 === 0) {
            s.dinosSaved += 1;
            api.saveDino(1);
          }
          if (api && api.audio) api.audio.playCoin();
          s.bursts.push({ x: sh.x, y: sh.y, r: 4, life: 1, col: "#facc15" });
          s.shards.splice(i, 1);
        }
      }

      for (let i = s.bursts.length - 1; i >= 0; i--) {
        s.bursts[i].r += 155 * dt;
        s.bursts[i].life -= 2.5 * dt;
        if (s.bursts[i].life <= 0) s.bursts.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.smashed / s.targetBreak));

      if (s.smashed >= s.targetBreak) {
        const bonus = 80;
        s.score += bonus;
        api.addScore(bonus);
        s.dinosSaved += 1;
        api.saveDino(1);
        s.ended = true;
        api.win("Spores rouges pulvérisées au fouet !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#060914";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.strokeStyle = "rgba(232, 121, 249, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, top + 40);
      ctx.lineTo(s.W, top + 40);
      ctx.stroke();

      if (s.suctionActive) {
        ctx.save();
        ctx.strokeStyle = "rgba(192, 132, 252, 0.4)";
        ctx.fillStyle = "rgba(192, 132, 252, 0.08)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(s.root.x, s.root.y, 175, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Fibres IK
      for (const st of s.strands) {
        const pts = st.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          ctx.strokeStyle = s.suctionActive
            ? "hsla(" + (275 + i * 4) + ", 90%, " + (66 - i * 2) + "%, 0.9)"
            : "hsla(" + (st.hue + i * 3) + ", 95%, " + (64 - i * 2) + "%, 0.92)";
          ctx.lineWidth = Math.max(1.5, 6 - i * 0.4);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Eclats dores
      for (const sh of s.shards) {
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(sh.x - 1.8, sh.y - 1.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spores rouges
      for (const e of s.enemies) {
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Noyau joueur
      if (s.invuln <= 0 || Math.floor(s.invuln * 12) % 2 === 0) {
        ctx.fillStyle = s.suctionActive ? "#7e22ce" : "#a21caf";
        ctx.strokeStyle = s.suctionActive ? "#e9d5ff" : "#f5d0fe";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(s.root.x, s.root.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.root.x, s.root.y, { scale: 0.48, time: s.time });
        }
      }

      for (const b of s.bursts) {
        ctx.save();
        ctx.strokeStyle = b.col;
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#f5d0fe";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🪢 " + s.smashed + "/" + s.targetBreak + "  •  ✨ " + s.collected + "  " + "❤️".repeat(Math.max(0, s.lives)),
        20,
        hudY
      );
    }
  });
})();
