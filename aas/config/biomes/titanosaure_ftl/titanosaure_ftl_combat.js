// Combat FTL, IA ennemie, armes, drones, sauts de secteur, boutiques & améliorations
(function () {
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});
  const D = TF.data;
  const S = TF.ship;

  function createEnemyFromType(typeId, sectorIndex) {
    const tpl = D.ENEMY_BY_ID[typeId] || D.ENEMY_TYPES[0];
    const scale = (D.SECTORS[sectorIndex] && D.SECTORS[sectorIndex].enemyScale) || 1.0;
    const maxHull = tpl.isBoss ? tpl.hull : Math.round(tpl.hull * scale);
    const shields = tpl.isBoss ? tpl.shields : Math.min(3, tpl.shields + (sectorIndex >= 2 ? 1 : 0));

    const rooms = tpl.rooms.map((rid) => {
      const lay = D.ENEMY_ROOM_LAYOUT[rid] || D.ENEMY_ROOM_LAYOUT.weapons;
      const maxHp = rid === "shields" ? Math.max(2, shields * 2) : (rid === "weapons" ? 3 : 2);
      return {
        id: rid,
        name: lay.name,
        short: lay.short,
        icon: lay.icon,
        rx: lay.rx,
        ry: lay.ry,
        w: lay.w,
        h: lay.h,
        hp: maxHp,
        maxHp,
        fire: 0,
        ionTimer: 0,
        repairProg: 0,
      };
    });

    const weapons = tpl.weapons.map((wid) => {
      const w = D.WEAPON_BY_ID[wid] || D.WEAPONS[0];
      return {
        weaponId: w.id,
        charge: w.cooldown * 0.25,
        cooldown: w.cooldown * (tpl.isBoss ? 0.92 : 1.08),
      };
    });

    return {
      typeId: tpl.id,
      name: tpl.name,
      icon: tpl.icon,
      isBoss: Boolean(tpl.isBoss),
      bodyType: tpl.bodyType,
      colorMain: tpl.colorMain,
      colorBelly: tpl.colorBelly,
      colorAccent: tpl.colorAccent,
      enemyX: 435,
      enemyY: 0,
      hull: maxHull,
      maxHull,
      shieldsCur: shields,
      shieldsMax: shields,
      shieldCharge: 0,
      evasion: tpl.evasion + sectorIndex * 2,
      rooms,
      weapons,
      boarderSent: false,
      hasBoarder: Boolean(tpl.hasBoarder),
      boarderTimer: 6.5,
      scrapReward: Math.round((tpl.scrapMin + tpl.scrapMax) * 0.5 * scale),
    };
  }

  function startCombat(state, enemyTypeId) {
    const sec = state.sectorIndex;
    let tid = enemyTypeId;
    if (!tid) {
      const pool = D.ENEMY_TYPES.filter((e) => !e.isBoss);
      tid = pool[Math.floor(Math.random() * pool.length)].id;
    }
    state.combat = createEnemyFromType(tid, sec);
    state.ftlCharge = 0;
    state.aimingSlot = -1;
    for (const slot of state.weapons) {
      if (!state.combat.rooms.some((r) => r.id === slot.targetRoomId)) {
        slot.targetRoomId = state.combat.rooms[0].id;
      }
    }
    S.addPopup(state, 0, -90, `⚔️ ${state.combat.name} en vue !`, "#f87171");
  }

  function getWeaponPowerUsed(state) {
    let used = 0;
    const cap = S.getSystemEffectivePower(state, "weapons");
    const active = [];
    for (const slot of state.weapons) {
      const w = D.WEAPON_BY_ID[slot.weaponId];
      if (!w) continue;
      if (used + w.powerCost <= cap) {
        used += w.powerCost;
        active.push(true);
      } else {
        active.push(false);
      }
    }
    return active;
  }

  function armWeapon(state, slotIdx) {
    if (!state.combat) return false;
    const slot = state.weapons[slotIdx];
    const w = slot && D.WEAPON_BY_ID[slot.weaponId];
    if (!w) return false;
    const activeFlags = getWeaponPowerUsed(state);
    if (!activeFlags[slotIdx]) {
      D.playSound("error");
      return false;
    }
    state.aimingSlot = state.aimingSlot === slotIdx ? -1 : slotIdx;
    D.playSound("click");
    return true;
  }

  function firePlayerWeapon(state, slotIdx, roomId) {
    const c = state.combat;
    if (!c) return false;
    const slot = state.weapons[slotIdx];
    const w = slot && D.WEAPON_BY_ID[slot.weaponId];
    if (!w) return false;
    const activeFlags = getWeaponPowerUsed(state);
    if (!activeFlags[slotIdx] || slot.charge < w.cooldown) return false;
    if (w.missileCost > 0 && state.missiles < w.missileCost) {
      D.playSound("error");
      S.addPopup(state, -40, 60, "Plus d'Épines !", "#f87171");
      return false;
    }

    const tr = c.rooms.find((r) => r.id === roomId) || c.rooms[0];
    slot.targetRoomId = tr.id;
    slot.charge = 0;
    if (w.missileCost > 0) state.missiles -= w.missileCost;

    if (w.kind === "beam") {
      D.playSound("ion");
      state.beams.push({
        x1: 20,
        y1: 72,
        x2: c.enemyX + tr.rx,
        y2: c.enemyY + tr.ry,
        color: w.color,
        life: 0.4,
        maxLife: 0.4,
      });
      resolveEnemyHit(state, w, tr);
    } else {
      D.playSound(w.kind === "ion" ? "ion" : (w.kind === "missile" ? "missile" : "laser"));
      for (let i = 0; i < (w.shots || 1); i++) {
        state.projectiles.push({
          fromPlayer: true,
          kind: w.kind,
          weaponId: w.id,
          targetRoomId: tr.id,
          x: 20 - i * 16,
          y: 66 + (i - 0.5) * 10,
          tx: c.enemyX + tr.rx,
          ty: c.enemyY + tr.ry,
          speed: w.kind === "missile" ? 420 : 560,
          color: w.color,
        });
      }
    }
    return true;
  }

  function targetEnemyRoom(state, roomId) {
    if (!state.combat) return false;
    if (state.aimingSlot >= 0) {
      const idx = state.aimingSlot;
      state.aimingSlot = -1;
      const slot = state.weapons[idx];
      if (!slot) return false;
      slot.targetRoomId = roomId;
      const w = D.WEAPON_BY_ID[slot.weaponId];
      if (w && slot.charge >= w.cooldown) {
        firePlayerWeapon(state, idx, roomId);
      } else {
        D.playSound("click");
      }
      return true;
    }
    // Si aucune arme en visée, cibler avec toutes les armes prêtes ou la 1ère
    let fired = false;
    state.weapons.forEach((slot, idx) => {
      const w = D.WEAPON_BY_ID[slot.weaponId];
      if (w && slot.charge >= w.cooldown) {
        if (firePlayerWeapon(state, idx, roomId)) fired = true;
      }
    });
    if (!fired && state.weapons[0]) {
      state.weapons[0].targetRoomId = roomId;
      D.playSound("click");
    }
    return true;
  }

  function resolveEnemyHit(state, w, room) {
    const c = state.combat;
    if (!c) return;
    const tx = c.enemyX + room.rx;
    const ty = c.enemyY + room.ry;

    if (w.kind !== "beam" && Math.random() * 100 < c.evasion) {
      S.addPopup(state, tx, ty - 14, "ESQUIVÉ !", "#cbd5e1");
      return;
    }

    if (!w.shieldPierce && c.shieldsCur > 0) {
      if (w.kind === "beam") {
        S.addPopup(state, tx, ty - 14, "Bloqué par bouclier", "#c084fc");
        return;
      }
      c.shieldsCur -= 1;
      D.playSound("shieldHit");
      state.explosions.push({ x: tx - 40, y: ty, color: "#a855f7", life: 0.28, maxLife: 0.28 });
      if (w.ionDamage > 0) {
        const shRoom = c.rooms.find((r) => r.id === "shields");
        if (shRoom) shRoom.ionTimer = Math.max(shRoom.ionTimer, 6.5);
        S.addPopup(state, tx, ty - 18, "ION BOUCLIER !", "#38bdf8");
      }
      return;
    }

    // Touche la salle et la coque ennemie
    D.playSound("hullHit");
    state.explosions.push({ x: tx, y: ty, color: w.color, life: 0.35, maxLife: 0.35 });

    if (w.damage > 0) {
      c.hull = Math.max(0, c.hull - w.damage);
      S.addPopup(state, tx, ty - 16, `-${w.damage}`, "#fde047");
    }
    if (w.sysDamage > 0 && room.hp > 0) {
      room.hp = Math.max(0, room.hp - w.sysDamage);
      if (room.id === "shields") {
        c.shieldsMax = Math.floor(room.hp / 2);
        c.shieldsCur = Math.min(c.shieldsCur, c.shieldsMax);
      }
    }
    if (w.ionDamage > 0) {
      room.ionTimer = Math.max(room.ionTimer, 7.5);
      S.addPopup(state, tx, ty - 22, "IONISÉ !", "#38bdf8");
    }
    if (Math.random() < (w.fireChance || 0)) {
      room.fire = Math.min(100, room.fire + 55);
      S.addPopup(state, tx, ty + 14, "🔥 FEU !", "#fb923c");
    }
  }

  function resolvePlayerHit(state, w) {
    const r = D.ROOMS[Math.floor(Math.random() * D.ROOMS.length)];
    if (Math.random() * 100 < state.evasion) {
      S.addPopup(state, r.cx, r.cy - 12, "ESQUIVÉ !", "#4ade80");
      return;
    }

    if (!w.shieldPierce && state.shieldsCur > 0) {
      state.shieldsCur -= 1;
      D.playSound("shieldHit");
      state.explosions.push({ x: 180, y: r.cy, color: "#38bdf8", life: 0.3, maxLife: 0.3 });
      if (w.ionDamage > 0) {
        state.systems.shields.ionTimer = Math.max(state.systems.shields.ionTimer, 6.0);
        S.enforcePowerBudget(state);
        S.addPopup(state, 180, r.cy - 18, "Boucliers ionisés !", "#38bdf8");
      }
      return;
    }

    D.playSound("hullHit");
    state.shakeTimer = 0.25;
    state.shakeIntensity = 7;
    state.explosions.push({ x: r.cx, y: r.cy, color: w.color, life: 0.38, maxLife: 0.38 });

    if (w.damage > 0) {
      state.hull = Math.max(0, state.hull - w.damage);
      S.addPopup(state, r.cx, r.cy - 16, `-${w.damage} Coque`, "#f87171");
    }
    if (r.system && state.systems[r.system] && w.sysDamage > 0) {
      const sys = state.systems[r.system];
      if (sys.damage < sys.level) {
        sys.damage = Math.min(sys.level, sys.damage + 1);
        S.enforcePowerBudget(state);
      }
    }
    if (w.ionDamage > 0 && r.system && state.systems[r.system]) {
      state.systems[r.system].ionTimer = Math.max(state.systems[r.system].ionTimer, 6.5);
      S.enforcePowerBudget(state);
    }
    if (Math.random() < (w.fireChance || 0)) {
      state.roomsState[r.id].fire = Math.min(100, state.roomsState[r.id].fire + 60);
      S.addPopup(state, r.cx, r.cy + 14, "🔥 INCENDIE !", "#fb923c");
    }
    if (Math.random() < (w.breachChance || 0)) {
      state.roomsState[r.id].breach = true;
      S.addPopup(state, r.cx, r.cy + 24, "💨 BRÈCHE !", "#38bdf8");
    }
  }

  function launchDrone(state, droneId) {
    const def = D.DRONE_BY_ID[droneId];
    if (!def) return false;
    const cap = S.getSystemEffectivePower(state, "drones");
    const used = state.activeDrones.reduce((acc, d) => acc + (D.DRONE_BY_ID[d.id]?.powerCost || 1), 0);
    if (state.drones <= 0 || used + def.powerCost > cap) {
      D.playSound("error");
      return false;
    }
    state.drones -= 1;
    state.activeDrones.push({
      id: def.id,
      x: -108,
      y: -140,
      angle: Math.random() * Math.PI * 2,
      cd: 0.5,
      timer: 28,
    });
    D.playSound("click");
    S.addPopup(state, -108, -60, `${def.icon} Déployé`, "#a78bfa");
    return true;
  }

  function updateCombat(state, dt, timeSec, env) {
    if (state.gameOver) return;

    // Charge des armes du joueur
    const activeFlags = getWeaponPowerUsed(state);
    const manBonus = state.systems.weapons.mannedBy ? 1 + state.systems.weapons.mannedBy.bonus : 1;
    state.weapons.forEach((slot, idx) => {
      const w = D.WEAPON_BY_ID[slot.weaponId];
      if (!w) return;
      if (activeFlags[idx]) {
        slot.charge = Math.min(w.cooldown, slot.charge + dt * manBonus);
        if (state.combat && slot.autoFire && slot.charge >= w.cooldown) {
          firePlayerWeapon(state, idx, slot.targetRoomId || state.combat.rooms[0].id);
        }
      } else {
        slot.charge = Math.max(0, slot.charge - dt * 1.4);
      }
    });

    // Mise à jour des drones actifs
    for (let i = state.activeDrones.length - 1; i >= 0; i--) {
      const dr = state.activeDrones[i];
      dr.timer -= dt;
      dr.cd = Math.max(0, dr.cd - dt);
      dr.angle += dt * 1.8;
      dr.x = Math.cos(dr.angle) * 235;
      dr.y = Math.sin(dr.angle) * 140;

      if (dr.id === "drone_defense" && dr.cd <= 0) {
        const inc = state.projectiles.find((p) => !p.fromPlayer && p.kind === "missile");
        if (inc) {
          state.beams.push({ x1: dr.x, y1: dr.y, x2: inc.x, y2: inc.y, color: "#38bdf8", life: 0.25, maxLife: 0.25 });
          state.explosions.push({ x: inc.x, y: inc.y, color: "#38bdf8", life: 0.3, maxLife: 0.3 });
          state.projectiles.splice(state.projectiles.indexOf(inc), 1);
          dr.cd = 2.6;
          D.playSound("ion");
        }
      } else if (dr.id === "drone_reparateur" && dr.cd <= 0) {
        const dmgSysId = Object.keys(state.systems).find((sid) => state.systems[sid].damage > 0);
        if (dmgSysId) {
          state.systems[dmgSysId].damage -= 1;
          dr.cd = 3.5;
          const rm = D.ROOM_BY_ID[D.SYSTEMS_CONFIG[dmgSysId].roomId];
          if (rm) S.addPopup(state, rm.cx, rm.cy - 12, "🔧 Drone", "#4ade80");
        } else {
          const br = D.ROOMS.find((r) => state.roomsState[r.id].breach);
          if (br) {
            state.roomsState[br.id].breach = false;
            dr.cd = 3.2;
          }
        }
      }

      if (dr.timer <= 0) state.activeDrones.splice(i, 1);
    }

    // Projectiles en vol
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (dist <= step + 8) {
        const w = D.WEAPON_BY_ID[p.weaponId] || D.WEAPONS[0];
        if (p.fromPlayer && state.combat) {
          const tr = state.combat.rooms.find((r) => r.id === p.targetRoomId) || state.combat.rooms[0];
          resolveEnemyHit(state, w, tr);
        } else if (!p.fromPlayer) {
          resolvePlayerHit(state, w);
        }
        state.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }

    const c = state.combat;
    if (!c) return;

    // Régénération bouclier & réparations ennemies
    const shRoom = c.rooms.find((r) => r.id === "shields");
    const shMax = shRoom && shRoom.ionTimer <= 0 ? Math.floor(shRoom.hp / 2) : 0;
    c.shieldsMax = shMax;
    if (c.shieldsCur > shMax) c.shieldsCur = shMax;
    if (c.shieldsCur < shMax) {
      c.shieldCharge += dt * 0.4;
      if (c.shieldCharge >= 1) {
        c.shieldCharge = 0;
        c.shieldsCur += 1;
      }
    }

    // Dégâts de feu sur l'ennemi + réparation lente
    for (const er of c.rooms) {
      if (er.ionTimer > 0) er.ionTimer = Math.max(0, er.ionTimer - dt);
      if (er.fire > 0) {
        er.fire = Math.max(0, er.fire - 5 * dt);
        if (Math.random() < 0.08 * dt && er.hp > 0) er.hp -= 1;
      } else if (er.hp < er.maxHp) {
        er.repairProg += dt * 0.14;
        if (er.repairProg >= 1) {
          er.repairProg = 0;
          er.hp += 1;
        }
      }
    }

    // Esquive ennemie dépend du pilotage & moteurs intacts
    const ep = c.rooms.find((r) => r.id === "pilot");
    const ee = c.rooms.find((r) => r.id === "engines");
    c.evasion = (ep && ep.hp > 0 && ee && ee.hp > 0) ? (10 + state.sectorIndex * 3) : 0;

    // Tir des armes ennemies (si salle armes intacte)
    const ew = c.rooms.find((r) => r.id === "weapons");
    const ewActive = ew && ew.hp > 0 && ew.ionTimer <= 0;
    for (const slot of c.weapons) {
      if (ewActive) {
        slot.charge += dt * (0.75 + 0.25 * (ew.hp / Math.max(1, ew.maxHp)));
        if (slot.charge >= slot.cooldown) {
          slot.charge = 0;
          const w = D.WEAPON_BY_ID[slot.weaponId] || D.WEAPONS[0];
          const tr = D.ROOMS[Math.floor(Math.random() * D.ROOMS.length)];
          if (w.kind === "beam") {
            state.beams.push({ x1: c.enemyX - 20, y1: 12, x2: tr.cx, y2: tr.cy, color: w.color, life: 0.35, maxLife: 0.35 });
            resolvePlayerHit(state, w);
          } else {
            D.playSound(w.kind === "missile" ? "missile" : "laser");
            for (let s = 0; s < (w.shots || 1); s++) {
              state.projectiles.push({
                fromPlayer: false,
                kind: w.kind,
                weaponId: w.id,
                x: c.enemyX - 30 + s * 14,
                y: 12 + (s - 0.5) * 10,
                tx: tr.cx,
                ty: tr.cy,
                speed: w.kind === "missile" ? 390 : 510,
                color: w.color,
              });
            }
          }
        }
      }
    }

    // Abordeur pirate lancé par l'ennemi
    if (c.hasBoarder && !c.boarderSent) {
      c.boarderTimer -= dt;
      if (c.boarderTimer <= 0) {
        c.boarderSent = true;
        const dropRoom = D.ROOMS[Math.floor(Math.random() * D.ROOMS.length)];
        const pirate = S.createCrewInstance(state, "tf_raptor_abordeur", dropRoom.id);
        state.boarders.push(pirate);
        S.addPopup(state, dropRoom.cx, dropRoom.cy - 18, "🏴‍☠️ Abordage !", "#ef4444");
      }
    }

    // Victoire sur l'ennemi !
    if (c.hull <= 0) {
      const wasBoss = c.isBoss;
      const scrap = c.scrapReward;
      const fuelGain = 1 + (Math.random() < 0.65 ? 1 : 0);
      const misGain = Math.random() < 0.6 ? 2 : 1;
      state.scrap += scrap;
      state.fuel += fuelGain;
      state.missiles += misGain;
      state.kills += 1;
      state.combat = null;
      state.projectiles = [];
      state.aimingSlot = -1;
      state.ftlCharge = 1;

      const curNode = state.sectorMap.nodes.find((n) => n.id === state.sectorMap.currentNodeId);
      if (curNode) curNode.cleared = true;

      D.playSound("victory");
      S.addPopup(state, 0, -80, `🏆 Victoire ! +${scrap} 🦴 +${fuelGain} 🌿`, "#fde047");
      if (env && typeof env.grantMissionReward === "function") {
        env.grantMissionReward(wasBoss ? 3 : 1);
      }

      if (wasBoss) {
        state.gameOver = true;
        state.victory = true;
        state.modalOpen = "gameover";
      }
    }
  }

  function makeShopStock(state) {
    const rng = D.makeRng(state.seed + state.beaconsVisited * 97);
    const wPool = D.WEAPONS.slice().sort(() => rng() - 0.5).slice(0, 2);
    const crewIds = ["tf_rexy_mecano", "tf_bronto_pompier", "tf_velo_pilote", "tf_ankylo_garde", "tf_stego_artilleur", "tf_para_soigneur"];
    const recruitId = crewIds[Math.floor(rng() * crewIds.length)];
    return {
      weapons: wPool.map((w) => ({ id: w.id, sold: false })),
      droneId: rng() < 0.5 ? "drone_defense" : "drone_reparateur",
      droneSold: false,
      recruitId,
      recruitSold: false,
    };
  }

  function jumpToNode(state, nodeId, env) {
    if (state.gameOver) return false;
    if (state.combat && state.ftlCharge < 1) {
      D.playSound("error");
      return false;
    }
    const curNode = state.sectorMap.nodes.find((n) => n.id === state.sectorMap.currentNodeId);
    const nextNode = state.sectorMap.nodes.find((n) => n.id === nodeId);
    if (!curNode || !nextNode || !curNode.links.includes(nodeId)) return false;
    if (state.fuel <= 0) {
      // Saut de secours possible avec 10 fossiles ou à sec avec risque
      if (state.scrap >= 12) {
        state.scrap -= 12;
      } else {
        state.hull = Math.max(1, state.hull - 3);
      }
    } else {
      state.fuel -= 1;
    }

    D.playSound("jump");
    state.jumpFlash = 1.0;
    state.combat = null;
    state.projectiles = [];
    state.beams = [];
    state.activeDrones = [];
    state.sectorMap.currentNodeId = nextNode.id;
    state.stormX = Math.min(0.85, state.stormX + 0.14);
    state.beaconsVisited += 1;

    const alreadyVisited = nextNode.visited;
    nextNode.visited = true;

    // Sortie vers le secteur suivant ?
    if (nextNode.type === "exit" && !alreadyVisited) {
      if (state.sectorIndex < D.SECTORS.length - 1) {
        state.sectorIndex += 1;
        state.stormX = -0.08;
        state.scrap += 15;
        state.sectorMap = S.generateSectorNodes(state.sectorIndex, state.seed + state.sectorIndex * 331);
        state.modalOpen = null;
        if (env && typeof env.grantMissionReward === "function") env.grantMissionReward(2);
        S.addPopup(state, 0, -90, `🌍 ${D.SECTORS[state.sectorIndex].name} !`, "#38bdf8");
        return true;
      }
    }

    // Vague de tempête si le nœud est rattrapé
    if (nextNode.x <= state.stormX && nextNode.type !== "boss") {
      state.modalOpen = null;
      startCombat(state, "allo_eclaireur");
      return true;
    }

    if (alreadyVisited) {
      state.modalOpen = null;
      return true;
    }

    if (nextNode.type === "combat") {
      state.modalOpen = null;
      startCombat(state);
    } else if (nextNode.type === "boss") {
      state.modalOpen = "event";
      state.activeEvent = D.EVENTS.find((e) => e.id === "ev_boss_warning");
    } else if (nextNode.type === "shop") {
      state.shopStock = makeShopStock(state);
      state.modalOpen = "shop";
    } else {
      // event ou distress
      const normalEvents = D.EVENTS.filter((e) => e.id !== "ev_boss_warning");
      const ev = normalEvents[Math.floor(Math.random() * normalEvents.length)];
      state.activeEvent = ev;
      state.modalOpen = "event";
    }
    return true;
  }

  function isEventChoiceAvailable(state, ch) {
    if (ch.reqCrew) {
      return state.crew.some((c) => c.hp > 0 && c.speciesId === ch.reqCrew);
    }
    if (ch.reqSystem) {
      const sys = state.systems[ch.reqSystem.id];
      return Boolean(sys && sys.level >= ch.reqSystem.min);
    }
    if (ch.reqResource) {
      return (state[ch.reqResource.key] || 0) >= ch.reqResource.min;
    }
    return true;
  }

  function resolveEventChoice(state, idx, env) {
    const ev = state.activeEvent;
    if (!ev || !ev.choices[idx]) return null;
    const ch = ev.choices[idx];
    if (!isEventChoiceAvailable(state, ch)) {
      D.playSound("error");
      return null;
    }

    const r = ch.rewards || {};
    if (r.scrap) state.scrap = Math.max(0, state.scrap + r.scrap);
    if (r.fuel) state.fuel = Math.max(0, state.fuel + r.fuel);
    if (r.missiles) state.missiles = Math.max(0, state.missiles + r.missiles);
    if (r.drones) state.drones = Math.max(0, state.drones + r.drones);
    if (r.hull) state.hull = D.clamp(state.hull + r.hull, 1, state.maxHull);
    if (r.reactorMax) state.reactorMax = Math.min(18, state.reactorMax + r.reactorMax);
    if (r.healAllCrew) {
      for (const cr of state.crew) cr.hp = cr.maxHp;
      state.alienHp = state.alienMaxHp;
    }
    if (r.recruitRandom && state.crew.length < 6) {
      const ids = ["tf_rexy_mecano", "tf_bronto_pompier", "tf_velo_pilote", "tf_ankylo_garde", "tf_stego_artilleur", "tf_para_soigneur"];
      const pick = ids[Math.floor(Math.random() * ids.length)];
      state.crew.push(S.createCrewInstance(state, pick, "reactor"));
    }
    if (r.randomWeapon && state.weapons.length < 3) {
      const w = D.WEAPONS[Math.floor(Math.random() * D.WEAPONS.length)];
      state.weapons.push({ weaponId: w.id, charge: w.cooldown, autoFire: false, targetRoomId: "shields" });
    }

    D.playSound("click");
    const outcome = ch.outcome;
    state.activeEvent = null;
    state.modalOpen = null;

    if (ch.triggerBoss) {
      startCombat(state, "boss_trex_chronos");
    } else if (ch.triggerCombat) {
      startCombat(state);
    } else if (env && typeof env.showToast === "function") {
      env.showToast(outcome, { duration: 3400 });
    }
    return outcome;
  }

  function buyShopItem(state, action, payload) {
    if (action === "repair2") {
      if (state.scrap < 6 || state.hull >= state.maxHull) { D.playSound("error"); return false; }
      state.scrap -= 6;
      state.hull = Math.min(state.maxHull, state.hull + 3);
      D.playSound("repair");
      return true;
    }
    if (action === "fuel") {
      if (state.scrap < 5) { D.playSound("error"); return false; }
      state.scrap -= 5; state.fuel += 2;
      D.playSound("click"); return true;
    }
    if (action === "missile") {
      if (state.scrap < 6) { D.playSound("error"); return false; }
      state.scrap -= 6; state.missiles += 2;
      D.playSound("click"); return true;
    }
    if (action === "dronePart") {
      if (state.scrap < 8) { D.playSound("error"); return false; }
      state.scrap -= 8; state.drones += 2;
      D.playSound("click"); return true;
    }
    if (action === "weapon" && state.shopStock) {
      const item = state.shopStock.weapons[payload];
      const w = item && D.WEAPON_BY_ID[item.id];
      if (!item || item.sold || !w || state.scrap < w.price || state.weapons.length >= 3) {
        D.playSound("error"); return false;
      }
      state.scrap -= w.price;
      item.sold = true;
      state.weapons.push({ weaponId: w.id, charge: w.cooldown, autoFire: false, targetRoomId: "shields" });
      D.playSound("victory");
      return true;
    }
    if (action === "droneSchematic" && state.shopStock) {
      const dr = D.DRONE_BY_ID[state.shopStock.droneId];
      if (!dr || state.shopStock.droneSold || state.scrap < dr.price || state.droneSchematics.includes(dr.id)) {
        D.playSound("error"); return false;
      }
      state.scrap -= dr.price;
      state.shopStock.droneSold = true;
      state.droneSchematics.push(dr.id);
      D.playSound("victory");
      return true;
    }
    if (action === "recruit" && state.shopStock) {
      const sp = S.getSpecies(state.shopStock.recruitId);
      const cost = sp.cost || 30;
      if (state.shopStock.recruitSold || state.scrap < cost || state.crew.length >= 6) {
        D.playSound("error"); return false;
      }
      state.scrap -= cost;
      state.shopStock.recruitSold = true;
      state.crew.push(S.createCrewInstance(state, sp.id, "reactor"));
      D.playSound("victory");
      return true;
    }
    return false;
  }

  function buyUpgrade(state, kind) {
    if (kind === "reactor") {
      const cost = 20 + Math.max(0, state.reactorMax - 8) * 5;
      if (state.reactorMax >= 18 || state.scrap < cost) { D.playSound("error"); return false; }
      state.scrap -= cost;
      state.reactorMax += 1;
      D.playSound("repair");
      return true;
    }
    if (kind === "hullPatch") {
      if (state.hull >= state.maxHull || state.scrap < 10) { D.playSound("error"); return false; }
      state.scrap -= 10;
      state.hull = Math.min(state.maxHull, state.hull + 4);
      D.playSound("repair");
      return true;
    }
    const cfg = D.SYSTEMS_CONFIG[kind];
    const sys = state.systems[kind];
    if (!cfg || !sys || sys.level >= cfg.maxCap) { D.playSound("error"); return false; }
    const cost = cfg.upgradeCosts[sys.level] || 40;
    if (state.scrap < cost) { D.playSound("error"); return false; }
    state.scrap -= cost;
    sys.level += 1;
    D.playSound("repair");
    return true;
  }

  TF.combat = {
    createEnemyFromType,
    startCombat,
    getWeaponPowerUsed,
    armWeapon,
    firePlayerWeapon,
    targetEnemyRoom,
    launchDrone,
    updateCombat,
    jumpToNode,
    isEventChoiceAvailable,
    resolveEventChoice,
    buyShopItem,
    buyUpgrade,
  };
})();
