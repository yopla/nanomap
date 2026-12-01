// Acteurs Helldive : 8 types de monstres distincts (config/actors/helldive_monstres.js)
// Enregistre "helldive_monstres" + chaque ID individuel (hd_eclaireur, hd_traqueur, hd_cracheur,
// hd_chargeur, hd_scarabee, hd_mortier, hd_sentinelle, hd_titan) dans window.AssemblageActors.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const U = A.utils || {};

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpAngle(a, b, t) {
    if (U.lerpAngle) return U.lerpAngle(a, b, t);
    const twoPi = Math.PI * 2;
    const diff = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
    return a + diff * t;
  }

  const MONSTER_DEFS = {
    hd_eclaireur: {
      id: "hd_eclaireur",
      name: "Éclaireur Patrouilleur",
      icon: "🪲",
      hp: 36,
      speed: 118,
      radius: 16,
      aggroRadius: 340,
      attackPower: 9,
      attackRate: 1.0,
      armor: 0,
      tint: "#ff8c42",
      role: "Patrouille • Déclenche des renforts si non éliminé",
    },
    hd_traqueur: {
      id: "hd_traqueur",
      name: "Traqueur Caméléon",
      icon: "🦂",
      hp: 52,
      speed: 165,
      radius: 18,
      aggroRadius: 380,
      attackPower: 16,
      attackRate: 1.2,
      armor: 0,
      tint: "#c77dff",
      role: "Furtif • Embuscade de flanc rapide",
    },
    hd_cracheur: {
      id: "hd_cracheur",
      name: "Cracheur de Magma",
      icon: "🦎",
      hp: 62,
      speed: 86,
      radius: 20,
      aggroRadius: 390,
      attackPower: 14,
      attackRate: 0.75,
      armor: 0,
      tint: "#aacc00",
      role: "Distance • Crache acide & flaques brûlantes",
    },
    hd_chargeur: {
      id: "hd_chargeur",
      name: "Chargeur Blindé",
      icon: "🦏",
      hp: 145,
      speed: 82,
      radius: 28,
      aggroRadius: 420,
      attackPower: 26,
      attackRate: 0.6,
      armor: 0.65,
      tint: "#8d99ae",
      role: "Blindé avant • Charge dévastatrice en ligne droite",
    },
    hd_scarabee: {
      id: "hd_scarabee",
      name: "Essaim Cendreux",
      icon: "🐜",
      hp: 22,
      speed: 158,
      radius: 12,
      aggroRadius: 360,
      attackPower: 6,
      attackRate: 1.6,
      armor: 0,
      tint: "#ff595e",
      role: "Essaim • Nuée rapide et agressive",
    },
    hd_mortier: {
      id: "hd_mortier",
      name: "Artilleur Pyro-Mortier",
      icon: "🌋",
      hp: 95,
      speed: 58,
      radius: 24,
      aggroRadius: 520,
      attackPower: 24,
      attackRate: 0.45,
      armor: 0.15,
      tint: "#ff6b35",
      role: "Artillerie • Bombardement parabolique longue portée",
    },
    hd_sentinelle: {
      id: "hd_sentinelle",
      name: "Drone Sentinelle",
      icon: "🤖",
      hp: 68,
      speed: 104,
      radius: 18,
      aggroRadius: 430,
      attackPower: 11,
      attackRate: 0.9,
      armor: 0.1,
      tint: "#ef233c",
      role: "Automate • Visée laser et rafale plasma",
    },
    hd_titan: {
      id: "hd_titan",
      name: "Colossus de Caldeira",
      icon: "👹",
      hp: 340,
      speed: 66,
      radius: 38,
      aggroRadius: 500,
      attackPower: 32,
      attackRate: 0.55,
      armor: 0.30,
      tint: "#d90429",
      role: "Élite • Blindage lourd, onde de choc & volée magma",
    },
  };

  const enemyProjectiles = [];
  const mortarShells = [];
  const acidPools = [];
  const hitSparks = [];
  const shockRings = [];

  let missionCallbacks = {
    onPlayerHit: null,
    onBreachAlert: null,
    checkShieldDome: null,
  };

  function setMissionCallbacks(cbs) {
    missionCallbacks = Object.assign({
      onPlayerHit: null,
      onBreachAlert: null,
      checkShieldDome: null,
    }, cbs || {});
  }

  function reset() {
    enemyProjectiles.length = 0;
    mortarShells.length = 0;
    acidPools.length = 0;
    hitSparks.length = 0;
    shockRings.length = 0;
  }

  function spawnParticles(x, y, count, col, spdMin, spdMax, rMin, rMax, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = spdMin + Math.random() * (spdMax - spdMin);
      const lf = life * (0.65 + Math.random() * 0.65);
      hitSparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: rMin + Math.random() * (rMax - rMin),
        col,
        life: lf,
        maxLife: lf,
      });
    }
  }

  function hitPlayer(dmg, kx, ky, env, sourceTag) {
    if (missionCallbacks && typeof missionCallbacks.onPlayerHit === "function") {
      missionCallbacks.onPlayerHit(dmg, kx, ky, sourceTag);
      return;
    }
    if (env && typeof env.applyAlienKnockback === "function") {
      env.applyAlienKnockback(kx, ky, 28);
    }
  }

  function isBlockedByShieldDome(wx, wy) {
    if (missionCallbacks && typeof missionCallbacks.checkShieldDome === "function") {
      return Boolean(missionCallbacks.checkShieldDome(wx, wy));
    }
    return false;
  }

  function create(x, y, rng, opts) {
    const r = typeof rng === "function" ? rng : Math.random;
    const cfg = opts || {};
    const typeId = MONSTER_DEFS[cfg.id] ? cfg.id : (MONSTER_DEFS[cfg.actorId] ? cfg.actorId : "hd_scarabee");
    const def = MONSTER_DEFS[typeId];
    const scale = Math.max(0.4, Number(cfg.scale ?? 1.0));
    const maxHp = Math.max(1, Math.round(Number(cfg.hp ?? def.hp)));
    const speed = Math.max(0, Number(cfg.speed ?? def.speed));
    const radius = Math.max(8, Number(cfg.radius ?? def.radius) * scale);

    return {
      id: `mon_${Math.floor(r() * 1e9)}_${Math.floor(Math.random() * 9999)}`,
      actorId: typeId,
      name: cfg.name || def.name,
      icon: cfg.icon || def.icon,
      x: Number(x) || 0,
      y: Number(y) || 0,
      vx: 0,
      vy: 0,
      facing: r() * Math.PI * 2,
      scale,
      radius,
      speed,
      aggroRadius: Number(cfg.aggroRadius ?? def.aggroRadius),
      attackPower: Number(cfg.attackPower ?? def.attackPower),
      attackRate: Number(cfg.attackRate ?? def.attackRate),
      armor: Number(cfg.armor ?? def.armor),
      hp: maxHp,
      maxHp,
      tint: cfg.tint || def.tint,
      phase: r() * Math.PI * 2,
      hitFlash: 0,
      armorFlash: 0,
      burnTimer: 0,
      burnDps: 0,
      slowTimer: 0,
      state: "patrol",
      stateTimer: 0,
      attackCd: 0.4 + r() * 0.8,
      specialCd: 1.5 + r() * 2.0,
      patrolAngle: r() * Math.PI * 2,
      patrolTimer: 1 + r() * 2.5,
      // Specific state fields
      flareChannel: 0,
      flareTriggered: false,
      cloakAlpha: typeId === "hd_traqueur" ? 0.24 : 1.0,
      flankSign: r() < 0.5 ? -1 : 1,
      chargeDirX: 0,
      chargeDirY: 0,
      laserAimAngle: 0,
      burstLeft: 0,
      burstTimer: 0,
      isBoss: Boolean(cfg.isBoss || typeId === "hd_titan"),
      alerted: Boolean(cfg.alerted),
    };
  }

  function applyDamageToOne(mon, dmg, knockX = 0, knockY = 0, opts = null) {
    if (!mon || mon.hp <= 0) return { hit: false, killed: false };
    const ap = Boolean(opts && opts.armorPiercing);
    let finalDmg = Math.max(1, Number(dmg) || 0);
    let deflected = false;

    if (!ap && mon.armor > 0) {
      if (mon.actorId === "hd_chargeur") {
        // Frontal armor check using knockback/shot vector
        const kLen = Math.hypot(knockX, knockY);
        if (kLen > 0.001) {
          const hitFromDirX = -knockX / kLen;
          const hitFromDirY = -knockY / kLen;
          const fx = Math.cos(mon.facing);
          const fy = Math.sin(mon.facing);
          const dot = fx * hitFromDirX + fy * hitFromDirY;
          if (dot > 0.15) {
            finalDmg = Math.max(2, Math.round(finalDmg * (1 - mon.armor)));
            deflected = true;
          }
        }
      } else {
        finalDmg = Math.max(2, Math.round(finalDmg * (1 - mon.armor)));
        if (mon.armor >= 0.25) deflected = true;
      }
    }

    const kLen = Math.hypot(knockX, knockY);
    if (kLen > 0.001) {
      const kbResistance = mon.actorId === "hd_titan" ? 0.25 : (mon.actorId === "hd_chargeur" ? 0.35 : 1.0);
      mon.vx += (knockX / kLen) * 145 * kbResistance;
      mon.vy += (knockY / kLen) * 145 * kbResistance;
    }

    if (opts && opts.burnDuration > 0) {
      mon.burnTimer = Math.max(mon.burnTimer || 0, opts.burnDuration);
      mon.burnDps = Math.max(mon.burnDps || 0, Number(opts.burnDps) || 14);
    }

    mon.hp = Math.max(0, mon.hp - finalDmg);
    mon.alerted = true;
    if (deflected) {
      mon.armorFlash = 1.0;
      spawnParticles(mon.x, mon.y, 4, "#ffd166", 70, 150, 2, 3.5, 0.22);
    } else {
      mon.hitFlash = 1.0;
      spawnParticles(mon.x, mon.y, 5, mon.tint || "#ff7b54", 50, 130, 2.2, 4, 0.28);
    }

    if (mon.hp <= 0) {
      spawnParticles(mon.x, mon.y, mon.isBoss ? 24 : 13, mon.tint || "#ff595e", 60, 210, 3, 6.5, 0.45);
      if (mon.isBoss) {
        shockRings.push({ x: mon.x, y: mon.y, r: 10, maxR: 110, life: 0.45, maxLife: 0.45, col: "#ff6b35" });
      }
      return { hit: true, killed: true, deflected, damage: finalDmg };
    }
    return { hit: true, killed: false, deflected, damage: finalDmg };
  }

  function updateOne(mon, dt, timeSec, env, _params) {
    if (!mon || mon.hp <= 0) return;
    if (timeSec && typeof timeSec === "object") {
      env = timeSec;
      timeSec = env.timeSec || 0;
    }
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

    if (mon.hitFlash > 0) mon.hitFlash = Math.max(0, mon.hitFlash - dt * 4.5);
    if (mon.armorFlash > 0) mon.armorFlash = Math.max(0, mon.armorFlash - dt * 4.5);
    if (mon.attackCd > 0) mon.attackCd = Math.max(0, mon.attackCd - dt);
    if (mon.specialCd > 0) mon.specialCd = Math.max(0, mon.specialCd - dt);
    if (mon.slowTimer > 0) mon.slowTimer = Math.max(0, mon.slowTimer - dt);

    // Burn DoT (from Flamethrower / Napalm)
    if (mon.burnTimer > 0) {
      mon.burnTimer = Math.max(0, mon.burnTimer - dt);
      mon.hp = Math.max(0, mon.hp - (mon.burnDps || 14) * dt);
      if (Math.random() < dt * 7) {
        spawnParticles(mon.x + (Math.random() - 0.5) * mon.radius, mon.y - 6, 1, "#ff9f1c", 15, 45, 2.5, 4.5, 0.3);
      }
      if (mon.hp <= 0) return;
    }

    const dx = alien.x - mon.x;
    const dy = alien.y - mon.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const ux = dx / dist;
    const uy = dy / dist;
    const angToPlayer = Math.atan2(dy, dx);
    const aggro = mon.alerted ? Math.max(mon.aggroRadius, 780) : mon.aggroRadius;
    const spdMult = mon.slowTimer > 0 ? 0.52 : 1.0;
    const moveSpd = mon.speed * spdMult;

    let wantVx = 0;
    let wantVy = 0;

    // --- 8 MONSTER AI BEHAVIORS ---
    switch (mon.actorId) {
      case "hd_eclaireur": {
        if (dist <= aggro) {
          mon.alerted = true;
          if (!mon.flareTriggered && dist > 110 && dist < 350) {
            // Stop and channel reinforcement flare
            mon.state = "flare";
            mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 8, 0, 1));
            mon.flareChannel += dt;
            if (mon.flareChannel >= 1.9) {
              mon.flareTriggered = true;
              mon.flareChannel = 0;
              mon.state = "chase";
              shockRings.push({ x: mon.x, y: mon.y, r: 8, maxR: 135, life: 0.55, maxLife: 0.55, col: "#ff4d4d" });
              if (missionCallbacks && typeof missionCallbacks.onBreachAlert === "function") {
                missionCallbacks.onBreachAlert(mon.x, mon.y);
              }
            }
          } else {
            mon.state = "chase";
            mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 8, 0, 1));
            if (dist > mon.radius + 16) {
              wantVx = ux * moveSpd;
              wantVy = uy * moveSpd;
            }
            if (dist <= mon.radius + 22 && mon.attackCd <= 0) {
              mon.attackCd = 1 / mon.attackRate;
              hitPlayer(mon.attackPower, ux, uy, env, "hd_eclaireur");
            }
          }
        } else {
          mon.flareChannel = Math.max(0, mon.flareChannel - dt * 0.6);
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 2.4;
            mon.patrolTimer = 1.5 + Math.random() * 2.5;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 5, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.45;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.45;
        }
        break;
      }

      case "hd_traqueur": {
        if (dist <= aggro) {
          mon.alerted = true;
          if (mon.state === "retreat") {
            mon.stateTimer -= dt;
            mon.cloakAlpha = lerp(mon.cloakAlpha, 0.22, clamp(dt * 6, 0, 1));
            wantVx = (-ux + -uy * mon.flankSign * 0.8) * moveSpd * 1.1;
            wantVy = (-uy + ux * mon.flankSign * 0.8) * moveSpd * 1.1;
            if (mon.stateTimer <= 0) mon.state = "stalk";
          } else {
            mon.state = "stalk";
            const close = dist < 110;
            mon.cloakAlpha = lerp(mon.cloakAlpha, close ? 1.0 : 0.24, clamp(dt * 8, 0, 1));
            // Flank curve until close
            const flankWeight = dist > 120 ? 0.55 * mon.flankSign : 0;
            const dirX = ux - uy * flankWeight;
            const dirY = uy + ux * flankWeight;
            const dLen = Math.hypot(dirX, dirY) || 1;
            mon.facing = lerpAngle(mon.facing, Math.atan2(dirY, dirX), clamp(dt * 10, 0, 1));
            wantVx = (dirX / dLen) * moveSpd * (close ? 1.28 : 1.0);
            wantVy = (dirY / dLen) * moveSpd * (close ? 1.28 : 1.0);
            if (dist <= mon.radius + 20 && mon.attackCd <= 0) {
              mon.attackCd = 1 / mon.attackRate;
              hitPlayer(mon.attackPower, ux, uy, env, "hd_traqueur");
              mon.state = "retreat";
              mon.stateTimer = 0.75;
            }
          }
        } else {
          mon.cloakAlpha = lerp(mon.cloakAlpha, 0.28, clamp(dt * 4, 0, 1));
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 2.0;
            mon.patrolTimer = 1.2 + Math.random() * 2;
          }
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.4;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.4;
        }
        break;
      }

      case "hd_cracheur": {
        if (dist <= aggro) {
          mon.alerted = true;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 7, 0, 1));
          if (dist > 280) {
            wantVx = ux * moveSpd;
            wantVy = uy * moveSpd;
          } else if (dist < 155) {
            wantVx = -ux * moveSpd * 0.85;
            wantVy = -uy * moveSpd * 0.85;
          } else {
            // Strafe gently
            wantVx = -uy * moveSpd * 0.35 * mon.flankSign;
            wantVy = ux * moveSpd * 0.35 * mon.flankSign;
          }
          if (dist <= 350 && mon.attackCd <= 0) {
            mon.attackCd = 1 / mon.attackRate;
            const pSpd = 290;
            enemyProjectiles.push({
              x: mon.x + ux * (mon.radius + 4),
              y: mon.y + uy * (mon.radius + 4),
              vx: ux * pSpd,
              vy: uy * pSpd,
              r: 7,
              dmg: mon.attackPower,
              col: "#aacc00",
              glow: "#e9ff70",
              life: 1.45,
              leavesPool: true,
            });
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 1.8;
            mon.patrolTimer = 1.6 + Math.random() * 2;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 4, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.35;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.35;
        }
        break;
      }

      case "hd_chargeur": {
        if (mon.state === "telegraph") {
          mon.stateTimer -= dt;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 4, 0, 1));
          mon.chargeDirX = Math.cos(mon.facing);
          mon.chargeDirY = Math.sin(mon.facing);
          if (mon.stateTimer <= 0) {
            mon.state = "charging";
            mon.stateTimer = 1.05;
          }
        } else if (mon.state === "charging") {
          mon.stateTimer -= dt;
          const rushSpd = 320 * spdMult;
          wantVx = mon.chargeDirX * rushSpd;
          wantVy = mon.chargeDirY * rushSpd;
          if (dist <= mon.radius + 22 && mon.attackCd <= 0) {
            mon.attackCd = 0.9;
            hitPlayer(mon.attackPower, mon.chargeDirX, mon.chargeDirY, env, "hd_chargeur");
            mon.state = "stunned";
            mon.stateTimer = 0.85;
          }
          if (env && typeof env.checkColliderHit === "function") {
            const nx = mon.x + wantVx * dt;
            const ny = mon.y + wantVy * dt;
            if (env.checkColliderHit(nx, ny, mon.radius * 0.7)) {
              shockRings.push({ x: mon.x, y: mon.y, r: 8, maxR: 56, life: 0.3, maxLife: 0.3, col: "#ffb703" });
              mon.state = "stunned";
              mon.stateTimer = 1.25;
              wantVx = -mon.chargeDirX * 40;
              wantVy = -mon.chargeDirY * 40;
            }
          }
          if (mon.stateTimer <= 0) {
            mon.state = "chase";
            mon.specialCd = 3.2;
          }
        } else if (mon.state === "stunned") {
          mon.stateTimer -= dt;
          if (mon.stateTimer <= 0) {
            mon.state = "chase";
            mon.specialCd = 2.6;
          }
        } else if (dist <= aggro) {
          mon.alerted = true;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 4.5, 0, 1));
          if (dist > 140 && dist < 390 && mon.specialCd <= 0) {
            mon.state = "telegraph";
            mon.stateTimer = 0.85;
            mon.chargeDirX = ux;
            mon.chargeDirY = uy;
          } else {
            wantVx = ux * moveSpd;
            wantVy = uy * moveSpd;
            if (dist <= mon.radius + 22 && mon.attackCd <= 0) {
              mon.attackCd = 1 / mon.attackRate;
              hitPlayer(mon.attackPower * 0.75, ux, uy, env, "hd_chargeur");
            }
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 1.4;
            mon.patrolTimer = 2 + Math.random() * 2;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 3, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.35;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.35;
        }
        break;
      }

      case "hd_scarabee": {
        if (dist <= aggro) {
          mon.alerted = true;
          const jitter = Math.sin((timeSec || 0) * 9 + mon.phase) * 0.42;
          const dirX = ux - uy * jitter;
          const dirY = uy + ux * jitter;
          const dLen = Math.hypot(dirX, dirY) || 1;
          mon.facing = lerpAngle(mon.facing, Math.atan2(dirY, dirX), clamp(dt * 12, 0, 1));
          if (dist > mon.radius + 12) {
            wantVx = (dirX / dLen) * moveSpd;
            wantVy = (dirY / dLen) * moveSpd;
          }
          if (dist <= mon.radius + 18 && mon.attackCd <= 0) {
            mon.attackCd = 1 / mon.attackRate;
            hitPlayer(mon.attackPower, ux, uy, env, "hd_scarabee");
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 2.5;
            mon.patrolTimer = 1 + Math.random() * 1.5;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 8, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.5;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.5;
        }
        break;
      }

      case "hd_mortier": {
        if (dist <= aggro) {
          mon.alerted = true;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 4, 0, 1));
          if (dist > 450) {
            wantVx = ux * moveSpd;
            wantVy = uy * moveSpd;
          } else if (dist < 220) {
            wantVx = -ux * moveSpd * 0.7;
            wantVy = -uy * moveSpd * 0.7;
          }
          if (dist <= 510 && dist >= 140 && mon.attackCd <= 0) {
            mon.attackCd = 1 / mon.attackRate;
            const tx = alien.x + (Math.random() - 0.5) * 44;
            const ty = alien.y + (Math.random() - 0.5) * 44;
            mortarShells.push({
              sx: mon.x,
              sy: mon.y,
              tx,
              ty,
              t: 0,
              duration: 1.35,
              blastR: 62,
              dmg: mon.attackPower,
            });
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 1.2;
            mon.patrolTimer = 2.4 + Math.random() * 2;
          }
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.3;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.3;
        }
        break;
      }

      case "hd_sentinelle": {
        if (dist <= aggro) {
          mon.alerted = true;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 8, 0, 1));
          if (mon.state === "aiming") {
            mon.stateTimer -= dt;
            mon.laserAimAngle = angToPlayer;
            if (mon.stateTimer <= 0) {
              mon.state = "burst";
              mon.burstLeft = 3;
              mon.burstTimer = 0;
            }
          } else if (mon.state === "burst") {
            mon.burstTimer -= dt;
            if (mon.burstTimer <= 0 && mon.burstLeft > 0) {
              mon.burstLeft--;
              mon.burstTimer = 0.14;
              const a = mon.facing + (Math.random() - 0.5) * 0.08;
              const spd = 420;
              enemyProjectiles.push({
                x: mon.x + Math.cos(a) * (mon.radius + 5),
                y: mon.y + Math.sin(a) * (mon.radius + 5),
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 5,
                dmg: mon.attackPower,
                col: "#ff2a54",
                glow: "#ff8fa3",
                life: 1.2,
                leavesPool: false,
              });
            }
            if (mon.burstLeft <= 0) {
              mon.state = "strafe";
              mon.attackCd = 1.35;
            }
          } else {
            if (dist > 280) {
              wantVx = ux * moveSpd;
              wantVy = uy * moveSpd;
            } else if (dist < 150) {
              wantVx = -ux * moveSpd * 0.8;
              wantVy = -uy * moveSpd * 0.8;
            } else {
              wantVx = -uy * moveSpd * 0.75 * mon.flankSign;
              wantVy = ux * moveSpd * 0.75 * mon.flankSign;
            }
            if (dist <= 390 && mon.attackCd <= 0) {
              mon.state = "aiming";
              mon.stateTimer = 0.65;
              mon.laserAimAngle = angToPlayer;
            }
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 1.8;
            mon.patrolTimer = 1.6 + Math.random() * 2;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 6, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.45;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.45;
        }
        break;
      }

      case "hd_titan": {
        if (dist <= aggro) {
          mon.alerted = true;
          mon.facing = lerpAngle(mon.facing, angToPlayer, clamp(dt * 3.8, 0, 1));
          if (mon.state === "stomp_telegraph") {
            mon.stateTimer -= dt;
            if (mon.stateTimer <= 0) {
              mon.state = "chase";
              mon.specialCd = 3.8;
              shockRings.push({ x: mon.x, y: mon.y, r: 18, maxR: 135, life: 0.42, maxLife: 0.42, col: "#ff4d00" });
              if (dist <= 135) {
                hitPlayer(mon.attackPower, ux, uy, env, "hd_titan_stomp");
              }
              // Radial magma bolts
              for (let k = 0; k < 6; k++) {
                const a = angToPlayer + (k * Math.PI * 2) / 6;
                enemyProjectiles.push({
                  x: mon.x + Math.cos(a) * mon.radius,
                  y: mon.y + Math.sin(a) * mon.radius,
                  vx: Math.cos(a) * 260,
                  vy: Math.sin(a) * 260,
                  r: 7,
                  dmg: Math.round(mon.attackPower * 0.55),
                  col: "#ff6d00",
                  glow: "#ffb703",
                  life: 1.3,
                  leavesPool: false,
                });
              }
            }
          } else {
            if (dist > mon.radius + 26) {
              wantVx = ux * moveSpd;
              wantVy = uy * moveSpd;
            }
            if (dist <= 125 && mon.specialCd <= 0) {
              mon.state = "stomp_telegraph";
              mon.stateTimer = 0.75;
            } else if (dist <= mon.radius + 26 && mon.attackCd <= 0) {
              mon.attackCd = 1 / mon.attackRate;
              hitPlayer(mon.attackPower * 0.8, ux, uy, env, "hd_titan");
            } else if (dist > 160 && dist < 410 && mon.specialCd <= 0) {
              mon.specialCd = 3.2;
              for (let spread = -1; spread <= 1; spread++) {
                const a = angToPlayer + spread * 0.22;
                enemyProjectiles.push({
                  x: mon.x + Math.cos(a) * mon.radius,
                  y: mon.y + Math.sin(a) * mon.radius,
                  vx: Math.cos(a) * 295,
                  vy: Math.sin(a) * 295,
                  r: 7.5,
                  dmg: Math.round(mon.attackPower * 0.6),
                  col: "#ff5400",
                  glow: "#ffd166",
                  life: 1.35,
                  leavesPool: false,
                });
              }
            }
          }
        } else {
          mon.patrolTimer -= dt;
          if (mon.patrolTimer <= 0) {
            mon.patrolAngle += (Math.random() - 0.5) * 1.1;
            mon.patrolTimer = 2.5 + Math.random() * 2;
          }
          mon.facing = lerpAngle(mon.facing, mon.patrolAngle, clamp(dt * 3, 0, 1));
          wantVx = Math.cos(mon.patrolAngle) * moveSpd * 0.3;
          wantVy = Math.sin(mon.patrolAngle) * moveSpd * 0.3;
        }
        break;
      }
    }

    // Smooth velocity blend (preserves knockback impulses)
    const blend = clamp(dt * 8, 0, 1);
    mon.vx = lerp(mon.vx, wantVx, blend);
    mon.vy = lerp(mon.vy, wantVy, blend);
    mon.x += mon.vx * dt;
    mon.y += mon.vy * dt;
  }

  function updateEffects(dt, env) {
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

    // Enemy projectiles
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const p = enemyProjectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        if (p.leavesPool) {
          acidPools.push({ x: p.x, y: p.y, r: 28, life: 3.5, maxLife: 3.5, dmgCd: 0 });
        }
        enemyProjectiles.splice(i, 1);
        continue;
      }
      if (isBlockedByShieldDome(p.x, p.y)) {
        spawnParticles(p.x, p.y, 4, "#4cc9f0", 40, 100, 2, 3.5, 0.2);
        enemyProjectiles.splice(i, 1);
        continue;
      }
      if (env && typeof env.checkColliderHit === "function" && env.checkColliderHit(p.x, p.y, p.r)) {
        if (p.leavesPool) {
          acidPools.push({ x: p.x, y: p.y, r: 26, life: 3.5, maxLife: 3.5, dmgCd: 0 });
        }
        enemyProjectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - alien.x, p.y - alien.y) <= p.r + 16) {
        const len = Math.hypot(p.vx, p.vy) || 1;
        hitPlayer(p.dmg, p.vx / len, p.vy / len, env, "projectile");
        if (p.leavesPool) {
          acidPools.push({ x: p.x, y: p.y, r: 28, life: 3.5, maxLife: 3.5, dmgCd: 0.4 });
        }
        enemyProjectiles.splice(i, 1);
      }
    }

    // Mortar parabolic shells
    for (let i = mortarShells.length - 1; i >= 0; i--) {
      const m = mortarShells[i];
      m.t += dt / m.duration;
      if (m.t >= 1) {
        shockRings.push({ x: m.tx, y: m.ty, r: 8, maxR: m.blastR, life: 0.35, maxLife: 0.35, col: "#ff5400" });
        spawnParticles(m.tx, m.ty, 12, "#ff7b00", 60, 190, 2.5, 5.5, 0.35);
        if (!isBlockedByShieldDome(m.tx, m.ty)) {
          const d = Math.hypot(alien.x - m.tx, alien.y - m.ty);
          if (d <= m.blastR + 14) {
            const dx = alien.x - m.tx;
            const dy = alien.y - m.ty;
            hitPlayer(m.dmg, dx, dy, env, "mortar");
          }
        }
        mortarShells.splice(i, 1);
      }
    }

    // Acid pools
    for (let i = acidPools.length - 1; i >= 0; i--) {
      const pool = acidPools[i];
      pool.life -= dt;
      if (pool.dmgCd > 0) pool.dmgCd -= dt;
      if (pool.life <= 0) {
        acidPools.splice(i, 1);
        continue;
      }
      if (pool.dmgCd <= 0 && Math.hypot(alien.x - pool.x, alien.y - pool.y) <= pool.r + 12) {
        pool.dmgCd = 0.55;
        hitPlayer(6, alien.x - pool.x, alien.y - pool.y, env, "acid_pool");
      }
    }

    // Hit sparks
    for (let i = hitSparks.length - 1; i >= 0; i--) {
      const s = hitSparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.exp(-5 * dt);
      s.vy *= Math.exp(-5 * dt);
      if (s.life <= 0) hitSparks.splice(i, 1);
    }

    // Shock rings
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.life -= dt;
      if (sr.life <= 0) shockRings.splice(i, 1);
    }
  }

  function drawOne(ctx, mon, timeSec, _env) {
    if (!mon || mon.hp <= 0) return;
    const t = timeSec || 0;
    const r = mon.radius;
    const alpha = mon.actorId === "hd_traqueur" ? clamp(mon.cloakAlpha, 0.18, 1) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Telegraphs underneath body
    if (mon.actorId === "hd_chargeur" && mon.state === "telegraph") {
      ctx.save();
      ctx.translate(mon.x, mon.y);
      ctx.rotate(mon.facing);
      const pulse = 0.35 + 0.35 * Math.sin(t * 22);
      ctx.fillStyle = `rgba(255, 65, 54, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, -r * 0.85, 290, r * 1.7);
      ctx.strokeStyle = "rgba(255, 190, 90, 0.9)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, -r * 0.85, 290, r * 1.7);
      ctx.restore();
    } else if (mon.actorId === "hd_sentinelle" && mon.state === "aiming") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 42, 84, 0.8)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(mon.x, mon.y);
      ctx.lineTo(mon.x + Math.cos(mon.laserAimAngle) * 380, mon.y + Math.sin(mon.laserAimAngle) * 380);
      ctx.stroke();
      ctx.restore();
    } else if (mon.actorId === "hd_titan" && mon.state === "stomp_telegraph") {
      const prog = 1 - clamp(mon.stateTimer / 0.75, 0, 1);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 84, 0, 0.85)";
      ctx.fillStyle = "rgba(255, 84, 0, 0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mon.x, mon.y, 135 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (mon.actorId === "hd_eclaireur" && mon.state === "flare" && mon.flareChannel > 0.05) {
      const p = clamp(mon.flareChannel / 1.9, 0, 1);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 90, 50, 0.9)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mon.x, mon.y, r + 10 + ((t * 55) % 42), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 60, 40, 0.95)";
      ctx.font = "900 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`⚠️ ALERTE ${Math.round(p * 100)}%`, mon.x, mon.y - r - 18);
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.36)";
    ctx.beginPath();
    ctx.ellipse(mon.x + 3, mon.y + 6, r * 0.95, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body rendered in local facing coordinates
    ctx.save();
    ctx.translate(mon.x, mon.y);
    ctx.rotate(mon.facing);
    const wiggle = Math.sin(t * 9 + mon.phase) * 0.18;

    if (mon.actorId === "hd_scarabee") {
      // Fast 6-legged swarmer bug
      ctx.strokeStyle = "#5c1414";
      ctx.lineWidth = 2.2;
      for (let s = -1; s <= 1; s++) {
        const legOff = s * 4.5 + Math.sin(t * 16 + s + mon.phase) * 2.5;
        ctx.beginPath();
        ctx.moveTo(legOff, -r * 0.5); ctx.lineTo(legOff - 3, -r * 1.15);
        ctx.moveTo(legOff, r * 0.5); ctx.lineTo(legOff - 3, r * 1.15);
        ctx.stroke();
      }
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#801b1b";
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff595e";
      ctx.beginPath(); ctx.ellipse(-r * 0.25, 0, r * 0.45, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe66d";
      ctx.beginPath(); ctx.arc(r * 0.65, -3.5, 2.2, 0, Math.PI * 2); ctx.arc(r * 0.65, 3.5, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (mon.actorId === "hd_eclaireur") {
      // Scout bug with antenna dish
      ctx.strokeStyle = "#7a3b0e";
      ctx.lineWidth = 2.5;
      for (let s = -1; s <= 1; s++) {
        const l = s * 6 + wiggle * 10;
        ctx.beginPath();
        ctx.moveTo(l, -r * 0.55); ctx.lineTo(l + 2, -r * 1.18);
        ctx.moveTo(l, r * 0.55); ctx.lineTo(l + 2, r * 1.18);
        ctx.stroke();
      }
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#d96b27";
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.0, r * 0.76, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Sensor antennae
      ctx.strokeStyle = mon.state === "flare" ? "#ff2a2a" : "#ffbe0b";
      ctx.beginPath();
      ctx.moveTo(r * 0.5, -4); ctx.lineTo(r * 1.25, -8);
      ctx.moveTo(r * 0.5, 4); ctx.lineTo(r * 1.25, 8);
      ctx.stroke();
    } else if (mon.actorId === "hd_traqueur") {
      // Predator stalker with scythe claws
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#5a189a";
      ctx.beginPath(); ctx.ellipse(-2, 0, r * 1.05, r * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#e0aaff";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, -r * 0.45); ctx.lineTo(r * 1.25, -r * 0.85); ctx.lineTo(r * 1.48, -r * 0.2);
      ctx.moveTo(r * 0.4, r * 0.45); ctx.lineTo(r * 1.25, r * 0.85); ctx.lineTo(r * 1.48, r * 0.2);
      ctx.stroke();
      ctx.fillStyle = "#ff007f";
      ctx.beginPath(); ctx.arc(r * 0.6, -4, 2.6, 0, Math.PI * 2); ctx.arc(r * 0.6, 4, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (mon.actorId === "hd_cracheur") {
      // Bloated glowing magma/acid spitter
      const bloat = 1 + 0.08 * Math.sin(t * 5 + mon.phase);
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#4f772d";
      ctx.beginPath(); ctx.ellipse(-r * 0.2, 0, r * 0.95 * bloat, r * 0.85 * bloat, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d9ed92";
      ctx.beginPath(); ctx.arc(-r * 0.3, 0, r * 0.5 * bloat, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#31572c";
      ctx.beginPath(); ctx.arc(r * 0.55, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath(); ctx.arc(r * 0.72, -4, 2.5, 0, Math.PI * 2); ctx.arc(r * 0.72, 4, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (mon.actorId === "hd_chargeur") {
      // Heavy obsidian armored front shield + glowing orange rear abdomen
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#ff6b00";
      ctx.beginPath(); ctx.arc(-r * 0.42, 0, r * 0.54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mon.armorFlash > 0.2 ? "#ffd166" : (mon.hitFlash > 0.2 ? "#ffffff" : "#2b2d42");
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.lineTo(r * 0.25, -r * 0.95);
      ctx.lineTo(-r * 0.55, -r * 0.72);
      ctx.lineTo(-r * 0.55, r * 0.72);
      ctx.lineTo(r * 0.25, r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8d99ae";
      ctx.lineWidth = 3;
      ctx.stroke();
      // Horns
      ctx.fillStyle = "#edf2f4";
      ctx.beginPath();
      ctx.moveTo(r * 0.7, -r * 0.45); ctx.lineTo(r * 1.38, -r * 0.25); ctx.lineTo(r * 0.85, -r * 0.1);
      ctx.moveTo(r * 0.7, r * 0.45); ctx.lineTo(r * 1.38, r * 0.25); ctx.lineTo(r * 0.85, r * 0.1);
      ctx.fill();
    } else if (mon.actorId === "hd_mortier") {
      // Living volcanic artillery shell
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#3d2622";
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff6b35";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#1a0e0d";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 130, 30, ${(0.65 + 0.35 * Math.sin(t * 6 + mon.phase)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
    } else if (mon.actorId === "hd_sentinelle") {
      // Hovering Automaton Drone
      const hover = Math.sin(t * 6 + mon.phase) * 2.5;
      ctx.translate(0, hover);
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : "#2b2d42";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#adb5bd";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Glowing red cyclops eye + gun barrel
      ctx.fillStyle = "#ef233c";
      ctx.beginPath(); ctx.arc(r * 0.38, 0, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6c757d";
      ctx.fillRect(r * 0.55, -2.5, r * 0.65, 5);
    } else if (mon.actorId === "hd_titan") {
      // Towering boss with molten cracks & heavy legs
      ctx.strokeStyle = "#3a0e0e";
      ctx.lineWidth = 5;
      for (let s = -1; s <= 1; s += 2) {
        const sw = Math.sin(t * 5 + s) * 4;
        ctx.beginPath();
        ctx.moveTo(0, s * r * 0.6); ctx.lineTo(-8 + sw, s * r * 1.25);
        ctx.moveTo(12, s * r * 0.55); ctx.lineTo(18 - sw, s * r * 1.18);
        ctx.stroke();
      }
      ctx.fillStyle = mon.hitFlash > 0.2 ? "#ffffff" : (mon.armorFlash > 0.2 ? "#ffd166" : "#240a0e");
      ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff4d00";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Lava core & eyes
      ctx.fillStyle = "#ff5400";
      ctx.beginPath(); ctx.arc(-r * 0.15, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffbe0b";
      ctx.beginPath(); ctx.arc(r * 0.55, -8, 4.2, 0, Math.PI * 2); ctx.arc(r * 0.55, 8, 4.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();

    // Burn visual aura
    if (mon.burnTimer > 0) {
      ctx.strokeStyle = "rgba(255, 140, 20, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mon.x, mon.y, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // HP bar if damaged or boss
    if (mon.hp < mon.maxHp || mon.isBoss) {
      const bw = Math.max(28, r * 1.8);
      const bx = mon.x - bw * 0.5;
      const by = mon.y - r - 11;
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(bx, by, bw, mon.isBoss ? 6 : 4.5);
      ctx.fillStyle = mon.isBoss ? "#ff9f1c" : "#ff4d6d";
      ctx.fillRect(bx, by, bw * clamp(mon.hp / mon.maxHp, 0, 1), mon.isBoss ? 6 : 4.5);
    }

    ctx.restore();
  }

  function draw25D(ctx, mon, projectPoint, _eased, timeSec, env) {
    if (!mon || mon.hp <= 0) return;
    const pt = projectPoint(mon.x, mon.y, mon.actorId === "hd_sentinelle" ? 22 : 0);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale, pt.scale);
    ctx.translate(-mon.x, -mon.y);
    drawOne(ctx, mon, timeSec, env);
    ctx.restore();
  }

  function drawEffects(ctx, _env) {
    // Acid pools on ground
    for (const pool of acidPools) {
      const a = clamp(pool.life / pool.maxLife, 0, 1);
      ctx.save();
      ctx.fillStyle = `rgba(170, 204, 0, ${(a * 0.42).toFixed(3)})`;
      ctx.strokeStyle = `rgba(233, 255, 112, ${(a * 0.7).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Mortar target warnings & arcing shells
    for (const m of mortarShells) {
      const p = clamp(m.t, 0, 1);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 65, 54, ${(0.45 + 0.5 * p).toFixed(3)})`;
      ctx.fillStyle = `rgba(255, 65, 54, ${(0.10 + 0.20 * p).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(m.tx, m.ty, m.blastR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.tx, m.ty, Math.max(4, m.blastR * (1 - p)), 0, Math.PI * 2);
      ctx.stroke();

      const sx = lerp(m.sx, m.tx, p);
      const sy = lerp(m.sy, m.ty, p) - Math.sin(p * Math.PI) * 145;
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Enemy projectiles
    for (const p of enemyProjectiles) {
      ctx.save();
      ctx.fillStyle = p.glow || "#ff99ac";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.col || "#ff2a54";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shock rings
    for (const sr of shockRings) {
      const p = 1 - clamp(sr.life / sr.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = sr.col || "#ff5400";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, lerp(sr.r, sr.maxR, p), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hit sparks
    for (const s of hitSparks) {
      const a = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = s.col || "#ff7b54";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function collect25DEffects(push, _bounds) {
    if (typeof push !== "function") return;
    for (const p of enemyProjectiles) {
      push(p.y, (ctx, projectPoint) => {
        const pt = projectPoint(p.x, p.y, 12);
        ctx.fillStyle = p.col || "#ff2a54";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.r * pt.scale, 0, Math.PI * 2);
        ctx.fill();
      }, p.x);
    }
  }

  function deflectProjectilesAt(wx, wy, radius) {
    let count = 0;
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const p = enemyProjectiles[i];
      if (Math.hypot(p.x - wx, p.y - wy) <= radius + p.r) {
        enemyProjectiles.splice(i, 1);
        count++;
      }
    }
    return count;
  }

  const mod = {
    MONSTER_DEFS,
    getDefs: () => MONSTER_DEFS,
    setMissionCallbacks,
    create,
    updateOne,
    drawOne,
    draw25D,
    applyDamageToOne,
    updateEffects,
    drawEffects,
    collect25DEffects,
    deflectProjectilesAt,
    reset,
  };

  A["helldive_monstres"] = mod;
  for (const id of Object.keys(MONSTER_DEFS)) {
    A[id] = Object.assign({}, mod, {
      create: (x, y, rng, opts) => create(x, y, rng, Object.assign({}, opts || {}, { actorId: id })),
    });
  }
})();
