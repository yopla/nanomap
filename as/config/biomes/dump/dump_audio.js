// Synthétiseur Web Audio procédural léger pour les jouets et décors tactiles du biome Bric-Broc.
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});

  let audioCtx = null;
  let lastPlayMs = 0;

  // Gamme pentatonique japonaise / lumineuse en Hz
  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      try { audioCtx = new Ctor(); } catch (_) { return null; }
    }
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    return audioCtx;
  }

  function canPlay(minGapMs) {
    const now = performance.now();
    if (now - lastPlayMs < (minGapMs || 35)) return false;
    lastPlayMs = now;
    return true;
  }

  function playTone(freq, duration, type, volume, slideTo) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNote(norm01, type, vol) {
    if (!canPlay(45)) return;
    const idx = Math.max(0, Math.min(PENTA.length - 1, Math.floor((1 - Math.max(0, Math.min(1, norm01))) * PENTA.length)));
    playTone(PENTA[idx], 0.24, type || "triangle", vol || 0.08);
  }

  function playZap() {
    if (!canPlay(55)) return;
    playTone(180 + Math.random() * 260, 0.09, "sawtooth", 0.05, 680 + Math.random() * 400);
  }

  function playPop(pitch) {
    if (!canPlay(35)) return;
    const base = pitch || (320 + Math.random() * 260);
    playTone(base, 0.09, "sine", 0.09, base * 1.9);
  }

  function playBoing() {
    if (!canPlay(50)) return;
    playTone(150 + Math.random() * 60, 0.28, "triangle", 0.09, 440 + Math.random() * 120);
  }

  function playClang() {
    if (!canPlay(45)) return;
    const f = 220 + Math.random() * 140;
    playTone(f, 0.18, "square", 0.05, f * 0.72);
  }

  function playBoom() {
    if (!canPlay(40)) return;
    playTone(140 + Math.random() * 50, 0.22, "sawtooth", 0.09, 42);
  }

  function playSpark() {
    if (!canPlay(50)) return;
    playTone(720 + Math.random() * 500, 0.07, "sine", 0.04, 1400);
  }

  D.audio = {
    unlock: ensureCtx,
    playTone,
    playNote,
    playZap,
    playPop,
    playBoing,
    playClang,
    playBoom,
    playSpark,
  };
})();
