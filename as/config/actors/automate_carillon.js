// Acteur : Automate Carillon (config/actors/automate_carillon.js)
// Petit automate-cloche à 3 pattes qui marche en rythme et émet un anneau sonore télégraphié.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const rings = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function reset() { rings.length = 0; }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 76),
      aggroRadius: Number(opts.aggroRadius || 235),
      hp: Math.max(1, Number(opts.hp || 48)),
      maxHp: Math.max(1, Number(opts.hp || 48)),
      tint: String(opts.tint || "#f6ad55"),
      phase: rFn() * Math.PI * 2,
      chargeT: 0,
      ringing: false,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
    m.x += m.knockVx * safeDt;
    m.y += m.knockVy * safeDt;
    m.knockVx *= Math.exp(-8 * safeDt);
    m.knockVy *= Math.exp(-8 * safeDt);

    const alien = env && env.alien;
    const dx = alien ? alien.x - m.x : 9999;
    const dy = alien ? alien.y - m.y : 9999;
    const dist = Math.hypot(dx, dy);

    if (alien && dist < m.aggroRadius) {
      if (dist > 48) {
        // Marche cadencée sur le temps
        const pulse = 0.55 + 0.45 * Math.max(0, Math.sin((timeSec || 0) * 6 + m.phase));
        m.x += (dx / dist) * m.speed * pulse * safeDt;
        m.y += (dy / dist) * m.speed * pulse * safeDt;
      }
      if (dist < 105) {
        m.chargeT += safeDt;
        if (m.chargeT >= 1.35) {
          m.chargeT = 0;
          rings.push({ x: m.x, y: m.y, r: 12, maxR: 92 * m.scale, life: 0.45, maxLife: 0.45, col: "#fde047" });
          if (dist < 88 * m.scale && typeof env.applyAlienKnockback === "function") {
            env.applyAlienKnockback(dx, dy, 46);
          }
        }
      } else {
        m.chargeT = Math.max(0, m.chargeT - safeDt);
      }
    } else {
      m.chargeT = 0;
      const tx = m.homeX + Math.cos((timeSec || 0) * 0.9 + m.phase) * 38;
      const ty = m.homeY + Math.sin((timeSec || 0) * 0.9 + m.phase) * 38;
      m.x += (tx - m.x) * safeDt * 1.2;
      m.y += (ty - m.y) * safeDt * 1.2;
    }
  }

  function updateEffects(dt) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= safeDt;
      r.r += (r.maxR - 12) * (safeDt / r.maxLife);
      if (r.life <= 0) rings.splice(i, 1);
    }
  }

  function drawBody(ctx, m, x, y, sc, timeSec) {
    ctx.save();
    ctx.translate(x, y);
    // Télégraphe de l'onde sonore
    if (m.chargeT > 0.15) {
      const p = clamp(m.chargeT / 1.35, 0, 1);
      ctx.strokeStyle = "#fde047";
      ctx.globalAlpha = 0.25 + p * 0.55;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, (24 + p * 60) * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "rgba(16, 12, 26, 0.36)";
    ctx.beginPath();
    ctx.ellipse(0, 8 * sc, 16 * sc, 6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pattes pendulaires
    const step = Math.sin((timeSec || 0) * 8 + m.phase) * 4 * sc;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 3 * sc;
    for (const sx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(sx * sc, 0);
      ctx.lineTo(sx * sc, 10 * sc + (sx === 0 ? -step : step));
      ctx.stroke();
    }

    // Dôme cloche en laiton
    const tilt = Math.sin((timeSec || 0) * 6 + m.phase) * 0.08;
    ctx.rotate(tilt);
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : m.tint;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.moveTo(0, -24 * sc);
    ctx.quadraticCurveTo(15 * sc, -20 * sc, 16 * sc, 2 * sc);
    ctx.lineTo(-16 * sc, 2 * sc);
    ctx.quadraticCurveTo(-15 * sc, -20 * sc, 0, -24 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Œil-cadran central
    ctx.fillStyle = "#fff8e7";
    ctx.beginPath();
    ctx.arc(0, -8 * sc, 6.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#161326";
    ctx.beginPath();
    ctx.arc(0, -8 * sc, 2.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOne(ctx, m, timeSec) {
    drawBody(ctx, m, m.x, m.y, m.scale || 1, timeSec);
    if (m.hp < m.maxHp) {
      const bw = 32;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(m.x - bw * 0.5, m.y - 34, bw, 5);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(m.x - bw * 0.5, m.y - 34, bw * clamp(m.hp / m.maxHp, 0, 1), 5);
    }
  }

  function draw25D(ctx, m, projectPoint, _eased, timeSec) {
    const pt = projectPoint(m.x, m.y, 0);
    drawBody(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale, timeSec);
  }

  function drawEffects(ctx) {
    for (const r of rings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.strokeStyle = r.col;
      ctx.globalAlpha = a * 0.78;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function applyDamageToOne(m, dmg, kx = 0, ky = 0) {
    const kLen = Math.hypot(kx, ky);
    if (kLen > 0.01) {
      m.knockVx += (kx / kLen) * 140;
      m.knockVy += (ky / kLen) * 140;
    }
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["automate_carillon"] = {
    id: "automate_carillon",
    name: "Automate Carillon",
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
