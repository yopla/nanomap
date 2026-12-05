// Barges Dérivantes — Bassin Lave (games/barges_derive/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA = 512;

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const barReserve = 28;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - arenaTop - barReserve - 12);
    const size = Math.min(availW, availH);
    const ox = (W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    return { top, hudY, ox, oy, size, scale: size / ARENA };
  }

  function isInsideRect(kx, ky, rx, ry, rad) {
    return kx >= rx - rad && kx <= rx + rad && ky >= ry - rad && ky <= ry + rad;
  }

  function addParticles(s, x, y, col, count, spdMax) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * (spdMax || 90);
      s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, maxLife: 0.4, col });
    }
  }

  window.DinoAlienGames.register("barges_derive", {
    init(env) {
      const p = env.params || {};
      const beaconCount = Math.max(3, Math.floor(Number(p.beaconCount) || 6));
      const maxEnergy = Math.max(40, Number(p.maxEnergy) || 100);

      const barges = [
        { cx: 256, cy: 256, ox: 256, oy: 256, vx: 80, vy: 112, rad: 48, col: "#38d6ff" },
        { cx: 130, cy: 140, ox: 130, oy: 140, vx: -102, vy: 74, rad: 44, col: "#fb923c" },
        { cx: 382, cy: 365, ox: 382, oy: 365, vx: 92, vy: -94, rad: 44, col: "#facc15" }
      ];

      const beacons = [];
      for (let i = 0; i < beaconCount; i++) {
        const angle = (i / beaconCount) * Math.PI * 2 + 0.35;
        const dist = 105 + (i % 2) * 58 + Math.random() * 28;
        beacons.push({
          x: Math.max(54, Math.min(ARENA - 54, 256 + Math.cos(angle) * dist)),
          y: Math.max(54, Math.min(ARENA - 54, 256 + Math.sin(angle) * dist)),
          done: false
        });
      }

      return {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        barges,
        beacons,
        particles: [],
        px: barges[0].cx,
        py: barges[0].cy,
        pa: -Math.PI / 2,
        onBarge: true,
        energy: maxEnergy,
        maxEnergy,
        minEnergy: maxEnergy,
        collected: 0,
        beaconCount,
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
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, s.safeTop);

      const moveSpeed = 205;
      let kx = 0;
      let ky = 0;
      if (input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }

      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky) || 1;
        const nx = kx / mag;
        const ny = ky / mag;
        s.pa = Math.atan2(ny, nx);
        s.px += nx * moveSpeed * dt;
        s.py += ny * moveSpeed * dt;
      } else if (input.down) {
        const mx = (input.x - lay.ox) / lay.scale;
        const my = (input.y - lay.oy) / lay.scale;
        const dx = mx - s.px;
        const dy = my - s.py;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          s.pa = Math.atan2(dy, dx);
          const spd = Math.min(moveSpeed, d * 4.5);
          s.px += (dx / d) * spd * dt;
          s.py += (dy / d) * spd * dt;
        }
      }

      // Drifting barges carry the player (faithful to barque.html)
      let riding = false;
      for (const b of s.barges) {
        b.ox = b.cx;
        b.oy = b.cy;
        b.cx += b.vx * dt;
        b.cy += b.vy * dt;
        if (b.cx >= ARENA - b.rad - 12 && b.vx > 0) b.vx = -b.vx;
        if (b.cx <= b.rad + 12 && b.vx < 0) b.vx = -b.vx;
        if (b.cy >= ARENA - b.rad - 12 && b.vy > 0) b.vy = -b.vy;
        if (b.cy <= b.rad + 12 && b.vy < 0) b.vy = -b.vy;

        const insideNow = isInsideRect(s.px, s.py, b.cx, b.cy, b.rad);
        const insideOld = isInsideRect(s.px, s.py, b.ox, b.oy, b.rad);
        if (!insideNow && insideOld) {
          s.px += b.cx - b.ox;
          s.py += b.cy - b.oy;
          riding = true;
        } else if (insideNow) {
          s.px += b.vx * dt;
          s.py += b.vy * dt;
          riding = true;
        }
      }
      s.onBarge = riding;

      s.px = Math.max(16, Math.min(ARENA - 16, s.px));
      s.py = Math.max(16, Math.min(ARENA - 16, s.py));

      if (s.onBarge) {
        s.energy = Math.min(s.maxEnergy, s.energy + 48 * dt);
      } else {
        s.energy = Math.max(0, s.energy - 32 * dt);
        if (s.energy < s.minEnergy) s.minEnergy = s.energy;
        if (Math.random() < 0.45) {
          addParticles(s, s.px, s.py, "#fb7185", 1, 55);
        }
        if (s.energy <= 0) {
          s.ended = true;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (api && api.fail) api.fail("Bouclier épuisé dans la lave !", { score: s.score, dinosSaved: s.dinosSaved });
          return;
        }
      }

      // Collect beacons
      for (const bc of s.beacons) {
        if (!bc.done && Math.hypot(s.px - bc.x, s.py - bc.y) < 28) {
          bc.done = true;
          s.collected += 1;
          s.dinosSaved += 1;
          const pts = 55;
          s.score += pts;
          s.energy = Math.min(s.maxEnergy, s.energy + 25);
          addParticles(s, bc.x, bc.y, "#fde047", 12, 100);
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.saveDino) api.saveDino(1);
            if (api.setProgress) api.setProgress(Math.min(1, s.collected / s.beaconCount));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.collected >= s.beaconCount) {
            const bonus = Math.round(s.energy * 0.6) + 50;
            s.score += bonus;
            if (api && api.addScore) api.addScore(bonus);
            s.ended = true;
            if (api && api.win) {
              api.win("Toutes les balises récupérées !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.minEnergy >= 35
              });
            }
            return;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, safeTop);
      const sc = lay.scale;

      ctx.fillStyle = "#160906";
      ctx.fillRect(0, 0, s.W, s.H);

      // Lava basin background
      ctx.fillStyle = "#2b0d08";
      ctx.fillRect(lay.ox, lay.oy, lay.size, lay.size);

      ctx.save();
      ctx.beginPath();
      ctx.rect(lay.ox, lay.oy, lay.size, lay.size);
      ctx.clip();

      ctx.strokeStyle = "rgba(251, 146, 60, 0.16)";
      ctx.lineWidth = 1;
      const shift = (s.time * 24) % 32;
      for (let i = -32; i <= ARENA + 32; i += 32) {
        const gx = lay.ox + (i + shift) * sc;
        const gy = lay.oy + i * sc;
        ctx.beginPath();
        ctx.moveTo(gx, lay.oy);
        ctx.lineTo(gx, lay.oy + lay.size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lay.ox, gy);
        ctx.lineTo(lay.ox + lay.size, gy);
        ctx.stroke();
      }

      // Barges
      for (const b of s.barges) {
        const bx = lay.ox + (b.cx - b.rad) * sc;
        const by = lay.oy + (b.cy - b.rad) * sc;
        const bw = b.rad * 2 * sc;
        ctx.fillStyle = "rgba(28, 39, 58, 0.92)";
        ctx.fillRect(bx, by, bw, bw);
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, by, bw, bw);
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 7 * sc, by + 7 * sc, bw - 14 * sc, bw - 14 * sc);
      }

      // Beacons
      const pulse = 0.7 + 0.3 * Math.sin(s.time * 6);
      for (const bc of s.beacons) {
        if (bc.done) continue;
        const x = lay.ox + bc.x * sc;
        const y = lay.oy + bc.y * sc;
        ctx.strokeStyle = "rgba(253, 224, 71, " + (0.4 * pulse).toFixed(2) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, (14 + pulse * 4) * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(x, y, 8 * sc, 0, Math.PI * 2);
        ctx.fill();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, x, y - 2 * sc, { scale: Math.max(0.28, sc * 0.4), time: s.time });
        }
      }

      // Particles
      for (const pt of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(lay.ox + pt.x * sc - 2, lay.oy + pt.y * sc - 2, 4, 4);
        ctx.restore();
      }

      // Player
      const px = lay.ox + s.px * sc;
      const py = lay.oy + s.py * sc;
      ctx.fillStyle = s.onBarge ? "rgba(56,214,255,0.28)" : "rgba(248,113,113,0.4)";
      ctx.strokeStyle = s.onBarge ? "#38d6ff" : "#f87171";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 16 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(s.pa) * 18 * sc, py + Math.sin(s.pa) * 18 * sc);
      ctx.stroke();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), time: s.time });
      }
      ctx.restore();

      // Arena border
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(lay.ox, lay.oy, lay.size, lay.size);

      // Shield energy bar below arena
      const barY = lay.oy + lay.size + 8;
      const barH = 12;
      ctx.fillStyle = "#1f120e";
      ctx.fillRect(lay.ox, barY, lay.size, barH);
      const ratio = Math.max(0, Math.min(1, s.energy / s.maxEnergy));
      ctx.fillStyle = ratio > 0.35 ? "#4ade80" : "#f87171";
      ctx.fillRect(lay.ox, barY, lay.size * ratio, barH);
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lay.ox, barY, lay.size, barH);

      // HUD
      ctx.fillStyle = "#ffedd5";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "🛶 " + s.collected + "/" + s.beaconCount + "   🛡️ " + Math.round(s.energy) + "%   ⭐ " + s.score,
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
