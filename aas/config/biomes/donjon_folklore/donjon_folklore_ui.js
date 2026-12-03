// Interface de « La mine » : HUD épuré (ressources mine + bouton 3 Choix), menu Construire (ouvert via bulle alien) & Fiche d'inspection
// Les outils (bascule Creuser/Observer + Fabriquer) sont des bulles cliquables au-dessus de l'alien via le service alien_bubbles.
// (config/biomes/donjon_folklore/donjon_folklore_ui.js)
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
      /* ===== BARRE SUPÉRIEURE : RESSOURCES MINE ===== */
      #df-hud-top {
        position: fixed;
        top: max(10px, env(safe-area-inset-top, 10px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        max-width: calc(100vw - 2 * var(--settings-safe-left, 68px));
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: none;
      }
      #df-hud-top.open { display: flex; }

      .df-res-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 10px;
        border-radius: 22px;
        background: rgba(16, 20, 30, 0.92);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(245, 158, 11, 0.55);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48);
        pointer-events: auto;
        max-width: 100%;
      }

      .df-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        background: rgba(28, 34, 50, 0.94);
        border: 1px solid rgba(148, 163, 184, 0.28);
        font-size: 14.5px;
        font-weight: 800;
        white-space: nowrap;
        flex: 0 0 auto;
        line-height: 1.25;
      }
      .df-pill.gold {
        border-color: rgba(251, 191, 36, 0.78);
        background: rgba(92, 54, 12, 0.7);
        color: #fde68a;
      }
      .df-pill.full {
        border-color: rgba(251, 113, 133, 0.78);
        color: #fecdd3;
      }

      /* ===== NOTIFICATION CLIQUABLE : OUVRIR LE MENU 3 CHOIX ===== */
      .df-res-bar-wrap {
        max-width: 100%;
        display: flex;
        justify-content: center;
      }
      .df-card-notif-wrap {
        display: flex;
        justify-content: center;
        max-width: 100%;
        pointer-events: none;
      }
      .df-card-notif {
        appearance: none;
        font-family: inherit;
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        min-height: 58px;
        padding: 12px 26px 12px 18px;
        border-radius: 999px;
        border: 2.5px solid #f59e0b;
        background: linear-gradient(135deg, rgba(30, 38, 62, 0.96), rgba(18, 22, 36, 0.96));
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #fef3c7;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.56), 0 0 0 0 rgba(245, 158, 11, 0.55);
        animation: dfCardNotifIn 0.24s ease-out, dfCardNotifPulse 2.4s ease-in-out infinite;
        transition: transform 0.12s ease, border-color 0.15s ease, background 0.15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-card-notif:hover {
        transform: translateY(-1px) scale(1.03);
        border-color: #fde68a;
        background: linear-gradient(135deg, rgba(46, 56, 88, 0.98), rgba(24, 30, 48, 0.98));
      }
      .df-card-notif:active {
        transform: scale(0.96);
      }
      .df-card-notif-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 34px;
        height: 34px;
        padding: 0 9px;
        border-radius: 999px;
        background: #ef4444;
        color: #fff;
        font-size: 17px;
        font-weight: 900;
        flex: 0 0 auto;
        box-shadow: 0 2px 8px rgba(239, 68, 68, 0.45);
      }
      .df-card-notif-cta {
        padding: 6px 18px;
        border-radius: 999px;
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #111827;
        font-size: 18px;
        font-weight: 900;
        letter-spacing: 0.01em;
        white-space: nowrap;
        flex: 0 0 auto;
      }
      @keyframes dfCardNotifIn {
        from { opacity: 0; transform: translateY(-8px) scale(0.95); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes dfCardNotifPulse {
        0%, 100% { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.56), 0 0 0 0 rgba(245, 158, 11, 0.45); }
        50% { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.56), 0 0 0 8px rgba(245, 158, 11, 0); }
      }

      /* ===== GRAND MENU CONSTRUIRE / FABRIQUER ===== */
      #df-build-overlay {
        position: fixed;
        inset: 0;
        z-index: 950;
        display: none;
        align-items: center;
        justify-content: center;
        padding: max(14px, env(safe-area-inset-top, 14px)) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(8, 11, 20, 0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
      }
      #df-build-overlay.open { display: flex; }

      .df-build-shell {
        width: min(880px, 100%);
        max-height: 90dvh;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px 18px 18px;
        border-radius: 22px;
        background: linear-gradient(165deg, #1a2033 0%, #101522 100%);
        border: 2.5px solid rgba(245, 158, 11, 0.78);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
        overflow: hidden;
      }
      .df-build-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-shrink: 0;
      }
      .df-build-title {
        font-size: 20px;
        font-weight: 900;
        color: #fef3c7;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .df-build-sub {
        font-size: 13px;
        color: #94a3b8;
        margin-top: 2px;
      }
      .df-build-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(238px, 1fr));
        gap: 10px;
        overflow-y: auto;
        padding-right: 4px;
        -webkit-overflow-scrolling: touch;
      }
      .df-build-card {
        appearance: none;
        font-family: inherit;
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 12px 14px;
        border-radius: 15px;
        border: 2px solid rgba(148, 163, 184, 0.28);
        background: rgba(22, 29, 46, 0.96);
        color: #f1f5f9;
        cursor: pointer;
        transition: transform 0.1s ease, border-color 0.14s ease, background 0.14s ease, box-shadow 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-build-card:hover {
        transform: translateY(-2px);
        border-color: var(--room-col, #fbbf24);
        background: rgba(34, 44, 70, 0.98);
      }
      .df-build-card:active { transform: scale(0.98); }
      .df-build-card.active {
        border-color: #fbbf24;
        background: rgba(120, 53, 15, 0.42);
        box-shadow: 0 0 16px rgba(251, 191, 36, 0.28);
      }
      .df-build-card.unaffordable { opacity: 0.72; }
      .df-build-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .df-build-card-name {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 15.5px;
        font-weight: 900;
        color: #fff;
      }
      .df-build-card-ico {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.08);
        border: 1.5px solid var(--room-col, rgba(245, 158, 11, 0.55));
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 19px;
        flex-shrink: 0;
      }
      .df-build-card-count {
        font-size: 12px;
        font-weight: 900;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.2);
        color: #bae6fd;
        flex-shrink: 0;
      }
      .df-build-card-desc {
        font-size: 12.8px;
        line-height: 1.38;
        color: #cbd5e1;
        flex: 1;
      }
      .df-build-card-costs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 2px;
      }
      .df-cost-tag {
        font-size: 12.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 8px;
        background: rgba(251, 191, 36, 0.16);
        border: 1px solid rgba(251, 191, 36, 0.4);
        color: #fde68a;
      }
      .df-cost-tag.missing {
        background: rgba(244, 63, 94, 0.16);
        border-color: rgba(251, 113, 133, 0.55);
        color: #fda4af;
      }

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
        border: 1.5px solid rgba(245, 158, 11, 0.55);
        background: rgba(30, 38, 56, 0.94);
        color: #fef3c7;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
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
      .df-badge {
        font-size: 13px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 8px;
        background: rgba(56, 189, 248, 0.18);
        color: #bae6fd;
      }
      .df-badge.ok { background: rgba(74, 222, 128, 0.2); color: #86efac; }
      .df-badge.gold { background: rgba(251, 191, 36, 0.24); color: #fde68a; }
      .df-card-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }

      /* ===== FICHE D'INSPECTION ===== */
      #df-inspect-card {
        position: fixed;
        bottom: max(16px, env(safe-area-inset-bottom, 16px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 44;
        display: none;
        width: min(440px, calc(100vw - 24px));
        padding: 12px 14px;
        border-radius: 16px;
        background: rgba(16, 20, 30, 0.97);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(245, 158, 11, 0.75);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.68);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc;
        pointer-events: auto;
      }
      #df-inspect-card.open { display: block; }

      @media (max-width: 767px) {
        #df-hud-top {
          top: max(6px, env(safe-area-inset-top, 6px));
          left: var(--settings-safe-left, max(68px, calc(env(safe-area-inset-left, 12px) + 56px)));
          right: max(8px, env(safe-area-inset-right, 8px));
          transform: none;
          max-width: none;
        }
        .df-res-bar-wrap { width: 100%; }
        .df-res-bar {
          width: 100%;
          padding: 5px;
          gap: 4px;
          border-radius: 16px;
        }
        .df-pill {
          flex: 1 1 auto;
          font-size: 13.5px;
          padding: 5px 8px;
          min-height: 30px;
        }
        .df-card-notif { min-height: 52px; padding: 10px 20px 10px 14px; gap: 12px; }
        .df-card-notif-count { min-width: 30px; height: 30px; font-size: 15px; }
        .df-card-notif-cta { padding: 5px 15px; font-size: 16px; }
        .df-build-shell { padding: 14px; }
        .df-build-title { font-size: 17.5px; }
        .df-build-grid { grid-template-columns: 1fr; gap: 8px; }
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
    const goldCost = DF.grid.getRoomEffectiveGoldCost ? DF.grid.getRoomEffectiveGoldCost(state, room) : (room.costGold || 0);
    if ((state.gold || 0) < goldCost) return false;
    const st = state.stock || {};
    for (const [eid, qty] of Object.entries(room.costItems || {})) {
      if ((st[eid] || 0) < qty) return false;
    }
    return true;
  }

  function buildRoomCostTagsHtml(state, room) {
    const goldCost = DF.grid.getRoomEffectiveGoldCost ? DF.grid.getRoomEffectiveGoldCost(state, room) : (room.costGold || 0);
    const hasGold = (state.gold || 0) >= goldCost;
    const tags = [`<span class="df-cost-tag ${hasGold ? "" : "missing"}">${goldCost} 🪙</span>`];
    const st = state.stock || {};
    for (const [eid, qty] of Object.entries(room.costItems || {})) {
      const el = DF.data ? DF.data.getElementById(eid) : null;
      const have = st[eid] || 0;
      const ok = have >= qty;
      const label = el ? `${qty} ${el.icon} ${el.name}` : `${qty}`;
      tags.push(`<span class="df-cost-tag ${ok ? "" : "missing"}">${escapeHtml(label)}</span>`);
    }
    return tags.join("");
  }

  function createUI(actions) {
    injectStyles();
    let hudTopEl = null;
    let resBarWrapEl = null;
    let cardNotifWrapEl = null;
    let buildOverlayEl = null;
    let inspectEl = null;
    let lastHudSnap = "";
    let lastNotifSnap = "";
    let resBarScrollLeft = 0;

    function ensureDom() {
      if (typeof document === "undefined") return;
      if (!hudTopEl) {
        hudTopEl = document.createElement("div");
        hudTopEl.id = "df-hud-top";
        stopCanvasLeak(hudTopEl);
        resBarWrapEl = document.createElement("div");
        resBarWrapEl.className = "df-res-bar-wrap";
        cardNotifWrapEl = document.createElement("div");
        cardNotifWrapEl.className = "df-card-notif-wrap";
        hudTopEl.appendChild(resBarWrapEl);
        hudTopEl.appendChild(cardNotifWrapEl);
        document.body.appendChild(hudTopEl);
      }
      if (!buildOverlayEl) {
        buildOverlayEl = document.createElement("div");
        buildOverlayEl.id = "df-build-overlay";
        stopCanvasLeak(buildOverlayEl);
        buildOverlayEl.addEventListener("click", (e) => {
          if (e.target === buildOverlayEl && actions && typeof actions.closeBuildMenu === "function") {
            actions.closeBuildMenu();
          }
        });
        document.body.appendChild(buildOverlayEl);
      }
      if (!inspectEl) {
        inspectEl = document.createElement("div");
        inspectEl.id = "df-inspect-card";
        stopCanvasLeak(inspectEl);
        document.body.appendChild(inspectEl);
      }
    }

    function syncCardNotif(state) {
      if (!cardNotifWrapEl) return;
      const count = Math.max(0, Number(state.pendingCardCount || 0));
      if (count > 0 && !state.pendingCard && DF.cards && typeof DF.cards.prepareNextCard === "function") {
        state.pendingCard = DF.cards.prepareNextCard(state);
      }
      const visible = !state.cardOpen && !state.buildMenuOpen && count > 0;
      const notifSnap = visible ? String(count) : "hidden";
      if (notifSnap === lastNotifSnap) return;
      lastNotifSnap = notifSnap;

      if (!visible) {
        cardNotifWrapEl.innerHTML = "";
        return;
      }

      cardNotifWrapEl.innerHTML = `
        <button type="button" class="df-card-notif" id="df-open-card-notif" aria-label="Ouvrir le menu 3 Choix (${count} notification${count > 1 ? "s" : ""})">
          <span class="df-card-notif-count" aria-hidden="true">${count}</span>
          <span class="df-card-notif-cta">Ouvrir</span>
        </button>
      `;
      const btn = cardNotifWrapEl.querySelector("#df-open-card-notif");
      if (btn) {
        btn.addEventListener("click", () => {
          if (actions && typeof actions.openPendingCard === "function") {
            actions.openPendingCard();
          }
        });
      }
    }

    function renderBuildMenu(state) {
      ensureDom();
      if (!buildOverlayEl) return;
      const open = Boolean(state.buildMenuOpen) && !state.cardOpen;
      buildOverlayEl.classList.toggle("open", open);
      if (!open) {
        buildOverlayEl.innerHTML = "";
        return;
      }

      const rooms = DF.data ? DF.data.ROOMS : [];
      const cardsHtml = rooms.map((r) => {
        const affordable = canAffordRoom(state, r);
        const built = (state.roomCounts && state.roomCounts[r.id]) || 0;
        const isSelected = state.toolMode === "room" && state.selectedRoomId === r.id;
        return `
          <button type="button" class="df-build-card ${isSelected ? "active" : ""} ${affordable ? "" : "unaffordable"}" style="--room-col:${escapeHtml(r.color || "#fbbf24")}" data-df-build-room="${escapeHtml(r.id)}">
            <div class="df-build-card-top">
              <div class="df-build-card-name">
                <span class="df-build-card-ico" aria-hidden="true">${escapeHtml(r.icon)}</span>
                <span>${escapeHtml(r.name)}</span>
              </div>
              ${built > 0 ? `<span class="df-build-card-count">×${built}</span>` : ""}
            </div>
            <div class="df-build-card-desc">${escapeHtml(r.description)}</div>
            <div class="df-build-card-costs">${buildRoomCostTagsHtml(state, r)}</div>
          </button>
        `;
      }).join("");

      buildOverlayEl.innerHTML = `
        <div class="df-build-shell" role="dialog" aria-modal="true" aria-label="Construire un module d'abri">
          <div class="df-build-head">
            <div>
              <div class="df-build-title">🏗️ Construire l'Abri</div>
              <div class="df-build-sub">Choisissez un module d'abri puis cliquez sur une galerie creusée pour le bâtir (📦 ${Math.floor(state.gold)})</div>
            </div>
            <button type="button" class="df-btn secondary icon-close" id="df-build-close" aria-label="Fermer">✕</button>
          </div>
          <div class="df-build-grid">${cardsHtml}</div>
        </div>
      `;

      const closeBtn = buildOverlayEl.querySelector("#df-build-close");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          if (actions && typeof actions.closeBuildMenu === "function") {
            actions.closeBuildMenu();
          }
        });
      }
      buildOverlayEl.querySelectorAll("[data-df-build-room]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rid = btn.getAttribute("data-df-build-room");
          if (actions && typeof actions.selectRoom === "function") {
            actions.selectRoom(rid);
          }
        });
      });
    }

    function syncHud(state) {
      ensureDom();
      if (!hudTopEl || !resBarWrapEl) return;
      const hidden = Boolean(state.cardOpen || state.buildMenuOpen);
      hudTopEl.classList.toggle("open", !hidden);
      syncCardNotif(state);
      if (hidden) return;

      const cap = DF.grid.getPopCapacity(state);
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
      ].join("|");
      if (snap === lastHudSnap) return;
      lastHudSnap = snap;

      const prevRes = resBarWrapEl.querySelector(".df-res-bar");
      if (prevRes) resBarScrollLeft = prevRes.scrollLeft;

      const popFull = state.creatures.length >= cap;

      resBarWrapEl.innerHTML = `
        <div class="df-res-bar">
          <span class="df-pill gold" title="Ressources de l'Abri">📦 ${Math.floor(state.gold)}</span>
          <span class="df-pill ${popFull ? "full" : ""}" title="Occupants de l'Abri / Capacité">🤖 ${state.creatures.length}/${cap}</span>
          <span class="df-pill" title="Pierre Brute">🪨 ${st.df_pierre || 0}</span>
          <span class="df-pill" title="Bois Racinaire">🪵 ${st.df_racine || 0}</span>
          <span class="df-pill" title="Minerai de Fer">⛓️ ${st.df_minerai_fer || 0}</span>
          <span class="df-pill" title="Spores & Champignons">🍄 ${st.df_champignon || 0}</span>
          <span class="df-pill" title="Éclats d'Éther">💎 ${st.df_eclat_mana || 0}</span>
        </div>
      `;

      const newRes = resBarWrapEl.querySelector(".df-res-bar");
      if (newRes && resBarScrollLeft > 0) newRes.scrollLeft = resBarScrollLeft;
    }

    function renderInspect(state) {
      ensureDom();
      if (!inspectEl) return;
      const target = state.inspectedTarget;
      if (!target || state.cardOpen || state.buildMenuOpen) {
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
        const title = spec ? `${spec.flag || spec.icon} ${spec.name}` : `${cr.icon || "🤖"} ${cr.name}`;
        const sub = spec ? `${spec.origin || "Secteur Minier"} — ${spec.roleLabel}` : `${cr.origin || "Acteur du jeu"} — ${cr.roleLabel}`;
        const desc = spec ? spec.description : "Acteur de la planète venu épauler les robots mineurs dans La mine.";
        inspectEl.classList.add("open");
        inspectEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:18px;">${escapeHtml(title)} • Niv.${cr.level}</div>
              <div style="font-size:14px;color:#fcd34d;margin-top:3px;">${escapeHtml(sub)}</div>
            </div>
            <button type="button" class="df-btn secondary icon-close" id="df-insp-close" aria-label="Fermer">✕</button>
          </div>
          <div style="font-size:14px;color:#dce6f4;margin-top:8px;line-height:1.45;">${escapeHtml(desc)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <span class="df-badge">⚙️ ${escapeHtml(cr.statusLabel)}</span>
            <span class="df-badge ok">🍖 ${Math.round(cr.hunger)}%</span>
            <span class="df-badge gold">🔋 ${Math.round(cr.energy)}%</span>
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
          <div style="font-size:14px;color:#dce6f4;margin-top:8px;line-height:1.45;">${escapeHtml(roomDef.description)}</div>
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
      if (buildOverlayEl && buildOverlayEl.parentNode) buildOverlayEl.parentNode.removeChild(buildOverlayEl);
      if (inspectEl && inspectEl.parentNode) inspectEl.parentNode.removeChild(inspectEl);
      hudTopEl = resBarWrapEl = cardNotifWrapEl = buildOverlayEl = inspectEl = null;
      lastHudSnap = "";
      lastNotifSnap = "";
    }

    return {
      ensureDom,
      syncHud,
      renderBuildMenu,
      renderInspect,
      destroy,
    };
  }

  DF.ui = {
    createUI,
  };
})();
