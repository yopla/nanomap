// Citadelle dorsale du Titanosaure FTL : état initial, contraintes de terrain, pathfinding, simulation interne & rendu 2D
(function () {
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});
  const D = TF.data;

  function getActorCatalog() {
    return (typeof window !== "undefined" && window.AssemblageActors && window.AssemblageActors["titanosaure_ftl_dinos"]) || null;
  }

  function getSpecies(speciesId) {
    const mod = getActorCatalog();
    if (mod && mod.SPECIES_BY_ID && mod.SPECIES_BY_ID[speciesId]) {
      return mod.SPECIES_BY_ID[speciesId];
    }
    const fallbacks = {
      tf_rexy_mecano: { id: "tf_rexy_mecano", shortName: "Rexy", name: "Rexy-Mécano", icon: "🦖", role: "Ingénieur", hp: 100, speed: 118, attack: 14, repairMult: 1.8, fireMult: 1.0, manningBonus: 0.2, dodgeBonus: 0 },
      tf_bronto_pompier: { id: "tf_bronto_pompier", shortName: "Bronto", name: "Bronto-Pompier", icon: "🦕", role: "Pompier", hp: 115, speed: 108, attack: 11, repairMult: 1.1, fireMult: 2.0, fireResistant: true, manningBonus: 0.15, dodgeBonus: 0 },
      tf_velo_pilote: { id: "tf_velo_pilote", shortName: "Vélo", name: "Vélo-Pilote", icon: "🦎", role: "Pilote", hp: 90, speed: 175, attack: 13, repairMult: 1.0, fireMult: 1.0, manningBonus: 0.25, dodgeBonus: 6 },
      tf_ankylo_garde: { id: "tf_ankylo_garde", shortName: "Ankylo", name: "Ankylo-Garde", icon: "🛡️", role: "Garde", hp: 150, speed: 98, attack: 22, repairMult: 0.9, fireMult: 1.0, manningBonus: 0.15, dodgeBonus: 0 },
      tf_stego_artilleur: { id: "tf_stego_artilleur", shortName: "Stégo", name: "Stégo-Artilleur", icon: "⚡", role: "Artilleur", hp: 105, speed: 110, attack: 14, repairMult: 1.0, fireMult: 1.0, manningBonus: 0.35, dodgeBonus: 0 },
      tf_para_soigneur: { id: "tf_para_soigneur", shortName: "Para", name: "Para-Soigneur", icon: "🌿", role: "Soigneur", hp: 100, speed: 118, attack: 10, repairMult: 1.0, fireMult: 1.1, manningBonus: 0.2, dodgeBonus: 0, roomHealPerSec: 3.0, bonusPower: 1 },
      tf_raptor_abordeur: { id: "tf_raptor_abordeur", shortName: "Pirate", name: "Raptor-Pirate", icon: "🏴‍☠️", role: "Abordeur", hp: 95, speed: 132, attack: 16, repairMult: 0, fireMult: 0, manningBonus: 0, dodgeBonus: 0, hostile: true },
    };
    return fallbacks[speciesId] || fallbacks.tf_rexy_mecano;
  }

  function createCrewInstance(state, speciesId, roomId) {
    const sp = getSpecies(speciesId);
    const room = D.ROOM_BY_ID[roomId] || D.ROOM_BY_ID.reactor;
    const jitterX = ((state.nextUid % 3) - 1) * 16;
    const jitterY = ((Math.floor(state.nextUid / 2) % 3) - 1) * 12;
    return {
      uid: `dino_${state.nextUid++}`,
      speciesId: sp.id,
      actorId: sp.id,
      name: sp.shortName,
      fullName: sp.name,
      icon: sp.icon,
      role: sp.role,
      hostile: Boolean(sp.hostile),
      roomId: room.id,
      targetRoomId: room.id,
      path: [],
      x: room.cx + jitterX,
      y: room.cy + jitterY,
      vx: 0,
      vy: 0,
      facing: 1,
      radius: 17,
      hp: sp.hp,
      maxHp: sp.hp,
      speed: sp.speed,
      walkPhase: Math.random() * 6,
      hitFlash: 0,
      actionState: "idle",
      attackCd: 0,
      seed: Math.random() * 10,
    };
  }

  function generateSectorNodes(sectorIndex, seed) {
    const rng = D.makeRng((seed || 202653) + sectorIndex * 7919);
    const cols = [
      [{ type: "start", label: "Départ", icon: "⛺", yFrac: 0.5 }],
      [
        { type: rng() < 0.65 ? "combat" : "event", yFrac: 0.28 },
        { type: rng() < 0.5 ? "event" : "combat", yFrac: 0.72 },
      ],
      [
        { type: rng() < 0.55 ? "combat" : "distress", yFrac: 0.22 },
        { type: "shop", label: "Avant-Poste", icon: "🛒", yFrac: 0.52 },
        { type: rng() < 0.6 ? "event" : "combat", yFrac: 0.8 },
      ],
      [
        { type: "combat", yFrac: 0.3 },
        { type: rng() < 0.45 ? "distress" : "event", yFrac: 0.7 },
      ],
      [
        { type: rng() < 0.5 ? "shop" : "event", yFrac: 0.26 },
        { type: "combat", yFrac: 0.68 },
      ],
      [{ type: sectorIndex >= 2 ? "boss" : "exit", label: sectorIndex >= 2 ? "Amiral Chronos" : "Sortie Secteur", icon: sectorIndex >= 2 ? "👑" : "🌀", yFrac: 0.5 }],
    ];

    const nodes = [];
    const colIds = [];
    let seq = 0;
    for (let c = 0; c < cols.length; c++) {
      const ids = [];
      for (const spec of cols[c]) {
        const id = `n_${sectorIndex}_${seq++}`;
        const t = spec.type;
        const iconMap = { start: "⛺", combat: "⚔️", event: "❓", distress: "🆘", shop: "🛒", exit: "🌀", boss: "👑" };
        const labelMap = { start: "Départ", combat: "Patrouille", event: "Signal", distress: "Détresse", shop: "Comptoir", exit: "Portail", boss: "Boss Final" };
        nodes.push({
          id,
          col: c,
          x: 0.09 + (c / (cols.length - 1)) * 0.82,
          y: spec.yFrac,
          type: t,
          icon: spec.icon || iconMap[t] || "📍",
          label: spec.label || labelMap[t] || t,
          visited: c === 0,
          cleared: c === 0,
          links: [],
        });
        ids.push(id);
      }
      colIds.push(ids);
    }

    // Relier chaque colonne à la suivante de manière connexe
    for (let c = 0; c < colIds.length - 1; c++) {
      const curr = colIds[c];
      const next = colIds[c + 1];
      for (let i = 0; i < curr.length; i++) {
        const aNode = nodes.find((n) => n.id === curr[i]);
        for (let j = 0; j < next.length; j++) {
          const bNode = nodes.find((n) => n.id === next[j]);
          if (curr.length === 1 || next.length === 1 || Math.abs(aNode.y - bNode.y) < 0.45) {
            if (!aNode.links.includes(bNode.id)) aNode.links.push(bNode.id);
            if (!bNode.links.includes(aNode.id)) bNode.links.push(aNode.id);
          }
        }
        if (aNode.links.filter((lid) => next.includes(lid)).length === 0) {
          const fallback = nodes.find((n) => n.id === next[Math.min(i, next.length - 1)]);
          aNode.links.push(fallback.id);
          fallback.links.push(aNode.id);
        }
      }
      for (const nid of next) {
        const bNode = nodes.find((n) => n.id === nid);
        if (bNode.links.filter((lid) => curr.includes(lid)).length === 0) {
          const aNode = nodes.find((n) => n.id === curr[0]);
          aNode.links.push(bNode.id);
          bNode.links.push(aNode.id);
        }
      }
    }

    return { nodes, currentNodeId: colIds[0][0] };
  }

  function createInitialState(seed = 202653) {
    const s = {
      seed,
      nextUid: 1,
      gameOver: false,
      victory: false,
      tacticalPaused: false,
      modalOpen: null, // null | "map" | "event" | "shop" | "upgrade" | "gameover"
      selectedCrewUid: null,
      aimingSlot: -1,
      hull: 30,
      maxHull: 30,
      reactorMax: 8,
      scrap: 35,
      fuel: 10,
      missiles: 6,
      drones: 3,
      shieldsCur: 1,
      shieldsMaxLayers: 1,
      shieldCharge: 0,
      evasion: 15,
      ftlCharge: 1.0,
      alienHp: 120,
      alienMaxHp: 120,
      alienRoomId: "reactor",
      alienAction: "idle",
      alienAttackCd: 0,
      alienHitFlash: 0,
      systems: {},
      roomsState: {},
      doors: {},
      weapons: [
        { weaponId: "canon_magma", charge: 6.5, autoFire: false, targetRoomId: "shields" },
        { weaponId: "catapulte_epine", charge: 7.8, autoFire: false, targetRoomId: "weapons" },
      ],
      droneSchematics: ["drone_defense"],
      activeDrones: [],
      crew: [],
      boarders: [],
      sectorIndex: 0,
      stormX: -0.08,
      sectorMap: null,
      combat: null,
      activeEvent: null,
      shopStock: null,
      projectiles: [],
      beams: [],
      explosions: [],
      popups: [],
      footsteps: [],
      walkPhase: 0,
      jumpFlash: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      kills: 0,
      beaconsVisited: 1,
      lastSaveAt: 0,
    };

    for (const sysId of Object.keys(D.SYSTEMS_CONFIG)) {
      const cfg = D.SYSTEMS_CONFIG[sysId];
      s.systems[sysId] = {
        id: sysId,
        level: cfg.startLevel,
        power: cfg.startPower,
        damage: 0,
        ionTimer: 0,
        mannedBy: null,
      };
    }

    for (const r of D.ROOMS) {
      s.roomsState[r.id] = {
        id: r.id,
        o2: 100,
        fire: 0,
        breach: false,
        repairProg: 0,
        breachProg: 0,
        fireProg: 0,
      };
    }

    for (const d of D.DOORS) {
      s.doors[d.id] = {
        id: d.id,
        open: Boolean(d.defaultOpen),
        tempOpenTimer: 0,
      };
    }

    s.crew.push(createCrewInstance(s, "tf_rexy_mecano", "engines"));
    s.crew.push(createCrewInstance(s, "tf_velo_pilote", "pilot"));
    s.crew.push(createCrewInstance(s, "tf_stego_artilleur", "weapons"));

    s.sectorMap = generateSectorNodes(0, seed);
    return s;
  }

  function getRoomAt(wx, wy) {
    for (const r of D.ROOMS) {
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  function isPointInsideCitadel(wx, wy, pad = 10) {
    for (const r of D.ROOMS) {
      if (wx >= r.x + pad && wx <= r.x + r.w - pad && wy >= r.y + pad && wy <= r.y + r.h - pad) {
        return true;
      }
    }
    for (const d of D.DOORS) {
      if (d.airlock) continue;
      if (d.orient === "v") {
        if (Math.abs(wx - d.x) <= pad + 4 && Math.abs(wy - d.y) <= 16) return true;
      } else {
        if (Math.abs(wy - d.y) <= pad + 4 && Math.abs(wx - d.x) <= 16) return true;
      }
    }
    return false;
  }

  function isWalkable(wx, wy) {
    return isPointInsideCitadel(wx, wy, 6);
  }

  function clampToNearestRoom(wx, wy, pad = 12) {
    let bestX = 0;
    let bestY = 0;
    let bestDist = Infinity;
    for (const r of D.ROOMS) {
      const cx = D.clamp(wx, r.x + pad, r.x + r.w - pad);
      const cy = D.clamp(wy, r.y + pad, r.y + r.h - pad);
      const d = Math.hypot(wx - cx, wy - cy);
      if (d < bestDist) {
        bestDist = d;
        bestX = cx;
        bestY = cy;
      }
    }
    return { x: bestX, y: bestY };
  }

  function resolveTerrainConstraint(alien, prevX, prevY, state) {
    if (!alien) return;
    const pad = 12;
    if (isPointInsideCitadel(alien.x, alien.y, pad)) {
      // Ouvrir temporairement une porte intérieure fermée si l'alien la traverse
      for (const d of D.DOORS) {
        if (d.airlock) continue;
        if (Math.hypot(alien.x - d.x, alien.y - d.y) <= 20 && state && state.doors[d.id]) {
          state.doors[d.id].tempOpenTimer = Math.max(state.doors[d.id].tempOpenTimer, 0.55);
        }
      }
      return;
    }
    if (isPointInsideCitadel(alien.x, prevY, pad)) {
      alien.y = prevY;
      alien.vy = 0;
      return;
    }
    if (isPointInsideCitadel(prevX, alien.y, pad)) {
      alien.x = prevX;
      alien.vx = 0;
      return;
    }
    if (isPointInsideCitadel(prevX, prevY, pad)) {
      alien.x = prevX;
      alien.y = prevY;
      alien.vx = 0;
      alien.vy = 0;
      return;
    }
    const clamped = clampToNearestRoom(alien.x, alien.y, pad);
    alien.x = clamped.x;
    alien.y = clamped.y;
    alien.vx = 0;
    alien.vy = 0;
  }

  function findRoomPath(startRoomId, targetRoomId) {
    if (!startRoomId || !targetRoomId || startRoomId === targetRoomId) return [];
    const queue = [[startRoomId]];
    const seen = new Set([startRoomId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      for (const d of D.DOORS) {
        if (d.airlock) continue;
        let next = null;
        if (d.a === cur) next = d.b;
        else if (d.b === cur) next = d.a;
        if (!next || seen.has(next)) continue;
        const np = path.concat([next]);
        if (next === targetRoomId) return np.slice(1);
        seen.add(next);
        queue.push(np);
      }
    }
    return [];
  }

  function addPopup(state, x, y, text, color = "#fde047") {
    state.popups.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  function getUsedPower(state) {
    let sum = 0;
    for (const id of D.POWERED_SYSTEM_IDS) {
      sum += state.systems[id] ? state.systems[id].power : 0;
    }
    return sum;
  }

  function getEffectiveReactorMax(state) {
    let bonus = 0;
    for (const cr of state.crew) {
      if (cr.hp > 0 && cr.speciesId === "tf_para_soigneur") {
        bonus += 1;
      }
    }
    return state.reactorMax + bonus;
  }

  function getSystemEffectivePower(state, sysId) {
    const sys = state.systems[sysId];
    if (!sys) return 0;
    if (sys.ionTimer > 0) return 0;
    const intact = Math.max(0, sys.level - sys.damage);
    return Math.min(sys.power, intact);
  }

  function adjustSystemPower(state, sysId, delta) {
    const sys = state.systems[sysId];
    if (!sys || sysId === "pilot") return false;
    const intact = Math.max(0, sys.level - sys.damage);
    if (delta > 0) {
      if (sys.ionTimer > 0) return false;
      if (sys.power >= intact) return false;
      if (getUsedPower(state) >= getEffectiveReactorMax(state)) return false;
      sys.power += 1;
      D.playSound("click");
      return true;
    }
    if (delta < 0) {
      if (sys.power <= 0) return false;
      sys.power -= 1;
      D.playSound("click");
      return true;
    }
    return false;
  }

  function enforcePowerBudget(state) {
    for (const id of D.POWERED_SYSTEM_IDS) {
      const sys = state.systems[id];
      const intact = Math.max(0, sys.level - sys.damage);
      if (sys.power > intact) sys.power = intact;
      if (sys.ionTimer > 0 && sys.power > 0) sys.power = 0;
    }
    let over = getUsedPower(state) - getEffectiveReactorMax(state);
    if (over > 0) {
      const order = ["drones", "medbay", "engines", "oxygen", "weapons", "shields"];
      for (const id of order) {
        while (over > 0 && state.systems[id].power > 0) {
          state.systems[id].power -= 1;
          over -= 1;
        }
      }
    }
  }

  function updateUnitMovement(unit, dt, state, speedMult = 1) {
    if (unit.hitFlash > 0) unit.hitFlash = Math.max(0, unit.hitFlash - dt * 3.5);
    const curRoom = getRoomAt(unit.x, unit.y);
    if (curRoom) unit.roomId = curRoom.id;

    if (!unit.path || unit.path.length === 0) {
      if (unit.targetRoomId && unit.targetRoomId !== unit.roomId) {
        unit.path = findRoomPath(unit.roomId, unit.targetRoomId);
      }
    }

    let destX = unit.x;
    let destY = unit.y;
    let hasDest = false;
    if (unit.path && unit.path.length > 0) {
      const nextRoom = D.ROOM_BY_ID[unit.path[0]];
      if (nextRoom) {
        destX = nextRoom.cx;
        destY = nextRoom.cy;
        hasDest = true;
        if (Math.hypot(destX - unit.x, destY - unit.y) < 12) {
          unit.roomId = nextRoom.id;
          unit.path.shift();
        }
      }
    } else if (unit.slotOffset) {
      const r = D.ROOM_BY_ID[unit.roomId] || D.ROOM_BY_ID.reactor;
      destX = r.cx + unit.slotOffset.x;
      destY = r.cy + unit.slotOffset.y;
      if (Math.hypot(destX - unit.x, destY - unit.y) > 4) hasDest = true;
    }

    if (hasDest) {
      const dx = destX - unit.x;
      const dy = destY - unit.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = (unit.speed || 110) * speedMult;
      const step = Math.min(dist, spd * dt);
      unit.vx = (dx / dist) * spd;
      unit.vy = (dy / dist) * spd;
      unit.x += (dx / dist) * step;
      unit.y += (dy / dist) * step;
      unit.facing = dx >= 0 ? 1 : -1;
      unit.walkPhase = (unit.walkPhase || 0) + dt * 1.4;

      for (const d of D.DOORS) {
        if (d.airlock) continue;
        if (Math.hypot(unit.x - d.x, unit.y - d.y) <= 22 && state.doors[d.id]) {
          state.doors[d.id].tempOpenTimer = Math.max(state.doors[d.id].tempOpenTimer, 0.55);
        }
      }
    } else {
      unit.vx = 0;
      unit.vy = 0;
    }
  }

  function updateShipSystems(state, dt, timeSec, env) {
    if (state.gameOver) return;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.jumpFlash > 0) state.jumpFlash = Math.max(0, state.jumpFlash - dt * 1.6);
    if (state.alienHitFlash > 0) state.alienHitFlash = Math.max(0, state.alienHitFlash - dt * 3.5);

    // Démarche du Titanosaure géant
    const enginePwr = getSystemEffectivePower(state, "engines");
    const walkRate = state.combat ? 2.4 + enginePwr * 0.35 : 1.7 + enginePwr * 0.25;
    const prevPhase = state.walkPhase;
    state.walkPhase += dt * walkRate;
    if (Math.floor(prevPhase / Math.PI) !== Math.floor(state.walkPhase / Math.PI)) {
      const side = Math.floor(state.walkPhase / Math.PI) % 2 === 0 ? -1 : 1;
      state.footsteps.push({ x: (Math.random() - 0.5) * 80, y: 150 * side, life: 0.9, maxLife: 0.9, r: 16 });
    }
    for (let i = state.footsteps.length - 1; i >= 0; i--) {
      state.footsteps[i].x -= dt * 75;
      state.footsteps[i].life -= dt;
      if (state.footsteps[i].life <= 0) state.footsteps.splice(i, 1);
    }

    // Ion timers & budget énergétique
    for (const id of Object.keys(state.systems)) {
      const sys = state.systems[id];
      if (sys.ionTimer > 0) sys.ionTimer = Math.max(0, sys.ionTimer - dt);
      sys.mannedBy = null;
    }
    enforcePowerBudget(state);

    // Timers temporaires de portes
    for (const d of D.DOORS) {
      const ds = state.doors[d.id];
      if (ds && ds.tempOpenTimer > 0) {
        ds.tempOpenTimer = Math.max(0, ds.tempOpenTimer - dt);
      }
    }

    // Position de l'alien dans la citadelle
    const alien = env && env.alien;
    if (alien) {
      const ar = getRoomAt(alien.x, alien.y);
      if (ar) state.alienRoomId = ar.id;
    }
    state.alienAction = "idle";
    state.alienAttackCd = Math.max(0, state.alienAttackCd - dt);

    // Attribution des postes (manning) & offsets de salle pour éviter l'empilement
    const roomCrewMap = {};
    for (const r of D.ROOMS) roomCrewMap[r.id] = [];
    for (const cr of state.crew) {
      if (cr.hp <= 0) continue;
      if (!roomCrewMap[cr.roomId]) roomCrewMap[cr.roomId] = [];
      roomCrewMap[cr.roomId].push(cr);
    }
    for (const r of D.ROOMS) {
      const list = roomCrewMap[r.id];
      const offsets = [
        { x: -20, y: -12 },
        { x: 20, y: 12 },
        { x: 20, y: -12 },
        { x: -20, y: 12 },
      ];
      list.forEach((cr, idx) => {
        cr.slotOffset = offsets[idx % offsets.length];
      });
      if (r.system && state.systems[r.system]) {
        const sys = state.systems[r.system];
        if (r.id === state.alienRoomId && state.alienHp > 0) {
          sys.mannedBy = { kind: "alien", bonus: 0.25, dodgeBonus: 4 };
        } else if (list.length > 0) {
          const sp = getSpecies(list[0].speciesId);
          sys.mannedBy = { kind: "dino", speciesId: sp.id, bonus: sp.manningBonus || 0.15, dodgeBonus: sp.dodgeBonus || 0 };
        }
      }
    }

    // Mouvement et actions des petits dinosaures alliés
    for (const cr of state.crew) {
      if (cr.hp <= 0) continue;
      cr.attackCd = Math.max(0, cr.attackCd - dt);
      updateUnitMovement(cr, dt, state, 1.0);
      cr.actionState = "idle";
    }

    // Mouvement des abordeurs pirates (sabotent la salle ou cherchent un système intact)
    for (let i = state.boarders.length - 1; i >= 0; i--) {
      const b = state.boarders[i];
      b.attackCd = Math.max(0, b.attackCd - dt);
      const roomDefenders = state.crew.filter((c) => c.hp > 0 && c.roomId === b.roomId).length + (state.alienRoomId === b.roomId && state.alienHp > 0 ? 1 : 0);
      if (roomDefenders === 0 && (!b.path || b.path.length === 0)) {
        const curSysId = D.ROOM_BY_ID[b.roomId] && D.ROOM_BY_ID[b.roomId].system;
        const curSys = curSysId ? state.systems[curSysId] : null;
        if (!curSys || curSys.damage >= curSys.level) {
          const targetRoom = D.ROOMS.find((r) => r.system && state.systems[r.system].damage < state.systems[r.system].level);
          if (targetRoom && targetRoom.id !== b.roomId) {
            b.targetRoomId = targetRoom.id;
          }
        }
      }
      updateUnitMovement(b, dt, state, 0.95);
      b.actionState = "idle";
    }

    // Combat au corps-à-corps, réparation, extinction d'incendie & soins par salle
    for (const r of D.ROOMS) {
      const rs = state.roomsState[r.id];
      const sys = r.system ? state.systems[r.system] : null;
      const alliesInRoom = state.crew.filter((c) => c.hp > 0 && c.roomId === r.id);
      const alienHere = state.alienRoomId === r.id && state.alienHp > 0;
      const enemiesInRoom = state.boarders.filter((b) => b.hp > 0 && b.roomId === r.id);

      // Mêlée si abordeurs présents
      if (enemiesInRoom.length > 0 && (alliesInRoom.length > 0 || alienHere)) {
        const targetEnemy = enemiesInRoom[0];
        for (const cr of alliesInRoom) {
          cr.actionState = "combat";
          if (cr.attackCd <= 0) {
            const sp = getSpecies(cr.speciesId);
            const dmg = sp.attack || 12;
            targetEnemy.hp -= dmg;
            targetEnemy.hitFlash = 1;
            cr.attackCd = 0.95;
            addPopup(state, targetEnemy.x, targetEnemy.y - 16, `-${dmg}`, "#fde047");
          }
        }
        if (alienHere) {
          state.alienAction = "combat";
          if (state.alienAttackCd <= 0) {
            const dmg = 16;
            targetEnemy.hp -= dmg;
            targetEnemy.hitFlash = 1;
            state.alienAttackCd = 0.85;
            addPopup(state, targetEnemy.x, targetEnemy.y - 18, `-${dmg} 👽`, "#38bdf8");
          }
        }
        for (const b of enemiesInRoom) {
          b.actionState = "combat";
          if (b.attackCd <= 0) {
            b.attackCd = 1.05;
            if (alliesInRoom.length > 0) {
              const victim = alliesInRoom[0];
              victim.hp = Math.max(0, victim.hp - 13);
              victim.hitFlash = 1;
              addPopup(state, victim.x, victim.y - 16, `-13`, "#f87171");
            } else if (alienHere) {
              state.alienHp = Math.max(0, state.alienHp - 11);
              state.alienHitFlash = 1;
              if (alien) addPopup(state, alien.x, alien.y - 24, `-11`, "#f87171");
            }
          }
        }
      } else if (enemiesInRoom.length > 0 && sys && sys.damage < sys.level) {
        // Sabotage de la salle par l'abordeur
        enemiesInRoom[0].actionState = "combat";
        rs.fireProg += dt * 0.22;
        if (rs.fireProg >= 1) {
          rs.fireProg = 0;
          sys.damage = Math.min(sys.level, sys.damage + 1);
          addPopup(state, r.cx, r.cy - 12, "Sabotage !", "#ef4444");
        }
      } else {
        // Pas d'ennemis : extinction incendie, colmatage brèche, réparation système
        let firePower = 0;
        let repairPower = 0;
        for (const cr of alliesInRoom) {
          const sp = getSpecies(cr.speciesId);
          if (rs.fire > 0) {
            cr.actionState = "extinguish";
            firePower += sp.fireMult || 1.0;
          } else if (rs.breach || (sys && sys.damage > 0)) {
            cr.actionState = "repair";
            repairPower += sp.repairMult || 1.0;
          }
        }
        if (alienHere) {
          if (rs.fire > 0) {
            state.alienAction = "extinguish";
            firePower += 1.25;
          } else if (rs.breach || (sys && sys.damage > 0)) {
            state.alienAction = "repair";
            repairPower += 1.35;
          }
        }

        if (rs.fire > 0 && firePower > 0) {
          rs.fire = Math.max(0, rs.fire - firePower * 24 * dt);
          if (rs.fire <= 0) {
            D.playSound("repair");
            addPopup(state, r.cx, r.cy - 10, "Feu éteint !", "#38bdf8");
          }
        } else if (rs.breach && repairPower > 0) {
          rs.breachProg += repairPower * 0.28 * dt;
          if (rs.breachProg >= 1) {
            rs.breach = false;
            rs.breachProg = 0;
            D.playSound("repair");
            addPopup(state, r.cx, r.cy - 10, "Brèche colmatée !", "#4ade80");
          }
        } else if (sys && sys.damage > 0 && repairPower > 0) {
          rs.repairProg += repairPower * 0.24 * dt;
          if (rs.repairProg >= 1) {
            rs.repairProg = 0;
            sys.damage = Math.max(0, sys.damage - 1);
            D.playSound("repair");
            addPopup(state, r.cx, r.cy - 10, `${D.SYSTEMS_CONFIG[sys.id].icon} Réparé`, "#4ade80");
          }
        }
      }

      // Soins Infirmerie & Para-Soigneur
      const medPwr = getSystemEffectivePower(state, "medbay");
      const hasPara = alliesInRoom.some((c) => c.speciesId === "tf_para_soigneur");
      const healRate = (r.id === "medbay" && medPwr > 0 ? 5.5 * medPwr : 0) + (hasPara ? 3.0 : 0);
      if (healRate > 0) {
        for (const cr of alliesInRoom) {
          if (cr.hp < cr.maxHp) cr.hp = Math.min(cr.maxHp, cr.hp + healRate * dt);
        }
        if (alienHere && state.alienHp < state.alienMaxHp) {
          state.alienHp = Math.min(state.alienMaxHp, state.alienHp + healRate * dt);
        }
      }

      // Dégâts de feu sur le système et l'équipage
      if (rs.fire > 0) {
        rs.o2 = Math.max(0, rs.o2 - 7.5 * dt);
        if (sys && sys.damage < sys.level) {
          rs.fireProg += dt * 0.14;
          if (rs.fireProg >= 1) {
            rs.fireProg = 0;
            sys.damage = Math.min(sys.level, sys.damage + 1);
          }
        }
        for (const cr of alliesInRoom) {
          const sp = getSpecies(cr.speciesId);
          if (!sp.fireResistant) cr.hp = Math.max(0, cr.hp - 3.2 * dt);
        }
        for (const b of enemiesInRoom) {
          b.hp = Math.max(0, b.hp - 3.6 * dt);
        }
        if (alienHere) state.alienHp = Math.max(0, state.alienHp - 2.6 * dt);
        if (rs.o2 < 14) {
          rs.fire = Math.max(0, rs.fire - 26 * dt);
        }
      }

      // Suffocation sous 20% O2
      if (rs.o2 < 20) {
        const suff = (20 - rs.o2) * 0.22 * dt;
        for (const cr of alliesInRoom) cr.hp = Math.max(0, cr.hp - suff);
        for (const b of enemiesInRoom) b.hp = Math.max(0, b.hp - suff * 1.15);
        if (alienHere) state.alienHp = Math.max(0, state.alienHp - suff * 0.75);
      }
    }

    // Nettoyage des morts (dinos morts ou abordeurs éliminés)
    for (let i = state.boarders.length - 1; i >= 0; i--) {
      if (state.boarders[i].hp <= 0) {
        const b = state.boarders[i];
        addPopup(state, b.x, b.y - 14, "Abordeur K.O. !", "#4ade80");
        if (env && typeof env.onActorKilled === "function") {
          env.onActorKilled(b.actorId || b.speciesId || "tf_raptor_abordeur", b.x, b.y);
        }
        state.boarders.splice(i, 1);
      }
    }
    for (let i = state.crew.length - 1; i >= 0; i--) {
      if (state.crew[i].hp <= 0) {
        addPopup(state, state.crew[i].x, state.crew[i].y - 14, `${state.crew[i].name} K.O.`, "#ef4444");
        state.crew.splice(i, 1);
      }
    }

    // Simulation O2 globale + portes + brèches
    const oxyPwr = getSystemEffectivePower(state, "oxygen");
    for (const r of D.ROOMS) {
      const rs = state.roomsState[r.id];
      if (oxyPwr > 0) {
        rs.o2 = Math.min(100, rs.o2 + (2.4 + oxyPwr * 2.2) * dt);
      } else {
        rs.o2 = Math.max(0, rs.o2 - 1.4 * dt);
      }
      if (rs.breach) {
        rs.o2 = Math.max(0, rs.o2 - 15 * dt);
      }
    }

    // Sas extérieurs et égalisation par les portes ouvertes
    for (const d of D.DOORS) {
      const ds = state.doors[d.id];
      const isOpen = ds && (ds.open || ds.tempOpenTimer > 0);
      if (!isOpen) continue;
      if (d.airlock) {
        const rs = state.roomsState[d.a];
        if (rs) rs.o2 = Math.max(0, rs.o2 - 36 * dt);
      } else {
        const ra = state.roomsState[d.a];
        const rb = state.roomsState[d.b];
        if (ra && rb) {
          const diff = (ra.o2 - rb.o2) * Math.min(0.6, 2.2 * dt);
          ra.o2 -= diff;
          rb.o2 += diff;
          // Propagation lente d'incendie si feu fort
          if (ra.fire > 65 && rb.fire === 0 && rb.o2 > 25 && Math.random() < 0.06 * dt) rb.fire = 35;
          if (rb.fire > 65 && ra.fire === 0 && ra.o2 > 25 && Math.random() < 0.06 * dt) ra.fire = 35;
        }
      }
    }

    // Boucliers du joueur
    const shdPwr = getSystemEffectivePower(state, "shields");
    state.shieldsMaxLayers = Math.floor(shdPwr / 2);
    if (state.shieldsCur > state.shieldsMaxLayers) {
      state.shieldsCur = state.shieldsMaxLayers;
    }
    if (state.shieldsCur < state.shieldsMaxLayers) {
      const manBonus = state.systems.shields.mannedBy ? 1 + state.systems.shields.mannedBy.bonus : 1;
      state.shieldCharge += dt * 0.45 * manBonus;
      if (state.shieldCharge >= 1) {
        state.shieldCharge = 0;
        state.shieldsCur += 1;
      }
    } else {
      state.shieldCharge = 0;
    }

    // Esquive & charge FTL
    const pilotSys = state.systems.pilot;
    const pilotOk = pilotSys.damage < pilotSys.level && pilotSys.ionTimer <= 0 && Boolean(pilotSys.mannedBy);
    if (pilotOk) {
      const engManned = state.systems.engines.mannedBy;
      const pilManned = pilotSys.mannedBy;
      state.evasion = Math.min(
        60,
        5 +
          enginePwr * 7 +
          (pilManned ? (pilManned.dodgeBonus || 4) : 0) +
          (engManned ? (engManned.dodgeBonus || 4) : 0)
      );
      if (state.combat) {
        state.ftlCharge = Math.min(1, state.ftlCharge + dt * (0.045 + enginePwr * 0.018));
      } else {
        state.ftlCharge = 1;
      }
    } else {
      state.evasion = 0;
      if (!state.combat) state.ftlCharge = 1;
    }

    // Auto-soin de l'alien si hors combat dans une citadelle calme
    if (!state.combat && state.alienHp < state.alienMaxHp) {
      state.alienHp = Math.min(state.alienMaxHp, state.alienHp + 3.5 * dt);
    }

    // Popups & particules
    for (let i = state.popups.length - 1; i >= 0; i--) {
      state.popups[i].y -= 24 * dt;
      state.popups[i].life -= dt;
      if (state.popups[i].life <= 0) state.popups.splice(i, 1);
    }
    for (let i = state.explosions.length - 1; i >= 0; i--) {
      state.explosions[i].life -= dt;
      if (state.explosions[i].life <= 0) state.explosions.splice(i, 1);
    }
    for (let i = state.beams.length - 1; i >= 0; i--) {
      state.beams[i].life -= dt;
      if (state.beams[i].life <= 0) state.beams.splice(i, 1);
    }

    // Vérification défaite
    if ((state.hull <= 0 || state.alienHp <= 0) && !state.gameOver) {
      state.gameOver = true;
      state.victory = false;
      state.modalOpen = "gameover";
      D.playSound("error");
    }
  }

  // --- RENDU DU TITANOSAURE & DU MONDE 2D ---
  function drawGiantDinoSilhouette(ctx, opts) {
    const { cx, cy, scale, facing, walkPhase, colorMain, colorBelly, colorAccent, bodyType, timeSec } = opts;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facing * scale, scale);

    const sway = Math.sin(walkPhase) * 6;
    const breath = Math.sin(timeSec * 2.1) * 3;

    // Ombre au sol
    ctx.fillStyle = "rgba(4, 8, 16, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 145, 220, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 grosses pattes animées (2 arrière, 2 avant)
    const legs = [
      { x: -125, y: 85, ph: 0, back: true },
      { x: 95, y: 85, ph: Math.PI, back: true },
      { x: -105, y: 102, ph: Math.PI, back: false },
      { x: 115, y: 102, ph: 0, back: false },
    ];
    for (const lg of legs) {
      const lift = Math.max(0, Math.sin(walkPhase + lg.ph)) * 12;
      const stride = Math.cos(walkPhase + lg.ph) * 16;
      ctx.fillStyle = lg.back ? "rgba(15, 23, 42, 0.55)" : colorMain;
      ctx.strokeStyle = "#090f1d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lg.x + stride - 22, lg.y - lift, 44, 66, 16);
      ctx.fill();
      ctx.stroke();
    }

    // Queue géante ondulante
    ctx.fillStyle = colorMain;
    ctx.strokeStyle = "#090f1d";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-150, -10);
    ctx.quadraticCurveTo(-270, -18 + sway * 1.4, -340, 26 + sway * 2.2);
    ctx.quadraticCurveTo(-260, 56 + sway * 1.4, -145, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Corps colossal
    ctx.fillStyle = colorMain;
    ctx.beginPath();
    ctx.ellipse(0, 14 + breath * 0.4, 215, 134, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ventre / écailles
    ctx.fillStyle = colorBelly;
    ctx.beginPath();
    ctx.ellipse(8, 52 + breath * 0.4, 170, 74, 0, 0, Math.PI * 2);
    ctx.fill();

    // Plaques ou crêtes dorsales selon espèce
    if (bodyType === "stego") {
      ctx.fillStyle = colorAccent;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 44 - 16, -110);
        ctx.lineTo(i * 44, -155);
        ctx.lineTo(i * 44 + 16, -110);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (bodyType === "spino") {
      ctx.fillStyle = colorAccent;
      ctx.beginPath();
      ctx.moveTo(-120, -90);
      ctx.quadraticCurveTo(0, -195, 110, -85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Long cou & Tête du Titanosaure (ou tête carnassière pour les ennemis)
    if (bodyType === "titanosaur") {
      ctx.fillStyle = colorMain;
      ctx.beginPath();
      ctx.moveTo(155, -30);
      ctx.quadraticCurveTo(260, -55, 325, -88 + sway * 0.5);
      ctx.quadraticCurveTo(352, -76 + sway * 0.5, 344, -46 + sway * 0.5);
      ctx.quadraticCurveTo(265, -2, 165, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tête expressive
      ctx.fillStyle = colorMain;
      ctx.beginPath();
      ctx.ellipse(355, -66 + sway * 0.5, 42, 26, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Casque / visière FTL sur la tête du Titanosaure !
      ctx.fillStyle = "rgba(56, 189, 248, 0.78)";
      ctx.beginPath();
      ctx.roundRect(354, -80 + sway * 0.5, 32, 14, 6);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(368, -73 + sway * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tête de prédateur / boss
      ctx.fillStyle = colorMain;
      ctx.beginPath();
      ctx.ellipse(225, -35 + sway * 0.4, 64, 40, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(245, -48 + sway * 0.4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.arc(247, -48 + sway * 0.4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, state, env) {
    const sector = D.SECTORS[state.sectorIndex] || D.SECTORS[0];
    const cam = (env && env.cam) || { x: 0, y: 0 };
    const viewW = (env && env.viewW) || 1280;
    const viewH = (env && env.viewH) || 720;
    const spanW = Math.max(2200, viewW * 2.2);
    const spanH = Math.max(1500, viewH * 2.2);

    // Sol préhistorique défilant sous les pattes du Titanosaure
    ctx.save();
    const g = ctx.createLinearGradient(cam.x - spanW * 0.5, cam.y - spanH * 0.5, cam.x + spanW * 0.5, cam.y + spanH * 0.5);
    g.addColorStop(0, sector.groundA);
    g.addColorStop(1, sector.groundB);
    ctx.fillStyle = g;
    ctx.fillRect(cam.x - spanW * 0.5, cam.y - spanH * 0.5, spanW, spanH);

    const scrollX = (timeSec * (85 + getSystemEffectivePower(state, "engines") * 12)) % 320;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 2;
    for (let gx = -1200; gx <= 1600; gx += 320) {
      const px = gx - scrollX;
      ctx.beginPath();
      ctx.moveTo(px, -900);
      ctx.lineTo(px - 60, 900);
      ctx.stroke();
    }

    // Touches végétales / cratères / ambre qui défilent
    for (let i = 0; i < 24; i++) {
      const rawX = ((i * 211 + 90) % 2400) - 900;
      const fx = (((rawX - timeSec * 90) % 2400) + 2400) % 2400 - 950;
      const fy = ((i * 389 + 40) % 1300) - 650;
      ctx.fillStyle = sector.index === 2 ? "rgba(239, 68, 68, 0.16)" : (sector.index === 1 ? "rgba(251, 191, 36, 0.15)" : "rgba(74, 222, 128, 0.14)");
      ctx.beginPath();
      ctx.ellipse(fx, fy, 36 + (i % 3) * 14, 18 + (i % 2) * 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traces de pas du Titanosaure
    for (const fs of state.footsteps) {
      const a = Math.max(0, fs.life / fs.maxLife) * 0.35;
      ctx.fillStyle = `rgba(12, 18, 28, ${a})`;
      ctx.beginPath();
      ctx.arc(fs.x, fs.y, fs.r * (1.4 - a), 0, Math.PI * 2);
      ctx.fill();
    }

    // Silhouette géante du Titanosaure joueur
    drawGiantDinoSilhouette(ctx, {
      cx: 12,
      cy: 0,
      scale: 1.08,
      facing: 1,
      walkPhase: state.walkPhase,
      colorMain: "#1f6f5c",
      colorBelly: "#6ee7b7",
      colorAccent: "#38bdf8",
      bodyType: "titanosaur",
      timeSec,
    });

    // Sangles du harnais dorsal
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-130, -138);
    ctx.lineTo(-130, 138);
    ctx.moveTo(85, -138);
    ctx.lineTo(85, 138);
    ctx.stroke();

    // Sol des 8 salles du joueur
    for (const r of D.ROOMS) {
      const rs = state.roomsState[r.id];
      const o2Ratio = D.clamp(rs.o2 / 100, 0, 1);

      ctx.fillStyle = "#111b2e";
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Teinte O2
      if (o2Ratio < 0.7) {
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.7 - o2Ratio) * 0.55})`;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }

      // Grille du plancher
      ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
      ctx.lineWidth = 1;
      for (let gx = r.x + 27; gx < r.x + r.w; gx += 27) {
        ctx.beginPath();
        ctx.moveTo(gx, r.y);
        ctx.lineTo(gx, r.y + r.h);
        ctx.stroke();
      }
      for (let gy = r.y + 27; gy < r.y + r.h; gy += 27) {
        ctx.beginPath();
        ctx.moveTo(r.x, gy);
        ctx.lineTo(r.x + r.w, gy);
        ctx.stroke();
      }

      // Symbole & nom de salle en filigrane
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.25;
      ctx.fillText(r.icon, r.cx, r.cy - 6);
      ctx.font = "800 10px system-ui, sans-serif";
      ctx.fillStyle = r.color;
      ctx.globalAlpha = 0.72;
      ctx.fillText(r.name.toUpperCase(), r.cx, r.cy + 20);
      ctx.globalAlpha = 1;

      // État du système de la salle
      if (r.system && state.systems[r.system]) {
        const sys = state.systems[r.system];
        const barW = 10;
        for (let b = 0; b < sys.level; b++) {
          const bx = r.x + 7 + b * (barW + 3);
          const by = r.y + 7;
          const isDamaged = b >= sys.level - sys.damage;
          const isPowered = !isDamaged && b < sys.power;
          ctx.fillStyle = isDamaged ? "#ef4444" : (sys.ionTimer > 0 ? "#38bdf8" : (isPowered ? "#4ade80" : "rgba(148, 163, 184, 0.35)"));
          ctx.fillRect(bx, by, barW, 5);
        }
        if (sys.mannedBy) {
          ctx.fillStyle = "#fde047";
          ctx.font = "800 10px system-ui, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText("★", r.x + r.w - 6, r.y + 12);
        }
      }

      // Brèche
      if (rs.breach) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(r.cx - 14, r.cy - 10);
        ctx.lineTo(r.cx + 2, r.cy + 2);
        ctx.lineTo(r.cx - 4, r.cy + 14);
        ctx.moveTo(r.cx + 2, r.cy + 2);
        ctx.lineTo(r.cx + 15, r.cy - 6);
        ctx.stroke();
      }

      // Incendie
      if (rs.fire > 0) {
        const flames = Math.ceil(rs.fire / 32);
        for (let f = 0; f < flames; f++) {
          const fx = r.x + 22 + f * 26;
          const fy = r.y + r.h - 20 + Math.sin(timeSec * 14 + f) * 3;
          ctx.fillStyle = f % 2 === 0 ? "rgba(249, 115, 22, 0.85)" : "rgba(250, 204, 21, 0.88)";
          ctx.beginPath();
          ctx.arc(fx, fy, 10 + Math.sin(timeSec * 18 + f) * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Dinosaure ennemi géant à droite en combat
    if (state.combat) {
      const c = state.combat;
      const ex = c.enemyX;
      const ey = c.enemyY;
      drawGiantDinoSilhouette(ctx, {
        cx: ex,
        cy: ey,
        scale: c.isBoss ? 1.0 : 0.82,
        facing: -1,
        walkPhase: state.walkPhase + 1.2,
        colorMain: c.colorMain,
        colorBelly: c.colorBelly,
        colorAccent: c.colorAccent,
        bodyType: c.bodyType,
        timeSec,
      });

      // Salles du dinosaure ennemi
      for (const er of c.rooms) {
        const rx = ex + er.rx - er.w * 0.5;
        const ry = ey + er.ry - er.h * 0.5;
        ctx.fillStyle = er.hp <= 0 ? "rgba(69, 10, 10, 0.9)" : "rgba(22, 16, 34, 0.88)";
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 2;
        ctx.fillRect(rx, ry, er.w, er.h);
        ctx.strokeRect(rx, ry, er.w, er.h);

        ctx.font = "700 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(er.icon, ex + er.rx, ey + er.ry - 4);
        ctx.font = "700 9px system-ui, sans-serif";
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(`${er.short} ${Math.max(0, Math.ceil(er.hp))}/${er.maxHp}`, ex + er.rx, ey + er.ry + 16);

        if (er.fire > 0) {
          ctx.fillStyle = "rgba(249, 115, 22, 0.8)";
          ctx.beginPath();
          ctx.arc(ex + er.rx + 12, ey + er.ry - 10, 8 + Math.sin(timeSec * 16) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, state, env) {
    const is25D = Boolean(typeof window !== "undefined" && window.Assemblage25DActive);

    // Murs extérieurs de la citadelle du Titanosaure
    ctx.save();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 4;
    for (const r of D.ROOMS) {
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }

    // Portes cliquables (ouvertes / fermées / sas)
    for (const d of D.DOORS) {
      const ds = state.doors[d.id];
      const open = ds && (ds.open || ds.tempOpenTimer > 0);
      ctx.save();
      ctx.translate(d.x, d.y);
      if (d.orient === "h") ctx.rotate(Math.PI * 0.5);
      if (open) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fillRect(-5, -14, 10, 28);
        ctx.fillStyle = d.airlock ? "#38bdf8" : "#4ade80";
        ctx.fillRect(-3, -14, 6, 6);
        ctx.fillRect(-3, 8, 6, 6);
      } else {
        ctx.fillStyle = d.airlock ? "#0284c7" : "#f59e0b";
        ctx.strokeStyle = "#090f1d";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-4, -14, 8, 28);
        ctx.strokeRect(-4, -14, 8, 28);
      }
      ctx.restore();
    }

    // Flèche d'ordre vert pour le dino sélectionné
    if (state.selectedCrewUid) {
      const sel = state.crew.find((c) => c.uid === state.selectedCrewUid);
      if (sel && sel.targetRoomId && sel.targetRoomId !== sel.roomId) {
        const tr = D.ROOM_BY_ID[sel.targetRoomId];
        if (tr) {
          ctx.strokeStyle = "rgba(74, 222, 128, 0.78)";
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(sel.x, sel.y);
          ctx.lineTo(tr.cx, tr.cy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // Petits dinosaures & abordeurs (en 2D)
    const mod = getActorCatalog();
    if (!is25D && mod && typeof mod.drawCrewDino === "function") {
      const units = state.crew.concat(state.boarders).sort((a, b) => a.y - b.y);
      for (const u of units) {
        mod.drawCrewDino(ctx, u, timeSec, { selected: u.uid === state.selectedCrewUid, showHud: true });
      }
    }

    // Barre de PV au-dessus de l'Alien dans la citadelle
    const alien = env && env.alien;
    if (alien) {
      const ratio = D.clamp(state.alienHp / state.alienMaxHp, 0, 1);
      ctx.fillStyle = "rgba(6, 10, 20, 0.8)";
      ctx.fillRect(alien.x - 18, alien.y - 34, 36, 5);
      ctx.fillStyle = state.alienHitFlash > 0 ? "#ffffff" : "#38bdf8";
      ctx.fillRect(alien.x - 18, alien.y - 34, 36 * ratio, 5);
    }

    // Drones ptérosaures actifs en orbite
    for (const dr of state.activeDrones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = dr.id === "drone_defense" ? "#38bdf8" : "#4ade80";
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Bouclier dôme du joueur
    if (state.shieldsCur > 0) {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.28 + state.shieldsCur * 0.12})`;
      ctx.lineWidth = 4 + state.shieldsCur * 1.5;
      ctx.beginPath();
      ctx.ellipse(25, 0, 275, 165, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bouclier dôme & cibles de l'ennemi
    if (state.combat) {
      const c = state.combat;
      if (c.shieldsCur > 0) {
        ctx.strokeStyle = `rgba(168, 85, 247, ${0.28 + c.shieldsCur * 0.12})`;
        ctx.lineWidth = 4 + c.shieldsCur * 1.5;
        ctx.beginPath();
        ctx.ellipse(c.enemyX, c.enemyY, c.isBoss ? 190 : 155, c.isBoss ? 128 : 108, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Réticules d'armes sur les salles ennemies
      state.weapons.forEach((slot, idx) => {
        if (!slot.targetRoomId) return;
        const tr = c.rooms.find((r) => r.id === slot.targetRoomId);
        if (!tr) return;
        const tx = c.enemyX + tr.rx + (idx - 0.5) * 10;
        const ty = c.enemyY + tr.ry;
        const ready = slot.charge >= (D.WEAPON_BY_ID[slot.weaponId]?.cooldown || 6);
        ctx.strokeStyle = ready ? "#fde047" : "#f87171";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx, ty, 14, 0, Math.PI * 2);
        ctx.moveTo(tx - 18, ty);
        ctx.lineTo(tx + 18, ty);
        ctx.moveTo(tx, ty - 18);
        ctx.lineTo(tx, ty + 18);
        ctx.stroke();
      });
    }

    // Projectiles, faisceaux & explosions (halo concentrique sans shadowBlur)
    for (const p of state.projectiles) {
      const r = p.kind === "missile" ? 6 : 4.5;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const bm of state.beams) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, bm.life / bm.maxLife);
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
      ctx.restore();
    }
    for (const ex of state.explosions) {
      const t = 1 - ex.life / ex.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, ex.life / ex.maxLife);
      ctx.strokeStyle = ex.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, 8 + t * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Popups flottants
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(4, 8, 16, 0.92)";
      ctx.lineWidth = 3.2;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  TF.ship = {
    getSpecies,
    createCrewInstance,
    generateSectorNodes,
    createInitialState,
    getRoomAt,
    isPointInsideCitadel,
    isWalkable,
    resolveTerrainConstraint,
    findRoomPath,
    addPopup,
    getUsedPower,
    getEffectiveReactorMax,
    getSystemEffectivePower,
    adjustSystemPower,
    enforcePowerBudget,
    updateShipSystems,
    drawWorldBefore,
    drawWorldAfter,
  };
})();
