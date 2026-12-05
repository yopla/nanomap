// Réaction en Chaîne — Spores Néon (games/reaction_chaine/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 380;
  const VH = 420;
  const COLORS = ["#00ddff", "#c084fc", "#00ffdd", "#f472b6"];
  const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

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

  function makeSpore(idx) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 28 + Math.random() * 26;
    return {
      x: 28 + Math.random() * (VW - 56),
      y: 28 + Math.random() * (VH - 56),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 11,
      type: idx % 2,
      col: COLORS[idx % COLORS.length],
      mode: 0, // 0 = flottante, 1 = dilatation, 2 = évaporée
      timer: 0,
      scale: 1,
      alpha: 1,
      rot: Math.random() * Math.PI
    };
  }

  function triggerWave(s, vx, vy, api) {
    if (s.chargesLeft <= 0 || s.ended) return;
    s.chargesLeft -= 1;
    s.chainWave = 0;
    s.waves.push({
      x: vx,
      y: vy,
      r: 8,
      maxR: 56,
      age: 0,
      life: 1.25,
      col: "#c084fc"
    });
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(392, 0.16, "triangle");
    }
  }

  function evaporateSpore(s, sp, api) {
    sp.mode = 2;
    s.evaporated += 1;
    s.chainWave += 1;
    const pts = 11 + Math.min(18, s.chainWave * 2);
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    if (s.evaporated % 4 === 0) {
      s.dinosSaved += 1;
      if (api && api.saveDino) api.saveDino(1);
    }
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(NOTES[Math.min(NOTES.length - 1, s.chainWave % NOTES.length)], 0.12, "sine");
    }
    if (api && api.setProgress) {
      api.setProgress(Math.min(1, s.evaporated / s.targetEvaporated));
    }

    // Onde secondaire + gerbe de particules additives (qNgu.as)
    s.waves.push({
      x: sp.x,
      y: sp.y,
      r: sp.r * 1.4,
      maxR: 46,
      age: 0,
      life: 0.55,
      col: sp.col
    });
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 115;
      s.particles.push({
        x: sp.x,
        y: sp.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.5,
        maxLife: 0.5,
        col: sp.col
      });
    }
  }

  window.DinoAlienGames.register("reaction_chaine", {
    init(env) {
      const p = (env && env.params) || {};
      const targetEvaporated = Math.max(8, Math.floor(Number(p.targetEvaporated) || 24));
      const charges = Math.max(2, Math.floor(Number(p.charges) || 5));
      const spores = [];
      const totalSpores = Math.max(targetEvaporated + 10, 34);
      for (let i = 0; i < totalSpores; i++) {
        spores.push(makeSpore(i));
      }
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        spores,
        waves: [],
        particles: [],
        ptr: { x: VW * 0.5, y: VH * 0.5 },
        targetEvaporated,
        evaporated: 0,
        chargesMax: charges,
        chargesLeft: charges,
        chainWave: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      const tr = getTransform(s, api);
      const vxPtr = Math.max(12, Math.min(VW - 12, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(12, Math.min(VH - 12, (input.y - tr.oy) / tr.scale));

      if (input.justDown || Math.hypot(input.dx, input.dy) > 0.6) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
      }

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(16, Math.min(VW - 16, s.ptr.x + (kx / m) * 250 * dt));
        s.ptr.y = Math.max(16, Math.min(VH - 16, s.ptr.y + (ky / m) * 250 * dt));
      }

      if (input.justDown) {
        triggerWave(s, vxPtr, vyPtr, api);
      } else if (input.justKeys && input.justKeys.action) {
        triggerWave(s, s.ptr.x, s.ptr.y, api);
      }

      // Mise à jour des ondes
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.age += dt;
        const expandT = Math.min(1, w.age / 0.36);
        w.r = 8 + (w.maxR - 8) * (1 - (1 - expandT) * (1 - expandT));
        if (w.age >= w.life) {
          s.waves.splice(i, 1);
        }
      }

      // Mise à jour des spores
      let activeInflating = 0;
      for (const sp of s.spores) {
        if (sp.mode === 2) continue;

        if (sp.mode === 0) {
          sp.rot += dt * 1.1;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.x < sp.r + 6) { sp.x = sp.r + 6; sp.vx = Math.abs(sp.vx); }
          if (sp.x > VW - sp.r - 6) { sp.x = VW - sp.r - 6; sp.vx = -Math.abs(sp.vx); }
          if (sp.y < sp.r + 6) { sp.y = sp.r + 6; sp.vy = Math.abs(sp.vy); }
          if (sp.y > VH - sp.r - 6) { sp.y = VH - sp.r - 6; sp.vy = -Math.abs(sp.vy); }

          // Contact avec une onde active ou une autre spore en dilatation
          let hit = false;
          for (const w of s.waves) {
            if (Math.hypot(sp.x - w.x, sp.y - w.y) <= w.r + sp.r * 0.85) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            for (const other of s.spores) {
              if (other.mode === 1) {
                const rad = other.r * other.scale * 1.15;
                if (Math.hypot(sp.x - other.x, sp.y - other.y) <= rad + sp.r * 0.75) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (hit) {
            sp.mode = 1;
            sp.timer = 0;
            activeInflating++;
          }
        } else if (sp.mode === 1) {
          activeInflating++;
          sp.timer += dt;
          const ratio = Math.min(1, sp.timer / 0.45);
          sp.scale = 1 + 1.25 * ratio;
          sp.alpha = 1 - ratio * 0.35;
          if (sp.timer >= 0.45) {
            evaporateSpore(s, sp, api);
            if (s.evaporated >= s.targetEvaporated && !s.ended) {
              const bonus = 80 + s.chargesLeft * 40;
              s.score += bonus;
              if (api && api.addScore) api.addScore(bonus);
              s.dinosSaved += 1;
              if (api && api.saveDino) api.saveDino(1);
              if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
              s.ended = true;
              if (api && api.win) {
                api.win("Réaction en chaîne réussie !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved,
                  perfect: s.chargesLeft >= 1
                });
              }
              return;
            }
          }
        }
      }

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // Échec si plus d'ondes ni de chaîne active
      if (s.chargesLeft <= 0 && s.waves.length === 0 && activeInflating === 0 && s.evaporated < s.targetEvaporated && !s.ended) {
        s.ended = true;
        if (api && api.fail) {
          api.fail("Plus de charges d'expansion !", {
            score: s.score,
            dinosSaved: s.dinosSaved
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      // Fond néon profond
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#150e2b");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 13, 28, 0.78)";
      ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
      ctx.lineWidth = 1.8;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Ondes d'expansion
      for (const w of s.waves) {
        const alpha = Math.max(0, 1 - w.age / w.life);
        ctx.save();
        ctx.globalAlpha = alpha * 0.25;
        ctx.fillStyle = w.col;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = w.col;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }

      // Spores lumineuses (carrés & losanges façon qNgu)
      for (const sp of s.spores) {
        if (sp.mode === 2) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rot + (sp.type ? Math.PI * 0.25 : 0));
        ctx.scale(sp.scale, sp.scale);
        const rad = sp.r;
        ctx.fillStyle = sp.mode === 1 ? sp.col : "rgba(15, 23, 42, 0.7)";
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.rect(-rad * 0.75, -rad * 0.75, rad * 1.5, rad * 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Particules additives
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
        ctx.globalAlpha = a * 0.35;
        ctx.fillRect(pt.x - 4.5, pt.y - 4.5, 9, 9);
      }
      ctx.restore();

      // Réticule de lancement
      if (s.chargesLeft > 0) {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(s.ptr.x, s.ptr.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // HUD
      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🎆 Spores ${s.evaporated}/${s.targetEvaporated}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.chargesLeft <= 1 ? "#fca5a5" : "#d8b4fe";
      ctx.fillText(`⚡ Ondes ${s.chargesLeft}/${s.chargesMax}`, s.W - 18, tr.hudY);
    }
  });
})();
