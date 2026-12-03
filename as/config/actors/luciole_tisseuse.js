// Acteur : Luciole Tisseuse (config/actors/luciole_tisseuse.js)
// Faune poétique qui vole en lemniscate, tisse un sillage lumineux et guide l'Alien vers les ressources proches.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const U = A.utils || {};

  const sparkles = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function reset() {
    sparkles.length = 0;
  }

  function spawnSparkles(x, y, col, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 30 + Math.random() * 55;
      sparkles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.55, maxLife: 0.55, col });
    }
  }

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      z: 18 + rFn() * 12,
      phase: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1) * (0.9 + rFn() * 0.25),
      hp: Math.max(1, Number(opts.hp || 20)),
      maxHp: Math.max(1, Number(opts.hp || 20)),
      tint: String(opts.tint || "#6ee7ff"),
      trail: [],
      guideTarget: null,
      hitFlash: 0,
      lastSparkMs: 0,
    };
  }

  function findNearestPickup(m, env) {
    if (!env || !env.chunks) return null;
    let best = null;
    let bestD = 380;
    for (const ch of env.chunks.values()) {
      if (!ch || !Array.isArray(ch.pickups)) continue;
      for (const p of ch.pickups) {
        if (!p || p.collected) continue;
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
    }
    return best;
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    const t = (timeSec || 0) * 1.4 + m.phase;
    const alien = env && env.alien;
    const distA = alien ? Math.hypot(alien.x - m.x, alien.y - m.y) : 9999;

    if (distA < 190) {
      if (!m.guideTarget || m.guideTarget.collected) {
        m.guideTarget = findNearestPickup(m, env);
      }
      if (m.guideTarget) {
        const tx = m.guideTarget.x + Math.cos(t * 2.2) * 26;
        const ty = m.guideTarget.y + Math.sin(t * 2.2) * 26;
        m.x += (tx - m.x) * clamp(safeDt * 2.2, 0, 1);
        m.y += (ty - m.y) * clamp(safeDt * 2.2, 0, 1);
      }
      if (distA < 34 && Date.now() - m.lastSparkMs > 450) {
        m.lastSparkMs = Date.now();
        spawnSparkles(m.x, m.y, m.tint, 7);
      }
    } else {
      // Vol poétique en lemniscate autour de son point d'attache
      const tx = m.homeX + Math.sin(t) * 44 * m.scale;
      const ty = m.homeY + Math.sin(t * 2) * 22 * m.scale;
      m.x += (tx - m.x) * clamp(safeDt * 3.5, 0, 1);
      m.y += (ty - m.y) * clamp(safeDt * 3.5, 0, 1);
    }
    m.z = 18 + Math.sin(t * 2.4) * 7;

    m.trail.push({ x: m.x, y: m.y, z: m.z });
    if (m.trail.length > 12) m.trail.shift();
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4);
  }

  function updateEffects(dt) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.life -= safeDt;
      if (s.life <= 0) sparkles.splice(i, 1);
    }
  }

  function drawOne(ctx, m, timeSec) {
    const sc = m.scale || 1;
    ctx.save();
    // Fil d'étoile tissé derrière la luciole
    if (m.trail.length >= 2) {
      ctx.strokeStyle = m.tint;
      ctx.lineWidth = 1.8 * sc;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(m.trail[0].x, m.trail[0].y - m.trail[0].z * 0.45);
      for (let i = 1; i < m.trail.length; i++) {
        ctx.lineTo(m.trail[i].x, m.trail[i].y - m.trail[i].z * 0.45);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Ombre au sol
    ctx.fillStyle = "rgba(12, 10, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 4, 8 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    const py = m.y - m.z * 0.5;
    const wing = Math.sin((timeSec || 0) * 18 + m.phase) * 0.5;

    ctx.translate(m.x, py);
    ctx.fillStyle = m.tint;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, 17 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Ailes translucides
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6 * sc, -4 * sc, 6 * sc, 3.2 * sc, -0.5 + wing, 0, Math.PI * 2);
    ctx.ellipse(6 * sc, -4 * sc, 6 * sc, 3.2 * sc, 0.5 - wing, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Corps luciole
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : "#fef08a";
    ctx.beginPath();
    ctx.arc(0, 0, 6.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function draw25D(ctx, m, projectPoint, eased, timeSec) {
    const g = projectPoint(m.x, m.y, 0);
    const pt = projectPoint(m.x, m.y, m.z * eased);
    const sc = (m.scale || 1) * pt.scale;
    ctx.save();
    ctx.fillStyle = "rgba(12, 10, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 8 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.tint;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 15 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fef08a";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 1.6 * pt.scale;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEffects(ctx) {
    for (const s of sparkles) {
      const a = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = s.col;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3 * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function applyDamageToOne(m, dmg) {
    m.hp = Math.max(0, m.hp - Number(dmg || 0));
    m.hitFlash = 1.0;
    spawnSparkles(m.x, m.y, m.tint, 10);
    return { hit: true, killed: m.hp <= 0 };
  }

  A["luciole_tisseuse"] = {
    id: "luciole_tisseuse",
    name: "Luciole Tisseuse",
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
