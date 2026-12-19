// Moteur Audio Polyphonique Géorgien & Synchronisation Partition Timeline pour H2 Studio.
// Synthèse vocale formantique multi-voix (A/E/I/O/U), bourdon bani, ornements krimanchuli,
// intonation géorgienne, panoramique spatial et réverbération chapelle procédurale.
(function () {
  const BASE_VOWELS = {
    A: { name: "A", f: [780, 1260, 2500, 3150], gains: [1.0, 0.72, 0.28, 0.20] },
    E: { name: "E", f: [380, 2050, 2900, 3280], gains: [0.85, 0.95, 0.36, 0.22] },
    I: { name: "I", f: [280, 2250, 3050, 3350], gains: [0.80, 0.90, 0.42, 0.24] },
    O: { name: "O", f: [460, 920, 2400, 3020], gains: [1.0, 0.65, 0.22, 0.18] },
    U: { name: "U", f: [310, 760, 2280, 2950], gains: [0.95, 0.52, 0.18, 0.16] }
  };

  const NOTE_SEMITONES = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
  };

  // Déviations en cents par classe de hauteur (tonique Sol = G -> pc 7) pour l'accord géorgien
  // Quintes pures (+2c), quartes pures (-2c), tierces neutres expressives, secondes tendues.
  const GEORGIAN_CENTS_FROM_G = {
    7: 0,    // G  (1/1 tonique)
    8: -12,  // G#/Ab
    9: 4,    // A  (9/8 seconde majeure)
    10: -8,  // Bb (tierce mineure géorgienne expressive)
    11: -10, // B  (tierce majeure pure 5/4)
    0: -2,   // C  (4/3 quarte pure)
    1: 8,    // C#/Db
    2: 2,    // D  (3/2 quinte pure)
    3: 6,    // Eb (sixte mineure)
    4: -8,   // E  (sixte majeure)
    5: -4,   // F  (septième mineure)
    6: 6     // F# (sensible)
  };

  const ROLE_PROFILES = {
    bani: { mainWave: "sawtooth", subWave: "triangle", subRatio: 0.5, formantShift: 0.76, vibratoHz: 4.8, vibratoCents: 11, subMix: 0.66, bellMix: 0.04, qScale: 1.0, brightness: 0.88, atkSec: 0.040, glottalTone: "chest", chorusCents: 7.5, breathMix: 0.08 },
    shua_khma: { mainWave: "sawtooth", subWave: "triangle", subRatio: 1.0035, formantShift: 0.96, vibratoHz: 5.4, vibratoCents: 13, subMix: 0.22, bellMix: 0.10, qScale: 1.0, brightness: 1.0, atkSec: 0.036, glottalTone: "tenor", chorusCents: 5.5, breathMix: 0.07 },
    mtkmeli: { mainWave: "sawtooth", subWave: "triangle", subRatio: 1.0035, formantShift: 1.04, vibratoHz: 5.8, vibratoCents: 14, subMix: 0.14, bellMix: 0.24, qScale: 1.0, brightness: 1.12, atkSec: 0.026, glottalTone: "tenor", chorusCents: 5.0, breathMix: 0.06 },
    krimanchuli: { mainWave: "triangle", subWave: "sine", subRatio: 2.002, formantShift: 1.18, vibratoHz: 6.5, vibratoCents: 18, subMix: 0.08, bellMix: 0.20, qScale: 1.15, brightness: 1.25, atkSec: 0.028, glottalTone: "falsetto", chorusCents: 3.5, breathMix: 0.05 }
  };

  // 1 timbre vocal bien distinct par chanteur (0..7)
  const VOICE_PROFILES = [
    { id: "diplodocus", mainWave: "sawtooth", subWave: "sine", subRatio: 0.5, formantShift: 0.68, vibratoHz: 4.1, vibratoCents: 10, subMix: 0.72, bellMix: 0.03, qScale: 1.0, brightness: 0.88, atkSec: 0.042, glottalTone: "chest", chorusCents: 7.5, breathMix: 0.10 },
    { id: "triceratops", mainWave: "sawtooth", subWave: "triangle", subRatio: 1.004, formantShift: 0.85, vibratoHz: 5.0, vibratoCents: 13, subMix: 0.28, bellMix: 0.08, qScale: 1.12, brightness: 0.96, atkSec: 0.036, glottalTone: "chest", chorusCents: 6.0, breathMix: 0.08 },
    { id: "trex", mainWave: "sawtooth", subWave: "square", subRatio: 1.002, formantShift: 0.98, vibratoHz: 5.7, vibratoCents: 14, subMix: 0.16, bellMix: 0.26, qScale: 1.05, brightness: 1.12, atkSec: 0.022, glottalTone: "tenor", chorusCents: 4.5, breathMix: 0.07 },
    { id: "stegosaure", mainWave: "sawtooth", subWave: "sine", subRatio: 0.997, formantShift: 0.93, vibratoHz: 4.8, vibratoCents: 12, subMix: 0.30, bellMix: 0.14, qScale: 0.95, brightness: 1.02, atkSec: 0.040, glottalTone: "tenor", chorusCents: 6.0, breathMix: 0.08 },
    { id: "parasaurolophus", mainWave: "triangle", subWave: "sawtooth", subRatio: 1.005, formantShift: 1.14, vibratoHz: 5.5, vibratoCents: 15, subMix: 0.22, bellMix: 0.22, qScale: 1.38, brightness: 1.14, atkSec: 0.034, glottalTone: "tenor", chorusCents: 4.5, breathMix: 0.06 },
    { id: "alien", mainWave: "triangle", subWave: "sine", subRatio: 2.003, formantShift: 1.32, vibratoHz: 6.9, vibratoCents: 22, subMix: 0.14, bellMix: 0.30, qScale: 1.24, brightness: 1.28, atkSec: 0.026, glottalTone: "falsetto", chorusCents: 3.5, breathMix: 0.05 },
    { id: "ankylosaure", mainWave: "square", subWave: "triangle", subRatio: 0.5, formantShift: 0.76, vibratoHz: 4.4, vibratoCents: 9, subMix: 0.62, bellMix: 0.06, qScale: 1.10, brightness: 0.94, atkSec: 0.018, glottalTone: "chest", chorusCents: 6.0, breathMix: 0.11 },
    { id: "pterodactyle", mainWave: "triangle", subWave: "sine", subRatio: 2.0, formantShift: 1.24, vibratoHz: 6.4, vibratoCents: 18, subMix: 0.12, bellMix: 0.24, qScale: 1.18, brightness: 1.22, atkSec: 0.030, glottalTone: "falsetto", chorusCents: 3.5, breathMix: 0.06 }
  ];

  const TIMBRE_OVERRIDES = {
    velvet_choir: {
      id: "velvet_choir",
      mainWave: "triangle",
      subWave: "sine",
      subRatio: 0.5,
      formantShift: 0.88,
      vibratoHz: 4.5,
      vibratoCents: 9,
      subMix: 0.28,
      bellMix: 0.0,
      qScale: 0.82,
      brightness: 0.78,
      atkSec: 0.065,
      glottalTone: "velvet",
      chorusCents: 4.5,
      breathMix: 0.04
    },
    alien_tremolo: {
      id: "alien_tremolo",
      mainWave: "triangle",
      subWave: "sine",
      subRatio: 0.5,
      formantShift: 0.96,
      vibratoHz: 6.5,
      vibratoCents: 18,
      subMix: 0.24,
      bellMix: 0.0,
      qScale: 0.88,
      brightness: 0.90,
      atkSec: 0.045,
      glottalTone: "velvet",
      chorusCents: 6.0,
      breathMix: 0.04
    }
  };

  const DEFAULT_PAN_BY_VOICE = [-0.78, -0.52, -0.26, 0.0, 0.26, 0.52, 0.78, 0.0];

  const DYNAMIC_LEVELS = {
    ppp: 0.16,
    pp: 0.26,
    p: 0.40,
    mp: 0.56,
    mf: 0.72,
    f: 0.90,
    ff: 1.08,
    fff: 1.22,
    sfz: 1.24,
    fp: 1.02
  };

  const ARTICULATION_ALIASES = {
    stacc: "staccato",
    staccato: "staccato",
    leg: "legato",
    legato: "legato",
    marc: "marcato",
    marcato: "marcato",
    ten: "tenuto",
    tenuto: "tenuto",
    acc: "accent",
    accent: "accent",
    trem: "tremolo",
    tremolo: "tremolo",
    gliss: "gliss",
    port: "gliss",
    slide: "gliss",
    whisper: "whisper",
    sotto: "whisper",
    fermata: "fermata",
    hold: "fermata",
    roar: "roar",
    rohar: "rohar"
  };

  function defaultArtFromStyle(animStyle) {
    const s = String(animStyle || "");
    if (s === "drone") return "legato";
    if (s === "ostinato") return "staccato";
    if (s === "bell") return "marcato";
    if (s === "krimanchuli" || s === "yodel") return "tremolo";
    if (s === "sway" || s === "chorus") return "legato";
    return "normal";
  }

  function defaultMoodFromStyle(animStyle) {
    const s = String(animStyle || "");
    if (s === "drone") return "solemn";
    if (s === "krimanchuli" || s === "yodel") return "ecstatic";
    if (s === "crescendo") return "heroic";
    if (s === "bell" || s === "chime") return "joyful";
    if (s === "counter") return "playful";
    return "neutral";
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smooth01(x) {
    const u = clamp(x, 0.0, 1.0);
    return u * u * (3.0 - 2.0 * u);
  }

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function noteNameToMidi(token) {
    const clean = String(token || "").trim();
    if (!clean || clean.toUpperCase() === "R" || clean.toUpperCase() === "REST" || clean === "-") {
      return null;
    }
    const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(clean);
    if (!m) return null;
    const base = NOTE_SEMITONES[m[1].toUpperCase()];
    if (base === undefined) return null;
    const acc = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
    const oct = parseInt(m[3], 10);
    return (oct + 1) * 12 + base + acc;
  }

  function midiToFreq(midi, georgianIntonation) {
    const m = Number(midi);
    if (!Number.isFinite(m)) return 440.0;
    let cents = 0;
    if (georgianIntonation !== false) {
      const pc = ((Math.round(m) % 12) + 12) % 12;
      cents = GEORGIAN_CENTS_FROM_G[pc] || 0;
    }
    return 440.0 * Math.pow(2.0, (m - 69.0 + cents / 100.0) / 12.0);
  }

  function warpSwingBeat(beat, swingAmt) {
    const sw = clamp(swingAmt || 0.0, 0.0, 1.0);
    if (sw <= 1e-4) return beat;
    const bInt = Math.floor(beat);
    const bFrac = beat - bInt;
    const halfShift = 0.17 * sw;
    let warped = bInt + (
      bFrac < 0.5
        ? bFrac * (1.0 + 2.0 * halfShift)
        : (0.5 + halfShift) + (bFrac - 0.5) * (1.0 - 2.0 * halfShift)
    );
    const pBase = Math.floor(warped * 0.5) * 2.0;
    const pFrac = warped - pBase;
    const pairShift = 0.12 * sw;
    warped = pBase + (
      pFrac < 1.0
        ? pFrac * (1.0 + pairShift)
        : (1.0 + pairShift) + (pFrac - 1.0) * (1.0 - pairShift)
    );
    return warped;
  }

  function parseScoreSequence(notesStr, bpm, swing) {
    const safeBpm = clamp(bpm || 150, 30, 300);
    const swingAmt = clamp(swing || 0.0, 0.0, 1.0);
    const secPerBeat = 60.0 / safeBpm;
    const rawTokens = String(notesStr || "")
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const events = [];
    let curBeat = 0.0;
    let lastActiveMidi = null;
    let prevWasRest = true;

    for (let i = 0; i < rawTokens.length; i++) {
      const parts = rawTokens[i].split(":");
      const pitchSpec = String(parts[0] || "R").trim();
      const durBeats = clamp(parts[1] !== undefined ? parseFloat(parts[1]) : 1.0, 0.0625, 32.0);
      const vowelRaw = String(parts[2] || "O").trim().toUpperCase();
      const vowel = BASE_VOWELS[vowelRaw] ? vowelRaw : "O";

      let evDynamic = null;
      let evArticulation = null;
      for (let extraIdx = 3; extraIdx < parts.length; extraIdx++) {
        const tag = String(parts[extraIdx] || "").trim().toLowerCase();
        if (!tag) continue;
        if (DYNAMIC_LEVELS[tag] !== undefined) {
          evDynamic = tag;
        } else if (ARTICULATION_ALIASES[tag]) {
          evArticulation = ARTICULATION_ALIASES[tag];
        }
      }

      const pitchParts = pitchSpec.split("+");
      const midis = [];
      for (let p = 0; p < pitchParts.length; p++) {
        const midi = noteNameToMidi(pitchParts[p]);
        if (midi !== null) midis.push(midi);
      }

      const isRest = midis.length === 0;
      const avgMidi = isRest ? null : midis.reduce((s, m) => s + m, 0) / midis.length;
      const prevMidi = !isRest ? lastActiveMidi : null;
      const interval = (!isRest && prevMidi !== null) ? (avgMidi - prevMidi) : 0;
      const afterRest = !isRest && (prevWasRest || i === 0);

      if (!isRest) {
        lastActiveMidi = avgMidi;
        prevWasRest = false;
      } else {
        prevWasRest = true;
      }

      const startBeat = curBeat;
      const endBeat = curBeat + durBeats;
      const warpedStart = warpSwingBeat(startBeat, swingAmt);
      const warpedEnd = warpSwingBeat(endBeat, swingAmt);
      const startSec = warpedStart * secPerBeat;
      const durSec = Math.max(0.02, (warpedEnd - warpedStart) * secPerBeat);
      const isSwungOffbeat = swingAmt > 0.05 && (
        Math.abs((startBeat % 1.0) - 0.5) < 0.08 ||
        (Math.abs((startBeat % 2.0) - 1.0) < 0.08 && durBeats <= 1.05)
      );
      events.push({
        idx: events.length,
        startBeat,
        durBeats,
        startSec,
        durSec,
        midis,
        vowel,
        dynamic: evDynamic,
        articulation: evArticulation,
        prevMidi,
        interval,
        afterRest,
        isSwungOffbeat,
        isRest
      });
      curBeat += durBeats;
    }

    return {
      bpm: safeBpm,
      swing: swingAmt,
      secPerBeat,
      totalBeats: curBeat,
      totalSec: warpSwingBeat(curBeat, swingAmt) * secPerBeat,
      events
    };
  }

  function createAudioEngine(opts) {
    const cfg = opts || {};
    const isLowPower = typeof cfg.lowPower === "boolean" ? cfg.lowPower : (function () {
      try {
        const nav = typeof navigator !== "undefined" ? navigator : null;
        const ua = (nav && nav.userAgent) ? nav.userAgent : "";
        const platform = (nav && nav.platform) ? nav.platform : "";
        const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
        if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
        if (platform === "MacIntel" && touchPoints > 1) return true;
        if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
          const coarse = window.matchMedia("(pointer: coarse)").matches;
          const minScreen = (typeof screen !== "undefined" && screen)
            ? Math.min(screen.width || 9999, screen.height || 9999)
            : 9999;
          if (coarse && minScreen <= 900) return true;
        }
        if (nav && typeof nav.deviceMemory === "number" && nav.deviceMemory > 0 && nav.deviceMemory <= 3) return true;
      } catch (_) {}
      return false;
    })();
    const parsedCache = new Map();
    const activeVoices = new Set();
    const fadingVoices = new Set();
    const firedNotes = new Set();
    const firedCarillonNotes = new Set();

    let ac = null;
    let masterGain = null;
    let autoHeadroomGain = null;
    let dryGain = null;
    let vocalWarmth = null;
    let wetGain = null;
    let convolver = null;
    let compressor = null;
    let limiter = null;
    let glottalWaves = null;
    let breathNoiseBuffer = null;

    let masterVolume = clamp(cfg.volume !== undefined ? cfg.volume : 0.78, 0.0, 1.0);
    let reverbMix = clamp(cfg.reverbMix !== undefined ? cfg.reverbMix : 0.34, 0.0, 1.0);
    let muted = Boolean(cfg.muted);
    let georgianIntonation = cfg.georgianIntonation !== false;
    let lastSyncTime = -1;
    let wasPlaying = false;
    let lastCarillonSyncTime = -1;
    let wasCarillonPlaying = false;

    const carillonState = {
      active: false,
      playing: false,
      midi: 0,
      midis: [],
      pitchNorm: 0.5,
      barIndex: 0,
      barIndices: [],
      malletHand: 0,
      intensity: 0.0,
      dynamic: "mf",
      dynLevel: 0.72,
      articulation: "staccato",
      mood: "joyful",
      interval: 0,
      accentAmt: 0.0,
      vibratoDepth: 0.25,
      noteProgress: 0.0,
      strikeAge: 0.0,
      noteDurSec: 0.0,
      triggerId: "",
      noteIdx: -1,
      noteKey: "",
      label: ""
    };

    const MAX_VOICES = 8;
    const voiceStates = [];
    for (let i = 0; i < MAX_VOICES; i++) {
      voiceStates.push({
        dinoIdx: i,
        active: false,
        intensity: 0.0,
        dynamic: "mf",
        dynLevel: 0.72,
        articulation: "normal",
        mood: "neutral",
        phraseProgress: 0.0,
        interval: 0,
        accentAmt: 0.0,
        vibratoDepth: 0.35,
        afterRest: false,
        midi: 0,
        pitchNorm: 0.5,
        vowel: "O",
        animStyle: "idle",
        ornament: "none",
        role: "shua_khma",
        noteProgress: 0.0,
        beatPhase: 0.0,
        triggerId: "",
        noteIdx: -1,
        noteKey: "",
        noteDurSec: 0.0,
        mouthAmp: 0.0,
        swing: 0.0,
        playing: false,
        label: ""
      });
    }

    const stats = {
      notesPlayed: 0,
      chordsPlayed: 0,
      lastNoteAt: 0,
      unlocked: false
    };

    const spatialState = {
      enabled: false,
      voicePan: new Array(MAX_VOICES).fill(null),
      voiceGain: new Array(MAX_VOICES).fill(1.0),
      carillonPan: null,
      carillonGain: 1.0
    };

    function computeSpatialPanGain(listenerPos, listenerFwd, listenerRight, srcPos) {
      const dx = (Number(srcPos[0]) || 0.0) - (Number(listenerPos[0]) || 0.0);
      const dy = (Number(srcPos[1]) || 0.0) - (Number(listenerPos[1]) || 0.0);
      const dz = (Number(srcPos[2]) || 0.0) - (Number(listenerPos[2]) || 0.0);
      const dist = Math.hypot(dx, dy, dz);
      const inv = 1.0 / Math.max(0.05, dist);
      const nx = dx * inv;
      const ny = dy * inv;
      const nz = dz * inv;
      const pan = clamp((nx * listenerRight[0] + ny * listenerRight[1] + nz * listenerRight[2]) * 0.92, -0.95, 0.95);
      const fwdDot = nx * listenerFwd[0] + ny * listenerFwd[1] + nz * listenerFwd[2];
      const refDist = 0.95;
      const proxGain = clamp(Math.pow(refDist / Math.max(0.32, dist), 0.72), 0.45, 1.30);
      const frontFactor = 0.84 + 0.16 * clamp((fwdDot + 1.0) * 0.5, 0.0, 1.0);
      const gain = clamp(proxGain * frontFactor, 0.42, 1.32);
      return { pan, gain };
    }

    function applySpatialToParam(param, val, now) {
      if (!param) return;
      if (typeof param.setTargetAtTime === "function") {
        param.setTargetAtTime(val, now, 0.04);
      } else {
        param.value = val;
      }
    }

    function updateSpatialMix(listenerPose, voicePositions, carillonPos) {
      if (!listenerPose || !Array.isArray(listenerPose.position) || !Array.isArray(listenerPose.direction)) {
        return false;
      }
      const lp = listenerPose.position;
      const ld = listenerPose.direction;
      const dLen = Math.hypot(ld[0] || 0.0, ld[1] || 0.0, ld[2] || 0.0) || 1.0;
      const fwd = [ld[0] / dLen, ld[1] / dLen, ld[2] / dLen];
      const up = Array.isArray(listenerPose.up) ? listenerPose.up : [0.0, 1.0, 0.0];
      let rx = fwd[1] * up[2] - fwd[2] * up[1];
      let ry = fwd[2] * up[0] - fwd[0] * up[2];
      let rz = fwd[0] * up[1] - fwd[1] * up[0];
      const rLen = Math.hypot(rx, ry, rz);
      if (rLen > 1e-5) {
        rx /= rLen;
        ry /= rLen;
        rz /= rLen;
      } else {
        rx = 1.0;
        ry = 0.0;
        rz = 0.0;
      }
      const right = [rx, ry, rz];
      spatialState.enabled = true;

      if (Array.isArray(voicePositions)) {
        for (let i = 0; i < MAX_VOICES; i++) {
          const vp = voicePositions[i];
          if (Array.isArray(vp) && vp.length >= 3) {
            const sg = computeSpatialPanGain(lp, fwd, right, vp);
            spatialState.voicePan[i] = sg.pan;
            spatialState.voiceGain[i] = sg.gain;
          }
        }
      }
      if (Array.isArray(carillonPos) && carillonPos.length >= 3) {
        const sg = computeSpatialPanGain(lp, fwd, right, carillonPos);
        spatialState.carillonPan = sg.pan;
        spatialState.carillonGain = sg.gain;
      }

      const now = ac ? (Number(ac.currentTime) || 0) : 0;
      activeVoices.forEach((handle) => {
        if (!handle || handle.released) return;
        if (handle.isCarillon) {
          if (spatialState.carillonPan !== null && handle.panNode) {
            if (handle.lastPan === undefined || Math.abs(spatialState.carillonPan - handle.lastPan) > 0.015) {
              applySpatialToParam(handle.panNode.pan, spatialState.carillonPan, now);
              handle.lastPan = spatialState.carillonPan;
            }
          }
          if (handle.spatialGainNode) {
            if (handle.lastGain === undefined || Math.abs(spatialState.carillonGain - handle.lastGain) > 0.015) {
              applySpatialToParam(handle.spatialGainNode.gain, spatialState.carillonGain, now);
              handle.lastGain = spatialState.carillonGain;
            }
          }
        } else if (handle.voiceIndex >= 0 && handle.voiceIndex < MAX_VOICES) {
          const vp = spatialState.voicePan[handle.voiceIndex];
          if (vp !== null && handle.panNode) {
            if (handle.lastPan === undefined || Math.abs(vp - handle.lastPan) > 0.015) {
              applySpatialToParam(handle.panNode.pan, vp, now);
              handle.lastPan = vp;
            }
          }
          if (handle.spatialGainNode) {
            const vg = spatialState.voiceGain[handle.voiceIndex];
            if (handle.lastGain === undefined || Math.abs(vg - handle.lastGain) > 0.015) {
              applySpatialToParam(handle.spatialGainNode.gain, vg, now);
              handle.lastGain = vg;
            }
          }
        }
      });
      return true;
    }

    function resetSpatialMix() {
      spatialState.enabled = false;
      for (let i = 0; i < MAX_VOICES; i++) {
        spatialState.voicePan[i] = null;
        spatialState.voiceGain[i] = 1.0;
      }
      spatialState.carillonPan = null;
      spatialState.carillonGain = 1.0;
      const now = ac ? (Number(ac.currentTime) || 0) : 0;
      activeVoices.forEach((handle) => {
        if (handle && handle.spatialGainNode) {
          applySpatialToParam(handle.spatialGainNode.gain, 1.0, now);
          handle.lastGain = 1.0;
        }
      });
    }

    function getAudioCtor() {
      if (typeof cfg.AudioContext === "function") return cfg.AudioContext;
      if (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) {
        return window.AudioContext || window.webkitAudioContext;
      }
      if (typeof AudioContext !== "undefined") return AudioContext;
      return null;
    }

    function buildChapelImpulseBuffer(ctxAc) {
      if (typeof ctxAc.createBuffer !== "function") return null;
      try {
        const sr = ctxAc.sampleRate || 44100;
        const durSec = isLowPower ? 1.15 : 2.5;
        const len = Math.floor(sr * durSec);
        const buf = ctxAc.createBuffer(2, len, sr);
        const earlyTaps = [
          { ms: 17, gL: 0.42, gR: 0.26 },
          { ms: 29, gL: 0.24, gR: 0.38 },
          { ms: 43, gL: 0.31, gR: 0.21 },
          { ms: 61, gL: 0.18, gR: 0.29 },
          { ms: 83, gL: 0.22, gR: 0.16 }
        ];
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let lp = 0.0;
          for (let i = 0; i < len; i++) {
            const t = i / sr;
            const env = Math.exp(-t * 1.95) * (1.0 - Math.exp(-t * 42.0));
            const pseudoRand = Math.sin((i + 1) * (ch === 0 ? 12.9898 : 78.233)) * 43758.5453;
            const white = (pseudoRand - Math.floor(pseudoRand)) * 2.0 - 1.0;
            // Amortissement progressif des aigus dans la pierre du monastère
            const lpCoeff = clamp(0.68 + 0.24 * (t / durSec), 0.68, 0.92);
            lp = lp * lpCoeff + white * (1.0 - lpCoeff);
            data[i] = lp * env * 0.40;
          }
          for (let r = 0; r < earlyTaps.length; r++) {
            const tap = earlyTaps[r];
            const idx = Math.floor((tap.ms + (ch === 1 ? 3.5 : 0.0)) * 0.001 * sr);
            const tapGain = ch === 0 ? tap.gL : tap.gR;
            if (idx > 0 && idx < len - 2) {
              data[idx] += tapGain * 0.48;
              data[idx + 1] += tapGain * 0.24;
            }
          }
        }
        return buf;
      } catch (_) {
        return null;
      }
    }

    function getGlottalWaves(ctxAc) {
      if (glottalWaves) return glottalWaves;
      if (typeof ctxAc.createPeriodicWave !== "function" || typeof Float32Array !== "function") return null;
      try {
        const makeWave = (maxH, decayPow, boostFn) => {
          const real = new Float32Array(maxH + 1);
          const imag = new Float32Array(maxH + 1);
          for (let n = 1; n <= maxH; n++) {
            imag[n] = (1.0 / Math.pow(n, decayPow)) * (boostFn ? boostFn(n) : 1.0);
          }
          return ctxAc.createPeriodicWave(real, imag, { disableNormalization: false });
        };
        glottalWaves = {
          chest: makeWave(24, 1.38, (n) => (n <= 3 ? 1.28 : 1.0)),
          tenor: makeWave(28, 1.20, (n) => (n >= 2 && n <= 7 ? 1.22 : 1.0)),
          falsetto: makeWave(16, 1.60, (n) => (n === 1 ? 1.45 : 0.92)),
          dino_grit: makeWave(36, 0.92, (n) => (n === 1 ? 1.35 : (n % 2 === 1 ? 1.42 : 0.78) * (n >= 5 && n <= 15 ? 1.32 : 1.0))),
          velvet: makeWave(14, 2.05, (n) => (n === 1 ? 1.65 : (n <= 3 ? 1.05 : 0.65)))
        };
        return glottalWaves;
      } catch (_) {
        return null;
      }
    }

    const shaperCurveCache = new Map();
    function getShaperCurve(drive, asymmetric) {
      const key = `${Math.round(drive * 100)}_${asymmetric ? 1 : 0}`;
      if (shaperCurveCache.has(key)) return shaperCurveCache.get(key);
      const curve = new Float32Array(256);
      const norm = Math.tanh(drive) || 1.0;
      for (let ci = 0; ci < 256; ci++) {
        const x = (ci * 2) / 255 - 1;
        const shaped = asymmetric ? (x + 0.16 * x * x) : x;
        curve[ci] = Math.tanh(shaped * drive) / norm;
      }
      shaperCurveCache.set(key, curve);
      return curve;
    }

    function getBreathNoiseBuffer(ctxAc) {
      if (breathNoiseBuffer) return breathNoiseBuffer;
      if (typeof ctxAc.createBuffer !== "function") return null;
      try {
        const sr = ctxAc.sampleRate || 44100;
        const len = Math.floor(sr * 1.2);
        const buf = ctxAc.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const pr = Math.sin((i + 1) * 41.2317) * 43758.5453;
          const white = (pr - Math.floor(pr)) * 2.0 - 1.0;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = clamp((b0 + b1 + b2 + white * 0.14) * 0.75, -1.0, 1.0);
        }
        breathNoiseBuffer = buf;
        return buf;
      } catch (_) {
        return null;
      }
    }

    function ensureContext() {
      const AC = getAudioCtor();
      if (!AC) return null;
      try {
        if (!ac) {
          if (isLowPower) {
            try { ac = new AC({ latencyHint: "playback" }); } catch (_) { ac = new AC(); }
          } else {
            ac = new AC();
          }
          masterGain = ac.createGain();
          masterGain.gain.value = muted ? 0.0 : masterVolume;
          autoHeadroomGain = ac.createGain();
          autoHeadroomGain.gain.value = 1.0;
          autoHeadroomGain.connect(masterGain);

          if (typeof ac.createDynamicsCompressor === "function") {
            compressor = ac.createDynamicsCompressor();
            compressor.threshold.value = -15;
            compressor.knee.value = 20;
            compressor.ratio.value = 4;
            compressor.attack.value = 0.004;
            compressor.release.value = 0.16;

            limiter = ac.createDynamicsCompressor();
            limiter.threshold.value = -2.0;
            limiter.knee.value = 2;
            limiter.ratio.value = 20;
            limiter.attack.value = 0.001;
            limiter.release.value = 0.06;

            masterGain.connect(compressor);
            compressor.connect(limiter);
            limiter.connect(ac.destination);
          } else {
            masterGain.connect(ac.destination);
          }

          dryGain = ac.createGain();
          dryGain.gain.value = 1.0 - reverbMix * 0.45;
          dryGain.connect(autoHeadroomGain);

          if (typeof ac.createBiquadFilter === "function") {
            vocalWarmth = ac.createBiquadFilter();
            vocalWarmth.type = "lowpass";
            vocalWarmth.frequency.value = 5600;
            vocalWarmth.Q.value = 0.65;
            const bassShelf = ac.createBiquadFilter();
            bassShelf.type = "lowshelf";
            bassShelf.frequency.value = 155;
            if (bassShelf.gain) bassShelf.gain.value = 2.8;
            const subRumbleHp = ac.createBiquadFilter();
            subRumbleHp.type = "highpass";
            subRumbleHp.frequency.value = 40;
            subRumbleHp.Q.value = 0.7;
            vocalWarmth.connect(bassShelf);
            bassShelf.connect(subRumbleHp);
            subRumbleHp.connect(dryGain);
          }

          if (isLowPower) {
            if (typeof ac.createDelay === "function" && typeof ac.createBiquadFilter === "function") {
              const echoDelay = ac.createDelay(0.2);
              if (echoDelay.delayTime) echoDelay.delayTime.value = 0.058;
              const echoLp = ac.createBiquadFilter();
              echoLp.type = "lowpass";
              if (echoLp.frequency) echoLp.frequency.value = 2100;
              const echoFb = ac.createGain();
              if (echoFb.gain) echoFb.gain.value = 0.30;
              wetGain = ac.createGain();
              if (wetGain.gain) wetGain.gain.value = reverbMix * 0.65;
              dryGain.connect(echoDelay);
              echoDelay.connect(echoLp);
              echoLp.connect(echoFb);
              echoFb.connect(echoDelay);
              echoLp.connect(wetGain);
              wetGain.connect(autoHeadroomGain);
            }
          } else if (typeof ac.createConvolver === "function") {
            const ir = buildChapelImpulseBuffer(ac);
            if (ir) {
              convolver = ac.createConvolver();
              convolver.buffer = ir;
              wetGain = ac.createGain();
              wetGain.gain.value = reverbMix;
              convolver.connect(wetGain);
              wetGain.connect(autoHeadroomGain);
            }
          }
        }
        return ac;
      } catch (_) {
        return null;
      }
    }

    function unlock() {
      const ctxAc = ensureContext();
      if (!ctxAc) return false;
      try {
        if (ctxAc.state === "suspended" && typeof ctxAc.resume === "function") {
          const res = ctxAc.resume();
          if (res && typeof res.then === "function") {
            res.then(function () {
              firedNotes.clear();
              firedCarillonNotes.clear();
            }).catch(function () {});
          }
        }
        stats.unlocked = true;
        return true;
      } catch (_) {
        return false;
      }
    }

    function applyGainSettings() {
      if (masterGain && masterGain.gain) {
        masterGain.gain.value = muted ? 0.0 : masterVolume;
      }
      if (dryGain && dryGain.gain) {
        dryGain.gain.value = 1.0 - reverbMix * 0.45;
      }
      if (wetGain && wetGain.gain) {
        wetGain.gain.value = isLowPower ? (reverbMix * 0.65) : reverbMix;
      }
    }

    function setMasterVolume(v) {
      masterVolume = clamp(v, 0.0, 1.0);
      applyGainSettings();
    }

    function setReverbMix(v) {
      reverbMix = clamp(v, 0.0, 1.0);
      applyGainSettings();
    }

    function setMuted(flag) {
      muted = Boolean(flag);
      applyGainSettings();
      if (muted) stopAll();
    }

    function setGeorgianIntonation(flag) {
      georgianIntonation = Boolean(flag);
    }

    function getParsedScore(notesStr, bpm, swing) {
      const sw = clamp(swing || 0.0, 0.0, 1.0);
      const key = String(bpm || 150) + "|" + sw.toFixed(3) + "|" + String(notesStr || "");
      let hit = parsedCache.get(key);
      if (!hit) {
        hit = parseScoreSequence(notesStr, bpm, sw);
        if (parsedCache.size > 128) parsedCache.clear();
        parsedCache.set(key, hit);
      }
      return hit;
    }

    const MAX_LOWPOWER_VOICES = 12;
    const MAX_DESKTOP_VOICES = 20;
    const MAX_LOWPOWER_CARILLON_VOICES = 5;
    const MAX_DESKTOP_CARILLON_VOICES = 8;
    const LOOKAHEAD_SEC = 0.12;

    function midiToCarillonBar(midi) {
      return clamp(Math.round(((Number(midi) - 67.0) / 24.0) * 7.0), 0, 7);
    }

    function updateAutoHeadroom(now) {
      if (!autoHeadroomGain || !autoHeadroomGain.gain) return;
      const cnt = activeVoices.size;
      const target = cnt <= 6 ? 1.0 : clamp(1.0 / Math.pow(cnt / 6.0, 0.45), 0.46, 1.0);
      const t = Number.isFinite(now) ? now : (ac ? (Number(ac.currentTime) || 0) : 0);
      if (typeof autoHeadroomGain.gain.setTargetAtTime === "function") {
        autoHeadroomGain.gain.setTargetAtTime(target, t, 0.045);
      } else {
        autoHeadroomGain.gain.value = target;
      }
    }

    function releaseVoiceHandle(handle) {
      if (!handle || handle.released) return;
      handle.released = true;
      for (let i = 0; i < handle.nodes.length; i++) {
        const nd = handle.nodes[i];
        try {
          if (typeof nd.disconnect === "function") nd.disconnect();
        } catch (_) {}
      }
      activeVoices.delete(handle);
      fadingVoices.delete(handle);
    }

    function stopVoiceHandle(handle) {
      if (!handle) return;
      for (let i = 0; i < handle.nodes.length; i++) {
        const nd = handle.nodes[i];
        try {
          if (typeof nd.stop === "function") nd.stop();
        } catch (_) {}
      }
      releaseVoiceHandle(handle);
    }

    function fadeOutAndReleaseVoice(handle, now) {
      if (!handle || handle.released || handle.fadingOut) return;
      const gTarget = handle.envGain || handle.spatialGainNode;
      if (gTarget && gTarget.gain && typeof gTarget.gain.setTargetAtTime === "function") {
        handle.fadingOut = true;
        activeVoices.delete(handle);
        fadingVoices.add(handle);
        const stopAt = now + 0.065;
        handle.stopAt = stopAt;
        try {
          if (typeof gTarget.gain.cancelAndHoldAtTime === "function") {
            gTarget.gain.cancelAndHoldAtTime(now);
          } else {
            const cur = clamp(Number(gTarget.gain.value) || 0.1, 0.0001, 1.5);
            if (typeof gTarget.gain.cancelScheduledValues === "function") {
              gTarget.gain.cancelScheduledValues(now);
            }
            if (typeof gTarget.gain.setValueAtTime === "function") {
              gTarget.gain.setValueAtTime(cur, now);
            }
          }
          gTarget.gain.setTargetAtTime(0.0001, now, 0.014);
        } catch (_) {}
        for (let i = 0; i < handle.nodes.length; i++) {
          const nd = handle.nodes[i];
          try {
            if (typeof nd.stop === "function") nd.stop(stopAt);
          } catch (_) {}
        }
        return;
      }
      stopVoiceHandle(handle);
    }

    function sweepExpiredVoices(now) {
      const expired = [];
      activeVoices.forEach((h) => {
        if (h && typeof h.stopAt === "number" && h.stopAt < now - 0.25) {
          expired.push(h);
        }
      });
      fadingVoices.forEach((h) => {
        if (h && typeof h.stopAt === "number" && h.stopAt < now - 0.10) {
          expired.push(h);
        }
      });
      for (let i = 0; i < expired.length; i++) {
        releaseVoiceHandle(expired[i]);
      }
      if (expired.length > 0) {
        updateAutoHeadroom(now);
      }
    }

    function pickStealCandidate(now, onlyCarillon) {
      let best = null;
      let bestStop = Infinity;
      let fallback = null;
      let fallbackStop = Infinity;
      activeVoices.forEach((h) => {
        if (!h || h.released || h.fadingOut) return;
        if (onlyCarillon && !h.isCarillon) return;
        const st = typeof h.stopAt === "number" ? h.stopAt : Infinity;
        if (st < fallbackStop) {
          fallbackStop = st;
          fallback = h;
        }
        const isBrandNew = typeof h.startAt === "number" && h.startAt > now - 0.03;
        if (!isBrandNew && st < bestStop) {
          bestStop = st;
          best = h;
        }
      });
      return best || fallback;
    }

    function enforcePolyphonyLimit(ctxAc, now, isCarillonIncoming) {
      sweepExpiredVoices(now);
      const maxVoices = isLowPower ? MAX_LOWPOWER_VOICES : MAX_DESKTOP_VOICES;
      const maxCarillon = isLowPower ? MAX_LOWPOWER_CARILLON_VOICES : MAX_DESKTOP_CARILLON_VOICES;

      if (isCarillonIncoming) {
        let carCount = 0;
        activeVoices.forEach((h) => {
          if (h && !h.released && !h.fadingOut && h.isCarillon) carCount++;
        });
        while (carCount >= maxCarillon) {
          const victim = pickStealCandidate(now, true);
          if (!victim) break;
          fadeOutAndReleaseVoice(victim, now);
          carCount--;
        }
      }

      while (activeVoices.size >= maxVoices) {
        const victim = pickStealCandidate(now, false) || activeVoices.values().next().value;
        if (!victim) break;
        fadeOutAndReleaseVoice(victim, now);
      }
      updateAutoHeadroom(now);
    }

    function stopAll() {
      const copy = Array.from(activeVoices).concat(Array.from(fadingVoices));
      for (let i = 0; i < copy.length; i++) {
        stopVoiceHandle(copy[i]);
      }
      activeVoices.clear();
      fadingVoices.clear();
      firedNotes.clear();
      firedCarillonNotes.clear();
      if (autoHeadroomGain && autoHeadroomGain.gain) {
        const t = ac ? (Number(ac.currentTime) || 0) : 0;
        if (typeof autoHeadroomGain.gain.cancelScheduledValues === "function") {
          try { autoHeadroomGain.gain.cancelScheduledValues(t); } catch (_) {}
        }
        autoHeadroomGain.gain.value = 1.0;
      }
    }

    function playSingleTone(ctxAc, destNode, midi, durSec, opt) {
      const baseNow = Number(ctxAc.currentTime) || 0;
      enforcePolyphonyLimit(ctxAc, baseNow, false);
      const startOffset = Math.max(0, Number(opt.startOffsetSec) || 0);
      const now = baseNow + startOffset;
      const rawDur = Math.max(0.08, Number(durSec) || 0.35);
      const art = String(opt.articulation || "normal");
      const dynKey = String(opt.dynamic || "mf").toLowerCase();
      const dynLevel = clamp(opt.dynLevel !== undefined ? Number(opt.dynLevel) : (DYNAMIC_LEVELS[dynKey] || 0.72), 0.12, 1.35);
      const safeDur = art === "staccato"
        ? Math.max(0.07, rawDur * 0.50)
        : (art === "legato" || art === "fermata" ? rawDur * 1.02 : rawDur);

      const vIdx = opt.voiceIndex !== undefined ? Math.round(Number(opt.voiceIndex)) : -1;
      const voiceProf = (vIdx >= 0 && vIdx < VOICE_PROFILES.length) ? VOICE_PROFILES[vIdx] : null;
      const voiceTimbre = opt.voiceTimbre ? String(opt.voiceTimbre) : "";
      const timbreOverride = voiceTimbre && TIMBRE_OVERRIDES[voiceTimbre] ? TIMBRE_OVERRIDES[voiceTimbre] : null;
      const roleProf = timbreOverride || voiceProf || ROLE_PROFILES[opt.role] || ROLE_PROFILES.shua_khma;
      const dinoGrit = clamp(Number(opt.dinoGrit) || 0.0, 0.0, 1.0);
      const softTone = clamp(Number(opt.softTone) || 0.0, 0.0, 1.0);
      const tremoloHz = clamp(Number(opt.tremoloHz) || 0.0, 0.0, 24.0);
      const tremoloDepth = clamp(opt.tremoloDepth !== undefined ? Number(opt.tremoloDepth) : (tremoloHz > 0 ? 0.50 : 0.0), 0.0, 1.0);
      const tremoloWave = (opt.tremoloWave === "triangle" || opt.tremoloWave === "sine") ? opt.tremoloWave : "sine";
      const isSoftTone = softTone >= 0.25 || voiceTimbre === "velvet_choir";
      const baseFreq = clamp(midiToFreq(midi, georgianIntonation), 42.0, 3600.0);
      const vowelSpec = BASE_VOWELS[opt.vowel] || BASE_VOWELS.O;
      const formantShift = clamp((opt.formantShift || roleProf.formantShift) * lerp(1.0, 0.84, dinoGrit), 0.52, 1.7);
      const baseGain = opt.gain !== undefined ? opt.gain : 0.24;
      const dynScale = clamp(dynLevel / 0.72, 0.25, 1.55);
      const gainAmp = clamp(baseGain * dynScale * (isLowPower ? 0.86 : 1.0), 0.02, 0.55);

      const oscMain = ctxAc.createOscillator();
      const oscChorus = isLowPower ? null : ctxAc.createOscillator();
      const chorusGain = isLowPower ? null : ctxAc.createGain();
      const oscSub = isLowPower ? null : ctxAc.createOscillator();
      const subGain = isLowPower ? null : ctxAc.createGain();
      const envGain = ctxAc.createGain();
      const spatialGainNode = ctxAc.createGain();
      const panNode = typeof ctxAc.createStereoPanner === "function" ? ctxAc.createStereoPanner() : null;

      oscMain.type = dinoGrit >= 0.35 ? "sawtooth" : (roleProf.mainWave || "sawtooth");
      if (oscChorus) oscChorus.type = dinoGrit >= 0.35 ? "sawtooth" : (roleProf.mainWave || "sawtooth");
      if (oscSub) oscSub.type = dinoGrit >= 0.35 ? "sawtooth" : (roleProf.subWave || "triangle");

      const waves = getGlottalWaves(ctxAc);
      const glottalKey = dinoGrit >= 0.35
        ? "dino_grit"
        : (roleProf.glottalTone || (opt.role === "bani" ? "chest" : (opt.role === "krimanchuli" ? "falsetto" : "tenor")));
      const glottalWave = waves && waves[glottalKey] ? waves[glottalKey] : null;
      if (glottalWave && typeof oscMain.setPeriodicWave === "function") {
        oscMain.setPeriodicWave(glottalWave);
        if (oscChorus && typeof oscChorus.setPeriodicWave === "function") {
          oscChorus.setPeriodicWave(glottalWave);
        }
      }

      const ornament = String(opt.ornament || "none");
      const isRoar = art === "roar" || ornament === "roar";
      const isRohar = art === "rohar" || ornament === "rohar";
      const anyRoar = isRoar || isRohar;
      const chorusCents = roleProf.chorusCents !== undefined ? roleProf.chorusCents : 5.0;
      const chorusRatio = Math.pow(2.0, chorusCents / 1200.0);
      oscMain.frequency.value = baseFreq;
      if (oscChorus) oscChorus.frequency.value = clamp(baseFreq * chorusRatio, 42.0, 3800.0);
      if (chorusGain) chorusGain.gain.value = (opt.role === "bani" || ornament === "sacred" || opt.animStyle === "drone") ? 0.36 : 0.24;

      const subRatio = dinoGrit >= 0.35
        ? 0.503
        : (roleProf.subRatio !== undefined ? roleProf.subRatio : (opt.role === "bani" ? 0.5 : 1.0035));
      if (oscSub) oscSub.frequency.value = clamp(baseFreq * subRatio, 28.0, 5600.0);
      if (subGain) subGain.gain.value = dinoGrit >= 0.35 ? Math.max(roleProf.subMix, 0.34 + 0.28 * dinoGrit) : roleProf.subMix;

      const nodesToClean = isLowPower
        ? [oscMain, envGain, spatialGainNode]
        : [oscMain, oscChorus, chorusGain, oscSub, subGain, envGain, spatialGainNode];
      const initPan = (spatialState.enabled && vIdx >= 0 && vIdx < MAX_VOICES && spatialState.voicePan[vIdx] !== null)
        ? spatialState.voicePan[vIdx]
        : (opt.pan !== undefined ? opt.pan : 0.0);
      const initSpatialGain = (spatialState.enabled && vIdx >= 0 && vIdx < MAX_VOICES)
        ? spatialState.voiceGain[vIdx]
        : 1.0;
      spatialGainNode.gain.value = initSpatialGain;
      if (panNode) {
        panNode.pan.value = clamp(initPan, -0.95, 0.95);
        nodesToClean.push(panNode);
      }

      // Ornements vocaux géorgiens + scoop micro-intonation + glissando expressif
      const schedulePitchCurve = (freqParam, ratioMult) => {
        if (!freqParam || typeof freqParam.setValueAtTime !== "function") return;
        const fBase = clamp(baseFreq * ratioMult, 42.0, 3800.0);
        const needScoop = art !== "gliss" && ornament !== "throat" &&
          (opt.afterRest || art === "legato" || art === "tenuto" || art === "fermata" || ornament === "sacred");
        if (art === "gliss" && Number.isFinite(opt.prevMidi)) {
          const prevFreq = clamp(midiToFreq(opt.prevMidi, georgianIntonation) * ratioMult, 42.0, 3800.0);
          freqParam.setValueAtTime(prevFreq, now);
          freqParam.linearRampToValueAtTime(fBase, now + Math.min(0.14, safeDur * 0.35));
        } else if (!anyRoar && dinoGrit >= 0.35 && ornament !== "throat") {
          freqParam.setValueAtTime(fBase * lerp(0.982, 0.942, dinoGrit), now);
          freqParam.linearRampToValueAtTime(fBase, now + Math.min(0.070, safeDur * 0.22));
        } else if (needScoop) {
          freqParam.setValueAtTime(fBase * 0.982, now);
          freqParam.linearRampToValueAtTime(fBase, now + Math.min(0.055, safeDur * 0.18));
        } else {
          freqParam.setValueAtTime(fBase, now);
        }

        if (ornament === "krimanchuli") {
          const leapSemis = midi >= 82 ? (safeDur >= 0.45 ? 7 : 5) : (safeDur >= 0.45 ? 12 : 7);
          const leapFreq = clamp(fBase * Math.pow(2.0, leapSemis / 12.0), 60.0, 3800.0);
          if (safeDur >= 0.36) {
            const altSemis = midi >= 82 ? 5 : 9;
            const altFreq = clamp(fBase * Math.pow(2.0, altSemis / 12.0), 60.0, 3800.0);
            const flips = safeDur >= 0.72 ? 3 : 2;
            const segStart = now + safeDur * 0.18;
            const segEnd = now + safeDur * 0.84;
            const step = (segEnd - segStart) / (flips * 2);
            for (let fl = 0; fl < flips; fl++) {
              const tUp = segStart + fl * step * 2;
              const tDown = tUp + step;
              const hiFreq = fl % 2 === 0 ? leapFreq : altFreq;
              freqParam.setValueAtTime(fBase, Math.max(now, tUp - 0.008));
              freqParam.linearRampToValueAtTime(hiFreq, tUp + 0.022);
              freqParam.setValueAtTime(hiFreq, Math.max(tUp + 0.024, tDown - 0.010));
              freqParam.linearRampToValueAtTime(fBase, tDown + 0.024);
            }
          } else {
            const t1 = now + safeDur * 0.28;
            const t2 = now + safeDur * 0.62;
            freqParam.setValueAtTime(fBase, t1 - 0.01);
            freqParam.linearRampToValueAtTime(leapFreq, t1 + 0.028);
            freqParam.setValueAtTime(leapFreq, t2 - 0.015);
            freqParam.linearRampToValueAtTime(fBase, t2 + 0.032);
          }
        } else if (ornament === "yodel") {
          const yodelSemis = midi >= 82 ? 5 : 9;
          const leapFreq = clamp(fBase * Math.pow(2.0, yodelSemis / 12.0), 60.0, 3800.0);
          const t1 = now + safeDur * 0.22;
          const t2 = now + safeDur * 0.48;
          freqParam.setValueAtTime(fBase, t1 - 0.008);
          freqParam.linearRampToValueAtTime(leapFreq, t1 + 0.022);
          freqParam.setValueAtTime(leapFreq, t2 - 0.012);
          freqParam.linearRampToValueAtTime(fBase, t2 + 0.025);
        } else if (ornament === "mordent") {
          const upper = fBase * 1.12246;
          freqParam.linearRampToValueAtTime(upper, now + Math.min(0.055, safeDur * 0.2));
          freqParam.linearRampToValueAtTime(fBase, now + Math.min(0.11, safeDur * 0.42));
        } else if (ornament === "throat") {
          freqParam.setValueAtTime(fBase * 0.8909, now);
          freqParam.linearRampToValueAtTime(fBase, now + Math.min(0.09, safeDur * 0.3));
          if (safeDur >= 0.55) {
            const tBounce = now + safeDur * 0.46;
            freqParam.setValueAtTime(fBase, tBounce);
            freqParam.linearRampToValueAtTime(fBase * 1.12246, tBounce + 0.045);
            freqParam.linearRampToValueAtTime(fBase, tBounce + 0.11);
          }
        } else if (isRoar) {
          // Rugissement dino puissant "ROOOAAAR" : attaque grave, montée féroce, glissando guttural descendant
          freqParam.setValueAtTime(fBase * 0.80, now);
          freqParam.linearRampToValueAtTime(fBase * 1.18, now + Math.min(0.13, safeDur * 0.22));
          freqParam.linearRampToValueAtTime(fBase * 0.94, now + safeDur * 0.54);
          freqParam.linearRampToValueAtTime(fBase * 0.72, now + safeDur * 0.92);
        } else if (isRohar) {
          // Rugissement puissant en 2 syllabes "RO-HAAAAR" : impulsion grave RO, creux aspiré H, jaillissement HAAAR
          freqParam.setValueAtTime(fBase * 0.84, now);
          freqParam.linearRampToValueAtTime(fBase * 0.98, now + safeDur * 0.18);
          freqParam.linearRampToValueAtTime(fBase * 0.76, now + safeDur * 0.31);
          freqParam.linearRampToValueAtTime(fBase * 1.24, now + safeDur * 0.47);
          freqParam.linearRampToValueAtTime(fBase * 0.96, now + safeDur * 0.72);
          freqParam.linearRampToValueAtTime(fBase * 0.72, now + safeDur * 0.94);
        } else if (ornament === "melisma") {
          const upWhole = fBase * 1.12246;
          const downWhole = fBase * 0.8909;
          const t1 = now + safeDur * 0.25;
          const t2 = now + safeDur * 0.48;
          const t3 = now + safeDur * 0.72;
          const t4 = now + safeDur * 0.90;
          freqParam.linearRampToValueAtTime(upWhole, t1);
          freqParam.linearRampToValueAtTime(fBase, t2);
          freqParam.linearRampToValueAtTime(downWhole, t3);
          freqParam.linearRampToValueAtTime(fBase, t4);
        }
      };

      schedulePitchCurve(oscMain.frequency, 1.0);
      if (oscChorus) schedulePitchCurve(oscChorus.frequency, chorusRatio);

      // Vibrato LFO organique progressif modulé selon la nuance / trémolo / whisper (allégé sur mobile)
      const needLfo = !isLowPower || ornament === "krimanchuli" || ornament === "yodel" || anyRoar || dinoGrit >= 0.45 || tremoloHz > 0.0;
      const lfo = needLfo ? ctxAc.createOscillator() : null;
      const lfoGain = needLfo ? ctxAc.createGain() : null;
      if (lfo && lfoGain) {
        if (tremoloHz > 0.0 && !anyRoar) {
          lfo.type = tremoloWave;
          const fullVib = ((baseFreq * (roleProf.vibratoCents || 18)) / 1200.0) * lerp(0.80, 1.75, tremoloDepth);
          lfo.frequency.value = tremoloHz;
          lfoGain.gain.value = fullVib;
          if (typeof lfoGain.gain.setValueAtTime === "function" && typeof lfoGain.gain.linearRampToValueAtTime === "function") {
            lfoGain.gain.setValueAtTime(fullVib * 0.70, now);
            lfoGain.gain.linearRampToValueAtTime(fullVib, now + Math.min(0.18, safeDur * 0.35));
          }
        } else {
          lfo.type = "sine";
          const useMobileGritLfo = isLowPower && !anyRoar && dinoGrit >= 0.45 && ornament !== "krimanchuli" && ornament !== "yodel";
          const vibHzMult = anyRoar ? 1.0 : (art === "tremolo" ? 1.50 : (art === "whisper" ? 0.72 : 1.0));
          const vibDepthMult = isRohar ? 2.15 : (isRoar ? 1.85 : (art === "tremolo" ? 1.85 : (ornament === "vibrato" ? 1.45 : (art === "whisper" ? 0.45 : 1.0))));
          const fullVib = useMobileGritLfo
            ? ((baseFreq * (24.0 * dinoGrit)) / 1200.0)
            : (((baseFreq * roleProf.vibratoCents) / 1200.0) * vibDepthMult);
          lfo.frequency.value = isRohar ? 22.0 : (isRoar ? 19.0 : (useMobileGritLfo ? (22.0 + ((vIdx >= 0 ? vIdx : 2) % 4) * 3.5) : (roleProf.vibratoHz * vibHzMult)));
          lfoGain.gain.value = fullVib;
          if (typeof lfoGain.gain.setValueAtTime === "function" && typeof lfoGain.gain.linearRampToValueAtTime === "function") {
            const startRatio = (anyRoar || useMobileGritLfo || art === "tremolo" || ornament === "krimanchuli" || ornament === "yodel") ? 0.82 : 0.18;
            lfoGain.gain.setValueAtTime(fullVib * startRatio, now);
            lfoGain.gain.linearRampToValueAtTime(fullVib, now + Math.min(0.24, safeDur * 0.40));
          }
        }
        lfo.connect(lfoGain);
        lfoGain.connect(oscMain.frequency);
        if (oscChorus) lfoGain.connect(oscChorus.frequency);
        nodesToClean.push(lfo, lfoGain);
      }

      // Enveloppe ADSR nuancée selon articulation & dynamique
      let atk = Math.min(roleProf.atkSec || 0.045, safeDur * 0.22);
      if (anyRoar) {
        atk = Math.min(0.045, safeDur * 0.20);
      } else if (art === "staccato" || art === "marcato" || art === "accent" || dynKey === "sfz" || dynKey === "fp") {
        atk = Math.min(0.012, safeDur * 0.14);
      } else if (art === "legato" || art === "tenuto") {
        atk = Math.min(0.070, safeDur * 0.28);
      } else if (art === "whisper" || dynKey === "pp" || dynKey === "ppp") {
        atk = Math.min(0.085, safeDur * 0.32);
      }
      if (softTone > 0.0) {
        atk = Math.min(safeDur * 0.28, atk + 0.015 * softTone);
      }
      const rel = art === "staccato"
        ? Math.min(0.06, safeDur * 0.25)
        : (art === "legato" ? Math.min(0.15, safeDur * 0.38) : Math.min(0.12, safeDur * 0.35));
      const sustainEnd = Math.max(now + atk + 0.02, now + safeDur - rel * 0.4);
      if (typeof envGain.gain.setValueAtTime === "function") {
        envGain.gain.setValueAtTime(0.0005, now);
        if (isRohar) {
          const peak1 = clamp(gainAmp * 1.06, 0.03, 0.50);
          const peak2 = clamp(gainAmp * 1.18, 0.03, 0.56);
          envGain.gain.linearRampToValueAtTime(peak1, now + atk);
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.52, now + safeDur * 0.29);
          envGain.gain.linearRampToValueAtTime(peak2, now + safeDur * 0.46);
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.86, sustainEnd);
        } else if (isRoar) {
          const peak = clamp(gainAmp * 1.14, 0.03, 0.54);
          envGain.gain.linearRampToValueAtTime(peak, now + Math.min(0.08, safeDur * 0.24));
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.88, sustainEnd);
        } else if (dynKey === "sfz" || art === "marcato" || art === "accent") {
          const peak = clamp(gainAmp * 1.28, 0.02, 0.58);
          envGain.gain.linearRampToValueAtTime(peak, now + atk);
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.88, Math.min(sustainEnd, now + atk + 0.09));
          envGain.gain.setValueAtTime(gainAmp * 0.88, sustainEnd);
        } else if (dynKey === "fp") {
          const peak = clamp(gainAmp * 1.25, 0.02, 0.58);
          envGain.gain.linearRampToValueAtTime(peak, now + atk);
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.36, Math.min(sustainEnd, now + atk + 0.11));
          envGain.gain.setValueAtTime(gainAmp * 0.36, sustainEnd);
        } else if (art === "fermata") {
          envGain.gain.linearRampToValueAtTime(gainAmp * 0.82, now + atk);
          envGain.gain.linearRampToValueAtTime(clamp(gainAmp * 1.12, 0.02, 0.58), sustainEnd);
        } else {
          envGain.gain.linearRampToValueAtTime(gainAmp, now + atk);
          envGain.gain.setValueAtTime(gainAmp * 0.92, sustainEnd);
        }
        envGain.gain.exponentialRampToValueAtTime(0.0005, now + safeDur + rel);
      } else {
        envGain.gain.value = gainAmp;
      }

      // Banc de 4 résonateurs formantiques en parallèle (+ Singer's Formant pour projection chorale)
      const outTarget = panNode || spatialGainNode;
      if (panNode) panNode.connect(spatialGainNode);
      spatialGainNode.connect(destNode);
      // Granularité vocale reptilienne (AM vocal-fry + saturation douce) sur desktop
      const relEndGrit = now + safeDur + rel + 0.04;
      let postShaperNode = envGain;
      let gritLfo = null;
      if (!isLowPower && dinoGrit >= 0.25) {
        const gritAmpNode = ctxAc.createGain();
        gritAmpNode.gain.value = 1.0;
        gritAmpNode.connect(envGain);
        postShaperNode = gritAmpNode;
        nodesToClean.push(gritAmpNode);

        gritLfo = ctxAc.createOscillator();
        const gritLfoGain = ctxAc.createGain();
        gritLfo.type = "triangle";
        gritLfo.frequency.value = 25.0 + ((vIdx >= 0 ? vIdx : 2) % 5) * 3.5;
        gritLfoGain.gain.value = 0.28 * dinoGrit;
        gritLfo.connect(gritLfoGain);
        gritLfoGain.connect(gritAmpNode.gain);
        gritLfo.start(now);
        gritLfo.stop(relEndGrit);
        nodesToClean.push(gritLfo, gritLfoGain);
      }

      // Trémolo AM expressif (modulé par tremoloHz / tremoloDepth, économe sur mobile)
      if (tremoloHz > 0.0 && tremoloDepth > 0.05) {
        const tremAmpNode = ctxAc.createGain();
        tremAmpNode.gain.value = 1.0;
        tremAmpNode.connect(postShaperNode);
        postShaperNode = tremAmpNode;
        nodesToClean.push(tremAmpNode);

        if (isLowPower) {
          if (lfo) {
            const tremAmGain = ctxAc.createGain();
            tremAmGain.gain.value = 0.32 * tremoloDepth;
            lfo.connect(tremAmGain);
            tremAmGain.connect(tremAmpNode.gain);
            nodesToClean.push(tremAmGain);
          }
        } else {
          const tremLfo = ctxAc.createOscillator();
          const tremAmGain = ctxAc.createGain();
          tremLfo.type = tremoloWave;
          tremLfo.frequency.value = tremoloHz;
          tremAmGain.gain.value = 0.38 * tremoloDepth;
          tremLfo.connect(tremAmGain);
          tremAmGain.connect(tremAmpNode.gain);
          tremLfo.start(now);
          tremLfo.stop(relEndGrit);
          nodesToClean.push(tremLfo, tremAmGain);
        }
      }

      // Saturation douce (grit guttural) pour roar/rohar ou dinoGrit sur desktop
      let roarInputNode = postShaperNode;
      if (!isLowPower && (anyRoar || dinoGrit >= 0.25) && typeof ctxAc.createWaveShaper === "function") {
        const shaper = ctxAc.createWaveShaper();
        const drive = anyRoar ? (isRohar ? 1.85 : 1.65) : (1.0 + dinoGrit * 1.45);
        shaper.curve = getShaperCurve(drive, !anyRoar);
        shaper.oversample = "none";
        shaper.connect(postShaperNode);
        roarInputNode = shaper;
        nodesToClean.push(shaper);
      }
      const qScale = (roleProf.qScale || 1.0) * (art === "whisper" ? 0.82 : 1.0) * lerp(1.0, 0.84, dinoGrit) * lerp(1.0, 0.84, softTone);
      const brightScale = lerp(0.68, 1.30, smooth01((dynLevel - 0.18) / 0.96));

      if (oscChorus && chorusGain) oscChorus.connect(chorusGain);
      if (oscSub && subGain) oscSub.connect(subGain);

      const bandCount = Math.min(isLowPower ? 1 : 4, vowelSpec.f.length);
      for (let k = 0; k < bandCount; k++) {
        const flt = ctxAc.createBiquadFilter();
        const fGain = ctxAc.createGain();
        flt.type = "bandpass";
        const fTarget = clamp(vowelSpec.f[k] * formantShift, 120.0, 4800.0);
        flt.frequency.value = fTarget;
        if (anyRoar && (k === 0 || k === 1) && typeof flt.frequency.setValueAtTime === "function" && typeof flt.frequency.linearRampToValueAtTime === "function") {
          // Ouverture formantique O -> A (ROAR) ou O -> H -> A -> O (ROHAR)
          const fOpen = clamp((k === 0 ? 780 : 1240) * formantShift, 180.0, 3800.0);
          const fRound = clamp((k === 0 ? 440 : 820) * formantShift, 150.0, 3200.0);
          flt.frequency.setValueAtTime(fRound, now);
          if (isRohar) {
            flt.frequency.linearRampToValueAtTime(fRound * 0.95, now + safeDur * 0.30);
            flt.frequency.linearRampToValueAtTime(fOpen, now + safeDur * 0.48);
            flt.frequency.linearRampToValueAtTime(fRound * 1.05, now + safeDur * 0.92);
          } else {
            flt.frequency.linearRampToValueAtTime(fOpen, now + safeDur * 0.28);
            flt.frequency.linearRampToValueAtTime(fRound * 1.08, now + safeDur * 0.90);
          }
        } else if (k === 0 && typeof flt.frequency.setValueAtTime === "function" && typeof flt.frequency.linearRampToValueAtTime === "function") {
          flt.frequency.setValueAtTime(fTarget * lerp(0.93, 0.78, dinoGrit), now);
          flt.frequency.linearRampToValueAtTime(fTarget, now + Math.min(0.08, safeDur * 0.25));
        }
        flt.Q.value = (isLowPower ? 3.2 : (k === 0 ? 4.8 : k === 1 ? 6.2 : k === 2 ? 7.5 : 8.5)) * qScale;
        const formScale = k === 0 ? lerp(0.88, 1.15, (dynLevel - 0.2) / 0.9) : brightScale;
        fGain.gain.value = vowelSpec.gains[k] * roleProf.brightness * formScale * lerp(1.0, 0.82, softTone);
        oscMain.connect(flt);
        if (chorusGain) chorusGain.connect(flt);
        if (subGain) subGain.connect(flt);
        flt.connect(fGain);
        fGain.connect(roarInputNode);
        nodesToClean.push(flt, fGain);
      }

      // Voie grave directe (fondamentale de poitrine + sub-octave directe) :
      // évite que la banque de formants passe-bande (F1 ~ 300Hz) n'étouffe les basses bani (G2=98Hz, D2=73Hz).
      const isBassVoice = opt.role === "bani" || baseFreq < 175.0 || anyRoar || dinoGrit >= 0.45;
      const stopTime = relEndGrit;
      if (isLowPower) {
        const bodyGain = ctxAc.createGain();
        bodyGain.gain.value = (isBassVoice ? 0.52 : 0.24) + 0.12 * dinoGrit;
        oscMain.connect(bodyGain);
        bodyGain.connect(roarInputNode);
        nodesToClean.push(bodyGain);
      } else if (isBassVoice) {
        const bassBodyGain = ctxAc.createGain();
        bassBodyGain.gain.value = anyRoar ? 0.58 : (opt.role === "bani" ? 0.56 : (dinoGrit >= 0.45 ? 0.36 * dinoGrit : 0.28));
        if (subGain) subGain.connect(bassBodyGain);
        bassBodyGain.connect(roarInputNode);
        nodesToClean.push(bassBodyGain);

        const oscChest = ctxAc.createOscillator();
        const chestGain = ctxAc.createGain();
        oscChest.type = (anyRoar || dinoGrit >= 0.45) ? "triangle" : "sine";
        const chestRatio = (anyRoar || (dinoGrit >= 0.45 && opt.role !== "bani")) ? 0.5 : 1.0;
        oscChest.frequency.value = baseFreq * chestRatio;
        schedulePitchCurve(oscChest.frequency, chestRatio);
        chestGain.gain.value = anyRoar ? 0.34 : (opt.role === "bani" ? 0.46 : (dinoGrit >= 0.45 ? 0.26 * dinoGrit : 0.24));
        oscChest.connect(chestGain);
        chestGain.connect(roarInputNode);
        oscChest.start(now);
        oscChest.stop(stopTime);
        nodesToClean.push(oscChest, chestGain);
      }

      // Souffle glottique & attaque syllabique filtrés sur F2 (desktop uniquement)
      const noiseBuf = !isLowPower ? getBreathNoiseBuffer(ctxAc) : null;
      if (noiseBuf && typeof ctxAc.createBufferSource === "function") {
        const breathSrc = ctxAc.createBufferSource();
        const breathFilter = ctxAc.createBiquadFilter();
        const breathGain = ctxAc.createGain();
        breathSrc.buffer = noiseBuf;
        breathSrc.loop = true;
        breathFilter.type = "bandpass";
        breathFilter.frequency.value = anyRoar
          ? clamp(780 * formantShift, 340.0, 1900.0)
          : (dinoGrit >= 0.2
            ? clamp(lerp(vowelSpec.f[1], 660.0, dinoGrit) * formantShift, 280.0, 3200.0)
            : clamp(vowelSpec.f[1] * formantShift, 320.0, 4200.0));
        breathFilter.Q.value = anyRoar ? 1.9 : lerp(2.2, 1.45, dinoGrit);
        const baseBreath = (roleProf.breathMix || 0.07) * (anyRoar ? 2.1 : (art === "whisper" ? 1.85 : 1.0)) * (anyRoar ? 1.0 : (1.0 + dinoGrit * 1.70));
        const atkBoost = (anyRoar || art === "staccato" || art === "marcato" || art === "throat" || art === "whisper" || ornament === "throat") ? 2.0 : 1.35;
        if (typeof breathGain.gain.setValueAtTime === "function") {
          breathGain.gain.setValueAtTime(0.0005, now);
          breathGain.gain.linearRampToValueAtTime(baseBreath * atkBoost, now + 0.015);
          if (isRohar) {
            breathGain.gain.linearRampToValueAtTime(baseBreath * 0.55, now + safeDur * 0.24);
            breathGain.gain.linearRampToValueAtTime(baseBreath * 1.95, now + safeDur * 0.36);
            breathGain.gain.linearRampToValueAtTime(baseBreath * 0.95, now + safeDur * 0.72);
          } else if (isRoar) {
            breathGain.gain.linearRampToValueAtTime(baseBreath * 1.15, now + safeDur * 0.55);
          } else {
            breathGain.gain.linearRampToValueAtTime(baseBreath * 0.45, now + Math.min(0.045, safeDur * 0.25));
          }
        } else {
          breathGain.gain.value = baseBreath * 0.55;
        }
        breathSrc.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(envGain);
        breathSrc.start(now);
        breathSrc.stop(stopTime);
        nodesToClean.push(breathSrc, breathFilter, breathGain);
      }

      envGain.connect(outTarget);

      // Halo harmonique de quinte pure (style monastère Basiani / Tsmindao Ghmerto)
      if (!isLowPower && ornament === "sacred") {
        const sacredOsc = ctxAc.createOscillator();
        const sacredGain = ctxAc.createGain();
        sacredOsc.type = "sine";
        sacredOsc.frequency.value = clamp(baseFreq * 1.4983, 80.0, 4800.0);
        const sAmp = gainAmp * 0.11;
        if (typeof sacredGain.gain.setValueAtTime === "function") {
          sacredGain.gain.setValueAtTime(0.0003, now);
          sacredGain.gain.linearRampToValueAtTime(sAmp, now + Math.min(0.12, safeDur * 0.35));
          sacredGain.gain.exponentialRampToValueAtTime(0.0003, now + safeDur + rel);
        } else {
          sacredGain.gain.value = sAmp;
        }
        sacredOsc.connect(sacredGain);
        sacredGain.connect(outTarget);
        sacredOsc.start(now);
        sacredOsc.stop(stopTime);
        nodesToClean.push(sacredOsc, sacredGain);
      }

      // Renfort cristallin falsetto / krimanchuli dans le registre suraigu (midi >= 80, C6..A6)
      let suraiguOsc = null;
      if (!isLowPower && !isSoftTone && Number(midi) >= 80) {
        const suraiguAmt = clamp((Number(midi) - 79.0) / 12.0, 0.0, 1.0);
        suraiguOsc = ctxAc.createOscillator();
        const suraiguGain = ctxAc.createGain();
        suraiguOsc.type = "sine";
        suraiguOsc.frequency.value = baseFreq;
        suraiguGain.gain.value = 0.28 + suraiguAmt * 0.42;
        if (lfoGain) lfoGain.connect(suraiguOsc.frequency);
        suraiguOsc.connect(suraiguGain);
        suraiguGain.connect(envGain);
        nodesToClean.push(suraiguOsc, suraiguGain);
      }

      // Harmonique de cloche cristalline ("Carol of the Bells")
      if (!isLowPower && !isSoftTone && (ornament === "bell" || roleProf.bellMix > 0.12)) {
        const bellOsc = ctxAc.createOscillator();
        const bellGain = ctxAc.createGain();
        bellOsc.type = "sine";
        bellOsc.frequency.value = clamp(baseFreq * 2.0, 120.0, 6200.0);
        const bAmp = gainAmp * (ornament === "bell" ? 0.34 : roleProf.bellMix * 0.55);
        if (typeof bellGain.gain.setValueAtTime === "function") {
          bellGain.gain.setValueAtTime(0.0005, now);
          bellGain.gain.linearRampToValueAtTime(bAmp, now + 0.008);
          bellGain.gain.exponentialRampToValueAtTime(0.0004, now + Math.min(0.45, safeDur + 0.12));
        } else {
          bellGain.gain.value = bAmp;
        }
        bellOsc.connect(bellGain);
        bellGain.connect(outTarget);
        bellOsc.start(now);
        bellOsc.stop(now + Math.min(0.48, safeDur + 0.15));
        nodesToClean.push(bellOsc, bellGain);
      }

      oscMain.start(now);
      if (oscChorus) oscChorus.start(now);
      if (oscSub) oscSub.start(now);
      if (lfo) lfo.start(now);
      if (suraiguOsc) {
        suraiguOsc.start(now);
        suraiguOsc.stop(stopTime);
      }
      oscMain.stop(stopTime);
      if (oscChorus) oscChorus.stop(stopTime);
      if (oscSub) oscSub.stop(stopTime);
      if (lfo) lfo.stop(stopTime);

      const handle = {
        nodes: nodesToClean,
        startAt: now,
        stopAt: stopTime,
        voiceIndex: vIdx,
        isCarillon: false,
        envGain,
        panNode,
        spatialGainNode,
        lastPan: initPan,
        lastGain: initSpatialGain,
        fadingOut: false,
        released: false
      };
      activeVoices.add(handle);
      updateAutoHeadroom(baseNow);
      if (typeof oscMain.onended !== "undefined") {
        oscMain.onended = () => releaseVoiceHandle(handle);
      }
      return handle;
    }

    function playNote(opt) {
      if (muted) return false;
      const ctxAc = ensureContext();
      if (!ctxAc || !masterGain) return false;
      if (ctxAc.state === "suspended" && typeof ctxAc.resume === "function") {
        ctxAc.resume().catch(function () {});
      }

      const o = opt || {};
      const midis = Array.isArray(o.midis)
        ? o.midis
        : (o.midi !== undefined ? [o.midi] : (o.note ? [noteNameToMidi(o.note)].filter((x) => x !== null) : []));
      if (!midis.length) return false;

      // Routing dry (avec filtre chaleur vocale) + reverb wet
      const voiceBus = vocalWarmth || dryGain || masterGain;
      const perToneGain = clamp((o.gain !== undefined ? o.gain : 0.24) / Math.sqrt(midis.length), 0.04, 0.36);

      for (let i = 0; i < midis.length; i++) {
        playSingleTone(ctxAc, voiceBus, midis[i], o.durSec || 0.4, {
          vowel: o.vowel || "O",
          role: o.role || "shua_khma",
          voiceIndex: o.voiceIndex,
          ornament: o.ornament || "none",
          animStyle: o.animStyle,
          dynamic: o.dynamic,
          dynLevel: o.dynLevel,
          articulation: o.articulation,
          prevMidi: o.prevMidi,
          afterRest: o.afterRest,
          formantShift: o.formantShift,
          dinoGrit: o.dinoGrit,
          voiceTimbre: o.voiceTimbre,
          softTone: o.softTone,
          tremoloHz: o.tremoloHz,
          tremoloDepth: o.tremoloDepth,
          tremoloWave: o.tremoloWave,
          pan: o.pan,
          gain: perToneGain,
          startOffsetSec: o.startOffsetSec
        });
      }
      if (convolver && !convolver._h2DryLinked && dryGain) {
        try {
          dryGain.connect(convolver);
          convolver._h2DryLinked = true;
        } catch (_) {}
      }

      if (midis.length > 1) stats.chordsPlayed++;
      stats.notesPlayed += midis.length;
      stats.lastNoteAt = Date.now();
      return true;
    }

    function playPreviewNote(dinoIdx, extra) {
      unlock();
      const idx = clamp(Math.round(Number(dinoIdx) || 0), 0, MAX_VOICES - 1);
      // 1 note monophonique caractéristique par personnage
      const previewPresets = [
        { midis: [43], vowel: "O", role: "bani", ornament: "throat", durSec: 0.85 },
        { midis: [55], vowel: "E", role: "shua_khma", ornament: "mordent", durSec: 0.7 },
        { midis: [70], vowel: "A", role: "mtkmeli", ornament: "bell", durSec: 0.45 },
        { midis: [62], vowel: "U", role: "shua_khma", ornament: "mordent", durSec: 0.7 },
        { midis: [71], vowel: "E", role: "mtkmeli", ornament: "bell", durSec: 0.65 },
        { midis: [74], vowel: "I", role: "krimanchuli", ornament: "krimanchuli", durSec: 0.75 },
        { midis: [43], vowel: "O", role: "bani", ornament: "throat", durSec: 0.75 }
      ];
      const base = previewPresets[idx % previewPresets.length];
      const merged = Object.assign({}, base, { voiceIndex: idx, pan: DEFAULT_PAN_BY_VOICE[idx] || 0.0 }, extra || {});
      return playNote(merged);
    }

    function playBreath(opt) {
      if (muted) return false;
      const ctxAc = ensureContext();
      if (!ctxAc || !masterGain) return false;
      if (ctxAc.state === "suspended" && typeof ctxAc.resume === "function") {
        ctxAc.resume().catch(function () {});
      }

      const o = opt || {};
      const dur = clamp(Number(o.durSec !== undefined ? o.durSec : 1.05), 0.35, 3.0);
      const gainBase = clamp(o.gain !== undefined ? Number(o.gain) : 0.22, 0.02, 0.70);
      const pan = o.pan !== undefined ? clamp(Number(o.pan), -0.95, 0.95) : -0.12;
      const now = Number(ctxAc.currentTime) || 0;
      const voiceBus = dryGain || masterGain;
      const noiseBuf = getBreathNoiseBuffer(ctxAc);
      const nodesToClean = [];

      const envGain = ctxAc.createGain();
      const panNode = typeof ctxAc.createStereoPanner === "function" ? ctxAc.createStereoPanner() : null;
      if (panNode) {
        panNode.pan.value = pan;
        envGain.connect(panNode);
        panNode.connect(voiceBus);
        nodesToClean.push(panNode);
      } else {
        envGain.connect(voiceBus);
      }
      nodesToClean.push(envGain);

      const peakIn = clamp(gainBase * 0.72 * (isLowPower ? 0.88 : 1.0), 0.01, 0.50);
      const peakOut = clamp(gainBase * (isLowPower ? 0.88 : 1.0), 0.01, 0.55);
      if (typeof envGain.gain.setValueAtTime === "function") {
        envGain.gain.setValueAtTime(0.0004, now);
        envGain.gain.linearRampToValueAtTime(peakIn, now + dur * 0.26);
        envGain.gain.linearRampToValueAtTime(peakIn * 0.22, now + dur * 0.50);
        envGain.gain.linearRampToValueAtTime(peakOut, now + dur * 0.68);
        envGain.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      } else {
        envGain.gain.value = peakOut;
      }

      let primaryNode = null;
      if (noiseBuf && typeof ctxAc.createBufferSource === "function") {
        const src = ctxAc.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        if (typeof ctxAc.createBiquadFilter === "function") {
          const bp = ctxAc.createBiquadFilter();
          bp.type = "bandpass";
          bp.Q.value = 1.45;
          bp.frequency.value = 520;
          if (typeof bp.frequency.setValueAtTime === "function" && typeof bp.frequency.linearRampToValueAtTime === "function") {
            bp.frequency.setValueAtTime(520, now);
            bp.frequency.linearRampToValueAtTime(780, now + dur * 0.48);
            bp.frequency.linearRampToValueAtTime(440, now + dur);
          }
          src.connect(bp);
          bp.connect(envGain);
          nodesToClean.push(bp);
        } else {
          src.connect(envGain);
        }
        src.start(now);
        src.stop(now + dur + 0.03);
        nodesToClean.push(src);
        primaryNode = src;
      } else {
        const oscFallback = ctxAc.createOscillator();
        const lpGain = ctxAc.createGain();
        lpGain.gain.value = 0.06;
        oscFallback.type = "sine";
        oscFallback.frequency.value = 180;
        oscFallback.connect(lpGain);
        lpGain.connect(envGain);
        oscFallback.start(now);
        oscFallback.stop(now + dur + 0.03);
        nodesToClean.push(oscFallback, lpGain);
        primaryNode = oscFallback;
      }

      const handle = {
        nodes: nodesToClean,
        stopAt: now + dur + 0.03,
        voiceIndex: 0,
        isCarillon: false,
        envGain,
        panNode,
        spatialGainNode: envGain,
        lastPan: pan,
        lastGain: 1.0,
        released: false
      };
      activeVoices.add(handle);
      if (primaryNode && typeof primaryNode.onended !== "undefined") {
        primaryNode.onended = () => releaseVoiceHandle(handle);
      }

      stats.lastNoteAt = Date.now();
      return true;
    }

    function playCough(opt) {
      if (muted) return false;
      const ctxAc = ensureContext();
      if (!ctxAc || !masterGain) return false;
      if (ctxAc.state === "suspended" && typeof ctxAc.resume === "function") {
        ctxAc.resume().catch(function () {});
      }

      const o = opt || {};
      const vIdx = o.voiceIndex !== undefined ? clamp(Math.round(Number(o.voiceIndex)), 0, MAX_VOICES - 1) : 0;
      const style = o.style === "dry_triple" ? "dry_triple" : "deep_double";
      const gainBase = clamp(o.gain !== undefined ? Number(o.gain) : 0.42, 0.05, 0.85);
      const pan = o.pan !== undefined ? clamp(Number(o.pan), -0.95, 0.95) : (DEFAULT_PAN_BY_VOICE[vIdx] || 0.0);
      const now = Number(ctxAc.currentTime) || 0;
      const voiceBus = dryGain || masterGain;
      const noiseBuf = getBreathNoiseBuffer(ctxAc);

      const pulses = style === "dry_triple"
        ? [
            { offset: 0.0, dur: 0.09, fNoise: 1120, q: 3.8, fStart: 290, fEnd: 205, lpHz: 1450, amp: 0.82 },
            { offset: 0.17, dur: 0.10, fNoise: 980, q: 3.6, fStart: 270, fEnd: 185, lpHz: 1380, amp: 0.96 },
            { offset: 0.36, dur: 0.13, fNoise: 840, q: 3.2, fStart: 245, fEnd: 205, lpHz: 1320, amp: 0.72 }
          ]
        : [
            { offset: 0.0, dur: 0.13, fNoise: 440, q: 2.5, fStart: 125, fEnd: 74, lpHz: 560, amp: 0.85 },
            { offset: 0.22, dur: 0.21, fNoise: 340, q: 2.2, fStart: 112, fEnd: 62, lpHz: 520, amp: 1.15 }
          ];

      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const t0 = now + p.offset;
        const dur = p.dur;
        const nodesToClean = [];

        const envGain = ctxAc.createGain();
        const panNode = typeof ctxAc.createStereoPanner === "function" ? ctxAc.createStereoPanner() : null;
        if (panNode) {
          panNode.pan.value = pan;
          envGain.connect(panNode);
          panNode.connect(voiceBus);
          nodesToClean.push(panNode);
        } else {
          envGain.connect(voiceBus);
        }
        nodesToClean.push(envGain);

        const peakAmp = clamp(gainBase * p.amp * (isLowPower ? 0.88 : 1.0), 0.02, 0.75);
        if (typeof envGain.gain.setValueAtTime === "function") {
          envGain.gain.setValueAtTime(0.0005, t0);
          envGain.gain.linearRampToValueAtTime(peakAmp, t0 + 0.008);
          envGain.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
        } else {
          envGain.gain.value = peakAmp;
        }

        // Corps vocal guttural de la toux
        const osc = ctxAc.createOscillator();
        osc.type = style === "dry_triple" ? "triangle" : "sawtooth";
        osc.frequency.value = p.fStart;
        if (typeof osc.frequency.setValueAtTime === "function" && typeof osc.frequency.exponentialRampToValueAtTime === "function") {
          osc.frequency.setValueAtTime(p.fStart, t0);
          osc.frequency.exponentialRampToValueAtTime(Math.max(32, p.fEnd), t0 + dur);
        }
        const oscGain = ctxAc.createGain();
        oscGain.gain.value = style === "dry_triple" ? 0.45 : 0.68;
        if (typeof ctxAc.createBiquadFilter === "function") {
          const lp = ctxAc.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = p.lpHz;
          lp.Q.value = 1.2;
          osc.connect(lp);
          lp.connect(oscGain);
          nodesToClean.push(lp);
        } else {
          osc.connect(oscGain);
        }
        oscGain.connect(envGain);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
        nodesToClean.push(osc, oscGain);

        // Bruit expiratoire filtré
        if (noiseBuf && typeof ctxAc.createBufferSource === "function") {
          const src = ctxAc.createBufferSource();
          src.buffer = noiseBuf;
          src.loop = true;
          const nGain = ctxAc.createGain();
          nGain.gain.value = style === "dry_triple" ? 0.92 : 0.78;
          if (typeof ctxAc.createBiquadFilter === "function") {
            const bp = ctxAc.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = p.fNoise;
            bp.Q.value = p.q;
            src.connect(bp);
            bp.connect(nGain);
            nodesToClean.push(bp);
          } else {
            src.connect(nGain);
          }
          nGain.connect(envGain);
          src.start(t0);
          src.stop(t0 + dur + 0.02);
          nodesToClean.push(src, nGain);
        }

        const handle = {
          nodes: nodesToClean,
          stopAt: t0 + dur + 0.02,
          voiceIndex: vIdx,
          isCarillon: false,
          envGain,
          panNode,
          spatialGainNode: envGain,
          lastPan: pan,
          lastGain: 1.0,
          released: false
        };
        activeVoices.add(handle);
        if (typeof osc.onended !== "undefined") {
          osc.onended = () => releaseVoiceHandle(handle);
        }
      }

      stats.lastNoteAt = Date.now();
      return true;
    }

    function playSingleCarillonTone(ctxAc, destNode, midi, durSec, opt) {
      const baseNow = Number(ctxAc.currentTime) || 0;
      enforcePolyphonyLimit(ctxAc, baseNow, true);
      const startOffset = Math.max(0, Number(opt.startOffsetSec) || 0);
      const now = baseNow + startOffset;
      const rawDur = Math.max(0.12, Number(durSec) || 0.45);
      const ringDur = isLowPower
        ? Math.min(1.1, Math.max(0.35, rawDur * 1.25))
        : Math.min(1.65, Math.max(0.42, rawDur * 1.35));
      const dynKey = String(opt.dynamic || "mf").toLowerCase();
      const dynLevel = clamp(opt.dynLevel !== undefined ? Number(opt.dynLevel) : (DYNAMIC_LEVELS[dynKey] || 0.72), 0.12, 1.35);
      const dynScale = clamp(dynLevel / 0.72, 0.25, 1.55);
      const baseGain = opt.gain !== undefined ? Number(opt.gain) : 0.22;
      const toneAmp = clamp(baseGain * dynScale, 0.02, 0.45);
      const baseFreq = clamp(midiToFreq(midi, georgianIntonation), 80.0, 4200.0);

      const panNode = typeof ctxAc.createStereoPanner === "function" ? ctxAc.createStereoPanner() : null;
      const spatialGainNode = ctxAc.createGain();
      const outTarget = panNode || spatialGainNode;
      const nodesToClean = [spatialGainNode];
      const initCarPan = (spatialState.enabled && spatialState.carillonPan !== null)
        ? spatialState.carillonPan
        : (opt.pan !== undefined ? Number(opt.pan) : 0.36);
      const initCarGain = spatialState.enabled ? spatialState.carillonGain : 1.0;
      spatialGainNode.gain.value = initCarGain;
      spatialGainNode.connect(destNode);
      if (panNode) {
        panNode.pan.value = clamp(initCarPan, -0.95, 0.95);
        panNode.connect(spatialGainNode);
        nodesToClean.push(panNode);
      }

      const partials = isLowPower
        ? [
            { ratio: 1.0, amp: 1.0, decay: ringDur, atk: 0.004 },
            { ratio: 2.0, amp: 0.36, decay: ringDur * 0.65, atk: 0.004 }
          ]
        : [
            { ratio: 1.0, amp: 1.0, decay: ringDur, atk: 0.004 },
            { ratio: 2.0, amp: 0.36, decay: ringDur * 0.65, atk: 0.004 },
            { ratio: 2.756, amp: 0.18, decay: ringDur * 0.28, atk: 0.003 },
            { ratio: 4.0, amp: 0.14, decay: 0.028, atk: 0.0015 }
          ];

      let primaryOsc = null;
      const maxStop = now + ringDur + 0.06;
      for (let p = 0; p < partials.length; p++) {
        const spec = partials[p];
        const freq = p === 3 ? Math.min(7200.0, baseFreq * spec.ratio) : Math.min(7800.0, baseFreq * spec.ratio);
        const osc = ctxAc.createOscillator();
        const gNode = ctxAc.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const peak = clamp(toneAmp * spec.amp, 0.001, 0.55);
        const stopAt = now + Math.max(0.035, spec.decay) + 0.04;
        if (typeof gNode.gain.setValueAtTime === "function") {
          gNode.gain.setValueAtTime(0.0004, now);
          gNode.gain.linearRampToValueAtTime(peak, now + spec.atk);
          gNode.gain.exponentialRampToValueAtTime(0.0004, now + Math.max(0.03, spec.decay));
        } else {
          gNode.gain.value = peak;
        }
        osc.connect(gNode);
        gNode.connect(outTarget);
        osc.start(now);
        osc.stop(stopAt);
        nodesToClean.push(osc, gNode);
        if (p === 0) primaryOsc = osc;
      }

      const handle = {
        nodes: nodesToClean,
        startAt: now,
        stopAt: maxStop,
        voiceIndex: -1,
        isCarillon: true,
        envGain: null,
        panNode,
        spatialGainNode,
        lastPan: initCarPan,
        lastGain: initCarGain,
        fadingOut: false,
        released: false
      };
      activeVoices.add(handle);
      updateAutoHeadroom(baseNow);
      if (primaryOsc && typeof primaryOsc.onended !== "undefined") {
        primaryOsc.onended = () => releaseVoiceHandle(handle);
      }
      return handle;
    }

    function playCarillonNote(opt) {
      if (muted) return false;
      const ctxAc = ensureContext();
      if (!ctxAc || !masterGain) return false;
      if (ctxAc.state === "suspended" && typeof ctxAc.resume === "function") {
        ctxAc.resume().catch(function () {});
      }

      const o = opt || {};
      const rawMidis = Array.isArray(o.midis)
        ? o.midis
        : (o.midi !== undefined ? [o.midi] : (o.note ? [noteNameToMidi(o.note)].filter((x) => x !== null) : []));
      if (!rawMidis.length) return false;
      const midis = isLowPower ? rawMidis.slice(0, 2) : rawMidis;

      const voiceBus = dryGain || masterGain;
      const perToneGain = clamp((o.gain !== undefined ? Number(o.gain) : 0.22) / Math.sqrt(midis.length), 0.04, 0.34);
      const pan = o.pan !== undefined ? Number(o.pan) : 0.36;

      for (let i = 0; i < midis.length; i++) {
        playSingleCarillonTone(ctxAc, voiceBus, midis[i], o.durSec || 0.45, {
          dynamic: o.dynamic,
          dynLevel: o.dynLevel,
          pan,
          gain: perToneGain,
          startOffsetSec: o.startOffsetSec
        });
      }
      if (convolver && !convolver._h2DryLinked && dryGain) {
        try {
          dryGain.connect(convolver);
          convolver._h2DryLinked = true;
        } catch (_) {}
      }

      if (midis.length > 1) stats.chordsPlayed++;
      stats.notesPlayed += midis.length;
      stats.lastNoteAt = Date.now();
      return true;
    }

    function playCarillonPreview(extra) {
      unlock();
      const o = extra || {};
      return playCarillonNote(Object.assign({
        midis: [79, 83, 86],
        durSec: 0.95,
        dynamic: "f",
        pan: 0.36,
        gain: 0.24
      }, o));
    }

    function resetCarillonState() {
      carillonState.active = false;
      carillonState.playing = false;
      carillonState.midi = 0;
      carillonState.midis = [];
      carillonState.pitchNorm = 0.5;
      carillonState.barIndex = 0;
      carillonState.barIndices = [];
      carillonState.malletHand = 0;
      carillonState.intensity = 0.0;
      carillonState.dynamic = "mf";
      carillonState.dynLevel = 0.72;
      carillonState.articulation = "staccato";
      carillonState.mood = "joyful";
      carillonState.interval = 0;
      carillonState.accentAmt = 0.0;
      carillonState.vibratoDepth = 0.25;
      carillonState.noteProgress = 0.0;
      carillonState.strikeAge = 0.0;
      carillonState.noteDurSec = 0.0;
      carillonState.triggerId = "";
      carillonState.noteIdx = -1;
      carillonState.noteKey = "";
      carillonState.label = "";
    }

    function resetVoiceStates() {
      for (let i = 0; i < voiceStates.length; i++) {
        const vs = voiceStates[i];
        vs.active = false;
        vs.intensity = 0.0;
        vs.dynamic = "mf";
        vs.dynLevel = 0.72;
        vs.articulation = "normal";
        vs.mood = "neutral";
        vs.phraseProgress = 0.0;
        vs.interval = 0;
        vs.accentAmt = 0.0;
        vs.vibratoDepth = 0.35;
        vs.afterRest = false;
        vs.midi = 0;
        vs.pitchNorm = 0.5;
        vs.vowel = "O";
        vs.animStyle = "idle";
        vs.ornament = "none";
        vs.noteProgress = 0.0;
        vs.beatPhase = 0.0;
        vs.triggerId = "";
        vs.noteIdx = -1;
        vs.noteKey = "";
        vs.noteDurSec = 0.0;
        vs.mouthAmp = 0.0;
        vs.swing = 0.0;
        vs.playing = false;
        vs.label = "";
      }
    }

    function syncTimelineScore(scoreClips, t, isPlaying) {
      const nowT = Math.max(0.0, Number(t) || 0.0);
      const playing = Boolean(isPlaying);

      if (!playing) {
        if (wasPlaying) {
          stopAll();
        }
        wasPlaying = false;
      } else {
        if (!wasPlaying || nowT < lastSyncTime - 0.05) {
          stopAll();
        }
        wasPlaying = true;
      }
      lastSyncTime = nowT;

      resetVoiceStates();
      if (!Array.isArray(scoreClips) || scoreClips.length === 0) {
        if (playing) firedNotes.clear();
        return voiceStates;
      }
      const ctxAc = playing && !muted ? ensureContext() : null;
      const acReady = Boolean(ctxAc && ctxAc.state !== "suspended");
      if (acReady) {
        sweepExpiredVoices(Number(ctxAc.currentTime) || 0);
      }

      for (let i = 0; i < scoreClips.length; i++) {
        const clip = scoreClips[i];
        if (!clip || clip.disabled) continue;
        if (nowT < clip.start || nowT >= clip.start + clip.duration) continue;

        const tp = clip.triggerParams && typeof clip.triggerParams === "object" ? clip.triggerParams : {};
        const bpm = clamp(tp.bpm || 150, 30, 300);
        const swingAmt = clamp(tp.swing !== undefined ? Number(tp.swing) : 0.0, 0.0, 1.0);
        const seq = getParsedScore(tp.notes || "", bpm, swingAmt);
        if (!seq.events.length || seq.totalSec <= 0.0001) continue;

        const localT = nowT - clip.start;
        const loopLocal = tp.loop ? (localT % seq.totalSec) : localT;
        if (loopLocal >= seq.totalSec) continue;

        // Trouver l'événement actif
        let activeEv = null;
        for (let e = 0; e < seq.events.length; e++) {
          const ev = seq.events[e];
          if (loopLocal >= ev.startSec && loopLocal < ev.startSec + ev.durSec) {
            activeEv = ev;
            break;
          }
        }
        const dinoIdx = clamp(Math.round(Number(tp.dinoIndex !== undefined ? tp.dinoIndex : (clip.track || 0))), 0, MAX_VOICES - 1);
        const role = String(tp.voiceRole || (clip.triggerType === "audio_drone" ? "bani" : "shua_khma"));
        const animStyle = String(tp.animStyle || "ostinato");
        const ornament = String(tp.ornament || "none");
        const dinoGrit = clamp(Number(tp.dinoGrit) || 0.0, 0.0, 1.0);
        const voiceTimbre = tp.voiceTimbre ? String(tp.voiceTimbre) : "";
        const softTone = clamp(Number(tp.softTone) || 0.0, 0.0, 1.0);
        const tremoloHz = clamp(Number(tp.tremoloHz) || 0.0, 0.0, 24.0);
        const tremoloDepth = clamp(tp.tremoloDepth !== undefined ? Number(tp.tremoloDepth) : (tremoloHz > 0 ? 0.50 : 0.0), 0.0, 1.0);
        const tremoloWave = String(tp.tremoloWave || "sine");
        const pan = tp.pan !== undefined ? Number(tp.pan) : (DEFAULT_PAN_BY_VOICE[dinoIdx] || 0.0);
        const gain = tp.gain !== undefined ? Number(tp.gain) : 0.24;
        const loopCycle = tp.loop ? Math.floor(localT / seq.totalSec) : 0;
        const clipDynKey = String(tp.dynamic || "mf").toLowerCase();
        const clipEndKey = String(tp.dynamicEnd || clipDynKey).toLowerCase();
        const startDyn = DYNAMIC_LEVELS[clipDynKey] !== undefined ? DYNAMIC_LEVELS[clipDynKey] : 0.72;
        const endDyn = DYNAMIC_LEVELS[clipEndKey] !== undefined ? DYNAMIC_LEVELS[clipEndKey] : startDyn;

        const scheduleLookaheadNotes = () => {
          if (!playing || muted || !acReady) return;
          for (let e = 0; e < seq.events.length; e++) {
            const ev = seq.events[e];
            if (!ev || ev.isRest) continue;
            let offsetSec = -1;
            let targetCycle = loopCycle;
            if (ev.startSec > loopLocal && ev.startSec <= loopLocal + LOOKAHEAD_SEC) {
              offsetSec = ev.startSec - loopLocal;
            } else if (tp.loop && (loopLocal + LOOKAHEAD_SEC) >= seq.totalSec && ev.startSec <= (loopLocal + LOOKAHEAD_SEC - seq.totalSec)) {
              offsetSec = (seq.totalSec - loopLocal) + ev.startSec;
              targetCycle = loopCycle + 1;
            }
            if (offsetSec <= 0) continue;
            const fireAtGlobal = nowT + offsetSec;
            if (fireAtGlobal >= clip.start + clip.duration) continue;
            const aheadKey = String(clip.id || i) + ":" + targetCycle + ":" + ev.idx;
            if (firedNotes.has(aheadKey)) continue;
            firedNotes.add(aheadKey);
            const evPhraseProg = clamp(ev.startSec / Math.max(0.02, seq.totalSec), 0.0, 1.0);
            let evDynNow = lerp(startDyn, endDyn, evPhraseProg);
            const evDynKey = ev.dynamic || (evPhraseProg > 0.65 && clipEndKey !== clipDynKey ? clipEndKey : clipDynKey);
            if (ev.dynamic && DYNAMIC_LEVELS[ev.dynamic] !== undefined) {
              evDynNow = (ev.dynamic === "sfz" || ev.dynamic === "fp") ? DYNAMIC_LEVELS[ev.dynamic] : lerp(evDynNow, DYNAMIC_LEVELS[ev.dynamic], 0.78);
            }
            const evArt = ev.articulation || ARTICULATION_ALIASES[String(tp.articulation || "").toLowerCase()] || defaultArtFromStyle(animStyle);
            const remainEv = Math.min(ev.durSec, (clip.start + clip.duration) - fireAtGlobal);
            playNote({
              midis: ev.midis,
              durSec: Math.max(0.08, remainEv * 0.94),
              vowel: ev.vowel,
              role,
              voiceIndex: dinoIdx,
              ornament,
              animStyle,
              dynamic: evDynKey,
              dynLevel: clamp(evDynNow, 0.14, 1.35),
              articulation: evArt,
              prevMidi: ev.prevMidi,
              afterRest: ev.afterRest,
              dinoGrit,
              voiceTimbre,
              softTone,
              tremoloHz,
              tremoloDepth,
              tremoloWave,
              pan,
              gain,
              startOffsetSec: offsetSec
            });
          }
        };

        if (!activeEv || activeEv.isRest) {
          scheduleLookaheadNotes();
          continue;
        }

        const avgMidi = activeEv.midis.reduce((s, m) => s + m, 0) / activeEv.midis.length;
        const localInNote = Math.max(0.0, loopLocal - activeEv.startSec);
        const remainInNote = Math.max(0.0, activeEv.durSec - localInNote);
        const prog = clamp(localInNote / Math.max(0.02, activeEv.durSec), 0.0, 1.0);
        const phraseProg = clamp(loopLocal / Math.max(0.02, seq.totalSec), 0.0, 1.0);
        const beatPhase = (nowT * (bpm / 60.0)) % 1.0;
        const noteKey = String(clip.id || i) + ":" + loopCycle + ":" + activeEv.idx;

        // Calcul nuancé de la dynamique, articulation et humeur (rétro-compatible mf/normal)
        let dynNow = lerp(startDyn, endDyn, phraseProg);
        if (tp.phraseShape === "arch" || tp.phraseShape === "swell") {
          dynNow += 0.10 * Math.sin(phraseProg * Math.PI);
        }
        const effDynKey = activeEv.dynamic || (phraseProg > 0.65 && clipEndKey !== clipDynKey ? clipEndKey : clipDynKey);
        if (activeEv.dynamic && DYNAMIC_LEVELS[activeEv.dynamic] !== undefined) {
          const noteDyn = DYNAMIC_LEVELS[activeEv.dynamic];
          if (activeEv.dynamic === "sfz" || activeEv.dynamic === "fp") {
            dynNow = noteDyn;
          } else {
            dynNow = lerp(dynNow, noteDyn, 0.78);
          }
        }

        const articulation = activeEv.articulation || ARTICULATION_ALIASES[String(tp.articulation || "").toLowerCase()] || defaultArtFromStyle(animStyle);
        const mood = String(tp.mood || defaultMoodFromStyle(animStyle)).toLowerCase();

        if (effDynKey === "fp") {
          dynNow = lerp(1.10, 0.36, smooth01(prog / 0.45));
        } else if (articulation === "fermata") {
          dynNow += 0.14 * smooth01((prog - 0.18) / 0.68);
        }
        if (activeEv.isSwungOffbeat && swingAmt > 0.05) {
          dynNow *= 1.0 + 0.11 * swingAmt;
        }
        dynNow = clamp(dynNow, 0.14, 1.35);

        // Enveloppe de bouche exacte modulée par la nuance & l'articulation
        const atk = articulation === "staccato"
          ? Math.min(0.022, activeEv.durSec * 0.14)
          : (articulation === "legato" ? Math.min(0.065, activeEv.durSec * 0.28) : Math.min(0.045, activeEv.durSec * 0.22));
        const rel = articulation === "legato"
          ? Math.min(0.042, activeEv.durSec * 0.16)
          : Math.min(0.075, activeEv.durSec * 0.24);
        let mouthAmp = 1.0 - prog * (articulation === "legato" ? 0.08 : 0.14);
        if (localInNote < atk) {
          mouthAmp = clamp(localInNote / Math.max(0.008, atk), 0.18, 1.0);
        } else if (remainInNote < rel) {
          const rFrac = clamp(remainInNote / Math.max(0.008, rel), 0.0, 1.0);
          mouthAmp = 0.08 + rFrac * 0.78;
        }
        if (articulation === "staccato") {
          if (prog > 0.56) {
            mouthAmp *= 1.0 - smooth01((prog - 0.56) / 0.34) * 0.78;
          }
        }
        if (articulation === "whisper" || effDynKey === "pp" || effDynKey === "ppp") {
          mouthAmp *= 0.54;
        } else if (effDynKey !== "mf" || articulation !== "normal") {
          const dynMouthMult = lerp(0.58, 1.22, smooth01((dynNow - 0.22) / 0.90));
          mouthAmp *= dynMouthMult;
        }
        if (ornament === "krimanchuli" && prog >= 0.28 && prog <= 0.62) {
          mouthAmp = clamp(mouthAmp * 1.12, 0.2, 1.18);
        }

        const accentAmt = effDynKey === "sfz" ? 1.0
          : (effDynKey === "fp" ? 0.85 * (1.0 - prog)
            : (articulation === "marcato" ? 0.78
              : (articulation === "accent" ? 0.65
                : (articulation === "staccato" ? 0.42 : 0.15 * clamp(dynNow, 0.0, 1.0)))));
        const vibratoDepth = articulation === "tremolo" ? 1.35
          : ((ornament === "krimanchuli" || ornament === "yodel") ? 1.20
            : (ornament === "vibrato" ? 0.95
              : (articulation === "fermata" ? 0.85 : (articulation === "whisper" ? 0.15 : 0.35))));

        const vs = voiceStates[dinoIdx];
        vs.active = true;
        vs.playing = playing;
        vs.dynLevel = dynNow;
        vs.dynamic = effDynKey;
        vs.articulation = articulation;
        vs.mood = mood;
        vs.phraseProgress = phraseProg;
        vs.interval = activeEv.interval || 0;
        vs.accentAmt = clamp(accentAmt + (activeEv.isSwungOffbeat ? 0.24 * swingAmt : 0.0), 0.0, 1.2);
        vs.swing = swingAmt;
        vs.vibratoDepth = clamp(vibratoDepth, 0.0, 1.5);
        vs.afterRest = Boolean(activeEv.afterRest);
        vs.intensity = clamp(dynNow * (1.0 - prog * (articulation === "staccato" ? 0.55 : 0.22)), 0.14, 1.35);
        vs.midi = avgMidi;
        vs.pitchNorm = clamp((avgMidi - 36.0) / 56.0, 0.0, 1.0);
        vs.vowel = activeEv.vowel || "O";
        vs.animStyle = animStyle;
        vs.ornament = ornament;
        vs.role = role;
        vs.noteProgress = prog;
        vs.beatPhase = beatPhase;
        vs.triggerId = clip.id || "";
        vs.noteIdx = activeEv.idx;
        vs.noteKey = noteKey;
        vs.noteDurSec = activeEv.durSec;
        vs.mouthAmp = clamp(mouthAmp, 0.0, 1.22);
        vs.label = clip.label || "";

        if (playing && !muted && acReady) {
          const fireKey = noteKey;
          if (!firedNotes.has(fireKey)) {
            firedNotes.add(fireKey);
            const remainSec = Math.min(activeEv.durSec, (clip.start + clip.duration) - nowT);
            playNote({
              midis: activeEv.midis,
              durSec: Math.max(0.08, remainSec * 0.94),
              vowel: activeEv.vowel,
              role,
              voiceIndex: dinoIdx,
              ornament,
              animStyle,
              dynamic: effDynKey,
              dynLevel: dynNow,
              articulation,
              prevMidi: activeEv.prevMidi,
              afterRest: activeEv.afterRest,
              accentAmt: vs.accentAmt,
              vibratoDepth: vs.vibratoDepth,
              dinoGrit,
              voiceTimbre,
              softTone,
              tremoloHz,
              tremoloDepth,
              tremoloWave,
              pan,
              gain
            });
          }
          scheduleLookaheadNotes();
        }
      }

      return voiceStates;
    }

    function syncTimelineCarillon(carillonClips, t, isPlaying) {
      const nowT = Math.max(0.0, Number(t) || 0.0);
      const playing = Boolean(isPlaying);

      if (!playing) {
        if (wasCarillonPlaying) {
          firedCarillonNotes.clear();
        }
        wasCarillonPlaying = false;
      } else {
        if (!wasCarillonPlaying || nowT < lastCarillonSyncTime - 0.05) {
          firedCarillonNotes.clear();
        }
        wasCarillonPlaying = true;
      }
      lastCarillonSyncTime = nowT;

      resetCarillonState();
      if (!Array.isArray(carillonClips) || carillonClips.length === 0) {
        if (playing) firedCarillonNotes.clear();
        return Object.assign({}, carillonState);
      }
      const ctxAc = playing && !muted ? ensureContext() : null;
      const acReady = Boolean(ctxAc && ctxAc.state !== "suspended");

      for (let i = 0; i < carillonClips.length; i++) {
        const clip = carillonClips[i];
        if (!clip || clip.disabled) continue;
        if (nowT < clip.start || nowT >= clip.start + clip.duration) continue;

        const tp = clip.triggerParams && typeof clip.triggerParams === "object" ? clip.triggerParams : {};
        const bpm = clamp(tp.bpm || 150, 30, 300);
        const swingAmt = clamp(tp.swing !== undefined ? Number(tp.swing) : 0.0, 0.0, 1.0);
        const seq = getParsedScore(tp.notes || "", bpm, swingAmt);
        if (!seq.events.length || seq.totalSec <= 0.0001) continue;

        const localT = nowT - clip.start;
        const loopLocal = tp.loop ? (localT % seq.totalSec) : localT;
        if (loopLocal >= seq.totalSec) continue;

        let activeEv = null;
        for (let e = 0; e < seq.events.length; e++) {
          const ev = seq.events[e];
          if (loopLocal >= ev.startSec && loopLocal < ev.startSec + ev.durSec) {
            activeEv = ev;
            break;
          }
        }
        const loopCycle = tp.loop ? Math.floor(localT / seq.totalSec) : 0;
        const clipDynKey = String(tp.dynamic || "mf").toLowerCase();
        const clipEndKey = String(tp.dynamicEnd || clipDynKey).toLowerCase();
        const startDyn = DYNAMIC_LEVELS[clipDynKey] !== undefined ? DYNAMIC_LEVELS[clipDynKey] : 0.72;
        const endDyn = DYNAMIC_LEVELS[clipEndKey] !== undefined ? DYNAMIC_LEVELS[clipEndKey] : startDyn;
        const pan = tp.pan !== undefined ? Number(tp.pan) : 0.36;
        const gain = tp.gain !== undefined ? Number(tp.gain) : 0.22;

        const scheduleCarillonLookahead = (dynFallback) => {
          if (!playing || muted || !acReady) return;
          for (let e = 0; e < seq.events.length; e++) {
            const ev = seq.events[e];
            if (!ev || ev.isRest) continue;
            let offsetSec = -1;
            let targetCycle = loopCycle;
            if (ev.startSec > loopLocal && ev.startSec <= loopLocal + LOOKAHEAD_SEC) {
              offsetSec = ev.startSec - loopLocal;
            } else if (tp.loop && (loopLocal + LOOKAHEAD_SEC) >= seq.totalSec && ev.startSec <= (loopLocal + LOOKAHEAD_SEC - seq.totalSec)) {
              offsetSec = (seq.totalSec - loopLocal) + ev.startSec;
              targetCycle = loopCycle + 1;
            }
            if (offsetSec <= 0) continue;
            const fireAtGlobal = nowT + offsetSec;
            if (fireAtGlobal >= clip.start + clip.duration) continue;
            const aheadKey = "car:" + String(clip.id || i) + ":" + targetCycle + ":" + ev.idx;
            if (firedCarillonNotes.has(aheadKey)) continue;
            firedCarillonNotes.add(aheadKey);
            const remainEv = Math.min(ev.durSec, (clip.start + clip.duration) - fireAtGlobal);
            playCarillonNote({
              midis: ev.midis,
              durSec: Math.max(0.14, remainEv * 1.1),
              dynamic: ev.dynamic || clipDynKey,
              dynLevel: dynFallback,
              pan,
              gain,
              startOffsetSec: offsetSec
            });
          }
        };

        if (!activeEv || activeEv.isRest) {
          scheduleCarillonLookahead(startDyn);
          continue;
        }

        const avgMidi = activeEv.midis.reduce((s, m) => s + m, 0) / activeEv.midis.length;
        const localInNote = Math.max(0.0, loopLocal - activeEv.startSec);
        const prog = clamp(localInNote / Math.max(0.02, activeEv.durSec), 0.0, 1.0);
        const phraseProg = clamp(loopLocal / Math.max(0.02, seq.totalSec), 0.0, 1.0);
        const noteKey = "car:" + String(clip.id || i) + ":" + loopCycle + ":" + activeEv.idx;

        let dynNow = lerp(startDyn, endDyn, phraseProg);
        const effDynKey = activeEv.dynamic || (phraseProg > 0.65 && clipEndKey !== clipDynKey ? clipEndKey : clipDynKey);
        if (activeEv.dynamic && DYNAMIC_LEVELS[activeEv.dynamic] !== undefined) {
          const noteDyn = DYNAMIC_LEVELS[activeEv.dynamic];
          dynNow = (activeEv.dynamic === "sfz" || activeEv.dynamic === "fp") ? noteDyn : lerp(dynNow, noteDyn, 0.78);
        }
        if (activeEv.isSwungOffbeat && swingAmt > 0.05) {
          dynNow *= 1.0 + 0.11 * swingAmt;
        }
        dynNow = clamp(dynNow, 0.14, 1.35);

        const articulation = activeEv.articulation || ARTICULATION_ALIASES[String(tp.articulation || "").toLowerCase()] || "staccato";
        const mood = String(tp.mood || "joyful").toLowerCase();

        const barIndices = [];
        for (let mIdx = 0; mIdx < activeEv.midis.length; mIdx++) {
          const b = midiToCarillonBar(activeEv.midis[mIdx]);
          if (!barIndices.includes(b)) barIndices.push(b);
        }
        const accentBase = effDynKey === "sfz" ? 1.10 : (articulation === "marcato" ? 0.90 : 0.70);
        const accentAmt = clamp(accentBase + (activeEv.isSwungOffbeat ? 0.18 * swingAmt : 0.0), 0.45, 1.2);

        carillonState.active = true;
        carillonState.playing = playing;
        carillonState.midi = avgMidi;
        carillonState.midis = activeEv.midis.slice();
        carillonState.pitchNorm = clamp((avgMidi - 60.0) / 36.0, 0.0, 1.0);
        carillonState.barIndex = midiToCarillonBar(avgMidi);
        carillonState.barIndices = barIndices;
        carillonState.malletHand = activeEv.idx % 2;
        carillonState.intensity = clamp(dynNow * (1.0 - prog * 0.25), 0.18, 1.35);
        carillonState.dynamic = effDynKey;
        carillonState.dynLevel = dynNow;
        carillonState.articulation = articulation;
        carillonState.mood = mood;
        carillonState.interval = activeEv.interval || 0;
        carillonState.accentAmt = accentAmt;
        carillonState.vibratoDepth = 0.25;
        carillonState.noteProgress = prog;
        carillonState.strikeAge = localInNote;
        carillonState.noteDurSec = activeEv.durSec;
        carillonState.triggerId = clip.id || "";
        carillonState.noteIdx = activeEv.idx;
        carillonState.noteKey = noteKey;
        carillonState.label = clip.label || "";

        if (playing && !muted && acReady) {
          if (!firedCarillonNotes.has(noteKey)) {
            firedCarillonNotes.add(noteKey);
            const remainSec = Math.min(activeEv.durSec, (clip.start + clip.duration) - nowT);
            playCarillonNote({
              midis: activeEv.midis,
              durSec: Math.max(0.14, remainSec * 1.1),
              dynamic: effDynKey,
              dynLevel: dynNow,
              pan,
              gain
            });
          }
          scheduleCarillonLookahead(dynNow);
        }
        break;
      }

      return Object.assign({}, carillonState);
    }

    return {
      noteNameToMidi,
      midiToFreq,
      parseScoreSequence,
      unlock,
      stopAll,
      playNote,
      playPreviewNote,
      playBreath,
      playCough,
      playCarillonNote,
      playCarillonPreview,
      syncTimelineScore,
      syncTimelineCarillon,
      setMasterVolume,
      setReverbMix,
      setMuted,
      isMuted: () => muted,
      isLowPower: () => isLowPower,
      getContextState: () => (ac ? String(ac.state || "running") : "uninitialized"),
      setGeorgianIntonation,
      updateSpatialMix,
      resetSpatialMix,
      getSpatialState: () => ({
        enabled: spatialState.enabled,
        voicePan: spatialState.voicePan.slice(),
        voiceGain: spatialState.voiceGain.slice(),
        carillonPan: spatialState.carillonPan,
        carillonGain: spatialState.carillonGain
      }),
      getVoiceProfiles: () => VOICE_PROFILES.map((p) => Object.assign({}, p)),
      getVoiceStates: () => voiceStates.map((v) => Object.assign({}, v)),
      getCarillonState: () => Object.assign({}, carillonState),
      getStats: () => Object.assign({}, stats, { activeCount: activeVoices.size, muted, masterVolume, reverbMix, georgianIntonation, isLowPower })
    };
  }

  const singleton = createAudioEngine();
  if (typeof window !== "undefined") {
    window.createH2AudioEngine = createAudioEngine;
    window.H2AudioEngine = singleton;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      createAudioEngine,
      noteNameToMidi,
      midiToFreq,
      parseScoreSequence
    };
  }
})();
