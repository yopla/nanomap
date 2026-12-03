// Synthétiseur WebAudio procédural pour 3 Choix (extensions/minigd/3choix/core/audio.js)
(function () {
  let ctx = null;
  let enabled = true;
  let lastHoverAt = 0;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          ctx = new AC();
        } catch (_e) {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === "suspended") {
      try { ctx.resume(); } catch (_e) {}
    }
    return ctx;
  }

  function unlock() {
    ensureCtx();
  }

  function setEnabled(v) {
    enabled = Boolean(v);
  }

  function isEnabled() {
    return enabled;
  }

  function tone(freqStart, freqEnd, durationSec, type, gainVal, delaySec) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delaySec || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal || 0.12, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playUiClick() {
    tone(520, 680, 0.06, "triangle", 0.08, 0);
  }

  function playHoverTick() {
    const nowMs = Date.now();
    if (nowMs - lastHoverAt < 55) return;
    lastHoverAt = nowMs;
    tone(420, 520, 0.035, "sine", 0.045, 0);
  }

  function playCardDeal() {
    tone(260, 440, 0.09, "triangle", 0.09, 0);
    tone(520, 660, 0.08, "sine", 0.06, 0.05);
  }

  function playChoice(mood) {
    if (mood === "positive") {
      tone(392, 523, 0.11, "triangle", 0.12, 0);
      tone(523, 659, 0.14, "sine", 0.1, 0.07);
    } else if (mood === "danger") {
      tone(300, 180, 0.14, "sawtooth", 0.09, 0);
      tone(220, 140, 0.16, "triangle", 0.09, 0.08);
    } else if (mood === "mystic") {
      tone(440, 660, 0.14, "sine", 0.09, 0);
      tone(660, 880, 0.16, "triangle", 0.07, 0.08);
    } else {
      tone(340, 420, 0.09, "triangle", 0.09, 0);
      tone(420, 480, 0.09, "sine", 0.06, 0.05);
    }
  }

  function playResourceDelta(delta) {
    if (delta > 0) {
      tone(580, 760, 0.08, "sine", 0.06, 0.06);
    } else if (delta < 0) {
      tone(280, 210, 0.09, "triangle", 0.06, 0.06);
    }
  }

  function playUnlock() {
    tone(523, 659, 0.09, "triangle", 0.1, 0.02);
    tone(659, 784, 0.1, "triangle", 0.1, 0.09);
    tone(784, 1046, 0.18, "sine", 0.1, 0.16);
  }

  function playBlock() {
    tone(220, 150, 0.12, "square", 0.055, 0.02);
    tone(160, 110, 0.15, "triangle", 0.07, 0.1);
  }

  function playCouncilOpen() {
    tone(293, 440, 0.1, "triangle", 0.09, 0);
    tone(440, 587, 0.12, "sine", 0.08, 0.06);
  }

  function playAdvisorVoice(advisorId) {
    const map = {
      chanceliere: [520, 620],
      general: [190, 240],
      archimage: [620, 860],
      tribun: [380, 490],
      bouffon: [680, 960],
    };
    const pair = map[advisorId] || [420, 540];
    tone(pair[0], pair[1], 0.07, "triangle", 0.08, 0);
    tone(pair[1], pair[0] * 1.12, 0.08, "sine", 0.07, 0.06);
  }

  function playDangerBeat() {
    tone(120, 75, 0.11, "sine", 0.12, 0);
    tone(110, 68, 0.13, "sine", 0.09, 0.14);
  }

  function playMilestone() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, n * 1.03, 0.15, "triangle", 0.09, i * 0.07));
  }

  function playGameOver() {
    tone(330, 240, 0.22, "sawtooth", 0.08, 0);
    tone(240, 160, 0.26, "triangle", 0.09, 0.18);
    tone(160, 95, 0.35, "sine", 0.11, 0.36);
  }

  window.TroisChoixAudio = {
    unlock,
    setEnabled,
    isEnabled,
    playUiClick,
    playHoverTick,
    playCardDeal,
    playChoice,
    playResourceDelta,
    playUnlock,
    playBlock,
    playCouncilOpen,
    playAdvisorVoice,
    playDangerBeat,
    playMilestone,
    playGameOver,
  };
})();
