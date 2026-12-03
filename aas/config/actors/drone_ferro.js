// Acteur : Drone Ferro-Magnétique (config/actors/drone_ferro.js)
// Neutre : orbite paisible autour de son point d'origine ; riposte par une impulsion voltaïque brève s'il est frappé.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const bolts = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() { bolts.length = 0; }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      phase: rFn() * Math.PI * 2,
      orbitR: 28 + rFn() * 24,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 78),
      hp: Math.max(1, Number(opts.hp || 42)),
      maxHp: Math.max(1, Number(opts.hp || 42)),
      tint: String(opts.tint || "#38f2ff"),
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

    m.phase += safeDt * 1.4;
    const tx = m.homeX + Math.cos(m.phase) * m.orbitR;
    const ty = m.homeY + Math.sin(m.phase * 1.2) * m.orbitR * 0.72;
    m.x += (tx - m.x) * clamp(safeDt * 3.5, 0, 1);
    m.y += (ty - m.y) * clamp(safeDt * 3.5, 0, 1);

    const alien = env && env.alien;
    if (m.angryTimer > 0 && alien && m.fireCd <= 0) {
      const dx = alien.x - m.x;
      const dy = alien.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 270 && d > 1) {
        m.fireCd = 1.1;
        const ang = Math.atan2(dy, dx);
        bolts.push({ x: m.x, y: m.y, vx: Math.cos(ang) * 205, vy: Math.sin(ang) * 205, life: 1.4, col: "#fde047" });
      }
    }
  }

  function updateEffects(dt, _timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const alien = env && env.alien;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.x += b.vx * safeDt;
      b.y += b.vy * safeDt;
      b.life -= safeDt;
      if (alien && Math.hypot(b.x - alien.x, b.y - alien.y) < 20) {
        if (typeof env.applyAlienKnockback === "function") {
          env.applyAlienKnockback(b.vx, b.vy, 38);
        }
        bolts.splice(i, 1);
        continue;
      }
      if (b.life <= 0) bolts.splice(i, 1);
    }
  }

  function drawDrone(ctx, m, x, y, sc, timeSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = m.angryTimer > 0 ? "#fb923c" : m.tint;
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19 * sc, 7 * sc, Math.sin((timeSec || 0) * 2 + m.phase) * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, 11 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = m.angryTimer > 0 ? "#fb7185" : m.tint;
    ctx.beginPath();
    ctx.arc(0, 0, 5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOne(ctx, m, timeSec) {
    ctx.fillStyle = "rgba(8, 12, 24, 0.3)";
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 12, 12 * m.scale, 5 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    drawDrone(ctx, m, m.x, m.y - 6, m.scale || 1, timeSec);
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec) {
    const pt = projectPoint(m.x, m.y, 14 * eased);
    drawDrone(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale, timeSec);
  }

  function drawEffects(ctx) {
    for (const b of bolts) {
      ctx.fillStyle = b.col;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function applyDamageToOne(m, dmg) {
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    m.angryTimer = 4.2;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["drone_ferro"] = {
    id: "drone_ferro",
    name: "Drone Ferro-Magnétique",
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
