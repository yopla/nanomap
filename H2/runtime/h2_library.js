// Librairie Web :
// 1. Importeur Packed (_fuyllgab 5024x5312) découpé sur les 7 murs de L'Hybride
// 2. Importeur Équirectangulaire 360° (SkySphere alignée sur les 7 murs)
(function () {
  const MASTER_WIDTH = 5024;
  const MASTER_HEIGHT = 5312;
  const MAX_WALL_DIM = 1536;
  const MAX_SKY_WIDTH = 4096;
  const MAX_SKY_HEIGHT = 2048;

  // Coordonnées canoniques des 7 murs dans un dépliage Master (5024 x 5312)
  const PACKED_WALL_RECTS = [
    { name: "FRONT", x: 0, y: 0, w: 2400, h: 1472 },
    { name: "BACK", x: 0, y: 1472, w: 2400, h: 1472 },
    { name: "COUR", x: 2400, y: 1008, w: 2624, h: 1072 },
    { name: "JAR", x: 2400, y: 3680, w: 2624, h: 784 },
    { name: "SOL", x: 0, y: 2944, w: 2400, h: 2368 },
    { name: "TOP_COUR", x: 2400, y: 0, w: 2624, h: 1008 },
    { name: "TOP_JAR", x: 2400, y: 2080, w: 2624, h: 1600 }
  ];

  function slicePackedImage(img) {
    const srcW = img.naturalWidth || img.width || MASTER_WIDTH;
    const srcH = img.naturalHeight || img.height || MASTER_HEIGHT;
    const scaleX = srcW / MASTER_WIDTH;
    const scaleY = srcH / MASTER_HEIGHT;

    return PACKED_WALL_RECTS.map((rect) => {
      const sx = Math.round(rect.x * scaleX);
      const sy = Math.round(rect.y * scaleY);
      const sw = Math.max(1, Math.round(rect.w * scaleX));
      const sh = Math.max(1, Math.round(rect.h * scaleY));

      let dw = sw;
      let dh = sh;
      const maxSide = Math.max(dw, dh);
      if (maxSide > MAX_WALL_DIM) {
        const ratio = MAX_WALL_DIM / maxSide;
        dw = Math.max(64, Math.round(dw * ratio));
        dh = Math.max(64, Math.round(dh * ratio));
      }

      const canvas = document.createElement("canvas");
      canvas.width = dw;
      canvas.height = dh;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      return canvas;
    });
  }

  function prepareSkyCanvas(img) {
    const srcW = img.naturalWidth || img.width || 2048;
    const srcH = img.naturalHeight || img.height || 1024;
    let dw = srcW;
    let dh = srcH;
    if (dw > MAX_SKY_WIDTH || dh > MAX_SKY_HEIGHT) {
      const ratio = Math.min(MAX_SKY_WIDTH / dw, MAX_SKY_HEIGHT / dh);
      dw = Math.max(128, Math.round(dw * ratio));
      dh = Math.max(64, Math.round(dh * ratio));
    }
    const canvas = document.createElement("canvas");
    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, dw, dh);
    return canvas;
  }

  function createThumb(img, w, h) {
    const thumb = document.createElement("canvas");
    thumb.width = w;
    thumb.height = h;
    const ctx = thumb.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    return thumb;
  }

  function createDefaultThumb(label, w, h) {
    const thumb = document.createElement("canvas");
    thumb.width = w;
    thumb.height = h;
    const ctx = thumb.getContext("2d");
    ctx.fillStyle = "#162436";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#55d4ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#8ae0ff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, h / 2);
    return thumb;
  }

  function bindDropAndBrowse(dropzone, browseBtn, fileInput, onFiles) {
    if (browseBtn && fileInput) {
      browseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        fileInput.click();
      });
    }
    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => {
        fileInput.click();
      });
      ["dragenter", "dragover"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "dragend"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("is-dragover");
        if (e.dataTransfer && e.dataTransfer.files) {
          onFiles(e.dataTransfer.files);
        }
      });
    }
    if (fileInput) {
      fileInput.addEventListener("change", () => {
        if (fileInput.files && fileInput.files.length > 0) {
          onFiles(fileInput.files);
        }
        fileInput.value = "";
      });
    }
  }

  window.H2Library = {
    MASTER_WIDTH,
    MASTER_HEIGHT,
    PACKED_WALL_RECTS,
    slicePackedImage,
    prepareSkyCanvas
  };

  window.initH2Library = function initH2Library(deps) {
    const config = deps && deps.config;
    const renderer = deps && deps.renderer;
    const brume = deps && deps.brume;
    const brumePatch = deps && deps.brumePatch;
    const ripple = deps && deps.ripple;
    const collider = deps && deps.collider;
    const bebete = deps && deps.bebete;
    const kani = deps && deps.kani;
    const sauteur = deps && deps.sauteur;
    const poulpe = deps && deps.poulpe;
    const settings = deps && deps.settings;
    const sevenMurs = deps && deps.sevenMurs;
    const videoPlayer = deps && deps.videoPlayer;
    const applyDefaultTextures = deps && deps.applyDefaultTextures;
    const applyDefaultSkyTexture = deps && deps.applyDefaultSkyTexture;
    const setBaseSkySource = deps && deps.setBaseSkySource;
    const applyActiveSkyTexture = deps && deps.applyActiveSkyTexture;
    const showToast = deps && deps.showToast;

    const btnOpen = document.getElementById("library-btn");
    const overlay = document.getElementById("library-overlay");
    const libraryBodyEl = overlay ? overlay.querySelector(".library-body") : null;
    const resizerEl = document.getElementById("library-resizer");
    const btnClose = document.getElementById("library-close-btn");
    let savedScrollTop = 0;

    const DRAWER_SIZE_KEY = "h2_library_drawer_size_v1";
    let drawerSize = { widthPx: 320, heightPx: Math.round((window.innerHeight || 720) * 0.44) };
    try {
      const rawSize = localStorage.getItem(DRAWER_SIZE_KEY);
      if (rawSize) {
        const parsed = JSON.parse(rawSize);
        if (parsed && Number.isFinite(Number(parsed.widthPx))) {
          drawerSize.widthPx = Number(parsed.widthPx);
        }
        if (parsed && Number.isFinite(Number(parsed.heightPx))) {
          drawerSize.heightPx = Number(parsed.heightPx);
        }
      }
    } catch (_) {}

    function isPortraitViewport() {
      return window.innerHeight > window.innerWidth;
    }

    function clampAndApplyDrawerSize() {
      const vw = Math.max(280, window.innerWidth || 1024);
      const vh = Math.max(280, window.innerHeight || 768);
      const maxW = Math.max(240, Math.min(560, Math.round(vw * 0.78)));
      const minH = Math.max(160, Math.round(vh * 0.24));
      const maxH = Math.max(minH, Math.round(vh * 0.82));
      drawerSize.widthPx = Math.round(Math.max(240, Math.min(maxW, drawerSize.widthPx)));
      drawerSize.heightPx = Math.round(Math.max(minH, Math.min(maxH, drawerSize.heightPx)));
      document.documentElement.style.setProperty("--lib-drawer-width", drawerSize.widthPx + "px");
      document.documentElement.style.setProperty("--lib-drawer-height", drawerSize.heightPx + "px");
    }

    function saveDrawerSize() {
      try {
        localStorage.setItem(DRAWER_SIZE_KEY, JSON.stringify(drawerSize));
      } catch (_) {}
    }

    clampAndApplyDrawerSize();

    const upackAlphaSlider = document.getElementById("library-upack-alpha");
    const upackAlphaVal = document.getElementById("library-upack-alpha-val");
    const skyAlphaSlider = document.getElementById("library-sky-alpha");
    const skyAlphaVal = document.getElementById("library-sky-alpha-val");
    const skySeamJarBackToggle = document.getElementById("library-sky-seam-jar-back");

    const brumeEnabledEl = document.getElementById("brume-enabled");
    const brumeCloudBwEl = document.getElementById("brume-cloud-bw");
    const brumeResEl = document.getElementById("brume-resolution");
    const brumeViscSlider = document.getElementById("brume-viscosity");
    const brumeViscVal = document.getElementById("brume-viscosity-val");
    const brumeReturnSlider = document.getElementById("brume-return");
    const brumeReturnVal = document.getElementById("brume-return-val");
    const brumeDistortSlider = document.getElementById("brume-distortion");
    const brumeDistortVal = document.getElementById("brume-distortion-val");
    const brumeForceSlider = document.getElementById("brume-force");
    const brumeForceVal = document.getElementById("brume-force-val");
    const brumeRadiusSlider = document.getElementById("brume-radius");
    const brumeRadiusVal = document.getElementById("brume-radius-val");
    const brumeCurlSlider = document.getElementById("brume-curl");
    const brumeCurlVal = document.getElementById("brume-curl-val");
    const brumeIterSlider = document.getElementById("brume-iterations");
    const brumeIterVal = document.getElementById("brume-iterations-val");
    const brumeAutoTurbEl = document.getElementById("brume-auto-turb");
    const brumeTurbSpeedSlider = document.getElementById("brume-turb-speed");
    const brumeTurbSpeedVal = document.getElementById("brume-turb-speed-val");
    const brumePulseBtn = document.getElementById("brume-pulse-btn");
    const brumeResetBtn = document.getElementById("brume-reset-btn");

    const patchEnabledEl = document.getElementById("patch-enabled");
    const patchCloudBwEl = document.getElementById("patch-cloud-bw");
    const patchResEl = document.getElementById("patch-resolution");
    const patchViscSlider = document.getElementById("patch-viscosity");
    const patchViscVal = document.getElementById("patch-viscosity-val");
    const patchReturnSlider = document.getElementById("patch-return");
    const patchReturnVal = document.getElementById("patch-return-val");
    const patchForceSlider = document.getElementById("patch-force");
    const patchForceVal = document.getElementById("patch-force-val");
    const patchRadiusSlider = document.getElementById("patch-radius");
    const patchRadiusVal = document.getElementById("patch-radius-val");
    const patchVortSlider = document.getElementById("patch-vorticity");
    const patchVortVal = document.getElementById("patch-vorticity-val");
    const patchIterSlider = document.getElementById("patch-iterations");
    const patchIterVal = document.getElementById("patch-iterations-val");
    const patchAutoTurbEl = document.getElementById("patch-auto-turb");
    const patchTurbSpeedSlider = document.getElementById("patch-turb-speed");
    const patchTurbSpeedVal = document.getElementById("patch-turb-speed-val");
    const patchPulseBtn = document.getElementById("patch-pulse-btn");
    const patchResetBtn = document.getElementById("patch-reset-btn");

    const rippleEnabledEl = document.getElementById("ripple-enabled");
    const rippleCloudBwEl = document.getElementById("ripple-cloud-bw");
    const rippleSpeedSlider = document.getElementById("ripple-speed");
    const rippleSpeedVal = document.getElementById("ripple-speed-val");
    const rippleFreqSlider = document.getElementById("ripple-frequency");
    const rippleFreqVal = document.getElementById("ripple-frequency-val");
    const rippleWidthSlider = document.getElementById("ripple-width");
    const rippleWidthVal = document.getElementById("ripple-width-val");
    const rippleStrengthSlider = document.getElementById("ripple-strength");
    const rippleStrengthVal = document.getElementById("ripple-strength-val");
    const rippleDecaySlider = document.getElementById("ripple-decay");
    const rippleDecayVal = document.getElementById("ripple-decay-val");
    const rippleLifeSlider = document.getElementById("ripple-life");
    const rippleLifeVal = document.getElementById("ripple-life-val");
    const rippleCrestSlider = document.getElementById("ripple-crest");
    const rippleCrestVal = document.getElementById("ripple-crest-val");
    const rippleDragEmitEl = document.getElementById("ripple-drag-emit");
    const rippleAutoEl = document.getElementById("ripple-auto");
    const rippleAutoRateSlider = document.getElementById("ripple-auto-rate");
    const rippleAutoRateVal = document.getElementById("ripple-auto-rate-val");
    const ripplePulseBtn = document.getElementById("ripple-pulse-btn");
    const rippleResetBtn = document.getElementById("ripple-reset-btn");

    const packedDrop = document.getElementById("library-dropzone");
    const packedBrowse = document.getElementById("library-browse-btn");
    const packedInput = document.getElementById("library-packed-input");
    const packedListEl = document.getElementById("library-items-list");
    const packedUrlInput = document.getElementById("library-upack-url-input");
    const packedUrlPasteBtn = document.getElementById("library-upack-url-paste");
    const packedUrlLoadBtn = document.getElementById("library-upack-url-load");
    const packedUrlStatusEl = document.getElementById("library-upack-url-status");
    const GDRIVE_PROXY_KEY = "h2_gdrive_proxy_url_v1";

    function getGdriveProxyUrl() {
      const expCfg = config && config.export ? config.export : null;
      const fromConfig = expCfg && typeof expCfg.gdriveProxyUrl === "string"
        ? expCfg.gdriveProxyUrl.trim()
        : "";
      if (fromConfig) return fromConfig;
      try {
        return (localStorage.getItem(GDRIVE_PROXY_KEY) || "").trim();
      } catch (_) {
        return "";
      }
    }

    const skyDrop = document.getElementById("library-sky-dropzone");
    const skyBrowse = document.getElementById("library-sky-browse-btn");
    const skyInput = document.getElementById("library-sky-input");
    const skyListEl = document.getElementById("library-sky-items-list");

    const packedItems = [
      {
        id: "default_walls",
        name: "Défaut (Export Studio)",
        meta: "Textures intégrées (7 murs)",
        thumbCanvas: createDefaultThumb("H2", 64, 68),
        wallCanvases: null,
        removable: false
      }
    ];
    let activePackedId = "default_walls";

    const skyItems = [
      {
        id: "default_sky",
        name: "Défaut (export_360_room.png)",
        meta: "Équirectangulaire alignée L'Hybride",
        thumbCanvas: createDefaultThumb("360°", 64, 34),
        skyCanvas: null,
        removable: false
      }
    ];
    let activeSkyId = "default_sky";
    let nextId = 1;

    function syncOpacityUi() {
      if (!renderer || !renderer.state) return;
      const wa = typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.15;
      const sa = typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0;
      renderer.state.showSkySphere = sa > 0.001;
      if (upackAlphaSlider) upackAlphaSlider.value = String(wa.toFixed(2));
      if (upackAlphaVal) upackAlphaVal.textContent = Math.round(wa * 100) + "%";
      if (skyAlphaSlider) skyAlphaSlider.value = String(sa.toFixed(2));
      if (skyAlphaVal) skyAlphaVal.textContent = Math.round(sa * 100) + "%";
      if (skySeamJarBackToggle) skySeamJarBackToggle.checked = Boolean(renderer.state.skySeamJarBack);
      if (sevenMurs && typeof sevenMurs.syncUi === "function") sevenMurs.syncUi();
    }

    function syncBrumeUi() {
      if (brume && brume.params) {
        const p = brume.params;
        if (brumeEnabledEl) brumeEnabledEl.checked = Boolean(p.enabled);
        if (brumeCloudBwEl) brumeCloudBwEl.checked = Boolean(p.useCloudBw);
        if (patchCloudBwEl) patchCloudBwEl.checked = Boolean(p.useCloudBw);
        if (rippleCloudBwEl) rippleCloudBwEl.checked = Boolean(p.useCloudBw);
        if (brumeResEl) brumeResEl.value = String(p.resolution || "128x64");
        if (brumeViscSlider) brumeViscSlider.value = String(p.viscosityDamping.toFixed(3));
        if (brumeViscVal) brumeViscVal.textContent = p.viscosityDamping.toFixed(3);
        if (brumeReturnSlider) brumeReturnSlider.value = String(p.returnSpeed.toFixed(3));
        if (brumeReturnVal) {
          const estSec = (1.0 / Math.max(0.001, p.returnSpeed)) / 60.0;
          brumeReturnVal.textContent = p.returnSpeed.toFixed(3) + " (~" + estSec.toFixed(1) + "s)";
        }
        if (brumeDistortSlider) brumeDistortSlider.value = String(p.distortionScale.toFixed(3));
        if (brumeDistortVal) brumeDistortVal.textContent = p.distortionScale.toFixed(3);
        if (brumeForceSlider) brumeForceSlider.value = String(p.forcePower.toFixed(1));
        if (brumeForceVal) brumeForceVal.textContent = p.forcePower.toFixed(1);
        if (brumeRadiusSlider) brumeRadiusSlider.value = String(Math.round(p.brushRadius));
        if (brumeRadiusVal) brumeRadiusVal.textContent = String(Math.round(p.brushRadius));
        if (brumeCurlSlider) brumeCurlSlider.value = String(p.curlIntensity.toFixed(2));
        if (brumeCurlVal) brumeCurlVal.textContent = p.curlIntensity.toFixed(2);
        if (brumeIterSlider) brumeIterSlider.value = String(Math.round(p.solverIterations));
        if (brumeIterVal) brumeIterVal.textContent = String(Math.round(p.solverIterations));
        if (brumeAutoTurbEl) brumeAutoTurbEl.checked = Boolean(p.autoTurbulence);
        if (brumeTurbSpeedSlider) brumeTurbSpeedSlider.value = String(p.turbulenceSpeed.toFixed(1));
        if (brumeTurbSpeedVal) brumeTurbSpeedVal.textContent = p.turbulenceSpeed.toFixed(1) + "x";
      }
      if (brumePatch && brumePatch.params) {
        const q = brumePatch.params;
        if (patchEnabledEl) patchEnabledEl.checked = Boolean(q.enabled);
        if (patchResEl) patchResEl.value = String(q.resolution || "256x128");
        if (patchViscSlider) patchViscSlider.value = String(q.viscosityDamping.toFixed(3));
        if (patchViscVal) patchViscVal.textContent = q.viscosityDamping.toFixed(3);
        if (patchReturnSlider) patchReturnSlider.value = String(q.returnSpeed.toFixed(3));
        if (patchReturnVal) {
          const estSecQ = (1.0 / Math.max(0.001, q.returnSpeed)) / 60.0;
          patchReturnVal.textContent = q.returnSpeed.toFixed(3) + " (~" + estSecQ.toFixed(1) + "s)";
        }
        if (patchForceSlider) patchForceSlider.value = String(q.forcePower.toFixed(1));
        if (patchForceVal) patchForceVal.textContent = q.forcePower.toFixed(1);
        if (patchRadiusSlider) patchRadiusSlider.value = String(Math.round(q.brushRadius));
        if (patchRadiusVal) patchRadiusVal.textContent = String(Math.round(q.brushRadius));
        if (patchVortSlider) patchVortSlider.value = String(q.vorticity.toFixed(2));
        if (patchVortVal) patchVortVal.textContent = q.vorticity.toFixed(2);
        if (patchIterSlider) patchIterSlider.value = String(Math.round(q.solverIterations));
        if (patchIterVal) patchIterVal.textContent = String(Math.round(q.solverIterations));
        if (patchAutoTurbEl) patchAutoTurbEl.checked = Boolean(q.autoTurbulence);
        if (patchTurbSpeedSlider) patchTurbSpeedSlider.value = String(q.turbulenceSpeed.toFixed(1));
        if (patchTurbSpeedVal) patchTurbSpeedVal.textContent = q.turbulenceSpeed.toFixed(1) + "x";
      }
      if (ripple && ripple.params) {
        const rp = ripple.params;
        if (rippleEnabledEl) rippleEnabledEl.checked = Boolean(rp.enabled);
        if (rippleSpeedSlider) rippleSpeedSlider.value = String(rp.speed.toFixed(2));
        if (rippleSpeedVal) rippleSpeedVal.textContent = rp.speed.toFixed(2);
        if (rippleFreqSlider) rippleFreqSlider.value = String(Math.round(rp.frequency));
        if (rippleFreqVal) rippleFreqVal.textContent = String(Math.round(rp.frequency));
        if (rippleWidthSlider) rippleWidthSlider.value = String(rp.width.toFixed(1));
        if (rippleWidthVal) rippleWidthVal.textContent = rp.width.toFixed(1);
        if (rippleStrengthSlider) rippleStrengthSlider.value = String(rp.strength.toFixed(2));
        if (rippleStrengthVal) rippleStrengthVal.textContent = rp.strength.toFixed(2);
        if (rippleDecaySlider) rippleDecaySlider.value = String(rp.decay.toFixed(2));
        if (rippleDecayVal) rippleDecayVal.textContent = rp.decay.toFixed(2);
        if (rippleLifeSlider) rippleLifeSlider.value = String(rp.maxLife.toFixed(1));
        if (rippleLifeVal) rippleLifeVal.textContent = rp.maxLife.toFixed(1) + "s";
        if (rippleCrestSlider) rippleCrestSlider.value = String(rp.crestLight.toFixed(2));
        if (rippleCrestVal) rippleCrestVal.textContent = rp.crestLight.toFixed(2);
        if (rippleDragEmitEl) rippleDragEmitEl.checked = Boolean(rp.dragEmit);
        if (rippleAutoEl) rippleAutoEl.checked = Boolean(rp.autoRipples);
        if (rippleAutoRateSlider) rippleAutoRateSlider.value = String(rp.autoRate.toFixed(1));
        if (rippleAutoRateVal) rippleAutoRateVal.textContent = rp.autoRate.toFixed(1) + "x";
      }
      syncActiveBadges();
    }

    function ensureAccStatusEl(containerEl, withCount) {
      if (!containerEl) return null;
      let header = null;
      const children = containerEl.children;
      for (let i = 0; i < children.length; i++) {
        if (children[i].classList && children[i].classList.contains("lib-acc-header")) {
          header = children[i];
          break;
        }
      }
      if (!header) return null;

      let statusEl = null;
      for (let i = 0; i < header.children.length; i++) {
        if (header.children[i].classList && header.children[i].classList.contains("lib-acc-status")) {
          statusEl = header.children[i];
          break;
        }
      }

      if (!statusEl) {
        statusEl = document.createElement("span");
        statusEl.className = "lib-acc-status";
        statusEl.setAttribute("aria-hidden", "true");
        const dotEl = document.createElement("span");
        dotEl.className = "lib-acc-dot";
        statusEl.appendChild(dotEl);
        if (withCount) {
          const countEl = document.createElement("span");
          countEl.className = "lib-acc-count";
          statusEl.appendChild(countEl);
        }
        const chevron = header.querySelector(".lib-acc-chevron");
        if (chevron) {
          header.insertBefore(statusEl, chevron);
        } else {
          header.appendChild(statusEl);
        }
      } else if (withCount && !statusEl.querySelector(".lib-acc-count")) {
        const countEl = document.createElement("span");
        countEl.className = "lib-acc-count";
        statusEl.appendChild(countEl);
      }

      return statusEl;
    }

    function syncActiveBadges() {
      if (!overlay) return;
      const entries = [
        {
          id: "collider-visible",
          isActive: () => {
            if (collider && collider.params) {
              return Boolean(collider.params.visible || collider.params.editMode);
            }
            const vis = document.getElementById("collider-visible");
            const edit = document.getElementById("collider-edit-mode");
            return Boolean((vis && vis.checked) || (edit && edit.checked));
          }
        },
        {
          id: "brume-enabled",
          isActive: () => {
            if (brume && brume.params) return Boolean(brume.params.enabled);
            const el = document.getElementById("brume-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "patch-enabled",
          isActive: () => {
            if (brumePatch && brumePatch.params) return Boolean(brumePatch.params.enabled);
            const el = document.getElementById("patch-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "ripple-enabled",
          isActive: () => {
            if (ripple && ripple.params) return Boolean(ripple.params.enabled);
            const el = document.getElementById("ripple-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "bebete-enabled",
          isActive: () => {
            if (bebete && bebete.params) return Boolean(bebete.params.enabled);
            const el = document.getElementById("bebete-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "kani-enabled",
          isActive: () => {
            if (kani && kani.params) return Boolean(kani.params.enabled);
            const el = document.getElementById("kani-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "sauteur-enabled",
          isActive: () => {
            if (sauteur && sauteur.params) return Boolean(sauteur.params.enabled);
            const el = document.getElementById("sauteur-enabled");
            return Boolean(el && el.checked);
          }
        },
        {
          id: "poulpe-enabled",
          isActive: () => {
            if (poulpe && poulpe.params) return Boolean(poulpe.params.enabled);
            const el = document.getElementById("poulpe-enabled");
            return Boolean(el && el.checked);
          }
        }
      ];

      const catStats = new Map();
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const el = document.getElementById(entry.id);
        const subEl = el ? el.closest(".lib-acc-sub") : null;
        const catEl = subEl ? subEl.closest(".lib-acc") : null;
        const active = entry.isActive();

        if (subEl) {
          ensureAccStatusEl(subEl, false);
          subEl.classList.toggle("has-active", active);
        }
        if (catEl) {
          let stats = catStats.get(catEl);
          if (!stats) {
            stats = { activeCount: 0, totalCount: 0 };
            catStats.set(catEl, stats);
          }
          stats.totalCount += 1;
          if (active) stats.activeCount += 1;
        }
      }

      catStats.forEach((stats, catEl) => {
        const showCount = stats.totalCount > 1;
        const statusEl = ensureAccStatusEl(catEl, showCount);
        catEl.classList.toggle("has-active", stats.activeCount > 0);
        if (statusEl) {
          statusEl.classList.toggle("is-dot-only", !showCount);
          const countEl = statusEl.querySelector(".lib-acc-count");
          if (countEl) {
            countEl.textContent = showCount ? String(stats.activeCount) : "";
          }
          statusEl.title = stats.activeCount > 1 ? stats.activeCount + " actifs" : (stats.activeCount === 1 ? "1 actif" : "");
        }
      });
    }

    function open() {
      renderList(packedListEl, packedItems, activePackedId, applyPackedEntry, removePackedEntry);
      renderList(skyListEl, skyItems, activeSkyId, applySkyEntry, removeSkyEntry);
      syncOpacityUi();
      syncBrumeUi();
      syncActiveBadges();
      if (sevenMurs && typeof sevenMurs.syncUi === "function") sevenMurs.syncUi();
      clampAndApplyDrawerSize();
      if (overlay) overlay.classList.add("open");
      document.body.classList.add("library-open");
      if (btnOpen) btnOpen.classList.add("is-active");
      if (libraryBodyEl) libraryBodyEl.scrollTop = savedScrollTop;
      if (window.H2Studio && window.H2Studio.backNavigation) {
        window.H2Studio.backNavigation.syncHistoryGuard(true);
      }
    }

    function close() {
      if (libraryBodyEl) savedScrollTop = libraryBodyEl.scrollTop;
      if (overlay) overlay.classList.remove("open");
      document.body.classList.remove("library-open");
      if (btnOpen) btnOpen.classList.remove("is-active");
    }

    function isOpen() {
      return Boolean(overlay && overlay.classList.contains("open"));
    }

    function renderList(container, items, activeId, onSelect, onRemove) {
      if (!container) return;
      container.innerHTML = "";
      for (let i = 0; i < items.length; i++) {
        const entry = items[i];
        const row = document.createElement("div");
        row.className = "library-item" + (entry.id === activeId ? " active" : "");

        const thumbWrap = document.createElement("div");
        thumbWrap.className = "library-thumb";
        if (entry.thumbCanvas) thumbWrap.appendChild(entry.thumbCanvas);

        const info = document.createElement("div");
        info.className = "library-meta";
        const nameEl = document.createElement("div");
        nameEl.className = "library-item-name";
        nameEl.textContent = entry.name;
        const subEl = document.createElement("div");
        subEl.className = "library-item-sub";
        subEl.textContent = entry.meta;
        info.appendChild(nameEl);
        info.appendChild(subEl);

        row.appendChild(thumbWrap);
        row.appendChild(info);

        if (entry.removable) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "library-remove-btn";
          delBtn.setAttribute("aria-label", "Supprimer");
          delBtn.title = "Supprimer";
          delBtn.textContent = "✕";
          delBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            onRemove(entry);
          });
          row.appendChild(delBtn);
        }

        row.addEventListener("click", () => {
          onSelect(entry);
          if (typeof showToast === "function") showToast("Appliqué : " + entry.name);
        });

        container.appendChild(row);
      }
    }

    function applyPackedEntry(entry) {
      if (!entry) return;
      activePackedId = entry.id;
      if (entry.isVideo && videoPlayer) {
        videoPlayer.setChannelVideo("packed", entry);
      } else {
        if (videoPlayer) videoPlayer.clearChannelVideo("packed");
        if (entry.wallCanvases && renderer) {
          for (let i = 0; i < entry.wallCanvases.length; i++) {
            renderer.setWallTextureSource(i, entry.wallCanvases[i]);
          }
        } else if (typeof applyDefaultTextures === "function") {
          applyDefaultTextures();
        }
      }
      renderList(packedListEl, packedItems, activePackedId, applyPackedEntry, removePackedEntry);
    }

    function removePackedEntry(entry) {
      if (entry && entry.isVideo && videoPlayer) {
        videoPlayer.disposeVideoEntry(entry);
      }
      const idx = packedItems.indexOf(entry);
      if (idx !== -1) packedItems.splice(idx, 1);
      if (activePackedId === entry.id) {
        applyPackedEntry(packedItems[0]);
      } else {
        renderList(packedListEl, packedItems, activePackedId, applyPackedEntry, removePackedEntry);
      }
    }

    function applySkyEntry(entry) {
      if (!entry) return;
      activeSkyId = entry.id;
      if (renderer && renderer.state) {
        const sa = typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0;
        renderer.state.showSkySphere = sa > 0.001;
      }
      if (brume && brume.params && brume.params.useCloudBw) {
        brume.setParam("useCloudBw", false);
        syncBrumeUi();
      }
      if (entry.isVideo && videoPlayer) {
        videoPlayer.setChannelVideo("sky", entry);
      } else {
        if (videoPlayer) videoPlayer.clearChannelVideo("sky");
        if (entry.skyCanvas) {
          if (typeof setBaseSkySource === "function") setBaseSkySource(entry.skyCanvas);
          if (typeof applyActiveSkyTexture === "function") {
            applyActiveSkyTexture();
          } else if (renderer && typeof renderer.setSkyTextureSource === "function") {
            renderer.setSkyTextureSource(entry.skyCanvas);
          }
        } else if (typeof applyDefaultSkyTexture === "function") {
          applyDefaultSkyTexture();
        }
      }
      renderList(skyListEl, skyItems, activeSkyId, applySkyEntry, removeSkyEntry);
    }

    function removeSkyEntry(entry) {
      if (entry && entry.isVideo && videoPlayer) {
        videoPlayer.disposeVideoEntry(entry);
      }
      const idx = skyItems.indexOf(entry);
      if (idx !== -1) skyItems.splice(idx, 1);
      if (activeSkyId === entry.id) {
        applySkyEntry(skyItems[0]);
      } else {
        renderList(skyListEl, skyItems, activeSkyId, applySkyEntry, removeSkyEntry);
      }
    }

    function loadImageFile(file, onLoaded) {
      if (!file) return;
      const isImage = (file.type && file.type.startsWith("image/")) ||
        /\.(png|jpe?g|webp|bmp)$/i.test(file.name || "");
      if (!isImage) {
        if (typeof showToast === "function") {
          showToast("Format non supporté. Choisissez une image (JPG, PNG, WebP) ou une vidéo (MP4, WebM, MOV).");
        }
        return;
      }
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          onLoaded(img);
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        if (typeof showToast === "function") {
          showToast("Impossible de lire l'image : " + (file.name || ""));
        }
      };
      img.src = objUrl;
    }

    function importPackedFile(file) {
      const vp = window.H2VideoPlayer;
      if (vp && vp.isVideoFile(file) && videoPlayer) {
        videoPlayer.loadVideoFile(file, (video, objectUrl) => {
          const durLabel = vp.formatTime ? (" • " + vp.formatTime(video.duration)) : "";
          const entry = {
            id: "packed_vid_" + (nextId++),
            name: file.name || "Vidéo Packed",
            meta: (video.videoWidth || 0) + " × " + (video.videoHeight || 0) + " px" + durLabel + " • Vidéo Packed 7 murs",
            thumbCanvas: vp.createVideoThumb(video, 64, 68),
            isVideo: true,
            video,
            objectUrl,
            removable: true
          };
          packedItems.splice(1, 0, entry);
          applyPackedEntry(entry);
          if (typeof showToast === "function") showToast("Vidéo packed importée : " + entry.name);
        });
        return;
      }
      loadImageFile(file, (img) => {
        const entry = {
          id: "packed_" + (nextId++),
          name: file.name || "Texture Packed",
          meta: (img.naturalWidth || img.width) + " × " + (img.naturalHeight || img.height) + " px • Packed 7 murs",
          thumbCanvas: createThumb(img, 64, 68),
          wallCanvases: slicePackedImage(img),
          removable: true
        };
        packedItems.splice(1, 0, entry);
        applyPackedEntry(entry);
        if (typeof showToast === "function") showToast("Texture packed importée : " + entry.name);
      });
    }

    function setPackedUrlStatus(text, isError) {
      if (!packedUrlStatusEl) return;
      packedUrlStatusEl.textContent = text || "";
      packedUrlStatusEl.classList.toggle("is-error", Boolean(isError));
    }

    function importPackedVideoUrl(rawUrl) {
      const vp = window.H2VideoPlayer;
      if (!vp || !videoPlayer || typeof videoPlayer.loadVideoUrl !== "function") {
        setPackedUrlStatus("Lecteur vidéo indisponible.", true);
        return;
      }
      const proxyUrl = getGdriveProxyUrl();
      const resolved = vp.resolveVideoUrl(rawUrl, proxyUrl);
      if (resolved.error) {
        setPackedUrlStatus(resolved.message, true);
        if (typeof showToast === "function") showToast(resolved.message);
        return;
      }

      const displayName = resolved.isDrive
        ? ("Google Drive (" + resolved.driveId.slice(0, 8) + "…)")
        : (function () {
            try {
              const u = new URL(resolved.url);
              const seg = (u.pathname || "").split("/").filter(Boolean).pop();
              return seg ? decodeURIComponent(seg) : u.hostname;
            } catch (_) {
              return "Vidéo distante";
            }
          })();

      if (packedUrlLoadBtn) packedUrlLoadBtn.disabled = true;
      setPackedUrlStatus("Chargement de la vidéo…", false);

      videoPlayer.loadVideoUrl(
        resolved.url,
        displayName,
        (video) => {
          if (packedUrlLoadBtn) packedUrlLoadBtn.disabled = false;
          setPackedUrlStatus("", false);
          const durLabel = vp.formatTime ? (" • " + vp.formatTime(video.duration)) : "";
          const srcLabel = resolved.isDrive ? "Google Drive" : "URL distante";
          const entry = {
            id: "packed_url_" + (nextId++),
            name: displayName,
            meta: (video.videoWidth || 0) + " × " + (video.videoHeight || 0) + " px" + durLabel + " • " + srcLabel,
            thumbCanvas: vp.createVideoThumb(video, 64, 68),
            isVideo: true,
            video,
            objectUrl: null,
            remoteUrl: resolved.url,
            removable: true
          };
          packedItems.splice(1, 0, entry);
          applyPackedEntry(entry);
          if (typeof showToast === "function") showToast("Vidéo uPack chargée : " + entry.name);
        },
        (errMsg) => {
          if (packedUrlLoadBtn) packedUrlLoadBtn.disabled = false;
          setPackedUrlStatus(errMsg, true);
          if (typeof showToast === "function") showToast(errMsg);
        }
      );
    }

    function importSkyFile(file) {
      const vp = window.H2VideoPlayer;
      if (vp && vp.isVideoFile(file) && videoPlayer) {
        videoPlayer.loadVideoFile(file, (video, objectUrl) => {
          const durLabel = vp.formatTime ? (" • " + vp.formatTime(video.duration)) : "";
          const entry = {
            id: "sky_vid_" + (nextId++),
            name: file.name || "Vidéo 360°",
            meta: (video.videoWidth || 0) + " × " + (video.videoHeight || 0) + " px" + durLabel + " • Vidéo 360°",
            thumbCanvas: vp.createVideoThumb(video, 64, 34),
            isVideo: true,
            video,
            objectUrl,
            removable: true
          };
          skyItems.splice(1, 0, entry);
          applySkyEntry(entry);
          if (typeof showToast === "function") showToast("Vidéo 360° importée : " + entry.name);
        });
        return;
      }
      loadImageFile(file, (img) => {
        const entry = {
          id: "sky_" + (nextId++),
          name: file.name || "Équirectangulaire 360°",
          meta: (img.naturalWidth || img.width) + " × " + (img.naturalHeight || img.height) + " px • SkySphere 360°",
          thumbCanvas: createThumb(img, 64, 34),
          skyCanvas: prepareSkyCanvas(img),
          removable: true
        };
        skyItems.splice(1, 0, entry);
        applySkyEntry(entry);
        if (typeof showToast === "function") showToast("SkySphere 360° importée : " + entry.name);
      });
    }

    if (btnOpen) {
      btnOpen.addEventListener("click", (e) => {
        e.stopPropagation();
        if (isOpen()) close();
        else open();
      });
    }
    if (btnClose) btnClose.addEventListener("click", close);
    window.addEventListener("keydown", (e) => {
      if (window.H2Studio && window.H2Studio.backNavigation) return;
      if (e.key === "Escape") close();
    });
    window.addEventListener("resize", clampAndApplyDrawerSize);
    window.addEventListener("orientationchange", clampAndApplyDrawerSize);

    if (resizerEl) {
      let resizePointerId = null;
      resizerEl.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        resizePointerId = ev.pointerId;
        document.body.classList.add("library-resizing");
        try {
          resizerEl.setPointerCapture(ev.pointerId);
        } catch (_) {}
      });

      window.addEventListener("pointermove", (ev) => {
        if (resizePointerId === null || ev.pointerId !== resizePointerId) return;
        ev.preventDefault();
        if (isPortraitViewport()) {
          drawerSize.heightPx = (window.innerHeight || 768) - ev.clientY;
        } else {
          drawerSize.widthPx = (window.innerWidth || 1024) - ev.clientX;
        }
        clampAndApplyDrawerSize();
      }, { passive: false });

      const stopResize = (ev) => {
        if (resizePointerId === null || ev.pointerId !== resizePointerId) return;
        const pid = resizePointerId;
        resizePointerId = null;
        document.body.classList.remove("library-resizing");
        try {
          if (resizerEl.hasPointerCapture(pid)) resizerEl.releasePointerCapture(pid);
        } catch (_) {}
        saveDrawerSize();
      };
      window.addEventListener("pointerup", stopResize);
      window.addEventListener("pointercancel", stopResize);
    }

    if (libraryBodyEl) {
      let dragPointerId = null;
      let dragStartY = 0;
      let dragStartScrollTop = 0;
      let isDragScrolling = false;
      let suppressNextClick = false;
      const DRAG_SCROLL_THRESHOLD = 5;

      const isInteractiveDragTarget = (target) => {
        if (!target || typeof target.closest !== "function") return false;
        return Boolean(target.closest("input, select, textarea, option, [contenteditable='true']"));
      };

      libraryBodyEl.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "touch") return;
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (isInteractiveDragTarget(ev.target)) return;
        if (libraryBodyEl.scrollHeight <= libraryBodyEl.clientHeight + 1) return;

        dragPointerId = ev.pointerId;
        dragStartY = ev.clientY;
        dragStartScrollTop = libraryBodyEl.scrollTop;
        isDragScrolling = false;
      });

      window.addEventListener("pointermove", (ev) => {
        if (dragPointerId === null || ev.pointerId !== dragPointerId) return;
        const dy = ev.clientY - dragStartY;
        if (!isDragScrolling) {
          if (Math.abs(dy) < DRAG_SCROLL_THRESHOLD) return;
          isDragScrolling = true;
          libraryBodyEl.classList.add("is-drag-scrolling");
        }
        ev.preventDefault();
        libraryBodyEl.scrollTop = dragStartScrollTop - dy;
      }, { passive: false });

      const stopDragScroll = (ev) => {
        if (dragPointerId === null || ev.pointerId !== dragPointerId) return;
        dragPointerId = null;
        if (isDragScrolling) {
          isDragScrolling = false;
          libraryBodyEl.classList.remove("is-drag-scrolling");
          suppressNextClick = true;
          window.setTimeout(() => {
            suppressNextClick = false;
          }, 0);
        }
      };

      window.addEventListener("pointerup", stopDragScroll);
      window.addEventListener("pointercancel", stopDragScroll);

      libraryBodyEl.addEventListener("click", (ev) => {
        if (!suppressNextClick) return;
        suppressNextClick = false;
        ev.preventDefault();
        ev.stopPropagation();
      }, true);
    }

    bindDropAndBrowse(packedDrop, packedBrowse, packedInput, (files) => {
      for (let i = 0; i < files.length; i++) importPackedFile(files[i]);
    });
    if (packedUrlPasteBtn && packedUrlInput) {
      packedUrlPasteBtn.addEventListener("click", async () => {
        if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
          packedUrlInput.focus();
          packedUrlInput.select();
          setPackedUrlStatus("Presse-papiers bloqué par le navigateur : collez avec Cmd+V / Ctrl+V.", true);
          return;
        }
        try {
          const clipText = (await navigator.clipboard.readText()).trim();
          if (clipText) {
            packedUrlInput.value = clipText;
            packedUrlInput.focus();
            setPackedUrlStatus("", false);
            if (typeof showToast === "function") showToast("Lien collé depuis le presse-papiers.");
          } else {
            setPackedUrlStatus("Le presse-papiers est vide.", true);
          }
        } catch (_) {
          packedUrlInput.focus();
          packedUrlInput.select();
          setPackedUrlStatus("Autorisez l'accès au presse-papiers ou collez avec Cmd+V.", true);
        }
      });
    }
    if (packedUrlLoadBtn && packedUrlInput) {
      packedUrlLoadBtn.addEventListener("click", () => {
        importPackedVideoUrl(packedUrlInput.value);
      });
      packedUrlInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          importPackedVideoUrl(packedUrlInput.value);
        }
      });
    }
    bindDropAndBrowse(skyDrop, skyBrowse, skyInput, (files) => {
      for (let i = 0; i < files.length; i++) importSkyFile(files[i]);
    });

    if (overlay) {
      const accHeaders = overlay.querySelectorAll(".lib-acc-header");
      for (let i = 0; i < accHeaders.length; i++) {
        const hdr = accHeaders[i];
        hdr.addEventListener("click", () => {
          const item = hdr.parentElement;
          if (!item || !item.parentElement) return;
          const willOpen = !item.classList.contains("open");
          const siblings = item.parentElement.children;
          for (let j = 0; j < siblings.length; j++) {
            const sib = siblings[j];
            if (!sib.classList || (!sib.classList.contains("lib-acc") && !sib.classList.contains("lib-acc-sub"))) {
              continue;
            }
            if (sib !== item || !willOpen) {
              sib.classList.remove("open");
              const sibHeaders = sib.querySelectorAll(".lib-acc-header");
              for (let k = 0; k < sibHeaders.length; k++) {
                sibHeaders[k].setAttribute("aria-expanded", "false");
              }
              const nestedSubs = sib.querySelectorAll(".lib-acc-sub.open");
              for (let k = 0; k < nestedSubs.length; k++) {
                nestedSubs[k].classList.remove("open");
              }
            }
          }
          if (willOpen) {
            item.classList.add("open");
            hdr.setAttribute("aria-expanded", "true");
          }
        });
      }
    }

    if (upackAlphaSlider) {
      upackAlphaSlider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(1, Number(upackAlphaSlider.value)));
        if (renderer && renderer.state) {
          renderer.state.wallAlpha = Number.isFinite(val) ? val : 0.15;
        }
        if (upackAlphaVal) upackAlphaVal.textContent = Math.round((Number.isFinite(val) ? val : 0.15) * 100) + "%";
        if (settings) {
          if (typeof settings.syncUi === "function") settings.syncUi();
          if (typeof settings.savePrefsNow === "function") settings.savePrefsNow();
        }
      });
    }

    if (skySeamJarBackToggle) {
      skySeamJarBackToggle.addEventListener("change", () => {
        const on = Boolean(skySeamJarBackToggle.checked);
        if (renderer) {
          if (typeof renderer.setSkySeamJarBack === "function") {
            renderer.setSkySeamJarBack(on);
          } else if (renderer.state) {
            renderer.state.skySeamJarBack = on;
          }
        }
        if (settings) {
          if (typeof settings.syncUi === "function") settings.syncUi();
          if (typeof settings.savePrefsNow === "function") settings.savePrefsNow();
        }
      });
    }

    if (skyAlphaSlider) {
      skyAlphaSlider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(1, Number(skyAlphaSlider.value)));
        const safeVal = Number.isFinite(val) ? val : 1.0;
        if (renderer && renderer.state) {
          renderer.state.skyAlpha = safeVal;
          renderer.state.showSkySphere = safeVal > 0.001;
        }
        if (skyAlphaVal) skyAlphaVal.textContent = Math.round(safeVal * 100) + "%";
        if (settings) {
          if (typeof settings.syncUi === "function") settings.syncUi();
          if (typeof settings.savePrefsNow === "function") settings.savePrefsNow();
        }
      });
    }

    if (skySeamJarBackToggle) {
      skySeamJarBackToggle.addEventListener("change", () => {
        const on = Boolean(skySeamJarBackToggle.checked);
        if (renderer) {
          if (typeof renderer.setSkySeamJarBack === "function") {
            renderer.setSkySeamJarBack(on);
          } else if (renderer.state) {
            renderer.state.skySeamJarBack = on;
          }
        }
        if (settings) {
          if (typeof settings.syncUi === "function") settings.syncUi();
          if (typeof settings.savePrefsNow === "function") settings.savePrefsNow();
        }
      });
    }

    if (brume) {
      if (brumeEnabledEl) {
        brumeEnabledEl.addEventListener("change", () => {
          brume.setParam("enabled", Boolean(brumeEnabledEl.checked));
          syncBrumeUi();
        });
      }
      if (brumeCloudBwEl) {
        brumeCloudBwEl.addEventListener("change", () => {
          brume.setParam("useCloudBw", Boolean(brumeCloudBwEl.checked));
          if (typeof applyActiveSkyTexture === "function") {
            applyActiveSkyTexture();
          }
          syncBrumeUi();
        });
      }
      if (brumeResEl) {
        brumeResEl.addEventListener("change", () => {
          brume.setParam("resolution", brumeResEl.value);
          syncBrumeUi();
        });
      }
      if (brumeViscSlider) {
        brumeViscSlider.addEventListener("input", () => {
          brume.setParam("viscosityDamping", Number(brumeViscSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeReturnSlider) {
        brumeReturnSlider.addEventListener("input", () => {
          brume.setParam("returnSpeed", Number(brumeReturnSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeDistortSlider) {
        brumeDistortSlider.addEventListener("input", () => {
          brume.setParam("distortionScale", Number(brumeDistortSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeForceSlider) {
        brumeForceSlider.addEventListener("input", () => {
          brume.setParam("forcePower", Number(brumeForceSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeRadiusSlider) {
        brumeRadiusSlider.addEventListener("input", () => {
          brume.setParam("brushRadius", Number(brumeRadiusSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeCurlSlider) {
        brumeCurlSlider.addEventListener("input", () => {
          brume.setParam("curlIntensity", Number(brumeCurlSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeIterSlider) {
        brumeIterSlider.addEventListener("input", () => {
          brume.setParam("solverIterations", Number(brumeIterSlider.value));
          syncBrumeUi();
        });
      }
      if (brumeAutoTurbEl) {
        brumeAutoTurbEl.addEventListener("change", () => {
          brume.setParam("autoTurbulence", Boolean(brumeAutoTurbEl.checked));
          syncBrumeUi();
        });
      }
      if (brumeTurbSpeedSlider) {
        brumeTurbSpeedSlider.addEventListener("input", () => {
          brume.setParam("turbulenceSpeed", Number(brumeTurbSpeedSlider.value));
          syncBrumeUi();
        });
      }
      if (brumePulseBtn) {
        brumePulseBtn.addEventListener("click", () => {
          brume.pulse();
        });
      }
      if (brumeResetBtn) {
        brumeResetBtn.addEventListener("click", () => {
          brume.reset();
        });
      }
    }

    if (patchCloudBwEl && brume) {
      patchCloudBwEl.addEventListener("change", () => {
        brume.setParam("useCloudBw", Boolean(patchCloudBwEl.checked));
        if (typeof applyActiveSkyTexture === "function") {
          applyActiveSkyTexture();
        }
        syncBrumeUi();
      });
    }

    if (brumePatch) {
      if (patchEnabledEl) {
        patchEnabledEl.addEventListener("change", () => {
          brumePatch.setParam("enabled", Boolean(patchEnabledEl.checked));
          syncBrumeUi();
        });
      }
      if (patchResEl) {
        patchResEl.addEventListener("change", () => {
          brumePatch.setParam("resolution", patchResEl.value);
          syncBrumeUi();
        });
      }
      if (patchViscSlider) {
        patchViscSlider.addEventListener("input", () => {
          brumePatch.setParam("viscosityDamping", Number(patchViscSlider.value));
          syncBrumeUi();
        });
      }
      if (patchReturnSlider) {
        patchReturnSlider.addEventListener("input", () => {
          brumePatch.setParam("returnSpeed", Number(patchReturnSlider.value));
          syncBrumeUi();
        });
      }
      if (patchForceSlider) {
        patchForceSlider.addEventListener("input", () => {
          brumePatch.setParam("forcePower", Number(patchForceSlider.value));
          syncBrumeUi();
        });
      }
      if (patchRadiusSlider) {
        patchRadiusSlider.addEventListener("input", () => {
          brumePatch.setParam("brushRadius", Number(patchRadiusSlider.value));
          syncBrumeUi();
        });
      }
      if (patchVortSlider) {
        patchVortSlider.addEventListener("input", () => {
          brumePatch.setParam("vorticity", Number(patchVortSlider.value));
          syncBrumeUi();
        });
      }
      if (patchIterSlider) {
        patchIterSlider.addEventListener("input", () => {
          brumePatch.setParam("solverIterations", Number(patchIterSlider.value));
          syncBrumeUi();
        });
      }
      if (patchAutoTurbEl) {
        patchAutoTurbEl.addEventListener("change", () => {
          brumePatch.setParam("autoTurbulence", Boolean(patchAutoTurbEl.checked));
          syncBrumeUi();
        });
      }
      if (patchTurbSpeedSlider) {
        patchTurbSpeedSlider.addEventListener("input", () => {
          brumePatch.setParam("turbulenceSpeed", Number(patchTurbSpeedSlider.value));
          syncBrumeUi();
        });
      }
      if (patchPulseBtn) {
        patchPulseBtn.addEventListener("click", () => {
          brumePatch.pulse();
        });
      }
      if (patchResetBtn) {
        patchResetBtn.addEventListener("click", () => {
          brumePatch.reset();
        });
      }
    }

    if (rippleCloudBwEl && brume) {
      rippleCloudBwEl.addEventListener("change", () => {
        brume.setParam("useCloudBw", Boolean(rippleCloudBwEl.checked));
        if (typeof applyActiveSkyTexture === "function") {
          applyActiveSkyTexture();
        }
        syncBrumeUi();
      });
    }

    if (ripple) {
      if (rippleEnabledEl) {
        rippleEnabledEl.addEventListener("change", () => {
          ripple.setParam("enabled", Boolean(rippleEnabledEl.checked));
          syncBrumeUi();
        });
      }
      if (rippleSpeedSlider) {
        rippleSpeedSlider.addEventListener("input", () => {
          ripple.setParam("speed", Number(rippleSpeedSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleFreqSlider) {
        rippleFreqSlider.addEventListener("input", () => {
          ripple.setParam("frequency", Number(rippleFreqSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleWidthSlider) {
        rippleWidthSlider.addEventListener("input", () => {
          ripple.setParam("width", Number(rippleWidthSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleStrengthSlider) {
        rippleStrengthSlider.addEventListener("input", () => {
          ripple.setParam("strength", Number(rippleStrengthSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleDecaySlider) {
        rippleDecaySlider.addEventListener("input", () => {
          ripple.setParam("decay", Number(rippleDecaySlider.value));
          syncBrumeUi();
        });
      }
      if (rippleLifeSlider) {
        rippleLifeSlider.addEventListener("input", () => {
          ripple.setParam("maxLife", Number(rippleLifeSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleCrestSlider) {
        rippleCrestSlider.addEventListener("input", () => {
          ripple.setParam("crestLight", Number(rippleCrestSlider.value));
          syncBrumeUi();
        });
      }
      if (rippleDragEmitEl) {
        rippleDragEmitEl.addEventListener("change", () => {
          ripple.setParam("dragEmit", Boolean(rippleDragEmitEl.checked));
          syncBrumeUi();
        });
      }
      if (rippleAutoEl) {
        rippleAutoEl.addEventListener("change", () => {
          ripple.setParam("autoRipples", Boolean(rippleAutoEl.checked));
          syncBrumeUi();
        });
      }
      if (rippleAutoRateSlider) {
        rippleAutoRateSlider.addEventListener("input", () => {
          ripple.setParam("autoRate", Number(rippleAutoRateSlider.value));
          syncBrumeUi();
        });
      }
      if (ripplePulseBtn) {
        ripplePulseBtn.addEventListener("click", () => {
          ripple.pulse();
        });
      }
      if (rippleResetBtn) {
        rippleResetBtn.addEventListener("click", () => {
          ripple.reset();
        });
      }
    }

    const COMP_DESCRIPTIONS = {
      simple: "Ratio fixe R / 1.28 m pour compenser la distance de la sphère.",
      exact: "Échelle dynamique R / d_mur(dir) : taille identique partout à l'export uPack.",
      sans: "Aucune compensation (taille 3D réelle à la surface de la sphère)."
    };

    function bindSupportAndComp(prefix, api, syncExtra) {
      const supportEl = document.getElementById(prefix + "-support");
      const compWrapEl = document.getElementById(prefix + "-comp-wrap");
      const compEl = document.getElementById(prefix + "-comp");
      const compInfoEl = document.getElementById(prefix + "-comp-info");

      function syncSupportUi() {
        const p = api.params;
        const isSky = p.support === "sky";
        if (supportEl) supportEl.value = isSky ? "sky" : "scene";
        if (compWrapEl) compWrapEl.classList.toggle("lib-sub-hidden", !isSky);
        if (compEl) compEl.value = String(p.compensation || "simple");
        if (compInfoEl) {
          compInfoEl.textContent = COMP_DESCRIPTIONS[p.compensation || "simple"] || COMP_DESCRIPTIONS.simple;
        }
      }

      if (supportEl) {
        supportEl.addEventListener("change", () => {
          api.setParam("support", supportEl.value);
          syncSupportUi();
          if (syncExtra) syncExtra();
        });
      }
      if (compEl) {
        compEl.addEventListener("change", () => {
          api.setParam("compensation", compEl.value);
          syncSupportUi();
          if (syncExtra) syncExtra();
        });
      }
      return syncSupportUi;
    }

    function bindColliderControls(api) {
      if (!api || !api.params) return;
      const visibleEl = document.getElementById("collider-visible");
      const opacityEl = document.getElementById("collider-opacity");
      const opacityVal = document.getElementById("collider-opacity-val");
      const colorEl = document.getElementById("collider-color");
      const editModeEl = document.getElementById("collider-edit-mode");
      const toolEl = document.getElementById("collider-tool");
      const brushEl = document.getElementById("collider-brush-size");
      const brushVal = document.getElementById("collider-brush-size-val");
      const clearBtn = document.getElementById("collider-clear-btn");
      const invertBtn = document.getElementById("collider-invert-btn");
      const extSrcEl = document.getElementById("collider-extract-source");
      const extThreshEl = document.getElementById("collider-extract-thresh");
      const extThreshVal = document.getElementById("collider-extract-thresh-val");
      const extThickEl = document.getElementById("collider-extract-thick");
      const extThickVal = document.getElementById("collider-extract-thick-val");
      const extractBtn = document.getElementById("collider-extract-btn");
      const ioFmtEl = document.getElementById("collider-io-format");
      const fileInputEl = document.getElementById("collider-file-input");
      const loadBtn = document.getElementById("collider-load-btn");
      const saveBtn = document.getElementById("collider-save-btn");

      function syncUi() {
        const p = api.params;
        if (visibleEl) visibleEl.checked = Boolean(p.visible);
        if (opacityEl) opacityEl.value = p.opacity.toFixed(2);
        if (opacityVal) opacityVal.textContent = Math.round(p.opacity * 100) + "%";
        if (colorEl) colorEl.value = p.color;
        if (editModeEl) editModeEl.checked = Boolean(p.editMode);
        if (toolEl) toolEl.value = p.tool === "erase" ? "erase" : "brush";
        if (brushEl) brushEl.value = p.brushRadius.toFixed(2);
        if (brushVal) brushVal.textContent = Math.round(p.brushRadius * 100) + " cm";
        if (extSrcEl) extSrcEl.value = p.extractSource || "auto";
        if (extThreshEl) extThreshEl.value = String(Math.round(p.extractThreshold));
        if (extThreshVal) extThreshVal.textContent = String(Math.round(p.extractThreshold));
        if (extThickEl) extThickEl.value = String(Math.round(p.extractThickness));
        if (extThickVal) extThickVal.textContent = Math.round(p.extractThickness) + " px";
        if (ioFmtEl) ioFmtEl.value = p.ioFormat || "auto";
        syncActiveBadges();
      }

      if (visibleEl) {
        visibleEl.addEventListener("change", () => {
          api.setParam("visible", Boolean(visibleEl.checked));
          syncUi();
        });
      }
      if (opacityEl) {
        opacityEl.addEventListener("input", () => {
          api.setParam("opacity", Number(opacityEl.value));
          syncUi();
        });
      }
      if (colorEl) {
        colorEl.addEventListener("input", () => {
          api.setParam("color", colorEl.value);
        });
      }
      if (editModeEl) {
        editModeEl.addEventListener("change", () => {
          api.setParam("editMode", Boolean(editModeEl.checked));
          syncUi();
        });
      }
      if (toolEl) {
        toolEl.addEventListener("change", () => {
          api.setParam("tool", toolEl.value);
          syncUi();
        });
      }
      if (brushEl) {
        brushEl.addEventListener("input", () => {
          api.setParam("brushRadius", Number(brushEl.value));
          syncUi();
        });
      }
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          api.clear();
          syncUi();
        });
      }
      if (invertBtn) {
        invertBtn.addEventListener("click", () => {
          api.invert();
          syncUi();
        });
      }
      if (extSrcEl) {
        extSrcEl.addEventListener("change", () => {
          api.setParam("extractSource", extSrcEl.value);
        });
      }
      if (extThreshEl) {
        extThreshEl.addEventListener("input", () => {
          api.setParam("extractThreshold", Number(extThreshEl.value));
          syncUi();
        });
      }
      if (extThickEl) {
        extThickEl.addEventListener("input", () => {
          api.setParam("extractThickness", Number(extThickEl.value));
          syncUi();
        });
      }
      if (extractBtn) {
        extractBtn.addEventListener("click", () => {
          api.extractFromActiveTexture();
          syncUi();
        });
      }
      if (ioFmtEl) {
        ioFmtEl.addEventListener("change", () => {
          api.setParam("ioFormat", ioFmtEl.value);
        });
      }
      if (loadBtn && fileInputEl) {
        loadBtn.addEventListener("click", () => fileInputEl.click());
        fileInputEl.addEventListener("change", async () => {
          const f = fileInputEl.files && fileInputEl.files[0];
          fileInputEl.value = "";
          if (f) {
            await api.loadFromFile(f);
            syncUi();
          }
        });
      }
      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          api.savePng();
        });
      }
      syncUi();
    }

    function bindUnifiedBebeteControls(api) {
      if (!api || !api.params) return;
      const prefix = "bebete";
      const enabledEl = document.getElementById(prefix + "-enabled");
      const typeEl = document.getElementById(prefix + "-type");
      const avoidEl = document.getElementById(prefix + "-avoid-colliders");
      const countSlider = document.getElementById(prefix + "-count");
      const countVal = document.getElementById(prefix + "-count-val");
      const sizeSlider = document.getElementById(prefix + "-size");
      const sizeVal = document.getElementById(prefix + "-size-val");
      const speedSlider = document.getElementById(prefix + "-speed");
      const speedVal = document.getElementById(prefix + "-speed-val");
      const stepSlider = document.getElementById(prefix + "-step");
      const stepVal = document.getElementById(prefix + "-step-val");
      const undulSlider = document.getElementById(prefix + "-undulation");
      const undulVal = document.getElementById(prefix + "-undulation-val");
      const colorEl = document.getElementById(prefix + "-color");
      const clickModeEl = document.getElementById(prefix + "-click-mode");
      const feedbackEl = document.getElementById(prefix + "-feedback");
      const feedbackKeepEl = document.getElementById(prefix + "-feedback-keep");
      const recenterBtn = document.getElementById(prefix + "-recenter-btn");
      const resetBtn = document.getElementById(prefix + "-reset-btn");

      let syncSupport = null;
      function syncUi() {
        const p = api.params;
        if (syncSupport) syncSupport();
        if (enabledEl) enabledEl.checked = Boolean(p.enabled);
        if (typeEl) typeEl.value = String(p.creatureType || "lizard");
        if (avoidEl) avoidEl.checked = Boolean(p.avoidColliders);
        if (countSlider) countSlider.value = String(Math.round(p.count));
        if (countVal) countVal.textContent = String(Math.round(p.count));
        if (sizeSlider) sizeSlider.value = p.size.toFixed(2);
        if (sizeVal) sizeVal.textContent = p.size.toFixed(2) + "x";
        if (speedSlider) speedSlider.value = p.speed.toFixed(2);
        if (speedVal) speedVal.textContent = p.speed.toFixed(2);
        if (stepSlider) stepSlider.value = p.stepScale.toFixed(2);
        if (stepVal) stepVal.textContent = p.stepScale.toFixed(2) + "x";
        if (undulSlider) undulSlider.value = p.undulation.toFixed(2);
        if (undulVal) undulVal.textContent = p.undulation.toFixed(2);
        if (colorEl) colorEl.value = p.color;
        if (clickModeEl) clickModeEl.value = String(p.clickMode || "proche");
        if (feedbackEl) feedbackEl.checked = p.showClickFeedback !== false;
        if (feedbackKeepEl) feedbackKeepEl.checked = Boolean(p.persistFeedback);
        syncActiveBadges();
      }
      syncSupport = bindSupportAndComp(prefix, api, syncUi);

      if (enabledEl) enabledEl.addEventListener("change", () => { api.setParam("enabled", Boolean(enabledEl.checked)); syncUi(); });
      if (typeEl) typeEl.addEventListener("change", () => { api.setParam("creatureType", typeEl.value); syncUi(); });
      if (avoidEl) avoidEl.addEventListener("change", () => { api.setParam("avoidColliders", Boolean(avoidEl.checked)); syncUi(); });
      if (countSlider) countSlider.addEventListener("input", () => { api.setParam("count", Number(countSlider.value)); syncUi(); });
      if (sizeSlider) sizeSlider.addEventListener("input", () => { api.setParam("size", Number(sizeSlider.value)); syncUi(); });
      if (speedSlider) speedSlider.addEventListener("input", () => { api.setParam("speed", Number(speedSlider.value)); syncUi(); });
      if (stepSlider) stepSlider.addEventListener("input", () => { api.setParam("stepScale", Number(stepSlider.value)); syncUi(); });
      if (undulSlider) undulSlider.addEventListener("input", () => { api.setParam("undulation", Number(undulSlider.value)); syncUi(); });
      if (colorEl) colorEl.addEventListener("input", () => { api.setParam("color", colorEl.value); });
      if (clickModeEl) clickModeEl.addEventListener("change", () => { api.setParam("clickMode", clickModeEl.value); syncUi(); });
      if (feedbackEl) feedbackEl.addEventListener("change", () => { api.setParam("showClickFeedback", Boolean(feedbackEl.checked)); syncUi(); });
      if (feedbackKeepEl) feedbackKeepEl.addEventListener("change", () => { api.setParam("persistFeedback", Boolean(feedbackKeepEl.checked)); syncUi(); });
      if (recenterBtn) recenterBtn.addEventListener("click", () => { api.recenter(); });
      if (resetBtn) resetBtn.addEventListener("click", () => { api.reset(); syncUi(); });
      syncUi();
    }

    function bindKaniControls(api) {
      if (!api || !api.params) return;
      const prefix = "kani";
      const enabledEl = document.getElementById(prefix + "-enabled");
      const limbModeEl = document.getElementById(prefix + "-limb-mode");
      const colliderStatusEl = document.getElementById(prefix + "-collider-status");
      const openColliderBtn = document.getElementById(prefix + "-open-collider-btn");
      const countSlider = document.getElementById(prefix + "-count");
      const countVal = document.getElementById(prefix + "-count-val");
      const sizeSlider = document.getElementById(prefix + "-size");
      const sizeVal = document.getElementById(prefix + "-size-val");
      const speedSlider = document.getElementById(prefix + "-speed");
      const speedVal = document.getElementById(prefix + "-speed-val");
      const reachSlider = document.getElementById(prefix + "-reach");
      const reachVal = document.getElementById(prefix + "-reach-val");
      const colorEl = document.getElementById(prefix + "-color");
      const clickModeEl = document.getElementById(prefix + "-click-mode");
      const feedbackEl = document.getElementById(prefix + "-feedback");
      const recenterBtn = document.getElementById(prefix + "-recenter-btn");
      const resetBtn = document.getElementById(prefix + "-reset-btn");

      let lastStatusText = "";
      let lastStatusCls = "";
      let lastBtnHidden = null;

      function syncColliderStatus() {
        if (!colliderStatusEl) return;
        const stats = typeof api.getColliderStats === "function"
          ? api.getColliderStats()
          : {
              hasCollider: Boolean(collider && typeof collider.hasAnyCollider === "function" && collider.hasAnyCollider()),
              solidPixels: 0,
              groundedLegs: 0,
              totalLegs: 8
            };
        const limbWord = api.params.limbMode === "tentacules" ? "tentacules" : "pattes";
        let text = "";
        let cls = "kani-collider-status ";
        let hideBtn = true;

        if (!stats.hasCollider) {
          cls += "is-warning";
          text = "⚠ Aucun collider détecté — les " + limbWord + " restent repliées. Peignez ou extrayez un masque dans Pass › Collider.";
          hideBtn = false;
        } else if (api.params.enabled) {
          if (stats.groundedLegs > 0) {
            cls += "is-ok";
            text = "✓ Collider actif — " + stats.groundedLegs + " / " + stats.totalLegs + " " + limbWord + " ancrées sur collider.";
          } else {
            cls += "is-info";
            text = "Collider actif — 0 / " + stats.totalLegs + " " + limbWord + " à portée. Approchez Kani d'un collider ou augmentez la portée.";
          }
        } else {
          cls += "is-ok";
          text = "✓ Collider détecté — prêt pour ancrer les " + limbWord + ".";
        }

        if (text !== lastStatusText) {
          colliderStatusEl.textContent = text;
          lastStatusText = text;
        }
        if (cls !== lastStatusCls) {
          colliderStatusEl.className = cls;
          lastStatusCls = cls;
        }
        if (openColliderBtn && hideBtn !== lastBtnHidden) {
          openColliderBtn.hidden = hideBtn;
          lastBtnHidden = hideBtn;
        }
      }

      let syncSupport = null;
      function syncUi() {
        const p = api.params;
        if (syncSupport) syncSupport();
        if (enabledEl) enabledEl.checked = Boolean(p.enabled);
        if (limbModeEl) limbModeEl.value = String(p.limbMode || "pattes");
        if (countSlider) countSlider.value = String(Math.round(p.count));
        if (countVal) countVal.textContent = String(Math.round(p.count));
        if (sizeSlider) sizeSlider.value = p.size.toFixed(2);
        if (sizeVal) sizeVal.textContent = p.size.toFixed(2) + "x";
        if (speedSlider) speedSlider.value = p.speed.toFixed(2);
        if (speedVal) speedVal.textContent = p.speed.toFixed(2);
        if (reachSlider) reachSlider.value = p.legReach.toFixed(2);
        if (reachVal) reachVal.textContent = Math.round(p.legReach * 100) + " cm";
        if (colorEl) colorEl.value = p.color;
        if (clickModeEl) clickModeEl.value = String(p.clickMode || "proche");
        if (feedbackEl) feedbackEl.checked = p.showClickFeedback !== false;
        syncColliderStatus();
        syncActiveBadges();
      }
      syncSupport = bindSupportAndComp(prefix, api, syncUi);

      if (enabledEl) {
        enabledEl.addEventListener("change", () => {
          const on = Boolean(enabledEl.checked);
          api.setParam("enabled", on);
          if (on) {
            const hasCol = Boolean(collider && typeof collider.hasAnyCollider === "function" && collider.hasAnyCollider());
            if (!hasCol && typeof showToast === "function") {
              showToast("Aucun collider actif : créez un collider dans Pass › Collider pour que Kani pose ses membres.");
            }
          }
          syncUi();
        });
      }
      if (limbModeEl) limbModeEl.addEventListener("change", () => { api.setParam("limbMode", limbModeEl.value); syncUi(); });
      if (openColliderBtn) {
        openColliderBtn.addEventListener("click", () => {
          if (!overlay) return;
          const passCat = overlay.querySelector(".lib-acc-cat-pass");
          if (passCat) {
            const passHdr = passCat.querySelector(":scope > .lib-acc-header");
            if (passHdr && !passCat.classList.contains("open")) {
              passHdr.click();
            }
            const colSub = passCat.querySelector(".lib-acc-sub");
            if (colSub) {
              const colHdr = colSub.querySelector(":scope > .lib-acc-header");
              if (colHdr && !colSub.classList.contains("open")) {
                colHdr.click();
              }
              colSub.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          }
        });
      }
      if (countSlider) countSlider.addEventListener("input", () => { api.setParam("count", Number(countSlider.value)); syncUi(); });
      if (sizeSlider) sizeSlider.addEventListener("input", () => { api.setParam("size", Number(sizeSlider.value)); syncUi(); });
      if (speedSlider) speedSlider.addEventListener("input", () => { api.setParam("speed", Number(speedSlider.value)); syncUi(); });
      if (reachSlider) reachSlider.addEventListener("input", () => { api.setParam("legReach", Number(reachSlider.value)); syncUi(); });
      if (colorEl) colorEl.addEventListener("input", () => { api.setParam("color", colorEl.value); });
      if (clickModeEl) clickModeEl.addEventListener("change", () => { api.setParam("clickMode", clickModeEl.value); syncUi(); });
      if (feedbackEl) feedbackEl.addEventListener("change", () => { api.setParam("showClickFeedback", Boolean(feedbackEl.checked)); syncUi(); });
      if (recenterBtn) recenterBtn.addEventListener("click", () => { api.recenter(); syncColliderStatus(); });
      if (resetBtn) resetBtn.addEventListener("click", () => { api.reset(); syncUi(); });
      if (collider && typeof collider.onChange === "function") {
        collider.onChange(syncColliderStatus);
      }
      setInterval(() => {
        if (overlay && overlay.classList.contains("open")) {
          syncColliderStatus();
        }
      }, 350);
      syncUi();
    }

    function bindSauteurControls(api) {
      if (!api || !api.params) return;
      const prefix = "sauteur";
      const enabledEl = document.getElementById(prefix + "-enabled");
      const countSlider = document.getElementById(prefix + "-count");
      const countVal = document.getElementById(prefix + "-count-val");
      const sizeSlider = document.getElementById(prefix + "-size");
      const sizeVal = document.getElementById(prefix + "-size-val");
      const gravSlider = document.getElementById(prefix + "-gravity");
      const gravVal = document.getElementById(prefix + "-gravity-val");
      const jumpSlider = document.getElementById(prefix + "-jump");
      const jumpVal = document.getElementById(prefix + "-jump-val");
      const colorEl = document.getElementById(prefix + "-color");
      const clickModeEl = document.getElementById(prefix + "-click-mode");
      const resetBtn = document.getElementById(prefix + "-reset-btn");

      let syncSupport = null;
      function syncUi() {
        const p = api.params;
        if (syncSupport) syncSupport();
        if (enabledEl) enabledEl.checked = Boolean(p.enabled);
        if (countSlider) countSlider.value = String(Math.round(p.count));
        if (countVal) countVal.textContent = String(Math.round(p.count));
        if (sizeSlider) sizeSlider.value = p.size.toFixed(2);
        if (sizeVal) sizeVal.textContent = p.size.toFixed(2) + "x";
        if (gravSlider) gravSlider.value = p.gravity.toFixed(2);
        if (gravVal) gravVal.textContent = p.gravity.toFixed(2) + "x";
        if (jumpSlider) jumpSlider.value = p.jumpPower.toFixed(2);
        if (jumpVal) jumpVal.textContent = p.jumpPower.toFixed(2) + "x";
        if (colorEl) colorEl.value = p.color;
        if (clickModeEl) clickModeEl.value = String(p.clickMode || "impulsion");
        syncActiveBadges();
      }
      syncSupport = bindSupportAndComp(prefix, api, syncUi);

      if (enabledEl) enabledEl.addEventListener("change", () => { api.setParam("enabled", Boolean(enabledEl.checked)); syncUi(); });
      if (countSlider) countSlider.addEventListener("input", () => { api.setParam("count", Number(countSlider.value)); syncUi(); });
      if (sizeSlider) sizeSlider.addEventListener("input", () => { api.setParam("size", Number(sizeSlider.value)); syncUi(); });
      if (gravSlider) gravSlider.addEventListener("input", () => { api.setParam("gravity", Number(gravSlider.value)); syncUi(); });
      if (jumpSlider) jumpSlider.addEventListener("input", () => { api.setParam("jumpPower", Number(jumpSlider.value)); syncUi(); });
      if (colorEl) colorEl.addEventListener("input", () => { api.setParam("color", colorEl.value); });
      if (clickModeEl) clickModeEl.addEventListener("change", () => { api.setParam("clickMode", clickModeEl.value); syncUi(); });
      if (resetBtn) resetBtn.addEventListener("click", () => { api.reset(); syncUi(); });
      syncUi();
    }

    function bindPoulpeControls(api) {
      if (!api || !api.params) return;
      const prefix = "poulpe";
      const enabledEl = document.getElementById(prefix + "-enabled");
      const avoidEl = document.getElementById(prefix + "-avoid-colliders");
      const countSlider = document.getElementById(prefix + "-count");
      const countVal = document.getElementById(prefix + "-count-val");
      const sizeSlider = document.getElementById(prefix + "-size");
      const sizeVal = document.getElementById(prefix + "-size-val");
      const speedSlider = document.getElementById(prefix + "-speed");
      const speedVal = document.getElementById(prefix + "-speed-val");
      const undulSlider = document.getElementById(prefix + "-undulation");
      const undulVal = document.getElementById(prefix + "-undulation-val");
      const colorEl = document.getElementById(prefix + "-color");
      const clickModeEl = document.getElementById(prefix + "-click-mode");
      const feedbackEl = document.getElementById(prefix + "-feedback");
      const recenterBtn = document.getElementById(prefix + "-recenter-btn");
      const resetBtn = document.getElementById(prefix + "-reset-btn");

      let syncSupport = null;
      function syncUi() {
        const p = api.params;
        if (syncSupport) syncSupport();
        if (enabledEl) enabledEl.checked = Boolean(p.enabled);
        if (avoidEl) avoidEl.checked = Boolean(p.avoidColliders);
        if (countSlider) countSlider.value = String(Math.round(p.count));
        if (countVal) countVal.textContent = String(Math.round(p.count));
        if (sizeSlider) sizeSlider.value = p.size.toFixed(2);
        if (sizeVal) sizeVal.textContent = p.size.toFixed(2) + "x";
        if (speedSlider) speedSlider.value = p.speed.toFixed(2);
        if (speedVal) speedVal.textContent = p.speed.toFixed(2);
        if (undulSlider) undulSlider.value = p.undulation.toFixed(2);
        if (undulVal) undulVal.textContent = p.undulation.toFixed(2);
        if (colorEl) colorEl.value = p.color;
        if (clickModeEl) clickModeEl.value = String(p.clickMode || "proche");
        if (feedbackEl) feedbackEl.checked = p.showClickFeedback !== false;
        syncActiveBadges();
      }
      syncSupport = bindSupportAndComp(prefix, api, syncUi);

      if (enabledEl) enabledEl.addEventListener("change", () => { api.setParam("enabled", Boolean(enabledEl.checked)); syncUi(); });
      if (avoidEl) avoidEl.addEventListener("change", () => { api.setParam("avoidColliders", Boolean(avoidEl.checked)); syncUi(); });
      if (countSlider) countSlider.addEventListener("input", () => { api.setParam("count", Number(countSlider.value)); syncUi(); });
      if (sizeSlider) sizeSlider.addEventListener("input", () => { api.setParam("size", Number(sizeSlider.value)); syncUi(); });
      if (speedSlider) speedSlider.addEventListener("input", () => { api.setParam("speed", Number(speedSlider.value)); syncUi(); });
      if (undulSlider) undulSlider.addEventListener("input", () => { api.setParam("undulation", Number(undulSlider.value)); syncUi(); });
      if (colorEl) colorEl.addEventListener("input", () => { api.setParam("color", colorEl.value); });
      if (clickModeEl) clickModeEl.addEventListener("change", () => { api.setParam("clickMode", clickModeEl.value); syncUi(); });
      if (feedbackEl) feedbackEl.addEventListener("change", () => { api.setParam("showClickFeedback", Boolean(feedbackEl.checked)); syncUi(); });
      if (recenterBtn) recenterBtn.addEventListener("click", () => { api.recenter(); });
      if (resetBtn) resetBtn.addEventListener("click", () => { api.reset(); syncUi(); });
      syncUi();
    }

    bindColliderControls(collider);
    bindUnifiedBebeteControls(bebete);
    bindKaniControls(kani);
    bindSauteurControls(sauteur);
    bindPoulpeControls(poulpe);

    renderList(packedListEl, packedItems, activePackedId, applyPackedEntry, removePackedEntry);
    renderList(skyListEl, skyItems, activeSkyId, applySkyEntry, removeSkyEntry);
    syncOpacityUi();
    syncBrumeUi();
    syncActiveBadges();

    return {
      open,
      close,
      isOpen,
      importPackedFile,
      importSkyFile,
      syncOpacityUi,
      syncBrumeUi,
      syncActiveBadges
    };
  };
})();
