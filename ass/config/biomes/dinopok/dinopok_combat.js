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

  function deployDino(state, uid, env) {
    const member = state.team.find((m) => m.uid === uid);
    if (!member || member.hp <= 0) return false;
    if (member.deployed) return true;

    // Max 2 dinos déployés simultanément
    while (state.deployedDinos.length >= 2) {
      const oldest = state.deployedDinos[0];
      recallDino(state, oldest.uid, env, true);
    }

    const alien = (env && env.alien) || { x: 0, y: 0 };
    const offAngle = state.deployedDinos.length === 0 ? 0.5 : -0.8;
    let sx = alien.x + Math.cos(offAngle) * 44;
    let sy = alien.y + Math.sin(offAngle) * 44;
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
    if (!wildDino) return 0;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];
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
    if (state.team.length < 6) {
      state.team.push(member);
      return { member, toBox: false };
    }
    state.box.push(member);
    return { member, toBox: true };
  }

  function throwCaptureCapsule(state, wildUid, env, opts = null) {
    const autoCapture = Boolean(opts && opts.autoCapture);
    if (!autoCapture && (!state.combat || !state.combat.active)) return false;
    const wild = state.wildDinos.find((w) => w.uid === wildUid)
      || (state.combat ? state.wildDinos.find((w) => w.uid === state.combat.wildUid) : null);
    if (!wild) return false;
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
      flightDur: autoCapture ? 0.42 : 0.48,
      shakeTimer: 0,
      shakesDone: 0,
      maxShakes: autoCapture ? 1 : 3,
      autoCapture,
      success: autoCapture ? true : (Math.random() <= chance),
      resolved: false,
    });
    D.playSound("capsule");
    return true;
  }

  function startEncounter(state, wildDino, env) {
    if (!wildDino || (state.combat && state.combat.active)) return;
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];
    state.seenIds.add(wildDino.speciesId);

    // Sortir automatiquement le 1er dino valide si aucun n'est déployé
    if (state.deployedDinos.length === 0) {
      const firstValid = state.team.find((m) => m.hp > 0);
      if (firstValid) deployDino(state, firstValid.uid, env);
    }

    const alien = (env && env.alien) || { x: wildDino.x, y: wildDino.y };
    state.combat = {
      active: true,
      wildUid: wildDino.uid,
      centerX: (alien.x + wildDino.x) * 0.5,
      centerY: (alien.y + wildDino.y) * 0.5,
      bannerTimer: 2.6,
      bannerText: `⚡ ${sp ? sp.name : "Dino"} sauvage (N.${wildDino.level}) surgit !`,
    };
    D.playSound("encounter");
    if (env && typeof env.showToast === "function" && sp) {
      env.showToast(`⚔️ Combat contre ${sp.icon} ${sp.name} ! Appuyez sur un dino ou l'alien pour la pause.`);
    }
  }

  function endCombatVictory(state, wildDino, autoCapture, env) {
    const mod = getActorsMod();
    const sp = mod && mod.DINO_BY_ID[wildDino.speciesId];

    if (state.combat && state.combat.wildUid === wildDino.uid) {
      state.combat = null;
    }
    state.stats.wins += 1;

    // XP pour l'équipe déployée
    const xpGain = 22 + wildDino.level * 12;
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
              state.deployedDinos[i].x = (i === 0 ? -42 : 42);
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
      D.map.resolveEntityMapCollision(attacker, state, { radius: attacker.radius, flying: Boolean(sp && sp.flying) });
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
      state.beams.push({ x1: attacker.x, y1: attacker.y, x2: ex, y2: ey, color: move.color, vfx: move.vfx, type: move.type, life: 0.34, maxLife: 0.34, width: 11 });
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
          r: count > 1 ? 7 : 9,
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

        if (dist > desiredDist + 14) {
          d.vx = (dx / dist) * moveSpd;
          d.vy = (dy / dist) * moveSpd;
        } else if (dist < desiredDist - 34 && desiredDist > 120) {
          d.vx = -(dx / dist) * moveSpd * 0.65;
          d.vy = -(dy / dist) * moveSpd * 0.65;
        } else {
          // Léger déplacement latéral pour esquiver autour des blocs
          const strafe = i === 0 ? 1 : -1;
          d.vx = (-dy / dist) * moveSpd * 0.35 * strafe;
          d.vy = (dx / dist) * moveSpd * 0.35 * strafe;
        }

        d.x += d.vx * dt;
        d.y += d.vy * dt;
        D.map.resolveEntityMapCollision(d, state, { radius: d.radius, flying: Boolean(sp.flying) });

        // Exécuter l'option de combat sélectionnée dès que prête et à portée
        const inRange = (mv.kind === "heal" || mv.kind === "shield" || mv.kind === "buff")
          ? true
          : dist <= (mv.range || 140) + combatWild.radius;
        if (inRange && member.cooldowns[mvIdx] <= 0) {
          executeMove(state, d, combatWild, mv, env);
          member.cooldowns[mvIdx] = mv.cooldown || 2.0;
        }
      } else {
        // Mode balade : suivre l'alien gentiment
        const formAng = (alien.facing || 0) + Math.PI + (i === 0 ? 0.55 : -0.55);
        const tx = alien.x + Math.cos(formAng) * 56;
        const ty = alien.y + Math.sin(formAng) * 56;
        const dx = tx - d.x;
        const dy = ty - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const followSpd = Math.min(230, moveSpd * 1.25);
          d.vx = (dx / dist) * followSpd;
          d.vy = (dy / dist) * followSpd;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.angle = Math.atan2(dy, dx);
          D.map.resolveEntityMapCollision(d, state, { radius: d.radius, flying: Boolean(sp.flying) });
        } else {
          d.vx = 0;
          d.vy = 0;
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
            const desired = (mv.kind === "projectile" || mv.kind === "spread" || mv.kind === "beam") ? 190 : 88;
            if (dist > desired) {
              w.vx = (dx / dist) * spd;
              w.vy = (dy / dist) * spd;
              w.x += w.vx * dt;
              w.y += w.vy * dt;
              D.map.resolveEntityMapCollision(w, state, { radius: w.radius, flying: Boolean(sp.flying) });
            } else {
              w.vx = 0; w.vy = 0;
            }

            const inRange = (mv.kind === "heal" || mv.kind === "shield" || mv.kind === "buff")
              ? true
              : dist <= (mv.range || 140) + target.radius;
            if (inRange && w.cooldowns[mvIdx] <= 0) {
              w.telegraphTimer = 0.42;
              w.pendingMoveIdx = mvIdx;
            }
          }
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
        D.map.resolveEntityMapCollision(w, state, { radius: w.radius, flying: Boolean(sp.flying) });

        // Déclenchement rencontre si l'alien ou un dino allié approche
        if (state.started && (!state.combat || !state.combat.active) && w.fleeCool <= 0) {
          let triggerDist = Math.hypot(alien.x - w.x, alien.y - w.y);
          for (const d of state.deployedDinos) {
            triggerDist = Math.min(triggerDist, Math.hypot(d.x - w.x, d.y - w.y));
          }
          if (triggerDist < 175) {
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

    // Capsules de capture animées
    for (let i = state.capsules.length - 1; i >= 0; i--) {
      const c = state.capsules[i];
      if (c.t < 1) {
        c.t = Math.min(1, c.t + dt / c.flightDur);
        c.x = D.lerp(c.sx, c.tx, c.t);
        c.y = D.lerp(c.sy, c.ty, c.t) - Math.sin(c.t * Math.PI) * 58;
      } else {
        c.shakeTimer += dt;
        const shakeDur = c.autoCapture ? 0.34 : 0.45;
        const maxShakes = c.maxShakes || 3;
        if (c.shakeTimer >= shakeDur) {
          c.shakeTimer = 0;
          c.shakesDone += 1;
          D.playSound("pause");
          if (c.shakesDone >= maxShakes) {
            const wild = state.wildDinos.find((w) => w.uid === c.wildUid);
            if (c.success && wild) {
              const mod = getActorsMod();
              const sp = mod && mod.DINO_BY_ID[wild.speciesId];
              const res = grantCapturedSpecies(state, wild.speciesId, wild.level);
              state.stats.captures += 1;
              spawnParticles(state, c.x, c.y, "#fde047", 24, 170, 0.7);
              addFloatingText(state, c.x, c.y - 26, `🥚 ${sp ? sp.name : "Dino"} capturé !`, "#fde047", 14);
              D.playSound("capture");
              if (env && typeof env.showToast === "function" && sp) {
                env.showToast(res.toBox
                  ? `🥚 Capturé ! ${sp.icon} ${sp.name} envoyé dans la Dino-Box.`
                  : `🥚 Bravo ! ${sp.icon} ${sp.name} rejoint votre équipe !`);
              }
              if (c.autoCapture) {
                const wIdx = state.wildDinos.indexOf(wild);
                if (wIdx >= 0) state.wildDinos.splice(wIdx, 1);
              } else {
                endCombatVictory(state, wild, false, env);
              }
            } else {
              spawnParticles(state, c.x, c.y, "#fb7185", 14, 120, 0.45);
              addFloatingText(state, c.x, c.y - 24, "Raté ! Il s'échappe !", "#fb7185", 13);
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

  function drawCapsuleShape(ctx, c, x, y, sc) {
    ctx.save();
    const wobble = c.t >= 1 ? Math.sin(c.shakeTimer * 18) * 0.35 : c.t * 8;
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.rotate(wobble);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#1b1424";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.moveTo(-11, 0); ctx.lineTo(11, 0);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCombatGround(ctx, timeSec, state) {
    // Arène de combat active (anneau au sol)
    if (state.combat && state.combat.active) {
      const wild = state.wildDinos.find((w) => w.uid === state.combat.wildUid);
      if (wild) {
        ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(state.combat.centerX, state.combat.centerY, 240, timeSec * 0.4, timeSec * 0.4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Télégraphe au sol avant grosse attaque sauvage
    for (const w of state.wildDinos) {
      if (w.telegraphTimer > 0) {
        ctx.save();
        const p = 1 - D.clamp(w.telegraphTimer / 0.42, 0, 1);
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius + 10 + (1 - p) * 16, 0, Math.PI * 2);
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
      const trappedUids = new Set();
      for (const c of state.capsules) {
        if (c.t >= 1) trappedUids.add(c.wildUid);
      }
      const allDinos = [...state.wildDinos, ...state.deployedDinos].sort((a, b) => a.y - b.y);
      for (const d of allDinos) {
        if (!d.isAlly && trappedUids.has(d.uid)) continue;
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

    // Dino-Capsules en vol / oscillation
    for (const c of state.capsules) {
      drawCapsuleShape(ctx, c, c.x, c.y, 1);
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
    for (const c of state.capsules) {
      push(c.y + 2, (ctx, projectPoint) => {
        const gPt = projectPoint(c.x, c.y, 0);
        const pt = projectPoint(c.x, c.y, 16);
        ctx.fillStyle = "rgba(14, 10, 22, 0.28)";
        ctx.beginPath();
        ctx.ellipse(gPt.x, gPt.y + 2 * gPt.scale, 10 * gPt.scale, 5.5 * gPt.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        drawCapsuleShape(ctx, c, pt.x, pt.y, pt.scale);
      }, c.x);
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
