/*
 * SSSA V7 Demo — Zero-Asset Procedural WebAudio Synthesizer
 */
(function (global) {
  "use strict";

  const MUTE_KEY = "sssa_v7_demo_muted";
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
    g.gain.linearRampToValueAtTime(gainVal || 0.08, t0 + 0.012);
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
    if (!muted) tone(520, 0.08, "sine", 0.05, 660, 0);
    return muted;
  }

  global.SSSA_V7_AUDIO = {
    isMuted,
    toggleMute,
    playActivate() {
      tone(190, 0.22, "triangle", 0.09, 440, 0);
      tone(380, 0.28, "sine", 0.05, 620, 0.06);
    },
    playPulseHop() {
      tone(580, 0.06, "sine", 0.032, 740, 0);
    },
    playGain() {
      tone(523.25, 0.14, "triangle", 0.065, 659.25, 0);
      tone(783.99, 0.18, "sine", 0.05, 1046.5, 0.05);
    },
    playSpend() {
      tone(320, 0.12, "triangle", 0.06, 175, 0);
    },
    playPauseHit() {
      tone(220, 0.16, "sawtooth", 0.038, 120, 0);
      tone(165, 0.22, "triangle", 0.055, 110, 0.05);
    },
    playUnlock() {
      tone(392, 0.18, "triangle", 0.07, 523.25, 0);
      tone(523.25, 0.2, "triangle", 0.065, 659.25, 0.08);
      tone(783.99, 0.34, "sine", 0.07, 1046.5, 0.16);
    },
    playSonar() {
      tone(880, 0.42, "sine", 0.065, 420, 0);
      tone(1320, 0.25, "sine", 0.035, 880, 0.09);
    },
    playLore() {
      tone(440, 0.25, "sine", 0.055, 440, 0);
      tone(659.25, 0.3, "sine", 0.05, 659.25, 0.1);
      tone(880, 0.42, "triangle", 0.04, 880, 0.2);
    },
    playCraft() {
      tone(261.63, 0.22, "triangle", 0.07, 392, 0);
      tone(523.25, 0.26, "sine", 0.065, 783.99, 0.12);
      tone(1046.5, 0.44, "sine", 0.055, 1046.5, 0.24);
    },
    playVictory() {
      [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => {
        tone(f, 0.48, "triangle", 0.065, f * 1.01, i * 0.09);
      });
    },
    playError() {
      tone(180, 0.16, "sawtooth", 0.045, 120, 0);
      tone(140, 0.18, "sawtooth", 0.04, 95, 0.08);
    }
  };
})(window);
