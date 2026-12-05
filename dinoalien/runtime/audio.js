// Synthétiseur WebAudio léger 60fps sans fichiers externes (runtime/audio.js)
(function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled || typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      try { ctx.resume(); } catch (_e) {}
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, slideTo) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(gainVal || 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  window.DinoAlienAudio = {
    isEnabled() { return enabled; },
    setEnabled(v) { enabled = Boolean(v); },
    unlock() { ensureCtx(); },
    playTick() { tone(560, 0.06, "sine", 0.06, 720); },
    playCoin() { tone(660, 0.12, "triangle", 0.08, 990); },
    playWin() {
      tone(523, 0.11, "triangle", 0.09, 659);
      setTimeout(() => tone(784, 0.18, "triangle", 0.09, 1046), 90);
    },
    playFail() { tone(240, 0.25, "sawtooth", 0.07, 110); },
    playLoseItem() {
      tone(420, 0.09, "triangle", 0.08, 280);
      setTimeout(() => tone(260, 0.16, "sawtooth", 0.06, 150), 75);
    },
    playBoom() { tone(140, 0.22, "square", 0.08, 48); },
    playNote(freq, dur, type) {
      tone(Math.max(80, Number(freq) || 440), Math.max(0.05, Number(dur) || 0.22), type || "sine", 0.075);
    }
  };
})();
