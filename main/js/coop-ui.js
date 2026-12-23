// ==================== COOP 2J (WEBRTC + FIREBASE SIGNALING) ====================
const COOP_V5_CATS = ["cat_singularite", "cat_collision", "cat_spore"];
const COOP_CLASSIC_CATS = ["cat_famine", "cat_eruption", "cat_ouragan"];

function coopEnvoiDef() {
  const def = typeof DEFS !== "undefined" ? DEFS.sup_envoi : null;
  return {
    name: def?.name || "Relais d'Envoi",
    icon: def?.icon || "📡"
  };
}

function coopSanitizeBundle(raw) {
  const out = { wood: 0, fish: 0, stone: 0 };
  if (!raw || typeof raw !== "object") return out;
  for (const r of ["wood", "fish", "stone"]) {
    const v = Math.floor(Number(raw[r]) || 0);
    if (Number.isFinite(v) && v > 0) out[r] = Math.min(99, v);
  }
  return out;
}

function coopCleanId(id) {
  return String(id == null ? "" : id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
}

function coopShouldShowMultiUi() {
  return coopIsMultiUiActive();
}

function coopSyncUniverseState() {
  if (typeof CAT_TYPES !== "undefined" && coopUiState.catType !== "random" && !CAT_TYPES.includes(coopUiState.catType)) {
    coopUiState.catType = "random";
  }
  if (typeof PERSO_TYPES !== "undefined" && Array.isArray(coopUiState.selectedChars)) {
    const valid = coopUiState.selectedChars.filter(t => PERSO_TYPES.includes(t));
    coopUiState.selectedChars = valid;
    if (coopUiState.charType === "manual" && !valid.length) {
      coopUiState.charType = "random";
    }
  }
}

function coopResetPerGameState() {
  coopLastBroadcastSig = "";
  coopPendingRematch = false;
  coopEnvoiDraft.send = { wood: 0, fish: 0, stone: 0 };
  coopEnvoiDraft.req = { wood: 0, fish: 0, stone: 0 };
}

function coopUniverseLabel(uid) {
  if (!uid) return "";
  const u = window.SSSA_UNIVERSES?.[uid];
  if (u?.shortLabel) return u.shortLabel;
  if (uid === "island") return "Original Island";
  if (uid === "park") return "Park Astéroïde";
  if (uid === "xeno") return "Ruche Xéno";
  return "";
}

function coopTheme() {
  const isV5 = Boolean(typeof DEFS !== "undefined" && DEFS.monolithe);
  const templeType = isV5 ? "monolithe" : "temple";
  const templeDef = typeof DEFS !== "undefined" ? DEFS[templeType] : null;
  const stoneName = (typeof resName === "function") ? resName("stone", true) : "pierre";
  return {
    templeType,
    templeName: templeDef?.name || (isV5 ? "Monolithe" : "Temple"),
    templeIcon: templeDef?.icon || (isV5 ? "🗿" : "⛩️"),
    woodIco: (typeof IC !== "undefined" && IC.wood) || "🧬",
    fishIco: (typeof IC !== "undefined" && IC.fish) || "⚡",
    stoneIco: (typeof IC !== "undefined" && IC.stone) || "🔮",
    stoneName,
    charsLabel: isV5 ? "Symbiotes" : "Personnages"
  };
}

function coopMapRemoteConfig(rawCfg) {
  const base = rawCfg && typeof rawCfg === "object" ? { ...rawCfg } : coopBuildStartConfig();
  // Map catastrophe type across universes if needed (V5 <-> V4/V3)
  if (typeof CAT_TYPES !== "undefined" && base.catType && base.catType !== "random" && !CAT_TYPES.includes(base.catType)) {
    const i5 = COOP_V5_CATS.indexOf(base.catType);
    const ic = COOP_CLASSIC_CATS.indexOf(base.catType);
    const idx = i5 >= 0 ? i5 : ic;
    base.catType = idx >= 0 && CAT_TYPES[idx] ? CAT_TYPES[idx] : CAT_TYPES[0];
  }
  // Map selected characters across universes if needed
  if (typeof PERSO_TYPES !== "undefined" && Array.isArray(base.selectedChars) && base.selectedChars.length) {
    base.selectedChars = base.selectedChars.map((t, i) => (
      PERSO_TYPES.includes(t) ? t : PERSO_TYPES[i % PERSO_TYPES.length]
    ));
  }
  base.isCoop = true;
  base.useCatastrophe = true;
  base.useCampaign = false;
  return base;
}

function coopIsMultiUiActive() {
  if (typeof isCoopMode === "function" && typeof G !== "undefined" && isCoopMode(G)) return true;
  const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : null;
  return Boolean(snap && ["initializing", "waiting", "joining", "connecting", "connected"].includes(snap.status));
}

function syncCoopUiVisibility() {
  const inCoopGame = typeof isCoopMode === "function" && typeof G !== "undefined" && isCoopMode(G);
  const showMulti = coopIsMultiUiActive();
  const topBtn = document.getElementById("b-coop");
  if (topBtn) topBtn.classList.toggle("hidden", !showMulti);
  const settingsRow = document.getElementById("settings-coop-row");
  if (settingsRow) settingsRow.classList.toggle("hidden", !showMulti);
  const slotsRow = document.getElementById("settings-slots-row");
  if (slotsRow) slotsRow.classList.toggle("hidden", inCoopGame);
}

function renderSettingsCoopMeta() {
  syncCoopUiVisibility();
  const el = document.getElementById("settings-coop-meta");
  if (!el) return;
  const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { status: "idle" };
  if (snap.status === "connected") {
    el.textContent = `Connecté · ${snap.peerName} (${snap.roomId})`;
  } else if (snap.status === "waiting") {
    el.textContent = `Salon ${snap.roomId} en attente…`;
  } else if (snap.status === "connecting" || snap.status === "joining" || snap.status === "initializing") {
    el.textContent = "Connexion en cours…";
  } else {
    el.textContent = "Catastrophe ×2 · Envoi · En ligne";
  }
}

const coopUiState = {
  tab: "create", // "create" | "join"
  playerName: (() => {
    try { return localStorage.getItem("sssa_coop_name") || "Joueur"; } catch (_) { return "Joueur"; }
  })(),
  joinCode: "",
  catType: "random",
  useChars: false,
  charType: "random", // "random" | "manual"
  selectedChars: [],
  isPublic: true,
  lobbyRooms: [],
  lobbyLoading: false,
  lobbyError: "",
  busy: false,
  localError: ""
};
const coopEnvoiDraft = {
  send: { wood: 0, fish: 0, stone: 0 },
  req: { wood: 0, fish: 0, stone: 0 }
};
let coopLastBroadcastSig = "";
let coopPendingRematch = false;
let coopLastShareUrl = "";
let coopLastRoomCode = "";
let coopSeq = 0;

function coopNextId(prefix = "m") {
  coopSeq++;
  return `${prefix}_${Date.now()}_${coopSeq}`;
}

function coopSavePlayerName(val) {
  const cleaned = window.SSSA_COOP ? window.SSSA_COOP.cleanName(val, 24) : String(val || "Joueur").trim().slice(0, 24) || "Joueur";
  coopUiState.playerName = cleaned;
  try { localStorage.setItem("sssa_coop_name", cleaned); } catch (_) {}
}

function coopToggleChar(type) {
  if (typeof PERSO_TYPES === "undefined") return;
  if (type === "random") {
    coopUiState.charType = "random";
    renderCoopModal();
    return;
  }
  if (!Array.isArray(coopUiState.selectedChars)) coopUiState.selectedChars = [];
  if (coopUiState.charType === "random") {
    coopUiState.charType = "manual";
    const valid = coopUiState.selectedChars.filter(t => PERSO_TYPES.includes(t));
    coopUiState.selectedChars = valid.length ? [...valid] : [type];
    if (!coopUiState.selectedChars.includes(type)) {
      if (coopUiState.selectedChars.length < 3) coopUiState.selectedChars.push(type);
      else coopUiState.selectedChars[2] = type;
    }
    renderCoopModal();
    return;
  }
  const idx = coopUiState.selectedChars.indexOf(type);
  if (idx >= 0) {
    coopUiState.selectedChars.splice(idx, 1);
  } else if (coopUiState.selectedChars.length < 3) {
    coopUiState.selectedChars.push(type);
  }
  renderCoopModal();
}

function coopBuildStartConfig() {
  const catType = coopUiState.catType === "random" ? shuffle(CAT_TYPES)[0] : (CAT_TYPES.includes(coopUiState.catType) ? coopUiState.catType : shuffle(CAT_TYPES)[0]);
  let chars = [];
  if (coopUiState.useChars && typeof PERSO_TYPES !== "undefined") {
    if (coopUiState.charType === "manual") {
      const valid = [...new Set((coopUiState.selectedChars || []).filter(t => PERSO_TYPES.includes(t)))].slice(0, 3);
      chars = valid.length >= 3
        ? valid
        : [...valid, ...shuffle(PERSO_TYPES.filter(t => !valid.includes(t))).slice(0, 3 - valid.length)];
    } else {
      chars = shuffle(PERSO_TYPES).slice(0, 3);
    }
  }
  const uni = typeof window.SSSA_GET_UNIVERSE === "function" ? window.SSSA_GET_UNIVERSE() : "";
  return {
    deckOrder: "random",
    universe: uni,
    isCoop: true,
    useChars: !!coopUiState.useChars,
    charType: coopUiState.charType === "manual" ? "manual" : "random",
    selectedChars: chars,
    useCatastrophe: true,
    catType,
    useReconstruire: true,
    useStockage: true,
    useCampaign: false,
    campaignTypes: []
  };
}

function coopBroadcastState(force = false) {
  if (!isCoopMode(G) || !window.SSSA_COOP || !window.SSSA_COOP.isConnected()) return;
  const left = Math.max(0, G.queue.findIndex(x => x.type === "round"));
  const t = totals(G.stock);
  const payload = {
    r: G.r,
    left,
    stockCount: G.stock.length,
    maxSlots: maxSlots(G),
    totals: t,
    monolitheN1: hasMonolitheN1(G),
    roundDone: G.coop.selfRoundDone || 0,
    envoiPaid: !!G.coop.envoiSelfPaid
  };
  const sig = JSON.stringify(payload);
  if (!force && sig === coopLastBroadcastSig) return;
  coopLastBroadcastSig = sig;
  window.SSSA_COOP.send("state_update", payload);
}

function coopUpdateTopDot() {
  syncCoopUiVisibility();
  const dot = document.getElementById("coop-top-dot");
  if (dot) {
    const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { status: "idle" };
    dot.className = "coop-dot";
    if (snap.status === "connected") dot.classList.add("connected");
    else if (snap.status === "waiting" || snap.status === "connecting" || snap.status === "joining" || snap.status === "initializing") dot.classList.add("waiting");
    else if (snap.status === "error" || snap.status === "disconnected") dot.classList.add("error");
  }
  renderSettingsCoopMeta();
}

function renderCoopHud() {
  coopUpdateTopDot();
  const bar = document.getElementById("coop-hud-bar");
  if (!bar) return;
  if (!isCoopMode(G)) {
    bar.classList.add("hidden");
    bar.innerHTML = "";
    document.body?.classList?.remove?.("coop-hud-visible");
    return;
  }
  bar.classList.remove("hidden");
  document.body?.classList?.add?.("coop-hud-visible");
  const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { connected: false, peerOnline: false };
  const dotCls = snap.connected && snap.peerOnline ? "on" : (snap.status === "connecting" || snap.status === "waiting") ? "wait" : "off";
  const pName = escapeHtml(G.coop.peerName || "Partenaire");
  const ps = G.coop.peerState || { r: G.r, left: 0, stockCount: 0, maxSlots: 4, totals: { wood: 0, fish: 0, stone: 0 }, monolitheN1: false };
  const waitTag = isWaitingForPeer(G) ? ` · ⏳` : (G.coop.peerRoundDone >= G.r ? ` · ✓` : ` · ${ps.left}c`);

  const cat = getCatCard(G);
  let catHtml = "";
  if (cat) {
    const edge = currentNode(cat).next?.[0];
    if (edge) {
      const tot = getCatStageTotalCost(cat, edge, G);
      const pr = G.coop.catProgress || { wood: 0, fish: 0, stone: 0 };
      const parts = ["wood", "fish", "stone"]
        .filter(r => tot[r] > 0)
        .map(r => `${Math.min(tot[r], pr[r] || 0)}/${tot[r]}${IC[r]}`);
      catHtml = `<span class="coop-pill cat" title="Catastrophe partagée (×2)">${cat.icon} ${catStageNum(cat)}/3 · ${parts.join(" ")}</span>`;
    } else {
      catHtml = `<span class="coop-pill cat">${cat.icon} 3/3 ✓</span>`;
    }
  }

  const inboxCnt = (G.coop.inbox || []).length;
  const reqCnt = (G.coop.incomingRequests || []).length;
  const totalNotif = inboxCnt + reqCnt;
  const evDef = coopEnvoiDef();
  const envoiOpen = isEnvoiUnlocked(G);
  const envoiCls = inboxCnt > 0 || reqCnt > 0 ? "inbox-alert" : (envoiOpen ? "envoi-ready" : "");
  const envoiLbl = envoiOpen ? `${evDef.icon} Envoi` : `${evDef.icon} ${G.coop.envoiSelfPaid ? "1/2" : "0/2"}`;
  const badgeHtml = totalNotif > 0 ? ` <span class="coop-badge-cnt">${totalNotif}</span>` : "";

  bar.innerHTML = `
    <button type="button" class="coop-pill btn-pill" onclick="openCoopModal()" title="Salon ${escapeHtml(G.coop.roomId)}">
      <span class="dot ${dotCls}"></span>
      <span>${pName} · M${ps.r}${waitTag}</span>
    </button>
    <span class="coop-pill" title="Ressources du partenaire">${fmt(ps.totals) || "0"} (${ps.stockCount}/${ps.maxSlots})</span>
    ${catHtml}
    <button type="button" class="coop-pill btn-pill ${envoiCls}" onclick="openCoopEnvoiModal()" title="${escapeHtml(evDef.name)}">
      <span>${envoiLbl}</span>${badgeHtml}
    </button>`;
}

function buildCardCoopWidgetHtml(card, isDrawer = false) {
  if (!isCoopMode(G)) return "";
  if (card.group === "cat") {
    const edge = currentNode(card).next?.[0];
    if (!edge) return "";
    const tot = getCatStageTotalCost(card, edge, G);
    const pr = G.coop.catProgress || { wood: 0, fish: 0, stone: 0 };
    const chips = ["wood", "fish", "stone"]
      .filter(r => tot[r] > 0)
      .map(r => {
        const p = Math.min(tot[r], pr[r] || 0);
        const done = p >= tot[r];
        return `<span class="cat-prog-chip ${done ? "done" : ""}">${resIconHtml(r, "ri ri-sm")} ${p}/${tot[r]}</span>`;
      }).join("");
    const pau = card.paused === G.r;
    const used = card.used === G.r;
    const qi = getQueueInfo(card.id);
    const canAct = !G.over && !isWaitingForPeer(G) && !pau && !used && (!isDrawer || qi.isTop);
    const rem = getCatRemainingCost(card, edge, G);
    const t = totals(G.stock);
    let quickBtns = "";
    if (canAct) {
      quickBtns = ["wood", "fish", "stone"]
        .filter(r => rem[r] > 0 && t[r] > 0)
        .map(r => `<button type="button" class="btn" style="min-height:36px;padding:4px 10px;font-size:12px;" title="Termine le tour de cette carte" onclick="coopContributeCat('${card.id}', { ${r}: 1 }, ${isDrawer ? "true" : "false"})">+1 ${resIconHtml(r, "ri ri-sm")} <span style="opacity:.7;font-size:10.5px;">(fin)</span></button>`)
        .join("");
    }
    return `<div style="display:flex;flex-direction:column;gap:4px;margin:4px 0;">
      <div class="cat-coop-progress"><span style="font-size:11px;font-weight:800;color:var(--muted);">×2 :</span>${chips}</div>
      ${quickBtns ? `<div class="cat-contrib-row">${quickBtns}</div>` : ""}
    </div>`;
  }
  if (card.type === "sup_envoi") {
    if (card.node === "N1") {
      if (isDrawer) {
        return `<div class="cat-coop-progress"><span class="cat-prog-chip done">✓ Actif (×2)</span></div>`;
      }
      const evDef = coopEnvoiDef();
      return `<div class="cat-coop-progress">
        <span class="cat-prog-chip done">✓ Actif (×2)</span>
        <button type="button" class="btn btn-primary" style="min-height:36px;padding:4px 12px;font-size:12px;" onclick="openCoopEnvoiModal()">${evDef.icon} Ouvrir ${escapeHtml(evDef.name)}</button>
      </div>`;
    }
    const th = coopTheme();
    const selfM = hasMonolitheN1(G);
    const peerM = !!G.coop.peerState?.monolitheN1;
    return `<div class="cat-coop-progress">
      <span class="cat-prog-chip ${selfM ? "done" : ""}">Toi ${th.templeIcon}N1+ ${selfM ? "✓" : "✗"}</span>
      <span class="cat-prog-chip ${G.coop.envoiSelfPaid ? "done" : ""}">Toi 1${th.stoneIco} ${G.coop.envoiSelfPaid ? "✓" : "—"}</span>
      <span class="cat-prog-chip ${peerM ? "done" : ""}">${escapeHtml(G.coop.peerName)} ${th.templeIcon}N1+ ${peerM ? "✓" : "✗"}</span>
      <span class="cat-prog-chip ${G.coop.envoiPeerPaid ? "done" : ""}">${escapeHtml(G.coop.peerName)} 1${th.stoneIco} ${G.coop.envoiPeerPaid ? "✓" : "—"}</span>
    </div>`;
  }
  return "";
}

function coopCheckCatAdvance(catCard, edge) {
  if (!catCard || !edge) return { advanced: false, won: false };
  const rem = getCatRemainingCost(catCard, edge, G);
  if (rem.wood === 0 && rem.fish === 0 && rem.stone === 0) {
    catCard.node = edge.to;
    catCard.paused = G.r;
    G.coop.catProgress = { wood: 0, fish: 0, stone: 0 };
    if (edge.to === "N3") {
      G.over = true;
      G.catResult = "win";
      showLiveBanner(`<span>🏆</span><span><strong>Victoire Coop !</strong> ${catCard.icon} ${catCard.name} maîtrisée en manche ${G.r}/${G.maxR} !</span>`, "trophy");
      return { advanced: true, won: true };
    }
    showLiveBanner(`<span>🔥</span><span><strong>${catCard.icon} ${catCard.name}</strong> passe au stade <strong>N${nodeLevel(edge.to)}</strong> !</span>`, "trophy");
    return { advanced: true, won: false };
  }
  return { advanced: false, won: false };
}

function coopContributeCat(cardId, rawContrib = {}, fromMap = false) {
  if (!isCoopMode(G) || G.over || isWaitingForPeer(G)) return false;
  const card = G.cards.find(c => c.id === cardId);
  if (!card || card.group !== "cat" || card.paused === G.r || card.used === G.r) return false;
  if (fromMap && !getQueueInfo(cardId).isTop) return false;
  const edge = currentNode(card).next?.[0];
  if (!edge) return false;
  const stageFrom = card.node;
  const rem = getCatRemainingCost(card, edge, G);
  const t = totals(G.stock);

  // Optional Méca-Tisseuse -1 discount on a remaining resource
  let discountRes = null;
  if (G.discountReady && G.activeDiscount && rem[G.activeDiscount] > 0) {
    discountRes = G.activeDiscount;
  }

  const contrib = { wood: 0, fish: 0, stone: 0 };
  for (const r of ["wood", "fish", "stone"]) {
    const afterDisc = rem[r] - (discountRes === r ? 1 : 0);
    const want = Math.max(0, Math.floor(Number(rawContrib[r]) || 0));
    contrib[r] = Math.max(0, Math.min(want, afterDisc, t[r]));
  }
  if (sumCost(contrib) === 0 && !discountRes) return false;

  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté — contribution impossible.</span>", "");
    return false;
  }

  if (sumCost(contrib) > 0) pay(G.stock, contrib);
  if (discountRes) {
    G.discountReady = false;
    G.activeDiscount = null;
    G.coop.catProgress[discountRes] = (G.coop.catProgress[discountRes] || 0) + 1;
  }
  for (const r of ["wood", "fish", "stone"]) {
    G.coop.catProgress[r] = (G.coop.catProgress[r] || 0) + contrib[r];
  }

  card.used = G.r;
  clearUndoStack();

  const res = coopCheckCatAdvance(card, edge);
  const sentDesc = fmtNamed(contrib) || (discountRes ? `−1 ${resName(discountRes, true)}` : "");
  if (res.won) {
    G.msg = `🏆 Victoire Coop ! ${card.icon} ${card.name} maîtrisée`;
  } else if (res.advanced) {
    G.msg = `${card.icon} ${card.name} → N${nodeLevel(card.node)} (contrib : ${sentDesc})`;
  } else {
    G.msg = `${card.icon} Contribution : ${sentDesc}`;
  }

  window.SSSA_COOP.send("cat_contribute", {
    stageFrom,
    contrib,
    discountRes,
    newNode: card.node,
    catProgress: { ...G.coop.catProgress },
    won: res.won
  });

  if (fromMap) {
    const qi = getQueueInfo(cardId);
    if (qi.qIdx >= 0) sendQueueIdxToBack(qi.qIdx);
    activeSheetCardId = null;
    closeMapDrawer();
  } else if (typeof rotateQueueCardAfterSheetPlay === "function") {
    rotateQueueCardAfterSheetPlay(card.id);
  }
  syncViews();
  if (fromMap && viewType === "map") focusChoices(true);
  if (typeof checkSurpriseCinematics === "function") checkSurpriseCinematics({ event: "upgrade", card });
  return true;
}

function coopPayEnvoi(cardId = "s_envoi", fromMap = false) {
  if (!isCoopMode(G) || G.over || isWaitingForPeer(G)) return false;
  const card = G.cards.find(c => c.id === cardId || c.type === "sup_envoi");
  if (!card || card.node !== "N0" || card.paused === G.r || card.used === G.r) return false;
  if (fromMap && !getQueueInfo(card.id).isTop) return false;
  const th = coopTheme();
  const evDef = coopEnvoiDef();
  if (!hasMonolitheN1(G)) {
    showLiveBanner(`<span>${th.templeIcon}</span><span>Il te faut d'abord au moins <strong>1 ${escapeHtml(th.templeName)} à N1+</strong> !</span>`, "");
    return false;
  }
  if (G.coop.envoiSelfPaid) {
    showLiveBanner(`<span>${evDef.icon}</span><span>Tu as déjà payé ta part pour ${escapeHtml(evDef.name)}. En attente de <strong>${escapeHtml(G.coop.peerName)}</strong>.</span>`, "");
    return false;
  }
  if (!canAfford(G.stock, { stone: 1 })) {
    showLiveBanner(`<span>${th.stoneIco}</span><span>Il faut <strong>1 ${escapeHtml(th.stoneName.toLowerCase())}</strong> pour activer ${escapeHtml(evDef.name)}.</span>`, "");
    return false;
  }
  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté — activation impossible.</span>", "");
    return false;
  }

  pay(G.stock, { stone: 1 });
  G.coop.envoiSelfPaid = true;
  card.used = G.r;
  clearUndoStack();

  let unlocked = false;
  if (G.coop.envoiPeerPaid) {
    card.node = "N1";
    unlocked = true;
    if (G.discovered) G.discovered.add(card.id);
    showLiveBanner(`<span>${evDef.icon}</span><span><strong>${escapeHtml(evDef.name)} activé !</strong> Envoyez ou demandez des ressources quand vous voulez !</span>`, "trophy");
    G.msg = `${evDef.icon} ${evDef.name} N1 activé !`;
  } else {
    showLiveBanner(`<span>${evDef.icon}</span><span>1${th.stoneIco} versé ! En attente de <strong>${escapeHtml(G.coop.peerName)}</strong> (1${th.stoneIco} + ${escapeHtml(th.templeName)} N1+).</span>`, "");
    G.msg = `${evDef.icon} Envoi : 1${th.stoneIco} payé (1/2)`;
  }

  window.SSSA_COOP.send("envoi_pay", { unlocked });

  if (fromMap) {
    const qi = getQueueInfo(card.id);
    if (qi.qIdx >= 0) sendQueueIdxToBack(qi.qIdx);
    activeSheetCardId = null;
    closeMapDrawer();
  } else if (typeof rotateQueueCardAfterSheetPlay === "function") {
    rotateQueueCardAfterSheetPlay(card.id);
  }
  syncViews();
  if (fromMap && viewType === "map") focusChoices(true);
  return true;
}

function coopFinishRound() {
  if (!isCoopMode(G) || G.over) return;
  G.coop.selfRoundDone = G.r;
  clearUndoStack();
  clearPendingDiscard(false);
  closeMapDrawer();
  if (window.SSSA_COOP) {
    window.SSSA_COOP.send("round_ready", { round: G.r });
  }
  coopBroadcastState(true);
  if (!checkCoopRoundAdvance()) {
    G.msg = `⏳ En attente de ${G.coop.peerName} (fin M${G.r})`;
    syncViews();
  }
}

function checkCoopRoundAdvance() {
  if (!isCoopMode(G) || G.over) return false;
  if (G.coop.selfRoundDone >= G.r && G.coop.peerRoundDone >= G.r) {
    executeNextRound();
    return true;
  }
  return false;
}

function coopTryDeliverBundle(bundle, fromName = "Partenaire") {
  if (!G || !bundle) return false;
  const clean = {
    wood: Math.max(0, Math.floor(Number(bundle.wood) || 0)),
    fish: Math.max(0, Math.floor(Number(bundle.fish) || 0)),
    stone: Math.max(0, Math.floor(Number(bundle.stone) || 0))
  };
  if (sumCost(clean) <= 0) return false;
  if (G.stock.length < maxSlots(G)) {
    G.stock.push(clean);
    if (clean.stone) G.stats.stonesGained = (G.stats.stonesGained || 0) + clean.stone;
    showLiveBanner(`<span>📦</span><span>Reçu de <strong>${escapeHtml(fromName)}</strong> : +${fmtNamed(clean)}</span>`, "trophy");
    G.msg = `📦 Reçu : +${fmtNamed(clean)}`;
    return true;
  }
  G.coop.inbox.push({ id: coopNextId("in"), bundle: clean, fromName });
  showLiveBanner(`<span>📥</span><span>Stock plein ! <strong>${escapeHtml(fromName)}</strong> a envoyé ${fmtNamed(clean)} (dans Envoi).</span>`, "");
  return false;
}

function coopSendBundle(rawBundle) {
  if (!isCoopMode(G) || !isEnvoiUnlocked(G) || G.over) return false;
  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté — envoi impossible.</span>", "");
    return false;
  }
  const t = totals(G.stock);
  const bundle = {
    wood: Math.max(0, Math.min(t.wood, Math.floor(Number(rawBundle.wood) || 0))),
    fish: Math.max(0, Math.min(t.fish, Math.floor(Number(rawBundle.fish) || 0))),
    stone: Math.max(0, Math.min(t.stone, Math.floor(Number(rawBundle.stone) || 0)))
  };
  if (sumCost(bundle) <= 0) return false;
  const id = coopNextId("send");
  if (!window.SSSA_COOP.send("resource_send", { id, bundle, fromName: G.coop.selfName })) {
    showLiveBanner("<span>⚠️</span><span>Envoi impossible — vérifie la connexion Coop.</span>", "");
    return false;
  }
  pay(G.stock, bundle);
  clearUndoStack();
  const evDef = coopEnvoiDef();
  coopEnvoiDraft.send = { wood: 0, fish: 0, stone: 0 };
  G.msg = `${evDef.icon} Envoyé à ${G.coop.peerName} : ${fmtNamed(bundle)}`;
  showLiveBanner(`<span>${evDef.icon}</span><span>Envoyé : <strong>${fmtNamed(bundle)}</strong> → ${escapeHtml(G.coop.peerName)}</span>`, "trophy");
  syncViews();
  renderCoopEnvoiModal();
  return true;
}

function coopRequestBundle(rawBundle) {
  if (!isCoopMode(G) || !isEnvoiUnlocked(G) || G.over) return false;
  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté — demande impossible.</span>", "");
    return false;
  }
  const bundle = {
    wood: Math.max(0, Math.min(6, Math.floor(Number(rawBundle.wood) || 0))),
    fish: Math.max(0, Math.min(6, Math.floor(Number(rawBundle.fish) || 0))),
    stone: Math.max(0, Math.min(6, Math.floor(Number(rawBundle.stone) || 0)))
  };
  if (sumCost(bundle) <= 0) return false;
  const id = coopNextId("req");
  if (!window.SSSA_COOP.send("resource_request", { id, bundle, fromName: G.coop.selfName })) {
    showLiveBanner("<span>⚠️</span><span>Demande impossible — vérifie la connexion Coop.</span>", "");
    return false;
  }
  G.coop.outgoingRequests.push({ id, bundle, status: "pending" });
  coopEnvoiDraft.req = { wood: 0, fish: 0, stone: 0 };
  showLiveBanner(`<span>📨</span><span>Demande envoyée : <strong>${fmtNamed(bundle)}</strong></span>`, "");
  renderCoopEnvoiModal();
  return true;
}

function coopClaimInboxItem(itemId) {
  if (!isCoopMode(G) || G.over) return false;
  const idx = (G.coop.inbox || []).findIndex(x => x.id === itemId);
  if (idx < 0) return false;
  if (G.stock.length >= maxSlots(G)) {
    showLiveBanner("<span>⚠️</span><span>Libère un emplacement de stock avant de récupérer ce colis.</span>", "");
    return false;
  }
  const [item] = G.coop.inbox.splice(idx, 1);
  G.stock.push({ ...item.bundle });
  if (item.bundle.stone) G.stats.stonesGained = (G.stats.stonesGained || 0) + item.bundle.stone;
  clearUndoStack();
  G.msg = `📥 Colis récupéré : +${fmtNamed(item.bundle)}`;
  syncViews();
  renderCoopEnvoiModal();
  return true;
}

function coopFulfillRequest(reqId) {
  if (!isCoopMode(G) || !isEnvoiUnlocked(G) || G.over) return false;
  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté — envoi impossible.</span>", "");
    return false;
  }
  const idx = (G.coop.incomingRequests || []).findIndex(x => x.id === reqId);
  if (idx < 0) return false;
  const req = G.coop.incomingRequests[idx];
  if (!canAfford(G.stock, req.bundle)) {
    showLiveBanner("<span>⚠️</span><span>Ressources insuffisantes pour honorer cette demande.</span>", "");
    return false;
  }
  if (!window.SSSA_COOP.send("resource_send", { id: coopNextId("ful"), reqId, bundle: req.bundle, fromName: G.coop.selfName })) {
    showLiveBanner("<span>⚠️</span><span>Envoi impossible — vérifie la connexion Coop.</span>", "");
    return false;
  }
  G.coop.incomingRequests.splice(idx, 1);
  pay(G.stock, req.bundle);
  clearUndoStack();
  const evDef = coopEnvoiDef();
  showLiveBanner(`<span>${evDef.icon}</span><span>Demande honorée : <strong>${fmtNamed(req.bundle)}</strong> envoyés !</span>`, "trophy");
  syncViews();
  renderCoopEnvoiModal();
  return true;
}

function coopDeclineRequest(reqId) {
  if (!isCoopMode(G) || G.over) return false;
  const idx = (G.coop.incomingRequests || []).findIndex(x => x.id === reqId);
  if (idx < 0) return false;
  G.coop.incomingRequests.splice(idx, 1);
  if (window.SSSA_COOP) {
    window.SSSA_COOP.send("resource_request_decline", { reqId, fromName: G.coop.selfName });
  }
  syncViews();
  renderCoopEnvoiModal();
  return true;
}

function coopStepDraft(kind, res, delta) {
  const target = coopEnvoiDraft[kind];
  if (!target) return;
  const maxVal = kind === "send" ? (totals(G?.stock || [])[res] || 0) : 6;
  target[res] = Math.max(0, Math.min(maxVal, (target[res] || 0) + delta));
  renderCoopEnvoiModal();
}

function coopHandleRtcMessage(msg) {
  const { type, payload = {} } = msg || {};
  if (type === "game_start") {
    const snap = window.SSSA_COOP.getSnapshot();
    const remoteUni = payload.config?.universe;
    if (
      remoteUni &&
      typeof window.SSSA_SET_UNIVERSE === "function" &&
      typeof window.SSSA_GET_UNIVERSE === "function" &&
      window.SSSA_UNIVERSES?.[remoteUni] &&
      window.SSSA_GET_UNIVERSE() !== remoteUni
    ) {
      window.SSSA_SET_UNIVERSE(remoteUni, { silent: true });
    }
    const cfg = coopMapRemoteConfig(payload.config);
    coopResetPerGameState();
    initGame(cfg, {
      coop: {
        role: snap.role || "guest",
        roomId: snap.roomId || "",
        selfName: snap.selfName || coopUiState.playerName,
        peerName: payload.hostName || snap.peerName || "Hôte"
      }
    });
    if (typeof scheduleProgressiveStream === "function") scheduleProgressiveStream();
    closeCoopModal();
    if (typeof closeVariantModal === "function") closeVariantModal(true);
    if (typeof closeSettings === "function") closeSettings();
    showLiveBanner(`<span>🤝</span><span>Partie Coop lancée avec <strong>${escapeHtml(G.coop.peerName)}</strong> !</span>`, "trophy");
    return;
  }
  if (!isCoopMode(G)) return;

  if (type === "state_update") {
    G.coop.peerState = {
      r: Number(payload.r) || G.r,
      left: Math.max(0, Number(payload.left) || 0),
      stockCount: Math.max(0, Number(payload.stockCount) || 0),
      maxSlots: Math.max(4, Number(payload.maxSlots) || 4),
      totals: coopSanitizeBundle(payload.totals),
      monolitheN1: !!payload.monolitheN1
    };
    if (payload.roundDone) {
      G.coop.peerRoundDone = Math.max(G.coop.peerRoundDone, Number(payload.roundDone));
      if (checkCoopRoundAdvance()) return;
    }
    if (payload.envoiPaid) {
      G.coop.envoiPeerPaid = true;
      const envoiCard = G.cards.find(c => c.type === "sup_envoi");
      if (envoiCard && envoiCard.node === "N0" && G.coop.envoiSelfPaid) {
        envoiCard.node = "N1";
        if (G.discovered) G.discovered.add(envoiCard.id);
        const evDef = coopEnvoiDef();
        showLiveBanner(`<span>${evDef.icon}</span><span><strong>${escapeHtml(evDef.name)} activé !</strong></span>`, "trophy");
      }
    }
    renderCoopHud();
    if (isWaitingForPeer(G) && viewType === "map") renderMapBanner();
    if (!document.getElementById("coop-envoi-modal").classList.contains("hidden")) renderCoopEnvoiModal();
    return;
  }

  if (type === "cat_contribute") {
    const cat = getCatCard(G);
    if (!cat) return;
    const edge = currentNode(cat).next?.[0];
    if (typeof clearUndoStack === "function") clearUndoStack();
    if (payload.stageFrom === cat.node && edge) {
      const c = coopSanitizeBundle(payload.contrib);
      for (const r of ["wood", "fish", "stone"]) {
        G.coop.catProgress[r] = (G.coop.catProgress[r] || 0) + c[r];
      }
      if (payload.discountRes && ["wood", "fish", "stone"].includes(payload.discountRes)) {
        G.coop.catProgress[payload.discountRes] = (G.coop.catProgress[payload.discountRes] || 0) + 1;
      }
      const res = coopCheckCatAdvance(cat, edge);
      if (!res.advanced) {
        const label = fmtNamed(c) || (payload.discountRes ? `−1 ${resName(payload.discountRes, true)}` : "");
        showLiveBanner(`<span>🔥</span><span><strong>${escapeHtml(G.coop.peerName)}</strong> a versé <strong>${escapeHtml(label)}</strong> sur ${escapeHtml(cat.name)} !</span>`, "trophy");
      } else if (res.won) {
        if (typeof clearPendingDiscard === "function") clearPendingDiscard(false);
        if (typeof closeMapDrawer === "function") closeMapDrawer();
        if (typeof checkSurpriseCinematics === "function") checkSurpriseCinematics({ event: "upgrade", card: cat });
      }
      // Host reconciles exact state if simultaneous contributions occurred
      if (G.coop.role === "host") {
        window.SSSA_COOP.send("cat_sync", {
          node: cat.node,
          catProgress: { ...G.coop.catProgress },
          over: G.over,
          catResult: G.catResult
        });
      }
    } else if (payload.won && cat.node !== "N3") {
      cat.node = "N3";
      G.coop.catProgress = { wood: 0, fish: 0, stone: 0 };
      G.over = true;
      G.catResult = "win";
      if (typeof clearPendingDiscard === "function") clearPendingDiscard(false);
      if (typeof closeMapDrawer === "function") closeMapDrawer();
      showLiveBanner(`<span>🏆</span><span><strong>Victoire Coop !</strong> ${cat.icon} ${escapeHtml(cat.name)} maîtrisée !</span>`, "trophy");
      if (typeof checkSurpriseCinematics === "function") checkSurpriseCinematics({ event: "upgrade", card: cat });
    } else if (G.coop.role === "host") {
      window.SSSA_COOP.send("cat_sync", {
        node: cat.node,
        catProgress: { ...G.coop.catProgress },
        over: G.over,
        catResult: G.catResult
      });
    }
    syncViews();
    return;
  }

  if (type === "cat_sync") {
    const cat = getCatCard(G);
    if (!cat) return;
    if (typeof clearUndoStack === "function") clearUndoStack();
    const prevNode = cat.node;
    if (payload.node && DEFS[cat.type]?.nodes?.[payload.node]) {
      cat.node = payload.node;
      if (cat.node !== prevNode) cat.paused = G.r;
    }
    if (payload.catProgress) G.coop.catProgress = coopSanitizeBundle(payload.catProgress);
    if (payload.over && !G.over) {
      G.over = true;
      G.catResult = payload.catResult || "win";
      if (typeof clearPendingDiscard === "function") clearPendingDiscard(false);
      if (typeof closeMapDrawer === "function") closeMapDrawer();
      if (typeof checkSurpriseCinematics === "function") checkSurpriseCinematics({ event: "upgrade", card: cat });
    }
    syncViews();
    return;
  }

  if (type === "envoi_pay") {
    G.coop.envoiPeerPaid = true;
    if (typeof clearUndoStack === "function") clearUndoStack();
    const evDef = coopEnvoiDef();
    const card = G.cards.find(c => c.type === "sup_envoi");
    if (card && card.node === "N0" && (G.coop.envoiSelfPaid || payload.unlocked)) {
      card.node = "N1";
      if (G.discovered) G.discovered.add(card.id);
      showLiveBanner(`<span>${evDef.icon}</span><span><strong>${escapeHtml(evDef.name)} activé !</strong> Envoyez ou demandez des ressources à tout moment !</span>`, "trophy");
      G.msg = `${evDef.icon} ${evDef.name} N1 activé !`;
    } else {
      const th = coopTheme();
      showLiveBanner(`<span>${evDef.icon}</span><span><strong>${escapeHtml(G.coop.peerName)}</strong> a payé 1${th.stoneIco} pour ${escapeHtml(evDef.name)} !</span>`, "");
    }
    syncViews();
    if (!document.getElementById("coop-envoi-modal").classList.contains("hidden")) renderCoopEnvoiModal();
    return;
  }

  if (type === "round_ready") {
    const rNum = Number(payload.round) || G.r;
    G.coop.peerRoundDone = Math.max(G.coop.peerRoundDone, rNum);
    if (!checkCoopRoundAdvance()) {
      showLiveBanner(`<span>⏳</span><span><strong>${escapeHtml(G.coop.peerName)}</strong> a fini sa manche ${rNum} !</span>`, "");
      renderCoopHud();
    }
    return;
  }

  if (type === "resource_send") {
    const cleanReqId = coopCleanId(payload.reqId);
    if (cleanReqId) {
      G.coop.outgoingRequests = (G.coop.outgoingRequests || []).filter(x => x.id !== cleanReqId);
    }
    const cleanBundle = coopSanitizeBundle(payload.bundle);
    if (sumCost(cleanBundle) <= 0) return;
    if (typeof clearUndoStack === "function") clearUndoStack();
    coopTryDeliverBundle(cleanBundle, payload.fromName || G.coop.peerName);
    syncViews();
    if (!document.getElementById("coop-envoi-modal").classList.contains("hidden")) renderCoopEnvoiModal();
    return;
  }

  if (type === "resource_request") {
    const cleanId = coopCleanId(payload.id);
    const cleanBundle = coopSanitizeBundle(payload.bundle);
    if (!cleanId || sumCost(cleanBundle) <= 0) return;
    G.coop.incomingRequests.push({
      id: cleanId,
      bundle: cleanBundle,
      fromName: payload.fromName || G.coop.peerName
    });
    showLiveBanner(`<span>📨</span><span><strong>${escapeHtml(payload.fromName || G.coop.peerName)}</strong> demande ${escapeHtml(fmtNamed(cleanBundle))} (ouvrir Envoi)</span>`, "");
    renderCoopHud();
    if (!document.getElementById("coop-envoi-modal").classList.contains("hidden")) renderCoopEnvoiModal();
    return;
  }

  if (type === "resource_request_decline") {
    const cleanReqId = coopCleanId(payload.reqId);
    G.coop.outgoingRequests = (G.coop.outgoingRequests || []).filter(x => x.id !== cleanReqId);
    showLiveBanner(`<span>↩️</span><span><strong>${escapeHtml(payload.fromName || G.coop.peerName)}</strong> a décliné ta demande.</span>`, "");
    if (!document.getElementById("coop-envoi-modal").classList.contains("hidden")) renderCoopEnvoiModal();
  }
}

function coopStartHostGame(cfgOverride = null) {
  const snap = window.SSSA_COOP.getSnapshot();
  const cfg = cfgOverride || coopBuildStartConfig();
  if (typeof isUniversePreviewing === "function" && isUniversePreviewing()) {
    try { localStorage.setItem("sssa_v6_universe", window.SSSA_GET_UNIVERSE()); } catch (_) {}
    if (typeof variantPrevUniverseId !== "undefined") variantPrevUniverseId = null;
    if (typeof streamGen !== "undefined") streamGen++;
    if (typeof tileTierReady !== "undefined") tileTierReady.clear();
    if (typeof cardTierReady !== "undefined") cardTierReady.clear();
    if (typeof failedAssetUrls !== "undefined") failedAssetUrls.clear();
  }
  coopResetPerGameState();
  window.SSSA_COOP.send("game_start", { config: cfg, hostName: snap.selfName });
  initGame(cfg, {
    coop: {
      role: "host",
      roomId: snap.roomId,
      selfName: snap.selfName,
      peerName: snap.peerName
    }
  });
  if (typeof scheduleProgressiveStream === "function") scheduleProgressiveStream();
  closeCoopModal();
  if (typeof closeVariantModal === "function") closeVariantModal(true);
  if (typeof closeSettings === "function") closeSettings();
  showLiveBanner(`<span>🤝</span><span>Partie Coop lancée avec <strong>${escapeHtml(G.coop.peerName)}</strong> !</span>`, "trophy");
}

function coopHostStartRematch() {
  if (!isCoopMode(G) || G.coop.role !== "host") return;
  if (!window.SSSA_COOP || !window.SSSA_COOP.isConnected()) {
    openCoopModal();
    return;
  }
  if (!G.over && !coopPendingRematch) {
    coopPendingRematch = true;
    openCoopModal();
    return;
  }
  coopPendingRematch = false;
  coopStartHostGame(coopBuildStartConfig());
}

async function coopLeaveAndSolo() {
  coopResetPerGameState();
  if (window.SSSA_COOP) await window.SSSA_COOP.leaveRoom();
  closeCoopModal();
  closeCoopEnvoiModal();
  if (typeof closeVariantModal === "function") closeVariantModal(true);
  if (typeof closeSettings === "function") closeSettings();
  const lastId = typeof getLastPlayedSlotId === "function" ? getLastPlayedSlotId() : null;
  const saved = lastId && typeof getCampaignSaveById === "function" ? getCampaignSaveById(lastId) : null;
  if (saved?.activeRun?.cards?.length && typeof resumeCampaignSave === "function") {
    resumeCampaignSave(saved.id, true);
    return;
  }
  const emptyIdx = (typeof campaignStore !== "undefined" && Array.isArray(campaignStore?.slots))
    ? campaignStore.slots.findIndex(s => !s || !s.activeRun?.cards?.length)
    : -1;
  const targetSlot = (typeof CAMP_SLOT_IDS !== "undefined" && emptyIdx >= 0) ? CAMP_SLOT_IDS[emptyIdx] : undefined;
  const soloCfg = { ...gameConfig, isCoop: false, useCatastrophe: false, useCampaign: false };
  initGame(soloCfg, targetSlot ? { saveSlotId: targetSlot } : {});
}

function coopStartLobbyWatch() {
  if (!window.SSSA_COOP || typeof window.SSSA_COOP.watchPublicRooms !== "function") return;
  coopUiState.lobbyLoading = true;
  coopUiState.lobbyError = "";
  renderCoopLobbyList();
  window.SSSA_COOP.watchPublicRooms(
    (rooms) => {
      coopUiState.lobbyRooms = rooms;
      coopUiState.lobbyLoading = false;
      coopUiState.lobbyError = "";
      renderCoopLobbyList();
    },
    (errMsg) => {
      coopUiState.lobbyLoading = false;
      coopUiState.lobbyError = errMsg || "Liste publique indisponible.";
      renderCoopLobbyList();
    }
  );
}

function coopStopLobbyWatch() {
  if (window.SSSA_COOP && typeof window.SSSA_COOP.stopWatchingPublicRooms === "function") {
    window.SSSA_COOP.stopWatchingPublicRooms();
  }
}

function coopSwitchTab(tab) {
  if (tab !== "create" && tab !== "join") return;
  coopUiState.tab = tab;
  coopUiState.localError = "";
  renderCoopModal();
  if (tab === "join") {
    const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { status: "idle" };
    if (snap.status === "idle" || snap.status === "error" || snap.status === "disconnected") {
      coopStartLobbyWatch();
    }
  } else {
    coopStopLobbyWatch();
  }
}

function renderCoopLobbyList() {
  const el = document.getElementById("coop-lobby-list");
  if (!el) return;
  if (coopUiState.lobbyLoading) {
    el.innerHTML = `<div class="coop-lobby-empty">Recherche des parties en cours…</div>`;
    return;
  }
  if (coopUiState.lobbyError) {
    el.innerHTML = `<div class="coop-status-line error" style="width:100%;box-sizing:border-box;">${escapeHtml(coopUiState.lobbyError)}</div>`;
    return;
  }
  const rooms = coopUiState.lobbyRooms || [];
  if (!rooms.length) {
    el.innerHTML = `<div class="coop-lobby-empty">Aucune partie publique en attente.<br/>Crée un salon ou entre un code privé ci-dessous.</div>`;
    return;
  }
  const th = coopTheme();
  el.innerHTML = rooms.map(r => {
    let catDef = DEFS[r.catType];
    if (!catDef && typeof CAT_TYPES !== "undefined" && r.catType && r.catType !== "random") {
      const i5 = COOP_V5_CATS.indexOf(r.catType);
      const ic = COOP_CLASSIC_CATS.indexOf(r.catType);
      const mapped = (i5 >= 0 ? CAT_TYPES[i5] : ic >= 0 ? CAT_TYPES[ic] : null);
      if (mapped && DEFS[mapped]) catDef = DEFS[mapped];
    }
    const safeRoomId = window.SSSA_COOP?.normalizeRoomId ? window.SSSA_COOP.normalizeRoomId(r.roomId) : String(r.roomId || "").replace(/[^A-Z0-9]/g, "");
    const uniLbl = coopUniverseLabel(r.universe);
    const catLabel = catDef ? `${catDef.icon} ${catDef.name}` : "Catastrophe aléatoire";
    const extraTag = (uniLbl ? ` · ${uniLbl}` : "") + (r.useChars ? ` · +3 ${th.charsLabel}` : "");
    const actionBtn = r.isSelf
      ? `<span class="badge">Ton salon</span>`
      : `<button type="button" class="btn btn-primary" style="min-height:38px;padding:6px 13px;font-size:12.5px;flex-shrink:0;" ${coopUiState.busy ? "disabled" : ""} onclick="coopJoinRoomAction('${safeRoomId}')">Rejoindre</button>`;
    return `<div class="coop-lobby-card">
      <div class="coop-lobby-info">
        <div class="coop-lobby-top">
          <span class="coop-lobby-code">${escapeHtml(safeRoomId)}</span>
          <span class="coop-lobby-host">${escapeHtml(r.hostName)}</span>
        </div>
        <div class="coop-lobby-meta">${escapeHtml(catLabel)}${escapeHtml(extraTag)}</div>
      </div>
      ${actionBtn}
    </div>`;
  }).join("");
}

async function coopCreateRoomAction() {
  const nameEl = document.getElementById("coop-name-input");
  if (nameEl) coopSavePlayerName(nameEl.value);
  coopStopLobbyWatch();
  coopUiState.busy = true;
  coopUiState.localError = "";
  renderCoopModal();
  try {
    await window.SSSA_COOP.createRoom({
      hostName: coopUiState.playerName,
      config: coopBuildStartConfig(),
      isPublic: coopUiState.isPublic
    });
  } catch (err) {
    coopUiState.localError = err?.message || "Erreur lors de la création du salon.";
  } finally {
    coopUiState.busy = false;
    renderCoopModal();
  }
}

async function coopJoinRoomAction(directCode = null) {
  const nameEl = document.getElementById("coop-name-input");
  const codeEl = document.getElementById("coop-code-input");
  if (nameEl) coopSavePlayerName(nameEl.value);
  if (directCode) {
    coopUiState.joinCode = window.SSSA_COOP.normalizeRoomId(directCode);
  } else if (codeEl) {
    coopUiState.joinCode = window.SSSA_COOP.normalizeRoomId(codeEl.value);
  }
  coopStopLobbyWatch();
  coopUiState.busy = true;
  coopUiState.localError = "";
  renderCoopModal();
  try {
    await window.SSSA_COOP.joinRoom({
      roomId: coopUiState.joinCode,
      guestName: coopUiState.playerName
    });
  } catch (err) {
    coopUiState.localError = err?.message || "Impossible de rejoindre ce salon.";
  } finally {
    coopUiState.busy = false;
    renderCoopModal();
    if (coopUiState.tab === "join" && window.SSSA_COOP && !["waiting", "joining", "connecting", "connected"].includes(window.SSSA_COOP.getSnapshot().status)) {
      coopStartLobbyWatch();
    }
  }
}

function coopCopyText(txt, label = "Copié !") {
  const showOk = () => showLiveBanner(`<span>✓</span><span>${escapeHtml(label)}</span>`, "trophy");
  const showFail = () => showLiveBanner("<span>⚠️</span><span>Impossible de copier automatiquement.</span>", "");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(showOk).catch(() => {
      if (coopFallbackCopy(txt)) showOk();
      else showFail();
    });
    return;
  }
  if (coopFallbackCopy(txt)) showOk();
  else showFail();
}

function coopFallbackCopy(txt) {
  try {
    const ta = document.createElement("textarea");
    ta.value = String(txt || "");
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand && document.execCommand("copy");
    ta.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

function coopCopyShareUrl() {
  if (coopLastShareUrl) coopCopyText(coopLastShareUrl, "Lien copié !");
}

function coopCopyRoomCode() {
  if (coopLastRoomCode) coopCopyText(coopLastRoomCode, "Code copié !");
}

function openCoopModal(tab = null) {
  closeOrder();
  closeEvo();
  closeMapDrawer();
  if (tab === "create" || tab === "join") coopUiState.tab = tab;
  coopUiState.localError = "";
  renderCoopModal();
  document.getElementById("coop-modal").classList.remove("hidden");
  const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { status: "idle" };
  if (coopUiState.tab === "join" && (snap.status === "idle" || snap.status === "error" || snap.status === "disconnected")) {
    coopStartLobbyWatch();
  }
}

function closeCoopModal() {
  coopStopLobbyWatch();
  document.getElementById("coop-modal").classList.add("hidden");
}

function renderCoopModal() {
  const body = document.getElementById("coop-modal-body");
  if (!body) return;
  const snap = window.SSSA_COOP ? window.SSSA_COOP.getSnapshot() : { status: "idle", roomId: "", role: null, isPublic: true, lobbyWarning: "", peerName: "Partenaire", error: "" };
  const errMsg = coopUiState.localError || snap.error || "";

  const evDef = coopEnvoiDef();
  if (snap.status === "waiting" || snap.status === "connecting" || snap.status === "joining" || snap.status === "initializing") {
    coopLastRoomCode = String(snap.roomId || "");
    coopLastShareUrl = `${location.origin}${location.pathname}?room=${encodeURIComponent(coopLastRoomCode)}`;
    const statusLabel = snap.status === "initializing"
      ? "Connexion en cours…"
      : snap.status === "waiting"
        ? "En attente du 2ᵉ joueur…"
        : "Connexion avec le partenaire…";
    const visBadge = snap.role === "host" && snap.roomId
      ? `<span class="coop-vis-badge">${snap.isPublic ? "🌐 Publique · visible dans Rejoindre" : "🔒 Privée · code uniquement"}</span>`
      : "";
    body.innerHTML = `
      ${snap.roomId ? `<div class="coop-room-box">
        <div style="font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;">Code du salon</div>
        <div class="coop-room-code">${escapeHtml(snap.roomId)}</div>
        ${visBadge}
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn" style="min-height:40px;padding:6px 12px;" onclick="coopCopyRoomCode()">Copier le code</button>
          <button type="button" class="btn" style="min-height:40px;padding:6px 12px;" onclick="coopCopyShareUrl()">Copier le lien</button>
        </div>
      </div>` : ""}
      ${snap.lobbyWarning ? `<div class="coop-status-line error">${escapeHtml(snap.lobbyWarning)}</div>` : ""}
      <div class="coop-status-line" style="justify-content:center;">⏳ ${statusLabel}</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-danger" onclick="window.SSSA_COOP.leaveRoom();renderCoopModal();">Annuler</button>
      </div>`;
    return;
  }

  const th = coopTheme();
  if (snap.status === "connected") {
    const rematchLbl = !isCoopMode(G) ? "Lancer la partie" : (coopPendingRematch ? "Confirmer nouvelle partie ?" : "Nouvelle partie");
    const rematchCls = coopPendingRematch ? "btn btn-danger btn-confirm-warn" : "btn btn-primary";
    body.innerHTML = `
      <div class="coop-status-line ok" style="justify-content:center;">● Connecté avec <strong>${escapeHtml(snap.peerName)}</strong></div>
      <div class="coop-room-box" style="padding:10px;">
        <div style="font-size:12px;font-weight:800;color:var(--muted);">Salon <strong>${escapeHtml(snap.roomId)}</strong> · Rôle : ${snap.role === "host" ? "Hôte" : "Invité"}</div>
        <div style="font-size:12.5px;color:var(--muted);">Catastrophe ×2 partagée · ${escapeHtml(evDef.name)} (1${th.stoneIco} + ${th.templeIcon}N1+ chacun) · Synchro fin de manche</div>
      </div>
      <div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;">
        <button type="button" class="btn btn-danger" onclick="coopLeaveAndSolo()">Quitter & Solo</button>
        <div style="display:flex;gap:8px;">
          ${isCoopMode(G) && isEnvoiUnlocked(G) ? `<button type="button" class="btn" onclick="closeCoopModal();openCoopEnvoiModal()">${evDef.icon} Envoi</button>` : ""}
          ${snap.role === "host" ? `<button type="button" class="${rematchCls}" onclick="${isCoopMode(G) ? "coopHostStartRematch()" : "coopStartHostGame()"}">${rematchLbl}</button>` : `<button type="button" class="btn" onclick="closeCoopModal()">Fermer</button>`}
        </div>
      </div>`;
    return;
  }

  const disconnectedBanner = (isCoopMode(G) && snap.status !== "connected")
    ? `<div class="coop-status-line error" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span>⚠️ Connexion interrompue avec ${escapeHtml(G.coop.peerName)}.</span>
        <button type="button" class="btn btn-danger" style="min-height:38px;padding:6px 12px;" onclick="coopLeaveAndSolo()">Quitter & Solo</button>
      </div>`
    : "";
  const varModalHidden = document.getElementById("variant-modal")?.classList.contains("hidden");
  const backBtnHtml = !varModalHidden
    ? `<button type="button" class="btn" onclick="closeCoopModal()">← Nouvelle partie</button>`
    : `<button type="button" class="btn" onclick="closeCoopModal();openVariantModal()">← Nouvelle partie</button>`;

  const catItems = [
    { type: "random", label: "Aléatoire" },
    ...CAT_TYPES.map(t => ({ type: t, label: `${DEFS[t].icon} ${DEFS[t].name}` }))
  ];
  const recoName = (typeof DEFS !== "undefined" && DEFS.sup_reconstruire?.name) || "Reconstruire";
  const stockName = (typeof DEFS !== "undefined" && DEFS.sup_stockage?.name) || "Stockage";
  let coopCharPickerHtml = "";
  if (coopUiState.useChars && typeof PERSO_TYPES !== "undefined") {
    const isRand = coopUiState.charType !== "manual";
    const sel = Array.isArray(coopUiState.selectedChars)
      ? coopUiState.selectedChars.filter(t => PERSO_TYPES.includes(t))
      : [];
    const full = !isRand && sel.length >= 3;
    const hint = isRand ? "3 tirés au sort" : `${sel.length}/3 choisis`;
    const randIco = typeof uiIcon === "function" ? uiIcon("dice", "ico-sm") : "🎲";
    const randomChip = `<button type="button" class="pick-chip ${isRand ? "active" : ""}" onclick="coopToggleChar('random')">
        <strong>${randIco} Aléatoires</strong>
        <span>${hint}</span>
      </button>`;
    const charChips = PERSO_TYPES.map(t => {
      const def = DEFS[t];
      const on = !isRand && sel.includes(t);
      const dim = full && !on ? "opacity:0.52;" : "";
      return `<button type="button" class="pick-chip ${on ? "active" : ""}" style="${dim}" onclick="coopToggleChar('${t}')">
        <strong>${def.icon} ${escapeHtml(def.name)}${on ? " ✓" : ""}</strong>
        <span>${escapeHtml(def.nodes?.N0?.next?.[0]?.label || "")}</span>
      </button>`;
    }).join("");
    coopCharPickerHtml = `<div id="coop-char-picker" class="pick-grid">${randomChip}${charChips}</div>`;
  }
  body.innerHTML = `
    ${disconnectedBanner}
    <div class="coop-tabs">
      <button type="button" class="coop-tab ${coopUiState.tab === "create" ? "active" : ""}" onclick="coopSwitchTab('create')">Créer un salon</button>
      <button type="button" class="coop-tab ${coopUiState.tab === "join" ? "active" : ""}" onclick="coopSwitchTab('join')">Rejoindre</button>
    </div>
    <div class="coop-field">
      <label for="coop-name-input">Ton pseudo</label>
      <input id="coop-name-input" class="coop-input" type="text" maxlength="24" value="${escapeHtml(coopUiState.playerName)}" oninput="coopSavePlayerName(this.value)" placeholder="Ton pseudo" />
    </div>
    ${coopUiState.tab === "create" ? `
      <div class="coop-field">
        <label>Catastrophe forcée (coût ×2 partagé)</label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${catItems.map(c => `<button type="button" class="pick-chip ${coopUiState.catType === c.type ? "active" : ""}" style="padding:7px 10px;" onclick="coopUiState.catType='${c.type}';renderCoopModal()"><strong>${c.label}</strong></button>`).join("")}
        </div>
      </div>
      <div class="coop-field">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span style="font-size:13px;font-weight:700;">Ajouter 3 ${escapeHtml(th.charsLabel)}</span>
          <button type="button" class="opt-switch ${coopUiState.useChars ? "on" : ""}" onclick="coopUiState.useChars=!coopUiState.useChars;renderCoopModal()">${coopUiState.useChars ? "ON" : "OFF"}</button>
        </div>
        ${coopCharPickerHtml}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div style="display:flex;flex-direction:column;gap:2px;">
          <span style="font-size:13px;font-weight:700;">Partie privée</span>
          <span style="font-size:11.5px;color:var(--muted);">${coopUiState.isPublic ? "Publique · visible dans Rejoindre" : "Privée · code ou lien requis"}</span>
        </div>
        <button type="button" class="opt-switch ${!coopUiState.isPublic ? "on" : ""}" onclick="coopUiState.isPublic=!coopUiState.isPublic;renderCoopModal()">${!coopUiState.isPublic ? "ON" : "OFF"}</button>
      </div>
      <div class="readonly-note" style="font-size:12px;text-align:left;justify-content:flex-start;">
        Inclus automatiquement : <strong>Catastrophe (×2 partagée)</strong> + tous les soutiens (<strong>${escapeHtml(recoName)}</strong>, <strong>${escapeHtml(stockName)}</strong>, <strong>${escapeHtml(evDef.name)}</strong>).
      </div>
      ${errMsg ? `<div class="coop-status-line error">${escapeHtml(errMsg)}</div>` : ""}
      <button type="button" class="btn btn-primary" ${coopUiState.busy ? "disabled" : ""} onclick="coopCreateRoomAction()">Créer le salon</button>
      ${backBtnHtml}
    ` : `
      <div class="coop-field">
        <label>Parties publiques en cours</label>
        <div id="coop-lobby-list" class="coop-lobby-list"></div>
      </div>
      <div class="coop-field" style="padding-top:6px;border-top:1px dashed var(--border);">
        <label for="coop-code-input">Ou rejoindre par code (salon privé)</label>
        <input id="coop-code-input" class="coop-input code-input" type="text" maxlength="12" value="${escapeHtml(coopUiState.joinCode)}" oninput="coopUiState.joinCode=this.value.toUpperCase()" placeholder="ABCDE" />
      </div>
      ${errMsg ? `<div class="coop-status-line error">${escapeHtml(errMsg)}</div>` : ""}
      <button type="button" class="btn" ${coopUiState.busy ? "disabled" : ""} onclick="coopJoinRoomAction()">Rejoindre avec ce code</button>
      ${backBtnHtml}
    `}`;
  if (coopUiState.tab === "join") renderCoopLobbyList();
}

function openCoopEnvoiModal() {
  if (!isCoopMode(G)) { openCoopModal(); return; }
  closeOrder();
  closeEvo();
  closeMapDrawer();
  renderCoopEnvoiModal();
  document.getElementById("coop-envoi-modal").classList.remove("hidden");
}

function closeCoopEnvoiModal() {
  document.getElementById("coop-envoi-modal").classList.add("hidden");
}

function renderCoopEnvoiModal() {
  const body = document.getElementById("coop-envoi-body");
  if (!body || !isCoopMode(G)) return;
  const evDef = coopEnvoiDef();
  const titleEl = document.querySelector("#coop-envoi-modal .modal-title");
  if (titleEl) titleEl.textContent = `${evDef.icon} ${evDef.name}`;

  const th = coopTheme();
  if (!isEnvoiUnlocked(G)) {
    const selfM = hasMonolitheN1(G);
    const peerM = !!G.coop.peerState?.monolitheN1;
    const canPayNow = !G.over && !isWaitingForPeer(G) && selfM && !G.coop.envoiSelfPaid && canAfford(G.stock, { stone: 1 });
    body.innerHTML = `
      <div class="readonly-note" style="text-align:left;justify-content:flex-start;">
        Pour activer l'envoi libre, <strong>chacun</strong> doit avoir au moins <strong>1 ${escapeHtml(th.templeName)} à N1+</strong> et payer <strong>1${th.stoneIco} (${escapeHtml(th.stoneName.toLowerCase())})</strong>.
      </div>
      <div class="envoi-item-card">
        <span><strong>Toi</strong></span>
        <span style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="cat-prog-chip ${selfM ? "done" : ""}">${th.templeIcon} N1+ ${selfM ? "✓" : "✗"}</span>
          <span class="cat-prog-chip ${G.coop.envoiSelfPaid ? "done" : ""}">1${th.stoneIco} ${G.coop.envoiSelfPaid ? "✓" : "—"}</span>
        </span>
      </div>
      <div class="envoi-item-card">
        <span><strong>${escapeHtml(G.coop.peerName)}</strong></span>
        <span style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="cat-prog-chip ${peerM ? "done" : ""}">${th.templeIcon} N1+ ${peerM ? "✓" : "✗"}</span>
          <span class="cat-prog-chip ${G.coop.envoiPeerPaid ? "done" : ""}">1${th.stoneIco} ${G.coop.envoiPeerPaid ? "✓" : "—"}</span>
        </span>
      </div>
      ${canPayNow
        ? `<button type="button" class="btn btn-primary" onclick="coopPayEnvoi('s_envoi', false);renderCoopEnvoiModal();">Payer 1${th.stoneIco} (activer ma part)</button>`
        : `<div class="readonly-note">${G.coop.envoiSelfPaid ? `En attente de ${escapeHtml(G.coop.peerName)}…` : (!selfM ? `Construis d'abord un ${escapeHtml(th.templeName)} N1+.` : `Il te faut 1${th.stoneIco} en stock.`)}</div>`}`;
    return;
  }

  const myT = totals(G.stock);
  const pT = G.coop.peerState?.totals || { wood: 0, fish: 0, stone: 0 };
  for (const r of ["wood", "fish", "stone"]) {
    coopEnvoiDraft.send[r] = Math.max(0, Math.min(myT[r] || 0, coopEnvoiDraft.send[r] || 0));
    coopEnvoiDraft.req[r] = Math.max(0, Math.min(6, coopEnvoiDraft.req[r] || 0));
  }
  const canTrade = !G.over && (window.SSSA_COOP?.isConnected?.() ?? false);

  const inboxHtml = (G.coop.inbox || []).length ? `
    <div class="envoi-section-title">📥 Colis en attente (stock plein)</div>
    ${G.coop.inbox.map(item => `<div class="envoi-item-card urgent">
      <span><strong>${escapeHtml(item.fromName)}</strong> : +${fmtHtml(item.bundle, { cls: "ri ri-sm" })}</span>
      <button type="button" class="btn btn-primary" style="min-height:38px;padding:5px 12px;font-size:12.5px;" ${G.over ? "disabled" : ""} onclick="coopClaimInboxItem('${coopCleanId(item.id)}')">Récupérer</button>
    </div>`).join("")}` : "";

  const reqInHtml = (G.coop.incomingRequests || []).length ? `
    <div class="envoi-section-title">📨 Demandes de ${escapeHtml(G.coop.peerName)}</div>
    ${G.coop.incomingRequests.map(req => {
      const ok = canTrade && canAfford(G.stock, req.bundle);
      const rid = coopCleanId(req.id);
      return `<div class="envoi-item-card urgent">
        <span>Demande : ${fmtHtml(req.bundle, { cls: "ri ri-sm" })}</span>
        <span style="display:flex;gap:6px;">
          <button type="button" class="btn btn-primary" style="min-height:38px;padding:5px 11px;font-size:12.5px;" ${!ok ? "disabled" : ""} onclick="coopFulfillRequest('${rid}')">Envoyer</button>
          <button type="button" class="btn" style="min-height:38px;padding:5px 11px;font-size:12.5px;" ${G.over ? "disabled" : ""} onclick="coopDeclineRequest('${rid}')">Refuser</button>
        </span>
      </div>`;
    }).join("")}` : "";

  const reqOutHtml = (G.coop.outgoingRequests || []).length ? `
    <div class="envoi-section-title">⏳ Tes demandes en attente</div>
    ${G.coop.outgoingRequests.map(req => `<div class="envoi-item-card">
      <span>Demandé : ${fmtHtml(req.bundle, { cls: "ri ri-sm" })}</span>
      <span class="badge">En attente</span>
    </div>`).join("")}` : "";

  const buildResGrid = (kind) => ["wood", "fish", "stone"].map(r => {
    const val = coopEnvoiDraft[kind][r] || 0;
    const maxV = kind === "send" ? (myT[r] || 0) : 6;
    return `<div class="envoi-res-card">
      ${resIconHtml(r, "ri")}
      <span style="font-size:11px;color:var(--muted);font-weight:800;">${kind === "send" ? `Stock : ${myT[r]}` : `${escapeHtml(G.coop.peerName)} : ${pT[r] || 0}`}</span>
      <div class="envoi-stepper">
        <button type="button" class="envoi-step-btn" ${val <= 0 ? "disabled" : ""} onclick="coopStepDraft('${kind}','${r}',-1)">−</button>
        <strong style="min-width:16px;text-align:center;">${val}</strong>
        <button type="button" class="envoi-step-btn" ${val >= maxV ? "disabled" : ""} onclick="coopStepDraft('${kind}','${r}',1)">+</button>
      </div>
    </div>`;
  }).join("");

  const sendTotal = sumCost(coopEnvoiDraft.send);
  const reqTotal = sumCost(coopEnvoiDraft.req);

  body.innerHTML = `
    ${inboxHtml}
    ${reqInHtml}
    ${reqOutHtml}
    <div class="envoi-section-title">Envoyer à ${escapeHtml(G.coop.peerName)}</div>
    <div class="envoi-res-grid">${buildResGrid("send")}</div>
    <button type="button" class="btn btn-primary" ${(!canTrade || sendTotal <= 0) ? "disabled" : ""} onclick="coopSendBundle(coopEnvoiDraft.send)">Envoyer ${sendTotal > 0 ? fmtNamed(coopEnvoiDraft.send) : ""}</button>
    <div class="envoi-section-title" style="margin-top:8px;">Demander à ${escapeHtml(G.coop.peerName)}</div>
    <div class="envoi-res-grid">${buildResGrid("req")}</div>
    <button type="button" class="btn" ${(!canTrade || reqTotal <= 0) ? "disabled" : ""} onclick="coopRequestBundle(coopEnvoiDraft.req)">Demander ${reqTotal > 0 ? fmtNamed(coopEnvoiDraft.req) : ""}</button>
    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;padding-top:4px;">
      <button type="button" class="btn" style="min-height:38px;padding:5px 10px;font-size:12px;" ${(!canTrade || myT.wood < 1) ? "disabled" : ""} onclick="coopSendBundle({wood:1})">Envoi rapide +1${th.woodIco}</button>
      <button type="button" class="btn" style="min-height:38px;padding:5px 10px;font-size:12px;" ${(!canTrade || myT.fish < 1) ? "disabled" : ""} onclick="coopSendBundle({fish:1})">Envoi rapide +1${th.fishIco}</button>
      <button type="button" class="btn" style="min-height:38px;padding:5px 10px;font-size:12px;" ${(!canTrade || myT.stone < 1) ? "disabled" : ""} onclick="coopSendBundle({stone:1})">Envoi rapide +1${th.stoneIco}</button>
    </div>`;
}

if (window.SSSA_COOP) {
  window.SSSA_COOP.subscribe((evType, detail, snap) => {
    coopUpdateTopDot();
    if (evType === "peer_updated" && isCoopMode(G)) {
      G.coop.peerName = snap.peerName;
      renderCoopHud();
    }
    if (evType === "connected") {
      if (snap.role === "host" && !isCoopMode(G)) {
        coopStartHostGame();
      } else {
        renderCoopModal();
      }
      return;
    }
    if (evType === "disconnected") {
      if (isCoopMode(G)) {
        showLiveBanner("<span>⚠️</span><span>Partenaire déconnecté. Ouvre le salon Coop pour vérifier.</span>", "");
        renderCoopHud();
      }
      if (!document.getElementById("coop-modal").classList.contains("hidden")) renderCoopModal();
      return;
    }
    if (evType === "status") {
      if (!document.getElementById("coop-modal").classList.contains("hidden")) renderCoopModal();
      if (isCoopMode(G)) renderCoopHud();
      return;
    }
    if (evType === "message") {
      coopHandleRtcMessage(detail);
    }
  });
}
