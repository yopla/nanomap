// IA des 20 êtres du folklore : creusement Dungeon Keeper, transport & conversion Settlers, besoins & invocation
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});

  function getActorSpec(beingId) {
    if (window.DonjonFolkloreActors && typeof window.DonjonFolkloreActors.getById === "function") {
      return window.DonjonFolkloreActors.getById(beingId);
    }
    return null;
  }

  function createCreatureInstance(state, spec, wx, wy) {
    const uid = `cr_${state.nextCreatureSeq++}`;
    return {
      uid,
      beingId: spec.id,
      name: spec.name,
      icon: spec.icon,
      x: wx,
      y: wy,
      vx: 0,
      vy: 0,
      facing: 1,
      animPhase: Math.random() * 6,
      level: 1,
      xp: 0,
      hunger: 85 + Math.random() * 15,
      energy: 85 + Math.random() * 15,
      mood: 88,
      state: "idle", // "idle" | "move_dig" | "digging" | "move_work" | "working" | "move_need" | "resting"
      task: null,
      thinkTimer: 0.2 + Math.random() * 0.5,
      carryIcon: "",
      statusLabel: "En patrouille",
    };
  }

  function ensureInitialCreatures(state) {
    if (state.creatures.length > 0) return;
    const starterIds = ["df_etre_kobold", "df_etre_domovoi"];
    starterIds.forEach((bid, idx) => {
      const spec = getActorSpec(bid) || { id: bid, name: bid === "df_etre_kobold" ? "Kobold" : "Domovoï", icon: bid === "df_etre_kobold" ? "⛏️" : "🏠" };
      state.creatures.push(createCreatureInstance(state, spec, (idx === 0 ? -42 : 42), 84));
      state.unlockedBeings.add(bid);
    });
  }

  function findRoomTile(state, roomId) {
    const matches = [];
    for (const tile of state.grid) {
      if (tile && tile.room === roomId) matches.push(tile);
    }
    if (matches.length === 0) return null;
    return matches[Math.floor(Math.random() * matches.length)];
  }

  function findNextDigJob(state, cr) {
    if (!state.digQueue || state.digQueue.length === 0) return null;
    let best = null;
    let bestDist = Infinity;
    for (let i = state.digQueue.length - 1; i >= 0; i--) {
      const key = state.digQueue[i];
      const parts = key.split(",");
      const gx = Number(parts[0]);
      const gy = Number(parts[1]);
      const tile = DF.grid.getTile(state, gx, gy);
      if (!tile || !tile.markedDig || !DF.grid.isDiggableTile(tile)) {
        state.digQueue.splice(i, 1);
        continue;
      }
      const openNeighbor = DF.grid.findAdjacentOpenTile(state, gx, gy);
      if (!openNeighbor) continue;
      const nc = DF.grid.tileToWorldCenter(openNeighbor.gx, openNeighbor.gy);
      const d = Math.hypot(nc.x - cr.x, nc.y - cr.y);
      if (d < bestDist) {
        bestDist = d;
        best = { tile, openTile: openNeighbor, targetPos: nc };
      }
    }
    return best;
  }

  function canAffordRecipe(state, el) {
    if (!el || !Array.isArray(el.recipe) || el.recipe.length !== 2) return false;
    const [a, b] = el.recipe;
    if (a === b) return (state.stock[a] || 0) >= 2;
    return (state.stock[a] || 0) >= 1 && (state.stock[b] || 0) >= 1;
  }

  function findSettlersConversionJob(state, cr, spec) {
    if (!DF.data) return null;
    const craftables = DF.data.getCraftableElements();
    const preferredRoom = spec ? spec.homeRoom : "";
    const candidates = [];

    for (const el of craftables) {
      if (state.autoRecipes && state.autoRecipes[el.id] === false) continue;
      if (!el.room || (state.roomCounts[el.room] || 0) <= 0) continue;
      if (!canAffordRecipe(state, el)) continue;
      const rTile = findRoomTile(state, el.room);
      if (!rTile) continue;
      const weight = (el.room === preferredRoom ? 4 : 1) + ((state.stock[el.id] || 0) < 2 ? 2 : 0);
      candidates.push({ el, rTile, weight });
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.weight - a.weight);
    const pool = candidates.slice(0, Math.min(3, candidates.length));
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    // Réserve les 2 ingrédients (Settlers hauling)
    const [a, b] = chosen.el.recipe;
    state.stock[a] = Math.max(0, (state.stock[a] || 0) - 1);
    state.stock[b] = Math.max(0, (state.stock[b] || 0) - 1);
    const ingA = DF.data.getElementById(a);
    const tc = DF.grid.tileToWorldCenter(chosen.rTile.gx, chosen.rTile.gy);
    const workPower = (spec && spec.workPower ? spec.workPower : 1) * (1 + (cr.level - 1) * 0.15);
    return {
      kind: "convert",
      el: chosen.el,
      roomId: chosen.el.room,
      tx: tc.x + (Math.random() - 0.5) * 14,
      ty: tc.y + (Math.random() - 0.5) * 14,
      progress: 0,
      duration: Math.max(1.2, chosen.el.workTime / workPower),
      carryIcon: ingA ? ingA.icon : "📦",
    };
  }

  function refundReservedRecipe(state, task) {
    if (!task || task.kind !== "convert" || !task.el || !Array.isArray(task.el.recipe)) return;
    for (const ingId of task.el.recipe) {
      state.stock[ingId] = (state.stock[ingId] || 0) + 1;
    }
  }

  function summonBeing(state, beingId, env, silent = false) {
    const spec = getActorSpec(beingId);
    if (!spec) return null;
    const cap = DF.grid.getPopCapacity(state);
    if (state.creatures.length >= cap) return null;

    const portalCenter = DF.grid.tileToWorldCenter(DF.grid.HALF_GRID, DF.grid.HALF_GRID + 6);
    const cr = createCreatureInstance(
      state,
      spec,
      portalCenter.x + (Math.random() - 0.5) * 24,
      portalCenter.y + (Math.random() - 0.5) * 24
    );
    state.creatures.push(cr);
    state.unlockedBeings.add(spec.id);
    DF.grid.spawnRubble(state, cr.x, cr.y, "#e879f9", 18);
    state.popups.push({
      x: cr.x,
      y: cr.y - 20,
      text: `🌀 ${spec.flag} ${spec.name} rejoint le donjon !`,
      color: "#f0abfc",
      life: 2.2,
      maxLife: 2.2,
    });
    if (!silent) {
      if (DF.data) DF.data.playSound("summon");
      if (env && typeof env.showToast === "function") {
        env.showToast(`🌀 ${spec.icon} ${spec.name} (${spec.origin}) invoqué au Portail !`, { duration: 3200 });
      }
    }
    return cr;
  }

  function pickSummonCandidate(state) {
    if (!window.DonjonFolkloreActors) return null;
    const presentIds = new Set(state.creatures.map((c) => c.beingId));
    const candidates = window.DonjonFolkloreActors.BEINGS.filter((b) => {
      if (presentIds.has(b.id)) return false;
      if (state.unlockedBeings.has(b.id)) return true;
      return (state.roomCounts[b.homeRoom] || 0) > 0;
    });
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function moveTowards(cr, tx, ty, speed, dt, state) {
    const dx = tx - cr.x;
    const dy = ty - cr.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 6) {
      cr.vx = 0;
      cr.vy = 0;
      return true;
    }
    const step = Math.min(dist, speed * dt);
    const nx = cr.x + (dx / dist) * step;
    const ny = cr.y + (dy / dist) * step;
    const prevX = cr.x;
    const prevY = cr.y;
    if (Math.abs(dx) > 1) cr.facing = dx >= 0 ? 1 : -1;

    const { gx, gy } = DF.grid.worldToTile(nx, ny);
    const t = DF.grid.getTile(state, gx, gy);
    if (DF.grid.isWalkableTile(t)) {
      cr.x = nx;
      cr.y = ny;
    } else {
      // Glissement sur X ou Y
      const txOnly = DF.grid.getTile(state, DF.grid.worldToTile(nx, prevY).gx, DF.grid.worldToTile(nx, prevY).gy);
      const tyOnly = DF.grid.getTile(state, DF.grid.worldToTile(prevX, ny).gx, DF.grid.worldToTile(prevX, ny).gy);
      if (DF.grid.isWalkableTile(txOnly)) {
        cr.x = nx;
      } else if (DF.grid.isWalkableTile(tyOnly)) {
        cr.y = ny;
      } else {
        // Téléportation douce vers le sanctuaire si bloqué loin
        cr.x = prevX;
        cr.y = prevY;
      }
    }
    cr.vx = (cr.x - prevX) / Math.max(0.001, dt);
    cr.vy = (cr.y - prevY) / Math.max(0.001, dt);
    return false;
  }

  function update(state, dt, env) {
    ensureInitialCreatures(state);

    // Croissance passive du Couvoir Fongique & intérêts du Trésor + morale
    state.passiveTimer += dt;
    if (state.passiveTimer >= 12.0) {
      state.passiveTimer -= 12.0;
      const couvoirTiles = state.roomCounts.couvoir || 0;
      if (couvoirTiles > 0) {
        const gain = Math.max(1, Math.floor((couvoirTiles + 1) / 2));
        state.stock.df_champignon = (state.stock.df_champignon || 0) + gain;
        state.discoveredIds.add("df_champignon");
      }
      const tresorTiles = state.roomCounts.tresor || 0;
      if (tresorTiles > 0) {
        const gGain = Math.min(24, tresorTiles * 2);
        state.gold += gGain;
        state.totalGoldEarned += gGain;
      }
    }

    // Invocation automatique via le Portail si capacité libre et être attiré par une pièce
    state.summonTimer -= dt;
    if (state.summonTimer <= 0) {
      state.summonTimer = 11.0;
      if (state.creatures.length < DF.grid.getPopCapacity(state)) {
        const nextSpec = pickSummonCandidate(state);
        if (nextSpec) summonBeing(state, nextSpec.id, env, false);
      }
    }

    // Mise à jour de chaque être
    let moodSum = 0;
    for (const cr of state.creatures) {
      const spec = getActorSpec(cr.beingId);
      const speed = (spec ? spec.speed : 115) * (1 + (cr.level - 1) * 0.08);
      cr.animPhase += dt * (cr.state === "working" || cr.state === "digging" ? 5.5 : 3.4);
      cr.hunger = Math.max(10, cr.hunger - dt * 0.45);
      cr.energy = Math.max(10, cr.energy - dt * 0.35);

      if (cr.state === "move_dig" && cr.task) {
        const job = cr.task;
        const tile = job.tile;
        if (!tile || !tile.markedDig || !DF.grid.isDiggableTile(tile)) {
          cr.state = "idle";
          cr.task = null;
          continue;
        }
        const arrived = moveTowards(cr, job.targetPos.x, job.targetPos.y, speed, dt, state);
        cr.statusLabel = "Marche vers filon";
        if (arrived) {
          cr.state = "digging";
          cr.statusLabel = "Creuse ⛏️";
        }
      } else if (cr.state === "digging" && cr.task) {
        const tile = cr.task.tile;
        if (!tile || !DF.grid.isDiggableTile(tile)) {
          cr.state = "idle";
          cr.task = null;
          continue;
        }
        const tc = DF.grid.tileToWorldCenter(tile.gx, tile.gy);
        cr.facing = tc.x >= cr.x ? 1 : -1;
        const digRate = 18 * (spec ? spec.digPower : 1.0) * (1 + (cr.level - 1) * 0.12);
        const res = DF.grid.damageTile(state, tile.gx, tile.gy, digRate * dt, env);
        if (res.dug) {
          cr.xp += 8;
          if (cr.xp >= cr.level * 40) {
            cr.level += 1;
            cr.xp = 0;
          }
          cr.state = "idle";
          cr.task = null;
          cr.thinkTimer = 0.15;
        }
      } else if (cr.state === "move_work" && cr.task) {
        cr.carryIcon = cr.task.carryIcon || "📦";
        const arrived = moveTowards(cr, cr.task.tx, cr.task.ty, speed, dt, state);
        cr.statusLabel = `Transporte vers ${cr.task.roomId}`;
        if (arrived) {
          cr.state = "working";
          cr.carryIcon = "";
          cr.statusLabel = `Convertit ${cr.task.el.icon} ${cr.task.el.name}`;
        }
      } else if (cr.state === "working" && cr.task) {
        cr.task.progress += dt;
        if (cr.task.progress >= cr.task.duration) {
          const el = cr.task.el;
          state.stock[el.id] = (state.stock[el.id] || 0) + 1;
          state.discoveredIds.add(el.id);
          state.conversionCount += 1;
          if (state.roomStats[cr.task.roomId]) {
            state.roomStats[cr.task.roomId].conversions += 1;
          }
          const bonusGold = Math.max(2, Math.round(el.goldValue * 0.25));
          state.gold += bonusGold;
          state.totalGoldEarned += bonusGold;
          cr.xp += 12;
          if (cr.xp >= cr.level * 40) {
            cr.level += 1;
            cr.xp = 0;
          }
          state.popups.push({
            x: cr.x,
            y: cr.y - 24,
            text: `+1 ${el.icon} ${el.name} (+${bonusGold} 🪙)`,
            color: el.color || "#7cf5c4",
            life: 1.7,
            maxLife: 1.7,
          });
          if (DF.data) DF.data.playSound("convert");
          cr.state = "idle";
          cr.task = null;
          cr.thinkTimer = 0.4;
        }
      } else if (cr.state === "move_need" && cr.task) {
        const arrived = moveTowards(cr, cr.task.tx, cr.task.ty, speed, dt, state);
        cr.statusLabel = cr.task.label || "Pause";
        if (arrived) {
          cr.state = "resting";
          cr.task.progress = 0;
        }
      } else if (cr.state === "resting" && cr.task) {
        cr.task.progress += dt;
        if (cr.task.kind === "eat") cr.hunger = Math.min(100, cr.hunger + dt * 28);
        else cr.energy = Math.min(100, cr.energy + dt * 25);
        if (cr.task.progress >= 2.8) {
          cr.mood = Math.min(100, cr.mood + 10);
          cr.state = "idle";
          cr.task = null;
          cr.thinkTimer = 0.2;
        }
      } else {
        // État idle : patrouille douce + recherche d'activité
        cr.carryIcon = "";
        cr.thinkTimer -= dt;
        if (cr.task && cr.task.wx !== undefined) {
          const done = moveTowards(cr, cr.task.wx, cr.task.wy, speed * 0.65, dt, state);
          if (done) cr.task = null;
        }

        if (cr.thinkTimer <= 0) {
          cr.thinkTimer = 0.55 + Math.random() * 0.5;

          // 1. Besoin urgent (faim / fatigue) si pièce construite
          if (cr.hunger < 38 && ((state.roomCounts.taverne || 0) > 0 || (state.roomCounts.couvoir || 0) > 0)) {
            const rid = (state.roomCounts.taverne || 0) > 0 ? "taverne" : "couvoir";
            const rt = findRoomTile(state, rid);
            if (rt) {
              const tc = DF.grid.tileToWorldCenter(rt.gx, rt.gy);
              cr.state = "move_need";
              cr.task = { kind: "eat", tx: tc.x, ty: tc.y, label: "Se restaure 🍲", progress: 0 };
              continue;
            }
          }
          if (cr.energy < 35 && ((state.roomCounts.thermes || 0) > 0 || (state.roomCounts.antre || 0) > 0)) {
            const rid = (state.roomCounts.thermes || 0) > 0 ? "thermes" : "antre";
            const rt = findRoomTile(state, rid);
            if (rt) {
              const tc = DF.grid.tileToWorldCenter(rt.gx, rt.gy);
              cr.state = "move_need";
              cr.task = { kind: "rest", tx: tc.x, ty: tc.y, label: "Se repose 💤", progress: 0 };
              continue;
            }
          }

          // 2. Priorité mineurs/creusement Dungeon Keeper vs conversions Settlers
          const preferDig = spec && (spec.role === "digger" || spec.digPower >= 1.35);
          if (preferDig) {
            const digJob = findNextDigJob(state, cr);
            if (digJob) {
              cr.state = "move_dig";
              cr.task = digJob;
              continue;
            }
          }

          const workJob = findSettlersConversionJob(state, cr, spec);
          if (workJob) {
            cr.state = "move_work";
            cr.task = workJob;
            continue;
          }

          const digJob = findNextDigJob(state, cr);
          if (digJob) {
            cr.state = "move_dig";
            cr.task = digJob;
            continue;
          }

          // 3. Patrouille dans une pièce ou autour du sanctuaire
          const homeTile = spec && spec.homeRoom ? findRoomTile(state, spec.homeRoom) : null;
          if (homeTile && Math.random() < 0.7) {
            const hc = DF.grid.tileToWorldCenter(homeTile.gx, homeTile.gy);
            cr.task = { wx: hc.x + (Math.random() - 0.5) * 20, wy: hc.y + (Math.random() - 0.5) * 20 };
            cr.statusLabel = `Garde ${spec.homeRoom}`;
          } else {
            const rx = (Math.random() - 0.5) * 200;
            const ry = (Math.random() - 0.5) * 200;
            const t = DF.grid.getTile(state, DF.grid.worldToTile(rx, ry).gx, DF.grid.worldToTile(rx, ry).gy);
            if (DF.grid.isWalkableTile(t)) cr.task = { wx: rx, wy: ry };
            cr.statusLabel = "Patrouille dans le donjon";
          }
        }
      }

      const baseMood = 60 + (cr.hunger * 0.2) + (cr.energy * 0.2);
      cr.mood = Math.max(20, Math.min(100, baseMood));
      moodSum += cr.mood;
    }

    if (state.creatures.length > 0) {
      let roomBonus = 0;
      if (DF.data) {
        for (const [rid, cnt] of Object.entries(state.roomCounts || {})) {
          const rDef = DF.data.getRoomById(rid);
          if (rDef && cnt > 0) roomBonus += rDef.moraleBonus;
        }
      }
      state.morale = Math.min(100, Math.round(moodSum / state.creatures.length + Math.min(15, roomBonus * 0.4)));
    }
  }

  function drawCreature(ctx, cr, _timeSec, selected) {
    const spec = getActorSpec(cr.beingId);
    if (selected) {
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cr.x, cr.y + 8, 17, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (window.DonjonFolkloreActors && spec) {
      window.DonjonFolkloreActors.drawBeing(ctx, spec, cr.x, cr.y, cr.animPhase, cr.facing, 1.0, {
        digging: cr.state === "digging",
        carryIcon: cr.carryIcon,
      });
    } else {
      ctx.save();
      ctx.fillStyle = "#c084fc";
      ctx.beginPath();
      ctx.arc(cr.x, cr.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cr.icon || "👾", cr.x, cr.y);
      ctx.restore();
    }

    // Barre de progression au-dessus si conversion en cours
    if (cr.state === "working" && cr.task && cr.task.duration > 0) {
      const pct = Math.min(1, cr.task.progress / cr.task.duration);
      ctx.save();
      ctx.fillStyle = "rgba(10, 14, 24, 0.85)";
      ctx.fillRect(cr.x - 16, cr.y - 30, 32, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cr.x - 15, cr.y - 29, 30 * pct, 3);
      ctx.restore();
    }
  }

  function drawCreature25D(ctx, cr, projectPoint, eased, timeSec) {
    const spec = getActorSpec(cr.beingId);
    if (window.DonjonFolkloreActors && spec) {
      window.DonjonFolkloreActors.drawBeing25D(ctx, spec, cr.x, cr.y, projectPoint, eased, timeSec, {
        facing: cr.facing,
        digging: cr.state === "digging",
        carryIcon: cr.carryIcon,
      });
    }
  }

  DF.creatures = {
    ensureInitialCreatures,
    summonBeing,
    pickSummonCandidate,
    refundReservedRecipe,
    update,
    drawCreature,
    drawCreature25D,
    getActorSpec,
  };
})();
