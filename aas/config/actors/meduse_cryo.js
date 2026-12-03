// Acteur : Méduse Cryogénique (config/actors/meduse_cryo.js)
// Neutre : flotte doucement avec filaments givrés ; riposte par un éventail de 3 cryo-spores si provoquée.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const spores = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() { spores.length = 0; }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      z: 14,
      phase: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 58),
      hp: Math.max(1, Number(opts.hp || 44)),
      maxHp: Math.max(1, Number(opts.hp || 44)),
      tint: String(opts.tint || "#7dd3fc"),
      hitFlash: 0,
      angryTimer: 0,
      fireCd: 0,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
    if (m.angryTimer > 0) m.angryTimer = Math.max(0, m.angryTimer - safeDt);
    if (m.fireCd > 0) m.fireCd = Math.max(0, m.fireCd - safeDt);

    const ang = m.phase + Math.sin(timeSec * 0.7 + m.phase) * 1.4;
    m.x += Math.cos(ang) * m.speed * 0.55 * safeDt;
    m.y += Math.sin(ang) * m.speed * 0.55 * safeDt;
    m.z = 14 + Math.sin(timeSec * 2.8 + m.phase) * 6;

    const alien = env && env.alien;
    if (m.angryTimer > 0 && alien && m.fireCd <= 0) {
      const dx = alien.x - m.x;
      const dy = alien.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 250 && d > 1) {
        m.fireCd = 1.4;
        const base = Math.atan2(dy, dx);
        for (const off of [-0.25, 0, 0.25]) {
          spores.push({ x: m.x, y: m.y, vx: Math.cos(base + off) * 155, vy: Math.sin(base + off) * 155, life: 1.5, col: "#7dd3fc" });
        }
      }
    }
  }

  function updateEffects(dt, _timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const alien = env && env.alien;
    for (let i = spores.length - 1; i >= 0; i--) {
      const s = spores[i];
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.life -= safeDt;
      if (alien && Math.hypot(s.x - alien.x, s.y - alien.y) < 20) {
        if (typeof env.applyAlienKnockback === "function") env.applyAlienKnockback(s.vx, s.vy, 30);
        spores.splice(i, 1);
        continue;
      }
      if (s.life <= 0) spores.splice(i, 1);
    }
  }

  function drawMedusa(ctx, m, x, y, sc, timeSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = m.angryTimer > 0 ? "#4ade80" : "#bae6fd";
    ctx.lineWidth = 2 * sc;
    for (const rx of [-8, -2, 3, 8]) {
      const sw = Math.sin((timeSec || 0) * 4.5 + rx + m.phase) * 3.5 * sc;
      ctx.beginPath();
      ctx.moveTo(rx * sc, 2 * sc);
      ctx.quadraticCurveTo(rx * sc + sw, 11 * sc, rx * sc - sw * 0.5, 19 * sc);
      ctx.stroke();
    }
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (m.angryTimer > 0 ? "#4ade80" : m.tint);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.ellipse(0, -3 * sc, 17 * sc, 12 * sc, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOne(ctx, m, timeSec) {
    ctx.fillStyle = "rgba(8, 20, 32, 0.25)";
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 9, 13 * m.scale, 5 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMedusa(ctx, m, m.x, m.y - m.z * 0.45, m.scale || 1, timeSec);
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec) {
    const pt = projectPoint(m.x, m.y, m.z * eased);
    drawMedusa(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale, timeSec);
  }

  function drawEffects(ctx) {
    for (const s of spores) {
      ctx.fillStyle = s.col;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function applyDamageToOne(m, dmg) {
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    m.angryTimer = 4.0;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["meduse_cryo"] = {
    id: "meduse_cryo",
    name: "Méduse Cryogénique",
    reset,
    create,
    updateOne,
    updateEffects,
    drawOne,
    drawEffects,
    draw25D,
    applyDamageToOne,
  };
})();
