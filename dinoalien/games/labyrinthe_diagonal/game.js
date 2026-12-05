// Labyrinthe Diagonal — Glisse Laser (games/labyrinthe_diagonal/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getClosePoint(px, py, a) {
    const ax = px - a.x0;
    const ay = py - a.y0;
    const bx = a.x1 - a.x0;
    const by = a.y1 - a.y0;
    let t = (ax * bx + ay * by) / (bx * bx + by * by || 1);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    return { x: a.x0 + bx * t, y: a.y0 + by * t };
  }

  function computeArena(s) {
    const W = s.W || 600;
    const H = s.H || 600;
    const top = getSafeTop(s);
    const ax = 14;
    const ay = top + 40;
    const aw = Math.max(200, W - 28);
    const ah = Math.max(200, H - ay - 14);
    s.arena = { ax, ay, aw, ah, hudY: Math.round(top + 20) };

    for (const seg of s.lines) {
      if (seg.border) continue;
      seg.x0 = ax + seg.nx0 * aw;
      seg.y0 = ay + seg.ny0 * ah;
      seg.x1 = ax + seg.nx1 * aw;
      seg.y1 = ay + seg.ny1 * ah;
    }

    // Update border segments
    if (s.borders && s.borders.length === 4) {
      s.borders[0].x0 = ax; s.borders[0].y0 = ay; s.borders[0].x1 = ax + aw; s.borders[0].y1 = ay;
      s.borders[1].x0 = ax; s.borders[1].y0 = ay + ah; s.borders[1].x1 = ax + aw; s.borders[1].y1 = ay + ah;
      s.borders[2].x0 = ax; s.borders[2].y0 = ay; s.borders[2].x1 = ax; s.borders[2].y1 = ay + ah;
      s.borders[3].x0 = ax + aw; s.borders[3].y0 = ay; s.borders[3].x1 = ax + aw; s.borders[3].y1 = ay + ah;
    }

    for (const o of s.orbs) {
      o.x = ax + o.nx * aw;
      o.y = ay + o.ny * ah;
    }
  }

  function generateLevel(s) {
    const ar = s.arena;
    const cx = ar.ax + ar.aw * 0.5;
    const cy = ar.ay + ar.ah * 0.5;

    s.ball = { cx, cy, vx: 0, vy: 0, rad: 14 };
    s.lines = [];
    s.borders = [
      { x0: ar.ax, y0: ar.ay, x1: ar.ax + ar.aw, y1: ar.ay, border: true, glow: 0 },
      { x0: ar.ax, y0: ar.ay + ar.ah, x1: ar.ax + ar.aw, y1: ar.ay + ar.ah, border: true, glow: 0 },
      { x0: ar.ax, y0: ar.ay, x1: ar.ax, y1: ar.ay + ar.ah, border: true, glow: 0 },
      { x0: ar.ax + ar.aw, y0: ar.ay, x1: ar.ax + ar.aw, y1: ar.ay + ar.ah, border: true, glow: 0 }
    ];

    const segCount = 20;
    let attempts = 0;
    while (s.lines.length < segCount && attempts < 360) {
      attempts++;
      const nx0 = 0.08 + Math.random() * 0.84;
      const ny0 = 0.08 + Math.random() * 0.84;
      const ang = Math.random() * Math.PI * 2;
      const nlen = 0.11 + Math.random() * 0.13;
      const nx1 = Math.max(0.05, Math.min(0.95, nx0 + Math.cos(ang) * nlen));
      const ny1 = Math.max(0.05, Math.min(0.95, ny0 + Math.sin(ang) * nlen));

      const seg = {
        nx0, ny0, nx1, ny1,
        x0: ar.ax + nx0 * ar.aw,
        y0: ar.ay + ny0 * ar.ah,
        x1: ar.ax + nx1 * ar.aw,
        y1: ar.ay + ny1 * ar.ah,
        border: false,
        glow: 0
      };
      const cp = getClosePoint(cx, cy, seg);
      if (Math.hypot(cx - cp.x, cy - cp.y) < 52) continue;
      s.lines.push(seg);
    }
    for (const b of s.borders) s.lines.push(b);

    s.orbs = [];
    let tries = 0;
    while (s.orbs.length < s.orbCount && tries < 700) {
      tries++;
      const nx = 0.07 + Math.random() * 0.86;
      const ny = 0.07 + Math.random() * 0.86;
      const ox = ar.ax + nx * ar.aw;
      const oy = ar.ay + ny * ar.ah;
      if (Math.hypot(ox - cx, oy - cy) < 58) continue;
      let ok = true;
      for (const seg of s.lines) {
        const cp = getClosePoint(ox, oy, seg);
        if (Math.hypot(ox - cp.x, oy - cp.y) < 25) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      if (s.orbs.some((o) => Math.hypot(o.x - ox, o.y - oy) < 42)) continue;
      s.orbs.push({ nx, ny, x: ox, y: oy, taken: false });
    }
    s.orbTotal = s.orbs.length;
  }

  function lineTest(s, api) {
    const m = s.ball;
    let touched = false;
    for (const a of s.lines) {
      const pt = getClosePoint(m.cx, m.cy, a);
      const d = Math.hypot(m.cx - pt.x, m.cy - pt.y);
      if (d > m.rad) continue;
      if (!a.border) touched = true;
      a.glow = 1;
      const ta = Math.atan2(pt.y - m.cy, pt.x - m.cx);
      m.cx += Math.cos(ta) * (d - m.rad);
      m.cy += Math.sin(ta) * (d - m.rad);
      const nx = Math.cos(ta);
      const ny = Math.sin(ta);
      const dot = m.vy * ny + m.vx * nx;
      if (dot > 0.35) {
        m.vx -= nx * dot;
        m.vy -= ny * dot;
      }
    }
    if (touched && s.bounceSfxCd <= 0) {
      s.bounceSfxCd = 0.14;
      if (api && api.audio && api.audio.playTick) api.audio.playTick();
    }
  }

  window.DinoAlienGames.register("labyrinthe_diagonal", {
    init(env) {
      const p = env.params || {};
      const orbCount = Math.max(4, Math.min(16, Math.floor(Number(p.orbCount) || 8)));
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const state = {
        W,
        H,
        safeTop,
        orbCount,
        orbTotal: orbCount,
        ball: { cx: W * 0.5, cy: H * 0.5, vx: 0, vy: 0, rad: 14 },
        lines: [],
        borders: [],
        orbs: [],
        trail: [],
        pops: [],
        ptrX: W * 0.5,
        ptrY: H * 0.5,
        ptrActive: false,
        bounceSfxCd: 0,
        collected: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        arena: null
      };
      computeArena(state);
      generateLevel(state);
      return state;
    },

    resize(s, W, H) {
      const oldAr = s.arena;
      s.W = W;
      s.H = H;
      computeArena(s);
      if (oldAr && oldAr.aw > 0 && oldAr.ah > 0) {
        const rx = (s.ball.cx - oldAr.ax) / oldAr.aw;
        const ry = (s.ball.cy - oldAr.ay) / oldAr.ah;
        s.ball.cx = s.arena.ax + Math.max(0.03, Math.min(0.97, rx)) * s.arena.aw;
        s.ball.cy = s.arena.ay + Math.max(0.03, Math.min(0.97, ry)) * s.arena.ah;
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      if (!s.arena) computeArena(s);
      if (s.bounceSfxCd > 0) s.bounceSfxCd = Math.max(0, s.bounceSfxCd - dt);

      const sc = dt * 60;
      const b = s.ball;

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      s.ptrX = input.x;
      s.ptrY = input.y;
      s.ptrActive = input.down;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky) || 1;
        b.vx += (kx / len) * 0.42 * sc;
        b.vy += (ky / len) * 0.42 * sc;
      } else if (input.down) {
        const ta = Math.atan2(input.y - b.cy, input.x - b.cx);
        const d = Math.hypot(input.x - b.cx, input.y - b.cy);
        let ms = 0.38;
        if (d < 24) {
          ms = 0;
          b.vx *= Math.pow(0.86, sc);
          b.vy *= Math.pow(0.86, sc);
        }
        b.vx += Math.cos(ta) * ms * sc;
        b.vy += Math.sin(ta) * ms * sc;
      }

      b.vx *= Math.pow(0.975, sc);
      b.vy *= Math.pow(0.975, sc);

      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 9) {
        b.vx = (b.vx / sp) * 9;
        b.vy = (b.vy / sp) * 9;
      }

      lineTest(s, api);
      b.cx += b.vx * sc;
      b.cy += b.vy * sc;
      lineTest(s, api);

      // Clamp safety inside arena
      const ar = s.arena;
      b.cx = Math.max(ar.ax + b.rad, Math.min(ar.ax + ar.aw - b.rad, b.cx));
      b.cy = Math.max(ar.ay + b.rad, Math.min(ar.ay + ar.ah - b.rad, b.cy));

      if (sp > 0.6) {
        s.trail.push({ x: b.cx, y: b.cy, life: 1 });
        if (s.trail.length > 16) s.trail.shift();
      }
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].life -= dt * 3.5;
        if (s.trail[i].life <= 0) s.trail.splice(i, 1);
      }

      for (const l of s.lines) {
        if (l.glow > 0) l.glow = Math.max(0, l.glow - dt * 2.5);
      }

      for (const o of s.orbs) {
        if (!o.taken && Math.hypot(b.cx - o.x, b.cy - o.y) < b.rad + 13) {
          o.taken = true;
          s.collected++;
          s.score += 30;
          api.addScore(30);
          if (s.collected % 2 === 0) {
            s.dinosSaved += 1;
            api.saveDino(1);
          }
          s.pops.push({ x: o.x, y: o.y, r: 10, life: 1 });
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        }
      }

      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].r += 65 * dt;
        s.pops[i].life -= 2.8 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      api.setProgress(s.collected / Math.max(1, s.orbTotal));

      if (s.collected >= s.orbTotal && !s.ended) {
        const rem = Math.max(0, api.remaining || 0);
        const bonus = 60 + Math.round(rem * 4);
        s.score += bonus;
        api.addScore(bonus);
        s.dinosSaved += 2;
        api.saveDino(2);
        api.setProgress(1);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        s.ended = true;
        api.win("Tous les noyaux dorés absorbés !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: rem >= 10
        });
      }
    },

    draw(ctx, s, drawApi) {
      if (!s.arena) computeArena(s);
      const ar = s.arena;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, "#0b2236");
      bg.addColorStop(1, "#040814");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Laser segments
      for (const w of s.lines) {
        ctx.beginPath();
        ctx.moveTo(w.x0, w.y0);
        ctx.lineTo(w.x1, w.y1);
        if (w.border) {
          ctx.strokeStyle = "#164e63";
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = w.glow > 0.05 ? `rgba(34, 211, 238, ${0.55 + w.glow * 0.45})` : "#475569";
          ctx.lineWidth = 2.8 + w.glow * 2.5;
        }
        ctx.stroke();
      }

      // Pops
      for (const pp of s.pops) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Golden orbs
      const pulse = 1 + Math.sin(s.time * 7) * 0.14;
      for (const o of s.orbs) {
        if (o.taken) continue;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 12 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(o.x, o.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#fde047";
        ctx.fill();
      }

      // Trail
      for (const t of s.trail) {
        ctx.fillStyle = `rgba(34, 211, 238, ${t.life * 0.25})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, s.ball.rad * 0.55 * t.life, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pull vector hint
      if (s.ptrActive && !s.ended) {
        ctx.beginPath();
        ctx.moveTo(s.ball.cx, s.ball.cy);
        ctx.lineTo(s.ptrX, s.ptrY);
        ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Ball with Alien Hero
      ctx.beginPath();
      ctx.arc(s.ball.cx, s.ball.cy, s.ball.rad, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 211, 238, 0.28)";
      ctx.fill();
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.ball.cx, s.ball.cy, { scale: 0.42, time: s.time });
      }

      ctx.fillStyle = "#a5f3fc";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`⚡ NOYAUX ${s.collected}/${s.orbTotal}`, 18, hudY);
    }
  });
})();
