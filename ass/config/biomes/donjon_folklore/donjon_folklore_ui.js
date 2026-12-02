// Interface de « La mine » : HUD épuré (4 variables du royaume + ressources mine), dock 3 boutons (Creuser / Pièce / Bouger) & Fiche d'inspection
// Sans boutons Gestion ni Plan de donjon (remplacés par le menu classique sur l'alien et les cartes 3 Choix régulières)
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
      /* ===== BARRE SUPÉRIEURE : 4 VARIABLES DU ROYAUME + RESSOURCES MINE ===== */
      #df-hud-top {
        position: fixed;
        top: max(10px, env(safe-area-inset-top, 10px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 6px;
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
        background: rgba(16, 20, 30, 0.92);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(245, 158, 11, 0.55);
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
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(28, 34, 50, 0.94);
        border: 1px solid rgba(148, 163, 184, 0.28);
        font-size: 13.5px;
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
      .df-pill.kg {
        gap: 6px;
        padding: 4px 9px;
        background: rgba(20, 26, 42, 0.95);
        border-color: rgba(56, 189, 248, 0.35);
      }
      .df-pill.kg.danger {
        border-color: #f87171;
        color: #fecaca;
      }
      .df-kg-mini-bar {
        width: 28px;
        height: 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.14);
        overflow: hidden;
      }
      .df-kg-mini-fill {
        height: 100%;
        border-radius: 999px;
      }
      .df-res-sep {
        width: 1px;
        height: 18px;
        background: rgba(245, 158, 11, 0.35);
        flex: 0 0 auto;
        margin: 0 1px;
      }

      /* ===== DOCK INFÉRIEUR TACTILE (3 OUTILS UNIQUEMENT) ===== */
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
        gap: 8px;
        padding: 6px 10px;
        border-radius: 16px;
        background: rgba(16, 20, 30, 0.94);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(245, 158, 11, 0.58);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.58);
        pointer-events: auto;
        max-width: 100%;
      }

      .df-dock-btn {
        appearance: none;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 44px;
        padding: 8px 16px;
        border-radius: 12px;
        border: 1.5px solid rgba(148, 163, 184, 0.38);
        background: rgba(30, 38, 56, 0.94);
        color: #f1f5f9;
        font-size: 14.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.08s ease, background 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .df-dock-btn:hover { background: rgba(46, 58, 84, 0.98); }
      .df-dock-btn:active { transform: scale(0.95); }
      .df-dock-btn.active {
        border-color: #fbbf24;
        background: linear-gradient(135deg, #d97706, #92400e);
        color: #fffbeb;
        box-shadow: 0 0 14px rgba(251, 191, 36, 0.35);
      }
      .df-dock-ico { font-size: 17px; line-height: 1; }
      .df-dock-lbl { line-height: 1.1; }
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
        background: rgba(16, 20, 30, 0.95);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid rgba(56, 189, 248, 0.55);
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
        background: rgba(24, 31, 48, 0.95);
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
      .df-room-chip.unaffordable { opacity: 0.68; }
      .df-room-chip-sub {
        font-size: 12.5px;
        font-weight: 700;
        color: #fde68a;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .df-room-chip.unaffordable .df-room-chip-sub { color: #fda4af; }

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
        bottom: calc(max(12px, env(safe-area-inset-bottom, 12px)) + 70px);
        left: 50%;
        transform: translateX(-50%);
        z-index: 44;
        display: none;
        width: min(440px, calc(100vw - 20px));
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
      #df-inspect-card.room-open {
        bottom: calc(max(12px, env(safe-area-inset-bottom, 12px)) + 132px);
      }

      @media (max-width: 767px) {
        #df-hud-top {
          left: max(64px, calc(env(safe-area-inset-left, 0px) + 64px));
          right: max(10px, env(safe-area-inset-right, 10px));
          transform: none;
          max-width: none;
        }
        .df-res-bar { padding: 4px 7px; gap: 4px; }
        .df-pill { font-size: 11.5px; padding: 3px 7px; }
        .df-kg-mini-bar { width: 18px; }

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
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 6px;
          padding: 5px;
          border-radius: 16px;
          width: 100%;
        }
        .df-mobile-only { display: inline-flex; }
        .df-desktop-only { display: none; }
        .df-dock-btn {
          flex-direction: column;
          gap: 2px;
          min-height: 48px;
          padding: 5px 2px;
          border-radius: 12px;
          font-size: 11px;
        }
        .df-dock-ico { font-size: 19px; }
        .df-room-strip { max-width: 100%; padding: 5px 6px; }
        #df-inspect-card {
          bottom: calc(max(10px, env(safe-area-inset-bottom, 10px)) + 68px);
        }
        #df-inspect-card.room-open {
          bottom: calc(max(10px, env(safe-area-inset-bottom, 10px)) + 132px);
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
    const goldCost = DF.grid.getRoomEffectiveGoldCost ? DF.grid.getRoomEffectiveGoldCost(state, room) : (room.costGold || 0);
    if ((state.gold || 0) < goldCost) return false;
    const st = state.stock || {};
    for (const [eid, qty] of Object.entries(room.costItems || {})) {
      if ((st[eid] || 0) < qty) return false;
    }
    return true;
  }

  function formatRoomCostShort(state, room) {
    const goldCost = DF.grid.getRoomEffectiveGoldCost ? DF.grid.getRoomEffectiveGoldCost(state, room) : (room.costGold || 0);
    const parts = [`${goldCost}🪙`];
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
    let inspectEl = null;
    let lastHudSnap = "";
    let roomStripScrollLeft = 0;
    let resBarScrollLeft = 0;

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
      const hidden = Boolean(state.cardOpen);
      hudTopEl.classList.toggle("open", !hidden);
      hudBottomEl.classList.toggle("open", !hidden);
      if (inspectEl) {
        inspectEl.classList.toggle("room-open", state.toolMode === "room");
      }
      if (hidden) return;

      const cap = DF.grid.getPopCapacity(state);
      const selRoom = DF.data ? DF.data.getRoomById(state.selectedRoomId) : null;
      const st = state.stock || {};
      const kg = state.kingdom || { peuple: 50, tresor: 50, armee: 50, savoir: 50 };
      const snap = [
        Math.floor(state.gold),
        st.df_pierre || 0,
        st.df_racine || 0,
        st.df_minerai_fer || 0,
        st.df_champignon || 0,
        st.df_eclat_mana || 0,
        state.creatures.length,
        cap,
        Math.round(kg.peuple),
        Math.round(kg.tresor),
        Math.round(kg.armee),
        Math.round(kg.savoir),
        state.toolMode,
        state.selectedRoomId,
      ].join("|");
      if (snap === lastHudSnap) return;
      lastHudSnap = snap;

      const prevRes = hudTopEl.querySelector(".df-res-bar");
      if (prevRes) resBarScrollLeft = prevRes.scrollLeft;
      const prevStrip = hudBottomEl.querySelector(".df-room-strip");
      if (prevStrip) roomStripScrollLeft = prevStrip.scrollLeft;

      const popFull = state.creatures.length >= cap;
      const kgMeta = [
        { id: "peuple", icon: "👥", label: "Peuple", col: "#4ade80" },
        { id: "tresor", icon: "💰", label: "Trésor", col: "#fbbf24" },
        { id: "armee", icon: "🛡️", label: "Armée", col: "#f87171" },
        { id: "savoir", icon: "🔮", label: "Savoir", col: "#a78bfa" },
      ];
      const kgPills = kgMeta.map((m) => {
        const val = Math.max(0, Math.min(100, Math.round(Number(kg[m.id] !== undefined ? kg[m.id] : 50))));
        const danger = val <= 18 || val >= 82;
        return `
          <span class="df-pill kg ${danger ? "danger" : ""}" title="${m.label} (${val}/100) — Variable générale du royaume liée à La mine">
            <span>${m.icon}</span>
            <span class="df-kg-mini-bar"><span class="df-kg-mini-fill" style="width:${val}%;background:${m.col};display:block;"></span></span>
            <span>${val}</span>
          </span>
        `;
      }).join("");

      hudTopEl.innerHTML = `
        <div class="df-res-bar">
          ${kgPills}
          <span class="df-res-sep" aria-hidden="true"></span>
          <span class="df-pill gold" title="Or de La mine">🪙 ${Math.floor(state.gold)}</span>
          <span class="df-pill ${popFull ? "full" : ""}" title="Mineurs / Capacité">🤖 ${state.creatures.length}/${cap}</span>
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
            <span class="df-room-chip-sub">${escapeHtml(formatRoomCostShort(state, r))}</span>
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
        </div>
      `;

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
    }

    function renderInspect(state) {
      ensureDom();
      if (!inspectEl) return;
      inspectEl.classList.toggle("room-open", state.toolMode === "room");
      const target = state.inspectedTarget;
      if (!target || state.cardOpen) {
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
      if (hudBottomEl && hudBottomEl.parentNode) hudBottomEl.parentNode.removeChild(hudBottomEl);
      if (inspectEl && inspectEl.parentNode) inspectEl.parentNode.removeChild(inspectEl);
      hudTopEl = hudBottomEl = inspectEl = null;
    }

    return {
      ensureDom,
      syncHud,
      renderInspect,
      destroy,
    };
  }

  DF.ui = { createUI };
})();
