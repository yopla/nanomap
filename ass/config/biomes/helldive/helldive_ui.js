// Interface complète du biome Cratère Helldive :
// - Prompt Télescope en Hub
// - Menu Télescope (3 missions génératives + bouton Recréer 3 missions + Valider)
// - Menu Équipement (aperçu carte + 6 armes + 6 stratagèmes + Déployer)
// - HUD tactique en mission (PV/Bouclier, Objectifs, Stratagèmes + D-pad, Bouton Tir/Auto-Tir)
// - Minimap tactique (ouverte en appuyant sur l'alien, avec bouton Quitter la mission)
// - Écran de débriefing (Victoire / Défaite)
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});

  const STYLE_ID = "helldive-ui-style";
  const ROOT_ID = "helldive-ui-root";

  const ARROW_GLYPH = { up: "↑", down: "↓", left: "←", right: "→" };

  function createUI(actions) {
    let root = null;
    let els = {};
    let lastHudSyncAt = 0;
    let minimapZoom = 1.0;
    let minimapPanX = 0;
    let minimapPanY = 0;
    let lastMinimapState = null;
    let lastMinimapEnv = null;
    let lastLoadoutState = null;
    let previewHover = null;
    let dropErrorTimeout = null;
    let minimapDrag = null;
    let minimapPinchDist = 0;
    let manualFiring = false;
    let windowCleanupFns = [];
    const stratSlotButtons = new Map();
    const hudWeaponButtons = new Map();
    let lastCodeSig = "";

    function injectStyle() {
      if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
      const st = document.createElement("style");
      st.id = STYLE_ID;
      st.textContent = `
        #${ROOT_ID} {
          position: fixed;
          inset: 0;
          z-index: 200;
          pointer-events: none;
          font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
          color: #f8f5ef;
          user-select: none;
          -webkit-user-select: none;
        }
        .hd-btn {
          pointer-events: auto;
          cursor: pointer;
          touch-action: manipulation;
          border: 1.5px solid rgba(255, 183, 3, 0.55);
          background: rgba(24, 20, 26, 0.92);
          color: #ffe8b3;
          border-radius: 12px;
          padding: 10px 16px;
          font-weight: 800;
          font-size: 15px;
          transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
        }
        .hd-btn:hover { background: rgba(45, 34, 24, 0.96); border-color: #ffb703; }
        .hd-btn:active { transform: scale(0.96); }
        .hd-btn-primary {
          background: linear-gradient(135deg, #ffb703, #fb8500);
          color: #19120b;
          border-color: #ffd166;
        }
        .hd-btn-primary:hover { background: linear-gradient(135deg, #ffd166, #ffb703); }
        .hd-btn-danger {
          background: rgba(145, 22, 38, 0.9);
          border-color: #ff4d6d;
          color: #fff;
        }
        .hd-btn-cyan {
          background: rgba(18, 62, 68, 0.92);
          border-color: #38e0d1;
          color: #d6fff9;
        }
        .hd-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        /* Hub Prompt */
        #hd-hub-prompt {
          position: fixed;
          bottom: max(76px, env(safe-area-inset-bottom, 76px));
          left: 50%;
          transform: translateX(-50%);
          display: none;
          gap: 10px;
          align-items: center;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(18, 14, 20, 0.9);
          border: 2px solid #ffb703;
          box-shadow: 0 10px 30px rgba(0,0,0,0.55);
          pointer-events: auto;
        }
        #hd-hub-prompt.open { display: flex; }

        /* Modals */
        .hd-modal-backdrop {
          position: fixed;
          inset: 0;
          display: none;
          align-items: center;
          justify-content: center;
          padding: var(--settings-safe-top, 66px) max(16px, env(safe-area-inset-right, 16px)) max(16px, env(safe-area-inset-bottom, 16px)) max(16px, env(safe-area-inset-left, 16px));
          background: rgba(8, 7, 12, 0.78);
          backdrop-filter: blur(5px);
          pointer-events: auto;
          z-index: 120;
        }
        .hd-modal-backdrop.open { display: flex; }
        .hd-modal {
          width: min(940px, 96vw);
          max-height: 100%;
          overflow: hidden;
          background: #16131a;
          border: 2px solid #ffb703;
          border-radius: 18px;
          padding: 20px 22px;
          box-shadow: 0 22px 60px rgba(0, 0, 0, 0.75);
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        .hd-modal-body {
          overflow-y: auto;
          flex: 1 1 auto;
          min-height: 0;
          padding-right: 4px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .hd-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border-bottom: 1px solid rgba(255, 183, 3, 0.25);
          padding-bottom: 10px;
          flex-shrink: 0;
        }
        .hd-modal-title {
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0.4px;
          color: #ffb703;
          text-transform: uppercase;
        }
        .hd-missions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(255px, 1fr));
          gap: 12px;
        }
        .hd-card {
          border: 1.5px solid rgba(255, 255, 255, 0.16);
          background: rgba(28, 24, 34, 0.92);
          border-radius: 14px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          cursor: pointer;
          transition: border-color 0.15s ease, transform 0.12s ease, background 0.15s ease;
        }
        .hd-card:hover { border-color: rgba(255, 183, 3, 0.65); }
        .hd-card.selected {
          border-color: #ffb703;
          background: rgba(58, 42, 20, 0.72);
          box-shadow: 0 0 18px rgba(255, 183, 3, 0.24);
        }
        .hd-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 800;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
        }
        .hd-footer-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding-top: 10px;
          border-top: 1px solid rgba(255, 183, 3, 0.28);
          flex-shrink: 0;
        }

        /* Loadout */
        .hd-loadout-split {
          display: grid;
          grid-template-columns: 280px 1fr;
          gap: 14px;
          align-items: start;
        }
        @media (max-width: 720px) {
          .hd-loadout-split { grid-template-columns: 1fr; }
        }
        #hd-preview-canvas {
          width: 264px;
          height: 264px;
          max-width: 100%;
          aspect-ratio: 1 / 1;
          display: block;
          margin: 0 auto;
          border-radius: 12px;
          border: 2px solid #ffb703;
          background: #141016;
          flex-shrink: 0;
          cursor: crosshair;
          touch-action: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        #hd-preview-canvas.has-drop {
          border-color: #80ed99;
          box-shadow: 0 0 14px rgba(128, 237, 153, 0.28);
        }
        #hd-preview-canvas.needs-drop {
          border-color: #ffb703;
          box-shadow: 0 0 16px rgba(255, 183, 3, 0.38);
        }
        #hd-drop-prompt {
          width: 100%;
          box-sizing: border-box;
          font-size: 14.5px;
          font-weight: 800;
          text-align: center;
          padding: 9px 12px;
          border-radius: 11px;
          border: 1.5px solid #ffb703;
          background: rgba(255, 183, 3, 0.14);
          color: #ffe8b3;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        #hd-drop-prompt.ready {
          border-color: #80ed99;
          background: rgba(27, 67, 50, 0.72);
          color: #b7f7c6;
        }
        #hd-drop-prompt.invalid {
          border-color: #ff4d6d;
          background: rgba(145, 22, 38, 0.78);
          color: #ffd6de;
        }
        .hd-grid-2 {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 7px;
        }
        .hd-mini-card {
          border: 1.5px solid rgba(255,255,255,0.14);
          background: rgba(26,23,32,0.95);
          border-radius: 10px;
          padding: 8px 10px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .hd-mini-card.selected {
          border-color: #38e0d1;
          background: rgba(18, 52, 54, 0.72);
        }
        .hd-slot-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 22px;
          height: 22px;
          padding: 0 6px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 900;
          background: #38e0d1;
          color: #0b1818;
          flex-shrink: 0;
        }
        .hd-weapon-switch-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
          gap: 10px;
        }
        .hd-weapon-switch-btn {
          pointer-events: auto;
          cursor: pointer;
          touch-action: manipulation;
          border: 1.5px solid rgba(255, 255, 255, 0.18);
          background: rgba(24, 20, 30, 0.94);
          color: #f8f5ef;
          border-radius: 12px;
          padding: 12px 14px;
          min-height: 54px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 4px;
          text-align: left;
          font-size: 15px;
          font-weight: 800;
          transition: border-color 0.12s ease, background 0.12s ease, transform 0.1s ease;
        }
        .hd-weapon-switch-btn:hover { border-color: rgba(255, 183, 3, 0.7); }
        .hd-weapon-switch-btn:active { transform: scale(0.97); }
        .hd-weapon-switch-btn.active {
          border-color: #ffb703;
          background: rgba(58, 42, 20, 0.85);
          box-shadow: 0 0 12px rgba(255, 183, 3, 0.25);
        }

        /* In-Mission HUD */
        #hd-hud {
          position: fixed;
          inset: 0;
          display: none;
          pointer-events: none;
        }
        #hd-hud.open { display: block; }
        #hd-hud-top {
          position: fixed;
          top: max(12px, env(safe-area-inset-top, 12px));
          left: max(62px, calc(env(safe-area-inset-left, 12px) + 50px));
          width: min(226px, calc(100vw - 156px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
          min-width: 146px;
          background: transparent;
          border: none;
          border-radius: 0;
          padding: 2px 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
          pointer-events: none;
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
        }
        .hd-stat-bars {
          display: grid;
          grid-template-columns: 1.15fr 1fr auto;
          align-items: center;
          gap: 6px;
        }
        .hd-bar-wrap {
          position: relative;
          height: 20px;
          border-radius: 7px;
          background: rgba(10, 10, 18, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.2);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hd-bar-fill {
          position: absolute;
          inset: 0 auto 0 0;
          height: 100%;
          transition: width 0.1s linear;
        }
        .hd-bar-val {
          position: relative;
          z-index: 1;
          font-size: 13px;
          font-weight: 800;
          line-height: 1;
          color: #ffffff;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.95);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .hd-bar-wrap.is-empty .hd-bar-val {
          opacity: 0.6;
        }
        #hd-hud-reinf {
          font-size: 14.5px;
          font-weight: 900;
          color: #80ed99;
          text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
          white-space: nowrap;
        }
        #hd-hud-strats {
          position: fixed;
          bottom: max(12px, env(safe-area-inset-bottom, 12px));
          left: max(10px, env(safe-area-inset-left, 10px));
          max-width: calc(100vw - 102px);
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
          pointer-events: none;
        }
        .hd-strat-row { display: flex; flex-wrap: wrap; gap: 6px; pointer-events: none; }
        .hd-strat-slot {
          pointer-events: auto;
          min-width: 72px;
          padding: 7px 10px;
          border-radius: 10px;
          border: 1.5px solid rgba(255, 183, 3, 0.5);
          background: rgba(18, 16, 24, 0.88);
          color: #fff;
          cursor: pointer;
          touch-action: manipulation;
          text-align: center;
          font-size: 13px;
          font-weight: 800;
        }
        .hd-dpad-key { touch-action: manipulation; }
        .hd-strat-slot.armed { border-color: #00f5d4; background: rgba(12, 54, 56, 0.92); }
        .hd-strat-slot.ready { border-color: #80ed99; box-shadow: 0 0 12px rgba(128, 237, 153, 0.4); }
        .hd-strat-slot.cooling { opacity: 0.55; }
        #hd-strat-ready-bar {
          pointer-events: auto;
          position: relative;
          z-index: 5;
          display: none;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          border-radius: 10px;
          background: rgba(18, 52, 40, 0.94);
          border: 1.5px solid #80ed99;
          color: #d8ffe2;
          font-size: 12px;
          font-weight: 800;
        }
        #hd-strat-ready-bar.open { display: flex; }
        #hd-code-pad {
          pointer-events: auto;
          position: relative;
          z-index: 5;
          display: none;
          flex-direction: column;
          gap: 6px;
          padding: 8px 10px;
          border-radius: 12px;
          background: rgba(14, 14, 22, 0.94);
          border: 1.5px solid #00f5d4;
          max-width: 280px;
        }
        #hd-code-pad.open { display: flex; }
        .hd-dpad-row { display: flex; gap: 6px; align-items: center; }
        .hd-arrow-chip {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 6px;
          font-weight: 900;
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.22);
        }
        .hd-arrow-chip.done { background: #38e0d1; color: #0b1818; border-color: #fff; }

        #hd-hud-right {
          position: fixed;
          bottom: max(72px, calc(env(safe-area-inset-bottom, 12px) + 64px));
          right: max(12px, env(safe-area-inset-right, 12px));
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
          pointer-events: none;
        }
        #hd-fire-btn {
          pointer-events: auto;
          width: 78px;
          height: 78px;
          border-radius: 50%;
          border: 2.5px solid #ffb703;
          background: radial-gradient(circle, rgba(255, 110, 40, 0.92), rgba(145, 28, 18, 0.92));
          color: #fff;
          font-weight: 900;
          font-size: 13px;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
          touch-action: none;
        }

        /* Minimap */
        .hd-minimap-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 16px;
          align-items: start;
        }
        @media (max-width: 720px) {
          .hd-minimap-layout { grid-template-columns: 1fr; }
        }
        #hd-minimap-canvas {
          width: 300px;
          height: 300px;
          max-width: 100%;
          aspect-ratio: 1 / 1;
          display: block;
          margin: 0 auto;
          border-radius: 14px;
          background: #0d0b12;
          border: 2px solid #38e0d1;
          cursor: grab;
          touch-action: none;
        }
        #hd-minimap-canvas:active { cursor: grabbing; }
        .hd-zoom-bar {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          margin-top: 10px;
        }
        .hd-zoom-bar .hd-btn {
          padding: 8px 12px;
          font-size: 13.5px;
          min-height: 38px;
        }
        #hd-minimap-resume,
        #hd-minimap-quit {
          padding: 12px 18px;
          font-size: 15px;
          min-height: 46px;
          border-radius: 12px;
        }
        #hd-minimap-strats .hd-mini-card {
          padding: 11px 14px;
          font-size: 14.5px;
        }
        .hd-obj-item {
          cursor: pointer;
          transition: transform 0.1s ease, box-shadow 0.15s ease, background 0.15s ease, border-color 0.15s ease;
        }
        .hd-obj-item:hover {
          background: rgba(255, 183, 3, 0.14) !important;
        }
        .hd-obj-item.highlighted {
          background: rgba(255, 183, 3, 0.24) !important;
          border-color: #ffd166 !important;
          box-shadow: 0 0 14px rgba(255, 183, 3, 0.45);
          transform: translateX(2px);
        }
        .hd-obj-item.highlighted-ext {
          background: rgba(56, 224, 209, 0.24) !important;
          border-color: #38e0d1 !important;
          box-shadow: 0 0 14px rgba(56, 224, 209, 0.48);
          transform: translateX(2px);
        }

        /* Active combat HUD overlays & toast positioning */
        body.hd-hud-active #toast {
          top: max(54px, calc(env(safe-area-inset-top, 12px) + 42px));
        }
        body.hd-hud-active #assemblage-scenario-guide-hud,
        body.hd-hud-active #assemblage-quest-unread-pill {
          display: none !important;
        }
        .hd-hud-weapons {
          pointer-events: none;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 4px;
          max-width: 240px;
        }
        .hd-hud-weapon-chip {
          pointer-events: auto;
          cursor: pointer;
          touch-action: manipulation;
          border: 1.5px solid rgba(255, 255, 255, 0.18);
          background: rgba(16, 14, 22, 0.88);
          color: #e2e8f0;
          border-radius: 9px;
          padding: 5px 9px;
          font-size: 13px;
          font-weight: 800;
          white-space: nowrap;
        }
        .hd-hud-weapon-chip.active {
          border-color: #ffb703;
          background: rgba(58, 42, 20, 0.94);
          color: #ffd166;
          box-shadow: 0 0 10px rgba(255, 183, 3, 0.28);
        }

        /* Training Mode Card & Toggle Switch */
        .hd-training-card {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(255, 183, 3, 0.08);
          border: 1.5px solid rgba(255, 183, 3, 0.38);
        }
        .hd-training-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .hd-switch {
          position: relative;
          display: inline-block;
          width: 46px;
          height: 26px;
          flex-shrink: 0;
          cursor: pointer;
        }
        .hd-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }
        .hd-switch-slider {
          position: absolute;
          inset: 0;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.18);
          border: 1.5px solid rgba(255, 255, 255, 0.25);
          transition: background 0.18s ease, border-color 0.18s ease;
        }
        .hd-switch-slider::before {
          content: "";
          position: absolute;
          height: 18px;
          width: 18px;
          left: 3px;
          top: 2px;
          border-radius: 50%;
          background: #e2e8f0;
          transition: transform 0.18s ease, background 0.18s ease;
        }
        .hd-switch input:checked + .hd-switch-slider {
          background: rgba(56, 224, 209, 0.35);
          border-color: #38e0d1;
        }
        .hd-switch input:checked + .hd-switch-slider::before {
          transform: translateX(19px);
          background: #38e0d1;
        }
        .hd-minimap-strats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 6px;
        }
        @media (max-height: 540px) and (min-width: 480px) {
          .hd-modal-backdrop {
            padding: max(8px, env(safe-area-inset-top, 8px)) max(12px, env(safe-area-inset-right, 12px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
          }
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    function ensureDom() {
      if (typeof document === "undefined") return;
      injectStyle();
      if (root) return;

      root = document.createElement("div");
      root.id = ROOT_ID;
      root.innerHTML = `
        <div id="hd-hub-prompt">
          <button id="hd-open-telescope-btn" class="hd-btn hd-btn-primary" type="button">🔭 Missions</button>
        </div>

        <div id="hd-hud">
          <div id="hd-hud-top">
            <div class="hd-stat-bars">
              <div id="hd-hp-wrap" class="hd-bar-wrap">
                <div id="hd-hp-bar" class="hd-bar-fill" style="background:#e63956;width:100%;"></div>
                <span id="hd-hp-txt" class="hd-bar-val">♥ 100</span>
              </div>
              <div id="hd-sh-wrap" class="hd-bar-wrap is-empty">
                <div id="hd-sh-bar" class="hd-bar-fill" style="background:#22b8cf;width:0%;"></div>
                <span id="hd-sh-txt" class="hd-bar-val">🛡 0</span>
              </div>
              <span id="hd-hud-reinf">⚡3</span>
            </div>
          </div>

          <div id="hd-hud-strats">
            <div id="hd-code-pad">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong id="hd-code-title" style="font-size:12px;color:#00f5d4;">STRATAGÈME</strong>
                <button id="hd-code-cancel" class="hd-btn" style="padding:2px 7px;font-size:11px;" type="button">✕</button>
              </div>
              <div id="hd-code-seq" class="hd-dpad-row"></div>
              <div class="hd-dpad-row">
                <button class="hd-btn hd-dpad-key" data-dir="left" type="button">←</button>
                <button class="hd-btn hd-dpad-key" data-dir="up" type="button">↑</button>
                <button class="hd-btn hd-dpad-key" data-dir="down" type="button">↓</button>
                <button class="hd-btn hd-dpad-key" data-dir="right" type="button">→</button>
                <button id="hd-code-quick" class="hd-btn hd-btn-primary" style="margin-left:auto;padding:6px 10px;" type="button">⚡ Lancer</button>
              </div>
            </div>
            <div id="hd-strat-ready-bar">
              <span id="hd-strat-ready-text">🎯 Touchez la carte</span>
              <button id="hd-ready-cancel" class="hd-btn" style="padding:2px 7px;font-size:11px;" type="button">✕</button>
            </div>
            <div id="hd-strat-slots" class="hd-strat-row"></div>
          </div>

          <div id="hd-hud-right">
            <div style="display:flex;gap:6px;align-items:center;">
              <button id="hd-autofire-btn" class="hd-btn" style="padding:5px 9px;font-size:11px;" type="button">🎯 Auto-Tir: ON</button>
              <button id="hd-reload-btn" class="hd-btn" style="padding:5px 9px;font-size:11px;" type="button">🔄 Recharger</button>
            </div>
            <div id="hd-hud-weapons" class="hd-hud-weapons"></div>
            <div id="hd-ammo-badge" style="background:rgba(16,14,22,0.88);border:1.5px solid rgba(255,183,3,0.55);border-radius:10px;padding:4px 10px;font-size:12px;font-weight:800;">🔫 32 / 32</div>
            <button id="hd-fire-btn" type="button">🔥 TIR</button>
          </div>
        </div>

        <!-- Telescope Modal -->
        <div id="hd-telescope-modal" class="hd-modal-backdrop" role="dialog" aria-modal="true">
          <div class="hd-modal">
            <div class="hd-modal-header">
              <div class="hd-modal-title">🔭 Missions</div>
              <button id="hd-tele-close" class="hd-btn" type="button">✕</button>
            </div>
            <div class="hd-modal-body">
              <div id="hd-missions-list" class="hd-missions-grid"></div>
            </div>
            <div class="hd-footer-row">
              <button id="hd-regen-missions" class="hd-btn hd-btn-cyan" type="button">🎲 Nouvelles</button>
              <button id="hd-validate-mission" class="hd-btn hd-btn-primary" type="button">✅ Suivant</button>
            </div>
          </div>
        </div>

        <!-- Loadout Modal -->
        <div id="hd-loadout-modal" class="hd-modal-backdrop" role="dialog" aria-modal="true">
          <div class="hd-modal">
            <div class="hd-modal-header">
              <div class="hd-modal-title">🛡️ Équipement</div>
              <button id="hd-loadout-back" class="hd-btn" type="button">←</button>
            </div>
            <div class="hd-modal-body">
              <div class="hd-loadout-split">
                <div style="display:flex;flex-direction:column;gap:8px;align-items:center;">
                  <div id="hd-loadout-mission-summary" style="width:100%;box-sizing:border-box;font-size:13px;background:rgba(255,255,255,0.04);padding:8px 10px;border-radius:10px;border:1px solid rgba(255,183,3,0.28);display:flex;justify-content:space-between;align-items:center;gap:8px;"></div>
                  <div id="hd-drop-prompt">🎯 Zone de largage</div>
                  <canvas id="hd-preview-canvas" width="280" height="280"></canvas>
                </div>
                <div style="display:flex;flex-direction:column;gap:12px;">
                  <div>
                    <div style="font-weight:800;color:#ffb703;margin-bottom:6px;font-size:13px;">Armes (<span id="hd-weapon-count">3</span>/3)</div>
                    <div id="hd-weapons-grid" class="hd-grid-2"></div>
                  </div>
                  <div>
                    <div style="font-weight:800;color:#38e0d1;margin-bottom:6px;font-size:13px;">Stratagèmes (<span id="hd-strat-count">4</span>/4)</div>
                    <div id="hd-strats-grid" class="hd-grid-2"></div>
                  </div>
                </div>
              </div>
            </div>
            <div class="hd-footer-row" style="justify-content:flex-end;">
              <button id="hd-deploy-btn" class="hd-btn hd-btn-primary" style="font-size:14px;padding:10px 18px;" type="button">🚀 Déployer</button>
            </div>
          </div>
        </div>

        <!-- Minimap Modal -->
        <div id="hd-minimap-modal" class="hd-modal-backdrop" role="dialog" aria-modal="true">
          <div class="hd-modal" style="max-width:740px;">
            <div class="hd-modal-header">
              <div class="hd-modal-title">🗺️ Menu Tactique</div>
              <button id="hd-minimap-resume" class="hd-btn hd-btn-primary" type="button">▶ Reprendre</button>
            </div>
            <div class="hd-modal-body">
              <div class="hd-minimap-layout">
                <div>
                  <canvas id="hd-minimap-canvas" width="320" height="320"></canvas>
                  <div class="hd-zoom-bar">
                    <button id="hd-zoom-out" class="hd-btn" type="button" title="Dézoomer">➖</button>
                    <button id="hd-zoom-reset" class="hd-btn" type="button" title="Réinitialiser le zoom">100%</button>
                    <button id="hd-zoom-in" class="hd-btn" type="button" title="Zoomer">➕</button>
                    <button id="hd-zoom-alien" class="hd-btn hd-btn-cyan" type="button" title="Centrer sur l'alien">👽 Centrer</button>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div id="hd-training-box" class="hd-training-card">
                    <div class="hd-training-row">
                      <div>
                        <div style="font-weight:900;font-size:13.5px;color:#ffb703;">🎯 Mode Entraînement</div>
                        <div id="hd-training-desc" style="font-size:11.5px;opacity:0.84;">UI de combat, armes & stratagèmes sur cailloux (sans ennemis).</div>
                      </div>
                      <label class="hd-switch" title="Activer ou désactiver l'entraînement">
                        <input id="hd-training-toggle" type="checkbox" />
                        <span class="hd-switch-slider"></span>
                      </label>
                    </div>
                    <button id="hd-training-respawn-btn" class="hd-btn hd-btn-cyan" style="display:none;padding:10px 12px;font-size:13px;" type="button">🔄 Nouveaux cailloux</button>
                  </div>
                  <div id="hd-minimap-weapons" class="hd-weapon-switch-row"></div>
                  <div id="hd-minimap-strats-section" style="display:none;flex-direction:column;gap:6px;">
                    <div style="font-weight:800;font-size:12.5px;color:#38e0d1;">Stratagèmes équipés (max 4)</div>
                    <div id="hd-minimap-strats" class="hd-minimap-strats-grid"></div>
                  </div>
                  <div id="hd-minimap-info" style="font-size:14px;line-height:1.4;"></div>
                  <div id="hd-minimap-objs" style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;"></div>
                  <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px;padding-top:10px;">
                    <button id="hd-minimap-quit" class="hd-btn hd-btn-danger" type="button">🚪 Quitter la mission</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Debrief Modal -->
        <div id="hd-debrief-modal" class="hd-modal-backdrop" role="dialog" aria-modal="true">
          <div class="hd-modal" style="max-width:520px;text-align:center;">
            <div id="hd-debrief-title" class="hd-modal-title" style="justify-content:center;">FIN DE MISSION</div>
            <div id="hd-debrief-body" style="font-size:14px;line-height:1.5;"></div>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button id="hd-debrief-retry" class="hd-btn hd-btn-cyan" type="button">🔄 Rejouer la mission</button>
              <button id="hd-debrief-hub" class="hd-btn hd-btn-primary" type="button">🌋 Retour au Cratère</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(root);

      els = {
        hubPrompt: document.getElementById("hd-hub-prompt"),
        openTeleBtn: document.getElementById("hd-open-telescope-btn"),
        hud: document.getElementById("hd-hud"),
        hudTop: document.getElementById("hd-hud-top"),
        hudReinf: document.getElementById("hd-hud-reinf"),
        hpTxt: document.getElementById("hd-hp-txt"),
        hpBar: document.getElementById("hd-hp-bar"),
        shWrap: document.getElementById("hd-sh-wrap"),
        shTxt: document.getElementById("hd-sh-txt"),
        shBar: document.getElementById("hd-sh-bar"),
        stratSlots: document.getElementById("hd-strat-slots"),
        hudStrats: document.getElementById("hd-hud-strats"),
        hudRight: document.getElementById("hd-hud-right"),
        stratReadyBar: document.getElementById("hd-strat-ready-bar"),
        stratReadyText: document.getElementById("hd-strat-ready-text"),
        readyCancel: document.getElementById("hd-ready-cancel"),
        codePad: document.getElementById("hd-code-pad"),
        codeTitle: document.getElementById("hd-code-title"),
        codeSeq: document.getElementById("hd-code-seq"),
        codeQuick: document.getElementById("hd-code-quick"),
        codeCancel: document.getElementById("hd-code-cancel"),
        autofireBtn: document.getElementById("hd-autofire-btn"),
        reloadBtn: document.getElementById("hd-reload-btn"),
        hudWeapons: document.getElementById("hd-hud-weapons"),
        ammoBadge: document.getElementById("hd-ammo-badge"),
        fireBtn: document.getElementById("hd-fire-btn"),
        teleModal: document.getElementById("hd-telescope-modal"),
        teleClose: document.getElementById("hd-tele-close"),
        missionsList: document.getElementById("hd-missions-list"),
        regenBtn: document.getElementById("hd-regen-missions"),
        validateBtn: document.getElementById("hd-validate-mission"),
        loadoutModal: document.getElementById("hd-loadout-modal"),
        loadoutBack: document.getElementById("hd-loadout-back"),
        loadoutSummary: document.getElementById("hd-loadout-mission-summary"),
        dropPrompt: document.getElementById("hd-drop-prompt"),
        previewCanvas: document.getElementById("hd-preview-canvas"),
        weaponsGrid: document.getElementById("hd-weapons-grid"),
        weaponCount: document.getElementById("hd-weapon-count"),
        stratsGrid: document.getElementById("hd-strats-grid"),
        stratCount: document.getElementById("hd-strat-count"),
        deployBtn: document.getElementById("hd-deploy-btn"),
        minimapModal: document.getElementById("hd-minimap-modal"),
        minimapCanvas: document.getElementById("hd-minimap-canvas"),
        zoomOutBtn: document.getElementById("hd-zoom-out"),
        zoomResetBtn: document.getElementById("hd-zoom-reset"),
        zoomInBtn: document.getElementById("hd-zoom-in"),
        zoomAlienBtn: document.getElementById("hd-zoom-alien"),
        trainingBox: document.getElementById("hd-training-box"),
        trainingToggle: document.getElementById("hd-training-toggle"),
        trainingDesc: document.getElementById("hd-training-desc"),
        trainingRespawnBtn: document.getElementById("hd-training-respawn-btn"),
        minimapWeapons: document.getElementById("hd-minimap-weapons"),
        minimapStratsSection: document.getElementById("hd-minimap-strats-section"),
        minimapStrats: document.getElementById("hd-minimap-strats"),
        minimapInfo: document.getElementById("hd-minimap-info"),
        minimapObjs: document.getElementById("hd-minimap-objs"),
        minimapResume: document.getElementById("hd-minimap-resume"),
        minimapQuit: document.getElementById("hd-minimap-quit"),
        debriefModal: document.getElementById("hd-debrief-modal"),
        debriefTitle: document.getElementById("hd-debrief-title"),
        debriefBody: document.getElementById("hd-debrief-body"),
        debriefRetry: document.getElementById("hd-debrief-retry"),
        debriefHub: document.getElementById("hd-debrief-hub"),
      };

      // Wire static UI buttons
      els.openTeleBtn.addEventListener("click", () => actions.openTelescope());
      els.teleClose.addEventListener("click", () => actions.closeModals());
      els.regenBtn.addEventListener("click", () => actions.regenerateMissions());
      els.validateBtn.addEventListener("click", () => actions.validateSelectedMission());
      els.loadoutBack.addEventListener("click", () => actions.openTelescope());
      els.deployBtn.addEventListener("click", () => actions.deployMission());

      // Interactive drop-zone picker on preparation minimap
      if (els.previewCanvas) {
        const previewClientToWorld = (clientX, clientY) => {
          if (!lastLoadoutState || !lastLoadoutState.world) return null;
          const r = els.previewCanvas.getBoundingClientRect();
          const cxPt = ((clientX - r.left) / Math.max(1, r.width)) * els.previewCanvas.width;
          const cyPt = ((clientY - r.top) / Math.max(1, r.height)) * els.previewCanvas.height;
          const w = els.previewCanvas.width;
          const h = els.previewCanvas.height;
          const pad = 12;
          const mapPx = Math.min(w, h) - pad * 2;
          const hs = lastLoadoutState.world.halfSize || 1200;
          const scale = mapPx / (hs * 2);
          return {
            x: (cxPt - w * 0.5) / scale,
            y: (cyPt - h * 0.5) / scale,
          };
        };

        const flashDropError = (msg) => {
          if (!els.dropPrompt) return;
          els.dropPrompt.classList.remove("ready");
          els.dropPrompt.classList.add("invalid");
          els.dropPrompt.textContent = msg;
          if (dropErrorTimeout) clearTimeout(dropErrorTimeout);
          dropErrorTimeout = setTimeout(() => {
            dropErrorTimeout = null;
            if (lastLoadoutState) updateDropPromptUI(lastLoadoutState);
          }, 1800);
        };

        const handleDropPick = (clientX, clientY) => {
          const wpt = previewClientToWorld(clientX, clientY);
          if (!wpt || !lastLoadoutState || !lastLoadoutState.world) return;
          const ok = actions.selectDropZone && actions.selectDropZone(wpt.x, wpt.y);
          if (!ok) {
            flashDropError("⛔ Zone bloquée");
          }
        };

        els.previewCanvas.addEventListener("mousemove", (e) => {
          const wpt = previewClientToWorld(e.clientX, e.clientY);
          if (!wpt || !lastLoadoutState || !lastLoadoutState.world) return;
          previewHover = {
            x: wpt.x,
            y: wpt.y,
            valid: H.map.isValidDropZone(lastLoadoutState.world, wpt.x, wpt.y),
          };
          drawRadarCanvas(els.previewCanvas, lastLoadoutState, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, {
            forceMission: true,
            hoverDrop: previewHover,
          });
        });

        els.previewCanvas.addEventListener("mouseleave", () => {
          previewHover = null;
          if (lastLoadoutState && lastLoadoutState.world) {
            drawRadarCanvas(els.previewCanvas, lastLoadoutState, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, {
              forceMission: true,
            });
          }
        });

        els.previewCanvas.addEventListener("click", (e) => {
          handleDropPick(e.clientX, e.clientY);
        });

        els.previewCanvas.addEventListener("touchend", (e) => {
          if (e.changedTouches && e.changedTouches.length > 0) {
            e.preventDefault();
            const t = e.changedTouches[0];
            handleDropPick(t.clientX, t.clientY);
          }
        }, { passive: false });
      }
      els.minimapResume.addEventListener("click", () => actions.closeMinimap());
      els.minimapQuit.addEventListener("click", () => {
        if (lastMinimapState && lastMinimapState.mode === "training") {
          actions.closeMinimap();
          if (actions.setTrainingMode) actions.setTrainingMode(false);
        } else {
          actions.quitMissionToHub();
        }
      });
      if (els.trainingToggle) {
        els.trainingToggle.addEventListener("change", (e) => {
          if (actions.setTrainingMode) actions.setTrainingMode(Boolean(e.target.checked));
        });
      }
      if (els.trainingRespawnBtn) {
        els.trainingRespawnBtn.addEventListener("click", () => {
          if (actions.respawnTrainingRocks) actions.respawnTrainingRocks();
        });
      }

      const updateZoomLabel = () => {
        if (els.zoomResetBtn) els.zoomResetBtn.textContent = `${Math.round(minimapZoom * 100)}%`;
      };
      const clampPan = () => {
        if (!lastMinimapState || !lastMinimapState.world || minimapZoom <= 1.01) {
          minimapPanX = 0;
          minimapPanY = 0;
          return;
        }
        const hs = lastMinimapState.world.halfSize || 1200;
        const maxPan = hs * (1 - 1 / minimapZoom);
        minimapPanX = H.clamp(minimapPanX, -maxPan, maxPan);
        minimapPanY = H.clamp(minimapPanY, -maxPan, maxPan);
      };
      const setZoom = (nextZoom) => {
        minimapZoom = H.clamp(nextZoom, 1.0, 3.5);
        clampPan();
        updateZoomLabel();
        if (lastMinimapState) drawRadarCanvas(els.minimapCanvas, lastMinimapState, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, true);
      };
      if (els.zoomInBtn) els.zoomInBtn.addEventListener("click", () => setZoom(minimapZoom + 0.45));
      if (els.zoomOutBtn) els.zoomOutBtn.addEventListener("click", () => setZoom(minimapZoom - 0.45));
      if (els.zoomResetBtn) els.zoomResetBtn.addEventListener("click", () => {
        minimapPanX = 0;
        minimapPanY = 0;
        setZoom(1.0);
      });
      if (els.zoomAlienBtn) els.zoomAlienBtn.addEventListener("click", () => {
        const al = lastMinimapEnv && lastMinimapEnv.alien ? lastMinimapEnv.alien : { x: 0, y: 0 };
        minimapPanX = al.x;
        minimapPanY = al.y;
        setZoom(Math.max(1.8, minimapZoom));
      });

      // Mouse wheel zoom + drag pan + click-to-highlight on minimap canvas
      if (els.minimapCanvas) {
        els.minimapCanvas.addEventListener("wheel", (e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.35 : -0.35;
          setZoom(minimapZoom + delta);
        }, { passive: false });

        const getMinimapCanvasPt = (clientX, clientY) => {
          const r = els.minimapCanvas.getBoundingClientRect();
          return {
            x: ((clientX - r.left) / Math.max(1, r.width)) * els.minimapCanvas.width,
            y: ((clientY - r.top) / Math.max(1, r.height)) * els.minimapCanvas.height,
          };
        };

        const tryPickObjectiveOnCanvas = (cxPt, cyPt) => {
          if (!lastMinimapState || !lastMinimapState.world || lastMinimapState.mode !== "mission") return;
          const w = els.minimapCanvas.width;
          const pad = 12;
          const mapPx = w - pad * 2;
          const hs = lastMinimapState.world.halfSize || 1200;
          const scale = (mapPx / (hs * 2)) * minimapZoom;
          const toX = (wx) => w * 0.5 + (wx - minimapPanX) * scale;
          const toY = (wy) => w * 0.5 + (wy - minimapPanY) * scale;

          // Check objectives
          for (const obj of lastMinimapState.world.objectives) {
            let ox = obj.x, oy = obj.y;
            if (obj.type === "kill_boss" && !obj.completed && Array.isArray(lastMinimapState.monsters)) {
              const boss = lastMinimapState.monsters.find((mm) => mm.linkedObjectiveId === obj.id);
              if (boss) { ox = boss.x; oy = boss.y; }
            }
            if (Math.hypot(cxPt - toX(ox), cyPt - toY(oy)) <= 18) {
              lastMinimapState.highlightedStepId = lastMinimapState.highlightedStepId === obj.id ? "" : obj.id;
              H.playSound("beep");
              renderMinimap(lastMinimapState, lastMinimapEnv);
              return;
            }
          }
          // Check extraction
          const ex = lastMinimapState.world.extraction;
          if (Math.hypot(cxPt - toX(ex.x), cyPt - toY(ex.y)) <= 18) {
            lastMinimapState.highlightedStepId = lastMinimapState.highlightedStepId === "__extraction__" ? "" : "__extraction__";
            H.playSound("beep");
            renderMinimap(lastMinimapState, lastMinimapEnv);
          }
        };

        els.minimapCanvas.addEventListener("mousedown", (e) => {
          const pt = getMinimapCanvasPt(e.clientX, e.clientY);
          minimapDrag = { startX: pt.x, startY: pt.y, panX: minimapPanX, panY: minimapPanY, moved: false };
        });
        const onMinimapMouseMove = (e) => {
          if (!minimapDrag || !lastMinimapState || !lastMinimapState.world) return;
          const pt = getMinimapCanvasPt(e.clientX, e.clientY);
          const dx = pt.x - minimapDrag.startX;
          const dy = pt.y - minimapDrag.startY;
          if (Math.hypot(dx, dy) > 4) minimapDrag.moved = true;
          if (minimapZoom > 1.01) {
            const mapPx = els.minimapCanvas.width - 24;
            const hs = lastMinimapState.world.halfSize || 1200;
            const scale = (mapPx / (hs * 2)) * minimapZoom;
            minimapPanX = minimapDrag.panX - dx / scale;
            minimapPanY = minimapDrag.panY - dy / scale;
            clampPan();
            drawRadarCanvas(els.minimapCanvas, lastMinimapState, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, true);
          }
        };
        const onMinimapMouseUp = (e) => {
          if (!minimapDrag) return;
          const wasMoved = minimapDrag.moved;
          minimapDrag = null;
          if (!wasMoved) {
            const pt = getMinimapCanvasPt(e.clientX, e.clientY);
            tryPickObjectiveOnCanvas(pt.x, pt.y);
          }
        };
        window.addEventListener("mousemove", onMinimapMouseMove);
        window.addEventListener("mouseup", onMinimapMouseUp);
        windowCleanupFns.push(() => {
          window.removeEventListener("mousemove", onMinimapMouseMove);
          window.removeEventListener("mouseup", onMinimapMouseUp);
        });

        els.minimapCanvas.addEventListener("touchstart", (e) => {
          if (e.touches.length === 2) {
            e.preventDefault();
            minimapDrag = null;
            minimapPinchDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
          } else if (e.touches.length === 1) {
            const pt = getMinimapCanvasPt(e.touches[0].clientX, e.touches[0].clientY);
            minimapDrag = { startX: pt.x, startY: pt.y, panX: minimapPanX, panY: minimapPanY, moved: false };
          }
        }, { passive: false });
        els.minimapCanvas.addEventListener("touchmove", (e) => {
          if (e.touches.length === 2 && minimapPinchDist > 0) {
            e.preventDefault();
            const d = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            setZoom(minimapZoom * (d / minimapPinchDist));
            minimapPinchDist = d;
          } else if (e.touches.length === 1 && minimapDrag && lastMinimapState && lastMinimapState.world) {
            const pt = getMinimapCanvasPt(e.touches[0].clientX, e.touches[0].clientY);
            const dx = pt.x - minimapDrag.startX;
            const dy = pt.y - minimapDrag.startY;
            if (Math.hypot(dx, dy) > 5) minimapDrag.moved = true;
            if (minimapZoom > 1.01) {
              e.preventDefault();
              const mapPx = els.minimapCanvas.width - 24;
              const hs = lastMinimapState.world.halfSize || 1200;
              const scale = (mapPx / (hs * 2)) * minimapZoom;
              minimapPanX = minimapDrag.panX - dx / scale;
              minimapPanY = minimapDrag.panY - dy / scale;
              clampPan();
              drawRadarCanvas(els.minimapCanvas, lastMinimapState, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, true);
            }
          }
        }, { passive: false });
        els.minimapCanvas.addEventListener("touchend", (e) => {
          if (e.touches.length < 2) minimapPinchDist = 0;
          if (e.touches.length === 0 && minimapDrag) {
            const wasMoved = minimapDrag.moved;
            const sx = minimapDrag.startX, sy = minimapDrag.startY;
            minimapDrag = null;
            if (!wasMoved) tryPickObjectiveOnCanvas(sx, sy);
          }
        });
      }
      els.debriefHub.addEventListener("click", () => actions.quitMissionToHub());
      els.debriefRetry.addEventListener("click", () => actions.deployMission());
      els.reloadBtn.addEventListener("click", () => actions.reloadWeapon());
      els.autofireBtn.addEventListener("click", () => actions.toggleAutoFire());
      els.codeCancel.addEventListener("click", () => actions.cancelStratagemInput());
      els.codeQuick.addEventListener("click", () => actions.quickReadyStratagem());
      if (els.readyCancel) els.readyCancel.addEventListener("click", () => actions.cancelStratagemInput());

      if (els.stratSlots) {
        els.stratSlots.addEventListener("click", (e) => {
          const btn = e.target && typeof e.target.closest === "function" ? e.target.closest(".hd-strat-slot") : null;
          if (!btn || btn.disabled) return;
          actions.selectStratagemSlot(Number(btn.dataset.slot));
        });
      }
      if (els.hudWeapons) {
        els.hudWeapons.addEventListener("click", (e) => {
          const btn = e.target && typeof e.target.closest === "function" ? e.target.closest(".hd-hud-weapon-chip") : null;
          if (!btn) return;
          if (actions.selectActiveWeapon) actions.selectActiveWeapon(Number(btn.dataset.weaponIdx));
        });
      }

      const stopHudBubble = (el) => {
        if (!el) return;
        el.addEventListener("mousedown", (e) => e.stopPropagation());
        el.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
      };
      stopHudBubble(els.hudStrats);
      stopHudBubble(els.hudRight);

      for (const btn of root.querySelectorAll(".hd-dpad-key")) {
        btn.addEventListener("click", () => actions.inputStratagemArrow(btn.dataset.dir));
      }

      const startFire = (e) => {
        e.preventDefault();
        manualFiring = true;
        actions.setManualFire(true);
      };
      const stopFire = () => {
        if (!manualFiring) return;
        manualFiring = false;
        actions.setManualFire(false);
      };
      els.fireBtn.addEventListener("mousedown", startFire);
      window.addEventListener("mouseup", stopFire);
      els.fireBtn.addEventListener("touchstart", startFire, { passive: false });
      window.addEventListener("touchend", stopFire);
      window.addEventListener("touchcancel", stopFire);
      windowCleanupFns.push(() => {
        window.removeEventListener("mouseup", stopFire);
        window.removeEventListener("touchend", stopFire);
        window.removeEventListener("touchcancel", stopFire);
      });
    }

    function renderTelescope(state) {
      ensureDom();
      const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
      const defs = actorMod ? actorMod.getDefs() : {};
      if (!state.selectedMissionId && state.missionBatch.length > 0) {
        state.selectedMissionId = state.missionBatch[0].id;
      }

      els.missionsList.innerHTML = "";
      for (const m of state.missionBatch) {
        const card = document.createElement("div");
        card.className = "hd-card" + (state.selectedMissionId === m.id ? " selected" : "");
        const stars = "★".repeat(m.difficulty) + "☆".repeat(5 - m.difficulty);
        const monIcons = m.monsterIds.map((id) => {
          const d = defs[id];
          return `<span title="${d ? d.name : id}">${d ? d.icon : "👾"}</span>`;
        }).join(" ");

        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="color:#ffb703;font-size:14px;">${m.icon} ${m.typeName}</strong>
            <span style="font-size:12px;color:#ffd166;white-space:nowrap;">${stars}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;opacity:0.9;">
            <span>${monIcons}</span>
            <span class="hd-badge">🎯×${m.objectives.length}</span>
          </div>
        `;
        card.addEventListener("click", () => {
          state.selectedMissionId = m.id;
          H.playSound("beep");
          renderTelescope(state);
        });
        els.missionsList.appendChild(card);
      }
    }

    function drawRadarCanvas(canvas, state, env, interactiveTimeSec, opts = false) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const isObj = opts && typeof opts === "object";
      const useZoom = isObj ? Boolean(opts.useZoom) : Boolean(opts);
      const forceMission = isObj ? Boolean(opts.forceMission) : false;
      const hoverDrop = isObj ? opts.hoverDrop : null;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const z = useZoom ? minimapZoom : 1.0;
      const panX = useZoom ? minimapPanX : 0;
      const panY = useZoom ? minimapPanY : 0;

      // Hub crater minimap view (only when not previewing a generated mission map)
      if ((!forceMission && state.mode === "hub") || !state.world) {
        const hubR = H.map.HUB_RADIUS || 385;
        const scale = ((Math.min(w, h) * 0.42) / hubR) * z;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#1a0a08";
        ctx.fillRect(0, 0, w, h);
        // Crater floor
        ctx.fillStyle = "#311c1a";
        ctx.beginPath(); ctx.arc(cx, cy, hubR * scale, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ff6a2b";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Spaceship at (0,0)
        ctx.fillStyle = "#4cc9f0";
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🛸", cx, cy + 3.5);
        // Telescope
        const tx = cx + H.map.TELESCOPE_POS.x * scale;
        const ty = cy + H.map.TELESCOPE_POS.y * scale;
        ctx.fillStyle = "#ffb703";
        ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillText("🔭", tx, ty - 10);
        // Training rocks
        if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
          for (const rk of state.trainingRocks) {
            const rx = cx + rk.x * scale;
            const ry = cy + rk.y * scale;
            const rr = Math.max(3, rk.r * scale);
            ctx.fillStyle = rk.rim || "#ffb703";
            ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#16131a";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
        // Alien
        const alien = env && env.alien ? env.alien : { x: 115, y: 70 };
        const px = cx + alien.x * scale;
        const py = cy + alien.y * scale;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#38e0d1";
        ctx.lineWidth = 2;
        ctx.stroke();
        return;
      }

      const pad = 12;
      const mapPx = Math.min(w, h) - pad * 2;
      const hs = state.world.halfSize || state.world.mapRadius || 1200;
      const scale = (mapPx / (hs * 2)) * z;
      const toX = (wx) => cx + (wx - panX) * scale;
      const toY = (wy) => cy + (wy - panY) * scale;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0b090e";
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(pad - 2, pad - 2, mapPx + 4, mapPx + 4);
      ctx.clip();

      // Square volcanic terrain background
      const leftX = toX(-hs);
      const topY = toY(-hs);
      const fullW = hs * 2 * scale;
      ctx.fillStyle = "#2b1d1b";
      ctx.fillRect(leftX, topY, fullW, fullW);

      // Subtle tactical grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const off = (fullW * i) / 4;
        ctx.beginPath();
        ctx.moveTo(leftX + off, topY);
        ctx.lineTo(leftX + off, topY + fullW);
        ctx.moveTo(leftX, topY + off);
        ctx.lineTo(leftX + fullW, topY + off);
        ctx.stroke();
      }

      // TROUS (deep black/lava chasms)
      if (Array.isArray(state.world.pits)) {
        for (const pit of state.world.pits) {
          const rx = toX(pit.x);
          const ry = toY(pit.y);
          const rw = Math.max(3, pit.w * scale);
          const rh = Math.max(3, pit.h * scale);
          ctx.fillStyle = "#060306";
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = "rgba(255, 90, 25, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(rx, ry, rw, rh);
        }
      }

      // BLOCS (solid raised rock formations)
      if (Array.isArray(state.world.blocks)) {
        for (const blk of state.world.blocks) {
          const rx = toX(blk.x);
          const ry = toY(blk.y);
          const rw = Math.max(3, blk.w * scale);
          const rh = Math.max(3, blk.h * scale);
          ctx.fillStyle = "#625868";
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = "#9b8fa3";
          ctx.lineWidth = 1;
          ctx.strokeRect(rx, ry, rw, rh);
        }
      }

      // Small rocks
      ctx.fillStyle = "rgba(155, 145, 165, 0.65)";
      for (const rk of state.world.rocks) {
        ctx.beginPath();
        ctx.arc(toX(rk.x), toY(rk.y), Math.max(1.8, rk.r * scale), 0, Math.PI * 2);
        ctx.fill();
      }

      // Square sector frame
      ctx.strokeStyle = "rgba(255, 183, 3, 0.78)";
      ctx.lineWidth = 2;
      ctx.strokeRect(leftX, topY, fullW, fullW);

      // Drop zone marker (chosen dropZone or hover preview during preparation)
      const pulse = 0.5 + 0.5 * Math.sin((interactiveTimeSec || 0) * 5);
      const dz = (state.world && state.world.dropZone) || state.dropZone;
      if (dz) {
        const dzX = toX(dz.x);
        const dzY = toY(dz.y);
        ctx.save();
        ctx.strokeStyle = `rgba(128, 237, 153, ${(0.45 + 0.45 * pulse).toFixed(3)})`;
        ctx.lineWidth = forceMission ? 2.4 : 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(dzX, dzY, (forceMission ? 13 : 9) + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Crosshair
        ctx.strokeStyle = "#80ed99";
        ctx.lineWidth = forceMission ? 2 : 1.4;
        const arm = forceMission ? 17 : 10;
        ctx.beginPath();
        ctx.moveTo(dzX - arm, dzY); ctx.lineTo(dzX - 6, dzY);
        ctx.moveTo(dzX + 6, dzY); ctx.lineTo(dzX + arm, dzY);
        ctx.moveTo(dzX, dzY - arm); ctx.lineTo(dzX, dzY - 6);
        ctx.moveTo(dzX, dzY + 6); ctx.lineTo(dzX, dzY + arm);
        ctx.stroke();
        // Center dot
        ctx.fillStyle = "#80ed99";
        ctx.beginPath();
        ctx.arc(dzX, dzY, forceMission ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0b1f14";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (forceMission || w >= 260) {
          const tag = "LARGAGE";
          ctx.font = "900 9px sans-serif";
          const tw = ctx.measureText(tag).width + 8;
          const lx = H.clamp(dzX, pad + tw * 0.5, w - pad - tw * 0.5);
          const ly = dzY - 17 > pad + 8 ? dzY - 17 : dzY + 17;
          ctx.fillStyle = "rgba(11, 31, 20, 0.9)";
          ctx.fillRect(lx - tw * 0.5, ly - 6.5, tw, 13);
          ctx.strokeStyle = "#80ed99";
          ctx.lineWidth = 1;
          ctx.strokeRect(lx - tw * 0.5, ly - 6.5, tw, 13);
          ctx.fillStyle = "#80ed99";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tag, lx, ly + 0.5);
        }
        ctx.restore();
      }
      if (forceMission && hoverDrop) {
        const hx = toX(hoverDrop.x);
        const hy = toY(hoverDrop.y);
        ctx.save();
        if (hoverDrop.valid) {
          ctx.strokeStyle = "rgba(128, 237, 153, 0.92)";
          ctx.fillStyle = "rgba(128, 237, 153, 0.18)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(hx, hy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(hx - 15, hy); ctx.lineTo(hx + 15, hy);
          ctx.moveTo(hx, hy - 15); ctx.lineTo(hx, hy + 15);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(255, 77, 109, 0.95)";
          ctx.fillStyle = "rgba(255, 77, 109, 0.22)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(hx - 6, hy - 6); ctx.lineTo(hx + 6, hy + 6);
          ctx.moveTo(hx + 6, hy - 6); ctx.lineTo(hx - 6, hy + 6);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Extraction pad
      const ex = state.world.extraction;
      const allDone = state.world.objectives.every((o) => o.completed);
      const exX = toX(ex.x);
      const exY = toY(ex.y);
      const exHighlighted = useZoom && state.highlightedStepId === "__extraction__";
      if (allDone || exHighlighted) {
        ctx.strokeStyle = exHighlighted
          ? "#ffffff"
          : `rgba(56, 224, 209, ${(0.35 + 0.55 * pulse).toFixed(3)})`;
        ctx.lineWidth = exHighlighted ? 3 : 2.5;
        ctx.beginPath();
        ctx.arc(exX, exY, (exHighlighted ? 18 : 13) + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (exHighlighted) {
        const al = env && env.alien ? env.alien : { x: 0, y: 0 };
        ctx.save();
        ctx.strokeStyle = "rgba(56, 224, 209, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(al.x), toY(al.y));
        ctx.lineTo(exX, exY);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = allDone ? "rgba(18, 86, 88, 0.92)" : "rgba(28, 36, 48, 0.9)";
      ctx.beginPath();
      ctx.arc(exX, exY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = allDone ? "#38e0d1" : "#7b8fa1";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = allDone ? "#d8fffb" : "#cbd5e1";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("H", exX, exY + 0.5);
      if (w >= 260) {
        ctx.font = "800 9.5px sans-serif";
        ctx.fillStyle = allDone ? "#38e0d1" : "#94a3b8";
        ctx.fillText(allDone ? "NAVETTE" : "EXTRACTION", exX, exY + 17);
      }

      // Objectives (numbered badges + icons + short labels)
      const shortTypeLabel = (type) => {
        switch (type) {
          case "destroy_nests": return "Nid";
          case "activate_terminal": return "Relais";
          case "geological_drill": return "Forage";
          case "kill_boss": return "Colossus";
          case "black_box_pickup": return "Boîte";
          case "black_box_deliver": return "Uplink";
          case "sabotage_turret": return "Pylône";
          default: return "Obj";
        }
      };

      for (let idx = 0; idx < state.world.objectives.length; idx++) {
        const obj = state.world.objectives[idx];
        let worldOx = obj.x;
        let worldOy = obj.y;
        if (obj.type === "kill_boss" && !obj.completed && Array.isArray(state.monsters)) {
          const boss = state.monsters.find((m) => m.linkedObjectiveId === obj.id);
          if (boss) {
            worldOx = boss.x;
            worldOy = boss.y;
          }
        }
        const ox = toX(worldOx);
        const oy = toY(worldOy);

        const isHi = useZoom && state.highlightedStepId === obj.id;
        // Highlighted guide line from alien to selected objective
        if (isHi && state.mode === "mission") {
          const al = env && env.alien ? env.alien : { x: 0, y: 0 };
          ctx.save();
          ctx.strokeStyle = "rgba(255, 224, 102, 0.9)";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(toX(al.x), toY(al.y));
          ctx.lineTo(ox, oy);
          ctx.stroke();
          ctx.restore();
        }

        // Pulsing tactical ring for active or highlighted objectives
        if (!obj.completed || isHi) {
          ctx.strokeStyle = isHi ? "#ffffff" : `rgba(255, 183, 3, ${(0.35 + 0.55 * pulse).toFixed(3)})`;
          ctx.lineWidth = isHi ? 3 : 2;
          ctx.beginPath();
          ctx.arc(ox, oy, (isHi ? 18 : 12) + pulse * 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isHi) {
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ox - 24, oy); ctx.lineTo(ox - 13, oy);
          ctx.moveTo(ox + 13, oy); ctx.lineTo(ox + 24, oy);
          ctx.moveTo(ox, oy - 24); ctx.lineTo(ox, oy - 13);
          ctx.moveTo(ox, oy + 13); ctx.lineTo(ox, oy + 24);
          ctx.stroke();
        }

        // Solid objective badge circle
        ctx.fillStyle = obj.completed ? "#1b4332" : "#ffb703";
        ctx.beginPath();
        ctx.arc(ox, oy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = obj.completed ? "#80ed99" : "#1a1206";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Number or checkmark inside badge
        ctx.fillStyle = obj.completed ? "#80ed99" : "#150e04";
        ctx.font = "900 10.5px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(obj.completed ? "✓" : String(idx + 1), ox, oy + 0.5);

        // Label pill below badge on minimap
        if (w >= 250) {
          const tag = `${obj.icon || ""} ${shortTypeLabel(obj.type)}`.trim();
          ctx.font = "800 9.5px sans-serif";
          const tw = Math.min(82, ctx.measureText(tag).width + 8);
          const lx = H.clamp(ox, pad + tw * 0.5, w - pad - tw * 0.5);
          const ly = oy + 16 < h - pad - 6 ? oy + 16 : oy - 16;
          ctx.fillStyle = "rgba(10, 8, 14, 0.86)";
          ctx.fillRect(lx - tw * 0.5, ly - 6.5, tw, 13);
          ctx.strokeStyle = obj.completed ? "rgba(128, 237, 153, 0.7)" : "rgba(255, 183, 3, 0.8)";
          ctx.lineWidth = 1;
          ctx.strokeRect(lx - tw * 0.5, ly - 6.5, tw, 13);
          ctx.fillStyle = obj.completed ? "#80ed99" : "#ffe8b3";
          ctx.fillText(tag, lx, ly + 0.5);
        }
      }
      ctx.textBaseline = "alphabetic";

      // Live monsters & player when in mission
      if (state.mode === "mission") {
        ctx.fillStyle = "#ff4d6d";
        for (const m of state.monsters) {
          ctx.beginPath();
          ctx.arc(toX(m.x), toY(m.y), m.isBoss ? 4.5 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
        const px = toX(alien.x);
        const py = toY(alien.y);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#38e0d1";
        ctx.lineWidth = 2;
        ctx.stroke();

        const sweep = (interactiveTimeSec || 0) * 1.8;
        ctx.strokeStyle = "rgba(56, 224, 209, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(sweep) * 58, py + Math.sin(sweep) * 58);
        ctx.stroke();
      }
      ctx.restore();
    }

    function updateDropPromptUI(state) {
      if (!els.dropPrompt || !els.previewCanvas) return;
      const hasDrop = Boolean(state && state.dropZone);
      if (dropErrorTimeout) {
        clearTimeout(dropErrorTimeout);
        dropErrorTimeout = null;
      }
      els.dropPrompt.classList.remove("invalid");
      els.dropPrompt.classList.toggle("ready", hasDrop);
      els.previewCanvas.classList.toggle("has-drop", hasDrop);
      els.previewCanvas.classList.toggle("needs-drop", !hasDrop);
      if (hasDrop) {
        els.dropPrompt.textContent = "✅ Largage prêt";
      } else {
        els.dropPrompt.textContent = "🎯 Zone de largage";
      }
      if (els.deployBtn) {
        els.deployBtn.disabled = !hasDrop;
        els.deployBtn.textContent = hasDrop
          ? "🚀 Déployer"
          : "🎯 Zone de largage";
      }
    }

    function promptDropZone() {
      if (!els.dropPrompt) return;
      els.dropPrompt.classList.remove("ready");
      els.dropPrompt.classList.add("invalid");
      els.dropPrompt.textContent = "⚠️ Choisir le largage";
      if (els.previewCanvas && typeof els.previewCanvas.scrollIntoView === "function") {
        els.previewCanvas.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (dropErrorTimeout) clearTimeout(dropErrorTimeout);
      dropErrorTimeout = setTimeout(() => {
        dropErrorTimeout = null;
        if (lastLoadoutState) updateDropPromptUI(lastLoadoutState);
      }, 2200);
    }

    function renderLoadout(state) {
      ensureDom();
      lastLoadoutState = state;
      if (!Array.isArray(state.selectedWeaponIds) || state.selectedWeaponIds.length === 0) {
        state.selectedWeaponIds = [state.selectedWeaponId || H.data.WEAPONS[0].id];
      }
      state.activeWeaponIdx = 0;
      state.selectedWeaponId = state.selectedWeaponIds[0];

      const m = state.mission;
      if (m) {
        els.loadoutSummary.innerHTML = `
          <strong style="color:#ffb703;">${m.icon} ${m.typeName}</strong>
          <span style="color:#ffd166;white-space:nowrap;">${"★".repeat(m.difficulty)}</span>
        `;
      }
      updateDropPromptUI(state);
      drawRadarCanvas(els.previewCanvas, state, lastMinimapEnv, (lastMinimapEnv && lastMinimapEnv.timeSec) || 0, {
        forceMission: true,
        hoverDrop: previewHover,
      });

      // 6 Weapons (select up to 3)
      if (els.weaponCount) els.weaponCount.textContent = String(state.selectedWeaponIds.length);
      els.weaponsGrid.innerHTML = "";
      for (const w of H.data.WEAPONS) {
        const slotIdx = state.selectedWeaponIds.indexOf(w.id);
        const sel = slotIdx >= 0;
        const card = document.createElement("div");
        card.className = "hd-mini-card" + (sel ? " selected" : "");
        card.innerHTML = `
          <strong style="font-size:12.5px;">${w.icon} ${w.shortName || w.name}</strong>
          ${sel ? `<span class="hd-slot-badge">${slotIdx + 1}</span>` : ""}
        `;
        card.addEventListener("click", () => {
          const idx = state.selectedWeaponIds.indexOf(w.id);
          if (idx >= 0) {
            if (state.selectedWeaponIds.length > 1) {
              state.selectedWeaponIds.splice(idx, 1);
            }
          } else {
            if (state.selectedWeaponIds.length >= 3) state.selectedWeaponIds.shift();
            state.selectedWeaponIds.push(w.id);
          }
          state.activeWeaponIdx = 0;
          state.selectedWeaponId = state.selectedWeaponIds[0];
          H.playSound("beep");
          renderLoadout(state);
        });
        els.weaponsGrid.appendChild(card);
      }

      // 6 Stratagems
      els.stratCount.textContent = String(state.selectedStratagemIds.length);
      els.stratsGrid.innerHTML = "";
      for (const s of H.data.STRATAGEMS) {
        const selIdx = state.selectedStratagemIds.indexOf(s.id);
        const sel = selIdx >= 0;
        const card = document.createElement("div");
        card.className = "hd-mini-card" + (sel ? " selected" : "");
        card.innerHTML = `
          <strong style="font-size:12.5px;">${s.icon} ${s.name}</strong>
          ${sel ? `<span class="hd-slot-badge">${selIdx + 1}</span>` : ""}
        `;
        card.addEventListener("click", () => {
          const idx = state.selectedStratagemIds.indexOf(s.id);
          if (idx >= 0) {
            if (state.selectedStratagemIds.length > 1) {
              state.selectedStratagemIds.splice(idx, 1);
            }
          } else {
            if (state.selectedStratagemIds.length >= 4) state.selectedStratagemIds.shift();
            state.selectedStratagemIds.push(s.id);
          }
          H.playSound("beep");
          renderLoadout(state);
        });
        els.stratsGrid.appendChild(card);
      }
    }

    function renderMinimapWeapons(state) {
      if (!els.minimapWeapons) return;
      const weaponIds = Array.isArray(state.selectedWeaponIds) && state.selectedWeaponIds.length > 0
        ? state.selectedWeaponIds
        : [state.selectedWeaponId || H.data.WEAPONS[0].id];
      const activeIdx = Math.max(0, Math.min(weaponIds.length - 1, Number(state.activeWeaponIdx) || 0));
      els.minimapWeapons.innerHTML = "";

      if (state.mode !== "mission") {
        for (const w of H.data.WEAPONS) {
          const slotIdx = weaponIds.indexOf(w.id);
          const isActive = state.selectedWeaponId === w.id;
          const inKit = slotIdx >= 0;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "hd-weapon-switch-btn" + (isActive ? " active" : "");
          btn.innerHTML = `
            <span>${w.icon} ${w.shortName || w.name}</span>
            <span style="font-size:12px;opacity:0.88;color:${isActive ? "#ffd166" : (inKit ? "#38e0d1" : "#94a3b8")};">${isActive ? "✓ Active" : (inKit ? `Slot ${slotIdx + 1}` : (w.isLaser ? "Laser" : `${w.magSize} mun.`))}</span>
          `;
          btn.addEventListener("click", () => {
            if (actions.selectHubWeaponById) actions.selectHubWeaponById(w.id);
          });
          els.minimapWeapons.appendChild(btn);
        }
        return;
      }

      weaponIds.forEach((wid, idx) => {
        const w = H.combat.getWeaponById(wid);
        const isActive = idx === activeIdx;
        let sub = "";
        if (state.combat) {
          const ws = Array.isArray(state.combat.weaponStates) ? state.combat.weaponStates[idx] : null;
          const curAmmo = isActive ? state.combat.ammo : (ws ? ws.ammo : w.magSize);
          const curHeat = isActive ? state.combat.heat : (ws ? ws.heat : 0);
          const overheated = isActive ? state.combat.overheated : Boolean(ws && ws.overheated);
          if (w.isLaser) {
            sub = overheated ? "🔥 SURCHAUFFE" : `${Math.round(curHeat)}%`;
          } else {
            sub = `${curAmmo}/${w.magSize}`;
          }
        } else {
          sub = w.isLaser ? "Laser" : `${w.magSize}`;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hd-weapon-switch-btn" + (isActive ? " active" : "");
        btn.innerHTML = `
          <span>${w.icon} ${w.shortName || w.name}</span>
          <span style="font-size:12px;opacity:0.86;color:${isActive ? "#ffd166" : "#94a3b8"};">${isActive ? "✓ " : ""}${sub}</span>
        `;
        btn.addEventListener("click", () => {
          if (actions.selectActiveWeapon) actions.selectActiveWeapon(idx);
        });
        els.minimapWeapons.appendChild(btn);
      });
    }

    function renderMinimapStrats(state) {
      if (!els.minimapStratsSection || !els.minimapStrats) return;
      if (state.mode === "mission") {
        els.minimapStratsSection.style.display = "none";
        return;
      }
      els.minimapStratsSection.style.display = "flex";
      els.minimapStrats.innerHTML = "";
      for (const s of H.data.STRATAGEMS) {
        const selIdx = state.selectedStratagemIds.indexOf(s.id);
        const sel = selIdx >= 0;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "hd-mini-card" + (sel ? " selected" : "");
        card.style.color = "#f8f5ef";
        card.innerHTML = `
          <span style="font-size:13px;font-weight:700;text-align:left;">${s.icon} ${s.name.split(" ")[0]}</span>
          ${sel ? `<span class="hd-slot-badge">${selIdx + 1}</span>` : ""}
        `;
        card.addEventListener("click", () => {
          if (actions.toggleHubStratagemById) actions.toggleHubStratagemById(s.id);
        });
        els.minimapStrats.appendChild(card);
      }
    }

    function renderMinimap(state, env) {
      ensureDom();
      lastMinimapState = state;
      lastMinimapEnv = env;
      renderMinimapWeapons(state);
      renderMinimapStrats(state);
      if (els.zoomResetBtn) els.zoomResetBtn.textContent = `${Math.round(minimapZoom * 100)}%`;

      if (els.trainingBox) {
        els.trainingBox.style.display = state.mode === "mission" ? "none" : "flex";
      }
      if (els.trainingToggle) {
        els.trainingToggle.checked = state.mode === "training";
      }
      if (els.trainingRespawnBtn) {
        els.trainingRespawnBtn.style.display = state.mode === "training" ? "" : "none";
      }

      if (state.mode === "hub" || state.mode === "training") {
        const isTr = state.mode === "training";
        els.minimapInfo.innerHTML = isTr
          ? `<strong style="color:#38e0d1;font-size:16px;">🎯 Entraînement • 🪨 ${(state.trainingRocks || []).length} • 💥 ${state.trainingDestroyed || 0}</strong>`
          : `<strong style="color:#ffb703;font-size:16px;">☄️ Cratère d'Origine</strong>`;
        els.minimapObjs.innerHTML = "";
        if (els.minimapQuit) {
          if (isTr) {
            els.minimapQuit.style.display = "";
            els.minimapQuit.textContent = "🚪 Quitter l'entraînement";
          } else {
            els.minimapQuit.style.display = "none";
          }
        }
      } else {
        const m = state.mission;
        if (m) {
          els.minimapInfo.innerHTML = `<strong style="color:#ffb703;font-size:16px;">${m.icon} ${m.codename}</strong>`;
        }
        if (state.world) {
          const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
          const allDone = state.world.objectives.every((o) => o.completed);
          const dirArrow = (dx, dy) => {
            const dirs = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
            const idx = Math.round(((Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
            return dirs[idx];
          };
          const objHtml = state.world.objectives.map((o, idx) => {
            let ox = o.x, oy = o.y;
            if (o.type === "kill_boss" && !o.completed && Array.isArray(state.monsters)) {
              const boss = state.monsters.find((mm) => mm.linkedObjectiveId === o.id);
              if (boss) { ox = boss.x; oy = boss.y; }
            }
            const distM = Math.round(Math.hypot(ox - alien.x, oy - alien.y) / 18);
            const loc = o.completed ? "Accompli" : `${dirArrow(ox - alien.x, oy - alien.y)} ${distM} m`;
            const isHi = state.highlightedStepId === o.id;
            return `<div class="hd-obj-item ${isHi ? "highlighted" : ""}" data-step-id="${o.id}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;min-height:42px;border-radius:10px;background:rgba(255,255,255,0.04);border:1.5px solid ${o.completed ? "rgba(128,237,153,0.35)" : "rgba(255,183,3,0.35)"};color:${o.completed ? "#80ed99" : "#ffe8b3"};">
              <span><strong>${isHi ? "🎯 " : ""}${o.completed ? "✅" : `#${idx + 1}`}</strong> ${o.icon} ${o.label}</span>
              <span style="opacity:0.9;white-space:nowrap;font-weight:700;">${loc}</span>
            </div>`;
          }).join("");
          const ex = state.world.extraction;
          const exDistM = Math.round(Math.hypot(ex.x - alien.x, ex.y - alien.y) / 18);
          const exHi = state.highlightedStepId === "__extraction__";
          const exLine = `<div class="hd-obj-item ${exHi ? "highlighted-ext" : ""}" data-step-id="__extraction__" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;min-height:42px;border-radius:10px;background:rgba(56,224,209,0.08);border:1.5px solid ${allDone ? "#38e0d1" : "rgba(148,163,184,0.35)"};color:${allDone ? "#38e0d1" : "#cbd5e1"};">
            <span><strong>${exHi ? "🎯 " : ""}H</strong> 🛸 ${allDone ? "Zone d'Extraction (PRÊTE)" : "Zone d'Extraction (verrouillée)"}</span>
            <span style="white-space:nowrap;font-weight:700;">${dirArrow(ex.x - alien.x, ex.y - alien.y)} ${exDistM} m</span>
          </div>`;
          els.minimapObjs.innerHTML = objHtml + exLine;

          for (const row of els.minimapObjs.querySelectorAll(".hd-obj-item")) {
            row.addEventListener("click", () => {
              const sid = row.dataset.stepId || "";
              if (state.highlightedStepId === sid) {
                state.highlightedStepId = "";
              } else {
                state.highlightedStepId = sid;
                let tx = 0, ty = 0;
                if (sid === "__extraction__") {
                  tx = state.world.extraction.x;
                  ty = state.world.extraction.y;
                } else {
                  const found = state.world.objectives.find((o) => o.id === sid);
                  if (found) {
                    tx = found.x;
                    ty = found.y;
                    if (found.type === "kill_boss" && !found.completed && Array.isArray(state.monsters)) {
                      const boss = state.monsters.find((mm) => mm.linkedObjectiveId === found.id);
                      if (boss) { tx = boss.x; ty = boss.y; }
                    }
                  }
                }
                minimapZoom = Math.max(minimapZoom, 1.75);
                const hs = state.world.halfSize || 1200;
                const maxPan = hs * (1 - 1 / minimapZoom);
                minimapPanX = H.clamp(tx, -maxPan, maxPan);
                minimapPanY = H.clamp(ty, -maxPan, maxPan);
              }
              H.playSound("beep");
              renderMinimap(state, env);
            });
          }
        }
        if (els.minimapQuit) {
          els.minimapQuit.style.display = "";
          els.minimapQuit.textContent = "🚪 Quitter la mission";
        }
      }
      drawRadarCanvas(els.minimapCanvas, state, env, (env && env.timeSec) || 0, true);
    }

    function sync(state, env, force = false) {
      ensureDom();
      if (!root) return;
      lastMinimapState = state;
      lastMinimapEnv = env;
      const alien = env && env.alien ? env.alien : { x: 0, y: 0 };

      // Hub prompt
      const nearTele = (state.mode === "hub" || state.mode === "training") && !state.telescopeOpen && !state.loadoutOpen && !state.minimapOpen &&
        Math.hypot(alien.x - H.map.TELESCOPE_POS.x, alien.y - H.map.TELESCOPE_POS.y) <= 95;
      els.hubPrompt.classList.toggle("open", nearTele);

      // Modals visibility
      els.teleModal.classList.toggle("open", state.telescopeOpen);
      els.loadoutModal.classList.toggle("open", state.loadoutOpen);
      els.minimapModal.classList.toggle("open", state.minimapOpen);
      els.debriefModal.classList.toggle("open", state.debriefOpen);

      if (state.loadoutOpen && state.world) {
        lastLoadoutState = state;
        lastMinimapEnv = env;
        drawRadarCanvas(els.previewCanvas, state, env, (env && env.timeSec) || 0, {
          forceMission: true,
          hoverDrop: previewHover,
        });
      }
      if (state.minimapOpen) {
        drawRadarCanvas(els.minimapCanvas, state, env, (env && env.timeSec) || 0, true);
      }

      const showHud = (state.mode === "mission" || state.mode === "training") && state.combat && !state.minimapOpen && !state.debriefOpen && !state.telescopeOpen && !state.loadoutOpen;
      els.hud.classList.toggle("open", Boolean(showHud));
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.toggle("hd-hud-active", Boolean(showHud));
      }
      if (!showHud) return;

      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (!force && now - lastHudSyncAt < 80) return;
      lastHudSyncAt = now;

      const c = state.combat;
      const w = H.combat.getWeaponById(state.selectedWeaponId);
      const isTraining = state.mode === "training";
      els.hudReinf.textContent = isTraining ? "🎯 TEST" : `⚡${c.reinforcements}`;
      els.hpTxt.textContent = `♥ ${Math.ceil(c.hp)}`;
      els.hpBar.style.width = `${H.clamp((c.hp / Math.max(1, c.maxHp)) * 100, 0, 100)}%`;
      els.shTxt.textContent = `🛡 ${Math.ceil(c.shield)}`;
      els.shBar.style.width = `${H.clamp((c.shield / Math.max(1, c.maxShield)) * 100, 0, 100)}%`;
      if (els.shWrap) els.shWrap.classList.toggle("is-empty", c.shield <= 0);

      const allDone = Boolean(state.world && state.world.objectives.every((o) => o.completed));

      // Quick weapon chips on combat HUD (mission & training)
      if (els.hudWeapons) {
        const weaponIds = Array.isArray(state.selectedWeaponIds) && state.selectedWeaponIds.length > 0
          ? state.selectedWeaponIds
          : [state.selectedWeaponId || H.data.WEAPONS[0].id];
        const activeIdx = Math.max(0, Math.min(weaponIds.length - 1, Number(state.activeWeaponIdx) || 0));
        const desiredWeaponKeys = new Set(weaponIds.map((_, idx) => String(idx)));
        for (const [k, btn] of hudWeaponButtons.entries()) {
          if (!desiredWeaponKeys.has(k)) {
            if (btn.parentNode) btn.parentNode.removeChild(btn);
            hudWeaponButtons.delete(k);
          }
        }
        weaponIds.forEach((wid, idx) => {
          const wp = H.combat.getWeaponById(wid);
          const k = String(idx);
          let btn = hudWeaponButtons.get(k);
          if (!btn) {
            btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.weaponIdx = k;
            hudWeaponButtons.set(k, btn);
          }
          const cls = "hd-hud-weapon-chip" + (idx === activeIdx ? " active" : "");
          const label = `${wp.icon} ${wp.shortName || wp.name}`;
          if (btn.className !== cls) btn.className = cls;
          if (btn.textContent !== label) btn.textContent = label;
          const cur = els.hudWeapons.children[idx];
          if (cur !== btn) els.hudWeapons.insertBefore(btn, cur || null);
        });
      }

      // Weapon ammo / heat
      if (w.isLaser) {
        els.ammoBadge.textContent = c.overheated
          ? `🔥 SURCHAUFFE (${Math.round(c.heat)}%)`
          : `🔦 Chaleur : ${Math.round(c.heat)}%`;
      } else if (c.reloading) {
        els.ammoBadge.textContent = `🔄 Rechargement…`;
      } else {
        els.ammoBadge.textContent = `${w.icon} ${c.ammo} / ${w.magSize}`;
      }
      els.autofireBtn.textContent = c.autoFire ? "🎯 Auto-Tir: ON" : "🎯 Auto-Tir: OFF";
      els.autofireBtn.classList.toggle("hd-btn-cyan", c.autoFire);

      // Stratagem slots + Extraction slot (persistent DOM elements so clicks never drop during ticks)
      const nearPad = !isTraining && Boolean(state.world) && allDone &&
        Math.hypot(alien.x - state.world.extraction.x, alien.y - state.world.extraction.y) <= state.world.extraction.r + 35;
      const desiredSlots = [];
      for (let i = 0; i < state.selectedStratagemIds.length; i++) {
        const s = H.combat.getStratagemById(state.selectedStratagemIds[i]);
        if (!s) continue;
        const cd = Math.ceil(c.stratCooldowns[i] || 0);
        const cls = cd > 0 ? "cooling" : (state.stratagemReadyIdx === i ? "ready" : (state.armedStratagemIdx === i ? "armed" : ""));
        desiredSlots.push({
          key: String(i),
          slot: i,
          cls: `hd-strat-slot ${cls}`.trim(),
          disabled: cd > 0,
          borderColor: "",
          topText: `${s.icon} ${cd > 0 ? `${cd}s` : `[${i + 1}]`}`,
          subText: s.name.split(" ")[0],
        });
      }
      if (nearPad && state.shuttle && !state.shuttle.active) {
        const cls = state.stratagemReadyIdx === 99 ? "ready" : (state.armedStratagemIdx === 99 ? "armed" : "");
        desiredSlots.push({
          key: "99",
          slot: 99,
          cls: `hd-strat-slot ${cls}`.trim(),
          disabled: false,
          borderColor: "#38e0d1",
          topText: "🛸 [5]",
          subText: "NAVETTE",
        });
      }

      const desiredKeys = new Set(desiredSlots.map((d) => d.key));
      for (const [key, btn] of stratSlotButtons.entries()) {
        if (!desiredKeys.has(key)) {
          if (btn.parentNode) btn.parentNode.removeChild(btn);
          stratSlotButtons.delete(key);
        }
      }

      desiredSlots.forEach((d, orderIdx) => {
        let btn = stratSlotButtons.get(d.key);
        if (!btn) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.dataset.slot = String(d.slot);
          const topSpan = document.createElement("span");
          const br = document.createElement("br");
          const subSpan = document.createElement("span");
          subSpan.style.fontSize = "9.5px";
          subSpan.style.opacity = "0.85";
          btn.appendChild(topSpan);
          btn.appendChild(br);
          btn.appendChild(subSpan);
          btn._topSpan = topSpan;
          btn._subSpan = subSpan;
          stratSlotButtons.set(d.key, btn);
        }
        if (btn.className !== d.cls) btn.className = d.cls;
        if (btn.disabled !== d.disabled) btn.disabled = d.disabled;
        if (btn.style.borderColor !== d.borderColor) btn.style.borderColor = d.borderColor;
        if (btn._topSpan.textContent !== d.topText) btn._topSpan.textContent = d.topText;
        if (btn._subSpan.textContent !== d.subText) btn._subSpan.textContent = d.subText;
        const currentAtOrder = els.stratSlots.children[orderIdx];
        if (currentAtOrder !== btn) {
          els.stratSlots.insertBefore(btn, currentAtOrder || null);
        }
      });

      // Stratagem ready-to-throw bar
      const showReadyBar = state.stratagemReadyIdx >= 0;
      if (els.stratReadyBar) {
        els.stratReadyBar.classList.toggle("open", showReadyBar);
        if (showReadyBar && els.stratReadyText) {
          const rStrat = state.stratagemReadyIdx === 99
            ? H.data.EXTRACTION_STRATAGEM
            : H.combat.getStratagemById(state.selectedStratagemIds[state.stratagemReadyIdx]);
          els.stratReadyText.textContent = rStrat
            ? `🎯 ${rStrat.icon} ${rStrat.name} — Touchez la carte`
            : "🎯 Touchez la carte";
        }
      }

      // Stratagem directional code pad
      const showPad = state.armedStratagemIdx >= 0;
      els.codePad.classList.toggle("open", showPad);
      if (showPad) {
        const strat = state.armedStratagemIdx === 99
          ? H.data.EXTRACTION_STRATAGEM
          : H.combat.getStratagemById(state.selectedStratagemIds[state.armedStratagemIdx]);
        if (strat) {
          const titleText = `${strat.icon} ${strat.name}`;
          if (els.codeTitle.textContent !== titleText) els.codeTitle.textContent = titleText;
          const sig = `${state.armedStratagemIdx}:${state.stratagemBuffer.length}`;
          if (sig !== lastCodeSig) {
            lastCodeSig = sig;
            els.codeSeq.innerHTML = strat.code.map((dir, idx) => {
              const done = idx < state.stratagemBuffer.length ? "done" : "";
              return `<span class="hd-arrow-chip ${done}">${ARROW_GLYPH[dir]}</span>`;
            }).join("");
          }
        }
      } else {
        lastCodeSig = "";
      }
    }

    function showDebrief(state) {
      ensureDom();
      const win = state.combat && state.combat.phase === "victory";
      els.debriefTitle.textContent = win ? "🏆 EXTRACTION RÉUSSIE !" : "💀 ÉCHEC DE LA MISSION";
      els.debriefTitle.style.color = win ? "#38e0d1" : "#ff4d6d";
      const rw = Array.isArray(state.stats.rewards) && state.stats.rewards.length > 0
        ? `<div style="margin-top:8px;color:#ffd166;">Butin : ${state.stats.rewards.map((r) => `${r.icon} ${r.name}`).join(" • ")}</div>`
        : "";
      els.debriefBody.innerHTML = `
        <div><strong>${state.mission ? state.mission.codename : ""}</strong></div>
        <div>Monstres éliminés : <strong>${state.stats.kills}</strong> • Morts : <strong>${state.stats.deaths}</strong></div>
        <div>Objectifs accomplis : <strong>${state.stats.objectivesDone} / ${state.world ? state.world.objectives.length : 0}</strong></div>
        ${rw}
      `;
    }

    function destroy() {
      for (const fn of windowCleanupFns) {
        try { fn(); } catch (_e) {}
      }
      windowCleanupFns = [];
      if (dropErrorTimeout) {
        clearTimeout(dropErrorTimeout);
        dropErrorTimeout = null;
      }
      previewHover = null;
      lastLoadoutState = null;
      manualFiring = false;
      minimapDrag = null;
      stratSlotButtons.clear();
      hudWeaponButtons.clear();
      lastCodeSig = "";
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.remove("hd-hud-active");
      }
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      els = {};
    }

    return {
      ensureDom,
      renderTelescope,
      renderLoadout,
      promptDropZone,
      renderMinimap,
      showDebrief,
      sync,
      destroy,
    };
  }

  H.ui = { createUI };
})();
