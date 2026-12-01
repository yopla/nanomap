// Interface AstroPark Tycoon : HUD compact, Dock pouce mobile, Modale Bottom-Sheet (Arbre Tech 20 éléments), Mini-map pinch-to-zoom et Fiche d'inspection
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});
  const STYLE_ID = "astropark-ui-style";

  function escapeHtml(s) {
    return String(s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function injectStyles() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* ===== HUD supérieur (stats compactes) ===== */
      #ap-hud {
        position: fixed;
        top: max(10px, env(safe-area-inset-top, 10px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        display: none;
        flex-wrap: nowrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
        max-width: calc(100vw - 136px);
        padding: 6px 10px;
        border-radius: 14px;
        background: rgba(10, 18, 28, 0.88);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(255, 183, 3, 0.55);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: auto;
        overflow-x: auto;
        scrollbar-width: none;
        touch-action: pan-x;
      }
      #ap-hud::-webkit-scrollbar { display: none; }
      #ap-hud.open { display: flex; }
      body.ap-hud-active #toast {
        top: max(60px, calc(env(safe-area-inset-top, 10px) + 50px));
      }
      .ap-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(20, 32, 48, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.28);
        font-size: 14.5px;
        font-weight: 800;
        white-space: nowrap;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }
      .ap-pill.gold {
        border-color: rgba(255, 183, 3, 0.65);
        background: rgba(58, 38, 12, 0.88);
        color: #fde68a;
      }
      .ap-pill-detail { display: inline; }

      /* ===== Dock d'actions bas (zone pouce) ===== */
      #ap-dock {
        position: fixed;
        bottom: max(14px, env(safe-area-inset-bottom, 14px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 43;
        display: none;
        align-items: center;
        gap: 8px;
        padding: 6px;
        border-radius: 16px;
        background: rgba(10, 18, 28, 0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 224, 209, 0.42);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.52);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        pointer-events: auto;
      }
      #ap-dock.open { display: flex; }
      .ap-dock-btn {
        position: relative;
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 46px;
        padding: 0 17px;
        border-radius: 13px;
        border: 1px solid rgba(56, 224, 209, 0.55);
        background: rgba(18, 52, 60, 0.94);
        color: #e6fff9;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
        transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
      }
      .ap-dock-btn:hover { background: rgba(26, 74, 84, 0.98); }
      .ap-dock-btn:active { transform: scale(0.96); }
      .ap-dock-btn.primary {
        border-color: rgba(255, 183, 3, 0.88);
        background: linear-gradient(135deg, #e07b08, #b45309);
        color: #fffbeb;
        box-shadow: 0 4px 14px rgba(217, 119, 6, 0.35);
      }
      .ap-dock-btn.primary:hover { background: linear-gradient(135deg, #f59e0b, #c2590c); }
      .ap-dock-dot {
        display: none;
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: #fde047;
        color: #1c1917;
        font-size: 10.5px;
        font-weight: 900;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
      }
      .ap-dock-dot.show { display: inline-flex; }

      /* ===== Modale Choix de Structure + Arbre Tech ===== */
      #ap-modal-overlay {
        position: fixed;
        inset: 0;
        z-index: 94;
        display: none;
        align-items: center;
        justify-content: center;
        padding: var(--settings-safe-top, 66px) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(5, 10, 18, 0.78);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        overscroll-behavior: contain;
      }
      #ap-modal-overlay.open { display: flex; }
      #ap-modal-panel {
        width: min(920px, 96vw);
        max-height: 100%;
        display: flex;
        flex-direction: column;
        border-radius: 18px;
        background: rgba(13, 21, 34, 0.98);
        border: 2px solid rgba(255, 183, 3, 0.6);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.75);
        overflow: hidden;
      }
      .ap-sheet-handle {
        display: none;
        width: 42px;
        height: 4px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.38);
        margin: 8px auto 2px;
        flex-shrink: 0;
      }
      .ap-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 20px;
        background: rgba(18, 30, 48, 0.96);
        border-bottom: 1px solid rgba(148, 163, 184, 0.22);
        flex-shrink: 0;
      }
      .ap-modal-head-info { min-width: 0; flex: 1; }
      .ap-modal-title {
        font-size: 20px;
        font-weight: 900;
        color: #fde68a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ap-modal-sub {
        font-size: 14.5px;
        color: #b8cde3;
        margin-top: 3px;
      }
      .ap-modal-head-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .ap-icon-close {
        appearance: none;
        font-family: inherit;
        width: 42px;
        height: 42px;
        padding: 0;
        border-radius: 11px;
        border: 1px solid rgba(102, 184, 232, 0.65);
        background: rgba(24, 42, 70, 0.94);
        color: #eef8ff;
        font-size: 18px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        touch-action: manipulation;
        transition: transform 0.1s ease, background 0.15s ease;
      }
      .ap-icon-close:hover { background: rgba(34, 58, 96, 0.98); }
      .ap-icon-close:active { transform: scale(0.94); }

      .ap-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding: 9px 16px;
        background: rgba(15, 24, 38, 0.95);
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        flex-shrink: 0;
      }
      .ap-tab-btn {
        appearance: none;
        font-family: inherit;
        min-height: 44px;
        padding: 9px 14px;
        border-radius: 12px;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(24, 37, 58, 0.9);
        color: #cbd5e1;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
      }
      .ap-tab-btn:active { transform: scale(0.98); }
      .ap-tab-btn.active {
        border-color: #ffb703;
        background: rgba(180, 83, 9, 0.45);
        color: #fffbeb;
      }

      .ap-cat-bar {
        display: flex;
        flex-wrap: nowrap;
        gap: 7px;
        margin-bottom: 12px;
        overflow-x: auto;
        padding-bottom: 2px;
        scrollbar-width: none;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
      }
      .ap-cat-bar::-webkit-scrollbar { display: none; }
      .ap-cat-chip {
        appearance: none;
        font-family: inherit;
        min-height: 38px;
        padding: 7px 14px;
        border-radius: 999px;
        border: 1px solid rgba(102, 217, 255, 0.35);
        background: rgba(20, 32, 52, 0.9);
        color: #d8e8f8;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        touch-action: manipulation;
      }
      .ap-cat-chip.active {
        border-color: #38e0d1;
        background: rgba(20, 72, 74, 0.94);
        color: #ccfbf1;
      }

      .ap-modal-body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 18px 22px 22px;
        touch-action: pan-y;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      .ap-struct-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
        gap: 14px;
      }
      .ap-card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 15px 16px;
        border-radius: 15px;
        background: rgba(20, 32, 52, 0.95);
        border: 1.5px solid rgba(100, 180, 220, 0.32);
        transition: transform 0.12s ease, border-color 0.12s ease;
      }
      .ap-card.unlocked:hover {
        transform: translateY(-1px);
        border-color: #ffb703;
      }
      .ap-card.locked {
        opacity: 0.72;
        border-style: dashed;
      }
      .ap-card-top { display: flex; gap: 13px; align-items: center; }
      .ap-card-meta { min-width: 0; flex: 1; }
      .ap-preview {
        width: 72px;
        height: 72px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        background: #0e1726;
        flex-shrink: 0;
      }
      .ap-card-title {
        font-size: 16.5px;
        font-weight: 800;
        color: #fff;
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
        line-height: 1.25;
      }
      .ap-badge {
        font-size: 12.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 7px;
        background: rgba(56, 224, 209, 0.18);
        color: #5eead4;
      }
      .ap-badge.new { background: rgba(255, 183, 3, 0.25); color: #fde047; }
      .ap-badge.built { background: rgba(74, 222, 128, 0.2); color: #86efac; }
      .ap-card-desc { font-size: 14.5px; color: #b8cde3; line-height: 1.45; }
      .ap-card-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 7px 10px;
        font-size: 14px;
        color: #dbeafe;
        margin-top: 5px;
      }
      .ap-req-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; font-size: 14px; }
      .ap-req-pill {
        padding: 5px 10px;
        border-radius: 9px;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(15, 23, 42, 0.9);
      }
      .ap-req-pill.done { border-color: rgba(74, 222, 128, 0.65); color: #86efac; }

      .ap-btn {
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 44px;
        padding: 10px 16px;
        border-radius: 12px;
        border: 1px solid rgba(72, 229, 194, 0.72);
        background: rgba(18, 56, 62, 0.92);
        color: #e6fff9;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.1s ease, background 0.15s ease;
      }
      .ap-btn:active:not(:disabled) { transform: scale(0.97); }
      .ap-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .ap-btn.gold {
        border-color: rgba(255, 183, 3, 0.88);
        background: linear-gradient(135deg, #d97706, #b45309);
        color: #fffbeb;
      }
      .ap-btn.secondary {
        border-color: rgba(102, 184, 232, 0.65);
        background: rgba(24, 42, 70, 0.92);
        color: #dbeeff;
      }
      .ap-btn.danger {
        border-color: rgba(255, 110, 122, 0.75);
        background: rgba(74, 22, 32, 0.92);
        color: #ffdbe0;
      }
      .ap-tier-block { margin-bottom: 18px; }
      .ap-tier-title {
        font-size: 15px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #fde68a;
        margin: 0 0 11px 0;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(255, 183, 3, 0.28);
      }

      /* ===== Mini-map plein écran tactile & pinch-to-zoom ===== */
      #ap-minimap-overlay {
        position: fixed;
        inset: 0;
        z-index: 95;
        background: rgba(7, 11, 20, 0.98);
        display: none;
        flex-direction: column;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #eefcff;
        user-select: none;
        -webkit-user-select: none;
        overscroll-behavior: none;
      }
      #ap-minimap-overlay.open { display: flex; }
      .ap-mm-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: max(10px, env(safe-area-inset-top, 10px)) max(12px, env(safe-area-inset-right, 12px)) 10px max(66px, calc(env(safe-area-inset-left, 12px) + 54px));
        background: rgba(12, 20, 36, 0.96);
        border-bottom: 1px solid rgba(86, 178, 226, 0.35);
        flex-shrink: 0;
      }
      .ap-mm-title {
        font-size: 14.5px;
        font-weight: 900;
        color: #fde68a;
        min-width: 0;
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ap-mm-top-right {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
      }
      .ap-mm-canvas-wrap {
        position: relative;
        flex: 1;
        min-height: 0;
        overflow: hidden;
        touch-action: none;
      }
      .ap-mm-canvas {
        width: 100% !important;
        height: 100% !important;
        display: block;
        cursor: crosshair;
        touch-action: none;
      }
      .ap-mm-legend {
        position: absolute;
        top: 10px;
        left: 10px;
        max-width: calc(100% - 76px);
        pointer-events: none;
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .ap-mm-legend.collapsed { display: none; }
      .ap-legend-chip {
        padding: 4px 8px;
        border-radius: 8px;
        background: rgba(8, 14, 26, 0.84);
        border: 1px solid rgba(255, 255, 255, 0.16);
        font-size: 11px;
        color: #d8eeff;
        backdrop-filter: blur(4px);
      }
      .ap-mm-zoom-badge {
        position: absolute;
        top: 10px;
        right: max(10px, env(safe-area-inset-right, 10px));
        pointer-events: none;
        padding: 4px 8px;
        border-radius: 999px;
        background: rgba(8, 14, 26, 0.82);
        border: 1px solid rgba(102, 184, 232, 0.35);
        font-size: 11px;
        font-weight: 800;
        color: #bae6fd;
        font-variant-numeric: tabular-nums;
      }
      .ap-mm-fab-stack {
        position: absolute;
        right: max(12px, env(safe-area-inset-right, 12px));
        bottom: 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        z-index: 4;
      }
      .ap-mm-fab {
        appearance: none;
        font-family: inherit;
        width: 44px;
        height: 44px;
        border-radius: 13px;
        border: 1.5px solid rgba(102, 184, 232, 0.62);
        background: rgba(14, 26, 46, 0.9);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #eef8ff;
        font-size: 19px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
        touch-action: manipulation;
        transition: transform 0.1s ease, background 0.15s ease;
      }
      .ap-mm-fab:active { transform: scale(0.92); }
      .ap-mm-fab.active {
        border-color: #38e0d1;
        background: rgba(18, 66, 72, 0.94);
        color: #ccfbf1;
      }
      .ap-mm-bottombar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px max(14px, env(safe-area-inset-right, 14px)) max(12px, env(safe-area-inset-bottom, 12px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(12, 20, 36, 0.98);
        border-top: 1px solid rgba(86, 178, 226, 0.35);
        flex-shrink: 0;
      }
      .ap-mm-status {
        font-size: 13px;
        font-weight: 700;
        flex: 1;
        min-width: 200px;
        line-height: 1.3;
      }
      .ap-mm-status.ok { color: #7cf5c4; }
      .ap-mm-status.err { color: #ff8e99; }
      .ap-mm-status.info { color: #9fd8ff; }
      .ap-mm-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }

      /* ===== Fiche d'inspection ===== */
      #ap-inspect-card {
        position: fixed;
        bottom: max(16px, env(safe-area-inset-bottom, 16px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 46;
        display: none;
        width: min(440px, calc(100vw - 24px));
        padding: 13px 15px;
        border-radius: 16px;
        background: rgba(12, 20, 34, 0.96);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 224, 209, 0.68);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: auto;
      }
      #ap-inspect-card.open { display: block; }
      .ap-insp-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 8px;
      }
      .ap-insp-title {
        font-size: 17.5px;
        font-weight: 900;
        color: #fde68a;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ap-insp-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 10px;
      }
      .ap-insp-actions {
        display: flex;
        gap: 8px;
      }
      .ap-insp-actions .ap-btn { flex: 1; }

      /* ===== Adaptations Mobiles (Portrait & petits écrans) ===== */
      @media (max-width: 760px) {
        #ap-hud {
          left: max(64px, calc(env(safe-area-inset-left, 12px) + 52px));
          right: max(10px, env(safe-area-inset-right, 10px));
          transform: none;
          max-width: none;
          justify-content: flex-start;
          padding: 5px 7px;
          gap: 5px;
          border-radius: 12px;
        }
        .ap-pill {
          padding: 4px 7px;
          font-size: 12px;
        }
        .ap-pill-detail { display: none; }

        #ap-dock {
          left: max(10px, env(safe-area-inset-left, 10px));
          right: max(68px, calc(env(safe-area-inset-right, 16px) + 52px));
          transform: none;
          justify-content: stretch;
          gap: 6px;
          padding: 5px;
          border-radius: 15px;
        }
        .ap-dock-btn {
          flex: 1;
          min-height: 46px;
          padding: 0 8px;
          font-size: 13px;
          gap: 4px;
        }
        .ap-dock-btn.primary { flex: 1.3; }

        /* Modale en Bottom-Sheet (ne recouvre pas #settings-btn en haut à gauche) */
        #ap-modal-overlay {
          align-items: flex-end;
          padding: 0;
        }
        #ap-modal-panel {
          width: 100%;
          max-width: 100%;
          max-height: calc(100vh - 64px);
          max-height: calc(100dvh - max(64px, env(safe-area-inset-top, 12px) + 52px));
          border-radius: 20px 20px 0 0;
          border-left: none;
          border-right: none;
          border-bottom: none;
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
        .ap-sheet-handle { display: block; }
        .ap-modal-head { padding: 8px 14px 10px; }
        .ap-modal-title { font-size: 15.5px; }
        .ap-modal-sub { display: none; }
        .ap-tabs { padding: 8px 12px; gap: 6px; }
        .ap-tab-btn { font-size: 12.5px; padding: 8px 8px; }
        .ap-modal-body { padding: 10px 12px 18px; }
        .ap-struct-grid { grid-template-columns: 1fr; gap: 10px; }
        .ap-card .ap-btn { width: 100%; min-height: 44px; font-size: 13.5px; }

        /* Mini-map barre du bas ergonomique pouce */
        .ap-mm-bottombar {
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
          padding: 10px 12px max(12px, env(safe-area-inset-bottom, 12px));
        }
        .ap-mm-status { min-width: 0; font-size: 12.5px; }
        .ap-mm-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          width: 100%;
        }
        .ap-mm-actions .ap-btn { flex: 1 1 auto; min-height: 45px; }
        .ap-mm-actions .ap-btn.gold { flex: 1 1 100%; min-height: 48px; font-size: 14px; }

        /* Fiche inspection en carte basse pleine largeur */
        #ap-inspect-card {
          left: max(10px, env(safe-area-inset-left, 10px));
          right: max(10px, env(safe-area-inset-right, 10px));
          bottom: max(12px, env(safe-area-inset-bottom, 12px));
          width: auto;
          transform: none;
          padding: 13px 14px;
        }
      }

      /* ===== Mobile Paysage (faible hauteur) ===== */
      @media (max-height: 520px) {
        #ap-modal-overlay {
          align-items: stretch;
          padding: 0;
        }
        #ap-modal-panel {
          width: 100%;
          max-height: 100vh;
          max-height: 100dvh;
          border-radius: 0;
          border: none;
        }
        .ap-sheet-handle { display: none; }
        .ap-modal-head {
          padding: max(8px, env(safe-area-inset-top, 8px)) 14px 8px max(66px, calc(env(safe-area-inset-left, 12px) + 54px));
        }
        .ap-tabs { padding: 6px 14px; }
        .ap-tab-btn { min-height: 36px; padding: 5px 10px; }
        .ap-modal-body { padding: 8px 14px 12px; }
        .ap-struct-grid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
        .ap-mm-bottombar {
          flex-direction: row;
          align-items: center;
          padding: 7px 12px max(8px, env(safe-area-inset-bottom, 8px));
        }
        .ap-mm-actions .ap-btn.gold { flex: 0 1 auto; min-height: 42px; }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createUI(actions) {
    injectStyles();

    let hudEl = null;
    let dockEl = null;
    let modalOverlay = null;
    let minimapOverlay = null;
    let inspectEl = null;
    let terrainCanvas = null;
    let minimapState = null;

    // Cache DOM HUD/Dock pour éviter les reconstructions à 60 FPS (corrige les clics perdus sur mobile)
    let hudRefs = null;
    let dockRefs = null;
    let lastHudKey = "";
    let lastDockKey = "";

    function ensureDom() {
      if (typeof document === "undefined") return;
      if (!hudEl) {
        hudEl = document.createElement("div");
        hudEl.id = "ap-hud";
        hudEl.innerHTML = `
          <span class="ap-pill gold" data-ap-ref="credits">🪙 0</span>
          <span class="ap-pill" data-ap-ref="visitors">👥 0</span>
          <span class="ap-pill" data-ap-ref="happiness">😊 0%</span>
          <span class="ap-pill" data-ap-ref="rating">⭐ 1.0</span>
          <span class="ap-pill" data-ap-ref="tech">🌳 0/20</span>
        `;
        hudRefs = {
          credits: hudEl.querySelector('[data-ap-ref="credits"]'),
          visitors: hudEl.querySelector('[data-ap-ref="visitors"]'),
          happiness: hudEl.querySelector('[data-ap-ref="happiness"]'),
          rating: hudEl.querySelector('[data-ap-ref="rating"]'),
          tech: hudEl.querySelector('[data-ap-ref="tech"]'),
        };
        document.body.appendChild(hudEl);
      }

      if (!dockEl) {
        dockEl = document.createElement("div");
        dockEl.id = "ap-dock";
        dockEl.innerHTML = `
          <button type="button" class="ap-dock-btn primary" data-ap-act="build">
            <span>🏗️ Construire</span>
            <span class="ap-dock-dot" data-ap-ref="newDot"></span>
          </button>
          <button type="button" class="ap-dock-btn" data-ap-act="tree">🌳 Tech</button>
          <button type="button" class="ap-dock-btn" data-ap-act="map">🗺️ Plan</button>
        `;
        dockRefs = {
          newDot: dockEl.querySelector('[data-ap-ref="newDot"]'),
        };
        dockEl.addEventListener("click", (e) => {
          const btn = e.target && e.target.closest ? e.target.closest("[data-ap-act]") : null;
          if (!btn) return;
          const act = btn.getAttribute("data-ap-act");
          if (act === "build") actions.openModal("build");
          else if (act === "tree") actions.openModal("tree");
          else if (act === "map") actions.openMinimapManage();
        });
        document.body.appendChild(dockEl);
      }

      if (!modalOverlay) {
        modalOverlay = document.createElement("div");
        modalOverlay.id = "ap-modal-overlay";
        modalOverlay.addEventListener("click", (e) => {
          if (e.target === modalOverlay) actions.closeModal();
        });
        document.body.appendChild(modalOverlay);
      }
      if (!minimapOverlay) {
        minimapOverlay = document.createElement("div");
        minimapOverlay.id = "ap-minimap-overlay";
        document.body.appendChild(minimapOverlay);
      }
      if (!inspectEl) {
        inspectEl = document.createElement("div");
        inspectEl.id = "ap-inspect-card";
        document.body.appendChild(inspectEl);
      }
    }

    function syncHud(state, env) {
      ensureDom();
      if (!hudEl || !dockEl) return;

      const hidden = Boolean(state.modalOpen || state.minimapOpen);
      hudEl.classList.toggle("open", !hidden);
      if (document.body) document.body.classList.toggle("ap-hud-active", !hidden);
      const dockVisible = !hidden && !state.inspectedTarget;
      dockEl.classList.toggle("open", dockVisible);
      if (hidden) return;

      const credits = Math.floor(state.credits);
      const visCount = state.visitors.length;
      const visitedActors = state.visitedActorIds.size;
      const totalActors = env && typeof env.getAllActors === "function" ? env.getAllActors().length : 0;
      const happiness = Math.round(state.happiness);
      const rating = state.parkRating.toFixed(1);
      const totalTech = A.tech ? A.tech.getStructures().length : 20;
      const builtCount = state.tech.builtIds.size;
      const unlockedCount = state.tech.unlockedIds.size;
      const newCount = state.tech.newlyUnlockedIds ? state.tech.newlyUnlockedIds.size : 0;

      const hudKey = `${credits}|${visCount}|${visitedActors}|${totalActors}|${happiness}|${rating}|${builtCount}|${unlockedCount}|${totalTech}`;
      if (hudKey !== lastHudKey && hudRefs) {
        lastHudKey = hudKey;
        hudRefs.credits.textContent = `🪙 ${credits}`;
        hudRefs.visitors.innerHTML = `👥 ${visCount}<span class="ap-pill-detail"> (${visitedActors}/${totalActors || "?"})</span>`;
        hudRefs.happiness.textContent = `😊 ${happiness}%`;
        hudRefs.rating.textContent = `⭐ ${rating}`;
        hudRefs.tech.innerHTML = `🌳 ${builtCount}<span class="ap-pill-detail">/${unlockedCount}</span>/${totalTech}`;
      }

      const dockKey = `${newCount}`;
      if (dockKey !== lastDockKey && dockRefs && dockRefs.newDot) {
        lastDockKey = dockKey;
        dockRefs.newDot.textContent = newCount > 0 ? `+${newCount}` : "";
        dockRefs.newDot.classList.toggle("show", newCount > 0);
      }
    }

    function renderModal(state, timeSec) {
      ensureDom();
      if (!modalOverlay) return;
      modalOverlay.classList.toggle("open", Boolean(state.modalOpen));
      if (!state.modalOpen) return;

      const structures = A.tech ? A.tech.getStructures() : [];
      const builtCount = state.tech.builtIds.size;
      const unlockedCount = state.tech.unlockedIds.size;
      const cats = A.tech ? A.tech.CATEGORY_LABELS : { all: "Tout" };
      const needs = A.tech ? A.tech.NEED_LABELS : {};

      let bodyHtml = "";
      if (state.modalTab === "build") {
        const catBtns = Object.entries(cats).map(([k, lbl]) =>
          `<button type="button" class="ap-cat-chip ${state.modalCategory === k ? "active" : ""}" data-ap-cat="${k}">${escapeHtml(lbl)}</button>`
        ).join("");

        const unlockedList = structures.filter((s) =>
          state.tech.unlockedIds.has(s.id) &&
          (state.modalCategory === "all" || s.category === state.modalCategory)
        );
        const lockedPreview = structures.filter((s) =>
          !state.tech.unlockedIds.has(s.id) &&
          (state.modalCategory === "all" || s.category === state.modalCategory)
        ).slice(0, 4);

        const cardsHtml = unlockedList.map((s) => {
          const count = state.tech.builtCounts[s.id] || 0;
          const isNew = state.tech.newlyUnlockedIds.has(s.id);
          const canAfford = state.credits >= s.cost;
          const nextUses = A.tech ? A.tech.getRecipesUsing(s.id).length : 0;
          return `
            <div class="ap-card unlocked">
              <div class="ap-card-top">
                <canvas class="ap-preview" width="64" height="64" data-ap-preview="${escapeHtml(s.id)}"></canvas>
                <div class="ap-card-meta">
                  <div class="ap-card-title">
                    <span>${escapeHtml(s.icon)} ${escapeHtml(s.name)}</span>
                    <span class="ap-badge">Niv.${s.level}</span>
                    ${isNew ? `<span class="ap-badge new">NOUVEAU ✨</span>` : ""}
                    ${count > 0 ? `<span class="ap-badge built">×${count}</span>` : ""}
                  </div>
                  <div class="ap-card-stats">
                    <span>🪙 ${s.cost}</span>
                    <span>💵 +${s.income}/vis.</span>
                    ${s.passiveIncome > 0 ? `<span>⚙️ +${s.passiveIncome}</span>` : ""}
                    ${s.auraBonus > 0 ? `<span>✨ +${Math.round(s.auraBonus * 100)}%</span>` : ""}
                    <span>🎯 ${escapeHtml(needs[s.need] || s.need)}</span>
                  </div>
                </div>
              </div>
              <div class="ap-card-desc">${escapeHtml(s.description)}</div>
              ${nextUses > 0 ? `<div class="ap-card-desc" style="color:#93c5fd;">🔬 Débloque ${nextUses} recette(s) tech.</div>` : ""}
              <button type="button" class="ap-btn ${canAfford ? "gold" : ""}" data-ap-pick="${escapeHtml(s.id)}" ${canAfford ? "" : "disabled"}>
                ${canAfford ? `🗺️ Choisir & Placer (-${s.cost} 🪙)` : `Crédits insuffisants (${s.cost} 🪙)`}
              </button>
            </div>
          `;
        }).join("");

        const lockedHtml = lockedPreview.map((s) => {
          const prog = A.tech.getUnlockProgress(state.tech, s.id);
          const reqPills = prog.reqs.map((r) =>
            `<span class="ap-req-pill ${r.done ? "done" : ""}">${r.done ? "✅" : "🔒"} ${escapeHtml(r.el.icon)} ${escapeHtml(r.el.name)}</span>`
          ).join("");
          return `
            <div class="ap-card locked">
              <div class="ap-card-top">
                <canvas class="ap-preview" width="64" height="64" data-ap-preview="${escapeHtml(s.id)}"></canvas>
                <div class="ap-card-meta">
                  <div class="ap-card-title"><span>🔒 ${escapeHtml(s.icon)} ${escapeHtml(s.name)}</span><span class="ap-badge">Niv.${s.level}</span></div>
                  <div class="ap-card-desc">Bâtissez les 2 prérequis pour débloquer :</div>
                </div>
              </div>
              <div class="ap-req-row">${reqPills}</div>
            </div>
          `;
        }).join("");

        bodyHtml = `
          <div class="ap-cat-bar">${catBtns}</div>
          <div class="ap-struct-grid">${cardsHtml}${lockedHtml}</div>
        `;
      } else {
        const tiers = [1, 2, 3, 4];
        bodyHtml = tiers.map((lvl) => {
          const tierItems = structures.filter((s) => s.level === lvl);
          const label = lvl === 1 ? "Palier 1 — Fondations (débloquées)"
            : (lvl === 2 ? "Palier 2 — Combinaisons niv. 1"
            : (lvl === 3 ? "Palier 3 — Attractions avancées"
            : "Palier 4 — Merveilles du Parc"));
          const cards = tierItems.map((s) => {
            const prog = A.tech.getUnlockProgress(state.tech, s.id);
            const statusPill = prog.built
              ? `<span class="ap-badge built">✅ ×${state.tech.builtCounts[s.id] || 1}</span>`
              : (prog.unlocked ? `<span class="ap-badge new">🔓 Prêt</span>` : `<span class="ap-badge">🔒</span>`);
            const reqHtml = prog.reqs.length === 0
              ? `<span class="ap-req-pill done">✨ Base de départ</span>`
              : prog.reqs.map((r) =>
                  `<span class="ap-req-pill ${r.done ? "done" : ""}">${r.done ? "✅" : "⬜"} ${escapeHtml(r.el.icon)} ${escapeHtml(r.el.name)}</span>`
                ).join(" <span>+</span> ");
            return `
              <div class="ap-card ${prog.unlocked ? "unlocked" : "locked"}">
                <div class="ap-card-top">
                  <canvas class="ap-preview" width="64" height="64" data-ap-preview="${escapeHtml(s.id)}"></canvas>
                  <div class="ap-card-meta">
                    <div class="ap-card-title">${escapeHtml(s.icon)} ${escapeHtml(s.name)} ${statusPill}</div>
                    <div class="ap-card-stats"><span>🪙 ${s.cost}</span><span>💵 +${s.income}/vis.</span></div>
                  </div>
                </div>
                <div class="ap-req-row">${reqHtml}</div>
                ${prog.unlocked
                  ? `<button type="button" class="ap-btn ${state.credits >= s.cost ? "gold" : ""}" data-ap-pick="${escapeHtml(s.id)}" ${state.credits >= s.cost ? "" : "disabled"}>🗺️ Placer (-${s.cost} 🪙)</button>`
                  : `<button type="button" class="ap-btn secondary" data-ap-locked="${escapeHtml(s.id)}">🔒 Voir prérequis</button>`}
              </div>
            `;
          }).join("");
          return `<div class="ap-tier-block"><h3 class="ap-tier-title">${label}</h3><div class="ap-struct-grid">${cards}</div></div>`;
        }).join("");
      }

      modalOverlay.innerHTML = `
        <div id="ap-modal-panel" role="dialog" aria-modal="true" aria-label="Structures AstroPark Tycoon">
          <div class="ap-sheet-handle" aria-hidden="true"></div>
          <div class="ap-modal-head">
            <div class="ap-modal-head-info">
              <div class="ap-modal-title">🎡 AstroPark Tycoon</div>
              <div class="ap-modal-sub">${builtCount}/${structures.length} bâties • ${unlockedCount}/${structures.length} débloquées • Bâtir débloque de nouvelles recettes</div>
            </div>
            <div class="ap-modal-head-right">
              <span class="ap-pill gold">🪙 ${Math.floor(state.credits)}</span>
              <button type="button" class="ap-icon-close" id="ap-modal-close" aria-label="Fermer">✕</button>
            </div>
          </div>
          <div class="ap-tabs">
            <button type="button" class="ap-tab-btn ${state.modalTab === "build" ? "active" : ""}" data-ap-tab="build">🏗️ Construire (${unlockedCount}/${structures.length})</button>
            <button type="button" class="ap-tab-btn ${state.modalTab === "tree" ? "active" : ""}" data-ap-tab="tree">🌳 Arbre Tech (${builtCount}/${structures.length})</button>
          </div>
          <div class="ap-modal-body">${bodyHtml}</div>
        </div>
      `;

      modalOverlay.querySelectorAll("canvas[data-ap-preview]").forEach((cv) => {
        const sid = cv.getAttribute("data-ap-preview");
        const s = A.tech.getStructureById(sid);
        if (s && A.map) A.map.drawStructurePreview(cv, s, timeSec || 0);
      });

      const closeBtn = modalOverlay.querySelector("#ap-modal-close");
      if (closeBtn) closeBtn.addEventListener("click", () => actions.closeModal());

      modalOverlay.querySelectorAll("[data-ap-tab]").forEach((btn) => {
        btn.addEventListener("click", () => actions.setModalTab(btn.getAttribute("data-ap-tab")));
      });
      modalOverlay.querySelectorAll("[data-ap-cat]").forEach((btn) => {
        btn.addEventListener("click", () => actions.setModalCategory(btn.getAttribute("data-ap-cat")));
      });
      modalOverlay.querySelectorAll("[data-ap-pick]").forEach((btn) => {
        btn.addEventListener("click", () => actions.selectStructureForPlacement(btn.getAttribute("data-ap-pick")));
      });
      modalOverlay.querySelectorAll("[data-ap-locked]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-ap-locked");
          const prog = A.tech.getUnlockProgress(state.tech, sid);
          const names = prog.missing.map((m) => `${m.icon} ${m.name}`).join(" et ");
          actions.notify(`🔒 Fabriquez d'abord : ${names}`, "error");
        });
      });
    }

    function renderMinimap(state, env) {
      ensureDom();
      if (!minimapOverlay) return;
      minimapOverlay.classList.toggle("open", Boolean(state.minimapOpen));
      if (!state.minimapOpen) {
        minimapState = null;
        return;
      }

      const mapRadiusPx = A.map.PARK_RADIUS;
      if (!terrainCanvas && typeof document !== "undefined") {
        terrainCanvas = document.createElement("canvas");
        A.map.renderTerrainToCanvas(terrainCanvas, mapRadiusPx);
      }

      const structDef = state.minimapStructId ? A.tech.getStructureById(state.minimapStructId) : null;
      const movePlacement = state.minimapMoveId ? state.placements.find((p) => p.id === state.minimapMoveId) : null;
      const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

      let initialGhost = null;
      if (state.minimapMode === "place" && structDef) {
        const ang = Math.atan2(alien.y, alien.x) || 0.7;
        const dist = Math.max(A.map.PORTAL_CLEAR_RADIUS + structDef.radius + 36, Math.hypot(alien.x, alien.y));
        initialGhost = {
          x: Math.round(Math.cos(ang) * Math.min(dist, mapRadiusPx - structDef.radius - 40)),
          y: Math.round(Math.sin(ang) * Math.min(dist, mapRadiusPx - structDef.radius - 40)),
          structDef,
        };
      } else if (state.minimapMode === "move" && movePlacement) {
        initialGhost = {
          id: movePlacement.id,
          x: movePlacement.x,
          y: movePlacement.y,
          structDef: A.tech.getStructureById(movePlacement.structId),
        };
      }

      const titleTxt = state.minimapMode === "place" && structDef
        ? `🗺️ ${structDef.icon} ${structDef.name}`
        : (state.minimapMode === "move" && movePlacement
          ? `✋ ${movePlacement.icon} ${movePlacement.name}`
          : "🗺️ Plan du Parc");

      const isCompact = typeof window !== "undefined" && window.innerWidth <= 760;

      minimapOverlay.innerHTML = `
        <div class="ap-mm-topbar">
          <div class="ap-mm-title">${escapeHtml(titleTxt)}</div>
          <div class="ap-mm-top-right">
            <span class="ap-pill gold" id="ap-mm-credits">🪙 ${Math.floor(state.credits)}</span>
            <button type="button" class="ap-icon-close" id="ap-mm-close" aria-label="Fermer le plan">✕</button>
          </div>
        </div>
        <div class="ap-mm-canvas-wrap">
          <canvas class="ap-mm-canvas" id="ap-mm-canvas"></canvas>
          <div class="ap-mm-legend ${isCompact ? "collapsed" : ""}" id="ap-mm-legend">
            <span class="ap-legend-chip">🟢 Constructible</span>
            <span class="ap-legend-chip">🚀 Portail (réservé)</span>
            <span class="ap-legend-chip">🌊 Étang</span>
            <span class="ap-legend-chip">👽 Alien • 👥 Visiteurs</span>
          </div>
          <div class="ap-mm-zoom-badge" id="ap-mm-zoom-pct">🔍 100%</div>
          <div class="ap-mm-fab-stack">
            <button type="button" class="ap-mm-fab" id="ap-mm-zoom-in" aria-label="Zoom avant" title="Zoom avant">+</button>
            <button type="button" class="ap-mm-fab" id="ap-mm-zoom-out" aria-label="Zoom arrière" title="Zoom arrière">−</button>
            <button type="button" class="ap-mm-fab" id="ap-mm-focus-alien" aria-label="Centrer sur l'alien" title="Centrer sur l'alien">🎯</button>
            <button type="button" class="ap-mm-fab ${isCompact ? "" : "active"}" id="ap-mm-toggle-legend" aria-label="Afficher la légende" title="Légende">?</button>
          </div>
        </div>
        <div class="ap-mm-bottombar">
          <div class="ap-mm-status info" id="ap-mm-status"></div>
          <div class="ap-mm-actions" id="ap-mm-actions"></div>
        </div>
      `;

      const canvasEl = minimapOverlay.querySelector("#ap-mm-canvas");
      const mctx = canvasEl.getContext("2d");
      const statusEl = minimapOverlay.querySelector("#ap-mm-status");
      const actionsEl = minimapOverlay.querySelector("#ap-mm-actions");
      const zoomPctEl = minimapOverlay.querySelector("#ap-mm-zoom-pct");
      const legendEl = minimapOverlay.querySelector("#ap-mm-legend");
      const legendBtn = minimapOverlay.querySelector("#ap-mm-toggle-legend");

      let camX = initialGhost ? initialGhost.x * 0.4 : 0;
      let camY = initialGhost ? initialGhost.y * 0.4 : 0;
      let viewScale = 0.25;
      let defaultScale = 0.25;
      let minScale = 0.08;
      let maxScale = 1.25;
      let initialized = false;
      let ghost = initialGhost;
      let selectedId = "";
      let validation = null;

      function resizeCanvas() {
        const rect = canvasEl.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(rect.width));
        const h = Math.max(1, Math.floor(rect.height));
        canvasEl.width = w * dpr;
        canvasEl.height = h * dpr;
        const fitScale = (Math.min(w, h) * 0.88) / (mapRadiusPx * 2);
        defaultScale = Math.max(fitScale * 1.15, 0.16);
        minScale = Math.max(0.06, fitScale * 0.72);
        maxScale = 1.35;
        if (!initialized) {
          initialized = true;
          viewScale = A.map.clamp(defaultScale, minScale, maxScale);
        } else {
          viewScale = A.map.clamp(viewScale, minScale, maxScale);
        }
      }

      function screenToWorld(sx, sy) {
        const rect = canvasEl.getBoundingClientRect();
        return {
          x: camX + (sx - rect.width * 0.5) / viewScale,
          y: camY + (sy - rect.height * 0.5) / viewScale,
        };
      }

      function refreshFooter() {
        actionsEl.innerHTML = "";
        if (ghost && ghost.structDef) {
          validation = A.map.validatePlacement(ghost.x, ghost.y, ghost.structDef, state, ghost.id || null);
          const canAfford = state.minimapMode === "move" || state.credits >= ghost.structDef.cost;
          statusEl.className = `ap-mm-status ${validation.valid && canAfford ? "ok" : "err"}`;
          statusEl.textContent = !canAfford
            ? `Crédits insuffisants (${Math.floor(state.credits)} / ${ghost.structDef.cost} 🪙)`
            : `${validation.reason} • Touchez le plan pour placer`;

          const btnConfirm = document.createElement("button");
          btnConfirm.type = "button";
          btnConfirm.className = "ap-btn gold";
          btnConfirm.disabled = !(validation.valid && canAfford);
          btnConfirm.textContent = state.minimapMode === "move"
            ? "✓ Confirmer déplacement"
            : `✓ Construire ici (-${ghost.structDef.cost} 🪙)`;
          btnConfirm.addEventListener("click", () => {
            if (state.minimapMode === "move") {
              actions.confirmMoveStructure(ghost.id, ghost.x, ghost.y);
            } else {
              actions.confirmBuildStructure(ghost.structDef.id, ghost.x, ghost.y);
            }
          });
          actionsEl.appendChild(btnConfirm);

          if (state.minimapMode === "place") {
            const btnOther = document.createElement("button");
            btnOther.type = "button";
            btnOther.className = "ap-btn secondary";
            btnOther.textContent = "← Autre";
            btnOther.addEventListener("click", () => {
              actions.closeMinimap();
              actions.openModal("build");
            });
            actionsEl.appendChild(btnOther);
          }

          const btnCancel = document.createElement("button");
          btnCancel.type = "button";
          btnCancel.className = "ap-btn secondary";
          btnCancel.textContent = "Annuler";
          btnCancel.addEventListener("click", () => actions.closeMinimap());
          actionsEl.appendChild(btnCancel);
        } else {
          const sel = state.placements.find((p) => p.id === selectedId) || null;
          if (sel) {
            const def = A.tech.getStructureById(sel.structId);
            const refund = Math.round((def ? def.cost : 40) * 0.6);
            statusEl.className = "ap-mm-status info";
            statusEl.textContent = `${sel.icon} ${sel.name} • 👥 ${sel.visits || 0} • 💵 ${sel.totalEarned || 0} 🪙`;

            const btnMove = document.createElement("button");
            btnMove.type = "button";
            btnMove.className = "ap-btn secondary";
            btnMove.textContent = "✋ Déplacer";
            btnMove.addEventListener("click", () => actions.startMoveStructure(sel.id));
            actionsEl.appendChild(btnMove);

            const btnDel = document.createElement("button");
            btnDel.type = "button";
            btnDel.className = "ap-btn danger";
            btnDel.textContent = `🗑️ Démolir (+${refund} 🪙)`;
            btnDel.addEventListener("click", () => {
              actions.demolishStructure(sel.id);
              selectedId = "";
              refreshFooter();
              drawMap();
            });
            actionsEl.appendChild(btnDel);
          } else {
            statusEl.className = "ap-mm-status info";
            statusEl.textContent = "Glissez ou pincez pour explorer • Touchez une structure pour la gérer.";
            const btnPick = document.createElement("button");
            btnPick.type = "button";
            btnPick.className = "ap-btn gold";
            btnPick.textContent = "🏗️ Choisir une structure";
            btnPick.addEventListener("click", () => {
              actions.closeMinimap();
              actions.openModal("build");
            });
            actionsEl.appendChild(btnPick);
          }
        }
      }

      function drawMap() {
        if (!state.minimapOpen || !canvasEl.isConnected) return;
        const rect = canvasEl.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(rect.width));
        const h = Math.max(1, Math.floor(rect.height));
        if (canvasEl.width !== w * dpr || canvasEl.height !== h * dpr) resizeCanvas();
        if (zoomPctEl && defaultScale > 0) {
          zoomPctEl.textContent = `🔍 ${Math.round((viewScale / defaultScale) * 100)}%`;
        }

        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mctx.fillStyle = "#070b14";
        mctx.fillRect(0, 0, w, h);

        mctx.save();
        mctx.translate(w * 0.5, h * 0.5);
        mctx.scale(viewScale, viewScale);
        mctx.translate(-camX, -camY);

        if (terrainCanvas) {
          mctx.drawImage(terrainCanvas, -mapRadiusPx, -mapRadiusPx, mapRadiusPx * 2, mapRadiusPx * 2);
        }

        // Grille légère de repère
        mctx.strokeStyle = "rgba(102, 217, 255, 0.14)";
        mctx.lineWidth = 1 / viewScale;
        const step = 250;
        mctx.beginPath();
        for (let gx = -mapRadiusPx; gx <= mapRadiusPx; gx += step) {
          mctx.moveTo(gx, -mapRadiusPx);
          mctx.lineTo(gx, mapRadiusPx);
        }
        for (let gy = -mapRadiusPx; gy <= mapRadiusPx; gy += step) {
          mctx.moveTo(-mapRadiusPx, gy);
          mctx.lineTo(mapRadiusPx, gy);
        }
        mctx.stroke();

        // Zone d'exclusion portail/vaisseau
        mctx.fillStyle = "rgba(255, 209, 102, 0.12)";
        mctx.strokeStyle = "rgba(255, 209, 102, 0.75)";
        mctx.lineWidth = 2 / viewScale;
        mctx.beginPath();
        mctx.arc(0, 0, A.map.PORTAL_CLEAR_RADIUS, 0, Math.PI * 2);
        mctx.fill();
        mctx.stroke();

        // Structures existantes
        const nowSec = performance.now() * 0.001;
        for (const p of state.placements) {
          if (ghost && ghost.id === p.id) continue;
          const def = A.tech.getStructureById(p.structId);
          A.map.drawStructure(mctx, def, p.x, p.y, p.radius, nowSec, {
            showLabel: viewScale >= 0.2,
            selected: p.id === selectedId,
            synergyBonus: p.synergyBonus || 0,
          });
        }

        // Visiteurs en temps réel (points colorés)
        for (const v of state.visitors) {
          mctx.fillStyle = v.tint || "#73fad1";
          mctx.beginPath();
          mctx.arc(v.x, v.y, 10, 0, Math.PI * 2);
          mctx.fill();
        }

        // Alien
        const curAlien = env && env.alien ? env.alien : alien;
        if (curAlien) {
          mctx.fillStyle = "#4ade80";
          mctx.strokeStyle = "#ffffff";
          mctx.lineWidth = 2.5 / viewScale;
          mctx.beginPath();
          mctx.arc(curAlien.x, curAlien.y, 14, 0, Math.PI * 2);
          mctx.fill();
          mctx.stroke();
        }

        // Fantôme de pose
        if (ghost && ghost.structDef) {
          const valid = Boolean(validation && validation.valid);
          mctx.save();
          if (ghost.structDef.auraBonus > 0) {
            mctx.strokeStyle = "rgba(115, 250, 209, 0.34)";
            mctx.lineWidth = 2 / viewScale;
            mctx.setLineDash([10 / viewScale, 8 / viewScale]);
            mctx.beginPath();
            mctx.arc(ghost.x, ghost.y, A.map.AURA_RADIUS, 0, Math.PI * 2);
            mctx.stroke();
          }
          A.map.drawStructure(mctx, ghost.structDef, ghost.x, ghost.y, ghost.structDef.radius, nowSec, {
            alpha: valid ? 0.92 : 0.56,
            showLabel: true,
            preview: true,
          });
          // Anneau de validation bien visible même sous un doigt
          const ringR = Math.max(ghost.structDef.radius * 1.15, 26 / viewScale);
          mctx.strokeStyle = valid ? "#7cf5c4" : "#ff6e7a";
          mctx.lineWidth = 3.2 / viewScale;
          mctx.setLineDash([8 / viewScale, 5 / viewScale]);
          mctx.beginPath();
          mctx.arc(ghost.x, ghost.y, ringR, 0, Math.PI * 2);
          mctx.stroke();
          mctx.restore();
        }

        mctx.restore();
      }

      // Multi-touch : Pinch-to-zoom + Pan + Drag relatif du fantôme + Tap précis
      const activePointers = new Map();
      let dragKind = ""; // "ghost" | "pan" | "pinch"
      let startSX = 0;
      let startSY = 0;
      let lastSX = 0;
      let lastSY = 0;
      let ghostStartX = 0;
      let ghostStartY = 0;
      let moved = false;
      let pinchStartDist = 0;
      let pinchStartScale = 1;
      let pinchLastMidX = 0;
      let pinchLastMidY = 0;

      function beginPinch() {
        const pts = Array.from(activePointers.values());
        if (pts.length < 2) return;
        dragKind = "pinch";
        moved = true;
        pinchStartDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        pinchStartScale = viewScale;
        pinchLastMidX = (pts[0].x + pts[1].x) * 0.5;
        pinchLastMidY = (pts[0].y + pts[1].y) * 0.5;
      }

      canvasEl.addEventListener("pointerdown", (e) => {
        const rect = canvasEl.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        activePointers.set(e.pointerId, { x: sx, y: sy });
        try { canvasEl.setPointerCapture(e.pointerId); } catch (_e) {}

        if (activePointers.size >= 2) {
          beginPinch();
          return;
        }

        const w = screenToWorld(sx, sy);
        startSX = sx;
        startSY = sy;
        lastSX = sx;
        lastSY = sy;
        moved = false;

        // Zone de préhension confortable en pixels écran (min 36px sur tactile)
        const minTouchPx = e.pointerType === "touch" ? 38 : 24;
        const grabWorldRadius = ghost && ghost.structDef
          ? Math.max(ghost.structDef.radius * 1.35, minTouchPx / viewScale)
          : 0;

        if (ghost && ghost.structDef && Math.hypot(w.x - ghost.x, w.y - ghost.y) <= grabWorldRadius) {
          dragKind = "ghost";
          ghostStartX = ghost.x;
          ghostStartY = ghost.y;
        } else {
          dragKind = "pan";
        }
      });

      canvasEl.addEventListener("pointermove", (e) => {
        if (!activePointers.has(e.pointerId)) return;
        const rect = canvasEl.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        activePointers.set(e.pointerId, { x: sx, y: sy });

        if (activePointers.size >= 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          const midX = (pts[0].x + pts[1].x) * 0.5;
          const midY = (pts[0].y + pts[1].y) * 0.5;

          const worldBefore = screenToWorld(midX, midY);
          viewScale = A.map.clamp(pinchStartScale * (dist / pinchStartDist), minScale, maxScale);
          // Garde le point pincé stable sous les doigts + applique le pan à 2 doigts
          camX = worldBefore.x - (midX - rect.width * 0.5) / viewScale - (midX - pinchLastMidX) / viewScale * 0.35;
          camY = worldBefore.y - (midY - rect.height * 0.5) / viewScale - (midY - pinchLastMidY) / viewScale * 0.35;
          camX = A.map.clamp(camX, -mapRadiusPx, mapRadiusPx);
          camY = A.map.clamp(camY, -mapRadiusPx, mapRadiusPx);
          pinchLastMidX = midX;
          pinchLastMidY = midY;
          drawMap();
          return;
        }

        if (!dragKind || dragKind === "pinch") return;
        const moveThresh = e.pointerType === "touch" ? 8 : 5;
        if (Math.hypot(sx - startSX, sy - startSY) > moveThresh) moved = true;

        if (dragKind === "ghost" && ghost) {
          // Déplacement relatif 1:1 : évite tout saut et permet de glisser sans masquer la structure sous le doigt
          ghost.x = Math.round(A.map.clamp(ghostStartX + (sx - startSX) / viewScale, -mapRadiusPx, mapRadiusPx));
          ghost.y = Math.round(A.map.clamp(ghostStartY + (sy - startSY) / viewScale, -mapRadiusPx, mapRadiusPx));
          refreshFooter();
          drawMap();
        } else if (dragKind === "pan" && moved) {
          camX -= (sx - lastSX) / viewScale;
          camY -= (sy - lastSY) / viewScale;
          camX = A.map.clamp(camX, -mapRadiusPx, mapRadiusPx);
          camY = A.map.clamp(camY, -mapRadiusPx, mapRadiusPx);
          drawMap();
        }
        lastSX = sx;
        lastSY = sy;
      });

      function onPointerEnd(e, cancelled) {
        const hadPointer = activePointers.delete(e.pointerId);
        try { canvasEl.releasePointerCapture(e.pointerId); } catch (_e) {}
        if (!hadPointer) return;

        if (activePointers.size === 1 && dragKind === "pinch") {
          const remaining = Array.from(activePointers.values())[0];
          lastSX = remaining.x;
          lastSY = remaining.y;
          startSX = remaining.x;
          startSY = remaining.y;
          dragKind = "pan";
          moved = true;
          return;
        }

        if (activePointers.size === 0) {
          if (!cancelled && !moved && dragKind !== "pinch") {
            const rect = canvasEl.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const w = screenToWorld(sx, sy);
            if (ghost && ghost.structDef) {
              ghost.x = Math.round(A.map.clamp(w.x, -mapRadiusPx, mapRadiusPx));
              ghost.y = Math.round(A.map.clamp(w.y, -mapRadiusPx, mapRadiusPx));
              refreshFooter();
            } else {
              const minHitWorld = (e.pointerType === "touch" ? 32 : 20) / viewScale;
              const hit = state.placements.find((p) =>
                Math.hypot(w.x - p.x, w.y - p.y) <= Math.max((p.radius || 46) * 1.15, minHitWorld)
              );
              selectedId = hit ? hit.id : "";
              refreshFooter();
            }
            drawMap();
          }
          dragKind = "";
        }
      }

      canvasEl.addEventListener("pointerup", (e) => onPointerEnd(e, false));
      canvasEl.addEventListener("pointercancel", (e) => onPointerEnd(e, true));

      canvasEl.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        viewScale = A.map.clamp(viewScale * factor, minScale, maxScale);
        drawMap();
      }, { passive: false });

      minimapOverlay.querySelector("#ap-mm-zoom-in").addEventListener("click", () => {
        viewScale = A.map.clamp(viewScale * 1.25, minScale, maxScale);
        drawMap();
      });
      minimapOverlay.querySelector("#ap-mm-zoom-out").addEventListener("click", () => {
        viewScale = A.map.clamp(viewScale * 0.8, minScale, maxScale);
        drawMap();
      });
      minimapOverlay.querySelector("#ap-mm-focus-alien").addEventListener("click", () => {
        const curAlien = env && env.alien ? env.alien : alien;
        camX = curAlien.x;
        camY = curAlien.y;
        drawMap();
      });
      if (legendBtn && legendEl) {
        legendBtn.addEventListener("click", () => {
          const isHidden = legendEl.classList.toggle("collapsed");
          legendBtn.classList.toggle("active", !isHidden);
        });
      }
      minimapOverlay.querySelector("#ap-mm-close").addEventListener("click", () => actions.closeMinimap());

      resizeCanvas();
      refreshFooter();
      drawMap();
      minimapState = { drawMap };
    }

    function renderInspect(state) {
      ensureDom();
      if (!inspectEl) return;
      const t = state.inspectedTarget;
      const visible = Boolean(t && !state.modalOpen && !state.minimapOpen);
      inspectEl.classList.toggle("open", visible);
      if (dockEl && !state.modalOpen && !state.minimapOpen) {
        dockEl.classList.toggle("open", !visible);
      }
      if (!visible) return;

      if (t.kind === "structure") {
        const p = state.placements.find((it) => it.id === t.id);
        if (!p) {
          state.inspectedTarget = null;
          inspectEl.classList.remove("open");
          if (dockEl) dockEl.classList.add("open");
          return;
        }
        const def = A.tech.getStructureById(p.structId);
        const refund = Math.round((def ? def.cost : 40) * 0.6);
        inspectEl.innerHTML = `
          <div class="ap-insp-head">
            <div class="ap-insp-title">${escapeHtml(p.icon)} ${escapeHtml(p.name)}</div>
            <button type="button" class="ap-icon-close" data-ap-insp="close" aria-label="Fermer">✕</button>
          </div>
          <div class="ap-insp-stats">
            <span class="ap-pill">👥 ${p.visits || 0} visites</span>
            <span class="ap-pill gold">💵 ${p.totalEarned || 0} 🪙</span>
            ${p.synergyBonus > 0 ? `<span class="ap-pill">✨ +${Math.round(p.synergyBonus * 100)}%</span>` : ""}
          </div>
          <div class="ap-insp-actions">
            <button type="button" class="ap-btn secondary" data-ap-insp="move">✋ Déplacer</button>
            <button type="button" class="ap-btn danger" data-ap-insp="demolish">🗑️ Démolir (+${refund} 🪙)</button>
          </div>
        `;
        inspectEl.querySelector('[data-ap-insp="close"]').addEventListener("click", () => {
          state.inspectedTarget = null;
          renderInspect(state);
        });
        inspectEl.querySelector('[data-ap-insp="move"]').addEventListener("click", () => actions.startMoveStructure(p.id));
        inspectEl.querySelector('[data-ap-insp="demolish"]').addEventListener("click", () => {
          actions.demolishStructure(p.id);
          state.inspectedTarget = null;
          renderInspect(state);
        });
      } else if (t.kind === "visitor") {
        const v = state.visitors.find((it) => it.uid === t.uid);
        if (!v) {
          state.inspectedTarget = null;
          inspectEl.classList.remove("open");
          if (dockEl) dockEl.classList.add("open");
          return;
        }
        inspectEl.innerHTML = `
          <div class="ap-insp-head">
            <div class="ap-insp-title">${escapeHtml(v.icon)} ${escapeHtml(v.name)}</div>
            <button type="button" class="ap-icon-close" data-ap-insp="close" aria-label="Fermer">✕</button>
          </div>
          <div class="ap-insp-stats">
            <span class="ap-pill">😊 ${Math.round(v.happiness)}%</span>
            <span class="ap-pill">🎡 ${v.visitsLeft} visite(s)</span>
            <span class="ap-pill" style="color:#94a3b8;">🎭 ${escapeHtml(v.actorId)}</span>
          </div>
        `;
        inspectEl.querySelector('[data-ap-insp="close"]').addEventListener("click", () => {
          state.inspectedTarget = null;
          renderInspect(state);
        });
      }
    }

    function tickMinimap() {
      if (minimapState && typeof minimapState.drawMap === "function") {
        minimapState.drawMap();
      }
    }

    function destroy() {
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.remove("ap-hud-active");
      }
      if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
      if (dockEl && dockEl.parentNode) dockEl.parentNode.removeChild(dockEl);
      if (modalOverlay && modalOverlay.parentNode) modalOverlay.parentNode.removeChild(modalOverlay);
      if (minimapOverlay && minimapOverlay.parentNode) minimapOverlay.parentNode.removeChild(minimapOverlay);
      if (inspectEl && inspectEl.parentNode) inspectEl.parentNode.removeChild(inspectEl);
      hudEl = null;
      dockEl = null;
      modalOverlay = null;
      minimapOverlay = null;
      inspectEl = null;
      hudRefs = null;
      dockRefs = null;
      lastHudKey = "";
      lastDockKey = "";
      terrainCanvas = null;
      minimapState = null;
    }

    return {
      ensureDom,
      syncHud,
      renderModal,
      renderMinimap,
      renderInspect,
      tickMinimap,
      destroy,
    };
  }

  A.ui = { createUI };
})();
