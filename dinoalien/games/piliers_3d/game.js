// Piliers Traveling-Z — Tunnel 3D (games/piliers_3d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const Z_REF = 0.34;

  function getProjMetrics(W, H, safeTop) {
    const playTop = Math.max(108, Number(safeTop) || 108) + 42;
    const playH = Math.max(200, H - playTop - 16);
    const vx = W * 0.5;
    const vy = playTop + playH * 0.30;
    const playerY = vy + playH * 0.58;
    const spreadX = Math.min(W * 0.39, 240);
    return { playTop, playH, vx, vy, playerY, spreadX };
  }

  function spawnPillar(z) {
    return {
      wx: (Math.random() - 0.5) * 2.3,
      ww: 0.16 + Math.random() * 0.10,
      z: z !== undefined ? z : 4.2,
      hue: 310 + Math.random() * 45,
      hitDone: false
    };
  }

  function spawnStar(pillars) {
    let wx = (Math.random() - 0.5) * 1.75;
    for (let t = 0; t < 5; t++) {
      const cand = (Math.random() - 0.5) * 1.75;
      const blocked = pillars.some((p) => p.z > 3.2 && Math.abs(p.wx - cand) < p.ww + 0.25);
      if (!blocked) { wx = cand; break; }
    }
    return { wx, z: 4.2, phase: Math.random() * Math.PI * 2 };
  }

  window.DinoAlienGames.register("piliers_3d", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const maxLives = Math.max(1, Math.floor(Number(p.initialLives) || 3));
      const pillars = [];
      for (let i = 0; i < 11; i++) {
        const pil = spawnPillar(1.2 + i * 0.28);
        // Laisse le couloir central libre au tout début
        if (pil.z < 1.8 && Math.abs(pil.wx) < 0.35) pil.wx = pil.wx >= 0 ? 0.65 : -0.65;
        pillars.push(pil);
      }
      const stars = [
        { wx: 0.0, z: 2.0, phase: 0 },
        { wx: 0.45, z: 3.1, phase: 1.4 }
      ];
      return {
        W, H, safeTop,
        pxWorld: 0,
        lives: maxLives,
        maxLives,
        baseSpeed: Number(p.baseSpeed) || 1.25,
        starsCollected: 0,
        targetStars: Math.max(4, Math.floor(Number(p.targetStars) || 12)),
        pillars,
        stars,
        sparks: [],
        spawnPillarT: 0.25,
        spawnStarT: 0.85,
        invulnT: 0.5,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const m = getProjMetrics(s.W, s.H, safeTop);
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      // Contrôle latéral (glissement ou flèches)
      if (input.keys.left) s.pxWorld -= 2.1 * dt;
      if (input.keys.right) s.pxWorld += 2.1 * dt;
      if (input.down) {
        const targetWorld = (input.x - m.vx) / Math.max(80, m.spreadX);
        s.pxWorld += (targetWorld - s.pxWorld) * Math.min(1, dt * 11);
      }
      s.pxWorld = Math.max(-1.05, Math.min(1.05, s.pxWorld));

      const playerX = m.vx + s.pxWorld * m.spreadX;
      const speedZ = s.baseSpeed + Math.min(0.65, s.time * 0.02);

      s.spawnPillarT -= dt;
      if (s.spawnPillarT <= 0) {
        s.pillars.push(spawnPillar(4.2));
        s.spawnPillarT = 0.26;
      }

      s.spawnStarT -= dt;
      if (s.spawnStarT <= 0) {
        s.stars.push(spawnStar(s.pillars));
        s.spawnStarT = 1.35;
      }

      // Mise à jour des piliers 3D
      for (let i = s.pillars.length - 1; i >= 0; i--) {
        const pil = s.pillars[i];
        pil.z -= speedZ * dt;
        const scale = Z_REF / Math.max(0.14, pil.z);
        const sx = m.vx + (pil.wx - s.pxWorld * 0.26) * m.spreadX * scale;
        const pw = pil.ww * m.spreadX * scale;

        if (!pil.hitDone && pil.z <= 0.40 && pil.z >= 0.22) {
          if (Math.abs(sx - playerX) < pw * 0.45 + 15) {
            pil.hitDone = true;
            if (s.invulnT <= 0) {
              s.lives -= 1;
              s.invulnT = 1.1;
              if (api.audio) api.audio.playBoom();
              for (let k = 0; k < 12; k++) {
                const a = Math.random() * Math.PI * 2;
                s.sparks.push({ x: playerX, y: m.playerY, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.4, col: "#fb7185" });
              }
              if (s.lives <= 0) {
                s.ended = true;
                api.fail("Collision avec un pilier !", { score: s.score, dinosSaved: s.dinosSaved });
                return;
              }
            }
          }
        }
        if (pil.z < 0.16) s.pillars.splice(i, 1);
      }

      // Mise à jour des étoiles-dinos
      for (let i = s.stars.length - 1; i >= 0; i--) {
        const st = s.stars[i];
        st.z -= speedZ * dt;
        const scale = Z_REF / Math.max(0.14, st.z);
        const sx = m.vx + (st.wx - s.pxWorld * 0.26) * m.spreadX * scale;
        const sy = m.vy + (m.playH * 0.52) * scale;

        if (st.z <= 0.48 && st.z >= 0.18 && Math.abs(sx - playerX) < 34) {
          s.starsCollected += 1;
          s.score += 30;
          api.addScore(30);
          if (s.starsCollected % 3 === 0) {
            s.dinosSaved += 1;
            api.saveDino(1);
          }
          api.setProgress(s.starsCollected / s.targetStars);
          if (api.audio) api.audio.playCoin();
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            s.sparks.push({ x: sx, y: sy, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: 0.4, col: "#fde047" });
          }
          s.stars.splice(i, 1);
          if (s.starsCollected >= s.targetStars) {
            const bonus = s.lives * 20;
            s.score += bonus;
            api.addScore(bonus);
            s.ended = true;
            api.win("Tunnel 3D traversé !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.lives === s.maxLives
            });
            return;
          }
          continue;
        }
        if (st.z < 0.16) s.stars.splice(i, 1);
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
      const hudY = Math.round(safeTop + 22);
      const m = getProjMetrics(s.W, s.H, safeTop);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#090418");
      g.addColorStop(0.55, "#190a2e");
      g.addColorStop(1, "#090d1e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, m.playTop, s.W, Math.max(10, s.H - m.playTop));
      ctx.clip();

      // Lignes de fuite perspective 3D (tunnel sol + plafond)
      ctx.strokeStyle = "rgba(244, 114, 182, 0.25)";
      ctx.lineWidth = 1.4;
      for (let k = -4; k <= 4; k++) {
        const fx = m.vx + (k * 0.35 - s.pxWorld * 0.26) * m.spreadX * 1.45;
        ctx.beginPath();
        ctx.moveTo(m.vx, m.vy);
        ctx.lineTo(fx, s.H + 10);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(m.vx, m.vy);
        ctx.lineTo(fx, m.playTop - 10);
        ctx.stroke();
      }
      // Lignes horizontales z-scrolling
      for (let i = 1; i <= 7; i++) {
        const zz = ((i * 0.55 - (s.time * s.baseSpeed) % 0.55) + 0.55);
        const sc = Z_REF / zz;
        const fy = m.vy + (m.playH * 0.58) * sc;
        if (fy >= m.vy && fy <= s.H) {
          ctx.beginPath();
          ctx.moveTo(0, fy);
          ctx.lineTo(s.W, fy);
          ctx.stroke();
        }
      }

      // Tri back-to-front (Z décroissant) des piliers + étoiles
      const items = [];
      for (const pil of s.pillars) items.push({ kind: "p", z: pil.z, obj: pil });
      for (const st of s.stars) items.push({ kind: "s", z: st.z, obj: st });
      items.sort((a, b) => b.z - a.z);

      for (const it of items) {
        const scale = Z_REF / Math.max(0.14, it.z);
        const depthAlpha = Math.max(0.15, Math.min(1, (4.3 - it.z) / 2.2));
        if (it.kind === "p") {
          const pil = it.obj;
          const sx = m.vx + (pil.wx - s.pxWorld * 0.26) * m.spreadX * scale;
          const pw = Math.max(4, pil.ww * m.spreadX * scale);
          const botY = m.vy + (m.playH * 0.58) * scale;
          const topY = m.vy - (m.playH * 0.40) * scale;
          ctx.save();
          ctx.globalAlpha = depthAlpha;
          ctx.fillStyle = "hsla(" + Math.round(pil.hue) + ", 80%, 24%, 0.72)";
          ctx.strokeStyle = "hsl(" + Math.round(pil.hue) + ", 92%, 68%)";
          ctx.lineWidth = Math.max(1.2, 2.6 * scale);
          ctx.fillRect(sx - pw * 0.5, topY, pw, botY - topY);
          ctx.strokeRect(sx - pw * 0.5, topY, pw, botY - topY);
          ctx.restore();
        } else {
          const st = it.obj;
          const sx = m.vx + (st.wx - s.pxWorld * 0.26) * m.spreadX * scale;
          const sy = m.vy + (m.playH * 0.52) * scale + Math.sin(s.time * 5 + st.phase) * 5 * scale;
          const sr = Math.max(4, 15 * scale);
          ctx.save();
          ctx.globalAlpha = depthAlpha;
          ctx.fillStyle = "#fde047";
          ctx.strokeStyle = "#fffbeb";
          ctx.lineWidth = Math.max(1.2, 2.4 * scale);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (scale > 0.32 && window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawDino(ctx, sx, sy, { scale: Math.min(0.45, 0.36 * scale), time: s.time });
          }
          ctx.restore();
        }
      }

      // Étincelles
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / 0.4);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Alien au premier plan
      const playerX = m.vx + s.pxWorld * m.spreadX;
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, playerX, m.playerY, { scale: 0.72, time: s.time });
      }
      ctx.restore();
      ctx.restore();

      ctx.fillStyle = "#fbcfe8";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🏛️ ⭐ " + s.starsCollected + "/" + s.targetStars + "   " + "❤️".repeat(Math.max(0, s.lives)) + "   PTS " + s.score, 18, hudY);
    }
  });
})();
