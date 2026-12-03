// Menu Paramètres : sélecteur de scénarios, retour vaisseau, restart, cinématiques & swipe-switch.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createSettingsUI = function createSettingsUI(app) {
    const { consts, dom, data, state, world, api } = app;
    const {
      SCENARIO_META,
      ASSET_BASE,
      CURRENT_SCENARIO_ID,
      SAVE_KEY_PREFIX,
      LAST_SCENARIO_KEY,
      SHIP_COLLISION_RADIUS,
      CHUNK_SIZE,
      ANCHOR_PIXELS_PER_METER,
    } = consts;
    const { chunks, alien, cam, inventory, discovered, crafted, unlockedRecipes, failedRecipes } = world;
    const {
      settingsBtnEl,
      settingsOverlayEl,
      settingsCloseBtnEl,
      joystickToggleEl,
      settingsAudioRowEl,
      settingsMusicMuteBtnEl,
      settingsSfxMuteBtnEl,
      largeTextToggleEl,
      settingsReturnShipBtnEl,
      settingsScenarioRowEl,
      settingsScenarioSelectEl,
      settingsScenarioConfirmEl,
      settingsScenarioCancelBtnEl,
      settingsScenarioResumeBtnEl,
      settingsScenarioRestartBtnEl,
      settingsRestartBtnEl,
      settingsRestartConfirmEl,
      settingsRestartCancelBtnEl,
      settingsRestartConfirmBtnEl,
      settingsCinematicRowEl,
      settingsCinematicDescEl,
      settingsCinematicSelectEl,
      settingsCinematicPlayBtnEl,
    } = dom;

    let availableScenariosCache = [];
    let scenariosResolvedOnce = false;
    let pendingScenarioTarget = null;
    let availableCinematicsCache = [];

    function resetSettingsRestartConfirm() {
      if (settingsRestartConfirmEl) settingsRestartConfirmEl.classList.remove("open");
      if (settingsRestartBtnEl) settingsRestartBtnEl.style.display = "";
    }

    async function urlExistsHead(relUrl) {
      try {
        const res = await fetch(relUrl, { method: "HEAD", cache: "no-store" });
        return res.ok;
      } catch (_) {
        return false;
      }
    }

    async function resolveScenarioTargetUrl(scenarioId) {
      const sid = String(scenarioId || "base");
      if (sid === CURRENT_SCENARIO_ID) {
        return window.location.pathname;
      }
      if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
        return "";
      }
      const candidates = [];
      if (sid === "base") {
        if (ASSET_BASE) {
          candidates.push(`${ASSET_BASE}index.html`);
        } else {
          candidates.push("index.html");
        }
      } else {
        const enc = encodeURIComponent(sid);
        if (ASSET_BASE) {
          candidates.push(`../${enc}/index.html`);
        } else {
          candidates.push(`scenarios/${enc}/index.html`);
          candidates.push(`export/web/scenarios/${enc}/index.html`);
        }
      }
      for (const c of candidates) {
        if (await urlExistsHead(c)) return c;
      }
      return "";
    }

    async function refreshAvailableScenarios() {
      if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
        availableScenariosCache = [];
        renderSettingsScenarioSelector();
        return;
      }
      let rawList = Array.isArray(SCENARIO_META?.scenarios) ? SCENARIO_META.scenarios.slice() : [];
      const manifestCandidates = ASSET_BASE
        ? [`${ASSET_BASE}config/scenarios/manifest.json`]
        : ["config/scenarios/manifest.json", "export/web/config/scenarios/manifest.json"];
      for (const mUrl of manifestCandidates) {
        const m = await api.fetchJsonNoCache(mUrl);
        if (m && Array.isArray(m.scenarios) && m.scenarios.length > 0) {
          rawList = m.scenarios;
          break;
        }
      }
      if (!rawList.some((s) => s && String(s.id) === CURRENT_SCENARIO_ID)) {
        rawList.unshift({
          id: CURRENT_SCENARIO_ID,
          name: String(SCENARIO_META?.name || CURRENT_SCENARIO_ID),
          icon: String(SCENARIO_META?.icon || "🎬"),
          description: "",
          isBase: CURRENT_SCENARIO_ID === "base",
          exported: true,
        });
      }
      const resolved = [];
      for (const sc of rawList) {
        if (!sc || !sc.id) continue;
        const sid = String(sc.id);
        if (sc.includeInExport === false && sid !== CURRENT_SCENARIO_ID) continue;
        const url = await resolveScenarioTargetUrl(sid);
        if (!url) continue;
        resolved.push({
          id: sid,
          name: String(sc.name || sid),
          icon: String(sc.icon || "🎬"),
          description: String(sc.description || ""),
          url,
        });
      }
      availableScenariosCache = resolved;
      scenariosResolvedOnce = true;
      renderSettingsScenarioSelector();
    }

    function resetSettingsScenarioConfirm() {
      pendingScenarioTarget = null;
      if (settingsScenarioConfirmEl) settingsScenarioConfirmEl.classList.remove("open");
      if (settingsScenarioSelectEl) settingsScenarioSelectEl.value = CURRENT_SCENARIO_ID;
    }

    function renderSettingsScenarioSelector() {
      if (!settingsScenarioRowEl || !settingsScenarioSelectEl) return;
      if (availableScenariosCache.length < 2) {
        settingsScenarioRowEl.style.display = "none";
        resetSettingsScenarioConfirm();
        return;
      }
      settingsScenarioRowEl.style.display = "";
      settingsScenarioSelectEl.innerHTML = "";
      for (const sc of availableScenariosCache) {
        const opt = document.createElement("option");
        opt.value = sc.id;
        opt.textContent = `${sc.icon} ${sc.name}`;
        settingsScenarioSelectEl.appendChild(opt);
      }
      settingsScenarioSelectEl.value = pendingScenarioTarget ? pendingScenarioTarget.id : CURRENT_SCENARIO_ID;
    }

    function openScenarioSwitchConfirm(targetScenario) {
      if (!targetScenario || !settingsScenarioConfirmEl) return;
      resetSettingsRestartConfirm();
      pendingScenarioTarget = targetScenario;
      settingsScenarioConfirmEl.classList.add("open");
      if (typeof api.syncHistoryGuard === "function") api.syncHistoryGuard();
      try { settingsScenarioConfirmEl.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (_) {}
    }

    function navigateToScenario(targetScenario, forceRestart) {
      if (!targetScenario || !targetScenario.url) return;
      state.isSwitchingScenario = true;
      try {
        const hasExistingSave = Boolean(api.storageGet(SAVE_KEY_PREFIX + (state.currentSlotId || "slot_1")));
        if (api.hasUnsavedProgress() || hasExistingSave) {
          api.saveCurrentSlot(true);
        }
      } catch (_) {}
      api.storageSet(LAST_SCENARIO_KEY, String(targetScenario.id || "base"));
      let dest = targetScenario.url;
      const sep1 = dest.includes("?") ? "&" : "?";
      dest = `${dest}${sep1}switched=1`;
      if (forceRestart) {
        resetSettingsBtnPosition();
        dest = `${dest}&restart=1`;
      }
      if (typeof api.disableBackGuardForNavigation === "function") {
        api.disableBackGuardForNavigation();
      }
      window.location.href = dest;
    }

    function isPositionBlockedNearShip(wx, wy, radius = 20) {
      const sx = Number(world.ship?.x || 0);
      const sy = Number(world.ship?.y || 0);
      if (Math.hypot(wx - sx, wy - sy) <= SHIP_COLLISION_RADIUS + radius) return true;
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cy = Math.floor(wy / CHUNK_SIZE);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ch = chunks.get((cx + dx) + "," + (cy + dy));
          if (!ch || !ch.colliders) continue;
          for (const col of ch.colliders) {
            if (Math.hypot(wx - col.x, wy - col.y) <= col.r + radius) return true;
          }
        }
      }
      return false;
    }

    function returnAlienToShipDistance(distanceMeters = 30) {
      const sx = Number(world.ship?.x || 0);
      const sy = Number(world.ship?.y || 0);
      const distPx = Math.max(1, Number(distanceMeters) || 30) * ANCHOR_PIXELS_PER_METER;
      const currentDist = Math.hypot(alien.x - sx, alien.y - sy);
      const baseAngle = currentDist > 1 ? Math.atan2(alien.y - sy, alien.x - sx) : Math.atan2(70, 115);

      let targetX = sx + Math.cos(baseAngle) * distPx;
      let targetY = sy + Math.sin(baseAngle) * distPx;
      api.updateChunks(targetX, targetY);

      const steps = 24;
      for (let i = 0; i < steps; i++) {
        const sign = i % 2 === 0 ? 1 : -1;
        const offsetStep = Math.ceil(i / 2);
        const angle = baseAngle + sign * offsetStep * ((Math.PI * 2) / steps);
        const cx = sx + Math.cos(angle) * distPx;
        const cy = sy + Math.sin(angle) * distPx;
        if (!isPositionBlockedNearShip(cx, cy, 20) && api.isPositionWalkable(cx, cy)) {
          targetX = cx;
          targetY = cy;
          break;
        }
      }

      api.cancelActivePointer();
      state.hasTarget = false;
      state.shipContactLocked = false;
      alien.x = targetX;
      alien.y = targetY;
      alien.vx = 0;
      alien.vy = 0;
      alien.facing = Math.atan2(sy - alien.y, sx - alien.x);
      cam.x = alien.x;
      cam.y = alien.y;
      api.resetZoomToAlien();
      api.updateChunks(alien.x, alien.y);
      state.autosaveDirty = true;
      closeSettingsUI();
      if (state.uiOpen && typeof api.closeShipUI === "function") api.closeShipUI();
      const haTp = getHostAudio();
      if (haTp && typeof haTp.playSfx === "function") haTp.playSfx("teleport");
      api.showToast(`🛸 Retour à ${Math.round(distanceMeters)} m du vaisseau !`);
    }

    function restartGameFromSettings() {
      resetSettingsRestartConfirm();
      closeSettingsUI();
      if (state.uiOpen && typeof api.closeShipUI === "function") api.closeShipUI();
      api.cancelActivePointer();
      state.hasTarget = false;
      api.resetZoomToAlien();
      if (state.p2pSoloSnapshot) state.p2pSoloSnapshot = null;
      api.startNewGame(state.currentSlotId || "slot_1");
    }

    function openSettingsUI() {
      if (api.isInteractionsLocked && api.isInteractionsLocked()) return;
      closeSettingsConfirmBubble();
      resetSettingsRestartConfirm();
      resetSettingsScenarioConfirm();
      state.settingsOpen = true;
      if (typeof api.setGamePaused === "function") api.setGamePaused("settings", true);
      api.cancelActivePointer();
      alien.vx = 0;
      alien.vy = 0;
      settingsOverlayEl.classList.add("open");
      if (!scenariosResolvedOnce) {
        refreshAvailableScenarios();
      } else {
        renderSettingsScenarioSelector();
      }
      refreshSettingsCinematics();
      syncAudioMuteButtons();
      const haOpen = getHostAudio();
      if (haOpen && typeof haOpen.playSfx === "function") haOpen.playSfx("ui_open");
      if (typeof api.syncHistoryGuard === "function") api.syncHistoryGuard();
    }

    function filterScenarioCinematics(list) {
      if (!Array.isArray(list) || !list.length) return [];
      const enabledExtensions = (data && data.extensionsData && Array.isArray(data.extensionsData.extensions))
        ? data.extensionsData.extensions.filter((e) => e && e.enabled !== false)
        : [];
      const haystacks = [
        enabledExtensions,
        data ? data.dialoguesData : null,
        data ? data.questsData : null,
        data ? data.rewardsData : null,
        data ? data.gameConfig : null,
      ];
      let blob = "";
      try {
        blob = JSON.stringify(haystacks) || "";
      } catch (_e) {
        blob = "";
      }
      if (!blob) return list;
      return list.filter((item) => {
        const cid = item && item.id ? String(item.id).trim() : "";
        if (!cid) return false;
        const escaped = cid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`(?:^|[^a-zA-Z0-9_])${escaped}(?:$|[^a-zA-Z0-9_])`);
        return re.test(blob);
      });
    }

    async function refreshSettingsCinematics() {
      if (!settingsCinematicRowEl || !window.AssemblageCinematics) {
        if (settingsCinematicRowEl) settingsCinematicRowEl.style.display = "none";
        return;
      }
      const list = await window.AssemblageCinematics.listCinematics();
      availableCinematicsCache = filterScenarioCinematics(Array.isArray(list) ? list : []);
      if (!availableCinematicsCache.length) {
        settingsCinematicRowEl.style.display = "none";
        return;
      }
      settingsCinematicRowEl.style.display = "";
      const prevVal = settingsCinematicSelectEl ? settingsCinematicSelectEl.value : "";
      if (settingsCinematicSelectEl) {
        settingsCinematicSelectEl.innerHTML = "";
        for (const item of availableCinematicsCache) {
          const opt = document.createElement("option");
          opt.value = item.id;
          opt.textContent = item.name || item.id;
          settingsCinematicSelectEl.appendChild(opt);
        }
        if (prevVal && availableCinematicsCache.some((c) => c.id === prevVal)) {
          settingsCinematicSelectEl.value = prevVal;
        }
        settingsCinematicSelectEl.style.display = availableCinematicsCache.length > 1 ? "" : "none";
      }
      if (settingsCinematicDescEl) {
        const cur = availableCinematicsCache.find((c) => settingsCinematicSelectEl && c.id === settingsCinematicSelectEl.value) || availableCinematicsCache[0];
        settingsCinematicDescEl.textContent = availableCinematicsCache.length > 1
          ? "Choisissez et lancez une cinématique vectorielle."
          : (cur.name || "Lire l'animation cinématique vectorielle.");
      }
    }

    function closeSettingsUI() {
      closeSettingsConfirmBubble();
      resetSettingsRestartConfirm();
      resetSettingsScenarioConfirm();
      const activeEl = document.activeElement;
      if (activeEl && settingsOverlayEl && settingsOverlayEl.contains(activeEl) && typeof activeEl.blur === "function") {
        try { activeEl.blur(); } catch (_) {}
      }
      const wasOpen = Boolean(state.settingsOpen);
      state.settingsOpen = false;
      if (typeof api.setGamePaused === "function") api.setGamePaused("settings", false);
      settingsOverlayEl.classList.remove("open");
      if (wasOpen) {
        const haClose = getHostAudio();
        if (haClose && typeof haClose.playSfx === "function") haClose.playSfx("ui_close");
      }
    }

    function enableSwipeSwitch(switchEl) {
      const inputEl = switchEl.querySelector('input[type="checkbox"]');
      const sliderEl = switchEl.querySelector(".slider");
      const rowEl = switchEl.closest("label.setting-row");
      if (!inputEl || !sliderEl) return;

      const MAX_TRAVEL = 20;
      let activePointerId = null;
      let startX = 0;
      let startChecked = false;
      let currentX = 0;
      let hasDragged = false;
      let suppressNextClickUntil = 0;

      const suppressClick = (e) => {
        if (performance.now() < suppressNextClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      switchEl.addEventListener("click", suppressClick, true);
      if (rowEl) rowEl.addEventListener("click", suppressClick, true);

      switchEl.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        activePointerId = e.pointerId;
        startX = e.clientX;
        startChecked = inputEl.checked;
        currentX = startChecked ? MAX_TRAVEL : 0;
        hasDragged = false;
        try { switchEl.setPointerCapture(e.pointerId); } catch (_) {}
      });

      switchEl.addEventListener("pointermove", (e) => {
        if (e.pointerId !== activePointerId) return;
        const dx = e.clientX - startX;
        if (!hasDragged && Math.abs(dx) >= 4) {
          hasDragged = true;
          sliderEl.classList.add("dragging");
        }
        if (hasDragged) {
          currentX = Math.max(0, Math.min(MAX_TRAVEL, (startChecked ? MAX_TRAVEL : 0) + dx));
          sliderEl.style.setProperty("--thumb-x", `${currentX}px`);
          const isOn = currentX >= MAX_TRAVEL * 0.5;
          sliderEl.classList.toggle("drag-on", isOn);
          sliderEl.classList.toggle("drag-off", !isOn);
        }
      });

      const finishSwipe = (e, cancelled) => {
        if (e.pointerId !== activePointerId) return;
        activePointerId = null;
        try { switchEl.releasePointerCapture(e.pointerId); } catch (_) {}
        sliderEl.classList.remove("dragging", "drag-on", "drag-off");
        sliderEl.style.removeProperty("--thumb-x");
        if (hasDragged) {
          suppressNextClickUntil = performance.now() + 350;
          if (!cancelled) {
            const newChecked = currentX >= MAX_TRAVEL * 0.5;
            if (newChecked !== inputEl.checked) {
              inputEl.checked = newChecked;
              inputEl.dispatchEvent(new Event("change", { bubbles: true }));
            }
          }
        }
        hasDragged = false;
      };

      switchEl.addEventListener("pointerup", (e) => finishSwipe(e, false));
      switchEl.addEventListener("pointercancel", (e) => finishSwipe(e, true));
    }

    // Listeners DOM Paramètres (bouton Paramètres déplaçable par cliquer-glisser)
    const SETTINGS_BTN_POS_KEY = "assemblage_settings_btn_pos_v1";
    const SETTINGS_DRAG_THRESHOLD_PX = 6;
    let settingsBtnPos = null;
    let settingsBtnDrag = null;
    let suppressSettingsClick = false;
    let suppressClickTimer = null;
    const SETTINGS_CONFIRM_PHRASES = [
      "OUI ?",
      "ON OUVRE ?",
      "UNE PAUSE ?",
      "RÉGLAGES ?",
      "C'EST SÛR ?",
    ];
    let lastSettingsPhraseIdx = -1;
    let settingsBubbleOpen = false;

    function pickNextSettingsConfirmPhrase() {
      const count = SETTINGS_CONFIRM_PHRASES.length;
      if (count <= 1) return SETTINGS_CONFIRM_PHRASES[0] || "OUI ?";
      let idx = Math.floor(Math.random() * count);
      if (idx === lastSettingsPhraseIdx) {
        idx = (idx + 1 + Math.floor(Math.random() * (count - 1))) % count;
      }
      lastSettingsPhraseIdx = idx;
      return SETTINGS_CONFIRM_PHRASES[idx];
    }

    let settingsBubbleEl = document.getElementById("settings-confirm-bubble");
    if (!settingsBubbleEl && settingsBtnEl) {
      settingsBubbleEl = document.createElement("button");
      settingsBubbleEl.id = "settings-confirm-bubble";
      settingsBubbleEl.type = "button";
      settingsBubbleEl.setAttribute("aria-label", "Ouvrir les paramètres");
      const labelSpan = document.createElement("span");
      labelSpan.className = "settings-bubble-label";
      labelSpan.textContent = SETTINGS_CONFIRM_PHRASES[0];
      settingsBubbleEl.appendChild(labelSpan);
      settingsBtnEl.insertAdjacentElement("afterend", settingsBubbleEl);
    }

    function positionSettingsConfirmBubble() {
      if (!settingsBubbleEl || !settingsBtnEl) return;
      const btnRect = settingsBtnEl.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;
      const bw = settingsBubbleEl.offsetWidth || 78;
      const bh = settingsBubbleEl.offsetHeight || 38;
      const gap = 12;
      const margin = 8;
      const btnCx = btnRect.left + btnRect.width * 0.5;
      const btnCy = btnRect.top + btnRect.height * 0.5;

      settingsBubbleEl.classList.remove("tail-left", "tail-right", "tail-top", "tail-bottom");
      settingsBubbleEl.style.removeProperty("--tail-x");
      settingsBubbleEl.style.removeProperty("--tail-y");

      let left = 0;
      let top = 0;
      if (btnRect.right + gap + bw <= vw - margin) {
        left = btnRect.right + gap;
        top = Math.max(margin, Math.min(vh - bh - margin, Math.round(btnCy - bh * 0.5)));
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        settingsBubbleEl.classList.add("tail-left");
        settingsBubbleEl.style.setProperty("--tail-y", `${tailY}px`);
      } else if (btnRect.left - gap - bw >= margin) {
        left = btnRect.left - gap - bw;
        top = Math.max(margin, Math.min(vh - bh - margin, Math.round(btnCy - bh * 0.5)));
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        settingsBubbleEl.classList.add("tail-right");
        settingsBubbleEl.style.setProperty("--tail-y", `${tailY}px`);
      } else if (btnRect.bottom + gap + bh <= vh - margin) {
        top = btnRect.bottom + gap;
        left = Math.max(margin, Math.min(vw - bw - margin, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        settingsBubbleEl.classList.add("tail-top");
        settingsBubbleEl.style.setProperty("--tail-x", `${tailX}px`);
      } else {
        top = Math.max(margin, btnRect.top - gap - bh);
        left = Math.max(margin, Math.min(vw - bw - margin, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        settingsBubbleEl.classList.add("tail-bottom");
        settingsBubbleEl.style.setProperty("--tail-x", `${tailX}px`);
      }

      settingsBubbleEl.style.left = `${Math.round(left)}px`;
      settingsBubbleEl.style.top = `${Math.round(top)}px`;
    }

    function openSettingsConfirmBubble() {
      if (api.isInteractionsLocked && api.isInteractionsLocked()) return;
      if (!settingsBubbleEl) return;
      const labelSpan = settingsBubbleEl.querySelector(".settings-bubble-label");
      if (labelSpan) {
        labelSpan.textContent = pickNextSettingsConfirmPhrase();
      }
      settingsBubbleOpen = true;
      settingsBubbleEl.classList.add("open");
      positionSettingsConfirmBubble();
    }

    function closeSettingsConfirmBubble() {
      if (!settingsBubbleOpen) return false;
      settingsBubbleOpen = false;
      if (settingsBubbleEl) settingsBubbleEl.classList.remove("open");
      return true;
    }

    function clampSettingsBtnPos(x, y) {
      const rect = settingsBtnEl.getBoundingClientRect();
      const w = (rect && rect.width > 0) ? rect.width : 44;
      const h = (rect && rect.height > 0) ? rect.height : 44;
      const margin = 6;
      const maxX = Math.max(margin, window.innerWidth - w - margin);
      const maxY = Math.max(margin, window.innerHeight - h - margin);
      return {
        x: Math.round(Math.max(margin, Math.min(maxX, x))),
        y: Math.round(Math.max(margin, Math.min(maxY, y))),
      };
    }

    function applySettingsBtnPos(x, y) {
      const clamped = clampSettingsBtnPos(x, y);
      settingsBtnEl.style.left = `${clamped.x}px`;
      settingsBtnEl.style.top = `${clamped.y}px`;
      settingsBtnEl.style.right = "auto";
      settingsBtnEl.style.bottom = "auto";
      return clamped;
    }

    function resetSettingsBtnPosition() {
      settingsBtnPos = null;
      settingsBtnDrag = null;
      try { localStorage.removeItem(SETTINGS_BTN_POS_KEY); } catch (_) {}
      if (settingsBtnEl) {
        settingsBtnEl.classList.remove("dragging");
        settingsBtnEl.style.removeProperty("left");
        settingsBtnEl.style.removeProperty("top");
        settingsBtnEl.style.removeProperty("right");
        settingsBtnEl.style.removeProperty("bottom");
      }
      if (settingsBubbleOpen) positionSettingsConfirmBubble();
    }

    settingsBtnEl.title = "Paramètres (glisser pour déplacer)";
    try {
      const rawPos = localStorage.getItem(SETTINGS_BTN_POS_KEY);
      if (rawPos) {
        const parsed = JSON.parse(rawPos);
        if (parsed && Number.isFinite(Number(parsed.x)) && Number.isFinite(Number(parsed.y))) {
          settingsBtnPos = applySettingsBtnPos(Number(parsed.x), Number(parsed.y));
        }
      }
    } catch (_) {}

    const reclampSettingsBtnOnResize = () => {
      if (settingsBtnPos) {
        settingsBtnPos = applySettingsBtnPos(settingsBtnPos.x, settingsBtnPos.y);
      }
      if (settingsBubbleOpen) positionSettingsConfirmBubble();
    };
    window.addEventListener("resize", reclampSettingsBtnOnResize);
    window.addEventListener("orientationchange", reclampSettingsBtnOnResize);

    settingsBtnEl.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      ev.stopPropagation();
      const rect = settingsBtnEl.getBoundingClientRect();
      settingsBtnDrag = {
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        originLeft: rect.left,
        originTop: rect.top,
        moved: false,
      };
      try { settingsBtnEl.setPointerCapture(ev.pointerId); } catch (_) {}
    });

    window.addEventListener("pointermove", (ev) => {
      if (!settingsBtnDrag || ev.pointerId !== settingsBtnDrag.pointerId) return;
      const dx = ev.clientX - settingsBtnDrag.startX;
      const dy = ev.clientY - settingsBtnDrag.startY;
      if (!settingsBtnDrag.moved) {
        if (Math.hypot(dx, dy) < SETTINGS_DRAG_THRESHOLD_PX) return;
        settingsBtnDrag.moved = true;
        suppressSettingsClick = true;
        settingsBtnEl.classList.add("dragging");
        closeSettingsConfirmBubble();
      }
      ev.preventDefault();
      settingsBtnPos = applySettingsBtnPos(settingsBtnDrag.originLeft + dx, settingsBtnDrag.originTop + dy);
    }, { passive: false });

    const finishSettingsBtnDrag = (ev) => {
      if (!settingsBtnDrag || ev.pointerId !== settingsBtnDrag.pointerId) return;
      const wasMoved = settingsBtnDrag.moved;
      const pid = settingsBtnDrag.pointerId;
      settingsBtnDrag = null;
      settingsBtnEl.classList.remove("dragging");
      try {
        if (settingsBtnEl.hasPointerCapture(pid)) settingsBtnEl.releasePointerCapture(pid);
      } catch (_) {}
      if (wasMoved) {
        if (settingsBtnPos) {
          try { localStorage.setItem(SETTINGS_BTN_POS_KEY, JSON.stringify(settingsBtnPos)); } catch (_) {}
        }
        if (suppressClickTimer) clearTimeout(suppressClickTimer);
        suppressClickTimer = setTimeout(() => {
          suppressClickTimer = null;
          suppressSettingsClick = false;
        }, 80);
      }
    };
    window.addEventListener("pointerup", finishSettingsBtnDrag);
    window.addEventListener("pointercancel", finishSettingsBtnDrag);

    settingsBtnEl.addEventListener("click", (ev) => {
      if (api.isInteractionsLocked && api.isInteractionsLocked()) return;
      if (suppressSettingsClick) {
        if (suppressClickTimer) {
          clearTimeout(suppressClickTimer);
          suppressClickTimer = null;
        }
        suppressSettingsClick = false;
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (settingsBubbleOpen) closeSettingsConfirmBubble();
      else openSettingsConfirmBubble();
    });

    if (settingsBubbleEl) {
      settingsBubbleEl.addEventListener("pointerdown", (ev) => {
        ev.stopPropagation();
      });
      settingsBubbleEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        closeSettingsConfirmBubble();
        openSettingsUI();
      });
    }

    window.addEventListener("pointerdown", (ev) => {
      if (!settingsBubbleOpen) return;
      const target = ev.target;
      if (settingsBubbleEl && (target === settingsBubbleEl || settingsBubbleEl.contains(target))) return;
      if (settingsBtnEl && (target === settingsBtnEl || settingsBtnEl.contains(target))) return;
      closeSettingsConfirmBubble();
    }, true);
    let closeBtnPress = null;
    let lastCloseBtnHandledAt = 0;

    if (settingsCloseBtnEl) {
      settingsCloseBtnEl.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        closeBtnPress = {
          pointerId: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
        };
        try { settingsCloseBtnEl.setPointerCapture(ev.pointerId); } catch (_) {}
      });

      const finishCloseBtnPress = (ev, cancelled) => {
        if (!closeBtnPress || ev.pointerId !== closeBtnPress.pointerId) return;
        const press = closeBtnPress;
        closeBtnPress = null;
        try {
          if (settingsCloseBtnEl.hasPointerCapture(ev.pointerId)) {
            settingsCloseBtnEl.releasePointerCapture(ev.pointerId);
          }
        } catch (_) {}
        if (cancelled) return;
        const dist = Math.hypot(ev.clientX - press.startX, ev.clientY - press.startY);
        const rect = settingsCloseBtnEl.getBoundingClientRect();
        const pad = 20;
        const nearBtn = ev.clientX >= rect.left - pad && ev.clientX <= rect.right + pad
          && ev.clientY >= rect.top - pad && ev.clientY <= rect.bottom + pad;
        if (dist <= 48 || nearBtn) {
          ev.preventDefault();
          ev.stopPropagation();
          lastCloseBtnHandledAt = performance.now();
          closeSettingsUI();
        }
      };

      settingsCloseBtnEl.addEventListener("pointerup", (ev) => finishCloseBtnPress(ev, false));
      settingsCloseBtnEl.addEventListener("pointercancel", (ev) => finishCloseBtnPress(ev, true));
      settingsCloseBtnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (performance.now() - lastCloseBtnHandledAt < 400) return;
        closeSettingsUI();
      });
    }

    let overlayBackdropPressId = null;
    settingsOverlayEl.addEventListener("pointerdown", (ev) => {
      overlayBackdropPressId = (ev.target === settingsOverlayEl) ? ev.pointerId : null;
    });
    settingsOverlayEl.addEventListener("click", (e) => {
      if (e.target === settingsOverlayEl && (overlayBackdropPressId !== null || e.detail === 0)) {
        overlayBackdropPressId = null;
        closeSettingsUI();
      } else {
        overlayBackdropPressId = null;
      }
    });
    if (settingsReturnShipBtnEl) {
      settingsReturnShipBtnEl.addEventListener("click", () => returnAlienToShipDistance(30));
    }
    if (settingsScenarioSelectEl) {
      settingsScenarioSelectEl.addEventListener("change", () => {
        const chosenId = settingsScenarioSelectEl.value;
        if (!chosenId || chosenId === CURRENT_SCENARIO_ID) {
          resetSettingsScenarioConfirm();
          return;
        }
        const target = availableScenariosCache.find((s) => s.id === chosenId);
        if (target) openScenarioSwitchConfirm(target);
        else resetSettingsScenarioConfirm();
      });
    }
    if (settingsScenarioCancelBtnEl) {
      settingsScenarioCancelBtnEl.addEventListener("click", resetSettingsScenarioConfirm);
    }
    if (settingsScenarioResumeBtnEl) {
      settingsScenarioResumeBtnEl.addEventListener("click", () => {
        if (pendingScenarioTarget) navigateToScenario(pendingScenarioTarget, false);
      });
    }
    if (settingsScenarioRestartBtnEl) {
      settingsScenarioRestartBtnEl.addEventListener("click", () => {
        if (pendingScenarioTarget) navigateToScenario(pendingScenarioTarget, true);
      });
    }
    if (settingsRestartBtnEl) {
      settingsRestartBtnEl.addEventListener("click", () => {
        resetSettingsScenarioConfirm();
        if (settingsRestartConfirmEl) settingsRestartConfirmEl.classList.add("open");
        settingsRestartBtnEl.style.display = "none";
        if (typeof api.syncHistoryGuard === "function") api.syncHistoryGuard();
        if (settingsRestartConfirmEl) {
          try { settingsRestartConfirmEl.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (_) {}
        }
      });
    }
    if (settingsRestartCancelBtnEl) {
      settingsRestartCancelBtnEl.addEventListener("click", resetSettingsRestartConfirm);
    }
    if (settingsRestartConfirmBtnEl) {
      settingsRestartConfirmBtnEl.addEventListener("click", restartGameFromSettings);
    }
    if (settingsCinematicPlayBtnEl) {
      settingsCinematicPlayBtnEl.addEventListener("click", () => {
        if (!window.AssemblageCinematics) return;
        const chosenId = (settingsCinematicSelectEl && settingsCinematicSelectEl.value)
          || (availableCinematicsCache[0] && availableCinematicsCache[0].id)
          || "arrivee_vaisseau_alien";
        closeSettingsUI();
        const interludeSvc = (world && world.hostServicesMap && world.hostServicesMap.get("ingameInterludes"))
          || (window.AssemblageRuntime && window.AssemblageRuntime.ingameInterludes);
        if (interludeSvc && typeof interludeSvc.has === "function" && interludeSvc.has(chosenId)) {
          interludeSvc.play(chosenId);
          return;
        }
        window.AssemblageCinematics.playOverlay(chosenId);
      });
    }
    joystickToggleEl.addEventListener("change", () => {
      api.setUseJoystick(joystickToggleEl.checked, true);
      const haTog = getHostAudio();
      if (haTog && typeof haTog.playSfx === "function") haTog.playSfx("ui_toggle", { on: joystickToggleEl.checked });
    });
    document.querySelectorAll("#settings-card .switch").forEach(enableSwipeSwitch);

    function getHostAudio() {
      return (world && world.hostAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.hostAudio) || null;
    }

    function ensureAudioMuteRowDom() {
      let row = settingsAudioRowEl || document.getElementById("settings-audio-row");
      let musicBtn = settingsMusicMuteBtnEl || document.getElementById("settings-music-mute-btn");
      let sfxBtn = settingsSfxMuteBtnEl || document.getElementById("settings-sfx-mute-btn");
      if (!row && joystickToggleEl) {
        const joyRow = joystickToggleEl.closest("label.setting-row");
        if (joyRow && joyRow.parentNode) {
          row = document.createElement("div");
          row.id = "settings-audio-row";
          row.className = "setting-row action-row audio-mute-row";
          row.setAttribute("role", "group");
          row.setAttribute("aria-label", "Contrôles audio");
          row.innerHTML =
            '<button id="settings-music-mute-btn" class="settings-audio-btn" type="button" aria-pressed="false">' +
              '<span class="audio-btn-icon" aria-hidden="true">🎵</span>' +
              '<span class="audio-btn-label">Musique</span>' +
              '<span class="audio-btn-state">ON</span>' +
            '</button>' +
            '<button id="settings-sfx-mute-btn" class="settings-audio-btn" type="button" aria-pressed="false">' +
              '<span class="audio-btn-icon" aria-hidden="true">🔊</span>' +
              '<span class="audio-btn-label">Bruitages</span>' +
              '<span class="audio-btn-state">ON</span>' +
            '</button>';
          joyRow.insertAdjacentElement("afterend", row);
          musicBtn = row.querySelector("#settings-music-mute-btn");
          sfxBtn = row.querySelector("#settings-sfx-mute-btn");
        }
      }
      return { row, musicBtn, sfxBtn };
    }

    function applyAudioBtnVisual(btn, muted, activeIcon, label) {
      if (!btn) return;
      btn.classList.toggle("is-muted", Boolean(muted));
      btn.setAttribute("aria-pressed", muted ? "true" : "false");
      btn.title = muted ? `${label} coupée (cliquer pour réactiver)` : `${label} active (cliquer pour couper)`;
      const iconEl = btn.querySelector(".audio-btn-icon");
      const stateEl = btn.querySelector(".audio-btn-state");
      if (iconEl) iconEl.textContent = muted ? "🔇" : activeIcon;
      if (stateEl) stateEl.textContent = muted ? "MUET" : "ON";
    }

    function syncAudioMuteButtons() {
      const { musicBtn, sfxBtn } = ensureAudioMuteRowDom();
      const ha = getHostAudio();
      let musicMuted = false;
      let sfxMuted = false;
      if (ha && typeof ha.isMusicMuted === "function") {
        musicMuted = Boolean(ha.isMusicMuted());
      } else {
        try {
          const rm = localStorage.getItem("assemblage_music_muted");
          musicMuted = rm !== null ? rm === "1" : localStorage.getItem("assemblage_audio_muted") === "1";
        } catch (_e) {}
      }
      if (ha && typeof ha.isSfxMuted === "function") {
        sfxMuted = Boolean(ha.isSfxMuted());
      } else {
        try {
          const rs = localStorage.getItem("assemblage_sfx_muted");
          sfxMuted = rs !== null ? rs === "1" : localStorage.getItem("assemblage_audio_muted") === "1";
        } catch (_e) {}
      }
      applyAudioBtnVisual(musicBtn, musicMuted, "🎵", "Musique");
      applyAudioBtnVisual(sfxBtn, sfxMuted, "🔊", "Bruitages");
    }

    const audioMuteDom = ensureAudioMuteRowDom();
    if (audioMuteDom.musicBtn) {
      audioMuteDom.musicBtn.addEventListener("click", () => {
        const ha = getHostAudio();
        let nextMuted = false;
        if (ha && typeof ha.setMusicMuted === "function") {
          nextMuted = !Boolean(ha.isMusicMuted());
          ha.setMusicMuted(nextMuted);
        } else {
          try {
            nextMuted = localStorage.getItem("assemblage_music_muted") !== "1";
            localStorage.setItem("assemblage_music_muted", nextMuted ? "1" : "0");
          } catch (_e) {}
        }
        syncAudioMuteButtons();
        if (!nextMuted && world && world.biomeAudio && typeof world.biomeAudio.unlockAndResume === "function") {
          world.biomeAudio.unlockAndResume();
        }
      });
    }
    if (audioMuteDom.sfxBtn) {
      audioMuteDom.sfxBtn.addEventListener("click", () => {
        const ha = getHostAudio();
        let nextMuted = false;
        if (ha && typeof ha.setSfxMuted === "function") {
          nextMuted = !Boolean(ha.isSfxMuted());
          ha.setSfxMuted(nextMuted);
        } else {
          try {
            nextMuted = localStorage.getItem("assemblage_sfx_muted") !== "1";
            localStorage.setItem("assemblage_sfx_muted", nextMuted ? "1" : "0");
          } catch (_e) {}
        }
        syncAudioMuteButtons();
        if (!nextMuted && ha && typeof ha.playTone === "function") {
          try { ha.playTone({ freq: 587.33, duration: 0.08, type: "sine", gain: 0.06 }); } catch (_e) {}
        }
      });
    }
    syncAudioMuteButtons();

    const LARGE_TEXT_STORAGE_KEY = "assemblage_large_text";

    function ensureLargeTextRowDom() {
      let row = document.getElementById("settings-large-text-row");
      let toggle = largeTextToggleEl || document.getElementById("large-text-toggle");
      if (!toggle) {
        const anchorRow = audioMuteDom.row || document.getElementById("settings-audio-row") || (joystickToggleEl && joystickToggleEl.closest("label.setting-row"));
        if (anchorRow && anchorRow.parentNode) {
          row = document.createElement("label");
          row.id = "settings-large-text-row";
          row.className = "setting-row";
          row.setAttribute("for", "large-text-toggle");
          row.innerHTML =
            '<div class="setting-info">' +
              '<div class="setting-label">Gros texte</div>' +
              '<div class="setting-desc">Agrandit les textes des dialogues, quêtes et menus.</div>' +
            '</div>' +
            '<span class="switch">' +
              '<input id="large-text-toggle" type="checkbox" />' +
              '<span class="slider"></span>' +
            '</span>';
          anchorRow.insertAdjacentElement("afterend", row);
          toggle = row.querySelector("#large-text-toggle");
          const sw = row.querySelector(".switch");
          if (sw) enableSwipeSwitch(sw);
        }
      }
      return { row, toggle };
    }

    function readLargeTextPref() {
      try {
        return localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === "1";
      } catch (_e) {
        return false;
      }
    }

    function setLargeTextMode(enabled, persist = true) {
      const on = Boolean(enabled);
      state.largeText = on;
      if (document.body) document.body.classList.toggle("large-text", on);
      if (document.documentElement) document.documentElement.classList.toggle("large-text", on);
      const { toggle } = ensureLargeTextRowDom();
      if (toggle && toggle.checked !== on) toggle.checked = on;
      if (persist) {
        try {
          localStorage.setItem(LARGE_TEXT_STORAGE_KEY, on ? "1" : "0");
        } catch (_e) {}
      }
    }

    const largeTextDom = ensureLargeTextRowDom();
    setLargeTextMode(readLargeTextPref(), false);
    if (largeTextDom.toggle) {
      largeTextDom.toggle.addEventListener("change", () => {
        setLargeTextMode(largeTextDom.toggle.checked, true);
        const haTog = getHostAudio();
        if (haTog && typeof haTog.playSfx === "function") haTog.playSfx("ui_toggle", { on: largeTextDom.toggle.checked });
      });
    }

    return {
      resetSettingsRestartConfirm,
      urlExistsHead,
      resolveScenarioTargetUrl,
      refreshAvailableScenarios,
      resetSettingsScenarioConfirm,
      renderSettingsScenarioSelector,
      openScenarioSwitchConfirm,
      navigateToScenario,
      isPositionBlockedNearShip,
      returnAlienToShipDistance,
      restartGameFromSettings,
      openSettingsUI,
      refreshSettingsCinematics,
      closeSettingsUI,
      openSettingsConfirmBubble,
      closeSettingsConfirmBubble,
      isSettingsConfirmBubbleOpen: () => settingsBubbleOpen,
      resetSettingsBtnPosition,
      enableSwipeSwitch,
      syncAudioMuteButtons,
      setLargeTextMode,
    };
  };
})();
