// Infiltration — Salles Sécurisées (games/infiltration_salles/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  const VSIZE = 512;
  const GW = 16;
  const GH = 16;
  const VCELL = VSIZE / GW;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function computeLayout(s) {
    const W = s.W || 600;
    const H = s.H || 600;
    const top = getSafeTop(s);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 40;
    const bx = 12;
    const by = arenaTop;
    const bw = Math.max(220, W - 24);
    const bh = Math.max(220, H - arenaTop - 12);
    const sx = bw / VSIZE;
    const sy = bh / VSIZE;
    const sc = Math.min(sx, sy);

    const btnW = 104;
    const btnH = 30;
    const cloakBtn = {
      x: bx + bw - btnW - 8,
      y: by + bh - btnH - 8,
      w: btnW,
      h: btnH
    };

    s.layout = { hudY, bx, by, bw, bh, sx, sy, sc, cloakBtn };
  }

  function toScreenX(lay, vx) { return lay.bx + (vx / VSIZE) * lay.bw; }
  function toScreenY(lay, vy) { return lay.by + (vy / VSIZE) * lay.bh; }
  function toVirtualX(lay, px) { return ((px - lay.bx) / lay.bw) * VSIZE; }
  function toVirtualY(lay, py) { return ((py - lay.by) / lay.bh) * VSIZE; }

  function normAngleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  function hasLineOfSight(wallGrid, x0, y0, x1, y1) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8) || 1;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const gx = Math.floor(x / VCELL);
      const gy = Math.floor(y / VCELL);
      if (gx >= 0 && gx < GW && gy >= 0 && gy < GH && wallGrid[gy * GW + gx] === 1) {
        return false;
      }
    }
    return true;
  }

  function raycastDist(wallGrid, ox, oy, ang, maxDist) {
    const step = 7;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let d = step; d <= maxDist; d += step) {
      const x = ox + dx * d;
      const y = oy + dy * d;
      if (x < 0 || x >= VSIZE || y < 0 || y >= VSIZE) return d;
      const gx = Math.floor(x / VCELL);
      const gy = Math.floor(y / VCELL);
      if (gx >= 0 && gx < GW && gy >= 0 && gy < GH && wallGrid[gy * GW + gx] === 1) {
        return d;
      }
    }
    return maxDist;
  }

  function spawnTerminal(s) {
    for (let tries = 0; tries < 40; tries++) {
      const rm = s.rooms[Math.floor(Math.random() * s.rooms.length)];
      const x = rm.x + 28 + Math.random() * (rm.w - 56);
      const y = rm.y + 28 + Math.random() * (rm.h - 56);
      const gx = Math.floor(x / VCELL);
      const gy = Math.floor(y / VCELL);
      if (s.wallGrid[gy * GW + gx] !== 0) continue;
      if (Math.hypot(x - s.player.x, y - s.player.y) < 95) continue;
      if (s.terminals.some((t) => Math.hypot(t.x - x, t.y - y) < 85)) continue;
      s.terminals.push({ x, y, progress: 0 });
      return;
    }
  }

  function triggerCloak(s, api) {
    if (s.ended || s.player.cloakCd > 0) return;
    s.player.cloak = 2.6;
    s.player.cloakCd = 7.0;
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(660, 0.12, "sine");
    }
  }

  function triggerAlert(s, api) {
    s.alerts++;
    s.player.invuln = 1.65;
    s.alertFlash = 0.55;
    s.player.x = 58;
    s.player.y = 58;
    if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
    if (s.alerts >= s.maxAlerts && !s.ended) {
      s.ended = true;
      api.fail("Repéré 3 fois par la sécurité !", {
        score: s.score,
        dinosSaved: s.dinosSaved
      });
    }
  }

  window.DinoAlienGames.register("infiltration_salles", {
    init(env) {
      const p = env.params || {};
      const targetTerminals = Math.max(2, Math.min(10, Math.floor(Number(p.targetTerminals) || 5)));
      const maxAlerts = Math.max(1, Math.min(5, Math.floor(Number(p.maxAlerts) || 3)));
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);

      const rooms = [
        { x: 14, y: 14, w: 152, h: 142, vis: false, links: [1, 3] },
        { x: 176, y: 14, w: 160, h: 132, vis: false, links: [0, 2, 4] },
        { x: 346, y: 14, w: 152, h: 150, vis: false, links: [1, 5] },
        { x: 14, y: 176, w: 152, h: 160, vis: false, links: [0, 4, 6] },
        { x: 176, y: 166, w: 160, h: 170, vis: false, links: [1, 3, 5, 7] },
        { x: 346, y: 184, w: 152, h: 152, vis: false, links: [2, 4, 8] },
        { x: 14, y: 356, w: 152, h: 142, vis: false, links: [3, 7] },
        { x: 176, y: 356, w: 160, h: 142, vis: false, links: [4, 6, 8] },
        { x: 346, y: 356, w: 152, h: 142, vis: false, links: [5, 7] }
      ];

      const wallGrid = new Uint8Array(GW * GH);
      const pillars = [
        [3, 3], [7, 2], [12, 3],
        [2, 8], [7, 7], [8, 8], [13, 8],
        [3, 12], [8, 13], [12, 12]
      ];
      for (const [gx, gy] of pillars) wallGrid[gy * GW + gx] = 1;

      const state = {
        W,
        H,
        safeTop,
        targetTerminals,
        maxAlerts,
        rooms,
        wallGrid,
        player: { x: 58, y: 58, r: 10, cloak: 0, cloakCd: 0, invuln: 0.8 },
        guards: [
          { x: 256, y: 78, homeX: 256, homeY: 78, range: 136, fov: 0.68, ang: 0, phase: 0 },
          { x: 422, y: 256, homeX: 422, homeY: 256, range: 142, fov: 0.68, ang: Math.PI, phase: 1.7 },
          { x: 165, y: 422, homeX: 165, homeY: 422, range: 136, fov: 0.68, ang: -Math.PI * 0.5, phase: 3.1 }
        ],
        towers: [
          { x: 256, y: 256, inner: 42, outer: 140, sweep: 0, fov: 0.44 },
          { x: 422, y: 422, inner: 38, outer: 126, sweep: 2.1, fov: 0.44 }
        ],
        terminals: [],
        hacked: 0,
        alerts: 0,
        alertFlash: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        layout: null
      };

      for (let i = 0; i < 3; i++) spawnTerminal(state);
      computeLayout(state);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
      computeLayout(s);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      if (!s.layout) computeLayout(s);
      const lay = s.layout;

      const pl = s.player;
      if (pl.cloak > 0) pl.cloak = Math.max(0, pl.cloak - dt);
      if (pl.cloakCd > 0) pl.cloakCd = Math.max(0, pl.cloakCd - dt);
      if (pl.invuln > 0) pl.invuln = Math.max(0, pl.invuln - dt);
      if (s.alertFlash > 0) s.alertFlash = Math.max(0, s.alertFlash - dt);

      // Cloak button or Space/Right-click
      let tappedCloak = false;
      if (input.justDown) {
        const cb = lay.cloakBtn;
        if (input.x >= cb.x && input.x <= cb.x + cb.w && input.y >= cb.y && input.y <= cb.y + cb.h) {
          triggerCloak(s, api);
          tappedCloak = true;
        }
      }
      if (input.justKeys.action || input.justRightDown) {
        triggerCloak(s, api);
      }

      // Movement
      let mvx = 0;
      let mvy = 0;
      if (input.keys.left) mvx -= 1;
      if (input.keys.right) mvx += 1;
      if (input.keys.up) mvy -= 1;
      if (input.keys.down) mvy += 1;

      if (mvx !== 0 || mvy !== 0) {
        const len = Math.hypot(mvx, mvy) || 1;
        pl.x += (mvx / len) * 190 * dt;
        pl.y += (mvy / len) * 190 * dt;
      } else if (input.down && !tappedCloak) {
        const tx = toVirtualX(lay, input.x);
        const ty = toVirtualY(lay, input.y);
        const dx = tx - pl.x;
        const dy = ty - pl.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const spd = Math.min(195, d * 5.2);
          pl.x += (dx / d) * spd * dt;
          pl.y += (dy / d) * spd * dt;
        }
      }

      pl.x = Math.max(18, Math.min(VSIZE - 18, pl.x));
      pl.y = Math.max(18, Math.min(VSIZE - 18, pl.y));

      // Push out of wallGrid pillars
      for (let gy = 0; gy < GH; gy++) {
        for (let gx = 0; gx < GW; gx++) {
          if (s.wallGrid[gy * GW + gx] === 1) {
            const rx = gx * VCELL;
            const ry = gy * VCELL;
            const ix = Math.max(rx, Math.min(rx + VCELL, pl.x));
            const iy = Math.max(ry, Math.min(ry + VCELL, pl.y));
            const dx = pl.x - ix;
            const dy = pl.y - iy;
            const d = Math.hypot(dx, dy);
            if (d < pl.r) {
              const ux = d > 0.001 ? dx / d : 0;
              const uy = d > 0.001 ? dy / d : -1;
              pl.x += ux * (pl.r - d);
              pl.y += uy * (pl.r - d);
            }
          }
        }
      }

      // Room visibility flood (6ceF)
      for (const r of s.rooms) r.vis = false;
      let curRoom = -1;
      for (let i = 0; i < s.rooms.length; i++) {
        const r = s.rooms[i];
        if (pl.x >= r.x && pl.x <= r.x + r.w && pl.y >= r.y && pl.y <= r.y + r.h) {
          curRoom = i;
          break;
        }
      }
      if (curRoom >= 0) {
        s.rooms[curRoom].vis = true;
        for (const ni of s.rooms[curRoom].links) s.rooms[ni].vis = true;
      }

      const hidden = pl.cloak > 0;

      // Guards patrol & cone detection
      for (const g of s.guards) {
        const d = Math.hypot(pl.x - g.x, pl.y - g.y);
        const angleToPlayer = Math.atan2(pl.y - g.y, pl.x - g.x);
        const inCone = normAngleDiff(angleToPlayer, g.ang) <= g.fov;
        const sees = !hidden && ((d < g.range && inCone) || d < 26) && hasLineOfSight(s.wallGrid, g.x, g.y, pl.x, pl.y);

        const patrolX = g.homeX + Math.cos(s.time * 0.95 + g.phase) * 44;
        const patrolY = g.homeY + Math.sin(s.time * 0.75 + g.phase) * 38;
        const tx = sees ? pl.x : patrolX;
        const ty = sees ? pl.y : patrolY;
        const dx = tx - g.x;
        const dy = ty - g.y;
        const td = Math.hypot(dx, dy) || 1;
        const spd = sees ? 112 : 58;
        if (td > 3) {
          g.x += (dx / td) * spd * dt;
          g.y += (dy / td) * spd * dt;
          g.ang = Math.atan2(dy, dx);
        }
        if (!hidden && pl.invuln <= 0 && (sees && (d < g.range * 0.75 || d < pl.r + 13))) {
          triggerAlert(s, api);
          if (s.ended) return;
        }
      }

      // Towers sweeping cone & inner ring
      for (const tw of s.towers) {
        tw.sweep += dt * 1.25;
        const d = Math.hypot(pl.x - tw.x, pl.y - tw.y);
        const angToPl = Math.atan2(pl.y - tw.y, pl.x - tw.x);
        const inBeam = normAngleDiff(angToPl, tw.sweep) <= tw.fov;
        const los = !hidden && hasLineOfSight(s.wallGrid, tw.x, tw.y, pl.x, pl.y);
        if (los && pl.invuln <= 0 && ((d < tw.outer && inBeam) || d < tw.inner)) {
          triggerAlert(s, api);
          if (s.ended) return;
        }
      }

      // Terminal hacking
      for (let i = s.terminals.length - 1; i >= 0; i--) {
        const tm = s.terminals[i];
        const d = Math.hypot(pl.x - tm.x, pl.y - tm.y);
        if (d < 54) {
          tm.progress = Math.min(1, tm.progress + dt * 1.05);
          if (tm.progress >= 1) {
            s.terminals.splice(i, 1);
            s.hacked++;
            s.score += 55;
            api.addScore(55);
            s.dinosSaved += 1;
            api.saveDino(1);
            if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
            if (s.hacked + s.terminals.length < s.targetTerminals) spawnTerminal(s);
          }
        } else {
          tm.progress = Math.max(0, tm.progress - dt * 0.14);
        }
      }
      while (s.terminals.length < 3 && s.hacked + s.terminals.length < s.targetTerminals) {
        spawnTerminal(s);
      }

      api.setProgress(s.hacked / s.targetTerminals);

      if (s.hacked >= s.targetTerminals && !s.ended) {
        const bonus = 100 + Math.round(Math.max(0, api.remaining || 0) * 4) + (s.maxAlerts - s.alerts) * 40;
        s.score += bonus;
        api.addScore(bonus);
        s.dinosSaved += 2;
        api.saveDino(2);
        api.setProgress(1);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        s.ended = true;
        api.win("Réseau dino infiltré avec brio !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.alerts === 0
        });
      }
    },

    draw(ctx, s, drawApi) {
      if (!s.layout) computeLayout(s);
      const lay = s.layout;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#060b16";
      ctx.fillRect(0, 0, s.W, s.H);

      // Rooms
      for (const r of s.rooms) {
        const rx = toScreenX(lay, r.x);
        const ry = toScreenY(lay, r.y);
        const rw = (r.w / VSIZE) * lay.bw;
        const rh = (r.h / VSIZE) * lay.bh;
        ctx.fillStyle = r.vis ? "rgba(30, 58, 95, 0.42)" : "rgba(12, 20, 38, 0.55)";
        ctx.strokeStyle = r.vis ? "rgba(96, 165, 250, 0.45)" : "rgba(96, 165, 250, 0.15)";
        ctx.lineWidth = 1.5;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
      }

      // Draw raycasted cone helper
      function drawCone(ox, oy, ang, fov, range, fillCol, strokeCol) {
        const rays = 18;
        ctx.beginPath();
        ctx.moveTo(toScreenX(lay, ox), toScreenY(lay, oy));
        for (let i = 0; i <= rays; i++) {
          const a = ang - fov + (i / rays) * fov * 2;
          const dist = raycastDist(s.wallGrid, ox, oy, a, range);
          ctx.lineTo(toScreenX(lay, ox + Math.cos(a) * dist), toScreenY(lay, oy + Math.sin(a) * dist));
        }
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Towers
      for (const tw of s.towers) {
        const tx = toScreenX(lay, tw.x);
        const ty = toScreenY(lay, tw.y);
        drawCone(tw.x, tw.y, tw.sweep, tw.fov, tw.outer, "rgba(239, 68, 68, 0.22)", "rgba(248, 113, 113, 0.65)");

        ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
        ctx.strokeStyle = "rgba(248, 113, 113, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tx, ty, tw.inner * lay.sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(tx, ty, 9 * lay.sc, 0, Math.PI * 2);
        ctx.fill();
      }

      // Guards & vision cones
      for (const g of s.guards) {
        drawCone(g.x, g.y, g.ang, g.fov, g.range, "rgba(239, 68, 68, 0.24)", "rgba(248, 113, 113, 0.72)");
        const gx = toScreenX(lay, g.x);
        const gy = toScreenY(lay, g.y);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gx, gy, 10 * lay.sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Wall Pillars
      const cw = (VCELL / VSIZE) * lay.bw;
      const ch = (VCELL / VSIZE) * lay.bh;
      for (let gy = 0; gy < GH; gy++) {
        for (let gx = 0; gx < GW; gx++) {
          if (s.wallGrid[gy * GW + gx] === 1) {
            const wx = lay.bx + gx * cw + 1;
            const wy = lay.by + gy * ch + 1;
            ctx.fillStyle = "#172742";
            ctx.strokeStyle = "#60a5fa";
            ctx.lineWidth = 1.6;
            ctx.fillRect(wx, wy, cw - 2, ch - 2);
            ctx.strokeRect(wx, wy, cw - 2, ch - 2);
          }
        }
      }

      // Terminals
      for (const tm of s.terminals) {
        const tx = toScreenX(lay, tm.x);
        const ty = toScreenY(lay, tm.y);
        ctx.strokeStyle = "rgba(74, 222, 128, 0.34)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tx, ty, 54 * lay.sc, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#0f2e24";
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2;
        ctx.fillRect(tx - 11, ty - 11, 22, 22);
        ctx.strokeRect(tx - 11, ty - 11, 22, 22);

        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, tx, ty, { scale: 0.34, time: s.time });
        }

        if (tm.progress > 0.01) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(tx, ty, 19, -Math.PI * 0.5, -Math.PI * 0.5 + tm.progress * Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#bbf7d0";
          ctx.font = "900 11px monospace";
          ctx.textAlign = "center";
          ctx.fillText(Math.round(tm.progress * 100) + "%", tx, ty - 24);
        }
      }

      // Player
      const pl = s.player;
      const px = toScreenX(lay, pl.x);
      const py = toScreenY(lay, pl.y);
      if (pl.invuln <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        ctx.save();
        ctx.globalAlpha = pl.cloak > 0 ? 0.48 : 1;
        ctx.fillStyle = pl.cloak > 0 ? "rgba(167, 139, 250, 0.4)" : "rgba(96, 165, 250, 0.32)";
        ctx.strokeStyle = pl.cloak > 0 ? "#c084fc" : "#93c5fd";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, 14 * lay.sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.38, 0.45 * lay.sc), time: s.time });
        }
        ctx.restore();
      }

      if (s.alertFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.alertFlash * 0.45})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // Cloak button
      const cb = lay.cloakBtn;
      const ready = pl.cloakCd <= 0 && pl.cloak <= 0;
      ctx.fillStyle = pl.cloak > 0 ? "#4c1d95" : (ready ? "#1e3a5f" : "#111827");
      ctx.strokeStyle = pl.cloak > 0 ? "#c084fc" : (ready ? "#60a5fa" : "#475569");
      ctx.lineWidth = 1.8;
      ctx.fillRect(cb.x, cb.y, cb.w, cb.h);
      ctx.strokeRect(cb.x, cb.y, cb.w, cb.h);
      ctx.fillStyle = ready ? "#e0f2fe" : "#94a3b8";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lbl = pl.cloak > 0 ? `INVIS ${pl.cloak.toFixed(1)}s` : (ready ? "🕶️ LEURRE" : `RECH ${Math.ceil(pl.cloakCd)}s`);
      ctx.fillText(lbl, cb.x + cb.w * 0.5, cb.y + cb.h * 0.5);

      ctx.fillStyle = "#bfdbfe";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🕵️ DATA ${s.hacked}/${s.targetTerminals}   🚨 ${s.alerts}/${s.maxAlerts}`, 18, hudY);
    }
  });
})();
