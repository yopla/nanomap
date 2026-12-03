// Acteur : Serpent de Fibre Optique (config/actors/serpent_fibre.js)
// Ambiance : 7 segments lumineux en ondulation sinusoïdale ; fuit gracieusement à l'approche de l'Alien.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() {}

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    const segs = [];
    for (let i = 0; i < 7; i++) segs.push({ x: wx - i * 8, y: wy });
    return {
      x: wx,
      y: wy,
      heading: rFn() * Math.PI * 2,
      phase: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 96),
      hp: Math.max(1, Number(opts.hp || 24)),
      maxHp: Math.max(1, Number(opts.hp || 24)),
      tint: String(opts.tint || "#34d399"),
      hitFlash: 0,
      segs,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);

    const alien = env && env.alien;
    let spd = m.speed;
    if (alien) {
      const dx = m.x - alien.x;
      const dy = m.y - alien.y;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 1) {
        m.heading = Math.atan2(dy, dx);
        spd *= 1.45;
      } else {
        m.heading += Math.sin(timeSec * 1.9 + m.phase) * safeDt * 1.8;
      }
    } else {
      m.heading += Math.sin(timeSec * 1.9 + m.phase) * safeDt * 1.8;
    }

    m.x += Math.cos(m.heading) * spd * safeDt;
    m.y += Math.sin(m.heading) * spd * safeDt;
    m.segs[0].x = m.x;
    m.segs[0].y = m.y;
    for (let i = 1; i < m.segs.length; i++) {
      const prev = m.segs[i - 1];
      const cur = m.segs[i];
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const spacing = 8 * m.scale;
      if (d > spacing) {
        cur.x = prev.x + (dx / d) * spacing;
        cur.y = prev.y + (dy / d) * spacing;
      }
    }
  }

  function drawOne(ctx, m, timeSec) {
    ctx.save();
    for (let i = m.segs.length - 1; i >= 0; i--) {
      const s = m.segs[i];
      const r = (7 - i * 0.65) * (m.scale || 1);
      ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (i === 0 ? "#fde047" : m.tint);
      ctx.globalAlpha = 1 - i * 0.08;
      ctx.strokeStyle = "#06201c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y + Math.sin((timeSec || 0) * 5 + i) * 1.5, Math.max(2.5, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec) {
    ctx.save();
    for (let i = m.segs.length - 1; i >= 0; i--) {
      const s = m.segs[i];
      const pt = projectPoint(s.x, s.y, (6 + Math.sin((timeSec || 0) * 5 + i) * 3) * eased);
      const r = (7 - i * 0.65) * (m.scale || 1) * pt.scale;
      ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (i === 0 ? "#fde047" : m.tint);
      ctx.globalAlpha = 1 - i * 0.08;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2.2, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  A["serpent_fibre"] = {
    id: "serpent_fibre",
    name: "Serpent de Fibre",
    reset,
    create,
    updateOne,
    drawOne,
    draw25D,
  };
})();
