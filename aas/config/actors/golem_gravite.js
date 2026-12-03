// Acteur : Golem Gravitaire (config/actors/golem_gravite.js)
// Hostile : patrol -> pull (anneau d'attraction télégraphié) -> burst (onde de choc repoussante) -> cooldown.
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() {}

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      facing: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 64),
      aggroRadius: Number(opts.aggroRadius || 255),
      hp: Math.max(1, Number(opts.hp || 64)),
      maxHp: Math.max(1, Number(opts.hp || 64)),
      tint: String(opts.tint || "#c084fc"),
      state: "patrol",
      stateT: 0,
      hitFlash: 0,
      burstRing: 0,
    };
  }

  function updateOne(m, dt, _timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
    if (m.burstRing > 0) m.burstRing = Math.max(0, m.burstRing - safeDt * 2.2);

    const alien = env && env.alien;
    const dx = alien ? alien.x - m.x : 9999;
    const dy = alien ? alien.y - m.y : 9999;
    const dist = Math.hypot(dx, dy);
    m.stateT += safeDt;

    if (m.state === "patrol") {
      m.facing += safeDt * 0.55;
      m.x += Math.cos(m.facing) * 26 * safeDt;
      m.y += Math.sin(m.facing) * 26 * safeDt;
      if (alien && dist < m.aggroRadius) {
        m.state = "pull";
        m.stateT = 0;
      }
    } else if (m.state === "pull") {
      if (alien && dist < 210 && dist > 36) {
        alien.x -= (dx / dist) * 52 * safeDt;
        alien.y -= (dy / dist) * 52 * safeDt;
      }
      if (m.stateT >= 0.75) {
        m.state = "burst";
        m.stateT = 0;
        m.burstRing = 1.0;
        if (alien && dist < 110 && typeof env.applyAlienKnockback === "function") {
          env.applyAlienKnockback(dx, dy, 66);
        }
      }
    } else if (m.state === "burst") {
      if (m.stateT >= 0.35) {
        m.state = "cooldown";
        m.stateT = 0;
      }
    } else if (m.state === "cooldown") {
      if (m.stateT >= 1.25) {
        m.state = "patrol";
        m.stateT = 0;
      }
    }
  }

  function drawGolem(ctx, m, x, y, sc) {
    ctx.save();
    ctx.translate(x, y);
    if (m.state === "pull") {
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2.2 * sc;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, (48 - m.stateT * 30) * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (m.burstRing > 0.05) {
      ctx.strokeStyle = "#38f2ff";
      ctx.globalAlpha = m.burstRing;
      ctx.lineWidth = 3 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, (1 - m.burstRing) * 95 * sc + 16 * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Anneau gravitaire + polygone rocheux
    ctx.strokeStyle = m.state === "cooldown" ? "#94a3b8" : "#e879f9";
    ctx.lineWidth = 3 * sc;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24 * sc, 9 * sc, 0.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (m.state === "cooldown" ? "#64748b" : m.tint);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * 16 * sc;
      const py = Math.sin(a) * 16 * sc;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOne(ctx, m) {
    drawGolem(ctx, m, m.x, m.y, m.scale || 1);
    if (m.hp < m.maxHp) {
      const bw = 34;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(m.x - bw * 0.5, m.y - 28, bw, 5);
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(m.x - bw * 0.5, m.y - 28, bw * clamp(m.hp / m.maxHp, 0, 1), 5);
    }
  }

  function draw25D(ctx, m, projectPoint, eased) {
    const pt = projectPoint(m.x, m.y, 8 * eased);
    drawGolem(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale);
  }

  function applyDamageToOne(m, dmg) {
    const mult = m.state === "cooldown" ? 1.5 : 1.0;
    m.hp = Math.max(0, m.hp - Number(dmg || 0) * mult);
    m.hitFlash = 1.0;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["golem_gravite"] = {
    id: "golem_gravite",
    name: "Golem Gravitaire",
    reset,
    create,
    updateOne,
    drawOne,
    draw25D,
    applyDamageToOne,
  };
})();
