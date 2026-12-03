// Acteur : Graine-Origami Danseuse (config/actors/graine_danseuse.js)
// Graines pliées qui sautillent en chœur synchronisé et éclosent en fontaine de pétales lumineux.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const petals = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() { petals.length = 0; }

  function spawnPetals(x, y, col, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 36 + Math.random() * 54;
      petals.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.7, maxLife: 0.7, col });
    }
  }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      z: 0,
      scale: Number(opts.scale || 1),
      hp: Math.max(1, Number(opts.hp || 26)),
      maxHp: Math.max(1, Number(opts.hp || 26)),
      tint: String(opts.tint || "#fde047"),
      phase: rFn() * Math.PI * 2,
      hitFlash: 0,
      lastTouchMs: 0,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4);
    // Synchronisation douce de la phase sur un rythme commun
    const beat = (timeSec || 0) * 4.2;
    m.z = Math.max(0, Math.sin(beat + m.phase * 0.15)) * 16 * m.scale;
    m.x = m.homeX + Math.sin(beat * 0.35 + m.phase) * 14;
    m.y = m.homeY + Math.cos(beat * 0.35 + m.phase) * 10;

    const alien = env && env.alien;
    if (alien && Math.hypot(alien.x - m.x, alien.y - m.y) < 24 && Date.now() - m.lastTouchMs > 600) {
      m.lastTouchMs = Date.now();
      spawnPetals(m.x, m.y, m.tint, 8);
    }
  }

  function updateEffects(dt) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.life -= safeDt;
      if (p.life <= 0) petals.splice(i, 1);
    }
  }

  function drawSeed(ctx, m, x, y, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : m.tint;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.moveTo(0, -15 * sc);
    ctx.lineTo(11 * sc, 0);
    ctx.lineTo(0, 8 * sc);
    ctx.lineTo(-11 * sc, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#161326";
    ctx.beginPath();
    ctx.arc(-3 * sc, -2 * sc, 1.5 * sc, 0, Math.PI * 2);
    ctx.arc(3 * sc, -2 * sc, 1.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOne(ctx, m) {
    ctx.fillStyle = "rgba(16, 12, 26, 0.28)";
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 6, 10 * m.scale, 4 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSeed(ctx, m, m.x, m.y - m.z, m.scale || 1);
  }

  function draw25D(ctx, m, projectPoint, eased) {
    const pt = projectPoint(m.x, m.y, m.z * eased);
    drawSeed(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale);
  }

  function drawEffects(ctx) {
    for (const p of petals) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.col;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 4 * a, 2.2 * a, p.vx, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function applyDamageToOne(m, dmg) {
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    spawnPetals(m.x, m.y, m.tint, 12);
    return { hit: true, killed: m.hp <= 0 };
  }

  A["graine_danseuse"] = {
    id: "graine_danseuse",
    name: "Graine-Origami Danseuse",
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
