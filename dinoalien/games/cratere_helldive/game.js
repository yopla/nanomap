// Cratère Helldive — Extraction (games/cratere_helldive/game.js)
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
    const botY = Math.max(topY + 150, H - 16);
    return { W, H, safeTop, topY, botY, playH: botY - topY, hudY: safeTop + 20 };
  }

  function makeMonster(kind, x, y) {
    if (kind === "chargeur") {
      return {
        kind: "chargeur", x, y, vx: 0, vy: 0,
        r: 21, hp: 7, maxHp: 7, speed: 74, col: "#ff6b35",
        state: "chase", stateTimer: 0, specialCd: 1.8, dirX: 1, dirY: 0, hitFlash: 0
      };
    }
    if (kind === "cracheur") {
      return {
        kind: "cracheur", x, y, vx: 0, vy: 0,
        r: 17, hp: 4, maxHp: 4, speed: 82, col: "#ff5400",
        state: "kite", attackCd: 1.4, flankSign: Math.random() < 0.5 ? -1 : 1, hitFlash: 0
      };
    }
    return {
      kind: "eclaireur", x, y, vx: 0, vy: 0,
      r: 14, hp: 3, maxHp: 3, speed: 112, col: "#ff8c42",
      state: "chase", hitFlash: 0
    };
  }

  function spawnEdgeMonster(s, b, kind) {
    const side = Math.floor(Math.random() * 4);
    let x = b.W * 0.5, y = b.topY + 20;
    if (side === 0) { x = 22; y = b.topY + Math.random() * b.playH; }
    else if (side === 1) { x = b.W - 22; y = b.topY + Math.random() * b.playH; }
    else if (side === 2) { x = Math.random() * b.W; y = b.topY + 18; }
    else { x = Math.random() * b.W; y = b.botY - 18; }
    s.monsters.push(makeMonster(kind, x, y));
  }

  function damagePlayer(s, api) {
    if (s.invuln > 0 || s.done) return;
    s.hp = Math.max(0, s.hp - 1);
    s.invuln = 1.25;
    s.flash = 0.45;
    if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
    if (s.hp <= 0 && !s.done) {
      s.done = true;
      if (api && api.fail) {
        api.fail("Submergé dans le Cratère !", {
          samples: s.samplesGot,
          holdTime: Math.floor(s.holdTime)
        });
      }
    }
  }

  function emitSparks(s, x, y, col, count) {
    for (let i = 0; i < count && s.sparks.length < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 130;
      s.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.35 + Math.random() * 0.25, maxLife: 0.6, col });
    }
  }

  window.DinoAlienGames.register("cratere_helldive", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(360, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetSamples = Math.max(3, Math.floor(Number(p.targetSamples) || 5));
      const holdTarget = Math.max(5, Number(p.holdTarget) || 10);
      const hpMax = Math.max(1, Math.floor(Number(p.hpMax) || 3));

      const s = {
        W, H, safeTop,
        targetSamples,
        holdTarget,
        hp: hpMax,
        hpMax,
        samplesGot: 0,
        holdTime: 0,
        score: 0,
        time: 0,
        invuln: 0.8,
        flash: 0,
        fireCd: 0.15,
        spawnTimer: 2.2,
        spawnSeq: 0,
        done: false,
        player: { x: W * 0.5, y: H * 0.55, tx: W * 0.5, ty: H * 0.55, r: 14 },
        beacon: { x: W * 0.5, y: H * 0.55, r: 64 },
        samples: [],
        monsters: [],
        pBullets: [],
        eSpits: [],
        acidPools: [],
        sparks: []
      };

      const b = getBounds(s);
      s.beacon.x = b.W * 0.5;
      s.beacon.y = b.topY + b.playH * 0.52;
      s.player.x = s.beacon.x;
      s.player.y = s.beacon.y;
      s.player.tx = s.player.x;
      s.player.ty = s.player.y;

      const radX = Math.min(200, b.W * 0.36);
      const radY = Math.min(160, b.playH * 0.34);
      for (let i = 0; i < targetSamples; i++) {
        const a = -Math.PI * 0.5 + (i * Math.PI * 2) / targetSamples;
        s.samples.push({
          x: s.beacon.x + Math.cos(a) * radX,
          y: s.beacon.y + Math.sin(a) * radY,
          pulse: i * 1.1
        });
      }

      spawnEdgeMonster(s, b, "eclaireur");
      spawnEdgeMonster(s, b, "chargeur");
      spawnEdgeMonster(s, b, "cracheur");
      return s;
    },

    resize(s, W, H, oldW, oldH) {
      if (!s) return;
      const oldB = getBounds({ W: oldW || s.W, H: oldH || s.H, safeTop: s.safeTop });
      const newB = getBounds({ W, H, safeTop: s.safeTop });
      const sx = oldB.W > 0 ? newB.W / oldB.W : 1;
      const sy = oldB.playH > 0 ? newB.playH / oldB.playH : 1;

      const mx = (x) => Math.max(20, Math.min(newB.W - 20, (Number.isFinite(x) ? x : oldB.W * 0.5) * sx));
      const my = (y) => Math.max(newB.topY + 20, Math.min(newB.botY - 20, newB.topY + ((Number.isFinite(y) ? y : oldB.topY + oldB.playH * 0.5) - oldB.topY) * sy));

      s.W = newB.W;
      s.H = newB.H;
      s.beacon.x = newB.W * 0.5;
      s.beacon.y = newB.topY + newB.playH * 0.52;
      s.player.x = mx(s.player.x);
      s.player.y = my(s.player.y);
      s.player.tx = mx(s.player.tx);
      s.player.ty = my(s.player.ty);

      for (const sm of s.samples) { sm.x = mx(sm.x); sm.y = my(sm.y); }
      for (const m of s.monsters) { m.x = mx(m.x); m.y = my(m.y); }
      for (const pl of s.acidPools) { pl.x = mx(pl.x); pl.y = my(pl.y); }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      const b = getBounds(s);
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const clampX = (x) => Math.max(18, Math.min(b.W - 18, x));
      const clampY = (y) => Math.max(b.topY + 18, Math.min(b.botY - 18, y));

      // Déplacement vers pointeur + clavier
      let kx = 0, ky = 0;
      if (input && input.keys) {
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
      }
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky) || 1;
        s.player.x = clampX(s.player.x + (kx / mag) * 230 * dt);
        s.player.y = clampY(s.player.y + (ky / mag) * 230 * dt);
        s.player.tx = s.player.x;
        s.player.ty = s.player.y;
      } else if (input && (input.down || input.justDown || Math.hypot(input.dx || 0, input.dy || 0) > 0.5)) {
        s.player.tx = clampX(Number.isFinite(input.x) ? input.x : s.player.tx);
        s.player.ty = clampY(Number.isFinite(input.y) ? input.y : s.player.ty);
        const dx = s.player.tx - s.player.x;
        const dy = s.player.ty - s.player.y;
        const dist = Math.hypot(dx, dy);
        const maxStep = 240 * dt;
        if (dist > maxStep) {
          s.player.x += (dx / dist) * maxStep;
          s.player.y += (dy / dist) * maxStep;
        } else {
          s.player.x = s.player.tx;
          s.player.y = s.player.ty;
        }
      }

      // Tir automatique sur l'ennemi le plus proche
      s.fireCd -= dt;
      if (s.fireCd <= 0 && s.monsters.length > 0) {
        let best = null;
        let bestD = 380;
        for (const m of s.monsters) {
          const d = Math.hypot(m.x - s.player.x, m.y - s.player.y);
          if (d < bestD) { bestD = d; best = m; }
        }
        if (best) {
          const dx = best.x - s.player.x;
          const dy = best.y - s.player.y;
          const len = Math.hypot(dx, dy) || 1;
          s.pBullets.push({
            x: s.player.x + (dx / len) * 14,
            y: s.player.y + (dy / len) * 14,
            vx: (dx / len) * 520,
            vy: (dy / len) * 520,
            life: 0.9
          });
          s.fireCd = 0.24;
        }
      }

      // Projectiles joueur
      for (let i = s.pBullets.length - 1; i >= 0; i--) {
        const pb = s.pBullets[i];
        pb.x += pb.vx * dt;
        pb.y += pb.vy * dt;
        pb.life -= dt;
        if (pb.life <= 0) { s.pBullets.splice(i, 1); continue; }
        let hit = false;
        for (let j = s.monsters.length - 1; j >= 0; j--) {
          const m = s.monsters[j];
          if (Math.hypot(pb.x - m.x, pb.y - m.y) <= m.r + 6) {
            m.hp -= 1;
            m.hitFlash = 0.14;
            emitSparks(s, pb.x, pb.y, "#fde047", 4);
            hit = true;
            if (m.hp <= 0) {
              emitSparks(s, m.x, m.y, m.col, 12);
              s.score += m.kind === "chargeur" ? 45 : 25;
              if (api && api.addScore) api.addScore(m.kind === "chargeur" ? 45 : 25);
              s.monsters.splice(j, 1);
            }
            break;
          }
        }
        if (hit) s.pBullets.splice(i, 1);
      }

      // Réapparition des monstres (3 types : éclaireur, chargeur, cracheur)
      s.spawnTimer -= dt;
      const maxMon = s.samplesGot >= s.targetSamples ? 6 : 5;
      if (s.spawnTimer <= 0 && s.monsters.length < maxMon) {
        const kinds = ["eclaireur", "cracheur", "chargeur", "eclaireur"];
        spawnEdgeMonster(s, b, kinds[s.spawnSeq % kinds.length]);
        s.spawnSeq += 1;
        s.spawnTimer = s.samplesGot >= s.targetSamples ? 1.6 : 2.3;
      }

      // IA des monstres
      for (const m of s.monsters) {
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        const dx = s.player.x - m.x;
        const dy = s.player.y - m.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const ux = dx / dist;
        const uy = dy / dist;

        if (m.kind === "eclaireur") {
          m.x += ux * m.speed * dt;
          m.y += uy * m.speed * dt;
          if (dist < m.r + s.player.r) damagePlayer(s, api);
        } else if (m.kind === "chargeur") {
          if (m.specialCd > 0) m.specialCd -= dt;
          if (m.state === "telegraph") {
            m.stateTimer -= dt;
            if (m.stateTimer <= 0) {
              m.state = "charging";
              m.stateTimer = 0.85;
            }
          } else if (m.state === "charging") {
            m.stateTimer -= dt;
            m.x += m.dirX * 305 * dt;
            m.y += m.dirY * 305 * dt;
            if (dist < m.r + s.player.r) {
              damagePlayer(s, api);
              m.state = "stunned";
              m.stateTimer = 0.9;
            } else if (m.x < 20 || m.x > b.W - 20 || m.y < b.topY + 20 || m.y > b.botY - 20 || m.stateTimer <= 0) {
              m.state = "stunned";
              m.stateTimer = 0.85;
            }
          } else if (m.state === "stunned") {
            m.stateTimer -= dt;
            if (m.stateTimer <= 0) {
              m.state = "chase";
              m.specialCd = 2.4;
            }
          } else {
            m.x += ux * m.speed * dt;
            m.y += uy * m.speed * dt;
            if (dist > 110 && dist < 340 && m.specialCd <= 0) {
              m.state = "telegraph";
              m.stateTimer = 0.85;
              m.dirX = ux;
              m.dirY = uy;
            } else if (dist < m.r + s.player.r) {
              damagePlayer(s, api);
            }
          }
        } else if (m.kind === "cracheur") {
          m.attackCd -= dt;
          if (dist > 250) {
            m.x += ux * m.speed * dt;
            m.y += uy * m.speed * dt;
          } else if (dist < 140) {
            m.x -= ux * m.speed * 0.8 * dt;
            m.y -= uy * m.speed * 0.8 * dt;
          } else {
            m.x += -uy * m.speed * 0.45 * m.flankSign * dt;
            m.y += ux * m.speed * 0.45 * m.flankSign * dt;
          }
          if (m.attackCd <= 0 && dist < 340) {
            m.attackCd = 2.2;
            s.eSpits.push({
              x: m.x, y: m.y,
              vx: ux * 230, vy: uy * 230,
              life: 1.05, r: 7
            });
          }
        }
        m.x = clampX(m.x);
        m.y = clampY(m.y);
      }

      // Crachats & flaques acides
      for (let i = s.eSpits.length - 1; i >= 0; i--) {
        const sp = s.eSpits[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        const hitP = Math.hypot(sp.x - s.player.x, sp.y - s.player.y) < sp.r + s.player.r;
        if (hitP || sp.life <= 0) {
          if (hitP) damagePlayer(s, api);
          s.acidPools.push({ x: sp.x, y: sp.y, r: 26, life: 3.4, maxLife: 3.4, dmgCd: hitP ? 0.8 : 0.25 });
          s.eSpits.splice(i, 1);
        }
      }

      for (let i = s.acidPools.length - 1; i >= 0; i--) {
        const pl = s.acidPools[i];
        pl.life -= dt;
        if (pl.dmgCd > 0) pl.dmgCd -= dt;
        if (pl.life <= 0) { s.acidPools.splice(i, 1); continue; }
        if (pl.dmgCd <= 0 && Math.hypot(pl.x - s.player.x, pl.y - s.player.y) < pl.r + 8) {
          pl.dmgCd = 0.9;
          damagePlayer(s, api);
        }
      }

      // Collecte des 5 échantillons
      for (let i = s.samples.length - 1; i >= 0; i--) {
        const sm = s.samples[i];
        sm.pulse += dt * 4;
        if (Math.hypot(sm.x - s.player.x, sm.y - s.player.y) < 26) {
          s.samples.splice(i, 1);
          s.samplesGot += 1;
          s.score += 85;
          if (api && api.addScore) api.addScore(85);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          emitSparks(s, sm.x, sm.y, "#38bdf8", 14);
        }
      }

      // Phase 2 : Tenir 10s dans la balise d'extraction
      if (s.samplesGot >= s.targetSamples) {
        const inZone = Math.hypot(s.player.x - s.beacon.x, s.player.y - s.beacon.y) <= s.beacon.r;
        if (inZone) {
          s.holdTime += dt;
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const pt = s.sparks[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.sparks.splice(i, 1);
      }

      const p1 = Math.min(1, s.samplesGot / s.targetSamples);
      const p2 = Math.min(1, s.holdTime / s.holdTarget);
      if (api && api.setProgress) api.setProgress(0.55 * p1 + 0.45 * p2);

      if (s.samplesGot >= s.targetSamples && s.holdTime >= s.holdTarget && !s.done) {
        s.done = true;
        if (api && api.saveDino) api.saveDino(2);
        if (api && api.addScore) api.addScore(180);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Extraction du Cratère réussie !", {
            dinosSaved: 2,
            perfect: s.hp === s.hpMax,
            stars: s.hp === s.hpMax ? 10 : 8
          });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      ctx.fillStyle = "#1b1012";
      ctx.fillRect(0, 0, b.W, b.H);

      // Sol volcanique du cratère
      ctx.fillStyle = "#261717";
      ctx.fillRect(10, b.topY, b.W - 20, b.playH);
      ctx.strokeStyle = "#9a3412";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(10, b.topY, b.W - 20, b.playH);

      // Flaques acides (Cracheur)
      for (const pl of s.acidPools) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.2, Math.min(0.85, pl.life / pl.maxLife));
        ctx.fillStyle = "rgba(132, 204, 22, 0.42)";
        ctx.strokeStyle = "#a3e635";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Balise d'extraction
      const beaconActive = s.samplesGot >= s.targetSamples;
      const inZone = Math.hypot(s.player.x - s.beacon.x, s.player.y - s.beacon.y) <= s.beacon.r;
      ctx.save();
      ctx.fillStyle = beaconActive ? (inZone ? "rgba(56, 224, 209, 0.25)" : "rgba(250, 204, 21, 0.16)") : "rgba(148, 163, 184, 0.08)";
      ctx.strokeStyle = beaconActive ? (inZone ? "#38e0d1" : "#facc15") : "#64748b";
      ctx.lineWidth = beaconActive ? 3 : 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(s.beacon.x, s.beacon.y, s.beacon.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      if (beaconActive) {
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(s.beacon.x, s.beacon.y, s.beacon.r - 6, -Math.PI * 0.5, -Math.PI * 0.5 + (Math.min(1, s.holdTime / s.holdTarget)) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = beaconActive ? "#e0f2fe" : "#94a3b8";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(beaconActive ? (inZone ? `🦅 EXTRACTION ${Math.max(0, (s.holdTarget - s.holdTime)).toFixed(1)}s` : "⚠️ ENTRE DANS LA BALISE !") : "📡 BALISE (5 ÉCHANTILLONS)", s.beacon.x, s.beacon.y + s.beacon.r + 16);
      ctx.restore();

      // Échantillons
      for (const sm of s.samples) {
        const r = 10 + Math.sin(sm.pulse) * 2;
        ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
        ctx.beginPath(); ctx.arc(sm.x, sm.y, r + 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sm.x, sm.y - r); ctx.lineTo(sm.x + r * 0.8, sm.y); ctx.lineTo(sm.x, sm.y + r); ctx.lineTo(sm.x - r * 0.8, sm.y);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      // Monstres + télégraphe de charge
      for (const m of s.monsters) {
        if (m.kind === "chargeur" && m.state === "telegraph") {
          ctx.save();
          ctx.strokeStyle = "rgba(244, 63, 94, 0.78)";
          ctx.lineWidth = 10;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x + m.dirX * 260, m.y + m.dirY * 260);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : m.col;
        ctx.strokeStyle = m.kind === "chargeur" ? "#ffd166" : "#140c0c";
        ctx.lineWidth = m.kind === "chargeur" ? 3.5 : 2.2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Projectiles
      for (const pb of s.pBullets) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(pb.x, pb.y, 4, 0, Math.PI * 2); ctx.fill();
      }
      for (const sp of s.eSpits) {
        ctx.fillStyle = "#a3e635";
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
      }
      for (const pt of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
        ctx.restore();
      }

      // Alien joueur
      ctx.save();
      if (s.invuln > 0 && Math.floor(s.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.4;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.player.x, s.player.y, { scale: 0.7, time: s.time });
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath(); ctx.arc(s.player.x, s.player.y, 13, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${s.flash * 0.45})`;
        ctx.fillRect(0, 0, b.W, b.H);
      }

      // HUD
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = s.samplesGot >= s.targetSamples ? "#4ade80" : "#38bdf8";
      ctx.fillText(`💎 Échantillons ${s.samplesGot}/${s.targetSamples}`, 18, b.hudY);
      ctx.textAlign = "center";
      ctx.fillStyle = beaconActive ? "#38e0d1" : "#94a3b8";
      ctx.fillText(`🦅 ${s.holdTime.toFixed(1)}/${s.holdTarget}s`, b.W * 0.56, b.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fb7185" : "#86efac";
      ctx.fillText(`🛡️ ${s.hp}/${s.hpMax}`, b.W - 18, b.hudY);
    }
  });
})();
