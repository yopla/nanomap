// IA des mineurs de « La mine » : Robots Mineurs + Lutins/Nains du folklore robotisés + Tous les acteurs du jeu
// (config/biomes/donjon_folklore/donjon_folklore_creatures.js)
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});

  const DUMMY_FAR_ENV = {
    CHUNK_SIZE: 512,
    LANDING_CLEAR_RADIUS: 230,
    alien: { x: 1e7, y: 1e7, vx: 0, vy: 0, radius: 18 },
    applyAlienKnockback: () => {},
    isWalkable: () => true,
  };

  const requestedScripts = new Set();

  function getActorSpec(beingId) {
    if (window.DonjonFolkloreActors && typeof window.DonjonFolkloreActors.getById === "function") {
      return window.DonjonFolkloreActors.getById(beingId);
    }
    return null;
  }

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function resolveActorModule(actorDef, env) {
    if (!actorDef || !actorDef.script || !env || typeof env.getActorModule !== "function") return null;
    const modById = env.getActorModule(actorDef.id);
    if (modById) return modById;
    return env.getActorModule(actorDef.script);
  }

  function ensureActorScriptsRequested(actors, env) {
    if (!env || typeof env.ensureActorScriptLoaded !== "function") return;
    for (const act of actors) {
      if (!act || !act.script) continue;
      const key = String(act.script).trim();
      if (!key || requestedScripts.has(key)) continue;
      requestedScripts.add(key);
      try {
        Promise.resolve(env.ensureActorScriptLoaded(key)).catch(() => {});
      } catch (_e) {}
    }
  }

  function createGameActorVisualState(actorDef, x, y, env) {
    const mod = resolveActorModule(actorDef, env);
    if (!mod || typeof mod.create !== "function") return null;
    try {
      const opts = Object.assign({}, actorDef, {
        actorId: actorDef.id,
        speciesId: actorDef.id,
        scale: Math.min(0.88, Math.max(0.55, Number(actorDef.scale || 1) * 0.74)),
        hp: Math.max(20, Number(actorDef.hp || 50)),
        tintOverride: actorDef.tint || "",
      });
      const st = mod.create(x, y, Math.random, opts);
      if (st) st.state = "patrol";
      return st;
    } catch (_e) {
      return null;
    }
  }

  function createCreatureInstance(state, spec, wx, wy, extra) {
    const uid = `cr_${state.nextCreatureSeq++}`;
    const ext = extra || {};
    return {
      uid,
      kind: ext.kind || (window.DonjonFolkloreActors && window.DonjonFolkloreActors.getRobotById(spec.id) ? "robot" : "folklore_robot"),
      beingId: spec.id,
      actorId: ext.actorId || spec.id,
      name: spec.name || spec.id,
      icon: spec.icon || "🤖",
      origin: spec.origin || "Secteur Minier",
      flag: spec.flag || "🤖",
      roleLabel: spec.roleLabel || "Mineur",
      homeRoom: spec.homeRoom || "",
      speed: Number(spec.speed) || 124,
      digPower: Number(spec.digPower) || 1.2,
      workPower: Number(spec.workPower) || 1.2,
      tint: spec.tint || "#f59e0b",
      actorDef: ext.actorDef || null,
      actorState: ext.actorState || null,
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
      state: "idle",
      task: null,
      thinkTimer: 0.2 + Math.random() * 0.5,
      carryIcon: "",
      statusLabel: "En patrouille",
    };
  }

  function ensureInitialCreatures(state) {
    if (state.creatures.length > 0) return;
    const starters = [
      { id: "robot_foreuse", x: -44, y: 78, kind: "robot" },
      { id: "robot_cargo", x: 44, y: 78, kind: "robot" },
      { id: "df_etre_kobold", x: 0, y: 92, kind: "folklore_robot" },
    ];
    for (const s of starters) {
      const spec = getActorSpec(s.id) || { id: s.id, name: "Robot Mineur", icon: "🤖", speed: 125, digPower: 1.4, workPower: 1.2 };
      state.creatures.push(createCreatureInstance(state, spec, s.x, s.y, { kind: s.kind }));
      state.unlockedBeings.add(s.id);
    }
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
    const preferredRoom = (spec && spec.homeRoom) || cr.homeRoom || "";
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

    const [a, b] = chosen.el.recipe;
    state.stock[a] = Math.max(0, (state.stock[a] || 0) - 1);
    state.stock[b] = Math.max(0, (state.stock[b] || 0) - 1);
    const ingA = DF.data.getElementById(a);
    const tc = DF.grid.tileToWorldCenter(chosen.rTile.gx, chosen.rTile.gy);
    const mods = DF.grid.getKingdomModifiers(state);
    const wp = (spec && spec.workPower ? spec.workPower : cr.workPower || 1.1) * (1 + (cr.level - 1) * 0.15) * mods.workSpeedMult;
    return {
      kind: "convert",
      el: chosen.el,
      roomId: chosen.el.room,
      tx: tc.x + (Math.random() - 0.5) * 14,
      ty: tc.y + (Math.random() - 0.5) * 14,
      progress: 0,
      duration: Math.max(1.1, chosen.el.workTime / wp),
      carryIcon: ingA ? ingA.icon : "📦",
    };
  }

  function refundReservedRecipe(state, task) {
    if (!task || task.kind !== "convert" || !task.el || !Array.isArray(task.el.recipe)) return;
    for (const ingId of task.el.recipe) {
      state.stock[ingId] = (state.stock[ingId] || 0) + 1;
    }
  }

  function pickGameActorDef(state, env) {
    const allActors = env && typeof env.getAllActors === "function" ? env.getAllActors() : [];
    const external = allActors.filter((a) => a && a.id && !String(a.id).startsWith("df_etre_"));
    if (external.length === 0) return null;
    ensureActorScriptsRequested(external, env);
    if (!Array.isArray(state.actorShuffleBag) || state.actorShuffleBag.length === 0) {
      state.actorShuffleBag = shuffleArray(external.map((a) => a.id));
    }
    const nextId = state.actorShuffleBag.shift();
    return external.find((a) => a.id === nextId) || external[Math.floor(Math.random() * external.length)];
  }

  function summonNextCohortMember(state, env) {
    const cap = DF.grid.getPopCapacity(state);
    if (state.creatures.length >= cap) return null;
    const portalCenter = DF.grid.tileToWorldCenter(DF.grid.HALF_GRID, DF.grid.HALF_GRID + 6);
    const sx = portalCenter.x + (Math.random() - 0.5) * 26;
    const sy = portalCenter.y + (Math.random() - 0.5) * 26;

    const cycle = (state.summonCycleIdx || 0) % 3;
    state.summonCycleIdx = (state.summonCycleIdx || 0) + 1;

    // 1. Acteur issu de TOUT le jeu (accompagné de son propre robot/casque mineur)
    if (cycle === 0) {
      const actorDef = pickGameActorDef(state, env);
      if (actorDef) {
        const actorState = createGameActorVisualState(actorDef, sx, sy, env);
        const cr = createCreatureInstance(state, {
          id: actorDef.id,
          name: actorDef.name || actorDef.id,
          icon: actorDef.icon || "👾",
          origin: "Acteur du jeu",
          flag: actorDef.icon || "🌟",
          roleLabel: "Acteur Mineur",
          speed: Math.min(138, Math.max(95, Number(actorDef.speed || 105))),
          digPower: 1.25,
          workPower: 1.3,
          tint: actorDef.tint || "#38bdf8",
        }, sx, sy, {
          kind: "game_actor",
          actorId: actorDef.id,
          actorDef,
          actorState,
        });
        state.creatures.push(cr);
        DF.grid.spawnRubble(state, sx, sy, "#38bdf8", 14);
        state.popups.push({
          x: sx,
          y: sy - 20,
          text: `⚙️ ${cr.icon} ${cr.name} descend dans la mine !`,
          color: "#7dd3fc",
          life: 2.1,
          maxLife: 2.1,
        });
        if (DF.data) DF.data.playSound("summon");
        return cr;
      }
    }

    // 2. Robot mineur varié (6 modèles)
    if (cycle === 1 && window.DonjonFolkloreActors && Array.isArray(window.DonjonFolkloreActors.MINER_ROBOTS)) {
      const robots = window.DonjonFolkloreActors.MINER_ROBOTS;
      const spec = robots[Math.floor(Math.random() * robots.length)];
      if (spec) {
        const cr = createCreatureInstance(state, spec, sx, sy, { kind: "robot" });
        state.creatures.push(cr);
        DF.grid.spawnRubble(state, sx, sy, "#f59e0b", 14);
        state.popups.push({
          x: sx,
          y: sy - 20,
          text: `🤖 ${spec.name} déployé !`,
          color: "#fde047",
          life: 2.1,
          maxLife: 2.1,
        });
        if (DF.data) DF.data.playSound("summon");
        return cr;
      }
    }

    // 3. Nain/lutin du folklore international robotisé
    if (window.DonjonFolkloreActors && Array.isArray(window.DonjonFolkloreActors.BEINGS)) {
      const presentIds = new Set(state.creatures.map((c) => c.beingId));
      let candidates = window.DonjonFolkloreActors.BEINGS.filter((b) => !presentIds.has(b.id) && ((state.roomCounts[b.homeRoom] || 0) > 0 || state.unlockedBeings.has(b.id)));
      if (candidates.length === 0) {
        candidates = window.DonjonFolkloreActors.BEINGS.filter((b) => !presentIds.has(b.id));
      }
      if (candidates.length === 0) candidates = window.DonjonFolkloreActors.BEINGS;
      const spec = candidates[Math.floor(Math.random() * candidates.length)];
      if (spec) {
        const cr = createCreatureInstance(state, spec, sx, sy, { kind: "folklore_robot" });
        state.creatures.push(cr);
        state.unlockedBeings.add(spec.id);
        DF.grid.spawnRubble(state, sx, sy, "#f59e0b", 14);
        state.popups.push({
          x: sx,
          y: sy - 20,
          text: `⚙️ ${spec.flag} ${spec.name} rejoint l'équipe !`,
          color: "#fef08a",
          life: 2.1,
          maxLife: 2.1,
        });
        if (DF.data) DF.data.playSound("summon");
        return cr;
      }
    }
    return null;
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
      const txOnly = DF.grid.getTile(state, DF.grid.worldToTile(nx, prevY).gx, DF.grid.worldToTile(nx, prevY).gy);
      const tyOnly = DF.grid.getTile(state, DF.grid.worldToTile(prevX, ny).gx, DF.grid.worldToTile(prevX, ny).gy);
      if (DF.grid.isWalkableTile(txOnly)) {
        cr.x = nx;
      } else if (DF.grid.isWalkableTile(tyOnly)) {
        cr.y = ny;
      } else {
        cr.x = prevX;
        cr.y = prevY;
      }
    }
    cr.vx = (cr.x - prevX) / Math.max(0.001, dt);
    cr.vy = (cr.y - prevY) / Math.max(0.001, dt);
    return false;
  }

  function syncGameActorVisual(cr, dt, env) {
    if (cr.kind !== "game_actor") return;
    if (!cr.actorDef && env && typeof env.getAllActors === "function") {
      cr.actorDef = env.getAllActors().find((a) => a && a.id === cr.actorId) || null;
    }
    if (cr.actorDef && !cr.actorState) {
      cr.actorState = createGameActorVisualState(cr.actorDef, cr.x, cr.y, env);
    }
    if (cr.actorState && cr.actorDef) {
      cr.actorState.x = cr.x;
      cr.actorState.y = cr.y;
      cr.actorState.vx = cr.vx;
      cr.actorState.vy = cr.vy;
      if (Math.hypot(cr.vx, cr.vy) > 4) {
        cr.actorState.angle = Math.atan2(cr.vy, cr.vx);
      }
      const mod = resolveActorModule(cr.actorDef, env);
      if (mod && typeof mod.updateOne === "function") {
        try {
          mod.updateOne(cr.actorState, dt, DUMMY_FAR_ENV);
        } catch (_e) {}
      }
    }
  }

  function update(state, dt, env) {
    ensureInitialCreatures(state);
    const mods = DF.grid.getKingdomModifiers(state);

    // Croissance passive Serre & intérêts Chambre des Lingots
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
        const gGain = Math.min(28, Math.round(tresorTiles * 2 * mods.goldYieldMult));
        state.gold += gGain;
        state.totalGoldEarned += gGain;
      }
    }

    // Arrivée périodique de robots mineurs, lutins robotisés et acteurs du jeu via le Puits de Surface
    state.summonTimer -= dt;
    if (state.summonTimer <= 0) {
      state.summonTimer = mods.summonIntervalSec;
      if (state.creatures.length < DF.grid.getPopCapacity(state)) {
        summonNextCohortMember(state, env);
      }
    }

    let moodSum = 0;
    for (const cr of state.creatures) {
      const spec = getActorSpec(cr.beingId);
      const speed = ((spec ? spec.speed : cr.speed) || 120) * (1 + (cr.level - 1) * 0.08);
      cr.animPhase += dt * (cr.state === "working" || cr.state === "digging" ? 5.5 : 3.4);
      cr.hunger = Math.max(10, cr.hunger - dt * 0.42);
      cr.energy = Math.max(10, cr.energy - dt * 0.34);

      if (cr.state === "move_dig" && cr.task) {
        const job = cr.task;
        const tile = job.tile;
        if (!tile || !tile.markedDig || !DF.grid.isDiggableTile(tile)) {
          cr.state = "idle";
          cr.task = null;
        } else {
          const arrived = moveTowards(cr, job.targetPos.x, job.targetPos.y, speed, dt, state);
          cr.statusLabel = "Marche vers filon";
          if (arrived) {
            cr.state = "digging";
            cr.statusLabel = "Forage ⛏️";
          }
        }
      } else if (cr.state === "digging" && cr.task) {
        const tile = cr.task.tile;
        if (!tile || !DF.grid.isDiggableTile(tile)) {
          cr.state = "idle";
          cr.task = null;
        } else {
          const tc = DF.grid.tileToWorldCenter(tile.gx, tile.gy);
          cr.facing = tc.x >= cr.x ? 1 : -1;
          const digRate = 19 * ((spec ? spec.digPower : cr.digPower) || 1.2) * (1 + (cr.level - 1) * 0.12) * mods.digSpeedMult;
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
        }
      } else if (cr.state === "move_work" && cr.task) {
        cr.carryIcon = cr.task.carryIcon || "📦";
        const arrived = moveTowards(cr, cr.task.tx, cr.task.ty, speed, dt, state);
        cr.statusLabel = `Transporte vers ${cr.task.roomId}`;
        if (arrived) {
          cr.state = "working";
          cr.carryIcon = "";
          cr.statusLabel = `Produit ${cr.task.el.icon} ${cr.task.el.name}`;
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
          const bonusGold = Math.max(2, Math.round(el.goldValue * 0.25 * mods.goldYieldMult));
          state.gold += bonusGold;
          state.totalGoldEarned += bonusGold;

          // Influence légère sur le royaume extérieur lors d'une production réussie
          const roomDef = DF.data ? DF.data.getRoomById(cr.task.roomId) : null;
          if (roomDef && roomDef.kingdomImpact) {
            DF.grid.applyMineKingdomNudge(state, {
              peuple: (roomDef.kingdomImpact.peuple || 0) * 0.45,
              tresor: (roomDef.kingdomImpact.tresor || 0) * 0.45,
              armee: (roomDef.kingdomImpact.armee || 0) * 0.45,
              savoir: (roomDef.kingdomImpact.savoir || 0) * 0.45,
            });
          }

          cr.xp += 12;
          if (cr.xp >= cr.level * 40) {
            cr.level += 1;
            cr.xp = 0;
          }
          state.popups.push({
            x: cr.x,
            y: cr.y - 24,
            text: `+1 ${el.icon} (+${bonusGold} 🪙)`,
            color: el.color || "#7cf5c4",
            life: 1.6,
            maxLife: 1.6,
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
        if (cr.task.progress >= 2.6) {
          cr.mood = Math.min(100, cr.mood + 10);
          cr.state = "idle";
          cr.task = null;
          cr.thinkTimer = 0.2;
        }
      } else {
        cr.carryIcon = "";
        cr.thinkTimer -= dt;
        if (cr.task && cr.task.wx !== undefined) {
          const done = moveTowards(cr, cr.task.wx, cr.task.wy, speed * 0.65, dt, state);
          if (done) cr.task = null;
        }

        if (cr.thinkTimer <= 0) {
          cr.thinkTimer = 0.5 + Math.random() * 0.5;

          if (cr.hunger < 38 && ((state.roomCounts.taverne || 0) > 0 || (state.roomCounts.couvoir || 0) > 0)) {
            const rid = (state.roomCounts.taverne || 0) > 0 ? "taverne" : "couvoir";
            const rt = findRoomTile(state, rid);
            if (rt) {
              const tc = DF.grid.tileToWorldCenter(rt.gx, rt.gy);
              cr.state = "move_need";
              cr.task = { kind: "eat", tx: tc.x, ty: tc.y, label: "Ravitaillement 🍲", progress: 0 };
            }
          } else if (cr.energy < 35 && ((state.roomCounts.thermes || 0) > 0 || (state.roomCounts.antre || 0) > 0)) {
            const rid = (state.roomCounts.thermes || 0) > 0 ? "thermes" : "antre";
            const rt = findRoomTile(state, rid);
            if (rt) {
              const tc = DF.grid.tileToWorldCenter(rt.gx, rt.gy);
              cr.state = "move_need";
              cr.task = { kind: "rest", tx: tc.x, ty: tc.y, label: "Recharge 🔋", progress: 0 };
            }
          } else {
            const preferDig = (spec && (spec.role === "digger" || spec.digPower >= 1.35)) || cr.kind === "robot";
            let assigned = false;
            if (preferDig) {
              const digJob = findNextDigJob(state, cr);
              if (digJob) {
                cr.state = "move_dig";
                cr.task = digJob;
                assigned = true;
              }
            }
            if (!assigned) {
              const workJob = findSettlersConversionJob(state, cr, spec);
              if (workJob) {
                cr.state = "move_work";
                cr.task = workJob;
                assigned = true;
              }
            }
            if (!assigned) {
              const digJob = findNextDigJob(state, cr);
              if (digJob) {
                cr.state = "move_dig";
                cr.task = digJob;
                assigned = true;
              }
            }
            if (!assigned) {
              const homeRoom = (spec && spec.homeRoom) || cr.homeRoom;
              const homeTile = homeRoom ? findRoomTile(state, homeRoom) : null;
              if (homeTile && Math.random() < 0.7) {
                const hc = DF.grid.tileToWorldCenter(homeTile.gx, homeTile.gy);
                cr.task = { wx: hc.x + (Math.random() - 0.5) * 20, wy: hc.y + (Math.random() - 0.5) * 20 };
                cr.statusLabel = "Veille en secteur";
              } else {
                const rx = (Math.random() - 0.5) * 220;
                const ry = (Math.random() - 0.5) * 220;
                const t = DF.grid.getTile(state, DF.grid.worldToTile(rx, ry).gx, DF.grid.worldToTile(rx, ry).gy);
                if (DF.grid.isWalkableTile(t)) cr.task = { wx: rx, wy: ry };
                cr.statusLabel = "Patrouille dans la mine";
              }
            }
          }
        }
      }

      syncGameActorVisual(cr, dt, env);
      const baseMood = 60 + cr.hunger * 0.2 + cr.energy * 0.2;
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
      state.morale = Math.max(20, Math.min(100, Math.round(moodSum / state.creatures.length + Math.min(15, roomBonus * 0.4) + mods.moraleOffset)));
    }
  }

  function drawMinerHelmetBadge(ctx, x, y, digging, animPhase) {
    ctx.save();
    ctx.translate(x, y - 15);
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(3.5, -2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (digging) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.lineTo(15, 12 + Math.sin(animPhase * 12) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCreature(ctx, cr, timeSec, selected, env) {
    if (selected) {
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cr.x, cr.y + 8, 17, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (cr.kind === "game_actor") {
      let drew = false;
      const mod = cr.actorDef ? resolveActorModule(cr.actorDef, env) : null;
      if (mod && cr.actorState && typeof mod.drawOne === "function") {
        try {
          mod.drawOne(ctx, cr.actorState, timeSec, DUMMY_FAR_ENV);
          drew = true;
        } catch (_e) {
          drew = false;
        }
      }
      if (!drew) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.strokeStyle = cr.tint || "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cr.icon || "👾", cr.x, cr.y);
        ctx.restore();
      }
      drawMinerHelmetBadge(ctx, cr.x, cr.y, cr.state === "digging", cr.animPhase);
      if (cr.carryIcon) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cr.x, cr.y - 30, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cr.carryIcon, cr.x, cr.y - 29.5);
        ctx.restore();
      }
    } else {
      const spec = getActorSpec(cr.beingId);
      if (window.DonjonFolkloreActors && spec) {
        window.DonjonFolkloreActors.drawBeing(ctx, spec, cr.x, cr.y, cr.animPhase, cr.facing, 1.0, {
          digging: cr.state === "digging",
          carryIcon: cr.carryIcon,
        });
      }
    }

    if (cr.state === "working" && cr.task && cr.task.duration > 0) {
      const pct = Math.min(1, cr.task.progress / cr.task.duration);
      ctx.save();
      ctx.fillStyle = "rgba(10, 14, 24, 0.85)";
      ctx.fillRect(cr.x - 16, cr.y - 32, 32, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cr.x - 15, cr.y - 31, 30 * pct, 3);
      ctx.restore();
    }
  }

  function drawCreature25D(ctx, cr, projectPoint, eased, timeSec, env) {
    if (cr.kind === "game_actor") {
      const mod = cr.actorDef ? resolveActorModule(cr.actorDef, env) : null;
      if (mod && cr.actorState && typeof mod.draw25D === "function") {
        try {
          mod.draw25D(ctx, cr.actorState, projectPoint, eased, timeSec, DUMMY_FAR_ENV);
          return;
        } catch (_e) {}
      }
      const pt = projectPoint(cr.x, cr.y, 8);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.scale(pt.scale || 1, pt.scale || 1);
      ctx.translate(-cr.x, -cr.y);
      drawCreature(ctx, cr, timeSec, false, env);
      ctx.restore();
      return;
    }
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
    summonNextCohortMember,
    refundReservedRecipe,
    update,
    drawCreature,
    drawCreature25D,
    getActorSpec,
  };
})();
