// Moteur de conditions, signatures de révocation et déblocage/verrouillage d'extensions & biomes.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createConditionsEngine = function createConditionsEngine(app) {
    const { consts, data, state, world, api } = app;
    const EXT_FETCH_CONCURRENCY = consts.EXT_FETCH_CONCURRENCY || 4;
    const {
      discovered,
      inventory,
      alien,
      worldEntitiesMap,
      resolvedAnchorsById,
      extensionStates,
      activeExtensions,
      loadingExtensions,
      unlockedBiomes,
      lockedBiomes,
      hostTagsApi,
      hostActorsApi,
      hostProgressApi,
    } = world;

    const customExprCache = new Map(); // expr -> Function | null

    function evaluateSingleConditionRaw(cond, defaultType = "always") {
      const c = (cond && typeof cond === "object") ? cond : {};
      const ctype = String(c.type || defaultType);
      const cnt = Math.max(0, Number(c.count || 0));
      const elementsList = state.elementsList;
      const activeBiomeId = state.activeBiomeId;
      const playTimeSec = state.playTimeSec;
      const gameConfig = data.gameConfig;

      if (ctype === "none") return false;
      if (ctype === "always") return true;
      if (ctype === "crafted_element") {
        const eid = String(c.elementId || "");
        return Boolean(eid) && discovered.has(eid);
      }
      if (ctype === "element_count") {
        const eid = String(c.elementId || "");
        return Boolean(eid) && api.getQty(eid) >= Math.max(1, cnt);
      }
      if (ctype === "element_count_below") {
        const eid = String(c.elementId || "");
        return Boolean(eid) && api.getQty(eid) < Math.max(1, cnt);
      }
      if (ctype === "discovered_count") {
        return discovered.size >= Math.max(1, cnt);
      }
      if (ctype === "tag_discovered_count") {
        const tid = String(c.tagId || "");
        if (!tid) return false;
        let n = 0;
        for (const el of elementsList) {
          if (discovered.has(el.id) && api.itemMatchesTag(el, tid)) n++;
        }
        return n >= Math.max(1, cnt);
      }
      if (ctype === "tag_element_count") {
        const tid = String(c.tagId || "");
        if (!tid) return false;
        let total = 0;
        for (const el of elementsList) {
          if (api.itemMatchesTag(el, tid)) total += api.getQty(el.id);
        }
        return total >= Math.max(1, cnt);
      }
      if (ctype === "distance_traveled") {
        return Math.floor(alien.distance / 18) >= Math.max(1, cnt);
      }
      if (ctype === "anchor_near") {
        const aid = String(c.anchorId || "");
        const distM = api.getDistanceToAnchorMeters(aid);
        return distM !== null && distM <= Math.max(1, cnt);
      }
      if (ctype === "anchor_far") {
        const aid = String(c.anchorId || "");
        const distM = api.getDistanceToAnchorMeters(aid);
        return distM !== null && distM >= Math.max(1, cnt);
      }
      if (ctype === "anchor_tag_near") {
        const tid = String(c.tagId || "");
        if (!tid) return false;
        const maxM = Math.max(1, cnt);
        for (const a of hostTagsApi.getAnchorsByTag(tid)) {
          const d = api.getDistanceToAnchorMeters(a.id);
          if (d !== null && d <= maxM) return true;
        }
        return false;
      }
      if (ctype === "anchor_tag_far") {
        const tid = String(c.tagId || "");
        if (!tid) return false;
        const minM = Math.max(1, cnt);
        const list = hostTagsApi.getAnchorsByTag(tid);
        if (!list.length) return false;
        return list.every((a) => {
          const d = api.getDistanceToAnchorMeters(a.id);
          return d === null || d >= minM;
        });
      }
      if (ctype === "biome_visited") {
        const bid = String(c.biomeId || "");
        return Boolean(bid) && activeBiomeId === bid;
      }
      if (ctype === "biome_tag_active") {
        const tid = String(c.tagId || "");
        if (!tid) return false;
        const curB = (Array.isArray(gameConfig?.biomes) ? gameConfig.biomes : []).find((b) => b && b.id === activeBiomeId);
        return Boolean(curB && api.itemMatchesTag(curB, tid));
      }
      if (ctype === "actor_near") {
        const ref = String(c.actorId || "").trim() || String(c.tagId || "").trim();
        if (!ref) return false;
        const maxPx = Math.max(1, cnt) * 18;
        for (const ent of worldEntitiesMap.values()) {
          if (ent.dead) continue;
          const match = (ent.actorId && ent.actorId === ref) || api.itemMatchesTag(ent, ref);
          if (match && Math.hypot(ent.x - alien.x, ent.y - alien.y) <= maxPx) return true;
        }
        if (hostActorsApi && typeof hostActorsApi.getLiveCreatures === "function") {
          for (const cr of hostActorsApi.getLiveCreatures()) {
            if (!cr || cr.isWorldEntity) continue;
            const arch = cr.actorId ? hostActorsApi.get(cr.actorId) : null;
            const match = (cr.actorId && cr.actorId === ref) || (cr.kind && cr.kind === ref) || (arch && api.itemMatchesTag(arch, ref));
            if (match && Math.hypot(cr.x - alien.x, cr.y - alien.y) <= maxPx) return true;
          }
        }
        return false;
      }
      if (ctype === "actor_killed_count") {
        const ref = String(c.actorId || "").trim() || String(c.tagId || "").trim();
        if (!ref) return false;
        return hostActorsApi.getKilledCount(ref) >= Math.max(1, cnt);
      }
      if (ctype === "play_time") {
        return playTimeSec >= Math.max(1, cnt);
      }
      if (ctype === "extension_unlocked") {
        const req = String(c.requiredExtension || "");
        if (!req) return false;
        const reqDef = api.getExtensionsByFilenameMap().get(req);
        if (!reqDef || reqDef.enabled === false) return false;
        const st = extensionStates.get(api.getExtKey(reqDef)) || extensionStates.get(req);
        return Boolean(st && st.unlocked);
      }
      if (ctype === "minigd_won") {
        const mid = String(c.minigdId || "").trim();
        if (!mid) return false;
        const res = hostProgressApi.getMiniGDResult(mid);
        return Boolean(res && Number(res.wins || 0) >= Math.max(1, cnt));
      }
      if (ctype === "minigd_score") {
        const mid = String(c.minigdId || "").trim();
        if (!mid) return false;
        const res = hostProgressApi.getMiniGDResult(mid);
        return Boolean(res && Number(res.bestScore || 0) >= Math.max(1, cnt));
      }
      if (ctype === "flag_set") {
        const fk = String(c.flagKey || "").trim();
        return Boolean(fk) && Boolean(hostProgressApi.getFlag(fk, false));
      }
      if (ctype === "stat_gte") {
        const fk = String(c.flagKey || "").trim();
        return Boolean(fk) && hostProgressApi.getStat(fk) >= Math.max(1, cnt);
      }
      if (ctype === "joystick_enabled") {
        return Boolean(state.useJoystick);
      }
      if (ctype === "custom_expr") {
        const expr = String(c.expression || "").trim();
        if (!expr) return false;
        if (!customExprCache.has(expr)) {
          try {
            customExprCache.set(expr, new Function(
              "discovered", "inventory", "getQty", "alien", "activeBiomeId", "playTimeSec", "isUnlocked", "anchors", "getAnchorDist", "progress", "tags",
              `return Boolean(${expr});`
            ));
          } catch (err) {
            console.error("[Extension custom_expr compile error]", expr, err);
            customExprCache.set(expr, null);
          }
        }
        const fn = customExprCache.get(expr);
        if (!fn) return false;
        try {
          return Boolean(fn(
            discovered,
            inventory,
            api.getQty,
            alien,
            activeBiomeId,
            playTimeSec,
            api.isExtensionUnlockedFn,
            resolvedAnchorsById,
            api.getDistanceToAnchorMeters,
            hostProgressApi,
            hostTagsApi
          ));
        } catch (_e) {
          return false;
        }
      }
      return false;
    }

    function evaluateSingleCondition(cond, defaultType = "always") {
      const raw = evaluateSingleConditionRaw(cond, defaultType);
      return (cond && cond.negate) ? !raw : raw;
    }

    // Conditions multiples : une condition principale + des conditions supplémentaires
    // (cond.extra = [...]) combinées selon cond.logic ("and" = toutes, "or" = au moins une).
    function getExtraConditions(cond) {
      if (!cond || typeof cond !== "object" || !Array.isArray(cond.extra)) return [];
      return cond.extra.filter((e) => e && typeof e === "object");
    }

    function combineWithExtraConditions(primaryResult, cond) {
      const extras = getExtraConditions(cond);
      if (!extras.length) return Boolean(primaryResult);
      if (String(cond.logic || "and") === "or") {
        return Boolean(primaryResult) || extras.some((e) => evaluateSingleCondition(e, "none"));
      }
      return Boolean(primaryResult) && extras.every((e) => evaluateSingleCondition(e, "none"));
    }

    function conditionUsesType(cond, types) {
      if (!cond || typeof cond !== "object") return false;
      if (types.includes(String(cond.type || ""))) return true;
      return getExtraConditions(cond).some((e) => types.includes(String(e.type || "")));
    }

    function serializeConditionForSig(c, defaultType) {
      return {
        type: String(c.type || defaultType),
        elementId: String(c.elementId || ""),
        biomeId: String(c.biomeId || ""),
        anchorId: String(c.anchorId || ""),
        minigdId: String(c.minigdId || ""),
        flagKey: String(c.flagKey || ""),
        tagId: String(c.tagId || ""),
        negate: Boolean(c.negate),
        count: Math.max(0, Number(c.count || 0)),
        requiredExtension: String(c.requiredExtension || ""),
        expression: String(c.expression || ""),
      };
    }

    function evaluateExtensionCondition(extDef) {
      if (!extDef || extDef.enabled === false) return false;
      return combineWithExtraConditions(evaluateSingleCondition(extDef.condition, "always"), extDef.condition);
    }

    function evaluateDeactivateCondition(extDef) {
      if (!extDef || extDef.enabled === false) return false;
      const deact = extDef.deactivateCondition;
      if (!deact || typeof deact !== "object") return false;
      const dtype = String(deact.type || "none");
      if (dtype === "none") return false;
      if (dtype === "condition_not_met") return combineWithExtraConditions(!evaluateExtensionCondition(extDef), deact);
      return combineWithExtraConditions(evaluateSingleCondition(deact, "none"), deact);
    }

    function getExtensionConditionSignature(extDef) {
      const c = (extDef && extDef.condition && typeof extDef.condition === "object") ? extDef.condition : {};
      const sig = serializeConditionForSig(c, "always");
      const extras = getExtraConditions(c);
      if (extras.length) {
        sig.logic = String(c.logic || "and") === "or" ? "or" : "and";
        sig.extra = extras.map((e) => serializeConditionForSig(e, "none"));
      }
      return JSON.stringify(sig);
    }

    function getExtensionDeactivateSignature(extDef) {
      const d = (extDef && extDef.deactivateCondition && typeof extDef.deactivateCondition === "object") ? extDef.deactivateCondition : {};
      const sig = serializeConditionForSig(d, "none");
      sig.permanent = Boolean(d.permanent);
      const extras = getExtraConditions(d);
      if (extras.length) {
        sig.logic = String(d.logic || "and") === "or" ? "or" : "and";
        sig.extra = extras.map((e) => serializeConditionForSig(e, "none"));
      }
      return JSON.stringify(sig);
    }

    function revokeChangedExtensions(prevCondSigs = null, prevDeactSigs = null) {
      const extensionsData = data.extensionsData;
      const list = Array.isArray(extensionsData?.extensions) ? extensionsData.extensions : [];
      let revokedAny = false;

      for (const extDef of list) {
        const extKey = api.getExtKey(extDef);
        if (!extKey || extDef.enabled === false) continue;
        const rec = extensionStates.get(extKey);
        if (!rec) continue;

        // Si la condition de désactivation a été modifiée ou retirée, réinitialise le verrouillage définitif
        if (rec.permanently_disabled) {
          const newDeactSig = getExtensionDeactivateSignature(extDef);
          const knownDeactSig = String(rec.deactivate_sig || (prevDeactSigs ? prevDeactSigs.get(extKey) : "") || "");
          if (knownDeactSig && knownDeactSig !== newDeactSig) {
            const isStillPermanent = Boolean(extDef.deactivateCondition?.permanent) && String(extDef.deactivateCondition?.type || "none") !== "none";
            if (!isStillPermanent || !evaluateDeactivateCondition(extDef)) {
              rec.permanently_disabled = false;
              rec.deactivate_sig = newDeactSig;
              revokedAny = true;
            }
          } else if (!rec.deactivate_sig) {
            rec.deactivate_sig = newDeactSig;
          }
        }

        if (!rec.unlocked) continue;
        const newSig = getExtensionConditionSignature(extDef);
        const knownSig = String(rec.condition_sig || (prevCondSigs ? prevCondSigs.get(extKey) : "") || "");
        if (knownSig && knownSig !== newSig) {
          if (!evaluateExtensionCondition(extDef)) {
            api.deactivateExtension(extKey, { immediate: true });
            rec.unlocked = false;
            rec.unlocked_at = "";
            rec.condition_sig = "";
            rec.permanently_disabled = false;
            rec.deactivate_sig = "";
            revokedAny = true;
          } else {
            rec.condition_sig = newSig;
          }
        } else if (!rec.condition_sig) {
          rec.condition_sig = newSig;
        }
      }

      // Propagation en cascade si une extension dépendait d'une extension re-verrouillée ou désactivée
      let changed = true;
      while (changed) {
        changed = false;
        for (const extDef of list) {
          const extKey = api.getExtKey(extDef);
          if (!extKey || extDef.enabled === false) continue;
          const rec = extensionStates.get(extKey);
          if (!rec || !rec.unlocked) continue;
          const cond = extDef?.condition;
          if (conditionUsesType(cond, ["extension_unlocked"]) || (revokedAny && conditionUsesType(cond, ["custom_expr"]))) {
            if (!evaluateExtensionCondition(extDef)) {
              api.deactivateExtension(extKey, { immediate: true });
              rec.unlocked = false;
              rec.unlocked_at = "";
              rec.condition_sig = "";
              rec.permanently_disabled = false;
              rec.deactivate_sig = "";
              revokedAny = true;
              changed = true;
            }
          }
        }
      }

      return revokedAny;
    }

    function unlockExtensionByFilename(targetFilename, announce = true) {
      const target = String(targetFilename || "");
      const extDef = api.getExtensionsByFilenameMap().get(target);
      if (!extDef || extDef.enabled === false) return false;
      const extKey = api.getExtKey(extDef);
      const rec = api.getExtensionStateRecord(extKey);
      if (rec.permanently_disabled || evaluateDeactivateCondition(extDef)) return false;
      rec.manually_locked = false;
      if (rec.unlocked) {
        if (!rec.condition_sig) rec.condition_sig = getExtensionConditionSignature(extDef);
        const activeRec = activeExtensions.get(extKey);
        if (rec.enabled) {
          if (activeRec && activeRec.lifecycleState?.deactivating) {
            activeRec.lifecycleState.deactivating = false;
          } else if (!activeRec) {
            api.loadAndActivateExtension(extDef, false, false, false);
          }
        }
        return false;
      }
      rec.unlocked = true;
      rec.enabled = true;
      rec.unlocked_at = new Date().toISOString();
      rec.condition_sig = getExtensionConditionSignature(extDef);
      if (announce) {
        const mode = String(extDef.announcementMode || "title_card");
        if (mode === "title_card") {
          api.queueTitleCard(api.buildExtTitleCardOptions(extDef));
        } else if (mode === "toast") {
          api.showToast(api.buildExtToastMessage(extDef));
        }
      }
      api.loadAndActivateExtension(extDef, announce, false, !announce);
      api.emitHostEvent("extension:unlocked", { filename: target, extKey });
      api.saveCurrentSlot(true);
      return true;
    }

    function lockExtensionByFilename(targetFilename, announce = false, permanent = false) {
      const target = String(targetFilename || "");
      const extDef = api.getExtensionsByFilenameMap().get(target);
      if (!extDef) return false;
      const extKey = api.getExtKey(extDef);
      const rec = api.getExtensionStateRecord(extKey);
      const wasActive = activeExtensions.has(extKey);
      const wasUnlocked = Boolean(rec.unlocked);
      const wasManuallyLocked = Boolean(rec.manually_locked);
      const wasPermDisabled = Boolean(rec.permanently_disabled);
      if (wasActive) api.deactivateExtension(extKey, { immediate: true });
      rec.unlocked = false;
      rec.enabled = false;
      rec.manually_locked = true;
      if (permanent) rec.permanently_disabled = true;
      const changed = wasActive || wasUnlocked || !wasManuallyLocked || (permanent && !wasPermDisabled);
      if (announce && (wasActive || wasUnlocked)) {
        api.showToast(`🛑 Extension verrouillée : ${extDef.name || target}`);
      }
      if (changed) {
        api.emitHostEvent("extension:locked", { filename: target, extKey, permanent: Boolean(permanent) });
        api.saveCurrentSlot(true);
      }
      return wasActive || wasUnlocked;
    }

    function unlockBiomeById(biomeId, announce = true) {
      const bid = String(biomeId || "").trim();
      if (!bid) return false;
      const b = state.biomes.find((x) => x && x.id === bid);
      if (!b) return false;
      const wasLocked = isBiomeLocked(b);
      lockedBiomes.delete(b.id);
      unlockedBiomes.add(b.id);
      if (!wasLocked) return false;
      api.emitHostEvent("biome:unlocked", { biomeId: b.id, biome: b });
      if (announce) {
        api.showToast(`🌍 Nouveau biome débloqué : ${api.formatBiomeInlineHtml(b, 20)} !`, { html: true });
      }
      if (state.uiOpen && state.shipViewMode === "biomes") api.renderBiomesView();
      api.saveCurrentSlot(true);
      return true;
    }

    function lockBiomeById(biomeId, announce = false) {
      const bid = String(biomeId || "").trim();
      if (!bid) return false;
      const b = state.biomes.find((x) => x && x.id === bid);
      if (!b) return false;
      const wasLocked = isBiomeLocked(b);
      unlockedBiomes.delete(b.id);
      lockedBiomes.add(b.id);
      if (wasLocked) return false;
      api.emitHostEvent("biome:locked", { biomeId: b.id, biome: b });
      if (announce) {
        api.showToast(`🔒 Biome verrouillé : ${api.formatBiomeInlineHtml(b, 20)}`, { html: true });
      }
      if (state.uiOpen && state.shipViewMode === "biomes") api.renderBiomesView();
      api.saveCurrentSlot(true);
      return true;
    }

    function isBiomeLocked(b) {
      if (!b || !b.id) return false;
      if (lockedBiomes.has(b.id)) return true;
      if (!b.locked) return false;
      if (unlockedBiomes.has(b.id)) return false;
      const uc = b.unlockCondition;
      if (uc && typeof uc === "object" && uc.type && uc.type !== "none") {
        if (combineWithExtraConditions(evaluateSingleCondition(uc, "none"), uc)) {
          unlockedBiomes.add(b.id);
          return false;
        }
      }
      return true;
    }

    function syncUnlockedBiomes(silentRestore = false) {
      let unlockedAny = false;
      for (const b of state.biomes) {
        if (!b || !b.id || !b.locked || unlockedBiomes.has(b.id)) continue;
        const uc = b.unlockCondition;
        if (!uc || typeof uc !== "object" || !uc.type || uc.type === "none") continue;
        if (combineWithExtraConditions(evaluateSingleCondition(uc, "none"), uc)) {
          unlockedBiomes.add(b.id);
          unlockedAny = true;
          if (!silentRestore) {
            api.showToast(`🌍 Nouveau biome débloqué : ${api.formatBiomeInlineHtml(b, 20)} !`, { html: true });
          }
        }
      }
      if (unlockedAny) {
        if (state.uiOpen && state.shipViewMode === "biomes") api.renderBiomesView();
        api.saveCurrentSlot(true);
      }
      return unlockedAny;
    }

    function syncUnlockedExtensions(silentRestore = false) {
      syncUnlockedBiomes(silentRestore);
      const extensionsData = data.extensionsData;
      const rawList = Array.isArray(extensionsData?.extensions) ? extensionsData.extensions : [];
      const list = rawList.slice().sort((a, b) => Number(a?.priority || 0) - Number(b?.priority || 0));
      const toLoad = [];
      const plannedLoadKeys = new Set();
      const freshTitleCards = [];
      const freshToasts = [];
      const freshDeactTitleCards = [];
      const freshDeactToasts = [];
      let anyStateChange = false;
      if (silentRestore && revokeChangedExtensions(null, null)) {
        anyStateChange = true;
      }
      for (const extDef of list) {
        const fname = String(extDef?.filename || "");
        const extKey = api.getExtKey(extDef);
        if (!fname || !extKey || extDef.enabled === false) continue;
        if (Array.isArray(extDef.requires) && extDef.requires.length > 0) {
          const missingReq = extDef.requires.some((r) => !api.isExtensionUnlockedFn(r));
          if (missingReq) continue;
        }
        if (Array.isArray(extDef.conflictsWith) && extDef.conflictsWith.length > 0) {
          const extMap = api.getExtensionsByFilenameMap();
          const hasConflict = extDef.conflictsWith.some((c) => {
            const cStr = String(c || "").trim();
            if (!cStr) return false;
            const cDef = extMap.get(cStr);
            const cKey = cDef ? api.getExtKey(cDef) : cStr;
            return activeExtensions.has(cKey) || plannedLoadKeys.has(cKey);
          });
          if (hasConflict) {
            if (activeExtensions.has(extKey)) api.deactivateExtension(extKey, { immediate: true });
            continue;
          }
        }
        const rec = extensionStates.get(extKey);

        if (rec && (rec.permanently_disabled || rec.manually_locked)) {
          if (activeExtensions.has(extKey)) api.deactivateExtension(extKey, { immediate: true });
          continue;
        }

        if (rec && rec.unlocked) {
          const shouldDeactivate = evaluateDeactivateCondition(extDef);
          if (shouldDeactivate) {
            const activeRec = activeExtensions.get(extKey);
            const wasActive = Boolean(activeRec && !activeRec.lifecycleState?.deactivating);
            if (wasActive) {
              api.deactivateExtension(extKey);
              if (!silentRestore) {
                const dmode = String(extDef.deactivateCondition?.announcementMode || "toast");
                if (dmode === "title_card") {
                  freshDeactTitleCards.push({
                    badge: "EXTENSION DÉSACTIVÉE",
                    filename: fname,
                    icon: extDef.icon || "🛑",
                    title: extDef.name || fname,
                    description: extDef.description || "Condition de désactivation atteinte.",
                    accentColor: "#ff6b8a",
                  });
                } else if (dmode === "toast") {
                  freshDeactToasts.push(`🛑 Extension désactivée : ${extDef.name || fname}`);
                }
              }
            }
            if (Boolean(extDef.deactivateCondition?.permanent)) {
              rec.permanently_disabled = true;
              rec.deactivate_sig = getExtensionDeactivateSignature(extDef);
              anyStateChange = true;
            }
            continue;
          }
          if (rec.enabled) {
            if (!rec.condition_sig) rec.condition_sig = getExtensionConditionSignature(extDef);
            const activeRec = activeExtensions.get(extKey);
            if (activeRec && activeRec.lifecycleState?.deactivating) {
              activeRec.lifecycleState.deactivating = false;
            } else if (!activeRec && !loadingExtensions.has(extKey)) {
              plannedLoadKeys.add(extKey);
              toLoad.push({ extDef, isFreshUnlock: false });
            }
          }
          continue;
        }

        // Extension non encore débloquée : on évalue la condition d'activation d'abord,
        // et la condition de désactivation uniquement si l'activation est remplie.
        if (!evaluateExtensionCondition(extDef)) continue;
        const deact = extDef.deactivateCondition;
        const dtype = (deact && typeof deact === "object") ? String(deact.type || "none") : "none";
        if (dtype !== "none" && dtype !== "condition_not_met" && combineWithExtraConditions(evaluateSingleCondition(deact, "none"), deact)) {
          continue;
        }

        const targetRec = api.getExtensionStateRecord(extKey);
        targetRec.unlocked = true;
        targetRec.enabled = true;
        targetRec.unlocked_at = new Date().toISOString();
        targetRec.condition_sig = getExtensionConditionSignature(extDef);
        anyStateChange = true;

        if (!silentRestore) {
          const mode = String(extDef.announcementMode || "title_card");
          if (mode === "title_card") {
            freshTitleCards.push(api.buildExtTitleCardOptions(extDef));
          } else if (mode === "toast") {
            freshToasts.push(api.buildExtToastMessage(extDef));
          }
        }
        plannedLoadKeys.add(extKey);
        toLoad.push({ extDef, isFreshUnlock: !silentRestore });
      }

      if (freshTitleCards.length > 3) {
        const preview = freshTitleCards.slice(0, 4).map(c => `${c.icon} ${c.title}`).join(" • ");
        const extra = freshTitleCards.length > 4 ? ` (+${freshTitleCards.length - 4} autres)` : "";
        api.queueTitleCard({
          badge: "EXTENSIONS ACTIVÉES",
          icon: "🧩",
          title: `${freshTitleCards.length} extensions activées`,
          description: `${preview}${extra}`,
          fileLabel: `📦 ${freshTitleCards.length} modules HTML chargés`,
          accentColor: "#73fad1",
        });
      } else {
        for (const tc of freshTitleCards) api.queueTitleCard(tc);
      }
      if (freshToasts.length === 1) {
        api.showToast(freshToasts[0]);
      } else if (freshToasts.length > 1) {
        api.showToast(`🧩 ${freshToasts.length} extensions activées !`);
      }
      if (freshDeactTitleCards.length > 3) {
        const preview = freshDeactTitleCards.slice(0, 4).map(c => `${c.icon} ${c.title}`).join(" • ");
        const extra = freshDeactTitleCards.length > 4 ? ` (+${freshDeactTitleCards.length - 4} autres)` : "";
        api.queueTitleCard({
          badge: "EXTENSIONS DÉSACTIVÉES",
          icon: "🛑",
          title: `${freshDeactTitleCards.length} extensions désactivées`,
          description: `${preview}${extra}`,
          fileLabel: `📦 ${freshDeactTitleCards.length} modules HTML désactivés`,
          accentColor: "#ff6b8a",
        });
      } else {
        for (const tc of freshDeactTitleCards) api.queueTitleCard(tc);
      }
      if (freshDeactToasts.length === 1) {
        api.showToast(freshDeactToasts[0]);
      } else if (freshDeactToasts.length > 1) {
        api.showToast(`🛑 ${freshDeactToasts.length} extensions désactivées`);
      }

      if (anyStateChange) api.saveCurrentSlot(true);
      return toLoad.length > 0
        ? api.runWithConcurrency(toLoad, EXT_FETCH_CONCURRENCY, (item) => api.loadAndActivateExtension(item.extDef, item.isFreshUnlock, false, Boolean(silentRestore)))
        : Promise.resolve();
    }

    return {
      evaluateSingleConditionRaw,
      evaluateSingleCondition,
      getExtraConditions,
      combineWithExtraConditions,
      conditionUsesType,
      serializeConditionForSig,
      evaluateExtensionCondition,
      evaluateDeactivateCondition,
      getExtensionConditionSignature,
      getExtensionDeactivateSignature,
      revokeChangedExtensions,
      unlockExtensionByFilename,
      lockExtensionByFilename,
      unlockBiomeById,
      lockBiomeById,
      isBiomeLocked,
      syncUnlockedBiomes,
      syncUnlockedExtensions,
    };
  };
})();
