// Grille tactique 20x20, génération procédurale, couverts XCOM, ligne de vue, pathfinding et brouillard de guerre
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const D = JT.data;

  const MAP_SIZE = 20;
  const BASE_TILE_SIZE = 56; // 20 * 56 = 1120x1120 px monde (scrollable)
  const DIRS_4 = [
    { dx: 0, dy: -1, side: "n", opp: "s" },
    { dx: 0, dy: 1,  side: "s", opp: "n" },
    { dx: 1, dy: 0,  side: "e", opp: "w" },
    { dx: -1, dy: 0, side: "w", opp: "e" },
  ];
  const DIRS_8 = [
    { dx: 0, dy: -1, cost: 1.0 },
    { dx: 0, dy: 1,  cost: 1.0 },
    { dx: 1, dy: 0,  cost: 1.0 },
    { dx: -1, dy: 0, cost: 1.0 },
    { dx: 1, dy: -1, cost: 1.4 },
    { dx: -1, dy: -1, cost: 1.4 },
    { dx: 1, dy: 1,  cost: 1.4 },
    { dx: -1, dy: 1, cost: 1.4 },
  ];

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function inBounds(gx, gy) {
    return gx >= 0 && gx < MAP_SIZE && gy >= 0 && gy < MAP_SIZE;
  }

  function tileIdx(gx, gy) {
    return gy * MAP_SIZE + gx;
  }

  function tileKey(gx, gy) {
    return `${gx},${gy}`;
  }

  function getTile(map, gx, gy) {
    if (!map || !inBounds(gx, gy)) return null;
    return map.tiles[tileIdx(gx, gy)] || null;
  }

  function chebyshevDist(x0, y0, x1, y1) {
    return Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  }

  function manhattanDist(x0, y0, x1, y1) {
    return Math.abs(x1 - x0) + Math.abs(y1 - y0);
  }

  function euclidDist(x0, y0, x1, y1) {
    return Math.hypot(x1 - x0, y1 - y0);
  }

  function isBlockingTerrain(type, flying) {
    if (type === "full_cover" || type === "half_cover") return true;
    if (type === "water") return !flying;
    return false;
  }

  function getUnitAt(units, gx, gy, ignoreUid) {
    if (!Array.isArray(units)) return null;
    for (const u of units) {
      if (!u.alive || u.uid === ignoreUid) continue;
      if (u.gx === gx && u.gy === gy) return u;
    }
    return null;
  }

  function isPassable(map, gx, gy, flying, units, ignoreUid) {
    const t = getTile(map, gx, gy);
    if (!t) return false;
    if (t.type === "full_cover" || t.type === "half_cover") return false;
    if (t.type === "water" && !flying) return false;
    if (units && getUnitAt(units, gx, gy, ignoreUid)) return false;
    return true;
  }

  // Génération procédurale d'une carte tactique 20x20 équilibrée et lisible
  function generateMap(seed, battleIndex) {
    const rng = mulberry32((seed || 202667) + (battleIndex || 0) * 7919);
    const region = D.REGIONS[(battleIndex || 0) % D.REGIONS.length];
    const tiles = [];

    for (let gy = 0; gy < MAP_SIZE; gy++) {
      for (let gx = 0; gx < MAP_SIZE; gx++) {
        tiles.push({
          gx,
          gy,
          type: "plain", // plain | high | forest | water | half_cover | full_cover | hazard
          elevation: 0,
          variant: Math.floor(rng() * 4),
          poiId: null,
        });
      }
    }

    // 1. Plateaux surélevés (XCOM high ground : +15% précision)
    const plateauCount = 3 + Math.floor(rng() * 3);
    for (let p = 0; p < plateauCount; p++) {
      const cx = 4 + Math.floor(rng() * 12);
      const cy = 2 + Math.floor(rng() * 16);
      const rw = 1 + Math.floor(rng() * 2);
      const rh = 1 + Math.floor(rng() * 2);
      for (let dy = -rh; dy <= rh; dy++) {
        for (let dx = -rw; dx <= rw; dx++) {
          const t = getTile({ tiles }, cx + dx, cy + dy);
          if (t && t.gx >= 3 && t.gx <= 16) {
            t.type = "high";
            t.elevation = 1;
          }
        }
      }
    }

    // 2. Cours d'eau / bassins de lave ou lagune (contournables ou survolables)
    if (rng() < 0.88) {
      const riverX = 8 + Math.floor(rng() * 4);
      const bridgeY1 = 4 + Math.floor(rng() * 4);
      const bridgeY2 = 12 + Math.floor(rng() * 4);
      for (let gy = 1; gy < MAP_SIZE - 1; gy++) {
        if (Math.abs(gy - bridgeY1) <= 1 || Math.abs(gy - bridgeY2) <= 1) continue;
        const offset = Math.round(Math.sin(gy * 0.45 + rng() * 0.5));
        const wx = Math.max(5, Math.min(14, riverX + offset));
        const t = getTile({ tiles }, wx, gy);
        if (t && t.elevation === 0 && rng() < 0.72) {
          t.type = "water";
        }
      }
    }

    // 3. Couverts XCOM (demi-couvert murets/cristaux, couvert total piliers/rochers, fourrés)
    for (let gy = 0; gy < MAP_SIZE; gy++) {
      for (let gx = 3; gx <= 16; gx++) {
        const t = getTile({ tiles }, gx, gy);
        if (!t || t.type === "water") continue;
        const r = rng();
        if (r < 0.065) {
          t.type = "full_cover";
          t.elevation = 0;
        } else if (r < 0.165) {
          t.type = "half_cover";
        } else if (r < 0.255 && t.elevation === 0) {
          t.type = "forest";
        } else if (r < 0.285 && t.elevation === 0 && gx >= 5 && gx <= 14) {
          t.type = "hazard";
        }
      }
    }

    // Dégager les zones de déploiement alliées (cols 0..2) et ennemies (cols 17..19)
    for (let gy = 0; gy < MAP_SIZE; gy++) {
      for (const gx of [0, 1, 2, 17, 18, 19]) {
        const t = getTile({ tiles }, gx, gy);
        if (!t) continue;
        if (t.type === "water" || t.type === "full_cover" || t.type === "hazard") {
          t.type = "plain";
          t.elevation = 0;
        }
      }
      // Ajouter quelques demi-couverts tactiques en colonne 3 et 16
      if (gy % 4 === 2) {
        const tL = getTile({ tiles }, 3, gy);
        const tR = getTile({ tiles }, 16, gy);
        if (tL && tL.type === "plain") tL.type = "half_cover";
        if (tR && tR.type === "plain") tR.type = "half_cover";
      }
    }

    // 4. Garantir la connectivité au sol entre (1, 10) et (18, 10) via BFS
    const mapObj = {
      size: MAP_SIZE,
      tileSize: BASE_TILE_SIZE,
      region,
      tiles,
      pois: [],
      visible: new Uint8Array(MAP_SIZE * MAP_SIZE),
      explored: new Uint8Array(MAP_SIZE * MAP_SIZE),
    };
    ensureConnectivity(mapObj, 1, 10, 18, 10);

    // 5. Placer 5 Points d'Intérêt HoMM sur la carte
    const poiSlots = [
      { gx: 9 + Math.floor(rng() * 2), gy: 9 + Math.floor(rng() * 2), type: "crystal_mine" },
      { gx: 8 + Math.floor(rng() * 4), gy: 3 + Math.floor(rng() * 3), type: "morale_shrine" },
      { gx: 8 + Math.floor(rng() * 4), gy: 14 + Math.floor(rng() * 3), type: "mana_spring" },
      { gx: 5 + Math.floor(rng() * 3), gy: 5 + Math.floor(rng() * 10), type: "luck_obelisk" },
      { gx: 12 + Math.floor(rng() * 3), gy: 5 + Math.floor(rng() * 10), type: "reinforce_camp" },
    ];
    for (let i = 0; i < poiSlots.length; i++) {
      const slot = poiSlots[i];
      const t = getTile(mapObj, slot.gx, slot.gy);
      if (!t) continue;
      if (t.type === "water" || t.type === "full_cover" || t.type === "half_cover" || t.type === "hazard") {
        t.type = "plain";
      }
      const def = D.POI_TYPES[slot.type];
      const poi = {
        id: `poi_${i}`,
        type: slot.type,
        name: def.name,
        icon: def.icon,
        color: def.color,
        desc: def.desc,
        gx: slot.gx,
        gy: slot.gy,
        owner: null, // null | "ally" | "enemy"
        usedOnce: false,
      };
      t.poiId = poi.id;
      mapObj.pois.push(poi);
    }

    return mapObj;
  }

  function ensureConnectivity(map, sx, sy, tx, ty) {
    const visited = new Set();
    const queue = [{ gx: sx, gy: sy }];
    visited.add(tileKey(sx, sy));
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.gx === tx && cur.gy === ty) return true;
      for (const d of DIRS_4) {
        const nx = cur.gx + d.dx;
        const ny = cur.gy + d.dy;
        const k = tileKey(nx, ny);
        if (!inBounds(nx, ny) || visited.has(k)) continue;
        if (!isPassable(map, nx, ny, false, null)) continue;
        visited.add(k);
        queue.push({ gx: nx, gy: ny });
      }
    }
    // Creuser un couloir sinueux sûr si la carte s'est retrouvée coupée
    let cx = sx;
    let cy = sy;
    while (cx !== tx || cy !== ty) {
      const t = getTile(map, cx, cy);
      if (t && (t.type === "water" || t.type === "full_cover" || t.type === "half_cover")) {
        t.type = "plain";
        t.elevation = 0;
      }
      if (cx < tx) cx++;
      else if (cx > tx) cx--;
      else if (cy < ty) cy++;
      else if (cy > ty) cy--;
    }
    return true;
  }

  // Couverts adjacents d'une tuile : { n, s, e, w } avec 0 (aucun), 1 (demi), 2 (total)
  function computeTileCover(map, gx, gy) {
    const out = { n: 0, s: 0, e: 0, w: 0 };
    const self = getTile(map, gx, gy);
    const forestBonus = self && self.type === "forest" ? 1 : 0;
    for (const d of DIRS_4) {
      const nb = getTile(map, gx + d.dx, gy + d.dy);
      let lv = forestBonus;
      if (nb) {
        if (nb.type === "full_cover") lv = Math.max(lv, 2);
        else if (nb.type === "half_cover") lv = Math.max(lv, 1);
      }
      out[d.side] = lv;
    }
    return out;
  }

  // Calcule le couvert directionnel effectif d'un défenseur face à un attaquant (règles XCOM)
  function getDirectionalCover(map, attackerX, attackerY, defenderX, defenderY) {
    const cover = computeTileCover(map, defenderX, defenderY);
    const maxAdjacent = Math.max(cover.n, cover.s, cover.e, cover.w);
    const dx = attackerX - defenderX;
    const dy = attackerY - defenderY;
    if (dx === 0 && dy === 0) {
      return { coverLevel: 0, flanked: false, cover };
    }
    // Direction cardinale principale d'où vient l'attaque
    let coverLevel = 0;
    if (Math.abs(dx) >= Math.abs(dy)) {
      coverLevel = dx > 0 ? cover.e : cover.w;
      if (Math.abs(dy) > 0 && Math.abs(dy) >= Math.abs(dx) * 0.5) {
        const secondary = dy > 0 ? cover.s : cover.n;
        coverLevel = Math.max(coverLevel, secondary);
      }
    } else {
      coverLevel = dy > 0 ? cover.s : cover.n;
      if (Math.abs(dx) > 0 && Math.abs(dx) >= Math.abs(dy) * 0.5) {
        const secondary = dx > 0 ? cover.e : cover.w;
        coverLevel = Math.max(coverLevel, secondary);
      }
    }
    // Flanquement XCOM : l'attaque contourne le couvert ou cible une unité à découvert
    const flanked = coverLevel === 0 && (maxAdjacent > 0 || chebyshevDist(attackerX, attackerY, defenderX, defenderY) <= 5);
    return { coverLevel, flanked, cover };
  }

  // Ligne de vue sur grille (Bresenham supercover simplifié)
  function hasLineOfSight(map, x0, y0, x1, y1, ignoreWalls) {
    if (ignoreWalls) return true;
    if (x0 === x1 && y0 === y1) return true;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = Math.round(x0 + (x1 - x0) * t);
      const sy = Math.round(y0 + (y1 - y0) * t);
      if ((sx === x0 && sy === y0) || (sx === x1 && sy === y1)) continue;
      const tile = getTile(map, sx, sy);
      if (tile && tile.type === "full_cover") return false;
    }
    return true;
  }

  // Pathfinding Dijkstra pour 1 PA (bleu) et 2 PA Sprint (jaune)
  function computeReachableTiles(state, unit) {
    const out = new Map();
    if (!state || !state.map || !unit || !unit.alive || unit.ap <= 0) return out;

    const baseRange = Math.max(2, unit.moveRange + (unit.buffSpeed ? 2 : 0) - (unit.slowTurns > 0 ? 2 : 0));
    const sprintRange = unit.ap >= 2 ? Math.round(baseRange * 1.75) : baseRange;

    const startKey = tileKey(unit.gx, unit.gy);
    const distMap = new Map();
    distMap.set(startKey, 0);
    const parentMap = new Map();
    const queue = [{ gx: unit.gx, gy: unit.gy, cost: 0 }];

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      const cKey = tileKey(cur.gx, cur.gy);
      if (cur.cost > (distMap.get(cKey) ?? Infinity) + 1e-6) continue;

      for (const d of DIRS_8) {
        const nx = cur.gx + d.dx;
        const ny = cur.gy + d.dy;
        if (!inBounds(nx, ny)) continue;
        const t = getTile(state.map, nx, ny);
        if (!t) continue;
        // Vol : traverse eau et demi-couverts, mais ne peut traverser full_cover que si adjacent? On permet de survoler full_cover et eau!
        if (!unit.flying && isBlockingTerrain(t.type, false)) continue;
        if (unit.flying && t.type === "full_cover") {
          // Un volant peut survoler full_cover mais pas y atterrir
        }
        // Pas de traversée diagonale entre 2 obstacles bloquants
        if (!unit.flying && d.dx !== 0 && d.dy !== 0) {
          const tA = getTile(state.map, cur.gx + d.dx, cur.gy);
          const tB = getTile(state.map, cur.gx, cur.gy + d.dy);
          if ((tA && isBlockingTerrain(tA.type, false)) && (tB && isBlockingTerrain(tB.type, false))) {
            continue;
          }
        }
        const occ = getUnitAt(state.units, nx, ny, unit.uid);
        if (occ && occ.faction !== unit.faction) continue; // Ennemi bloque le passage

        const terrainPenalty = !unit.flying && (t.type === "forest" || t.type === "hazard") ? 0.35 : 0;
        const nextCost = cur.cost + d.cost + terrainPenalty;
        if (nextCost > sprintRange + 0.05) continue;

        const nKey = tileKey(nx, ny);
        if (nextCost < (distMap.get(nKey) ?? Infinity) - 1e-6) {
          distMap.set(nKey, nextCost);
          parentMap.set(nKey, { gx: cur.gx, gy: cur.gy });
          queue.push({ gx: nx, gy: ny, cost: nextCost });
        }
      }
    }

    for (const [k, cost] of distMap.entries()) {
      if (k === startKey) continue;
      const [gxStr, gyStr] = k.split(",");
      const gx = Number(gxStr);
      const gy = Number(gyStr);
      if (!isPassable(state.map, gx, gy, unit.flying, state.units, unit.uid)) continue;
      const apCost = cost <= baseRange + 0.05 ? 1 : 2;
      if (apCost > unit.ap) continue;
      out.set(k, {
        gx,
        gy,
        cost,
        apCost,
        parent: parentMap.get(k) || { gx: unit.gx, gy: unit.gy },
      });
    }
    return out;
  }

  function reconstructPath(reachableMap, startGx, startGy, tx, ty) {
    const endKey = tileKey(tx, ty);
    if (!reachableMap || !reachableMap.has(endKey)) return [];
    const path = [];
    let cur = { gx: tx, gy: ty };
    let guard = 0;
    while (cur && !(cur.gx === startGx && cur.gy === startGy) && guard < 128) {
      path.push({ gx: cur.gx, gy: cur.gy });
      const info = reachableMap.get(tileKey(cur.gx, cur.gy));
      cur = info ? info.parent : null;
      guard++;
    }
    path.reverse();
    return path;
  }

  function updateFogOfWar(state) {
    const map = state.map;
    if (!map) return;
    map.visible.fill(0);

    const revealCircle = (cx, cy, radius) => {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const gx = cx + dx;
          const gy = cy + dy;
          if (!inBounds(gx, gy)) continue;
          if (dx * dx + dy * dy <= radius * radius + 1) {
            const idx = tileIdx(gx, gy);
            map.visible[idx] = 1;
            map.explored[idx] = 1;
          }
        }
      }
    };

    for (const u of state.units) {
      if (!u.alive || u.faction !== "ally") continue;
      revealCircle(u.gx, u.gy, u.flying ? 8 : 7);
    }
    for (const poi of map.pois) {
      if (poi.owner === "ally") {
        revealCircle(poi.gx, poi.gy, 4);
      }
    }
  }

  function createUnitFromRoster(rosterEntry, faction, gx, gy, battleScale) {
    const spec = D.TACTICAL_SPECS[rosterEntry.speciesId] || D.TACTICAL_LIST[0];
    const scale = faction === "enemy" ? (battleScale || 1.0) : 1.0;
    const count = Math.max(1, Math.round((rosterEntry.count || spec.baseStack) * (faction === "enemy" ? scale : 1)));
    const unitHp = Math.max(18, Math.round(spec.unitHp * (faction === "enemy" ? (0.9 + 0.12 * scale) : 1)));
    return {
      uid: rosterEntry.uid || `${faction}_${spec.id}_${Math.random().toString(36).slice(2, 7)}`,
      rosterId: rosterEntry.uid || null,
      speciesId: spec.id,
      name: spec.name,
      icon: spec.icon,
      type: spec.type,
      role: spec.role,
      flying: spec.flying,
      faction,
      gx,
      gy,
      renderX: gx,
      renderY: gy,
      facing: faction === "ally" ? 0 : Math.PI,
      count,
      initialCount: count,
      unitHp,
      topHp: unitHp,
      unitAtk: Math.round(spec.unitAtk * (faction === "enemy" ? (0.9 + 0.1 * scale) : 1)),
      unitDef: spec.unitDef,
      moveRange: spec.moveRange,
      basicRange: spec.basicRange,
      initiative: spec.initiative,
      alive: true,
      ap: 2,
      maxAp: 2,
      shieldHp: 0,
      defending: false,
      overwatch: false,
      waited: false,
      actedThisRound: false,
      retaliationsLeft: 1,
      moraleTriggered: false,
      buffPower: 0,
      buffSpeed: 0,
      buffDef: 0,
      buffTurns: 0,
      slowTurns: 0,
      cooldowns: {},
      abilities: spec.abilities.map((a) => Object.assign({}, a)),
      walkPhase: Math.random() * 6,
      hitFlash: 0,
      animTimer: 0,
    };
  }

  function createInitialCampaignState(seed) {
    const s = Number(seed) || 202667;
    const initialRoster = [
      { uid: "r_1", speciesId: "dp_grillorex",      count: 4 },
      { uid: "r_2", speciesId: "dp_splashodocus",   count: 4 },
      { uid: "r_3", speciesId: "dp_brocoraptor",    count: 6 },
      { uid: "r_4", speciesId: "dp_ptero_espresso", count: 5 },
    ];
    const state = {
      seed: s,
      battleIndex: 0,
      battlesWon: 0,
      gold: 220,
      crystals: 8,
      hero: {
        name: "Commandant Zorg",
        level: 1,
        xp: 0,
        nextXp: 100,
        attackBonus: 2,
        defenseBonus: 2,
        spellPower: 2,
        knowledge: 2,
        morale: 1,
        luck: 1,
        mana: 24,
        maxMana: 24,
      },
      roster: initialRoster,
      nextRosterSeq: 5,
      map: null,
      units: [],
      round: 1,
      turnQueue: [],
      waitQueue: [],
      activeUnitUid: null,
      heroSpellUsedThisRound: false,
      selectedActionId: "move", // "move" | "basic" | abilityId | "spell:<id>"
      selectedSpellId: null,
      reachable: new Map(),
      hoverTile: null,
      hoverPath: [],
      preview: null,
      phase: "player_input", // player_input | animating | enemy_think | victory | defeat
      moveAnim: null,
      vfx: { projectiles: [], beams: [], waves: [], attackFx: [], popups: [] },
      combatLog: [],
      modalOpen: null, // null | "citadel" | "grimoire" | "victory" | "defeat"
      camX: 0,
      camY: 0,
      targetCamX: 0,
      targetCamY: 0,
      zoom: 1.0,
      targetZoom: 1.0,
      camInitialized: false,
      aiTimer: 0,
      lastSaveAt: 0,
    };
    startBattle(state, 0);
    return state;
  }

  function startBattle(state, battleIndex) {
    const idx = Math.max(0, Number(battleIndex) || 0);
    state.battleIndex = idx;
    state.map = generateMap(state.seed, idx);
    state.round = 1;
    state.heroSpellUsedThisRound = false;
    state.hero.mana = Math.min(state.hero.maxMana, Math.max(state.hero.mana, 16 + state.hero.knowledge * 4));
    state.selectedActionId = "move";
    state.selectedSpellId = null;
    state.hoverTile = null;
    state.hoverPath = [];
    state.preview = null;
    state.moveAnim = null;
    state.vfx = { projectiles: [], beams: [], waves: [], attackFx: [], popups: [] };
    state.combatLog = [];
    state.modalOpen = null;
    state.units = [];

    // Déployer l'armée du joueur sur les colonnes 1-2
    const allySlots = [
      { gx: 2, gy: 7 },
      { gx: 1, gy: 10 },
      { gx: 2, gy: 12 },
      { gx: 1, gy: 5 },
      { gx: 2, gy: 15 },
      { gx: 1, gy: 14 },
    ];
    for (let i = 0; i < state.roster.length && i < allySlots.length; i++) {
      const sl = allySlots[i];
      const t = getTile(state.map, sl.gx, sl.gy);
      if (t && t.type === "water") t.type = "plain";
      state.units.push(createUnitFromRoster(state.roster[i], "ally", sl.gx, sl.gy, 1.0));
    }

    // Générer les escadrons ennemis pour la région
    const rng = mulberry32(state.seed + idx * 9973 + 42);
    const region = state.map.region;
    const enemyCount = Math.min(6, 4 + Math.floor(idx / 2));
    const scale = 0.85 + idx * 0.16;
    const enemySlots = [
      { gx: 17, gy: 7 },
      { gx: 18, gy: 10 },
      { gx: 17, gy: 12 },
      { gx: 18, gy: 5 },
      { gx: 17, gy: 15 },
      { gx: 18, gy: 14 },
    ];
    for (let i = 0; i < enemyCount; i++) {
      const spId = region.pool[(i + Math.floor(rng() * region.pool.length)) % region.pool.length];
      const spec = D.TACTICAL_SPECS[spId] || D.TACTICAL_LIST[0];
      const sl = enemySlots[i % enemySlots.length];
      const t = getTile(state.map, sl.gx, sl.gy);
      if (t && t.type === "water") t.type = "plain";
      state.units.push(createUnitFromRoster({ speciesId: spec.id, count: spec.baseStack }, "enemy", sl.gx, sl.gy, scale));
    }

    updateFogOfWar(state);
    state.camInitialized = false;
    if (JT.combat && typeof JT.combat.initRound === "function") {
      JT.combat.initRound(state);
    }
  }

  JT.map = {
    MAP_SIZE,
    BASE_TILE_SIZE,
    DIRS_4,
    DIRS_8,
    inBounds,
    tileIdx,
    tileKey,
    getTile,
    chebyshevDist,
    manhattanDist,
    euclidDist,
    isPassable,
    getUnitAt,
    generateMap,
    computeTileCover,
    getDirectionalCover,
    hasLineOfSight,
    computeReachableTiles,
    reconstructPath,
    updateFogOfWar,
    createUnitFromRoster,
    createInitialCampaignState,
    startBattle,
  };
})();
