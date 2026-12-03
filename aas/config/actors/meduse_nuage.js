// Acteur : Méduse-Nuage (config/actors/meduse_nuage.js)
// Neutre : sert de trampoline doux quand on la frôle ; si provoquée, tire 2 bulles lentes avant de se calmer.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const bubbles = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() { bubbles.length = 0; }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      z: 14,
      scale: Number(opts.scale || 1),
      hp: Math.max(1, Number(opts.hp || 40)),
      maxHp: Math.max(1, Number(opts.hp || 40)),
      tint: String(opts.tint || "#f9a8d4"),
      phase: rFn() * Math.PI * 2,
      angryTimer: 0,
      shootCd: 0,
      bounceCd: 0,
      hitFlash: 0,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4);
    if (m.bounceCd > 0) m.bounceCd = Math.max(0, m.bounceCd - safeDt);
    if (m.shootCd > 0) m.shootCd = Math.max(0, m.shootCd - safeDt);
    if (m.angryTimer > 0) m.angryTimer = Math.max(0, m.angryTimer - safeDt);

    const t = (timeSec || 0) * 1.1 + m.phase;
    m.x = m.homeX + Math.sin(t) * 28;
    m.y = m.homeY + Math.cos(t * 0.8) * 22;
    m.z = 14 + Math.sin(t * 2.2) * 6;

    const alien = env && env.alien;
    if (alien) {
      const dx = alien.x - m.x;
      const dy = alien.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 34 * m.scale && m.bounceCd <= 0) {
        m.bounceCd = 0.55;
        if (typeof env.applyAlienKnockback === "function") {
          env.applyAlienKnockback(dx, dy, 65);
        }
      }
      if (m.angryTimer > 0 && m.shootCd <= 0 && d < 280) {
        m.shootCd = 1.4;
        const baseA = Math.atan2(dy, dx);
        for (const off of [-0.22, 0.22]) {
          bubbles.push({
            x: m.x,
            y: m.y,
            vx: Math.cos(baseA + off) * 105,
            vy: Math.sin(baseA + off) * 105,
            life: 2.0,
            col: "#f472b6",
          });
        }
      }
    }
  }

  function updateEffects(dt, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const alien = env && env.alien;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.x += b.vx * safeDt;
      b.y += b.vy * safeDt;
      b.life -= safeDt;
      if (alien && Math.hypot(alien.x - b.x, alien.y - b.y) < 22) {
        if (typeof env.applyAlienKnockback === "function") {
          env.applyAlienKnockback(b.vx, b.vy, 34);
        }
        b.life = 0;
      }
      if (b.life <= 0) bubbles.splice(i, 1);
    }
  }

  function drawJelly(ctx, m, x, y, sc, timeSec) {
    const pulse = 1 + Math.sin((timeSec || 0) * 4 + m.phase) * 0.1;
    ctx.save();
    ctx.translate(x, y);
    // Rubans flottants
    ctx.strokeStyle = m.angryTimer > 0 ? "#fb7185" : "#a5f3fc";
    ctx.lineWidth = 2.2 * sc;
    for (const rx of [-7, 0, 7]) {
      const sw = Math.sin((timeSec || 0) * 5 + rx + m.phase) * 4 * sc;
      ctx.beginPath();
      ctx.moveTo(rx * sc, 2 * sc);
      ctx.quadraticCurveTo(rx * sc + sw, 12 * sc, rx * sc - sw * 0.6, 20 * sc);
      ctx.stroke();
    }
    // Ombrelle gonflable
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (m.angryTimer > 0 ? "#f43f5e" : m.tint);
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.ellipse(0, -4 * sc, 18 * sc * pulse, 12 * sc / pulse, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOne(ctx, m, timeSec) {
    ctx.fillStyle = "rgba(16, 12, 34, 0.25)";
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 8, 14 * m.scale, 6 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    drawJelly(ctx, m, m.x, m.y - m.z * 0.5, m.scale || 1, timeSec);
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec) {
    const pt = projectPoint(m.x, m.y, m.z * eased);
    drawJelly(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale, timeSec);
  }

  function drawEffects(ctx) {
    for (const b of bubbles) {
      ctx.fillStyle = b.col;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function applyDamageToOne(m, dmg) {
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    m.angryTimer = 4.5;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["meduse_nuage"] = {
    id: "meduse_nuage",
    name: "Méduse-Nuage",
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
