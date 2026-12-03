// Moteur de combat temps réel, animations, projectiles, capture et gestion d'équipe
// (config/biomes/dinopok/dinopok_combat.js)
(function () {
  const D = (window.DinopokBiome = window.DinopokBiome || {});

  function getActorsMod() {
    return window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
  }

  function addFloatingText(state, x, y, text, color = "#ffffff", size = 13) {
    state.floatingTexts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      size,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function spawnParticles(state, x, y, color, count = 10, speed = 110, life = 0.45) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
      });
    }
  }

  function createTeamMember(state, speciesId, level = 1) {
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[speciesId];
    if (!sp) return null;
    const hpScale = 1 + (level - 1) * 0.14;
    const maxHp = Math.round(sp.hp * hpScale);
    return {
      uid: state.nextUid++,
      speciesId: sp.id,
      level,
      xp: 0,
      xpNext: level * 45,
      hp: maxHp,
      maxHp,
      deployed: false,
      selectedMoveIdx: 0,
      cooldowns: [0, 0, 0],
      buffPower: 1,
      buffSpeed: 1,
      buffTimer: 0,
      shieldHp: 0,
    };
  }

  function createDeployedEntity(teamMember, x, y) {
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[teamMember.speciesId];
    return {
      uid: teamMember.uid,
      actorId: sp.id,
      speciesId: sp.id,
      isAlly: true,
      level: teamMember.level,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: sp.radius,
      hp: teamMember.hp,
      maxHp: teamMember.maxHp,
      speed: sp.speed,
      shieldHp: teamMember.shieldHp || 0,
      buffPower: teamMember.buffPower || 1,
      buffSpeed: teamMember.buffSpeed || 1,
      buffTimer: teamMember.buffTimer || 0,
      slowTimer: 0,
      animTimer: 0,
      animType: "",
      hitFlash: 0,
      walkPhase: Math.random() * 6,
      seed: teamMember.uid,
      teamRef: teamMember,
    };
  }

  function syncTeamFromDeployed(state) {
    for (const d of state.deployedDinos) {
      if (d.teamRef) {
        d.teamRef.hp = Math.max(0, Math.round(d.hp));
        d.teamRef.maxHp = d.maxHp;
        d.teamRef.shieldHp = d.shieldHp || 0;
        d.teamRef.buffPower = d.buffPower || 1;
        d.teamRef.buffSpeed = d.buffSpeed || 1;
        d.teamRef.buffTimer = d.buffTimer || 0;
        d.teamRef.level = d.level;
      }
    }
  }

  const MAX_DEPLOYED_DINOS = 3;

  function deployDino(state, uid, env) {
    const member = state.team.find((m) => m.uid === uid);
    if (!member || member.hp <= 0) return false;
    if (member.deployed) return true;

    // Max 3 dinos déployés simultanément
    while (state.deployedDinos.length >= MAX_DEPLOYED_DINOS) {
      const oldest = state.deployedDinos[0];
      recallDino(state, oldest.uid, env, true);
    }

    const alien = (env && env.alien) || { x: 0, y: 0 };
    const offAngles = [0.55, -0.55, Math.PI];
    const offAngle = offAngles[state.deployedDinos.length % offAngles.length];
    let sx = alien.x + Math.cos(offAngle) * 46;
    let sy = alien.y + Math.sin(offAngle) * 46;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[member.speciesId];
    const tmp = { x: sx, y: sy };
    D.map.resolveEntityMapCollision(tmp, state, { radius: sp ? sp.radius : 20, flying: Boolean(sp && sp.flying) });

    member.deployed = true;
    const ent = createDeployedEntity(member, tmp.x, tmp.y);
    state.deployedDinos.push(ent);

    state.beams.push({ x1: alien.x, y1: alien.y, x2: ent.x, y2: ent.y, color: "#4ade80", life: 0.35, maxLife: 0.35, width: 8 });
    spawnParticles(state, ent.x, ent.y, "#4ade80", 14, 130, 0.5);
    addFloatingText(state, ent.x, ent.y - 28, `${sp ? sp.name : "Dino"} Go !`, "#86efac", 13);
    D.playSound("deploy");
    return true;
  }

  function recallDino(state, uid, env, silent = false) {
    const idx = state.deployedDinos.findIndex((d) => d.uid === uid);
    const member = state.team.find((m) => m.uid === uid);
    if (member) member.deployed = false;
    if (idx >= 0) {
      const ent = state.deployedDinos[idx];
      syncTeamFromDeployed(state);
      const alien = (env && env.alien) || { x: ent.x, y: ent.y };
      state.beams.push({ x1: ent.x, y1: ent.y, x2: alien.x, y2: alien.y, color: "#38bdf8", life: 0.3, maxLife: 0.3, width: 7 });
      spawnParticles(state, ent.x, ent.y, "#38bdf8", 12, 110, 0.4);
      state.deployedDinos.splice(idx, 1);
      if (!silent) {
        addFloatingText(state, alien.x, alien.y - 30, "Rappel à l'Alien !", "#7dd3fc", 12);
        D.playSound("recall");
      }
      return true;
    }
    return false;
  }

  function setDinoMove(state, uid, moveIdx, _env) {
    const member = state.team.find((m) => m.uid === uid);
    if (!member) return false;
    const idx = D.clamp(Math.floor(moveIdx), 0, 2);
    member.selectedMoveIdx = idx;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[member.speciesId];
    const mv = sp && sp.moves[idx];
    const dep = state.deployedDinos.find((d) => d.uid === uid);
    if (dep && mv) {
      addFloatingText(state, dep.x, dep.y - 32, `⚡ ${mv.name}`, mv.color || "#fde047", 12);
    }
    D.playSound("pause");
    return true;
  }

  function healTeamFull(state, env, msg = "💚 Équipe soignée !") {
    for (const m of state.team) {
      m.hp = m.maxHp;
      m.cooldowns = [0, 0, 0];
      m.buffPower = 1;
      m.buffSpeed = 1;
      m.buffTimer = 0;
    }
    for (const d of state.deployedDinos) {
      d.hp = d.maxHp;
      d.slowTimer = 0;
      d.buffPower = 1;
      d.buffSpeed = 1;
      d.buffTimer = 0;
    }
    state.healPulseTimer = 0.8;
    const alien = (env && env.alien) || { x: 0, y: 0 };
    spawnParticles(state, alien.x, alien.y, "#4ade80", 16, 120, 0.55);
    addFloatingText(state, alien.x, alien.y - 36, msg, "#4ade80", 14);
    D.playSound("heal");
  }

  function pickStarter(state, speciesId, env) {
    const mod = getActorsMod();
    if (!mod || !mod.DINO_BY_ID[speciesId]) return false;
    state.team.length = 0;
    state.box.length = 0;
    state.deployedDinos.length = 0;
    state.seenIds.clear();
    state.capturedIds.clear();

    const starter = createTeamMember(state, speciesId, 2);
    state.team.push(starter);
    state.seenIds.add(speciesId);
    state.capturedIds.add(speciesId);
    state.started = true;
    state.starterOpen = false;
    state.pauseTarget = null;

    deployDino(state, starter.uid, env);
    if (env && typeof env.setGamePaused === "function") {
      env.setGamePaused("dinopok_starter", false);
    }
    if (env && typeof env.showToast === "function") {
      const sp = mod.DINO_BY_ID[speciesId];
      env.showToast(`${sp.icon} ${sp.name} rejoint l'aventure ! Baladez-vous pour croiser des dinos !`);
    }
    return true;
  }

  function getCaptureChance(wildDino) {
    if (!wildDino || wildDino.isBoss || wildDino.uncapturable) return 0;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];
    if (sp && (sp.isBoss || sp.uncapturable)) return 0;
    const hpRatio = D.clamp(wildDino.hp / Math.max(1, wildDino.maxHp), 0, 1);
    let chance = 0.35 + (1 - hpRatio) * 0.6;
    if (sp && sp.rare) chance *= 0.78;
    return D.clamp(Math.round(chance * 100), 20, 95);
  }

  function grantCapturedSpecies(state, speciesId, level) {
    state.seenIds.add(speciesId);
    state.capturedIds.add(speciesId);
    const member = createTeamMember(state, speciesId, level);
    if (!member) return { member: null, toBox: false };
    // Aucune limite à 6 : tous les dinos capturés rejoignent directement l'équipe !
    state.team.push(member);
    return { member, toBox: false };
  }

  function throwCaptureCapsule(state, wildUid, env, opts = null) {
    const autoCapture = Boolean(opts && opts.autoCapture);
    if (!autoCapture && (!state.combat || !state.combat.active)) return false;
    const wild = state.wildDinos.find((w) => w.uid === wildUid)
      || (state.combat ? state.wildDinos.find((w) => w.uid === state.combat.wildUid) : null);
    if (!wild) return false;
    if (wild.isBoss || wild.uncapturable) {
      addFloatingText(state, wild.x, wild.y - (wild.radius || 44) - 10, "🚫 Boss incapturable !", "#fb7185", 15);
      D.playSound("boss_reject");
      if (env && typeof env.showToast === "function") {
        env.showToast("🚫 Impossible de capturer un Boss ! Il faut le vaincre au combat !");
      }
      return false;
    }
    const alien = (env && env.alien) || { x: wild.x - 90, y: wild.y };
    const chance = autoCapture ? 1 : (getCaptureChance(wild) / 100);
    state.capsules.push({
      x: alien.x,
      y: alien.y,
      sx: alien.x,
      sy: alien.y,
      tx: wild.x,
      ty: wild.y,
      wildUid: wild.uid,
      t: 0,
      flightDur: autoCapture ? 0.22 : 0.26,
      locked: false,
      pulseFlash: 1,
      particleTimer: 0,
      shakeTimer: 0,
      shakesDone: 0,
      maxShakes: autoCapture ? 1 : 3,
      autoCapture,
      success: autoCapture ? true : (Math.random() <= chance),
      resolved: false,
    });
    state.shakeTimer = Math.max(state.shakeTimer || 0, 0.16);
    spawnParticles(state, alien.x, alien.y, "#38bdf8", 12, 130, 0.35);
    D.playSound("capsule");
    return true;
  }

  function startEncounter(state, wildDino, env) {
    if (!wildDino || (state.combat && state.combat.active)) return;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];
    if (!wildDino.isBoss) state.seenIds.add(wildDino.speciesId);

    // Sortir automatiquement le 1er dino valide si aucun n'est déployé
    if (state.deployedDinos.length === 0) {
      const firstValid = state.team.find((m) => m.hp > 0);
      if (firstValid) deployDino(state, firstValid.uid, env);
    }

    const alien = (env && env.alien) || { x: wildDino.x, y: wildDino.y };
    const isBoss = Boolean(wildDino.isBoss);
    state.combat = {
      active: true,
      wildUid: wildDino.uid,
      isBoss,
      centerX: (alien.x + wildDino.x) * 0.5,
      centerY: (alien.y + wildDino.y) * 0.5,
      bannerTimer: isBoss ? 3.8 : 2.6,
      bannerText: isBoss
        ? `👑 BOSS ! ${sp ? `${sp.icon} ${sp.name}` : "Colosse"} (N.${wildDino.level}) — Incapturable !`
        : `⚡ ${sp ? sp.name : "Dino"} sauvage (N.${wildDino.level}) surgit !`,
    };
    if (isBoss) {
      state.shakeTimer = Math.max(state.shakeTimer || 0, 0.45);
      state.shakeIntensity = 9;
      D.playSound("boss_roar");
      if (env && typeof env.showToast === "function" && sp) {
        env.showToast(`👑 BOSS ! ${sp.icon} ${sp.name} vous défie ! Incapturable — sortez jusqu'à 3 dinos pour le vaincre !`);
      }
    } else {
      D.playSound("encounter");
      if (env && typeof env.showToast === "function" && sp) {
        env.showToast(`⚔️ Combat contre ${sp.icon} ${sp.name} ! Appuyez sur un dino ou l'alien pour la pause.`);
      }
    }
  }

  function triggerBossDefeatExplosion(state, boss, sp, env) {
    const bx = boss.x;
    const by = boss.y;
    const colors = (sp && sp.bossColors) || ["#fde047", "#38bdf8", "#f97316"];

    const idx = state.wildDinos.indexOf(boss);
    if (idx >= 0) state.wildDinos.splice(idx, 1);

    state.stats.bossWins = (state.stats.bossWins || 0) + 1;
    state.bossDefeatedCounts = state.bossDefeatedCounts || {};
    state.bossDefeatedCounts[boss.speciesId] = (state.bossDefeatedCounts[boss.speciesId] || 0) + 1;

    // Secousse massive + flash écran + bannière triomphale
    state.shakeTimer = 0.95;
    state.shakeIntensity = 15;
    state.bossFlashTimer = 0.9;
    state.bossFlashColor = colors[0];
    state.bossBannerTimer = 4.2;
    state.bossBannerText = `🏆 BOSS VAINCU ! ${sp ? `${sp.icon} ${sp.name}` : "Colosse"} pulvérisé !`;
    state.bossBannerColor = "#fde047";

    if (!Array.isArray(state.bossExplosions)) state.bossExplosions = [];
    state.bossExplosions.push({
      x: bx,
      y: by,
      colors,
      life: 2.35,
      maxLife: 2.35,
      burstTimer: 0.16,
      burstsLeft: 5,
    });

    // Multiples ondes de choc géantes
    state.aoeWaves.push({ x: bx, y: by, r: 22, maxR: 320, color: "#ffffff", life: 0.72, maxLife: 0.72 });
    state.aoeWaves.push({ x: bx, y: by, r: 16, maxR: 260, color: colors[0], life: 0.95, maxLife: 0.95 });
    state.aoeWaves.push({ x: bx, y: by, r: 12, maxR: 210, color: colors[1], life: 1.15, maxLife: 1.15 });

    // Pluie de feux d'artifice & étoiles montantes (2D + 2.5D)
    const shapes = ["star", "diamond", "spark", "shard"];
    for (let i = 0; i < 68; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 270;
      state.particles.push({
        x: bx + (Math.random() - 0.5) * 32,
        y: by + (Math.random() - 0.5) * 32,
        z: 16 + Math.random() * 28,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 70 + Math.random() * 190,
        r: 4 + Math.random() * 6,
        rot: a,
        vrot: (Math.random() - 0.5) * 14,
        shape: shapes[i % shapes.length],
        color: i % 4 === 0 ? "#ffffff" : colors[i % colors.length],
        life: 0.85 + Math.random() * 0.95,
        maxLife: 1.8,
      });
    }

    addFloatingText(state, bx, by - 54, `💥 ${sp ? sp.name : "BOSS"} VAINCU !`, "#fde047", 19);
    D.playSound("boss_defeat");

    // Programmer l'apparition d'un AUTRE boss ailleurs sur la map, un peu loin
    const mod = getActorsMod();
    const bossCount = (mod && mod.BOSS_SPECIES && mod.BOSS_SPECIES.length) || 3;
    const nextIdx = ((state.bossIndex || 0) + 1) % bossCount;
    state.pendingBossSpawn = {
      timer: 2.2,
      nextBossIndex: nextIdx,
      prevX: bx,
      prevY: by,
    };

    if (env && typeof env.showToast === "function" && sp) {
      env.showToast(`🏆 EXPLOIT ! ${sp.icon} ${sp.name} a été vaincu ! Un autre Boss approche au loin...`);
    }
  }

  function endCombatVictory(state, wildDino, autoCapture, env) {
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];

    if (state.combat && state.combat.wildUid === wildDino.uid) {
      state.combat = null;
    }
    state.stats.wins += 1;

    // XP pour l'équipe déployée (gros bonus sur un Boss)
    const xpGain = wildDino.isBoss
      ? (95 + wildDino.level * 22)
      : (22 + wildDino.level * 12);
    for (const d of state.deployedDinos) {
      const m = d.teamRef;
      if (!m || m.hp <= 0) continue;
      m.xp += xpGain;
      while (m.xp >= m.xpNext) {
        m.xp -= m.xpNext;
        m.level += 1;
        m.xpNext = m.level * 45;
        const ssp = mod && mod.DINO_BY_ID[m.speciesId];
        if (ssp) {
          const oldMax = m.maxHp;
          m.maxHp = Math.round(ssp.hp * (1 + (m.level - 1) * 0.14));
          m.hp = Math.min(m.maxHp, m.hp + (m.maxHp - oldMax) + 12);
          d.level = m.level;
          d.maxHp = m.maxHp;
          d.hp = m.hp;
          addFloatingText(state, d.x, d.y - 36, `⬆️ NIVEAU ${m.level} !`, "#fde047", 14);
        }
      }
    }

    if (wildDino.isBoss) {
      triggerBossDefeatExplosion(state, wildDino, sp, env);
      if (env && typeof env.onActorKilled === "function" && wildDino && wildDino.actorId) {
        env.onActorKilled(wildDino.actorId, wildDino.x, wildDino.y);
      }
      return;
    }

    if (autoCapture) {
      // Capture normale automatique du dino battu via Dino-Capsule garantie
      wildDino.defeated = true;
      wildDino.vx = 0;
      wildDino.vy = 0;
      wildDino.telegraphTimer = 0;
      wildDino.pendingMoveIdx = -1;
      addFloatingText(state, wildDino.x, wildDino.y - 34, "💫 Vaincu ! Capture...", "#fde047", 13);
      throwCaptureCapsule(state, wildDino.uid, env, { autoCapture: true });
      D.playSound("victory");
      if (env && typeof env.onActorKilled === "function" && wildDino && wildDino.actorId) {
        env.onActorKilled(wildDino.actorId, wildDino.x, wildDino.y);
      }
      if (env && typeof env.showToast === "function" && sp) {
        env.showToast(`🏆 ${sp.icon} ${sp.name} vaincu (+${xpGain} XP) — Capture en cours !`);
      }
    } else {
      const idx = state.wildDinos.indexOf(wildDino);
      if (idx >= 0) state.wildDinos.splice(idx, 1);
      D.playSound("victory");
      if (env && typeof env.onActorKilled === "function" && wildDino && wildDino.actorId) {
        env.onActorKilled(wildDino.actorId, wildDino.x, wildDino.y);
      }
    }
  }

  function recruitPromptAccept(state, env) {
    if (!state.recruitPrompt) return false;
    const { speciesId, level } = state.recruitPrompt;
    const res = grantCapturedSpecies(state, speciesId, level);
    state.recruitPrompt = null;
    state.stats.captures += 1;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[speciesId];
    D.playSound("capture");
    if (env && typeof env.showToast === "function" && sp) {
      env.showToast(res.toBox
        ? `🥚 ${sp.name} capturé et envoyé dans la Dino-Box !`
        : `🥚 ${sp.name} rejoint votre équipe !`);
    }
    return true;
  }

  function fleeCombat(state, env) {
    if (!state.combat || !state.combat.active) return;
    const wild = state.wildDinos.find((w) => w.uid === state.combat.wildUid);
    const alien = (env && env.alien) || { x: 0, y: 0 };
    if (wild) {
      wild.fleeCool = 5.5;
      const dx = wild.x - alien.x;
      const dy = wild.y - alien.y;
      const d = Math.hypot(dx, dy) || 1;
      wild.x += (dx / d) * 85;
      wild.y += (dy / d) * 85;
      D.map.resolveEntityMapCollision(wild, state, { radius: wild.radius });
    }
    state.combat = null;
    state.pauseTarget = null;
    if (env && typeof env.showToast === "function") {
      env.showToast("🏃 Repli tactique effectué !");
    }
  }

  function applyDamage(state, target, rawDmg, atkType, kx, ky, env) {
    if (!target || target.hp <= 0) return;
    const mod = getActorsMod();
    const defSp = mod && mod.DINO_BY_ID[target.speciesId];
    const mult = mod ? mod.getTypeMultiplier(atkType, defSp ? defSp.type : "roche") : 1.0;
    let dmg = Math.max(2, Math.round(rawDmg * mult));

    if ((target.shieldHp || 0) > 0) {
      const absorbed = Math.min(target.shieldHp, dmg);
      target.shieldHp -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0) {
        addFloatingText(state, target.x, target.y - 26, `🛡️ -${absorbed}`, "#72efdd", 11);
      }
    }

    if (dmg > 0) {
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlash = 1.0;
      const tag = mult > 1.1 ? " SUPER!" : (mult < 0.9 ? " (résisté)" : "");
      const col = mult > 1.1 ? "#fde047" : (target.isAlly ? "#fb7185" : "#ffffff");
      addFloatingText(state, target.x + (Math.random() - 0.5) * 14, target.y - 24, `-${dmg}${tag}`, col, mult > 1.1 ? 14 : 12);
    }

    if (kx || ky) {
      target.x += kx;
      target.y += ky;
      D.map.resolveEntityMapCollision(target, state, { radius: target.radius, flying: Boolean(defSp && defSp.flying) });
    }

    const vfxMod = typeof window !== "undefined" ? window.DinopokVFX : null;
    if (vfxMod && typeof vfxMod.spawnImpactBurst === "function") {
      vfxMod.spawnImpactBurst(
        state.particles,
        target.x,
        target.y,
        atkType,
        "",
        (mod && mod.TYPES[atkType] && mod.TYPES[atkType].color) || "#fff"
      );
    } else {
      spawnParticles(state, target.x, target.y, (mod && mod.TYPES[atkType] && mod.TYPES[atkType].color) || "#fff", 7, 90, 0.32);
    }

    if (target.isAlly) {
      syncTeamFromDeployed(state);
      if (target.hp <= 0) {
        handleAllyKO(state, target, env);
      }
    } else if (target.hp <= 0 && !target.defeated) {
      spawnParticles(state, target.x, target.y, "#fde047", 22, 160, 0.65);
      endCombatVictory(state, target, true, env);
    }
  }

  function startDefeatReturnTransition(state, env) {
    if (state.defeatTransition) return;
    state.combat = null;
    state.pauseTarget = null;
    state.bubbleTarget = null;
    state.projectiles.length = 0;
    state.beams.length = 0;
    state.aoeWaves.length = 0;
    if (state.attackFx) state.attackFx.length = 0;
    if (env && typeof env.stopAlienMovement === "function") {
      env.stopAlienMovement();
    }
    state.defeatTransition = {
      phase: "fade_out",
      t: 0,
      fadeOutDur: 0.72,
      holdDur: 0.85,
      fadeInDur: 0.72,
      teleported: false,
      alpha: 0,
      title: "💫 Équipe KO !",
      subtitle: "Retour d'urgence vers le vaisseau...",
    };
  }

  function updateDefeatTransition(state, dt, env) {
    const tr = state.defeatTransition;
    if (!tr) return false;
    if (env && typeof env.stopAlienMovement === "function") {
      env.stopAlienMovement();
    }
    tr.t += dt;
    if (tr.phase === "fade_out") {
      tr.alpha = D.clamp(tr.t / tr.fadeOutDur, 0, 1);
      if (tr.t >= tr.fadeOutDur) {
        tr.phase = "hold";
        tr.t = 0;
        tr.alpha = 1;
        if (!tr.teleported) {
          tr.teleported = true;
          healTeamFull(state, env, "💚 Équipe soignée au vaisseau !");
          if (env && typeof env.teleportAlien === "function") {
            env.teleportAlien(0, 120);
          }
          // Redéployer le 1er dino soigné près du vaisseau
          if (state.deployedDinos.length === 0) {
            const firstHealthy = state.team.find((m) => m.hp > 0);
            if (firstHealthy) deployDino(state, firstHealthy.uid, env);
          } else {
            for (let i = 0; i < state.deployedDinos.length; i++) {
              state.deployedDinos[i].x = (i - (state.deployedDinos.length - 1) * 0.5) * 46;
              state.deployedDinos[i].y = 148;
            }
          }
          tr.title = "🚀 Retour au vaisseau";
          tr.subtitle = "💚 Équipe entièrement soignée et prête !";
        }
      }
    } else if (tr.phase === "hold") {
      tr.alpha = 1;
      if (tr.t >= tr.holdDur) {
        tr.phase = "fade_in";
        tr.t = 0;
      }
    } else if (tr.phase === "fade_in") {
      tr.alpha = 1 - D.clamp(tr.t / tr.fadeInDur, 0, 1);
      if (tr.t >= tr.fadeInDur) {
        state.defeatTransition = null;
        if (env && typeof env.showToast === "function") {
          env.showToast("🚀 De retour au vaisseau — votre équipe est entièrement soignée !");
        }
        return false;
      }
    }
    return true;
  }

  function handleAllyKO(state, allyEnt, env) {
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[allyEnt.speciesId];
    const idx = state.deployedDinos.indexOf(allyEnt);
    if (idx >= 0) state.deployedDinos.splice(idx, 1);
    if (allyEnt.teamRef) allyEnt.teamRef.deployed = false;
    state.stats.koCount += 1;
    D.playSound("ko");
    spawnParticles(state, allyEnt.x, allyEnt.y, "#ef4444", 18, 130, 0.5);

    const nextAlive = state.team.find((m) => m.hp > 0 && !m.deployed);
    if (nextAlive) {
      deployDino(state, nextAlive.uid, env);
      if (env && typeof env.showToast === "function" && sp) {
        env.showToast(`💫 ${sp.name} est KO ! Relève envoyée !`);
      }
    } else if (state.deployedDinos.some((d) => d.hp > 0)) {
      if (env && typeof env.showToast === "function" && sp) {
        env.showToast(`💫 ${sp.name} est KO !`);
      }
    } else {
      // Toute l'équipe KO -> transition douce de retour au vaisseau
      startDefeatReturnTransition(state, env);
    }
  }

  function executeMove(state, attacker, target, move, env) {
    if (!attacker || !move) return;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[attacker.speciesId];
    const baseAtk = (sp ? sp.attack : 20) * (1 + ((attacker.level || 1) - 1) * 0.1) * (attacker.buffPower || 1);
    const powerScale = (move.power || 0) / 20;
    const calcDmg = Math.max(0, Math.round(baseAtk * powerScale));

    const ang = target ? Math.atan2(target.y - attacker.y, target.x - attacker.x) : attacker.angle;
    attacker.angle = ang;
    attacker.animTimer = 0.35;
    attacker.animType = move.kind;

    // Effets défensifs / soins / buffs éventuels sur le lanceur
    if (move.healAmount) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + move.healAmount);
      addFloatingText(state, attacker.x, attacker.y - 30, `+${move.healAmount} PV`, "#4ade80", 13);
      spawnParticles(state, attacker.x, attacker.y, "#4ade80", 12, 95, 0.5);
      D.playSound("heal");
      if (attacker.isAlly) syncTeamFromDeployed(state);
    }
    if (move.shieldAmount) {
      attacker.shieldHp = Math.min(65, (attacker.shieldHp || 0) + move.shieldAmount);
      addFloatingText(state, attacker.x, attacker.y - 34, `🛡️ +${move.shieldAmount}`, "#72efdd", 12);
      spawnParticles(state, attacker.x, attacker.y, "#72efdd", 10, 85, 0.45);
      D.playSound("shield");
      if (attacker.isAlly) syncTeamFromDeployed(state);
    }
    if (move.buffPower || move.buffSpeed) {
      attacker.buffPower = Math.max(attacker.buffPower || 1, move.buffPower || 1);
      attacker.buffSpeed = Math.max(attacker.buffSpeed || 1, move.buffSpeed || 1);
      attacker.buffTimer = Math.max(attacker.buffTimer || 0, move.buffDur || 5.0);
      addFloatingText(state, attacker.x, attacker.y - 38, "✨ BOOST !", "#fde047", 12);
      spawnParticles(state, attacker.x, attacker.y, "#fde047", 12, 100, 0.45);
    }

    if (move.kind === "heal" || move.kind === "shield" || move.kind === "buff") {
      if (state.attackFx) {
        state.attackFx.push({
          vfx: move.vfx,
          kind: move.kind,
          type: move.type,
          color: move.color || "#4ade80",
          x: attacker.x,
          y: attacker.y,
          radius: (attacker.radius || 21) + 14,
          angle: ang,
          life: 0.48,
          maxLife: 0.48,
        });
      }
      if ((move.power || 0) <= 0) return;
    }

    D.playSound(move.kind === "melee_dash" ? "melee" : move.type);

    if (move.kind === "melee_dash") {
      const dashDist = target ? Math.min(82, Math.max(24, Math.hypot(target.x - attacker.x, target.y - attacker.y) * 0.72)) : 56;
      attacker.x += Math.cos(ang) * dashDist;
      attacker.y += Math.sin(ang) * dashDist;
      D.map.resolveEntityMapCollision(attacker, state, { radius: attacker.collisionRadius || attacker.radius, flying: Boolean(sp && sp.flying) });
      if (state.attackFx) {
        state.attackFx.push({
          vfx: move.vfx,
          kind: move.kind,
          type: move.type,
          color: move.color,
          x: attacker.x,
          y: attacker.y,
          angle: ang,
          life: 0.34,
          maxLife: 0.34,
        });
      }
      spawnParticles(state, attacker.x, attacker.y, move.color, 10, 130, 0.38);
      if (target && Math.hypot(target.x - attacker.x, target.y - attacker.y) <= (attacker.radius + target.radius + 54)) {
        applyDamage(state, target, calcDmg, move.type, Math.cos(ang) * 20, Math.sin(ang) * 20, env);
        state.shakeTimer = 0.14;
        state.shakeIntensity = 4;
      }
      return;
    }

    if (move.kind === "teleport_strike" && target) {
      const startX = attacker.x;
      const startY = attacker.y;
      spawnParticles(state, startX, startY, "#c084fc", 12, 140, 0.4);
      const bx = target.x + Math.cos(ang) * (target.radius + attacker.radius + 14);
      const by = target.y + Math.sin(ang) * (target.radius + attacker.radius + 14);
      if (D.map.isWalkable(bx, by, state, { radius: attacker.radius, flying: Boolean(sp && sp.flying) })) {
        attacker.x = bx;
        attacker.y = by;
      }
      attacker.angle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
      if (state.attackFx) {
        state.attackFx.push({
          vfx: move.vfx || "ninja_blink",
          kind: move.kind,
          type: move.type,
          color: move.color || "#ff006e",
          x: attacker.x,
          y: attacker.y,
          x1: startX,
          y1: startY,
          tx: attacker.x,
          ty: attacker.y,
          angle: attacker.angle,
          life: 0.42,
          maxLife: 0.42,
        });
      }
      spawnParticles(state, attacker.x, attacker.y, "#ff006e", 12, 140, 0.4);
      applyDamage(state, target, calcDmg, move.type, Math.cos(ang) * 16, Math.sin(ang) * 16, env);
      return;
    }

    if (move.kind === "beam" && target) {
      const range = move.range || 280;
      let ex = attacker.x + Math.cos(ang) * range;
      let ey = attacker.y + Math.sin(ang) * range;
      // Clip contre les blocs
      const steps = 14;
      for (let s = 1; s <= steps; s++) {
        const px = attacker.x + Math.cos(ang) * (range * (s / steps));
        const py = attacker.y + Math.sin(ang) * (range * (s / steps));
        if (D.map.pointHitsBlock(state.world, px, py, 5)) {
          ex = px; ey = py; break;
        }
      }
      state.beams.push({ x1: attacker.x, y1: attacker.y, x2: ex, y2: ey, color: move.color, vfx: move.vfx, type: move.type, life: attacker.isBoss ? 0.44 : 0.34, maxLife: attacker.isBoss ? 0.44 : 0.34, width: attacker.isBoss ? 20 : 11 });
      if (!D.map.segmentHitsBlock(state.world, attacker.x, attacker.y, target.x, target.y) &&
          Math.hypot(target.x - attacker.x, target.y - attacker.y) <= range + target.radius) {
        applyDamage(state, target, calcDmg, move.type, Math.cos(ang) * 10, Math.sin(ang) * 10, env);
      }
      return;
    }

    if (move.kind === "aoe_wave" || move.kind === "aoe_stomp" || move.kind === "aoe_spin" || move.kind === "shield" || move.kind === "heal") {
      const rad = move.range || 135;
      state.aoeWaves.push({ x: attacker.x, y: attacker.y, r: 16, maxR: rad, color: move.color, vfx: move.vfx, kind: move.kind, type: move.type, life: 0.46, maxLife: 0.46 });
      if (move.kind === "aoe_stomp") {
        state.shakeTimer = 0.2;
        state.shakeIntensity = 6;
      }
      const candidates = attacker.isAlly ? state.wildDinos : state.deployedDinos;
      for (const cand of candidates) {
        if (cand.hp <= 0) continue;
        if (!attacker.isAlly && !cand.isAlly) continue;
        if (attacker.isAlly && state.combat && cand.uid !== state.combat.wildUid) continue;
        const dist = Math.hypot(cand.x - attacker.x, cand.y - attacker.y);
        if (dist <= rad + cand.radius) {
          const ka = Math.atan2(cand.y - attacker.y, cand.x - attacker.x);
          applyDamage(state, cand, calcDmg, move.type, Math.cos(ka) * 18, Math.sin(ka) * 18, env);
          if (move.slowDur) {
            cand.slowTimer = Math.max(cand.slowTimer || 0, move.slowDur);
            addFloatingText(state, cand.x, cand.y - 36, "🌀 RALENTI", "#c084fc", 11);
          }
        }
      }
      return;
    }

    if (move.kind === "projectile" || move.kind === "spread") {
      const count = move.kind === "spread" ? (move.count || 3) : 1;
      const spread = move.spreadAngle || 0.34;
      const spd = move.speed || 380;
      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * spread;
        const pa = ang + offset;
        state.projectiles.push({
          x: attacker.x + Math.cos(pa) * (attacker.radius + 8),
          y: attacker.y + Math.sin(pa) * (attacker.radius + 8),
          vx: Math.cos(pa) * spd,
          vy: Math.sin(pa) * spd,
          r: attacker.isBoss ? 12 : (count > 1 ? 7 : 9),
          color: move.color,
          vfx: move.vfx,
          type: move.type,
          damage: calcDmg,
          fromAlly: Boolean(attacker.isAlly),
          life: (move.range || 300) / spd + 0.15,
          rot: pa,
          trail: [],
        });
      }
    }
  }

  function updateEntityTimers(ent, dt) {
    if (ent.animTimer > 0) ent.animTimer = Math.max(0, ent.animTimer - dt);
    if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt * 3.5);
    if (ent.slowTimer > 0) ent.slowTimer = Math.max(0, ent.slowTimer - dt);
    if (ent.buffTimer > 0) {
      ent.buffTimer = Math.max(0, ent.buffTimer - dt);
      if (ent.buffTimer <= 0) {
        ent.buffPower = 1;
        ent.buffSpeed = 1;
      }
    }
  }

  function updateDeployedAllies(state, dt, env) {
    const mod = getActorsMod();
    const alien = (env && env.alien) || { x: 0, y: 0 };
    const combatWild = (state.combat && state.combat.active)
      ? state.wildDinos.find((w) => w.uid === state.combat.wildUid)
      : null;

    for (let i = 0; i < state.deployedDinos.length; i++) {
      const d = state.deployedDinos[i];
      const sp = mod && mod.DINO_BY_ID[d.speciesId];
      const member = d.teamRef;
      if (!sp || !member) continue;

      updateEntityTimers(d, dt);
      for (let m = 0; m < 3; m++) {
        if (member.cooldowns[m] > 0) member.cooldowns[m] = Math.max(0, member.cooldowns[m] - dt);
      }

      const slowMul = d.slowTimer > 0 ? 0.62 : 1;
      const moveSpd = d.speed * (d.buffSpeed || 1) * slowMul;
      const flying = Boolean(sp.flying);

      if (combatWild && combatWild.hp > 0) {
        const mvIdx = D.clamp(member.selectedMoveIdx || 0, 0, 2);
        const mv = sp.moves[mvIdx] || sp.moves[0];
        const dx = combatWild.x - d.x;
        const dy = combatWild.y - d.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetAng = Math.atan2(dy, dx);
        d.angle = targetAng;

        const desiredDist = (mv.kind === "projectile" || mv.kind === "spread" || mv.kind === "beam")
          ? Math.min(200, (mv.range || 280) * 0.68)
          : (mv.kind === "heal" || mv.kind === "shield" || mv.kind === "buff")
            ? 120
            : Math.max(46, (mv.range || 120) * 0.72);

        const needsLos = mv.kind === "projectile" || mv.kind === "spread" || mv.kind === "beam";
        const isMeleeDash = mv.kind === "melee_dash";
        const losBlocked = needsLos
          ? D.map.segmentHitsBlock(state.world, d.x, d.y, combatWild.x, combatWild.y)
          : (isMeleeDash && !D.map.hasClearPath(state, d.x, d.y, combatWild.x, combatWild.y, { radius: d.radius * 0.75, flying }));

        if (dist > desiredDist + 14 || losBlocked) {
          const steer = D.map.getSteerTarget(d, combatWild.x, combatWild.y, state, dt, { radius: d.radius, flying });
          const sdx = steer.x - d.x;
          const sdy = steer.y - d.y;
          const sdist = Math.hypot(sdx, sdy) || 1;
          d.vx = (sdx / sdist) * moveSpd;
          d.vy = (sdy / sdist) * moveSpd;
          if (!steer.direct && sdist > 4) {
            d.angle = Math.atan2(sdy, sdx);
          }
        } else if (dist < desiredDist - 34 && desiredDist > 120) {
          d.vx = -(dx / dist) * moveSpd * 0.65;
          d.vy = -(dy / dist) * moveSpd * 0.65;
        } else {
          // Léger déplacement latéral pour esquiver autour des blocs (jusqu'à 3 dinos)
          const strafe = [1, -1, 0.55][i % 3];
          d.vx = (-dy / dist) * moveSpd * 0.35 * strafe;
          d.vy = (dx / dist) * moveSpd * 0.35 * strafe;
        }

        d.x += d.vx * dt;
        d.y += d.vy * dt;
        D.map.resolveEntityMapCollision(d, state, { radius: d.radius, flying });

        // Exécuter l'option de combat sélectionnée dès que prête, à portée et en ligne de vue
        const inRange = (mv.kind === "heal" || mv.kind === "shield" || mv.kind === "buff")
          ? true
          : (!losBlocked && dist <= (mv.range || 140) + combatWild.radius);
        if (inRange && member.cooldowns[mvIdx] <= 0) {
          d.angle = targetAng;
          executeMove(state, d, combatWild, mv, env);
          member.cooldowns[mvIdx] = mv.cooldown || 2.0;
        }
      } else {
        // Mode balade : suivre l'alien en formation jusqu'à 3 dinos avec pathfinding autour des blocs/trous
        const formOffsets = [0.68, -0.68, 0];
        const formDists = [56, 56, 78];
        const formAng = (alien.facing || 0) + Math.PI + formOffsets[i % 3];
        const formDist = formDists[i % 3];
        let tx = alien.x + Math.cos(formAng) * formDist;
        let ty = alien.y + Math.sin(formAng) * formDist;
        if (!D.map.isWalkable(tx, ty, state, { radius: d.radius, flying })) {
          tx = alien.x;
          ty = alien.y;
        }
        const distToAlien = Math.hypot(alien.x - d.x, alien.y - d.y);
        if (distToAlien > 900) {
          // Rattrapage sécurité si très loin (ex. téléportation)
          d.x = tx;
          d.y = ty;
          D.map.resolveEntityMapCollision(d, state, { radius: d.radius, flying });
          if (d._nav) d._nav.waypoints.length = 0;
          spawnParticles(state, d.x, d.y, "#4ade80", 8, 90, 0.35);
          d.vx = 0;
          d.vy = 0;
        } else {
          const dist = Math.hypot(tx - d.x, ty - d.y);
          if (dist > 14) {
            const steer = D.map.getSteerTarget(d, tx, ty, state, dt, { radius: d.radius, flying });
            const sdx = steer.x - d.x;
            const sdy = steer.y - d.y;
            const sdist = Math.hypot(sdx, sdy) || 1;
            const followSpd = Math.min(230, moveSpd * 1.25);
            d.vx = (sdx / sdist) * followSpd;
            d.vy = (sdy / sdist) * followSpd;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.angle = Math.atan2(sdy, sdx);
            D.map.resolveEntityMapCollision(d, state, { radius: d.radius, flying });
          } else {
            d.vx = 0;
            d.vy = 0;
          }
        }
      }
      d.walkPhase += dt * (Math.hypot(d.vx, d.vy) > 10 ? 8 : 2);
    }
    syncTeamFromDeployed(state);
  }

  function updateWildDinos(state, dt, env) {
    const mod = getActorsMod();
    const alien = (env && env.alien) || { x: 0, y: 0 };

    for (let i = 0; i < state.wildDinos.length; i++) {
      const w = state.wildDinos[i];
      if (w.defeated) {
        w.vx = 0;
        w.vy = 0;
        continue;
      }
      const sp = mod && mod.DINO_BY_ID[w.speciesId];
      if (!sp) continue;

      updateEntityTimers(w, dt);
      if (w.fleeCool > 0) w.fleeCool = Math.max(0, w.fleeCool - dt);
      for (let m = 0; m < 3; m++) {
        if (w.cooldowns[m] > 0) w.cooldowns[m] = Math.max(0, w.cooldowns[m] - dt);
      }

      const inThisCombat = Boolean(state.combat && state.combat.active && state.combat.wildUid === w.uid);
      if (inThisCombat) {
        // Choisir allié le plus proche
        let target = null;
        let bestD = Infinity;
        for (const a of state.deployedDinos) {
          if (a.hp <= 0) continue;
          const dist = Math.hypot(a.x - w.x, a.y - w.y);
          if (dist < bestD) { bestD = dist; target = a; }
        }
        if (target) {
          const dx = target.x - w.x;
          const dy = target.y - w.y;
          const dist = Math.hypot(dx, dy) || 1;
          w.angle = Math.atan2(dy, dx);

          if (w.telegraphTimer > 0) {
            w.telegraphTimer -= dt;
            w.vx = 0; w.vy = 0;
            if (w.telegraphTimer <= 0 && w.pendingMoveIdx >= 0) {
              const mv = sp.moves[w.pendingMoveIdx] || sp.moves[0];
              executeMove(state, w, target, mv, env);
              w.cooldowns[w.pendingMoveIdx] = (mv.cooldown || 2.0) * 1.18;
              w.pendingMoveIdx = -1;
              w.moveCursor = (w.moveCursor + 1) % 3;
            }
          } else {
            const mvIdx = w.moveCursor % 3;
            const mv = sp.moves[mvIdx] || sp.moves[0];
            const slowMul = w.slowTimer > 0 ? 0.62 : 1;
            const spd = w.speed * (w.buffSpeed || 1) * slowMul * 0.92;
            const flying = Boolean(sp.flying);
            const colRad = w.collisionRadius || w.radius;
            const desired = (mv.kind === "projectile" || mv.kind === "spread" || mv.kind === "beam") ? (w.isBoss ? 225 : 190) : (w.isBoss ? 115 : 88);
            const needsLos = mv.kind === "projectile" || mv.kind === "spread" || mv.kind === "beam";
            const isMeleeDash = mv.kind === "melee_dash";
            const losBlocked = needsLos
              ? D.map.segmentHitsBlock(state.world, w.x, w.y, target.x, target.y)
              : (isMeleeDash && !D.map.hasClearPath(state, w.x, w.y, target.x, target.y, { radius: colRad * 0.75, flying }));

            if (dist > desired || losBlocked) {
              const steer = D.map.getSteerTarget(w, target.x, target.y, state, dt, { radius: colRad, flying });
              const sdx = steer.x - w.x;
              const sdy = steer.y - w.y;
              const sdist = Math.hypot(sdx, sdy) || 1;
              w.vx = (sdx / sdist) * spd;
              w.vy = (sdy / sdist) * spd;
              w.x += w.vx * dt;
              w.y += w.vy * dt;
              if (!steer.direct && sdist > 4) {
                w.angle = Math.atan2(sdy, sdx);
              }
              D.map.resolveEntityMapCollision(w, state, { radius: colRad, flying });
            } else {
              w.vx = 0; w.vy = 0;
            }

            const inRange = (mv.kind === "heal" || mv.kind === "shield" || mv.kind === "buff")
              ? true
              : (!losBlocked && dist <= (mv.range || 140) + target.radius);
            if (inRange && w.cooldowns[mvIdx] <= 0) {
              w.angle = Math.atan2(dy, dx);
              w.telegraphTimer = w.isBoss ? 0.56 : 0.42;
              w.pendingMoveIdx = mvIdx;
            }
          }
        }
      } else {
        const colRad = w.collisionRadius || w.radius;
        if (w.isBoss) {
          // Les grands Boss se baladent sur TOUTE la carte de point en point
          w.roamTimer = (w.roamTimer || 0) - dt;
          const distToRoam = Math.hypot((w.roamTargetX || 0) - w.x, (w.roamTargetY || 0) - w.y);
          if (distToRoam < 85 || w.roamTimer <= 0) {
            const maxDist = state.world ? Math.max(960, state.world.halfSize - 220) : 1800;
            const nextPt = D.map.findFreePoint(state, Math.random, 240, maxDist, false, 0);
            w.roamTargetX = nextPt.x;
            w.roamTargetY = nextPt.y;
            w.roamTimer = 14 + Math.random() * 8;
          }
          const steer = D.map.getSteerTarget(w, w.roamTargetX, w.roamTargetY, state, dt, { radius: colRad, flying: false });
          const sdx = steer.x - w.x;
          const sdy = steer.y - w.y;
          const sdist = Math.hypot(sdx, sdy) || 1;
          const roamSpd = w.speed * 0.58;
          w.vx = (sdx / sdist) * roamSpd;
          w.vy = (sdy / sdist) * roamSpd;
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          if (sdist > 4) w.angle = Math.atan2(sdy, sdx);
          D.map.resolveEntityMapCollision(w, state, { radius: colRad, flying: false });

          // Petits nuages de poussière sous les pas lourds du Boss
          w.stepFxTimer = (w.stepFxTimer || 0) - dt;
          if (w.stepFxTimer <= 0) {
            w.stepFxTimer = 0.55;
            spawnParticles(state, w.x, w.y + 10, sp.colorAccent || "#fde047", 3, 45, 0.4);
          }
        } else {
          // Patrouille calme hors combat
          w.patrolTimer -= dt;
          if (w.patrolTimer <= 0) {
            w.patrolTimer = 1.6 + Math.random() * 2.2;
            const toHome = Math.atan2(w.homeY - w.y, w.homeX - w.x);
            w.patrolAngle = Math.hypot(w.homeX - w.x, w.homeY - w.y) > 150
              ? toHome + (Math.random() - 0.5) * 0.6
              : Math.random() * Math.PI * 2;
          }
          const spd = w.speed * 0.34;
          w.vx = Math.cos(w.patrolAngle) * spd;
          w.vy = Math.sin(w.patrolAngle) * spd;
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.angle = w.patrolAngle;
          D.map.resolveEntityMapCollision(w, state, { radius: colRad, flying: Boolean(sp.flying) });
        }

        // Déclenchement rencontre si l'alien ou un dino allié approche
        if (state.started && (!state.combat || !state.combat.active) && w.fleeCool <= 0) {
          let triggerDist = Math.hypot(alien.x - w.x, alien.y - w.y);
          for (const d of state.deployedDinos) {
            triggerDist = Math.min(triggerDist, Math.hypot(d.x - w.x, d.y - w.y));
          }
          if (triggerDist < (w.isBoss ? 215 : 175)) {
            startEncounter(state, w, env);
          }
        }
      }
      w.walkPhase += dt * (Math.hypot(w.vx, w.vy) > 10 ? 7 : 2);
    }
  }

  function updateEffects(state, dt, env) {
    // Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (!Array.isArray(p.trail)) p.trail = [];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 11;
      if (p.life <= 0 || D.map.pointHitsBlock(state.world, p.x, p.y, p.r * 0.5)) {
        spawnParticles(state, p.x, p.y, p.color, 5, 70, 0.25);
        state.projectiles.splice(i, 1);
        continue;
      }
      const targets = p.fromAlly ? state.wildDinos : state.deployedDinos;
      let hit = false;
      for (const t of targets) {
        if (t.hp <= 0) continue;
        if (p.fromAlly && state.combat && t.uid !== state.combat.wildUid) continue;
        if (Math.hypot(t.x - p.x, t.y - p.y) <= t.radius + p.r) {
          const ang = Math.atan2(p.vy, p.vx);
          applyDamage(state, t, p.damage, p.type, Math.cos(ang) * 10, Math.sin(ang) * 10, env);
          hit = true;
          break;
        }
      }
      if (hit) state.projectiles.splice(i, 1);
    }

    // Rayons
    for (let i = state.beams.length - 1; i >= 0; i--) {
      state.beams[i].life -= dt;
      if (state.beams[i].life <= 0) state.beams.splice(i, 1);
    }

    // Ondes AoE
    for (let i = state.aoeWaves.length - 1; i >= 0; i--) {
      const w = state.aoeWaves[i];
      w.life -= dt;
      const p = 1 - D.clamp(w.life / w.maxLife, 0, 1);
      w.r = D.lerp(16, w.maxR, p);
      if (w.life <= 0) state.aoeWaves.splice(i, 1);
    }

    // Animations FX d'attaque vectorielles
    if (Array.isArray(state.attackFx)) {
      for (let i = state.attackFx.length - 1; i >= 0; i--) {
        state.attackFx[i].life -= dt;
        if (state.attackFx[i].life <= 0) state.attackFx.splice(i, 1);
      }
    }

    // Explosions épiques de victoire sur un Boss (feux d'artifice en cascade)
    if (Array.isArray(state.bossExplosions)) {
      const shapes = ["star", "diamond", "spark"];
      for (let i = state.bossExplosions.length - 1; i >= 0; i--) {
        const exp = state.bossExplosions[i];
        exp.life -= dt;
        if (exp.burstsLeft > 0) {
          exp.burstTimer -= dt;
          if (exp.burstTimer <= 0) {
            exp.burstTimer = 0.2;
            exp.burstsLeft -= 1;
            const ang = Math.random() * Math.PI * 2;
            const dist = 28 + Math.random() * 88;
            const bx = exp.x + Math.cos(ang) * dist;
            const by = exp.y + Math.sin(ang) * dist;
            const col = exp.colors[exp.burstsLeft % exp.colors.length] || "#fde047";
            state.aoeWaves.push({ x: bx, y: by, r: 10, maxR: 135, color: col, life: 0.52, maxLife: 0.52 });
            for (let k = 0; k < 18; k++) {
              const pa = (k / 18) * Math.PI * 2 + Math.random() * 0.3;
              const spd = 70 + Math.random() * 190;
              state.particles.push({
                x: bx,
                y: by,
                z: 18 + Math.random() * 35,
                vx: Math.cos(pa) * spd,
                vy: Math.sin(pa) * spd,
                vz: 80 + Math.random() * 140,
                r: 3.5 + Math.random() * 4.5,
                rot: pa,
                vrot: (Math.random() - 0.5) * 12,
                shape: shapes[k % shapes.length],
                color: k % 3 === 0 ? "#ffffff" : col,
                life: 0.6 + Math.random() * 0.55,
                maxLife: 1.15,
              });
            }
          }
        }
        if (exp.life <= 0) state.bossExplosions.splice(i, 1);
      }
    }

    // Particules
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.vz !== undefined) pt.z = Math.max(0, (pt.z || 0) + pt.vz * dt);
      if (pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Textes flottants
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Lasers de capture animés
    for (let i = state.capsules.length - 1; i >= 0; i--) {
      const c = state.capsules[i];
      const wild = state.wildDinos.find((w) => w.uid === c.wildUid);
      if (env && env.alien) {
        c.sx = env.alien.x;
        c.sy = env.alien.y;
      }
      if (wild) {
        c.tx = wild.x;
        c.ty = wild.y;
      }
      c.pulseFlash = Math.max(0, (c.pulseFlash || 0) - dt * 3.2);

      if (c.t < 1) {
        c.t = Math.min(1, c.t + dt / c.flightDur);
        const easedT = 1 - Math.pow(1 - c.t, 3);
        c.x = D.lerp(c.sx, c.tx, easedT);
        c.y = D.lerp(c.sy, c.ty, easedT);
        if (c.t >= 1 && !c.locked) {
          c.locked = true;
          c.pulseFlash = 1;
          state.shakeTimer = Math.max(state.shakeTimer || 0, 0.14);
          state.aoeWaves.push({ x: c.tx, y: c.ty, r: 10, maxR: 62, color: "#22d3ee", life: 0.36, maxLife: 0.36 });
          spawnParticles(state, c.tx, c.ty, "#67e8f9", 16, 150, 0.45);
        }
      } else {
        c.x = c.tx;
        c.y = c.ty;
        c.particleTimer = (c.particleTimer || 0) + dt;
        if (c.particleTimer >= 0.055) {
          c.particleTimer = 0;
          spawnParticles(state, c.tx, c.ty, Math.random() < 0.5 ? "#38bdf8" : "#fde047", 2, 110, 0.32);
        }
        c.shakeTimer += dt;
        const shakeDur = c.autoCapture ? 0.36 : 0.44;
        const maxShakes = c.maxShakes || 3;
        if (c.shakeTimer >= shakeDur) {
          c.shakeTimer = 0;
          c.shakesDone += 1;
          c.pulseFlash = 1;
          state.shakeTimer = Math.max(state.shakeTimer || 0, 0.14);
          spawnParticles(state, c.tx, c.ty, "#fde047", 10, 140, 0.4);
          D.playSound("capture_pulse");
          if (c.shakesDone >= maxShakes) {
            if (c.success && wild) {
              const mod = getActorsMod();
              const sp = mod && mod.DINO_BY_ID[wild.speciesId];
              const res = grantCapturedSpecies(state, wild.speciesId, wild.level);
              state.stats.captures += 1;
              state.shakeTimer = Math.max(state.shakeTimer || 0, 0.28);
              state.aoeWaves.push({ x: c.tx, y: c.ty, r: 14, maxR: 92, color: "#fde047", life: 0.48, maxLife: 0.48 });
              state.aoeWaves.push({ x: c.tx, y: c.ty, r: 8, maxR: 68, color: "#22d3ee", life: 0.38, maxLife: 0.38 });
              state.beams.push({ x1: c.sx, y1: c.sy, x2: c.tx, y2: c.ty, color: "#fde047", life: 0.28, maxLife: 0.28, width: 22 });
              spawnParticles(state, c.tx, c.ty, "#fde047", 26, 200, 0.72);
              spawnParticles(state, c.tx, c.ty, "#38bdf8", 18, 170, 0.58);
              addFloatingText(state, c.tx, c.ty - 30, `⚡ ${sp ? sp.name : "Dino"} capturé !`, "#fde047", 15);
              D.playSound("capture");
              if (env && typeof env.showToast === "function" && sp) {
                env.showToast(res.toBox
                  ? `⚡ Capturé ! ${sp.icon} ${sp.name} envoyé dans la Dino-Box.`
                  : `⚡ Bravo ! ${sp.icon} ${sp.name} rejoint votre équipe !`);
              }
              if (c.autoCapture) {
                const wIdx = state.wildDinos.indexOf(wild);
                if (wIdx >= 0) state.wildDinos.splice(wIdx, 1);
              } else {
                endCombatVictory(state, wild, false, env);
              }
            } else {
              state.aoeWaves.push({ x: c.tx, y: c.ty, r: 12, maxR: 64, color: "#fb7185", life: 0.36, maxLife: 0.36 });
              spawnParticles(state, c.tx, c.ty, "#fb7185", 18, 145, 0.48);
              addFloatingText(state, c.tx, c.ty - 26, "Raté ! Il s'échappe !", "#fb7185", 13);
            }
            state.capsules.splice(i, 1);
          }
        }
      }
    }
  }

  function update(state, dt, _timeSec, env) {
    if (!state.started) return;

    const inCombat = Boolean(state.combat && state.combat.active);
    const combatTimeScale = typeof D.getCombatTimeScale === "function" ? D.getCombatTimeScale(env) : 0.5;
    const simDt = inCombat ? dt * combatTimeScale : dt;

    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.healPulseTimer > 0) state.healPulseTimer = Math.max(0, state.healPulseTimer - dt);
    if (state.campCooldown > 0) state.campCooldown = Math.max(0, state.campCooldown - dt);
    if (state.bossFlashTimer > 0) state.bossFlashTimer = Math.max(0, state.bossFlashTimer - dt);
    if (state.bossBannerTimer > 0) state.bossBannerTimer = Math.max(0, state.bossBannerTimer - dt);

    // Apparition différée du prochain Boss ailleurs sur la carte (un peu loin)
    if (state.pendingBossSpawn && !state.defeatTransition) {
      state.pendingBossSpawn.timer -= dt;
      if (state.pendingBossSpawn.timer <= 0) {
        const pb = state.pendingBossSpawn;
        state.pendingBossSpawn = null;
        const alienPos = (env && env.alien) || { x: 0, y: 0 };
        const newBoss = D.map.spawnRoamingBoss(state, pb.nextBossIndex, [alienPos, { x: pb.prevX, y: pb.prevY }], Math.random);
        if (newBoss) {
          const mod = getActorsMod();
          const bsp = mod && mod.DINO_BY_ID[newBoss.speciesId];
          const bCol = (bsp && bsp.colorAccent) || "#ef4444";
          state.aoeWaves.push({ x: newBoss.x, y: newBoss.y, r: 16, maxR: 220, color: bCol, life: 0.9, maxLife: 0.9 });
          spawnParticles(state, newBoss.x, newBoss.y, bCol, 28, 180, 0.75);
          state.bossBannerTimer = 4.6;
          state.bossBannerText = `👑 NOUVEAU BOSS ! ${bsp ? `${bsp.icon} ${bsp.name}` : "Colosse"} rôde ailleurs sur la carte !`;
          state.bossBannerColor = bCol;
          D.playSound("boss_spawn");
          if (env && typeof env.showToast === "function" && bsp) {
            const distM = Math.round(Math.hypot(newBoss.x - alienPos.x, newBoss.y - alienPos.y) / 18);
            env.showToast(`👑 Un nouveau Boss est apparu à ${distM} m : ${bsp.icon} ${bsp.name} !`);
          }
        }
      }
    }

    if (state.defeatTransition) {
      updateDefeatTransition(state, dt, env);
      updateEffects(state, dt, env);
      return;
    }

    if (state.combat && state.combat.bannerTimer > 0) {
      state.combat.bannerTimer = Math.max(0, state.combat.bannerTimer - dt);
    }
    if (state.recruitPrompt) {
      state.recruitPrompt.timer -= dt;
      if (state.recruitPrompt.timer <= 0) state.recruitPrompt = null;
    }

    // Camp Soin Dino automatique
    const alien = env && env.alien;
    if (alien && !inCombat && state.campCooldown <= 0) {
      if (Math.hypot(alien.x - D.map.CAMP_POS.x, alien.y - D.map.CAMP_POS.y) <= D.map.CAMP_POS.r + 12) {
        const needsHeal = state.team.some((m) => m.hp < m.maxHp);
        if (needsHeal) {
          healTeamFull(state, env);
          state.campCooldown = 3.0;
        }
      }
    }

    updateDeployedAllies(state, simDt, env);
    updateWildDinos(state, simDt, env);
    updateEffects(state, simDt, env);
    D.map.maintainWildPopulation(state, dt, env);
  }

  function drawCaptureLaser(ctx, c, timeSec, projFn) {
    const mapPt = (wx, wy, z) => (typeof projFn === "function"
      ? projFn(wx, wy, z || 0)
      : { x: wx, y: wy - (z || 0) * 0.55, scale: 1 });

    const easedT = c.t >= 1 ? 1 : (1 - Math.pow(1 - D.clamp(c.t, 0, 1), 3));
    const tipX = D.lerp(c.sx, c.tx, easedT);
    const tipY = D.lerp(c.sy, c.ty, easedT);
    const p1 = mapPt(c.sx, c.sy, 18);
    const p2 = mapPt(tipX, tipY, 16);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const sc = (p1.scale + p2.scale) * 0.5;
    const flash = c.pulseFlash || 0;
    const pulse = 1 + 0.16 * Math.sin(timeSec * 36) + flash * 0.45;
    const baseW = 24 * sc * pulse;

    // 1. Halo au sol + colonne d'énergie sur la cible quand le laser touche
    if (c.t >= 0.78) {
      const lockAlpha = D.clamp((c.t - 0.78) / 0.22, 0, 1);
      const gPt = mapPt(c.tx, c.ty, 0);
      const topPt = mapPt(c.tx, c.ty, 95);
      const gSc = gPt.scale;

      ctx.save();
      ctx.globalAlpha = lockAlpha * 0.42;
      const gGrad = ctx.createRadialGradient(gPt.x, gPt.y, 4 * gSc, gPt.x, gPt.y, 46 * gSc * pulse);
      gGrad.addColorStop(0, "#ffffff");
      gGrad.addColorStop(0.35, "#38bdf8");
      gGrad.addColorStop(0.75, "rgba(168, 85, 247, 0.45)");
      gGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.ellipse(gPt.x, gPt.y, 46 * gSc * pulse, 24 * gSc * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Colonne laser verticale de confinement sur le dino
      const colGrad = ctx.createLinearGradient(gPt.x, gPt.y, topPt.x, topPt.y);
      colGrad.addColorStop(0, "rgba(56, 189, 248, 0.55)");
      colGrad.addColorStop(0.55, "rgba(125, 211, 252, 0.28)");
      colGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.globalAlpha = lockAlpha * (0.75 + flash * 0.25);
      ctx.fillStyle = colGrad;
      ctx.beginPath();
      ctx.moveTo(gPt.x - 24 * gSc * pulse, gPt.y);
      ctx.lineTo(gPt.x + 24 * gSc * pulse, gPt.y);
      ctx.lineTo(topPt.x + 14 * topPt.scale, topPt.y);
      ctx.lineTo(topPt.x - 14 * topPt.scale, topPt.y);
      ctx.closePath();
      ctx.fill();

      // Anneaux d'énergie montants autour du dino
      for (let r = 0; r < 3; r++) {
        const phase = (timeSec * 1.9 + r / 3) % 1;
        const rPt = mapPt(c.tx, c.ty, phase * 72);
        const rAlpha = Math.sin(phase * Math.PI) * lockAlpha;
        ctx.globalAlpha = rAlpha * 0.9;
        ctx.strokeStyle = r % 2 === 0 ? "#67e8f9" : "#fde047";
        ctx.lineWidth = (2.6 + flash * 1.5) * rPt.scale;
        ctx.beginPath();
        ctx.ellipse(rPt.x, rPt.y, (28 - phase * 6) * rPt.scale, (12 - phase * 2) * rPt.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Gros faisceau laser multi-couches de l'Alien vers le Dino
    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);
    ctx.lineCap = "round";

    // Halo externe massif (cyan / violet)
    ctx.globalAlpha = 0.24 + flash * 0.16;
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = baseW * 2.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Gaine d'énergie cyan électrique
    ctx.globalAlpha = 0.5 + flash * 0.2;
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = baseW * 1.35;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Faisceau plasma brillant
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = baseW * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Cœur laser blanc incandescent
    ctx.globalAlpha = 0.98;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(3, baseW * 0.34);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Double hélice énergétique autour du rayon
    const segs = 18;
    for (let h = 0; h < 2; h++) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = h === 0 ? "#fde047" : "#e879f9";
      ctx.lineWidth = Math.max(1.8, 2.8 * sc);
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const amp = baseW * 0.58 * Math.sin(u * Math.PI);
        const yOff = Math.sin(u * 14 - timeSec * 28 + h * Math.PI) * amp;
        if (s === 0) ctx.moveTo(0, yOff);
        else ctx.lineTo(u * len, yOff);
      }
      ctx.stroke();
    }

    // Anneaux d'énergie qui glissent le long du laser
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.0 * sc;
    for (let k = 0; k < 5; k++) {
      const rx = ((k * 0.2 + timeSec * 2.4) % 1) * len;
      ctx.beginPath();
      ctx.ellipse(rx, 0, 4 * sc, baseW * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Flash émetteur côté Alien
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, (10 + flash * 6) * p1.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 2.5 * p1.scale;
    ctx.beginPath();
    ctx.arc(0, 0, (17 + flash * 8) * p1.scale, 0, Math.PI * 2);
    ctx.stroke();

    // Éclat d'impact côté cible
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(len, 0, (13 + flash * 9) * p2.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3 * p2.scale;
    ctx.beginPath();
    ctx.arc(len, 0, (22 + flash * 12) * p2.scale, 0, Math.PI * 2);
    ctx.stroke();

    // Rayons d'étoile à l'impact
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.2 * p2.scale;
    for (let sp = 0; sp < 6; sp++) {
      const sa = timeSec * 5 + (sp * Math.PI) / 3;
      const rIn = 10 * p2.scale;
      const rOut = (28 + flash * 14) * p2.scale;
      ctx.beginPath();
      ctx.moveTo(len + Math.cos(sa) * rIn, Math.sin(sa) * rIn);
      ctx.lineTo(len + Math.cos(sa) * rOut, Math.sin(sa) * rOut);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCombatGround(ctx, timeSec, state) {
    // Arène de combat active (anneau au sol)
    if (state.combat && state.combat.active) {
      const wild = state.wildDinos.find((w) => w.uid === state.combat.wildUid);
      if (wild) {
        const isBoss = Boolean(wild.isBoss);
        ctx.save();
        ctx.strokeStyle = isBoss ? "rgba(239, 68, 68, 0.52)" : "rgba(250, 204, 21, 0.35)";
        ctx.lineWidth = isBoss ? 4.0 : 2.5;
        ctx.setLineDash(isBoss ? [16, 10] : [10, 8]);
        ctx.beginPath();
        ctx.arc(state.combat.centerX, state.combat.centerY, isBoss ? 300 : 240, timeSec * 0.4, timeSec * 0.4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Télégraphe au sol avant grosse attaque sauvage
    for (const w of state.wildDinos) {
      if (w.telegraphTimer > 0) {
        ctx.save();
        const dur = w.isBoss ? 0.56 : 0.42;
        const p = 1 - D.clamp(w.telegraphTimer / dur, 0, 1);
        ctx.strokeStyle = w.isBoss ? "#ef4444" : "#f97316";
        ctx.lineWidth = w.isBoss ? 4.2 : 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius + 10 + (1 - p) * (w.isBoss ? 26 : 16), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawCombatWorld(ctx, timeSec, state) {
    const mod = getActorsMod();
    const vfxMod = typeof window !== "undefined" ? window.DinopokVFX : null;

    drawCombatGround(ctx, timeSec, state);

    // Dessiner dinos sauvages et alliés déployés (triés en Y)
    if (mod) {
      const allDinos = [...state.wildDinos, ...state.deployedDinos].sort((a, b) => a.y - b.y);
      for (const d of allDinos) {
        mod.drawDino(ctx, d, timeSec, { showHud: !d.defeated });
        if (d.defeated) {
          ctx.save();
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(d.x, d.y - d.radius - 6, 12, timeSec * 5, timeSec * 5 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
    }

    // Ondes AoE
    for (const w of state.aoeWaves) {
      if (vfxMod) {
        vfxMod.drawAoeWave(ctx, w, timeSec, null);
      } else {
        const a = D.clamp(w.life / w.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 4.5 * a;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Rayons laser / faisceaux déploiement
    for (const b of state.beams) {
      if (vfxMod) {
        vfxMod.drawBeam(ctx, b, timeSec, null);
      } else {
        const a = D.clamp(b.life / b.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = (b.width || 8) * a;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // FX d'attaques vectoriels (mêlée, dash, téléport, bouclier, soin, buff)
    if (vfxMod && Array.isArray(state.attackFx)) {
      for (const fx of state.attackFx) {
        vfxMod.drawAttackFx(ctx, fx, timeSec, null);
      }
    }

    // Projectiles personnalisés
    for (const p of state.projectiles) {
      if (vfxMod) {
        vfxMod.drawProjectile(ctx, p, timeSec, null);
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Explosions de victoire Boss
    if (vfxMod && typeof vfxMod.drawBossExplosion === "function" && Array.isArray(state.bossExplosions)) {
      for (const exp of state.bossExplosions) {
        vfxMod.drawBossExplosion(ctx, exp, timeSec, null);
      }
    }

    // Gros lasers de capture
    for (const c of state.capsules) {
      drawCaptureLaser(ctx, c, timeSec, null);
    }

    // Particules
    for (const pt of state.particles) {
      if (vfxMod) {
        vfxMod.drawParticle(ctx, pt, null);
      } else {
        const a = D.clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Textes flottants
    for (const ft of state.floatingTexts) {
      const a = D.clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.lineWidth = 3.2;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function collect25DEffects(push, state) {
    const vfxMod = typeof window !== "undefined" ? window.DinopokVFX : null;
    if (!vfxMod) return;

    for (const w of state.aoeWaves) {
      push(w.y + 0.5, (ctx, projectPoint, _eased, timeSec) => vfxMod.drawAoeWave(ctx, w, timeSec, projectPoint), w.x);
    }
    for (const b of state.beams) {
      const midY = (b.y1 + b.y2) * 0.5 + 1;
      const midX = (b.x1 + b.x2) * 0.5;
      push(midY, (ctx, projectPoint, _eased, timeSec) => vfxMod.drawBeam(ctx, b, timeSec, projectPoint), midX);
    }
    if (Array.isArray(state.attackFx)) {
      for (const fx of state.attackFx) {
        push(fx.y + 2, (ctx, projectPoint, _eased, timeSec) => vfxMod.drawAttackFx(ctx, fx, timeSec, projectPoint), fx.x);
      }
    }
    for (const p of state.projectiles) {
      push(p.y + 1, (ctx, projectPoint, _eased, timeSec) => vfxMod.drawProjectile(ctx, p, timeSec, projectPoint), p.x);
    }
    if (typeof vfxMod.drawBossExplosion === "function" && Array.isArray(state.bossExplosions)) {
      for (const exp of state.bossExplosions) {
        push(exp.y + 8, (ctx, projectPoint, _eased, timeSec) => vfxMod.drawBossExplosion(ctx, exp, timeSec, projectPoint), exp.x);
      }
    }
    for (const c of state.capsules) {
      const sortY = Math.max(c.sy, c.ty) + 6;
      const midX = (c.sx + c.tx) * 0.5;
      push(sortY, (ctx, projectPoint, _eased, timeSec) => {
        drawCaptureLaser(ctx, c, timeSec, projectPoint);
      }, midX);
    }
    for (const pt of state.particles) {
      push(pt.y + 2, (ctx, projectPoint) => vfxMod.drawParticle(ctx, pt, projectPoint), pt.x);
    }
    for (const ft of state.floatingTexts) {
      push(ft.y + 20, (ctx, projectPoint) => {
        const pt = projectPoint(ft.x, ft.y, 26);
        const a = D.clamp(ft.life / ft.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `900 ${Math.max(10, Math.round(ft.size * pt.scale))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.lineWidth = 3.2 * pt.scale;
        ctx.strokeText(ft.text, pt.x, pt.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, pt.x, pt.y);
        ctx.restore();
      }, ft.x);
    }
  }

  D.combat = {
    createTeamMember,
    deployDino,
    recallDino,
    setDinoMove,
    healTeamFull,
    pickStarter,
    getCaptureChance,
    grantCapturedSpecies,
    throwCaptureCapsule,
    startEncounter,
    recruitPromptAccept,
    fleeCombat,
    applyDamage,
    update,
    drawCombatGround,
    drawCombatWorld,
    collect25DEffects,
  };
})();
