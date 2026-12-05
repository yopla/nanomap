// Duel de Chars — Ricochet Blindé (games/duel_chars/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 440;
  const VH = 440;
  const BLOCK_SZ = 36;

  function getTransform(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const playTop = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { safeTop, hudY: safeTop + 20, scale, ox, oy };
  }

  function aabb(ax, ay, aw, ah, bx, by, bw, bh) {
    return Math.abs(ax - bx) < (aw + bw) * 0.5 && Math.abs(ay - by) < (ah + bh) * 0.5;
  }

  function playNote(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.09, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function addParticles(s, x, y, col, count, spd) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.85) * (spd || 140);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        col
      });
    }
  }

  function makeBlocks() {
    const spots = [
      [130, 140], [310, 140],
      [220, 180], [220, 260],
      [100, 220], [340, 220],
      [130, 300], [310, 300]
    ];
    return spots.map((pt) => ({
      x: pt[0], y: pt[1], w: BLOCK_SZ, h: BLOCK_SZ, hp: 2, maxHp: 2
    }));
  }

  function makeEnemies(aiCount, aiHp) {
    const spawns = [
      [74, 62],
      [VW - 74, 62],
      [VW * 0.5, 62]
    ];
    const cols = ["#f472b6", "#fb7185", "#c084fc"];
    const out = [];
    for (let i = 0; i < aiCount; i++) {
      const sp = spawns[i % spawns.length];
      out.push({
        x: sp[0],
        y: sp[1],
        w: 28,
        h: 28,
        ang: Math.PI * 0.5,
        moveAng: i % 2 === 0 ? 0.3 : Math.PI - 0.3,
        turnTimer: 1.2 + i * 0.4,
        fireCd: 1.1 + i * 0.55,
        hp: aiHp,
        maxHp: aiHp,
        col: cols[i % cols.length]
      });
    }
    return out;
  }

  function moveWithBlocks(ent, dx, dy, blocks) {
    const halfW = ent.w * 0.5;
    const halfH = ent.h * 0.5;
    let blockedX = false;
    let blockedY = false;
    for (const b of blocks) {
      if (aabb(ent.x + dx, ent.y, ent.w, ent.h, b.x, b.y, b.w, b.h)) blockedX = true;
      if (aabb(ent.x, ent.y + dy, ent.w, ent.h, b.x, b.y, b.w, b.h)) blockedY = true;
    }
    if (!blockedX) ent.x += dx;
    if (!blockedY) ent.y += dy;
    ent.x = Math.max(halfW + 8, Math.min(VW - halfW - 8, ent.x));
    ent.y = Math.max(halfH + 8, Math.min(VH - halfH - 8, ent.y));
    return blockedX || blockedY;
  }

  function firePlayerShell(s, api) {
    if (s.done || s.tank.cd > 0) return;
    const playerShells = s.shells.filter((sh) => sh.owner === "player").length;
    if (playerShells >= 4) return;
    const ang = s.tank.turretAng;
    const mx = s.tank.x + Math.cos(ang) * 20;
    const my = s.tank.y + Math.sin(ang) * 20;
    s.shells.push({
      owner: "player",
      x: mx,
      y: my,
      vx: Math.cos(ang) * 330,
      vy: Math.sin(ang) * 330,
      r: 5,
      bounces: s.ricochets,
      bounced: 0
    });
    s.tank.cd = 0.32;
    addParticles(s, mx, my, "#fde047", 6, 110);
    playNote(api, 420, 0.08, "triangle");
  }

  window.DinoAlienGames.register("duel_chars", {
    init(env) {
      const p = (env && env.params) || {};
      const aiCount = Math.max(2, Math.min(4, Math.floor(Number(p.aiCount) || 3)));
      const aiHp = Math.max(1, Math.min(3, Math.floor(Number(p.aiHp) || 2)));
      const playerHp = Math.max(2, Math.min(5, Math.floor(Number(p.playerHp) || 3)));
      const ricochets = Math.max(1, Math.min(3, Math.floor(Number(p.ricochets) || 2)));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        vw: VW,
        vh: VH,
        aiCount,
        ricochets,
        tank: {
          x: VW * 0.5,
          y: VH - 56,
          w: 28,
          h: 28,
          hullAng: -Math.PI * 0.5,
          turretAng: -Math.PI * 0.5,
          hp: playerHp,
          maxHp: playerHp,
          cd: 0,
          invuln: 0
        },
        ptr: { x: VW * 0.5, y: VH * 0.35, active: false },
        blocks: makeBlocks(),
        enemies: makeEnemies(aiCount, aiHp),
        totalEnemyHp: aiCount * aiHp,
        shells: [],
        particles: [],
        popups: [],
        kills: 0,
        score: 0,
        time: 0,
        flash: 0,
        done: false,
        won: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.tank.cd > 0) s.tank.cd = Math.max(0, s.tank.cd - dt);
      if (s.tank.invuln > 0) s.tank.invuln = Math.max(0, s.tank.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const remHp = s.enemies.reduce((acc, e) => acc + e.hp, 0);
      const prog = s.totalEnemyHp > 0 ? (s.totalEnemyHp - remHp) / s.totalEnemyHp : 1;
      if (api && api.setProgress) api.setProgress(Math.max(0, Math.min(1, prog)));

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pp = s.popups[i];
        pp.y -= 28 * dt;
        pp.life -= dt;
        if (pp.life <= 0) s.popups.splice(i, 1);
      }

      if (s.done) return;

      const tr = getTransform(s, api);
      const vxPtr = Math.max(12, Math.min(VW - 12, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(12, Math.min(VH - 12, (input.y - tr.oy) / tr.scale));
      if (input.justDown || input.down || Math.hypot(input.dx, input.dy) > 0.6) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
        s.ptr.active = true;
      }

      // Player steering (keyboard or pointer)
      let mx = 0;
      let my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      if (mx !== 0 || my !== 0) {
        const m = Math.hypot(mx, my) || 1;
        mx /= m;
        my /= m;
        s.tank.hullAng = Math.atan2(my, mx);
        if (!s.ptr.active) {
          s.tank.turretAng = s.tank.hullAng;
        }
      } else if (s.ptr.active) {
        const dx = s.ptr.x - s.tank.x;
        const dy = s.ptr.y - s.tank.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 26) {
          mx = dx / dist;
          my = dy / dist;
          s.tank.hullAng = Math.atan2(dy, dx);
        }
      }

      if (s.ptr.active) {
        s.tank.turretAng = Math.atan2(s.ptr.y - s.tank.y, s.ptr.x - s.tank.x);
      }

      if (mx !== 0 || my !== 0) {
        moveWithBlocks(s.tank, mx * 145 * dt, my * 145 * dt, s.blocks);
      }

      if (input.justDown || (input.justKeys && input.justKeys.action)) {
        firePlayerShell(s, api);
      }

      // Update AI tanks
      for (const e of s.enemies) {
        e.turnTimer -= dt;
        e.ang = Math.atan2(s.tank.y - e.y, s.tank.x - e.x);
        const speed = 78;
        const hitWall = moveWithBlocks(e, Math.cos(e.moveAng) * speed * dt, Math.sin(e.moveAng) * speed * dt, s.blocks);
        if (hitWall || e.x <= 24 || e.x >= VW - 24 || e.y <= 24 || e.y >= VH - 24 || e.turnTimer <= 0) {
          e.moveAng += Math.PI * 0.55 + Math.random() * 1.4;
          e.turnTimer = 1.1 + Math.random() * 1.2;
        }

        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = 1.65 + Math.random() * 0.9;
          const mxE = e.x + Math.cos(e.ang) * 20;
          const myE = e.y + Math.sin(e.ang) * 20;
          s.shells.push({
            owner: "enemy",
            x: mxE,
            y: myE,
            vx: Math.cos(e.ang) * 220,
            vy: Math.sin(e.ang) * 220,
            r: 5,
            bounces: 1,
            bounced: 0
          });
          addParticles(s, mxE, myE, e.col, 5, 90);
        }
      }

      // Update shells with x2 ricochet & destructible blocks
      for (let i = s.shells.length - 1; i >= 0; i--) {
        const sh = s.shells[i];
        const prevX = sh.x;
        const prevY = sh.y;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;

        let remove = false;
        let didBounce = false;

        // Arena bounds ricochet
        if (sh.x < sh.r + 6 || sh.x > VW - sh.r - 6) {
          sh.x = Math.max(sh.r + 6, Math.min(VW - sh.r - 6, sh.x));
          sh.vx = -sh.vx;
          didBounce = true;
        }
        if (sh.y < sh.r + 6 || sh.y > VH - sh.r - 6) {
          sh.y = Math.max(sh.r + 6, Math.min(VH - sh.r - 6, sh.y));
          sh.vy = -sh.vy;
          didBounce = true;
        }

        // Destructible blocks ricochet & damage
        for (let bIdx = s.blocks.length - 1; bIdx >= 0; bIdx--) {
          const b = s.blocks[bIdx];
          if (aabb(sh.x, sh.y, sh.r * 2, sh.r * 2, b.x, b.y, b.w, b.h)) {
            const wasInsideX = Math.abs(prevX - b.x) < b.w * 0.5 + sh.r;
            if (wasInsideX) {
              sh.vy = -sh.vy;
              sh.y = prevY;
            } else {
              sh.vx = -sh.vx;
              sh.x = prevX;
            }
            didBounce = true;
            b.hp -= 1;
            addParticles(s, b.x, b.y, "#60a5fa", 8, 120);
            if (b.hp <= 0) {
              s.blocks.splice(bIdx, 1);
              s.score += 15;
              if (api && api.addScore) api.addScore(15);
              addParticles(s, b.x, b.y, "#93c5fd", 14, 150);
              playNote(api, 240, 0.1, "square");
            }
            break;
          }
        }

        if (didBounce) {
          if (sh.bounces > 0) {
            sh.bounces -= 1;
            sh.bounced += 1;
            addParticles(s, sh.x, sh.y, sh.owner === "player" ? "#38bdf8" : "#f472b6", 4, 80);
            playNote(api, 640, 0.04, "sine");
          } else {
            remove = true;
          }
        }

        if (!remove && sh.owner === "player") {
          // Intercept enemy shells
          for (let j = s.shells.length - 1; j >= 0; j--) {
            if (i === j) continue;
            const other = s.shells[j];
            if (other.owner === "enemy" && Math.hypot(sh.x - other.x, sh.y - other.y) < sh.r + other.r + 3) {
              addParticles(s, other.x, other.y, "#fde047", 8, 110);
              s.shells.splice(j, 1);
              if (j < i) i--;
              remove = true;
              break;
            }
          }
        }

        if (!remove && sh.owner === "player") {
          for (let eIdx = s.enemies.length - 1; eIdx >= 0; eIdx--) {
            const e = s.enemies[eIdx];
            if (aabb(sh.x, sh.y, sh.r * 2, sh.r * 2, e.x, e.y, e.w, e.h)) {
              e.hp -= 1;
              remove = true;
              const pts = 55 + sh.bounced * 35;
              s.score += pts;
              if (api && api.addScore) api.addScore(pts);
              s.popups.push({
                x: e.x,
                y: e.y - 14,
                text: sh.bounced > 0 ? "RICOCHET +" + pts : "+" + pts,
                col: sh.bounced > 0 ? "#fde047" : "#4ade80",
                life: 0.85
              });
              addParticles(s, e.x, e.y, e.col, 14, 150);
              playNote(api, 520, 0.12, "triangle");

              if (e.hp <= 0) {
                s.enemies.splice(eIdx, 1);
                s.kills += 1;
                if (api && api.saveDino) api.saveDino(1);
                addParticles(s, e.x, e.y, "#facc15", 22, 180);
                if (s.enemies.length === 0 && !s.done) {
                  s.done = true;
                  s.won = true;
                  const bonus = 120 + s.tank.hp * 40;
                  s.score += bonus;
                  if (api && api.addScore) api.addScore(bonus);
                  if (api && api.setProgress) api.setProgress(1);
                  playNote(api, 760, 0.24, "sine");
                  if (api && api.win) {
                    api.win("Tous les chars IA détruits !", {
                      dinosSaved: s.kills,
                      perfect: s.tank.hp === s.tank.maxHp
                    });
                  }
                  return;
                }
              }
              break;
            }
          }
        } else if (!remove && sh.owner === "enemy") {
          if (s.tank.invuln <= 0 && aabb(sh.x, sh.y, sh.r * 2, sh.r * 2, s.tank.x, s.tank.y, s.tank.w * 0.8, s.tank.h * 0.8)) {
            remove = true;
            s.tank.hp -= 1;
            s.tank.invuln = 1.1;
            s.flash = 0.28;
            addParticles(s, s.tank.x, s.tank.y, "#f87171", 18, 170);
            s.popups.push({ x: s.tank.x, y: s.tank.y - 16, text: "-1 PV", col: "#f87171", life: 0.85 });
            playNote(api, 130, 0.22, "sawtooth");
            if (s.tank.hp <= 0 && !s.done) {
              s.done = true;
              s.won = false;
              if (api && api.fail) api.fail("Ton char blindé a été détruit !", { score: s.score });
              return;
            }
          }
        }

        if (remove) s.shells.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, s.flash > 0 ? "#3f1420" : "#111a2d");
      bg.addColorStop(1, "#040711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 14, 26, 0.9)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.5;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Subtle arena grid
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let g = 44; g < VW; g += 44) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, VH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(VW, g); ctx.stroke();
      }

      // Destructible blocks
      for (const b of s.blocks) {
        ctx.fillStyle = b.hp === 2 ? "rgba(37, 99, 235, 0.58)" : "rgba(234, 179, 8, 0.45)";
        ctx.strokeStyle = b.hp === 2 ? "#60a5fa" : "#facc15";
        ctx.lineWidth = 2;
        ctx.fillRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
        ctx.strokeRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
        if (b.hp === 1) {
          ctx.beginPath();
          ctx.moveTo(b.x - 10, b.y - 10); ctx.lineTo(b.x + 8, b.y + 10);
          ctx.moveTo(b.x + 6, b.y - 8); ctx.lineTo(b.x - 8, b.y + 6);
          ctx.stroke();
        }
      }

      // Enemy Tanks
      for (const e of s.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.ang);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-14, -14, 28, 28);
        ctx.fillStyle = e.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(4, -3, 15, 6);
        ctx.restore();

        // HP pips
        for (let p = 0; p < e.maxHp; p++) {
          ctx.fillStyle = p < e.hp ? "#f87171" : "#334155";
          ctx.fillRect(e.x - 10 + p * 11, e.y - 22, 9, 4);
        }
      }

      // Laser sight
      ctx.strokeStyle = "rgba(248, 113, 113, 0.35)";
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.tank.x, s.tank.y);
      ctx.lineTo(s.tank.x + Math.cos(s.tank.turretAng) * 140, s.tank.y + Math.sin(s.tank.turretAng) * 140);
      ctx.stroke();
      ctx.setLineDash([]);

      // Player Tank
      const blink = s.tank.invuln > 0 && Math.floor(s.time * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(s.tank.x, s.tank.y);
        ctx.save();
        ctx.rotate(s.tank.hullAng);
        ctx.fillStyle = "#15803d";
        ctx.strokeStyle = "#86efac";
        ctx.lineWidth = 2;
        ctx.fillRect(-13, -11, 26, 22);
        ctx.strokeRect(-13, -11, 26, 22);
        ctx.restore();

        ctx.rotate(s.tank.turretAng);
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(4, -3, 16, 6);
        ctx.restore();
      }

      // Shells
      for (const sh of s.shells) {
        ctx.fillStyle = sh.owner === "player" ? (sh.bounced > 0 ? "#fde047" : "#38bdf8") : "#f43f5e";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Particles & Popups
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const pp of s.popups) {
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.fillStyle = pp.col;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.fillStyle = "#dcfce7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🪖 Chars IA " + s.kills + "/" + s.aiCount, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.tank.hp <= 1 ? "#fca5a5" : "#86efac";
      ctx.fillText("🛡️ PV " + s.tank.hp + "/" + s.tank.maxHp, s.W - 18, tr.hudY);
    }
  });
})();
