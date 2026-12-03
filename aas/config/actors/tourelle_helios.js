// Acteur : Tourelle Hélios (config/actors/tourelle_helios.js)
// Hostile : patrol -> aim (ligne de visée dorée) -> beam (rayon solaire rapide) -> overheat (vulnérable).
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const rays = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() { rays.length = 0; }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      facing: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 42),
      aggroRadius: Number(opts.aggroRadius || 290),
      hp: Math.max(1, Number(opts.hp || 56)),
      maxHp: Math.max(1, Number(opts.hp || 56)),
      tint: String(opts.tint || "#fbbf24"),
      state: "patrol",
      stateT: 0,
      hitFlash: 0,
    };
  }

  function updateOne(m, dt, _timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);

    const alien = env && env.alien;
    const dx = alien ? alien.x - m.x : 9999;
    const dy = alien ? alien.y - m.y : 9999;
    const dist = Math.hypot(dx, dy);
    m.stateT += safeDt;

    if (m.state === "patrol") {
      m.facing += safeDt * 0.9;
      m.x += Math.cos(m.facing) * 18 * safeDt;
      m.y += Math.sin(m.facing) * 18 * safeDt;
      if (alien && dist < m.aggroRadius) {
        m.state = "aim";
        m.stateT = 0;
        m.facing = Math.atan2(dy, dx);
      }
    } else if (m.state === "aim") {
      if (alien) m.facing = Math.atan2(dy, dx);
      if (m.stateT >= 0.65) {
        m.state = "beam";
        m.stateT = 0;
        rays.push({
          x: m.x,
          y: m.y,
          vx: Math.cos(m.facing) * 260,
          vy: Math.sin(m.facing) * 260,
          life: 1.25,
          col: "#fde047",
        });
      }
    } else if (m.state === "beam") {
      if (m.stateT >= 0.35) {
        m.state = "overheat";
        m.stateT = 0;
      }
    } else if (m.state === "overheat") {
      if (m.stateT >= 1.2) {
        m.state = "patrol";
        m.stateT = 0;
      }
    }
  }

  function updateEffects(dt, _timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const alien = env && env.alien;
    for (let i = rays.length - 1; i >= 0; i--) {
      const r = rays[i];
      r.x += r.vx * safeDt;
      r.y += r.vy * safeDt;
      r.life -= safeDt;
      if (alien && Math.hypot(r.x - alien.x, r.y - alien.y) < 20) {
        if (typeof env.applyAlienKnockback === "function") env.applyAlienKnockback(r.vx, r.vy, 44);
        rays.splice(i, 1);
        continue;
      }
      if (r.life <= 0) rays.splice(i, 1);
    }
  }

  function drawTurret(ctx, m, x, y, sc) {
    ctx.save();
    ctx.translate(x, y);
    if (m.state === "aim") {
      ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
      ctx.lineWidth = 2 * sc;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(m.facing) * 140 * sc, Math.sin(m.facing) * 140 * sc);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.rotate(m.facing);
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (m.state === "overheat" ? "#94a3b8" : m.tint);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.moveTo(18 * sc, 0);
    ctx.lineTo(-12 * sc, 13 * sc);
    ctx.lineTo(-7 * sc, 0);
    ctx.lineTo(-12 * sc, -13 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOne(ctx, m) {
    drawTurret(ctx, m, m.x, m.y, m.scale || 1);
    if (m.hp < m.maxHp) {
      const bw = 32;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(m.x - bw * 0.5, m.y - 26, bw, 5);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(m.x - bw * 0.5, m.y - 26, bw * clamp(m.hp / m.maxHp, 0, 1), 5);
    }
  }

  function draw25D(ctx, m, projectPoint, eased) {
    const pt = projectPoint(m.x, m.y, 4 * eased);
    drawTurret(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale);
  }

  function drawEffects(ctx) {
    for (const r of rays) {
      ctx.fillStyle = r.col;
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function applyDamageToOne(m, dmg) {
    const mult = m.state === "overheat" ? 1.5 : 1.0;
    m.hp = Math.max(0, m.hp - Number(dmg || 0) * mult);
    m.hitFlash = 1.0;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["tourelle_helios"] = {
    id: "tourelle_helios",
    name: "Tourelle Hélios",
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
