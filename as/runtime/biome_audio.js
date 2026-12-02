// Moteur d'ambiance sonore procédurale par biome + accents de transition (WebAudio aéré et léger).
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function midiToHz(midi) {
    return 440 * Math.pow(2, (Number(midi) - 69) / 12);
  }

  // Profils musicaux et atmosphériques distincts pour les 16 biomes + alias/fallbacks
  const BIOME_PROFILES = {
    plaine_astrale: {
      id: "plaine_astrale",
      label: "Plaines Astrales",
      rootMidi: 65, // F4 — F Lydian stellaire
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 11, 14], // Fmaj7sus2
        [2, 9, 14, 18], // G/F# couleur lydienne douce
        [4, 11, 16, 19],
        [-5, 2, 7, 11],
      ],
      primaryVoice: "celesta",
      secondaryVoice: "harp",
      pulseSec: 1.55,
      restChance: 0.50,
      padIntervalSec: [6.5, 9.5],
      padAttack: 2.3,
      padRelease: 4.4,
      padCutoff: 1150,
      padGain: 0.058,
      airType: "bandpass",
      airFreq: 420,
      airQ: 0.9,
      airLfoHz: 0.08,
      airLfoDepth: 140,
      airGain: 0.020,
      reverbWet: 0.46,
      detailKind: "astral_spores",
      detailIntervalSec: [9, 15],
      octaveShift: 0,
    },

    caldeira_magma: {
      id: "caldeira_magma",
      label: "Lave Volcanique",
      rootMidi: 50, // D3 — D Mixolydian chaleureux
      scale: [0, 2, 4, 5, 7, 9, 10],
      chords: [
        [0, 7, 14, 17],
        [-2, 5, 10, 14],
        [5, 12, 16, 19],
        [0, 4, 7, 14],
      ],
      primaryVoice: "marimba",
      secondaryVoice: "kalimba",
      pulseSec: 1.35,
      restChance: 0.48,
      padIntervalSec: [6.0, 8.8],
      padAttack: 2.1,
      padRelease: 4.0,
      padCutoff: 780,
      padGain: 0.062,
      airType: "lowpass",
      airFreq: 210,
      airQ: 0.7,
      airLfoHz: 0.07,
      airLfoDepth: 75,
      airGain: 0.032,
      reverbWet: 0.36,
      detailKind: "magma_bubbles",
      detailIntervalSec: [7.5, 13.5],
      octaveShift: 12,
    },

    toundra_glaciaire: {
      id: "toundra_glaciaire",
      label: "Toundra Glaciaire",
      rootMidi: 63, // Eb4 — Eb Lydian cristallin
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 14, 19],
        [6, 11, 14, 21],
        [2, 9, 14, 18],
        [-5, 4, 11, 16],
      ],
      primaryVoice: "glassBell",
      secondaryVoice: "fluteAir",
      pulseSec: 1.75,
      restChance: 0.56,
      padIntervalSec: [7.2, 10.6],
      padAttack: 2.8,
      padRelease: 5.0,
      padCutoff: 1450,
      padGain: 0.050,
      airType: "bandpass",
      airFreq: 960,
      airQ: 1.5,
      airLfoHz: 0.11,
      airLfoDepth: 340,
      airGain: 0.022,
      reverbWet: 0.56,
      detailKind: "frost_shimmer",
      detailIntervalSec: [8.5, 14.5],
      octaveShift: 12,
    },

    jungle_fongique: {
      id: "jungle_fongique",
      label: "Jungle Fongique",
      rootMidi: 55, // G3 — G Dorian organique
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 10, 14],
        [5, 12, 17, 21],
        [-2, 5, 9, 14],
        [3, 10, 14, 19],
      ],
      primaryVoice: "kalimba",
      secondaryVoice: "waterDrop",
      pulseSec: 1.28,
      restChance: 0.46,
      padIntervalSec: [6.2, 9.0],
      padAttack: 2.2,
      padRelease: 4.2,
      padCutoff: 920,
      padGain: 0.056,
      airType: "bandpass",
      airFreq: 330,
      airQ: 1.1,
      airLfoHz: 0.065,
      airLfoDepth: 110,
      airGain: 0.024,
      reverbWet: 0.48,
      detailKind: "fongic_spores",
      detailIntervalSec: [7.0, 12.5],
      octaveShift: 12,
    },

    desert_ionique: {
      id: "desert_ionique",
      label: "Désert Ionique",
      rootMidi: 57, // A3 — A Mixolydian / Pentatonique aérien
      scale: [0, 2, 4, 7, 9, 10, 14],
      chords: [
        [0, 7, 14, 16],
        [-2, 5, 12, 16],
        [4, 9, 16, 21],
        [0, 7, 10, 14],
      ],
      primaryVoice: "kotoPluck",
      secondaryVoice: "glassBell",
      pulseSec: 1.48,
      restChance: 0.54,
      padIntervalSec: [6.8, 10.2],
      padAttack: 2.4,
      padRelease: 4.6,
      padCutoff: 1120,
      padGain: 0.050,
      airType: "bandpass",
      airFreq: 680,
      airQ: 1.45,
      airLfoHz: 0.13,
      airLfoDepth: 280,
      airGain: 0.025,
      reverbWet: 0.44,
      detailKind: "ionic_sparks",
      detailIntervalSec: [8.0, 14.0],
      octaveShift: 12,
    },

    archipel_corallien: {
      id: "archipel_corallien",
      label: "Esplanade",
      rootMidi: 60, // C4 — C Majeur 9 lumineux
      scale: [0, 2, 4, 7, 9, 11, 14],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 19],
        [9, 16, 19, 23],
        [7, 14, 19, 21],
      ],
      primaryVoice: "rhodes",
      secondaryVoice: "toyBox",
      pulseSec: 1.24,
      restChance: 0.47,
      padIntervalSec: [5.8, 8.6],
      padAttack: 1.9,
      padRelease: 3.8,
      padCutoff: 1380,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 540,
      airQ: 0.85,
      airLfoHz: 0.09,
      airLfoDepth: 190,
      airGain: 0.017,
      reverbWet: 0.38,
      detailKind: "arcade_breeze",
      detailIntervalSec: [8.5, 14.0],
      octaveShift: 0,
    },

    marais: {
      id: "marais",
      label: "Les Marais",
      rootMidi: 52, // E3 — E Dorian lagunaire
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 10, 14],
        [5, 12, 14, 19],
        [3, 10, 14, 17],
        [-2, 5, 9, 14],
      ],
      primaryVoice: "waterDrop",
      secondaryVoice: "marimba",
      pulseSec: 1.42,
      restChance: 0.52,
      padIntervalSec: [6.4, 9.4],
      padAttack: 2.3,
      padRelease: 4.4,
      padCutoff: 860,
      padGain: 0.055,
      airType: "lowpass",
      airFreq: 310,
      airQ: 0.9,
      airLfoHz: 0.06,
      airLfoDepth: 95,
      airGain: 0.022,
      reverbWet: 0.50,
      detailKind: "lagoon_ripples",
      detailIntervalSec: [7.0, 12.5],
      octaveShift: 12,
    },

    cratere_helldive: {
      id: "cratere_helldive",
      label: "Cratère",
      rootMidi: 48, // C3 — C Dorian / Quintes spatiales
      scale: [0, 2, 3, 7, 9, 10, 14],
      chords: [
        [0, 7, 14, 19],
        [-2, 5, 12, 17],
        [3, 10, 15, 19],
        [-5, 2, 7, 14],
      ],
      primaryVoice: "softBrass",
      secondaryVoice: "glassBell",
      pulseSec: 1.60,
      restChance: 0.55,
      padIntervalSec: [6.8, 10.0],
      padAttack: 2.4,
      padRelease: 4.5,
      padCutoff: 960,
      padGain: 0.056,
      airType: "bandpass",
      airFreq: 460,
      airQ: 1.05,
      airLfoHz: 0.095,
      airLfoDepth: 170,
      airGain: 0.026,
      reverbWet: 0.48,
      detailKind: "meteor_beacon",
      detailIntervalSec: [9.0, 16.0],
      octaveShift: 12,
    },

    jurassik_decale: {
      id: "jurassik_decale",
      label: "Dino Capture",
      rootMidi: 67, // G4 — G Majeur Pentatonique léger
      scale: [0, 2, 4, 7, 9, 11, 14],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 21],
        [2, 9, 14, 19],
        [7, 14, 18, 21],
      ],
      primaryVoice: "marimba",
      secondaryVoice: "fluteAir",
      pulseSec: 1.22,
      restChance: 0.46,
      padIntervalSec: [5.6, 8.5],
      padAttack: 1.8,
      padRelease: 3.7,
      padCutoff: 1240,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 520,
      airQ: 0.85,
      airLfoHz: 0.08,
      airLfoDepth: 150,
      airGain: 0.018,
      reverbWet: 0.38,
      detailKind: "valley_breeze",
      detailIntervalSec: [8.0, 13.5],
      octaveShift: 0,
    },

    epave_glitch: {
      id: "epave_glitch",
      label: "Archipel des Épaves",
      rootMidi: 54, // F#3 — F# Mineur 9 lunaire
      scale: [0, 2, 3, 7, 9, 11, 14],
      chords: [
        [0, 7, 14, 15],
        [-3, 4, 11, 16],
        [5, 12, 16, 19],
        [2, 9, 14, 18],
      ],
      primaryVoice: "rhodes",
      secondaryVoice: "glassBell",
      pulseSec: 1.72,
      restChance: 0.58,
      padIntervalSec: [7.0, 10.5],
      padAttack: 2.6,
      padRelease: 4.8,
      padCutoff: 1080,
      padGain: 0.052,
      airType: "bandpass",
      airFreq: 610,
      airQ: 1.35,
      airLfoHz: 0.085,
      airLfoDepth: 230,
      airGain: 0.021,
      reverbWet: 0.54,
      detailKind: "sonar_glitch",
      detailIntervalSec: [8.5, 15.0],
      octaveShift: 12,
    },

    astropark: {
      id: "astropark",
      label: "AstroPark",
      rootMidi: 58, // Bb3 — Bb Majeur valse nocturne douce
      scale: [0, 2, 4, 5, 7, 9, 11],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 19],
        [9, 14, 19, 23],
        [7, 14, 17, 21],
      ],
      primaryVoice: "toyBox",
      secondaryVoice: "celesta",
      pulseSec: 1.18,
      restChance: 0.45,
      padIntervalSec: [5.8, 8.4],
      padAttack: 1.9,
      padRelease: 3.9,
      padCutoff: 1340,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 500,
      airQ: 0.8,
      airLfoHz: 0.075,
      airLfoDepth: 140,
      airGain: 0.015,
      reverbWet: 0.45,
      detailKind: "lantern_waltz",
      detailIntervalSec: [8.0, 13.0],
      octaveShift: 12,
      waltzSwing: true,
    },

    donjon_folklore: {
      id: "donjon_folklore",
      label: "La mine",
      rootMidi: 50, // D3 — D Dorian souterrain
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 12, 14],
        [3, 10, 14, 19],
        [-2, 5, 12, 16],
        [0, 5, 10, 14],
      ],
      primaryVoice: "glassBell",
      secondaryVoice: "harp",
      pulseSec: 1.68,
      restChance: 0.58,
      padIntervalSec: [7.4, 10.8],
      padAttack: 2.7,
      padRelease: 5.2,
      padCutoff: 900,
      padGain: 0.052,
      airType: "lowpass",
      airFreq: 260,
      airQ: 1.15,
      airLfoHz: 0.06,
      airLfoDepth: 95,
      airGain: 0.024,
      reverbWet: 0.60,
      detailKind: "geode_echo",
      detailIntervalSec: [8.5, 15.5],
      octaveShift: 12,
    },

    titanosaure_ftl: {
      id: "titanosaure_ftl",
      label: "Titanosaure FTL",
      rootMidi: 49, // Db3 — Db Lydian nébuleuse
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 14, 19],
        [4, 11, 16, 23],
        [2, 9, 14, 18],
        [-5, 2, 7, 11],
      ],
      primaryVoice: "harp",
      secondaryVoice: "fluteAir",
      pulseSec: 1.80,
      restChance: 0.57,
      padIntervalSec: [7.6, 11.0],
      padAttack: 3.0,
      padRelease: 5.4,
      padCutoff: 1020,
      padGain: 0.058,
      airType: "bandpass",
      airFreq: 380,
      airQ: 1.0,
      airLfoHz: 0.055,
      airLfoDepth: 120,
      airGain: 0.025,
      reverbWet: 0.58,
      detailKind: "nebula_pulse",
      detailIntervalSec: [9.0, 16.0],
      octaveShift: 12,
    },

    jurassik_tactics: {
      id: "jurassik_tactics",
      label: "Jurassik Tactics",
      rootMidi: 57, // A3 — A Dorian ambré contemplatif
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 14, 15],
        [5, 12, 16, 19],
        [3, 10, 14, 19],
        [-2, 5, 9, 14],
      ],
      primaryVoice: "kotoPluck",
      secondaryVoice: "softBrass",
      pulseSec: 1.52,
      restChance: 0.54,
      padIntervalSec: [6.6, 9.8],
      padAttack: 2.3,
      padRelease: 4.5,
      padCutoff: 1000,
      padGain: 0.052,
      airType: "bandpass",
      airFreq: 440,
      airQ: 0.9,
      airLfoHz: 0.075,
      airLfoDepth: 140,
      airGain: 0.019,
      reverbWet: 0.44,
      detailKind: "amber_chimes",
      detailIntervalSec: [9.0, 15.0],
      octaveShift: 12,
    },

    dump: {
      id: "dump",
      label: "Bric-Broc",
      rootMidi: 64, // E4 — E Majeur Pentatonique espiègle
      scale: [0, 2, 4, 7, 9, 12, 14],
      chords: [
        [0, 7, 14, 16],
        [5, 12, 16, 19],
        [9, 16, 19, 21],
        [7, 14, 16, 19],
      ],
      primaryVoice: "toyBox",
      secondaryVoice: "kalimba",
      pulseSec: 1.26,
      restChance: 0.48,
      padIntervalSec: [5.8, 8.6],
      padAttack: 1.8,
      padRelease: 3.6,
      padCutoff: 1320,
      padGain: 0.048,
      airType: "bandpass",
      airFreq: 580,
      airQ: 0.9,
      airLfoHz: 0.10,
      airLfoDepth: 200,
      airGain: 0.016,
      reverbWet: 0.40,
      detailKind: "toy_spring",
      detailIntervalSec: [7.5, 13.0],
      octaveShift: 0,
    },

    monde_integre: {
      id: "monde_integre",
      label: "Planète",
      rootMidi: 60, // C4 — C Lydian horizon
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 11, 14],
        [2, 9, 14, 18],
        [7, 14, 19, 23],
        [5, 12, 16, 21],
      ],
      primaryVoice: "harp",
      secondaryVoice: "celesta",
      pulseSec: 1.50,
      restChance: 0.52,
      padIntervalSec: [6.6, 9.6],
      padAttack: 2.4,
      padRelease: 4.5,
      padCutoff: 1200,
      padGain: 0.056,
      airType: "bandpass",
      airFreq: 480,
      airQ: 0.95,
      airLfoHz: 0.08,
      airLfoDepth: 160,
      airGain: 0.020,
      reverbWet: 0.48,
      detailKind: "astral_spores",
      detailIntervalSec: [9.0, 15.0],
      octaveShift: 0,
    },
  };

  const BIOME_ALIASES = {
    biome_base: "plaine_astrale",
    biome_plaine_jeux: "archipel_corallien",
    biome_archipel: "archipel_corallien",
    dinodumb: "caldeira_magma",
    biome_dinodumb: "caldeira_magma",
    dinopok: "jurassik_decale",
    biome_dinopok: "jurassik_decale",
    helldive: "cratere_helldive",
    biome_helldive: "cratere_helldive",
    crash_pnc: "epave_glitch",
    biome_crash_pnc: "epave_glitch",
    biome_marais: "marais",
    biome_astropark: "astropark",
    biome_donjon_folklore: "donjon_folklore",
    biome_titanosaure_ftl: "titanosaure_ftl",
    biome_jurassik_tactics: "jurassik_tactics",
    biome_dump: "dump",
    biome_integrator: "monde_integre",
  };

  const THEME_FALLBACKS = {
    astral: "plaine_astrale",
    magma: "caldeira_magma",
    ice: "toundra_glaciaire",
    jungle: "jungle_fongique",
    desert: "desert_ionique",
    ocean: "archipel_corallien",
    space: "titanosaure_ftl",
  };

  const ACCENT_KINDS = [
    "biome_arrival",
    "region_cross",
    "ship_takeoff",
    "ship_land",
    "ship_enter",
    "ship_exit",
    "anchor_discovered",
    "craft_new",
    "quest_complete",
    "level_up",
    "unlock_horizon",
    "dialogue_start",
    "dialogue_end",
    "minigd_win",
    "minigd_lose",
    "pivot_mystery",
    "combat_resolve",
  ];

  function resolveProfileId(biomeId, biomeObj) {
    const rawId = String(biomeId || "").trim();
    if (rawId && BIOME_PROFILES[rawId]) return rawId;
    if (rawId && BIOME_ALIASES[rawId]) return BIOME_ALIASES[rawId];

    if (biomeObj && typeof biomeObj === "object") {
      const gen = String(biomeObj.generator || "").trim();
      const genBase = gen.split("/").pop().replace(/\.html$/i, "");
      if (genBase && BIOME_PROFILES[genBase]) return genBase;
      if (genBase && BIOME_ALIASES[genBase]) return BIOME_ALIASES[genBase];

      const theme = String(biomeObj.theme || "").trim().toLowerCase();
      if (theme && THEME_FALLBACKS[theme]) return THEME_FALLBACKS[theme];
    }
    return "plaine_astrale";
  }

  function buildImpulseResponse(ac, durationSec = 2.3, decay = 2.6) {
    const rate = ac.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = Math.pow(1 - u, decay) * Math.min(1, i / (rate * 0.018));
        const white = Math.random() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buf;
  }

  function buildLoopingPinkNoiseBuffer(ac, durationSec = 4.0) {
    const rate = ac.sampleRate || 44100;
    const len = Math.max(2048, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
      data[i] = sample;
    }
    // Fondu circulaire aux extrémités pour une boucle totalement sans clic
    const xf = Math.min(Math.floor(len * 0.08), Math.floor(rate * 0.25));
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      const head = data[i];
      const tail = data[len - xf + i];
      data[i] = head * t + tail * (1 - t);
      data[len - xf + i] = tail * t + head * (1 - t);
    }
    return buf;
  }

  function createBiomeAudio(deps = {}) {
    const hostAudio = deps.hostAudio || window.AssemblageRuntime.hostAudio || null;
    const onHostEvent = typeof deps.onHostEvent === "function" ? deps.onHostEvent : null;
    const getActiveBiome = typeof deps.getActiveBiome === "function" ? deps.getActiveBiome : () => null;
    const getActiveBiomeId = typeof deps.getActiveBiomeId === "function" ? deps.getActiveBiomeId : () => "plaine_astrale";
    const getAlien = typeof deps.getAlien === "function" ? deps.getAlien : () => null;
    const getActiveBiomeGenerator = typeof deps.getActiveBiomeGenerator === "function" ? deps.getActiveBiomeGenerator : () => null;
    const getBiomeGeneratorEnv = typeof deps.getBiomeGeneratorEnv === "function" ? deps.getBiomeGeneratorEnv : () => null;
    const isIntegratedBiome = typeof deps.isIntegratedBiome === "function" ? deps.isIntegratedBiome : () => false;

    const BASE_MASTER_GAIN = 0.24;

    let ac = null;
    let musicMasterGain = null;
    let accentDuckGain = null;
    let sceneFilter = null;
    let dryGain = null;
    let wetGain = null;
    let reverbNode = null;
    let noiseBuffer = null;

    let currentProfileId = "plaine_astrale";
    let activeAirLayer = null;
    let tickTimerId = null;
    let userUnlocked = false;
    let suspended = false;
    let insideShip = false;
    let dialogueActive = false;
    let cinematicActive = false;
    let externalFrameActive = false;

    let nextPadAt = 0;
    let nextPhraseAt = 0;
    let nextDetailAt = 0;
    let chordIndex = 0;
    let phraseStep = 0;

    // Suivi spatial sur la planète intégrée
    let lastRegionCheckMs = 0;
    let candidateRegionId = "";
    let candidateRegionSinceMs = 0;
    let stableRegionId = "";

    // Garde anti-spam des accents
    let lastGlobalAccentMs = 0;
    const lastAccentByKey = new Map();

    function isMusicMuted() {
      if (hostAudio && typeof hostAudio.isMusicMuted === "function") {
        return Boolean(hostAudio.isMusicMuted());
      }
      try {
        if (localStorage.getItem("assemblage_music_muted") === "1") return true;
        if (localStorage.getItem("assemblage_music_muted") === null && localStorage.getItem("assemblage_audio_muted") === "1") return true;
      } catch (_e) {}
      return false;
    }

    function isOverlayDomBlocking() {
      if (typeof document === "undefined") return false;
      if (document.getElementById("assemblage-cinematic-overlay")) return true;
      const extFrame = document.getElementById("ext-frame-overlay");
      if (extFrame && extFrame.classList.contains("open")) return true;
      return false;
    }

    function computeTargetMasterGain() {
      if (isMusicMuted() || suspended || !userUnlocked) return 0.0001;
      if (cinematicActive) return 0.0001;
      let g = BASE_MASTER_GAIN;
      if (externalFrameActive || isOverlayDomBlocking()) {
        g *= 0.12;
      }
      if (dialogueActive) {
        g *= 0.42;
      }
      if (insideShip) {
        g *= 0.72;
      }
      if (hostAudio && typeof hostAudio.isDucked === "function" && hostAudio.isDucked()) {
        g *= 0.35;
      }
      return Math.max(0.0001, g);
    }

    function computeTargetSceneCutoff() {
      if (dialogueActive) return 1450;
      if (insideShip) return 1250;
      return 5400;
    }

    function applyMixTargets(tau = 0.25) {
      if (!ac || !musicMasterGain || !sceneFilter) return;
      try {
        const now = ac.currentTime;
        const tGain = computeTargetMasterGain();
        const tCut = computeTargetSceneCutoff();
        musicMasterGain.gain.cancelScheduledValues(now);
        musicMasterGain.gain.setTargetAtTime(tGain, now, Math.max(0.04, tau));
        sceneFilter.frequency.cancelScheduledValues(now);
        sceneFilter.frequency.setTargetAtTime(tCut, now, Math.max(0.05, tau));
      } catch (_e) {}
    }

    function ensureGraph() {
      if (isMusicMuted()) return null;
      if (!ac) {
        if (hostAudio && typeof hostAudio.getContext === "function") {
          ac = hostAudio.getContext({ channel: "music" });
        }
        if (!ac && typeof window !== "undefined") {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          try { ac = new AC(); } catch (_e) { return null; }
        }
      }
      if (!ac) return null;
      if (ac.state === "suspended" && !suspended && userUnlocked) {
        try { ac.resume().catch(() => {}); } catch (_e) {}
      }

      if (!musicMasterGain) {
        try {
          const hp = ac.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.setValueAtTime(45, ac.currentTime);

          sceneFilter = ac.createBiquadFilter();
          sceneFilter.type = "lowpass";
          sceneFilter.frequency.setValueAtTime(computeTargetSceneCutoff(), ac.currentTime);
          sceneFilter.Q.setValueAtTime(0.65, ac.currentTime);

          accentDuckGain = ac.createGain();
          accentDuckGain.gain.setValueAtTime(1.0, ac.currentTime);

          dryGain = ac.createGain();
          dryGain.gain.setValueAtTime(0.74, ac.currentTime);

          wetGain = ac.createGain();
          const prof = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
          wetGain.gain.setValueAtTime(prof.reverbWet, ac.currentTime);

          reverbNode = ac.createConvolver();
          reverbNode.buffer = buildImpulseResponse(ac, 2.3, 2.6);

          const comp = ac.createDynamicsCompressor();
          comp.threshold.setValueAtTime(-18, ac.currentTime);
          comp.knee.setValueAtTime(18, ac.currentTime);
          comp.ratio.setValueAtTime(3.2, ac.currentTime);
          comp.attack.setValueAtTime(0.015, ac.currentTime);
          comp.release.setValueAtTime(0.24, ac.currentTime);

          musicMasterGain = ac.createGain();
          musicMasterGain.gain.setValueAtTime(0.0001, ac.currentTime);

          hp.connect(sceneFilter);
          sceneFilter.connect(dryGain);
          sceneFilter.connect(reverbNode);
          reverbNode.connect(wetGain);
          dryGain.connect(comp);
          wetGain.connect(comp);
          comp.connect(musicMasterGain);
          musicMasterGain.connect(ac.destination);

          // Point d'entrée pour les couches (l'air et les pads passent par accentDuckGain -> hp)
          accentDuckGain.connect(hp);
          noiseBuffer = buildLoopingPinkNoiseBuffer(ac, 4.0);
        } catch (_e) {
          return null;
        }
      }
      return ac;
    }

    function connectVoice(node, bypassDuck = false) {
      if (!ac || !musicMasterGain || !sceneFilter || !accentDuckGain) return;
      // Les accents peuvent bypasser accentDuckGain pour rester clairs pendant le léger sidechain
      if (bypassDuck) {
        // Connecter directement à sceneFilter via le highpass? sceneFilter reçoit déjà hp; on garde le routing via sceneFilter
        node.connect(sceneFilter);
      } else {
        node.connect(accentDuckGain);
      }
    }

    function createPanner(panVal) {
      if (!ac) return null;
      if (typeof ac.createStereoPanner === "function") {
        try {
          const p = ac.createStereoPanner();
          p.pan.setValueAtTime(clamp(panVal || 0, -0.75, 0.75), ac.currentTime);
          return p;
        } catch (_e) {}
      }
      return null;
    }

    function stopAirLayer(fadeSec = 2.2) {
      const layer = activeAirLayer;
      if (!layer || !ac) {
        activeAirLayer = null;
        return;
      }
      activeAirLayer = null;
      try {
        const now = ac.currentTime;
        layer.gain.gain.cancelScheduledValues(now);
        layer.gain.gain.setValueAtTime(Math.max(0.0001, layer.gain.gain.value), now);
        layer.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        const stopAt = now + fadeSec + 0.08;
        layer.src.stop(stopAt);
        if (layer.lfo) layer.lfo.stop(stopAt);
        setTimeout(() => {
          try { layer.src.disconnect(); } catch (_e) {}
          try { layer.filter.disconnect(); } catch (_e) {}
          try { layer.gain.disconnect(); } catch (_e) {}
          if (layer.lfo) { try { layer.lfo.disconnect(); } catch (_e) {} }
          if (layer.lfoGain) { try { layer.lfoGain.disconnect(); } catch (_e) {} }
        }, Math.round((fadeSec + 0.25) * 1000));
      } catch (_e) {}
    }

    function startAirLayer(profile, fadeSec = 2.4) {
      const c = ensureGraph();
      if (!c || !noiseBuffer || isMusicMuted() || suspended) return;
      stopAirLayer(2.0);
      try {
        const now = c.currentTime;
        const src = c.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        const filter = c.createBiquadFilter();
        filter.type = profile.airType || "bandpass";
        filter.frequency.setValueAtTime(profile.airFreq || 440, now);
        filter.Q.setValueAtTime(profile.airQ || 0.9, now);

        const lfo = c.createOscillator();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(profile.airLfoHz || 0.08, now);
        const lfoGain = c.createGain();
        lfoGain.gain.setValueAtTime(profile.airLfoDepth || 120, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.002, profile.airGain || 0.02), now + fadeSec);

        src.connect(filter);
        filter.connect(gain);
        connectVoice(gain, false);

        src.start(now, Math.random() * 2.5);
        lfo.start(now);
        activeAirLayer = { src, filter, gain, lfo, lfoGain };
      } catch (_e) {}
    }

    // Synthèse des 11 timbres doux & musicaux
    function playVoiceNote(voice, freq, startTime, dur, vol, pan = 0, bypassDuck = false) {
      if (!ac || isMusicMuted() || suspended || !Number.isFinite(freq) || freq < 32) return;
      const t = Math.max(ac.currentTime + 0.005, startTime);
      const gainPeak = Math.max(0.001, vol);

      let outTarget = null;
      const panner = createPanner(pan);
      if (panner) {
        connectVoice(panner, bypassDuck);
        outTarget = panner;
      }

      const routeNode = (node) => {
        if (outTarget) node.connect(outTarget);
        else connectVoice(node, bypassDuck);
      };

      try {
        if (voice === "celesta") {
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const g = ac.createGain();
          osc1.type = "sine";
          osc2.type = "sine";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq * 2, t);
          const g2 = ac.createGain();
          g2.gain.setValueAtTime(0.24, t);
          g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.45, dur * 0.45));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc1.connect(g);
          osc2.connect(g2);
          g2.connect(g);
          routeNode(g);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + dur + 0.03);
          osc2.stop(t + dur + 0.03);
        } else if (voice === "harp" || voice === "kotoPluck") {
          const osc = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          flt.type = "lowpass";
          const startCut = voice === "kotoPluck" ? freq * 5.2 : freq * 3.6;
          flt.frequency.setValueAtTime(Math.min(7200, startCut), t);
          flt.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.15), t + dur * 0.85);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + (voice === "kotoPluck" ? 0.008 : 0.022));
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        } else if (voice === "kalimba") {
          const osc = ac.createOscillator();
          const clickOsc = ac.createOscillator();
          const g = ac.createGain();
          const cg = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          clickOsc.type = "triangle";
          clickOsc.frequency.setValueAtTime(freq * 2.8, t);
          cg.gain.setValueAtTime(0.18, t);
          cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          clickOsc.connect(cg);
          cg.connect(g);
          routeNode(g);
          osc.start(t);
          clickOsc.start(t);
          osc.stop(t + dur + 0.03);
          clickOsc.stop(t + 0.06);
        } else if (voice === "marimba") {
          const osc = ac.createOscillator();
          const harm = ac.createOscillator();
          const g = ac.createGain();
          const hg = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          harm.type = "sine";
          harm.frequency.setValueAtTime(freq * 4, t);
          hg.gain.setValueAtTime(0.15, t);
          hg.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          harm.connect(hg);
          hg.connect(g);
          routeNode(g);
          osc.start(t);
          harm.start(t);
          osc.stop(t + dur + 0.03);
          harm.stop(t + 0.07);
        } else if (voice === "glassBell") {
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const g = ac.createGain();
          car.type = "sine";
          mod.type = "sine";
          car.frequency.setValueAtTime(freq, t);
          mod.frequency.setValueAtTime(freq * 2.756, t);
          modG.gain.setValueAtTime(freq * 0.42, t);
          modG.gain.exponentialRampToValueAtTime(0.5, t + Math.min(0.65, dur * 0.6));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(g);
          routeNode(g);
          car.start(t);
          mod.start(t);
          car.stop(t + dur + 0.03);
          mod.stop(t + dur + 0.03);
        } else if (voice === "fluteAir") {
          const osc = ac.createOscillator();
          const vib = ac.createOscillator();
          const vibG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          vib.type = "sine";
          vib.frequency.setValueAtTime(4.6, t);
          vibG.gain.setValueAtTime(freq * 0.007, t);
          vib.connect(vibG);
          vibG.connect(osc.frequency);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(Math.min(4800, freq * 3.0), t);
          const atk = Math.min(0.28, dur * 0.25);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc.start(t);
          vib.start(t);
          osc.stop(t + dur + 0.03);
          vib.stop(t + dur + 0.03);
        } else if (voice === "waterDrop") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(Math.max(40, freq * 0.91), t);
          osc.frequency.exponentialRampToValueAtTime(freq, t + 0.048);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          routeNode(g);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        } else if (voice === "rhodes") {
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const g = ac.createGain();
          car.type = "sine";
          mod.type = "sine";
          car.frequency.setValueAtTime(freq, t);
          mod.frequency.setValueAtTime(freq * 2.0, t);
          modG.gain.setValueAtTime(freq * 0.55, t);
          modG.gain.exponentialRampToValueAtTime(1.0, t + Math.min(0.4, dur * 0.5));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.9, t + 0.016);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(g);
          routeNode(g);
          car.start(t);
          mod.start(t);
          car.stop(t + dur + 0.03);
          mod.stop(t + dur + 0.03);
        } else if (voice === "toyBox") {
          const osc = ac.createOscillator();
          const bell = ac.createOscillator();
          const bg = ac.createGain();
          const g = ac.createGain();
          osc.type = "sine";
          bell.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          bell.frequency.setValueAtTime(freq * 3.0, t);
          bg.gain.setValueAtTime(0.14, t);
          bg.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          bell.connect(bg);
          bg.connect(g);
          routeNode(g);
          osc.start(t);
          bell.start(t);
          osc.stop(t + dur + 0.03);
          bell.stop(t + 0.11);
        } else {
          // softBrass & fallback
          const osc = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(Math.min(1800, freq * 2.4), t);
          const atk = Math.min(0.32, dur * 0.3);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        }
      } catch (_e) {}
    }

    function playPadChord(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      const chords = profile.chords || [[0, 7, 14]];
      const chord = chords[chordIndex % chords.length];
      chordIndex = (chordIndex + 1) % chords.length;
      const atk = profile.padAttack || 2.2;
      const rel = profile.padRelease || 4.2;
      const totalDur = atk + rel;
      const voiceGain = (profile.padGain || 0.055) / Math.sqrt(Math.max(1, chord.length));

      try {
        const flt = ac.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(profile.padCutoff || 1050, startTime);
        flt.Q.setValueAtTime(0.55, startTime);

        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(voiceGain, startTime + atk);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur);

        flt.connect(g);
        connectVoice(g, false);

        chord.forEach((semi, idx) => {
          const freq = midiToHz(profile.rootMidi + semi);
          const oscA = ac.createOscillator();
          const oscB = ac.createOscillator();
          oscA.type = idx === 0 ? "sine" : "triangle";
          oscB.type = "sine";
          oscA.frequency.setValueAtTime(freq, startTime);
          oscB.frequency.setValueAtTime(freq, startTime);
          oscA.detune.setValueAtTime(-3.2, startTime);
          oscB.detune.setValueAtTime(3.2, startTime);
          oscA.connect(flt);
          oscB.connect(flt);
          oscA.start(startTime);
          oscB.start(startTime);
          oscA.stop(startTime + totalDur + 0.05);
          oscB.stop(startTime + totalDur + 0.05);
        });
      } catch (_e) {}
    }

    function playAiryPhrase(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      if (Math.random() < (profile.restChance ?? 0.5)) return;
      const scale = profile.scale || [0, 2, 4, 7, 9];
      const count = Math.random() < 0.42 ? 1 : (Math.random() < 0.72 ? 2 : 3);
      const oct = profile.octaveShift || 0;
      const useSecondary = Math.random() < 0.34;
      const voice = useSecondary ? (profile.secondaryVoice || profile.primaryVoice) : profile.primaryVoice;
      const baseStep = (phraseStep + Math.floor(Math.random() * 3)) % scale.length;
      phraseStep = (phraseStep + 2) % scale.length;

      let cursor = startTime;
      for (let i = 0; i < count; i++) {
        const idx = (baseStep + i * (Math.random() < 0.6 ? 1 : 2)) % scale.length;
        const extraOct = (idx < baseStep && i > 0) ? 12 : 0;
        const midi = profile.rootMidi + oct + scale[idx] + extraOct;
        const freq = midiToHz(midi);
        const dur = (profile.waltzSwing ? 0.95 : 1.15) + Math.random() * 0.65;
        const vol = 0.055 + Math.random() * 0.025;
        const pan = (Math.random() * 2 - 1) * 0.45;
        playVoiceNote(voice, freq, cursor, dur, vol, pan, false);
        const stepGap = profile.waltzSwing ? (i === 0 ? 0.38 : 0.76) : (0.34 + Math.random() * 0.34);
        cursor += stepGap;
      }
    }

    function playBiomeDetail(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      const scale = profile.scale || [0, 2, 4, 7, 9];
      const root = profile.rootMidi + (profile.octaveShift || 0);
      const kind = profile.detailKind || "astral_spores";

      if (kind === "frost_shimmer" || kind === "astral_spores") {
        [0, 2, 4].forEach((deg, idx) => {
          const midi = root + 12 + scale[deg % scale.length];
          playVoiceNote("glassBell", midiToHz(midi), startTime + idx * 0.14, 1.35, 0.032, (idx - 1) * 0.35, false);
        });
      } else if (kind === "lagoon_ripples" || kind === "fongic_spores") {
        const deg1 = scale[Math.floor(Math.random() * scale.length)];
        const deg2 = scale[(Math.floor(Math.random() * scale.length) + 2) % scale.length];
        playVoiceNote("waterDrop", midiToHz(root + 12 + deg1), startTime, 0.55, 0.048, -0.3, false);
        playVoiceNote("waterDrop", midiToHz(root + 12 + deg2), startTime + 0.28, 0.62, 0.036, 0.32, false);
      } else if (kind === "sonar_glitch") {
        const midi = root + 12 + scale[4 % scale.length];
        playVoiceNote("glassBell", midiToHz(midi), startTime, 1.8, 0.042, -0.25, false);
        playVoiceNote("rhodes", midiToHz(midi + 7), startTime + 0.34, 0.9, 0.024, 0.4, false);
      } else if (kind === "lantern_waltz") {
        [0, 2, 4].forEach((deg, idx) => {
          const midi = root + scale[deg % scale.length] + (idx === 2 ? 12 : 0);
          playVoiceNote("toyBox", midiToHz(midi), startTime + idx * 0.36, 0.72, 0.038, (idx - 1) * 0.25, false);
        });
      } else if (kind === "geode_echo") {
        const midi = root + 12 + scale[Math.floor(Math.random() * 4)];
        playVoiceNote("glassBell", midiToHz(midi), startTime, 1.9, 0.044, -0.35, false);
        playVoiceNote("harp", midiToHz(midi), startTime + 0.45, 1.5, 0.022, 0.35, false);
      } else if (kind === "nebula_pulse") {
        playVoiceNote("fluteAir", midiToHz(profile.rootMidi), startTime, 2.2, 0.042, 0, false);
        playVoiceNote("harp", midiToHz(profile.rootMidi + 19), startTime + 0.55, 1.8, 0.032, 0.25, false);
      } else if (kind === "magma_bubbles") {
        playVoiceNote("marimba", midiToHz(root + scale[0]), startTime, 0.45, 0.045, -0.2, false);
        playVoiceNote("waterDrop", midiToHz(root + scale[3 % scale.length]), startTime + 0.18, 0.42, 0.038, 0.25, false);
      } else if (kind === "ionic_sparks") {
        playVoiceNote("kotoPluck", midiToHz(root + 12 + scale[2 % scale.length]), startTime, 0.55, 0.038, 0.38, false);
        playVoiceNote("glassBell", midiToHz(root + 24), startTime + 0.11, 0.75, 0.022, -0.38, false);
      } else if (kind === "toy_spring") {
        playVoiceNote("toyBox", midiToHz(root + scale[2 % scale.length]), startTime, 0.4, 0.042, -0.25, false);
        playVoiceNote("kalimba", midiToHz(root + scale[4 % scale.length]), startTime + 0.14, 0.55, 0.036, 0.28, false);
      } else {
        const midi = root + 12 + scale[Math.floor(Math.random() * scale.length)];
        playVoiceNote(profile.secondaryVoice || "celesta", midiToHz(midi), startTime, 1.1, 0.035, 0.2, false);
      }
    }

    function duckBackgroundBriefly(depth = 0.62, recoverSec = 0.9) {
      if (!ac || !accentDuckGain) return;
      try {
        const now = ac.currentTime;
        accentDuckGain.gain.cancelScheduledValues(now);
        accentDuckGain.gain.setTargetAtTime(clamp(depth, 0.2, 1.0), now, 0.04);
        accentDuckGain.gain.setTargetAtTime(1.0, now + 0.25, Math.max(0.25, recoverSec * 0.5));
      } catch (_e) {}
    }

    function playScaledNotes(profile, offsets, baseOctaveShift, voice, stepSec, noteDur, vol, bypassDuck = true) {
      if (!ac || isMusicMuted() || suspended) return;
      const scale = profile.scale || [0, 2, 4, 7, 9];
      const now = ac.currentTime + 0.015;
      offsets.forEach((deg, i) => {
        const oct = Math.floor(deg / scale.length) * 12;
        const pos = ((deg % scale.length) + scale.length) % scale.length;
        const midi = profile.rootMidi + (profile.octaveShift || 0) + baseOctaveShift + scale[pos] + oct;
        const pan = offsets.length > 1 ? ((i / (offsets.length - 1)) * 0.6 - 0.3) : 0;
        playVoiceNote(voice, midiToHz(midi), now + i * stepSec, noteDur, vol, pan, bypassDuck);
      });
    }

    function triggerAccent(kind, meta = {}) {
      if (isMusicMuted() || suspended || cinematicActive) return;
      if (!userUnlocked) return;
      const c = ensureGraph();
      if (!c) return;

      const nowMs = Date.now();
      const k = String(kind || "");
      const highPriority = k === "biome_arrival" || k === "quest_complete" || k === "level_up" || k === "anchor_discovered" || k === "unlock_horizon";
      if (!highPriority && (nowMs - lastGlobalAccentMs) < 420) return;

      const perKindCooldowns = {
        region_cross: 6000,
        ship_enter: 2500,
        ship_exit: 2500,
        combat_resolve: 6500,
        dialogue_start: 1800,
        dialogue_end: 1800,
      };
      const cd = perKindCooldowns[k] || 750;
      const prevAt = lastAccentByKey.get(k) || 0;
      if ((nowMs - prevAt) < cd) return;
      lastAccentByKey.set(k, nowMs);
      lastGlobalAccentMs = nowMs;

      const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
      const v1 = profile.primaryVoice || "celesta";
      const v2 = profile.secondaryVoice || "harp";

      if (k === "biome_arrival") {
        duckBackgroundBriefly(0.55, 1.3);
        playScaledNotes(profile, [0, 2, 4, 7], 0, v1, 0.14, 1.65, 0.082);
        playScaledNotes(profile, [0, 4], 0, v2, 0.18, 2.0, 0.052);
      } else if (k === "region_cross") {
        duckBackgroundBriefly(0.68, 1.0);
        playScaledNotes(profile, [0, 4, 7], 0, v2, 0.16, 1.45, 0.064);
      } else if (k === "ship_takeoff") {
        duckBackgroundBriefly(0.65, 0.9);
        playScaledNotes(profile, [0, 2, 4, 7], 0, "fluteAir", 0.09, 0.95, 0.068);
      } else if (k === "ship_land") {
        duckBackgroundBriefly(0.65, 0.9);
        playScaledNotes(profile, [4, 2, 0], 0, v2, 0.11, 1.15, 0.066);
      } else if (k === "ship_enter") {
        playScaledNotes(profile, [2, 0], 0, "rhodes", 0.11, 0.85, 0.050);
      } else if (k === "ship_exit") {
        playScaledNotes(profile, [0, 4], 0, v1, 0.10, 0.95, 0.056);
      } else if (k === "anchor_discovered") {
        duckBackgroundBriefly(0.52, 1.4);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "glassBell", 0.12, 1.75, 0.085);
        playScaledNotes(profile, [0, 4], 0, "harp", 0.15, 1.9, 0.055);
      } else if (k === "craft_new") {
        duckBackgroundBriefly(0.62, 1.0);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "celesta", 0.085, 1.25, 0.078);
      } else if (k === "quest_complete" || k === "level_up") {
        duckBackgroundBriefly(0.45, 1.6);
        playScaledNotes(profile, [0, 2, 4, 6, 7], 12, "celesta", 0.11, 1.65, 0.088);
        playScaledNotes(profile, [0, 4, 7], 0, "harp", 0.14, 2.1, 0.056);
      } else if (k === "unlock_horizon") {
        duckBackgroundBriefly(0.50, 1.5);
        playScaledNotes(profile, [0, 4, 7, 9], 12, v1, 0.13, 1.7, 0.084);
      } else if (k === "dialogue_start") {
        playScaledNotes(profile, [0, 4], 12, "celesta", 0.09, 0.75, 0.042);
      } else if (k === "dialogue_end") {
        playScaledNotes(profile, [4, 0], 12, v2, 0.09, 0.75, 0.038);
      } else if (k === "minigd_win") {
        duckBackgroundBriefly(0.50, 1.4);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "rhodes", 0.10, 1.4, 0.080);
      } else if (k === "minigd_lose") {
        duckBackgroundBriefly(0.60, 1.1);
        playScaledNotes(profile, [3, 2, 0], 0, "fluteAir", 0.16, 1.1, 0.060);
      } else if (k === "pivot_mystery") {
        duckBackgroundBriefly(0.48, 1.6);
        playScaledNotes(profile, [0, 3, 6, 7], 0, "glassBell", 0.18, 2.1, 0.075);
      } else if (k === "combat_resolve") {
        playScaledNotes(profile, [4, 0], -12, "marimba", 0.09, 0.55, 0.042);
      }
      if (meta && meta.silent) return;
    }

    function switchToProfile(nextProfileId, opts = {}) {
      const targetId = BIOME_PROFILES[nextProfileId] ? nextProfileId : "plaine_astrale";
      const changed = targetId !== currentProfileId;
      currentProfileId = targetId;
      const profile = BIOME_PROFILES[currentProfileId];

      if (!ac || isMusicMuted() || suspended) return;
      const now = ac.currentTime;
      if (wetGain) {
        try {
          wetGain.gain.cancelScheduledValues(now);
          wetGain.gain.setTargetAtTime(profile.reverbWet || 0.45, now, 0.65);
        } catch (_e) {}
      }
      if (changed || !activeAirLayer) {
        chordIndex = 0;
        phraseStep = 0;
        startAirLayer(profile, opts.immediate ? 1.4 : 2.4);
        nextPadAt = now + (opts.immediate ? 0.35 : 0.75);
        nextPhraseAt = now + (opts.immediate ? 1.1 : 1.5);
        nextDetailAt = now + 4.5;
      }
    }

    function syncBiome(biomeId, opts = {}) {
      const bObj = getActiveBiome();
      const targetId = resolveProfileId(biomeId || getActiveBiomeId(), bObj);
      stableRegionId = "";
      candidateRegionId = "";
      const wasChanged = targetId !== currentProfileId;
      switchToProfile(targetId, opts);
      if (!opts.immediate && (wasChanged || opts.playArrivalAccent)) {
        triggerAccent("biome_arrival");
      }
    }

    function checkIntegratedRegion() {
      const bObj = getActiveBiome();
      if (!bObj || !isIntegratedBiome(bObj)) return;
      const gen = getActiveBiomeGenerator();
      const al = getAlien();
      if (!gen || typeof gen.getLocalBiomeIdAt !== "function" || !al) return;
      const env = getBiomeGeneratorEnv();
      if (!env) return;

      const nowMs = Date.now();
      if ((nowMs - lastRegionCheckMs) < 400) return;
      lastRegionCheckMs = nowMs;

      let localId = "";
      try {
        localId = String(gen.getLocalBiomeIdAt(al.x, al.y, env) || "").trim();
      } catch (_e) {
        return;
      }
      if (!localId) return;
      const resolved = resolveProfileId(localId, null);

      if (!stableRegionId) {
        stableRegionId = resolved;
        if (resolved !== currentProfileId) {
          switchToProfile(resolved, { immediate: true });
        }
        return;
      }

      if (resolved === stableRegionId) {
        candidateRegionId = "";
        return;
      }

      if (candidateRegionId !== resolved) {
        candidateRegionId = resolved;
        candidateRegionSinceMs = nowMs;
        return;
      }

      if ((nowMs - candidateRegionSinceMs) >= 1200) {
        stableRegionId = resolved;
        candidateRegionId = "";
        if (resolved !== currentProfileId) {
          switchToProfile(resolved, { immediate: false });
          triggerAccent("region_cross");
        }
      }
    }

    function tick() {
      if (isMusicMuted() || suspended || !userUnlocked) return;
      const c = ensureGraph();
      if (!c) return;
      if (c.state === "suspended") return;

      applyMixTargets(0.28);
      if (cinematicActive || isOverlayDomBlocking()) return;

      checkIntegratedRegion();

      const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
      const now = c.currentTime;

      if (!activeAirLayer) {
        startAirLayer(profile, 2.0);
      }

      if (now >= nextPadAt) {
        playPadChord(profile, now + 0.04);
        const range = profile.padIntervalSec || [6.2, 9.2];
        nextPadAt = now + range[0] + Math.random() * (range[1] - range[0]);
      }

      if (now >= nextPhraseAt) {
        playAiryPhrase(profile, now + 0.04);
        const p = profile.pulseSec || 1.45;
        nextPhraseAt = now + p * (0.85 + Math.random() * 0.55);
      }

      if (now >= nextDetailAt) {
        playBiomeDetail(profile, now + 0.06);
        const dr = profile.detailIntervalSec || [8.0, 14.0];
        nextDetailAt = now + dr[0] + Math.random() * (dr[1] - dr[0]);
      }
    }

    function startScheduler() {
      if (tickTimerId !== null) return;
      tickTimerId = setInterval(tick, 240);
    }

    function stopScheduler() {
      if (tickTimerId !== null) {
        clearInterval(tickTimerId);
        tickTimerId = null;
      }
    }

    function unlockAndResume() {
      userUnlocked = true;
      if (isMusicMuted() || suspended) {
        applyMixTargets(0.15);
        return false;
      }
      const c = ensureGraph();
      if (!c) return false;
      if (c.state === "suspended") {
        try { c.resume().catch(() => {}); } catch (_e) {}
      }
      const now = c.currentTime;
      if (nextPadAt <= now) nextPadAt = now + 0.25;
      if (nextPhraseAt <= now) nextPhraseAt = now + 1.0;
      if (nextDetailAt <= now) nextDetailAt = now + 4.5;
      applyMixTargets(1.4);
      startScheduler();
      if (!activeAirLayer) {
        startAirLayer(BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale, 2.0);
      }
      return true;
    }

    function installUnlockListeners() {
      if (typeof window === "undefined") return;
      const onGesture = () => {
        if (!userUnlocked) {
          unlockAndResume();
        } else if (!isMusicMuted() && !suspended && ac && ac.state === "suspended") {
          try { ac.resume().catch(() => {}); } catch (_e) {}
        }
      };
      ["pointerdown", "touchstart", "keydown"].forEach((ev) => {
        window.addEventListener(ev, onGesture, { capture: true, passive: true });
      });
    }

    function setCinematicActive(flag) {
      cinematicActive = Boolean(flag);
      applyMixTargets(cinematicActive ? 0.14 : 0.75);
    }

    function setExternalFrameActive(flag) {
      externalFrameActive = Boolean(flag);
      applyMixTargets(0.25);
    }

    function suspend() {
      suspended = true;
      applyMixTargets(0.08);
      stopAirLayer(0.25);
      stopScheduler();
    }

    function resume() {
      suspended = false;
      if (!isMusicMuted() && userUnlocked) {
        const c = ensureGraph();
        if (c && c.state === "suspended") {
          try { c.resume().catch(() => {}); } catch (_e) {}
        }
        const now = c ? c.currentTime : 0;
        nextPadAt = now + 0.4;
        nextPhraseAt = now + 1.1;
        nextDetailAt = now + 5.0;
        applyMixTargets(0.8);
        startScheduler();
      }
    }

    // Abonnements aux événements du jeu (Host v2)
    if (onHostEvent) {
      onHostEvent("audio:music_mute_changed", ({ muted }) => {
        if (muted) {
          applyMixTargets(0.10);
          stopAirLayer(0.35);
          stopScheduler();
        } else {
          unlockAndResume();
        }
      });

      onHostEvent("audio:duck_changed", () => applyMixTargets(0.22));

      onHostEvent("biome:changed", (payload) => {
        const bid = payload && payload.biomeId ? payload.biomeId : getActiveBiomeId();
        syncBiome(bid, { playArrivalAccent: true });
      });

      onHostEvent("ship:flight_ended", (payload) => {
        const bid = payload && payload.biomeId ? payload.biomeId : getActiveBiomeId();
        syncBiome(bid, { playArrivalAccent: true });
      });

      onHostEvent("ship:pilot_started", () => triggerAccent("ship_takeoff"));
      onHostEvent("ship:pilot_stopped", () => triggerAccent("ship_land"));

      onHostEvent("ship:entered", () => {
        insideShip = true;
        applyMixTargets(0.35);
        triggerAccent("ship_enter");
      });

      onHostEvent("ship:exited", () => {
        insideShip = false;
        applyMixTargets(0.35);
        triggerAccent("ship_exit");
      });

      onHostEvent("anchor_discovered", () => triggerAccent("anchor_discovered"));

      onHostEvent("element:crafted", (payload) => {
        if (payload && payload.isNew) triggerAccent("craft_new");
      });

      onHostEvent("recipe:unlocked", (payload) => {
        if (payload && payload.isNew) triggerAccent("craft_new");
      });

      onHostEvent("quest:completed", () => triggerAccent("quest_complete"));
      onHostEvent("reward:level_up", () => triggerAccent("level_up"));
      onHostEvent("biome:unlocked", () => triggerAccent("unlock_horizon"));
      onHostEvent("extension:unlocked", () => triggerAccent("unlock_horizon"));

      onHostEvent("dialogue:started", () => {
        dialogueActive = true;
        applyMixTargets(0.30);
        triggerAccent("dialogue_start");
      });

      onHostEvent("dialogue:ended", () => {
        dialogueActive = false;
        applyMixTargets(0.45);
        triggerAccent("dialogue_end");
      });

      onHostEvent("minigd:result", (payload) => {
        if (!payload) return;
        triggerAccent(payload.won ? "minigd_win" : "minigd_lose");
      });

      onHostEvent("campaign:pivot_boite_noire", () => triggerAccent("pivot_mystery"));
      onHostEvent("actor:killed", () => triggerAccent("combat_resolve"));
    }

    currentProfileId = resolveProfileId(getActiveBiomeId(), getActiveBiome());
    installUnlockListeners();

    return {
      syncBiome,
      triggerAccent,
      unlockAndResume,
      setCinematicActive,
      setExternalFrameActive,
      suspend,
      resume,
      getCurrentProfileId: () => currentProfileId,
      getProfile: (id) => BIOME_PROFILES[resolveProfileId(id, null)] || null,
    };
  }

  window.AssemblageRuntime.BiomeAudioMeta = {
    BIOME_PROFILES,
    BIOME_ALIASES,
    THEME_FALLBACKS,
    ACCENT_KINDS,
    resolveProfileId,
  };
  window.AssemblageRuntime.createBiomeAudio = createBiomeAudio;
})();
