// Gestionnaire centralisé des panneaux flottants déplaçables et de leur empilement z-index (Web Studio & Web User).
(function () {
  "use strict";

  const BANDS = {
    default: { base: 40, max: 54 },
    minigame: { base: 2620, max: 2690 }
  };

  const INTERACTIVE_SEL = "button, input, select, textarea, a, label, [role='button'], [data-h2-no-drag]";
  const AUTO_HANDLE_SEL = [
    "[data-h2-drag-handle]",
    ".h2-paint-header",
    ".h2-fur-header",
    ".h2-mushrooms-header",
    "[class*='-panel-head']",
    "[class*='-head']",
    "[class*='-header']",
    "[class*='-hdr']"
  ].join(", ");
  const AUTO_PANEL_CLASS_RX = /\bh2-[a-z0-9_-]+-(?:panel|toolbox)\b/i;

  const stacks = {
    default: [],
    minigame: []
  };

  const managedMap = new WeakMap();
  const managedPanels = new Set();

  let activeDrag = null;
  let globalListenersInstalled = false;
  let bodyObserver = null;
  let attrObserver = null;

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function getViewportSize() {
    const vw = (typeof window !== "undefined" && Number(window.innerWidth)) || 1024;
    const vh = (typeof window !== "undefined" && Number(window.innerHeight)) || 768;
    return { vw, vh };
  }

  function isElementConnected(el) {
    if (!el) return false;
    if (typeof el.isConnected === "boolean") return el.isConnected;
    return true;
  }

  function inferBand(el, explicitBand) {
    if (explicitBand === "minigame" || explicitBand === "default") return explicitBand;
    if (!el) return "default";
    let z = 0;
    if (el.style && el.style.zIndex !== "" && el.style.zIndex != null) {
      z = Number(el.style.zIndex);
    }
    if ((!Number.isFinite(z) || z === 0) && typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      try {
        const cs = window.getComputedStyle(el);
        if (cs && cs.zIndex) z = Number(cs.zIndex);
      } catch (_) {}
    }
    return Number.isFinite(z) && z >= 2500 ? "minigame" : "default";
  }

  function bringToFront(panelEl, bandOverride) {
    if (!panelEl) return;
    const state = managedMap.get(panelEl);
    const bandName = inferBand(panelEl, bandOverride || (state && state.band));
    const band = BANDS[bandName] || BANDS.default;
    const stack = stacks[bandName] || stacks.default;

    for (let i = stack.length - 1; i >= 0; i--) {
      if (!isElementConnected(stack[i]) || stack[i] === panelEl) {
        stack.splice(i, 1);
      }
    }
    stack.push(panelEl);

    const span = band.max - band.base + 1;
    if (stack.length <= span) {
      for (let i = 0; i < stack.length; i++) {
        if (stack[i] && stack[i].style) {
          stack[i].style.zIndex = String(band.base + i);
        }
      }
    } else {
      const overflow = stack.length - span;
      for (let i = 0; i < stack.length; i++) {
        if (!stack[i] || !stack[i].style) continue;
        const z = i < overflow ? band.base : band.base + (i - overflow);
        stack[i].style.zIndex = String(Math.min(band.max, z));
      }
    }
  }

  function isPanelVisible(el) {
    if (!el) return false;
    if (el.hidden) return false;
    if (typeof el.getAttribute === "function" && el.getAttribute("aria-hidden") === "true") return false;
    if (el.style && el.style.display === "none") return false;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      try {
        const cs = window.getComputedStyle(el);
        if (cs) {
          if (cs.display === "none" || cs.visibility === "hidden") return false;
          return true;
        }
      } catch (_) {}
    }
    if (el.style && el.style.display && el.style.display !== "none") return true;
    if (el.classList && typeof el.classList.contains === "function") {
      if (el.classList.contains("is-open") || el.classList.contains("open") || el.classList.contains("visible")) {
        return true;
      }
    }
    return false;
  }

  function getRect(el) {
    if (!el) return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    if (typeof el.getBoundingClientRect === "function") {
      const r = el.getBoundingClientRect();
      if (r) return r;
    }
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }

  function clampPosition(el, x, y) {
    const margin = 8;
    const { vw, vh } = getViewportSize();
    const rect = getRect(el);
    const w = (el && Number(el.offsetWidth)) || Number(rect.width) || 280;
    const h = (el && Number(el.offsetHeight)) || Number(rect.height) || 120;
    const maxX = Math.max(margin, vw - Math.min(w, Math.max(40, vw - margin * 2)) - margin);
    const maxY = Math.max(margin, vh - Math.min(h, 52) - margin);
    return {
      left: Math.round(clamp(Number.isFinite(x) ? x : margin, margin, maxX)),
      top: Math.round(clamp(Number.isFinite(y) ? y : margin, margin, maxY))
    };
  }

  function applyCoordinates(el, left, top) {
    if (!el || !el.style) return;
    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
    el.style.right = "auto";
    el.style.bottom = "auto";
  }

  function clampToViewport(panelEl) {
    if (!panelEl || !isPanelVisible(panelEl)) return;
    const rect = getRect(panelEl);
    if (rect.width <= 0 && rect.height <= 0 && !panelEl.style.left && !panelEl.style.top) return;
    const pos = clampPosition(panelEl, rect.left, rect.top);
    if (
      Math.round(rect.left) !== pos.left ||
      Math.round(rect.top) !== pos.top ||
      panelEl.style.left !== pos.left + "px" ||
      panelEl.style.top !== pos.top + "px"
    ) {
      applyCoordinates(panelEl, pos.left, pos.top);
    }
  }

  function avoidOverlap(panelEl) {
    const state = managedMap.get(panelEl);
    if (!state || state.userMoved || state.cascade === false || !isPanelVisible(panelEl)) return;
    const rect = getRect(panelEl);
    if (rect.width <= 0 || rect.height <= 0) return;

    const others = [];
    managedPanels.forEach((other) => {
      if (other === panelEl || !isElementConnected(other) || !isPanelVisible(other)) return;
      const r = getRect(other);
      if (r.width > 0 && r.height > 0) others.push(r);
    });
    if (others.length === 0) return;

    function collides(lx, ty, w, h) {
      for (let i = 0; i < others.length; i++) {
        const r = others[i];
        const sameTopLeft = Math.abs(lx - r.left) < 28 && Math.abs(ty - r.top) < 28;
        const sameBottomRight = Math.abs((lx + w) - r.right) < 28 && Math.abs((ty + h) - r.bottom) < 28;
        if (sameTopLeft || sameBottomRight) return true;
      }
      return false;
    }

    if (!collides(rect.left, rect.top, rect.width, rect.height)) return;

    const { vw } = getViewportSize();
    const fromRight = rect.left > vw * 0.45;
    const stepX = fromRight ? -32 : 32;
    const stepY = fromRight ? -28 : 28;

    let chosen = null;
    for (let step = 1; step <= 8; step++) {
      const cand = clampPosition(panelEl, rect.left + stepX * step, rect.top + stepY * step);
      if (!collides(cand.left, cand.top, rect.width, rect.height)) {
        chosen = cand;
        break;
      }
      if (!chosen) chosen = cand;
    }

    if (chosen) {
      applyCoordinates(panelEl, chosen.left, chosen.top);
      state.autoCascaded = true;
    }
  }

  function finishActiveDrag(ev) {
    if (!activeDrag) return;
    if (ev && ev.pointerId !== undefined && activeDrag.pid !== undefined && ev.pointerId !== activeDrag.pid) {
      return;
    }
    const { panelEl, handleEl, pid } = activeDrag;
    activeDrag = null;
    if (panelEl && panelEl.classList) {
      panelEl.classList.remove("is-dragging");
    }
    try {
      if (handleEl && typeof handleEl.hasPointerCapture === "function" && handleEl.hasPointerCapture(pid)) {
        handleEl.releasePointerCapture(pid);
      }
    } catch (_) {}
  }

  function ensureGlobalListeners() {
    if (globalListenersInstalled || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    globalListenersInstalled = true;

    window.addEventListener("pointermove", (ev) => {
      if (!activeDrag) return;
      if (ev.pointerId !== undefined && activeDrag.pid !== undefined && ev.pointerId !== activeDrag.pid) return;
      const dx = ev.clientX - activeDrag.startX;
      const dy = ev.clientY - activeDrag.startY;
      if (!activeDrag.started) {
        if (Math.hypot(dx, dy) < 2) return;
        activeDrag.started = true;
        if (activeDrag.state.detachOnDrag && activeDrag.panelEl.classList && !activeDrag.panelEl.classList.contains("is-floating-detached")) {
          activeDrag.panelEl.classList.add("is-floating-detached");
          const { vh } = getViewportSize();
          const targetH = Math.round(Math.min(activeDrag.origHeight || 560, Math.max(360, vh - 24)));
          if (activeDrag.panelEl.style) {
            activeDrag.panelEl.style.height = targetH + "px";
          }
        }
        if (activeDrag.panelEl.classList) {
          activeDrag.panelEl.classList.add("is-dragging");
        }
        activeDrag.state.userMoved = true;
        activeDrag.state.autoCascaded = false;
      }

      const pos = clampPosition(activeDrag.panelEl, activeDrag.origLeft + dx, activeDrag.origTop + dy);
      applyCoordinates(activeDrag.panelEl, pos.left, pos.top);
    });

    window.addEventListener("pointerup", finishActiveDrag);
    window.addEventListener("pointercancel", finishActiveDrag);
    window.addEventListener("blur", () => finishActiveDrag());
    window.addEventListener("resize", () => {
      managedPanels.forEach((panelEl) => {
        if (!isElementConnected(panelEl)) {
          managedPanels.delete(panelEl);
          return;
        }
        const state = managedMap.get(panelEl);
        if (state && (state.userMoved || state.autoCascaded) && isPanelVisible(panelEl)) {
          clampToViewport(panelEl);
        }
      });
    });
  }

  function resolveHandle(panelEl, handleOpt) {
    if (!panelEl) return null;
    if (handleOpt) {
      if (typeof handleOpt === "string") {
        if (typeof panelEl.querySelector === "function") {
          return panelEl.querySelector(handleOpt) || panelEl.firstElementChild || panelEl;
        }
      } else {
        return handleOpt;
      }
    }
    if (typeof panelEl.querySelector === "function") {
      const found = panelEl.querySelector(AUTO_HANDLE_SEL);
      if (found) return found;
    }
    return panelEl.firstElementChild || panelEl;
  }

  function shouldAutoAttach(node) {
    if (!node || node.nodeType !== 1 || managedMap.has(node)) return false;
    if (node.id === "view-preview-panel") return false;
    if (typeof node.hasAttribute === "function" && node.hasAttribute("data-h2-no-floating")) return false;
    if (typeof node.hasAttribute === "function" && node.hasAttribute("data-h2-draggable-panel")) return true;
    const cls = typeof node.className === "string" ? node.className : "";
    return AUTO_PANEL_CLASS_RX.test(cls);
  }

  function ensureObservers() {
    if (typeof MutationObserver !== "function" || typeof document === "undefined") return;

    if (!attrObserver) {
      attrObserver = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
          const target = mutations[i].target;
          const state = managedMap.get(target);
          if (!state) continue;
          const nowVisible = isPanelVisible(target);
          if (nowVisible && !state.wasVisible) {
            onOpen(target);
          } else if (!nowVisible && state.wasVisible) {
            state.wasVisible = false;
          }
        }
      });
    }

    if (!bodyObserver) {
      const startBodyObserve = () => {
        if (!document.body || bodyObserver) return;
        bodyObserver = new MutationObserver((mutations) => {
          for (let i = 0; i < mutations.length; i++) {
            const added = mutations[i].addedNodes;
            if (!added) continue;
            for (let j = 0; j < added.length; j++) {
              const node = added[j];
              if (shouldAutoAttach(node)) {
                attach(node);
              }
            }
          }
        });
        bodyObserver.observe(document.body, { childList: true });
      };
      if (document.body) {
        startBodyObserve();
      } else if (typeof document.addEventListener === "function") {
        document.addEventListener("DOMContentLoaded", startBodyObserve, { once: true });
      }
    }
  }

  function attach(panelEl, opts) {
    if (typeof document === "undefined" || !panelEl) return null;
    ensureGlobalListeners();
    ensureObservers();

    const existing = managedMap.get(panelEl);
    if (existing) {
      return existing.controller;
    }

    const cfg = opts && typeof opts === "object" ? opts : {};
    const handleEl = resolveHandle(panelEl, cfg.handle);
    const band = inferBand(panelEl, cfg.band);
    const state = {
      panelEl,
      handleEl,
      band,
      cascade: cfg.cascade !== false,
      stopPropagation: cfg.stopPropagation !== false,
      detachOnDrag: Boolean(cfg.detachOnDrag),
      userMoved: false,
      autoCascaded: false,
      wasVisible: isPanelVisible(panelEl),
      controller: null
    };

    state.controller = {
      panelEl,
      handleEl,
      bringToFront: () => bringToFront(panelEl),
      onOpen: () => onOpen(panelEl),
      resetPosition: () => resetPosition(panelEl)
    };

    managedMap.set(panelEl, state);
    managedPanels.add(panelEl);

    if (panelEl.classList) panelEl.classList.add("h2-panel-draggable");
    if (typeof panelEl.setAttribute === "function") panelEl.setAttribute("data-h2-floating-panel", "1");

    if (handleEl) {
      if (handleEl.classList) handleEl.classList.add("h2-panel-drag-handle");
      if (typeof handleEl.getAttribute === "function" && !handleEl.getAttribute("title") && typeof handleEl.setAttribute === "function") {
        handleEl.setAttribute("title", "Glisser pour déplacer");
      }
    }

    if (typeof panelEl.addEventListener === "function") {
      panelEl.addEventListener("pointerdown", (ev) => {
        bringToFront(panelEl);
        if (state.stopPropagation && ev && typeof ev.stopPropagation === "function") {
          ev.stopPropagation();
        }
      });
      panelEl.addEventListener("wheel", (ev) => {
        if (state.stopPropagation && ev && typeof ev.stopPropagation === "function") {
          ev.stopPropagation();
        }
      }, { passive: true });
    }

    if (handleEl && typeof handleEl.addEventListener === "function") {
      handleEl.addEventListener("pointerdown", (ev) => {
        if (!ev) return;
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(INTERACTIVE_SEL)) return;

        bringToFront(panelEl);
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();

        const rect = getRect(panelEl);
        try {
          if (typeof handleEl.setPointerCapture === "function") {
            handleEl.setPointerCapture(ev.pointerId);
          }
        } catch (_) {}

        activeDrag = {
          panelEl,
          handleEl,
          state,
          pid: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          origLeft: rect.left,
          origTop: rect.top,
          origHeight: rect.height,
          started: false
        };
      });
    }

    if (attrObserver && typeof attrObserver.observe === "function") {
      try {
        attrObserver.observe(panelEl, {
          attributes: true,
          attributeFilter: ["class", "style", "aria-hidden", "hidden"]
        });
      } catch (_) {}
    }

    return state.controller;
  }

  function onOpen(panelEl) {
    if (!panelEl) return;
    if (!managedMap.has(panelEl)) {
      attach(panelEl);
    }
    const state = managedMap.get(panelEl);
    if (!state) return;
    bringToFront(panelEl);
    state.wasVisible = true;
    if (state.userMoved) {
      clampToViewport(panelEl);
    } else if (state.cascade !== false) {
      avoidOverlap(panelEl);
    }
  }

  function resetPosition(panelEl) {
    if (!panelEl) return;
    const state = managedMap.get(panelEl);
    if (panelEl.style) {
      panelEl.style.left = "";
      panelEl.style.top = "";
      panelEl.style.right = "";
      panelEl.style.bottom = "";
      panelEl.style.height = "";
    }
    if (panelEl.classList) {
      panelEl.classList.remove("is-floating-detached");
      panelEl.classList.remove("is-dragging");
    }
    if (state) {
      state.userMoved = false;
      state.autoCascaded = false;
    }
  }

  function getManagedPanels() {
    const out = [];
    managedPanels.forEach((panelEl) => {
      if (isElementConnected(panelEl)) out.push(panelEl);
      else managedPanels.delete(panelEl);
    });
    return out;
  }

  const api = {
    BANDS,
    attach,
    onOpen,
    bringToFront,
    clampToViewport,
    avoidOverlap,
    resetPosition,
    getManagedPanels
  };

  if (typeof window !== "undefined") {
    window.H2FloatingPanels = api;
    ensureGlobalListeners();
    ensureObservers();
  }
  if (typeof globalThis !== "undefined") {
    globalThis.H2FloatingPanels = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
