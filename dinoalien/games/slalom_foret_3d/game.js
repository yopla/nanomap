// Slalom Forêt 3D — Anneaux Voxel (games/slalom_foret_3d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function terrainHeight(x, z) {
    return Math.sin(x * 0.25) * 0.52 + Math.cos(z * 0.18) * 0.48 + Math.sin((x + z) * 0.11) * 0.42;
  }

  function spawnRing(camX, z) {
    const rx = camX + (Math.random() - 0.5) * 7.5;
    const h = terrainHeight(rx, z);
    return { x: rx, y: h + 1.35 + Math.random() * 1.25, z, hit: false };
  }

  function spawnTree(camX, z, rings) {
    for (let k = 0; k < 6; k++) {
      const tx = camX + (Math.random() - 0.5) * 18;
      let tooClose = false;
      for (const r of rings) {
        if (Math.abs(r.z - z) < 2.2 && Math.abs(r.x - tx) < 1.6) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) return { x: tx, z, h: 1.7 + Math.random() * 1.3 };
    }
    return { x: camX + (Math.random() < 0.5 ? -7 : 7), z, h: 1.9 };
  }

  function project3D(wx, wy, wz, s, minY, viewH) {
    const dz = wz - s.camZ;
    if (dz <= 0.45) return null;
    const fov = Math.max(175, Math.min(s.W, viewH) * 0.56);
    const dx = wx - s.camX;
    const dy = wy - s.camY;
    const cb = Math.cos(s.bank);
    const sb = Math.sin(s.bank);
    const rx = dx * cb - dy * sb;
    const ry = dx * sb + dy * cb;
    return {
      sx: s.W * 0.5 + (rx / dz) * fov,
      sy: minY + viewH * 0.42 - (ry / dz) * fov,
      scale: fov / dz,
      dz
    };
  }

  window.DinoAlienGames.register("slalom_foret_3d", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const targetRings = Math.max(4, Math.floor(Number(p.targetRings) || 10));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));

      const rings = [];
      for (let i = 1; i <= 6; i++) rings.push(spawnRing(0, i * 6.4 + 4));
      const trees = [];
      for (let i = 1; i <= 30; i++) trees.push(spawnTree(0, i * 1.2 + 4, rings));

      return {
        W,
        H,
        safeTop,
        targetRings,
        maxLives,
        lives: maxLives,
        ringsGot: 0,
        camX: 0,
        camY: 1.8,
        camZ: 0,
        bank: 0,
        invuln: 0.9,
        trees,
        rings,
        flash: 0,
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
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const top = getSafeTop(s);
      const minY = top + 40;
      const viewH = Math.max(200, s.H - minY);

      let sx = 0;
      let sy = 0;
      if (input.keys.left) sx -= 1;
      if (input.keys.right) sx += 1;
      if (input.keys.up) sy += 1;
      if (input.keys.down) sy -= 1;

      if (input.down && sx === 0 && sy === 0) {
        sx = Math.max(-1, Math.min(1, (input.x - s.W * 0.5) / Math.max(80, s.W * 0.30)));
        const neutralY = minY + viewH * 0.52;
        sy = Math.max(-1, Math.min(1, (neutralY - input.y) / Math.max(70, viewH * 0.28)));
      }

      s.camX += sx * 7.2 * dt;
      const floorH = terrainHeight(s.camX, s.camZ) + 0.58;
      s.camY = Math.max(floorH, Math.min(4.6, s.camY + sy * 3.8 * dt));
      s.bank += (-sx * 0.28 - s.bank) * Math.min(1, dt * 8);

      const speed = 11.4;
      s.camZ += speed * dt;

      // Anneaux dores
      for (const r of s.rings) {
        if (!r.hit && Math.abs(r.z - s.camZ) < 1.15 && Math.hypot(r.x - s.camX, r.y - s.camY) < 1.38) {
          r.hit = true;
          s.ringsGot += 1;
          s.score += 32;
          api.addScore(32);
          s.dinosSaved += 1;
          api.saveDino(1);
          s.flash = 0.22;
          if (api && api.audio) api.audio.playCoin();
          api.setProgress(Math.min(1, s.ringsGot / s.targetRings));
          if (s.ringsGot >= s.targetRings) {
            const bonus = 80;
            s.score += bonus;
            api.addScore(bonus);
            s.ended = true;
            api.win("Slalom voxel maîtrisé !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.lives === s.maxLives
            });
            return;
          }
        }
        if (r.z < s.camZ - 1.5) {
          Object.assign(r, spawnRing(s.camX, s.camZ + 32 + Math.random() * 6));
        }
      }

      // Collision arbres 3D
      for (const t of s.trees) {
        const baseY = terrainHeight(t.x, t.z);
        if (s.invuln <= 0 && Math.abs(t.z - s.camZ) < 0.72 && Math.abs(t.x - s.camX) < 0.68 && s.camY < baseY + t.h) {
          s.lives -= 1;
          s.invuln = 1.3;
          if (api && api.audio) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Crash dans la forêt voxel !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
        if (t.z < s.camZ - 1.5) {
          Object.assign(t, spawnTree(s.camX, s.camZ + 33 + Math.random() * 8, s.rings));
        }
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const minY = top + 40;
      const viewH = Math.max(200, s.H - minY);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#050a12";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, minY, s.W, s.H - minY);
      ctx.clip();

      const horizonY = minY + viewH * 0.45;
      const sky = ctx.createLinearGradient(0, minY, 0, horizonY);
      sky.addColorStop(0, "#050a12");
      sky.addColorStop(1, "#0d233d");
      ctx.fillStyle = sky;
      ctx.fillRect(0, minY, s.W, horizonY - minY);

      const items = [];
      for (let stepZ = 33; stepZ >= 2.2; stepZ -= 1.6) {
        const wz = Math.floor((s.camZ + stepZ) / 1.6) * 1.6;
        const dz = wz - s.camZ;
        if (dz <= 0.6) continue;
        for (let ox = -12; ox <= 12; ox += 1.6) {
          const wx = Math.floor((s.camX + ox) / 1.6) * 1.6;
          const h = terrainHeight(wx, wz);
          const p = project3D(wx, h, wz, s, minY, viewH);
          if (!p) continue;
          const shade = Math.max(0.15, 1 - dz / 35);
          const strata = h > 0.35
            ? "rgba(56, 214, 255, " + (shade * 0.44).toFixed(2) + ")"
            : "rgba(45, 212, 191, " + (shade * 0.36).toFixed(2) + ")";
          items.push({ kind: "vox", dz, sx: p.sx, sy: p.sy, w: 1.65 * p.scale, h: 1.8 * p.scale, color: strata });
        }
      }

      for (const t of s.trees) {
        const baseY = terrainHeight(t.x, t.z);
        const pBase = project3D(t.x, baseY, t.z, s, minY, viewH);
        const pTop = project3D(t.x, baseY + t.h, t.z, s, minY, viewH);
        if (pBase && pTop) items.push({ kind: "tree", dz: pBase.dz, pBase, pTop, s: pBase.scale });
      }

      for (const r of s.rings) {
        if (r.hit) continue;
        const p = project3D(r.x, r.y, r.z, s, minY, viewH);
        if (p) items.push({ kind: "ring", dz: p.dz, sx: p.sx, sy: p.sy, sr: 1.05 * p.scale });
      }

      items.sort((a, b) => b.dz - a.dz);

      for (const it of items) {
        if (it.kind === "vox") {
          ctx.fillStyle = it.color;
          ctx.fillRect(it.sx - it.w * 0.5, it.sy, it.w, it.h);
        } else if (it.kind === "tree") {
          const fog = Math.max(0.16, 1 - it.dz / 36);
          ctx.strokeStyle = "rgba(74, 222, 128, " + fog.toFixed(2) + ")";
          ctx.lineWidth = Math.max(1, it.s * 0.05);
          const hw = it.s * 0.48;
          ctx.beginPath();
          ctx.moveTo(it.pTop.sx, it.pTop.sy);
          ctx.lineTo(it.pBase.sx - hw, it.pBase.sy);
          ctx.lineTo(it.pBase.sx + hw, it.pBase.sy);
          ctx.closePath();
          ctx.stroke();
        } else if (it.kind === "ring") {
          ctx.strokeStyle = s.flash > 0 ? "#ffffff" : "#fde047";
          ctx.lineWidth = Math.max(2.2, it.sr * 0.14);
          ctx.beginPath();
          ctx.arc(it.sx, it.sy, Math.max(4, it.sr), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Planeur en bas au centre
      const gliderY = minY + viewH * 0.84;
      ctx.save();
      ctx.translate(s.W * 0.5, gliderY);
      ctx.rotate(-s.bank * 0.85);
      ctx.strokeStyle = (s.invuln > 0 && Math.floor(s.invuln * 12) % 2) ? "#fb7185" : "#2dd4bf";
      ctx.fillStyle = "rgba(45, 212, 191, 0.2)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(30, 12);
      ctx.lineTo(0, 4);
      ctx.lineTo(-30, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      ctx.strokeStyle = "rgba(45, 212, 191, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, minY);
      ctx.lineTo(s.W, minY);
      ctx.stroke();

      ctx.fillStyle = "#99f6e4";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🌲 " + s.ringsGot + "/" + s.targetRings + "  " + "❤️".repeat(Math.max(0, s.lives)), 20, hudY);
    }
  });
})();
