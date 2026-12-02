// Grille souterraine (41x41) — Thème « La mine » (Les robots mineurs × 3 Choix)
// Contraste net blocs solides à creuser vs dalles constructibles + couplage léger avec les 4 variables du royaume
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

        // Plateforme centrale d'atterrissage (5x5 autour du vaisseau en 0,0)
        if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "sanctuary", 0, 0, "", 0, 0);
          continue;
        }

        // Galerie vers le Puits de Surface au sud (0, +3 à +6)
        if (dx === 0 && dy >= 3 && dy <= 4) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "floor", 0, 0, "", 0, 0);
          continue;
        }
        if (Math.abs(dx) <= 1 && dy >= 5 && dy <= 7) {
          const isCenter = dx === 0 && dy === 6;
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, isCenter ? "portal" : "floor", 0, 0, "", 0, 0);
          continue;
        }

        // Deux galeries latérales constructibles dès le départ
        if (dy === 0 && (dx === -3 || dx === -4 || dx === 3 || dx === 4)) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "floor", 0, 0, "", 0, 0);
          continue;
        }

        const cluster = hash2D(Math.floor(gx / 2), Math.floor(gy / 2), seed + 17);
        const fine = hash2D(gx, gy, seed + 93);

        // Poche garantie de filons proches (entre 3 et 7 cases du centre)
        if (dist >= 3.2 && dist <= 7.2) {
          if (dx <= -3 && dy <= -1 && fine < 0.44) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_or", 30, 30, "df_pepite_or", 2, 18);
            continue;
          }
          if (dx >= 3 && dy <= -1 && fine < 0.45) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_fer", 30, 30, "df_minerai_fer", 2, 6);
            continue;
          }
          if (dx <= -3 && dy >= 2 && fine < 0.48) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "bois_racines", 22, 22, "df_racine", 2, 4);
            continue;
          }
          if (dx >= 3 && dy >= 2 && fine < 0.45) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "source_eau", 22, 22, "df_champignon", 2, 4);
            continue;
          }
          if (dy <= -4 && Math.abs(dx) <= 2 && fine < 0.46) {
            grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "cristal_mana", 34, 34, "df_eclat_mana", 2, 10);
            continue;
          }
        }

        if (cluster > 0.84 && fine > 0.35) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_or", 34, 34, "df_pepite_or", 2, 20);
        } else if (cluster > 0.70 && fine > 0.38) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "filon_fer", 32, 32, "df_minerai_fer", 2, 6);
        } else if (cluster > 0.56 && fine > 0.44) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "cristal_mana", 38, 38, "df_eclat_mana", 2, 10);
        } else if (cluster > 0.40 && fine > 0.42) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "bois_racines", 24, 24, "df_racine", 2, 4);
        } else if (cluster > 0.28 && fine > 0.50) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "source_eau", 24, 24, "df_champignon", 2, 5);
        } else if (fine > 0.72) {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "roche", 36, 36, "df_pierre", 2, 3);
        } else {
          grid[gy * GRID_SIZE + gx] = makeTile(gx, gy, "terre", 18, 18, "df_pierre", 1, 2);
        }
      }
    }
    return grid;
  }

  function createInitialState(seed = 202641) {
    const stock = {
      df_pierre: 14,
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
      digQueue: [],
      roomCounts: {},
      roomStats: {},
      stock,
      discoveredIds: new Set(Object.keys(stock)),
      autoRecipes,
      creatures: [],
      unlockedBeings: new Set(["df_etre_kobold", "df_etre_domovoi"]),
      nextCreatureSeq: 1,
      toolMode: "dig", // "dig" | "room" | "move"
      selectedRoomId: "antre",
      inspectedTarget: null,
      particles: [],
      popups: [],
      digCount: 0,
      conversionCount: 0,
      summonTimer: 3.2,
      passiveTimer: 0,
      lastSaveAt: 0,
      hoverTile: null,

      // Couplage 3 Choix (L'Extérieur) <-> La mine
      kingdom: { peuple: 50, tresor: 50, armee: 50, savoir: 50 },
      cardTurn: 1,
      cardsAnswered: 0,
      digsSinceLastCard: 0,
      nextCardDigThreshold: 2,
      cardIdleTimer: 0,
      pendingCardPop: false,
      pendingCardCount: 0,
      pendingCard: null,
      cardOpen: false,
      buildMenuOpen: false,
      cardAskedIds: [],
      cardUnlockedIds: [],
      cardBlockedIds: [],
      cardPriorityQueue: [],
      activeCard: null,
      activeAdvisorIdx: -1,
      actorShuffleBag: [],
      summonCycleIdx: 0,
    };
  }

  function getKingdomModifiers(state) {
    const k = (state && state.kingdom) || { peuple: 50, tresor: 50, armee: 50, savoir: 50 };
    const peuple = Number.isFinite(Number(k.peuple)) ? Number(k.peuple) : 50;
    const tresor = Number.isFinite(Number(k.tresor)) ? Number(k.tresor) : 50;
    const armee = Number.isFinite(Number(k.armee)) ? Number(k.armee) : 50;
    const savoir = Number.isFinite(Number(k.savoir)) ? Number(k.savoir) : 50;
    return {
      digSpeedMult: clamp(0.84 + (armee - 50) * 0.004, 0.72, 1.24),
      workSpeedMult: clamp(0.84 + (savoir - 50) * 0.004, 0.72, 1.24),
      goldYieldMult: clamp(0.85 + (tresor - 50) * 0.005, 0.72, 1.28),
      roomCostMult: tresor >= 62 ? 0.9 : (tresor <= 30 ? 1.1 : 1.0),
      summonIntervalSec: clamp(10.5 - (peuple - 50) * 0.06, 6.5, 14.5),
      bonusLootChance: clamp((savoir - 50) * 0.004, 0, 0.18),
      moraleOffset: Math.round((peuple - 50) * 0.16),
    };
  }

  function applyMineKingdomNudge(state, deltas) {
    if (!state || !deltas || typeof deltas !== "object") return;
    if (!state.kingdom || typeof state.kingdom !== "object") {
      state.kingdom = { peuple: 50, tresor: 50, armee: 50, savoir: 50 };
    }
    for (const key of ["peuple", "tresor", "armee", "savoir"]) {
      const d = Number(deltas[key] || 0);
      if (!d) continue;
      const cur = Number(state.kingdom[key] !== undefined ? state.kingdom[key] : 50);
      const next = clamp(cur + d, 12, 88);
      state.kingdom[key] = Math.round(next * 10) / 10;
    }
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
    return 6 + antreTiles * 2 + sanctTiles;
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
      if (Math.random() < 0.35) spawnRubble(state, c.x, c.y, "#cbd5e1", 3);
      return { dug: false };
    }

    const mods = getKingdomModifiers(state);
    const oldType = tile.type;
    const lootId = tile.lootId;
    const bonusQty = Math.random() < mods.bonusLootChance ? 1 : 0;
    const lootQty = (tile.lootQty || 1) + bonusQty;
    const goldGain = Math.round((tile.goldLoot || 0) * mods.goldYieldMult);

    tile.type = "floor";
    tile.hp = 0;
    tile.maxHp = 0;
    tile.markedDig = false;
    const qIdx = state.digQueue.indexOf(tileKey(gx, gy));
    if (qIdx >= 0) state.digQueue.splice(qIdx, 1);

    state.digCount += 1;
    state.digsSinceLastCard = (state.digsSinceLastCard || 0) + 1;

    // Influence légère du creusement sur les 4 variables générales du royaume
    if (oldType === "filon_or") applyMineKingdomNudge(state, { tresor: 1.2 });
    else if (oldType === "cristal_mana") applyMineKingdomNudge(state, { savoir: 1.2 });
    else if (oldType === "filon_fer") applyMineKingdomNudge(state, { armee: 1.0 });
    else if (oldType === "bois_racines" || oldType === "source_eau") applyMineKingdomNudge(state, { peuple: 0.8 });
    else if (state.digCount % 4 === 0) applyMineKingdomNudge(state, { tresor: 0.6, peuple: -0.4 });

    // Déclencher régulièrement une carte 3 Choix pendant qu'on creuse (2 au premier pop, puis 3)
    const threshold = Math.max(2, Number(state.nextCardDigThreshold || 3));
    if (!state.cardOpen && state.digsSinceLastCard >= threshold) {
      state.pendingCardPop = true;
    }

    if (goldGain > 0) {
      state.gold += goldGain;
      state.totalGoldEarned += goldGain;
    }
    if (lootId) {
      state.stock[lootId] = (state.stock[lootId] || 0) + lootQty;
      state.discoveredIds.add(lootId);
    }

    const elDef = DF.data && lootId ? DF.data.getElementById(lootId) : null;
    const popCol = oldType === "filon_or" ? "#fde047" : (oldType === "cristal_mana" ? "#38bdf8" : "#cbd5e1");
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

  function getRoomEffectiveGoldCost(state, roomDef) {
    const mods = getKingdomModifiers(state);
    return Math.max(5, Math.round((roomDef.costGold || 0) * mods.roomCostMult));
  }

  function canAffordRoom(state, roomDef) {
    if (!roomDef) return { ok: false, reason: "Pièce inconnue." };
    const goldCost = getRoomEffectiveGoldCost(state, roomDef);
    if (state.gold < goldCost) {
      return { ok: false, reason: `Il faut ${goldCost} 🪙.` };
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

    const goldCost = getRoomEffectiveGoldCost(state, roomDef);
    state.gold -= goldCost;
    for (const [eid, qty] of Object.entries(roomDef.costItems || {})) {
      state.stock[eid] = Math.max(0, (state.stock[eid] || 0) - qty);
    }

    tile.room = roomId;
    recomputeRoomCounts(state);
    if (!state.roomStats[roomId]) state.roomStats[roomId] = { conversions: 0 };

    if (roomDef.kingdomImpact) {
      applyMineKingdomNudge(state, roomDef.kingdomImpact);
    }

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
    if (!t) return "#11141c";
    if (t.room && DF.data) {
      const r = DF.data.getRoomById(t.room);
      if (r) return r.floorColor;
    }
    if (isWalkableTile(t)) return t.type === "sanctuary" ? "#626975" : "#878073";
    if (t.type === "filon_or") return "#3c2e19";
    if (t.type === "cristal_mana") return "#1d2d4a";
    return "#1c1f29";
  }

  function generateChunk(cx, cy) {
    return { cx, cy, deco: [], colliders: [], pickups: [] };
  }

  function drawChunk(ctx, ch, env) {
    const CS = (env && env.CHUNK_SIZE) || 512;
    ctx.fillStyle = "#10131c";
    ctx.fillRect(ch.cx * CS, ch.cy * CS, CS + 1, CS + 1);
  }

  function drawRoomTileDecor(ctx, tile, cx, cy, timeSec, roomDef) {
    if (DF.sprites && typeof DF.sprites.drawRoomSpriteAnimated === "function") {
      DF.sprites.drawRoomSpriteAnimated(ctx, roomDef, tile, cx, cy, timeSec, TILE_SIZE);
      return;
    }
    const half = TILE_SIZE * 0.5;
    ctx.fillStyle = roomDef.floorColor;
    ctx.fillRect(cx - half + 1, cy - half + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeStyle = roomDef.trimColor;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - half + 2, cy - half + 2, TILE_SIZE - 4, TILE_SIZE - 4);
  }

  function drawSolidBlock(ctx, tile, cx, cy, timeSec, state) {
    const half = TILE_SIZE * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;
    const cliffH = 9;

    // Palette sombre et rocheuse bien contrastée avec les sols clairs
    let cliffCol = "#131620";
    let topCol = "#262b38";
    let rimCol = "#414a60";
    let fleckCol = null;
    if (tile.type === "bedrock") {
      cliffCol = "#090b10";
      topCol = "#131722";
      rimCol = "#232a3d";
    } else if (tile.type === "roche") {
      cliffCol = "#1b202b";
      topCol = "#2f3747";
      rimCol = "#525e78";
    } else if (tile.type === "filon_or") {
      cliffCol = "#261d12";
      topCol = "#3d2f1c";
      rimCol = "#b45309";
      fleckCol = "#fbbf24";
    } else if (tile.type === "filon_fer") {
      cliffCol = "#171d28";
      topCol = "#2b3547";
      rimCol = "#64748b";
      fleckCol = "#e2e8f0";
    } else if (tile.type === "cristal_mana") {
      cliffCol = "#142038";
      topCol = "#1e3257";
      rimCol = "#38bdf8";
      fleckCol = "#67e8f9";
    } else if (tile.type === "bois_racines") {
      cliffCol = "#241812";
      topCol = "#38251a";
      rimCol = "#92400e";
      fleckCol = "#d97706";
    } else if (tile.type === "source_eau") {
      cliffCol = "#132930";
      topCol = "#1b3d47";
      rimCol = "#2dd4bf";
      fleckCol = "#f472b6";
    }

    // Falaise avant (illusion de bloc surélevé)
    ctx.fillStyle = cliffCol;
    ctx.fillRect(x0, y0, TILE_SIZE + 0.6, TILE_SIZE + 0.6);

    // Plateau supérieur rocheux
    ctx.fillStyle = topCol;
    ctx.fillRect(x0 + 1.5, y0 + 1.5, TILE_SIZE - 3, TILE_SIZE - cliffH);

    // Arête supérieure claire pour détacher nettement le bloc
    ctx.fillStyle = rimCol;
    ctx.fillRect(x0 + 2, y0 + 2, TILE_SIZE - 4, 2.5);

    // Texture rocheuse discrète
    const h = hash2D(tile.gx, tile.gy, 777);
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(x0 + 6 + h * 18, y0 + 10, 10, 4);
    ctx.fillRect(x0 + 22 - h * 10, y0 + 24, 12, 4);

    // Veines de minerai / ressources
    if (fleckCol) {
      const shimmer = 0.72 + 0.28 * Math.sin(timeSec * 3.4 + tile.gx * 1.7 + tile.gy);
      ctx.save();
      ctx.globalAlpha = shimmer;
      if (tile.type === "bois_racines") {
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 14); ctx.quadraticCurveTo(cx, cy - 4, cx + 15, cy + 6);
        ctx.moveTo(cx + 12, cy - 16); ctx.quadraticCurveTo(cx - 2, cy - 4, cx - 12, cy + 8);
        ctx.stroke();
      } else if (tile.type === "cristal_mana") {
        ctx.fillStyle = fleckCol;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 16); ctx.lineTo(cx - 2, cy - 4); ctx.lineTo(cx - 12, cy - 4); ctx.closePath();
        ctx.moveTo(cx + 8, cy - 12); ctx.lineTo(cx + 14, cy + 2); ctx.lineTo(cx + 3, cy + 2); ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = fleckCol;
        ctx.beginPath();
        ctx.arc(cx - 10, cy - 10, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 9, cy - 1, 5.2, 0, Math.PI * 2);
        ctx.arc(cx - 2, cy + 4, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Fissures si entamé
    if (tile.maxHp > 0 && tile.hp < tile.maxHp) {
      const ratio = 1 - Math.max(0, tile.hp) / tile.maxHp;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 13 * ratio, cy - 12 * ratio);
      ctx.lineTo(cx + 3, cy - 2);
      ctx.lineTo(cx + 14 * ratio, cy - 10 * ratio);
      ctx.stroke();
    }

    // Surlignage doux en mode Creuser si le mur touche une galerie ouverte
    const digMode = state && state.toolMode === "dig";
    if (digMode && !tile.markedDig && tile.type !== "bedrock" && isAdjacentToOpen(state, tile.gx, tile.gy)) {
      ctx.strokeStyle = "rgba(251, 191, 36, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 + 3, y0 + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    }
    if (state && state.toolMode === "room") {
      ctx.fillStyle = "rgba(9, 12, 18, 0.30)";
      ctx.fillRect(x0, y0, TILE_SIZE, TILE_SIZE);
    }

    // Marquage « À creuser » ultra lisible (bande de chantier jaune/noir)
    if (tile.markedDig) {
      const pulse = 0.62 + 0.38 * Math.sin(timeSec * 5.2 + tile.gx + tile.gy);
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${(pulse * 0.26).toFixed(2)})`;
      ctx.fillRect(x0 + 3, y0 + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -timeSec * 16;
      ctx.strokeRect(x0 + 4, y0 + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.setLineDash([]);

      // Réticule pioche-laser
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⛏️", cx, cy - 1.5);
      ctx.restore();
    }
  }

  const PEBBLE_VARIANTS = 6;
  let pebbleFloorCache = null;
  let pebbleSanctuaryCache = null;

  function buildPebbleTileCanvas(seedIdx, isSanctuary) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = TILE_SIZE;
    c.height = TILE_SIZE;
    const g = c.getContext("2d");
    if (!g) return null;

    // Lit de gravier / terre battue entre les cailloux
    g.fillStyle = isSanctuary ? "#404650" : "#524c43";
    g.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

    const palette = isSanctuary
      ? ["#6a7280", "#7a8291", "#5e6673", "#858d9c", "#6f7785", "#767e8c"]
      : ["#8e8679", "#a1988a", "#7b7469", "#aba294", "#867f73", "#978f82"];

    const rng = (n) => hash2D(seedIdx * 31 + n, isSanctuary ? 911 : 313, 202641);

    // Petits grains de gravier en fond
    for (let i = 0; i < 16; i++) {
      const gx = rng(i * 3 + 1) * TILE_SIZE;
      const gy = rng(i * 3 + 2) * TILE_SIZE;
      const gr = 1.0 + rng(i * 3 + 3) * 1.6;
      g.fillStyle = i % 2 === 0 ? "rgba(255, 250, 240, 0.14)" : "rgba(12, 14, 18, 0.24)";
      g.beginPath();
      g.arc(gx, gy, gr, 0, Math.PI * 2);
      g.fill();
    }

    // Grille irrégulière 4x4 de cailloux arrondis bien répartis
    const cols = 4;
    const rows = 4;
    const cellW = TILE_SIZE / cols;
    const cellH = TILE_SIZE / rows;
    let idx = 100;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        idx += 7;
        const jx = (rng(idx) - 0.5) * cellW * 0.48;
        const jy = (rng(idx + 1) - 0.5) * cellH * 0.48;
        const px = (col + 0.5) * cellW + jx;
        const py = (r + 0.5) * cellH + jy;
        const rx = 4.2 + rng(idx + 2) * 3.1;
        const ry = 3.0 + rng(idx + 3) * 2.4;
        const rot = (rng(idx + 4) - 0.5) * Math.PI;
        const fillCol = palette[Math.floor(rng(idx + 5) * palette.length) % palette.length];

        // Ombre portée du caillou
        g.save();
        g.translate(px + 0.9, py + 1.2);
        g.rotate(rot);
        g.fillStyle = "rgba(10, 12, 16, 0.38)";
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Corps du caillou
        g.save();
        g.translate(px, py);
        g.rotate(rot);
        g.fillStyle = fillCol;
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();

        // Contour minéral subtil
        g.strokeStyle = "rgba(20, 18, 15, 0.36)";
        g.lineWidth = 0.85;
        g.stroke();

        // Reflet clair en haut-gauche pour le relief
        g.fillStyle = "rgba(255, 252, 245, 0.22)";
        g.beginPath();
        g.ellipse(-rx * 0.25, -ry * 0.26, rx * 0.46, ry * 0.34, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }

    return c;
  }

  function getPebbleTileCanvas(gx, gy, isSanctuary) {
    if (typeof document === "undefined") return null;
    if (!pebbleFloorCache) {
      pebbleFloorCache = [];
      for (let i = 0; i < PEBBLE_VARIANTS; i++) pebbleFloorCache.push(buildPebbleTileCanvas(i, false));
    }
    if (!pebbleSanctuaryCache) {
      pebbleSanctuaryCache = [];
      for (let i = 0; i < PEBBLE_VARIANTS; i++) pebbleSanctuaryCache.push(buildPebbleTileCanvas(i, true));
    }
    const pool = isSanctuary ? pebbleSanctuaryCache : pebbleFloorCache;
    const v = Math.floor(hash2D(gx, gy, 404) * pool.length) % pool.length;
    return pool[v] || null;
  }

  function drawFloorAndPortal(ctx, tile, cx, cy, timeSec, state) {
    const half = TILE_SIZE * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;
    const isSanctuary = tile.type === "sanctuary";

    // Sol en cailloux (sprites pré-rendus par variante pour rester fluide à 60 FPS)
    const pebbleCanvas = getPebbleTileCanvas(tile.gx, tile.gy, isSanctuary);
    if (pebbleCanvas) {
      ctx.drawImage(pebbleCanvas, x0, y0, TILE_SIZE + 0.6, TILE_SIZE + 0.6);
    } else {
      ctx.fillStyle = isSanctuary ? "#626975" : "#878073";
      ctx.fillRect(x0, y0, TILE_SIZE + 0.6, TILE_SIZE + 0.6);
    }

    // Ombre portée du mur situé juste au nord (renforce le creusement en contrebas)
    const northTile = state ? getTile(state, tile.gx, tile.gy - 1) : null;
    if (northTile && isSolidTile(northTile)) {
      const shGrad = ctx.createLinearGradient(0, y0, 0, y0 + 13);
      shGrad.addColorStop(0, "rgba(6, 8, 14, 0.52)");
      shGrad.addColorStop(1, "rgba(6, 8, 14, 0)");
      ctx.fillStyle = shGrad;
      ctx.fillRect(x0, y0, TILE_SIZE, 13);
    }

    // Sanctuaire : motif plateforme d'atterrissage
    if (tile.type === "sanctuary" && tile.gx === HALF_GRID && tile.gy === HALF_GRID) {
      ctx.save();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // En mode Construire une pièce : crochets blueprint bien visibles sur toutes les cases constructibles !
    if (state && state.toolMode === "room" && tile.type === "floor" && !tile.room) {
      const pulse = 0.55 + 0.4 * Math.sin(timeSec * 4.5 + tile.gx * 0.5 + tile.gy * 0.5);
      const col = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      ctx.fillRect(x0 + 4, y0 + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      const b = 9;
      const l = x0 + 5, r = x0 + TILE_SIZE - 5, t = y0 + 5, bt = y0 + TILE_SIZE - 5;
      ctx.beginPath();
      ctx.moveTo(l, t + b); ctx.lineTo(l, t); ctx.lineTo(l + b, t);
      ctx.moveTo(r - b, t); ctx.lineTo(r, t); ctx.lineTo(r, t + b);
      ctx.moveTo(l, bt - b); ctx.lineTo(l, bt); ctx.lineTo(l + b, bt);
      ctx.moveTo(r - b, bt); ctx.lineTo(r, bt); ctx.lineTo(r, bt - b);
      ctx.stroke();
      ctx.restore();
    }

    if (tile.type === "portal") {
      // Puits de Surface / Ascenseur industriel d'arrivée des mineurs & acteurs
      const glow = 0.7 + 0.3 * Math.sin(timeSec * 3.0);
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      grad.addColorStop(0, `rgba(251, 191, 36, ${(0.88 * glow).toFixed(2)})`);
      grad.addColorStop(0.55, "rgba(56, 189, 248, 0.42)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();

      if (DF.sprites && typeof DF.sprites.drawGear === "function") {
        DF.sprites.drawGear(ctx, cx, cy, 20, 10, timeSec * 1.1, "#f59e0b", "#0f172a");
      } else {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, cy, 5 + Math.sin(timeSec * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fef3c7";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeText("⚙️ PUITS DE SURFACE", cx, cy + 29);
      ctx.fillText("⚙️ PUITS DE SURFACE", cx, cy + 29);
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
          drawFloorAndPortal(ctx, tile, c.x, c.y, timeSec, state);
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
          drawSolidBlock(ctx, tile, c.x, c.y, timeSec, state);
        }
      }
    }

    // Aperçu au survol
    if (state.hoverTile && !state.cardOpen && !state.buildMenuOpen) {
      const ht = getTile(state, state.hoverTile.gx, state.hoverTile.gy);
      if (ht) {
        const c = tileToWorldCenter(ht.gx, ht.gy);
        const half = TILE_SIZE * 0.5;
        ctx.save();
        if (state.toolMode === "dig" && isDiggableTile(ht)) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2.8;
          ctx.strokeRect(c.x - half + 2, c.y - half + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (state.toolMode === "room" && ht.type === "floor") {
          const rDef = DF.data ? DF.data.getRoomById(state.selectedRoomId) : null;
          const afford = rDef ? canAffordRoom(state, rDef).ok : false;
          ctx.strokeStyle = afford ? "#4ade80" : "#f87171";
          ctx.lineWidth = 2.8;
          ctx.strokeRect(c.x - half + 2, c.y - half + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          if (rDef && DF.sprites) {
            ctx.globalAlpha = 0.55;
            DF.sprites.drawRoomSpriteAnimated(ctx, rDef, ht, c.x, c.y, timeSec, TILE_SIZE);
          }
        }
        ctx.restore();
      }
    }
  }

  function drawWallBlock25D(ctx, tile, cx, cy, projectPoint, state) {
    if (typeof projectPoint !== "function") return;
    const pTop = projectPoint(cx, cy, 24);
    const pBot = projectPoint(cx, cy, 0);
    const sc = pTop.scale || 1;
    const s = TILE_SIZE * sc;
    ctx.save();
    ctx.fillStyle = tile.type === "bedrock" ? "#090b10" : "#181c26";
    ctx.fillRect(pBot.x - s * 0.5, pTop.y, s + 0.5, Math.max(4, pBot.y - pTop.y + s * 0.35));
    ctx.translate(pTop.x, pTop.y);
    ctx.scale(sc, sc);
    drawSolidBlock(ctx, tile, 0, 0, 0, state);
    ctx.restore();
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
    getKingdomModifiers,
    applyMineKingdomNudge,
    getRoomEffectiveGoldCost,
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
  };
})();
