// DialogueRunner : moteur de dialogues à graphe pour le runtime Web (Host v2 service "dialogue").
(function () {
  const RT = (window.AssemblageRuntime = window.AssemblageRuntime || {});
  const STYLE_ID = "assemblage-dialogue-style";

  function ensureDialogueStyles() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #assemblage-dialogue-overlay {
        position: fixed;
        inset: 0;
        z-index: 10030;
        display: none;
        align-items: flex-end;
        justify-content: center;
        padding: var(--settings-safe-top, max(66px, calc(env(safe-area-inset-top, 12px) + 54px))) max(16px, env(safe-area-inset-right, 16px)) max(22px, env(safe-area-inset-bottom, 22px)) max(16px, env(safe-area-inset-left, 16px));
        background: var(--paper-veil, rgba(8, 7, 16, 0.84));
        pointer-events: auto;
      }
      @media (max-height: 540px) and (min-width: 480px) {
        #assemblage-dialogue-overlay {
          padding: max(10px, env(safe-area-inset-top, 10px)) max(14px, env(safe-area-inset-right, 14px)) max(12px, env(safe-area-inset-bottom, 12px)) var(--settings-safe-left, max(68px, calc(env(safe-area-inset-left, 12px) + 56px)));
        }
      }
      .dlg-card {
        width: min(760px, 96vw);
        max-height: min(100%, 660px);
        background:
          radial-gradient(ellipse at 50% -12%, color-mix(in srgb, var(--dlg-accent, #7de2ff) 15%, transparent), transparent 54%),
          linear-gradient(165deg, var(--paper-bg, #16172a), var(--paper-bg-deep, #0c0d1a));
        border: 2.5px solid var(--paper-ink, #070611);
        border-top: 4px solid var(--dlg-accent, #7de2ff);
        border-right: 7px solid var(--paper-shadow, #020207);
        border-bottom: 9px solid var(--paper-shadow, #020207);
        border-radius: 0;
        clip-path: var(--cut-panel, url(#paper-cut-panel));
        box-shadow: none;
        padding: 22px 26px;
        color: #f4f8ff;
        font-family: var(--paper-font, "Fredoka", "Nunito", system-ui, -apple-system, Segoe UI, sans-serif);
        display: flex;
        flex-direction: column;
        gap: 16px;
        overflow-y: auto;
        overscroll-behavior: contain;
        animation: dlgPopIn 0.2s cubic-bezier(0.22, 1.25, 0.36, 1);
      }
      @keyframes dlgPopIn {
        0% { opacity: 0; transform: translateY(16px) scale(0.94) rotate(-1deg); }
        65% { opacity: 1; transform: translateY(-2px) scale(1.01) rotate(0.25deg); }
        100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
      }
      .dlg-main-row {
        display: flex;
        align-items: flex-start;
        gap: 18px;
      }
      .dlg-portrait-wrap {
        width: 104px;
        height: 104px;
        flex: 0 0 104px;
        border-radius: 0;
        clip-path: var(--cut-card-a, polygon(1.9% 1%, 98.8% 0%, 100% 98.1%, 0.7% 100%));
        border: 3px solid var(--paper-ink, #090713);
        border-right: 5px solid var(--paper-shadow, #06040e);
        border-bottom: 6px solid var(--paper-shadow, #06040e);
        background: radial-gradient(circle at 50% 42%, var(--dlg-accent-soft, rgba(125, 226, 255, 0.28)), #121124 76%);
        box-shadow: none;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .dlg-portrait-canvas {
        width: 100%;
        height: 100%;
        display: none;
      }
      .dlg-portrait-icon {
        font-size: 52px;
        line-height: 1;
      }
      .dlg-right-col {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .dlg-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .dlg-speaker-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 15px;
        border-radius: 0;
        clip-path: var(--cut-pill, polygon(3% 4%, 97.6% 0%, 99% 95%, 1.4% 100%));
        border: none;
        background: #141326;
        box-shadow: none;
        font-weight: 900;
        font-size: 17px;
        color: var(--dlg-accent, #7de2ff);
        letter-spacing: 0.2px;
      }
      .dlg-top-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .dlg-close-btn {
        position: relative;
        isolation: isolate;
        width: 38px;
        height: 38px;
        border-radius: 0;
        border: none;
        background: transparent;
        color: #ffffff;
        font-weight: 900;
        font-size: 16px;
        cursor: pointer;
        box-shadow: none;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.09s ease;
      }
      .dlg-close-btn::before {
        content: "";
        position: absolute;
        inset: 0;
        transform: translate(3px, 4px);
        background: var(--paper-shadow, #06040e);
        clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
        z-index: -2;
        pointer-events: none;
      }
      .dlg-close-btn::after {
        content: "";
        position: absolute;
        inset: 0;
        background: #e84c5c;
        clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
        z-index: -1;
        pointer-events: none;
      }
      .dlg-close-btn:hover { transform: translate(-1px, -1px) rotate(-1deg); }
      .dlg-close-btn:active { transform: translate(2px, 3px); }
      .dlg-text {
        font-size: 18px;
        line-height: 1.55;
        color: #f4f9ff;
        white-space: pre-wrap;
      }
      .dlg-pager-row {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
        margin-top: 2px;
      }
      .dlg-page-badge {
        font-size: 14px;
        font-weight: 800;
        color: #b6c8e4;
        background: rgba(255, 255, 255, 0.08);
        padding: 4px 12px;
        border-radius: 0;
        clip-path: var(--cut-pill, polygon(3% 4%, 97.6% 0%, 99% 95%, 1.4% 100%));
      }
      .dlg-next-btn {
        position: relative;
        isolation: isolate;
        padding: 11px 22px;
        border-radius: 0;
        border: none;
        background: transparent;
        color: #091d14;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: none;
        transition: transform 0.09s ease;
      }
      .dlg-next-btn::before {
        content: "";
        position: absolute;
        inset: 0;
        transform: translate(3px, 4px);
        background: var(--paper-shadow, #06040e);
        clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
        z-index: -2;
        pointer-events: none;
      }
      .dlg-next-btn::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0 3px, transparent 3px), #2ed88f;
        clip-path: var(--cut-btn, polygon(2.2% 2.6%, 98.6% 0%, 97.8% 97.4%, 0.6% 100%));
        z-index: -1;
        pointer-events: none;
      }
      .dlg-next-btn:hover { transform: translate(-1px, -1.5px) rotate(-0.5deg); }
      .dlg-next-btn:active { transform: translate(2.5px, 3.5px); }
      .dlg-choices {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 2px;
      }
      .dlg-choice-btn {
        position: relative;
        isolation: isolate;
        display: flex;
        align-items: center;
        gap: 11px;
        text-align: left;
        padding: 13px 16px;
        border-radius: 0;
        cursor: pointer;
        font-family: inherit;
        font-size: 16px;
        font-weight: 800;
        line-height: 1.35;
        background: transparent;
        border: none;
        box-shadow: none;
        color: #f2f9ff;
        transition: transform 0.09s ease;
      }
      .dlg-choice-btn::before {
        content: "";
        position: absolute;
        inset: 0;
        transform: translate(4px, 5px);
        background: var(--paper-shadow, #06040e);
        clip-path: var(--cut-btn-alt, polygon(0.8% 0%, 98.2% 3%, 99.2% 96.6%, 2% 100%));
        z-index: -2;
        pointer-events: none;
      }
      .dlg-choice-btn::after {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, var(--dlg-accent, #7de2ff) 0 4px, transparent 4px),
          linear-gradient(160deg, rgba(255, 255, 255, 0.09) 0%, transparent 36%),
          var(--paper-grain, radial-gradient(rgba(255, 255, 255, 0.032) 1px, transparent 1px) 0 0 / 9px 9px),
          var(--paper-bg-card, #242344);
        clip-path: var(--cut-btn-alt, url(#paper-cut-btn-alt));
        z-index: -1;
        pointer-events: none;
      }
      .dlg-choice-btn:hover { transform: translate(-1.5px, -2px) scale(1.015) rotate(-0.35deg); }
      .dlg-choice-btn:hover::after {
        background:
          linear-gradient(180deg, var(--dlg-accent, #7de2ff) 0 4px, transparent 4px),
          var(--paper-bg-hover, #2d2c55);
      }
      .dlg-choice-btn:active { transform: translate(3px, 4px); }
      .dlg-choice-num {
        width: 28px;
        height: 28px;
        border-radius: 0;
        clip-path: var(--cut-badge, polygon(4% 3%, 97% 0%, 99% 94%, 1.5% 100%));
        border: none;
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
        font-size: 14px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-choice-item {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }
      .dlg-choice-label {
        flex: 1 1 auto;
        min-width: 0;
      }
      @media (max-width: 640px) {
        .dlg-card {
          padding: 16px 16px;
          gap: 12px;
        }
        .dlg-main-row {
          gap: 12px;
        }
        .dlg-portrait-wrap {
          width: 80px;
          height: 80px;
          flex-basis: 80px;
          border-radius: 16px;
        }
        .dlg-portrait-icon { font-size: 40px; }
        .dlg-speaker-pill { font-size: 15px; padding: 4px 11px; }
        .dlg-close-btn { width: 34px; height: 34px; font-size: 15px; }
        .dlg-text { font-size: 16.5px; line-height: 1.48; }
        .dlg-choice-btn { font-size: 15px; padding: 11px 13px; }
      }
    `;
    document.head.appendChild(st);
  }

  function hexToSoftRgba(hex, alpha = 0.28) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return `rgba(125, 226, 255, ${alpha})`;
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  function paginateDialogueText(rawText, maxChars = 210) {
    const clean = String(rawText || "").trim();
    if (!clean) return [""];
    const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    const pages = [];
    for (const para of paragraphs) {
      if (para.length <= maxChars) {
        pages.push(para);
        continue;
      }
      // Découpe sur les fins de phrase pour rester sous ~maxChars
      const sentences = para.split(/(?<=[.!?…])\s+/);
      let cur = "";
      for (const s of sentences) {
        if (!cur) {
          cur = s;
        } else if (cur.length + 1 + s.length <= maxChars) {
          cur += " " + s;
        } else {
          pages.push(cur);
          cur = s;
        }
      }
      if (cur) pages.push(cur);
    }
    return pages.length ? pages : [clean];
  }

  RT.createDialogueRunner = function createDialogueRunner(deps) {
    const getDialoguesData = deps.getDialoguesData || (() => ({ version: 1, dialogues: [] }));
    const getActorsData = deps.getActorsData || (() => ({ version: 1, actors: [] }));
    const getElementsById = deps.getElementsById || (() => new Map());
    const formatElementInlineHtml = deps.formatElementInlineHtml || ((el) => (el ? `${el.icon || ""} ${el.name || el.id}` : ""));
    const formatRichTextHtml = (txt, sizePx = 20) => {
      if (typeof deps.formatRichTextHtml === "function") return deps.formatRichTextHtml(txt, sizePx);
      if (window.AssemblageElements && typeof window.AssemblageElements.formatRichTextHtml === "function") {
        return window.AssemblageElements.formatRichTextHtml(txt, sizePx);
      }
      return String(txt ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    };
    const getFlag = deps.getFlag || (() => false);
    const setFlag = deps.setFlag || (() => {});
    const getQty = deps.getQty || (() => 0);
    const addItem = deps.addItem || (() => {});
    const consumeItem = deps.consumeItem || (() => {});
    const unlockRecipe = deps.unlockRecipe || (() => false);
    const getActorKills = deps.getActorKills || (() => 0);
    const emitHostEvent = deps.emitHostEvent || (() => {});
    const showToast = deps.showToast || (() => {});
    const setGamePaused = deps.setGamePaused || (() => {});
    const isInteractionsLocked = deps.isInteractionsLocked || (() => false);
    const syncUnlockedExtensions = deps.syncUnlockedExtensions || (() => {});

    let activeState = null;
    let overlayEl = null;
    let cardEl = null;
    let portraitCanvasEl = null;
    let portraitIconEl = null;
    let speakerEl = null;
    let textEl = null;
    let choicesEl = null;
    let portraitRafId = 0;

    function stopPortraitAnim() {
      if (portraitRafId) {
        cancelAnimationFrame(portraitRafId);
        portraitRafId = 0;
      }
    }

    function getList() {
      const data = getDialoguesData();
      return Array.isArray(data?.dialogues) ? data.dialogues : [];
    }

    function getDialogue(id) {
      const target = String(id || "").trim();
      return getList().find((d) => d && d.id === target) || null;
    }

    function getForActor(actorId) {
      const aid = String(actorId || "").trim();
      return getList().filter((d) => d && d.actorId === aid);
    }

    function evalCondition(cond) {
      if (!cond || typeof cond !== "object") return true;
      const type = String(cond.type || "always").trim();
      const key = String(cond.key || "").trim();
      const count = Math.max(1, Number(cond.count || 1));
      switch (type) {
        case "always":
          return true;
        case "flag":
          return Boolean(getFlag(key, false));
        case "not_flag":
          return !Boolean(getFlag(key, false));
        case "has_item":
          return getQty(key) >= count;
        case "killed_actor":
          return getActorKills(key) >= count;
        default:
          return true;
      }
    }

    function applyEffects(effects) {
      if (!Array.isArray(effects) || effects.length === 0) return;
      let flagsChanged = false;
      for (const eff of effects) {
        if (!eff || typeof eff !== "object") continue;
        const type = String(eff.type || "").trim();
        const key = String(eff.key || "").trim();
        const count = Math.max(1, Number(eff.count || 1));
        if (!key && type !== "toast") continue;
        switch (type) {
          case "set_flag":
            setFlag(key, eff.value === "false" ? false : true);
            flagsChanged = true;
            break;
          case "clear_flag":
            setFlag(key, false);
            flagsChanged = true;
            break;
          case "add_item":
            addItem(key, count);
            break;
          case "consume_item":
            consumeItem(key, count);
            break;
          case "unlock_recipe":
            unlockRecipe(key);
            break;
          case "emit_event":
            emitHostEvent(key, { source: "dialogue", value: eff.value || "" });
            break;
          case "toast":
            if (key) showToast(key);
            break;
        }
      }
      if (flagsChanged) {
        syncUnlockedExtensions(false);
      }
    }

    function ensureOverlay() {
      ensureDialogueStyles();
      if (overlayEl) return;
      overlayEl = document.createElement("div");
      overlayEl.id = "assemblage-dialogue-overlay";

      cardEl = document.createElement("div");
      cardEl.className = "dlg-card";

      const mainRow = document.createElement("div");
      mainRow.className = "dlg-main-row";

      const portraitWrap = document.createElement("div");
      portraitWrap.className = "dlg-portrait-wrap";

      portraitCanvasEl = document.createElement("canvas");
      portraitCanvasEl.className = "dlg-portrait-canvas";
      portraitCanvasEl.width = 160;
      portraitCanvasEl.height = 160;

      portraitIconEl = document.createElement("div");
      portraitIconEl.className = "dlg-portrait-icon";

      portraitWrap.appendChild(portraitCanvasEl);
      portraitWrap.appendChild(portraitIconEl);

      const rightCol = document.createElement("div");
      rightCol.className = "dlg-right-col";

      const topRow = document.createElement("div");
      topRow.className = "dlg-top-row";

      speakerEl = document.createElement("div");
      speakerEl.className = "dlg-speaker-pill";

      const topActions = document.createElement("div");
      topActions.className = "dlg-top-actions";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dlg-close-btn";
      closeBtn.textContent = "✕";
      closeBtn.title = "Fermer";
      closeBtn.addEventListener("click", () => close());

      topActions.appendChild(closeBtn);

      topRow.appendChild(speakerEl);
      topRow.appendChild(topActions);

      textEl = document.createElement("div");
      textEl.className = "dlg-text";

      rightCol.appendChild(topRow);
      rightCol.appendChild(textEl);

      mainRow.appendChild(portraitWrap);
      mainRow.appendChild(rightCol);

      choicesEl = document.createElement("div");
      choicesEl.className = "dlg-choices";

      cardEl.appendChild(mainRow);
      cardEl.appendChild(choicesEl);
      overlayEl.appendChild(cardEl);
      document.body.appendChild(overlayEl);

      window.addEventListener("keydown", (ev) => {
        if (ev.defaultPrevented) return;
        if (!activeState) return;
        const qNotif = document.getElementById("assemblage-quest-notif-overlay");
        if (qNotif && qNotif.classList.contains("open")) return;
        const qJournal = document.getElementById("assemblage-quest-journal");
        if (qJournal && qJournal.style.display === "flex") return;
        if (ev.key === "Escape") {
          ev.preventDefault();
          close();
          return;
        }
        if (ev.key === " " || ev.key === "Enter") {
          const nextBtn = choicesEl ? choicesEl.querySelector(".dlg-next-btn") : null;
          if (nextBtn) {
            ev.preventDefault();
            nextBtn.click();
            return;
          }
        }
        const n = Number(ev.key);
        if (n >= 1 && n <= 9) {
          const btns = choicesEl ? choicesEl.querySelectorAll("button[data-choice-idx]") : [];
          const target = btns[n - 1];
          if (target) {
            ev.preventDefault();
            target.click();
          }
        }
      });
    }

    function resolveActorMeta(dlg) {
      if (!dlg || !dlg.actorId) return null;
      const actors = getActorsData()?.actors || [];
      return actors.find((a) => a && a.id === dlg.actorId) || null;
    }

    function resolveSpeakerInfo(dlg, node, opts) {
      const act = resolveActorMeta(dlg);
      const icon = String(
        (opts && opts.speakerIcon)
        || dlg.speakerIcon
        || (act && act.icon)
        || "💬"
      ).trim() || "💬";
      let name = "";
      if (node && node.speaker) name = node.speaker;
      else if (dlg.speakerName) name = dlg.speakerName;
      else if (opts && opts.speakerName) name = opts.speakerName;
      else if (act && act.name) name = act.name;
      else name = dlg.title || dlg.id;
      return {
        label: `${icon} ${name}`,
        icon,
        visualId: String((opts && opts.visualId) || dlg.visualId || (act && act.visualId) || "").trim(),
        animationId: String((opts && opts.animationId) || dlg.animationId || (act && act.animationId) || "").trim(),
        tint: String((opts && opts.tint) || (act && act.tint) || "#7de2ff").trim() || "#7de2ff",
      };
    }

    function renderPortrait(speakerInfo) {
      stopPortraitAnim();
      if (!cardEl || !portraitCanvasEl || !portraitIconEl) return;
      const tint = speakerInfo.tint || "#7de2ff";
      cardEl.style.setProperty("--dlg-accent", tint);
      cardEl.style.setProperty("--dlg-accent-soft", hexToSoftRgba(tint, 0.3));

      const vis = window.AssemblageVisuals;
      const animId = speakerInfo.animationId;
      const visId = speakerInfo.visualId;
      const canUseVisual = Boolean(vis && (animId || visId));

      if (!canUseVisual) {
        portraitCanvasEl.style.display = "none";
        portraitIconEl.style.display = "block";
        portraitIconEl.innerHTML = formatRichTextHtml(speakerInfo.icon || "💬", 56);
        return;
      }

      const ctx = portraitCanvasEl.getContext("2d");
      if (!ctx) {
        portraitCanvasEl.style.display = "none";
        portraitIconEl.style.display = "block";
        portraitIconEl.innerHTML = formatRichTextHtml(speakerInfo.icon || "💬", 56);
        return;
      }

      const startMs = performance.now();
      const drawFrame = () => {
        if (!activeState) return;
        const w = portraitCanvasEl.width;
        const h = portraitCanvasEl.height;
        ctx.clearRect(0, 0, w, h);
        const t = (performance.now() - startMs) / 1000;
        let drawn = false;
        if (animId && typeof vis.drawAnimation === "function") {
          drawn = Boolean(vis.drawAnimation(ctx, animId, w * 0.5, h * 0.54, t, { scale: 1.55, tint, alpha: 1 }));
        }
        if (!drawn && visId && typeof vis.drawVisual === "function") {
          drawn = Boolean(vis.drawVisual(ctx, visId, w * 0.5, h * 0.54, { scale: 1.55, tint, alpha: 1 }));
        }
        if (drawn) {
          portraitCanvasEl.style.display = "block";
          portraitIconEl.style.display = "none";
          if (animId) {
            portraitRafId = requestAnimationFrame(drawFrame);
          }
        } else {
          portraitCanvasEl.style.display = "none";
          portraitIconEl.style.display = "block";
          portraitIconEl.innerHTML = formatRichTextHtml(speakerInfo.icon || "💬", 56);
        }
      };
      drawFrame();
    }

    function findChoiceElement(ch) {
      const map = getElementsById();
      if (!map || typeof map.get !== "function" || !ch) return null;
      if (ch.condition && ch.condition.type === "has_item" && ch.condition.key) {
        const el = map.get(String(ch.condition.key).trim());
        if (el) return el;
      }
      if (Array.isArray(ch.effects)) {
        for (const eff of ch.effects) {
          if (!eff || !eff.key) continue;
          if (eff.type === "consume_item" || eff.type === "add_item") {
            const el = map.get(String(eff.key).trim());
            if (el) return el;
          }
        }
      }
      return null;
    }

    function isEmptyHubTarget(targetId, fromNodeId, seen = new Set()) {
      const tid = String(targetId || "").trim();
      if (!tid || !tid.startsWith("hub_") || !activeState) return false;
      if (seen.has(tid)) return true;
      const targetNode = activeState.nodesById.get(tid);
      if (!targetNode) return false;
      if (Array.isArray(targetNode.onEnterEffects) && targetNode.onEnterEffects.length > 0) return false;
      seen.add(tid);
      const startId = activeState.dialogue?.startNodeId || "start";
      const choices = Array.isArray(targetNode.choices) ? targetNode.choices : [];
      for (const c of choices) {
        if (!c || !evalCondition(c.condition)) continue;
        if (Array.isArray(c.effects) && c.effects.length > 0) return false;
        const nxt = String(c.nextNodeId || "").trim();
        if (!nxt) continue;
        if (nxt === fromNodeId || nxt === startId || activeState.history.includes(nxt)) continue;
        if (nxt.startsWith("hub_")) {
          if (!isEmptyHubTarget(nxt, tid, seen)) return false;
          continue;
        }
        return false;
      }
      return true;
    }

    function shouldShowChoice(ch, currentNodeId) {
      if (!ch || !evalCondition(ch.condition)) return false;
      if (Array.isArray(ch.effects) && ch.effects.length > 0) return true;
      const nxt = String(ch.nextNodeId || "").trim();
      if (!nxt || !nxt.startsWith("hub_")) return true;
      if (activeState && activeState.history && activeState.history.includes(nxt)) return true;
      return !isEmptyHubTarget(nxt, currentNodeId);
    }

    function renderNodePage() {
      if (!activeState || !activeState.currentNode) return;
      const dlg = activeState.dialogue;
      const node = activeState.currentNode;
      const pages = activeState.pages || [""];
      const pageIdx = Math.max(0, Math.min(pages.length - 1, activeState.pageIdx || 0));

      textEl.innerHTML = formatRichTextHtml(pages[pageIdx], 22);
      choicesEl.innerHTML = "";

      if (pageIdx < pages.length - 1) {
        const row = document.createElement("div");
        row.className = "dlg-pager-row";

        const badge = document.createElement("span");
        badge.className = "dlg-page-badge";
        badge.textContent = `${pageIdx + 1} / ${pages.length}`;

        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "dlg-next-btn";
        nextBtn.textContent = "Suite ▶";
        nextBtn.addEventListener("click", () => {
          if (!activeState) return;
          activeState.pageIdx = pageIdx + 1;
          renderNodePage();
        });

        row.appendChild(badge);
        row.appendChild(nextBtn);
        choicesEl.appendChild(row);
        return;
      }

      const allChoices = Array.isArray(node.choices) ? node.choices : [];
      const visibleChoices = allChoices.filter((c) => shouldShowChoice(c, node.id));
      if (visibleChoices.length === 0) {
        visibleChoices.push({ label: "Fermer", nextNodeId: "", effects: [] });
      }

      visibleChoices.forEach((ch, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dlg-choice-btn";
        btn.dataset.choiceIdx = String(idx);

        const numEl = document.createElement("span");
        numEl.className = "dlg-choice-num";
        numEl.textContent = String(idx + 1);
        btn.appendChild(numEl);

        const choiceEl = findChoiceElement(ch);
        if (choiceEl) {
          const itemSpan = document.createElement("span");
          itemSpan.className = "dlg-choice-item";
          itemSpan.innerHTML = formatElementInlineHtml(choiceEl, 22);
          // Ne garder que l'icône/sprite dans la vignette, le libellé suit juste après
          const imgOrIcon = itemSpan.querySelector(".el-sprite") || itemSpan.firstChild;
          if (choiceEl.spriteSheet || choiceEl.sprite || (itemSpan.querySelector && itemSpan.querySelector(".el-sprite"))) {
            const spr = itemSpan.querySelector(".el-sprite");
            if (spr) {
              itemSpan.innerHTML = "";
              itemSpan.appendChild(spr);
            }
          } else if (choiceEl.icon) {
            itemSpan.textContent = choiceEl.icon;
          }
          btn.appendChild(itemSpan);
        }

        const lblEl = document.createElement("span");
        lblEl.className = "dlg-choice-label";
        let rawLabel = String(ch.label || "Continuer");
        if (choiceEl && choiceEl.icon) {
          const icNorm = String(choiceEl.icon).replace(/\uFE0F/g, "").trim();
          const trimmed = rawLabel.trimStart();
          const stripped = trimmed.replace(/\uFE0F/g, "");
          if (icNorm && stripped.startsWith(icNorm)) {
            const leadingRe = new RegExp(`^\\s*${icNorm.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\uFE0F?\\s*`);
            rawLabel = rawLabel.replace(leadingRe, "");
          }
        }
        lblEl.innerHTML = formatRichTextHtml(rawLabel, 19);
        btn.appendChild(lblEl);

        btn.addEventListener("click", () => {
          applyEffects(ch.effects || []);
          emitHostEvent("dialogue:choice", {
            dialogueId: dlg.id,
            nodeId: node.id,
            label: ch.label || "",
            nextNodeId: ch.nextNodeId || "",
          });
          const nextId = String(ch.nextNodeId || "").trim();
          if (!nextId) {
            close();
          } else {
            renderNode(nextId);
          }
        });
        choicesEl.appendChild(btn);
      });
    }

    function renderNode(nodeId, navOpts = null) {
      if (!activeState) return;
      const dlg = activeState.dialogue;
      const node = activeState.nodesById.get(nodeId);
      if (!node) {
        close();
        return;
      }

      const isInitial = Boolean(navOpts && navOpts.isInitial);
      if (!isInitial) {
        const prevId = activeState.currentNode ? activeState.currentNode.id : "";
        const histIdx = activeState.history.lastIndexOf(node.id);
        if (histIdx >= 0) {
          // Retour vers un nœud déjà dans l'historique : on dépile proprement au lieu de boucler.
          activeState.history = activeState.history.slice(0, histIdx);
        } else if (prevId && prevId !== node.id) {
          activeState.history.push(prevId);
        }
      }

      const alreadyVisited = activeState.visitedNodes.has(node.id);
      activeState.visitedNodes.add(node.id);

      activeState.currentNodeId = node.id;
      activeState.currentNode = node;
      activeState.pages = paginateDialogueText(node.text || "", 210);
      // Si le nœud a déjà été lu dans cette conversation, on affiche directement la dernière page avec les choix.
      activeState.pageIdx = alreadyVisited ? Math.max(0, activeState.pages.length - 1) : 0;

      if (!alreadyVisited) {
        applyEffects(node.onEnterEffects || []);
      }
      emitHostEvent("dialogue:node", { dialogueId: dlg.id, nodeId: node.id, revisited: alreadyVisited });

      ensureOverlay();
      const speakerInfo = resolveSpeakerInfo(dlg, node, activeState.opts);
      speakerEl.textContent = speakerInfo.label;
      renderPortrait(speakerInfo);
      renderNodePage();

      overlayEl.style.display = "flex";
    }

    function start(dialogueId, opts = null) {
      if (isInteractionsLocked()) return false;
      const dlg = getDialogue(dialogueId);
      if (!dlg) {
        console.warn(`[DialogueRunner] Dialogue introuvable: ${dialogueId}`);
        return false;
      }
      const nodesById = new Map();
      for (const n of (Array.isArray(dlg.nodes) ? dlg.nodes : [])) {
        if (n && n.id) nodesById.set(n.id, n);
      }
      const startId = (opts && opts.nodeId && nodesById.has(opts.nodeId))
        ? opts.nodeId
        : (dlg.startNodeId || (dlg.nodes && dlg.nodes[0]?.id) || "start");
      if (!nodesById.has(startId)) return false;

      activeState = {
        dialogue: dlg,
        nodesById,
        currentNodeId: startId,
        currentNode: null,
        pages: [""],
        pageIdx: 0,
        history: [],
        visitedNodes: new Set(),
        opts: opts || {},
      };
      setGamePaused("dialogue", true);
      const startPayload = { dialogueId: dlg.id, actorId: dlg.actorId || "", startNodeId: startId };
      emitHostEvent("dialogue:started", startPayload);
      const resolvedStartId = (startPayload.startNodeId && nodesById.has(startPayload.startNodeId))
        ? startPayload.startNodeId
        : startId;
      activeState.currentNodeId = resolvedStartId;
      renderNode(resolvedStartId, { isInitial: true });
      return true;
    }

    function close(opts = null) {
      if (!activeState) {
        if (overlayEl) overlayEl.style.display = "none";
        setGamePaused("dialogue", false);
        return;
      }
      const closedId = activeState.dialogue.id;
      stopPortraitAnim();
      activeState = null;
      if (overlayEl) overlayEl.style.display = "none";
      setGamePaused("dialogue", false);
      if (!(opts && opts.silent)) {
        emitHostEvent("dialogue:ended", { dialogueId: closedId });
      }
    }

    function reset() {
      close({ silent: true });
    }

    function refreshActive() {
      if (!activeState || !activeState.dialogue || !activeState.dialogue.id) return false;
      const updated = getDialogue(activeState.dialogue.id);
      if (!updated) return false;
      const nodesById = new Map();
      for (const n of (Array.isArray(updated.nodes) ? updated.nodes : [])) {
        if (n && n.id) nodesById.set(n.id, n);
      }
      activeState.dialogue = updated;
      activeState.nodesById = nodesById;
      const targetId = nodesById.has(activeState.currentNodeId)
        ? activeState.currentNodeId
        : (updated.startNodeId || (updated.nodes && updated.nodes[0]?.id) || "");
      if (!targetId || !nodesById.has(targetId)) return false;
      const node = nodesById.get(targetId);
      activeState.currentNodeId = node.id;
      activeState.currentNode = node;
      activeState.pages = paginateDialogueText(node.text || "", 210);
      activeState.pageIdx = Math.min(activeState.pageIdx || 0, Math.max(0, activeState.pages.length - 1));
      if (overlayEl) {
        const speakerInfo = resolveSpeakerInfo(updated, node, activeState.opts);
        if (speakerEl) speakerEl.textContent = speakerInfo.label;
        updateBackButton();
        renderPortrait(speakerInfo);
        renderNodePage();
      }
      return true;
    }

    return {
      all: () => getList().slice(),
      get: (id) => getDialogue(id),
      getForActor: (actorId) => getForActor(actorId),
      start,
      close,
      reset,
      refreshActive,
      isOpen: () => Boolean(activeState),
    };
  };
})();
