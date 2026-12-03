// Utilitaires déterministes, bruit, couleurs et SFX WebAudio pour Dino Capture
// (config/biomes/dinopok/dinopok_utils.js)
(function () {
  const D = (window.DinopokBiome = window.DinopokBiome || {});

  D.PARAMS_SCHEMA = [
    { key: "rockDensity", label: "Densité de blocs rocheux", min: 0.4, max: 1.8, step: 0.1, default: 1.0, rebuildChunks: false },
    { key: "weatherIntensity", label: "Particules d'ambiance", min: 0.0, max: 1.5, step: 0.1, default: 0.75, rebuildChunks: false },
    { key: "dinopokCombatTimeScale", label: "Vitesse du temps en combat (×)", min: 0.1, max: 2.0, step: 0.05, default: 0.5, rebuildChunks: false },
  ];

  function getCombatTimeScale(env) {
    const raw = env && env.biome ? env.biome.dinopokCombatTimeScale : undefined;
    const num = raw === undefined || raw === null || Number.isNaN(Number(raw)) ? 0.5 : Number(raw);
    return clamp(num, 0.1, 2.0);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return (((n ^ (n >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  }

  function valueNoise2D(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, seed, octaves = 3) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise2D(x * freq, y * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function mixRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }
  function shadeRGB(c, amount) {
    if (amount >= 0) {
      return [lerp(c[0], 255, amount), lerp(c[1], 255, amount), lerp(c[2], 255, amount)];
    }
    const f = 1 + amount;
    return [c[0] * f, c[1] * f, c[2] * f];
  }
  function rgbStr(c, a = 1) {
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${clamp(a, 0, 1).toFixed(3)})`;
  }

  let audioCtx = null;
  function getAudioCtx() {
    if (typeof window === "undefined") return null;
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isSfxMuted === "function") {
        if (ha.isSfxMuted()) return null;
      } else {
        const rs = localStorage.getItem("assemblage_sfx_muted");
        if (rs === "1" || (rs === null && localStorage.getItem("assemblage_audio_muted") === "1")) return null;
      }
    } catch (_e) {}
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (_e) { return null; }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type = "triangle", gain = 0.075) {
    const ac = getAudioCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (_e) {}
  }

  function playSound(kind) {
    const ba = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (ba && typeof ba.triggerAccent === "function") {
      if (kind === "encounter") ba.triggerAccent("encounter_alert");
      else if (kind === "capture_pulse") ba.triggerAccent("capture_tension");
      else if (kind === "capture" || kind === "victory") ba.triggerAccent("capture_success");
      else if (kind === "ko") ba.triggerAccent("ko_down");
    }
    switch (kind) {
      case "encounter":
        playTone(340, 680, 0.14, "square", 0.07);
        setTimeout(() => playTone(510, 920, 0.18, "triangle", 0.07), 90);
        break;
      case "pause":
        playTone(620, 440, 0.08, "sine", 0.05);
        break;
      case "resume":
        playTone(460, 700, 0.08, "sine", 0.05);
        break;
      case "deploy":
        playTone(380, 840, 0.2, "triangle", 0.08);
        break;
      case "recall":
        playTone(780, 320, 0.18, "sine", 0.07);
        break;
      case "melee":
        playTone(220, 75, 0.12, "sawtooth", 0.08);
        break;
      case "feu":
        playTone(420, 140, 0.16, "sawtooth", 0.07);
        break;
      case "eau":
        playTone(320, 640, 0.14, "sine", 0.07);
        break;
      case "plante":
        playTone(480, 720, 0.12, "triangle", 0.06);
        break;
      case "electro":
        playTone(960, 320, 0.11, "square", 0.06);
        break;
      case "psy":
        playTone(540, 880, 0.18, "sine", 0.07);
        break;
      case "roche":
        playTone(130, 42, 0.22, "sawtooth", 0.1);
        break;
      case "heal":
        playTone(523, 784, 0.22, "sine", 0.07);
        break;
      case "shield":
        playTone(440, 660, 0.16, "triangle", 0.07);
        break;
      case "capsule":
        // Gros faisceau laser de capture
        playTone(980, 260, 0.24, "sawtooth", 0.08);
        playTone(620, 1280, 0.28, "sine", 0.07);
        break;
      case "capture_pulse":
        playTone(440, 880, 0.14, "sawtooth", 0.055);
        playTone(880, 1180, 0.12, "sine", 0.05);
        break;
      case "capture":
        playTone(523, 659, 0.14, "triangle", 0.08);
        setTimeout(() => playTone(659, 1046, 0.22, "triangle", 0.08), 140);
        break;
      case "victory":
        playTone(523, 784, 0.16, "triangle", 0.08);
        setTimeout(() => playTone(784, 1046, 0.24, "triangle", 0.08), 150);
        break;
      case "ko":
        playTone(260, 80, 0.28, "sawtooth", 0.08);
        break;
      case "boss_roar":
        playTone(150, 42, 0.45, "sawtooth", 0.12);
        setTimeout(() => playTone(110, 36, 0.4, "square", 0.09), 110);
        break;
      case "boss_reject":
        playTone(300, 120, 0.18, "sawtooth", 0.08);
        setTimeout(() => playTone(180, 90, 0.2, "square", 0.08), 120);
        break;
      case "boss_defeat":
        // Double explosion grave + fanfare héroïque triomphale
        playTone(140, 28, 0.65, "sawtooth", 0.13);
        playTone(95, 32, 0.75, "triangle", 0.12);
        setTimeout(() => playTone(190, 45, 0.45, "sawtooth", 0.1), 180);
        setTimeout(() => playTone(523, 659, 0.18, "triangle", 0.09), 340);
        setTimeout(() => playTone(659, 784, 0.18, "triangle", 0.09), 500);
        setTimeout(() => playTone(784, 1046, 0.34, "triangle", 0.1), 660);
        setTimeout(() => playTone(1046, 1318, 0.42, "sine", 0.09), 840);
        break;
      case "boss_spawn":
        playTone(85, 220, 0.36, "sawtooth", 0.1);
        setTimeout(() => playTone(165, 55, 0.48, "sawtooth", 0.11), 220);
        break;
    }
  }

  Object.assign(D, {
    mulberry32,
    hash2,
    valueNoise2D,
    fbm,
    lerp,
    clamp,
    smoothstep,
    mixRGB,
    shadeRGB,
    rgbStr,
    playSound,
    getCombatTimeScale,
  });
})();
