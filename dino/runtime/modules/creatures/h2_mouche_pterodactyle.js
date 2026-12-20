// Module H2 Mouche-Ptérodactyle (Drone 3D hybride + Pilotage Mobile 1 doigt + Sprites 3D face-caméra & Raccords caméra)
// - Créature 3D procédurale hybride (crête & ailes membraneuses de ptérodactyle + gros yeux à facettes irisés & ailerons rapides de mouche)
// - 5 modes de déplacement mobile à 1 doigt testables en direct depuis le Menu Alien (+ Cam centrale fixe)
// - Activation par défaut des détails architecturaux H2 sans filaires et harmonisés aux couleurs de l'image du décor
// - Sprites 3D à tendance élastique face caméra (certains décoratifs, certains cliquables -> interaction / mini-jeu avec raccord caméra fluide)
(function () {
  const SLOT_BODY = "h2_mouche_ptero_body";
  const SLOT_FX = "h2_mouche_ptero_fx";
  const SPRITE_SLOT_PREFIX = "h2_mp_sprite_";
  const PREFS_KEY = "h2_mouche_ptero_stick_prefs_v1";

  function detectMobileClient() {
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
    } catch (_) {}
    return false;
  }
  const IS_MOBILE = detectMobileClient();

  const FLIGHT_MODES = ["fps_stick_alt", "glide_steer", "look_tap_fly", "auto_roam", "center"];
  const VIEW_MODES = ["tps", "tps_cine", "fpv"];
  const SPEED_TIERS = { slow: 0.52, normal: 0.92, fast: 1.45 };

  const DEFAULTS = {
    enabled: false,
    flightMode: "fps_stick_alt", // "fps_stick_alt" | "glide_steer" | "look_tap_fly" | "auto_roam" | "center"
    viewMode: "tps",           // "tps" | "tps_cine" | "fpv"
    speedTier: "normal",       // "slow" | "normal" | "fast"
    speed: 0.92,
    stickSensitivity: 1.0,     // multiplicateur de réponse du stick (0.3..3.0)
    stickRadiusPx: 74,         // distance en px au centre pour 100 % de course (36..150)
    stickCurve: 1.65,          // courbe distance au centre : 1.0 linéaire, >1 fin au centre & rapide en bord
    creatureScale: 0.5,
    invertPitch: false,
    wallCushion: true,
    autoArchiDetails: true,
    showSprites: true,
    cameraTendency: 0.76,      // 0 = fixe dans la salle, 1 = 100% billboard face caméra
    transitionDuration: 1.15,  // durée du raccord caméra vers un sprite cliqué (s)
    miniGameId: "accordCarillon",
    bodyColor: "#e8843c",
    wingColor: "#9e3b52",
    eyeColor: "#34f5c5",
    soundEnabled: true,
    renderStyle: "inherit"
  };

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeSmootherStep(t) {
    const x = clamp(t, 0.0, 1.0);
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  }

  function slerpDir(a, b, t) {
    const ax = a[0], ay = a[1], az = a[2];
    const bx = b[0], by = b[1], bz = b[2];
    const dot = clamp(ax * bx + ay * by + az * bz, -1.0, 1.0);
    if (dot > 0.9995) {
      const rx = ax + (bx - ax) * t;
      const ry = ay + (by - ay) * t;
      const rz = az + (bz - az) * t;
      const len = Math.hypot(rx, ry, rz) || 1.0;
      return [rx / len, ry / len, rz / len];
    }
    const theta = Math.acos(dot);
    const sinTheta = Math.sin(theta);
    if (sinTheta < 1e-4) {
      // Presque opposés (180°) : pivoter doucement par l'horizontale
      let px = -az, py = 0.0, pz = ax;
      const plen = Math.hypot(px, py, pz);
      if (plen < 1e-3) { px = 1.0; py = 0.0; pz = 0.0; }
      else { px /= plen; pz /= plen; }
      const ang = Math.PI * t;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      return [ax * ca + px * sa, ay * ca + py * sa, az * ca + pz * sa];
    }
    const w0 = Math.sin((1.0 - t) * theta) / sinTheta;
    const w1 = Math.sin(t * theta) / sinTheta;
    const rx = ax * w0 + bx * w1;
    const ry = ay * w0 + by * w1;
    const rz = az * w0 + bz * w1;
    const len = Math.hypot(rx, ry, rz) || 1.0;
    return [rx / len, ry / len, rz / len];
  }

  function wrapAngleDeg(a) {
    let d = a % 360.0;
    if (d > 180.0) d -= 360.0;
    if (d < -180.0) d += 360.0;
    return d;
  }

  function lerpAngleDeg(a, b, t) {
    return a + wrapAngleDeg(b - a) * t;
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = String(el.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return Boolean(el.isContentEditable);
  }

  function computeRoofY(x, roomCfg) {
    const s = Number(roomCfg && roomCfg.scale) || 0.001;
    const w2 = ((Number(roomCfg && roomCfg.width) || 2400.0) * 0.5) * s;
    const hCour = (Number(roomCfg && roomCfg.heightCour) || 1072.0) * s;
    const hJar = (Number(roomCfg && roomCfg.heightJar) || 784.0) * s;
    const peakX = (Number(roomCfg && roomCfg.peakX) || 252.0) * s;
    const peakY = (Number(roomCfg && roomCfg.peakY) || 1452.0) * s;
    if (x <= peakX) {
      const t = clamp((x + w2) / Math.max(0.05, peakX + w2), 0.0, 1.0);
      return hJar + (peakY - hJar) * t;
    }
    const t = clamp((x - peakX) / Math.max(0.05, w2 - peakX), 0.0, 1.0);
    return peakY + (hCour - peakY) * t;
  }

  function buildDefaultSprites() {
    return [
      {
        id: "totem_echo",
        title: "Écho Harmonique",
        subtitle: "Tap : accord & pirouette",
        icon: "🎵",
        kind: "interaction",
        actionType: "harmonic_spin",
        clickable: true,
        pos: [-0.46, 0.72, -0.82],
        restNormal: [0.28, -0.05, 0.96],
        size: 0.11,
        tendency: 0.78,
        standoff: 0.38,
        palette: ["#38f2c8", "#164e63", "#fef08a"]
      },
      {
        id: "luciole_alcove",
        title: "Luciole d'Alcôve",
        subtitle: "Tap : halo & onde 3D",
        icon: "✨",
        kind: "interaction",
        actionType: "alcove_bloom",
        clickable: true,
        pos: [-0.92, 0.54, 0.06],
        restNormal: [0.98, 0.04, -0.12],
        size: 0.10,
        tendency: 0.74,
        standoff: 0.36,
        palette: ["#f472b6", "#3b0764", "#fbcfe8"]
      },
      {
        id: "portail_minijeu",
        title: "Portail Mini-Jeu",
        subtitle: "Tap : raccord & jouer",
        icon: "🎮",
        kind: "minigame",
        actionType: "minigame",
        clickable: true,
        pos: [0.78, 0.68, -0.22],
        restNormal: [-0.94, -0.04, 0.34],
        size: 0.12,
        tendency: 0.80,
        standoff: 0.38,
        palette: ["#fb923c", "#431407", "#fde68a"]
      },
      {
        id: "spore_charpente",
        title: "Spore de Charpente",
        subtitle: "",
        icon: "🌿",
        kind: "decor",
        actionType: "none",
        clickable: false,
        pos: [0.22, 1.12, 0.20],
        restNormal: [-0.20, -0.45, -0.87],
        size: 0.17,
        tendency: 0.52,
        standoff: 0.50,
        palette: ["#a3e635", "#1a2e05", "#ecfccb"]
      },
      {
        id: "lanterne_gradin",
        title: "Lueur du Banc",
        subtitle: "",
        icon: "🏮",
        kind: "decor",
        actionType: "none",
        clickable: false,
        pos: [-0.28, 0.48, 0.84],
        restNormal: [0.18, 0.12, -0.97],
        size: 0.18,
        tendency: 0.55,
        standoff: 0.50,
        palette: ["#60a5fa", "#172554", "#dbeafe"]
      }
    ];
  }

  function createSpriteCanvas(sp, pulsePhase, isFocused, versionRef) {
    const S = 256;
    const physS = IS_MOBILE ? 160 : 256;
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return { width: physS, height: physS, _h2Version: ++versionRef.v };
    }
    const c = sp._canvas || document.createElement("canvas");
    if (c.width !== physS) c.width = physS;
    if (c.height !== physS) c.height = physS;
    sp._canvas = c;
    const ctx = c && typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!ctx) {
      c._h2Version = ++versionRef.v;
      return c;
    }
    if (typeof ctx.setTransform === "function") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, physS, physS);
      if (physS !== S) {
        const scale = physS / S;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
    } else {
      ctx.clearRect(0, 0, S, S);
    }
    if (typeof sp.customRenderCanvas === "function") {
      sp.customRenderCanvas(ctx, S, S, sp, pulsePhase, isFocused);
      c._h2Version = ++versionRef.v;
      return c;
    }
    const cx = S * 0.5;
    const cy = S * 0.46;
    const colMain = (sp.palette && sp.palette[0]) || "#38f2c8";
    const colBg = (sp.palette && sp.palette[1]) || "#0f172a";
    const colAcc = (sp.palette && sp.palette[2]) || "#fef08a";
    const pulse = 0.5 + 0.5 * Math.sin(pulsePhase);

    // Halo externe doux
    const outerR = sp.clickable ? (104 + pulse * 10) : (82 + pulse * 6);
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, outerR);
    grad.addColorStop(0.0, colMain + (sp.clickable ? "cc" : "88"));
    grad.addColorStop(0.52, colMain + (sp.clickable ? "44" : "22"));
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    if (sp.clickable) {
      // Médaillon organique cliquable
      const bodyR = isFocused ? 64 : 58;
      ctx.save();
      ctx.fillStyle = colBg;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1.0;
      ctx.lineWidth = isFocused ? 5.5 : 3.8;
      ctx.strokeStyle = isFocused ? "#ffffff" : colMain;
      ctx.beginPath();
      ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
      ctx.stroke();

      // Anneau tournant pointillé indiquant l'interactivité 3D
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(pulsePhase * 0.35);
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = colAcc;
      ctx.beginPath();
      ctx.arc(0, 0, bodyR + 10 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Symbole vectoriel / icône centrale
      if (typeof sp.customDrawIcon === "function") {
        sp.customDrawIcon(ctx, cx, cy, 44);
      } else {
        ctx.font = "44px system-ui, -apple-system, 'Apple Color Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(sp.icon || "✨", cx, cy + 2);
      }
      ctx.restore();

      // Cartouche vectoriel 4 angles sans angle droit en bas du sprite
      if (sp.title) {
        const pillW = 224;
        const pillH = sp.subtitle ? 48 : 32;
        const py = S - pillH - 10;
        if (typeof window !== "undefined" && window.H2VectorTag && typeof window.H2VectorTag.draw === "function") {
          window.H2VectorTag.draw(ctx, cx, py + pillH * 0.5, pillW, pillH, sp.title, {
            isFocused,
            subtitle: sp.subtitle || "",
            subtitleColor: colAcc,
            bgColor: "rgba(9, 14, 26, 0.88)",
            borderColor: isFocused ? "#ffffff" : colMain,
            textColor: "#f8fafc",
            fontSize: sp.subtitle ? 12.5 : 13.0,
            lineWidth: isFocused ? 2.4 : 2.0,
            tilt: -0.015
          });
        } else {
          const px = cx - pillW * 0.5;
          ctx.fillStyle = "rgba(9, 14, 26, 0.84)";
          ctx.strokeStyle = colMain;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.rect(px, py, pillW, pillH);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      // Sprite décoratif d'ambiance (parallaxe douce, sans cadre cliquable)
      ctx.save();
      ctx.translate(cx, cy);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + pulsePhase * 0.4;
        const rr = 18 + (k % 2) * 10;
        ctx.fillStyle = k % 2 === 0 ? colMain : colAcc;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 16, Math.sin(a) * 16, rr, rr * 0.52, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    c._h2Version = ++versionRef.v;
    return c;
  }

  function playSynthChord(kind, enabled) {
    if (!enabled || typeof window === "undefined") return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!playSynthChord._ctx) {
        playSynthChord._ctx = new AC();
      }
      const ctx = playSynthChord._ctx;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const notes = kind === "minigame"
        ? [392.0, 493.88, 587.33, 783.99]
        : (kind === "alcove_bloom" ? [329.63, 440.0, 554.37, 659.25] : [293.66, 369.99, 440.0, 587.33]);
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(notes[i], now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.055 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.58);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.62);
      }
    } catch (_) {}
  }

  function injectStyles() {
    if (typeof document === "undefined" || !document.head || document.getElementById("h2-mp-styles")) return;
    const st = document.createElement("style");
    st.id = "h2-mp-styles";
    st.textContent = [
      "#h2-mp-alien-menu{display:flex;flex-direction:column;gap:6px;min-width:176px;max-width:278px;max-height:74vh;overflow-y:auto;padding:2px 0;font:12px/1.3 system-ui,-apple-system,sans-serif;color:var(--h2p-ink,#f6eed9);}",
      "#h2-mp-alien-menu[hidden]{display:none !important;}",
      ".h2-mp-advanced-opts{display:flex;flex-direction:column;gap:6px;}",
      "body.h2-user-mode.h2-mp-user-minimal:not(.h2-user-secret-unlocked) .h2-mp-user-hide{display:none !important;}",
      "body.h2-user-mode.h2-mp-user-minimal:not(.h2-user-secret-unlocked) #h2-mp-alien-menu{min-width:168px;}",
      ".h2-mp-sec-lbl{font:800 10px system-ui,sans-serif;letter-spacing:0.06em;text-transform:uppercase;color:var(--h2p-muted,#c9bfdf);padding:0 4px 2px;}",
      ".h2-mp-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;}",
      ".h2-mp-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;}",
      ".h2-mp-btn{position:relative;appearance:none;border:none;background:transparent;isolation:isolate;color:var(--h2p-ink,#f6eed9);border-radius:0;padding:7px 11px;font:700 12px system-ui,sans-serif;text-align:left;cursor:pointer;display:flex;align-items:center;gap:6px;filter:var(--h2p-shadow-sm,drop-shadow(0 2px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),color 0.14s ease;}",
      ".h2-mp-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));transition:background-color 0.14s ease;}",
      ".h2-mp-btn.center{justify-content:center;text-align:center;}",
      ".h2-mp-btn:hover{color:var(--h2p-accent,#f6de78);transform:translateY(-1px) rotate(-0.8deg);}",
      ".h2-mp-btn:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
      ".h2-mp-btn.is-active{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-mp-btn.is-active::before{background-color:var(--h2p-accent,#f6de78);}",
      ".h2-mp-btn.is-active:hover{color:var(--h2p-accent-ink,#1e1938);}",
      ".h2-mp-btn.is-active:hover::before{background-color:#fae68e;}",
      ".h2-mp-btn .h2-doodle-ico{width:17px;height:17px;display:inline-block;vertical-align:middle;overflow:visible;flex-shrink:0;transition:transform 0.16s cubic-bezier(0.22,1.32,0.36,1);}",
      ".h2-mp-btn:hover .h2-doodle-ico{transform:rotate(-5deg) scale(1.08);}",
      ".h2-mp-hint{font-size:10.5px;color:var(--h2p-muted,#c9bfdf);background:rgba(29,24,57,0.55);border-radius:0;padding:5px 7px;border:1.5px dashed rgba(240,223,170,0.28);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));line-height:1.28;}",
      ".h2-mp-toggles{display:grid;grid-template-columns:1fr 1fr;gap:5px;}",
      ".h2-mp-slider-row{display:flex;flex-direction:column;gap:4px;background:transparent;border:none;padding:3px 2px;}",
      ".h2-mp-slider-head{display:flex;align-items:center;justify-content:space-between;font:700 11px system-ui,sans-serif;color:var(--h2p-muted,#c9bfdf);}",
      ".h2-mp-slider-val{font-variant-numeric:tabular-nums;color:var(--h2p-accent,#f6de78);font-weight:800;}",
      ".h2-mp-slider-row input[type=range]{width:100%;margin:0;accent-color:var(--h2p-accent,#f6de78);cursor:pointer;}",
      "#h2-mp-stick-hud{position:fixed;left:0;top:0;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;border:1.5px solid rgba(56,242,200,0.48);background:radial-gradient(circle,rgba(56,242,200,0.12),rgba(15,23,42,0.18));pointer-events:none;z-index:38;display:none;}",
      "#h2-mp-stick-hud.is-reverse{border-color:rgba(251,146,60,0.85);background:radial-gradient(circle,rgba(251,146,60,0.20),rgba(67,20,7,0.22));}",
      "#h2-mp-stick-hud.is-boost{border-color:rgba(56,242,200,0.95);background:radial-gradient(circle,rgba(56,242,200,0.26),rgba(14,116,144,0.24));box-shadow:0 0 18px rgba(56,242,200,0.35);}",
      "#h2-mp-stick-knob{position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:rgba(56,242,200,0.78);box-shadow:0 0 12px rgba(56,242,200,0.75);}",
      "#h2-mp-stick-hud.is-reverse #h2-mp-stick-knob{background:rgba(251,146,60,0.88);box-shadow:0 0 12px rgba(251,146,60,0.85);}",
      "#h2-mp-stick-hud.is-boost #h2-mp-stick-knob{background:#7ef2d4;box-shadow:0 0 16px rgba(56,242,200,0.95);}",
      "#h2-mp-reverse-badge{position:fixed;left:calc(14px + env(safe-area-inset-left, 0px));bottom:calc(16px + env(safe-area-inset-bottom, 0px));width:140px;height:46px;padding:0 12px;box-sizing:border-box;z-index:36;display:none;align-items:center;justify-content:center;gap:8px;pointer-events:none;user-select:none;isolation:isolate;background:transparent;opacity:0.42;transform:rotate(-0.4deg);filter:drop-shadow(0 2px 0 rgba(7,9,22,0.52));transition:opacity 0.16s ease,transform 0.16s cubic-bezier(0.22,1.32,0.36,1),filter 0.16s ease;}",
      "#h2-mp-reverse-badge::before{content:'';position:absolute;inset:0;z-index:-1;background-color:rgba(42,36,79,0.58);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-toast,polygon(3.5% 9%,34% 1.5%,71% 5%,97% 2.5%,99.2% 52%,95.5% 94%,64% 98%,28% 93%,2.2% 97%,0.4% 48%));}",
      "#h2-mp-reverse-badge::after{content:'';position:absolute;inset:0;z-index:-2;background:var(--h2p-rim,rgba(240,223,170,0.42));clip-path:var(--h2p-cut-toast,polygon(3.5% 9%,34% 1.5%,71% 5%,97% 2.5%,99.2% 52%,95.5% 94%,64% 98%,28% 93%,2.2% 97%,0.4% 48%));transform:scale(1.012,1.05) rotate(0.3deg);}",
      "#h2-mp-reverse-badge svg{width:29px;height:29px;display:block;overflow:visible;flex-shrink:0;}",
      "#h2-mp-reverse-badge .h2-mp-rev-lbl{font:800 13px/1 system-ui,-apple-system,sans-serif;letter-spacing:0.04em;text-transform:uppercase;color:var(--h2p-accent,#f6de78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      "#h2-mp-reverse-badge.is-compact .h2-mp-rev-lbl{display:none;}",
      "#h2-mp-reverse-badge.is-reverse{opacity:0.88;transform:rotate(-0.4deg) scale(1.02);filter:drop-shadow(0 0 12px rgba(251,146,60,0.55)) drop-shadow(0 2px 0 rgba(7,9,22,0.68));}",
      "#h2-mp-reverse-badge.is-reverse::before{background-color:rgba(154,52,18,0.72);}",
      "#h2-mp-reverse-badge.is-reverse::after{background:rgba(251,146,60,0.86);}",
      "#h2-mp-reverse-badge.is-reverse .h2-mp-rev-lbl{color:#fff3d6;}",
      "body.h2-mp-return-pill-open #h2-mp-reverse-badge{display:none !important;}",
      "#h2-mp-return-pill{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%) rotate(-0.8deg);z-index:48;display:none;align-items:center;gap:8px;background:transparent;border:none;isolation:isolate;color:var(--h2p-accent-ink,#1e1938);border-radius:0;padding:9px 18px;font:800 13px/1.2 system-ui,-apple-system,sans-serif;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.76)));cursor:pointer;}",
      "#h2-mp-return-pill::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-accent,#f6de78);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
      "body.h2-mp-return-pill-open #h2-toast{bottom:calc(74px + env(safe-area-inset-bottom, 0px));}",
      "body.h2-big-ui #h2-mp-reverse-badge{height:64px;left:calc(16px + env(safe-area-inset-left, 0px));bottom:calc(18px + env(safe-area-inset-bottom, 0px));}",
      "body.h2-big-ui #h2-mp-reverse-badge svg{width:34px;height:34px;}",
      "body.h2-big-ui #h2-mp-reverse-badge .h2-mp-rev-lbl{font-size:16px;}",
      "body.h2-big-ui #h2-mp-alien-menu{min-width:220px;gap:9px;}",
      "body.h2-big-ui .h2-mp-sec-lbl{font-size:13.5px;}",
      "body.h2-big-ui .h2-mp-btn{padding:12px 16px;font-size:16.5px;gap:9px;}",
      "body.h2-big-ui .h2-mp-btn .h2-doodle-ico{width:22px;height:22px;}",
      "body.h2-big-ui .h2-mp-slider-head,body.h2-big-ui .h2-mp-slider-val{font-size:15px;}",
      "body.h2-big-ui #h2-mp-return-pill{padding:12px 20px;font-size:16px;}"
    ].join("");
    document.head.appendChild(st);
  }

  window.createH2MouchePterodactyle = function createH2MouchePterodactyle(renderer, walls, opts) {
    const o = opts || {};
    const config = o.config || {};
    const camera = o.camera || null;
    const canvas = o.canvas || null;
    const userMode = Boolean(o.userMode);
    const getArchiApi = () => o.archiComplement || (typeof window !== "undefined" && window.H2Studio && window.H2Studio.archiComplement) || null;
    const showToast = typeof o.showToast === "function" ? o.showToast : function () {};

    const G = typeof window !== "undefined" ? window.H2CreatureGeom : null;
    const params = Object.assign({}, DEFAULTS, o.initialCfg || config.mouchePterodactyle || {});
    try {
      if (typeof localStorage !== "undefined") {
        const rawPrefs = localStorage.getItem(PREFS_KEY);
        if (rawPrefs) {
          const saved = JSON.parse(rawPrefs);
          if (saved && typeof saved === "object") {
            if (Number.isFinite(Number(saved.stickSensitivity))) params.stickSensitivity = clamp(Number(saved.stickSensitivity), 0.3, 3.0);
            if (Number.isFinite(Number(saved.stickRadiusPx))) params.stickRadiusPx = clamp(Number(saved.stickRadiusPx), 36, 150);
            if (Number.isFinite(Number(saved.stickCurve))) params.stickCurve = clamp(Number(saved.stickCurve), 1.0, 3.0);
          }
        }
      }
    } catch (_) {}
    if (FLIGHT_MODES.indexOf(params.flightMode) < 0) params.flightMode = "fps_stick_alt";
    if (VIEW_MODES.indexOf(params.viewMode) < 0) params.viewMode = "tps";
    if (!SPEED_TIERS[params.speedTier]) params.speedTier = "normal";

    function saveStickPrefs() {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(PREFS_KEY, JSON.stringify({
            stickSensitivity: params.stickSensitivity,
            stickRadiusPx: params.stickRadiusPx,
            stickCurve: params.stickCurve
          }));
        }
      } catch (_) {}
    }

    function computeStickVector(dx, dy) {
      const radius = clamp(Number(params.stickRadiusPx) || 74, 36, 150);
      const curve = clamp(Number(params.stickCurve) || 1.65, 1.0, 3.0);
      const sens = clamp(Number(params.stickSensitivity) || 1.0, 0.3, 3.0);
      const rawR = Math.hypot(dx, dy) / radius;
      if (rawR <= 1e-4) return { x: 0.0, y: 0.0, mag: 0.0 };
      const clampedR = clamp(rawR, 0.0, 1.0);
      const curvedR = Math.pow(clampedR, curve);
      const scale = (curvedR / rawR) * sens;
      return {
        x: clamp((dx / radius) * scale, -3.0, 3.0),
        y: clamp((-dy / radius) * scale, -3.0, 3.0),
        mag: curvedR * sens
      };
    }

    const roomPlanes = G && typeof G.buildRoomPlanes === "function" ? G.buildRoomPlanes(walls) : [];
    const bodyEm = G && typeof G.MeshEmitter === "function" ? G.MeshEmitter(2400) : null;
    const fxEm = G && typeof G.MeshEmitter === "function" ? G.MeshEmitter(1200) : null;
    const versionRef = { v: 1 };

    const drone = {
      pos: [0.0, 0.66, 0.34],
      vel: [0.0, 0.0, 0.0],
      yawDeg: 0.0,
      pitchDeg: -4.0,
      rollDeg: 0.0,
      targetYawDeg: 0.0,
      targetPitchDeg: -4.0,
      targetRollDeg: 0.0,
      camEye: [0.0, 0.74, 0.76],
      camDir: [0.0, -0.08, -0.996],
      camUp: [0.0, 1.0, 0.0],
      wingPhase: 0.0,
      buzzPhase: 0.0,
      barrelRollTimer: 0.0,
      roamTimer: 0.0,
      roamWaypoint: [-0.45, 0.78, -0.55],
      manualLookHold: 0.0,
      tapFlyTarget: null // { eye, yawDeg, pitchDeg }
    };

    // État de transition / raccord caméra vers un Sprite 3D cliqué (ou retour au vol)
    const transition = {
      active: false,
      mode: "none", // "to_sprite" | "hold_sprite" | "return_flight"
      elapsed: 0.0,
      holdElapsed: 0.0,
      duration: 1.15,
      fromEye: [0.0, 0.66, 0.34],
      ctrlEye: [0.0, 0.72, 0.17],
      fromDir: [0.0, 0.0, -1.0],
      fromUp: [0.0, 1.0, 0.0],
      fromFov: 75.0,
      toEye: [0.0, 0.66, 0.0],
      toDir: [0.0, 0.0, -1.0],
      toUp: [0.0, 1.0, 0.0],
      toFov: 66.0,
      fromDronePos: [0.0, 0.66, 0.34],
      ctrlDronePos: [0.0, 0.76, 0.17],
      toDronePos: [0.0, 0.66, 0.0],
      fromDroneYaw: 0.0,
      toDroneYaw: 0.0,
      fromDronePitch: -4.0,
      toDronePitch: 0.0,
      fromDroneRoll: 0.0,
      savedDronePos: [0.0, 0.66, 0.34],
      savedYawDeg: 0.0,
      savedPitchDeg: -4.0,
      savedFov: 75.0,
      spriteId: "",
      pendingMiniGame: false,
      waitingMiniGameClose: false,
      waitingCustomModalClose: false
    };

    const camModeTransition = {
      active: false,
      elapsed: 0.0,
      duration: 0.75,
      fromEye: [0.0, 0.6, 0.0],
      fromDir: [0.0, 0.0, -1.0],
      fromUp: [0.0, 1.0, 0.0],
      fromFov: 75.0
    };

    function getSceneCenterPos() {
      const sc = renderer && renderer.state && Array.isArray(renderer.state.skyCenter)
        ? renderer.state.skyCenter
        : null;
      return sc && sc.length >= 3 ? [sc[0], sc[1], sc[2]] : [0.0, 0.6, 0.0];
    }

    function captureCurrentCamPose() {
      if (!camera) {
        return {
          eye: drone.camEye.slice(0, 3),
          dir: G ? G.vNorm(drone.camDir) : drone.camDir.slice(0, 3),
          up: [0.0, 1.0, 0.0],
          fov: 75.0
        };
      }
      const ep = typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : { position: drone.camEye.slice(0, 3), direction: drone.camDir.slice(0, 3), up: [0.0, 1.0, 0.0] };
      const eye = ep && Array.isArray(ep.position) ? ep.position.slice(0, 3) : drone.camEye.slice(0, 3);
      const dir = ep && Array.isArray(ep.direction) ? (G ? G.vNorm(ep.direction) : ep.direction.slice(0, 3)) : drone.camDir.slice(0, 3);
      const up = ep && Array.isArray(ep.up) ? (G ? G.vNorm(ep.up) : ep.up.slice(0, 3)) : [0.0, 1.0, 0.0];
      return {
        eye,
        dir,
        up,
        fov: Number(camera.fov) || 75.0
      };
    }

    function startCamModeTransition(prePose, durationOpt) {
      if (!camera || !prePose) return;
      camModeTransition.active = true;
      camModeTransition.elapsed = 0.0;
      camModeTransition.duration = clamp(Number(durationOpt) || 0.75, 0.25, 1.8);
      camModeTransition.fromEye = prePose.eye.slice(0, 3);
      camModeTransition.fromDir = prePose.dir.slice(0, 3);
      camModeTransition.fromUp = prePose.up.slice(0, 3);
      camModeTransition.fromFov = Number(prePose.fov) || 75.0;
      camera._poseOverride = {
        _owner: "mouchePterodactyle",
        position: camModeTransition.fromEye.slice(0, 3),
        direction: camModeTransition.fromDir.slice(0, 3),
        up: camModeTransition.fromUp.slice(0, 3)
      };
      camera.fov = camModeTransition.fromFov;
      camera.targetFov = camModeTransition.fromFov;
    }

    function evalQuadBezier(p0, p1, p2, t) {
      const u = 1.0 - t;
      return [
        u * u * p0[0] + 2.0 * u * t * p1[0] + t * t * p2[0],
        u * u * p0[1] + 2.0 * u * t * p1[1] + t * t * p2[1],
        u * u * p0[2] + 2.0 * u * t * p1[2] + t * t * p2[2]
      ];
    }

    const sprites = buildDefaultSprites().map((sp, idx) => Object.assign({}, sp, {
      slotId: SPRITE_SLOT_PREFIX + idx,
      curNormal: sp.restNormal.slice(0, 3),
      pulseOffset: idx * 1.37,
      lastCanvasAt: -10,
      quadCorners: null,
      excitedTimer: 0.0
    }));

    const bursts = []; // particules d'anneaux 3D lors des clics sur sprites / tap-vol
    const pointerState = {
      active: false,
      pointerId: -1,
      isTouch: false,
      startX: 0,
      startY: 0,
      currX: 0,
      currY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      moved: false,
      bottomReverse: false
    };
    const activeTouchPoints = new Map(); // pointerId -> { x, y }
    let pinchBaseDist = 0.0;
    let pinchDeltaNorm = 0.0; // >0 = écartement (accél avant), <0 = resserrement (plus en arrière)
    let reverseMouseHeld = false;
    const pressedKeys = new Set();

    function getTouchPinchDist() {
      if (activeTouchPoints.size < 2) return 0.0;
      const pts = [];
      activeTouchPoints.forEach((pt) => {
        if (pts.length < 2) pts.push(pt);
      });
      return pts.length >= 2 ? Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) : 0.0;
    }

    function isInBottomReverseZone(clientY) {
      if (params.flightMode !== "fps_stick_alt") return false;
      const rect = canvas && typeof canvas.getBoundingClientRect === "function"
        ? canvas.getBoundingClientRect()
        : null;
      const bottom = rect && rect.height > 0 ? rect.bottom : (typeof window !== "undefined" ? window.innerHeight : 800);
      const height = rect && rect.height > 0 ? rect.height : bottom;
      let zoneH = Math.max(46, height * 0.10);
      if (reverseBadgeEl && reverseBadgeLastVis && typeof reverseBadgeEl.getBoundingClientRect === "function") {
        const br = reverseBadgeEl.getBoundingClientRect();
        if (br && br.height > 0) {
          zoneH = Math.max(zoneH, (bottom - br.top) + 6);
        }
      }
      return clientY >= (bottom - zoneH);
    }

    function getTwoFingerThrottleFactor() {
      if (activeTouchPoints.size >= 2) {
        // Écarter les 2 doigts => accélération avant progressive ; neutre ou resserrer => marche arrière (plus forte si on resserre)
        if (pinchDeltaNorm > 0.14) {
          return clamp(0.76 + (pinchDeltaNorm - 0.14) * 1.15, 0.76, 1.90);
        }
        return clamp(-0.62 + Math.min(0.0, pinchDeltaNorm) * 0.85, -1.45, -0.35);
      }
      if (reverseMouseHeld || pointerState.bottomReverse || pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight")) {
        return -0.62;
      }
      return 0.72;
    }

    function isReverseActive() {
      return getTwoFingerThrottleFactor() < 0.0;
    }

    function isBoostActive() {
      return activeTouchPoints.size >= 2 && getTwoFingerThrottleFactor() > 0.75;
    }

    function getTouchMidpoint() {
      if (activeTouchPoints.size < 2) return null;
      let sx = 0, sy = 0, cnt = 0;
      activeTouchPoints.forEach((pt) => {
        if (cnt < 2) {
          sx += pt.x;
          sy += pt.y;
          cnt++;
        }
      });
      return cnt >= 2 ? { x: sx / cnt, y: sy / cnt } : null;
    }

    let alienMenuEl = null;
    let settingsSlotEl = null;
    let stickHudEl = null;
    let stickKnobEl = null;
    let reverseBadgeEl = null;
    const stickHudState = { visible: false, ringSize: 0, x: -9999, y: -9999, kx: -9999, ky: -9999, rev: false, boost: false };
    let returnPillEl = null;
    let archiAutoApplied = false;
    let wasEnabled = false;

    const MODE_HINTS = {
      fps_stick_alt: "🎮 Stick FPS : 1 doigt = avancer + G/D tourner + H/B monter/pitch · Zone basse ou 2 doigts = reculer (écarter = accél avant) · Tap = Sprite 3D.",
      glide_steer: "🪁 Vol plané continu automatique : 1 doigt oriente le cap & l'altitude · Tap = clic Sprite 3D.",
      look_tap_fly: "👆 1 doigt glissé = regarder 360° · Tap décor = voler vers ce point · Tap Sprite 3D = action.",
      auto_roam: "🌀 Balade autonome curieuse dans la salle : 1 doigt regarde librement autour · Tap = Sprite 3D.",
      center: "🎯 Caméra fixe au point central [0, 0.6, 0] pendant que la mouche-ptérodactyle vole en 3D."
    };

    function getRoomBounds() {
      const r = (config && config.room) || {};
      const s = Number(r.scale) || 0.001;
      const w2 = ((Number(r.width) || 2400.0) * 0.5) * s;
      const d2 = ((Number(r.depth) || 2624.0) * 0.5) * s;
      return {
        w2,
        d2,
        minX: -w2 + 0.16,
        maxX: w2 - 0.16,
        minZ: -d2 + 0.16,
        maxZ: d2 - 0.16,
        minY: 0.16,
        ceilMargin: 0.16
      };
    }

    function clampDronePos(p) {
      const b = getRoomBounds();
      const cx = clamp(p[0], b.minX, b.maxX);
      const cz = clamp(p[2], b.minZ, b.maxZ);
      const roofY = computeRoofY(cx, config && config.room);
      // Éviter de rentrer dans le gradin BACK en bas (Z > 0.92, Y < 0.34)
      let floorY = b.minY;
      if (cz > 0.88) floorY = Math.max(floorY, 0.36);
      const maxY = Math.max(floorY + 0.12, roofY - b.ceilMargin);
      const cy = clamp(p[1], floorY, maxY);
      return [cx, cy, cz];
    }

    function applyWallCushionForce(pos, vel, dt) {
      if (!params.wallCushion) return;
      const b = getRoomBounds();
      const margin = 0.34;
      const push = 2.4 * dt;
      if (pos[0] < b.minX + margin) vel[0] += (b.minX + margin - pos[0]) * push;
      if (pos[0] > b.maxX - margin) vel[0] -= (pos[0] - (b.maxX - margin)) * push;
      if (pos[2] < b.minZ + margin) vel[2] += (b.minZ + margin - pos[2]) * push;
      if (pos[2] > b.maxZ - margin) vel[2] -= (pos[2] - (b.maxZ - margin)) * push;
      const roofY = computeRoofY(pos[0], config && config.room) - b.ceilMargin;
      const floorY = pos[2] > 0.88 ? 0.38 : b.minY;
      if (pos[1] < floorY + 0.22) vel[1] += (floorY + 0.22 - pos[1]) * push;
      if (pos[1] > roofY - 0.24) vel[1] -= (pos[1] - (roofY - 0.24)) * push;
    }

    function forwardFromAngles(yawDeg, pitchDeg) {
      const y = (yawDeg * Math.PI) / 180.0;
      const p = (pitchDeg * Math.PI) / 180.0;
      const cp = Math.cos(p);
      return [-Math.sin(y) * cp, Math.sin(p), -Math.cos(y) * cp];
    }

    function anglesFromDir(dir) {
      const horiz = Math.hypot(dir[0], dir[2]);
      const yawDeg = Math.atan2(-dir[0], -dir[2]) * (180.0 / Math.PI);
      const pitchDeg = Math.atan2(dir[1], Math.max(1e-5, horiz)) * (180.0 / Math.PI);
      return { yawDeg, pitchDeg: clamp(pitchDeg, -82.0, 82.0) };
    }

    function persistConfig() {
      if (!config.mouchePterodactyle || typeof config.mouchePterodactyle !== "object") {
        config.mouchePterodactyle = {};
      }
      Object.assign(config.mouchePterodactyle, params);
    }

    function ensureHarmonizedArchiDefault() {
      if (!params.enabled || !params.autoArchiDetails) return;
      const archi = getArchiApi();
      if (!archi || typeof archi.setState !== "function") return;
      if (!archi.isActive()) {
        archi.setState({
          reliefWalls: true,
          trusses: true,
          bench: true,
          benchMask: true,
          audio: true,
          baes: false,
          style: "decor",
          showEdges: false,
          opacity: 1.0,
          reliefAccent: 0.48
        }, { silent: true });
        archiAutoApplied = true;
      } else {
        // S'assurer qu'aucun filaire parasite n'entoure les détails et que les couleurs s'harmonisent au décor
        const st = typeof archi.getState === "function" ? archi.getState() : null;
        if (st && st.style !== "decor" && !archiAutoApplied) {
          archi.setState({ style: "decor", showEdges: false }, { silent: true });
          archiAutoApplied = true;
        }
      }
    }

    let persistentSprites = false;
    function setPersistentSprites(flag) {
      persistentSprites = Boolean(flag);
      if (persistentSprites) {
        params.showSprites = true;
      } else if (!params.enabled) {
        clearGpuSlots(false);
      } else if (renderer) {
        for (let i = 0; i < sprites.length; i++) {
          if (typeof renderer.setDynamicTexturedQuad === "function") {
            renderer.setDynamicTexturedQuad(sprites[i].slotId, null, null, 0, null, 0, "scene");
          }
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(sprites[i].slotId);
          }
        }
      }
    }

    function clearGpuSlots(keepSprites) {
      if (!renderer) return;
      if (typeof renderer.setSolidMesh === "function") {
        renderer.setSolidMesh(SLOT_BODY, null, null, 0, null, 0);
      }
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(SLOT_BODY);
        renderer.removeSlot(SLOT_FX);
      } else if (typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(SLOT_BODY, null, null, 0, "scene");
        renderer.setDynamicMesh(SLOT_FX, null, null, 0, "scene");
      }
      if (!keepSprites) {
        for (let i = 0; i < sprites.length; i++) {
          if (typeof renderer.setDynamicTexturedQuad === "function") {
            renderer.setDynamicTexturedQuad(sprites[i].slotId, null, null, 0, null, 0, "scene");
          }
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(sprites[i].slotId);
          }
        }
      }
    }

    function releaseCameraOverride() {
      if (camera && camera._poseOverride && camera._poseOverride._owner === "mouchePterodactyle") {
        camera._poseOverride = null;
      }
    }

    function ensureDomUi() {
      if (typeof document === "undefined" || !document.body) return;
      injectStyles();

      if (!stickHudEl) {
        stickHudEl = document.createElement("div");
        stickHudEl.id = "h2-mp-stick-hud";
        stickKnobEl = document.createElement("div");
        stickKnobEl.id = "h2-mp-stick-knob";
        stickHudEl.appendChild(stickKnobEl);
        document.body.appendChild(stickHudEl);
      }
      if (!reverseBadgeEl) {
        reverseBadgeEl = document.createElement("div");
        reverseBadgeEl.id = "h2-mp-reverse-badge";
        reverseBadgeEl.setAttribute("aria-hidden", "true");
        reverseBadgeEl.innerHTML = [
          '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">',
          '  <!-- Face extrudée 3D (ombre arrière) -->',
          '  <path d="M14.8 6.5 L21.2 6.5 L21.2 18.5 L27.6 18.5 L18 29.8 L8.4 18.5 L14.8 18.5 Z" fill="#1e1938" opacity="0.88" transform="translate(2.0,2.4)"/>',
          '  <!-- Tranche droite de profondeur 3D -->',
          '  <path d="M21.2 6.5 L22.2 7.6 L22.2 19.3 L21.2 18.5 Z" fill="rgba(180,120,40,0.62)"/>',
          '  <!-- Face principale biseautée (flèche arrière vers le bas en 2D) -->',
          '  <path d="M14.8 6.5 L21.2 6.5 L21.2 18.5 L27.6 18.5 L18 29.8 L8.4 18.5 L14.8 18.5 Z" fill="var(--h2p-accent,#f6de78)" stroke="var(--h2p-ink,#f6eed9)" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round"/>',
          '  <!-- Reflet arête supérieure / gauche 3D -->',
          '  <path d="M16.2 8.2 L19.8 8.2 M16.2 8.2 L16.2 19.4 M10.9 19.8 L17.3 27.3" stroke="#fff8d6" stroke-width="1.15" stroke-linecap="round" opacity="0.82"/>',
          '</svg>',
          '<span class="h2-mp-rev-lbl">Arrière</span>'
        ].join("");
        document.body.appendChild(reverseBadgeEl);
      }
      updateReverseBadgeUi();

      if (!returnPillEl) {
        returnPillEl = document.createElement("button");
        returnPillEl.id = "h2-mp-return-pill";
        returnPillEl.type = "button";
        returnPillEl.innerHTML = "<span>↩ Reprendre le vol</span>";
        returnPillEl.addEventListener("click", (ev) => {
          ev.stopPropagation();
          beginReturnToFlight();
        });
        document.body.appendChild(returnPillEl);
      }

      const bubbleEl = document.getElementById("alien-action-bubble");
      if (bubbleEl && !alienMenuEl) {
        alienMenuEl = document.createElement("div");
        alienMenuEl.id = "h2-mp-alien-menu";
        alienMenuEl.innerHTML = [
          '<div class="h2-mp-advanced-opts user-secret-setting">',
          '  <div class="h2-mp-sec-lbl">🛸 Vol Mobile 1 Doigt</div>',
          '  <div class="h2-mp-grid">',
          '    <button type="button" class="h2-mp-btn" data-mp-mode="fps_stick_alt">🎮 Stick FPS Alt</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-mode="glide_steer">🪁 Vol plané</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-mode="look_tap_fly">👆 Regard + Tap</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-mode="auto_roam">🌀 Balade auto</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-mode="center" style="grid-column:1/-1;text-align:center;">🎯 Cam centrale fixe</button>',
          '  </div>',
          '  <div class="h2-mp-hint" id="h2-mp-mode-hint"></div>',
          '  <div class="h2-mp-sec-lbl">🎥 Vue &amp; Vitesse</div>',
          '  <div class="h2-mp-row3">',
          '    <button type="button" class="h2-mp-btn center" data-mp-view="tps">🦖 TPS</button>',
          '    <button type="button" class="h2-mp-btn center" data-mp-view="tps_cine">🎬 Ciné</button>',
          '    <button type="button" class="h2-mp-btn center" data-mp-view="fpv">👀 FPV</button>',
          '  </div>',
          '  <div class="h2-mp-row3">',
          '    <button type="button" class="h2-mp-btn center" data-mp-spd="slow">🐢 Doux</button>',
          '    <button type="button" class="h2-mp-btn center" data-mp-spd="normal">⚡ Normal</button>',
          '    <button type="button" class="h2-mp-btn center" data-mp-spd="fast">🚀 Vif</button>',
          '  </div>',
          '  <div class="h2-mp-sec-lbl">⚙️ Options Scène &amp; Tactile</div>',
          '  <div class="h2-mp-toggles">',
          '    <button type="button" class="h2-mp-btn" data-mp-tog="invertPitch">↕️ Pitch avion</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-tog="wallCushion">🛡️ Coussin murs</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-tog="archi">🏛️ Détails archi</button>',
          '    <button type="button" class="h2-mp-btn" data-mp-tog="showSprites">✨ Sprites 3D</button>',
          '  </div>',
          '</div>',
          '<div class="h2-mp-slider-row">',
          '  <div class="h2-mp-slider-head"><label for="h2-mp-scale-slider">Taille Ptéromouche</label><span id="h2-mp-scale-val" class="h2-mp-slider-val">0.50x</span></div>',
          '  <input id="h2-mp-scale-slider" type="range" min="0.35" max="2.50" step="0.05" value="0.50" />',
          '</div>',
          '<button type="button" class="h2-mp-btn" data-mp-act="recenter"><svg class="h2-doodle-ico h2-doodle-target" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.8 14.2 C4.6 8.3 8.8 4.4 14.4 4.6 C20.1 4.9 23.6 9.1 23.2 14.6 C22.8 20.1 18.6 23.6 13.4 23.2 C8.2 22.8 5 19.3 4.8 14.2 Z" fill="currentColor" fill-opacity="0.12"/><path d="M9.4 14.1 C9.3 11 11.4 9.1 14.2 9.4 C17.1 9.7 18.8 11.9 18.5 14.6 C18.1 17.4 15.8 19.1 13.3 18.6 C10.8 18.1 9.5 16.4 9.4 14.1 Z" stroke-width="1.85"/><circle cx="14.1" cy="14" r="1.5" fill="currentColor" stroke="none"/><path d="M14.1 2.8 L14 5.6 M14 22.4 L14.1 25.1 M2.9 14.1 L5.7 14 M22.4 14 L25.1 14.1" opacity="0.6" stroke-width="1.8"/></svg> Recentrer</button>'
        ].join("");

        const closeMpAlienMenu = () => {
          if (typeof window !== "undefined" && window.H2Action && typeof window.H2Action.closeBubble === "function") {
            window.H2Action.closeBubble();
          } else {
            if (bubbleEl && bubbleEl.classList && typeof bubbleEl.classList.remove === "function") {
              bubbleEl.classList.remove("open");
            }
            const alienBtn = document.getElementById("alien-action-btn");
            if (alienBtn && typeof alienBtn.setAttribute === "function") {
              alienBtn.setAttribute("aria-expanded", "false");
            }
          }
        };

        alienMenuEl.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
          if (!btn) return;
          const m = btn.getAttribute("data-mp-mode");
          if (m) {
            const changed = m !== params.flightMode;
            const prePose = changed && !(transition.active && transition.mode === "hold_sprite")
              ? captureCurrentCamPose()
              : null;
            if (prePose) startCamModeTransition(prePose, 0.75);
            setParam("flightMode", m);
            closeMpAlienMenu();
            return;
          }
          const vw = btn.getAttribute("data-mp-view");
          if (vw) {
            const changed = vw !== params.viewMode || params.flightMode === "center";
            const prePose = changed && !(transition.active && transition.mode === "hold_sprite")
              ? captureCurrentCamPose()
              : null;
            if (prePose) startCamModeTransition(prePose, 0.72);
            setParam("viewMode", vw);
            if (params.flightMode === "center") setParam("flightMode", "fps_stick_alt");
            closeMpAlienMenu();
            return;
          }
          const spd = btn.getAttribute("data-mp-spd");
          if (spd) {
            setParam("speedTier", spd);
            closeMpAlienMenu();
            return;
          }
          const tog = btn.getAttribute("data-mp-tog");
          if (tog === "archi") {
            const archi = getArchiApi();
            if (archi) {
              const nextOn = !archi.isActive();
              if (nextOn) {
                archi.setState({
                  reliefWalls: true,
                  trusses: true,
                  bench: true,
                  benchMask: true,
                  audio: true,
                  baes: false,
                  style: "decor",
                  showEdges: false,
                  opacity: 1.0
                }, { silent: true });
              } else {
                archi.setAll(false, { silent: true });
              }
              syncAlienMenuUi();
            }
            closeMpAlienMenu();
            return;
          }
          if (tog) {
            setParam(tog, !params[tog]);
            closeMpAlienMenu();
            return;
          }
          const act = btn.getAttribute("data-mp-act");
          if (act === "recenter") {
            resetDronePose(true);
            closeMpAlienMenu();
          }
        });

        const scaleSlider = alienMenuEl.querySelector("#h2-mp-scale-slider");
        if (scaleSlider) {
          const stopEvt = (ev) => ev.stopPropagation();
          scaleSlider.addEventListener("pointerdown", stopEvt);
          scaleSlider.addEventListener("touchstart", stopEvt, { passive: true });
          scaleSlider.addEventListener("input", () => {
            setParam("creatureScale", Number(scaleSlider.value));
          });
        }

        bubbleEl.appendChild(alienMenuEl);
      }

      const interSlot = document.getElementById("settings-interactions-slot");
      if (interSlot && !settingsSlotEl) {
        settingsSlotEl = document.createElement("div");
        settingsSlotEl.id = "h2-mp-settings-section";
        settingsSlotEl.className = "user-secret-setting";
        settingsSlotEl.innerHTML = [
          '<div class="settings-section-divider"></div>',
          '<div class="settings-subtitle">Stick Drone Mobile (distance au centre)</div>',
          '<div class="setting-row">',
          '  <div class="setting-label-row">',
          '    <label for="setting-mp-stick-sens">Sensibilité vol</label>',
          '    <span id="setting-mp-stick-sens-val" class="setting-value">1.00x</span>',
          '  </div>',
          '  <input id="setting-mp-stick-sens" type="range" min="0.30" max="3.00" step="0.05" value="1.00" />',
          '  <div class="setting-desc">Multiplie la vitesse de rotation et de pitch du stick virtuel.</div>',
          '</div>',
          '<div class="setting-row">',
          '  <div class="setting-label-row">',
          '    <label for="setting-mp-stick-curve">Progressivité (distance au centre)</label>',
          '    <span id="setting-mp-stick-curve-val" class="setting-value">1.65</span>',
          '  </div>',
          '  <input id="setting-mp-stick-curve" type="range" min="1.00" max="3.00" step="0.05" value="1.65" />',
          '  <div class="setting-desc">1.00 = linéaire · plus élevé = très précis près du centre, accélère en s\'éloignant.</div>',
          '</div>',
          '<div class="setting-row">',
          '  <div class="setting-label-row">',
          '    <label for="setting-mp-stick-radius">Rayon du stick (amplitude)</label>',
          '    <span id="setting-mp-stick-radius-val" class="setting-value">74 px</span>',
          '  </div>',
          '  <input id="setting-mp-stick-radius" type="range" min="36" max="150" step="2" value="74" />',
          '  <div class="setting-desc">Distance en pixels depuis le point touché pour atteindre 100 % de la course.</div>',
          '</div>'
        ].join("");
        interSlot.appendChild(settingsSlotEl);

        const sensIn = settingsSlotEl.querySelector("#setting-mp-stick-sens");
        const curveIn = settingsSlotEl.querySelector("#setting-mp-stick-curve");
        const radIn = settingsSlotEl.querySelector("#setting-mp-stick-radius");
        if (sensIn) {
          sensIn.addEventListener("input", () => setParam("stickSensitivity", Number(sensIn.value)));
        }
        if (curveIn) {
          curveIn.addEventListener("input", () => setParam("stickCurve", Number(curveIn.value)));
        }
        if (radIn) {
          radIn.addEventListener("input", () => setParam("stickRadiusPx", Number(radIn.value)));
        }
      }

      if (userMode) {
        const sensRow = document.getElementById("setting-sensitivity");
        const zoomRow = document.getElementById("setting-zoom-fov");
        const resetBtn = document.getElementById("setting-reset-cam-btn");
        if (sensRow && typeof sensRow.closest === "function") {
          const r = sensRow.closest(".setting-row");
          if (r && r.classList) r.classList.add("h2-mp-user-hide");
        }
        if (zoomRow && typeof zoomRow.closest === "function") {
          const r = zoomRow.closest(".setting-row");
          if (r && r.classList) r.classList.add("h2-mp-user-hide");
        }
        if (resetBtn && typeof resetBtn.closest === "function") {
          const r = resetBtn.closest(".settings-btn-row");
          if (r && r.classList) r.classList.add("h2-mp-user-hide");
        }
      }

      syncAlienMenuUi();
    }

    function syncSettingsSlotUi() {
      if (!settingsSlotEl) return;
      settingsSlotEl.hidden = !params.enabled;
      if (!params.enabled) return;
      const sensIn = settingsSlotEl.querySelector("#setting-mp-stick-sens");
      const sensVal = settingsSlotEl.querySelector("#setting-mp-stick-sens-val");
      const curveIn = settingsSlotEl.querySelector("#setting-mp-stick-curve");
      const curveVal = settingsSlotEl.querySelector("#setting-mp-stick-curve-val");
      const radIn = settingsSlotEl.querySelector("#setting-mp-stick-radius");
      const radVal = settingsSlotEl.querySelector("#setting-mp-stick-radius-val");
      if (sensIn) sensIn.value = Number(params.stickSensitivity).toFixed(2);
      if (sensVal) sensVal.textContent = Number(params.stickSensitivity).toFixed(2) + "x";
      if (curveIn) curveIn.value = Number(params.stickCurve).toFixed(2);
      if (curveVal) curveVal.textContent = Number(params.stickCurve).toFixed(2);
      if (radIn) radIn.value = String(Math.round(params.stickRadiusPx));
      if (radVal) radVal.textContent = Math.round(params.stickRadiusPx) + " px";
    }

    let reverseBadgeLastVis = null;
    let reverseBadgeLastRev = null;
    let reverseBadgeLastWidth = -1;
    let reverseBadgeLastLayoutMs = 0;
    let reverseBadgeRetryScheduled = false;
    function scheduleReverseBadgeLayoutRetry() {
      if (reverseBadgeRetryScheduled) return;
      reverseBadgeRetryScheduled = true;
      const runRetry = () => {
        reverseBadgeRetryScheduled = false;
        if (reverseBadgeLastVis) updateReverseBadgeLayout(true);
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(runRetry);
      } else if (typeof setTimeout === "function") {
        setTimeout(runRetry, 32);
      } else {
        reverseBadgeRetryScheduled = false;
      }
    }
    function updateReverseBadgeLayout(force) {
      if (!reverseBadgeEl || typeof document === "undefined") return;
      if (!reverseBadgeLastVis) return;
      const nowMs = Date.now();
      if (!force && (nowMs - reverseBadgeLastLayoutMs) < 250) return;
      reverseBadgeLastLayoutMs = nowMs;
      const vw = (typeof window !== "undefined" && Number(window.innerWidth)) || 390;
      const isBig = Boolean(document.body && document.body.classList && document.body.classList.contains("h2-big-ui"));
      const pad = isBig ? 16 : 14;
      const gap = isBig ? 12 : 10;
      const minW = isBig ? 64 : 46;
      let actionBarReady = false;
      let rightEdge = vw - pad;
      const actionBar = typeof document.getElementById === "function" ? document.getElementById("h2-fm-action-bar") : null;
      if (actionBar && typeof actionBar.getBoundingClientRect === "function") {
        const br = actionBar.getBoundingClientRect();
        if (br && br.width > 1 && br.height > 1) {
          rightEdge = Math.min(vw - pad, br.left - gap);
          actionBarReady = true;
        }
      }
      if (!actionBarReady) {
        // Tant que la barre d'action du bas n'est pas encore montée/mesurée, réserver sa place
        // pour éviter tout chevauchement au premier chargement si le joueur démarre en Ptéromouche.
        const fallbackBarW = isBig ? 168 : 136;
        rightEdge = Math.min(rightEdge, vw - pad - fallbackBarW - gap);
        reverseBadgeLastLayoutMs = 0;
        scheduleReverseBadgeLayoutRetry();
      }
      let leftEdge = pad;
      if (typeof reverseBadgeEl.getBoundingClientRect === "function") {
        const rbr = reverseBadgeEl.getBoundingClientRect();
        if (rbr && Number.isFinite(rbr.left) && rbr.left >= 0) {
          leftEdge = rbr.left > 0 ? rbr.left : pad;
        }
      }
      const availW = Math.max(minW, Math.floor(rightEdge - leftEdge));
      if (availW !== reverseBadgeLastWidth) {
        reverseBadgeLastWidth = availW;
        if (reverseBadgeEl.style) reverseBadgeEl.style.width = availW + "px";
        if (reverseBadgeEl.classList) reverseBadgeEl.classList.toggle("is-compact", availW < 115);
      }
    }
    function updateReverseBadgeUi() {
      if (!reverseBadgeEl) return;
      const shouldShow = Boolean(params.enabled && params.flightMode === "fps_stick_alt");
      const visChanged = reverseBadgeLastVis !== shouldShow;
      if (visChanged) {
        reverseBadgeLastVis = shouldShow;
        reverseBadgeEl.style.display = shouldShow ? "flex" : "none";
      }
      if (!shouldShow) {
        reverseBadgeLastWidth = -1;
        if (reverseBadgeLastRev) {
          reverseBadgeLastRev = false;
          if (reverseBadgeEl.classList) reverseBadgeEl.classList.remove("is-reverse");
        }
        return;
      }
      updateReverseBadgeLayout(visChanged);
      const revNow = Boolean(isReverseActive());
      if (reverseBadgeLastRev !== revNow) {
        reverseBadgeLastRev = revNow;
        if (reverseBadgeEl.classList) reverseBadgeEl.classList.toggle("is-reverse", revNow);
      }
    }

    function syncAlienMenuUi() {
      if (typeof document === "undefined") return;
      updateReverseBadgeUi();
      if (document.body && document.body.classList) {
        document.body.classList.toggle("h2-mp-user-minimal", Boolean(userMode && params.enabled));
      }
      const bubbleEl = document.getElementById("alien-action-bubble");
      if (bubbleEl) {
        const greetSpan = bubbleEl.querySelector(":scope > .alien-bubble-word");
        if (greetSpan) {
          greetSpan.style.display = params.enabled ? "none" : "";
        }
      }
      if (!alienMenuEl) {
        syncSettingsSlotUi();
        return;
      }
      alienMenuEl.hidden = !params.enabled;
      syncSettingsSlotUi();
      if (!params.enabled) return;

      const modeBtns = alienMenuEl.querySelectorAll("[data-mp-mode]");
      for (let i = 0; i < modeBtns.length; i++) {
        const b = modeBtns[i];
        b.classList.toggle("is-active", b.getAttribute("data-mp-mode") === params.flightMode);
      }
      const viewBtns = alienMenuEl.querySelectorAll("[data-mp-view]");
      for (let i = 0; i < viewBtns.length; i++) {
        const b = viewBtns[i];
        b.classList.toggle("is-active", params.flightMode !== "center" && b.getAttribute("data-mp-view") === params.viewMode);
      }
      const scaleSlider = alienMenuEl.querySelector("#h2-mp-scale-slider");
      const scaleVal = alienMenuEl.querySelector("#h2-mp-scale-val");
      const scVal = clamp(Number(params.creatureScale) || 0.5, 0.35, 2.5);
      if (scaleSlider) scaleSlider.value = scVal.toFixed(2);
      if (scaleVal) scaleVal.textContent = scVal.toFixed(2) + "x";
      const spdBtns = alienMenuEl.querySelectorAll("[data-mp-spd]");
      for (let i = 0; i < spdBtns.length; i++) {
        const b = spdBtns[i];
        b.classList.toggle("is-active", b.getAttribute("data-mp-spd") === params.speedTier);
      }
      const hintEl = alienMenuEl.querySelector("#h2-mp-mode-hint");
      if (hintEl) {
        hintEl.textContent = MODE_HINTS[params.flightMode] || MODE_HINTS.fps_stick_alt;
      }
      const archi = getArchiApi();
      const archiOn = Boolean(archi && typeof archi.isActive === "function" && archi.isActive());
      const togMap = {
        invertPitch: Boolean(params.invertPitch),
        wallCushion: Boolean(params.wallCushion),
        archi: archiOn,
        showSprites: Boolean(params.showSprites)
      };
      const togBtns = alienMenuEl.querySelectorAll("[data-mp-tog]");
      for (let i = 0; i < togBtns.length; i++) {
        const b = togBtns[i];
        const k = b.getAttribute("data-mp-tog");
        b.classList.toggle("is-active", Boolean(togMap[k]));
      }
    }

    function resetDronePose(smooth) {
      if (smooth && params.flightMode !== "center" && camera) {
        const curPose = typeof camera.getEffectivePose === "function"
          ? camera.getEffectivePose()
          : { position: drone.camEye.slice(0, 3), direction: drone.camDir.slice(0, 3) };
        const toDronePos = [0.0, 0.66, 0.34];
        const toEye = [0.0, 0.74, 0.76];
        const toDir = G ? G.vNorm([0.0, -0.08, -0.996]) : [0.0, -0.08, -0.996];
        transition.fromEye = curPose.position.slice(0, 3);
        transition.toEye = toEye;
        transition.ctrlEye = clampDronePos([
          (transition.fromEye[0] + toEye[0]) * 0.5,
          (transition.fromEye[1] + toEye[1]) * 0.5 + 0.12,
          (transition.fromEye[2] + toEye[2]) * 0.5
        ]);
        transition.fromDir = G ? G.vNorm(curPose.direction) : curPose.direction.slice(0, 3);
        transition.toDir = toDir;
        transition.fromFov = Number(camera.fov) || 78.0;
        transition.toFov = transition.fromFov;
        transition.fromDronePos = drone.pos.slice(0, 3);
        transition.toDronePos = toDronePos;
        transition.ctrlDronePos = clampDronePos([
          (drone.pos[0] + toDronePos[0]) * 0.5,
          (drone.pos[1] + toDronePos[1]) * 0.5 + 0.10,
          (drone.pos[2] + toDronePos[2]) * 0.5
        ]);
        transition.fromDroneYaw = drone.yawDeg;
        transition.fromDronePitch = drone.pitchDeg;
        transition.fromDroneRoll = drone.rollDeg;
        transition.toDroneYaw = 0.0;
        transition.toDronePitch = -4.0;
        transition.savedDronePos = toDronePos.slice(0, 3);
        transition.savedYawDeg = 0.0;
        transition.savedPitchDeg = -4.0;
        transition.elapsed = 0.0;
        transition.holdElapsed = 0.0;
        transition.spriteId = "";
        transition.pendingMiniGame = false;
        transition.waitingMiniGameClose = false;
        transition.mode = "return_flight";
        transition.active = true;
        drone.tapFlyTarget = null;
        if (returnPillEl) returnPillEl.style.display = "none";
        return;
      }
      transition.active = false;
      transition.mode = "none";
      transition.pendingMiniGame = false;
      transition.waitingMiniGameClose = false;
      if (returnPillEl) returnPillEl.style.display = "none";
      drone.pos = [0.0, 0.66, 0.34];
      drone.vel = [0.0, 0.0, 0.0];
      drone.yawDeg = 0.0;
      drone.pitchDeg = -4.0;
      drone.rollDeg = 0.0;
      drone.targetYawDeg = 0.0;
      drone.targetPitchDeg = -4.0;
      drone.targetRollDeg = 0.0;
      drone.tapFlyTarget = null;
      drone.camEye = [0.0, 0.74, 0.76];
      drone.camDir = [0.0, -0.08, -0.996];
      if (params.flightMode === "center" && camera && typeof camera.reset === "function") {
        releaseCameraOverride();
        camera.reset();
      }
    }

    function spawnBurst3D(pos, normal, hexCol) {
      const rgb = G ? G.hexToRgb01(hexCol || "#38f2c8") : [0.22, 0.95, 0.78];
      bursts.push({
        pos: pos.slice(0, 3),
        normal: normal ? G.vNorm(normal) : [0, 1, 0],
        rgb,
        age: 0.0,
        maxAge: 1.05
      });
      if (bursts.length > 10) bursts.shift();
    }

    // --- Raycast 3D sur les Sprites à tendance face caméra ---
    function raycastSprites(ray) {
      if (!params.showSprites || !G || !ray) return null;
      let bestHit = null;
      let bestT = Infinity;
      for (let i = 0; i < sprites.length; i++) {
        const sp = sprites[i];
        if (!sp.clickable) continue;
        const n = sp.curNormal;
        const denom = G.vDot(ray.dir, n);
        if (Math.abs(denom) < 1e-5) continue;
        const diff = G.vSub(sp.pos, ray.origin);
        const camDist = Math.hypot(diff[0], diff[1], diff[2]);
        const minClickDist = Math.max(0.40, sp.size * 2.1);
        if (camDist < minClickDist) continue;
        const t = G.vDot(diff, n) / denom;
        if (t < minClickDist || t >= bestT) continue;
        const hitPt = G.vAddScaled(ray.origin, ray.dir, t);
        const distFromCenter = Math.hypot(hitPt[0] - sp.pos[0], hitPt[1] - sp.pos[1], hitPt[2] - sp.pos[2]);
        // Rayon de clic généreux sur mobile même sur des sprites compacts
        if (distFromCenter <= Math.max(sp.size * 1.65, 0.16)) {
          bestT = t;
          bestHit = { sprite: sp, dist: t, point: hitPt };
        }
      }
      return bestHit;
    }

    function setReturnPillVisible(visible) {
      const show = Boolean(visible);
      if (returnPillEl) returnPillEl.style.display = show ? "inline-flex" : "none";
      if (typeof document !== "undefined" && document.body && document.body.classList) {
        document.body.classList.toggle("h2-mp-return-pill-open", show);
      }
    }

    function executeSpriteAction(sp) {
      if (!sp) return;
      sp.excitedTimer = 1.6;
      spawnBurst3D(sp.pos, sp.curNormal, sp.palette && sp.palette[0]);
      playSynthChord(sp.actionType, params.soundEnabled);

      if (typeof sp.onTrigger === "function") {
        sp.onTrigger(sp);
        if (sp.actionType === "custom_modal") {
          transition.waitingCustomModalClose = true;
          setReturnPillVisible(false);
          return;
        }
      }

      if (sp.actionType === "harmonic_spin") {
        drone.barrelRollTimer = 0.95;
        showToast("🎵 Écho Harmonique : pirouette de la mouche-ptérodactyle !");
      } else if (sp.actionType === "alcove_bloom") {
        const rip = typeof window !== "undefined" && window.H2Studio && window.H2Studio.ripple;
        if (rip && typeof rip.pulse === "function") {
          rip.setParam("enabled", true);
          rip.pulse();
        }
        showToast("✨ Luciole d'Alcôve : onde lumineuse 3D activée !");
      } else if (sp.actionType === "minigame") {
        const host = typeof window !== "undefined" ? window.H2MiniGameHost : null;
        const targetGame = String(sp.miniGameId || params.miniGameId || "accordCarillon");
        const wasGameEnabled = Boolean(window.H2Registry && typeof window.H2Registry.isEnabled === "function" && window.H2Registry.isEnabled(targetGame));
        if (host && typeof host.openGame === "function" && host.openGame(targetGame)) {
          transition.waitingMiniGameClose = true;
          transition.autoEnabledMiniGameId = wasGameEnabled ? "" : targetGame;
          setReturnPillVisible(false);
          return;
        }
      }
      setReturnPillVisible(true);
    }

    function triggerSpriteById(spriteId) {
      const sp = sprites.find((item) => item.id === spriteId);
      if (!sp || !sp.clickable) return false;
      if (sp.immediateModal === true && typeof sp.onTrigger === "function") {
        playSynthChord("minigame", params.soundEnabled);
        sp.excitedTimer = 0.85;
        sp.onTrigger(sp);
        return true;
      }

      // Sauvegarder la pose courante pour le raccord retour
      const curPose = camera && typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : { position: drone.camEye.slice(), direction: drone.camDir.slice() };
      transition.fromEye = curPose.position.slice(0, 3);
      transition.fromDir = G ? G.vNorm(curPose.direction) : curPose.direction.slice(0, 3);
      transition.fromUp = (G && Array.isArray(curPose.up) && Math.hypot(curPose.up[0], curPose.up[1], curPose.up[2]) > 1e-4)
        ? G.vNorm(curPose.up)
        : [0.0, 1.0, 0.0];
      transition.toUp = [0.0, 1.0, 0.0];
      transition.fromFov = camera ? (Number(camera.fov) || 75.0) : 75.0;
      transition.waitingCustomModalClose = false;

      if (transition.mode !== "hold_sprite" && transition.mode !== "to_sprite") {
        transition.savedDronePos = drone.pos.slice(0, 3);
        transition.savedYawDeg = drone.targetYawDeg;
        transition.savedPitchDeg = drone.targetPitchDeg;
        transition.savedFov = transition.fromFov;
      }

      const approachNormal = G ? G.vNorm(sp.restNormal) : [0, 0, 1];
      const stand = clamp(Number(sp.standoff) || 0.50, 0.32, 0.95);
      const rawTargetEye = [
        sp.pos[0] + approachNormal[0] * stand,
        sp.pos[1] + approachNormal[1] * stand + 0.03,
        sp.pos[2] + approachNormal[2] * stand
      ];
      transition.toEye = clampDronePos(rawTargetEye);
      const toSp = [
        sp.pos[0] - transition.toEye[0],
        sp.pos[1] - transition.toEye[1],
        sp.pos[2] - transition.toEye[2]
      ];
      transition.toDir = G ? G.vNorm(toSp) : [0, 0, -1];
      transition.toFov = clamp(transition.savedFov * 0.86, 50.0, 74.0);
      transition.elapsed = 0.0;
      transition.holdElapsed = 0.0;
      transition.spriteId = sp.id;
      transition.mode = "to_sprite";
      transition.active = true;
      transition.pendingMiniGame = sp.actionType === "minigame";
      camModeTransition.active = false;
      drone.tapFlyTarget = null;
      if (typeof sp.onStart === "function") {
        sp.onStart(sp);
      }

      // Faire voler la mouche-ptérodactyle en courbe fluide jusqu'à devant le sprite (sans téléportation)
      const side = G ? G.vNorm(G.vCross(approachNormal, [0, 1, 0])) : [1, 0, 0];
      transition.fromDronePos = drone.pos.slice(0, 3);
      transition.fromDroneYaw = drone.yawDeg;
      transition.fromDronePitch = drone.pitchDeg;
      transition.fromDroneRoll = drone.rollDeg;
      transition.toDronePos = clampDronePos([
        sp.pos[0] + approachNormal[0] * (stand * 0.56) + side[0] * 0.13,
        sp.pos[1] + approachNormal[1] * (stand * 0.56) + 0.02,
        sp.pos[2] + approachNormal[2] * (stand * 0.56) + side[2] * 0.13
      ]);
      const flightDist = Math.hypot(
        transition.toDronePos[0] - transition.fromDronePos[0],
        transition.toDronePos[1] - transition.fromDronePos[1],
        transition.toDronePos[2] - transition.fromDronePos[2]
      );
      const arcLift = clamp(flightDist * 0.14 + 0.06, 0.06, 0.22);
      const arcSide = clamp(flightDist * 0.07, 0.02, 0.12);
      transition.ctrlDronePos = clampDronePos([
        (transition.fromDronePos[0] + transition.toDronePos[0]) * 0.5 + side[0] * arcSide,
        (transition.fromDronePos[1] + transition.toDronePos[1]) * 0.5 + arcLift,
        (transition.fromDronePos[2] + transition.toDronePos[2]) * 0.5 + side[2] * arcSide
      ]);
      transition.ctrlEye = clampDronePos([
        (transition.fromEye[0] + transition.toEye[0]) * 0.5 + side[0] * (arcSide * 0.55),
        (transition.fromEye[1] + transition.toEye[1]) * 0.5 + arcLift * 0.55,
        (transition.fromEye[2] + transition.toEye[2]) * 0.5 + side[2] * (arcSide * 0.55)
      ]);
      const finalLook = G ? G.vNorm([
        sp.pos[0] - transition.toDronePos[0],
        sp.pos[1] - transition.toDronePos[1],
        sp.pos[2] - transition.toDronePos[2]
      ]) : transition.toDir;
      const finalAng = anglesFromDir(finalLook);
      transition.toDroneYaw = finalAng.yawDeg;
      transition.toDronePitch = clamp(finalAng.pitchDeg, -45.0, 45.0);
      const turnDeg = Math.abs(wrapAngleDeg(transition.toDroneYaw - transition.fromDroneYaw));
      const baseDur = clamp(Number(params.transitionDuration) || 1.15, 0.45, 2.8);
      transition.duration = clamp(baseDur * clamp(1.0 + flightDist * 0.28 + turnDeg / 240.0, 1.05, 1.85), 1.05, 2.5);
      drone.vel[0] = 0.0;
      drone.vel[1] = 0.0;
      drone.vel[2] = 0.0;
      return true;
    }

    function beginReturnToFlight() {
      if (!transition.active && transition.mode === "none") return;
      const curPose = camera && typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : { position: transition.toEye.slice(), direction: transition.toDir.slice() };
      transition.fromEye = curPose.position.slice(0, 3);
      transition.fromDir = G ? G.vNorm(curPose.direction) : curPose.direction.slice(0, 3);
      transition.fromUp = (G && Array.isArray(curPose.up) && Math.hypot(curPose.up[0], curPose.up[1], curPose.up[2]) > 1e-4)
        ? G.vNorm(curPose.up)
        : [0.0, 1.0, 0.0];
      transition.fromFov = camera ? (Number(camera.fov) || 66.0) : 66.0;

      // Mémoriser le départ actuel du ptéromouche pour le vol retour fluide (sans téléportation)
      transition.fromDronePos = drone.pos.slice(0, 3);
      transition.fromDroneYaw = drone.yawDeg;
      transition.fromDronePitch = drone.pitchDeg;
      transition.fromDroneRoll = drone.rollDeg;
      transition.toDronePos = clampDronePos(transition.savedDronePos.slice(0, 3));
      transition.toDroneYaw = transition.savedYawDeg;
      transition.toDronePitch = transition.savedPitchDeg;

      // Calculer la pose caméra cible au point de retour sans téléporter drone.pos
      let desiredPose;
      let retTargetFov;
      if (params.flightMode === "center") {
        const cPos = getSceneCenterPos();
        const toDr = [
          transition.toDronePos[0] - cPos[0],
          transition.toDronePos[1] - cPos[1],
          transition.toDronePos[2] - cPos[2]
        ];
        desiredPose = {
          eye: cPos,
          dir: Math.hypot(toDr[0], toDr[1], toDr[2]) > 1e-4 ? (G ? G.vNorm(toDr) : toDr) : [0.0, 0.0, -1.0],
          up: [0.0, 1.0, 0.0]
        };
        retTargetFov = transition.savedFov || 64.0;
      } else {
        const savedCamEye = drone.camEye.slice(0, 3);
        const savedCamDir = drone.camDir.slice(0, 3);
        const savedCamUp = drone.camUp.slice(0, 3);
        drone.pos = transition.toDronePos.slice(0, 3);
        drone.yawDeg = transition.toDroneYaw;
        drone.pitchDeg = transition.toDronePitch;
        desiredPose = computeFlightCameraPose(0.016, true);
        drone.pos = transition.fromDronePos.slice(0, 3);
        drone.yawDeg = transition.fromDroneYaw;
        drone.pitchDeg = transition.fromDronePitch;
        drone.camEye = savedCamEye;
        drone.camDir = savedCamDir;
        drone.camUp = savedCamUp;
        retTargetFov = transition.savedFov || 75.0;
      }

      const retDist = Math.hypot(
        transition.toDronePos[0] - transition.fromDronePos[0],
        transition.toDronePos[1] - transition.fromDronePos[1],
        transition.toDronePos[2] - transition.fromDronePos[2]
      );
      const retLift = clamp(retDist * 0.11 + 0.04, 0.04, 0.18);
      transition.ctrlDronePos = clampDronePos([
        (transition.fromDronePos[0] + transition.toDronePos[0]) * 0.5,
        (transition.fromDronePos[1] + transition.toDronePos[1]) * 0.5 + retLift,
        (transition.fromDronePos[2] + transition.toDronePos[2]) * 0.5
      ]);
      transition.toEye = desiredPose.eye;
      transition.toDir = desiredPose.dir;
      transition.toUp = (G && Array.isArray(desiredPose.up) && Math.hypot(desiredPose.up[0], desiredPose.up[1], desiredPose.up[2]) > 1e-4)
        ? G.vNorm(desiredPose.up)
        : [0.0, 1.0, 0.0];
      transition.ctrlEye = clampDronePos([
        (transition.fromEye[0] + transition.toEye[0]) * 0.5,
        (transition.fromEye[1] + transition.toEye[1]) * 0.5 + retLift * 0.55,
        (transition.fromEye[2] + transition.toEye[2]) * 0.5
      ]);
      transition.toFov = retTargetFov;
      transition.elapsed = 0.0;
      transition.holdElapsed = 0.0;
      const retTurnDeg = Math.abs(wrapAngleDeg(transition.toDroneYaw - transition.fromDroneYaw));
      const baseDur = clamp(Number(params.transitionDuration) || 1.15, 0.45, 2.8);
      transition.duration = clamp(baseDur * clamp(0.95 + retDist * 0.28 + retTurnDeg / 240.0, 1.0, 1.85), 0.95, 2.3);
      transition.mode = "return_flight";
      transition.active = true;
      transition.waitingMiniGameClose = false;
      transition.waitingCustomModalClose = false;
      setReturnPillVisible(false);
    }

    function handleTapAtClient(clientX, clientY) {
      if (!params.enabled || !canvas || !camera || !G || typeof G.rayFromClient !== "function") return false;
      const ray = G.rayFromClient(clientX, clientY, canvas, camera);
      if (!ray) return false;

      // 1. Priorité aux Sprites 3D cliquables
      const spHit = raycastSprites(ray);
      if (spHit && spHit.sprite) {
        triggerSpriteById(spHit.sprite.id);
        return true;
      }

      // 2. Si on était en focus sur un sprite et qu'on tappe à côté -> retour fluide au vol
      if (transition.active && transition.mode === "hold_sprite") {
        beginReturnToFlight();
        return true;
      }

      // 3. En mode "Regard + Tap-Vol" (look_tap_fly), un tap sur un mur/sol/plafond fait voler le drone vers ce point !
      if (params.flightMode === "look_tap_fly" && roomPlanes.length > 0 && typeof G.rayRoomDistance === "function") {
        const wallHit = G.rayRoomDistance(ray.origin, ray.dir, roomPlanes);
        if (wallHit && Number.isFinite(wallHit.dist) && wallHit.dist > 0.08 && wallHit.dist < 8.0) {
          const hitPt = G.vAddScaled(ray.origin, ray.dir, wallHit.dist);
          const pl = roomPlanes[wallHit.wallIdx >= 0 ? wallHit.wallIdx : 0];
          const n = pl ? pl.normal : [-ray.dir[0], -ray.dir[1], -ray.dir[2]];
          const dest = clampDronePos([
            hitPt[0] + n[0] * 0.56,
            hitPt[1] + n[1] * 0.36 + (pl && pl.name === "SOL" ? 0.34 : 0.0),
            hitPt[2] + n[2] * 0.56
          ]);
          const lookVec = [hitPt[0] - dest[0], hitPt[1] - dest[1], hitPt[2] - dest[2]];
          const ang = anglesFromDir(G.vNorm(lookVec));
          drone.tapFlyTarget = {
            pos: dest,
            yawDeg: ang.yawDeg,
            pitchDeg: clamp(ang.pitchDeg * 0.65, -55.0, 55.0)
          };
          spawnBurst3D(hitPt, n, "#60cfff");
          return true;
        }
      }
      return false;
    }

    // --- Gestionnaire Tactile 1 doigt & Souris unifié ---
    function capturesCanvasPointer() {
      if (!params.enabled) return false;
      if (params.flightMode === "center") return false;
      return true;
    }

    function showStickHud(x, y, dx, dy) {
      updateReverseBadgeUi();
      if (!stickHudEl || !stickKnobEl) return;
      const isStickMode = params.flightMode === "fps_stick_alt";
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const heldShow = params.flightMode === "fps_stick_alt" && pointerState.active && (now - pointerState.startTime >= 160);
      if (!isStickMode || !pointerState.active || (!pointerState.moved && !heldShow)) {
        if (stickHudState.visible) {
          stickHudEl.style.display = "none";
          stickHudState.visible = false;
        }
        if (stickHudState.rev) {
          stickHudState.rev = false;
          if (stickHudEl.classList) stickHudEl.classList.remove("is-reverse");
        }
        return;
      }
      const maxR = clamp(Number(params.stickRadiusPx) || 74, 36, 150) * 0.56;
      const ringSize = Math.round(maxR * 2 + 20);
      const dist = Math.hypot(dx, dy);
      const k = dist > maxR ? maxR / dist : 1.0;
      if (!stickHudState.visible) {
        stickHudEl.style.display = "block";
        stickHudState.visible = true;
      }
      if (stickHudState.ringSize !== ringSize) {
        stickHudState.ringSize = ringSize;
        stickHudEl.style.width = ringSize + "px";
        stickHudEl.style.height = ringSize + "px";
        stickHudEl.style.margin = `${-Math.round(ringSize * 0.5)}px 0 0 ${-Math.round(ringSize * 0.5)}px`;
      }
      const rev = params.flightMode === "fps_stick_alt" && isReverseActive();
      const boost = params.flightMode === "fps_stick_alt" && isBoostActive();
      if (stickHudEl.classList) {
        if (stickHudState.rev !== rev) {
          stickHudState.rev = rev;
          stickHudEl.classList.toggle("is-reverse", rev);
        }
        if (stickHudState.boost !== boost) {
          stickHudState.boost = boost;
          stickHudEl.classList.toggle("is-boost", boost);
        }
      }
      const rx = Math.round(x);
      const ry = Math.round(y);
      if (stickHudState.x !== rx || stickHudState.y !== ry) {
        stickHudState.x = rx;
        stickHudState.y = ry;
        stickHudEl.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      const kx = Math.round(dx * k);
      const ky = Math.round(dy * k);
      if (stickHudState.kx !== kx || stickHudState.ky !== ky) {
        stickHudState.kx = kx;
        stickHudState.ky = ky;
        stickKnobEl.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
      }
    }

    function onCanvasPointerDown(ev) {
      if (!capturesCanvasPointer()) return;
      if (ev.shiftKey || ev.altKey || ev.ctrlKey) return;
      if (window.H2MiniGameHost && typeof window.H2MiniGameHost.isAnyActive === "function" && window.H2MiniGameHost.isAnyActive()) return;
      if (ev.pointerType === "mouse") {
        if (ev.button === 2) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          reverseMouseHeld = true;
          if (pointerState.active) {
            pointerState.moved = true;
            return;
          }
          // Clic droit seul sur ordi = équivalent 2 doigts (marche arrière immédiate + stick directionnel)
          pointerState.active = true;
          pointerState.pointerId = ev.pointerId;
          pointerState.isTouch = false;
          pointerState.startX = ev.clientX;
          pointerState.startY = ev.clientY;
          pointerState.currX = ev.clientX;
          pointerState.currY = ev.clientY;
          pointerState.lastX = ev.clientX;
          pointerState.lastY = ev.clientY;
          pointerState.startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
          pointerState.moved = true;
          return;
        }
        if (ev.button !== 0) return;
        reverseMouseHeld = Boolean((ev.buttons & 2) !== 0);
      }
      if (ev.pointerType === "touch") {
        activeTouchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        // À 2 doigts : placer l'origine du stick exactement au milieu des deux doigts + mémoriser l'écartement initial !
        if (activeTouchPoints.size >= 2) {
          const mid = getTouchMidpoint();
          pinchBaseDist = getTouchPinchDist();
          pinchDeltaNorm = 0.0;
          if (mid) {
            pointerState.active = true;
            pointerState.isTouch = true;
            pointerState.startX = mid.x;
            pointerState.startY = mid.y;
            pointerState.currX = mid.x;
            pointerState.currY = mid.y;
            pointerState.lastX = mid.x;
            pointerState.lastY = mid.y;
            pointerState.moved = true;
            showStickHud(mid.x, mid.y, 0, 0);
          }
          return;
        }
      }
      pointerState.active = true;
      pointerState.pointerId = ev.pointerId;
      pointerState.isTouch = ev.pointerType === "touch";
      pointerState.startX = ev.clientX;
      pointerState.startY = ev.clientY;
      pointerState.currX = ev.clientX;
      pointerState.currY = ev.clientY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      pointerState.startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
      pointerState.moved = false;
      pointerState.bottomReverse = isInBottomReverseZone(ev.clientY);
    }

    function onWindowPointerMove(ev) {
      if (ev.pointerType === "mouse" && typeof ev.buttons === "number") {
        reverseMouseHeld = Boolean((ev.buttons & 2) !== 0);
      }
      if (ev.pointerType === "touch" && activeTouchPoints.has(ev.pointerId)) {
        activeTouchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (activeTouchPoints.size >= 2 && pointerState.active) {
          const mid = getTouchMidpoint();
          const curDist = getTouchPinchDist();
          if (pinchBaseDist <= 1.0) pinchBaseDist = curDist;
          pinchDeltaNorm = clamp((curDist - pinchBaseDist) / 92.0, -1.2, 1.6);
          if (mid) {
            pointerState.currX = mid.x;
            pointerState.currY = mid.y;
            pointerState.lastX = mid.x;
            pointerState.lastY = mid.y;
            pointerState.moved = true;
            if (params.flightMode === "fps_stick_alt") {
              showStickHud(pointerState.startX, pointerState.startY, mid.x - pointerState.startX, mid.y - pointerState.startY);
            }
          }
          return;
        }
      }
      if (!pointerState.active || ev.pointerId !== pointerState.pointerId) return;
      const dxTotal = ev.clientX - pointerState.startX;
      const dyTotal = ev.clientY - pointerState.startY;
      if (!pointerState.moved && Math.hypot(dxTotal, dyTotal) > 10) {
        pointerState.moved = true;
        if (transition.active && transition.mode === "hold_sprite") {
          beginReturnToFlight();
        }
      }
      const stepDx = ev.clientX - pointerState.lastX;
      const stepDy = ev.clientY - pointerState.lastY;
      pointerState.currX = ev.clientX;
      pointerState.currY = ev.clientY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;

      if (!pointerState.moved) return;
      const pitchSign = params.invertPitch ? 1.0 : -1.0;

      if (params.flightMode === "fps_stick_alt") {
        showStickHud(pointerState.startX, pointerState.startY, dxTotal, dyTotal);
      } else if (params.flightMode === "glide_steer") {
        drone.targetYawDeg -= stepDx * 0.28;
        drone.targetPitchDeg = clamp(drone.targetPitchDeg + stepDy * 0.22 * pitchSign, -68.0, 68.0);
        drone.targetRollDeg = clamp(-stepDx * 1.4, -34.0, 34.0);
      } else if (params.flightMode === "look_tap_fly") {
        drone.targetYawDeg += stepDx * 0.26;
        drone.targetPitchDeg = clamp(drone.targetPitchDeg + stepDy * 0.22 * (-pitchSign), -78.0, 78.0);
      } else if (params.flightMode === "auto_roam") {
        drone.manualLookHold = 3.2;
        drone.targetYawDeg -= stepDx * 0.25;
        drone.targetPitchDeg = clamp(drone.targetPitchDeg + stepDy * 0.20 * pitchSign, -68.0, 68.0);
      }
    }

    function onWindowPointerUp(ev) {
      if (ev.pointerType === "mouse") {
        const btns = typeof ev.buttons === "number" ? ev.buttons : 0;
        reverseMouseHeld = Boolean((btns & 2) !== 0);
        // Si l'un des boutons gauche/droit reste enfoncé (ex. relâchement clic droit pendant clic gauche), on garde le stick actif !
        if ((btns & 3) !== 0) {
          return;
        }
      }
      if (ev.pointerType === "touch") {
        activeTouchPoints.delete(ev.pointerId);
        if (activeTouchPoints.size < 2) {
          pinchBaseDist = 0.0;
          pinchDeltaNorm = 0.0;
        }
        // Si on passe de 2 doigts à 1 doigt restant : réancrer sans saut sur le doigt restant !
        if (activeTouchPoints.size === 1 && pointerState.active) {
          const firstEntry = activeTouchPoints.entries().next().value;
          if (firstEntry) {
            const remId = firstEntry[0];
            const remPt = firstEntry[1];
            pointerState.pointerId = remId;
            pointerState.startX = remPt.x;
            pointerState.startY = remPt.y;
            pointerState.currX = remPt.x;
            pointerState.currY = remPt.y;
            pointerState.lastX = remPt.x;
            pointerState.lastY = remPt.y;
            pointerState.moved = true;
            pointerState.bottomReverse = isInBottomReverseZone(remPt.y);
            if (params.flightMode === "fps_stick_alt") {
              showStickHud(remPt.x, remPt.y, 0, 0);
            }
          }
          return;
        }
      }
      if (!pointerState.active || ev.pointerId !== pointerState.pointerId) return;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const elapsed = now - pointerState.startTime;
      const wasTap = !pointerState.moved && elapsed <= 280;
      const tapX = ev.clientX;
      const tapY = ev.clientY;
      pointerState.active = false;
      pointerState.pointerId = -1;
      pointerState.moved = false;
      pointerState.bottomReverse = false;
      showStickHud(0, 0, 0, 0);
      if (wasTap) {
        handleTapAtClient(tapX, tapY);
      }
    }

    function onKeyDown(ev) {
      if (!params.enabled) return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (isEditableTarget(ev.target) || (typeof document !== "undefined" && isEditableTarget(document.activeElement))) return;
      if (
        ev.code === "KeyW" || ev.code === "KeyS" || ev.code === "KeyA" || ev.code === "KeyD" ||
        ev.code === "KeyE" || ev.code === "KeyC" || ev.code === "ArrowUp" || ev.code === "ArrowDown" ||
        ev.code === "ArrowLeft" || ev.code === "ArrowRight" || ev.code === "ShiftLeft" || ev.code === "ShiftRight"
      ) {
        pressedKeys.add(ev.code);
      }
    }

    function onKeyUp(ev) {
      pressedKeys.delete(ev.code);
    }

    if (canvas && typeof canvas.addEventListener === "function") {
      canvas.addEventListener("pointerdown", onCanvasPointerDown);
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowPointerUp);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("resize", () => updateReverseBadgeLayout(true));
      window.addEventListener("orientationchange", () => updateReverseBadgeLayout(true));
      window.addEventListener("blur", () => {
        pressedKeys.clear();
        activeTouchPoints.clear();
        pinchBaseDist = 0.0;
        pinchDeltaNorm = 0.0;
        reverseMouseHeld = false;
        pointerState.active = false;
        pointerState.bottomReverse = false;
        showStickHud(0, 0, 0, 0);
      });
    }

    function pickNextRoamWaypoint(seedTime) {
      // Circuit curieux visitant alcôves JAR, charpente, FRONT, COUR et banc BACK
      const pts = [
        [-0.76, 0.62, -0.32],
        [-0.86, 0.56, 0.24],
        [0.18, 1.04, -0.15],
        [0.68, 0.72, -0.44],
        [0.54, 0.58, 0.52],
        [-0.24, 0.68, 0.64],
        [0.0, 0.84, -0.68]
      ];
      const idx = Math.abs(Math.floor(seedTime * 1.7 + 1)) % pts.length;
      return clampDronePos(pts[idx]);
    }

    function computeFlightCameraPose(dt, immediate) {
      const lookFwd = forwardFromAngles(drone.yawDeg, drone.pitchDeg);
      if (params.viewMode === "fpv") {
        const idealEye = clampDronePos([
          drone.pos[0] + lookFwd[0] * 0.06,
          drone.pos[1] + 0.03,
          drone.pos[2] + lookFwd[2] * 0.06
        ]);
        const fpvRate = immediate ? 1.0 : clamp(1.0 - Math.exp(-16.0 * dt), 0.0, 1.0);
        drone.camEye[0] = lerp(drone.camEye[0], idealEye[0], fpvRate);
        drone.camEye[1] = lerp(drone.camEye[1], idealEye[1], fpvRate);
        drone.camEye[2] = lerp(drone.camEye[2], idealEye[2], fpvRate);
        drone.camDir[0] = lerp(drone.camDir[0], lookFwd[0], fpvRate);
        drone.camDir[1] = lerp(drone.camDir[1], lookFwd[1], fpvRate);
        drone.camDir[2] = lerp(drone.camDir[2], lookFwd[2], fpvRate);
        const dirFpv = G ? G.vNorm(drone.camDir) : lookFwd;
        const rr = (drone.rollDeg * 0.55 * Math.PI) / 180.0;
        const right = G ? G.vNorm(G.vCross(dirFpv, [0, 1, 0])) : [1, 0, 0];
        const baseUp = G ? G.vNorm(G.vCross(right, dirFpv)) : [0, 1, 0];
        const up = [
          baseUp[0] * Math.cos(rr) + right[0] * Math.sin(rr),
          baseUp[1] * Math.cos(rr) + right[1] * Math.sin(rr),
          baseUp[2] * Math.cos(rr) + right[2] * Math.sin(rr)
        ];
        return { eye: drone.camEye.slice(0, 3), dir: dirFpv, up };
      }

      // TPS ou TPS Ciné : caméra placée derrière et légèrement au-dessus de la mouche-ptérodactyle
      const isCine = params.viewMode === "tps_cine";
      const backDist = isCine ? 0.52 : 0.42;
      const liftY = isCine ? 0.13 : 0.10;
      const sideShift = isCine ? Math.sin((drone.rollDeg * Math.PI) / 180.0) * 0.14 : 0.0;
      const right = G ? G.vNorm(G.vCross(lookFwd, [0, 1, 0])) : [1, 0, 0];
      const idealEye = clampDronePos([
        drone.pos[0] - lookFwd[0] * backDist + right[0] * sideShift,
        drone.pos[1] - lookFwd[1] * (backDist * 0.65) + liftY,
        drone.pos[2] - lookFwd[2] * backDist + right[2] * sideShift
      ]);
      const followRate = immediate ? 1.0 : clamp(1.0 - Math.exp(-(isCine ? 5.5 : 10.5) * dt), 0.0, 1.0);
      drone.camEye[0] = lerp(drone.camEye[0], idealEye[0], followRate);
      drone.camEye[1] = lerp(drone.camEye[1], idealEye[1], followRate);
      drone.camEye[2] = lerp(drone.camEye[2], idealEye[2], followRate);

      const aimTarget = [
        drone.pos[0] + lookFwd[0] * 0.65,
        drone.pos[1] + lookFwd[1] * 0.65 + 0.01,
        drone.pos[2] + lookFwd[2] * 0.65
      ];
      const rawDir = [
        aimTarget[0] - drone.camEye[0],
        aimTarget[1] - drone.camEye[1],
        aimTarget[2] - drone.camEye[2]
      ];
      const normDir = G ? G.vNorm(rawDir) : [0, 0, -1];
      drone.camDir[0] = lerp(drone.camDir[0], normDir[0], followRate);
      drone.camDir[1] = lerp(drone.camDir[1], normDir[1], followRate);
      drone.camDir[2] = lerp(drone.camDir[2], normDir[2], followRate);
      const finalDir = G ? G.vNorm(drone.camDir) : [0, 0, -1];
      return { eye: drone.camEye.slice(0, 3), dir: finalDir, up: [0, 1, 0] };
    }

    let pteroPaletteCanvas = null;
    let pteroPaletteKey = "";
    let solidPosBuf = new Float32Array(2400 * 3);
    let solidUvBuf = new Float32Array(2400 * 2);

    function getPteroPaletteCanvas() {
      const key = `${params.bodyColor}|${params.wingColor}|${params.eyeColor}`;
      if (pteroPaletteCanvas && pteroPaletteKey === key) return pteroPaletteCanvas;
      pteroPaletteKey = key;
      const bodyRgb = G ? G.hexToRgb01(params.bodyColor || "#e8843c") : [0.91, 0.52, 0.24];
      const wingRgb = G ? G.hexToRgb01(params.wingColor || "#9e3b52") : [0.62, 0.23, 0.32];
      const eyeRgb = G ? G.hexToRgb01(params.eyeColor || "#34f5c5") : [0.20, 0.96, 0.77];
      const rows = [
        bodyRgb,
        wingRgb,
        eyeRgb,
        [0.86, 0.97, 1.0]
      ];
      if (typeof document === "undefined" || typeof document.createElement !== "function") {
        pteroPaletteCanvas = { width: 64, height: 4, _h2Version: ++versionRef.v };
        return pteroPaletteCanvas;
      }
      const c = pteroPaletteCanvas && typeof pteroPaletteCanvas.getContext === "function"
        ? pteroPaletteCanvas
        : document.createElement("canvas");
      c.width = 64;
      c.height = 4;
      const ctx = c && typeof c.getContext === "function" ? c.getContext("2d") : null;
      if (!ctx) {
        c._h2Version = ++versionRef.v;
        pteroPaletteCanvas = c;
        return c;
      }
      const imgData = ctx.createImageData(64, 4);
      const d = imgData && imgData.data;
      if (d) {
        for (let r = 0; r < 4; r++) {
          const base = rows[r];
          for (let x = 0; x < 64; x++) {
            const shade = 0.45 + (x / 63.0) * 0.85;
            const idx = (r * 64 + x) * 4;
            d[idx] = clamp(Math.round(base[0] * 255 * shade), 0, 255);
            d[idx + 1] = clamp(Math.round(base[1] * 255 * shade), 0, 255);
            d[idx + 2] = clamp(Math.round(base[2] * 255 * shade), 0, 255);
            d[idx + 3] = 255;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      c._h2Version = ++versionRef.v;
      pteroPaletteCanvas = c;
      return c;
    }

    const SHARED_QUAD_UV = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
    SHARED_QUAD_UV._h2Version = 1;
    let lastSolidVertCount = -1;
    let fxSlotDirty = false;

    // --- Construction géométrique 3D de la Mouche-Ptérodactyle (Z-buffer solide -> passe devant les Sprites derrière elle !) ---
    function renderCreatureMesh() {
      if (!renderer || !G) return;
      const useSolid = typeof renderer.setSolidMesh === "function";
      // En vue FPV pure (hors mode Cam centrale ou Vue du dessus), masquer le corps pour ne pas boucher l'objectif
      const isTop = camera && typeof camera.isTopView === "function" && camera.isTopView();
      if (params.viewMode === "fpv" && params.flightMode !== "center" && !isTop && !(transition.active && transition.mode === "hold_sprite")) {
        if (useSolid) renderer.setSolidMesh(SLOT_BODY, null, null, 0, null, 0);
        else if (bodyEm) renderer.setDynamicMesh(SLOT_BODY, bodyEm.pos, bodyEm.col, 0, "scene");
        return;
      }

      const sc = clamp(Number(params.creatureScale) || 0.5, 0.35, 2.5) * 0.13;
      const bodyCol = G.hexToRgb01(params.bodyColor || "#e8843c");
      const wingCol = G.hexToRgb01(params.wingColor || "#9e3b52");
      const eyeCol = G.hexToRgb01(params.eyeColor || "#34f5c5");
      const palette = useSolid ? getPteroPaletteCanvas() : null;
      if (!useSolid && bodyEm) {
        bodyEm.reset();
        const st = G.normalizeStyle(params.renderStyle === "inherit" ? G.getGlobalStyle() : params.renderStyle);
        bodyEm.setStyle(st);
      }
      let sCount = 0;

      const fwd = forwardFromAngles(drone.yawDeg, drone.pitchDeg * 0.72);
      const right0 = G.vNorm(G.vCross(fwd, [0, 1, 0]));
      const up0 = G.vNorm(G.vCross(right0, fwd));
      const totalRollRad = ((drone.rollDeg + (drone.barrelRollTimer > 0 ? (1.0 - drone.barrelRollTimer / 0.95) * 360.0 : 0.0)) * Math.PI) / 180.0;
      const cr = Math.cos(totalRollRad);
      const sr = Math.sin(totalRollRad);
      const right = [
        right0[0] * cr + up0[0] * sr,
        right0[1] * cr + up0[1] * sr,
        right0[2] * cr + up0[2] * sr
      ];
      const up = [
        -right0[0] * sr + up0[0] * cr,
        -right0[1] * sr + up0[1] * cr,
        -right0[2] * sr + up0[2] * cr
      ];

      const P = (f, r, u) => [
        drone.pos[0] + (fwd[0] * f + right[0] * r + up[0] * u) * sc,
        drone.pos[1] + (fwd[1] * f + right[1] * r + up[1] * u) * sc,
        drone.pos[2] + (fwd[2] * f + right[2] * r + up[2] * u) * sc
      ];

      const pushSolidTri = (a, b, c, rowIdx, shade) => {
        if (sCount + 3 > 2400) return;
        const uCol = clamp((shade - 0.45) / 0.85, 0.02, 0.98);
        const vRow = (rowIdx + 0.5) / 4.0;
        const pts = [a, b, c];
        for (let k = 0; k < 3; k++) {
          const po = sCount * 3;
          const uo = sCount * 2;
          solidPosBuf[po] = pts[k][0];
          solidPosBuf[po + 1] = pts[k][1];
          solidPosBuf[po + 2] = pts[k][2];
          solidUvBuf[uo] = uCol;
          solidUvBuf[uo + 1] = vRow;
          sCount++;
        }
      };

      const triShaded = (a, b, c, rgb, shade, alpha, rowIdx) => {
        if (useSolid) {
          pushSolidTri(a, b, c, rowIdx, shade);
        } else if (bodyEm) {
          bodyEm.emitStyledTri(
            a, b, c, up,
            clamp(rgb[0] * shade, 0, 1),
            clamp(rgb[1] * shade, 0, 1),
            clamp(rgb[2] * shade, 0, 1),
            alpha
          );
        }
      };

      const emitSolidDisk = (center, axisU, axisV, radU, radV, segs, rowIdx, shade, fallbackRgb) => {
        if (!useSolid && bodyEm) {
          bodyEm.emitDisk(center, right, axisU, axisV, radU, radV, segs, fallbackRgb[0], fallbackRgb[1], fallbackRgb[2], 0.98);
          return;
        }
        let prev = null;
        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const ca = Math.cos(ang) * radU;
          const sa = Math.sin(ang) * radV;
          const pt = [
            center[0] + axisU[0] * ca + axisV[0] * sa,
            center[1] + axisU[1] * ca + axisV[1] * sa,
            center[2] + axisU[2] * ca + axisV[2] * sa
          ];
          if (prev) pushSolidTri(center, prev, pt, rowIdx, shade);
          prev = pt;
        }
      };

      // 1. Torse fuselé (ptérodactyle + thorax bombé de mouche)
      const nose = P(1.45, 0.0, 0.04);
      const neck = P(0.62, 0.0, 0.14);
      const backTop = P(-0.15, 0.0, 0.24);
      const belly = P(0.10, 0.0, -0.18);
      const hip = P(-0.78, 0.0, 0.02);
      const sideL = P(0.12, -0.26, 0.04);
      const sideR = P(0.12, 0.26, 0.04);

      triShaded(neck, sideL, backTop, bodyCol, 1.06, 1.0, 0);
      triShaded(neck, backTop, sideR, bodyCol, 0.96, 1.0, 0);
      triShaded(backTop, sideL, hip, bodyCol, 0.90, 1.0, 0);
      triShaded(backTop, hip, sideR, bodyCol, 0.84, 1.0, 0);
      triShaded(neck, belly, sideL, bodyCol, 0.74, 1.0, 0);
      triShaded(neck, sideR, belly, bodyCol, 0.74, 1.0, 0);
      triShaded(belly, hip, sideL, bodyCol, 0.68, 1.0, 0);
      triShaded(belly, sideR, hip, bodyCol, 0.68, 1.0, 0);

      // 2. Tête : bec effilé + grande crête occipitale de ptérodactyle !
      const headTop = P(0.86, 0.0, 0.28);
      const headL = P(0.82, -0.16, 0.10);
      const headR = P(0.82, 0.16, 0.10);
      const jaw = P(1.18, 0.0, -0.05);
      const crestTip = P(0.16, 0.0, 0.62);
      const crestMidL = P(0.55, -0.05, 0.36);
      const crestMidR = P(0.55, 0.05, 0.36);

      triShaded(nose, headL, headTop, bodyCol, 1.12, 1.0, 0);
      triShaded(nose, headTop, headR, bodyCol, 1.02, 1.0, 0);
      triShaded(nose, jaw, headL, bodyCol, 0.80, 1.0, 0);
      triShaded(nose, headR, jaw, bodyCol, 0.80, 1.0, 0);
      // Crête aérodynamique colorée
      triShaded(headTop, crestMidL, crestTip, wingCol, 1.18, 1.0, 1);
      triShaded(headTop, crestTip, crestMidR, wingCol, 1.08, 1.0, 1);
      triShaded(neck, crestTip, crestMidL, wingCol, 0.92, 1.0, 1);
      triShaded(neck, crestMidR, crestTip, wingCol, 0.92, 1.0, 1);

      // 3. Gros yeux globuleux à facettes irisés de mouche + petites antennes !
      for (let s = -1; s <= 1; s += 2) {
        const ec = P(0.92, s * 0.19, 0.17);
        emitSolidDisk(ec, fwd, up, 0.14 * sc, 0.12 * sc, 8, 2, 1.05, eyeCol);
        const hi = P(0.96, s * 0.23, 0.21);
        emitSolidDisk(hi, fwd, up, 0.055 * sc, 0.055 * sc, 6, 3, 1.25, [1.0, 0.92, 1.0]);
        // Petite antenne vibrante de mouche
        const antBase = P(1.04, s * 0.09, 0.22);
        const vib = Math.sin(drone.buzzPhase * 1.4 + s) * 0.05;
        const antTip = P(1.26, s * (0.18 + vib), 0.36);
        const antSide = P(1.12, s * 0.13, 0.26);
        triShaded(antBase, antTip, antSide, eyeCol, 1.1, 0.95, 2);
      }

      // 4. Grandes ailes delta membraneuses articulées de Ptérodactyle
      const flap = Math.sin(drone.wingPhase);
      const wristLift = flap * 0.46;
      const tipLift = flap * 0.88 - 0.12 * Math.cos(drone.wingPhase);
      for (let s = -1; s <= 1; s += 2) {
        const shFront = P(0.36, s * 0.22, 0.12);
        const shBack = P(-0.32, s * 0.18, 0.06);
        const wrist = P(0.32, s * 0.96, 0.18 + wristLift);
        const wingTip = P(-0.26, s * 1.88, 0.12 + tipLift);
        const trailMid = P(-0.46, s * 0.92, 0.04 + wristLift * 0.65);

        if (s > 0) {
          triShaded(shFront, wrist, trailMid, wingCol, 1.08, 0.96, 1);
          triShaded(shFront, trailMid, shBack, wingCol, 0.94, 0.96, 1);
          triShaded(wrist, wingTip, trailMid, wingCol, 1.16, 0.94, 1);
        } else {
          triShaded(shFront, trailMid, wrist, wingCol, 1.08, 0.96, 1);
          triShaded(shFront, shBack, trailMid, wingCol, 0.94, 0.96, 1);
          triShaded(wrist, trailMid, wingTip, wingCol, 1.16, 0.94, 1);
        }
      }

      // 5. Paire d'ailerons diaphanes rapides de Mouche (bourdonnement haute fréquence)
      const buzz = Math.sin(drone.buzzPhase) * 0.34;
      for (let s = -1; s <= 1; s += 2) {
        const bRoot = P(-0.18, s * 0.16, 0.18);
        const bOut = P(-0.56, s * 0.72, 0.36 + buzz * s);
        const bIn = P(-0.68, s * 0.36, 0.28 - buzz * s * 0.5);
        triShaded(bRoot, bOut, bIn, [0.76, 0.96, 1.0], 1.12, 0.54, 3);
      }

      // 6. Queue fine + gouvernail losange de Rhamphorhynchus
      const tailTip = P(-1.58, Math.sin(drone.wingPhase * 0.5) * 0.08, 0.05);
      const vaneL = P(-1.36, -0.17, 0.06);
      const vaneR = P(-1.36, 0.17, 0.06);
      const tailMid = P(-1.16, 0.0, 0.04);
      triShaded(hip, P(-0.82, -0.06, 0.04), tailMid, bodyCol, 0.88, 1.0, 0);
      triShaded(hip, tailMid, P(-0.82, 0.06, 0.04), bodyCol, 0.88, 1.0, 0);
      triShaded(tailMid, vaneL, tailTip, wingCol, 1.12, 0.98, 1);
      triShaded(tailMid, tailTip, vaneR, wingCol, 1.05, 0.98, 1);

      if (useSolid) {
        solidPosBuf._h2Version = ++versionRef.v;
        if (sCount !== lastSolidVertCount) {
          lastSolidVertCount = sCount;
          solidUvBuf._h2Version = ++versionRef.v;
        }
        renderer.setSolidMesh(SLOT_BODY, solidPosBuf, solidUvBuf, sCount, palette, 1.0, null, { cullFace: "none" });
      } else if (bodyEm) {
        renderer.setDynamicMesh(SLOT_BODY, bodyEm.pos, bodyEm.col, bodyEm.getCount(), "scene");
      }
    }

    function renderFxAndSprites(dt, nowSec) {
      if (!renderer || !G) return;

      // 1. Ondes d'interaction 3D (bursts) — n'upload rien quand aucun burst n'est actif
      if (fxEm && (bursts.length > 0 || fxSlotDirty)) {
        fxEm.reset();
        fxEm.setStyle("fill");
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.age += dt;
          if (b.age >= b.maxAge) {
            bursts.splice(i, 1);
            continue;
          }
          const t = b.age / b.maxAge;
          const rIn = 0.05 + t * 0.38;
          const rOut = rIn + 0.022 * (1.0 - t * 0.5);
          const tang = G.buildAnyTangent(b.normal);
          const bitang = G.vNorm(G.vCross(b.normal, tang));
          fxEm.emitRing(b.pos, b.normal, tang, bitang, rIn, rOut, 18, b.rgb[0], b.rgb[1], b.rgb[2], (1.0 - t) * 0.88);
        }
        const fxCnt = fxEm.getCount();
        renderer.setDynamicMesh(SLOT_FX, fxEm.pos, fxEm.col, fxCnt, "scene");
        fxSlotDirty = fxCnt > 0;
      }

      // 2. Sprites 3D avec "tendance face caméra" (0 allocation TypedArray, 0 re-upload texture GPU en vol !)
      if (typeof renderer.setDynamicTexturedQuad !== "function") return;
      if (!params.showSprites) {
        for (let i = 0; i < sprites.length; i++) {
          renderer.setDynamicTexturedQuad(sprites[i].slotId, null, null, 0, null, 0, "scene");
        }
        return;
      }

      const camPose = camera && typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : { position: drone.camEye };
      const eye = camPose.position || [0, 0.6, 0];
      const camDir = camPose && Array.isArray(camPose.direction) ? camPose.direction : null;
      const globalTendency = clamp(Number(params.cameraTendency) ?? 0.76, 0.0, 1.0);
      const damp = clamp(1.0 - Math.exp(-6.5 * dt), 0.0, 1.0);

      // Sur mobile : budget strict d'au plus 1 sprite animé redessiné par frame (celui le plus en retard)
      let mobileAnimWinnerIdx = -1;
      if (IS_MOBILE) {
        let worstOverdue = -1;
        for (let i = 0; i < sprites.length; i++) {
          const sp = sprites[i];
          if (!sp.animatedCanvas || !sp._canvas) continue;
          const isFocused = transition.active && transition.spriteId === sp.id;
          if (sp._lastFocused !== isFocused) continue;
          const inFront = camDir
            ? ((sp.pos[0] - eye[0]) * camDir[0] + (sp.pos[1] - eye[1]) * camDir[1] + (sp.pos[2] - eye[2]) * camDir[2]) > -0.25
            : true;
          if (!inFront) continue;
          const rawFps = Math.max(4, Number(sp.animFps) || 24);
          const effFps = Math.min(rawFps, 12);
          const minStep = 1.0 / effFps;
          const overdue = (nowSec - (typeof sp.lastCanvasAt === "number" ? sp.lastCanvasAt : -10)) - minStep;
          if (overdue >= 0 && overdue > worstOverdue) {
            worstOverdue = overdue;
            mobileAnimWinnerIdx = i;
          }
        }
      }

      for (let i = 0; i < sprites.length; i++) {
        const sp = sprites[i];
        if (sp.excitedTimer > 0) sp.excitedTimer = Math.max(0, sp.excitedTimer - dt);

        const toCam = G.vNorm([eye[0] - sp.pos[0], eye[1] - sp.pos[1], eye[2] - sp.pos[2]]);
        const rest = G.vNorm(sp.restNormal);
        const tend = clamp(typeof sp.tendency === "number" ? sp.tendency * (globalTendency / 0.76) : globalTendency, 0.0, 1.0);
        // Mélange entre l'orientation naturelle dans la salle et la visée caméra (tendance face caméra !)
        const desiredN = sp.upright
          ? G.vNorm([
              lerp(rest[0], toCam[0], tend),
              0.0,
              lerp(rest[2], toCam[2], tend)
            ])
          : G.vNorm([
              lerp(rest[0], toCam[0], tend),
              lerp(rest[1], toCam[1] * 0.68, tend), // garde une légère verticalité architecturale naturelle
              lerp(rest[2], toCam[2], tend)
            ]);
        sp.curNormal = G.vNorm([
          lerp(sp.curNormal[0], desiredN[0], damp),
          sp.upright ? 0.0 : lerp(sp.curNormal[1], desiredN[1], damp),
          lerp(sp.curNormal[2], desiredN[2], damp)
        ]);

        const upRef = Math.abs(sp.curNormal[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
        const right = G.vNorm(G.vCross(upRef, sp.curNormal));
        const up = G.vNorm(G.vCross(sp.curNormal, right));

        const bobY = sp.grounded ? 0.0 : Math.sin(nowSec * 1.9 + sp.pulseOffset) * (sp.upright ? 0.004 : 0.018);
        const breathe = sp.clickable ? (1.0 + 0.035 * Math.sin(nowSec * 2.4 + sp.pulseOffset)) : 1.0;
        const exciteScale = sp.excitedTimer > 0 ? (1.0 + 0.18 * Math.sin(sp.excitedTimer * 14.0)) : 1.0;
        const half = sp.size * breathe * exciteScale;
        const cx = sp.pos[0];
        const cy = sp.pos[1] + bobY;
        const cz = sp.pos[2];

        const rx = right[0] * half, ry = right[1] * half, rz = right[2] * half;
        const ux = up[0] * half, uy = up[1] * half, uz = up[2] * half;
        const p0x = cx - rx + ux, p0y = cy - ry + uy, p0z = cz - rz + uz;
        const p1x = cx + rx + ux, p1y = cy + ry + uy, p1z = cz + rz + uz;
        const p2x = cx + rx - ux, p2y = cy + ry - uy, p2z = cz + rz - uz;
        const p3x = cx - rx - ux, p3y = cy - ry - uy, p3z = cz - rz - uz;

        if (!sp._posBuf) sp._posBuf = new Float32Array(18);
        const pb = sp._posBuf;
        pb[0] = p0x; pb[1] = p0y; pb[2] = p0z;
        pb[3] = p1x; pb[4] = p1y; pb[5] = p1z;
        pb[6] = p2x; pb[7] = p2y; pb[8] = p2z;
        pb[9] = p0x; pb[10] = p0y; pb[11] = p0z;
        pb[12] = p2x; pb[13] = p2y; pb[14] = p2z;
        pb[15] = p3x; pb[16] = p3y; pb[17] = p3z;

        const isFocused = transition.active && transition.spriteId === sp.id;
        const camDist = Math.hypot(sp.pos[0] - eye[0], sp.pos[1] - eye[1], sp.pos[2] - eye[2]);
        const fadeStart = Math.max(0.55, sp.size * 3.0);
        const fadeEnd = Math.max(0.24, sp.size * 1.25);
        const proxAlpha = isFocused ? 1.0 : clamp((camDist - fadeEnd) / Math.max(0.05, fadeStart - fadeEnd), 0.0, 1.0);
        if (proxAlpha < 0.02) {
          renderer.setDynamicTexturedQuad(sp.slotId, null, null, 0, null, 0, "scene");
          continue;
        }
        // Dessiner la texture 2D une seule fois (ou à cadence animFps pour les sprites animés visibles)
        if (!sp._canvas || sp._lastFocused !== isFocused) {
          sp._lastFocused = isFocused;
          sp.lastCanvasAt = nowSec;
          createSpriteCanvas(sp, sp.animatedCanvas ? (nowSec + sp.pulseOffset) : sp.pulseOffset, isFocused, versionRef);
        } else if (sp.animatedCanvas) {
          if (IS_MOBILE) {
            if (i === mobileAnimWinnerIdx) {
              sp.lastCanvasAt = nowSec;
              createSpriteCanvas(sp, nowSec + sp.pulseOffset, isFocused, versionRef);
            }
          } else {
            const inFront = camDir
              ? ((sp.pos[0] - eye[0]) * camDir[0] + (sp.pos[1] - eye[1]) * camDir[1] + (sp.pos[2] - eye[2]) * camDir[2]) > -0.25
              : true;
            const minStep = 1.0 / Math.max(4, Number(sp.animFps) || 24);
            if (inFront && (nowSec - (typeof sp.lastCanvasAt === "number" ? sp.lastCanvasAt : -10)) >= minStep) {
              sp.lastCanvasAt = nowSec;
              createSpriteCanvas(sp, nowSec + sp.pulseOffset, isFocused, versionRef);
            }
          }
        }

        renderer.setDynamicTexturedQuad(
          sp.slotId,
          pb,
          SHARED_QUAD_UV,
          6,
          sp._canvas,
          (sp.clickable ? 0.98 : 0.82) * proxAlpha,
          "scene"
        );
      }
    }

    let accumTime = 0.0;

    function step(dt) {
      const safeDt = clamp(Number(dt) || 0.016, 0.0005, 0.1);
      accumTime += safeDt;

      if (!params.enabled) {
        if (wasEnabled) {
          wasEnabled = false;
          clearGpuSlots(persistentSprites);
          releaseCameraOverride();
          showStickHud(0, 0, 0, 0);
          setReturnPillVisible(false);
          syncAlienMenuUi();
        }
        if (persistentSprites && params.showSprites) {
          renderFxAndSprites(safeDt, accumTime);
        }
        return;
      }

      if (!wasEnabled) {
        wasEnabled = true;
        ensureDomUi();
        ensureHarmonizedArchiDefault();
        syncAlienMenuUi();
      }

      // Si un mini-jeu lancé par un sprite vient d'être refermé -> raccord caméra retour vers le vol !
      if (transition.waitingMiniGameClose) {
        const mgOpen = Boolean(window.H2MiniGameHost && typeof window.H2MiniGameHost.isAnyActive === "function" && window.H2MiniGameHost.isAnyActive());
        if (!mgOpen) {
          if (transition.autoEnabledMiniGameId && window.H2Registry && typeof window.H2Registry.setModuleEnabled === "function") {
            window.H2Registry.setModuleEnabled(transition.autoEnabledMiniGameId, false);
            transition.autoEnabledMiniGameId = "";
          }
          beginReturnToFlight();
        }
      }
      if (transition.waitingCustomModalClose) {
        const pmEl = (typeof document !== "undefined" && typeof document.getElementById === "function")
          ? document.getElementById("h2-fm-paper-modal")
          : null;
        const pmOpen = Boolean(pmEl && pmEl.classList && pmEl.classList.contains("visible"));
        if (!pmOpen) {
          transition.waitingCustomModalClose = false;
          beginReturnToFlight();
        }
      }

      const spdMul = SPEED_TIERS[params.speedTier] || Number(params.speed) || 0.92;
      if (drone.barrelRollTimer > 0) {
        drone.barrelRollTimer = Math.max(0.0, drone.barrelRollTimer - safeDt);
      }

      // --- 1. Mise à jour du vol de la Mouche-Ptérodactyle ---
      if (!transition.active) {
        // Clavier Studio (ZQSD / Flèches / E / C)
        if (pressedKeys.size > 0) {
          const fwdK = (pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp") ? 1 : 0) -
            (pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown") ? 1 : 0);
          const turnK = (pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft") ? 1 : 0) -
            (pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight") ? 1 : 0);
          const upK = (pressedKeys.has("KeyE") ? 1 : 0) - (pressedKeys.has("KeyC") ? 1 : 0);
          drone.targetYawDeg += turnK * 95.0 * safeDt;
          const dir3 = forwardFromAngles(drone.yawDeg, drone.pitchDeg);
          drone.vel[0] += dir3[0] * fwdK * spdMul * 3.4 * safeDt;
          drone.vel[1] += (dir3[1] * fwdK + upK * 0.85) * spdMul * 3.0 * safeDt;
          drone.vel[2] += dir3[2] * fwdK * spdMul * 3.4 * safeDt;
          if (turnK !== 0) drone.targetRollDeg = clamp(turnK * 22.0, -30.0, 30.0);
        }

        if (params.flightMode === "fps_stick_alt" && pointerState.active) {
          const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
          const heldLongEnough = pointerState.moved || (nowMs - pointerState.startTime >= 160);
          if (heldLongEnough) {
            const dx = pointerState.currX - pointerState.startX;
            const dy = pointerState.currY - pointerState.startY;
            showStickHud(pointerState.startX, pointerState.startY, dx, dy);
            const sv = computeStickVector(dx, dy);
            const pitchInput = params.invertPitch ? -sv.y : sv.y;

            // Gauche/Droite = Yaw + roulis ; Haut/Bas = Pitch + Altitude Y uniquement (sensibilité progressive selon la distance au centre)
            drone.targetYawDeg -= sv.x * 114.0 * safeDt;
            drone.targetRollDeg = clamp(-sv.x * 26.0, -32.0, 32.0);
            if (Math.abs(pitchInput) > 0.02) {
              drone.targetPitchDeg = clamp(drone.targetPitchDeg + pitchInput * 78.0 * safeDt, -68.0, 68.0);
              drone.vel[1] += pitchInput * spdMul * 2.2 * safeDt;
            }
            // Avancée constante à 1 doigt ; à 2 doigts : neutre/resserrer = marche arrière (jusqu'à -1.45), écarter = accélération avant (jusqu'à +1.90) !
            const horizFwd = forwardFromAngles(drone.yawDeg, 0.0);
            const throttle = getTwoFingerThrottleFactor();
            const cruise = spdMul * throttle;
            drone.vel[0] = lerp(drone.vel[0], horizFwd[0] * cruise, safeDt * 4.5);
            drone.vel[2] = lerp(drone.vel[2], horizFwd[2] * cruise, safeDt * 4.5);
          }
        } else if (params.flightMode === "glide_steer") {
          const dir3 = forwardFromAngles(drone.yawDeg, drone.pitchDeg);
          const cruise = spdMul * 0.62;
          drone.vel[0] = lerp(drone.vel[0], dir3[0] * cruise, safeDt * 3.2);
          drone.vel[1] = lerp(drone.vel[1], dir3[1] * cruise, safeDt * 3.2);
          drone.vel[2] = lerp(drone.vel[2], dir3[2] * cruise, safeDt * 3.2);
          // Rebond doux du cap quand on approche d'un mur en vol plané continu
          const b = getRoomBounds();
          const aheadX = drone.pos[0] + dir3[0] * 0.48;
          const aheadZ = drone.pos[2] + dir3[2] * 0.48;
          if (aheadX < b.minX || aheadX > b.maxX || aheadZ < b.minZ || aheadZ > b.maxZ) {
            const toCenterYaw = Math.atan2(drone.pos[0], drone.pos[2]) * (180.0 / Math.PI);
            drone.targetYawDeg = lerpAngleDeg(drone.targetYawDeg, toCenterYaw, safeDt * 2.4);
          }
          const roofLim = computeRoofY(drone.pos[0], config && config.room) - 0.34;
          if (drone.pos[1] > roofLim && drone.targetPitchDeg > -6) {
            drone.targetPitchDeg = lerp(drone.targetPitchDeg, -14.0, safeDt * 3.0);
          } else if (drone.pos[1] < 0.32 && drone.targetPitchDeg < 6) {
            drone.targetPitchDeg = lerp(drone.targetPitchDeg, 14.0, safeDt * 3.0);
          }
        } else if (params.flightMode === "look_tap_fly" && drone.tapFlyTarget) {
          const tgt = drone.tapFlyTarget;
          const dx = tgt.pos[0] - drone.pos[0];
          const dy = tgt.pos[1] - drone.pos[1];
          const dz = tgt.pos[2] - drone.pos[2];
          const dist = Math.hypot(dx, dy, dz);
          if (dist < 0.04) {
            drone.tapFlyTarget = null;
          } else {
            const pull = clamp(safeDt * 3.4 * spdMul, 0.0, 0.35);
            drone.pos[0] += dx * pull;
            drone.pos[1] += dy * pull;
            drone.pos[2] += dz * pull;
            if (!pointerState.active) {
              drone.targetYawDeg = lerpAngleDeg(drone.targetYawDeg, tgt.yawDeg, safeDt * 4.2);
              drone.targetPitchDeg = lerp(drone.targetPitchDeg, tgt.pitchDeg, safeDt * 4.2);
            }
          }
        } else if (params.flightMode === "auto_roam" || params.flightMode === "center") {
          drone.roamTimer -= safeDt;
          const wp = drone.roamWaypoint;
          const dx = wp[0] - drone.pos[0];
          const dy = wp[1] - drone.pos[1];
          const dz = wp[2] - drone.pos[2];
          const dist = Math.hypot(dx, dy, dz);
          if (dist < 0.24 || drone.roamTimer <= 0) {
            drone.roamWaypoint = pickNextRoamWaypoint(accumTime);
            drone.roamTimer = 4.5;
          } else {
            const inv = 1.0 / Math.max(1e-4, dist);
            const roamSpd = spdMul * 0.56;
            drone.vel[0] = lerp(drone.vel[0], dx * inv * roamSpd, safeDt * 2.2);
            drone.vel[1] = lerp(drone.vel[1], dy * inv * roamSpd, safeDt * 2.2);
            drone.vel[2] = lerp(drone.vel[2], dz * inv * roamSpd, safeDt * 2.2);
            if (drone.manualLookHold > 0) {
              drone.manualLookHold = Math.max(0, drone.manualLookHold - safeDt);
            } else {
              const ang = anglesFromDir([dx * inv, dy * inv, dz * inv]);
              const prevYaw = drone.targetYawDeg;
              drone.targetYawDeg = lerpAngleDeg(drone.targetYawDeg, ang.yawDeg, safeDt * 2.4);
              drone.targetPitchDeg = lerp(drone.targetPitchDeg, clamp(ang.pitchDeg * 0.7, -38, 38), safeDt * 2.4);
              drone.targetRollDeg = clamp(wrapAngleDeg(drone.targetYawDeg - prevYaw) * 4.5, -26, 26);
            }
          }
        }

        // Amortissement inertiel & coussin anti-murs
        applyWallCushionForce(drone.pos, drone.vel, safeDt);
        const dragDamp = Math.exp(-3.8 * safeDt);
        drone.vel[0] *= dragDamp;
        drone.vel[1] *= dragDamp;
        drone.vel[2] *= dragDamp;

        drone.pos[0] += drone.vel[0] * safeDt;
        drone.pos[1] += drone.vel[1] * safeDt;
        drone.pos[2] += drone.vel[2] * safeDt;
        // Légère flottaison vivante de mouche-ptérodactyle en vol stationnaire
        drone.pos[1] += Math.sin(accumTime * 3.4) * 0.0007;
        drone.pos = clampDronePos(drone.pos);

        if (!pointerState.active && pressedKeys.size === 0 && params.flightMode !== "auto_roam") {
          drone.targetRollDeg = lerp(drone.targetRollDeg, 0.0, safeDt * 6.0);
        }
        const angAlpha = clamp(1.0 - Math.exp(-10.0 * safeDt), 0.0, 1.0);
        drone.yawDeg = lerpAngleDeg(drone.yawDeg, drone.targetYawDeg, angAlpha);
        drone.pitchDeg = lerp(drone.pitchDeg, drone.targetPitchDeg, angAlpha);
        drone.rollDeg = lerp(drone.rollDeg, drone.targetRollDeg, angAlpha);
      }

      // --- 2. Pilotage Caméra & Raccords en Transition (vol courbé ultra-fluide du Ptéromouche jusqu'au Sprite) ---
      const portalLocked = Boolean(
        typeof window !== "undefined" &&
        window.H2Studio &&
        window.H2Studio.choirPortal &&
        typeof window.H2Studio.choirPortal.isTransitioning === "function" &&
        window.H2Studio.choirPortal.isTransitioning()
      );
      if (portalLocked) {
        // Ne pas écraser la caméra pendant la transition du portail chorale
      } else if (transition.active) {
        transition.elapsed += safeDt;
        const rawT = clamp(transition.elapsed / Math.max(0.05, transition.duration), 0.0, 1.0);
        const eT = easeSmootherStep(rawT);
        const midBell = Math.sin(Math.PI * eT);

        if (transition.mode === "to_sprite" || transition.mode === "return_flight") {
          const prevPos = drone.pos.slice(0, 3);
          const nextPos = evalQuadBezier(transition.fromDronePos, transition.ctrlDronePos, transition.toDronePos, eT);
          drone.pos = clampDronePos(nextPos);
          const invDt = 1.0 / Math.max(0.004, safeDt);
          const vx = (drone.pos[0] - prevPos[0]) * invDt;
          const vy = (drone.pos[1] - prevPos[1]) * invDt;
          const vz = (drone.pos[2] - prevPos[2]) * invDt;
          drone.vel[0] = vx;
          drone.vel[1] = vy;
          drone.vel[2] = vz;

          // Orientation paramétrique C2 sans à-coup ni demi-tour brusque :
          // - En aller (to_sprite) : suit doucement la tangente au milieu puis se cale face au sprite
          // - En retour (return_flight) : glisse en douceur de l'orientation sprite vers l'orientation de vol (sans retourner à 180°)
          const baseYaw = lerpAngleDeg(transition.fromDroneYaw, transition.toDroneYaw, eT);
          const basePitch = lerp(transition.fromDronePitch, transition.toDronePitch, eT);
          let desiredYaw = baseYaw;
          let desiredPitch = basePitch;
          const moveSpd = Math.hypot(vx, vy, vz);
          if (transition.mode === "to_sprite" && moveSpd > 0.08) {
            const tangentAng = anglesFromDir([vx / moveSpd, vy / moveSpd, vz / moveSpd]);
            const tangentBlend = midBell * 0.55;
            desiredYaw = lerpAngleDeg(baseYaw, tangentAng.yawDeg, tangentBlend);
            desiredPitch = lerp(basePitch, clamp(tangentAng.pitchDeg, -36.0, 36.0), tangentBlend);
          }
          const yawDeltaTotal = wrapAngleDeg(transition.toDroneYaw - transition.fromDroneYaw);
          const bankRoll = clamp(-yawDeltaTotal * 0.28, -20.0, 20.0) * midBell;
          const desiredRoll = lerp(transition.fromDroneRoll, 0.0, eT) + bankRoll;
          drone.yawDeg = drone.targetYawDeg = desiredYaw;
          drone.pitchDeg = drone.targetPitchDeg = desiredPitch;
          drone.rollDeg = drone.targetRollDeg = desiredRoll;
        } else if (transition.mode === "hold_sprite") {
          // Vol stationnaire vivant juste devant le sprite (fondu progressif pour zéro saut à l'arrivée)
          transition.holdElapsed += safeDt;
          const hoverFade = easeSmootherStep(clamp(transition.holdElapsed / 0.55, 0.0, 1.0));
          drone.pos = clampDronePos([
            transition.toDronePos[0] + Math.sin(transition.holdElapsed * 1.9) * 0.009 * hoverFade,
            transition.toDronePos[1] + Math.sin(transition.holdElapsed * 2.8) * 0.013 * hoverFade,
            transition.toDronePos[2]
          ]);
          drone.vel[0] = 0.0;
          drone.vel[1] = 0.0;
          drone.vel[2] = 0.0;
          drone.yawDeg = drone.targetYawDeg = transition.toDroneYaw;
          drone.pitchDeg = drone.targetPitchDeg = transition.toDronePitch;
          drone.rollDeg = drone.targetRollDeg = Math.sin(transition.holdElapsed * 1.9) * 2.5 * hoverFade;
        }

        const curEye = transition.mode === "hold_sprite"
          ? transition.toEye.slice(0, 3)
          : evalQuadBezier(transition.fromEye, transition.ctrlEye, transition.toEye, eT);
        const curDir = transition.mode === "hold_sprite"
          ? transition.toDir.slice(0, 3)
          : slerpDir(transition.fromDir, transition.toDir, eT);
        const rawCurUp = transition.mode === "hold_sprite"
          ? (transition.toUp || [0, 1, 0]).slice(0, 3)
          : slerpDir(transition.fromUp || [0, 1, 0], transition.toUp || [0, 1, 0], eT);
        let curUp = [0.0, 1.0, 0.0];
        if (G && typeof G.projectToPlane === "function") {
          const projUp = G.projectToPlane(rawCurUp, curDir);
          curUp = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? G.vNorm(projUp) : [0.0, 1.0, 0.0];
        }
        const nextFov = transition.mode === "hold_sprite"
          ? transition.toFov
          : lerp(transition.fromFov, transition.toFov, eT);
        if (camera) {
          camera.fov = camera.targetFov = nextFov;
          camera._poseOverride = {
            _owner: "mouchePterodactyle",
            position: curEye,
            direction: curDir,
            up: curUp
          };
        }

        if (rawT >= 1.0) {
          if (transition.mode === "to_sprite") {
            drone.pos = transition.toDronePos.slice(0, 3);
            drone.yawDeg = drone.targetYawDeg = transition.toDroneYaw;
            drone.pitchDeg = drone.targetPitchDeg = transition.toDronePitch;
            drone.rollDeg = drone.targetRollDeg = 0.0;
            transition.mode = "hold_sprite";
            transition.holdElapsed = 0.0;
            const sp = sprites.find((item) => item.id === transition.spriteId);
            executeSpriteAction(sp);
          } else if (transition.mode === "return_flight") {
            drone.pos = transition.toDronePos.slice(0, 3);
            drone.yawDeg = drone.targetYawDeg = transition.toDroneYaw;
            drone.pitchDeg = drone.targetPitchDeg = transition.toDronePitch;
            drone.rollDeg = drone.targetRollDeg = 0.0;
            drone.vel[0] = 0.0;
            drone.vel[1] = 0.0;
            drone.vel[2] = 0.0;
            drone.camEye = curEye.slice(0, 3);
            drone.camDir = curDir.slice(0, 3);
            drone.camUp = curUp.slice(0, 3);
            if (camera && params.flightMode === "center") {
              const angC = anglesFromDir(curDir);
              if (Array.isArray(camera.position)) {
                camera.position[0] = curEye[0]; camera.position[1] = curEye[1]; camera.position[2] = curEye[2];
              }
              if (Array.isArray(camera.pivot)) {
                camera.pivot[0] = curEye[0]; camera.pivot[1] = curEye[1]; camera.pivot[2] = curEye[2];
              }
              if (Array.isArray(camera.targetPivot)) {
                camera.targetPivot[0] = curEye[0]; camera.targetPivot[1] = curEye[1]; camera.targetPivot[2] = curEye[2];
              }
              camera.orbitDistance = 0.0;
              camera.targetOrbitDistance = 0.0;
              camera.yawDeg = camera.targetYawDeg = angC.yawDeg;
              camera.pitchDeg = camera.targetPitchDeg = angC.pitchDeg;
              camera.fov = camera.targetFov = nextFov;
              releaseCameraOverride();
            }
            transition.active = false;
            transition.mode = "none";
          }
        }
      } else if (camera && camModeTransition.active) {
        camModeTransition.elapsed += safeDt;
        const rawT = clamp(camModeTransition.elapsed / Math.max(0.05, camModeTransition.duration), 0.0, 1.0);
        const eT = easeSmootherStep(rawT);
        let dstPose;
        let dstFov;
        if (params.flightMode === "center") {
          const cPos = getSceneCenterPos();
          const toDr = [drone.pos[0] - cPos[0], drone.pos[1] - cPos[1], drone.pos[2] - cPos[2]];
          dstPose = {
            eye: cPos,
            dir: Math.hypot(toDr[0], toDr[1], toDr[2]) > 1e-4 ? (G ? G.vNorm(toDr) : toDr) : [0.0, 0.0, -1.0],
            up: [0.0, 1.0, 0.0]
          };
          dstFov = 64.0;
        } else {
          dstPose = computeFlightCameraPose(safeDt, true);
          dstFov = params.viewMode === "fpv" ? 82.0 : 75.0;
        }
        const rawCtrl = [
          (camModeTransition.fromEye[0] + dstPose.eye[0]) * 0.5,
          (camModeTransition.fromEye[1] + dstPose.eye[1]) * 0.5 + 0.05,
          (camModeTransition.fromEye[2] + dstPose.eye[2]) * 0.5
        ];
        const ctrlEye = clampDronePos(rawCtrl);
        const curEye = evalQuadBezier(camModeTransition.fromEye, ctrlEye, dstPose.eye, eT);
        const curDir = slerpDir(camModeTransition.fromDir, dstPose.dir, eT);
        const curUpRaw = slerpDir(camModeTransition.fromUp, dstPose.up || [0, 1, 0], eT);
        let curUp = [0.0, 1.0, 0.0];
        if (G && typeof G.projectToPlane === "function") {
          const projUp = G.projectToPlane(curUpRaw, curDir);
          curUp = Math.hypot(projUp[0], projUp[1], projUp[2]) > 1e-4 ? G.vNorm(projUp) : [0.0, 1.0, 0.0];
        }
        const nextFov = lerp(camModeTransition.fromFov, dstFov, eT);
        drone.camEye[0] = curEye[0];
        drone.camEye[1] = curEye[1];
        drone.camEye[2] = curEye[2];
        drone.camDir[0] = curDir[0];
        drone.camDir[1] = curDir[1];
        drone.camDir[2] = curDir[2];
        camera.fov = camera.targetFov = nextFov;
        camera._poseOverride = {
          _owner: "mouchePterodactyle",
          position: curEye,
          direction: curDir,
          up: curUp
        };
        if (rawT >= 1.0) {
          camModeTransition.active = false;
          if (params.flightMode === "center") {
            const angC = anglesFromDir(dstPose.dir);
            if (Array.isArray(camera.position)) {
              camera.position[0] = dstPose.eye[0]; camera.position[1] = dstPose.eye[1]; camera.position[2] = dstPose.eye[2];
            }
            if (Array.isArray(camera.pivot)) {
              camera.pivot[0] = dstPose.eye[0]; camera.pivot[1] = dstPose.eye[1]; camera.pivot[2] = dstPose.eye[2];
            }
            if (Array.isArray(camera.targetPivot)) {
              camera.targetPivot[0] = dstPose.eye[0]; camera.targetPivot[1] = dstPose.eye[1]; camera.targetPivot[2] = dstPose.eye[2];
            }
            camera.orbitDistance = 0.0;
            camera.targetOrbitDistance = 0.0;
            camera.yawDeg = camera.targetYawDeg = angC.yawDeg;
            camera.pitchDeg = camera.targetPitchDeg = angC.pitchDeg;
            camera.fov = camera.targetFov = dstFov;
            releaseCameraOverride();
          }
        }
      } else if (camera) {
        if (params.flightMode === "center") {
          releaseCameraOverride();
          const cPos = getSceneCenterPos();
          const toDr = [drone.pos[0] - cPos[0], drone.pos[1] - cPos[1], drone.pos[2] - cPos[2]];
          if (Math.hypot(toDr[0], toDr[1], toDr[2]) > 1e-4) {
            const angC = anglesFromDir(G ? G.vNorm(toDr) : toDr);
            const curTY = Number(camera.targetYawDeg ?? camera.yawDeg ?? 0);
            const dy = wrapAngleDeg(angC.yawDeg - curTY);
            const aC = clamp(1.0 - Math.exp(-5.0 * safeDt), 0.0, 1.0);
            camera.targetYawDeg = curTY + dy * aC;
            camera.targetPitchDeg = lerp(Number(camera.targetPitchDeg ?? camera.pitchDeg ?? 0), clamp(angC.pitchDeg, -82.0, 82.0), aC);
          }
        } else if (!camera.isTopView || !camera.isTopView()) {
          const pose = computeFlightCameraPose(safeDt, false);
          camera._poseOverride = {
            _owner: "mouchePterodactyle",
            position: pose.eye,
            direction: pose.dir,
            up: pose.up
          };
        }
      }

      // Animation des ailes (battement plus rapide quand la créature monte ou accélère, y compris en vol de transition)
      const speedMag = Math.hypot(drone.vel[0], drone.vel[1], drone.vel[2]);
      const climbBoost = Math.max(0.0, drone.vel[1]) * 5.0;
      drone.wingPhase += safeDt * (6.2 + speedMag * 8.5 + climbBoost);
      drone.buzzPhase += safeDt * 46.0;

      // --- 3. Rendu 3D Créature + FX + Sprites à tendance face caméra ---
      renderCreatureMesh();
      renderFxAndSprites(safeDt, accumTime);
    }

    function setEnabled(flag) {
      const next = Boolean(flag);
      if (params.enabled === next) return;
      params.enabled = next;
      persistConfig();
      if (next) {
        ensureDomUi();
        ensureHarmonizedArchiDefault();
      } else {
        clearGpuSlots(persistentSprites);
        releaseCameraOverride();
        showStickHud(0, 0, 0, 0);
        setReturnPillVisible(false);
      }
      syncAlienMenuUi();
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify();
      }
    }

    function setParam(key, value) {
      if (key === "enabled") {
        setEnabled(value);
        return;
      }
      if (key === "flightMode") {
        const s = String(value || "fps_stick_alt");
        if (FLIGHT_MODES.indexOf(s) >= 0) {
          params.flightMode = s;
          drone.tapFlyTarget = null;
          if (transition.active && transition.mode === "hold_sprite") {
            beginReturnToFlight();
          }
          if (s === "center" && !camModeTransition.active) {
            releaseCameraOverride();
            if (camera && typeof camera.reset === "function") camera.reset();
          }
        }
      } else if (key === "viewMode") {
        const s = String(value || "tps");
        if (VIEW_MODES.indexOf(s) >= 0) params.viewMode = s;
      } else if (key === "speedTier") {
        const s = String(value || "normal");
        if (SPEED_TIERS[s]) {
          params.speedTier = s;
          params.speed = SPEED_TIERS[s];
        }
      } else if (key === "speed") {
        params.speed = clamp(value, 0.2, 3.0);
      } else if (key === "stickSensitivity") {
        params.stickSensitivity = clamp(value, 0.3, 3.0);
        saveStickPrefs();
      } else if (key === "stickRadiusPx") {
        params.stickRadiusPx = clamp(value, 36, 150);
        saveStickPrefs();
      } else if (key === "stickCurve") {
        params.stickCurve = clamp(value, 1.0, 3.0);
        saveStickPrefs();
      } else if (key === "creatureScale") {
        params.creatureScale = clamp(value, 0.35, 2.5);
      } else if (key === "cameraTendency") {
        params.cameraTendency = clamp(value, 0.0, 1.0);
      } else if (key === "transitionDuration") {
        params.transitionDuration = clamp(value, 0.25, 2.5);
      } else if (key === "invertPitch" || key === "wallCushion" || key === "autoArchiDetails" || key === "showSprites" || key === "soundEnabled") {
        params[key] = Boolean(value);
        if (key === "autoArchiDetails" && params.autoArchiDetails) {
          ensureHarmonizedArchiDefault();
        }
      } else if (key === "miniGameId" || key === "bodyColor" || key === "wingColor" || key === "eyeColor" || key === "renderStyle") {
        params[key] = String(value || "");
      }
      persistConfig();
      syncAlienMenuUi();
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify();
      }
    }

    function addSprite(spec) {
      if (!spec || typeof spec !== "object") return null;
      if (spec.id) {
        const existing = sprites.find((item) => item.id === spec.id);
        if (existing) {
          let visualDirty = false;
          if (spec.title && spec.title !== existing.title) { existing.title = spec.title; visualDirty = true; }
          if (spec.subtitle !== undefined && spec.subtitle !== existing.subtitle) { existing.subtitle = spec.subtitle; visualDirty = true; }
          if (spec.icon && spec.icon !== existing.icon) { existing.icon = spec.icon; visualDirty = true; }
          if (spec.kind && spec.kind !== existing.kind) { existing.kind = spec.kind; visualDirty = true; }
          if (spec.actionType) existing.actionType = spec.actionType;
          const nextClickable = spec.clickable !== false;
          if (nextClickable !== existing.clickable) { existing.clickable = nextClickable; visualDirty = true; }
          if (typeof spec.miniGameId === "string") existing.miniGameId = spec.miniGameId;
          if (Array.isArray(spec.palette)) {
            const prevPal = Array.isArray(existing.palette) ? existing.palette.join("|") : "";
            const nextPal = spec.palette.join("|");
            if (prevPal !== nextPal) { existing.palette = spec.palette.slice(); visualDirty = true; }
          }
          if (Array.isArray(spec.pos) && spec.pos.length >= 3) existing.pos = spec.pos.slice(0, 3);
          if (Array.isArray(spec.restNormal) && spec.restNormal.length >= 3) existing.restNormal = spec.restNormal.slice(0, 3);
          if (Number.isFinite(Number(spec.size))) existing.size = clamp(Number(spec.size), 0.08, 0.8);
          if (Number.isFinite(Number(spec.tendency))) existing.tendency = clamp(Number(spec.tendency), 0.0, 1.0);
          if (Number.isFinite(Number(spec.standoff))) existing.standoff = clamp(Number(spec.standoff), 0.30, 1.0);
          existing.onStart = typeof spec.onStart === "function" ? spec.onStart : existing.onStart;
          existing.onTrigger = typeof spec.onTrigger === "function" ? spec.onTrigger : existing.onTrigger;
          if (spec.customDrawIcon !== undefined) {
            const nextDraw = typeof spec.customDrawIcon === "function" ? spec.customDrawIcon : null;
            if (nextDraw !== existing.customDrawIcon) {
              existing.customDrawIcon = nextDraw;
              visualDirty = true;
            }
          }
          if (spec.customRenderCanvas !== undefined) {
            const nextRender = typeof spec.customRenderCanvas === "function" ? spec.customRenderCanvas : null;
            if (nextRender !== existing.customRenderCanvas) {
              existing.customRenderCanvas = nextRender;
              visualDirty = true;
            }
          }
          if (spec.upright !== undefined) {
            existing.upright = Boolean(spec.upright);
          }
          if (spec.grounded !== undefined) {
            existing.grounded = Boolean(spec.grounded);
          }
          if (spec.animatedCanvas !== undefined) {
            existing.animatedCanvas = Boolean(spec.animatedCanvas);
          }
          if (Number.isFinite(Number(spec.animFps))) {
            existing.animFps = clamp(Number(spec.animFps), 4, 60);
          }
          if (spec.moonFlip !== undefined) {
            const nextFlip = Boolean(spec.moonFlip);
            if (nextFlip !== Boolean(existing.moonFlip)) {
              existing.moonFlip = nextFlip;
              visualDirty = true;
            }
          }
          if (spec.immediateModal !== undefined) {
            existing.immediateModal = Boolean(spec.immediateModal);
          }
          if (visualDirty) {
            existing._canvas = null;
            existing.lastCanvasAt = -10;
          }
          return existing.id;
        }
      }
      const idx = sprites.length;
      const entry = Object.assign({
        id: spec.id || ("custom_sprite_" + idx),
        title: spec.title || "Point 3D",
        subtitle: spec.subtitle || "",
        icon: spec.icon || "✨",
        kind: spec.kind || "interaction",
        actionType: spec.actionType || "harmonic_spin",
        miniGameId: typeof spec.miniGameId === "string" ? spec.miniGameId : "",
        clickable: spec.clickable !== false,
        onStart: typeof spec.onStart === "function" ? spec.onStart : null,
        onTrigger: typeof spec.onTrigger === "function" ? spec.onTrigger : null,
        customDrawIcon: typeof spec.customDrawIcon === "function" ? spec.customDrawIcon : null,
        customRenderCanvas: typeof spec.customRenderCanvas === "function" ? spec.customRenderCanvas : null,
        upright: Boolean(spec.upright),
        grounded: Boolean(spec.grounded),
        animatedCanvas: Boolean(spec.animatedCanvas),
        animFps: Number.isFinite(Number(spec.animFps)) ? clamp(Number(spec.animFps), 4, 60) : 24,
        moonFlip: Boolean(spec.moonFlip),
        immediateModal: Boolean(spec.immediateModal),
        pos: Array.isArray(spec.pos) ? spec.pos.slice(0, 3) : [0, 0.65, -0.5],
        restNormal: Array.isArray(spec.restNormal) ? spec.restNormal.slice(0, 3) : [0, 0, 1],
        size: clamp(Number(spec.size) || 0.24, 0.08, 0.8),
        tendency: clamp(Number(spec.tendency ?? params.cameraTendency), 0.0, 1.0),
        standoff: clamp(Number(spec.standoff) || 0.50, 0.30, 1.0),
        palette: Array.isArray(spec.palette) ? spec.palette : ["#38f2c8", "#0f172a", "#fef08a"]
      }, {
        slotId: SPRITE_SLOT_PREFIX + idx,
        curNormal: Array.isArray(spec.restNormal) ? spec.restNormal.slice(0, 3) : [0, 0, 1],
        pulseOffset: idx * 1.21,
        lastCanvasAt: -10,
        quadCorners: null,
        excitedTimer: 0.0
      });
      sprites.push(entry);
      return entry.id;
    }

    function removeSprite(spriteId) {
      const idx = sprites.findIndex((item) => item.id === spriteId);
      if (idx < 0) return false;
      const rem = sprites[idx];
      sprites.splice(idx, 1);
      if (renderer && rem && rem.slotId) {
        if (typeof renderer.setDynamicTexturedQuad === "function") {
          renderer.setDynamicTexturedQuad(rem.slotId, null, null, 0, null, 0, "scene");
        }
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(rem.slotId);
        }
      }
      return true;
    }

    if (params.enabled) {
      ensureDomUi();
      ensureHarmonizedArchiDefault();
    }

    function setDronePose(pose) {
      if (!pose || typeof pose !== "object") return;
      if (Array.isArray(pose.pos) && pose.pos.length >= 3) {
        const clamped = clampDronePos(pose.pos);
        drone.pos[0] = clamped[0];
        drone.pos[1] = clamped[1];
        drone.pos[2] = clamped[2];
      }
      if (Number.isFinite(Number(pose.yawDeg))) {
        drone.yawDeg = Number(pose.yawDeg);
        drone.targetYawDeg = drone.yawDeg;
      }
      if (Number.isFinite(Number(pose.pitchDeg))) {
        drone.pitchDeg = clamp(Number(pose.pitchDeg), -55, 55);
        drone.targetPitchDeg = drone.pitchDeg;
      }
      if (Number.isFinite(Number(pose.rollDeg))) {
        drone.rollDeg = clamp(Number(pose.rollDeg), -45, 45);
      }
      if (Number.isFinite(Number(pose.wingPhase))) {
        drone.wingPhase = Number(pose.wingPhase);
      }
      if (Number.isFinite(Number(pose.buzzPhase))) {
        drone.buzzPhase = Number(pose.buzzPhase);
      }
      drone.vel[0] = 0;
      drone.vel[1] = 0;
      drone.vel[2] = 0;
      if (Array.isArray(pose.camEye) && pose.camEye.length >= 3) {
        drone.camEye[0] = pose.camEye[0];
        drone.camEye[1] = pose.camEye[1];
        drone.camEye[2] = pose.camEye[2];
        if (Array.isArray(pose.camDir) && pose.camDir.length >= 3) {
          const dn = G ? G.vNorm(pose.camDir) : pose.camDir;
          drone.camDir[0] = dn[0];
          drone.camDir[1] = dn[1];
          drone.camDir[2] = dn[2];
        }
      } else if (params.enabled) {
        computeFlightCameraPose(0.016, true);
      }
    }

    function getSteadyCameraPose() {
      if (params.flightMode === "center") {
        const cPos = getSceneCenterPos();
        const toDr = [drone.pos[0] - cPos[0], drone.pos[1] - cPos[1], drone.pos[2] - cPos[2]];
        const dir = Math.hypot(toDr[0], toDr[1], toDr[2]) > 1e-4 ? (G ? G.vNorm(toDr) : toDr) : [0.0, 0.0, -1.0];
        return {
          position: cPos,
          direction: dir,
          up: [0.0, 1.0, 0.0],
          fov: 64.0,
          usesPoseOverride: false
        };
      }
      const p = computeFlightCameraPose(0.016, true);
      return {
        position: p.eye.slice(0, 3),
        direction: p.dir.slice(0, 3),
        up: (p.up && p.up.length >= 3) ? p.up.slice(0, 3) : [0.0, 1.0, 0.0],
        fov: params.viewMode === "fpv" ? 82.0 : 75.0,
        usesPoseOverride: true
      };
    }

    return {
      params,
      isEnabled: () => Boolean(params.enabled),
      setEnabled,
      setParam,
      getParams: () => Object.assign({}, params),
      exportPreset: () => Object.assign({}, params),
      step,
      capturesCanvasPointer,
      onShortTap: handleTapAtClient,
      onPointerDown: (x, y) => handleTapAtClient(x, y),
      onPointerMove: () => {},
      onPointerUp: () => {},
      getFocusPoint: () => drone.pos.slice(0, 3),
      getSteadyCameraPose,
      getDroneState: () => ({
        pos: drone.pos.slice(0, 3),
        vel: drone.vel.slice(0, 3),
        yawDeg: drone.yawDeg,
        pitchDeg: drone.pitchDeg,
        rollDeg: drone.rollDeg,
        wingPhase: drone.wingPhase,
        buzzPhase: drone.buzzPhase,
        creatureScale: params.creatureScale,
        bodyColor: params.bodyColor,
        wingColor: params.wingColor,
        eyeColor: params.eyeColor,
        flightMode: params.flightMode,
        viewMode: params.viewMode
      }),
      setDronePose,
      refreshReverseBadgeLayout: () => updateReverseBadgeLayout(true),
      setPersistentSprites,
      getSprites: () => sprites.map((s) => ({
        id: s.id,
        title: s.title,
        clickable: s.clickable,
        pos: s.pos.slice(0, 3),
        curNormal: s.curNormal.slice(0, 3)
      })),
      addSprite,
      removeSprite,
      triggerSpriteById,
      returnToFlight: beginReturnToFlight,
      resetDronePose
    };
  };
})();
