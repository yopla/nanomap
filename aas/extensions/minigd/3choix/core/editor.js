// Éditeur complet de 3 Choix à 4 onglets (extensions/minigd/3choix/core/editor.js)
(function () {
  const Store = window.TroisChoixStore;
  const AudioMod = window.TroisChoixAudio;

  let working = null;
  let selectedIdx = 0;
  let activeTab = "questions";
  let dirty = false;
  let callbacks = {};

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cacheDom() {
    els.statsPill = $("edStatsPill");
    els.dirtyBadge = $("edDirtyBadge");
    els.btnPlay = $("edBtnPlay");
    els.btnSave = $("edBtnSave");
    els.btnExport = $("edBtnExport");
    els.btnImport = $("edBtnImport");
    els.importInput = $("edImportInput");
    els.btnReset = $("edBtnResetDefaults");
    els.btnExit = $("edBtnExit");
    els.tabs = document.querySelectorAll(".ed-tab");
    els.panes = {
      questions: $("edTabQuestions"),
      graph: $("edTabGraph"),
      resources: $("edTabResources"),
      advisors: $("edTabAdvisors"),
    };

    els.search = $("edSearchInput");
    els.catFilter = $("edCategoryFilter");
    els.statusFilter = $("edStatusFilter");
    els.btnNewQ = $("edBtnNewQ");
    els.btnDupQ = $("edBtnDupQ");
    els.btnDelQ = $("edBtnDelQ");
    els.qCount = $("edQCount");
    els.qList = $("edQList");
    els.qForm = $("edQForm");

    els.graphSummary = $("edGraphSummary");
    els.graphFilter = $("edGraphFilter");
    els.graphSvg = $("edGraphSvg");
    els.graphList = $("edGraphList");

    els.resourcesList = $("edResourcesList");
    els.btnNewAdvisor = $("edBtnNewAdvisor");
    els.advisorsList = $("edAdvisorsList");
  }

  function markDirty(val) {
    dirty = val !== false;
    if (els.dirtyBadge) {
      els.dirtyBadge.textContent = dirty ? "● Modifié" : "✓ Synchronisé";
      els.dirtyBadge.classList.toggle("dirty", dirty);
    }
    updateStatsPill();
  }

  function updateStatsPill() {
    if (!els.statsPill || !working) return;
    const qs = working.questions || [];
    const initCount = qs.filter((q) => q.initialUnlocked !== false).length;
    const advCount = (working.advisors || []).length;
    els.statsPill.textContent = `${qs.length} questions (${initCount} init.) • ${advCount} conseillers`;
  }

  function switchTab(tabKey) {
    activeTab = tabKey;
    els.tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabKey));
    Object.keys(els.panes).forEach((k) => {
      if (els.panes[k]) els.panes[k].classList.toggle("hidden", k !== tabKey);
    });
    if (tabKey === "questions") {
      populateCategoryFilters();
      renderQuestionList();
      renderQuestionForm();
    } else if (tabKey === "graph") {
      renderGraphTab();
    } else if (tabKey === "resources") {
      renderResourcesTab();
    } else if (tabKey === "advisors") {
      renderAdvisorsTab();
    }
  }

  function populateCategoryFilters() {
    if (!working) return;
    const cats = Array.from(new Set((working.questions || []).map((q) => q.category || "Cour"))).sort();
    if (els.catFilter) {
      const prev = els.catFilter.value || "all";
      els.catFilter.innerHTML = `<option value="all">Toutes catégories</option>` + cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      if (cats.includes(prev) || prev === "all") els.catFilter.value = prev;
    }
    if (els.graphFilter) {
      const prevG = els.graphFilter.value || "all";
      els.graphFilter.innerHTML = `<option value="all">Tout le graphe</option>` + cats.map((c) => `<option value="${esc(c)}">Catégorie : ${esc(c)}</option>`).join("");
      if (cats.includes(prevG) || prevG === "all") els.graphFilter.value = prevG;
    }
  }

  function computeReverseLinks() {
    const rev = {};
    for (const q of working.questions || []) {
      rev[q.id] = { unlockedBy: [], blockedBy: [] };
    }
    for (const q of working.questions || []) {
      (q.choices || []).forEach((c, idx) => {
        const letter = ["A", "B", "C"][idx] || "?";
        for (const uid of c.unlocks || []) {
          if (rev[uid]) rev[uid].unlockedBy.push({ id: q.id, title: q.title, choice: letter });
        }
        for (const bid of c.blocks || []) {
          if (rev[bid]) rev[bid].blockedBy.push({ id: q.id, title: q.title, choice: letter });
        }
      });
    }
    return rev;
  }

  function computeReachability() {
    const qs = working.questions || [];
    const byId = new Map(qs.map((q) => [q.id, q]));
    const adj = new Map(qs.map((q) => [q.id, []]));
    const broken = [];
    for (const q of qs) {
      for (const c of q.choices || []) {
        for (const uid of c.unlocks || []) {
          if (byId.has(uid)) adj.get(q.id).push(uid);
          else broken.push(`${q.id} → unlock inconnu (${uid})`);
        }
        for (const bid of c.blocks || []) {
          if (!byId.has(bid)) broken.push(`${q.id} → block inconnu (${bid})`);
        }
      }
    }
    const initIds = qs.filter((q) => q.initialUnlocked !== false).map((q) => q.id);
    const seen = new Set(initIds);
    const queue = initIds.slice();
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nxt of adj.get(cur) || []) {
        if (!seen.has(nxt)) {
          seen.add(nxt);
          queue.push(nxt);
        }
      }
    }
    const unreachable = qs.filter((q) => !seen.has(q.id));
    return { total: qs.length, initCount: initIds.length, reachableCount: seen.size, unreachable, broken };
  }

  function formatChoiceSummary(choice) {
    const resMap = {};
    for (const r of working.resources || []) resMap[r.id] = r.icon || r.id[0];
    const parts = [];
    const eff = (choice && choice.effects) || {};
    for (const r of working.resources || []) {
      const v = Number(eff[r.id] || 0);
      if (v !== 0) {
        parts.push(`<span class="${v > 0 ? "eff-pos" : "eff-neg"}">${resMap[r.id]}${v > 0 ? "+" : ""}${v}</span>`);
      }
    }
    return parts.length ? parts.join(" ") : `<span class="eff-zero">neutre</span>`;
  }

  function renderQuestionList() {
    if (!els.qList || !working) return;
    const term = (els.search ? els.search.value : "").trim().toLowerCase();
    const cat = els.catFilter ? els.catFilter.value : "all";
    const status = els.statusFilter ? els.statusFilter.value : "all";

    const filtered = [];
    (working.questions || []).forEach((q, idx) => {
      if (cat !== "all" && (q.category || "Cour") !== cat) return;
      if (status === "initial" && q.initialUnlocked === false) return;
      if (status === "locked" && q.initialUnlocked !== false) return;
      if (term) {
        const hay = `${q.id} ${q.title} ${q.speaker} ${q.text} ${q.category}`.toLowerCase();
        if (!hay.includes(term)) return;
      }
      filtered.push({ q, idx });
    });

    if (els.qCount) els.qCount.textContent = `${filtered.length} / ${(working.questions || []).length}`;
    els.qList.innerHTML = "";

    for (const item of filtered) {
      const q = item.q;
      const unlocksCnt = (q.choices || []).reduce((acc, c) => acc + (c.unlocks || []).length, 0);
      const blocksCnt = (q.choices || []).reduce((acc, c) => acc + (c.blocks || []).length, 0);
      const row = document.createElement("div");
      row.className = "ed-q-item" + (item.idx === selectedIdx ? " selected" : "");
      row.innerHTML = `
        <div class="ed-q-top">
          <span class="ed-q-icon">${q.speakerIcon || "📜"}</span>
          <span class="ed-q-title">${esc(q.title)}</span>
          <span class="ed-q-badge ${q.initialUnlocked !== false ? "init" : "lock"}">${q.initialUnlocked !== false ? "Initiale" : "Déblocable"}</span>
        </div>
        <div class="ed-q-meta">
          <span>${esc(q.category)}</span>
          <span>•</span>
          <span>${esc(q.id)}</span>
          ${unlocksCnt ? `<span class="ed-tag-u">🔓${unlocksCnt}</span>` : ""}
          ${blocksCnt ? `<span class="ed-tag-b">🚫${blocksCnt}</span>` : ""}
        </div>
        <div class="ed-q-influences">
          ${(q.choices || []).map((c, i) => `<div class="ed-inf-line"><b>${["A", "B", "C"][i]}</b> ${formatChoiceSummary(c)}</div>`).join("")}
        </div>
      `;
      row.addEventListener("click", () => {
        selectedIdx = item.idx;
        AudioMod.playUiClick();
        renderQuestionList();
        renderQuestionForm();
      });
      els.qList.appendChild(row);
    }
  }

  function renderQuestionForm() {
    if (!els.qForm || !working) return;
    const qs = working.questions || [];
    if (qs.length === 0) {
      els.qForm.innerHTML = `<div class="ed-empty">Aucune question. Cliquez sur « + Ajouter » pour en créer une.</div>`;
      return;
    }
    selectedIdx = Math.max(0, Math.min(qs.length - 1, selectedIdx));
    const q = qs[selectedIdx];
    const rev = computeReverseLinks()[q.id] || { unlockedBy: [], blockedBy: [] };
    const otherQuestions = qs.filter((o) => o.id !== q.id);

    const revHtml = `
      <div class="ed-rev-box">
        <div><b>🔓 Débloquée par :</b> ${rev.unlockedBy.length ? rev.unlockedBy.map((x) => `<button type="button" class="ed-link-chip" data-jump-q="${esc(x.id)}">${esc(x.title)} [${x.choice}]</button>`).join(" ") : "<span class='muted'>aucune (pool initial)</span>"}</div>
        <div><b>🚫 Bloquée par :</b> ${rev.blockedBy.length ? rev.blockedBy.map((x) => `<button type="button" class="ed-link-chip danger" data-jump-q="${esc(x.id)}">${esc(x.title)} [${x.choice}]</button>`).join(" ") : "<span class='muted'>aucune</span>"}</div>
      </div>
    `;

    const choicesHtml = (q.choices || []).map((c, cIdx) => {
      const letter = ["A", "B", "C"][cIdx];
      const resInputs = (working.resources || []).map((r) => `
        <label class="ed-eff-field">
          <span>${r.icon} ${esc(r.name)}</span>
          <input type="number" min="-50" max="50" step="1" value="${Number((c.effects && c.effects[r.id]) || 0)}" data-choice-eff="${cIdx}:${r.id}" />
        </label>
      `).join("");

      const unlockTags = (c.unlocks || []).map((uid) => {
        const target = qs.find((x) => x.id === uid);
        return `<span class="ed-rel-chip unlock">🔓 ${esc(target ? target.title : uid)} <button type="button" data-rem-rel="unlocks:${cIdx}:${esc(uid)}">×</button></span>`;
      }).join("");

      const blockTags = (c.blocks || []).map((bid) => {
        const target = qs.find((x) => x.id === bid);
        return `<span class="ed-rel-chip block">🚫 ${esc(target ? target.title : bid)} <button type="button" data-rem-rel="blocks:${cIdx}:${esc(bid)}">×</button></span>`;
      }).join("");

      const qOptions = otherQuestions.map((o) => `<option value="${esc(o.id)}">${esc(o.title)} (${esc(o.id)})</option>`).join("");

      return `
        <div class="ed-choice-card c${cIdx}">
          <div class="ed-choice-head">
            <span class="ed-choice-badge">Choix ${letter}</span>
            <select data-choice-field="${cIdx}:mood">
              <option value="positive" ${c.mood === "positive" ? "selected" : ""}>✨ Positif</option>
              <option value="neutral" ${c.mood === "neutral" ? "selected" : ""}>⚖️ Neutre</option>
              <option value="mystic" ${c.mood === "mystic" ? "selected" : ""}>🔮 Mystique</option>
              <option value="danger" ${c.mood === "danger" ? "selected" : ""}>🔥 Risqué / Tendu</option>
            </select>
          </div>
          <div class="ed-grid-2">
            <label>Libellé du bouton
              <input type="text" value="${esc(c.label)}" data-choice-field="${cIdx}:label" />
            </label>
            <label>Indice court
              <input type="text" value="${esc(c.shortHint || "")}" data-choice-field="${cIdx}:shortHint" />
            </label>
          </div>
          <label>Texte de conséquence après décision
            <input type="text" value="${esc(c.resultText || "")}" data-choice-field="${cIdx}:resultText" />
          </label>
          <div class="ed-eff-grid">${resInputs}</div>
          <div class="ed-rel-row">
            <div class="ed-rel-col">
              <div class="ed-rel-title">🔓 Débloque ces questions :</div>
              <div class="ed-rel-chips">${unlockTags || "<span class='muted'>Aucun déblocage</span>"}</div>
              <div class="ed-rel-add">
                <select id="edAddUnlockSel_${cIdx}">${qOptions}</select>
                <button type="button" class="ed-mini-btn" data-add-rel="unlocks:${cIdx}">+ Ajouter</button>
              </div>
            </div>
            <div class="ed-rel-col">
              <div class="ed-rel-title">🚫 Bloque ces questions :</div>
              <div class="ed-rel-chips">${blockTags || "<span class='muted'>Aucun blocage</span>"}</div>
              <div class="ed-rel-add">
                <select id="edAddBlockSel_${cIdx}">${qOptions}</select>
                <button type="button" class="ed-mini-btn" data-add-rel="blocks:${cIdx}">+ Ajouter</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join("");

    const advInputs = (working.advisors || []).map((a) => `
      <label class="ed-adv-field">
        <span>${a.icon} ${esc(a.name)}</span>
        <input type="text" placeholder="Laisser vide pour avis auto calculé…" value="${esc((q.advice && q.advice[a.id]) || "")}" data-q-advice="${esc(a.id)}" />
      </label>
    `).join("");

    els.qForm.innerHTML = `
      <div class="ed-section">
        <div class="ed-grid-3">
          <label>ID unique
            <input type="text" value="${esc(q.id)}" data-q-field="id" />
          </label>
          <label>Titre
            <input type="text" value="${esc(q.title)}" data-q-field="title" />
          </label>
          <label>Catégorie
            <input type="text" value="${esc(q.category)}" data-q-field="category" />
          </label>
        </div>
        <div class="ed-grid-3">
          <label>Interlocuteur
            <input type="text" value="${esc(q.speaker)}" data-q-field="speaker" />
          </label>
          <label>Icône (Emoji)
            <input type="text" value="${esc(q.speakerIcon)}" data-q-field="speakerIcon" />
          </label>
          <label>Couleur d'accent
            <input type="color" value="${esc(q.portraitColor || "#f59e0b")}" data-q-field="portraitColor" />
          </label>
        </div>
        <label>Question posée au joueur
          <textarea rows="3" data-q-field="text">${esc(q.text)}</textarea>
        </label>
        <div class="ed-flags-row">
          <label class="ed-check"><input type="checkbox" ${q.initialUnlocked !== false ? "checked" : ""} data-q-bool="initialUnlocked" /> Débloquée dès le début</label>
          <label class="ed-check"><input type="checkbox" ${q.repeatable ? "checked" : ""} data-q-bool="repeatable" /> Répétable</label>
          <label class="ed-inline-num">Tour min <input type="number" min="0" max="100" value="${Number(q.minTurn || 0)}" data-q-num="minTurn" /></label>
          <label class="ed-inline-num">Poids <input type="number" min="0.1" max="10" step="0.1" value="${Number(q.weight || 1)}" data-q-num="weight" /></label>
        </div>
        ${revHtml}
      </div>

      <div class="ed-section">
        <div class="ed-section-title">⚖️ Les 3 Choix, Influences & Déblocages/Blocages</div>
        ${choicesHtml}
      </div>

      <div class="ed-section">
        <div class="ed-section-title">🏛️ Répliques personnalisées des conseillers (optionnel)</div>
        <div class="ed-adv-grid">${advInputs}</div>
      </div>
    `;

    bindFormEvents(q);
  }

  function bindFormEvents(q) {
    els.qForm.querySelectorAll("[data-q-field]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.qField;
        const oldId = q.id;
        q[key] = inp.value;
        if (key === "id" && oldId !== q.id && q.id.trim()) {
          const clean = q.id.trim().replace(/\s+/g, "_");
          q.id = clean;
          renameQuestionReferences(oldId, clean);
        }
        markDirty(true);
        renderQuestionList();
      });
    });

    els.qForm.querySelectorAll("[data-q-bool]").forEach((inp) => {
      inp.addEventListener("change", () => {
        q[inp.dataset.qBool] = inp.checked;
        markDirty(true);
        renderQuestionList();
      });
    });

    els.qForm.querySelectorAll("[data-q-num]").forEach((inp) => {
      inp.addEventListener("input", () => {
        q[inp.dataset.qNum] = Number(inp.value) || 0;
        markDirty(true);
      });
    });

    els.qForm.querySelectorAll("[data-choice-field]").forEach((inp) => {
      const evtName = inp.tagName === "SELECT" ? "change" : "input";
      inp.addEventListener(evtName, () => {
        const [idxStr, field] = inp.dataset.choiceField.split(":");
        const c = q.choices[Number(idxStr)];
        if (c) c[field] = inp.value;
        markDirty(true);
      });
    });

    els.qForm.querySelectorAll("[data-choice-eff]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const [idxStr, resId] = inp.dataset.choiceEff.split(":");
        const c = q.choices[Number(idxStr)];
        if (c) {
          c.effects = c.effects || {};
          c.effects[resId] = Math.max(-50, Math.min(50, Math.round(Number(inp.value) || 0)));
          markDirty(true);
          renderQuestionList();
        }
      });
    });

    els.qForm.querySelectorAll("[data-add-rel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [relType, idxStr] = btn.dataset.addRel.split(":");
        const cIdx = Number(idxStr);
        const selId = relType === "unlocks" ? `edAddUnlockSel_${cIdx}` : `edAddBlockSel_${cIdx}`;
        const sel = $(selId);
        if (!sel || !sel.value) return;
        const c = q.choices[cIdx];
        c[relType] = c[relType] || [];
        if (!c[relType].includes(sel.value)) {
          c[relType].push(sel.value);
          AudioMod.playUiClick();
          markDirty(true);
          renderQuestionForm();
          renderQuestionList();
        }
      });
    });

    els.qForm.querySelectorAll("[data-rem-rel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [relType, idxStr, targetId] = btn.dataset.remRel.split(":");
        const c = q.choices[Number(idxStr)];
        if (c && Array.isArray(c[relType])) {
          c[relType] = c[relType].filter((x) => x !== targetId);
          AudioMod.playUiClick();
          markDirty(true);
          renderQuestionForm();
          renderQuestionList();
        }
      });
    });

    els.qForm.querySelectorAll("[data-q-advice]").forEach((inp) => {
      inp.addEventListener("input", () => {
        q.advice = q.advice || {};
        const advId = inp.dataset.qAdvice;
        if (inp.value.trim()) q.advice[advId] = inp.value;
        else delete q.advice[advId];
        markDirty(true);
      });
    });

    els.qForm.querySelectorAll("[data-jump-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        jumpToQuestion(btn.dataset.jumpQ);
      });
    });
  }

  function renameQuestionReferences(oldId, newId) {
    if (!oldId || !newId || oldId === newId) return;
    for (const item of working.questions || []) {
      for (const c of item.choices || []) {
        c.unlocks = (c.unlocks || []).map((x) => (x === oldId ? newId : x));
        c.blocks = (c.blocks || []).map((x) => (x === oldId ? newId : x));
      }
    }
  }

  function jumpToQuestion(qid) {
    const idx = (working.questions || []).findIndex((q) => q.id === qid);
    if (idx < 0) return;
    selectedIdx = idx;
    switchTab("questions");
  }

  function renderGraphTab() {
    if (!working) return;
    const audit = computeReachability();
    const rev = computeReverseLinks();
    const filterCat = els.graphFilter ? els.graphFilter.value : "all";

    if (els.graphSummary) {
      els.graphSummary.innerHTML = `
        <span class="g-pill ok">Total : ${audit.total}</span>
        <span class="g-pill">Initiales : ${audit.initCount}</span>
        <span class="g-pill ${audit.reachableCount === audit.total ? "ok" : "warn"}">Atteignables : ${audit.reachableCount}/${audit.total}</span>
        <span class="g-pill ${audit.broken.length === 0 ? "ok" : "err"}">Liens cassés : ${audit.broken.length}</span>
      `;
    }

    const qs = (working.questions || []).filter((q) => filterCat === "all" || (q.category || "Cour") === filterCat);

    if (els.graphSvg) {
      renderGraphSvg(qs);
    }

    if (els.graphList) {
      els.graphList.innerHTML = qs.map((q) => {
        const r = rev[q.id] || { unlockedBy: [], blockedBy: [] };
        const outs = [];
        (q.choices || []).forEach((c, i) => {
          const ltr = ["A", "B", "C"][i];
          for (const u of c.unlocks || []) outs.push(`<span class="ed-rel-chip unlock">[${ltr}] 🔓 ${esc(u)}</span>`);
          for (const b of c.blocks || []) outs.push(`<span class="ed-rel-chip block">[${ltr}] 🚫 ${esc(b)}</span>`);
        });
        return `
          <div class="g-row">
            <div class="g-row-head">
              <span>${q.speakerIcon || "📜"} <b>${esc(q.title)}</b> <small class="muted">(${esc(q.id)})</small></span>
              <span class="ed-q-badge ${q.initialUnlocked !== false ? "init" : "lock"}">${q.initialUnlocked !== false ? "Initiale" : "Déblocable"}</span>
              <button type="button" class="ed-mini-btn" data-graph-jump="${esc(q.id)}">✏️ Éditer</button>
            </div>
            <div class="g-row-links">
              <div><b>Entrants :</b> ${r.unlockedBy.map((x) => `<span class="ed-rel-chip unlock">← ${esc(x.id)} [${x.choice}]</span>`).join(" ") || "<span class='muted'>—</span>"} ${r.blockedBy.map((x) => `<span class="ed-rel-chip block">⛔ ${esc(x.id)} [${x.choice}]</span>`).join(" ")}</div>
              <div><b>Sortants :</b> ${outs.join(" ") || "<span class='muted'>—</span>"}</div>
            </div>
          </div>
        `;
      }).join("");

      els.graphList.querySelectorAll("[data-graph-jump]").forEach((btn) => {
        btn.addEventListener("click", () => jumpToQuestion(btn.dataset.graphJump));
      });
    }
  }

  function renderGraphSvg(qs) {
    const svg = els.graphSvg;
    const initQs = qs.filter((q) => q.initialUnlocked !== false);
    const lockQs = qs.filter((q) => q.initialUnlocked === false);
    const cols = [initQs, lockQs];
    const rowH = 30;
    const h = Math.max(220, Math.max(initQs.length, lockQs.length) * rowH + 40);
    const w = 780;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.style.height = Math.min(440, h) + "px";

    const pos = new Map();
    cols.forEach((col, cIdx) => {
      const x = cIdx === 0 ? 150 : 620;
      col.forEach((q, rIdx) => {
        pos.set(q.id, { x, y: 28 + rIdx * rowH, q });
      });
    });

    const lines = [];
    for (const q of qs) {
      const p1 = pos.get(q.id);
      if (!p1) continue;
      for (const c of q.choices || []) {
        for (const uid of c.unlocks || []) {
          const p2 = pos.get(uid);
          if (p2) {
            const mx = (p1.x + p2.x) * 0.5;
            lines.push(`<path d="M ${p1.x + 110} ${p1.y} C ${mx} ${p1.y}, ${mx} ${p2.y}, ${p2.x - 110} ${p2.y}" fill="none" stroke="rgba(74,222,128,0.55)" stroke-width="1.6" />`);
          }
        }
        for (const bid of c.blocks || []) {
          const p2 = pos.get(bid);
          if (p2) {
            const mx = (p1.x + p2.x) * 0.5;
            lines.push(`<path d="M ${p1.x + 110} ${p1.y} C ${mx} ${p1.y}, ${mx} ${p2.y}, ${p2.x - 110} ${p2.y}" fill="none" stroke="rgba(248,113,113,0.55)" stroke-dasharray="4 3" stroke-width="1.5" />`);
          }
        }
      }
    }

    const nodes = [];
    pos.forEach((p, qid) => {
      const isInit = p.q.initialUnlocked !== false;
      const fill = isInit ? "#1e293b" : "#271b3d";
      const stroke = isInit ? "#38bdf8" : "#a78bfa";
      const shortTitle = (p.q.title || qid).slice(0, 22);
      nodes.push(`
        <g class="svg-node" data-svg-q="${esc(qid)}" style="cursor:pointer">
          <rect x="${p.x - 110}" y="${p.y - 11}" width="220" height="22" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.2" />
          <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="600">${esc(p.q.speakerIcon || "📜")} ${esc(shortTitle)}</text>
        </g>
      `);
    });

    svg.innerHTML = lines.join("") + nodes.join("");
    svg.querySelectorAll("[data-svg-q]").forEach((g) => {
      g.addEventListener("click", () => jumpToQuestion(g.getAttribute("data-svg-q")));
    });
  }

  function renderResourcesTab() {
    if (!els.resourcesList || !working) return;
    els.resourcesList.innerHTML = (working.resources || []).map((r, idx) => `
      <div class="ed-res-card" style="border-color:${esc(r.color || "#fbbf24")}">
        <div class="ed-res-head">${r.icon || "⚖️"} Ressource #${idx + 1} (${esc(r.id)})</div>
        <div class="ed-grid-4">
          <label>Icône <input type="text" value="${esc(r.icon)}" data-res="${idx}:icon" /></label>
          <label>Nom <input type="text" value="${esc(r.name)}" data-res="${idx}:name" /></label>
          <label>Couleur <input type="color" value="${esc(r.color || "#fbbf24")}" data-res="${idx}:color" /></label>
          <label>Départ (10-90) <input type="number" min="10" max="90" value="${Number(r.start || 50)}" data-res-num="${idx}:start" /></label>
        </div>
        <div class="ed-grid-2">
          <label>Titre défaite à 0 <input type="text" value="${esc(r.lowDeathTitle)}" data-res="${idx}:lowDeathTitle" /></label>
          <label>Titre défaite à 100 <input type="text" value="${esc(r.highDeathTitle)}" data-res="${idx}:highDeathTitle" /></label>
        </div>
        <div class="ed-grid-2">
          <label>Texte défaite à 0 <textarea rows="2" data-res="${idx}:lowDeathText">${esc(r.lowDeathText)}</textarea></label>
          <label>Texte défaite à 100 <textarea rows="2" data-res="${idx}:highDeathText">${esc(r.highDeathText)}</textarea></label>
        </div>
      </div>
    `).join("");

    els.resourcesList.querySelectorAll("[data-res]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const [idxStr, field] = inp.dataset.res.split(":");
        working.resources[Number(idxStr)][field] = inp.value;
        markDirty(true);
      });
    });
    els.resourcesList.querySelectorAll("[data-res-num]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const [idxStr, field] = inp.dataset.resNum.split(":");
        working.resources[Number(idxStr)][field] = Math.max(10, Math.min(90, Number(inp.value) || 50));
        markDirty(true);
      });
    });
  }

  function renderAdvisorsTab() {
    if (!els.advisorsList || !working) return;
    const resOpts = (cur) => [
      `<option value="balanced" ${cur === "balanced" ? "selected" : ""}>⚖️ Équilibre global</option>`,
      ...(working.resources || []).map((r) => `<option value="${esc(r.id)}" ${cur === r.id ? "selected" : ""}>${r.icon} ${esc(r.name)}</option>`),
    ].join("");

    els.advisorsList.innerHTML = (working.advisors || []).map((a, idx) => `
      <div class="ed-res-card" style="border-color:${esc(a.color || "#fbbf24")}">
        <div class="ed-res-head">
          <span>${a.icon || "🏛️"} ${esc(a.name)}</span>
          <button type="button" class="ed-mini-btn danger" data-del-adv="${idx}">🗑️ Supprimer</button>
        </div>
        <div class="ed-grid-4">
          <label>ID <input type="text" value="${esc(a.id)}" data-adv="${idx}:id" /></label>
          <label>Nom <input type="text" value="${esc(a.name)}" data-adv="${idx}:name" /></label>
          <label>Rôle <input type="text" value="${esc(a.role)}" data-adv="${idx}:role" /></label>
          <label>Icône <input type="text" value="${esc(a.icon)}" data-adv="${idx}:icon" /></label>
        </div>
        <div class="ed-grid-3">
          <label>Couleur <input type="color" value="${esc(a.color || "#fbbf24")}" data-adv="${idx}:color" /></label>
          <label>Ressource favorite <select data-adv="${idx}:focusResource">${resOpts(a.focusResource)}</select></label>
          <label>Tempérament
            <select data-adv="${idx}:bias">
              <option value="pragmatic" ${a.bias === "pragmatic" ? "selected" : ""}>Pragmatique</option>
              <option value="hawk" ${a.bias === "hawk" ? "selected" : ""}>Faucon / Militaire</option>
              <option value="mystic" ${a.bias === "mystic" ? "selected" : ""}>Mystique / Savant</option>
              <option value="populist" ${a.bias === "populist" ? "selected" : ""}>Populiste</option>
              <option value="chaotic" ${a.bias === "chaotic" ? "selected" : ""}>Impertinent / Chaotique</option>
            </select>
          </label>
        </div>
        <label>Devise / Catchphrase <input type="text" value="${esc(a.catchphrase || "")}" data-adv="${idx}:catchphrase" /></label>
      </div>
    `).join("");

    els.advisorsList.querySelectorAll("[data-adv]").forEach((inp) => {
      const evt = inp.tagName === "SELECT" ? "change" : "input";
      inp.addEventListener(evt, () => {
        const [idxStr, field] = inp.dataset.adv.split(":");
        working.advisors[Number(idxStr)][field] = inp.value;
        markDirty(true);
      });
    });

    els.advisorsList.querySelectorAll("[data-del-adv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (working.advisors.length <= 1) return;
        working.advisors.splice(Number(btn.dataset.delAdv), 1);
        markDirty(true);
        renderAdvisorsTab();
      });
    });
  }

  function addNewQuestion() {
    const n = (working.questions || []).length + 1;
    const newId = `q_custom_${Date.now().toString().slice(-5)}_${n}`;
    const emptyEffects = {};
    for (const r of working.resources || []) emptyEffects[r.id] = 0;

    const item = {
      id: newId,
      title: `Nouveau Dilemme #${n}`,
      category: "Dilemme Moral",
      speaker: "Médiateur Milo",
      speakerIcon: "🗣️",
      portraitColor: "#38bdf8",
      text: "Une nouvelle crise éclate dans les couloirs de l'Abri. Quelle décision prenez-vous ?",
      initialUnlocked: true,
      repeatable: false,
      weight: 1,
      minTurn: 0,
      advice: {},
      choices: [
        { id: "a", label: "Aider les survivants", shortHint: "Survivants +", effects: Object.assign({}, emptyEffects, { peuple: 10, tresor: -6 }), unlocks: [], blocks: [], resultText: "Les survivants reprennent espoir.", mood: "positive" },
        { id: "b", label: "Préserver les ressources", shortHint: "Ressources +", effects: Object.assign({}, emptyEffects, { tresor: 10, peuple: -6 }), unlocks: [], blocks: [], resultText: "Les réserves de l'Abri sont sécurisées.", mood: "neutral" },
        { id: "c", label: "Tenter une solution science & magie", shortHint: "Science & Magie +", effects: Object.assign({}, emptyEffects, { savoir: 10, armee: -4 }), unlocks: [], blocks: [], resultText: "Le labo arcano-scientifique ouvre une nouvelle piste.", mood: "mystic" },
      ],
    };
    working.questions.push(item);
    selectedIdx = working.questions.length - 1;
    markDirty(true);
    populateCategoryFilters();
    renderQuestionList();
    renderQuestionForm();
  }

  function duplicateQuestion() {
    const qs = working.questions || [];
    if (!qs[selectedIdx]) return;
    const copy = Store.deepClone(qs[selectedIdx]);
    copy.id = `${copy.id}_copie_${Date.now().toString().slice(-4)}`;
    copy.title = `${copy.title} (Copie)`;
    qs.splice(selectedIdx + 1, 0, copy);
    selectedIdx += 1;
    markDirty(true);
    renderQuestionList();
    renderQuestionForm();
  }

  function deleteQuestion() {
    const qs = working.questions || [];
    if (qs.length <= 1 || !qs[selectedIdx]) return;
    const removedId = qs[selectedIdx].id;
    qs.splice(selectedIdx, 1);
    for (const q of qs) {
      for (const c of q.choices || []) {
        c.unlocks = (c.unlocks || []).filter((x) => x !== removedId);
        c.blocks = (c.blocks || []).filter((x) => x !== removedId);
      }
    }
    selectedIdx = Math.max(0, selectedIdx - 1);
    markDirty(true);
    renderQuestionList();
    renderQuestionForm();
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(working, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "3choix_questions.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function open(data) {
    working = Store.deepClone(data || window.TroisChoixDefaultData);
    selectedIdx = 0;
    markDirty(Store.hasLocalOverride());
    switchTab(activeTab);
  }

  function init(cb) {
    callbacks = cb || {};
    cacheDom();

    els.tabs.forEach((t) => {
      t.addEventListener("click", () => {
        AudioMod.playUiClick();
        switchTab(t.dataset.tab);
      });
    });

    if (els.search) els.search.addEventListener("input", renderQuestionList);
    if (els.catFilter) els.catFilter.addEventListener("change", renderQuestionList);
    if (els.statusFilter) els.statusFilter.addEventListener("change", renderQuestionList);
    if (els.graphFilter) els.graphFilter.addEventListener("change", renderGraphTab);

    if (els.btnNewQ) els.btnNewQ.addEventListener("click", addNewQuestion);
    if (els.btnDupQ) els.btnDupQ.addEventListener("click", duplicateQuestion);
    if (els.btnDelQ) els.btnDelQ.addEventListener("click", deleteQuestion);

    if (els.btnNewAdvisor) {
      els.btnNewAdvisor.addEventListener("click", () => {
        const n = (working.advisors || []).length + 1;
        working.advisors.push({
          id: `adv_${Date.now().toString().slice(-4)}`,
          name: `Conseiller #${n}`,
          role: "Éminence Grise",
          icon: "🦉",
          color: "#38bdf8",
          focusResource: "balanced",
          bias: "pragmatic",
          catchphrase: "Tout problème a au moins trois solutions.",
        });
        markDirty(true);
        renderAdvisorsTab();
      });
    }

    if (els.btnSave) {
      els.btnSave.addEventListener("click", () => {
        if (callbacks.onSaveOnly) callbacks.onSaveOnly(working);
        markDirty(false);
        AudioMod.playUnlock();
      });
    }
    if (els.btnPlay) {
      els.btnPlay.addEventListener("click", () => {
        markDirty(false);
        if (callbacks.onApplyAndPlay) callbacks.onApplyAndPlay(working);
      });
    }
    if (els.btnExport) els.btnExport.addEventListener("click", exportJson);
    if (els.btnImport && els.importInput) {
      els.btnImport.addEventListener("click", () => els.importInput.click());
      els.importInput.addEventListener("change", async () => {
        const file = els.importInput.files && els.importInput.files[0];
        if (!file) return;
        try {
          const txt = await file.text();
          working = Store.normalizeData(JSON.parse(txt));
          selectedIdx = 0;
          markDirty(true);
          switchTab(activeTab);
        } catch (_e) {}
        els.importInput.value = "";
      });
    }
    if (els.btnReset) {
      els.btnReset.addEventListener("click", () => {
        if (callbacks.onResetDefaults) {
          working = Store.deepClone(callbacks.onResetDefaults());
          selectedIdx = 0;
          markDirty(false);
          switchTab(activeTab);
        }
      });
    }
    if (els.btnExit) {
      els.btnExit.addEventListener("click", () => {
        if (window.location.search.includes("mode=editor")) {
          if (callbacks.onExitHost) callbacks.onExitHost();
        } else if (callbacks.onCloseToGame) {
          callbacks.onCloseToGame();
        }
      });
    }
  }

  window.TroisChoixEditor = {
    init,
    open,
  };
})();
