/*
 * GALACTIC V1 — Procedural Space-Synth WebAudio Module
 */
(function (global) {
  "use strict";

  const MUTE_KEY = "galactic_v1_muted";
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try { ctx = new AC(); } catch (_) { return null; }
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, slideTo, delay) {
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal || 0.075, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function isMuted() { return muted; }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (_) {}
    if (!muted) tone(587.33, 0.09, "sine", 0.05, 783.99, 0);
    return muted;
  }

  global.GALACTIC_AUDIO = {
    isMuted,
    toggleMute,
    playActivate() {
      tone(220, 0.22, "triangle", 0.085, 523.25, 0);
      tone(440, 0.28, "sine", 0.05, 783.99, 0.06);
    },
    playPulseHop() {
      tone(640, 0.06, "sine", 0.032, 820, 0);
    },
    playGain() {
      tone(587.33, 0.13, "triangle", 0.06, 783.99, 0);
      tone(880, 0.17, "sine", 0.048, 1174.66, 0.05);
    },
    playSpend() {
      tone(340, 0.12, "triangle", 0.058, 180, 0);
    },
    playUnlock() {
      tone(440, 0.16, "triangle", 0.07, 587.33, 0);
      tone(587.33, 0.18, "triangle", 0.065, 783.99, 0.08);
      tone(880, 0.32, "sine", 0.065, 1174.66, 0.16);
    },
    playSonar() {
      tone(987.77, 0.38, "sine", 0.06, 493.88, 0);
      tone(1480, 0.22, "sine", 0.034, 987.77, 0.08);
    },
    playLore() {
      tone(493.88, 0.24, "sine", 0.052, 493.88, 0);
      tone(739.99, 0.28, "sine", 0.048, 739.99, 0.1);
      tone(987.77, 0.4, "triangle", 0.038, 987.77, 0.2);
    },
    playCraft() {
      tone(293.66, 0.2, "triangle", 0.068, 440, 0);
      tone(587.33, 0.24, "sine", 0.06, 880, 0.12);
      tone(1174.66, 0.42, "sine", 0.052, 1174.66, 0.24);
    },
    playVictory() {
      [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => {
        tone(f, 0.46, "triangle", 0.062, f * 1.01, i * 0.085);
      });
    },
    playError() {
      tone(185, 0.15, "sawtooth", 0.042, 120, 0);
      tone(140, 0.17, "sawtooth", 0.038, 92, 0.08);
    }
  };
})(window);
