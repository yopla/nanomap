// Moteur d'ambiance sonore procédurale Sci-Fi par biome + transitions + mode pression mini-jeu (WebAudio).
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function midiToHz(midi) {
    return 440 * Math.pow(2, (Number(midi) - 69) / 12);
  }

  // Profils musicaux et atmosphériques Sci-Fi distincts pour les 16 biomes + alias/fallbacks
  const BIOME_PROFILES = {
    plaine_astrale: {
      id: "plaine_astrale",
      label: "Plaines Astrales",
      rootMidi: 65, // F4 — F Lydian cosmique
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 11, 14],
        [2, 9, 14, 18],
        [4, 11, 16, 19],
        [-5, 2, 7, 11],
      ],
      primaryVoice: "crystalPulse",
      secondaryVoice: "nebulaVox",
      pulseSec: 1.50,
      restChance: 0.48,
      padIntervalSec: [6.2, 9.2],
      padAttack: 2.3,
      padRelease: 4.5,
      padCutoff: 1320,
      padRes: 1.8,
      padGain: 0.060,
      airType: "bandpass",
      airFreq: 460,
      airQ: 1.1,
      airLfoHz: 0.08,
      airLfoDepth: 180,
      airGain: 0.020,
      reverbWet: 0.50,
      detailKind: "astral_spores",
      detailIntervalSec: [8.5, 14.0],
      octaveShift: 0,
    },

    caldeira_magma: {
      id: "caldeira_magma",
      label: "Lave Volcanique",
      rootMidi: 50, // D3 — D Phrygian/Mixolydian plasma chaud
      scale: [0, 1, 4, 5, 7, 9, 10],
      chords: [
        [0, 7, 14, 17],
        [1, 7, 12, 16],
        [5, 12, 16, 19],
        [0, 4, 7, 14],
      ],
      primaryVoice: "synthPluck",
      secondaryVoice: "laserChime",
      pulseSec: 1.32,
      restChance: 0.46,
      padIntervalSec: [5.8, 8.6],
      padAttack: 2.0,
      padRelease: 4.0,
      padCutoff: 920,
      padRes: 2.4,
      padGain: 0.062,
      airType: "lowpass",
      airFreq: 230,
      airQ: 1.0,
      airLfoHz: 0.075,
      airLfoDepth: 90,
      airGain: 0.032,
      reverbWet: 0.38,
      detailKind: "magma_bubbles",
      detailIntervalSec: [7.0, 12.5],
      octaveShift: 12,
    },

    toundra_glaciaire: {
      id: "toundra_glaciaire",
      label: "Toundra Glaciaire",
      rootMidi: 63, // Eb4 — Eb Lydian cristallin cryo
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 14, 19],
        [6, 11, 14, 21],
        [2, 9, 14, 18],
        [-5, 4, 11, 16],
      ],
      primaryVoice: "glassBell",
      secondaryVoice: "nebulaVox",
      pulseSec: 1.70,
      restChance: 0.54,
      padIntervalSec: [7.0, 10.4],
      padAttack: 2.8,
      padRelease: 5.2,
      padCutoff: 1650,
      padRes: 2.0,
      padGain: 0.052,
      airType: "bandpass",
      airFreq: 1040,
      airQ: 1.7,
      airLfoHz: 0.11,
      airLfoDepth: 380,
      airGain: 0.022,
      reverbWet: 0.58,
      detailKind: "frost_shimmer",
      detailIntervalSec: [8.0, 14.0],
      octaveShift: 12,
    },

    jungle_fongique: {
      id: "jungle_fongique",
      label: "Jungle Fongique",
      rootMidi: 55, // G3 — G Dorian bioluminescent
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 10, 14],
        [5, 12, 17, 21],
        [-2, 5, 9, 14],
        [3, 10, 14, 19],
      ],
      primaryVoice: "kalimba",
      secondaryVoice: "waterDrop",
      pulseSec: 1.26,
      restChance: 0.45,
      padIntervalSec: [6.0, 8.8],
      padAttack: 2.2,
      padRelease: 4.2,
      padCutoff: 1040,
      padRes: 2.1,
      padGain: 0.056,
      airType: "bandpass",
      airFreq: 350,
      airQ: 1.25,
      airLfoHz: 0.065,
      airLfoDepth: 125,
      airGain: 0.024,
      reverbWet: 0.50,
      detailKind: "fongic_spores",
      detailIntervalSec: [6.8, 12.0],
      octaveShift: 12,
    },

    desert_ionique: {
      id: "desert_ionique",
      label: "Désert Ionique",
      rootMidi: 57, // A3 — A Mixolydian électrostatique
      scale: [0, 2, 4, 7, 9, 10, 14],
      chords: [
        [0, 7, 14, 16],
        [-2, 5, 12, 16],
        [4, 9, 16, 21],
        [0, 7, 10, 14],
      ],
      primaryVoice: "laserChime",
      secondaryVoice: "kotoPluck",
      pulseSec: 1.44,
      restChance: 0.52,
      padIntervalSec: [6.6, 10.0],
      padAttack: 2.4,
      padRelease: 4.6,
      padCutoff: 1280,
      padRes: 2.2,
      padGain: 0.052,
      airType: "bandpass",
      airFreq: 740,
      airQ: 1.6,
      airLfoHz: 0.13,
      airLfoDepth: 310,
      airGain: 0.025,
      reverbWet: 0.46,
      detailKind: "ionic_sparks",
      detailIntervalSec: [7.5, 13.5],
      octaveShift: 12,
    },

    archipel_corallien: {
      id: "archipel_corallien",
      label: "Esplanade",
      rootMidi: 60, // C4 — C Majeur 9 néon-arcade aérien
      scale: [0, 2, 4, 7, 9, 11, 14],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 19],
        [9, 16, 19, 23],
        [7, 14, 19, 21],
      ],
      primaryVoice: "rhodes",
      secondaryVoice: "crystalPulse",
      pulseSec: 1.22,
      restChance: 0.46,
      padIntervalSec: [5.6, 8.4],
      padAttack: 1.9,
      padRelease: 3.8,
      padCutoff: 1480,
      padRes: 1.6,
      padGain: 0.055,
      airType: "bandpass",
      airFreq: 560,
      airQ: 0.95,
      airLfoHz: 0.09,
      airLfoDepth: 200,
      airGain: 0.017,
      reverbWet: 0.40,
      detailKind: "arcade_breeze",
      detailIntervalSec: [8.0, 13.5],
      octaveShift: 0,
    },

    marais: {
      id: "marais",
      label: "Les Marais",
      rootMidi: 52, // E3 — E Dorian bio-lagunaire
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 10, 14],
        [5, 12, 14, 19],
        [3, 10, 14, 17],
        [-2, 5, 9, 14],
      ],
      primaryVoice: "waterDrop",
      secondaryVoice: "synthPluck",
      pulseSec: 1.40,
      restChance: 0.50,
      padIntervalSec: [6.2, 9.2],
      padAttack: 2.3,
      padRelease: 4.4,
      padCutoff: 960,
      padRes: 2.0,
      padGain: 0.055,
      airType: "lowpass",
      airFreq: 320,
      airQ: 1.0,
      airLfoHz: 0.06,
      airLfoDepth: 100,
      airGain: 0.022,
      reverbWet: 0.52,
      detailKind: "lagoon_ripples",
      detailIntervalSec: [6.8, 12.0],
      octaveShift: 12,
    },

    cratere_helldive: {
      id: "cratere_helldive",
      label: "Cratère",
      rootMidi: 48, // C3 — C Dorian orbital tactique
      scale: [0, 2, 3, 7, 9, 10, 14],
      chords: [
        [0, 7, 14, 19],
        [-2, 5, 12, 17],
        [3, 10, 15, 19],
        [-5, 2, 7, 14],
      ],
      primaryVoice: "softBrass",
      secondaryVoice: "telemetryPing",
      pulseSec: 1.52,
      restChance: 0.52,
      padIntervalSec: [6.5, 9.6],
      padAttack: 2.3,
      padRelease: 4.5,
      padCutoff: 1120,
      padRes: 2.1,
      padGain: 0.058,
      airType: "bandpass",
      airFreq: 500,
      airQ: 1.2,
      airLfoHz: 0.095,
      airLfoDepth: 190,
      airGain: 0.026,
      reverbWet: 0.50,
      detailKind: "meteor_beacon",
      detailIntervalSec: [8.0, 14.5],
      octaveShift: 12,
    },

    jurassik_decale: {
      id: "jurassik_decale",
      label: "Dino Capture",
      rootMidi: 67, // G4 — G Majeur Pentatonique rétro-futuriste
      scale: [0, 2, 4, 7, 9, 11, 14],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 21],
        [2, 9, 14, 19],
        [7, 14, 18, 21],
      ],
      primaryVoice: "marimba",
      secondaryVoice: "crystalPulse",
      pulseSec: 1.20,
      restChance: 0.45,
      padIntervalSec: [5.6, 8.4],
      padAttack: 1.8,
      padRelease: 3.7,
      padCutoff: 1320,
      padRes: 1.5,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 540,
      airQ: 0.9,
      airLfoHz: 0.08,
      airLfoDepth: 160,
      airGain: 0.018,
      reverbWet: 0.40,
      detailKind: "valley_breeze",
      detailIntervalSec: [7.8, 13.0],
      octaveShift: 0,
    },

    epave_glitch: {
      id: "epave_glitch",
      label: "Archipel des Épaves",
      rootMidi: 54, // F#3 — F# Mineur 9 épave lunaire
      scale: [0, 2, 3, 7, 9, 11, 14],
      chords: [
        [0, 7, 14, 15],
        [-3, 4, 11, 16],
        [5, 12, 16, 19],
        [2, 9, 14, 18],
      ],
      primaryVoice: "telemetryPing",
      secondaryVoice: "rhodes",
      pulseSec: 1.66,
      restChance: 0.55,
      padIntervalSec: [6.8, 10.2],
      padAttack: 2.6,
      padRelease: 4.8,
      padCutoff: 1200,
      padRes: 2.3,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 660,
      airQ: 1.5,
      airLfoHz: 0.085,
      airLfoDepth: 260,
      airGain: 0.021,
      reverbWet: 0.56,
      detailKind: "sonar_glitch",
      detailIntervalSec: [7.8, 14.0],
      octaveShift: 12,
    },

    astropark: {
      id: "astropark",
      label: "AstroPark",
      rootMidi: 58, // Bb3 — Bb Majeur valse cosmique
      scale: [0, 2, 4, 5, 7, 9, 11],
      chords: [
        [0, 7, 11, 14],
        [5, 12, 16, 19],
        [9, 14, 19, 23],
        [7, 14, 17, 21],
      ],
      primaryVoice: "toyBox",
      secondaryVoice: "crystalPulse",
      pulseSec: 1.18,
      restChance: 0.44,
      padIntervalSec: [5.6, 8.2],
      padAttack: 1.9,
      padRelease: 3.9,
      padCutoff: 1420,
      padRes: 1.6,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 520,
      airQ: 0.9,
      airLfoHz: 0.075,
      airLfoDepth: 150,
      airGain: 0.015,
      reverbWet: 0.46,
      detailKind: "lantern_waltz",
      detailIntervalSec: [7.5, 12.5],
      octaveShift: 12,
      waltzSwing: true,
    },

    donjon_folklore: {
      id: "donjon_folklore",
      label: "La mine",
      rootMidi: 50, // D3 — D Dorian caverne techno-folklore
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 12, 14],
        [3, 10, 14, 19],
        [-2, 5, 12, 16],
        [0, 5, 10, 14],
      ],
      primaryVoice: "glassBell",
      secondaryVoice: "telemetryPing",
      pulseSec: 1.64,
      restChance: 0.56,
      padIntervalSec: [7.2, 10.6],
      padAttack: 2.7,
      padRelease: 5.2,
      padCutoff: 980,
      padRes: 2.0,
      padGain: 0.052,
      airType: "lowpass",
      airFreq: 280,
      airQ: 1.25,
      airLfoHz: 0.06,
      airLfoDepth: 105,
      airGain: 0.024,
      reverbWet: 0.62,
      detailKind: "geode_echo",
      detailIntervalSec: [8.0, 14.5],
      octaveShift: 12,
    },

    titanosaure_ftl: {
      id: "titanosaure_ftl",
      label: "Titanosaure FTL",
      rootMidi: 49, // Db3 — Db Lydian odyssée FTL
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 14, 19],
        [4, 11, 16, 23],
        [2, 9, 14, 18],
        [-5, 2, 7, 11],
      ],
      primaryVoice: "nebulaVox",
      secondaryVoice: "crystalPulse",
      pulseSec: 1.76,
      restChance: 0.55,
      padIntervalSec: [7.4, 10.8],
      padAttack: 3.0,
      padRelease: 5.4,
      padCutoff: 1180,
      padRes: 2.2,
      padGain: 0.060,
      airType: "bandpass",
      airFreq: 400,
      airQ: 1.15,
      airLfoHz: 0.055,
      airLfoDepth: 140,
      airGain: 0.025,
      reverbWet: 0.60,
      detailKind: "nebula_pulse",
      detailIntervalSec: [8.5, 15.0],
      octaveShift: 12,
    },

    jurassik_tactics: {
      id: "jurassik_tactics",
      label: "Jurassik Tactics",
      rootMidi: 57, // A3 — A Dorian holographique ambré
      scale: [0, 2, 3, 5, 7, 9, 10],
      chords: [
        [0, 7, 14, 15],
        [5, 12, 16, 19],
        [3, 10, 14, 19],
        [-2, 5, 9, 14],
      ],
      primaryVoice: "kotoPluck",
      secondaryVoice: "softBrass",
      pulseSec: 1.48,
      restChance: 0.52,
      padIntervalSec: [6.4, 9.6],
      padAttack: 2.3,
      padRelease: 4.5,
      padCutoff: 1100,
      padRes: 1.9,
      padGain: 0.054,
      airType: "bandpass",
      airFreq: 470,
      airQ: 1.05,
      airLfoHz: 0.075,
      airLfoDepth: 155,
      airGain: 0.019,
      reverbWet: 0.46,
      detailKind: "amber_chimes",
      detailIntervalSec: [8.5, 14.5],
      octaveShift: 12,
    },

    dump: {
      id: "dump",
      label: "Bric-Broc",
      rootMidi: 64, // E4 — E Majeur Pentatonique gadgets orbitaux
      scale: [0, 2, 4, 7, 9, 12, 14],
      chords: [
        [0, 7, 14, 16],
        [5, 12, 16, 19],
        [9, 16, 19, 21],
        [7, 14, 16, 19],
      ],
      primaryVoice: "laserChime",
      secondaryVoice: "toyBox",
      pulseSec: 1.24,
      restChance: 0.46,
      padIntervalSec: [5.6, 8.4],
      padAttack: 1.8,
      padRelease: 3.6,
      padCutoff: 1400,
      padRes: 1.7,
      padGain: 0.050,
      airType: "bandpass",
      airFreq: 610,
      airQ: 1.0,
      airLfoHz: 0.10,
      airLfoDepth: 220,
      airGain: 0.016,
      reverbWet: 0.42,
      detailKind: "toy_spring",
      detailIntervalSec: [7.2, 12.5],
      octaveShift: 0,
    },

    monde_integre: {
      id: "monde_integre",
      label: "Planète",
      rootMidi: 60, // C4 — C Lydian horizon orbital
      scale: [0, 2, 4, 6, 7, 9, 11],
      chords: [
        [0, 7, 11, 14],
        [2, 9, 14, 18],
        [7, 14, 19, 23],
        [5, 12, 16, 21],
      ],
      primaryVoice: "crystalPulse",
      secondaryVoice: "harp",
      pulseSec: 1.48,
      restChance: 0.50,
      padIntervalSec: [6.4, 9.4],
      padAttack: 2.4,
      padRelease: 4.5,
      padCutoff: 1300,
      padRes: 1.8,
      padGain: 0.056,
      airType: "bandpass",
      airFreq: 500,
      airQ: 1.05,
      airLfoHz: 0.08,
      airLfoDepth: 175,
      airGain: 0.020,
      reverbWet: 0.50,
      detailKind: "astral_spores",
      detailIntervalSec: [8.5, 14.5],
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
    "flight_takeoff",
    "flight_transit",
    "flight_landing",
    "volcano_alert",
    "first_discovery",
    "quest_step",
    "craft_fail",
    "extension_reveal",
    "ship_boost",
    "orbital_drop",
    "tactical_alert",
    "extraction_swell",
    "objective_complete",
    "encounter_alert",
    "capture_tension",
    "capture_success",
    "ko_down",
    "ftl_jump",
    "tactical_crit",
  ];

  const MOOD_IDS = ["ambient", "pizzicato", "scifi"];
  const MOOD_LABELS = {
    ambient: "Ambiance étrange",
    pizzicato: "Pizzicato espiègle",
    scifi: "Signature Sci-Fi",
  };
  const MOOD_DURATION_RANGE_SEC = {
    ambient: [72, 105],
    pizzicato: [78, 112],
    scifi: [82, 118],
  };
  const FIRST_MOOD_DURATION_RANGE_SEC = [65, 90];

  // Profils mélodico-rythmiques "Pizzicato espiègle" : mystérieux, sautillants et enjoués pour chaque biome
  const BIOME_PIZZICATO_PROFILES = {
    plaine_astrale: {
      bpm: 108,
      stepsPerBar: 16,
      swing: 0.14,
      rootMidi: 65,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 2, 7, -3],
      bassPattern: [0, null, null, 4, null, null, 2, null, 0, null, null, 4, null, 5, null, 4],
      melodyA: [
        { d: 4, acc: true }, null, 5, null, { d: 3, grace: -1 }, null, 4, null,
        { d: 6, acc: true }, null, 4, null, 2, null, { d: 1, grace: 1 }, null,
      ],
      melodyB: [
        { d: 7, acc: true, oct: 12 }, null, 6, 4, null, { d: 3, grace: -1 }, 4, null,
        { d: 5, acc: true }, null, 4, 2, null, 3, 4, null,
      ],
      counterPattern: [null, null, null, null, 7, null, null, null, null, null, null, null, 9, null, 7, null],
      counterVoice: "celesta",
      percStyle: "shaker_tiptoe",
      mysteryChromatic: 0.30,
      airScale: 0.40,
      reverbWet: 0.34,
    },
    caldeira_magma: {
      bpm: 118,
      stepsPerBar: 16,
      swing: 0.10,
      rootMidi: 50,
      scale: [0, 1, 4, 5, 7, 8, 10],
      chordRoots: [0, 1, 5, 0],
      bassPattern: [0, null, 4, null, 0, null, 3, null, 0, null, 4, null, 1, null, 4, null],
      melodyA: [
        { d: 0, acc: true }, null, 1, 4, null, { d: 5, grace: -1 }, 4, null,
        { d: 6, acc: true }, null, 4, 1, null, 4, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 6, null, { d: 4, grace: 1 }, 5, 4, null,
        { d: 3, acc: true }, null, 1, 4, null, 1, 0, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, null, null, null, null, 8, null, null, 7, null],
      counterVoice: "marimba",
      percStyle: "tribal_tap",
      mysteryChromatic: 0.34,
      airScale: 0.38,
      reverbWet: 0.30,
    },
    toundra_glaciaire: {
      bpm: 102,
      stepsPerBar: 12,
      swing: 0.12,
      rootMidi: 63,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 6, 2, -5],
      bassPattern: [0, null, 4, null, 2, null, 0, null, 4, null, 3, null],
      melodyA: [
        { d: 4, acc: true }, null, { d: 6, grace: -1 }, null, 4, null,
        { d: 7, acc: true }, null, 5, null, 3, null,
      ],
      melodyB: [
        { d: 8, acc: true }, null, 7, 6, null, 4,
        { d: 5, acc: true }, null, 3, null, { d: 4, grace: -1 }, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, null, null, 9, null, null],
      counterVoice: "glassBell",
      percStyle: "crystal_tick",
      mysteryChromatic: 0.28,
      airScale: 0.42,
      reverbWet: 0.40,
    },
    jungle_fongique: {
      bpm: 112,
      stepsPerBar: 16,
      swing: 0.18,
      rootMidi: 55,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 5, -2, 3],
      bassPattern: [0, null, null, 4, null, 2, 0, null, 0, null, null, 4, null, 5, 3, null],
      melodyA: [
        { d: 2, acc: true }, null, 4, { d: 5, grace: -1 }, null, 4, 2, null,
        { d: 6, acc: true }, null, 4, 3, null, 2, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 5, 6, null, { d: 4, grace: 1 }, 5, null,
        { d: 3, acc: true }, null, 2, 4, null, 3, 1, null,
      ],
      counterPattern: [null, null, 7, null, null, null, null, 9, null, null, null, null, 7, null, null, null],
      counterVoice: "kalimba",
      percStyle: "woodblock",
      mysteryChromatic: 0.32,
      airScale: 0.38,
      reverbWet: 0.35,
    },
    desert_ionique: {
      bpm: 114,
      stepsPerBar: 16,
      swing: 0.12,
      rootMidi: 57,
      scale: [0, 1, 4, 5, 7, 9, 10],
      chordRoots: [0, -2, 4, 0],
      bassPattern: [0, null, 4, null, 0, null, 4, 2, 0, null, 4, null, 5, null, 4, null],
      melodyA: [
        { d: 4, acc: true }, null, 3, { d: 2, grace: 1 }, null, 1, 0, null,
        { d: 4, acc: true }, 5, null, 4, { d: 2, grace: -1 }, null, 1, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 5, 4, null, 6, 4, null,
        { d: 2, acc: true }, null, 3, 1, null, 2, 0, null,
      ],
      counterPattern: [null, null, null, null, 7, null, null, 8, null, null, null, null, 7, null, null, null],
      counterVoice: "kotoPluck",
      percStyle: "spark_snap",
      mysteryChromatic: 0.38,
      airScale: 0.36,
      reverbWet: 0.32,
    },
    archipel_corallien: {
      bpm: 122,
      stepsPerBar: 16,
      swing: 0.16,
      rootMidi: 60,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 5, 9, 7],
      bassPattern: [0, null, 4, null, 2, null, 4, null, 0, null, 4, null, 5, null, 4, null],
      melodyA: [
        { d: 4, acc: true }, null, 6, null, { d: 7, grace: -1 }, 5, 4, null,
        { d: 2, acc: true }, null, 4, 5, null, 3, 2, null,
      ],
      melodyB: [
        { d: 7, acc: true }, 9, null, 7, { d: 6, grace: -1 }, null, 4, null,
        { d: 5, acc: true }, null, 4, 2, null, 4, 0, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, 11, null, null, null, null, 9, null, null, null],
      counterVoice: "rhodes",
      percStyle: "bubble_pop",
      mysteryChromatic: 0.24,
      airScale: 0.38,
      reverbWet: 0.30,
    },
    marais: {
      bpm: 96,
      stepsPerBar: 16,
      swing: 0.20,
      rootMidi: 52,
      scale: [0, 2, 3, 5, 7, 8, 11],
      chordRoots: [0, 5, 3, -2],
      bassPattern: [0, null, null, 4, null, null, 3, null, 0, null, null, 4, null, 2, null, null],
      melodyA: [
        { d: 0, acc: true }, null, 2, { d: 3, grace: -1 }, null, 4, null, 6,
        { d: 4, acc: true }, null, 3, null, { d: 2, grace: 1 }, 0, null, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 6, null, 4, 3, null, 4,
        { d: 5, acc: true }, null, 3, 2, null, { d: 1, grace: 1 }, 0, null,
      ],
      counterPattern: [null, null, null, null, null, 7, null, null, null, null, null, 9, null, null, 7, null],
      counterVoice: "waterDrop",
      percStyle: "bubble_pop",
      mysteryChromatic: 0.36,
      airScale: 0.42,
      reverbWet: 0.38,
    },
    cratere_helldive: {
      bpm: 116,
      stepsPerBar: 16,
      swing: 0.08,
      rootMidi: 48,
      scale: [0, 2, 3, 6, 7, 9, 10],
      chordRoots: [0, -2, 3, -5],
      bassPattern: [0, null, 4, null, 0, null, 3, null, 0, null, 4, null, 5, null, 4, null],
      melodyA: [
        { d: 4, acc: true }, null, 3, 4, null, { d: 6, grace: -1 }, 4, null,
        { d: 2, acc: true }, null, 3, 4, null, 1, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 6, 4, null, 5, 3, null,
        { d: 4, acc: true }, null, 3, 2, null, 0, 4, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, null, null, null, null, 7, null, null, 9, null],
      counterVoice: "pizzSpark",
      percStyle: "sonar_rim",
      mysteryChromatic: 0.34,
      airScale: 0.36,
      reverbWet: 0.32,
    },
    jurassik_decale: {
      bpm: 124,
      stepsPerBar: 16,
      swing: 0.16,
      rootMidi: 67,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 5, 2, 7],
      bassPattern: [0, null, 4, null, 2, null, 4, null, 0, null, 4, null, 5, null, 4, null],
      melodyA: [
        { d: 0, acc: true }, 2, null, 4, { d: 5, grace: -1 }, null, 4, 2,
        { d: 6, acc: true }, null, 4, null, 3, 4, 2, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 5, 4, 6, null, 4, 2,
        { d: 4, acc: true }, 5, null, 3, 2, null, 0, null,
      ],
      counterPattern: [null, null, 7, null, null, null, 9, null, null, null, 7, null, null, null, null, null],
      counterVoice: "marimba",
      percStyle: "woodblock",
      mysteryChromatic: 0.24,
      airScale: 0.36,
      reverbWet: 0.28,
    },
    epave_glitch: {
      bpm: 100,
      stepsPerBar: 16,
      swing: 0.11,
      rootMidi: 54,
      scale: [0, 2, 3, 6, 7, 8, 11],
      chordRoots: [0, -3, 5, 2],
      bassPattern: [0, null, null, 4, null, 0, null, null, 0, null, null, 4, null, 3, null, null],
      melodyA: [
        { d: 4, acc: true }, null, 3, null, { d: 6, grace: -1 }, null, 4, null,
        null, { d: 5, acc: true }, 4, null, { d: 2, grace: 1 }, null, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, null, 6, 4, null, 3, null,
        { d: 5, acc: true }, null, 4, null, 2, 1, null, 0,
      ],
      counterPattern: [null, null, null, null, 8, null, null, null, null, null, null, 7, null, null, 9, null],
      counterVoice: "crystalPulse",
      percStyle: "clockwork",
      mysteryChromatic: 0.42,
      airScale: 0.40,
      reverbWet: 0.38,
    },
    astropark: {
      bpm: 120,
      stepsPerBar: 12,
      swing: 0.08,
      rootMidi: 58,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 5, 9, 7],
      bassPattern: [0, null, null, 4, null, 4, 0, null, null, 2, null, 4],
      melodyA: [
        { d: 4, acc: true }, null, 5, { d: 6, grace: -1 }, null, 4,
        { d: 7, acc: true }, null, 5, 4, null, 2,
      ],
      melodyB: [
        { d: 9, acc: true }, null, 7, 6, null, 4,
        { d: 5, acc: true }, null, 4, 2, null, 0,
      ],
      counterPattern: [null, null, 7, null, null, 9, null, null, 7, null, null, null],
      counterVoice: "toyBox",
      percStyle: "waltz_brush",
      mysteryChromatic: 0.28,
      airScale: 0.36,
      reverbWet: 0.34,
    },
    donjon_folklore: {
      bpm: 98,
      stepsPerBar: 16,
      swing: 0.14,
      rootMidi: 50,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 3, -2, 0],
      bassPattern: [0, null, null, 4, null, 2, null, null, 0, null, null, 4, null, 5, null, null],
      melodyA: [
        { d: 0, acc: true }, null, 2, 3, null, { d: 4, grace: -1 }, 2, null,
        { d: 6, acc: true }, null, 4, null, 3, 2, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 5, 4, null, 6, 4, null,
        { d: 3, acc: true }, null, 4, 2, null, 1, 0, null,
      ],
      counterPattern: [null, null, null, null, 7, null, null, null, null, null, null, 9, null, null, 7, null],
      counterVoice: "glassBell",
      percStyle: "cave_tap",
      mysteryChromatic: 0.35,
      airScale: 0.42,
      reverbWet: 0.42,
    },
    titanosaure_ftl: {
      bpm: 94,
      stepsPerBar: 12,
      swing: 0.06,
      rootMidi: 49,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 4, 2, -5],
      bassPattern: [0, null, 4, null, 2, null, 0, null, 4, null, 5, null],
      melodyA: [
        { d: 4, acc: true }, null, 6, null, { d: 7, grace: -1 }, null,
        { d: 5, acc: true }, null, 4, null, 2, null,
      ],
      melodyB: [
        { d: 8, acc: true }, null, 7, null, 6, 4,
        { d: 5, acc: true }, null, 3, 4, null, 2,
      ],
      counterPattern: [null, null, null, 7, null, null, null, null, null, 11, null, null],
      counterVoice: "crystalPulse",
      percStyle: "sonar_rim",
      mysteryChromatic: 0.26,
      airScale: 0.44,
      reverbWet: 0.40,
    },
    jurassik_tactics: {
      bpm: 110,
      stepsPerBar: 16,
      swing: 0.12,
      rootMidi: 57,
      scale: [0, 2, 3, 6, 7, 9, 10],
      chordRoots: [0, 5, 3, -2],
      bassPattern: [0, null, 4, null, 0, null, 2, null, 0, null, 4, null, 3, null, 4, null],
      melodyA: [
        { d: 4, acc: true }, null, 3, 2, null, { d: 4, grace: 1 }, 6, null,
        { d: 5, acc: true }, null, 4, 3, null, 2, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, null, 6, 4, null, 3, 4, null,
        { d: 5, acc: true }, null, 4, 2, null, 3, 0, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, 9, null, null, null, 7, null, null, null, null],
      counterVoice: "kotoPluck",
      percStyle: "clockwork",
      mysteryChromatic: 0.36,
      airScale: 0.38,
      reverbWet: 0.32,
    },
    dump: {
      bpm: 120,
      stepsPerBar: 16,
      swing: 0.18,
      rootMidi: 64,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 5, 9, 7],
      bassPattern: [0, null, null, 4, null, 2, null, 4, 0, null, null, 4, null, 5, 4, null],
      melodyA: [
        { d: 0, acc: true }, null, 4, { d: 3, grace: -1 }, null, 4, 2, null,
        { d: 5, acc: true }, null, 4, 3, null, 2, 0, null,
      ],
      melodyB: [
        { d: 7, acc: true }, 6, null, 4, { d: 5, grace: -1 }, null, 2, null,
        { d: 4, acc: true }, null, 3, 2, null, 4, 0, null,
      ],
      counterPattern: [null, null, 7, null, null, null, 9, null, null, null, null, null, 7, null, 9, null],
      counterVoice: "toyBox",
      percStyle: "clockwork",
      mysteryChromatic: 0.32,
      airScale: 0.36,
      reverbWet: 0.28,
    },
    monde_integre: {
      bpm: 106,
      stepsPerBar: 16,
      swing: 0.14,
      rootMidi: 60,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 2, 7, 5],
      bassPattern: [0, null, null, 4, null, 2, null, 4, 0, null, null, 4, null, 5, null, 4],
      melodyA: [
        { d: 4, acc: true }, null, 5, 6, null, { d: 4, grace: -1 }, 2, null,
        { d: 7, acc: true }, null, 5, null, 4, 3, 2, null,
      ],
      melodyB: [
        { d: 8, acc: true }, null, 7, 5, null, 6, 4, null,
        { d: 5, acc: true }, null, 4, 2, null, 3, 0, null,
      ],
      counterPattern: [null, null, null, 7, null, null, null, 9, null, null, null, null, 11, null, 7, null],
      counterVoice: "celesta",
      percStyle: "shaker_tiptoe",
      mysteryChromatic: 0.28,
      airScale: 0.40,
      reverbWet: 0.34,
    },
  };

  // Profils originaux et Sci-Fi très différenciés d'un biome à l'autre (16 archétypes uniques)
  const BIOME_SCIFI_PROFILES = {
    plaine_astrale: {
      archetype: "berlin_arp",
      styleLabel: "Polyrhythme Cosmique (Berlin-School)",
      bpm: 104,
      stepsPerBar: 16,
      swing: 0.0,
      rootMidi: 65,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 2, 4, -5],
      bassVoice: "synthPluck",
      arpVoice: "crystalPulse",
      leadVoice: "nebulaVox",
      bassPattern: [0, null, 0, null, 0, null, 4, null, 0, null, 0, null, 2, null, 4, null],
      arpSeq: [0, 2, 4, 6, 7, 4, 9],
      leadPattern: [4, null, null, null, null, null, 6, null, 7, null, null, null, null, null, 4, null],
      chordSteps: [0],
      drumPattern: { kick: [0, 8], hat: [2, 6, 10, 14] },
      airScale: 0.45,
      reverbWet: 0.48,
    },
    caldeira_magma: {
      archetype: "plasma_industrial",
      styleLabel: "Plasma Synthwave / Acid",
      bpm: 118,
      stepsPerBar: 16,
      swing: 0.0,
      rootMidi: 50,
      scale: [0, 1, 4, 5, 7, 9, 10],
      chordRoots: [0, 1, 5, 0],
      bassVoice: "acidBass",
      arpVoice: "synthPluck",
      leadVoice: "laserChime",
      bassPattern: [0, 0, 7, 0, 1, 0, 4, 0, 0, 0, 7, 0, 5, 4, 1, 0],
      arpSeq: [0, 4, 7, 8, 4, 1, 7, 5],
      leadPattern: [4, null, null, 5, null, null, 1, null, 7, null, null, null, 6, null, 4, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], metal: [6, 14] },
      airScale: 0.50,
      reverbWet: 0.34,
    },
    toundra_glaciaire: {
      archetype: "cryo_idmbells",
      styleLabel: "Cryo-IDM & Cloches en Phase",
      bpm: 94,
      stepsPerBar: 12,
      swing: 0.04,
      rootMidi: 63,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 6, 2, -5],
      bassVoice: "nebulaVox",
      arpVoice: "fmBell",
      leadVoice: "glassBell",
      bassPattern: [0, null, null, null, null, null, 4, null, null, null, null, null],
      arpSeq: [0, 4, 6, 7, 9],
      leadPattern: [7, null, null, 6, null, null, 4, null, null, 9, null, null],
      chordSteps: [0],
      drumPattern: { hat: [1, 4, 7, 10], glitch: [2, 5, 9, 11] },
      airScale: 0.60,
      reverbWet: 0.58,
    },
    jungle_fongique: {
      archetype: "bio_polyrhythm",
      styleLabel: "Bio-Dub Polyrhythmique",
      bpm: 100,
      stepsPerBar: 16,
      swing: 0.14,
      rootMidi: 55,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 5, -2, 3],
      bassVoice: "acidBass",
      arpVoice: "kalimba",
      leadVoice: "dubChord",
      bassPattern: [0, null, null, 0, null, null, 4, null, null, 2, null, null, 3, null, 4, null],
      arpSeq: [0, 2, 4, 5, 7, 4],
      leadPattern: [null, null, 4, null, null, null, null, null, null, null, 5, null, null, null, null, null],
      chordSteps: [2, 10],
      drumPattern: { kick: [0, 10], rim: [4, 12], pop: [3, 7, 15] },
      airScale: 0.45,
      reverbWet: 0.52,
    },
    desert_ionique: {
      archetype: "electro_mirage",
      styleLabel: "Mirage Électro-Acid",
      bpm: 112,
      stepsPerBar: 16,
      swing: 0.08,
      rootMidi: 57,
      scale: [0, 1, 4, 5, 7, 9, 10],
      chordRoots: [0, -2, 4, 0],
      bassVoice: "acidBass",
      arpVoice: "laserChime",
      leadVoice: "theremin",
      bassPattern: [0, null, 0, 7, 0, null, 4, null, 0, null, 1, 7, 4, null, 2, null],
      arpSeq: [0, 4, 7, 9, 4, 1, 7, 10],
      leadPattern: [4, null, null, null, 5, null, 4, null, 2, null, null, null, 1, null, 0, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 6, 8], snare: [4, 12], hat: [2, 5, 10, 14] },
      airScale: 0.52,
      reverbWet: 0.44,
    },
    archipel_corallien: {
      archetype: "vapor_arcade",
      styleLabel: "Néon Chiptune / Future Arcade",
      bpm: 122,
      stepsPerBar: 16,
      swing: 0.06,
      rootMidi: 60,
      scale: [0, 2, 4, 7, 9, 11, 14],
      chordRoots: [0, 5, 9, 7],
      bassVoice: "pulseSquare",
      arpVoice: "pulseSquare",
      leadVoice: "rhodes",
      bassPattern: [0, 7, 0, 7, 0, 7, 4, 7, 0, 7, 0, 7, 5, 7, 4, 7],
      arpSeq: [0, 2, 4, 7, 9, 7, 4, 2],
      leadPattern: [4, null, 5, null, 7, null, null, 9, null, 7, null, 5, 4, null, 2, null],
      chordSteps: [0, 6, 12],
      drumPattern: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
      airScale: 0.35,
      reverbWet: 0.38,
    },
    marais: {
      archetype: "hydro_downtempo",
      styleLabel: "Hydro-Downtempo Immergé",
      bpm: 86,
      stepsPerBar: 16,
      swing: 0.16,
      rootMidi: 52,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 5, 3, -2],
      bassVoice: "theremin",
      arpVoice: "waterDrop",
      leadVoice: "fmBell",
      bassPattern: [0, null, null, null, null, null, 3, null, 0, null, null, null, 2, null, null, null],
      arpSeq: [0, 2, 4, 6, 4, 3, 7, 5],
      leadPattern: [null, null, 4, null, null, null, 5, null, null, null, 3, null, null, null, 2, null],
      chordSteps: [0, 10],
      drumPattern: { kick: [0, 10], rim: [4, 12], pop: [2, 7, 11, 14] },
      airScale: 0.56,
      reverbWet: 0.54,
    },
    cratere_helldive: {
      archetype: "orbital_tactical",
      styleLabel: "Impulsion Orbitale Tactique",
      bpm: 124,
      stepsPerBar: 16,
      swing: 0.0,
      rootMidi: 48,
      scale: [0, 2, 3, 7, 9, 10, 14],
      chordRoots: [0, -2, 3, -5],
      bassVoice: "synthPluck",
      arpVoice: "telemetryPing",
      leadVoice: "softBrass",
      bassPattern: [0, 0, 4, 0, 0, 0, 3, 0, 0, 0, 4, 0, 5, 4, 3, 2],
      arpSeq: [7, 4, 7, 9, 4],
      leadPattern: [0, null, null, null, null, null, 3, null, 4, null, null, null, null, null, 2, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 4, 8, 12], rim: [4, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15] },
      airScale: 0.42,
      reverbWet: 0.40,
    },
    jurassik_decale: {
      archetype: "retro_safari_synth",
      styleLabel: "Safari Synth-Funk 80s",
      bpm: 116,
      stepsPerBar: 16,
      swing: 0.14,
      rootMidi: 67,
      scale: [0, 2, 4, 7, 9, 11, 14],
      chordRoots: [0, 5, 2, 7],
      bassVoice: "acidBass",
      arpVoice: "crystalPulse",
      leadVoice: "moogLead",
      bassPattern: [0, null, 0, 4, null, 2, 4, null, 0, null, 0, 5, null, 4, 2, null],
      arpSeq: [0, 4, 7, 5, 4, 2],
      leadPattern: [4, null, 5, 7, null, null, 4, null, 2, null, 4, null, 5, null, 4, null],
      chordSteps: [0, 6, 12],
      drumPattern: { kick: [0, 6, 8, 14], snare: [4, 12], bongo: [2, 3, 10, 11] },
      airScale: 0.35,
      reverbWet: 0.36,
    },
    epave_glitch: {
      archetype: "glitch_transmission",
      styleLabel: "Télémétrie Glitch / IDM Brisé",
      bpm: 98,
      stepsPerBar: 16,
      swing: 0.05,
      rootMidi: 54,
      scale: [0, 2, 3, 7, 9, 11, 14],
      chordRoots: [0, -3, 5, 2],
      bassVoice: "synthPluck",
      arpVoice: "telemetryPing",
      leadVoice: "holoStab",
      bassPattern: [0, null, null, 0, null, 4, null, null, null, 0, null, 3, null, null, 2, null],
      arpSeq: [0, 6, 3, 7, 9, 4, 2],
      leadPattern: [null, null, 4, null, null, null, null, 6, null, null, 3, null, null, 5, null, null],
      chordSteps: [0, 11],
      drumPattern: { kick: [0, 9], glitch: [2, 5, 7, 13, 15], hat: [4, 12] },
      glitchChance: 0.14,
      airScale: 0.48,
      reverbWet: 0.54,
    },
    astropark: {
      archetype: "cosmic_carousel",
      styleLabel: "Valse Zéro-G & Thérémine",
      bpm: 108,
      stepsPerBar: 12,
      swing: 0.04,
      rootMidi: 58,
      scale: [0, 2, 4, 5, 7, 9, 11],
      chordRoots: [0, 5, 9, 7],
      bassVoice: "synthPluck",
      arpVoice: "toyBox",
      leadVoice: "theremin",
      bassPattern: [0, null, null, null, 4, null, null, null, 2, null, null, null],
      arpSeq: [0, 4, 7, 9, 7, 4],
      leadPattern: [4, null, null, 6, null, null, 7, null, null, 5, null, null],
      chordSteps: [0, 4, 8],
      drumPattern: { kick: [0], brush: [4, 8, 10] },
      airScale: 0.36,
      reverbWet: 0.46,
    },
    donjon_folklore: {
      archetype: "cavern_synth_dungeon",
      styleLabel: "Donjon Techno-Folklore",
      bpm: 96,
      stepsPerBar: 16,
      swing: 0.0,
      rootMidi: 50,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 3, -2, 0],
      bassVoice: "softBrass",
      arpVoice: "cyberKoto",
      leadVoice: "glassBell",
      bassPattern: [0, null, null, null, 4, null, null, null, 0, null, null, null, 3, null, 2, null],
      arpSeq: [0, 3, 4, 7, 5, 4, 2, 0],
      leadPattern: [4, null, null, null, 6, null, 4, null, 3, null, null, null, 2, null, 0, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 8], metal: [4, 12], rim: [6, 14] },
      airScale: 0.48,
      reverbWet: 0.56,
    },
    titanosaure_ftl: {
      archetype: "ftl_odyssey",
      styleLabel: "Odyssée Hyperespace FTL",
      bpm: 90,
      stepsPerBar: 16,
      swing: 0.0,
      rootMidi: 49,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 4, 2, -5],
      bassVoice: "synthPluck",
      arpVoice: "telemetryPing",
      leadVoice: "moogLead",
      bassPattern: [0, 0, 0, 0, 4, 4, 4, 4, 2, 2, 2, 2, 4, 4, 5, 4],
      arpSeq: [0, 4, 6, 7, 11, 7],
      leadPattern: [4, null, null, null, null, null, 6, null, 7, null, null, null, 5, null, null, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14] },
      airScale: 0.52,
      reverbWet: 0.56,
    },
    jurassik_tactics: {
      archetype: "holo_chess",
      styleLabel: "Échiquier Holographique (5/4)",
      bpm: 106,
      stepsPerBar: 10,
      swing: 0.0,
      rootMidi: 57,
      scale: [0, 2, 3, 5, 7, 9, 10],
      chordRoots: [0, 5, 3, -2],
      bassVoice: "synthPluck",
      arpVoice: "cyberKoto",
      leadVoice: "holoStab",
      bassPattern: [0, null, 4, null, 0, null, 2, null, 4, null],
      arpSeq: [0, 2, 4, 6, 7, 4, 3],
      leadPattern: [4, null, null, 5, null, null, 3, null, 2, null],
      chordSteps: [0, 6],
      drumPattern: { kick: [0, 6], rim: [2, 4, 8], hat: [1, 3, 5, 7, 9] },
      airScale: 0.40,
      reverbWet: 0.44,
    },
    dump: {
      archetype: "scrapyard_electro",
      styleLabel: "Robot-Funk & Circuit-Bent",
      bpm: 114,
      stepsPerBar: 16,
      swing: 0.16,
      rootMidi: 64,
      scale: [0, 2, 4, 7, 9, 12, 14],
      chordRoots: [0, 5, 9, 7],
      bassVoice: "robotBoing",
      arpVoice: "pulseSquare",
      leadVoice: "toyBox",
      bassPattern: [0, null, 4, null, 0, 2, null, 4, 0, null, 5, null, 3, null, 4, null],
      arpSeq: [0, 4, 2, 7, 5, 4],
      leadPattern: [4, null, 2, null, 5, null, 4, null, 7, null, 4, null, 2, 3, 0, null],
      chordSteps: [0, 10],
      drumPattern: { kick: [0, 8], metal: [4, 12], rim: [3, 7, 11, 14] },
      airScale: 0.36,
      reverbWet: 0.36,
    },
    monde_integre: {
      archetype: "orbital_horizon",
      styleLabel: "Suite Planétaire Kaléidoscope",
      bpm: 102,
      stepsPerBar: 16,
      swing: 0.06,
      rootMidi: 60,
      scale: [0, 2, 4, 6, 7, 9, 11],
      chordRoots: [0, 2, 7, 5],
      bassVoice: "synthPluck",
      arpVoice: "fmBell",
      leadVoice: "moogLead",
      bassPattern: [0, null, 4, null, 0, null, 2, null, 0, null, 4, null, 5, null, 4, null],
      arpSeq: [0, 2, 4, 6, 7, 9, 7, 4],
      leadPattern: [4, null, null, 6, null, null, 7, null, null, 5, null, null, 4, null, 2, null],
      chordSteps: [0, 8],
      drumPattern: { kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14] },
      airScale: 0.44,
      reverbWet: 0.48,
    },
  };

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

  function buildImpulseResponse(ac, durationSec = 1.75, decay = 2.6) {
    const rate = ac.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = Math.pow(1 - u, decay) * Math.min(1, i / (rate * 0.024));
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
    const xf = Math.min(Math.floor(len * 0.12), Math.floor(rate * 0.35));
    const warmup = 512;
    const total = warmup + len + xf;
    const raw = new Float32Array(len + xf);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
      if (i >= warmup) {
        raw[i - warmup] = sample;
      }
    }
    const buf = ac.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    // Raccord de boucle sans couture : fondu à puissance égale de la queue [len..len+xf) dans la tête [0..xf)
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      data[i] = raw[i] * fadeIn + raw[len + i] * fadeOut;
    }
    for (let i = xf; i < len; i++) {
      data[i] = raw[i];
    }
    return buf;
  }

  function createBiomeAudio(deps = {}) {
    const hostAudio = deps.hostAudio || window.AssemblageRuntime.hostAudio || null;
    const onHostEvent = typeof deps.onHostEvent === "function" ? deps.onHostEvent : null;
    const emitHostEvent = typeof deps.emitHostEvent === "function" ? deps.emitHostEvent : null;
    const getActiveBiome = typeof deps.getActiveBiome === "function" ? deps.getActiveBiome : () => null;
    const getActiveBiomeId = typeof deps.getActiveBiomeId === "function" ? deps.getActiveBiomeId : () => "plaine_astrale";
    const getAlien = typeof deps.getAlien === "function" ? deps.getAlien : () => null;
    const getActiveBiomeGenerator = typeof deps.getActiveBiomeGenerator === "function" ? deps.getActiveBiomeGenerator : () => null;
    const getBiomeGeneratorEnv = typeof deps.getBiomeGeneratorEnv === "function" ? deps.getBiomeGeneratorEnv : () => null;
    const isIntegratedBiome = typeof deps.isIntegratedBiome === "function" ? deps.isIntegratedBiome : () => false;

    const BASE_MASTER_GAIN = 0.25;

    let ac = null;
    let musicMasterGain = null;
    let moodBedGain = null;
    let accentDuckGain = null;
    let sceneFilter = null;
    let dryGain = null;
    let wetGain = null;
    let reverbNode = null;
    let noiseBuffer = null;

    let currentProfileId = "plaine_astrale";
    let currentMood = "ambient";
    let moodHistory = ["ambient"];
    let moodElapsedSec = 0;
    let moodTargetDurationSec = 78;
    let lastMoodClockMs = 0;
    let pendingMoodTarget = "";
    let moodSeqTimerId = null;
    let moodSeqStep = 0;
    let moodSeqNextTime = 0;
    let activeAirLayer = null;
    let tickTimerId = null;
    let userUnlocked = false;
    let suspended = false;
    let insideShip = false;
    let dialogueActive = false;
    let cinematicActive = false;
    let externalFrameActive = false;
    let lastTargetGain = -1;
    let lastTargetCut = -1;

    // Mode pression (ex. mini-jeu volcan dinodumb)
    let tensionMode = "";
    let tensionTimerId = null;
    let tensionStep = 0;
    let tensionStartedAt = 0;
    let tensionNextTime = 0;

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
      if (tensionMode) return false; // En mode pression mini-jeu volcan, on garde la musique active !
      const extFrame = document.getElementById("ext-frame-overlay");
      if (extFrame && extFrame.classList.contains("open")) return true;
      return false;
    }

    function computeTargetMasterGain() {
      if (isMusicMuted() || suspended || !userUnlocked) return 0.0001;
      if (cinematicActive) return 0.0001;
      let g = tensionMode ? 0.30 : BASE_MASTER_GAIN;
      if (!tensionMode && (externalFrameActive || isOverlayDomBlocking())) {
        g *= 0.12;
      }
      if (dialogueActive && !tensionMode) {
        g *= 0.42;
      }
      if (insideShip && !tensionMode) {
        g *= 0.72;
      }
      if (hostAudio && typeof hostAudio.isDucked === "function" && hostAudio.isDucked() && !tensionMode) {
        g *= 0.35;
      }
      return Math.max(0.0001, g);
    }

    function computeTargetSceneCutoff() {
      if (tensionMode) return 6800;
      if (dialogueActive) return 1450;
      if (insideShip) return 1250;
      return 5800;
    }

    function smoothParamTarget(param, target, now, tau) {
      if (!param) return;
      if (typeof param.cancelAndHoldAtTime === "function") {
        param.cancelAndHoldAtTime(now);
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
      }
      param.setTargetAtTime(target, now, Math.max(0.04, tau));
    }

    function scheduleDisconnect(sourceNode, nodes) {
      if (!sourceNode || !Array.isArray(nodes) || !nodes.length) return;
      sourceNode.onended = () => {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (!n) continue;
          try { n.disconnect(); } catch (_e) {}
        }
      };
    }

    function applyMixTargets(tau = 0.25, force = false) {
      if (!ac || !musicMasterGain || !sceneFilter) return;
      try {
        const now = ac.currentTime;
        const tGain = computeTargetMasterGain();
        const tCut = computeTargetSceneCutoff();
        if (force || Math.abs(tGain - lastTargetGain) > 0.0002) {
          lastTargetGain = tGain;
          smoothParamTarget(musicMasterGain.gain, tGain, now, Math.max(0.04, tau));
        }
        if (force || Math.abs(tCut - lastTargetCut) > 1.0) {
          lastTargetCut = tCut;
          smoothParamTarget(sceneFilter.frequency, tCut, now, Math.max(0.05, tau));
        }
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
          try {
            ac = new AC({ latencyHint: "playback" });
          } catch (_e) {
            try { ac = new AC(); } catch (_e2) { return null; }
          }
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
          hp.frequency.setValueAtTime(42, ac.currentTime);

          sceneFilter = ac.createBiquadFilter();
          sceneFilter.type = "lowpass";
          const initCut = computeTargetSceneCutoff();
          sceneFilter.frequency.setValueAtTime(initCut, ac.currentTime);
          sceneFilter.Q.setValueAtTime(0.7, ac.currentTime);
          lastTargetCut = initCut;

          accentDuckGain = ac.createGain();
          accentDuckGain.gain.setValueAtTime(1.0, ac.currentTime);

          moodBedGain = ac.createGain();
          moodBedGain.gain.setValueAtTime(1.0, ac.currentTime);

          dryGain = ac.createGain();
          dryGain.gain.setValueAtTime(0.74, ac.currentTime);

          wetGain = ac.createGain();
          const prof = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
          wetGain.gain.setValueAtTime(prof.reverbWet, ac.currentTime);

          reverbNode = ac.createConvolver();
          reverbNode.buffer = buildImpulseResponse(ac, 1.75, 2.6);

          const comp = ac.createDynamicsCompressor();
          comp.threshold.setValueAtTime(-16, ac.currentTime);
          comp.knee.setValueAtTime(18, ac.currentTime);
          comp.ratio.setValueAtTime(3.5, ac.currentTime);
          comp.attack.setValueAtTime(0.012, ac.currentTime);
          comp.release.setValueAtTime(0.22, ac.currentTime);

          musicMasterGain = ac.createGain();
          musicMasterGain.gain.setValueAtTime(0.0001, ac.currentTime);
          lastTargetGain = 0.0001;

          hp.connect(sceneFilter);
          sceneFilter.connect(dryGain);
          sceneFilter.connect(reverbNode);
          reverbNode.connect(wetGain);
          dryGain.connect(comp);
          wetGain.connect(comp);
          comp.connect(musicMasterGain);
          musicMasterGain.connect(ac.destination);

          moodBedGain.connect(accentDuckGain);
          accentDuckGain.connect(hp);
          noiseBuffer = buildLoopingPinkNoiseBuffer(ac, 4.0);
        } catch (_e) {
          return null;
        }
      }
      return ac;
    }

    function connectMoodBed(node) {
      if (!ac || !musicMasterGain || !sceneFilter || !accentDuckGain || !moodBedGain) return;
      node.connect(moodBedGain);
    }

    function connectVoice(node, bypassDuck = false) {
      if (!ac || !musicMasterGain || !sceneFilter || !accentDuckGain) return;
      if (bypassDuck) node.connect(sceneFilter);
      else if (moodBedGain) node.connect(moodBedGain);
      else node.connect(accentDuckGain);
    }

    function createPanner(panVal) {
      if (!ac) return null;
      if (typeof ac.createStereoPanner === "function") {
        try {
          const p = ac.createStereoPanner();
          p.pan.setValueAtTime(clamp(panVal || 0, -0.78, 0.78), ac.currentTime);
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
        if (typeof layer.gain.gain.cancelAndHoldAtTime === "function") {
          layer.gain.gain.cancelAndHoldAtTime(now);
        } else {
          layer.gain.gain.cancelScheduledValues(now);
          layer.gain.gain.setValueAtTime(Math.max(0.0001, layer.gain.gain.value), now);
        }
        layer.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        layer.gain.gain.linearRampToValueAtTime(0, now + fadeSec + 0.03);
        const stopAt = now + fadeSec + 0.08;
        layer.src.stop(stopAt);
        if (layer.lfo) layer.lfo.stop(stopAt);
        if (layer.lfo2) layer.lfo2.stop(stopAt);
        setTimeout(() => {
          try { layer.src.disconnect(); } catch (_e) {}
          try { layer.filter.disconnect(); } catch (_e) {}
          if (layer.resFilter) { try { layer.resFilter.disconnect(); } catch (_e) {} }
          if (layer.resGain) { try { layer.resGain.disconnect(); } catch (_e) {} }
          try { layer.gain.disconnect(); } catch (_e) {}
          if (layer.lfo) { try { layer.lfo.disconnect(); } catch (_e) {} }
          if (layer.lfoGain) { try { layer.lfoGain.disconnect(); } catch (_e) {} }
          if (layer.lfo2) { try { layer.lfo2.disconnect(); } catch (_e) {} }
          if (layer.lfo2Gain) { try { layer.lfo2Gain.disconnect(); } catch (_e) {} }
        }, Math.round((fadeSec + 0.25) * 1000));
      } catch (_e) {}
    }

    function updateAirLayerScale(scale = 1.0, tau = 0.65) {
      if (!activeAirLayer || !ac || isMusicMuted() || suspended) return;
      try {
        const now = ac.currentTime;
        const target = Math.max(0.002, (activeAirLayer.baseGain || 0.024) * clamp(scale, 0.05, 1.5));
        smoothParamTarget(activeAirLayer.gain.gain, target, now, Math.max(0.12, tau));
      } catch (_e) {}
    }

    // Lit d'air sculpté à double bande : souffle large + résonateur spectral "chantant" à LFO asynchrones
    function startAirLayer(profile, fadeSec = 2.4, airScale = 1.0) {
      const c = ensureGraph();
      if (!c || !noiseBuffer || isMusicMuted() || suspended) return;
      stopAirLayer(1.8);
      try {
        const now = c.currentTime;
        const src = c.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        // Bande 1 : air planétaire léger
        const filter = c.createBiquadFilter();
        filter.type = profile.airType || "bandpass";
        filter.frequency.setValueAtTime(profile.airFreq || 460, now);
        filter.Q.setValueAtTime(Math.max(0.9, profile.airQ || 1.1), now);

        const lfo = c.createOscillator();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(profile.airLfoHz || 0.073, now);
        const lfoGain = c.createGain();
        lfoGain.gain.setValueAtTime((profile.airLfoDepth || 150) * 1.25, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        // Bande 2 : tube résonant étrange (Q modéré pour éviter les pics agressifs)
        const resFilter = c.createBiquadFilter();
        resFilter.type = "bandpass";
        const resCenter = Math.max(180, (profile.airFreq || 460) * 1.95);
        resFilter.frequency.setValueAtTime(resCenter, now);
        resFilter.Q.setValueAtTime(profile.id === "toundra_glaciaire" || profile.id === "donjon_folklore" ? 5.5 : 4.5, now);

        const lfo2 = c.createOscillator();
        lfo2.type = "sine";
        lfo2.frequency.setValueAtTime((profile.airLfoHz || 0.08) * 1.618, now);
        const lfo2Gain = c.createGain();
        lfo2Gain.gain.setValueAtTime(resCenter * 0.28, now);
        lfo2.connect(lfo2Gain);
        lfo2Gain.connect(resFilter.frequency);

        const resGain = c.createGain();
        resGain.gain.setValueAtTime(0.45, now);

        const baseGain = Math.max(0.004, (profile.airGain || 0.022) * 1.35);
        const targetGain = Math.max(0.002, baseGain * clamp(airScale, 0.05, 1.5));
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(targetGain, now + fadeSec);

        src.connect(filter);
        filter.connect(gain);
        src.connect(resFilter);
        resFilter.connect(resGain);
        resGain.connect(gain);
        connectMoodBed(gain);

        src.start(now, Math.random() * 2.5);
        lfo.start(now);
        lfo2.start(now);
        activeAirLayer = { src, filter, resFilter, resGain, gain, lfo, lfoGain, lfo2, lfo2Gain, baseGain };
      } catch (_e) {}
    }

    // Synthèse des timbres Sci-Fi & organiques doux
    function playVoiceNote(voice, freq, startTime, dur, vol, pan = 0, bypassDuck = false) {
      if (!ac || isMusicMuted() || suspended || !Number.isFinite(freq) || freq < 28) return;
      const t = Math.max(ac.currentTime + 0.005, startTime);
      const safeDur = Math.max(0.04, Number(dur) || 0.25);
      const gainPeak = Math.max(0.001, vol);

      let outTarget = null;
      const panner = createPanner(pan);
      if (panner) {
        connectVoice(panner, bypassDuck);
        outTarget = panner;
      }

      const routeNode = (node, extraNodes = null) => {
        if (node && node.gain && typeof node.gain.linearRampToValueAtTime === "function") {
          try { node.gain.linearRampToValueAtTime(0, t + safeDur + 0.015); } catch (_e) {}
        }
        if (outTarget) node.connect(outTarget);
        else connectVoice(node, bypassDuck);
        const cleanupMs = Math.max(80, Math.round((t - ac.currentTime + safeDur + 0.16) * 1000));
        setTimeout(() => {
          try { node.disconnect(); } catch (_e) {}
          if (Array.isArray(extraNodes)) {
            for (let i = 0; i < extraNodes.length; i++) {
              if (!extraNodes[i]) continue;
              try { extraNodes[i].disconnect(); } catch (_e) {}
            }
          }
          if (outTarget) { try { outTarget.disconnect(); } catch (_e) {} }
        }, cleanupMs);
      };

      try {
        if (voice === "crystalPulse") {
          // Synthé cristallin sci-fi : duo sine/triangle désaccordé + balayage filtre résonant
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc1.type = "triangle";
          osc2.type = "sine";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq * 2.0, t);
          osc1.detune.setValueAtTime(-4, t);
          osc2.detune.setValueAtTime(5, t);
          const g2 = ac.createGain();
          g2.gain.setValueAtTime(0.28, t);
          g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.55, dur * 0.5));
          flt.type = "lowpass";
          flt.Q.setValueAtTime(2.6, t);
          flt.frequency.setValueAtTime(Math.min(6800, freq * 5.0), t);
          flt.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), t + dur * 0.85);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc1.connect(flt);
          osc2.connect(g2);
          g2.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + dur + 0.03);
          osc2.stop(t + dur + 0.03);
        } else if (voice === "nebulaVox") {
          // Voix spatiale vaporeuse : 2 sines + léger vibrato + filtre passe-bande doux
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const vib = ac.createOscillator();
          const vibG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc1.type = "sine";
          osc2.type = "triangle";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq * 1.5, t); // quinte éthérée
          osc2.detune.setValueAtTime(4, t);
          const g2 = ac.createGain();
          g2.gain.setValueAtTime(0.18, t);
          vib.type = "sine";
          vib.frequency.setValueAtTime(4.8, t);
          vibG.gain.setValueAtTime(freq * 0.008, t);
          vib.connect(vibG);
          vibG.connect(osc1.frequency);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(1.8, t);
          flt.frequency.setValueAtTime(Math.min(3400, freq * 2.6), t);
          const atk = Math.min(0.38, dur * 0.30);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc1.connect(flt);
          osc2.connect(g2);
          g2.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc1.start(t);
          osc2.start(t);
          vib.start(t);
          osc1.stop(t + dur + 0.04);
          osc2.stop(t + dur + 0.04);
          vib.stop(t + dur + 0.04);
        } else if (voice === "laserChime") {
          // Carillon sci-fi FM lumineux avec micro-glide d'attaque
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const g = ac.createGain();
          car.type = "sine";
          mod.type = "sine";
          car.frequency.setValueAtTime(freq * 1.035, t);
          car.frequency.exponentialRampToValueAtTime(freq, t + 0.032);
          mod.frequency.setValueAtTime(freq * 3.0, t);
          modG.gain.setValueAtTime(freq * 0.72, t);
          modG.gain.exponentialRampToValueAtTime(1.0, t + Math.min(0.32, dur * 0.45));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.88, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(g);
          routeNode(g);
          car.start(t);
          mod.start(t);
          car.stop(t + dur + 0.03);
          mod.stop(t + dur + 0.03);
        } else if (voice === "synthPluck") {
          // Pluck analogique sci-fi : sawtooth filtré résonant doux
          const osc = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, t);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(3.2, t);
          flt.frequency.setValueAtTime(Math.min(5400, freq * 6.0), t);
          flt.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.1), t + Math.min(0.45, dur * 0.75));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.72, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        } else if (voice === "telemetryPing") {
          // Ping sonar/télémétrie orbital pur + écho harmonique
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.82, t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          routeNode(g);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        } else if (voice === "celesta") {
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
          flt.Q.setValueAtTime(voice === "kotoPluck" ? 2.4 : 1.2, t);
          const startCut = voice === "kotoPluck" ? freq * 5.6 : freq * 3.8;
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
          modG.gain.setValueAtTime(freq * 0.45, t);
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
        } else if (voice === "pizzicato") {
          // Corde pincée espiègle : impulsion bruit 14 ms + triangle/sine + micro pitch-drop + filtre résonant de caisse
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          const g2 = ac.createGain();
          const pDur = Math.max(0.14, Math.min(0.42, safeDur));
          osc1.type = "triangle";
          osc2.type = "sine";
          osc1.frequency.setValueAtTime(Math.max(30, freq * 1.016), t);
          osc1.frequency.exponentialRampToValueAtTime(Math.max(28, freq), t + 0.022);
          osc2.frequency.setValueAtTime(Math.max(56, freq * 2.0), t);
          g2.gain.setValueAtTime(0.30, t);
          g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.14, pDur * 0.55));
          flt.type = "lowpass";
          flt.Q.setValueAtTime(2.8, t);
          flt.frequency.setValueAtTime(clamp(freq * 6.2, 420, 7200), t);
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.35, 180, 3200), t + pDur * 0.85);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 1.04, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + pDur);
          osc1.connect(flt);
          osc2.connect(g2);
          g2.connect(flt);
          flt.connect(g);
          const extra = [osc1, osc2, g2, flt];
          if (noiseBuffer) {
            const pSrc = ac.createBufferSource();
            pSrc.buffer = noiseBuffer;
            const pFlt = ac.createBiquadFilter();
            pFlt.type = "bandpass";
            pFlt.Q.setValueAtTime(2.6, t);
            pFlt.frequency.setValueAtTime(clamp(freq * 3.1, 520, 4800), t);
            const pG = ac.createGain();
            pG.gain.setValueAtTime(0.28, t);
            pG.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
            pSrc.connect(pFlt);
            pFlt.connect(pG);
            pG.connect(flt);
            pSrc.start(t, Math.random() * 2.0, 0.024);
            extra.push(pSrc, pFlt, pG);
          }
          routeNode(g, extra);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + pDur + 0.03);
          osc2.stop(t + pDur + 0.03);
        } else if (voice === "pizzBass") {
          // Contrebasse / basse pizzicato rebondissante sur la pointe des pieds
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          const g2 = ac.createGain();
          const pDur = Math.max(0.16, Math.min(0.45, safeDur));
          osc1.type = "sine";
          osc2.type = "triangle";
          osc1.frequency.setValueAtTime(Math.max(30, freq * 1.028), t);
          osc1.frequency.exponentialRampToValueAtTime(Math.max(28, freq), t + 0.018);
          osc2.frequency.setValueAtTime(Math.max(30, freq * 1.024), t);
          osc2.frequency.exponentialRampToValueAtTime(Math.max(28, freq), t + 0.018);
          g2.gain.setValueAtTime(0.42, t);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(2.2, t);
          flt.frequency.setValueAtTime(clamp(freq * 4.8, 220, 2600), t);
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.15, 90, 900), t + pDur * 0.78);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 1.08, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + pDur);
          osc1.connect(flt);
          osc2.connect(g2);
          g2.connect(flt);
          flt.connect(g);
          routeNode(g, [osc1, osc2, g2, flt]);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + pDur + 0.03);
          osc2.stop(t + pDur + 0.03);
        } else if (voice === "pizzSpark") {
          // Pizzicato harmonique cristallin (3e harmonique + clic boisé léger)
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const g2 = ac.createGain();
          const g = ac.createGain();
          const pDur = Math.max(0.12, Math.min(0.38, safeDur));
          osc1.type = "triangle";
          osc2.type = "sine";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq * 3.0, t);
          g2.gain.setValueAtTime(0.24, t);
          g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.12, pDur * 0.5));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.92, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + pDur);
          osc1.connect(g);
          osc2.connect(g2);
          g2.connect(g);
          routeNode(g, [osc1, osc2, g2]);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + pDur + 0.03);
          osc2.stop(t + pDur + 0.03);
        } else if (voice === "acidBass") {
          // Sawtooth 303 avec filtre passe-bas résonant vif
          const osc = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, t);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(5.5, t);
          flt.frequency.setValueAtTime(clamp(freq * 6.5, 280, 6200), t);
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.3, 110, 2200), t + safeDur * 0.85);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.78, t + 0.007);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g, [osc, flt]);
          osc.start(t);
          osc.stop(t + safeDur + 0.03);
        } else if (voice === "pulseSquare") {
          // Onde carrée rétro-arcade + légère seconde voix désaccordée + filtre brillant
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g2 = ac.createGain();
          const g = ac.createGain();
          osc1.type = "square";
          osc2.type = "square";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq, t);
          osc2.detune.setValueAtTime(7, t);
          g2.gain.setValueAtTime(0.45, t);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(1.8, t);
          flt.frequency.setValueAtTime(clamp(freq * 5.2, 420, 6800), t);
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 2.0, 260, 4200), t + safeDur * 0.9);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.44, t + 0.007);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          osc1.connect(flt);
          osc2.connect(g2);
          g2.connect(flt);
          flt.connect(g);
          routeNode(g, [osc1, osc2, g2, flt]);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + safeDur + 0.03);
          osc2.stop(t + safeDur + 0.03);
        } else if (voice === "theremin") {
          // Thérémine Sci-Fi avec glissando d'entrée et vibrato doux
          const osc = ac.createOscillator();
          const vib = ac.createOscillator();
          const vibG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          const glideStart = Math.max(28, freq * (Math.random() < 0.5 ? 0.945 : 1.055));
          osc.type = "sine";
          osc.frequency.setValueAtTime(glideStart, t);
          osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.085, safeDur * 0.35));
          vib.type = "sine";
          vib.frequency.setValueAtTime(5.6, t);
          vibG.gain.setValueAtTime(freq * 0.012, t);
          vib.connect(vibG);
          vibG.connect(osc.frequency);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(clamp(freq * 3.2, 340, 4800), t);
          const atk = Math.min(0.11, safeDur * 0.25);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          osc.connect(flt);
          flt.connect(g);
          routeNode(g, [osc, vib, vibG, flt]);
          osc.start(t);
          vib.start(t);
          osc.stop(t + safeDur + 0.03);
          vib.stop(t + safeDur + 0.03);
        } else if (voice === "moogLead") {
          // Duo sawtooth chaud désaccordé dans filtre passe-bas résonant + léger vibrato
          const osc1 = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const vib = ac.createOscillator();
          const vibG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc1.type = "sawtooth";
          osc2.type = "sawtooth";
          osc1.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq, t);
          osc1.detune.setValueAtTime(-6, t);
          osc2.detune.setValueAtTime(6, t);
          vib.type = "sine";
          vib.frequency.setValueAtTime(4.9, t);
          vibG.gain.setValueAtTime(freq * 0.006, t);
          vib.connect(vibG);
          vibG.connect(osc1.frequency);
          vibG.connect(osc2.frequency);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(2.9, t);
          flt.frequency.setValueAtTime(clamp(freq * 1.8, 220, 2400), t);
          flt.frequency.linearRampToValueAtTime(clamp(freq * 4.4, 380, 4800), t + Math.min(0.14, safeDur * 0.3));
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.4, 180, 2200), t + safeDur);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.56, t + Math.min(0.04, safeDur * 0.18));
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          osc1.connect(flt);
          osc2.connect(flt);
          flt.connect(g);
          routeNode(g, [osc1, osc2, vib, vibG, flt]);
          osc1.start(t);
          osc2.start(t);
          vib.start(t);
          osc1.stop(t + safeDur + 0.03);
          osc2.stop(t + safeDur + 0.03);
          vib.stop(t + safeDur + 0.03);
        } else if (voice === "dubChord") {
          // Accord dub staccato avec 2 échos stéréo décalés à cutoff décroissant
          const intervals = [0, 3, 7];
          const echoes = [
            { delay: 0, gainScale: 1.0, cutScale: 1.0, panOffset: pan },
            { delay: 0.26, gainScale: 0.52, cutScale: 0.68, panOffset: clamp((pan || 0) - 0.36, -0.78, 0.78) },
            { delay: 0.52, gainScale: 0.26, cutScale: 0.45, panOffset: clamp((pan || 0) + 0.38, -0.78, 0.78) },
          ];
          echoes.forEach((ec) => {
            const et = t + ec.delay;
            const eDur = Math.max(0.12, Math.min(0.28, safeDur * 0.65));
            const flt = ac.createBiquadFilter();
            flt.type = "lowpass";
            flt.Q.setValueAtTime(2.6, et);
            flt.frequency.setValueAtTime(clamp(freq * 4.5 * ec.cutScale, 260, 4200), et);
            flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.2 * ec.cutScale, 160, 1600), et + eDur);
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, et);
            g.gain.linearRampToValueAtTime(gainPeak * 0.42 * ec.gainScale, et + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, et + eDur);
            g.gain.linearRampToValueAtTime(0, et + eDur + 0.015);
            flt.connect(g);
            const ePan = createPanner(ec.panOffset);
            if (ePan) {
              g.connect(ePan);
              connectVoice(ePan, bypassDuck);
            } else {
              connectVoice(g, bypassDuck);
            }
            const oscs = [];
            for (let k = 0; k < intervals.length; k++) {
              const o = ac.createOscillator();
              o.type = "triangle";
              o.frequency.setValueAtTime(freq * Math.pow(2, intervals[k] / 12), et);
              o.connect(flt);
              o.start(et);
              o.stop(et + eDur + 0.03);
              oscs.push(o);
            }
            scheduleDisconnect(oscs[0], [...oscs, flt, g, ePan]);
          });
          if (outTarget) { try { outTarget.disconnect(); } catch (_e) {} }
        } else if (voice === "robotBoing") {
          // Timbre ressort / circuit-bent robotique à rebond de pitch + FM courte
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const g = ac.createGain();
          car.type = "triangle";
          mod.type = "sine";
          car.frequency.setValueAtTime(Math.max(30, freq * 0.76), t);
          car.frequency.exponentialRampToValueAtTime(Math.max(32, freq * 1.14), t + 0.055);
          car.frequency.exponentialRampToValueAtTime(Math.max(28, freq), t + Math.min(0.16, safeDur * 0.7));
          mod.frequency.setValueAtTime(freq * 2.5, t);
          modG.gain.setValueAtTime(freq * 0.8, t);
          modG.gain.exponentialRampToValueAtTime(1.0, t + Math.min(0.18, safeDur * 0.75));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.92, t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(g);
          routeNode(g, [car, mod, modG]);
          car.start(t);
          mod.start(t);
          car.stop(t + safeDur + 0.03);
          mod.stop(t + safeDur + 0.03);
        } else if (voice === "holoStab") {
          // Stab FM vitreux holographique à attaque nette et halo propre
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          car.type = "sine";
          mod.type = "triangle";
          car.frequency.setValueAtTime(freq, t);
          mod.frequency.setValueAtTime(freq * 3.5, t);
          modG.gain.setValueAtTime(freq * 1.25, t);
          modG.gain.exponentialRampToValueAtTime(1.5, t + Math.min(0.28, safeDur * 0.65));
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(clamp(freq * 5.0, 480, 6500), t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.76, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(flt);
          flt.connect(g);
          routeNode(g, [car, mod, modG, flt]);
          car.start(t);
          mod.start(t);
          car.stop(t + safeDur + 0.03);
          mod.stop(t + safeDur + 0.03);
        } else if (voice === "cyberKoto") {
          // Corde synthé métallique vive : triangle + FM courte rapide + filtre résonant
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          car.type = "triangle";
          mod.type = "sine";
          car.frequency.setValueAtTime(freq, t);
          mod.frequency.setValueAtTime(freq * 2.0, t);
          modG.gain.setValueAtTime(freq * 1.1, t);
          modG.gain.exponentialRampToValueAtTime(1.0, t + Math.min(0.11, safeDur * 0.45));
          flt.type = "lowpass";
          flt.Q.setValueAtTime(2.8, t);
          flt.frequency.setValueAtTime(clamp(freq * 6.0, 380, 7200), t);
          flt.frequency.exponentialRampToValueAtTime(clamp(freq * 1.25, 200, 2600), t + safeDur * 0.85);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.86, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(flt);
          flt.connect(g);
          routeNode(g, [car, mod, modG, flt]);
          car.start(t);
          mod.start(t);
          car.stop(t + safeDur + 0.03);
          mod.stop(t + safeDur + 0.03);
        } else if (voice === "fmBell") {
          // Cloche FM cristalline précise pour l'IDM glaciaire et les arpèges orbitaux
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const g = ac.createGain();
          car.type = "sine";
          mod.type = "sine";
          car.frequency.setValueAtTime(freq, t);
          mod.frequency.setValueAtTime(freq * 2.41, t);
          modG.gain.setValueAtTime(freq * 0.65, t);
          modG.gain.exponentialRampToValueAtTime(0.8, t + Math.min(0.42, safeDur * 0.65));
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.80, t + 0.009);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(g);
          routeNode(g, [car, mod, modG]);
          car.start(t);
          mod.start(t);
          car.stop(t + safeDur + 0.03);
          mod.stop(t + safeDur + 0.03);
        } else {
          // softBrass — nappe synthé sci-fi cuivrée douce
          const osc = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          osc.type = "sawtooth";
          osc2.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          osc2.frequency.setValueAtTime(freq, t);
          osc.detune.setValueAtTime(-5, t);
          osc2.detune.setValueAtTime(5, t);
          flt.type = "lowpass";
          flt.Q.setValueAtTime(1.6, t);
          flt.frequency.setValueAtTime(Math.max(240, freq * 1.4), t);
          flt.frequency.linearRampToValueAtTime(Math.min(2200, freq * 3.2), t + Math.min(0.4, safeDur * 0.35));
          flt.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.2), t + safeDur);
          const atk = Math.min(0.32, safeDur * 0.3);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.65, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
          osc.connect(flt);
          osc2.connect(flt);
          flt.connect(g);
          routeNode(g, [osc, osc2, flt]);
          osc.start(t);
          osc2.start(t);
          osc.stop(t + safeDur + 0.03);
          osc2.stop(t + safeDur + 0.03);
        }
      } catch (_e) {}
    }

    // Percussions légères & électroniques pour les modes Pizzicato et Sci-Fi
    function playPercHit(kind, startTime, vol, pan = 0, accent = false) {
      if (!ac || isMusicMuted() || suspended) return;
      const t = Math.max(ac.currentTime + 0.005, startTime);
      const gainPeak = Math.max(0.001, vol * (accent ? 1.25 : 1.0));
      const panner = createPanner(pan);
      const attach = (g, nodes) => {
        if (panner) {
          g.connect(panner);
          connectMoodBed(panner);
          nodes.push(panner);
        } else {
          connectMoodBed(g);
        }
      };

      try {
        if (kind === "subKick") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          const dur = 0.16;
          osc.type = "sine";
          osc.frequency.setValueAtTime(accent ? 132 : 112, t);
          osc.frequency.exponentialRampToValueAtTime(40, t + 0.085);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        } else if (kind === "electroSnare") {
          const osc = ac.createOscillator();
          const og = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(195, t);
          osc.frequency.exponentialRampToValueAtTime(105, t + 0.06);
          og.gain.setValueAtTime(0.0001, t);
          og.gain.linearRampToValueAtTime(gainPeak * 0.65, t + 0.004);
          og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
          og.gain.linearRampToValueAtTime(0, t + 0.105);
          osc.connect(og);
          const nodes = [osc, og];
          attach(og, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.12);
          if (noiseBuffer) {
            const src = ac.createBufferSource();
            src.buffer = noiseBuffer;
            const flt = ac.createBiquadFilter();
            flt.type = "bandpass";
            flt.frequency.setValueAtTime(2400, t);
            flt.Q.setValueAtTime(1.1, t);
            const ng = ac.createGain();
            ng.gain.setValueAtTime(0.0001, t);
            ng.gain.linearRampToValueAtTime(gainPeak * 0.78, t + 0.004);
            ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
            ng.gain.linearRampToValueAtTime(0, t + 0.135);
            src.connect(flt);
            flt.connect(ng);
            connectMoodBed(ng);
            scheduleDisconnect(src, [src, flt, ng]);
            src.start(t, Math.random() * 2.0, 0.14);
          }
        } else if (kind === "crispHat" || kind === "waltzBrush") {
          if (!noiseBuffer) return;
          const isBrush = kind === "waltzBrush";
          const dur = isBrush ? 0.075 : (accent ? 0.055 : 0.032);
          const src = ac.createBufferSource();
          src.buffer = noiseBuffer;
          const flt = ac.createBiquadFilter();
          flt.type = isBrush ? "bandpass" : "highpass";
          flt.frequency.setValueAtTime(isBrush ? 3400 : 5400, t);
          if (isBrush) flt.Q.setValueAtTime(1.6, t);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + (isBrush ? 0.012 : 0.003));
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          g.gain.linearRampToValueAtTime(0, t + dur + 0.012);
          src.connect(flt);
          flt.connect(g);
          const nodes = [src, flt, g];
          attach(g, nodes);
          scheduleDisconnect(src, nodes);
          src.start(t, Math.random() * 2.2, dur + 0.02);
        } else if (kind === "woodblock") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          const f = accent ? 940 : 720;
          osc.type = "sine";
          osc.frequency.setValueAtTime(f * 1.05, t);
          osc.frequency.exponentialRampToValueAtTime(f, t + 0.012);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.003);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
          g.gain.linearRampToValueAtTime(0, t + 0.078);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.085);
        } else if (kind === "rimClick") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(accent ? 1480 : 1180, t);
          osc.frequency.exponentialRampToValueAtTime(620, t + 0.022);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);
          g.gain.linearRampToValueAtTime(0, t + 0.048);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.055);
        } else if (kind === "laserBongo") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          const f = accent ? 440 : 310;
          osc.type = "sine";
          osc.frequency.setValueAtTime(f * 1.45, t);
          osc.frequency.exponentialRampToValueAtTime(f, t + 0.045);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
          g.gain.linearRampToValueAtTime(0, t + 0.125);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.135);
        } else if (kind === "metalClang") {
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const flt = ac.createBiquadFilter();
          const g = ac.createGain();
          const baseF = accent ? 460 : 340;
          car.type = "triangle";
          mod.type = "sine";
          car.frequency.setValueAtTime(baseF, t);
          mod.frequency.setValueAtTime(baseF * 2.71, t);
          modG.gain.setValueAtTime(baseF * 1.4, t);
          modG.gain.exponentialRampToValueAtTime(2.0, t + 0.14);
          flt.type = "bandpass";
          flt.Q.setValueAtTime(2.4, t);
          flt.frequency.setValueAtTime(1600, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.85, t + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          g.gain.linearRampToValueAtTime(0, t + 0.175);
          mod.connect(modG);
          modG.connect(car.frequency);
          car.connect(flt);
          flt.connect(g);
          const nodes = [car, mod, modG, flt, g];
          attach(g, nodes);
          scheduleDisconnect(car, nodes);
          car.start(t);
          mod.start(t);
          car.stop(t + 0.19);
          mod.stop(t + 0.19);
        } else if (kind === "hydroPop") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          const f = accent ? 540 : 390;
          osc.type = "sine";
          osc.frequency.setValueAtTime(f * 0.72, t);
          osc.frequency.exponentialRampToValueAtTime(f * 1.48, t + 0.042);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.078);
          g.gain.linearRampToValueAtTime(0, t + 0.092);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.10);
        } else {
          // glitchTick
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(accent ? 2600 : 1750, t);
          osc.frequency.exponentialRampToValueAtTime(520, t + 0.018);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gainPeak * 0.52, t + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
          g.gain.linearRampToValueAtTime(0, t + 0.032);
          osc.connect(g);
          const nodes = [osc, g];
          attach(g, nodes);
          scheduleDisconnect(osc, nodes);
          osc.start(t);
          osc.stop(t + 0.04);
        }
      } catch (_e) {}
    }

    // --- Générateurs de textures étranges, bruits sculptés & grains légers ---
    function playGranularDust(startTime, baseFreq, count, vol, spreadPan = 0.65) {
      if (!ac || !noiseBuffer || isMusicMuted() || suspended) return;
      try {
        const baseT = Math.max(ac.currentTime + 0.01, startTime);
        const safeCount = Math.min(4, Math.max(1, count));
        for (let i = 0; i < safeCount; i++) {
          const t = baseT + i * (0.07 + Math.random() * 0.11);
          const dur = 0.075 + Math.random() * 0.085;
          const src = ac.createBufferSource();
          src.buffer = noiseBuffer;
          const flt = ac.createBiquadFilter();
          flt.type = "bandpass";
          const f = clamp(baseFreq * (0.65 + Math.random() * 0.9), 180, 5200);
          flt.frequency.setValueAtTime(f, t);
          flt.Q.setValueAtTime(2.6 + Math.random() * 2.8, t);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(vol * 0.55 * (0.65 + Math.random() * 0.45), t + 0.022);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
          src.connect(flt);
          flt.connect(g);
          const pan = createPanner((Math.random() * 2 - 1) * spreadPan);
          if (pan) {
            g.connect(pan);
            connectVoice(pan, false);
          } else {
            connectVoice(g, false);
          }
          scheduleDisconnect(src, [src, flt, g, pan]);
          src.start(t, Math.random() * 2.8, dur + 0.025);
        }
      } catch (_e) {}
    }

    function playSpectralChirp(startTime, f1, f2, dur, vol, panVal = 0) {
      if (!ac || !noiseBuffer || isMusicMuted() || suspended) return;
      try {
        const t = Math.max(ac.currentTime + 0.008, startTime);
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;
        const flt = ac.createBiquadFilter();
        flt.type = "bandpass";
        flt.Q.setValueAtTime(7.5, t);
        flt.frequency.setValueAtTime(clamp(f1, 140, 5400), t);
        flt.frequency.exponentialRampToValueAtTime(clamp(f2, 140, 5400), t + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
        src.connect(flt);
        flt.connect(g);
        const pan = createPanner(panVal);
        if (pan) {
          g.connect(pan);
          connectVoice(pan, false);
        } else {
          connectVoice(g, false);
        }
        scheduleDisconnect(src, [src, flt, g, pan]);
        src.start(t, Math.random() * 2.5, dur + 0.03);
      } catch (_e) {}
    }

    function playRingModGlass(startTime, freq, ratio, dur, vol, panVal = 0) {
      if (!ac || isMusicMuted() || suspended) return;
      try {
        const t = Math.max(ac.currentTime + 0.008, startTime);
        const car = ac.createOscillator();
        const mod = ac.createOscillator();
        const modG = ac.createGain();
        const g = ac.createGain();
        car.type = "sine";
        mod.type = "sine";
        car.frequency.setValueAtTime(freq, t);
        mod.frequency.setValueAtTime(freq * ratio, t); // ratios inharmoniques (1.414, 2.31, 3.17)
        modG.gain.setValueAtTime(freq * 0.9, t);
        modG.gain.exponentialRampToValueAtTime(1.5, t + dur * 0.75);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
        mod.connect(modG);
        modG.connect(car.frequency);
        car.connect(g);
        const pan = createPanner(panVal);
        if (pan) {
          g.connect(pan);
          connectVoice(pan, false);
        } else {
          connectVoice(g, false);
        }
        scheduleDisconnect(car, [car, mod, modG, g, pan]);
        car.start(t);
        mod.start(t);
        car.stop(t + dur + 0.03);
        mod.stop(t + dur + 0.03);
      } catch (_e) {}
    }

    function playRadioWisp(startTime, baseHz, dur, vol, panVal = 0) {
      if (!ac || isMusicMuted() || suspended) return;
      try {
        const t = Math.max(ac.currentTime + 0.008, startTime);
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "sine";
        const endHz = baseHz * (Math.random() < 0.5 ? 1.18 : 0.84);
        osc.frequency.setValueAtTime(baseHz, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(120, endHz), t + dur);
        flt.type = "bandpass";
        flt.Q.setValueAtTime(5.0, t);
        flt.frequency.setValueAtTime(baseHz, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
        osc.connect(flt);
        flt.connect(g);
        const pan = createPanner(panVal);
        if (pan) {
          g.connect(pan);
          connectVoice(pan, false);
        } else {
          connectVoice(g, false);
        }
        scheduleDisconnect(osc, [osc, flt, g, pan]);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      } catch (_e) {}
    }

    function playWeirdBubble(startTime, baseHz, vol, panVal = 0) {
      if (!ac || isMusicMuted() || suspended) return;
      try {
        const t = Math.max(ac.currentTime + 0.008, startTime);
        const dur = 0.14 + Math.random() * 0.16;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        const up = Math.random() < 0.72;
        osc.frequency.setValueAtTime(baseHz, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(60, up ? baseHz * 1.75 : baseHz * 0.58), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
        osc.connect(g);
        const pan = createPanner(panVal);
        if (pan) {
          g.connect(pan);
          connectVoice(pan, false);
        } else {
          connectVoice(g, false);
        }
        scheduleDisconnect(osc, [osc, g, pan]);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      } catch (_e) {}
    }

    // Houle texturale étrange & légère (remplace les accords harmonieux génériques)
    function playPadChord(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      const t = Math.max(ac.currentTime + 0.01, startTime);
      const atk = profile.padAttack || 2.4;
      const rel = profile.padRelease || 4.4;
      const totalDur = atk + rel;
      const baseCut = profile.padCutoff || 1050;
      chordIndex = (chordIndex + 1) % 4;

      try {
        // 1. Nuage de bruit spectral résonant qui glisse lentement en stéréo
        if (noiseBuffer) {
          const nSrc = ac.createBufferSource();
          nSrc.buffer = noiseBuffer;
          nSrc.loop = true;
          const nFlt = ac.createBiquadFilter();
          nFlt.type = "bandpass";
          nFlt.Q.setValueAtTime(4.5 + (chordIndex % 2) * 1.8, t);
          const fStart = clamp((profile.airFreq || 420) * (1.1 + chordIndex * 0.25), 180, 3200);
          const fEnd = clamp(fStart * (chordIndex % 2 === 0 ? 1.48 : 0.68), 160, 3600);
          nFlt.frequency.setValueAtTime(fStart, t);
          nFlt.frequency.exponentialRampToValueAtTime(fEnd, t + totalDur);
          const nG = ac.createGain();
          nG.gain.setValueAtTime(0.0001, t);
          nG.gain.linearRampToValueAtTime((profile.padGain || 0.05) * 0.72, t + atk);
          nG.gain.exponentialRampToValueAtTime(0.0001, t + totalDur);
          nG.gain.linearRampToValueAtTime(0, t + totalDur + 0.03);
          nSrc.connect(nFlt);
          nFlt.connect(nG);
          const pan = createPanner((chordIndex % 2 === 0 ? -0.35 : 0.35));
          if (pan) {
            nG.connect(pan);
            connectVoice(pan, false);
          } else {
            connectVoice(nG, false);
          }
          scheduleDisconnect(nSrc, [nSrc, nFlt, nG, pan]);
          nSrc.start(t, Math.random() * 2.5);
          nSrc.stop(t + totalDur + 0.06);
        }

        // 2. Dyade alien micro-désaccordée ultra-légère (battement binaural / intervalles ouverts étranges)
        const ALIEN_INTERVALS = [
          [0, 6],   // triton suspendu
          [0, 14],  // neuvième creuse
          [0, 11],  // septième majeure éthérée
          [0, 7],   // quinte cosmique battante
        ];
        const pair = ALIEN_INTERVALS[chordIndex % ALIEN_INTERVALS.length];
        const flt = ac.createBiquadFilter();
        flt.type = "lowpass";
        flt.Q.setValueAtTime(2.2, t);
        flt.frequency.setValueAtTime(Math.max(240, baseCut * 0.5), t);
        flt.frequency.linearRampToValueAtTime(baseCut * 0.95, t + atk);
        flt.frequency.exponentialRampToValueAtTime(Math.max(200, baseCut * 0.35), t + totalDur);

        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime((profile.padGain || 0.05) * 0.42, t + atk);
        g.gain.exponentialRampToValueAtTime(0.0001, t + totalDur);
        g.gain.linearRampToValueAtTime(0, t + totalDur + 0.03);
        flt.connect(g);
        connectVoice(g, false);

        const oscs = [];
        pair.forEach((semi, idx) => {
          const freq = midiToHz(profile.rootMidi + semi);
          const osc = ac.createOscillator();
          osc.type = "sine";
          // Légère dérive micro-tonale + battement lent pour un effet organique/extraterrestre
          const beatHz = idx === 0 ? 0 : (1.3 + (chordIndex * 0.4));
          osc.frequency.setValueAtTime(freq + beatHz, t);
          osc.detune.setValueAtTime(idx === 0 ? -14 : 18, t);
          osc.connect(flt);
          osc.start(t);
          osc.stop(t + totalDur + 0.06);
          oscs.push(osc);
        });
        if (oscs.length) {
          scheduleDisconnect(oscs[0], [...oscs, flt, g]);
        }
      } catch (_e) {}
    }

    // Micro-textures aléatoires & légères (bruits sculptés, grains, chirps, rares harmoniques inharmoniques)
    function playAiryPhrase(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      if (Math.random() < (profile.restChance ?? 0.48)) return;
      const rootHz = midiToHz(profile.rootMidi + (profile.octaveShift || 0));
      const pan = (Math.random() * 2 - 1) * 0.62;
      const roll = Math.random();
      phraseStep = (phraseStep + 1) % 12;

      if (roll < 0.18) {
        // Nuage de micro-grains de bruit filtré doux (poussière cosmique, givre, cendre)
        const dustFreq = (profile.airFreq || 500) * (1.6 + Math.random() * 1.4);
        playGranularDust(startTime, dustFreq, 2 + Math.floor(Math.random() * 2), 0.032, 0.72);
      } else if (roll < 0.56) {
        // Chirp spectral résonant (souffle étrange / insecte alien / arc électrique)
        const f1 = clamp(rootHz * (1.5 + Math.random() * 2.5), 240, 4200);
        const f2 = clamp(f1 * (Math.random() < 0.5 ? 1.45 : 0.64), 220, 4800);
        playSpectralChirp(startTime, f1, f2, 0.18 + Math.random() * 0.28, 0.042, pan);
      } else if (roll < 0.80) {
        // Harmonique de verre / métal inharmonique (ratios irrationnels √2, 2.31, 3.17)
        const ratios = [1.414, 2.31, 2.756, 3.17];
        const ratio = ratios[phraseStep % ratios.length];
        const f = rootHz * (Math.random() < 0.5 ? 1.0 : 1.5);
        playRingModGlass(startTime, f, ratio, 0.85 + Math.random() * 0.7, 0.034, pan);
      } else {
        // Rare note flottante micro-dérivante issue de la couleur du biome (pour garder un fil conducteur subtil)
        const scale = profile.scale || [0, 2, 4, 6, 7, 9, 11];
        const deg = scale[Math.floor(Math.random() * scale.length)];
        const freq = midiToHz(profile.rootMidi + (profile.octaveShift || 0) + deg) * (0.992 + Math.random() * 0.016);
        playVoiceNote(profile.primaryVoice || "telemetryPing", freq, startTime, 0.95 + Math.random() * 0.5, 0.038, pan, false);
      }
    }

    function notifyAudioGlitch(source, intensity = 0.6, duration = 0.19, delaySec = 0) {
      const fire = () => {
        if (suspended || cinematicActive) return;
        const payload = { source, intensity, duration };
        if (emitHostEvent) {
          try { emitHostEvent("audio:glitch", payload); } catch (_e) {}
        } else if (window.AssemblageRuntime && typeof window.AssemblageRuntime.triggerVideoGlitch === "function") {
          try { window.AssemblageRuntime.triggerVideoGlitch(payload); } catch (_e) {}
        }
      };
      const delayMs = Math.round(Math.max(0, Number(delaySec) || 0) * 1000);
      if (delayMs > 12) {
        setTimeout(fire, delayMs);
      } else {
        fire();
      }
    }

    // Signatures sonores étranges spécifiques à chaque biome
    function playBiomeDetail(profile, startTime) {
      if (!ac || isMusicMuted() || suspended) return;
      const rootHz = midiToHz(profile.rootMidi + (profile.octaveShift || 0));
      const kind = profile.detailKind || "astral_spores";

      if (kind === "frost_shimmer") {
        // Craquement de givre cristallin + harmonique métallique haute
        playGranularDust(startTime, 3400, 5, 0.034, 0.75);
        playRingModGlass(startTime + 0.12, rootHz * 2.0, 2.756, 1.45, 0.030, 0.35);
      } else if (kind === "astral_spores") {
        // Spores flottantes : grains doux + souffle spectral ascendant
        playGranularDust(startTime, 1650, 4, 0.032, 0.70);
        playSpectralChirp(startTime + 0.08, 620, 1480, 0.45, 0.036, -0.35);
      } else if (kind === "lagoon_ripples" || kind === "fongic_spores") {
        // Bulles bio-organiques étranges + bruissement humide
        playWeirdBubble(startTime, 280 + Math.random() * 240, 0.044, -0.35);
        playWeirdBubble(startTime + 0.19, 360 + Math.random() * 320, 0.036, 0.38);
        playGranularDust(startTime + 0.05, 880, 3, 0.026, 0.55);
      } else if (kind === "sonar_glitch" || kind === "meteor_beacon") {
        // Onde radio courte distance + micro-bégaiement statique
        playRadioWisp(startTime, 1120 + Math.random() * 520, 0.55, 0.038, -0.32);
        playGranularDust(startTime + 0.18, 2800, 4, 0.030, 0.6);
        notifyAudioGlitch(
          kind,
          kind === "sonar_glitch" ? 0.68 : 0.48,
          kind === "sonar_glitch" ? 0.21 : 0.17,
          Math.max(0, startTime - ac.currentTime)
        );
      } else if (kind === "lantern_waltz") {
        // Boîte à musique légèrement désaccordée + poussière d'étoiles
        playRingModGlass(startTime, rootHz * 1.5, 2.01, 0.9, 0.034, -0.28);
        playGranularDust(startTime + 0.15, 2400, 3, 0.026, 0.65);
      } else if (kind === "geode_echo") {
        // Cliquetis minier lointain + écho métallique de géode
        playGranularDust(startTime, 1900, 3, 0.034, -0.4);
        playRingModGlass(startTime + 0.14, rootHz * 2.0, 3.17, 1.8, 0.036, 0.38);
      } else if (kind === "nebula_pulse") {
        // Souffle nébuleux profond + wisp télémétrique lointain
        playSpectralChirp(startTime, 320, 580, 1.15, 0.040, -0.25);
        playRadioWisp(startTime + 0.45, 920, 0.72, 0.028, 0.32);
      } else if (kind === "magma_bubbles") {
        // Bulles de magma graves + crépitement de braises
        playWeirdBubble(startTime, 130 + Math.random() * 90, 0.048, -0.25);
        playGranularDust(startTime + 0.06, 1350, 5, 0.034, 0.65);
      } else if (kind === "ionic_sparks") {
        // Étincelles électrostatiques rapides + balayage d'arc ionique
        playGranularDust(startTime, 4200, 6, 0.036, 0.78);
        playSpectralChirp(startTime + 0.05, 2800, 920, 0.18, 0.038, 0.42);
      } else if (kind === "toy_spring") {
        // Cliquetis d'horlogerie + petit ressort filtré étrange
        playGranularDust(startTime, 2200, 4, 0.034, -0.35);
        playWeirdBubble(startTime + 0.10, 420, 0.038, 0.35);
      } else {
        playSpectralChirp(startTime, 520, 1180, 0.38, 0.034, 0.25);
        playGranularDust(startTime + 0.12, 1600, 3, 0.028, 0.55);
      }
    }

    function duckBackgroundBriefly(depth = 0.62, recoverSec = 0.9) {
      if (!ac || !accentDuckGain) return;
      try {
        const now = ac.currentTime;
        smoothParamTarget(accentDuckGain.gain, clamp(depth, 0.2, 1.0), now, 0.04);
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
        const pan = offsets.length > 1 ? ((i / (offsets.length - 1)) * 0.64 - 0.32) : 0;
        playVoiceNote(voice, midiToHz(midi), now + i * stepSec, noteDur, vol, pan, bypassDuck);
      });
    }

    // Balayage synthé Sci-Fi dédié aux transitions de vol (décollage / hyperespace / atterrissage)
    function playSciFiSweep(startHz, endHz, dur, vol = 0.085, wave = "sawtooth", res = 3.2) {
      if (!ac || isMusicMuted() || suspended) return;
      try {
        const now = ac.currentTime + 0.01;
        const osc1 = ac.createOscillator();
        const osc2 = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc1.type = wave;
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(Math.max(32, startHz), now);
        osc1.frequency.exponentialRampToValueAtTime(Math.max(32, endHz), now + dur);
        osc2.frequency.setValueAtTime(Math.max(32, startHz * 1.5), now);
        osc2.frequency.exponentialRampToValueAtTime(Math.max(32, endHz * 1.5), now + dur);
        flt.type = "lowpass";
        flt.Q.setValueAtTime(res, now);
        flt.frequency.setValueAtTime(Math.max(180, startHz * 3.0), now);
        flt.frequency.exponentialRampToValueAtTime(Math.max(220, endHz * 4.2), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + Math.min(0.18, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        g.gain.linearRampToValueAtTime(0, now + dur + 0.02);
        osc1.connect(flt);
        osc2.connect(flt);
        flt.connect(g);
        connectVoice(g, true);
        scheduleDisconnect(osc1, [osc1, osc2, flt, g]);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + dur + 0.04);
        osc2.stop(now + dur + 0.04);
      } catch (_e) {}
    }

    // --- Séquenceur de pression Sci-Fi pour les mini-jeux volcaniques ---
    function playVolcanoPressureStep(stepIdx, t) {
      if (!ac || isMusicMuted() || suspended || !tensionMode) return;
      // Progression de pression : le filtre s'ouvre progressivement sur 18 secondes
      const elapsed = Math.max(0, t - tensionStartedAt);
      const pressure01 = clamp(elapsed / 18.0, 0, 1);

      // Gamme D Phrygian tendue (D, Eb, F, G, A, Bb, C)
      const ARP_SEMI = [0, 7, 1, 7, 5, 10, 7, 1, 0, 12, 10, 7, 5, 1, 7, 8];
      const BASS_ROOTS = [38, 38, 39, 36]; // D2, D2, Eb2, C2 (4 mesures)
      const bar = Math.floor(stepIdx / 16) % BASS_ROOTS.length;
      const stepInBar = stepIdx % 16;
      const rootMidi = BASS_ROOTS[bar];

      try {
        // 1. Pulsation sub-basse cardiaque sur temps 0, 4, 8, 12 (+ syncope 14)
        if (stepInBar % 4 === 0 || stepInBar === 14) {
          const isDownbeat = stepInBar === 0;
          const subOsc = ac.createOscillator();
          const subG = ac.createGain();
          subOsc.type = "sine";
          const startF = isDownbeat ? 115 : 88;
          const endF = midiToHz(rootMidi - 12);
          subOsc.frequency.setValueAtTime(startF, t);
          subOsc.frequency.exponentialRampToValueAtTime(Math.max(30, endF), t + 0.09);
          subG.gain.setValueAtTime(0.0001, t);
          subG.gain.linearRampToValueAtTime(isDownbeat ? 0.24 : 0.16, t + 0.008);
          subG.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          subOsc.connect(subG);
          connectVoice(subG, true);
          subOsc.start(t);
          subOsc.stop(t + 0.18);
        }

        // 2. Arpège synthé Sci-Fi résonant en doubles-croches qui monte en pression
        const arpMidi = rootMidi + 12 + ARP_SEMI[stepInBar];
        const arpOsc = ac.createOscillator();
        const arpFlt = ac.createBiquadFilter();
        const arpG = ac.createGain();
        arpOsc.type = "sawtooth";
        arpOsc.frequency.setValueAtTime(midiToHz(arpMidi), t);
        arpFlt.type = "lowpass";
        arpFlt.Q.setValueAtTime(4.2 + pressure01 * 2.5, t);
        const accentStep = (stepInBar % 4 === 0 || stepInBar === 6 || stepInBar === 10);
        const baseCut = 680 + pressure01 * 1850 + (accentStep ? 650 : 0);
        arpFlt.frequency.setValueAtTime(baseCut, t);
        arpFlt.frequency.exponentialRampToValueAtTime(Math.max(240, baseCut * 0.35), t + 0.11);
        arpG.gain.setValueAtTime(0.0001, t);
        arpG.gain.linearRampToValueAtTime(accentStep ? 0.095 : 0.062, t + 0.006);
        arpG.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        const panner = createPanner(((stepInBar % 4) - 1.5) * 0.28);
        arpOsc.connect(arpFlt);
        arpFlt.connect(arpG);
        if (panner) {
          arpG.connect(panner);
          connectVoice(panner, true);
        } else {
          connectVoice(arpG, true);
        }
        arpOsc.start(t);
        arpOsc.stop(t + 0.14);

        // 3. Tic-tac métallique / sonar urgent sur les contre-temps
        if (stepInBar % 2 === 1 && noiseBuffer) {
          const nSrc = ac.createBufferSource();
          nSrc.buffer = noiseBuffer;
          const nFlt = ac.createBiquadFilter();
          nFlt.type = "highpass";
          nFlt.frequency.setValueAtTime(stepInBar % 4 === 3 ? 4600 : 3200, t);
          const nG = ac.createGain();
          const hiGain = (stepInBar % 4 === 3 ? 0.055 : 0.032) * (0.85 + pressure01 * 0.45);
          nG.gain.setValueAtTime(0.0001, t);
          nG.gain.linearRampToValueAtTime(hiGain, t + 0.004);
          nG.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
          nG.gain.linearRampToValueAtTime(0, t + 0.052);
          nSrc.connect(nFlt);
          nFlt.connect(nG);
          connectVoice(nG, true);
          scheduleDisconnect(nSrc, [nSrc, nFlt, nG]);
          nSrc.start(t, Math.random() * 2.0, 0.06);
        }

        // 4. Stabs synthé d'alerte volcanique tous les 16 pas
        if (stepInBar === 0) {
          const stabFreq = midiToHz(rootMidi + 24 + (bar === 2 ? 1 : 0));
          playVoiceNote("laserChime", stabFreq, t, 0.42, 0.075 + pressure01 * 0.025, 0, true);
          playVoiceNote("softBrass", midiToHz(rootMidi + 12), t, 0.55, 0.070, 0, true);
        }
      } catch (_e) {}
    }

    function stopTensionSequencer() {
      if (tensionTimerId !== null) {
        clearInterval(tensionTimerId);
        tensionTimerId = null;
      }
    }

    function startTensionSequencer() {
      stopTensionSequencer();
      const c = ensureGraph();
      if (!c || isMusicMuted() || suspended || !tensionMode) return;
      tensionStartedAt = c.currentTime;
      tensionNextTime = c.currentTime + 0.04;
      tensionStep = 0;

      const scheduleAhead = () => {
        if (!ac || !tensionMode || isMusicMuted() || suspended) return;
        const now = ac.currentTime;
        // Accélération légère de 136 BPM -> 152 BPM pour intensifier la pression
        const elapsed = Math.max(0, now - tensionStartedAt);
        const bpm = 136 + clamp(elapsed / 22, 0, 1) * 16;
        const stepDur = (60 / bpm) / 4; // doubles-croches
        if (tensionNextTime < now - 0.15) tensionNextTime = now + 0.02;
        while (tensionNextTime <= now + 0.22) {
          playVolcanoPressureStep(tensionStep, tensionNextTime);
          tensionStep++;
          tensionNextTime += stepDur;
        }
      };

      scheduleAhead();
      tensionTimerId = setInterval(scheduleAhead, 70);
    }

    function setTensionMode(mode, active, meta = {}) {
      const nextMode = active ? String(mode || "volcano_minigame") : "";
      if (nextMode === tensionMode) return;
      tensionMode = nextMode;
      if (tensionMode) {
        userUnlocked = true;
        const c = ensureGraph();
        if (c && c.state === "suspended") {
          try { c.resume().catch(() => {}); } catch (_e) {}
        }
        stopMoodSequencer();
        applyMixTargets(0.10);
        triggerAccent("volcano_alert");
        startTensionSequencer();
      } else {
        stopTensionSequencer();
        applyMixTargets(0.35);
        if (meta && meta.won !== undefined) {
          triggerAccent(meta.won ? "minigd_win" : "minigd_lose");
        }
        if (!isMusicMuted() && !suspended && userUnlocked && !cinematicActive && !isOverlayDomBlocking()) {
          if (currentMood === "pizzicato" || currentMood === "scifi") {
            startMoodSequencer(0.35);
          }
        }
      }
    }

    function triggerFlightPhase(phase, meta = {}) {
      const p = String(phase || "");
      if (p === "takeoff") triggerAccent("flight_takeoff", meta);
      else if (p === "transit") triggerAccent("flight_transit", meta);
      else if (p === "landing") triggerAccent("flight_landing", meta);
    }

    function triggerAccent(kind, meta = {}) {
      if (isMusicMuted() || suspended || cinematicActive) return;
      if (!userUnlocked) return;
      const c = ensureGraph();
      if (!c) return;

      const nowMs = Date.now();
      const k = String(kind || "");
      const highPriority = k === "biome_arrival" || k === "quest_complete" || k === "level_up"
        || k === "anchor_discovered" || k === "unlock_horizon" || k === "flight_takeoff"
        || k === "flight_transit" || k === "flight_landing" || k === "volcano_alert"
        || k === "orbital_drop" || k === "extraction_swell" || k === "objective_complete"
        || k === "encounter_alert" || k === "capture_success" || k === "ftl_jump"
        || k === "extension_reveal";
      if (!highPriority && (nowMs - lastGlobalAccentMs) < 380) return;

      const perKindCooldowns = {
        region_cross: 6000,
        ship_enter: 2200,
        ship_exit: 2200,
        combat_resolve: 6500,
        dialogue_start: 1600,
        dialogue_end: 1600,
        flight_takeoff: 600,
        flight_transit: 600,
        flight_landing: 600,
        volcano_alert: 500,
        ship_boost: 1600,
        tactical_alert: 2400,
        capture_tension: 450,
        tactical_crit: 900,
        first_discovery: 1200,
        quest_step: 1500,
        craft_fail: 650,
      };
      const cd = perKindCooldowns[k] || 700;
      const prevAt = lastAccentByKey.get(k) || 0;
      if ((nowMs - prevAt) < cd) return;
      lastAccentByKey.set(k, nowMs);
      lastGlobalAccentMs = nowMs;

      const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
      const v1 = profile.primaryVoice || "crystalPulse";
      const v2 = profile.secondaryVoice || "nebulaVox";

      if (k === "flight_takeoff") {
        // Décollage spatial sci-fi : montée harmonique + arpège d'ignition vers les étoiles
        duckBackgroundBriefly(0.45, 1.4);
        playSciFiSweep(110, 440, 0.95, 0.088, "sawtooth", 3.6);
        playScaledNotes(profile, [0, 2, 4, 7, 9], 0, "crystalPulse", 0.085, 1.15, 0.080);
      } else if (k === "flight_transit") {
        // Hyperespace : halo de quinte cosmique chatoyant
        playSciFiSweep(330, 520, 0.55, 0.055, "triangle", 2.2);
        playScaledNotes(profile, [0, 4, 7], 12, "nebulaVox", 0.11, 1.4, 0.068);
      } else if (k === "flight_landing") {
        // Rentrée atmosphérique + accord de pose dans la tonalité du nouveau biome
        duckBackgroundBriefly(0.48, 1.4);
        playSciFiSweep(380, 96, 0.85, 0.075, "triangle", 2.8);
        playScaledNotes(profile, [7, 4, 2, 0], 0, v1, 0.12, 1.55, 0.082);
      } else if (k === "volcano_alert") {
        // Stinger d'alerte volcanique à l'entrée d'un mini-jeu du volcan
        duckBackgroundBriefly(0.35, 0.9);
        playSciFiSweep(460, 120, 0.42, 0.11, "sawtooth", 4.5);
        playVoiceNote("laserChime", midiToHz(62), c.currentTime + 0.02, 0.35, 0.095, -0.3, true);
        playVoiceNote("laserChime", midiToHz(63), c.currentTime + 0.12, 0.42, 0.105, 0.3, true);
      } else if (k === "biome_arrival") {
        duckBackgroundBriefly(0.55, 1.3);
        playScaledNotes(profile, [0, 2, 4, 7], 0, v1, 0.13, 1.65, 0.082);
        playScaledNotes(profile, [0, 4], 0, v2, 0.18, 2.0, 0.052);
      } else if (k === "region_cross") {
        duckBackgroundBriefly(0.68, 1.0);
        playScaledNotes(profile, [0, 4, 7], 0, v2, 0.15, 1.45, 0.064);
      } else if (k === "ship_takeoff") {
        duckBackgroundBriefly(0.62, 0.95);
        playSciFiSweep(130, 340, 0.55, 0.068, "triangle", 2.8);
        playScaledNotes(profile, [0, 2, 4, 7], 0, "crystalPulse", 0.085, 0.95, 0.070);
      } else if (k === "ship_land") {
        duckBackgroundBriefly(0.65, 0.9);
        playSciFiSweep(280, 110, 0.50, 0.058, "triangle", 2.4);
        playScaledNotes(profile, [4, 2, 0], 0, v2, 0.10, 1.15, 0.066);
      } else if (k === "ship_enter") {
        playScaledNotes(profile, [2, 0], 0, "telemetryPing", 0.10, 0.85, 0.054);
      } else if (k === "ship_exit") {
        playScaledNotes(profile, [0, 4], 0, "crystalPulse", 0.095, 0.95, 0.058);
      } else if (k === "anchor_discovered") {
        duckBackgroundBriefly(0.50, 1.4);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "laserChime", 0.11, 1.75, 0.085);
        playScaledNotes(profile, [0, 4], 0, "nebulaVox", 0.15, 1.9, 0.058);
      } else if (k === "craft_new") {
        duckBackgroundBriefly(0.60, 1.0);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "crystalPulse", 0.08, 1.25, 0.080);
      } else if (k === "quest_complete" || k === "level_up") {
        duckBackgroundBriefly(0.44, 1.6);
        playScaledNotes(profile, [0, 2, 4, 6, 7], 12, "crystalPulse", 0.10, 1.65, 0.090);
        playScaledNotes(profile, [0, 4, 7], 0, "nebulaVox", 0.14, 2.1, 0.058);
      } else if (k === "unlock_horizon") {
        duckBackgroundBriefly(0.48, 1.5);
        playSciFiSweep(190, 520, 0.65, 0.062, "triangle", 2.6);
        playScaledNotes(profile, [0, 4, 7, 9], 12, "laserChime", 0.12, 1.7, 0.086);
      } else if (k === "dialogue_start") {
        playScaledNotes(profile, [0, 4], 12, "telemetryPing", 0.085, 0.72, 0.046);
      } else if (k === "dialogue_end") {
        playScaledNotes(profile, [4, 0], 12, v2, 0.09, 0.75, 0.040);
      } else if (k === "minigd_win") {
        duckBackgroundBriefly(0.50, 1.4);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "crystalPulse", 0.095, 1.45, 0.084);
      } else if (k === "minigd_lose") {
        duckBackgroundBriefly(0.60, 1.1);
        playScaledNotes(profile, [3, 2, 0], 0, "nebulaVox", 0.15, 1.1, 0.062);
      } else if (k === "pivot_mystery") {
        duckBackgroundBriefly(0.48, 1.6);
        playScaledNotes(profile, [0, 3, 6, 7], 0, "glassBell", 0.17, 2.1, 0.078);
      } else if (k === "combat_resolve") {
        playScaledNotes(profile, [4, 0], -12, "synthPluck", 0.085, 0.52, 0.046);
      } else if (k === "first_discovery") {
        // Première découverte d'une ressource au sol : étincelle cristalline sci-fi
        duckBackgroundBriefly(0.68, 0.8);
        playScaledNotes(profile, [0, 4, 7], 12, "crystalPulse", 0.075, 1.05, 0.072);
      } else if (k === "quest_step") {
        // Progression d'étape de quête : carillon télémétrique ascendant
        duckBackgroundBriefly(0.64, 0.9);
        playScaledNotes(profile, [0, 2, 4], 12, "telemetryPing", 0.09, 0.95, 0.074);
      } else if (k === "craft_fail") {
        // Court-circuit synthé léger sur assemblage raté
        playSciFiSweep(280, 125, 0.28, 0.062, "sawtooth", 3.4);
        playVoiceNote("synthPluck", midiToHz(profile.rootMidi - 1), c.currentTime + 0.06, 0.25, 0.055, 0, true);
        notifyAudioGlitch("craft_fail", 0.45, 0.15, 0);
      } else if (k === "extension_reveal") {
        // Révélation d'une nouvelle extension / carte titre
        duckBackgroundBriefly(0.46, 1.5);
        playSciFiSweep(170, 540, 0.65, 0.068, "triangle", 2.8);
        playScaledNotes(profile, [0, 2, 4, 7, 9], 12, "laserChime", 0.095, 1.55, 0.082);
      } else if (k === "ship_boost") {
        // Boost plasma en pilotage du vaisseau
        playSciFiSweep(140, 460, 0.48, 0.078, "sawtooth", 3.8);
        playScaledNotes(profile, [0, 4], 12, "crystalPulse", 0.07, 0.65, 0.060);
      } else if (k === "orbital_drop") {
        // Drop pod orbital (Helldive) : sifflement de descente + impact sub
        duckBackgroundBriefly(0.50, 1.1);
        playSciFiSweep(680, 72, 0.58, 0.095, "sawtooth", 4.0);
        playVoiceNote("softBrass", midiToHz(profile.rootMidi), c.currentTime + 0.35, 0.75, 0.078, 0, true);
      } else if (k === "tactical_alert") {
        // Alerte tactique / balise de détresse (Helldive)
        duckBackgroundBriefly(0.62, 0.9);
        playVoiceNote("telemetryPing", midiToHz(profile.rootMidi + 19), c.currentTime + 0.01, 0.24, 0.076, -0.3, true);
        playVoiceNote("telemetryPing", midiToHz(profile.rootMidi + 19), c.currentTime + 0.16, 0.32, 0.082, 0.3, true);
      } else if (k === "extraction_swell") {
        // Arrivée navette d'extraction (Helldive)
        duckBackgroundBriefly(0.44, 1.5);
        playSciFiSweep(150, 480, 0.82, 0.075, "triangle", 2.6);
        playScaledNotes(profile, [0, 4, 7, 9], 0, "softBrass", 0.12, 1.5, 0.080);
      } else if (k === "objective_complete") {
        // Objectif accompli (Helldive)
        duckBackgroundBriefly(0.50, 1.3);
        playScaledNotes(profile, [0, 2, 4, 7], 12, "crystalPulse", 0.09, 1.35, 0.084);
      } else if (k === "encounter_alert") {
        // Rencontre dino sauvage (Dino Capture)
        duckBackgroundBriefly(0.54, 1.0);
        playSciFiSweep(220, 560, 0.34, 0.075, "sawtooth", 3.5);
        playScaledNotes(profile, [0, 4, 7], 12, "laserChime", 0.075, 0.85, 0.078);
      } else if (k === "capture_tension") {
        // Impulsion montante de verrouillage capsule (Dino Capture)
        playSciFiSweep(260, 620, 0.24, 0.064, "triangle", 3.2);
        playVoiceNote("telemetryPing", midiToHz(profile.rootMidi + 19), c.currentTime + 0.08, 0.32, 0.068, 0, true);
      } else if (k === "capture_success") {
        // Capture réussie / victoire combat (Dino Capture, FTL, Jurassik Tactics)
        duckBackgroundBriefly(0.45, 1.5);
        playScaledNotes(profile, [0, 2, 4, 7, 9], 12, "crystalPulse", 0.095, 1.5, 0.086);
        playScaledNotes(profile, [0, 4, 7], 0, "nebulaVox", 0.14, 1.85, 0.056);
      } else if (k === "ko_down") {
        // KO / extinction système douce
        duckBackgroundBriefly(0.58, 1.1);
        playSciFiSweep(320, 88, 0.55, 0.072, "triangle", 2.4);
        playScaledNotes(profile, [4, 2, 0], 0, "nebulaVox", 0.13, 0.95, 0.058);
      } else if (k === "ftl_jump") {
        // Saut hyperespace FTL (Titanosaure FTL)
        duckBackgroundBriefly(0.42, 1.5);
        playSciFiSweep(120, 740, 0.88, 0.090, "sawtooth", 3.8);
        playScaledNotes(profile, [0, 4, 7, 11], 12, "nebulaVox", 0.10, 1.65, 0.076);
      } else if (k === "tactical_crit") {
        // Coup critique tactique (Jurassik Tactics)
        playSciFiSweep(340, 880, 0.22, 0.072, "sawtooth", 3.6);
        playScaledNotes(profile, [4, 7], 12, "laserChime", 0.06, 0.65, 0.074);
      }
      if (meta && meta.silent) return;
    }

    function resolveScaleMidi(rootMidi, scale, chordRootSemi, deg, octaveOffset = 0) {
      const s = Array.isArray(scale) && scale.length ? scale : [0, 2, 4, 6, 7, 9, 11];
      const d = Math.round(Number(deg) || 0);
      const oct = Math.floor(d / s.length) * 12;
      const pos = ((d % s.length) + s.length) % s.length;
      const midi = (Number(rootMidi) || 60) + (Number(chordRootSemi) || 0) + (Number(octaveOffset) || 0) + s[pos] + oct;
      return clamp(midi, 24, 108);
    }

    function computeMoodDurationSec(moodId, isFirst = false) {
      const range = isFirst
        ? FIRST_MOOD_DURATION_RANGE_SEC
        : (MOOD_DURATION_RANGE_SEC[moodId] || [75, 108]);
      return Math.round(range[0] + Math.random() * (range[1] - range[0]));
    }

    function getCurrentAirScale() {
      if (currentMood === "ambient") return 1.0;
      if (currentMood === "pizzicato") {
        const pizz = BIOME_PIZZICATO_PROFILES[currentProfileId] || BIOME_PIZZICATO_PROFILES.plaine_astrale;
        return clamp(pizz.airScale ?? 0.40, 0.15, 0.85);
      }
      const scifi = BIOME_SCIFI_PROFILES[currentProfileId] || BIOME_SCIFI_PROFILES.plaine_astrale;
      return clamp(scifi.airScale ?? 0.44, 0.15, 0.90);
    }

    function getCurrentReverbWet(profile) {
      const p = profile || BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
      if (currentMood === "pizzicato") {
        const pizz = BIOME_PIZZICATO_PROFILES[currentProfileId] || BIOME_PIZZICATO_PROFILES.plaine_astrale;
        return pizz.reverbWet ?? 0.34;
      }
      if (currentMood === "scifi") {
        const scifi = BIOME_SCIFI_PROFILES[currentProfileId] || BIOME_SCIFI_PROFILES.plaine_astrale;
        return scifi.reverbWet ?? 0.46;
      }
      return p.reverbWet ?? 0.48;
    }

    function getActiveStyleLabel() {
      const scifi = BIOME_SCIFI_PROFILES[currentProfileId] || BIOME_SCIFI_PROFILES.plaine_astrale;
      if (currentMood === "scifi") return scifi.styleLabel || "Signature Sci-Fi";
      return MOOD_LABELS[currentMood] || "Ambiance étrange";
    }

    function pickNextMood() {
      const recent2 = moodHistory.slice(-2);
      const fresh = MOOD_IDS.filter((id) => id !== currentMood && !recent2.includes(id));
      if (fresh.length) return fresh[0];
      const others = MOOD_IDS.filter((id) => id !== currentMood);
      return others[Math.floor(Math.random() * others.length)] || "ambient";
    }

    function dipMoodBedBriefly(dipGain = 0.30, holdSec = 0.55) {
      if (!ac || !moodBedGain) return;
      try {
        const now = ac.currentTime;
        smoothParamTarget(moodBedGain.gain, clamp(dipGain, 0.15, 1.0), now, 0.16);
        moodBedGain.gain.setTargetAtTime(1.0, now + holdSec, 0.36);
      } catch (_e) {}
    }

    // --- Séquenceur "Pizzicato espiègle" (mélodico-rythmique, mystérieux mais enjoué) ---
    function playPizzicatoStep(profile, pizzProfile, stepIdx, t, stepDur) {
      if (!ac || isMusicMuted() || suspended) return;
      const stepsPerBar = pizzProfile.stepsPerBar || 16;
      const bar = Math.floor(stepIdx / stepsPerBar);
      const barInForm = bar % 8;
      const stepInBar = stepIdx % stepsPerBar;
      const chordRoots = Array.isArray(pizzProfile.chordRoots) && pizzProfile.chordRoots.length ? pizzProfile.chordRoots : [0];
      const chordRoot = chordRoots[bar % chordRoots.length];
      const scale = pizzProfile.scale || profile.scale || [0, 2, 4, 6, 7, 9, 11];
      const rootMidi = pizzProfile.rootMidi || profile.rootMidi || 60;
      const bassOctShift = rootMidi >= 60 ? -24 : -12;

      // 1. Basse pizzicato sautillante sur la pointe des pieds
      const bassDeg = Array.isArray(pizzProfile.bassPattern) ? pizzProfile.bassPattern[stepInBar] : null;
      if (bassDeg !== null && bassDeg !== undefined) {
        let bassMidi = resolveScaleMidi(rootMidi, scale, chordRoot, bassDeg, bassOctShift);
        if ((barInForm === 3 || barInForm === 7) && stepInBar >= Math.floor(stepsPerBar * 0.65)) {
          bassMidi = clamp(bassMidi + 7, 26, 62);
        }
        const isDownbeat = stepInBar === 0;
        playVoiceNote("pizzBass", midiToHz(bassMidi), t, stepDur * 1.65, isDownbeat ? 0.088 : 0.068, -0.10, false);
      }

      // 2. Mélodie pizzicato A / B + pause espiègle en mesure 6 + double-stops en mesure 7
      let melEntry = null;
      if (barInForm < 4) {
        melEntry = Array.isArray(pizzProfile.melodyA) ? pizzProfile.melodyA[stepInBar] : null;
      } else if (barInForm === 4 || barInForm === 5) {
        melEntry = Array.isArray(pizzProfile.melodyB) ? pizzProfile.melodyB[stepInBar] : null;
      } else if (barInForm === 6) {
        // Mesure 6 : pause malicieuse « sur la pointe des pieds »
        if (stepInBar === 0 || stepInBar === Math.floor(stepsPerBar * 0.5)) {
          const sparkMidi = resolveScaleMidi(rootMidi, scale, chordRoot, stepInBar === 0 ? 4 : 6, 12);
          playVoiceNote("pizzSpark", midiToHz(sparkMidi), t, stepDur * 1.4, 0.044, stepInBar === 0 ? -0.32 : 0.32, false);
        }
      } else {
        melEntry = Array.isArray(pizzProfile.melodyA) ? pizzProfile.melodyA[stepInBar] : null;
      }

      if (melEntry !== null && melEntry !== undefined) {
        const isObj = typeof melEntry === "object";
        const deg = isObj ? melEntry.d : melEntry;
        const oct = isObj && Number.isFinite(melEntry.oct) ? melEntry.oct : 0;
        const isAcc = isObj ? Boolean(melEntry.acc) : (stepInBar % 4 === 0);
        const melMidi = resolveScaleMidi(rootMidi, scale, chordRoot, deg, oct);
        const noteDur = stepDur * ((isObj && melEntry.stac) ? 1.15 : 1.75);
        const pan = (((stepInBar % 4) - 1.5) * 0.16);
        const graceOffset = (isObj && Number.isFinite(melEntry.grace))
          ? melEntry.grace
          : (isAcc && Math.random() < (pizzProfile.mysteryChromatic || 0.25) * 0.38 ? (Math.random() < 0.5 ? -1 : 1) : 0);

        if (graceOffset !== 0) {
          const graceT = Math.max(ac.currentTime + 0.005, t - 0.042);
          const graceMidi = clamp(melMidi + graceOffset, 30, 104);
          playVoiceNote("pizzicato", midiToHz(graceMidi), graceT, 0.085, 0.036, pan - 0.08, false);
        }
        playVoiceNote("pizzicato", midiToHz(melMidi), t, noteDur, isAcc ? 0.072 : 0.056, pan, false);

        if ((barInForm === 5 || barInForm === 7) && isAcc) {
          const harmMidi = resolveScaleMidi(rootMidi, scale, chordRoot, deg + 2, oct);
          playVoiceNote("pizzSpark", midiToHz(harmMidi), t + 0.008, noteDur * 0.9, 0.034, -pan, false);
        }
      }

      // 3. Contre-chant discret dans le timbre signature du biome (mesures 2, 3, 7)
      if (barInForm === 2 || barInForm === 3 || barInForm === 7) {
        const cntDeg = Array.isArray(pizzProfile.counterPattern) ? pizzProfile.counterPattern[stepInBar] : null;
        if (cntDeg !== null && cntDeg !== undefined) {
          const cntMidi = resolveScaleMidi(rootMidi, scale, chordRoot, cntDeg, 0);
          const cVoice = pizzProfile.counterVoice || "celesta";
          playVoiceNote(cVoice, midiToHz(cntMidi), t, stepDur * 2.2, 0.042, 0.34, false);
        }
      }

      // 4. Percussion légère espiègle selon le style du biome
      const pStyle = pizzProfile.percStyle || "woodblock";
      if (pStyle === "shaker_tiptoe") {
        if (stepInBar % 2 === 1) playPercHit("crispHat", t, 0.022, (stepInBar % 4 === 3 ? 0.24 : -0.24), stepInBar % 4 === 3);
        if (stepInBar === 4 || stepInBar === 12) playPercHit("woodblock", t, 0.030, 0.16, stepInBar === 12);
      } else if (pStyle === "tribal_tap") {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
          playPercHit("laserBongo", t, 0.042, stepInBar < 8 ? -0.22 : 0.22, stepInBar === 0 || stepInBar === 10);
        }
        if (stepInBar === 4 || stepInBar === 12) playPercHit("rimClick", t, 0.030, 0.18, true);
      } else if (pStyle === "crystal_tick") {
        if (stepInBar % 3 === 2) playPercHit("glitchTick", t, 0.024, (stepInBar % 2 === 0 ? -0.3 : 0.3), stepInBar === 5);
        if (stepInBar === 0 || stepInBar === 6) playPercHit("waltzBrush", t, 0.026, 0, stepInBar === 0);
      } else if (pStyle === "bubble_pop") {
        if (stepInBar === 3 || stepInBar === 7 || stepInBar === 11 || stepInBar === 15) {
          playPercHit("hydroPop", t, 0.038, (stepInBar % 8 === 3 ? -0.28 : 0.28), stepInBar === 15);
        }
        if (stepInBar === 4 || stepInBar === 12) playPercHit("waltzBrush", t, 0.026, 0, false);
      } else if (pStyle === "clockwork") {
        if (stepInBar % 4 === 0) playPercHit("rimClick", t, 0.028, -0.20, stepInBar === 4 || stepInBar === 12);
        if (stepInBar % 4 === 2) playPercHit("glitchTick", t, 0.020, 0.25, false);
      } else if (pStyle === "waltz_brush") {
        if (stepInBar === 0) playPercHit("woodblock", t, 0.026, -0.15, false);
        if (stepInBar === 4 || stepInBar === 8) playPercHit("waltzBrush", t, 0.032, stepInBar === 4 ? -0.22 : 0.22, stepInBar === 4);
      } else if (pStyle === "sonar_rim") {
        if (stepInBar === 0 || stepInBar === 6 || (stepsPerBar > 12 && stepInBar === 12)) {
          playPercHit("rimClick", t, 0.030, 0.22, stepInBar === 0);
        }
        if (stepInBar % 4 === 2) playPercHit("crispHat", t, 0.020, -0.22, false);
      } else if (pStyle === "spark_snap") {
        if (stepInBar === 4 || stepInBar === 12) playPercHit("rimClick", t, 0.034, 0.25, true);
        if (stepInBar === 2 || stepInBar === 7 || stepInBar === 10 || stepInBar === 14) {
          playPercHit("glitchTick", t, 0.022, -0.24, stepInBar === 7);
        }
      } else if (pStyle === "cave_tap") {
        if (stepInBar === 0 || stepInBar === 8) playPercHit("woodblock", t, 0.028, -0.2, false);
        if (stepInBar === 6 || stepInBar === 14) playPercHit("rimClick", t, 0.026, 0.28, stepInBar === 14);
      } else {
        // woodblock par défaut
        if (stepInBar % 4 === 0) playPercHit("woodblock", t, 0.032, (stepInBar === 4 || stepInBar === 12) ? 0.22 : -0.18, stepInBar === 4 || stepInBar === 12);
        if (stepInBar % 2 === 1) playPercHit("crispHat", t, 0.018, 0.15, false);
      }
    }

    // --- Séquenceur "Signature Sci-Fi" (16 archétypes originaux très différenciés) ---
    function playSciFiStep(profile, scifiProfile, stepIdx, t, stepDur) {
      if (!ac || isMusicMuted() || suspended) return;
      const stepsPerBar = scifiProfile.stepsPerBar || 16;
      const bar = Math.floor(stepIdx / stepsPerBar);
      const barInForm = bar % 8;
      const section = Math.floor(bar / 8) % 2;
      const stepInBar = stepIdx % stepsPerBar;
      const chordRoots = Array.isArray(scifiProfile.chordRoots) && scifiProfile.chordRoots.length ? scifiProfile.chordRoots : [0];
      const chordRoot = chordRoots[bar % chordRoots.length];
      const scale = scifiProfile.scale || profile.scale || [0, 2, 4, 6, 7, 9, 11];
      const rootMidi = scifiProfile.rootMidi || profile.rootMidi || 60;
      const bassOctShift = rootMidi >= 60 ? -24 : -12;
      const archetype = scifiProfile.archetype || "berlin_arp";

      // 1. Basse Sci-Fi
      const bassDeg = Array.isArray(scifiProfile.bassPattern) ? scifiProfile.bassPattern[stepInBar] : null;
      if (bassDeg !== null && bassDeg !== undefined) {
        const bMidi = resolveScaleMidi(rootMidi, scale, chordRoot, bassDeg, bassOctShift);
        const bDur = (archetype === "hydro_downtempo" || archetype === "ftl_odyssey")
          ? stepDur * 2.2
          : (archetype === "cavern_synth_dungeon" ? stepDur * 3.1 : stepDur * 1.45);
        playVoiceNote(scifiProfile.bassVoice || "synthPluck", midiToHz(bMidi), t, bDur, 0.072, -0.06, false);
      }

      // 2. Arpège / Séquence polyrythmique caractéristique de l'archétype
      const arpSeq = Array.isArray(scifiProfile.arpSeq) && scifiProfile.arpSeq.length ? scifiProfile.arpSeq : [0, 4, 7];
      const arpDeg = arpSeq[stepIdx % arpSeq.length];
      let playArp = false;
      let arpOct = rootMidi < 54 ? 12 : 0;
      let arpVol = 0.048;
      let arpDur = stepDur * 1.5;
      let arpPan = (((stepIdx % 5) - 2) * 0.22);

      if (archetype === "berlin_arp") {
        playArp = (section === 0) ? (stepInBar % 2 === 0 || stepInBar === 7 || stepInBar === 15) : true;
        arpVol = (stepInBar % 4 === 0) ? 0.056 : 0.038;
        arpPan = Math.sin(stepIdx * 0.42) * 0.55;
      } else if (archetype === "cryo_idmbells") {
        playArp = (stepIdx % 3 === 0 || (section === 1 && stepInBar === 10));
        arpOct = 12;
        arpDur = stepDur * 2.6;
        arpVol = 0.046;
        arpPan = (stepIdx % 2 === 0 ? -0.48 : 0.48);
      } else if (archetype === "bio_polyrhythm") {
        playArp = (stepInBar % 3 === 0);
        arpOct = 12;
        arpVol = 0.052;
      } else if (archetype === "orbital_tactical") {
        playArp = (stepIdx % 3 === 0 || (barInForm % 4 === 3 && stepInBar >= 12));
        arpOct = 12;
        arpDur = stepDur * 1.2;
        arpVol = 0.044;
      } else if (archetype === "glitch_transmission") {
        const dropRoll = Math.random();
        playArp = (stepInBar % 2 === 0 || stepInBar === 11) && dropRoll > 0.26;
        arpOct = dropRoll > 0.82 ? 24 : 12;
        arpDur = stepDur * 1.1;
        if (playArp && dropRoll > 0.86) {
          const stutterMidi = resolveScaleMidi(rootMidi, scale, chordRoot, arpDeg + 2, arpOct);
          playVoiceNote(scifiProfile.arpVoice || "telemetryPing", midiToHz(stutterMidi), t + stepDur * 0.48, stepDur * 0.7, 0.032, -arpPan, false);
        }
        if (stepInBar === 0 && barInForm % 4 === 2 && Math.random() < (scifiProfile.glitchChance || 0.14)) {
          notifyAudioGlitch("scifi_epave", 0.32, 0.14, Math.max(0, t - ac.currentTime));
        }
      } else if (archetype === "holo_chess") {
        playArp = (stepInBar % 2 === 0 || stepInBar === 7);
        arpOct = 12;
        arpVol = 0.050;
      } else if (archetype === "orbital_horizon") {
        playArp = (stepInBar % 2 === 0 || (barInForm % 2 === 1 && stepInBar >= 12));
        arpPan = Math.sin(stepIdx * 0.45) * 0.62;
        arpDur = stepDur * 1.9;
      } else if (archetype === "vapor_arcade") {
        playArp = (stepInBar % 2 === 0 || (barInForm % 4 === 3 && stepInBar >= 8));
        arpVol = 0.044;
      } else {
        playArp = (stepInBar % 2 === 0 || (barInForm % 4 === 3 && stepInBar >= stepsPerBar - 4));
      }

      if (playArp) {
        const arpMidi = resolveScaleMidi(rootMidi, scale, chordRoot, arpDeg, arpOct);
        playVoiceNote(scifiProfile.arpVoice || "crystalPulse", midiToHz(arpMidi), t, arpDur, arpVol, arpPan, false);
      }

      // 3. Lead / Thérémine / Dub / Stab mélodique
      const leadDeg = Array.isArray(scifiProfile.leadPattern) ? scifiProfile.leadPattern[stepInBar] : null;
      const leadActiveBar = (archetype === "cosmic_carousel" || archetype === "retro_safari_synth" || archetype === "vapor_arcade")
        ? true
        : (barInForm % 2 === 1 || section === 1);
      if (leadActiveBar && leadDeg !== null && leadDeg !== undefined) {
        const leadOct = rootMidi < 55 ? 12 : 0;
        const lMidi = resolveScaleMidi(rootMidi, scale, chordRoot, leadDeg, leadOct);
        const lDur = (scifiProfile.leadVoice === "theremin" || scifiProfile.leadVoice === "moogLead" || scifiProfile.leadVoice === "nebulaVox")
          ? stepDur * 3.2
          : stepDur * 2.0;
        playVoiceNote(scifiProfile.leadVoice || "moogLead", midiToHz(lMidi), t, lDur, 0.056, 0.24, false);
      }

      // 4. Accords / Stabs Sci-Fi sur chordSteps
      const chordSteps = Array.isArray(scifiProfile.chordSteps) ? scifiProfile.chordSteps : [];
      if (chordSteps.includes(stepInBar) && (barInForm % 2 === 0 || archetype === "bio_polyrhythm" || archetype === "cosmic_carousel")) {
        if (archetype === "bio_polyrhythm") {
          const dubMidi = resolveScaleMidi(rootMidi, scale, chordRoot, 0, 12);
          playVoiceNote("dubChord", midiToHz(dubMidi), t, stepDur * 2.4, 0.048, -0.25, false);
        } else if (archetype === "cosmic_carousel" && stepInBar > 0) {
          const w1 = resolveScaleMidi(rootMidi, scale, chordRoot, 2, 0);
          const w2 = resolveScaleMidi(rootMidi, scale, chordRoot, 4, 0);
          playVoiceNote("rhodes", midiToHz(w1), t, stepDur * 1.9, 0.036, -0.24, false);
          playVoiceNote("rhodes", midiToHz(w2), t, stepDur * 1.9, 0.036, 0.24, false);
        } else {
          const c1 = resolveScaleMidi(rootMidi, scale, chordRoot, 0, rootMidi < 54 ? 12 : 0);
          const c2 = resolveScaleMidi(rootMidi, scale, chordRoot, 4, rootMidi < 54 ? 12 : 0);
          const padVoice = (archetype === "orbital_tactical" || archetype === "cavern_synth_dungeon") ? "softBrass" : "nebulaVox";
          playVoiceNote(padVoice, midiToHz(c1), t, stepDur * 4.5, 0.038, -0.30, false);
          playVoiceNote(padVoice, midiToHz(c2), t, stepDur * 4.5, 0.034, 0.30, false);
        }
      }

      // 5. Percussions Sci-Fi dédiées
      const dp = scifiProfile.drumPattern || {};
      if (Array.isArray(dp.kick) && dp.kick.includes(stepInBar)) {
        playPercHit("subKick", t, 0.095, 0, stepInBar === 0);
      }
      if (Array.isArray(dp.snare) && dp.snare.includes(stepInBar)) {
        playPercHit("electroSnare", t, 0.052, 0.08, stepInBar === 12);
      }
      if (Array.isArray(dp.hat) && dp.hat.includes(stepInBar)) {
        playPercHit("crispHat", t, 0.024, (stepInBar % 4 === 2 ? 0.22 : -0.22), stepInBar % 4 === 2);
      }
      if (Array.isArray(dp.rim) && dp.rim.includes(stepInBar)) {
        playPercHit("rimClick", t, 0.034, -0.22, stepInBar === 4);
      }
      if (Array.isArray(dp.bongo) && dp.bongo.includes(stepInBar)) {
        playPercHit("laserBongo", t, 0.044, stepInBar < 8 ? -0.28 : 0.28, stepInBar === 2 || stepInBar === 10);
      }
      if (Array.isArray(dp.metal) && dp.metal.includes(stepInBar)) {
        playPercHit("metalClang", t, 0.038, 0.26, stepInBar === 4);
      }
      if (Array.isArray(dp.pop) && dp.pop.includes(stepInBar)) {
        playPercHit("hydroPop", t, 0.040, (stepInBar % 2 === 0 ? -0.3 : 0.3), false);
      }
      if (Array.isArray(dp.glitch) && dp.glitch.includes(stepInBar)) {
        playPercHit("glitchTick", t, 0.026, (stepInBar % 2 === 0 ? -0.35 : 0.35), stepInBar === 7);
      }
      if (Array.isArray(dp.brush) && dp.brush.includes(stepInBar)) {
        playPercHit("waltzBrush", t, 0.034, stepInBar === 4 ? -0.2 : 0.2, stepInBar === 4);
      }
    }

    function stopMoodSequencer() {
      if (moodSeqTimerId !== null) {
        clearInterval(moodSeqTimerId);
        moodSeqTimerId = null;
      }
    }

    function startMoodSequencer(delaySec = 0.08) {
      stopMoodSequencer();
      if (currentMood !== "pizzicato" && currentMood !== "scifi") return;
      const c = ensureGraph();
      if (!c || isMusicMuted() || suspended || tensionMode || !userUnlocked || cinematicActive || isOverlayDomBlocking()) return;
      moodSeqStep = 0;
      moodSeqNextTime = c.currentTime + Math.max(0.04, delaySec);

      const scheduleAhead = () => {
        if (!ac || isMusicMuted() || suspended || tensionMode || cinematicActive || isOverlayDomBlocking()) return;
        if (currentMood !== "pizzicato" && currentMood !== "scifi") return;

        const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
        const moodProf = currentMood === "pizzicato"
          ? (BIOME_PIZZICATO_PROFILES[currentProfileId] || BIOME_PIZZICATO_PROFILES.plaine_astrale)
          : (BIOME_SCIFI_PROFILES[currentProfileId] || BIOME_SCIFI_PROFILES.plaine_astrale);
        const bpm = moodProf.bpm || 108;
        const stepsPerBar = moodProf.stepsPerBar || 16;
        const swing = clamp(moodProf.swing || 0, 0, 0.28);
        const stepDur = (60 / bpm) / 4;
        const now = ac.currentTime;

        if (moodSeqNextTime < now - 0.16) moodSeqNextTime = now + 0.04;
        let guard = 0;
        while (moodSeqNextTime <= now + 0.22 && guard < 6) {
          guard++;
          const stepInBar = moodSeqStep % stepsPerBar;
          if (stepInBar === 0 && pendingMoodTarget && pendingMoodTarget !== currentMood) {
            const target = pendingMoodTarget;
            pendingMoodTarget = "";
            applyMoodSwitch(target, { reason: "auto_rotate" });
            return;
          }
          if (currentMood === "pizzicato") {
            playPizzicatoStep(profile, moodProf, moodSeqStep, moodSeqNextTime, stepDur);
          } else {
            playSciFiStep(profile, moodProf, moodSeqStep, moodSeqNextTime, stepDur);
          }
          const mult = (moodSeqStep % 2 === 0) ? (1 + swing) : (1 - swing);
          moodSeqNextTime += stepDur * mult;
          moodSeqStep++;
        }
      };

      scheduleAhead();
      moodSeqTimerId = setInterval(scheduleAhead, 70);
    }

    function applyMoodSwitch(nextMood, opts = {}) {
      const targetMood = MOOD_IDS.includes(nextMood) ? nextMood : "ambient";
      const prevMood = currentMood;
      currentMood = targetMood;
      pendingMoodTarget = "";
      moodElapsedSec = 0;
      moodTargetDurationSec = computeMoodDurationSec(currentMood, false);
      lastMoodClockMs = Date.now();
      if (moodHistory[moodHistory.length - 1] !== currentMood) {
        moodHistory.push(currentMood);
        if (moodHistory.length > 6) moodHistory.shift();
      }

      if (emitHostEvent) {
        try {
          emitHostEvent("audio:mood_changed", {
            mood: currentMood,
            prevMood,
            label: MOOD_LABELS[currentMood],
            styleLabel: getActiveStyleLabel(),
            biomeId: currentProfileId,
            reason: opts.reason || "manual",
          });
        } catch (_e) {}
      }

      if (!ac || isMusicMuted() || suspended || !userUnlocked || tensionMode) return;
      const now = ac.currentTime;
      const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;

      if (!opts.immediate && prevMood !== currentMood) {
        dipMoodBedBriefly(0.30, 0.55);
      }

      stopMoodSequencer();
      if (wetGain) {
        try {
          smoothParamTarget(wetGain.gain, getCurrentReverbWet(profile), now, 0.70);
        } catch (_e) {}
      }
      if (activeAirLayer) {
        updateAirLayerScale(getCurrentAirScale(), 0.75);
      } else {
        startAirLayer(profile, 2.0, getCurrentAirScale());
      }

      if (!opts.immediate && prevMood !== currentMood && !cinematicActive && !isOverlayDomBlocking()) {
        const bridgeVoice = currentMood === "pizzicato"
          ? "pizzicato"
          : (currentMood === "scifi" ? (BIOME_SCIFI_PROFILES[currentProfileId]?.arpVoice || "crystalPulse") : (profile.primaryVoice || "nebulaVox"));
        playScaledNotes(profile, [0, 4], 0, bridgeVoice, 0.14, 0.95, 0.044, false);
      }

      if (currentMood === "ambient") {
        nextPadAt = now + (opts.immediate ? 0.35 : 0.75);
        nextPhraseAt = now + (opts.immediate ? 1.0 : 1.45);
        nextDetailAt = now + 4.2;
      } else if (!cinematicActive && !isOverlayDomBlocking()) {
        startMoodSequencer(opts.immediate ? 0.10 : 0.32);
      }
    }

    function setMood(moodId, opts = {}) {
      const normalized = String(moodId || "").trim().toLowerCase();
      const target = MOOD_IDS.includes(normalized) ? normalized : "ambient";
      if (target === currentMood && !opts.force) return currentMood;
      applyMoodSwitch(target, { reason: opts.reason || "manual", immediate: Boolean(opts.immediate) });
      return currentMood;
    }

    function cycleMood(opts = {}) {
      const idx = MOOD_IDS.indexOf(currentMood);
      const next = MOOD_IDS[(idx + 1) % MOOD_IDS.length];
      return setMood(next, { reason: opts.reason || "cycle", immediate: Boolean(opts.immediate) });
    }

    function advanceMoodClock() {
      const nowMs = Date.now();
      if (!lastMoodClockMs) {
        lastMoodClockMs = nowMs;
        return;
      }
      const dt = Math.min(0.6, Math.max(0, (nowMs - lastMoodClockMs) / 1000));
      lastMoodClockMs = nowMs;
      moodElapsedSec += dt;

      if (moodElapsedSec >= moodTargetDurationSec && !pendingMoodTarget) {
        const nextMood = pickNextMood();
        if (currentMood === "ambient" || moodSeqTimerId === null) {
          applyMoodSwitch(nextMood, { reason: "auto_rotate" });
        } else {
          pendingMoodTarget = nextMood;
        }
      }
    }

    function switchToProfile(nextProfileId, opts = {}) {
      const targetId = BIOME_PROFILES[nextProfileId] ? nextProfileId : "plaine_astrale";
      const changed = targetId !== currentProfileId;
      currentProfileId = targetId;
      const profile = BIOME_PROFILES[currentProfileId];

      // Si on change de biome et que le mood courant joue déjà depuis longtemps, on en profite pour renouveler
      if (changed && !opts.keepMood && moodElapsedSec >= 55) {
        const nextMood = pickNextMood();
        currentMood = nextMood;
        pendingMoodTarget = "";
        moodElapsedSec = 0;
        moodTargetDurationSec = computeMoodDurationSec(currentMood, false);
        if (moodHistory[moodHistory.length - 1] !== currentMood) {
          moodHistory.push(currentMood);
          if (moodHistory.length > 6) moodHistory.shift();
        }
        if (emitHostEvent) {
          try {
            emitHostEvent("audio:mood_changed", {
              mood: currentMood,
              label: MOOD_LABELS[currentMood],
              styleLabel: getActiveStyleLabel(),
              biomeId: currentProfileId,
              reason: "biome_refresh",
            });
          } catch (_e) {}
        }
      }

      if (!ac || isMusicMuted() || suspended) return;
      const now = ac.currentTime;
      if (wetGain) {
        try {
          smoothParamTarget(wetGain.gain, getCurrentReverbWet(profile), now, 0.65);
        } catch (_e) {}
      }
      if (changed || !activeAirLayer) {
        chordIndex = 0;
        phraseStep = 0;
        startAirLayer(profile, opts.immediate ? 1.4 : 2.4, getCurrentAirScale());
        nextPadAt = now + (opts.immediate ? 0.35 : 0.75);
        nextPhraseAt = now + (opts.immediate ? 1.1 : 1.5);
        nextDetailAt = now + 4.5;
        if (!tensionMode && !cinematicActive && !isOverlayDomBlocking()) {
          if (currentMood === "pizzicato" || currentMood === "scifi") {
            startMoodSequencer(opts.immediate ? 0.14 : 0.45);
          } else {
            stopMoodSequencer();
          }
        }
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
      if (cinematicActive || tensionMode || isOverlayDomBlocking()) {
        lastMoodClockMs = Date.now();
        if (moodSeqTimerId !== null) stopMoodSequencer();
        return;
      }

      checkIntegratedRegion();
      advanceMoodClock();

      const profile = BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale;
      const now = c.currentTime;

      if (!activeAirLayer) {
        startAirLayer(profile, 2.0, getCurrentAirScale());
      }

      if (currentMood === "pizzicato" || currentMood === "scifi") {
        if (moodSeqTimerId === null) {
          startMoodSequencer(0.15);
        }
        return;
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
      lastMoodClockMs = Date.now();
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
      applyMixTargets(1.2);
      startScheduler();
      if (tensionMode) {
        startTensionSequencer();
      } else {
        if (!activeAirLayer) {
          startAirLayer(BIOME_PROFILES[currentProfileId] || BIOME_PROFILES.plaine_astrale, 2.0, getCurrentAirScale());
        }
        if ((currentMood === "pizzicato" || currentMood === "scifi") && !cinematicActive && !isOverlayDomBlocking()) {
          startMoodSequencer(0.20);
        }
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
      if (cinematicActive) {
        stopMoodSequencer();
      } else if (!isMusicMuted() && !suspended && userUnlocked && !tensionMode && !isOverlayDomBlocking()) {
        lastMoodClockMs = Date.now();
        if (currentMood === "pizzicato" || currentMood === "scifi") {
          startMoodSequencer(0.25);
        }
      }
    }

    function setExternalFrameActive(flag) {
      externalFrameActive = Boolean(flag);
      applyMixTargets(0.25);
      if (externalFrameActive || isOverlayDomBlocking()) {
        stopMoodSequencer();
      } else if (!isMusicMuted() && !suspended && userUnlocked && !tensionMode && !cinematicActive) {
        lastMoodClockMs = Date.now();
        if (currentMood === "pizzicato" || currentMood === "scifi") {
          startMoodSequencer(0.25);
        }
      }
    }

    function suspend() {
      suspended = true;
      applyMixTargets(0.08);
      stopAirLayer(0.25);
      stopMoodSequencer();
      stopTensionSequencer();
      stopScheduler();
    }

    function resume() {
      suspended = false;
      lastMoodClockMs = Date.now();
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
        if (tensionMode) {
          startTensionSequencer();
        } else if ((currentMood === "pizzicato" || currentMood === "scifi") && !cinematicActive && !isOverlayDomBlocking()) {
          startMoodSequencer(0.25);
        }
      }
    }

    // Abonnements aux événements du jeu (Host v2)
    if (onHostEvent) {
      onHostEvent("audio:music_mute_changed", ({ muted }) => {
        if (muted) {
          applyMixTargets(0.10);
          stopAirLayer(0.35);
          stopMoodSequencer();
          stopTensionSequencer();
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

      onHostEvent("element:collected", (payload) => {
        if (payload && payload.isNew) triggerAccent("first_discovery");
      });

      onHostEvent("element:crafted", (payload) => {
        if (payload && payload.isNew) triggerAccent("craft_new");
      });

      onHostEvent("element:craft_failed", () => triggerAccent("craft_fail"));

      onHostEvent("recipe:unlocked", (payload) => {
        if (payload && payload.isNew) triggerAccent("craft_new");
      });

      onHostEvent("quest:updated", (payload) => {
        if (payload && payload.status !== "completed" && Number(payload.stage) > Number(payload.prevStage || 0)) {
          triggerAccent("quest_step");
        }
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
        if (!tensionMode) {
          triggerAccent(payload.won ? "minigd_win" : "minigd_lose");
        }
      });

      onHostEvent("campaign:pivot_boite_noire", () => triggerAccent("pivot_mystery"));
      onHostEvent("actor:killed", () => triggerAccent("combat_resolve"));
    }

    currentProfileId = resolveProfileId(getActiveBiomeId(), getActiveBiome());
    moodTargetDurationSec = computeMoodDurationSec(currentMood, true);
    installUnlockListeners();

    return {
      syncBiome,
      triggerAccent,
      triggerFlightPhase,
      setTensionMode,
      getTensionMode: () => tensionMode,
      unlockAndResume,
      setCinematicActive,
      setExternalFrameActive,
      suspend,
      resume,
      getCurrentProfileId: () => currentProfileId,
      getProfile: (id) => BIOME_PROFILES[resolveProfileId(id, null)] || null,
      getMood: () => currentMood,
      getMoodLabel: () => getActiveStyleLabel(),
      getMoodState: () => ({
        mood: currentMood,
        label: MOOD_LABELS[currentMood],
        styleLabel: getActiveStyleLabel(),
        biomeId: currentProfileId,
        elapsedSec: Math.round(moodElapsedSec),
        targetDurationSec: moodTargetDurationSec,
        pendingMood: pendingMoodTarget || null,
      }),
      setMood,
      cycleMood,
    };
  }

  window.AssemblageRuntime.BiomeAudioMeta = {
    BIOME_PROFILES,
    BIOME_PIZZICATO_PROFILES,
    BIOME_SCIFI_PROFILES,
    BIOME_ALIASES,
    THEME_FALLBACKS,
    ACCENT_KINDS,
    MOOD_IDS,
    MOOD_LABELS,
    resolveProfileId,
  };
  window.AssemblageRuntime.createBiomeAudio = createBiomeAudio;
})();
