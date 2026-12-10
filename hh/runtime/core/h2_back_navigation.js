// Gestion centralisée du bouton Retour mobile (History API à profondeur) et de la touche Échap.
(function () {
  window.initH2BackNavigation = function initH2BackNavigation(opts = {}) {
    const {
      camera = null,
      settings = null,
      library = null,
      montage = null,
      action = null,
      fullscreen = null,
      upackExport = null,
      showToast = null
    } = opts || {};

    const MAX_GUARD_DEPTH = 6;
    let guardArmed = false;
    let guardDisabledForNavigation = false;
    let isHandlingBack = false;
    let initialized = false;
    let quitConfirmOpen = false;
    let lastKnownDepth = 0;
    let seqCounter = 0;
    let quitConfirmOverlayEl = null;
    const handlers = new Map();

    function getGuardDepth(st) {
      return (st && typeof st === "object" && st.__h2BackGuard === true)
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
      if (fullscreen && typeof fullscreen.isFallbackOverlayOpen === "function" && fullscreen.isFallbackOverlayOpen()) {
        depth += 1;
      }
      if (settings && typeof settings.isOpen === "function" && settings.isOpen()) {
        depth += 1;
      }
      if (action && typeof action.isBubbleOpen === "function" && action.isBubbleOpen()) {
        depth += 1;
      }
      if (library && typeof library.isOpen === "function" && library.isOpen()) {
        depth += 1;
      }
      if (montage && typeof montage.isOpen === "function" && montage.isOpen()) {
        depth += 1;
      }
      if (upackExport && typeof upackExport.isExporting === "function" && upackExport.isExporting()) {
        depth += 1;
      }
      if (handlers.size > 0) {
        depth += 1;
      }
      return depth;
    }

    function syncHistoryGuard(fromGesture = false) {
      if (guardDisabledForNavigation || quitConfirmOpen) return false;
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
        if (!guardArmed && curDepth === 0 && !(window.history.state && window.history.state.__h2BackGuardBase)) {
          if (typeof window.history.replaceState === "function") {
            window.history.replaceState({ __h2BackGuardBase: true, depth: 0 }, "");
          }
        }
        const nextDepth = curDepth + 1;
        window.history.pushState({ __h2BackGuard: true, depth: nextDepth }, "");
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

    function createExitIconSvg() {
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "32");
      svg.setAttribute("height", "32");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "#82dcff");
      svg.setAttribute("stroke-width", "1.9");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("aria-hidden", "true");

      const pathDoor = document.createElementNS(svgNS, "path");
      pathDoor.setAttribute("d", "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4");
      const polyArrow = document.createElementNS(svgNS, "polyline");
      polyArrow.setAttribute("points", "16 17 21 12 16 7");
      const lineArrow = document.createElementNS(svgNS, "line");
      lineArrow.setAttribute("x1", "21");
      lineArrow.setAttribute("y1", "12");
      lineArrow.setAttribute("x2", "9");
      lineArrow.setAttribute("y2", "12");

      svg.appendChild(pathDoor);
      svg.appendChild(polyArrow);
      svg.appendChild(lineArrow);
      return svg;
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
      iconEl.appendChild(createExitIconSvg());

      const titleEl = document.createElement("div");
      titleEl.id = "quit-confirm-title";
      titleEl.className = "quit-confirm-title";
      titleEl.textContent = "Voulez-vous quitter ?";

      const descEl = document.createElement("div");
      descEl.className = "quit-confirm-desc";
      descEl.textContent = "Appuyez à nouveau sur Retour pour quitter la scène.";

      const actionsEl = document.createElement("div");
      actionsEl.className = "quit-confirm-actions";

      const stayBtn = document.createElement("button");
      stayBtn.id = "quit-confirm-stay-btn";
      stayBtn.type = "button";
      stayBtn.className = "quit-confirm-btn primary";
      stayBtn.textContent = "Continuer";

      const settingsBtn = document.createElement("button");
      settingsBtn.id = "quit-confirm-settings-btn";
      settingsBtn.type = "button";
      settingsBtn.className = "quit-confirm-btn secondary";
      settingsBtn.textContent = "Paramètres";

      const leaveBtn = document.createElement("button");
      leaveBtn.id = "quit-confirm-leave-btn";
      leaveBtn.type = "button";
      leaveBtn.className = "quit-confirm-btn danger";
      leaveBtn.textContent = "Quitter";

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
        if (settings && typeof settings.open === "function") settings.open();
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
      if (quitConfirmOpen) return true;
      const overlay = ensureQuitConfirmOverlay();
      quitConfirmOpen = true;
      if (camera && typeof camera.cancelDrag === "function") {
        try { camera.cancelDrag(); } catch (_e) {}
      }
      if (action && typeof action.cancelActiveInteraction === "function") {
        try { action.cancelActiveInteraction(); } catch (_e) {}
      }
      if (overlay) overlay.classList.add("open");
      return true;
    }

    function closeQuitConfirm({ rearm = false } = {}) {
      if (!quitConfirmOpen) return false;
      if (typeof document !== "undefined" && quitConfirmOverlayEl) {
        const activeEl = document.activeElement;
        if (activeEl && quitConfirmOverlayEl.contains(activeEl) && typeof activeEl.blur === "function") {
          try { activeEl.blur(); } catch (_e) {}
        }
      }
      quitConfirmOpen = false;
      if (quitConfirmOverlayEl) quitConfirmOverlayEl.classList.remove("open");
      if (rearm) syncHistoryGuard(true);
      return true;
    }

    function performExit() {
      if (settings && typeof settings.savePrefsNow === "function") {
        try { settings.savePrefsNow(); } catch (_e) {}
      }
      if (fullscreen && typeof fullscreen.releaseWakeLock === "function") {
        try { fullscreen.releaseWakeLock(); } catch (_e) {}
      }
      guardDisabledForNavigation = true;
      quitConfirmOpen = false;
      if (quitConfirmOverlayEl) quitConfirmOverlayEl.classList.remove("open");

      try {
        if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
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
            if (typeof showToast === "function") {
              showToast("Vous pouvez fermer cet onglet.");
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
        seq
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
          console.error(`[h2BackNavigation:${entry.key}]`, err);
        }
      }
      return false;
    }

    function handleBack(source = "popstate") {
      if (isHandlingBack) return false;
      isHandlingBack = true;
      try {
        if (quitConfirmOpen) {
          if (source === "escape") {
            closeQuitConfirm({ rearm: true });
            return true;
          }
          return performExit();
        }

        if (upackExport && typeof upackExport.isExporting === "function" && upackExport.isExporting()) {
          if (typeof upackExport.stopExport === "function") upackExport.stopExport();
          if (typeof showToast === "function") {
            showToast("Arrêt de l'enregistrement — finalisation…");
          }
          return true;
        }

        if (fullscreen && typeof fullscreen.isFallbackOverlayOpen === "function" && fullscreen.isFallbackOverlayOpen()) {
          if (typeof fullscreen.closeFallbackOverlay === "function") fullscreen.closeFallbackOverlay();
          return true;
        }

        if (runHandlers(50, Infinity, source)) return true;

        if (settings && typeof settings.isOpen === "function" && settings.isOpen()) {
          if (typeof settings.close === "function") settings.close();
          return true;
        }

        if (action && typeof action.isBubbleOpen === "function" && action.isBubbleOpen()) {
          if (typeof action.closeBubble === "function") action.closeBubble();
          return true;
        }

        if (montage && typeof montage.isOpen === "function" && montage.isOpen()) {
          if (typeof montage.close === "function") montage.close();
          return true;
        }

        if (library && typeof library.isOpen === "function" && library.isOpen()) {
          if (typeof library.close === "function") library.close();
          return true;
        }

        if (runHandlers(-Infinity, 49.9999, source)) return true;

        return openQuitConfirm();
      } finally {
        isHandlingBack = false;
      }
    }

    function init() {
      if (initialized || typeof window === "undefined") return;
      initialized = true;

      const armBaseOnPointer = () => {
        if (guardDisabledForNavigation || quitConfirmOpen) return;
        if (getGuardDepth(window.history && window.history.state) === 0) {
          syncHistoryGuard(true);
        }
      };

      const syncOnGesture = () => {
        if (guardDisabledForNavigation || quitConfirmOpen) return;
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
        if (quitConfirmOpen) {
          performExit();
          return;
        }
        handleBack("popstate");
      });

      window.addEventListener("keydown", (e) => {
        if (!e || e.key !== "Escape") return;
        const target = e.target;
        if (target && (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
          if (typeof target.blur === "function") target.blur();
          return;
        }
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
      isQuitConfirmOpen: () => quitConfirmOpen,
      isHistoryGuardArmed: () => guardArmed
    };
  };
})();
