// Acteur : Scarabée-Miroir (config/actors/scarabee_miroir.js)
// Hostile géométrique à bouclier frontal : glisse après télégraphe puis s'essouffle (vulnérable de dos/flanc).
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function reset() {}

  function create(wx, wy, rng, opts = {}) {
    const rFn = typeof rng === "function" ? rng : Math.random;
    return {
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      facing: rFn() * Math.PI * 2,
      scale: Number(opts.scale || 1),
      speed: Number(opts.speed || 105),
      aggroRadius: Number(opts.aggroRadius || 270),
      hp: Math.max(1, Number(opts.hp || 55)),
      maxHp: Math.max(1, Number(opts.hp || 55)),
      tint: String(opts.tint || "#38bdf8"),
      state: "patrol", // patrol | windup | dash | rest
      stateT: 0,
      dashVx: 0,
      dashVy: 0,
      hitFlash: 0,
      shieldFlash: 0,
    };
  }

  function updateOne(m, dt, timeSec, env) {
    const safeDt = clamp(dt || 0.016, 0, 0.05);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
    if (m.shieldFlash > 0) m.shieldFlash = Math.max(0, m.shieldFlash - safeDt * 3.5);

    const alien = env && env.alien;
    const dx = alien ? alien.x - m.x : 9999;
    const dy = alien ? alien.y - m.y : 9999;
    const dist = Math.hypot(dx, dy);
    m.stateT += safeDt;

    if (m.state === "patrol") {
      m.facing += safeDt * 0.7;
      m.x += Math.cos(m.facing) * 32 * safeDt;
      m.y += Math.sin(m.facing) * 32 * safeDt;
      if (alien && dist < m.aggroRadius) {
        m.state = "windup";
        m.stateT = 0;
        m.facing = Math.atan2(dy, dx);
      }
    } else if (m.state === "windup") {
      if (alien) m.facing = Math.atan2(dy, dx);
      if (m.stateT >= 0.55) {
        m.state = "dash";
        m.stateT = 0;
        m.dashVx = Math.cos(m.facing) * m.speed * 2.1;
        m.dashVy = Math.sin(m.facing) * m.speed * 2.1;
      }
    } else if (m.state === "dash") {
      m.x += m.dashVx * safeDt;
      m.y += m.dashVy * safeDt;
      if (alien && dist < 26 * m.scale && typeof env.applyAlienKnockback === "function") {
        env.applyAlienKnockback(dx, dy, 48);
      }
      if (m.stateT >= 0.48) {
        m.state = "rest";
        m.stateT = 0;
      }
    } else if (m.state === "rest") {
      if (m.stateT >= 1.1) {
        m.state = "patrol";
        m.stateT = 0;
      }
    }
  }

  function drawBeetle(ctx, m, x, y, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(m.facing);
    // Carapace-prisme losange
    ctx.fillStyle = m.hitFlash > 0.1 ? "#ffffff" : (m.state === "rest" ? "#94a3b8" : m.tint);
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.moveTo(20 * sc, 0);
    ctx.lineTo(0, 14 * sc);
    ctx.lineTo(-18 * sc, 0);
    ctx.lineTo(0, -14 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bouclier frontal irisé
    if (m.state !== "rest") {
      ctx.strokeStyle = m.shieldFlash > 0.1 ? "#fde047" : "#f9a8d4";
      ctx.lineWidth = (3.4 + m.shieldFlash * 2) * sc;
      ctx.beginPath();
      ctx.arc(4 * sc, 0, 17 * sc, -0.85, 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOne(ctx, m) {
    drawBeetle(ctx, m, m.x, m.y, m.scale || 1);
    if (m.hp < m.maxHp) {
      const bw = 32;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(m.x - bw * 0.5, m.y - 26, bw, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(m.x - bw * 0.5, m.y - 26, bw * clamp(m.hp / m.maxHp, 0, 1), 5);
    }
  }

  function draw25D(ctx, m, projectPoint) {
    const pt = projectPoint(m.x, m.y, 0);
    drawBeetle(ctx, m, pt.x, pt.y, (m.scale || 1) * pt.scale);
  }

  function applyDamageToOne(m, dmg, kx = 0, ky = 0) {
    let effDmg = Number(dmg || 0);
    const kLen = Math.hypot(kx, ky);
    if (m.state !== "rest" && kLen > 0.01) {
      // Un tir venant de devant (opposé à facing) frappe le bouclier
      const dot = (kx / kLen) * Math.cos(m.facing) + (ky / kLen) * Math.sin(m.facing);
      if (dot < -0.25) {
        effDmg *= 0.5;
        m.shieldFlash = 1.0;
      } else {
        effDmg *= 1.5;
      }
    } else if (m.state === "rest") {
      effDmg *= 1.5;
    }
    m.hp = Math.max(0, m.hp - effDmg);
    m.hitFlash = 1.0;
    return { hit: true, killed: m.hp <= 0 };
  }

  A["scarabee_miroir"] = {
    id: "scarabee_miroir",
    name: "Scarabée-Miroir",
    reset,
    create,
    updateOne,
    drawOne,
    draw25D,
    applyDamageToOne,
  };
})();
