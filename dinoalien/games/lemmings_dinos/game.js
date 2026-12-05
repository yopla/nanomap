// Marche des Bébés Dinos — Lemmings (games/lemmings_dinos/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 512;
  const VH = 512;
  const MAP = 128;
  const SCALE = VW / MAP; // 4px per cell
  const MAX_LOSSES = 10;
  const TOOL_BTN = { x: VW - 134, y: 8, w: 126, h: 32 };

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

  function fillMapRect(grid, x, y, w, h, val) {
    const x0 = Math.max(0, Math.floor(x / SCALE));
    const y0 = Math.max(0, Math.floor(y / SCALE));
    const x1 = Math.min(MAP, Math.ceil((x + w) / SCALE));
    const y1 = Math.min(MAP, Math.ceil((y + h) / SCALE));
    for (let iy = y0; iy < y1; iy++) {
      for (let ix = x0; ix < x1; ix++) {
        grid[iy * MAP + ix] = val;
      }
    }
  }

  function paintCircle(grid, wx, wy, rad, val) {
    const cx = Math.floor(wx / SCALE);
    const cy = Math.floor(wy / SCALE);
    const cr = Math.ceil(rad / SCALE);
    for (let dy = -cr; dy <= cr; dy++) {
      for (let dx = -cr; dx <= cr; dx++) {
        if (dx * dx + dy * dy <= cr * cr) {
          const ix = cx + dx;
          const iy = cy + dy;
          if (ix >= 0 && ix < MAP && iy >= 0 && iy < MAP) {
            if (grid[iy * MAP + ix] === 3) continue; // preserve spikes
            grid[iy * MAP + ix] = val;
          }
        }
      }
    }
  }

  function isSolid(grid, wx, wy) {
    if (wx < 4 || wx >= VW - 4 || wy < 4) return true;
    if (wy >= VH) return true;
    const ix = Math.floor(wx / SCALE);
    const iy = Math.floor(wy / SCALE);
    const v = grid[iy * MAP + ix];
    return v === 1 || v === 2;
  }

  function isSpike(grid, wx, wy) {
    if (wx < 0 || wx >= VW || wy < 0 || wy >= VH) return false;
    const ix = Math.floor(wx / SCALE);
    const iy = Math.floor(wy / SCALE);
    return grid[iy * MAP + ix] === 3;
  }

  function getGroundOffset(grid, wx, wy) {
    for (let i = 0; i < 12; i++) {
      if (isSolid(grid, wx, wy + i)) return i;
    }
    return 12;
  }

  function placeOrCycleArrow(s, wx, wy) {
    const gx = Math.round(wx / 24) * 24;
    const gy = Math.round(wy / 24) * 24;
    for (const a of s.arrows) {
      if (Math.hypot(a.x - gx, a.y - gy) < 22) {
        a.dir = (a.dir + 1) % 4;
        return;
      }
    }
    if (s.arrows.length >= 10) s.arrows.shift();
    s.arrows.push({ x: gx, y: gy, dir: 0 });
  }

  function applyTool(s, wx, wy, isInitialClick, api) {
    if (s.ended) return;
    if (s.tool === 0) {
      paintCircle(s.mapGrid, wx, wy, 15, 0);
    } else if (s.tool === 1) {
      paintCircle(s.mapGrid, wx, wy, 10, 2);
    } else if (s.tool === 2 && isInitialClick) {
      placeOrCycleArrow(s, wx, wy);
      if (api && api.audio && api.audio.playTick) api.audio.playTick();
    }
  }

  function spawnCritter(s) {
    if (s.critters.length >= 14) return;
    s.critters.push({
      x: s.spawnPos.x,
      y: s.spawnPos.y,
      vx: 48,
      vy: 0,
      dir: 1,
      rad: 6,
      lastArrowId: -1,
      boostCd: 0
    });
  }

  function waterY(t, x) {
    return 472 + Math.sin(t * 4 + x * 0.03) * 5 + Math.sin(t * 2.5 + x * 0.06) * 3;
  }

  function inToolBtn(vx, vy) {
    return vx >= TOOL_BTN.x && vx <= TOOL_BTN.x + TOOL_BTN.w && vy >= TOOL_BTN.y && vy <= TOOL_BTN.y + TOOL_BTN.h;
  }

  window.DinoAlienGames.register("lemmings_dinos", {
    init(env) {
      const p = (env && env.params) || {};
      const targetSaved = Math.max(4, Math.floor(Number(p.targetSaved) || 8));
      const mapGrid = new Uint8Array(MAP * MAP);

      // Multi-tier destructible terrain
      fillMapRect(mapGrid, 16, 128, 220, 26, 1);
      fillMapRect(mapGrid, 220, 96, 18, 58, 1);
      fillMapRect(mapGrid, 290, 146, 190, 24, 1);

      fillMapRect(mapGrid, 24, 256, 196, 24, 1);
      fillMapRect(mapGrid, 260, 246, 220, 24, 1);
      fillMapRect(mapGrid, 350, 206, 16, 40, 1);

      fillMapRect(mapGrid, 32, 376, 155, 24, 1);
      fillMapRect(mapGrid, 232, 386, 115, 24, 1);
      fillMapRect(mapGrid, 388, 444, 116, 28, 1);

      fillMapRect(mapGrid, 190, 448, 40, 12, 3);

      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        MAP,
        SCALE,
        TOOL_BTN,
        MAX_LOSSES,
        targetSaved,
        mapGrid,
        arrows: [{ x: 312, y: 232, dir: 2 }],
        critters: [],
        hazards: [{ x: 110, y: 364, vx: 65, vy: 0, rad: 8 }],
        sparks: [],
        spawnPos: { x: 46, y: 60 },
        exitPos: { x: 458, y: 422, r: 24 },
        tool: 0, // 0: dig, 1: bridge, 2: arrow
        ptrX: VW * 0.5,
        ptrY: VH * 0.5,
        painting: false,
        saved: 0,
        lost: 0,
        score: 0,
        dinosSaved: 0,
        spawnTimer: 0.35,
        time: 0,
        ended: false
      };
      spawnCritter(state);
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

      const lay = getLayout(s, null);
      const vx = (input.x - lay.ox) / (lay.scale || 1);
      const vy = (input.y - lay.oy) / (lay.scale || 1);

      if (input.justRightDown) {
        s.tool = (s.tool + 1) % 3;
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      if (input.justDown) {
        if (inToolBtn(vx, vy)) {
          s.tool = (s.tool + 1) % 3;
          s.painting = false;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        } else {
          s.ptrX = Math.max(8, Math.min(VW - 8, vx));
          s.ptrY = Math.max(8, Math.min(VH - 8, vy));
          s.painting = true;
          applyTool(s, s.ptrX, s.ptrY, true, api);
        }
      } else if (input.down && s.painting) {
        s.ptrX = Math.max(8, Math.min(VW - 8, vx));
        s.ptrY = Math.max(8, Math.min(VH - 8, vy));
        if (s.tool !== 2) {
          applyTool(s, s.ptrX, s.ptrY, false, api);
        }
      }
      if (input.justUp || !input.down) {
        s.painting = false;
      }

      // Keyboard cursor + action
      const pSpd = 270;
      if (input.keys.left) s.ptrX -= pSpd * dt;
      if (input.keys.right) s.ptrX += pSpd * dt;
      if (input.keys.up) s.ptrY -= pSpd * dt;
      if (input.keys.down) s.ptrY += pSpd * dt;
      s.ptrX = Math.max(8, Math.min(VW - 8, s.ptrX));
      s.ptrY = Math.max(8, Math.min(VH - 8, s.ptrY));

      if (input.justKeys && input.justKeys.action) {
        applyTool(s, s.ptrX, s.ptrY, true, api);
      } else if (input.keys.action && s.tool !== 2) {
        applyTool(s, s.ptrX, s.ptrY, false, api);
      }

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnCritter(s);
        s.spawnTimer = 1.15;
      }

      // Patrolling hazards
      for (const h of s.hazards) {
        h.x += h.vx * dt;
        if (h.x < 38 || h.x > 175 || isSolid(s.mapGrid, h.x + Math.sign(h.vx) * 10, h.y)) {
          h.vx *= -1;
        }
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.t -= dt;
        if (sp.t <= 0) s.sparks.splice(i, 1);
      }

      // Baby dinos
      for (let i = s.critters.length - 1; i >= 0; i--) {
        const c = s.critters[i];
        if (c.boostCd > 0) c.boostCd = Math.max(0, c.boostCd - dt);

        c.vy = Math.min(240, c.vy + 420 * dt);
        const speed = 54;
        c.vx = c.dir * speed;
        const nextX = c.x + c.vx * dt;

        const headBlocked = isSolid(s.mapGrid, nextX + c.dir * c.rad, c.y - 3);
        const kneeBlocked = isSolid(s.mapGrid, nextX + c.dir * c.rad, c.y + 3);
        if (headBlocked) {
          c.dir *= -1;
        } else if (kneeBlocked && !isSolid(s.mapGrid, nextX + c.dir * c.rad, c.y - 9)) {
          c.y -= 5;
          c.x = nextX;
        } else {
          c.x = nextX;
        }

        const nextY = c.y + c.vy * dt;
        if (c.vy >= 0 && isSolid(s.mapGrid, c.x, nextY + c.rad)) {
          c.vy = 0;
          const g = getGroundOffset(s.mapGrid, c.x, c.y - c.rad);
          if (g < 12) c.y = Math.floor(c.y - c.rad + g - c.rad + 1);
        } else if (c.vy < 0 && isSolid(s.mapGrid, c.x, nextY - c.rad)) {
          c.vy = 0;
        } else {
          c.y = nextY;
        }

        // Directional arrows
        for (let ai = 0; ai < s.arrows.length; ai++) {
          const a = s.arrows[ai];
          if (Math.hypot(c.x - a.x, c.y - a.y) < 16 && (c.lastArrowId !== ai || c.boostCd <= 0)) {
            c.lastArrowId = ai;
            c.boostCd = 0.45;
            if (a.dir === 0) c.dir = 1;
            else if (a.dir === 1) c.dir = -1;
            else if (a.dir === 2) { c.dir = 1; c.vy = -195; }
            else if (a.dir === 3) { c.dir = -1; c.vy = -195; }
          }
        }

        // Exit portal
        if (Math.hypot(c.x - s.exitPos.x, c.y - s.exitPos.y) < s.exitPos.r + 4) {
          s.saved += 1;
          s.dinosSaved += 1;
          const pts = 45;
          s.score += pts;
          if (api && api.addScore) api.addScore(pts);
          if (api && api.saveDino) api.saveDino(1);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          if (api && api.setProgress) api.setProgress(Math.min(1, s.saved / s.targetSaved));
          for (let k = 0; k < 6; k++) {
            s.sparks.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60, col: "#4ade80", t: 0.45 });
          }
          s.critters.splice(i, 1);
          if (s.saved >= s.targetSaved) {
            s.ended = true;
            const bonus = Math.max(0, (MAX_LOSSES - s.lost) * 15);
            s.score += bonus;
            if (api && api.addScore) api.addScore(bonus);
            api.win("Bébés dinos sauvés !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.lost === 0
            });
            return;
          }
          continue;
        }

        // Hazards: toxic water, spikes, patrolling orb
        let hitHazard = c.y >= waterY(s.time, c.x) - 4 || isSpike(s.mapGrid, c.x, c.y + c.rad);
        if (!hitHazard) {
          for (const h of s.hazards) {
            if (Math.hypot(c.x - h.x, c.y - h.y) < c.rad + h.rad) {
              hitHazard = true;
              break;
            }
          }
        }
        if (hitHazard) {
          s.lost += 1;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          for (let k = 0; k < 6; k++) {
            s.sparks.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 60, col: "#f87171", t: 0.45 });
          }
          s.critters.splice(i, 1);
          if (s.lost >= MAX_LOSSES) {
            s.ended = true;
            api.fail("Trop de bébés dinos perdus !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#07101f";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#050a12";
      ctx.fillRect(0, 0, VW, VH);

      // Terrain grid
      for (let iy = 0; iy < MAP; iy++) {
        for (let ix = 0; ix < MAP; ix++) {
          const v = s.mapGrid[iy * MAP + ix];
          if (v === 1) {
            ctx.fillStyle = (ix + iy) % 2 === 0 ? "#475569" : "#3b485b";
            ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
          } else if (v === 2) {
            ctx.fillStyle = "#0ea5e9";
            ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
          } else if (v === 3) {
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
          }
        }
      }

      // Toxic waves
      ctx.fillStyle = "rgba(29, 78, 216, 0.78)";
      ctx.beginPath();
      ctx.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 8) ctx.lineTo(x, waterY(s.time, x));
      ctx.lineTo(VW, VH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= VW; x += 8) {
        if (x === 0) ctx.moveTo(x, waterY(s.time, x));
        else ctx.lineTo(x, waterY(s.time, x));
      }
      ctx.stroke();

      // Spawn hatch
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(s.spawnPos.x - 16, s.spawnPos.y - 26, 32, 16);
      ctx.strokeStyle = "#38d6ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(s.spawnPos.x - 16, s.spawnPos.y - 26, 32, 16);

      // Exit portal
      const pulse = 1 + Math.sin(s.time * 5) * 0.1;
      ctx.fillStyle = "rgba(74, 222, 128, 0.24)";
      ctx.beginPath();
      ctx.arc(s.exitPos.x, s.exitPos.y, s.exitPos.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#bbf7d0";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PORTAIL", s.exitPos.x, s.exitPos.y + 4);

      // Directional arrows
      const labels = ["→", "←", "↗", "↖"];
      for (const a of s.arrows) {
        ctx.fillStyle = a.dir >= 2 ? "rgba(74, 222, 128, 0.28)" : "rgba(56, 214, 255, 0.25)";
        ctx.fillRect(a.x - 12, a.y - 12, 24, 24);
        ctx.strokeStyle = a.dir >= 2 ? "#4ade80" : "#38d6ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(a.x - 12, a.y - 12, 24, 24);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labels[a.dir], a.x, a.y + 5);
      }

      // Hazards
      for (const h of s.hazards) {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Baby dinos
      for (const c of s.critters) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, c.x, c.y, { scale: 0.36, doodle: false, flipX: c.dir < 0, time: s.time, mood: "happy" });
        } else {
          ctx.fillStyle = "#4ade80";
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.fillStyle = sp.col;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      }

      // Cursor brush preview
      ctx.strokeStyle = s.tool === 0 ? "#fb923c" : (s.tool === 1 ? "#38d6ff" : "#4ade80");
      ctx.lineWidth = 2;
      if (s.tool === 2) {
        const gx = Math.round(s.ptrX / 24) * 24;
        const gy = Math.round(s.ptrY / 24) * 24;
        ctx.strokeRect(gx - 12, gy - 12, 24, 24);
      } else {
        ctx.beginPath();
        ctx.arc(s.ptrX, s.ptrY, s.tool === 0 ? 15 : 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // On-screen tool switch button
      const toolLabel = s.tool === 0 ? "⛏️ CREUSER" : (s.tool === 1 ? "🧱 PONT" : "🔀 FLÈCHE");
      const toolCol = s.tool === 0 ? "#fb923c" : (s.tool === 1 ? "#38d6ff" : "#4ade80");
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(TOOL_BTN.x, TOOL_BTN.y, TOOL_BTN.w, TOOL_BTN.h);
      ctx.strokeStyle = toolCol;
      ctx.lineWidth = 2;
      ctx.strokeRect(TOOL_BTN.x, TOOL_BTN.y, TOOL_BTN.w, TOOL_BTN.h);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(toolLabel, TOOL_BTN.x + TOOL_BTN.w * 0.5, TOOL_BTN.y + 21);

      // Arena border
      ctx.strokeStyle = "rgba(74, 222, 128, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);

      ctx.restore();

      // HUD
      ctx.fillStyle = "#ecfdf5";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🦕 ${s.saved}/${s.targetSaved}   💀 ${s.lost}/${MAX_LOSSES}   ⭐ ${s.score}`, 18, lay.hudY);
    }
  });
})();
