// Grille souterraine (41x41), creusement Dungeon Keeper, 12 pièces & rendu 2D/2.5D/Minimap
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});

  const GRID_SIZE = 41;
  const HALF_GRID = 20;
  const TILE_SIZE = 56;
  const WORLD_HALF = HALF_GRID * TILE_SIZE + TILE_SIZE * 0.5;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hash2D(ix, iy, seed = 202641) {
    let h = (Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function worldToTile(wx, wy) {
    const gx = Math.round(wx / TILE_SIZE) + HALF_GRID;
    const gy = Math.round(wy / TILE_SIZE) + HALF_GRID;
    return { gx, gy };
  }

  function tileToWorldCenter(gx, gy) {
    return {
      x: (gx - HALF_GRID) * TILE_SIZE,
      y: (gy - HALF_GRID) * TILE_SIZE,
    };
  }

  function tileKey(gx, gy) {
    return `${gx},${gy}`;
  }

  function inBounds(gx, gy) {
    return gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE;
  }

  function getTile(state, gx, gy) {
    if (!state || !state.grid || !inBounds(gx, gy)) return null;
    return state.grid[gy * GRID_SIZE + gx] || null;
  }

  function isWalkableTile(tile) {
    return Boolean(tile && (tile.type === "floor" || tile.type === "sanctuary" || tile.type === "portal"));
  }

  function isSolidTile(tile) {
    return Boolean(tile && !isWalkableTile(tile));
  }

  function isDiggableTile(tile) {
    return Boolean(tile && isSolidTile(tile) && tile.type !== "bedrock");
  }

  function isAdjacentToOpen(state, gx, gy) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const n = getTile(state, gx + dx, gy + dy);
      if (isWalkableTile(n)) return true;
    }
    return false;
  }

  function findAdjacentOpenTile(state, gx, gy) {
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [dx, dy] of dirs) {
      const n = getTile(state, gx + dx, gy + dy);
      if (isWalkableTile(n)) return n;
    }
    return null;
  }

  function makeTile(gx, gy, type, hp, maxHp, lootId, lootQty, goldLoot) {
    return {
      gx,
      gy,
      type, // "floor", "sanctuary", "portal", "terre", "roche", "filon_or", "filon_fer", "cristal_mana", "bois_racines", "source_eau", "bedrock"
      hp,
      maxHp,
      lootId: lootId || "",
      lootQty: lootQty || 0,
      goldLoot: goldLoot || 0,
      room: "",
      markedDig: false,
    };
  }

  function buildInitialGrid(seed = 202641) {
    const grid = new Array(GRID_SIZE * GRID_SIZE);
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const dx = gx - HALF_GRID;
        const dy = gy - HALF_GRID;
        const dist = Math.hypot(dx, dy);

        // Bordure indestructible
        if (gx === 0 || gy === 0 || gx === GRID_SIZE - 1 || gy === GRID_SIZE - 1) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "bedrock", 9999, 9999, "", 0, 0);
          continue;
        }

        // Sanctuaire central (5x5 autour du vaisseau en 0,0)
        if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "sanctuary", 0, 0, "", 0, 0);
          continue;
        }

        // Couloir vers le Portail du Folklore au sud (0, +3 à +6)
        if (dx === 0 && dy >= 3 && dy <= 4) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "floor", 0, 0, "", 0, 0);
          continue;
        }
        if (Math.abs(dx) <= 1 && dy >= 5 && dy <= 7) {
          const isCenter = dx === 0 && dy === 6;
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, isCenter ? "portal" : "floor", 0, 0, "", 0, 0);
          continue;
        }

        // Deux petites alcôves latérales initiales pour bâtir les premières pièces
        if (dy === 0 && (dx === -3 || dx === -4 || dx === 3 || dx === 4)) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "floor", 0, 0, "", 0, 0);
          continue;
        }

        // Génération déterministe par grappes
        const cluster = hash2D(Math.floor(gx / 2), Math.floor(gy / 2), seed + 17);
        const fine = hash2D(gx, gy, seed + 93);

        // Poche garantie de ressources proches (entre 3 et 7 cases du centre)
        if (dist >= 3.2 && dist <= 7.2) {
          if (dx <= -3 && dy <= -1 && fine < 0.42) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_or", 32, 32, "df_pepite_or", 2, 18);
            continue;
          }
          if (dx >= 3 && dy <= -1 && fine < 0.45) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_fer", 32, 32, "df_minerai_fer", 2, 6);
            continue;
          }
          if (dx <= -3 && dy >= 2 && fine < 0.48) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "bois_racines", 24, 24, "df_racine", 2, 4);
            continue;
          }
          if (dx >= 3 && dy >= 2 && fine < 0.45) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "source_eau", 22, 22, "df_champignon", 2, 4);
            continue;
          }
          if (dy <= -4 && Math.abs(dx) <= 2 && fine < 0.45) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "cristal_mana", 36, 36, "df_eclat_mana", 2, 10);
            continue;
          }
        }

        if (cluster > 0.84 && fine > 0.35) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_or", 36, 36, "df_pepite_or", 2, 20);
        } else if (cluster > 0.70 && fine > 0.38) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_fer", 34, 34, "df_minerai_fer", 2, 6);
        } else if (cluster > 0.56 && fine > 0.44) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "cristal_mana", 40, 40, "df_eclat_mana", 2, 10);
        } else if (cluster > 0.40 && fine > 0.42) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "bois_racines", 26, 26, "df_racine", 2, 4);
        } else if (cluster > 0.28 && fine > 0.50) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "source_eau", 24, 24, "df_champignon", 2, 5);
        } else if (fine > 0.72) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "roche", 38, 38, "df_pierre", 2, 3);
        } else {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "terre", 20, 20, "df_pierre", 1, 2);
        }
      }
    }
    return grid;
  }

  function createInitialState(seed = 202641) {
    const stock = {
      df_pierre: 12,
      df_racine: 10,
      df_minerai_fer: 6,
      df_pepite_or: 4,
      df_champignon: 8,
      df_eclat_mana: 4,
    };
    const autoRecipes = {};
    if (DF.data) {
      for (const el of DF.data.getCraftableElements()) {
        autoRecipes[el.id] = true;
      }
    }
    return {
      seed,
      gold: 260,
      totalGoldEarned: 0,
      morale: 84,
      grid: buildInitialGrid(seed),
      digQueue: [], // array of "gx,gy"
      roomCounts: {}, // roomId -> tileCount
      roomStats: {}, // roomId -> { conversions: 0 }
      stock,
      discoveredIds: new Set(Object.keys(stock)),
      autoRecipes,
      creatures: [],
      unlockedBeings: new Set(["df_etre_kobold", "df_etre_domovoi"]),
      nextCreatureSeq: 1,
      toolMode: "dig", // "dig" | "room" | "move"
      selectedRoomId: "antre",
      modalOpen: false,
      modalTab: "rooms", // "rooms" | "chains" | "beings"
      minimapOpen: false,
      minimapTool: "dig", // "dig" | "room" | "pan"
      inspectedTarget: null,
      particles: [],
      popups: [],
      digCount: 0,
      conversionCount: 0,
      summonTimer: 3.5,
      passiveTimer: 0,
      lastSaveAt: 0,
      hoverTile: null,
    };
  }

  function recomputeRoomCounts(state) {
    const counts = {};
    for (const tile of state.grid) {
      if (tile && tile.room) {
        counts[tile.room] = (counts[tile.room] || 0) + 1;
      }
    }
    state.roomCounts = counts;
    return counts;
  }

  function getPopCapacity(state) {
    const antreTiles = (state.roomCounts && state.roomCounts.antre) || 0;
    const sanctTiles = (state.roomCounts && state.roomCounts.sanctuaire) || 0;
    return 4 + antreTiles * 2 + sanctTiles;
  }

  function toggleDigMark(state, gx, gy, forceVal = null) {
    const tile = getTile(state, gx, gy);
    if (!isDiggableTile(tile)) return false;
    const key = tileKey(gx, gy);
    const next = forceVal === null ? !tile.markedDig : Boolean(forceVal);
    if (tile.markedDig === next) return false;
    tile.markedDig = next;
    if (next) {
      if (!state.digQueue.includes(key)) state.digQueue.push(key);
    } else {
      const idx = state.digQueue.indexOf(key);
      if (idx >= 0) state.digQueue.splice(idx, 1);
    }
    return true;
  }

  function spawnRubble(state, wx, wy, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 110;
      state.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function damageTile(state, gx, gy, dmg, env) {
    const tile = getTile(state, gx, gy);
    if (!isDiggableTile(tile)) return { dug: false };
    tile.hp -= dmg;
    const c = tileToWorldCenter(gx, gy);
    if (tile.hp > 0) {
      if (Math.random() < 0.35) spawnRubble(state, c.x, c.y, "#94a3b8", 3);
      return { dug: false };
    }

    const oldType = tile.type;
    const lootId = tile.lootId;
    const lootQty = tile.lootQty || 1;
    const goldGain = tile.goldLoot || 0;

    tile.type = "floor";
    tile.hp = 0;
    tile.maxHp = 0;
    tile.markedDig = false;
    const qIdx = state.digQueue.indexOf(tileKey(gx, gy));
    if (qIdx >= 0) state.digQueue.splice(qIdx, 1);

    state.digCount += 1;
    if (goldGain > 0) {
      state.gold += goldGain;
      state.totalGoldEarned += goldGain;
    }
    if (lootId) {
      state.stock[lootId] = (state.stock[lootId] || 0) + lootQty;
      state.discoveredIds.add(lootId);
    }

    const elDef = DF.data && lootId ? DF.data.getElementById(lootId) : null;
    const popCol = oldType === "filon_or" ? "#fde047" : (oldType === "cristal_mana" ? "#c084fc" : "#cbd5e1");
    spawnRubble(state, c.x, c.y, popCol, 14);
    const labelParts = [];
    if (elDef) labelParts.push(`+${lootQty} ${elDef.icon}`);
    if (goldGain > 0) labelParts.push(`+${goldGain} 🪙`);
    if (labelParts.length > 0) {
      state.popups.push({
        x: c.x,
        y: c.y - 10,
        text: labelParts.join(" "),
        color: popCol,
        life: 1.4,
        maxLife: 1.4,
      });
    }
    if (DF.data) DF.data.playSound("crumble");
    if (env && typeof env.onTileExcavated === "function") env.onTileExcavated(tile, elDef);
    return { dug: true, lootId, lootQty, goldGain };
  }

  function canAffordRoom(state, roomDef) {
    if (!roomDef) return { ok: false, reason: "Pièce inconnue." };
    if (state.gold < roomDef.costGold) {
      return { ok: false, reason: `Il faut ${roomDef.costGold} 🪙.` };
    }
    const items = roomDef.costItems || {};
    for (const [eid, qty] of Object.entries(items)) {
      if ((state.stock[eid] || 0) < qty) {
        const el = DF.data ? DF.data.getElementById(eid) : null;
        return { ok: false, reason: `Manque ${qty} ${el ? `${el.icon} ${el.name}` : eid}.` };
      }
    }
    return { ok: true, reason: "OK" };
  }

  function paintRoomTile(state, gx, gy, roomId) {
    const tile = getTile(state, gx, gy);
    if (!tile || tile.type !== "floor") {
      return { ok: false, reason: "Creusez d'abord la case (sol libre requis)." };
    }
    if (tile.room === roomId) {
      return { ok: false, reason: "Déjà aménagée avec cette pièce." };
    }
    const roomDef = DF.data ? DF.data.getRoomById(roomId) : null;
    if (!roomDef) return { ok: false, reason: "Pièce introuvable." };
    const afford = canAffordRoom(state, roomDef);
    if (!afford.ok) return afford;

    state.gold -= roomDef.costGold;
    for (const [eid, qty] of Object.entries(roomDef.costItems || {})) {
      state.stock[eid] = Math.max(0, (state.stock[eid] || 0) - qty);
    }

    tile.room = roomId;
    recomputeRoomCounts(state);
    if (!state.roomStats[roomId]) state.roomStats[roomId] = { conversions: 0 };

    // Débloquer les êtres attirés par cette pièce
    const newlyUnlocked = [];
    if (window.DonjonFolkloreActors) {
      for (const bid of roomDef.attracts || []) {
        if (!state.unlockedBeings.has(bid)) {
          state.unlockedBeings.add(bid);
          const b = window.DonjonFolkloreActors.getById(bid);
          if (b) newlyUnlocked.push(b);
        }
      }
    }

    const c = tileToWorldCenter(gx, gy);
    spawnRubble(state, c.x, c.y, roomDef.color, 10);
    if (DF.data) DF.data.playSound("build");
    return { ok: true, roomDef, newlyUnlocked };
  }

  function demolishRoomTile(state, gx, gy) {
    const tile = getTile(state, gx, gy);
    if (!tile || !tile.room) return false;
    const roomDef = DF.data ? DF.data.getRoomById(tile.room) : null;
    tile.room = "";
    recomputeRoomCounts(state);
    const refund = roomDef ? Math.round(roomDef.costGold * 0.5) : 10;
    state.gold += refund;
    if (DF.data) DF.data.playSound("crumble");
    return true;
  }

  function isPointWalkable(state, wx, wy, pad = 12) {
    const pts = [
      [wx - pad, wy - pad],
      [wx + pad, wy - pad],
      [wx - pad, wy + pad],
      [wx + pad, wy + pad],
    ];
    for (const [px, py] of pts) {
      const { gx, gy } = worldToTile(px, py);
      const t = getTile(state, gx, gy);
      if (!isWalkableTile(t)) return false;
    }
    return true;
  }

  function resolveTerrainConstraint(alien, prevX, prevY, state) {
    if (!alien || !state) return;
    const pad = 13;
    const targetX = clamp(alien.x, -WORLD_HALF + TILE_SIZE, WORLD_HALF - TILE_SIZE);
    const targetY = clamp(alien.y, -WORLD_HALF + TILE_SIZE, WORLD_HALF - TILE_SIZE);

    if (isPointWalkable(state, targetX, targetY, pad)) {
      alien.x = targetX;
      alien.y = targetY;
      return;
    }
    // Glissement séparé X / Y
    if (isPointWalkable(state, targetX, prevY, pad)) {
      alien.x = targetX;
      alien.y = prevY;
      return;
    }
    if (isPointWalkable(state, prevX, targetY, pad)) {
      alien.x = prevX;
      alien.y = targetY;
      return;
    }
    if (isPointWalkable(state, prevX, prevY, pad)) {
      alien.x = prevX;
      alien.y = prevY;
    }
  }

  function sampleElev(wx, wy, state) {
    const { gx, gy } = worldToTile(wx, wy);
    const t = getTile(state, gx, gy);
    if (!t || isWalkableTile(t)) return 0.0;
    return 0.85;
  }

  function sampleBiome(wx, wy, state) {
    const { gx, gy } = worldToTile(wx, wy);
    const t = getTile(state, gx, gy);
    if (!t) return 0;
    if (t.room) return 2;
    if (isWalkableTile(t)) return 1;
    return 0;
  }

  function sampleDetail(wx, wy) {
    return hash2D(Math.floor(wx / 64), Math.floor(wy / 64));
  }

  function sampleGroundColor(wx, wy, state) {
    const { gx, gy } = worldToTile(wx, wy);
    const t = getTile(state, gx, gy);
    if (!t) return "#110f1a";
    if (t.room && DF.data) {
      const r = DF.data.getRoomById(t.room);
      if (r) return r.floorColor;
    }
    if (isWalkableTile(t)) return "#252036";
    if (t.type === "filon_or") return "#57431b";
    if (t.type === "cristal_mana") return "#3b2354";
    return "#1c1829";
  }

  function generateChunk(cx, cy) {
    return { cx, cy, deco: [], colliders: [], pickups: [] };
  }

  function drawChunk(ctx, ch, env) {
    const CS = (env && env.CHUNK_SIZE) || 512;
    ctx.fillStyle = "#0e0c18";
    ctx.fillRect(ch.cx * CS, ch.cy * CS, CS + 1, CS + 1);
  }

  function drawRoomTileDecor(ctx, tile, cx, cy, timeSec, roomDef) {
    const half = TILE_SIZE * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;

    // Sol de la pièce
    ctx.fillStyle = roomDef.floorColor;
    ctx.fillRect(x0 + 1, y0 + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    // Bordure subtile
    ctx.strokeStyle = roomDef.trimColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + 2, y0 + 2, TILE_SIZE - 4, TILE_SIZE - 4);

    // Mobilier / motif par type de pièce
    const rid = roomDef.id;
    const alt = ((tile.gx + tile.gy) & 1) === 0;
    if (rid === "antre") {
      ctx.fillStyle = "#5b21b6";
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 10, 28, 20, 5);
      ctx.fill();
      ctx.fillStyle = "#ddd6fe";
      ctx.fillRect(cx - 11, cy - 8, 8, 16);
    } else if (rid === "couvoir") {
      const pulse = 0.75 + 0.25 * Math.sin(timeSec * 2.5 + tile.gx);
      ctx.fillStyle = `rgba(244, 114, 182, ${(0.35 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(cx - 6, cy + 2, 6, Math.PI, 0);
      ctx.arc(cx + 6, cy - 2, 5, Math.PI, 0);
      ctx.fill();
    } else if (rid === "tresor") {
      ctx.fillStyle = "#fbbf24";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(cx + i * 7, cy + (i === 0 ? -4 : 3), 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(cx - 1, cy - 5, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "scierie") {
      ctx.fillStyle = "#92400e";
      ctx.fillRect(cx - 14, cy - 5, 28, 10);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (rid === "fonderie") {
      const glow = 0.65 + 0.35 * Math.sin(timeSec * 4 + tile.gy);
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(251, 146, 60, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "atelier") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * (alt ? 1.2 : -1.2));
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.restore();
    } else if (rid === "bibliotheque") {
      ctx.fillStyle = "#312e81";
      ctx.fillRect(cx - 15, cy - 12, 30, 8);
      ctx.fillStyle = "#818cf8";
      ctx.fillRect(cx - 12, cy - 10, 5, 5);
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(cx - 3, cy - 10, 6, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx + 6, cy - 10, 5, 5);
    } else if (rid === "alchimie") {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.arc(cx, cy + Math.sin(timeSec * 3 + tile.gx) * 2, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "thermes") {
      ctx.fillStyle = "#0f766e";
      ctx.beginPath();
      ctx.roundRect(cx - 18, cy - 18, 36, 36, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(153, 246, 228, 0.55)";
      ctx.lineWidth = 1.5;
      const rWave = 6 + ((timeSec * 8 + tile.gx * 4) % 10);
      ctx.beginPath();
      ctx.arc(cx, cy, rWave, 0, Math.PI * 2);
      ctx.stroke();
    } else if (rid === "taverne") {
      ctx.fillStyle = "#7c2d12";
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(cx - 6, cy - 4, 5, 6);
      ctx.fillRect(cx + 2, cy - 2, 5, 6);
    } else if (rid === "caserne") {
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 10); ctx.lineTo(cx + 10, cy + 10);
      ctx.moveTo(cx + 10, cy - 10); ctx.lineTo(cx - 10, cy + 10);
      ctx.stroke();
    } else if (rid === "sanctuaire") {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3);
      ctx.strokeStyle = `rgba(232, 121, 249, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#f0abfc";
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSolidBlock(ctx, tile, cx, cy, timeSec) {
    const half = TILE_SIZE * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;

    let baseCol = "#2e263d";
    let topCol = "#3e3454";
    let fleckCol = null;
    if (tile.type === "bedrock") {
      baseCol = "#120f1c";
      topCol = "#1d182b";
    } else if (tile.type === "roche") {
      baseCol = "#373a47";
      topCol = "#4b5063";
    } else if (tile.type === "filon_or") {
      baseCol = "#3a2f22";
      topCol = "#52412c";
      fleckCol = "#fbbf24";
    } else if (tile.type === "filon_fer") {
      baseCol = "#2f3542";
      topCol = "#434c5e";
      fleckCol = "#cbd5e1";
    } else if (tile.type === "cristal_mana") {
      baseCol = "#2c1c47";
      topCol = "#43286b";
      fleckCol = "#d8b4fe";
    } else if (tile.type === "bois_racines") {
      baseCol = "#332219";
      topCol = "#4a3223";
      fleckCol = "#a16207";
    } else if (tile.type === "source_eau") {
      baseCol = "#1c333b";
      topCol = "#284c57";
      fleckCol = "#f472b6";
    }

    ctx.fillStyle = baseCol;
    ctx.fillRect(x0, y0, TILE_SIZE + 0.5, TILE_SIZE + 0.5);
    ctx.fillStyle = topCol;
    ctx.fillRect(x0 + 3, y0 + 2, TILE_SIZE - 6, TILE_SIZE - 10);

    // Relief / veines de ressources
    if (fleckCol) {
      const shimmer = 0.75 + 0.25 * Math.sin(timeSec * 3.2 + tile.gx * 1.7 + tile.gy);
      ctx.fillStyle = fleckCol;
      ctx.globalAlpha = shimmer;
      if (tile.type === "bois_racines") {
        ctx.strokeStyle = "#854d0e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 12); ctx.quadraticCurveTo(cx, cy, cx + 15, cy + 12);
        ctx.moveTo(cx + 12, cy - 14); ctx.quadraticCurveTo(cx - 2, cy + 2, cx - 12, cy + 14);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 10, cy - 8, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 9, cy + 4, 5.2, 0, Math.PI * 2);
        ctx.arc(cx - 2, cy + 10, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Fissures si entamé
    if (tile.maxHp > 0 && tile.hp < tile.maxHp) {
      const ratio = 1 - Math.max(0, tile.hp) / tile.maxHp;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 12 * ratio, cy - 10 * ratio);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.lineTo(cx + 14 * ratio, cy - 8 * ratio);
      ctx.stroke();
    }

    // Marquage Dungeon Keeper "À creuser"
    if (tile.markedDig) {
      const pulse = 0.5 + 0.45 * Math.sin(timeSec * 5 + tile.gx + tile.gy);
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x0 + 4, y0 + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.fillStyle = `rgba(250, 204, 21, ${(pulse * 0.22).toFixed(2)})`;
      ctx.fillRect(x0 + 4, y0 + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.fillStyle = "#fde047";
      ctx.font = "15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⛏️", cx, cy);
    }
  }

  function drawFloorAndPortal(ctx, tile, cx, cy, timeSec) {
    const half = TILE_SIZE * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;
    const alt = ((tile.gx + tile.gy) & 1) === 0;
    ctx.fillStyle = tile.type === "sanctuary"
      ? (alt ? "#2b2244" : "#31274e")
      : (alt ? "#201b2e" : "#241f35");
    ctx.fillRect(x0, y0, TILE_SIZE + 0.5, TILE_SIZE + 0.5);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

    if (tile.type === "portal") {
      // Portail du Folklore où arrivent les 20 êtres
      const glow = 0.7 + 0.3 * Math.sin(timeSec * 2.8);
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      grad.addColorStop(0, `rgba(232, 121, 249, ${(0.85 * glow).toFixed(2)})`);
      grad.addColorStop(0.6, "rgba(124, 58, 237, 0.45)");
      grad.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, timeSec * 1.4, timeSec * 1.4 + Math.PI * 1.6);
      ctx.stroke();

      ctx.fillStyle = "#faf5ff";
      ctx.font = "800 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🌀 PORTAIL", cx, cy + 29);
    }
  }

  function getVisibleTileBounds(env) {
    const cam = (env && env.cam) || { x: 0, y: 0 };
    const zoom = Math.max(0.25, Number(env && env.currentZoom) || 1);
    const vw = Number(env && env.viewW) || 1280;
    const vh = Number(env && env.viewH) || 720;
    const hw = (vw * 0.65) / zoom + TILE_SIZE * 2;
    const hh = (vh * 0.85) / zoom + TILE_SIZE * 2;
    const minT = worldToTile(cam.x - hw, cam.y - hh);
    const maxT = worldToTile(cam.x + hw, cam.y + hh);
    return {
      minGx: clamp(minT.gx, 0, GRID_SIZE - 1),
      maxGx: clamp(maxT.gx, 0, GRID_SIZE - 1),
      minGy: clamp(minT.gy, 0, GRID_SIZE - 1),
      maxGy: clamp(maxT.gy, 0, GRID_SIZE - 1),
    };
  }

  function drawDungeonFloors(ctx, timeSec, state, env) {
    if (!state || !state.grid) return;
    const b = getVisibleTileBounds(env);
    for (let gy = b.minGy; gy <= b.maxGy; gy++) {
      for (let gx = b.minGx; gx <= b.maxGx; gx++) {
        const tile = state.grid[gy * GRID_SIZE + gx];
        if (!tile) continue;
        const c = tileToWorldCenter(gx, gy);
        if (isWalkableTile(tile)) {
          drawFloorAndPortal(ctx, tile, c.x, c.y, timeSec);
          if (tile.room && DF.data) {
            const roomDef = DF.data.getRoomById(tile.room);
            if (roomDef) drawRoomTileDecor(ctx, tile, c.x, c.y, timeSec, roomDef);
          }
        }
      }
    }
  }

  function drawDungeonWallsAndOverlay(ctx, timeSec, state, env) {
    if (!state || !state.grid) return;
    const b = getVisibleTileBounds(env);
    const is25D = Boolean(window.Assemblage25DActive);
    if (!is25D) {
      for (let gy = b.minGy; gy <= b.maxGy; gy++) {
        for (let gx = b.minGx; gx <= b.maxGx; gx++) {
          const tile = state.grid[gy * GRID_SIZE + gx];
          if (!tile || isWalkableTile(tile)) continue;
          const c = tileToWorldCenter(gx, gy);
          drawSolidBlock(ctx, tile, c.x, c.y, timeSec);
        }
      }
    }

    // Aperçu de curseur si en mode Creuser ou Peindre pièce
    if (state.hoverTile && !state.modalOpen && !state.minimapOpen) {
      const ht = getTile(state, state.hoverTile.gx, state.hoverTile.gy);
      if (ht) {
        const c = tileToWorldCenter(ht.gx, ht.gy);
        const half = TILE_SIZE * 0.5;
        ctx.save();
        if (state.toolMode === "dig" && isDiggableTile(ht)) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(c.x - half + 2, c.y - half + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (state.toolMode === "room" && ht.type === "floor") {
          const rDef = DF.data ? DF.data.getRoomById(state.selectedRoomId) : null;
          ctx.strokeStyle = rDef ? rDef.color : "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(c.x - half + 2, c.y - half + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
        ctx.restore();
      }
    }
  }

  function drawWallBlock25D(ctx, tile, cx, cy, projectPoint) {
    if (typeof projectPoint !== "function") return;
    const half = TILE_SIZE * 0.5;
    const pTop = projectPoint(cx, cy, 22);
    const pBot = projectPoint(cx, cy, 0);
    const sc = pTop.scale || 1;
    const s = TILE_SIZE * sc;
    ctx.save();
    // Face avant
    ctx.fillStyle = tile.type === "bedrock" ? "#100d18" : "#241d32";
    ctx.fillRect(pBot.x - s * 0.5, pTop.y, s + 0.5, Math.max(4, pBot.y - pTop.y + s * 0.35));
    // Dessus du bloc
    ctx.translate(pTop.x, pTop.y);
    ctx.scale(sc, sc);
    drawSolidBlock(ctx, tile, 0, 0, 0);
    ctx.restore();
  }

  function renderMinimapCanvas(canvas, state, env) {
    if (!canvas || !state || !state.grid) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#090712";
    ctx.fillRect(0, 0, w, h);

    const cell = Math.min(w, h) / GRID_SIZE;
    const ox = (w - cell * GRID_SIZE) * 0.5;
    const oy = (h - cell * GRID_SIZE) * 0.5;

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = state.grid[gy * GRID_SIZE + gx];
        if (!t) continue;
        let col = "#2a223b";
        if (t.type === "bedrock") col = "#0e0c18";
        else if (t.type === "sanctuary") col = "#4c1d95";
        else if (t.type === "portal") col = "#e879f9";
        else if (t.type === "floor") {
          if (t.room && DF.data) {
            const r = DF.data.getRoomById(t.room);
            col = r ? r.color : "#3b3556";
          } else {
            col = "#362f4d";
          }
        } else if (t.type === "filon_or") col = "#fbbf24";
        else if (t.type === "filon_fer") col = "#94a3b8";
        else if (t.type === "cristal_mana") col = "#a855f7";
        else if (t.type === "bois_racines") col = "#92400e";
        else if (t.type === "source_eau") col = "#f472b6";
        else if (t.type === "roche") col = "#475569";

        ctx.fillStyle = col;
        ctx.fillRect(ox + gx * cell, oy + gy * cell, cell - 0.5, cell - 0.5);

        if (t.markedDig) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = Math.max(1, cell * 0.14);
          ctx.strokeRect(ox + gx * cell + 0.5, oy + gy * cell + 0.5, cell - 1, cell - 1);
        }
      }
    }

    // Êtres du folklore sur la carte
    for (const cr of state.creatures || []) {
      const p = worldToTile(cr.x, cr.y);
      const px = ox + (p.gx + 0.5) * cell;
      const py = oy + (p.gy + 0.5) * cell;
      ctx.fillStyle = "#7cf5c4";
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.2, cell * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }

    // Alien
    if (env && env.alien) {
      const ap = worldToTile(env.alien.x, env.alien.y);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + (ap.gx + 0.5) * cell, oy + (ap.gy + 0.5) * cell, Math.max(3.2, cell * 0.36), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    return { ox, oy, cell };
  }

  DF.grid = {
    GRID_SIZE,
    HALF_GRID,
    TILE_SIZE,
    WORLD_HALF,
    worldToTile,
    tileToWorldCenter,
    tileKey,
    inBounds,
    getTile,
    isWalkableTile,
    isSolidTile,
    isDiggableTile,
    isAdjacentToOpen,
    findAdjacentOpenTile,
    createInitialState,
    recomputeRoomCounts,
    getPopCapacity,
    toggleDigMark,
    spawnRubble,
    damageTile,
    canAffordRoom,
    paintRoomTile,
    demolishRoomTile,
    resolveTerrainConstraint,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawDungeonFloors,
    drawDungeonWallsAndOverlay,
    drawWallBlock25D,
    getVisibleTileBounds,
    renderMinimapCanvas,
  };
})();
