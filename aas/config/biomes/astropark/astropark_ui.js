// Interface AstroPark : HUD compact, Modale Construire cartoon, Plan tactile pinch-to-zoom cartoon et Fiche d'inspection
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
      /* ===== HUD supérieur (stats compactes cartoon) ===== */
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
        max-width: calc(100vw - 220px);
        padding: 6px 10px;
        border-radius: 18px;
        background: linear-gradient(180deg, #222d5a 0%, #171e3f 100%);
        border: 3px solid #161326;
        box-shadow: 0 0 0 2px #38f2d4, 0 5px 0 #161326, 0 10px 22px rgba(8, 10, 26, 0.52);
        font-family: "Fredoka", "Nunito", "Trebuchet MS", system-ui, -apple-system, sans-serif;
        color: #f8fafc;
        pointer-events: auto;
        overflow-x: auto;
        scrollbar-width: none;
        touch-action: pan-x;
      }
      #ap-hud::-webkit-scrollbar { display: none; }
      #ap-hud.open { display: flex; }
      body.ap-hud-active #toast {
        top: max(64px, calc(env(safe-area-inset-top, 10px) + 54px));
      }
      .ap-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 12px;
        border-radius: 999px;
        background: #243361;
        border: 2.5px solid #161326;
        box-shadow: 0 3px 0 #161326, inset 0 2px 0 rgba(255, 255, 255, 0.16);
        font-size: 14.5px;
        font-weight: 800;
        white-space: nowrap;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1.5px 0 #161326;
      }
      .ap-pill.gold {
        background: linear-gradient(180deg, #ffe066 0%, #ffb703 100%);
        border-color: #161326;
        color: #161326;
        text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
      }
      .ap-pill-detail { display: inline; }

      /* ===== Modale Construire (style Cartoon) ===== */
      #ap-modal-overlay {
        position: fixed;
        inset: 0;
        z-index: 94;
        display: none;
        align-items: center;
        justify-content: center;
        padding: var(--settings-safe-top, 66px) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(10, 8, 24, 0.72);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        font-family: "Fredoka", "Nunito", "Trebuchet MS", system-ui, -apple-system, sans-serif;
        color: #f8fafc;
        overscroll-behavior: contain;
      }
      #ap-modal-overlay.open { display: flex; }
      #ap-modal-panel {
        width: min(920px, 96vw);
        max-height: 100%;
        display: flex;
        flex-direction: column;
        border-radius: 26px;
        background:
          radial-gradient(rgba(255, 255, 255, 0.05) 1.5px, transparent 1.5px) 0 0 / 12px 12px,
          linear-gradient(160deg, #252f63 0%, #192045 100%);
        border: 3.5px solid #161326;
        box-shadow:
          0 0 0 2.5px #ffd23f,
          7px 9px 0 #0d0a1a,
          0 24px 56px rgba(0, 0, 0, 0.72);
        overflow: hidden;
      }
      .ap-sheet-handle {
        display: none;
        width: 48px;
        height: 6px;
        border-radius: 999px;
        background: #ffd23f;
        border: 2px solid #161326;
        margin: 8px auto 2px;
        flex-shrink: 0;
      }
      .ap-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 15px 20px;
        background: linear-gradient(180deg, #324285 0%, #243068 100%);
        border-bottom: 3.5px solid #161326;
        box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.16);
        flex-shrink: 0;
      }
      .ap-modal-head-info { min-width: 0; flex: 1; }
      .ap-modal-title {
        font-size: 22px;
        font-weight: 900;
        letter-spacing: 0.6px;
        color: #ffd23f;
        text-shadow:
          -1.5px -1.5px 0 #161326,
           1.5px -1.5px 0 #161326,
          -1.5px  1.5px 0 #161326,
           1.5px  1.5px 0 #161326,
           0 3px 0 #161326;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ap-modal-sub {
        font-size: 14px;
        font-weight: 700;
        color: #d6e9ff;
        text-shadow: 0 1.5px 0 #161326;
        margin-top: 2px;
      }
      .ap-modal-head-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .ap-icon-close {
        position: relative;
        overflow: hidden;
        appearance: none;
        font-family: inherit;
        width: 44px;
        height: 44px;
        padding: 0;
        border-radius: 14px;
        border: 3px solid #161326;
        background: #ff5e6c;
        box-shadow: 0 4px 0 #161326;
        color: #ffffff;
        font-size: 19px;
        font-weight: 900;
        text-shadow: 0 1.5px 0 #161326;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        touch-action: manipulation;
        transition: transform 0.09s cubic-bezier(0.2, 0.9, 0.3, 1.3), box-shadow 0.09s ease, filter 0.12s ease;
      }
      .ap-icon-close::before {
        content: "";
        position: absolute;
        top: 2px;
        left: 6px;
        right: 6px;
        height: 34%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.3);
        pointer-events: none;
      }
      .ap-icon-close:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 0 #161326;
        filter: brightness(1.06);
      }
      .ap-icon-close:active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 #161326;
      }
      .ap-tab-toggle {
        position: relative;
        overflow: hidden;
        appearance: none;
        font-family: inherit;
        height: 44px;
        padding: 0 13px;
        border-radius: 14px;
        border: 3px solid #161326;
        background: linear-gradient(180deg, #4f6fd6 0%, #374fa8 100%);
        box-shadow: 0 4px 0 #161326;
        color: #ffffff;
        font-size: 14px;
        font-weight: 900;
        text-shadow: 0 1.5px 0 #161326;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
        flex-shrink: 0;
        white-space: nowrap;
        touch-action: manipulation;
        transition: transform 0.09s cubic-bezier(0.2, 0.9, 0.3, 1.3), box-shadow 0.09s ease, filter 0.12s ease;
      }
      .ap-tab-toggle::before {
        content: "";
        position: absolute;
        top: 2px;
        left: 6px;
        right: 6px;
        height: 34%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.26);
        pointer-events: none;
      }
      .ap-tab-toggle:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 0 #161326;
        filter: brightness(1.06);
      }
      .ap-tab-toggle:active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 #161326;
      }
      .ap-tab-toggle.active {
        background: linear-gradient(180deg, #5fffe6 0%, #2dd4bf 100%);
        color: #161326;
        text-shadow: none;
      }
      .ap-tab-toggle-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 20px;
        height: 20px;
        padding: 0 5px;
        border-radius: 999px;
        background: #ffd23f;
        color: #161326;
        border: 2px solid #161326;
        font-size: 11.5px;
        font-weight: 900;
        text-shadow: none;
        line-height: 1;
      }
      .ap-game-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ap-game-actions .ap-btn-play {
        flex: 1;
      }
      .ap-btn.ap-btn-icon {
        width: 44px;
        min-width: 44px;
        padding: 0;
        flex: 0 0 44px;
      }
      .ap-empty-games {
        padding: 28px 20px;
        border-radius: 20px;
        background: linear-gradient(180deg, #222e5d 0%, #192246 100%);
        border: 3px dashed #6b7ab8;
        box-shadow: 0 4px 0 #161326;
        text-align: center;
        color: #d6e9ff;
      }
      .ap-empty-games-icon {
        font-size: 40px;
        line-height: 1;
        margin-bottom: 10px;
      }
      .ap-empty-games-title {
        font-size: 17px;
        font-weight: 900;
        color: #ffd23f;
        text-shadow: 0 1.5px 0 #161326;
        margin-bottom: 6px;
      }
      .ap-empty-games-desc {
        font-size: 13.5px;
        font-weight: 700;
        line-height: 1.45;
        max-width: 440px;
        margin: 0 auto;
        color: #c7d9f2;
      }

      .ap-cat-bar {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        margin-bottom: 14px;
        overflow-x: auto;
        padding: 2px 2px 6px;
        scrollbar-width: none;
        touch-action: pan-x;
        -webkit-overflow-scrolling: touch;
      }
      .ap-cat-bar::-webkit-scrollbar { display: none; }
      .ap-cat-chip {
        appearance: none;
        font-family: inherit;
        min-height: 40px;
        padding: 7px 15px;
        border-radius: 999px;
        border: 2.5px solid #161326;
        background: #2b3b73;
        box-shadow: 0 3px 0 #161326, inset 0 2px 0 rgba(255, 255, 255, 0.16);
        color: #eef6ff;
        font-size: 14px;
        font-weight: 800;
        text-shadow: 0 1.5px 0 #161326;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        touch-action: manipulation;
        transition: transform 0.09s cubic-bezier(0.2, 0.9, 0.3, 1.3), box-shadow 0.09s ease, background 0.12s ease;
      }
      .ap-cat-chip:hover {
        transform: translateY(-1.5px);
        box-shadow: 0 5px 0 #161326, inset 0 2px 0 rgba(255, 255, 255, 0.2);
      }
      .ap-cat-chip:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 #161326;
      }
      .ap-cat-chip.active {
        background: linear-gradient(180deg, #5fffe6 0%, #2dd4bf 100%);
        color: #161326;
        text-shadow: none;
        box-shadow: 0 4px 0 #161326, inset 0 2px 0 rgba(255, 255, 255, 0.45);
      }

      .ap-modal-body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 16px 20px 22px;
        touch-action: pan-y;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      .ap-struct-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(242px, 1fr));
        gap: 13px;
      }
      .ap-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 13px;
        border-radius: 20px;
        background: linear-gradient(180deg, #2a3970 0%, #1f2a56 100%);
        border: 3px solid #161326;
        box-shadow: 0 5px 0 #161326, inset 0 3px 0 rgba(255, 255, 255, 0.13);
        transition: transform 0.11s cubic-bezier(0.2, 0.9, 0.3, 1.3), box-shadow 0.11s ease;
      }
      .ap-card.unlocked:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 0 2px #ffd23f, 0 7px 0 #161326, inset 0 3px 0 rgba(255, 255, 255, 0.18);
      }
      .ap-card.locked {
        background: linear-gradient(180deg, #21284e 0%, #191e3c 100%);
        opacity: 0.82;
        border-style: dashed;
        border-color: #6b7ab8;
        box-shadow: 0 4px 0 #161326;
      }
      .ap-card-top { display: flex; gap: 11px; align-items: center; }
      .ap-card-meta { min-width: 0; flex: 1; }
      .ap-preview {
        width: 66px;
        height: 66px;
        border-radius: 16px;
        border: 2.5px solid #161326;
        box-shadow: 0 3px 0 #161326, inset 0 2px 6px rgba(255, 255, 255, 0.12);
        background: radial-gradient(circle at 50% 42%, #2c3f7a 0%, #141a38 100%);
        flex-shrink: 0;
      }
      .ap-card-title {
        font-size: 15px;
        font-weight: 900;
        color: #ffffff;
        text-shadow: 0 1.5px 0 #161326;
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        line-height: 1.25;
      }
      .ap-badge {
        font-size: 11.5px;
        font-weight: 900;
        padding: 2px 8px;
        border-radius: 999px;
        border: 2px solid #161326;
        box-shadow: 0 2px 0 #161326;
        background: #38f2d4;
        color: #161326;
        text-shadow: none;
      }
      .ap-badge.size { background: #c4b5fd; color: #161326; }
      .ap-badge.new { background: #ffd23f; color: #161326; }
      .ap-badge.built { background: #4ade80; color: #161326; }
      .ap-card-desc { font-size: 13px; color: #c7d9f2; line-height: 1.35; }
      .ap-card-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 5px 8px;
        font-size: 13px;
        font-weight: 800;
        color: #e6f2ff;
        text-shadow: 0 1.5px 0 #161326;
        margin-top: 5px;
      }
      .ap-req-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: 12px; font-weight: 800; }
      .ap-req-pill {
        padding: 3px 9px;
        border-radius: 999px;
        border: 2px solid #161326;
        box-shadow: 0 2px 0 #161326;
        background: #1b2448;
        color: #dbeafe;
      }
      .ap-req-pill.done { background: #22c55e; color: #161326; }

      .ap-btn {
        position: relative;
        overflow: hidden;
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 42px;
        padding: 8px 15px;
        border-radius: 14px;
        border: 3px solid #161326;
        background: linear-gradient(180deg, #47f7dd 0%, #20c9b0 100%);
        box-shadow: 0 4px 0 #161326;
        color: #161326;
        font-size: 14px;
        font-weight: 900;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.09s cubic-bezier(0.2, 0.9, 0.3, 1.3), box-shadow 0.09s ease, filter 0.12s ease;
      }
      .ap-btn::before {
        content: "";
        position: absolute;
        top: 2px;
        left: 8px;
        right: 8px;
        height: 32%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.3);
        pointer-events: none;
      }
      .ap-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 0 #161326;
        filter: brightness(1.05);
      }
      .ap-btn:active:not(:disabled) {
        transform: translateY(3px);
        box-shadow: 0 1px 0 #161326;
      }
      .ap-btn:disabled {
        opacity: 0.55;
        background: #3b4770;
        color: #cbd5e1;
        box-shadow: 0 2px 0 #161326;
        cursor: not-allowed;
      }
      .ap-btn:disabled::before { display: none; }
      .ap-btn.gold {
        background: linear-gradient(180deg, #ffe066 0%, #ffb703 100%);
        color: #161326;
      }
      .ap-btn.secondary {
        background: linear-gradient(180deg, #4f6fd6 0%, #374fa8 100%);
        color: #ffffff;
        text-shadow: 0 1.5px 0 #161326;
      }
      .ap-btn.danger {
        background: linear-gradient(180deg, #ff7682 0%, #ef4456 100%);
        color: #ffffff;
        text-shadow: 0 1.5px 0 #161326;
      }

      /* ===== Mini-map Plan du Parc (style Cartoon) ===== */
      #ap-minimap-overlay {
        position: fixed;
        inset: 0;
        z-index: 95;
        background: #141936;
        display: none;
        flex-direction: column;
        font-family: "Fredoka", "Nunito", "Trebuchet MS", system-ui, -apple-system, sans-serif;
        color: #eefcff;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
        overscroll-behavior: none;
      }
      #ap-minimap-overlay.open { display: flex; }
      .ap-mm-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: max(10px, env(safe-area-inset-top, 10px)) max(14px, env(safe-area-inset-right, 14px)) 11px max(66px, calc(env(safe-area-inset-left, 12px) + 54px));
        background:
          radial-gradient(rgba(255, 255, 255, 0.05) 1.4px, transparent 1.4px) 0 0 / 12px 12px,
          linear-gradient(180deg, #324285 0%, #232f66 100%);
        border-bottom: 3.5px solid #161326;
        box-shadow: 0 4px 0 rgba(13, 10, 26, 0.55), inset 0 3px 0 rgba(255, 255, 255, 0.14);
        flex-shrink: 0;
        z-index: 2;
      }
      .ap-mm-title {
        font-size: 18px;
        font-weight: 900;
        letter-spacing: 0.4px;
        color: #ffd23f;
        text-shadow:
          -1.5px -1.5px 0 #161326,
           1.5px -1.5px 0 #161326,
          -1.5px  1.5px 0 #161326,
           1.5px  1.5px 0 #161326,
           0 3px 0 #161326;
        min-width: 0;
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ap-mm-top-right {
        display: flex;
        align-items: center;
        gap: 9px;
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
        cursor: grab;
        touch-action: none;
      }
      .ap-mm-canvas.dragging {
        cursor: grabbing;
      }
      .ap-mm-legend {
        position: absolute;
        top: 12px;
        left: 12px;
        max-width: calc(100% - 24px);
        pointer-events: none;
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .ap-mm-legend.collapsed { display: none; }
      .ap-legend-chip {
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(29, 39, 82, 0.94);
        border: 2.5px solid #161326;
        box-shadow: 0 3px 0 #161326, inset 0 2px 0 rgba(255, 255, 255, 0.14);
        font-size: 12px;
        font-weight: 800;
        color: #eef6ff;
        text-shadow: 0 1.5px 0 #161326;
      }
      .ap-mm-bottombar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px max(16px, env(safe-area-inset-right, 16px)) max(13px, env(safe-area-inset-bottom, 13px)) max(16px, env(safe-area-inset-left, 16px));
        background:
          radial-gradient(rgba(255, 255, 255, 0.05) 1.4px, transparent 1.4px) 0 0 / 12px 12px,
          linear-gradient(180deg, #283670 0%, #1b244e 100%);
        border-top: 3.5px solid #161326;
        box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.14);
        flex-shrink: 0;
        z-index: 2;
      }
      .ap-mm-status {
        font-size: 14px;
        font-weight: 800;
        flex: 1;
        min-width: 200px;
        line-height: 1.3;
        text-shadow: 0 1.5px 0 #161326;
      }
      .ap-mm-status.ok { color: #5fffe6; }
      .ap-mm-status.err { color: #ff8a95; }
      .ap-mm-status.info { color: #c7e6ff; }
      .ap-mm-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
        align-items: center;
      }

      /* ===== Fiche d'inspection (style Cartoon) ===== */
      #ap-inspect-card {
        position: fixed;
        bottom: max(16px, env(safe-area-inset-bottom, 16px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 46;
        display: none;
        width: min(440px, calc(100vw - 24px));
        padding: 14px 16px;
        border-radius: 22px;
        background:
          radial-gradient(rgba(255, 255, 255, 0.05) 1.4px, transparent 1.4px) 0 0 / 12px 12px,
          linear-gradient(160deg, #28356e 0%, #1a224a 100%);
        border: 3.5px solid #161326;
        box-shadow: 0 0 0 2px #38f2d4, 5px 7px 0 #0d0a1a, 0 16px 36px rgba(0, 0, 0, 0.6);
        font-family: "Fredoka", "Nunito", "Trebuchet MS", system-ui, -apple-system, sans-serif;
        color: #f8fafc;
        pointer-events: auto;
      }
      #ap-inspect-card.open { display: block; }
      .ap-insp-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
      }
      .ap-insp-title {
        font-size: 18px;
        font-weight: 900;
        color: #ffd23f;
        text-shadow: 0 2px 0 #161326;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ap-insp-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 11px;
      }
      .ap-insp-actions {
        display: flex;
        gap: 9px;
      }
      .ap-insp-actions .ap-btn { flex: 1; }

      /* ===== Adaptations Mobiles (Portrait & petits écrans) ===== */
      @media (max-width: 760px) {
        #ap-hud {
          left: max(64px, calc(env(safe-area-inset-left, 12px) + 52px));
          right: auto;
          transform: none;
          max-width: calc(100vw - max(156px, env(safe-area-inset-left, 12px) + env(safe-area-inset-right, 10px) + 138px));
          justify-content: flex-start;
          padding: 5px 7px;
          gap: 5px;
          border-radius: 14px;
        }
        .ap-pill {
          padding: 4px 8px;
          font-size: 12px;
        }
        .ap-pill-detail { display: none; }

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
          border-radius: 26px 26px 0 0;
          border-left: none;
          border-right: none;
          border-bottom: none;
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
        .ap-sheet-handle { display: block; }
        .ap-modal-head { padding: 9px 14px 11px; gap: 8px; }
        .ap-modal-head-right { gap: 6px; }
        .ap-tab-toggle { height: 40px; padding: 0 10px; font-size: 13px; }
        .ap-tab-toggle-label { display: none; }
        .ap-icon-close { width: 40px; height: 40px; }
        .ap-modal-title { font-size: 17px; }
        .ap-modal-sub { display: none; }
        .ap-modal-body { padding: 12px 12px 18px; }
        .ap-struct-grid { grid-template-columns: 1fr; gap: 11px; }
        .ap-card .ap-btn { width: 100%; min-height: 44px; font-size: 14px; }
        .ap-card .ap-btn.ap-btn-icon { width: 44px; }

        /* Mini-map barre du bas ergonomique pouce */
        .ap-mm-title { font-size: 15.5px; }
        .ap-mm-bottombar {
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
          padding: 10px 12px max(12px, env(safe-area-inset-bottom, 12px));
        }
        .ap-mm-status { min-width: 0; font-size: 13px; }
        .ap-mm-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          width: 100%;
        }
        .ap-mm-actions .ap-btn { flex: 1 1 auto; min-height: 45px; }
        .ap-mm-actions .ap-btn.gold { flex: 1 1 100%; min-height: 48px; font-size: 14.5px; }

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
        .ap-modal-body { padding: 10px 14px 12px; }
        .ap-struct-grid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
        .ap-mm-bottombar {
          flex-direction: row;
          align-items: center;
          padding: 8px 12px max(9px, env(safe-area-inset-bottom, 9px));
        }
        .ap-mm-actions .ap-btn.gold { flex: 0 1 auto; min-height: 42px; }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createUI(actions) {
    injectStyles();

    let hudEl = null;
    let modalOverlay = null;
    let minimapOverlay = null;
    let inspectEl = null;
    let terrainCanvas = null;
    let minimapState = null;
    let savedMinimapView = { camX: null, camY: null, viewScale: null, defaultScale: null };

    // Cache DOM HUD pour éviter les reconstructions à 60 FPS
    let hudRefs = null;
    let lastHudKey = "";

    function ensureDom() {
      if (typeof document === "undefined") return;
      if (!hudEl) {
        hudEl = document.createElement("div");
        hudEl.id = "ap-hud";
        hudEl.innerHTML = `
          <span class="ap-pill gold" data-ap-ref="credits">🪙 0</span>
          <span class="ap-pill" data-ap-ref="visitors">👥 0</span>
          <span class="ap-pill" data-ap-ref="happiness">😊 0%</span>
        `;
        hudRefs = {
          credits: hudEl.querySelector('[data-ap-ref="credits"]'),
          visitors: hudEl.querySelector('[data-ap-ref="visitors"]'),
          happiness: hudEl.querySelector('[data-ap-ref="happiness"]'),
        };
        document.body.appendChild(hudEl);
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
        [
          "pointerdown", "pointermove", "pointerup", "pointercancel",
          "mousedown", "mousemove", "mouseup",
          "touchstart", "touchmove", "touchend", "touchcancel",
          "wheel",
        ].forEach((evt) => {
          minimapOverlay.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
        });
        ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
          minimapOverlay.addEventListener(evt, (e) => {
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
          }, { passive: false });
        });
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
      if (!hudEl) return;

      const hidden = Boolean(state.modalOpen || state.minimapOpen);
      hudEl.classList.toggle("open", !hidden);
      if (document.body) document.body.classList.toggle("ap-hud-active", !hidden);
      if (hidden) return;

      const credits = Math.floor(state.credits);
      const visCount = state.visitors.length;
      const visitedActors = state.visitedActorIds.size;
      const totalActors = env && typeof env.getAllActors === "function" ? env.getAllActors().length : 0;
      const happiness = Math.round(state.happiness);

      const hudKey = `${credits}|${visCount}|${visitedActors}|${totalActors}|${happiness}`;
      if (hudKey !== lastHudKey && hudRefs) {
        lastHudKey = hudKey;
        hudRefs.credits.textContent = `🪙 ${credits}`;
        hudRefs.visitors.innerHTML = `👥 ${visCount}<span class="ap-pill-detail"> (${visitedActors}/${totalActors || "?"})</span>`;
        hudRefs.happiness.textContent = `😊 ${happiness}%`;
      }
    }

    function drawGameSkinPreview(canvas, game, timeSec) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, "#24345c");
      bg.addColorStop(1, "#10162b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const skin = game && game.skin && typeof game.skin === "object" ? game.skin : null;
      const av = typeof window !== "undefined" ? window.AssemblageVisuals : null;
      let drawn = false;

      if (skin && av) {
        if (skin.sheetId && typeof av.getSpriteSheet === "function") {
          const entry = av.getSpriteSheet(skin.sheetId);
          if (entry && entry.img && entry.meta && Array.isArray(entry.meta.frames) && entry.meta.frames.length > 0) {
            let idx = 0;
            if (skin.frameId && entry.frameIndexById && entry.frameIndexById.has(String(skin.frameId))) {
              idx = entry.frameIndexById.get(String(skin.frameId));
            }
            const fr = entry.meta.frames[idx] || entry.meta.frames[0];
            if (fr) {
              const fw = Math.max(1, Number(fr.w || 1));
              const fh = Math.max(1, Number(fr.h || 1));
              const pad = 8;
              const scale = Math.min((w - pad) / fw, (h - pad) / fh);
              const dw = fw * scale;
              const dh = fh * scale;
              ctx.drawImage(entry.img, fr.x, fr.y, fw, fh, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
              drawn = true;
            }
          } else if (typeof av.ensureSpriteSheet === "function") {
            const p = av.ensureSpriteSheet(skin.sheetId);
            if (p && typeof p.then === "function") {
              p.then(() => {
                if (canvas.isConnected) drawGameSkinPreview(canvas, game, timeSec);
              }).catch(() => {});
            }
          }
        }
        if (!drawn && skin.animationId && typeof av.drawAnimation === "function") {
          if (typeof av.ensureAnimation === "function") av.ensureAnimation(skin.animationId);
          av.drawAnimation(ctx, skin.animationId, w * 0.5, h * 0.54, timeSec || 0, {
            scale: 0.82,
            tint: skin.tint || "#6be5b8",
            alpha: 1,
          });
          drawn = true;
        } else if (!drawn && skin.visualId && typeof av.drawVisual === "function") {
          if (typeof av.ensureVisual === "function") av.ensureVisual(skin.visualId);
          av.drawVisual(ctx, skin.visualId, w * 0.5, h * 0.54, {
            scale: 0.82,
            tint: skin.tint || "#6be5b8",
            alpha: 1,
          });
          drawn = true;
        }
      }

      if (!drawn) {
        ctx.save();
        ctx.font = "42px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(String((game && game.icon) || "🕹️"), w * 0.5, h * 0.52);
        ctx.restore();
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
      const savedGames = Array.isArray(state.savedGames) ? state.savedGames : [];
      const isGamesTab = state.modalTab === "games";

      let titleHtml = "";
      let subHtml = "";
      let bodyHtml = "";

      if (isGamesTab) {
        titleHtml = "🕹️ Jeux — AstroPark";
        subHtml = savedGames.length > 0
          ? `🎡 ${savedGames.length} mini-jeu${savedGames.length > 1 ? "x" : ""} importé${savedGames.length > 1 ? "s" : ""} depuis l'Esplanade`
          : "🎡 Sélectionne un mini-jeu depuis l'Esplanade (bulle 🎡 sur l'alien)";

        if (savedGames.length === 0) {
          bodyHtml = `
            <div class="ap-empty-games">
              <div class="ap-empty-games-icon">🎡</div>
              <div class="ap-empty-games-title">Aucun jeu dans le menu annexe</div>
              <div class="ap-empty-games-desc">
                Place-toi sur un jeu de l'Esplanade, clique sur l'alien puis sur la bulle <strong>🎡</strong> pour envoyer le mini-jeu et son skin ici.
              </div>
            </div>
          `;
        } else {
          const gameCardsHtml = savedGames.map((g) => {
            const gKey = String(g.gameKey || g.minigamePath || "");
            const structId = (A.tech && typeof A.tech.makeMiniGameStructId === "function")
              ? A.tech.makeMiniGameStructId(gKey)
              : `minigd:${gKey}`;
            const def = A.tech ? A.tech.getStructureById(structId) : null;
            const cost = def ? def.cost : 60;
            const income = def ? def.income : 22;
            const sizeBadge = (def && def.size) || "M";
            const count = state.tech.builtCounts[structId] || 0;
            const canAfford = state.credits >= cost;
            const gIcon = String(g.icon || "🕹️");
            const gName = String(g.name || g.minigamePath || "Mini-jeu");
            return `
              <div class="ap-card unlocked">
                <div class="ap-card-top">
                  <canvas class="ap-preview" width="96" height="96" data-ap-game-preview="${escapeHtml(gKey)}"></canvas>
                  <div class="ap-card-meta">
                    <div class="ap-card-title">
                      <span>${escapeHtml(gIcon)} ${escapeHtml(gName)}</span>
                      <span class="ap-badge size">${escapeHtml(sizeBadge)}</span>
                      ${count > 0 ? `<span class="ap-badge built">×${count}</span>` : ""}
                    </div>
                    <div class="ap-card-stats">
                      <span>🪙 ${cost}</span>
                      <span>💵 +${income}</span>
                      <span>🎡 Esplanade</span>
                    </div>
                  </div>
                </div>
                <div class="ap-game-actions">
                  <button type="button" class="ap-btn ap-btn-play ${canAfford ? "gold" : ""}" data-ap-pick="${escapeHtml(structId)}" ${canAfford ? "" : "disabled"}>
                    ${canAfford ? `Placer (-${cost} 🪙)` : `🪙 ${cost}`}
                  </button>
                  <button type="button" class="ap-btn secondary ap-btn-icon" data-ap-game-play="${escapeHtml(gKey)}" title="Jouer à ${escapeHtml(gName)}" aria-label="Jouer à ${escapeHtml(gName)}">🕹️</button>
                  <button type="button" class="ap-btn danger ap-btn-icon" data-ap-game-remove="${escapeHtml(gKey)}" title="Retirer de la liste" aria-label="Retirer ${escapeHtml(gName)}">✕</button>
                </div>
              </div>
            `;
          }).join("");
          bodyHtml = `<div class="ap-struct-grid">${gameCardsHtml}</div>`;
        }
      } else {
        titleHtml = "🏗️ Construire — AstroPark";
        subHtml = `🎡 ${builtCount}/${structures.length} construites • 🔓 ${unlockedCount}/${structures.length} débloquées`;

        const cats = A.tech ? A.tech.CATEGORY_LABELS : { all: "Tout" };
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
          const sizeBadge = s.size || "M";
          return `
            <div class="ap-card unlocked">
              <div class="ap-card-top">
                <canvas class="ap-preview" width="96" height="96" data-ap-preview="${escapeHtml(s.id)}"></canvas>
                <div class="ap-card-meta">
                  <div class="ap-card-title">
                    <span>${escapeHtml(s.icon)} ${escapeHtml(s.name)}</span>
                    <span class="ap-badge size">${escapeHtml(sizeBadge)}</span>
                    ${isNew ? `<span class="ap-badge new">✨</span>` : ""}
                    ${count > 0 ? `<span class="ap-badge built">×${count}</span>` : ""}
                  </div>
                  <div class="ap-card-stats">
                    <span>🪙 ${s.cost}</span>
                    <span>💵 +${s.income}</span>
                    ${s.passiveIncome > 0 ? `<span>⚙️ +${s.passiveIncome}</span>` : ""}
                    ${s.auraBonus > 0 ? `<span>✨ +${Math.round(s.auraBonus * 100)}%</span>` : ""}
                    ${nextUses > 0 ? `<span>🔓 +${nextUses}</span>` : ""}
                  </div>
                </div>
              </div>
              <button type="button" class="ap-btn ${canAfford ? "gold" : ""}" data-ap-pick="${escapeHtml(s.id)}" ${canAfford ? "" : "disabled"}>
                ${canAfford ? `Placer (-${s.cost} 🪙)` : `🪙 ${s.cost}`}
              </button>
            </div>
          `;
        }).join("");

        const lockedHtml = lockedPreview.map((s) => {
          const prog = A.tech.getUnlockProgress(state.tech, s.id);
          const reqPills = prog.reqs.map((r) =>
            `<span class="ap-req-pill ${r.done ? "done" : ""}">${r.done ? "✅" : "🔒"} ${escapeHtml(r.el.icon)} ${escapeHtml(r.el.name)}</span>`
          ).join(" <span>+</span> ");
          const sizeBadge = s.size || "M";
          return `
            <div class="ap-card locked">
              <div class="ap-card-top">
                <canvas class="ap-preview" width="96" height="96" data-ap-preview="${escapeHtml(s.id)}"></canvas>
                <div class="ap-card-meta">
                  <div class="ap-card-title">
                    <span>🔒 ${escapeHtml(s.icon)} ${escapeHtml(s.name)}</span>
                    <span class="ap-badge size">${escapeHtml(sizeBadge)}</span>
                  </div>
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
      }

      modalOverlay.innerHTML = `
        <div id="ap-modal-panel" role="dialog" aria-modal="true" aria-label="${isGamesTab ? "Jeux AstroPark" : "Construire AstroPark"}">
          <div class="ap-sheet-handle" aria-hidden="true"></div>
          <div class="ap-modal-head">
            <div class="ap-modal-head-info">
              <div class="ap-modal-title">${titleHtml}</div>
              <div class="ap-modal-sub">${subHtml}</div>
            </div>
            <div class="ap-modal-head-right">
              <span class="ap-pill gold">🪙 ${Math.floor(state.credits)}</span>
              <button type="button" class="ap-tab-toggle ${isGamesTab ? "active" : ""}" id="ap-modal-tab-toggle" aria-label="${isGamesTab ? "Basculer vers Construire" : "Basculer vers le menu de sélection de jeux"}" title="${isGamesTab ? "Revenir au menu Construire" : "Menu de sélection de jeux"}">
                <span>${isGamesTab ? "🏗️" : "🕹️"}</span><span class="ap-tab-toggle-label">${isGamesTab ? "Construire" : "Jeux"}</span>${!isGamesTab && savedGames.length > 0 ? `<span class="ap-tab-toggle-count">${savedGames.length}</span>` : ""}
              </button>
              <button type="button" class="ap-icon-close" id="ap-modal-close" aria-label="Fermer">✕</button>
            </div>
          </div>
          <div class="ap-modal-body">${bodyHtml}</div>
        </div>
      `;

      const tabToggleBtn = modalOverlay.querySelector("#ap-modal-tab-toggle");
      if (tabToggleBtn) {
        tabToggleBtn.addEventListener("click", () => {
          actions.setModalTab(isGamesTab ? "build" : "games");
        });
      }

      const closeBtn = modalOverlay.querySelector("#ap-modal-close");
      if (closeBtn) closeBtn.addEventListener("click", () => actions.closeModal());

      if (isGamesTab) {
        const gamesByKey = new Map();
        for (const g of savedGames) {
          const k = String(g.gameKey || g.minigamePath || "");
          if (k) gamesByKey.set(k, g);
        }
        modalOverlay.querySelectorAll("canvas[data-ap-game-preview]").forEach((cv) => {
          const gKey = cv.getAttribute("data-ap-game-preview");
          const g = gamesByKey.get(gKey);
          if (g) drawGameSkinPreview(cv, g, timeSec || 0);
        });
        modalOverlay.querySelectorAll("[data-ap-pick]").forEach((btn) => {
          btn.addEventListener("click", () => actions.selectStructureForPlacement(btn.getAttribute("data-ap-pick")));
        });
        modalOverlay.querySelectorAll("[data-ap-game-play]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (typeof actions.launchSavedGame === "function") {
              actions.launchSavedGame(btn.getAttribute("data-ap-game-play"));
            }
          });
        });
        modalOverlay.querySelectorAll("[data-ap-game-remove]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (typeof actions.removeSavedGame === "function") {
              actions.removeSavedGame(btn.getAttribute("data-ap-game-remove"));
            }
          });
        });
      } else {
        modalOverlay.querySelectorAll("canvas[data-ap-preview]").forEach((cv) => {
          const sid = cv.getAttribute("data-ap-preview");
          const s = A.tech.getStructureById(sid);
          if (s && A.map) A.map.drawStructurePreview(cv, s, timeSec || 0);
        });

        modalOverlay.querySelectorAll("[data-ap-cat]").forEach((btn) => {
          btn.addEventListener("click", () => actions.setModalCategory(btn.getAttribute("data-ap-cat")));
        });
        modalOverlay.querySelectorAll("[data-ap-pick]").forEach((btn) => {
          btn.addEventListener("click", () => actions.selectStructureForPlacement(btn.getAttribute("data-ap-pick")));
        });
      }
    }

    function renderMinimap(state, env) {
      ensureDom();
      if (!minimapOverlay) return;
      const wasOpen = Boolean(minimapState);
      if (minimapState && typeof minimapState.cleanup === "function") {
        minimapState.cleanup();
      }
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

      const ALIEN_FOCUS_RADIUS = 520;
      const preserveView = wasOpen && savedMinimapView.viewScale !== null;
      let camX = preserveView && savedMinimapView.camX !== null ? savedMinimapView.camX : (Number(alien.x) || 0);
      let camY = preserveView && savedMinimapView.camY !== null ? savedMinimapView.camY : (Number(alien.y) || 0);
      let viewScale = preserveView ? savedMinimapView.viewScale : 0.45;
      let defaultScale = preserveView && savedMinimapView.defaultScale !== null ? savedMinimapView.defaultScale : 0.45;
      let minScale = 0.08;
      let maxScale = 1.5;
      let viewW = 1;
      let viewH = 1;
      let viewDpr = 1;
      let initialized = preserveView;
      let ghost = initialGhost;
      let selectedId = "";
      let validation = null;
      let confirmBtnRef = null;
      let rafId = 0;

      function persistView() {
        savedMinimapView.camX = camX;
        savedMinimapView.camY = camY;
        savedMinimapView.viewScale = viewScale;
        savedMinimapView.defaultScale = defaultScale;
      }

      function clampCamera() {
        const halfWorldW = (viewW * 0.5) / viewScale;
        const halfWorldH = (viewH * 0.5) / viewScale;
        const margin = 220;
        const maxPanX = Math.max(0, mapRadiusPx + margin - halfWorldW);
        const maxPanY = Math.max(0, mapRadiusPx + margin - halfWorldH);
        camX = A.map.clamp(camX, -maxPanX, maxPanX);
        camY = A.map.clamp(camY, -maxPanY, maxPanY);
      }

      function resizeCanvas() {
        const rect = canvasEl.getBoundingClientRect();
        const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        const cw = Math.max(1, Math.round(w * dpr));
        const ch = Math.max(1, Math.round(h * dpr));
        viewW = w;
        viewH = h;
        viewDpr = dpr;
        if (canvasEl.width !== cw) canvasEl.width = cw;
        if (canvasEl.height !== ch) canvasEl.height = ch;
        const fitScale = (Math.min(w, h) * 0.88) / (mapRadiusPx * 2);
        minScale = Math.max(0.06, fitScale * 0.78);
        maxScale = 1.5;
        const focusScale = Math.min(w, h) / (ALIEN_FOCUS_RADIUS * 2);
        defaultScale = A.map.clamp(focusScale, Math.max(minScale, 0.28), Math.min(maxScale, 0.85));
        if (!initialized) {
          viewScale = A.map.clamp(defaultScale, minScale, maxScale);
          if (w > 1 && h > 1) {
            initialized = true;
          }
        } else {
          viewScale = A.map.clamp(viewScale, minScale, maxScale);
        }
        clampCamera();
        persistView();
      }

      function screenToWorld(sx, sy) {
        return {
          x: camX + (sx - viewW * 0.5) / viewScale,
          y: camY + (sy - viewH * 0.5) / viewScale,
        };
      }

      function getLocalCoords(clientX, clientY) {
        const rect = canvasEl.getBoundingClientRect();
        return {
          sx: clientX - rect.left,
          sy: clientY - rect.top,
        };
      }

      function scheduleDraw() {
        if (rafId || !state.minimapOpen) return;
        const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 0);
        rafId = raf(() => {
          rafId = 0;
          drawMap();
        });
      }

      function zoomAtScreenPoint(sx, sy, factor) {
        if (!Number.isFinite(factor) || factor <= 0) return;
        const worldBefore = screenToWorld(sx, sy);
        const nextScale = A.map.clamp(viewScale * factor, minScale, maxScale);
        if (nextScale === viewScale) return;
        viewScale = nextScale;
        camX = worldBefore.x - (sx - viewW * 0.5) / viewScale;
        camY = worldBefore.y - (sy - viewH * 0.5) / viewScale;
        clampCamera();
        persistView();
        scheduleDraw();
      }

      function updateGhostFooterStatus() {
        if (!ghost || !ghost.structDef) return;
        validation = A.map.validatePlacement(ghost.x, ghost.y, ghost.structDef, state, ghost.id || null);
        const canAfford = state.minimapMode === "move" || state.credits >= ghost.structDef.cost;
        statusEl.className = `ap-mm-status ${validation.valid && canAfford ? "ok" : "err"}`;
        statusEl.textContent = !canAfford
          ? `Crédits insuffisants (${Math.floor(state.credits)} / ${ghost.structDef.cost} 🪙)`
          : `${validation.reason} • Touchez le plan pour placer`;
        if (confirmBtnRef) {
          confirmBtnRef.disabled = !(validation.valid && canAfford);
        }
      }

      function refreshFooter() {
        actionsEl.innerHTML = "";
        confirmBtnRef = null;
        if (ghost && ghost.structDef) {
          const btnConfirm = document.createElement("button");
          btnConfirm.type = "button";
          btnConfirm.className = "ap-btn gold";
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
          confirmBtnRef = btnConfirm;
          updateGhostFooterStatus();

          if (state.minimapMode === "place") {
            const btnOther = document.createElement("button");
            btnOther.type = "button";
            btnOther.className = "ap-btn secondary";
            btnOther.textContent = "← Autre";
            btnOther.addEventListener("click", () => {
              const targetTab = ghost && ghost.structDef && ghost.structDef.isMiniGame ? "games" : "build";
              actions.closeMinimap();
              actions.openModal(targetTab);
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
              scheduleDraw();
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
        const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        const cw = Math.max(1, Math.round(w * dpr));
        const ch = Math.max(1, Math.round(h * dpr));
        if (canvasEl.width !== cw || canvasEl.height !== ch || viewW !== w || viewH !== h || viewDpr !== dpr) {
          resizeCanvas();
        }

        mctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);
        mctx.fillStyle = "#0d1026";
        mctx.fillRect(0, 0, viewW, viewH);

        mctx.save();
        mctx.translate(viewW * 0.5, viewH * 0.5);
        mctx.scale(viewScale, viewScale);
        mctx.translate(-camX, -camY);

        if (terrainCanvas) {
          mctx.drawImage(terrainCanvas, -mapRadiusPx, -mapRadiusPx, mapRadiusPx * 2, mapRadiusPx * 2);
        }

        // Grille légère de repère sci-fi
        mctx.strokeStyle = "rgba(56, 242, 212, 0.12)";
        mctx.lineWidth = 1.2 / viewScale;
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
        mctx.fillStyle = "rgba(56, 242, 212, 0.10)";
        mctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
        mctx.lineWidth = 2.5 / viewScale;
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

        // Visiteurs en temps réel (pastilles cartoon cerclées)
        for (const v of state.visitors) {
          mctx.fillStyle = v.tint || "#38f2d4";
          mctx.strokeStyle = "#14182b";
          mctx.lineWidth = 2 / viewScale;
          mctx.beginPath();
          mctx.arc(v.x, v.y, 11, 0, Math.PI * 2);
          mctx.fill();
          mctx.stroke();
        }

        // Alien
        const curAlien = env && env.alien ? env.alien : alien;
        if (curAlien) {
          mctx.fillStyle = "#38f2d4";
          mctx.strokeStyle = "#14182b";
          mctx.lineWidth = 3 / viewScale;
          mctx.beginPath();
          mctx.arc(curAlien.x, curAlien.y, 16, 0, Math.PI * 2);
          mctx.fill();
          mctx.stroke();
          mctx.strokeStyle = "#ffffff";
          mctx.lineWidth = 2 / viewScale;
          mctx.beginPath();
          mctx.arc(curAlien.x, curAlien.y, 12, 0, Math.PI * 2);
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

      function handleTapAt(sx, sy, isTouch) {
        const w = screenToWorld(sx, sy);
        if (ghost && ghost.structDef) {
          ghost.x = Math.round(A.map.clamp(w.x, -mapRadiusPx, mapRadiusPx));
          ghost.y = Math.round(A.map.clamp(w.y, -mapRadiusPx, mapRadiusPx));
          updateGhostFooterStatus();
          scheduleDraw();
          return;
        }
        const minHitWorld = (isTouch ? 34 : 20) / viewScale;
        let bestHit = null;
        let bestDist = Infinity;
        for (const p of state.placements) {
          const hitRadius = Math.max((p.radius || 46) * 1.15, minHitWorld);
          const dist = Math.hypot(w.x - p.x, w.y - p.y);
          if (dist <= hitRadius && dist < bestDist) {
            bestDist = dist;
            bestHit = p;
          }
        }
        selectedId = bestHit ? bestHit.id : "";
        refreshFooter();
        scheduleDraw();
      }

      // ===== Tactile natif (TouchEvents) : Pinch-to-zoom focalisé + Pan + Drag fantôme + Tap =====
      const TOUCH_MOVE_THRESH = 10;
      const touchState = {
        mode: "", // "" | "pan" | "ghost" | "pinch"
        touchId: null,
        pinchId0: null,
        pinchId1: null,
        startSX: 0,
        startSY: 0,
        lastSX: 0,
        lastSY: 0,
        ghostStartX: 0,
        ghostStartY: 0,
        moved: false,
        hadPinch: false,
        postPinchPending: false,
        pinchLastDist: 0,
        pinchLastMidX: 0,
        pinchLastMidY: 0,
      };

      function findTouchById(touchList, id) {
        if (!touchList || id === null || id === undefined) return null;
        for (let i = 0; i < touchList.length; i++) {
          if (touchList[i].identifier === id) return touchList[i];
        }
        return null;
      }

      function beginTouchPinch(t0, t1) {
        if (!t0 || !t1) return;
        if (touchState.mode === "ghost" && !touchState.moved && ghost) {
          ghost.x = touchState.ghostStartX;
          ghost.y = touchState.ghostStartY;
          updateGhostFooterStatus();
          scheduleDraw();
        }
        const p0 = getLocalCoords(t0.clientX, t0.clientY);
        const p1 = getLocalCoords(t1.clientX, t1.clientY);
        const dist = Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy);
        touchState.mode = "pinch";
        touchState.touchId = null;
        touchState.pinchId0 = t0.identifier;
        touchState.pinchId1 = t1.identifier;
        touchState.moved = true;
        touchState.hadPinch = true;
        touchState.postPinchPending = false;
        touchState.pinchLastDist = Math.max(12, dist);
        touchState.pinchLastMidX = (p0.sx + p1.sx) * 0.5;
        touchState.pinchLastMidY = (p0.sy + p1.sy) * 0.5;
      }

      function resetTouchState() {
        touchState.mode = "";
        touchState.touchId = null;
        touchState.pinchId0 = null;
        touchState.pinchId1 = null;
        touchState.moved = false;
        touchState.hadPinch = false;
        touchState.postPinchPending = false;
      }

      canvasEl.addEventListener("touchstart", (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        if (!e.touches || e.touches.length === 0) return;

        if (e.touches.length >= 2) {
          beginTouchPinch(e.touches[0], e.touches[1]);
          return;
        }

        const t = e.touches[0];
        const { sx, sy } = getLocalCoords(t.clientX, t.clientY);
        const w = screenToWorld(sx, sy);
        touchState.touchId = t.identifier;
        touchState.pinchId0 = null;
        touchState.pinchId1 = null;
        touchState.startSX = sx;
        touchState.startSY = sy;
        touchState.lastSX = sx;
        touchState.lastSY = sy;
        touchState.moved = false;
        touchState.hadPinch = false;
        touchState.postPinchPending = false;

        const grabWorldRadius = ghost && ghost.structDef
          ? Math.max(ghost.structDef.radius * 1.15, 36 / viewScale)
          : 0;
        if (ghost && ghost.structDef && Math.hypot(w.x - ghost.x, w.y - ghost.y) <= grabWorldRadius) {
          touchState.mode = "ghost";
          touchState.ghostStartX = ghost.x;
          touchState.ghostStartY = ghost.y;
        } else {
          touchState.mode = "pan";
        }
      }, { passive: false });

      canvasEl.addEventListener("touchmove", (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        if (!e.touches || e.touches.length === 0) return;

        if (e.touches.length >= 2) {
          if (touchState.mode !== "pinch") {
            beginTouchPinch(e.touches[0], e.touches[1]);
            return;
          }
          const t0 = findTouchById(e.touches, touchState.pinchId0);
          const t1 = findTouchById(e.touches, touchState.pinchId1);
          if (!t0 || !t1) {
            beginTouchPinch(e.touches[0], e.touches[1]);
            return;
          }
          const p0 = getLocalCoords(t0.clientX, t0.clientY);
          const p1 = getLocalCoords(t1.clientX, t1.clientY);
          const dist = Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy);
          const midX = (p0.sx + p1.sx) * 0.5;
          const midY = (p0.sy + p1.sy) * 0.5;

          const worldAtPrevMid = screenToWorld(touchState.pinchLastMidX, touchState.pinchLastMidY);
          if (dist >= 12 && touchState.pinchLastDist >= 12) {
            viewScale = A.map.clamp(viewScale * (dist / touchState.pinchLastDist), minScale, maxScale);
          }
          camX = worldAtPrevMid.x - (midX - viewW * 0.5) / viewScale;
          camY = worldAtPrevMid.y - (midY - viewH * 0.5) / viewScale;
          clampCamera();
          touchState.pinchLastDist = Math.max(12, dist);
          touchState.pinchLastMidX = midX;
          touchState.pinchLastMidY = midY;
          persistView();
          scheduleDraw();
          return;
        }

        if (!touchState.mode || touchState.mode === "pinch") return;
        const t = findTouchById(e.touches, touchState.touchId) || e.touches[0];
        const { sx, sy } = getLocalCoords(t.clientX, t.clientY);
        if (t.identifier !== touchState.touchId) {
          touchState.touchId = t.identifier;
          touchState.startSX = sx;
          touchState.startSY = sy;
          touchState.lastSX = sx;
          touchState.lastSY = sy;
          return;
        }

        if (touchState.postPinchPending) {
          if (Math.hypot(sx - touchState.startSX, sy - touchState.startSY) <= TOUCH_MOVE_THRESH) return;
          touchState.postPinchPending = false;
          touchState.lastSX = sx;
          touchState.lastSY = sy;
          return;
        }

        if (!touchState.moved) {
          if (Math.hypot(sx - touchState.startSX, sy - touchState.startSY) <= TOUCH_MOVE_THRESH) return;
          touchState.moved = true;
          if (touchState.mode === "pan") {
            touchState.lastSX = sx;
            touchState.lastSY = sy;
            return;
          }
        }

        if (touchState.mode === "ghost" && ghost) {
          ghost.x = Math.round(A.map.clamp(touchState.ghostStartX + (sx - touchState.startSX) / viewScale, -mapRadiusPx, mapRadiusPx));
          ghost.y = Math.round(A.map.clamp(touchState.ghostStartY + (sy - touchState.startSY) / viewScale, -mapRadiusPx, mapRadiusPx));
          updateGhostFooterStatus();
          scheduleDraw();
        } else if (touchState.mode === "pan") {
          camX -= (sx - touchState.lastSX) / viewScale;
          camY -= (sy - touchState.lastSY) / viewScale;
          clampCamera();
          persistView();
          scheduleDraw();
        }
        touchState.lastSX = sx;
        touchState.lastSY = sy;
      }, { passive: false });

      function handleTouchEnd(e, cancelled) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        const remainingCount = e.touches ? e.touches.length : 0;

        if (remainingCount >= 2) {
          const t0 = findTouchById(e.touches, touchState.pinchId0);
          const t1 = findTouchById(e.touches, touchState.pinchId1);
          if (!t0 || !t1) {
            beginTouchPinch(e.touches[0], e.touches[1]);
          }
          return;
        }

        if (remainingCount === 1) {
          const remaining = e.touches[0];
          const { sx, sy } = getLocalCoords(remaining.clientX, remaining.clientY);
          const fromPinch = touchState.mode === "pinch" || touchState.hadPinch;
          touchState.mode = "pan";
          touchState.touchId = remaining.identifier;
          touchState.pinchId0 = null;
          touchState.pinchId1 = null;
          touchState.startSX = sx;
          touchState.startSY = sy;
          touchState.lastSX = sx;
          touchState.lastSY = sy;
          touchState.moved = true;
          touchState.hadPinch = fromPinch;
          touchState.postPinchPending = fromPinch;
          return;
        }

        const shouldTap = !cancelled && !touchState.moved && !touchState.hadPinch && (touchState.mode === "pan" || touchState.mode === "ghost");
        const endedTouch = findTouchById(e.changedTouches, touchState.touchId) || (e.changedTouches && e.changedTouches[0]);
        const tapPos = endedTouch ? getLocalCoords(endedTouch.clientX, endedTouch.clientY) : { sx: touchState.startSX, sy: touchState.startSY };
        resetTouchState();
        if (shouldTap) {
          handleTapAt(tapPos.sx, tapPos.sy, true);
        }
      }

      canvasEl.addEventListener("touchend", (e) => handleTouchEnd(e, false), { passive: false });
      canvasEl.addEventListener("touchcancel", (e) => handleTouchEnd(e, true), { passive: false });

      // ===== Souris / Stylet (PointerEvents non-touch) =====
      const POINTER_MOVE_THRESH = 5;
      const pointerState = {
        active: false,
        pointerId: null,
        mode: "", // "" | "pan" | "ghost"
        startSX: 0,
        startSY: 0,
        lastSX: 0,
        lastSY: 0,
        ghostStartX: 0,
        ghostStartY: 0,
        moved: false,
      };

      function endPointerDrag(e, cancelled) {
        if (e && e.pointerType === "touch") return;
        if (!pointerState.active) return;
        if (e && e.pointerId !== undefined && e.pointerId !== pointerState.pointerId) return;
        try { canvasEl.releasePointerCapture(pointerState.pointerId); } catch (_err) {}
        canvasEl.classList.remove("dragging");
        const shouldTap = !cancelled && !pointerState.moved;
        const pos = e && e.clientX !== undefined
          ? getLocalCoords(e.clientX, e.clientY)
          : { sx: pointerState.startSX, sy: pointerState.startSY };
        pointerState.active = false;
        pointerState.pointerId = null;
        pointerState.mode = "";
        pointerState.moved = false;
        if (shouldTap) {
          handleTapAt(pos.sx, pos.sy, false);
        }
      }

      canvasEl.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") return;
        if (e.button !== 0) return;
        const { sx, sy } = getLocalCoords(e.clientX, e.clientY);
        const w = screenToWorld(sx, sy);
        pointerState.active = true;
        pointerState.pointerId = e.pointerId;
        pointerState.startSX = sx;
        pointerState.startSY = sy;
        pointerState.lastSX = sx;
        pointerState.lastSY = sy;
        pointerState.moved = false;
        try { canvasEl.setPointerCapture(e.pointerId); } catch (_err) {}

        const grabWorldRadius = ghost && ghost.structDef
          ? Math.max(ghost.structDef.radius * 1.15, 24 / viewScale)
          : 0;
        if (ghost && ghost.structDef && Math.hypot(w.x - ghost.x, w.y - ghost.y) <= grabWorldRadius) {
          pointerState.mode = "ghost";
          pointerState.ghostStartX = ghost.x;
          pointerState.ghostStartY = ghost.y;
        } else {
          pointerState.mode = "pan";
        }
      });

      canvasEl.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        if (!pointerState.active || e.pointerId !== pointerState.pointerId) return;
        if (e.pointerType === "mouse" && typeof e.buttons === "number" && (e.buttons & 1) === 0) {
          endPointerDrag(e, true);
          return;
        }
        const { sx, sy } = getLocalCoords(e.clientX, e.clientY);
        if (!pointerState.moved) {
          if (Math.hypot(sx - pointerState.startSX, sy - pointerState.startSY) <= POINTER_MOVE_THRESH) return;
          pointerState.moved = true;
          if (pointerState.mode === "pan") {
            canvasEl.classList.add("dragging");
            pointerState.lastSX = sx;
            pointerState.lastSY = sy;
            return;
          }
        }
        if (pointerState.mode === "ghost" && ghost) {
          ghost.x = Math.round(A.map.clamp(pointerState.ghostStartX + (sx - pointerState.startSX) / viewScale, -mapRadiusPx, mapRadiusPx));
          ghost.y = Math.round(A.map.clamp(pointerState.ghostStartY + (sy - pointerState.startSY) / viewScale, -mapRadiusPx, mapRadiusPx));
          updateGhostFooterStatus();
          scheduleDraw();
        } else if (pointerState.mode === "pan") {
          camX -= (sx - pointerState.lastSX) / viewScale;
          camY -= (sy - pointerState.lastSY) / viewScale;
          clampCamera();
          persistView();
          scheduleDraw();
        }
        pointerState.lastSX = sx;
        pointerState.lastSY = sy;
      });

      canvasEl.addEventListener("pointerup", (e) => endPointerDrag(e, false));
      canvasEl.addEventListener("pointercancel", (e) => endPointerDrag(e, true));
      canvasEl.addEventListener("lostpointercapture", (e) => endPointerDrag(e, true));
      canvasEl.addEventListener("contextmenu", (e) => e.preventDefault());

      // ===== Molette souris, Trackpad Mac & Gestes Safari =====
      canvasEl.addEventListener("wheel", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const { sx, sy } = getLocalCoords(e.clientX, e.clientY);
        let dx = Number(e.deltaX) || 0;
        let dy = Number(e.deltaY) || 0;
        if (e.deltaMode === 1) {
          dx *= 24;
          dy *= 24;
        } else if (e.deltaMode === 2) {
          dx *= viewH;
          dy *= viewH;
        }

        if (e.ctrlKey) {
          if (dy !== 0) {
            zoomAtScreenPoint(sx, sy, Math.exp(-A.map.clamp(dy, -120, 120) * 0.01));
          }
          return;
        }
        if (dy !== 0) {
          zoomAtScreenPoint(sx, sy, Math.exp(-A.map.clamp(dy, -150, 150) * 0.0022));
          return;
        }
        if (dx !== 0) {
          camX += dx / viewScale;
          clampCamera();
          persistView();
          scheduleDraw();
        }
      }, { passive: false });

      let safariGestureLastScale = 1;
      canvasEl.addEventListener("gesturestart", (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        safariGestureLastScale = 1;
      }, { passive: false });

      canvasEl.addEventListener("gesturechange", (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        if (touchState.mode !== "") return;
        const scale = Number(e.scale);
        if (!Number.isFinite(scale) || scale <= 0 || safariGestureLastScale <= 0) return;
        const factor = scale / safariGestureLastScale;
        safariGestureLastScale = scale;
        const pos = (typeof e.clientX === "number" && typeof e.clientY === "number")
          ? getLocalCoords(e.clientX, e.clientY)
          : { sx: viewW * 0.5, sy: viewH * 0.5 };
        zoomAtScreenPoint(pos.sx, pos.sy, factor);
      }, { passive: false });

      canvasEl.addEventListener("gestureend", (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        safariGestureLastScale = 1;
      }, { passive: false });

      // ===== Bouton de fermeture =====
      minimapOverlay.querySelector("#ap-mm-close").addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        actions.closeMinimap();
      });

      function onWindowResize() {
        if (!state.minimapOpen || !canvasEl.isConnected) return;
        resizeCanvas();
        scheduleDraw();
      }
      if (typeof window !== "undefined") {
        window.addEventListener("resize", onWindowResize);
      }

      function cleanup() {
        if (rafId) {
          const caf = typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : clearTimeout;
          caf(rafId);
          rafId = 0;
        }
        if (typeof window !== "undefined") {
          window.removeEventListener("resize", onWindowResize);
        }
      }

      resizeCanvas();
      refreshFooter();
      drawMap();
      minimapState = { drawMap, cleanup };
    }

    function renderInspect(state) {
      ensureDom();
      if (!inspectEl) return;
      const t = state.inspectedTarget;
      const visible = Boolean(t && !state.modalOpen && !state.minimapOpen);
      inspectEl.classList.toggle("open", visible);
      if (!visible) return;

      if (t.kind === "structure") {
        const p = state.placements.find((it) => it.id === t.id);
        if (!p) {
          state.inspectedTarget = null;
          inspectEl.classList.remove("open");
          return;
        }
        const def = A.tech.getStructureById(p.structId);
        const isMiniGame = Boolean(def && def.isMiniGame);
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
            ${isMiniGame ? `<button type="button" class="ap-btn gold" data-ap-insp="play">🕹️ Jouer</button>` : ""}
            <button type="button" class="ap-btn secondary" data-ap-insp="move">✋ Déplacer</button>
            <button type="button" class="ap-btn danger" data-ap-insp="demolish">🗑️ Démolir (+${refund} 🪙)</button>
          </div>
        `;
        inspectEl.querySelector('[data-ap-insp="close"]').addEventListener("click", () => {
          state.inspectedTarget = null;
          renderInspect(state);
        });
        const playBtn = inspectEl.querySelector('[data-ap-insp="play"]');
        if (playBtn) {
          playBtn.addEventListener("click", () => {
            if (typeof actions.launchSavedGame === "function") {
              actions.launchSavedGame(p.structId);
            }
          });
        }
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
      if (minimapState && typeof minimapState.cleanup === "function") {
        minimapState.cleanup();
      }
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.remove("ap-hud-active");
      }
      if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
      if (modalOverlay && modalOverlay.parentNode) modalOverlay.parentNode.removeChild(modalOverlay);
      if (minimapOverlay && minimapOverlay.parentNode) minimapOverlay.parentNode.removeChild(minimapOverlay);
      if (inspectEl && inspectEl.parentNode) inspectEl.parentNode.removeChild(inspectEl);
      hudEl = null;
      modalOverlay = null;
      minimapOverlay = null;
      inspectEl = null;
      hudRefs = null;
      lastHudKey = "";
      terrainCanvas = null;
      minimapState = null;
      savedMinimapView = { camX: null, camY: null, viewScale: null, defaultScale: null };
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
