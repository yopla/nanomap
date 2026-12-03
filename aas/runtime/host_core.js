// Host v2 Core : Tags (hiérarchie), Event Bus, Services, Entités Monde, Acteurs procéduraux, Audio & HUD Slots.
(function () {
  const RT = (window.AssemblageRuntime = window.AssemblageRuntime || {});

  RT.createHostCore = function createHostCore(deps) {
    const getTagsData = deps.getTagsData;
    const getAnchorsData = deps.getAnchorsData;
    const getActorsData = deps.getActorsData;
    const getMiniGDManifest = deps.getMiniGDManifest;
    const getElementsList = deps.getElementsList;
    const getElementsById = deps.getElementsById;
    const getActiveBiomeId = deps.getActiveBiomeId;
    const getWorldSeed = deps.getWorldSeed;
    const getActiveBiomeGenerator = deps.getActiveBiomeGenerator;
    const getBiomeGeneratorEnv = deps.getBiomeGeneratorEnv || (() => ({ alien: getAlien(), CHUNK_SIZE, LANDING_CLEAR_RADIUS }));
    const getActorModule = deps.getActorModule || ((id) => (window.AssemblageActors && window.AssemblageActors[id]) || null);
    const ensureActorScriptLoaded = deps.ensureActorScriptLoaded || (() => Promise.resolve(null));
    const getChunks = deps.getChunks;
    const getAlien = deps.getAlien;
    const CHUNK_SIZE = deps.CHUNK_SIZE || 512;
    const LANDING_CLEAR_RADIUS = deps.LANDING_CLEAR_RADIUS || 230;
    const addItem = deps.addItem;
    const onMobKilledReward = deps.onMobKilledReward || null;
    const showToast = deps.showToast;
    const markAutosaveDirty = deps.markAutosaveDirty;
    const syncUnlockedExtensions = deps.syncUnlockedExtensions;

    // --- Tags (hiérarchie) ---
    function normalizeTagId(raw) {
      return String(raw || "").trim().replace(/^#+/, "").trim().toLowerCase();
    }
    function getTagIndex() {
      const byId = new Map();
      const tagsData = getTagsData();
      const list = Array.isArray(tagsData?.tags) ? tagsData.tags : [];
      for (const t of list) {
        if (!t || typeof t !== "object") continue;
        const tid = normalizeTagId(t.id || t.label);
        if (tid) byId.set(tid, t);
      }
      return byId;
    }
    function getTagAncestors(rawTagId) {
      const start = normalizeTagId(rawTagId);
      const out = new Set();
      if (!start) return out;
      out.add(start);
      const byId = getTagIndex();
      const queue = [start];
      while (queue.length > 0) {
        const cur = queue.shift();
        const rec = byId.get(cur);
        if (!rec || !Array.isArray(rec.parents)) continue;
        for (const p of rec.parents) {
          const pid = normalizeTagId(p);
          if (pid && !out.has(pid)) {
            out.add(pid);
            queue.push(pid);
          }
        }
      }
      return out;
    }
    function itemMatchesTag(item, targetTag) {
      const want = normalizeTagId(targetTag);
      if (!want) return true;
      const rawTags = Array.isArray(item?.tags) ? item.tags : (Array.isArray(item) ? item : []);
      for (const rt of rawTags) {
        if (getTagAncestors(rt).has(want)) return true;
      }
      return false;
    }
    const hostTagsApi = {
      all: () => {
        const tagsData = getTagsData();
        return Array.isArray(tagsData?.tags) ? tagsData.tags.slice() : [];
      },
      get: (id) => getTagIndex().get(normalizeTagId(id)) || null,
      ancestors: (id) => Array.from(getTagAncestors(id)),
      matches: (item, tagId) => itemMatchesTag(item, tagId),
      getElementsByTag: (tagId) => getElementsList().filter((el) => itemMatchesTag(el, tagId)),
      getAnchorsByTag: (tagId) => {
        const anchorsData = getAnchorsData();
        return Array.isArray(anchorsData?.anchors)
          ? anchorsData.anchors.filter((a) => a && a.enabled !== false && itemMatchesTag(a, tagId))
          : [];
      },
      getActorsByTag: (tagId) => {
        const actorsData = getActorsData();
        return Array.isArray(actorsData?.actors) ? actorsData.actors.filter((a) => itemMatchesTag(a, tagId)) : [];
      },
      getMinigdsByTag: (tagId) => {
        const mgd = getMiniGDManifest();
        return Array.isArray(mgd?.games) ? mgd.games.filter((g) => itemMatchesTag(g, tagId)) : [];
      },
    };

    // --- Services système intégrés (2.5D, caméra) ---
    let parallax25DActive = false;
    let parallax25DProjector = null;
    let parallax25DRendererMounted = false;
    let parallax25DBiomeDefault = false;
    let parallax25DBiomeSyncHandler = null;
    const parallax25DBillboardSources = (typeof window !== "undefined" && window.Assemblage25DBillboardSources instanceof Map)
      ? window.Assemblage25DBillboardSources
      : new Map();
    if (typeof window !== "undefined") {
      window.Assemblage25DBillboardSources = parallax25DBillboardSources;
    }
    const parallax25dService = {
      isActive: () => parallax25DActive,
      setActive(val) {
        parallax25DActive = Boolean(val);
        if (typeof window !== "undefined") window.Assemblage25DActive = parallax25DActive;
      },
      isRendererMounted: () => parallax25DRendererMounted,
      setRendererMounted(val) {
        parallax25DRendererMounted = Boolean(val);
      },
      isBiomeDefault25D: () => parallax25DBiomeDefault,
      setBiomeDefault25D(val) {
        parallax25DBiomeDefault = Boolean(val);
      },
      setBiomeSyncHandler(fn) {
        parallax25DBiomeSyncHandler = typeof fn === "function" ? fn : null;
      },
      syncBiomeDefault(immediate = true) {
        if (typeof parallax25DBiomeSyncHandler === "function") {
          try { parallax25DBiomeSyncHandler(Boolean(immediate)); } catch (_e) {}
        }
      },
      setProjector(fn) {
        parallax25DProjector = typeof fn === "function" ? fn : null;
      },
      projectWorldToScreen(wx, wy, z = 0) {
        if (!parallax25DActive || typeof parallax25DProjector !== "function") return null;
        try { return parallax25DProjector(wx, wy, z); } catch (_e) { return null; }
      },
      registerSource(key, collectorFn) {
        if (!key || typeof collectorFn !== "function") return;
        parallax25DBillboardSources.set(String(key), collectorFn);
      },
      unregisterSource(key) {
        if (!key) return;
        parallax25DBillboardSources.delete(String(key));
      },
      getSources: () => parallax25DBillboardSources,
    };
    let cameraRotating = false;
    const cameraService = {
      isRotating: () => cameraRotating,
      setRotating(val) {
        cameraRotating = Boolean(val);
        if (typeof window !== "undefined") window.AssemblageCamRotActive = cameraRotating;
      },
    };
    const depth2dSources = (typeof window !== "undefined" && window.Assemblage2DDepthSources instanceof Map)
      ? window.Assemblage2DDepthSources
      : new Map();
    if (typeof window !== "undefined") {
      window.Assemblage2DDepthSources = depth2dSources;
    }
    const depth2dService = {
      registerSource(key, collectorFn) {
        if (!key || typeof collectorFn !== "function") return;
        depth2dSources.set(String(key), collectorFn);
      },
      unregisterSource(key) {
        if (!key) return;
        depth2dSources.delete(String(key));
      },
      getSources: () => depth2dSources,
    };
    RT.parallax25d = parallax25dService;
    RT.depth2d = depth2dService;
    RT.camera = cameraService;

    // --- Event Bus central (avec relais P2P optionnel) ---
    const hostEventListeners = new Map();
    function emitHostEvent(eventName, payload, opts = null) {
      const ev = String(eventName || "").trim();
      if (!ev) return;
      const set = hostEventListeners.get(ev);
      if (set) {
        for (const fn of Array.from(set)) {
          try { fn(payload, ev); } catch (err) { console.error(`[HostEvent ${ev}]`, err); }
        }
      }
      const p2pBus = hostServicesMap.get("p2p") || (typeof window !== "undefined" ? window.AssemblageP2PBus : null);
      if (opts && opts.p2p && p2pBus && typeof p2pBus.emit === "function") {
        try { p2pBus.emit(`host:${ev}`, payload); } catch (_e) {}
      }
    }
    function onHostEvent(eventName, fn) {
      const ev = String(eventName || "").trim();
      if (!ev || typeof fn !== "function") return () => {};
      if (!hostEventListeners.has(ev)) hostEventListeners.set(ev, new Set());
      hostEventListeners.get(ev).add(fn);
      return () => {
        const set = hostEventListeners.get(ev);
        if (set) {
          set.delete(fn);
          if (set.size === 0) hostEventListeners.delete(ev);
        }
      };
    }

    // --- Registre de services inter-extensions ---
    const hostServicesMap = new Map();
    hostServicesMap.set("parallax25d", parallax25dService);
    hostServicesMap.set("depth2d", depth2dService);
    hostServicesMap.set("camera", cameraService);

    // --- Registre générique d'entités du monde ---
    const worldEntitiesMap = new Map();
    const usedActorMods = new Set();
    let nextWorldEntityId = 1;
    const worldEntities = {
      spawn(def, ownerKey = "") {
        if (!def || typeof def !== "object") return null;
        const id = String(def.id || `ent_${nextWorldEntityId++}`);
        const ent = Object.assign({
          id,
          owner: ownerKey,
          x: 0,
          y: 0,
          z: 0,
          radius: 18,
          solid: false,
          damageable: false,
          hp: 100,
          maxHp: 100,
          tags: [],
          billboard25d: true,
          dead: false,
        }, def, { id, owner: ownerKey });
        worldEntitiesMap.set(id, ent);
        return ent;
      },
      remove(id) {
        return worldEntitiesMap.delete(String(id));
      },
      get(id) {
        return worldEntitiesMap.get(String(id)) || null;
      },
      removeByOwner(ownerKey) {
        for (const [id, ent] of Array.from(worldEntitiesMap.entries())) {
          if (ent.owner === ownerKey) worldEntitiesMap.delete(id);
        }
      },
      query(opts = null) {
        const q = opts || {};
        const res = [];
        const hasPos = Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.radius);
        for (const ent of worldEntitiesMap.values()) {
          if (ent.dead) continue;
          if (q.tag && !itemMatchesTag(ent, q.tag)) continue;
          if (q.damageable && !ent.damageable) continue;
          if (hasPos) {
            const d = Math.hypot(ent.x - q.x, ent.y - q.y);
            if (d > q.radius + (ent.radius || 0)) continue;
          }
          res.push(ent);
        }
        return res;
      },
      damageAt(wx, wy, radius, dmg, opts = null) {
        let hitCount = 0;
        const isRemote = Boolean(opts && opts.remote);
        const kx = Number(opts?.knockX ?? opts?.kx ?? 0);
        const ky = Number(opts?.knockY ?? opts?.ky ?? 0);
        const targets = worldEntities.query({ x: wx, y: wy, radius, damageable: true, tag: opts?.tag || "" });
        for (const ent of targets) {
          if (opts && opts.excludeOwner && ent.owner === opts.excludeOwner) continue;
          hitCount++;
          if (typeof ent.onDamage === "function") {
            try { ent.onDamage(dmg, opts || {}, ent); } catch (e) { console.error(e); }
          } else {
            ent.hp = Math.max(0, (Number(ent.hp) || 0) - Number(dmg || 0));
            if (ent.hp <= 0) {
              ent.dead = true;
              if (typeof ent.onDeath === "function") {
                try { ent.onDeath(opts || {}, ent); } catch (e) { console.error(e); }
              }
              worldEntitiesMap.delete(ent.id);
            }
          }
          emitHostEvent("actor:damaged", {
            kind: ent.actorId || "entity",
            actorId: ent.actorId || "",
            entityId: ent.id,
            x: ent.x,
            y: ent.y,
            dmg: Number(dmg || 0),
            kx,
            ky,
            killed: Boolean(ent.dead || ent.hp <= 0),
            remote: isRemote,
          });
        }
        return hitCount;
      },
      updateAll(dt, timeSec) {
        for (const [id, ent] of Array.from(worldEntitiesMap.entries())) {
          if (ent.dead) { worldEntitiesMap.delete(id); continue; }
          if (typeof ent.update === "function") {
            try { ent.update(dt, timeSec, ent); } catch (e) { console.error(`[WorldEntity ${id}]`, e); }
          }
        }
        if (usedActorMods.size > 0) {
          const env = getBiomeGeneratorEnv(timeSec);
          for (const mod of usedActorMods) {
            if (typeof mod.updateEffects === "function" && mod._lastEffectsTick !== timeSec) {
              mod._lastEffectsTick = timeSec;
              try { mod.updateEffects(dt, env); } catch (e) { console.error("[ActorEffects update]", e); }
            }
          }
        }
      },
      collect2D(push2D) {
        if (typeof push2D !== "function" || worldEntitiesMap.size === 0) return;
        for (const ent of worldEntitiesMap.values()) {
          if (ent.dead) continue;
          if (typeof ent.draw === "function") {
            push2D(ent.y, (ctxRef, timeSec) => {
              try { ent.draw(ctxRef, timeSec, ent); } catch (e) { console.error(e); }
            }, ent.x);
          } else if (ent.visualId && window.AssemblageVisuals) {
            push2D(ent.y, (ctxRef) => {
              window.AssemblageVisuals.drawVisual(ctxRef, ent.visualId, ent.x, ent.y, { scale: ent.scale || 1, tint: ent.tint || "" });
            }, ent.x);
          }
        }
      },
      drawEffects2D(ctxRef, timeSec) {
        if (usedActorMods.size === 0 || parallax25dService.isActive()) return;
        const env = getBiomeGeneratorEnv(timeSec);
        for (const mod of usedActorMods) {
          if (typeof mod.drawEffects === "function" && mod._lastEffectsDraw !== timeSec) {
            mod._lastEffectsDraw = timeSec;
            try { mod.drawEffects(ctxRef, env); } catch (e) { console.error("[ActorEffects draw]", e); }
          }
        }
      },
      drawAll(ctxRef, timeSec) {
        if (worldEntitiesMap.size === 0 && usedActorMods.size === 0) return;
        const is25d = parallax25dService.isActive();
        const sorted = [];
        for (const ent of worldEntitiesMap.values()) {
          if (ent.dead || (is25d && ent.billboard25d)) continue;
          sorted.push(ent);
        }
        sorted.sort((a, b) => (Number(a.y) || 0) - (Number(b.y) || 0));
        for (let i = 0; i < sorted.length; i++) {
          const ent = sorted[i];
          if (typeof ent.draw === "function") {
            try { ent.draw(ctxRef, timeSec, ent); } catch (e) { console.error(e); }
          } else if (ent.visualId && window.AssemblageVisuals) {
            window.AssemblageVisuals.drawVisual(ctxRef, ent.visualId, ent.x, ent.y, { scale: ent.scale || 1, tint: ent.tint || "" });
          }
        }
        if (!is25d && usedActorMods.size > 0) {
          const env = getBiomeGeneratorEnv(timeSec);
          for (const mod of usedActorMods) {
            if (typeof mod.drawEffects === "function" && mod._lastEffectsDraw !== timeSec) {
              mod._lastEffectsDraw = timeSec;
              try { mod.drawEffects(ctxRef, env); } catch (e) { console.error("[ActorEffects draw]", e); }
            }
          }
        }
      },
    };

    // --- API Acteurs (Archétypes + Surcharges par biome + Spawn procédural par chunk) ---
    const actorKillsById = new Map();
    function getActorList() {
      const actorsData = getActorsData();
      return Array.isArray(actorsData?.actors) ? actorsData.actors : [];
    }
    function getActorArchetype(actorId) {
      const target = String(actorId || "").trim();
      return getActorList().find((a) => a && a.id === target) || null;
    }
    function resolveActorForBiome(archetype, biomeId) {
      if (!archetype) return null;
      const spawns = Array.isArray(archetype.biomeSpawns) ? archetype.biomeSpawns : [];
      const bid = String(biomeId || getActiveBiomeId() || "");
      const sp = spawns.find((s) => s && s.biome === bid) || spawns.find((s) => s && s.biome === "all") || null;
      const ov = (sp && sp.overrides && typeof sp.overrides === "object") ? sp.overrides : {};
      return Object.assign({}, archetype, ov, {
        _density: sp ? Number(sp.density ?? 1.0) : 1.0,
        _enabled: sp ? (sp.enabled !== false) : true,
        _overrides: ov,
      });
    }
    function recordActorKill(actorId, wx, wy, opts = null) {
      const aid = String(actorId || "").trim();
      if (!aid) return;
      actorKillsById.set(aid, (actorKillsById.get(aid) || 0) + 1);
      markAutosaveDirty();
      const arch = getActorArchetype(aid);
      const eff = arch ? resolveActorForBiome(arch, opts?.biomeId || getActiveBiomeId()) : null;
      const tags = Array.isArray(opts?.tags) ? opts.tags : (Array.isArray(eff?.tags) ? eff.tags.slice() : []);
      emitHostEvent("actor:killed", {
        actorId: aid,
        entityId: String(opts?.entityId || ""),
        x: Number(wx) || 0,
        y: Number(wy) || 0,
        tags,
      });
      if (!(opts && opts.skipLoot)) {
        if (typeof onMobKilledReward === "function") {
          onMobKilledReward(aid, eff, { biomeId: opts?.biomeId || getActiveBiomeId(), x: wx, y: wy, tags });
        } else if (eff) {
          const lootRef = String(eff.lootElementId || "").trim();
          const chance = Number(eff.lootChance ?? 0.5);
          if (lootRef && Math.random() <= chance) {
            const elementsById = getElementsById();
            let dropId = "";
            if (lootRef.startsWith("#")) {
              const cands = hostTagsApi.getElementsByTag(lootRef.replace(/^#+/, ""));
              if (cands.length > 0) dropId = cands[Math.floor(Math.random() * cands.length)].id;
            } else if (elementsById.has(lootRef)) {
              dropId = lootRef;
            }
            if (dropId) {
              addItem(dropId, 1);
              const el = elementsById.get(dropId);
              if (el) showToast(`✨ Butin : +1 ${el.icon} ${el.name}`);
            }
          }
        }
      }
      syncUnlockedExtensions(false);
    }

    const hostActorsApi = {
      all: () => getActorList().slice(),
      get: (id) => getActorArchetype(id),
      recordKill: (actorId, wx, wy, opts = null) => recordActorKill(actorId, wx, wy, opts),
      getLiveCreatures() {
        const out = [];
        const activeGen = getActiveBiomeGenerator();
        if (activeGen && typeof activeGen.getCreatures === "function") {
          const genList = activeGen.getCreatures() || [];
          for (const c of genList) out.push(c);
        }
        for (const ent of worldEntitiesMap.values()) {
          if (!ent || ent.dead || !ent.damageable) continue;
          out.push({
            kind: ent.actorId || "entity",
            actorId: ent.actorId || "",
            entityId: ent.id,
            isWorldEntity: true,
            ref: ent,
            x: ent.x,
            y: ent.y,
            r: Number(ent.radius) || 18,
            hp: Number(ent.hp ?? 30),
            maxHp: Number(ent.maxHp ?? 30),
            hostile: ent.faction === "hostile",
          });
        }
        return out;
      },
      damageCreature(creature, dmg, knockX = 0, knockY = 0, opts = null) {
        if (!creature) return { hit: false, killed: false };
        const isRemote = Boolean(opts && opts.remote);
        if (creature.isWorldEntity || creature.entityId) {
          const ent = creature.ref || worldEntitiesMap.get(String(creature.entityId || ""));
          if (!ent || ent.dead) return { hit: false, killed: false };
          const info = { knockX, knockY, kx: knockX, ky: knockY, remote: isRemote, skipLoot: isRemote };
          if (typeof ent.onDamage === "function") {
            try { ent.onDamage(dmg, info, ent); } catch (e) { console.error(e); }
          } else {
            const kLen = Math.hypot(knockX, knockY);
            if (kLen > 0.001) {
              ent.x += (knockX / kLen) * 14;
              ent.y += (knockY / kLen) * 14;
            }
            ent.hp = Math.max(0, (Number(ent.hp) || 0) - Number(dmg || 0));
            if (ent.hp <= 0) {
              ent.dead = true;
              if (typeof ent.onDeath === "function") {
                try { ent.onDeath(info, ent); } catch (e) { console.error(e); }
              }
              worldEntitiesMap.delete(ent.id);
            }
          }
          const killed = Boolean(ent.dead || ent.hp <= 0);
          emitHostEvent("actor:damaged", {
            kind: ent.actorId || "entity",
            actorId: ent.actorId || "",
            entityId: ent.id,
            x: ent.x,
            y: ent.y,
            dmg: Number(dmg || 0),
            kx: knockX,
            ky: knockY,
            killed,
            remote: isRemote,
          });
          return { hit: true, killed };
        }
        const activeGen = getActiveBiomeGenerator();
        if (activeGen && typeof activeGen.damageCreature === "function") {
          return activeGen.damageCreature(creature, dmg, knockX, knockY, opts);
        }
        return { hit: false, killed: false };
      },
      deflectProjectilesAt(wx, wy, radius) {
        let count = 0;
        const activeGen = getActiveBiomeGenerator();
        const handledMods = new Set();
        if (activeGen && typeof activeGen.deflectProjectilesAt === "function") {
          count += Number(activeGen.deflectProjectilesAt(wx, wy, radius)) || 0;
          if (Array.isArray(activeGen.nativeActorIds)) {
            for (const nid of activeGen.nativeActorIds) {
              const m = getActorModule(nid);
              if (m) handledMods.add(m);
            }
          }
        }
        const reg = window.AssemblageActors || {};
        for (const [key, mod] of Object.entries(reg)) {
          if (key === "utils" || !mod || handledMods.has(mod)) continue;
          if (typeof mod.deflectProjectilesAt === "function") {
            handledMods.add(mod);
            count += Number(mod.deflectProjectilesAt(wx, wy, radius)) || 0;
          }
        }
        return count;
      },
      getForBiome: (biomeId) => {
        const bid = String(biomeId || getActiveBiomeId() || "");
        const out = [];
        for (const a of getActorList()) {
          const spawns = Array.isArray(a.biomeSpawns) ? a.biomeSpawns : [];
          const hasMatch = spawns.some((s) => s && (s.biome === bid || s.biome === "all"));
          if (hasMatch) out.push(resolveActorForBiome(a, bid));
        }
        return out;
      },
      getByTag: (tagId) => getActorList().filter((a) => itemMatchesTag(a, tagId)),
      getKilledCount: (idOrTag) => {
        const raw = String(idOrTag || "").trim();
        if (!raw) return 0;
        if (raw.startsWith("#")) {
          const tid = raw.replace(/^#+/, "").trim();
          let sum = 0;
          for (const [aid, cnt] of actorKillsById.entries()) {
            const arch = getActorArchetype(aid);
            if (arch && itemMatchesTag(arch, tid)) sum += cnt;
          }
          return sum;
        }
        if (actorKillsById.has(raw)) return actorKillsById.get(raw) || 0;
        let sum = 0;
        for (const [aid, cnt] of actorKillsById.entries()) {
          const arch = getActorArchetype(aid);
          if (arch && itemMatchesTag(arch, raw)) sum += cnt;
        }
        return sum;
      },
      spawnFromArchetype(actorId, wx, wy, opts = {}) {
        const arch = getActorArchetype(actorId);
        if (!arch) return null;
        const eff = Object.assign({}, resolveActorForBiome(arch, opts.biomeId || getActiveBiomeId()), opts.overrides || {});
        const maxHp = Math.max(1, Number(eff.hp ?? 60));
        const spd = Math.max(0, Number(eff.speed ?? 95));
        const aggro = Math.max(0, Number(eff.aggroRadius ?? 260));
        const beh = String(eff.behavior || "wander");
        const scriptKey = String(eff.script || "").trim();
        const actorMod = scriptKey ? getActorModule(scriptKey) : null;

        const handleDeath = (info, self) => {
          recordActorKill(arch.id, self.x, self.y, {
            entityId: self.id,
            tags: self.tags,
            biomeId: opts.biomeId || getActiveBiomeId(),
            skipLoot: Boolean(info && (info.skipLoot || info.remote)),
          });
        };

        if (actorMod && typeof actorMod.create === "function" && typeof actorMod.updateOne === "function" && typeof actorMod.drawOne === "function") {
          usedActorMods.add(actorMod);
          const actorState = actorMod.create(Number(wx) || 0, Number(wy) || 0, Math.random, eff);
          const ent = worldEntities.spawn({
            actorId: arch.id,
            name: eff.name || arch.id,
            icon: eff.icon || "👾",
            faction: eff.faction || "neutral",
            behavior: beh,
            x: actorState.x,
            y: actorState.y,
            radius: Number(eff.radius || 22) * Number(eff.scale || 1),
            scale: Number(eff.scale || 1),
            tint: eff.tint || "#73fad1",
            damageable: eff.faction !== "ambient" || Boolean(opts.damageable),
            hp: actorState.hp ?? maxHp,
            maxHp: actorState.maxHp ?? maxHp,
            tags: Array.isArray(eff.tags) ? eff.tags.slice() : [],
            _actorMod: actorMod,
            _actorState: actorState,
            update(dt, timeSec, self) {
              const env = getBiomeGeneratorEnv(timeSec);
              actorMod.updateOne(self._actorState, dt, timeSec, env, eff);
              if (typeof actorMod.updateEffects === "function" && actorMod._lastEffectsTick !== timeSec) {
                actorMod._lastEffectsTick = timeSec;
                actorMod.updateEffects(dt, env);
              }
              self.x = self._actorState.x;
              self.y = self._actorState.y;
              self.hp = self._actorState.hp;
              self.maxHp = self._actorState.maxHp;
            },
            draw(ctxRef, timeSec, self) {
              const env = getBiomeGeneratorEnv(timeSec);
              actorMod.drawOne(ctxRef, self._actorState, timeSec, env);
              if (typeof actorMod.drawEffects === "function" && actorMod._lastEffectsDraw !== timeSec) {
                actorMod._lastEffectsDraw = timeSec;
                actorMod.drawEffects(ctxRef, env);
              }
            },
            onDamage(dmg, info, self) {
              const kx = Number(info?.knockX || 0);
              const ky = Number(info?.knockY || 0);
              const res = typeof actorMod.applyDamageToOne === "function"
                ? actorMod.applyDamageToOne(self._actorState, Number(dmg || 0), kx, ky)
                : { hit: true, killed: (self._actorState.hp = Math.max(0, self._actorState.hp - Number(dmg || 0))) <= 0 };
              self.hp = self._actorState.hp;
              if (res.killed || self.hp <= 0) {
                self.dead = true;
                handleDeath(info, self);
                worldEntitiesMap.delete(self.id);
              }
            },
            onDeath: handleDeath,
          }, String(opts.owner || "__actors_runtime__"));
          ensureCustomActors25DCollector();
          return ent;
        }

        const ent = worldEntities.spawn({
          actorId: arch.id,
          name: eff.name || arch.id,
          icon: eff.icon || "👾",
          faction: eff.faction || "neutral",
          behavior: beh,
          x: Number(wx) || 0,
          y: Number(wy) || 0,
          vx: 0,
          vy: 0,
          wanderAngle: Math.random() * Math.PI * 2,
          wanderTimer: 1 + Math.random() * 2,
          radius: Number(eff.radius || 22) * Number(eff.scale || 1),
          scale: Number(eff.scale || 1),
          tint: eff.tint || "#73fad1",
          visualId: eff.visualId || "",
          animationId: eff.animationId || "",
          damageable: eff.faction !== "ambient" || Boolean(opts.damageable),
          hp: maxHp,
          maxHp,
          tags: Array.isArray(eff.tags) ? eff.tags.slice() : [],
          update(dt, _t, self) {
            const alien = getAlien();
            const dx = alien.x - self.x;
            const dy = alien.y - self.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            if (beh === "chase" && dist <= aggro && dist > self.radius + 14) {
              self.x += (dx / dist) * spd * dt;
              self.y += (dy / dist) * spd * dt;
            } else if (beh === "flee" && dist <= aggro) {
              self.x -= (dx / dist) * spd * dt;
              self.y -= (dy / dist) * spd * dt;
            } else if (beh === "companion" && dist > 68) {
              self.x += (dx / dist) * spd * dt;
              self.y += (dy / dist) * spd * dt;
            } else if ((beh === "wander" || beh === "swarm") && spd > 0) {
              self.wanderTimer -= dt;
              if (self.wanderTimer <= 0) {
                self.wanderAngle += (Math.random() - 0.5) * 2.2;
                self.wanderTimer = 1.2 + Math.random() * 2.5;
              }
              self.x += Math.cos(self.wanderAngle) * spd * 0.45 * dt;
              self.y += Math.sin(self.wanderAngle) * spd * 0.45 * dt;
            }
          },
          draw(ctxRef, timeSec, self) {
            let drawn = false;
            if (self.animationId && window.AssemblageVisuals) {
              drawn = Boolean(window.AssemblageVisuals.drawAnimation(ctxRef, self.animationId, self.x, self.y, timeSec || 0, { scale: self.scale, tint: self.tint }));
            }
            if (!drawn && self.visualId && window.AssemblageVisuals) {
              drawn = Boolean(window.AssemblageVisuals.drawVisual(ctxRef, self.visualId, self.x, self.y, { scale: self.scale, tint: self.tint }));
            }
            if (!drawn) {
              ctxRef.save();
              ctxRef.beginPath();
              ctxRef.arc(self.x, self.y, self.radius, 0, Math.PI * 2);
              ctxRef.fillStyle = self.tint || "#73fad1";
              ctxRef.globalAlpha = 0.28;
              ctxRef.fill();
              ctxRef.globalAlpha = 0.92;
              ctxRef.strokeStyle = self.tint || "#73fad1";
              ctxRef.lineWidth = 2;
              ctxRef.stroke();
              ctxRef.font = `${Math.round(self.radius * 1.15)}px sans-serif`;
              ctxRef.textAlign = "center";
              ctxRef.textBaseline = "middle";
              ctxRef.fillText(self.icon || "👾", self.x, self.y + 1);
              ctxRef.restore();
            }
            if (self.damageable && self.hp < self.maxHp) {
              const bw = Math.max(28, self.radius * 1.8);
              const bx = self.x - bw * 0.5;
              const by = self.y - self.radius - 10;
              ctxRef.fillStyle = "rgba(0,0,0,0.65)";
              ctxRef.fillRect(bx, by, bw, 5);
              ctxRef.fillStyle = "#ff6e7a";
              ctxRef.fillRect(bx, by, bw * Math.max(0, self.hp / self.maxHp), 5);
            }
          },
          onDeath: handleDeath,
        }, String(opts.owner || "__actors_runtime__"));
        return ent;
      },
    };

    let customActors25DAttached = false;
    function ensureCustomActors25DCollector() {
      if (customActors25DAttached || typeof window === "undefined") return;
      customActors25DAttached = true;
      parallax25dService.registerSource("__custom_actors_25d__", (push) => {
        const env = getBiomeGeneratorEnv();
        const U = (window.AssemblageActors && window.AssemblageActors.utils) || null;
        const bounds = U && U.getViewBounds ? U.getViewBounds(env, 240) : null;
        const activeMods = new Set(usedActorMods);
        for (const ent of worldEntitiesMap.values()) {
          if (ent.dead || !ent._actorMod || !ent._actorState) continue;
          const mod = ent._actorMod;
          activeMods.add(mod);
          if (typeof mod.draw25D !== "function") continue;
          if (bounds && U && U.isPointVisible && !U.isPointVisible(ent.x, ent.y, bounds, (ent.radius || 30) + 60)) continue;
          const st = ent._actorState;
          push(ent.y, (ctx, projectPoint, eased, timeSec) => mod.draw25D(ctx, st, projectPoint, eased, timeSec, env), ent.x);
        }
        for (const mod of activeMods) {
          if (typeof mod.collect25DEffects === "function") {
            mod.collect25DEffects(push, bounds);
          }
        }
      });
    }

    const spawnedActorChunkKeys = new Set();

    function hashActorChunkSeed(worldSeed, cx, cy, strId) {
      let h = (Math.imul(worldSeed | 0, 374761393) ^ Math.imul(cx | 0, 668265263) ^ Math.imul(cy | 0, 2147483647)) >>> 0;
      for (let i = 0; i < strId.length; i++) {
        h = Math.imul(h ^ strId.charCodeAt(i), 16777619) >>> 0;
      }
      return h || 1;
    }

    function makeActorChunkRng(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function spawnActorsForChunk(cx, cy) {
      const chunkKey = `${cx},${cy}`;
      if (spawnedActorChunkKeys.has(chunkKey)) return;
      spawnedActorChunkKeys.add(chunkKey);
      const activeBiomeId = getActiveBiomeId();
      const biomeActors = hostActorsApi.getForBiome(activeBiomeId);
      if (!biomeActors.length) return;
      const ox = cx * CHUNK_SIZE;
      const oy = cy * CHUNK_SIZE;
      const ownerTag = `__actors_chunk_${chunkKey}`;
      const placed = [];

      // Évite de dupliquer les acteurs déjà simulés nativement par le générateur du biome actif
      const activeGenObj = getActiveBiomeGenerator();
      const envNow = getBiomeGeneratorEnv();
      const shipX = Number(envNow?.shipX || 0);
      const shipY = Number(envNow?.shipY || 0);
      let effectiveBiomeId = activeBiomeId;
      if (activeGenObj && typeof activeGenObj.getLocalBiomeIdAt === "function") {
        effectiveBiomeId = activeGenObj.getLocalBiomeIdAt(ox + CHUNK_SIZE * 0.5, oy + CHUNK_SIZE * 0.5, envNow) || activeBiomeId;
      }
      const effectiveActors = (effectiveBiomeId === activeBiomeId)
        ? biomeActors
        : hostActorsApi.getForBiome(effectiveBiomeId);
      const nativeActorIds = Array.isArray(activeGenObj?.nativeActorIds)
        ? new Set(activeGenObj.nativeActorIds)
        : null;
      const worldSeed = getWorldSeed();

      for (const eff of effectiveActors) {
        if (!eff || !eff.id || eff._enabled === false) continue;
        if (nativeActorIds && nativeActorIds.has(eff.id)) continue;
        if (eff.script && !getActorModule(eff.script)) {
          ensureActorScriptLoaded(eff.script).then((mod) => {
            if (mod && spawnedActorChunkKeys.has(chunkKey)) {
              unloadActorsForChunk(chunkKey);
              spawnActorsForChunk(cx, cy);
            }
          });
          continue;
        }
        const density = Math.max(0, Number(eff._density ?? 1.0));
        if (density <= 0.01) continue;
        const rng = makeActorChunkRng(hashActorChunkSeed(worldSeed, cx, cy, `${effectiveBiomeId}:${eff.id}`));
        const baseCount = Math.floor(density);
        const frac = density - baseCount;
        const targetCount = baseCount + (rng() < frac ? 1 : 0);
        const minSep = Math.max(24, Number(eff.minSeparation || 56));
        const pad = 48;

        for (let i = 0; i < targetCount; i++) {
          let px = 0, py = 0, ok = false;
          for (let attempt = 0; attempt < 8; attempt++) {
            px = ox + pad + rng() * (CHUNK_SIZE - pad * 2);
            py = oy + pad + rng() * (CHUNK_SIZE - pad * 2);
            if (Math.hypot(px - shipX, py - shipY) < LANDING_CLEAR_RADIUS + 44) continue;
            if (placed.some((p) => Math.hypot(px - p.x, py - p.y) < minSep)) continue;
            ok = true;
            break;
          }
          if (!ok) continue;
          placed.push({ x: px, y: py });
          hostActorsApi.spawnFromArchetype(eff.id, px, py, { owner: ownerTag, biomeId: effectiveBiomeId });
        }
      }
    }

    function unloadActorsForChunk(chunkKey) {
      spawnedActorChunkKeys.delete(chunkKey);
      worldEntities.removeByOwner(`__actors_chunk_${chunkKey}`);
    }

    function clearAllChunkActors() {
      for (const ck of Array.from(spawnedActorChunkKeys)) {
        worldEntities.removeByOwner(`__actors_chunk_${ck}`);
      }
      spawnedActorChunkKeys.clear();
      for (const mod of usedActorMods) {
        if (typeof mod.reset === "function") {
          try { mod.reset(); } catch (_e) {}
        }
      }
      usedActorMods.clear();
    }

    function respawnAllLoadedChunkActors() {
      clearAllChunkActors();
      for (const ch of getChunks().values()) {
        spawnActorsForChunk(ch.cx, ch.cy);
      }
    }

    parallax25dService.registerSource("__host_world_entities__", (pushBillboard) => {
      for (const ent of worldEntitiesMap.values()) {
        if (ent.dead || !ent.billboard25d || (ent._actorMod && typeof ent._actorMod.draw25D === "function")) continue;
        if (typeof ent.draw !== "function" && !ent.visualId && !ent.animationId) continue;
        pushBillboard(ent.y, (ctxRef, projectPoint, _blend, timeSec) => {
          const pt = projectPoint(ent.x, ent.y, Number(ent.z || 0));
          if (typeof ent.drawBillboard === "function") {
            ent.drawBillboard(ctxRef, pt, timeSec, ent);
          } else if (ent.animationId && window.AssemblageVisuals && window.AssemblageVisuals.drawAnimation(ctxRef, ent.animationId, pt.x, pt.y, timeSec || 0, { scale: (ent.scale || 1) * pt.scale, tint: ent.tint || "" })) {
            // drawn via animation symbol
          } else if (ent.visualId && window.AssemblageVisuals && window.AssemblageVisuals.drawVisual(ctxRef, ent.visualId, pt.x, pt.y, { scale: (ent.scale || 1) * pt.scale, tint: ent.tint || "" })) {
            // drawn via vector visual
          } else if (typeof ent.draw === "function") {
            ctxRef.save();
            ctxRef.translate(pt.x, pt.y);
            ctxRef.scale(pt.scale, pt.scale);
            ctxRef.translate(-ent.x, -ent.y);
            ent.draw(ctxRef, timeSec, ent);
            ctxRef.restore();
          }
        }, ent.x);
      }
    });

    // --- Bus Audio central (WebAudio léger + mute Musique/Bruitages + ducking) ---
    const hostAudio = (() => {
      let audioCtx = null;
      let musicMuted = false;
      let sfxMuted = false;
      let masterVolume = 0.8;
      let ducked = false;
      const sfxCooldowns = new Map();
      try {
        const rawMusic = localStorage.getItem("assemblage_music_muted");
        const rawSfx = localStorage.getItem("assemblage_sfx_muted");
        if (rawMusic === null && rawSfx === null) {
          const legacyMuted = localStorage.getItem("assemblage_audio_muted") === "1";
          musicMuted = legacyMuted;
          sfxMuted = legacyMuted;
        } else {
          musicMuted = rawMusic === "1";
          sfxMuted = rawSfx === "1";
        }
      } catch (_e) {}

      function persistMuteFlags() {
        try {
          localStorage.setItem("assemblage_music_muted", musicMuted ? "1" : "0");
          localStorage.setItem("assemblage_sfx_muted", sfxMuted ? "1" : "0");
          localStorage.setItem("assemblage_audio_muted", (musicMuted && sfxMuted) ? "1" : "0");
        } catch (_e) {}
      }

      function ensureCtx(channel) {
        if (channel === "music" && musicMuted) return null;
        if (channel === "sfx" && sfxMuted) return null;
        if (!channel && musicMuted && sfxMuted) return null;
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          try {
            audioCtx = new AC({ latencyHint: "playback" });
          } catch (_e) {
            try { audioCtx = new AC(); } catch (_e2) { return null; }
          }
        }
        if (audioCtx && audioCtx.state === "suspended") {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      }

      function emitMuteSnapshot() {
        const muted = musicMuted && sfxMuted;
        emitHostEvent("audio:mute_changed", { muted, musicMuted, sfxMuted });
      }

      const apiObj = {
        isMuted: () => musicMuted && sfxMuted,
        isMusicMuted: () => musicMuted,
        isSfxMuted: () => sfxMuted,
        setMuted(v) {
          const flag = Boolean(v);
          musicMuted = flag;
          sfxMuted = flag;
          persistMuteFlags();
          emitHostEvent("audio:music_mute_changed", { muted: musicMuted });
          emitHostEvent("audio:sfx_mute_changed", { muted: sfxMuted });
          emitMuteSnapshot();
        },
        setMusicMuted(v) {
          musicMuted = Boolean(v);
          persistMuteFlags();
          emitHostEvent("audio:music_mute_changed", { muted: musicMuted });
          emitMuteSnapshot();
        },
        setSfxMuted(v) {
          sfxMuted = Boolean(v);
          persistMuteFlags();
          emitHostEvent("audio:sfx_mute_changed", { muted: sfxMuted });
          emitMuteSnapshot();
        },
        getContext: (opts) => ensureCtx(opts && opts.channel ? opts.channel : ""),
        setMasterVolume(v) { masterVolume = Math.max(0, Math.min(1, Number(v) || 0)); },
        getMasterVolume: () => masterVolume,
        setDucked(v) {
          const next = Boolean(v);
          if (ducked !== next) {
            ducked = next;
            emitHostEvent("audio:duck_changed", { ducked });
          }
        },
        isDucked: () => ducked,
        playTone(arg1, durationArg, typeArg, gainArg) {
          const ac = ensureCtx("sfx");
          if (!ac) return;
          let freq = 440;
          let duration = 0.12;
          let type = "sine";
          let gain = 0.18;
          if (arg1 && typeof arg1 === "object") {
            freq = Number(arg1.freq ?? 440);
            duration = Number(arg1.duration ?? 0.12);
            type = String(arg1.type || "sine");
            gain = Number(arg1.gain ?? 0.18);
          } else {
            if (arg1 !== undefined) freq = Number(arg1);
            if (durationArg !== undefined) duration = Number(durationArg);
            if (typeArg !== undefined) type = String(typeArg || "sine");
            if (gainArg !== undefined) gain = Number(gainArg);
          }
          if (!Number.isFinite(freq) || freq <= 0) freq = 440;
          if (!Number.isFinite(duration) || duration <= 0) duration = 0.12;
          if (!Number.isFinite(gain)) gain = 0.18;
          const vol = masterVolume * (ducked ? 0.25 : 1) * gain;
          if (vol <= 0.001) return;
          const now = ac.currentTime;
          const safeDur = Math.max(0.025, duration);
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(vol, now + Math.min(0.008, safeDur * 0.25));
          g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);
          g.gain.linearRampToValueAtTime(0, now + safeDur + 0.008);
          osc.connect(g);
          g.connect(ac.destination);
          osc.onended = () => {
            try { osc.disconnect(); } catch (_e) {}
            try { g.disconnect(); } catch (_e) {}
          };
          osc.start(now);
          osc.stop(now + safeDur + 0.015);
        },
        playSfx(kind, opts = {}) {
          const ac = ensureCtx("sfx");
          if (!ac) return;
          const k = String(kind || "");
          if (!k) return;
          const nowMs = Date.now();
          const minGap = k === "step" ? 190 : (k === "hit" ? 65 : (k === "dialogue_blip" ? 90 : 45));
          const prevMs = sfxCooldowns.get(k) || 0;
          if ((nowMs - prevMs) < minGap) return;
          sfxCooldowns.set(k, nowMs);

          const scaleVol = masterVolume * (ducked ? 0.35 : 1);
          if (scaleVol <= 0.002) return;
          const t0 = ac.currentTime;

          const sfxTone = (fStart, fEnd, dur, type, vol, delay = 0) => {
            try {
              const t = t0 + delay;
              const osc = ac.createOscillator();
              const g = ac.createGain();
              osc.type = type || "sine";
              osc.frequency.setValueAtTime(Math.max(32, fStart), t);
              if (fEnd && fEnd !== fStart) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(32, fEnd), t + dur);
              }
              const peak = Math.max(0.001, vol * scaleVol);
              g.gain.setValueAtTime(0.0001, t);
              g.gain.linearRampToValueAtTime(peak, t + Math.min(0.012, dur * 0.25));
              g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
              g.gain.linearRampToValueAtTime(0, t + dur + 0.01);
              osc.connect(g);
              g.connect(ac.destination);
              osc.onended = () => {
                try { osc.disconnect(); } catch (_e) {}
                try { g.disconnect(); } catch (_e) {}
              };
              osc.start(t);
              osc.stop(t + dur + 0.02);
            } catch (_e) {}
          };

          const sfxNoise = (dur, filterFreq, q, vol, delay = 0) => {
            try {
              const t = t0 + delay;
              const len = Math.max(128, Math.floor(ac.sampleRate * dur));
              const buf = ac.createBuffer(1, len, ac.sampleRate);
              const d = buf.getChannelData(0);
              for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
              const src = ac.createBufferSource();
              src.buffer = buf;
              const flt = ac.createBiquadFilter();
              flt.type = "bandpass";
              flt.frequency.setValueAtTime(filterFreq || 1200, t);
              flt.Q.setValueAtTime(q || 1.4, t);
              const g = ac.createGain();
              const peak = Math.max(0.001, vol * scaleVol);
              g.gain.setValueAtTime(0.0001, t);
              g.gain.linearRampToValueAtTime(peak, t + Math.min(0.006, dur * 0.2));
              g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
              g.gain.linearRampToValueAtTime(0, t + dur + 0.01);
              src.connect(flt);
              flt.connect(g);
              g.connect(ac.destination);
              src.onended = () => {
                try { src.disconnect(); } catch (_e) {}
                try { flt.disconnect(); } catch (_e) {}
                try { g.disconnect(); } catch (_e) {}
              };
              src.start(t);
            } catch (_e) {}
          };

          if (k === "pickup") {
            const jitter = 0.96 + Math.random() * 0.08;
            sfxTone(540 * jitter, 820 * jitter, 0.085, "sine", 0.095, 0);
            sfxTone(820 * jitter, 1180 * jitter, 0.09, "triangle", 0.06, 0.045);
          } else if (k === "pickup_new") {
            sfxTone(587.33, 880, 0.11, "sine", 0.10, 0);
            sfxTone(880, 1318.5, 0.14, "triangle", 0.085, 0.06);
            sfxTone(1318.5, 1760, 0.18, "sine", 0.07, 0.12);
          } else if (k === "step") {
            const bid = String(opts.biomeId || "");
            const j = 0.92 + Math.random() * 0.16;
            if (bid === "toundra_glaciaire") {
              sfxNoise(0.045, 2400 * j, 2.2, 0.022);
              sfxTone(980 * j, 620 * j, 0.032, "sine", 0.014);
            } else if (bid === "marais") {
              sfxTone(210 * j, 340 * j, 0.045, "sine", 0.022);
              sfxNoise(0.04, 720 * j, 1.5, 0.018);
            } else if (bid === "caldeira_magma" || bid === "desert_ionique") {
              sfxNoise(0.042, 1100 * j, 1.2, 0.024);
              sfxTone(145 * j, 82 * j, 0.038, "triangle", 0.018);
            } else {
              sfxTone(165 * j, 96 * j, 0.038, "sine", 0.022);
              sfxNoise(0.032, 900 * j, 1.1, 0.014);
            }
          } else if (k === "slot_place") {
            sfxTone(380, 660, 0.075, "triangle", 0.085, 0);
            sfxTone(760, 960, 0.06, "sine", 0.055, 0.03);
          } else if (k === "slot_clear") {
            sfxTone(520, 290, 0.07, "sine", 0.07, 0);
          } else if (k === "craft_ok") {
            sfxTone(440, 659.25, 0.10, "triangle", 0.095, 0);
            sfxTone(659.25, 880, 0.14, "sine", 0.085, 0.065);
          } else if (k === "craft_new") {
            sfxTone(523.25, 659.25, 0.10, "triangle", 0.10, 0);
            sfxTone(659.25, 987.77, 0.12, "triangle", 0.095, 0.065);
            sfxTone(987.77, 1567.98, 0.22, "sine", 0.09, 0.13);
          } else if (k === "craft_fail") {
            sfxTone(230, 150, 0.11, "sawtooth", 0.065, 0);
            sfxTone(165, 110, 0.13, "triangle", 0.06, 0.07);
            emitHostEvent("audio:glitch", { source: "craft_fail", intensity: 0.45, duration: 0.15 });
          } else if (k === "glitch") {
            sfxTone(190, 82, 0.09, "sawtooth", 0.065, 0);
            sfxNoise(0.11, 1850, 1.4, 0.055, 0.01);
            emitHostEvent("audio:glitch", {
              source: String(opts.source || "sfx_glitch"),
              intensity: Number(opts.intensity) || 0.72,
              duration: Number(opts.duration) || 0.18,
            });
          } else if (k === "ui_click") {
            sfxTone(620, 740, 0.045, "sine", 0.055, 0);
          } else if (k === "ui_open") {
            sfxTone(340, 620, 0.095, "sine", 0.075, 0);
            sfxTone(520, 880, 0.08, "triangle", 0.045, 0.035);
          } else if (k === "ui_close") {
            sfxTone(560, 310, 0.085, "sine", 0.068, 0);
          } else if (k === "ui_toggle") {
            const on = opts.on !== false;
            sfxTone(on ? 460 : 540, on ? 720 : 360, 0.06, "triangle", 0.07, 0);
          } else if (k === "save_ok") {
            sfxTone(660, 880, 0.075, "sine", 0.07, 0);
            sfxTone(880, 1174.66, 0.11, "sine", 0.065, 0.06);
          } else if (k === "teleport") {
            sfxTone(240, 1280, 0.28, "sine", 0.095, 0);
            sfxTone(480, 1760, 0.24, "triangle", 0.06, 0.04);
            sfxNoise(0.22, 1800, 2.0, 0.04, 0.02);
          } else if (k === "dialogue_blip") {
            const j = 0.90 + Math.random() * 0.22;
            sfxTone(420 * j, 580 * j, 0.055, "sine", 0.05, 0);
          } else if (k === "ui_confirm") {
            sfxTone(520, 780, 0.07, "triangle", 0.07, 0);
          } else if (k === "hit") {
            sfxTone(210, 72, 0.095, "sawtooth", 0.09, 0);
            sfxNoise(0.06, 950, 1.2, 0.045, 0);
          } else if (k === "kill") {
            sfxTone(340, 120, 0.12, "triangle", 0.09, 0);
            sfxTone(520, 920, 0.11, "sine", 0.065, 0.045);
          } else if (k === "anchor_ping") {
            sfxTone(740, 1110, 0.14, "sine", 0.085, 0);
            sfxTone(1110, 1480, 0.20, "triangle", 0.065, 0.08);
          }
        },
        playUrl(url, volume = 1.0) {
          if (sfxMuted || !url) return null;
          try {
            const a = new Audio(url);
            a.volume = Math.max(0, Math.min(1, masterVolume * (ducked ? 0.25 : 1) * volume));
            a.play().catch(() => {});
            return a;
          } catch (_e) { return null; }
        },
        suspend() {
          if (audioCtx && audioCtx.state === "running") {
            try { audioCtx.suspend().catch(() => {}); } catch (_e) {}
          }
        },
        resume() {
          if (!(musicMuted && sfxMuted) && audioCtx && audioCtx.state === "suspended") {
            try { audioCtx.resume().catch(() => {}); } catch (_e) {}
          }
        },
      };
      window.AssemblageRuntime.hostAudio = apiObj;

      // Bruitages automatiques sur les événements gameplay du Host v2
      onHostEvent("element:collected", (p) => apiObj.playSfx(p && p.isNew ? "pickup_new" : "pickup"));
      onHostEvent("element:crafted", (p) => apiObj.playSfx(p && p.isNew ? "craft_new" : "craft_ok"));
      onHostEvent("element:craft_failed", () => apiObj.playSfx("craft_fail"));
      onHostEvent("actor:damaged", () => apiObj.playSfx("hit"));
      onHostEvent("actor:killed", () => apiObj.playSfx("kill"));
      onHostEvent("ship:entered", () => apiObj.playSfx("ui_open"));
      onHostEvent("ship:exited", () => apiObj.playSfx("ui_close"));
      onHostEvent("dialogue:node", () => apiObj.playSfx("dialogue_blip"));
      onHostEvent("dialogue:choice", () => apiObj.playSfx("ui_confirm"));
      onHostEvent("anchor_discovered", () => apiObj.playSfx("anchor_ping"));

      return apiObj;
    })();

    // --- Slots HUD centralisés ---
    const hudSlotsMap = new Map();
    function getOrCreateHudSlot(slotName) {
      const key = String(slotName || "top-left");
      if (hudSlotsMap.has(key)) return hudSlotsMap.get(key);
      const el = document.createElement("div");
      el.dataset.assemblageHudSlot = key;
      const baseStyle = "position:fixed;z-index:35;display:flex;flex-direction:column;gap:8px;pointer-events:none;";
      const posStyles = {
        "top-left": "top:var(--settings-safe-top,max(66px,calc(env(safe-area-inset-top,12px) + 54px)));left:var(--settings-btn-left,max(12px,env(safe-area-inset-left,12px)));align-items:flex-start;",
        "top-center": "top:var(--settings-btn-top,max(12px,env(safe-area-inset-top,12px)));left:50%;transform:translateX(-50%);max-width:calc(100vw - 2 * var(--settings-safe-left,68px));align-items:center;",
        "bottom-left": "bottom:max(14px,env(safe-area-inset-bottom,14px));left:max(12px,env(safe-area-inset-left,12px));align-items:flex-start;",
        "bottom-center": "bottom:max(18px,env(safe-area-inset-bottom,18px));left:50%;transform:translateX(-50%);align-items:center;",
        "action-prompt": "bottom:max(72px,env(safe-area-inset-bottom,72px));left:50%;transform:translateX(-50%);align-items:center;",
      };
      el.style.cssText = baseStyle + (posStyles[key] || posStyles["top-left"]);
      document.body.appendChild(el);
      hudSlotsMap.set(key, el);
      return el;
    }

    return {
      itemMatchesTag,
      hostTagsApi,
      emitHostEvent,
      onHostEvent,
      hostServicesMap,
      worldEntitiesMap,
      worldEntities,
      actorKillsById,
      hostActorsApi,
      spawnActorsForChunk,
      unloadActorsForChunk,
      clearAllChunkActors,
      respawnAllLoadedChunkActors,
      hostAudio,
      getOrCreateHudSlot,
    };
  };
})();
