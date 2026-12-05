// Dômes Élastiques — Pollens Dinos (games/domes_elastiques/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 380;
  const VH = 420;
  const NOTES = [293.66, 349.23, 392.0, 440.0, 523.25];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function makeDome(x, y, r, noteIdx) {
    return {
      x,
      y,
      r,
      amp: 0,
      vAmp: 0,
      phase: noteIdx * 1.2,
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
      rings: 6,
      segs: 16,
      noteIdx,
      hitFlash: 0
    };
  }

  function spawnPollen(s) {
    s.orbs.push({
      x: 34 + Math.random() * (VW - 68),
      y: 34 + Math.random() * (VH - 68),
      vx: (Math.random() - 0.5) * 44,
      vy: (Math.random() - 0.5) * 44,
      r: 7.5,
      age: 0,
      pulse: Math.random() * 6
    });
  }

  function spawnThorn(s) {
    const side = Math.floor(Math.random() * 4);
    let x = VW * 0.5;
    let y = 12;
    if (side === 0) { x = Math.random() * VW; y = 12; }
    else if (side === 1) { x = VW - 12; y = Math.random() * VH; }
    else if (side === 2) { x = Math.random() * VW; y = VH - 12; }
    else { x = 12; y = Math.random() * VH; }
    const target = s.domes[Math.floor(Math.random() * s.domes.length)] || { x: VW * 0.5, y: VH * 0.5 };
    const ang = Math.atan2(target.y - y, target.x - x) + (Math.random() - 0.5) * 0.3;
    const sp = 54 + Math.random() * 32;
    s.thorns.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      r: 9,
      rot: 0,
      repelled: false
    });
  }

  function pulseDome(s, d, api) {
    if (!d || s.ended) return;
    d.vAmp += 7.5;
    d.amp = Math.max(d.amp, 0.7);
    s.waves.push({ x: d.x + d.ox, y: d.y + d.oy, r: d.r * 0.35, maxR: d.r * 2.0, life: 1, col: "#34d399" });
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(NOTES[d.noteIdx % NOTES.length], 0.16, "triangle");
    }
  }

  function capturePollen(s, idx, api) {
    const o = s.orbs[idx];
    s.captured += 1;
    const pts = 25;
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    if (s.captured % 2 === 0) {
      s.dinosSaved += 1;
      if (api && api.saveDino) api.saveDino(1);
    }
    if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
    if (api && api.setProgress) api.setProgress(Math.min(1, s.captured / s.targetPollen));
    s.waves.push({ x: o.x, y: o.y, r: 4, maxR: 26, life: 1, col: "#fde047", visualOnly: true });
    s.orbs.splice(idx, 1);

    if (s.captured >= s.targetPollen && !s.ended) {
      const bonus = 80 + s.lives * 25;
      s.score += bonus;
      if (api && api.addScore) api.addScore(bonus);
      s.dinosSaved += 1;
      if (api && api.saveDino) api.saveDino(1);
      s.ended = true;
      if (api && api.win) {
        api.win("Tous les pollens capturés !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    }
  }

  window.DinoAlienGames.register("domes_elastiques", {
    init(env) {
      const p = (env && env.params) || {};
      const targetPollen = Math.max(5, Math.floor(Number(p.targetPollen) || 14));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        domes: [
          makeDome(112, 126, 56, 0),
          makeDome(268, 126, 56, 1),
          makeDome(112, 292, 56, 2),
          makeDome(268, 292, 56, 3)
        ],
        orbs: [],
        thorns: [],
        waves: [],
        ptr: { x: VW * 0.5, y: VH * 0.5, px: VW * 0.5, py: VH * 0.5 },
        activeDome: -1,
        targetPollen,
        captured: 0,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        spawnOrbT: 0,
        spawnThornT: 0,
        flashT: 0,
        time: 0,
        ended: false
      };
      for (let i = 0; i < 8; i++) spawnPollen(state);
      spawnThorn(state);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);

      const tr = getTransform(s, api);
      s.ptr.px = s.ptr.x;
      s.ptr.py = s.ptr.y;

      const vxPtr = Math.max(8, Math.min(VW - 8, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(8, Math.min(VH - 8, (input.y - tr.oy) / tr.scale));

      if (input.down || input.justDown || Math.hypot(input.dx, input.dy) > 0.5) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
      }

      // Clavier : déplacer curseur et déclencher onde sur action
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(16, Math.min(VW - 16, s.ptr.x + (kx / m) * 260 * dt));
        s.ptr.y = Math.max(16, Math.min(VH - 16, s.ptr.y + (ky / m) * 260 * dt));
      }

      // Tapoter / Glisser sur les 4 dômes
      if (input.justDown) {
        let bestIdx = 0;
        let bestD = Infinity;
        for (let i = 0; i < s.domes.length; i++) {
          const d = s.domes[i];
          const dist = Math.hypot(s.ptr.x - d.x, s.ptr.y - d.y);
          if (dist < bestD) { bestD = dist; bestIdx = i; }
        }
        s.activeDome = bestD < s.domes[bestIdx].r * 1.35 ? bestIdx : -1;
        pulseDome(s, s.domes[bestIdx], api);
      }

      if (input.down) {
        const dx = s.ptr.x - s.ptr.px;
        const dy = s.ptr.y - s.ptr.py;
        for (let i = 0; i < s.domes.length; i++) {
          const d = s.domes[i];
          if (i === s.activeDome || Math.hypot(s.ptr.x - d.x, s.ptr.y - d.y) < d.r * 1.1) {
            d.vx += dx * 4.5;
            d.vy += dy * 4.5;
            d.vAmp = Math.min(10, d.vAmp + Math.hypot(dx, dy) * 0.14);
          }
        }
      }

      if (input.justUp) {
        if (s.activeDome >= 0 && s.domes[s.activeDome]) {
          pulseDome(s, s.domes[s.activeDome], api);
        }
        s.activeDome = -1;
      }

      if (input.justKeys && input.justKeys.action) {
        let bestD = Infinity;
        let best = s.domes[0];
        for (const d of s.domes) {
          const dist = Math.hypot(s.ptr.x - d.x, s.ptr.y - d.y);
          if (dist < bestD) { bestD = dist; best = d; }
        }
        pulseDome(s, best, api);
      }

      // Apparition pollens & épines
      s.spawnOrbT += dt;
      if (s.spawnOrbT >= 0.7 && s.orbs.length < 8) {
        s.spawnOrbT = 0;
        spawnPollen(s);
      }
      s.spawnThornT += dt;
      if (s.spawnThornT >= 2.15 && s.thorns.length < 5) {
        s.spawnThornT = 0;
        spawnThorn(s);
      }

      // Oscillateurs harmoniques des 4 dômes
      for (const d of s.domes) {
        if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt * 2.5);
        d.phase += dt * 7.5;
        d.vAmp += (-d.amp * 15 - d.vAmp * 1.9) * dt;
        d.amp = Math.max(-1.4, Math.min(1.6, d.amp + d.vAmp * dt));
        d.vx += (-d.ox * 54 - d.vx * 4.4) * dt;
        d.vy += (-d.oy * 54 - d.vy * 4.4) * dt;
        d.ox = Math.max(-24, Math.min(24, d.ox + d.vx * dt));
        d.oy = Math.max(-24, Math.min(24, d.oy + d.vy * dt));
      }

      // Ondes de résonance
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.r += 205 * dt;
        w.life = Math.max(0, 1 - w.r / w.maxR);

        if (!w.visualOnly) {
          for (let j = s.orbs.length - 1; j >= 0; j--) {
            const o = s.orbs[j];
            if (o.age >= 0.35 && Math.abs(Math.hypot(o.x - w.x, o.y - w.y) - w.r) < 12) {
              capturePollen(s, j, api);
              if (s.ended) return;
            }
          }

          for (let j = s.thorns.length - 1; j >= 0; j--) {
            const t = s.thorns[j];
            const dx = t.x - w.x;
            const dy = t.y - w.y;
            const dist = Math.hypot(dx, dy) || 1;
            if (Math.abs(dist - w.r) < 16) {
              t.vx += (dx / dist) * 195;
              t.vy += (dy / dist) * 195;
              t.repelled = true;
            }
          }
        }

        if (w.life <= 0) s.waves.splice(i, 1);
      }

      // Mouvement des pollens
      for (let i = s.orbs.length - 1; i >= 0; i--) {
        const o = s.orbs[i];
        o.age += dt;
        o.pulse += dt * 4;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (o.x < 14 || o.x > VW - 14) o.vx *= -1;
        if (o.y < 14 || o.y > VH - 14) o.vy *= -1;

        if (o.age >= 0.35) {
          for (const d of s.domes) {
            const activity = Math.abs(d.amp) + Math.abs(d.vAmp) * 0.22 + Math.hypot(d.ox, d.oy) * 0.04;
            if (activity > 0.85 && Math.hypot(o.x - (d.x + d.ox), o.y - (d.y + d.oy)) < d.r * 0.85) {
              capturePollen(s, i, api);
              if (s.ended) return;
              break;
            }
          }
        }
      }

      // Mouvement des épines rouges
      for (let i = s.thorns.length - 1; i >= 0; i--) {
        const t = s.thorns[i];
        t.rot += dt * 3.4;
        t.x += t.vx * dt;
        t.y += t.vy * dt;

        if (t.repelled && (t.x < -12 || t.x > VW + 12 || t.y < -12 || t.y > VH + 12)) {
          s.score += 10;
          if (api && api.addScore) api.addScore(10);
          s.thorns.splice(i, 1);
          continue;
        }
        if (t.x < 10) { t.x = 10; t.vx = Math.abs(t.vx); }
        if (t.x > VW - 10) { t.x = VW - 10; t.vx = -Math.abs(t.vx); }
        if (t.y < 10) { t.y = 10; t.vy = Math.abs(t.vy); }
        if (t.y > VH - 10) { t.y = VH - 10; t.vy = -Math.abs(t.vy); }

        for (const d of s.domes) {
          if (Math.hypot(t.x - (d.x + d.ox), t.y - (d.y + d.oy)) < 22) {
            s.lives -= 1;
            s.flashT = 0.45;
            d.vAmp = -8.5;
            d.hitFlash = 1;
            s.waves.push({ x: d.x, y: d.y, r: 8, maxR: 84, life: 1, col: "#ef4444" });
            if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
            s.thorns.splice(i, 1);
            if (s.lives <= 0 && !s.ended) {
              s.ended = true;
              if (api && api.fail) {
                api.fail("Dômes percés par les épines !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved
                });
              }
              return;
            }
            break;
          }
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      // Fond nuit émeraude
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 24, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.7);
      bg.addColorStop(0, "#0b2824");
      bg.addColorStop(1, "#040a10");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Grille discrète
      ctx.strokeStyle = "rgba(52, 211, 153, 0.10)";
      ctx.lineWidth = 1;
      for (let g = 32; g < VW; g += 32) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, VH); ctx.stroke();
      }
      for (let g = 32; g < VH; g += 32) {
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(VW, g); ctx.stroke();
      }

      // 4 Dômes élastiques
      for (const d of s.domes) {
        const wobble = Math.sin(d.phase) * d.amp * 0.22;
        for (let rIdx = d.rings; rIdx >= 1; rIdx--) {
          const frac = rIdx / d.rings;
          const rad = d.r * frac * (1 + wobble * Math.sin(frac * Math.PI));
          const cx = d.x + d.ox * (1 - frac * 0.55);
          const cy = d.y + d.oy * (1 - frac * 0.55);
          ctx.strokeStyle = d.hitFlash > 0.2
            ? "#f87171"
            : (rIdx === d.rings ? "#34d399" : `rgba(110, 231, 183, ${0.22 + (1 - frac) * 0.55})`);
          ctx.fillStyle = `rgba(52, 211, 153, ${0.05 + (1 - frac) * 0.06})`;
          ctx.lineWidth = rIdx === d.rings ? 2.2 : 1.1;
          ctx.beginPath();
          for (let seg = 0; seg <= d.segs; seg++) {
            const ang = (seg / d.segs) * Math.PI * 2;
            const localR = rad * (1 + Math.sin(ang * 3 + d.phase) * d.amp * 0.065);
            const vx = cx + Math.cos(ang) * localR;
            const vy = cy + Math.sin(ang) * localR;
            if (seg === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = d.hitFlash > 0.2 ? "#ef4444" : "#a7f3d0";
        ctx.beginPath();
        ctx.arc(d.x + d.ox, d.y + d.oy, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ondes harmoniques
      for (const w of s.waves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, w.life);
        ctx.strokeStyle = w.col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pollens dorés
      for (const o of s.orbs) {
        const pr = o.r * (0.9 + 0.18 * Math.sin(o.pulse));
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(o.x, o.y, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Épines rouges
      for (const t of s.thorns) {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.rot);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const rad = k % 2 === 0 ? t.r + 3 : t.r * 0.5;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // DinoAlien au centre de l'orchestre des 4 dômes
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, VW * 0.5, VH * 0.5, { scale: 0.45, time: s.time });
      }

      // Curseur
      ctx.strokeStyle = "rgba(167, 243, 208, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.ptr.x, s.ptr.y, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.45})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#d1fae5";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`✨ Pollens ${s.captured}/${s.targetPollen}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#6ee7b7";
      ctx.fillText(`🛡️ ${s.lives}/${s.maxLives}`, s.W - 18, tr.hudY);
    }
  });
})();
