// Colonie d'Étoiles — Conquête (games/colonie_etoiles/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  const OWNER_MID = 0;
  const OWNER_YOU = 1;
  const OWNER_COM = 2;

  const ANCHORS = [
    { nx: 0.22, ny: 0.80, owner: OWNER_YOU, ships: 38, growth: 3.1 },
    { nx: 0.78, ny: 0.20, owner: OWNER_COM, ships: 30, growth: 2.4 },
    { nx: 0.50, ny: 0.50, owner: OWNER_MID, ships: 14, growth: 2.8 },
    { nx: 0.22, ny: 0.34, owner: OWNER_MID, ships: 10, growth: 2.1 },
    { nx: 0.78, ny: 0.66, owner: OWNER_MID, ships: 10, growth: 2.1 },
    { nx: 0.50, ny: 0.19, owner: OWNER_MID, ships: 12, growth: 2.2 },
    { nx: 0.50, ny: 0.81, owner: OWNER_MID, ships: 12, growth: 2.2 },
    { nx: 0.18, ny: 0.58, owner: OWNER_MID, ships: 9, growth: 1.9 },
    { nx: 0.82, ny: 0.42, owner: OWNER_MID, ships: 9, growth: 1.9 }
  ];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function computeLayout(s) {
    const W = s.W || 600;
    const H = s.H || 600;
    const top = getSafeTop(s);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 46;
    const padX = Math.max(36, Math.round(W * 0.08));
    const padY = Math.max(36, Math.round((H - arenaTop) * 0.08));
    const areaX = padX;
    const areaY = arenaTop + padY * 0.5;
    const areaW = Math.max(180, W - padX * 2);
    const areaH = Math.max(200, H - areaY - padY);
    const scaleR = Math.max(0.75, Math.min(1.25, Math.min(W, H) / 520));

    s.layout = { hudY, arenaTop, areaX, areaY, areaW, areaH, scaleR };
    for (const p of s.planets) {
      p.x = areaX + p.nx * areaW;
      p.y = areaY + p.ny * areaH;
      p.r = (17 + p.growth * 4.5) * scaleR;
    }
  }

  function addSplash(s, x, y, col, count) {
    for (let i = 0; i < (count || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 110;
      s.splashes.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        len: 5 + Math.random() * 10,
        ang: a,
        alpha: 1,
        col
      });
    }
  }

  function sendFleet(s, from, to, api) {
    if (!from || !to || from === to || from.owner === OWNER_MID) return false;
    const count = Math.floor(from.ships * 0.5);
    if (count <= 0) return false;
    from.ships -= count;
    const visCount = Math.min(20, count);
    const weightPerUnit = count / visCount;
    const units = [];
    for (let i = 0; i < visCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.random() * from.r * 0.55;
      units.push({
        x: from.x + Math.cos(a) * rad,
        y: from.y + Math.sin(a) * rad,
        speed: 135 + Math.random() * 28,
        weight: weightPerUnit
      });
    }
    s.fleets.push({
      owner: from.owner,
      from,
      to,
      units
    });
    if (from.owner === OWNER_YOU && api && api.audio && api.audio.playTick) {
      api.audio.playTick();
    }
    return true;
  }

  function updateColonyAI(s, dt, api) {
    s.aiCooldown -= dt;
    if (s.aiCooldown > 0) return;

    const comStars = s.planets.filter((p) => p.owner === OWNER_COM);
    const youStars = s.planets.filter((p) => p.owner === OWNER_YOU);
    if (comStars.length === 0) return;

    const comShips = comStars.reduce((acc, p) => acc + p.ships, 0);
    const youShips = youStars.reduce((acc, p) => acc + p.ships, 0);

    let bestTarget = null;
    let bestWeight = -1e9;
    for (const p of s.planets) {
      let w = 0;
      if (p.owner === OWNER_COM) {
        w = (comShips < youShips * 1.15 && p.incomingEnemy) ? 380 : -999;
      } else if (p.owner === OWNER_MID) {
        w = p.growth * 95 - p.ships * 3.2;
      } else {
        w = comShips > youShips * 1.2 ? 320 : (180 - p.ships * 3);
      }
      if (w > bestWeight) {
        bestWeight = w;
        bestTarget = p;
      }
    }

    if (bestTarget && bestWeight > 10) {
      const sorted = comStars.slice().sort((a, b) => b.ships - a.ships);
      const sender = sorted[0];
      if (sender && sender !== bestTarget && sender.ships > 14) {
        sendFleet(s, sender, bestTarget, api);
      }
    }
    s.aiCooldown = 1.7 + Math.random() * 0.9;
  }

  function findPlanetAt(s, px, py) {
    let best = null;
    let bestD = 1e9;
    for (const p of s.planets) {
      const d = Math.hypot(px - p.x, py - p.y);
      if (d <= p.r + 18 && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  function moveKbCursor(s, dx, dy) {
    const cur = s.planets[s.kbIdx] || s.planets[0];
    if (!cur) return;
    let bestIdx = -1;
    let bestScore = 1e9;
    for (let i = 0; i < s.planets.length; i++) {
      if (i === s.kbIdx) continue;
      const p = s.planets[i];
      const vx = p.x - cur.x;
      const vy = p.y - cur.y;
      const dot = vx * dx + vy * dy;
      if (dot <= 10) continue;
      const dist = Math.hypot(vx, vy);
      const align = dot / dist;
      const sc = dist / Math.max(0.25, align);
      if (sc < bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) s.kbIdx = bestIdx;
  }

  window.DinoAlienGames.register("colonie_etoiles", {
    init(env) {
      const p = env.params || {};
      const planetCount = Math.max(5, Math.min(9, Math.floor(Number(p.planetCount) || 7)));
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);

      const planets = [];
      for (let i = 0; i < planetCount; i++) {
        const a = ANCHORS[i % ANCHORS.length];
        const jx = (Math.random() - 0.5) * 0.05;
        const jy = (Math.random() - 0.5) * 0.05;
        planets.push({
          id: i,
          nx: Math.max(0.08, Math.min(0.92, a.nx + jx)),
          ny: Math.max(0.08, Math.min(0.92, a.ny + jy)),
          x: 0,
          y: 0,
          r: 22,
          owner: a.owner,
          ships: a.ships,
          growth: a.growth,
          incomingEnemy: false
        });
      }

      const bgStars = [];
      for (let i = 0; i < 90; i++) {
        bgStars.push({
          nx: Math.random(),
          ny: Math.random(),
          r: 0.8 + Math.random() * 1.4,
          a: 0.25 + Math.random() * 0.65
        });
      }

      const state = {
        W,
        H,
        safeTop,
        planetCount,
        planets,
        fleets: [],
        splashes: [],
        bgStars,
        selectedStar: null,
        dragFromStar: null,
        ptrX: W * 0.5,
        ptrY: H * 0.5,
        kbIdx: 0,
        aiCooldown: 1.5,
        planetsLost: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        layout: null
      };
      computeLayout(state);
      return state;
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      computeLayout(s);
      for (const f of s.fleets) {
        for (const u of f.units) {
          u.x *= sx;
          u.y *= sy;
        }
      }
      for (const sp of s.splashes) {
        sp.x *= sx;
        sp.y *= sy;
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      if (!s.layout) computeLayout(s);

      s.ptrX = input.x;
      s.ptrY = input.y;

      // Pointer drag / tap
      if (input.justDown) {
        const hit = findPlanetAt(s, input.x, input.y);
        if (hit) {
          s.kbIdx = hit.id;
          if (s.selectedStar && s.selectedStar !== hit && s.selectedStar.owner === OWNER_YOU) {
            sendFleet(s, s.selectedStar, hit, api);
            s.selectedStar = null;
            s.dragFromStar = null;
          } else if (hit.owner === OWNER_YOU) {
            s.selectedStar = (s.selectedStar === hit) ? null : hit;
            s.dragFromStar = hit;
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          } else {
            s.selectedStar = null;
          }
        } else {
          s.selectedStar = null;
        }
      }

      if (input.justUp && s.dragFromStar) {
        const hit = findPlanetAt(s, input.x, input.y);
        if (hit && hit !== s.dragFromStar && s.dragFromStar.owner === OWNER_YOU) {
          sendFleet(s, s.dragFromStar, hit, api);
          s.selectedStar = null;
        }
        s.dragFromStar = null;
      }

      // Keyboard controls
      if (input.justKeys.left) moveKbCursor(s, -1, 0);
      if (input.justKeys.right) moveKbCursor(s, 1, 0);
      if (input.justKeys.up) moveKbCursor(s, 0, -1);
      if (input.justKeys.down) moveKbCursor(s, 0, 1);
      if (input.justKeys.action) {
        const cur = s.planets[s.kbIdx];
        if (cur) {
          if (s.selectedStar && s.selectedStar !== cur && s.selectedStar.owner === OWNER_YOU) {
            sendFleet(s, s.selectedStar, cur, api);
            s.selectedStar = null;
          } else if (cur.owner === OWNER_YOU) {
            s.selectedStar = (s.selectedStar === cur) ? null : cur;
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }
        }
      }

      // Planet growth
      for (const p of s.planets) {
        p.incomingEnemy = false;
        if (p.owner !== OWNER_MID) {
          p.ships = Math.min(250, p.ships + p.growth * dt);
        }
      }

      updateColonyAI(s, dt, api);

      // Update fleets
      for (let i = s.fleets.length - 1; i >= 0; i--) {
        const f = s.fleets[i];
        if (f.to.owner !== f.owner) f.to.incomingEnemy = true;
        for (let j = f.units.length - 1; j >= 0; j--) {
          const u = f.units[j];
          const dx = f.to.x - u.x;
          const dy = f.to.y - u.y;
          const dist = Math.hypot(dx, dy) || 1;
          u.x += (dx / dist) * u.speed * dt;
          u.y += (dy / dist) * u.speed * dt;
          if (dist <= f.to.r * 0.85) {
            if (f.to.owner === f.owner) {
              f.to.ships += u.weight;
            } else {
              const prevOwner = f.to.owner;
              f.to.ships -= u.weight;
              if (f.to.ships <= 0) {
                f.to.ships = Math.abs(f.to.ships) + 1;
                f.to.owner = f.owner;
                addSplash(s, f.to.x, f.to.y, f.owner === OWNER_YOU ? "#34d399" : "#f43f5e", 18);
                if (f.owner === OWNER_YOU) {
                  const pts = prevOwner === OWNER_COM ? 75 : 40;
                  s.score += pts;
                  api.addScore(pts);
                  s.dinosSaved += 1;
                  api.saveDino(1);
                  if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
                } else {
                  if (prevOwner === OWNER_YOU) s.planetsLost++;
                  if (s.selectedStar === f.to) s.selectedStar = null;
                  if (s.dragFromStar === f.to) s.dragFromStar = null;
                  if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
                }
              }
            }
            f.units.splice(j, 1);
          }
        }
        if (f.units.length === 0) s.fleets.splice(i, 1);
      }

      for (let i = s.splashes.length - 1; i >= 0; i--) {
        const sp = s.splashes[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.93;
        sp.vy *= 0.93;
        sp.alpha -= 2.0 * dt;
        if (sp.alpha <= 0) s.splashes.splice(i, 1);
      }

      const youCols = s.planets.filter((p) => p.owner === OWNER_YOU).length;
      const youInFlight = s.fleets.some((f) => f.owner === OWNER_YOU);
      api.setProgress(youCols / s.planets.length);

      if (youCols === s.planets.length && !s.ended) {
        const bonus = 150 + Math.round(Math.max(0, api.remaining || 0) * 5);
        s.score += bonus;
        api.addScore(bonus);
        s.dinosSaved += 2;
        api.saveDino(2);
        api.setProgress(1);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        s.ended = true;
        api.win("Toutes les planètes conquises !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.planetsLost === 0
        });
      } else if (youCols === 0 && !youInFlight && !s.ended) {
        if (api && api.audio && api.audio.playFail) api.audio.playFail();
        s.ended = true;
        api.fail("Toutes tes colonies ont été perdues !", {
          score: s.score,
          dinosSaved: s.dinosSaved
        });
      }
    },

    draw(ctx, s, drawApi) {
      if (!s.layout) computeLayout(s);
      const lay = s.layout;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, "#0b2220");
      bg.addColorStop(1, "#040812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      for (const st of s.bgStars) {
        ctx.fillStyle = `rgba(209, 250, 229, ${st.a})`;
        ctx.fillRect(st.nx * s.W, lay.arenaTop + st.ny * (s.H - lay.arenaTop), st.r, st.r);
      }

      // Drag / Selection targeting beam
      const activeSel = s.dragFromStar || s.selectedStar;
      if (activeSel && !s.ended) {
        const tx = s.dragFromStar ? s.ptrX : (s.planets[s.kbIdx] ? s.planets[s.kbIdx].x : s.ptrX);
        const ty = s.dragFromStar ? s.ptrY : (s.planets[s.kbIdx] ? s.planets[s.kbIdx].y : s.ptrY);
        ctx.save();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(activeSel.x, activeSel.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Planets
      for (const p of s.planets) {
        const col = p.owner === OWNER_YOU ? "#34d399" : (p.owner === OWNER_COM ? "#f43f5e" : "#94a3b8");
        const glow = p.owner === OWNER_YOU ? "rgba(52,211,153,0.34)" : (p.owner === OWNER_COM ? "rgba(244,63,94,0.32)" : "rgba(148,163,184,0.18)");

        ctx.save();
        const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.4, p.x, p.y, p.r * 1.65);
        g.addColorStop(0, glow);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (p === s.selectedStar || p === s.dragFromStar) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.planets[s.kbIdx] === p && !s.ended) {
          ctx.strokeStyle = "rgba(255,255,255,0.55)";
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = "#062018";
        if (p.owner !== OWNER_YOU) ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.max(13, Math.round(p.r * 0.58))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(Math.floor(p.ships)), p.x, p.y);
        ctx.restore();
      }

      // Fleets
      for (const f of s.fleets) {
        const ang = Math.atan2(f.to.y - f.from.y, f.to.x - f.from.x);
        ctx.fillStyle = f.owner === OWNER_YOU ? "#6ee7b7" : "#fda4af";
        for (const u of f.units) {
          ctx.save();
          ctx.translate(u.x, u.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-4, 3);
          ctx.lineTo(-4, -3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Splashes
      for (const sp of s.splashes) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - Math.cos(sp.ang) * sp.len, sp.y - Math.sin(sp.ang) * sp.len);
        ctx.stroke();
        ctx.restore();
      }

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 34, hudY + 2, { scale: 0.44, time: s.time });
      }

      const youCols = s.planets.filter((p) => p.owner === OWNER_YOU).length;
      const comCols = s.planets.filter((p) => p.owner === OWNER_COM).length;
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🪐 VERT ${youCols}/${s.planets.length}   ROUGE ${comCols}`, 18, hudY);
    }
  });
})();
