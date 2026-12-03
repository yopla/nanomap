// Système de combat, armes (6), stratagèmes (6), objectifs, renforts et extraction par ptérodactyle géant.
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});

  function getWeaponById(id) {
    return H.data.WEAPONS.find((w) => w.id === id) || H.data.WEAPONS[0];
  }

  function getCompanionMod() {
    return (typeof window !== "undefined" && window.AssemblageActors && window.AssemblageActors["poulpe_marcheur"]) || null;
  }

  function computeCompanionFollowPos(alien) {
    const ax = alien ? Number(alien.x) || 0 : 0;
    const ay = alien ? Number(alien.y) || 0 : 0;
    const facing = alien && Number.isFinite(alien.facing) ? alien.facing : 0;
    const sideAng = facing + Math.PI * 0.72;
    return {
      x: ax + Math.cos(sideAng) * 28,
      y: ay + Math.sin(sideAng) * 28,
    };
  }

  function ensureCompanion(state, env) {
    if (!state) return null;
    if (state.companion) return state.companion;
    const octMod = getCompanionMod();
    if (!octMod || typeof octMod.create !== "function") return null;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0, facing: 0 };
    const pos = computeCompanionFollowPos(alien);
    const oct = octMod.create(pos.x, pos.y, () => 0.5, {
      hp: 9999,
      scale: 0.45,
      speed: 320,
    });
    oct.isCompanion = true;
    oct.aimAngle = Number.isFinite(alien.facing) ? alien.facing : 0;
    oct.facing = oct.aimAngle;
    oct.aimHoldTimer = 0;
    oct.muzzleFlash = 0;
    oct.muzzleColor = "#ffb703";
    oct.hidden = false;
    if (typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
    state.companion = oct;
    return oct;
  }

  function snapCompanionToAlien(state, env) {
    const oct = ensureCompanion(state, env);
    if (!oct) return;
    const octMod = getCompanionMod();
    const alien = env && env.alien ? env.alien : { x: 0, y: 0, facing: 0 };
    const pos = computeCompanionFollowPos(alien);
    oct.x = pos.x;
    oct.y = pos.y;
    oct.vx = 0;
    oct.vy = 0;
    oct.hidden = false;
    if (Number.isFinite(alien.facing)) oct.facing = alien.facing;
    if (octMod && typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
  }

  function updateCompanion(state, dt, _timeSec, env) {
    const oct = ensureCompanion(state, env);
    if (!oct) return;
    const octMod = getCompanionMod();
    const alien = env && env.alien ? env.alien : { x: 0, y: 0, vx: 0, vy: 0, facing: 0 };

    const c = state.combat;
    const sh = state.shuttle;
    if (c && c.phase === "liftoff" && sh && sh.active) {
      const boardDur = sh.boardDuration || 0.42;
      if (sh.liftoffTimer >= boardDur * 0.55) {
        oct.hidden = true;
        oct.x = alien.x;
        oct.y = alien.y;
        oct.vx = 0;
        oct.vy = 0;
        return;
      }
    }
    const hd = state.hubDropoff;
    if (hd && hd.active) {
      if (hd.timer < hd.dropStart) {
        oct.hidden = true;
        oct.x = alien.x;
        oct.y = alien.y;
        oct.vx = 0;
        oct.vy = 0;
        return;
      }
      if (hd.timer < hd.dropEnd) {
        oct.hidden = false;
        return;
      }
    }
    oct.hidden = false;

    if (oct.aimHoldTimer > 0) oct.aimHoldTimer = Math.max(0, oct.aimHoldTimer - dt);
    if (oct.muzzleFlash > 0) oct.muzzleFlash = Math.max(0, oct.muzzleFlash - dt);

    const target = computeCompanionFollowPos(alien);
    const distFromAlien = Math.hypot(alien.x - oct.x, alien.y - oct.y);
    if (distFromAlien > 220) {
      oct.x = target.x;
      oct.y = target.y;
      oct.vx = 0;
      oct.vy = 0;
      if (octMod && typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
    } else {
      const dx = target.x - oct.x;
      const dy = target.y - oct.y;
      const dist = Math.hypot(dx, dy);
      let desiredVx = 0;
      let desiredVy = 0;
      if (dist > 2.5) {
        const alienSpd = Math.hypot(alien.vx || 0, alien.vy || 0);
        const maxSpd = Math.max(260, alienSpd * 1.35 + 140);
        const desiredSpd = Math.min(maxSpd, dist * 9.5);
        desiredVx = (dx / dist) * desiredSpd;
        desiredVy = (dy / dist) * desiredSpd;
      }
      const blend = H.clamp(dt * 14, 0, 1);
      oct.vx = H.lerp(oct.vx, desiredVx, blend);
      oct.vy = H.lerp(oct.vy, desiredVy, blend);
      oct.x += oct.vx * dt;
      oct.y += oct.vy * dt;

      // Évite de se superposer exactement sur l'alien tout en restant très proche
      const adx = oct.x - alien.x;
      const ady = oct.y - alien.y;
      const adist = Math.hypot(adx, ady);
      const minSep = 20;
      if (adist < minSep && adist > 0.001) {
        oct.x = alien.x + (adx / adist) * minSep;
        oct.y = alien.y + (ady / adist) * minSep;
      }

      if (H.map && typeof H.map.resolveEntityMapCollision === "function") {
        H.map.resolveEntityMapCollision(oct, state, { radius: oct.bodyR || 8.5 });
      }
    }

    const U = (typeof window !== "undefined" && window.AssemblageActors && window.AssemblageActors.utils) || {};
    const lerpAng = typeof U.lerpAngle === "function"
      ? U.lerpAngle
      : (a, b, t) => {
          const twoPi = Math.PI * 2;
          const diff = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
          return a + diff * t;
        };

    if (oct.aimHoldTimer > 0) {
      oct.facing = lerpAng(oct.facing, oct.aimAngle, H.clamp(dt * 20, 0, 1));
      oct.state = "attack";
    } else {
      oct.state = "patrol";
      const spd = Math.hypot(oct.vx, oct.vy);
      const targetFace = spd > 14
        ? Math.atan2(oct.vy, oct.vx)
        : (Number.isFinite(alien.facing) ? alien.facing : oct.facing);
      oct.facing = lerpAng(oct.facing, targetFace, H.clamp(dt * 10, 0, 1));
    }

    if (octMod && typeof octMod.updateLegs === "function") {
      octMod.updateLegs(oct, dt);
    }
    if (octMod && typeof octMod.updateEffects === "function") {
      octMod.updateEffects(dt);
    }
  }

  function getCompanionScreenPos(state, env) {
    const oct = state && state.companion;
    if (!oct || oct.hidden) return null;
    if (Number.isFinite(oct._screenX) && Number.isFinite(oct._screenY)) {
      return {
        x: oct._screenX,
        y: oct._screenY,
        scale: Number.isFinite(oct._screenScale) ? oct._screenScale : 1,
      };
    }
    if (env && typeof env.worldToScreen === "function") {
      const sp = env.worldToScreen(oct.x, oct.y);
      const zoom = Number(env.currentZoom) || 1;
      return {
        x: sp.x,
        y: sp.y - (oct.bodyHeight || 10) * zoom,
        scale: zoom,
      };
    }
    return null;
  }

  function drawCompanion(ctx, timeSec, state, env) {
    if (!state || !state.companion || state.companion.hidden) return;
    const oct = state.companion;
    const octMod = getCompanionMod();
    if (!octMod || typeof octMod.drawOne !== "function") return;
    if (env && typeof env.worldToScreen === "function") {
      const sp = env.worldToScreen(oct.x, oct.y);
      const zoom = Number(env.currentZoom) || 1;
      oct._screenX = sp.x;
      oct._screenY = sp.y - (oct.bodyHeight || 10) * zoom;
      oct._screenScale = zoom;
    }
    if (state.manualPaused && (state.mode === "mission" || state.mode === "training")) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 183, 3, 0.9)";
      ctx.fillStyle = "rgba(255, 183, 3, 0.14)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(oct.x, oct.y - (oct.bodyHeight || 10) * 0.45, Math.max(18, (oct.bodyR || 10) * 1.9), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    octMod.drawOne(ctx, oct, timeSec);
    if (oct.muzzleFlash > 0) {
      const a = H.clamp(oct.muzzleFlash / 0.11, 0, 1);
      const sc = Math.max(0.2, Number(oct.scale) || 0.45);
      const bob = Math.sin(timeSec * 4.5 + oct.phase) * 2.2 * sc;
      const mx = oct.x + Math.cos(oct.facing) * (oct.bodyR + 3.5);
      const my = oct.y - oct.bodyHeight + bob + Math.sin(oct.facing) * (oct.bodyR + 3.5);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = oct.muzzleColor || "#ffb703";
      ctx.beginPath();
      ctx.arc(mx, my, 6.2 * a + 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(mx, my, 3.0 * a + 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCompanion25D(ctx, projectPoint, eased, timeSec, state, _env) {
    if (!state || !state.companion || state.companion.hidden) return;
    const oct = state.companion;
    const octMod = getCompanionMod();
    if (!octMod || typeof octMod.draw25D !== "function") return;
    const bodyPt = projectPoint(oct.x, oct.y, oct.bodyHeight || 10);
    oct._screenX = bodyPt.x;
    oct._screenY = bodyPt.y;
    oct._screenScale = bodyPt.scale || 1;
    if (state.manualPaused && (state.mode === "mission" || state.mode === "training")) {
      const ringR = Math.max(18, (oct.bodyR || 10) * 1.9) * (bodyPt.scale || 1);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 183, 3, 0.9)";
      ctx.fillStyle = "rgba(255, 183, 3, 0.14)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(bodyPt.x, bodyPt.y, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    octMod.draw25D(ctx, oct, projectPoint, eased, timeSec);
    if (oct.muzzleFlash > 0) {
      const a = H.clamp(oct.muzzleFlash / 0.11, 0, 1);
      const sc = Math.max(0.2, Number(oct.scale) || 0.45);
      const bob = Math.sin(timeSec * 4.5 + oct.phase) * 2.2 * sc;
      const mx = oct.x + Math.cos(oct.facing) * (oct.bodyR + 3.5);
      const my = oct.y + Math.sin(oct.facing) * (oct.bodyR + 3.5);
      const pt = projectPoint(mx, my, oct.bodyHeight + bob);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = oct.muzzleColor || "#ffb703";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (6.2 * a + 2.2) * pt.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (3.0 * a + 1.0) * pt.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function getStratagemById(id) {
    if (id === H.data.EXTRACTION_STRATAGEM.id) return H.data.EXTRACTION_STRATAGEM;
    return H.data.STRATAGEMS.find((s) => s.id === id) || null;
  }

  function normalizeSelectedWeapons(state) {
    const validIds = new Set(H.data.WEAPONS.map((wp) => wp.id));
    let ids = Array.isArray(state.selectedWeaponIds)
      ? state.selectedWeaponIds.filter((id, i, arr) => validIds.has(id) && arr.indexOf(id) === i).slice(0, 2)
      : [];
    if (ids.length === 0) {
      const fallback = validIds.has(state.selectedWeaponId) ? state.selectedWeaponId : H.data.WEAPONS[0].id;
      ids = [fallback];
    }
    state.selectedWeaponIds = ids;
    const idx = Math.max(0, Math.min(ids.length - 1, Number(state.activeWeaponIdx) || 0));
    state.activeWeaponIdx = idx;
    state.selectedWeaponId = ids[idx];
    return ids;
  }

  function initMissionCombatState(state, env) {
    const ids = normalizeSelectedWeapons(state);
    state.activeWeaponIdx = 0;
    state.selectedWeaponId = ids[0];
    const weaponStates = ids.map((wid) => {
      const wp = getWeaponById(wid);
      return { id: wp.id, ammo: wp.magSize, heat: 0, overheated: false };
    });
    const firstState = weaponStates[0];
    state.combat = {
      phase: "hellpod_drop", // hellpod_drop | active | extracting | boarding | liftoff | victory | defeat
      dropTimer: 1.05,
      hp: 100,
      maxHp: 100,
      shield: 0,
      maxShield: 60,
      reinforcements: 3,
      invulnTimer: 1.5,
      ammo: firstState.ammo,
      reloading: false,
      reloadTimer: 0,
      heat: firstState.heat,
      overheated: firstState.overheated,
      weaponStates,
      fireCd: 0,
      aimAngle: 0,
      isFiring: false,
      autoFire: true,
      carryingBlackBox: false,
      stratCooldowns: [0, 0, 0, 0],
      breachSpawnTimer: 18,
      extractionWaveTimer: 0,
      extractionPromptShown: false,
      lastHitFlash: 0,
    };
    state.shuttle = {
      active: false,
      state: "idle", // idle | inbound | landed | liftoff
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      eta: 0,
      maxEta: 25,
      landTimer: 0,
      liftoffTimer: 0,
    };
    state.turrets.length = 0;
    state.shieldDomes.length = 0;
    state.fireZones.length = 0;
    state.beacons.length = 0;
    state.orbitalEffects.length = 0;
    state.playerProjectiles.length = 0;
    state.laserBeams.length = 0;
    state.stats = {
      kills: 0,
      objectivesDone: 0,
      deaths: 0,
      startTimeSec: (env && env.timeSec) || 0,
    };
    H.playSound("hellpod");
  }

  function initTrainingCombatState(state, env) {
    const ids = normalizeSelectedWeapons(state);
    const activeIdx = Math.max(0, Math.min(ids.length - 1, Number(state.activeWeaponIdx) || 0));
    state.activeWeaponIdx = activeIdx;
    state.selectedWeaponId = ids[activeIdx];
    const weaponStates = ids.map((wid) => {
      const wp = getWeaponById(wid);
      return { id: wp.id, ammo: wp.magSize, heat: 0, overheated: false };
    });
    const curState = weaponStates[activeIdx] || weaponStates[0];
    state.combat = {
      phase: "active",
      dropTimer: 0,
      hp: 100,
      maxHp: 100,
      shield: 0,
      maxShield: 60,
      reinforcements: 3,
      invulnTimer: 0,
      ammo: curState.ammo,
      reloading: false,
      reloadTimer: 0,
      heat: curState.heat,
      overheated: curState.overheated,
      weaponStates,
      fireCd: 0,
      aimAngle: 0,
      isFiring: false,
      autoFire: true,
      carryingBlackBox: false,
      stratCooldowns: [0, 0, 0, 0],
      breachSpawnTimer: 0,
      extractionWaveTimer: 0,
      extractionPromptShown: false,
      lastHitFlash: 0,
    };
    state.shuttle = null;
    state.monsters.length = 0;
    state.turrets.length = 0;
    state.shieldDomes.length = 0;
    state.fireZones.length = 0;
    state.beacons.length = 0;
    state.orbitalEffects.length = 0;
    state.playerProjectiles.length = 0;
    state.laserBeams.length = 0;
    state.armedStratagemIdx = -1;
    state.stratagemReadyIdx = -1;
    state.stratagemBuffer = [];
    state.stats = {
      kills: 0,
      objectivesDone: 0,
      deaths: 0,
      startTimeSec: (env && env.timeSec) || 0,
    };
  }

  function damageTrainingRock(state, rk, idx, dmg, opts, _env) {
    if (!state || !rk) return { hit: false, killed: false };
    const cleanDmg = Math.max(1, Math.round(dmg));
    rk.hp = Math.max(0, rk.hp - cleanDmg);
    rk.hitFlash = 0.14;
    rk.shakeTimer = 0.12;
    if (opts && opts.burnDuration > 0) {
      rk.burnTimer = Math.max(rk.burnTimer || 0, opts.burnDuration);
      rk.burnDps = Math.max(rk.burnDps || 0, opts.burnDps || 12);
    }
    if (rk.hp <= 0) {
      if (Array.isArray(state.trainingRocks) && idx >= 0 && idx < state.trainingRocks.length) {
        state.trainingRocks.splice(idx, 1);
      }
      state.trainingDestroyed = (state.trainingDestroyed || 0) + 1;
      state.orbitalEffects.push({
        kind: "boom",
        x: rk.x,
        y: rk.y,
        r: Math.max(32, rk.r * 1.9),
        life: 0.36,
        maxLife: 0.36,
        col: rk.rim || "#ffb703",
      });
      if (rk.size === "large" || rk.size === "giant") {
        H.playSound("explosion");
      } else {
        H.playSound("hit");
      }
      if (!Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue = [];
      state.trainingRespawnQueue.push({ size: rk.size || "medium", timer: 4.5 });
      return { hit: true, killed: true };
    }
    if (!(opts && opts.silentHit)) {
      H.playSound("hit");
    }
    return { hit: true, killed: false };
  }

  function isPointInShieldDome(state, wx, wy) {
    for (const sd of state.shieldDomes) {
      if (Math.hypot(wx - sd.x, wy - sd.y) <= sd.r) return true;
    }
    return false;
  }

  function damagePlayer(state, dmg, kx, ky, env) {
    const c = state.combat;
    if (!c || c.phase === "hellpod_drop" || c.phase === "liftoff" || c.phase === "victory" || c.phase === "defeat") return;
    if (c.invulnTimer > 0) return;

    H.playSound("hit");
    c.lastHitFlash = 0.35;
    let rem = Math.max(1, Math.round(dmg));
    if (c.shield > 0) {
      const absorbed = Math.min(c.shield, rem);
      c.shield -= absorbed;
      rem -= absorbed;
    }
    if (rem > 0) {
      c.hp = Math.max(0, c.hp - rem);
      c.invulnTimer = 0.25;
      if (env && typeof env.applyAlienKnockback === "function") {
        env.applyAlienKnockback(kx || 0, ky || 0, 26);
      }
    }

    if (c.hp <= 0) {
      c.deaths = (c.deaths || 0) + 1;
      state.stats.deaths++;
      if (c.reinforcements > 0) {
        c.reinforcements--;
        c.hp = c.maxHp;
        c.shield = 25;
        c.invulnTimer = 2.0;
        c.phase = "hellpod_drop";
        c.dropTimer = 0.95;
        H.playSound("hellpod");
        const dz = (state.world && state.world.dropZone) || state.dropZone || { x: 0, y: 0 };
        if (env && env.teleportAlien) env.teleportAlien(dz.x, dz.y);
        snapCompanionToAlien(state, env);
        if (env && env.showToast) env.showToast(`⚡ Renfort Hellpod déployé ! (${c.reinforcements} restant(s))`);
      } else {
        c.phase = "defeat";
        if (env && env.setGamePaused) env.setGamePaused("helldive_modal", true);
      }
    }
  }

  function spawnBreachWave(state, bx, by, count) {
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (!actorMod || !state.mission) return;
    if (
      state.mission.noMobs ||
      !Array.isArray(state.mission.monsterIds) ||
      state.mission.monsterIds.length === 0
    ) {
      return;
    }
    const isCheat = Boolean(state.mission.isCheat || state.mission.difficulty === 0);
    const effectiveCount = isCheat
      ? Math.min(1, Math.max(0, 5 - state.monsters.length))
      : count;
    if (effectiveCount <= 0) return;

    const roster = state.mission.monsterIds || ["hd_scarabee", "hd_eclaireur"];
    const nonBoss = roster.filter((id) => id !== "hd_titan");
    const pool = nonBoss.length > 0 ? nonBoss : roster;
    for (let i = 0; i < effectiveCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 30 + Math.random() * 60;
      const id = pool[Math.floor(Math.random() * pool.length)];
      const mon = actorMod.create(bx + Math.cos(a) * d, by + Math.sin(a) * d, Math.random, {
        actorId: id,
        alerted: true,
      });
      state.monsters.push(mon);
    }
  }

  function damageMonster(state, mon, idx, dmg, kx, ky, opts, env) {
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (!actorMod) return { hit: false, killed: false };
    const res = actorMod.applyDamageToOne(mon, dmg, kx, ky, opts);
    if (res.hit && env && typeof env.emitActorDamaged === "function") {
      env.emitActorDamaged({
        kind: mon.actorId,
        actorId: mon.actorId,
        x: mon.x,
        y: mon.y,
        dmg: res.damage || dmg,
        kx: kx || 0,
        ky: ky || 0,
        killed: res.killed,
        remote: false,
      });
    }
    if (res.killed) {
      state.monsters.splice(idx, 1);
      state.stats.kills++;
      if (env && typeof env.onActorKilled === "function") {
        env.onActorKilled(mon.actorId, mon.x, mon.y, { skipLoot: true });
      }
      if (mon.linkedObjectiveId && state.world) {
        const obj = state.world.objectives.find((o) => o.id === mon.linkedObjectiveId);
        if (obj && !obj.completed) {
          obj.completed = true;
          state.stats.objectivesDone++;
          H.playSound("objective");
          if (env && env.showToast) env.showToast(`✅ Objectif validé : ${obj.label}`);
          checkAllObjectivesCompleted(state, env);
        }
      }
    }
    return res;
  }

  function damageDestructibleObjectives(state, wx, wy, radius, dmg, env) {
    if (!state.world) return false;
    let hitAny = false;
    for (const obj of state.world.objectives) {
      if (obj.completed) continue;
      const isDestructible = obj.type === "seal_fissure" || obj.type === "destroy_geyser" || obj.type === "destroy_nests" || obj.type === "sabotage_turret";
      if (!isDestructible) continue;
      if (Math.hypot(wx - obj.x, wy - obj.y) <= obj.r + radius) {
        hitAny = true;
        obj.hp = Math.max(0, obj.hp - dmg);
        if (obj.hp <= 0) {
          obj.completed = true;
          state.stats.objectivesDone++;
          state.orbitalEffects.push({ kind: "boom", x: obj.x, y: obj.y, r: 90, life: 0.45, maxLife: 0.45, col: "#ff6b35" });
          H.playSound("explosion");
          H.playSound("objective");
          if (env && env.showToast) env.showToast(`✅ Menace neutralisée : ${obj.label}`);
          checkAllObjectivesCompleted(state, env);
        }
      }
    }
    return hitAny;
  }

  function checkAllObjectivesCompleted(state, env) {
    if (!state.world || !state.combat) return;
    if (state.highlightedStepId && state.highlightedStepId !== "__extraction__") {
      const sel = state.world.objectives.find((o) => o.id === state.highlightedStepId);
      if (sel && sel.completed) {
        state.highlightedStepId = "";
      }
    }
    const allDone = state.world.objectives.every((o) => o.completed);
    if (allDone && !state.combat.extractionPromptShown) {
      state.combat.extractionPromptShown = true;
      if (env && env.showToast) {
        env.showToast("🦅 Tous les objectifs accomplis ! Rejoignez la zone d'extraction !");
      }
    }
  }

  function explodeAt(state, wx, wy, radius, dmg, color, env, opts = null) {
    H.playSound("explosion");
    state.orbitalEffects.push({
      kind: "boom",
      x: wx,
      y: wy,
      r: radius,
      life: 0.45,
      maxLife: 0.45,
      col: color || "#ff5400",
    });
    const apOpts = Object.assign({ armorPiercing: true }, opts || {});
    for (let i = state.monsters.length - 1; i >= 0; i--) {
      const m = state.monsters[i];
      const d = Math.hypot(m.x - wx, m.y - wy);
      if (d <= radius + m.radius) {
        const falloff = 1 - Math.min(0.45, (d / Math.max(1, radius)) * 0.45);
        damageMonster(state, m, i, Math.round(dmg * falloff), m.x - wx, m.y - wy, apOpts, env);
      }
    }
    if (Array.isArray(state.trainingRocks)) {
      for (let i = state.trainingRocks.length - 1; i >= 0; i--) {
        const rk = state.trainingRocks[i];
        const d = Math.hypot(rk.x - wx, rk.y - wy);
        if (d <= radius + rk.r) {
          const falloff = 1 - Math.min(0.45, (d / Math.max(1, radius)) * 0.45);
          damageTrainingRock(state, rk, i, Math.round(dmg * falloff), apOpts, env);
        }
      }
    }
    damageDestructibleObjectives(state, wx, wy, radius, dmg, env);
  }

  function startReload(state) {
    const c = state.combat;
    if (!c || c.reloading) return;
    const w = getWeaponById(state.selectedWeaponId);
    if (w.isLaser || c.ammo >= w.magSize) return;
    c.reloading = true;
    c.reloadTimer = w.reloadTime;
    H.playSound("beep");
  }

  function switchWeapon(state, idx, _env) {
    if (!state || !Array.isArray(state.selectedWeaponIds)) return false;
    if (idx < 0 || idx >= state.selectedWeaponIds.length) return false;
    const c = state.combat;
    if (c) {
      if (!Array.isArray(c.weaponStates)) {
        c.weaponStates = state.selectedWeaponIds.map((wid) => {
          const wp = getWeaponById(wid);
          return { id: wp.id, ammo: wp.magSize, heat: 0, overheated: false };
        });
      }
      const prevIdx = Math.max(0, Math.min(state.selectedWeaponIds.length - 1, Number(state.activeWeaponIdx) || 0));
      const prevWp = getWeaponById(state.selectedWeaponIds[prevIdx]);
      c.weaponStates[prevIdx] = {
        id: prevWp.id,
        ammo: c.ammo,
        heat: c.heat,
        overheated: Boolean(c.overheated),
      };
      state.activeWeaponIdx = idx;
      state.selectedWeaponId = state.selectedWeaponIds[idx];
      const targetWp = getWeaponById(state.selectedWeaponId);
      let nextWs = c.weaponStates[idx];
      if (!nextWs || nextWs.id !== targetWp.id) {
        nextWs = { id: targetWp.id, ammo: targetWp.magSize, heat: 0, overheated: false };
        c.weaponStates[idx] = nextWs;
      }
      c.ammo = nextWs.ammo;
      c.heat = nextWs.heat;
      c.overheated = Boolean(nextWs.overheated);
      c.reloading = false;
      c.reloadTimer = 0;
      c.fireCd = 0;
    } else {
      state.activeWeaponIdx = idx;
      state.selectedWeaponId = state.selectedWeaponIds[idx];
    }
    H.playSound("beep");
    return true;
  }

  function fireWeapon(state, env, targetX, targetY, originOpts = null) {
    const c = state.combat;
    if (!c || c.phase === "hellpod_drop" || c.phase === "liftoff" || c.phase === "victory" || c.phase === "defeat") return false;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
    const w = getWeaponById(state.selectedWeaponId);

    const originX = originOpts && Number.isFinite(originOpts.x) ? originOpts.x : alien.x;
    const originY = originOpts && Number.isFinite(originOpts.y) ? originOpts.y : alien.y;
    const muzzleDist = originOpts && Number.isFinite(originOpts.muzzleOffset) ? originOpts.muzzleOffset : 18;
    const isCompanionShot = Boolean(originOpts && originOpts.isCompanion && state.companion);

    if (targetX !== undefined && targetY !== undefined) {
      c.aimAngle = Math.atan2(targetY - originY, targetX - originX);
    }
    if (isCompanionShot) {
      state.companion.aimAngle = c.aimAngle;
      state.companion.aimHoldTimer = 0.45;
    }

    if (w.isLaser) {
      if (c.overheated || c.fireCd > 0) return false;
      c.fireCd = 1 / w.fireRate;
      c.heat = Math.min(100, c.heat + 4.8);
      if (c.heat >= 100) {
        c.overheated = true;
        H.playSound("alarm");
      } else {
        H.playSound(w.sfx);
      }
      if (isCompanionShot) {
        state.companion.facing = c.aimAngle;
        state.companion.muzzleFlash = 0.11;
        state.companion.muzzleColor = w.color || "#ffb703";
      }
      // Instant hitscan laser ray
      const dx = Math.cos(c.aimAngle);
      const dy = Math.sin(c.aimAngle);
      let endX = originX + dx * w.range;
      let endY = originY + dy * w.range;
      let bestDist = w.range;
      let hitKind = "";
      let hitIdx = -1;

      for (let i = 0; i < state.monsters.length; i++) {
        const m = state.monsters[i];
        const rx = m.x - originX;
        const ry = m.y - originY;
        const proj = rx * dx + ry * dy;
        if (proj < 0 || proj > bestDist) continue;
        const perp = Math.abs(rx * dy - ry * dx);
        if (perp <= m.radius + 6) {
          bestDist = proj;
          hitKind = "monster";
          hitIdx = i;
        }
      }
      if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
        for (let i = 0; i < state.trainingRocks.length; i++) {
          const rk = state.trainingRocks[i];
          const rx = rk.x - originX;
          const ry = rk.y - originY;
          const proj = rx * dx + ry * dy;
          if (proj < 0 || proj > bestDist) continue;
          const perp = Math.abs(rx * dy - ry * dx);
          if (perp <= rk.r + 6) {
            bestDist = proj;
            hitKind = "rock";
            hitIdx = i;
          }
        }
      }
      endX = originX + dx * bestDist;
      endY = originY + dy * bestDist;
      const startYOffset = isCompanionShot ? (state.companion.bodyHeight || 10) * 0.7 : 0;
      state.laserBeams.push({ x1: originX + dx * muzzleDist, y1: originY - startYOffset + dy * muzzleDist, x2: endX, y2: endY, color: w.color, life: 0.09, maxLife: 0.09 });
      const tickDmg = Math.max(4, Math.round(w.damage / w.fireRate));
      if (hitKind === "monster" && hitIdx >= 0) {
        const m = state.monsters[hitIdx];
        damageMonster(state, m, hitIdx, tickDmg, dx, dy, { armorPiercing: false }, env);
      } else if (hitKind === "rock" && hitIdx >= 0) {
        const rk = state.trainingRocks[hitIdx];
        damageTrainingRock(state, rk, hitIdx, tickDmg, { silentHit: true }, env);
      } else {
        damageDestructibleObjectives(state, endX, endY, 16, tickDmg, env);
      }
      return true;
    }

    if (c.reloading || c.fireCd > 0) return false;
    if (c.ammo <= 0) {
      startReload(state);
      return false;
    }

    c.ammo--;
    c.fireCd = 1 / w.fireRate;
    H.playSound(w.sfx);
    if (isCompanionShot) {
      state.companion.facing = c.aimAngle;
      state.companion.muzzleFlash = 0.11;
      state.companion.muzzleColor = w.color || "#ffb703";
    }

    const mx = originX + Math.cos(c.aimAngle) * muzzleDist;
    const my = originY + Math.sin(c.aimAngle) * muzzleDist;
    const maxLife = w.range / Math.max(100, w.projSpeed);

    for (let p = 0; p < w.pellets; p++) {
      const a = c.aimAngle + (Math.random() - 0.5) * w.spread;
      state.playerProjectiles.push({
        x: mx,
        y: my,
        vx: Math.cos(a) * w.projSpeed,
        vy: Math.sin(a) * w.projSpeed,
        r: w.isFlame ? 9 : (w.explosiveRadius > 0 ? 7 : 4.5),
        dmg: w.damage,
        color: w.color,
        armorPiercing: w.armorPiercing,
        piercing: Boolean(w.piercing),
        explosiveRadius: w.explosiveRadius,
        burnDuration: w.burnDuration || 0,
        burnDps: w.burnDps || 0,
        isFlame: w.isFlame,
        life: maxLife,
        maxLife,
        hitIds: new Set(),
      });
    }

    if (c.ammo <= 0) {
      startReload(state);
    }
    return true;
  }

  function throwStratagemBeacon(state, slotIdx, targetX, targetY, env) {
    const c = state.combat;
    if (!c) return false;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

    if (slotIdx === 99) {
      // Extraction shuttle call-in
      if (!state.world || state.mode !== "mission" || !state.shuttle || state.shuttle.active) return false;
      const allDone = state.world.objectives.every((o) => o.completed);
      if (!allDone) {
        if (env && env.showToast) env.showToast("🔒 Terminez d'abord tous les objectifs !");
        return false;
      }
      const ex = state.world.extraction;
      if (Math.hypot(alien.x - ex.x, alien.y - ex.y) > ex.r + 35) {
        if (env && env.showToast) env.showToast("📍 Approchez-vous de la zone d'extraction !");
        return false;
      }
      c.phase = "extracting";
      c.extractionWaveTimer = 3.5;
      state.shuttle.active = true;
      state.shuttle.state = "inbound";
      state.shuttle.eta = H.data.EXTRACTION_STRATAGEM.callInTime;
      state.shuttle.maxEta = H.data.EXTRACTION_STRATAGEM.callInTime;
      state.shuttle.x = ex.x;
      state.shuttle.y = ex.y;
      H.playSound("beacon");
      H.playSound("alarm");
      if (env && env.showToast) env.showToast("🦅 Ptérodactyle géant en approche ! Tenez la zone pendant 25s !");
      state.stratagemReadyIdx = -1;
      state.armedStratagemIdx = -1;
      state.stratagemBuffer = [];
      return true;
    }

    const stratId = state.selectedStratagemIds[slotIdx];
    const strat = getStratagemById(stratId);
    if (!strat || c.stratCooldowns[slotIdx] > 0) return false;

    const dx = (targetX !== undefined ? targetX : alien.x + Math.cos(c.aimAngle) * 140) - alien.x;
    const dy = (targetY !== undefined ? targetY : alien.y + Math.sin(c.aimAngle) * 140) - alien.y;
    const d = Math.hypot(dx, dy);
    const clampedD = Math.min(240, Math.max(40, d));
    const ang = d > 1 ? Math.atan2(dy, dx) : c.aimAngle;
    let bx = alien.x + Math.cos(ang) * clampedD;
    let by = alien.y + Math.sin(ang) * clampedD;
    if (state.mode === "training" && H.map && H.map.HUB_RADIUS) {
      const maxR = H.map.HUB_RADIUS - 36;
      const distFromCenter = Math.hypot(bx, by);
      if (distFromCenter > maxR && distFromCenter > 0.001) {
        bx = (bx / distFromCenter) * maxR;
        by = (by / distFromCenter) * maxR;
      }
    }

    state.beacons.push({
      stratId: strat.id,
      x: bx,
      y: by,
      dirX: Math.cos(ang),
      dirY: Math.sin(ang),
      timer: strat.callInTime,
      maxTimer: strat.callInTime,
      color: strat.color,
    });
    c.stratCooldowns[slotIdx] = strat.cooldown;
    state.stratagemReadyIdx = -1;
    state.armedStratagemIdx = -1;
    state.stratagemBuffer = [];
    H.playSound("beacon");
    if (env && env.showToast) env.showToast(`${strat.icon} ${strat.name} en route (${strat.callInTime}s)`);
    return true;
  }

  function triggerBeaconEffect(state, bc, env) {
    const strat = getStratagemById(bc.stratId);
    if (!strat) return;
    if (strat.id === "orbital_strike") {
      explodeAt(state, bc.x, bc.y, strat.radius, strat.damage, strat.color, env);
    } else if (strat.id === "eagle_cluster") {
      const px = -bc.dirY;
      const py = bc.dirX;
      for (let k = -2; k <= 2; k++) {
        const ex = bc.x + px * k * 70;
        const ey = bc.y + py * k * 70;
        explodeAt(state, ex, ey, strat.radius, strat.damage, strat.color, env);
      }
    } else if (strat.id === "gatling_turret") {
      H.playSound("hellpod");
      state.turrets.push({
        x: bc.x,
        y: bc.y,
        angle: 0,
        life: strat.duration,
        fireCd: 0,
        range: strat.radius,
        damage: strat.damage,
      });
    } else if (strat.id === "shield_dome") {
      H.playSound("objective");
      state.shieldDomes.push({
        x: bc.x,
        y: bc.y,
        r: strat.radius,
        life: strat.duration,
      });
    } else if (strat.id === "napalm_barrage") {
      H.playSound("explosion");
      const px = -bc.dirY;
      const py = bc.dirX;
      for (let k = -1.5; k <= 1.5; k += 1) {
        state.fireZones.push({
          x: bc.x + px * k * 68,
          y: bc.y + py * k * 68,
          r: strat.radius,
          life: strat.duration,
          maxLife: strat.duration,
          tickCd: 0,
        });
      }
    } else if (strat.id === "resupply_pod") {
      explodeAt(state, bc.x, bc.y, strat.radius, strat.damage, strat.color, env);
      const c = state.combat;
      const w = getWeaponById(state.selectedWeaponId);
      if (c) {
        c.hp = c.maxHp;
        c.shield = Math.min(c.maxShield, c.shield + 50);
        c.ammo = w.magSize;
        c.reloading = false;
        c.heat = 0;
        c.overheated = false;
        if (Array.isArray(c.weaponStates)) {
          for (const ws of c.weaponStates) {
            const wp = getWeaponById(ws.id);
            ws.ammo = wp.magSize;
            ws.heat = 0;
            ws.overheated = false;
          }
        }
      }
      H.playSound("pickup");
      if (env && env.showToast) env.showToast("📦 Ravitaillement reçu : PV 100%, Munitions & Bouclier !");
    }
  }

  function updateMission(state, dt, timeSec, env) {
    const c = state.combat;
    if (!c) return;
    if (state.mode === "mission" && !state.world) return;
    if (c.phase === "victory" || c.phase === "defeat") return;

    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
    if (Math.hypot(alien.vx || 0, alien.vy || 0) > 5 && !c.isFiring) {
      c.aimAngle = Math.atan2(alien.vy, alien.vx);
    }

    if (c.invulnTimer > 0) c.invulnTimer = Math.max(0, c.invulnTimer - dt);
    if (c.fireCd > 0) c.fireCd = Math.max(0, c.fireCd - dt);
    if (c.lastHitFlash > 0) c.lastHitFlash = Math.max(0, c.lastHitFlash - dt);

    // Cooldowns
    for (let i = 0; i < c.stratCooldowns.length; i++) {
      if (c.stratCooldowns[i] > 0) c.stratCooldowns[i] = Math.max(0, c.stratCooldowns[i] - dt);
    }

    // Hellpod drop phase
    if (c.phase === "hellpod_drop") {
      c.dropTimer -= dt;
      if (c.dropTimer <= 0) {
        if (state.shuttle && state.shuttle.active) {
          if (state.shuttle.state === "landed") {
            c.phase = "boarding";
          } else if (state.shuttle.state === "inbound") {
            c.phase = "extracting";
          } else {
            c.phase = "active";
          }
        } else {
          c.phase = "active";
        }
        state.orbitalEffects.push({ kind: "boom", x: alien.x, y: alien.y, r: 78, life: 0.35, maxLife: 0.35, col: "#ffb703" });
      }
      return;
    }

    // Weapon reload & heat cooling
    const w = getWeaponById(state.selectedWeaponId);
    if (c.reloading) {
      c.reloadTimer -= dt;
      if (c.reloadTimer <= 0) {
        c.reloading = false;
        c.ammo = w.magSize;
        H.playSound("beep");
      }
    }
    if (w.isLaser && (!c.isFiring || c.overheated)) {
      c.heat = Math.max(0, c.heat - dt * (c.overheated ? 34 : 26));
      if (c.overheated && c.heat <= 15) c.overheated = false;
    }
    if (Array.isArray(c.weaponStates)) {
      const actIdx = Math.max(0, Math.min(c.weaponStates.length - 1, Number(state.activeWeaponIdx) || 0));
      c.weaponStates[actIdx] = {
        id: w.id,
        ammo: c.ammo,
        heat: c.heat,
        overheated: Boolean(c.overheated),
      };
      for (let i = 0; i < c.weaponStates.length; i++) {
        if (i === actIdx) continue;
        const ws = c.weaponStates[i];
        if (!ws) continue;
        const wp = getWeaponById(ws.id);
        if (wp.isLaser && ws.heat > 0) {
          ws.heat = Math.max(0, ws.heat - dt * (ws.overheated ? 34 : 26));
          if (ws.overheated && ws.heat <= 15) ws.overheated = false;
        }
      }
    }

    // Auto-fire nearest enemy / training rock (performed by the walking octopus companion)
    if (c.isFiring) {
      fireWeapon(state, env);
    } else if (c.phase !== "liftoff") {
      const comp = ensureCompanion(state, env);
      const shooterX = comp && !comp.hidden ? comp.x : alien.x;
      const shooterY = comp && !comp.hidden ? comp.y : alien.y;
      let bestDist = w.range * 0.92;
      let bestTarget = null;
      if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
        bestDist = w.range * 0.95;
        for (const rk of state.trainingRocks) {
          const d = Math.hypot(rk.x - shooterX, rk.y - shooterY);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = rk;
          }
        }
      } else {
        for (const m of state.monsters) {
          const d = Math.hypot(m.x - shooterX, m.y - shooterY);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = m;
          }
        }
        if (!bestTarget && state.mode === "mission" && state.world) {
          for (const obj of state.world.objectives) {
            const isDestructible = obj.type === "seal_fissure" || obj.type === "destroy_geyser" || obj.type === "destroy_nests" || obj.type === "sabotage_turret";
            if (obj.completed || !isDestructible) continue;
            const d = Math.hypot(obj.x - shooterX, obj.y - shooterY);
            if (d < bestDist) {
              bestDist = d;
              bestTarget = obj;
            }
          }
        }
      }
      if (bestTarget) {
        fireWeapon(
          state,
          env,
          bestTarget.x,
          bestTarget.y,
          comp && !comp.hidden ? { x: comp.x, y: comp.y, muzzleOffset: 11, isCompanion: true } : null
        );
      }
    }

    // Laser beams decay
    for (let i = state.laserBeams.length - 1; i >= 0; i--) {
      state.laserBeams[i].life -= dt;
      if (state.laserBeams[i].life <= 0) state.laserBeams.splice(i, 1);
    }

    // Orbital visual rings decay
    for (let i = state.orbitalEffects.length - 1; i >= 0; i--) {
      state.orbitalEffects[i].life -= dt;
      if (state.orbitalEffects[i].life <= 0) state.orbitalEffects.splice(i, 1);
    }

    // Player projectiles update
    for (let i = state.playerProjectiles.length - 1; i >= 0; i--) {
      const p = state.playerProjectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0) {
        if (p.explosiveRadius > 0) explodeAt(state, p.x, p.y, p.explosiveRadius, p.dmg, p.color, env);
        state.playerProjectiles.splice(i, 1);
        continue;
      }

      // Check block & rock collision (bullets fly over pits/trous, stop on blocs/rocks)
      if (state.world && H.map && typeof H.map.pointHitsBlock === "function" && H.map.pointHitsBlock(state.world, p.x, p.y, p.r)) {
        if (p.explosiveRadius > 0) explodeAt(state, p.x, p.y, p.explosiveRadius, p.dmg, p.color, env);
        state.playerProjectiles.splice(i, 1);
        continue;
      }

      // Monster hit check
      let consumed = false;
      for (let mIdx = state.monsters.length - 1; mIdx >= 0; mIdx--) {
        const m = state.monsters[mIdx];
        if (p.hitIds.has(m.id)) continue;
        if (Math.hypot(p.x - m.x, p.y - m.y) <= m.radius + p.r) {
          p.hitIds.add(m.id);
          if (p.explosiveRadius > 0) {
            explodeAt(state, p.x, p.y, p.explosiveRadius, p.dmg, p.color, env);
            consumed = true;
            break;
          }
          damageMonster(state, m, mIdx, p.dmg, p.vx, p.vy, {
            armorPiercing: p.armorPiercing,
            burnDuration: p.burnDuration,
            burnDps: p.burnDps,
          }, env);
          if (!p.piercing) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        state.playerProjectiles.splice(i, 1);
        continue;
      }

      // Training rocks hit check
      if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
        for (let rIdx = state.trainingRocks.length - 1; rIdx >= 0; rIdx--) {
          const rk = state.trainingRocks[rIdx];
          if (p.hitIds.has(rk.id)) continue;
          if (Math.hypot(p.x - rk.x, p.y - rk.y) <= rk.r + p.r) {
            p.hitIds.add(rk.id);
            if (p.explosiveRadius > 0) {
              explodeAt(state, p.x, p.y, p.explosiveRadius, p.dmg, p.color, env);
              consumed = true;
              break;
            }
            damageTrainingRock(state, rk, rIdx, p.dmg, {
              burnDuration: p.burnDuration,
              burnDps: p.burnDps,
            }, env);
            if (!p.piercing) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          state.playerProjectiles.splice(i, 1);
          continue;
        }
      }

      // Destructible objectives hit check
      if (state.world && damageDestructibleObjectives(state, p.x, p.y, p.r, p.dmg, env)) {
        if (p.explosiveRadius > 0) explodeAt(state, p.x, p.y, p.explosiveRadius, p.dmg, p.color, env);
        state.playerProjectiles.splice(i, 1);
      }
    }

    // Beacons countdown
    for (let i = state.beacons.length - 1; i >= 0; i--) {
      const bc = state.beacons[i];
      bc.timer -= dt;
      if (bc.timer <= 0) {
        state.beacons.splice(i, 1);
        triggerBeaconEffect(state, bc, env);
      }
    }

    // Gatling Turrets
    for (let i = state.turrets.length - 1; i >= 0; i--) {
      const tr = state.turrets[i];
      tr.life -= dt;
      if (tr.life <= 0) { state.turrets.splice(i, 1); continue; }
      if (tr.fireCd > 0) tr.fireCd -= dt;
      let target = null;
      let bestD = tr.range;
      if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
        for (const rk of state.trainingRocks) {
          const d = Math.hypot(rk.x - tr.x, rk.y - tr.y);
          if (d < bestD) { bestD = d; target = rk; }
        }
      } else {
        for (const m of state.monsters) {
          const d = Math.hypot(m.x - tr.x, m.y - tr.y);
          if (d < bestD) { bestD = d; target = m; }
        }
      }
      if (target) {
        tr.angle = Math.atan2(target.y - tr.y, target.x - tr.x);
        if (tr.fireCd <= 0) {
          tr.fireCd = 0.13;
          H.playSound("shot_rifle");
          state.playerProjectiles.push({
            x: tr.x + Math.cos(tr.angle) * 20,
            y: tr.y + Math.sin(tr.angle) * 20,
            vx: Math.cos(tr.angle) * 820,
            vy: Math.sin(tr.angle) * 820,
            r: 4,
            dmg: tr.damage,
            color: "#4cc9f0",
            armorPiercing: false,
            piercing: false,
            explosiveRadius: 0,
            life: 0.48,
            maxLife: 0.48,
            hitIds: new Set(),
          });
        }
      }
    }

    // Shield Domes
    for (let i = state.shieldDomes.length - 1; i >= 0; i--) {
      const sd = state.shieldDomes[i];
      sd.life -= dt;
      if (sd.life <= 0) { state.shieldDomes.splice(i, 1); continue; }
      if (Math.hypot(alien.x - sd.x, alien.y - sd.y) <= sd.r) {
        c.shield = Math.min(c.maxShield, c.shield + dt * 14);
      }
    }

    // Fire Zones
    for (let i = state.fireZones.length - 1; i >= 0; i--) {
      const fz = state.fireZones[i];
      fz.life -= dt;
      if (fz.life <= 0) { state.fireZones.splice(i, 1); continue; }
      fz.tickCd -= dt;
      if (fz.tickCd <= 0) {
        fz.tickCd = 0.35;
        for (let mIdx = state.monsters.length - 1; mIdx >= 0; mIdx--) {
          const m = state.monsters[mIdx];
          if (Math.hypot(m.x - fz.x, m.y - fz.y) <= fz.r + m.radius) {
            m.slowTimer = 1.0;
            damageMonster(state, m, mIdx, 14, 0, 0, { armorPiercing: false, burnDuration: 2.0, burnDps: 12 }, env);
          }
        }
        if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
          for (let rIdx = state.trainingRocks.length - 1; rIdx >= 0; rIdx--) {
            const rk = state.trainingRocks[rIdx];
            if (Math.hypot(rk.x - fz.x, rk.y - fz.y) <= fz.r + rk.r) {
              damageTrainingRock(state, rk, rIdx, 14, { burnDuration: 2.0, burnDps: 12, silentHit: true }, env);
            }
          }
        }
      }
    }

    if (state.mode === "training") {
      if (Array.isArray(state.trainingRocks)) {
        for (let i = state.trainingRocks.length - 1; i >= 0; i--) {
          const rk = state.trainingRocks[i];
          if (rk.hitFlash > 0) rk.hitFlash = Math.max(0, rk.hitFlash - dt);
          if (rk.shakeTimer > 0) rk.shakeTimer = Math.max(0, rk.shakeTimer - dt);
          if (rk.burnTimer > 0) {
            rk.burnTimer = Math.max(0, rk.burnTimer - dt);
            rk.burnTickCd = (rk.burnTickCd || 0) - dt;
            if (rk.burnTickCd <= 0) {
              rk.burnTickCd = 0.45;
              const burnDmg = Math.max(2, Math.round((rk.burnDps || 12) * 0.45));
              damageTrainingRock(state, rk, i, burnDmg, { silentHit: true }, env);
            }
          }
        }
      }
      if (Array.isArray(state.trainingRespawnQueue) && H.map && typeof H.map.spawnSingleTrainingRock === "function") {
        for (let i = state.trainingRespawnQueue.length - 1; i >= 0; i--) {
          const item = state.trainingRespawnQueue[i];
          item.timer -= dt;
          if (item.timer <= 0) {
            state.trainingRespawnQueue.splice(i, 1);
            H.map.spawnSingleTrainingRock(state, item.size, env, Math.random);
          }
        }
      }
      return;
    }

    // Update Objectives (rescue dinos, protect nests, royal egg evac, meteoric obelisks)
    for (const obj of state.world.objectives) {
      if (obj.completed) continue;
      const d = Math.hypot(alien.x - obj.x, alien.y - obj.y);
      if (obj.type === "rescue_dino" || obj.type === "activate_terminal") {
        if (d <= 88) {
          obj.progress = (obj.progress || 0) + dt;
          if (obj.progress >= obj.duration) {
            obj.completed = true;
            state.stats.objectivesDone++;
            state.orbitalEffects.push({ kind: "boom", x: obj.x, y: obj.y, r: 72, life: 0.42, maxLife: 0.42, col: "#38e0d1" });
            H.playSound("objective");
            if (env && env.showToast) env.showToast(`🦕 Dinosaure téléporté vers l'Arche : ${obj.label}`);
            checkAllObjectivesCompleted(state, env);
          }
        }
      } else if (obj.type === "protect_nest" || obj.type === "geological_drill") {
        if (!obj.started && d <= 88) {
          obj.started = true;
          H.playSound("alarm");
          if (env && env.showToast) env.showToast("🥚 Bouclier thermique déployé ! Protégez le nid !");
          spawnBreachWave(state, obj.x + 220, obj.y + 120, 3 + state.mission.difficulty);
        }
        if (obj.started && d <= 115) {
          obj.progress = (obj.progress || 0) + dt;
          if (obj.progress >= obj.duration) {
            obj.completed = true;
            state.stats.objectivesDone++;
            state.orbitalEffects.push({ kind: "boom", x: obj.x, y: obj.y, r: 80, life: 0.45, maxLife: 0.45, col: "#80ed99" });
            H.playSound("objective");
            if (env && env.showToast) env.showToast("✅ Nid d'œufs sécurisé sous stase thermique !");
            checkAllObjectivesCompleted(state, env);
          }
        }
      } else if (obj.type === "egg_pickup" || obj.type === "black_box_pickup") {
        if (!obj.pickedUp && d <= 48) {
          obj.pickedUp = true;
          obj.completed = true;
          c.carryingBlackBox = true;
          state.stats.objectivesDone++;
          H.playSound("pickup");
          if (env && env.showToast) env.showToast("🥚 Œuf de T-Rex récupéré ! Portez-le à la Capsule Arche !");
          checkAllObjectivesCompleted(state, env);
        }
      } else if (obj.type === "egg_deliver" || obj.type === "black_box_deliver") {
        if (c.carryingBlackBox && d <= 88) {
          obj.progress = (obj.progress || 0) + dt;
          if (obj.progress >= 3.0) {
            obj.completed = true;
            c.carryingBlackBox = false;
            state.stats.objectivesDone++;
            state.orbitalEffects.push({ kind: "boom", x: obj.x, y: obj.y, r: 78, life: 0.45, maxLife: 0.45, col: "#38e0d1" });
            H.playSound("objective");
            if (env && env.showToast) env.showToast("🦖 Œuf Royal évacué vers l'Arche !");
            checkAllObjectivesCompleted(state, env);
          }
        }
      } else if (obj.type === "destroy_geyser" || obj.type === "sabotage_turret") {
        obj.fireCd -= dt;
        if (obj.fireCd <= 0 && d <= 440) {
          obj.fireCd = 2.6;
          const a = Math.atan2(alien.y - obj.y, alien.x - obj.x);
          state.orbitalEffects.push({ kind: "boom", x: obj.x, y: obj.y, r: 44, life: 0.24, maxLife: 0.24, col: "#ff5400" });
          if (d <= 380 && !isPointInShieldDome(state, alien.x, alien.y)) {
            if (d <= 180) {
              damagePlayer(state, 10, Math.cos(a), Math.sin(a), env);
            }
          }
        }
      }
    }

    // Update Monsters (8 monster types module)
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod) {
      actorMod.setMissionCallbacks({
        onPlayerHit: (dmg, kx, ky) => damagePlayer(state, dmg, kx, ky, env),
        onBreachAlert: (bx, by) => {
          H.playSound("alarm");
          if (env && env.showToast) env.showToast("🌋 Alerte Feu-Follet : Éruption d'entités !");
          spawnBreachWave(state, bx, by, 2 + state.mission.difficulty);
        },
        checkShieldDome: (wx, wy) => isPointInShieldDome(state, wx, wy),
      });

      for (let i = state.monsters.length - 1; i >= 0; i--) {
        const m = state.monsters[i];
        actorMod.updateOne(m, dt, timeSec, env);
        if (H.map && typeof H.map.resolveEntityMapCollision === "function") {
          H.map.resolveEntityMapCollision(m, state, { radius: m.radius, flying: m.actorId === "hd_sentinelle" });
        }
        if (m.hp <= 0) {
          state.monsters.splice(i, 1);
          state.stats.kills++;
          if (env && typeof env.onActorKilled === "function") {
            env.onActorKilled(m.actorId, m.x, m.y, { skipLoot: true });
          }
          if (m.linkedObjectiveId) {
            const obj = state.world.objectives.find((o) => o.id === m.linkedObjectiveId);
            if (obj && !obj.completed) {
              obj.completed = true;
              state.stats.objectivesDone++;
              H.playSound("objective");
              checkAllObjectivesCompleted(state, env);
            }
          }
        }
      }
      actorMod.updateEffects(dt, env);
    }

    // Extraction & Shuttle sequence
    if (c.phase === "extracting" && state.shuttle.active) {
      const sh = state.shuttle;
      if (sh.state === "inbound") {
        sh.eta = Math.max(0, sh.eta - dt);
        c.extractionWaveTimer -= dt;
        if (c.extractionWaveTimer <= 0) {
          c.extractionWaveTimer = 6.5;
          const ang = Math.random() * Math.PI * 2;
          const dist = 360 + Math.random() * 140;
          const ex = state.world.extraction;
          spawnBreachWave(state, ex.x + Math.cos(ang) * dist, ex.y + Math.sin(ang) * dist, 2 + Math.floor(state.mission.difficulty * 0.8));
        }
        if (sh.eta <= 0) {
          sh.state = "landed";
          sh.landTimer = 0;
          c.phase = "boarding";
          H.playSound("shuttle");
          if (env && env.showToast) env.showToast("🦅 Ptérodactyle posé ! Grimpez sur son dos pour vous envoler !");
        }
      }
    } else if (c.phase === "boarding" && state.shuttle.active) {
      state.shuttle.landTimer += dt;
      const ex = state.world.extraction;
      if (Math.hypot(alien.x - ex.x, alien.y - ex.y) <= 58) {
        c.phase = "liftoff";
        c.isFiring = false;
        state.shuttle.state = "liftoff";
        state.shuttle.liftoffTimer = 0;
        state.shuttle.boardDuration = 0.42;
        state.shuttle.flightDuration = 1.65;
        state.shuttle.boardStartX = alien.x;
        state.shuttle.boardStartY = alien.y;
        state.shuttle.drawX = state.shuttle.x;
        state.shuttle.drawY = state.shuttle.y;
        H.playSound("shuttle");
        if (env && env.showToast) env.showToast("🦅 Envol réussi ! Le ptérodactyle vous ramène vers l'Arche !");
      }
    } else if (c.phase === "liftoff") {
      const sh = state.shuttle;
      sh.liftoffTimer += dt;
      const boardDur = sh.boardDuration || 0.42;
      const flightDur = sh.flightDuration || 1.65;
      if (sh.liftoffTimer < boardDur) {
        // Phase 1: Alien smoothly walks/zips up the ramp into the shuttle cabin
        const bp = H.clamp(sh.liftoffTimer / boardDur, 0, 1);
        const ease = 1 - Math.pow(1 - bp, 2);
        alien.x = H.lerp(sh.boardStartX !== undefined ? sh.boardStartX : sh.x, sh.x, ease);
        alien.y = H.lerp(sh.boardStartY !== undefined ? sh.boardStartY : sh.y, sh.y, ease);
        alien.vx = 0;
        alien.vy = 0;
        sh.drawX = sh.x;
        sh.drawY = sh.y;
      } else {
        // Phase 2: Shuttle lifts off and carries the alien away into the sky!
        const fp = H.clamp((sh.liftoffTimer - boardDur) / flightDur, 0, 1);
        const drawX = sh.x + fp * fp * 580;
        const drawY = sh.y - fp * fp * 480;
        sh.drawX = drawX;
        sh.drawY = drawY;
        alien.x = drawX;
        alien.y = drawY;
        alien.vx = 0;
        alien.vy = 0;
        if (env && env.cam) {
          env.cam.x = H.lerp(env.cam.x, drawX, H.clamp(dt * 7, 0, 1));
          env.cam.y = H.lerp(env.cam.y, drawY, H.clamp(dt * 7, 0, 1));
        }
      }
      if (sh.liftoffTimer >= boardDur + flightDur) {
        c.phase = "victory";
        if (env && typeof env.grantMissionReward === "function") {
          state.stats.rewards = env.grantMissionReward(1 + Math.min(3, state.mission.difficulty));
        }
      }
    }
  }

  function drawCombatWorld(ctx, timeSec, state, env) {
    const c = state.combat;
    if (!c) return;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

    // Monsters & monster effects
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod) {
      for (const m of state.monsters) {
        actorMod.drawOne(ctx, m, timeSec, env);
      }
      actorMod.drawEffects(ctx, env);
    }

    // Laser beams
    for (const lb of state.laserBeams) {
      const a = H.clamp(lb.life / lb.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = lb.color || "#ffbe0b";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.restore();
    }

    // Player projectiles
    for (const p of state.playerProjectiles) {
      ctx.save();
      ctx.fillStyle = p.color || "#ffb703";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (p.isFlame ? 1.4 : 1.15), 0, Math.PI * 2);
      ctx.fill();
      if (!p.isFlame) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Orbital / explosion shockwaves
    for (const ef of state.orbitalEffects) {
      const p = 1 - H.clamp(ef.life / ef.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = ef.col || "#ff5400";
      ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r * (0.3 + 0.7 * p), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // Hellpod drop ring around alien
    if (c.phase === "hellpod_drop") {
      const p = 1 - H.clamp(c.dropTimer / 1.05, 0, 1);
      ctx.save();
      ctx.strokeStyle = "#ffb703";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(alien.x, alien.y, 68 * (1 - p * 0.7), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255, 183, 3, 0.25)";
      ctx.fill();
      ctx.restore();
    }

    // Player shield aura
    if (c.shield > 0 && c.phase !== "liftoff" && c.phase !== "victory") {
      ctx.save();
      ctx.strokeStyle = "rgba(72, 202, 228, 0.75)";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(alien.x, alien.y, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Carried Royal T-Rex Egg floating beside alien
    if (c.carryingBlackBox && c.phase !== "liftoff" && c.phase !== "victory") {
      const ex = alien.x - Math.cos(c.aimAngle || 0) * 18;
      const ey = alien.y - Math.sin(c.aimAngle || 0) * 18 - 10 + Math.sin(timeSec * 6) * 2.5;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.fillStyle = "rgba(255, 230, 109, 0.32)";
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe66d";
      ctx.strokeStyle = "#2a9d8f";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 10.5, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2a9d8f";
      ctx.beginPath(); ctx.arc(-2, -2, 2.2, 0, Math.PI * 2); ctx.arc(2.5, 2, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Giant Pterodactyl extraction rendering
    const sh = state.shuttle;
    if (sh && sh.active && (sh.state === "landed" || sh.state === "liftoff" || (sh.state === "inbound" && sh.eta <= 3.5))) {
      let drawX = sh.x;
      let drawY = sh.y;
      let sc = 1;
      let heading = 0;
      let wingSpread = 0.56;
      let flapCycle = 0;
      let headTurn = 0;
      let shadowOffX = 8;
      let shadowOffY = 14;
      let shadowAlpha = 0.44;
      let alienOnBack = false;
      let wingsFlapping = false;

      if (sh.state === "inbound") {
        const p = 1 - H.clamp(sh.eta / 3.5, 0, 1);
        drawX = H.lerp(sh.x - 450, sh.x, p);
        drawY = H.lerp(sh.y - 370, sh.y, p);
        sc = H.lerp(1.45, 1.0, p);
        heading = H.lerp(0.66, 0, Math.pow(p, 1.6));
        wingSpread = H.lerp(1.02, 0.72, Math.pow(p, 3));
        flapCycle = Math.sin(timeSec * (8.5 + p * 5));
        shadowOffX = H.lerp(54, 8, p);
        shadowOffY = H.lerp(66, 14, p);
        shadowAlpha = H.lerp(0.22, 0.44, p);
        wingsFlapping = true;
      } else if (sh.state === "landed") {
        wingSpread = 0.54 + 0.05 * Math.sin(timeSec * 3.2);
        flapCycle = Math.sin(timeSec * 3.2) * 0.16;
        headTurn = Math.sin(timeSec * 2.1) * 0.12;
      } else if (sh.state === "liftoff") {
        const boardDur = sh.boardDuration || 0.42;
        const flightDur = sh.flightDuration || 1.65;
        if (sh.liftoffTimer < boardDur) {
          const bp = H.clamp(sh.liftoffTimer / boardDur, 0, 1);
          drawX = sh.x;
          drawY = sh.y;
          sc = 1 + bp * 0.06;
          heading = H.lerp(0, -0.18, bp);
          wingSpread = H.lerp(0.55, 1.04, bp);
          flapCycle = -Math.sin(bp * Math.PI) * 0.65;
          alienOnBack = sh.liftoffTimer >= boardDur * 0.55;
          wingsFlapping = bp >= 0.45;
        } else {
          const fp = H.clamp((sh.liftoffTimer - boardDur) / flightDur, 0, 1);
          drawX = sh.x + fp * fp * 580;
          drawY = sh.y - fp * fp * 480;
          sc = 1.06 + fp * 0.65;
          heading = H.lerp(-0.18, -0.66, H.clamp(fp * 2.2, 0, 1));
          wingSpread = 1.02;
          flapCycle = Math.sin(timeSec * 15);
          shadowOffX = 8 + fp * 95;
          shadowOffY = 14 + fp * 115;
          shadowAlpha = H.clamp(0.44 * (1 - fp * 1.15), 0.04, 0.44);
          alienOnBack = true;
          wingsFlapping = true;
        }
      }

      drawPterodactyl(ctx, timeSec, {
        drawX,
        drawY,
        sc,
        heading,
        wingSpread,
        flapCycle,
        headTurn,
        shadowOffX,
        shadowOffY,
        shadowAlpha,
        alienOnBack,
        octopusOnBack: alienOnBack,
        wingsFlapping,
        isLanded: sh.state === "landed",
      });
    }
  }

  function drawPterodactyl(ctx, timeSec, opts) {
    const {
      drawX,
      drawY,
      sc = 1,
      heading = 0,
      wingSpread = 0.56,
      flapCycle = 0,
      headTurn = 0,
      shadowOffX = 8,
      shadowOffY = 14,
      shadowAlpha = 0.44,
      alienOnBack = false,
      octopusOnBack = false,
      wingsFlapping = false,
      isLanded = false,
    } = opts;

    ctx.save();
    const span = (96 + flapCycle * 16) * wingSpread;
    const sweepBack = -18 + flapCycle * 14;
    const wristX = 24 + flapCycle * 5;
    const wristY = span * 0.46;

    ctx.translate(drawX, drawY);
    ctx.scale(sc, sc);

    // Ground shadow matching pterodactyl wingspan
    ctx.save();
    ctx.translate(shadowOffX, shadowOffY);
    ctx.rotate(heading);
    ctx.fillStyle = `rgba(0,0,0,${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(82, 0);
    ctx.lineTo(wristX, -wristY);
    ctx.lineTo(sweepBack, -span * 0.94);
    ctx.quadraticCurveTo(-18, -span * 0.48, -34, -14);
    ctx.lineTo(-48, 0);
    ctx.lineTo(-34, 14);
    ctx.quadraticCurveTo(-18, span * 0.48, sweepBack, span * 0.94);
    ctx.lineTo(wristX, wristY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.rotate(heading);

    // Wingbeat wind gust streaks when flying / launching
    if (wingsFlapping) {
      const gustA = 0.22 + 0.18 * Math.abs(flapCycle);
      ctx.strokeStyle = `rgba(255, 240, 210, ${gustA.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sweepBack - 8, side * span * 0.88);
        ctx.quadraticCurveTo(sweepBack - 26, side * span * 0.72, sweepBack - 44, side * span * 0.82);
        ctx.stroke();
      }
    }

    // Boarding beacon pulse under pterodactyl when landed
    if (isLanded) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 7.5);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 224, 209, ${(0.45 + 0.45 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 44 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tail rudder & hind legs
    ctx.fillStyle = "#244952";
    ctx.strokeStyle = "#142930";
    ctx.lineWidth = 1.6;
    for (const side of [-1, 1]) {
      // Hind leg
      ctx.beginPath();
      ctx.ellipse(-28, side * 12, 11, 4.5, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ivory talons
      ctx.strokeStyle = "#f8f1d4";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-36, side * 12); ctx.lineTo(-42, side * 10);
      ctx.moveTo(-36, side * 13); ctx.lineTo(-42, side * 14.5);
      ctx.moveTo(-35, side * 14); ctx.lineTo(-40, side * 18);
      ctx.stroke();
      ctx.strokeStyle = "#142930";
      ctx.lineWidth = 1.6;
    }
    // Short pointed pterosaur tail with crimson tip
    ctx.fillStyle = "#2b5863";
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.lineTo(-50, 0);
    ctx.lineTo(-24, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e76f51";
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-48, -5.5);
    ctx.lineTo(-56, 0);
    ctx.lineTo(-48, 5.5);
    ctx.closePath();
    ctx.fill();

    // Giant articulated leathery wings (left & right)
    for (const side of [-1, 1]) {
      const wGrad = ctx.createLinearGradient(0, 0, sweepBack, side * span);
      wGrad.addColorStop(0, "#b83b24");
      wGrad.addColorStop(0.55, "#df6a47");
      wGrad.addColorStop(1, "#f4a261");

      // Wing membrane (patagium)
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = "#5c2018";
      ctx.lineWidth = 2.2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(12, side * 11);
      ctx.lineTo(wristX, side * wristY);
      ctx.lineTo(sweepBack, side * span);
      ctx.quadraticCurveTo(-8, side * span * 0.78, -16, side * span * 0.56);
      ctx.quadraticCurveTo(-22, side * span * 0.3, -24, side * 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wing membrane structural ribs / veins
      ctx.strokeStyle = "rgba(92, 32, 24, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wristX, side * wristY);
      ctx.lineTo(-16, side * span * 0.56);
      ctx.moveTo(wristX, side * wristY);
      ctx.lineTo(-21, side * span * 0.34);
      ctx.moveTo(H.lerp(wristX, sweepBack, 0.45), side * H.lerp(wristY, span, 0.45));
      ctx.lineTo(-10, side * span * 0.72);
      ctx.stroke();

      // Leading-edge wing arm & elongated wing-finger bone
      ctx.strokeStyle = "#3a7d7c";
      ctx.lineWidth = 6.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(12, side * 11);
      ctx.lineTo(wristX, side * wristY);
      ctx.stroke();
      ctx.strokeStyle = "#2b5863";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(wristX, side * wristY);
      ctx.lineTo(sweepBack, side * span);
      ctx.stroke();

      // Wing-wrist ivory claws (classic pterodactyl silhouette)
      ctx.fillStyle = "#f8f1d4";
      ctx.strokeStyle = "#5c2018";
      ctx.lineWidth = 1;
      for (let cl = 0; cl < 3; cl++) {
        const cx = wristX + 2 + cl * 1.5;
        const cy = side * (wristY - 2 + cl * 2.5);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 8, cy + side * (2.5 - cl * 1.2));
        ctx.lineTo(cx + 1, cy + side * 2.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Muscular torso
    ctx.fillStyle = "#2b5863";
    ctx.strokeStyle = "#163038";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 31, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dorsal prehistoric ridge highlights
    ctx.fillStyle = "#3e8b89";
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Evacuation saddle & harness ("Selle Arche")
    const saddlePulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = isLanded
      ? `rgba(56, 224, 209, ${(0.65 + 0.35 * saddlePulse).toFixed(3)})`
      : "#38e0d1";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-16, -11, 28, 22, 7) : ctx.rect(-16, -11, 28, 22);
    ctx.fill();
    ctx.stroke();
    // Saddle gold buckles / straps
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -14); ctx.lineTo(-6, 14);
    ctx.moveTo(5, -13); ctx.lineTo(5, 13);
    ctx.stroke();

    // Companion octopus riding on the back of the saddle!
    if (octopusOnBack) {
      const ox = -10.5;
      const oy = 0;
      const wiggle = Math.sin(timeSec * 14) * 1.6;
      // Little waving tentacles
      ctx.strokeStyle = "#8a42c4";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(ox - 2, oy + side * 3.5);
        ctx.quadraticCurveTo(ox - 6.5, oy + side * (7.5 + wiggle * 0.4), ox - 9.5, oy + side * (5.5 + wiggle));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ox + 0.5, oy + side * 4.2);
        ctx.quadraticCurveTo(ox - 2.5, oy + side * 8.5, ox - 5.5, oy + side * (8 - wiggle * 0.5));
        ctx.stroke();
      }
      // Octopus dome head
      ctx.fillStyle = "#b565f2";
      ctx.strokeStyle = "#31144d";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ox, oy, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bright eyes
      ctx.fillStyle = "#f5f9e8";
      ctx.beginPath();
      ctx.arc(ox + 2.4, oy - 2.1, 1.6, 0, Math.PI * 2);
      ctx.arc(ox + 2.4, oy + 2.1, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#18221e";
      ctx.beginPath();
      ctx.arc(ox + 3.0, oy - 2.1, 0.8, 0, Math.PI * 2);
      ctx.arc(ox + 3.0, oy + 2.1, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Alien riding on the pterodactyl's saddle once boarded!
    if (alienOnBack) {
      const ax = octopusOnBack ? 2.5 : -2;
      // Glowing cyan reins held by the alien
      ctx.strokeStyle = "rgba(56, 224, 209, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax + 5, -5); ctx.quadraticCurveTo(18, -8, 30, -5);
      ctx.moveTo(ax + 5, 5); ctx.quadraticCurveTo(18, 8, 30, 5);
      ctx.stroke();
      // Cute alien passenger
      ctx.fillStyle = "#73f2d9";
      ctx.strokeStyle = "#0c1420";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(ax, 0, 8.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0c1420";
      ctx.beginPath(); ctx.arc(ax + 3.5, -2.8, 2.1, 0, Math.PI * 2); ctx.arc(ax + 3.5, 2.8, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#73f2d9";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(ax - 3, -5.5); ctx.lineTo(ax - 8, -10.5); ctx.moveTo(ax - 3, 5.5); ctx.lineTo(ax - 8, 10.5); ctx.stroke();
    } else if (isLanded) {
      // Glowing boarding chevron on empty saddle
      ctx.fillStyle = `rgba(56, 224, 209, ${(0.55 + 0.4 * saddlePulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(-2, 0, 5.5 + saddlePulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neck, Head, Iconic Cranial Crest & Long Beak
    ctx.save();
    ctx.translate(24, 0);
    ctx.rotate(headTurn);

    // Muscular neck
    ctx.fillStyle = "#2b5863";
    ctx.strokeStyle = "#163038";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(18, -7);
    ctx.lineTo(18, 7);
    ctx.lineTo(-4, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long sharp golden-ochre beak
    ctx.fillStyle = "#f4a261";
    ctx.strokeStyle = "#7a2e16";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(22, -7.2);
    ctx.lineTo(68, 0);
    ctx.lineTo(22, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Beak highlight ridge
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(62, 0);
    ctx.stroke();

    // Skull
    ctx.fillStyle = "#3a7d7c";
    ctx.strokeStyle = "#163038";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(20, 0, 12, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swept-back Pteranodon cranial crest (vivid terracotta & gold)
    ctx.fillStyle = "#e76f51";
    ctx.strokeStyle = "#5c2018";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(24, -4.2);
    ctx.lineTo(-16, 0);
    ctx.lineTo(24, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-11, 0);
    ctx.stroke();

    // Fierce golden eyes
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#ffd166";
      ctx.beginPath(); ctx.arc(22, side * 5.6, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0c1420";
      ctx.beginPath(); ctx.arc(23.1, side * 5.6, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(23.6, side * 5.1, 0.6, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  function startHubDropoff(state, env, targetX = 115, targetY = 70) {
    if (env && typeof env.teleportAlien === "function") {
      env.teleportAlien(targetX, targetY);
    }
    const startX = targetX - 360;
    const startY = targetY - 280;
    state.hubDropoff = {
      active: true,
      timer: 0,
      duration: 1.5,
      dropStart: 0.55,
      dropEnd: 0.9,
      targetX,
      targetY,
      startX,
      startY,
      alienLandX: targetX - 18,
      alienLandY: targetY + 14,
      octLandX: targetX + 24,
      octLandY: targetY + 20,
      dropped: false,
    };
    if (env && env.alien) {
      env.alien.x = startX;
      env.alien.y = startY;
      env.alien.vx = 0;
      env.alien.vy = 0;
    }
    if (env && env.cam) {
      env.cam.x = targetX;
      env.cam.y = targetY;
    }
    const oct = ensureCompanion(state, env);
    if (oct) {
      oct.hidden = true;
      oct.x = startX;
      oct.y = startY;
      oct.vx = 0;
      oct.vy = 0;
    }
    H.playSound("shuttle");
  }

  function updateHubDropoff(state, dt, _timeSec, env) {
    const hd = state.hubDropoff;
    if (!hd || !hd.active) return;
    hd.timer += dt;
    const t = hd.timer;
    const alien = env && env.alien;
    const oct = ensureCompanion(state, env);
    const octMod = getCompanionMod();

    if (t < hd.dropStart) {
      // Phase 1: Pterodactyl swoops into the crater carrying alien + octopus
      const p1 = H.clamp(t / hd.dropStart, 0, 1);
      const ease = 1 - Math.pow(1 - p1, 3);
      const drawX = H.lerp(hd.startX, hd.targetX, ease);
      const drawY = H.lerp(hd.startY, hd.targetY, ease);
      if (alien) {
        alien.x = drawX;
        alien.y = drawY;
        alien.vx = 0;
        alien.vy = 0;
      }
      if (oct) {
        oct.hidden = true;
        oct.x = drawX;
        oct.y = drawY;
        oct.vx = 0;
        oct.vy = 0;
      }
      if (env && env.cam) {
        env.cam.x = H.lerp(env.cam.x, hd.targetX, H.clamp(dt * 8, 0, 1));
        env.cam.y = H.lerp(env.cam.y, hd.targetY, H.clamp(dt * 8, 0, 1));
      }
    } else if (t < hd.dropEnd) {
      // Phase 2: Touchdown — alien & octopus hop off onto the crater floor
      if (!hd.dropped) {
        hd.dropped = true;
        if (oct) {
          oct.hidden = false;
          oct.x = hd.targetX;
          oct.y = hd.targetY;
          oct.vx = 0;
          oct.vy = 0;
          if (octMod && typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
        }
      }
      const p2 = H.clamp((t - hd.dropStart) / Math.max(0.01, hd.dropEnd - hd.dropStart), 0, 1);
      const ease = 1 - Math.pow(1 - p2, 2);
      if (alien) {
        alien.x = H.lerp(hd.targetX, hd.alienLandX, ease);
        alien.y = H.lerp(hd.targetY, hd.alienLandY, ease);
        alien.vx = 0;
        alien.vy = 0;
      }
      if (oct) {
        oct.hidden = false;
        oct.x = H.lerp(hd.targetX, hd.octLandX, ease);
        oct.y = H.lerp(hd.targetY, hd.octLandY, ease);
        oct.vx = 0;
        oct.vy = 0;
        if (octMod && typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
      }
      if (env && env.cam) {
        env.cam.x = H.lerp(env.cam.x, hd.targetX, H.clamp(dt * 8, 0, 1));
        env.cam.y = H.lerp(env.cam.y, hd.targetY, H.clamp(dt * 8, 0, 1));
      }
    } else {
      // Phase 3: Alien & octopus are free on the crater floor while pterodactyl flies off
      if (!hd.dropped) {
        hd.dropped = true;
        if (alien) {
          alien.x = hd.alienLandX;
          alien.y = hd.alienLandY;
        }
        if (oct) {
          oct.hidden = false;
          oct.x = hd.octLandX;
          oct.y = hd.octLandY;
          if (octMod && typeof octMod.snapLegs === "function") octMod.snapLegs(oct);
        }
      }
    }

    if (t >= hd.duration) {
      hd.active = false;
      state.hubDropoff = null;
    }
  }

  function drawHubDropoff(ctx, timeSec, state, _env) {
    const hd = state && state.hubDropoff;
    if (!hd || !hd.active) return;
    const t = hd.timer;

    // Brief dust ring on touchdown
    if (t >= hd.dropStart - 0.05 && t <= hd.dropEnd + 0.2) {
      const rp = H.clamp((t - (hd.dropStart - 0.05)) / ((hd.dropEnd + 0.2) - (hd.dropStart - 0.05)), 0, 1);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 178, ${((1 - rp) * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2.6 * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.arc(hd.targetX, hd.targetY + 6, 18 + rp * 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    let drawX = hd.targetX;
    let drawY = hd.targetY;
    let sc = 1;
    let heading = 0;
    let wingSpread = 0.65;
    let flapCycle = 0;
    let shadowOffX = 8;
    let shadowOffY = 14;
    let shadowAlpha = 0.44;
    let alienOnBack = false;
    let octopusOnBack = false;
    let wingsFlapping = true;

    if (t < hd.dropStart) {
      const p1 = H.clamp(t / hd.dropStart, 0, 1);
      const ease = 1 - Math.pow(1 - p1, 3);
      drawX = H.lerp(hd.startX, hd.targetX, ease);
      drawY = H.lerp(hd.startY, hd.targetY, ease);
      sc = H.lerp(1.42, 1.0, ease);
      heading = H.lerp(0.55, 0, Math.pow(p1, 1.4));
      wingSpread = H.lerp(1.02, 0.68, Math.pow(p1, 2.2));
      flapCycle = Math.sin(timeSec * (11 + p1 * 4));
      shadowOffX = H.lerp(52, 8, ease);
      shadowOffY = H.lerp(62, 14, ease);
      shadowAlpha = H.lerp(0.2, 0.44, ease);
      alienOnBack = true;
      octopusOnBack = true;
      wingsFlapping = true;
    } else if (t < hd.dropEnd) {
      const p2 = H.clamp((t - hd.dropStart) / Math.max(0.01, hd.dropEnd - hd.dropStart), 0, 1);
      drawX = hd.targetX;
      drawY = hd.targetY;
      sc = 1.0 + p2 * 0.05;
      heading = H.lerp(0, -0.15, p2);
      wingSpread = H.lerp(0.62, 0.96, p2);
      flapCycle = -Math.sin(p2 * Math.PI) * 0.55;
      shadowOffX = 8;
      shadowOffY = 14;
      shadowAlpha = 0.44;
      alienOnBack = false;
      octopusOnBack = false;
      wingsFlapping = p2 >= 0.45;
    } else {
      const p3 = H.clamp((t - hd.dropEnd) / Math.max(0.01, hd.duration - hd.dropEnd), 0, 1);
      drawX = hd.targetX + p3 * p3 * 540;
      drawY = hd.targetY - p3 * p3 * 430;
      sc = 1.05 + p3 * 0.6;
      heading = H.lerp(-0.15, -0.64, H.clamp(p3 * 2.1, 0, 1));
      wingSpread = 1.02;
      flapCycle = Math.sin(timeSec * 16);
      shadowOffX = 8 + p3 * 90;
      shadowOffY = 14 + p3 * 110;
      shadowAlpha = H.clamp(0.44 * (1 - p3 * 1.15), 0.03, 0.44);
      alienOnBack = false;
      octopusOnBack = false;
      wingsFlapping = true;
    }

    drawPterodactyl(ctx, timeSec, {
      drawX,
      drawY,
      sc,
      heading,
      wingSpread,
      flapCycle,
      headTurn: 0,
      shadowOffX,
      shadowOffY,
      shadowAlpha,
      alienOnBack,
      octopusOnBack,
      wingsFlapping,
      isLanded: false,
    });
  }

  function drawCombatOverlay(ctx, viewW, viewH, timeSec, state, env) {
    const c = state.combat;
    if (!c) return;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

    // Red hit vignette
    if (c.lastHitFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(220, 20, 40, ${(c.lastHitFlash * 0.65).toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    if (!state.world || state.mode !== "mission") return;

    const resolveObjPos = (obj) => {
      let x = obj.x;
      let y = obj.y;
      if (obj.type === "kill_boss" && !obj.completed && Array.isArray(state.monsters)) {
        const boss = state.monsters.find((m) => m.linkedObjectiveId === obj.id);
        if (boss) {
          x = boss.x;
          y = boss.y;
        }
      }
      return { x, y };
    };

    // Off-screen directional markers: honor selected mission step first, otherwise active objectives / extraction
    const targets = [];
    if (state.highlightedStepId === "__extraction__") {
      targets.push({
        x: state.world.extraction.x,
        y: state.world.extraction.y,
        col: "#38e0d1",
        icon: "🦅",
        tag: "E",
        selected: true,
      });
    } else if (state.highlightedStepId) {
      const idx = state.world.objectives.findIndex((o) => o.id === state.highlightedStepId);
      if (idx >= 0) {
        const obj = state.world.objectives[idx];
        const pos = resolveObjPos(obj);
        targets.push({
          x: pos.x,
          y: pos.y,
          col: obj.completed ? "#80ed99" : "#ffd166",
          icon: obj.icon || "🎯",
          tag: `#${idx + 1}`,
          selected: true,
        });
      }
    }

    if (targets.length === 0) {
      for (const obj of state.world.objectives) {
        if (obj.completed) continue;
        if ((obj.type === "egg_deliver" || obj.type === "black_box_deliver") && !c.carryingBlackBox) continue;
        const pos = resolveObjPos(obj);
        targets.push({ x: pos.x, y: pos.y, col: "#ffb703", icon: obj.icon || "🎯", tag: "", selected: false });
      }
      const allDone = state.world.objectives.every((o) => o.completed);
      if (allDone) {
        targets.push({ x: state.world.extraction.x, y: state.world.extraction.y, col: "#38e0d1", icon: "🦅", tag: "E", selected: false });
      }
    }

    const cam = env && env.cam ? env.cam : alien;
    const zoom = (env && env.currentZoom) || 1;
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const minX = 32;
    const maxX = viewW - 32;
    const minY = 62;
    const maxY = viewH - 40;
    if (maxX <= minX || maxY <= minY) return;

    for (const tg of targets) {
      const sp = env && typeof env.worldToScreen === "function"
        ? env.worldToScreen(tg.x, tg.y)
        : { x: cx + (tg.x - cam.x) * zoom, y: cy + (tg.y - cam.y) * zoom };
      const sx = sp.x;
      const sy = sp.y;
      if (sx >= 24 && sx <= viewW - 24 && sy >= 24 && sy <= viewH - 24) continue;

      const dx = sx - cx;
      const dy = sy - cy;
      const ang = Math.atan2(dy, dx);
      let t = Infinity;
      if (dx > 0.001) t = Math.min(t, (maxX - cx) / dx);
      else if (dx < -0.001) t = Math.min(t, (minX - cx) / dx);
      if (dy > 0.001) t = Math.min(t, (maxY - cy) / dy);
      else if (dy < -0.001) t = Math.min(t, (minY - cy) / dy);
      if (!Number.isFinite(t) || t > 1) t = 1;
      let ax = cx + dx * t;
      let ay = cy + dy * t;

      // Avoid top-right compass area
      if (ax > viewW - 102 && ay < 120) {
        if (Math.abs(ax - maxX) <= 2) ay = Math.min(maxY, 122);
        else if (Math.abs(ay - minY) <= 2) ax = Math.max(minX, viewW - 104);
      }

      // Avoid top-left #settings-btn area
      const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
        ? window.AssemblageRuntime.getSettingsSafeZone()
        : { clearLeft: 66, clearTop: 66 };
      const avoidX = safe.clearLeft + 24;
      const avoidY = safe.clearTop + 24;
      if (ax < avoidX && ay < avoidY) {
        if (Math.abs(ax - minX) <= 2) ay = Math.min(maxY, avoidY);
        else if (Math.abs(ay - minY) <= 2) ax = Math.min(maxX, avoidX);
        else ay = Math.min(maxY, avoidY);
      }

      const distM = Math.round(Math.hypot(tg.x - alien.x, tg.y - alien.y) / 18);
      const pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 6);

      ctx.save();
      ctx.strokeStyle = tg.col;
      if (tg.selected) {
        ctx.globalAlpha = 0.35 + 0.45 * pulse;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ax, ay, 22 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.25 + 0.3 * pulse;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ax, ay, 18 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.strokeStyle = "rgba(10, 8, 14, 0.94)";
      ctx.lineWidth = tg.selected ? 3.2 : 2.8;
      ctx.lineJoin = "round";
      ctx.fillStyle = tg.col;
      ctx.beginPath();
      if (tg.selected) {
        ctx.moveTo(24, 0);
        ctx.lineTo(-14, -14);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-14, 14);
      } else {
        ctx.moveTo(20, 0);
        ctx.lineTo(-12, -11.5);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 11.5);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();

      const bx = H.clamp(ax - Math.cos(ang) * (tg.selected ? 44 : 34), 38, viewW - 38);
      const by = H.clamp(ay - Math.sin(ang) * (tg.selected ? 38 : 30), minY, viewH - 28);
      ctx.save();
      if (tg.selected) {
        const pillText = `${tg.icon} ${distM}m`;
        ctx.font = "bold 13.5px sans-serif";
        const pw = Math.max(54, ctx.measureText(pillText).width + 16);
        const ph = 24;
        const rx = bx - pw * 0.5;
        const ry = by - ph * 0.5;
        ctx.fillStyle = "rgba(12, 10, 18, 0.86)";
        ctx.strokeStyle = tg.col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(rx, ry, pw, ph, 7);
        } else {
          ctx.rect(rx, ry, pw, ph);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pillText, bx, by + 0.5);
      } else {
        ctx.fillStyle = "rgba(12, 10, 18, 0.78)";
        ctx.strokeStyle = tg.col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "17px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(tg.icon, bx, by + 0.5);
      }
      ctx.restore();
    }
  }

  H.combat = {
    getWeaponById,
    getStratagemById,
    ensureCompanion,
    snapCompanionToAlien,
    getCompanionScreenPos,
    updateCompanion,
    drawCompanion,
    drawCompanion25D,
    initMissionCombatState,
    initTrainingCombatState,
    fireWeapon,
    startReload,
    switchWeapon,
    throwStratagemBeacon,
    updateMission,
    startHubDropoff,
    updateHubDropoff,
    drawHubDropoff,
    drawCombatWorld,
    drawCombatOverlay,
    damageMonster,
    damageTrainingRock,
  };
})();
