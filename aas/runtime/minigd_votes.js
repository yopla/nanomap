// Gestionnaire de votes (pouces haut/bas) des mini-jeux MiniGD via Firebase Spark REST + cache local.
(function () {
  if (typeof window === "undefined") return;

  const CACHE_KEY = "assemblage_minigd_votes_cache_v1";
  const AUTH_CACHE_KEY = "assemblage_fb_anon_auth_v1";
  const REFRESH_MIN_INTERVAL_MS = 15000;
  const DEBOUNCE_MS = 350;
  const MAX_BATCH_STEP = 50;

  const serverCounts = new Map();
  const pendingDeltas = new Map();
  const inFlightDeltas = new Map();
  const flushTimers = new Map();
  const activeFlushes = new Map();
  const subscribers = new Set();

  let fbConfig = {
    apiKey: "",
    databaseURL: "",
    projectId: "",
    useAnonymousAuth: true,
  };
  let memAuth = null;
  let authPromise = null;
  let refreshPromise = null;
  let lastFetchAt = 0;
  let warnedError = false;

  function logWarnOnce(msg, err) {
    if (warnedError) return;
    warnedError = true;
    try {
      if (err !== undefined) console.warn("[MiniGD Votes]", msg, err);
      else console.warn("[MiniGD Votes]", msg);
    } catch (_e) {}
  }

  function sanitizeCount(n) {
    const v = Math.floor(Number(n));
    return Number.isFinite(v) && v > 0 ? v : 0;
  }

  function normalizeGameKey(raw) {
    let s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    const hashIdx = s.indexOf("#");
    let basePart = hashIdx >= 0 ? s.slice(0, hashIdx) : s;
    const presetPart = hashIdx >= 0 ? s.slice(hashIdx + 1) : "";

    basePart = basePart.replace(/\?.*$/, "");
    basePart = basePart.replace(/^\/+/, "");
    basePart = basePart.replace(/^extensions\/minigd\//, "");
    basePart = basePart.replace(/\.(?:html?|htm)$/, "");
    const cleanBase = basePart.replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
    if (!cleanBase) return "";

    const cleanPreset = presetPart.replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
    const combined = cleanPreset ? `${cleanBase}__${cleanPreset}` : cleanBase;
    return combined.slice(0, 96);
  }

  function loadCache() {
    try {
      if (!window.localStorage) return;
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      for (const [k, v] of Object.entries(parsed)) {
        const key = normalizeGameKey(k);
        if (!key || !v || typeof v !== "object") continue;
        serverCounts.set(key, {
          up: sanitizeCount(v.up),
          down: sanitizeCount(v.down),
        });
      }
    } catch (_e) {}
  }

  function saveCache() {
    try {
      if (!window.localStorage) return;
      const out = {};
      const allKeys = new Set([
        ...serverCounts.keys(),
        ...pendingDeltas.keys(),
        ...inFlightDeltas.keys(),
      ]);
      for (const key of allKeys) {
        const cur = getVotes(key);
        if (cur.up > 0 || cur.down > 0) {
          out[key] = { up: cur.up, down: cur.down };
        }
      }
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(out));
    } catch (_e) {}
  }

  function getCachedAuth() {
    if (memAuth && memAuth.apiKey === fbConfig.apiKey) return memAuth;
    try {
      if (!window.localStorage) return null;
      const raw = window.localStorage.getItem(AUTH_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.apiKey === fbConfig.apiKey && parsed.idToken) {
        memAuth = parsed;
        return memAuth;
      }
    } catch (_e) {}
    return null;
  }

  function storeAuth(authObj) {
    memAuth = authObj;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(authObj));
      }
    } catch (_e) {}
  }

  function clearStoredAuth() {
    memAuth = null;
    try {
      if (window.localStorage) window.localStorage.removeItem(AUTH_CACHE_KEY);
    } catch (_e) {}
  }

  function getVotes(rawGameKey) {
    const key = normalizeGameKey(rawGameKey);
    if (!key) return { up: 0, down: 0, score: 0, total: 0 };
    const srv = serverCounts.get(key) || { up: 0, down: 0 };
    const pnd = pendingDeltas.get(key) || { up: 0, down: 0 };
    const flt = inFlightDeltas.get(key) || { up: 0, down: 0 };
    const up = srv.up + pnd.up + flt.up;
    const down = srv.down + pnd.down + flt.down;
    return { up, down, score: up - down, total: up + down };
  }

  function getAllVotes() {
    const out = {};
    const allKeys = new Set([
      ...serverCounts.keys(),
      ...pendingDeltas.keys(),
      ...inFlightDeltas.keys(),
    ]);
    for (const key of allKeys) {
      out[key] = getVotes(key);
    }
    return out;
  }

  function notify(gameKey) {
    const payload = gameKey ? getVotes(gameKey) : null;
    for (const fn of subscribers) {
      try {
        fn(gameKey || "", payload);
      } catch (_e) {}
    }
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    subscribers.add(fn);
    return () => {
      subscribers.delete(fn);
    };
  }

  function readFbCustom(ext) {
    const custom = (ext && ext.ui && ext.ui.custom) || {};
    const apiKey = String(custom.firebaseApiKey || "").trim();
    const databaseURL = String(custom.firebaseDatabaseURL || "").trim().replace(/\/+$/, "");
    const projectId = String(custom.firebaseProjectId || "").trim();
    const useAnonymousAuth = custom.useAnonymousAuth !== false;
    return { apiKey, databaseURL, projectId, useAnonymousAuth };
  }

  function configureFromExtensions(extensionsData) {
    const list = Array.isArray(extensionsData && extensionsData.extensions)
      ? extensionsData.extensions
      : [];
    let chosen = null;
    for (const ext of list) {
      if (!ext || typeof ext !== "object") continue;
      const fn = String(ext.filename || "").trim().toLowerCase();
      const id = String(ext.id || "").trim().toLowerCase();
      if (fn === "transition_vers_minigd.html" || id.includes("transition_vers_minigd")) {
        const cfg = readFbCustom(ext);
        if (cfg.apiKey && cfg.databaseURL) {
          chosen = cfg;
          break;
        }
      }
    }
    if (!chosen) {
      for (const ext of list) {
        if (!ext || typeof ext !== "object") continue;
        const fn = String(ext.filename || "").trim().toLowerCase();
        const id = String(ext.id || "").trim().toLowerCase();
        if (fn === "p2p_coop.html" || id.includes("p2p_coop")) {
          const cfg = readFbCustom(ext);
          if (cfg.apiKey && cfg.databaseURL) {
            chosen = cfg;
            break;
          }
        }
      }
    }
    if (chosen) {
      const apiKeyChanged = fbConfig.apiKey !== chosen.apiKey;
      fbConfig = chosen;
      if (apiKeyChanged) {
        memAuth = null;
        warnedError = false;
      }
    }
    return isConfigured();
  }

  function isConfigured() {
    return Boolean(fbConfig.apiKey && fbConfig.databaseURL);
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 2500) {
    const opts = Object.assign({}, options);
    if (typeof AbortController !== "undefined" && !opts.signal && !opts.keepalive) {
      const ctrl = new AbortController();
      opts.signal = ctrl.signal;
      const tid = setTimeout(() => {
        try { ctrl.abort(); } catch (_e) {}
      }, Math.max(250, Number(timeoutMs) || 2500));
      try {
        return await fetch(url, opts);
      } finally {
        clearTimeout(tid);
      }
    }
    return await fetch(url, opts);
  }

  async function ensureAuthToken(forceRefresh = false, timeoutMs = 2200) {
    if (!fbConfig.useAnonymousAuth) return "";
    if (!fbConfig.apiKey) return "";

    const cached = getCachedAuth();
    if (!forceRefresh && cached && cached.idToken && (Number(cached.expiresAt || 0) - Date.now() > 60000)) {
      return cached.idToken;
    }

    if (authPromise && !forceRefresh) return authPromise;

    authPromise = (async () => {
      const prev = getCachedAuth();
      if (prev && prev.refreshToken) {
        try {
          const resp = await fetchWithTimeout(
            `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(fbConfig.apiKey)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(prev.refreshToken)}`,
            },
            timeoutMs
          );
          if (resp.ok) {
            const data = await resp.json();
            if (data && data.id_token) {
              const expiresIn = Math.max(60, Number(data.expires_in || 3600));
              const nextAuth = {
                apiKey: fbConfig.apiKey,
                idToken: String(data.id_token),
                refreshToken: String(data.refresh_token || prev.refreshToken),
                expiresAt: Date.now() + expiresIn * 1000,
              };
              storeAuth(nextAuth);
              return nextAuth.idToken;
            }
          }
        } catch (_e) {}
      }

      const signUpResp = await fetchWithTimeout(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(fbConfig.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ returnSecureToken: true }),
        },
        timeoutMs
      );
      if (!signUpResp.ok) {
        throw new Error(`Firebase anon auth HTTP ${signUpResp.status}`);
      }
      const signUpData = await signUpResp.json();
      const idToken = String((signUpData && signUpData.idToken) || "");
      if (!idToken) throw new Error("Firebase anon auth: missing idToken");
      const expiresIn = Math.max(60, Number((signUpData && signUpData.expiresIn) || 3600));
      const nextAuth = {
        apiKey: fbConfig.apiKey,
        idToken,
        refreshToken: String((signUpData && signUpData.refreshToken) || ""),
        expiresAt: Date.now() + expiresIn * 1000,
      };
      storeAuth(nextAuth);
      return idToken;
    })().finally(() => {
      authPromise = null;
    });

    return authPromise;
  }

  function buildRtdbUrl(pathSuffix, idToken) {
    const base = fbConfig.databaseURL;
    const cleanPath = String(pathSuffix || "").replace(/^\/+/, "");
    const authQs = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    return `${base}/${cleanPath}.json${authQs}`;
  }

  async function rtdbFetchJson(pathSuffix, options = {}, timeoutMs = 2200) {
    if (!isConfigured()) return { ok: false, status: 0, data: null };
    let token = await ensureAuthToken(false, timeoutMs);
    let resp = await fetchWithTimeout(buildRtdbUrl(pathSuffix, token), options, timeoutMs);
    if (resp.status === 401 && fbConfig.useAnonymousAuth) {
      clearStoredAuth();
      token = await ensureAuthToken(true, timeoutMs);
      resp = await fetchWithTimeout(buildRtdbUrl(pathSuffix, token), options, timeoutMs);
    }
    if (!resp.ok) {
      return { ok: false, status: resp.status, data: null };
    }
    const data = await resp.json().catch(() => null);
    return { ok: true, status: resp.status, data };
  }

  async function refreshVotes(opts = {}) {
    const timeoutMs = Math.max(400, Number(opts.timeoutMs) || 2000);
    const force = Boolean(opts.force);
    if (!isConfigured()) return getAllVotes();
    if (!force && lastFetchAt > 0 && (Date.now() - lastFetchAt < REFRESH_MIN_INTERVAL_MS)) {
      return getAllVotes();
    }
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      try {
        const res = await rtdbFetchJson("minigd_votes", { method: "GET", cache: "no-store" }, timeoutMs);
        if (!res.ok) {
          logWarnOnce(`Lecture Firebase échouée (HTTP ${res.status})`);
          return getAllVotes();
        }
        lastFetchAt = Date.now();
        const payload = res.data;
        if (payload && typeof payload === "object") {
          for (const [rawKey, entry] of Object.entries(payload)) {
            const key = normalizeGameKey(rawKey);
            if (!key || !entry || typeof entry !== "object") continue;
            serverCounts.set(key, {
              up: sanitizeCount(entry.up),
              down: sanitizeCount(entry.down),
            });
          }
        }
        saveCache();
        notify("");
        return getAllVotes();
      } catch (err) {
        logWarnOnce("Impossible de récupérer les votes Firebase (cache utilisé).", err && err.message ? err.message : err);
        return getAllVotes();
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  }

  async function fetchGameVotes(rawGameKey, opts = {}) {
    const key = normalizeGameKey(rawGameKey);
    if (!key) return { up: 0, down: 0, score: 0, total: 0 };
    if (!isConfigured()) return getVotes(key);
    const timeoutMs = Math.max(400, Number(opts.timeoutMs) || 2500);
    try {
      const res = await rtdbFetchJson(`minigd_votes/${encodeURIComponent(key)}`, { method: "GET", cache: "no-store" }, timeoutMs);
      if (!res.ok) {
        logWarnOnce(`Lecture du jeu ${key} échouée (HTTP ${res.status})`);
        return getVotes(key);
      }
      const entry = res.data;
      if (entry && typeof entry === "object") {
        serverCounts.set(key, {
          up: sanitizeCount(entry.up),
          down: sanitizeCount(entry.down),
        });
      } else if (entry === null) {
        serverCounts.set(key, { up: 0, down: 0 });
      }
      saveCache();
      notify(key);
      return getVotes(key);
    } catch (err) {
      logWarnOnce(`Erreur lecture vote ${key}.`, err && err.message ? err.message : err);
      return getVotes(key);
    }
  }

  function addToMap(map, key, upDelta, downDelta) {
    const cur = map.get(key) || { up: 0, down: 0 };
    const nextUp = cur.up + upDelta;
    const nextDown = cur.down + downDelta;
    if (nextUp <= 0 && nextDown <= 0) {
      map.delete(key);
    } else {
      map.set(key, { up: Math.max(0, nextUp), down: Math.max(0, nextDown) });
    }
  }

  async function flushSingleKey(key, keepalive = false) {
    if (!key || !isConfigured()) return;
    if (activeFlushes.has(key)) {
      return activeFlushes.get(key);
    }

    const pnd = pendingDeltas.get(key);
    if (!pnd || (pnd.up <= 0 && pnd.down <= 0)) return;

    const batchUp = Math.min(MAX_BATCH_STEP, pnd.up);
    const batchDown = Math.min(MAX_BATCH_STEP, pnd.down);
    if (batchUp <= 0 && batchDown <= 0) return;

    addToMap(pendingDeltas, key, -batchUp, -batchDown);
    addToMap(inFlightDeltas, key, batchUp, batchDown);

    const patchBody = {
      updatedAt: { ".sv": "timestamp" },
    };
    if (batchUp > 0) patchBody.up = { ".sv": { increment: batchUp } };
    if (batchDown > 0) patchBody.down = { ".sv": { increment: batchDown } };

    const promise = (async () => {
      try {
        const fetchOpts = {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patchBody),
        };
        if (keepalive) fetchOpts.keepalive = true;

        const res = await rtdbFetchJson(`minigd_votes/${encodeURIComponent(key)}`, fetchOpts, 3500);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const srv = serverCounts.get(key) || { up: 0, down: 0 };
        const data = res.data;
        const nextSrv = { up: srv.up, down: srv.down };
        if (data && typeof data === "object") {
          if (typeof data.up === "number" && Number.isFinite(data.up)) {
            nextSrv.up = sanitizeCount(data.up);
          } else if (batchUp > 0) {
            nextSrv.up += batchUp;
          }
          if (typeof data.down === "number" && Number.isFinite(data.down)) {
            nextSrv.down = sanitizeCount(data.down);
          } else if (batchDown > 0) {
            nextSrv.down += batchDown;
          }
        } else {
          nextSrv.up += batchUp;
          nextSrv.down += batchDown;
        }
        serverCounts.set(key, nextSrv);
        addToMap(inFlightDeltas, key, -batchUp, -batchDown);
        saveCache();
        notify(key);
      } catch (err) {
        addToMap(inFlightDeltas, key, -batchUp, -batchDown);
        const srv = serverCounts.get(key) || { up: 0, down: 0 };
        serverCounts.set(key, {
          up: srv.up + batchUp,
          down: srv.down + batchDown,
        });
        saveCache();
        notify(key);
        logWarnOnce(`Envoi du vote ${key} impossible (conservé localement).`, err && err.message ? err.message : err);
        return;
      } finally {
        activeFlushes.delete(key);
      }

      const remaining = pendingDeltas.get(key);
      if (remaining && (remaining.up > 0 || remaining.down > 0)) {
        await flushSingleKey(key, keepalive);
      }
    })();

    activeFlushes.set(key, promise);
    return promise;
  }

  async function flushPending(targetGameKey = null, opts = {}) {
    const keepalive = Boolean(opts && opts.keepalive);
    if (targetGameKey) {
      const key = normalizeGameKey(targetGameKey);
      if (!key) return;
      const tid = flushTimers.get(key);
      if (tid) {
        clearTimeout(tid);
        flushTimers.delete(key);
      }
      await flushSingleKey(key, keepalive);
      return;
    }

    const keys = Array.from(pendingDeltas.keys());
    for (const key of keys) {
      const tid = flushTimers.get(key);
      if (tid) {
        clearTimeout(tid);
        flushTimers.delete(key);
      }
    }
    await Promise.all(keys.map((key) => flushSingleKey(key, keepalive)));
  }

  function addVote(rawGameKey, direction) {
    const key = normalizeGameKey(rawGameKey);
    if (!key) return { up: 0, down: 0, score: 0, total: 0 };
    const dir = Number(direction);
    if (!Number.isFinite(dir) || dir === 0) return getVotes(key);

    if (dir > 0) addToMap(pendingDeltas, key, 1, 0);
    else addToMap(pendingDeltas, key, 0, 1);

    saveCache();
    notify(key);

    const prevTid = flushTimers.get(key);
    if (prevTid) clearTimeout(prevTid);
    const tid = setTimeout(() => {
      flushTimers.delete(key);
      flushSingleKey(key, false).catch(() => {});
    }, DEBOUNCE_MS);
    flushTimers.set(key, tid);

    return getVotes(key);
  }

  async function syncDecrementFieldToServer(key, field) {
    if (!key || !isConfigured()) return;
    const prevFlush = activeFlushes.get(key);
    if (prevFlush) {
      try { await prevFlush; } catch (_e) {}
    }
    const patchBody = {
      updatedAt: { ".sv": "timestamp" },
    };
    patchBody[field] = { ".sv": { increment: -1 } };
    try {
      const res = await rtdbFetchJson(
        `minigd_votes/${encodeURIComponent(key)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patchBody),
        },
        3500
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = res.data;
      if (data && typeof data === "object" && typeof data[field] === "number" && Number.isFinite(data[field])) {
        const srv = serverCounts.get(key) || { up: 0, down: 0 };
        const nextSrv = { up: srv.up, down: srv.down };
        nextSrv[field] = sanitizeCount(data[field]);
        serverCounts.set(key, nextSrv);
        saveCache();
        notify(key);
      }
    } catch (err) {
      logWarnOnce(`Retrait du vote ${key} (${field}) impossible côté serveur (appliqué localement).`, err && err.message ? err.message : err);
    }
  }

  function removeVote(rawGameKey, direction) {
    const key = normalizeGameKey(rawGameKey);
    if (!key) return { up: 0, down: 0, score: 0, total: 0 };
    const dir = Number(direction);
    if (!Number.isFinite(dir) || dir === 0) return getVotes(key);
    const field = dir > 0 ? "up" : "down";

    const current = getVotes(key);
    if (current[field] <= 0) return current;

    const pnd = pendingDeltas.get(key);
    if (pnd && pnd[field] > 0) {
      addToMap(pendingDeltas, key, field === "up" ? -1 : 0, field === "down" ? -1 : 0);
      saveCache();
      notify(key);
      return getVotes(key);
    }

    const srv = serverCounts.get(key) || { up: 0, down: 0 };
    if (srv[field] > 0) {
      serverCounts.set(key, {
        up: field === "up" ? Math.max(0, srv.up - 1) : srv.up,
        down: field === "down" ? Math.max(0, srv.down - 1) : srv.down,
      });
    } else {
      const flt = inFlightDeltas.get(key);
      if (flt && flt[field] > 0) {
        addToMap(inFlightDeltas, key, field === "up" ? -1 : 0, field === "down" ? -1 : 0);
      }
    }

    saveCache();
    notify(key);

    syncDecrementFieldToServer(key, field).catch(() => {});
    return getVotes(key);
  }

  loadCache();

  if (typeof window.addEventListener === "function") {
    window.addEventListener("pagehide", () => {
      flushPending(null, { keepalive: true }).catch(() => {});
    });
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushPending(null, { keepalive: true }).catch(() => {});
      }
    });
  }

  window.AssemblageMinigdVotes = {
    normalizeGameKey,
    configureFromExtensions,
    isConfigured,
    getVotes,
    getAllVotes,
    refreshVotes,
    fetchGameVotes,
    addVote,
    removeVote,
    flushPending,
    subscribe,
  };
})();
