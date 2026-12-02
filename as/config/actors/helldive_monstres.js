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
      name: "Feu-Follet Sismique",
      icon: "☄️",
      hp: 36,
      speed: 118,
      radius: 16,
      aggroRadius: 340,
      attackPower: 9,
      attackRate: 1.0,
      armor: 0,
      tint: "#ff8c42",
      role: "Éclaireur igné • Déclenche une éruption de renforts",
    },
    hd_traqueur: {
      id: "hd_traqueur",
      name: "Ombre de Cendre",
      icon: "🌫️",
      hp: 52,
      speed: 165,
      radius: 18,
      aggroRadius: 380,
      attackPower: 16,
      attackRate: 1.2,
      armor: 0,
      tint: "#ff7b00",
      role: "Spectre d'obsidienne • Embuscade furtive de flanc",
    },
    hd_cracheur: {
      id: "hd_cracheur",
      name: "Vésicule de Magma",
      icon: "🌋",
      hp: 62,
      speed: 86,
      radius: 20,
      aggroRadius: 390,
      attackPower: 14,
      attackRate: 0.75,
      armor: 0,
      tint: "#ff5400",
      role: "Cracheur de lave • Projette des flaques magmatiques",
    },
    hd_chargeur: {
      id: "hd_chargeur",
      name: "Bélier d'Obsidienne",
      icon: "🪨",
      hp: 145,
      speed: 82,
      radius: 28,
      aggroRadius: 420,
      attackPower: 26,
      attackRate: 0.6,
      armor: 0.65,
      tint: "#ff6b35",
      role: "Blindage basaltique • Charge dévastatrice en ligne",
    },
    hd_scarabee: {
      id: "hd_scarabee",
      name: "Braise Rampante",
      icon: "🔥",
      hp: 22,
      speed: 158,
      radius: 12,
      aggroRadius: 360,
      attackPower: 6,
      attackRate: 1.6,
      armor: 0,
      tint: "#ff595e",
      role: "Nuée de braises • Essaim vif de feu et de roche",
    },
    hd_mortier: {
      id: "hd_mortier",
      name: "Caldeira Marcheuse",
      icon: "💥",
      hp: 95,
      speed: 58,
      radius: 24,
      aggroRadius: 520,
      attackPower: 24,
      attackRate: 0.45,
      armor: 0.15,
      tint: "#ff6b35",
      role: "Volcan vivant • Bombardement de roches enflammées",
    },
    hd_sentinelle: {
      id: "hd_sentinelle",
      name: "Éclat Météorique",
      icon: "✨",
      hp: 68,
      speed: 104,
      radius: 18,
      aggroRadius: 430,
      attackPower: 11,
      attackRate: 0.9,
      armor: 0.1,
      tint: "#ff4d00",
      role: "Monolithe incandescent • Visée solaire et rafale ignée",
    },
    hd_titan: {
      id: "hd_titan",
      name: "Colosse Pyroclastique",
      icon: "👹",
      hp: 340,
      speed: 66,
      radius: 38,
      aggroRadius: 500,
      attackPower: 32,
      attackRate: 0.55,
      armor: 0.30,
      tint: "#d90429",
      role: "Seigneur du Cratère • Séisme de lave et volée pyroclastique",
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
              r: 7.5,
              dmg: mon.attackPower,
              col: "#ff5400",
              glow: "#ffbe0b",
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

  // --- Helpers de rendu vectoriel animé (Feu & Roche volcanique) ---
  function drawFlameTongue(ctx, x, y, len, width, angle, t, phase, outerCol, innerCol) {
    const sway = Math.sin(t * 14 + phase) * width * 0.45;
    const flick = 0.85 + 0.25 * Math.sin(t * 21 + phase * 1.7);
    const L = len * flick;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Outer flame
    ctx.fillStyle = outerCol || "#ff5400";
    ctx.beginPath();
    ctx.moveTo(0, -width * 0.55);
    ctx.quadraticCurveTo(L * 0.45, -width * 0.65 + sway * 0.4, L, sway);
    ctx.quadraticCurveTo(L * 0.45, width * 0.65 + sway * 0.4, 0, width * 0.55);
    ctx.closePath();
    ctx.fill();
    // Inner hot core
    ctx.fillStyle = innerCol || "#ffea00";
    ctx.beginPath();
    ctx.moveTo(0, -width * 0.28);
    ctx.quadraticCurveTo(L * 0.32, -width * 0.3 + sway * 0.25, L * 0.62, sway * 0.6);
    ctx.quadraticCurveTo(L * 0.32, width * 0.3 + sway * 0.25, 0, width * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRockPoly(ctx, pts, darkFill, lightFill, rimStroke) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = darkFill;
    ctx.fill();
    if (lightFill) {
      ctx.save();
      ctx.scale(0.72, 0.72);
      ctx.translate(-1.5, -1.5);
      ctx.fillStyle = lightFill;
      ctx.fill();
      ctx.restore();
    }
    if (rimStroke) {
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  }

  function drawOne(ctx, mon, timeSec, _env) {
    if (!mon || mon.hp <= 0) return;
    const t = timeSec || 0;
    const r = mon.radius;
    const alpha = mon.actorId === "hd_traqueur" ? clamp(mon.cloakAlpha, 0.18, 1) : 1;
    const hitW = mon.hitFlash > 0.2;
    const armF = mon.armorFlash > 0.2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 7 + mon.phase);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Telegraphs underneath body
    if (mon.actorId === "hd_chargeur" && mon.state === "telegraph") {
      ctx.save();
      ctx.translate(mon.x, mon.y);
      ctx.rotate(mon.facing);
      const p = 0.32 + 0.35 * Math.sin(t * 22);
      ctx.fillStyle = `rgba(255, 72, 24, ${p.toFixed(3)})`;
      ctx.fillRect(0, -r * 0.85, 290, r * 1.7);
      ctx.strokeStyle = "rgba(255, 200, 70, 0.92)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, -r * 0.85, 290, r * 1.7);
      ctx.restore();
    } else if (mon.actorId === "hd_sentinelle" && mon.state === "aiming") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 110, 20, 0.88)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(mon.x, mon.y);
      ctx.lineTo(mon.x + Math.cos(mon.laserAimAngle) * 380, mon.y + Math.sin(mon.laserAimAngle) * 380);
      ctx.stroke();
      ctx.restore();
    } else if (mon.actorId === "hd_titan" && mon.state === "stomp_telegraph") {
      const prog = 1 - clamp(mon.stateTimer / 0.75, 0, 1);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 95, 0, 0.9)";
      ctx.fillStyle = "rgba(255, 72, 0, 0.18)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(mon.x, mon.y, 135 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (mon.actorId === "hd_eclaireur" && mon.state === "flare" && mon.flareChannel > 0.05) {
      const p = clamp(mon.flareChannel / 1.9, 0, 1);
      ctx.save();
      // Rising magma flare pillar
      const grad = ctx.createLinearGradient(mon.x, mon.y, mon.x, mon.y - 160 * p);
      grad.addColorStop(0, "rgba(255, 190, 40, 0.95)");
      grad.addColorStop(0.5, "rgba(255, 75, 0, 0.65)");
      grad.addColorStop(1, "rgba(255, 40, 0, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 6 + 6 * p;
      ctx.beginPath();
      ctx.moveTo(mon.x, mon.y);
      ctx.lineTo(mon.x, mon.y - 160 * p);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 100, 30, 0.9)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mon.x, mon.y, r + 10 + ((t * 55) % 42), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 110, 40, 0.98)";
      ctx.font = "900 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`🌋 ÉRUPTION ${Math.round(p * 100)}%`, mon.x, mon.y - r - 18);
      ctx.restore();
    }

    // Warm volcanic under-glow + shadow
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(mon.x + 3, mon.y + 6, r * 1.0, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    const glowGrad = ctx.createRadialGradient(mon.x, mon.y, r * 0.15, mon.x, mon.y, r * 1.45);
    glowGrad.addColorStop(0, `rgba(255, 115, 20, ${(0.24 + 0.12 * pulse).toFixed(3)})`);
    glowGrad.addColorStop(1, "rgba(255, 60, 0, 0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(mon.x, mon.y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Body rendered in local facing coordinates
    ctx.save();
    ctx.translate(mon.x, mon.y);
    ctx.rotate(mon.facing);

    if (mon.actorId === "hd_scarabee") {
      // BRAISE RAMPANTE: leaping magma-coal imp with jagged basalt backplate & trailing flame
      const hop = Math.abs(Math.sin(t * 14 + mon.phase)) * 2.5;
      ctx.translate(0, -hop * 0.4);
      // Trailing vector flames
      drawFlameTongue(ctx, -r * 0.65, 0, r * 1.35, r * 0.95, Math.PI, t, mon.phase, "#ff4800", "#ffea00");
      drawFlameTongue(ctx, -r * 0.5, -r * 0.35, r * 0.85, r * 0.5, Math.PI - 0.35, t, mon.phase + 1.2, "#ff6d00", "#ffd166");
      drawFlameTongue(ctx, -r * 0.5, r * 0.35, r * 0.85, r * 0.5, Math.PI + 0.35, t, mon.phase + 2.4, "#ff6d00", "#ffd166");
      // Jagged basalt shard legs
      ctx.strokeStyle = "#2b1d1d";
      ctx.lineWidth = 2.4;
      for (let s = -1; s <= 1; s += 2) {
        const legA = Math.sin(t * 18 + s + mon.phase) * 3.5;
        ctx.beginPath();
        ctx.moveTo(2, s * r * 0.45); ctx.lineTo(legA - 2, s * r * 1.15);
        ctx.moveTo(-4, s * r * 0.45); ctx.lineTo(-legA - 5, s * r * 1.05);
        ctx.stroke();
      }
      // Faceted ember-rock shell
      const pts = [
        [r * 1.05, 0], [r * 0.45, -r * 0.78], [-r * 0.55, -r * 0.72],
        [-r * 0.95, 0], [-r * 0.55, r * 0.72], [r * 0.45, r * 0.78],
      ];
      drawRockPoly(ctx, pts, hitW ? "#ffffff" : "#2e1a1b", hitW ? "#ffffff" : "#4a2826", "#ff6d00");
      // Glowing magma crack down spine
      ctx.strokeStyle = "#ffbe0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, 0); ctx.lineTo(0, -2); ctx.lineTo(r * 0.45, 0);
      ctx.stroke();
      // Fiery eyes
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(r * 0.55, -3.2, 2.3, 0, Math.PI * 2);
      ctx.arc(r * 0.55, 3.2, 2.3, 0, Math.PI * 2);
      ctx.fill();

    } else if (mon.actorId === "hd_eclaireur") {
      // FEU-FOLLET SISMIQUE: blazing fire-crystal orbited by spinning volcanic rocks
      const spin = t * (mon.state === "flare" ? 8.5 : 3.2) + mon.phase;
      // Dancing flame crown
      for (let k = 0; k < 4; k++) {
        const a = Math.PI + (k - 1.5) * 0.42;
        drawFlameTongue(ctx, -r * 0.2, 0, r * 1.15, r * 0.55, a, t, mon.phase + k * 1.3, "#ff5400", "#ffea00");
      }
      // Incandescent crystal core
      ctx.fillStyle = hitW ? "#ffffff" : (mon.state === "flare" ? "#ff2a2a" : "#ff7b00");
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 0); ctx.lineTo(0, -r * 0.68);
      ctx.lineTo(-r * 0.75, 0); ctx.lineTo(0, r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath(); ctx.arc(r * 0.12, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
      // 3 orbiting jagged basalt shards
      for (let i = 0; i < 3; i++) {
        const oa = spin + (i * Math.PI * 2) / 3;
        const ox = Math.cos(oa) * (r * 0.98);
        const oy = Math.sin(oa) * (r * 0.98);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(oa + 0.6);
        drawRockPoly(ctx, [[5.5, 0], [-2, -4.5], [-5, 1.5], [1, 4.5]], "#2b2126", "#544148", "#ff9f1c");
        ctx.restore();
      }

    } else if (mon.actorId === "hd_traqueur") {
      // OMBRE DE CENDRE: volcanic-glass wraith with obsidian scythe blades & ember heart
      const drift = Math.sin(t * 7 + mon.phase) * 2.5;
      // Smoky ash wake
      ctx.fillStyle = "rgba(32, 22, 28, 0.72)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.65, drift * 0.4, r * 0.75, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      drawFlameTongue(ctx, -r * 0.55, 0, r * 1.1, r * 0.62, Math.PI, t, mon.phase, "#c1121f", "#ff9f1c");
      // Angular obsidian torso
      const pts = [
        [r * 0.95, 0], [r * 0.2, -r * 0.68], [-r * 0.85, -r * 0.4],
        [-r * 0.55, 0], [-r * 0.85, r * 0.4], [r * 0.2, r * 0.68],
      ];
      drawRockPoly(ctx, pts, hitW ? "#ffffff" : "#1c1522", hitW ? "#ffffff" : "#3a2c44", "#ff7b00");
      // Razor obsidian scythe-shards
      ctx.fillStyle = "#2b1f33";
      ctx.strokeStyle = "#ffbe0b";
      ctx.lineWidth = 2;
      for (let s = -1; s <= 1; s += 2) {
        const slash = Math.sin(t * 10 + mon.phase) * 0.14 * s;
        ctx.save();
        ctx.rotate(slash);
        ctx.beginPath();
        ctx.moveTo(r * 0.35, s * r * 0.42);
        ctx.lineTo(r * 1.25, s * r * 0.88);
        ctx.lineTo(r * 1.52, s * r * 0.18);
        ctx.lineTo(r * 0.82, s * r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Glowing ember eyes
      ctx.fillStyle = "#ffea00";
      ctx.beginPath();
      ctx.arc(r * 0.5, -3.5, 2.5, 0, Math.PI * 2);
      ctx.arc(r * 0.5, 3.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

    } else if (mon.actorId === "hd_cracheur") {
      // VÉSICULE DE MAGMA: pulsing cracked basalt shell with bubbling molten sac
      const bloat = 1 + 0.09 * Math.sin(t * 6 + mon.phase);
      // Glowing magma belly underneath cracks
      ctx.fillStyle = hitW ? "#ffffff" : "#ff4800";
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, 0, r * 0.96 * bloat, r * 0.88 * bloat, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffbe0b";
      ctx.beginPath();
      ctx.arc(-r * 0.18, 0, r * 0.55 * bloat, 0, Math.PI * 2);
      ctx.fill();
      // Cracked volcanic rock plates wrapping the magma sac
      const plates = [
        [[r * 0.25, -r * 0.82], [-r * 0.55, -r * 0.78], [-r * 0.75, -r * 0.22], [0, -r * 0.28]],
        [[r * 0.25, r * 0.82], [-r * 0.55, r * 0.78], [-r * 0.75, r * 0.22], [0, r * 0.28]],
        [[-r * 0.62, -r * 0.25], [-r * 1.05, 0], [-r * 0.62, r * 0.25], [-r * 0.35, 0]],
      ];
      for (const pl of plates) {
        drawRockPoly(ctx, pl, hitW ? "#ffffff" : "#2f2222", "#4c3836", "#1a1112");
      }
      // Bubbling magma nozzle head
      drawRockPoly(ctx, [
        [r * 1.05, -r * 0.25], [r * 1.05, r * 0.25], [r * 0.45, r * 0.5], [r * 0.32, 0], [r * 0.45, -r * 0.5],
      ], hitW ? "#ffffff" : "#3a2626", "#583c38", "#ff6d00");
      // Bubbling vent animation
      const bub = 2.5 + 2.2 * Math.sin(t * 9 + mon.phase);
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath(); ctx.arc(-r * 0.18, 0, bub, 0, Math.PI * 2); ctx.fill();

    } else if (mon.actorId === "hd_chargeur") {
      // BÉLIER D'OBSIDIENNE: heavy faceted basalt battering-ram + glowing molten core back
      const stomp = Math.sin(t * (mon.state === "charging" ? 20 : 8) + mon.phase) * 2.5;
      // Fiery wake when charging
      if (mon.state === "charging" || mon.state === "telegraph") {
        drawFlameTongue(ctx, -r * 0.8, -r * 0.35, r * 1.4, r * 0.65, Math.PI, t, mon.phase, "#ff4800", "#ffea00");
        drawFlameTongue(ctx, -r * 0.8, r * 0.35, r * 1.4, r * 0.65, Math.PI, t, mon.phase + 1.5, "#ff4800", "#ffea00");
      }
      // Exposed molten magma rear (weakspot)
      ctx.fillStyle = hitW ? "#ffffff" : "#ff5400";
      ctx.beginPath(); ctx.arc(-r * 0.48, 0, r * 0.56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffea00";
      ctx.beginPath(); ctx.arc(-r * 0.52, 0, r * 0.32 + pulse * 2.2, 0, Math.PI * 2); ctx.fill();
      // Heavy rock legs
      ctx.fillStyle = "#261d24";
      ctx.fillRect(-r * 0.15 + stomp, -r * 0.98, 12, 8);
      ctx.fillRect(-r * 0.15 - stomp, r * 0.90, 12, 8);
      // Massive angular obsidian shield carapace
      const shieldPts = [
        [r * 1.18, 0], [r * 0.48, -r * 0.92], [-r * 0.42, -r * 0.84],
        [-r * 0.62, -r * 0.42], [-r * 0.35, 0], [-r * 0.62, r * 0.42],
        [-r * 0.42, r * 0.84], [r * 0.48, r * 0.92],
      ];
      drawRockPoly(
        ctx, shieldPts,
        armF ? "#ffd166" : (hitW ? "#ffffff" : "#25202b"),
        armF ? "#fff3b0" : (hitW ? "#ffffff" : "#443a4c"),
        "#8d99ae"
      );
      // Glowing lava cracks across the basalt armor
      ctx.strokeStyle = "#ff6d00";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, 0); ctx.lineTo(r * 0.1, -r * 0.38); ctx.lineTo(-r * 0.35, -r * 0.32);
      ctx.moveTo(r * 0.65, 0); ctx.lineTo(r * 0.1, r * 0.38); ctx.lineTo(-r * 0.35, r * 0.32);
      ctx.stroke();
      // Twin jagged granite/obsidian horns
      ctx.fillStyle = "#e0d6cc";
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.72, -r * 0.48); ctx.lineTo(r * 1.44, -r * 0.28); ctx.lineTo(r * 0.88, -r * 0.1); ctx.closePath();
      ctx.moveTo(r * 0.72, r * 0.48); ctx.lineTo(r * 1.44, r * 0.28); ctx.lineTo(r * 0.88, r * 0.1); ctx.closePath();
      ctx.fill();
      ctx.stroke();

    } else if (mon.actorId === "hd_mortier") {
      // CALDEIRA MARCHEUSE: walking mini-volcano golem with bubbling lava mouth
      const step = Math.sin(t * 5.5 + mon.phase) * 3.5;
      // 4 sturdy basalt legs
      ctx.strokeStyle = "#2b1d1b";
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const la = (i * Math.PI) / 2 + Math.PI / 4;
        const off = (i % 2 === 0 ? step : -step) * 0.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(la) * r * 0.6, Math.sin(la) * r * 0.6);
        ctx.lineTo(Math.cos(la) * (r * 1.18 + off), Math.sin(la) * (r * 1.18 + off));
        ctx.stroke();
      }
      // Octagonal volcanic cone rock body
      const conePts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + 0.2;
        const rad = r * (i % 2 === 0 ? 1.02 : 0.88);
        conePts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      drawRockPoly(ctx, conePts, hitW ? "#ffffff" : "#342220", "#543832", "#ff6b35");
      // Caldera rim & glowing bubbling magma core
      ctx.fillStyle = "#180b0a";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 110, 15, ${(0.75 + 0.25 * pulse).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffea00";
      ctx.beginPath(); ctx.arc(Math.cos(t * 4) * 3, Math.sin(t * 5) * 3, r * 0.2, 0, Math.PI * 2); ctx.fill();
      // Rising crater flame lick
      drawFlameTongue(ctx, 0, 0, r * 0.85, r * 0.48, -Math.PI * 0.5 - mon.facing, t, mon.phase, "#ff5400", "#ffea00");

    } else if (mon.actorId === "hd_sentinelle") {
      // ÉCLAT MÉTÉORIQUE: hovering fractured meteorite crystal with orbiting fire ring
      const hover = Math.sin(t * 6 + mon.phase) * 3;
      ctx.translate(0, hover);
      // Orbiting ember ring
      ctx.save();
      ctx.rotate(t * 2.8 + mon.phase);
      ctx.strokeStyle = "rgba(255, 140, 20, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // 2 small orbiting fire sparks
      ctx.fillStyle = "#ffea00";
      ctx.beginPath();
      ctx.arc(r * 1.15, 0, 3.2, 0, Math.PI * 2);
      ctx.arc(-r * 1.15, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Fractured hexagonal meteorite monolith
      const hexPts = [
        [r * 1.05, 0], [r * 0.45, -r * 0.88], [-r * 0.58, -r * 0.78],
        [-r * 0.96, 0], [-r * 0.58, r * 0.78], [r * 0.45, r * 0.88],
      ];
      drawRockPoly(ctx, hexPts, hitW ? "#ffffff" : "#261c2c", "#45334d", "#ff7b00");
      // Glowing solar-magma core eye & nozzle
      ctx.fillStyle = "#ff4800";
      ctx.beginPath(); ctx.arc(r * 0.28, 0, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath(); ctx.arc(r * 0.34, 0, 3.2 + pulse * 1.2, 0, Math.PI * 2); ctx.fill();
      // Trailing meteorite flame
      drawFlameTongue(ctx, -r * 0.82, 0, r * 0.95, r * 0.55, Math.PI, t, mon.phase, "#ff5400", "#ffd166");

    } else if (mon.actorId === "hd_titan") {
      // COLOSSE PYROCLASTIQUE: towering elemental boss of basalt rock & roaring lava fire
      const sw = Math.sin(t * 5 + mon.phase) * 5;
      // Roaring flame mane behind shoulders
      for (let k = -2; k <= 2; k++) {
        drawFlameTongue(ctx, -r * 0.35, k * r * 0.3, r * 1.15, r * 0.52, Math.PI + k * 0.22, t, mon.phase + k * 1.1, "#ff4800", "#ffea00");
      }
      // Massive articulated basalt fists / stomping limbs
      for (let s = -1; s <= 1; s += 2) {
        const armSwing = s === 1 ? sw : -sw;
        ctx.save();
        ctx.translate(r * 0.22 + armSwing, s * r * 0.96);
        drawRockPoly(ctx, [[14, -7], [16, 7], [-10, 10], [-14, -4], [-4, -12]], hitW ? "#ffffff" : "#2c181a", "#4e2a28", "#ff6d00");
        ctx.restore();
        // Rear support rock feet
        ctx.fillStyle = "#221014";
        ctx.beginPath();
        ctx.ellipse(-r * 0.35 - armSwing * 0.6, s * r * 0.85, 11, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Towering jagged volcanic torso
      const bodyPts = [
        [r * 1.02, -r * 0.25], [r * 1.02, r * 0.25],
        [r * 0.52, r * 0.88], [-r * 0.45, r * 0.92],
        [-r * 0.98, r * 0.42], [-r * 0.98, -r * 0.42],
        [-r * 0.45, -r * 0.92], [r * 0.52, -r * 0.88],
      ];
      drawRockPoly(
        ctx, bodyPts,
        armF ? "#ffd166" : (hitW ? "#ffffff" : "#241014"),
        armF ? "#fff3b0" : (hitW ? "#ffffff" : "#421e22"),
        "#ff4d00"
      );
      // Glowing magma furnace core + fissures
      ctx.fillStyle = "#ff4800";
      ctx.beginPath(); ctx.arc(-r * 0.08, 0, r * 0.44 + pulse * 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffea00";
      ctx.beginPath(); ctx.arc(-r * 0.08, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, 0); ctx.lineTo(r * 0.45, -r * 0.55);
      ctx.moveTo(-r * 0.08, 0); ctx.lineTo(r * 0.45, r * 0.55);
      ctx.moveTo(-r * 0.08, 0); ctx.lineTo(-r * 0.72, -r * 0.25);
      ctx.moveTo(-r * 0.08, 0); ctx.lineTo(-r * 0.72, r * 0.25);
      ctx.stroke();
      // Burning eyes & volcanic crown horns
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(r * 0.58, -9, 4.6, 0, Math.PI * 2);
      ctx.arc(r * 0.58, 9, 4.6, 0, Math.PI * 2);
      ctx.fill();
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

  function drawEffects(ctx, env) {
    const t = (env && env.timeSec) || 0;
    // Bubbling molten magma pools on ground
    for (const pool of acidPools) {
      const a = clamp(pool.life / pool.maxLife, 0, 1);
      ctx.save();
      const grad = ctx.createRadialGradient(pool.x, pool.y, pool.r * 0.1, pool.x, pool.y, pool.r);
      grad.addColorStop(0, `rgba(255, 224, 90, ${(a * 0.72).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 84, 0, ${(a * 0.58).toFixed(3)})`);
      grad.addColorStop(1, `rgba(48, 18, 14, ${(a * 0.75).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.strokeStyle = `rgba(255, 140, 30, ${(a * 0.78).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Animated lava bubbles
      ctx.fillStyle = `rgba(255, 240, 150, ${(a * 0.85).toFixed(3)})`;
      for (let b = 0; b < 3; b++) {
        const ba = b * 2.1 + pool.x * 0.1;
        const br = pool.r * 0.48;
        const bubR = 2 + 2 * Math.abs(Math.sin(t * 5 + b * 1.7 + pool.y));
        ctx.beginPath();
        ctx.arc(pool.x + Math.cos(ba) * br, pool.y + Math.sin(ba) * br, bubR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Mortar target warnings & flaming meteor boulders
    for (const m of mortarShells) {
      const p = clamp(m.t, 0, 1);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 75, 20, ${(0.45 + 0.5 * p).toFixed(3)})`;
      ctx.fillStyle = `rgba(255, 65, 20, ${(0.10 + 0.22 * p).toFixed(3)})`;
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
      // Flaming volcanic rock boulder
      ctx.fillStyle = "rgba(255, 90, 0, 0.55)";
      ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a2220";
      ctx.strokeStyle = "#ffbe0b";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Enemy projectiles
    for (const p of enemyProjectiles) {
      ctx.save();
      ctx.fillStyle = p.glow || "#ffbe0b";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.col || "#ff4800";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8d6";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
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
