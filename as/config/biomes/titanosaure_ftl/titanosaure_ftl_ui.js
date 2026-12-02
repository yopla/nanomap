// Interface FTL de Titanosaure FTL : HUD adaptatif Mobile & Desktop, Dock Tactique, Équipage, Réacteur/Systèmes/Armes, Ennemi & Modales
(function () {
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});
  const D = TF.data;
  const S = TF.ship;
  const C = TF.combat;
  const STYLE_ID = "tf-ui-style";

  function esc(s) {
    return String(s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function isMobileViewport() {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 960 || window.innerHeight <= 560;
  }

  function isCompactLandscape() {
    if (typeof window === "undefined") return false;
    return window.innerHeight <= 560 && window.innerWidth > window.innerHeight;
  }

  function injectStyles() {
    if (typeof document === "undefined") return;
    const prev = document.getElementById(STYLE_ID);
    if (prev) prev.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #tf-root {
        position: fixed;
        inset: 0;
        z-index: 44;
        overflow: hidden;
        pointer-events: none;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f0f9ff;
        -webkit-tap-highlight-color: transparent;
      }
      #tf-root, #tf-root * {
        box-sizing: border-box;
      }
      #tf-root button {
        font-family: inherit;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.08s ease, background 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
      }
      #tf-root button:active:not(:disabled) {
        transform: scale(0.95);
      }

      /* ================= TOP BAR (DESKTOP & MOBILE) ================= */
      .tf-top-bar {
        position: fixed;
        top: max(8px, env(safe-area-inset-top, 8px));
        left: max(64px, calc(env(safe-area-inset-left, 0px) + 64px));
        right: max(10px, env(safe-area-inset-right, 10px));
        margin: 0 auto;
        width: fit-content;
        max-width: calc(100vw - max(74px, calc(env(safe-area-inset-left, 0px) + env(safe-area-inset-right, 0px) + 74px)));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 5px 8px;
        background: rgba(10, 17, 32, 0.90);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 189, 248, 0.48);
        border-radius: 14px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
        overflow: hidden;
        pointer-events: auto;
      }
      .tf-top-stats {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 4px;
        max-width: 100%;
        min-width: 0;
      }
      .tf-top-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 4px;
        max-width: 100%;
      }
      .tf-top-actions .tf-btn {
        padding: 4px 8px;
        min-height: 30px;
        font-size: 11.5px;
      }
      .tf-btn-ic {
        font-size: 13px;
        line-height: 1;
      }
      .tf-btn-tx {
        display: block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tf-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(20, 32, 56, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.25);
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
        line-height: 1.2;
      }
      .tf-pill.tf-sector-pill {
        max-width: 170px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tf-pill.warn {
        border-color: #ef4444;
        background: rgba(127, 29, 29, 0.85);
        color: #fecaca;
        animation: tfPulseWarn 1.1s infinite;
      }
      @keyframes tfPulseWarn {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
        50% { box-shadow: 0 0 10px 2px rgba(239, 68, 68, 0.55); }
      }
      @keyframes tfPulseReady {
        0%, 100% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.45); }
        50% { box-shadow: 0 0 12px 2px rgba(74, 222, 128, 0.55); }
      }
      .tf-hull-track {
        width: 46px;
        height: 7px;
        border-radius: 99px;
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.18);
        overflow: hidden;
        flex-shrink: 0;
      }
      .tf-hull-fill {
        height: 100%;
        background: linear-gradient(90deg, #ef4444, #22c55e);
        transition: width 0.2s;
      }

      /* ================= BUTTONS ================= */
      .tf-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 6px 11px;
        min-height: 34px;
        border-radius: 10px;
        border: 1.5px solid rgba(56, 189, 248, 0.52);
        background: rgba(23, 42, 74, 0.95);
        color: #e0f2fe;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
      }
      .tf-btn:hover:not(:disabled) { background: rgba(34, 62, 108, 0.98); }
      .tf-btn.active {
        border-color: #fde047;
        background: linear-gradient(135deg, #ca8a04, #854d0e);
        color: #fefce8;
        box-shadow: 0 0 12px rgba(253, 224, 71, 0.35);
      }
      .tf-btn.ready {
        border-color: #4ade80;
        background: rgba(20, 83, 45, 0.94);
        color: #dcfce7;
      }
      .tf-btn.danger {
        border-color: rgba(248, 113, 113, 0.72);
        background: rgba(96, 22, 34, 0.94);
        color: #ffe4e6;
      }
      .tf-btn.subtle {
        border-color: rgba(148, 163, 184, 0.35);
        background: rgba(24, 35, 58, 0.9);
        color: #cbd5e1;
      }
      .tf-btn:disabled { opacity: 0.40; cursor: not-allowed; }

      /* ================= CONTEXT BANNER ================= */
      .tf-context-wrap {
        position: fixed;
        top: var(--tf-top-bottom, 64px);
        left: max(8px, env(safe-area-inset-left, 8px));
        right: max(8px, env(safe-area-inset-right, 8px));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        z-index: 48;
        pointer-events: none;
      }
      .tf-context-bar {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 14px;
        background: rgba(17, 24, 39, 0.94);
        border: 1.5px solid #fde047;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.6);
        font-size: 11.5px;
        font-weight: 800;
        color: #fef9c3;
        pointer-events: auto;
        max-width: 100%;
      }
      .tf-context-bar.enemy-mini {
        border-color: rgba(248, 113, 113, 0.85);
        background: rgba(40, 14, 24, 0.93);
        color: #fee2e2;
        cursor: pointer;
        padding: 5px 10px;
      }
      .tf-context-cancel {
        appearance: none;
        border: 1px solid rgba(254, 240, 138, 0.55);
        background: rgba(113, 63, 18, 0.85);
        color: #fef9c3;
        border-radius: 999px;
        padding: 3px 9px;
        min-height: 28px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
      }

      /* ================= DESKTOP SIDE PANELS & BOTTOM DECK ================= */
      .tf-crew-col {
        position: fixed;
        top: var(--tf-top-bottom, 68px);
        left: max(10px, env(safe-area-inset-left, 10px));
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 162px;
        max-height: calc(100dvh - var(--tf-top-bottom, 68px) - var(--tf-bottom-space, 120px));
        overflow-y: auto;
        touch-action: pan-y;
        pointer-events: auto;
      }
      .tf-crew-card {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 7px 9px;
        border-radius: 11px;
        background: rgba(11, 18, 34, 0.90);
        border: 1.5px solid rgba(148, 163, 184, 0.32);
        cursor: pointer;
        font-size: 11.5px;
        text-align: left;
        color: #f8fafc;
        width: 100%;
        min-width: 0;
        overflow: hidden;
      }
      .tf-crew-card.selected {
        border-color: #fde047;
        background: rgba(66, 52, 14, 0.92);
        box-shadow: 0 0 12px rgba(253, 224, 71, 0.35);
      }
      .tf-crew-card.alien {
        border-color: rgba(56, 189, 248, 0.6);
      }
      .tf-hp-bar {
        width: 100%;
        height: 5px;
        border-radius: 4px;
        background: rgba(15, 23, 42, 0.95);
        overflow: hidden;
      }
      .tf-hp-fill { height: 100%; background: #4ade80; transition: width 0.2s; }

      .tf-enemy-panel {
        position: fixed;
        top: var(--tf-top-bottom, 68px);
        right: max(10px, env(safe-area-inset-right, 10px));
        width: 214px;
        max-height: calc(100dvh - var(--tf-top-bottom, 68px) - var(--tf-bottom-space, 120px));
        overflow-y: auto;
        touch-action: pan-y;
        padding: 9px 10px;
        border-radius: 13px;
        background: rgba(24, 13, 24, 0.92);
        border: 1.5px solid rgba(248, 113, 113, 0.65);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
        pointer-events: auto;
        display: none;
        flex-direction: column;
        gap: 6px;
      }
      .tf-enemy-panel.open { display: flex; }
      .tf-enemy-rooms {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
      }
      .tf-enemy-room-btn {
        appearance: none;
        min-width: 0;
        overflow: hidden;
        padding: 6px 7px;
        min-height: 38px;
        border-radius: 9px;
        border: 1.5px solid rgba(248, 113, 113, 0.45);
        background: rgba(48, 20, 34, 0.92);
        color: #fee2e2;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-align: left;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
      }
      .tf-enemy-room-btn.targeted {
        border-color: #fde047;
        background: rgba(88, 52, 20, 0.92);
        box-shadow: 0 0 10px rgba(253, 224, 71, 0.45);
      }

      .tf-bottom-deck {
        position: fixed;
        bottom: max(10px, env(safe-area-inset-bottom, 10px));
        left: max(10px, env(safe-area-inset-left, 10px));
        right: max(68px, calc(env(safe-area-inset-right, 0px) + 68px));
        margin: 0 auto;
        width: fit-content;
        max-width: calc(100vw - max(78px, calc(env(safe-area-inset-left, 0px) + env(safe-area-inset-right, 0px) + 78px)));
        max-height: 28dvh;
        display: flex;
        flex-wrap: nowrap;
        align-items: stretch;
        justify-content: flex-start;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: thin;
        touch-action: pan-x;
        gap: 6px;
        padding: 6px 8px;
        background: rgba(10, 17, 32, 0.93);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 189, 248, 0.48);
        border-radius: 15px;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.65);
        pointer-events: auto;
      }
      .tf-reactor-box {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: 4px 6px;
        border-radius: 10px;
        background: rgba(20, 32, 56, 0.92);
        border: 1px solid rgba(250, 204, 21, 0.5);
        min-width: 54px;
        flex-shrink: 0;
      }
      .tf-sys-group {
        display: flex;
        flex-wrap: nowrap;
        gap: 4px;
        align-items: stretch;
        flex-shrink: 0;
      }
      .tf-sys-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 3px;
        padding: 4px 5px;
        border-radius: 10px;
        background: rgba(18, 28, 48, 0.93);
        border: 1px solid rgba(148, 163, 184, 0.28);
        min-width: 50px;
      }
      .tf-pips {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 2px;
      }
      .tf-pip {
        width: 6px;
        height: 10px;
        border-radius: 2.5px;
        background: rgba(148, 163, 184, 0.24);
      }
      .tf-pip.on { background: #4ade80; box-shadow: 0 0 5px rgba(74, 222, 128, 0.45); }
      .tf-pip.dmg { background: #ef4444; }
      .tf-pip.ion { background: #38bdf8; }
      .tf-sys-ctrls {
        display: flex;
        gap: 4px;
      }
      .tf-mini-btn {
        appearance: none;
        width: 22px;
        height: 21px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.45);
        background: rgba(30, 41, 59, 0.96);
        color: #f8fafc;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .tf-mini-btn:hover:not(:disabled) {
        background: rgba(51, 65, 85, 0.98);
        border-color: rgba(125, 211, 252, 0.7);
      }
      .tf-mini-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .tf-weapons-group {
        display: flex;
        flex-wrap: nowrap;
        gap: 5px;
        align-items: stretch;
        flex-shrink: 0;
      }
      .tf-wpn-wrap {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        flex-shrink: 0;
      }
      .tf-wpn-btn {
        appearance: none;
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 5px 7px;
        min-width: 112px;
        max-width: 150px;
        min-height: 44px;
        border-radius: 10px;
        border: 1.5px solid rgba(251, 146, 60, 0.55);
        background: rgba(36, 24, 30, 0.94);
        color: #fff7ed;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-align: left;
        overflow: hidden;
      }
      .tf-wpn-name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tf-wpn-btn.ready-fire {
        border-color: #4ade80;
        background: rgba(20, 56, 36, 0.94);
      }
      .tf-wpn-btn.aiming {
        border-color: #fde047;
        background: rgba(88, 60, 14, 0.95);
        box-shadow: 0 0 14px rgba(253, 224, 71, 0.55);
      }
      .tf-wpn-btn.off { opacity: 0.48; }
      .tf-charge-track {
        width: 100%;
        height: 5px;
        border-radius: 4px;
        background: rgba(15, 23, 42, 0.95);
        overflow: hidden;
      }
      .tf-charge-fill { height: 100%; background: #fb923c; transition: width 0.12s linear; }
      .tf-auto-btn {
        padding: 2px 6px;
        min-height: 22px;
        font-size: 10px;
        border-radius: 7px;
      }
      .tf-deck-util-col {
        display: flex;
        flex-direction: column;
        gap: 4px;
        justify-content: center;
        flex-shrink: 0;
      }
      .tf-deck-util-col .tf-btn {
        min-height: 28px;
        padding: 4px 7px;
        font-size: 11px;
      }

      /* ================= MOBILE LAYOUT ================= */
      .tf-mobile-dock {
        display: none;
      }
      #tf-root.tf-mobile .tf-crew-col,
      #tf-root.tf-mobile .tf-enemy-panel,
      #tf-root.tf-mobile .tf-bottom-deck {
        display: none !important;
      }
      #tf-root.tf-mobile .tf-top-bar {
        left: max(62px, calc(env(safe-area-inset-left, 0px) + 60px));
        right: max(8px, env(safe-area-inset-right, 8px));
        width: auto;
        max-width: none;
        margin: 0;
        padding: 4px 6px;
        gap: 4px;
        border-radius: 13px;
        flex-direction: column;
        align-items: stretch;
        overflow: hidden;
      }
      #tf-root.tf-mobile .tf-top-stats {
        flex-wrap: nowrap;
        justify-content: flex-start;
        overflow-x: auto;
        scrollbar-width: none;
        touch-action: pan-x;
        gap: 4px;
        padding-bottom: 1px;
        min-width: 0;
        width: 100%;
      }
      #tf-root.tf-mobile .tf-top-stats::-webkit-scrollbar { display: none; }
      #tf-root.tf-mobile .tf-pill {
        padding: 2px 6px;
        font-size: 11px;
        gap: 3px;
        flex-shrink: 0;
      }
      #tf-root.tf-mobile .tf-hull-track {
        width: 40px;
        height: 7px;
      }
      #tf-root.tf-mobile .tf-top-actions {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 4px;
        width: 100%;
      }
      #tf-root.tf-mobile .tf-top-actions .tf-btn {
        min-width: 0;
        width: 100%;
        max-width: 100%;
        overflow: hidden;
        padding: 3px 2px;
        min-height: 36px;
        flex-direction: column;
        gap: 1px;
        font-size: 9.5px;
        line-height: 1.05;
        border-radius: 8px;
      }
      #tf-root.tf-mobile .tf-context-wrap {
        top: var(--tf-top-bottom, calc(max(8px, env(safe-area-inset-top, 8px)) + 80px));
      }

      /* Mobile Landscape: ultra-compact single-row top bar */
      #tf-root.tf-mobile.tf-landscape .tf-top-bar {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        padding: 4px 6px;
        gap: 5px;
      }
      #tf-root.tf-mobile.tf-landscape .tf-top-stats {
        flex: 1 1 auto;
        min-width: 0;
        width: auto;
      }
      #tf-root.tf-mobile.tf-landscape .tf-top-actions {
        display: flex;
        flex-wrap: nowrap;
        flex-shrink: 0;
        width: auto;
        gap: 4px;
      }
      #tf-root.tf-mobile.tf-landscape .tf-top-actions .tf-btn {
        flex-direction: row;
        width: auto;
        min-height: 30px;
        padding: 4px 7px;
        font-size: 11px;
        gap: 3px;
      }
      #tf-root.tf-mobile.tf-landscape .tf-context-wrap {
        top: var(--tf-top-bottom, calc(max(8px, env(safe-area-inset-top, 8px)) + 48px));
      }

      /* Mobile Bottom Dock */
      #tf-root.tf-mobile .tf-mobile-dock {
        position: fixed;
        left: max(6px, env(safe-area-inset-left, 6px));
        right: max(6px, env(safe-area-inset-right, 6px));
        bottom: max(6px, env(safe-area-inset-bottom, 6px));
        display: flex;
        flex-direction: column;
        gap: 6px;
        pointer-events: none;
        z-index: 46;
      }
      .tf-drawer {
        pointer-events: auto;
        background: rgba(10, 17, 32, 0.94);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1.5px solid rgba(56, 189, 248, 0.5);
        border-radius: 15px;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.72);
        padding: 9px 10px;
        max-height: min(36dvh, calc(100dvh - var(--tf-top-bottom, 92px) - var(--tf-bottom-space, 68px)));
        overflow-x: hidden;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-y;
        overscroll-behavior: contain;
      }
      #tf-root.tf-mobile.tf-landscape .tf-drawer {
        max-height: min(44dvh, calc(100dvh - var(--tf-top-bottom, 54px) - var(--tf-bottom-space, 56px)));
        padding: 7px 9px;
      }
      .tf-drawer.collapsed {
        display: none;
      }
      .tf-drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
        font-size: 12px;
        font-weight: 800;
        color: #7dd3fc;
      }

      .tf-tab-bar {
        pointer-events: auto;
        display: flex;
        align-items: stretch;
        gap: 4px;
        padding: 4px;
        border-radius: 15px;
        background: rgba(10, 17, 32, 0.95);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 189, 248, 0.48);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.7);
      }
      .tf-tab-btn {
        appearance: none;
        flex: 1 1 0;
        min-width: 0;
        min-height: 44px;
        padding: 4px 2px;
        border-radius: 11px;
        border: 1.5px solid transparent;
        background: rgba(20, 32, 56, 0.72);
        color: #cbd5e1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        cursor: pointer;
        position: relative;
      }
      #tf-root.tf-mobile.tf-landscape .tf-tab-btn {
        min-height: 38px;
        flex-direction: row;
        gap: 5px;
        padding: 4px 6px;
      }
      .tf-tab-btn.active {
        border-color: #38bdf8;
        background: rgba(20, 56, 94, 0.96);
        color: #f0f9ff;
        box-shadow: 0 0 12px rgba(56, 189, 248, 0.3);
      }
      .tf-tab-btn.alert {
        border-color: rgba(248, 113, 113, 0.8);
        background: rgba(78, 22, 34, 0.9);
        color: #fecaca;
      }
      .tf-tab-btn.alert.active {
        border-color: #f87171;
        background: rgba(110, 26, 42, 0.96);
      }
      .tf-tab-icon {
        font-size: 16px;
        line-height: 1;
      }
      .tf-tab-lbl {
        font-size: 10.5px;
        font-weight: 800;
        line-height: 1.1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      .tf-tab-badge {
        position: absolute;
        top: 2px;
        right: 2px;
        padding: 0 4px;
        border-radius: 999px;
        font-size: 8.5px;
        font-weight: 900;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.4);
        color: #fde047;
        line-height: 1.2;
        max-width: calc(100% - 4px);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tf-tab-badge.green {
        background: #15803d;
        border-color: #4ade80;
        color: #dcfce7;
      }
      .tf-tab-badge.red {
        background: #991b1b;
        border-color: #f87171;
        color: #fee2e2;
      }
      .tf-collapse-btn {
        appearance: none;
        flex: 0 0 34px;
        min-height: 44px;
        border-radius: 11px;
        border: 1.5px solid rgba(148, 163, 184, 0.35);
        background: rgba(22, 34, 58, 0.9);
        color: #e2e8f0;
        font-size: 14px;
        font-weight: 900;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #tf-root.tf-mobile.tf-landscape .tf-collapse-btn {
        min-height: 38px;
      }

      /* Mobile Drawer Contents */
      .tf-m-wpn-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(148px, 100%), 1fr));
        gap: 7px;
      }
      .tf-m-wpn-card {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        overflow: hidden;
      }
      .tf-m-wpn-card .tf-wpn-btn {
        min-width: 0;
        max-width: none;
        width: 100%;
        min-height: 54px;
        padding: 8px 10px;
        font-size: 12px;
      }
      .tf-m-wpn-card .tf-auto-btn {
        min-height: 34px;
        font-size: 11.5px;
      }
      .tf-quick-targets {
        margin-bottom: 8px;
        padding: 7px 8px;
        border-radius: 10px;
        background: rgba(58, 22, 32, 0.75);
        border: 1.5px solid rgba(253, 224, 71, 0.75);
      }
      .tf-quick-targets-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
        margin-top: 5px;
      }

      .tf-m-sys-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
      }
      #tf-root.tf-mobile.tf-landscape .tf-m-sys-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .tf-m-sys-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 7px 8px;
        border-radius: 11px;
        background: rgba(18, 28, 48, 0.94);
        border: 1px solid rgba(148, 163, 184, 0.3);
        min-width: 0;
        overflow: hidden;
      }
      .tf-m-sys-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 3px;
        font-size: 11.5px;
        font-weight: 800;
        min-width: 0;
      }
      .tf-m-sys-name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tf-m-sys-btns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .tf-m-pwr-btn {
        appearance: none;
        min-height: 38px;
        border-radius: 9px;
        border: 1.5px solid rgba(148, 163, 184, 0.45);
        background: rgba(30, 41, 59, 0.96);
        color: #f8fafc;
        font-size: 18px;
        font-weight: 900;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .tf-m-pwr-btn.plus {
        border-color: rgba(74, 222, 128, 0.55);
        background: rgba(20, 68, 42, 0.92);
        color: #dcfce7;
      }
      .tf-m-pwr-btn:disabled { opacity: 0.32; cursor: not-allowed; }

      .tf-m-crew-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
      }
      #tf-root.tf-mobile.tf-landscape .tf-m-crew-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .tf-m-crew-grid .tf-crew-card {
        min-height: 54px;
        padding: 8px 9px;
      }
      .tf-room-chips {
        margin-bottom: 8px;
        padding: 7px 8px;
        border-radius: 10px;
        background: rgba(56, 44, 14, 0.72);
        border: 1.5px solid rgba(253, 224, 71, 0.75);
      }
      .tf-room-chips-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
        margin-top: 5px;
      }
      .tf-room-chip {
        appearance: none;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        min-height: 38px;
        padding: 4px 4px;
        border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.4);
        background: rgba(20, 32, 56, 0.95);
        color: #f8fafc;
        font-size: 10.5px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
      }
      .tf-room-chip.cur {
        border-color: #fde047;
        background: rgba(113, 63, 18, 0.85);
      }

      .tf-m-tact-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
      }
      .tf-m-tact-row .tf-btn {
        min-height: 44px;
        font-size: 12.5px;
      }

      /* ================= MODALS ================= */
      .tf-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 90;
        display: none;
        align-items: center;
        justify-content: center;
        padding: var(--settings-safe-top, 66px) max(10px, env(safe-area-inset-right, 10px)) max(12px, env(safe-area-inset-bottom, 12px)) max(10px, env(safe-area-inset-left, 10px));
        background: rgba(5, 10, 20, 0.80);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        pointer-events: auto;
      }
      .tf-modal-backdrop.open { display: flex; }
      .tf-modal {
        width: min(760px, 96vw);
        max-height: 100%;
        display: flex;
        flex-direction: column;
        border-radius: 16px;
        background: rgba(13, 21, 38, 0.98);
        border: 2px solid #38bdf8;
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.82);
        color: #f0f9ff;
        overflow: hidden;
      }
      .tf-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 13px 16px;
        background: rgba(16, 28, 52, 0.96);
        border-bottom: 1px solid rgba(56, 189, 248, 0.28);
        flex-shrink: 0;
      }
      .tf-modal-title {
        font-size: 16.5px;
        font-weight: 900;
        color: #7dd3fc;
        line-height: 1.25;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .tf-modal-head .tf-btn {
        flex-shrink: 0;
      }
      .tf-modal-body {
        padding: 14px 16px;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-y;
        overscroll-behavior: contain;
        flex: 1 1 auto;
      }
      .tf-modal .tf-btn {
        min-height: 42px;
        font-size: 13px;
        padding: 8px 13px;
      }
      .tf-choice-btn {
        appearance: none;
        width: 100%;
        min-height: 48px;
        text-align: left;
        padding: 11px 14px;
        border-radius: 11px;
        border: 1.5px solid rgba(148, 163, 184, 0.38);
        background: rgba(24, 36, 60, 0.94);
        color: #f8fafc;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        margin-bottom: 9px;
        line-height: 1.35;
      }
      .tf-choice-btn.blue {
        border-color: #38bdf8;
        background: rgba(14, 58, 92, 0.94);
        color: #bae6fd;
      }
      .tf-choice-btn:disabled { opacity: 0.42; cursor: not-allowed; }

      .tf-map-scroll {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-x pan-y;
        border-radius: 12px;
        border: 1px solid rgba(56, 189, 248, 0.38);
        background: radial-gradient(circle at 50% 50%, #172540, #0b1222);
      }
      .tf-map-canvas {
        position: relative;
        width: 100%;
        min-width: 620px;
        height: 260px;
        overflow: hidden;
      }
      .tf-node-btn {
        position: absolute;
        transform: translate(-50%, -50%);
        padding: 7px 10px;
        min-height: 36px;
        border-radius: 999px;
        border: 1.5px solid rgba(148, 163, 184, 0.5);
        background: rgba(15, 23, 42, 0.95);
        color: #f8fafc;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
      }
      .tf-node-btn.current {
        border-color: #fde047;
        background: #713f12;
        box-shadow: 0 0 12px rgba(253, 224, 71, 0.5);
      }
      .tf-node-btn.reach {
        border-color: #4ade80;
        background: rgba(20, 83, 45, 0.94);
        animation: tfPulseReady 1.6s infinite;
      }
      .tf-node-btn:disabled:not(.current) {
        opacity: 0.55;
      }

      .tf-grid2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
      }
      .tf-card {
        padding: 11px 12px;
        border-radius: 12px;
        background: rgba(20, 31, 54, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.28);
        display: flex;
        flex-direction: column;
        gap: 7px;
        font-size: 12.5px;
      }
      .tf-card .tf-btn {
        width: 100%;
      }

      @media (max-width: 520px) {
        .tf-modal {
          width: 100%;
          max-height: 100%;
          border-radius: 14px;
        }
        .tf-modal-head { padding: 11px 13px; }
        .tf-modal-body { padding: 12px 13px; }
        .tf-grid2 { grid-template-columns: 1fr; }
      }
      #tf-root.tf-landscape .tf-modal-backdrop {
        padding: max(8px, env(safe-area-inset-top, 8px)) max(10px, env(safe-area-inset-right, 10px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
      }
      @media (max-height: 540px) and (min-width: 480px) {
        .tf-modal-backdrop {
          padding: max(8px, env(safe-area-inset-top, 8px)) max(10px, env(safe-area-inset-right, 10px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createUI(handlers) {
    let root = null;
    let topBar = null;
    let contextWrap = null;
    let crewCol = null;
    let enemyPanel = null;
    let bottomDeck = null;
    let mobileDock = null;
    let mobileDrawer = null;
    let mobileTabBar = null;
    let modalBackdrop = null;

    let mobileTab = "weapons"; // "weapons" | "power" | "crew" | "enemy" | "tactical"
    let mobileDrawerOpen = true;
    let wasInCombat = false;
    let currentIsMobile = false;
    let currentIsLandscape = false;
    let resizeListener = null;

    let lastTopKey = "";
    let lastContextKey = "";
    let lastCrewKey = "";
    let lastEnemyKey = "";
    let lastBottomKey = "";
    let lastMobileDockKey = "";
    let lastModalKey = "";
    let lastSyncAt = 0;
    let latestState = null;
    let layoutRafId = 0;

    function updateLayoutMetricsNow() {
      layoutRafId = 0;
      if (!root) return;
      if (topBar) {
        const r = topBar.getBoundingClientRect();
        if (r.height > 0) {
          const safeClearTop = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
            ? window.AssemblageRuntime.getSettingsSafeZone().clearTop
            : 66;
          const minTop = currentIsMobile ? 48 : safeClearTop;
          root.style.setProperty("--tf-top-bottom", `${Math.max(minTop, Math.ceil(r.bottom + 6))}px`);
        }
      }
      if (currentIsMobile) {
        if (mobileTabBar) {
          const r = mobileTabBar.getBoundingClientRect();
          root.style.setProperty("--tf-bottom-space", `${Math.max(58, Math.ceil(r.height + 16))}px`);
        }
      } else if (bottomDeck) {
        const r = bottomDeck.getBoundingClientRect();
        root.style.setProperty("--tf-bottom-space", `${Math.max(88, Math.ceil(r.height + 16))}px`);
      }
    }

    function scheduleLayoutMetrics() {
      if (typeof requestAnimationFrame !== "function") {
        updateLayoutMetricsNow();
        return;
      }
      if (layoutRafId) return;
      layoutRafId = requestAnimationFrame(updateLayoutMetricsNow);
    }

    function stopCanvasLeak(ev) {
      if (ev.target && ev.target.closest("#tf-root > *")) {
        ev.stopPropagation();
      }
    }

    function handleDelegatedClick(ev) {
      if (ev.target === modalBackdrop) {
        ev.stopPropagation();
        handlers.closeModal();
        return;
      }
      const btn = ev.target && ev.target.closest("button");
      if (!btn || btn.disabled) return;
      ev.stopPropagation();

      if (btn.hasAttribute("data-act")) {
        const act = btn.getAttribute("data-act");
        if (act === "pause") handlers.togglePause();
        else if (act === "map") handlers.openModal("map");
        else if (act === "upgrade") handlers.openModal("upgrade");
        else if (act === "ship") handlers.openShip();
        else if (act === "quit") {
          if (handlers.quitToBiome) handlers.quitToBiome();
        } else if (act === "cancel") {
          if (handlers.cancelSelection) handlers.cancelSelection();
        } else if (act === "open-enemy-tab") {
          mobileTab = "enemy";
          mobileDrawerOpen = true;
          if (latestState) sync(latestState, true);
        }
        return;
      }

      if (btn.hasAttribute("data-mtab")) {
        const tab = btn.getAttribute("data-mtab");
        if (mobileTab === tab) {
          mobileDrawerOpen = !mobileDrawerOpen;
        } else {
          mobileTab = tab;
          mobileDrawerOpen = true;
        }
        D.playSound("click");
        if (latestState) sync(latestState, true);
        return;
      }

      if (btn.hasAttribute("data-mcollapse")) {
        mobileDrawerOpen = !mobileDrawerOpen;
        D.playSound("click");
        if (latestState) sync(latestState, true);
        return;
      }

      if (btn.hasAttribute("data-crew")) {
        const id = btn.getAttribute("data-crew");
        if (id === "alien") handlers.openModal("upgrade");
        else handlers.selectCrew(id);
        return;
      }

      if (btn.hasAttribute("data-send-room")) {
        if (handlers.sendCrewToRoom) {
          handlers.sendCrewToRoom(btn.getAttribute("data-send-room"));
        }
        return;
      }

      if (btn.hasAttribute("data-er")) {
        handlers.targetEnemyRoom(btn.getAttribute("data-er"));
        return;
      }

      if (btn.hasAttribute("data-sys")) {
        handlers.adjustPower(btn.getAttribute("data-sys"), Number(btn.getAttribute("data-d")));
        return;
      }

      if (btn.hasAttribute("data-wpn")) {
        handlers.armWeapon(Number(btn.getAttribute("data-wpn")));
        return;
      }

      if (btn.hasAttribute("data-auto")) {
        handlers.toggleAutoFire(Number(btn.getAttribute("data-auto")));
        return;
      }

      if (btn.hasAttribute("data-drone")) {
        handlers.launchDrone(btn.getAttribute("data-drone"));
        return;
      }

      if (btn.hasAttribute("data-doors")) {
        handlers.setAllDoors(btn.getAttribute("data-doors") === "open");
        return;
      }

      if (btn.hasAttribute("data-close")) {
        handlers.closeModal();
        return;
      }

      if (btn.hasAttribute("data-jump")) {
        handlers.jumpToNode(btn.getAttribute("data-jump"));
        return;
      }

      if (btn.hasAttribute("data-ev-ch")) {
        handlers.resolveEventChoice(Number(btn.getAttribute("data-ev-ch")));
        return;
      }

      if (btn.hasAttribute("data-buy")) {
        handlers.buyShop(btn.getAttribute("data-buy"), Number(btn.getAttribute("data-val") || 0));
        return;
      }

      if (btn.hasAttribute("data-upg")) {
        handlers.buyUpgrade(btn.getAttribute("data-upg"));
        return;
      }

      if (btn.hasAttribute("data-reset")) {
        handlers.resetRun();
      }
    }

    function updateViewportClasses() {
      if (!root) return false;
      const mob = isMobileViewport();
      const land = isCompactLandscape();
      const changed = mob !== currentIsMobile || land !== currentIsLandscape;
      currentIsMobile = mob;
      currentIsLandscape = land;
      root.classList.toggle("tf-mobile", mob);
      root.classList.toggle("tf-landscape", land);
      return changed;
    }

    function ensureDom() {
      if (typeof document === "undefined") return false;
      injectStyles();
      if (root) return true;

      root = document.createElement("div");
      root.id = "tf-root";

      topBar = document.createElement("div");
      topBar.className = "tf-top-bar";

      contextWrap = document.createElement("div");
      contextWrap.className = "tf-context-wrap";

      crewCol = document.createElement("div");
      crewCol.className = "tf-crew-col";

      enemyPanel = document.createElement("div");
      enemyPanel.className = "tf-enemy-panel";

      bottomDeck = document.createElement("div");
      bottomDeck.className = "tf-bottom-deck";

      mobileDock = document.createElement("div");
      mobileDock.className = "tf-mobile-dock";
      mobileDrawer = document.createElement("div");
      mobileDrawer.className = "tf-drawer";
      mobileTabBar = document.createElement("div");
      mobileTabBar.className = "tf-tab-bar";
      mobileDock.appendChild(mobileDrawer);
      mobileDock.appendChild(mobileTabBar);

      modalBackdrop = document.createElement("div");
      modalBackdrop.className = "tf-modal-backdrop";

      root.appendChild(topBar);
      root.appendChild(contextWrap);
      root.appendChild(crewCol);
      root.appendChild(enemyPanel);
      root.appendChild(bottomDeck);
      root.appendChild(mobileDock);
      root.appendChild(modalBackdrop);

      root.addEventListener("click", handleDelegatedClick);
      root.addEventListener("pointerdown", stopCanvasLeak);
      root.addEventListener("touchstart", stopCanvasLeak, { passive: true });
      root.addEventListener("mousedown", stopCanvasLeak);

      updateViewportClasses();
      if (isMobileViewport()) {
        mobileDrawerOpen = false; // Démarre dégagé pour voir le Titanosaure
      }

      resizeListener = () => {
        const changed = updateViewportClasses();
        if (latestState) {
          if (changed) {
            lastTopKey = "";
            lastContextKey = "";
            lastCrewKey = "";
            lastEnemyKey = "";
            lastBottomKey = "";
            lastMobileDockKey = "";
          }
          sync(latestState, true);
        }
        scheduleLayoutMetrics();
      };
      window.addEventListener("resize", resizeListener);
      window.addEventListener("orientationchange", resizeListener);

      document.body.appendChild(root);
      return true;
    }

    function avgO2(state) {
      let sum = 0;
      for (const r of D.ROOMS) sum += state.roomsState[r.id]?.o2 || 0;
      return Math.round(sum / D.ROOMS.length);
    }

    function renderTopBar(state) {
      const hullPct = Math.round((state.hull / Math.max(1, state.maxHull)) * 100);
      const jumpPct = Math.round((state.ftlCharge || 0) * 100);
      const sec = D.SECTORS[state.sectorIndex] || D.SECTORS[0];
      const o2 = avgO2(state);
      const mob = currentIsMobile;
      const land = currentIsLandscape;
      const wideDesktop = !mob && (typeof window === "undefined" || window.innerWidth >= 1180);

      const key = `${mob}:${land}:${wideDesktop}:${state.hull}/${state.maxHull}:${state.shieldsCur}/${state.shieldsMaxLayers}:${state.evasion}:${o2}:${state.scrap}:${state.fuel}:${state.missiles}:${state.drones}:${state.sectorIndex}:${state.tacticalPaused}:${Boolean(state.combat)}:${Math.floor(jumpPct / 2)}`;
      if (key === lastTopKey) return;
      lastTopKey = key;

      const sectorText = wideDesktop
        ? `S${state.sectorIndex + 1}/3 • ${esc(sec.name)}`
        : `S${state.sectorIndex + 1}/3`;

      let actionsHtml = "";
      if (mob && !land) {
        const ftlTx = state.combat ? `${jumpPct}%` : "FTL";
        actionsHtml = `
          <button class="tf-btn ${state.tacticalPaused ? "active" : ""}" data-act="pause" title="Pause tactique"><span class="tf-btn-ic">${state.tacticalPaused ? "▶" : "⏸"}</span><span class="tf-btn-tx">${state.tacticalPaused ? "Jouer" : "Pause"}</span></button>
          <button class="tf-btn ${(!state.combat || state.ftlCharge >= 1) ? "ready" : ""}" data-act="map" title="Carte des secteurs FTL"><span class="tf-btn-ic">🗺️</span><span class="tf-btn-tx">${ftlTx}</span></button>
          <button class="tf-btn" data-act="upgrade" title="Améliorations"><span class="tf-btn-ic">🔧</span><span class="tf-btn-tx">Amél.</span></button>
          <button class="tf-btn" data-act="ship" title="Vaisseau"><span class="tf-btn-ic">🛸</span><span class="tf-btn-tx">Nef</span></button>
          <button class="tf-btn danger" data-act="quit" title="Quitter FTL et revenir au biome"><span class="tf-btn-ic">🚪</span><span class="tf-btn-tx">Quitter</span></button>
        `;
      } else if (mob && land) {
        actionsHtml = `
          <button class="tf-btn ${state.tacticalPaused ? "active" : ""}" data-act="pause" title="Pause tactique">${state.tacticalPaused ? "▶" : "⏸"}</button>
          <button class="tf-btn ${(!state.combat || state.ftlCharge >= 1) ? "ready" : ""}" data-act="map" title="Carte FTL">🗺️${state.combat ? ` ${jumpPct}%` : ""}</button>
          <button class="tf-btn" data-act="upgrade" title="Améliorations">🔧</button>
          <button class="tf-btn" data-act="ship" title="Vaisseau">🛸</button>
          <button class="tf-btn danger" data-act="quit" title="Quitter FTL et revenir au biome">🚪 Quitter</button>
        `;
      } else {
        const pauseLabel = state.tacticalPaused ? "▶ Jouer" : "⏸ Pause";
        const ftlLabel = `🗺️ FTL${state.combat ? ` ${jumpPct}%` : ""}`;
        actionsHtml = `
          <button class="tf-btn ${state.tacticalPaused ? "active" : ""}" data-act="pause" title="Pause tactique (Espace)">${pauseLabel}</button>
          <button class="tf-btn ${(!state.combat || state.ftlCharge >= 1) ? "ready" : ""}" data-act="map" title="Carte des secteurs FTL (M)">${ftlLabel}</button>
          <button class="tf-btn" data-act="upgrade" title="Améliorations (U)">🔧 Amél.</button>
          <button class="tf-btn" data-act="ship" title="Ouvrir le vaisseau (Assemblage / Biomes / Sauvegardes)">🛸</button>
          <button class="tf-btn danger" data-act="quit" title="Quitter FTL et revenir au biome">🚪 Quitter</button>
        `;
      }

      topBar.innerHTML = `
        <div class="tf-top-stats">
          <div class="tf-pill" title="Coque du Titanosaure">🦕 <div class="tf-hull-track"><div class="tf-hull-fill" style="width:${hullPct}%"></div></div> ${state.hull}/${state.maxHull}</div>
          <div class="tf-pill">🛡️ ${state.shieldsCur}/${state.shieldsMaxLayers}</div>
          <div class="tf-pill">💨 ${state.evasion}%</div>
          <div class="tf-pill ${o2 < 35 ? "warn" : ""}">🫁 ${o2}%</div>
          <div class="tf-pill">🦴 ${state.scrap}</div>
          <div class="tf-pill">🌿 ${state.fuel}</div>
          <div class="tf-pill">☄️ ${state.missiles}</div>
          <div class="tf-pill">⚙️ ${state.drones}</div>
          <div class="tf-pill tf-sector-pill" style="border-color:${sec.accent}" title="${esc(sec.name)} (${state.sectorIndex + 1}/3)">${sectorText}</div>
        </div>
        <div class="tf-top-actions">
          ${actionsHtml}
        </div>
      `;
      scheduleLayoutMetrics();
    }

    function renderContextBanner(state) {
      const aiming = state.aimingSlot >= 0 ? state.weapons[state.aimingSlot] : null;
      const aimingW = aiming ? D.WEAPON_BY_ID[aiming.weaponId] : null;
      const selCrew = state.selectedCrewUid ? state.crew.find((c) => c.uid === state.selectedCrewUid) : null;
      const showEnemyMini = currentIsMobile && Boolean(state.combat) && !(mobileDrawerOpen && mobileTab === "enemy");
      const c = state.combat;

      const key = `${state.aimingSlot}:${state.selectedCrewUid || ""}:${showEnemyMini}:${c ? `${Math.ceil(c.hull)}/${c.maxHull}:${c.shieldsCur}/${c.shieldsMax}` : ""}`;
      if (key === lastContextKey) return;
      lastContextKey = key;

      let html = "";
      if (aimingW) {
        html += `
          <div class="tf-context-bar">
            <span>🎯 Visée : ${aimingW.icon} ${esc(aimingW.name)} — Touchez une salle ennemie</span>
            <button class="tf-context-cancel" data-act="cancel">✕</button>
          </div>
        `;
      } else if (selCrew) {
        const sp = S.getSpecies(selCrew.speciesId);
        html += `
          <div class="tf-context-bar">
            <span>${sp.icon} ${esc(selCrew.name)} — Touchez une salle</span>
            <button class="tf-context-cancel" data-act="cancel">✕</button>
          </div>
        `;
      }

      if (showEnemyMini && c) {
        html += `
          <button class="tf-context-bar enemy-mini" data-act="open-enemy-tab">
            <span>${c.icon} ${esc(c.name)}</span>
            <span>❤️ ${Math.ceil(c.hull)}/${c.maxHull}</span>
            <span>🛡️ ${c.shieldsCur}/${c.shieldsMax}</span>
            <span style="color:#fde047;">🎯 Cibles</span>
          </button>
        `;
      }

      contextWrap.innerHTML = html;
    }

    function renderCrewCol(state) {
      if (currentIsMobile) return;
      const alienRoom = D.ROOM_BY_ID[state.alienRoomId] || D.ROOM_BY_ID.reactor;
      const alienPct = Math.round((state.alienHp / Math.max(1, state.alienMaxHp)) * 100);
      const crewSig = state.crew.map((cr) => `${cr.uid}:${cr.roomId}:${Math.round(cr.hp)}:${cr.uid === state.selectedCrewUid}`).join("|");
      const key = `${state.alienRoomId}:${alienPct}|${crewSig}`;
      if (key === lastCrewKey) return;
      lastCrewKey = key;

      let html = `
        <button class="tf-crew-card alien" data-crew="alien">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>👽 Commandant</strong>
            <span style="opacity:.85">${alienRoom.icon} ${alienRoom.short}</span>
          </div>
          <div class="tf-hp-bar"><div class="tf-hp-fill" style="width:${alienPct}%;background:#38bdf8;"></div></div>
          <span style="font-size:10px;opacity:.75;">Commandement / Améliorations</span>
        </button>
      `;

      for (const cr of state.crew) {
        const sp = S.getSpecies(cr.speciesId);
        const rm = D.ROOM_BY_ID[cr.roomId] || D.ROOM_BY_ID.reactor;
        const pct = Math.round((cr.hp / Math.max(1, cr.maxHp)) * 100);
        const sel = state.selectedCrewUid === cr.uid;
        html += `
          <button class="tf-crew-card ${sel ? "selected" : ""}" data-crew="${esc(cr.uid)}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${sp.icon} ${esc(cr.name)}</strong>
              <span style="opacity:.85">${rm.icon} ${rm.short}</span>
            </div>
            <div class="tf-hp-bar"><div class="tf-hp-fill" style="width:${pct}%;background:${pct < 35 ? "#ef4444" : "#4ade80"}"></div></div>
            <span style="font-size:10px;opacity:.78;">${esc(sp.roleBadge)}</span>
          </button>
        `;
      }

      crewCol.innerHTML = html;
    }

    function buildEnemyRoomsHtml(state, c) {
      const targetedRooms = new Set(state.weapons.map((w) => w.targetRoomId).filter(Boolean));
      let roomsHtml = "";
      for (const r of c.rooms) {
        const isTgt = targetedRooms.has(r.id);
        roomsHtml += `
          <button class="tf-enemy-room-btn ${isTgt ? "targeted" : ""}" data-er="${esc(r.id)}">
            <div>${r.icon} ${esc(r.name)}</div>
            <div style="font-size:10.5px;opacity:.85;">PV ${Math.ceil(r.hp)}/${r.maxHp}${r.fire > 0 ? " 🔥" : ""}${r.ionTimer > 0 ? " ⚡" : ""}</div>
          </button>
        `;
      }
      return roomsHtml;
    }

    function renderEnemyPanel(state) {
      if (currentIsMobile) return;
      if (!state.combat) {
        enemyPanel.classList.remove("open");
        lastEnemyKey = "";
        return;
      }
      enemyPanel.classList.add("open");
      const c = state.combat;
      const hullPct = Math.round((c.hull / Math.max(1, c.maxHull)) * 100);
      const tgtSig = state.weapons.map((w) => w.targetRoomId || "").join(",");
      const roomSig = c.rooms.map((r) => `${r.id}:${Math.ceil(r.hp)}:${r.fire > 0 ? 1 : 0}:${r.ionTimer > 0 ? 1 : 0}`).join("|");
      const wpnSig = c.weapons.map((ew) => Math.floor((ew.charge / Math.max(0.1, ew.cooldown)) * 20)).join(",");
      const structKey = `${c.typeId}:${Math.ceil(c.hull)}/${c.maxHull}:${c.shieldsCur}/${c.shieldsMax}:${c.evasion}:${tgtSig}:${roomSig}`;

      if (structKey === lastEnemyKey) {
        // Mise à jour en place des barres d'armes ennemies sans recréer les boutons
        const wNodes = enemyPanel.querySelectorAll("[data-ew-pct]");
        c.weapons.forEach((ew, idx) => {
          const pct = Math.min(100, Math.round((ew.charge / Math.max(0.1, ew.cooldown)) * 100));
          if (wNodes[idx]) wNodes[idx].textContent = `${pct}%`;
        });
        return;
      }
      lastEnemyKey = structKey;

      let wpnInfo = "";
      for (const ew of c.weapons) {
        const w = D.WEAPON_BY_ID[ew.weaponId];
        const pct = Math.min(100, Math.round((ew.charge / Math.max(0.1, ew.cooldown)) * 100));
        wpnInfo += `<div style="font-size:11px;display:flex;justify-content:space-between;"><span>${w ? w.icon + " " + esc(w.name) : "Arme"}</span><span data-ew-pct="1">${pct}%</span></div>`;
      }

      enemyPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${c.icon} ${esc(c.name)}</strong>
          <span style="font-size:11.5px;">🛡️ ${c.shieldsCur}/${c.shieldsMax}</span>
        </div>
        <div class="tf-hull-track" style="width:100%;"><div class="tf-hull-fill" style="width:${hullPct}%;background:#ef4444;"></div></div>
        <div style="font-size:11px;display:flex;justify-content:space-between;opacity:.86;">
          <span>Coque ${Math.ceil(c.hull)}/${c.maxHull}</span>
          <span>Esq. ${c.evasion}%</span>
        </div>
        ${wpnInfo}
        <div style="font-size:11px;color:#fca5a5;font-weight:800;">Cibler une salle ennemie :</div>
        <div class="tf-enemy-rooms">${buildEnemyRoomsHtml(state, c)}</div>
      `;
    }

    function updateWeaponProgressInPlace(container, state) {
      const activeFlags = C.getWeaponPowerUsed(state);
      state.weapons.forEach((slot, idx) => {
        const w = D.WEAPON_BY_ID[slot.weaponId];
        if (!w) return;
        const pct = Math.min(100, Math.round((slot.charge / Math.max(0.1, w.cooldown)) * 100));
        const fill = container.querySelector(`[data-wpn-fill="${idx}"]`);
        const lbl = container.querySelector(`[data-wpn-lbl="${idx}"]`);
        const btn = container.querySelector(`[data-wpn="${idx}"]`);
        if (fill) {
          fill.style.width = `${pct}%`;
          fill.style.background = pct >= 100 ? "#4ade80" : "#fb923c";
        }
        if (lbl) {
          const aiming = state.aimingSlot === idx;
          lbl.textContent = `${aiming ? "🎯 Cibler salle ennemie" : (pct >= 100 ? "✅ PRÊT" : `${pct}%`)}${w.missileCost ? " • ☄️1" : ""}`;
        }
        if (btn) {
          btn.classList.toggle("ready-fire", pct >= 100 && activeFlags[idx] && state.aimingSlot !== idx);
        }
      });
    }

    function renderBottomDeck(state) {
      if (currentIsMobile) return;
      const usedPwr = S.getUsedPower(state);
      const maxPwr = S.getEffectiveReactorMax(state);
      const freePwr = Math.max(0, maxPwr - usedPwr);
      const activeFlags = C.getWeaponPowerUsed(state);

      const sysSig = D.POWERED_SYSTEM_IDS.map((sid) => {
        const sys = state.systems[sid];
        return `${sys.level}:${sys.power}:${sys.damage}:${sys.ionTimer > 0 ? 1 : 0}:${sys.mannedBy ? 1 : 0}`;
      }).join("|");
      const wpnSig = state.weapons.map((sl, i) => `${sl.weaponId}:${activeFlags[i] ? 1 : 0}:${sl.autoFire ? 1 : 0}:${state.aimingSlot === i ? 1 : 0}`).join("|");
      const structKey = `${freePwr}/${maxPwr}|${sysSig}|${wpnSig}|${state.droneSchematics.join(",")}:${state.drones}`;

      if (structKey === lastBottomKey) {
        updateWeaponProgressInPlace(bottomDeck, state);
        return;
      }
      lastBottomKey = structKey;

      let sysHtml = "";
      for (const sid of D.POWERED_SYSTEM_IDS) {
        const cfg = D.SYSTEMS_CONFIG[sid];
        const sys = state.systems[sid];
        let pips = "";
        for (let i = 0; i < sys.level; i++) {
          const isDmg = i >= sys.level - sys.damage;
          const isIon = !isDmg && sys.ionTimer > 0;
          const isOn = !isDmg && !isIon && i < sys.power;
          pips += `<span class="tf-pip ${isDmg ? "dmg" : isIon ? "ion" : isOn ? "on" : ""}"></span>`;
        }
        const canMinus = sys.power > 0;
        const canPlus = freePwr > 0 && sys.power < Math.max(0, sys.level - sys.damage);
        sysHtml += `
          <div class="tf-sys-card" title="${esc(cfg.name)}">
            <div style="font-size:11.5px;font-weight:800;">${cfg.icon} ${sys.mannedBy ? "★" : ""}</div>
            <div class="tf-pips">${pips}</div>
            <div class="tf-sys-ctrls">
              <button class="tf-mini-btn" data-sys="${sid}" data-d="-1" ${canMinus ? "" : "disabled"}>−</button>
              <button class="tf-mini-btn" data-sys="${sid}" data-d="1" ${canPlus ? "" : "disabled"}>+</button>
            </div>
          </div>
        `;
      }

      let wpnHtml = "";
      state.weapons.forEach((slot, idx) => {
        const w = D.WEAPON_BY_ID[slot.weaponId];
        if (!w) return;
        const powered = activeFlags[idx];
        const pct = Math.min(100, Math.round((slot.charge / Math.max(0.1, w.cooldown)) * 100));
        const aiming = state.aimingSlot === idx;
        wpnHtml += `
          <div class="tf-wpn-wrap">
            <button class="tf-wpn-btn ${aiming ? "aiming" : (pct >= 100 && powered ? "ready-fire" : "")} ${powered ? "" : "off"}" data-wpn="${idx}">
              <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:6px;min-width:0;">
                <span class="tf-wpn-name">[${idx + 1}] ${w.icon} ${esc(w.name)}</span>
                <span style="flex-shrink:0;">⚡${w.powerCost}</span>
              </div>
              <div class="tf-charge-track"><div class="tf-charge-fill" data-wpn-fill="${idx}" style="width:${pct}%;background:${pct >= 100 ? "#4ade80" : "#fb923c"}"></div></div>
              <div style="font-size:10px;opacity:.86;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" data-wpn-lbl="${idx}">${aiming ? "🎯 Cibler salle ennemie" : (pct >= 100 ? "✅ PRÊT" : `${pct}%`)}${w.missileCost ? " • ☄️1" : ""}</div>
            </button>
            <button class="tf-btn tf-auto-btn ${slot.autoFire ? "ready" : "subtle"}" data-auto="${idx}">${slot.autoFire ? "🔁 Auto: ON" : "Auto: OFF"}</button>
          </div>
        `;
      });

      let droneHtml = "";
      for (const did of state.droneSchematics) {
        const dr = D.DRONE_BY_ID[did];
        if (!dr) continue;
        droneHtml += `<button class="tf-btn" data-drone="${did}" title="${esc(dr.desc)}">${dr.icon} Lancer (⚙️1, ⚡${dr.powerCost})</button>`;
      }

      bottomDeck.innerHTML = `
        <div class="tf-reactor-box">
          <span style="font-size:9.5px;font-weight:800;color:#fde047;">⚡ RÉACT.</span>
          <strong style="font-size:15px;color:#fef08a;">${freePwr}/${maxPwr}</strong>
          <span style="font-size:9px;opacity:.75;">dispo</span>
        </div>
        <div class="tf-sys-group">${sysHtml}</div>
        <div class="tf-weapons-group">${wpnHtml}</div>
        <div class="tf-deck-util-col">
          ${droneHtml}
          <div style="display:flex;gap:4px;">
            <button class="tf-btn" data-doors="open" title="Ouvrir toutes les portes intérieures">🚪 Ouvrir</button>
            <button class="tf-btn" data-doors="close" title="Fermer toutes les portes & sas">🔒 Fermer</button>
          </div>
        </div>
      `;
      scheduleLayoutMetrics();
    }

    function renderMobileDock(state) {
      if (!currentIsMobile) return;

      // Auto-gestion intelligente à l'entrée / sortie de combat
      const inCombat = Boolean(state.combat);
      if (inCombat && !wasInCombat) {
        mobileTab = "weapons";
        mobileDrawerOpen = true;
      } else if (!inCombat && wasInCombat && mobileTab === "enemy") {
        mobileTab = "weapons";
      }
      wasInCombat = inCombat;

      const usedPwr = S.getUsedPower(state);
      const maxPwr = S.getEffectiveReactorMax(state);
      const freePwr = Math.max(0, maxPwr - usedPwr);
      const activeFlags = C.getWeaponPowerUsed(state);

      let readyWeapons = 0;
      state.weapons.forEach((slot, idx) => {
        const w = D.WEAPON_BY_ID[slot.weaponId];
        if (w && activeFlags[idx] && slot.charge >= w.cooldown) readyWeapons++;
      });

      const lowHpCrew = state.crew.some((cr) => cr.hp < cr.maxHp * 0.4);
      const c = state.combat;

      const sysSig = D.POWERED_SYSTEM_IDS.map((sid) => {
        const sys = state.systems[sid];
        return `${sys.level}:${sys.power}:${sys.damage}:${sys.ionTimer > 0 ? 1 : 0}:${sys.mannedBy ? 1 : 0}`;
      }).join("|");
      const wpnSig = state.weapons.map((sl, i) => `${sl.weaponId}:${activeFlags[i] ? 1 : 0}:${sl.autoFire ? 1 : 0}:${state.aimingSlot === i ? 1 : 0}:${sl.targetRoomId || ""}`).join("|");
      const crewSig = state.crew.map((cr) => `${cr.uid}:${cr.roomId}:${Math.round(cr.hp)}:${cr.uid === state.selectedCrewUid}`).join("|");
      const enemySig = c ? `${c.typeId}:${Math.ceil(c.hull)}/${c.maxHull}:${c.shieldsCur}/${c.shieldsMax}:${c.rooms.map((r) => `${r.id}:${Math.ceil(r.hp)}:${r.fire > 0 ? 1 : 0}:${r.ionTimer > 0 ? 1 : 0}`).join(",")}` : "none";

      const structKey = `${mobileTab}:${mobileDrawerOpen}:${freePwr}/${maxPwr}:${readyWeapons}:${lowHpCrew}:${state.alienRoomId}:${Math.round(state.alienHp)}:${state.droneSchematics.join(",")}:${state.drones}:${sysSig}|${wpnSig}|${crewSig}|${enemySig}`;

      if (structKey === lastMobileDockKey) {
        if (mobileDrawerOpen && mobileTab === "weapons") {
          updateWeaponProgressInPlace(mobileDrawer, state);
        } else if (mobileDrawerOpen && mobileTab === "enemy" && c) {
          const wNodes = mobileDrawer.querySelectorAll("[data-ew-pct]");
          c.weapons.forEach((ew, idx) => {
            const pct = Math.min(100, Math.round((ew.charge / Math.max(0.1, ew.cooldown)) * 100));
            if (wNodes[idx]) wNodes[idx].textContent = `${pct}%`;
          });
        }
        return;
      }
      lastMobileDockKey = structKey;

      // 1. Tab Bar
      const tabs = [
        {
          id: "weapons",
          icon: "🔥",
          label: "Armes",
          badge: state.aimingSlot >= 0 ? "🎯" : (readyWeapons > 0 ? `${readyWeapons}` : ""),
          badgeClass: readyWeapons > 0 ? "green" : "",
        },
        {
          id: "power",
          icon: "⚡",
          label: "Énergie",
          badge: `${freePwr}/${maxPwr}`,
          badgeClass: freePwr > 0 ? "green" : "",
        },
        {
          id: "crew",
          icon: "🦖",
          label: "Équipe",
          badge: `${state.crew.length}`,
          badgeClass: lowHpCrew ? "red" : "",
        },
      ];
      if (inCombat) {
        tabs.push({
          id: "enemy",
          icon: "🎯",
          label: "Ennemi",
          badge: `${Math.ceil(c.hull)}`,
          badgeClass: "red",
          alert: true,
        });
      }
      tabs.push({
        id: "tactical",
        icon: "🚪",
        label: "Tactique",
        badge: state.droneSchematics.length > 0 ? `⚙️${state.drones}` : "",
        badgeClass: "",
      });

      mobileTabBar.innerHTML =
        tabs
          .map((t) => {
            const isActive = mobileDrawerOpen && mobileTab === t.id;
            return `
              <button class="tf-tab-btn ${isActive ? "active" : ""} ${t.alert ? "alert" : ""}" data-mtab="${t.id}">
                <span class="tf-tab-icon">${t.icon}</span>
                <span class="tf-tab-lbl">${t.label}</span>
                ${t.badge ? `<span class="tf-tab-badge ${t.badgeClass}">${t.badge}</span>` : ""}
              </button>
            `;
          })
          .join("") +
        `<button class="tf-collapse-btn" data-mcollapse="1" aria-label="${mobileDrawerOpen ? "Réduire" : "Ouvrir"}">${mobileDrawerOpen ? "▾" : "▴"}</button>`;

      // 2. Drawer
      mobileDrawer.classList.toggle("collapsed", !mobileDrawerOpen);
      scheduleLayoutMetrics();
      if (!mobileDrawerOpen) return;

      if (mobileTab === "weapons") {
        let quickTargetsHtml = "";
        if (inCombat && state.aimingSlot >= 0) {
          const w = D.WEAPON_BY_ID[state.weapons[state.aimingSlot]?.weaponId];
          quickTargetsHtml = `
            <div class="tf-quick-targets">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:#fef08a;">
                <span>🎯 Cibler avec ${w ? `${w.icon} ${esc(w.name)}` : "l'arme"} :</span>
                <button class="tf-context-cancel" data-act="cancel">Annuler</button>
              </div>
              <div class="tf-quick-targets-row">${buildEnemyRoomsHtml(state, c)}</div>
            </div>
          `;
        }

        let wpnHtml = "";
        state.weapons.forEach((slot, idx) => {
          const w = D.WEAPON_BY_ID[slot.weaponId];
          if (!w) return;
          const powered = activeFlags[idx];
          const pct = Math.min(100, Math.round((slot.charge / Math.max(0.1, w.cooldown)) * 100));
          const aiming = state.aimingSlot === idx;
          wpnHtml += `
            <div class="tf-m-wpn-card">
              <button class="tf-wpn-btn ${aiming ? "aiming" : (pct >= 100 && powered ? "ready-fire" : "")} ${powered ? "" : "off"}" data-wpn="${idx}">
                <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:6px;min-width:0;">
                  <span class="tf-wpn-name">${w.icon} ${esc(w.name)}</span>
                  <span style="flex-shrink:0;">⚡${w.powerCost}</span>
                </div>
                <div class="tf-charge-track"><div class="tf-charge-fill" data-wpn-fill="${idx}" style="width:${pct}%;background:${pct >= 100 ? "#4ade80" : "#fb923c"}"></div></div>
                <div style="font-size:11px;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" data-wpn-lbl="${idx}">${aiming ? "🎯 Choisissez une salle" : (pct >= 100 ? "✅ PRÊT À TIRER" : `${pct}%`)}${w.missileCost ? " • ☄️1" : ""}</div>
              </button>
              <button class="tf-btn tf-auto-btn ${slot.autoFire ? "ready" : "subtle"}" data-auto="${idx}">${slot.autoFire ? "🔁 Auto-tir : ON" : "Auto-tir : OFF"}</button>
            </div>
          `;
        });

        mobileDrawer.innerHTML = `
          <div class="tf-drawer-head">
            <span>🔥 Armement (${inCombat ? "Combat actif" : "Hors combat"})</span>
            <span style="font-size:11px;opacity:.8;">Énergie Armes : ${S.getSystemEffectivePower(state, "weapons")}</span>
          </div>
          ${quickTargetsHtml}
          <div class="tf-m-wpn-grid">${wpnHtml}</div>
        `;
        return;
      }

      if (mobileTab === "power") {
        let sysHtml = "";
        for (const sid of D.POWERED_SYSTEM_IDS) {
          const cfg = D.SYSTEMS_CONFIG[sid];
          const sys = state.systems[sid];
          let pips = "";
          for (let i = 0; i < sys.level; i++) {
            const isDmg = i >= sys.level - sys.damage;
            const isIon = !isDmg && sys.ionTimer > 0;
            const isOn = !isDmg && !isIon && i < sys.power;
            pips += `<span class="tf-pip ${isDmg ? "dmg" : isIon ? "ion" : isOn ? "on" : ""}"></span>`;
          }
          const canMinus = sys.power > 0;
          const canPlus = freePwr > 0 && sys.power < Math.max(0, sys.level - sys.damage);
          sysHtml += `
            <div class="tf-m-sys-card">
              <div class="tf-m-sys-top">
                <span class="tf-m-sys-name">${cfg.icon} ${esc(cfg.name)} ${sys.mannedBy ? "★" : ""}</span>
                <div class="tf-pips">${pips}</div>
              </div>
              <div class="tf-m-sys-btns">
                <button class="tf-m-pwr-btn" data-sys="${sid}" data-d="-1" ${canMinus ? "" : "disabled"}>−</button>
                <button class="tf-m-pwr-btn plus" data-sys="${sid}" data-d="1" ${canPlus ? "" : "disabled"}>+</button>
              </div>
            </div>
          `;
        }
        mobileDrawer.innerHTML = `
          <div class="tf-drawer-head">
            <span>⚡ Réacteur : <strong style="color:#fde047;">${freePwr} / ${maxPwr}</strong> barres dispo</span>
            <span style="font-size:11px;opacity:.75;">★ = Poste occupé</span>
          </div>
          <div class="tf-m-sys-grid">${sysHtml}</div>
        `;
        return;
      }

      if (mobileTab === "crew") {
        const alienRoom = D.ROOM_BY_ID[state.alienRoomId] || D.ROOM_BY_ID.reactor;
        const alienPct = Math.round((state.alienHp / Math.max(1, state.alienMaxHp)) * 100);
        const selCrew = state.selectedCrewUid ? state.crew.find((cr) => cr.uid === state.selectedCrewUid) : null;

        let roomChipsHtml = "";
        if (selCrew) {
          const sp = S.getSpecies(selCrew.speciesId);
          roomChipsHtml = `
            <div class="tf-room-chips">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:#fef08a;">
                <span>Envoyer ${sp.icon} ${esc(selCrew.name)} vers :</span>
                <button class="tf-context-cancel" data-act="cancel">Annuler</button>
              </div>
              <div class="tf-room-chips-grid">
                ${D.ROOMS.map((rm) => `<button class="tf-room-chip ${selCrew.roomId === rm.id ? "cur" : ""}" data-send-room="${rm.id}">${rm.icon} ${rm.short}</button>`).join("")}
              </div>
            </div>
          `;
        }

        let cardsHtml = `
          <button class="tf-crew-card alien" data-crew="alien">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>👽 Alien</strong>
              <span style="opacity:.85">${alienRoom.icon} ${alienRoom.short}</span>
            </div>
            <div class="tf-hp-bar"><div class="tf-hp-fill" style="width:${alienPct}%;background:#38bdf8;"></div></div>
            <span style="font-size:10px;opacity:.78;">Améliorations</span>
          </button>
        `;
        for (const cr of state.crew) {
          const sp = S.getSpecies(cr.speciesId);
          const rm = D.ROOM_BY_ID[cr.roomId] || D.ROOM_BY_ID.reactor;
          const pct = Math.round((cr.hp / Math.max(1, cr.maxHp)) * 100);
          const sel = state.selectedCrewUid === cr.uid;
          cardsHtml += `
            <button class="tf-crew-card ${sel ? "selected" : ""}" data-crew="${esc(cr.uid)}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${sp.icon} ${esc(cr.name)}</strong>
                <span style="opacity:.85">${rm.icon} ${rm.short}</span>
              </div>
              <div class="tf-hp-bar"><div class="tf-hp-fill" style="width:${pct}%;background:${pct < 35 ? "#ef4444" : "#4ade80"}"></div></div>
              <span style="font-size:10px;opacity:.78;">${esc(sp.roleBadge)}</span>
            </button>
          `;
        }

        mobileDrawer.innerHTML = `
          <div class="tf-drawer-head">
            <span>🦖 Équipage (${state.crew.length} dinos)</span>
            <span style="font-size:11px;opacity:.75;">Touchez un dino puis une salle</span>
          </div>
          ${roomChipsHtml}
          <div class="tf-m-crew-grid">${cardsHtml}</div>
        `;
        return;
      }

      if (mobileTab === "enemy" && c) {
        const hullPct = Math.round((c.hull / Math.max(1, c.maxHull)) * 100);
        let wpnInfo = "";
        for (const ew of c.weapons) {
          const w = D.WEAPON_BY_ID[ew.weaponId];
          const pct = Math.min(100, Math.round((ew.charge / Math.max(0.1, ew.cooldown)) * 100));
          wpnInfo += `<div style="font-size:11.5px;display:flex;justify-content:space-between;margin-bottom:3px;"><span>${w ? w.icon + " " + esc(w.name) : "Arme"}</span><strong data-ew-pct="1">${pct}%</strong></div>`;
        }
        mobileDrawer.innerHTML = `
          <div class="tf-drawer-head" style="color:#fca5a5;">
            <span>${c.icon} ${esc(c.name)}</span>
            <span>🛡️ ${c.shieldsCur}/${c.shieldsMax} • 💨 ${c.evasion}%</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
            <div class="tf-hull-track" style="flex:1;height:10px;"><div class="tf-hull-fill" style="width:${hullPct}%;background:#ef4444;"></div></div>
            <strong style="font-size:12px;">${Math.ceil(c.hull)}/${c.maxHull}</strong>
          </div>
          ${wpnInfo}
          <div style="font-size:11.5px;color:#fca5a5;font-weight:800;margin:6px 0 5px;">Touchez une salle ennemie à cibler :</div>
          <div class="tf-enemy-rooms">${buildEnemyRoomsHtml(state, c)}</div>
        `;
        return;
      }

      // Tab "tactical" (Drones & Portes)
      let droneHtml = "";
      for (const did of state.droneSchematics) {
        const dr = D.DRONE_BY_ID[did];
        if (!dr) continue;
        droneHtml += `<button class="tf-btn" style="width:100%;min-height:44px;margin-bottom:6px;" data-drone="${did}">${dr.icon} Lancer ${esc(dr.name)} (⚙️1, ⚡${dr.powerCost})</button>`;
      }
      mobileDrawer.innerHTML = `
        <div class="tf-drawer-head">
          <span>🚪 Portes, Sas & Drones</span>
          <span style="font-size:11px;opacity:.75;">⚙️ ${state.drones} pièces</span>
        </div>
        ${droneHtml}
        <div class="tf-m-tact-row">
          <button class="tf-btn" data-doors="open">🚪 Ouvrir portes</button>
          <button class="tf-btn danger" data-doors="close">🔒 Fermer tout</button>
        </div>
        <p style="font-size:11px;opacity:.75;margin:8px 0 0;line-height:1.35;">
          Astuce : touchez directement les portes ou les sas ouest sur le Titanosaure pour vider l'air et étouffer les incendies.
        </p>
      `;
    }

    function renderModal(state) {
      const m = state.modalOpen;
      const key = m ? `${m}:${state.sectorIndex}:${state.sectorMap?.currentNodeId}:${state.scrap}:${state.hull}:${state.reactorMax}:${state.crew.length}:${state.weapons.length}:${state.activeEvent?.id || ""}:${Math.floor((state.ftlCharge || 0) * 20)}` : "";
      if (!m) {
        modalBackdrop.classList.remove("open");
        lastModalKey = "";
        return;
      }
      if (key === lastModalKey) return;
      lastModalKey = key;
      modalBackdrop.classList.add("open");

      if (m === "map") {
        const cur = state.sectorMap.nodes.find((n) => n.id === state.sectorMap.currentNodeId);
        const sec = D.SECTORS[state.sectorIndex] || D.SECTORS[0];
        const canJump = !state.combat || state.ftlCharge >= 1;
        const mapX = (nx) => 11 + nx * 78;
        const mapY = (ny) => 13 + ny * 74;

        const lines = [];
        const seenPairs = new Set();
        for (const n of state.sectorMap.nodes) {
          for (const lid of n.links) {
            const pair = [n.id, lid].sort().join("|");
            if (seenPairs.has(pair)) continue;
            seenPairs.add(pair);
            const t = state.sectorMap.nodes.find((x) => x.id === lid);
            if (!t) continue;
            lines.push(`<line x1="${mapX(n.x)}%" y1="${mapY(n.y)}%" x2="${mapX(t.x)}%" y2="${mapY(t.y)}%" stroke="rgba(148,163,184,0.45)" stroke-width="2" />`);
          }
        }
        const nodesHtml = state.sectorMap.nodes
          .map((n) => {
            const isCur = n.id === cur.id;
            const reach = !isCur && cur.links.includes(n.id) && canJump;
            return `<button class="tf-node-btn ${isCur ? "current" : reach ? "reach" : ""}" style="left:${mapX(n.x)}%;top:${mapY(n.y)}%;" data-jump="${n.id}" ${reach ? "" : "disabled"}>${n.icon} ${esc(n.label)}</button>`;
          })
          .join("");

        modalBackdrop.innerHTML = `
          <div class="tf-modal">
            <div class="tf-modal-head">
              <div class="tf-modal-title">🗺️ Carte FTL — ${esc(sec.name)}</div>
              <button class="tf-btn" data-close="1">✕ Fermer</button>
            </div>
            <div class="tf-modal-body">
              <p style="font-size:12.5px;margin:0 0 10px;opacity:.88;line-height:1.4;">
                ${state.combat && !canJump ? "⏳ Chargez les moteurs pour sauter hors du combat (" + Math.round(state.ftlCharge * 100) + "%)." : "Touchez une balise verte reliée (coût : 1 🌿 Baie). Faites glisser la carte horizontalement si besoin."}
              </p>
              <div class="tf-map-scroll" data-map-scroll="1">
                <div class="tf-map-canvas">
                  <div style="position:absolute;inset:0 auto 0 0;width:${Math.max(0, state.stormX * 100)}%;background:rgba(239,68,68,0.22);border-right:2px dashed #ef4444;"></div>
                  <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">${lines.join("")}</svg>
                  ${nodesHtml}
                </div>
              </div>
            </div>
          </div>
        `;
        const scroller = modalBackdrop.querySelector("[data-map-scroll]");
        if (scroller && cur) {
          const targetScroll = Math.max(0, (mapX(cur.x) / 100) * scroller.scrollWidth - scroller.clientWidth * 0.45);
          scroller.scrollLeft = targetScroll;
        }
        return;
      }

      if (m === "event" && state.activeEvent) {
        const ev = state.activeEvent;
        const choicesHtml = ev.choices
          .map((ch, idx) => {
            const ok = C.isEventChoiceAvailable(state, ch);
            return `<button class="tf-choice-btn ${ch.blue ? "blue" : ""}" data-ev-ch="${idx}" ${ok ? "" : "disabled"}>${ch.blue ? "💠 " : ""}${esc(ch.label)}</button>`;
          })
          .join("");
        modalBackdrop.innerHTML = `
          <div class="tf-modal">
            <div class="tf-modal-head">
              <div class="tf-modal-title">${ev.icon} ${esc(ev.title)}</div>
            </div>
            <div class="tf-modal-body">
              <p style="font-size:14px;line-height:1.5;margin:0 0 14px;">${esc(ev.text)}</p>
              <div>${choicesHtml}</div>
            </div>
          </div>
        `;
        return;
      }

      if (m === "shop" && state.shopStock) {
        const st = state.shopStock;
        const recSp = S.getSpecies(st.recruitId);
        const dr = D.DRONE_BY_ID[st.droneId];
        const wHtml = st.weapons
          .map((it, idx) => {
            const w = D.WEAPON_BY_ID[it.id];
            if (!w) return "";
            const can = !it.sold && state.scrap >= w.price && state.weapons.length < 3;
            return `<div class="tf-card"><strong>${w.icon} ${esc(w.name)}</strong><span>${esc(w.desc)}</span><button class="tf-btn" data-buy="weapon" data-val="${idx}" ${can ? "" : "disabled"}>${it.sold ? "Vendu" : `Acheter (${w.price} 🦴)`}</button></div>`;
          })
          .join("");

        modalBackdrop.innerHTML = `
          <div class="tf-modal">
            <div class="tf-modal-head">
              <div class="tf-modal-title">🛒 Comptoir (🦴 ${state.scrap} Fossiles)</div>
              <button class="tf-btn" data-close="1">✕ Fermer</button>
            </div>
            <div class="tf-modal-body">
              <div class="tf-grid2">
                <div class="tf-card">
                  <strong>🔧 Réparations & Ravitaillement</strong>
                  <button class="tf-btn" data-buy="repair2">+3 Coque (6 🦴)</button>
                  <button class="tf-btn" data-buy="fuel">+2 🌿 Baies (5 🦴)</button>
                  <button class="tf-btn" data-buy="missile">+2 ☄️ Épines (6 🦴)</button>
                  <button class="tf-btn" data-buy="dronePart">+2 ⚙️ Pièces Drone (8 🦴)</button>
                </div>
                <div class="tf-card">
                  <strong>${recSp.icon} Recruter : ${esc(recSp.name)}</strong>
                  <span>${esc(recSp.desc)}</span>
                  <button class="tf-btn" data-buy="recruit" ${!st.recruitSold && state.scrap >= recSp.cost && state.crew.length < 6 ? "" : "disabled"}>${st.recruitSold ? "Recruté" : `Recruter (${recSp.cost} 🦴)`}</button>
                </div>
                ${wHtml}
                ${dr ? `<div class="tf-card"><strong>${dr.icon} ${esc(dr.name)}</strong><span>${esc(dr.desc)}</span><button class="tf-btn" data-buy="droneSchematic" ${!st.droneSold && state.scrap >= dr.price && !state.droneSchematics.includes(dr.id) ? "" : "disabled"}>${st.droneSold ? "Vendu" : `Acheter (${dr.price} 🦴)`}</button></div>` : ""}
              </div>
            </div>
          </div>
        `;
        return;
      }

      if (m === "upgrade") {
        const rxCost = 20 + Math.max(0, state.reactorMax - 8) * 5;
        let sysCards = "";
        for (const sid of Object.keys(D.SYSTEMS_CONFIG)) {
          const cfg = D.SYSTEMS_CONFIG[sid];
          const sys = state.systems[sid];
          const cost = cfg.upgradeCosts[sys.level] || 40;
          const maxed = sys.level >= cfg.maxCap;
          sysCards += `
            <div class="tf-card">
              <strong>${cfg.icon} ${esc(cfg.name)} (Niv. ${sys.level}/${cfg.maxCap})</strong>
              <span style="opacity:.82;">${esc(D.ROOM_BY_ID[cfg.roomId]?.desc || "")}</span>
              <button class="tf-btn" data-upg="${sid}" ${maxed || state.scrap < cost ? "disabled" : ""}>${maxed ? "Max" : `Améliorer (${cost} 🦴)`}</button>
            </div>
          `;
        }
        modalBackdrop.innerHTML = `
          <div class="tf-modal">
            <div class="tf-modal-head">
              <div class="tf-modal-title">👽 Améliorations (🦴 ${state.scrap})</div>
              <button class="tf-btn" data-close="1">✕ Fermer</button>
            </div>
            <div class="tf-modal-body">
              <p style="font-size:12.5px;margin:0 0 11px;opacity:.86;line-height:1.4;">
                Astuce : déplacez l'<strong>Alien</strong> ou envoyez vos <strong>petits dinosaures</strong> dans les salles via l'onglet Équipe ou en touchant les salles. Touchez les portes/sas pour gérer l'O₂ !
              </p>
              <div class="tf-grid2">
                <div class="tf-card">
                  <strong>⚡ Cœur Réacteur (${state.reactorMax}/18)</strong>
                  <span>Ajoute +1 barre d'énergie utilisable simultanément.</span>
                  <button class="tf-btn" data-upg="reactor" ${state.reactorMax >= 18 || state.scrap < rxCost ? "disabled" : ""}>${state.reactorMax >= 18 ? "Max" : `Améliorer (${rxCost} 🦴)`}</button>
                </div>
                <div class="tf-card">
                  <strong>🩹 Patch de Carapace (+4 Coque)</strong>
                  <span>Réparation d'urgence de la coque du Titanosaure.</span>
                  <button class="tf-btn" data-upg="hullPatch" ${state.hull >= state.maxHull || state.scrap < 10 ? "disabled" : ""}>Réparer (10 🦴)</button>
                </div>
                ${sysCards}
              </div>
            </div>
          </div>
        `;
        return;
      }

      if (m === "gameover") {
        modalBackdrop.innerHTML = `
          <div class="tf-modal" style="text-align:center;">
            <div class="tf-modal-head" style="justify-content:center;">
              <div class="tf-modal-title" style="font-size:21px;">
                ${state.victory ? "🏆 VICTOIRE SUR L'AMIRAL CHRONOS !" : "💀 CITADELLE PERDUE"}
              </div>
            </div>
            <div class="tf-modal-body">
              <p style="font-size:14.5px;opacity:.92;line-height:1.45;">
                ${state.victory ? "Votre Titanosaure, l'Alien et votre équipage de petits dinosaures ont libéré les 3 secteurs !" : "La coque du Titanosaure ou votre Commandant Alien a succombé."}
              </p>
              <p style="font-size:13px;opacity:.8;margin-top:8px;">Balises visitées : ${state.beaconsVisited} • Ennemis vaincus : ${state.kills} • Fossiles : ${state.scrap}</p>
              <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:14px;">
                <button class="tf-btn ready" style="padding:12px 20px;font-size:14.5px;" data-reset="1">🔄 Nouvelle Expédition</button>
                <button class="tf-btn danger" style="padding:12px 20px;font-size:14.5px;" data-act="quit">🚀 Retour au biome</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    function sync(state, force = false) {
      if (!ensureDom()) return;
      latestState = state;
      const now = Date.now();
      if (!force && now - lastSyncAt < 110 && !state.modalOpen) return;
      lastSyncAt = now;
      updateViewportClasses();
      renderTopBar(state);
      renderContextBanner(state);
      renderCrewCol(state);
      renderEnemyPanel(state);
      renderBottomDeck(state);
      renderMobileDock(state);
      renderModal(state);
    }

    function destroy() {
      if (layoutRafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(layoutRafId);
        layoutRafId = 0;
      }
      if (resizeListener && typeof window !== "undefined") {
        window.removeEventListener("resize", resizeListener);
        window.removeEventListener("orientationchange", resizeListener);
        resizeListener = null;
      }
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      lastTopKey = "";
      lastContextKey = "";
      lastCrewKey = "";
      lastEnemyKey = "";
      lastBottomKey = "";
      lastMobileDockKey = "";
      lastModalKey = "";
      latestState = null;
    }

    return { ensureDom, sync, destroy };
  }

  TF.ui = { createUI };
})();
