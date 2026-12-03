// Moteur principal Reigns-like à 3 choix + Conseil + Juice (extensions/minigd/3choix/core/engine.js)
(function () {
  const BEST_KEY = "3choix_best_turns";

  const AudioMod = window.TroisChoixAudio;
  const FX = window.TroisChoixFX;
  const AdvisorMod = window.TroisChoixAdvisors;
  const Store = window.TroisChoixStore;

  let gameData = Store.deepClone(window.TroisChoixDefaultData);
  let sdk = null;
  let editorMode = false;
  let started = false;
  let paused = false;
  let resolving = false;
  let pendingConsequenceNext = null;
  let highlightedChoiceIdx = -1;
  let selectedAdvisorIdx = 0;
  let councilRewardedTurn = -1;

  let run = {
    turn: 1,
    values: {},
    unlocked: new Set(),
    blocked: new Set(),
    asked: new Set(),
    unlockedByChoice: new Set(),
    priorityQueue: [],
    currentQuestion: null,
    history: [],
    ended: false,
    unlockedCount: 0,
    blockedCount: 0,
  };

  let params = {
    targetTurns: 25,
    showExactDeltas: false,
    councilHints: true,
    soundEnabled: true,
  };

  let texts = {
    victoryTitle: "L'ABRI A SURVÉCU !",
    defeatTitle: "CHUTE DE L'ABRI",
    returnButtonLabel: "🚀 Retour au biome",
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheDom() {
    els.gameView = $("gameView");
    els.editorView = $("editorView");
    els.turnPill = $("turnPill");
    els.bestPill = $("bestPill");
    els.deckPill = $("deckPill");
    els.btnAudio = $("btnAudio");
    els.btnOpenEditor = $("btnOpenEditor");
    els.btnRestart = $("btnRestart");
    els.btnExit = $("btnExit");
    els.resourcesBar = $("resourcesBar");
    els.stageWrap = $("stageWrap");
    els.cardFrame = $("cardFrame");
    els.cardIllus = $("cardIllus");
    els.cardStamp = $("cardStamp");
    els.cardCategory = $("cardCategory");
    els.cardArcBadge = $("cardArcBadge");
    els.cardAvatar = $("cardAvatar");
    els.cardSpeaker = $("cardSpeaker");
    els.cardTitle = $("cardTitle");
    els.cardText = $("cardText");
    els.consequenceOverlay = $("consequenceOverlay");
    els.consequenceCard = $("consequenceCard");
    els.consequenceKicker = $("consequenceKicker");
    els.consequenceChoice = $("consequenceChoice");
    els.consequenceText = $("consequenceText");
    els.consequenceDeltas = $("consequenceDeltas");
    els.consequenceBranches = $("consequenceBranches");
    els.btnCloseConsequence = $("btnCloseConsequence");
    els.choicesRow = $("choicesRow");
    els.advisorDock = $("advisorDock");
    els.btnCouncil = $("btnCouncil");
    els.councilHintChip = $("councilHintChip");

    els.councilOverlay = $("councilOverlay");
    els.councilCloseBtn = $("councilCloseBtn");
    els.advisorTabs = $("advisorTabs");
    els.advisorPortrait = $("advisorPortrait");
    els.advisorName = $("advisorName");
    els.advisorRole = $("advisorRole");
    els.advisorQuote = $("advisorQuote");
    els.advisorRecBadge = $("advisorRecBadge");
    els.advisorImpacts = $("advisorImpacts");
    els.btnHighlightChoice = $("btnHighlightChoice");

    els.pauseOverlay = $("pauseOverlay");
    els.gameoverOverlay = $("gameoverOverlay");
    els.goIcon = $("goIcon");
    els.goTitle = $("goTitle");
    els.goSubtitle = $("goSubtitle");
    els.goTurns = $("goTurns");
    els.goBest = $("goBest");
    els.goUnlockedCount = $("goUnlockedCount");
    els.goBlockedCount = $("goBlockedCount");
    els.goHistory = $("goHistory");
    els.btnReplay = $("btnReplay");
    els.btnGoEditor = $("btnGoEditor");
    els.btnReturnBiome = $("btnReturnBiome");
  }

  function getBestTurns() {
    try {
      return Math.max(0, Number(localStorage.getItem(BEST_KEY) || 0));
    } catch (_e) {
      return 0;
    }
  }

  function saveBestTurns(v) {
    try {
      if (v > getBestTurns()) localStorage.setItem(BEST_KEY, String(v));
    } catch (_e) {}
  }

  function syncAudioBtn() {
    if (!els.btnAudio) return;
    const on = AudioMod.isEnabled();
    els.btnAudio.textContent = on ? "🔊" : "🔇";
    els.btnAudio.title = on ? "Son activé" : "Son coupé";
  }

  function buildResourcesBar() {
    if (!els.resourcesBar) return;
    els.resourcesBar.innerHTML = "";
    for (const r of gameData.resources) {
      const card = document.createElement("div");
      card.className = "res-card";
      card.dataset.resId = r.id;
      card.style.setProperty("--res-color", r.color || "#fbbf24");
      card.innerHTML = `
        <div class="res-head">
          <span class="res-icon">${r.icon || "⚖️"}</span>
          <span class="res-name">${escapeHtml(r.name)}</span>
          <span class="res-preview-dot" data-preview-for="${r.id}"></span>
        </div>
        <div class="res-track">
          <div class="res-ghost" data-ghost-for="${r.id}"></div>
          <div class="res-fill" data-fill-for="${r.id}"></div>
        </div>
        <div class="res-foot">
          <span class="res-value" data-val-for="${r.id}">50</span>
          <span class="res-danger-lbl" data-danger-for="${r.id}"></span>
        </div>
      `;
      els.resourcesBar.appendChild(card);
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderResources(deltas) {
    let anyDanger = false;
    for (const r of gameData.resources) {
      const val = Math.max(0, Math.min(100, Number(run.values[r.id] !== undefined ? run.values[r.id] : 50)));
      const card = els.resourcesBar.querySelector(`.res-card[data-res-id="${r.id}"]`);
      const fill = els.resourcesBar.querySelector(`[data-fill-for="${r.id}"]`);
      const ghost = els.resourcesBar.querySelector(`[data-ghost-for="${r.id}"]`);
      const valEl = els.resourcesBar.querySelector(`[data-val-for="${r.id}"]`);
      const dangerEl = els.resourcesBar.querySelector(`[data-danger-for="${r.id}"]`);
      if (!card || !fill || !valEl) continue;

      const d = deltas && deltas[r.id] ? Number(deltas[r.id]) : 0;
      if (ghost) {
        ghost.style.width = val + "%";
        ghost.style.background = d > 0 ? "#4ade80" : d < 0 ? "#f87171" : "transparent";
      }
      fill.style.width = val + "%";
      valEl.textContent = String(val);

      const isDanger = val <= 18 || val >= 82;
      if (isDanger) anyDanger = true;
      card.classList.toggle("danger", isDanger);
      if (dangerEl) {
        if (val <= 18) dangerEl.textContent = "⚠️ Bas";
        else if (val >= 82) dangerEl.textContent = "⚠️ Haut";
        else dangerEl.textContent = "";
      }

      if (d !== 0) {
        card.classList.remove("bump-up", "bump-down");
        void card.offsetWidth;
        card.classList.add(d > 0 ? "bump-up" : "bump-down");
        const sign = d > 0 ? "+" : "";
        FX.floatDelta(card, `${sign}${d} ${r.icon}`, d > 0 ? "#4ade80" : "#f87171");
      }
    }
    if (anyDanger && !run.ended) {
      AudioMod.playDangerBeat();
    }
  }

  function ensureThreeChoices(rawChoices) {
    const list = Array.isArray(rawChoices) ? rawChoices.slice(0, 3) : [];
    const fallbacks = [
      { id: "a", label: "Temporiser avec prudence", effects: { peuple: 2, tresor: 2, armee: -1, savoir: 0 }, unlocks: [], blocks: [], resultText: "Vous temporisez pour préserver l'équilibre.", mood: "neutral" },
      { id: "b", label: "Consulter les registres", effects: { peuple: 0, tresor: -3, armee: 0, savoir: 5 }, unlocks: [], blocks: [], resultText: "Une mesure discrète ajuste les priorités.", mood: "mystic" },
      { id: "c", label: "Maintenir le cap actuel", effects: { peuple: 1, tresor: 1, armee: 1, savoir: -2 }, unlocks: [], blocks: [], resultText: "Le conseil maintient la ligne actuelle.", mood: "neutral" },
    ];
    let i = 0;
    while (list.length < 3) {
      list.push(Object.assign({}, fallbacks[i % fallbacks.length], { id: ["a", "b", "c"][list.length] }));
      i++;
    }
    return list;
  }

  function showChoicePreview(choiceIdx) {
    clearChoicePreview();
    const q = run.currentQuestion;
    if (!q || resolving || run.ended) return;
    const choices = ensureThreeChoices(q.choices);
    const choice = choices[choiceIdx];
    if (!choice) return;

    const eff = choice.effects || {};
    for (const r of gameData.resources) {
      const d = Number(eff[r.id] || 0);
      const dot = els.resourcesBar.querySelector(`[data-preview-for="${r.id}"]`);
      if (!dot) continue;
      if (d === 0) {
        dot.className = "res-preview-dot";
        dot.textContent = "";
        continue;
      }
      // Point neutre discret : ne pas trop dévoiler le sens ni l'amplitude du changement
      dot.className = "res-preview-dot active neutral";
      dot.textContent = "•";
    }

    if (els.cardFrame) {
      els.cardFrame.classList.remove("tilt-left", "tilt-center", "tilt-right");
      if (choiceIdx === 0) els.cardFrame.classList.add("tilt-left");
      else if (choiceIdx === 1) els.cardFrame.classList.add("tilt-center");
      else els.cardFrame.classList.add("tilt-right");
    }
    if (els.cardStamp) {
      els.cardStamp.textContent = choice.label;
      els.cardStamp.className = "card-stamp visible c" + choiceIdx;
    }
    AudioMod.playHoverTick();
  }

  function clearChoicePreview() {
    if (els.resourcesBar) {
      els.resourcesBar.querySelectorAll(".res-preview-dot").forEach((dot) => {
        dot.className = "res-preview-dot";
        dot.textContent = "";
      });
    }
    if (els.cardFrame) {
      els.cardFrame.classList.remove("tilt-left", "tilt-center", "tilt-right");
    }
    if (els.cardStamp) {
      els.cardStamp.className = "card-stamp";
      els.cardStamp.textContent = "";
    }
  }

  function renderAdvisorDock() {
    if (!els.advisorDock) return;
    const advisors = (gameData.advisors || []).slice(0, 5);
    els.advisorDock.innerHTML = "";
    advisors.forEach((adv, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "advisor-dock-btn";
      btn.style.setProperty("--adv-color", adv.color || "#fbbf24");
      btn.title = `${adv.name} — ${adv.role}`;
      const shortName = String(adv.name || "").split(" ").pop();
      btn.innerHTML = `<span class="adv-dock-ico">${adv.icon || "🏛️"}</span><span class="adv-dock-lbl">${escapeHtml(shortName)}</span>`;
      btn.addEventListener("click", () => {
        AudioMod.playAdvisorVoice(adv.id);
        openCouncil(idx);
      });
      els.advisorDock.appendChild(btn);
    });
  }

  function updateHudPills() {
    if (els.turnPill) els.turnPill.textContent = `☢️ Jour ${run.turn}`;
    if (els.bestPill) els.bestPill.textContent = `🏆 Record ${Math.max(getBestTurns(), run.turn - 1)}`;
    if (els.deckPill) {
      const avail = getAvailableQuestions().length;
      els.deckPill.textContent = `🃏 ${avail} cartes`;
    }
    if (els.btnCouncil) {
      const advCount = (gameData.advisors || []).length;
      els.btnCouncil.textContent = `🏛️ Conseil (${advCount})`;
    }
    renderAdvisorDock();
    if (sdk) {
      sdk.sendStats(`Tour ${run.turn} • ${run.unlocked.size} débloquées`);
    }
  }

  function getAvailableQuestions() {
    return (gameData.questions || []).filter((q) => {
      if (!q || !q.id) return false;
      if (!run.unlocked.has(q.id)) return false;
      if (run.blocked.has(q.id)) return false;
      if (!q.repeatable && run.asked.has(q.id)) return false;
      if (Number(q.minTurn || 0) > run.turn) return false;
      return true;
    });
  }

  function drawNextQuestion() {
    while (run.priorityQueue.length > 0) {
      const qid = run.priorityQueue.shift();
      const cand = (gameData.questions || []).find((q) => q.id === qid);
      if (cand && run.unlocked.has(cand.id) && !run.blocked.has(cand.id) && (cand.repeatable || !run.asked.has(cand.id))) {
        return cand;
      }
    }

    let pool = getAvailableQuestions();
    if (pool.length === 0) {
      pool = (gameData.questions || []).filter((q) => run.unlocked.has(q.id) && !run.blocked.has(q.id) && (q.repeatable || !run.asked.has(q.id)));
    }
    if (pool.length === 0) return null;

    const nonRepeat = pool.filter((q) => !run.asked.has(q.id));
    const finalPool = nonRepeat.length > 0 ? nonRepeat : pool;

    let totalW = 0;
    for (const q of finalPool) totalW += Math.max(0.1, Number(q.weight || 1));
    let r = Math.random() * totalW;
    for (const q of finalPool) {
      r -= Math.max(0.1, Number(q.weight || 1));
      if (r <= 0) return q;
    }
    return finalPool[0];
  }

  function buildCardIllustrationSvg(q) {
    if (window.TroisChoixIllustrations && typeof window.TroisChoixIllustrations.buildCardIllustrationSvg === "function") {
      return window.TroisChoixIllustrations.buildCardIllustrationSvg(q);
    }
    const accent = String((q && q.portraitColor) || "#f59e0b");
    const cat = String((q && q.category) || "Cour").toLowerCase();
    let motif = "";
    if (cat.includes("ressourc") || cat.includes("économ") || cat.includes("econom")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <rect x="200" y="34" width="120" height="44" rx="10" fill="#b45309" />
          <rect x="206" y="28" width="108" height="14" rx="6" fill="#fbbf24" />
          <circle cx="260" cy="54" r="9" fill="#fef08a" />
          <circle cx="172" cy="60" r="14" fill="#ffd23f" />
          <circle cx="348" cy="58" r="12" fill="#ffd23f" />
          <circle cx="330" cy="66" r="10" fill="#f59e0b" />
        </g>`;
    } else if (cat.includes("protect") || cat.includes("arm")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <path d="M214 20 L236 16 L278 62 L268 72 L226 26 Z" fill="#cbd5e1" />
          <path d="M306 20 L284 16 L242 62 L252 72 L294 26 Z" fill="#e2e8f0" />
          <path d="M260 16 L290 26 L284 60 L260 78 L236 60 L230 26 Z" fill="#ef4444" />
          <path d="M260 25 L278 32 L274 56 L260 68 L246 56 L242 32 Z" fill="#ffd23f" />
        </g>`;
    } else if (cat.includes("science") || cat.includes("magie") || cat.includes("arcan") || cat.includes("myst")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <circle cx="260" cy="48" r="28" fill="#6366f1" />
          <circle cx="252" cy="40" r="14" fill="#38bdf8" opacity="0.7" />
          <ellipse cx="260" cy="48" rx="46" ry="12" fill="none" stroke="#fde68a" stroke-width="3.5" transform="rotate(-14 260 48)" />
          <polygon points="184,26 189,36 200,38 191,45 193,56 184,50 175,56 177,45 168,38 179,36" fill="#ffd23f" />
          <circle cx="336" cy="28" r="7" fill="#f472b6" />
        </g>`;
    } else if (cat.includes("crise") || cat.includes("surface")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <polygon points="260,12 308,76 212,76" fill="#ff5e6c" />
          <rect x="255" y="34" width="10" height="22" rx="4" fill="#fff8e7" />
          <circle cx="260" cy="65" r="5" fill="#fff8e7" />
          <path d="M168 62 Q194 40 218 62" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
          <path d="M302 62 Q328 40 352 62" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
        </g>`;
    } else if (cat.includes("surviv") || cat.includes("peup")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <rect x="176" y="42" width="38" height="42" rx="6" fill="#38bdf8" />
          <rect x="236" y="24" width="48" height="60" rx="8" fill="#38e59d" />
          <rect x="306" y="38" width="38" height="46" rx="6" fill="#fbbf24" />
          <polygon points="232,26 260,8 288,26" fill="#ff5e6c" />
          <circle cx="260" cy="48" r="8" fill="#fff8e7" />
        </g>`;
    } else {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <line x1="210" y1="34" x2="310" y2="34" stroke="#fbbf24" stroke-width="5" stroke-linecap="round" />
          <rect x="255" y="24" width="10" height="52" rx="4" fill="#cbd5e1" />
          <path d="M196 54 L224 54 L210 34 Z" fill="#38bdf8" />
          <path d="M296 54 L324 54 L310 34 Z" fill="#f472b6" />
          <rect x="232" y="70" width="56" height="10" rx="5" fill="#f59e0b" />
        </g>`;
    }
    return `
      <svg viewBox="0 0 520 92" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="tcCardGlow" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.48" />
            <stop offset="100%" stop-color="#11162e" stop-opacity="0.96" />
          </radialGradient>
        </defs>
        <rect width="520" height="92" fill="url(#tcCardGlow)" />
        <g opacity="0.2" fill="#ffffff">
          <circle cx="64" cy="24" r="3" />
          <circle cx="118" cy="64" r="2.5" />
          <circle cx="404" cy="22" r="3" />
          <circle cx="456" cy="58" r="2.5" />
          <circle cx="144" cy="22" r="2" />
          <circle cx="380" cy="70" r="2" />
        </g>
        <path d="M0 78 Q130 62 260 76 T520 72 L520 92 L0 92 Z" fill="rgba(22, 19, 38, 0.45)" />
        ${motif}
      </svg>`;
  }

  function getChoiceSingleHint(choice) {
    const eff = (choice && choice.effects) || {};
    let bestRes = null;
    let bestDelta = 0;
    for (const r of gameData.resources || []) {
      const d = Number(eff[r.id] || 0);
      if (Math.abs(d) > Math.abs(bestDelta)) {
        bestDelta = d;
        bestRes = r;
      }
    }
    if (bestRes && bestDelta !== 0) {
      const arrow = bestDelta > 0 ? (bestDelta >= 12 ? "++" : "+") : (bestDelta <= -12 ? "--" : "-");
      return {
        text: `${bestRes.icon || "⚖️"} ${bestRes.name} ${arrow}`,
        cls: bestDelta > 0 ? "up" : "down",
      };
    }
    if (choice && choice.shortHint) {
      const firstPart = String(choice.shortHint).split("•")[0].trim();
      if (firstPart) return { text: firstPart, cls: "neutral" };
    }
    return { text: "⚖️ Équilibre", cls: "neutral" };
  }

  function renderCurrentQuestion() {
    const q = run.currentQuestion;
    if (!q) {
      finishRun(true, "Règne Légendaire", "Vous avez traversé toutes les crises et épuisé l'ensemble du conseil royal sans faillir !");
      return;
    }

    highlightedChoiceIdx = -1;
    clearChoicePreview();

    if (els.cardFrame) {
      els.cardFrame.style.setProperty("--card-accent", q.portraitColor || "#f59e0b");
      els.cardFrame.classList.remove("fly-0", "fly-1", "fly-2", "deal-in");
      void els.cardFrame.offsetWidth;
      els.cardFrame.classList.add("deal-in");
    }
    if (els.cardIllus) {
      els.cardIllus.innerHTML = buildCardIllustrationSvg(q);
    }
    if (els.cardCategory) els.cardCategory.textContent = q.category || "Cour";
    if (els.cardArcBadge) {
      const isBranch = run.unlockedByChoice.has(q.id);
      els.cardArcBadge.classList.toggle("hidden", !isBranch);
    }
    if (els.cardAvatar) {
      els.cardAvatar.textContent = q.speakerIcon || "📜";
      els.cardAvatar.style.borderColor = q.portraitColor || "#f59e0b";
    }
    if (els.cardSpeaker) els.cardSpeaker.textContent = q.speaker || "Émissaire";
    if (els.cardTitle) els.cardTitle.textContent = q.title || q.id;
    if (els.cardText) els.cardText.textContent = q.text || "";

    if (els.choicesRow) {
      els.choicesRow.innerHTML = "";
      const keys = ["1", "2", "3"];
      ensureThreeChoices(q.choices).forEach((choice, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn c" + idx;
        btn.dataset.choiceIdx = String(idx);
        const hint = getChoiceSingleHint(choice);
        btn.innerHTML = `
          <span class="choice-top">
            <span class="choice-key">${keys[idx]}</span>
            <span class="choice-label">${escapeHtml(choice.label)}</span>
          </span>
          <span class="choice-hint ${hint.cls}">${escapeHtml(hint.text)}</span>
        `;
        btn.addEventListener("mouseenter", () => showChoicePreview(idx));
        btn.addEventListener("mouseleave", clearChoicePreview);
        btn.addEventListener("focus", () => showChoicePreview(idx));
        btn.addEventListener("blur", clearChoicePreview);
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          chooseOption(idx, btn);
        });
        els.choicesRow.appendChild(btn);
      });
    }

    if (els.councilHintChip) {
      els.councilHintChip.textContent = params.councilHints ? "[C]" : "";
      els.councilHintChip.classList.toggle("hidden", !params.councilHints);
    }

    updateHudPills();
    AudioMod.playCardDeal();
  }

  function openConsequenceOverlay(opts) {
    if (!els.consequenceOverlay) {
      if (opts && typeof opts.onClose === "function") opts.onClose();
      return;
    }
    const isDanger = Boolean(opts && opts.isDanger);
    if (els.consequenceCard) els.consequenceCard.classList.toggle("danger", isDanger);
    if (els.consequenceKicker) {
      els.consequenceKicker.textContent = isDanger ? "⚠️ Conséquence critique" : "📜 Conséquence";
    }
    if (els.consequenceChoice) {
      els.consequenceChoice.textContent = opts && opts.choiceLabel ? `« ${opts.choiceLabel} »` : "";
      els.consequenceChoice.classList.toggle("hidden", !(opts && opts.choiceLabel));
    }
    if (els.consequenceText) {
      els.consequenceText.textContent = (opts && opts.resultText) || "Décision enregistrée.";
    }
    if (els.consequenceDeltas) {
      const deltas = (opts && opts.deltas) || {};
      const chips = [];
      for (const r of gameData.resources || []) {
        const d = Number(deltas[r.id] || 0);
        if (d !== 0) {
          chips.push(`<span class="consequence-delta-pill ${d > 0 ? "up" : "down"}">${escapeHtml(r.icon || "⚖️")} ${escapeHtml(r.name)} ${d > 0 ? "+" : ""}${d}</span>`);
        }
      }
      els.consequenceDeltas.innerHTML = chips.join("");
      els.consequenceDeltas.classList.toggle("hidden", chips.length === 0);
    }
    if (els.consequenceBranches) {
      const pills = [];
      ((opts && opts.unlockedTitles) || []).forEach((t) => pills.push(`<span class="branch-pill unlock">🔓 Débloqué : ${escapeHtml(t)}</span>`));
      ((opts && opts.blockedTitles) || []).forEach((t) => pills.push(`<span class="branch-pill block">🚫 Bloqué : ${escapeHtml(t)}</span>`));
      els.consequenceBranches.innerHTML = pills.join("");
      els.consequenceBranches.classList.toggle("hidden", pills.length === 0);
    }
    if (els.btnCloseConsequence) {
      els.btnCloseConsequence.textContent = (opts && opts.buttonLabel) || "Continuer ➔";
    }
    pendingConsequenceNext = (opts && opts.onClose) || null;
    els.consequenceOverlay.classList.add("open");
    if (els.btnCloseConsequence) {
      setTimeout(() => { try { els.btnCloseConsequence.focus(); } catch (_e) {} }, 20);
    }
  }

  function closeConsequenceOverlay() {
    if (!els.consequenceOverlay || !els.consequenceOverlay.classList.contains("open")) return;
    AudioMod.playUiClick();
    els.consequenceOverlay.classList.remove("open");
    const cb = pendingConsequenceNext;
    pendingConsequenceNext = null;
    if (typeof cb === "function") cb();
  }

  function findQuestionTitle(qid) {
    const found = (gameData.questions || []).find((x) => x.id === qid);
    return found ? found.title : qid;
  }

  function chooseOption(idx, btnEl) {
    if (resolving || run.ended || paused || editorMode) return;
    const q = run.currentQuestion;
    const choices = q ? ensureThreeChoices(q.choices) : [];
    if (!q || !choices[idx]) return;
    const choice = choices[idx];

    AudioMod.unlock();
    resolving = true;
    clearChoicePreview();

    if (btnEl) {
      const rect = btnEl.getBoundingClientRect();
      const burstCol = idx === 0 ? "#38bdf8" : idx === 1 ? "#fbbf24" : "#f472b6";
      FX.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, [burstCol, "#ffffff", "#fde047"], 22, "star");
    }

    AudioMod.playChoice(choice.mood);
    if (choice.mood === "danger" && els.stageWrap) {
      FX.shake(els.stageWrap, 7, 260);
    }

    if (els.cardFrame) {
      els.cardFrame.classList.add("fly-" + idx);
    }

    run.asked.add(q.id);
    const deltas = {};
    let lethalRes = null;
    let lethalDir = null;

    for (const r of gameData.resources) {
      const d = Number((choice.effects && choice.effects[r.id]) || 0);
      deltas[r.id] = d;
      const prev = Number(run.values[r.id] !== undefined ? run.values[r.id] : 50);
      const next = Math.max(0, Math.min(100, prev + d));
      run.values[r.id] = next;
      if (d !== 0) AudioMod.playResourceDelta(d);
      if (!lethalRes && (next <= 0 || next >= 100)) {
        lethalRes = r;
        lethalDir = next <= 0 ? "low" : "high";
      }
    }

    const unlockedTitles = [];
    for (const uid of choice.unlocks || []) {
      if (!run.unlocked.has(uid) && !run.blocked.has(uid)) {
        run.unlocked.add(uid);
        run.unlockedByChoice.add(uid);
        run.priorityQueue.push(uid);
        run.unlockedCount++;
        unlockedTitles.push(findQuestionTitle(uid));
      }
    }

    const blockedTitles = [];
    for (const bid of choice.blocks || []) {
      if (!run.blocked.has(bid)) {
        run.blocked.add(bid);
        run.blockedCount++;
        blockedTitles.push(findQuestionTitle(bid));
      }
    }

    if (unlockedTitles.length > 0) AudioMod.playUnlock();
    if (blockedTitles.length > 0) AudioMod.playBlock();

    run.history.unshift({
      turn: run.turn,
      qTitle: q.title,
      choiceLabel: choice.label,
      mood: choice.mood || "neutral",
    });
    if (run.history.length > 8) run.history.pop();

    renderResources(deltas);

    if (run.turn > 0 && run.turn % 10 === 0 && !lethalRes) {
      FX.confettiRain(48);
      AudioMod.playMilestone();
    }

    if (sdk && typeof sdk.reportActivity === "function") {
      const bonus = unlockedTitles.length * 10 + (run.turn % 10 === 0 ? 25 : 0);
      sdk.reportActivity(18 + bonus, { turn: run.turn, unlocked: unlockedTitles.length });
    }

    openConsequenceOverlay({
      isDanger: Boolean(lethalRes || choice.mood === "danger"),
      choiceLabel: choice.label,
      resultText: choice.resultText,
      deltas,
      unlockedTitles,
      blockedTitles,
      buttonLabel: lethalRes ? "Voir le bilan ➔" : "Continuer ➔",
      onClose: () => {
        if (lethalRes) {
          const title = lethalDir === "low" ? lethalRes.lowDeathTitle : lethalRes.highDeathTitle;
          const text = lethalDir === "low" ? lethalRes.lowDeathText : lethalRes.highDeathText;
          resolving = false;
          finishRun(false, title || "Chute de l'Abri", text || "Une jauge vitale a atteint un seuil critique.", lethalRes.icon);
          return;
        }

        run.turn += 1;
        saveBestTurns(run.turn - 1);

        if (params.targetTurns > 0 && run.turn > params.targetTurns) {
          FX.confettiRain(75);
          AudioMod.playMilestone();
          resolving = false;
          finishRun(true, texts.victoryTitle || "L'ABRI A SURVÉCU !", `Vous avez maintenu l'Abri en vie pendant ${params.targetTurns} jours malgré les tempêtes !`, "☢️");
          return;
        }

        run.currentQuestion = drawNextQuestion();
        resolving = false;
        renderCurrentQuestion();
      },
    });
  }

  function finishRun(won, title, subtitle, icon) {
    run.ended = true;
    const survived = Math.max(0, run.turn - 1);
    saveBestTurns(survived);
    const best = getBestTurns();

    if (won) {
      FX.confettiRain(70);
      AudioMod.playMilestone();
    } else {
      AudioMod.playGameOver();
    }

    if (els.goIcon) els.goIcon.textContent = icon || (won ? "👑" : "💀");
    if (els.goTitle) {
      els.goTitle.textContent = title || (won ? texts.victoryTitle : texts.defeatTitle);
      els.goTitle.style.color = won ? "#4ade80" : "#f87171";
    }
    if (els.goSubtitle) els.goSubtitle.textContent = subtitle || "";
    if (els.goTurns) els.goTurns.textContent = String(survived);
    if (els.goBest) els.goBest.textContent = String(best);
    if (els.goUnlockedCount) els.goUnlockedCount.textContent = String(run.unlockedCount);
    if (els.goBlockedCount) els.goBlockedCount.textContent = String(run.blockedCount);
    if (els.goHistory) {
      els.goHistory.innerHTML = run.history.slice(0, 5).map((h) => `
        <div class="go-hist-item">
          <span class="go-hist-turn">T${h.turn}</span>
          <span class="go-hist-q">${escapeHtml(h.qTitle)}</span>
          <span class="go-hist-c">→ ${escapeHtml(h.choiceLabel)}</span>
        </div>
      `).join("");
    }
    if (els.gameoverOverlay) els.gameoverOverlay.classList.add("open");

    if (sdk) {
      if (!won && survived >= 5 && typeof sdk.reportActivity === "function") {
        sdk.reportActivity(30, { kind: "run_end", turns: survived });
      }
      sdk.finish({
        won,
        score: survived,
        stats: {
          turns: survived,
          bestTurns: best,
          unlockedArcs: run.unlockedCount,
          blockedArcs: run.blockedCount,
        },
      });
    }
  }

  function openCouncil(advIdx) {
    if (run.ended || resolving || !run.currentQuestion || !els.councilOverlay) return;
    AudioMod.unlock();
    AudioMod.playCouncilOpen();
    const targetIdx = Number.isInteger(advIdx) ? advIdx : selectedAdvisorIdx;
    renderCouncil(targetIdx);
    els.councilOverlay.classList.add("open");
    if (sdk && typeof sdk.reportActivity === "function" && councilRewardedTurn !== run.turn) {
      councilRewardedTurn = run.turn;
      sdk.reportActivity(8, { kind: "council", turn: run.turn });
    }
  }

  function closeCouncil() {
    if (els.councilOverlay) els.councilOverlay.classList.remove("open");
  }

  function renderCouncil(advIdx) {
    const advisors = gameData.advisors || [];
    if (advisors.length === 0) return;
    selectedAdvisorIdx = Math.max(0, Math.min(advisors.length - 1, advIdx));
    const currentAdv = advisors[selectedAdvisorIdx];

    if (els.advisorTabs) {
      els.advisorTabs.innerHTML = "";
      advisors.forEach((adv, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "advisor-tab" + (idx === selectedAdvisorIdx ? " active" : "");
        btn.style.setProperty("--adv-color", adv.color || "#fbbf24");
        btn.innerHTML = `<span class="adv-tab-icon">${adv.icon || "🏛️"}</span><span>${escapeHtml(adv.name.split(" ")[0])}</span>`;
        btn.addEventListener("click", () => {
          AudioMod.playAdvisorVoice(adv.id);
          renderCouncil(idx);
        });
        els.advisorTabs.appendChild(btn);
      });
    }

    const evaluation = AdvisorMod.evaluateAdvisor(currentAdv, run.currentQuestion, run.values, gameData.resources);
    if (els.advisorPortrait) {
      els.advisorPortrait.textContent = currentAdv.icon || "🏛️";
      els.advisorPortrait.style.borderColor = currentAdv.color || "#fbbf24";
    }
    if (els.advisorName) {
      els.advisorName.textContent = currentAdv.name;
      els.advisorName.style.color = currentAdv.color || "#fbbf24";
    }
    if (els.advisorRole) els.advisorRole.textContent = `${currentAdv.role} • « ${currentAdv.catchphrase || ""} »`;
    if (els.advisorQuote) els.advisorQuote.textContent = evaluation.quote;
    if (els.advisorRecBadge) {
      els.advisorRecBadge.textContent = `Recommande : Choix ${evaluation.recommendedLetter} — ${evaluation.recommendedChoice.label}`;
    }
    if (els.advisorImpacts) {
      const chips = [];
      if (evaluation.hasBranch) {
        chips.push(`<span class="adv-impact-pill branch">🕸️ Conséquences narratives</span>`);
      }
      els.advisorImpacts.innerHTML = chips.join("");
    }
    if (els.btnHighlightChoice) {
      els.btnHighlightChoice.onclick = () => {
        AudioMod.playUiClick();
        highlightedChoiceIdx = evaluation.recommendedIndex;
        closeCouncil();
        highlightChoiceButton(highlightedChoiceIdx);
      };
    }
  }

  function highlightChoiceButton(idx) {
    if (!els.choicesRow) return;
    els.choicesRow.querySelectorAll(".choice-btn").forEach((b, i) => {
      b.classList.toggle("advisor-pick", i === idx);
    });
    const targetBtn = els.choicesRow.querySelector(`.choice-btn[data-choice-idx="${idx}"]`);
    if (targetBtn) {
      const rect = targetBtn.getBoundingClientRect();
      FX.burst(rect.left + rect.width * 0.5, rect.top + 8, "#fbbf24", 16, "star");
    }
  }

  function startNewRun() {
    resolving = false;
    run = {
      turn: 1,
      values: {},
      unlocked: new Set(),
      blocked: new Set(),
      asked: new Set(),
      unlockedByChoice: new Set(),
      priorityQueue: [],
      currentQuestion: null,
      history: [],
      ended: false,
      unlockedCount: 0,
      blockedCount: 0,
    };
    for (const r of gameData.resources) {
      run.values[r.id] = Math.max(5, Math.min(95, Number(r.start !== undefined ? r.start : 50)));
    }
    for (const q of gameData.questions) {
      if (q && q.initialUnlocked !== false) {
        run.unlocked.add(q.id);
      }
    }
    if (run.unlocked.size === 0 && gameData.questions.length > 0) {
      run.unlocked.add(gameData.questions[0].id);
    }

    if (els.gameoverOverlay) els.gameoverOverlay.classList.remove("open");
    if (els.councilOverlay) els.councilOverlay.classList.remove("open");
    if (els.consequenceOverlay) els.consequenceOverlay.classList.remove("open");
    pendingConsequenceNext = null;

    buildResourcesBar();
    renderResources(null);
    run.currentQuestion = drawNextQuestion();
    renderCurrentQuestion();
  }

  function setViewMode(mode) {
    editorMode = mode === "editor";
    if (els.gameView) els.gameView.classList.toggle("hidden", editorMode);
    if (els.editorView) els.editorView.classList.toggle("hidden", !editorMode);
    if (editorMode && window.TroisChoixEditor) {
      window.TroisChoixEditor.open(gameData);
    }
  }

  function applyEditedData(nextData, restartRun) {
    gameData = Store.saveLocalOverride(nextData);
    if (restartRun) {
      setViewMode("game");
      startNewRun();
    }
  }

  function resetDataToDefaults() {
    Store.clearLocalOverride();
    gameData = Store.deepClone(window.TroisChoixDefaultData);
    return gameData;
  }

  function exitGame() {
    if (sdk) {
      sdk.exit();
    } else if (window.parent && window.parent !== window) {
      try { window.parent.postMessage({ type: "minigd_exit", id: "3choix" }, "*"); } catch (_e) {}
    }
  }

  function bindUi() {
    if (els.btnAudio) {
      els.btnAudio.addEventListener("click", () => {
        AudioMod.unlock();
        AudioMod.setEnabled(!AudioMod.isEnabled());
        syncAudioBtn();
        AudioMod.playUiClick();
      });
    }
    if (els.btnOpenEditor) {
      els.btnOpenEditor.addEventListener("click", () => {
        AudioMod.playUiClick();
        setViewMode("editor");
      });
    }
    if (els.btnGoEditor) {
      els.btnGoEditor.addEventListener("click", () => {
        AudioMod.playUiClick();
        if (els.gameoverOverlay) els.gameoverOverlay.classList.remove("open");
        setViewMode("editor");
      });
    }
    if (els.btnRestart) {
      els.btnRestart.addEventListener("click", () => {
        AudioMod.playUiClick();
        startNewRun();
      });
    }
    if (els.btnReplay) {
      els.btnReplay.addEventListener("click", () => {
        AudioMod.playUiClick();
        startNewRun();
      });
    }
    if (els.btnExit) {
      els.btnExit.addEventListener("click", exitGame);
    }
    if (els.btnReturnBiome) {
      els.btnReturnBiome.addEventListener("click", exitGame);
    }
    if (els.btnCouncil) {
      els.btnCouncil.addEventListener("click", openCouncil);
    }
    if (els.councilCloseBtn) {
      els.councilCloseBtn.addEventListener("click", closeCouncil);
    }
    if (els.councilOverlay) {
      els.councilOverlay.addEventListener("click", (ev) => {
        if (ev.target === els.councilOverlay) closeCouncil();
      });
    }
    if (els.btnCloseConsequence) {
      els.btnCloseConsequence.addEventListener("click", closeConsequenceOverlay);
    }
    if (els.consequenceOverlay) {
      els.consequenceOverlay.addEventListener("click", (ev) => {
        if (ev.target === els.consequenceOverlay) closeConsequenceOverlay();
      });
    }

    window.addEventListener("keydown", (ev) => {
      if (editorMode) return;
      const tag = ev.target && ev.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (els.consequenceOverlay && els.consequenceOverlay.classList.contains("open")) {
        if (ev.key === "Enter" || ev.key === " " || ev.key === "Escape") {
          ev.preventDefault();
          closeConsequenceOverlay();
        }
        return;
      }
      if (ev.key === "1" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        const b = els.choicesRow && els.choicesRow.querySelector('.choice-btn[data-choice-idx="0"]');
        chooseOption(0, b);
      } else if (ev.key === "2" || ev.key === "ArrowDown") {
        ev.preventDefault();
        const b = els.choicesRow && els.choicesRow.querySelector('.choice-btn[data-choice-idx="1"]');
        chooseOption(1, b);
      } else if (ev.key === "3" || ev.key === "ArrowRight") {
        ev.preventDefault();
        const b = els.choicesRow && els.choicesRow.querySelector('.choice-btn[data-choice-idx="2"]');
        chooseOption(2, b);
      } else if (ev.key === "c" || ev.key === "C") {
        ev.preventDefault();
        if (els.councilOverlay && els.councilOverlay.classList.contains("open")) closeCouncil();
        else openCouncil();
      } else if (ev.key === "Escape" && els.councilOverlay && els.councilOverlay.classList.contains("open")) {
        closeCouncil();
      }
    });
  }

  async function init() {
    cacheDom();
    bindUi();

    const loaded = await Store.loadData();
    gameData = loaded.data;

    const searchParams = new URLSearchParams(window.location.search || "");
    const startInEditor = searchParams.get("mode") === "editor";

    sdk = window.AssemblageMiniGDSDK.create({
      id: "3choix",
      defaultParams: params,
      defaultTexts: texts,
      onConfig(nextParams, nextTexts) {
        Object.assign(params, nextParams || {});
        Object.assign(texts, nextTexts || {});
        if (params.soundEnabled !== undefined) {
          AudioMod.setEnabled(Boolean(params.soundEnabled));
          syncAudioBtn();
        }
        if (els.btnReturnBiome && texts.returnButtonLabel) {
          els.btnReturnBiome.textContent = texts.returnButtonLabel;
        }
      },
      onStart() {
        started = true;
        paused = false;
        if (els.pauseOverlay) els.pauseOverlay.classList.remove("open");
        if (!run.currentQuestion && !editorMode) startNewRun();
      },
      onPause(p) {
        paused = Boolean(p);
        if (els.pauseOverlay) {
          els.pauseOverlay.classList.toggle("open", paused && !run.ended && !editorMode);
        }
      },
      onReset() {
        startNewRun();
      },
      onAction(action) {
        if (action === "open_editor") setViewMode("editor");
        else if (action === "open_game") setViewMode("game");
      },
      onAudioToggle(en) {
        AudioMod.setEnabled(en);
        syncAudioBtn();
      },
      onLootGranted(entries) {
        if (!entries || !entries.length) return;
        FX.burst(window.innerWidth * 0.5, 84, ["#fbbf24", "#73fad1", "#ffffff"], 26, "star");
        AudioMod.playUnlock();
      },
    });

    if (window.TroisChoixEditor) {
      window.TroisChoixEditor.init({
        onApplyAndPlay: (nextData) => applyEditedData(nextData, true),
        onSaveOnly: (nextData) => applyEditedData(nextData, false),
        onResetDefaults: () => resetDataToDefaults(),
        onCloseToGame: () => {
          setViewMode("game");
          startNewRun();
        },
        onExitHost: () => exitGame(),
      });
    }

    syncAudioBtn();
    startNewRun();
    if (startInEditor) {
      setViewMode("editor");
    }

    sdk.ready({
      actionLabel: "🏛️ Conseil",
      stats: `Tour 1 • ${(gameData.questions || []).length} questions`,
    });

    if (window.parent === window && !started) {
      started = true;
    }
  }

  window.TroisChoixEngine = {
    getData: () => gameData,
    setViewMode,
    startNewRun,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
