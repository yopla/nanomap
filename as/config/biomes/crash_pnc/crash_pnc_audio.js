// Synthèse sonore procédurale WebAudio pour Épave (config/biomes/crash_pnc/crash_pnc_audio.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  let ctx = null;

  function isSfxMuted() {
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isSfxMuted === "function") return Boolean(ha.isSfxMuted());
      const rs = localStorage.getItem("assemblage_sfx_muted");
      if (rs !== null) return rs === "1";
      return localStorage.getItem("assemblage_audio_muted") === "1";
    } catch (_e) {
      return false;
    }
  }

  function ensureCtx() {
    if (typeof window === "undefined") return null;
    if (isSfxMuted()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (_e) {
        return null;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        ctx.resume();
      } catch (_e) {}
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, duration, type, gainVal, delaySec) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + (delaySec || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal || 0.08, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_e) {}
  }

  function noiseBurst(duration, filterFreq, gainVal, delaySec) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + (delaySec || 0);
      const len = Math.max(256, Math.floor(c.sampleRate * duration));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq || 1200, now);
      filter.Q.setValueAtTime(1.2, now);
      const gain = c.createGain();
      gain.gain.setValueAtTime(gainVal || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(now);
    } catch (_e) {}
  }

  function play(name) {
    switch (name) {
      case "click":
        tone(520, 340, 0.06, "triangle", 0.05);
        break;
      case "step":
        tone(170, 95, 0.045, "sine", 0.025);
        break;
      case "bubblePop":
        tone(380, 740, 0.11, "sine", 0.07);
        tone(560, 920, 0.09, "triangle", 0.04, 0.04);
        break;
      case "bubbleAction":
        tone(480, 860, 0.12, "triangle", 0.07);
        break;
      case "scan":
        tone(280, 980, 0.28, "sine", 0.06);
        tone(560, 1280, 0.24, "sine", 0.04, 0.08);
        break;
      case "glitch":
        tone(190, 85, 0.09, "sawtooth", 0.05);
        noiseBurst(0.11, 1800, 0.06);
        if (window.AssemblageRuntime && typeof window.AssemblageRuntime.triggerVideoGlitch === "function") {
          window.AssemblageRuntime.triggerVideoGlitch({ source: "crash_pnc_glitch", intensity: 0.78, duration: 0.18 });
        }
        break;
      case "steam":
        noiseBurst(0.55, 2200, 0.11);
        tone(280, 110, 0.35, "triangle", 0.04, 0.05);
        break;
      case "wrench":
        tone(310, 440, 0.09, "square", 0.05);
        tone(440, 620, 0.12, "triangle", 0.06, 0.07);
        break;
      case "fuse":
        tone(220, 880, 0.22, "sawtooth", 0.06);
        tone(523.25, 1046.5, 0.24, "sine", 0.07, 0.12);
        break;
      case "dial":
        tone(540, 680, 0.08, "sine", 0.06);
        break;
      case "transition":
        noiseBurst(0.14, 1400, 0.05);
        tone(320, 640, 0.18, "triangle", 0.05);
        break;
      case "pickup":
        tone(523.25, 659.25, 0.1, "triangle", 0.07);
        tone(783.99, 1046.5, 0.16, "sine", 0.08, 0.08);
        break;
      case "victory":
        tone(523.25, 523.25, 0.16, "triangle", 0.08, 0.0);
        tone(659.25, 659.25, 0.16, "triangle", 0.08, 0.11);
        tone(783.99, 783.99, 0.18, "triangle", 0.08, 0.22);
        tone(1046.5, 1046.5, 0.38, "sine", 0.1, 0.34);
        break;
      default:
        break;
    }
  }

  C.audio = { play };
})();
