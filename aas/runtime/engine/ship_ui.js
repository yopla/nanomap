// Interface du vaisseau : atelier d'assemblage, drag & drop souris/tactile, grille, fiches, biomes & voyage.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createShipUI = function createShipUI(app) {
    const { consts, dom, data, state, world, api } = app;
    const {
      ASSET_BASE,
      LEVEL_FILTER_MENU,
      SHIP_CONTACT_ENTER_DIST,
      ANCHOR_PIXELS_PER_METER = 18,
      DOUBLE_TAP_WINDOW_MS = 380,
      pairKey,
      isTagIngredient,
    } = consts;
    const {
      elementsById,
      discovered,
      crafted,
      unlockedRecipes,
      failedRecipes,
      extElementActions,
      chunks,
      ship,
      alien,
      cam,
    } = world;
    const {
      overlayEl,
      shipStatsEl,
      shipBackBtnEl,
      exitBtnEl,
      shipViewHubEl,
      shipViewCraftEl,
      shipViewBiomesEl,
      shipViewSavesEl,
      shipViewIntegratorMapEl,
      hubBiomeBadgeEl,
      hubCraftBtnEl,
      hubBiomesBtnEl,
      hubSavesBtnEl,
      hubIntegratorMapBtnEl,
      hubIntegratorPilotBtnEl,
      integratorMapCanvasEl,
      biomesListEl,
      saveNowBtnEl,
      saveExportBtnEl,
      saveImportBtnEl,
      saveTextBtnEl,
      saveImportInputEl,
      slotAEl,
      slotBEl,
      assembleBtnEl,
      benchFeedbackEl,
      filterDiscoveredBtnEl,
      craftHintsBtnEl,
      lvlBarEl,
      gridWrapEl,
      elementsGridEl,
      emptyMsgEl,
      descPanelEl,
      descTitleEl,
      descBodyEl,
      descColRightEl,
      descDetailsBtnEl,
      descDetailsEl,
      descRecipeEl,
      descUsesBtnEl,
      descUsesEl,
      descExtActionsEl,
      descCloseBtnEl,
      dragGhostEl,
    } = dom;

    const descColLeftEl = descPanelEl ? descPanelEl.querySelector(".desc-col-left") : null;
    const descSessionStateById = new Map();
    let restoringDescScroll = false;

    function saveDescSessionState(elId) {
      if (!elId || !elementsById.has(elId)) return;
      const prev = descSessionStateById.get(elId) || {};
      descSessionStateById.set(elId, {
        showDetails: Boolean(state.inspectedId === elId ? state.showDescDetails : prev.showDetails),
        panelScrollTop: descPanelEl ? descPanelEl.scrollTop : (prev.panelScrollTop || 0),
        leftScrollTop: descColLeftEl ? descColLeftEl.scrollTop : (prev.leftScrollTop || 0),
        rightScrollTop: descColRightEl ? descColRightEl.scrollTop : (prev.rightScrollTop || 0),
      });
    }

    function applyDescSessionScroll(elId) {
      const saved = (elId && descSessionStateById.has(elId)) ? descSessionStateById.get(elId) : null;
      const applyNow = () => {
        if (elId && state.inspectedId !== elId) return;
        restoringDescScroll = true;
        if (descPanelEl) descPanelEl.scrollTop = saved ? (saved.panelScrollTop || 0) : 0;
        if (descColLeftEl) descColLeftEl.scrollTop = saved ? (saved.leftScrollTop || 0) : 0;
        if (descColRightEl) descColRightEl.scrollTop = saved ? (saved.rightScrollTop || 0) : 0;
        restoringDescScroll = false;
      };
      applyNow();
      requestAnimationFrame(applyNow);
    }

    function bindDescScrollMemory(scrollerEl) {
      if (!scrollerEl) return;
      scrollerEl.addEventListener("scroll", () => {
        if (restoringDescScroll || !state.inspectedId) return;
        saveDescSessionState(state.inspectedId);
      }, { passive: true });
    }
    bindDescScrollMemory(descPanelEl);
    bindDescScrollMemory(descColLeftEl);
    bindDescScrollMemory(descColRightEl);

    let dragState = null;
    let suppressClickUntil = 0;
    let suppressGridClickUntil = 0;
    let suppressSlotClickUntil = 0;
    let lastCardTapId = "";
    let lastCardTapAt = 0;
    let pendingGridTouch = null;
    let troisChoixEditorOverlay = null;
    let isTravelingBiome = false;
    let pendingShipMove = null;
    let shipViewStack = [];
    let imapRenderRafId = 0;
    const imapView = {
      centerX: 0,
      centerY: 0,
      zoom: 0.045,
      dragMode: "", // "" | "pan" | "ship"
      dragTouchId: null,
      lastScreenX: 0,
      lastScreenY: 0,
      needsAutoFit: true,
    };

    function validateSlots() {
      if (state.slotA && api.getQty(state.slotA) <= 0) state.slotA = "";
      if (state.slotB) {
        if (state.slotB === state.slotA && api.getQty(state.slotB) < 2) state.slotB = "";
        else if (api.getQty(state.slotB) <= 0) state.slotB = "";
      }
    }

    function renderSlotButton(btnEl, id, placeholder) {
      if (id && elementsById.has(id)) {
        const el = elementsById.get(id);
        btnEl.innerHTML = `<span class="slot-icon">${api.renderElementIconHtml(el, 56)}</span>`;
        btnEl.title = `${el.name} (Niveau ${el.level}) • Cliquer pour vider • Glisser pour échanger`;
        btnEl.setAttribute("aria-label", `${el.name}, niveau ${el.level} — Cliquer pour vider`);
        btnEl.classList.add("filled");
        btnEl.classList.remove("can-place");
        btnEl.style.borderColor = el.color || "#66d9ff";
      } else {
        const inspectedId = state.inspectedId;
        const selEl = (inspectedId && elementsById.has(inspectedId) && getRemainingQty(inspectedId) > 0)
          ? elementsById.get(inspectedId)
          : null;
        if (selEl) {
          btnEl.innerHTML = `<span class="slot-title">${placeholder}</span><span class="slot-sub">Cliquer pour placer ${selEl.name}</span>`;
          btnEl.title = `Cliquer pour placer ${selEl.name} ou glisser un élément ici`;
          btnEl.setAttribute("aria-label", `${placeholder} — Cliquer pour placer ${selEl.name}`);
          btnEl.classList.add("can-place");
        } else {
          btnEl.innerHTML = `<span class="slot-title">${placeholder}</span><span class="slot-sub">Glisser un élément ici</span>`;
          btnEl.title = "Glissez-déposez un élément de l'inventaire ici";
          btnEl.setAttribute("aria-label", placeholder);
          btnEl.classList.remove("can-place");
        }
        btnEl.classList.remove("filled");
        btnEl.style.borderColor = "";
      }
    }

    function renderWorkbench() {
      renderSlotButton(slotAEl, state.slotA, "Emplacement A");
      renderSlotButton(slotBEl, state.slotB, "Emplacement B");

      const knownPair = getKnownRecipeResultForPair(state.slotA, state.slotB);
      const isKnownHint = Boolean(state.showCraftHints && knownPair);
      if (slotAEl) slotAEl.classList.toggle("hint-known-recipe", isKnownHint);
      if (slotBEl) slotBEl.classList.toggle("hint-known-recipe", isKnownHint);
      if (assembleBtnEl) {
        assembleBtnEl.classList.toggle("hint-known-recipe", isKnownHint);
        if (knownPair) {
          const targetName = String(knownPair.name || knownPair.id || "");
          assembleBtnEl.classList.add("has-target");
          assembleBtnEl.innerHTML = `<span class="assemble-action">⚗️ Assembler</span><span class="assemble-target">${api.renderElementIconHtml(knownPair, 16)}<span class="assemble-target-name">${api.escapeHtmlText(targetName)}</span></span>`;
          assembleBtnEl.title = `Assembler pour obtenir : ${targetName}`;
          assembleBtnEl.setAttribute("aria-label", `Assembler pour obtenir ${targetName}`);
        } else {
          assembleBtnEl.classList.remove("has-target");
          assembleBtnEl.textContent = "⚗️ Assembler";
          assembleBtnEl.title = "";
          assembleBtnEl.removeAttribute("aria-label");
        }
      }

      assembleBtnEl.disabled = !api.canAffordPair(state.slotA, state.slotB);
    }

    function renderToolbar() {
      const showAllDiscovered = state.showAllDiscovered;
      const showCraftHints = state.showCraftHints;
      const levelFilter = state.levelFilter;
      const maxElementLevel = state.maxElementLevel;

      const inStockOnly = !showAllDiscovered;
      filterDiscoveredBtnEl.classList.toggle("active", inStockOnly);
      filterDiscoveredBtnEl.setAttribute("aria-pressed", inStockOnly ? "true" : "false");

      if (craftHintsBtnEl) {
        craftHintsBtnEl.classList.toggle("active", showCraftHints);
        craftHintsBtnEl.setAttribute("aria-pressed", showCraftHints ? "true" : "false");
      }

      lvlBarEl.innerHTML = "";
      for (let lvl = 0; lvl <= maxElementLevel; lvl++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lvl-btn" + (levelFilter === lvl ? " active" : "");
        b.textContent = lvl === 0 ? "Tous" : String(lvl);
        b.addEventListener("click", () => {
          state.levelFilter = lvl;
          renderToolbar();
          renderGrid();
        });
        lvlBarEl.appendChild(b);
      }
      const menuFilterBtn = document.createElement("button");
      menuFilterBtn.type = "button";
      menuFilterBtn.className = "lvl-btn" + (levelFilter === LEVEL_FILTER_MENU ? " active" : "");
      menuFilterBtn.textContent = "🧩 Menus";
      menuFilterBtn.title = "Afficher uniquement les éléments ayant un menu qui s'ouvre";
      menuFilterBtn.addEventListener("click", () => {
        state.levelFilter = LEVEL_FILTER_MENU;
        renderToolbar();
        renderGrid();
      });
      lvlBarEl.appendChild(menuFilterBtn);

      if (world.rewardManager && typeof world.rewardManager.getProgressSummary === "function") {
        const prog = world.rewardManager.getProgressSummary();
        if (prog && prog.enabled && prog.levels && prog.levels.length > 0) {
          const pill = document.createElement("span");
          pill.className = "reward-tier-pill" + (prog.allComplete ? " complete" : "");
          if (prog.allComplete) {
            pill.textContent = `🎁 Butin : Niv. ${prog.currentLevel ?? prog.levels[prog.levels.length - 1].level} ✓`;
            pill.title = "Tous les niveaux d'assemblage sont complétés !";
          } else if (prog.currentLevel !== null) {
            pill.textContent = `🎁 Butin : Niv. ${prog.currentLevel} (${prog.currentCrafted}/${prog.currentTotal})`;
            pill.title = `Les récompenses de mobs et mini-jeux donnent des éléments/recettes du Niveau ${prog.currentLevel} (${prog.currentCrafted}/${prog.currentTotal} assemblés).`;
          }
          if (pill.textContent) lvlBarEl.appendChild(pill);
        }
      }
    }

    function isElementActionAvailable(el) {
      if (!el || !el.id) return false;
      if (api.getQty(el.id) <= 0) return false;
      const isCraftable = Number(el.level) >= 2 && Array.isArray(el.recipe) && el.recipe.length >= 2;
      if (isCraftable && crafted && !crafted.has(el.id)) return false;
      return true;
    }

    function getElementActionsFor(el) {
      if (!isElementActionAvailable(el)) return [];
      return extElementActions.filter(act => {
        if (typeof act.match === "function") {
          try { return Boolean(act.match(el)); } catch (_e) { return false; }
        }
        return Boolean(act.elementId) && act.elementId === el.id;
      });
    }

    function hasElementAction(el) {
      return getElementActionsFor(el).length > 0;
    }

    function getUsesOf(id) {
      const elSelf = elementsById.get(id);
      const uses = [];
      for (const u of state.elementsList) {
        if (!Array.isArray(u.recipe)) continue;
        if (u.recipe.includes(id)) {
          uses.push(u);
          continue;
        }
        if (elSelf && u.id !== id) {
          for (const ing of u.recipe) {
            if (isTagIngredient(ing) && api.elementMatchesIngredient(elSelf, ing)) {
              uses.push(u);
              break;
            }
          }
        }
      }
      return uses;
    }

    function isDeadEndElement(id) {
      return getUsesOf(id).length === 0;
    }

    function isFailedRecipePair(idA, idB) {
      return Boolean(idA && idB) && failedRecipes.has(pairKey(idA, idB)) && !api.findRecipeResult(idA, idB);
    }

    function isRecipeKnownForElement(resId) {
      if (!resId) return false;
      return Boolean(
        (discovered && discovered.has(resId))
        || (crafted && crafted.has(resId))
        || (unlockedRecipes && unlockedRecipes.has(resId))
      );
    }

    function getKnownRecipeResultForPair(idA, idB) {
      if (!idA || !idB) return null;
      const resId = api.findRecipeResult(idA, idB);
      if (!resId || !isRecipeKnownForElement(resId)) return null;
      return elementsById.get(resId) || { id: resId, name: resId };
    }

    function getKnownRecipeMatchesForCard(elId) {
      if (!elId) return [];
      const slotA = state.slotA;
      const slotB = state.slotB;
      const anchors = [];
      if (slotA && slotB) {
        if (slotA === slotB) {
          anchors.push(slotA);
        } else if (elId === slotA) {
          anchors.push(slotB);
        } else if (elId === slotB) {
          anchors.push(slotA);
        } else {
          anchors.push(slotA, slotB);
        }
      } else if (slotA || slotB) {
        anchors.push(slotA || slotB);
      } else {
        return [];
      }
      const seen = new Set();
      const out = [];
      for (const aid of anchors) {
        const resEl = getKnownRecipeResultForPair(aid, elId);
        if (resEl && !seen.has(resEl.id)) {
          seen.add(resEl.id);
          out.push(resEl);
        }
      }
      return out;
    }

    function getFailedPartnerNamesForCard(elId) {
      if (!elId) return [];
      const slotA = state.slotA;
      const slotB = state.slotB;
      const anchors = [];
      if (slotA && slotB) {
        if (slotA === slotB) {
          anchors.push(slotA);
        } else if (elId === slotA) {
          anchors.push(slotB);
        } else if (elId === slotB) {
          anchors.push(slotA);
        } else {
          if (isFailedRecipePair(slotA, elId) && isFailedRecipePair(slotB, elId)) {
            anchors.push(slotA, slotB);
          }
          return anchors.map(aid => elementsById.get(aid)?.name || aid);
        }
      } else if (slotA || slotB) {
        anchors.push(slotA || slotB);
      } else {
        return [];
      }
      const out = [];
      for (const aid of anchors) {
        if (isFailedRecipePair(aid, elId)) {
          out.push(elementsById.get(aid)?.name || aid);
        }
      }
      return out;
    }

    function renderDescriptionPanel() {
      const inspectedId = state.inspectedId;
      descPanelEl.classList.add("open");
      if (!inspectedId || !elementsById.has(inspectedId)) {
        descPanelEl.classList.add("empty");
        descTitleEl.innerHTML = "<span>🔍 Détails de l'élément</span>";
        descBodyEl.textContent = "Sélectionnez un élément pour afficher ses détails, ou glissez-le vers un emplacement pour l'assembler.";
        descRecipeEl.textContent = "";
        if (descDetailsBtnEl) {
          descDetailsBtnEl.classList.remove("active");
          descDetailsBtnEl.setAttribute("aria-expanded", "false");
        }
        if (descDetailsEl) descDetailsEl.classList.remove("open");
        if (descUsesBtnEl) descUsesBtnEl.style.display = "none";
        if (descUsesEl) {
          descUsesEl.style.display = "none";
          descUsesEl.classList.remove("open");
          descUsesEl.textContent = "";
        }
        if (descExtActionsEl) {
          descExtActionsEl.innerHTML = "";
          descExtActionsEl.classList.remove("open");
        }
        if (descColRightEl) descColRightEl.classList.remove("details-open");
        return;
      }
      descPanelEl.classList.remove("empty");
      const showDescDetails = state.showDescDetails;
      const showUses = state.showUses;
      const el = elementsById.get(inspectedId);
      descTitleEl.innerHTML = `${api.renderElementIconHtml(el, 28)}<span>${el.name}</span>`;
      descBodyEl.innerHTML = api.formatRichElementTextHtml(el.description || "", 18);

      if (Number(el.level) === 1 || !Array.isArray(el.recipe) || el.recipe.length === 0) {
        const spawns = api.getElementBiomeSpawns(el);
        const bIds = spawns.map(sp => sp.biome);
        let bLabelHtml = "";
        if (bIds.includes("all")) {
          bLabelHtml = api.escapeHtmlText("🌐 Tous les biomes");
        } else {
          bLabelHtml = bIds.map(bid => {
            const bInfo = api.getBiomeById(bid);
            return bInfo ? api.formatBiomeInlineHtml(bInfo, 17) : api.escapeHtmlText(bid);
          }).join(", ");
        }
        const prefix = (bIds.length > 1 || bIds.includes("all")) ? "Biomes" : "Biome";
        descRecipeEl.innerHTML = bLabelHtml
          ? `🌍 Ressource naturelle (Niveau 1)<br>${prefix} : ${bLabelHtml}`
          : "🌍 Ressource naturelle (Niveau 1)";
      } else if (el.recipe.length === 2) {
        const a = elementsById.get(el.recipe[0]);
        const b = elementsById.get(el.recipe[1]);
        const aHtml = a ? api.formatElementInlineHtml(a, 16) : api.escapeHtmlText(el.recipe[0]);
        const bHtml = b ? api.formatElementInlineHtml(b, 16) : api.escapeHtmlText(el.recipe[1]);
        let recHtml = `🧪 Recette : ${aHtml} + ${bHtml}`;
        const visSpawns = api.getElementBiomeSpawns(el).filter(sp => sp.showInBiomeMenu);
        if (visSpawns.length > 0) {
          const bIds = visSpawns.map(sp => sp.biome);
          const bLabelHtml = bIds.includes("all")
            ? api.escapeHtmlText("🌐 Tous les biomes")
            : bIds.map(bid => {
                const bInfo = api.getBiomeById(bid);
                return bInfo ? api.formatBiomeInlineHtml(bInfo, 17) : api.escapeHtmlText(bid);
              }).join(", ");
          recHtml += `<br>🌍 Aussi trouvable dans : ${bLabelHtml}`;
        }
        descRecipeEl.innerHTML = recHtml;
      } else {
        descRecipeEl.textContent = "";
      }

      if (descDetailsBtnEl) {
        descDetailsBtnEl.textContent = `ℹ️ Détails ${showDescDetails ? "▴" : "▾"}`;
        descDetailsBtnEl.classList.toggle("active", showDescDetails);
        descDetailsBtnEl.setAttribute("aria-expanded", showDescDetails ? "true" : "false");
      }
      if (descDetailsEl) {
        descDetailsEl.classList.toggle("open", showDescDetails);
      }

      if (descUsesBtnEl) {
        descUsesBtnEl.style.display = "none";
      }
      if (descUsesEl) {
        descUsesEl.style.display = "none";
        descUsesEl.classList.remove("open");
        descUsesEl.textContent = "";
      }

      if (descExtActionsEl) {
        descExtActionsEl.innerHTML = "";
        const matching = getElementActionsFor(el);
        if (matching.length > 0) {
          for (const act of matching) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "desc-ext-action-btn";
            if (act.accentColor) btn.style.setProperty("--ext-action-accent", act.accentColor);
            const prefix = act.icon ? `${act.icon} ` : "";
            btn.innerHTML = api.formatRichElementTextHtml(`${prefix}${act.buttonText || "Ouvrir l'élément"}`, 18);
            btn.addEventListener("click", () => {
              if (!isElementActionAvailable(el)) return;
              if (typeof act.onClick === "function") {
                try { act.onClick(el); } catch (err) { console.error(err); }
              }
            });
            descExtActionsEl.appendChild(btn);
          }
          descExtActionsEl.classList.add("open");
        } else {
          descExtActionsEl.classList.remove("open");
        }
      }

      if (descColRightEl) {
        descColRightEl.classList.toggle("details-open", showDescDetails);
      }
    }

    let lastGridLayoutAvailH = 0;
    let lastGridLayoutHorizontal = null;

    function isHorizontalGridMode() {
      if (!gridWrapEl || typeof window.getComputedStyle !== "function") return false;
      const cs = window.getComputedStyle(gridWrapEl);
      return (cs.overflowX === "auto" || cs.overflowX === "scroll") && cs.overflowY === "hidden";
    }

    function syncHorizontalGridMetrics(force = false) {
      if (!gridWrapEl || !elementsGridEl || typeof window.getComputedStyle !== "function") return;
      const horizontal = isHorizontalGridMode();
      if (!horizontal) {
        if (lastGridLayoutHorizontal !== false) {
          elementsGridEl.style.removeProperty("--craft-grid-rows");
          elementsGridEl.style.removeProperty("--craft-card-size");
          elementsGridEl.style.removeProperty("--craft-icon-scale");
          elementsGridEl.style.removeProperty("--craft-emoji-size");
          lastGridLayoutHorizontal = false;
          lastGridLayoutAvailH = 0;
        }
        return;
      }
      const csWrap = window.getComputedStyle(gridWrapEl);
      const padY = (parseFloat(csWrap.paddingTop) || 0) + (parseFloat(csWrap.paddingBottom) || 0);
      const availH = Math.floor(gridWrapEl.clientHeight - padY);
      if (availH < 40) return;
      if (!force && lastGridLayoutHorizontal === true && Math.abs(availH - lastGridLayoutAvailH) < 6) {
        return;
      }
      lastGridLayoutHorizontal = true;
      lastGridLayoutAvailH = availH;

      const csGrid = window.getComputedStyle(elementsGridEl);
      const gap = parseFloat(csGrid.rowGap) || 8;
      const isLandscape = window.innerWidth > window.innerHeight;
      let rows = 3;
      if (isLandscape && window.innerHeight <= 540) {
        if ((availH - gap * 2) / 3 >= 54) rows = 3;
        else if ((availH - gap) / 2 >= 48) rows = 2;
        else rows = 1;
      } else if (window.innerWidth <= 720) {
        rows = ((availH - gap * 2) / 3 >= 50) ? 3 : 2;
      } else {
        rows = ((availH - gap * 3) / 4 >= 92) ? 4 : (((availH - gap * 2) / 3 >= 58) ? 3 : 2);
      }

      const rawCard = Math.floor((availH - gap * (rows - 1)) / rows);
      const cardSize = Math.max(46, Math.min(116, rawCard));
      const iconScale = Math.max(0.62, Math.min(2.15, (cardSize - 10) / 48));
      const emojiSize = Math.max(24, Math.round(cardSize * 0.66));

      elementsGridEl.style.setProperty("--craft-grid-rows", String(rows));
      elementsGridEl.style.setProperty("--craft-card-size", `${cardSize}px`);
      elementsGridEl.style.setProperty("--craft-icon-scale", iconScale.toFixed(3));
      elementsGridEl.style.setProperty("--craft-emoji-size", `${emojiSize}px`);
    }

    window.addEventListener("resize", () => {
      if (state.uiOpen && state.shipViewMode === "craft") {
        syncHorizontalGridMetrics(false);
      }
    });
    window.addEventListener("orientationchange", () => {
      if (state.uiOpen && state.shipViewMode === "craft") {
        setTimeout(() => syncHorizontalGridMetrics(true), 80);
      }
    });

    function hitTestSlot(rect, x, y, pad) {
      return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
    }

    function getHoveredSlot(clientX, clientY, isTouch = false) {
      const pad = isTouch ? 18 : 8;
      const ghostY = isTouch ? (clientY - 46) : clientY;
      const ra = slotAEl.getBoundingClientRect();
      if (hitTestSlot(ra, clientX, clientY, pad) || (isTouch && hitTestSlot(ra, clientX, ghostY, pad))) {
        return "a";
      }
      const rb = slotBEl.getBoundingClientRect();
      if (hitTestSlot(rb, clientX, clientY, pad) || (isTouch && hitTestSlot(rb, clientX, ghostY, pad))) {
        return "b";
      }
      return "";
    }

    function updateDragHoverVisual(slotKey) {
      slotAEl.classList.toggle("drag-over", slotKey === "a");
      slotBEl.classList.toggle("drag-over", slotKey === "b");
    }

    function positionDragGhost(clientX, clientY, isTouch) {
      dragGhostEl.style.setProperty("--ghost-x", `${clientX}px`);
      dragGhostEl.style.setProperty("--ghost-y", `${clientY - (isTouch ? 56 : 0)}px`);
    }

    function activateDragVisual(dragSt, clientX, clientY) {
      const el = elementsById.get(dragSt.id);
      if (!el) return;
      dragSt.active = true;
      if (dragSt.sourceEl) dragSt.sourceEl.classList.add("dragging");
      dragGhostEl.innerHTML = `${api.renderElementIconHtml(el, 24)}<span>${el.name}</span>`;
      dragGhostEl.style.borderColor = el.color || "#66d9ff";
      positionDragGhost(clientX, clientY, dragSt.isTouch);
      dragGhostEl.style.display = "inline-flex";
      updateDragHoverVisual(getHoveredSlot(clientX, clientY, dragSt.isTouch));
    }

    function dropElementOnSlot(targetSlot, id, source) {
      if (!id || !elementsById.has(id)) return;
      const slotA = state.slotA;
      const slotB = state.slotB;
      if ((source === "slot_a" && targetSlot === "b") || (source === "slot_b" && targetSlot === "a")) {
        state.slotA = slotB;
        state.slotB = slotA;
      } else if ((source === "slot_a" && targetSlot === "a") || (source === "slot_b" && targetSlot === "b")) {
        return;
      } else {
        const qty = api.getQty(id);
        if (qty <= 0) {
          benchFeedbackEl.textContent = "Cet élément n'est pas en stock (×0).";
          benchFeedbackEl.style.color = "#ffc86b";
          return;
        }
        if (targetSlot === "a") {
          if (slotB === id && qty < 2) {
            benchFeedbackEl.textContent = "Il faut ×2 de cet élément pour l'assembler avec lui-même.";
            benchFeedbackEl.style.color = "#ffb86b";
            return;
          }
          state.slotA = id;
        } else {
          if (slotA === id && qty < 2) {
            benchFeedbackEl.textContent = "Il faut ×2 de cet élément pour l'assembler avec lui-même.";
            benchFeedbackEl.style.color = "#ffb86b";
            return;
          }
          state.slotB = id;
        }
      }
      benchFeedbackEl.textContent = "";
      renderWorkbench();
      renderGrid();
    }

    function flashSlotPlaced(targetSlot) {
      const btnEl = targetSlot === "a" ? slotAEl : slotBEl;
      if (!btnEl) return;
      const ha = (world && world.hostAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.hostAudio) || null;
      if (ha && typeof ha.playSfx === "function") ha.playSfx("slot_place");
      btnEl.classList.remove("slot-placed-flash");
      void btnEl.offsetWidth;
      btnEl.classList.add("slot-placed-flash");
      setTimeout(() => btnEl.classList.remove("slot-placed-flash"), 340);
    }

    function isElementRecipeOnly(id) {
      return Boolean(unlockedRecipes && unlockedRecipes.has(id) && !(crafted && crafted.has(id)));
    }

    function placeElementInSlot(targetSlot, id) {
      if (!id || !elementsById.has(id)) return false;
      if (isElementRecipeOnly(id) && api.getQty(id) <= 0) {
        return false;
      }
      if (getRemainingQty(id) <= 0) {
        benchFeedbackEl.textContent = api.getQty(id) <= 0
          ? "Cet élément n'est pas en stock (×0)."
          : "Tous vos exemplaires de cet élément sont déjà placés.";
        benchFeedbackEl.style.color = "#ffc86b";
        return false;
      }
      dropElementOnSlot(targetSlot, id, "grid");
      flashSlotPlaced(targetSlot);
      renderDescriptionPanel();
      return true;
    }

    function placeElementInNextSlot(id) {
      const targetSlot = !state.slotA ? "a" : "b";
      return placeElementInSlot(targetSlot, id);
    }

    function clearPendingGridTouch() {
      if (!pendingGridTouch) return;
      if (pendingGridTouch.timer) clearTimeout(pendingGridTouch.timer);
      if (pendingGridTouch.card) pendingGridTouch.card.classList.remove("hold-arming");
      pendingGridTouch = null;
    }

    function endDrag(clientX, clientY, cancelled = false) {
      clearPendingGridTouch();
      if (gridWrapEl) {
        gridWrapEl.style.overflowY = "";
        gridWrapEl.classList.remove("drag-locked");
      }
      if (!dragState) return;
      const st = dragState;
      dragState = null;
      if (st.sourceEl) st.sourceEl.classList.remove("dragging", "drag-grabbed", "hold-arming");
      dragGhostEl.classList.remove("grab-pop");
      dragGhostEl.style.display = "none";
      updateDragHoverVisual("");
      if (st.active) {
        suppressClickUntil = performance.now() + 400;
        if (!cancelled) {
          const target = getHoveredSlot(clientX, clientY, st.isTouch);
          if (target) {
            dropElementOnSlot(target, st.id, st.source);
          } else if (st.source === "slot_a" && state.slotA) {
            state.slotA = "";
            benchFeedbackEl.textContent = "";
            renderWorkbench();
            renderGrid();
          } else if (st.source === "slot_b" && state.slotB) {
            state.slotB = "";
            benchFeedbackEl.textContent = "";
            renderWorkbench();
            renderGrid();
          }
        }
      } else if (!cancelled && st.isTouch) {
        if (st.source === "grid") {
          onElementCardClick(st.id, true);
          suppressGridClickUntil = performance.now() + 400;
        } else if (st.source === "slot_a" && state.slotA) {
          state.slotA = "";
          renderWorkbench();
          renderGrid();
          suppressSlotClickUntil = performance.now() + 400;
        } else if (st.source === "slot_b" && state.slotB) {
          state.slotB = "";
          renderWorkbench();
          renderGrid();
          suppressSlotClickUntil = performance.now() + 400;
        }
      }
    }

    function getRemainingQty(id) {
      const used = (state.slotA === id ? 1 : 0) + (state.slotB === id ? 1 : 0);
      return Math.max(0, api.getQty(id) - used);
    }

    function beginDragCandidate(id, source, sourceEl, clientX, clientY, isTouch, touchId = null) {
      if (!id || !elementsById.has(id)) return;
      if (source === "grid" && getRemainingQty(id) <= 0) {
        if (isElementRecipeOnly(id)) {
          return;
        }
        benchFeedbackEl.textContent = api.getQty(id) <= 0
          ? "Cet élément n'est pas en stock (×0)."
          : "Tous vos exemplaires de cet élément sont déjà placés.";
        benchFeedbackEl.style.color = "#ffc86b";
        return;
      }
      if (dragState) endDrag(clientX, clientY, true);
      dragState = {
        id,
        source,
        sourceEl,
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastY: clientY,
        isTouch,
        touchId,
        active: false,
      };
    }

    window.addEventListener("mousemove", (e) => {
      if (!dragState || dragState.isTouch) return;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      if (!dragState.active) {
        if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) >= 6) {
          activateDragVisual(dragState, e.clientX, e.clientY);
        }
      } else {
        positionDragGhost(e.clientX, e.clientY, false);
        updateDragHoverVisual(getHoveredSlot(e.clientX, e.clientY, false));
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!dragState || dragState.isTouch) return;
      endDrag(e.clientX, e.clientY, false);
    });

    function findDragTouch(touchList, touchId) {
      if (!touchList || touchList.length === 0) return null;
      if (touchId === null || touchId === undefined) return touchList[0];
      for (let i = 0; i < touchList.length; i++) {
        if (touchList[i].identifier === touchId) return touchList[i];
      }
      return null;
    }

    function startImmediateTouchDrag(p, clientX, clientY) {
      if (!p) return;
      if (p.card) {
        p.card.classList.remove("hold-arming");
        p.card.classList.add("drag-grabbed");
      }
      if (gridWrapEl) {
        gridWrapEl.classList.add("drag-locked");
      }
      beginDragCandidate(p.id, "grid", p.card, p.startX, p.startY, true, p.touchId);
      if (dragState) {
        dragState.lastX = clientX;
        dragState.lastY = clientY;
        activateDragVisual(dragState, clientX, clientY);
        dragGhostEl.classList.remove("grab-pop");
        void dragGhostEl.offsetWidth;
        dragGhostEl.classList.add("grab-pop");
      }
      if (navigator.vibrate) {
        try { navigator.vibrate(10); } catch (_) {}
      }
    }

    function isTouchDirectedTowardSlots(startX, startY, dx, dy) {
      if (dy >= -1 || !slotAEl || !slotBEl) return false;
      const ra = slotAEl.getBoundingClientRect();
      const rb = slotBEl.getBoundingClientRect();
      if (ra.width <= 0 && rb.width <= 0) return false;
      const minLeft = Math.min(ra.left, rb.left) - 48;
      const maxRight = Math.max(ra.right, rb.right) + 48;
      const targetY = ((ra.top + ra.bottom) + (rb.top + rb.bottom)) * 0.25;
      if (targetY >= startY) return false;
      const t = (targetY - startY) / dy;
      if (t <= 0) return false;
      const projectedX = startX + dx * t;
      return projectedX >= minLeft && projectedX <= maxRight;
    }

    window.addEventListener("touchmove", (e) => {
      if (pendingGridTouch) {
        const pt = findDragTouch(e.touches, pendingGridTouch.touchId);
        if (pt) {
          pendingGridTouch.lastX = pt.clientX;
          pendingGridTouch.lastY = pt.clientY;
          const dx = pt.clientX - pendingGridTouch.startX;
          const dy = pt.clientY - pendingGridTouch.startY;
          const absX = Math.abs(dx);
          const absY = Math.abs(dy);
          if (pendingGridTouch.horizontalMode) {
            if (pendingGridTouch.mode === "undecided") {
              const dist = Math.hypot(dx, dy);
              const scrolledX = gridWrapEl
                ? Math.abs(gridWrapEl.scrollLeft - (pendingGridTouch.startScrollLeft || 0))
                : 0;
              if (scrolledX >= 4 || !e.cancelable) {
                pendingGridTouch.mode = "scroll";
              } else if (dist >= 6) {
                const isUpwardDiagonal = dy <= -2.5 && absY >= absX * 0.35;
                const isSlotDirectedDiagonal = dy <= -2.5
                  && absY >= absX * 0.25
                  && isTouchDirectedTowardSlots(pendingGridTouch.startX, pendingGridTouch.startY, dx, dy);
                const isDownwardPull = dy >= 10 && absY > absX * 1.25;
                if (!pendingGridTouch.canScrollX || isUpwardDiagonal || isSlotDirectedDiagonal || isDownwardPull) {
                  e.preventDefault();
                  const p = pendingGridTouch;
                  clearPendingGridTouch();
                  startImmediateTouchDrag(p, pt.clientX, pt.clientY);
                  return;
                }
                if (absX >= 10 && (dy >= 0 ? absX > absY * 1.25 : absX > absY * 2.85)) {
                  pendingGridTouch.mode = "scroll";
                }
              }
            }
          } else if (Math.hypot(dx, dy) >= 14) {
            clearPendingGridTouch();
          }
        }
      }
      if (!dragState || !dragState.isTouch) return;
      const t = findDragTouch(e.touches, dragState.touchId);
      if (!t) return;
      if (e.cancelable) e.preventDefault();
      dragState.lastX = t.clientX;
      dragState.lastY = t.clientY;
      if (!dragState.active) {
        const dx = t.clientX - dragState.startX;
        const dy = t.clientY - dragState.startY;
        if (Math.hypot(dx, dy) >= 6) {
          activateDragVisual(dragState, t.clientX, t.clientY);
        }
      } else {
        positionDragGhost(t.clientX, t.clientY, true);
        updateDragHoverVisual(getHoveredSlot(t.clientX, t.clientY, true));
      }
    }, { passive: false });

    window.addEventListener("touchend", (e) => {
      if (pendingGridTouch) {
        const pt = findDragTouch(e.changedTouches, pendingGridTouch.touchId);
        if (pt || e.touches.length === 0) {
          const p = pendingGridTouch;
          clearPendingGridTouch();
          if (p.mode !== "scroll" && pt && Math.hypot(pt.clientX - p.startX, pt.clientY - p.startY) < 10) {
            onElementCardClick(p.id, true);
            suppressGridClickUntil = performance.now() + 450;
            return;
          }
        }
      }
      if (!dragState || !dragState.isTouch) return;
      const t = findDragTouch(e.changedTouches, dragState.touchId);
      if (!t && dragState.touchId !== null && dragState.touchId !== undefined) return;
      endDrag(t ? t.clientX : dragState.lastX, t ? t.clientY : dragState.lastY, false);
    }, { passive: false });

    window.addEventListener("touchcancel", (e) => {
      if (pendingGridTouch) {
        const pt = findDragTouch(e.changedTouches, pendingGridTouch.touchId);
        if (pt || e.touches.length === 0) clearPendingGridTouch();
      }
      if (!dragState || !dragState.isTouch) return;
      const t = findDragTouch(e.changedTouches, dragState.touchId);
      if (!t && dragState.touchId !== null && dragState.touchId !== undefined) return;
      endDrag(dragState.lastX, dragState.lastY, true);
    });

    function renderGrid() {
      const showAllDiscovered = state.showAllDiscovered;
      const showCraftHints = state.showCraftHints;
      const levelFilter = state.levelFilter;
      const inspectedId = state.inspectedId;
      const slotA = state.slotA;
      const slotB = state.slotB;
      const craftLongPressMs = state.craftLongPressMs;

      const prevScrollLeft = gridWrapEl ? gridWrapEl.scrollLeft : 0;
      const prevScrollTop = gridWrapEl ? gridWrapEl.scrollTop : 0;
      const filtered = state.elementsList.filter(el => {
        const qty = api.getQty(el.id);
        const isRecipeOnly = isElementRecipeOnly(el.id);
        if (showAllDiscovered ? (!discovered.has(el.id) && !isRecipeOnly) : (qty <= 0 && !isRecipeOnly)) return false;
        if (levelFilter === LEVEL_FILTER_MENU) {
          if (!hasElementAction(el)) return false;
        } else if (levelFilter > 0 && Number(el.level) !== levelFilter) {
          return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        elementsGridEl.replaceChildren();
        emptyMsgEl.style.display = "block";
        if (levelFilter === LEVEL_FILTER_MENU) {
          emptyMsgEl.textContent = showAllDiscovered
            ? "Aucun élément découvert ne possède de menu interactif pour le moment."
            : "Aucun élément avec un menu interactif en stock. Décochez « En stock » ou récoltez-en un !";
        } else {
          emptyMsgEl.textContent = showAllDiscovered
            ? "Aucun élément découvert dans ce filtre. Explorez la planète pour récolter des éléments !"
            : "Aucun élément en stock pour ce filtre. Promenez-vous sur la planète pour récolter des éléments, ou décochez « En stock ».";
        }
        return;
      }
      emptyMsgEl.style.display = "none";

      const frag = document.createDocumentFragment();
      for (const el of filtered) {
        const qty = api.getQty(el.id);
        const rem = getRemainingQty(el.id);
        const isRecipeOnly = isElementRecipeOnly(el.id) && qty <= 0;
        const isDeadEnd = showCraftHints && isDeadEndElement(el.id);
        const knownRecipeMatches = showCraftHints ? getKnownRecipeMatchesForCard(el.id) : [];
        const isKnownRecipe = knownRecipeMatches.length > 0;
        const failedPartners = showCraftHints && !isKnownRecipe ? getFailedPartnerNamesForCard(el.id) : [];
        const isFailedPair = failedPartners.length > 0;
        const card = document.createElement("button");
        card.type = "button";
        card.dataset.elId = el.id;
        card.className = "el-card"
          + (isRecipeOnly ? " recipe-only zero" : (rem <= 0 ? " zero" : ""))
          + (isDeadEnd ? " hint-dead-end" : "")
          + (isKnownRecipe ? " hint-known-recipe" : "")
          + (isFailedPair ? " hint-failed-pair" : "")
          + (inspectedId === el.id ? " selected" : "")
          + (rem > 0 && (slotA === el.id || slotB === el.id) ? " in-slot" : "");
        if (!isRecipeOnly && rem > 0 && el.color && !isDeadEnd && !isFailedPair && !isKnownRecipe) card.style.borderColor = el.color;
        let titleText = isRecipeOnly
          ? `${el.name} • Recette débloquée (Niv. ${el.level})\nCliquer : voir la recette • Assemblez-le pour le looter directement !`
          : (rem !== qty
            ? `${el.name} • Dispo : ×${rem} (stock : ×${qty})\nCliquer : description • Double-clic ou glisser : emplacement`
            : `${el.name} • ×${qty}\nCliquer : description • Double-clic ou glisser : emplacement`);
        if (isDeadEnd) titleText += "\n🏁 Cul-de-sac (aucun assemblage possible)";
        if (isKnownRecipe) titleText += `\n✅ Recette connue : ${knownRecipeMatches.map(r => r.name || r.id).join(", ")}`;
        if (isFailedPair) titleText += `\n🚫 Déjà testé sans résultat avec : ${failedPartners.join(", ")}`;
        card.title = titleText;
        card.setAttribute("aria-label", isRecipeOnly ? `${el.name}, recette débloquée niveau ${el.level}` : `${el.name}, niveau ${el.level}, disponible ${rem}`);
        let hintBadgesHtml = "";
        if (isDeadEnd) hintBadgesHtml += `<span class="el-hint-badge dead-end" aria-hidden="true">🏁</span>`;
        if (isKnownRecipe) hintBadgesHtml += `<span class="el-hint-badge known-recipe" aria-hidden="true">✅</span>`;
        else if (isFailedPair) hintBadgesHtml += `<span class="el-hint-badge failed-pair" aria-hidden="true">🚫</span>`;
        const watermarkHtml = isRecipeOnly
          ? `<span class="el-recipe-watermark" aria-hidden="true">📜</span>`
          : `<span class="el-qty-watermark">×${rem}</span>`;
        card.innerHTML = `${hintBadgesHtml}<span class="el-icon">${api.renderElementIconHtml(el, 48)}</span>${watermarkHtml}`;
        card.addEventListener("mousedown", (e) => {
          if (e.button !== 0) return;
          beginDragCandidate(el.id, "grid", card, e.clientX, e.clientY, false);
        });
        card.addEventListener("touchstart", (e) => {
          if (e.touches.length !== 1 || getRemainingQty(el.id) <= 0) return;
          const t = e.touches[0];
          const horizontalMode = isHorizontalGridMode();
          if (horizontalMode) {
            clearPendingGridTouch();
            const canScrollX = Boolean(gridWrapEl && (gridWrapEl.scrollWidth > gridWrapEl.clientWidth + 4));
            pendingGridTouch = {
              id: el.id,
              card,
              touchId: t.identifier,
              startX: t.clientX,
              startY: t.clientY,
              lastX: t.clientX,
              lastY: t.clientY,
              startScrollLeft: gridWrapEl ? gridWrapEl.scrollLeft : 0,
              canScrollX,
              horizontalMode: true,
              mode: "undecided",
              timer: null,
            };
            return;
          }
          const needsScroll = gridWrapEl && (gridWrapEl.scrollHeight > gridWrapEl.clientHeight + 4);
          if (!needsScroll || craftLongPressMs <= 0) {
            e.preventDefault();
            beginDragCandidate(el.id, "grid", card, t.clientX, t.clientY, true, t.identifier);
            return;
          }
          clearPendingGridTouch();
          card.style.setProperty("--hold-ms", `${craftLongPressMs}ms`);
          card.classList.add("hold-arming");
          pendingGridTouch = {
            id: el.id,
            card,
            touchId: t.identifier,
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            horizontalMode: false,
            mode: "undecided",
            timer: setTimeout(() => {
              const p = pendingGridTouch;
              pendingGridTouch = null;
              if (!p) return;
              if (gridWrapEl) gridWrapEl.style.overflowY = "hidden";
              startImmediateTouchDrag(p, p.lastX, p.lastY);
            }, craftLongPressMs)
          };
        }, { passive: false });
        card.addEventListener("click", () => onElementCardClick(el.id, false));
        frag.appendChild(card);
      }
      elementsGridEl.replaceChildren(frag);
      if (gridWrapEl) {
        gridWrapEl.scrollLeft = prevScrollLeft;
        gridWrapEl.scrollTop = prevScrollTop;
      }
    }

    function updateGridSelection(prevId, nextId) {
      if (!elementsGridEl) return;
      if (prevId) {
        const prevCard = elementsGridEl.querySelector(`.el-card[data-el-id="${CSS.escape(prevId)}"]`);
        if (prevCard) prevCard.classList.remove("selected");
      }
      if (nextId && nextId !== prevId) {
        const nextCard = elementsGridEl.querySelector(`.el-card[data-el-id="${CSS.escape(nextId)}"]`);
        if (nextCard) nextCard.classList.add("selected");
      }
    }

    function onElementCardClick(id, fromTouchEnd = false) {
      const now = performance.now();
      if (now < suppressClickUntil) return;
      if (!fromTouchEnd && now < suppressGridClickUntil) return;
      if (lastCardTapId === id && (now - lastCardTapAt) <= DOUBLE_TAP_WINDOW_MS) {
        lastCardTapId = "";
        lastCardTapAt = 0;
        placeElementInNextSlot(id);
        return;
      }
      lastCardTapId = id;
      lastCardTapAt = now;
      const prevId = state.inspectedId;
      if (prevId) saveDescSessionState(prevId);
      state.inspectedId = state.inspectedId === id ? "" : id;
      if (state.inspectedId && descSessionStateById.has(state.inspectedId)) {
        state.showDescDetails = Boolean(descSessionStateById.get(state.inspectedId).showDetails);
      } else {
        state.showDescDetails = Boolean(state.inspectedId && isElementRecipeOnly(state.inspectedId));
      }
      state.showUses = false;
      renderWorkbench();
      updateGridSelection(prevId, state.inspectedId);
      renderDescriptionPanel();
      applyDescSessionScroll(state.inspectedId);
      if (state.inspectedId && typeof api.syncHistoryGuard === "function") {
        api.syncHistoryGuard();
      }
    }

    function spawnCraftSparkles(cx, cy, accentColor, count = 8) {
      const glyphs = ["✨", "✦", "★", "✧"];
      for (let i = 0; i < count; i++) {
        const sp = document.createElement("div");
        sp.className = "craft-sparkle";
        sp.textContent = glyphs[i % glyphs.length];
        sp.style.color = (i % 2 === 0) ? accentColor : "#fff09e";
        sp.style.fontSize = (i % 2 === 0) ? "18px" : "13px";
        sp.style.left = `${cx}px`;
        sp.style.top = `${cy}px`;
        document.body.appendChild(sp);
        const angle = (Math.PI * 2 * i / count) + (Math.random() * 0.44 - 0.22);
        const dist = 42 + Math.random() * 38;
        const rot = Math.round(Math.random() * 140 - 70);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            sp.style.left = `${cx + Math.cos(angle) * dist}px`;
            sp.style.top = `${cy + Math.sin(angle) * dist}px`;
            sp.style.transform = `translate(-50%, -50%) scale(1.2) rotate(${rot}deg)`;
            sp.style.opacity = "0";
          });
        });
        setTimeout(() => sp.remove(), 700);
      }
    }

    function animateAndFocusNewElement(resId, isNew = false) {
      const el = elementsById.get(resId);
      const card = elementsGridEl.querySelector(`.el-card[data-el-id="${CSS.escape(resId)}"]`);
      if (!card) return;

      card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      card.focus({ preventScroll: true });

      const accentColor = isNew ? "#ffe066" : ((el && el.color) || "#73fad1");

      assembleBtnEl.classList.remove("craft-pulse");
      void assembleBtnEl.offsetWidth;
      assembleBtnEl.classList.add("craft-pulse");
      setTimeout(() => assembleBtnEl.classList.remove("craft-pulse"), 450);

      const triggerCardImpact = () => {
        const rect = card.getBoundingClientRect();
        spawnCraftSparkles(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, accentColor, isNew ? 10 : 6);
        card.classList.remove("just-created");
        void card.offsetWidth;
        card.classList.add("just-created");
        setTimeout(() => card.classList.remove("just-created"), 1100);
      };

      if (el) {
        const startRect = assembleBtnEl.getBoundingClientRect();
        const sx = startRect.left + startRect.width * 0.5;
        const sy = startRect.top + startRect.height * 0.5;
        spawnCraftSparkles(sx, sy, accentColor, isNew ? 10 : 7);

        const flyer = document.createElement("div");
        flyer.className = "fly-icon";
        flyer.innerHTML = api.renderElementIconHtml(el, 44);
        flyer.style.borderColor = accentColor;
        flyer.style.boxShadow = `0 0 24px ${accentColor}cc`;
        flyer.style.left = `${sx}px`;
        flyer.style.top = `${sy}px`;
        document.body.appendChild(flyer);

        const popDur = 300;
        const flightDur = 560;
        const fadeDur = 180;
        const t0 = performance.now();
        let impactTriggered = false;

        const step = (now) => {
          const dt = now - t0;
          const endRect = card.getBoundingClientRect();
          const ex = endRect.left + endRect.width * 0.5;
          const ey = endRect.top + endRect.height * 0.5;
          const cx = (sx + ex) * 0.5;
          const cy = Math.min(sy, ey) - 95;

          if (dt < popDur) {
            const p = dt / popDur;
            const sc = p < 0.6
              ? 0.25 + (1.42 - 0.25) * (1 - Math.pow(1 - p / 0.6, 3))
              : 1.42 - (1.42 - 1.18) * ((p - 0.6) / 0.4);
            const deg = Math.sin(p * Math.PI * 1.5) * -10;
            flyer.style.left = `${sx}px`;
            flyer.style.top = `${sy}px`;
            flyer.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${deg.toFixed(1)}deg)`;
            requestAnimationFrame(step);
          } else if (dt < popDur + flightDur) {
            const raw = (dt - popDur) / flightDur;
            const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
            const inv = 1 - t;
            const px = inv * inv * sx + 2 * inv * t * cx + t * t * ex;
            const py = inv * inv * sy + 2 * inv * t * cy + t * t * ey;
            const sc = 1.18 + Math.sin(t * Math.PI) * 0.38 - t * 0.26;
            const deg = Math.sin(t * Math.PI * 2) * 12;
            flyer.style.left = `${px}px`;
            flyer.style.top = `${py}px`;
            flyer.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${deg.toFixed(1)}deg)`;
            requestAnimationFrame(step);
          } else {
            if (!impactTriggered) {
              impactTriggered = true;
              triggerCardImpact();
            }
            const f = Math.min(1, (dt - popDur - flightDur) / fadeDur);
            const sc = 0.92 + f * 0.62;
            flyer.style.left = `${ex}px`;
            flyer.style.top = `${ey}px`;
            flyer.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)})`;
            flyer.style.opacity = `${(1 - f).toFixed(3)}`;
            if (f < 1) {
              requestAnimationFrame(step);
            } else {
              flyer.remove();
            }
          }
        };
        requestAnimationFrame(step);
      } else {
        triggerCardImpact();
      }
    }

    function getIntegratorLayout() {
      const apiInt = window.AssemblageBiomeIntegrator;
      if (!apiInt || typeof apiInt.buildLayout !== "function") return null;
      return apiInt.buildLayout(data.gameConfig?.biomeIntegrator || {}, state.biomes);
    }

    function clampIntegratedShipPos(wx, wy, layout) {
      if (!layout) return { x: wx, y: wy };
      const apiInt = window.AssemblageBiomeIntegrator;
      if (apiInt && typeof apiInt.wrapWorldPos === "function") {
        return apiInt.wrapWorldPos(wx, wy, layout, 140);
      }
      if (layout.config.sizeMode !== "limited") return { x: wx, y: wy };
      const maxR = Math.max(200, layout.config.mapRadius - 140);
      const d = Math.hypot(wx, wy);
      if (d > maxR && d > 0.001) {
        return { x: (wx / d) * maxR, y: (wy / d) * maxR };
      }
      return { x: wx, y: wy };
    }

    function cancelIntegratorMapRaf() {
      if (imapRenderRafId) {
        cancelAnimationFrame(imapRenderRafId);
        imapRenderRafId = 0;
      }
    }

    function scheduleIntegratorMapRender() {
      if (imapRenderRafId) return;
      imapRenderRafId = requestAnimationFrame(() => {
        imapRenderRafId = 0;
        if (state.uiOpen && state.shipViewMode === "integrator_map") {
          renderIntegratorMapView();
        }
      });
    }

    function syncIntegratorCanvasResolution() {
      if (!integratorMapCanvasEl) return false;
      const rect = integratorMapCanvasEl.getBoundingClientRect();
      if (!(rect.width >= 2 && rect.height >= 2)) return false;
      const cw = Math.round(rect.width);
      const ch = Math.round(rect.height);
      if (integratorMapCanvasEl.width !== cw || integratorMapCanvasEl.height !== ch) {
        integratorMapCanvasEl.width = cw;
        integratorMapCanvasEl.height = ch;
      }
      return true;
    }

    function fitIntegratorMapToView(layout) {
      if (!integratorMapCanvasEl || !layout) return;
      if (!syncIntegratorCanvasResolution()) return;
      const w = integratorMapCanvasEl.width;
      const h = integratorMapCanvasEl.height;
      const minDim = Math.min(w, h);
      const mode = layout.config.sizeMode;
      if (mode === "limited") {
        imapView.centerX = 0;
        imapView.centerY = 0;
        imapView.zoom = Math.max(0.005, Math.min(0.25, (minDim * 0.42) / Math.max(1200, layout.config.mapRadius)));
      } else if (mode === "toric") {
        imapView.centerX = 0;
        imapView.centerY = 0;
        imapView.zoom = Math.max(0.005, Math.min(0.25, (minDim * 0.40) / Math.max(1024, layout.halfW || layout.config.mapRadius)));
      } else if (mode === "spherical") {
        imapView.centerX = 0;
        imapView.centerY = 0;
        const zx = (w * 0.43) / Math.max(2048, layout.halfW || layout.config.mapRadius * 2);
        const zy = (h * 0.41) / Math.max(1024, layout.halfH || layout.config.mapRadius);
        imapView.zoom = Math.max(0.005, Math.min(0.25, Math.min(zx, zy)));
      } else {
        imapView.centerX = pendingShipMove ? pendingShipMove.x : Number(ship?.x || 0);
        imapView.centerY = pendingShipMove ? pendingShipMove.y : Number(ship?.y || 0);
        imapView.zoom = Math.max(0.005, Math.min(0.25, (minDim * 0.14) / Math.max(600, layout.config.cellSize)));
      }
      imapView.needsAutoFit = false;
    }

    function renderIntegratorMapView() {
      cancelIntegratorMapRaf();
      const apiInt = window.AssemblageBiomeIntegrator;
      if (!apiInt && typeof api.ensureBiomeGeneratorLoaded === "function") {
        api.ensureBiomeGeneratorLoaded(state.activeBiomeGeneratorId || "integrator/biome_integrator").then(() => {
          if (state.uiOpen && state.shipViewMode === "integrator_map") scheduleIntegratorMapRender();
        });
        return;
      }
      const layout = getIntegratorLayout();
      if (!integratorMapCanvasEl || !apiInt || !layout) return;
      if (!syncIntegratorCanvasResolution()) {
        if (state.uiOpen && state.shipViewMode === "integrator_map") {
          scheduleIntegratorMapRender();
        }
        return;
      }
      if (imapView.needsAutoFit) fitIntegratorMapToView(layout);
      const destX = pendingShipMove ? pendingShipMove.x : Number(ship?.x || 0);
      const destY = pendingShipMove ? pendingShipMove.y : Number(ship?.y || 0);
      apiInt.renderMinimapToCanvas(integratorMapCanvasEl, layout, {
        centerX: imapView.centerX,
        centerY: imapView.centerY,
        zoom: imapView.zoom,
        shipX: Number(ship?.x || 0),
        shipY: Number(ship?.y || 0),
        targetShipX: destX,
        targetShipY: destY,
        alienX: alien.x,
        alienY: alien.y,
        isDragging: imapView.dragMode !== "",
        isDraggingShip: imapView.dragMode === "ship",
      });
    }

    function switchShipView(mode, opts = {}) {
      if (mode === "integrator_pilot") {
        if (typeof api.startShipPilot === "function") {
          api.startShipPilot();
        }
        return;
      }
      if (opts && opts.fromOpen) {
        shipViewStack = [mode];
      } else if (!opts || !opts.fromBack) {
        if (mode === "hub") {
          shipViewStack = ["hub"];
        } else if (shipViewStack[shipViewStack.length - 1] !== mode) {
          shipViewStack.push(mode);
        }
      }
      state.shipViewMode = mode;
      const isCraft = mode === "craft";
      const isBiomes = mode === "biomes";
      const isSaves = mode === "saves";
      const isIntegratorMap = mode === "integrator_map";
      if (!isIntegratorMap) cancelIntegratorMapRaf();
      shipViewHubEl.classList.toggle("active", mode === "hub");
      shipViewCraftEl.classList.toggle("active", isCraft);
      shipViewBiomesEl.classList.toggle("active", isBiomes);
      shipViewSavesEl.classList.toggle("active", isSaves);
      if (shipViewIntegratorMapEl) shipViewIntegratorMapEl.classList.toggle("active", isIntegratorMap);
      shipBackBtnEl.style.display = mode === "hub" ? "none" : "";
      shipStatsEl.style.display = mode === "hub" ? "" : "none";
      exitBtnEl.textContent = "✕";
      exitBtnEl.classList.remove("icon-close");
      exitBtnEl.classList.add("icon-close-lg");
      exitBtnEl.setAttribute("aria-label", state.exitBtnText);
      if (isBiomes) {
        renderBiomesView();
        centerCurrentBiomeCard();
        requestAnimationFrame(centerCurrentBiomeCard);
      } else if (isSaves) {
        api.renderSavesView();
      } else if (isCraft) {
        renderToolbar();
        renderWorkbench();
        renderGrid();
        renderDescriptionPanel();
        syncHorizontalGridMetrics(true);
        requestAnimationFrame(() => syncHorizontalGridMetrics(true));
      } else if (isIntegratorMap) {
        imapView.needsAutoFit = true;
        renderIntegratorMapView();
      }
      if (!opts || !opts.fromBack) {
        if (typeof api.syncHistoryGuard === "function") api.syncHistoryGuard();
      }
    }

    function centerCurrentBiomeCard() {
      const scrollWrap = shipViewBiomesEl.querySelector(".biomes-scroll-wrap");
      if (!scrollWrap) return;
      const currentCard = biomesListEl.querySelector(".biome-card.current");
      if (!currentCard) {
        scrollWrap.scrollTop = 0;
        return;
      }
      const wrapRect = scrollWrap.getBoundingClientRect();
      const cardRect = currentCard.getBoundingClientRect();
      if (wrapRect.height > 0 && cardRect.height > 0) {
        const delta = (cardRect.top - wrapRect.top) - (wrapRect.height - cardRect.height) / 2;
        scrollWrap.scrollTop = Math.max(0, scrollWrap.scrollTop + delta);
      } else {
        scrollWrap.scrollTop = 0;
      }
    }

    function renderBiomesView() {
      const biomes = state.biomes;
      const activeBiomeId = state.activeBiomeId;
      biomesListEl.innerHTML = "";
      for (const b of biomes) {
        if (!b || !b.id) continue;
        if (api.isBiomeLocked(b)) continue;
        const isCurrent = b.id === activeBiomeId;
        const accent = b.accentColor || "#38e0d1";
        const card = document.createElement("div");
        card.className = isCurrent ? "biome-card current" : "biome-card clickable";
        card.style.setProperty("--biome-accent", accent);
        card.style.borderColor = isCurrent ? "#73fad1" : accent;
        card.setAttribute("role", "button");
        card.tabIndex = 0;
        if (isCurrent) {
          card.setAttribute("aria-current", "location");
          card.setAttribute("aria-label", `${b.name || b.id} — Biome actuel`);
        } else {
          card.setAttribute("aria-label", `Voyager vers ${b.name || b.id}`);
        }

        const menuElems = api.getBiomeMenuElementsForBiome(b.id);
        const n1BadgesHtml = menuElems.n1.map(el => {
          const isDisc = discovered.has(el.id);
          if (isDisc) {
            const col = el.color || "#66d9ff";
            return `<div class="biome-n1-badge" style="border-color:${col}" title="${el.name}">${api.renderElementIconHtml(el, 24)}</div>`;
          }
          return `<div class="biome-n1-badge unknown" title="Élément non découvert">?</div>`;
        }).join("");

        const otherBadgesHtml = menuElems.other.length > 0
          ? `<div class="biome-other-icons">${menuElems.other.map(el => {
              const isDisc = discovered.has(el.id);
              const lvl = Number(el.level) || 2;
              if (isDisc) {
                const col = el.color || "#ffd166";
                return `<div class="biome-other-badge" style="border-color:${col}" title="${el.name} (N${lvl})">${api.renderElementIconHtml(el, 20)}</div>`;
              }
              return `<div class="biome-other-badge unknown" title="Élément rare non découvert (N${lvl})">?</div>`;
            }).join("")}</div>`
          : "";

        const currentPillHtml = isCurrent
          ? `<div class="biome-status-pill current"><span class="biome-status-dot"></span>Biome actuel</div>`
          : "";

        const elemsWrapHtml = (menuElems.n1.length > 0 || menuElems.other.length > 0)
          ? `<div class="biome-elems-wrap">
            ${menuElems.n1.length > 0 ? `<div class="biome-n1-icons">${n1BadgesHtml}</div>` : ""}
            ${otherBadgesHtml}
          </div>`
          : "";

        card.innerHTML = `
          <div class="biome-card-icon">${api.renderBiomeIconHtml(b, 60, "", "🌍")}</div>
          <div class="biome-card-title">${b.name || b.id}</div>
          ${currentPillHtml}
          ${elemsWrapHtml}
        `;

        const activateBiomeCard = () => {
          if (isCurrent) {
            card.classList.remove("current-ping");
            void card.offsetWidth;
            card.classList.add("current-ping");
            api.showToast(`📍 Vous êtes déjà dans : ${api.formatBiomeInlineHtml(b, 20)}`, { html: true });
            return;
          }
          travelToBiome(b.id);
        };
        card.addEventListener("click", activateBiomeCard);
        card.addEventListener("keydown", (ev) => {
          if (ev.target !== card) return;
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            activateBiomeCard(ev);
          }
        });

        biomesListEl.appendChild(card);
      }
    }

    function openTroisChoixEditorFromBiomeMenu() {
      if (troisChoixEditorOverlay || typeof document === "undefined") return;
      closeShipUI();
      api.setGamePaused("3choix_editor", true);

      const overlay = document.createElement("div");
      overlay.id = "troischoix-biome-menu-editor-overlay";
      overlay.style.cssText = "position:fixed;inset:0;z-index:990;background:#0b0f1e;";

      const iframe = document.createElement("iframe");
      iframe.src = `${ASSET_BASE}extensions/minigd/3choix/3choix.html?mode=editor&_ts=${Date.now()}`;
      iframe.allow = "autoplay";
      iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";
      overlay.appendChild(iframe);
      document.body.appendChild(overlay);
      troisChoixEditorOverlay = overlay;

      let unregisterBack = null;
      const cleanup = () => {
        if (unregisterBack) {
          unregisterBack();
          unregisterBack = null;
        }
        window.removeEventListener("message", onMsg);
        window.removeEventListener("keydown", onKey, true);
        if (troisChoixEditorOverlay && troisChoixEditorOverlay.parentElement) {
          troisChoixEditorOverlay.parentElement.removeChild(troisChoixEditorOverlay);
        }
        troisChoixEditorOverlay = null;
        api.setGamePaused("3choix_editor", false);
      };

      const backNav = window.AssemblageRuntime && window.AssemblageRuntime.backNavigation;
      if (backNav && typeof backNav.registerHandler === "function") {
        unregisterBack = backNav.registerHandler("troischoix_editor", () => {
          cleanup();
          return true;
        }, 90);
      }

      const onMsg = (ev) => {
        if (!ev || (iframe.contentWindow && ev.source !== iframe.contentWindow)) return;
        const d = ev.data;
        if (!d || typeof d !== "object") return;
        if (d.type === "minigd_ready") {
          try {
            iframe.contentWindow.postMessage({ type: "minigd_config", params: {}, texts: {}, meta: { id: "3choix" } }, "*");
            iframe.contentWindow.postMessage({ type: "minigd_start" }, "*");
            iframe.contentWindow.postMessage({ type: "minigd_action", action: "open_editor" }, "*");
            iframe.contentWindow.focus();
          } catch (_e) {}
        } else if (d.type === "minigd_exit" || d.type === "spawn_minigame_result") {
          cleanup();
        }
      };

      const onKey = (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          cleanup();
        }
      };

      window.addEventListener("message", onMsg);
      window.addEventListener("keydown", onKey, true);
    }

    async function travelToBiome(biomeId) {
      if (isTravelingBiome) return;
      const biomes = state.biomes;
      const targetB = biomes.find(x => x && x.id === biomeId);
      if (!targetB || api.isBiomeLocked(targetB)) return;
      const fromBiomeId = String(state.activeBiomeId || "");
      const fromBiome = state.activeBiome || null;
      const targetGenId = api.normalizeBiomeGeneratorId(targetB.generator);
      isTravelingBiome = true;
      pendingShipMove = null;
      closeShipUI();
      let ranBeforeInterlude = false;
      let useFlightTransition = false;
      if (typeof api.setGamePaused === "function") api.setGamePaused("biome_travel", true);

      const performBiomeSwap = async (forFlight, onChunkProgress = null) => {
        const prevGen = api.getActiveBiomeGenerator();
        if (prevGen && typeof prevGen.onUnload === "function") {
          try { prevGen.onUnload(); } catch (_e) {}
        }
        if (state.activeBiomeId && ship) {
          state.shipPosByBiome = state.shipPosByBiome || {};
          state.shipPosByBiome[state.activeBiomeId] = { x: Number(ship.x || 0), y: Number(ship.y || 0) };
        }
        api.applyActiveBiomeParams(biomeId);
        if (ship) {
          const savedPos = (state.shipPosByBiome && state.shipPosByBiome[biomeId]) || null;
          ship.x = (savedPos && Number.isFinite(Number(savedPos.x))) ? Number(savedPos.x) : 0;
          ship.y = (savedPos && Number.isFinite(Number(savedPos.y))) ? Number(savedPos.y) : 0;
        }
        const nextGen = api.getActiveBiomeGenerator();
        if (nextGen && typeof nextGen.reset === "function") {
          try { nextGen.reset({ preserveState: true }); } catch (_e) {}
        }
        if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
        const hostActorsApi = world.hostActorsApi;
        if (typeof api.ensureActorsLoadedForList === "function" && hostActorsApi) {
          if (api.isIntegratedBiome && api.isIntegratedBiome(targetB)) {
            const integratedActors = [];
            for (const ib of state.biomes) {
              if (ib && ib.id && !api.isIntegratedBiome(ib) && ib.integrated === true) {
                integratedActors.push(...hostActorsApi.getForBiome(ib.id));
              }
            }
            await api.ensureActorsLoadedForList(integratedActors);
          } else {
            await api.ensureActorsLoadedForList(hostActorsApi.getForBiome(state.activeBiomeId));
          }
        }
        chunks.clear();
        state.lastCenterKey = "";
        state.pendingChunkRefresh = false;
        alien.x = (ship ? ship.x : 0) + 115;
        alien.y = (ship ? ship.y : 0) + 70;
        alien.vx = 0;
        alien.vy = 0;
        state.hasTarget = false;
        if (forFlight) {
          cam.x = ship ? ship.x : alien.x;
          cam.y = ship ? ship.y : alien.y;
          state.shipContactLocked = true;
          const tx = ship ? ship.x : alien.x;
          const ty = ship ? ship.y : alien.y;
          if (typeof onChunkProgress === "function" && typeof api.updateChunksProgressive === "function") {
            await api.updateChunksProgressive(tx, ty, onChunkProgress);
          } else {
            api.updateChunks(tx, ty);
          }
        } else {
          cam.x = alien.x;
          cam.y = alien.y;
          state.shipContactLocked = false;
          if (typeof onChunkProgress === "function" && typeof api.updateChunksProgressive === "function") {
            await api.updateChunksProgressive(alien.x, alien.y, onChunkProgress);
          } else {
            api.updateChunks(alien.x, alien.y);
          }
          if (typeof api.requestPausedRedraw === "function") api.requestPausedRedraw();
        }
        const curBiomeId = state.activeBiomeId;
        api.runHook("onBiomeChange", () => {}, curBiomeId);
        api.emitHostEvent("biome:changed", { biomeId: curBiomeId });
        api.saveCurrentSlot(true);
      };

      try {
        if (window.AssemblageInterludes && typeof window.AssemblageInterludes.runBeforeBiomeTravel === "function" && fromBiomeId && fromBiomeId !== biomeId) {
          try {
            const beforeResults = await window.AssemblageInterludes.runBeforeBiomeTravel({
              fromBiomeId,
              toBiomeId: biomeId,
              fromBiome,
              toBiome: targetB,
            });
            const skipReasons = new Set(["stopped_by_progression", "already_visited_biome", "already_played", "not_found", "busy"]);
            if (Array.isArray(beforeResults)) {
              ranBeforeInterlude = beforeResults.some((r) => r && !skipReasons.has(String(r.reason || "")));
            }
          } catch (interludeErr) {
            console.warn("[Interludes] runBeforeBiomeTravel error:", interludeErr);
          }
        }

        useFlightTransition = Boolean(
          !ranBeforeInterlude
          && fromBiomeId
          && fromBiomeId !== biomeId
          && typeof api.startShipFlightTransition === "function"
        );

        if (useFlightTransition) {
          if (typeof api.setGamePaused === "function") api.setGamePaused("biome_travel", false);
          const preloadGenPromise = api.ensureBiomeGeneratorLoaded(targetGenId, false, null).catch(() => null);
          const preloadVotesPromise = ((targetGenId === "biome_archipel" || targetGenId === "biome_plaine_jeux") && window.AssemblageMinigdVotes)
            ? window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 2200, force: true }).catch(() => null)
            : Promise.resolve(null);
          await api.startShipFlightTransition(null, null, {
            destinationLabel: String(targetB.name || targetB.id || "Biome"),
            destinationHtml: api.formatBiomeInlineHtml(targetB, 20),
            destinationAccent: String(targetB.accentColor || "").trim(),
            onTransitSwap: async () => {
              await preloadVotesPromise;
              const loadedGen = await preloadGenPromise;
              const transitLoadingUi = (loadedGen && loadedGen.showLoadingDuringTransit)
                ? api.getBiomeLoadingUi(targetGenId)
                : null;
              if (transitLoadingUi) {
                try {
                  await transitLoadingUi.show(targetB, "Génération du terrain…", { delayMs: 0, progress: 0 });
                  await transitLoadingUi.waitFrame();
                  await performBiomeSwap(true, (pct) => {
                    transitLoadingUi.update("Génération du terrain…", pct);
                  });
                } finally {
                  transitLoadingUi.hide({ minVisibleMs: 180 });
                }
              } else {
                await performBiomeSwap(true);
              }
              return {
                skipLandingDrop: Boolean(api.isActiveSpaceshipHidden && api.isActiveSpaceshipHidden()),
              };
            },
          });
          api.syncUnlockedExtensions(false);
        } else {
          let loadingUi = api.getBiomeLoadingUi(targetGenId);
          const existingGen = window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators[targetGenId];
          const alreadyLoaded = Boolean(existingGen);
          const immediateOverlay = Boolean((existingGen && existingGen.showLoadingDuringTransit) || targetGenId === "biome_archipel");
          if (loadingUi) {
            await loadingUi.show(
              targetB,
              alreadyLoaded ? "Préparation du terrain…" : "Chargement des modules du biome…",
              immediateOverlay ? { delayMs: 0, progress: 0 } : (alreadyLoaded ? { delayMs: 140 } : {})
            );
          } else if (api.fallbackBiomeLoadingUi) {
            await api.fallbackBiomeLoadingUi.show(
              targetB,
              alreadyLoaded ? "Préparation du terrain…" : "Chargement du biome…",
              immediateOverlay ? { delayMs: 0, progress: 0 } : { delayMs: 160 }
            );
          }
          const loadedGen = await api.ensureBiomeGeneratorLoaded(targetGenId, false, targetB);
          if ((targetGenId === "biome_archipel" || targetGenId === "biome_plaine_jeux") && window.AssemblageMinigdVotes) {
            await window.AssemblageMinigdVotes.refreshVotes({ timeoutMs: 2000, force: true }).catch(() => null);
          }
          loadingUi = api.getBiomeLoadingUi(targetGenId);
          const useProg = Boolean((loadedGen && loadedGen.showLoadingDuringTransit) || targetGenId === "biome_archipel");
          if (loadingUi) {
            if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide({ immediate: true });
            if (useProg) {
              await loadingUi.show(targetB, "Génération du terrain…", { delayMs: 0, progress: 0 });
            } else {
              loadingUi.update("Génération du terrain…");
            }
            await loadingUi.waitFrame();
          } else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
            api.fallbackBiomeLoadingUi.update("Génération du terrain…", useProg ? 0 : undefined);
            await api.fallbackBiomeLoadingUi.waitFrame();
          }
          const onProgress = useProg
            ? (pct) => {
                if (loadingUi) loadingUi.update("Génération du terrain…", pct);
                else if (api.fallbackBiomeLoadingUi && api.fallbackBiomeLoadingUi.isActive()) {
                  api.fallbackBiomeLoadingUi.update("Génération du terrain…", pct);
                }
              }
            : null;
          await performBiomeSwap(false, onProgress);
          api.syncUnlockedExtensions(false);
          api.showToast(`🚀 Atterrissage : ${api.formatBiomeInlineHtml(state.activeBiome, 20)} !`, { html: true });
        }
      } finally {
        isTravelingBiome = false;
        if (!useFlightTransition) {
          const loadingUi = api.getBiomeLoadingUi(targetGenId);
          if (loadingUi) loadingUi.hide();
          if (api.fallbackBiomeLoadingUi) api.fallbackBiomeLoadingUi.hide(loadingUi ? { immediate: true } : {});
        }
        if (window.AssemblageInterludes && typeof window.AssemblageInterludes.runAfterBiomeTravel === "function") {
          if (typeof api.setGamePaused === "function") api.setGamePaused("biome_travel", true);
          try {
            await window.AssemblageInterludes.runAfterBiomeTravel({
              fromBiomeId,
              toBiomeId: biomeId,
              fromBiome,
              toBiome: targetB,
            });
          } catch (interludeErr) {
            console.warn("[Interludes] runAfterBiomeTravel error:", interludeErr);
          }
        }
        if (typeof api.setGamePaused === "function") api.setGamePaused("biome_travel", false);
        api.emitHostEvent("biome:travel_complete", { biomeId: state.activeBiomeId, fromBiomeId });
      }
    }

    function parseHexColor(hex, fallback) {
      const s = String(hex || "").trim();
      const m6 = /^#([0-9a-f]{6})$/i.exec(s);
      if (m6) {
        const n = parseInt(m6[1], 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
      }
      const m3 = /^#([0-9a-f]{3})$/i.exec(s);
      if (m3) {
        const h = m3[1];
        return {
          r: parseInt(h[0] + h[0], 16),
          g: parseInt(h[1] + h[1], 16),
          b: parseInt(h[2] + h[2], 16),
        };
      }
      return fallback;
    }

    function mixRgb(c1, c2, t) {
      const k = Math.max(0, Math.min(1, t));
      return {
        r: Math.round(Math.max(0, Math.min(255, c1.r + (c2.r - c1.r) * k))),
        g: Math.round(Math.max(0, Math.min(255, c1.g + (c2.g - c1.g) * k))),
        b: Math.round(Math.max(0, Math.min(255, c1.b + (c2.b - c1.b) * k))),
      };
    }

    function rgbLuma(c) {
      return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
    }

    function clampDarkSurface(rgb, maxLuma) {
      const lum = rgbLuma(rgb);
      if (lum <= maxLuma || lum <= 0.001) return rgb;
      const target = { r: 10, g: 13, b: 22 };
      const targetLum = rgbLuma(target);
      if (lum <= targetLum) return rgb;
      const t = Math.max(0, Math.min(1, (lum - maxLuma) / (lum - targetLum)));
      return mixRgb(rgb, target, t);
    }

    function liftBrightAccent(rgb, minLuma) {
      const lum = rgbLuma(rgb);
      if (lum >= minLuma) return rgb;
      const target = { r: 255, g: 255, b: 255 };
      const t = Math.max(0, Math.min(1, (minLuma - lum) / Math.max(0.01, 1 - lum)));
      return mixRgb(rgb, target, t);
    }

    function rgbStr(c) {
      return `rgb(${c.r}, ${c.g}, ${c.b})`;
    }

    function rgbaStr(c, a) {
      return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
    }

    function applyShipBiomeTheme(displayBiome, fallbackBiome) {
      if (!overlayEl) return;
      const src = displayBiome || fallbackBiome || {};
      const fb = fallbackBiome || {};
      const rawAccent = parseHexColor(
        src.accentColor || fb.accentColor,
        { r: 56, g: 224, b: 209 }
      );
      const rawA = parseHexColor(
        src.groundColorA || fb.groundColorA,
        { r: 27, g: 36, b: 59 }
      );
      const rawB = parseHexColor(
        src.groundColorB || fb.groundColorB,
        { r: 45, g: 49, b: 74 }
      );
      const rawC = parseHexColor(
        src.groundColorC || fb.groundColorC,
        { r: 20, g: 32, b: 56 }
      );

      const accent = liftBrightAccent(rawAccent, 0.45);
      const accentText = mixRgb(accent, { r: 255, g: 255, b: 255 }, 0.34);
      const bg1 = clampDarkSurface(mixRgb(rawA, { r: 11, g: 15, b: 24 }, 0.42), 0.14);
      const bg2 = clampDarkSurface(mixRgb(rawC, { r: 9, g: 12, b: 20 }, 0.50), 0.11);
      const surface = clampDarkSurface(mixRgb(mixRgb(rawA, rawC, 0.45), accent, 0.10), 0.17);
      const surfaceDeep = clampDarkSurface(mixRgb(rawC, { r: 7, g: 10, b: 17 }, 0.62), 0.09);
      const btnBg = clampDarkSurface(mixRgb(surface, accent, 0.18), 0.21);
      const btnBgHover = clampDarkSurface(mixRgb(surface, accent, 0.30), 0.27);
      const exitBg = clampDarkSurface(mixRgb(accent, { r: 12, g: 18, b: 30 }, 0.48), 0.32);
      const exitBgHover = clampDarkSurface(mixRgb(accent, { r: 18, g: 26, b: 42 }, 0.34), 0.40);
      const hub1Bg = clampDarkSurface(mixRgb(rawA, accent, 0.24), 0.20);
      const hub2Base = mixRgb(rawB, { r: 20, g: 18, b: 30 }, 0.36);
      const hub2Bg = clampDarkSurface(mixRgb(hub2Base, accent, 0.14), 0.20);
      const hub2Border = liftBrightAccent(mixRgb(rawB, accent, 0.55), 0.48);
      const hub3Bg = clampDarkSurface(mixRgb(rawC, accent, 0.18), 0.19);

      const s = overlayEl.style;
      s.setProperty("--ship-accent", rgbStr(accent));
      s.setProperty("--ship-accent-text", rgbStr(accentText));
      s.setProperty("--ship-accent-soft", rgbaStr(accent, 0.17));
      s.setProperty("--ship-accent-mid", rgbaStr(accent, 0.46));
      s.setProperty("--ship-accent-border", rgbaStr(accent, 0.82));
      s.setProperty("--ship-overlay-tint", rgbaStr(bg2, 0.78));
      s.setProperty("--ship-bg-1", rgbaStr(bg1, 0.97));
      s.setProperty("--ship-bg-2", rgbaStr(bg2, 0.98));
      s.setProperty("--ship-surface", rgbaStr(surface, 0.94));
      s.setProperty("--ship-surface-deep", rgbaStr(surfaceDeep, 0.86));
      s.setProperty("--ship-btn-bg", rgbaStr(btnBg, 0.92));
      s.setProperty("--ship-btn-bg-hover", rgbaStr(btnBgHover, 0.96));
      s.setProperty("--ship-exit-bg", rgbStr(exitBg));
      s.setProperty("--ship-exit-bg-hover", rgbStr(exitBgHover));
      s.setProperty("--ship-hub-1-bg", rgbaStr(hub1Bg, 0.96));
      s.setProperty("--ship-hub-2-bg", rgbaStr(hub2Bg, 0.96));
      s.setProperty("--ship-hub-2-border", rgbStr(hub2Border));
      s.setProperty("--ship-hub-3-bg", rgbaStr(hub3Bg, 0.96));
    }

    function renderHubButtonIcons() {
      if (typeof api.renderShipMenuIconHtml !== "function") return;
      const targets = [
        [hubCraftBtnEl, "craft", "⚗️"],
        [hubBiomesBtnEl, "biomes", "🌍"],
        [hubSavesBtnEl, "saves", "💾"],
        [hubIntegratorMapBtnEl, "integrator_map", "🗺️"],
        [hubIntegratorPilotBtnEl, "integrator_pilot", "🚀"],
      ];
      for (const [btnEl, frameId, fallback] of targets) {
        if (!btnEl) continue;
        const iconEl = btnEl.querySelector(".hub-btn-icon");
        if (!iconEl) continue;
        iconEl.innerHTML = api.renderShipMenuIconHtml(frameId, 64, "hub-menu-sprite", fallback);
      }
    }

    function renderShipUI() {
      renderHubButtonIcons();
      const activeBiome = state.activeBiome;
      const isInt = Boolean(api.isIntegratedBiome && api.isIntegratedBiome(activeBiome));
      if (hubIntegratorMapBtnEl) {
        hubIntegratorMapBtnEl.style.display = isInt ? "" : "none";
      }
      if (hubIntegratorPilotBtnEl) {
        hubIntegratorPilotBtnEl.style.display = isInt ? "" : "none";
      }
      if (shipStatsEl) {
        shipStatsEl.textContent = "";
        shipStatsEl.hidden = true;
      }
      const hubProgressStatsEl = document.getElementById("hub-progress-stats");
      if (hubProgressStatsEl) {
        const countableBiomes = (Array.isArray(state.biomes) ? state.biomes : []).filter(
          (b) => b && b.id && !(api.isIntegratedBiome && api.isIntegratedBiome(b))
        );
        const biomesUnlockedCount = countableBiomes.filter((b) => !api.isBiomeLocked(b)).length;
        const biomesTotalCount = countableBiomes.length;
        hubProgressStatsEl.innerHTML = `
          <span class="hub-progress-pill">✨ Éléments découverts : <strong>${discovered.size}</strong> / ${state.elementsList.length}</span>
          <span class="hub-progress-pill">🌍 Biomes découverts : <strong>${biomesUnlockedCount}</strong> / ${biomesTotalCount}</span>
        `;
      }
      let displayBiome = activeBiome;
      if (isInt) {
        const layout = getIntegratorLayout();
        const apiInt = window.AssemblageBiomeIntegrator;
        const sx = Number(ship?.x || alien?.x || 0);
        const sy = Number(ship?.y || alien?.y || 0);
        const info = (apiInt && layout && typeof apiInt.sampleAt === "function")
          ? apiInt.sampleAt(sx, sy, layout)
          : null;
        if (info && info.primary && info.primary.biome) {
          displayBiome = info.primary.biome;
        }
      }
      applyShipBiomeTheme(displayBiome, activeBiome);
      const hubAccent = (displayBiome && displayBiome.accentColor) || (activeBiome && activeBiome.accentColor) || "#6bf0ff";
      hubBiomeBadgeEl.style.setProperty("--hub-biome-accent", hubAccent);
      const hubIconHtml = api.renderBiomeIconHtml(displayBiome, 148, "hub-biome-sprite", "🌍");
      const hubBiomeName = api.escapeHtmlText((displayBiome && (displayBiome.name || displayBiome.id)) || "Biome");
      const hubBiomeDesc = (displayBiome && displayBiome.description) ? api.escapeHtmlText(displayBiome.description) : "";
      hubBiomeBadgeEl.innerHTML = `
        <div class="hub-biome-visual">${hubIconHtml}</div>
        <div class="hub-biome-info">
          <div class="hub-biome-name">${hubBiomeName}</div>
          ${hubBiomeDesc ? `<div class="hub-biome-desc">${hubBiomeDesc}</div>` : ""}
        </div>
      `;
      validateSlots();
      renderToolbar();
      renderWorkbench();
      renderGrid();
      renderDescriptionPanel();
      if (state.shipViewMode === "biomes") renderBiomesView();
      if (state.shipViewMode === "integrator_map") renderIntegratorMapView();
    }

    function openShipUI(initialView = "hub") {
      if (api.isInteractionsLocked && api.isInteractionsLocked()) return;
      if (initialView === "integrator_pilot" && api.isIntegratedBiome && api.isIntegratedBiome(state.activeBiome) && typeof api.startShipPilot === "function") {
        api.startShipPilot();
        return;
      }
      if (Math.hypot(alien.x - Number(ship?.x || 0), alien.y - Number(ship?.y || 0)) <= SHIP_CONTACT_ENTER_DIST) {
        state.shipContactLocked = true;
      }
      if (api.hasUnsavedProgress()) api.saveCurrentSlot(true);
      pendingShipMove = null;
      state.uiOpen = true;
      api.cancelActivePointer();
      alien.vx = 0;
      alien.vy = 0;
      benchFeedbackEl.textContent = "";
      state.inspectedId = "";
      state.showUses = false;
      const canIntMap = Boolean(api.isIntegratedBiome && api.isIntegratedBiome(state.activeBiome));
      const mode = (initialView === "craft" || initialView === "biomes" || initialView === "saves" || ((initialView === "integrator_map" || initialView === "integrator_pilot") && canIntMap))
        ? initialView
        : "hub";
      shipViewStack = [mode];
      switchShipView(mode, { fromOpen: true });
      renderShipUI();
      overlayEl.classList.add("open");
      if (state.pendingChunkRefresh) {
        state.pendingChunkRefresh = false;
        chunks.clear();
        state.lastCenterKey = "";
        api.updateChunks(alien.x, alien.y);
      }
      api.emitHostEvent("ship:entered", { biomeId: state.activeBiomeId });
      api.hotRefreshRemoteData(false, { fromShip: true });
      if (typeof api.syncHistoryGuard === "function") api.syncHistoryGuard();
    }

    function closeShipUI() {
      cancelIntegratorMapRaf();
      if (dragState) endDrag(dragState.lastX, dragState.lastY, true);
      let flightToLaunch = null;
      if (pendingShipMove && api.isIntegratedBiome && api.isIntegratedBiome(state.activeBiome) && typeof api.setShipPosition === "function") {
        const moveTarget = pendingShipMove;
        pendingShipMove = null;
        const layout = getIntegratorLayout();
        const apiInt = window.AssemblageBiomeIntegrator;
        const info = (apiInt && layout) ? apiInt.sampleAt(moveTarget.x, moveTarget.y, layout) : null;
        const destBiome = info && info.primary && info.primary.biome ? info.primary.biome : null;
        const destLabel = destBiome ? String(destBiome.name || destBiome.id || "Planète") : "Planète";
        const bHtml = destBiome ? api.formatBiomeInlineHtml(destBiome, 20) : "Planète";
        if (typeof api.startShipFlightTransition === "function") {
          flightToLaunch = { x: moveTarget.x, y: moveTarget.y, destinationLabel: destLabel, destinationHtml: bHtml };
        } else {
          api.setShipPosition(moveTarget.x, moveTarget.y, { moveAlien: true, clearChunks: true });
          api.saveCurrentSlot(true);
          api.showToast(`🛸 Vaisseau déplacé : ${bHtml} !`, { html: true });
        }
      } else if (api.hasUnsavedProgress()) {
        api.saveCurrentSlot(true);
      }
      pendingShipMove = null;
      shipViewStack = [];
      state.uiOpen = false;
      if (typeof api.closeSettingsConfirmBubble === "function") api.closeSettingsConfirmBubble();
      overlayEl.classList.remove("open");
      api.emitHostEvent("ship:exited", { biomeId: state.activeBiomeId });
      if (flightToLaunch) {
        api.startShipFlightTransition(flightToLaunch.x, flightToLaunch.y, {
          destinationLabel: flightToLaunch.destinationLabel,
          destinationHtml: flightToLaunch.destinationHtml,
        });
      }
    }

    // Listeners DOM du vaisseau et de l'atelier d'assemblage
    const playUiSfx = (kind) => {
      const ha = (world && world.hostAudio) || (window.AssemblageRuntime && window.AssemblageRuntime.hostAudio) || null;
      if (ha && typeof ha.playSfx === "function") ha.playSfx(kind);
    };
    shipBackBtnEl.addEventListener("click", () => { playUiSfx("ui_click"); switchShipView("hub"); });
    hubCraftBtnEl.addEventListener("click", () => { playUiSfx("ui_click"); switchShipView("craft"); });
    hubBiomesBtnEl.addEventListener("click", () => { playUiSfx("ui_click"); switchShipView("biomes"); });
    hubSavesBtnEl.addEventListener("click", () => { playUiSfx("ui_click"); switchShipView("saves"); });
    if (hubIntegratorMapBtnEl) {
      hubIntegratorMapBtnEl.addEventListener("click", () => { playUiSfx("ui_click"); switchShipView("integrator_map"); });
    }
    if (hubIntegratorPilotBtnEl) {
      hubIntegratorPilotBtnEl.addEventListener("click", () => {
        if (typeof api.startShipPilot === "function") {
          api.startShipPilot();
        }
      });
    }
    if (integratorMapCanvasEl) {
      let imapPinchState = null;
      const getMapPos = (clientX, clientY) => {
        const rect = integratorMapCanvasEl.getBoundingClientRect();
        const scaleX = integratorMapCanvasEl.width / Math.max(1, rect.width);
        const scaleY = integratorMapCanvasEl.height / Math.max(1, rect.height);
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY,
        };
      };
      const screenToMapWorld = (sx, sy) => {
        const w = integratorMapCanvasEl.width || 640;
        const h = integratorMapCanvasEl.height || 380;
        return {
          x: imapView.centerX + (sx - w * 0.5) / imapView.zoom,
          y: imapView.centerY + (sy - h * 0.5) / imapView.zoom,
        };
      };
      const isHitOnShipMarker = (sx, sy) => {
        const w = integratorMapCanvasEl.width || 640;
        const h = integratorMapCanvasEl.height || 380;
        const curX = pendingShipMove ? pendingShipMove.x : Number(ship?.x || 0);
        const curY = pendingShipMove ? pendingShipMove.y : Number(ship?.y || 0);
        const markerSX = w * 0.5 + (curX - imapView.centerX) * imapView.zoom;
        const markerSY = h * 0.5 + (curY - imapView.centerY) * imapView.zoom;
        return Math.hypot(sx - markerSX, sy - markerSY) <= 34;
      };
      const startMapDrag = (clientX, clientY, touchId = null) => {
        const pos = getMapPos(clientX, clientY);
        imapView.lastScreenX = pos.x;
        imapView.lastScreenY = pos.y;
        imapView.dragTouchId = touchId;
        imapView.dragMode = isHitOnShipMarker(pos.x, pos.y) ? "ship" : "pan";
        integratorMapCanvasEl.classList.add("dragging");
        if (imapView.dragMode === "ship") {
          scheduleIntegratorMapRender();
        }
      };
      const moveMapDrag = (clientX, clientY) => {
        if (!imapView.dragMode) return;
        const pos = getMapPos(clientX, clientY);
        const dx = pos.x - imapView.lastScreenX;
        const dy = pos.y - imapView.lastScreenY;
        if (dx === 0 && dy === 0) return;
        imapView.lastScreenX = pos.x;
        imapView.lastScreenY = pos.y;
        if (imapView.dragMode === "ship") {
          const layout = getIntegratorLayout();
          const wPos = screenToMapWorld(pos.x, pos.y);
          const clamped = clampIntegratedShipPos(wPos.x, wPos.y, layout);
          pendingShipMove = { x: clamped.x, y: clamped.y };
        } else {
          imapView.centerX -= dx / imapView.zoom;
          imapView.centerY -= dy / imapView.zoom;
        }
        scheduleIntegratorMapRender();
      };
      const endMapDrag = () => {
        imapPinchState = null;
        if (!imapView.dragMode) return;
        const wasShip = imapView.dragMode === "ship";
        imapView.dragMode = "";
        imapView.dragTouchId = null;
        integratorMapCanvasEl.classList.remove("dragging");
        if (wasShip) {
          scheduleIntegratorMapRender();
        }
      };
      const startMapPinch = (t0, t1) => {
        if (imapView.dragMode) {
          imapView.dragMode = "";
          imapView.dragTouchId = null;
          integratorMapCanvasEl.classList.remove("dragging");
        }
        const p0 = getMapPos(t0.clientX, t0.clientY);
        const p1 = getMapPos(t1.clientX, t1.clientY);
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        const dist = Math.max(12, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        const anchor = screenToMapWorld(midX, midY);
        imapPinchState = {
          startDist: dist,
          startZoom: imapView.zoom,
          anchorWorldX: anchor.x,
          anchorWorldY: anchor.y,
        };
      };
      const moveMapPinch = (t0, t1) => {
        if (!imapPinchState) return;
        const p0 = getMapPos(t0.clientX, t0.clientY);
        const p1 = getMapPos(t1.clientX, t1.clientY);
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        const dist = Math.max(12, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        const w = integratorMapCanvasEl.width || 640;
        const h = integratorMapCanvasEl.height || 380;
        imapView.zoom = Math.max(0.005, Math.min(0.32, imapPinchState.startZoom * (dist / imapPinchState.startDist)));
        imapView.centerX = imapPinchState.anchorWorldX - (midX - w * 0.5) / imapView.zoom;
        imapView.centerY = imapPinchState.anchorWorldY - (midY - h * 0.5) / imapView.zoom;
        scheduleIntegratorMapRender();
      };

      integratorMapCanvasEl.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        startMapDrag(e.clientX, e.clientY, null);
      });
      window.addEventListener("mousemove", (e) => {
        if (imapView.dragMode && imapView.dragTouchId === null) {
          moveMapDrag(e.clientX, e.clientY);
        }
      });
      window.addEventListener("mouseup", () => {
        if (imapView.dragMode && imapView.dragTouchId === null) endMapDrag();
      });
      integratorMapCanvasEl.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.ctrlKey
          ? Math.exp(-e.deltaY * 0.01)
          : (e.deltaY < 0 ? 1.18 : 1 / 1.18);
        const pos = getMapPos(e.clientX, e.clientY);
        const before = screenToMapWorld(pos.x, pos.y);
        imapView.zoom = Math.max(0.005, Math.min(0.32, imapView.zoom * factor));
        const after = screenToMapWorld(pos.x, pos.y);
        imapView.centerX += before.x - after.x;
        imapView.centerY += before.y - after.y;
        scheduleIntegratorMapRender();
      }, { passive: false });
      integratorMapCanvasEl.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) {
          e.preventDefault();
          startMapPinch(e.touches[0], e.touches[1]);
          return;
        }
        if (e.touches.length !== 1) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        imapPinchState = null;
        const t = e.touches[0];
        startMapDrag(t.clientX, t.clientY, t.identifier);
      }, { passive: false });
      window.addEventListener("touchmove", (e) => {
        if (imapPinchState) {
          if (e.touches.length >= 2) {
            e.preventDefault();
            moveMapPinch(e.touches[0], e.touches[1]);
          }
          return;
        }
        if (!imapView.dragMode || imapView.dragTouchId === null) return;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === imapView.dragTouchId) {
            e.preventDefault();
            moveMapDrag(e.touches[i].clientX, e.touches[i].clientY);
            break;
          }
        }
      }, { passive: false });
      window.addEventListener("touchend", (e) => {
        if (imapPinchState) {
          if (!e.touches || e.touches.length < 2) {
            imapPinchState = null;
            if (e.touches && e.touches.length === 1) {
              const t = e.touches[0];
              const pos = getMapPos(t.clientX, t.clientY);
              imapView.lastScreenX = pos.x;
              imapView.lastScreenY = pos.y;
              imapView.dragTouchId = t.identifier;
              imapView.dragMode = "pan";
            }
          }
          return;
        }
        if (!imapView.dragMode || imapView.dragTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === imapView.dragTouchId) {
            endMapDrag();
            break;
          }
        }
      });
      window.addEventListener("touchcancel", endMapDrag);
      window.addEventListener("resize", () => {
        if (state.uiOpen && state.shipViewMode === "integrator_map") {
          scheduleIntegratorMapRender();
        }
      });
    }
    saveNowBtnEl.addEventListener("click", () => {
      playUiSfx("save_ok");
      api.saveCurrentSlot(false, state.currentSlotId);
    });
    saveExportBtnEl.addEventListener("click", () => api.exportSaveToFile());
    saveImportBtnEl.addEventListener("click", () => saveImportInputEl.click());
    if (saveTextBtnEl) {
      saveTextBtnEl.addEventListener("click", () => api.openTextTransferModal("export"));
    }
    saveImportInputEl.addEventListener("change", () => {
      const file = saveImportInputEl.files && saveImportInputEl.files[0];
      saveImportInputEl.value = "";
      if (file) api.importSaveFromFile(file);
    });
    exitBtnEl.addEventListener("click", closeShipUI);

    slotAEl.addEventListener("mousedown", (e) => {
      const slotA = state.slotA;
      if (e.button !== 0 || !slotA) return;
      beginDragCandidate(slotA, "slot_a", slotAEl, e.clientX, e.clientY, false);
    });
    slotAEl.addEventListener("touchstart", (e) => {
      const slotA = state.slotA;
      if (!slotA || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      beginDragCandidate(slotA, "slot_a", slotAEl, t.clientX, t.clientY, true, t.identifier);
    }, { passive: false });
    slotAEl.addEventListener("click", () => {
      const now = performance.now();
      if (now < suppressClickUntil || now < suppressSlotClickUntil) return;
      if (state.slotA) {
        state.slotA = "";
        playUiSfx("slot_clear");
        renderWorkbench();
        renderGrid();
      } else if (state.inspectedId) {
        placeElementInSlot("a", state.inspectedId);
      }
    });

    slotBEl.addEventListener("mousedown", (e) => {
      const slotB = state.slotB;
      if (e.button !== 0 || !slotB) return;
      beginDragCandidate(slotB, "slot_b", slotBEl, e.clientX, e.clientY, false);
    });
    slotBEl.addEventListener("touchstart", (e) => {
      const slotB = state.slotB;
      if (!slotB || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      beginDragCandidate(slotB, "slot_b", slotBEl, t.clientX, t.clientY, true, t.identifier);
    }, { passive: false });
    slotBEl.addEventListener("click", () => {
      const now = performance.now();
      if (now < suppressClickUntil || now < suppressSlotClickUntil) return;
      if (state.slotB) {
        state.slotB = "";
        playUiSfx("slot_clear");
        renderWorkbench();
        renderGrid();
      } else if (state.inspectedId) {
        placeElementInSlot("b", state.inspectedId);
      }
    });

    filterDiscoveredBtnEl.addEventListener("click", () => {
      state.showAllDiscovered = !state.showAllDiscovered;
      renderToolbar();
      renderGrid();
    });
    if (craftHintsBtnEl) {
      craftHintsBtnEl.addEventListener("click", () => {
        state.showCraftHints = !state.showCraftHints;
        renderWorkbench();
        renderToolbar();
        renderGrid();
      });
    }
    function closeShipDescPanel() {
      if (!state.inspectedId) return false;
      const prevId = state.inspectedId;
      state.inspectedId = "";
      state.showDescDetails = false;
      state.showUses = false;
      renderWorkbench();
      renderDescriptionPanel();
      updateGridSelection(prevId, "");
      return true;
    }

    function getShipViewDepth() {
      if (!state.uiOpen) return 0;
      return Math.max(1, shipViewStack.length);
    }

    function stepBackShipUI() {
      if (!state.uiOpen) return false;
      if (shipViewStack.length > 1) {
        shipViewStack.pop();
        const prev = shipViewStack[shipViewStack.length - 1] || "hub";
        switchShipView(prev, { fromBack: true });
        return true;
      }
      closeShipUI();
      return true;
    }

    if (descCloseBtnEl) {
      descCloseBtnEl.addEventListener("click", closeShipDescPanel);
    }
    if (descDetailsBtnEl) {
      descDetailsBtnEl.addEventListener("click", () => {
        state.showDescDetails = !state.showDescDetails;
        if (state.inspectedId) saveDescSessionState(state.inspectedId);
        renderDescriptionPanel();
        if (state.showDescDetails) {
          requestAnimationFrame(() => {
            if (!state.showDescDetails) return;
            const scrollToBottom = (el) => {
              if (!el) return;
              const maxTop = el.scrollHeight - el.clientHeight;
              if (maxTop <= 0) return;
              if (typeof el.scrollTo === "function") {
                el.scrollTo({ top: maxTop, behavior: "smooth" });
              } else {
                el.scrollTop = maxTop;
              }
            };
            scrollToBottom(descPanelEl);
            scrollToBottom(descColRightEl);
          });
        }
      });
    }
    descUsesBtnEl.addEventListener("click", () => {
      state.showUses = !state.showUses;
      renderDescriptionPanel();
    });
    assembleBtnEl.addEventListener("click", () => {
      const slotA = state.slotA;
      const slotB = state.slotB;
      if (!api.canAffordPair(slotA, slotB)) return;
      const resId = api.findRecipeResult(slotA, slotB);
      if (!resId || !elementsById.has(resId)) {
        failedRecipes.add(pairKey(slotA, slotB));
        api.saveCurrentSlot(true);
        renderGrid();
        benchFeedbackEl.textContent = "Aucun assemblage connu pour cette combinaison.";
        benchFeedbackEl.style.color = "#ff8f85";
        api.emitHostEvent("element:craft_failed", { slotA, slotB });
        return;
      }
      failedRecipes.delete(pairKey(slotA, slotB));
      api.consumeItem(slotA, 1);
      api.consumeItem(slotB, 1);
      const wasCrafted = Boolean(crafted && crafted.has(resId));
      const hadRecipeOnly = Boolean(unlockedRecipes && unlockedRecipes.has(resId));
      const isNew = api.addItem(resId, 1);
      if (crafted) crafted.add(resId);
      if (unlockedRecipes) unlockedRecipes.delete(resId);
      const el = elementsById.get(resId);
      if (state.inspectedId) saveDescSessionState(state.inspectedId);
      state.inspectedId = resId;
      state.showDescDetails = descSessionStateById.has(resId)
        ? Boolean(descSessionStateById.get(resId).showDetails)
        : false;
      state.showUses = false;
      benchFeedbackEl.innerHTML = (!wasCrafted && hadRecipeOnly)
        ? `✨ PREMIER ASSEMBLAGE : ${api.formatElementInlineHtml(el, 18)} — désormais lootable directement !`
        : (isNew
          ? `✨ NOUVELLE DÉCOUVERTE : ${api.formatElementInlineHtml(el, 18)} !`
          : `✅ Assemblé : ${api.formatElementInlineHtml(el, 18)}`);
      benchFeedbackEl.style.color = (isNew || (!wasCrafted && hadRecipeOnly)) ? "#ffe066" : "#73fad1";
      if (world.rewardManager && typeof world.rewardManager.onElementCrafted === "function") {
        world.rewardManager.onElementCrafted(resId, { wasAlreadyCrafted: wasCrafted });
      }
      api.saveCurrentSlot(true);
      api.runHook("onCraft", () => {}, resId, slotA, slotB, isNew);
      api.emitHostEvent("element:crafted", { id: resId, slotA, slotB, isNew });
      api.syncUnlockedExtensions(false);
      const levelFilter = state.levelFilter;
      if (levelFilter === LEVEL_FILTER_MENU ? !hasElementAction(el) : (levelFilter > 0 && Number(el.level) !== levelFilter)) {
        state.levelFilter = 0;
      }
      renderShipUI();
      applyDescSessionScroll(resId);
      requestAnimationFrame(() => animateAndFocusNewElement(resId, isNew));
    });

    return {
      validateSlots,
      renderSlotButton,
      renderWorkbench,
      renderToolbar,
      getElementActionsFor,
      hasElementAction,
      getUsesOf,
      isDeadEndElement,
      isFailedRecipePair,
      getFailedPartnerNamesForCard,
      renderDescriptionPanel,
      getHoveredSlot,
      updateDragHoverVisual,
      positionDragGhost,
      activateDragVisual,
      dropElementOnSlot,
      flashSlotPlaced,
      placeElementInSlot,
      placeElementInNextSlot,
      clearPendingGridTouch,
      endDrag,
      getRemainingQty,
      beginDragCandidate,
      findDragTouch,
      renderGrid,
      onElementCardClick,
      spawnCraftSparkles,
      animateAndFocusNewElement,
      switchShipView,
      renderBiomesView,
      openTroisChoixEditorFromBiomeMenu,
      travelToBiome,
      renderShipUI,
      openShipUI,
      closeShipUI,
      closeShipDescPanel,
      getShipViewDepth,
      stepBackShipUI,
    };
  };
})();
