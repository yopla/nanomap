// Simulation des visiteurs du parc issus de TOUS les acteurs du menu Acteurs (config/biomes/astropark/astropark_visitors.js)
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});

  const DUMMY_FAR_ENV = {
    CHUNK_SIZE: 512,
    LANDING_CLEAR_RADIUS: 230,
    alien: { x: 1e7, y: 1e7, vx: 0, vy: 0, radius: 18 },
    applyAlienKnockback: () => {},
    isWalkable: () => true,
  };

  let requestedScripts = new Set();
  let visitorSeq = 1;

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

  function pickNextActorFromBag(state, actors) {
    if (!Array.isArray(actors) || actors.length === 0) {
      return { id: "visiteur_alien", name: "Touriste Astral", icon: "👽", tint: "#4ade80", scale: 1, speed: 95, script: "" };
    }
    if (!Array.isArray(state.actorShuffleBag) || state.actorShuffleBag.length === 0) {
      state.actorShuffleBag = shuffleArray(actors.map((a) => a.id));
    }
    const nextId = state.actorShuffleBag.shift();
    return actors.find((a) => a.id === nextId) || actors[Math.floor(Math.random() * actors.length)];
  }

  function resolveActorModule(actorDef, env) {
    if (!actorDef || !actorDef.script || !env || typeof env.getActorModule !== "function") return null;
    const modById = env.getActorModule(actorDef.id);
    if (modById) return modById;
    return env.getActorModule(actorDef.script);
  }

  function createActorVisualState(actorDef, x, y, env) {
    const mod = resolveActorModule(actorDef, env);
    if (!mod || typeof mod.create !== "function") return null;
    try {
      const opts = Object.assign({}, actorDef, {
        actorId: actorDef.id,
        speciesId: actorDef.id,
        scale: Math.min(0.95, Math.max(0.55, Number(actorDef.scale || 1) * 0.78)),
        hp: Math.max(20, Number(actorDef.hp || 50)),
        tintOverride: actorDef.tint || "",
      });
      const st = mod.create(x, y, Math.random, opts);
      if (st) {
        st.state = "patrol";
        st._scriptKey = String(actorDef.script || "").replace(/\.js$/i, "");
      }
      return st;
    } catch (_err) {
      return null;
    }
  }

  function spawnVisitor(state, env) {
    const actors = env && typeof env.getAllActors === "function" ? env.getAllActors() : [];
    ensureActorScriptsRequested(actors, env);
    const actorDef = pickNextActorFromBag(state, actors);
    if (actorDef && actorDef.id) {
      state.visitedActorIds.add(actorDef.id);
    }

    const portalX = (Math.random() - 0.5) * 80;
    const portalY = 205 + (Math.random() - 0.5) * 18;
    const needs = {
      fun: 35 + Math.random() * 45,
      food: 40 + Math.random() * 45,
      health: 55 + Math.random() * 40,
      rest: 45 + Math.random() * 45,
      wonder: 30 + Math.random() * 40,
    };

    const visitor = {
      uid: `vis_${visitorSeq++}`,
      actorId: actorDef.id || "visiteur",
      name: actorDef.name || actorDef.id || "Visiteur",
      icon: actorDef.icon || "👾",
      tint: actorDef.tint || "#73fad1",
      visualId: actorDef.visualId || "",
      animationId: actorDef.animationId || "",
      script: actorDef.script || "",
      actorDef,
      actorState: createActorVisualState(actorDef, portalX, portalY, env),
      x: portalX,
      y: portalY,
      vx: 0,
      vy: 0,
      angle: Math.PI * 0.5,
      speed: Math.min(125, Math.max(68, Number(actorDef.speed || 90) * 0.85)),
      radius: 17,
      phase: Math.random() * Math.PI * 2,
      happiness: 74 + Math.random() * 14,
      money: 80 + Math.floor(Math.random() * 160),
      needs,
      state: "roaming", // roaming | heading | using | leaving
      targetPlacementId: null,
      wanderX: (Math.random() - 0.5) * 420,
      wanderY: 260 + Math.random() * 240,
      useTimer: 0,
      thinkTimer: 0.4 + Math.random() * 1.4,
      visitsLeft: 3 + Math.floor(Math.random() * 4),
      thought: { emoji: "🎡", text: "Nouveau dans le parc !", timer: 2.2 },
    };

    state.visitors.push(visitor);
    return visitor;
  }

  function getLowestNeed(needs) {
    const keys = ["fun", "food", "health", "rest", "wonder"];
    let bestKey = "fun";
    let bestVal = Infinity;
    for (const k of keys) {
      if (needs[k] < bestVal) {
        bestVal = needs[k];
        bestKey = k;
      }
    }
    return bestKey;
  }

  function chooseTargetStructure(visitor, state) {
    if (!state.placements.length) return null;
    const needKey = getLowestNeed(visitor.needs);
    const matching = [];
    for (const p of state.placements) {
      const def = A.tech ? A.tech.getStructureById(p.structId) : null;
      if (!def) continue;
      const queueOk = (p.activeVisitors || 0) < (def.capacity || 5);
      if (!queueOk) continue;
      let score = def.appeal * 20;
      if (def.need === needKey) score += 45;
      else if (def.need === "wonder") score += 20;
      const dist = Math.hypot(p.x - visitor.x, p.y - visitor.y);
      score -= dist * 0.025;
      matching.push({ p, def, score });
    }
    if (!matching.length) {
      const anyP = state.placements[Math.floor(Math.random() * state.placements.length)];
      return anyP || null;
    }
    matching.sort((a, b) => b.score - a.score);
    const topPool = matching.slice(0, Math.min(3, matching.length));
    return topPool[Math.floor(Math.random() * topPool.length)].p;
  }

  function syncActorVisualMotion(v, dx, dy, dt, timeSec, env) {
    if (!v.actorState && v.script) {
      v.actorState = createActorVisualState(v.actorDef, v.x, v.y, env);
    }
    const st = v.actorState;
    if (!st) return;

    const prevX = st.x;
    const prevY = st.y;
    const ddx = v.x - prevX;
    const ddy = v.y - prevY;
    st.x = v.x;
    st.y = v.y;
    st.vx = v.vx;
    st.vy = v.vy;
    st.angle = v.angle;
    st.facing = v.angle;
    st.state = "patrol";
    if (st.hp !== undefined && st.maxHp !== undefined) st.hp = st.maxHp;
    if (st.cloakAlpha !== undefined) st.cloakAlpha = 0.85;
    if (st.walkPhase !== undefined) st.walkPhase += dt * 5.2;
    if (st.animPhase !== undefined) st.animPhase += dt * 5.5;
    if (st.phase !== undefined) st.phase += dt * 2.4;

    // Poulpe Marcheur : faire suivre doucement les 6 pieds IK sans glissement brusque
    if (Array.isArray(st.legs)) {
      const stride = st.strideR || 22;
      for (let i = 0; i < st.legs.length; i++) {
        const leg = st.legs[i];
        const restA = leg.restAngle + v.angle * 0.25;
        const targetX = v.x + Math.cos(restA) * stride;
        const targetY = v.y + Math.sin(restA) * stride * 0.82;
        leg.footX += (targetX - leg.footX) * Math.min(1, dt * 8);
        leg.footY += (targetY - leg.footY) * Math.min(1, dt * 8);
        leg.liftZ = Math.max(0, Math.sin(timeSec * 8 + i * 1.1) * 4.5);
      }
    }

    // Plante Tentacule : translater les segments et mèches puis animer l'ondulation sans jamais tirer
    if (Array.isArray(st.posx) && Array.isArray(st.posy)) {
      for (let i = 0; i < st.posx.length; i++) {
        st.posx[i] += ddx;
        st.posy[i] += ddy;
        st.rx[i] += ddx;
        st.ry[i] += ddy;
        st.lx[i] += ddx;
        st.ly[i] += ddy;
        st.rmx[i] += ddx;
        st.rmy[i] += ddy;
        st.lmx[i] += ddx;
        st.lmy[i] += ddy;
      }
      if (Array.isArray(st.hairStrands)) {
        for (const strand of st.hairStrands) {
          for (const seg of strand.segs) {
            seg.x += ddx;
            seg.y += ddy;
            seg.prevX += ddx;
            seg.prevY += ddy;
          }
        }
      }
      const mod = resolveActorModule(v.actorDef, env);
      if (mod && typeof mod.updateOne === "function") {
        try {
          st.spitState = "idle";
          mod.updateOne(st, dt, timeSec, DUMMY_FAR_ENV, v.actorDef);
        } catch (_e) {}
      }
    }

    // Puyo : léger rebond joyeux
    if (Array.isArray(st.nodes)) {
      st.z = Math.abs(Math.sin(timeSec * 5.2 + v.phase)) * 7;
    }
  }

  function update(state, dt, timeSec, env) {
    const actors = env && typeof env.getAllActors === "function" ? env.getAllActors() : [];
    ensureActorScriptsRequested(actors, env);

    const targetPop = Math.min(42, 6 + state.placements.length * 3);
    state.spawnTimer -= dt;
    if (state.visitors.length < targetPop && state.spawnTimer <= 0) {
      spawnVisitor(state, env);
      state.spawnTimer = state.visitors.length < 4 ? 0.35 : 1.3;
    }

    // Réinitialise le compteur d'occupation courante
    for (const p of state.placements) {
      p.activeVisitors = 0;
    }
    for (const v of state.visitors) {
      if (v.state === "using" && v.targetPlacementId) {
        const tp = state.placements.find((p) => p.id === v.targetPlacementId);
        if (tp) tp.activeVisitors++;
      }
    }

    let totalHappy = 0;
    for (let i = state.visitors.length - 1; i >= 0; i--) {
      const v = state.visitors[i];
      v.needs.fun = Math.max(0, v.needs.fun - dt * 1.4);
      v.needs.food = Math.max(0, v.needs.food - dt * 1.1);
      v.needs.health = Math.max(0, v.needs.health - dt * 0.65);
      v.needs.rest = Math.max(0, v.needs.rest - dt * 0.9);
      v.needs.wonder = Math.max(0, v.needs.wonder - dt * 0.8);
      if (v.thought && v.thought.timer > 0) v.thought.timer -= dt;

      let moveX = 0;
      let moveY = 0;

      if (v.state === "using") {
        v.useTimer -= dt;
        const p = state.placements.find((it) => it.id === v.targetPlacementId);
        if (!p || v.useTimer <= 0) {
          if (p) {
            const def = A.tech ? A.tech.getStructureById(p.structId) : null;
            const needKey = def ? def.need : "fun";
            v.needs[needKey] = Math.min(100, v.needs[needKey] + 58);
            v.happiness = Math.min(100, v.happiness + 10);
            const bonus = 1 + Number(p.synergyBonus || 0);
            const earned = Math.max(5, Math.round((def ? def.income : 14) * bonus));
            state.credits += earned;
            state.totalEarned += earned;
            p.visits = (p.visits || 0) + 1;
            p.totalEarned = (p.totalEarned || 0) + earned;
            state.popups.push({
              x: p.x + (Math.random() - 0.5) * 26,
              y: p.y - (p.radius || 46) - 8,
              text: `+${earned} 🪙`,
              color: "#fde047",
              life: 1.5,
              maxLife: 1.5,
            });
            if (A.tech && Math.random() < 0.38) A.tech.playSound("coin");
            const reactionEmoji = needKey === "food" ? "😋" : (needKey === "health" ? "💚" : (needKey === "wonder" ? "🤩" : "😍"));
            v.thought = { emoji: reactionEmoji, text: "Super !", timer: 2.2 };
          }
          v.targetPlacementId = null;
          v.visitsLeft -= 1;
          if (v.visitsLeft <= 0) {
            v.state = "leaving";
            v.thought = { emoji: "👋", text: "À bientôt !", timer: 2.0 };
          } else {
            v.state = "roaming";
            v.thinkTimer = 0.5 + Math.random() * 1.1;
          }
        } else {
          // Orbite joyeuse autour du manège/stand pendant l'utilisation
          const oa = timeSec * 1.6 + v.phase;
          const ox = p.x + Math.cos(oa) * (p.radius * 0.72);
          const oy = p.y + Math.sin(oa) * (p.radius * 0.72);
          moveX = ox - v.x;
          moveY = oy - v.y;
          const d = Math.hypot(moveX, moveY) || 1;
          v.vx = (moveX / d) * Math.min(v.speed, d * 4);
          v.vy = (moveY / d) * Math.min(v.speed, d * 4);
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          v.angle = Math.atan2(v.vy, v.vx);
        }
      } else if (v.state === "heading") {
        const p = state.placements.find((it) => it.id === v.targetPlacementId);
        if (!p) {
          v.state = "roaming";
          v.targetPlacementId = null;
        } else {
          const dx = p.x - v.x;
          const dy = p.y - v.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= (p.radius || 46) + 16) {
            v.state = "using";
            v.useTimer = 2.0 + Math.random() * 1.4;
          } else {
            v.vx = (dx / dist) * v.speed;
            v.vy = (dy / dist) * v.speed;
            v.x += v.vx * dt;
            v.y += v.vy * dt;
            v.angle = Math.atan2(v.vy, v.vx);
          }
        }
      } else if (v.state === "leaving") {
        const dx = 0 - v.x;
        const dy = 212 - v.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 22) {
          state.visitors.splice(i, 1);
          continue;
        }
        v.vx = (dx / dist) * v.speed;
        v.vy = (dy / dist) * v.speed;
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.angle = Math.atan2(v.vy, v.vx);
      } else {
        // roaming
        v.thinkTimer -= dt;
        if (v.thinkTimer <= 0) {
          const target = chooseTargetStructure(v, state);
          if (target) {
            v.targetPlacementId = target.id;
            v.state = "heading";
          } else {
            const low = getLowestNeed(v.needs);
            const wantEmoji = low === "food" ? "🍟?" : (low === "health" ? "🏥?" : (low === "rest" ? "⛲?" : "🎡?"));
            v.thought = { emoji: wantEmoji, text: "Je cherche une structure…", timer: 2.2 };
            v.thinkTimer = 2.0 + Math.random() * 1.5;
            v.wanderX = (Math.random() - 0.5) * 680;
            v.wanderY = (Math.random() - 0.5) * 680;
            if (Math.hypot(v.wanderX, v.wanderY) < 220) v.wanderY = 310;
          }
        }
        const dx = v.wanderX - v.x;
        const dy = v.wanderY - v.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 24) {
          v.wanderX = (Math.random() - 0.5) * 620;
          v.wanderY = (Math.random() - 0.5) * 620;
        } else {
          v.vx = (dx / dist) * (v.speed * 0.65);
          v.vy = (dy / dist) * (v.speed * 0.65);
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          v.angle = Math.atan2(v.vy, v.vx);
        }
      }

      // Éviter l'étang pour les visiteurs
      if (A.map && A.map.isInPond(v.x, v.y, 12)) {
        const dx = v.x - A.map.POND.x;
        const dy = v.y - A.map.POND.y;
        const d = Math.hypot(dx, dy) || 1;
        v.x = A.map.POND.x + (dx / d) * (A.map.POND.rx + 18);
        v.y = A.map.POND.y + (dy / d) * (A.map.POND.ry + 18);
      }

      syncActorVisualMotion(v, v.vx, v.vy, dt, timeSec, env);
      totalHappy += v.happiness;
    }

    if (state.visitors.length > 0) {
      const avg = totalHappy / state.visitors.length;
      state.happiness = Math.round(state.happiness * 0.92 + avg * 0.08);
    }
    state.parkRating = Math.min(5.0, Math.round((1.0 + state.tech.builtIds.size * 0.16 + (state.happiness / 100) * 0.8) * 10) / 10);
  }

  function drawVisitorFallback(ctx, v, timeSec) {
    let drawn = false;
    const bob = Math.abs(Math.sin(timeSec * 5 + v.phase)) * 4;
    if (v.animationId && window.AssemblageVisuals && typeof window.AssemblageVisuals.drawAnimation === "function") {
      drawn = Boolean(window.AssemblageVisuals.drawAnimation(ctx, v.animationId, v.x, v.y - bob, timeSec, { scale: 0.8, tint: v.tint }));
    }
    if (!drawn && v.visualId && window.AssemblageVisuals && typeof window.AssemblageVisuals.drawVisual === "function") {
      drawn = Boolean(window.AssemblageVisuals.drawVisual(ctx, v.visualId, v.x, v.y - bob, { scale: 0.8, tint: v.tint }));
    }
    if (!drawn) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 18, 0.35)";
      ctx.beginPath();
      ctx.ellipse(v.x, v.y + 4, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = v.tint || "#73fad1";
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(v.x, v.y - bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = v.tint || "#73fad1";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "19px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(v.icon || "👾", v.x, v.y - bob + 1);
      ctx.restore();
    }
  }

  function drawVisitor(ctx, v, timeSec, env) {
    const mod = resolveActorModule(v.actorDef, env);
    let drewScript = false;
    if (mod && v.actorState && typeof mod.drawOne === "function") {
      try {
        if (Array.isArray(v.actorState.posx)) {
          // Petit pot roulant sous la plante tentacule visiteuse
          ctx.save();
          ctx.fillStyle = "#c97a40";
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(v.x, v.y + 3, 14, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        mod.drawOne(ctx, v.actorState, timeSec, DUMMY_FAR_ENV);
        drewScript = true;
      } catch (_err) {
        drewScript = false;
      }
    }
    if (!drewScript) {
      drawVisitorFallback(ctx, v, timeSec);
    }

    // Bulle d'émotion / envie Theme Park (style BD Sci-Fi Cartoon)
    if (v.thought && v.thought.timer > 0) {
      ctx.save();
      const bx = v.x;
      const by = v.y - 36;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14182b";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(bx - 16, by - 13, 32, 23, 10);
      ctx.fill();
      ctx.stroke();
      // Petite pointe BD
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 9);
      ctx.lineTo(bx, by + 15);
      ctx.lineTo(bx + 4, by + 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = "13.5px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(v.thought.emoji, bx, by - 1);
      ctx.restore();
    }
  }

  function drawVisitor25D(ctx, v, projectPoint, eased, timeSec, env) {
    const mod = resolveActorModule(v.actorDef, env);
    if (mod && v.actorState && typeof mod.draw25D === "function") {
      try {
        mod.draw25D(ctx, v.actorState, projectPoint, eased, timeSec, DUMMY_FAR_ENV);
        return;
      } catch (_e) {}
    }
    const pt = projectPoint(v.x, v.y, 0);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale || 1, pt.scale || 1);
    ctx.translate(-v.x, -v.y);
    drawVisitor(ctx, v, timeSec, env);
    ctx.restore();
  }

  A.visitors = {
    update,
    drawVisitor,
    drawVisitor25D,
    resetRequestedScripts: () => { requestedScripts = new Set(); },
  };
})();
