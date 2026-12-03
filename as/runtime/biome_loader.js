// Chargeur dynamique de générateurs de biomes (config/biomes/<id>.html) et pré-chargeurs UI.
(function () {
  const RT = (window.AssemblageRuntime = window.AssemblageRuntime || {});

  RT.hashFnv1a = function hashFnv1a(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16);
  };

  RT.registerBiomePreloader = function registerBiomePreloader(cfg = {}) {
    const id = String(cfg.id || "biome").replace(/[^a-z0-9_-]/gi, "-");
    const STYLE_ID = `${id}-loading-style`;
    const OVERLAY_ID = `${id}-loading-overlay`;
    const CARD_ID = `${id}-loading-card`;
    const ICON_ID = `${id}-loading-icon`;
    const TITLE_ID = `${id}-loading-title`;
    const MSG_ID = `${id}-loading-msg`;
    const STATUS_ID = `${id}-loading-status`;
    const PROG_WRAP_ID = `${id}-loading-prog-wrap`;
    const PROG_FILL_ID = `${id}-loading-prog-fill`;
    const PROG_PCT_ID = `${id}-loading-prog-pct`;

    const accentDefault = cfg.accent || "#38e0d1";
    const titleColor = cfg.titleColor || accentDefault;
    const zIndex = Number(cfg.zIndex ?? 960);
    const maxWidth = Math.max(460, Number(cfg.maxWidth ?? 460));
    const borderRadius = Math.max(22, Number(cfg.borderRadius ?? 22));
    const borderWidth = Math.max(3.5, Number(cfg.borderWidth ?? 3.5));
    const iconSize = Math.max(58, Number(cfg.iconSize ?? 44) + 14);
    const titleSize = Math.max(24, Number(cfg.titleSize ?? 19) + 5);
    const defaultStatus = cfg.defaultStatus || "Chargement…";
    const defaultDelayMs = Math.max(0, Number(cfg.defaultDelayMs ?? 0));
    const defaultMinVisibleMs = Math.max(0, Number(cfg.minVisibleMs ?? 380));
    const defaultShowProgress = Boolean(cfg.showProgress);
    const animated = cfg.animated !== false;
    const fadeOutMs = animated ? 180 : 0;

    let overlayEl = null;
    let cardEl = null;
    let iconEl = null;
    let titleEl = null;
    let msgEl = null;
    let statusEl = null;
    let progWrapEl = null;
    let progFillEl = null;
    let progPctEl = null;
    let delayTimer = null;
    let hideTimer = null;
    let fadeTimer = null;
    let active = false;
    let shownAt = 0;

    function clearTimers() {
      if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
    }

    function nowMs() {
      return (typeof performance !== "undefined" && typeof performance.now === "function")
        ? performance.now()
        : Date.now();
    }

    function ensureDom() {
      if (typeof document === "undefined" || !document.body) return false;
      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        const animOpen = animated ? `animation: ${id}LoadFadeIn 0.2s ease-out both;` : "";
        const animCard = animated ? `animation: ${id}LoadCardPop 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;` : "";
        const titleStyles = cfg.titleGradient
          ? `background: ${cfg.titleGradient}; -webkit-background-clip: text; -webkit-text-fill-color: transparent;`
          : `color: ${titleColor};`;
        const iconFilter = cfg.iconFilter || `drop-shadow(0 0 12px ${cfg.useCssAccentVar ? "var(--bl-accent)" : accentDefault})`;
        const spinnerBorderRight = cfg.spinnerBorderRight ? `border-right-color: ${cfg.spinnerBorderRight};` : "";
        const cardShadow = cfg.cardShadow || `0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(0, 0, 0, 0.25)`;
        const keyframesAnim = animated
          ? `@keyframes ${id}LoadFadeIn { from { opacity: 0; } to { opacity: 1; } }
             @keyframes ${id}LoadCardPop { 0% { opacity: 0; transform: translateY(16px) scale(0.94); } 100% { opacity: 1; transform: translateY(0) scale(1); } }`
          : "";
        const fadeTransition = fadeOutMs > 0 ? `transition: opacity ${fadeOutMs}ms ease;` : "";
        style.textContent = `
          #${OVERLAY_ID} {
            position: fixed; inset: 0; z-index: ${zIndex}; display: none;
            align-items: center; justify-content: center; padding: 20px;
            background: ${cfg.overlayBg || "rgba(10, 12, 22, 0.65)"};
            pointer-events: auto;
            opacity: 1;
            ${fadeTransition}
          }
          #${OVERLAY_ID}.open { display: flex; ${animOpen} }
          #${OVERLAY_ID}.closing { opacity: 0; pointer-events: none; animation: none; }
          #${CARD_ID} {
            --bl-accent: ${accentDefault};
            width: min(${maxWidth}px, 92vw);
            border-radius: 0;
            clip-path: var(--cut-panel, url(#paper-cut-panel));
            padding: 0 0 24px;
            overflow: hidden;
            background: ${cfg.cardBg || "linear-gradient(165deg, #16172a, #0c0d1a)"};
            border: ${borderWidth}px solid var(--paper-ink, #070611);
            border-top: 4px solid var(--bl-accent);
            border-right: 7px solid var(--paper-shadow, #020207);
            border-bottom: 9px solid var(--paper-shadow, #020207);
            box-shadow: none;
            color: ${cfg.textColor || "#f8fafc"};
            text-align: center;
            font-family: var(--paper-font, "Fredoka", "Nunito", system-ui, -apple-system, Segoe UI, Roboto, sans-serif);
            display: flex; flex-direction: column; align-items: center; gap: 0;
            ${animCard}
          }
          .${id}-postcard-banner {
            position: relative;
            width: 100%;
            height: 118px;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            border-bottom: 3px solid #161326;
            background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--bl-accent) 34%, transparent), rgba(10, 14, 28, 0.92));
          }
          .${id}-postcard-svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            display: block;
            pointer-events: none;
          }
          .${id}-postcard-body {
            width: 100%;
            padding: 20px 26px 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 14px;
          }
          #${ICON_ID} {
            position: relative;
            z-index: 2;
            width: 84px;
            height: 84px;
            border-radius: 0;
            clip-path: var(--cut-card-a, polygon(1.9% 1%, 98.8% 0%, 100% 98.1%, 0.7% 100%));
            border: 3px solid var(--paper-ink, #090713);
            border-right: 5px solid var(--paper-shadow, #06040e);
            border-bottom: 6px solid var(--paper-shadow, #06040e);
            background: #151428;
            box-shadow: none;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: ${iconSize}px;
            line-height: 1;
          }
          #${TITLE_ID} {
            font-size: ${titleSize}px;
            font-weight: ${cfg.titleWeight || 900};
            letter-spacing: ${cfg.titleLetterSpacing || "0.5px"};
            ${cfg.titleUppercase === false ? "" : "text-transform: uppercase;"}
            ${titleStyles}
          }
          #${MSG_ID} {
            font-size: ${Math.max(16, Number(cfg.msgSize || 16))}px;
            line-height: 1.5;
            color: ${cfg.msgColor || "rgba(240, 244, 255, 0.9)"};
            max-width: ${Math.max(390, Number(cfg.msgMaxWidth || 390))}px;
          }
          .${id}-loading-pill {
            margin-top: 2px; display: inline-flex; align-items: center; gap: 10px;
            padding: 7px 16px; border-radius: 999px;
            background: ${cfg.pillBg || "rgba(255, 255, 255, 0.14)"};
            border: 2px solid ${cfg.pillBorder || "rgba(255, 255, 255, 0.38)"};
            font-size: 14.5px; font-weight: 800;
            color: ${cfg.pillText || "#f8fafc"};
          }
          .${id}-loading-spinner {
            width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0;
            border: 2.5px solid ${cfg.spinnerTrack || "rgba(255, 255, 255, 0.25)"};
            border-top-color: ${cfg.spinnerColor || "var(--bl-accent)"};
            ${spinnerBorderRight}
            animation: ${id}LoadSpin 0.8s linear infinite;
          }
          #${PROG_WRAP_ID} {
            display: none;
            width: 100%;
            max-width: 360px;
            flex-direction: column;
            gap: 6px;
            margin-top: 2px;
          }
          #${PROG_WRAP_ID}.visible { display: flex; }
          .${id}-prog-track {
            width: 100%;
            height: 18px;
            border-radius: 999px;
            background: rgba(10, 14, 30, 0.82);
            border: 2.5px solid #161326;
            box-shadow: inset 0 3px 0 rgba(0, 0, 0, 0.35), 0 3px 0 #161326;
            overflow: hidden;
            position: relative;
          }
          #${PROG_FILL_ID} {
            height: 100%;
            width: 0%;
            border-radius: 999px;
            background: linear-gradient(90deg, var(--bl-accent), color-mix(in srgb, var(--bl-accent) 72%, #ffffff));
            box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.35);
            transition: width 0.12s ease-out;
          }
          #${PROG_PCT_ID} {
            font-size: 14px;
            font-weight: 900;
            letter-spacing: 0.4px;
            color: var(--bl-accent);
            font-variant-numeric: tabular-nums;
            text-shadow: 0 1.5px 0 #161326;
          }
          @keyframes ${id}LoadSpin { to { transform: rotate(360deg); } }
          ${keyframesAnim}
        `;
        (document.head || document.documentElement).appendChild(style);
      }

      overlayEl = document.getElementById(OVERLAY_ID);
      if (!overlayEl) {
        overlayEl = document.createElement("div");
        overlayEl.id = OVERLAY_ID;
        overlayEl.setAttribute("role", "status");
        overlayEl.setAttribute("aria-live", "polite");
        overlayEl.setAttribute("aria-labelledby", TITLE_ID);
        const msgHtml = cfg.message || cfg.useBiomeDescription ? `<div id="${MSG_ID}"></div>` : "";
        overlayEl.innerHTML = `
          <div id="${CARD_ID}">
            <div class="${id}-postcard-banner">
              <svg class="${id}-postcard-svg" viewBox="0 0 460 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <g opacity="0.28" fill="#ffffff">
                  <circle cx="54" cy="28" r="3" />
                  <circle cx="112" cy="52" r="2" />
                  <circle cx="148" cy="22" r="2.5" />
                  <circle cx="322" cy="24" r="2.5" />
                  <circle cx="378" cy="48" r="3" />
                  <circle cx="420" cy="26" r="2" />
                </g>
                <path d="M0 94 Q90 66 185 88 T360 80 T460 92 L460 118 L0 118 Z" fill="rgba(22, 19, 38, 0.52)" />
                <path d="M0 104 Q120 82 245 100 T460 94 L460 118 L0 118 Z" fill="rgba(22, 19, 38, 0.72)" />
              </svg>
              <div id="${ICON_ID}">${cfg.icon || "🌍"}</div>
            </div>
            <div class="${id}-postcard-body">
              <div id="${TITLE_ID}">${cfg.title || "Chargement"}</div>
              ${msgHtml}
              <div class="${id}-loading-pill">
                <span class="${id}-loading-spinner" aria-hidden="true"></span>
                <span id="${STATUS_ID}">${defaultStatus}</span>
              </div>
              <div id="${PROG_WRAP_ID}" class="${defaultShowProgress ? "visible" : ""}">
                <div class="${id}-prog-track">
                  <div id="${PROG_FILL_ID}"></div>
                </div>
                <div id="${PROG_PCT_ID}">0%</div>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(overlayEl);
      }
      cardEl = document.getElementById(CARD_ID);
      iconEl = document.getElementById(ICON_ID);
      titleEl = document.getElementById(TITLE_ID);
      msgEl = document.getElementById(MSG_ID);
      statusEl = document.getElementById(STATUS_ID);
      progWrapEl = document.getElementById(PROG_WRAP_ID);
      progFillEl = document.getElementById(PROG_FILL_ID);
      progPctEl = document.getElementById(PROG_PCT_ID);
      if (msgEl && cfg.message && !msgEl.textContent) msgEl.textContent = cfg.message;
      return true;
    }

    function waitFrame() {
      if (!overlayEl || !overlayEl.classList.contains("open")) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(fallbackTimer);
          resolve();
        };
        const fallbackTimer = setTimeout(finish, 80);
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            if (done) return;
            requestAnimationFrame(finish);
          });
        } else {
          setTimeout(finish, 0);
        }
      });
    }

    function openNow() {
      if (!overlayEl) return;
      overlayEl.classList.remove("closing");
      if (!overlayEl.classList.contains("open")) {
        shownAt = nowMs();
        overlayEl.classList.add("open");
      }
    }

    async function show(biomeObj, statusText, opts = {}) {
      if (!ensureDom()) return;
      clearTimers();
      active = true;
      if (cfg.dynamicFromBiome) {
        const accent = (biomeObj && typeof biomeObj.accentColor === "string" && biomeObj.accentColor.trim())
          ? biomeObj.accentColor.trim()
          : accentDefault;
        if (cardEl) cardEl.style.setProperty("--bl-accent", accent);
        if (iconEl) iconEl.textContent = (biomeObj && biomeObj.icon) ? String(biomeObj.icon) : (cfg.icon || "🌍");
        if (titleEl) {
          const bName = (biomeObj && (biomeObj.name || biomeObj.id)) ? String(biomeObj.name || biomeObj.id) : (cfg.title || "Chargement");
          titleEl.textContent = cfg.titlePrefix ? `${cfg.titlePrefix}${bName}` : bName;
        }
      }
      if (msgEl) {
        if (cfg.useBiomeDescription) {
          msgEl.textContent = (biomeObj && biomeObj.description) ? String(biomeObj.description) : (cfg.message || "");
        } else if (cfg.message) {
          msgEl.textContent = cfg.message;
        }
      }
      if (statusEl) statusEl.textContent = statusText || defaultStatus;
      if (progWrapEl) {
        const hasInitPct = opts && Number.isFinite(Number(opts.progress));
        const showProg = Boolean(defaultShowProgress || hasInitPct || (opts && opts.showProgress));
        progWrapEl.classList.toggle("visible", showProg);
        if (showProg) {
          const initPct = hasInitPct ? Math.max(0, Math.min(100, Math.round(Number(opts.progress)))) : 0;
          if (progFillEl) progFillEl.style.width = `${initPct}%`;
          if (progPctEl) progPctEl.textContent = `${initPct}%`;
        }
      }
      if (overlayEl.classList.contains("open")) {
        overlayEl.classList.remove("closing");
        if (!shownAt) shownAt = nowMs();
        await waitFrame();
        return;
      }
      const delayMs = Math.max(0, Number(opts.delayMs ?? defaultDelayMs));
      if (delayMs > 0) {
        delayTimer = setTimeout(() => {
          delayTimer = null;
          if (active && overlayEl) openNow();
        }, delayMs);
        return;
      }
      openNow();
      await waitFrame();
    }

    function setProgress(pct, statusText) {
      if (cfg.ensureOnUpdate && !ensureDom()) return;
      const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      if (progWrapEl) progWrapEl.classList.add("visible");
      if (progFillEl) progFillEl.style.width = `${clamped}%`;
      if (progPctEl) progPctEl.textContent = `${clamped}%`;
      if (statusEl && statusText) statusEl.textContent = String(statusText);
    }

    function update(statusText, pct) {
      if (cfg.ensureOnUpdate && !ensureDom()) return;
      if (statusEl && statusText) statusEl.textContent = String(statusText);
      if (pct !== undefined && pct !== null && Number.isFinite(Number(pct))) {
        setProgress(Number(pct));
      }
    }

    function hide(opts = {}) {
      active = false;
      clearTimers();
      if (!overlayEl || !overlayEl.classList.contains("open")) {
        shownAt = 0;
        if (overlayEl) overlayEl.classList.remove("open", "closing");
        return;
      }
      const immediate = Boolean(opts && opts.immediate);
      if (immediate) {
        overlayEl.classList.remove("open", "closing");
        shownAt = 0;
        return;
      }
      const minMs = Math.max(0, Number((opts && opts.minVisibleMs) ?? defaultMinVisibleMs));
      const elapsed = shownAt > 0 ? Math.max(0, nowMs() - shownAt) : minMs;
      const remaining = Math.max(0, minMs - elapsed);
      const startFade = () => {
        hideTimer = null;
        if (active || !overlayEl) return;
        if (fadeOutMs > 0) {
          overlayEl.classList.add("closing");
          fadeTimer = setTimeout(() => {
            fadeTimer = null;
            if (!active && overlayEl) {
              overlayEl.classList.remove("open", "closing");
              shownAt = 0;
            }
          }, fadeOutMs);
        } else {
          overlayEl.classList.remove("open", "closing");
          shownAt = 0;
        }
      };
      if (remaining > 0) {
        hideTimer = setTimeout(startFade, remaining);
      } else {
        startFade();
      }
    }

    const api = {
      show,
      update,
      setProgress,
      hide,
      waitFrame,
      isActive: () => active,
      isVisible: () => Boolean(overlayEl && overlayEl.classList.contains("open") && !overlayEl.classList.contains("closing")),
    };
    if (typeof window !== "undefined" && Array.isArray(cfg.keys) && cfg.keys.length > 0) {
      window.AssemblageBiomePreloaders = window.AssemblageBiomePreloaders || {};
      for (const k of cfg.keys) {
        if (k) window.AssemblageBiomePreloaders[String(k)] = api;
      }
    }
    return api;
  };

  RT.createBiomeLoader = function createBiomeLoader(deps) {
    const DEFAULT_BIOME_GENERATOR = deps.defaultGeneratorId || "biome_base";
    const getAssetBase = deps.getAssetBase || (() => "");
    const getActiveBiomeGeneratorId = deps.getActiveBiomeGeneratorId || (() => DEFAULT_BIOME_GENERATOR);

    window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
    const loadedBiomeGenHtmlHash = new Map();
    const loadedBiomeGenDeps = new Map();
    const loadingBiomeGenerators = new Map();

    function normalizeBiomeGeneratorId(raw) {
      let s = String(raw || "").trim().replace(/\\/g, "/");
      if (!s) return DEFAULT_BIOME_GENERATOR;
      s = s.replace(/^\/+/, "").replace(/^config\/biomes\//i, "").replace(/\.html?$/i, "").trim();
      return s || DEFAULT_BIOME_GENERATOR;
    }

    function getBiomeGeneratorUrl(genId) {
      const relPath = String(genId || DEFAULT_BIOME_GENERATOR)
        .split("/")
        .filter(Boolean)
        .map((seg) => encodeURIComponent(seg))
        .join("/");
      return `${getAssetBase()}config/biomes/${relPath}.html`;
    }

    function hashBiomeGenHtml(str) {
      return RT.hashFnv1a(str);
    }

    function resolveBiomeRelativeUrl(baseDir, rawSrc) {
      const clean = String(rawSrc || "").trim();
      if (!clean) return "";
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(clean) || clean.startsWith("//") || clean.startsWith("/")) return clean;
      const baseStr = String(baseDir || "");
      let prefix = "";
      let basePath = baseStr;
      const schemeMatch = baseStr.match(/^([a-z][a-z0-9+.-]*:\/\/[^/]*)(\/.*)?$/i);
      if (schemeMatch) {
        prefix = schemeMatch[1] + "/";
        basePath = (schemeMatch[2] || "/").slice(1);
      } else if (baseStr.startsWith("/")) {
        prefix = "/";
        basePath = baseStr.slice(1);
      }
      const parts = (basePath + clean).split("/");
      const resolved = [];
      for (const part of parts) {
        if (!part || part === ".") continue;
        if (part === "..") {
          if (resolved.length > 0 && resolved[resolved.length - 1] !== "..") resolved.pop();
          else if (!prefix) resolved.push("..");
        } else {
          resolved.push(part);
        }
      }
      return prefix + resolved.join("/");
    }

    function getBiomeLoadingUi(rawGenId) {
      const genId = normalizeBiomeGeneratorId(rawGenId);
      const baseId = genId.includes("/") ? genId.split("/").pop() : genId;
      const preloaders = window.AssemblageBiomePreloaders || {};
      const pre = preloaders[genId] || (baseId ? preloaders[baseId] : null);
      if (pre && typeof pre.show === "function" && typeof pre.hide === "function") {
        return pre;
      }
      const gens = window.AssemblageBiomeGenerators || {};
      const gen = gens[genId] || (baseId ? gens[baseId] : null);
      if (gen && typeof gen.showLoading === "function" && typeof gen.hideLoading === "function") {
        return {
          show: (b, txt, opts) => gen.showLoading(b, txt, opts),
          update: (txt, pct) => { if (typeof gen.updateLoading === "function") gen.updateLoading(txt, pct); },
          setProgress: (pct, txt) => {
            if (typeof gen.setLoadingProgress === "function") gen.setLoadingProgress(pct, txt);
            else if (typeof gen.updateLoading === "function") gen.updateLoading(txt, pct);
          },
          hide: (opts) => gen.hideLoading(opts),
          waitFrame: () => (typeof gen.waitLoadingFrame === "function" ? gen.waitLoadingFrame() : Promise.resolve()),
        };
      }
      return null;
    }

    // Carton générique de secours lors du changement de biome (délai anti-flash si rapide, remplacé si un *_loading.js dédié s'ouvre)
    const fallbackBiomeLoadingUi = RT.registerBiomePreloader({
      id: "assemblage-biome-fallback",
      zIndex: 958,
      maxWidth: 390,
      borderRadius: 22,
      iconSize: 42,
      titleSize: 18,
      titleLetterSpacing: "0.5px",
      overlayBg: "rgba(12, 10, 26, 0.70)",
      cardBg: "rgba(20, 18, 38, 0.96)",
      cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 26px rgba(56, 224, 209, 0.22)",
      textColor: "#ecfdf5",
      titleColor: "var(--bl-accent)",
      pillBg: "rgba(255, 255, 255, 0.08)",
      pillBorder: "rgba(255, 255, 255, 0.22)",
      pillText: "#e2e8f0",
      spinnerTrack: "rgba(255, 255, 255, 0.22)",
      accent: "#38e0d1",
      icon: "🌍",
      title: "Changement de biome",
      defaultStatus: "Chargement…",
      useCssAccentVar: true,
      dynamicFromBiome: true,
      useBiomeDescription: true,
      onlyWaitWhenOpen: true,
      defaultDelayMs: 160,
      minVisibleMs: 320,
    });

    async function fetchTextWithRetry(rawUrl, isHttp, maxAttempts = 3, timeoutMs = 10000) {
      let lastErr = null;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (attempt > 0 && isHttp) {
          await new Promise((r) => setTimeout(r, attempt === 1 ? 150 : 350));
        }
        const fetchUrl = isHttp ? `${rawUrl}?_ts=${Date.now()}` : rawUrl;
        let controller = null;
        let timeoutId = null;
        try {
          const fetchOpts = { cache: "no-store" };
          if (typeof AbortController === "function" && timeoutMs > 0) {
            controller = new AbortController();
            fetchOpts.signal = controller.signal;
            timeoutId = setTimeout(() => {
              try { controller.abort(); } catch (_e) {}
            }, timeoutMs);
          }
          const resp = await fetch(fetchUrl, fetchOpts);
          if (!resp.ok) throw new Error(`HTTP ${resp.status} (${rawUrl})`);
          return await resp.text();
        } catch (err) {
          lastErr = err;
        } finally {
          if (timeoutId !== null) clearTimeout(timeoutId);
        }
      }
      throw lastErr || new Error(`Fetch failed (${rawUrl})`);
    }

    async function ensureBiomeGeneratorLoaded(rawId, forceReload = false, biomeContext = null) {
      const genId = normalizeBiomeGeneratorId(rawId);
      if (!forceReload && window.AssemblageBiomeGenerators[genId]) {
        return window.AssemblageBiomeGenerators[genId];
      }
      if (!forceReload && loadingBiomeGenerators.has(genId)) {
        return loadingBiomeGenerators.get(genId);
      }

      const loadPromise = (async () => {
        const url = getBiomeGeneratorUrl(genId);
        const isHttp = (window.location.protocol === "http:" || window.location.protocol === "https:");
        try {
          if (forceReload && window.AssemblageBiomeGenerators[genId] && typeof window.AssemblageBiomeGenerators[genId].onUnload === "function") {
            try { window.AssemblageBiomeGenerators[genId].onUnload(); } catch (_e) {}
          }
          const htmlText = await fetchTextWithRetry(url, isHttp);
          const slashIdx = url.lastIndexOf("/");
          const baseDir = slashIdx >= 0 ? url.slice(0, slashIdx + 1) : "";
          const doc = new DOMParser().parseFromString(htmlText, "text/html");
          const scripts = Array.from(doc.querySelectorAll("script"));
          const depUrls = [];
          const scriptBodies = [];
          let combinedSource = htmlText;

          const preloadScripts = [];
          const mainScripts = [];
          for (const sc of scripts) {
            const stype = String(sc.getAttribute("type") || "").trim().toLowerCase();
            if (stype && stype !== "text/javascript" && stype !== "application/javascript") continue;
            const isPreload = sc.getAttribute("data-preload") === "true" || sc.hasAttribute("data-preload");
            (isPreload ? preloadScripts : mainScripts).push(sc);
          }

          const fetchScriptGroup = async (group) => {
            const entries = [];
            for (const sc of group) {
              const srcAttr = sc.getAttribute("src");
              if (srcAttr) {
                const depUrl = resolveBiomeRelativeUrl(baseDir, srcAttr);
                if (!depUrl) continue;
                entries.push({
                  depUrl,
                  promise: fetchTextWithRetry(depUrl, isHttp),
                });
              } else if (sc.textContent && sc.textContent.trim()) {
                entries.push({ depUrl: "", inline: sc.textContent });
              }
            }
            return Promise.all(
              entries.map(async (entry) => ({
                depUrl: entry.depUrl,
                code: entry.promise ? await entry.promise : (entry.inline || ""),
              }))
            );
          };

          if (preloadScripts.length > 0) {
            const resolvedPreload = await fetchScriptGroup(preloadScripts);
            for (const item of resolvedPreload) {
              if (item.depUrl) {
                depUrls.push(item.depUrl);
                combinedSource += "\n/*DEP:" + item.depUrl + "*/\n" + item.code;
              }
              if (item.code && item.code.trim()) {
                const fn = new Function(item.code);
                fn();
              }
            }
            const preUi = getBiomeLoadingUi(genId);
            if (preUi && biomeContext) {
              fallbackBiomeLoadingUi.hide({ immediate: true });
              await preUi.show(biomeContext, "Chargement des modules du biome…");
            }
          }

          const resolvedMain = await fetchScriptGroup(mainScripts);
          for (const item of resolvedMain) {
            if (item.depUrl) {
              depUrls.push(item.depUrl);
              combinedSource += "\n/*DEP:" + item.depUrl + "*/\n" + item.code;
            }
            if (item.code && item.code.trim()) scriptBodies.push(item.code);
          }

          loadedBiomeGenDeps.set(genId, depUrls);
          loadedBiomeGenHtmlHash.set(genId, hashBiomeGenHtml(combinedSource));

          for (const code of scriptBodies) {
            const fn = new Function(code);
            fn();
          }

          let loaded = window.AssemblageBiomeGenerators[genId] || null;
          if (!loaded && genId.includes("/")) {
            const baseId = genId.split("/").pop();
            if (baseId && window.AssemblageBiomeGenerators[baseId]) {
              window.AssemblageBiomeGenerators[genId] = window.AssemblageBiomeGenerators[baseId];
              loaded = window.AssemblageBiomeGenerators[genId];
            }
          }
          if (!loaded) {
            console.warn(`[BiomeGenerator] ${url} chargé mais n'a pas enregistré window.AssemblageBiomeGenerators["${genId}"].`);
          }
          return loaded;
        } catch (err) {
          console.warn(`[BiomeGenerator] Impossible de charger ${url} :`, err);
          const preUi = getBiomeLoadingUi(genId);
          if (preUi) {
            try { preUi.hide({ immediate: true }); } catch (_e) {}
          }
          if (genId !== DEFAULT_BIOME_GENERATOR) {
            return ensureBiomeGeneratorLoaded(DEFAULT_BIOME_GENERATOR, false);
          }
          return null;
        } finally {
          loadingBiomeGenerators.delete(genId);
        }
      })();

      loadingBiomeGenerators.set(genId, loadPromise);
      return loadPromise;
    }

    function getActiveBiomeGenerator(preferredId = "") {
      const targetId = normalizeBiomeGeneratorId(preferredId || getActiveBiomeGeneratorId());
      return (
        window.AssemblageBiomeGenerators[targetId] ||
        window.AssemblageBiomeGenerators[DEFAULT_BIOME_GENERATOR] ||
        null
      );
    }

    return {
      DEFAULT_BIOME_GENERATOR,
      loadedBiomeGenHtmlHash,
      loadedBiomeGenDeps,
      normalizeBiomeGeneratorId,
      getBiomeGeneratorUrl,
      hashBiomeGenHtml,
      resolveBiomeRelativeUrl,
      getBiomeLoadingUi,
      fallbackBiomeLoadingUi,
      ensureBiomeGeneratorLoaded,
      getActiveBiomeGenerator,
    };
  };
})();
