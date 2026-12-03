// Fabrique d'API Host v2 scopée par extension + pont postMessage pour les iframes en file://.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createScopedHostFactory = function createScopedHostFactory(app) {
    const { consts, dom, data, state, world, api } = app;
    const {
      CHUNK_SIZE,
      TILE_COUNT,
      TILE_SIZE,
      LANDING_CLEAR_RADIUS,
      ANCHOR_PIXELS_PER_METER,
      SHIP_COLLISION_RADIUS,
      LEVEL_FILTER_MENU,
    } = consts;
    const { ctx, canvas, shipHubChoicesEl } = dom;
    const {
      alien,
      cam,
      lastMoveDir,
      chunks,
      pinnedChunks,
      collectedChunks,
      collectedChunkOrder,
      discovered,
      crafted,
      inventory,
      elementsById,
      resolvedAnchorsById,
      worldEntities,
      worldEntitiesMap,
      hostTagsApi,
      hostActorsApi,
      hostProgressApi,
      hostAudio,
      hostServicesMap,
      extElementActions,
      extClaimedTouchIds,
      titleCardQueue,
      titleCardCloseListeners,
      unlockedBiomes,
      lockedBiomes,
      activeExtensions,
      extensionElementsByFile,
      knownExtensionElementIdsByExt,
      keys,
    } = world;

    function createScopedHost(extKey, extDef) {
      const filename = String(extDef?.filename || extKey || "");
      const cleanups = [];
      const registerCleanup = (fn) => { if (typeof fn === "function") cleanups.push(fn); };
      const ownedTouchIds = new Set();
      const ownedPauseKeys = new Set();
      const ownedInteractionLockKeys = new Set();
      const defaultHookPriority = Number(extDef?.priority || 0);
      const lifecycleState = {
        inDuration: 0,
        outDuration: 0,
        alpha: 1,
        deactivating: false,
      };
      registerCleanup(() => {
        for (const id of ownedTouchIds) extClaimedTouchIds.delete(id);
        ownedTouchIds.clear();
        for (const pk of ownedPauseKeys) api.setGamePaused(pk, false);
        ownedPauseKeys.clear();
        for (const ik of ownedInteractionLockKeys) {
          if (typeof api.setInteractionsLocked === "function") api.setInteractionsLocked(ik, false);
        }
        ownedInteractionLockKeys.clear();
        worldEntities.removeByOwner(extKey);
      });

      const scopedHost = {
        version: 2,
        id: extKey,
        instanceId: extKey,
        filename,
        ext: extDef,
        registerCleanup,
        lifecycle: {
          setFade(opts = {}) {
            const dur = typeof opts === "number" ? opts : undefined;
            const inD = Math.max(0, Number((dur !== undefined ? dur : (opts?.inDuration ?? opts?.duration)) ?? 0) || 0);
            const outD = Math.max(0, Number((dur !== undefined ? dur : (opts?.outDuration ?? opts?.duration)) ?? 0) || 0);
            lifecycleState.inDuration = inD;
            lifecycleState.outDuration = outD;
            if (!lifecycleState.deactivating) {
              lifecycleState.alpha = inD > 0 ? 0 : 1;
            }
          },
          getAlpha: () => lifecycleState.alpha,
          getEasedAlpha: () => {
            const t = Math.max(0, Math.min(1, lifecycleState.alpha));
            return 1 - Math.pow(1 - t, 3);
          },
          isFadingOut: () => lifecycleState.deactivating,
        },
        tags: hostTagsApi,
        actors: hostActorsApi,
        progress: hostProgressApi,
        rewards: {
          getCurrentCraftLevel: () => (world.rewardManager ? world.rewardManager.getCurrentCraftLevel() : null),
          getProgressSummary: () => (world.rewardManager ? world.rewardManager.getProgressSummary() : null),
          grantCraftLevelReward: (opts) => (world.rewardManager ? world.rewardManager.grantCraftLevelReward(opts) : []),
          grantMobReward: (aid, eff, opts) => (world.rewardManager ? world.rewardManager.grantMobReward(aid, eff, opts) : []),
          grantMiniGameReward: (targetKey, res) => (world.rewardManager ? world.rewardManager.grantMiniGameReward(targetKey, res) : []),
          grantActivityLoot: (opts) => (world.rewardManager ? world.rewardManager.grantActivityLoot(opts) : []),
          createActivityLootTracker: (opts) => (world.rewardManager ? world.rewardManager.createActivityLootTracker(opts) : null),
        },
        audio: hostAudio,
        events: {
          on(eventName, fn) {
            const unsub = api.onHostEvent(eventName, fn);
            registerCleanup(unsub);
            return unsub;
          },
          once(eventName, fn) {
            let unsub = null;
            unsub = api.onHostEvent(eventName, (payload, ev) => {
              if (unsub) unsub();
              fn(payload, ev);
            });
            registerCleanup(unsub);
            return unsub;
          },
          emit(eventName, payload, opts = null) {
            api.emitHostEvent(eventName, payload, opts);
          },
        },
        services: {
          provide(name, serviceApi) {
            const k = String(name || "").trim();
            if (!k) return;
            hostServicesMap.set(k, serviceApi);
            registerCleanup(() => {
              if (hostServicesMap.get(k) === serviceApi) hostServicesMap.delete(k);
            });
          },
          get: (name) => hostServicesMap.get(String(name || "").trim()) || null,
          has: (name) => hostServicesMap.has(String(name || "").trim()),
        },
        world: {
          spawnEntity(def) {
            const ent = worldEntities.spawn(def, extKey);
            if (ent) registerCleanup(() => worldEntities.remove(ent.id));
            return ent;
          },
          removeEntity: (id) => worldEntities.remove(id),
          getEntity: (id) => worldEntities.get(id),
          queryEntities: (opts) => worldEntities.query(opts),
          damageEntitiesAt: (wx, wy, radius, dmg, opts) => worldEntities.damageAt(wx, wy, radius, dmg, opts),
          drawGroundEntities: (ctxRef, timeSec) => worldEntities.drawAll(ctxRef, timeSec),
        },
        hooks: {
          wrap(hookName, wrapperFn, priority = defaultHookPriority) {
            const unhook = api.addHookWrapper(hookName, wrapperFn, priority);
            registerCleanup(unhook);
            return unhook;
          },
          before(hookName, beforeFn, priority = defaultHookPriority) {
            return scopedHost.hooks.wrap(hookName, (orig, ...args) => {
              beforeFn(...args);
              return orig(...args);
            }, priority);
          },
          after(hookName, afterFn, priority = defaultHookPriority) {
            return scopedHost.hooks.wrap(hookName, (orig, ...args) => {
              const res = orig(...args);
              afterFn(res, ...args);
              return res;
            }, priority);
          },
        },
        ui: {
          getSettingsSafeZone() {
            return typeof api.getSettingsSafeZone === "function"
              ? api.getSettingsSafeZone()
              : { left: 12, top: 12, size: 44, gap: 10, clearLeft: 66, clearTop: 66, safeTop: 0, safeLeft: 0, safeRight: 0, safeBottom: 0 };
          },
          mountHudSlot(slotName, el) {
            if (!el) return () => {};
            const slot = api.getOrCreateHudSlot(slotName);
            el.style.pointerEvents = "auto";
            slot.appendChild(el);
            const removeFn = () => { if (el.parentNode === slot) el.remove(); };
            registerCleanup(removeFn);
            return removeFn;
          },
          showToast(msg) { api.showToast(String(msg || "")); },
          showTitleCard(opts) { api.queueTitleCard(api.buildExtTitleCardOptions(extDef, opts || {})); },
          showModal(opts) { return api.showExtModal(Object.assign({ icon: extDef.icon || "🧩", title: extDef.name || filename }, opts || {})); },
          closeModal: (...args) => api.closeExtModal(...args),
          addElementAction({ id = "", elementId = "", match = null, buttonText = "Ouvrir l'élément", icon = "", accentColor = "", onClick = null }) {
            const entry = {
              id: id || `${filename}_${Date.now()}`,
              filename,
              elementId: String(elementId || ""),
              match: typeof match === "function" ? match : null,
              buttonText: String(buttonText || "Ouvrir l'élément"),
              icon: String(icon || ""),
              accentColor: String(accentColor || extDef.accentColor || "#73fad1"),
              onClick,
            };
            const existingIdx = extElementActions.findIndex(a => a.filename === filename && a.id === entry.id);
            if (existingIdx >= 0) extElementActions[existingIdx] = entry;
            else extElementActions.push(entry);
            if (typeof api.renderDescriptionPanel === "function") api.renderDescriptionPanel();
            if (state.levelFilter === LEVEL_FILTER_MENU && typeof api.renderGrid === "function") api.renderGrid();
            const removeAction = () => {
              const idx = extElementActions.indexOf(entry);
              if (idx >= 0) extElementActions.splice(idx, 1);
              if (typeof api.renderDescriptionPanel === "function") api.renderDescriptionPanel();
              if (state.levelFilter === LEVEL_FILTER_MENU && typeof api.renderGrid === "function") api.renderGrid();
            };
            registerCleanup(removeAction);
            return removeAction;
          },
          getConfig(key, fallback = "") {
            const custom = (extDef && extDef.ui && typeof extDef.ui.custom === "object" && extDef.ui.custom) ? extDef.ui.custom : null;
            if (!custom || !Object.prototype.hasOwnProperty.call(custom, key)) return fallback;
            const val = custom[key];
            return (val === undefined || val === null) ? fallback : val;
          },
          getAllConfig() {
            return Object.assign({}, (extDef && extDef.ui && typeof extDef.ui.custom === "object" && extDef.ui.custom) ? extDef.ui.custom : {});
          },
          interpolate(template, extraVars = null) {
            return api.interpolateExtText(template, extDef, extraVars);
          },
          addSettingToggle({ id, label, desc = "", checked = false, onChange, position = "extensions" }) {
            const placeAtEnd = (position === "end" || position === "bottom");
            const settingsBody = placeAtEnd ? document.querySelector("#settings-card .settings-body") : null;
            const targetContainer = settingsBody || api.ensureSettingsExtContainer();
            const rowId = `ext-setting-${id || filename.replace(/[^a-z0-9]/gi, "_")}`;
            const existing = document.getElementById(rowId);
            if (existing) existing.remove();

            const row = document.createElement("label");
            row.className = "setting-row";
            row.id = rowId;
            row.dataset.extSetting = filename;
            const inputId = rowId + "-input";
            row.setAttribute("for", inputId);

            const info = document.createElement("div");
            info.className = "setting-info";
            const lblEl = document.createElement("div");
            lblEl.className = "setting-label";
            lblEl.textContent = label || extDef.name || filename;
            const descEl = document.createElement("div");
            descEl.className = "setting-desc";
            descEl.textContent = desc;
            info.appendChild(lblEl);
            if (desc) info.appendChild(descEl);

            const sw = document.createElement("span");
            sw.className = "switch";
            const inp = document.createElement("input");
            inp.id = inputId;
            inp.type = "checkbox";
            inp.checked = Boolean(checked);
            const slider = document.createElement("span");
            slider.className = "slider";
            sw.appendChild(inp);
            sw.appendChild(slider);

            row.appendChild(info);
            row.appendChild(sw);
            targetContainer.appendChild(row);
            api.enableSwipeSwitch(sw);
            inp.addEventListener("change", () => { if (typeof onChange === "function") onChange(inp.checked); });

            registerCleanup(() => {
              row.remove();
              if (!settingsBody) api.cleanupSettingsExtContainerIfEmpty();
            });
            return inp;
          },
          addSettingButton({ id, label, desc = "", buttonText = "Ouvrir", onClick }) {
            const sec = api.ensureSettingsExtContainer();
            const rowId = `ext-btn-${id || filename.replace(/[^a-z0-9]/gi, "_")}`;
            const existing = document.getElementById(rowId);
            if (existing) existing.remove();

            const row = document.createElement("div");
            row.className = "setting-row";
            row.id = rowId;
            row.dataset.extSetting = filename;

            const info = document.createElement("div");
            info.className = "setting-info";
            const lblEl = document.createElement("div");
            lblEl.className = "setting-label";
            lblEl.textContent = label || extDef.name || filename;
            const descEl = document.createElement("div");
            descEl.className = "setting-desc";
            descEl.textContent = desc;
            info.appendChild(lblEl);
            if (desc) info.appendChild(descEl);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ext-action-btn";
            btn.textContent = buttonText;
            btn.addEventListener("click", () => { if (typeof onClick === "function") onClick(); });

            row.appendChild(info);
            row.appendChild(btn);
            sec.appendChild(row);

            registerCleanup(() => {
              row.remove();
              api.cleanupSettingsExtContainerIfEmpty();
            });
            return btn;
          },
          addShipHubButton({ id, icon = "🧩", title, subtitle = "", accentColor = "", onClick }) {
            if (!shipHubChoicesEl) return null;
            const btnId = `ext-hub-${id || filename.replace(/[^a-z0-9]/gi, "_")}`;
            const existing = document.getElementById(btnId);
            if (existing) existing.remove();

            const btn = document.createElement("button");
            btn.id = btnId;
            btn.type = "button";
            btn.className = "hub-btn ext-hub";
            btn.dataset.extHub = filename;
            if (accentColor || extDef.accentColor) {
              btn.style.setProperty("--ext-accent", accentColor || extDef.accentColor);
            }

            const ic = document.createElement("span");
            ic.className = "hub-btn-icon";
            ic.textContent = icon || extDef.icon || "🧩";
            const tt = document.createElement("span");
            tt.className = "hub-btn-title";
            tt.textContent = title || extDef.name || filename;
            btn.appendChild(ic);
            btn.appendChild(tt);
            if (subtitle) {
              const sub = document.createElement("span");
              sub.className = "hub-btn-sub";
              sub.textContent = subtitle;
              btn.appendChild(sub);
            }
            btn.addEventListener("click", () => { if (typeof onClick === "function") onClick(); });
            shipHubChoicesEl.appendChild(btn);

            registerCleanup(() => btn.remove());
            return btn;
          },
          openExtensionFrame(opts) {
            const cfg = typeof opts === "string" ? { filename: opts } : (opts || {});
            api.openExtFrame({
              filename: cfg.filename || filename,
              icon: cfg.icon || extDef.icon || "🧩",
              title: cfg.title || extDef.name || filename,
            });
          },
          closeExtensionFrame: (...args) => api.closeExtFrame(...args),
          isTitleCardOpen() { return state.extTitleCardOpen; },
          isTitleCardPending(targetFilename = filename) {
            const t = String(targetFilename || "");
            const cur = state.currentTitleCardItem;
            if (cur && String(cur.filename || "") === t) return true;
            return titleCardQueue.some((item) => item && String(item.filename || "") === t);
          },
          onTitleCardClosed(cb, opts = null) {
            if (typeof cb !== "function") return () => {};
            const targetFile = (opts && opts.filename !== undefined) ? String(opts.filename || "") : filename;
            const listener = (item, reason) => {
              if (targetFile && String(item?.filename || "") !== targetFile) return;
              cb(item, reason);
            };
            titleCardCloseListeners.add(listener);
            const unsub = () => titleCardCloseListeners.delete(listener);
            registerCleanup(unsub);
            return unsub;
          },
        },
        unlockExtension(targetFilename, announce = true) {
          return api.unlockExtensionByFilename(targetFilename, announce);
        },
        lockExtension(targetFilename, announce = false, permanent = false) {
          return api.lockExtensionByFilename(targetFilename, announce, permanent);
        },
        state: {
          get() {
            return api.getExtensionStateRecord(extKey).state;
          },
          set(patch, persist = true) {
            const rec = api.getExtensionStateRecord(extKey);
            rec.state = Object.assign({}, rec.state, patch || {});
            if (persist) api.saveCurrentSlot(true);
            return rec.state;
          },
        },
        game: {
          get ctx() { return ctx; },
          get canvas() { return canvas; },
          get alien() { return alien; },
          get cam() { return cam; },
          get lastMoveDir() { return lastMoveDir; },
          get currentZoom() { return state.currentZoom; },
          get viewW() { return state.viewW; },
          get viewH() { return state.viewH; },
          get showCompass() { return state.showCompass; },
          get showShipCompassNeedle() { return state.showShipCompassNeedle !== false; },
          setShipCompassVisible(visible) { state.showShipCompassNeedle = Boolean(visible); },
          isActiveSpaceshipHidden() { return api.isActiveSpaceshipHidden(); },
          getShipPosition() { return { x: Number(world.ship?.x || 0), y: Number(world.ship?.y || 0) }; },
          get shipFlightAnim() { return state.shipFlightAnim || null; },
          get useJoystick() { return state.useJoystick; },
          get chunks() { return chunks; },
          get CHUNK_SIZE() { return CHUNK_SIZE; },
          get TILE_COUNT() { return TILE_COUNT; },
          get TILE_SIZE() { return TILE_SIZE; },
          get LANDING_CLEAR_RADIUS() { return LANDING_CLEAR_RADIUS; },
          get ANCHOR_PIXELS_PER_METER() { return ANCHOR_PIXELS_PER_METER; },
          get MAX_COLLECTED_CHUNKS() { return state.maxCollectedChunks; },
          get MAX_DECORATED_CHUNKS() { return state.maxDecoratedChunks; },
          getPinnedChunkCount() { return pinnedChunks.size; },
          getPinnedChunkKeys(biomeId = state.activeBiomeId) { return api.getPinnedChunkKeys(biomeId); },
          isChunkPinned(biomeId, cx, cy) { return api.isChunkPinned(biomeId, cx, cy); },
          isChunkPinnedByOther(biomeId, cx, cy, excludeOwnerKey) { return api.isChunkPinnedByOther(biomeId, cx, cy, excludeOwnerKey); },
          setPinnedChunksForOwner(ownerKey, chunkList) { return api.setPinnedChunksForOwner(ownerKey, chunkList); },
          clearPinnedChunksByPrefix(prefix) { return api.clearPinnedChunksByPrefix(prefix); },
          inspectChunkPickups(biomeId, cx, cy) { return api.inspectChunkPickups(biomeId, cx, cy); },
          isPositionWalkable(wx, wy) { return api.isPositionWalkable(wx, wy); },
          getCollectedChunksCount() { return collectedChunkOrder.length; },
          isChunkInCollectedLru(biomeId, cx, cy) { return collectedChunks.has(api.makeChunkMaskKey(biomeId, cx, cy)); },
          get isHoveredShip() { return state.isHoveredShip; },
          get hasTarget() { return state.hasTarget; },
          get targetWorldX() { return state.targetWorldX; },
          get targetWorldY() { return state.targetWorldY; },
          get joyActive() { return state.joyActive; },
          get joyMag() { return state.joyMag; },
          getBiomeGeneratorEnv(t) { return api.getBiomeGeneratorEnv(t); },
          getActiveBiomeGenerator(id) { return api.getActiveBiomeGenerator(id); },
          runHook(name, baseFn, ...args) { return api.runHook(name, baseFn, ...args); },
          isAnyUIOpen() { return api.isAnyUIOpen(); },
          isInteractionsLocked() { return typeof api.isInteractionsLocked === "function" && api.isInteractionsLocked(); },
          getCompassLayout() { return api.getCompassLayout(); },
          isPointOnCompass(sx, sy) { return api.isPointOnCompass(sx, sy); },
          worldToScreenPos(wx, wy) { return api.worldToScreenPos(wx, wy); },
          getCanvasPos(clientX, clientY) { return api.getCanvasPos(clientX, clientY); },
          screenToWorld(sx, sy) { return api.screenToWorld(sx, sy); },
          isMoveActive() { return state.useJoystick ? state.joyActive : state.isHolding; },
          getMoveTouchId() { return state.useJoystick ? state.joyTouchId : state.moveTouchId; },
          claimTouch(id) {
            if (id === null || id === undefined) return;
            extClaimedTouchIds.add(id);
            ownedTouchIds.add(id);
          },
          releaseTouch(id) {
            extClaimedTouchIds.delete(id);
            ownedTouchIds.delete(id);
          },
          checkColliderHit(wx, wy, radius = 0, opts = null) {
            const activeGen = api.getActiveBiomeGenerator();
            if (activeGen && typeof activeGen.onProjectileHit === "function") {
              if (activeGen.onProjectileHit(wx, wy, radius, api.getBiomeGeneratorEnv(), opts)) return true;
            }
            for (const ent of worldEntitiesMap.values()) {
              if (ent.dead) continue;
              if (!ent.solid && !ent.damageable) continue;
              if (opts && opts.excludeOwner && ent.owner === opts.excludeOwner) continue;
              if (Math.hypot(wx - ent.x, wy - ent.y) <= (Number(ent.radius) || 16) + radius) {
                if (!(opts && opts.remote) && ent.damageable && opts && Number(opts.damage) > 0) {
                  worldEntities.damageAt(wx, wy, radius, Number(opts.damage), opts);
                }
                return true;
              }
            }
            if (!api.isActiveSpaceshipHidden() && Math.hypot(wx, wy) <= SHIP_COLLISION_RADIUS + radius) return true;
            const cx = Math.floor(wx / CHUNK_SIZE);
            const cy = Math.floor(wy / CHUNK_SIZE);
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const ch = chunks.get((cx + dx) + "," + (cy + dy));
                if (!ch || !ch.colliders) continue;
                for (const col of ch.colliders) {
                  if (Math.hypot(wx - col.x, wy - col.y) <= col.r + radius) return true;
                }
              }
            }
            return false;
          },
          get activeBiomeId() { return state.activeBiomeId; },
          get discovered() { return discovered; },
          get crafted() { return crafted; },
          get inventory() { return inventory; },
          unlockRecipe(id) { return typeof api.unlockRecipe === "function" ? api.unlockRecipe(id) : false; },
          get elementsById() { return elementsById; },
          getElementSpriteInfo(elOrId) { return api.getElementSpriteInfo(elOrId); },
          get anchors() { return Array.from(resolvedAnchorsById.values()); },
          getAnchor(id) { return resolvedAnchorsById.get(String(id || "").trim()) || null; },
          getAnchorDef(id) {
            const target = String(id || "").trim();
            if (!target) return null;
            const list = Array.isArray(data.anchorsData?.anchors) ? data.anchorsData.anchors : [];
            const found = list.find((a) => a && a.enabled !== false && String(a.id || "").trim() === target);
            return found ? Object.assign({}, found) : null;
          },
          getAllAnchorDefs() {
            const list = Array.isArray(data.anchorsData?.anchors) ? data.anchorsData.anchors : [];
            return list.filter((a) => a && a.enabled !== false).map((a) => Object.assign({}, a));
          },
          getAnchorDistance(id) { return api.getDistanceToAnchorMeters(id); },
          getDiscoveredAnchors(biomeId = state.activeBiomeId) { return api.getDiscoveredAnchors(biomeId); },
          isAnchorDiscovered(id, biomeId = state.activeBiomeId) { return api.isAnchorDiscovered(id, biomeId); },
          discoverAnchor(id, biomeId = state.activeBiomeId) { return api.discoverAnchor(id, biomeId); },
          get playTimeSec() { return state.playTimeSec; },
          getDistanceTraveled() { return Math.floor(alien.distance / 18); },
          isExtensionUnlocked(targetFilename) { return api.isExtensionUnlockedFn(targetFilename); },
          getExtensions() {
            const rawList = Array.isArray(data.extensionsData?.extensions) ? data.extensionsData.extensions : [];
            return rawList.map((ext) => Object.assign({}, ext));
          },
          getBiomes() { return state.biomes.slice(); },
          isBiomeUnlocked(biomeId) {
            const b = state.biomes.find((x) => x && x.id === String(biomeId || ""));
            return b ? !api.isBiomeLocked(b) : false;
          },
          evaluateCondition(cond, defaultType = "always") {
            if (!cond || typeof cond !== "object") return defaultType === "always";
            return api.combineWithExtraConditions(api.evaluateSingleCondition(cond, defaultType), cond);
          },
          getQty(id) { return api.getQty(id); },
          addItem(id, amount = 1) {
            const isNew = api.addItem(id, amount);
            api.saveCurrentSlot(true);
            api.renderShipUI();
            api.syncUnlockedExtensions(false);
            return isNew;
          },
          consumeItem(id, amount = 1) {
            api.consumeItem(id, amount);
            api.saveCurrentSlot(true);
            api.renderShipUI();
          },
          selectBiome(biomeId) { api.travelToBiome(biomeId); },
          setShipPosition(nx, ny, opts) { return api.setShipPosition(nx, ny, opts); },
          getShipPosition() { return { x: Number(world.ship?.x || 0), y: Number(world.ship?.y || 0) }; },
          unlockBiome(biomeId, announce = true) {
            return api.unlockBiomeById(biomeId, announce);
          },
          lockBiome(biomeId, announce = false) {
            return api.lockBiomeById(biomeId, announce);
          },
          unlockAllBiomes(silent = true) {
            let count = 0;
            for (const b of state.biomes) {
              if (!b || !b.id) continue;
              const isDynLocked = lockedBiomes.has(b.id);
              const isStaticLocked = Boolean(b.locked) && !unlockedBiomes.has(b.id);
              if (!isDynLocked && !isStaticLocked) continue;
              lockedBiomes.delete(b.id);
              unlockedBiomes.add(b.id);
              count++;
              api.emitHostEvent("biome:unlocked", { biomeId: b.id, biome: b });
              if (!silent) api.showToast(`🌍 Nouveau biome débloqué : ${api.formatBiomeInlineHtml(b, 20)} !`, { html: true });
            }
            if (count > 0) {
              if (state.uiOpen && state.shipViewMode === "biomes") api.renderBiomesView();
              api.saveCurrentSlot(true);
            }
            return count;
          },
          unlockAllExtensions(silent = true) {
            const extensionsData = data.extensionsData;
            const rawList = Array.isArray(extensionsData?.extensions) ? extensionsData.extensions : [];
            let count = 0;
            for (const ext of rawList) {
              if (!ext || ext.enabled === false || !ext.filename) continue;
              if (ext.filename === filename) continue;
              if (api.unlockExtensionByFilename(ext.filename, !silent)) count++;
            }
            if (count > 0) api.saveCurrentSlot(true);
            return count;
          },
          restartGame() {
            api.closeExtModal();
            api.closeShipUI();
            api.closeSettingsUI();
            api.cancelActivePointer();
            state.hasTarget = false;
            api.resetZoomToAlien();
            if (state.p2pSoloSnapshot) state.p2pSoloSnapshot = null;
            api.startNewGame(state.currentSlotId || "slot_1");
          },
          exportWorldSyncState() {
            const biomeSeeds = {};
            for (const b of state.biomes) {
              if (b && b.id) biomeSeeds[b.id] = Number(b.worldSeed ?? 4242) | 0;
            }
            const activeBiomeId = state.activeBiomeId;
            const activeBiome = state.activeBiome;
            return {
              activeBiomeId,
              biomeName: activeBiome?.name || activeBiomeId,
              biomeSeeds,
              collectedChunks: api.exportCollectedChunksLRU(),
            };
          },
          async enterRemoteWorld(remoteState, spawnX = null, spawnY = null) {
            if (!remoteState || typeof remoteState !== "object") return false;
            const biomes = state.biomes;
            if (!state.p2pSoloSnapshot) {
              const soloSeeds = {};
              for (const b of biomes) {
                if (b && b.id) soloSeeds[b.id] = Number(b.worldSeed ?? 4242) | 0;
              }
              state.p2pSoloSnapshot = {
                activeBiomeId: state.activeBiomeId,
                biomeSeeds: soloSeeds,
                collectedChunks: api.exportCollectedChunksLRU(),
                playerX: alien.x,
                playerY: alien.y,
              };
            }
            if (remoteState.biomeSeeds && typeof remoteState.biomeSeeds === "object") {
              for (const b of biomes) {
                if (b && b.id && Object.prototype.hasOwnProperty.call(remoteState.biomeSeeds, b.id)) {
                  const s = Math.floor(Number(remoteState.biomeSeeds[b.id]));
                  if (Number.isFinite(s)) b.worldSeed = s;
                }
              }
              if (typeof api.syncIntegratorSeedFromBiomes === "function") api.syncIntegratorSeedFromBiomes();
            }
            const targetBiomeId = String(remoteState.activeBiomeId || state.activeBiomeId);
            const targetB = biomes.find(x => x && x.id === targetBiomeId) || biomes[0];
            const targetGenId = targetB ? api.normalizeBiomeGeneratorId(targetB.generator) : "";
            try {
              let loadingUi = targetGenId ? api.getBiomeLoadingUi(targetGenId) : null;
              const alreadyLoaded = Boolean(targetGenId && window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators[targetGenId]);
              if (loadingUi) {
                await loadingUi.show(targetB, alreadyLoaded ? "Préparation du terrain…" : "Chargement des modules du biome…", alreadyLoaded ? { delayMs: 140 } : {});
              } else if (api.fallbackBiomeLoadingUi && targetB) {
                await api.fallbackBiomeLoadingUi.show(targetB, "Chargement du biome…", { delayMs: 160 });
              }
              const prevGen = api.getActiveBiomeGenerator();
              if (prevGen && typeof prevGen.onUnload === "function") {
                try { prevGen.onUnload(); } catch (_e) {}
              }
              if (targetB) {
                const loadedGen = await api.ensureBiomeGeneratorLoaded(targetGenId, false, targetB);
                loadingUi = api.getBiomeLoadingUi(targetGenId);
                const useProg = Boolean((loadedGen && loadedGen.showLoadingDuringTransit) || targetGenId === "biome_archipel");
                if (loadingUi) {
                  if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide({ immediate: true });
                  if (useProg) {
                    await loadingUi.show(targetB, "Génération du terrain…", { delayMs: 0, progress: 0 });
                  } else {
                    loadingUi.update("Génération du terrain…");
                  }
                  await loadingUi.waitFrame();
                } else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
                  api.fallbackBiomeLoadingUi.update("Génération du terrain…", useProg ? 0 : undefined);
                  await api.fallbackBiomeLoadingUi.waitFrame();
                }
                if ((targetGenId === "biome_archipel" || targetGenId === "biome_plaine_jeux") && window.AssemblageMinigdVotes) {
                  await window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 1800, force: false }).catch(() => null);
                }
                api.applyActiveBiomeParams(targetB.id);
              }
              const nextGen = api.getActiveBiomeGenerator();
              if (nextGen && typeof nextGen.reset === "function") {
                try { nextGen.reset({ preserveState: true }); } catch (_e) {}
              }
              if (Array.isArray(remoteState.collectedChunks)) {
                api.importCollectedChunksLRU(remoteState.collectedChunks);
              }
              if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
              if (typeof api.ensureActorsLoadedForList === "function" && hostActorsApi) {
                await api.ensureActorsLoadedForList(hostActorsApi.getForBiome(state.activeBiomeId));
              }
              chunks.clear();
              state.lastCenterKey = "";
              if (Number.isFinite(spawnX) && Number.isFinite(spawnY)) {
                alien.x = spawnX;
                alien.y = spawnY;
              } else {
                alien.x = 135;
                alien.y = 70;
              }
              alien.vx = 0;
              alien.vy = 0;
              cam.x = alien.x;
              cam.y = alien.y;
              state.hasTarget = false;
              state.shipContactLocked = false;
              if (nextGen && nextGen.showLoadingDuringTransit && typeof api.updateChunksProgressive === "function") {
                await api.updateChunksProgressive(alien.x, alien.y, (pct) => {
                  if (loadingUi) loadingUi.update("Génération du terrain…", pct);
                  else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
                    api.fallbackBiomeLoadingUi.update("Génération du terrain…", pct);
                  }
                });
              } else {
                api.updateChunks(alien.x, alien.y);
              }
              return true;
            } finally {
              const loadingUi = targetGenId ? api.getBiomeLoadingUi(targetGenId) : null;
              if (loadingUi) loadingUi.hide();
              if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide(loadingUi ? { immediate: true } : {});
            }
          },
          async leaveRemoteWorld() {
            const snap = state.p2pSoloSnapshot;
            if (!snap) return false;
            state.p2pSoloSnapshot = null;
            const biomes = state.biomes;
            if (snap.biomeSeeds) {
              for (const b of biomes) {
                if (b && b.id && Object.prototype.hasOwnProperty.call(snap.biomeSeeds, b.id)) {
                  b.worldSeed = snap.biomeSeeds[b.id];
                }
              }
              if (typeof api.syncIntegratorSeedFromBiomes === "function") api.syncIntegratorSeedFromBiomes();
            }
            const targetB = biomes.find(x => x && x.id === snap.activeBiomeId) || biomes[0];
            const targetGenId = targetB ? api.normalizeBiomeGeneratorId(targetB.generator) : "";
            try {
              let loadingUi = targetGenId ? api.getBiomeLoadingUi(targetGenId) : null;
              const alreadyLoaded = Boolean(targetGenId && window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators[targetGenId]);
              if (loadingUi) {
                await loadingUi.show(targetB, alreadyLoaded ? "Préparation du terrain…" : "Chargement des modules du biome…", alreadyLoaded ? { delayMs: 140 } : {});
              } else if (api.fallbackBiomeLoadingUi && targetB) {
                await api.fallbackBiomeLoadingUi.show(targetB, "Chargement du biome…", { delayMs: 160 });
              }
              const prevGen = api.getActiveBiomeGenerator();
              if (prevGen && typeof prevGen.onUnload === "function") {
                try { prevGen.onUnload(); } catch (_e) {}
              }
              if (targetB) {
                const loadedGen = await api.ensureBiomeGeneratorLoaded(targetGenId, false, targetB);
                loadingUi = api.getBiomeLoadingUi(targetGenId);
                const useProg = Boolean((loadedGen && loadedGen.showLoadingDuringTransit) || targetGenId === "biome_archipel");
                if (loadingUi) {
                  if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide({ immediate: true });
                  if (useProg) {
                    await loadingUi.show(targetB, "Génération du terrain…", { delayMs: 0, progress: 0 });
                  } else {
                    loadingUi.update("Génération du terrain…");
                  }
                  await loadingUi.waitFrame();
                } else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
                  api.fallbackBiomeLoadingUi.update("Génération du terrain…", useProg ? 0 : undefined);
                  await api.fallbackBiomeLoadingUi.waitFrame();
                }
                if ((targetGenId === "biome_archipel" || targetGenId === "biome_plaine_jeux") && window.AssemblageMinigdVotes) {
                  await window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 1800, force: false }).catch(() => null);
                }
                api.applyActiveBiomeParams(targetB.id);
              }
              const nextGen = api.getActiveBiomeGenerator();
              if (nextGen && typeof nextGen.reset === "function") {
                try { nextGen.reset({ preserveState: true }); } catch (_e) {}
              }
              api.importCollectedChunksLRU(snap.collectedChunks || []);
              if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
              if (typeof api.ensureActorsLoadedForList === "function" && hostActorsApi) {
                await api.ensureActorsLoadedForList(hostActorsApi.getForBiome(state.activeBiomeId));
              }
              chunks.clear();
              state.lastCenterKey = "";
              alien.x = Number.isFinite(snap.playerX) ? snap.playerX : 115;
              alien.y = Number.isFinite(snap.playerY) ? snap.playerY : 70;
              alien.vx = 0;
              alien.vy = 0;
              cam.x = alien.x;
              cam.y = alien.y;
              state.hasTarget = false;
              state.shipContactLocked = false;
              if (nextGen && nextGen.showLoadingDuringTransit && typeof api.updateChunksProgressive === "function") {
                await api.updateChunksProgressive(alien.x, alien.y, (pct) => {
                  if (loadingUi) loadingUi.update("Génération du terrain…", pct);
                  else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
                    api.fallbackBiomeLoadingUi.update("Génération du terrain…", pct);
                  }
                });
              } else {
                api.updateChunks(alien.x, alien.y);
              }
              api.saveCurrentSlot(true);
              return true;
            } finally {
              const loadingUi = targetGenId ? api.getBiomeLoadingUi(targetGenId) : null;
              if (loadingUi) loadingUi.hide();
              if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide(loadingUi ? { immediate: true } : {});
            }
          },
          applyRemotePickup(biomeId, cx, cy, pickupIdx) {
            const activeBiomeId = state.activeBiomeId;
            const bid = String(biomeId || activeBiomeId);
            api.markPickupCollected(bid, cx, cy, pickupIdx);
            if (bid === activeBiomeId) {
              const ch = chunks.get(cx + "," + cy);
              if (ch && Array.isArray(ch.pickups)) {
                for (const p of ch.pickups) {
                  if (p.index === pickupIdx) {
                    p.collected = true;
                    break;
                  }
                }
              }
            }
          },
          isInRemoteWorld() { return Boolean(state.p2pSoloSnapshot); },
          getConfig() { return data.gameConfig; },
          openShipUI() { api.openShipUI(); },
          closeShipUI() { api.closeShipUI(); },
          closeSettingsUI() { api.closeSettingsUI(); },
          pause(key = "default") {
            const fullKey = `ext:${filename}:${String(key || "default")}`;
            ownedPauseKeys.add(fullKey);
            api.setGamePaused(fullKey, true);
          },
          resume(key = "default") {
            const fullKey = `ext:${filename}:${String(key || "default")}`;
            ownedPauseKeys.delete(fullKey);
            api.setGamePaused(fullKey, false);
          },
          lockInteractions(key = "default") {
            const fullKey = `ext:${filename}:${String(key || "default")}`;
            ownedInteractionLockKeys.add(fullKey);
            if (typeof api.setInteractionsLocked === "function") api.setInteractionsLocked(fullKey, true);
          },
          unlockInteractions(key = "default") {
            const fullKey = `ext:${filename}:${String(key || "default")}`;
            ownedInteractionLockKeys.delete(fullKey);
            if (typeof api.setInteractionsLocked === "function") api.setInteractionsLocked(fullKey, false);
          },
          stopMovement() {
            api.handlePressEnd();
            state.hasTarget = false;
            state.clickRippleTime = 0;
            keys.clear();
            alien.vx = 0;
            alien.vy = 0;
          },
          isPaused() { return api.isGamePaused(); },
          saveNow() { api.saveCurrentSlot(true); },
          refreshRemote(opts = null) {
            const force = Boolean(opts && typeof opts === "object" && opts.force);
            return api.hotRefreshRemoteData(force, opts);
          },
          registerElements(list) {
            const cleanList = Array.isArray(list)
              ? list.map(api.sanitizeExtensionElement).filter(Boolean)
              : [];
            const hadEntry = extensionElementsByFile.has(extKey);
            if (cleanList.length === 0) {
              if (extensionElementsByFile.delete(extKey)) {
                api.scheduleElementsRefresh({ pruneState: false, refreshChunks: true });
              }
              return 0;
            }
            extensionElementsByFile.set(extKey, cleanList);
            if (!knownExtensionElementIdsByExt.has(extKey)) {
              knownExtensionElementIdsByExt.set(extKey, new Set());
            }
            const knownSet = knownExtensionElementIdsByExt.get(extKey);
            for (const el of cleanList) knownSet.add(el.id);
            if (!hadEntry) {
              registerCleanup(() => {
                if (extensionElementsByFile.delete(extKey)) {
                  api.scheduleElementsRefresh({ pruneState: false, refreshChunks: true });
                }
              });
            }
            api.scheduleElementsRefresh({ pruneState: false, refreshChunks: true });
            return cleanList.length;
          },
          unregisterElements() {
            if (extensionElementsByFile.delete(extKey)) {
              api.scheduleElementsRefresh({ pruneState: false, refreshChunks: true });
            }
          },
        },
      };
      return { scopedHost, cleanups, lifecycleState };
    }

    // Pont postMessage (fallback lorsque index.html est ouvert en file:// et que fetch() est bloqué)
    const iframeBridgeHosts = new Map(); // filename -> scopedHost
    window.addEventListener("message", (ev) => {
      const msg = ev.data;
      if (!msg || typeof msg !== "object" || msg.channel !== "assemblage_ext") return;
      const fname = String(msg.filename || "");
      const host = iframeBridgeHosts.get(fname);
      if (!host) return;
      if (msg.cmd === "toast") host.ui.showToast(msg.text || "");
      else if (msg.cmd === "modal") {
        const opts = Object.assign({}, msg.opts || {});
        opts.onMount = (bodyEl) => {
          bodyEl.querySelectorAll("[data-ext-click]").forEach((el) => {
            el.addEventListener("click", () => {
              const rec = activeExtensions.get(fname);
              if (rec && rec.iframe && rec.iframe.contentWindow) {
                rec.iframe.contentWindow.postMessage({
                  channel: "assemblage_host",
                  event: "modal_click",
                  action: String(el.dataset.extClick || ""),
                  value: String(el.dataset.extValue || ""),
                }, "*");
              }
            });
          });
        };
        host.ui.showModal(opts);
      } else if (msg.cmd === "inject_style") {
        const cssText = String(msg.css || "");
        if (cssText) {
          const stId = `ext-iframe-style-${fname.replace(/[^a-z0-9]/gi, "_")}`;
          const prev = document.getElementById(stId);
          if (prev) prev.remove();
          const st = document.createElement("style");
          st.id = stId;
          st.dataset.extFile = fname;
          st.textContent = cssText;
          document.head.appendChild(st);
        }
      } else if (msg.cmd === "state_set") host.state.set(msg.patch || {}, true);
      else if (msg.cmd === "register_elements") host.game.registerElements(Array.isArray(msg.elements) ? msg.elements : []);
      else if (msg.cmd === "unregister_elements") host.game.unregisterElements();
      else if (msg.cmd === "add_element_action") {
        const actionId = String(msg.id || fname);
        host.ui.addElementAction({
          id: actionId,
          elementId: String(msg.elementId || ""),
          buttonText: msg.buttonText || "Ouvrir l'élément",
          icon: msg.icon || "",
          accentColor: msg.accentColor || "",
          onClick: (el) => {
            const rec = activeExtensions.get(fname);
            if (rec && rec.iframe && rec.iframe.contentWindow) {
              rec.iframe.contentWindow.postMessage({
                channel: "assemblage_host",
                event: "element_action_click",
                id: actionId,
                elementId: el ? el.id : "",
              }, "*");
            }
          },
        });
      } else if (msg.cmd === "set_alien_color_map") {
        if (host._alienColorMapUnhook) { host._alienColorMapUnhook(); host._alienColorMapUnhook = null; }
        const colorMap = (msg.colorMap && typeof msg.colorMap === "object") ? msg.colorMap : null;
        if (colorMap && Object.keys(colorMap).length > 0) {
          if (!ctx.__assemblageColorHooked) {
            const proto = Object.getPrototypeOf(ctx);
            const fillDesc = Object.getOwnPropertyDescriptor(proto, "fillStyle");
            const strokeDesc = Object.getOwnPropertyDescriptor(proto, "strokeStyle");
            if (fillDesc && fillDesc.set && strokeDesc && strokeDesc.set) {
              ctx.__assemblageColorMapper = null;
              ctx.__assemblageColorHooked = true;
              Object.defineProperty(ctx, "fillStyle", {
                configurable: true,
                get() { return fillDesc.get.call(this); },
                set(val) { fillDesc.set.call(this, this.__assemblageColorMapper ? this.__assemblageColorMapper(val) : val); },
              });
              Object.defineProperty(ctx, "strokeStyle", {
                configurable: true,
                get() { return strokeDesc.get.call(this); },
                set(val) { strokeDesc.set.call(this, this.__assemblageColorMapper ? this.__assemblageColorMapper(val) : val); },
              });
            }
          }
          host._alienColorMapUnhook = host.hooks.wrap("drawAlien", (orig, t) => {
            const prevMapper = ctx.__assemblageColorMapper;
            ctx.__assemblageColorMapper = (value) => {
              const mapped = (typeof value === "string" && Object.prototype.hasOwnProperty.call(colorMap, value))
                ? colorMap[value]
                : value;
              return prevMapper ? prevMapper(mapped) : mapped;
            };
            try {
              return orig(t);
            } finally {
              ctx.__assemblageColorMapper = prevMapper;
            }
          });
        }
      } else if (msg.cmd === "add_setting_toggle") {
        const toggleId = String(msg.id || fname);
        host.ui.addSettingToggle({
          id: toggleId,
          label: msg.label,
          desc: msg.desc,
          checked: Boolean(msg.checked),
          position: msg.position,
          onChange: (val) => {
            const rec = activeExtensions.get(fname);
            if (rec && rec.iframe && rec.iframe.contentWindow) {
              rec.iframe.contentWindow.postMessage({ channel: "assemblage_host", event: "toggle_change", id: toggleId, value: val }, "*");
            }
          },
        });
      } else if (msg.cmd === "add_setting_button") {
        const btnId = String(msg.id || fname);
        host.ui.addSettingButton({
          id: btnId,
          label: msg.label,
          desc: msg.desc,
          buttonText: msg.buttonText || "Ouvrir",
          onClick: () => {
            const rec = activeExtensions.get(fname);
            if (rec && rec.iframe && rec.iframe.contentWindow) {
              rec.iframe.contentWindow.postMessage({ channel: "assemblage_host", event: "button_click", id: btnId }, "*");
            }
          },
        });
      } else if (msg.cmd === "set_alien_filter") {
        const filterStr = String(msg.filter || "none").trim();
        if (host._alienFilterUnhook) { host._alienFilterUnhook(); host._alienFilterUnhook = null; }
        if (filterStr && filterStr !== "none") {
          // Optimisation : pour un filtre grayscale/contrast, remapper fillStyle/strokeStyle en JS
          // au lieu d'utiliser ctx.filter (très lent sur Canvas2D à chaque primitive).
          const isSimpleGrayscale = /^(?:\s*(?:grayscale\([^)]*\)|contrast\([^)]*\))\s*)+$/i.test(filterStr) && /grayscale\(/i.test(filterStr);
          if (isSimpleGrayscale) {
            const contrastMatch = /contrast\(\s*([\d.]+)(%?)\s*\)/i.exec(filterStr);
            let contrast = 1;
            if (contrastMatch) {
              contrast = Number(contrastMatch[1]);
              if (contrastMatch[2] === "%") contrast /= 100;
            }
            const cache = new Map();
            const toGray = (value) => {
              if (typeof value !== "string") return value;
              const hit = cache.get(value);
              if (hit !== undefined) return hit;
              const s = value.trim();
              let rgba = null;
              if (s.charCodeAt(0) === 35) {
                const hex = s.slice(1);
                if (hex.length === 3 || hex.length === 4) {
                  rgba = [
                    parseInt(hex[0] + hex[0], 16),
                    parseInt(hex[1] + hex[1], 16),
                    parseInt(hex[2] + hex[2], 16),
                    hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1,
                  ];
                } else if (hex.length === 6 || hex.length === 8) {
                  rgba = [
                    parseInt(hex.slice(0, 2), 16),
                    parseInt(hex.slice(2, 4), 16),
                    parseInt(hex.slice(4, 6), 16),
                    hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
                  ];
                }
              } else {
                const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(s);
                if (m) rgba = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
              }
              if (!rgba) { cache.set(value, value); return value; }
              let lum = 0.2126 * rgba[0] + 0.7152 * rgba[1] + 0.0722 * rgba[2];
              lum = Math.max(0, Math.min(255, Math.round((lum - 128) * contrast + 128)));
              const out = rgba[3] >= 0.999 ? `rgb(${lum},${lum},${lum})` : `rgba(${lum},${lum},${lum},${rgba[3]})`;
              cache.set(value, out);
              return out;
            };
            if (!ctx.__assemblageColorHooked) {
              const proto = Object.getPrototypeOf(ctx);
              const fillDesc = Object.getOwnPropertyDescriptor(proto, "fillStyle");
              const strokeDesc = Object.getOwnPropertyDescriptor(proto, "strokeStyle");
              if (fillDesc && fillDesc.set && strokeDesc && strokeDesc.set) {
                ctx.__assemblageColorMapper = null;
                ctx.__assemblageColorHooked = true;
                Object.defineProperty(ctx, "fillStyle", {
                  configurable: true,
                  get() { return fillDesc.get.call(this); },
                  set(v) { const fn = this.__assemblageColorMapper; fillDesc.set.call(this, fn ? fn(v) : v); },
                });
                Object.defineProperty(ctx, "strokeStyle", {
                  configurable: true,
                  get() { return strokeDesc.get.call(this); },
                  set(v) { const fn = this.__assemblageColorMapper; strokeDesc.set.call(this, fn ? fn(v) : v); },
                });
              }
            }
            host._alienFilterUnhook = host.hooks.wrap("drawAlien", (orig, t) => {
              const prevMapper = ctx.__assemblageColorMapper;
              ctx.__assemblageColorMapper = (value) => toGray(prevMapper ? prevMapper(value) : value);
              try {
                return orig(t);
              } finally {
                ctx.__assemblageColorMapper = prevMapper;
              }
            });
          } else {
            host._alienFilterUnhook = host.hooks.wrap("drawAlien", (orig, t) => {
              ctx.save();
              ctx.filter = filterStr;
              orig(t);
              ctx.restore();
            });
          }
        }
      }
    });

    return {
      createScopedHost,
      iframeBridgeHosts,
    };
  };
})();
