// Audio WebAudio synthétisé pour Dino Ways to Die (extensions/minigd/dinodumb/core/audio.js)
(function () {
  let ctx = null;
  let enabled = true;

  function isHostSfxMuted() {
    try {
      const rs = localStorage.getItem("assemblage_sfx_muted");
      if (rs !== null) return rs === "1";
      return localStorage.getItem("assemblage_audio_muted") === "1";
    } catch (_e) {
      return false;
    }
  }

  function getCtx() {
    if (!enabled || isHostSfxMuted()) return null;
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (_e) {
        return null;
      }
    }
    if (ctx && ctx.state === "suspended") {
      try { ctx.resume(); } catch (_e) {}
    }
    return ctx;
  }

  function unlock() {
    const c = getCtx();
    if (c && c.state === "suspended") {
      try { c.resume(); } catch (_e) {}
    }
  }

  function setEnabled(v) {
    enabled = Boolean(v);
  }

  function isEnabled() {
    return enabled;
  }

  function tone(freq, dur, type = "sine", gainVal = 0.14, slideTo = null, delay = 0) {
    const c = getCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_e) {}
  }

  function noise(dur = 0.16, gainVal = 0.12, delay = 0) {
    const c = getCtx();
    if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const gain = c.createGain();
      const now = c.currentTime + delay;
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(gain);
      gain.connect(c.destination);
      src.start(now);
    } catch (_e) {}
  }

  function playStart() {
    tone(440, 0.09, "triangle", 0.13, 520, 0);
    tone(587, 0.11, "triangle", 0.14, 740, 0.07);
  }

  function playWin() {
    tone(523.25, 0.11, "triangle", 0.16, null, 0);
    tone(659.25, 0.11, "triangle", 0.16, null, 0.08);
    tone(783.99, 0.14, "triangle", 0.18, null, 0.16);
    tone(1046.5, 0.24, "sine", 0.18, null, 0.25);
  }

  function playFail() {
    tone(320, 0.16, "sawtooth", 0.13, 210, 0);
    tone(220, 0.20, "sawtooth", 0.13, 130, 0.14);
    tone(150, 0.30, "square", 0.10, 75, 0.30);
  }

  function playTick() {
    tone(880, 0.045, "square", 0.06, 660, 0);
  }

  function playSpeedUp() {
    tone(440, 0.09, "sawtooth", 0.11, 587, 0);
    tone(587, 0.09, "sawtooth", 0.11, 784, 0.09);
    tone(784, 0.18, "sawtooth", 0.14, 1174, 0.18);
  }

  function playBoing() {
    tone(220, 0.22, "sine", 0.16, 620, 0);
  }

  function playChomp() {
    tone(260, 0.08, "sawtooth", 0.15, 95, 0);
    noise(0.08, 0.10, 0.02);
  }

  function playSplash() {
    noise(0.22, 0.14, 0);
    tone(420, 0.14, "sine", 0.10, 180, 0.02);
  }

  function playBoom() {
    noise(0.32, 0.22, 0);
    tone(130, 0.34, "sawtooth", 0.18, 42, 0);
  }

  function playPop() {
    tone(520, 0.07, "sine", 0.14, 920, 0);
  }

  function playZap() {
    tone(760, 0.09, "sawtooth", 0.12, 240, 0);
    tone(620, 0.09, "square", 0.09, 180, 0.05);
  }

  function playButton() {
    tone(660, 0.06, "triangle", 0.13, 880, 0);
  }

  function playSwish() {
    noise(0.09, 0.08, 0);
    tone(360, 0.08, "sine", 0.08, 680, 0);
  }

  function playThunder() {
    noise(0.45, 0.24, 0);
    tone(95, 0.42, "sawtooth", 0.17, 38, 0);
    tone(65, 0.36, "triangle", 0.16, 32, 0.08);
  }

  function playCrack() {
    noise(0.09, 0.20, 0);
    tone(520, 0.06, "square", 0.13, 140, 0);
  }

  window.DinoDumbAudio = {
    unlock,
    setEnabled,
    isEnabled,
    playStart,
    playWin,
    playFail,
    playTick,
    playSpeedUp,
    playBoing,
    playChomp,
    playSplash,
    playBoom,
    playPop,
    playZap,
    playButton,
    playSwish,
    playThunder,
    playCrack,
  };
})();
