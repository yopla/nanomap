// Gestionnaire de Parcours & Pauses aléatoires (runtime/journey_manager.js)
(function () {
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

  function getParentTag(tagId) {
    return parseTag(tagId).parent;
  }

  function getSubTag(tagId) {
    return parseTag(tagId).sub;
  }

  function isSubTag(tagId) {
    return parseTag(tagId).isSubtag;
  }

  function tagMatches(tagId, query) {
    const t = String(tagId || "").trim();
    const q = String(query || "").trim();
    if (!t || !q) return false;
    return t === q || t.startsWith(q + ":");
  }

  function tagsMatch(tags, query) {
    const q = String(query || "").trim();
    if (!q) return true;
    if (!Array.isArray(tags)) return false;
    return tags.some((t) => tagMatches(t, q));
  }

  function getSubTagsOf(tags, parentId) {
    const p = String(parentId || "").trim();
    if (!p || !Array.isArray(tags)) return [];
    const prefix = p + ":";
    const out = [];
    for (const raw of tags) {
      const tid = String(raw || "").trim();
      if (tid.startsWith(prefix)) {
        const sub = tid.slice(prefix.length);
        if (sub && !out.includes(sub)) out.push(sub);
      }
    }
    return out;
  }

  function sortTagObjectsHierarchical(tagObjs) {
    const list = Array.isArray(tagObjs) ? tagObjs.slice() : [];
    list.sort((a, b) => {
      const pa = parseTag(a && a.id);
      const pb = parseTag(b && b.id);
      if (pa.parent !== pb.parent) return pa.parent.localeCompare(pb.parent);
      if (pa.isSubtag !== pb.isSubtag) return pa.isSubtag ? 1 : -1;
      return pa.sub.localeCompare(pb.sub);
    });
    return list;
  }

  function randInt(lo, hi) {
    const a = Math.min(lo, hi);
    const b = Math.max(lo, hi);
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  function createJourneyManager(journeyCfg, allGames) {
    const cfg = Object.assign({
      pauseMinInterval: 3,
      pauseMaxInterval: 5,
      endCondition: "lives",
      maxLives: 3,
      targetDinos: 10,
      skipCostsResource: true,
      introDurationSec: 2.8,
      allowNoRepeatWindow: 2,
      weights: {},
      tagFilter: ""
    }, journeyCfg || {});

    let gamesSincePause = 0;
    let nextPauseAt = randInt(Number(cfg.pauseMinInterval) || 3, Number(cfg.pauseMaxInterval) || 5);
    const recentIds = [];
    const recentPauseIds = [];

    function isPauseGame(g) {
      if (!g) return false;
      if (typeof g.restGame === "boolean") return g.restGame;
      return Boolean(g.noTimer || tagsMatch(g.tags, "pause"));
    }

    function getActivePool() {
      let pool = (allGames || []).filter((g) => g && g.enabled !== false && !isPauseGame(g));
      if (cfg.tagFilter) {
        const filtered = pool.filter((g) => tagsMatch(g.tags, cfg.tagFilter));
        if (filtered.length > 0) pool = filtered;
      }
      const vf = cfg.voteFilter;
      if (vf && Array.isArray(vf.types) && vf.types.length > 0 && typeof window !== "undefined" && typeof window.DinoAlienGetGameRatings === "function") {
        const thr = Math.max(0, Number(vf.threshold) || 0);
        const voted = pool.filter((g) => {
          const r = window.DinoAlienGetGameRatings(g, vf.scope === "total" ? "total" : "player") || {};
          const total = Object.values(r).reduce((a, v) => a + (Number(v) || 0), 0);
          return vf.types.some((t) => (t === "none" ? total <= 0 : (Number(r[t]) || 0) > thr));
        });
        if (voted.length > 0) pool = voted;
      }
      return pool;
    }

    function getPausePool() {
      return (allGames || []).filter((g) => g && g.enabled !== false && isPauseGame(g));
    }

    function getGameWeight(g) {
      if (!g) return 0;
      const metaW = Number(g.weight);
      if (Number.isFinite(metaW)) return Math.max(0, metaW);
      const cfgW = cfg.weights && cfg.weights[g.id] !== undefined ? Number(cfg.weights[g.id]) : NaN;
      if (Number.isFinite(cfgW)) return Math.max(0, cfgW);
      return 100;
    }

    function pickWeighted(pool, historyArr) {
      if (!pool || pool.length === 0) return null;
      const hist = historyArr || recentIds;
      const positivePool = pool.filter((g) => getGameWeight(g) > 0);
      const usablePool = positivePool.length > 0 ? positivePool : pool;
      const win = Math.min(usablePool.length - 1, Math.max(0, Number(cfg.allowNoRepeatWindow) || 2));
      const recentSlice = win > 0 ? hist.slice(-win) : [];
      const candidates = usablePool.filter((g) => Boolean(g.allowRepeat) || !recentSlice.includes(g.id));
      const list = candidates.length > 0 ? candidates : usablePool;
      let total = 0;
      for (const g of list) total += Math.max(0, getGameWeight(g));
      if (total <= 0) {
        const uniform = list[Math.floor(Math.random() * list.length)];
        hist.push(uniform.id);
        return uniform;
      }
      let r = Math.random() * total;
      for (const g of list) {
        const w = Math.max(0, getGameWeight(g));
        if (w <= 0) continue;
        r -= w;
        if (r <= 0) {
          hist.push(g.id);
          return g;
        }
      }
      const fallback = list[list.length - 1];
      hist.push(fallback.id);
      return fallback;
    }

    function pickPauseGame() {
      return pickWeighted(getPausePool(), recentPauseIds);
    }

    function nextStep() {
      if (gamesSincePause >= nextPauseAt) {
        gamesSincePause = 0;
        nextPauseAt = randInt(Number(cfg.pauseMinInterval) || 3, Number(cfg.pauseMaxInterval) || 5);
        const pauseGames = getPausePool();
        return { kind: "rest", pauseGames, pauseGame: pickPauseGame() };
      }
      gamesSincePause += 1;
      return { kind: "game", game: pickWeighted(getActivePool(), recentIds) };
    }

    function checkEndOfRun(runState) {
      if (cfg.endCondition === "lives") {
        return runState.lives <= 0;
      }
      if (cfg.endCondition === "target_dinos") {
        return runState.dinosSaved >= (Number(cfg.targetDinos) || 10) || runState.lives <= 0;
      }
      return false; // infinite
    }

    return {
      cfg,
      isPauseGame,
      isRestGame: isPauseGame,
      getPausePool,
      pickPauseGame,
      nextStep,
      checkEndOfRun
    };
  }

  window.DinoAlienTags = {
    parseTag,
    getParentTag,
    getSubTag,
    isSubTag,
    tagMatches,
    tagsMatch,
    getSubTagsOf,
    sortTagObjectsHierarchical
  };
  window.DinoAlienJourney = { createJourneyManager };
})();
