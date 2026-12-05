// Fouille de Sable — Fossiles Dinos (games/fouille_sable/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 384;
  const SIM = 128;
  const COUNT = 3200;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 18);
    const availH = Math.max(200, s.H - playTop - 48);
    const boardPx = Math.min(availW, availH);
    const scale = boardPx / VW;
    const ox = (s.W - boardPx) * 0.5;
    const oy = playTop + (availH - boardPx) * 0.5;
    const pill = { x: ox + boardPx * 0.5 - 70, y: oy + boardPx + 8, w: 140, h: 30 };
    return { top, hudY, scale, boardPx, ox, oy, pill };
  }

  function pseudoNoise(x, y) {
    const n = Math.sin(x * 0.14 + Math.cos(y * 0.11) * 1.6) + Math.cos(y * 0.13 - Math.sin(x * 0.09) * 1.4);
    return (n + 2) * 0.25;
  }

  function packABGR(r, g, b, a) {
    return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }

  function spawnHidden(s, list, isMine) {
    for (let t = 0; t < 35; t++) {
      const x = 48 + Math.random() * (VW - 96);
      const y = 48 + Math.random() * (VW - 96);
      const okF = s.fossils.every((o) => Math.hypot(o.x - x, o.y - y) > 58);
      const okM = s.mines.every((o) => Math.hypot(o.x - x, o.y - y) > 58);
      if (okF && okM) {
        list.push({ x, y, r: isMine ? 16 : 18, progress: 0, expose: 0 });
        return;
      }
    }
    list.push({ x: 64 + Math.random() * (VW - 128), y: 64 + Math.random() * (VW - 128), r: isMine ? 16 : 18, progress: 0, expose: 0 });
  }

  window.DinoAlienGames.register("fouille_sable", {
    init(env) {
      const p = (env && env.params) || {};
      const targetFossils = Math.max(3, Math.floor(Number(p.targetFossils) || 6));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));

      const gx = new Float32Array(COUNT);
      const gy = new Float32Array(COUNT);
      const gvx = new Float32Array(COUNT);
      const gvy = new Float32Array(COUNT);
      const gcol = new Uint32Array(COUNT);
      const gkind = new Uint8Array(COUNT);

      for (let i = 0; i < COUNT; i++) {
        const x = Math.random() * SIM;
        const y = Math.random() * SIM;
        gx[i] = x;
        gy[i] = y;
        if (i < COUNT * 0.65) {
          gkind[i] = 0;
          const n = pseudoNoise(x, y);
          const r = 165 + Math.floor(n * 70);
          const g = 130 + Math.floor(n * 62);
          const b = 68 + Math.floor(n * 42);
          gcol[i] = packABGR(r, g, b, 240);
        } else {
          gkind[i] = 1;
          gcol[i] = packABGR(251, 146 + (i % 45), 36, 245);
        }
      }

      let sandCv = null;
      let sandCtx = null;
      let sandImg = null;
      let sandU32 = null;
      if (typeof document !== "undefined") {
        sandCv = document.createElement("canvas");
        sandCv.width = SIM;
        sandCv.height = SIM;
        sandCtx = sandCv.getContext("2d");
        sandImg = sandCtx.createImageData(SIM, SIM);
        sandU32 = new Uint32Array(sandImg.data.buffer);
        for (let i = 0; i < COUNT; i++) {
          const ix = gx[i] | 0;
          const iy = gy[i] | 0;
          sandU32[iy * SIM + ix] = gcol[i];
          if (ix + 1 < SIM) sandU32[iy * SIM + ix + 1] = gcol[i];
        }
        sandCtx.putImageData(sandImg, 0, 0);
      }

      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        sim: SIM,
        count: COUNT,
        gx,
        gy,
        gvx,
        gvy,
        gcol,
        gkind,
        sandCv,
        sandCtx,
        sandImg,
        sandU32,
        fossils: [],
        mines: [],
        pops: [],
        ptr: { x: VW * 0.5, y: VW * 0.5 },
        brushActive: false,
        pullMode: false,
        targetFossils,
        fossilsFound: 0,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        flashT: 0,
        time: 0,
        ended: false
      };

      for (let i = 0; i < 3; i++) spawnHidden(state, state.fossils, false);
      for (let i = 0; i < 3; i++) spawnHidden(state, state.mines, true);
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
      const vxPtr = Math.max(4, Math.min(VW - 4, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(4, Math.min(VW - 4, (input.y - tr.oy) / tr.scale));

      if (input.justDown) {
        if (input.x >= tr.pill.x && input.x <= tr.pill.x + tr.pill.w &&
            input.y >= tr.pill.y && input.y <= tr.pill.y + tr.pill.h) {
          s.pullMode = !s.pullMode;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
          return;
        }
      }
      if (input.justRightDown) {
        s.pullMode = !s.pullMode;
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(8, Math.min(VW - 8, s.ptr.x + (kx / m) * 240 * dt));
        s.ptr.y = Math.max(8, Math.min(VW - 8, s.ptr.y + (ky / m) * 240 * dt));
        s.brushActive = true;
      } else if (input.down || input.justDown || Math.hypot(input.dx, input.dy) > 0.6) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
        s.brushActive = true;
      }

      const mx = s.ptr.x * (SIM / VW);
      const my = s.ptr.y * (SIM / VW);
      const strong = input.down || input.keys.action;
      const pulling = input.rightDown || s.pullMode;
      const activeSweep = s.brushActive && (input.down || Math.hypot(input.dx, input.dy) > 0.4 || kx !== 0 || ky !== 0 || input.keys.action);
      const rAOE = strong ? 18 : 13;
      const help = rAOE * Math.PI * 0.5;
      const forceScale = (strong ? 2.4 : 1.6) * (pulling ? -0.78 : 1.0);

      if (s.sandU32) s.sandU32.fill(0);

      const fCover = new Int16Array(s.fossils.length);
      const mCover = new Int16Array(s.mines.length);

      for (let i = 0; i < COUNT; i++) {
        let x = s.gx[i];
        let y = s.gy[i];
        let vx = s.gvx[i];
        let vy = s.gvy[i];

        if (activeSweep) {
          const dx = x - mx;
          const dy = y - my;
          if (dx > -rAOE && dx < rAOE && dy > -rAOE && dy < rAOE) {
            const d = Math.hypot(dx, dy);
            if (d < rAOE && d > 0.01) {
              if (s.gkind[i] === 0) {
                const f = Math.cos(d / help) * forceScale;
                vx += (dx / d) * f;
                vy += (dy / d) * f;
              } else {
                const f = ((rAOE - d) / rAOE) * 1.45 * forceScale;
                vx += (dx / d) * f;
                vy += (dy / d) * f;
              }
            }
          }
        }

        if (vx < -0.06 || vx > 0.06 || vy < -0.06 || vy > 0.06) {
          vx *= 0.90;
          vy *= 0.90;
          if (vx > 4.5) vx = 4.5; else if (vx < -4.5) vx = -4.5;
          if (vy > 4.5) vy = 4.5; else if (vy < -4.5) vy = -4.5;
          x += vx;
          y += vy;
          const bounce = s.gkind[i] === 1 ? -1.2 : -0.9;
          if (x < 0) { x = 0; vx *= bounce; }
          else if (x >= SIM - 1) { x = SIM - 1; vx *= bounce; }
          if (y < 0) { y = 0; vy *= bounce; }
          else if (y >= SIM - 1) { y = SIM - 1; vy *= bounce; }
        } else {
          vx = 0;
          vy = 0;
        }

        s.gx[i] = x;
        s.gy[i] = y;
        s.gvx[i] = vx;
        s.gvy[i] = vy;

        if (s.sandU32) {
          const ix = x | 0;
          const iy = y | 0;
          s.sandU32[iy * SIM + ix] = s.gcol[i];
          if (ix + 1 < SIM) s.sandU32[iy * SIM + ix + 1] = s.gcol[i];
        }

        const wx = x * (VW / SIM);
        const wy = y * (VW / SIM);
        for (let k = 0; k < s.fossils.length; k++) {
          if (Math.abs(wx - s.fossils[k].x) < 20 && Math.abs(wy - s.fossils[k].y) < 20) fCover[k]++;
        }
        for (let k = 0; k < s.mines.length; k++) {
          if (Math.abs(wx - s.mines[k].x) < 18 && Math.abs(wy - s.mines[k].y) < 18) mCover[k]++;
        }
      }

      // Extraction des fossiles dégagés
      for (let k = s.fossils.length - 1; k >= 0; k--) {
        const fl = s.fossils[k];
        if (fCover[k] <= 12) {
          fl.progress = Math.min(1, fl.progress + dt * 1.15);
          if (fl.progress >= 1) {
            s.fossilsFound += 1;
            const pts = 45;
            s.score += pts;
            if (api && api.addScore) api.addScore(pts);
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
            if (api && api.setProgress) api.setProgress(Math.min(1, s.fossilsFound / s.targetFossils));
            s.pops.push({ x: fl.x, y: fl.y, r: 10, life: 1, col: "#fde047" });
            s.fossils.splice(k, 1);
            if (s.fossilsFound < s.targetFossils) spawnHidden(s, s.fossils, false);
            if (s.fossilsFound >= s.targetFossils && !s.ended) {
              const bonus = 100 + s.lives * 25;
              s.score += bonus;
              if (api && api.addScore) api.addScore(bonus);
              s.ended = true;
              if (api && api.win) {
                api.win("Fossiles dinos exhumés !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved,
                  perfect: s.lives === s.maxLives
                });
              }
              return;
            }
          }
        } else {
          fl.progress = Math.max(0, fl.progress - dt * 0.16);
        }
      }

      // Pièges magma exposés
      for (let k = s.mines.length - 1; k >= 0; k--) {
        const mn = s.mines[k];
        if (mCover[k] <= 8) {
          mn.expose = Math.min(1, mn.expose + dt * 0.42);
          if (mn.expose >= 1) {
            s.lives -= 1;
            s.flashT = 0.45;
            if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
            s.pops.push({ x: mn.x, y: mn.y, r: 12, life: 1, col: "#ef4444" });
            s.mines.splice(k, 1);
            spawnHidden(s, s.mines, true);
            if (s.lives <= 0 && !s.ended) {
              s.ended = true;
              if (api && api.fail) {
                api.fail("Trop de pièges magma déclenchés !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved
                });
              }
              return;
            }
          }
        } else {
          mn.expose = Math.max(0, mn.expose - dt * 0.55);
        }
      }

      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].r += 48 * dt;
        s.pops[i].life -= 2.2 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      // Fond désert crépusculaire
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#1c140e");
      bg.addColorStop(1, "#0b0908");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Substrat rocheux sous le sable
      ctx.fillStyle = "#16110e";
      ctx.fillRect(0, 0, VW, VW);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.12)";
      ctx.lineWidth = 1;
      for (let g = 32; g < VW; g += 32) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, VW); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(VW, g); ctx.stroke();
      }

      // Fossiles dinos enfouis
      for (const fl of s.fossils) {
        ctx.save();
        ctx.translate(fl.x, fl.y);
        ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, fl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spirale fossile ammonite
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let a = 0; a < 14; a++) {
          const ang = a * 0.55;
          const rad = (a / 14) * (fl.r * 0.72);
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        if (fl.progress > 0) {
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, fl.r + 6, -Math.PI * 0.5, -Math.PI * 0.5 + fl.progress * Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Pièges magma
      for (const mn of s.mines) {
        ctx.save();
        ctx.translate(mn.x, mn.y);
        ctx.fillStyle = "#b91c1c";
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, mn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (mn.expose > 0) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, mn.r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + mn.expose * Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sable et poussière par-dessus
      if (s.sandCv && s.sandCtx && s.sandImg) {
        s.sandCtx.putImageData(s.sandImg, 0, 0);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(s.sandCv, 0, 0, VW, VW);
        ctx.restore();
      }

      // Ondes d'extraction / explosion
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

      // Réticule brosse
      const rVis = 15 * (VW / SIM);
      ctx.strokeStyle = s.pullMode ? "#4ade80" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.ptr.x, s.ptr.y, rVis, 0, Math.PI * 2);
      ctx.stroke();

      // Bordure zone de fouille
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VW);

      ctx.restore();

      // Pilule Balayer / Rapatrier
      ctx.fillStyle = s.pullMode ? "#14532d" : "#292018";
      ctx.strokeStyle = s.pullMode ? "#4ade80" : "#fbbf24";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tr.pill.x, tr.pill.y, tr.pill.w, tr.pill.h, 8);
      else ctx.rect(tr.pill.x, tr.pill.y, tr.pill.w, tr.pill.h);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.pullMode ? "🧲 Recouvrir sable" : "💨 Balayer sable", tr.pill.x + tr.pill.w * 0.5, tr.pill.y + tr.pill.h * 0.5);

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.5})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#fef3c7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🦴 Fossiles ${s.fossilsFound}/${s.targetFossils}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#fde68a";
      ctx.fillText(`🛡️ ${s.lives}/${s.maxLives}`, s.W - 18, tr.hudY);
    }
  });
})();
