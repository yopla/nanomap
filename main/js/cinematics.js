// ==================== V5 · 4 SURPRISE CINEMATICS ENGINE ====================
const CINEMATICS_STORAGE_KEY = "sssa_v5_cinematics_v1";

const XENO_CINEMATICS = [
  {
    id: "c1_eclosion",
    stage: 1,
    code: "TRANSMISSION // 01-BIO",
    title: "Éclosion sous la Croûte",
    accent: "#84cc16",
    particleColor: "#bef264",
    rewardLabel: "Cœur Xéno · Stade 1 — Mycélium éveillé",
    clue: "Faire muter une première structure au stade N2...",
    acts: [
      {
        label: "ACTE I / II",
        text: "La roche basaltique se fissure au centre du cratère. Des filaments vert bio-acide s'enroulent autour de votre colonie naissante."
      },
      {
        label: "ACTE II / II",
        text: "Ce n'est pas un astéroïde mort : l'Exolithe Z-9 respire. Le Cœur du cratère s'éveille désormais sur votre carte."
      }
    ],
    chord: [146.83, 220.0, 293.66, 369.99],
    svg: () => `<svg viewBox="0 0 760 340" aria-hidden="true">
      <defs>
        <radialGradient id="c1g" cx="50%" cy="62%" r="55%">
          <stop offset="0%" stop-color="#84cc16" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="#030806" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="760" height="340" fill="url(#c1g)"/>
      <g stroke="#84cc16" stroke-width="3" fill="none" opacity="0.55">
        <path d="M380 280 Q290 210 180 240 T40 200"/>
        <path d="M380 280 Q470 210 580 240 T720 190"/>
        <path d="M380 280 Q320 180 240 120"/>
        <path d="M380 280 Q440 180 520 120"/>
      </g>
      <path d="M0 248 L190 212 L310 264 L380 232 L450 264 L570 212 L760 248 L760 340 L0 340 Z" fill="#08140d" stroke="#4d7c0f" stroke-width="2"/>
      <g class="cin-rise">
        <ellipse cx="380" cy="186" rx="58" ry="74" fill="#365314" stroke="#d9f99d" stroke-width="4"/>
        <path d="M350 188 L374 162 L392 194 L414 156" stroke="#ecfccb" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse cx="380" cy="186" rx="30" ry="42" fill="#a3e635" opacity="0.38" class="xeno-core-pulse"/>
      </g>
      <circle cx="240" cy="120" r="7" fill="#bef264" class="xeno-core-pulse"/>
      <circle cx="520" cy="120" r="6" fill="#d9f99d" class="xeno-core-pulse"/>
    </svg>`
  },
  {
    id: "c2_visiteurs",
    stage: 2,
    code: "TRANSMISSION // 02-NAV",
    title: "Visiteurs de la Nébuleuse",
    accent: "#22d3ee",
    particleColor: "#a5f3fc",
    rewardLabel: "Cœur Xéno · Stade 2 — Anneau harmonique déployé",
    clue: "Faire résonner au moins 4 Xénolithes dans la nébuleuse...",
    acts: [
      {
        label: "ACTE I / II",
        text: "Vos Xénolithes ont émis un chant gravitationnel dans le vide. Trois silhouettes translucides glissent hors de la nébuleuse."
      },
      {
        label: "ACTE II / II",
        text: "Elles saluent votre ruche par un faisceau cyan et projettent un anneau harmonique au-dessus du cratère central."
      }
    ],
    chord: [196.0, 246.94, 293.66, 392.0],
    svg: () => `<svg viewBox="0 0 760 340" aria-hidden="true">
      <defs>
        <radialGradient id="c2g" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#0e7490" stop-opacity="0.62"/>
          <stop offset="100%" stop-color="#020608" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="760" height="340" fill="url(#c2g)"/>
      <g fill="#cffafe" opacity="0.75">
        <circle cx="96" cy="60" r="2"/><circle cx="212" cy="40" r="1.5"/><circle cx="634" cy="72" r="2.2"/><circle cx="690" cy="148" r="1.6"/>
      </g>
      <polygon points="320,122 440,122 520,300 240,300" fill="#22d3ee" opacity="0.16" class="cin-beam"/>
      <g class="cin-ship">
        <ellipse cx="380" cy="112" rx="112" ry="26" fill="#083344" stroke="#67e8f9" stroke-width="3.5"/>
        <path d="M318 106 C318 58, 442 58, 442 106 Z" fill="#22d3ee" fill-opacity="0.45" stroke="#ecfeff" stroke-width="2.5"/>
        <circle cx="320" cy="114" r="5" fill="#fbbf24"/><circle cx="380" cy="122" r="5" fill="#fbbf24"/><circle cx="440" cy="114" r="5" fill="#fbbf24"/>
      </g>
      <ellipse cx="180" cy="156" rx="44" ry="11" fill="#0e7490" stroke="#a5f3fc" stroke-width="2" opacity="0.75"/>
      <ellipse cx="584" cy="144" rx="38" ry="10" fill="#0e7490" stroke="#a5f3fc" stroke-width="2" opacity="0.7"/>
      <ellipse cx="380" cy="276" rx="164" ry="34" fill="none" stroke="#67e8f9" stroke-width="3" stroke-dasharray="14 10" class="xeno-core-spin"/>
      <path d="M0 282 Q210 248 380 264 T760 282 L760 340 L0 340 Z" fill="#061217"/>
    </svg>`
  },
  {
    id: "c3_eclipse",
    stage: 3,
    code: "TRANSMISSION // 03-SOL",
    title: "Éclipse Binaire & Tempête d'Ichor",
    accent: "#f59e0b",
    particleColor: "#fde68a",
    rewardLabel: "Cœur Xéno · Stade 3 — Couronne solaire active",
    clue: "Atteindre l'alignement solaire du Cycle 6 ou charger 9 unités en stock...",
    acts: [
      {
        label: "ACTE I / II",
        text: "Les deux soleils s'alignent derrière l'Exolithe. L'horizon s'embrase d'or liquide tandis que des arcs d'ichor balaient les crêtes."
      },
      {
        label: "ACTE II / II",
        text: "Pendant un instant suspendu, toute la ruche brille d'une seule pulsation. La couronne d'éclipse ceint désormais le Cœur central."
      }
    ],
    chord: [174.61, 220.0, 261.63, 329.63],
    svg: () => `<svg viewBox="0 0 760 340" aria-hidden="true">
      <defs>
        <radialGradient id="c3g" cx="50%" cy="44%" r="58%">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.72"/>
          <stop offset="45%" stop-color="#78350f" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#050403" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="760" height="340" fill="url(#c3g)"/>
      <circle cx="380" cy="148" r="102" fill="none" stroke="#fde68a" stroke-width="4" stroke-dasharray="22 10" class="xeno-core-spin"/>
      <circle cx="380" cy="148" r="76" fill="#fbbf24" opacity="0.28" class="xeno-core-pulse"/>
      <circle cx="380" cy="148" r="62" fill="#090704" stroke="#fef3c7" stroke-width="3"/>
      <g stroke="#fbbf24" stroke-width="4" fill="none" stroke-linecap="round" class="cin-beam">
        <path d="M120 264 L220 198 L254 226 L310 176"/>
        <path d="M640 264 L540 196 L504 228 L448 176"/>
      </g>
      <path d="M0 268 Q190 218 380 250 T760 262 L760 340 L0 340 Z" fill="#120902"/>
    </svg>`
  },
  {
    id: "c4_ascension",
    stage: 4,
    code: "TRANSMISSION // 04-OMEGA",
    title: "L'Ascension de l'Exolithe",
    accent: "#f43f5e",
    particleColor: "#fda4af",
    rewardLabel: "Cœur Xéno · Stade 4 — Arche vivante complète",
    clue: "Éveiller une structure au stade suprême N3 ou finir avec 32★...",
    acts: [
      {
        label: "ACTE I / II",
        text: "Les monolithes entrent en résonance parfaite. De gigantesques voiles de cristal écarlate s'arrachent à la gravité du cratère."
      },
      {
        label: "ACTE II / II",
        text: "L'astéroïde n'est plus un rocher : c'est une arche vivante prête à traverser la galaxie. Votre légende est scellée sur Z-9."
      }
    ],
    chord: [220.0, 277.18, 329.63, 440.0, 554.37],
    svg: () => `<svg viewBox="0 0 760 340" aria-hidden="true">
      <defs>
        <radialGradient id="c4g" cx="50%" cy="50%" r="58%">
          <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.58"/>
          <stop offset="55%" stop-color="#4c0519" stop-opacity="0.46"/>
          <stop offset="100%" stop-color="#040204" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="760" height="340" fill="url(#c4g)"/>
      <polygon points="380,26 420,168 380,292 340,168" fill="#18050b" stroke="#fda4af" stroke-width="4" class="cin-rise"/>
      <path d="M380 120 Q230 60 120 156 Q250 166 380 184 Z" fill="#f43f5e" opacity="0.34" stroke="#fda4af" stroke-width="2.5" class="cin-beam"/>
      <path d="M380 120 Q530 60 640 156 Q510 166 380 184 Z" fill="#f43f5e" opacity="0.34" stroke="#fda4af" stroke-width="2.5" class="cin-beam"/>
      <ellipse cx="380" cy="172" rx="188" ry="38" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="16 10" class="xeno-core-spin"/>
      <ellipse cx="380" cy="172" rx="132" ry="26" fill="none" stroke="#84cc16" stroke-width="2.5" stroke-dasharray="8 8" class="xeno-core-spin-rev"/>
      <circle cx="380" cy="168" r="24" fill="#fbbf24" stroke="#fff1f2" stroke-width="4" class="xeno-core-pulse"/>
    </svg>`
  }
];

function loadCinemaStore() {
  try {
    const raw = localStorage.getItem(CINEMATICS_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        unlocked: p?.unlocked && typeof p.unlocked === "object" ? { ...p.unlocked } : {},
        muted: !!p?.muted
      };
    }
  } catch {}
  return { unlocked: {}, muted: false };
}
function saveCinemaStore() {
  try { localStorage.setItem(CINEMATICS_STORAGE_KEY, JSON.stringify(cinemaStore)); } catch {}
}

let cinemaStore = loadCinemaStore();
let cinemaActive = null;
let cinemaActIdx = 0;
let cinemaQueue = [];
let cinemaRafId = null;
let cinemaNextTimer = null;
let cinemaResizeHandler = null;
let activeCinemaAudioCtx = null;
let cinemaParticles = [];

function stopCinemaAudio() {
  if (activeCinemaAudioCtx) {
    try { activeCinemaAudioCtx.close(); } catch {}
    activeCinemaAudioCtx = null;
  }
}

function resetCinematicsRuntime() {
  cinemaQueue = [];
  if (cinemaNextTimer) {
    clearTimeout(cinemaNextTimer);
    cinemaNextTimer = null;
  }
  stopCinemaParticles();
  stopCinemaAudio();
  cinemaActive = null;
  cinemaActIdx = 0;
  const cm = document.getElementById("xeno-cinema-modal");
  if (cm) cm.classList.add("hidden");
  const cx = document.getElementById("xeno-codex-modal");
  if (cx) cx.classList.add("hidden");
}

function countUnlockedCinematics() {
  return XENO_CINEMATICS.filter(c => !!cinemaStore.unlocked[c.id]).length;
}

function renderSettingsCinemaMeta() {
  const el = document.getElementById("settings-cinema-meta");
  if (!el) return;
  const n = countUnlockedCinematics();
  el.textContent = `${n}/${XENO_CINEMATICS.length} surprises découvertes`;
}

function playCinemaChord(freqs) {
  stopCinemaAudio();
  if (cinemaStore.muted || !Array.isArray(freqs)) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    activeCinemaAudioCtx = ctx;
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 920;
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.45);
    master.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.8);
    filter.connect(master);
    master.connect(ctx.destination);
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(f * 1.015, ctx.currentTime + 2.6);
      osc.connect(filter);
      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + 2.85);
    });
    setTimeout(() => {
      if (activeCinemaAudioCtx === ctx) stopCinemaAudio();
      else { try { ctx.close(); } catch {} }
    }, 3100);
  } catch {}
}

function toggleCinemaMute() {
  cinemaStore.muted = !cinemaStore.muted;
  if (cinemaStore.muted) stopCinemaAudio();
  saveCinemaStore();
  const btn = document.getElementById("xeno-cinema-mute");
  if (btn) btn.textContent = cinemaStore.muted ? "🔇" : "🔊";
}

function startCinemaParticles(color) {
  stopCinemaParticles();
  const canvas = document.getElementById("xeno-cinema-canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 760;
    const h = canvas.clientHeight || 340;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    if (typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  cinemaResizeHandler = resize;
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", resize);
  const getW = () => canvas.clientWidth || 760;
  const getH = () => canvas.clientHeight || 340;
  cinemaParticles = Array.from({ length: 34 }, () => ({
    x: Math.random() * getW(),
    y: Math.random() * getH(),
    r: 1.2 + Math.random() * 2.6,
    vx: (Math.random() - 0.5) * 0.42,
    vy: -0.22 - Math.random() * 0.55,
    a: 0.25 + Math.random() * 0.65
  }));
  const tick = () => {
    if (document.hidden) {
      cinemaRafId = requestAnimationFrame(tick);
      return;
    }
    const w = getW();
    const h = getH();
    ctx.clearRect(0, 0, w, h);
    for (const p of cinemaParticles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      if (p.x < -6) p.x = w + 6;
      if (p.x > w + 6) p.x = -6;
      ctx.globalAlpha = p.a;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    cinemaRafId = requestAnimationFrame(tick);
  };
  cinemaRafId = requestAnimationFrame(tick);
}

function stopCinemaParticles() {
  if (cinemaRafId) {
    cancelAnimationFrame(cinemaRafId);
    cinemaRafId = null;
  }
  if (cinemaResizeHandler && typeof window !== "undefined" && window.removeEventListener) {
    window.removeEventListener("resize", cinemaResizeHandler);
    cinemaResizeHandler = null;
  }
}

function renderXenoCinemaAct() {
  if (!cinemaActive) return;
  const act = cinemaActive.acts[cinemaActIdx] || cinemaActive.acts[0];
  const isLast = cinemaActIdx >= cinemaActive.acts.length - 1;
  document.getElementById("xeno-cinema-frame").style.setProperty("--cinema-accent", cinemaActive.accent);
  document.getElementById("xeno-cinema-code").textContent = cinemaActive.code;
  document.getElementById("xeno-cinema-act").textContent = act.label;
  document.getElementById("xeno-cinema-badge").textContent = `SURPRISE DÉCOUVERTE · ${countUnlockedCinematics()}/${XENO_CINEMATICS.length}`;
  document.getElementById("xeno-cinema-title").textContent = cinemaActive.title;
  document.getElementById("xeno-cinema-text").textContent = act.text;
  document.getElementById("xeno-cinema-reward").textContent = `✦ ${cinemaActive.rewardLabel}`;
  document.getElementById("xeno-cinema-mute").textContent = cinemaStore.muted ? "🔇" : "🔊";
  document.getElementById("xeno-cinema-dots").innerHTML = cinemaActive.acts.map((_, i) =>
    `<i class="${i === cinemaActIdx ? "active" : ""}"></i>`
  ).join("");
  document.getElementById("xeno-cinema-next").textContent = isLast ? "Continuer ✓" : "Suivant →";
}

function playXenoCinema(cinemaId, isReplay = false) {
  if (typeof currentUniverse === "function" && !currentUniverse()?.hasCinematics) return false;
  const cin = XENO_CINEMATICS.find(c => c.id === cinemaId);
  if (!cin) return false;
  if (!isReplay) {
    cinemaStore.unlocked[cin.id] = true;
    saveCinemaStore();
    renderSettingsCinemaMeta();
  }
  cinemaActive = cin;
  cinemaActIdx = 0;
  const modal = document.getElementById("xeno-cinema-modal");
  if (!modal) return false;
  document.getElementById("xeno-cinema-svg-wrap").innerHTML = buildCinemaVisualHtml(cin);
  syncCinemaLoadingChip(cin.id);
  enqueueAssetTask("cinema", cin.id, 1, 99);
  enqueueAssetTask("cinema", cin.id, 2, 95);
  renderXenoCinemaAct();
  modal.classList.remove("hidden");
  startCinemaParticles(cin.particleColor);
  playCinemaChord(cin.chord);
  return true;
}

function advanceXenoCinema() {
  if (!cinemaActive) return;
  if (cinemaActIdx < cinemaActive.acts.length - 1) {
    cinemaActIdx++;
    renderXenoCinemaAct();
    return;
  }
  closeXenoCinema();
}

function closeXenoCinema() {
  stopCinemaParticles();
  stopCinemaAudio();
  if (cinemaNextTimer) {
    clearTimeout(cinemaNextTimer);
    cinemaNextTimer = null;
  }
  cinemaActive = null;
  cinemaActIdx = 0;
  const modal = document.getElementById("xeno-cinema-modal");
  if (modal) modal.classList.add("hidden");
  if (cinemaQueue.length > 0 && (typeof currentUniverse !== "function" || currentUniverse()?.hasCinematics)) {
    const nextId = cinemaQueue.shift();
    cinemaNextTimer = setTimeout(() => {
      cinemaNextTimer = null;
      playXenoCinema(nextId, false);
    }, 180);
  } else {
    cinemaQueue = [];
    if (viewType === "map" && G) renderMapWorld();
  }
}

function checkSurpriseCinematics(ctx = {}) {
  if (!G) return [];
  if (typeof currentUniverse === "function" && !currentUniverse().hasCinematics) return [];
  if (!G.seenCinematics) G.seenCinematics = new Set();
  const totalStockUnits = (G.stock || []).reduce((s, lot) => s + (lot.wood || 0) + (lot.fish || 0) + (lot.stone || 0), 0);
  const anyN2 = G.cards.some(c => nodeLevel(c.node) >= 2);
  const anyN3 = G.cards.some(c => nodeLevel(c.node) >= 3);
  const hasActiveSymbiote = G.cards.some(c => c.group === "perso" && nodeLevel(c.node) >= 1);
  const relaisHigh = G.cards.some(c => c.type === "relais" && nodeLevel(c.node) >= 1);

  const conditions = {
    c1_eclosion: anyN2,
    c2_visiteurs: (G.stats?.stonesGained || 0) >= 4 || (hasActiveSymbiote && relaisHigh),
    c3_eclipse: G.r >= 6 || totalStockUnits >= 9,
    c4_ascension: anyN3 || (G.over && G.r >= G.maxR && totalVp() >= 32)
  };

  const triggered = [];
  for (const cin of XENO_CINEMATICS) {
    if (conditions[cin.id] && !G.seenCinematics.has(cin.id)) {
      G.seenCinematics.add(cin.id);
      G.coreStage = Math.max(G.coreStage || 0, cin.stage);
      cinemaStore.unlocked[cin.id] = true;
      triggered.push(cin.id);
    }
  }
  if (!triggered.length) return [];
  saveCinemaStore();
  renderSettingsCinemaMeta();
  // Persist campaign run updates cleanly when closing a cinematic or earning unlocks
  if (G && !G.over && (G.saveSlotId || G.campSaveId)) persistActiveRun();
  if (typeof document !== "undefined" && document.getElementById("xeno-cinema-modal")) {
    if (cinemaActive) {
      cinemaQueue.push(...triggered);
    } else {
      const [first, ...rest] = triggered;
      cinemaQueue.push(...rest);
      playXenoCinema(first, false);
    }
  }
  return triggered;
}

function openXenoCodex() {
  closeOrder();
  closeEvo();
  closeMapDrawer();
  const grid = document.getElementById("xeno-codex-grid");
  const sub = document.getElementById("xeno-codex-sub");
  const unlockedCount = countUnlockedCinematics();
  if (sub) sub.textContent = `${unlockedCount}/${XENO_CINEMATICS.length} surprises découvertes — jouez pour réveiller l'Exolithe Z-9`;
  if (grid) {
    grid.innerHTML = XENO_CINEMATICS.map(cin => {
      const unl = !!cinemaStore.unlocked[cin.id];
      return `<div class="xeno-codex-card ${unl ? "unlocked" : ""}" data-cid="${cin.id}" style="--cinema-accent:${cin.accent};">
        <div class="xeno-codex-thumb">
          ${unl ? buildCinemaVisualHtml(cin) : `<div class="xeno-codex-lock">SIGNAL CRYPTÉ<br/>???</div>`}
        </div>
        <div class="xeno-codex-body">
          <div class="xeno-codex-head">
            <span class="xeno-codex-title">${unl ? cin.title : "Signal inconnu"}</span>
            <span class="badge ${unl ? "ok" : ""}">${unl ? `S${cin.stage}` : "🔒"}</span>
          </div>
          <div class="xeno-codex-desc">${unl ? cin.rewardLabel : `Indice : ${cin.clue}`}</div>
          ${unl ? `<button type="button" class="btn btn-primary" style="min-height:38px;padding:6px 12px;font-size:13px;" onclick="closeXenoCodex();playXenoCinema('${cin.id}', true)">▶ Revoir</button>` : ""}
        </div>
      </div>`;
    }).join("");
  }
  document.getElementById("xeno-codex-modal").classList.remove("hidden");
}

function closeXenoCodex() {
  const m = document.getElementById("xeno-codex-modal");
  if (m) m.classList.add("hidden");
}
