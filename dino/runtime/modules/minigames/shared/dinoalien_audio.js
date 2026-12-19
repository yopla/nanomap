// Synthétiseur WebAudio léger 60fps sans fichiers externes (adapté pour H2 Mini-jeux)
(function () {
  if (window.DinoAlienAudio) return;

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

  function playTick() { tone(560, 0.06, "sine", 0.06, 720); }
  function playCoin() { tone(660, 0.12, "triangle", 0.08, 990); }
  function playWin() {
    tone(523, 0.11, "triangle", 0.09, 659);
    setTimeout(() => tone(784, 0.18, "triangle", 0.09, 1046), 90);
  }
  function playFail() { tone(240, 0.25, "sawtooth", 0.07, 110); }
  function playLoseItem() {
    tone(420, 0.09, "triangle", 0.08, 280);
    setTimeout(() => tone(260, 0.16, "sawtooth", 0.06, 150), 75);
  }
  function playBoom() { tone(140, 0.22, "square", 0.08, 48); }

  window.DinoAlienAudio = {
    isEnabled() { return enabled; },
    setEnabled(v) { enabled = Boolean(v); },
    unlock() { ensureCtx(); },
    playTick,
    playCoin,
    playWin,
    playFail,
    playLoseItem,
    playBoom,
    playNote(freq, dur, type) {
      tone(Math.max(80, Number(freq) || 440), Math.max(0.05, Number(dur) || 0.22), type || "sine", 0.075);
    },
    beep(freq, dur) {
      tone(Math.max(60, Number(freq) || 440), Math.max(0.04, Number(dur) || 0.15), "triangle", 0.075);
    },
    play(kind) {
      const k = String(kind || "").toLowerCase();
      if (k === "coin") playCoin();
      else if (k === "boom") playBoom();
      else if (k === "win") playWin();
      else if (k === "fail") playFail();
      else if (k === "hit") tone(380, 0.07, "triangle", 0.07, 190);
      else playTick();
    }
  };
})();
