// Interface tactique HoMM × XCOM pour Jurassik Tactics — Responsive Desktop & Mobile
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const D = JT.data;
  const M = JT.map;
  const C = JT.combat;
  const R = JT.render;

  const STYLE_ID = "jt-ui-style";

  function esc(s) {
    return String(s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function isMobileLayout() {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 820;
  }

  function injectStyles() {
    if (typeof document === "undefined") return;
    const prev = document.getElementById(STYLE_ID);
    if (prev) prev.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #jt-root {
        position: fixed;
        inset: 0;
        z-index: 44;
        pointer-events: none;
        font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
        color: #f8fafc;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      #jt-root * {
        box-sizing: border-box;
      }
      #jt-root canvas {
        width: auto;
        height: auto;
        flex-shrink: 0;
      }

      /* ===== TOP HUD STACK (zero overlap between top bar & initiative strip) ===== */
      .jt-top-stack {
        position: fixed;
        top: max(8px, env(safe-area-inset-top, 8px));
        left: 50%;
        transform: translateX(-50%);
        width: min(980px, calc(100vw - 2 * var(--settings-safe-left, 68px)));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        pointer-events: none;
        z-index: 46;
      }
      .jt-top-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 10px;
        max-width: 100%;
        background: rgba(11, 16, 26, 0.92);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1.5px solid rgba(245, 158, 11, 0.55);
        border-radius: 14px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
        pointer-events: auto;
      }
      .jt-top-stats {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        justify-content: center;
      }
      .jt-top-actions {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        justify-content: center;
      }
      .jt-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(24, 34, 52, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.25);
        font-size: 14px;
        font-weight: 800;
        white-space: nowrap;
      }
      .jt-btn {
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 13px;
        min-height: 38px;
        border-radius: 10px;
        border: 1px solid rgba(245, 158, 11, 0.5);
        background: rgba(28, 39, 58, 0.94);
        color: #fef3c7;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
        transition: transform 0.08s, background 0.12s, border-color 0.12s;
      }
      .jt-btn:hover:not(:disabled) { background: rgba(46, 62, 92, 0.98); }
      .jt-btn:active:not(:disabled) { transform: scale(0.95); }
      .jt-btn.active {
        border-color: #fde047;
        background: linear-gradient(135deg, #d97706, #92400e);
        color: #fffbeb;
      }
      .jt-btn.primary {
        border-color: #38bdf8;
        background: rgba(14, 74, 110, 0.94);
        color: #e0f2fe;
      }
      .jt-btn.confirm {
        border-color: #4ade80;
        background: linear-gradient(135deg, #16a34a, #15803d);
        color: #f0fdf4;
        box-shadow: 0 4px 14px rgba(22, 163, 74, 0.45);
      }
      .jt-btn.danger {
        border-color: rgba(248, 113, 113, 0.65);
        background: rgba(95, 22, 34, 0.92);
        color: #ffe4e6;
      }
      .jt-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .jt-desktop-only { display: inline-flex; }

      /* ===== INITIATIVE STRIP ===== */
      .jt-init-strip {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 4px 8px;
        max-width: 100%;
        overflow-x: auto;
        overflow-y: hidden;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        background: rgba(11, 16, 26, 0.86);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 10px;
        pointer-events: auto;
      }
      .jt-init-strip::-webkit-scrollbar { display: none; }
      .jt-init-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        min-height: 32px;
        border-radius: 9px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: rgba(22, 30, 44, 0.92);
        white-space: nowrap;
        touch-action: manipulation;
      }
      .jt-init-chip:active { transform: scale(0.95); }
      .jt-init-chip.ally { border-color: rgba(56, 189, 248, 0.55); color: #bae6fd; }
      .jt-init-chip.enemy { border-color: rgba(248, 113, 113, 0.55); color: #fecaca; }
      .jt-init-chip.current {
        border-color: #fbbf24;
        background: rgba(180, 83, 9, 0.62);
        color: #fef3c7;
        box-shadow: 0 0 10px rgba(251, 191, 36, 0.45);
      }

      /* ===== MOBILE COMBAT TICKER ===== */
      .jt-mobile-ticker {
        display: none;
        max-width: 100%;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(11, 16, 26, 0.78);
        border: 1px solid rgba(148, 163, 184, 0.22);
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
      }

      /* ===== SIDE FLOATING TOOLS (mobile camera / minimap / log) ===== */
      .jt-side-controls {
        display: none;
        position: fixed;
        right: max(8px, env(safe-area-inset-right, 8px));
        top: 50%;
        transform: translateY(-54%);
        flex-direction: column;
        gap: 6px;
        z-index: 46;
        pointer-events: auto;
      }
      .jt-fab {
        appearance: none;
        width: 42px;
        height: 42px;
        border-radius: 12px;
        border: 1.5px solid rgba(245, 158, 11, 0.52);
        background: rgba(14, 21, 34, 0.90);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #fef3c7;
        font-size: 17px;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.52);
        touch-action: manipulation;
        transition: transform 0.08s, border-color 0.12s, background 0.12s;
      }
      .jt-fab:active { transform: scale(0.92); }
      .jt-fab.active {
        border-color: #38bdf8;
        background: rgba(14, 74, 110, 0.95);
        color: #e0f2fe;
      }

      /* ===== MINIMAP ===== */
      .jt-minimap-box {
        position: fixed;
        top: 62px;
        right: 10px;
        padding: 6px;
        border-radius: 12px;
        background: rgba(11, 16, 26, 0.94);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1.5px solid rgba(245, 158, 11, 0.48);
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.6);
        pointer-events: auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        z-index: 47;
      }
      .jt-minimap-header {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .jt-minimap-title {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.4px;
        color: #fbbf24;
      }
      .jt-minimap-close {
        display: none;
        appearance: none;
        width: 24px;
        height: 24px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(30, 41, 59, 0.9);
        color: #f8fafc;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        align-items: center;
        justify-content: center;
      }
      #jt-minimap-canvas {
        width: 136px;
        height: 136px;
        border-radius: 6px;
        cursor: crosshair;
        display: block;
        touch-action: none;
      }

      /* ===== COMBAT LOG ===== */
      .jt-log-box {
        position: fixed;
        top: var(--settings-safe-top, 68px);
        left: max(10px, env(safe-area-inset-left, 10px));
        width: 270px;
        max-height: 135px;
        overflow-y: auto;
        padding: 9px 11px;
        border-radius: 12px;
        background: rgba(11, 16, 26, 0.86);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        border: 1px solid rgba(148, 163, 184, 0.26);
        font-size: 13px;
        line-height: 1.42;
        pointer-events: none;
        z-index: 47;
      }

      /* ===== TACTICAL TARGET CONFIRM BAR (touch preview) ===== */
      .jt-confirm-bar {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        bottom: calc(max(10px, env(safe-area-inset-bottom, 10px)) + 158px);
        width: min(540px, calc(100vw - 16px));
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(9, 14, 24, 0.96);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid #fbbf24;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.78);
        pointer-events: auto;
        z-index: 49;
      }
      .jt-confirm-bar.open { display: flex; }
      .jt-confirm-info {
        flex: 1;
        min-width: 0;
        font-size: 14.5px;
        line-height: 1.4;
      }
      .jt-confirm-btns {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .jt-confirm-btns .jt-btn {
        min-height: 44px;
        padding: 8px 14px;
        font-size: 13px;
        border-radius: 11px;
      }

      /* ===== BOTTOM COMMAND DOCK ===== */
      .jt-bottom-bar {
        position: fixed;
        bottom: max(10px, env(safe-area-inset-bottom, 10px));
        left: 50%;
        transform: translateX(-50%);
        width: min(980px, calc(100vw - 20px));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 14px;
        background: rgba(11, 16, 26, 0.94);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 189, 248, 0.48);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.7);
        pointer-events: auto;
        z-index: 46;
      }
      .jt-unit-card {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 200px;
      }
      .jt-unit-portrait {
        width: 62px;
        height: 62px;
        border-radius: 12px;
        border: 1.5px solid rgba(251, 191, 36, 0.6);
        background: rgba(18, 25, 38, 0.95);
        flex-shrink: 0;
      }
      .jt-unit-meta {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }
      .jt-unit-name {
        font-size: 15.5px;
        font-weight: 900;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .jt-unit-sub {
        font-size: 13.5px;
        color: #cbd5e1;
        white-space: nowrap;
      }
      .jt-unit-ap {
        font-size: 13.5px;
        color: #fde047;
        font-weight: 800;
        white-space: nowrap;
      }
      .jt-citadel-portrait {
        width: 48px;
        height: 48px;
        flex-shrink: 0;
      }
      .jt-actions-wrap {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 6px;
        flex: 1;
        min-width: 0;
      }
      .jt-actions-primary,
      .jt-actions-stances {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .jt-act-btn {
        appearance: none;
        font-family: inherit;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 2px;
        padding: 6px 10px;
        min-width: 92px;
        min-height: 44px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(24, 34, 52, 0.95);
        color: #f1f5f9;
        cursor: pointer;
        text-align: left;
        flex-shrink: 0;
        touch-action: manipulation;
        transition: transform 0.08s, border-color 0.12s, background 0.12s;
      }
      .jt-act-btn:hover:not(:disabled) { border-color: #38bdf8; background: rgba(34, 52, 78, 0.98); }
      .jt-act-btn:active:not(:disabled) { transform: scale(0.96); }
      .jt-act-btn.active {
        border-color: #fde047;
        background: rgba(146, 64, 14, 0.82);
        box-shadow: 0 0 12px rgba(250, 204, 21, 0.38);
      }
      .jt-act-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .jt-act-name { font-size: 13.5px; font-weight: 800; white-space: nowrap; }
      .jt-act-meta { font-size: 12px; color: #a8c0d8; white-space: nowrap; }
      .jt-kbd { opacity: 0.72; font-size: 10px; margin-right: 2px; }

      .jt-stance-btn {
        appearance: none;
        font-family: inherit;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 2px;
        padding: 6px 9px;
        min-width: 82px;
        min-height: 44px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: rgba(20, 29, 45, 0.95);
        color: #e2e8f0;
        cursor: pointer;
        text-align: left;
        flex-shrink: 0;
        touch-action: manipulation;
        transition: transform 0.08s, border-color 0.12s, background 0.12s;
      }
      .jt-stance-btn:hover:not(:disabled) { border-color: #fbbf24; background: rgba(36, 48, 72, 0.98); }
      .jt-stance-btn:active:not(:disabled) { transform: scale(0.95); }
      .jt-stance-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .jt-stance-btn.end-turn {
        border-color: rgba(251, 191, 36, 0.55);
        background: rgba(56, 40, 18, 0.92);
        color: #fef3c7;
      }

      /* ===== DESKTOP TOOLTIP ===== */
      .jt-tooltip {
        position: fixed;
        z-index: 48;
        pointer-events: none;
        display: none;
        min-width: 215px;
        max-width: 280px;
        padding: 9px 11px;
        border-radius: 11px;
        background: rgba(9, 13, 22, 0.96);
        border: 1.5px solid #fbbf24;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.72);
        font-size: 11.5px;
        line-height: 1.4;
      }
      .jt-tooltip.open { display: block; }

      /* ===== MODALS ===== */
      .jt-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 55;
        display: none;
        align-items: center;
        justify-content: center;
        padding: var(--settings-safe-top, 66px) max(12px, env(safe-area-inset-right, 12px)) max(12px, env(safe-area-inset-bottom, 12px)) max(12px, env(safe-area-inset-left, 12px));
        background: rgba(5, 8, 14, 0.78);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        pointer-events: auto;
      }
      .jt-modal-backdrop.open { display: flex; }
      .jt-modal-card {
        width: min(900px, 96vw);
        max-height: 100%;
        overflow-y: auto;
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
        border-radius: 18px;
        padding: 0 22px 22px;
        background: rgba(14, 20, 32, 0.98);
        border: 2px solid #f59e0b;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.8);
      }
      .jt-modal-header {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 16px 0 12px;
        background: rgba(14, 20, 32, 0.98);
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
      }
      .jt-modal-close-btn {
        min-width: 44px;
        min-height: 44px;
        padding: 7px 14px;
        font-size: 15px;
        flex-shrink: 0;
      }
      .jt-grid-cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
        gap: 13px;
        margin-top: 12px;
      }
      .jt-card-item {
        padding: 14px;
        border-radius: 13px;
        background: rgba(24, 34, 52, 0.9);
        border: 1px solid rgba(148, 163, 184, 0.25);
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 14.5px;
      }
      .jt-hero-upgrades {
        margin-top: 10px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
        gap: 6px;
      }

      /* ===== COARSE POINTER / TOUCH IMPROVEMENTS ===== */
      @media (pointer: coarse) {
        .jt-kbd { display: none; }
        .jt-tooltip { display: none !important; }
      }

      /* ===== MOBILE RESPONSIVE LAYOUT (<= 820px) ===== */
      @media (max-width: 820px) {
        .jt-kbd { display: none; }
        .jt-desktop-only { display: none !important; }
        .jt-tooltip { display: none !important; }

        .jt-top-stack {
          left: max(62px, calc(env(safe-area-inset-left, 0px) + 60px));
          right: max(8px, env(safe-area-inset-right, 8px));
          transform: none;
          width: auto;
          align-items: stretch;
          gap: 4px;
        }
        .jt-top-bar {
          flex-wrap: nowrap;
          justify-content: space-between;
          gap: 4px;
          padding: 4px 6px;
          border-radius: 12px;
          overflow: hidden;
        }
        .jt-top-stats {
          flex-wrap: nowrap;
          gap: 3px;
          flex: 1;
          min-width: 0;
          overflow-x: auto;
          justify-content: flex-start;
          scrollbar-width: none;
        }
        .jt-top-stats::-webkit-scrollbar { display: none; }
        .jt-top-actions {
          flex-wrap: nowrap;
          gap: 4px;
          flex-shrink: 0;
        }
        .jt-pill {
          padding: 2px 5px;
          font-size: 10px;
          gap: 3px;
        }
        .jt-pill.jt-region-pill {
          display: none;
        }
        .jt-top-bar .jt-btn {
          min-width: 34px;
          min-height: 34px;
          padding: 4px 6px;
          font-size: 14px;
        }
        .jt-top-bar .jt-btn-label {
          display: none;
        }

        .jt-init-strip {
          padding: 3px 6px;
          border-radius: 9px;
          gap: 4px;
        }
        .jt-init-chip {
          min-height: 30px;
          padding: 4px 8px;
          font-size: 11.5px;
        }

        .jt-mobile-ticker.has-msg {
          display: block;
          align-self: flex-start;
        }

        .jt-side-controls {
          display: flex;
        }

        /* Collapsible Minimap Popover on Mobile */
        .jt-minimap-box {
          display: none;
          top: 50%;
          right: calc(max(8px, env(safe-area-inset-right, 8px)) + 50px);
          transform: translateY(-54%);
          padding: 8px;
        }
        .jt-minimap-box.mobile-open {
          display: flex;
        }
        .jt-minimap-close {
          display: inline-flex;
        }
        #jt-minimap-canvas {
          width: 148px;
          height: 148px;
        }

        /* Collapsible Log Popover on Mobile */
        .jt-log-box {
          display: none;
          top: auto;
          left: max(8px, env(safe-area-inset-left, 8px));
          right: calc(max(8px, env(safe-area-inset-right, 8px)) + 52px);
          bottom: calc(max(8px, env(safe-area-inset-bottom, 8px)) + 168px);
          width: auto;
          max-height: 150px;
          padding: 8px 10px;
          pointer-events: auto;
          font-size: 11.5px;
        }
        .jt-log-box.mobile-open {
          display: block;
        }

        /* Bottom Command Dock on Mobile */
        .jt-bottom-bar {
          bottom: max(6px, env(safe-area-inset-bottom, 6px));
          left: max(6px, env(safe-area-inset-left, 6px));
          right: max(6px, env(safe-area-inset-right, 6px));
          transform: none;
          width: auto;
          flex-direction: column;
          align-items: stretch;
          gap: 6px;
          padding: 7px 8px;
          border-radius: 14px;
        }
        .jt-unit-card {
          min-width: 0;
          width: 100%;
          gap: 8px;
        }
        .jt-unit-portrait {
          width: 40px;
          height: 40px;
          border-radius: 8px;
        }
        .jt-unit-meta {
          flex: 1;
          gap: 1px;
        }
        .jt-unit-row-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .jt-unit-name {
          font-size: 12.5px;
        }
        .jt-unit-sub {
          font-size: 10.5px;
        }
        .jt-unit-ap {
          font-size: 10.5px;
        }

        .jt-actions-wrap {
          flex-direction: column;
          align-items: stretch;
          gap: 6px;
          width: 100%;
        }
        .jt-actions-primary {
          flex-wrap: nowrap;
          overflow-x: auto;
          overflow-y: hidden;
          touch-action: pan-x;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          gap: 6px;
          padding-bottom: 1px;
        }
        .jt-actions-primary::-webkit-scrollbar { display: none; }
        .jt-act-btn {
          min-height: 48px;
          min-width: 106px;
          padding: 7px 10px;
          border-radius: 11px;
        }
        .jt-act-name { font-size: 12px; }
        .jt-act-meta { font-size: 10px; }

        .jt-actions-stances {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 5px;
          width: 100%;
        }
        .jt-stance-btn {
          min-width: 0;
          min-height: 38px;
          padding: 5px 4px;
          align-items: center;
          text-align: center;
          border-radius: 9px;
        }
        .jt-stance-btn .jt-act-name {
          font-size: 11px;
        }
        .jt-stance-btn .jt-act-meta {
          display: none;
        }

        .jt-confirm-bar {
          bottom: calc(max(6px, env(safe-area-inset-bottom, 6px)) + 162px);
          width: calc(100vw - 14px);
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
          padding: 10px 11px;
        }
        .jt-confirm-btns {
          width: 100%;
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
        }

        /* Modals on Mobile (clear fixed #settings-btn at top-left) */
        .jt-modal-backdrop {
          align-items: flex-start;
          padding-top: max(62px, calc(env(safe-area-inset-top, 0px) + 58px));
        }
        .jt-modal-card {
          width: 100%;
          max-height: calc(100dvh - 76px);
          padding: 0 12px 14px;
          border-radius: 14px;
        }
        .jt-modal-card h2 {
          font-size: 16px;
        }
        .jt-grid-cards {
          grid-template-columns: 1fr;
          gap: 8px;
        }
        .jt-hero-upgrades {
          grid-template-columns: repeat(2, 1fr);
        }
        .jt-modal-card .jt-btn {
          min-height: 44px;
          font-size: 12.5px;
        }
      }

      /* Landscape short-height mobile phones */
      @media (max-height: 500px) and (max-width: 960px) {
        .jt-top-stack {
          gap: 3px;
        }
        .jt-mobile-ticker {
          display: none !important;
        }
        .jt-bottom-bar {
          padding: 5px 8px;
          gap: 4px;
        }
        .jt-unit-portrait {
          width: 34px;
          height: 34px;
        }
        .jt-act-btn {
          min-height: 40px;
          padding: 4px 8px;
        }
        .jt-stance-btn {
          min-height: 32px;
        }
        .jt-confirm-bar {
          bottom: calc(max(6px, env(safe-area-inset-bottom, 6px)) + 132px);
          flex-direction: row;
          align-items: center;
        }
        .jt-confirm-btns {
          width: auto;
          display: flex;
        }
      }
      @media (max-height: 540px) and (min-width: 480px) {
        .jt-modal-backdrop {
          padding: max(8px, env(safe-area-inset-top, 8px)) max(12px, env(safe-area-inset-right, 12px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
          align-items: center;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createUI(actions) {
    let root = null;
    let topStack = null;
    let topBar = null;
    let initStrip = null;
    let mobileTicker = null;
    let sideControls = null;
    let minimapBox = null;
    let minimapCanvas = null;
    let logBox = null;
    let confirmBar = null;
    let bottomBar = null;
    let tooltipEl = null;
    let modalEl = null;

    let lastTopKey = "";
    let lastInitKey = "";
    let lastLogKey = "";
    let lastBottomKey = "";
    let lastConfirmKey = "";
    let lastModalKey = "";
    let lastPortraitUid = "";

    let mobileMinimapOpen = false;
    let mobileLogOpen = false;
    let minimapDragging = false;
    let minimapPointerId = null;
    let latestState = null;
    let latestEnv = null;

    function scrollFromMinimapEvent(clientX, clientY, state, env) {
      if (!minimapCanvas || !state) return;
      const rect = minimapCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const gx = nx * M.MAP_SIZE;
      const gy = ny * M.MAP_SIZE;
      R.focusTile(state, gx - 0.5, gy - 0.5, true);
      void env;
    }

    function updateSideControlStates() {
      if (!sideControls) return;
      const mmBtn = sideControls.querySelector('[data-act="toggle_minimap"]');
      const logBtn = sideControls.querySelector('[data-act="toggle_log"]');
      if (mmBtn) mmBtn.classList.toggle("active", mobileMinimapOpen);
      if (logBtn) logBtn.classList.toggle("active", mobileLogOpen);
      if (minimapBox) minimapBox.classList.toggle("mobile-open", mobileMinimapOpen);
      if (logBox) logBox.classList.toggle("mobile-open", mobileLogOpen);
    }

    function ensureDom(getState, getEnv) {
      injectStyles();
      if (root) return;
      root = document.createElement("div");
      root.id = "jt-root";

      // Top Stack (TopBar + InitStrip + Mobile Combat Ticker)
      topStack = document.createElement("div");
      topStack.className = "jt-top-stack";

      topBar = document.createElement("div");
      topBar.className = "jt-top-bar";
      topStack.appendChild(topBar);

      initStrip = document.createElement("div");
      initStrip.className = "jt-init-strip";
      topStack.appendChild(initStrip);

      mobileTicker = document.createElement("div");
      mobileTicker.className = "jt-mobile-ticker";
      topStack.appendChild(mobileTicker);

      root.appendChild(topStack);

      // Mobile Side Floating Controls
      sideControls = document.createElement("div");
      sideControls.className = "jt-side-controls";
      sideControls.innerHTML = `
        <button class="jt-fab" data-act="center" aria-label="Centrer" title="Centrer sur l'escadron actif">🎯</button>
        <button class="jt-fab" data-act="zoom_in" aria-label="Zoomer" title="Zoomer">＋</button>
        <button class="jt-fab" data-act="zoom_out" aria-label="Dézoomer" title="Dézoomer">－</button>
        <button class="jt-fab" data-act="toggle_minimap" aria-label="Mini-carte" title="Afficher/masquer la carte">🗺️</button>
        <button class="jt-fab" data-act="toggle_log" aria-label="Journal" title="Journal de combat">📜</button>
      `;
      sideControls.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-act]");
        if (!btn) return;
        e.stopPropagation();
        const a = btn.dataset.act;
        if (a === "center") actions.centerActive();
        else if (a === "zoom_in") actions.zoomBy(0.18);
        else if (a === "zoom_out") actions.zoomBy(-0.18);
        else if (a === "toggle_minimap") {
          mobileMinimapOpen = !mobileMinimapOpen;
          if (mobileMinimapOpen) {
            mobileLogOpen = false;
            const st = getState();
            const ev = getEnv();
            if (st && minimapCanvas) {
              R.drawMinimap(minimapCanvas, st, (ev && ev.viewW) || window.innerWidth, (ev && ev.viewH) || window.innerHeight);
            }
          }
          updateSideControlStates();
        } else if (a === "toggle_log") {
          mobileLogOpen = !mobileLogOpen;
          if (mobileLogOpen) mobileMinimapOpen = false;
          updateSideControlStates();
        }
      });
      root.appendChild(sideControls);

      // Minimap (Pointer Events for both mouse & touch)
      minimapBox = document.createElement("div");
      minimapBox.className = "jt-minimap-box";
      minimapBox.innerHTML = `
        <div class="jt-minimap-header">
          <div class="jt-minimap-title">CARTE 20×20</div>
          <button class="jt-minimap-close" type="button" aria-label="Fermer la carte">✖</button>
        </div>
      `;
      const mmCloseBtn = minimapBox.querySelector(".jt-minimap-close");
      if (mmCloseBtn) {
        mmCloseBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          mobileMinimapOpen = false;
          updateSideControlStates();
        });
      }
      minimapCanvas = document.createElement("canvas");
      minimapCanvas.id = "jt-minimap-canvas";
      minimapCanvas.width = 148;
      minimapCanvas.height = 148;

      minimapCanvas.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        e.preventDefault();
        minimapDragging = true;
        minimapPointerId = e.pointerId;
        if (minimapCanvas.setPointerCapture) {
          try { minimapCanvas.setPointerCapture(e.pointerId); } catch (_err) {}
        }
        scrollFromMinimapEvent(e.clientX, e.clientY, getState(), getEnv());
      });
      minimapCanvas.addEventListener("pointermove", (e) => {
        if (!minimapDragging || (minimapPointerId !== null && e.pointerId !== minimapPointerId)) return;
        e.stopPropagation();
        e.preventDefault();
        scrollFromMinimapEvent(e.clientX, e.clientY, getState(), getEnv());
      });
      const endMinimapDrag = (e) => {
        if (minimapPointerId !== null && e.pointerId !== minimapPointerId) return;
        minimapDragging = false;
        minimapPointerId = null;
      };
      minimapCanvas.addEventListener("pointerup", endMinimapDrag);
      minimapCanvas.addEventListener("pointercancel", endMinimapDrag);
      minimapBox.appendChild(minimapCanvas);
      root.appendChild(minimapBox);

      // Combat Log
      logBox = document.createElement("div");
      logBox.className = "jt-log-box";
      root.appendChild(logBox);

      // Mobile Tactical Preview & Confirm Bar
      confirmBar = document.createElement("div");
      confirmBar.className = "jt-confirm-bar";
      root.appendChild(confirmBar);

      // Bottom Command Dock
      bottomBar = document.createElement("div");
      bottomBar.className = "jt-bottom-bar";
      root.appendChild(bottomBar);

      // Desktop Hover Tooltip
      tooltipEl = document.createElement("div");
      tooltipEl.className = "jt-tooltip";
      root.appendChild(tooltipEl);

      // Modal Backdrop
      modalEl = document.createElement("div");
      modalEl.className = "jt-modal-backdrop";
      modalEl.addEventListener("click", (e) => {
        if (e.target === modalEl) actions.closeModal();
      });
      root.appendChild(modalEl);

      document.body.appendChild(root);
    }

    function renderTopBar(state) {
      const reg = (state.map && state.map.region) || D.REGIONS[0];
      const key = `${reg.id}|${state.battleIndex}|${state.round}|${state.gold}|${state.crystals}|${state.hero.mana}|${state.hero.maxMana}|${state.heroSpellUsedThisRound}`;
      if (key === lastTopKey) return;
      lastTopKey = key;

      topBar.innerHTML = `
        <div class="jt-top-stats">
          <span class="jt-pill jt-region-pill">${reg.icon} ${esc(reg.name)}</span>
          <span class="jt-pill">⚔️ B${state.battleIndex + 1} • R${state.round}</span>
          <span class="jt-pill">🪙 ${state.gold}</span>
          <span class="jt-pill">💎 ${state.crystals}</span>
          <span class="jt-pill">💧 ${state.hero.mana}/${state.hero.maxMana}</span>
        </div>
        <div class="jt-top-actions">
          <button class="jt-btn primary" data-act="grimoire" title="Grimoire du Héros">📖<span class="jt-btn-label"> Grimoire <span class="jt-kbd">[G]</span></span></button>
          <button class="jt-btn" data-act="citadel" title="Citadelle & Armée">🏰<span class="jt-btn-label"> Citadelle</span></button>
          <button class="jt-btn jt-desktop-only" data-act="center" title="Centrer sur l'escadron actif">🎯</button>
          <button class="jt-btn jt-desktop-only" data-act="zoom_out" title="Dézoomer">−</button>
          <button class="jt-btn jt-desktop-only" data-act="zoom_in" title="Zoomer">+</button>
          <button class="jt-btn danger jt-desktop-only" data-act="confirm_reset" title="Nouvelle campagne">🔄</button>
          <button class="jt-btn" data-act="ship" title="Vaisseau">🛸</button>
        </div>
      `;
      topBar.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const a = btn.dataset.act;
          if (a === "grimoire") actions.openModal("grimoire");
          else if (a === "citadel") actions.openModal("citadel");
          else if (a === "center") actions.centerActive();
          else if (a === "zoom_in") actions.zoomBy(0.16);
          else if (a === "zoom_out") actions.zoomBy(-0.16);
          else if (a === "confirm_reset") actions.openModal("confirm_reset");
          else if (a === "ship") actions.openShip();
        });
      });
    }

    function renderInitStrip(state) {
      const order = [];
      const active = C.getActiveUnit(state);
      if (active) order.push(active);
      for (const uid of state.turnQueue) {
        const u = state.units.find((x) => x.uid === uid && x.alive);
        if (u) order.push(u);
      }
      for (const uid of state.waitQueue) {
        const u = state.units.find((x) => x.uid === uid && x.alive);
        if (u) order.push(u);
      }

      const slice = order.slice(0, 12);
      const key = slice.map((u, idx) => `${u.uid}:${u.count}:${idx === 0 ? 1 : 0}`).join("|");
      if (key === lastInitKey) return;
      lastInitKey = key;

      const prevScroll = initStrip.scrollLeft;
      initStrip.innerHTML = slice
        .map((u, idx) => {
          const cls = `jt-init-chip ${u.faction} ${idx === 0 ? "current" : ""}`;
          return `<div class="${cls}" data-uid="${esc(u.uid)}" title="${esc(u.name)} (Init ${u.initiative})">${u.icon} ×${u.count}</div>`;
        })
        .join("");
      initStrip.scrollLeft = prevScroll;

      initStrip.querySelectorAll(".jt-init-chip").forEach((chip) => {
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          actions.focusUnit(chip.dataset.uid);
        });
      });
    }

    function renderLog(state) {
      const entries = state.combatLog.slice(0, 8);
      const key = entries.map((e) => e.text).join("|");
      if (key === lastLogKey) return;
      lastLogKey = key;

      logBox.innerHTML = entries
        .map((entry) => `<div style="color:${esc(entry.color)};margin-bottom:3px;">${esc(entry.text)}</div>`)
        .join("");

      if (mobileTicker) {
        const latest = entries[0];
        if (latest && latest.text) {
          mobileTicker.textContent = latest.text;
          mobileTicker.style.color = latest.color || "#e2e8f0";
          mobileTicker.classList.add("has-msg");
        } else {
          mobileTicker.textContent = "";
          mobileTicker.classList.remove("has-msg");
        }
      }
    }

    function renderBottomBar(state) {
      const active = C.getActiveUnit(state);
      const isPlayer = Boolean(active && active.faction === "ally" && state.phase === "player_input");
      const cov = active ? M.computeTileCover(state.map, active.gx, active.gy) : { n: 0, s: 0, e: 0, w: 0 };
      const maxCov = Math.max(cov.n, cov.s, cov.e, cov.w);

      const cds = active
        ? (active.abilities || []).map((ab) => `${ab.id}:${active.cooldowns[ab.id] || 0}`).join(",")
        : "";
      const key = active
        ? `${active.uid}|${active.count}|${active.topHp}|${active.ap}|${active.waited}|${maxCov}|${state.phase}|${state.selectedActionId}|${cds}`
        : `none|${state.phase}`;

      if (key === lastBottomKey) return;
      lastBottomKey = key;

      const prevPrimary = bottomBar.querySelector(".jt-actions-primary");
      const prevScroll = prevPrimary ? prevPrimary.scrollLeft : 0;

      if (!active) {
        bottomBar.innerHTML = `<div style="font-size:12px;color:#94a3b8;padding:6px 4px;text-align:center;">Fin de phase…</div>`;
        return;
      }

      const tInfo = D.TYPES[active.type] || D.TYPES.feu;
      const apDots = "◆ ".repeat(active.ap) + "◇ ".repeat(Math.max(0, active.maxAp - active.ap));
      const covLabel = maxCov >= 2 ? "🛡️ Total" : (maxCov === 1 ? "🛡️ Demi" : "⚠️ Découvert");
      const basicAct = C.getBasicAttackAction(active);

      const abButtons = [basicAct, ...(active.abilities || [])].map((ab, idx) => {
        const keyHint = idx === 0 ? "A" : String(idx);
        const cd = active.cooldowns[ab.id] || 0;
        const disabled = !isPlayer || cd > 0 || active.ap < ab.apCost;
        const isSel = state.selectedActionId === ab.id;
        const abType = D.TYPES[ab.type] || tInfo;
        const meta = cd > 0
          ? `Recharge ${cd}t`
          : `${abType.icon} ${ab.apCost} PA • P.${ab.range || "Soi"}`;
        return `
          <button class="jt-act-btn ${isSel ? "active" : ""}" data-act="select_action" data-id="${esc(ab.id)}" ${disabled ? "disabled" : ""} title="${esc(ab.desc)}">
            <span class="jt-act-name"><span class="jt-kbd">[${keyHint}]</span>${ab.icon} ${esc(ab.name)}</span>
            <span class="jt-act-meta">${esc(meta)}</span>
          </button>
        `;
      }).join("");

      const actionsSection = isPlayer
        ? `
          <div class="jt-actions-wrap">
            <div class="jt-actions-primary">
              <button class="jt-act-btn ${state.selectedActionId === "move" ? "active" : ""}" data-act="select_action" data-id="move">
                <span class="jt-act-name">🥾 Déplacer</span>
                <span class="jt-act-meta">Bleu 1 PA / Jaune 2</span>
              </button>
              ${abButtons}
            </div>
            <div class="jt-actions-stances">
              <button class="jt-stance-btn" data-act="overwatch" ${active.ap < 1 ? "disabled" : ""} title="Tire en réaction si un ennemi bouge à portée">
                <span class="jt-act-name"><span class="jt-kbd">[O]</span>👁️ Vigilance</span>
                <span class="jt-act-meta">1+ PA</span>
              </button>
              <button class="jt-stance-btn" data-act="wait" ${active.waited ? "disabled" : ""} title="Reporte l'action à la fin du round">
                <span class="jt-act-name"><span class="jt-kbd">[W]</span>⏳ Attendre</span>
                <span class="jt-act-meta">Fin round</span>
              </button>
              <button class="jt-stance-btn" data-act="defend" title="+6 Défense et +12 Bouclier">
                <span class="jt-act-name"><span class="jt-kbd">[D]</span>🛡️ Défendre</span>
                <span class="jt-act-meta">Fin tour</span>
              </button>
              <button class="jt-stance-btn end-turn" data-act="end_turn">
                <span class="jt-act-name"><span class="jt-kbd">[E]</span>⏭️ Fin</span>
                <span class="jt-act-meta">Suivant</span>
              </button>
            </div>
          </div>
        `
        : `
          <div style="flex:1;text-align:center;font-size:12.5px;font-weight:800;color:#fca5a5;padding:6px 4px;">
            ⏳ Tour de l'escadron adverse…
          </div>
        `;

      bottomBar.innerHTML = `
        <div class="jt-unit-card">
          <canvas class="jt-unit-portrait" id="jt-active-portrait" width="54" height="54"></canvas>
          <div class="jt-unit-meta">
            <div class="jt-unit-row-top">
              <div class="jt-unit-name" style="color:${active.faction === "ally" ? "#7dd3fc" : "#fca5a5"};">
                ${esc(active.name)} <span style="color:#fbbf24;">×${active.count}</span>
              </div>
              <div class="jt-unit-ap">${apDots.trim()}</div>
            </div>
            <div class="jt-unit-sub">
              ${tInfo.icon} ${esc(active.role)} • PV ${active.topHp}/${active.unitHp} • ${covLabel}
            </div>
          </div>
        </div>
        ${actionsSection}
      `;

      const nextPrimary = bottomBar.querySelector(".jt-actions-primary");
      if (nextPrimary && prevScroll) nextPrimary.scrollLeft = prevScroll;

      const pCanvas = document.getElementById("jt-active-portrait");
      const dinoMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
      if (pCanvas && dinoMod && typeof dinoMod.drawDinoPortrait === "function") {
        dinoMod.drawDinoPortrait(pCanvas, active.speciesId, performance.now() / 1000);
        lastPortraitUid = active.uid;
      }

      bottomBar.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const a = btn.dataset.act;
          if (a === "select_action") actions.selectAction(btn.dataset.id);
          else if (a === "overwatch") actions.triggerOverwatch();
          else if (a === "wait") actions.triggerWait();
          else if (a === "defend") actions.triggerDefend();
          else if (a === "end_turn") actions.triggerEndTurn();
        });
      });
    }

    function buildPreviewHtml(state, p) {
      const tile = state.pendingTarget || state.hoverTile;
      const targetName = p.targetUnit
        ? `${p.targetUnit.icon} ${p.targetUnit.name} (×${p.targetUnit.count})`
        : (tile ? `Case (${tile.gx + 1},${tile.gy + 1})` : "Cible");

      if (!p.valid) {
        return `
          <div style="font-weight:900;color:#fbbf24;">${esc(p.action.name)}</div>
          <div style="color:#f87171;margin-top:2px;">⛔ ${esc(p.reason)}</div>
        `;
      }
      if (p.minDmg > 0) {
        const covTxt = p.flanked
          ? `<span style="color:#fde047;">🎯 FLANQUÉ (+35% CRIT)</span>`
          : (p.coverLevel === 2 ? `<span style="color:#38bdf8;">🛡️ Couvert Total (-35%)</span>` : (p.coverLevel === 1 ? `<span style="color:#93c5fd;">🛡️ Demi-couvert (-18%)</span>` : "Découvert"));
        const multTxt = p.typeMult > 1.1
          ? `<span style="color:#4ade80;">Super efficace ×${p.typeMult}</span>`
          : (p.typeMult < 0.9 ? `<span style="color:#f87171;">Résistant ×${p.typeMult}</span>` : "Neutre ×1.0");
        const killsTxt = p.estKillsMax > 0 ? `${p.estKillsMin}–${p.estKillsMax} KO` : "0 KO";
        return `
          <div style="font-weight:900;color:#fbbf24;">${esc(p.action.name)} → ${esc(targetName)}</div>
          <div style="margin-top:2px;">🎯 <b>${p.hitChance}%</b> • 💥 Crit <b>${p.critChance}%</b> • ⚔️ <b>${p.minDmg}–${p.maxDmg}</b> (${esc(killsTxt)})</div>
          <div>${covTxt} • ${multTxt} ${p.willRetaliate ? `• <span style="color:#fb923c;">⚠️ Riposte</span>` : `• <span style="color:#4ade80;">✓ Sûr</span>`}</div>
        `;
      }
      return `
        <div style="font-weight:900;color:#4ade80;">${esc(p.action.name)} → ${esc(targetName)}</div>
        <div style="color:#cbd5e1;margin-top:2px;">${esc(p.action.desc || "")}</div>
      `;
    }

    function renderConfirmBar(state) {
      const p = state.preview;
      const show = Boolean(
        state.pendingTarget &&
        p &&
        p.action &&
        !state.modalOpen &&
        state.phase === "player_input"
      );

      const key = show
        ? `${state.pendingTarget.gx},${state.pendingTarget.gy},${state.pendingTarget.actionId}|${p.valid}|${p.hitChance}|${p.minDmg}|${p.maxDmg}|${p.reason || ""}`
        : "closed";

      if (key === lastConfirmKey) return;
      lastConfirmKey = key;

      if (!show) {
        confirmBar.classList.remove("open");
        return;
      }

      confirmBar.innerHTML = `
        <div class="jt-confirm-info">${buildPreviewHtml(state, p)}</div>
        <div class="jt-confirm-btns">
          <button class="jt-btn confirm" data-act="confirm_target" ${!p.valid ? "disabled" : ""}>✓ Confirmer</button>
          <button class="jt-btn" data-act="cancel_target" aria-label="Annuler">✖</button>
        </div>
      `;
      confirmBar.classList.add("open");

      confirmBar.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (btn.dataset.act === "confirm_target") actions.confirmPendingTarget();
          else if (btn.dataset.act === "cancel_target") actions.cancelPendingTarget();
        });
      });
    }

    function renderTooltip(state, pointerClient) {
      if (
        isMobileLayout() ||
        state.pendingTarget ||
        !state.preview ||
        !state.hoverTile ||
        state.modalOpen ||
        state.phase !== "player_input"
      ) {
        tooltipEl.classList.remove("open");
        return;
      }
      const p = state.preview;
      if (!p.action || (!p.valid && !p.reason)) {
        tooltipEl.classList.remove("open");
        return;
      }

      tooltipEl.innerHTML = buildPreviewHtml(state, p);

      const x = Math.min(window.innerWidth - 290, (pointerClient ? pointerClient.x : window.innerWidth * 0.5) + 18);
      const y = Math.max(64, Math.min(window.innerHeight - 250, (pointerClient ? pointerClient.y : window.innerHeight * 0.5) - 24));
      tooltipEl.style.left = `${x}px`;
      tooltipEl.style.top = `${y}px`;
      tooltipEl.classList.add("open");
    }

    function renderModal(state) {
      if (!state.modalOpen) {
        modalEl.classList.remove("open");
        lastModalKey = "";
        return;
      }

      const modalKey = `${state.modalOpen}|${state.gold}|${state.crystals}|${state.hero.mana}|${state.roster.map((r) => `${r.speciesId}:${r.count}`).join(",")}|${state.hero.level}|${state.hero.attackBonus}|${state.hero.defenseBonus}|${state.hero.spellPower}|${state.heroSpellUsedThisRound}`;
      if (modalKey === lastModalKey && modalEl.classList.contains("open")) return;
      lastModalKey = modalKey;
      modalEl.classList.add("open");

      if (state.modalOpen === "grimoire") {
        modalEl.innerHTML = `
          <div class="jt-modal-card">
            <div class="jt-modal-header">
              <div>
                <h2 style="margin:0;color:#38bdf8;">📖 Grimoire (${esc(state.hero.name)} N.${state.hero.level})</h2>
                <div style="font-size:12px;color:#cbd5e1;margin-top:3px;">
                  💧 ${state.hero.mana}/${state.hero.maxMana} • 🔮 +${state.hero.spellPower * 14}% • 🍀 Moral ${state.hero.morale}
                  ${state.heroSpellUsedThisRound ? `<span style="color:#f87171;"> (Déjà lancé ce round)</span>` : ""}
                </div>
              </div>
              <button class="jt-btn jt-modal-close-btn" data-act="close_modal" aria-label="Fermer">✖</button>
            </div>
            <div class="jt-grid-cards">
              ${D.HERO_SPELLS.map((sp) => {
                const disabled = state.heroSpellUsedThisRound || state.hero.mana < sp.manaCost || state.phase !== "player_input";
                return `
                  <div class="jt-card-item">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="color:${sp.color};">${sp.icon} ${esc(sp.name)}</strong>
                      <span class="jt-pill">💧 ${sp.manaCost}</span>
                    </div>
                    <div style="font-size:11.5px;color:#cbd5e1;flex:1;">${esc(sp.desc)}</div>
                    <button class="jt-btn primary" data-act="cast_spell" data-id="${esc(sp.id)}" ${disabled ? "disabled" : ""}>🎯 Viser sur la carte</button>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      } else if (state.modalOpen === "citadel") {
        const rosterHtml = state.roster.map((r) => {
          const sp = D.TACTICAL_SPECS[r.speciesId];
          return `
            <div class="jt-card-item">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong>${sp.icon} ${esc(sp.name)} <span style="color:#fbbf24;">×${r.count}</span></strong>
                ${state.roster.length > 1 ? `<button class="jt-btn danger" data-act="dismiss" data-uid="${esc(r.uid)}">Retirer</button>` : ""}
              </div>
              <div style="font-size:11px;color:#94a3b8;">${esc(sp.role)} • Mouv ${sp.moveRange} • Init ${sp.initiative}</div>
              <div style="font-size:10.5px;color:#cbd5e1;">${sp.abilities.map((a) => `• ${a.name}`).join("<br>")}</div>
            </div>
          `;
        }).join("");

        const recruitHtml = D.TACTICAL_LIST.map((sp) => {
          const inArmy = state.roster.find((r) => r.speciesId === sp.id);
          const canBuy = state.gold >= sp.goldCost && state.crystals >= sp.crystalCost && (inArmy || state.roster.length < 6);
          const tInfo = D.TYPES[sp.type] || D.TYPES.feu;
          return `
            <div class="jt-card-item">
              <div style="display:flex;gap:8px;align-items:center;">
                <canvas class="jt-citadel-portrait" data-species="${esc(sp.id)}" width="48" height="48" style="border-radius:8px;background:#0f172a;border:1px solid ${tInfo.color};"></canvas>
                <div>
                  <div style="font-weight:900;font-size:12.5px;">${tInfo.icon} ${esc(sp.name)} ${sp.flying ? "🪽" : ""}</div>
                  <div style="font-size:10.5px;color:#94a3b8;">T${sp.tier} • ${esc(sp.role)} • PV ${sp.unitHp} • ATK ${sp.unitAtk} • DEF ${sp.unitDef}</div>
                </div>
              </div>
              <div style="font-size:10.5px;color:#cbd5e1;flex:1;">
                ${sp.abilities.map((a) => `<div><b>${a.icon} ${esc(a.name)}</b> : ${esc(a.desc)}</div>`).join("")}
              </div>
              <button class="jt-btn ${inArmy ? "primary" : ""}" data-act="recruit" data-id="${esc(sp.id)}" ${!canBuy ? "disabled" : ""}>
                ${inArmy ? `+1 Renfort (×${inArmy.count})` : `Recruter ×${sp.baseStack}`} — 🪙${sp.goldCost}${sp.crystalCost ? ` 💎${sp.crystalCost}` : ""}
              </button>
            </div>
          `;
        }).join("");

        modalEl.innerHTML = `
          <div class="jt-modal-card">
            <div class="jt-modal-header">
              <div>
                <h2 style="margin:0;color:#fbbf24;">🏰 Citadelle Jurassique</h2>
                <div style="font-size:12px;color:#cbd5e1;">🪙 ${state.gold} Or • 💎 ${state.crystals} Cristaux • Armée ${state.roster.length}/6</div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">
                <button class="jt-btn primary" data-act="next_battle">⚔️ Bataille</button>
                <button class="jt-btn jt-modal-close-btn" data-act="close_modal" aria-label="Fermer">✖</button>
              </div>
            </div>
            <div class="jt-hero-upgrades">
              <button class="jt-btn" data-act="up_hero" data-stat="attack" ${state.gold < 90 ? "disabled" : ""}>⚔️ +1 ATK (${state.hero.attackBonus}) • 90🪙</button>
              <button class="jt-btn" data-act="up_hero" data-stat="defense" ${state.gold < 90 ? "disabled" : ""}>🛡️ +1 DEF (${state.hero.defenseBonus}) • 90🪙</button>
              <button class="jt-btn" data-act="up_hero" data-stat="spell" ${state.gold < 90 ? "disabled" : ""}>🔮 +1 Sorts (${state.hero.spellPower}) • 90🪙</button>
              <button class="jt-btn" data-act="up_hero" data-stat="knowledge" ${state.gold < 90 ? "disabled" : ""}>💧 +6 Mana (${state.hero.maxMana}) • 90🪙</button>
              <button class="jt-btn" data-act="up_hero" data-stat="morale" ${state.gold < 90 ? "disabled" : ""}>🍀 +1 Moral • 90🪙</button>
              <button class="jt-btn danger" data-act="open_confirm_reset">🔄 Réinitialiser</button>
            </div>
            <h3 style="margin:14px 0 4px;color:#7dd3fc;">Escadrons actifs</h3>
            <div class="jt-grid-cards">${rosterHtml}</div>
            <h3 style="margin:14px 0 4px;color:#4ade80;">Recrutement des 20 Dinosaures</h3>
            <div class="jt-grid-cards">${recruitHtml}</div>
          </div>
        `;

        const dinoMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
        if (dinoMod && typeof dinoMod.drawDinoPortrait === "function") {
          modalEl.querySelectorAll(".jt-citadel-portrait").forEach((cv) => {
            dinoMod.drawDinoPortrait(cv, cv.dataset.species, 0);
          });
        }
      } else if (state.modalOpen === "confirm_reset") {
        modalEl.innerHTML = `
          <div class="jt-modal-card" style="text-align:center;max-width:440px;border-color:#ef4444;padding-top:18px;">
            <div style="font-size:40px;">🔄</div>
            <h2 style="margin:6px 0;color:#fca5a5;">Nouvelle campagne ?</h2>
            <p style="color:#cbd5e1;font-size:13px;margin:8px 0 14px;">Votre progression, votre armée et vos ressources de Jurassik Tactics seront réinitialisées.</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button class="jt-btn" data-act="close_modal">Annuler</button>
              <button class="jt-btn danger" data-act="reset_campaign">✓ Recommencer</button>
            </div>
          </div>
        `;
      } else if (state.modalOpen === "victory") {
        const rw = state.lastRewards || { goldGain: 150, crystalGain: 2, xpGain: 80 };
        modalEl.innerHTML = `
          <div class="jt-modal-card" style="text-align:center;max-width:520px;padding-top:18px;">
            <div style="font-size:48px;">🏆</div>
            <h2 style="margin:6px 0;color:#4ade80;">Victoire Tactique !</h2>
            <p style="color:#cbd5e1;font-size:13px;">Tous les escadrons adverses ont été vaincus en ${state.round} rounds.</p>
            <div style="display:flex;justify-content:center;gap:8px;margin:12px 0;flex-wrap:wrap;">
              <span class="jt-pill">🪙 +${rw.goldGain} Or</span>
              <span class="jt-pill">💎 +${rw.crystalGain} Cristaux</span>
              <span class="jt-pill">⭐ +${rw.xpGain} XP</span>
            </div>
            <div style="display:flex;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap;">
              <button class="jt-btn" data-act="open_citadel">🏰 Recruter / Améliorer</button>
              <button class="jt-btn primary" data-act="next_battle">➡️ Bataille suivante</button>
            </div>
          </div>
        `;
      } else if (state.modalOpen === "defeat") {
        modalEl.innerHTML = `
          <div class="jt-modal-card" style="text-align:center;max-width:520px;border-color:#ef4444;padding-top:18px;">
            <div style="font-size:48px;">💀</div>
            <h2 style="margin:6px 0;color:#f87171;">Escadrons vaincus…</h2>
            <p style="color:#cbd5e1;font-size:13px;">Votre armée a succombé sur cette carte 20×20. Reformez vos rangs ou relancez l'assaut !</p>
            <div style="display:flex;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap;">
              <button class="jt-btn primary" data-act="retry_battle">🔁 Rejouer</button>
              <button class="jt-btn danger" data-act="reset_campaign">🔄 Nouvelle campagne</button>
            </div>
          </div>
        `;
      }

      modalEl.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const a = btn.dataset.act;
          if (a === "close_modal") actions.closeModal();
          else if (a === "cast_spell") actions.selectSpell(btn.dataset.id);
          else if (a === "recruit") {
            actions.recruit(btn.dataset.id);
            lastModalKey = "";
            renderModal(state);
          } else if (a === "dismiss") {
            actions.dismiss(btn.dataset.uid);
            lastModalKey = "";
            renderModal(state);
          } else if (a === "up_hero") {
            actions.upgradeHero(btn.dataset.stat);
            lastModalKey = "";
            renderModal(state);
          } else if (a === "open_citadel") {
            actions.openModal("citadel");
          } else if (a === "open_confirm_reset") {
            actions.openModal("confirm_reset");
          } else if (a === "next_battle") {
            actions.nextBattle();
          } else if (a === "retry_battle") {
            actions.retryBattle();
          } else if (a === "reset_campaign") {
            actions.resetCampaign();
          }
        });
      });
    }

    function sync(state, env, pointerClient, force) {
      latestState = state;
      latestEnv = env;
      ensureDom(() => latestState, () => latestEnv);
      if (force) {
        lastTopKey = "";
        lastInitKey = "";
        lastLogKey = "";
        lastBottomKey = "";
        lastConfirmKey = "";
      }
      renderTopBar(state);
      renderInitStrip(state);
      renderLog(state);
      renderBottomBar(state);
      renderConfirmBar(state);
      renderTooltip(state, pointerClient);
      renderModal(state);
      if (!isMobileLayout() || mobileMinimapOpen) {
        R.drawMinimap(minimapCanvas, state, (env && env.viewW) || window.innerWidth, (env && env.viewH) || window.innerHeight);
      }
      void lastPortraitUid;
    }

    function destroy() {
      minimapDragging = false;
      minimapPointerId = null;
      mobileMinimapOpen = false;
      mobileLogOpen = false;
      lastTopKey = "";
      lastInitKey = "";
      lastLogKey = "";
      lastBottomKey = "";
      lastConfirmKey = "";
      lastModalKey = "";
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      topStack = null;
      topBar = null;
      initStrip = null;
      mobileTicker = null;
      sideControls = null;
      minimapBox = null;
      minimapCanvas = null;
      logBox = null;
      confirmBar = null;
      bottomBar = null;
      tooltipEl = null;
      modalEl = null;
    }

    return { sync, destroy };
  }

  JT.ui = { createUI };
})();
