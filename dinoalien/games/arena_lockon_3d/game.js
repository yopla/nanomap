// Arena 3D — Salve Lock-On (games/arena_lockon_3d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA_HALF = 360;
  const TILT_RAD = (-30 * Math.PI) / 180;
  const COS_T = Math.cos(TILT_RAD);
  const SIN_T = Math.sin(TILT_RAD);

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getLayout(W, H, top) {
    const minY = top + 40;
    const viewH = Math.max(200, H - minY);
    const cx = W * 0.5;
    const cy = minY + viewH * 0.52;
    const focal = Math.max(250, Math.min(W, viewH) * 0.85);
    return { minY, viewH, cx, cy, focal };
  }

  function project3D(wx, wy, wz, s, layout) {
    const rx = wx - s.cam.x;
    const ry0 = wy - s.cam.y;
    const rz0 = wz || 0;
    const ry = ry0 * COS_T - rz0 * SIN_T;
    const rz = ry0 * SIN_T + rz0 * COS_T;
    const depth = layout.focal + rz + 140;
    if (depth < 40) return null;
    const scale = layout.focal / depth;
    return {
      x: layout.cx + rx * scale,
      y: layout.cy + ry * scale,
      scale,
      depth: rz
    };
  }

  function screenToWorld(sx, sy, s, layout) {
    const dx = sx - layout.cx;
    const dy = sy - layout.cy;
    let wy = s.cam.y + dy / COS_T;
    for (let i = 0; i < 3; i++) {
      const ry0 = wy - s.cam.y;
      const rz = ry0 * SIN_T;
      const scale = layout.focal / Math.max(80, layout.focal + rz + 140);
      wy = s.cam.y + (dy / scale) / COS_T;
    }
    const rz = (wy - s.cam.y) * SIN_T;
    const scale = layout.focal / Math.max(80, layout.focal + rz + 140);
    const wx = s.cam.x + dx / scale;
    return {
      x: Math.max(-ARENA_HALF, Math.min(ARENA_HALF, wx)),
      y: Math.max(-ARENA_HALF, Math.min(ARENA_HALF, wy))
    };
  }

  function spawnEnemy() {
    const side = Math.floor(Math.random() * 4);
    const t = Math.random() * 2 - 1;
    let x = 0;
    let y = 0;
    if (side === 0) { x = t * ARENA_HALF; y = -ARENA_HALF; }
    else if (side === 1) { x = ARENA_HALF; y = t * ARENA_HALF; }
    else if (side === 2) { x = t * ARENA_HALF; y = ARENA_HALF; }
    else { x = -ARENA_HALF; y = t * ARENA_HALF; }

    const angToCenter = Math.atan2(-y + (Math.random() - 0.5) * 160, -x + (Math.random() - 0.5) * 160);
    const spd = 68 + Math.random() * 36;
    return {
      x,
      y,
      z: (Math.random() - 0.5) * 80,
      vx: Math.cos(angToCenter) * spd,
      vy: Math.sin(angToCenter) * spd,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.4),
      hp: 2,
      shootCd: 1.1 + Math.random() * 1.3,
      locked: false
    };
  }

  function addExplosion(s, wx, wy, wz, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 170;
      s.particles.push({
        x: wx,
        y: wy,
        z: wz || 0,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        vz: (Math.random() - 0.5) * 70,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        color: color || "#38d6ff",
        size: 6
      });
    }
  }

  function launchLockLaser(s, layout, api) {
    if (s.locks.length === 0 || s.laser.active) return;
    const wp = screenToWorld(s.ptr.sx, s.ptr.sy, s, layout);
    s.laser.active = true;
    s.laser.x = s.player.x;
    s.laser.y = s.player.y;
    s.laser.z = 0;
    const dx = wp.x - s.player.x;
    const dy = wp.y - s.player.y;
    const d = Math.hypot(dx, dy) || 1;
    s.laser.vx = (dx / d) * 640;
    s.laser.vy = (dy / d) * 640;
    s.laser.vz = 0;
    s.chain = 0;
    if (api && api.audio) api.audio.playNote(740, 0.08, "sawtooth");
  }

  function killEnemy(s, e, viaLaser, api) {
    const idx = s.enemies.indexOf(e);
    if (idx >= 0) s.enemies.splice(idx, 1);
    const lIdx = s.locks.indexOf(e);
    if (lIdx >= 0) s.locks.splice(lIdx, 1);
    s.kills += 1;
    if (viaLaser) {
      s.chain += 1;
      if (s.chain > s.maxChain) s.maxChain = s.chain;
      const pts = 18 + s.chain * 6;
      s.score += pts;
      api.addScore(pts);
      addExplosion(s, e.x, e.y, e.z, "#f87171", 9);
      if (api && api.audio) api.audio.playCoin();
    } else {
      s.score += 15;
      api.addScore(15);
      addExplosion(s, e.x, e.y, e.z, "#38d6ff", 7);
      if (api && api.audio) api.audio.playTick();
    }
    if (s.kills % 2 === 0) {
      s.dinosSaved += 1;
      api.saveDino(1);
    }
  }

  window.DinoAlienGames.register("arena_lockon_3d", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const layout = getLayout(W, H, safeTop);
      const targetKills = Math.max(6, Math.floor(Number(p.targetKills) || 18));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));

      const enemies = [];
      for (let i = 0; i < 6; i++) enemies.push(spawnEnemy());

      return {
        W,
        H,
        safeTop,
        targetKills,
        maxLives,
        lives: maxLives,
        kills: 0,
        chain: 0,
        maxChain: 0,
        player: { x: 0, y: 0, z: 0, dx: 1, dy: 0, ang: 0, invuln: 0.7, fireCd: 0 },
        cam: { x: 0, y: 0 },
        ptr: { sx: layout.cx, sy: layout.cy - 60, wx: 0, wy: -60 },
        enemies,
        playerShots: [],
        enemyBullets: [],
        particles: [],
        locks: [],
        laser: { active: false, x: 0, y: 0, z: 0, vx: 0, vy: -620, vz: 0, trails: [] },
        spawnTimer: 0.3,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      const oldTop = getSafeTop(s);
      const oldL = getLayout(s.W || W, s.H || H, oldTop);
      s.W = W;
      s.H = H;
      const newL = getLayout(W, H, oldTop);
      s.ptr.sx = Math.max(12, Math.min(W - 12, newL.cx + (s.ptr.sx - oldL.cx)));
      s.ptr.sy = Math.max(newL.minY + 10, Math.min(H - 12, newL.cy + (s.ptr.sy - oldL.cy)));
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      if (s.player.invuln > 0) s.player.invuln = Math.max(0, s.player.invuln - dt);
      if (s.player.fireCd > 0) s.player.fireCd = Math.max(0, s.player.fireCd - dt);

      const top = getSafeTop(s);
      const layout = getLayout(s.W, s.H, top);

      if (input.down || Math.abs(input.dx || 0) > 0.2 || Math.abs(input.dy || 0) > 0.2) {
        s.ptr.sx = Math.max(12, Math.min(s.W - 12, input.x));
        s.ptr.sy = Math.max(layout.minY + 10, Math.min(s.H - 12, input.y));
      }

      const wp = screenToWorld(s.ptr.sx, s.ptr.sy, s, layout);
      s.ptr.wx = wp.x;
      s.ptr.wy = wp.y;

      let mx = 0;
      let my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      const spd = 240;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        mx /= len;
        my /= len;
      } else if (input.down) {
        // Sur mobile, le chasseur glisse doucement vers une orbite sure par rapport au viseur
        const tx = wp.x * 0.45;
        const ty = wp.y * 0.45;
        const dx = tx - s.player.x;
        const dy = ty - s.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 24) {
          mx = (dx / d) * 0.45;
          my = (dy / d) * 0.45;
        }
      }

      s.player.x = Math.max(-ARENA_HALF + 18, Math.min(ARENA_HALF - 18, s.player.x + mx * spd * dt));
      s.player.y = Math.max(-ARENA_HALF + 18, Math.min(ARENA_HALF - 18, s.player.y + my * spd * dt));

      s.cam.x += (s.player.x - s.cam.x) * Math.min(1, 6.5 * dt);
      s.cam.y += (s.player.y - s.cam.y) * Math.min(1, 6.5 * dt);

      const aimDx = wp.x - s.player.x;
      const aimDy = wp.y - s.player.y;
      const aimLen = Math.hypot(aimDx, aimDy);
      if (aimLen > 8) {
        s.player.dx = aimDx / aimLen;
        s.player.dy = aimDy / aimLen;
      }
      s.player.ang = Math.atan2(s.player.dy, s.player.dx);

      // Tir rapide pendant maintien / action + declenchement Lock-On au relachement ou Espace
      if ((input.down || input.keys.action) && s.player.fireCd <= 0) {
        s.player.fireCd = 0.14;
        s.playerShots.push({
          x: s.player.x + s.player.dx * 14,
          y: s.player.y + s.player.dy * 14,
          vx: s.player.dx * 650,
          vy: s.player.dy * 650,
          rot: s.player.ang
        });
      }

      if ((input.justUp || input.justKeys.action) && s.locks.length > 0 && !s.laser.active) {
        launchLockLaser(s, layout, api);
      }

      // Apparition des cubes 3D
      s.spawnTimer -= dt;
      const levelRate = Math.max(0.45, 1.05 - s.kills * 0.02);
      if (s.spawnTimer <= 0 && s.enemies.length < 14) {
        s.enemies.push(spawnEnemy());
        s.spawnTimer = levelRate;
      }

      // Mise a jour des cubes & verrouillage
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.z *= 1 - 0.15 * dt;
        e.rot += e.vr * dt;

        if (e.x < -ARENA_HALF - 30 || e.x > ARENA_HALF + 30 || e.y < -ARENA_HALF - 30 || e.y > ARENA_HALF + 30) {
          const lIdx = s.locks.indexOf(e);
          if (lIdx >= 0) s.locks.splice(lIdx, 1);
          s.enemies.splice(i, 1);
          continue;
        }

        const pr = project3D(e.x, e.y, e.z, s, layout);
        if (pr) {
          const hitRad = Math.max(26, 38 * pr.scale);
          if (!e.locked && Math.hypot(s.ptr.sx - pr.x, s.ptr.sy - pr.y) <= hitRad) {
            e.locked = true;
            s.locks.push(e);
            if (api && api.audio) api.audio.playNote(460 + Math.min(8, s.locks.length) * 55, 0.04, "triangle");
          }
        }

        e.shootCd -= dt;
        if (e.shootCd <= 0) {
          e.shootCd = 1.6 + Math.random() * 1.1;
          const bdx = s.player.x - e.x;
          const bdy = s.player.y - e.y;
          const bd = Math.hypot(bdx, bdy) || 1;
          const bspd = 120 + Math.random() * 55;
          s.enemyBullets.push({ x: e.x, y: e.y, vx: (bdx / bd) * bspd, vy: (bdy / bd) * bspd, rot: 0 });
        }

        if (s.player.invuln <= 0 && Math.hypot(e.x - s.player.x, e.y - s.player.y) < 22) {
          s.lives -= 1;
          s.player.invuln = 1.4;
          addExplosion(s, s.player.x, s.player.y, 0, "#f87171", 10);
          if (api && api.audio) api.audio.playBoom();
          const idx = s.enemies.indexOf(e);
          if (idx >= 0) s.enemies.splice(idx, 1);
          const lIdx = s.locks.indexOf(e);
          if (lIdx >= 0) s.locks.splice(lIdx, 1);
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Chasseur détruit dans l'arène 3D !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Laser Lock-On en chaine
      if (s.laser.active) {
        s.laser.trails.push({ x: s.laser.x, y: s.laser.y, z: s.laser.z, life: 0.34, maxLife: 0.34 });
        if (s.locks.length > 0) {
          const t = s.locks[0];
          const dx = t.x - s.laser.x;
          const dy = t.y - s.laser.y;
          const dz = t.z - s.laser.z;
          const dist = Math.hypot(dx, dy, dz);
          const stepDist = 820 * dt;
          if (dist <= stepDist + 16) {
            s.laser.x = t.x;
            s.laser.y = t.y;
            s.laser.z = t.z;
            killEnemy(s, t, true, api);
          } else {
            s.laser.vx = (dx / dist) * 820;
            s.laser.vy = (dy / dist) * 820;
            s.laser.vz = (dz / dist) * 820;
            s.laser.x += s.laser.vx * dt;
            s.laser.y += s.laser.vy * dt;
            s.laser.z += s.laser.vz * dt;
          }
        } else {
          s.laser.x += s.laser.vx * dt;
          s.laser.y += s.laser.vy * dt;
          if (Math.abs(s.laser.x) > ARENA_HALF + 60 || Math.abs(s.laser.y) > ARENA_HALF + 60) {
            s.laser.active = false;
          }
        }
      }
      for (let i = s.laser.trails.length - 1; i >= 0; i--) {
        s.laser.trails[i].life -= dt;
        if (s.laser.trails[i].life <= 0) s.laser.trails.splice(i, 1);
      }

      // Tirs joueur
      for (let i = s.playerShots.length - 1; i >= 0; i--) {
        const sh = s.playerShots[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += 9 * dt;
        if (Math.abs(sh.x) > ARENA_HALF + 20 || Math.abs(sh.y) > ARENA_HALF + 20) {
          s.playerShots.splice(i, 1);
          continue;
        }
        let hit = false;
        for (let j = s.enemies.length - 1; j >= 0; j--) {
          const e = s.enemies[j];
          if (Math.hypot(e.x - sh.x, e.y - sh.y) < 22) {
            e.hp -= 1;
            hit = true;
            addExplosion(s, sh.x, sh.y, e.z, "#bae6fd", 3);
            if (e.hp <= 0) killEnemy(s, e, false, api);
            break;
          }
        }
        if (hit) s.playerShots.splice(i, 1);
      }

      // Tirs ennemis
      for (let i = s.enemyBullets.length - 1; i >= 0; i--) {
        const b = s.enemyBullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot -= 8 * dt;
        if (Math.abs(b.x) > ARENA_HALF + 20 || Math.abs(b.y) > ARENA_HALF + 20) {
          s.enemyBullets.splice(i, 1);
          continue;
        }
        if (s.player.invuln <= 0 && Math.hypot(b.x - s.player.x, b.y - s.player.y) < 10) {
          s.enemyBullets.splice(i, 1);
          s.lives -= 1;
          s.player.invuln = 1.4;
          s.chain = 0;
          addExplosion(s, s.player.x, s.player.y, 0, "#f87171", 10);
          if (api && api.audio) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Chasseur détruit dans l'arène 3D !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { s.particles.splice(i, 1); continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.rot += pt.vr * dt;
      }

      api.setProgress(Math.min(1, s.kills / s.targetKills));

      if (s.kills >= s.targetKills) {
        const bonus = 80;
        s.score += bonus;
        api.addScore(bonus);
        s.ended = true;
        api.win("Arène 3D purgée en chaîne !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const layout = getLayout(s.W, s.H, top);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#050a12";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, layout.minY, s.W, s.H - layout.minY);
      ctx.clip();

      // Grille 3D inclinee
      for (let i = -ARENA_HALF; i <= ARENA_HALF; i += 90) {
        const isBorder = Math.abs(i) === ARENA_HALF;
        ctx.strokeStyle = isBorder ? "rgba(167, 139, 250, 0.72)" : "rgba(167, 139, 250, 0.22)";
        ctx.lineWidth = isBorder ? 2 : 1;

        const h1 = project3D(-ARENA_HALF, i, 0, s, layout);
        const h2 = project3D(ARENA_HALF, i, 0, s, layout);
        if (h1 && h2) {
          ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
        }
        const v1 = project3D(i, -ARENA_HALF, 0, s, layout);
        const v2 = project3D(i, ARENA_HALF, 0, s, layout);
        if (v1 && v2) {
          ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke();
        }
      }

      // Lignes Lock-On en chaine
      if (s.locks.length > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(248, 113, 113, 0.55)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        let prev = project3D(s.player.x, s.player.y, 0, s, layout);
        for (const e of s.locks) {
          const p = project3D(e.x, e.y, e.z, s, layout);
          if (prev && p) {
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
          prev = p;
        }
        ctx.restore();
      }

      // Trainees laser
      for (const tr of s.laser.trails) {
        const p = project3D(tr.x, tr.y, tr.z, s, layout);
        if (!p) continue;
        const a = Math.max(0, tr.life / tr.maxLife);
        const sz = 9 * p.scale * a;
        ctx.fillStyle = "rgba(96, 165, 250, " + (a * 0.85).toFixed(2) + ")";
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }
      if (s.laser.active) {
        const p = project3D(s.laser.x, s.laser.y, s.laser.z, s, layout);
        if (p) {
          const sz = 12 * p.scale;
          ctx.fillStyle = "#93c5fd";
          ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        }
      }

      for (const sh of s.playerShots) {
        const p = project3D(sh.x, sh.y, 0, s, layout);
        if (!p) continue;
        const r = 6.5 * p.scale;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(sh.rot);
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      for (const b of s.enemyBullets) {
        const p = project3D(b.x, b.y, 0, s, layout);
        if (!p) continue;
        const r = 4.2 * p.scale;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 1.4;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      const sortedEnemies = s.enemies.slice().sort((a, b) => b.y - a.y);
      for (const e of sortedEnemies) {
        const p = project3D(e.x, e.y, e.z, s, layout);
        if (!p) continue;
        const r = 17 * p.scale;
        const fogAlpha = Math.max(0.35, Math.min(1, 1 - e.z / 300));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(e.rot);
        ctx.strokeStyle = e.locked ? "#f87171" : "rgba(253, 224, 71, " + fogAlpha.toFixed(2) + ")";
        ctx.fillStyle = e.locked ? "rgba(239, 68, 68, 0.25)" : "rgba(250, 204, 21, 0.1)";
        ctx.lineWidth = e.locked ? 2.4 : 1.6;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();

        if (e.locked) {
          ctx.strokeStyle = "#f87171";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Chasseur joueur
      const pp = project3D(s.player.x, s.player.y, 0, s, layout);
      if (pp && (s.player.invuln <= 0 || Math.floor(s.time * 16) % 2 === 0)) {
        ctx.save();
        ctx.translate(pp.x, pp.y);
        ctx.rotate(s.player.ang);
        const sc = pp.scale;
        ctx.strokeStyle = "#38d6ff";
        ctx.fillStyle = "rgba(56, 214, 255, 0.28)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(13 * sc, 0);
        ctx.lineTo(-10 * sc, -8 * sc);
        ctx.lineTo(-6 * sc, 0);
        ctx.lineTo(-10 * sc, 8 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of s.particles) {
        const p = project3D(pt.x, pt.y, pt.z, s, layout);
        if (!p) continue;
        const a = Math.max(0, pt.life / pt.maxLife);
        const r = pt.size * p.scale * a;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = a;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      // Viseur Lock-On
      ctx.strokeStyle = s.locks.length > 0 ? "#f87171" : "#a78bfa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.ptr.sx, s.ptr.sy, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.ptr.sx - 24, s.ptr.sy);
      ctx.lineTo(s.ptr.sx - 12, s.ptr.sy);
      ctx.moveTo(s.ptr.sx + 12, s.ptr.sy);
      ctx.lineTo(s.ptr.sx + 24, s.ptr.sy);
      ctx.moveTo(s.ptr.sx, s.ptr.sy - 24);
      ctx.lineTo(s.ptr.sx, s.ptr.sy - 12);
      ctx.moveTo(s.ptr.sx, s.ptr.sy + 12);
      ctx.lineTo(s.ptr.sx, s.ptr.sy + 24);
      ctx.stroke();

      if (s.locks.length > 0) {
        ctx.fillStyle = "#fca5a5";
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("LOCK x" + s.locks.length, s.ptr.sx, s.ptr.sy - 25);
      }

      ctx.restore();

      ctx.strokeStyle = "rgba(167, 139, 250, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, layout.minY);
      ctx.lineTo(s.W, layout.minY);
      ctx.stroke();

      ctx.fillStyle = "#ddd6fe";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🚀 " + s.kills + "/" + s.targetKills + "  •  Lock:" + s.locks.length + "  " + "❤️".repeat(Math.max(0, s.lives)),
        20,
        hudY
      );
    }
  });
})();
