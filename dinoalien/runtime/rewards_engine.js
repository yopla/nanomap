// Moteur d'évaluation des règles de récompenses (rewards.json) par mini-jeu et micro-jeu (runtime/rewards_engine.js)
(function () {
  const MIN_ITEMS_PER_MINIGAME = 1;
  const MAX_ITEMS_PER_MINIGAME = 10;
  const MIN_STARS_PER_MINIGAME = MIN_ITEMS_PER_MINIGAME;
  const MAX_STARS_PER_MINIGAME = MAX_ITEMS_PER_MINIGAME;

  let itemsCatalog = [];
  let rewardsByGame = {};
  let microRewardsById = {};
  let scoring = {
    dinoSavedPoints: 100,
    winBonus: 50,
    perfectBonus: 75,
    speedBonusMax: 50,
    itemWeights: {}
  };
  let gainMultiplier = 1.0;
  let itemCarry = 0;

  function clamp01(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  function sumBag(bag) {
    let total = 0;
    if (!bag) return 0;
    for (const v of Object.values(bag)) {
      total += Math.max(0, Math.floor(Number(v) || 0));
    }
    return total;
  }

  function configure(data) {
    if (Array.isArray(data.items)) itemsCatalog = data.items;
    if (data.rewardsByGame) rewardsByGame = data.rewardsByGame;
    if (data.microgamesRewards) microRewardsById = data.microgamesRewards;
    if (data.scoring) scoring = Object.assign({}, scoring, data.scoring);
  }

  function setGainMultiplier(mult) {
    const n = Number(mult);
    gainMultiplier = Number.isFinite(n) && n >= 0 ? n : 1.0;
  }

  function getGainMultiplier() {
    return gainMultiplier;
  }

  function resetCarry() {
    itemCarry = 0;
  }

  function applyRuleList(list, bag) {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (!entry || !entry.itemId) continue;
      const amt = Math.max(0, Math.floor(Number(entry.amount) || 0));
      if (amt > 0) bag[entry.itemId] = (bag[entry.itemId] || 0) + amt;
    }
  }

  function scaleGainedMap(gained) {
    if (gainMultiplier === 1) return gained;
    const scaled = {};
    for (const [id, rawAmt] of Object.entries(gained)) {
      const exact = rawAmt * gainMultiplier + itemCarry;
      const amt = Math.max(0, Math.floor(exact + 1e-9));
      itemCarry = Math.max(0, exact - amt);
      if (amt > 0) scaled[id] = amt;
    }
    return scaled;
  }

  function distributeItems(weightsMap, targetTotal) {
    const total = Math.max(0, Math.floor(Number(targetTotal) || 0));
    const out = {};
    if (total <= 0 || !weightsMap) return out;
    const entries = Object.entries(weightsMap)
      .map(([id, w], idx) => ({ id, w: Math.max(0, Number(w) || 0), idx }))
      .filter((e) => e.w > 0);
    if (entries.length === 0) return out;

    const totalWeight = entries.reduce((acc, e) => acc + e.w, 0);
    if (totalWeight <= 0) return out;

    let assigned = 0;
    const parts = entries.map((e) => {
      const exact = (total * e.w) / totalWeight;
      const base = Math.floor(exact);
      assigned += base;
      return { id: e.id, w: e.w, idx: e.idx, base, rem: exact - base };
    });

    let left = total - assigned;
    if (left > 0) {
      const byRem = parts.slice().sort((a, b) => (b.rem - a.rem) || (b.w - a.w) || (a.idx - b.idx));
      for (let i = 0; i < left; i++) {
        byRem[i % byRem.length].base += 1;
      }
    }

    for (const p of parts) {
      if (p.base > 0) out[p.id] = p.base;
    }
    return out;
  }

  function collectRuleWeights(ruleDoc, result) {
    const weights = {};
    if (!ruleDoc || !ruleDoc.rules) return weights;
    const r = ruleDoc.rules;
    applyRuleList(r.onPlay, weights);
    if (result.won) {
      applyRuleList(r.onWin, weights);
      if (result.perfect) applyRuleList(r.onPerfect, weights);
      if (result.timeRatio !== undefined && result.timeRatio >= 0.4) {
        applyRuleList(r.onFast, weights);
      }
      if (r.onScoreThreshold && typeof r.onScoreThreshold === "object") {
        const minS = Number(r.onScoreThreshold.minScore) || 0;
        if ((Number(result.score) || 0) >= minS) {
          applyRuleList(r.onScoreThreshold.items, weights);
        }
      }
    }
    if (Object.keys(weights).length === 0) {
      applyRuleList(r.onWin, weights);
    }
    if (Object.keys(weights).length === 0) {
      applyRuleList(r.onPerfect, weights);
      applyRuleList(r.onFast, weights);
      if (r.onScoreThreshold && typeof r.onScoreThreshold === "object") {
        applyRuleList(r.onScoreThreshold.items, weights);
      }
    }
    return weights;
  }

  function getGameStarsConfig(gameId) {
    const doc = rewardsByGame[gameId];
    const s = (doc && doc.stars && typeof doc.stars === "object") ? doc.stars : {};
    const minStars = Math.max(1, Math.min(10, Math.round(Number(s.minStars !== undefined ? s.minStars : MIN_ITEMS_PER_MINIGAME) || MIN_ITEMS_PER_MINIGAME)));
    const maxStars = Math.max(minStars, Math.min(10, Math.round(Number(s.maxStars !== undefined ? s.maxStars : MAX_ITEMS_PER_MINIGAME) || MAX_ITEMS_PER_MINIGAME)));
    const winBase = Math.max(minStars, Math.min(maxStars, Math.round(Number(s.winBase !== undefined ? s.winBase : 6) || 6)));
    const perfectBonus = Math.max(0, Math.min(5, Math.round(Number(s.perfectBonus !== undefined ? s.perfectBonus : 2) || 0)));
    const fastBonus = Math.max(0, Math.min(5, Math.round(Number(s.fastBonus !== undefined ? s.fastBonus : 2) || 0)));
    const lossMax = Math.max(minStars, Math.min(maxStars, Math.round(Number(s.lossMax !== undefined ? s.lossMax : 5) || 5)));
    return { minStars, maxStars, winBase, perfectBonus, fastBonus, lossMax };
  }

  function getGameMaxStars(gameId) {
    return getGameStarsConfig(gameId).maxStars;
  }

  function normalizeWeightsMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== "object") return out;
    for (const [k, v] of Object.entries(rawMap)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) out[k] = n;
    }
    return out;
  }

  function mixWeightsMaps(mapA, mapB) {
    const sumA = Object.values(mapA).reduce((acc, v) => acc + v, 0);
    const sumB = Object.values(mapB).reduce((acc, v) => acc + v, 0);
    if (sumA <= 0) return mapB;
    if (sumB <= 0) return mapA;
    const out = {};
    const keys = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
    for (const k of keys) {
      const w = 0.5 * ((mapA[k] || 0) / sumA) + 0.5 * ((mapB[k] || 0) / sumB);
      if (w > 0) out[k] = w;
    }
    return out;
  }

  function computeTargetTotal(result, gameId) {
    const res = result || {};
    if (res.skipped) return 0;

    const cfg = getGameStarsConfig(gameId);
    if (res.stars !== undefined && Number.isFinite(Number(res.stars))) {
      return Math.max(cfg.minStars, Math.min(cfg.maxStars, Math.round(Number(res.stars))));
    }

    const won = Boolean(res.won);
    const perfect = Boolean(res.perfect);
    const timeRatio = clamp01(res.timeRatio);
    const progress = res.progress !== undefined ? clamp01(res.progress) : (won ? 1 : 0);

    let rawTotal = cfg.minStars;
    if (won) {
      const perfectBonus = perfect ? cfg.perfectBonus : 0;
      const speedBonus = timeRatio >= 0.55 ? cfg.fastBonus : (timeRatio >= 0.25 ? Math.ceil(cfg.fastBonus / 2) : 0);
      rawTotal = Math.min(cfg.maxStars, cfg.winBase + perfectBonus + speedBonus);
    } else {
      const span = Math.max(0, cfg.lossMax - cfg.minStars);
      rawTotal = Math.max(cfg.minStars, Math.round(cfg.minStars + progress * span));
    }

    const scaled = Math.round(rawTotal * gainMultiplier);
    return Math.max(cfg.minStars, Math.min(cfg.maxStars, scaled));
  }

  function evaluateRules(ruleDoc, result) {
    const gained = {};
    if (!ruleDoc || !ruleDoc.rules) return gained;
    const r = ruleDoc.rules;
    applyRuleList(r.onPlay, gained);
    if (result.won) applyRuleList(r.onWin, gained);
    if (result.perfect) applyRuleList(r.onPerfect, gained);
    if (result.timeRatio !== undefined && result.timeRatio >= 0.4 && result.won) {
      applyRuleList(r.onFast, gained);
    }
    if (r.onScoreThreshold && typeof r.onScoreThreshold === "object") {
      const minS = Number(r.onScoreThreshold.minScore) || 0;
      if ((Number(result.score) || 0) >= minS) {
        applyRuleList(r.onScoreThreshold.items, gained);
      }
    }
    return scaleGainedMap(gained);
  }

  function evaluateMinigame(gameId, result) {
    const res = result || {};
    if (res.skipped) return {};
    const ruleDoc = rewardsByGame[gameId];
    const ruleWeights = collectRuleWeights(ruleDoc, res);
    const fbWeights = normalizeWeightsMap(res.firebaseRatings);
    const source = (ruleDoc && typeof ruleDoc.itemsSource === "string") ? ruleDoc.itemsSource : "rules";
    let weights = ruleWeights;
    if (source === "firebase" && Object.keys(fbWeights).length > 0) {
      weights = fbWeights;
    } else if (source === "mix" && Object.keys(fbWeights).length > 0) {
      weights = mixWeightsMaps(ruleWeights, fbWeights);
    }
    if (Object.keys(weights).length === 0) {
      if (itemsCatalog.length > 0 && itemsCatalog[0] && itemsCatalog[0].id) {
        weights[itemsCatalog[0].id] = 1;
      } else {
        return {};
      }
    }

    const cfg = getGameStarsConfig(gameId);
    const targetTotal = computeTargetTotal(res, gameId);
    const alreadyEarned = Math.max(0, Math.floor(Number(res.alreadyEarned) || 0));
    const remainingCap = Math.max(0, cfg.maxStars - alreadyEarned);
    const toGrant = Math.max(0, Math.min(remainingCap, targetTotal - alreadyEarned));
    return distributeItems(weights, toGrant);
  }

  function evaluateMicrogame(microId, result) {
    const res = result || {};
    const raw = evaluateRules(microRewardsById[microId], res);
    if (res.maxTotal === undefined) return raw;
    const cap = Math.max(0, Math.floor(Number(res.maxTotal) || 0));
    if (sumBag(raw) <= cap) return raw;
    return distributeItems(raw, cap);
  }

  function computeHighGain(itemsMap, dinosSaved, totalScore, multOverride) {
    const mult = multOverride !== undefined && Number.isFinite(Number(multOverride))
      ? Math.max(0, Number(multOverride))
      : gainMultiplier;
    let val = (Number(dinosSaved) || 0) * (Number(scoring.dinoSavedPoints) || 100) * mult + (Number(totalScore) || 0);
    const weights = scoring.itemWeights || {};
    for (const it of itemsCatalog) {
      const cnt = Number((itemsMap && itemsMap[it.id]) || 0);
      const w = weights[it.id] !== undefined ? Number(weights[it.id]) : (Number(it.scoreValue) || 10);
      val += cnt * w;
    }
    return Math.round(val);
  }

  window.DinoAlienRewards = {
    MIN_ITEMS_PER_MINIGAME,
    MAX_ITEMS_PER_MINIGAME,
    MIN_STARS_PER_MINIGAME,
    MAX_STARS_PER_MINIGAME,
    configure,
    setGainMultiplier,
    getGainMultiplier,
    resetCarry,
    sumBag,
    getGameStarsConfig,
    getGameMaxStars,
    computeTargetTotal,
    evaluateMinigame,
    evaluateMicrogame,
    computeHighGain,
    getItemsCatalog() { return itemsCatalog; }
  };
})();
