// Gestion centralisée du bouton Retour mobile (History API) et de la touche Échap.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createBackNavigation = function createBackNavigation(app) {
    const { dom, state, world, api } = app;

    let guardArmed = false;
    let guardDisabledForNavigation = false;
    let isHandlingBack = false;
    let initialized = false;
    let seqCounter = 0;
    const handlers = new Map();

    function isGuardState(st) {
      return Boolean(st && typeof st === "object" && st.__assemblageBackGuard === true);
    }

    function tryPushGuard() {
      if (guardDisabledForNavigation) return false;
      if (typeof window === "undefined" || !window.history || typeof window.history.pushState !== "function") {
        return false;
      }
      try {
        if (!isGuardState(window.history.state)) {
          if (!guardArmed && !(window.history.state && window.history.state.__assemblageBackGuardBase)) {
            if (typeof window.history.replaceState === "function") {
              window.history.replaceState({ __assemblageBackGuardBase: true }, "");
            }
          }
          window.history.pushState({ __assemblageBackGuard: true }, "");
        }
        guardArmed = true;
        return true;
      } catch (_e) {
        return false;
      }
    }

    function ensureHistoryGuard() {
      if (!guardArmed || guardDisabledForNavigation) return false;
      if (typeof window === "undefined" || !window.history) return false;
      if (!isGuardState(window.history.state)) {
        return tryPushGuard();
      }
      return true;
    }

    function disableBackGuardForNavigation() {
      guardDisabledForNavigation = true;
    }

    function unregisterHandler(key) {
      const k = String(key || "").trim();
      if (!k) return;
      handlers.delete(k);
    }

    function registerHandler(key, fn, priority = 0) {
      const k = String(key || "").trim();
      if (!k || typeof fn !== "function") return () => {};
      const seq = ++seqCounter;
      handlers.set(k, {
        key: k,
        fn,
        priority: Number.isFinite(Number(priority)) ? Number(priority) : 0,
        seq,
      });
      return () => {
        const cur = handlers.get(k);
        if (cur && cur.seq === seq) handlers.delete(k);
      };
    }

    function runHandlers(minPriority, maxPriority, source) {
      if (handlers.size === 0) return false;
      const list = [];
      for (const entry of handlers.values()) {
        if (entry.priority >= minPriority && entry.priority <= maxPriority) {
          list.push(entry);
        }
      }
      if (list.length === 0) return false;
      list.sort((a, b) => (b.priority - a.priority) || (b.seq - a.seq));
      for (const entry of list) {
        try {
          if (entry.fn({ source }) === true) return true;
        } catch (err) {
          console.error(`[backNavigation:${entry.key}]`, err);
        }
      }
      return false;
    }

    function handleBack(source = "popstate") {
      if (isHandlingBack) return false;
      isHandlingBack = true;
      try {
        if (state.fsPaused) return true;

        if (state.settingsOpen) {
          if (dom.settingsRestartConfirmEl && dom.settingsRestartConfirmEl.classList.contains("open")) {
            if (typeof api.resetSettingsRestartConfirm === "function") api.resetSettingsRestartConfirm();
            return true;
          }
          if (dom.settingsScenarioConfirmEl && dom.settingsScenarioConfirmEl.classList.contains("open")) {
            if (typeof api.resetSettingsScenarioConfirm === "function") api.resetSettingsScenarioConfirm();
            return true;
          }
          if (typeof api.closeSettingsUI === "function") api.closeSettingsUI();
          return true;
        }

        if (typeof api.isSettingsConfirmBubbleOpen === "function" && api.isSettingsConfirmBubbleOpen()) {
          if (typeof api.closeSettingsConfirmBubble === "function") api.closeSettingsConfirmBubble();
          return true;
        }

        if (typeof api.isInteractionsLocked === "function" && api.isInteractionsLocked()) {
          return true;
        }

        if (runHandlers(50, Infinity, source)) return true;

        if (state.extTitleCardOpen) {
          if (!(state.currentTitleCardItem && state.currentTitleCardItem.requireValidationButton)) {
            if (typeof api.closeTitleCard === "function") api.closeTitleCard(source);
          }
          return true;
        }

        const hostServicesMap = world ? world.hostServicesMap : null;
        const questSvc = hostServicesMap ? hostServicesMap.get("quests") : null;
        if (questSvc && typeof questSvc.isNotifOpen === "function" && questSvc.isNotifOpen()) {
          if (typeof questSvc.dismissNotification === "function") questSvc.dismissNotification();
          return true;
        }
        if (questSvc && typeof questSvc.isJournalOpen === "function" && questSvc.isJournalOpen()) {
          if (typeof questSvc.toggleJournal === "function") questSvc.toggleJournal(false);
          return true;
        }

        const dialogueSvc = hostServicesMap ? hostServicesMap.get("dialogue") : null;
        if (dialogueSvc && typeof dialogueSvc.isOpen === "function" && dialogueSvc.isOpen()) {
          if (typeof dialogueSvc.close === "function") dialogueSvc.close();
          return true;
        }

        if (state.extFrameOpen) {
          if (typeof api.closeExtFrame === "function") api.closeExtFrame();
          return true;
        }

        if (state.extModalOpen) {
          if (!state.extModalCloseButtonOnly && typeof api.closeExtModal === "function") {
            api.closeExtModal();
          }
          return true;
        }

        if (runHandlers(-Infinity, 49.9999, source)) return true;

        if (state.uiOpen) {
          if (typeof api.stepBackShipUI === "function") api.stepBackShipUI();
          else if (typeof api.closeShipUI === "function") api.closeShipUI();
          return true;
        }

        const alienBubblesSvc = hostServicesMap ? hostServicesMap.get("alien_bubbles") : null;
        if (alienBubblesSvc && typeof alienBubblesSvc.isOpen === "function" && alienBubblesSvc.isOpen()) {
          if (typeof alienBubblesSvc.close === "function") alienBubblesSvc.close();
          return true;
        }

        const activeGen = (typeof api.getActiveBiomeGenerator === "function") ? api.getActiveBiomeGenerator() : null;
        if (activeGen && typeof activeGen.onBack === "function") {
          const env = (typeof api.getBiomeGeneratorEnv === "function") ? api.getBiomeGeneratorEnv() : undefined;
          if (activeGen.onBack(env) === true) return true;
        }

        if (state.shipPilotActive) {
          if (typeof api.stopShipPilot === "function") api.stopShipPilot({ land: true });
          return true;
        }

        if (typeof api.hasPauseReason === "function" && (api.hasPauseReason("biome_travel") || api.hasPauseReason("page_hidden"))) {
          return true;
        }

        if (typeof api.openSettingsUI === "function") {
          api.openSettingsUI();
        }
        return true;
      } finally {
        isHandlingBack = false;
      }
    }

    function init() {
      if (initialized || typeof window === "undefined") return;
      initialized = true;

      const armOnGesture = () => {
        if (guardDisabledForNavigation) return;
        if (!window.history || !isGuardState(window.history.state)) {
          tryPushGuard();
        }
      };

      window.addEventListener("pointerdown", armOnGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", armOnGesture, { capture: true, passive: true });
      window.addEventListener("keydown", armOnGesture, { capture: true, passive: true });

      window.addEventListener("popstate", (ev) => {
        if (guardDisabledForNavigation || !guardArmed) return;
        if (isGuardState(ev && ev.state)) return;
        tryPushGuard();
        handleBack("popstate");
      });

      window.addEventListener("keydown", (e) => {
        if (!e || e.key !== "Escape") return;
        const bubbleOpen = typeof api.isSettingsConfirmBubbleOpen === "function" && api.isSettingsConfirmBubbleOpen();
        if (!state.settingsOpen && !bubbleOpen) return;
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        handleBack("escape");
      }, true);
    }

    return {
      init,
      handleBack,
      registerHandler,
      unregisterHandler,
      ensureHistoryGuard,
      disableBackGuardForNavigation,
      isHistoryGuardArmed: () => guardArmed,
    };
  };
})();
