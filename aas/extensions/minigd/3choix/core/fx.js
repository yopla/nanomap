// Effets visuels Canvas + chiffres flottants + screen-shake pour 3 Choix (extensions/minigd/3choix/core/fx.js)
(function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = 0;
  let lastTs = 0;

  function ensureCanvas() {
    if (canvas) return true;
    canvas = document.getElementById("fxCanvas");
    if (!canvas) return false;
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    return true;
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 600;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      updateAndDraw(dt);
      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        if (ctx && canvas) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function updateAndDraw(dt) {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= (1 - p.drag * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === "confetti") {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
      } else if (p.kind === "star") {
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang1 = (k * Math.PI * 2) / 5 - Math.PI / 2;
          const ang2 = ang1 + Math.PI / 5;
          const r1 = p.size;
          const r2 = p.size * 0.45;
          if (k === 0) ctx.moveTo(Math.cos(ang1) * r1, Math.sin(ang1) * r1);
          else ctx.lineTo(Math.cos(ang1) * r1, Math.sin(ang1) * r1);
          ctx.lineTo(Math.cos(ang2) * r2, Math.sin(ang2) * r2);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function burst(x, y, color, count, kind) {
    if (!ensureCanvas()) return;
    const total = count || 18;
    const palette = Array.isArray(color) ? color : [color || "#fbbf24", "#ffffff", "#38bdf8"];
    for (let i = 0; i < total; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 230;
      const life = 0.45 + Math.random() * 0.45;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        gravity: 340,
        drag: 1.8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        size: 4 + Math.random() * 5,
        color: palette[i % palette.length],
        kind: kind || (i % 3 === 0 ? "star" : "spark"),
        life,
        maxLife: life,
      });
    }
    startLoop();
  }

  function confettiRain(count) {
    if (!ensureCanvas()) return;
    const total = count || 55;
    const w = window.innerWidth || 800;
    const colors = ["#fbbf24", "#4ade80", "#38bdf8", "#f87171", "#a78bfa", "#ffffff"];
    for (let i = 0; i < total; i++) {
      const life = 1.1 + Math.random() * 0.9;
      particles.push({
        x: Math.random() * w,
        y: -15 - Math.random() * 50,
        vx: (Math.random() - 0.5) * 140,
        vy: 140 + Math.random() * 190,
        gravity: 160,
        drag: 0.7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        kind: "confetti",
        life,
        maxLife: life,
      });
    }
    startLoop();
  }

  function floatDelta(anchorEl, text, color) {
    if (!anchorEl || typeof document === "undefined") return;
    const rect = anchorEl.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "tc-float-delta";
    el.textContent = text;
    el.style.left = (rect.left + rect.width * 0.5) + "px";
    el.style.top = (rect.top + rect.height * 0.4) + "px";
    el.style.color = color || "#ffffff";
    document.body.appendChild(el);
    setTimeout(() => {
      if (el.parentElement) el.parentElement.removeChild(el);
    }, 850);
  }

  function shake(el, intensityPx, durationMs) {
    if (!el) return;
    const px = intensityPx || 6;
    const ms = durationMs || 220;
    const start = performance.now();
    const prev = el.style.transform || "";
    function step(now) {
      const t = (now - start) / ms;
      if (t >= 1) {
        el.style.transform = prev;
        return;
      }
      const amp = px * (1 - t);
      const dx = (Math.random() - 0.5) * 2 * amp;
      const dy = (Math.random() - 0.5) * 2 * amp;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  window.TroisChoixFX = {
    burst,
    confettiRain,
    floatDelta,
    shake,
  };
})();
