// Moteur de combat au tour par tour HoMM × XCOM pour Jurassik Tactics
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const D = JT.data;
  const M = JT.map;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function addLog(state, text, color) {
    if (!state) return;
    state.combatLog.unshift({ text, color: color || "#e2e8f0" });
    if (state.combatLog.length > 24) state.combatLog.length = 24;
  }

  function addPopup(state, gx, gy, text, color) {
    if (!state || !state.vfx) return;
    state.vfx.popups.push({
      x: (gx + 0.5) * M.BASE_TILE_SIZE,
      y: (gy + 0.25) * M.BASE_TILE_SIZE,
      text: String(text || ""),
      color: color || "#ffffff",
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function spawnProjectile(state, x0, y0, x1, y1, color, kind, vfx) {
    state.vfx.projectiles.push({
      x0: (x0 + 0.5) * M.BASE_TILE_SIZE,
      y0: (y0 + 0.5) * M.BASE_TILE_SIZE,
      x1: (x1 + 0.5) * M.BASE_TILE_SIZE,
      y1: (y1 + 0.5) * M.BASE_TILE_SIZE,
      color: color || "#fbbf24",
      kind: kind || "bolt",
      vfx: vfx || kind || "bolt",
      t: 0,
      dur: 0.24,
    });
  }

  function spawnBeam(state, x0, y0, x1, y1, color, vfx) {
    state.vfx.beams.push({
      x0: (x0 + 0.5) * M.BASE_TILE_SIZE,
      y0: (y0 + 0.5) * M.BASE_TILE_SIZE,
      x1: (x1 + 0.5) * M.BASE_TILE_SIZE,
      y1: (y1 + 0.5) * M.BASE_TILE_SIZE,
      color: color || "#38bdf8",
      vfx: vfx || "",
      life: 0.36,
      maxLife: 0.36,
    });
  }

  function spawnWave(state, gx, gy, radiusTiles, color, vfx) {
    state.vfx.waves.push({
      x: (gx + 0.5) * M.BASE_TILE_SIZE,
      y: (gy + 0.5) * M.BASE_TILE_SIZE,
      maxR: Math.max(1, radiusTiles) * M.BASE_TILE_SIZE,
      color: color || "#fbbf24",
      vfx: vfx || "",
      life: 0.42,
      maxLife: 0.42,
    });
  }

  function spawnAttackFx(state, fx) {
    if (!state || !state.vfx) return;
    if (!Array.isArray(state.vfx.attackFx)) state.vfx.attackFx = [];
    state.vfx.attackFx.push(fx);
  }

  function getTotalHp(unit) {
    if (!unit || !unit.alive || unit.count <= 0) return 0;
    return Math.max(0, (unit.count - 1) * unit.unitHp + unit.topHp);
  }

  function getActiveUnit(state) {
    if (!state || !state.activeUnitUid) return null;
    return state.units.find((u) => u.uid === state.activeUnitUid && u.alive) || null;
  }

  function getPoiBonus(state, faction, poiType) {
    if (!state || !state.map) return 0;
    let count = 0;
    for (const p of state.map.pois) {
      if (p.owner === faction && p.type === poiType) count++;
    }
    return count;
  }

  function getEffectiveInitiative(state, unit) {
    let init = unit.initiative || 100;
    if (unit.buffSpeed) init *= 1.3;
    if (unit.slowTurns > 0) init *= 0.62;
    if (unit.faction === "ally") init += state.hero.level * 2;
    return Math.round(init);
  }

  function getEffectiveMorale(state, unit) {
    let m = (unit.faction === "ally" ? state.hero.morale : 0) + getPoiBonus(state, unit.faction, "morale_shrine") * 2;
    if (unit.buffPower > 0) m += 1;
    return m;
  }

  function getEffectiveLuck(state, unit) {
    let l = (unit.faction === "ally" ? state.hero.luck : 0) + getPoiBonus(state, unit.faction, "luck_obelisk") * 2;
    if (unit.buffPower > 0) l += 1;
    return l;
  }

  function getBasicAttackAction(unit) {
    return {
      id: "basic",
      name: unit.basicRange > 1 ? "Tir de base" : "Frappe mêlée",
      type: unit.type,
      kind: unit.basicRange > 1 ? "projectile" : "melee",
      power: 20,
      color: (D.TYPES[unit.type] && D.TYPES[unit.type].color) || "#f87171",
      apCost: 1,
      endsTurn: true,
      cooldownMax: 0,
      targetMode: "enemy",
      range: unit.basicRange || 1,
      aoeRadius: 0,
      needsLos: (unit.basicRange || 1) > 1,
      noRetaliation: (unit.basicRange || 1) > 1,
      coverPenaltyFactor: (unit.basicRange || 1) > 1 ? 1.0 : 0.2,
      icon: unit.basicRange > 1 ? "🏹" : "⚔️",
      desc: unit.basicRange > 1
        ? "Attaque à distance standard (portée " + unit.basicRange + ", sans riposte)."
        : "Attaque au corps-à-corps (déclenche la riposte ennemie si la cible survit).",
    };
  }

  function findActionDef(unit, actionId) {
    if (!unit) return null;
    if (actionId === "basic") return getBasicAttackAction(unit);
    return (unit.abilities || []).find((a) => a.id === actionId) || null;
  }

  // Applique des dégâts sur un stack HoMM (bouclier + réduction du nombre de créatures)
  function applyStackDamage(state, target, rawDamage) {
    if (!target || !target.alive) return { dmg: 0, killed: 0, died: false };
    let rem = Math.max(0, Math.round(rawDamage));
    if (target.shieldHp > 0 && rem > 0) {
      const absorbed = Math.min(target.shieldHp, rem);
      target.shieldHp -= absorbed;
      rem -= absorbed;
    }
    const beforeCount = target.count;
    let totalHp = getTotalHp(target) - rem;
    if (totalHp <= 0) {
      target.count = 0;
      target.topHp = 0;
      target.alive = false;
      target.overwatch = false;
      if (target.faction === "enemy" && typeof state._onActivityAction === "function") {
        try { state._onActivityAction(45, "kill", target); } catch (_e) {}
      }
      return { dmg: Math.round(rawDamage), killed: beforeCount, died: true };
    }
    const newCount = Math.ceil(totalHp / target.unitHp);
    const newTop = totalHp - (newCount - 1) * target.unitHp;
    target.count = newCount;
    target.topHp = newTop > 0 ? newTop : target.unitHp;
    target.hitFlash = 1.0;
    return { dmg: Math.round(rawDamage), killed: Math.max(0, beforeCount - newCount), died: false };
  }

  function healAndResurrectStack(target, healAmount, canResurrect) {
    if (!target || !target.alive) return { healed: 0, revived: 0 };
    const beforeCount = target.count;
    const beforeHp = getTotalHp(target);
    const maxCap = (canResurrect ? target.initialCount : target.count) * target.unitHp;
    const afterHp = Math.min(maxCap, beforeHp + Math.max(1, Math.round(healAmount)));
    const newCount = Math.ceil(afterHp / target.unitHp);
    const newTop = afterHp - (newCount - 1) * target.unitHp;
    target.count = Math.max(1, newCount);
    target.topHp = newTop > 0 ? newTop : target.unitHp;
    return {
      healed: Math.max(0, afterHp - beforeHp),
      revived: Math.max(0, target.count - beforeCount),
    };
  }

  // Résolution de tuiles touchées pour faisceaux, cônes et zones AoE
  function getLineTiles(x0, y0, x1, y1, maxRange) {
    const out = [];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) return out;
    const ux = dx / steps;
    const uy = dy / steps;
    const seen = new Set();
    for (let s = 1; s <= maxRange; s++) {
      const gx = Math.round(x0 + ux * s);
      const gy = Math.round(y0 + uy * s);
      if (!M.inBounds(gx, gy)) break;
      const t = M.getTile(null, gx, gy); // bounds already checked
      const k = M.tileKey(gx, gy);
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ gx, gy });
      }
      void t;
    }
    return out;
  }

  function findFreeAdjacentTile(state, tx, ty, fromX, fromY, flying) {
    let best = null;
    let bestD = Infinity;
    for (const d of M.DIRS_8) {
      const nx = tx + d.dx;
      const ny = ty + d.dy;
      if (!M.isPassable(state.map, nx, ny, flying, state.units)) continue;
      const dist = M.euclidDist(nx, ny, fromX, fromY);
      if (dist < bestD) {
        bestD = dist;
        best = { gx: nx, gy: ny };
      }
    }
    return best;
  }

  function findBehindTile(state, target, attacker) {
    const dx = Math.sign(target.gx - attacker.gx);
    const dy = Math.sign(target.gy - attacker.gy);
    const candidates = [
      { gx: target.gx + dx, gy: target.gy + dy },
      { gx: target.gx + dx, gy: target.gy },
      { gx: target.gx, gy: target.gy + dy },
    ];
    for (const c of candidates) {
      if (M.isPassable(state.map, c.gx, c.gy, attacker.flying, state.units, attacker.uid)) {
        return c;
      }
    }
    return findFreeAdjacentTile(state, target.gx, target.gy, attacker.gx, attacker.gy, attacker.flying);
  }

  // Prévisualisation complète XCOM × HoMM avant clic
  function previewAction(state, attacker, actionId, tx, ty) {
    const empty = {
      valid: false,
      reason: "",
      hitChance: 0,
      critChance: 0,
      typeMult: 1.0,
      coverLevel: 0,
      flanked: false,
      highGround: 0,
      minDmg: 0,
      maxDmg: 0,
      estKillsMin: 0,
      estKillsMax: 0,
      willRetaliate: false,
      affectedTiles: [],
      affectedUnits: [],
      targetUnit: null,
      action: null,
    };
    if (!state || !state.map || !attacker || !attacker.alive) return empty;
    if (!M.inBounds(tx, ty)) return empty;

    // Sort du Héros Alien
    if (String(actionId || "").startsWith("spell:")) {
      const spellId = String(actionId).slice(6);
      const spell = D.HERO_SPELLS.find((s) => s.id === spellId);
      if (!spell) return empty;
      if (state.heroSpellUsedThisRound) return Object.assign(empty, { reason: "Sort déjà utilisé ce round" });
      if (state.hero.mana < spell.manaCost) return Object.assign(empty, { reason: "Mana insuffisant" });

      const targetUnit = M.getUnitAt(state.units, tx, ty);
      if (spell.targetMode === "ally" && (!targetUnit || targetUnit.faction !== "ally")) {
        return Object.assign(empty, { reason: "Ciblez un escadron allié" });
      }
      if (spell.targetMode === "enemy" && (!targetUnit || targetUnit.faction !== "enemy")) {
        return Object.assign(empty, { reason: "Ciblez un escadron ennemi" });
      }

      const affectedTiles = [];
      const affectedUnits = [];
      const rad = spell.aoeRadius || 0;
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const gx = tx + dx;
          const gy = ty + dy;
          if (!M.inBounds(gx, gy)) continue;
          affectedTiles.push({ gx, gy });
          const u = M.getUnitAt(state.units, gx, gy);
          if (u) {
            if (spell.id === "spell_meteor" || (spell.targetMode === "enemy" && u.faction === "enemy") || (spell.targetMode === "ally" && u.faction === "ally")) {
              affectedUnits.push(u);
            }
          }
        }
      }
      return Object.assign(empty, {
        valid: true,
        hitChance: 100,
        critChance: 0,
        affectedTiles,
        affectedUnits,
        targetUnit,
        action: spell,
      });
    }

    const act = findActionDef(attacker, actionId);
    if (!act) return empty;
    if ((attacker.cooldowns[act.id] || 0) > 0) {
      return Object.assign(empty, { reason: `Recharge (${attacker.cooldowns[act.id]}t)`, action: act });
    }
    if (attacker.ap < act.apCost) {
      return Object.assign(empty, { reason: "PA insuffisants", action: act });
    }

    const dist = M.chebyshevDist(attacker.gx, attacker.gy, tx, ty);

    // Self-target (AoE centrées sur soi ou buff personnel)
    if (act.targetMode === "self") {
      if (dist > 0) {
        // Autoriser clic sur soi ou dans la zone d'aura
        if (dist > Math.max(1, act.aoeRadius)) {
          return Object.assign(empty, { reason: "Cliquez sur le lanceur pour activer", action: act });
        }
      }
      const affectedTiles = [];
      const affectedUnits = [];
      const r = act.aoeRadius || 0;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = attacker.gx + dx;
          const gy = attacker.gy + dy;
          if (!M.inBounds(gx, gy)) continue;
          affectedTiles.push({ gx, gy });
          const u = M.getUnitAt(state.units, gx, gy);
          if (u && u.faction !== attacker.faction) affectedUnits.push(u);
        }
      }
      return Object.assign(empty, {
        valid: true,
        hitChance: 100,
        critChance: 10 + getEffectiveLuck(state, attacker) * 5,
        affectedTiles,
        affectedUnits,
        targetUnit: attacker,
        action: act,
      });
    }

    // Soin / Bouclier sur allié ou soi-même
    if (act.targetMode === "ally") {
      const targetUnit = M.getUnitAt(state.units, tx, ty);
      if (!targetUnit || targetUnit.faction !== attacker.faction) {
        return Object.assign(empty, { reason: "Ciblez un allié (ou vous-même)", action: act });
      }
      if (dist > act.range) {
        return Object.assign(empty, { reason: `Hors de portée (${dist}/${act.range})`, action: act });
      }
      const affectedTiles = [{ gx: tx, gy: ty }];
      const affectedUnits = [targetUnit];
      if (act.aoeRadius > 0 && act.power > 0) {
        for (let dy = -act.aoeRadius; dy <= act.aoeRadius; dy++) {
          for (let dx = -act.aoeRadius; dx <= act.aoeRadius; dx++) {
            const gx = attacker.gx + dx;
            const gy = attacker.gy + dy;
            if (!M.inBounds(gx, gy)) continue;
            affectedTiles.push({ gx, gy });
            const u = M.getUnitAt(state.units, gx, gy);
            if (u && u.faction !== attacker.faction) affectedUnits.push(u);
          }
        }
      }
      return Object.assign(empty, {
        valid: true,
        hitChance: 100,
        affectedTiles,
        affectedUnits,
        targetUnit,
        action: act,
      });
    }

    // Rayon directionnel (beam) sur tuile ou ennemi
    if (act.lineBeam) {
      if (dist === 0 || dist > act.range) {
        return Object.assign(empty, { reason: `Portée max ${act.range}`, action: act });
      }
      const line = getLineTiles(attacker.gx, attacker.gy, tx, ty, act.range);
      const affectedTiles = [];
      const affectedUnits = [];
      for (const cell of line) {
        const tile = M.getTile(state.map, cell.gx, cell.gy);
        if (tile && tile.type === "full_cover") break;
        affectedTiles.push(cell);
        const u = M.getUnitAt(state.units, cell.gx, cell.gy);
        if (u && u.faction !== attacker.faction) affectedUnits.push(u);
      }
      if (affectedTiles.length === 0) return Object.assign(empty, { reason: "Bloqué par un obstacle", action: act });
      const primary = affectedUnits[0] || null;
      return computeOffensivePreview(state, attacker, act, primary, affectedTiles, affectedUnits);
    }

    // Attaque ciblée sur ennemi
    const targetUnit = M.getUnitAt(state.units, tx, ty);
    if (!targetUnit || targetUnit.faction === attacker.faction) {
      return Object.assign(empty, { reason: "Ciblez un escadron ennemi", action: act });
    }
    if (dist > act.range) {
      return Object.assign(empty, { reason: `Hors de portée (${dist}/${act.range})`, action: act });
    }
    if (act.dashToTarget && dist > 1) {
      const landing = findFreeAdjacentTile(state, targetUnit.gx, targetUnit.gy, attacker.gx, attacker.gy, attacker.flying);
      if (!landing) return Object.assign(empty, { reason: "Aucune case libre pour charger", action: act });
    }
    if (act.teleportBehind) {
      const behind = findBehindTile(state, targetUnit, attacker);
      if (!behind) return Object.assign(empty, { reason: "Aucune case libre derrière la cible", action: act });
    }
    if (act.needsLos && !M.hasLineOfSight(state.map, attacker.gx, attacker.gy, targetUnit.gx, targetUnit.gy, false)) {
      return Object.assign(empty, { reason: "Pas de ligne de vue", action: act });
    }

    const affectedTiles = [{ gx: tx, gy: ty }];
    const affectedUnits = [targetUnit];
    if (act.coneSpread) {
      for (const d of M.DIRS_8) {
        const gx = tx + d.dx;
        const gy = ty + d.dy;
        if (!M.inBounds(gx, gy)) continue;
        if (M.chebyshevDist(attacker.gx, attacker.gy, gx, gy) <= act.range + 1) {
          const u = M.getUnitAt(state.units, gx, gy);
          if (u && u.faction !== attacker.faction && u.uid !== targetUnit.uid && affectedUnits.length < 3) {
            affectedTiles.push({ gx, gy });
            affectedUnits.push(u);
          }
        }
      }
    }

    return computeOffensivePreview(state, attacker, act, targetUnit, affectedTiles, affectedUnits);
  }

  function computeOffensivePreview(state, attacker, act, targetUnit, affectedTiles, affectedUnits) {
    const out = {
      valid: true,
      reason: "",
      hitChance: 88,
      critChance: 12,
      typeMult: 1.0,
      coverLevel: 0,
      flanked: false,
      highGround: 0,
      minDmg: 0,
      maxDmg: 0,
      estKillsMin: 0,
      estKillsMax: 0,
      willRetaliate: false,
      affectedTiles,
      affectedUnits,
      targetUnit,
      action: act,
    };

    const refTarget = targetUnit || affectedUnits[0];
    if (!refTarget) return out;

    const atkTile = M.getTile(state.map, attacker.gx, attacker.gy);
    const defTile = M.getTile(state.map, refTarget.gx, refTarget.gy);
    const elevDiff = ((atkTile && atkTile.elevation) || 0) - ((defTile && defTile.elevation) || 0);
    const cov = act.teleportBehind
      ? { coverLevel: 0, flanked: true }
      : M.getDirectionalCover(state.map, attacker.gx, attacker.gy, refTarget.gx, refTarget.gy);

    const coverPenalty = cov.coverLevel === 2 ? 35 : (cov.coverLevel === 1 ? 18 : 0);
    const appliedCoverPenalty = Math.round(coverPenalty * (act.coverPenaltyFactor ?? 1.0));
    const isMelee = act.range <= 1 || act.dashToTarget || act.teleportBehind;

    let hit = isMelee ? 95 : 85;
    hit -= appliedCoverPenalty;
    if (elevDiff > 0) hit += 15;
    else if (elevDiff < 0) hit -= 10;
    if (refTarget.defending) hit -= 10;
    if (attacker.faction === "ally") hit += state.hero.attackBonus * 2;
    hit = clamp(Math.round(hit), 20, 100);

    let crit = 10 + getEffectiveLuck(state, attacker) * 5;
    if (cov.flanked) crit += 35;
    if (elevDiff > 0) crit += 10;
    crit = clamp(Math.round(crit), 5, 95);

    const typeMult = D.getTypeMultiplier(act.type, refTarget.type);
    const dmgBounds = estimateDamageRange(state, attacker, refTarget, act, typeMult);
    const killsMin = Math.min(refTarget.count, Math.floor(dmgBounds.min / refTarget.unitHp));
    const killsMax = Math.min(refTarget.count, Math.ceil(dmgBounds.max / refTarget.unitHp));

    const canRetaliate = !act.noRetaliation && refTarget.retaliationsLeft > 0 && M.chebyshevDist(attacker.gx, attacker.gy, refTarget.gx, refTarget.gy) <= (refTarget.basicRange || 1) + (act.dashToTarget ? 1 : 0);

    out.hitChance = hit;
    out.critChance = crit;
    out.typeMult = typeMult;
    out.coverLevel = cov.coverLevel;
    out.flanked = cov.flanked;
    out.highGround = elevDiff;
    out.minDmg = dmgBounds.min;
    out.maxDmg = dmgBounds.max;
    out.estKillsMin = killsMin;
    out.estKillsMax = killsMax;
    out.willRetaliate = canRetaliate;
    return out;
  }

  function estimateDamageRange(state, attacker, defender, act, typeMult) {
    const heroAtk = attacker.faction === "ally" ? state.hero.attackBonus : 0;
    const heroDef = defender.faction === "ally" ? state.hero.defenseBonus : 0;
    const atkStat = attacker.unitAtk * (attacker.buffPower > 0 ? 1.28 : 1.0) + heroAtk * 2;
    const defStat = defender.unitDef + (defender.defending ? 6 : 0) + (defender.buffDef || 0) + heroDef * 1.5;
    const ratio = clamp(1 + (atkStat - defStat) * 0.035, 0.55, 2.1);
    const stackFactor = 0.55 + Math.sqrt(Math.max(1, attacker.count)) * 0.65;
    const powerScale = Math.max(12, act.power || 20) * 1.35;
    const base = powerScale * stackFactor * ratio * (typeMult || 1.0);
    return {
      min: Math.max(4, Math.round(base * 0.88)),
      max: Math.max(6, Math.round(base * 1.12)),
    };
  }

  // Capture des Points d'Intérêt HoMM
  function checkPoiCapture(state, unit) {
    if (!state || !state.map || !unit || !unit.alive) return;
    for (const poi of state.map.pois) {
      if (poi.gx === unit.gx && poi.gy === unit.gy && poi.owner !== unit.faction) {
        poi.owner = unit.faction;
        D.playSound("buff");
        addPopup(state, unit.gx, unit.gy, `${poi.icon} Capturé !`, poi.color);
        addLog(state, `${unit.icon} ${unit.name} capture ${poi.icon} ${poi.name} !`, poi.color);

        if (unit.faction === "ally") {
          if (poi.type === "mana_spring") {
            state.hero.mana = Math.min(state.hero.maxMana, state.hero.mana + 4);
          } else if (poi.type === "crystal_mine") {
            state.crystals += 2;
            state.gold += 30;
          } else if (poi.type === "reinforce_camp" && !poi.usedOnce) {
            poi.usedOnce = true;
            unit.count += 1;
            unit.initialCount += 1;
            addPopup(state, unit.gx, unit.gy, "+1 Dino !", "#4ade80");
          }
        } else if (poi.type === "reinforce_camp" && !poi.usedOnce) {
          poi.usedOnce = true;
          unit.count += 1;
          unit.initialCount += 1;
        }
      }
    }
  }

  // Vigilance (Overwatch XCOM) déclenchée lors d'un mouvement adverse
  function triggerOverwatchForMover(state, mover) {
    if (!mover || !mover.alive) return false;
    let triggeredAny = false;
    for (const watcher of state.units) {
      if (!watcher.alive || !watcher.overwatch || watcher.faction === mover.faction) continue;
      const maxRange = Math.max(3, watcher.basicRange || 4);
      const dist = M.chebyshevDist(watcher.gx, watcher.gy, mover.gx, mover.gy);
      if (dist > maxRange) continue;
      if (!M.hasLineOfSight(state.map, watcher.gx, watcher.gy, mover.gx, mover.gy, false)) continue;

      watcher.overwatch = false;
      triggeredAny = true;
      const act = getBasicAttackAction(watcher);
      const prev = computeOffensivePreview(state, watcher, act, mover, [{ gx: mover.gx, gy: mover.gy }], [mover]);
      // Overwatch a un léger malus de réaction (-12%)
      const hitChance = clamp(prev.hitChance - 12, 15, 98);
      const roll = Math.random() * 100;
      spawnProjectile(state, watcher.gx, watcher.gy, mover.gx, mover.gy, "#fde047", "overwatch");
      D.playSound("overwatch");
      addPopup(state, watcher.gx, watcher.gy, "👁️ VIGILANCE !", "#fde047");

      if (roll <= hitChance) {
        const dmg = Math.round(prev.minDmg + Math.random() * (prev.maxDmg - prev.minDmg));
        const res = applyStackDamage(state, mover, dmg);
        addPopup(state, mover.gx, mover.gy, `-${res.dmg}${res.killed ? ` (-${res.killed})` : ""}`, "#f87171");
        addLog(state, `👁️ ${watcher.name} intercepte ${mover.name} : -${res.dmg} PV (${res.killed} éliminé(s))`, "#fde047");
        if (!mover.alive) {
          addLog(state, `💀 ${mover.name} tombe sous le tir de Vigilance !`, "#f87171");
          break;
        }
      } else {
        addPopup(state, mover.gx, mover.gy, "RATÉ", "#94a3b8");
        addLog(state, `👁️ ${watcher.name} tire en Vigilance sur ${mover.name} mais rate !`, "#94a3b8");
      }
    }
    return triggeredAny;
  }

  function executeMove(state, unit, path, env) {
    if (!unit || !unit.alive || !Array.isArray(path) || path.length === 0) return false;
    const dest = path[path.length - 1];
    const info = state.reachable.get(M.tileKey(dest.gx, dest.gy));
    const apCost = info ? info.apCost : 1;
    if (unit.ap < apCost) return false;

    unit.ap -= apCost;
    unit.defending = false;
    unit.overwatch = false;
    state.phase = "animating";
    state.moveAnim = {
      unitUid: unit.uid,
      path: path.slice(),
      stepIndex: 0,
      progress: 0,
      stepDur: 0.11,
      env,
    };
    if (unit.faction === "ally" && typeof state._onActivityAction === "function") {
      try { state._onActivityAction(14, "move", unit); } catch (_e) {}
    }
    return true;
  }

  function stepMoveAnimation(state, dt) {
    const anim = state.moveAnim;
    if (!anim) return;
    const unit = state.units.find((u) => u.uid === anim.unitUid);
    if (!unit || !unit.alive) {
      state.moveAnim = null;
      finishUnitActionCheck(state, unit, anim.env);
      return;
    }

    const target = anim.path[anim.stepIndex];
    if (!target) {
      unit.renderX = unit.gx;
      unit.renderY = unit.gy;
      state.moveAnim = null;
      checkPoiCapture(state, unit);
      // Case hazard (geyser/acide)
      const tile = M.getTile(state.map, unit.gx, unit.gy);
      if (tile && tile.type === "hazard" && !unit.flying) {
        const hazDmg = Math.max(6, Math.round(unit.unitHp * 0.25));
        const res = applyStackDamage(state, unit, hazDmg);
        addPopup(state, unit.gx, unit.gy, `☢️ -${res.dmg}`, "#a3e635");
        addLog(state, `☢️ ${unit.name} traverse une fosse toxique (-${res.dmg} PV).`, "#a3e635");
      }
      M.updateFogOfWar(state);
      finishUnitActionCheck(state, unit, anim.env);
      return;
    }

    anim.progress += dt / anim.stepDur;
    unit.walkPhase = (unit.walkPhase || 0) + dt * 16;
    const dx = target.gx - unit.gx;
    const dy = target.gy - unit.gy;
    if (dx !== 0 || dy !== 0) unit.facing = Math.atan2(dy, dx);

    if (anim.progress >= 1) {
      unit.gx = target.gx;
      unit.gy = target.gy;
      unit.renderX = unit.gx;
      unit.renderY = unit.gy;
      D.playSound("step");
      M.updateFogOfWar(state);

      // Vérifier les tirs de Vigilance adverses à chaque pas
      triggerOverwatchForMover(state, unit);
      if (!unit.alive) {
        state.moveAnim = null;
        checkBattleEnd(state, anim.env);
        if (state.phase !== "victory" && state.phase !== "defeat") {
          advanceTurn(state);
        }
        return;
      }

      anim.stepIndex++;
      anim.progress = 0;
    } else {
      unit.renderX = unit.gx + dx * anim.progress;
      unit.renderY = unit.gy + dy * anim.progress;
    }
  }

  function applyStatusEffects(state, target, act) {
    if (!target || !target.alive) return;
    if (act.shieldAmount > 0) {
      target.shieldHp += act.shieldAmount;
      addPopup(state, target.gx, target.gy, `🛡️ +${act.shieldAmount}`, "#38bdf8");
    }
    if (act.healAmount > 0) {
      const h = healAndResurrectStack(target, act.healAmount * Math.max(1, Math.sqrt(target.count)), true);
      addPopup(state, target.gx, target.gy, `💚 +${h.healed}${h.revived ? ` (+${h.revived})` : ""}`, "#4ade80");
    }
    if (act.buffPower > 0) {
      target.buffPower = act.buffPower;
      target.buffTurns = Math.max(target.buffTurns, 2);
      addPopup(state, target.gx, target.gy, "🔥 +ATK", "#fb923c");
    }
    if (act.buffSpeed > 0) {
      target.buffSpeed = act.buffSpeed;
      target.buffTurns = Math.max(target.buffTurns, 2);
      addPopup(state, target.gx, target.gy, "⚡ +VIT", "#facc15");
    }
    if (act.slowDur > 0) {
      target.slowTurns = Math.max(target.slowTurns, 2);
      addPopup(state, target.gx, target.gy, "🕸️ RALENTI", "#c084fc");
    }
  }

  function tryKnockback(state, target, fromX, fromY) {
    if (!target || !target.alive) return;
    const dx = Math.sign(target.gx - fromX);
    const dy = Math.sign(target.gy - fromY);
    if (dx === 0 && dy === 0) return;
    const nx = target.gx + dx;
    const ny = target.gy + dy;
    if (M.isPassable(state.map, nx, ny, target.flying, state.units)) {
      target.gx = nx;
      target.gy = ny;
      target.renderX = nx;
      target.renderY = ny;
    }
  }

  function executeAbility(state, attacker, actionId, tx, ty, env) {
    if (!attacker || !attacker.alive) return false;
    const prev = previewAction(state, attacker, actionId, tx, ty);
    if (!prev.valid) return false;
    const act = prev.action;

    attacker.ap -= act.apCost;
    attacker.defending = false;
    attacker.overwatch = false;
    if (act.cooldownMax > 0) attacker.cooldowns[act.id] = act.cooldownMax;
    if (tx !== attacker.gx || ty !== attacker.gy) {
      attacker.facing = Math.atan2(ty - attacker.gy, tx - attacker.gx);
    }
    attacker.animTimer = 0.45;

    // Mouvement spécial : Charge mêlée ou Téléportation ninja
    if (act.dashToTarget && prev.targetUnit) {
      const dist = M.chebyshevDist(attacker.gx, attacker.gy, prev.targetUnit.gx, prev.targetUnit.gy);
      if (dist > 1) {
        const spot = findFreeAdjacentTile(state, prev.targetUnit.gx, prev.targetUnit.gy, attacker.gx, attacker.gy, attacker.flying);
        if (spot) {
          attacker.gx = spot.gx;
          attacker.gy = spot.gy;
          attacker.renderX = spot.gx;
          attacker.renderY = spot.gy;
          checkPoiCapture(state, attacker);
        }
      }
    } else if (act.teleportBehind && prev.targetUnit) {
      const behind = findBehindTile(state, prev.targetUnit, attacker);
      if (behind) {
        const sx = attacker.gx;
        const sy = attacker.gy;
        spawnWave(state, attacker.gx, attacker.gy, 1, "#c084fc", "spray_slow");
        attacker.gx = behind.gx;
        attacker.gy = behind.gy;
        attacker.renderX = behind.gx;
        attacker.renderY = behind.gy;
        attacker.facing = Math.atan2(prev.targetUnit.gy - attacker.gy, prev.targetUnit.gx - attacker.gx);
        spawnWave(state, attacker.gx, attacker.gy, 1, "#ff006e", "psy_wave");
        spawnAttackFx(state, {
          vfx: act.vfx || "ninja_blink",
          kind: "teleport_strike",
          color: act.color || "#ff006e",
          x: (attacker.gx + 0.5) * M.BASE_TILE_SIZE,
          y: (attacker.gy + 0.5) * M.BASE_TILE_SIZE,
          x1: (sx + 0.5) * M.BASE_TILE_SIZE,
          y1: (sy + 0.5) * M.BASE_TILE_SIZE,
          tx: (attacker.gx + 0.5) * M.BASE_TILE_SIZE,
          ty: (attacker.gy + 0.5) * M.BASE_TILE_SIZE,
          angle: attacker.facing,
          life: 0.42,
          maxLife: 0.42,
        });
        checkPoiCapture(state, attacker);
      }
    }

    // Pouvoirs de soutien (Soin / Bouclier / Buff)
    if (act.targetMode === "ally" || (act.targetMode === "self" && act.power <= 0)) {
      const target = prev.targetUnit || attacker;
      applyStatusEffects(state, target, act);
      spawnWave(state, target.gx, target.gy, Math.max(1, act.aoeRadius), act.color, act.vfx);
      spawnAttackFx(state, {
        vfx: act.vfx,
        kind: act.healAmount ? "heal" : (act.shieldAmount ? "shield" : "buff"),
        color: act.color,
        x: (target.gx + 0.5) * M.BASE_TILE_SIZE,
        y: (target.gy + 0.5) * M.BASE_TILE_SIZE,
        radius: 28,
        angle: 0,
        life: 0.46,
        maxLife: 0.46,
      });
      D.playSound("buff");
      addLog(state, `${attacker.icon} ${attacker.name} lance ${act.name} sur ${target.name}.`, act.color);

      // Certains boucliers/soins (ex. Ombrelle/Pluie de pollen/Carapace Améthyste) font aussi des dégâts de zone autour !
      if (act.power > 0 && prev.affectedUnits.length > 0) {
        for (const enemy of prev.affectedUnits) {
          if (enemy.faction === attacker.faction) continue;
          const mult = D.getTypeMultiplier(act.type, enemy.type);
          const rngDmg = estimateDamageRange(state, attacker, enemy, act, mult);
          const res = applyStackDamage(state, enemy, Math.round((rngDmg.min + rngDmg.max) * 0.5));
          addPopup(state, enemy.gx, enemy.gy, `-${res.dmg}`, act.color);
        }
      }
      if (act.endsTurn) attacker.ap = 0;
      M.updateFogOfWar(state);
      checkBattleEnd(state, env);
      if (state.phase !== "victory" && state.phase !== "defeat") {
        finishUnitActionCheck(state, attacker, env);
      }
      return true;
    }

    // VFX offensifs
    if (act.lineBeam) {
      const last = prev.affectedTiles[prev.affectedTiles.length - 1] || { gx: tx, gy: ty };
      spawnBeam(state, attacker.gx, attacker.gy, last.gx, last.gy, act.color, act.vfx);
    } else if (act.aoeRadius > 0 && act.targetMode === "self") {
      spawnWave(state, attacker.gx, attacker.gy, act.aoeRadius, act.color, act.vfx);
    } else if (prev.targetUnit && M.chebyshevDist(attacker.gx, attacker.gy, prev.targetUnit.gx, prev.targetUnit.gy) > 1) {
      spawnProjectile(state, attacker.gx, attacker.gy, prev.targetUnit.gx, prev.targetUnit.gy, act.color, act.vfx, act.vfx);
    } else {
      spawnAttackFx(state, {
        vfx: act.vfx || "bite_fire",
        kind: "melee_dash",
        color: act.color || "#fde047",
        x: (attacker.gx + 0.5) * M.BASE_TILE_SIZE,
        y: (attacker.gy + 0.5) * M.BASE_TILE_SIZE,
        angle: attacker.facing,
        life: 0.36,
        maxLife: 0.36,
      });
    }

    // Destructible : certains pouvoirs écrasent le demi-couvert autour
    if (act.breakHalfCover) {
      for (const cell of prev.affectedTiles) {
        const tile = M.getTile(state.map, cell.gx, cell.gy);
        if (tile && tile.type === "half_cover") {
          tile.type = "plain";
          addPopup(state, cell.gx, cell.gy, "💥 Couvert détruit", "#fb923c");
        }
      }
    }

    // Résolution sur chaque cible ennemie touchée
    for (const enemy of prev.affectedUnits) {
      if (!enemy.alive || enemy.faction === attacker.faction) continue;
      const singlePrev = computeOffensivePreview(state, attacker, act, enemy, prev.affectedTiles, [enemy]);
      const hitRoll = Math.random() * 100;
      if (hitRoll > singlePrev.hitChance) {
        D.playSound("miss");
        addPopup(state, enemy.gx, enemy.gy, "RATÉ !", "#94a3b8");
        addLog(state, `${attacker.icon} ${attacker.name} (${act.name}) rate ${enemy.name} (${singlePrev.hitChance}%).`, "#94a3b8");
        continue;
      }

      let dmg = Math.round(singlePrev.minDmg + Math.random() * (singlePrev.maxDmg - singlePrev.minDmg));
      const isCrit = Math.random() * 100 <= singlePrev.critChance;
      // Chance HoMM
      const luckBonus = getEffectiveLuck(state, attacker) > 0 && Math.random() < getEffectiveLuck(state, attacker) * 0.08;
      if (isCrit || luckBonus) {
        dmg = Math.round(dmg * 1.5);
        D.playSound("crit");
      } else {
        D.playSound("hit");
      }

      const res = applyStackDamage(state, enemy, dmg);
      const effLabel = singlePrev.typeMult > 1.1 ? " 🔥" : (singlePrev.typeMult < 0.9 ? " 🛡️" : "");
      const critPrefix = isCrit ? "CRIT " : (luckBonus ? "CHANCE " : "");
      addPopup(
        state,
        enemy.gx,
        enemy.gy,
        `${critPrefix}-${res.dmg}${res.killed ? ` (-${res.killed})` : ""}${effLabel}`,
        isCrit ? "#fde047" : "#f87171"
      );
      addLog(
        state,
        `${attacker.icon} ${attacker.name} → ${act.name} sur ${enemy.name} : ${critPrefix}-${res.dmg} PV${res.killed ? ` (${res.killed} KO)` : ""}${effLabel}`,
        isCrit ? "#fde047" : "#fca5a5"
      );

      if (enemy.alive) {
        if (act.slowDur > 0) applyStatusEffects(state, enemy, { slowDur: act.slowDur });
        if (act.knockback > 0) tryKnockback(state, enemy, attacker.gx, attacker.gy);
      } else {
        addLog(state, `💀 L'escadron ${enemy.name} est anéanti !`, "#fb7185");
        if (env && typeof env.onActorKilled === "function") {
          env.onActorKilled(enemy.actorId || enemy.speciesId || "jt_enemy", enemy.gx, enemy.gy);
        }
      }
    }

    // Bonus éventuels personnels de l'onde (ex. Fumée BBQ +ATK, Glissade +VIT)
    if (act.buffPower > 0 || act.buffSpeed > 0) {
      applyStatusEffects(state, attacker, { buffPower: act.buffPower, buffSpeed: act.buffSpeed });
    }

    // Riposte HoMM si attaque mêlée et cible principale survivante
    if (!act.noRetaliation && prev.targetUnit && prev.targetUnit.alive && prev.targetUnit.retaliationsLeft > 0) {
      const def = prev.targetUnit;
      if (M.chebyshevDist(attacker.gx, attacker.gy, def.gx, def.gy) <= (def.basicRange || 1) + 1 && attacker.alive) {
        def.retaliationsLeft -= 1;
        const retAct = getBasicAttackAction(def);
        const mult = D.getTypeMultiplier(retAct.type, attacker.type);
        const rng = estimateDamageRange(state, def, attacker, retAct, mult);
        const retDmg = Math.round(((rng.min + rng.max) * 0.5) * 0.72); // Riposte à 72%
        const rRes = applyStackDamage(state, attacker, retDmg);
        D.playSound("hit");
        addPopup(state, attacker.gx, attacker.gy, `RIPOSTE -${rRes.dmg}`, "#fb923c");
        addLog(state, `⚔️ ${def.name} riposte sur ${attacker.name} : -${rRes.dmg} PV${rRes.killed ? ` (-${rRes.killed})` : ""} !`, "#fb923c");
      }
    }

    if (act.endsTurn && attacker.alive) attacker.ap = 0;
    if (attacker.faction === "ally" && typeof state._onActivityAction === "function") {
      try { state._onActivityAction(24, "ability", attacker); } catch (_e) {}
    }
    M.updateFogOfWar(state);
    checkBattleEnd(state, env);
    if (state.phase !== "victory" && state.phase !== "defeat") {
      finishUnitActionCheck(state, attacker, env);
    }
    return true;
  }

  // Sorts du Héros Alien (HoMM)
  function castHeroSpell(state, spellId, tx, ty, env) {
    const prev = previewAction(state, getActiveUnit(state) || state.units.find((u) => u.alive), `spell:${spellId}`, tx, ty);
    if (!prev.valid) return false;
    const spell = prev.action;

    state.hero.mana -= spell.manaCost;
    state.heroSpellUsedThisRound = true;
    state.selectedSpellId = null;
    state.selectedActionId = "move";
    D.playSound("spell");

    const spPower = 1 + state.hero.spellPower * 0.14;
    if (spell.id === "spell_haste" && prev.targetUnit) {
      const u = prev.targetUnit;
      u.buffSpeed = 1.35;
      u.buffTurns = Math.max(u.buffTurns, 2);
      if (u.uid === state.activeUnitUid) u.ap = Math.min(3, u.ap + 1);
      spawnWave(state, u.gx, u.gy, 1, spell.color);
      addPopup(state, u.gx, u.gy, "⚡ HÂTE !", spell.color);
      addLog(state, `🛸 ${state.hero.name} lance ${spell.name} sur ${u.name} !`, spell.color);
    } else if (spell.id === "spell_stone_skin" && prev.targetUnit) {
      const u = prev.targetUnit;
      u.shieldHp += Math.round(45 * spPower);
      u.buffDef = 6;
      u.buffTurns = Math.max(u.buffTurns, 2);
      spawnWave(state, u.gx, u.gy, 1, spell.color);
      addPopup(state, u.gx, u.gy, `🪨 +${Math.round(45 * spPower)} BOUCLIER`, spell.color);
      addLog(state, `🛸 ${state.hero.name} protège ${u.name} avec ${spell.name}.`, spell.color);
    } else if (spell.id === "spell_meteor") {
      spawnWave(state, tx, ty, 2, "#ff595e");
      for (const cell of prev.affectedTiles) {
        const tile = M.getTile(state.map, cell.gx, cell.gy);
        if (tile && tile.type === "half_cover") tile.type = "plain";
      }
      for (const u of prev.affectedUnits) {
        const dmg = Math.round(68 * spPower * D.getTypeMultiplier("feu", u.type));
        const res = applyStackDamage(state, u, dmg);
        addPopup(state, u.gx, u.gy, `☄️ -${res.dmg}${res.killed ? ` (-${res.killed})` : ""}`, "#ff595e");
      }
      addLog(state, `☄️ ${state.hero.name} déchaîne Pluie de Météores en (${tx + 1},${ty + 1}) !`, "#ff595e");
    } else if (spell.id === "spell_frost") {
      spawnWave(state, tx, ty, 2, "#38bdf8");
      for (const u of prev.affectedUnits) {
        const dmg = Math.round(34 * spPower * D.getTypeMultiplier("eau", u.type));
        const res = applyStackDamage(state, u, dmg);
        u.slowTurns = Math.max(u.slowTurns, 2);
        addPopup(state, u.gx, u.gy, `❄️ -${res.dmg}`, "#38bdf8");
      }
      addLog(state, `❄️ ${state.hero.name} gèle le secteur (${tx + 1},${ty + 1}) !`, "#38bdf8");
    } else if (spell.id === "spell_resurrect" && prev.targetUnit) {
      const u = prev.targetUnit;
      const h = healAndResurrectStack(u, Math.round(75 * spPower), true);
      spawnWave(state, u.gx, u.gy, 1, "#4ade80");
      addPopup(state, u.gx, u.gy, `🌿 +${h.healed}${h.revived ? ` (+${h.revived} dino)` : ""}`, "#4ade80");
      addLog(state, `🌿 ${spell.name} soigne ${u.name} (+${h.healed} PV, ${h.revived} ressuscité(s)) !`, "#4ade80");
    } else if (spell.id === "spell_blessing") {
      spawnWave(state, tx, ty, 2, "#c084fc");
      for (const u of prev.affectedUnits) {
        u.buffPower = 1.25;
        u.buffTurns = Math.max(u.buffTurns, 2);
        addPopup(state, u.gx, u.gy, "✨ BÉNI", "#c084fc");
      }
      addLog(state, `✨ ${state.hero.name} lance Bénédiction Astrale !`, "#c084fc");
    }

    const active = getActiveUnit(state);
    if (active) state.reachable = M.computeReachableTiles(state, active);
    if (typeof state._onActivityAction === "function") {
      try { state._onActivityAction(30, "spell", active); } catch (_e) {}
    }
    checkBattleEnd(state, env);
    return true;
  }

  function executeOverwatch(state, unit, env) {
    if (!unit || !unit.alive || unit.ap < 1) return false;
    unit.overwatch = true;
    unit.defending = false;
    unit.ap = 0;
    D.playSound("overwatch");
    addPopup(state, unit.gx, unit.gy, "👁️ VIGILANCE", "#fde047");
    addLog(state, `👁️ ${unit.name} passe en Vigilance (Overwatch).`, "#fde047");
    finishUnitActionCheck(state, unit, env);
    return true;
  }

  function executeDefend(state, unit, env) {
    if (!unit || !unit.alive) return false;
    unit.defending = true;
    unit.overwatch = false;
    unit.shieldHp += 12;
    unit.ap = 0;
    D.playSound("click");
    addPopup(state, unit.gx, unit.gy, "🛡️ DÉFENSE (+6 DEF)", "#38bdf8");
    addLog(state, `🛡️ ${unit.name} se retranche (+6 Défense, +12 Bouclier).`, "#38bdf8");
    finishUnitActionCheck(state, unit, env);
    return true;
  }

  function executeWait(state, unit, env) {
    if (!unit || !unit.alive || unit.waited) return false;
    unit.waited = true;
    state.waitQueue.unshift(unit.uid); // Ordre inversé en fin de round (règle HoMM)
    D.playSound("click");
    addPopup(state, unit.gx, unit.gy, "⏳ ATTEND", "#cbd5e1");
    addLog(state, `⏳ ${unit.name} attend la fin du round.`, "#cbd5e1");
    advanceTurn(state, env);
    return true;
  }

  function endUnitTurn(state, unit, env) {
    if (!unit || !unit.alive) return;
    unit.ap = 0;
    advanceTurn(state, env);
  }

  function finishUnitActionCheck(state, unit, env) {
    if (!unit || !unit.alive || unit.ap <= 0) {
      // Vérification de Moral HoMM (action bonus une fois par round)
      if (unit && unit.alive && !unit.moraleTriggered) {
        const morale = getEffectiveMorale(state, unit);
        if (morale > 0 && Math.random() < clamp(morale * 0.08, 0, 0.35)) {
          unit.moraleTriggered = true;
          unit.ap = 1;
          D.playSound("buff");
          addPopup(state, unit.gx, unit.gy, "🦅 MORAL +1 PA !", "#fbbf24");
          addLog(state, `🦅 Moral élevé ! ${unit.name} gagne +1 PA bonus !`, "#fbbf24");
          if (unit.faction === "ally") {
            state.reachable = M.computeReachableTiles(state, unit);
            state.selectedActionId = "move";
            state.phase = "player_input";
          } else {
            state.phase = "enemy_think";
            state.aiTimer = 0.25;
          }
          return;
        }
      }
      advanceTurn(state, env);
      return;
    }

    if (unit.faction === "ally") {
      state.reachable = M.computeReachableTiles(state, unit);
      state.selectedActionId = "move";
      state.phase = "player_input";
    } else {
      state.reachable = M.computeReachableTiles(state, unit);
      state.phase = "enemy_think";
      state.aiTimer = 0.28;
    }
  }

  function initRound(state) {
    const alive = state.units.filter((u) => u.alive);
    alive.sort((a, b) => getEffectiveInitiative(state, b) - getEffectiveInitiative(state, a));
    state.turnQueue = alive.map((u) => u.uid);
    state.waitQueue = [];
    state.heroSpellUsedThisRound = false;
    for (const u of alive) {
      u.waited = false;
      u.actedThisRound = false;
      u.retaliationsLeft = 1;
      u.moraleTriggered = false;
      u.defending = false;
    }
    activateNextFromQueue(state);
  }

  function advanceTurn(state, env) {
    if (state.phase === "victory" || state.phase === "defeat") return;
    if (checkBattleEnd(state, env)) return;

    if (state.turnQueue.length === 0 && state.waitQueue.length === 0) {
      // Nouveau round
      state.round += 1;
      // Revenus des POIs HoMM en début de round
      const manaGain = 2 + getPoiBonus(state, "ally", "mana_spring") * 2;
      state.hero.mana = Math.min(state.hero.maxMana, state.hero.mana + manaGain);
      const mineCount = getPoiBonus(state, "ally", "crystal_mine");
      if (mineCount > 0) {
        state.crystals += mineCount;
        state.gold += mineCount * 15;
      }
      addLog(state, `🔔 Round ${state.round} (+${manaGain} Mana Héros)`, "#38bdf8");
      initRound(state);
      return;
    }

    activateNextFromQueue(state);
  }

  function activateNextFromQueue(state) {
    let nextUid = null;
    while (state.turnQueue.length > 0 && !nextUid) {
      const cand = state.turnQueue.shift();
      const u = state.units.find((x) => x.uid === cand && x.alive);
      if (u) nextUid = u.uid;
    }
    while (state.waitQueue.length > 0 && !nextUid) {
      const cand = state.waitQueue.shift();
      const u = state.units.find((x) => x.uid === cand && x.alive);
      if (u) nextUid = u.uid;
    }

    if (!nextUid) {
      state.activeUnitUid = null;
      return;
    }

    const u = state.units.find((x) => x.uid === nextUid);
    state.activeUnitUid = u.uid;

    // Début du tour de ce stack : cooldowns & durée des buffs/ralentissements
    if (!u.waited || u.ap <= 0) {
      u.ap = u.maxAp;
      u.overwatch = false;
      u.defending = false;
      for (const k of Object.keys(u.cooldowns)) {
        if (u.cooldowns[k] > 0) u.cooldowns[k] -= 1;
      }
      if (u.buffTurns > 0) {
        u.buffTurns -= 1;
        if (u.buffTurns <= 0) {
          u.buffPower = 0;
          u.buffSpeed = 0;
          u.buffDef = 0;
        }
      }
      if (u.slowTurns > 0) u.slowTurns -= 1;
    }

    state.selectedActionId = "move";
    state.selectedSpellId = null;
    state.hoverPath = [];
    state.preview = null;
    state.reachable = M.computeReachableTiles(state, u);

    if (JT.render && typeof JT.render.focusTile === "function") {
      JT.render.focusTile(state, u.gx, u.gy, !state.camInitialized);
      state.camInitialized = true;
    }

    if (u.faction === "ally") {
      state.phase = "player_input";
    } else {
      state.phase = "enemy_think";
      state.aiTimer = 0.35;
    }
  }

  // IA Ennemie tactique (évalue couverture, flanquement, portée des 3 pouvoirs + attaque)
  function stepEnemyAI(state, dt, env) {
    if (state.phase !== "enemy_think" || state.moveAnim) return;
    state.aiTimer -= dt;
    if (state.aiTimer > 0) return;

    const unit = getActiveUnit(state);
    if (!unit || unit.faction !== "enemy") {
      advanceTurn(state, env);
      return;
    }

    const allies = state.units.filter((u) => u.alive && u.faction === "ally");
    if (allies.length === 0) {
      checkBattleEnd(state, env);
      return;
    }

    // 1. Chercher la meilleure attaque/pouvoir disponible depuis la position actuelle
    const actionsToCheck = ["basic", ...(unit.abilities || []).map((a) => a.id)];
    let bestPlay = null;

    for (const actId of actionsToCheck) {
      const act = findActionDef(unit, actId);
      if (!act || (unit.cooldowns[act.id] || 0) > 0 || unit.ap < act.apCost) continue;
      if (act.targetMode === "self") {
        const p = previewAction(state, unit, act.id, unit.gx, unit.gy);
        if (p.valid && (p.affectedUnits.length > 0 || (act.buffPower > 0 && unit.ap >= 1))) {
          const score = p.affectedUnits.length * 45 + (act.buffPower > 0 ? 20 : 0);
          if (!bestPlay || score > bestPlay.score) {
            bestPlay = { score, actId: act.id, tx: unit.gx, ty: unit.gy };
          }
        }
        continue;
      }
      if (act.targetMode === "ally") {
        // Soigner un allié ennemi blessé
        for (const mate of state.units) {
          if (!mate.alive || mate.faction !== "enemy") continue;
          const injury = (mate.initialCount * mate.unitHp) - getTotalHp(mate);
          if (injury < 12 && act.healAmount > 0) continue;
          const p = previewAction(state, unit, act.id, mate.gx, mate.gy);
          if (p.valid) {
            const score = 25 + injury * 0.4;
            if (!bestPlay || score > bestPlay.score) {
              bestPlay = { score, actId: act.id, tx: mate.gx, ty: mate.gy };
            }
          }
        }
        continue;
      }
      for (const al of allies) {
        const p = previewAction(state, unit, act.id, al.gx, al.gy);
        if (!p.valid) continue;
        const avgDmg = (p.minDmg + p.maxDmg) * 0.5 * (p.hitChance / 100);
        const bonus = (p.flanked ? 20 : 0) + (p.typeMult > 1.1 ? 18 : 0) + (p.affectedUnits.length - 1) * 28 - (p.willRetaliate ? 10 : 0);
        const score = avgDmg + bonus + (p.estKillsMax * 35);
        if (!bestPlay || score > bestPlay.score) {
          bestPlay = { score, actId: act.id, tx: al.gx, ty: al.gy };
        }
      }
    }

    // Si on a une bonne action immédiate (ou s'il ne reste qu'1 PA), on l'exécute
    if (bestPlay && (bestPlay.score >= 28 || unit.ap === 1)) {
      executeAbility(state, unit, bestPlay.actId, bestPlay.tx, bestPlay.ty, env);
      return;
    }

    // 2. Sinon se déplacer vers l'allié le plus proche en cherchant du couvert (1 PA ou 2 PA)
    if (unit.ap >= 1 && state.reachable.size > 0) {
      let bestTile = null;
      let bestScore = -Infinity;

      for (const cell of state.reachable.values()) {
        // Préférer garder 1 PA si on arrive déjà à portée de tir
        let nearestDist = Infinity;
        for (const al of allies) {
          const d = M.chebyshevDist(cell.gx, cell.gy, al.gx, al.gy);
          if (d < nearestDist) nearestDist = d;
        }
        const cov = M.computeTileCover(state.map, cell.gx, cell.gy);
        const maxCov = Math.max(cov.n, cov.s, cov.e, cov.w);
        const tile = M.getTile(state.map, cell.gx, cell.gy);
        const elev = tile ? tile.elevation * 14 : 0;
        const poiBonus = tile && tile.poiId ? 24 : 0;
        const desiredDist = unit.basicRange > 1 ? 4 : 1;
        const distPenalty = Math.abs(nearestDist - desiredDist) * 16;
        const canAttackAfter = (unit.ap - cell.apCost) >= 1 && nearestDist <= Math.max(unit.basicRange, 4);
        const sc = maxCov * 14 + elev + poiBonus + (canAttackAfter ? 34 : 0) - distPenalty - (tile && tile.type === "hazard" ? 30 : 0);
        if (sc > bestScore) {
          bestScore = sc;
          bestTile = cell;
        }
      }

      if (bestTile) {
        const path = M.reconstructPath(state.reachable, unit.gx, unit.gy, bestTile.gx, bestTile.gy);
        if (path.length > 0) {
          executeMove(state, unit, path, env);
          return;
        }
      }
    }

    // 3. Si encore 1 PA sans cible, passer en Vigilance ou Défense
    if (unit.ap >= 1 && unit.basicRange > 1) {
      executeOverwatch(state, unit, env);
    } else {
      executeDefend(state, unit, env);
    }
  }

  function checkBattleEnd(state, env) {
    const allyAlive = state.units.some((u) => u.alive && u.faction === "ally");
    const enemyAlive = state.units.some((u) => u.alive && u.faction === "enemy");

    if (!enemyAlive) {
      state.phase = "victory";
      state.battlesWon += 1;
      const goldGain = 140 + state.battleIndex * 45;
      const crystalGain = 2 + Math.floor(state.battleIndex / 2);
      const xpGain = 70 + state.battleIndex * 25;
      state.gold += goldGain;
      state.crystals += crystalGain;
      state.hero.xp += xpGain;
      while (state.hero.xp >= state.hero.nextXp) {
        state.hero.xp -= state.hero.nextXp;
        state.hero.level += 1;
        state.hero.nextXp = Math.round(state.hero.nextXp * 1.35);
        state.hero.attackBonus += 1;
        state.hero.defenseBonus += 1;
        state.hero.spellPower += 1;
        state.hero.maxMana += 6;
        state.hero.mana = state.hero.maxMana;
      }

      // Synchroniser les pertes / survivants (minimum 1 survivant par slot existant pour éviter frustration)
      for (const r of state.roster) {
        const u = state.units.find((x) => x.rosterId === r.uid);
        if (u) r.count = Math.max(1, u.count);
      }

      D.playSound("victory");
      if (env && typeof env.grantMissionReward === "function") {
        try { env.grantMissionReward(2, { immediate: true }); } catch (_e) {}
      }
      if (env && typeof env.showToast === "function") {
        env.showToast(`🏆 Victoire tactique ! +${goldGain} Or, +${crystalGain} Cristaux`, { duration: 3600 });
      }
      state.lastRewards = { goldGain, crystalGain, xpGain };
      state.modalOpen = "victory";
      return true;
    }

    if (!allyAlive) {
      state.phase = "defeat";
      state.modalOpen = "defeat";
      return true;
    }
    return false;
  }

  // Citadelle : Recrutement, renforts et améliorations du Héros Alien
  function recruitOrReinforce(state, speciesId) {
    const spec = D.TACTICAL_SPECS[speciesId];
    if (!spec) return { ok: false, msg: "Espèce inconnue" };
    if (state.gold < spec.goldCost || state.crystals < spec.crystalCost) {
      return { ok: false, msg: "Ressources insuffisantes" };
    }
    const existing = state.roster.find((r) => r.speciesId === speciesId);
    if (existing) {
      state.gold -= spec.goldCost;
      state.crystals -= spec.crystalCost;
      existing.count += 1;
      D.playSound("buff");
      return { ok: true, msg: `+1 ${spec.name} rejoint l'escadron (×${existing.count})` };
    }
    if (state.roster.length >= 6) {
      return { ok: false, msg: "Armée complète (6 escadrons max)" };
    }
    state.gold -= spec.goldCost;
    state.crystals -= spec.crystalCost;
    state.roster.push({
      uid: `r_${state.nextRosterSeq++}`,
      speciesId: spec.id,
      count: spec.baseStack,
    });
    D.playSound("buff");
    return { ok: true, msg: `Nouvel escadron : ${spec.name} (×${spec.baseStack})` };
  }

  function dismissStack(state, rosterUid) {
    if (state.roster.length <= 1) return false;
    state.roster = state.roster.filter((r) => r.uid !== rosterUid);
    D.playSound("click");
    return true;
  }

  function upgradeHeroStat(state, statKey) {
    const costGold = 90;
    if (state.gold < costGold) return false;
    state.gold -= costGold;
    if (statKey === "attack") state.hero.attackBonus += 1;
    else if (statKey === "defense") state.hero.defenseBonus += 1;
    else if (statKey === "spell") state.hero.spellPower += 1;
    else if (statKey === "knowledge") {
      state.hero.knowledge += 1;
      state.hero.maxMana += 6;
      state.hero.mana = state.hero.maxMana;
    } else if (statKey === "morale") {
      state.hero.morale += 1;
      state.hero.luck += 1;
    }
    D.playSound("buff");
    return true;
  }

  function updateVfx(state, dt) {
    if (!state || !state.vfx) return;
    for (let i = state.vfx.projectiles.length - 1; i >= 0; i--) {
      const p = state.vfx.projectiles[i];
      p.t += dt / p.dur;
      if (p.t >= 1) state.vfx.projectiles.splice(i, 1);
    }
    for (let i = state.vfx.beams.length - 1; i >= 0; i--) {
      state.vfx.beams[i].life -= dt;
      if (state.vfx.beams[i].life <= 0) state.vfx.beams.splice(i, 1);
    }
    for (let i = state.vfx.waves.length - 1; i >= 0; i--) {
      state.vfx.waves[i].life -= dt;
      if (state.vfx.waves[i].life <= 0) state.vfx.waves.splice(i, 1);
    }
    if (Array.isArray(state.vfx.attackFx)) {
      for (let i = state.vfx.attackFx.length - 1; i >= 0; i--) {
        state.vfx.attackFx[i].life -= dt;
        if (state.vfx.attackFx[i].life <= 0) state.vfx.attackFx.splice(i, 1);
      }
    }
    for (let i = state.vfx.popups.length - 1; i >= 0; i--) {
      const pop = state.vfx.popups[i];
      pop.life -= dt;
      pop.y -= dt * 26;
      if (pop.life <= 0) state.vfx.popups.splice(i, 1);
    }
    for (const u of state.units) {
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 3.5);
      if (u.animTimer > 0) u.animTimer = Math.max(0, u.animTimer - dt);
      u.walkPhase = (u.walkPhase || 0) + dt * 2.5;
    }
  }

  JT.combat = {
    getTotalHp,
    getActiveUnit,
    getBasicAttackAction,
    findActionDef,
    previewAction,
    executeMove,
    stepMoveAnimation,
    executeAbility,
    castHeroSpell,
    executeOverwatch,
    executeDefend,
    executeWait,
    endUnitTurn,
    initRound,
    advanceTurn,
    stepEnemyAI,
    recruitOrReinforce,
    dismissStack,
    upgradeHeroStat,
    updateVfx,
    addLog,
  };
})();
