// Gestion centralisée du bouton Retour mobile (History API à profondeur) et de la touche Échap.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createBackNavigation = function createBackNavigation(app) {
    const { dom, state, world, api } = app;

    const MAX_GUARD_DEPTH = 6;
    let guardArmed = false;
    let guardDisabledForNavigation = false;
    let isHandlingBack = false;
    let initialized = false;
    let lastKnownDepth = 0;
    let seqCounter = 0;
    let quitConfirmOverlayEl = null;
    const handlers = new Map();

    function getGuardDepth(st) {
      return (st && typeof st === "object" && st.__assemblageBackGuard === true)
        ? Math.max(1, Number(st.depth) || 1)
        : 0;
    }

    function hasTransientUserActivation() {
      try {
        return Boolean(typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.isActive);
      } catch (_e) {
        return false;
      }
    }

    function getMenuDepth() {
      let depth = 0;
      if (typeof api.getShipViewDepth === "function") {
        depth += Math.max(0, Number(api.getShipViewDepth()) || 0);
      } else if (state.uiOpen) {
        depth += 1;
      }
      if (state.settingsOpen) {
        depth += 1;
        const hasSubConfirm = Boolean(
          (dom.settingsRestartConfirmEl && dom.settingsRestartConfirmEl.classList.contains("open"))
          || (dom.settingsScenarioConfirmEl && dom.settingsScenarioConfirmEl.classList.contains("open"))
        );
        if (hasSubConfirm) depth += 1;
      }
      if (state.extTitleCardOpen) depth += 1;
      if (state.extFrameOpen) depth += 1;
      if (state.extModalOpen) depth += 1;
      const hostServicesMap = world ? world.hostServicesMap : null;
      const questSvc = hostServicesMap ? hostServicesMap.get("quests") : null;
      if (questSvc && typeof questSvc.isNotifOpen === "function" && questSvc.isNotifOpen()) depth += 1;
      if (questSvc && typeof questSvc.isJournalOpen === "function" && questSvc.isJournalOpen()) depth += 1;
      const dialogueSvc = hostServicesMap ? hostServicesMap.get("dialogue") : null;
      if (dialogueSvc && typeof dialogueSvc.isOpen === "function" && dialogueSvc.isOpen()) depth += 1;
      if (handlers.size > 0) depth += 1;
      return depth;
    }

    function syncHistoryGuard(fromGesture = false) {
      if (guardDisabledForNavigation || state.quitConfirmOpen) return false;
      if (typeof window === "undefined" || !window.history || typeof window.history.pushState !== "function") {
        return false;
      }
      if (!fromGesture && !hasTransientUserActivation()) return false;
      const curDepth = getGuardDepth(window.history.state);
      const desiredDepth = Math.min(MAX_GUARD_DEPTH, 1 + getMenuDepth());
      if (curDepth >= desiredDepth) {
        lastKnownDepth = curDepth;
        if (curDepth > 0) guardArmed = true;
        return true;
      }
      try {
        if (!guardArmed && curDepth === 0 && !(window.history.state && window.history.state.__assemblageBackGuardBase)) {
          if (typeof window.history.replaceState === "function") {
            window.history.replaceState({ __assemblageBackGuardBase: true, depth: 0 }, "");
          }
        }
        const nextDepth = curDepth + 1;
        window.history.pushState({ __assemblageBackGuard: true, depth: nextDepth }, "");
        lastKnownDepth = nextDepth;
        guardArmed = true;
        return true;
      } catch (_e) {
        return false;
      }
    }

    function disableBackGuardForNavigation() {
      guardDisabledForNavigation = true;
    }

    function ensureQuitConfirmOverlay() {
      if (quitConfirmOverlayEl) return quitConfirmOverlayEl;
      if (typeof document === "undefined" || !document.body) return null;
      const existing = document.getElementById("quit-confirm-overlay");
      if (existing) {
        quitConfirmOverlayEl = existing;
        return quitConfirmOverlayEl;
      }

      const overlay = document.createElement("div");
      overlay.id = "quit-confirm-overlay";
      overlay.setAttribute("role", "alertdialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "quit-confirm-title");

      const card = document.createElement("div");
      card.id = "quit-confirm-card";

      const iconEl = document.createElement("div");
      iconEl.className = "quit-confirm-icon";
      iconEl.textContent = "🛸";

      const titleEl = document.createElement("div");
      titleEl.id = "quit-confirm-title";
      titleEl.className = "quit-confirm-title";
      titleEl.textContent = "Voulez-vous quitter ?";

      const descEl = document.createElement("div");
      descEl.className = "quit-confirm-desc";
      descEl.textContent = "Votre progression sera sauvegardée automatiquement. Appuyez à nouveau sur Retour pour quitter.";

      const actionsEl = document.createElement("div");
      actionsEl.className = "quit-confirm-actions";

      const stayBtn = document.createElement("button");
      stayBtn.id = "quit-confirm-stay-btn";
      stayBtn.type = "button";
      stayBtn.className = "quit-confirm-btn primary";
      stayBtn.textContent = "▶ Continuer";

      const settingsBtn = document.createElement("button");
      settingsBtn.id = "quit-confirm-settings-btn";
      settingsBtn.type = "button";
      settingsBtn.className = "quit-confirm-btn secondary";
      settingsBtn.textContent = "⚙️ Paramètres";

      const leaveBtn = document.createElement("button");
      leaveBtn.id = "quit-confirm-leave-btn";
      leaveBtn.type = "button";
      leaveBtn.className = "quit-confirm-btn danger";
      leaveBtn.textContent = "🚪 Quitter";

      actionsEl.appendChild(stayBtn);
      actionsEl.appendChild(settingsBtn);
      actionsEl.appendChild(leaveBtn);

      card.appendChild(iconEl);
      card.appendChild(titleEl);
      card.appendChild(descEl);
      card.appendChild(actionsEl);
      overlay.appendChild(card);

      overlay.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
      overlay.addEventListener("touchstart", (e) => { e.stopPropagation(); }, { passive: true });
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          e.stopPropagation();
          closeQuitConfirm({ rearm: true });
        }
      });

      stayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeQuitConfirm({ rearm: true });
      });

      settingsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeQuitConfirm({ rearm: true });
        if (typeof api.openSettingsUI === "function") api.openSettingsUI();
        syncHistoryGuard(true);
      });

      leaveBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        performExit();
      });

      document.body.appendChild(overlay);
      quitConfirmOverlayEl = overlay;
      return quitConfirmOverlayEl;
    }

    function openQuitConfirm() {
      if (state.quitConfirmOpen) return true;
      const overlay = ensureQuitConfirmOverlay();
      state.quitConfirmOpen = true;
      if (typeof api.cancelActivePointer === "function") api.cancelActivePointer();
      if (world && world.alien) {
        world.alien.vx = 0;
        world.alien.vy = 0;
      }
      if (typeof api.setGamePaused === "function") api.setGamePaused("quit_confirm", true);
      if (overlay) overlay.classList.add("open");
      return true;
    }

    function closeQuitConfirm({ rearm = false } = {}) {
      if (!state.quitConfirmOpen) return false;
      if (typeof document !== "undefined" && quitConfirmOverlayEl) {
        const activeEl = document.activeElement;
        if (activeEl && quitConfirmOverlayEl.contains(activeEl) && typeof activeEl.blur === "function") {
          try { activeEl.blur(); } catch (_) {}
        }
      }
      state.quitConfirmOpen = false;
      if (quitConfirmOverlayEl) quitConfirmOverlayEl.classList.remove("open");
      if (typeof api.setGamePaused === "function") api.setGamePaused("quit_confirm", false);
      if (rearm) syncHistoryGuard(true);
      return true;
    }

    function performExit() {
      if (typeof api.saveCurrentSlot === "function") {
        try { api.saveCurrentSlot(true); } catch (_e) {}
      }
      guardDisabledForNavigation = true;
      state.quitConfirmOpen = false;
      if (quitConfirmOverlayEl) quitConfirmOverlayEl.classList.remove("open");
      if (typeof api.setGamePaused === "function") api.setGamePaused("quit_confirm", false);

      try {
        if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
          if (typeof api.notifyOpenerState === "function") api.notifyOpenerState("assemblage_popup_closed");
          window.close();
        }
      } catch (_e) {}

      try {
        if (typeof window !== "undefined" && window.history && typeof window.history.go === "function") {
          const curDepth = getGuardDepth(window.history.state);
          window.history.go(-(curDepth + 1));
        }
      } catch (_e) {}

      if (typeof setTimeout === "function") {
        setTimeout(() => {
          if (typeof document === "undefined" || !document.hidden) {
            guardDisabledForNavigation = false;
            if (typeof api.showToast === "function") {
              api.showToast("Vous pouvez fermer cet onglet.");
            }
          }
        }, 350);
      }
      return true;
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
        if (state.quitConfirmOpen) {
          if (source === "escape") {
            closeQuitConfirm({ rearm: true });
            return true;
          }
          return performExit();
        }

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

        return openQuitConfirm();
      } finally {
        isHandlingBack = false;
      }
    }

    function init() {
      if (initialized || typeof window === "undefined") return;
      initialized = true;

      const armBaseOnPointer = () => {
        if (guardDisabledForNavigation || state.quitConfirmOpen) return;
        if (getGuardDepth(window.history && window.history.state) === 0) {
          syncHistoryGuard(true);
        }
      };

      const syncOnGesture = () => {
        if (guardDisabledForNavigation || state.quitConfirmOpen) return;
        syncHistoryGuard(true);
      };

      window.addEventListener("pointerdown", armBaseOnPointer, { capture: true, passive: true });
      window.addEventListener("touchstart", armBaseOnPointer, { capture: true, passive: true });
      window.addEventListener("click", syncOnGesture, { passive: true });
      window.addEventListener("keydown", syncOnGesture, { capture: true, passive: true });

      window.addEventListener("popstate", (ev) => {
        if (guardDisabledForNavigation || !guardArmed) return;
        const newDepth = getGuardDepth(ev && ev.state);
        if (newDepth > lastKnownDepth) {
          lastKnownDepth = newDepth;
          return;
        }
        lastKnownDepth = newDepth;
        if (state.quitConfirmOpen) {
          performExit();
          return;
        }
        handleBack("popstate");
      });

      window.addEventListener("keydown", (e) => {
        if (!e || e.key !== "Escape") return;
        const bubbleOpen = typeof api.isSettingsConfirmBubbleOpen === "function" && api.isSettingsConfirmBubbleOpen();
        if (!state.quitConfirmOpen && !state.settingsOpen && !bubbleOpen) return;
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
      syncHistoryGuard,
      ensureHistoryGuard: () => syncHistoryGuard(false),
      disableBackGuardForNavigation,
      openQuitConfirm,
      closeQuitConfirm,
      isQuitConfirmOpen: () => Boolean(state.quitConfirmOpen),
      isHistoryGuardArmed: () => guardArmed,
    };
  };
})();
