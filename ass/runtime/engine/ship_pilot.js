// Contrôleur de pilotage du vaisseau façon "Course" sur la carte du Biome Intégré.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  const STORAGE_KEYS = {
    ctrl: "assemblage_ship_pilot_ctrl_mode",
    preset: "assemblage_ship_pilot_preset",
    camRot: "assemblage_ship_pilot_camrot",
    nWay: "assemblage_ship_pilot_nway",
  };

  const PX_PER_M = 18;
  const DEFAULT_ZOOM = 0.055;
  const MIN_ZOOM = 0.008;
  const MAX_ZOOM = 0.28;
  const SLINGSHOT_DEADZONE = 16;

  const CONTROL_MODES = [
    { id: "steering_wheel", label: "Volant Virtuel Rotatif + Pédales" },
    { id: "buttons_dpad", label: "Boutons Flèches D-Pad + Pédales" },
    { id: "split_touch", label: "Écran Divisé (Split-Touch Arcade)" },
    { id: "follow_finger", label: "Pointeur / Suivi du Doigt" },
    { id: "slider_tilt", label: "Slider Horizontal / Tilt + Pédales" },
    { id: "floating_n_way", label: "Pavé N-Directions Flottant" },
    { id: "fixed_bottom_n_way", label: "Pavé N-Directions Fixé en bas" },
    { id: "slingshot", label: "Élastique / Tir aux Billes (Fronde)" },
    { id: "joystick", label: "Joystick Analogique + Pédales" },
  ];

  const SHIP_PRESETS = [
    { id: "agile", label: "🚀 Navette Agile", maxSpeed: 980, acceleration: 920, braking: 1050, reverseSpeed: 380, turnSpeed: 4.1, traction: 0.84, naturalFriction: 0.984, color: "#38d6ff", accent: "#0f172a" },
    { id: "drift", label: "🔥 Drift Spatial", maxSpeed: 1080, acceleration: 960, braking: 820, reverseSpeed: 400, turnSpeed: 4.4, traction: 0.48, naturalFriction: 0.988, color: "#fa8c19", accent: "#191919" },
    { id: "hover", label: "🛸 Aéroglisseur", maxSpeed: 1040, acceleration: 760, braking: 420, reverseSpeed: 400, turnSpeed: 3.8, traction: 0.14, naturalFriction: 0.995, color: "#33d9d9", accent: "#143c52" },
    { id: "heavy", label: "🛰️ Croiseur Lourd", maxSpeed: 760, acceleration: 460, braking: 620, reverseSpeed: 280, turnSpeed: 2.5, traction: 0.90, naturalFriction: 0.982, color: "#a78bfa", accent: "#1e1b4b" },
  ];

  function readStorage(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (_e) {}
  }

  function lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getControlPlacement(type) {
    if (type === "split_touch" || type === "follow_finger" || type === "slingshot") return "fullscreen";
    if (type === "floating_n_way") return "hybrid";
    return "external";
  }

  window.AssemblageRuntime.createShipPilotController = function createShipPilotController(ctx) {
    const {
      viewEl,
      getLayout,
      getShipPos,
      getBaseShipPos,
      getAlienPos,
      ensureIntegratorLoaded,
      onPositionChanged,
      onLandRequested,
      isActive,
    } = ctx;

    if (!viewEl) return null;

    // État persistant des préférences
    let controlType = readStorage(STORAGE_KEYS.ctrl, "steering_wheel");
    if (!CONTROL_MODES.some((m) => m.id === controlType)) controlType = "steering_wheel";
    let presetId = readStorage(STORAGE_KEYS.preset, "agile");
    if (!SHIP_PRESETS.some((p) => p.id === presetId)) presetId = "agile";
    let cameraRotates = readStorage(STORAGE_KEYS.camRot, "0") === "1";
    let nWayDirections = Number(readStorage(STORAGE_KEYS.nWay, "4")) || 4;
    if (![4, 6, 8].includes(nWayDirections)) nWayDirections = 4;

    // État physique & caméra
    const pilot = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: -Math.PI * 0.5,
      steerInput: 0,
      throttleInput: 0,
      handbrakeInput: false,
      targetHeadingAngle: null,
      isDrifting: false,
      skidMarks: [],
      flameTrail: [],
    };
    const cam = { x: 0, y: 0, zoom: DEFAULT_ZOOM, camRot: 0 };

    const slingshotCfg = {
      power: 1650,
      maxPull: 170,
      friction: 0.982,
      bounce: 0.75,
      tensionCurve: 1.2,
      aimSlowmo: 0.25,
    };

    let active = false;
    let rafId = 0;
    let lastTs = 0;
    let lastNotifiedX = 0;
    let lastNotifiedY = 0;
    let boostActiveTimer = 0;
    let boostCooldown = 0;
    let slingshotTouchId = null;
    let slingshotAnchor = { x: 0, y: 0 };
    let slingshotPull = { x: 0, y: 0 };
    let slingshotAimCamRot = 0;
    let slingshotPulse = 0;
    let slingshotSnapFlash = 0;
    let slingshotSnapPos = { x: 0, y: 0 };
    let nWayTouchId = null;
    let nWayOrigin = { x: 0, y: 0 };
    let nWayCurrent = { x: 0, y: 0 };
    let nWaySector = -1;

    const keys = Object.create(null);
    const touches = Object.create(null);
    let extInput = { steer: 0, throttle: 0, handbrake: false, targetHeadingAngle: null, active: false };
    const extCleanups = [];
    let offscreenRotCanvas = null;

    // Construction DOM
    viewEl.innerHTML = `
      <div class="ship-pilot-bar">
        <select id="ship-pilot-ctrl-select" class="sp-select" aria-label="Système de pilotage" title="Système de pilotage"></select>
        <select id="ship-pilot-preset-select" class="sp-select" aria-label="Comportement vaisseau" title="Comportement vaisseau"></select>
        <select id="ship-pilot-nway-select" class="sp-select sp-nway" aria-label="Directions N-Way" title="Nombre de directions" style="display:none;">
          <option value="4">4 dir.</option>
          <option value="6">6 dir.</option>
          <option value="8">8 dir.</option>
        </select>
        <button id="ship-pilot-camrot-btn" class="sp-btn" type="button" title="Basculer caméra fixe / rotative">📷 Fixe</button>
        <div class="sp-zoom-group">
          <button id="ship-pilot-zoom-out" class="sp-btn sp-icon" type="button" title="Dézoomer">−</button>
          <button id="ship-pilot-zoom-in" class="sp-btn sp-icon" type="button" title="Zoomer">+</button>
        </div>
        <div id="ship-pilot-telemetry" class="sp-telemetry">🌌 — • 0 km/h</div>
        <button id="ship-pilot-land-btn" class="sp-land-btn" type="button">🛸 Atterrir</button>
      </div>
      <div class="integrator-pilot-canvas-wrap">
        <canvas id="integrator-pilot-canvas"></canvas>
        <div class="sp-hud-badges">
          <span id="ship-pilot-badge-drift" class="sp-badge drift" style="display:none;">DRIFT</span>
          <span id="ship-pilot-badge-turbo" class="sp-badge turbo" style="display:none;">TURBO</span>
        </div>
        <button id="ship-pilot-boost-float" class="sp-boost-float" type="button" style="display:none;">⚡ BOOST</button>
      </div>
      <div id="ship-pilot-ext-controls" class="ship-pilot-ext-controls"></div>
    `;

    const ctrlSelectEl = viewEl.querySelector("#ship-pilot-ctrl-select");
    const presetSelectEl = viewEl.querySelector("#ship-pilot-preset-select");
    const nWaySelectEl = viewEl.querySelector("#ship-pilot-nway-select");
    const camRotBtnEl = viewEl.querySelector("#ship-pilot-camrot-btn");
    const zoomOutBtnEl = viewEl.querySelector("#ship-pilot-zoom-out");
    const zoomInBtnEl = viewEl.querySelector("#ship-pilot-zoom-in");
    const telemetryEl = viewEl.querySelector("#ship-pilot-telemetry");
    const landBtnEl = viewEl.querySelector("#ship-pilot-land-btn");
    const canvas = viewEl.querySelector("#integrator-pilot-canvas");
    const badgeDriftEl = viewEl.querySelector("#ship-pilot-badge-drift");
    const badgeTurboEl = viewEl.querySelector("#ship-pilot-badge-turbo");
    const boostFloatEl = viewEl.querySelector("#ship-pilot-boost-float");
    const extControlsEl = viewEl.querySelector("#ship-pilot-ext-controls");

    let extBoostBtnEl = null;

    for (const m of CONTROL_MODES) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      ctrlSelectEl.appendChild(opt);
    }
    ctrlSelectEl.value = controlType;

    for (const p of SHIP_PRESETS) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      presetSelectEl.appendChild(opt);
    }
    presetSelectEl.value = presetId;
    nWaySelectEl.value = String(nWayDirections);

    function getPreset() {
      return SHIP_PRESETS.find((p) => p.id === presetId) || SHIP_PRESETS[0];
    }

    function syncTopControlsUi() {
      ctrlSelectEl.value = controlType;
      presetSelectEl.value = presetId;
      nWaySelectEl.value = String(nWayDirections);
      nWaySelectEl.style.display = (controlType === "floating_n_way" || controlType === "fixed_bottom_n_way") ? "" : "none";
      camRotBtnEl.textContent = cameraRotates ? "🧭 Rotative" : "📷 Fixe";
      camRotBtnEl.classList.toggle("active", cameraRotates);
    }

    function getBoostLabel() {
      if (boostActiveTimer > 0) return "🔥 TURBO !";
      if (boostCooldown > 0) return `⚡ ${Math.ceil(boostCooldown)}s`;
      return "⚡ BOOST";
    }

    function updateBoostButtons() {
      const lbl = getBoostLabel();
      const disabled = boostActiveTimer > 0 || boostCooldown > 0;
      if (boostFloatEl) {
        boostFloatEl.textContent = lbl;
        boostFloatEl.disabled = disabled;
        boostFloatEl.classList.toggle("active", boostActiveTimer > 0);
      }
      if (extBoostBtnEl) {
        extBoostBtnEl.textContent = lbl;
        extBoostBtnEl.disabled = disabled;
        extBoostBtnEl.classList.toggle("active", boostActiveTimer > 0);
      }
      if (badgeDriftEl) badgeDriftEl.style.display = pilot.isDrifting ? "inline-block" : "none";
      if (badgeTurboEl) badgeTurboEl.style.display = boostActiveTimer > 0 ? "inline-block" : "none";
    }

    function triggerBoost() {
      if (!active || boostActiveTimer > 0 || boostCooldown > 0) return;
      const preset = getPreset();
      boostActiveTimer = 1.6;
      boostCooldown = 4.0;
      const hx = Math.cos(pilot.rot);
      const hy = Math.sin(pilot.rot);
      const impulse = controlType === "slingshot" ? Math.max(520, slingshotCfg.power * 0.48) : Math.max(380, preset.maxSpeed * 0.45);
      pilot.vx += hx * impulse;
      pilot.vy += hy * impulse;
      const maxSpd = controlType === "slingshot" ? Math.max(slingshotCfg.power * 1.6, 2200) : preset.maxSpeed * 1.42;
      const spd = Math.hypot(pilot.vx, pilot.vy);
      if (spd > maxSpd) {
        pilot.vx = (pilot.vx / spd) * maxSpd;
        pilot.vy = (pilot.vy / spd) * maxSpd;
      }
      updateBoostButtons();
    }

    function clearTouchInputs() {
      for (const k of Object.keys(touches)) delete touches[k];
      nWayTouchId = null;
      nWaySector = -1;
      slingshotTouchId = null;
      slingshotPull = { x: 0, y: 0 };
      extInput = { steer: 0, throttle: 0, handbrake: false, targetHeadingAngle: null, active: false };
    }

    function clearExternalUI() {
      for (const fn of extCleanups) {
        try { fn(); } catch (_e) {}
      }
      extCleanups.length = 0;
      extBoostBtnEl = null;
    }

    function buildExternalControls() {
      clearExternalUI();
      extControlsEl.innerHTML = "";

      const placement = getControlPlacement(controlType);
      const showFloatBoost = placement === "fullscreen";
      boostFloatEl.style.display = showFloatBoost ? "" : "none";

      if (placement === "fullscreen") {
        extControlsEl.classList.remove("visible");
        resize();
        return;
      }

      extControlsEl.classList.add("visible");

      let curSteer = 0;
      let curThrottle = 0;
      let curHandbrake = false;
      let curTargetAng = null;

      function syncExt() {
        extInput = {
          steer: curSteer,
          throttle: curThrottle,
          handbrake: curHandbrake,
          targetHeadingAngle: curTargetAng,
          active: Math.abs(curSteer) > 0.01 || Math.abs(curThrottle) > 0.01 || curHandbrake || curTargetAng !== null,
        };
      }

      function addTracked(target, ev, fn, opts) {
        target.addEventListener(ev, fn, opts);
        extCleanups.push(() => target.removeEventListener(ev, fn, opts));
      }

      function makeBoostButton() {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sp-boost-btn";
        b.textContent = getBoostLabel();
        addTracked(b, "pointerdown", (e) => {
          e.preventDefault();
          triggerBoost();
        });
        addTracked(b, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        extBoostBtnEl = b;
        return b;
      }

      function makePedalsBlock() {
        const wrap = document.createElement("div");
        wrap.className = "sp-pedals";

        const topRow = document.createElement("div");
        topRow.className = "sp-pedals-top";

        const driftBtn = document.createElement("button");
        driftBtn.type = "button";
        driftBtn.className = "sp-pedal-btn drift";
        driftBtn.textContent = "DRIFT";

        topRow.appendChild(driftBtn);
        topRow.appendChild(makeBoostButton());

        const row = document.createElement("div");
        row.className = "sp-pedals-row";
        const brakeBtn = document.createElement("button");
        brakeBtn.type = "button";
        brakeBtn.className = "sp-pedal-btn brake";
        brakeBtn.textContent = "FREIN ⬇";
        const gasBtn = document.createElement("button");
        gasBtn.type = "button";
        gasBtn.className = "sp-pedal-btn gas";
        gasBtn.textContent = "GAZ ⬆";

        const activeIds = { gas: null, brake: null, drift: null };
        function recomputePedals() {
          curThrottle = activeIds.gas !== null ? 1.0 : (activeIds.brake !== null ? -1.0 : 0.0);
          curHandbrake = activeIds.drift !== null;
          gasBtn.classList.toggle("active", activeIds.gas !== null);
          brakeBtn.classList.toggle("active", activeIds.brake !== null);
          driftBtn.classList.toggle("active", activeIds.drift !== null);
          syncExt();
        }

        function bindHold(btn, key) {
          addTracked(btn, "pointerdown", (e) => {
            e.preventDefault();
            activeIds[key] = e.pointerId !== undefined ? e.pointerId : 1;
            recomputePedals();
          });
          addTracked(btn, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
          addTracked(btn, "touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
          addTracked(btn, "contextmenu", (e) => e.preventDefault());
          addTracked(window, "pointerup", (e) => {
            const pid = e.pointerId !== undefined ? e.pointerId : 1;
            if (activeIds[key] === pid) { activeIds[key] = null; recomputePedals(); }
          });
          addTracked(window, "pointercancel", (e) => {
            const pid = e.pointerId !== undefined ? e.pointerId : 1;
            if (activeIds[key] === pid) { activeIds[key] = null; recomputePedals(); }
          });
        }
        bindHold(gasBtn, "gas");
        bindHold(brakeBtn, "brake");
        bindHold(driftBtn, "drift");

        row.appendChild(brakeBtn);
        row.appendChild(gasBtn);
        wrap.appendChild(topRow);
        wrap.appendChild(row);
        return wrap;
      }

      const leftBox = document.createElement("div");
      leftBox.className = "sp-ext-left";
      extControlsEl.appendChild(leftBox);

      if (controlType === "floating_n_way") {
        const hint = document.createElement("div");
        hint.className = "sp-hybrid-hint";
        hint.textContent = "Glissez sur la carte pour orienter";
        leftBox.appendChild(hint);
        extControlsEl.appendChild(makePedalsBlock());
      } else if (controlType === "buttons_dpad") {
        const row = document.createElement("div");
        row.className = "sp-dpad-row";
        const bL = document.createElement("button");
        bL.type = "button"; bL.className = "sp-dpad-btn"; bL.textContent = "◀";
        const bR = document.createElement("button");
        bR.type = "button"; bR.className = "sp-dpad-btn"; bR.textContent = "▶";
        let lId = null;
        let rId = null;
        function updDpad() {
          curSteer = (lId !== null ? -1 : 0) + (rId !== null ? 1 : 0);
          bL.classList.toggle("active", lId !== null);
          bR.classList.toggle("active", rId !== null);
          syncExt();
        }
        addTracked(bL, "pointerdown", (e) => { e.preventDefault(); lId = e.pointerId ?? 1; updDpad(); });
        addTracked(bR, "pointerdown", (e) => { e.preventDefault(); rId = e.pointerId ?? 2; updDpad(); });
        addTracked(bL, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(bR, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(bL, "contextmenu", (e) => e.preventDefault());
        addTracked(bR, "contextmenu", (e) => e.preventDefault());
        addTracked(window, "pointerup", (e) => {
          const pid = e.pointerId ?? 1;
          if (lId === pid) { lId = null; updDpad(); }
          if (rId === pid) { rId = null; updDpad(); }
        });
        addTracked(window, "pointercancel", (e) => {
          const pid = e.pointerId ?? 1;
          if (lId === pid) { lId = null; updDpad(); }
          if (rId === pid) { rId = null; updDpad(); }
        });
        row.appendChild(bL);
        row.appendChild(bR);
        leftBox.appendChild(row);
        extControlsEl.appendChild(makePedalsBlock());
      } else if (controlType === "slider_tilt") {
        const track = document.createElement("div");
        track.className = "sp-slider-track";
        const thumb = document.createElement("div");
        thumb.className = "sp-slider-thumb";
        track.appendChild(thumb);
        let sId = null;
        function updateSlider(clientX) {
          const r = track.getBoundingClientRect();
          const maxOff = Math.max(10, r.width * 0.5 - 20);
          const off = Math.max(-maxOff, Math.min(maxOff, clientX - (r.left + r.width * 0.5)));
          curSteer = off / maxOff;
          thumb.style.left = `calc(50% + ${off.toFixed(1)}px)`;
          syncExt();
        }
        addTracked(track, "pointerdown", (e) => { e.preventDefault(); sId = e.pointerId ?? 1; updateSlider(e.clientX); });
        addTracked(track, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(track, "touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(track, "contextmenu", (e) => e.preventDefault());
        addTracked(window, "pointermove", (e) => { if (sId === (e.pointerId ?? 1)) updateSlider(e.clientX); });
        const endSl = (e) => {
          if (sId === (e.pointerId ?? 1)) {
            sId = null;
            curSteer = 0;
            thumb.style.left = "50%";
            syncExt();
          }
        };
        addTracked(window, "pointerup", endSl);
        addTracked(window, "pointercancel", endSl);
        leftBox.appendChild(track);
        extControlsEl.appendChild(makePedalsBlock());
      } else {
        // joystick, steering_wheel, fixed_bottom_n_way
        const size = controlType === "fixed_bottom_n_way" ? 104 : 96;
        const cv = document.createElement("canvas");
        cv.className = "sp-ctrl-canvas";
        cv.width = size;
        cv.height = size;
        cv.style.width = `${size}px`;
        cv.style.height = `${size}px`;
        leftBox.appendChild(cv);

        if (controlType === "fixed_bottom_n_way") {
          const rightBox = document.createElement("div");
          rightBox.className = "sp-pedals";
          const b = makeBoostButton();
          b.style.height = "46px";
          rightBox.appendChild(b);
          extControlsEl.appendChild(rightBox);
        } else {
          extControlsEl.appendChild(makePedalsBlock());
        }

        const cctx = cv.getContext("2d");
        let pid = null;
        let hx = 0;
        let hy = 0;
        let wAng = 0;
        let nSector = -1;
        const cx = size * 0.5;
        const cy = size * 0.5;
        const rad = size * 0.42;

        function drawWidget() {
          cctx.clearRect(0, 0, size, size);
          if (controlType === "joystick") {
            cctx.fillStyle = "rgba(10, 18, 32, 0.9)";
            cctx.beginPath(); cctx.arc(cx, cy, rad, 0, Math.PI * 2); cctx.fill();
            cctx.strokeStyle = "rgba(56, 214, 255, 0.55)"; cctx.lineWidth = 2; cctx.stroke();
            cctx.fillStyle = "rgba(56, 214, 255, 0.9)";
            cctx.beginPath(); cctx.arc(cx + hx, cy + hy, rad * 0.42, 0, Math.PI * 2); cctx.fill();
            cctx.strokeStyle = "#e6f4ff"; cctx.lineWidth = 1.5; cctx.stroke();
          } else if (controlType === "steering_wheel") {
            cctx.save();
            cctx.translate(cx, cy);
            cctx.rotate(wAng);
            cctx.strokeStyle = "rgba(56, 214, 255, 0.88)"; cctx.lineWidth = 9;
            cctx.beginPath(); cctx.arc(0, 0, rad - 4, 0, Math.PI * 2); cctx.stroke();
            cctx.lineWidth = 3.5;
            cctx.beginPath();
            cctx.moveTo(-(rad - 6), 0); cctx.lineTo(rad - 6, 0);
            cctx.moveTo(0, 0); cctx.lineTo(0, rad - 6);
            cctx.stroke();
            cctx.fillStyle = "#f87171";
            cctx.beginPath(); cctx.arc(0, -(rad - 4), 4.5, 0, Math.PI * 2); cctx.fill();
            cctx.restore();
          } else {
            const count = Math.max(2, nWayDirections || 4);
            const stepAng = (Math.PI * 2) / count;
            const dz = rad * 0.24;
            cctx.fillStyle = "rgba(10, 18, 32, 0.92)";
            cctx.beginPath(); cctx.arc(cx, cy, rad, 0, Math.PI * 2); cctx.fill();
            if (nSector !== -1) {
              const midAng = nSector * stepAng;
              cctx.fillStyle = "rgba(74, 222, 128, 0.45)";
              cctx.beginPath(); cctx.moveTo(cx, cy);
              cctx.arc(cx, cy, rad, midAng - stepAng * 0.5, midAng + stepAng * 0.5);
              cctx.closePath(); cctx.fill();
            }
            cctx.strokeStyle = "rgba(255,255,255,0.28)"; cctx.lineWidth = 1.5;
            for (let i = 0; i < count; i++) {
              const divAng = (i + 0.5) * stepAng;
              cctx.beginPath();
              cctx.moveTo(cx + Math.cos(divAng) * dz, cy + Math.sin(divAng) * dz);
              cctx.lineTo(cx + Math.cos(divAng) * rad, cy + Math.sin(divAng) * rad);
              cctx.stroke();
            }
            cctx.strokeStyle = "#38d6ff"; cctx.lineWidth = 2;
            cctx.beginPath(); cctx.arc(cx, cy, rad, 0, Math.PI * 2); cctx.stroke();
            cctx.fillStyle = "#38d6ff";
            cctx.beginPath(); cctx.arc(cx + hx, cy + hy, 11, 0, Math.PI * 2); cctx.fill();
            cctx.strokeStyle = "#e6f4ff"; cctx.lineWidth = 1.5; cctx.stroke();
          }
        }

        function applyPointer(clientX, clientY) {
          const r = cv.getBoundingClientRect();
          const px = (clientX - r.left) * (size / Math.max(1, r.width));
          const py = (clientY - r.top) * (size / Math.max(1, r.height));
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy);
          if (controlType === "joystick") {
            if (dist > 0.001) {
              const cl = Math.min(dist, rad);
              hx = (dx / dist) * cl;
              hy = (dy / dist) * cl;
              curSteer = hx / rad;
              if (Math.abs(hy) > 10) curThrottle = -hy / rad;
              else curThrottle = 0;
            } else {
              hx = 0; hy = 0; curSteer = 0; curThrottle = 0;
            }
          } else if (controlType === "steering_wheel") {
            let ang = Math.atan2(dy, dx) + Math.PI * 0.5;
            while (ang > Math.PI) ang -= Math.PI * 2;
            while (ang < -Math.PI) ang += Math.PI * 2;
            const maxWheelAng = Math.PI * 0.5;
            wAng = clamp(ang, -maxWheelAng, maxWheelAng);
            curSteer = wAng / maxWheelAng;
          } else {
            const count = Math.max(2, nWayDirections || 4);
            const stepAng = (Math.PI * 2) / count;
            const dz = rad * 0.24;
            const cl = Math.min(dist, rad);
            hx = dist > 0.001 ? (dx / dist) * cl : 0;
            hy = dist > 0.001 ? (dy / dist) * cl : 0;
            if (dist >= dz) {
              const rawAng = Math.atan2(dy, dx);
              const k = Math.round(rawAng / stepAng);
              nSector = ((k % count) + count) % count;
              curTargetAng = k * stepAng;
              curThrottle = clamp((dist - dz) / Math.max(1, rad - dz), 0.25, 1.0);
            } else {
              nSector = -1; curTargetAng = null; curThrottle = 0;
            }
          }
          drawWidget();
          syncExt();
        }

        drawWidget();
        addTracked(cv, "pointerdown", (e) => {
          e.preventDefault();
          pid = e.pointerId ?? 1;
          applyPointer(e.clientX, e.clientY);
        });
        addTracked(cv, "touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(cv, "touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        addTracked(cv, "contextmenu", (e) => e.preventDefault());
        addTracked(window, "pointermove", (e) => {
          if (pid === (e.pointerId ?? 1)) applyPointer(e.clientX, e.clientY);
        });
        const endW = (e) => {
          if (pid === (e.pointerId ?? 1)) {
            pid = null;
            hx = 0; hy = 0; wAng = 0; nSector = -1;
            curSteer = 0; curTargetAng = null;
            if (controlType === "fixed_bottom_n_way" || controlType === "joystick") curThrottle = 0;
            drawWidget();
            syncExt();
          }
        };
        addTracked(window, "pointerup", endW);
        addTracked(window, "pointercancel", endW);
      }

      updateBoostButtons();
      resize();
    }

    function getCameraState() {
      const w = canvas ? (canvas.width || 640) : 640;
      const h = canvas ? (canvas.height || 380) : 380;
      return {
        camX: cam.x,
        camY: cam.y,
        camScale: cam.zoom,
        camRot: cam.camRot,
        w,
        h,
      };
    }

    function worldToScreen(wx, wy, c) {
      let dx = (wx - c.camX) * c.camScale;
      let dy = (wy - c.camY) * c.camScale;
      if (c.camRot) {
        const cos = Math.cos(c.camRot);
        const sin = Math.sin(c.camRot);
        const rx = dx * cos - dy * sin;
        const ry = dx * sin + dy * cos;
        dx = rx;
        dy = ry;
      }
      return { x: c.w * 0.5 + dx, y: c.h * 0.5 + dy };
    }

    function screenToWorld(sx, sy, c) {
      let dx = (sx - c.w * 0.5) / c.camScale;
      let dy = (sy - c.h * 0.5) / c.camScale;
      if (c.camRot) {
        const cos = Math.cos(-c.camRot);
        const sin = Math.sin(-c.camRot);
        const rx = dx * cos - dy * sin;
        const ry = dx * sin + dy * cos;
        dx = rx;
        dy = ry;
      }
      return { x: c.camX + dx, y: c.camY + dy };
    }

    function getSlingshotTension() {
      const d = Math.hypot(slingshotPull.x, slingshotPull.y);
      if (d <= SLINGSHOT_DEADZONE) return 0;
      return clamp((d - SLINGSHOT_DEADZONE) / Math.max(1, slingshotCfg.maxPull - SLINGSHOT_DEADZONE), 0, 1);
    }

    function computeSlingshotLaunchSpeed(tension) {
      if (tension <= 0) return 0;
      return slingshotCfg.power * Math.pow(tension, slingshotCfg.tensionCurve);
    }

    function getSlingshotWorldDir(c) {
      const len = Math.hypot(slingshotPull.x, slingshotPull.y);
      if (len <= 0.001) return null;
      const nx = slingshotPull.x / len;
      const ny = slingshotPull.y / len;
      const rotRef = (slingshotTouchId !== null) ? slingshotAimCamRot : c.camRot;
      if (!rotRef) return { x: nx, y: ny };
      const cos = Math.cos(-rotRef);
      const sin = Math.sin(-rotRef);
      return { x: nx * cos - ny * sin, y: nx * sin + ny * cos };
    }

    function updateInputControls() {
      if (!active) return;
      let s = 0;
      let th = 0;
      let hb = false;
      let targetAng = null;

      if (keys["ArrowLeft"] || keys["KeyA"] || keys["KeyQ"]) s -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) s += 1;
      if (keys["ArrowUp"] || keys["KeyW"] || keys["KeyZ"]) th += 1;
      if (keys["ArrowDown"] || keys["KeyS"]) th -= 1;
      if (keys["Space"]) hb = true;

      const placement = getControlPlacement(controlType);
      if (placement === "external" || placement === "hybrid") {
        if (Math.abs(extInput.steer || 0) > 0.001) s = extInput.steer;
        if (Math.abs(extInput.throttle || 0) > 0.001) th = extInput.throttle;
        if (extInput.handbrake) hb = true;
        if (extInput.targetHeadingAngle !== null && extInput.targetHeadingAngle !== undefined) {
          targetAng = extInput.targetHeadingAngle;
        }
      }

      const touchList = Object.values(touches);
      const c = getCameraState();

      if (controlType === "split_touch") {
        if (touchList.length > 0) {
          th = 0.88;
          let lDown = false;
          let rDown = false;
          for (const t of touchList) {
            if (t.y > c.h * 0.8) th = -1.0;
            else if (t.x < c.w * 0.5) lDown = true;
            else rDown = true;
          }
          if (lDown && rDown) { hb = true; th = 0.2; }
          else if (lDown) s = -1.0;
          else if (rDown) s = 1.0;
        }
      } else if (controlType === "follow_finger") {
        if (touchList.length > 0) {
          const t = touchList[0];
          const wPt = screenToWorld(t.x, t.y, c);
          const toX = wPt.x - pilot.x;
          const toY = wPt.y - pilot.y;
          const d = Math.hypot(toX, toY);
          const minWorldDist = 18 / Math.max(0.01, cam.zoom);
          if (d > minWorldDist * 0.25) {
            const tAng = Math.atan2(toY, toX);
            let diff = tAng - pilot.rot;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            s = clamp(diff * 1.8, -1, 1);
            th = clamp(d / Math.max(60, minWorldDist * 3.2), 0.2, 1.0);
          }
        }
      } else if (controlType === "floating_n_way") {
        const count = Math.max(2, nWayDirections || 4);
        const stepAng = (Math.PI * 2) / count;
        const deadzone = 16;
        for (const t of touchList) {
          if (nWayTouchId === null) {
            nWayTouchId = t.id;
            nWayOrigin = { x: t.x, y: t.y };
            nWayCurrent = { x: t.x, y: t.y };
            nWaySector = -1;
          }
          if (t.id === nWayTouchId) {
            nWayCurrent = { x: t.x, y: t.y };
            const dx = t.x - nWayOrigin.x;
            const dy = t.y - nWayOrigin.y;
            const dist = Math.hypot(dx, dy);
            if (dist >= deadzone) {
              const rawAng = Math.atan2(dy, dx);
              const k = Math.round(rawAng / stepAng);
              nWaySector = ((k % count) + count) % count;
              targetAng = k * stepAng;
              const ratio = clamp((dist - deadzone) / (82 - deadzone), 0.2, 1.0);
              th = Math.max(th, ratio);
            } else {
              nWaySector = -1;
            }
          }
        }
      } else if (controlType === "slingshot") {
        if (!extInput.active && Math.abs(s) < 0.01 && Math.abs(th) < 0.01) {
          targetAng = null;
          s = 0; th = 0; hb = false;
        }
      }

      if (targetAng !== null && cameraRotates) {
        targetAng -= cam.camRot;
      }

      pilot.targetHeadingAngle = targetAng;
      pilot.steerInput = s;
      pilot.throttleInput = th;
      pilot.handbrakeInput = hb;
    }

    function applyWorldBounds(layout, bounceRestitution) {
      if (!layout || !layout.config) return false;
      const mode = layout.config.sizeMode;
      const apiInt = window.AssemblageBiomeIntegrator;

      if (mode === "limited") {
        const maxR = Math.max(200, (layout.config.mapRadius || 2000) - 140);
        const d = Math.hypot(pilot.x, pilot.y);
        if (d > maxR && d > 0.001) {
          const nx = pilot.x / d;
          const ny = pilot.y / d;
          pilot.x = nx * maxR;
          pilot.y = ny * maxR;
          const vn = pilot.vx * nx + pilot.vy * ny;
          if (vn > 0) {
            pilot.vx -= (1 + bounceRestitution) * vn * nx;
            pilot.vy -= (1 + bounceRestitution) * vn * ny;
          }
          return true;
        }
      } else if ((mode === "toric" || mode === "spherical") && apiInt && typeof apiInt.wrapWorldPos === "function") {
        const prevX = pilot.x;
        const prevY = pilot.y;
        const wrapped = apiInt.wrapWorldPos(pilot.x, pilot.y, layout, 140);
        const jumped = Math.hypot(wrapped.x - prevX, wrapped.y - prevY) > 300;
        pilot.x = wrapped.x;
        pilot.y = wrapped.y;
        if (jumped) {
          cam.x = pilot.x;
          cam.y = pilot.y;
          pilot.skidMarks = [];
          pilot.flameTrail = [];
        }
      }
      return false;
    }

    function updatePhysics(dt, layout) {
      const preset = getPreset();
      slingshotPulse += dt;
      if (slingshotSnapFlash > 0) slingshotSnapFlash = Math.max(0, slingshotSnapFlash - dt * 4);

      if (boostActiveTimer > 0) {
        boostActiveTimer = Math.max(0, boostActiveTimer - dt);
      } else if (boostCooldown > 0) {
        const recharge = pilot.isDrifting ? 2.0 : 1.0;
        boostCooldown = Math.max(0, boostCooldown - dt * recharge);
      }

      const usingSlingshotOnly = (controlType === "slingshot" && Math.abs(pilot.throttleInput) < 0.01 && Math.abs(pilot.steerInput) < 0.01);

      if (usingSlingshotOnly) {
        const isAiming = (slingshotTouchId !== null);
        const effDt = dt * (isAiming ? slingshotCfg.aimSlowmo : 1.0);
        const damp = Math.pow(slingshotCfg.friction, effDt * 60);
        pilot.vx *= damp;
        pilot.vy *= damp;
        if (Math.hypot(pilot.vx, pilot.vy) < 10) {
          pilot.vx = 0;
          pilot.vy = 0;
        }
        pilot.x += pilot.vx * effDt;
        pilot.y += pilot.vy * effDt;
        const bounced = applyWorldBounds(layout, slingshotCfg.bounce);

        const t = getSlingshotTension();
        const spd = Math.hypot(pilot.vx, pilot.vy);
        if (isAiming && t > 0.02) {
          const wDir = getSlingshotWorldDir(getCameraState());
          if (wDir) pilot.rot = lerpAngle(pilot.rot, Math.atan2(wDir.y, wDir.x), 18 * dt);
        } else if (spd > 20) {
          pilot.rot = lerpAngle(pilot.rot, Math.atan2(pilot.vy, pilot.vx), 12 * effDt);
        }
        pilot.isDrifting = false;
        if (bounced && spd > 150) {
          pilot.skidMarks.push({ x: pilot.x, y: pilot.y, alpha: 0.7 });
        }
      } else {
        const hx = Math.cos(pilot.rot);
        const hy = Math.sin(pilot.rot);
        const sx = -hy;
        const sy = hx;

        let fwdSpeed = pilot.vx * hx + pilot.vy * hy;
        let latSpeed = pilot.vx * sx + pilot.vy * sy;
        let speedRatio = Math.min(1.0, Math.abs(fwdSpeed) / 140);
        if (preset.id === "hover" || Math.abs(pilot.steerInput) > 0.05) {
          speedRatio = Math.max(speedRatio, 0.55);
        }

        if (pilot.targetHeadingAngle !== null && pilot.targetHeadingAngle !== undefined) {
          let diff = pilot.targetHeadingAngle - pilot.rot;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          const maxStep = Math.max(preset.turnSpeed * 1.5 * dt, (Math.abs(diff) / 0.22) * dt);
          pilot.rot += (Math.abs(diff) <= maxStep) ? diff : (Math.sign(diff) * maxStep);
        } else {
          let steerDir = pilot.steerInput;
          if (fwdSpeed < -15 && preset.id !== "hover") steerDir = -steerDir;
          pilot.rot += steerDir * preset.turnSpeed * speedRatio * dt;
        }

        const boostMult = boostActiveTimer > 0 ? 1.42 : 1.0;
        const curMax = preset.maxSpeed * boostMult;

        if (pilot.throttleInput > 0 || boostActiveTimer > 0) {
          const effTh = boostActiveTimer > 0 ? 1.0 : pilot.throttleInput;
          const acc = preset.acceleration * effTh * (boostActiveTimer > 0 ? 1.55 : 1.0);
          fwdSpeed = Math.min(curMax, fwdSpeed + acc * dt);
        } else if (pilot.throttleInput < 0) {
          if (fwdSpeed > 25) {
            fwdSpeed = Math.max(0, fwdSpeed - preset.braking * Math.abs(pilot.throttleInput) * dt);
          } else {
            fwdSpeed = Math.max(-preset.reverseSpeed, fwdSpeed - preset.acceleration * 0.5 * Math.abs(pilot.throttleInput) * dt);
          }
        } else {
          fwdSpeed *= Math.pow(preset.naturalFriction, dt * 60);
          if (Math.abs(fwdSpeed) < 4) fwdSpeed = 0;
        }

        let curTraction = preset.traction;
        if (pilot.handbrakeInput) curTraction *= 0.28;
        latSpeed *= Math.max(0, 1.0 - curTraction * dt * 15.0);

        const slip = Math.abs(latSpeed);
        pilot.isDrifting = (slip > 140 && Math.abs(fwdSpeed) > 180) || (pilot.handbrakeInput && Math.abs(fwdSpeed) > 100);

        const nhx = Math.cos(pilot.rot);
        const nhy = Math.sin(pilot.rot);
        const nsx = -nhy;
        const nsy = nhx;
        pilot.vx = nhx * fwdSpeed + nsx * latSpeed;
        pilot.vy = nhy * fwdSpeed + nsy * latSpeed;
        pilot.x += pilot.vx * dt;
        pilot.y += pilot.vy * dt;

        applyWorldBounds(layout, 0.25);

        if (pilot.isDrifting) {
          const trailOff = 18 / Math.max(0.015, cam.zoom);
          pilot.skidMarks.push({ x: pilot.x - nhx * trailOff * 0.4 - nsx * trailOff * 0.35, y: pilot.y - nhy * trailOff * 0.4 - nsy * trailOff * 0.35, alpha: clamp(slip / 350, 0.25, 0.8) });
          pilot.skidMarks.push({ x: pilot.x - nhx * trailOff * 0.4 + nsx * trailOff * 0.35, y: pilot.y - nhy * trailOff * 0.4 + nsy * trailOff * 0.35, alpha: clamp(slip / 350, 0.25, 0.8) });
        }
      }

      if (pilot.skidMarks.length > 160) pilot.skidMarks.splice(0, pilot.skidMarks.length - 160);
      for (let i = pilot.skidMarks.length - 1; i >= 0; i--) {
        pilot.skidMarks[i].alpha -= dt * 0.35;
        if (pilot.skidMarks[i].alpha <= 0.02) pilot.skidMarks.splice(i, 1);
      }

      if (boostActiveTimer > 0 || pilot.throttleInput > 0.15) {
        const hx = Math.cos(pilot.rot);
        const hy = Math.sin(pilot.rot);
        const backDist = 14 / Math.max(0.015, cam.zoom);
        pilot.flameTrail.push({
          x: pilot.x - hx * backDist + (Math.random() - 0.5) * (6 / Math.max(0.015, cam.zoom)),
          y: pilot.y - hy * backDist + (Math.random() - 0.5) * (6 / Math.max(0.015, cam.zoom)),
          r: boostActiveTimer > 0 ? 7 : 4.5,
          life: boostActiveTimer > 0 ? 0.32 : 0.2,
          turbo: boostActiveTimer > 0,
        });
        if (pilot.flameTrail.length > 42) pilot.flameTrail.shift();
      }
      for (let i = pilot.flameTrail.length - 1; i >= 0; i--) {
        pilot.flameTrail[i].life -= dt;
        if (pilot.flameTrail[i].life <= 0) pilot.flameTrail.splice(i, 1);
      }

      // Caméra
      const camLerp = 1 - Math.exp(-9 * dt);
      cam.x += (pilot.x - cam.x) * camLerp;
      cam.y += (pilot.y - cam.y) * camLerp;
      if (cameraRotates) {
        if (controlType === "slingshot" && slingshotTouchId !== null) {
          cam.camRot = slingshotAimCamRot;
        } else {
          cam.camRot = lerpAngle(cam.camRot, -pilot.rot - Math.PI * 0.5, 8 * dt);
        }
      } else {
        cam.camRot = 0;
      }

      if (Math.hypot(pilot.x - lastNotifiedX, pilot.y - lastNotifiedY) > 1) {
        lastNotifiedX = pilot.x;
        lastNotifiedY = pilot.y;
        if (typeof onPositionChanged === "function") {
          onPositionChanged(pilot.x, pilot.y);
        }
      }

      updateBoostButtons();
      updateTelemetry(layout);
    }

    function updateTelemetry(layout) {
      if (!telemetryEl) return;
      const apiInt = window.AssemblageBiomeIntegrator;
      let biomeLabel = "Planète";
      if (apiInt && layout && typeof apiInt.sampleAt === "function") {
        const info = apiInt.sampleAt(pilot.x, pilot.y, layout);
        const b = info && info.primary && info.primary.biome;
        if (b) biomeLabel = `${b.icon || "🌍"} ${b.name || b.id}`;
      }
      const kmh = Math.round(Math.hypot(pilot.vx, pilot.vy) * 0.28);
      const mx = Math.round(pilot.x / PX_PER_M);
      const my = Math.round(pilot.y / PX_PER_M);
      telemetryEl.textContent = `${biomeLabel} • ${kmh} km/h • (${mx}m, ${my}m)`;
    }

    function syncCanvasResolution() {
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      if (!(rect.width >= 2 && rect.height >= 2)) return false;
      const cw = Math.round(rect.width);
      const ch = Math.round(rect.height);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      return true;
    }

    function render(layout) {
      if (!canvas) return;
      const apiInt = window.AssemblageBiomeIntegrator;
      if (!apiInt || !layout) {
        if (typeof ensureIntegratorLoaded === "function") ensureIntegratorLoaded();
        return;
      }
      if (!syncCanvasResolution()) return;

      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;
      const w = canvas.width;
      const h = canvas.height;
      const baseShip = (typeof getBaseShipPos === "function" ? getBaseShipPos() : null) || { x: 0, y: 0 };
      const alienPos = (typeof getAlienPos === "function" ? getAlienPos() : null) || { x: 0, y: 0 };

      const mapOpts = {
        centerX: cam.x,
        centerY: cam.y,
        zoom: cam.zoom,
        shipX: baseShip.x,
        shipY: baseShip.y,
        targetShipX: pilot.x,
        targetShipY: pilot.y,
        alienX: alienPos.x,
        alienY: alienPos.y,
        hideShipMarker: true,
        hidePendingLine: true,
      };

      if (cameraRotates && Math.abs(cam.camRot) > 0.0005) {
        const diag = Math.ceil(Math.hypot(w, h)) + 4;
        if (!offscreenRotCanvas) offscreenRotCanvas = document.createElement("canvas");
        if (offscreenRotCanvas.width !== diag || offscreenRotCanvas.height !== diag) {
          offscreenRotCanvas.width = diag;
          offscreenRotCanvas.height = diag;
        }
        apiInt.renderMinimapToCanvas(offscreenRotCanvas, layout, mapOpts);
        ctx2d.fillStyle = "#0b0f1d";
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.save();
        ctx2d.translate(w * 0.5, h * 0.5);
        ctx2d.rotate(cam.camRot);
        ctx2d.drawImage(offscreenRotCanvas, -diag * 0.5, -diag * 0.5);
        ctx2d.restore();
      } else {
        apiInt.renderMinimapToCanvas(canvas, layout, mapOpts);
      }

      const cState = getCameraState();
      const preset = getPreset();

      // Marqueur d'origine du vaisseau + ligne pointillée
      if (Math.hypot(pilot.x - baseShip.x, pilot.y - baseShip.y) > 12) {
        const pOld = worldToScreen(baseShip.x, baseShip.y, cState);
        const pNew = worldToScreen(pilot.x, pilot.y, cState);
        ctx2d.save();
        ctx2d.strokeStyle = "rgba(92, 235, 201, 0.58)";
        ctx2d.lineWidth = 2;
        ctx2d.setLineDash([6, 5]);
        ctx2d.beginPath();
        ctx2d.moveTo(pOld.x, pOld.y);
        ctx2d.lineTo(pNew.x, pNew.y);
        ctx2d.stroke();
        ctx2d.setLineDash([]);
        ctx2d.fillStyle = "rgba(148, 163, 184, 0.45)";
        ctx2d.strokeStyle = "rgba(226, 232, 240, 0.72)";
        ctx2d.lineWidth = 1.5;
        ctx2d.beginPath();
        ctx2d.arc(pOld.x, pOld.y, 6, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.stroke();
        ctx2d.restore();
      }

      // Traînées de drift / ioniques
      for (const sm of pilot.skidMarks) {
        const pt = worldToScreen(sm.x, sm.y, cState);
        ctx2d.fillStyle = `rgba(92, 235, 201, ${(sm.alpha * 0.55).toFixed(2)})`;
        ctx2d.beginPath();
        ctx2d.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx2d.fill();
      }

      // Flammes propulseurs / turbo
      for (const fl of pilot.flameTrail) {
        const pt = worldToScreen(fl.x, fl.y, cState);
        const t = clamp(fl.life / (fl.turbo ? 0.32 : 0.2), 0, 1);
        ctx2d.fillStyle = fl.turbo
          ? `rgba(255, ${Math.round(140 + 110 * t)}, 50, ${(0.82 * t).toFixed(2)})`
          : `rgba(56, 214, 255, ${(0.65 * t).toFixed(2)})`;
        ctx2d.beginPath();
        ctx2d.arc(pt.x, pt.y, fl.r * (0.4 + 0.6 * t), 0, Math.PI * 2);
        ctx2d.fill();
      }

      // Dessin du vaisseau piloté
      const sp = worldToScreen(pilot.x, pilot.y, cState);
      ctx2d.save();
      ctx2d.translate(sp.x, sp.y);
      ctx2d.rotate(pilot.rot + cState.camRot);

      // Halo réactif
      ctx2d.fillStyle = boostActiveTimer > 0 ? "rgba(255, 168, 56, 0.28)" : "rgba(92, 235, 201, 0.22)";
      ctx2d.beginPath();
      ctx2d.arc(0, 0, boostActiveTimer > 0 ? 25 : 20, 0, Math.PI * 2);
      ctx2d.fill();

      // Flèche directionnelle avant
      ctx2d.strokeStyle = "rgba(253, 224, 71, 0.85)";
      ctx2d.lineWidth = 2;
      ctx2d.beginPath();
      ctx2d.moveTo(20, 0);
      ctx2d.lineTo(29, 0);
      ctx2d.stroke();

      // Coque stylisée (orientée +X)
      ctx2d.fillStyle = preset.color;
      ctx2d.strokeStyle = "#e6f6ff";
      ctx2d.lineWidth = 2;
      ctx2d.beginPath();
      ctx2d.moveTo(18, 0);
      ctx2d.lineTo(-9, -13);
      ctx2d.lineTo(-14, -7);
      ctx2d.lineTo(-10, 0);
      ctx2d.lineTo(-14, 7);
      ctx2d.lineTo(-9, 13);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.stroke();

      // Cockpit
      ctx2d.fillStyle = preset.accent;
      ctx2d.beginPath();
      ctx2d.ellipse(4, 0, 7, 4.2, 0, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.fillStyle = "rgba(186, 230, 253, 0.72)";
      ctx2d.beginPath();
      ctx2d.ellipse(5.5, -1, 3.2, 1.6, 0, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();

      renderFullscreenOverlay(ctx2d, cState, layout);
    }

    function renderFullscreenOverlay(ctx2d, cState, layout) {
      const w = cState.w;
      const h = cState.h;
      if (controlType === "split_touch") {
        ctx2d.save();
        ctx2d.strokeStyle = "rgba(56, 214, 255, 0.24)";
        ctx2d.lineWidth = 1.5;
        ctx2d.beginPath(); ctx2d.moveTo(w * 0.5, 0); ctx2d.lineTo(w * 0.5, h * 0.8); ctx2d.stroke();
        ctx2d.fillStyle = "rgba(174, 240, 255, 0.52)";
        ctx2d.font = "700 12px system-ui, sans-serif";
        ctx2d.textAlign = "center";
        ctx2d.fillText("◀ GAUCHE", w * 0.25, h * 0.5);
        ctx2d.fillText("DROITE ▶", w * 0.75, h * 0.5);
        ctx2d.fillStyle = "rgba(248, 113, 113, 0.22)";
        ctx2d.fillRect(0, h * 0.8, w, h * 0.2);
        ctx2d.fillStyle = "rgba(254, 202, 202, 0.8)";
        ctx2d.fillText("FREIN / MARCHE ARRIÈRE", w * 0.5, h * 0.9);
        ctx2d.restore();
      } else if (controlType === "floating_n_way") {
        const count = Math.max(2, nWayDirections || 4);
        const stepAng = (Math.PI * 2) / count;
        const radius = 78;
        const deadzone = 16;
        ctx2d.save();
        if (nWayTouchId === null) {
          const hx = w * 0.5;
          const hy = h * 0.84;
          ctx2d.fillStyle = "rgba(16, 25, 43, 0.62)";
          ctx2d.beginPath();
          if (ctx2d.roundRect) ctx2d.roundRect(hx - 92, hy - 15, 184, 30, 15);
          else ctx2d.rect(hx - 92, hy - 15, 184, 30);
          ctx2d.fill();
          ctx2d.strokeStyle = "rgba(56, 214, 255, 0.48)"; ctx2d.lineWidth = 1.2; ctx2d.stroke();
          ctx2d.fillStyle = "#aef0ff"; ctx2d.font = "700 11px system-ui, sans-serif"; ctx2d.textAlign = "center";
          ctx2d.fillText(`GLISSEZ ICI (${count} DIRECTIONS)`, hx, hy + 4);
        } else {
          ctx2d.fillStyle = "rgba(16, 25, 43, 0.72)";
          ctx2d.beginPath(); ctx2d.arc(nWayOrigin.x, nWayOrigin.y, radius, 0, Math.PI * 2); ctx2d.fill();
          if (nWaySector !== -1) {
            const midAng = nWaySector * stepAng;
            ctx2d.fillStyle = "rgba(56, 214, 255, 0.45)";
            ctx2d.beginPath(); ctx2d.moveTo(nWayOrigin.x, nWayOrigin.y);
            ctx2d.arc(nWayOrigin.x, nWayOrigin.y, radius, midAng - stepAng * 0.5, midAng + stepAng * 0.5);
            ctx2d.closePath(); ctx2d.fill();
          }
          ctx2d.strokeStyle = "rgba(255,255,255,0.3)"; ctx2d.lineWidth = 1.5;
          for (let i = 0; i < count; i++) {
            const divAng = (i + 0.5) * stepAng;
            ctx2d.beginPath();
            ctx2d.moveTo(nWayOrigin.x + Math.cos(divAng) * deadzone, nWayOrigin.y + Math.sin(divAng) * deadzone);
            ctx2d.lineTo(nWayOrigin.x + Math.cos(divAng) * radius, nWayOrigin.y + Math.sin(divAng) * radius);
            ctx2d.stroke();
          }
          ctx2d.strokeStyle = "#38d6ff"; ctx2d.lineWidth = 2;
          ctx2d.beginPath(); ctx2d.arc(nWayOrigin.x, nWayOrigin.y, radius, 0, Math.PI * 2); ctx2d.stroke();
          const dx = nWayCurrent.x - nWayOrigin.x;
          const dy = nWayCurrent.y - nWayOrigin.y;
          const d = Math.hypot(dx, dy);
          const cl = Math.min(d, radius);
          const px = nWayOrigin.x + (d > 0 ? (dx / d) * cl : 0);
          const py = nWayOrigin.y + (d > 0 ? (dy / d) * cl : 0);
          ctx2d.fillStyle = "#38d6ff";
          ctx2d.beginPath(); ctx2d.arc(px, py, 18, 0, Math.PI * 2); ctx2d.fill();
          ctx2d.strokeStyle = "#e6f4ff"; ctx2d.lineWidth = 2; ctx2d.stroke();
        }
        ctx2d.restore();
      } else if (controlType === "slingshot") {
        const sp = worldToScreen(pilot.x, pilot.y, cState);
        ctx2d.save();
        if (slingshotSnapFlash > 0) {
          const fp = worldToScreen(slingshotSnapPos.x, slingshotSnapPos.y, cState);
          const waveR = 22 + (1 - slingshotSnapFlash) * 58;
          ctx2d.strokeStyle = `rgba(56, 214, 255, ${(slingshotSnapFlash * 0.72).toFixed(2)})`;
          ctx2d.lineWidth = 3;
          ctx2d.beginPath(); ctx2d.arc(fp.x, fp.y, waveR, 0, Math.PI * 2); ctx2d.stroke();
        }
        if (slingshotTouchId === null) {
          if (Math.hypot(pilot.vx, pilot.vy) < 60) {
            const pulse = 0.5 + 0.5 * Math.sin(slingshotPulse * 4);
            ctx2d.strokeStyle = `rgba(56, 214, 255, ${(0.35 + pulse * 0.35).toFixed(2)})`;
            ctx2d.lineWidth = 2;
            ctx2d.beginPath(); ctx2d.arc(sp.x, sp.y, 30 + pulse * 6, 0, Math.PI * 2); ctx2d.stroke();
            ctx2d.fillStyle = "#aef0ff";
            ctx2d.font = "700 11.5px system-ui, sans-serif";
            ctx2d.textAlign = "center";
            ctx2d.fillText("TIRER POUR LANCER", sp.x, sp.y - 40);
          }
          ctx2d.restore();
          return;
        }

        const t = getSlingshotTension();
        const hx = sp.x - slingshotPull.x;
        const hy = sp.y - slingshotPull.y;
        ctx2d.strokeStyle = "rgba(255,255,255,0.16)"; ctx2d.lineWidth = 1.5;
        ctx2d.beginPath(); ctx2d.arc(sp.x, sp.y, slingshotCfg.maxPull, 0, Math.PI * 2); ctx2d.stroke();
        ctx2d.strokeStyle = "rgba(56, 214, 255, 0.36)";
        ctx2d.beginPath(); ctx2d.arc(sp.x, sp.y, SLINGSHOT_DEADZONE, 0, Math.PI * 2); ctx2d.stroke();

        let r; let g; let b;
        if (t < 0.5) {
          const k = t * 2;
          r = Math.round(56 + (253 - 56) * k);
          g = Math.round(214 + (224 - 214) * k);
          b = Math.round(255 + (71 - 255) * k);
        } else {
          const k = (t - 0.5) * 2;
          r = Math.round(253 + (248 - 253) * k);
          g = Math.round(224 + (113 - 224) * k);
          b = Math.round(71 + (113 - 71) * k);
        }
        const bandRgb = `${r},${g},${b}`;

        if (t > 0.02) {
          const wDir = getSlingshotWorldDir(cState);
          const dirX = wDir ? wDir.x : Math.cos(pilot.rot);
          const dirY = wDir ? wDir.y : Math.sin(pilot.rot);
          const launchSpd = computeSlingshotLaunchSpeed(t);
          let simVx = pilot.vx * 0.2 + dirX * launchSpd;
          let simVy = pilot.vy * 0.2 + dirY * launchSpd;
          let simX = pilot.x;
          let simY = pilot.y;
          const dtStep = 0.05;
          const dampStep = Math.pow(slingshotCfg.friction, dtStep * 60);
          const maxR = (layout && layout.config && layout.config.sizeMode === "limited")
            ? Math.max(200, (layout.config.mapRadius || 2000) - 140)
            : 0;
          for (let sIdx = 0; sIdx < 14; sIdx++) {
            simVx *= dampStep;
            simVy *= dampStep;
            simX += simVx * dtStep;
            simY += simVy * dtStep;
            if (maxR > 0) {
              const d = Math.hypot(simX, simY);
              if (d > maxR && d > 0.001) {
                const nx = simX / d;
                const ny = simY / d;
                simX = nx * maxR;
                simY = ny * maxR;
                const vn = simVx * nx + simVy * ny;
                if (vn > 0) {
                  simVx -= (1 + slingshotCfg.bounce) * vn * nx;
                  simVy -= (1 + slingshotCfg.bounce) * vn * ny;
                }
              }
            }
            const ptScr = worldToScreen(simX, simY, cState);
            const frac = sIdx / 14;
            ctx2d.fillStyle = `rgba(${bandRgb},${(0.85 - frac * 0.65).toFixed(2)})`;
            ctx2d.beginPath();
            ctx2d.arc(ptScr.x, ptScr.y, 5.2 - frac * 3.0, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }

        const pLen = Math.hypot(slingshotPull.x, slingshotPull.y);
        const pdx = pLen > 0.001 ? slingshotPull.x / pLen : Math.cos(pilot.rot);
        const pdy = pLen > 0.001 ? slingshotPull.y / pLen : Math.sin(pilot.rot);
        const perpX = -pdy;
        const perpY = pdx;
        ctx2d.lineCap = "round";
        ctx2d.strokeStyle = `rgb(${bandRgb})`;
        ctx2d.lineWidth = 6.5 - t * 3.0;
        ctx2d.beginPath();
        ctx2d.moveTo(sp.x + perpX * 11, sp.y + perpY * 11);
        ctx2d.lineTo(hx, hy);
        ctx2d.moveTo(sp.x - perpX * 11, sp.y - perpY * 11);
        ctx2d.lineTo(hx, hy);
        ctx2d.stroke();

        ctx2d.fillStyle = `rgba(${bandRgb},0.92)`;
        ctx2d.beginPath(); ctx2d.arc(hx, hy, 14, 0, Math.PI * 2); ctx2d.fill();
        ctx2d.strokeStyle = "#e6f4ff"; ctx2d.lineWidth = 2; ctx2d.stroke();
        ctx2d.fillStyle = "#e6f4ff"; ctx2d.font = "700 11px system-ui, sans-serif"; ctx2d.textAlign = "center";
        ctx2d.fillText(t > 0 ? `${Math.round(t * 100)}%` : "ANNULER", hx, hy + 26);
        ctx2d.restore();
      }
    }

    function frameLoop(now) {
      if (!active || (typeof isActive === "function" && !isActive())) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastTs || now)) / 1000));
      lastTs = now;
      const layout = typeof getLayout === "function" ? getLayout() : null;
      updateInputControls();
      updatePhysics(dt, layout);
      render(layout);
      rafId = requestAnimationFrame(frameLoop);
    }

    // Listeners UI barre & canvas
    ctrlSelectEl.addEventListener("change", () => {
      controlType = ctrlSelectEl.value;
      writeStorage(STORAGE_KEYS.ctrl, controlType);
      clearTouchInputs();
      syncTopControlsUi();
      buildExternalControls();
    });
    presetSelectEl.addEventListener("change", () => {
      presetId = presetSelectEl.value;
      writeStorage(STORAGE_KEYS.preset, presetId);
    });
    nWaySelectEl.addEventListener("change", () => {
      nWayDirections = Number(nWaySelectEl.value) || 4;
      writeStorage(STORAGE_KEYS.nWay, nWayDirections);
      if (controlType === "fixed_bottom_n_way") buildExternalControls();
    });
    camRotBtnEl.addEventListener("click", () => {
      cameraRotates = !cameraRotates;
      writeStorage(STORAGE_KEYS.camRot, cameraRotates ? "1" : "0");
      syncTopControlsUi();
    });
    zoomOutBtnEl.addEventListener("click", () => {
      cam.zoom = clamp(cam.zoom / 1.28, MIN_ZOOM, MAX_ZOOM);
    });
    zoomInBtnEl.addEventListener("click", () => {
      cam.zoom = clamp(cam.zoom * 1.28, MIN_ZOOM, MAX_ZOOM);
    });
    landBtnEl.addEventListener("click", () => {
      if (typeof onLandRequested === "function") onLandRequested();
    });
    boostFloatEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerBoost();
    });

    canvas.addEventListener("wheel", (e) => {
      if (!active) return;
      e.preventDefault();
      const factor = e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : (e.deltaY < 0 ? 1.18 : 1 / 1.18);
      cam.zoom = clamp(cam.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    }, { passive: false });

    canvas.addEventListener("pointerdown", (e) => {
      if (!active) return;
      const rect = canvas.getBoundingClientRect();
      const id = e.pointerId !== undefined ? e.pointerId : 99;
      const px = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
      const py = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
      touches[id] = { id, x: px, y: py };

      if (controlType === "slingshot" && slingshotTouchId === null) {
        slingshotAimCamRot = cameraRotates ? (-pilot.rot - Math.PI * 0.5) : 0;
        slingshotTouchId = id;
        const sp = worldToScreen(pilot.x, pilot.y, getCameraState());
        if (Math.hypot(px - sp.x, py - sp.y) <= 75) {
          slingshotAnchor = { x: sp.x, y: sp.y };
        } else {
          slingshotAnchor = { x: px, y: py };
        }
        slingshotPull = { x: 0, y: 0 };
      }
    });

    function onWindowPointerMove(e) {
      if (!active) return;
      const id = e.pointerId !== undefined ? e.pointerId : 99;
      if (!touches[id]) return;
      const rect = canvas.getBoundingClientRect();
      touches[id].x = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
      touches[id].y = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
      if (controlType === "slingshot" && id === slingshotTouchId) {
        let dx = slingshotAnchor.x - touches[id].x;
        let dy = slingshotAnchor.y - touches[id].y;
        const d = Math.hypot(dx, dy);
        if (d > slingshotCfg.maxPull && d > 0) {
          dx = (dx / d) * slingshotCfg.maxPull;
          dy = (dy / d) * slingshotCfg.maxPull;
        }
        slingshotPull = { x: dx, y: dy };
      }
    }

    function onWindowPointerUp(e) {
      if (!active) return;
      const id = e.pointerId !== undefined ? e.pointerId : 99;
      delete touches[id];
      if (id === nWayTouchId) {
        nWayTouchId = null;
        nWaySector = -1;
      }
      if (id === slingshotTouchId) {
        const t = getSlingshotTension();
        const wDir = getSlingshotWorldDir(getCameraState());
        if (t > 0 && wDir) {
          const launchSpd = computeSlingshotLaunchSpeed(t);
          pilot.vx = pilot.vx * 0.2 + wDir.x * launchSpd;
          pilot.vy = pilot.vy * 0.2 + wDir.y * launchSpd;
          const maxCap = Math.max(slingshotCfg.power * 1.8, 2800);
          const curSpd = Math.hypot(pilot.vx, pilot.vy);
          if (curSpd > maxCap) {
            pilot.vx = (pilot.vx / curSpd) * maxCap;
            pilot.vy = (pilot.vy / curSpd) * maxCap;
          }
          pilot.rot = Math.atan2(wDir.y, wDir.x);
          slingshotSnapFlash = 1.0;
          slingshotSnapPos = { x: pilot.x, y: pilot.y };
        }
        slingshotTouchId = null;
        slingshotPull = { x: 0, y: 0 };
      }
    }

    function onWindowKeyDown(e) {
      if (!active) return;
      if (e.key === "Escape") return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      const firstPress = !keys[e.code];
      keys[e.code] = true;
      if (firstPress && (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE")) {
        triggerBoost();
      }
    }

    function onWindowKeyUp(e) {
      if (!active && !keys[e.code]) return;
      keys[e.code] = false;
    }

    canvas.addEventListener("touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    function activate() {
      const startPos = (typeof getShipPos === "function" ? getShipPos() : null) || { x: 0, y: 0 };
      pilot.x = Number(startPos.x || 0);
      pilot.y = Number(startPos.y || 0);
      pilot.vx = 0;
      pilot.vy = 0;
      pilot.steerInput = 0;
      pilot.throttleInput = 0;
      pilot.handbrakeInput = false;
      pilot.targetHeadingAngle = null;
      pilot.isDrifting = false;
      pilot.skidMarks = [];
      pilot.flameTrail = [];
      cam.x = pilot.x;
      cam.y = pilot.y;
      cam.camRot = cameraRotates ? (-pilot.rot - Math.PI * 0.5) : 0;
      lastNotifiedX = pilot.x;
      lastNotifiedY = pilot.y;
      boostActiveTimer = 0;
      boostCooldown = 0;
      clearTouchInputs();
      for (const k of Object.keys(keys)) keys[k] = false;

      if (!active) {
        active = true;
        window.addEventListener("pointermove", onWindowPointerMove);
        window.addEventListener("pointerup", onWindowPointerUp);
        window.addEventListener("pointercancel", onWindowPointerUp);
        window.addEventListener("keydown", onWindowKeyDown);
        window.addEventListener("keyup", onWindowKeyUp);
      }

      syncTopControlsUi();
      buildExternalControls();
      const layout = typeof getLayout === "function" ? getLayout() : null;
      updateTelemetry(layout);
      if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(frameLoop);
      }
    }

    function deactivate() {
      if (!active) return;
      active = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
      window.removeEventListener("keydown", onWindowKeyDown);
      window.removeEventListener("keyup", onWindowKeyUp);
      clearExternalUI();
      clearTouchInputs();
      for (const k of Object.keys(keys)) keys[k] = false;
      pilot.vx = 0;
      pilot.vy = 0;
      pilot.isDrifting = false;
    }

    function resize() {
      if (!active) return;
      syncCanvasResolution();
    }

    return {
      activate,
      deactivate,
      resize,
    };
  };
})();
