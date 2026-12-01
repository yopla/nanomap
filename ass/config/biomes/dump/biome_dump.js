// Orchestrateur principal du biome La Décharge ("dump") — config/biomes/dump/biome_dump.html
// - Distribue 40 types de zones interactives ("mouse toys") sur la map + décors tactiles
// - Partie basse de l'écran : joystick flottant dédié au déplacement de l'alien
// - Partie haute de l'écran : interaction directe (clic, toucher, glisser, survol) avec les jouets et le décor
(function () {
  const GENERATOR_ID = "dump/biome_dump";
  const D = window.DumpBiome;
  const U = D.utils;

  const chunkStates = new Map();
  const discoveredTypes = new Set();
  const playedItems = new Set();
  const sparks = [];
  const ripples = [];
  let latestEnv = null;

  // Catalogue actif (respecte enabled !== false et la présence d'un module D.toys[id])
  function getActiveCatalog() {
    const active = D.TOY_CATALOG.filter((t) => t && t.enabled !== false && D.toys && D.toys[t.id]);
    return active.length > 0 ? active : D.TOY_CATALOG;
  }

  function pickWeightedToy(rng) {
    const list = getActiveCatalog();
    let totalW = 0;
    for (let i = 0; i < list.length; i++) {
      const w = typeof list[i].weight === "number" ? Math.max(0, list[i].weight) : 1.0;
      totalW += w;
    }
    if (totalW <= 0) {
      return list[Math.floor(rng() * list.length)].id;
    }
    let roll = rng() * totalW;
    for (let i = 0; i < list.length; i++) {
      const w = typeof list[i].weight === "number" ? Math.max(0, list[i].weight) : 1.0;
      roll -= w;
      if (roll <= 0) return list[i].id;
    }
    return list[list.length - 1].id;
  }

  // Chunks autour du point de départ (0,0) garantissant la présence des jouets garantis (7x7 = 49 chunks)
  const GUARANTEED_CHUNKS = [
    "0,0",
    "-1,0", "0,-1", "1,0", "0,1", "-1,-1", "1,-1", "-1,1", "1,1",
    "-2,0", "0,-2", "2,0", "0,2", "-2,-1", "-1,-2", "1,-2", "2,-1",
    "2,1", "1,2", "-1,2", "-2,1", "-2,-2", "2,-2", "-2,2", "2,2",
    "-3,0", "0,-3", "3,0", "0,3", "-3,-1", "-1,-3", "1,-3", "3,-1",
    "3,1", "1,3", "-1,3", "-3,1", "-3,-2", "-2,-3", "2,-3", "3,-2",
    "3,2", "2,3", "-2,3", "-3,2", "-3,-3", "3,-3", "-3,3", "3,3",
  ];
  const GUARANTEED_MAP = new Map();
  (function buildGuaranteedMap() {
    const active = getActiveCatalog().filter((t) => t.guaranteed !== false);
    // Les jouets personnalisés garantis sont placés en priorité près du spawn pour test immédiat
    const ordered = [
      ...active.filter((t) => !t.builtin),
      ...active.filter((t) => t.builtin),
    ];
    for (let i = 0; i < GUARANTEED_CHUNKS.length && i < ordered.length; i++) {
      GUARANTEED_MAP.set(GUARANTEED_CHUNKS[i], ordered[i].id);
    }
  })();

  // État du joystick flottant réservé à la partie basse de l'écran (indépendant du réglage joystick)
  const JOY_MAX_RADIUS = 56;
  const JOY_DEADZONE = 8;
  const MOVE_SPEED = 240;
  const MOUSE_PID = "__mouse__";
  const MOVE_KEYS = new Set(["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d", "z", "q"]);

  function toPid(touchId) {
    return (touchId === null || touchId === undefined) ? MOUSE_PID : touchId;
  }

  const joy = {
    active: false,
    pid: null,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
    dirX: 0,
    dirY: 0,
    mag: 0,
  };

  // Déplacement direct par clic/glisser dans la partie haute (toujours actif, indépendant du réglage joystick)
  const moveTarget = {
    active: false,
    holding: false,
    pid: null,
    screenX: 0,
    screenY: 0,
    wx: 0,
    wy: 0,
  };

  // Pointeurs actifs simultanés (multi-touch : joystick bas + interactions haut en même temps)
  const activePointers = new Map();

  // État d'interface interactif (partie haute)
  const ptr = {
    hasInteracted: false,
    activeHint: "",
    activeHintTimer: 0,
  };

  // Survol passif desktop (mousemove sans clic) + annulation moveTarget au clavier
  let hoverCanvas = null;
  let hoverLastWx = 0;
  let hoverLastWy = 0;
  let hoverLastMs = 0;
  let keyListenerAttached = false;

  function onKeyDown(e) {
    if (e && e.key && MOVE_KEYS.has(e.key.toLowerCase())) {
      moveTarget.active = false;
      moveTarget.holding = false;
      moveTarget.pid = null;
    }
  }

  function getSplitY(viewH) {
    return Math.round((viewH || 720) * 0.72);
  }

  function spawnSparks(wx, wy, color, count) {
    const n = count || 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      sparks.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: color || "#f59e0b",
        life: 0.35 + Math.random() * 0.25,
        r: 2 + Math.random() * 2.2,
      });
    }
    if (sparks.length > 120) sparks.splice(0, sparks.length - 120);
  }

  function spawnRipple(wx, wy, color) {
    ripples.push({ x: wx, y: wy, r: 6, life: 0.45, color: color || "#fbbf24" });
    if (ripples.length > 24) ripples.shift();
  }

  function onPassiveMouseMove(e) {
    if (!latestEnv || !latestEnv.canvas || !latestEnv.screenToWorld) return;
    if (activePointers.has(MOUSE_PID)) return; // déjà géré par onPointerMove
    const rect = latestEnv.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const viewH = latestEnv.viewH || rect.height || 720;
    if (sy >= getSplitY(viewH)) return;
    const w = latestEnv.screenToWorld(sx, sy);
    const now = performance.now();
    const dt = Math.max(0.008, (now - hoverLastMs) / 1000);
    const vx = hoverLastMs > 0 ? U.clamp((w.x - hoverLastWx) / dt, -900, 900) : 0;
    const vy = hoverLastMs > 0 ? U.clamp((w.y - hoverLastWy) / dt, -900, 900) : 0;
    hoverLastWx = w.x;
    hoverLastWy = w.y;
    hoverLastMs = now;

    for (const st of chunkStates.values()) {
      for (const z of st.zones) {
        const d = Math.hypot(w.x - z.x, w.y - z.y);
        if (d <= z.radius + 10) {
          z.hoverAlpha = 1;
          const mod = D.toys[z.typeId];
          if (mod && typeof mod.onMove === "function") {
            mod.onMove(z, z.state, w.x - z.x, w.y - z.y, vx, vy, false);
          }
        }
      }
    }
  }

  function ensureHoverListener(env) {
    if (!keyListenerAttached) {
      window.addEventListener("keydown", onKeyDown);
      keyListenerAttached = true;
    }
    if (!env || !env.canvas || hoverCanvas === env.canvas) return;
    detachHoverListener();
    hoverCanvas = env.canvas;
    hoverCanvas.addEventListener("mousemove", onPassiveMouseMove, { passive: true });
    if (!keyListenerAttached) {
      window.addEventListener("keydown", onKeyDown);
      keyListenerAttached = true;
    }
  }

  function detachHoverListener() {
    if (hoverCanvas) {
      hoverCanvas.removeEventListener("mousemove", onPassiveMouseMove);
      hoverCanvas = null;
    }
    if (keyListenerAttached) {
      window.removeEventListener("keydown", onKeyDown);
      keyListenerAttached = false;
    }
  }

  function reset() {
    chunkStates.clear();
    sparks.length = 0;
    ripples.length = 0;
    activePointers.clear();
    joy.active = false;
    joy.pid = null;
    joy.dirX = 0;
    joy.dirY = 0;
    joy.mag = 0;
    moveTarget.active = false;
    moveTarget.holding = false;
    moveTarget.pid = null;
  }

  function onUnload() {
    if (D.loading && typeof D.loading.hide === "function") D.loading.hide();
    detachHoverListener();
    reset();
  }

  function pruneOldChunks(env) {
    if (!env || !env.chunks) return;
    for (const key of chunkStates.keys()) {
      if (!env.chunks.has(key)) chunkStates.delete(key);
    }
  }

  function pickToyPositionInChunk(cx, cy, CHUNK_SIZE, radius, rng) {
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const margin = radius + 24;
    // Dans les 4 chunks touchant le vaisseau (0,0), on place le jouet bien à l'écart du vaisseau mais tout près !
    for (let attempt = 0; attempt < 20; attempt++) {
      const wx = ox + margin + rng() * Math.max(10, CHUNK_SIZE - margin * 2);
      const wy = oy + margin + rng() * Math.max(10, CHUNK_SIZE - margin * 2);
      if (Math.hypot(wx, wy) >= 185 + radius) {
        return { x: wx, y: wy };
      }
    }
    // Repli garanti loin de (0,0)
    const fallbackX = ox + (cx >= 0 ? CHUNK_SIZE - margin : margin);
    const fallbackY = oy + (cy >= 0 ? CHUNK_SIZE - margin : margin);
    return { x: fallbackX, y: fallbackY };
  }

  function createToyZone(typeId, x, y, seed) {
    const meta = D.TOY_BY_ID[typeId] || D.TOY_CATALOG[0];
    const mod = D.toys[meta.id];
    const rng = U.mulberry32(seed);
    const zone = {
      id: `${meta.id}_${seed}`,
      typeId: meta.id,
      meta,
      x,
      y,
      radius: meta.radius || 130,
      seed,
      isInteracting: false,
      isVisible: true,
      isNearAlien: false,
      hoverAlpha: 0,
      state: null,
    };
    zone.state = mod && typeof mod.create === "function" ? mod.create(zone, rng) : {};
    return zone;
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const worldSeed = (env && env.worldSeed) || 202699;
    const key = cx + "," + cy;

    if (env && env.dryRun) {
      const terrainRng = U.chunkRng(worldSeed, cx, cy, 11);
      const terrain = D.terrain.generateTerrainData(cx, cy, env, terrainRng, []);
      return {
        cx,
        cy,
        ox,
        oy,
        generator: GENERATOR_ID,
        pickups: terrain.pickups,
      };
    }

    latestEnv = env;
    ensureHoverListener(env);

    // Détermine quel(s) jouet(s) placer dans ce chunk
    const toyRng = U.chunkRng(worldSeed, cx, cy, 41);
    const zones = [];
    const guaranteedType = GUARANTEED_MAP.get(key);
    let chosenTypeId = guaranteedType;
    if (!chosenTypeId && toyRng() < 0.88) {
      chosenTypeId = pickWeightedToy(toyRng);
    }

    if (chosenTypeId) {
      const meta = D.TOY_BY_ID[chosenTypeId] || D.TOY_CATALOG[0];
      const pos = pickToyPositionInChunk(cx, cy, CHUNK_SIZE, meta.radius || 130, toyRng);
      zones.push(createToyZone(meta.id, pos.x, pos.y, U.chunkSeed(worldSeed, cx, cy, 73)));
    }

    const terrainRng = U.chunkRng(worldSeed, cx, cy, 11);
    const terrain = D.terrain.generateTerrainData(cx, cy, env, terrainRng, zones);

    chunkStates.set(key, {
      key,
      cx,
      cy,
      zones,
      props: terrain.props,
    });

    return {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "dump",
      accent: (env && env.accentRgb) || [245, 158, 11],
      subCount: terrain.subCount,
      subSize: terrain.subSize,
      tiles: terrain.tiles,
      plates: terrain.plates,
      pickups: terrain.pickups,
      colliders: terrain.colliders,
    };
  }

  function findToyAt(wx, wy, pad) {
    const extra = pad || 14;
    for (const st of chunkStates.values()) {
      for (const z of st.zones) {
        if (Math.hypot(wx - z.x, wy - z.y) <= z.radius + extra) {
          return z;
        }
      }
    }
    return null;
  }

  function findPropAt(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const p of st.props) {
        if (Math.hypot(wx - p.x, wy - p.y) <= p.r + 16) {
          return p;
        }
      }
    }
    return null;
  }

  function markDiscovered(zone, env) {
    if (!zone || !zone.typeId) return;
    playedItems.add(`toy:${zone.typeId}`);
    ptr.activeHint = `${zone.meta.icon} ${zone.meta.name} — ${zone.meta.hint}`;
    ptr.activeHintTimer = 4.0;
    if (!discoveredTypes.has(zone.typeId)) {
      discoveredTypes.add(zone.typeId);
      if (env && typeof env.showToast === "function") {
        env.showToast(
          `${zone.meta.icon} Jouet découvert : ${zone.meta.name} (${discoveredTypes.size}/${getActiveCatalog().length})`,
          { duration: 2600 }
        );
      }
    }
  }

  function markPropPlayed(prop) {
    if (!prop || !prop.kind) return;
    playedItems.add(`prop:${prop.kind}`);
  }

  // =========================================================================
  // ENTRÉES SPLIT-SCREEN + MULTI-TOUCH (INDÉPENDANT DU RÉGLAGE JOYSTICK)
  // - BAS : joystick flottant dédié au déplacement de l'alien
  // - HAUT : clic sur jouet/décor = interaction ; clic sur sol vide = déplacer l'alien
  // - MULTI-TOUCH : joystick en bas + interaction en haut utilisables simultanément
  // =========================================================================
  function onPointerDown(wx, wy, sx, sy, touchId, env) {
    latestEnv = env;
    if (D.audio) D.audio.unlock();
    const pid = toPid(touchId);
    const viewH = (env && env.viewH) || 720;
    const splitY = getSplitY(viewH);

    // 1. PARTIE BASSE -> Joystick flottant pour déplacer l'alien (indépendant des paramètres)
    if (sy >= splitY) {
      if (!joy.active) {
        // Le joystick prend la priorité sur un déplacement clic-pour-aller en cours
        moveTarget.active = false;
        moveTarget.holding = false;
        moveTarget.pid = null;

        joy.active = true;
        joy.pid = pid;
        joy.originX = sx;
        joy.originY = sy;
        joy.knobX = sx;
        joy.knobY = sy;
        joy.dirX = 0;
        joy.dirY = 0;
        joy.mag = 0;
        activePointers.set(pid, {
          mode: "joystick",
          zone: null,
          lastWx: wx,
          lastWy: wy,
          lastTime: performance.now(),
        });
      }
      return true;
    }

    // 2. PARTIE HAUTE -> Jouet interactif en priorité
    const now = performance.now();
    const zone = findToyAt(wx, wy, 14);
    if (zone) {
      ptr.hasInteracted = true;
      zone.isInteracting = true;
      markDiscovered(zone, env);
      activePointers.set(pid, {
        mode: "toy",
        zone,
        lastWx: wx,
        lastWy: wy,
        lastTime: now,
      });
      const mod = D.toys[zone.typeId];
      if (mod && typeof mod.onDown === "function") {
        mod.onDown(zone, zone.state, wx - zone.x, wy - zone.y);
      }
      return true;
    }

    // 3. PARTIE HAUTE -> Prop interactif du décor
    const prop = findPropAt(wx, wy);
    if (prop) {
      ptr.hasInteracted = true;
      markPropPlayed(prop);
      D.terrain.interactProp(prop, spawnSparks);
      activePointers.set(pid, {
        mode: "decor",
        zone: null,
        lastWx: wx,
        lastWy: wy,
        lastTime: now,
      });
      return true;
    }

    // 4. PARTIE HAUTE (sol vide) -> Déplacement direct vers le pointeur (indépendant du réglage joystick)
    if (!joy.active) {
      moveTarget.active = true;
      moveTarget.holding = true;
      moveTarget.pid = pid;
      moveTarget.screenX = sx;
      moveTarget.screenY = sy;
      moveTarget.wx = wx;
      moveTarget.wy = wy;
      activePointers.set(pid, {
        mode: "move",
        zone: null,
        lastWx: wx,
        lastWy: wy,
        lastTime: now,
      });
      spawnRipple(wx, wy, "#6bf0e0");
      return true;
    }

    // Si le joystick du bas est déjà actif, un 2e doigt sur le sol vide en haut fait des étincelles sans casser le joystick
    ptr.hasInteracted = true;
    spawnSparks(wx, wy, "#fbbf24", 7);
    spawnRipple(wx, wy, "#38bdf8");
    if (D.audio) D.audio.playSpark();
    activePointers.set(pid, {
      mode: "decor",
      zone: null,
      lastWx: wx,
      lastWy: wy,
      lastTime: now,
    });
    return true;
  }

  function onPointerMove(wx, wy, sx, sy, env, touchId) {
    latestEnv = env;
    const pid = toPid(touchId);
    const entry = activePointers.get(pid);
    if (!entry) return;

    if (entry.mode === "joystick") {
      if (!joy.active || joy.pid !== pid) return;
      const dx = sx - joy.originX;
      const dy = sy - joy.originY;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(d, JOY_MAX_RADIUS);
      joy.knobX = joy.originX + (d > 0.001 ? (dx / d) * clamped : 0);
      joy.knobY = joy.originY + (d > 0.001 ? (dy / d) * clamped : 0);
      if (d > JOY_DEADZONE) {
        joy.dirX = dx / d;
        joy.dirY = dy / d;
        const rawMag = U.clamp((d - JOY_DEADZONE) / (JOY_MAX_RADIUS - JOY_DEADZONE), 0, 1);
        joy.mag = 0.3 + 0.7 * rawMag;
      } else {
        joy.dirX = 0;
        joy.dirY = 0;
        joy.mag = 0;
      }
      return;
    }

    if (entry.mode === "move") {
      if (moveTarget.holding && moveTarget.pid === pid) {
        moveTarget.screenX = sx;
        moveTarget.screenY = sy;
        moveTarget.wx = wx;
        moveTarget.wy = wy;
      }
      entry.lastWx = wx;
      entry.lastWy = wy;
      return;
    }

    const now = performance.now();
    const dt = Math.max(0.008, (now - entry.lastTime) / 1000);
    const vx = U.clamp((wx - entry.lastWx) / dt, -1200, 1200);
    const vy = U.clamp((wy - entry.lastWy) / dt, -1200, 1200);
    entry.lastWx = wx;
    entry.lastWy = wy;
    entry.lastTime = now;

    if (entry.mode === "toy" && entry.zone) {
      const z = entry.zone;
      const mod = D.toys[z.typeId];
      if (mod && typeof mod.onMove === "function") {
        mod.onMove(z, z.state, wx - z.x, wy - z.y, vx, vy, true);
      }
      return;
    }

    // Glisser sur le décor déclenche les props traversés ou des étincelles
    if (entry.mode === "decor") {
      const prop = findPropAt(wx, wy);
      if (prop && prop.flash < 0.25) {
        markPropPlayed(prop);
        D.terrain.interactProp(prop, spawnSparks);
      } else if (Math.hypot(vx, vy) > 90 && Math.random() < 0.25) {
        spawnSparks(wx, wy, "#f59e0b", 2);
      }
    }
  }

  function releasePointer(pid) {
    const entry = activePointers.get(pid);
    if (!entry) return;
    activePointers.delete(pid);

    if (entry.mode === "joystick" && joy.pid === pid) {
      joy.active = false;
      joy.pid = null;
      joy.dirX = 0;
      joy.dirY = 0;
      joy.mag = 0;
      return;
    }

    if (entry.mode === "move" && moveTarget.pid === pid) {
      moveTarget.holding = false;
      moveTarget.pid = null;
      // On garde moveTarget.active = true pour que l'alien finisse d'aller au point cliqué
      return;
    }

    if (entry.mode === "toy" && entry.zone) {
      const z = entry.zone;
      let stillUsed = false;
      for (const other of activePointers.values()) {
        if (other.mode === "toy" && other.zone === z) {
          stillUsed = true;
          break;
        }
      }
      if (!stillUsed) z.isInteracting = false;
      const mod = D.toys[z.typeId];
      if (mod && typeof mod.onUp === "function") {
        mod.onUp(z, z.state, entry.lastWx - z.x, entry.lastWy - z.y);
      }
    }
  }

  function onPointerUp(env, touchId) {
    latestEnv = env;
    if (touchId === undefined) {
      if (activePointers.has(MOUSE_PID)) {
        releasePointer(MOUSE_PID);
      } else {
        for (const pid of Array.from(activePointers.keys())) {
          releasePointer(pid);
        }
      }
      return;
    }
    releasePointer(toPid(touchId));
  }

  // =========================================================================
  // BOUCLE UPDATE & RENDU
  // =========================================================================
  function isZoneNearViewport(zone, env) {
    if (!env || !env.cam) return true;
    const zoom = env.currentZoom || 1;
    const halfW = ((env.viewW || 1280) * 0.5) / zoom + zone.radius + 140;
    const halfH = ((env.viewH || 720) * 0.5) / zoom + zone.radius + 140;
    return Math.abs(zone.x - env.cam.x) <= halfW && Math.abs(zone.y - env.cam.y) <= halfH;
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    pruneOldChunks(env);
    ensureHoverListener(env);

    if (ptr.activeHintTimer > 0) {
      ptr.activeHintTimer = Math.max(0, ptr.activeHintTimer - dt);
    }

    // Déplacement de l'alien : joystick partie basse OU clic/glisser partie haute (indépendant du réglage joystick)
    if (joy.active && joy.mag > 0 && env && env.alien) {
      const alien = env.alien;
      let dirX = joy.dirX;
      let dirY = joy.dirY;
      if (env.cam && env.cam.angle) {
        const c = Math.cos(env.cam.angle);
        const s = Math.sin(env.cam.angle);
        dirX = joy.dirX * c + joy.dirY * s;
        dirY = -joy.dirX * s + joy.dirY * c;
      }
      const tx = dirX * MOVE_SPEED * joy.mag;
      const ty = dirY * MOVE_SPEED * joy.mag;
      alien.vx = U.lerp(alien.vx, tx, U.clamp(dt * 14, 0, 1));
      alien.vy = U.lerp(alien.vy, ty, U.clamp(dt * 14, 0, 1));
      alien.facing = U.lerpAngle(alien.facing, Math.atan2(dirY, dirX), U.clamp(dt * 12, 0, 1));

      const nextX = alien.x + alien.vx * dt;
      const nextY = alien.y + alien.vy * dt;
      const hit = typeof env.checkColliderHit === "function";
      if (!hit || !env.checkColliderHit(nextX, alien.y, 18)) alien.x = nextX;
      if (!hit || !env.checkColliderHit(alien.x, nextY, 18)) alien.y = nextY;
    } else if (moveTarget.active && env && env.alien) {
      const alien = env.alien;
      if (moveTarget.holding && typeof env.screenToWorld === "function") {
        const w = env.screenToWorld(moveTarget.screenX, moveTarget.screenY);
        moveTarget.wx = w.x;
        moveTarget.wy = w.y;
      }
      const dx = moveTarget.wx - alien.x;
      const dy = moveTarget.wy - alien.y;
      const dist = Math.hypot(dx, dy);
      const stopDist = 12;
      if (dist > stopDist) {
        const dirX = dx / dist;
        const dirY = dy / dist;
        const tx = dirX * MOVE_SPEED;
        const ty = dirY * MOVE_SPEED;
        alien.vx = U.lerp(alien.vx, tx, U.clamp(dt * 14, 0, 1));
        alien.vy = U.lerp(alien.vy, ty, U.clamp(dt * 14, 0, 1));
        alien.facing = U.lerpAngle(alien.facing, Math.atan2(dirY, dirX), U.clamp(dt * 12, 0, 1));

        const nextX = alien.x + alien.vx * dt;
        const nextY = alien.y + alien.vy * dt;
        const hit = typeof env.checkColliderHit === "function";
        if (!hit || !env.checkColliderHit(nextX, alien.y, 18)) alien.x = nextX;
        if (!hit || !env.checkColliderHit(alien.x, nextY, 18)) alien.y = nextY;
      } else if (!moveTarget.holding) {
        moveTarget.active = false;
      }
    }

    const ax = env && env.alien ? env.alien.x : 0;
    const ay = env && env.alien ? env.alien.y : 0;

    // Mise à jour des décors et zones jouets visibles
    for (const st of chunkStates.values()) {
      D.terrain.updateProps(st.props, dt);
      for (const z of st.zones) {
        const vis = isZoneNearViewport(z, env);
        z.isVisible = vis;
        z.isNearAlien = Math.hypot(z.x - ax, z.y - ay) < 520;
        if (z.hoverAlpha > 0) z.hoverAlpha = Math.max(0, z.hoverAlpha - dt * 2.5);
        if (!vis) continue;
        const mod = D.toys[z.typeId];
        if (mod && typeof mod.update === "function") {
          mod.update(z, z.state, dt, timeSec);
        }
      }
    }

    // Étincelles & ondes tactiles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy *= Math.exp(-5 * dt);
      p.life -= dt;
      if (p.life <= 0) sparks.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += dt * 75;
      r.life -= dt;
      if (r.life <= 0) ripples.splice(i, 1);
    }
  }

  function drawChunk(ctx, ch, env) {
    D.terrain.drawTerrainChunk(ctx, ch, env);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    // Dessine les zones interactives au sol (sous l'alien pour qu'il puisse marcher dessus !)
    for (const st of chunkStates.values()) {
      for (const z of st.zones) {
        if (!isZoneNearViewport(z, env)) continue;
        const mod = D.toys[z.typeId];
        if (mod && typeof mod.draw === "function") {
          mod.draw(ctx, z, z.state, timeSec);
        }
        U.drawToyBadge(ctx, z);
      }
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    // Décors interactifs + étincelles tactiles
    for (const st of chunkStates.values()) {
      D.terrain.drawProps(ctx, st.props, timeSec);
    }

    for (const r of ripples) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = U.clamp(r.life * 2, 0, 1);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Marqueur cible discret pour le déplacement direct en partie haute
    if (moveTarget.active && env && env.alien) {
      const dist = Math.hypot(moveTarget.wx - env.alien.x, moveTarget.wy - env.alien.y);
      if (dist > 22) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6);
        ctx.strokeStyle = "rgba(107, 240, 224, 0.52)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(moveTarget.wx, moveTarget.wy, 9 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(107, 240, 224, 0.68)";
        ctx.beginPath();
        ctx.arc(moveTarget.wx, moveTarget.wy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const p of sparks) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = U.clamp(p.life * 2.4, 0, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOverlay(ctx, viewW, viewH, timeSec) {
    const splitY = getSplitY(viewH);

    ctx.save();

    // Bande subtile en bas d'écran indiquant la zone Joystick
    const grad = ctx.createLinearGradient(0, splitY, 0, viewH);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.10)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.34)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, splitY, viewW, viewH - splitY);

    // Ligne de séparation lumineuse discrète
    ctx.strokeStyle = joy.active ? "rgba(56, 189, 248, 0.65)" : "rgba(245, 158, 11, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(0, splitY);
    ctx.lineTo(viewW, splitY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Indication compacte de la zone joystick en bas
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = joy.active ? "rgba(125, 211, 252, 0.9)" : "rgba(254, 243, 199, 0.62)";
    ctx.fillText("🕹️ ZONE JOYSTICK — Glissez ici pour déplacer l'alien", viewW * 0.5, splitY + 14);

    if (!ptr.hasInteracted) {
      ctx.fillStyle = "rgba(254, 243, 199, 0.7)";
      ctx.fillText("✨ ZONE INTERACTIVE — Touchez les jouets & le décor, ou le sol pour vous déplacer", viewW * 0.5, splitY - 14);
    }

    // Compteur de jouets découverts en haut (évite le bouton Paramètres en haut à gauche)
    const pillText = `♻️ La Décharge • ${discoveredTypes.size}/${D.TOY_CATALOG.length} jouets`;
    ctx.font = "700 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    const pw = ctx.measureText(pillText).width + 22;
    const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
      ? window.AssemblageRuntime.getSettingsSafeZone()
      : { left: 12, top: 12, clearLeft: 66, clearTop: 66 };
    const fitsBesideSettings = (safe.clearLeft + pw <= viewW - 96);
    const px = fitsBesideSettings ? safe.clearLeft : safe.left;
    const py = fitsBesideSettings ? (safe.top + 8) : safe.clearTop;
    ctx.fillStyle = "rgba(15, 18, 28, 0.78)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "left";
    ctx.fillText(pillText, px + 11, py + 14.5);

    // Indice du jouet en cours d'utilisation
    if (ptr.activeHintTimer > 0 && ptr.activeHint) {
      const a = U.clamp(ptr.activeHintTimer, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = "600 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      const hw = Math.min(viewW - 28, ctx.measureText(ptr.activeHint).width + 24);
      const hx = (viewW - hw) * 0.5;
      const hy = splitY - 40;
      ctx.fillStyle = "rgba(15, 18, 28, 0.84)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.6)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(hx, hy, hw, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffbeb";
      ctx.textAlign = "center";
      ctx.fillText(ptr.activeHint, viewW * 0.5, hy + 13.5);
      ctx.globalAlpha = 1;
    }

    // Joystick flottant actif (même style que le joystick natif Assemblage)
    if (joy.active) {
      ctx.fillStyle = "rgba(18, 28, 46, 0.42)";
      ctx.beginPath();
      ctx.arc(joy.originX, joy.originY, JOY_MAX_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(82, 209, 245, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joy.originX, joy.originY, JOY_MAX_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(140, 234, 255, 0.42)";
      ctx.beginPath();
      ctx.arc(joy.originX, joy.originY, 4, 0, Math.PI * 2);
      ctx.fill();

      if (joy.mag > 0) {
        ctx.strokeStyle = "rgba(115, 242, 217, 0.52)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(joy.originX, joy.originY);
        ctx.lineTo(joy.knobX, joy.knobY);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(72, 214, 245, 0.24)";
      ctx.beginPath();
      ctx.arc(joy.knobX, joy.knobY, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(45, 168, 204, 0.88)";
      ctx.beginPath();
      ctx.arc(joy.knobX, joy.knobY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(166, 245, 255, 0.94)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joy.knobX, joy.knobY, 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "La Décharge — Dump (40 Jouets Interactifs)",
    description: "Décharge géante parsemée de 40 zones de mouse-toys tactiles inspirées de Spawn et de décors interactifs. Bas d'écran : joystick, haut d'écran : interactions.",
    sampleBiome: D.terrain.sampleBiome,
    sampleElev: D.terrain.sampleElev,
    sampleDetail: D.terrain.sampleDetail,
    sampleGroundColor: D.terrain.sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    supportsMultiTouch: true,
    reset,
    onUnload,
    showLoading: (biomeObj, statusText) => (D.loading ? D.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (D.loading) D.loading.update(statusText); },
    hideLoading: () => { if (D.loading) D.loading.hide(); },
    waitLoadingFrame: () => (D.loading ? D.loading.waitFrame() : Promise.resolve()),
    getChunkStates: () => chunkStates,
    _getState: () => ({
      discoveredToyTypes: Array.from(discoveredTypes),
      discoveredToyCount: discoveredTypes.size,
      playedItems: Array.from(playedItems),
      playedCount: playedItems.size,
    }),
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_dump"] = generatorObj;
})();
