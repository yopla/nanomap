/*
 * GALACTIC V1 — Floating HUD, Vaisseau Astrolabe-9 Drawer, Full-Frame Card View & Terminal K.O.S.M.O.
 */
(function (global) {
  "use strict";

  const G = () => global.GALACTIC_GLYPHS;
  const D = () => global.GALACTIC_DATA;
  const E = () => global.GALACTIC_ENGINE;
  const R = () => global.GALACTIC_RENDERER;
  const A = () => global.GALACTIC_AUDIO;
  const CA = () => global.GALACTIC_CARD_ART;

  const INTRO_KEY = "galactic_v1_intro_seen";
  const INTRO_COUNT = 5;
  const INTRO_LABELS = ["1 · Astrolabe", "2 · Sauts", "3 · Secteurs", "4 · Scan 7", "5 · K.O.S.M.O."];
  const RES_KEYS = ["plasma", "alloy", "biomass", "data", "relic"];

  const MENU_HELP = {
    idle:        "<strong>Comment jouer à Galactic :</strong> <strong>1)</strong> Touchez un secteur hexagone et validez <strong>Activer (−1 Saut)</strong> pour récolter ses 3 cartes en cascade · <strong>2)</strong> Choisissez <strong>1 évolution</strong> ou terminez · <strong>3)</strong> Validez <strong>4 Protocoles</strong> dans <strong>Vaisseau</strong> (7/7 Soutes) et décryptez le <strong>Signal Origine ■77</strong> dans <strong>K.O.S.M.O.</strong>",
    district:    "<strong>Activer un secteur :</strong> consomme <strong>1 Saut Hyperespace</strong>, coche 1 des 5 orbites du secteur, produit toutes ses cartes en cascade puis vous propose <strong>1 évolution</strong> (optionnelle).",
    evolve:      "<strong>Évolution (×1) :</strong> choisissez une carte verte ci-dessous pour passer au palier supérieur. Les sceaux <strong>■xx</strong> débloquent des Transmissions ; <strong>◇</strong> demande un Lien de synergie actif (L1–L4).",
    sonar:       "<strong>Scan 7 Astres :</strong> touchez n'importe quel astre <strong>turquoise clignotant</strong> pour sonder ressources et transmissions <strong>■xx</strong> jusqu'au Noyau d'Hélios-K.",
    lore:        "<strong>Terminal K.O.S.M.O. :</strong> associez <strong>2 Signaux ◈</strong> dans la Table de Décryptage (ex. <strong>01·04</strong>), ou <strong>additionnez 2 Équations ✦</strong> pour localiser le <strong>Signal Origine ■77</strong>. Tout persiste entre les dérives.",
    iph:         "<strong>Sauts Hyperespace :</strong> chaque activation de secteur coûte <strong>1 Saut</strong>. Vous gagnez <strong>+1 Saut</strong> par Protocole validé ou via les conversions d'urgence (<strong>2 Alliages</strong> ou <strong>2 Données</strong>).",
    conv:        "<strong>Conversion d'urgence :</strong> échange 2 Alliages ou 2 Données contre <strong>+1 Saut Hyperespace</strong>. Annulable immédiatement avec <strong>↩ Annuler</strong>.",
    res:         "<strong>5 Ressources :</strong> Plasma, Alliage, Biomasse, Données et Relique. Les cases dépensées (<strong>⊗</strong>) sont automatiquement recyclées lorsqu'une soute est pleine !",
    save:        "<strong>Paramètres &amp; Versions :</strong> réglez la difficulté (Exploration 6 Sauts / Standard 5 Sauts), le style visuel (<strong>Images</strong> avec fallback vectoriel pendant le chargement ou <strong>Vectoriel</strong> procédural), l'audio et vos 3 emplacements de campagne. Le <strong>Téléchargement complet</strong> met tout Galactic et ses 58 visuels en cache pour jouer hors-ligne.",
    card_detail: "<strong>Fiche Module Plein Cadre :</strong> basculez le mode plein visuel (<strong>👁</strong>), ouvrez l'arbre <strong>N0→N3</strong> (<strong>⑂</strong>), activez le secteur ou évoluez directement.",
    tree:        "<strong>Arbre d'évolution :</strong> visualise tous les paliers (<strong>N0 → N3</strong>), coûts, liens <strong>◇</strong> et transmissions <strong>■xx</strong>.",
    species:     "<strong>Rituel ■42 :</strong> donnez un nom de baptême à votre Drone Mascotte (conservé toute la campagne) et tapotez-lui l'antenne !",
    minimap:     "<strong>Carte Stellaire A–D :</strong> recentrez la caméra sur l'un des 4 secteurs ou posez des balises aide-mémoire.",
    station:     "<strong>Vaisseau Astrolabe-9 :</strong> gérez vos <strong>7 Soutes</strong> (3 actives + 4 verrouillées), vos 2 capsules tampons et vos <strong>6 Protocoles</strong> (+1 Saut, +★ et +1 Soute ouverte)."
  };

  let loreTab = "clues";
  let selClues = [];
  let selProgs = [];
  let craftMsg = { kind: "", text: "" };
  let toastTimer = 0;
  let introStep = 0;
  let minimapMode = "nav";
  let activeStamp = "◈";
  let openCardTreeId = null;
  let openCardDetailId = null;
  let cardDetailArtOnly = false;
  let cardDetailHelpOpen = false;
  let saveMsg = { kind: "", text: "" };
  let deleteArmedSlot = null;
  const HOVER_TIP_DELAY_MS = 850;
  let pendingConvRes = null;
  let barHelpOpen = false;
  let cardDetailRaf = 0;
  let tipTimer = 0;
  let tipPendingKey = "";
  let tipVisibleKey = "";
  let tipAnchorX = 0;
  let tipAnchorY = 0;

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

    if (CA() && typeof CA().onAssetLoad === "function") {
      CA().onAssetLoad(() => {
        if (!$("card-tree-modal").classList.contains("hidden") && openCardTreeId) {
          repaintCardTreeCanvases();
        }
        if (!$("intro-modal").classList.contains("hidden") && introStep === 0) {
          renderIntroModal();
        }
        if (!$("lore-modal").classList.contains("hidden") && loreTab === "journal") {
          renderLoreModal();
        }
        if (!$("species-modal").classList.contains("hidden")) {
          syncSpeciesArtSlot();
        }
        if (!$("end-modal").classList.contains("hidden")) {
          renderEndOverlay(E().getSnapshot());
        }
      });
    }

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
        const s = btn.dataset.sector || "all";
        R().focusSector(s, false);
        setActiveSectorBtn(s);
      });
    });
  }

  function setActiveSectorBtn(sector) {
    document.querySelectorAll(".sec-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.sector === sector);
    });
    const tag = $("cycle-focus-tag");
    if (tag) {
      const dist = D().DISTRICTS.find((d) => d.id === sector);
      if (dist) {
        tag.textContent = dist.code || dist.short.slice(0, 4);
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
    const dist = D().DISTRICTS.find((d) => d.id === target);
    if (dist) {
      tag.textContent = dist.code || dist.short.slice(0, 4);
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

  let fsFallbackTimer = 0;

  function clearFsFallbackTimer() {
    if (fsFallbackTimer) {
      clearTimeout(fsFallbackTimer);
      fsFallbackTimer = 0;
    }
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
    try { window.dispatchEvent(new Event("resize")); } catch (_) {}
  }

  function syncFullscreenUi() {
    clearFsFallbackTimer();
    updateFullscreenBtn();
    if (!$("save-modal").classList.contains("hidden")) renderSaveModal();
    notifyViewportChanged();
  }

  function toggleFullscreen() {
    clearFsFallbackTimer();
    const docEl = document.documentElement;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    const fsEnabled = document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;

    const enterPseudo = () => {
      clearFsFallbackTimer();
      if (!isFullscreenActive()) {
        document.body.classList.add("pseudo-fullscreen");
        try { window.scrollTo(0, 1); } catch (_) {}
        syncFullscreenUi();
      }
    };

    if (fsEl) {
      try {
        const p = exit && exit.call(document);
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}
      return;
    }
    if (document.body.classList.contains("pseudo-fullscreen")) {
      document.body.classList.remove("pseudo-fullscreen");
      syncFullscreenUi();
      return;
    }
    if (fsEnabled && typeof req === "function") {
      fsFallbackTimer = setTimeout(() => {
        fsFallbackTimer = 0;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) enterPseudo();
      }, 180);
      try {
        const p = req.call(docEl);
        if (p && typeof p.catch === "function") p.catch(() => enterPseudo());
        return;
      } catch (_) {
        enterPseudo();
        return;
      }
    }
    enterPseudo();
  }

  function bindStaticButtons() {
    const fsBtn = $("btn-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => toggleFullscreen());
      updateFullscreenBtn();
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
    $("btn-station").addEventListener("click", toggleStationDrawer);
    $("dock-close-btn").addEventListener("click", closeStationDrawer);
    $("station-backdrop").addEventListener("click", closeStationDrawer);
    $("btn-new").addEventListener("click", () => openSaveModal());
    $("save-close").addEventListener("click", closeSaveModal);
    $("save-modal").addEventListener("click", (e) => {
      if (e.target === $("save-modal")) closeSaveModal();
    });
    $("res-strip").addEventListener("click", openResDetailModal);
    $("dock-res-lbl").addEventListener("click", openResDetailModal);

    document.addEventListener("fullscreenchange", syncFullscreenUi);
    document.addEventListener("webkitfullscreenchange", syncFullscreenUi);
    window.addEventListener("resize", syncActionBarHeight);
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
          saveMsg = { kind: "ok", text: "Sauvegarde Galactic importée !" };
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
        if (e.key === "Escape") { closeIntroModal(true); return; }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (E().undo()) A().playPulseHop();
      } else if (e.key === "Escape") {
        $("legend-pop").classList.add("hidden");
        $("minimap-pop").classList.add("hidden");
        closeSpeciesModal();
        if (!$("card-tree-modal").classList.contains("hidden")) closeCardTreeModal();
        else if (!$("card-detail-modal").classList.contains("hidden")) closeCardDetailModal();
        else {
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
      { ico: G().glyphSvg("jump", 20), lbl: "1 Tour = 1 Saut" },
      { ico: G().glyphSvg("probe", 20), lbl: "Scan 7 Astres" },
      { ico: G().glyphSvg("lore", 20), lbl: "Transmission ■xx" }
    ];
    $("legend-pop").innerHTML = items.map((it) => `
      <div class="leg-item"><span class="leg-ico">${it.ico}</span><span>${it.lbl}</span></div>
    `).join("");
  }

  function renderAll(snap) {
    if (anyOverlayOpen()) hideCanvasTip();
    renderHud(snap);
    renderActionBar(snap);
    renderDock(snap);
    renderEndOverlay(snap);
    if (!$("minimap-pop").classList.contains("hidden")) renderMinimap(snap);
    if (!$("card-tree-modal").classList.contains("hidden") && openCardTreeId) renderCardTreeModal(openCardTreeId);
    if (!$("card-detail-modal").classList.contains("hidden") && openCardDetailId) renderCardDetailModal(openCardDetailId);
    if (!$("res-detail-modal").classList.contains("hidden")) renderResDetailModal();
    if (!$("iph-detail-modal").classList.contains("hidden")) renderIphDetailModal();
    if (!$("lore-modal").classList.contains("hidden")) renderLoreModal();
    if (!$("save-modal").classList.contains("hidden")) renderSaveModal();
    syncActiveMenuButtons();
    syncActionBarHeight();
  }

  function syncActionBarHeight() {
    const bar = $("hex-action-bar");
    if (!bar) return;
    const measure = () => {
      const h = Math.max(42, Math.round(bar.getBoundingClientRect().height || 48));
      document.documentElement.style.setProperty("--action-bar-h", `${h}px`);
    };
    measure();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(measure);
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
    if (anyOverlayOpen()) hideCanvasTip();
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

    $("hud-iph-glyph").innerHTML = G().glyphSvg("jump", 18);
    $("hud-iph-count").textContent = String(st.jumps);
    $("hud-pv-val").textContent = String(st.vp);
    $("hud-turn-val").textContent = String(st.turn || 0);
    $("hud-iph").classList.toggle("low", st.jumps <= 1);

    const convDot = $("hud-conv-dot");
    if (convDot) convDot.classList.toggle("hidden", !(snap.canConvAlloy || snap.canConvData));

    const undoBtn = $("btn-undo");
    if (undoBtn) {
      undoBtn.disabled = !snap.canUndo;
      undoBtn.classList.toggle("hidden", !snap.canUndo);
    }

    const unread = leg.unreadLore || 0;
    $("lore-unread").classList.toggle("hidden", unread <= 0);
    const activeClues = Object.values(leg.clues || {}).filter((c) => !c.used).length;
    const badge = $("lore-count");
    badge.textContent = String(activeClues);
    badge.classList.toggle("hidden", activeClues <= 0 || unread > 0);

    $("station-counter").textContent = `${snap.reservesUnlocked}/${snap.reservesTotal}`;
    const anyDevReady = !st.over && !st.activeTurn && D().DEVELOPMENTS.some((dev) => !st.devsDone[dev.id] && E().canAfford(dev.cost));
    $("station-dot").classList.toggle("hidden", !(anyDevReady || st.pendingReserveUnlock));

    const unlockedSet = new Set(Object.values(st.reserves).filter((r) => r.unlocked).map((r) => r.res));
    $("res-strip").innerHTML = RES_KEYS.map((k) => {
      const val = snap.totals[k] || 0;
      const dim = !unlockedSet.has(k) && val === 0;
      const cls = val > 0 ? "has-stock" : (dim ? "locked" : "");
      return `<span class="v3-res-medal ${cls}" title="${escapeHtml(G().get(k).label)}">${G().glyphSvg(k, 16)}<span>${val}</span></span>`;
    }).join("");
  }

  function computeDistrictProductionPreview(districtId) {
    const dist = D().DISTRICTS.find((d) => d.id === districtId);
    if (!dist) return {};
    const totals = {};
    const st = E().getSnapshot().state;
    if (districtId === "forge" && st.activePerms && st.activePerms.forge_plasma_boost) {
      totals.plasma = 1;
    }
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

    const bindHelp = () => {
      const hb = bar.querySelector("[data-bar-help]");
      if (hb) {
        hb.addEventListener("click", () => {
          barHelpOpen = !barHelpOpen;
          renderActionBar(E().getSnapshot());
        });
      }
    };

    if (st.pendingReserveUnlock) {
      bar.className = "v3-action-bar lime";
      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            <span style="color:var(--lime);">⬡</span>
            <span>Protocole validé · Ouvrez 1 Soute verrouillée</span>
          </div>
          <div class="v3-bar-actions">
            <button id="v3-open-station-btn" class="v3-bar-btn lime" type="button">Ouvrir Vaisseau</button>
          </div>
        </div>
      `;
      $("v3-open-station-btn").addEventListener("click", openStationDrawer);
      openStationDrawer();
      syncActionBarHeight();
      return;
    }

    const turn = st.activeTurn;

    if (turn && turn.phase === "sonar") {
      bar.className = "v3-action-bar cyan";
      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            ${G().glyphSvg("probe", 19)}
            <span>Scan 7 Astres · ×${turn.sonarRemaining} sonde${turn.sonarRemaining > 1 ? "s" : ""}</span>
            <span class="v3-bar-sub">Touchez un astre turquoise clignotant</span>
          </div>
          <div class="v3-bar-actions">
            <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="sonar" type="button" title="Aide Scan">?</button>
            <button id="ap-skip-sonar" class="v3-bar-btn primary" type="button">Passer →</button>
          </div>
        </div>
        ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.sonar}</div>` : ""}
      `;
      bindHelp();
      $("ap-skip-sonar").addEventListener("click", () => E().finishSonar());
      syncActionBarHeight();
      return;
    }

    if (turn && turn.phase === "evolve") {
      const dist = D().DISTRICTS.find((d) => d.id === turn.districtId);
      const dLabel = dist ? escapeHtml(dist.title) : "Secteur";
      const choices = [];
      if (dist) {
        for (const cid of dist.cardIds) {
          const card = E().getCard(cid);
          const stg = E().getCardStage(cid);
          for (const edge of ((stg && stg.next) || [])) {
            choices.push({
              card, stg, edge,
              canDo: E().canEvolveEdge(cid, edge),
              locked: Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink])
            });
          }
        }
      }
      const affCount = choices.filter((c) => c.canDo).length;
      bar.className = affCount > 0 ? "v3-action-bar lime" : "v3-action-bar";

      const cardsHtml = choices.length
        ? `<div class="v3-evo-strip">${choices.map((ch) => {
            const effCost = E().effectiveEvoCost(ch.edge);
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
        : `<div class="v3-bar-sub">Tous les modules de ce secteur sont au niveau MAX.</div>`;

      bar.innerHTML = `
        <div class="v3-bar-row">
          <div class="v3-bar-title">
            <span style="color:${dist ? dist.accent : "var(--lime)"};">▲</span>
            <span>${dLabel}</span>
            <span class="v3-bar-sub">${affCount > 0 ? `${affCount} évol. dispo` : "Cascade récoltée"}</span>
          </div>
          <div class="v3-bar-actions">
            <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="evolve" type="button" title="Aide Évolution">?</button>
            <button id="ap-finish-turn" class="v3-bar-btn primary" type="button">✓ Terminer</button>
          </div>
        </div>
        ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.evolve}</div>` : ""}
        ${cardsHtml}
      `;
      bindHelp();
      $("ap-finish-turn").addEventListener("click", () => {
        if (E().finishDistrictTurn()) A().playPulseHop();
      });
      bar.querySelectorAll(".v3-evo-card.ready").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (E().evolveCard(btn.dataset.evoCard, btn.dataset.evoTo)) A().playUnlock();
          else A().playError();
        });
      });
      syncActionBarHeight();
      return;
    }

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
          if (st.over) reason = "Expédition terminée";
          else if (st.jumps <= 0) reason = "0 Saut (convertissez ou validez un Protocole)";
          else if (used >= dist.maxSockets) reason = "Secteur saturé (5/5)";
        }
        const distFl = (D().SECTOR_FLAVOR && D().SECTOR_FLAVOR[dist.id]) || null;
        bar.className = "v3-action-bar";
        bar.innerHTML = `
          <div class="v3-bar-row">
            <div class="v3-bar-title">
              ${G().glyphSvg(dist.glyph, 19)}
              <span>${escapeHtml(dist.title)}</span>
              <span class="v3-bar-sub">${used}/${dist.maxSockets} · ${prodHtml}</span>
            </div>
            <div class="v3-bar-actions">
              <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="district" type="button" title="Aide Secteur">?</button>
              <button id="v3-bar-close" class="v3-bar-close" type="button" aria-label="Fermer">✕</button>
            </div>
          </div>
          ${distFl && distFl.tagline ? `<div class="v3-bar-flavor">${escapeHtml(distFl.tagline)}</div>` : ""}
          ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.district}</div>` : ""}
          <div class="v3-bar-row">
            <div class="v3-bar-actions">
              <button id="v3-act-dist-btn" class="v3-bar-btn primary" type="button" ${canAct ? "" : "disabled"}>
                ${G().glyphSvg("jump", 15)} ${canAct ? `Activer ${escapeHtml(dist.short)} (−1 Saut)` : escapeHtml(reason)}
              </button>
              ${card ? `<button id="v3-open-detail-btn" class="v3-bar-btn" type="button">⬡ Fiche · ${escapeHtml(card.title)}</button>` : ""}
              ${card ? `<button id="v3-open-tree-btn" class="v3-bar-btn" type="button">⑂ Arbre</button>` : ""}
            </div>
            ${!card ? `<span class="v3-bar-sub">Touchez un module hexagone pour ouvrir sa fiche</span>` : ""}
          </div>
        `;
        bindHelp();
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
        if (detailBtn && card) detailBtn.addEventListener("click", () => openCardDetailModal(card.id));
        const treeBtn = $("v3-open-tree-btn");
        if (treeBtn && card) treeBtn.addEventListener("click", () => openCardTreeModal(card.id));
        syncActionBarHeight();
        return;
      }
    }

    bar.className = barHelpOpen ? "v3-action-bar" : "v3-action-bar idle-slim";
    bar.innerHTML = `
      <div class="v3-bar-row" style="justify-content:center;">
        <span class="v3-bar-title" style="font-size:13px;">⬡ Touchez un secteur de l'Astrolabe-9</span>
        <button class="v3-bar-help-btn ${barHelpOpen ? "active" : ""}" data-bar-help="idle" type="button" title="Comment jouer">?</button>
      </div>
      ${barHelpOpen ? `<div class="v3-bar-help-box">${MENU_HELP.idle}</div>` : ""}
    `;
    bindHelp();
    syncActionBarHeight();
  }

  function renderDock(snap) {
    const st = snap.state;
    $("dock-res-counter").textContent = `${snap.reservesUnlocked}/${snap.reservesTotal}`;
    $("dock-dev-counter").textContent = `${snap.devsDoneCount}/${snap.devsTotal}`;
    $("dock-unlock-hint").classList.toggle("hidden", !st.pendingReserveUnlock);

    const grid = $("reserves-grid");
    grid.innerHTML = D().RESERVES.map((rDef) => {
      const rState = st.reserves[rDef.id];
      const def = G().get(rDef.res);
      const locked = !rState.unlocked;
      const unlockable = locked && st.pendingReserveUnlock;
      const filled = rState.slots.filter((s) => s === "filled").length;
      const dots = rState.slots.map((s) => `<span class="sdot ${s}" style="--rc:${def.color}"></span>`).join("");

      return `
        <button class="res-card ${locked ? "locked" : ""} ${unlockable ? "unlockable" : ""}" data-reserve="${rDef.id}" type="button" ${unlockable ? "" : "tabindex='-1'"} title="${escapeHtml(rDef.label || def.label)}">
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

    const gData = st.gauges.obs_data.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("data").color}"></span>`).join("");
    const gRelic = st.gauges.arc_relic.slots.map((s) => `<span class="sdot ${s}" style="--rc:${G().get("relic").color}"></span>`).join("");

    $("extra-stores").innerHTML = `
      <div class="mini-store">
        <div class="mini-store-head"><span>Tampon IA</span>${G().glyphSvg("data", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gData}</div>
      </div>
      <div class="mini-store">
        <div class="mini-store-head"><span>Coffre Astral</span>${G().glyphSvg("relic", 13)}</div>
        <div class="slot-dots" style="justify-content:flex-start;">${gRelic}</div>
      </div>
    `;

    const renderDevGroup = (group, label, cls) => {
      const list = D().DEVELOPMENTS.filter((d) => d.group === group);
      return `
        <div class="dev-group-lbl ${cls}"><span>◆</span><span>${label}</span></div>
        ${list.map((dev) => {
          const done = Boolean(st.devsDone[dev.id]);
          const ready = !done && !st.activeTurn && !st.pendingReserveUnlock && !st.over && E().canAfford(dev.cost);
          const jumpGain = dev.jumpGain != null ? dev.jumpGain : 1;
          const vpVal = dev.vp || 1;
          const rewHtml = done ? "✓" : `+${jumpGain}${G().glyphSvg("jump", 13)} +${vpVal}★`;
          return `
            <button class="dev-btn ${done ? "done" : ready ? "ready" : ""}" data-dev="${dev.id}" type="button" ${ready ? "" : "disabled"}>
              <span class="dev-btn-meta">
                <span class="dev-name">${escapeHtml(dev.title)}</span>
                <span class="dev-cost">${G().formatTokensHtml(dev.cost, { size: 15 })}</span>
              </span>
              <span class="dev-reward">${rewHtml}</span>
            </button>
          `;
        }).join("")}
      `;
    };

    const devList = $("dev-list");
    devList.innerHTML =
      renderDevGroup("propulsion", "Propulsion", "amber") +
      renderDevGroup("exobiologie", "Exobiologie", "") +
      renderDevGroup("singularite", "Singularité", "teal");

    devList.querySelectorAll(".dev-btn.ready").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().buyDevelopment(btn.dataset.dev)) A().playUnlock();
      });
    });
  }

  function canShowDesktopHoverTips() {
    try {
      if (global.matchMedia && global.matchMedia("(hover: none), (pointer: coarse)").matches) {
        return false;
      }
    } catch (_) {}
    return true;
  }

  function anyOverlayOpen() {
    const modalIds = [
      "intro-modal", "lore-modal", "iph-detail-modal", "conv-modal",
      "res-detail-modal", "save-modal", "end-modal", "card-detail-modal",
      "card-tree-modal", "species-modal", "minimap-pop"
    ];
    for (let i = 0; i < modalIds.length; i++) {
      const el = $(modalIds[i]);
      if (el && !el.classList.contains("hidden")) return true;
    }
    const dock = $("station-dock");
    if (dock && dock.classList.contains("open")) return true;
    return false;
  }

  function hideCanvasTip() {
    if (tipTimer) {
      clearTimeout(tipTimer);
      tipTimer = 0;
    }
    tipPendingKey = "";
    tipVisibleKey = "";
    const tip = $("canvas-tip");
    if (tip) tip.classList.add("hidden");
  }

  function buildCanvasTipHtml(hit) {
    if (!hit || hit.kind === "district") return "";
    if (hit.kind === "card") {
      const stg = E().getCardStage(hit.card.id);
      const vpStr = stg && stg.vp ? ` <span style="color:var(--gold);">★${stg.vp}</span>` : "";
      return `<strong style="color:${hit.card.accent};">${stg ? stg.label : "N0"}</strong> ${escapeHtml(hit.card.title)}${vpStr}`;
    }
    if (hit.kind === "district_header") {
      return `${G().glyphSvg(hit.district.glyph, 14)} <strong>${escapeHtml(hit.district.title)}</strong> · −1 ${G().glyphSvg("jump", 13)}`;
    }
    if (hit.kind === "store") {
      return `◈ Capsule tampon · cliquer pour le détail`;
    }
    if (hit.kind === "radar" || hit.kind === "radar_info") {
      const c = hit.cell;
      if (!c) {
        return `${G().glyphSvg("probe", 14)} Carte Stellaire · 7 Astres`;
      }
      if (E().getSnapshot().state.radarScanned[c.id]) {
        return `✓ ${escapeHtml(c.name || "Astre")} sondé`;
      }
      const parts = [];
      if (c.name) parts.push(`<strong>${escapeHtml(c.name)}</strong>`);
      if (c.cost) parts.push(G().formatTokensHtml(c.cost, { sign: "−", size: 14, cls: "g-neg" }));
      if (c.gain) parts.push(G().formatTokensHtml(c.gain, { sign: "+", size: 14, cls: "g-pos" }));
      if (c.loreId) parts.push(`${G().glyphSvg("lore", 14)} ■${c.loreId}`);
      return parts.join(" · ");
    }
    return "";
  }

  function positionCanvasTip(tip, sx, sy) {
    const tipW = Math.max(140, tip.offsetWidth || 190);
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tipW - 10, sx + 14))}px`;
    tip.style.top = `${Math.max(66, sy - 38)}px`;
  }

  function showCanvasTipNow(hit, sx, sy, key) {
    const tip = $("canvas-tip");
    if (!tip || !canShowDesktopHoverTips() || anyOverlayOpen()) {
      hideCanvasTip();
      return;
    }
    const html = buildCanvasTipHtml(hit);
    if (!html) {
      hideCanvasTip();
      return;
    }
    tip.innerHTML = html;
    tip.classList.remove("hidden");
    tipVisibleKey = key;
    tipPendingKey = "";
    positionCanvasTip(tip, sx, sy);
  }

  function renderCanvasTip(hit, sx, sy, pointerType) {
    if ((pointerType && pointerType !== "mouse") || !canShowDesktopHoverTips() || anyOverlayOpen() || !hit || hit.kind === "district") {
      hideCanvasTip();
      return;
    }

    const key = `${hit.kind}:${hit.id || ""}`;
    const tip = $("canvas-tip");

    // Once visible on this target after dwell delay, keep positioned while resting on same target
    if (tipVisibleKey === key && tip && !tip.classList.contains("hidden")) {
      positionCanvasTip(tip, sx, sy);
      return;
    }

    // Switched to another target: hide any previously shown tooltip immediately
    if (tipVisibleKey && tipVisibleKey !== key) {
      tipVisibleKey = "";
      if (tip) tip.classList.add("hidden");
    }

    // Require stationary desktop dwell (850 ms) before displaying the tooltip
    if (tipPendingKey !== key || Math.hypot(sx - tipAnchorX, sy - tipAnchorY) > 6 || !tipTimer) {
      if (tipTimer) clearTimeout(tipTimer);
      tipPendingKey = key;
      tipAnchorX = sx;
      tipAnchorY = sy;
      tipTimer = setTimeout(() => {
        tipTimer = 0;
        showCanvasTipNow(hit, tipAnchorX, tipAnchorY, key);
      }, HOVER_TIP_DELAY_MS);
    }
  }

  // ==================== 5-SLIDE INTRO / TUTORIAL ====================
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
      try { if (global.localStorage) global.localStorage.setItem(INTRO_KEY, "1"); } catch (_) {}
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
      const prologueText = escapeHtml((D().WORLD_LORE && D().WORLD_LORE.prologue) || "").replace("■77", "<strong>■77</strong>");
      const introBannerSrc = (CA() && typeof CA().getUiSpriteSrc === "function")
        ? CA().getUiSpriteSrc("assets/ui/intro.webp")
        : null;
      const heroArtHtml = introBannerSrc
        ? `<img class="ui-art-banner" src="${escapeHtml(introBannerSrc)}" alt="" />`
        : `<div style="display:flex;align-items:center;gap:12px;">${g("jump", 34)}${g("relic", 38)}${g("probe", 34)}</div>`;
      html = `
        <div class="intro-hero">
          ${heroArtHtml}
          <h2 class="intro-title">Galactic · L'Astrolabe-9 s'éveille</h2>
          <p class="intro-sub">${prologueText}</p>
          <div class="diff-bar" style="width:100%;max-width:360px;margin-top:4px;" role="group" aria-label="Choisir la difficulté">
            <button class="diff-btn ${curDiff === "easy" ? "active" : ""}" data-intro-diff="easy" type="button">Exploration · 6 Sauts</button>
            <button class="diff-btn ${curDiff === "normal" ? "active" : ""}" data-intro-diff="normal" type="button">Standard · 5 Sauts</button>
          </div>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>⬡ Victoire Vaisseau (1 Expédition)</strong>
            <span>Validez <strong>4 des 6 Protocoles</strong> pour ouvrir les <strong>7/7 Soutes</strong> de l'Astrolabe-9.</span>
          </div>
          <div class="intro-card">
            <strong>✦ Victoire Campagne (Signal Origine)</strong>
            <span>Conservez vos <strong>Signaux ◈</strong> et <strong>Équations ✦</strong> dans K.O.S.M.O. jusqu'à décrypter <strong>■77</strong>.</span>
          </div>
        </div>
      `;
    } else if (introStep === 1) {
      html = `
        <div class="intro-hero cyan">
          <div style="display:flex;align-items:center;gap:10px;">${g("jump", 36)}<strong style="font-size:25px;color:var(--cyan);">1 Tour = 1 Saut Hyperespace</strong></div>
          <p class="intro-sub">Touchez l'un des <strong>4 secteurs</strong> puis validez <strong>Activer (−1 Saut)</strong> : ses 3 modules produisent en cascade, puis vous choisissez <strong>1 évolution</strong>.</p>
        </div>
        <div class="intro-flow">
          <span class="intro-node cyan">1 · Activer un Secteur</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node amber">2 · Cascade ×3 modules</span>
          <span class="intro-arrow">→</span>
          <span class="intro-node lime">3 · Évoluer ×1</span>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>${g("jump", 18)} Conversions d'urgence</strong>
            <span>Touchez la pastille centrale <strong>Sauts / ★ / T</strong> pour convertir <strong>2${g("alloy", 15)} → +1${g("jump", 15)}</strong> ou <strong>2${g("data", 15)} → +1${g("jump", 15)}</strong>.</span>
          </div>
          <div class="intro-card">
            <strong>5 Ressources recyclables</strong>
            <span>${g("plasma", 15)} Plasma · ${g("alloy", 15)} Alliage · ${g("biomass", 15)} Biomasse · ${g("data", 15)} Données · ${g("relic", 15)} Relique.</span>
          </div>
        </div>
      `;
    } else if (introStep === 2) {
      html = `
        <div class="intro-hero">
          <h2 class="intro-title">4 Secteurs sur un Seul Plateau</h2>
          <p class="intro-sub">Plus compact que SSSA, plus profond que Main Alien : toute votre constellation tient d'un seul tenant !</p>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>${g("plasma", 16)} Forge &amp; ${g("biomass", 16)} Biodôme</strong>
            <span><strong>Forge</strong> produit Plasma, Alliage et ouvre les liens hyperphase (L1/L2). <strong>Biodôme</strong> cultive la Biomasse et négocie avec les méduses consulaires (−1 coût évo N2/N3).</span>
          </div>
          <div class="intro-card">
            <strong>${g("data", 16)} Observatoire &amp; ${g("relic", 16)} Archives</strong>
            <span><strong>Observatoire</strong> héberge l'IA K.O.S.M.O. et le Scan 7 Astres. <strong>Archives</strong> décode les Stèles binaires et érige le Portail Origine (★7).</span>
          </div>
        </div>
      `;
    } else if (introStep === 3) {
      html = `
        <div class="intro-hero cyan">
          <div style="display:flex;align-items:center;gap:12px;">${g("probe", 36)}<h2 class="intro-title" style="margin:0;">Carte Stellaire · 7 Astres</h2></div>
          <p class="intro-sub">Activer l'<strong>Observatoire</strong> déclenche la <strong>Sonde Astrale</strong> : touchez un astre ouvert en bordure pour progresser vers le <strong>Noyau d'Hélios-K</strong>.</p>
        </div>
        <div class="intro-grid">
          <div class="intro-card">
            <strong>7 Soutes + 2 Tampons</strong>
            <span>Le <strong>Tampon IA</strong> (3 Données) et le <strong>Coffre Astral</strong> (3 Reliques) stockent vos trouvailles avant même l'ouverture des grandes soutes du vaisseau.</span>
          </div>
          <div class="intro-card">
            <strong>6 Protocoles (4 requis)</strong>
            <span>Vous choisissez librement <strong>4 Protocoles parmi 6</strong> (Propulsion, Exobiologie, Singularité) pour déverrouiller vos 4 soutes scellées !</span>
          </div>
        </div>
      `;
    } else {
      const legendItems = [
        ["jump", "Saut (Tour)"], ["plasma", "Plasma"], ["alloy", "Alliage"], ["biomass", "Biomasse"],
        ["data", "Données"], ["relic", "Relique"], ["probe", "Scan Stellaire"], ["lore", "Transmission ■"]
      ];
      html = `
        <div class="intro-hero">
          <h2 class="intro-title">Terminal K.O.S.M.O. &amp; Légende</h2>
          <p class="intro-sub">Associez deux <strong>Signaux ◈</strong> (ex. <strong>01·04 → ■68</strong>) ou additionnez deux <strong>Équations ✦</strong> (ex. <strong>12 + 19 = ■31</strong>) jusqu'à révéler le <strong>Signal Origine ■77</strong> !</p>
        </div>
        <div class="intro-glyph-grid">
          ${legendItems.map(([k, lbl]) => `<div class="intro-glyph-item">${g(k, 22)}<span>${lbl}</span></div>`).join("")}
        </div>
      `;
    }

    $("intro-body").innerHTML = html;
    $("intro-body").querySelectorAll("[data-intro-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        E().setDifficulty(btn.dataset.introDiff || "normal", E().getSnapshot().state.turn > 0);
        A().playPulseHop();
        renderIntroModal();
      });
    });
    $("intro-prev").style.display = introStep === 0 ? "none" : "";
    $("intro-skip").style.display = introStep === INTRO_COUNT - 1 ? "none" : "";
    $("intro-next").textContent = introStep === INTRO_COUNT - 1 ? "▶ Décoller" : "Suivant →";
  }

  // ==================== MINI-CARTE A–D ====================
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
      const accent = dist ? dist.accent : "#38bdf8";
      const glyph = dist ? dist.glyph : "probe";
      let cur = 0, max = 0;
      for (const cid of (z.cardIds || [])) {
        const c = cardMap.get(cid);
        if (!c) continue;
        const sid = st.cardStages[cid] || c.start;
        const stg = c.stages[sid] || c.stages[c.start];
        cur += (stg && stg.level) || 0;
        max += Math.max(...Object.values(c.stages).map((s) => s.level || 0));
      }
      const pct = max > 0 ? Math.round((cur / max) * 100) : 0;
      const isAct = st.activeTurn && st.activeTurn.districtId === z.districtId;
      const stamp = stamps[z.code] ? escapeHtml(stamps[z.code]) : "";
      return `
        <button class="mm-cell ${isAct ? "active" : ""}" data-mm-code="${z.code}" type="button" style="--mc:${accent}" title="${z.code} · ${escapeHtml(z.label)}">
          <div class="mm-cell-top">
            <span class="mm-code">${z.code} · ${dist ? escapeHtml(dist.short) : ""}</span>
            ${G().glyphSvg(glyph, 13)}
          </div>
          <div class="mm-bar"><i style="width:${pct}%"></i></div>
          ${stamp ? `<span class="mm-stamp">${stamp}</span>` : ""}
        </button>
      `;
    }).join("");

    const paletteStamps = ["◈", "⚡", "🌿", "🛰", "★", "✕"];
    const paletteHtml = minimapMode === "stamp" ? `
      <div class="mm-palette">
        ${paletteStamps.map((s) => `<button class="mm-stamp-btn ${activeStamp === s ? "active" : ""}" data-mm-stamp="${escapeHtml(s)}" type="button">${s}</button>`).join("")}
      </div>
    ` : "";

    pop.innerHTML = `
      <div class="mm-head">
        <span class="mm-title">⬡ Carte A–D</span>
        <div class="mm-modes">
          <button class="mm-mode-btn ${minimapMode === "nav" ? "active" : ""}" data-mm-mode="nav" type="button">◎ Naviguer</button>
          <button class="mm-mode-btn ${minimapMode === "stamp" ? "active" : ""}" data-mm-mode="stamp" type="button">✎ Balise</button>
        </div>
        <div class="modal-head-actions" style="gap:4px;">
          <button id="mm-help-btn" class="mm-close modal-help-btn" data-help="minimap" type="button" style="width:28px;height:28px;font-size:13px;">?</button>
          <button id="mm-close-btn" class="mm-close" type="button" aria-label="Fermer">✕</button>
        </div>
      </div>
      <div class="mm-sector-lbl"><span>4 Secteurs Astrolabe-9</span><span>Amas d'Hélios-K</span></div>
      <div class="mm-grid galactic-2x2">${cellsHtml}</div>
      ${paletteHtml}
    `;

    $("mm-close-btn").addEventListener("click", () => { pop.classList.add("hidden"); syncActiveMenuButtons(); });
    const mmHelp = $("mm-help-btn");
    if (mmHelp) mmHelp.addEventListener("click", (e) => { e.stopPropagation(); toggleModalHelp(mmHelp); });
    pop.querySelectorAll("[data-mm-mode]").forEach((btn) => {
      btn.addEventListener("click", () => { minimapMode = btn.dataset.mmMode || "nav"; renderMinimap(E().getSnapshot()); });
    });
    pop.querySelectorAll("[data-mm-stamp]").forEach((btn) => {
      btn.addEventListener("click", () => { activeStamp = btn.dataset.mmStamp || "◈"; renderMinimap(E().getSnapshot()); });
    });
    pop.querySelectorAll("[data-mm-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const z = zones.find((x) => x.code === btn.dataset.mmCode);
        if (!z) return;
        if (minimapMode === "stamp") {
          E().setMapStamp(z.code, activeStamp === "✕" ? "" : activeStamp);
          A().playPulseHop();
        } else {
          R().focusDistrict(z.districtId, false);
          setActiveSectorBtn(z.districtId);
          A().playPulseHop();
          if (window.innerWidth <= 920) pop.classList.add("hidden");
        }
      });
    });
  }

  // ==================== FULL-FRAME CARD DETAIL DRAWER ====================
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
    if (cardDetailRaf) { cancelAnimationFrame(cardDetailRaf); cardDetailRaf = 0; }
    $("card-detail-modal").classList.add("hidden");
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

    drawer.style.setProperty("--card-accent", card.accent || "#38bdf8");
    drawer.style.setProperty("--card-accent-border", (card.accent || "#38bdf8") + "aa");
    drawer.className = `v4-card-full${hasAffEvo ? " is-evolvable" : ""}${cardDetailArtOnly ? " art-only" : ""}`;

    const ownProd = {};
    for (const [k, v] of Object.entries(stg.gain || {})) if (v > 0) ownProd[k] = v;
    if (stg.probe) ownProd.probe = stg.probe;
    const ownProdHtml = Object.keys(ownProd).length
      ? G().formatTokensHtml(ownProd, { sign: "+", size: 15, cls: "g-pos" })
      : `<span style="color:var(--muted);">—</span>`;

    const destLabel = stg.gaugeId === "obs_data"
      ? "→ Tampon IA / Banque Données"
      : stg.gaugeId === "arc_relic"
        ? "→ Coffre Astral / Reliques"
        : (stg.probe ? "→ Scan 7 Astres" : "→ Soutes du Vaisseau");

    let choicesHtml = "";
    if (inThisEvo) {
      if (!edges.length) {
        choicesHtml += `<div class="v4-prod-bar" style="justify-content:center;color:#bef264;">★ Niveau MAX atteint</div>`;
      } else {
        edges.forEach((edge) => {
          const locked = Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink]);
          const canEvo = E().canEvolveEdge(card.id, edge);
          const effCost = E().effectiveEvoCost(edge);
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
      let actSub = `${used}/${dist.maxSockets} orbites`;
      if (!canAct) {
        if (st.over) actSub = "Expédition terminée";
        else if (st.jumps <= 0) actSub = "0 Saut — touchez la pastille Sauts";
        else if (used >= dist.maxSockets) actSub = "Secteur saturé (5/5)";
      }
      choicesHtml += `
        <button type="button" class="v4-choice-btn activate" id="v4-activate-dist" ${canAct ? "" : "disabled"}>
          <span class="v4-choice-left">
            <span class="v4-choice-kind">⬡ Activer ${escapeHtml(dist.short)} · ${escapeHtml(actSub)}</span>
            <span class="v4-choice-title">−1 ${G().glyphSvg("jump", 13)} · Cascade du secteur</span>
          </span>
          <span class="v4-choice-val">${distProdHtml}</span>
        </button>
      `;
      edges.forEach((edge) => {
        const locked = Boolean(edge.reqLink && !st.unlockedLinks[edge.reqLink]);
        const effCost = E().effectiveEvoCost(edge);
        const nextStg = card.stages[edge.to];
        const tags = [
          nextStg && nextStg.vp ? `<span style="color:var(--gold);">★${nextStg.vp}</span>` : "",
          edge.loreId ? `<span style="color:var(--amber);">■${edge.loreId}</span>` : ""
        ].filter(Boolean).join(" ");
        choicesHtml += `
          <button type="button" class="v4-choice-btn evo ${locked ? "locked" : ""}" disabled title="Activez d'abord le secteur pour évoluer">
            <span class="v4-choice-left">
              <span class="v4-choice-kind">Aperçu · activez pour évoluer ${tags}</span>
              <span class="v4-choice-title">${escapeHtml(sid)} → ${escapeHtml(edge.branchTag)}</span>
            </span>
            <span class="v4-choice-val">${locked ? `<span style="color:var(--cyan);">◇ Lien</span>` : G().formatTokensHtml(effCost, { sign: "−", size: 13 })}</span>
          </button>
        `;
      });
    }

    const sibsHtml = dist
      ? `<div class="v4-siblings">${dist.cardIds.map((cid) => {
          const sc = E().getCard(cid);
          const ssid = st.cardStages[cid] || sc.start;
          const sstg = sc.stages[ssid] || sc.stages[sc.start];
          const sibEvo = inThisEvo && (sstg.next || []).some((e) => E().canEvolveEdge(cid, e));
          const shortTitle = sc.title.split(" ")[0];
          return `<button type="button" class="v4-sib-btn ${cid === card.id ? "active" : ""} ${sibEvo ? "has-evo" : ""}" data-v4-sib="${cid}">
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
        <canvas id="v4-art-canvas" class="v4-art-canvas" width="440" height="690"></canvas>
        <div class="v4-art-scrim"></div>
      </div>
      <div class="v4-ov-rail">
        <button type="button" class="v4-rail-btn" id="v4-close-btn" title="Fermer" aria-label="Fermer">✕</button>
        <button type="button" class="v4-rail-btn" id="v4-tree-btn" title="Arbre N0→N3" aria-label="Arbre">⑂</button>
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
          <div class="v4-ov-sub">${dist ? `${escapeHtml(dist.title)} · ${used}/${dist.maxSockets} orbites` : ""}</div>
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

    // Live animated procedural art inside the full-frame canvas!
    if (cardDetailRaf) { cancelAnimationFrame(cardDetailRaf); cardDetailRaf = 0; }
    const cvEl = $("v4-art-canvas");
    if (cvEl && global.GALACTIC_CARD_ART) {
      const paintLoop = (ts) => {
        if ($("card-detail-modal").classList.contains("hidden") || openCardDetailId !== card.id) return;
        const cctx = cvEl.getContext("2d");
        if (cctx) {
          cctx.setTransform(2, 0, 0, 2, 0, 0);
          global.GALACTIC_CARD_ART.drawCardArt(cctx, card.id, sid, 0, 0, 220, 345, ts / 1000, card.accent);
        }
        cardDetailRaf = requestAnimationFrame(paintLoop);
      };
      cardDetailRaf = requestAnimationFrame(paintLoop);
    }

    $("v4-close-btn").addEventListener("click", closeCardDetailModal);
    $("v4-tree-btn").addEventListener("click", () => openCardTreeModal(card.id));
    $("v4-eye-btn").addEventListener("click", () => { cardDetailArtOnly = !cardDetailArtOnly; renderCardDetailModal(card.id); });
    $("v4-help-btn").addEventListener("click", () => { cardDetailHelpOpen = !cardDetailHelpOpen; renderCardDetailModal(card.id); });
    $("v4-art-window").addEventListener("click", () => {
      if (cardDetailArtOnly) { cardDetailArtOnly = false; renderCardDetailModal(card.id); }
    });

    const actBtn = $("v4-activate-dist");
    if (actBtn && canAct && dist) {
      actBtn.addEventListener("click", () => {
        if (E().activateDistrict(dist.id)) {
          A().playActivate();
          const nextSt = E().getSnapshot().state;
          if (nextSt.activeTurn && nextSt.activeTurn.phase === "sonar") closeCardDetailModal();
          else renderCardDetailModal(card.id);
        }
      });
    }
    const finBtn = $("v4-finish-turn");
    if (finBtn) {
      finBtn.addEventListener("click", () => {
        if (E().finishDistrictTurn()) { A().playPulseHop(); closeCardDetailModal(); }
      });
    }
    drawer.querySelectorAll("[data-v4-evo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().evolveCard(card.id, btn.dataset.v4Evo)) { A().playUnlock(); renderCardDetailModal(card.id); }
        else A().playError();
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

      return `${li > 0 ? `<div class="tree-connector">↓</div>` : ""}<div class="tree-tier">${nodesHtml}</div>`;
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

    repaintCardTreeCanvases();

    body.querySelectorAll("[data-tree-evo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().evolveCard(card.id, btn.dataset.treeEvo)) { A().playUnlock(); closeCardTreeModal(); }
        else A().playError();
      });
    });
  }

  function repaintCardTreeCanvases() {
    const body = $("tree-body");
    const artLib = CA();
    if (!body || !artLib || typeof artLib.drawCardArt !== "function") return;
    const card = openCardTreeId ? E().getCard(openCardTreeId) : null;
    const accent = (card && card.accent) || "#38bdf8";
    body.querySelectorAll("canvas.tree-art-canvas").forEach((cv) => {
      const c2 = cv.getContext("2d");
      if (!c2) return;
      c2.setTransform(2, 0, 0, 2, 0, 0);
      c2.clearRect(0, 0, 160, 94);
      artLib.drawCardArt(c2, cv.dataset.artCard, cv.dataset.artStage, 0, 0, 160, 94, 1.4, accent);
    });
  }

  // ==================== ■42 DRONE MASCOT NAMING & ANTENNA PAT ====================
  function openSpeciesModal() {
    $("species-modal").classList.remove("hidden");
    renderSpeciesModal();
  }

  function closeSpeciesModal() {
    $("species-modal").classList.add("hidden");
  }

  function renderSpeciesModal() {
    const leg = E().getSnapshot().legacy || {};
    const curName = leg.namedDrone || "";
    const pats = leg.dronePats || 0;
    const quote = (D().LORE[42] && D().LORE[42].text) || "Donnez un nom de baptême à votre petit drone cabossé.";
    const suggestions = ["Bip-42", "Crouton", "Astrolapin", "Képler-Jr", "Moka-7"];

    const body = $("species-body");
    body.innerHTML = `
      <div id="species-art-slot"></div>
      <p class="species-quote">« ${escapeHtml(quote)} »</p>
      <label for="species-name-input" style="font-size:13px;font-weight:800;color:var(--cyan);">Nom de votre Drone Mascotte (conservé toute la campagne) :</label>
      <input id="species-name-input" class="species-input" type="text" maxlength="32" placeholder="Ex : Bip-42…" value="${escapeHtml(curName)}" />
      <div class="species-chips">
        ${suggestions.map((s) => `<button class="species-chip" data-species-pick="${escapeHtml(s)}" type="button">${escapeHtml(s)}</button>`).join("")}
      </div>
      <div class="species-actions">
        <button id="btn-species-pet" class="species-pet-btn" type="button">🛰 Tapoter l'antenne${pats > 0 ? ` (×${pats})` : ""}</button>
        <button id="btn-species-save" class="btn-primary" type="button">✓ Baptiser</button>
      </div>
    `;

    const input = $("species-name-input");
    body.querySelectorAll("[data-species-pick]").forEach((btn) => {
      btn.addEventListener("click", () => { input.value = btn.dataset.speciesPick || ""; input.focus(); });
    });
    $("btn-species-save").addEventListener("click", () => {
      const saved = E().setNamedSpecies(input.value || "Bip-42");
      A().playCraft();
      showLoreToast({
        loreId: "42",
        text: `Drone baptisé : ${saved} ! Il émet deux petits bips ravis sur la passerelle.`,
        newClues: [],
        newProgress: [],
        victory: false
      });
      closeSpeciesModal();
    });
    $("btn-species-pet").addEventListener("click", () => {
      const cnt = E().petNamedSpecies();
      A().playGain();
      $("btn-species-pet").textContent = `🛰 Tapoter l'antenne (×${cnt})`;
    });
    syncSpeciesArtSlot();
  }

  function syncSpeciesArtSlot() {
    const slot = $("species-art-slot");
    if (!slot) return;
    const droneSrc = (CA() && typeof CA().getUiSpriteSrc === "function")
      ? CA().getUiSpriteSrc("assets/ui/drone.webp")
      : null;
    slot.innerHTML = droneSrc
      ? `<div class="ui-art-species-wrap"><img class="ui-art-species" src="${escapeHtml(droneSrc)}" alt="" /></div>`
      : `<div class="ui-art-species-wrap">${G().glyphSvg("probe", 52)}</div>`;
  }

  // ==================== JUMP DETAIL & CONVERSION CONFIRMATION ====================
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
    const startJumps = isEasy ? 6 : 5;
    const devLeft = snap.devsTotal - snap.devsDoneCount;
    const isLow = st.jumps <= 1;

    $("iph-detail-body").innerHTML = `
      <div class="save-summary-grid">
        <div class="save-stat"><strong style="color:${isLow ? "var(--crimson)" : "var(--cyan)"};">${st.jumps}</strong><span>Sauts actuels</span></div>
        <div class="save-stat"><strong>${startJumps}</strong><span>Départ (${isEasy ? "Exploration" : "Standard"})</span></div>
        <div class="save-stat"><strong>+${devLeft}</strong><span>Dispo via Protocoles</span></div>
      </div>
      <div class="intro-card">
        <strong>${G().glyphSvg("jump", 18)} Condensateurs de Saut Hyperespace</strong>
        <span>Chaque <strong>activation de secteur</strong> coûte <strong>1 Saut</strong>. À <strong>0 Saut</strong> sans conversion ni protocole disponible, l'Astrolabe-9 part en dérive — mais tous vos <strong>Signaux, Équations, Transmissions et Défis</strong> restent enregistrés dans K.O.S.M.O. !</span>
      </div>
      <div class="intro-card">
        <strong>⇄ Conversions d'urgence</strong>
        <span>Rechargez <strong>+1 Saut Hyperespace</strong> hors tour :</span>
        <div class="save-quick-row" style="margin-top:8px;">
          <button id="iph-conv-alloy-btn" class="save-btn primary" type="button" ${snap.canConvAlloy ? "" : "disabled"}>2${G().glyphSvg("alloy", 14)} → +1${G().glyphSvg("jump", 14)} (${snap.totals.alloy || 0} dispo)</button>
          <button id="iph-conv-data-btn" class="save-btn primary" type="button" ${snap.canConvData ? "" : "disabled"}>2${G().glyphSvg("data", 14)} → +1${G().glyphSvg("jump", 14)} (${snap.totals.data || 0} dispo)</button>
        </div>
      </div>
    `;

    const ba = $("iph-conv-alloy-btn");
    if (ba && snap.canConvAlloy) ba.addEventListener("click", () => { closeIphDetailModal(); openConvModal("alloy"); });
    const bd = $("iph-conv-data-btn");
    if (bd && snap.canConvData) bd.addEventListener("click", () => { closeIphDetailModal(); openConvModal("data"); });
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
    const cost = 2;
    const label = res === "alloy" ? "Alliage" : "Données";
    const have = snap.totals[res] || 0;
    const afterRes = Math.max(0, have - cost);
    const afterJumps = st.jumps + 1;

    $("conv-body").innerHTML = `
      <div class="conv-preview">
        <div class="conv-box neg">
          <strong>−${cost} ${G().glyphSvg(res, 18)}</strong>
          <span>${escapeHtml(label)}</span>
          <span>${have} → ${afterRes}</span>
        </div>
        <span class="conv-arrow" style="font-size:22px;font-weight:900;color:var(--muted);">→</span>
        <div class="conv-box pos">
          <strong>+1 ${G().glyphSvg("jump", 18)}</strong>
          <span>Saut Hyperespace</span>
          <span>${st.jumps} → ${afterJumps}</span>
        </div>
      </div>
      <div class="save-quick-row">
        <button id="conv-cancel-btn" class="btn-ghost" type="button">Annuler</button>
        <button id="conv-confirm-btn" class="btn-primary" type="button">✓ Confirmer (+1 Saut)</button>
      </div>
    `;

    $("conv-cancel-btn").addEventListener("click", closeConvModal);
    $("conv-confirm-btn").addEventListener("click", () => {
      if (E().convertToJump(res)) {
        A().playUnlock();
        showLoreToast({
          loreId: "SAUT",
          text: `Condensateur rechargé : −${cost} ${label} → +1 Saut (${afterJumps} restants).`,
          newClues: [],
          newProgress: [],
          victory: false
        });
      } else A().playError();
      closeConvModal();
    });
  }

  // ==================== RESOURCE BREAKDOWN MODAL ====================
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
    const devNeeds = {};
    for (const dev of D().DEVELOPMENTS) {
      if (st.devsDone[dev.id]) continue;
      for (const [k, v] of Object.entries(dev.cost || {})) devNeeds[k] = (devNeeds[k] || 0) + v;
    }

    const totalAvail = RES_KEYS.reduce((acc, k) => acc + (snap.totals[k] || 0), 0);
    const cardsHtml = RES_KEYS.map((k) => {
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
          pills.push(`<span class="res-src-pill">${escapeHtml(rDef.label)} ${f}/${rs.slots.length}</span>`);
          rs.slots.forEach((s) => dots.push(`<span class="sdot ${s}" style="--rc:${def.color}"></span>`));
        } else {
          pills.push(`<span class="res-src-pill locked">Scellée (${escapeHtml(rDef.label)})</span>`);
        }
      }
      for (const gDef of Object.values(D().GAUGES).filter((x) => x.res === k)) {
        const gs = st.gauges[gDef.id];
        if (!gs) continue;
        const f = gs.slots.filter((s) => s === "filled").length;
        unlockedCap += gs.slots.length;
        pills.push(`<span class="res-src-pill">${escapeHtml(gDef.label)} ${f}/${gs.slots.length}</span>`);
        gs.slots.forEach((s) => dots.push(`<span class="sdot ${s}" style="--rc:${def.color}"></span>`));
      }
      if (k === "alloy" || k === "data") pills.push(`<span class="res-src-pill conv">2 → +1 Saut</span>`);
      if (devNeeds[k] > 0) pills.push(`<span class="res-src-pill need">Protocoles : ${devNeeds[k]}</span>`);

      return `
        <div class="res-detail-card ${avail > 0 ? "has-stock" : ""}" style="--rc:${def.color}">
          <div class="res-detail-head">
            <span class="res-detail-name">${G().glyphSvg(k, 20)}<span>${escapeHtml(def.label)}</span></span>
            <span class="res-detail-count">${avail} <small>/ ${unlockedCap}</small></span>
          </div>
          <div class="slot-dots" style="justify-content:flex-start;flex-wrap:wrap;display:flex;">${dots.join("")}</div>
          <div class="res-detail-sources">${pills.join("")}</div>
        </div>
      `;
    }).join("");

    $("res-detail-body").innerHTML = `
      <div class="save-summary-grid">
        <div class="save-stat"><strong>${totalAvail}</strong><span>Total dispo</span></div>
        <div class="save-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Soutes</span></div>
        <div class="save-stat"><strong>${snap.devsDoneCount}/${snap.devsTotal}</strong><span>Protocoles</span></div>
      </div>
      <div class="res-detail-grid">${cardsHtml}</div>
    `;
  }

  // ==================== SETTINGS / SAVES / VERSIONS MODAL ====================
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
    } catch (_) { return ""; }
  }

  // ==================== OFFLINE CACHE & FULL DOWNLOAD ====================
  const OFFLINE_SHELL_CACHE = "galactic-v1-shell-v1";
  const OFFLINE_ASSET_CACHE = "galactic-v1-assets-v1";
  const OFFLINE_CORE_PATHS = [
    "./",
    "index.html",
    "manifest.json",
    "versions.js",
    "css/galactic.css",
    "js/glyphs.js",
    "js/audio.js",
    "js/lore-galactic.js",
    "js/data-galactic.js",
    "js/card-art.js",
    "js/engine.js",
    "js/renderer.js",
    "js/ui.js"
  ];
  const OFFLINE_UI_ASSETS = [
    "assets/ui/intro.webp",
    "assets/ui/kosmo.webp",
    "assets/ui/drone.webp",
    "assets/ui/end-victory.webp",
    "assets/ui/end-drifted.webp"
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

  function getOfflineAssetBase() {
    if (CA() && typeof CA().getAssetBase === "function") return CA().getAssetBase() || "";
    return (typeof location !== "undefined" && location.pathname && location.pathname.indexOf("/archive/") !== -1) ? "../" : "";
  }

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
    const base = getOfflineAssetBase();
    const out = [];
    const seen = new Set();
    const add = (rel) => {
      if (!rel) return;
      const fullRel = base + rel;
      let absUrl = fullRel;
      try { absUrl = new URL(fullRel, location.href).href; } catch (_) {}
      if (seen.has(absUrl)) return;
      seen.add(absUrl);
      out.push({ rel: fullRel, absUrl });
    };
    (data.SECTORS || []).forEach((s) => add(`assets/sectors_hex/${s.id}.webp`));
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
    if (metaEl) metaEl.textContent = "Téléchargement de Galactic V1…";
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
        ? `Galactic V1 · ${hit}/${entries.length} en cache · Hors-ligne prêt`
        : `Galactic V1 · ${hit}/${entries.length} en session (HTTPS requis pour hors-ligne)`;
    } else {
      badgeEl.className = "offline-badge";
      badgeEl.textContent = `${hit}/${entries.length}`;
      metaEl.textContent = cacheApi
        ? `Galactic V1 · ${hit}/${entries.length} en cache · Wi-Fi recommandé`
        : `Galactic V1 · ${hit}/${entries.length} · Session uniquement (HTTPS requis pour hors-ligne)`;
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
        const baseHref = new URL(getOfflineAssetBase() || "./", location.href).href;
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

  function renderSaveModal() {
    const snap = E().getSnapshot();
    const st = snap.state;
    const leg = snap.legacy || {};
    const slots = E().listSaveSlots();
    const modeLbl = snap.difficulty === "easy" ? "Exploration" : "Standard";
    const loreTotal = Object.keys(D().LORE || {}).length;
    const chalTotal = (D().CHALLENGES || []).length;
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
      const sMode = sm.difficulty === "easy" ? "Exploration" : "Standard";
      return `
        <div class="save-slot-card filled ${isAct ? "active" : ""}">
          <div class="save-slot-meta">
            <strong>Campagne ${idx + 1}${isAct ? `<span class="save-active-tag">ACTIVE</span>` : ""} · ${formatSaveDate(s.savedAt)}</strong>
            <span>${sMode} · T${sm.turn || 0} · ${sm.jumps != null ? sm.jumps : 0} Sauts · ★${sm.vp || 0} · Codex ${sm.loreCount || 0}/${loreTotal} · Défis ${sm.chalCount || 0}/${chalTotal}</span>
          </div>
          <div class="save-slot-actions">
            ${isAct
              ? `<button class="save-btn primary" id="save-resume-active" type="button">▶ Reprendre</button>`
              : `<button class="save-btn primary" data-load-slot="${idx}" type="button">Reprendre</button>`}
            <button class="save-btn del ${deleteArmedSlot === idx ? "armed" : ""}" data-del-slot="${idx}" type="button">${deleteArmedSlot === idx ? "Confirmer ?" : "✕"}</button>
          </div>
        </div>
      `;
    }).join("");

    const isFs = isFullscreenActive();
    const isMuted = A().isMuted();
    const curArtMode = (CA() && typeof CA().getArtMode === "function") ? CA().getArtMode() : "image";

    const body = $("save-body");
    body.innerHTML = `
      <div class="v3-settings-grid">
        <div class="v3-setting-row">
          <span>Difficulté</span>
          <div class="diff-bar" role="group">
            <button class="diff-btn ${snap.difficulty === "easy" ? "active" : ""}" data-save-diff="easy" type="button">Explor. · 6</button>
            <button class="diff-btn ${snap.difficulty === "normal" ? "active" : ""}" data-save-diff="normal" type="button">Standard · 5</button>
          </div>
        </div>
        <div class="v3-setting-row">
          <span>Visuels</span>
          <div class="diff-bar" role="group" aria-label="Mode visuel">
            <button class="diff-btn ${curArtMode === "image" ? "active" : ""}" data-save-art="image" type="button">Images</button>
            <button class="diff-btn ${curArtMode === "vector" ? "active" : ""}" data-save-art="vector" type="button">Vectoriel</button>
          </div>
        </div>
        <div class="v3-setting-row">
          <span>Audio</span>
          <button id="save-sound-toggle" class="v3-toggle-btn ${!isMuted ? "on" : ""}" type="button">${isMuted ? "OFF" : "ON"}</button>
        </div>
        <div class="v3-setting-row">
          <span>Plein écran</span>
          <button id="save-fs-toggle" class="v3-toggle-btn ${isFs ? "on" : ""}" type="button">${isFs ? "Quitter" : "Activer"}</button>
        </div>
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
        <div class="save-stat"><strong>T${st.turn} · ${st.jumps}</strong><span>Tour / Sauts</span></div>
        <div class="save-stat"><strong>★${st.vp}</strong><span>Score (${leg.bestPv || 0})</span></div>
        <div class="save-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Soutes</span></div>
        <div class="save-stat"><strong>${(leg.discoveredLore || []).length}/${loreTotal}</strong><span>Codex</span></div>
        <div class="save-stat"><strong>${cluesCnt} / ${progCnt}</strong><span>Signaux / Éq.</span></div>
        <div class="save-stat"><strong>${chalDone}/${chalTotal}</strong><span>Défis</span></div>
      </div>

      <div class="save-section-lbl">Campagnes Galactic (sauvegarde auto par slot)</div>
      <div class="save-slot-list">${slotsHtml}</div>

      <div class="save-quick-row">
        <button id="save-new-run-btn" class="btn-ghost" type="button">↻ Nouvelle expédition (conserver K.O.S.M.O.)</button>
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
    body.querySelectorAll("[data-save-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.saveArt === "vector" ? "vector" : "image";
        if (CA() && typeof CA().setArtMode === "function") {
          CA().setArtMode(nextMode);
        }
        A().playPulseHop();
        renderSaveModal();
      });
    });
    $("save-sound-toggle").addEventListener("click", () => { A().toggleMute(); renderSaveModal(); });
    const fsToggle = $("save-fs-toggle");
    if (fsToggle) {
      fsToggle.addEventListener("click", () => toggleFullscreen());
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
      a.download = `galactic-v1-save-${new Date().toISOString().slice(0, 10)}.json`;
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
        E().startNewCampaign(Number(btn.dataset.newCampaign));
        A().playActivate();
        $("end-modal").classList.add("hidden");
        closeSaveModal();
        R().fitWorld(false);
      });
    });
    body.querySelectorAll("[data-load-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (E().loadFromSlot(Number(btn.dataset.loadSlot))) {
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
          saveMsg = { kind: "err", text: `Cliquez à nouveau sur « Confirmer ? » pour effacer la campagne ${idx + 1}.` };
          renderSaveModal();
          return;
        }
        deleteArmedSlot = null;
        E().deleteSlot(idx);
        saveMsg = { kind: "ok", text: `Campagne ${idx + 1} effacée.` };
        renderSaveModal();
      });
    });
  }

  // ==================== K.O.S.M.O. TOAST & TERMINAL MODAL ====================
  function showLoreToast(ev) {
    if (!ev || ev.silent) return;
    const toast = $("lore-toast");
    const chips = [];
    (ev.newClues || []).forEach((cid) => {
      chips.push(`<span class="lore-chip">◈ Signal ${escapeHtml(D().CLUES[cid])}</span>`);
    });
    (ev.newProgress || []).forEach((pid) => {
      chips.push(`<span class="lore-chip prog">✦ ${escapeHtml(D().PROGRESS[pid])}</span>`);
    });
    if (ev.victory) chips.push(`<span class="lore-chip win">★ SIGNAL ORIGINE DÉCRYPTÉ</span>`);

    toast.innerHTML = `
      <div class="lore-toast-head">
        <span class="lore-code">■${ev.loreId}${ev.title ? ` · ${escapeHtml(ev.title)}` : " · K.O.S.M.O."}</span>
        <span class="lore-toast-actions">
          <span style="font-size:11px;color:var(--muted);">Codex →</span>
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
    $("tab-chal-cnt").textContent = `${chDone}/${chals.length}`;

      document.querySelectorAll(".tab-btn").forEach((b) => {
        const isAct = b.dataset.tab === loreTab;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-selected", isAct ? "true" : "false");
      });

    const body = $("lore-modal-body");

    if (loreTab === "clues") {
      selClues = selClues.filter((id) => leg.clues[id] && !leg.clues[id].used);
      const a = selClues[0];
      const b = selClues[1];
      const rawKey = a && b ? E().formatCluePairKey(a, b) : "";
      const dispKey = a && b ? `${String(Math.min(a, b)).padStart(2, "0")}·${String(Math.max(a, b)).padStart(2, "0")}` : "—";
      const hasMatch = a && b && Boolean(D().STUDY_TABLE[rawKey]);

      body.innerHTML = `
        <div class="craft-bench">
          <div class="craft-slot ${a ? "filled" : ""}">${a ? escapeHtml(D().CLUES[a]) : "Signal 1"}</div>
          <span class="craft-op">·</span>
          <div class="craft-slot ${b ? "filled" : ""}">${b ? escapeHtml(D().CLUES[b]) : "Signal 2"}</div>
          <span class="craft-op">→</span>
          <div class="craft-preview ${hasMatch ? "match" : ""}">${dispKey}</div>
          <button id="btn-craft-clue" class="craft-go" type="button" ${a && b ? "" : "disabled"}>Décrypter</button>
        </div>
        <div class="craft-msg ${craftMsg.kind}">${escapeHtml(craftMsg.text)}</div>
        <div class="chip-grid">
          ${clueIds.length ? clueIds.map((id) => {
            const used = leg.clues[id].used;
            const sel = selClues.includes(id);
            return `
              <button class="legacy-chip ${used ? "used" : ""} ${sel ? "selected" : ""}" data-clue="${id}" type="button" ${used ? "disabled" : ""}>
                <span class="legacy-num">${String(id).padStart(2, "0")}</span>
                <span>${escapeHtml(D().CLUES[id].replace(/^\d+\s*·\s*/, ""))}</span>
              </button>
            `;
          }).join("") : `<div style="color:var(--muted);font-size:13px;grid-column:1/-1;text-align:center;padding:18px;">Évoluez vos modules ou sondez les 7 astres pour capter vos premiers Signaux ◈.</div>`}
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
          craftMsg = { kind: "ok", text: `Transmission ■${res.resultId} décryptée !` };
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
          <div class="craft-slot prog ${a ? "filled" : ""}">${a ? escapeHtml(D().PROGRESS[a]) : "Équation 1"}</div>
          <span class="craft-op">+</span>
          <div class="craft-slot prog ${b ? "filled" : ""}">${b ? escapeHtml(D().PROGRESS[b]) : "Équation 2"}</div>
          <span class="craft-op">=</span>
          <div class="craft-preview ${hasMatch ? "match" : ""}">${sum}</div>
          <button id="btn-craft-prog" class="craft-go" type="button" ${a && b ? "" : "disabled"}>Calculer</button>
        </div>
        <div class="craft-msg ${craftMsg.kind}">${escapeHtml(craftMsg.text)}</div>
        <div class="chip-grid">
          ${progIds.length ? progIds.map((id) => {
            const sel = selProgs.includes(id);
            return `
              <button class="legacy-chip prog ${sel ? "selected" : ""}" data-prog="${id}" type="button">
                <span class="legacy-num">${id}</span>
                <span>${escapeHtml(D().PROGRESS[id].replace(/^Équation\s+\d+\s*·\s*/, ""))}</span>
              </button>
            `;
          }).join("") : `<div style="color:var(--muted);font-size:13px;grid-column:1/-1;text-align:center;padding:18px;">Atteignez les paliers N3 ou décryptez des paires de Signaux pour obtenir vos Équations Stellaires ✦.</div>`}
        </div>
        ${(leg.discoveredLore || []).includes(42) ? `
          <div class="species-banner">
            <span>🛰 ${leg.namedDrone ? escapeHtml(leg.namedDrone) : "Drone Mascotte sans nom"}${(leg.dronePats || 0) > 0 ? ` · ×${leg.dronePats} bips` : ""}</span>
            <div style="display:flex;gap:6px;">
              <button id="btn-prog-pet" class="species-chip" type="button">🛰 Antenne</button>
              <button id="btn-prog-rename" class="species-chip" type="button">✎ Baptiser</button>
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
          craftMsg = { kind: "ok", text: `Fréquence ■${res.resultId} ouverte !` };
          if (res.loreInfo && res.loreInfo.victory) closeLoreModal();
        } else {
          A().playError();
          craftMsg = { kind: "err", text: res.reason };
        }
        renderLoreModal();
      });
    } else if (loreTab === "challenges") {
      body.innerHTML = `
        <div class="chal-grid">
          ${chals.map((c) => {
            const done = Boolean(leg.challenges && leg.challenges[c.id]);
            return `
              <div class="chal-card ${done ? "done" : ""}">
                <span>${G().glyphSvg("relic", 18)}</span>
                <span class="chal-text">
                  <span class="chal-title">${escapeHtml(c.label)}</span>
                  ${c.desc ? `<span class="chal-flavor">${escapeHtml(c.desc)}</span>` : ""}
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
      const kosmoSrc = (CA() && typeof CA().getUiSpriteSrc === "function")
        ? CA().getUiSpriteSrc("assets/ui/kosmo.webp")
        : null;
      const kosmoAvatarHtml = kosmoSrc
        ? `<img class="ui-art-avatar" src="${escapeHtml(kosmoSrc)}" alt="" />`
        : G().glyphSvg("data", 24);
      body.innerHTML = `
        <div class="lore-entry assistant">
          <div class="lore-code" style="display:flex;align-items:center;gap:8px;">${kosmoAvatarHtml}<span>◈ ${escapeHtml(intro.code)} · ${escapeHtml(intro.title)}</span></div>
          <p>${escapeHtml(intro.text)}</p>
        </div>
        ${wl.prologue ? `
          <details class="lore-archive-box">
            <summary>◈ Journal de Mission · Amas d'Hélios-K</summary>
            <div class="lore-archive-body">
              <p>${escapeHtml(wl.prologue)}</p>
              ${wl.heliosArchiveShort ? `<p>${escapeHtml(wl.heliosArchiveShort)}</p>` : ""}
            </div>
          </details>
        ` : ""}
        ${loreIds.map((lid) => {
          const entry = D().LORE[lid];
          if (!entry) return "";
          const is42 = Number(lid) === 42;
          const chips = [];
          if (entry.clue && D().CLUES[entry.clue]) chips.push(`<span class="lore-chip">◈ ${escapeHtml(D().CLUES[entry.clue])}</span>`);
          if (entry.progress && D().PROGRESS[entry.progress]) chips.push(`<span class="lore-chip prog">✦ ${escapeHtml(D().PROGRESS[entry.progress])}</span>`);
          return `
            <div class="lore-entry ${entry.victory ? "victory" : ""}">
              <div class="lore-code">■${lid}${entry.title ? ` · ${escapeHtml(entry.title)}` : ""}${is42 && leg.namedDrone ? ` · 🛰 ${escapeHtml(leg.namedDrone)}` : ""}</div>
              <p>${escapeHtml(entry.text)}</p>
              ${chips.length ? `<div class="lore-toast-chips" style="margin-top:8px;">${chips.join("")}</div>` : ""}
              ${is42 ? `<div style="margin-top:8px;"><button class="species-chip" data-open-species="1" type="button">✎ Baptiser / Antenne${(leg.dronePats || 0) > 0 ? ` (×${leg.dronePats})` : ""}</button></div>` : ""}
            </div>
          `;
        }).join("")}
      `;
      body.querySelectorAll("[data-open-species]").forEach((btn) => btn.addEventListener("click", openSpeciesModal));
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

    const isVictory = over === "victory_campaign" || over === "victory_ship";
    const endArtRel = isVictory ? "assets/ui/end-victory.webp" : "assets/ui/end-drifted.webp";
    const endArtSrc = (CA() && typeof CA().getUiSpriteSrc === "function")
      ? CA().getUiSpriteSrc(endArtRel)
      : null;

    let endImg = modal.querySelector("img.end-art");
    if (endArtSrc) {
      if (!endImg) {
        endImg = document.createElement("img");
        endImg.className = "ui-art-banner end-art";
        endImg.alt = "";
        emb.insertAdjacentElement("beforebegin", endImg);
      }
      endImg.src = endArtSrc;
      emb.classList.add("hidden");
    } else {
      if (endImg) endImg.remove();
      emb.classList.remove("hidden");
    }

    if (over === "victory_campaign") {
      emb.className = "end-emblem victory";
      emb.textContent = "✦";
      title.textContent = "Signal Origine Décrypté · ■77";
      lore.textContent = (D().LORE[77] && D().LORE[77].text) || endings.victory_campaign || "";
    } else if (over === "victory_ship") {
      emb.className = "end-emblem victory";
      emb.textContent = "⬡";
      title.textContent = "Astrolabe-9 Stabilisé";
      lore.textContent = endings.victory_ship || "Les 7 soutes de l'Astrolabe-9 sont opérationnelles !";
    } else {
      emb.className = "end-emblem ejected";
      emb.textContent = "⊘";
      title.textContent = "Dérive Thermique";
      lore.textContent = endings.drifted || "Vos condensateurs de Saut sont vides, mais K.O.S.M.O. a sauvegardé toutes vos découvertes.";
    }

    const cluesCount = Object.keys(snap.legacy.clues || {}).length;
    const progCount = Object.keys(snap.legacy.progress || {}).length;
    const modeLbl = snap.difficulty === "easy" ? "Exploration" : "Standard";
    $("end-stats").innerHTML = `
      <div class="end-stat"><strong>★${snap.state.vp}</strong><span>Prestige (${modeLbl})</span></div>
      <div class="end-stat"><strong>${snap.reservesUnlocked}/${snap.reservesTotal}</strong><span>Soutes</span></div>
      <div class="end-stat"><strong>${cluesCount} / ${progCount}</strong><span>Signaux / Éq.</span></div>
    `;
    modal.classList.remove("hidden");
  }

  function handleFx(ev) {
    if (!ev) return;
    if (ev.type === "lore") {
      A().playLore();
      showLoreToast(ev);
      if (Number(ev.loreId) === 42 && ev.needsNaming) {
        setTimeout(() => openSpeciesModal(), 450);
      }
    } else if (ev.type === "challenge_unlocked") {
      A().playCraft();
      showLoreToast({
        loreId: "DÉFI",
        text: `Défi galactique accompli : ${ev.label}`,
        newClues: [],
        newProgress: [],
        victory: false
      });
    } else if (ev.type === "gain") {
      A().playGain();
    } else if (ev.type === "spend") {
      A().playSpend();
    } else if (ev.type === "card_fire") {
      A().playPulseHop();
    } else if (ev.type === "card_evolve") {
      A().playUnlock();
    } else if (ev.type === "victory") {
      A().playVictory();
    } else if (ev.type === "drifted") {
      A().playError();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})(window);
