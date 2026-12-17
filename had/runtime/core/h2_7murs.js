// Couche overlay 7murs (au-dessus de uPack et SkySphere) + accordéons par sous-dossier GAB_7murs.
(function () {
  function createTransparentCanvas() {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 2, 2);
    }
    return c;
  }

  window.initH2SevenMurs = function initH2SevenMurs(deps) {
    const renderer = deps && deps.renderer;
    const settings = deps && deps.settings;
    const defaultPackId = (deps && deps.defaultPackId) || "wire_green";
    const showToast = deps && deps.showToast;

    const alphaSlider = document.getElementById("library-7murs-alpha");
    const alphaValEl = document.getElementById("library-7murs-alpha-val");
    const foldersEl = document.getElementById("library-7murs-folders");

    const packs = Array.isArray(window.__H2_7MURS_PACKS__)
      ? window.__H2_7MURS_PACKS__
      : (Array.isArray(window.__H2_7MURS_MANIFEST__) ? window.__H2_7MURS_MANIFEST__ : []);
    const wallNames = (window.H2Room && Array.isArray(window.H2Room.WALL_NAMES))
      ? window.H2Room.WALL_NAMES
      : ["FRONT", "BACK", "COUR", "JAR", "SOL", "TOP_COUR", "TOP_JAR"];

    const transparentFallback = createTransparentCanvas();
    const packImageCache = Object.create(null);
    const folderRows = [];
    let activePackId = null;

    function findPack(packId) {
      if (!packId) return null;
      for (let i = 0; i < packs.length; i++) {
        if (packs[i].id === packId || packs[i].folder === packId) {
          return packs[i];
        }
      }
      return null;
    }

    function updateActiveFolderUi() {
      for (let i = 0; i < folderRows.length; i++) {
        const item = folderRows[i];
        const isActive = item.packId === activePackId;
        item.root.classList.toggle("active", isActive);
        if (item.useBtn) {
          item.useBtn.classList.toggle("is-active", isActive);
          item.useBtn.textContent = isActive ? "Actif" : "Charger";
        }
      }
    }

    function applyPack(packId, silent) {
      const pack = findPack(packId);
      if (!pack) return;
      activePackId = pack.id;
      updateActiveFolderUi();

      if (!renderer || typeof renderer.setOverlayWallTextureSource !== "function") return;

      const targetId = pack.id;
      if (!packImageCache[targetId]) {
        packImageCache[targetId] = new Array(wallNames.length);
      }
      const cacheArr = packImageCache[targetId];
      const wallsMap = pack.walls || {};
      const pathsMap = pack.wallPaths || {};

      for (let i = 0; i < wallNames.length; i++) {
        const wName = wallNames[i];
        const src = wallsMap[wName] || pathsMap[wName];
        if (!src) {
          renderer.setOverlayWallTextureSource(i, transparentFallback);
          continue;
        }
        if (cacheArr[i]) {
          renderer.setOverlayWallTextureSource(i, cacheArr[i]);
          continue;
        }
        const wallIndex = i;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          cacheArr[wallIndex] = img;
          if (activePackId === targetId) {
            renderer.setOverlayWallTextureSource(wallIndex, img);
          }
        };
        img.onerror = () => {
          if (activePackId === targetId) {
            renderer.setOverlayWallTextureSource(wallIndex, transparentFallback);
          }
        };
        img.src = src;
      }

      if (!silent && typeof showToast === "function") {
        showToast("7murs : " + (pack.label || pack.folder || pack.id));
      }
    }

    function renderFolders() {
      if (!foldersEl) return;
      foldersEl.innerHTML = "";
      folderRows.length = 0;

      if (packs.length === 0) {
        const emptyEl = document.createElement("div");
        emptyEl.className = "setting-desc";
        emptyEl.textContent = "Aucun sous-dossier trouvé dans GAB_7murs.";
        foldersEl.appendChild(emptyEl);
        return;
      }

      for (let i = 0; i < packs.length; i++) {
        const pack = packs[i];
        const folderEl = document.createElement("div");
        folderEl.className = "lib-7murs-folder" + (pack.id === activePackId ? " active" : "");

        const headerEl = document.createElement("div");
        headerEl.className = "lib-7murs-folder-header";

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "lib-7murs-folder-toggle";
        toggleBtn.setAttribute("aria-expanded", "false");

        const chevronEl = document.createElement("span");
        chevronEl.className = "lib-7murs-folder-chevron";
        chevronEl.setAttribute("aria-hidden", "true");
        chevronEl.textContent = "▸";

        const nameEl = document.createElement("span");
        nameEl.className = "lib-7murs-folder-name";
        nameEl.textContent = pack.label || pack.folder || pack.id;

        const countEl = document.createElement("span");
        countEl.className = "lib-7murs-folder-count";
        countEl.textContent = String(pack.wallCount || 0) + " murs";

        toggleBtn.appendChild(chevronEl);
        toggleBtn.appendChild(nameEl);
        toggleBtn.appendChild(countEl);

        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "lib-7murs-use-btn" + (pack.id === activePackId ? " is-active" : "");
        useBtn.textContent = pack.id === activePackId ? "Actif" : "Charger";
        useBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          applyPack(pack.id, false);
        });

        toggleBtn.addEventListener("click", () => {
          const isOpen = folderEl.classList.toggle("open");
          toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen) {
            const lazyImgs = gridEl.querySelectorAll("img[data-src]");
            for (let k = 0; k < lazyImgs.length; k++) {
              const li = lazyImgs[k];
              if (li.dataset && li.dataset.src) {
                li.src = li.dataset.src;
                delete li.dataset.src;
              }
            }
          }
        });

        headerEl.appendChild(toggleBtn);
        headerEl.appendChild(useBtn);

        const bodyEl = document.createElement("div");
        bodyEl.className = "lib-7murs-folder-body";

        const gridEl = document.createElement("div");
        gridEl.className = "lib-7murs-grid";

        const wallsMap = pack.walls || {};
        const pathsMap = pack.wallPaths || {};
        for (let w = 0; w < wallNames.length; w++) {
          const wName = wallNames[w];
          const src = wallsMap[wName] || pathsMap[wName];
          if (!src) continue;

          const card = document.createElement("button");
          card.type = "button";
          card.className = "lib-7murs-wall-card";
          card.title = (pack.label || pack.folder) + " — " + wName;

          const img = document.createElement("img");
          img.className = "lib-7murs-wall-img";
          img.alt = wName;
          img.loading = "lazy";
          img.decoding = "async";
          img.dataset.src = src;

          const lbl = document.createElement("span");
          lbl.className = "lib-7murs-wall-label";
          lbl.textContent = wName;

          card.appendChild(img);
          card.appendChild(lbl);
          card.addEventListener("click", () => {
            applyPack(pack.id, false);
          });
          gridEl.appendChild(card);
        }

        bodyEl.appendChild(gridEl);
        folderEl.appendChild(headerEl);
        folderEl.appendChild(bodyEl);
        foldersEl.appendChild(folderEl);

        folderRows.push({
          packId: pack.id,
          root: folderEl,
          useBtn
        });
      }
    }

    function syncUi() {
      if (renderer && renderer.state) {
        const oa = typeof renderer.state.overlayAlpha === "number" ? renderer.state.overlayAlpha : 0.33;
        if (alphaSlider) alphaSlider.value = String(oa.toFixed(2));
        if (alphaValEl) alphaValEl.textContent = Math.round(oa * 100) + "%";
      }
      updateActiveFolderUi();
    }

    if (alphaSlider) {
      alphaSlider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(1, Number(alphaSlider.value)));
        const safeVal = Number.isFinite(val) ? val : 0.33;
        if (renderer && renderer.state) {
          renderer.state.overlayAlpha = safeVal;
        }
        if (alphaValEl) alphaValEl.textContent = Math.round(safeVal * 100) + "%";
        if (settings && typeof settings.savePrefsNow === "function") {
          settings.savePrefsNow();
        }
      });
    }

    renderFolders();

    const initialPack = findPack(defaultPackId) || findPack("wire_green") || packs[0] || null;
    if (initialPack) {
      applyPack(initialPack.id, true);
    }
    syncUi();

    return {
      applyPack,
      syncUi,
      getActivePackId() {
        return activePackId;
      },
      getPacks() {
        return packs.slice();
      }
    };
  };
})();
