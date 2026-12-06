// Synchronisation Firebase Spark REST (runtime/firebase_sync.js)
// Persistance localStorage minimale : uniquement le pseudo du joueur et le token d'auth anonyme Firebase.
// Tous les scores, classements, records et notes sont stockés sur Firebase (cache session en RAM uniquement).
(function () {
  const PLAYER_NAME_KEY = "dinoalien_player_name_v1";
  const AUTH_KEY = "dinoalien_fb_auth_v1";
  const LEGACY_STORAGE_KEYS = [
    "dinoalien_profile_v1",
    "dinoalien_profiles_by_name_v1",
    "dinoalien_local_board_v1",
    "dinoalien_ratings_v1",
    "dinoalien_global_ratings_v1",
    "dinoalien_score_epoch_v1"
  ];
  const DEFAULT_PLAYER_NAME = "Pilote Alien";
  const PSEUDO_PART_A = [
    "Astro", "Dino", "Cosmo", "Turbo", "Néo", "Méga", "Pixel", "Vortex",
    "Nova", "Solar", "Lazer", "Éclair", "Météor", "Giga", "Plasma", "Stella",
    "Jura", "Bionic", "Hyper", "Alpha", "Chrono", "Fulgur", "Kosm", "Orbit"
  ];
  const PSEUDO_PART_B = [
    "Rex", "Raptor", "Alien", "Tricé", "Stégo", "Diplod", "Ptero", "Ovni",
    "Fossile", "Gecko", "Robot", "Pilote", "Lézard", "Bronto", "Ankylo", "Draco",
    "Axolo", "Poulpe", "Mantis", "Véloci", "Spore", "Comète", "Cratère", "Tétra"
  ];
  const PSEUDO_PART_C = [
    "Zen", "Vif", "Fou", "Bleu", "Vert", "Or", "Max", "Pro",
    "Cool", "Fun", "Pop", "Star", "Top", "Plus", "X", "Z"
  ];

  function generateRandomPseudo() {
    const a = PSEUDO_PART_A[Math.floor(Math.random() * PSEUDO_PART_A.length)];
    const b = PSEUDO_PART_B[Math.floor(Math.random() * PSEUDO_PART_B.length)];
    const useThird = Math.random() < 0.65;
    if (useThird) {
      const c = PSEUDO_PART_C[Math.floor(Math.random() * PSEUDO_PART_C.length)];
      const three = `${a} ${b} ${c}`;
      if (three.length <= 20) return three;
    }
    return `${a} ${b}`.slice(0, 20);
  }

  let fbCfg = { enabled: false, projectId: "dinoalien", apiKey: "", databaseURL: "", useAnonymousAuth: true, scoreResetEpoch: 1 };
  let gameHighScoreConfigs = {};
  let profilesByName = {};
  let profile = loadProfile();
  let ratingsCache = {};
  let globalRatingsCache = {};
  let boardCache = [];
  let globalBestItemsCache = {};
  let globalGameRecordsCache = {};
  let hydratePromise = null;
  let hydratedEpoch = 0;
  const pendingRatingDeltas = {};
  const ratingFlushActive = {};
  const ratingSyncCallbacks = {};

  function normalizePseudo(name) {
    return String(name || "").trim().toLowerCase();
  }

  function toLeaderboardKey(name) {
    return normalizePseudo(name)
      .replace(/[.#$\[\]\/\x00-\x1f\x7f]/g, "_")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 24);
  }

  function sanitizeNumberMap(obj) {
    const out = {};
    if (!obj || typeof obj !== "object") return out;
    for (const [k, v] of Object.entries(obj)) {
      const n = Math.max(0, Number(v) || 0);
      if (n > 0) out[k] = n;
    }
    return out;
  }

  function mergeNumberMaps(a, b) {
    const out = sanitizeNumberMap(a);
    if (b && typeof b === "object") {
      for (const [k, v] of Object.entries(b)) {
        const n = Math.max(0, Number(v) || 0);
        if (n > (out[k] || 0)) out[k] = n;
      }
    }
    return out;
  }

  function getAllowedRecordMetrics(gameId) {
    if (gameId && gameHighScoreConfigs && Object.prototype.hasOwnProperty.call(gameHighScoreConfigs, gameId)) {
      const cfg = gameHighScoreConfigs[gameId];
      if (!cfg || typeof cfg !== "object") {
        return { enabled: false, stars: false, time: false };
      }
      const enabled = Boolean(cfg.enabled);
      const stars = enabled && Boolean(cfg.stars);
      const time = enabled && Boolean(cfg.time);
      return { enabled: enabled && (stars || time), stars, time };
    }
    return { enabled: true, stars: true, time: true };
  }

  function sanitizeGameRecord(rec) {
    if (!rec || typeof rec !== "object") {
      return { bestStars: 0, bestTimeSec: null, wins: 0, plays: 0 };
    }
    const rawTime = Number(rec.bestTimeSec);
    return {
      bestStars: Math.max(0, Math.round(Number(rec.bestStars) || 0)),
      bestTimeSec: Number.isFinite(rawTime) && rawTime > 0 ? Math.round(rawTime * 10) / 10 : null,
      wins: Math.max(0, Math.round(Number(rec.wins) || 0)),
      plays: Math.max(0, Math.round(Number(rec.plays) || 0))
    };
  }

  function filterGameRecordsForConfig(records) {
    const out = {};
    if (!records || typeof records !== "object") return out;
    for (const [gid, rawRec] of Object.entries(records)) {
      if (!gid || !rawRec || typeof rawRec !== "object") continue;
      const allowed = getAllowedRecordMetrics(gid);
      if (!allowed.enabled) continue;
      const rec = sanitizeGameRecord(rawRec);
      const entry = {
        wins: rec.wins,
        plays: rec.plays
      };
      if (allowed.stars && rec.bestStars > 0) {
        entry.bestStars = rec.bestStars;
      }
      if (allowed.time && rec.bestTimeSec !== null) {
        entry.bestTimeSec = rec.bestTimeSec;
      }
      if (entry.plays > 0 || entry.wins > 0 || entry.bestStars !== undefined || entry.bestTimeSec !== undefined) {
        out[gid] = entry;
      }
    }
    return out;
  }

  function mergeGameRecord(a, b) {
    const ra = sanitizeGameRecord(a);
    const rb = sanitizeGameRecord(b);
    let bestTime = ra.bestTimeSec;
    if (rb.bestTimeSec !== null && (bestTime === null || rb.bestTimeSec < bestTime)) {
      bestTime = rb.bestTimeSec;
    }
    return {
      bestStars: Math.max(ra.bestStars, rb.bestStars),
      bestTimeSec: bestTime,
      wins: Math.max(ra.wins, rb.wins),
      plays: Math.max(ra.plays, rb.plays)
    };
  }

  function mergeGameRecordsMaps(a, b) {
    const out = {};
    const srcA = a && typeof a === "object" ? a : {};
    const srcB = b && typeof b === "object" ? b : {};
    const keys = new Set(Object.keys(srcA).concat(Object.keys(srcB)));
    for (const gid of keys) {
      if (!gid) continue;
      out[gid] = mergeGameRecord(srcA[gid], srcB[gid]);
    }
    return out;
  }

  function snapshotProfileForName(p) {
    return {
      name: p.name || DEFAULT_PLAYER_NAME,
      highGain: Math.max(0, Number(p.highGain) || 0),
      bestRunStars: Math.max(0, Math.round(Number(p.bestRunStars) || 0)),
      bestDinosSaved: Math.max(0, Number(p.bestDinosSaved) || 0),
      items: sanitizeNumberMap(p.items),
      bestItems: sanitizeNumberMap(p.bestItems),
      gameRecords: mergeGameRecordsMaps(p.gameRecords, null)
    };
  }

  function saveCurrentProfileToNameCache() {
    const key = normalizePseudo(profile && profile.name);
    if (!key) return;
    if (!profilesByName || typeof profilesByName !== "object") profilesByName = {};
    profilesByName[key] = snapshotProfileForName(profile);
  }

  function loadJson(k, fallback) {
    try {
      const raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function saveJson(k, val) {
    try { localStorage.setItem(k, JSON.stringify(val)); } catch (_e) {}
  }

  function savePlayerName(name) {
    const clean = String(name || "").trim().slice(0, 20);
    if (!clean) return;
    try { localStorage.setItem(PLAYER_NAME_KEY, clean); } catch (_e) {}
  }

  function loadPlayerName() {
    let name = "";
    try {
      const raw = localStorage.getItem(PLAYER_NAME_KEY);
      if (raw && raw.trim()) name = raw.trim().slice(0, 20);
    } catch (_e) {}
    if (!name) {
      // Migration douce depuis l'ancienne clé de profil complet si présente
      const legacy = loadJson("dinoalien_profile_v1", null);
      if (legacy && typeof legacy.name === "string" && legacy.name.trim()) {
        name = legacy.name.trim().slice(0, 20);
        savePlayerName(name);
      }
    }
    // Nettoie les anciennes clés de cache localStorage désormais inutiles
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      try { localStorage.removeItem(oldKey); } catch (_e) {}
    }
    if (!name || normalizePseudo(name) === normalizePseudo(DEFAULT_PLAYER_NAME)) {
      name = generateRandomPseudo();
      savePlayerName(name);
    }
    return name;
  }

  function loadProfile() {
    const cachedAuth = loadJson(AUTH_KEY, null);
    const uid = (cachedAuth && typeof cachedAuth.uid === "string" && cachedAuth.uid)
      ? cachedAuth.uid
      : "local_" + Math.random().toString(36).slice(2, 10);
    return {
      uid,
      name: loadPlayerName(),
      highGain: 0,
      bestRunStars: 0,
      lastRunStars: 0,
      bestDinosSaved: 0,
      items: {},
      bestItems: {},
      lastRunItems: {},
      gameRecords: {},
      lastGameResults: {}
    };
  }

  function computeGlobalGameRecords(list) {
    const highs = {};
    const absorb = (records, holderName) => {
      if (!records || typeof records !== "object") return;
      const name = holderName || DEFAULT_PLAYER_NAME;
      for (const [gid, rawRec] of Object.entries(records)) {
        if (!gid || !rawRec || typeof rawRec !== "object") continue;
        const allowed = getAllowedRecordMetrics(gid);
        if (!allowed.enabled) continue;
        const rec = sanitizeGameRecord(rawRec);
        if (!highs[gid]) {
          highs[gid] = {
            bestStars: { value: 0, name: "" },
            bestTimeSec: { value: null, name: "" }
          };
        }
        const slot = highs[gid];
        if (allowed.stars && rec.bestStars > slot.bestStars.value) {
          slot.bestStars = { value: rec.bestStars, name };
        }
        if (allowed.time && rec.bestTimeSec !== null && (slot.bestTimeSec.value === null || rec.bestTimeSec < slot.bestTimeSec.value)) {
          slot.bestTimeSec = { value: rec.bestTimeSec, name };
        }
      }
    };
    const rows = Array.isArray(list) ? list : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      absorb(row.gameRecords, row.name);
    }
    if (profile && profile.gameRecords) {
      absorb(profile.gameRecords, profile.name);
    }
    return highs;
  }

  function deduplicateBoardByName(list) {
    const byKey = new Map();
    const rows = Array.isArray(list) ? list : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const uidKey = (typeof row.uid === "string" && row.uid.trim()) ? `uid:${row.uid.trim()}` : "";
      const key = uidKey || toLeaderboardKey(row.name) || normalizePseudo(row.name) || String(Math.random());
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, {
          uid: row.uid || "",
          name: row.name || DEFAULT_PLAYER_NAME,
          highGain: Math.max(0, Number(row.highGain) || 0),
          bestRunStars: Math.max(0, Math.round(Number(row.bestRunStars) || 0)),
          dinosSaved: Math.max(0, Number(row.dinosSaved) || 0),
          bestItems: sanitizeNumberMap(row.bestItems),
          gameRecords: mergeGameRecordsMaps(row.gameRecords, null),
          updatedAt: Number(row.updatedAt) || 0
        });
      } else {
        prev.highGain = Math.max(prev.highGain, Math.max(0, Number(row.highGain) || 0));
        prev.bestRunStars = Math.max(prev.bestRunStars, Math.max(0, Math.round(Number(row.bestRunStars) || 0)));
        prev.dinosSaved = Math.max(prev.dinosSaved, Math.max(0, Number(row.dinosSaved) || 0));
        prev.bestItems = mergeNumberMaps(prev.bestItems, row.bestItems);
        prev.gameRecords = mergeGameRecordsMaps(prev.gameRecords, row.gameRecords);
        if ((Number(row.updatedAt) || 0) >= prev.updatedAt) {
          prev.updatedAt = Number(row.updatedAt) || prev.updatedAt;
          if (row.name) prev.name = row.name;
          if (row.uid) prev.uid = row.uid;
        }
      }
    }
    return Array.from(byKey.values());
  }

  function computeGlobalBestItems(list) {
    const highs = {};
    const rows = Array.isArray(list) ? list : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const bi = row.bestItems;
      if (!bi || typeof bi !== "object") continue;
      for (const [itemId, rawVal] of Object.entries(bi)) {
        const val = Math.max(0, Number(rawVal) || 0);
        if (!highs[itemId] || val > highs[itemId].score) {
          highs[itemId] = { score: val, name: row.name || "Pilote Alien" };
        }
      }
    }
    if (profile && profile.bestItems && typeof profile.bestItems === "object") {
      for (const [itemId, rawVal] of Object.entries(profile.bestItems)) {
        const val = Math.max(0, Number(rawVal) || 0);
        if (val > 0 && (!highs[itemId] || val > highs[itemId].score)) {
          highs[itemId] = { score: val, name: profile.name || "Pilote Alien" };
        }
      }
    }
    return highs;
  }

  function getLeaderboardPath() {
    const ep = Math.max(1, Math.floor(Number(fbCfg.scoreResetEpoch) || 1));
    return ep <= 1 ? "leaderboard" : `leaderboards/s${ep}`;
  }

  function resetLocalScores(opts) {
    profile.highGain = 0;
    profile.bestRunStars = 0;
    profile.lastRunStars = 0;
    profile.bestDinosSaved = 0;
    profile.items = {};
    profile.bestItems = {};
    profile.lastRunItems = {};
    profile.gameRecords = {};
    profile.lastGameResults = {};
    profilesByName = {};
    boardCache = [];
    globalBestItemsCache = {};
    globalGameRecordsCache = {};
    if (opts && opts.includeRatings) {
      ratingsCache = {};
      globalRatingsCache = {};
    }
  }

  function compareBoardRows(a, b) {
    const sDiff = (b.bestRunStars || 0) - (a.bestRunStars || 0);
    if (sDiff !== 0) return sDiff;
    const hDiff = (b.highGain || 0) - (a.highGain || 0);
    if (hDiff !== 0) return hDiff;
    return (b.dinosSaved || 0) - (a.dinosSaved || 0);
  }

  function absorbRemoteBoardIntoSession(rawRemote) {
    if (!Array.isArray(rawRemote)) return;
    const targetKey = normalizePseudo(profile.name);
    for (const row of rawRemote) {
      if (!row || typeof row !== "object") continue;
      const sameUid = Boolean(profile.uid && row.uid && row.uid === profile.uid);
      const sameName = Boolean(targetKey && normalizePseudo(row.name) === targetKey);
      if (sameUid || sameName) {
        profile.highGain = Math.max(Number(profile.highGain) || 0, Math.max(0, Number(row.highGain) || 0));
        profile.bestRunStars = Math.max(Number(profile.bestRunStars) || 0, Math.max(0, Math.round(Number(row.bestRunStars) || 0)));
        profile.bestDinosSaved = Math.max(Number(profile.bestDinosSaved) || 0, Math.max(0, Number(row.dinosSaved) || 0));
        profile.bestItems = mergeNumberMaps(profile.bestItems, row.bestItems);
        profile.items = mergeNumberMaps(profile.items, row.bestItems);
        profile.gameRecords = mergeGameRecordsMaps(profile.gameRecords, row.gameRecords);
      }
    }
    saveCurrentProfileToNameCache();
    const merged = deduplicateBoardByName(rawRemote);
    merged.sort(compareBoardRows);
    boardCache = merged.slice(0, 30);
    globalBestItemsCache = computeGlobalBestItems(merged);
    globalGameRecordsCache = computeGlobalGameRecords(merged);
  }

  function hydrateFromFirebase() {
    if (!isFirebaseActive()) return Promise.resolve();
    const epoch = Math.max(1, Math.floor(Number(fbCfg.scoreResetEpoch) || 1));
    if (hydratePromise && hydratedEpoch === epoch) return hydratePromise;
    hydratedEpoch = epoch;
    hydratePromise = fetchRawRemoteBoard()
      .then((rawRemote) => {
        absorbRemoteBoardIntoSession(rawRemote);
      })
      .catch(() => {});
    return hydratePromise;
  }

  function configure(cfg) {
    const prevEpoch = Math.max(1, Math.floor(Number(fbCfg.scoreResetEpoch) || 1));
    if (cfg && typeof cfg === "object") {
      fbCfg = Object.assign({}, fbCfg, cfg);
      if (cfg.gameHighScoreConfigs && typeof cfg.gameHighScoreConfigs === "object") {
        gameHighScoreConfigs = Object.assign({}, cfg.gameHighScoreConfigs);
        globalGameRecordsCache = computeGlobalGameRecords(boardCache);
      }
    }
    const targetEpoch = Math.max(1, Math.floor(Number(fbCfg.scoreResetEpoch) || 1));
    if (targetEpoch !== prevEpoch) {
      resetLocalScores({ includeRatings: false });
      hydratePromise = null;
    }
    if (isFirebaseActive()) {
      hydrateFromFirebase();
    }
  }

  function isFirebaseActive() {
    return Boolean(fbCfg.enabled && fbCfg.apiKey && fbCfg.databaseURL);
  }

  // Marque le jeton courant comme expiré SANS perdre le refreshToken ni l'uid :
  // le prochain ensureAuth() renouvellera le jeton du même compte anonyme.
  // (Attention : la REST RTDB renvoie aussi 401 pour un simple refus de règles.)
  function invalidateAuthToken() {
    const cached = loadJson(AUTH_KEY, null);
    if (cached && typeof cached === "object") {
      cached.expiresAt = 0;
      saveJson(AUTH_KEY, cached);
    }
  }

  let authPromise = null;

  function ensureAuth() {
    if (!isFirebaseActive()) return Promise.resolve(null);
    const cached = loadJson(AUTH_KEY, null);
    if (cached && cached.apiKey === fbCfg.apiKey && cached.idToken && Date.now() < (cached.expiresAt || 0)) {
      return Promise.resolve(cached);
    }
    // Une seule requête d'auth à la fois (évite de créer plusieurs comptes anonymes en parallèle)
    if (!authPromise) {
      authPromise = acquireAuth(cached).finally(() => { authPromise = null; });
    }
    return authPromise;
  }

  async function refreshAuth(cached) {
    try {
      const url = "https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(fbCfg.apiKey);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(cached.refreshToken)
      });
      if (!res.ok) {
        console.warn("[DinoAlienSync] Firebase token refresh failed:", res.status);
        return null;
      }
      const data = await res.json();
      if (!data || !data.id_token || !data.user_id) return null;
      const authObj = {
        apiKey: fbCfg.apiKey,
        uid: data.user_id,
        idToken: data.id_token,
        refreshToken: data.refresh_token || cached.refreshToken,
        expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000 - 60000
      };
      profile.uid = authObj.uid;
      saveJson(AUTH_KEY, authObj);
      return authObj;
    } catch (_e) {
      return null;
    }
  }

  async function acquireAuth(cached) {
    // 1. Renouvelle le jeton du compte anonyme existant (conserve le même uid)
    if (cached && cached.apiKey === fbCfg.apiKey && cached.refreshToken) {
      const refreshed = await refreshAuth(cached);
      if (refreshed) return refreshed;
    }
    // 2. Sinon, crée un nouveau compte anonyme
    try {
      const url = "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(fbCfg.apiKey);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true })
      });
      if (!res.ok) {
        try {
          const errBody = await res.json();
          console.warn("[DinoAlienSync] Firebase anonymous auth failed:", res.status, errBody && errBody.error ? errBody.error.message : errBody);
        } catch (_e) {
          console.warn("[DinoAlienSync] Firebase anonymous auth failed:", res.status);
        }
        return null;
      }
      const data = await res.json();
      const authObj = {
        apiKey: fbCfg.apiKey,
        uid: data.localId,
        idToken: data.idToken,
        refreshToken: data.refreshToken || "",
        expiresAt: Date.now() + (Number(data.expiresIn) || 3600) * 1000 - 60000
      };
      profile.uid = authObj.uid;
      saveJson(AUTH_KEY, authObj);
      return authObj;
    } catch (_e) {
      return null;
    }
  }

  function buildBoardEntry() {
    return {
      uid: profile.uid,
      name: profile.name || DEFAULT_PLAYER_NAME,
      highGain: Math.max(0, Number(profile.highGain) || 0),
      bestRunStars: Math.max(0, Math.round(Number(profile.bestRunStars) || 0)),
      dinosSaved: Math.max(0, Number(profile.bestDinosSaved) || 0),
      bestItems: sanitizeNumberMap(profile.bestItems),
      gameRecords: filterGameRecordsForConfig(profile.gameRecords),
      updatedAt: Date.now()
    };
  }

  function upsertLocalBoard(entry) {
    const entryUid = (typeof entry.uid === "string" && entry.uid.trim()) ? entry.uid.trim() : "";
    const entryKey = toLeaderboardKey(entry.name);
    const idx = boardCache.findIndex((r) => {
      if (entryUid && r.uid && r.uid === entryUid) return true;
      const rKey = toLeaderboardKey(r.name);
      return !entryUid && entryKey && rKey === entryKey;
    });
    if (idx >= 0) boardCache[idx] = entry;
    else boardCache.push(entry);
    boardCache = deduplicateBoardByName(boardCache);
    boardCache.sort(compareBoardRows);
    boardCache = boardCache.slice(0, 30);
    globalBestItemsCache = computeGlobalBestItems(boardCache);
    globalGameRecordsCache = computeGlobalGameRecords(boardCache);
  }

  async function pushProfileToFirebase(retried) {
    if (!isFirebaseActive()) return false;
    if (hydratePromise) {
      try { await hydratePromise; } catch (_e) {}
    }
    const auth = await ensureAuth();
    if (!auth || !auth.idToken) return false;
    const entry = buildBoardEntry();
    if (entry.uid !== auth.uid) {
      entry.uid = auth.uid;
      profile.uid = auth.uid;
    }
    upsertLocalBoard(entry);
    const fbEntry = Object.assign({}, entry, { updatedAt: { ".sv": "timestamp" } });
    const base = fbCfg.databaseURL.replace(/\/+$/, "");
    const boardPath = getLeaderboardPath();
    // Clé = uid Firebase (imposé par les règles : chaque joueur n'écrit que sa propre entrée).
    // Le pseudo est stocké dans le champ "name".
    const url = `${base}/${boardPath}/${encodeURIComponent(auth.uid)}.json?auth=${encodeURIComponent(auth.idToken)}`;
    try {
      const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fbEntry) });
      if (!res.ok) {
        if (res.status === 401 && !retried) {
          // 401 = jeton expiré OU anti-spam des règles (écritures espacées d'au moins 300 ms) :
          // on renouvelle le jeton et on réessaie après une courte pause.
          invalidateAuthToken();
          await new Promise((ok) => setTimeout(ok, 600));
          return await pushProfileToFirebase(true);
        }
        let errDetail = "";
        try { errDetail = await res.text(); } catch (_e) {}
        console.warn("[DinoAlienSync] Failed to publish profile to Firebase:", res.status, errDetail);
        return false;
      }
      return true;
    } catch (e) {
      console.warn("[DinoAlienSync] Network error publishing profile:", e);
      return false;
    }
  }

  async function registerPlayer() {
    if (!isFirebaseActive()) return false;
    return await pushProfileToFirebase();
  }

  async function updateRunProgress(runSummary) {
    const s = runSummary || {};
    const gained = s.items || {};
    if (!profile.bestItems || typeof profile.bestItems !== "object") profile.bestItems = {};
    for (const [k, v] of Object.entries(gained)) {
      const n = Math.max(0, Number(v || 0));
      if (n > (Number(profile.bestItems[k]) || 0)) {
        profile.bestItems[k] = n;
      }
    }
    const runStars = Math.max(0, Math.round(Number(s.stars) || 0));
    if (runStars > (Number(profile.bestRunStars) || 0)) profile.bestRunStars = runStars;
    const hg = Math.max(0, Number(s.highGain) || 0);
    if (hg > (Number(profile.highGain) || 0)) profile.highGain = hg;
    const ds = Math.max(0, Math.round(Number(s.dinosSaved) || 0));
    if (ds > (Number(profile.bestDinosSaved) || 0)) profile.bestDinosSaved = ds;
    saveCurrentProfileToNameCache();
    upsertLocalBoard(buildBoardEntry());
    return await pushProfileToFirebase();
  }

  async function publishRun(runSummary) {
    // Met à jour le profil local (cumul, record perso par item, dernière partie)
    const gained = runSummary.items || {};
    const lastRunItems = {};
    if (!profile.bestItems || typeof profile.bestItems !== "object") profile.bestItems = {};
    for (const [k, v] of Object.entries(gained)) {
      const n = Math.max(0, Number(v || 0));
      profile.items[k] = (profile.items[k] || 0) + n;
      if (n > 0) lastRunItems[k] = n;
      if (n > (Number(profile.bestItems[k]) || 0)) {
        profile.bestItems[k] = n;
      }
    }
    profile.lastRunItems = lastRunItems;
    const runStars = Math.max(0, Math.round(Number(runSummary.stars) || 0));
    profile.lastRunStars = runStars;
    if (runStars > (Number(profile.bestRunStars) || 0)) profile.bestRunStars = runStars;
    if ((runSummary.highGain || 0) > profile.highGain) profile.highGain = runSummary.highGain;
    if ((runSummary.dinosSaved || 0) > profile.bestDinosSaved) profile.bestDinosSaved = runSummary.dinosSaved;
    saveCurrentProfileToNameCache();

    // Met à jour le classement en RAM
    upsertLocalBoard(buildBoardEntry());

    await pushProfileToFirebase();
  }

  function recordGameResult(gameId, summary) {
    if (!gameId) return null;
    const s = summary || {};
    const won = Boolean(s.won);
    const allowed = getAllowedRecordMetrics(gameId);
    const trackStars = allowed.stars && (s.trackStars !== undefined ? Boolean(s.trackStars) : true);
    const trackTime = allowed.time && (s.trackTime !== undefined ? Boolean(s.trackTime) : true);
    const stars = trackStars ? Math.max(0, Math.round(Number(s.stars) || 0)) : 0;
    const rawTime = trackTime ? Number(s.timeSec) : NaN;
    const timeSec = trackTime && Number.isFinite(rawTime) && rawTime > 0 ? Math.round(rawTime * 10) / 10 : null;
    const last = { won, stars, timeSec };

    if (!allowed.enabled || (!trackStars && !trackTime)) {
      return {
        record: null,
        last,
        isNewRecord: { stars: false, time: false, any: false }
      };
    }

    if (!profile.gameRecords || typeof profile.gameRecords !== "object") profile.gameRecords = {};
    if (!profile.lastGameResults || typeof profile.lastGameResults !== "object") profile.lastGameResults = {};

    const prev = sanitizeGameRecord(profile.gameRecords[gameId]);
    const isNewStars = trackStars && stars > prev.bestStars;
    const isNewTime = trackTime && won && timeSec !== null && (prev.bestTimeSec === null || timeSec < prev.bestTimeSec);

    const next = {
      wins: prev.wins + (won ? 1 : 0),
      plays: prev.plays + 1
    };
    if (trackStars) {
      next.bestStars = Math.max(prev.bestStars, stars);
    }
    if (trackTime) {
      next.bestTimeSec = isNewTime ? timeSec : prev.bestTimeSec;
    }

    profile.gameRecords[gameId] = next;
    profile.lastGameResults[gameId] = last;
    saveCurrentProfileToNameCache();
    upsertLocalBoard(buildBoardEntry());

    if (isFirebaseActive() && !s.deferPush) {
      pushProfileToFirebase();
    }

    return {
      record: next,
      last,
      isNewRecord: {
        stars: isNewStars,
        time: isNewTime,
        any: isNewStars || isNewTime
      }
    };
  }

  async function fetchRawRemoteBoard() {
    if (!isFirebaseActive()) return null;
    const base = fbCfg.databaseURL.replace(/\/+$/, "");
    const boardPath = getLeaderboardPath();
    try {
      const res = await fetch(`${base}/${boardPath}.json`);
      if (res.ok) {
        const obj = await res.json();
        if (obj && typeof obj === "object") {
          return Object.entries(obj)
            .filter(([, x]) => x && typeof x === "object")
            .map(([key, x]) => (x.name ? x : Object.assign({ name: key }, x)));
        }
        return [];
      }
    } catch (_e) {}
    return null;
  }

  async function fetchLeaderboard() {
    const rawRemote = await fetchRawRemoteBoard();
    if (Array.isArray(rawRemote)) {
      absorbRemoteBoardIntoSession(rawRemote);
      const merged = deduplicateBoardByName(rawRemote);
      merged.sort(compareBoardRows);
      return merged.slice(0, 25);
    }
    const localSorted = deduplicateBoardByName(boardCache).sort(compareBoardRows);
    globalBestItemsCache = computeGlobalBestItems(localSorted);
    globalGameRecordsCache = computeGlobalGameRecords(localSorted);
    return localSorted;
  }

  function getGlobalBestItems() {
    if (!globalBestItemsCache || Object.keys(globalBestItemsCache).length === 0) {
      globalBestItemsCache = computeGlobalBestItems(boardCache);
    }
    return globalBestItemsCache;
  }

  function getGlobalGameRecords() {
    if (!globalGameRecordsCache || Object.keys(globalGameRecordsCache).length === 0) {
      globalGameRecordsCache = computeGlobalGameRecords(boardCache);
    }
    return globalGameRecordsCache;
  }

  async function setPlayerName(name) {
    const clean = String(name || "").trim().slice(0, 20);
    if (!clean) return { name: profile.name, restored: false, source: "none", profile };

    const prevKey = normalizePseudo(profile.name);
    const targetKey = normalizePseudo(clean);
    const isSameName = prevKey === targetKey;

    // Sauvegarde le profil actuel dans le cache par pseudo avant de changer
    saveCurrentProfileToNameCache();

    // Même uid anonyme : on conserve les stats en cours lors d'un renommage (et on fusionne si ce pseudo existait déjà ailleurs)
    let nextHighGain = Number(profile.highGain) || 0;
    let nextBestRunStars = Number(profile.bestRunStars) || 0;
    let nextBestDinos = Number(profile.bestDinosSaved) || 0;
    let nextItems = sanitizeNumberMap(profile.items);
    let nextBestItems = sanitizeNumberMap(profile.bestItems);
    let nextGameRecords = mergeGameRecordsMaps(profile.gameRecords, null);
    let restored = false;
    let source = isSameName ? "same" : "renamed";

    const absorbStored = (src, srcLabel) => {
      if (!src || typeof src !== "object") return;
      const hg = Math.max(0, Number(src.highGain) || 0);
      const rs = Math.max(0, Math.round(Number(src.bestRunStars) || 0));
      const ds = Math.max(0, Number(src.bestDinosSaved !== undefined ? src.bestDinosSaved : src.dinosSaved) || 0);
      const bi = sanitizeNumberMap(src.bestItems);
      const gr = mergeGameRecordsMaps(src.gameRecords, null);
      const hasAny = hg > 0 || rs > 0 || ds > 0 || Object.keys(bi).length > 0 || Object.keys(gr).length > 0;
      if (hasAny) {
        restored = true;
        source = srcLabel;
      }
      nextHighGain = Math.max(nextHighGain, hg);
      nextBestRunStars = Math.max(nextBestRunStars, rs);
      nextBestDinos = Math.max(nextBestDinos, ds);
      nextItems = mergeNumberMaps(nextItems, src.items || bi);
      nextBestItems = mergeNumberMaps(nextBestItems, bi);
      nextGameRecords = mergeGameRecordsMaps(nextGameRecords, gr);
    };

    // 1. Cache local par pseudo
    if (profilesByName && profilesByName[targetKey]) {
      absorbStored(profilesByName[targetKey], "local");
    }
    // 2. Cache du classement local
    for (const row of boardCache) {
      if (row && normalizePseudo(row.name) === targetKey) {
        absorbStored(row, "local");
      }
    }

    // Met déjà à jour le nom immédiatement (seul le pseudo est persisté en localStorage)
    profile.name = clean;
    profile.highGain = nextHighGain;
    profile.bestRunStars = nextBestRunStars;
    profile.bestDinosSaved = nextBestDinos;
    profile.items = nextItems;
    profile.bestItems = nextBestItems;
    profile.gameRecords = nextGameRecords;
    savePlayerName(clean);
    saveCurrentProfileToNameCache();

    // 3. Recherche des scores stockés sur Firebase pour ce pseudo
    const rawRemote = await fetchRawRemoteBoard();
    if (Array.isArray(rawRemote)) {
      let foundRemote = false;
      for (const row of rawRemote) {
        if (row && normalizePseudo(row.name) === targetKey) {
          absorbStored(row, "firebase");
          foundRemote = true;
        }
      }
      if (foundRemote) {
        profile.highGain = nextHighGain;
        profile.bestRunStars = nextBestRunStars;
        profile.bestDinosSaved = nextBestDinos;
        profile.items = nextItems;
        profile.bestItems = nextBestItems;
        profile.gameRecords = nextGameRecords;
        saveCurrentProfileToNameCache();
      }
      const mergedRemote = deduplicateBoardByName(rawRemote);
      mergedRemote.sort(compareBoardRows);
      boardCache = mergedRemote.slice(0, 30);
      globalBestItemsCache = computeGlobalBestItems(mergedRemote);
      globalGameRecordsCache = computeGlobalGameRecords(mergedRemote);
    }

    upsertLocalBoard(buildBoardEntry());
    if (isFirebaseActive()) {
      // Entrée indexée par uid : le renommage met simplement à jour le champ "name"
      await pushProfileToFirebase();
    }

    return { name: clean, restored, source, profile };
  }

  function ratingKey(gameId, itemId) {
    return `${gameId}::${itemId}`;
  }

  function getGlobalItemRating(gameId, itemId) {
    const gMap = globalRatingsCache[gameId];
    if (gMap && gMap[itemId] !== undefined) {
      return Math.max(0, Math.round(Number(gMap[itemId]) || 0));
    }
    const lMap = ratingsCache[gameId];
    if (lMap && lMap[itemId] !== undefined) {
      return Math.max(0, Math.round(Number(lMap[itemId]) || 0));
    }
    return 0;
  }

  function getGlobalGameRatings(gameId) {
    if (!gameId) return {};
    const out = {};
    const lMap = ratingsCache[gameId] || {};
    const gMap = globalRatingsCache[gameId] || {};
    const keys = new Set(Object.keys(lMap).concat(Object.keys(gMap)));
    for (const k of keys) {
      out[k] = getGlobalItemRating(gameId, k);
    }
    return out;
  }

  async function fetchAllRatings() {
    if (!isFirebaseActive()) {
      return { ok: true, ratings: Object.assign({}, globalRatingsCache) };
    }
    const base = fbCfg.databaseURL.replace(/\/+$/, "");
    try {
      const res = await fetch(`${base}/ratings.json`);
      if (res.ok) {
        const obj = await res.json();
        const remote = obj && typeof obj === "object" ? obj : {};
        const nextAll = {};
        for (const [gameId, gameObj] of Object.entries(remote)) {
          if (!gameId || !gameObj || typeof gameObj !== "object") continue;
          const nextMap = {};
          for (const [itemId, rawVal] of Object.entries(gameObj)) {
            const baseVal = Math.max(0, Math.round(Number(rawVal) || 0));
            const pending = Number(pendingRatingDeltas[ratingKey(gameId, itemId)]) || 0;
            nextMap[itemId] = Math.max(0, baseVal + pending);
          }
          nextAll[gameId] = nextMap;
        }
        // Inclut aussi les items avec un delta en attente non encore créés sur Firebase
        for (const [k, deltaVal] of Object.entries(pendingRatingDeltas)) {
          if (!deltaVal) continue;
          const sep = k.indexOf("::");
          if (sep <= 0) continue;
          const gid = k.slice(0, sep);
          const iid = k.slice(sep + 2);
          nextAll[gid] = nextAll[gid] || {};
          if (nextAll[gid][iid] === undefined) {
            nextAll[gid][iid] = Math.max(0, Math.round(Number(deltaVal) || 0));
          }
        }
        globalRatingsCache = nextAll;
        return { ok: true, ratings: Object.assign({}, nextAll) };
      }
    } catch (_e) {}
    return { ok: false, ratings: Object.assign({}, globalRatingsCache) };
  }

  async function fetchGameRatings(gameId) {
    if (!gameId) return {};
    if (!isFirebaseActive()) {
      return getGlobalGameRatings(gameId);
    }
    const base = fbCfg.databaseURL.replace(/\/+$/, "");
    try {
      const res = await fetch(`${base}/ratings/${encodeURIComponent(gameId)}.json`);
      if (res.ok) {
        const obj = await res.json();
        const remote = obj && typeof obj === "object" ? obj : {};
        const nextMap = {};
        for (const [itemId, rawVal] of Object.entries(remote)) {
          const baseVal = Math.max(0, Math.round(Number(rawVal) || 0));
          const pending = Number(pendingRatingDeltas[ratingKey(gameId, itemId)]) || 0;
          nextMap[itemId] = Math.max(0, baseVal + pending);
        }
        // Inclut aussi les items avec un delta en attente non encore créés sur Firebase
        const prefix = `${gameId}::`;
        for (const [k, deltaVal] of Object.entries(pendingRatingDeltas)) {
          if (k.startsWith(prefix) && deltaVal) {
            const iid = k.slice(prefix.length);
            if (nextMap[iid] === undefined) {
              nextMap[iid] = Math.max(0, Math.round(Number(deltaVal) || 0));
            }
          }
        }
        globalRatingsCache[gameId] = nextMap;
        return Object.assign({}, nextMap);
      }
    } catch (_e) {}
    return getGlobalGameRatings(gameId);
  }

  async function flushRatingDelta(gameId, itemId) {
    const key = ratingKey(gameId, itemId);
    if (ratingFlushActive[key]) return;
    ratingFlushActive[key] = true;
    try {
      while (pendingRatingDeltas[key] && isFirebaseActive()) {
        const auth = await ensureAuth();
        if (!auth || !auth.idToken) {
          pendingRatingDeltas[key] = 0;
          break;
        }
        const totalPending = Math.round(Number(pendingRatingDeltas[key]) || 0);
        if (!totalPending) break;
        const chunk = Math.max(-10, Math.min(10, totalPending));
        pendingRatingDeltas[key] = totalPending - chunk;

        const base = fbCfg.databaseURL.replace(/\/+$/, "");
        const itemPath = `${base}/ratings/${encodeURIComponent(gameId)}/${encodeURIComponent(itemId)}.json`;
        const writeUrl = `${itemPath}?auth=${encodeURIComponent(auth.idToken)}`;

        let committedVal = null;
        for (let attempt = 0; attempt < 4; attempt++) {
          let getRes = null;
          try {
            getRes = await fetch(itemPath, { headers: { "X-Firebase-ETag": "true" } });
          } catch (_e) {
            try { getRes = await fetch(itemPath); } catch (_e2) { getRes = null; }
          }
          if (!getRes || !getRes.ok) break;
          const etag = getRes.headers && typeof getRes.headers.get === "function" ? getRes.headers.get("etag") : null;
          let remoteVal = 0;
          try {
            const parsed = await getRes.json();
            remoteVal = Math.max(0, Math.round(Number(parsed) || 0));
          } catch (_e) {
            remoteVal = 0;
          }
          const targetVal = Math.max(0, remoteVal + chunk);
          const putHeaders = { "Content-Type": "application/json" };
          if (etag) putHeaders["If-Match"] = etag;
          let putRes = null;
          try {
            putRes = await fetch(writeUrl, { method: "PUT", headers: putHeaders, body: JSON.stringify(targetVal) });
          } catch (_e) {
            break;
          }
          if (putRes.status === 412) {
            continue;
          }
          if (putRes.ok) {
            committedVal = targetVal;
          } else {
            if (putRes.status === 401) {
              invalidateAuthToken();
            }
            console.warn("[DinoAlienSync] Failed to save rating to Firebase:", putRes.status, gameId, itemId);
          }
          break;
        }

        if (committedVal !== null) {
          globalRatingsCache[gameId] = globalRatingsCache[gameId] || {};
          const displayVal = Math.max(0, committedVal + (Number(pendingRatingDeltas[key]) || 0));
          globalRatingsCache[gameId][itemId] = displayVal;
          const cbs = ratingSyncCallbacks[key];
          if (Array.isArray(cbs) && cbs.length > 0) {
            for (const fn of cbs.slice()) {
              try { fn(displayVal); } catch (_e) {}
            }
          }
        }
      }
    } finally {
      ratingFlushActive[key] = false;
      delete ratingSyncCallbacks[key];
    }
  }

  function voteItem(gameId, itemId, delta = 1, onSynced) {
    if (!gameId || !itemId) return { local: 0, global: 0, appliedDelta: 0 };
    ratingsCache[gameId] = ratingsCache[gameId] || {};
    const step = Math.round(Number(delta) || 0);
    const prevLocal = Math.max(0, Math.round(Number(ratingsCache[gameId][itemId]) || 0));
    const nextLocal = Math.max(0, prevLocal + step);
    const appliedDelta = nextLocal - prevLocal;
    ratingsCache[gameId][itemId] = nextLocal;

    globalRatingsCache[gameId] = globalRatingsCache[gameId] || {};
    const prevGlobal = getGlobalItemRating(gameId, itemId);
    const nextGlobal = Math.max(0, prevGlobal + appliedDelta);
    globalRatingsCache[gameId][itemId] = nextGlobal;

    if (appliedDelta !== 0 && isFirebaseActive()) {
      const key = ratingKey(gameId, itemId);
      pendingRatingDeltas[key] = (Number(pendingRatingDeltas[key]) || 0) + appliedDelta;
      if (typeof onSynced === "function") {
        ratingSyncCallbacks[key] = ratingSyncCallbacks[key] || [];
        ratingSyncCallbacks[key].push(onSynced);
      }
      flushRatingDelta(gameId, itemId);
    }

    return { local: nextLocal, global: nextGlobal, appliedDelta };
  }

  function getGameRatings(gameId) {
    return ratingsCache[gameId] || {};
  }

  // ==========================================================================
  // Système unifié de Tags synchronisé sur Firebase Realtime Database (/studioTags)
  // ==========================================================================
  let tagsState = {
    version: 1,
    updatedAt: 0,
    catalog: {},
    minigames: {},
    microgames: {},
    loaded: false
  };
  let registeredBootMinigames = [];
  let tagsFetchPromise = null;
  let tagsSaveQueue = Promise.resolve({ ok: true });

  function sanitizeTagSegment(raw, maxLen = 24) {
    let s = String(raw || "").trim().toLowerCase();
    if (typeof s.normalize === "function") {
      s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    let out = "";
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if ((ch >= "a" && ch <= "z") || (ch >= "0" && ch <= "9") || ch === "_" || ch === "-") {
        out += ch;
      } else if (ch === " " || ch === "/" || ch === ".") {
        if (out.length > 0 && out[out.length - 1] !== "_") out += "_";
      }
      if (out.length >= maxLen) break;
    }
    return out.replace(/^[_-]+|[_-]+$/g, "");
  }

  function sanitizeTagId(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const sep = s.indexOf(":");
    if (sep >= 0) {
      const p = sanitizeTagSegment(s.slice(0, sep), 24);
      const sub = sanitizeTagSegment(s.slice(sep + 1), 24);
      if (p && sub) return `${p}:${sub}`;
      return p || sub;
    }
    return sanitizeTagSegment(s, 32);
  }

  function parseTag(tagId) {
    const full = String(tagId || "").trim();
    const sep = full.indexOf(":");
    if (sep > 0 && sep < full.length - 1) {
      return {
        full,
        parent: full.slice(0, sep),
        sub: full.slice(sep + 1),
        isSubtag: true
      };
    }
    return { full, parent: full, sub: "", isSubtag: false };
  }

  function sortTagIdsHierarchical(ids) {
    const arr = Array.from(new Set((Array.isArray(ids) ? ids : []).map((v) => String(v || "").trim()).filter(Boolean)));
    arr.sort((a, b) => {
      const pa = parseTag(a);
      const pb = parseTag(b);
      if (pa.parent !== pb.parent) return pa.parent.localeCompare(pb.parent);
      if (pa.isSubtag !== pb.isSubtag) return pa.isSubtag ? 1 : -1;
      return pa.sub.localeCompare(pb.sub);
    });
    return arr;
  }

  function extractCleanTagArray(entry) {
    let raw = [];
    if (Array.isArray(entry)) {
      raw = entry;
    } else if (entry && typeof entry === "object") {
      if (Array.isArray(entry.tags)) raw = entry.tags;
      else if (entry.tags && typeof entry.tags === "object") raw = Object.values(entry.tags);
    }
    const out = [];
    for (const v of raw) {
      const tid = sanitizeTagId(v);
      if (tid && !out.includes(tid)) out.push(tid);
    }
    return out;
  }

  function getMinigameTagKey(gameMeta) {
    if (!gameMeta) return "";
    if (typeof gameMeta === "string") return gameMeta.trim();
    const uid = String(gameMeta.uid || "").trim();
    if (uid) return uid;
    return String(gameMeta.id || "").trim();
  }

  function getMicrogameTagKey(gameMeta, microMeta) {
    const gid = typeof gameMeta === "string" ? gameMeta.trim() : String((gameMeta && gameMeta.id) || "").trim();
    const mid = typeof microMeta === "string" ? microMeta.trim() : String((microMeta && microMeta.id) || "").trim();
    const muid = microMeta && typeof microMeta === "object" ? String(microMeta.uid || "").trim() : "";
    if (muid) return muid;
    if (gid && mid) return `${gid}__${mid}`;
    return mid;
  }

  function applyTagsToBootMinigames() {
    if (!Array.isArray(registeredBootMinigames)) return;
    for (const g of registeredBootMinigames) {
      if (!g || typeof g !== "object") continue;
      const mgTags = getMinigameTags(g);
      if (mgTags.length > 0 || tagsState.loaded) {
        g.tags = mgTags.slice();
      }
      if (Array.isArray(g.microgames)) {
        for (const mc of g.microgames) {
          if (!mc || typeof mc !== "object") continue;
          const mcTags = getMicrogameTags(g, mc);
          if (mcTags.length > 0 || tagsState.loaded) {
            mc.tags = mcTags.slice();
          }
        }
      }
    }
  }

  function seedTagsFromBoot(bootTags, bootMinigames) {
    if (Array.isArray(bootMinigames)) {
      registeredBootMinigames = bootMinigames;
    }
    if (Array.isArray(bootTags)) {
      for (const tv of bootTags) {
        if (!tv || typeof tv !== "object") continue;
        const tid = sanitizeTagId(tv.id);
        if (!tid) continue;
        if (!tagsState.catalog[tid]) {
          const entry = {
            label: String(tv.label || tid),
            icon: String(tv.icon || "🏷️"),
            color: String(tv.color || "#38bdf8")
          };
          if (tv.system || tid === "pause") entry.system = true;
          if (tv.noTimer || tid === "pause") entry.noTimer = true;
          if (tv.itemId) entry.itemId = String(tv.itemId);
          if (tv.description) entry.description = String(tv.description);
          tagsState.catalog[tid] = entry;
        }
      }
    }
    if (Array.isArray(bootMinigames)) {
      for (const g of bootMinigames) {
        if (!g || typeof g !== "object") continue;
        const gKey = getMinigameTagKey(g);
        if (gKey && !tagsState.minigames[gKey] && Array.isArray(g.tags) && g.tags.length > 0) {
          const clean = extractCleanTagArray(g.tags);
          if (clean.length > 0) {
            tagsState.minigames[gKey] = { id: String(g.id || ""), tags: clean };
            for (const tid of clean) {
              if (!tagsState.catalog[tid]) {
                tagsState.catalog[tid] = { label: tid, icon: "🏷️", color: "#38bdf8" };
              }
            }
          }
        }
        if (Array.isArray(g.microgames)) {
          for (const mc of g.microgames) {
            if (!mc || typeof mc !== "object") continue;
            const mKey = getMicrogameTagKey(g, mc);
            if (mKey && !tagsState.microgames[mKey] && Array.isArray(mc.tags) && mc.tags.length > 0) {
              const clean = extractCleanTagArray(mc.tags);
              if (clean.length > 0) {
                tagsState.microgames[mKey] = { gameId: String(g.id || ""), id: String(mc.id || ""), tags: clean };
                for (const tid of clean) {
                  if (!tagsState.catalog[tid]) {
                    tagsState.catalog[tid] = { label: tid, icon: "🏷️", color: "#38bdf8" };
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  function applyRemoteTags(remote) {
    if (!remote || typeof remote !== "object") {
      tagsState.loaded = true;
      return;
    }
    const nextCat = {};
    if (remote.catalog && typeof remote.catalog === "object") {
      for (const [rawTid, tv] of Object.entries(remote.catalog)) {
        const tid = sanitizeTagId(rawTid);
        if (!tid || !tv || typeof tv !== "object") continue;
        const entry = {
          label: String(tv.label || tid),
          icon: String(tv.icon || "🏷️"),
          color: String(tv.color || "#38bdf8")
        };
        if (tv.system || tid === "pause") entry.system = true;
        if (tv.noTimer || tid === "pause") entry.noTimer = true;
        if (tv.itemId) entry.itemId = String(tv.itemId);
        if (tv.description) entry.description = String(tv.description);
        nextCat[tid] = entry;
      }
    }
    // Conserve aussi les tags système locaux s'ils manquent
    for (const [tid, td] of Object.entries(tagsState.catalog)) {
      if ((td && td.system) || tid === "pause") {
        if (!nextCat[tid]) nextCat[tid] = Object.assign({}, td);
      }
    }
    if (Object.keys(nextCat).length > 0) {
      tagsState.catalog = nextCat;
    }

    const nextMg = {};
    if (remote.minigames && typeof remote.minigames === "object") {
      for (const [k, ev] of Object.entries(remote.minigames)) {
        const tlist = extractCleanTagArray(ev);
        if (tlist.length > 0) {
          nextMg[k] = {
            id: ev && typeof ev === "object" ? String(ev.id || "") : "",
            tags: tlist
          };
        }
      }
    }
    if (Object.keys(nextMg).length > 0) {
      tagsState.minigames = nextMg;
    }

    const nextMc = {};
    if (remote.microgames && typeof remote.microgames === "object") {
      for (const [k, ev] of Object.entries(remote.microgames)) {
        const tlist = extractCleanTagArray(ev);
        if (tlist.length > 0) {
          nextMc[k] = {
            gameId: ev && typeof ev === "object" ? String(ev.gameId || "") : "",
            id: ev && typeof ev === "object" ? String(ev.id || "") : "",
            tags: tlist
          };
        }
      }
    }
    if (Object.keys(nextMc).length > 0) {
      tagsState.microgames = nextMc;
    }
    tagsState.version = Math.max(1, Number(remote.version) || 1);
    tagsState.updatedAt = Number(remote.updatedAt) || Date.now();
    tagsState.loaded = true;
    applyTagsToBootMinigames();
  }

  async function fetchTags(force) {
    if (!isFirebaseActive()) {
      return { ok: false, offline: true, state: tagsState };
    }
    if (tagsFetchPromise && !force) return tagsFetchPromise;
    tagsFetchPromise = (async () => {
      const base = fbCfg.databaseURL.replace(/\/$/, "");
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const auth = await ensureAuth();
        if (!auth || !auth.idToken) {
          return { ok: false, error: "Auth Firebase indisponible", state: tagsState };
        }
        const url = `${base}/studioTags.json?auth=${encodeURIComponent(auth.idToken)}`;
        try {
          const res = await fetch(url);
          if (res.status === 401 && attempt === 0) {
            invalidateAuthToken();
            continue;
          }
          if (!res.ok) {
            return { ok: false, status: res.status, error: `HTTP ${res.status}`, state: tagsState };
          }
          const data = await res.json();
          if (data && typeof data === "object") {
            applyRemoteTags(data);
          } else {
            tagsState.loaded = true;
          }
          return { ok: true, state: tagsState };
        } catch (err) {
          return { ok: false, error: String(err && err.message || "Erreur réseau"), state: tagsState };
        }
      }
      return { ok: false, error: "Auth expirée", state: tagsState };
    })();
    try {
      return await tagsFetchPromise;
    } finally {
      tagsFetchPromise = null;
    }
  }

  function buildTagsPayload() {
    const cleanCat = {};
    for (const [rawTid, td] of Object.entries(tagsState.catalog || {})) {
      const tid = sanitizeTagId(rawTid);
      if (!tid || !td || typeof td !== "object") continue;
      const entry = {
        label: String(td.label || tid),
        icon: String(td.icon || "🏷️"),
        color: String(td.color || "#38bdf8")
      };
      if (td.system || tid === "pause") entry.system = true;
      if (td.noTimer || tid === "pause") entry.noTimer = true;
      if (td.itemId) entry.itemId = String(td.itemId);
      if (td.description) entry.description = String(td.description);
      cleanCat[tid] = entry;
    }
    const cleanMg = {};
    for (const [k, ev] of Object.entries(tagsState.minigames || {})) {
      const tlist = extractCleanTagArray(ev);
      if (tlist.length > 0) {
        cleanMg[k] = { id: ev && typeof ev === "object" ? String(ev.id || "") : "", tags: tlist };
      }
    }
    const cleanMc = {};
    for (const [k, ev] of Object.entries(tagsState.microgames || {})) {
      const tlist = extractCleanTagArray(ev);
      if (tlist.length > 0) {
        cleanMc[k] = {
          gameId: ev && typeof ev === "object" ? String(ev.gameId || "") : "",
          id: ev && typeof ev === "object" ? String(ev.id || "") : "",
          tags: tlist
        };
      }
    }
    const nowMs = Date.now();
    tagsState.updatedAt = nowMs;
    return {
      version: 1,
      updatedAt: nowMs,
      catalog: cleanCat,
      minigames: cleanMg,
      microgames: cleanMc
    };
  }

  function saveTags() {
    if (!isFirebaseActive()) {
      return Promise.resolve({ ok: false, offline: true });
    }
    tagsSaveQueue = tagsSaveQueue.then(async () => {
      const base = fbCfg.databaseURL.replace(/\/$/, "");
      const payload = buildTagsPayload();
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const auth = await ensureAuth();
        if (!auth || !auth.idToken) {
          return { ok: false, error: "Auth Firebase indisponible" };
        }
        const url = `${base}/studioTags.json?auth=${encodeURIComponent(auth.idToken)}`;
        try {
          const res = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          if (res.status === 401 && attempt === 0) {
            invalidateAuthToken();
            continue;
          }
          if (!res.ok) {
            console.warn("[DinoAlienSync] Failed to save studioTags:", res.status);
            return { ok: false, status: res.status, error: `HTTP ${res.status}` };
          }
          return { ok: true };
        } catch (err) {
          return { ok: false, error: String(err && err.message || "Erreur réseau") };
        }
      }
      return { ok: false, error: "Auth expirée" };
    });
    return tagsSaveQueue;
  }

  function getTagCatalog() {
    return tagsState.catalog || {};
  }

  function upsertTag(rawId, label, icon, color) {
    const tid = sanitizeTagId(rawId);
    if (!tid) return "";
    const cat = tagsState.catalog;
    const prev = cat[tid] && typeof cat[tid] === "object" ? cat[tid] : {};
    const parsed = parseTag(tid);
    const parentTd = parsed.isSubtag && cat[parsed.parent] && typeof cat[parsed.parent] === "object"
      ? cat[parsed.parent]
      : {};
    let finalLabel = String(label || "").trim();
    if (!finalLabel) {
      if (prev.label) finalLabel = String(prev.label);
      else if (parsed.isSubtag) finalLabel = parsed.sub;
      else finalLabel = String(rawId || "").trim();
    } else if (parsed.isSubtag && finalLabel.toLowerCase() === String(rawId || "").trim().toLowerCase() && finalLabel.includes(":")) {
      const subLbl = finalLabel.slice(finalLabel.indexOf(":") + 1).trim();
      if (subLbl) finalLabel = subLbl;
    }
    if (!finalLabel) finalLabel = tid;
    const entry = Object.assign({}, prev, {
      label: finalLabel,
      icon: String(icon || "").trim() || String(prev.icon || parentTd.icon || "🏷️"),
      color: String(color || "").trim() || String(prev.color || parentTd.color || "#38bdf8")
    });
    cat[tid] = entry;
    return tid;
  }

  function getMinigameTags(gameMeta) {
    if (!gameMeta) return [];
    const sec = tagsState.minigames || {};
    const key = getMinigameTagKey(gameMeta);
    const gid = typeof gameMeta === "string" ? gameMeta.trim() : String(gameMeta.id || "").trim();
    if (key && sec[key]) return extractCleanTagArray(sec[key]);
    if (gid && key !== gid && sec[gid]) return extractCleanTagArray(sec[gid]);
    if (typeof gameMeta === "object" && Array.isArray(gameMeta.tags)) {
      return extractCleanTagArray(gameMeta.tags);
    }
    return [];
  }

  function setMinigameTags(gameMeta, tags) {
    if (!gameMeta) return [];
    const sec = tagsState.minigames;
    const key = getMinigameTagKey(gameMeta);
    const gid = typeof gameMeta === "string" ? gameMeta.trim() : String(gameMeta.id || "").trim();
    const clean = extractCleanTagArray(tags);
    if (clean.length === 0) {
      if (key) delete sec[key];
      if (gid && gid !== key) delete sec[gid];
    } else if (key) {
      sec[key] = { id: gid, tags: clean };
      if (gid && gid !== key) delete sec[gid];
    }
    if (typeof gameMeta === "object") {
      gameMeta.tags = clean.slice();
    }
    return clean;
  }

  function toggleMinigameTag(gameMeta, tagId, enabled) {
    const tid = sanitizeTagId(tagId);
    if (!tid) return getMinigameTags(gameMeta);
    const cur = getMinigameTags(gameMeta);
    const has = cur.includes(tid);
    if (enabled && !has) cur.push(tid);
    else if (!enabled && has) cur.splice(cur.indexOf(tid), 1);
    return setMinigameTags(gameMeta, cur);
  }

  function getMicrogameTags(gameMeta, microMeta) {
    if (!microMeta) return [];
    const sec = tagsState.microgames || {};
    const key = getMicrogameTagKey(gameMeta, microMeta);
    const gid = typeof gameMeta === "string" ? gameMeta.trim() : String((gameMeta && gameMeta.id) || "").trim();
    const mid = typeof microMeta === "string" ? microMeta.trim() : String(microMeta.id || "").trim();
    const fallbackKey = gid && mid ? `${gid}__${mid}` : mid;
    if (key && sec[key]) return extractCleanTagArray(sec[key]);
    if (fallbackKey && key !== fallbackKey && sec[fallbackKey]) return extractCleanTagArray(sec[fallbackKey]);
    if (typeof microMeta === "object" && Array.isArray(microMeta.tags)) {
      return extractCleanTagArray(microMeta.tags);
    }
    return [];
  }

  function setMicrogameTags(gameMeta, microMeta, tags) {
    if (!microMeta) return [];
    const sec = tagsState.microgames;
    const key = getMicrogameTagKey(gameMeta, microMeta);
    const gid = typeof gameMeta === "string" ? gameMeta.trim() : String((gameMeta && gameMeta.id) || "").trim();
    const mid = typeof microMeta === "string" ? microMeta.trim() : String(microMeta.id || "").trim();
    const fallbackKey = gid && mid ? `${gid}__${mid}` : mid;
    const clean = extractCleanTagArray(tags);
    if (clean.length === 0) {
      if (key) delete sec[key];
      if (fallbackKey && fallbackKey !== key) delete sec[fallbackKey];
    } else if (key) {
      sec[key] = { gameId: gid, id: mid, tags: clean };
      if (fallbackKey && fallbackKey !== key) delete sec[fallbackKey];
    }
    if (typeof microMeta === "object") {
      microMeta.tags = clean.slice();
    }
    return clean;
  }

  function toggleMicrogameTag(gameMeta, microMeta, tagId, enabled) {
    const tid = sanitizeTagId(tagId);
    if (!tid) return getMicrogameTags(gameMeta, microMeta);
    const cur = getMicrogameTags(gameMeta, microMeta);
    const has = cur.includes(tid);
    if (enabled && !has) cur.push(tid);
    else if (!enabled && has) cur.splice(cur.indexOf(tid), 1);
    return setMicrogameTags(gameMeta, microMeta, cur);
  }

  window.DinoAlienSync = {
    configure,
    isFirebaseActive,
    getProfile() { return profile; },
    setPlayerName,
    registerPlayer,
    updateRunProgress,
    publishRun,
    recordGameResult,
    fetchLeaderboard,
    getCachedBoard() { return boardCache.slice(); },
    getGlobalBestItems,
    getGlobalGameRecords,
    voteItem,
    getGameRatings,
    getGlobalGameRatings,
    fetchGameRatings,
    fetchAllRatings,
    resetLocalScores,
    getScoreEpoch() { return Math.max(1, Math.floor(Number(fbCfg.scoreResetEpoch) || 1)); },
    seedTagsFromBoot,
    fetchTags,
    saveTags,
    getTagCatalog,
    upsertTag,
    sanitizeTagId,
    parseTag,
    sortTagIdsHierarchical,
    getMinigameTags,
    setMinigameTags,
    toggleMinigameTag,
    getMicrogameTags,
    setMicrogameTags,
    toggleMicrogameTag
  };
})();
