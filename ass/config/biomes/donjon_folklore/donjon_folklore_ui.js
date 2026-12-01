// Interface du Donjon du Folklore : HUD adaptatif mobile/desktop, dock tactile, modale (Pièces / 26 Chaînes / 20 Êtres), Plan interactif & Fiche
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});
  const STYLE_ID = "df-ui-style";

  function escapeHtml(s) {
    return String(s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function injectStyles() {
    if (typeof document === "undefined") return;
    const existing = document.getElementById(STYLE_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* ===== BARRE SUPÉRIEURE DE RESSOURCES ===== */
      #df-hud-top {
        position: fixed;
        top: max(10px, env(safe-area-inset-top, 10px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        display: none;
        max-width: calc(100vw - 2 * var(--settings-safe-left, 68px));
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: none;
      }
      #df-hud-top.open { display: flex; }

      .df-res-bar {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 5px;
        padding: 5px 8px;
        border-radius: 999px;
        background: rgba(16, 13, 28, 0.90);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(192, 132, 252, 0.5);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48);
        pointer-events: auto;
        overflow-x: auto;
        overflow-y: hidden;
        max-width: 100%;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      .df-res-bar::-webkit-scrollbar { display: none; }

      .df-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(32, 25, 56, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.25);
        font-size: 14px;
        font-weight: 800;
        white-space: nowrap;
        flex: 0 0 auto;
        line-height: 1.25;
      }
      .df-pill.gold {
        border-color: rgba(251, 191, 36, 0.72);
        background: rgba(92, 54, 12, 0.65);
        color: #fde68a;
      }
      .df-pill.full {
        border-color: rgba(251, 113, 133, 0.75);
        color: #fecdd3;
      }
      .df-res-sep {
        width: 1px;
        height: 18px;
        background: rgba(192, 132, 252, 0.3);
        flex: 0 0 auto;
        margin: 0 1px;
      }

      /* ===== DOCK INFÉRIEUR TACTILE ===== */
      #df-hud-bottom {
        position: fixed;
        bottom: max(12px, env(safe-area-inset-bottom, 12px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        max-width: calc(100vw - 148px);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: none;
      }
      #df-hud-bottom.open { display: flex; }

      .df-dock-bar {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 16px;
        background: rgba(16, 13, 28, 0.92);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(192, 132, 252, 0.55);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.58);
        pointer-events: auto;
        max-width: 100%;
      }

      .df-dock-sep {
        width: 1px;
        height: 28px;
        background: rgba(192, 132, 252, 0.3);
        flex: 0 0 auto;
        margin: 0 2px;
      }

      .df-dock-btn {
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 44px;
        padding: 8px 14px;
        border-radius: 12px;
        border: 1.5px solid rgba(192, 132, 252, 0.45);
        background: rgba(38, 28, 68, 0.92);
        color: #f3e8ff;
        font-size: 14.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.08s ease, background 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-dock-btn:hover { background: rgba(58, 42, 98, 0.96); }
      .df-dock-btn:active { transform: scale(0.95); }
      .df-dock-btn.active {
        border-color: #fbbf24;
        background: linear-gradient(135deg, #d97706, #92400e);
        color: #fffbeb;
        box-shadow: 0 0 14px rgba(251, 191, 36, 0.35);
      }
      .df-dock-btn.secondary {
        border-color: rgba(102, 184, 232, 0.5);
        background: rgba(24, 38, 64, 0.92);
        color: #dbeeff;
      }
      .df-dock-ico {
        font-size: 17px;
        line-height: 1;
      }
      .df-dock-lbl {
        line-height: 1.1;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      .df-mobile-only { display: none; }
      .df-desktop-only { display: inline-flex; }

      /* Carrousel horizontal des 12 pièces */
      .df-room-strip {
        display: none;
        flex-wrap: nowrap;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 14px;
        background: rgba(16, 13, 28, 0.94);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(251, 191, 36, 0.5);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
        pointer-events: auto;
        max-width: min(760px, 100%);
        overflow-x: auto;
        overflow-y: hidden;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
        scroll-snap-type: x proximity;
        scrollbar-width: none;
      }
      .df-room-strip::-webkit-scrollbar { display: none; }
      .df-room-strip.open { display: flex; }

      .df-room-chip {
        appearance: none;
        font-family: inherit;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 3px;
        min-height: 48px;
        padding: 8px 13px;
        border-radius: 11px;
        border: 1.5px solid rgba(148, 163, 184, 0.28);
        background: rgba(30, 23, 50, 0.94);
        color: #e2e8f0;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        flex: 0 0 auto;
        scroll-snap-align: start;
        transition: transform 0.08s ease, border-color 0.14s ease, background 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-room-chip:active { transform: scale(0.96); }
      .df-room-chip.active {
        border-color: #fbbf24;
        background: rgba(146, 64, 14, 0.65);
        color: #fef3c7;
        box-shadow: 0 0 12px rgba(251, 191, 36, 0.28);
      }
      .df-room-chip.unaffordable {
        opacity: 0.68;
      }
      .df-room-chip-sub {
        font-size: 12.5px;
        font-weight: 700;
        color: #fde68a;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .df-room-chip.unaffordable .df-room-chip-sub {
        color: #fda4af;
      }

      /* Boutons génériques (modale, fiche, plan) */
      .df-btn {
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 44px;
        padding: 9px 16px;
        border-radius: 12px;
        border: 1.5px solid rgba(192, 132, 252, 0.55);
        background: rgba(38, 28, 68, 0.94);
        color: #f3e8ff;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.08s ease, background 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-btn:hover { background: rgba(58, 42, 98, 0.98); }
      .df-btn:active { transform: scale(0.96); }
      .df-btn.active {
        border-color: #fbbf24;
        background: linear-gradient(135deg, #d97706, #92400e);
        color: #fffbeb;
      }
      .df-btn.secondary {
        border-color: rgba(102, 184, 232, 0.55);
        background: rgba(24, 38, 64, 0.94);
        color: #dbeeff;
      }
      .df-btn.danger {
        border-color: rgba(251, 113, 133, 0.72);
        background: rgba(74, 22, 34, 0.94);
        color: #ffe4e6;
      }
      .df-btn.icon-close {
        min-width: 44px;
        width: 44px;
        height: 44px;
        padding: 0;
        font-size: 18px;
        flex-shrink: 0;
      }
      .df-btn:disabled { opacity: 0.42; cursor: not-allowed; transform: none; }

      /* ===== MODALE PRINCIPALE (BOTTOM SHEET SUR MOBILE) ===== */
      #df-modal-overlay {
        position: fixed;
        inset: 0;
        z-index: 94;
        display: none;
        align-items: center;
        justify-content: center;
        padding: var(--settings-safe-top, 66px) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(8, 6, 16, 0.82);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        touch-action: none;
      }
      #df-modal-overlay.open { display: flex; }

      #df-modal-panel {
        width: min(940px, 96vw);
        max-height: 100%;
        display: flex;
        flex-direction: column;
        border-radius: 18px;
        background: rgba(18, 14, 30, 0.98);
        border: 2px solid rgba(192, 132, 252, 0.65);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
        overflow: hidden;
      }
      .df-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 20px;
        background: rgba(28, 20, 48, 0.98);
        border-bottom: 1px solid rgba(192, 132, 252, 0.24);
        flex-shrink: 0;
      }
      .df-modal-head-text { min-width: 0; flex: 1; }
      .df-modal-title {
        font-size: 20px;
        font-weight: 900;
        color: #f3e8ff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .df-modal-sub {
        font-size: 14.5px;
        color: #c4b5fd;
        margin-top: 3px;
        line-height: 1.35;
      }
      .df-tabs {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        padding: 10px 16px;
        background: rgba(22, 17, 38, 0.96);
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
        flex-shrink: 0;
      }
      .df-tab-btn {
        appearance: none;
        font-family: inherit;
        min-height: 46px;
        padding: 9px 12px;
        border-radius: 12px;
        border: 1.5px solid rgba(148, 163, 184, 0.28);
        background: rgba(34, 26, 58, 0.92);
        color: #cbd5e1;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: transform 0.08s ease, background 0.14s ease, border-color 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-tab-btn:active { transform: scale(0.97); }
      .df-tab-btn.active {
        border-color: #fbbf24;
        background: rgba(146, 64, 14, 0.55);
        color: #fffbeb;
      }
      .df-modal-body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 18px 20px max(22px, env(safe-area-inset-bottom, 22px));
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
      }
      .df-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
        gap: 14px;
      }
      .df-card {
        display: flex;
        flex-direction: column;
        gap: 11px;
        padding: 16px;
        border-radius: 16px;
        background: rgba(28, 22, 46, 0.96);
        border: 1.5px solid rgba(192, 132, 252, 0.32);
      }
      .df-card.highlight { border-color: rgba(251, 191, 36, 0.72); }
      .df-card-top { display: flex; gap: 12px; align-items: center; }
      .df-portrait {
        width: 68px;
        height: 68px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        background: #120e20;
        flex-shrink: 0;
      }
      .df-card-title {
        font-size: 16.5px;
        font-weight: 800;
        color: #fff;
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .df-badge {
        font-size: 13px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 8px;
        background: rgba(192, 132, 252, 0.2);
        color: #e9d5ff;
      }
      .df-badge.ok { background: rgba(74, 222, 128, 0.2); color: #86efac; }
      .df-badge.gold { background: rgba(251, 191, 36, 0.24); color: #fde68a; }
      .df-card-desc { font-size: 14.5px; color: #d4e0ee; line-height: 1.48; }
      .df-card-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 4px;
      }
      .df-card-actions .df-btn {
        flex: 1 1 auto;
      }
      .df-tier-title {
        font-size: 15px;
        font-weight: 900;
        text-transform: uppercase;
        color: #fde68a;
        margin: 16px 0 10px 0;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(251, 191, 36, 0.28);
      }
      .df-tier-title:first-child { margin-top: 2px; }

      /* ===== PLAN PLEIN ÉCRAN ===== */
      #df-minimap-overlay {
        position: fixed;
        inset: 0;
        z-index: 95;
        background: rgba(9, 7, 18, 0.98);
        display: none;
        flex-direction: column;
        height: 100vh;
        height: 100dvh;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        touch-action: none;
      }
      #df-minimap-overlay.open { display: flex; }

      .df-mm-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: max(10px, env(safe-area-inset-top, 10px)) max(14px, env(safe-area-inset-right, 14px)) 10px var(--settings-safe-left, max(66px, calc(env(safe-area-inset-left, 12px) + 54px)));
        min-height: var(--settings-safe-top, 66px);
        background: rgba(20, 16, 36, 0.98);
        border-bottom: 1px solid rgba(192, 132, 252, 0.35);
        flex-shrink: 0;
      }
      .df-mm-title {
        font-size: 15px;
        font-weight: 900;
        color: #f3e8ff;
        line-height: 1.2;
      }
      .df-mm-sub {
        font-size: 11.5px;
        color: #c4b5fd;
        margin-top: 2px;
      }
      .df-mm-body {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        overflow: hidden;
      }
      #df-mm-canvas {
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: 1 / 1;
        object-fit: contain;
        border-radius: 12px;
        border: 1.5px solid rgba(192, 132, 252, 0.5);
        cursor: crosshair;
        touch-action: none;
      }
      .df-mm-bottom {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px 12px max(12px, env(safe-area-inset-bottom, 12px));
        background: rgba(20, 16, 36, 0.98);
        border-top: 1px solid rgba(192, 132, 252, 0.35);
        flex-shrink: 0;
      }
      .df-mm-room-strip {
        display: flex;
        flex-wrap: nowrap;
        gap: 6px;
        overflow-x: auto;
        overflow-y: hidden;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding-bottom: 2px;
      }
      .df-mm-room-strip::-webkit-scrollbar { display: none; }
      .df-mm-tools {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        max-width: 520px;
        width: 100%;
        margin: 0 auto;
      }
      .df-mm-legend {
        font-size: 11px;
        color: #cbd5e1;
        text-align: center;
        line-height: 1.35;
      }

      /* ===== FICHE D'INSPECTION ===== */
      #df-inspect-card {
        position: fixed;
        bottom: calc(max(12px, env(safe-area-inset-bottom, 12px)) + 70px);
        left: 50%;
        transform: translateX(-50%);
        z-index: 44;
        display: none;
        width: min(440px, calc(100vw - 20px));
        padding: 12px 14px;
        border-radius: 16px;
        background: rgba(18, 14, 30, 0.97);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(192, 132, 252, 0.72);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.68);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: auto;
      }
      #df-inspect-card.open { display: block; }
      #df-inspect-card.room-open {
        bottom: calc(max(12px, env(safe-area-inset-bottom, 12px)) + 132px);
      }

      /* ===== ADAPTATION MOBILE (<= 767px) ===== */
      @media (max-width: 767px) {
        #df-hud-top {
          left: max(64px, calc(env(safe-area-inset-left, 0px) + 64px));
          right: max(10px, env(safe-area-inset-right, 10px));
          transform: none;
          max-width: none;
        }
        .df-res-bar {
          padding: 4px 7px;
          gap: 4px;
        }
        .df-pill {
          font-size: 11.5px;
          padding: 3px 7px;
        }

        #df-hud-bottom {
          left: max(10px, env(safe-area-inset-left, 10px));
          right: max(68px, calc(env(safe-area-inset-right, 0px) + 68px));
          bottom: max(10px, env(safe-area-inset-bottom, 10px));
          transform: none;
          max-width: none;
          align-items: stretch;
        }
        .df-dock-bar {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 5px;
          padding: 5px;
          border-radius: 16px;
          width: 100%;
        }
        .df-dock-sep { display: none; }
        .df-mobile-only { display: inline-flex; }
        .df-desktop-only { display: none; }
        .df-dock-btn {
          flex-direction: column;
          gap: 2px;
          min-height: 48px;
          padding: 5px 2px;
          border-radius: 12px;
          font-size: 10px;
          letter-spacing: -0.1px;
        }
        .df-dock-ico {
          font-size: 19px;
        }
        .df-room-strip {
          max-width: 100%;
          padding: 5px 6px;
        }

        /* Modale plein écran en bottom sheet sur mobile */
        #df-modal-overlay {
          padding: var(--settings-safe-top, 68px) 0 0 0;
          align-items: flex-end;
        }
        #df-modal-panel {
          width: 100vw;
          height: auto;
          max-height: 100%;
          border-radius: 20px 20px 0 0;
          border-left: none;
          border-right: none;
          border-bottom: none;
        }
        .df-modal-head {
          padding: 12px 14px;
        }
        .df-modal-title { font-size: 15px; }
        .df-modal-sub { font-size: 11.5px; }
        .df-tabs {
          padding: 8px 10px;
          gap: 5px;
        }
        .df-tab-btn {
          font-size: 12px;
          padding: 6px 4px;
        }
        .df-modal-body {
          padding: 12px 12px max(24px, env(safe-area-inset-bottom, 24px));
        }
        .df-grid {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        .df-btn {
          min-height: 44px;
        }
        #df-inspect-card {
          bottom: calc(max(10px, env(safe-area-inset-bottom, 10px)) + 68px);
        }
        #df-inspect-card.room-open {
          bottom: calc(max(10px, env(safe-area-inset-bottom, 10px)) + 132px);
        }
      }
      @media (max-height: 540px) and (min-width: 480px) {
        #df-modal-overlay {
          padding: max(8px, env(safe-area-inset-top, 8px)) max(12px, env(safe-area-inset-right, 12px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
          align-items: center;
        }
        #df-modal-panel {
          height: auto;
          max-height: 100%;
          border-radius: 16px;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function stopCanvasLeak(el) {
    if (!el) return;
    ["pointerdown", "touchstart", "mousedown"].forEach((ev) => {
      el.addEventListener(ev, (e) => {
        e.stopPropagation();
      }, { passive: true });
    });
  }

  function canAffordRoom(state, room) {
    if (!room) return false;
    if ((state.gold || 0) < (room.costGold || 0)) return false;
    const st = state.stock || {};
    for (const [eid, qty] of Object.entries(room.costItems || {})) {
      if ((st[eid] || 0) < qty) return false;
    }
    return true;
  }

  function formatRoomCostShort(room) {
    const parts = [`${room.costGold}🪙`];
    for (const [eid, qty] of Object.entries(room.costItems || {})) {
      const el = DF.data ? DF.data.getElementById(eid) : null;
      parts.push(`${qty}${el ? el.icon : ""}`);
    }
    return parts.join(" ");
  }

  function createUI(actions) {
    injectStyles();
    let hudTopEl = null;
    let hudBottomEl = null;
    let modalOverlay = null;
    let minimapOverlay = null;
    let inspectEl = null;
    let lastHudSnap = "";
    let lastModalTab = "";
    let roomStripScrollLeft = 0;
    let resBarScrollLeft = 0;
    let mmRoomScrollLeft = 0;

    function ensureDom() {
      if (typeof document === "undefined") return;
      if (!hudTopEl) {
        hudTopEl = document.createElement("div");
        hudTopEl.id = "df-hud-top";
        stopCanvasLeak(hudTopEl);
        document.body.appendChild(hudTopEl);
      }
      if (!hudBottomEl) {
        hudBottomEl = document.createElement("div");
        hudBottomEl.id = "df-hud-bottom";
        stopCanvasLeak(hudBottomEl);
        document.body.appendChild(hudBottomEl);
      }
      if (!modalOverlay) {
        modalOverlay = document.createElement("div");
        modalOverlay.id = "df-modal-overlay";
        stopCanvasLeak(modalOverlay);
        modalOverlay.addEventListener("click", (e) => {
          if (e.target === modalOverlay) actions.closeModal();
        });
        document.body.appendChild(modalOverlay);
      }
      if (!minimapOverlay) {
        minimapOverlay = document.createElement("div");
        minimapOverlay.id = "df-minimap-overlay";
        stopCanvasLeak(minimapOverlay);
        document.body.appendChild(minimapOverlay);
      }
      if (!inspectEl) {
        inspectEl = document.createElement("div");
        inspectEl.id = "df-inspect-card";
        stopCanvasLeak(inspectEl);
        document.body.appendChild(inspectEl);
      }
    }

    function syncHud(state) {
      ensureDom();
      if (!hudTopEl || !hudBottomEl) return;
      const hidden = Boolean(state.modalOpen || state.minimapOpen);
      hudTopEl.classList.toggle("open", !hidden);
      hudBottomEl.classList.toggle("open", !hidden);
      if (inspectEl) {
        inspectEl.classList.toggle("room-open", state.toolMode === "room");
      }
      if (hidden) return;

      const cap = DF.grid.getPopCapacity(state);
      const selRoom = DF.data ? DF.data.getRoomById(state.selectedRoomId) : null;
      const st = state.stock || {};
      const snap = [
        Math.floor(state.gold),
        st.df_pierre || 0,
        st.df_racine || 0,
        st.df_minerai_fer || 0,
        st.df_champignon || 0,
        st.df_eclat_mana || 0,
        state.creatures.length,
        cap,
        state.morale,
        state.toolMode,
        state.selectedRoomId,
      ].join("|");
      if (snap === lastHudSnap) return;
      lastHudSnap = snap;

      // Sauvegarder la position de défilement avant re-rendu
      const prevRes = hudTopEl.querySelector(".df-res-bar");
      if (prevRes) resBarScrollLeft = prevRes.scrollLeft;
      const prevStrip = hudBottomEl.querySelector(".df-room-strip");
      if (prevStrip) roomStripScrollLeft = prevStrip.scrollLeft;

      const popFull = state.creatures.length >= cap;
      hudTopEl.innerHTML = `
        <div class="df-res-bar">
          <span class="df-pill gold" title="Or">🪙 ${Math.floor(state.gold)}</span>
          <span class="df-pill ${popFull ? "full" : ""}" title="Population / Capacité">👥 ${state.creatures.length}/${cap}</span>
          <span class="df-pill" title="Moral">😊 ${state.morale}%</span>
          <span class="df-res-sep" aria-hidden="true"></span>
          <span class="df-pill" title="Pierre Brute">🪨 ${st.df_pierre || 0}</span>
          <span class="df-pill" title="Bois Racinaire">🪵 ${st.df_racine || 0}</span>
          <span class="df-pill" title="Minerai de Fer">⛓️ ${st.df_minerai_fer || 0}</span>
          <span class="df-pill" title="Spores & Champignons">🍄 ${st.df_champignon || 0}</span>
          <span class="df-pill" title="Éclats de Mana">💎 ${st.df_eclat_mana || 0}</span>
        </div>
      `;

      const rooms = DF.data ? DF.data.ROOMS : [];
      const roomChips = rooms.map((r) => {
        const affordable = canAffordRoom(state, r);
        return `
          <button type="button" class="df-room-chip ${state.selectedRoomId === r.id ? "active" : ""} ${affordable ? "" : "unaffordable"}" data-df-room="${escapeHtml(r.id)}" title="${escapeHtml(r.description)}">
            <span>${escapeHtml(r.icon)} ${escapeHtml(r.name)}</span>
            <span class="df-room-chip-sub">${escapeHtml(formatRoomCostShort(r))}</span>
          </button>
        `;
      }).join("");

      const roomIco = selRoom ? escapeHtml(selRoom.icon) : "🏗️";
      const roomDesktopLbl = selRoom ? `${escapeHtml(selRoom.icon)} ${escapeHtml(selRoom.name)}` : "Pièce";

      hudBottomEl.innerHTML = `
        <div class="df-room-strip ${state.toolMode === "room" ? "open" : ""}">${roomChips}</div>
        <div class="df-dock-bar">
          <button type="button" class="df-dock-btn ${state.toolMode === "dig" ? "active" : ""}" data-df-tool="dig" aria-label="Creuser">
            <span class="df-dock-ico">⛏️</span>
            <span class="df-dock-lbl">Creuser</span>
          </button>
          <button type="button" class="df-dock-btn ${state.toolMode === "room" ? "active" : ""}" data-df-tool="room" aria-label="Construire une pièce">
            <span class="df-dock-ico">${roomIco}</span>
            <span class="df-dock-lbl df-mobile-only">Pièce</span>
            <span class="df-dock-lbl df-desktop-only">${roomDesktopLbl}</span>
          </button>
          <button type="button" class="df-dock-btn ${state.toolMode === "move" ? "active" : ""}" data-df-tool="move" aria-label="Déplacer et inspecter">
            <span class="df-dock-ico">👁️</span>
            <span class="df-dock-lbl">Bouger</span>
          </button>
          <span class="df-dock-sep" aria-hidden="true"></span>
          <button type="button" class="df-dock-btn secondary df-mobile-only" data-df-modal="${escapeHtml(state.modalTab || "rooms")}" aria-label="Gestion du donjon">
            <span class="df-dock-ico">🏰</span>
            <span class="df-dock-lbl">Gestion</span>
          </button>
          <button type="button" class="df-dock-btn secondary df-desktop-only" data-df-modal="rooms">
            <span class="df-dock-ico">🏰</span>
            <span class="df-dock-lbl">Pièces</span>
          </button>
          <button type="button" class="df-dock-btn secondary df-desktop-only" data-df-modal="chains">
            <span class="df-dock-ico">🔄</span>
            <span class="df-dock-lbl">Chaînes</span>
          </button>
          <button type="button" class="df-dock-btn secondary df-desktop-only" data-df-modal="beings">
            <span class="df-dock-ico">🌍</span>
            <span class="df-dock-lbl">20 Êtres</span>
          </button>
          <button type="button" class="df-dock-btn secondary" data-df-map="1" aria-label="Plan du donjon">
            <span class="df-dock-ico">🗺️</span>
            <span class="df-dock-lbl">Plan</span>
          </button>
        </div>
      `;

      // Restaurer les positions de scroll
      const newRes = hudTopEl.querySelector(".df-res-bar");
      if (newRes && resBarScrollLeft > 0) newRes.scrollLeft = resBarScrollLeft;
      const newStrip = hudBottomEl.querySelector(".df-room-strip");
      if (newStrip && roomStripScrollLeft > 0) newStrip.scrollLeft = roomStripScrollLeft;

      hudBottomEl.querySelectorAll("[data-df-tool]").forEach((btn) => {
        btn.addEventListener("click", () => actions.setToolMode(btn.getAttribute("data-df-tool")));
      });
      hudBottomEl.querySelectorAll("[data-df-room]").forEach((btn) => {
        btn.addEventListener("click", () => actions.selectRoom(btn.getAttribute("data-df-room")));
      });
      hudBottomEl.querySelectorAll("[data-df-modal]").forEach((btn) => {
        btn.addEventListener("click", () => actions.openModal(btn.getAttribute("data-df-modal")));
      });
      const mapBtn = hudBottomEl.querySelector("[data-df-map]");
      if (mapBtn) mapBtn.addEventListener("click", () => actions.openMinimap());
    }

    function renderModal(state, timeSec) {
      ensureDom();
      if (!modalOverlay) return;
      modalOverlay.classList.toggle("open", Boolean(state.modalOpen));
      if (!state.modalOpen) return;

      // Conserver le scroll si on reste sur le même onglet
      const prevBody = modalOverlay.querySelector(".df-modal-body");
      const savedScroll = prevBody && lastModalTab === state.modalTab ? prevBody.scrollTop : 0;
      lastModalTab = state.modalTab;

      const rooms = DF.data ? DF.data.ROOMS : [];
      const elements = DF.data ? DF.data.getElements() : [];
      const beings = window.DonjonFolkloreActors ? window.DonjonFolkloreActors.BEINGS : [];
      const cap = DF.grid.getPopCapacity(state);

      let bodyHtml = "";

      if (state.modalTab === "rooms") {
        const cards = rooms.map((r) => {
          const count = state.roomCounts[r.id] || 0;
          const convs = (state.roomStats[r.id] && state.roomStats[r.id].conversions) || 0;
          const recipes = DF.data.getRecipesForRoom(r.id);
          const recStr = recipes.length > 0
            ? recipes.map((el) => `${el.icon} ${el.name}`).join(", ")
            : "Ressource & repos";
          const costParts = [`${r.costGold} 🪙`];
          for (const [eid, qty] of Object.entries(r.costItems || {})) {
            const el = DF.data.getElementById(eid);
            costParts.push(`${qty} ${el ? el.icon : eid}`);
          }
          const attractNames = (r.attracts || []).map((bid) => {
            const sp = DF.creatures.getActorSpec(bid);
            return sp ? `${sp.flag} ${sp.name}` : bid;
          }).join(", ");
          return `
            <div class="df-card ${count > 0 ? "highlight" : ""}">
              <div class="df-card-top">
                <div style="font-size:42px;line-height:1;">${escapeHtml(r.icon)}</div>
                <div>
                  <div class="df-card-title">
                    <span>${escapeHtml(r.name)}</span>
                    ${count > 0 ? `<span class="df-badge ok">${count} case(s)</span>` : ""}
                    ${convs > 0 ? `<span class="df-badge gold">${convs} conv.</span>` : ""}
                  </div>
                  <div class="df-card-desc">Coût/case : ${escapeHtml(costParts.join(" + "))}</div>
                </div>
              </div>
              <div class="df-card-desc">${escapeHtml(r.description)}</div>
              <div class="df-card-desc" style="color:#93c5fd;">🔄 Produit : ${escapeHtml(recStr)}</div>
              <div class="df-card-desc" style="color:#f0abfc;">🌍 Attire : ${escapeHtml(attractNames)}</div>
              <div class="df-card-actions">
                <button type="button" class="df-btn active" data-df-paint-room="${escapeHtml(r.id)}">🖌️ Peindre cette pièce</button>
              </div>
            </div>
          `;
        }).join("");
        bodyHtml = `<div class="df-grid">${cards}</div>`;
      } else if (state.modalTab === "chains") {
        const tiers = [1, 2, 3, 4];
        bodyHtml = tiers.map((lvl) => {
          const items = elements.filter((e) => e.level === lvl);
          const tierLabel = lvl === 1 ? "Niveau 1 — Matières premières (6)"
            : (lvl === 2 ? "Niveau 2 — Raffinements Settlers (8)"
            : (lvl === 3 ? "Niveau 3 — Fabrications avancées (8)"
            : "Niveau 4 — Reliques du Donjon (4)"));
          const cards = items.map((el) => {
            const qty = state.stock[el.id] || 0;
            const roomDef = el.room && DF.data ? DF.data.getRoomById(el.room) : null;
            let recHtml = `<span class="df-badge">Extrait sous terre</span>`;
            let canCraft = false;
            let autoOn = true;
            if (el.recipe.length === 2) {
              const a = DF.data.getElementById(el.recipe[0]);
              const b = DF.data.getElementById(el.recipe[1]);
              const haveA = (state.stock[el.recipe[0]] || 0);
              const haveB = (state.stock[el.recipe[1]] || 0);
              canCraft = el.recipe[0] === el.recipe[1] ? haveA >= 2 : (haveA >= 1 && haveB >= 1);
              autoOn = state.autoRecipes ? state.autoRecipes[el.id] !== false : true;
              recHtml = `<span class="df-badge">${a ? `${a.icon} ${a.name} (${haveA})` : el.recipe[0]} + ${b ? `${b.icon} ${b.name} (${haveB})` : el.recipe[1]}</span>`;
            }
            return `
              <div class="df-card ${qty > 0 ? "highlight" : ""}">
                <div class="df-card-title">
                  <span>${escapeHtml(el.icon)} ${escapeHtml(el.name)}</span>
                  <span class="df-badge gold">Stock: ${qty}</span>
                  ${roomDef ? `<span class="df-badge">${escapeHtml(roomDef.icon)} ${escapeHtml(roomDef.name)}</span>` : ""}
                </div>
                <div class="df-card-desc">${escapeHtml(el.description)}</div>
                <div>${recHtml}</div>
                ${el.recipe.length === 2 ? `
                  <div class="df-card-actions">
                    <button type="button" class="df-btn ${canCraft ? "active" : ""}" data-df-craft="${escapeHtml(el.id)}" ${canCraft ? "" : "disabled"}>⚗️ Convertir</button>
                    <button type="button" class="df-btn secondary" data-df-auto="${escapeHtml(el.id)}">${autoOn ? "✅ Auto ON" : "⏸️ Auto OFF"}</button>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("");
          return `<div class="df-tier-title">${tierLabel}</div><div class="df-grid">${cards}</div>`;
        }).join("");
      } else {
        const presentCounts = {};
        for (const cr of state.creatures) {
          presentCounts[cr.beingId] = (presentCounts[cr.beingId] || 0) + 1;
        }
        const cards = beings.map((b) => {
          const count = presentCounts[b.id] || 0;
          const roomDef = DF.data ? DF.data.getRoomById(b.homeRoom) : null;
          const hasRoom = b.starter || (state.roomCounts[b.homeRoom] || 0) > 0 || state.unlockedBeings.has(b.id);
          const canSummon = hasRoom && state.creatures.length < cap;
          const summonCost = 35;
          return `
            <div class="df-card ${count > 0 ? "highlight" : ""}">
              <div class="df-card-top">
                <canvas class="df-portrait" width="58" height="58" data-df-portrait="${escapeHtml(b.id)}"></canvas>
                <div>
                  <div class="df-card-title">
                    <span>#${b.num} ${escapeHtml(b.name)}</span>
                    <span class="df-badge">${escapeHtml(b.flag)} ${escapeHtml(b.origin)}</span>
                    ${count > 0 ? `<span class="df-badge ok">×${count} présent</span>` : ""}
                  </div>
                  <div class="df-card-desc" style="color:#fde68a;">${escapeHtml(b.roleLabel)} • ${roomDef ? `${escapeHtml(roomDef.icon)} ${escapeHtml(roomDef.name)}` : escapeHtml(b.homeRoom)}</div>
                </div>
              </div>
              <div class="df-card-desc">${escapeHtml(b.description)}</div>
              <div class="df-card-actions">
                ${hasRoom
                  ? `<button type="button" class="df-btn ${canSummon && state.gold >= summonCost ? "active" : ""}" data-df-summon="${escapeHtml(b.id)}" ${(canSummon && state.gold >= summonCost) ? "" : "disabled"}>🌀 Invoquer (${summonCost} 🪙)</button>`
                  : `<span class="df-badge">🔒 Bâtir ${roomDef ? `${escapeHtml(roomDef.icon)} ${escapeHtml(roomDef.name)}` : b.homeRoom}</span>`}
              </div>
            </div>
          `;
        }).join("");
        bodyHtml = `<div class="df-grid">${cards}</div>`;
      }

      modalOverlay.innerHTML = `
        <div id="df-modal-panel" role="dialog" aria-modal="true" aria-label="Gestion du Donjon du Folklore">
          <div class="df-modal-head">
            <div class="df-modal-head-text">
              <div class="df-modal-title">🏰 Donjon du Folklore</div>
              <div class="df-modal-sub">🪙 ${Math.floor(state.gold)} • 👥 ${state.creatures.length}/${cap} • ⛏️ ${state.digCount} • 🔄 ${state.conversionCount}</div>
            </div>
            <button type="button" class="df-btn secondary icon-close" id="df-modal-close" aria-label="Fermer">✕</button>
          </div>
          <div class="df-tabs">
            <button type="button" class="df-tab-btn ${state.modalTab === "rooms" ? "active" : ""}" data-df-tab="rooms">🏗️ Pièces (12)</button>
            <button type="button" class="df-tab-btn ${state.modalTab === "chains" ? "active" : ""}" data-df-tab="chains">🔄 Chaînes (${elements.length})</button>
            <button type="button" class="df-tab-btn ${state.modalTab === "beings" ? "active" : ""}" data-df-tab="beings">🌍 Êtres (20)</button>
          </div>
          <div class="df-modal-body">${bodyHtml}</div>
        </div>
      `;

      const newBody = modalOverlay.querySelector(".df-modal-body");
      if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;

      modalOverlay.querySelectorAll("canvas[data-df-portrait]").forEach((cv) => {
        const bid = cv.getAttribute("data-df-portrait");
        if (window.DonjonFolkloreActors) window.DonjonFolkloreActors.drawPortrait(cv, bid, timeSec || 0);
      });

      const closeBtn = modalOverlay.querySelector("#df-modal-close");
      if (closeBtn) closeBtn.addEventListener("click", () => actions.closeModal());

      modalOverlay.querySelectorAll("[data-df-tab]").forEach((btn) => {
        btn.addEventListener("click", () => actions.setModalTab(btn.getAttribute("data-df-tab")));
      });
      modalOverlay.querySelectorAll("[data-df-paint-room]").forEach((btn) => {
        btn.addEventListener("click", () => actions.pickRoomAndClose(btn.getAttribute("data-df-paint-room")));
      });
      modalOverlay.querySelectorAll("[data-df-craft]").forEach((btn) => {
        btn.addEventListener("click", () => actions.manualCraft(btn.getAttribute("data-df-craft")));
      });
      modalOverlay.querySelectorAll("[data-df-auto]").forEach((btn) => {
        btn.addEventListener("click", () => actions.toggleAutoRecipe(btn.getAttribute("data-df-auto")));
      });
      modalOverlay.querySelectorAll("[data-df-summon]").forEach((btn) => {
        btn.addEventListener("click", () => actions.manualSummon(btn.getAttribute("data-df-summon")));
      });
    }

    function renderMinimap(state, env) {
      ensureDom();
      if (!minimapOverlay) return;
      minimapOverlay.classList.toggle("open", Boolean(state.minimapOpen));
      if (!state.minimapOpen) return;

      const prevMmStrip = minimapOverlay.querySelector(".df-mm-room-strip");
      if (prevMmStrip) mmRoomScrollLeft = prevMmStrip.scrollLeft;

      const rooms = DF.data ? DF.data.ROOMS : [];
      const roomChips = rooms.map((r) => {
        const affordable = canAffordRoom(state, r);
        return `
          <button type="button" class="df-room-chip ${state.selectedRoomId === r.id ? "active" : ""} ${affordable ? "" : "unaffordable"}" data-df-mmroom="${escapeHtml(r.id)}">
            <span>${escapeHtml(r.icon)} ${escapeHtml(r.name)}</span>
            <span class="df-room-chip-sub">${escapeHtml(formatRoomCostShort(r))}</span>
          </button>
        `;
      }).join("");

      const activeRoom = DF.data ? DF.data.getRoomById(state.selectedRoomId) : null;
      const statusText = state.minimapTool === "dig"
        ? "Touchez ou glissez pour marquer les murs à creuser"
        : `Touchez ou glissez le sol : ${activeRoom ? `${activeRoom.icon} ${activeRoom.name}` : "Pièce"}`;

      minimapOverlay.innerHTML = `
        <div class="df-mm-top">
          <div>
            <div class="df-mm-title">🗺️ Plan du Donjon (41×41)</div>
            <div class="df-mm-sub">${escapeHtml(statusText)} • 🪙 ${Math.floor(state.gold)}</div>
          </div>
          <button type="button" class="df-btn secondary icon-close" id="df-mm-close" aria-label="Fermer le plan">✕</button>
        </div>
        <div class="df-mm-body">
          <canvas id="df-mm-canvas" width="574" height="574"></canvas>
        </div>
        <div class="df-mm-bottom">
          ${state.minimapTool === "room" ? `<div class="df-mm-room-strip">${roomChips}</div>` : ""}
          <div class="df-mm-tools">
            <button type="button" class="df-btn ${state.minimapTool === "dig" ? "active" : ""}" data-df-mmtool="dig">⛏️ Creuser</button>
            <button type="button" class="df-btn ${state.minimapTool === "room" ? "active" : ""}" data-df-mmtool="room">🏗️ Pièce</button>
          </div>
          <div class="df-mm-legend">🟡 Or • ⬜ Fer • 🟣 Mana • 🟤 Racines • 🌸 Champi • 🔵 Alien • 🟢 Êtres (${state.creatures.length})</div>
        </div>
      `;

      const newMmStrip = minimapOverlay.querySelector(".df-mm-room-strip");
      if (newMmStrip && mmRoomScrollLeft > 0) newMmStrip.scrollLeft = mmRoomScrollLeft;

      const cv = minimapOverlay.querySelector("#df-mm-canvas");
      let geom = DF.grid.renderMinimapCanvas(cv, state, env);

      function applyAtEvent(e, forcePaint) {
        if (!cv || !geom) return;
        const rect = cv.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const sx = ((e.clientX - rect.left) / rect.width) * cv.width;
        const sy = ((e.clientY - rect.top) / rect.height) * cv.height;
        const gx = Math.floor((sx - geom.ox) / geom.cell);
        const gy = Math.floor((sy - geom.oy) / geom.cell);
        if (gx < 0 || gy < 0 || gx >= DF.grid.GRID_SIZE || gy >= DF.grid.GRID_SIZE) return;
        if (state.minimapTool === "dig") {
          DF.grid.toggleDigMark(state, gx, gy, forcePaint ? true : null);
        } else if (state.minimapTool === "room") {
          DF.grid.paintRoomTile(state, gx, gy, state.selectedRoomId);
        }
        geom = DF.grid.renderMinimapCanvas(cv, state, env);
      }

      let activePointerId = null;
      cv.addEventListener("pointerdown", (e) => {
        if (activePointerId !== null) return;
        activePointerId = e.pointerId;
        try { cv.setPointerCapture(e.pointerId); } catch (_e) {}
        applyAtEvent(e, false);
      });
      cv.addEventListener("pointermove", (e) => {
        if (activePointerId !== e.pointerId) return;
        applyAtEvent(e, true);
      });
      const endPointer = (e) => {
        if (activePointerId !== e.pointerId) return;
        activePointerId = null;
        try { cv.releasePointerCapture(e.pointerId); } catch (_e) {}
      };
      cv.addEventListener("pointerup", endPointer);
      cv.addEventListener("pointercancel", endPointer);

      minimapOverlay.querySelectorAll("[data-df-mmtool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.minimapTool = btn.getAttribute("data-df-mmtool");
          renderMinimap(state, env);
        });
      });
      minimapOverlay.querySelectorAll("[data-df-mmroom]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedRoomId = btn.getAttribute("data-df-mmroom");
          state.minimapTool = "room";
          renderMinimap(state, env);
        });
      });
      const closeBtn = minimapOverlay.querySelector("#df-mm-close");
      if (closeBtn) closeBtn.addEventListener("click", () => actions.closeMinimap());
    }

    function renderInspect(state) {
      ensureDom();
      if (!inspectEl) return;
      inspectEl.classList.toggle("room-open", state.toolMode === "room");
      const target = state.inspectedTarget;
      if (!target) {
        inspectEl.classList.remove("open");
        return;
      }
      if (target.kind === "creature") {
        const cr = state.creatures.find((c) => c.uid === target.uid);
        if (!cr) {
          inspectEl.classList.remove("open");
          return;
        }
        const spec = DF.creatures.getActorSpec(cr.beingId);
        inspectEl.classList.add("open");
        inspectEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:18px;">${spec ? `${spec.flag} ${escapeHtml(spec.name)}` : escapeHtml(cr.name)} • Niv.${cr.level}</div>
              <div style="font-size:14px;color:#c4b5fd;margin-top:3px;">${spec ? escapeHtml(spec.origin) + " — " + escapeHtml(spec.roleLabel) : ""}</div>
            </div>
            <button type="button" class="df-btn secondary icon-close" id="df-insp-close" aria-label="Fermer">✕</button>
          </div>
          <div style="font-size:14.5px;color:#dce6f4;margin-top:8px;line-height:1.45;">${spec ? escapeHtml(spec.description) : ""}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <span class="df-badge">⚙️ ${escapeHtml(cr.statusLabel)}</span>
            <span class="df-badge ok">🍖 ${Math.round(cr.hunger)}%</span>
            <span class="df-badge gold">⚡ ${Math.round(cr.energy)}%</span>
          </div>
        `;
      } else if (target.kind === "room") {
        const tile = DF.grid.getTile(state, target.gx, target.gy);
        const roomDef = tile && tile.room && DF.data ? DF.data.getRoomById(tile.room) : null;
        if (!roomDef) {
          inspectEl.classList.remove("open");
          return;
        }
        const count = state.roomCounts[roomDef.id] || 0;
        inspectEl.classList.add("open");
        inspectEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="font-weight:900;font-size:18px;">${escapeHtml(roomDef.icon)} ${escapeHtml(roomDef.name)} (${count} case(s))</div>
            <button type="button" class="df-btn secondary icon-close" id="df-insp-close" aria-label="Fermer">✕</button>
          </div>
          <div style="font-size:14.5px;color:#dce6f4;margin-top:8px;line-height:1.45;">${escapeHtml(roomDef.description)}</div>
          <div class="df-card-actions" style="margin-top:12px;">
            <button type="button" class="df-btn danger" id="df-insp-demolish">🗑️ Détruire cette case (+${Math.round(roomDef.costGold * 0.5)} 🪙)</button>
          </div>
        `;
        const demBtn = inspectEl.querySelector("#df-insp-demolish");
        if (demBtn) {
          demBtn.addEventListener("click", () => actions.demolishRoomTile(target.gx, target.gy));
        }
      }
      const closeBtn = inspectEl.querySelector("#df-insp-close");
      if (closeBtn) closeBtn.addEventListener("click", () => actions.closeInspect());
    }

    function destroy() {
      if (hudTopEl && hudTopEl.parentNode) hudTopEl.parentNode.removeChild(hudTopEl);
      if (hudBottomEl && hudBottomEl.parentNode) hudBottomEl.parentNode.removeChild(hudBottomEl);
      if (modalOverlay && modalOverlay.parentNode) modalOverlay.parentNode.removeChild(modalOverlay);
      if (minimapOverlay && minimapOverlay.parentNode) minimapOverlay.parentNode.removeChild(minimapOverlay);
      if (inspectEl && inspectEl.parentNode) inspectEl.parentNode.removeChild(inspectEl);
      hudTopEl = hudBottomEl = modalOverlay = minimapOverlay = inspectEl = null;
    }

    return {
      ensureDom,
      syncHud,
      renderModal,
      renderMinimap,
      renderInspect,
      destroy,
    };
  }

  DF.ui = { createUI };
})();
