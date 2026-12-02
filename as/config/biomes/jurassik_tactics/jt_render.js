// Rendu Canvas 2D scrollable 20x20 pour Jurassik Tactics (terrain, couverts XCOM, stacks HoMM, Héros Alien, VFX, mini-map)
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const D = JT.data;
  const M = JT.map;
  const C = JT.combat;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function getDinoActorMod() {
    return (typeof window !== "undefined" && window.AssemblageActors && window.AssemblageActors["dinopok_dinos"]) || null;
  }

  function getBoardPixelSize() {
    return M.MAP_SIZE * M.BASE_TILE_SIZE;
  }

  function clampCamera(state, viewW, viewH) {
    const boardPx = getBoardPixelSize();
    const padX = Math.max(140, viewW * 0.25);
    const padY = Math.max(140, viewH * 0.25);
    state.targetCamX = clamp(state.targetCamX, -padX / state.zoom, boardPx + padX / state.zoom - 0);
    state.targetCamY = clamp(state.targetCamY, -padY / state.zoom, boardPx + padY / state.zoom - 0);
    state.camX = clamp(state.camX, -padX / state.zoom, boardPx + padX / state.zoom);
    state.camY = clamp(state.camY, -padY / state.zoom, boardPx + padY / state.zoom);
  }

  function focusTile(state, gx, gy, instant) {
    const wx = (gx + 0.5) * M.BASE_TILE_SIZE;
    const wy = (gy + 0.5) * M.BASE_TILE_SIZE;
    state.targetCamX = wx;
    state.targetCamY = wy;
    if (instant) {
      state.camX = wx;
      state.camY = wy;
    }
  }

  function updateCamera(state, dt, viewW, viewH) {
    const k = 1 - Math.exp(-10 * dt);
    state.zoom += (state.targetZoom - state.zoom) * k;
    state.camX += (state.targetCamX - state.camX) * k;
    state.camY += (state.targetCamY - state.camY) * k;
    clampCamera(state, viewW, viewH);
  }

  function screenToMap(state, sx, sy, viewW, viewH) {
    const wx = (sx - viewW * 0.5) / state.zoom + state.camX;
    const wy = (sy - viewH * 0.5) / state.zoom + state.camY;
    return {
      wx,
      wy,
      gx: Math.floor(wx / M.BASE_TILE_SIZE),
      gy: Math.floor(wy / M.BASE_TILE_SIZE),
    };
  }

  function mapToScreen(state, gx, gy, viewW, viewH) {
    const wx = (gx + 0.5) * M.BASE_TILE_SIZE;
    const wy = (gy + 0.5) * M.BASE_TILE_SIZE;
    return {
      sx: (wx - state.camX) * state.zoom + viewW * 0.5,
      sy: (wy - state.camY) * state.zoom + viewH * 0.5,
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawCoverShieldIcon(ctx, x, y, level, flanked) {
    ctx.save();
    ctx.translate(x, y);
    const fill = flanked ? "#facc15" : (level >= 2 ? "#38bdf8" : "#93c5fd");
    ctx.fillStyle = "rgba(10, 15, 24, 0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fill;
    ctx.fillStyle = fill;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(4, -2.5);
    ctx.lineTo(3.5, 2.5);
    ctx.lineTo(0, 5);
    ctx.lineTo(-3.5, 2.5);
    ctx.lineTo(-4, -2.5);
    ctx.closePath();
    if (level >= 2) {
      ctx.fill();
    } else {
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(0, 5);
      ctx.lineTo(-3.5, 2.5);
      ctx.lineTo(-4, -2.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHeroCommandPost(ctx, state, timeSec) {
    const hx = -34;
    const hy = 10 * M.BASE_TILE_SIZE;
    ctx.save();
    // Socle énergétique du Héros Alien
    const pulse = 0.6 + 0.4 * Math.sin(timeSec * 3);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.14 * pulse})`;
    ctx.beginPath();
    ctx.arc(hx, hy, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#162032";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Alien stylisé (commandant HoMM)
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(hx, hy + 2, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#86efac";
    ctx.beginPath();
    ctx.arc(hx, hy - 8, 9.5, 0, Math.PI * 2);
    ctx.fill();
    // Grands yeux noirs
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(hx - 3.5, hy - 8, 2.5, 3.6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(hx + 3.5, hy - 8, 2.5, 3.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Antenne lumineuse
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 17);
    ctx.lineTo(hx, hy - 25);
    ctx.stroke();
    ctx.fillStyle = state.heroSpellUsedThisRound ? "#64748b" : "#fde047";
    ctx.beginPath();
    ctx.arc(hx, hy - 26, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(`HÉROS N.${state.hero.level}`, hx, hy + 38);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`💧 ${state.hero.mana}/${state.hero.maxMana}`, hx, hy + 50);
    ctx.restore();
  }

  function drawTile(ctx, tile, ts, region, timeSec, visible, explored) {
    const px = tile.gx * ts;
    const py = tile.gy * ts;
    const checker = (tile.gx + tile.gy) % 2 === 0;

    // Base
    let bg = checker ? region.groundA : region.groundB;
    if (tile.type === "high") bg = region.highCol;
    else if (tile.type === "water") bg = region.waterCol;

    ctx.fillStyle = bg;
    ctx.fillRect(px, py, ts, ts);

    // Relief plateau surélevé
    if (tile.type === "high") {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(px + 2, py + 2, ts - 4, 4);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(px, py + ts - 5, ts, 5);
    }

    // Eau / lave ondulante
    if (tile.type === "water") {
      const wave = Math.sin(timeSec * 2.6 + tile.gx * 0.9 + tile.gy * 0.7) * 3;
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 8, py + ts * 0.4 + wave);
      ctx.quadraticCurveTo(px + ts * 0.5, py + ts * 0.3 - wave, px + ts - 8, py + ts * 0.4 + wave);
      ctx.stroke();
    }

    // Fourrés (demi-couvert traversable)
    if (tile.type === "forest") {
      ctx.fillStyle = "rgba(34, 197, 94, 0.22)";
      ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
      const sway = Math.sin(timeSec * 2.2 + tile.gx + tile.gy) * 1.6;
      ctx.fillStyle = "#15803d";
      for (const [ox, oy, rr] of [[0.32, 0.36, 9], [0.68, 0.4, 8], [0.5, 0.68, 10]]) {
        ctx.beginPath();
        ctx.arc(px + ts * ox + sway, py + ts * oy, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(px + ts * 0.48 + sway, py + ts * 0.52, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Demi-couvert XCOM (muret / ambre / cristal bas)
    if (tile.type === "half_cover") {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      roundRect(ctx, px + 8, py + 14, ts - 16, ts - 22, 6);
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      roundRect(ctx, px + 8, py + 11, ts - 16, ts - 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(px + 12, py + 14, ts - 24, 4);
    }

    // Couvert total XCOM (rocher massif / pilier bloquant LoS)
    if (tile.type === "full_cover") {
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      roundRect(ctx, px + 5, py + 9, ts - 10, ts - 12, 8);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      roundRect(ctx, px + 5, py + 5, ts - 10, ts - 14, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      roundRect(ctx, px + 10, py + 9, ts - 20, ts - 26, 5);
      ctx.fill();
    }

    // Fosse toxique / geyser
    if (tile.type === "hazard") {
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 4 + tile.gx);
      ctx.fillStyle = `rgba(132, 204, 22, ${0.28 * pulse})`;
      ctx.beginPath();
      ctx.arc(px + ts * 0.5, py + ts * 0.5, ts * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a3e635";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Grille subtile
    ctx.strokeStyle = "rgba(255,255,255,0.075)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, ts, ts);

    // Brouillard de guerre
    if (!explored) {
      ctx.fillStyle = "rgba(7, 10, 16, 0.74)";
      ctx.fillRect(px, py, ts, ts);
    } else if (!visible) {
      ctx.fillStyle = "rgba(8, 12, 20, 0.38)";
      ctx.fillRect(px, py, ts, ts);
    }
  }

  function drawUnit(ctx, state, unit, timeSec) {
    if (!unit || !unit.alive) return;
    const ts = M.BASE_TILE_SIZE;
    const cx = (unit.renderX + 0.5) * ts;
    const cy = (unit.renderY + 0.5) * ts;
    const isActive = unit.uid === state.activeUnitUid;
    const isAlly = unit.faction === "ally";

    ctx.save();

    // Anneau au sol (or pulsant si actif, cyan allié, rouge ennemi)
    if (isActive) {
      const p = 0.75 + 0.25 * Math.sin(timeSec * 6);
      ctx.strokeStyle = `rgba(251, 191, 36, ${p})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.43, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isAlly ? "rgba(56, 189, 248, 0.6)" : "rgba(248, 113, 113, 0.6)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dessin procédural du dino (dinopok_dinos.js)
    const mod = getDinoActorMod();
    if (mod && typeof mod.drawDino === "function") {
      mod.drawDino(
        ctx,
        {
          speciesId: unit.speciesId,
          x: cx,
          y: cy + 2,
          angle: unit.facing || 0,
          vx: 0,
          vy: 0,
          radius: 15,
          walkPhase: unit.walkPhase || 0,
          hitFlash: unit.hitFlash || 0,
          animTimer: unit.animTimer || 0,
          seed: unit.gx * 7 + unit.gy,
        },
        timeSec,
        { showHud: false }
      );
    } else {
      ctx.font = "26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(unit.icon || "🦖", cx, cy);
    }

    // Badge d'effectif HoMM (×N)
    const badgeW = 24;
    const badgeH = 15;
    const bx = cx + ts * 0.14;
    const by = cy + ts * 0.18;
    ctx.fillStyle = isAlly ? "#0369a1" : "#991b1b";
    ctx.strokeStyle = isActive ? "#fde047" : "#f8fafc";
    ctx.lineWidth = 1.3;
    roundRect(ctx, bx, by, badgeW, badgeH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold 10.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`×${unit.count}`, bx + badgeW * 0.5, by + badgeH * 0.5 + 0.5);

    // Barre de PV du dino de tête + bouclier
    const barW = ts * 0.72;
    const barX = cx - barW * 0.5;
    const barY = cy - ts * 0.44;
    ctx.fillStyle = "rgba(10, 14, 22, 0.88)";
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 6);
    const ratio = clamp(unit.topHp / Math.max(1, unit.unitHp), 0, 1);
    ctx.fillStyle = isAlly ? "#22c55e" : "#ef4444";
    ctx.fillRect(barX, barY, barW * ratio, 4);

    if (unit.shieldHp > 0) {
      const sr = clamp(unit.shieldHp / 50, 0.15, 1);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(barX, barY - 3, barW * sr, 2.2);
    }

    // Icônes de statut XCOM / HoMM
    const badges = [];
    if (unit.overwatch) badges.push("👁️");
    if (unit.defending) badges.push("🛡️");
    if (unit.buffPower > 0) badges.push("🔥");
    if (unit.buffSpeed > 0) badges.push("⚡");
    if (unit.slowTurns > 0) badges.push("❄️");
    if (badges.length > 0) {
      ctx.font = "11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(badges.join(""), cx, barY - 7);
    }

    ctx.restore();
  }

  function drawBattlefield(ctx, viewW, viewH, timeSec, state) {
    if (!state || !state.map) return;
    const map = state.map;
    const ts = M.BASE_TILE_SIZE;
    const boardPx = M.MAP_SIZE * ts;
    const region = map.region || D.REGIONS[0];

    // Fond global sombre
    ctx.save();
    ctx.fillStyle = "#0b1019";
    ctx.fillRect(0, 0, viewW, viewH);

    // Transformation caméra scrollable
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(state.zoom, state.zoom);
    ctx.translate(-state.camX, -state.camY);

    // Ombre et cadre du plateau 20x20
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    roundRect(ctx, -10, -10, boardPx + 20, boardPx + 20, 14);
    ctx.fill();
    ctx.strokeStyle = region.accent || "#f59e0b";
    ctx.lineWidth = 2.5;
    roundRect(ctx, -4, -4, boardPx + 8, boardPx + 8, 10);
    ctx.stroke();

    // 1. Tuiles 20x20
    for (let i = 0; i < map.tiles.length; i++) {
      const tile = map.tiles[i];
      const vis = Boolean(map.visible[i]);
      const exp = Boolean(map.explored[i]);
      drawTile(ctx, tile, ts, region, timeSec, vis, exp);
    }

    // Coordonnées A..T et 1..20 sur les bords
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.fillStyle = "rgba(226, 232, 240, 0.5)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < M.MAP_SIZE; i++) {
      const colLabel = String.fromCharCode(65 + i);
      ctx.fillText(colLabel, (i + 0.5) * ts, -14);
      ctx.fillText(String(i + 1), -14, (i + 0.5) * ts);
    }

    // 2. Points d'Intérêt HoMM
    for (const poi of map.pois) {
      const cx = (poi.gx + 0.5) * ts;
      const cy = (poi.gy + 0.5) * ts;
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.2 + poi.gx);
      ctx.save();
      ctx.fillStyle = poi.owner === "ally"
        ? `rgba(56, 189, 248, ${0.22 * pulse})`
        : poi.owner === "enemy"
          ? `rgba(248, 113, 113, ${0.22 * pulse})`
          : `rgba(250, 204, 21, ${0.18 * pulse})`;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = poi.owner === "ally" ? "#38bdf8" : (poi.owner === "enemy" ? "#f87171" : poi.color);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = "20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(poi.icon, cx, cy);
      ctx.restore();
    }

    // 3. Calques tactiques : cases atteignables 1 PA (bleu) et 2 PA (jaune)
    const active = C.getActiveUnit(state);
    if (state.phase === "player_input" && active && active.faction === "ally") {
      if (state.selectedActionId === "move" && state.reachable) {
        for (const cell of state.reachable.values()) {
          const px = cell.gx * ts;
          const py = cell.gy * ts;
          ctx.fillStyle = cell.apCost === 1 ? "rgba(56, 189, 248, 0.20)" : "rgba(250, 204, 21, 0.16)";
          ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
          ctx.strokeStyle = cell.apCost === 1 ? "rgba(56, 189, 248, 0.65)" : "rgba(250, 204, 21, 0.60)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
        }

        // Chemin survolé + icônes de couvert XCOM de la case survolée
        if (state.hoverTile && M.inBounds(state.hoverTile.gx, state.hoverTile.gy)) {
          const hKey = M.tileKey(state.hoverTile.gx, state.hoverTile.gy);
          if (state.reachable.has(hKey)) {
            if (Array.isArray(state.hoverPath) && state.hoverPath.length > 0) {
              const info = state.reachable.get(hKey);
              ctx.strokeStyle = info.apCost === 1 ? "#38bdf8" : "#facc15";
              ctx.lineWidth = 3.2;
              ctx.lineCap = "round";
              ctx.lineJoin = "round";
              ctx.beginPath();
              ctx.moveTo((active.gx + 0.5) * ts, (active.gy + 0.5) * ts);
              for (const step of state.hoverPath) {
                ctx.lineTo((step.gx + 0.5) * ts, (step.gy + 0.5) * ts);
              }
              ctx.stroke();
            }
            // Boucliers de couvert XCOM sur la case de destination
            const cov = M.computeTileCover(map, state.hoverTile.gx, state.hoverTile.gy);
            const hcx = (state.hoverTile.gx + 0.5) * ts;
            const hcy = (state.hoverTile.gy + 0.5) * ts;
            if (cov.n > 0) drawCoverShieldIcon(ctx, hcx, hcy - ts * 0.42, cov.n, false);
            if (cov.s > 0) drawCoverShieldIcon(ctx, hcx, hcy + ts * 0.42, cov.s, false);
            if (cov.w > 0) drawCoverShieldIcon(ctx, hcx - ts * 0.42, hcy, cov.w, false);
            if (cov.e > 0) drawCoverShieldIcon(ctx, hcx + ts * 0.42, hcy, cov.e, false);
          }
        }
      } else if (state.selectedActionId !== "move") {
        // Surligner les cibles valides pour l'attaque / pouvoir / sort
        const act = String(state.selectedActionId).startsWith("spell:")
          ? D.HERO_SPELLS.find((s) => s.id === state.selectedActionId.slice(6))
          : C.findActionDef(active, state.selectedActionId);
        if (act) {
          for (const u of state.units) {
            if (!u.alive) continue;
            const p = C.previewAction(state, active, state.selectedActionId, u.gx, u.gy);
            if (p.valid) {
              ctx.strokeStyle = u.faction === "enemy" ? "#f87171" : "#4ade80";
              ctx.lineWidth = 2.5;
              ctx.strokeRect(u.gx * ts + 3, u.gy * ts + 3, ts - 6, ts - 6);
            }
          }
        }
        // Surligner les cases affectées par la prévisualisation courante (AoE, faisceau, cône)
        if (state.preview && state.preview.valid && Array.isArray(state.preview.affectedTiles)) {
          for (const cell of state.preview.affectedTiles) {
            ctx.fillStyle = "rgba(248, 113, 113, 0.28)";
            ctx.fillRect(cell.gx * ts + 2, cell.gy * ts + 2, ts - 4, ts - 4);
            ctx.strokeStyle = "#fb7185";
            ctx.lineWidth = 1.6;
            ctx.strokeRect(cell.gx * ts + 2, cell.gy * ts + 2, ts - 4, ts - 4);
          }
        }
      }
    }

    // Survol de la tuile courante
    if (state.hoverTile && M.inBounds(state.hoverTile.gx, state.hoverTile.gy)) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.strokeRect(state.hoverTile.gx * ts + 1.5, state.hoverTile.gy * ts + 1.5, ts - 3, ts - 3);
    }

    // 4. Poste du Héros Alien (bord ouest)
    drawHeroCommandPost(ctx, state, timeSec);

    // 5. Escadrons de dinosaures (visibles ou alliés)
    for (const u of state.units) {
      if (!u.alive) continue;
      if (u.faction === "enemy") {
        const idx = M.tileIdx(u.gx, u.gy);
        if (!map.visible[idx]) continue;
      }
      drawUnit(ctx, state, u, timeSec);
    }

    // 6. VFX : faisceaux, projectiles, ondes, FX vectoriels, popups
    const vfxMod = typeof window !== "undefined" ? window.DinopokVFX : null;
    for (const b of state.vfx.beams) {
      if (vfxMod) {
        vfxMod.drawBeam(ctx, { x1: b.x0, y1: b.y0, x2: b.x1, y2: b.y1, z1: 0, z2: 0, color: b.color, vfx: b.vfx, life: b.life, maxLife: b.maxLife, width: 9 }, timeSec, null);
      } else {
        const a = clamp(b.life / b.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 8 * a;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.lineTo(b.x1, b.y1);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3 * a;
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const wv of state.vfx.waves) {
      if (vfxMod) {
        vfxMod.drawAoeWave(ctx, { x: wv.x, y: wv.y, maxR: wv.maxR, color: wv.color, vfx: wv.vfx, life: wv.life, maxLife: wv.maxLife }, timeSec, null);
      } else {
        const prog = 1 - clamp(wv.life / wv.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = 1 - prog;
        ctx.strokeStyle = wv.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, 12 + wv.maxR * prog, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (vfxMod && Array.isArray(state.vfx.attackFx)) {
      for (const fx of state.vfx.attackFx) {
        vfxMod.drawAttackFx(ctx, Object.assign({ z: 0 }, fx), timeSec, null);
      }
    }

    for (const p of state.vfx.projectiles) {
      const t = clamp(p.t, 0, 1);
      const px = p.x0 + (p.x1 - p.x0) * t;
      const py = p.y0 + (p.y1 - p.y0) * t;
      if (vfxMod) {
        const rot = Math.atan2(p.y1 - p.y0, p.x1 - p.x0) + t * 10;
        vfxMod.drawProjectile(ctx, { x: px, y: py, z: 0, r: 7.5, rot, color: p.color, vfx: p.vfx || p.kind }, timeSec, null);
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const pop of state.vfx.popups) {
      const a = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.9)";
      ctx.lineWidth = 3.5;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // Mini-map interactive 20x20 avec rectangle de viewport
  function drawMinimap(canvas, state, viewW, viewH) {
    if (!canvas || !state || !state.map) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cellW = w / M.MAP_SIZE;
    const cellH = h / M.MAP_SIZE;
    const map = state.map;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0b1019";
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < map.tiles.length; i++) {
      const t = map.tiles[i];
      if (!map.explored[i]) {
        ctx.fillStyle = "#070b12";
      } else if (t.type === "water") {
        ctx.fillStyle = "#0e7490";
      } else if (t.type === "full_cover") {
        ctx.fillStyle = "#64748b";
      } else if (t.type === "half_cover") {
        ctx.fillStyle = "#94a3b8";
      } else if (t.type === "high") {
        ctx.fillStyle = "#4d6b53";
      } else if (t.type === "forest") {
        ctx.fillStyle = "#166534";
      } else {
        ctx.fillStyle = "#26382b";
      }
      ctx.fillRect(t.gx * cellW, t.gy * cellH, Math.ceil(cellW), Math.ceil(cellH));
    }

    for (const poi of map.pois) {
      ctx.fillStyle = poi.owner === "ally" ? "#38bdf8" : (poi.owner === "enemy" ? "#f87171" : "#fbbf24");
      ctx.fillRect(poi.gx * cellW + 1, poi.gy * cellH + 1, Math.max(3, cellW - 2), Math.max(3, cellH - 2));
    }

    for (const u of state.units) {
      if (!u.alive) continue;
      if (u.faction === "enemy" && !map.visible[M.tileIdx(u.gx, u.gy)]) continue;
      ctx.fillStyle = u.uid === state.activeUnitUid ? "#fde047" : (u.faction === "ally" ? "#38bdf8" : "#ef4444");
      ctx.beginPath();
      ctx.arc((u.gx + 0.5) * cellW, (u.gy + 0.5) * cellH, Math.max(2.5, cellW * 0.42), 0, Math.PI * 2);
      ctx.fill();
    }

    // Cadre de caméra courante sur la mini-map
    const ts = M.BASE_TILE_SIZE;
    const vx0 = ((state.camX - (viewW * 0.5) / state.zoom) / ts) * cellW;
    const vy0 = ((state.camY - (viewH * 0.5) / state.zoom) / ts) * cellH;
    const vw = (viewW / state.zoom / ts) * cellW;
    const vh = (viewH / state.zoom / ts) * cellH;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(vx0, vy0, vw, vh);
  }

  JT.render = {
    focusTile,
    updateCamera,
    screenToMap,
    mapToScreen,
    drawBattlefield,
    drawMinimap,
  };
})();
