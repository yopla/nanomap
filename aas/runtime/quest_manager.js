// QuestManager : gestionnaire de quêtes multi-étapes + Journal HUD (Host v2 service "quests").
(function () {
  const RT = (window.AssemblageRuntime = window.AssemblageRuntime || {});

  RT.createQuestManager = function createQuestManager(deps) {
    const getQuestsData = deps.getQuestsData || (() => ({ version: 1, quests: [] }));
    const getFlag = deps.getFlag || (() => false);
    const setFlag = deps.setFlag || (() => {});
    const getStat = deps.getStat || (() => 0);
    const addItem = deps.addItem || (() => {});
    const onHostEvent = deps.onHostEvent || (() => () => {});
    const emitHostEvent = deps.emitHostEvent || (() => {});
    const showToast = deps.showToast || (() => {});
    const alienBubbles = deps.alienBubbles || null;
    const getService = deps.getService || (() => null);
    const getElementsById = deps.getElementsById || (() => new Map());
    const formatElementInlineHtml = deps.formatElementInlineHtml || ((el) => (el ? `${el.icon || ""} ${el.name || el.id}` : ""));
    const formatRichTextHtml = (txt, sizePx = 18, opts = null) => {
      if (typeof deps.formatRichTextHtml === "function") return deps.formatRichTextHtml(txt, sizePx, opts);
      if (window.AssemblageElements && typeof window.AssemblageElements.formatRichTextHtml === "function") {
        return window.AssemblageElements.formatRichTextHtml(txt, sizePx, opts);
      }
      return String(txt ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    };
    const renderBiomeIconHtml = (b, sizePx = 18, extraCls = "el-sprite-inline", fb = "") => {
      if (typeof deps.renderBiomeIconHtml === "function") return deps.renderBiomeIconHtml(b, sizePx, extraCls, fb);
      if (window.AssemblageBiomes && typeof window.AssemblageBiomes.renderIconHtml === "function") {
        return window.AssemblageBiomes.renderIconHtml(b, sizePx, extraCls);
      }
      return String(fb || (b && b.icon) || "");
    };
    const rewardManager = deps.rewardManager || null;
    const hostAudio = deps.hostAudio || null;
    const isExtensionUnlocked = deps.isExtensionUnlocked || (() => false);
    const hasElement = deps.hasElement || (() => false);
    const getElementQty = deps.getElementQty || (() => 0);
    const isAnchorDiscovered = deps.isAnchorDiscovered || (() => false);
    const setGamePaused = deps.setGamePaused || (() => {});
    const getAnchorsData = deps.getAnchorsData || (() => ({ anchors: [] }));
    const getResolvedAnchor = deps.getResolvedAnchor || (() => null);
    const getActiveBiomeId = deps.getActiveBiomeId || (() => "");
    const getBiomes = deps.getBiomes || (() => []);
    const getShipPosition = deps.getShipPosition || (() => ({ x: 0, y: 0 }));
    const isSpaceshipHidden = deps.isSpaceshipHidden || (() => false);

    const STAGE_FLAG_PREFIX = "__quest_stage:";
    const SELECTED_QUEST_FLAG = "__quest_selected_id";
    const STYLE_ID = "assemblage-quest-notif-style";
    let journalOverlay = null;
    let journalBody = null;
    let journalCompassBtn = null;
    let journalOpen = false;
    let unreadCount = 0;
    let notifOverlayEl = null;
    const notifQueue = [];
    let activeNotif = null;
    let notifKeyListenerAttached = false;
    const customTargetResolvers = new Map();

    function ensureNotifStyles() {
      if (document.getElementById(STYLE_ID)) return;
      const st = document.createElement("style");
      st.id = STYLE_ID;
      st.textContent = `
        @keyframes aqNotifIn {
          0% { opacity: 0; transform: translateY(14px) scale(0.94) rotate(-1.1deg); }
          65% { opacity: 1; transform: translateY(-2px) scale(1.01) rotate(0.3deg); }
          100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
        }
        @keyframes aqNotifOut {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-8px) scale(0.96) rotate(0.8deg); }
        }
        #assemblage-quest-notif-overlay {
          position: fixed;
          inset: 0;
          z-index: 10050;
          display: none;
          align-items: center;
          justify-content: center;
          padding: var(--settings-safe-top, max(66px, calc(env(safe-area-inset-top, 12px) + 54px))) max(16px, env(safe-area-inset-right, 16px)) max(16px, env(safe-area-inset-bottom, 16px)) max(16px, env(safe-area-inset-left, 16px));
          background: var(--paper-veil, rgba(8, 7, 16, 0.84));
          pointer-events: auto;
        }
        #assemblage-quest-notif-overlay.open {
          display: flex;
        }
        .aq-notif-card {
          pointer-events: auto;
          cursor: default;
          width: min(500px, 94vw);
          max-height: 100%;
          overflow-y: auto;
          background:
            radial-gradient(ellipse at 50% -12%, rgba(255, 216, 89, 0.14), transparent 54%),
            linear-gradient(165deg, var(--paper-bg, #16172a), var(--paper-bg-deep, #0c0d1a));
          border: 2.5px solid var(--paper-ink, #070611);
          border-top: 4px solid #ffd859;
          border-right: 7px solid var(--paper-shadow, #020207);
          border-bottom: 9px solid var(--paper-shadow, #020207);
          border-radius: 0;
          clip-path: var(--cut-panel-alt, url(#paper-cut-panel-alt));
          padding: 24px 26px;
          color: #f4f8ff;
          font-family: var(--paper-font, "Fredoka", "Nunito", system-ui, -apple-system, sans-serif);
          box-shadow: none;
          animation: aqNotifIn 0.22s cubic-bezier(0.22, 1.25, 0.36, 1) forwards;
        }
        .aq-notif-card.completed {
          border-top-color: #38e59d;
          background:
            linear-gradient(162deg, rgba(56, 229, 157, 0.1) 0%, transparent 36%),
            linear-gradient(155deg, #193530, #13192c);
        }
        .aq-notif-card.failed {
          border-top-color: #ff5e6c;
          background:
            linear-gradient(162deg, rgba(255, 94, 108, 0.1) 0%, transparent 36%),
            linear-gradient(155deg, #321826, #191326);
        }
        .aq-notif-card.leaving {
          animation: aqNotifOut 0.16s ease forwards;
        }
        .aq-notif-banner {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 14px;
        }
        .aq-notif-medallion {
          width: 68px;
          height: 68px;
          flex: 0 0 68px;
          border-radius: 0;
          clip-path: var(--cut-card-a, polygon(1.9% 1%, 98.8% 0%, 100% 98.1%, 0.7% 100%));
          border: 3px solid var(--paper-ink, #090713);
          border-right: 5px solid var(--paper-shadow, #06040e);
          border-bottom: 5px solid var(--paper-shadow, #06040e);
          background: radial-gradient(circle at 50% 40%, rgba(255, 210, 63, 0.28), #121124);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 46px;
          line-height: 1;
          box-shadow: none;
        }
        .aq-notif-card.completed .aq-notif-medallion {
          background: radial-gradient(circle at 50% 40%, rgba(56, 229, 157, 0.32), #122422);
        }
        .aq-notif-head-col {
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
        }
        .aq-notif-status-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .aq-notif-pill {
          display: inline-flex;
          align-items: center;
          padding: 4px 13px;
          border-radius: 0;
          clip-path: var(--cut-pill, polygon(3% 4%, 97.6% 0%, 99% 95%, 1.4% 100%));
          border: none;
          background: rgba(255, 210, 63, 0.22);
          color: #ffe394;
          font-size: 13.5px;
          font-weight: 900;
        }
        .aq-notif-card.completed .aq-notif-pill {
          background: rgba(56, 229, 157, 0.22);
          color: #86efac;
        }
        .aq-notif-card.failed .aq-notif-pill {
          background: rgba(255, 94, 108, 0.22);
          color: #fca5a5;
        }
        .aq-notif-queue-badge {
          font-size: 13px;
          font-weight: 800;
          color: #bcd6f0;
        }
        .aq-notif-title {
          font-size: 21px;
          font-weight: 900;
          color: #ffffff;
          line-height: 1.25;
        }
        .aq-notif-sub {
          font-size: 16.5px;
          color: #dcebfa;
          margin-top: 4px;
          line-height: 1.5;
        }
        .aq-notif-reward {
          margin-top: 14px;
          padding: 10px 14px;
          border-radius: 0;
          clip-path: var(--cut-card-b, polygon(0.7% 1.8%, 99.3% 0.5%, 98.3% 99.4%, 1.6% 98.3%));
          background: rgba(56, 229, 157, 0.16);
          border: none;
          border-left: 4px solid #38e59d;
          font-size: 15px;
          font-weight: 800;
          color: #bbf7d0;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .aq-notif-actions {
          margin-top: 18px;
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }
        .aq-notif-btn {
          position: relative;
          isolation: isolate;
          border-radius: 0;
          padding: 11px 18px;
          font-size: 15px;
          font-weight: 900;
          cursor: pointer;
          border: none;
          background: transparent;
          color: #e8f4ff;
          box-shadow: none;
          transition: transform 0.09s ease;
        }
        .aq-notif-btn::before {
          content: "";
          position: absolute;
          inset: 0;
          transform: translate(3px, 4px);
          background: var(--paper-shadow, #06040e);
          clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
          z-index: -2;
          pointer-events: none;
        }
        .aq-notif-btn::after {
          content: "";
          position: absolute;
          inset: 0;
          background: var(--aq-btn-fill, #262547);
          clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
          z-index: -1;
          pointer-events: none;
        }
        .aq-notif-btn:hover { transform: translate(-1px, -1.5px); }
        .aq-notif-btn:active { transform: translate(2.5px, 3.5px); }
        .aq-notif-btn.primary {
          --aq-btn-fill: #ffd23f;
          color: #161326;
        }
        .aq-notif-card.completed .aq-notif-btn.primary {
          --aq-btn-fill: #2ed88f;
          color: #052011;
        }
        .aq-quest-card-clickable {
          cursor: pointer;
          border-radius: 0 !important;
          clip-path: var(--cut-card-a, polygon(1.9% 1%, 98.8% 0%, 100% 98.1%, 0.7% 100%));
          border: 2.5px solid var(--paper-ink, #090713) !important;
          border-right: 5px solid var(--paper-shadow, #06040e) !important;
          border-bottom: 6px solid var(--paper-shadow, #06040e) !important;
          box-shadow: none !important;
          transition: transform 0.1s ease;
        }
        .aq-quest-card-clickable:hover,
        .aq-quest-card-clickable:focus-visible {
          transform: translate(-1px, -2px) rotate(-0.3deg);
          border-top-color: #73fad1 !important;
          outline: none;
        }
        .aq-quest-card-clickable:active {
          transform: translate(2px, 3px);
        }
        .aq-quest-card-selected {
          border-top: 4px solid #ffd23f !important;
          background: #272544 !important;
        }
        .aq-quest-card-main {
          position: relative;
          border: 2.5px solid var(--paper-ink, #090713) !important;
          border-top: 4px solid #ffd24c !important;
          border-right: 6px solid var(--paper-shadow, #06040e) !important;
          border-bottom: 7px solid var(--paper-shadow, #06040e) !important;
          border-radius: 0 !important;
          clip-path: var(--cut-card-b, polygon(0.7% 1.8%, 99.3% 0.5%, 98.3% 99.4%, 1.6% 98.3%));
          background: linear-gradient(155deg, #2d2745, #1b1a34) !important;
          box-shadow: none !important;
        }
        .aq-quest-card-main.aq-quest-card-clickable:hover,
        .aq-quest-card-main.aq-quest-card-clickable:focus-visible {
          transform: translate(-1px, -2px) rotate(-0.3deg);
          border-top-color: #ffe27a !important;
          outline: none;
        }
        .aq-quest-card-main.completed {
          border-top-color: #38e59d !important;
          background: linear-gradient(155deg, #1b3634, #171e34) !important;
        }
        .aq-quest-card-main.completed.aq-quest-card-clickable:hover,
        .aq-quest-card-main.completed.aq-quest-card-clickable:focus-visible {
          border-top-color: #7bf0c4 !important;
        }
        .aq-quest-card-main.failed {
          border-top-color: #ff5e6c !important;
          background: linear-gradient(155deg, #351b2b, #1b1930) !important;
        }
        .aq-quest-footer {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }
        .aq-target-chip {
          font-size: 13.5px;
          font-weight: 700;
          color: #b8e2fc;
          background: #141328;
          border: none;
          border-radius: 0;
          clip-path: var(--cut-pill, polygon(3% 4%, 97.6% 0%, 99% 95%, 1.4% 100%));
          padding: 6px 14px;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .aq-track-btn {
          appearance: none;
          -webkit-appearance: none;
          border-radius: 0;
          clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
          padding: 6px 14px;
          font-size: 13.5px;
          font-weight: 800;
          cursor: pointer;
          border: none;
          background: #252444;
          color: #e8f4ff;
          transition: transform 0.09s ease;
        }
        .aq-track-btn:hover { transform: translateY(-1px); background: #313059; }
        .aq-track-btn:active { transform: translate(1.5px, 2px); }
        .aq-track-btn.active {
          background: #ffd23f;
          color: #161326;
        }
        .aq-hdr-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .aq-hdr-compass-btn {
          background: #1f4c64;
          border: none;
          color: #d6fbff;
          border-radius: 0;
          clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
          padding: 7px 14px;
          font-size: 14.5px;
          font-weight: 800;
          cursor: pointer;
          transition: transform 0.09s ease;
        }
        .aq-hdr-compass-btn:hover {
          background: #286280;
          transform: translateY(-1px);
        }
          border-color: rgba(56, 224, 255, 0.85);
        }
        #assemblage-quest-journal {
          padding: var(--settings-safe-top, max(66px, calc(env(safe-area-inset-top, 12px) + 54px))) max(16px, env(safe-area-inset-right, 16px)) max(16px, env(safe-area-inset-bottom, 16px)) max(16px, env(safe-area-inset-left, 16px));
        }
        .aq-journal-panel {
          max-height: 100%;
        }
        @media (max-height: 540px) and (min-width: 480px) {
          #assemblage-quest-notif-overlay,
          #assemblage-quest-journal {
            padding: max(10px, env(safe-area-inset-top, 10px)) max(14px, env(safe-area-inset-right, 14px)) max(10px, env(safe-area-inset-bottom, 10px)) var(--settings-safe-left, max(68px, calc(env(safe-area-inset-left, 12px) + 56px)));
          }
        }
      `;
      document.head.appendChild(st);
    }

    function isNotificationAllowed() {
      const data = getQuestsData();
      const gateFlag = String(data?.notifyAfterFlag || "").trim();
      if (!gateFlag) return true;
      return Boolean(getFlag(gateFlag, false));
    }

    function isDialogueOpen() {
      const dlgSvc = getService("dialogue");
      return Boolean(dlgSvc && typeof dlgSvc.isOpen === "function" && dlgSvc.isOpen());
    }

    function isShipFlightActive() {
      return Boolean(typeof document !== "undefined" && document.body && document.body.classList.contains("assemblage-ship-flight-active"));
    }

    function ensureNotifOverlay() {
      ensureNotifStyles();
      if (!notifOverlayEl) {
        notifOverlayEl = document.createElement("div");
        notifOverlayEl.id = "assemblage-quest-notif-overlay";
        notifOverlayEl.setAttribute("role", "dialog");
        notifOverlayEl.setAttribute("aria-modal", "true");
        notifOverlayEl.addEventListener("click", (ev) => {
          if (ev.target === notifOverlayEl && activeNotif) {
            dismissActiveNotification(false);
          }
        });
        document.body.appendChild(notifOverlayEl);
      }
      if (!notifKeyListenerAttached) {
        notifKeyListenerAttached = true;
        window.addEventListener("keydown", (ev) => {
          if (!activeNotif) return;
          if (ev.key === "Escape" || ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            dismissActiveNotification(false);
          }
        }, true);
      }
    }

    function dismissActiveNotification(openJournal = false) {
      if (!activeNotif) return;
      activeNotif = null;
      if (notifOverlayEl) {
        notifOverlayEl.innerHTML = "";
      }
      if (openJournal) {
        if (notifOverlayEl) notifOverlayEl.classList.remove("open");
        setGamePaused("quest_notif", false);
        toggleJournal(true);
        return;
      }
      if (notifQueue.length > 0) {
        showNextQuestNotification();
      } else {
        if (notifOverlayEl) notifOverlayEl.classList.remove("open");
        setGamePaused("quest_notif", false);
      }
    }

    function showNextQuestNotification() {
      if (activeNotif || notifQueue.length === 0 || journalOpen || isShipFlightActive()) return;
      ensureNotifOverlay();
      const item = notifQueue.shift();
      activeNotif = item;
      setGamePaused("quest_notif", true);

      const { kind, quest, stageDef, rewardInfo } = item;
      const card = document.createElement("div");
      card.className = "aq-notif-card" + (kind === "completed" ? " completed" : (kind === "failed" ? " failed" : ""));
      const pillLabel = kind === "completed"
        ? "✅ Terminée"
        : (kind === "new"
          ? "✨ Nouvelle quête"
          : (kind === "failed" ? "❌ Échouée" : "📜 Mise à jour"));

      const banner = document.createElement("div");
      banner.className = "aq-notif-banner";

      const notifCtx = `${quest.title || ""} ${(stageDef && stageDef.text) || ""}`.trim();
      const medallion = document.createElement("div");
      medallion.className = "aq-notif-medallion";
      medallion.innerHTML = formatRichTextHtml(quest.icon || "📜", 38, { contextText: notifCtx });

      const headCol = document.createElement("div");
      headCol.className = "aq-notif-head-col";

      const statusRow = document.createElement("div");
      statusRow.className = "aq-notif-status-row";
      const pill = document.createElement("span");
      pill.className = "aq-notif-pill";
      pill.textContent = pillLabel;
      statusRow.appendChild(pill);
      if (notifQueue.length > 0) {
        const kRight = document.createElement("span");
        kRight.className = "aq-notif-queue-badge";
        kRight.textContent = `+${notifQueue.length}`;
        statusRow.appendChild(kRight);
      }

      const title = document.createElement("div");
      title.className = "aq-notif-title";
      title.innerHTML = formatRichTextHtml(quest.title, 20, { contextText: (stageDef && stageDef.text) || "" });

      headCol.appendChild(statusRow);
      headCol.appendChild(title);
      banner.appendChild(medallion);
      banner.appendChild(headCol);
      card.appendChild(banner);

      if (stageDef && stageDef.text) {
        const sub = document.createElement("div");
        sub.className = "aq-notif-sub";
        sub.innerHTML = formatRichTextHtml(stageDef.text, 19, { contextText: quest.title || "" });
        card.appendChild(sub);
      }

      if (rewardInfo && rewardInfo.el) {
        const rw = document.createElement("div");
        rw.className = "aq-notif-reward";
        const suffix = rewardInfo.dropped ? " • Sur la map !" : "";
        rw.innerHTML = `🎁 +${rewardInfo.count} ${formatElementInlineHtml(rewardInfo.el, 26)}${suffix}`;
        card.appendChild(rw);
      }

      const actionsRow = document.createElement("div");
      actionsRow.className = "aq-notif-actions";

      const journalBtn = document.createElement("button");
      journalBtn.type = "button";
      journalBtn.className = "aq-notif-btn";
      journalBtn.textContent = "📜 Voir le journal";
      journalBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        dismissActiveNotification(true);
      });

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "aq-notif-btn primary";
      okBtn.textContent = "Continuer";
      okBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        dismissActiveNotification(false);
      });

      actionsRow.appendChild(journalBtn);
      actionsRow.appendChild(okBtn);
      card.appendChild(actionsRow);

      notifOverlayEl.innerHTML = "";
      notifOverlayEl.appendChild(card);
      notifOverlayEl.classList.add("open");

      if (hostAudio && typeof hostAudio.playTone === "function") {
        try {
          if (kind === "completed") {
            hostAudio.playTone(587.3, 0.11, "triangle", 0.11);
            setTimeout(() => {
              try { hostAudio.playTone(880, 0.18, "sine", 0.12); } catch (_e) {}
            }, 110);
          } else if (kind === "new") {
            hostAudio.playTone(523.25, 0.10, "triangle", 0.08);
          }
        } catch (_e) {}
      }
    }

    function showQuestNotification(kind, quest, stageDef, rewardInfo = null) {
      notifQueue.push({ kind, quest, stageDef, rewardInfo });
      if (!activeNotif && !journalOpen) {
        showNextQuestNotification();
      }
    }

    function getList() {
      const data = getQuestsData();
      return Array.isArray(data?.quests) ? data.quests : [];
    }

    function getQuest(qid) {
      const target = String(qid || "").trim();
      return getList().find((q) => q && q.id === target) || null;
    }

    function getStage(qid) {
      const v = Number(getFlag(STAGE_FLAG_PREFIX + String(qid || ""), 0));
      return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    }

    function getStageDef(quest, stageNum) {
      if (!quest || !Array.isArray(quest.stages)) return null;
      return quest.stages.find((s) => s && Number(s.stage) === Number(stageNum)) || null;
    }

    function getStatus(qid) {
      const q = getQuest(qid);
      const stNum = getStage(qid);
      if (!q || stNum <= 0) return "inactive";
      const st = getStageDef(q, stNum);
      return st ? String(st.status || "active") : "active";
    }

    function setStage(qid, stageNum, opts = null) {
      const q = getQuest(qid);
      if (!q) return false;
      const targetNum = Math.max(1, Math.floor(Number(stageNum) || 0));
      const stDef = getStageDef(q, targetNum);
      if (!stDef) return false;

      const prevNum = getStage(qid);
      if (prevNum === targetNum) return false;
      const prevStatus = getStatus(qid);
      if ((prevStatus === "completed" || prevStatus === "failed") && !(opts && opts.force)) {
        return false;
      }

      setFlag(STAGE_FLAG_PREFIX + q.id, targetNum);
      const status = String(stDef.status || "active");
      if (status === "completed") {
        setFlag(`quest:${q.id}:completed`, true);
      } else if (status === "failed") {
        setFlag(`quest:${q.id}:failed`, true);
      }
      if (stDef.setFlag && !getFlag(stDef.setFlag, false)) {
        setFlag(stDef.setFlag, true);
      }
      let rewardInfo = null;
      if (stDef.rewardElementId && !(opts && opts.silent)) {
        const rwId = String(stDef.rewardElementId).trim();
        const rwCount = Math.max(1, Number(stDef.rewardCount || 1));
        const rwEl = getElementsById().get(rwId) || null;
        if (rwEl && rewardManager && typeof rewardManager.spawnRewardDrop === "function") {
          const baseAngle = Math.random() * Math.PI * 2;
          let droppedAny = false;
          for (let i = 0; i < rwCount; i++) {
            const d = rewardManager.spawnRewardDrop(rwEl, {
              qty: 1,
              forceItem: true,
              dropIndex: i,
              dropTotal: rwCount,
              baseAngle,
              source: "quest",
              sourceId: q.id,
            });
            if (d) droppedAny = true;
          }
          if (!droppedAny) {
            addItem(rwId, rwCount);
          }
          rewardInfo = { el: rwEl, count: rwCount, dropped: droppedAny };
        } else {
          addItem(rwId, rwCount);
          if (rwEl) rewardInfo = { el: rwEl, count: rwCount, dropped: false };
        }
      }

      const notifKind = prevNum === 0
        ? "new"
        : (status === "completed" ? "completed" : (status === "failed" ? "failed" : "updated"));
      if (!(opts && opts.silent) && (notifKind === "new" || isNotificationAllowed())) {
        showQuestNotification(notifKind, q, stDef, rewardInfo);
        if (!journalOpen) {
          unreadCount++;
        }
      }

      emitHostEvent("quest:updated", { questId: q.id, stage: targetNum, status, prevStage: prevNum });
      if (status === "completed") emitHostEvent("quest:completed", { questId: q.id, stage: targetNum });
      if (status === "failed") emitHostEvent("quest:failed", { questId: q.id, stage: targetNum });

      if (status === "completed" || status === "failed") {
        const storedSelected = String(getFlag(SELECTED_QUEST_FLAG, "") || "").trim();
        if (storedSelected === q.id) {
          setFlag(SELECTED_QUEST_FLAG, "");
          const nextEntry = getSelectedQuest();
          emitHostEvent("quest:selected", {
            questId: nextEntry ? nextEntry.quest.id : "",
            entry: nextEntry,
          });
        }
      }

      refreshJournalUi();
      return true;
    }

    function start(qid, opts = null) {
      const q = getQuest(qid);
      if (!q || !Array.isArray(q.stages) || q.stages.length === 0) return false;
      if (getStage(qid) > 0 && !(opts && opts.force)) return false;
      return setStage(qid, Number(q.stages[0].stage || 10), opts);
    }

    function getActiveQuests() {
      return getList()
        .map((q) => {
          const stage = getStage(q.id);
          const stageDef = stage > 0 ? getStageDef(q, stage) : null;
          return {
            quest: q,
            stage,
            status: stageDef ? String(stageDef.status || "active") : "inactive",
            stageDef,
          };
        })
        .filter((entry) => entry.stage > 0);
    }

    function isSubObjectiveDone(rawSub, entry) {
      if (!rawSub || typeof rawSub !== "object") return false;
      if (entry && entry.status === "completed") return true;
      const flagKey = String(rawSub.flagKey || "").trim();
      if (flagKey) return Boolean(getFlag(flagKey, false));
      const statKey = String(rawSub.statKey || "").trim();
      const target = Math.max(0, Math.floor(Number(rawSub.target || 0)));
      const statVal = statKey ? Math.max(0, Math.floor(Number(getStat(statKey) || 0))) : 0;
      return Boolean(statKey && target > 0 && statVal >= target);
    }

    function isSubObjectiveVisible(rawSub, entry) {
      if (!rawSub || typeof rawSub !== "object") return false;
      const stageDone = Boolean(entry && entry.status === "completed");
      const hideIfFlag = String(rawSub.hideIfFlag || "").trim();
      const showIfFlag = String(rawSub.showIfFlag || "").trim();
      if (hideIfFlag && (stageDone || Boolean(getFlag(hideIfFlag, false)))) return false;
      if (showIfFlag && !stageDone && !Boolean(getFlag(showIfFlag, false))) return false;
      return true;
    }

    function getSelectedQuestId() {
      const entries = getActiveQuests().filter((e) => e && e.status === "active");
      if (entries.length === 0) return "";
      const stored = String(getFlag(SELECTED_QUEST_FLAG, "") || "").trim();
      if (stored && entries.some((e) => e.quest.id === stored)) {
        return stored;
      }
      const mainEntry = entries.find((e) => String(e.quest.category || "").toLowerCase() === "main");
      return (mainEntry || entries[0]).quest.id;
    }

    function getSelectedQuest() {
      const sid = getSelectedQuestId();
      if (!sid) return null;
      return getActiveQuests().find((e) => e && e.quest && e.quest.id === sid && e.status === "active") || null;
    }

    function setSelectedQuestId(qid, opts = null) {
      const cleanId = String(qid || "").trim();
      const entry = cleanId
        ? getActiveQuests().find((e) => e && e.quest && e.quest.id === cleanId && e.status === "active")
        : null;
      if (!entry) return false;
      const prevId = String(getFlag(SELECTED_QUEST_FLAG, "") || "").trim();
      setFlag(SELECTED_QUEST_FLAG, cleanId);
      emitHostEvent("quest:selected", { questId: cleanId, entry });
      if (!(opts && opts.silent) && prevId !== cleanId) {
        showToast(`🧭 Quête suivie : ${entry.quest.icon || "📜"} ${entry.quest.title}`);
      }
      refreshJournalUi();
      return true;
    }

    function getAnchorDefById(anchorId) {
      const target = String(anchorId || "").trim();
      if (!target) return null;
      const data = getAnchorsData();
      const list = Array.isArray(data?.anchors) ? data.anchors : [];
      return list.find((a) => a && a.enabled !== false && String(a.id || "").trim() === target) || null;
    }

    function getBiomeMeta(biomeId) {
      const bid = String(biomeId || "").trim();
      if (!bid) return null;
      const list = getBiomes();
      if (!Array.isArray(list)) return null;
      return list.find((b) => b && String(b.id || "").trim() === bid) || null;
    }

    function pickAnchorTargetBiome(anchorDef) {
      if (!anchorDef) return "";
      if (Array.isArray(anchorDef.biomes)) {
        const specific = anchorDef.biomes.map((x) => String(x || "").trim()).filter((x) => x && x !== "all");
        if (specific.length > 0) return specific[0];
        if (anchorDef.biomes.includes("all")) return "all";
      }
      const single = String(anchorDef.biome || "").trim();
      if (single) {
        const parts = single.split(",").map((x) => x.trim()).filter(Boolean);
        const specific = parts.find((x) => x !== "all");
        return specific || parts[0] || "";
      }
      return "";
    }

    function deriveAnchorShortTitle(anchorObj, fallbackId = "") {
      const name = String(anchorObj?.name || "").trim();
      if (name && !/^ancre\b/i.test(name)) return name;
      const desc = String(anchorObj?.description || "").trim();
      if (desc) {
        const dashParts = desc.split("—").map((p) => p.trim()).filter(Boolean);
        if (dashParts.length > 1) {
          const beforeDash = dashParts[0].split("(")[0].trim();
          if (beforeDash.length >= 2 && beforeDash.length <= 46 && !/^(?:ancre|portail\s+minigd)\b/i.test(beforeDash)) {
            return beforeDash;
          }
          const afterDash = dashParts.slice(1).join("—").split("(")[0].trim().replace(/\.$/, "");
          if (afterDash.length >= 2 && afterDash.length <= 46 && !/^ancre\b/i.test(afterDash)) {
            return afterDash;
          }
        }
        const cand = desc.split("(")[0].trim().replace(/\.$/, "");
        if (cand.length >= 2 && cand.length <= 46 && !/^ancre\b/i.test(cand)) return cand;
      }
      const id = String(anchorObj?.id || fallbackId || "").trim().replace(/^(?:ancre|anchor)_+/i, "");
      if (!id) return "Objectif";
      return id
        .split("_")
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(" ");
    }

    function buildShipActionResult(q, curBiome, spec) {
      const s = (spec && typeof spec === "object") ? spec : {};
      const title = String(s.title || s.label || "Vaisseau").trim() || "Vaisseau";
      const emoji = String(s.emoji || s.icon || q?.icon || "🛸").trim() || "🛸";
      const shortLabel = String(s.shortLabel || `🛸 ${title}`).trim();
      const summaryText = String(s.summaryText || `🛸 ${title}`).trim();
      if (isSpaceshipHidden()) {
        return {
          quest: q,
          targets: [],
          summaryText: String(s.hiddenText || summaryText || "🛸 Retournez au Vaisseau"),
        };
      }
      const shipPos = getShipPosition() || { x: 0, y: 0 };
      return {
        quest: q,
        targets: [{
          id: `quest_ship_action:${q ? q.id : "quest"}`,
          kind: "ship_action",
          anchorId: "",
          emoji,
          title,
          shortLabel,
          x: Number(shipPos.x || 0),
          y: Number(shipPos.y || 0),
          biomeId: curBiome,
          inCurrentBiome: true,
          hasDirection: true,
        }],
        summaryText,
      };
    }

    function buildBiomeRouteResult(q, curBiome, targetBiomeIds, opts = null) {
      const list = Array.isArray(targetBiomeIds) ? targetBiomeIds : [targetBiomeIds];
      const cleanIds = [];
      for (const raw of list) {
        const bid = String(raw || "").trim();
        if (bid && !cleanIds.includes(bid)) cleanIds.push(bid);
      }
      if (cleanIds.length === 0) return null;
      const o = (opts && typeof opts === "object") ? opts : {};

      if (cleanIds.includes(curBiome)) {
        const bMeta = getBiomeMeta(curBiome);
        const label = bMeta ? `${bMeta.icon || "📍"} ${bMeta.name}` : "Dans ce biome";
        return {
          quest: q,
          targets: [],
          summaryText: String(o.inBiomeSummaryText || `📍 Dans ce biome (${label})`),
        };
      }

      const uniqueBiomes = cleanIds.map((bid) => {
        const bMeta = getBiomeMeta(bid);
        return {
          biomeId: bid,
          biomeIcon: String(bMeta?.icon || "🌌"),
          biomeName: String(bMeta?.name || bid),
        };
      });
      const first = uniqueBiomes[0];
      const viaTitle = uniqueBiomes.length <= 1
        ? `Via Vaisseau → ${first.biomeIcon} ${first.biomeName}`
        : `Via Vaisseau → ${uniqueBiomes.map((b) => b.biomeIcon).join(", ")}`;
      const shortLabel = String(
        o.shortLabel
        || (uniqueBiomes.length <= 1
          ? `🛸 → ${first.biomeIcon} ${first.biomeName}`
          : `🛸 → ${uniqueBiomes.map((b) => b.biomeIcon).join(", ")}`)
      );
      if (isSpaceshipHidden()) {
        return {
          quest: q,
          targets: [],
          summaryText: String(o.hiddenSummaryText || `🌌 Destination : ${first.biomeIcon} ${first.biomeName}`),
        };
      }
      const shipPos = getShipPosition() || { x: 0, y: 0 };
      return {
        quest: q,
        targets: [{
          id: `quest_ship:${q ? q.id : "quest"}`,
          kind: "biome_via_ship",
          anchorId: "",
          emoji: String(o.emoji || first.biomeIcon || "🛸"),
          title: String(o.title || viaTitle),
          shortLabel,
          x: Number(shipPos.x || 0),
          y: Number(shipPos.y || 0),
          biomeId: first.biomeId,
          inCurrentBiome: false,
          hasDirection: true,
        }],
        summaryText: String(o.summaryText || `🛸 ${viaTitle}`),
      };
    }

    function registerTargetResolver(questId, fn) {
      const key = String(questId || "").trim();
      if (!key || typeof fn !== "function") return false;
      customTargetResolvers.set(key, fn);
      if (journalOpen) refreshJournalUi();
      return true;
    }

    function unregisterTargetResolver(questId) {
      const key = String(questId || "").trim();
      if (!key) return false;
      const deleted = customTargetResolvers.delete(key);
      if (deleted && journalOpen) refreshJournalUi();
      return deleted;
    }

    function resolveQuestTargets(entryOrId) {
      const entry = (typeof entryOrId === "string")
        ? (getActiveQuests().find((e) => e && e.quest && e.quest.id === String(entryOrId).trim()) || null)
        : entryOrId;
      if (!entry || !entry.quest || entry.status !== "active") {
        return { quest: entry ? entry.quest : null, targets: [], summaryText: "" };
      }
      const q = entry.quest;
      const st = entry.stageDef;
      if (!st) {
        return { quest: q, targets: [], summaryText: "" };
      }

      const curBiome = String(getActiveBiomeId() || "").trim();

      const customFn = customTargetResolvers.get(q.id) || customTargetResolvers.get("*");
      if (typeof customFn === "function") {
        try {
          const customRes = customFn(entry, {
            curBiome,
            getBiomeMeta,
            getShipPosition,
            isSpaceshipHidden,
            getResolvedAnchor,
            getAnchorDefById,
            buildShipTarget: (spec) => buildShipActionResult(q, curBiome, spec),
            buildBiomeTarget: (biomeIds, opts) => buildBiomeRouteResult(q, curBiome, biomeIds, opts),
          });
          if (customRes && typeof customRes === "object") {
            return {
              quest: q,
              targets: Array.isArray(customRes.targets) ? customRes.targets : [],
              summaryText: String(customRes.summaryText || ""),
            };
          }
        } catch (_e) {}
      }

      const anchorIds = [];
      const biomeIds = [];
      let shipMarkerSpec = null;
      const pushUnique = (arr, val) => {
        const clean = String(val || "").trim();
        if (clean && !arr.includes(clean)) arr.push(clean);
      };

      const subAnchorIds = [];
      const subBiomeIds = [];
      let subShipSpec = null;
      if (Array.isArray(st.subObjectives)) {
        for (const sub of st.subObjectives) {
          if (!sub || typeof sub !== "object") continue;
          if (!isSubObjectiveVisible(sub, entry)) continue;
          if (isSubObjectiveDone(sub, entry)) continue;
          const sAnchor = String(sub.markerAnchorId || sub.anchorId || "").trim();
          const sAnchors = Array.isArray(sub.markerAnchorIds) ? sub.markerAnchorIds : [];
          const sBiome = String(sub.markerBiomeId || sub.biomeId || "").trim();
          if (sAnchor || sAnchors.length > 0) {
            if (sAnchor) pushUnique(subAnchorIds, sAnchor);
            for (const aid of sAnchors) pushUnique(subAnchorIds, aid);
          } else if (sBiome) pushUnique(subBiomeIds, sBiome);
          else if (sub.markerShip && !subShipSpec) {
            subShipSpec = {
              emoji: String(sub.markerShipIcon || sub.icon || q.icon || "🛸"),
              title: String(sub.markerShipLabel || sub.label || "Vaisseau"),
              shortLabel: String(sub.markerShipShortLabel || `🛸 ${sub.markerShipLabel || "Assemblage"}`),
              summaryText: String(sub.markerShipSummary || `🛸 Vaisseau → ${sub.markerShipLabel || sub.label || "Assemblage"}`),
            };
          }
        }
      }

      for (const id of subAnchorIds) pushUnique(anchorIds, id);
      for (const bid of subBiomeIds) pushUnique(biomeIds, bid);
      if (subShipSpec) shipMarkerSpec = subShipSpec;

      if (subAnchorIds.length === 0) {
        if (st.markerAnchorId) pushUnique(anchorIds, st.markerAnchorId);
        if (Array.isArray(st.markerAnchorIds)) {
          for (const aid of st.markerAnchorIds) pushUnique(anchorIds, aid);
        }
      }

      if (String(q.category || "").toLowerCase() === "main" && subAnchorIds.length === 0) {
        const guideSvc = getService("guide_scenario");
        if (guideSvc && typeof guideSvc.getActiveCompassGuidance === "function") {
          try {
            const guidance = guideSvc.getActiveCompassGuidance();
            if (guidance && Array.isArray(guidance.anchors)) {
              for (const aid of guidance.anchors) pushUnique(anchorIds, aid);
            }
          } catch (_e) {}
        }
      }

      if (anchorIds.length === 0 && st.markerBiomeId) {
        pushUnique(biomeIds, st.markerBiomeId);
      }
      if (!shipMarkerSpec && st.markerShip) {
        shipMarkerSpec = {
          emoji: String(st.markerShipIcon || q.icon || "🛸"),
          title: String(st.markerShipLabel || "Vaisseau"),
          shortLabel: String(st.markerShipShortLabel || `🛸 ${st.markerShipLabel || "Vaisseau"}`),
          summaryText: String(st.markerShipSummary || `🛸 Vaisseau → ${st.markerShipLabel || "Assemblage"}`),
        };
      }

      const directTargets = [];
      const otherBiomeTargets = [];
      let inCurrentBiomeHint = false;

      for (const aid of anchorIds) {
        const resolved = getResolvedAnchor(aid);
        if (resolved && Number.isFinite(Number(resolved.x)) && Number.isFinite(Number(resolved.y))) {
          directTargets.push({
            id: `quest_anchor:${aid}`,
            kind: "anchor",
            anchorId: aid,
            emoji: String(resolved.emoji || q.icon || "📜"),
            title: deriveAnchorShortTitle(resolved, aid),
            x: Number(resolved.x),
            y: Number(resolved.y),
            biomeId: curBiome,
            inCurrentBiome: true,
            hasDirection: true,
          });
          continue;
        }
        const def = getAnchorDefById(aid);
        const targetBid = pickAnchorTargetBiome(def);
        if (targetBid && targetBid !== "all" && targetBid !== curBiome) {
          const bMeta = getBiomeMeta(targetBid);
          otherBiomeTargets.push({
            anchorId: aid,
            title: deriveAnchorShortTitle(def, aid),
            emoji: String(def?.emoji || bMeta?.icon || q.icon || "📍"),
            biomeId: targetBid,
            biomeIcon: String(bMeta?.icon || "🌌"),
            biomeName: String(bMeta?.name || targetBid),
          });
        }
      }

      for (const bid of biomeIds) {
        if (bid === curBiome) {
          inCurrentBiomeHint = true;
          continue;
        }
        const bMeta = getBiomeMeta(bid);
        otherBiomeTargets.push({
          anchorId: "",
          title: String(bMeta?.name || bid),
          emoji: String(bMeta?.icon || "🌌"),
          biomeId: bid,
          biomeIcon: String(bMeta?.icon || "🌌"),
          biomeName: String(bMeta?.name || bid),
        });
      }

      if (directTargets.length > 0) {
        const first = directTargets[0];
        const summaryText = directTargets.length === 1
          ? `📍 ${first.emoji} ${first.title}`
          : `📍 ${directTargets.map((t) => t.emoji).join(" ")} (${directTargets.length} repères)`;
        return { quest: q, targets: directTargets, summaryText };
      }

      if (otherBiomeTargets.length > 0) {
        const uniqueBiomes = [];
        const seenBiomes = new Set();
        for (const ot of otherBiomeTargets) {
          if (!ot.biomeId || seenBiomes.has(ot.biomeId)) continue;
          seenBiomes.add(ot.biomeId);
          uniqueBiomes.push(ot);
        }
        const first = uniqueBiomes[0] || otherBiomeTargets[0];
        const viaTitle = uniqueBiomes.length <= 1
          ? `Via Vaisseau → ${first.biomeIcon} ${first.biomeName}`
          : `Via Vaisseau → ${uniqueBiomes.map((b) => b.biomeIcon).join(", ")}`;
        const shortLabel = uniqueBiomes.length <= 1
          ? `🛸 → ${first.biomeIcon} ${first.biomeName}`
          : `🛸 → ${uniqueBiomes.map((b) => b.biomeIcon).join(", ")}`;
        if (isSpaceshipHidden()) {
          return { quest: q, targets: [], summaryText: `🌌 Destination : ${first.biomeIcon} ${first.biomeName}` };
        }
        const shipPos = getShipPosition() || { x: 0, y: 0 };
        return {
          quest: q,
          targets: [{
            id: `quest_ship:${q.id}`,
            kind: "biome_via_ship",
            anchorId: "",
            emoji: first.biomeIcon || "🛸",
            title: viaTitle,
            shortLabel,
            x: Number(shipPos.x || 0),
            y: Number(shipPos.y || 0),
            biomeId: first.biomeId,
            inCurrentBiome: false,
            hasDirection: true,
          }],
          summaryText: `🛸 ${viaTitle}`,
        };
      }

      if (inCurrentBiomeHint) {
        const bMeta = getBiomeMeta(curBiome);
        const label = bMeta ? `${bMeta.icon || "📍"} ${bMeta.name}` : "Dans ce biome";
        return { quest: q, targets: [], summaryText: `📍 Dans ce biome (${label})` };
      }

      if (shipMarkerSpec) {
        return buildShipActionResult(q, curBiome, shipMarkerSpec);
      }

      return { quest: q, targets: [], summaryText: "" };
    }

    function normalizeTriggerEvent(evName) {
      const ev = String(evName || "").trim();
      if (ev === "anchor_discovered") return "anchor:discovered";
      if (ev === "element:crafted" || ev === "element:collected") return "item:added";
      return ev;
    }

    function getTriggerRequiredFlags(tr) {
      if (!tr || !Array.isArray(tr.requiredFlags)) return [];
      return tr.requiredFlags.map((f) => String(f || "").trim()).filter(Boolean);
    }

    function areRequiredFlagsMet(tr) {
      const req = getTriggerRequiredFlags(tr);
      if (req.length === 0) return true;
      return req.every((fk) => Boolean(getFlag(fk, false)));
    }

    function isAutoTriggerSatisfiedNow(tr) {
      if (!tr) return false;
      const ev = normalizeTriggerEvent(tr.onEvent);
      const key = String(tr.key || "").trim();
      const req = getTriggerRequiredFlags(tr);
      if (!ev) return false;
      if (!areRequiredFlagsMet(tr)) return false;
      if (ev === "flag_set") {
        if (key) return Boolean(getFlag(key, false));
        return req.length > 0;
      }
      if (!key) return false;
      if (ev === "extension:unlocked") return Boolean(isExtensionUnlocked(key));
      if (ev === "item:added") {
        if (tr.requireInStock) {
          return Number(getElementQty(key) || 0) >= Math.max(1, Number(tr.count || 1));
        }
        return Boolean(hasElement(key));
      }
      if (ev === "anchor:discovered") return Boolean(isAnchorDiscovered(key));
      return false;
    }

    function isTriggerFromStageAllowed(tr, curStage) {
      const fromStage = Number((tr && tr.fromStage) || 0);
      return fromStage <= 0 || curStage === fromStage;
    }

    function isVerifiableTriggerEvent(evName) {
      const ev = normalizeTriggerEvent(evName);
      return ev === "flag_set" || ev === "extension:unlocked" || ev === "item:added" || ev === "anchor:discovered";
    }

    function computeReachableStage(q) {
      if (!q || !Array.isArray(q.stages) || q.stages.length === 0) return null;
      const triggers = Array.isArray(q.autoTriggers) ? q.autoTriggers : [];
      if (triggers.length === 0 || !triggers.every((tr) => tr && isVerifiableTriggerEvent(tr.onEvent))) {
        return null;
      }
      const curStage = getStage(q.id);
      const startStage = Number(q.stages[0].stage || 10);
      if (curStage > startStage && !triggers.some((tr) => tr && Number(tr.setStage || 100) === curStage)) {
        return null;
      }
      let reachable = startStage;
      for (let guard = 0; guard < 30; guard++) {
        let bestNext = reachable;
        for (const tr of triggers) {
          if (!tr || !isTriggerFromStageAllowed(tr, reachable) || !isAutoTriggerSatisfiedNow(tr)) continue;
          const targetStage = Number(tr.setStage || 100);
          if (targetStage > bestNext) bestNext = targetStage;
        }
        if (bestNext <= reachable) break;
        reachable = bestNext;
      }
      return reachable;
    }

    function reconcileAutoTriggers(silent = true, opts = null) {
      if (opts && opts.allowRepair) {
        for (const q of getList()) {
          if (!q) continue;
          const curStage = getStage(q.id);
          if (curStage <= 0) continue;
          const curStatus = getStatus(q.id);
          if (curStatus === "completed" || curStatus === "failed") continue;
          const reachable = computeReachableStage(q);
          if (reachable !== null && reachable < curStage) {
            setStage(q.id, reachable, { silent: true, force: true });
          }
        }
      }
      let changed = true;
      let guard = 0;
      while (changed && guard < 20) {
        changed = false;
        guard++;
        for (const q of getList()) {
          if (!q) continue;
          const curStage = getStage(q.id);
          if (curStage <= 0) continue;
          const curStatus = getStatus(q.id);
          if (curStatus === "completed" || curStatus === "failed") continue;
          const triggers = Array.isArray(q.autoTriggers) ? q.autoTriggers : [];
          let bestNextStage = curStage;
          for (const tr of triggers) {
            if (!tr || !isTriggerFromStageAllowed(tr, curStage) || !isAutoTriggerSatisfiedNow(tr)) continue;
            const targetStage = Number(tr.setStage || 100);
            if (targetStage <= bestNextStage) continue;
            bestNextStage = targetStage;
          }
          if (bestNextStage > curStage) {
            if (setStage(q.id, bestNextStage, { silent })) {
              changed = true;
            }
          }
        }
      }
    }

    function evaluateAutoStarts(silent = false) {
      for (const q of getList()) {
        if (!q || getStage(q.id) > 0) continue;
        if (q.autoStart) {
          start(q.id, { silent });
        } else if (q.startFlag && Boolean(getFlag(q.startFlag, false))) {
          start(q.id, { silent });
        }
      }
      reconcileAutoTriggers(silent, { allowRepair: true });
    }

    function handleTriggerEvent(eventName, key) {
      const ev = normalizeTriggerEvent(eventName);
      const k = String(key || "").trim();
      if (!ev || !k) return;
      let anyChanged = false;
      for (const q of getList()) {
        if (!q) continue;
        if (ev === "flag_set" && q.startFlag === k && getStage(q.id) === 0) {
          if (start(q.id)) anyChanged = true;
        }
        const triggers = Array.isArray(q.autoTriggers) ? q.autoTriggers : [];
        for (const tr of triggers) {
          if (!tr) continue;
          const trEv = normalizeTriggerEvent(tr.onEvent);
          const trKey = String(tr.key || "").trim();
          const reqFlags = getTriggerRequiredFlags(tr);
          const matchesFlag = ev === "flag_set" && (
            (trEv === "flag_set" && (trKey === k || reqFlags.includes(k))) ||
            (reqFlags.includes(k) && isAutoTriggerSatisfiedNow(tr))
          );
          const matchesDirect = trEv === ev && trKey === k;
          if (!matchesFlag && !matchesDirect) continue;
          if (!areRequiredFlagsMet(tr)) continue;
          if (trEv === "flag_set" && trKey && !Boolean(getFlag(trKey, false))) continue;
          if (trEv === "item:added" && tr.requireInStock && Number(getElementQty(trKey) || 0) < Math.max(1, Number(tr.count || 1))) {
            continue;
          }

          const curStage = getStage(q.id);
          const targetStage = Number(tr.setStage || 100);
          if (curStage <= 0) continue;
          if (targetStage <= curStage) continue;
          if (!isTriggerFromStageAllowed(tr, curStage)) continue;
          if (setStage(q.id, targetStage, tr.silent ? { silent: true } : null)) {
            anyChanged = true;
          }
        }
      }
      if (anyChanged) {
        reconcileAutoTriggers(false);
      }
    }

    // --- UI Journal léger ---
    function ensureJournalUi() {
      if (journalOverlay) return;
      journalOverlay = document.createElement("div");
      journalOverlay.id = "assemblage-quest-journal";
      journalOverlay.style.cssText = [
        "position:fixed;inset:0;z-index:10040;display:none;align-items:center;justify-content:center;",
        "background:var(--paper-veil,rgba(8,7,16,0.84));pointer-events:auto;"
      ].join("");

      const panel = document.createElement("div");
      panel.className = "aq-journal-panel";
      panel.style.cssText = [
        "width:min(700px,95vw);background:linear-gradient(165deg,var(--paper-bg,#16172a),var(--paper-bg-deep,#0c0d1a));",
        "border:2.5px solid var(--paper-ink,#070611);border-top:4px solid #ffd859;",
        "border-right:7px solid var(--paper-shadow,#020207);border-bottom:9px solid var(--paper-shadow,#020207);",
        "border-radius:0;clip-path:var(--cut-panel,url(#paper-cut-panel));",
        "padding:22px 24px;display:flex;flex-direction:column;gap:16px;",
        "color:#f4f8ff;font-family:var(--paper-font,\"Fredoka\",\"Nunito\",system-ui,-apple-system,sans-serif);"
      ].join("");

      const hdr = document.createElement("div");
      hdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;";

      const title = document.createElement("div");
      title.className = "aq-journal-title";
      title.textContent = "📜 Journal de Quêtes";
      title.style.cssText = "font-weight:900;font-size:21px;color:#ffd875;";

      const hdrActions = document.createElement("div");
      hdrActions.className = "aq-hdr-actions";

      journalCompassBtn = document.createElement("button");
      journalCompassBtn.type = "button";
      journalCompassBtn.className = "aq-hdr-compass-btn";
      journalCompassBtn.textContent = "🧭 Boussole";
      journalCompassBtn.style.display = "none";
      journalCompassBtn.addEventListener("click", () => {
        const boussoleSvc = getService("boussole_bis");
        if (boussoleSvc && typeof boussoleSvc.openPicker === "function") {
          toggleJournal(false);
          boussoleSvc.openPicker();
        }
      });

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = [
        "background:#e84c5c;border:2.5px solid var(--paper-ink,#090713);border-right:4px solid var(--paper-shadow,#06040e);border-bottom:5px solid var(--paper-shadow,#06040e);",
        "color:#ffffff;border-radius:0;clip-path:var(--cut-btn,polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));width:38px;height:38px;cursor:pointer;font-size:15px;font-weight:900;"
      ].join("");
      closeBtn.addEventListener("click", () => toggleJournal(false));

      hdrActions.appendChild(journalCompassBtn);
      hdrActions.appendChild(closeBtn);
      hdr.appendChild(title);
      hdr.appendChild(hdrActions);

      journalBody = document.createElement("div");
      journalBody.style.cssText = "overflow-y:auto;display:flex;flex-direction:column;gap:14px;padding:6px 6px 6px 6px;";

      panel.appendChild(hdr);
      panel.appendChild(journalBody);
      journalOverlay.appendChild(panel);
      journalOverlay.addEventListener("click", (ev) => {
        if (ev.target === journalOverlay) toggleJournal(false);
      });
      document.body.appendChild(journalOverlay);

      window.addEventListener("keydown", (ev) => {
        if (ev.defaultPrevented) return;
        if (ev.key === "Escape" && journalOpen) {
          ev.preventDefault();
          toggleJournal(false);
        }
      });
    }

    if (alienBubbles && typeof alienBubbles.register === "function") {
      alienBubbles.register({
        id: "quest_journal",
        icon: "📜",
        color: "#f6c656",
        order: 20,
        isVisible: () => {
          if (getList().length > 0) return true;
          const guideSvc = getService("guide_scenario");
          return Boolean(guideSvc && typeof guideSvc.hasSteps === "function" && guideSvc.hasSteps());
        },
        autoShow: () => unreadCount > 0 && !journalOpen && !activeNotif && !isDialogueOpen() && isNotificationAllowed(),
        badge: () => (unreadCount > 0 ? unreadCount : null),
        onClick: () => {
          const guideSvc = getService("guide_scenario");
          if (guideSvc && typeof guideSvc.showHud === "function") {
            guideSvc.showHud();
          }
          toggleJournal(true);
        },
      });
    }

    function refreshJournalUi() {
      const entries = getActiveQuests();
      if (!journalOpen || !journalBody) return;
      ensureNotifStyles();
      const boussoleSvc = getService("boussole_bis");
      if (journalCompassBtn) {
        journalCompassBtn.style.display = (boussoleSvc && typeof boussoleSvc.openPicker === "function") ? "" : "none";
      }
      journalBody.innerHTML = "";
      if (entries.length === 0) {
        const empty = document.createElement("div");
        empty.textContent = "Aucune quête active pour le moment.";
        empty.style.cssText = "color:#9ab0c9;font-size:15px;padding:14px 4px;";
        journalBody.appendChild(empty);
        return;
      }
      const guideSvc = getService("guide_scenario");
      const canOpenGuideJournal = Boolean(
        guideSvc
        && typeof guideSvc.openJournal === "function"
        && (typeof guideSvc.hasSteps !== "function" || guideSvc.hasSteps())
      );
      const mainIdx = entries.findIndex((e) => e && e.quest && String(e.quest.category || "").toLowerCase() === "main");
      const primaryIdx = mainIdx >= 0 ? mainIdx : 0;
      const selectedQuestId = getSelectedQuestId();

      for (let idx = 0; idx < entries.length; idx++) {
        const entry = entries[idx];
        const q = entry.quest;
        const st = entry.stageDef;
        const isQuestSelected = entry.status === "active" && q.id === selectedQuestId;
        const card = document.createElement("div");
        const isMainCard = idx === primaryIdx;
        const isPrimaryGuideCard = canOpenGuideJournal && isMainCard;
        const borderCol = entry.status === "completed"
          ? "rgba(76,224,168,0.55)"
          : (entry.status === "failed" ? "rgba(255,110,122,0.55)" : "rgba(130,175,220,0.34)");
        card.style.cssText = `background:rgba(20,30,50,0.92);border:1.5px solid ${borderCol};border-radius:14px;padding:16px 18px;`;
        if (isQuestSelected) {
          card.classList.add("aq-quest-card-selected");
        }
        if (isMainCard) {
          card.classList.add("aq-quest-card-main");
          if (entry.status === "completed" || entry.status === "failed") {
            card.classList.add(entry.status);
          }
        }
        if (isPrimaryGuideCard) {
          card.classList.add("aq-quest-card-clickable");
          card.setAttribute("role", "button");
          card.tabIndex = 0;
          card.title = "Cliquer pour ouvrir le journal du scénario";
          const openGuide = () => {
            toggleJournal(false);
            guideSvc.openJournal();
          };
          card.addEventListener("click", openGuide);
          card.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              openGuide();
            }
          });
        } else if (entry.status === "active") {
          card.classList.add("aq-quest-card-clickable");
          card.addEventListener("click", () => {
            setSelectedQuestId(q.id);
          });
        }

        const badge = entry.status === "completed" ? "✅ Terminée" : (entry.status === "failed" ? "❌ Échouée" : "⏳ En cours");
        const header = document.createElement("div");
        header.className = "aq-quest-header";
        header.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:900;font-size:17.5px;color:#fff;";
        const qText = st ? st.text : (q.description || "");
        const qCtx = `${q.title || ""} ${qText || ""}`.trim();
        const titleSpan = document.createElement("span");
        titleSpan.innerHTML = formatRichTextHtml(`${q.icon || "📜"} ${q.title}`, 20, { contextText: qText });
        header.appendChild(titleSpan);
        const badgeSpan = document.createElement("span");
        badgeSpan.className = "aq-quest-badge";
        badgeSpan.textContent = badge;
        badgeSpan.style.cssText = "font-size:13.5px;font-weight:800;opacity:0.95;white-space:nowrap;";
        header.appendChild(badgeSpan);

        const desc = document.createElement("div");
        desc.className = "aq-quest-desc";
        desc.innerHTML = formatRichTextHtml(qText, 18, { contextText: q.title || "" });
        desc.style.cssText = "font-size:15.5px;color:#dcebfa;margin-top:8px;line-height:1.5;";

        card.appendChild(header);
        card.appendChild(desc);
        if (st && Array.isArray(st.subObjectives) && st.subObjectives.length > 0) {
          const subWrap = document.createElement("div");
          subWrap.style.cssText = "margin-top:10px;display:flex;flex-direction:column;gap:7px;";
          for (const rawSub of st.subObjectives) {
            if (!rawSub || typeof rawSub !== "object") continue;
            if (!isSubObjectiveVisible(rawSub, entry)) continue;
            const flagKey = String(rawSub.flagKey || "").trim();
            const statKey = String(rawSub.statKey || "").trim();
            const target = Math.max(0, Math.floor(Number(rawSub.target || 0)));
            const statVal = statKey ? Math.max(0, Math.floor(Number(getStat(statKey) || 0))) : 0;
            const done = isSubObjectiveDone(rawSub, entry);
            const cur = target > 0 ? (done ? target : Math.min(target, statVal)) : (done ? 1 : 0);
            const pillText = target > 0 ? `${cur}/${target}` : (done ? "Fait" : "À faire");

            const row = document.createElement("div");
            row.className = "aq-quest-sub-row";
            row.style.cssText = done
              ? "display:flex;align-items:center;gap:9px;padding:8px 11px;border-radius:10px;border:1px solid rgba(88,224,152,0.45);background:rgba(20,52,42,0.52);font-size:14.5px;color:#b7f9d4;"
              : "display:flex;align-items:center;gap:9px;padding:8px 11px;border-radius:10px;border:1px solid rgba(130,175,215,0.25);background:rgba(14,24,42,0.68);font-size:14.5px;color:#d8ecf8;";

            const chk = document.createElement("span");
            chk.textContent = done ? "✅" : "⏳";
            chk.style.cssText = "flex:0 0 auto;font-size:15px;line-height:1;";

            const lbl = document.createElement("span");
            const rawSubLabel = String(rawSub.label || flagKey || "").trim();
            const rawSubIcon = rawSub.icon ? String(rawSub.icon).trim() : "";
            const subBiomeId = String(rawSub.markerBiomeId || rawSub.biomeId || "").trim();
            const subBiome = subBiomeId ? getBiomeMeta(subBiomeId) : null;
            if (subBiome && rawSubIcon && rawSubIcon.replace(/\uFE0F/g, "") === String(subBiome.icon || "").replace(/\uFE0F/g, "")) {
              lbl.innerHTML = `${renderBiomeIconHtml(subBiome, 18, "el-sprite-inline", rawSubIcon)} ${formatRichTextHtml(rawSubLabel, 17, { contextText: qCtx })}`;
            } else {
              const ic = rawSubIcon ? `${rawSubIcon} ` : "";
              lbl.innerHTML = formatRichTextHtml(`${ic}${rawSubLabel}`, 17, { contextText: qCtx });
            }
            lbl.style.cssText = done
              ? "flex:1 1 auto;min-width:0;line-height:1.35;text-decoration:line-through;text-decoration-color:rgba(130,245,180,0.55);"
              : "flex:1 1 auto;min-width:0;line-height:1.35;";

            const pill = document.createElement("span");
            pill.className = "aq-quest-sub-pill";
            pill.textContent = pillText;
            pill.style.cssText = done
              ? "flex:0 0 auto;font-size:13px;font-weight:800;padding:2px 9px;border-radius:999px;background:rgba(88,224,152,0.22);color:#82f5b4;white-space:nowrap;"
              : "flex:0 0 auto;font-size:13px;font-weight:800;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,0.1);color:#ffd98a;white-space:nowrap;";

            row.appendChild(chk);
            row.appendChild(lbl);
            row.appendChild(pill);
            subWrap.appendChild(row);
          }
          if (subWrap.childNodes.length > 0) card.appendChild(subWrap);
        }
        if (st && st.rewardElementId) {
          const rwEl = getElementsById().get(String(st.rewardElementId).trim());
          if (rwEl) {
            const rwLine = document.createElement("div");
            rwLine.className = "aq-quest-reward";
            rwLine.style.cssText = "margin-top:9px;font-size:14.5px;color:#86efac;font-weight:800;display:flex;align-items:center;gap:6px;";
            rwLine.innerHTML = `🎁 +${Math.max(1, Number(st.rewardCount || 1))} ${formatElementInlineHtml(rwEl, 20)}`;
            card.appendChild(rwLine);
          }
        }
        if (isPrimaryGuideCard) {
          const guideHint = document.createElement("div");
          guideHint.className = "aq-quest-guide";
          guideHint.textContent = "📖 Ouvrir le journal des étapes ›";
          guideHint.style.cssText = "margin-top:9px;font-size:13.5px;font-weight:800;color:#73fad1;display:flex;align-items:center;justify-content:flex-end;";
          card.appendChild(guideHint);
        }
        if (entry.status === "active") {
          const footer = document.createElement("div");
          footer.className = "aq-quest-footer";

          const trackBtn = document.createElement("button");
          trackBtn.type = "button";
          trackBtn.className = "aq-track-btn" + (isQuestSelected ? " active" : "");
          trackBtn.textContent = isQuestSelected ? "🧭 Suivie" : "🧭 Suivre";
          trackBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            setSelectedQuestId(q.id);
          });
          footer.appendChild(trackBtn);
          card.appendChild(footer);
        }
        journalBody.appendChild(card);
      }
    }

    function toggleJournal(forceState = null) {
      ensureJournalUi();
      journalOpen = (forceState === null) ? !journalOpen : Boolean(forceState);
      journalOverlay.style.display = journalOpen ? "flex" : "none";
      setGamePaused("quest_journal", journalOpen);
      if (journalOpen) {
        reconcileAutoTriggers(true, { allowRepair: true });
        unreadCount = 0;
        refreshJournalUi();
      } else if (notifQueue.length > 0 && !activeNotif) {
        showNextQuestNotification();
      }
    }

    // Abonnements Host v2
    onHostEvent("progress:flag", (p) => {
      if (p && p.key && p.value) handleTriggerEvent("flag_set", p.key);
      if (journalOpen) refreshJournalUi();
    });
    onHostEvent("progress:stat", () => {
      if (journalOpen) refreshJournalUi();
    });
    onHostEvent("extension:unlocked", (p) => {
      const k = p && (p.filename || p.extKey);
      if (k) handleTriggerEvent("extension:unlocked", k);
    });
    onHostEvent("actor:killed", (p) => {
      if (p && p.actorId) handleTriggerEvent("actor:killed", p.actorId);
    });
    onHostEvent("anchor:discovered", (p) => {
      if (p && p.anchorId) handleTriggerEvent("anchor:discovered", p.anchorId);
    });
    onHostEvent("anchor_discovered", (p) => {
      if (p && p.anchorId) handleTriggerEvent("anchor:discovered", p.anchorId);
    });
    onHostEvent("dialogue:choice", (p) => {
      if (p && p.dialogueId) handleTriggerEvent("dialogue:choice", p.dialogueId);
    });
    onHostEvent("dialogue:ended", (p) => {
      if (p && p.dialogueId) handleTriggerEvent("dialogue:ended", p.dialogueId);
      if (notifQueue.length > 0 && !activeNotif && !journalOpen && !isDialogueOpen() && !isShipFlightActive()) {
        showNextQuestNotification();
      }
    });
    onHostEvent("ship:flight_ended", () => {
      if (notifQueue.length > 0 && !activeNotif && !journalOpen && !isDialogueOpen() && !isShipFlightActive()) {
        showNextQuestNotification();
      }
    });
    onHostEvent("item:added", (p) => {
      if (p && p.id) handleTriggerEvent("item:added", p.id);
    });
    onHostEvent("element:crafted", (p) => {
      if (p && p.id) handleTriggerEvent("item:added", p.id);
    });
    onHostEvent("element:collected", (p) => {
      if (p && p.id) handleTriggerEvent("item:added", p.id);
    });

    // Note : evaluateAutoStarts() est appelé explicitement par game_engine.js après le chargement de la sauvegarde (boot / loadSlot / startNewGame),
    // pour éviter d'écrire des flags et d'écraser le slot localStorage avant la lecture de la sauvegarde.

    function reset() {
      notifQueue.length = 0;
      activeNotif = null;
      unreadCount = 0;
      if (notifOverlayEl) {
        notifOverlayEl.innerHTML = "";
        notifOverlayEl.classList.remove("open");
      }
      setGamePaused("quest_notif", false);
      journalOpen = false;
      if (journalOverlay) {
        journalOverlay.style.display = "none";
      }
      setGamePaused("quest_journal", false);
    }

    return {
      all: () => getList().slice(),
      get: (qid) => getQuest(qid),
      getStage,
      getStatus,
      start,
      setStage,
      getActiveQuests,
      getSelectedQuestId,
      setSelectedQuestId,
      getSelectedQuest,
      getSelectedQuestTargets: () => resolveQuestTargets(getSelectedQuest()),
      getQuestTargets: resolveQuestTargets,
      registerTargetResolver,
      unregisterTargetResolver,
      evaluateAutoStarts,
      reconcileAutoTriggers,
      refreshJournalUi,
      toggleJournal,
      reset,
      isJournalOpen: () => journalOpen,
      isNotifOpen: () => Boolean(activeNotif),
      dismissNotification: () => dismissActiveNotification(false),
    };
  };
})();
