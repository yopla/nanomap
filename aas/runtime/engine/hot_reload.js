// Rechargement à chaud des configurations, biomes, acteurs, visuels et extensions HTML en environnement dev local.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createHotReloadManager = function createHotReloadManager(app) {
    const { consts, data, state, world, api } = app;
    const {
      ASSET_BASE,
      EXT_FETCH_CONCURRENCY = 4,
      EXT_HTML_AUTO_CHECK_MAX = 8,
      EXT_HTML_CHECK_COOLDOWN_MS = 12000,
      HOT_REFRESH_COOLDOWN_MS = 3000,
    } = consts;
    const {
      AssemblageVisuals,
      chunks,
      alien,
      extensionStates,
      activeExtensions,
      loadedBiomeGenHtmlHash,
      loadedBiomeGenDeps,
      loadedExtensionHtmlHash,
      loadedExtensionDeps,
      loadedExtensionStyles,
    } = world;

    let lastHotRefreshAt = 0;
    let hotRefreshInFlight = false;
    let lastExtHtmlCheckAt = 0;

    const snaps = data.lastRemoteSnaps || {};
    let lastRemoteCfgSnap = snaps.cfg || "";
    let lastRemoteElemsSnap = snaps.elems || "";
    let lastRemoteExtsSnap = snaps.exts || "";
    let lastRemoteAnchorsSnap = snaps.anchors || "";
    let lastRemoteActorsSnap = snaps.actors || "";
    let lastRemoteDialoguesSnap = snaps.dialogues || "";
    let lastRemoteQuestsSnap = snaps.quests || "";
    let lastRemoteTagsSnap = snaps.tags || "";
    let lastRemoteRewardsSnap = snaps.rewards || "";
    let lastRemoteVisualsManifestSnap = snaps.visuals || "";
    let lastRemoteMiniGDSnap = snaps.minigd || "";
    let lastCssHash = "";

    function hashTextQuick(str) {
      if (window.AssemblageRuntime && typeof window.AssemblageRuntime.hashFnv1a === "function") {
        return window.AssemblageRuntime.hashFnv1a(str);
      }
      const s = String(str || "");
      let h = 2166136261 >>> 0;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h.toString(16);
    }

    function isLocalDevEnvironment() {
      if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return false;
      const qs = String(window.location.search || "");
      if (/[?&](hotreload|dev)=1\b/i.test(qs)) return true;
      if (/[?&]hotreload=0\b/i.test(qs)) return false;
      const host = String(window.location.hostname || "").toLowerCase();
      if (!host || host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".local")) return true;
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return true;
      return false;
    }

    async function hotReloadMainStylesheet() {
      if (typeof document === "undefined") return false;
      const linkEl = document.getElementById("assemblage-main-css");
      if (!linkEl) return false;
      const baseHref = `${ASSET_BASE}runtime/assemblage.css`;
      try {
        const resp = await fetch(`${baseHref}?_ts=${Date.now()}`, { cache: "no-store" });
        if (!resp.ok) return false;
        const cssText = await resp.text();
        if (!cssText.trim()) return false;
        const nextHash = hashTextQuick(cssText);
        if (!lastCssHash) {
          lastCssHash = nextHash;
          return false;
        }
        if (nextHash === lastCssHash) return false;
        lastCssHash = nextHash;
        await new Promise((resolve) => {
          const nextLink = document.createElement("link");
          nextLink.rel = "stylesheet";
          nextLink.href = `${baseHref}?_ts=${Date.now()}`;
          let settled = false;
          const finish = (ok) => {
            if (settled) return;
            settled = true;
            if (ok) {
              linkEl.removeAttribute("id");
              nextLink.id = "assemblage-main-css";
              try { linkEl.remove(); } catch (_re) {}
            } else {
              try { nextLink.remove(); } catch (_re2) {}
            }
            resolve(ok);
          };
          nextLink.onload = () => finish(true);
          nextLink.onerror = () => finish(false);
          setTimeout(() => finish(true), 1500);
          linkEl.insertAdjacentElement("afterend", nextLink);
        });
        return true;
      } catch (_e) {
        return false;
      }
    }

    async function hotReloadVersionBadge() {
      if (typeof document === "undefined") return false;
      const badgeEl = document.getElementById("version-badge");
      if (!badgeEl) return false;
      try {
        const path = window.location.pathname || "index.html";
        const pageUrl = path.endsWith("/") ? `${path}index.html` : path;
        const sep = pageUrl.includes("?") ? "&" : "?";
        const resp = await fetch(`${pageUrl}${sep}_ts=${Date.now()}`, { cache: "no-store" });
        if (!resp.ok) return false;
        const htmlText = await resp.text();
        const m = htmlText.match(/<div\s+id="version-badge"[^>]*>([\s\S]*?)<\/div>/i);
        if (!m) return false;
        const nextVer = String(m[1] || "").trim();
        if (!nextVer || badgeEl.textContent.trim() === nextVer) return false;
        badgeEl.textContent = nextVer;
        return true;
      } catch (_e) {
        return false;
      }
    }

    if (isLocalDevEnvironment()) {
      hotReloadMainStylesheet().catch(() => {});
    }

    async function checkAndReloadBiomeGenerator(genId) {
      if (!genId || typeof api.getBiomeGeneratorUrl !== "function") return false;
      try {
        const genResp = await fetch(`${api.getBiomeGeneratorUrl(genId)}?_ts=${Date.now()}`, { cache: "no-store" });
        if (!genResp.ok) return false;
        const genHtml = await genResp.text();
        let combined = genHtml;
        const genDeps = loadedBiomeGenDeps.get(genId) || [];
        if (genDeps.length > 0) {
          const depTexts = await Promise.all(genDeps.map(async (depUrl) => {
            try {
              const dr = await fetch(`${depUrl}?_ts=${Date.now()}`, { cache: "no-store" });
              return dr.ok ? await dr.text() : "";
            } catch (_de) {
              return "";
            }
          }));
          for (let di = 0; di < genDeps.length; di++) {
            combined += "\n/*DEP:" + genDeps[di] + "*/\n" + depTexts[di];
          }
        }
        const genHash = api.hashBiomeGenHtml(combined);
        if (loadedBiomeGenHtmlHash.get(genId) !== genHash) {
          await api.ensureBiomeGeneratorLoaded(genId, true);
          return true;
        }
      } catch (_e) {}
      return false;
    }

    async function hotRefreshRemoteData(force = false, opts = null) {
      if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return false;
      const fromShip = Boolean(opts && typeof opts === "object" && opts.fromShip);
      if (!force && !isLocalDevEnvironment()) return false;
      const silent = Boolean(opts && typeof opts === "object" && opts.silent);
      const deferChunkRefresh = Boolean(opts && typeof opts === "object" && opts.deferChunkRefresh);
      const forceSubChecks = Boolean(force || fromShip);
      const cooldownMs = fromShip ? 350 : HOT_REFRESH_COOLDOWN_MS;
      const now = Date.now();
      if (hotRefreshInFlight) return false;
      if (!force && (now - lastHotRefreshAt) < cooldownMs) return false;
      hotRefreshInFlight = true;
      lastHotRefreshAt = now;

      try {
        let [
          remoteCfg,
          remoteElems,
          remoteExts,
          remoteAnchors,
          remoteActors,
          remoteDialogues,
          remoteQuests,
          remoteTags,
          remoteRewards,
          remoteVisualsManifest,
          remoteScenarioMiniGD,
          remoteGlobalMiniGD,
          cssReloaded,
          badgeReloaded,
        ] = await Promise.all([
          api.fetchJsonNoCache("game_config.json"),
          api.fetchJsonNoCache("config/elements/elements_data.json"),
          api.fetchJsonNoCache("config/extensions.json"),
          api.fetchJsonNoCache("config/anchors.json"),
          api.fetchJsonNoCache("config/actors.json"),
          api.fetchJsonNoCache("config/dialogues.json"),
          api.fetchJsonNoCache("config/quests.json"),
          api.fetchJsonNoCache("config/tags.json"),
          api.fetchJsonNoCache("config/rewards.json"),
          api.fetchJsonNoCache("config/visuals/manifest.json"),
          api.fetchJsonNoCache("config/minigd_manifest.json"),
          api.fetchJsonNoCache(`${ASSET_BASE}extensions/minigd/manifest.json`),
          hotReloadMainStylesheet(),
          hotReloadVersionBadge(),
        ]);

        // Fallback si les JSON séparés ne sont pas publiés (ex: seul index.html + extensions/ sur GitHub Pages)
        if (!remoteCfg || !remoteElems || !remoteExts || !remoteAnchors || !remoteActors || !remoteDialogues || !remoteQuests || !remoteTags || !remoteRewards || !remoteVisualsManifest) {
          const embedded = await api.fetchEmbeddedDataFromHtml();
          if (embedded) {
            if (!remoteCfg && embedded.cfg) remoteCfg = embedded.cfg;
            if (!remoteElems && embedded.elems) remoteElems = embedded.elems;
            if (!remoteExts && embedded.exts) remoteExts = embedded.exts;
            if (!remoteAnchors && embedded.anchors) remoteAnchors = embedded.anchors;
            if (!remoteActors && embedded.actors) remoteActors = embedded.actors;
            if (!remoteDialogues && embedded.dialogues) remoteDialogues = embedded.dialogues;
            if (!remoteQuests && embedded.quests) remoteQuests = embedded.quests;
            if (!remoteTags && embedded.tags) remoteTags = embedded.tags;
            if (!remoteRewards && embedded.rewards) remoteRewards = embedded.rewards;
            if (!remoteVisualsManifest && embedded.visualPacks) remoteVisualsManifest = embedded.visualPacks;
            if (!remoteScenarioMiniGD && !remoteGlobalMiniGD && embedded.minigd) remoteScenarioMiniGD = embedded.minigd;
          }
        }

        let uiChanged = Boolean(cssReloaded);
        let baseElementsChanged = false;
        let extManifestChanged = false;
        let extHotReloaded = false;
        let visualsChanged = false;
        let worldRedrawNeeded = Boolean(cssReloaded);

        const remoteMiniGD = (remoteScenarioMiniGD && Array.isArray(remoteScenarioMiniGD.games)) ? remoteScenarioMiniGD : remoteGlobalMiniGD;
        if (remoteMiniGD && Array.isArray(remoteMiniGD.games)) {
          const mgdSnap = JSON.stringify(remoteMiniGD);
          if (mgdSnap !== lastRemoteMiniGDSnap) {
            lastRemoteMiniGDSnap = mgdSnap;
            data.minigdManifest = remoteMiniGD;
            window.AssemblageMiniGDManifest = remoteMiniGD;
            uiChanged = true;
          }
        }

        if (remoteCfg && typeof remoteCfg === "object") {
          const snap = JSON.stringify(remoteCfg);
          if (snap !== lastRemoteCfgSnap) {
            lastRemoteCfgSnap = snap;
            const prevBiomeKey = JSON.stringify(state.activeBiome || {});
            const prevIntKey = JSON.stringify(data.gameConfig?.biomeIntegrator || {});
            for (const k of Object.keys(data.gameConfig)) delete data.gameConfig[k];
            Object.assign(data.gameConfig, remoteCfg);
            api.ensureBiomesSpriteSheetLoaded(true);
            if (typeof api.ensureShipMenuSpriteSheetLoaded === "function") {
              api.ensureShipMenuSpriteSheetLoaded(true);
            }
            api.applyGameConfigParams();
            const slotBiomeSeeds = state.slotBiomeSeeds;
            if (slotBiomeSeeds && Object.keys(slotBiomeSeeds).length > 0) {
              api.applySlotBiomeSeeds(slotBiomeSeeds);
              api.applyActiveBiomeParams(state.activeBiomeId);
            }
            await api.ensureBiomeGeneratorLoaded(state.activeBiomeGeneratorId, false);
            if (typeof api.syncBiomeDefaultParallax25D === "function") {
              api.syncBiomeDefaultParallax25D();
            }
            api.resolveAnchors();
            const nextBiomeKey = JSON.stringify(state.activeBiome || {});
            const nextIntKey = JSON.stringify(data.gameConfig?.biomeIntegrator || {});
            if (prevBiomeKey !== nextBiomeKey || prevIntKey !== nextIntKey) {
              if (deferChunkRefresh && !state.uiOpen) {
                state.pendingChunkRefresh = true;
              } else {
                if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
                chunks.clear();
                state.lastCenterKey = "";
                api.updateChunks(alien.x, alien.y);
              }
            }
            uiChanged = true;
            worldRedrawNeeded = true;
          }
        }

        // Recharge à chaud tous les générateurs de biomes déjà chargés (biome actif, biome_base, sous-biomes)
        const genIdsToCheck = new Set(loadedBiomeGenHtmlHash.keys());
        if (forceSubChecks && state.activeBiomeGeneratorId) {
          genIdsToCheck.add(state.activeBiomeGeneratorId);
        }
        if (genIdsToCheck.size > 0) {
          let anyGenReloaded = false;
          for (const gid of genIdsToCheck) {
            if (await checkAndReloadBiomeGenerator(gid)) {
              anyGenReloaded = true;
            }
          }
          if (anyGenReloaded) {
            if (window.AssemblageBiomeIntegrator && typeof window.AssemblageBiomeIntegrator.invalidateCache === "function") {
              window.AssemblageBiomeIntegrator.invalidateCache();
            }
            if (typeof api.syncBiomeDefaultParallax25D === "function") {
              api.syncBiomeDefaultParallax25D();
            }
            api.resolveAnchors();
            if (deferChunkRefresh && !state.uiOpen) {
              state.pendingChunkRefresh = true;
            } else {
              if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
              chunks.clear();
              state.lastCenterKey = "";
              api.updateChunks(alien.x, alien.y);
            }
            uiChanged = true;
            worldRedrawNeeded = true;
          }
        }

        // Recharge à chaud les scripts d'acteurs (config/actors/*.js) modifiés sur disque
        if (typeof api.reloadModifiedActorScripts === "function" && await api.reloadModifiedActorScripts()) {
          api.respawnAllLoadedChunkActors();
          const curGen = api.getActiveBiomeGenerator();
          if (curGen && Array.isArray(curGen.nativeActorIds) && curGen.nativeActorIds.length > 0) {
            if (deferChunkRefresh && !state.uiOpen) {
              state.pendingChunkRefresh = true;
            } else {
              chunks.clear();
              state.lastCenterKey = "";
              api.updateChunks(alien.x, alien.y);
            }
          }
          uiChanged = true;
          worldRedrawNeeded = true;
        }

        if (remoteElems && Array.isArray(remoteElems.elements)) {
          const snap = JSON.stringify(remoteElems);
          if (snap !== lastRemoteElemsSnap) {
            lastRemoteElemsSnap = snap;
            data.baseElementsData = remoteElems;
            baseElementsChanged = true;
            uiChanged = true;
            worldRedrawNeeded = true;
            api.ensureElementsSpriteSheetLoaded(true);
          }
        }

        if (remoteTags && Array.isArray(remoteTags.tags)) {
          const snap = JSON.stringify(remoteTags);
          if (snap !== lastRemoteTagsSnap) {
            lastRemoteTagsSnap = snap;
            data.tagsData = remoteTags;
            extManifestChanged = true;
            uiChanged = true;
          }
        }

        if (remoteRewards && typeof remoteRewards === "object") {
          const snap = JSON.stringify(remoteRewards);
          if (snap !== lastRemoteRewardsSnap) {
            lastRemoteRewardsSnap = snap;
            data.rewardsData = remoteRewards;
            uiChanged = true;
          }
        }

        if (remoteDialogues && Array.isArray(remoteDialogues.dialogues)) {
          const snap = JSON.stringify(remoteDialogues);
          if (snap !== lastRemoteDialoguesSnap) {
            lastRemoteDialoguesSnap = snap;
            data.dialoguesData = remoteDialogues;
            const dlgSvc = world.hostServicesMap && world.hostServicesMap.get("dialogue");
            if (dlgSvc && typeof dlgSvc.refreshActive === "function") {
              dlgSvc.refreshActive();
            }
            uiChanged = true;
          }
        }

        let questsChanged = false;
        if (remoteQuests && Array.isArray(remoteQuests.quests)) {
          const snap = JSON.stringify(remoteQuests);
          if (snap !== lastRemoteQuestsSnap) {
            lastRemoteQuestsSnap = snap;
            data.questsData = remoteQuests;
            questsChanged = true;
            uiChanged = true;
            worldRedrawNeeded = true;
          }
        }

        if (remoteVisualsManifest && Array.isArray(remoteVisualsManifest.packs)) {
          const snap = JSON.stringify(remoteVisualsManifest);
          if (snap !== lastRemoteVisualsManifestSnap) {
            lastRemoteVisualsManifestSnap = snap;
            AssemblageVisuals.setManifest(remoteVisualsManifest);
            visualsChanged = true;
          }
        }
        const [packsReloaded, sheetsReloaded, rigsReloaded, cinsReloaded] = await Promise.all([
          AssemblageVisuals.reloadLoadedPacks(),
          typeof AssemblageVisuals.reloadLoadedSpriteSheets === "function"
            ? AssemblageVisuals.reloadLoadedSpriteSheets()
            : Promise.resolve(false),
          (window.AssemblageRigs && typeof window.AssemblageRigs.reloadLoadedRigs === "function")
            ? window.AssemblageRigs.reloadLoadedRigs()
            : Promise.resolve(false),
          (window.AssemblageCinematics && typeof window.AssemblageCinematics.reloadLoadedCinematics === "function")
            ? window.AssemblageCinematics.reloadLoadedCinematics()
            : Promise.resolve(false),
        ]);
        if (packsReloaded || sheetsReloaded || rigsReloaded || cinsReloaded) {
          visualsChanged = true;
        }
        if (visualsChanged) {
          if (world.rewardManager && typeof world.rewardManager.clearVisualCaches === "function") {
            world.rewardManager.clearVisualCaches();
          }
          if (typeof api.hydratePendingSpriteIcons === "function") {
            api.hydratePendingSpriteIcons();
          }
          uiChanged = true;
          worldRedrawNeeded = true;
        }

        const prevCondSigs = new Map();
        const prevDeactSigs = new Map();
        const prevUiSigs = new Map();

        if (remoteExts && Array.isArray(remoteExts.extensions)) {
          const snap = JSON.stringify(remoteExts);
          if (snap !== lastRemoteExtsSnap) {
            const curExtsData = data.extensionsData;
            const prevExtList = Array.isArray(curExtsData?.extensions) ? curExtsData.extensions : [];
            for (const prevDef of prevExtList) {
              const pkey = api.getExtKey(prevDef);
              if (!pkey) continue;
              if (extensionStates.has(pkey) || activeExtensions.has(pkey)) {
                prevCondSigs.set(pkey, api.getExtensionConditionSignature(prevDef));
                prevDeactSigs.set(pkey, api.getExtensionDeactivateSignature(prevDef));
              }
              if (activeExtensions.has(pkey)) {
                prevUiSigs.set(pkey, JSON.stringify({
                  name: prevDef.name || "",
                  icon: prevDef.icon || "",
                  accentColor: prevDef.accentColor || "",
                  description: prevDef.description || "",
                  ui: prevDef.ui || {},
                }));
              }
            }
            lastRemoteExtsSnap = snap;
            data.extensionsData = remoteExts;
            if (window.AssemblageMinigdVotes) window.AssemblageMinigdVotes.configureFromExtensions(data.extensionsData);
            extManifestChanged = true;
            uiChanged = true;
          }
        }

        if (remoteAnchors && Array.isArray(remoteAnchors.anchors)) {
          const snap = JSON.stringify(remoteAnchors);
          if (snap !== lastRemoteAnchorsSnap) {
            lastRemoteAnchorsSnap = snap;
            data.anchorsData = remoteAnchors;
            api.resolveAnchors();
            extManifestChanged = true;
            worldRedrawNeeded = true;
          }
        }

        if (remoteActors && Array.isArray(remoteActors.actors)) {
          const snap = JSON.stringify(remoteActors);
          if (snap !== lastRemoteActorsSnap) {
            lastRemoteActorsSnap = snap;
            data.actorsData = remoteActors;
            const hostActorsApi = world.hostActorsApi;
            if (typeof api.ensureActorsLoadedForList === "function" && hostActorsApi) {
              if (api.isIntegratedBiome && api.isIntegratedBiome(state.activeBiome)) {
                const integratedActors = [];
                for (const ib of (Array.isArray(state.biomes) ? state.biomes : [])) {
                  if (ib && ib.id && !api.isIntegratedBiome(ib) && ib.integrated === true) {
                    integratedActors.push(...hostActorsApi.getForBiome(ib.id));
                  }
                }
                await api.ensureActorsLoadedForList(integratedActors, false);
              } else {
                await api.ensureActorsLoadedForList(hostActorsApi.getForBiome(state.activeBiomeId), false);
              }
            }
            api.respawnAllLoadedChunkActors();
            const curGen = api.getActiveBiomeGenerator();
            if (curGen && Array.isArray(curGen.nativeActorIds) && curGen.nativeActorIds.length > 0) {
              if (deferChunkRefresh && !state.uiOpen) {
                state.pendingChunkRefresh = true;
              } else {
                if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
                chunks.clear();
                state.lastCenterKey = "";
                api.updateChunks(alien.x, alien.y);
              }
            }
            uiChanged = true;
            worldRedrawNeeded = true;
          }
        }

        const enabledByKey = new Map();
        const curExtensionsData = data.extensionsData;
        const extList = Array.isArray(curExtensionsData?.extensions) ? curExtensionsData.extensions : [];
        if (extManifestChanged || activeExtensions.size > 0) {
          for (const extDef of extList) {
            const ekey = api.getExtKey(extDef);
            if (ekey && extDef.enabled !== false) enabledByKey.set(ekey, extDef);
          }
        }
        if (extManifestChanged) {
          for (const ekey of Array.from(activeExtensions.keys())) {
            if (!enabledByKey.has(ekey)) {
              const rec = activeExtensions.get(ekey);
              const fname = String(rec?.extDef?.filename || ekey);
              api.deactivateExtension(ekey, { immediate: true });
              const stillUsesFile = Array.from(activeExtensions.values()).some((r) => String(r?.extDef?.filename || "") === fname);
              if (!stillUsesFile) {
                delete window.AssemblageExtensions[fname];
                loadedExtensionHtmlHash.delete(fname);
                loadedExtensionDeps.delete(fname);
                loadedExtensionStyles.delete(fname);
              }
              extHotReloaded = true;
            }
          }

          if (api.revokeChangedExtensions(prevCondSigs, prevDeactSigs)) {
            extHotReloaded = true;
            api.saveCurrentSlot(true);
          }

          for (const ekey of Array.from(activeExtensions.keys())) {
            const curDef = enabledByKey.get(ekey);
            if (!curDef) continue;
            const nextUiSig = JSON.stringify({
              name: curDef.name || "",
              icon: curDef.icon || "",
              accentColor: curDef.accentColor || "",
              description: curDef.description || "",
              ui: curDef.ui || {},
            });
            if (prevUiSigs.has(ekey) && prevUiSigs.get(ekey) !== nextUiSig) {
              api.deactivateExtension(ekey, { immediate: true });
              await api.loadAndActivateExtension(curDef, false, false, true);
              extHotReloaded = true;
            }
          }
        }

        const activeKeysByFile = new Map();
        for (const ekey of activeExtensions.keys()) {
          const curDef = enabledByKey.get(ekey);
          if (!curDef) continue;
          const fname = String(curDef.filename || "");
          if (!fname) continue;
          if (!activeKeysByFile.has(fname)) activeKeysByFile.set(fname, []);
          activeKeysByFile.get(fname).push(ekey);
        }
        const filesToCheck = Array.from(activeKeysByFile.keys());
        const shouldCheckExtHtml = filesToCheck.length > 0 && (
          forceSubChecks ||
          extManifestChanged ||
          (filesToCheck.length <= EXT_HTML_AUTO_CHECK_MAX && (now - lastExtHtmlCheckAt) >= EXT_HTML_CHECK_COOLDOWN_MS)
        );
        if (shouldCheckExtHtml) {
          lastExtHtmlCheckAt = now;
          await api.runWithConcurrency(filesToCheck, EXT_FETCH_CONCURRENCY, async (fname) => {
            try {
              const resp = await fetch(`${ASSET_BASE}extensions/${encodeURIComponent(fname)}?_ts=${Date.now()}`, { cache: "no-store" });
              const instanceKeys = activeKeysByFile.get(fname) || [];
              if (resp.status === 404) {
                for (const k of instanceKeys) api.deactivateExtension(k, { immediate: true });
                delete window.AssemblageExtensions[fname];
                loadedExtensionHtmlHash.delete(fname);
                loadedExtensionDeps.delete(fname);
                loadedExtensionStyles.delete(fname);
                extHotReloaded = true;
                return;
              }
              if (!resp.ok) return;
              const newHtml = await resp.text();
              let combined = newHtml;
              const extDeps = loadedExtensionDeps.get(fname) || [];
              if (extDeps.length > 0) {
                const depTexts = await Promise.all(extDeps.map(async (depUrl) => {
                  try {
                    const dr = await fetch(`${depUrl}?_ts=${Date.now()}`, { cache: "no-store" });
                    return dr.ok ? await dr.text() : "";
                  } catch (_de) {
                    return "";
                  }
                }));
                for (let di = 0; di < extDeps.length; di++) {
                  combined += "\n/*DEP:" + extDeps[di] + "*/\n" + depTexts[di];
                }
              }
              const newHash = api.hashExtensionHtml(combined);
              if (loadedExtensionHtmlHash.has(fname) && loadedExtensionHtmlHash.get(fname) !== newHash) {
                for (const k of instanceKeys) api.deactivateExtension(k, { immediate: true });
                delete window.AssemblageExtensions[fname];
                loadedExtensionHtmlHash.delete(fname);
                loadedExtensionDeps.delete(fname);
                loadedExtensionStyles.delete(fname);
                let first = true;
                for (const k of instanceKeys) {
                  const def = enabledByKey.get(k);
                  if (def) {
                    await api.loadAndActivateExtension(def, false, first, true);
                    first = false;
                  }
                }
                extHotReloaded = true;
              }
            } catch (_e) {}
          });
        }

        await api.syncUnlockedExtensions(false);

        let statePruned = false;
        const shouldRefreshChunksNow = !(deferChunkRefresh && !state.uiOpen);
        if (baseElementsChanged || extHotReloaded || extManifestChanged) {
          statePruned = api.refreshWorldAndUiAfterElementsChange({ pruneState: true, refreshChunks: shouldRefreshChunksNow });
          if (!shouldRefreshChunksNow) state.pendingChunkRefresh = true;
          worldRedrawNeeded = true;
        } else if (uiChanged && state.uiOpen) {
          api.renderShipUI();
        }

        if (questsChanged || baseElementsChanged || extHotReloaded || extManifestChanged) {
          const questSvc = world.hostServicesMap && world.hostServicesMap.get("quests");
          if (questSvc) {
            if (typeof questSvc.evaluateAutoStarts === "function") questSvc.evaluateAutoStarts();
            if (typeof questSvc.reconcileAutoTriggers === "function") questSvc.reconcileAutoTriggers(true);
            if (typeof questSvc.isJournalOpen === "function" && questSvc.isJournalOpen() && typeof questSvc.refreshJournalUi === "function") {
              questSvc.refreshJournalUi();
            }
          }
        }

        if (worldRedrawNeeded && typeof api.requestPausedRedraw === "function") {
          api.requestPausedRedraw();
        }

        if (uiChanged || extHotReloaded) {
          api.emitHostEvent("content:hot_reloaded", {
            uiChanged,
            baseElementsChanged,
            extManifestChanged,
            extHotReloaded,
            visualsChanged,
            cssReloaded,
            questsChanged,
            statePruned,
            deferredChunks: state.pendingChunkRefresh,
          });
          if (!silent) {
            api.showToast(statePruned ? "🔄 Contenu mis à jour (inventaire synchronisé)" : "🔄 Contenu mis à jour");
          }
        }
        return uiChanged || extHotReloaded;
      } catch (_e) {
        return false;
      } finally {
        hotRefreshInFlight = false;
      }
    }

    async function tryRefreshExtensionsManifestFromDisk() {
      return hotRefreshRemoteData(true);
    }

    return {
      isLocalDevEnvironment,
      hotRefreshRemoteData,
      tryRefreshExtensionsManifestFromDisk,
    };
  };
})();
