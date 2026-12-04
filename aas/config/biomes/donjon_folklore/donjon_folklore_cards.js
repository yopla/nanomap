// Système intégré « 3 Choix — L'Extérieur » dans La mine (config/biomes/donjon_folklore/donjon_folklore_cards.js)
// Pop régulier pendant le creusement, 4 variables générales du royaume, toujours 3 choix sans indices excessifs,
// 5 boutons conseillers en bas ouvrant directement la fiche du conseiller cliqué.
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});
  const CUSTOM_STORAGE_KEY = "assemblage_3choix_custom_data_v4";
  const STYLE_ID = "df-cards-style";

  const FALLBACK_RESOURCES = [
    {
      id: "peuple", name: "Habitants", icon: "👥", color: "#4ade80", start: 50,
      lowDeathTitle: "Grève Générale des Casques",
      lowDeathText: "Les mineurs déposent leurs pioches devant la porte du Conseil et partent fonder une colocation sur le dos d'un Kaiju moins stressant.",
      highDeathTitle: "Euphorie Souterraine Hors de Contrôle",
      highDeathText: "Toute la mine danse la chenille sur les tapis roulants à minerai : plus personne ne surveille le sas et un pigeon géant a pris les commandes.",
    },
    {
      id: "tresor", name: "Réserves", icon: "📦", color: "#fbbf24", start: 50,
      lowDeathTitle: "Faillite Totale des Stocks",
      lowDeathText: "Plus un boulon, plus une pile, plus un ravioli en boîte. Les rats de la surface viennent racheter la mine pour trois trombones.",
      highDeathTitle: "Avalanche Logistique Critique",
      highDeathText: "L'entrepôt explose sous 40 000 caisses de loot apocalyptique : la mine est officiellement ensevelie sous sa propre prospérité.",
    },
    {
      id: "armee", name: "Sécurité", icon: "🛡️", color: "#f87171", start: 50,
      lowDeathTitle: "Portes Ouvertes sur l'Apocalypse",
      lowDeathText: "Faute de verrous, un OVNI, deux zombies et un T-Rex entrent en même temps dans le hall. Ils s'installent au réfectoire et changent le code Wi-Fi.",
      highDeathTitle: "Bunker Ultra-Paranoïaque",
      highDeathText: "Le Capitaine Krag a soudé le sas, blindé la cantine et exigé un scan rétinien pour aller aux toilettes. Personne ne peut plus sortir de son couloir.",
    },
    {
      id: "savoir", name: "Science & Magie", icon: "⚗️", color: "#a78bfa", start: 50,
      lowDeathTitle: "Âge de Pierre Express",
      lowDeathText: "Les cristaux s'éteignent, les ordinateurs retournent à l'état de grille-pain et Vex essaie d'allumer le réacteur en frottant deux silex.",
      highDeathTitle: "Singularity-Boum Arcanique",
      highDeathText: "Trop d'expériences simultanées plient l'espace-temps : la mine se retrouve téléportée au mardi dernier, à l'envers et en noir et blanc.",
    },
  ];

  const FALLBACK_ADVISORS = [
    { id: "chanceliere", name: "Intendante Lyra", role: "Gardienne des Réserves", icon: "📦", color: "#fbbf24", focusResource: "tresor", bias: "pragmatic", catchphrase: "Fin du monde ou pas, si le bilan des stocks ne tombe pas juste, je coupe le chauffage." },
    { id: "general", name: "Capitaine Krag", role: "Chef du Grand Sas", icon: "🛡️", color: "#f87171", focusResource: "armee", bias: "hawk", catchphrase: "Mon protocole face à un monstre géant est simple : verrouiller le sas, sortir le canon à mousse et ne jamais cligner des yeux." },
    { id: "archimage", name: "Techno-Mage Vex", role: "Inventeur Science & Magie", icon: "⚗️", color: "#a78bfa", focusResource: "savoir", bias: "mystic", catchphrase: "Techniquement, cette catastrophe viole quatre lois de la physique. Laisse-moi brancher un câble dessus !" },
    { id: "tribun", name: "Médiateur Milo", role: "Voix des Habitants", icon: "🗣️", color: "#4ade80", focusResource: "peuple", bias: "populist", catchphrase: "Si on doit survivre à dix apocalypses en même temps, autant garder un bon moral et des horaires décents." },
    { id: "bouffon", name: "Éclaireur Pip", role: "Chasseur d'Imprévus", icon: "🎭", color: "#38bdf8", focusResource: "balanced", bias: "chaotic", catchphrase: "Dehors c'est le chaos absolu, mais avoue : c'est jamais ennuyeux !" },
  ];

  const FALLBACK_QUESTIONS = [
    {
      id: "c01_kaiju_sieste",
      title: "Sieste de Kaiju sur le Sas",
      category: "Crise",
      speaker: "Capitaine Krag",
      speakerIcon: "🛡️",
      portraitColor: "#f87171",
      text: "Un reptile géant de 60 mètres s'est allongé pile sur la trappe du sas pour faire sa sieste. Ses ronflements font vibrer nos casiers et bloquent toute sortie.",
      initialUnlocked: true,
      repeatable: true,
      choices: [
        { id: "a", label: "Actionner la sirène d'alerte à fond pour le réveiller", effects: { peuple: -4, tresor: 0, armee: 10, savoir: -4 }, resultText: "BWAAAAP ! Le Kaiju sursaute, cogne sa tête contre un nuage et part bouder derrière la colline. Il a l'air rancunier.", mood: "danger" },
        { id: "b", label: "Diffuser une berceuse dans les haut-parleurs et creuser un tunnel bis", effects: { peuple: 6, tresor: -10, armee: 4, savoir: 2 }, resultText: "Le monstre sourit dans son sommeil et s'enroule autour de notre colline comme un chat radioactif géant.", mood: "positive" },
        { id: "c", label: "Brancher des câbles sur ses écailles pour capter son énergie", effects: { peuple: -4, tresor: 8, armee: -8, savoir: 14 }, resultText: "Génial ! Chaque ronflement recharge 40 % de nos batteries, même si les ampoules clignotent au rythme de sa respiration.", mood: "mystic" },
      ],
    },
    {
      id: "c02_ovni_creneau",
      title: "OVNI Garé en Double File",
      category: "Surface",
      speaker: "Éclaireur Pip",
      speakerIcon: "🎭",
      portraitColor: "#38bdf8",
      text: "Une soucoupe volante chrome s'est posée juste sur notre bouche d'aération principale. Le pilote alien a laissé un post-it télépathique : « J'en ai pour 5 minutes ».",
      initialUnlocked: true,
      repeatable: true,
      choices: [
        { id: "a", label: "Poser un sabot métallique géant sur son train d'atterrissage", effects: { peuple: 4, tresor: -4, armee: 12, savoir: -2 }, resultText: "CLAC ! L'alien revient avec un café cosmique, découvre le sabot et compose furieusement un numéro sur son antenne.", mood: "danger" },
        { id: "b", label: "Siphonner discrètement un peu de carburant plasma de son réservoir", effects: { peuple: -2, tresor: 10, armee: -8, savoir: 12 }, resultText: "Cinq bidons de plasma pur ! La soucoupe redémarre en toussant de la fumée violette et cale deux kilomètres plus loin.", mood: "mystic" },
        { id: "c", label: "Lui facturer 200 boulons de parking via l'interphone du sas", effects: { peuple: 6, tresor: 12, armee: -4, savoir: 0 }, resultText: "L'extraterrestre paie sans discuter en lingots d'osmium et nous laisse même 4 étoiles sur son GPS stellaire.", mood: "positive" },
      ],
    },
    {
      id: "c03_zombies_veganes",
      title: "Siège des Zombies Véganes",
      category: "Choix du Cœur",
      speaker: "Médiateur Milo",
      speakerIcon: "🗣️",
      portraitColor: "#4ade80",
      text: "Une horde de 300 zombies encercle la mine en gémissant « GRAAAINS... CHOU KAAALE... ». Ils ont arrêté les cerveaux pour le cholestérol et réclament notre serre hydroponique.",
      initialUnlocked: true,
      repeatable: true,
      choices: [
        { id: "a", label: "Ouvrir un guichet à salades à emporter devant le sas", effects: { peuple: 8, tresor: -10, armee: -4, savoir: 6 }, resultText: "Les zombies font la queue calmement avec des plateaux. L'un d'eux félicite même le chef pour la vinaigrette.", mood: "positive" },
        { id: "b", label: "Activer les arroseurs à déodorant mentholé pour les disperser", effects: { peuple: -4, tresor: -4, armee: 14, savoir: 0 }, resultText: "PSCHITT ! Horrifiés de sentir la menthe fraîche, les morts-vivants battent en retraite en se bouchant le nez.", mood: "neutral" },
        { id: "c", label: "Leur échanger des radis contre des pièces détachées de la surface", effects: { peuple: 4, tresor: 12, armee: -6, savoir: 2 }, resultText: "Ils nous ramènent des caisses d'outils oubliés contre trois cageots de laitues. Commerce étrange, mais rentable !", mood: "positive" },
      ],
    },
  ];

  let deckData = {
    resources: FALLBACK_RESOURCES.slice(),
    advisors: FALLBACK_ADVISORS.slice(),
    questions: FALLBACK_QUESTIONS.slice(),
  };
  let loadPromise = null;
  let cardOverlayEl = null;
  let advisorOverlayEl = null;
  let consequenceOverlayEl = null;
  let pendingConsequenceClose = null;
  let resolving = false;
  let highlightedChoiceIdx = -1;
  let currentCallbacks = null;
  let currentState = null;
  let resultTimer = null;

  function getChoiceSingleHint(choice, resources) {
    const eff = (choice && choice.effects) || {};
    const resList = Array.isArray(resources) && resources.length ? resources : FALLBACK_RESOURCES;
    let bestRes = null;
    let bestDelta = 0;
    for (const r of resList) {
      const d = Number(eff[r.id] || 0);
      if (Math.abs(d) > Math.abs(bestDelta)) {
        bestDelta = d;
        bestRes = r;
      }
    }
    if (bestRes && bestDelta !== 0) {
      const arrow = bestDelta > 0 ? (bestDelta >= 12 ? "++" : "+") : (bestDelta <= -12 ? "--" : "-");
      return {
        text: `${bestRes.icon} ${bestRes.name} ${arrow}`,
        cls: bestDelta > 0 ? "up" : "down",
      };
    }
    if (choice && choice.shortHint) {
      const firstPart = String(choice.shortHint).split("•")[0].trim();
      if (firstPart) return { text: firstPart, cls: "neutral" };
    }
    return { text: "⚖️ Équilibre", cls: "neutral" };
  }

  function escapeHtml(str) {
    return String(str || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function ensureThreeChoices(rawChoices) {
    const list = Array.isArray(rawChoices) ? rawChoices.slice(0, 3) : [];
    const fallbackTemplates = [
      { id: "a", label: "Temporiser avec prudence", effects: { peuple: 2, tresor: 2, armee: -1, savoir: 0 }, resultText: "Vous optez pour la modération.", mood: "neutral" },
      { id: "b", label: "Consulter les registres", effects: { peuple: 0, tresor: -3, armee: 0, savoir: 5 }, resultText: "Une mesure discrète préserve l'équilibre.", mood: "mystic" },
      { id: "c", label: "Maintenir le cap actuel", effects: { peuple: 1, tresor: 1, armee: 1, savoir: -2 }, resultText: "La situation reste stable pour l'instant.", mood: "neutral" },
    ];
    let idx = 0;
    while (list.length < 3) {
      const tpl = fallbackTemplates[idx % fallbackTemplates.length];
      list.push(Object.assign({}, tpl, { id: ["a", "b", "c"][list.length] }));
      idx++;
    }
    return list;
  }

  function normalizeData(raw) {
    const resources = Array.isArray(raw && raw.resources) && raw.resources.length === 4 ? raw.resources : FALLBACK_RESOURCES;
    const advisors = Array.isArray(raw && raw.advisors) && raw.advisors.length >= 5 ? raw.advisors.slice(0, 5) : FALLBACK_ADVISORS;
    const qs = Array.isArray(raw && raw.questions) && raw.questions.length > 0 ? raw.questions : FALLBACK_QUESTIONS;
    const normalizedQuestions = qs.map((q) => Object.assign({}, q, { choices: ensureThreeChoices(q && q.choices) }));
    return { resources, advisors, questions: normalizedQuestions };
  }

  async function loadQuestionsData(assetBase = "") {
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      try {
        if (typeof localStorage !== "undefined") {
          const customRaw = localStorage.getItem(CUSTOM_STORAGE_KEY);
          if (customRaw) {
            const parsed = JSON.parse(customRaw);
            if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
              deckData = normalizeData(parsed);
              return deckData;
            }
          }
        }
      } catch (_e) {}
      try {
        const base = String(assetBase || "");
        const isHttp = typeof window !== "undefined" && (window.location.protocol === "http:" || window.location.protocol === "https:");
        const url = `${base}extensions/minigd/3choix/data/questions.json` + (isHttp ? `?_ts=${Date.now()}` : "");
        const resp = await fetch(url, { cache: "no-store" });
        if (resp.ok) {
          const parsed = await resp.json();
          deckData = normalizeData(parsed);
          return deckData;
        }
      } catch (_e) {}
      deckData = normalizeData(null);
      return deckData;
    })();
    return loadPromise;
  }

  function injectStyles() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #df-card-overlay, #df-advisor-overlay, #df-consequence-overlay {
        position: fixed;
        inset: 0;
        z-index: 960;
        display: none;
        align-items: center;
        justify-content: center;
        padding: max(12px, env(safe-area-inset-top, 12px)) max(14px, env(safe-area-inset-right, 14px)) max(14px, env(safe-area-inset-bottom, 14px)) max(14px, env(safe-area-inset-left, 14px));
        background: rgba(8, 11, 20, 0.80);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        font-family: "Fredoka", "Nunito", system-ui, -apple-system, sans-serif;
        color: #f8fafc;
      }
      #df-card-overlay.open, #df-advisor-overlay.open, #df-consequence-overlay.open { display: flex; }
      #df-advisor-overlay { z-index: 970; background: rgba(6, 8, 16, 0.72); }
      #df-consequence-overlay { z-index: 975; background: rgba(6, 8, 16, 0.78); }

      .df-ext-shell {
        width: min(820px, 100%);
        max-height: 94dvh;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 11px;
        padding: 14px 16px 16px;
        border-radius: 22px;
        background: linear-gradient(165deg, #1a2033 0%, #101522 100%);
        border: 3px solid #090d16;
        box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.7), 6px 8px 0 #090d16, 0 24px 56px rgba(0, 0, 0, 0.75);
      }

      .df-ext-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .df-ext-badge {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 5px 13px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.16);
        border: 2px solid #f59e0b;
        color: #fef3c7;
        font-size: 13.5px;
        font-weight: 900;
      }
      .df-ext-sub {
        font-size: 12.5px;
        color: #94a3b8;
        font-weight: 700;
      }
      .df-ext-head-right {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .df-ext-close {
        appearance: none;
        font-family: inherit;
        border: 2px solid #090d16;
        border-radius: 10px;
        background: rgba(30, 41, 59, 0.95);
        color: #e2e8f0;
        padding: 5px 11px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #090d16;
        transition: transform 0.1s ease, border-color 0.14s ease, background 0.14s ease;
      }
      .df-ext-close:hover {
        border-color: #f59e0b;
        background: rgba(51, 65, 85, 0.98);
        color: #fff;
      }
      .df-ext-close:active { transform: translateY(1px); }

      /* 4 variables générales du royaume */
      .df-kg-bar {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 9px;
      }
      .df-kg-card {
        background: rgba(15, 23, 42, 0.9);
        border: 2.5px solid #090d16;
        border-radius: 13px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        transition: border-color 0.2s ease, transform 0.2s ease;
      }
      .df-kg-card.danger {
        border-color: #f87171;
        box-shadow: 0 0 12px rgba(248, 113, 113, 0.35);
      }
      .df-kg-top {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 13.5px;
        font-weight: 900;
      }
      .df-kg-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .df-kg-dot {
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: #cbd5e1;
        opacity: 0;
        transform: scale(0.5);
        transition: opacity 0.14s ease, transform 0.14s ease;
      }
      .df-kg-dot.active { opacity: 1; transform: scale(1); }
      .df-kg-track {
        height: 9px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        overflow: hidden;
      }
      .df-kg-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.35s ease;
      }
      .df-kg-val {
        font-size: 11.5px;
        font-weight: 800;
        color: #cbd5e1;
        display: flex;
        justify-content: space-between;
      }

      /* Carte centrale */
      .df-ext-card {
        background: linear-gradient(160deg, rgba(30, 38, 66, 0.96), rgba(16, 20, 36, 0.98));
        border: 3px solid #090d16;
        border-radius: 18px;
        padding: 16px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .df-ext-illus {
        width: 100%;
        height: 136px;
        border-radius: 14px;
        border: 2.5px solid #090d16;
        overflow: hidden;
      }
      .df-ext-illus svg { width: 100%; height: 100%; display: block; }
      .df-ext-speaker-row { display: flex; align-items: center; gap: 14px; }
      .df-ext-avatar {
        width: 58px;
        height: 58px;
        border-radius: 15px;
        border: 2.5px solid #f59e0b;
        background: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 31px;
        flex-shrink: 0;
      }
      .df-ext-speaker { font-size: 16px; font-weight: 800; color: #fcd34d; }
      .df-ext-title { font-size: 25px; font-weight: 900; color: #fff; line-height: 1.15; }
      .df-ext-text { font-size: 20.5px; line-height: 1.48; color: #f1f5f9; }

      /* Cadre de conséquence par-dessus */
      .df-conseq-modal {
        width: min(560px, 94vw);
        max-height: 88dvh;
        overflow-y: auto;
        background: linear-gradient(165deg, #1d2540 0%, #101528 100%);
        border: 3.5px solid #090d16;
        border-radius: 22px;
        padding: 22px 24px;
        box-shadow: 0 0 0 2.5px #f59e0b, 6px 8px 0 #090d16, 0 24px 60px rgba(0, 0, 0, 0.8);
        display: flex;
        flex-direction: column;
        gap: 16px;
        text-align: center;
      }
      .df-conseq-modal.crisis {
        box-shadow: 0 0 0 2.5px #f87171, 6px 8px 0 #090d16, 0 24px 60px rgba(0, 0, 0, 0.8);
      }
      .df-conseq-kicker {
        font-size: 14px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #fcd34d;
      }
      .df-conseq-modal.crisis .df-conseq-kicker { color: #fca5a5; }
      .df-conseq-choice {
        font-size: 16px;
        font-weight: 800;
        color: #cbd5e1;
      }
      .df-conseq-text {
        font-size: 21px;
        font-weight: 800;
        line-height: 1.48;
        color: #fef3c7;
        background: rgba(10, 14, 28, 0.72);
        border: 2px solid rgba(245, 158, 11, 0.45);
        border-radius: 16px;
        padding: 16px 18px;
      }
      .df-conseq-modal.crisis .df-conseq-text {
        border-color: rgba(248, 113, 113, 0.65);
        color: #ffe4e6;
      }
      .df-conseq-deltas {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
      }
      .df-conseq-delta {
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 15.5px;
        font-weight: 900;
        border: 2px solid #090d16;
      }
      .df-conseq-delta.up { background: rgba(74, 222, 128, 0.22); color: #86efac; }
      .df-conseq-delta.down { background: rgba(248, 113, 113, 0.22); color: #fca5a5; }
      .df-conseq-btn {
        appearance: none;
        font-family: inherit;
        width: 100%;
        padding: 14px 20px;
        border-radius: 15px;
        border: 3px solid #090d16;
        background: linear-gradient(135deg, #ffd23f, #f59e0b);
        color: #111827;
        font-size: 19px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: 0 4px 0 #090d16;
        transition: transform 0.1s ease;
      }
      .df-conseq-btn:hover { transform: translateY(-2px); }
      .df-conseq-btn:active { transform: translateY(2px); }

      /* Toujours 3 choix */
      .df-ext-choices {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 11px;
      }
      .df-ext-choice {
        border: 3px solid #090d16;
        border-radius: 16px;
        background: linear-gradient(180deg, #273252, #182036);
        color: #fff;
        padding: 16px 16px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 9px;
        text-align: left;
        box-shadow: 0 4px 0 #090d16;
        transition: transform 0.12s ease, border-color 0.15s ease;
        font-family: inherit;
      }
      .df-ext-choice-top {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
      }
      .df-ext-choice:hover { transform: translateY(-2px); border-color: #38bdf8; }
      .df-ext-choice:active { transform: translateY(2px); }
      .df-ext-choice.advisor-pick {
        border-color: #fbbf24;
        box-shadow: 0 4px 0 #090d16, 0 0 18px rgba(251, 191, 36, 0.5);
      }
      .df-ext-key {
        width: 30px;
        height: 30px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.14);
        border: 1.5px solid #090d16;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 15px;
        font-weight: 900;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .df-ext-clbl { font-size: 19px; font-weight: 800; line-height: 1.28; }
      .df-ext-chint {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        margin-left: 40px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 14.5px;
        font-weight: 800;
        line-height: 1.2;
        border: 1.5px solid rgba(255, 255, 255, 0.18);
        background: rgba(15, 23, 42, 0.72);
        color: #e2e8f0;
      }
      .df-ext-chint.up {
        border-color: rgba(74, 222, 128, 0.55);
        background: rgba(74, 222, 128, 0.16);
        color: #86efac;
      }
      .df-ext-chint.down {
        border-color: rgba(248, 113, 113, 0.55);
        background: rgba(248, 113, 113, 0.16);
        color: #fca5a5;
      }

      /* 5 boutons conseillers en bas */
      .df-adv-dock {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
        padding-top: 2px;
      }
      .df-adv-btn {
        border: 2.5px solid #090d16;
        border-radius: 13px;
        background: rgba(22, 28, 46, 0.96);
        color: #f8fafc;
        padding: 7px 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        box-shadow: 0 3px 0 #090d16;
        transition: transform 0.1s ease, border-color 0.14s ease, background 0.14s ease;
      }
      .df-adv-btn:hover {
        transform: translateY(-2px);
        border-color: var(--adv-col, #fbbf24);
        background: rgba(36, 46, 76, 0.98);
      }
      .df-adv-mini-svg {
        width: 28px;
        height: 28px;
        flex-shrink: 0;
      }
      .df-adv-mini-svg svg { width: 100%; height: 100%; display: block; }

      /* Feuille conseiller dédiée */
      .df-adv-modal {
        width: min(520px, 95vw);
        background: #141a2b;
        border: 3px solid #090d16;
        border-radius: 20px;
        padding: 18px 20px;
        box-shadow: 0 0 0 2px var(--adv-col, #fbbf24), 6px 8px 0 #090d16;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .df-adv-tabs {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 6px;
      }
      .df-adv-tab {
        border: 2px solid #090d16;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.08);
        color: #cbd5e1;
        padding: 6px 4px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
      }
      .df-adv-tab.active {
        border-color: var(--adv-col, #fbbf24);
        background: rgba(245, 158, 11, 0.22);
        color: #fff;
      }
      .df-adv-portrait { width: 58px; height: 58px; flex-shrink: 0; }
      .df-adv-portrait svg { width: 100%; height: 100%; display: block; }
      .df-adv-quote {
        padding: 12px 14px;
        border-radius: 13px;
        background: rgba(15, 23, 42, 0.88);
        border: 1.5px solid rgba(255, 255, 255, 0.14);
        font-size: 15px;
        line-height: 1.45;
        color: #f1f5f9;
      }
      .df-adv-rec {
        padding: 8px 12px;
        border-radius: 11px;
        background: rgba(245, 158, 11, 0.16);
        border: 1.5px solid rgba(245, 158, 11, 0.55);
        color: #fde68a;
        font-size: 13.5px;
        font-weight: 800;
      }

      @media (max-width: 720px) {
        #df-card-overlay {
          padding: 0;
          align-items: stretch;
          justify-content: stretch;
          background: #101522;
        }
        .df-ext-shell {
          width: 100%;
          height: 100%;
          height: 100dvh;
          max-height: 100dvh;
          border-radius: 0;
          border: 0;
          box-shadow: none;
          padding: max(8px, env(safe-area-inset-top, 8px)) max(10px, env(safe-area-inset-right, 10px)) max(8px, env(safe-area-inset-bottom, 8px)) max(10px, env(safe-area-inset-left, 10px));
          gap: 7px;
          overflow: hidden;
        }
        .df-ext-head { flex-shrink: 0; gap: 6px; }
        .df-ext-badge { font-size: 12px; padding: 4px 10px; }
        .df-ext-sub { display: none; }
        .df-ext-close { padding: 4px 10px; font-size: 12px; }
        .df-kg-bar {
          flex-shrink: 0;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 5px;
        }
        .df-kg-card { padding: 5px 6px; gap: 4px; border-radius: 10px; border-width: 2px; }
        .df-kg-top { font-size: 11.5px; gap: 3px; }
        .df-kg-dot { width: 8px; height: 8px; }
        .df-kg-track { height: 6px; }
        .df-kg-val { font-size: 10.5px; }
        .df-ext-card {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          justify-content: safe center;
          padding: 10px 12px;
          gap: 7px;
          border-radius: 14px;
          border-width: 2.5px;
        }
        .df-ext-illus { height: 98px; border-radius: 11px; flex-shrink: 0; }
        .df-ext-speaker-row { gap: 10px; flex-shrink: 0; }
        .df-ext-avatar { width: 46px; height: 46px; font-size: 25px; border-radius: 12px; border-width: 2px; }
        .df-ext-speaker { font-size: 14px; }
        .df-ext-title { font-size: 20.5px; }
        .df-ext-text { font-size: 18px; line-height: 1.4; }
        .df-ext-choices { flex-shrink: 0; grid-template-columns: 1fr; gap: 7px; }
        .df-ext-choice { padding: 12px 13px; gap: 6px; border-radius: 13px; border-width: 2.5px; box-shadow: 0 3px 0 #090d16; }
        .df-ext-key { width: 26px; height: 26px; font-size: 14px; border-radius: 7px; }
        .df-ext-clbl { font-size: 17px; line-height: 1.25; }
        .df-ext-chint { margin-left: 36px; font-size: 14px; padding: 3px 9px; }
        .df-conseq-modal { padding: 18px 18px; gap: 13px; }
        .df-conseq-text { font-size: 19px; padding: 14px; }
        .df-conseq-btn { font-size: 17.5px; padding: 13px 16px; }
        .df-adv-dock { flex-shrink: 0; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; padding-top: 0; }
        .df-adv-btn { flex-direction: column; padding: 5px 2px; font-size: 10.5px; gap: 2px; border-radius: 11px; border-width: 2px; box-shadow: 0 2px 0 #090d16; }
        .df-adv-mini-svg { width: 24px; height: 24px; }
      }
      @media (max-width: 720px) and (max-height: 640px) {
        .df-ext-illus { height: 76px; }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureDom() {
    if (typeof document === "undefined") return;
    injectStyles();
    if (!cardOverlayEl) {
      cardOverlayEl = document.createElement("div");
      cardOverlayEl.id = "df-card-overlay";
      cardOverlayEl.addEventListener("click", (e) => {
        if (e.target === cardOverlayEl && !resolving && currentState) {
          deferCardModal(currentState);
        }
      });
      document.body.appendChild(cardOverlayEl);
    }
    if (!advisorOverlayEl) {
      advisorOverlayEl = document.createElement("div");
      advisorOverlayEl.id = "df-advisor-overlay";
      advisorOverlayEl.addEventListener("click", (e) => {
        if (e.target === advisorOverlayEl) closeAdvisor();
      });
      document.body.appendChild(advisorOverlayEl);
    }
    if (!consequenceOverlayEl) {
      consequenceOverlayEl = document.createElement("div");
      consequenceOverlayEl.id = "df-consequence-overlay";
      consequenceOverlayEl.addEventListener("click", (e) => {
        if (e.target === consequenceOverlayEl) closeConsequenceOverlay();
      });
      document.body.appendChild(consequenceOverlayEl);
    }
  }

  function buildIllustrationSvg(q) {
    if (window.TroisChoixIllustrations && typeof window.TroisChoixIllustrations.buildCardIllustrationSvg === "function") {
      return window.TroisChoixIllustrations.buildCardIllustrationSvg(q);
    }
    const accent = String((q && q.portraitColor) || "#f59e0b");
    return `
      <svg viewBox="0 0 520 76" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="dfCardGrad" cx="50%" cy="35%" r="70%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0.96" />
          </radialGradient>
        </defs>
        <rect width="520" height="76" fill="url(#dfCardGrad)" />
        <path d="M0 64 Q130 48 260 62 T520 56 L520 76 L0 76 Z" fill="rgba(9,13,22,0.55)" />
        <circle cx="260" cy="38" r="20" fill="${accent}" opacity="0.28" stroke="${accent}" stroke-width="2"/>
        <circle cx="260" cy="38" r="9" fill="#fef3c7" opacity="0.8"/>
      </svg>`;
  }

  function pickQuestion(state) {
    const questions = deckData.questions || FALLBACK_QUESTIONS;
    const asked = new Set(state.cardAskedIds || []);
    const blocked = new Set(state.cardBlockedIds || []);
    const unlocked = new Set(state.cardUnlockedIds || []);
    for (const q of questions) {
      if (q && q.initialUnlocked !== false) unlocked.add(q.id);
    }

    const queue = Array.isArray(state.cardPriorityQueue) ? state.cardPriorityQueue : [];
    while (queue.length > 0) {
      const qid = queue.shift();
      const cand = questions.find((q) => q.id === qid);
      if (cand && unlocked.has(cand.id) && !blocked.has(cand.id) && (cand.repeatable || !asked.has(cand.id))) {
        return cand;
      }
    }

    let pool = questions.filter((q) => q && unlocked.has(q.id) && !blocked.has(q.id) && (q.repeatable || !asked.has(q.id)) && Number(q.minTurn || 0) <= (state.cardTurn || 1));
    if (pool.length === 0) {
      // Si toutes les cartes ont été vues, recycler les cartes débloquées
      state.cardAskedIds = [];
      pool = questions.filter((q) => q && unlocked.has(q.id) && !blocked.has(q.id));
    }
    if (pool.length === 0) pool = questions;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function evaluateAdvisorChoice(advisor, question, kingdom) {
    const choices = ensureThreeChoices(question && question.choices);
    let bestIdx = 0;
    let bestScore = -Infinity;
    const focus = advisor.focusResource || "balanced";

    choices.forEach((c, idx) => {
      const eff = c.effects || {};
      let score = 0;
      for (const r of deckData.resources) {
        const cur = Number(kingdom[r.id] !== undefined ? kingdom[r.id] : 50);
        const d = Number(eff[r.id] || 0);
        const next = cur + d;
        if (next <= 5 || next >= 95) score -= 500;
        if (focus === r.id) score += d * 2.0;
        else if (focus === "balanced") score += (Math.abs(50 - cur) - Math.abs(50 - next)) * 1.5;
        else score += d * 0.4;
      }
      if (advisor.bias === "chaotic") score += (idx === 2 ? 6 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    const rec = choices[bestIdx] || choices[0];
    const customQuote = question && question.advice && question.advice[advisor.id];
    const quote = (customQuote && String(customQuote).trim())
      ? String(customQuote).trim()
      : `À mon avis, l'option ${["A", "B", "C"][bestIdx]} (« ${rec.label} ») convient le mieux à notre belle Mine !`;

    return {
      advisor,
      recommendedIndex: bestIdx,
      recommendedLetter: ["A", "B", "C"][bestIdx] || "A",
      recommendedChoice: rec,
      quote,
    };
  }

  function previewChoiceEffects(choice) {
    if (!cardOverlayEl) return;
    const eff = (choice && choice.effects) || {};
    cardOverlayEl.querySelectorAll("[data-kg-dot]").forEach((dot) => {
      const rid = dot.getAttribute("data-kg-dot");
      const d = Number(eff[rid] || 0);
      dot.classList.toggle("active", d !== 0);
    });
  }

  function clearPreviewEffects() {
    if (!cardOverlayEl) return;
    cardOverlayEl.querySelectorAll("[data-kg-dot]").forEach((dot) => dot.classList.remove("active"));
  }

  function renderCardOverlay(state) {
    ensureDom();
    if (!cardOverlayEl) return;
    const q = state.activeCard;
    if (!state.cardOpen || !q) {
      cardOverlayEl.classList.remove("open");
      return;
    }
    cardOverlayEl.classList.add("open");

    const kingdom = state.kingdom || { peuple: 50, tresor: 50, armee: 50, savoir: 50 };
    const resHtml = deckData.resources.map((r) => {
      const v = Math.round(Number(kingdom[r.id] !== undefined ? kingdom[r.id] : 50));
      const danger = v <= 18 || v >= 82;
      return `
        <div class="df-kg-card ${danger ? "danger" : ""}">
          <div class="df-kg-top">
            <span>${r.icon}</span>
            <span class="df-kg-name">${escapeHtml(r.name)}</span>
            <span class="df-kg-dot" data-kg-dot="${escapeHtml(r.id)}" title="Variable concernée"></span>
          </div>
          <div class="df-kg-track">
            <div class="df-kg-fill" style="width:${Math.max(0, Math.min(100, v))}%;background:${r.color};"></div>
          </div>
          <div class="df-kg-val">
            <span>${v}/100</span>
            <span>${danger ? "⚠️ Alerte" : ""}</span>
          </div>
        </div>
      `;
    }).join("");

    const choices = ensureThreeChoices(q.choices);
    const choicesHtml = choices.map((ch, idx) => {
      const hint = getChoiceSingleHint(ch, deckData.resources);
      return `
      <button type="button" class="df-ext-choice ${highlightedChoiceIdx === idx ? "advisor-pick" : ""}" data-df-choice="${idx}">
        <span class="df-ext-choice-top">
          <span class="df-ext-key">${idx + 1}</span>
          <span class="df-ext-clbl">${escapeHtml(ch.label)}</span>
        </span>
        <span class="df-ext-chint ${hint.cls}">${escapeHtml(hint.text)}</span>
      </button>
    `;
    }).join("");

    const advButtonsHtml = deckData.advisors.map((adv, idx) => {
      const svg = DF.sprites ? DF.sprites.getAdvisorSvg(adv.id) : "";
      const shortName = String(adv.name || "").split(" ").pop();
      return `
        <button type="button" class="df-adv-btn" style="--adv-col:${adv.color || "#fbbf24"}" data-df-open-adv="${idx}" title="${escapeHtml(adv.name)} — ${escapeHtml(adv.role)}">
          <span class="df-adv-mini-svg">${svg || adv.icon}</span>
          <span>${escapeHtml(shortName)}</span>
        </button>
      `;
    }).join("");

    const pendingCount = Math.max(0, Number(state.pendingCardCount || 0));
    const pendingLabel = pendingCount > 1 ? ` • ${pendingCount} notifs` : "";

    cardOverlayEl.innerHTML = `
      <div class="df-ext-shell" role="dialog" aria-modal="true" aria-label="Conseil de l'Abri — 3 Choix">
        <div class="df-ext-head">
          <span class="df-ext-badge">⛏️ CONSEIL DE LA MINE • Jour ${state.cardTurn || 1}${pendingLabel}</span>
          <div class="df-ext-head-right">
            <span class="df-ext-sub">Mine en pause</span>
            <button type="button" class="df-ext-close" id="df-ext-defer" title="Retourner à la mine (la notification reste disponible)">✕ Plus tard</button>
          </div>
        </div>
        <div class="df-kg-bar">${resHtml}</div>
        <div class="df-ext-card">
          <div class="df-ext-illus">${buildIllustrationSvg(q)}</div>
          <div class="df-ext-speaker-row">
            <div class="df-ext-avatar" style="border-color:${q.portraitColor || "#f59e0b"}">${escapeHtml(q.speakerIcon || "📜")}</div>
            <div>
              <div class="df-ext-speaker">${escapeHtml(q.speaker || "Émissaire")} • ${escapeHtml(q.category || "Cour")}</div>
              <div class="df-ext-title">${escapeHtml(q.title || q.id)}</div>
            </div>
          </div>
          <div class="df-ext-text">${escapeHtml(q.text || "")}</div>
        </div>
        <div class="df-ext-choices">${choicesHtml}</div>
        <div class="df-adv-dock">${advButtonsHtml}</div>
      </div>
    `;

    cardOverlayEl.querySelectorAll("[data-df-choice]").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-df-choice"));
      btn.addEventListener("mouseenter", () => previewChoiceEffects(choices[idx]));
      btn.addEventListener("mouseleave", clearPreviewEffects);
      btn.addEventListener("focus", () => previewChoiceEffects(choices[idx]));
      btn.addEventListener("blur", clearPreviewEffects);
      btn.addEventListener("click", () => resolveChoice(state, idx));
    });

    cardOverlayEl.querySelectorAll("[data-df-open-adv]").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-df-open-adv"));
      btn.addEventListener("click", () => openAdvisor(state, idx));
    });

    const deferBtn = cardOverlayEl.querySelector("#df-ext-defer");
    if (deferBtn) {
      deferBtn.addEventListener("click", () => deferCardModal(state));
    }
  }

  function renderAdvisorOverlay(state, advIdx) {
    ensureDom();
    if (!advisorOverlayEl) return;
    const advisors = deckData.advisors || FALLBACK_ADVISORS;
    const idx = Math.max(0, Math.min(advisors.length - 1, advIdx));
    state.activeAdvisorIdx = idx;
    const adv = advisors[idx];
    const evalRes = evaluateAdvisorChoice(adv, state.activeCard, state.kingdom || {});
    const svg = DF.sprites ? DF.sprites.getAdvisorSvg(adv.id) : "";

    const tabsHtml = advisors.map((a, i) => `
      <button type="button" class="df-adv-tab ${i === idx ? "active" : ""}" style="--adv-col:${a.color || "#fbbf24"}" data-df-advtab="${i}">
        ${escapeHtml(a.icon || "")} ${escapeHtml(String(a.name || "").split(" ").pop())}
      </button>
    `).join("");

    advisorOverlayEl.innerHTML = `
      <div class="df-adv-modal" style="--adv-col:${adv.color || "#fbbf24"}" role="dialog" aria-modal="true">
        <div class="df-ext-head">
          <span style="font-size:16px;font-weight:900;color:${adv.color || "#fbbf24"};">🏛️ Feuille Conseiller</span>
          <button type="button" class="df-adv-tab" id="df-adv-close" style="flex:0 0 auto;padding:6px 12px;">✕</button>
        </div>
        <div class="df-adv-tabs">${tabsHtml}</div>
        <div class="df-ext-speaker-row">
          <div class="df-adv-portrait">${svg || adv.icon}</div>
          <div>
            <div style="font-size:17px;font-weight:900;color:${adv.color || "#fbbf24"};">${escapeHtml(adv.name)}</div>
            <div style="font-size:12.5px;color:#94a3b8;">${escapeHtml(adv.role)}</div>
          </div>
        </div>
        <div class="df-adv-quote">« ${escapeHtml(evalRes.quote)} »</div>
        <div class="df-adv-rec">Recommande : Choix ${evalRes.recommendedLetter} — ${escapeHtml(evalRes.recommendedChoice.label)}</div>
        <button type="button" class="df-ext-choice" id="df-adv-highlight" style="justify-content:center;border-color:#fbbf24;">
          <span class="df-ext-clbl">✨ Mettre en avant ce choix</span>
        </button>
      </div>
    `;
    advisorOverlayEl.classList.add("open");

    const closeBtn = advisorOverlayEl.querySelector("#df-adv-close");
    if (closeBtn) closeBtn.addEventListener("click", closeAdvisor);
    advisorOverlayEl.querySelectorAll("[data-df-advtab]").forEach((btn) => {
      btn.addEventListener("click", () => renderAdvisorOverlay(state, Number(btn.getAttribute("data-df-advtab"))));
    });
    const hiBtn = advisorOverlayEl.querySelector("#df-adv-highlight");
    if (hiBtn) {
      hiBtn.addEventListener("click", () => {
        highlightedChoiceIdx = evalRes.recommendedIndex;
        closeAdvisor();
        renderCardOverlay(state);
      });
    }
  }

  function openAdvisor(state, advIdx) {
    if (!state.cardOpen || !state.activeCard) return;
    if (DF.data) DF.data.playSound("click");
    renderAdvisorOverlay(state, advIdx);
  }

  function closeAdvisor() {
    if (advisorOverlayEl) advisorOverlayEl.classList.remove("open");
  }

  function closeConsequenceOverlay() {
    if (consequenceOverlayEl) consequenceOverlayEl.classList.remove("open");
    const cb = pendingConsequenceClose;
    pendingConsequenceClose = null;
    if (typeof cb === "function") cb();
  }

  function showConsequenceOverlay(opts) {
    ensureDom();
    if (!consequenceOverlayEl) return;
    const isCrisis = Boolean(opts && opts.isCrisis);
    const choiceLabel = (opts && opts.choiceLabel) || "";
    const text = (opts && opts.text) || "Décision transmise à l'extérieur.";
    const deltasHtml = ((opts && opts.deltas) || [])
      .filter((d) => d.delta !== 0)
      .map((d) => `<span class="df-conseq-delta ${d.delta > 0 ? "up" : "down"}">${escapeHtml(d.icon)} ${escapeHtml(d.name)} ${d.delta > 0 ? "+" : ""}${d.delta}</span>`)
      .join("");
    const btnLabel = (opts && opts.hasMore) ? "Carte suivante ➔" : "Fermer";

    consequenceOverlayEl.innerHTML = `
      <div class="df-conseq-modal ${isCrisis ? "crisis" : ""}" role="dialog" aria-modal="true" aria-label="Conséquence">
        <div class="df-conseq-kicker">${isCrisis ? "⚠️ Alerte de la Mine" : "📜 Conséquence"}</div>
        ${choiceLabel ? `<div class="df-conseq-choice">« ${escapeHtml(choiceLabel)} »</div>` : ""}
        <div class="df-conseq-text">${escapeHtml(text)}</div>
        ${deltasHtml ? `<div class="df-conseq-deltas">${deltasHtml}</div>` : ""}
        <button type="button" class="df-conseq-btn" id="df-conseq-close">${escapeHtml(btnLabel)}</button>
      </div>
    `;
    consequenceOverlayEl.classList.add("open");
    pendingConsequenceClose = (opts && opts.onClose) || null;

    const btn = consequenceOverlayEl.querySelector("#df-conseq-close");
    if (btn) {
      btn.addEventListener("click", () => {
        if (DF.data) DF.data.playSound("click");
        closeConsequenceOverlay();
      });
      setTimeout(() => { try { btn.focus(); } catch (_e) {} }, 20);
    }
  }

  function resolveChoice(state, idx) {
    if (resolving || !state.cardOpen || !state.activeCard) return;
    const q = state.activeCard;
    const choices = ensureThreeChoices(q.choices);
    const choice = choices[idx];
    if (!choice) return;

    resolving = true;
    closeAdvisor();
    if (DF.data) DF.data.playSound("convert");

    if (!Array.isArray(state.cardAskedIds)) state.cardAskedIds = [];
    if (!state.cardAskedIds.includes(q.id)) state.cardAskedIds.push(q.id);

    if (!state.kingdom) state.kingdom = { peuple: 50, tresor: 50, armee: 50, savoir: 50 };
    let crisisRes = null;
    let crisisDir = null;

    for (const r of deckData.resources) {
      const d = Number((choice.effects && choice.effects[r.id]) || 0);
      const cur = Number(state.kingdom[r.id] !== undefined ? state.kingdom[r.id] : 50);
      const next = Math.max(0, Math.min(100, cur + d));
      state.kingdom[r.id] = next;
      if (!crisisRes && (next <= 0 || next >= 100)) {
        crisisRes = r;
        crisisDir = next <= 0 ? "low" : "high";
      }
    }

    // Déblocages & blocages narratifs d'arcs
    if (!Array.isArray(state.cardUnlockedIds)) state.cardUnlockedIds = [];
    if (!Array.isArray(state.cardBlockedIds)) state.cardBlockedIds = [];
    if (!Array.isArray(state.cardPriorityQueue)) state.cardPriorityQueue = [];
    for (const uid of choice.unlocks || []) {
      if (!state.cardUnlockedIds.includes(uid) && !state.cardBlockedIds.includes(uid)) {
        state.cardUnlockedIds.push(uid);
        state.cardPriorityQueue.push(uid);
      }
    }
    for (const bid of choice.blocks || []) {
      if (!state.cardBlockedIds.includes(bid)) {
        state.cardBlockedIds.push(bid);
      }
    }

    // Léger retour matériel direct dans la mine selon le choix
    const tresorDelta = Number((choice.effects && choice.effects.tresor) || 0);
    if (tresorDelta >= 8) {
      const goldBonus = 15;
      state.gold += goldBonus;
      state.totalGoldEarned += goldBonus;
    }

    let bannerText = choice.resultText || "Décision transmise à l'extérieur.";
    if (crisisRes) {
      const cTitle = crisisDir === "low" ? crisisRes.lowDeathTitle : crisisRes.highDeathTitle;
      const cText = crisisDir === "low" ? crisisRes.lowDeathText : crisisRes.highDeathText;
      bannerText = `⚠️ ${cTitle} — ${cText}`;
      // Stabiliser après la crise pour continuer la session mine + conseil
      state.kingdom[crisisRes.id] = crisisDir === "low" ? 35 : 65;
    }

    state.cardTurn = (state.cardTurn || 1) + 1;
    state.cardsAnswered = (state.cardsAnswered || 0) + 1;
    state.digsSinceLastCard = 0;
    state.nextCardDigThreshold = 3;
    state.cardIdleTimer = 0;
    state.pendingCardCount = Math.max(0, Number(state.pendingCardCount || 1) - 1);
    state.pendingCard = state.pendingCardCount > 0 ? pickQuestion(state) : null;

    // Rafraîchir les jauges puis afficher le cadre de conséquence par-dessus (fermé manuellement par le joueur)
    renderCardOverlay(state);
    const deltaList = deckData.resources.map((r) => ({
      icon: r.icon,
      name: r.name,
      delta: Number((choice.effects && choice.effects[r.id]) || 0),
    }));
    const hasMore = Number(state.pendingCardCount || 0) > 0;

    showConsequenceOverlay({
      isCrisis: Boolean(crisisRes),
      choiceLabel: choice.label,
      text: bannerText,
      deltas: deltaList,
      hasMore,
      onClose: () => {
        resolving = false;
        const stillMore = Number(state.pendingCardCount || 0) > 0;
        if (stillMore && state.cardOpen) {
          highlightedChoiceIdx = -1;
          const nextCard = state.pendingCard || pickQuestion(state);
          state.pendingCard = nextCard;
          state.activeCard = nextCard;
          renderCardOverlay(state);
          if (currentCallbacks && typeof currentCallbacks.onResolved === "function") {
            currentCallbacks.onResolved(state, choice);
          }
          return;
        }
        closeCardModal(state);
        if (currentCallbacks && typeof currentCallbacks.onResolved === "function") {
          currentCallbacks.onResolved(state, choice);
        }
      },
    });
  }

  function prepareNextCard(state) {
    if (!state) return null;
    return pickQuestion(state);
  }

  function isAdvisorOpen() {
    return Boolean(advisorOverlayEl && advisorOverlayEl.classList.contains("open"));
  }

  function openCardModal(state, callbacks) {
    if (!state || state.cardOpen) return false;
    currentCallbacks = callbacks || null;
    currentState = state;
    resolving = false;
    highlightedChoiceIdx = -1;
    state.pendingCardPop = false;
    const chosen = state.pendingCard || pickQuestion(state);
    state.pendingCard = chosen;
    state.activeCard = chosen;
    state.cardOpen = true;
    if (DF.data) DF.data.playSound("click");
    renderCardOverlay(state);
    if (currentCallbacks && typeof currentCallbacks.onStateChanged === "function") {
      currentCallbacks.onStateChanged(state);
    }
    return true;
  }

  function deferCardModal(state) {
    if (consequenceOverlayEl && consequenceOverlayEl.classList.contains("open")) {
      closeConsequenceOverlay();
      return;
    }
    if (resolving || !state || !state.cardOpen) return;
    if (DF.data) DF.data.playSound("click");
    if (state.activeCard && !state.pendingCard) {
      state.pendingCard = state.activeCard;
    }
    state.pendingCardCount = Math.max(1, Number(state.pendingCardCount || 0));
    closeCardModal(state);
  }

  function closeCardModal(state) {
    if (resultTimer) {
      clearTimeout(resultTimer);
      resultTimer = null;
    }
    pendingConsequenceClose = null;
    if (consequenceOverlayEl) consequenceOverlayEl.classList.remove("open");
    resolving = false;
    closeAdvisor();
    if (state) {
      state.cardOpen = false;
      state.activeCard = null;
    }
    if (cardOverlayEl) cardOverlayEl.classList.remove("open");
    if (currentCallbacks && typeof currentCallbacks.onStateChanged === "function") {
      currentCallbacks.onStateChanged(state);
    }
  }

  function destroy() {
    if (resultTimer) {
      clearTimeout(resultTimer);
      resultTimer = null;
    }
    pendingConsequenceClose = null;
    currentState = null;
    if (cardOverlayEl && cardOverlayEl.parentNode) cardOverlayEl.parentNode.removeChild(cardOverlayEl);
    if (advisorOverlayEl && advisorOverlayEl.parentNode) advisorOverlayEl.parentNode.removeChild(advisorOverlayEl);
    if (consequenceOverlayEl && consequenceOverlayEl.parentNode) consequenceOverlayEl.parentNode.removeChild(consequenceOverlayEl);
    cardOverlayEl = null;
    advisorOverlayEl = null;
    consequenceOverlayEl = null;
  }

  DF.cards = {
    RESOURCES: FALLBACK_RESOURCES,
    loadQuestionsData,
    getResources: () => deckData.resources,
    getAdvisors: () => deckData.advisors,
    prepareNextCard,
    isAdvisorOpen,
    openCardModal,
    deferCardModal,
    closeCardModal,
    openAdvisor,
    closeAdvisor,
    destroy,
  };
})();
