/*
 * SSSA V7 Demo — Minimal Floating HUD, Station Dock, Lore Toast & Appartements Craft UI
 */
(function (global) {
  "use strict";

  const G = () => global.SSSA_V7_GLYPHS;
  const D = () => global.SSSA_V7_DATA;
  const E = () => global.SSSA_V7_ENGINE;
  const R = () => global.SSSA_V7_RENDERER;
  const A = () => global.SSSA_V7_AUDIO;
  const CA = () => global.SSSA_V7_CARD_ART;

  const INTRO_KEY = "sssa_v7_intro_seen_v1";
  const ASSET_BASE = (typeof location !== "undefined" && location.pathname && location.pathname.indexOf("/archive/") !== -1) ? "../" : "";
  const INTRO_COUNT = 6;
  const INTRO_LABELS = ["1 · Portail", "2 · Tour & IPH", "3 · 8 Quartiers", "4 · Radar", "5 · Réserves", "6 · Legacy & Icônes"];
  const MENU_HELP = {
    idle:     "<strong>Comment jouer :</strong> <strong>1)</strong> Touchez un quartier hexagone (et validez <strong>Activer</strong>, coût <strong>−1 IPH</strong>) pour récolter ses ressources en cascade · <strong>2)</strong> Choisissez <strong>1 évolution</strong> (carte verte) ou terminez · <strong>3)</strong> Validez des <strong>Développements</strong> dans <strong>Station</strong> et décodez vos <strong>Indices</strong> dans <strong>Appartements</strong>.",
    district: "<strong>Activer un quartier :</strong> dépense <strong>1 IPH</strong>, remplit 1 des 6 alvéoles hexagones du quartier, déclenche toutes ses cartes en cascade puis vous offre <strong>1 évolution</strong> au choix (optionnelle).",
    evolve:   "<strong>Évolution (×1) :</strong> choisissez une carte verte ci-dessous pour la faire passer au palier supérieur (ou double-touchez l'hexagone). Les sceaux <strong>■xxx</strong> révèlent du Lore ; <strong>◇</strong> demande un lien de synergie actif. Touchez <strong>✓ Terminer</strong> pour garder vos ressources.",
    sonar:    "<strong>Radar 19 poches :</strong> touchez n'importe quelle alvéole hexagone <strong>cyan clignotante</strong> pour sonder ressources et secrets <strong>■xxx</strong>. Les poches se débloquent anneau par anneau.",
    lore:     "<strong>Assistant Digital :</strong> combinez <strong>2 Indices ◈</strong> (table des études) pour trouver de nouveaux secrets, ou <strong>additionnez 2 Progrès ✦</strong> pour avancer vers <strong>■131</strong>. Tout est conservé entre les plongées.",
    iph:      "<strong>Inverseurs de Phase (IPH) :</strong> chaque activation de quartier coûte <strong>1 IPH</strong>. Vous gagnez <strong>+1 IPH</strong> par Développement validé ou en convertissant des ressources.",
    conv:     "<strong>Conversion :</strong> échange des ressources disponibles contre <strong>+1 IPH</strong> (1 tour supplémentaire). Vous pourrez toujours utiliser <strong>↩ Annuler</strong> juste après.",
    res:      "<strong>Ressources :</strong> détail des 10 ressources, de vos réserves actives (<strong>● dispo / ○ vide / ⊗ dépensé</strong>), des jauges et de ce qui est requis pour les développements.",
    save:        "<strong>Paramètres &amp; Campagnes :</strong> réglez la difficulté, l'audio et le plein écran. Le <strong>Téléchargement complet</strong> met tout le jeu et ses 101 visuels en cache pour jouer hors-ligne. Chaque slot (1–3) sauvegarde automatiquement sa propre campagne. Le menu <strong>Versions &amp; Archives</strong> bascule entre <strong>V4 Plein Cadre</strong>, <strong>V3 Archive</strong> et <strong>V2 Archive</strong>.",
    card_detail: "<strong>Fiche Carte Plein Cadre :</strong> admirez l'illustration (<strong>👁</strong>), ouvrez l'arbre complet <strong>N0→N3</strong> (<strong>⑂</strong>), activez le quartier (<strong>−1 IPH</strong>) ou choisissez directement une <strong>évolution</strong> pendant votre tour. Les onglets en bas parcourent les autres cartes du même quartier.",
    tree:     "<strong>Arbre d'évolution :</strong> affiche tous les paliers (<strong>N0 → N3</strong>), leurs visuels, coûts, liens <strong>◇</strong> et sceaux Lore <strong>■xxx</strong>. Appui long ou clic droit sur un hexagone l'ouvre aussi.",
    species:  "<strong>Rituel ■208 :</strong> baptisez votre espèce favorite (persisté entre les plongées) et faites-lui une gratouille autant que vous voulez !",
    minimap:  "<strong>Carte A–P :</strong> en mode <strong>Naviguer</strong>, touchez une case pour centrer la vue. En mode <strong>Tampon</strong>, annotez vos découvertes avec un symbole.",
    station:  "<strong>Station :</strong> consultez vos 12 réserves, jauges &amp; entrepôt, et validez vos <strong>Développements</strong> (+1 IPH, +1★ ou +2★, et débloque 1 réserve iris)."
  };

  let loreTab = "clues"; // clues | progress | journal | challenges
  let selClues = [];
  let selProgs = [];
  let craftMsg = { kind: "", text: "" };
  let toastTimer = 0;
  let introStep = 0;
  let minimapMode = "nav"; // nav | stamp
  let activeStamp = "◈";
  let openCardTreeId = null;
  let openCardDetailId = null;
  let cardDetailArtOnly = false;
  let cardDetailHelpOpen = false;
  let saveMsg = { kind: "", text: "" };
  let deleteArmedSlot = null;
  let pendingConvRes = null;
  let barHelpOpen = false;
  let currentSector = "A";

  function $(id) { return document.getElementById(id); }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function boot() {
    E().init(D());
    E().onChange(renderAll);
    E().onFx(handleFx);

    bindStaticButtons();
    renderLegend();

    R().init($("stage"), {
      onHover: renderCanvasTip,
      onDistrictFocus: setActiveMobileNav,
      onSectorChange: setActiveSectorBtn,
      onCardTree: openCardTreeModal,
      onSelect: () => {
        barHelpOpen = false;
        renderActionBar(E().getSnapshot());
      },
      onCardOpen: (cardId) => openCardDetailModal(cardId),
      onResourceClick: openResDetailModal
    });
    initSectorNav();
    renderAll(E().getSnapshot());
    registerOfflineServiceWorker();

    try {
      if (global.localStorage && global.localStorage.getItem(INTRO_KEY) !== "1") {
        openIntroModal(0);
      }
    } catch (_) {
      openIntroModal(0);
    }
  }

  function initSectorNav() {
    document.querySelectorAll(".sec-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = btn.dataset.sector || "A";
        R().focusSector(s, false);
        setActiveSectorBtn(s);
      });
    });
  }

  function setActiveSectorBtn(sector) {
    currentSector = sector || "A";
    document.querySelectorAll(".sec-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.sector === sector);
    });
    const tag = $("cycle-focus-tag");
    if (tag) {
      if (sector === "A" || sector === "B") {
        tag.textContent = sector;
        tag.classList.remove("hidden");
      } else {
        tag.classList.add("hidden");
      }
    }
  }

  function setActiveMobileNav(target) {
    const tag = $("cycle-focus-tag");
    if (!tag) return;
    if (!target || target === "all") {
      tag.classList.add("hidden");
      return;
    }
    if (target === "sector_A") { tag.textContent = "A"; tag.classList.remove("hidden"); return; }
    if (target === "sector_B") { tag.textContent = "B"; tag.classList.remove("hidden"); return; }
    const dist = D().DISTRICTS.find((d) => d.id === target);
    if (dist) {
      tag.textContent = (dist.short || dist.id).slice(0, 5);
      tag.classList.remove("hidden");
    }
  }

  function openStationDrawer() {
    $("station-dock").classList.add("open");
    const bd = $("station-backdrop");
    if (bd) bd.classList.remove("hidden");
    syncActiveMenuButtons();
  }

  function closeStationDrawer() {
    $("station-dock").classList.remove("open");
    const bd = $("station-backdrop");
    if (bd) bd.classList.add("hidden");
    syncActiveMenuButtons();
  }

  function toggleStationDrawer() {
    if ($("station-dock").classList.contains("open")) closeStationDrawer();
    else openStationDrawer();
  }

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains("pseudo-fullscreen"));
  }

  function updateFullscreenBtn() {
    const btn = $("btn-fullscreen");
    if (!btn) return;
    const active = isFullscreenActive();
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.title = active ? "Quitter le plein écran" : "Plein écran";
    btn.setAttribute("aria-label", btn.title);
    btn.innerHTML = active
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  }

  function notifyViewportChanged() {
    try { window.dispatchEvent(new Event("resize")); } catch {}
  }

  function toggleFullscreen() {
    const docEl = document.documentElement;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (fsEl) {
      try {
        const p = exit.call(document);
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
      return;
    }
    if (document.body.classList.contains("pseudo-fullscreen")) {
      document.body.classList.remove("pseudo-fullscreen");
      updateFullscreenBtn();
      notifyViewportChanged();
      return;
    }
    if (typeof req === "function") {
      try {
        const p = req.call(docEl);
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            document.body.classList.toggle("pseudo-fullscreen");
            try { window.scrollTo(0, 1); } catch {}
            updateFullscreenBtn();
            notifyViewportChanged();
          });
        }
        return;
      } catch {}
    }
    document.body.classList.add("pseudo-fullscreen");
    try { window.scrollTo(0, 1); } catch {}
    updateFullscreenBtn();
    notifyViewportChanged();
  }

  function bindStaticButtons() {
    const fsBtn = $("btn-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => toggleFullscreen());
      updateFullscreenBtn();
      document.addEventListener("fullscreenchange", () => {
        updateFullscreenBtn();
        notifyViewportChanged();
      });
      document.addEventListener("webkitfullscreenchange", () => {
        updateFullscreenBtn();
        notifyViewportChanged();
      });
    }
    const hudIph = $("hud-iph");
    if (hudIph) {
      hudIph.addEventListener("click", openIphDetailModal);
      hudIph.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openIphDetailModal(); }
      });
    }
    $("iph-detail-close").addEventListener("click", closeIphDetailModal);
    $("iph-detail-modal").addEventListener("click", (e) => {
      if (e.target === $("iph-detail-modal")) closeIphDetailModal();
    });
    $("conv-close").addEventListener("click", closeConvModal);
    $("conv-modal").addEventListener("click", (e) => {
      if (e.target === $("conv-modal")) closeConvModal();
    });
    $("btn-undo").addEventListener("click", () => {
      if (E().undo()) A().playPulseHop();
    });
    const cycleBtn = $("btn-cycle-focus");
    if (cycleBtn) {
      cycleBtn.addEventListener("click", () => {
        R().cyclePlayableDistrict();
        A().playPulseHop();
      });
    }
    document.querySelectorAll(".modal-help-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleModalHelp(btn);
      });
    });

    $("btn-minimap").addEventListener("click", () => {
      const pop = $("minimap-pop");
      const opening = pop.classList.contains("hidden");
      pop.classList.toggle("hidden");
      if (opening) {
        $("legend-pop").classList.add("hidden");
        renderMinimap(E().getSnapshot());
      }
      syncActiveMenuButtons();
    });
    $("tree-close").addEventListener("click", closeCardTreeModal);
    $("card-tree-modal").addEventListener("click", (e) => {
      if (e.target === $("card-tree-modal")) closeCardTreeModal();
    });
    const cdModal = $("card-detail-modal");
    if (cdModal) {
      cdModal.addEventListener("click", (e) => {
        if (e.target === cdModal) closeCardDetailModal();
      });
    }
    $("species-close").addEventListener("click", closeSpeciesModal);
    $("species-modal").addEventListener("click", (e) => {
      if (e.target === $("species-modal")) closeSpeciesModal();
    });
    $("btn-legend").addEventListener("click", () => {
      $("legend-pop").classList.add("hidden");
      openIntroModal(0);
    });
    $("intro-close").addEventListener("click", () => closeIntroModal(true));
    $("intro-skip").addEventListener("click", () => closeIntroModal(true));
    $("intro-prev").addEventListener("click", () => {
      if (introStep > 0) {
        introStep -= 1;
        renderIntroModal();
      }
    });
    $("intro-next").addEventListener("click", () => {
      if (introStep < INTRO_COUNT - 1) {
        introStep += 1;
        renderIntroModal();
      } else {
        closeIntroModal(true);
      }
    });
    $("intro-modal").addEventListener("click", (e) => {
      if (e.target === $("intro-modal")) closeIntroModal(true);
    });
    $("btn-lore").addEventListener("click", () => openLoreModal());
    const stationBtn = $("btn-station");
    if (stationBtn) stationBtn.addEventListener("click", toggleStationDrawer);
    const dockClose = $("dock-close-btn");
    if (dockClose) dockClose.addEventListener("click", closeStationDrawer);
    const dockBackdrop = $("station-backdrop");
    if (dockBackdrop) dockBackdrop.addEventListener("click", closeStationDrawer);
    $("btn-new").addEventListener("click", () => openSaveModal());
    $("save-close").addEventListener("click", closeSaveModal);
    $("save-modal").addEventListener("click", (e) => {
      if (e.target === $("save-modal")) closeSaveModal();
    });
    const resStrip = $("res-strip");
    if (resStrip) {
      resStrip.addEventListener("click", openResDetailModal);
      resStrip.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openResDetailModal(); }
      });
    }
    const dResLbl = $("dock-res-lbl");
    if (dResLbl) {
      dResLbl.addEventListener("click", openResDetailModal);
      dResLbl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openResDetailModal(); }
      });
    }
    document.addEventListener("fullscreenchange", () => {
      if (!$("save-modal").classList.contains("hidden")) renderSaveModal();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      if (!$("save-modal").classList.contains("hidden")) renderSaveModal();
    });
    $("res-detail-close").addEventListener("click", closeResDetailModal);
    $("res-detail-modal").addEventListener("click", (e) => {
      if (e.target === $("res-detail-modal")) closeResDetailModal();
    });
    $("save-import-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = E().importSaveData(String(reader.result || ""));
        if (res.ok) {
          saveMsg = { kind: "ok", text: "Sauvegarde importée avec succès !" };
          A().playCraft();
          R().fitWorld(false);
        } else {
          saveMsg = { kind: "err", text: res.reason || "Import impossible." };
          A().playError();
        }
        renderSaveModal();
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("lore-close").addEventListener("click", closeLoreModal);
    $("lore-modal").addEventListener("click", (e) => {
      if (e.target === $("lore-modal")) closeLoreModal();
    });
    $("lore-toast").addEventListener("click", () => {
      $("lore-toast").classList.add("hidden");
      openLoreModal("journal");
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        loreTab = btn.dataset.tab || "clues";
        craftMsg = { kind: "", text: "" };
        renderLoreModal();
      });
    });

    $("end-open-lore").addEventListener("click", () => {
      $("end-modal").classList.add("hidden");
      openLoreModal("clues");
    });
    $("end-new-run").addEventListener("click", () => {
      E().newRun();
      A().playActivate();
      $("end-modal").classList.add("hidden");
      R().fitWorld(false);
    });

    window.addEventListener("keydown", (e) => {
      const introOpen = !$("intro-modal").classList.contains("hidden");
      if (introOpen) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          if (introStep < INTRO_COUNT - 1) { introStep += 1; renderIntroModal(); }
          else closeIntroModal(true);
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (introStep > 0) { introStep -= 1; renderIntroModal(); }
          return;
        }
        if (e.key === "Escape") {
          closeIntroModal(true);
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (E().undo()) A().playPulseHop();
      } else if (e.key === "Escape") {
        $("legend-pop").classList.add("hidden");
        $("minimap-pop").classList.add("hidden");
        closeCardTreeModal();
        closeSpeciesModal();
        if (!$("card-tree-modal").classList.contains("hidden")) {
          closeCardTreeModal();
        } else if ($("card-detail-modal") && !$("card-detail-modal").classList.contains("hidden")) {
          closeCardDetailModal();
        } else {
          closeSaveModal();
          closeStationDrawer();
          closeResDetailModal();
          closeIphDetailModal();
          closeConvModal();
          closeLoreModal();
        }
      }
    });
  }

  function renderLegend() {
    const items = [
      { ico: `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="#0d1622" stroke="#f5a623" stroke-width="2"/><text x="12" y="15" font-size="8" font-weight="900" fill="#f5a623" text-anchor="middle">N1</text></svg>`, lbl: "N0 → N3" },
      { ico: `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="2" y="6" width="9" height="12" rx="2" fill="#0d1622" stroke="#84cc16" stroke-width="1.8"/><rect x="13" y="6" width="9" height="12" rx="2" fill="#0d1622" stroke="#22d3ee" stroke-width="1.8"/></svg>`, lbl: "Branche A/B" },
      { ico: `<svg width="20" height="20" viewBox="0 0 24 24"><polygon points="12,3 21,12 12,21 3,12" fill="rgba(34,211,238,0.14)" stroke="#22d3ee" stroke-width="2"/></svg>`, lbl: "Synergie ◇" },
      { ico: G().glyphSvg("probe", 20), lbl: "Radar 1-clic" },
      { ico: `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="rgba(245,166,35,0.16)" stroke="#f5a623" stroke-width="2"/><text x="12" y="15" font-size="8" font-weight="900" fill="#f5a623" text-anchor="middle">■</text></svg>`, lbl: "Lore ■xxx" },
      { ico: G().glyphSvg("iph", 20), lbl: "1 Tour = 1 IPH" }
    ];
    $("legend-pop").innerHTML = items.map((it) => `
      <div class="leg-item"><span class="leg-ico">${it.ico}</span><span>${it.lbl}</span></div>
    `).join("");
  }

  function renderAll(snap) {
    renderHud(snap);
    renderActionBar(snap);
    renderDock(snap);
    renderEndOverlay(snap);
    if (!$("minimap-pop").classList.contains("hidden")) renderMinimap(snap);
    if (!$("card-tree-modal").classList.contains("hidden") && openCardTreeId) renderCardTreeModal(openCardTreeId);
    if ($("card-detail-modal") && !$("card-detail-modal").classList.contains("hidden") && openCardDetailId) renderCardDetailModal(openCardDetailId);
    if (!$("res-detail-modal").classList.contains("hidden")) renderResDetailModal();
    if (!$("iph-detail-modal").classList.contains("hidden")) renderIphDetailModal();
    if (!$("lore-modal").classList.contains("hidden")) renderLoreModal();
    if (!$("save-modal").classList.contains("hidden")) renderSaveModal();
    syncActiveMenuButtons();
  }

  function toggleModalHelp(btn) {
    const key = btn.dataset.help;
    const text = MENU_HELP[key];
    if (!text) return;
    const head = btn.closest(".modal-head") || btn.closest(".mm-head") || btn.closest(".dock-head");
    if (!head || !head.parentElement) return;
    const existing = head.parentElement.querySelector(`.modal-help-banner[data-help-for="${key}"]`);
    if (existing) {
      existing.remove();
      btn.classList.remove("active");
      return;
    }
    const bar = document.createElement("div");
    bar.className = "modal-help-banner";
    bar.dataset.helpFor = key;
    bar.innerHTML = text;
    head.insertAdjacentElement("afterend", bar);
    btn.classList.add("active");
  }

  function syncActiveMenuButtons() {
    const isOpen = (id) => {
      const el = $(id);
      return Boolean(el && !el.classList.contains("hidden"));
    };
    const setCls = (id, on) => {
      const el = $(id);
      if (el) el.classList.toggle("menu-open", Boolean(on));
    };
    setCls("btn-lore", isOpen("lore-modal"));
    setCls("btn-new", isOpen("save-modal"));
    setCls("btn-minimap", isOpen("minimap-pop"));
    setCls("btn-legend", isOpen("intro-modal"));
    setCls("hud-iph", isOpen("iph-detail-modal"));
    setCls("res-strip", isOpen("res-detail-modal"));
    setCls("dock-res-lbl", isOpen("res-detail-modal"));
    const dock = $("station-dock");
    setCls("btn-station", Boolean(dock && dock.classList.contains("open")));
  }

  function renderHud(snap) {
    const st = snap.state;
    const leg = snap.legacy;

    $("hud-iph-glyph").innerHTML = G().glyphSvg("iph", 18);
    $("hud-iph-count").textContent = String(st.iph);
    $("hud-pv-val").textContent = String(st.vp);
    const turnVal = $("hud-turn-val");
    if (turnVal) turnVal.textContent = String(st.turn || 0);
    const isLow = st.iph <= 1;
    $("hud-iph").classList.toggle("low", isLow);

    const convDot = $("hud-conv-dot");
    if (convDot) convDot.classList.toggle("hidden", !(snap.canConvMatter || snap.canConvResearcher));

    // Undo button auto-hides when stack is empty (Main Alien V6 style)
    const undoBtn = $("btn-undo");
    if (undoBtn) {
      undoBtn.disabled = !snap.canUndo;
      undoBtn.classList.toggle("hidden", !snap.canUndo);
    }

    // Lore unread & clue count
    const unread = leg.unreadLore || 0;
    $("lore-unread").classList.toggle("hidden", unread <= 0);
    const activeClues = Object.values(leg.clues || {}).filter((c) => !c.used).length;
    const badge = $("lore-count");
    badge.textContent = String(activeClues);
    badge.classList.toggle("hidden", activeClues <= 0 || unread > 0);

    // Station pill counter & ready dot
    const stCounter = $("station-counter");
    if (stCounter) stCounter.textContent = `${snap.reservesUnlocked}/${snap.reservesTotal}`;
    const anyDevReady = !st.over && !st.activeTurn && D().DEVELOPMENTS.some((dev) => !st.devsDone[dev.id] && E().canAfford(dev.cost));
    const stDot = $("station-dot");
    if (stDot) stDot.classList.toggle("hidden", !(anyDevReady || st.pendingReserveUnlock));

    // Unified slim resource medal strip (desktop + mobile)
    const resKeys = ["energy", "matter", "researcher", "plant", "animal", "knowledge", "diplo", "strati", "xeno", "artefact"];
    const unlockedSet = new Set(Object.values(st.reserves).filter((r) => r.unlocked).map((r) => r.res));
    const strip = $("res-strip");
    if (strip) {
      strip.innerHTML = resKeys.map((k) => {
        const val = snap.totals[k] || 0;
        const dim = !unlockedSet.has(k) && val === 0;
        const cls = val > 0 ? "has-stock" : (dim ? "locked" : "");
        return `<span class="v3-res-medal ${cls}" title="${escapeHtml(G().get(k).label)}">${G().glyphSvg(k, 15)}<span>${val}</span></span>`;
      }).join("");
    }
  }

  function computeDistrictProductionPreview(districtId) {
    const dist = D().DISTRICTS.find((d) => d.id === districtId);
    if (!dist) return {};
    const totals = {};
    for (const cid of dist.cardIds) {
      const stg = E().getCardStage(cid);
      if (!stg) continue;
      for (const [k, v] of Object.entries(stg.gain || {})) {
        if (v > 0) totals[k] = (totals[k] || 0) + v;
      }
      if (stg.probe) totals.probe = (totals.probe || 0) + stg.probe;
    }
    return totals;
  }

  function renderActionBar(snap) {
    const bar = $("hex-action-bar");
    if (!bar) return;
    const st = snap.state;
    const sel = (R() && R().getSelected) ? R().getSelected() : { districtId: null, cardId: null };

    const bindHelp = (key) => {
      const hb = bar.querySelector("[data-bar-help]");
      if (hb) {
        hb.addEventListener("click", () => {
          barHelpOpen = !barHelpOpen;
          renderActionBar(E().getSnapshot());
        });
      }
      return barHelpOpen && MENU_HELP[key]
        ? `<div class="v3-bar-help-box">${MENU_HELP[key]}</div>`
        : "";
    };

    // 1. Pending reserve unlock after a Development
    if (st.pendingReserveUnlock) {
      bar.className = "v3-action-bar lime";
      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            <span style="color:var(--lime);">⬡</span>
            <span>Développement validé · Choisissez 1 réserve verrouillée</span>
          </div>
          <div class="v3-bar-actions">
            <button id="v3-open-station-btn" class="v3-bar-btn lime" type="button">Ouvrir Station</button>
          </div>
        </div>
      `;
      $("v3-open-station-btn").addEventListener("click", openStationDrawer);
      openStationDrawer();
      return;
    }

    const turn = st.activeTurn;

    // 2. Sonar phase
    if (turn && turn.phase === "sonar") {
      bar.className = "v3-action-bar cyan";
      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            ${G().glyphSvg("probe", 19)}
            <span>Radar · ×${turn.sonarRemaining} sonde${turn.sonarRemaining > 1 ? "s" : ""}</span>
            <span class="v3-bar-sub">Touchez une alvéole cyan clignotante</span>
          </div>
          <div class="v3-bar-actions">
            <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="sonar" type="button" title="Aide Radar" aria-label="Aide Radar">?</button>
            <button id="ap-skip-sonar" class="v3-bar-btn primary" type="button">Passer →</button>
          </div>
        </div>
        ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.sonar}</div>` : ""}
      `;
      bindHelp("sonar");
      $("ap-skip-sonar").addEventListener("click", () => E().finishSonar());
      return;
    }

    // 3. Evolve phase — sleek horizontal strip of choice cards
    if (turn && turn.phase === "evolve") {
      const dist = D().DISTRICTS.find((d) => d.id === turn.districtId);
      const dLabel = dist ? escapeHtml(dist.title) : "Quartier";
      const choices = [];
      if (dist) {
        for (const cid of dist.cardIds) {
          const card = E().getCard(cid);
          const stg = E().getCardStage(cid);
          for (const edge of ((stg && stg.next) || [])) {
            choices.push({ card, stg, edge, canDo: E().canEvolveEdge(cid, edge), locked: Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink]) });
          }
        }
      }
      const affCount = choices.filter((c) => c.canDo).length;
      bar.className = affCount > 0 ? "v3-action-bar lime" : "v3-action-bar";

      const cardsHtml = choices.length
        ? `<div class="v3-evo-strip">${choices.map((ch) => {
            const effCost = E().effectiveEvoCost ? E().effectiveEvoCost(ch.edge) : (ch.edge.cost || {});
            const nextStg = ch.card.stages[ch.edge.to];
            const isSel = sel.cardId === ch.card.id;
            const cls = ch.canDo ? "ready" : (ch.locked ? "locked" : "");
            const rew = [
              nextStg && nextStg.vp ? `<span style="color:var(--gold);">★${nextStg.vp}</span>` : "",
              ch.edge.loreId ? `<span style="color:var(--amber);">■${ch.edge.loreId}</span>` : "",
              ch.edge.unlocksLink ? `<span style="color:var(--lime);">◈ Lien</span>` : ""
            ].filter(Boolean).join(" ");
            return `
              <button class="v3-evo-card ${cls} ${isSel ? "selected" : ""}" data-evo-card="${ch.card.id}" data-evo-to="${ch.edge.to}" type="button" ${ch.canDo ? "" : "disabled"}>
                <div class="v3-evo-card-top">
                  <span>${escapeHtml(ch.card.title)}</span>
                  <span style="color:${ch.card.accent};">${ch.stg.label}→${ch.edge.branchTag}</span>
                </div>
                <div class="v3-evo-card-meta">
                  <span>${ch.locked ? `<span style="color:var(--cyan);">◇ Lien requis</span>` : G().formatTokensHtml(effCost, { sign: "−", size: 14 })}</span>
                  <span>${rew}</span>
                </div>
              </button>
            `;
          }).join("")}</div>`
        : `<div class="v3-bar-sub">Toutes les cartes de ce quartier sont déjà au niveau MAX.</div>`;

      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            <span style="color:${dist ? dist.accent : "var(--lime)"};">▲</span>
            <span>${dLabel}</span>
            <span class="v3-bar-sub">${affCount > 0 ? `${affCount} évol. dispo` : "Récolté"}</span>
          </div>
          <div class="v3-bar-actions">
            <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="evolve" type="button" title="Aide Évolution" aria-label="Aide Évolution">?</button>
            <button id="ap-finish-turn" class="v3-bar-btn primary" type="button">✓ Terminer</button>
          </div>
        </div>
        ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.evolve}</div>` : ""}
        ${cardsHtml}
      `;
      bindHelp("evolve");
      $("ap-finish-turn").addEventListener("click", () => {
        if (E().finishDistrictTurn()) A().playPulseHop();
      });
      bar.querySelectorAll(".v3-evo-card.ready").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (E().evolveCard(btn.dataset.evoCard, btn.dataset.evoTo)) A().playUnlock();
          else A().playError();
        });
      });
      return;
    }

    // 4. Idle — District or Card selected
    if (sel.districtId) {
      const dist = D().DISTRICTS.find((d) => d.id === sel.districtId);
      const card = sel.cardId ? E().getCard(sel.cardId) : null;
      if (dist) {
        const used = st.sockets[dist.id] || 0;
        const canAct = E().canActivateDistrict(dist.id);
        const prod = computeDistrictProductionPreview(dist.id);
        const prodHtml = Object.keys(prod).length
          ? G().formatTokensHtml(prod, { sign: "+", size: 14, cls: "g-pos" })
          : "";
        let reason = "";
        if (!canAct) {
          if (st.over) reason = "Partie terminée";
          else if (st.iph <= 0) reason = "0 IPH (convertissez ou validez un Dév)";
          else if (used >= dist.maxSockets) reason = "Quartier complet (6/6)";
        }
        const distFl = (D().DISTRICT_FLAVOR && D().DISTRICT_FLAVOR[dist.id]) || null;
        bar.className = "v3-action-bar";
        bar.innerHTML = `
          <div class="v3-bar-row">
            <div class="v3-bar-title">
              ${G().glyphSvg(dist.glyph, 19)}
              <span>${escapeHtml(dist.title)}</span>
              <span class="v3-bar-sub">${used}/${dist.maxSockets} · ${prodHtml}</span>
            </div>
            <div class="v3-bar-actions">
              <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="district" type="button" title="Aide Quartier" aria-label="Aide Quartier">?</button>
              <button id="v3-bar-close" class="v3-bar-close" type="button" aria-label="Fermer">✕</button>
            </div>
          </div>
          ${distFl && distFl.tagline ? `<div class="v3-bar-flavor">${escapeHtml(distFl.tagline)}</div>` : ""}
          ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.district}</div>` : ""}
          <div class="v3-bar-row">
            <div class="v3-bar-actions">
              <button id="v3-act-dist-btn" class="v3-bar-btn primary" type="button" ${canAct ? "" : "disabled"}>
                ${G().glyphSvg("iph", 15)} ${canAct ? `Activer ${escapeHtml(dist.short)} (−1)` : escapeHtml(reason)}
              </button>
              ${card ? `<button id="v3-open-detail-btn" class="v3-bar-btn" type="button">⬡ Fiche · ${escapeHtml(card.title)}</button>` : ""}
              ${card ? `<button id="v3-open-tree-btn" class="v3-bar-btn" type="button">⑂ Arbre</button>` : ""}
            </div>
            ${!card ? `<span class="v3-bar-sub">Touchez un hexagone carte pour voir son arbre</span>` : ""}
          </div>
        `;
        bindHelp("district");
        $("v3-bar-close").addEventListener("click", () => {
          barHelpOpen = false;
          R().setSelected(null, true);
        });
        const actBtn = $("v3-act-dist-btn");
        if (actBtn && canAct) {
          actBtn.addEventListener("click", () => {
            if (E().activateDistrict(dist.id)) A().playActivate();
          });
        }
        const detailBtn = $("v3-open-detail-btn");
        if (detailBtn && card) {
          detailBtn.addEventListener("click", () => openCardDetailModal(card.id));
        }
        const treeBtn = $("v3-open-tree-btn");
        if (treeBtn && card) {
          treeBtn.addEventListener("click", () => openCardTreeModal(card.id));
        }
        return;
      }
    }

    // 5. Idle — slim minimal prompt pill + inline "? Comment jouer"
    bar.className = barHelpOpen ? "v3-action-bar" : "v3-action-bar idle-slim";
    bar.innerHTML = `
      <div class="v3-bar-row" style="justify-content:center;">
        <span class="v3-bar-title" style="font-size:13px;">⬡ Touchez un hexagone quartier</span>
        <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="idle" type="button" title="Comment jouer" aria-label="Comment jouer">?</button>
      </div>
      ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.idle}</div>` : ""}
    `;
    bindHelp("idle");
  }

  function renderDock(snap) {
    const st = snap.state;
    $("dock-res-counter").textContent = `${snap.reservesUnlocked}/${snap.reservesTotal}`;
    $("dock-dev-counter").textContent = `${snap.devsDoneCount}/${snap.devsTotal}`;
    $("dock-unlock-hint").classList.toggle("hidden", !st.pendingReserveUnlock);
    const activeDiff = snap.difficulty || "normal";
    document.querySelectorAll("#station-dock .diff-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.diff === activeDiff);
    });

    // 9 Reserves grid
    const grid = $("reserves-grid");
    grid.innerHTML = D().RESERVES.map((rDef) => {
      const rState = st.reserves[rDef.id];
      const def = G().get(rDef.res);
      const locked = !rState.unlocked;
      const unlockable = locked && st.pendingReserveUnlock;
      const filled = rState.slots.filter((s) => s === "filled").length;
      const dots = rState.slots.map((s) => `<span class="sdot ${s}" style="--rc:${def.color}"></span>`).join("");

      return `
        <button class="res-card ${locked ? "locked" : ""} ${unlockable ? "unlockable" : ""}" data-reserve="${rDef.id}" type="button" ${unlockable ? "" : "tabindex='-1'"} title="${def.label}">
          <div class="res-card-top">
            ${G().glyphSvg(rDef.res, 18)}
            <span class="res-card-count">${locked ? "—" : filled}</span>
          </div>
          <div class="slot-dots">${dots}</div>
          ${locked ? `<div class="iris-lock"><span class="iris-ring">${unlockable ? "⬡" : "⊘"}</span></div>` : ""}
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".res-card.unlockable").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().unlockReserve(btn.dataset.reserve)) A().playUnlock();
      });
    });

    // 5 Extra stores compact mirror (Flore, Faune, Xéno, Strati, Reliquaire + Entrepôt 3×3)
    const gPlant = st.gauges.jar_plant.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("plant").color}"></span>`).join("");
    const gAnimal = st.gauges.geo_animal.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("animal").color}"></span>`).join("");
    const gXeno = st.gauges.xen_xeno.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("xeno").color}"></span>`).join("");
    const gStrati = st.gauges.ext_strati.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("strati").color}"></span>`).join("");
    const gArtefact = (st.gauges.aca_artefact ? st.gauges.aca_artefact.slots : []).map((s) => `<span class="sdot ${s}" style="--rc:${G().get("artefact").color}"></span>`).join("");
    const wState = st.warehouses.ate_wh;
    const whHtml = ["researcher", "diplo", "knowledge"].map((res) => {
      const cnt = (wState.cols[res] || []).filter((s) => s === "filled").length;
      return `<span class="g-tok" style="font-size:12px;">${cnt}${G().glyphSvg(res, 14)}</span>`;
    }).join("");

    $("extra-stores").innerHTML = `
      <div class="mini-store">
        <div class="mini-store-head"><span>Flore</span>${G().glyphSvg("plant", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gPlant}</div>
      </div>
      <div class="mini-store">
        <div class="mini-store-head"><span>Faune</span>${G().glyphSvg("animal", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gAnimal}</div>
      </div>
      <div class="mini-store">
        <div class="mini-store-head"><span>Xéno</span>${G().glyphSvg("xeno", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gXeno}</div>
      </div>
      <div class="mini-store">
        <div class="mini-store-head"><span>Strati</span>${G().glyphSvg("strati", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gStrati}</div>
      </div>
      <div class="mini-store" style="grid-column:1/-1;">
        <div class="mini-store-head"><span>Reliquaire Académie</span>${G().glyphSvg("artefact", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gArtefact}</div>
      </div>
      <div class="mini-store" style="grid-column:1/-1;">
        <div class="mini-store-head"><span>Entrepôt Ateliers</span><span>3×3</span></div>
        <div style="display:flex;align-items:center;justify-content:space-around;gap:6px;min-height:18px;">${whHtml}</div>
      </div>
    `;

    // Developments (Irrigation + Matière + Symbiose)
    const renderDevGroup = (group, label, cls) => {
      const list = D().DEVELOPMENTS.filter((d) => d.group === group);
      return `
        <div class="dev-group-lbl ${cls}"><span>◆</span><span>${label}</span></div>
        ${list.map((dev) => {
          const done = Boolean(st.devsDone[dev.id]);
          const ready = !done && !st.activeTurn && !st.pendingReserveUnlock && !st.over && E().canAfford(dev.cost);
          const iphGain = E().effectiveDevIphGain(dev);
          const vpVal = dev.vp || 1;
          const rewHtml = done
            ? "✓"
            : iphGain > 0
              ? `+${iphGain}${G().glyphSvg("iph", 13)} +${vpVal}★`
              : `<span style="color:var(--gold);">+${vpVal}★</span>`;
          const devFl = (D().DEV_FLAVOR && D().DEV_FLAVOR[dev.id]) || null;
          const devTitleAttr = devFl && devFl.flavor ? ` title="${escapeHtml(devFl.flavor)}"` : "";
          return `
            <button class="dev-btn ${done ? "done" : ready ? "ready" : ""}" data-dev="${dev.id}" type="button" ${ready ? "" : "disabled"}${devTitleAttr}>
              <span class="dev-btn-meta">
                ${devFl && devFl.name ? `<span class="dev-name">${escapeHtml(devFl.name)}</span>` : ""}
                <span class="dev-cost">${G().formatTokensHtml(dev.cost, { size: 16 })}</span>
              </span>
              <span class="dev-reward">${rewHtml}</span>
            </button>
          `;
        }).join("")}
      `;
    };

    const devList = $("dev-list");
    devList.innerHTML =
      renderDevGroup("irrigation", "Irrigation", "") +
      renderDevGroup("matiere", "Matière", "amber") +
      renderDevGroup("symbiose", "Symbiose", "teal");

    devList.querySelectorAll(".dev-btn.ready").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().buyDevelopment(btn.dataset.dev)) A().playUnlock();
      });
    });
  }

  function renderCanvasTip(hit, sx, sy) {
    const tip = $("canvas-tip");
    if (!hit || hit.kind === "district") {
      tip.classList.add("hidden");
      return;
    }

    let html = "";
    if (hit.kind === "card") {
      const stg = E().getCardStage(hit.card.id);
      const vpStr = stg && stg.vp ? ` <span style="color:var(--gold);">★${stg.vp}</span>` : "";
      html = `<strong style="color:${hit.card.accent};">${stg ? stg.label : "N0"}</strong> ${escapeHtml(hit.card.title)}${vpStr}`;
    } else if (hit.kind === "district_header") {
      html = `${G().glyphSvg(hit.district.glyph, 14)} <strong>${escapeHtml(hit.district.title)}</strong> · −1 ${G().glyphSvg("iph", 13)}`;
    } else if (hit.kind === "store") {
      html = `◈ Stockage · cliquer pour le détail`;
    } else if (hit.kind === "radar" || hit.kind === "radar_info") {
      const c = hit.cell;
      if (!c) {
        html = `${G().glyphSvg("probe", 14)} Radar 19 poches`;
      } else if (E().getSnapshot().state.radarScanned[c.id]) {
        html = "✓ Sondé";
      } else {
        const parts = [];
        if (c.cost) parts.push(G().formatTokensHtml(c.cost, { sign: "−", size: 15, cls: "g-neg" }));
        if (c.gain) parts.push(G().formatTokensHtml(c.gain, { sign: "+", size: 15, cls: "g-pos" }));
        if (c.loreId) parts.push(`${G().glyphSvg("lore", 15)} ■${c.loreId}`);
        html = parts.join(" → ");
      }
    }

    if (!html) {
      tip.classList.add("hidden");
      return;
    }

    tip.innerHTML = html;
    tip.classList.remove("hidden");
    const tx = Math.min(window.innerWidth - 160, sx + 14);
    const ty = Math.max(66, sy - 38);
    tip.style.left = `${tx}px`;
    tip.style.top = `${ty}px`;
  }

  // ==================== 6-SLIDE INTRO / TUTORIAL MODAL ====================
  function openIntroModal(step) {
    if (typeof step === "number") introStep = Math.max(0, Math.min(INTRO_COUNT - 1, step));
    $("intro-modal").classList.remove("hidden");
    renderIntroModal();
    syncActiveMenuButtons();
  }

  function closeIntroModal(markSeen) {
    $("intro-modal").classList.add("hidden");
    syncActiveMenuButtons();
    if (markSeen) {
      try {
        if (global.localStorage) global.localStorage.setItem(INTRO_KEY, "1");
      } catch (_) {}
    }
  }

  function renderIntroModal() {
    const g = (id, sz) => G().glyphSvg(id, sz || 20);
    const stepsEl = $("intro-steps");
    stepsEl.innerHTML = INTRO_LABELS.map((lbl, i) => {
      const cls = i === introStep ? "active" : i < introStep ? "done" : "";
      return `<button class="intro-step-pill ${cls}" data-intro-step="${i}" type="button">${lbl}</button>`;
    }).join("");
    stepsEl.querySelectorAll("[data-intro-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        introStep = Number(btn.dataset.introStep);
        renderIntroModal();
      });
    });

    let html = "";
    if (introStep === 0) {
      const curDiff = E().getSnapshot().difficulty || "normal";
      const prologueText = (D().WORLD_LORE && D().WORLD_LORE.prologue)
        ? escapeHtml(D().WORLD_LORE.prologue).replace("■131", "<strong>■131</strong>")
        : "Le portail dimensionnel vous projette dans un complexe cyber-sumérien enfoui. Avant que vos inverseurs de phase (IPH) ne s'éteignent, faites évoluer la station et percez le mystère de l'<strong>Anomalie ■131</strong>.";
      html = `
        <div class="intro-hero">
          <img class="ui-art-banner" src="${ASSET_BASE}assets/ui/intro.webp" alt="" onerror="this.remove()" />
          <div style="display:flex;align-items:center;gap:12px;">${g("iph", 34)}${g("artefact", 38)}${g("probe", 34)}</div>
          <h2 class="intro-title">La Station SSSA se réveille</h2>
          <p class="intro-sub">${prologueText}</p>
          <div class="diff-bar" style="width:100%;max-width:340px;margin-top:4px;" role="group" aria-label="Choisir la difficulté">
            <button class="diff-btn ${curDiff === "easy" ? "active" : ""}" data-intro-diff="easy" type="button">Facile · 7 IPH</button>
            <button class="diff-btn ${curDiff === "normal" ? "active" : ""}" data-intro-diff="normal" type="button">Normal · 6 IPH</button>
          </div>
          <span style="font-size:12.5px;color:var(--muted);">${curDiff === "easy" ? "Facile : 7 IPH de départ (~91 % de réussite)" : "Normal : 6 IPH · Équilibre PDF (~58 % de réussite)"}</span>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>⬡ Victoire Station (1 Plongée)</strong>
            <span>Débloquez les <strong>12/12 Réserves</strong> (3 actives + 9 iris) et accumulez un maximum de <strong>★ Points</strong> (21 PV bonus).</span>
          </div>
          <div class="intro-card">
            <strong>✦ Victoire Campagne (Multi-plongées)</strong>
            <span>Conservez vos <strong>Indices ◈</strong> et <strong>Progrès ✦</strong> dans l'Assistant Digital jusqu'à révéler le sceau final <strong>■131</strong>.</span>
          </div>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">${g("iph", 18)} Plonger</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node lime">▲ Évoluer</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node amber">${g("lore", 18)} Décoder</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node">${g("artefact", 18)} Persister</span>
        </div>
      `;
    } else if (introStep === 1) {
      html = `
        <div class="intro-hero cyan">
          <div style="display:flex;align-items:center;gap:10px;">${g("iph", 36)}<strong style="font-size:26px;color:var(--cyan);">1 Tour = 1 IPH</strong></div>
          <p class="intro-sub">Touchez un <strong>quartier hexagone</strong> (ou sa pastille d'en-tête) puis validez <strong>Activer (−1 IPH)</strong> dans la barre en bas : toutes ses cartes produisent en cascade, puis vous choisissez <strong>1 évolution</strong>.</p>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">1 · Toucher un hexagone</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node amber">2 · Cascade auto</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node lime">3 · Évoluer ×1</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node">✓ Terminer</span>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>${g("iph", 18)} Survie &amp; Conversions</strong>
            <span>Touchez la <strong>pastille centrale IPH/★/T</strong> pour ouvrir les conversions d'urgence : <strong>2${g("matter", 15)} → +1${g("iph", 15)}</strong> ou <strong>3${g("researcher", 15)} → +1${g("iph", 15)}</strong>.</span>
          </div>
          <div class="intro-card">
            <strong>? Aide contextuelle &amp; Fiches plein cadre</strong>
            <span>Touchez un <strong>hexagone carte</strong> pour ouvrir sa fiche plein cadre (visuel HD, activation, évolutions &amp; arbre <strong>⑂</strong>). Chaque barre possède un bouton <strong>?</strong>.</span>
          </div>
        </div>
      `;
    } else if (introStep === 2) {
      html = `
        <div class="intro-hero">
          <h2 class="intro-title">8 Quartiers en Constellation Hexagonale</h2>
          <p class="intro-sub">Utilisez les boutons <strong>A</strong> / <strong>B</strong> / <strong>⬡</strong> et la <strong>Loupe</strong> en bas à droite pour naviguer d'un quartier jouable à l'autre.</p>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>Face A — Infrastructure</strong>
            <span>${g("energy", 16)} <strong>Labo</strong> (énergie &amp; relais) · ${g("plant", 16)} <strong>Jardins</strong> (flore &amp; bio-terre) · ${g("device", 16)} <strong>Ateliers</strong> (entrepôt &amp; réductions) · ${g("animal", 16)} <strong>Géo</strong> (faune &amp; routes).</span>
          </div>
          <div class="intro-card">
            <strong>Face B — Mystères &amp; Radar</strong>
            <span>${g("iph", 16)} <strong>Spatioport</strong> (savoir &amp; Terre) · ${g("xeno", 16)} <strong>Xénologie</strong> (réserves &amp; interface) · ${g("artefact", 16)} <strong>Académie</strong> (mythes &amp; PV) · ${g("probe", 16)} <strong>Extracteur</strong> (sonar).</span>
          </div>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">◇ Lien de synergie : débloque des branches N2/N3</span>
          <span class="intro-node amber">★ Passif permanent : bonus actifs à chaque tour</span>
        </div>
      `;
    } else if (introStep === 3) {
      html = `
        <div class="intro-hero cyan">
          <div style="display:flex;align-items:center;gap:12px;">${g("probe", 38)}<h2 class="intro-title" style="margin:0;">Radar Extracteur · 1-clic</h2></div>
          <p class="intro-sub">Plus besoin de fouille complexe ! L'Extracteur projette un <strong>sonar radial de 19 poches</strong>. Activez le quartier pour gagner des impulsions de sonde.</p>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">${g("probe", 18)} Activer Extracteur</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node lime">◉ Toucher une poche cyan adjacente</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node amber">${g("strati", 18)} Gains + ${g("lore", 18)} Lore ■xxx</span>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>Portée progressive</strong>
            <span>Les poches lumineuses s'étendent anneau par anneau depuis le centre. Certaines demandent un léger coût pour un gros butin.</span>
          </div>
          <div class="intro-card">
            <strong>Passer ou optimiser</strong>
            <span>Évoluez vos cartes d'<strong>Extracteur</strong> pour augmenter le nombre de sondes par tour et accéder aux artefacts enfouis.</span>
          </div>
        </div>
      `;
    } else if (introStep === 4) {
      html = `
        <div class="intro-hero lime">
          <h2 class="intro-title">Réserves, Jauges &amp; Développements</h2>
          <p class="intro-sub">Le panneau <strong>Station</strong> (à droite, ou bouton carré en haut sur mobile) regroupe tout votre stockage et vos objectifs de développement.</p>
        </div>
        <div class="intro-flow">
          <span class="intro-node">○ Vide</span>
          <span class="intro-node lime">● Disponible</span>
          <span class="intro-node" style="opacity:.55;">⊗ Dépensé</span>
          <span class="intro-node amber">⬡ Iris verrouillé</span>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>4 Jauges + Entrepôt 3×3</strong>
            <span>${g("plant", 15)} Flore · ${g("animal", 15)} Faune · ${g("xeno", 15)} Xéno · ${g("strati", 15)} Strati stockent leur spécialité ; l'<strong>Entrepôt Ateliers</strong> accueille Équipe, Diplo &amp; Savoir.</span>
          </div>
          <div class="intro-card">
            <strong>9 Développements (3 familles)</strong>
            <span><strong>Irrigation</strong>, <strong>Matière</strong> et <strong>Symbiose</strong> puisent dans toutes vos réserves actives. Chaque palier donne <strong>+1${g("iph", 15)}</strong>, <strong>+1★</strong> et <strong>débloque 1 réserve iris</strong> !</span>
          </div>
        </div>
      `;
    } else {
      const legendItems = [
        ["iph", "IPH (Tours)"], ["matter", "Matière"], ["researcher", "Équipe"], ["energy", "Énergie"],
        ["plant", "Flore"], ["animal", "Faune"], ["knowledge", "Savoir"], ["diplo", "Diplo"],
        ["strati", "Strati"], ["xeno", "Xéno"], ["artefact", "Artefact"], ["probe", "Sonde Radar"],
        ["lore", "Sceau Lore ■"], ["device", "Ateliers"]
      ];
      html = `
        <div class="intro-hero">
          <h2 class="intro-title">Assistant Digital &amp; Légende complète</h2>
          <p class="intro-sub">Les <strong>Appartements</strong> (icône hexagone ambre en haut) conservent vos découvertes entre les plongées. Associez deux <strong>Indices ◈</strong> ou additionnez deux <strong>Progrès ✦</strong> pour révéler le Lore.</p>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">4 ‖ 47 → 447 → ■101</span>
          <span class="intro-arrow">·</span>
          <span class="intro-node amber">30 + 101 = ■131 ★</span>
          <span class="intro-arrow">·</span>
          <span class="intro-node lime">🏆 8 Défis PDF</span>
        </div>
        <div class="intro-glyph-grid">
          ${legendItems.map(([k, lbl]) => `
            <div class="intro-glyph-item">${g(k, 22)}<span>${lbl}</span></div>
          `).join("")}
        </div>
      `;
    }

    $("intro-body").innerHTML = html;
    $("intro-body").querySelectorAll("[data-intro-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.introDiff || "normal";
        E().setDifficulty(mode, E().getSnapshot().state.turn > 0);
        A().playPulseHop();
        renderIntroModal();
      });
    });
    $("intro-prev").style.display = introStep === 0 ? "none" : "";
    $("intro-skip").style.display = introStep === INTRO_COUNT - 1 ? "none" : "";
    $("intro-next").textContent = introStep === INTRO_COUNT - 1 ? "▶ Jouer" : "Suivant →";
  }

  // ==================== MINI-CARTE A–P (sssa.pdf Page 3) ====================
  function renderMinimap(snap) {
    const pop = $("minimap-pop");
    const zones = D().MAP_ZONES || [];
    const st = snap.state;
    const leg = snap.legacy || {};
    const stamps = leg.mapStamps || {};
    const distMap = new Map(D().DISTRICTS.map((d) => [d.id, d]));
    const cardMap = new Map(D().CARDS.map((c) => [c.id, c]));

    const cellsHtml = zones.map((z) => {
      const dist = distMap.get(z.districtId);
      const accent = dist ? dist.accent : "#22d3ee";
      const glyph = dist ? dist.glyph : "probe";
      let pct = 0;
      if (z.code === "L") {
        const scanned = Object.values(st.radarScanned || {}).filter(Boolean).length;
        pct = Math.round((scanned / Math.max(1, D().RADAR_CELLS.length)) * 100);
      } else if (z.cardIds && z.cardIds.length) {
        let cur = 0, max = 0;
        for (const cid of z.cardIds) {
          const c = cardMap.get(cid);
          if (!c) continue;
          const sid = st.cardStages[cid] || c.start;
          const stg = c.stages[sid] || c.stages[c.start];
          cur += (stg && stg.level) || 0;
          max += Math.max(...Object.values(c.stages).map((s) => s.level || 0));
        }
        pct = max > 0 ? Math.round((cur / max) * 100) : 0;
      }
      const isAct = st.activeTurn && st.activeTurn.districtId === z.districtId;
      const stamp = stamps[z.code] ? escapeHtml(stamps[z.code]) : "";
      const sepCls = z.row === 2 ? "sector-sep" : "";
      return `
        <button class="mm-cell ${isAct ? "active" : ""} ${sepCls}" data-mm-code="${z.code}" type="button" style="--mc:${accent}" title="${z.code} · ${escapeHtml(z.label)}">
          <div class="mm-cell-top">
            <span class="mm-code">${z.code}</span>
            ${G().glyphSvg(glyph, 13)}
          </div>
          <div class="mm-bar"><i style="width:${pct}%"></i></div>
          ${stamp ? `<span class="mm-stamp">${stamp}</span>` : ""}
        </button>
      `;
    }).join("");

    const paletteStamps = ["◈", "⚡", "🌿", "🐾", "◎", "★", "✕"];
    const paletteHtml = minimapMode === "stamp" ? `
      <div class="mm-palette">
        ${paletteStamps.map((s) => `
          <button class="mm-stamp-btn ${activeStamp === s ? "active" : ""}" data-mm-stamp="${escapeHtml(s)}" type="button" title="${s === "✕" ? "Effacer" : "Tampon " + s}">${s}</button>
        `).join("")}
      </div>
    ` : "";

    pop.innerHTML = `
      <div class="mm-head">
        <span class="mm-title">⬡ Carte A–P</span>
        <div class="mm-modes">
          <button class="mm-mode-btn ${minimapMode === "nav" ? "active" : ""}" data-mm-mode="nav" type="button">◎ Naviguer</button>
          <button class="mm-mode-btn ${minimapMode === "stamp" ? "active" : ""}" data-mm-mode="stamp" type="button">✎ Tampon</button>
        </div>
        <div class="modal-head-actions" style="gap:4px;">
          <button id="mm-help-btn" class="mm-close modal-help-btn" data-help="minimap" type="button" title="Aide" aria-label="Aide" style="width:28px;height:28px;font-size:13px;">?</button>
          <button id="mm-close-btn" class="mm-close" type="button" aria-label="Fermer">✕</button>
        </div>
      </div>
      <div class="mm-sector-lbl"><span>Face B · M–P / I–L</span><span>Portails &amp; Radar</span></div>
      <div class="mm-grid">${cellsHtml}</div>
      <div class="mm-sector-lbl"><span>Face A · E–H / A–D</span><span>Station &amp; Vivant</span></div>
      ${paletteHtml}
    `;

    $("mm-close-btn").addEventListener("click", () => { pop.classList.add("hidden"); syncActiveMenuButtons(); });
    const mmHelp = $("mm-help-btn");
    if (mmHelp) mmHelp.addEventListener("click", (e) => { e.stopPropagation(); toggleModalHelp(mmHelp); });
    pop.querySelectorAll("[data-mm-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        minimapMode = btn.dataset.mmMode || "nav";
        renderMinimap(E().getSnapshot());
      });
    });
    pop.querySelectorAll("[data-mm-stamp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeStamp = btn.dataset.mmStamp || "◈";
        renderMinimap(E().getSnapshot());
      });
    });
    pop.querySelectorAll("[data-mm-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const z = zones.find((x) => x.code === btn.dataset.mmCode);
        if (!z) return;
        if (minimapMode === "stamp") {
          E().setMapStamp(z.code, activeStamp === "✕" ? "" : activeStamp);
          A().playPulseHop();
        } else {
          if (z.focusPoint) R().focusPoint(z.focusPoint.x, z.focusPoint.y, 0.9, z.sector);
          else R().focusDistrict(z.districtId, false);
          if (z.sector) setActiveSectorBtn(z.sector);
          A().playPulseHop();
          if (window.innerWidth <= 920) pop.classList.add("hidden");
        }
      });
    });
  }

  // ==================== FULL-FRAME CARD DETAIL DRAWER (SSSA V4 · Main Alien V6 style) ====================
  function openCardDetailModal(cardId) {
    const card = E().getCard(cardId);
    if (!card) return;
    openCardDetailId = cardId;
    cardDetailArtOnly = false;
    $("card-detail-modal").classList.remove("hidden");
    renderCardDetailModal(cardId);
    syncActiveMenuButtons();
  }

  function closeCardDetailModal() {
    openCardDetailId = null;
    cardDetailArtOnly = false;
    cardDetailHelpOpen = false;
    const m = $("card-detail-modal");
    if (m) m.classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderCardDetailModal(cardId) {
    const drawer = $("card-detail-drawer");
    if (!drawer) return;
    const card = E().getCard(cardId);
    if (!card) { closeCardDetailModal(); return; }

    const snap = E().getSnapshot();
    const st = snap.state;
    const sid = st.cardStages[card.id] || card.start;
    const stg = card.stages[sid] || card.stages[card.start];
    const dist = D().DISTRICTS.find((d) => d.id === card.district);
    const used = dist ? (st.sockets[dist.id] || 0) : 0;
    const canAct = dist ? E().canActivateDistrict(dist.id) : false;
    const inThisEvo = Boolean(st.activeTurn && st.activeTurn.phase === "evolve" && st.activeTurn.districtId === card.district);
    const edges = (stg && stg.next) || [];
    const hasAffEvo = inThisEvo && edges.some((e) => E().canEvolveEdge(card.id, e));

    drawer.style.setProperty("--card-accent", card.accent || "#22d3ee");
    drawer.style.setProperty("--card-accent-border", (card.accent || "#22d3ee") + "aa");
    drawer.className = `v4-card-full${hasAffEvo ? " is-evolvable" : ""}${cardDetailArtOnly ? " art-only" : ""}`;

    // Production line for this specific card
    const ownProd = {};
    for (const [k, v] of Object.entries(stg.gain || {})) if (v > 0) ownProd[k] = v;
    if (stg.probe) ownProd.probe = stg.probe;
    const ownProdHtml = Object.keys(ownProd).length
      ? G().formatTokensHtml(ownProd, { sign: "+", size: 15, cls: "g-pos" })
      : `<span style="color:var(--muted);">—</span>`;

    const destLabel = stg.gaugeId
      ? (stg.gaugeId === "jar_plant" ? "→ Jauge Flore"
        : stg.gaugeId === "geo_animal" ? "→ Jauge Faune"
        : stg.gaugeId === "xen_xeno" ? "→ Jauge Xéno"
        : stg.gaugeId === "ext_strati" ? "→ Tampon Strati"
        : "→ Reliquaire")
      : (stg.warehouseId ? "→ Entrepôt Ateliers" : (stg.probe ? "→ Radar 19 poches" : "→ Réserves Station"));

    // Action & Evolution buttons (exact existing mechanics, zero changes!)
    let choicesHtml = "";
    if (inThisEvo) {
      if (!edges.length) {
        choicesHtml += `<div class="v4-prod-bar" style="justify-content:center;color:#bef264;">★ Niveau MAX atteint</div>`;
      } else {
        edges.forEach((edge) => {
          const locked = Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink]);
          const canEvo = E().canEvolveEdge(card.id, edge);
          const effCost = E().effectiveEvoCost ? E().effectiveEvoCost(edge) : (edge.cost || {});
          const nextStg = card.stages[edge.to];
          const tags = [
            nextStg && nextStg.vp ? `<span style="color:var(--gold);">★${nextStg.vp}</span>` : "",
            edge.loreId ? `<span style="color:var(--amber);">■${edge.loreId}</span>` : "",
            edge.unlocksLink ? `<span style="color:var(--lime);">◈ Lien</span>` : "",
            edge.unlocksPerm ? `<span style="color:#fde68a;">★ Passif</span>` : ""
          ].filter(Boolean).join(" ");
          const instantHtml = edge.instantGain ? ` ${G().formatTokensHtml(edge.instantGain, { sign: "+", size: 13, cls: "g-pos" })}` : "";
          choicesHtml += `
            <button type="button" class="v4-choice-btn evo ${canEvo ? "ready" : (locked ? "locked" : "")}" data-v4-evo="${edge.to}" ${canEvo ? "" : "disabled"}>
              <span class="v4-choice-left">
                <span class="v4-choice-kind">▲ Évolution ${tags}</span>
                <span class="v4-choice-title">${escapeHtml(sid)} → ${escapeHtml(edge.branchTag)}</span>
              </span>
              <span class="v4-choice-val">${locked ? `<span style="color:var(--cyan);">◇ Lien requis</span>` : `${G().formatTokensHtml(effCost, { sign: "−", size: 14 })}${instantHtml}`}</span>
            </button>
          `;
        });
      }
      choicesHtml += `<button type="button" class="v4-choice-btn finish" id="v4-finish-turn">✓ Terminer le tour</button>`;
    } else if (!st.activeTurn && dist) {
      const distProd = computeDistrictProductionPreview(dist.id);
      const distProdHtml = Object.keys(distProd).length
        ? G().formatTokensHtml(distProd, { sign: "+", size: 13, cls: "g-pos" })
        : "";
      let actSub = `${used}/${dist.maxSockets} alvéoles`;
      if (!canAct) {
        if (st.over) actSub = "Partie terminée";
        else if (st.iph <= 0) actSub = "0 IPH — ouvrez la pastille IPH";
        else if (used >= dist.maxSockets) actSub = "Quartier complet (6/6)";
      }
      choicesHtml += `
        <button type="button" class="v4-choice-btn activate" id="v4-activate-dist" ${canAct ? "" : "disabled"}>
          <span class="v4-choice-left">
            <span class="v4-choice-kind">⬡ Activer ${escapeHtml(dist.short)} · ${escapeHtml(actSub)}</span>
            <span class="v4-choice-title">−1 ${G().glyphSvg("iph", 13)} · Cascade du quartier</span>
          </span>
          <span class="v4-choice-val">${distProdHtml}</span>
        </button>
      `;
      if (edges.length) {
        edges.forEach((edge) => {
          const locked = Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink]);
          const effCost = E().effectiveEvoCost ? E().effectiveEvoCost(edge) : (edge.cost || {});
          const nextStg = card.stages[edge.to];
          const tags = [
            nextStg && nextStg.vp ? `<span style="color:var(--gold);">★${nextStg.vp}</span>` : "",
            edge.loreId ? `<span style="color:var(--amber);">■${edge.loreId}</span>` : ""
          ].filter(Boolean).join(" ");
          choicesHtml += `
            <button type="button" class="v4-choice-btn evo ${locked ? "locked" : ""}" disabled title="Activez d'abord le quartier pour évoluer">
              <span class="v4-choice-left">
                <span class="v4-choice-kind">Aperçu · activez pour évoluer ${tags}</span>
                <span class="v4-choice-title">${escapeHtml(sid)} → ${escapeHtml(edge.branchTag)}</span>
              </span>
              <span class="v4-choice-val">${locked ? `<span style="color:var(--cyan);">◇ Lien</span>` : G().formatTokensHtml(effCost, { sign: "−", size: 13 })}</span>
            </button>
          `;
        });
      }
    }

    // Sibling cards switcher for the same district
    const sibsHtml = dist
      ? `<div class="v4-siblings">${dist.cardIds.map((cid) => {
          const sc = E().getCard(cid);
          const ssid = st.cardStages[cid] || sc.start;
          const sstg = sc.stages[ssid] || sc.stages[sc.start];
          const sibEvo = inThisEvo && (sstg.next || []).some((e) => E().canEvolveEdge(cid, e));
          const shortTitle = sc.title.split(" ")[0];
          return `<button type="button" class="v4-sib-btn ${cid === card.id ? "active" : ""} ${sibEvo ? "has-evo" : ""}" data-v4-sib="${cid}" title="${escapeHtml(sc.title)}">
            <span>${escapeHtml(shortTitle)}</span>
            <span style="opacity:.75;">${escapeHtml(ssid)}</span>
            ${sibEvo ? `<span class="v4-sib-dot">▲</span>` : ""}
          </button>`;
        }).join("")}</div>`
      : "";

    const cardFl = (D().CARD_FLAVOR && D().CARD_FLAVOR[card.id]) || null;
    const stageFlavor = (cardFl && cardFl.stages && cardFl.stages[sid]) || (cardFl && cardFl.tagline) || "";
    drawer.innerHTML = `
      <div class="v4-art-layer">
        <img id="v4-art-img" class="v4-art-img" src="${ASSET_BASE}assets/cards/${card.id}-${sid}.webp" alt="${escapeHtml(card.title)}" />
        <canvas id="v4-art-canvas" class="v4-art-canvas hidden" width="440" height="690"></canvas>
        <div class="v4-art-scrim"></div>
      </div>
      <div class="v4-ov-rail">
        <button type="button" class="v4-rail-btn" id="v4-close-btn" title="Fermer" aria-label="Fermer">✕</button>
        <button type="button" class="v4-rail-btn" id="v4-tree-btn" title="Voir l'arbre d'évolution N0→N3" aria-label="Arbre d'évolution">⑂</button>
        <button type="button" class="v4-rail-btn ${cardDetailArtOnly ? "active" : ""}" id="v4-eye-btn" title="Plein visuel" aria-label="Plein visuel">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M2.5 12s3.8-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.8 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8" fill="currentColor" stroke="none"/></svg>
        </button>
        <button type="button" class="v4-rail-btn ${cardDetailHelpOpen ? "active" : ""}" id="v4-help-btn" title="Aide" aria-label="Aide">?</button>
      </div>
      <div class="v4-overlay">
        <div class="v4-ov-head has-rail">
          <div class="v4-ov-badges">
            ${dist ? `<span class="v4-badge">${G().glyphSvg(dist.glyph, 12)} ${escapeHtml(dist.short)}</span>` : ""}
            <span class="v4-badge stage">${escapeHtml(sid)}</span>
            ${stg.vp > 0 ? `<span class="v4-badge vp">★${stg.vp}</span>` : ""}
            ${hasAffEvo ? `<span class="v4-badge lime">▲ Évoluable</span>` : ""}
            ${stg.permLabel ? `<span class="v4-badge vp">★ ${escapeHtml(stg.permLabel)}</span>` : ""}
          </div>
          <div class="v4-ov-title">${escapeHtml(card.title)}</div>
          <div class="v4-ov-sub">${dist ? `${escapeHtml(dist.title)} · ${used}/${dist.maxSockets} alvéoles` : ""}</div>
        </div>
        ${cardDetailHelpOpen ? `<div class="v4-ov-help">${MENU_HELP.card_detail}</div>` : ""}
        <div class="v4-ov-window" id="v4-art-window"></div>
        <div class="v4-ov-bottom">
          ${stageFlavor ? `<p class="v4-ov-flavor">« ${escapeHtml(stageFlavor)} »</p>` : ""}
          <div class="v4-prod-bar">
            <span>Production : ${ownProdHtml}</span>
            <span class="v4-prod-dest">${escapeHtml(destLabel)}</span>
          </div>
          <div class="v4-choice-list">${choicesHtml}</div>
          ${sibsHtml}
        </div>
      </div>
    `;

    // Fallback to procedural vector art if WebP fails
    const imgEl = $("v4-art-img");
    const cvEl = $("v4-art-canvas");
    if (imgEl && cvEl) {
      imgEl.addEventListener("error", () => {
        imgEl.classList.add("hidden");
        cvEl.classList.remove("hidden");
        const cctx = cvEl.getContext("2d");
        if (cctx && global.SSSA_V7_CARD_ART) {
          global.SSSA_V7_CARD_ART.drawCardArt(cctx, card.id, sid, 0, 0, cvEl.width, cvEl.height, 0, card.accent);
        }
      }, { once: true });
    }

    $("v4-close-btn").addEventListener("click", closeCardDetailModal);
    $("v4-tree-btn").addEventListener("click", () => openCardTreeModal(card.id));
    $("v4-eye-btn").addEventListener("click", () => {
      cardDetailArtOnly = !cardDetailArtOnly;
      renderCardDetailModal(card.id);
    });
    $("v4-help-btn").addEventListener("click", () => {
      cardDetailHelpOpen = !cardDetailHelpOpen;
      renderCardDetailModal(card.id);
    });
    const artWin = $("v4-art-window");
    if (artWin) {
      artWin.addEventListener("click", () => {
        if (cardDetailArtOnly) {
          cardDetailArtOnly = false;
          renderCardDetailModal(card.id);
        }
      });
    }

    const actBtn = $("v4-activate-dist");
    if (actBtn && canAct && dist) {
      actBtn.addEventListener("click", () => {
        if (E().activateDistrict(dist.id)) {
          A().playActivate();
          const nextSt = E().getSnapshot().state;
          if (nextSt.activeTurn && nextSt.activeTurn.phase === "sonar") {
            closeCardDetailModal();
          } else {
            renderCardDetailModal(card.id);
          }
        }
      });
    }

    const finBtn = $("v4-finish-turn");
    if (finBtn) {
      finBtn.addEventListener("click", () => {
        if (E().finishDistrictTurn()) {
          A().playPulseHop();
          closeCardDetailModal();
        }
      });
    }

    drawer.querySelectorAll("[data-v4-evo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().evolveCard(card.id, btn.dataset.v4Evo)) {
          A().playUnlock();
          // Keep open so player immediately sees the evolved full-frame artwork!
          renderCardDetailModal(card.id);
        } else {
          A().playError();
        }
      });
    });

    drawer.querySelectorAll("[data-v4-sib]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextId = btn.dataset.v4Sib;
        if (nextId && nextId !== card.id) {
          openCardDetailId = nextId;
          cardDetailArtOnly = false;
          R().setSelected({ districtId: card.district, cardId: nextId }, true);
          A().playPulseHop();
          renderCardDetailModal(nextId);
        }
      });
    });
  }

  // ==================== CARD EVOLUTION TREE MODAL ====================
  function openCardTreeModal(cardId) {
    if (!E().getCard(cardId)) return;
    openCardTreeId = cardId;
    $("card-tree-modal").classList.remove("hidden");
    renderCardTreeModal(cardId);
    syncActiveMenuButtons();
  }

  function closeCardTreeModal() {
    openCardTreeId = null;
    $("card-tree-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderCardTreeModal(cardId) {
    const snap = E().getSnapshot();
    const st = snap.state;
    const leg = snap.legacy || {};
    const discLore = new Set(leg.discoveredLore || []);
    const card = E().getCard(cardId);
    if (!card) return;
    const dist = D().DISTRICTS.find((d) => d.id === card.district);
    const curSid = st.cardStages[card.id] || card.start;
    const inEvoHere = Boolean(st.activeTurn && st.activeTurn.phase === "evolve" && st.activeTurn.districtId === card.district);

    $("tree-title").innerHTML = `<span>⑂</span><span>${escapeHtml(card.title)}</span>`;

    // Collect incoming edges per target stage & group stages by level
    const incoming = {};
    const tiersMap = new Map();
    for (const [sid, stg] of Object.entries(card.stages)) {
      const lv = stg.level || 0;
      if (!tiersMap.has(lv)) tiersMap.set(lv, []);
      tiersMap.get(lv).push({ sid, stg });
      for (const e of (stg.next || [])) {
        if (!incoming[e.to]) incoming[e.to] = [];
        incoming[e.to].push({ from: sid, edge: e });
      }
    }
    const cardFl = (D().CARD_FLAVOR && D().CARD_FLAVOR[card.id]) || null;
    const levels = Array.from(tiersMap.keys()).sort((a, b) => a - b);

    const tiersHtml = levels.map((lv, li) => {
      const nodesHtml = tiersMap.get(lv).map(({ sid, stg }) => {
        const isCurrent = sid === curSid;
        const stgFl = (cardFl && cardFl.stages && cardFl.stages[sid]) || "";
        const prodItems = [];
        for (const [k, v] of Object.entries(stg.gain || {})) if (v > 0) prodItems.push(`<span class="g-tok">+${v}${G().glyphSvg(k, 14)}</span>`);
        if (stg.probe) prodItems.push(`<span class="g-tok">+${stg.probe}${G().glyphSvg("probe", 14)}</span>`);

        const edgesHtml = (incoming[sid] || []).map(({ from, edge }) => {
          const eff = E().effectiveEvoCost(edge);
          const costHtml = Object.keys(eff).length ? G().formatTokensHtml(eff, { sign: "−", size: 13, cls: "g-neg" }) : `<span style="color:var(--lime);">Gratuit</span>`;
          const linkHtml = edge.reqLink
            ? `<span style="color:${st.unlockedLinks[edge.reqLink] ? "var(--lime)" : "var(--cyan)"};">${st.unlockedLinks[edge.reqLink] ? "◈" : "◇"} Lien</span>`
            : "";
          const loreFound = edge.loreId && discLore.has(Number(edge.loreId));
          const loreHtml = edge.loreId
            ? `<span class="tree-seal ${loreFound ? "found" : ""}">${loreFound ? "✓ " : ""}■${edge.loreId}</span>`
            : "";
          const canEvoNow = inEvoHere && from === curSid && E().canEvolveEdge(card.id, edge);
          return `
            <div class="tree-edge-bar">
              <span style="color:var(--muted);">${from}→</span>
              ${costHtml}
              ${linkHtml}
              ${loreHtml}
              ${canEvoNow ? `<button class="tree-evo-btn" data-tree-evo="${edge.to}" type="button">▲ Évoluer vers ${sid}</button>` : ""}
            </div>
          `;
        }).join("");

        return `
          <div class="tree-node ${isCurrent ? "current" : ""}">
            <div class="tree-node-head">
              <span class="tree-stage-pill">${sid}${isCurrent ? " · ACTUEL" : ""}</span>
              <span style="font-size:12.5px;font-weight:900;color:var(--gold);">${stg.vp ? `★${stg.vp}` : ""}${stg.permLabel ? ` · ${escapeHtml(stg.permLabel)}` : ""}</span>
            </div>
            <canvas class="tree-art-canvas" data-art-card="${card.id}" data-art-stage="${sid}" width="320" height="188"></canvas>
            ${stgFl ? `<p class="tree-stage-flavor">${escapeHtml(stgFl)}</p>` : ""}
            <div class="tree-prod-row">${prodItems.join("") || `<span style="color:var(--muted);font-size:12px;">—</span>`}</div>
            ${edgesHtml}
          </div>
        `;
      }).join("");

      return `
        ${li > 0 ? `<div class="tree-connector">↓</div>` : ""}
        <div class="tree-tier">${nodesHtml}</div>
      `;
    }).join("");

    const body = $("tree-body");
    body.innerHTML = `
      <div class="tree-meta">
        <span>${dist ? `${G().glyphSvg(dist.glyph, 15)} <strong>${escapeHtml(dist.title)}</strong>` : ""}</span>
        <span>Palier actuel : <strong style="color:var(--lime);">${curSid}</strong></span>
      </div>
      ${cardFl && cardFl.tagline ? `<p class="tree-card-flavor">${escapeHtml(cardFl.tagline)}</p>` : ""}
      <div class="tree-tier-wrap">${tiersHtml}</div>
    `;

    // Render WebP artworks (with coded-vector fallback) inside each preview canvas
    const artLib = global.SSSA_V7_CARD_ART;
    if (artLib && typeof artLib.drawCardArt === "function") {
      const paintTreeArt = () => {
        if ($("card-tree-modal").classList.contains("hidden") || openCardTreeId !== cardId) return;
        body.querySelectorAll("canvas.tree-art-canvas").forEach((cv) => {
          const c2 = cv.getContext("2d");
          if (!c2) return;
          c2.setTransform(2, 0, 0, 2, 0, 0);
          c2.clearRect(0, 0, 160, 94);
          artLib.drawCardArt(c2, cv.dataset.artCard, cv.dataset.artStage, 0, 0, 160, 94, 1.4, card.accent);
        });
      };
      paintTreeArt();
      if (typeof artLib.onAssetLoad === "function" && !renderCardTreeModal._boundLoad) {
        renderCardTreeModal._boundLoad = true;
        artLib.onAssetLoad(() => {
          if (!$("card-tree-modal").classList.contains("hidden") && openCardTreeId) {
            renderCardTreeModal(openCardTreeId);
          }
        });
      }
    }

    body.querySelectorAll("[data-tree-evo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().evolveCard(card.id, btn.dataset.treeEvo)) {
          A().playUnlock();
          closeCardTreeModal();
        } else {
          A().playError();
        }
      });
    });
  }

  // ==================== ■208 SPECIES NAMING & PETTING RITUAL ====================
  function openSpeciesModal() {
    $("species-modal").classList.remove("hidden");
    renderSpeciesModal();
  }

  function closeSpeciesModal() {
    $("species-modal").classList.add("hidden");
  }

  function renderSpeciesModal() {
    const leg = E().getSnapshot().legacy || {};
    const curName = leg.namedSpecies || "";
    const pets = leg.speciesPets || 0;
    const quote = (D().LORE[208] && D().LORE[208].text) || "Ils sont au top comme ça. Donnez un nom à votre espèce favorite et faites-lui une gratouille.";
    const suggestions = ["Exglü", "Ronhon", "Cocolithe", "Araignée-Ion", "Ornithoptère"];

    const body = $("species-body");
    body.innerHTML = `
      <div class="ui-art-species-wrap"><img class="ui-art-species" src="${ASSET_BASE}assets/ui/species.webp" alt="" onerror="this.parentElement.remove()" /></div>
      <p class="species-quote">« ${escapeHtml(quote)} »</p>
      <label for="species-name-input" style="font-size:13px;font-weight:800;color:var(--cyan);">Nom de votre espèce favorite (persisté entre les plongées) :</label>
      <input id="species-name-input" class="species-input" type="text" maxlength="32" placeholder="Ex : Exglü Royal…" value="${escapeHtml(curName)}" />
      <div class="species-chips">
        ${suggestions.map((s) => `<button class="species-chip" data-species-pick="${escapeHtml(s)}" type="button">${escapeHtml(s)}</button>`).join("")}
      </div>
      <div class="species-actions">
        <button id="btn-species-pet" class="species-pet-btn" type="button">🐾 Gratouille${pets > 0 ? ` (×${pets})` : ""}</button>
        <button id="btn-species-save" class="btn-primary" type="button">✓ Baptiser</button>
      </div>
    `;

    const input = $("species-name-input");
    body.querySelectorAll("[data-species-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        input.value = btn.dataset.speciesPick || "";
        input.focus();
      });
    });
    $("btn-species-save").addEventListener("click", () => {
      const saved = E().setNamedSpecies(input.value || "Exglü");
      A().playCraft();
      showLoreToast({
        loreId: "208",
        text: `Espèce baptisée : ${saved} ! Faites-lui une gratouille quand vous voulez.`,
        newClues: [],
        newProgress: [],
        victory: false
      });
      closeSpeciesModal();
    });
    $("btn-species-pet").addEventListener("click", () => {
      const cnt = E().petNamedSpecies();
      A().playGain();
      $("btn-species-pet").textContent = `🐾 Gratouille (×${cnt})`;
    });
  }

  // ==================== IPH DETAIL & CONVERSION CONFIRMATION ====================
  function openIphDetailModal() {
    $("iph-detail-modal").classList.remove("hidden");
    renderIphDetailModal();
    syncActiveMenuButtons();
  }

  function closeIphDetailModal() {
    $("iph-detail-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderIphDetailModal() {
    const snap = E().getSnapshot();
    const st = snap.state;
    const isEasy = snap.difficulty === "easy";
    const startIph = isEasy ? 7 : 6;
    const devLeft = snap.devsTotal - snap.devsDoneCount;
    const isLow = st.iph <= 1;

    $("iph-detail-body").innerHTML = `
      <div class="save-summary-grid">
        <div class="save-stat"><strong style="color:${isLow ? "var(--crimson)" : "var(--cyan)"};">${st.iph}</strong><span>IPH actuels</span></div>
        <div class="save-stat"><strong>${startIph}</strong><span>Départ (${isEasy ? "Facile" : "Normal"})</span></div>
        <div class="save-stat"><strong>+${devLeft}</strong><span>Dispo via Dévs</span></div>
      </div>
      <div class="intro-card">
        <strong>${G().glyphSvg("iph", 18)} Rôle des Inverseurs de Phase</strong>
        <span>Chaque <strong>activation de quartier</strong> coûte <strong>1 IPH</strong> (récolte en cascade + 1 évolution optionnelle). À <strong>0 IPH</strong> sans conversion ni développement disponible, vous êtes <strong>éjecté</strong> de la dimension — mais tout votre <strong>Lore, Indices, Progrès et Défis</strong> persistent !</span>
      </div>
      <div class="intro-card">
        <strong>⇄ Conversions de survie</strong>
        <span>Dépensez vos ressources en urgence pour stabiliser la réalité et gagner <strong>+1 IPH</strong> (1 tour de plus) :</span>
        <div class="save-quick-row" style="margin-top:8px;">
          <button id="iph-conv-mat-btn" class="save-btn primary" type="button" ${snap.canConvMatter ? "" : "disabled"}>2${G().glyphSvg("matter", 14)} → +1${G().glyphSvg("iph", 14)} (${snap.totals.matter || 0} dispo)</button>
          <button id="iph-conv-res-btn" class="save-btn primary" type="button" ${snap.canConvResearcher ? "" : "disabled"}>3${G().glyphSvg("researcher", 14)} → +1${G().glyphSvg("iph", 14)} (${snap.totals.researcher || 0} dispo)</button>
        </div>
      </div>
    `;

    const bm = $("iph-conv-mat-btn");
    if (bm && snap.canConvMatter) {
      bm.addEventListener("click", () => { closeIphDetailModal(); openConvModal("matter"); });
    }
    const br = $("iph-conv-res-btn");
    if (br && snap.canConvResearcher) {
      br.addEventListener("click", () => { closeIphDetailModal(); openConvModal("researcher"); });
    }
  }

  function openConvModal(res) {
    pendingConvRes = res;
    $("conv-modal").classList.remove("hidden");
    renderConvModal();
    syncActiveMenuButtons();
  }

  function closeConvModal() {
    pendingConvRes = null;
    $("conv-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderConvModal() {
    const res = pendingConvRes;
    if (!res) return;
    const snap = E().getSnapshot();
    const st = snap.state;
    const cost = res === "matter" ? 2 : 3;
    const label = res === "matter" ? "Matière étrange" : "Équipe de recherche";
    const have = snap.totals[res] || 0;
    const afterRes = Math.max(0, have - cost);
    const afterIph = st.iph + 1;

    $("conv-body").innerHTML = `
      <div class="conv-preview">
        <div class="conv-box neg">
          <strong>−${cost} ${G().glyphSvg(res, 18)}</strong>
          <span>${escapeHtml(label)}</span>
          <span>${have} → ${afterRes}</span>
        </div>
        <span class="conv-arrow" style="font-size:22px;font-weight:900;color:var(--muted);display:inline-block;">→</span>
        <div class="conv-box pos">
          <strong>+1 ${G().glyphSvg("iph", 18)}</strong>
          <span>Tour (IPH)</span>
          <span>${st.iph} → ${afterIph}</span>
        </div>
      </div>
      <p style="margin:0;font-size:13.5px;line-height:1.5;color:rgba(239,231,214,0.88);text-align:center;">
        Cette conversion consomme <strong>${cost} ${escapeHtml(label)}</strong> pour stabiliser la dimension et vous donner <strong>1 activation de quartier supplémentaire</strong> (+1 IPH). Vous pourrez toujours utiliser <strong>↩ Annuler</strong> juste après.
      </p>
      <div class="save-quick-row">
        <button id="conv-cancel-btn" class="btn-ghost" type="button">Annuler</button>
        <button id="conv-confirm-btn" class="btn-primary" type="button">✓ Confirmer (+1 IPH)</button>
      </div>
    `;

    $("conv-cancel-btn").addEventListener("click", closeConvModal);
    $("conv-confirm-btn").addEventListener("click", () => {
      const ok = E().convertToIph(res);
      if (ok) {
        A().playUnlock();
        showLoreToast({
          loreId: "IPH",
          text: `Conversion réussie : −${cost} ${label} → +1 IPH (${afterIph} restants).`,
          newClues: [],
          newProgress: [],
          victory: false
        });
      } else {
        A().playError();
      }
      closeConvModal();
    });
  }

  // ==================== RESOURCE DETAIL BREAKDOWN MODAL ====================
  function openResDetailModal() {
    $("res-detail-modal").classList.remove("hidden");
    renderResDetailModal();
    syncActiveMenuButtons();
  }

  function closeResDetailModal() {
    $("res-detail-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderResDetailModal() {
    const snap = E().getSnapshot();
    const st = snap.state;
    const resKeys = ["energy", "matter", "researcher", "plant", "animal", "knowledge", "diplo", "strati", "xeno", "artefact"];

    // Compute remaining needs across undone Developments
    const devNeeds = {};
    for (const dev of D().DEVELOPMENTS) {
      if (st.devsDone[dev.id]) continue;
      for (const [k, v] of Object.entries(dev.cost || {})) {
        devNeeds[k] = (devNeeds[k] || 0) + v;
      }
    }

    const totalAvail = resKeys.reduce((acc, k) => acc + (snap.totals[k] || 0), 0);
    const cardsHtml = resKeys.map((k) => {
      const def = G().get(k);
      const avail = snap.totals[k] || 0;
      const pills = [];
      let unlockedCap = 0;
      const dots = [];

      for (const rDef of D().RESERVES.filter((x) => x.res === k)) {
        const rs = st.reserves[rDef.id];
        if (!rs) continue;
        if (rs.unlocked) {
          const f = rs.slots.filter((s) => s === "filled").length;
          unlockedCap += rs.slots.length;
          pills.push(`<span class="res-src-pill">Réserve ${f}/${rs.slots.length}</span>`);
          rs.slots.forEach((s) => dots.push(`<span class="sdot ${s}" style="--rc:${def.color}"></span>`));
        } else {
          pills.push(`<span class="res-src-pill locked">Iris verrouillé (×${rs.slots.length})</span>`);
        }
      }

      for (const gDef of Object.values(D().GAUGES).filter((x) => x.res === k)) {
        const gs = st.gauges[gDef.id];
        if (!gs) continue;
        const f = gs.slots.filter((s) => s === "filled").length;
        unlockedCap += gs.slots.length;
        const gName = k === "artefact" ? "Reliquaire" : "Jauge";
        pills.push(`<span class="res-src-pill">${gName} ${f}/${gs.slots.length}</span>`);
        gs.slots.forEach((s) => dots.push(`<span class="sdot ${s}" style="--rc:${def.color}"></span>`));
      }

      for (const wDef of Object.values(D().WAREHOUSES)) {
        const col = wDef.cols.find((c) => c.res === k);
        if (!col) continue;
        const ws = st.warehouses[wDef.id];
        const slots = (ws && ws.cols[k]) || [];
        const f = slots.filter((s) => s === "filled").length;
        unlockedCap += slots.length;
        pills.push(`<span class="res-src-pill">Entrepôt ${f}/${slots.length}</span>`);
        slots.forEach((s) => dots.push(`<span class="sdot ${s}" style="--rc:${def.color}"></span>`));
      }

      if (k === "matter") pills.push(`<span class="res-src-pill conv">2 → +1 IPH</span>`);
      if (k === "researcher") pills.push(`<span class="res-src-pill conv">3 → +1 IPH</span>`);
      if (devNeeds[k] > 0) pills.push(`<span class="res-src-pill need">Dévs : ${devNeeds[k]} req.</span>`);

      return `
        <div class="res-detail-card ${avail > 0 ? "has-stock" : ""}" style="--rc:${def.color}">
          <div class="res-detail-head">
            <span class="res-detail-name">${G().glyphSvg(k, 20)}<span>${escapeHtml(def.label)}</span></span>
            <span class="res-detail-count">${avail} <small>/ ${unlockedCap}</small></span>
          </div>
          <div class="slot-dots" style="justify-content:flex-start;flex-wrap:wrap;grid-template-columns:repeat(auto-fill, 11px);display:flex;">${dots.join("") || `<span style="font-size:11px;color:var(--muted);">Aucun stockage actif</span>`}</div>
          <div class="res-detail-sources">${pills.join("")}</div>
        </div>
      `;
    }).join("");

    $("res-detail-body").innerHTML = `
      <div class="save-summary-grid">
        <div class="save-stat"><strong>${totalAvail}</strong><span>Total dispo</span></div>
        <div class="save-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Réserves</span></div>
        <div class="save-stat"><strong>${snap.devsDoneCount}/${snap.devsTotal}</strong><span>Développements</span></div>
      </div>
      <div class="res-detail-grid">${cardsHtml}</div>
    `;
  }

  // ==================== OFFLINE CACHE & FULL DOWNLOAD ====================
  const OFFLINE_SHELL_CACHE = "sssa-v4-shell-v1";
  const OFFLINE_ASSET_CACHE = "sssa-v4-assets-v1";
  const OFFLINE_CORE_PATHS = [
    "./",
    "index.html",
    "manifest.json",
    "versions.js",
    "css/v7.css",
    "js/glyphs.js",
    "js/audio.js",
    "js/lore-full.js",
    "js/data-demo.js",
    "js/card-art.js",
    "js/engine.js",
    "js/renderer.js",
    "js/ui.js"
  ];
  const OFFLINE_UI_ASSETS = [
    "assets/ui/intro.webp",
    "assets/ui/assistant.webp",
    "assets/ui/species.webp",
    "assets/ui/end-victory.webp",
    "assets/ui/end-ejection.webp"
  ];
  const offlineDlState = {
    active: false,
    done: 0,
    total: 0,
    bytes: 0,
    skipped: 0,
    failed: 0,
    cancelled: false,
    abortCtrl: null
  };
  const offlineSessionLoaded = new Set();

  function hasOfflineCacheApi() {
    return typeof caches !== "undefined" && typeof window !== "undefined" && Boolean(window.isSecureContext);
  }

  function registerOfflineServiceWorker() {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    if (typeof window === "undefined" || !window.isSecureContext) return;
    if (typeof location !== "undefined" && location.pathname && location.pathname.indexOf("/archive/") !== -1) return;
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
      .then((reg) => { if (reg && typeof reg.update === "function") reg.update().catch(() => {}); })
      .catch(() => {});
  }

  function collectOfflineAssetEntries() {
    const data = D();
    const out = [];
    const seen = new Set();
    const add = (rel) => {
      if (!rel) return;
      const fullRel = ASSET_BASE + rel;
      let absUrl = fullRel;
      try { absUrl = new URL(fullRel, location.href).href; } catch (_) {}
      if (seen.has(absUrl)) return;
      seen.add(absUrl);
      out.push({ rel: fullRel, absUrl });
    };
    (data.DISTRICTS || []).forEach((d) => add(`assets/districts_hex/${d.id}.webp`));
    (data.CARDS || []).forEach((c) => {
      Object.keys(c.stages || {}).forEach((sid) => add(`assets/cards/${c.id}-${sid}.webp`));
    });
    OFFLINE_UI_ASSETS.forEach((rel) => add(rel));
    return out;
  }

  function formatMo(bytes) {
    return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 1 : 2)} Mo`;
  }

  function updateOfflineProgressUi() {
    const progEl = $("offline-dl-progress");
    const barEl = $("offline-dl-bar");
    const countEl = $("offline-dl-count");
    const bytesEl = $("offline-dl-bytes");
    const metaEl = $("settings-offline-meta");
    const badgeEl = $("settings-offline-badge");
    const btnAll = $("b-offline-all");
    const btnClear = $("b-offline-clear");
    if (!offlineDlState.active) return;
    const pct = offlineDlState.total > 0 ? Math.min(100, Math.round((offlineDlState.done / offlineDlState.total) * 100)) : 0;
    if (progEl) progEl.classList.remove("hidden");
    if (barEl) barEl.style.width = `${pct}%`;
    if (countEl) countEl.textContent = `${offlineDlState.done}/${offlineDlState.total}`;
    if (bytesEl) bytesEl.textContent = formatMo(offlineDlState.bytes);
    if (badgeEl) {
      badgeEl.className = "offline-badge accent";
      badgeEl.textContent = `${pct}%`;
    }
    if (metaEl) metaEl.textContent = "Téléchargement de SSSA V4…";
    if (btnAll) {
      btnAll.textContent = "Annuler";
      btnAll.classList.add("cancel");
      btnAll.disabled = false;
    }
    if (btnClear) btnClear.disabled = true;
  }

  async function renderSettingsOfflineMeta() {
    const metaEl = $("settings-offline-meta");
    const badgeEl = $("settings-offline-badge");
    const progEl = $("offline-dl-progress");
    const btnAll = $("b-offline-all");
    const btnClear = $("b-offline-clear");
    if (!metaEl || !badgeEl) return;

    if (offlineDlState.active) {
      updateOfflineProgressUi();
      return;
    }

    if (progEl) progEl.classList.add("hidden");
    if (btnClear) btnClear.disabled = false;

    const entries = collectOfflineAssetEntries();
    const cacheApi = hasOfflineCacheApi();
    const cachedSet = new Set();

    if (cacheApi) {
      try {
        const cache = await caches.open(OFFLINE_ASSET_CACHE);
        const keys = await cache.keys();
        for (let i = 0; i < keys.length; i++) cachedSet.add(keys[i].url);
      } catch (_) {}
    } else {
      offlineSessionLoaded.forEach((u) => cachedSet.add(u));
    }

    if (offlineDlState.active) return;
    const hit = entries.filter((e) => cachedSet.has(e.absUrl)).length;
    const isComplete = entries.length > 0 && hit === entries.length;

    if (btnAll) {
      btnAll.textContent = isComplete ? "Revérifier le cache" : "Tout télécharger";
      btnAll.classList.remove("cancel");
      btnAll.disabled = false;
    }

    if (isComplete) {
      badgeEl.className = "offline-badge ok";
      badgeEl.textContent = "Prêt ✓";
      metaEl.textContent = cacheApi
        ? `SSSA V4 · ${hit}/${entries.length} en cache · Hors-ligne prêt`
        : `SSSA V4 · ${hit}/${entries.length} en session (HTTPS requis pour hors-ligne)`;
    } else {
      badgeEl.className = "offline-badge";
      badgeEl.textContent = `${hit}/${entries.length}`;
      metaEl.textContent = cacheApi
        ? `SSSA V4 · ${hit}/${entries.length} en cache · Wi-Fi recommandé`
        : `SSSA V4 · ${hit}/${entries.length} · Session uniquement (HTTPS requis pour hors-ligne)`;
    }

    if (btnClear) btnClear.classList.toggle("hidden", cachedSet.size === 0);
  }

  async function toggleOfflineDownload() {
    if (offlineDlState.active) {
      offlineDlState.cancelled = true;
      try { if (offlineDlState.abortCtrl) offlineDlState.abortCtrl.abort(); } catch (_) {}
      return;
    }

    const entries = collectOfflineAssetEntries();
    if (!entries.length) return;

    offlineDlState.active = true;
    offlineDlState.done = 0;
    offlineDlState.total = entries.length;
    offlineDlState.bytes = 0;
    offlineDlState.skipped = 0;
    offlineDlState.failed = 0;
    offlineDlState.cancelled = false;
    offlineDlState.abortCtrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const signal = offlineDlState.abortCtrl ? offlineDlState.abortCtrl.signal : undefined;
    updateOfflineProgressUi();

    const cacheApi = hasOfflineCacheApi();
    let assetCache = null;
    if (cacheApi) {
      try {
        const shellCache = await caches.open(OFFLINE_SHELL_CACHE);
        const baseHref = new URL(ASSET_BASE || "./", location.href).href;
        await Promise.allSettled(
          OFFLINE_CORE_PATHS.map(async (rel) => {
            const url = new URL(rel, baseHref).href;
            const existing = await shellCache.match(url);
            if (!existing) {
              const res = await fetch(url, { signal });
              if (res && res.ok) await shellCache.put(url, res);
            }
          })
        );
        assetCache = await caches.open(OFFLINE_ASSET_CACHE);
      } catch (_) {}
    }

    let cursor = 0;
    let lastPaint = 0;
    const CONCURRENCY = 6;

    const worker = async () => {
      while (!offlineDlState.cancelled) {
        const idx = cursor++;
        if (idx >= entries.length) break;
        const entry = entries[idx];
        try {
          if (assetCache) {
            const cached = await assetCache.match(entry.absUrl);
            if (cached) {
              offlineDlState.skipped++;
              offlineDlState.done++;
              offlineSessionLoaded.add(entry.absUrl);
              const now = Date.now();
              if (now - lastPaint > 100) {
                lastPaint = now;
                updateOfflineProgressUi();
              }
              continue;
            }
          }
          const res = await fetch(entry.absUrl, { signal });
          if (res && res.ok) {
            try {
              const blob = await res.clone().blob();
              offlineDlState.bytes += blob.size || 0;
            } catch (_) {}
            if (assetCache) {
              try { await assetCache.put(entry.absUrl, res); } catch (_) {}
            }
            offlineSessionLoaded.add(entry.absUrl);
          } else {
            offlineDlState.failed++;
          }
        } catch (err) {
          if (offlineDlState.cancelled || (err && err.name === "AbortError")) break;
          offlineDlState.failed++;
        }
        offlineDlState.done++;
        const now = Date.now();
        if (now - lastPaint > 100) {
          lastPaint = now;
          updateOfflineProgressUi();
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => worker()));

    const { cancelled, skipped, failed, bytes, done } = offlineDlState;
    offlineDlState.active = false;
    offlineDlState.abortCtrl = null;

    if (CA() && typeof CA().resetFailedAssets === "function") {
      CA().resetFailedAssets();
    }

    const fetched = Math.max(0, done - skipped - failed);
    if (cancelled) {
      saveMsg = { kind: "err", text: `Téléchargement annulé (${fetched} ajouté(s)).` };
    } else if (failed > 0) {
      saveMsg = { kind: "err", text: `Cache partiel : ${fetched} téléchargé(s), ${failed} erreur(s) (${formatMo(bytes)}).` };
    } else if (fetched === 0 && skipped > 0) {
      saveMsg = { kind: "ok", text: `Déjà complet en cache (${skipped} fichiers).` };
    } else {
      saveMsg = { kind: "ok", text: `${fetched} fichiers mis en cache (${formatMo(bytes)}).` };
    }

    if (!$("save-modal").classList.contains("hidden")) {
      renderSaveModal();
    }
  }

  async function clearOfflineCache() {
    if (offlineDlState.active) {
      offlineDlState.cancelled = true;
      try { if (offlineDlState.abortCtrl) offlineDlState.abortCtrl.abort(); } catch (_) {}
    }
    if (typeof caches !== "undefined") {
      try {
        await Promise.all([
          caches.delete(OFFLINE_ASSET_CACHE),
          caches.delete(OFFLINE_SHELL_CACHE)
        ]);
      } catch (_) {}
    }
    offlineSessionLoaded.clear();
    saveMsg = { kind: "ok", text: "Cache hors-ligne vidé." };
    if (!$("save-modal").classList.contains("hidden")) {
      renderSaveModal();
    }
  }

  // ==================== SAVE / RESUME / RESET CAMPAIGN MODAL ====================
  function openSaveModal() {
    saveMsg = { kind: "", text: "" };
    deleteArmedSlot = null;
    $("save-modal").classList.remove("hidden");
    renderSaveModal();
    syncActiveMenuButtons();
  }

  function closeSaveModal() {
    deleteArmedSlot = null;
    $("save-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function formatSaveDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + " " +
        d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "";
    }
  }

  function renderSaveModal() {
    const snap = E().getSnapshot();
    const st = snap.state;
    const leg = snap.legacy || {};
    const slots = E().listSaveSlots();
    const modeLbl = snap.difficulty === "easy" ? "Facile" : "Normal";
    const loreTotal = Object.keys(D().LORE || {}).length || 109;
    const chalDone = Object.values(leg.challenges || {}).filter(Boolean).length;
    const cluesCnt = Object.keys(leg.clues || {}).length;
    const progCnt = Object.keys(leg.progress || {}).length;

    const activeIdx = snap.activeSlot != null ? snap.activeSlot : 0;
    const slotsHtml = slots.map((s, idx) => {
      const isAct = idx === activeIdx;
      if (!s) {
        return `
          <div class="save-slot-card">
            <div class="save-slot-meta">
              <strong>Campagne ${idx + 1}</strong>
              <span>Emplacement libre</span>
            </div>
            <div class="save-slot-actions">
              <button class="save-btn primary" data-new-campaign="${idx}" type="button">+ Nouvelle campagne</button>
            </div>
          </div>
        `;
      }
      const sm = s.summary || {};
      const sMode = sm.difficulty === "easy" ? "Facile" : "Normal";
      return `
        <div class="save-slot-card filled ${isAct ? "active" : ""}">
          <div class="save-slot-meta">
            <strong>Campagne ${idx + 1}${isAct ? `<span class="save-active-tag">ACTIVE</span>` : ""} · ${formatSaveDate(s.savedAt)}</strong>
            <span>${sMode} · Tour ${sm.turn || 0} · ${sm.iph || 0} IPH · ★${sm.vp || 0} · Lore ${sm.loreCount || 0}/${loreTotal} · Défis ${sm.chalCount || 0}/8</span>
          </div>
          <div class="save-slot-actions">
            ${isAct
              ? `<button class="save-btn primary" id="save-resume-active" type="button">▶ Reprendre</button>`
              : `<button class="save-btn primary" data-load-slot="${idx}" type="button">Reprendre</button>`}
            <button class="save-btn del ${deleteArmedSlot === idx ? "armed" : ""}" data-del-slot="${idx}" type="button" title="${deleteArmedSlot === idx ? "Cliquer pour confirmer la suppression" : "Supprimer"}">${deleteArmedSlot === idx ? "Confirmer ?" : "✕"}</button>
          </div>
        </div>
      `;
    }).join("");

    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const canFs = Boolean(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    const isMuted = A().isMuted();

    const body = $("save-body");
    body.innerHTML = `
      <div class="v3-settings-grid">
        <div class="v3-setting-row">
          <span>Difficulté</span>
          <div class="diff-bar" role="group" aria-label="Difficulté">
            <button class="diff-btn ${snap.difficulty === "easy" ? "active" : ""}" data-save-diff="easy" type="button">Facile · 7</button>
            <button class="diff-btn ${snap.difficulty === "normal" ? "active" : ""}" data-save-diff="normal" type="button">Normal · 6</button>
          </div>
        </div>
        <div class="v3-setting-row">
          <span>Audio</span>
          <button id="save-sound-toggle" class="v3-toggle-btn ${!isMuted ? "on" : ""}" type="button">${isMuted ? "OFF" : "ON"}</button>
        </div>
        ${canFs ? `
        <div class="v3-setting-row">
          <span>Plein écran</span>
          <button id="save-fs-toggle" class="v3-toggle-btn ${isFs ? "on" : ""}" type="button">${isFs ? "Quitter" : "Activer"}</button>
        </div>` : ""}
        <div id="settings-offline-row" class="v3-setting-row settings-offline-row">
          <div class="offline-head">
            <div class="offline-lbl">
              <strong><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4"/><path d="M4 17.5A3.5 3.5 0 0 0 7.5 21h9a3.5 3.5 0 0 0 3.5-3.5"/></svg> Téléchargement complet</strong>
              <span id="settings-offline-meta">Vérification du cache…</span>
            </div>
            <span id="settings-offline-badge" class="offline-badge">—</span>
          </div>
          <div id="offline-dl-progress" class="offline-progress-wrap hidden">
            <div class="offline-progress-track"><div id="offline-dl-bar" class="offline-progress-bar"></div></div>
            <div class="offline-progress-txt"><span id="offline-dl-count">0/0</span><span id="offline-dl-bytes">0 Mo</span></div>
          </div>
          <div class="offline-actions">
            <button id="b-offline-all" type="button" class="offline-btn">Tout télécharger</button>
            <button id="b-offline-clear" type="button" class="offline-btn-clear hidden" title="Vider le cache hors-ligne" aria-label="Vider le cache hors-ligne"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
          </div>
        </div>
      </div>

      <div class="save-summary-grid">
        <div class="save-stat"><strong>${modeLbl}</strong><span>Mode</span></div>
        <div class="save-stat"><strong>T${st.turn} · ${st.iph}</strong><span>Tour / IPH</span></div>
        <div class="save-stat"><strong>★${st.vp}</strong><span>Score (${leg.bestPv || 0})</span></div>
        <div class="save-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Réserves</span></div>
        <div class="save-stat"><strong>${(leg.discoveredLore || []).length}/${loreTotal}</strong><span>Lore</span></div>
        <div class="save-stat"><strong>${cluesCnt} / ${progCnt}</strong><span>Indices / Prog.</span></div>
        <div class="save-stat"><strong>${chalDone}/8</strong><span>Défis</span></div>
      </div>

      <div class="save-section-lbl">Campagnes (sauvegarde automatique dans chaque slot)</div>
      <div class="save-slot-list">${slotsHtml}</div>

      <div class="save-quick-row">
        <button id="save-new-run-btn" class="btn-ghost" type="button">↻ Nouvelle plongée (garder Lore)</button>
      </div>

      ${saveMsg.text ? `<div class="save-msg ${saveMsg.kind}">${escapeHtml(saveMsg.text)}</div>` : ""}

      <div class="save-quick-row">
        <button id="save-export-btn" class="btn-ghost" type="button">⤓ Exporter (.json)</button>
        <button id="save-import-btn" class="btn-ghost" type="button">⤒ Importer (.json)</button>
      </div>
    `;

    body.querySelectorAll("[data-save-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.saveDiff || "normal";
        const restart = E().getSnapshot().state.turn > 0;
        E().setDifficulty(mode, restart);
        A().playActivate();
        if (restart) $("end-modal").classList.add("hidden");
        renderSaveModal();
      });
    });
    const sndBtn = $("save-sound-toggle");
    if (sndBtn) {
      sndBtn.addEventListener("click", () => {
        A().toggleMute();
        renderSaveModal();
      });
    }
    const fsToggle = $("save-fs-toggle");
    if (fsToggle) {
      fsToggle.addEventListener("click", () => {
        const root = document.documentElement;
        try {
          if (document.fullscreenElement || document.webkitFullscreenElement) {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
          } else {
            if (root.requestFullscreen) root.requestFullscreen();
            else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
          }
        } catch (_) {}
      });
    }

    const btnOfflineAll = $("b-offline-all");
    if (btnOfflineAll) btnOfflineAll.addEventListener("click", () => toggleOfflineDownload());
    const btnOfflineClear = $("b-offline-clear");
    if (btnOfflineClear) btnOfflineClear.addEventListener("click", () => clearOfflineCache());
    renderSettingsOfflineMeta();

    const resAct = $("save-resume-active");
    if (resAct) resAct.addEventListener("click", closeSaveModal);
    $("save-new-run-btn").addEventListener("click", () => {
      E().newRun();
      A().playActivate();
      $("end-modal").classList.add("hidden");
      closeSaveModal();
      R().fitWorld(false);
    });
    $("save-export-btn").addEventListener("click", () => {
      const json = JSON.stringify(E().exportSaveData(), null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sssa-v4-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      saveMsg = { kind: "ok", text: "Sauvegarde .json téléchargée." };
      renderSaveModal();
    });
    $("save-import-btn").addEventListener("click", () => $("save-import-input").click());

    body.querySelectorAll("[data-new-campaign]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.newCampaign);
        deleteArmedSlot = null;
        E().startNewCampaign(idx);
        A().playActivate();
        $("end-modal").classList.add("hidden");
        closeSaveModal();
        R().fitWorld(false);
      });
    });
    body.querySelectorAll("[data-load-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.loadSlot);
        if (E().loadFromSlot(idx)) {
          A().playCraft();
          $("end-modal").classList.add("hidden");
          closeSaveModal();
          R().fitWorld(false);
        }
      });
    });
    body.querySelectorAll("[data-del-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delSlot);
        if (deleteArmedSlot !== idx) {
          deleteArmedSlot = idx;
          saveMsg = { kind: "err", text: `Cliquez à nouveau sur « Confirmer ? » pour effacer l'emplacement ${idx + 1}.` };
          renderSaveModal();
          return;
        }
        deleteArmedSlot = null;
        E().deleteSlot(idx);
        saveMsg = { kind: "ok", text: `Emplacement ${idx + 1} effacé.` };
        renderSaveModal();
      });
    });
  }

  // ==================== LORE TOAST & APPARTEMENTS MODAL ====================
  function showLoreToast(ev) {
    if (!ev || ev.silent) return;
    const toast = $("lore-toast");
    const chips = [];
    (ev.newClues || []).forEach((cid) => {
      chips.push(`<span class="lore-chip">◈ ${cid} · ${escapeHtml(D().CLUES[cid])}</span>`);
    });
    (ev.newProgress || []).forEach((pid) => {
      chips.push(`<span class="lore-chip prog">✦ ${pid} · ${escapeHtml(D().PROGRESS[pid])}</span>`);
    });
    if (ev.victory) chips.push(`<span class="lore-chip win">★ CAMPAGNE ACCOMPLIE</span>`);

    toast.innerHTML = `
      <div class="lore-toast-head">
        <span class="lore-code">■${ev.loreId} · Assistant Digital</span>
        <span class="lore-toast-actions">
          <span style="font-size:11px;color:var(--muted);">Ouvrir →</span>
          <button id="lore-toast-close" class="lore-toast-close" type="button" aria-label="Fermer">✕</button>
        </span>
      </div>
      <p class="lore-toast-txt">${escapeHtml(ev.text)}</p>
      ${chips.length ? `<div class="lore-toast-chips">${chips.join("")}</div>` : ""}
    `;
    const closeBtn = $("lore-toast-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        clearTimeout(toastTimer);
        toast.classList.add("hidden");
      });
    }
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), ev.victory ? 12000 : 7500);
  }

  function openLoreModal(tab) {
    if (tab) loreTab = tab;
    craftMsg = { kind: "", text: "" };
    E().markLoreRead();
    $("lore-modal").classList.remove("hidden");
    const loreTitleEl = document.querySelector("#lore-modal .modal-title");
    if (loreTitleEl && !loreTitleEl.querySelector(".ui-art-avatar")) {
      const av = document.createElement("img");
      av.className = "ui-art-avatar";
      av.src = `${ASSET_BASE}assets/ui/assistant.webp`;
      av.alt = "Assistant Digital";
      av.onerror = () => av.remove();
      loreTitleEl.prepend(av);
    }
    renderLoreModal();
    syncActiveMenuButtons();
  }

  function closeLoreModal() {
    $("lore-modal").classList.add("hidden");
    syncActiveMenuButtons();
  }

  function renderLoreModal() {
    const snap = E().getSnapshot();
    const leg = snap.legacy;
    const clueIds = Object.keys(leg.clues || {}).map(Number).sort((a, b) => a - b);
    const progIds = Object.keys(leg.progress || {}).map(Number).sort((a, b) => a - b);
    const loreIds = (leg.discoveredLore || []).slice().reverse();

    $("tab-clues-cnt").textContent = String(clueIds.filter((id) => !leg.clues[id].used).length);
    $("tab-prog-cnt").textContent = String(progIds.length);
    $("tab-lore-cnt").textContent = String(loreIds.length);
    const chals = D().CHALLENGES || [];
    const chDone = chals.filter((c) => leg.challenges && leg.challenges[c.id]).length;
    const chEl = $("tab-chal-cnt");
    if (chEl) chEl.textContent = `${chDone}/${chals.length}`;

    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === loreTab);
    });

    const body = $("lore-modal-body");

    if (loreTab === "clues") {
      selClues = selClues.filter((id) => leg.clues[id] && !leg.clues[id].used);
      const a = selClues[0];
      const b = selClues[1];
      const key = a && b ? `${Math.min(a, b)}${Math.max(a, b)}` : "—";
      const hasMatch = a && b && Boolean(D().STUDY_TABLE[key]);

      body.innerHTML = `
        <div class="craft-bench">
          <div class="craft-slot ${a ? "filled" : ""}">${a ? `${a} · ${escapeHtml(D().CLUES[a])}` : "Indice 1"}</div>
          <span class="craft-op">‖</span>
          <div class="craft-slot ${b ? "filled" : ""}">${b ? `${b} · ${escapeHtml(D().CLUES[b])}` : "Indice 2"}</div>
          <span class="craft-op">→</span>
          <div class="craft-preview ${hasMatch ? "match" : ""}">${key}</div>
          <button id="btn-craft-clue" class="craft-go" type="button" ${a && b ? "" : "disabled"}>Étudier</button>
        </div>
        <div class="craft-msg ${craftMsg.kind}">${escapeHtml(craftMsg.text)}</div>
        <div class="chip-grid">
          ${clueIds.length ? clueIds.map((id) => {
            const used = leg.clues[id].used;
            const sel = selClues.includes(id);
            return `
              <button class="legacy-chip ${used ? "used" : ""} ${sel ? "selected" : ""}" data-clue="${id}" type="button" ${used ? "disabled" : ""}>
                <span class="legacy-num">${id}</span>
                <span>${escapeHtml(D().CLUES[id])}</span>
              </button>
            `;
          }).join("") : `<div style="color:var(--muted);font-size:13px;grid-column:1/-1;text-align:center;padding:18px;">Explorez les sceaux ■xxx pour récolter des indices persistants.</div>`}
        </div>
      `;

      body.querySelectorAll("[data-clue]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.clue);
          if (selClues.includes(id)) selClues = selClues.filter((x) => x !== id);
          else if (selClues.length < 2) selClues.push(id);
          else selClues = [selClues[1], id];
          craftMsg = { kind: "", text: "" };
          renderLoreModal();
        });
      });
      const go = $("btn-craft-clue");
      if (go) go.addEventListener("click", () => {
        const res = E().combineClues(selClues[0], selClues[1]);
        if (res.ok) {
          A().playCraft();
          selClues = [];
          craftMsg = { kind: "ok", text: `■${res.resultId} débloqué !` };
        } else {
          A().playError();
          craftMsg = { kind: "err", text: res.reason };
        }
        renderLoreModal();
      });
    } else if (loreTab === "progress") {
      selProgs = selProgs.filter((id) => leg.progress[id]);
      const a = selProgs[0];
      const b = selProgs[1];
      const sum = a && b ? a + b : "—";
      const hasMatch = a && b && Boolean(D().LORE[a + b]);

      body.innerHTML = `
        <div class="craft-bench">
          <div class="craft-slot prog ${a ? "filled" : ""}">${a ? `${a} · ${escapeHtml(D().PROGRESS[a])}` : "Progrès 1"}</div>
          <span class="craft-op">+</span>
          <div class="craft-slot prog ${b ? "filled" : ""}">${b ? `${b} · ${escapeHtml(D().PROGRESS[b])}` : "Progrès 2"}</div>
          <span class="craft-op">=</span>
          <div class="craft-preview ${hasMatch ? "match" : ""}">${sum}</div>
          <button id="btn-craft-prog" class="craft-go" type="button" ${a && b ? "" : "disabled"}>Additionner</button>
        </div>
        <div class="craft-msg ${craftMsg.kind}">${escapeHtml(craftMsg.text)}</div>
        <div class="chip-grid">
          ${progIds.length ? progIds.map((id) => {
            const sel = selProgs.includes(id);
            const pLabel = id === 208 && leg.namedSpecies ? `${leg.namedSpecies} 🐾` : D().PROGRESS[id];
            return `
              <button class="legacy-chip prog ${sel ? "selected" : ""}" data-prog="${id}" type="button">
                <span class="legacy-num">${id}</span>
                <span>${escapeHtml(pLabel)}</span>
              </button>
            `;
          }).join("") : `<div style="color:var(--muted);font-size:13px;grid-column:1/-1;text-align:center;padding:18px;">Aucun progrès découvert pour l'instant.</div>`}
        </div>
        ${leg.progress[208] ? `
          <div class="species-banner">
            <span>🐾 ${leg.namedSpecies ? escapeHtml(leg.namedSpecies) : "Espèce sans nom"}${(leg.speciesPets || 0) > 0 ? ` · ×${leg.speciesPets} gratouilles` : ""}</span>
            <div style="display:flex;gap:6px;">
              <button id="btn-prog-pet" class="species-chip" type="button">🐾 Gratouille</button>
              <button id="btn-prog-rename" class="species-chip" type="button">✎ Renommer</button>
            </div>
          </div>
        ` : ""}
      `;

      const petBtn = $("btn-prog-pet");
      if (petBtn) petBtn.addEventListener("click", () => { E().petNamedSpecies(); A().playGain(); renderLoreModal(); });
      const renBtn = $("btn-prog-rename");
      if (renBtn) renBtn.addEventListener("click", openSpeciesModal);

      body.querySelectorAll("[data-prog]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.prog);
          if (selProgs.includes(id)) selProgs = selProgs.filter((x) => x !== id);
          else if (selProgs.length < 2) selProgs.push(id);
          else selProgs = [selProgs[1], id];
          craftMsg = { kind: "", text: "" };
          renderLoreModal();
        });
      });
      const go = $("btn-craft-prog");
      if (go) go.addEventListener("click", () => {
        const res = E().combineProgress(selProgs[0], selProgs[1]);
        if (res.ok) {
          A().playVictory();
          selProgs = [];
          craftMsg = { kind: "ok", text: `■${res.resultId} révélé !` };
          if (res.loreInfo && res.loreInfo.victory) closeLoreModal();
        } else {
          A().playError();
          craftMsg = { kind: "err", text: res.reason };
        }
        renderLoreModal();
      });
    } else if (loreTab === "challenges") {
      const chals = D().CHALLENGES || [];
      body.innerHTML = `
        <div class="chal-grid">
          ${chals.map((c) => {
            const done = Boolean(leg.challenges && leg.challenges[c.id]);
            return `
              <div class="chal-card ${done ? "done" : ""}">
                <span>${G().glyphSvg(c.glyph, 18)}</span>
                <span class="chal-text">
                  <span class="chal-title">${escapeHtml(c.label)}</span>
                  ${c.flavor ? `<span class="chal-flavor">${escapeHtml(c.flavor)}</span>` : ""}
                </span>
                <span style="margin-left:auto;">${done ? "✓" : "○"}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const intro = D().ASSISTANT_INTRO;
      const wl = D().WORLD_LORE || {};
      const archiveHtml = (wl.prologue || wl.archiveSumerFull) ? `
        <details class="lore-archive-box">
          <summary>◈ Archive Sumérienne &amp; Prologue de la Station</summary>
          <div class="lore-archive-body">
            ${wl.prologue ? `<p><strong>Prologue :</strong> ${escapeHtml(wl.prologue)}</p>` : ""}
            ${wl.archiveSumerFull ? `<p><strong>Sur les anciens Sumériens :</strong> ${escapeHtml(wl.archiveSumerFull)}</p>` : ""}
            ${wl.sssaDesc ? `<p class="lore-archive-note">${escapeHtml(wl.sssaDesc)}</p>` : ""}
          </div>
        </details>
      ` : "";
      body.innerHTML = `
        <div class="lore-entry assistant">
          <div class="lore-code">◈ ${escapeHtml(intro.code)} · ${escapeHtml(intro.title)}</div>
          <p>${escapeHtml(intro.text)}</p>
        </div>
        ${archiveHtml}
        ${loreIds.map((lid) => {
          const entry = D().LORE[lid];
          if (!entry) return "";
          const is208 = Number(lid) === 208;
          const chips = [];
          if (entry.clue && D().CLUES[entry.clue]) {
            chips.push(`<span class="lore-chip">◈ ${entry.clue} · ${escapeHtml(D().CLUES[entry.clue])}</span>`);
          }
          const pIds = [...(entry.progress ? [entry.progress] : []), ...(Array.isArray(entry.progressList) ? entry.progressList : [])];
          pIds.forEach((pid) => {
            if (D().PROGRESS[pid]) chips.push(`<span class="lore-chip prog">✦ ${pid} · ${escapeHtml(D().PROGRESS[pid])}</span>`);
          });
          return `
            <div class="lore-entry ${entry.victory ? "victory" : ""}">
              <div class="lore-code">■${lid}${is208 && leg.namedSpecies ? ` · 🐾 ${escapeHtml(leg.namedSpecies)}` : ""}</div>
              <p>${escapeHtml(entry.text)}</p>
              ${chips.length ? `<div class="lore-toast-chips" style="margin-top:8px;">${chips.join("")}</div>` : ""}
              ${is208 ? `<div style="margin-top:8px;"><button class="species-chip" data-open-species="1" type="button">✎ Baptiser / Gratouille${(leg.speciesPets || 0) > 0 ? ` (×${leg.speciesPets})` : ""}</button></div>` : ""}
            </div>
          `;
        }).join("")}
      `;
      body.querySelectorAll("[data-open-species]").forEach((btn) => {
        btn.addEventListener("click", openSpeciesModal);
      });
    }
  }

  function renderEndOverlay(snap) {
    const over = snap.state.over;
    const modal = $("end-modal");
    if (!over) {
      modal.classList.add("hidden");
      return;
    }

    const emb = $("end-emblem");
    const title = $("end-title");
    const lore = $("end-lore");

    const endings = (D().WORLD_LORE && D().WORLD_LORE.endings) || {};
    if (over === "victory_campaign") {
      emb.className = "end-emblem victory";
      emb.textContent = "✦";
      title.textContent = "Portail Stabilisé · ■131";
      lore.textContent = D().LORE[131].text;
    } else if (over === "victory_station") {
      emb.className = "end-emblem victory";
      emb.textContent = "⬡";
      title.textContent = "Station Complète";
      lore.textContent = endings.victory_station || "Toutes les réserves de la station sont débloquées. La dimension reste stable — mais les anciens sumériens cachent encore le secret de ■131.";
    } else {
      emb.className = "end-emblem ejected";
      emb.textContent = "⊘";
      title.textContent = "Éjection Dimensionnelle";
      lore.textContent = endings.ejected || "Vos inverseurs de phase se sont éteints. Tout ce que vous avez bâti s'estompe… mais vos indices et progrès persistent dans l'Assistant Digital.";
    }

    const endBox = modal.querySelector(".end-modal");
    if (endBox) {
      const src = over === "victory_campaign" || over === "victory_station"
        ? `${ASSET_BASE}assets/ui/end-victory.webp`
        : `${ASSET_BASE}assets/ui/end-ejection.webp`;
      let banner = endBox.querySelector(".ui-art-banner.end-art");
      if (!banner) {
        banner = document.createElement("img");
        banner.className = "ui-art-banner end-art";
        banner.alt = "";
        banner.onerror = () => {
          banner.remove();
          emb.classList.remove("hidden");
        };
        endBox.insertBefore(banner, emb);
      }
      banner.src = src;
      emb.classList.add("hidden");
    }

    const cluesCount = Object.keys(snap.legacy.clues || {}).length;
    const progCount = Object.keys(snap.legacy.progress || {}).length;
    const modeLbl = snap.difficulty === "easy" ? "Facile" : "Normal";
    $("end-stats").innerHTML = `
      <div class="end-stat"><strong>${snap.state.vp}</strong><span>★ Points (${modeLbl})</span></div>
      <div class="end-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Réserves</span></div>
      <div class="end-stat"><strong>${cluesCount} / ${progCount}</strong><span>Indices / Progrès</span></div>
    `;

    modal.classList.remove("hidden");
  }

  function handleFx(ev) {
    if (!ev) return;
    if (ev.type === "lore") {
      A().playLore();
      showLoreToast(ev);
      if (Number(ev.loreId) === 208 && ev.needsNaming) {
        setTimeout(() => openSpeciesModal(), 450);
      }
    } else if (ev.type === "challenge_unlocked") {
      A().playCraft();
      showLoreToast({
        loreId: "DÉFI",
        text: `Défi accompli : ${ev.label}`,
        newClues: [],
        newProgress: [],
        victory: false
      });
    } else if (ev.type === "gain") {
      A().playGain();
    } else if (ev.type === "spend") {
      A().playSpend();
    } else if (ev.type === "pause_hit" || ev.type === "blocked") {
      A().playPauseHit();
    } else if (ev.type === "card_fire") {
      A().playPulseHop();
    } else if (ev.type === "card_evolve") {
      A().playUnlock();
    } else if (ev.type === "victory") {
      A().playVictory();
    } else if (ev.type === "ejected") {
      A().playPauseHit();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})(window);
