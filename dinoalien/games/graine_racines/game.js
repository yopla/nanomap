// Graines Danseuses — Territoire Racinaire (games/graine_racines/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GW = 64;
  const GH = 48;
  const CELL = 8;
  const VW = GW * CELL; // 512
  const VH = GH * CELL; // 384

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(180, s.H - playTop - 16);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, playTop, scale, ox, oy };
  }

  function cellAt(s, x, y) {
    const gx = Math.floor(x / CELL);
    const gy = Math.floor(y / CELL);
    if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return -1;
    return s.occ[gy * GW + gx];
  }

  function claimCell(s, x, y, owner) {
    const gx = Math.floor(x / CELL);
    const gy = Math.floor(y / CELL);
    if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return false;
    const idx = gy * GW + gx;
    if (s.occ[idx] !== 0) return false;
    s.occ[idx] = owner;
    if (owner === 1) s.playerCells += 1;
    else s.aiCells += 1;
    return true;
  }

  function spawnPetals(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 30 + Math.random() * 55;
      s.petals.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.65,
        maxLife: 0.65,
        col
      });
    }
  }

  function plantSeed(s, x, y, owner, api) {
    const cx = Math.max(18, Math.min(VW - 18, x));
    const cy = Math.max(18, Math.min(VH - 18, y));
    const col = owner === 1 ? "#4ade80" : "#c084fc";
    s.seeds.push({
      x: cx,
      y: cy,
      owner,
      col,
      phase: Math.random() * Math.PI * 2,
      burstT: 0.15
    });
    // Stamp seed center (3x3 soft patch)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        claimCell(s, cx + dx * CELL, cy + dy * CELL, owner);
      }
    }
    // 5 radial self-avoiding sprouts per seed
    const baseAng = Math.random() * Math.PI * 2;
    for (let k = 0; k < 5; k++) {
      const ang = baseAng + (k / 5) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      s.sprouts.push({
        x: cx,
        y: cy,
        ang,
        turn: 0,
        owner,
        hp: 46,
        grace: 5,
        gen: 0
      });
    }
    spawnPetals(s, cx, cy, owner === 1 ? "#fde047" : "#e879f9", 10);
    if (owner === 1 && api && api.audio && api.audio.playNote) {
      api.audio.playNote(523.25, 0.09, "sine");
    }
  }

  function pickAiSeedPos(s) {
    let bestX = VW * 0.5;
    let bestY = VH * 0.5;
    let bestScore = -1;
    for (let tries = 0; tries < 28; tries++) {
      const gx = 3 + Math.floor(Math.random() * (GW - 6));
      const gy = 3 + Math.floor(Math.random() * (GH - 6));
      if (s.occ[gy * GW + gx] !== 0) continue;
      let emptyCount = 0;
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          const nx = gx + ox;
          const ny = gy + oy;
          if (nx >= 0 && ny >= 0 && nx < GW && ny < GH && s.occ[ny * GW + nx] === 0) {
            emptyCount++;
          }
        }
      }
      if (emptyCount > bestScore) {
        bestScore = emptyCount;
        bestX = (gx + 0.5) * CELL;
        bestY = (gy + 0.5) * CELL;
      }
    }
    return { x: bestX, y: bestY };
  }

  window.DinoAlienGames.register("graine_racines", {
    init(env) {
      const p = (env && env.params) || {};
      const maxSeeds = Math.max(3, Math.floor(Number(p.maxSeeds) || 5));
      const targetRatio = Math.max(0.5, Math.min(0.8, Number(p.targetRatio) || 0.55));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        occ: new Uint8Array(GW * GH),
        seeds: [],
        sprouts: [],
        segments: [],
        petals: [],
        ptr: { x: VW * 0.5, y: VH * 0.5 },
        maxSeeds,
        seedsLeft: maxSeeds,
        aiSeedsLeft: maxSeeds,
        aiTimer: 0.75,
        playerCells: 0,
        aiCells: 0,
        playerShare: 0.5,
        targetRatio,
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
      const vxPtr = Math.max(12, Math.min(VW - 12, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(12, Math.min(VH - 12, (input.y - tr.oy) / tr.scale));

      if (input.justDown || Math.hypot(input.dx, input.dy) > 0.6) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
      }

      let kx = 0, ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        s.ptr.x = Math.max(14, Math.min(VW - 14, s.ptr.x + kx * 240 * dt));
        s.ptr.y = Math.max(14, Math.min(VH - 14, s.ptr.y + ky * 240 * dt));
      }

      // Planter une graine (pointeur ou Espace)
      const tryPlant = input.justDown || (input.justKeys && input.justKeys.action);
      if (tryPlant && s.seedsLeft > 0) {
        const px = input.justDown ? vxPtr : s.ptr.x;
        const py = input.justDown ? vyPtr : s.ptr.y;
        if (cellAt(s, px, py) === 0 || s.seedsLeft === s.maxSeeds) {
          plantSeed(s, px, py, 1, api);
          s.seedsLeft -= 1;
          if (api && api.addScore) api.addScore(15);
        }
      }

      // Graines rivales IA
      if (s.aiSeedsLeft > 0) {
        s.aiTimer -= dt * (s.seedsLeft === 0 ? 2.4 : 1.0);
        if (s.aiTimer <= 0) {
          const pos = pickAiSeedPos(s);
          plantSeed(s, pos.x, pos.y, 2, api);
          s.aiSeedsLeft -= 1;
          s.aiTimer = 2.4;
        }
      }

      // Croissance des racines auto-évitantes
      const stepDist = 66 * dt;
      for (let i = s.sprouts.length - 1; i >= 0; i--) {
        const sp = s.sprouts[i];
        sp.turn += (Math.random() - 0.5) * 0.9;
        sp.turn = Math.max(-1.4, Math.min(1.4, sp.turn));
        sp.ang += sp.turn * dt * 2.2;

        // Ramification occasionnelle
        if (sp.gen < 2 && sp.hp > 16 && s.sprouts.length < 130 && Math.random() < 0.055) {
          const branchAng = sp.ang + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.35);
          s.sprouts.push({
            x: sp.x,
            y: sp.y,
            ang: branchAng,
            turn: 0,
            owner: sp.owner,
            hp: sp.hp * 0.68,
            grace: 4,
            gen: sp.gen + 1
          });
        }

        let nx = sp.x + Math.cos(sp.ang) * stepDist;
        let ny = sp.y + Math.sin(sp.ang) * stepDist;

        // Auto-évitement : si occupé ou mur, tester déviation à gauche/droite
        const ahead = cellAt(s, nx, ny);
        if (sp.grace <= 0 && ahead !== 0) {
          let steered = false;
          for (const off of [0.65, -0.65, 1.25, -1.25]) {
            const tx = sp.x + Math.cos(sp.ang + off) * stepDist;
            const ty = sp.y + Math.sin(sp.ang + off) * stepDist;
            if (cellAt(s, tx, ty) === 0) {
              sp.ang += off;
              nx = tx;
              ny = ty;
              steered = true;
              break;
            }
          }
          if (!steered) {
            spawnPetals(s, sp.x, sp.y, sp.owner === 1 ? "#86efac" : "#d8b4fe", 4);
            s.sprouts.splice(i, 1);
            continue;
          }
        }

        if (sp.grace > 0) sp.grace -= 1;
        if (nx < 4 || nx > VW - 4 || ny < 4 || ny > VH - 4) {
          s.sprouts.splice(i, 1);
          continue;
        }

        if (s.segments.length < 950) {
          s.segments.push({ x0: sp.x, y0: sp.y, x1: nx, y1: ny, owner: sp.owner });
        }
        sp.x = nx;
        sp.y = ny;
        claimCell(s, nx, ny, sp.owner);
        sp.hp -= stepDist * 0.25;

        if (sp.hp <= 0) {
          spawnPetals(s, sp.x, sp.y, sp.owner === 1 ? "#4ade80" : "#c084fc", 5);
          s.sprouts.splice(i, 1);
        }
      }

      // Pétales
      for (let i = s.petals.length - 1; i >= 0; i--) {
        const pt = s.petals[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.petals.splice(i, 1);
      }

      const totalClaimed = s.playerCells + s.aiCells;
      s.playerShare = totalClaimed > 0 ? s.playerCells / totalClaimed : 0.5;

      if (api && api.setProgress) {
        const plantedRatio = (s.maxSeeds - s.seedsLeft) / s.maxSeeds;
        const ctrlProgress = Math.min(1, s.playerShare / s.targetRatio);
        api.setProgress(Math.min(1, plantedRatio * 0.35 + ctrlProgress * 0.65));
      }

      const growthDone = s.seedsLeft === 0 && s.aiSeedsLeft === 0 && s.sprouts.length === 0;
      const timeUp = api && typeof api.remaining === "number" && api.remaining <= 0.25;
      if ((growthDone || timeUp) && !s.done) {
        s.done = true;
        const pct = Math.round(s.playerShare * 100);
        if (s.playerShare >= s.targetRatio) {
          const dinos = Math.max(1, Math.min(5, Math.round(s.playerShare * 5)));
          if (api && api.saveDino) api.saveDino(dinos);
          if (api && api.addScore) api.addScore(100 + pct);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          if (api && api.win) {
            api.win(`Territoire conquis à ${pct} % !`, {
              dinosSaved: dinos,
              perfect: s.playerShare >= 0.65
            });
          }
        } else {
          if (api && api.fail) {
            api.fail(`Sol insuffisant (${pct} % < 55 %) !`, { dinosSaved: 0 });
          }
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0b1614");
      bg.addColorStop(1, "#060a10");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "#091018";
      ctx.fillRect(0, 0, VW, VH);

      // Sol coloré (grille 64x48)
      for (let gy = 0; gy < GH; gy++) {
        for (let gx = 0; gx < GW; gx++) {
          const v = s.occ[gy * GW + gx];
          if (v === 0) continue;
          ctx.fillStyle = v === 1 ? "rgba(74, 222, 128, 0.34)" : "rgba(192, 132, 252, 0.34)";
          ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
        }
      }

      // Segments racinaires
      ctx.lineWidth = 2;
      for (const seg of s.segments) {
        ctx.strokeStyle = seg.owner === 1 ? "#84cc16" : "#a855f7";
        ctx.beginPath();
        ctx.moveTo(seg.x0, seg.y0);
        ctx.lineTo(seg.x1, seg.y1);
        ctx.stroke();
      }

      // Pointes actives
      for (const sp of s.sprouts) {
        ctx.fillStyle = sp.owner === 1 ? "#bef264" : "#f0abfc";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Graines danseuses origami (AAS)
      for (const sd of s.seeds) {
        const bob = Math.abs(Math.sin(s.time * 4.5 + sd.phase)) * 6;
        ctx.save();
        ctx.translate(sd.x, sd.y - bob);
        ctx.fillStyle = sd.owner === 1 ? "#fde047" : "#e879f9";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Pétales
      for (const pt of s.petals) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Réticule de plantation
      if (s.seedsLeft > 0) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(s.ptr.x, s.ptr.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(74, 222, 128, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      const pct = Math.round(s.playerShare * 100);
      ctx.fillStyle = "#dcfce7";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🌱 Graines ${s.seedsLeft}/${s.maxSeeds}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = pct >= 55 ? "#4ade80" : "#e9d5ff";
      ctx.fillText(`Territoire ${pct}% (cible 55%)`, s.W - 18, tr.hudY);
    }
  });
})();
