// Zone de Verrouillage — Scanner (games/zone_verrouillage/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function isInside(ax, ay, rx, ry, rw, rh) {
    return !(ax < rx || ay < ry || ax > rx + rw || ay > ry + rh);
  }

  function isOver(ax, ay, aw, ah, rx, ry, rw, rh) {
    return !((ax + aw < rx - rw) || (ay + ah < ry - rh) || (ax - aw > rx + rw) || (ay - ah > ry + rh));
  }

  function computeLayout(s) {
    const W = s.W || 600;
    const H = s.H || 600;
    const top = getSafeTop(s);
    const hudY = Math.round(top + 20);
    const padX = Math.max(20, Math.round(W * 0.05));
    const barH = 52;
    const barY = H - barH - 12;
    const zx = padX;
    const zy = top + 42;
    const zw = Math.max(180, W - padX * 2);
    const zh = Math.max(180, barY - zy - 10);

    s.layout = { hudY, zx, zy, zw, zh, barY, barH };
  }

  function spawnCapsule(s) {
    const lay = s.layout;
    const margin = 32;
    const gx = lay.zx + margin + Math.random() * Math.max(40, lay.zw - margin * 2);
    const gy = lay.zy + margin + Math.random() * Math.max(40, lay.zh - margin * 2);
    const spd = 82 + s.lockedCount * 16;
    const ang = Math.random() * Math.PI * 2;
    s.gx = gx;
    s.gy = gy;
    s.gvx = Math.cos(ang) * spd;
    s.gvy = Math.sin(ang) * spd;

    let sig = "";
    for (let i = 0; i < 20; i++) sig += Math.floor(Math.random() * 10);
    s.sigText = sig;
  }

  function spawnJammer(s, speedMul) {
    const lay = s.layout;
    const margin = 28;
    const x = lay.zx + margin + Math.random() * Math.max(40, lay.zw - margin * 2);
    const y = lay.zy + margin + Math.random() * Math.max(40, lay.zh - margin * 2);
    const spd = (68 + Math.random() * 28) * (speedMul || 1);
    const ang = Math.random() * Math.PI * 2;
    s.jammers.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 13
    });
  }

  function addPop(s, x, y, col) {
    s.pops.push({ x, y, r: 16, life: 1, col });
  }

  window.DinoAlienGames.register("zone_verrouillage", {
    init(env) {
      const p = env.params || {};
      const targetLocks = Math.max(3, Math.min(12, Math.floor(Number(p.targetLocks) || 7)));
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const state = {
        W,
        H,
        safeTop,
        targetLocks,
        cx: W * 0.5,
        cy: (safeTop + 42 + H - 64) * 0.5,
        gx: W * 0.6,
        gy: H * 0.5,
        gvx: 90,
        gvy: 70,
        jammers: [],
        pops: [],
        lockAlpha: 0,
        lockedCount: 0,
        sigText: "010110010110",
        inside: true,
        overlapping: false,
        jamCd: 0,
        jamsHit: 0,
        tickCd: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        layout: null
      };
      computeLayout(state);
      state.cx = state.layout.zx + state.layout.zw * 0.5;
      state.cy = state.layout.zy + state.layout.zh * 0.5;
      spawnCapsule(state);
      spawnJammer(state, 1);
      spawnJammer(state, 1.1);
      return state;
    },

    resize(s, W, H) {
      const oldLay = s.layout;
      s.W = W;
      s.H = H;
      computeLayout(s);
      const lay = s.layout;
      if (oldLay && oldLay.zw > 0 && oldLay.zh > 0) {
        const mapX = (x) => lay.zx + Math.max(0.05, Math.min(0.95, (x - oldLay.zx) / oldLay.zw)) * lay.zw;
        const mapY = (y) => lay.zy + Math.max(0.05, Math.min(0.95, (y - oldLay.zy) / oldLay.zh)) * lay.zh;
        s.cx = mapX(s.cx);
        s.cy = mapY(s.cy);
        s.gx = mapX(s.gx);
        s.gy = mapY(s.gy);
        for (const j of s.jammers) {
          j.x = mapX(j.x);
          j.y = mapY(j.y);
        }
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      if (!s.layout) computeLayout(s);
      const lay = s.layout;

      if (s.jamCd > 0) s.jamCd = Math.max(0, s.jamCd - dt);
      if (s.tickCd > 0) s.tickCd = Math.max(0, s.tickCd - dt);

      // Player scanner movement (keyboard + pointer/touch)
      const ms = 325 * dt;
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky) || 1;
        s.cx += (kx / len) * ms;
        s.cy += (ky / len) * ms;
      } else if (input.down) {
        const dx = input.x - s.cx;
        const dy = input.y - s.cy;
        const d = Math.hypot(dx, dy);
        if (d > 3) {
          const step = Math.min(d, 380 * dt);
          s.cx += (dx / d) * step;
          s.cy += (dy / d) * step;
        }
      }

      s.cx = Math.max(18, Math.min(s.W - 18, s.cx));
      s.cy = Math.max(lay.zy - 6, Math.min(lay.barY - 14, s.cy));

      // Moving dino capsule inside active arena
      s.gx += s.gvx * dt;
      s.gy += s.gvy * dt;
      if (s.gx < lay.zx + 22 || s.gx > lay.zx + lay.zw - 22) {
        s.gvx *= -1;
        s.gx = Math.max(lay.zx + 22, Math.min(lay.zx + lay.zw - 22, s.gx));
      }
      if (s.gy < lay.zy + 22 || s.gy > lay.zy + lay.zh - 22) {
        s.gvy *= -1;
        s.gy = Math.max(lay.zy + 22, Math.min(lay.zy + lay.zh - 22, s.gy));
      }

      // Red jammers
      for (const j of s.jammers) {
        j.x += j.vx * dt;
        j.y += j.vy * dt;
        if (j.x < lay.zx + 18 || j.x > lay.zx + lay.zw - 18) {
          j.vx *= -1;
          j.x = Math.max(lay.zx + 18, Math.min(lay.zx + lay.zw - 18, j.x));
        }
        if (j.y < lay.zy + 18 || j.y > lay.zy + lay.zh - 18) {
          j.vy *= -1;
          j.y = Math.max(lay.zy + 18, Math.min(lay.zy + lay.zh - 18, j.y));
        }

        const dj = Math.hypot(s.cx - j.x, s.cy - j.y);
        if (dj < 28 && s.jamCd <= 0) {
          s.jamCd = 0.85;
          s.jamsHit++;
          s.lockAlpha = Math.max(0, s.lockAlpha - 0.5);
          const nx = (s.cx - j.x) / (dj || 1);
          const ny = (s.cy - j.y) / (dj || 1);
          s.cx = Math.max(lay.zx + 14, Math.min(lay.zx + lay.zw - 14, s.cx + nx * 28));
          s.cy = Math.max(lay.zy + 14, Math.min(lay.zy + lay.zh - 14, s.cy + ny * 28));
          addPop(s, s.cx, s.cy, "#f87171");
          if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
        }
      }

      // Faithful hit.as AABB confinement & overlap check
      s.inside = isInside(s.cx, s.cy, lay.zx, lay.zy, lay.zw, lay.zh);
      s.overlapping = s.inside && isOver(s.cx, s.cy, 22, 22, s.gx, s.gy, 18, 18);

      if (s.overlapping) {
        s.lockAlpha = Math.min(1, s.lockAlpha + 1.35 * dt);
        if (s.tickCd <= 0) {
          s.tickCd = 0.14;
          if (api && api.audio && api.audio.playNote) {
            api.audio.playNote(440 + s.lockAlpha * 380, 0.05, "sine");
          }
        }
        if (s.lockAlpha >= 1) {
          s.lockedCount++;
          s.lockAlpha = 0;
          s.score += 45;
          api.addScore(45);
          s.dinosSaved += 1;
          api.saveDino(1);
          addPop(s, s.gx, s.gy, "#4ade80");
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();

          if (s.lockedCount === 3 && s.jammers.length < 3) {
            spawnJammer(s, 1.25);
          }

          if (s.lockedCount >= s.targetLocks && !s.ended) {
            const bonus = 100 + Math.round(Math.max(0, api.remaining || 0) * 4);
            s.score += bonus;
            api.addScore(bonus);
            s.dinosSaved += 2;
            api.saveDino(2);
            api.setProgress(1);
            s.ended = true;
            api.win("Toutes les capsules verrouillées !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.jamsHit === 0
            });
            return;
          } else {
            spawnCapsule(s);
          }
        }
      } else {
        s.lockAlpha = Math.max(0, s.lockAlpha - 0.5 * dt);
      }

      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].r += 75 * dt;
        s.pops[i].life -= 2.5 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      api.setProgress((s.lockedCount + s.lockAlpha * 0.85) / s.targetLocks);
    },

    draw(ctx, s, drawApi) {
      if (!s.layout) computeLayout(s);
      const lay = s.layout;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0b162a");
      bg.addColorStop(1, "#050a14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Active scan arena
      ctx.fillStyle = s.inside ? "rgba(56, 189, 248, 0.07)" : "rgba(248, 113, 113, 0.08)";
      ctx.fillRect(lay.zx, lay.zy, lay.zw, lay.zh);
      ctx.strokeStyle = s.inside ? "#38bdf8" : "#f87171";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(lay.zx, lay.zy, lay.zw, lay.zh);

      // Pops
      for (const pp of s.pops) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.strokeStyle = pp.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Red Jammers
      for (const j of s.jammers) {
        ctx.save();
        ctx.translate(j.x, j.y);
        ctx.rotate(s.time * 3.5);
        ctx.fillStyle = "rgba(239, 68, 68, 0.3)";
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = k % 2 === 0 ? j.r + 3 : j.r - 3;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Target Dino Capsule
      ctx.save();
      ctx.fillStyle = s.overlapping ? "rgba(74, 222, 128, 0.28)" : "rgba(250, 204, 21, 0.24)";
      ctx.strokeStyle = s.overlapping ? "#4ade80" : "#fde047";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(s.gx, s.gy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, s.gx, s.gy, { scale: 0.45, time: s.time });
      }
      if (s.overlapping) {
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2.4;
        ctx.strokeRect(s.gx - 22, s.gy - 22, 44, 44);
      }
      ctx.restore();

      // Player Scanner Ring
      if (s.jamCd <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        ctx.save();
        ctx.strokeStyle = s.overlapping ? "#4ade80" : "#38bdf8";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(s.cx, s.cy, 22, 0, Math.PI * 2);
        ctx.stroke();
        if (s.inside) {
          ctx.fillStyle = s.overlapping ? "rgba(74, 222, 128, 0.22)" : "rgba(56, 189, 248, 0.2)";
          ctx.beginPath();
          ctx.arc(s.cx, s.cy, 15, 0, Math.PI * 2);
          ctx.fill();
        }
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.cx, s.cy, { scale: 0.42, time: s.time });
        }
        ctx.restore();
      }

      // Telemetry readout bar (homage to hit.as deb.text & deb.alpha)
      ctx.fillStyle = "#101b30";
      ctx.fillRect(lay.zx, lay.barY, lay.zw, lay.barH);
      ctx.strokeStyle = "#2d5b7b";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lay.zx, lay.barY, lay.zw, lay.barH);

      ctx.fillStyle = "#4ade80";
      ctx.fillRect(lay.zx + 10, lay.barY + 9, (lay.zw - 20) * s.lockAlpha, 12);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.strokeRect(lay.zx + 10, lay.barY + 9, lay.zw - 20, 12);

      ctx.fillStyle = `rgba(186, 230, 253, ${0.35 + s.lockAlpha * 0.65})`;
      ctx.font = "700 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`SIG: ${s.sigText}  (${Math.round(s.lockAlpha * 100)}%)`, lay.zx + lay.zw * 0.5, lay.barY + 37);

      ctx.fillStyle = "#bae6fd";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`📡 LOCK ${s.lockedCount}/${s.targetLocks}   ⚡ ${Math.round(s.lockAlpha * 100)}%`, 18, hudY);
    }
  });
})();
