// Interface de Dino Capture : choix des 3 starters, HUD temps réel,
// Pause Tactique sur l'Alien / les Dinos, et Dinodex des 20 espèces
// (config/biomes/dinopok/dinopok_ui.js)
(function () {
  const D = (window.DinopokBiome = window.DinopokBiome || {});

  const STYLE_ID = "dinopok-ui-style";
  const ROOT_ID = "dinopok-ui-root";

  function getActorsMod() {
    return window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
  }

  function createUI(actions) {
    let root = null;
    let els = {};
    let lastSyncKey = "";
    let lastHudTick = 0;

    function injectStyle() {
      if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
      const st = document.createElement("style");
      st.id = STYLE_ID;
      st.textContent = `
        #${ROOT_ID} {
          position: fixed;
          inset: 0;
          z-index: 210;
          pointer-events: none;
          font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
          color: #f8fafc;
          user-select: none;
          -webkit-user-select: none;
        }
        .dp-btn {
          pointer-events: auto;
          cursor: pointer;
          border: 1.5px solid rgba(74, 222, 128, 0.55);
          background: rgba(15, 23, 22, 0.92);
          color: #ecfdf5;
          border-radius: 11px;
          padding: 10px 16px;
          font-weight: 800;
          font-size: 15px;
          transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
        }
        .dp-btn:hover { background: rgba(24, 42, 36, 0.96); border-color: #4ade80; }
        .dp-btn:active { transform: scale(0.96); }
        .dp-btn-primary {
          background: linear-gradient(135deg, #4ade80, #16a34a);
          color: #052e16;
          border-color: #bbf7d0;
        }
        .dp-btn-warn {
          background: linear-gradient(135deg, #fbbf24, #f59e0b);
          color: #1f1402;
          border-color: #fde68a;
        }
        .dp-btn-danger {
          background: rgba(153, 27, 27, 0.92);
          border-color: #fb7185;
          color: #fff;
        }
        .dp-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        /* HUD Top & Bottom */
        #dp-hud-top {
          position: fixed;
          top: max(10px, env(safe-area-inset-top, 10px));
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 8px;
          max-width: calc(100vw - 2 * var(--settings-safe-left, 68px));
          pointer-events: none;
        }
        @media (max-width: 720px) {
          #dp-hud-top {
            left: var(--settings-safe-left, 68px);
            right: max(10px, env(safe-area-inset-right, 10px));
            transform: none;
            max-width: none;
            justify-content: flex-start;
          }
        }
        .dp-pill {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(12, 18, 20, 0.88);
          border: 1.5px solid rgba(74, 222, 128, 0.5);
          font-size: 14.5px;
          font-weight: 800;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
        }
        .dp-pill-combat {
          border-color: #facc15;
          background: rgba(34, 22, 12, 0.92);
          color: #fef08a;
        }
        .dp-pill-boss {
          border-color: #ef4444;
          background: rgba(44, 12, 18, 0.92);
          color: #fecaca;
          box-shadow: 0 0 14px rgba(239, 68, 68, 0.35);
        }

        /* Backdrops & Modals */
        #${ROOT_ID} canvas[data-species-id] {
          width: 78px;
          height: 78px;
          flex-shrink: 0;
          display: block;
          cursor: inherit;
          touch-action: auto;
        }
        #${ROOT_ID} .dp-starter-card canvas[data-species-id] {
          width: 100px;
          height: 100px;
        }
        #${ROOT_ID} .dp-roster-card canvas[data-species-id] {
          width: 74px;
          height: 74px;
        }
        .dp-backdrop {
          position: fixed;
          inset: 0;
          display: none;
          align-items: center;
          justify-content: center;
          padding: var(--settings-safe-top, 66px) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
          background: rgba(6, 10, 12, 0.62);
          backdrop-filter: blur(4px);
          pointer-events: auto;
          z-index: 100;
        }
        .dp-backdrop.open { display: flex; }
        .dp-modal {
          width: min(940px, 96vw);
          max-height: 100%;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          gap: 16px;
          background: rgba(15, 22, 24, 0.97);
          border: 2px solid #4ade80;
          border-radius: 20px;
          padding: 22px 24px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78);
        }
        .dp-modal-header {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .dp-modal-title {
          font-size: 22px;
          font-weight: 900;
          color: #86efac;
        }
        .dp-modal-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding-right: 4px;
        }

        /* Starter grid */
        .dp-starter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 14px;
        }
        .dp-starter-card {
          background: rgba(22, 34, 32, 0.92);
          border: 2px solid rgba(148, 163, 184, 0.35);
          border-radius: 16px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          cursor: pointer;
          transition: transform 0.14s ease, border-color 0.14s ease;
        }
        .dp-starter-card:hover {
          transform: translateY(-3px);
          border-color: #4ade80;
        }

        /* Pause tactical cards */
        .dp-moves-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(225px, 1fr));
          gap: 12px;
        }
        .dp-move-card {
          text-align: left;
          cursor: pointer;
          border-radius: 14px;
          padding: 14px;
          background: rgba(24, 34, 38, 0.92);
          border: 2px solid rgba(148, 163, 184, 0.35);
          color: #f8fafc;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: transform 0.1s ease, border-color 0.12s ease;
        }
        .dp-move-card:hover { border-color: #fde047; transform: translateY(-2px); }
        .dp-move-card.active {
          border-color: #4ade80;
          background: rgba(20, 56, 38, 0.95);
          box-shadow: 0 0 18px rgba(74, 222, 128, 0.28);
        }

        .dp-roster-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
          gap: 12px;
        }
        .dp-roster-card {
          background: rgba(20, 28, 32, 0.92);
          border: 1.5px solid rgba(148, 163, 184, 0.32);
          border-radius: 14px;
          padding: 14px;
          display: flex;
          gap: 10px;
          align-items: center;
        }
        .dp-roster-card.deployed { border-color: #4ade80; }

        .dp-dex-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
          gap: 12px;
        }
        .dp-dex-card {
          background: rgba(18, 26, 30, 0.9);
          border: 1.5px solid rgba(148, 163, 184, 0.28);
          border-radius: 14px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 10px;
        }
        .dp-dex-card.captured { border-color: #4ade80; }
        .dp-dex-card.unseen { opacity: 0.45; }

        /* Recruit Banner */
        #dp-recruit-banner {
          position: fixed;
          right: 14px;
          bottom: 24px;
          display: none;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: 14px;
          background: rgba(16, 32, 26, 0.95);
          border: 2px solid #fde047;
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.6);
          pointer-events: auto;
          z-index: 90;
        }
        #dp-recruit-banner.open { display: flex; }

        /* Bouton proximité PNJ Savant Dino (fallback hors scénario campagne) */
        #dp-savant-talk-btn {
          position: fixed;
          left: 50%;
          bottom: max(22px, env(safe-area-inset-bottom, 22px));
          transform: translateX(-50%);
          z-index: 88;
          display: none;
          align-items: center;
          gap: 8px;
          padding: 11px 20px;
          border-radius: 999px;
          border: 2px solid #4ade80;
          background: rgba(12, 24, 22, 0.94);
          color: #ecfdf5;
          font-size: 15px;
          font-weight: 800;
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.52);
          pointer-events: auto;
          cursor: pointer;
        }
        #dp-savant-talk-btn.open { display: flex; }
        #dp-savant-talk-btn:hover { background: rgba(20, 42, 34, 0.98); border-color: #fde047; }

        .dp-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 800;
        }

        /* 3 Bulles de mode + 4e bulle ? au-dessus du dino cliqué */
        #dp-dino-bubbles {
          position: fixed;
          inset: 0;
          z-index: 95;
          display: none;
          pointer-events: none;
        }
        #dp-dino-bubbles.open { display: block; }
        #dp-bubbles-catcher {
          position: fixed;
          inset: 0;
          pointer-events: auto;
          background: transparent;
        }
        #dp-bubbles-anchor {
          position: fixed;
          left: 0;
          top: 0;
          width: 0;
          height: 0;
          pointer-events: none;
        }
        @keyframes dp-bubble-pop {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.45); }
          100% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        .dp-mode-bubble {
          position: absolute;
          pointer-events: auto;
          cursor: pointer;
          width: 54px;
          height: 54px;
          border-radius: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle at 32% 28%, rgba(42, 58, 66, 0.96), rgba(12, 18, 24, 0.96));
          border: 2.5px solid rgba(148, 163, 184, 0.7);
          color: #f8fafc;
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.58), inset 0 1px 4px rgba(255, 255, 255, 0.2);
          transform: translate(-50%, -50%);
          animation: dp-bubble-pop 0.16s cubic-bezier(0.22, 1.28, 0.36, 1) both;
          transition: transform 0.1s ease, box-shadow 0.12s ease, border-color 0.12s ease;
          padding: 0;
        }
        .dp-mode-bubble:hover {
          transform: translate(-50%, -50%) scale(1.1);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.72), 0 0 16px rgba(250, 204, 21, 0.4);
        }
        .dp-mode-bubble:active {
          transform: translate(-50%, -50%) scale(0.95);
        }
        .dp-mode-bubble.active {
          border-color: #4ade80 !important;
          background: radial-gradient(circle at 32% 28%, rgba(28, 84, 52, 0.98), rgba(10, 34, 22, 0.98));
          box-shadow: 0 0 20px rgba(74, 222, 128, 0.55), 0 8px 22px rgba(0, 0, 0, 0.6);
        }
        .dp-mode-bubble.dp-bubble-help {
          width: 48px;
          height: 48px;
          border-color: #fde047;
          background: radial-gradient(circle at 32% 28%, rgba(62, 48, 18, 0.98), rgba(24, 18, 8, 0.98));
          color: #fef08a;
          font-size: 22px;
          font-weight: 900;
        }
        .dp-bubble-icon {
          font-size: 21px;
          line-height: 1;
        }
        .dp-bubble-num {
          position: absolute;
          top: -4px;
          left: -4px;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #0f172a;
          border: 1.5px solid #94a3b8;
          color: #f8fafc;
          font-size: 10px;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .dp-mode-bubble.active .dp-bubble-num {
          background: #16a34a;
          border-color: #bbf7d0;
          color: #052e16;
        }
        .dp-bubble-label {
          position: absolute;
          top: calc(100% + 4px);
          left: 50%;
          transform: translateX(-50%);
          white-space: nowrap;
          padding: 2px 8px;
          border-radius: 999px;
          background: rgba(10, 14, 18, 0.92);
          border: 1px solid rgba(148, 163, 184, 0.4);
          font-size: 12px;
          font-weight: 800;
          color: #f1f5f9;
          pointer-events: none;
        }

        /* Transition fondu retour vaisseau en cas de défaite */
        #dp-defeat-overlay {
          position: fixed;
          inset: 0;
          z-index: 320;
          display: none;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
          padding: 24px;
          background: radial-gradient(circle at center, rgba(16, 26, 42, 0.96), rgba(4, 7, 14, 0.99));
          pointer-events: auto;
          opacity: 0;
        }
        #dp-defeat-title {
          font-size: clamp(22px, 4vw, 34px);
          font-weight: 900;
          color: #fef08a;
          text-shadow: 0 4px 20px rgba(250, 204, 21, 0.35);
        }
        #dp-defeat-sub {
          font-size: clamp(13px, 2.2vw, 17px);
          font-weight: 700;
          color: #cbd5e1;
        }
        @media (max-height: 540px) and (min-width: 480px) {
          .dp-backdrop {
            padding: max(8px, env(safe-area-inset-top, 8px)) max(12px, env(safe-area-inset-right, 12px)) max(8px, env(safe-area-inset-bottom, 8px)) var(--settings-safe-left, 68px);
          }
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    function ensureDom() {
      if (typeof document === "undefined") return;
      injectStyle();
      root = document.getElementById(ROOT_ID);
      if (!root) {
        root = document.createElement("div");
        root.id = ROOT_ID;
        root.innerHTML = `
          <div id="dp-hud-top">
            <div class="dp-pill" id="dp-zone-pill">🌿 Prairie Fougère</div>
            <div class="dp-pill dp-pill-boss" id="dp-boss-pill" style="display:none;"></div>
            <div class="dp-pill" id="dp-combat-pill" style="display:none;"></div>
          </div>

          <div id="dp-dino-bubbles">
            <div id="dp-bubbles-catcher"></div>
            <div id="dp-bubbles-anchor"></div>
          </div>

          <div id="dp-defeat-overlay">
            <div id="dp-defeat-title">💫 Équipe KO !</div>
            <div id="dp-defeat-sub">Retour d'urgence vers le vaisseau...</div>
          </div>

          <div id="dp-recruit-banner">
            <span id="dp-recruit-text"></span>
            <button class="dp-btn dp-btn-warn" id="dp-recruit-yes">🥚 Recruter</button>
            <button class="dp-btn" id="dp-recruit-no">✕</button>
          </div>

          <button type="button" id="dp-savant-talk-btn">🔭 Parler au Savant Dino (1er Dino)</button>

          <div class="dp-backdrop" id="dp-starter-backdrop">
            <div class="dp-modal">
              <div class="dp-modal-header">
                <div>
                  <div class="dp-modal-title">🔭 Savant Dino — Choisissez votre 1er Dino !</div>
                  <div style="font-size:15px; color:#cbd5e1; margin-top:4px;">Choisissez votre premier compagnon pour lancer l'exploration :</div>
                </div>
                <button class="dp-btn" id="dp-starter-close">Fermer</button>
              </div>
              <div class="dp-modal-body">
                <div class="dp-starter-grid" id="dp-starter-grid"></div>
              </div>
            </div>
          </div>

          <div class="dp-backdrop" id="dp-pause-backdrop">
            <div class="dp-modal" id="dp-pause-modal" style="max-width:780px;"></div>
          </div>

          <div class="dp-backdrop" id="dp-dex-backdrop">
            <div class="dp-modal">
              <div class="dp-modal-header">
                <div class="dp-modal-title" id="dp-dex-title">📖 Dinodex — 0/20 espèces</div>
                <button class="dp-btn" id="dp-dex-close">Fermer</button>
              </div>
              <div class="dp-modal-body" id="dp-dex-body"></div>
            </div>
          </div>
        `;
        document.body.appendChild(root);
      }

      els = {
        zonePill: document.getElementById("dp-zone-pill"),
        bossPill: document.getElementById("dp-boss-pill"),
        combatPill: document.getElementById("dp-combat-pill"),
        recruitBanner: document.getElementById("dp-recruit-banner"),
        recruitText: document.getElementById("dp-recruit-text"),
        recruitYes: document.getElementById("dp-recruit-yes"),
        recruitNo: document.getElementById("dp-recruit-no"),
        savantTalkBtn: document.getElementById("dp-savant-talk-btn"),
        starterBackdrop: document.getElementById("dp-starter-backdrop"),
        starterClose: document.getElementById("dp-starter-close"),
        starterGrid: document.getElementById("dp-starter-grid"),
        pauseBackdrop: document.getElementById("dp-pause-backdrop"),
        pauseModal: document.getElementById("dp-pause-modal"),
        dexBackdrop: document.getElementById("dp-dex-backdrop"),
        dexTitle: document.getElementById("dp-dex-title"),
        dexBody: document.getElementById("dp-dex-body"),
        dexClose: document.getElementById("dp-dex-close"),
        dinoBubbles: document.getElementById("dp-dino-bubbles"),
        bubblesCatcher: document.getElementById("dp-bubbles-catcher"),
        bubblesAnchor: document.getElementById("dp-bubbles-anchor"),
        defeatOverlay: document.getElementById("dp-defeat-overlay"),
        defeatTitle: document.getElementById("dp-defeat-title"),
        defeatSub: document.getElementById("dp-defeat-sub"),
      };

      els.dexClose.onclick = () => actions.closeDinodex();
      els.recruitYes.onclick = () => actions.acceptRecruit();
      els.recruitNo.onclick = () => actions.dismissRecruit();
      if (els.savantTalkBtn) {
        els.savantTalkBtn.onclick = () => {
          if (actions.openStarterModal) actions.openStarterModal();
        };
      }
      if (els.starterClose) {
        els.starterClose.onclick = () => {
          if (actions.closeStarterModal) actions.closeStarterModal();
        };
      }
      if (els.starterBackdrop) {
        els.starterBackdrop.onclick = (ev) => {
          if (ev.target === els.starterBackdrop && actions.closeStarterModal) {
            actions.closeStarterModal();
          }
        };
      }
      els.bubblesCatcher.onclick = (ev) => {
        if (actions.handleBubblesBackdropClick) {
          actions.handleBubblesBackdropClick(ev.clientX, ev.clientY);
        } else {
          actions.closeBubbles();
        }
      };

      // Clic sur le fond de la pause tactique : bascule vers l'alien/dino cliqué ou reprend !
      els.pauseBackdrop.onclick = (ev) => {
        if (ev.target === els.pauseBackdrop) {
          actions.handlePauseBackdropClick(ev.clientX, ev.clientY);
        }
      };
      els.dexBackdrop.onclick = (ev) => {
        if (ev.target === els.dexBackdrop) actions.closeDinodex();
      };
    }

    function renderPortraits(container, timeSec) {
      const mod = getActorsMod();
      if (!mod || !container) return;
      const canvases = container.querySelectorAll("canvas[data-species-id]");
      for (const cv of canvases) {
        mod.drawDinoPortrait(cv, cv.getAttribute("data-species-id"), timeSec);
      }
    }

    function renderStarterModal(state, timeSec = 0) {
      ensureDom();
      const mod = getActorsMod();
      if (!mod) return;
      els.starterGrid.innerHTML = "";

      for (const sid of mod.STARTER_IDS) {
        const sp = mod.DINO_BY_ID[sid];
        const t = mod.TYPES[sp.type];
        const card = document.createElement("div");
        card.className = "dp-starter-card";
        card.innerHTML = `
          <div style="display:flex; align-items:center; gap:12px;">
            <canvas data-species-id="${sp.id}" width="100" height="100" style="border-radius:14px; background:rgba(0,0,0,0.28);"></canvas>
            <div>
              <div style="font-size:19px; font-weight:900;">${sp.icon} ${sp.name}</div>
              <span class="dp-badge" style="background:${t.bg}; color:${t.color}; border:1px solid ${t.color};">${t.icon} ${t.label}</span>
              <div style="font-size:14px; color:#cbd5e1; margin-top:5px;">PV ${sp.hp} • ATQ ${sp.attack} • VIT ${sp.speed}</div>
            </div>
          </div>
          <div style="font-size:15px; color:#e2e8f0; line-height:1.45;">${sp.tagline}</div>
          <div style="display:flex; flex-direction:column; gap:5px; font-size:14px; color:#b8cde3;">
            ${sp.moves.map((m, idx) => `<div><strong style="color:#f8fafc;">${idx + 1}. ${m.name}</strong> — ${m.desc}</div>`).join("")}
          </div>
          <button class="dp-btn dp-btn-primary" style="margin-top:auto;">Choisir ${sp.name} !</button>
        `;
        card.onclick = () => actions.pickStarter(sp.id);
        els.starterGrid.appendChild(card);
      }
      els.starterBackdrop.classList.toggle("open", Boolean(state.starterOpen));
      renderPortraits(els.starterGrid, timeSec);
    }

    function renderPauseModal(state, timeSec = 0) {
      ensureDom();
      const target = state.pauseTarget;
      if (!target) {
        els.pauseBackdrop.classList.remove("open");
        return;
      }
      const mod = getActorsMod();
      if (!mod) return;

      const inCombat = Boolean(state.combat && state.combat.active);
      const wildCombat = inCombat ? state.wildDinos.find((w) => w.uid === state.combat.wildUid) : null;

      if (target.kind === "alien") {
        const isBossCombat = Boolean(wildCombat && wildCombat.isBoss);
        const capPct = wildCombat && !isBossCombat ? D.combat.getCaptureChance(wildCombat) : 0;
        const wildSp = wildCombat ? mod.DINO_BY_ID[wildCombat.speciesId] : null;
        els.pauseModal.innerHTML = `
          <div class="dp-modal-header">
            <div>
              <div class="dp-modal-title">🦖 Menu Dino — Équipe de l'Alien</div>
              <div style="font-size:15px; color:#cbd5e1; margin-top:2px;">${state.team.length > 0 ? `Choisissez quels dinos sortir (max 3 dehors • ${state.deployedDinos.length}/3 actifs • ${state.team.length} capturés).` : "Allez voir le Savant Dino près du vaisseau pour obtenir votre premier dino."}</div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${inCombat && wildCombat
                ? (isBossCombat
                  ? `<span class="dp-badge" style="background:rgba(239,68,68,0.22); color:#fecaca; border:1px solid #ef4444; padding:8px 12px;">🚫 Boss incapturable</span>`
                  : `<button class="dp-btn dp-btn-warn" id="dp-p-capture">⚡ Laser de Capture (${capPct}%)</button>`)
                : ""}
              ${inCombat ? `<button class="dp-btn dp-btn-danger" id="dp-p-flee">🏃 Fuir</button>` : ""}
              <button class="dp-btn" id="dp-p-dex">📖 Dinodex (${state.capturedIds.size}/20)</button>
              <button class="dp-btn dp-btn-primary" id="dp-p-resume">▶ Reprendre</button>
            </div>
          </div>
          <div class="dp-modal-body">
            ${inCombat && wildSp ? `<div style="padding:10px 14px; border-radius:12px; background:${isBossCombat ? "rgba(239,68,68,0.18)" : "rgba(250,204,21,0.12)"}; border:1px solid ${isBossCombat ? "rgba(239,68,68,0.65)" : "rgba(250,204,21,0.4)"}; font-size:15px;">${isBossCombat ? "👑 BOSS" : "⚔️ Adversaire"} : <strong>${wildSp.icon} ${wildSp.name}</strong> (N.${wildCombat.level}) — ${wildCombat.hp}/${wildCombat.maxHp} PV${isBossCombat ? " • 🚫 Incapturable" : ""}</div>` : ""}
            ${state.team.length === 0 ? `<div style="padding:18px 16px; border-radius:14px; background:rgba(20,38,34,0.9); border:1.5px solid rgba(74,222,128,0.45); font-size:15.5px; color:#d1fae5; line-height:1.5;">🔭 Vous n'avez pas encore de compagnon dinosaure.<br/>Approchez-vous du <strong>Savant Dino</strong> près du vaisseau pour choisir votre 1er dino !</div>` : `<div class="dp-roster-grid" id="dp-p-roster">
              ${state.team.map((m) => {
                const sp = mod.DINO_BY_ID[m.speciesId];
                const t = mod.TYPES[sp.type];
                const ko = m.hp <= 0;
                return `
                  <div class="dp-roster-card ${m.deployed ? "deployed" : ""}">
                    <canvas data-species-id="${sp.id}" width="74" height="74" style="border-radius:12px; background:rgba(0,0,0,0.28); flex-shrink:0;"></canvas>
                    <div style="flex:1; min-width:0;">
                      <div style="font-weight:900; font-size:18px;">${sp.icon} ${sp.name} <span style="color:#94a3b8; font-size:14.5px;">N.${m.level}</span></div>
                      <span class="dp-badge" style="background:${t.bg}; color:${t.color};">${t.icon} ${t.label}</span>
                      <div style="font-size:14.5px; margin-top:5px; color:${ko ? "#fb7185" : "#bbf7d0"};">
                        PV : ${m.hp}/${m.maxHp} ${m.deployed ? "• Sur le terrain" : (ko ? "• KO" : "• En réserve")}
                      </div>
                      <div style="display:flex; gap:6px; margin-top:6px; flex-wrap:wrap;">
                        ${m.deployed
                          ? `<button class="dp-btn" data-act="inspect" data-uid="${m.uid}">⚔️ Options</button><button class="dp-btn" data-act="recall" data-uid="${m.uid}">↩️ Rappeler</button>`
                          : `<button class="dp-btn dp-btn-primary" data-act="deploy" data-uid="${m.uid}" ${ko ? "disabled" : ""}>🚀 Sortir</button>`}
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>`}
          </div>
        `;
      } else if (target.kind === "ally") {
        const member = state.team.find((m) => m.uid === target.uid);
        const deployed = state.deployedDinos.find((d) => d.uid === target.uid);
        if (!member) {
          actions.resume();
          return;
        }
        const sp = mod.DINO_BY_ID[member.speciesId];
        const t = mod.TYPES[sp.type];
        els.pauseModal.innerHTML = `
          <div class="dp-modal-header">
            <div style="display:flex; align-items:center; gap:12px;">
              <canvas data-species-id="${sp.id}" width="78" height="78" style="border-radius:14px; background:rgba(0,0,0,0.3);"></canvas>
              <div>
                <div class="dp-modal-title">${sp.icon} ${sp.name} <span style="font-size:15px; color:#cbd5e1;">Niveau ${member.level}</span></div>
                <div style="display:flex; gap:8px; align-items:center; margin-top:4px;">
                  <span class="dp-badge" style="background:${t.bg}; color:${t.color};">${t.icon} ${t.label}</span>
                  <span style="font-size:15px; color:#bbf7d0;">PV ${member.hp}/${member.maxHp}${deployed && deployed.shieldHp > 0 ? ` • 🛡️ ${Math.round(deployed.shieldHp)}` : ""}</span>
                </div>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="dp-btn dp-btn-warn" id="dp-p-recall-alien">↩️ Revenir à l'Alien</button>
              <button class="dp-btn dp-btn-primary" id="dp-p-resume">▶ Reprendre</button>
            </div>
          </div>
          <div class="dp-modal-body">
            <div style="font-size:15.5px; color:#cbd5e1;">Choisissez l'option de combat active (ou <strong>1</strong>, <strong>2</strong>, <strong>3</strong>) :</div>
            <div class="dp-moves-grid">
              ${sp.moves.map((mv, idx) => {
                const mt = mod.TYPES[mv.type] || t;
                const active = member.selectedMoveIdx === idx;
                const cdLeft = member.cooldowns[idx] || 0;
                return `
                  <button class="dp-move-card ${active ? "active" : ""}" data-move-idx="${idx}">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-weight:900; font-size:17px;">${idx + 1}. ${mv.name}</span>
                      <span class="dp-badge" style="background:${mt.bg}; color:${mt.color};">${mt.icon} ${mt.label}</span>
                    </div>
                    <div style="font-size:14.5px; color:#dbeafe;">${mv.desc}</div>
                    <div style="font-size:14px; color:#a8c0d8; margin-top:4px;">
                      Puissance : ${mv.power || "Soutien"} • Recharge : ${mv.cooldown}s ${cdLeft > 0.1 ? `(${cdLeft.toFixed(1)}s)` : "• Prêt"}
                    </div>
                    ${active ? `<div style="font-size:14px; font-weight:800; color:#4ade80;">✓ Option active</div>` : ""}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `;
      } else if (target.kind === "wild") {
        const wild = state.wildDinos.find((w) => w.uid === target.uid);
        if (!wild) {
          actions.resume();
          return;
        }
        const sp = mod.DINO_BY_ID[wild.speciesId];
        const t = mod.TYPES[sp.type];
        const isBoss = Boolean(wild.isBoss || sp.isBoss);
        const capPct = isBoss ? 0 : D.combat.getCaptureChance(wild);
        const alreadyOwned = !isBoss && state.capturedIds.has(sp.id);
        els.pauseModal.innerHTML = `
          <div class="dp-modal-header">
            <div style="display:flex; align-items:center; gap:12px;">
              <canvas data-species-id="${sp.id}" width="78" height="78" style="border-radius:14px; background:rgba(0,0,0,0.3);"></canvas>
              <div>
                <div class="dp-modal-title" style="${isBoss ? "color:#fde047;" : ""}">${isBoss ? "👑 BOSS — " : ""}${sp.icon} ${sp.name}${isBoss ? "" : " Sauvage"} <span style="font-size:15px; color:#fde047;">N.${wild.level}</span></div>
                <div style="display:flex; gap:8px; align-items:center; margin-top:4px; flex-wrap:wrap;">
                  <span class="dp-badge" style="background:${t.bg}; color:${t.color};">${t.icon} ${t.label}</span>
                  <span style="font-size:15px; color:#fecaca;">PV ${wild.hp}/${wild.maxHp}</span>
                  ${isBoss ? `<span class="dp-badge" style="background:rgba(239,68,68,0.22); color:#fecaca; border:1px solid #ef4444;">🚫 Incapturable</span>` : ""}
                  ${alreadyOwned ? `<span class="dp-badge" style="background:rgba(74,222,128,0.2); color:#86efac;">✓ Capturé</span>` : ""}
                </div>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${inCombat
                ? (isBoss
                  ? `<span class="dp-badge" style="background:rgba(239,68,68,0.22); color:#fecaca; border:1px solid #ef4444; padding:8px 12px;">⚔️ À vaincre au combat</span>`
                  : `<button class="dp-btn dp-btn-warn" id="dp-p-capture">⚡ Laser de Capture (${capPct}%)</button>`)
                : `<button class="dp-btn dp-btn-warn" id="dp-p-engage">${isBoss ? "👑 Défier le Boss !" : "⚔️ Engager le combat"}</button>`}
              <button class="dp-btn dp-btn-primary" id="dp-p-resume">▶ Reprendre</button>
            </div>
          </div>
          <div class="dp-modal-body">
            <div style="font-size:15.5px; color:#e2e8f0;">${sp.tagline}</div>
            <div class="dp-moves-grid">
              ${sp.moves.map((mv, idx) => {
                const mt = mod.TYPES[mv.type] || t;
                return `
                  <div class="dp-move-card" style="cursor:default;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-weight:900; font-size:16.5px;">${idx + 1}. ${mv.name}</span>
                      <span class="dp-badge" style="background:${mt.bg}; color:${mt.color};">${mt.icon}</span>
                    </div>
                    <div style="font-size:14.5px; color:#dbeafe;">${mv.desc}</div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      els.pauseBackdrop.classList.add("open");
      renderPortraits(els.pauseModal, timeSec);

      // Attacher événements internes
      const btnResume = els.pauseModal.querySelector("#dp-p-resume");
      if (btnResume) btnResume.onclick = () => actions.resume();

      const btnDex = els.pauseModal.querySelector("#dp-p-dex");
      if (btnDex) btnDex.onclick = () => actions.openDinodex();

      const btnFlee = els.pauseModal.querySelector("#dp-p-flee");
      if (btnFlee) btnFlee.onclick = () => actions.fleeCombat();

      const btnCap = els.pauseModal.querySelector("#dp-p-capture");
      if (btnCap) btnCap.onclick = () => actions.throwCapsule(wildCombat ? wildCombat.uid : target.uid);

      const btnEngage = els.pauseModal.querySelector("#dp-p-engage");
      if (btnEngage && target.kind === "wild") {
        btnEngage.onclick = () => actions.engageWild(target.uid);
      }

      const btnRecall = els.pauseModal.querySelector("#dp-p-recall-alien");
      if (btnRecall && target.kind === "ally") {
        btnRecall.onclick = () => actions.recallToAlien(target.uid);
      }

      for (const actBtn of els.pauseModal.querySelectorAll("[data-act]")) {
        actBtn.onclick = () => {
          const act = actBtn.getAttribute("data-act");
          const uid = Number(actBtn.getAttribute("data-uid"));
          if (act === "deploy") actions.deployDino(uid);
          else if (act === "recall") actions.recallToAlien(uid);
          else if (act === "inspect") actions.openPauseFor({ kind: "ally", uid });
        };
      }

      for (const mvBtn of els.pauseModal.querySelectorAll("[data-move-idx]")) {
        mvBtn.onclick = () => {
          const idx = Number(mvBtn.getAttribute("data-move-idx"));
          if (target.kind === "ally") {
            actions.selectMove(target.uid, idx);
          }
        };
      }
    }

    function renderDinodex(state, timeSec = 0) {
      ensureDom();
      const mod = getActorsMod();
      if (!mod) return;
      els.dexTitle.textContent = `📖 Dinodex — ${state.capturedIds.size}/20 capturés (${state.seenIds.size}/20 vus)`;
      let html = `<div class="dp-dex-grid">`;
      for (const sp of mod.DINO_SPECIES) {
        const cap = state.capturedIds.has(sp.id);
        const seen = state.seenIds.has(sp.id) || cap;
        const t = mod.TYPES[sp.type];
        html += `
          <div class="dp-dex-card ${cap ? "captured" : (seen ? "" : "unseen")}">
            <div style="font-size:13.5px; color:#a8c0d8; font-weight:800;">#${String(sp.dexNum).padStart(2, "0")} ${cap ? "🥚 Capturé" : (seen ? "👁️ Vu" : "❓ Inconnu")}</div>
            <canvas data-species-id="${sp.id}" width="78" height="78" style="border-radius:12px; background:rgba(0,0,0,0.28);"></canvas>
            <div style="font-weight:900; font-size:16.5px;">${sp.icon} ${sp.name}</div>
            <span class="dp-badge" style="background:${t.bg}; color:${t.color};">${t.icon} ${t.label}</span>
            <div style="font-size:14px; color:#dbeafe; line-height:1.4;">${sp.tagline}</div>
          </div>
        `;
      }
      html += `</div>`;

      if (Array.isArray(mod.BOSS_SPECIES) && mod.BOSS_SPECIES.length > 0) {
        const counts = state.bossDefeatedCounts || {};
        html += `<div style="margin-top:14px; font-weight:900; font-size:17px; color:#fde047;">👑 Boss Errants Légendaires (Incapturables — ${state.stats.bossWins || 0} victoire${(state.stats.bossWins || 0) > 1 ? "s" : ""})</div>`;
        html += `<div class="dp-dex-grid">`;
        for (const bsp of mod.BOSS_SPECIES) {
          const t = mod.TYPES[bsp.type];
          const wins = counts[bsp.id] || 0;
          const activeNow = state.wildDinos.some((w) => w.speciesId === bsp.id && !w.defeated);
          html += `
            <div class="dp-dex-card" style="border-color:${activeNow ? "#ef4444" : (wins > 0 ? "#fde047" : "rgba(239,68,68,0.4)")}; background:rgba(36,14,22,0.88);">
              <div style="font-size:13px; color:${activeNow ? "#fca5a5" : "#fde047"}; font-weight:800;">${activeNow ? "🔴 Rôde sur la carte" : (wins > 0 ? `🏆 Vaincu ×${wins}` : "👑 Boss Errant")}</div>
              <canvas data-species-id="${bsp.id}" width="78" height="78" style="border-radius:12px; background:rgba(0,0,0,0.34);"></canvas>
              <div style="font-weight:900; font-size:16.5px; color:#fef08a;">${bsp.icon} ${bsp.name}</div>
              <span class="dp-badge" style="background:${t.bg}; color:${t.color};">${t.icon} ${t.label} • 🚫 Incapturable</span>
              <div style="font-size:13.5px; color:#fde68a; line-height:1.4;">${bsp.tagline}</div>
            </div>
          `;
        }
        html += `</div>`;
      }

      if (state.box.length > 0) {
        html += `<div style="margin-top:8px; font-weight:900; color:#fde047;">📦 Dino-Box (${state.box.length}) — Cliquer pour échanger avec le 6e slot :</div><div style="display:flex; flex-wrap:wrap; gap:6px;">`;
        for (const bm of state.box) {
          const sp = mod.DINO_BY_ID[bm.speciesId];
          html += `<button class="dp-btn" data-box-uid="${bm.uid}">${sp.icon} ${sp.name} N.${bm.level}</button>`;
        }
        html += `</div>`;
      }

      els.dexBody.innerHTML = html;
      els.dexBackdrop.classList.toggle("open", Boolean(state.dinodexOpen));
      renderPortraits(els.dexBody, timeSec);

      for (const bBtn of els.dexBody.querySelectorAll("[data-box-uid]")) {
        bBtn.onclick = () => actions.swapFromBox(Number(bBtn.getAttribute("data-box-uid")));
      }
    }

    function positionDinoBubbles(state, env) {
      if (!els.bubblesAnchor || !state.bubbleTarget) return;
      const dep = state.deployedDinos.find((d) => d.uid === state.bubbleTarget.uid);
      if (!dep) return;
      let sx = window.innerWidth * 0.5;
      let sy = window.innerHeight * 0.5;
      const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
      const p25dPt = (p25d && p25d.isActive() && typeof p25d.projectWorldToScreen === "function")
        ? p25d.projectWorldToScreen(dep.x, dep.y, 18)
        : null;
      if (p25dPt) {
        const rect = env && env.canvas ? env.canvas.getBoundingClientRect() : { left: 0, top: 0 };
        sx = rect.left + p25dPt.x;
        sy = rect.top + p25dPt.y;
      } else if (env && typeof env.worldToScreen === "function") {
        const pt = env.worldToScreen(dep.x, dep.y);
        const rect = env.canvas ? env.canvas.getBoundingClientRect() : { left: 0, top: 0 };
        sx = rect.left + pt.x;
        sy = rect.top + pt.y;
      }
      // Garder les 4 bulles confortablement dans l'écran
      const padX = 152;
      const padTop = 148;
      const padBot = 60;
      sx = D.clamp(sx, padX, Math.max(padX, window.innerWidth - padX));
      sy = D.clamp(sy, padTop, Math.max(padTop, window.innerHeight - padBot));
      els.bubblesAnchor.style.left = `${Math.round(sx)}px`;
      els.bubblesAnchor.style.top = `${Math.round(sy)}px`;
    }

    function renderDinoBubbles(state, env) {
      ensureDom();
      const target = state.bubbleTarget;
      if (!target) {
        els.dinoBubbles.classList.remove("open");
        els.bubblesAnchor.innerHTML = "";
        return;
      }
      const mod = getActorsMod();
      const member = state.team.find((m) => m.uid === target.uid);
      const dep = state.deployedDinos.find((d) => d.uid === target.uid);
      if (!mod || !member || !dep) {
        els.dinoBubbles.classList.remove("open");
        els.bubblesAnchor.innerHTML = "";
        return;
      }
      const sp = mod.DINO_BY_ID[member.speciesId];
      const baseType = mod.TYPES[sp.type];
      // 3 bulles de modes + 4e bulle "?" bien espacées en arc au-dessus du dino (aucune superposition)
      const anglesDeg = [-156, -112, -68, -24];
      const radX = 122;
      const radY = 96;
      const baseOffY = -12;
      els.bubblesAnchor.innerHTML = "";

      for (let idx = 0; idx < 3; idx++) {
        const mv = sp.moves[idx];
        if (!mv) continue;
        const mt = mod.TYPES[mv.type] || baseType;
        const active = member.selectedMoveIdx === idx;
        const ang = (anglesDeg[idx] * Math.PI) / 180;
        const bx = Math.round(Math.cos(ang) * radX);
        const by = Math.round(Math.sin(ang) * radY + baseOffY);
        const shortName = mv.name.length > 11 ? `${mv.name.slice(0, 10)}…` : mv.name;

        const btn = document.createElement("button");
        btn.className = `dp-mode-bubble${active ? " active" : ""}`;
        btn.style.left = `${bx}px`;
        btn.style.top = `${by}px`;
        btn.style.borderColor = mv.color || mt.color;
        btn.style.animationDelay = `${idx * 28}ms`;
        btn.title = `${idx + 1}. ${mv.name} — ${mv.desc}`;
        btn.innerHTML = `
          <span class="dp-bubble-num">${idx + 1}</span>
          <span class="dp-bubble-icon">${mt.icon}</span>
          <span class="dp-bubble-label">${shortName}</span>
        `;
        btn.onclick = (ev) => {
          ev.stopPropagation();
          actions.selectMove(member.uid, idx);
        };
        els.bubblesAnchor.appendChild(btn);
      }

      // 4e bulle : "?" ouvrant le menu détaillé des modes
      const hAng = (anglesDeg[3] * Math.PI) / 180;
      const hx = Math.round(Math.cos(hAng) * radX);
      const hy = Math.round(Math.sin(hAng) * radY + baseOffY);
      const helpBtn = document.createElement("button");
      helpBtn.className = "dp-mode-bubble dp-bubble-help";
      helpBtn.style.left = `${hx}px`;
      helpBtn.style.top = `${hy}px`;
      helpBtn.style.animationDelay = "90ms";
      helpBtn.title = "Détails des modes et options du dino";
      helpBtn.innerHTML = `
        <span>?</span>
        <span class="dp-bubble-label">Détails</span>
      `;
      helpBtn.onclick = (ev) => {
        ev.stopPropagation();
        actions.openPauseFor({ kind: "ally", uid: member.uid });
      };
      els.bubblesAnchor.appendChild(helpBtn);

      positionDinoBubbles(state, env);
      els.dinoBubbles.classList.add("open");
    }

    function sync(state, env) {
      ensureDom();
      const mod = getActorsMod();
      const now = performance.now();
      const timeSec = (env && env.timeSec) || now / 1000;

      // Transition fondu retour vaisseau
      if (state.defeatTransition) {
        els.defeatOverlay.style.display = "flex";
        els.defeatOverlay.style.opacity = state.defeatTransition.alpha.toFixed(3);
        els.defeatTitle.textContent = state.defeatTransition.title;
        els.defeatSub.textContent = state.defeatTransition.subtitle;
      } else if (els.defeatOverlay.style.display !== "none") {
        els.defeatOverlay.style.display = "none";
        els.defeatOverlay.style.opacity = "0";
      }

      // Visibilité modales & bulles
      els.starterBackdrop.classList.toggle("open", Boolean(state.starterOpen));
      if (!state.pauseTarget) els.pauseBackdrop.classList.remove("open");
      if (!state.dinodexOpen) els.dexBackdrop.classList.remove("open");
      if (state.bubbleTarget) {
        positionDinoBubbles(state, env);
      } else {
        els.dinoBubbles.classList.remove("open");
      }

      // Bannière recrutement post-KO
      if (state.recruitPrompt && mod) {
        const sp = mod.DINO_BY_ID[state.recruitPrompt.speciesId];
        els.recruitText.innerHTML = `<strong>${sp.icon} ${sp.name}</strong> (N.${state.recruitPrompt.level}) veut vous suivre !`;
        els.recruitBanner.classList.add("open");
      } else {
        els.recruitBanner.classList.remove("open");
      }

      // Throttle léger du HUD (toutes les 120ms ou si clé d'état change)
      const activeBoss = state.wildDinos.find((w) => w.isBoss && !w.defeated);
      const syncKey = `${state.started}|${state.capturedIds.size}|${state.team.length}|${state.combat ? state.combat.wildUid : 0}|${activeBoss ? activeBoss.uid : 0}|${state.deployedDinos.map((d) => `${d.uid}:${Math.round(d.hp)}`).join(",")}`;
      if (syncKey === lastSyncKey && now - lastHudTick < 220) return;
      lastSyncKey = syncKey;
      lastHudTick = now;

      const alien = (env && env.alien) || { x: 0, y: 0 };
      const zone = D.map.getZoneAt(alien.x, alien.y, state.seed);
      els.zonePill.textContent = `${zone.icon} ${zone.name}`;

      if (state.combat && state.combat.active && mod) {
        const wild = state.wildDinos.find((w) => w.uid === state.combat.wildUid);
        const wsp = wild ? mod.DINO_BY_ID[wild.speciesId] : null;
        els.combatPill.style.display = "inline-flex";
        els.combatPill.className = (wild && wild.isBoss) ? "dp-pill dp-pill-boss" : "dp-pill dp-pill-combat";
        els.combatPill.textContent = wsp
          ? `${wild.isBoss ? "👑 BOSS" : "⚔️"} ${wsp.icon} ${wsp.name} N.${wild.level} (${wild.hp}/${wild.maxHp} PV)`
          : "⚔️ Combat";
        if (els.bossPill) els.bossPill.style.display = "none";
      } else {
        els.combatPill.style.display = "none";
        if (els.bossPill) {
          if (state.started && activeBoss && mod) {
            const bsp = mod.DINO_BY_ID[activeBoss.speciesId];
            const distM = Math.round(Math.hypot(activeBoss.x - alien.x, activeBoss.y - alien.y) / 18);
            els.bossPill.style.display = "inline-flex";
            els.bossPill.textContent = `👑 Boss : ${bsp ? `${bsp.icon} ${bsp.name}` : "Colosse"} • ${distM} m`;
          } else {
            els.bossPill.style.display = "none";
          }
        }
      }

      if (state.starterOpen && els.starterGrid.children.length === 0) {
        renderStarterModal(state, timeSec);
      }
    }

    function setFallbackSavantPromptVisible(visible) {
      ensureDom();
      if (els.savantTalkBtn) {
        els.savantTalkBtn.classList.toggle("open", Boolean(visible));
      }
    }

    function destroy() {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      els = {};
    }

    return {
      ensureDom,
      renderStarterModal,
      renderPauseModal,
      renderDinoBubbles,
      renderDinodex,
      setFallbackSavantPromptVisible,
      sync,
      destroy,
    };
  }

  D.ui = { createUI };
})();
