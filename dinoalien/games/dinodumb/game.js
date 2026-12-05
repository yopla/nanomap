// Orchestrateur DinoDumb (games/dinodumb/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getMicroWeight(m) {
    if (!m) return 0;
    const w = Number(m.weight);
    return Number.isFinite(w) ? Math.max(0, w) : 100;
  }

  function pickWeightedMicro(pool, lastId) {
    if (!pool || pool.length === 0) return null;
    const positive = pool.filter((m) => getMicroWeight(m) > 0);
    const usable = positive.length > 0 ? positive : pool;
    const noImmediate = usable.length > 1 && lastId
      ? usable.filter((m) => m.id !== lastId)
      : usable;
    const list = noImmediate.length > 0 ? noImmediate : usable;
    let total = 0;
    for (const m of list) total += Math.max(0, getMicroWeight(m));
    if (total <= 0) {
      return list[Math.floor(Math.random() * list.length)];
    }
    let r = Math.random() * total;
    for (const m of list) {
      const w = Math.max(0, getMicroWeight(m));
      if (w <= 0) continue;
      r -= w;
      if (r <= 0) return m;
    }
    return list[list.length - 1];
  }

  function getBannerLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const bw = Math.min(s.W - 28, 620);
    const maxH = Math.max(176, s.H - safeTop - 36);
    const bh = Math.min(272, maxH, Math.max(188, s.H * 0.44));
    const cx = s.W * 0.5;
    const cy = Math.max(safeTop + bh * 0.5 + 10, s.H * 0.47);
    const btnW = Math.min(bw - 44, Math.max(196, Math.round(bw * 0.54)));
    const btnH = Math.max(40, Math.min(54, Math.round(bh * 0.21)));
    const btnX = -btnW * 0.5;
    const btnY = bh * 0.5 - btnH - Math.max(14, Math.round(bh * 0.065));
    return { cx, cy, bw, bh, btnX, btnY, btnW, btnH };
  }

  function isPointInBannerOk(s, px, py) {
    const L = s.bannerLayout || getBannerLayout(s);
    const rot = Number(s._bannerRot) || 0;
    const dx = px - L.cx;
    const dy = py - L.cy;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const pad = 6;
    return lx >= L.btnX - pad && lx <= L.btnX + L.btnW + pad && ly >= L.btnY - pad && ly <= L.btnY + L.btnH + pad;
  }

  function startNextMicro(s, api) {
    const meta = pickWeightedMicro(s.pool, s.lastMicroId);
    s.lastMicroId = meta ? meta.id : "";
    const def = window.DinoAlienMicrogames.get(meta.id);
    s.currentMeta = meta;
    s.currentDef = def;
    s.elapsed = 0;
    s.duration = Math.max(2.2, (Number(meta.durationSec) || 4.5) * s.baseMult / s.speed);
    s.outcome = "playing";
    s.resultMsg = "";
    s.phase = "banner";
    const hasMicroIntro = meta && meta.introDurationSec !== undefined && meta.introDurationSec !== null && meta.introDurationSec !== "";
    const rawIntro = hasMicroIntro ? Number(meta.introDurationSec) : 1.4;
    const isIndefinite = Number.isFinite(rawIntro) && rawIntro <= 0;
    s.bannerNoTimer = isIndefinite;
    s.bannerPaused = false;
    s.bannerTotal = isIndefinite ? 0 : Math.max(0.4, Number.isFinite(rawIntro) ? rawIntro : 1.4);
    s.phaseTimer = s.bannerTotal;
    s.bannerLayout = getBannerLayout(s);
    s.microState = def && typeof def.init === "function" ? def.init({ W: s.W, H: s.H, safeTop: s.safeTop, meta, speed: s.speed }) : {};
    if (api && typeof api.setHudHint === "function") {
      api.setHudHint((meta.verb || meta.title) + " • " + (meta.gesture || ""));
    }
    if (api && typeof api.setHudTimer === "function") {
      api.setHudTimer(1, true);
    }
  }

  window.DinoAlienGames.register("dinodumb", {
    init(env) {
      const metaList = Array.isArray(env.meta && env.meta.microgames) ? env.meta.microgames : [];
      const activePool = metaList.filter((m) => m && m.enabled !== false && window.DinoAlienMicrogames.get(m.id));
      const forcedId = env.forcedMicroId ? String(env.forcedMicroId) : "";
      const forcedMicro = forcedId
        ? metaList.find((m) => m && m.id === forcedId && window.DinoAlienMicrogames.get(m.id))
        : null;
      const params = env.params || {};
      const timeMult = Number(env.timeMult) > 0 ? Number(env.timeMult) : 1.0;
      const fallbackPool = activePool.length > 0
        ? activePool
        : [{ id: "fire_tail", title: "Queue en feu !", verb: "ÉTEINS LE FEU !", gesture: "Frotte", durationSec: 4.8, weight: 100 }];
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        pool: forcedMicro ? [forcedMicro] : fallbackPool,
        forcedMicro: Boolean(forcedMicro),
        lastMicroId: "",
        microTotal: forcedMicro ? 1 : Math.max(1, Math.min(12, Math.floor(Number(params.microCount) || 4))),
        doneCount: 0,
        wonCount: 0,
        wonTimeRatioSum: 0,
        lives: forcedMicro ? 1 : Math.max(1, Math.floor(Number(params.livesInRun) || 2)),
        speed: 1.0,
        speedStep: Number(params.speedStep) || 0.1,
        baseMult: (Number(params.baseDurationMult) || 1.0) * timeMult,
        phase: "banner",
        bannerNoTimer: false,
        bannerPaused: false,
        bannerTotal: 1.4,
        phaseTimer: 1.4,
        bannerLayout: null,
        _bannerRot: -0.02,
        currentMeta: null,
        currentDef: null,
        microState: null,
        elapsed: 0,
        duration: 4.5,
        outcome: "playing",
        resultMsg: "",
        lastGainedItems: [],
        resultParticles: [],
        resultShake: 0,
        resultDur: 1.0,
        time: 0,
        lastSavedDino: false
      };
      startNextMicro(state, null);
      return state;
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      if (Array.isArray(s.resultParticles)) {
        for (const p of s.resultParticles) {
          p.x *= sx;
          p.y *= sy;
        }
      }
      if (s.currentDef && typeof s.currentDef.resize === "function" && s.microState) {
        s.currentDef.resize(s.microState, W, H, oldW, oldH);
      }
    },

    update(dt, s, input, api) {
      s.time += dt;
      if (s.phase === "banner") {
        s.bannerLayout = getBannerLayout(s);
        if (api && typeof api.setHudTimer === "function") {
          api.setHudTimer(1, true);
        }
        if (!s.bannerNoTimer && !s.bannerPaused) {
          s.phaseTimer -= dt;
        }
        let startNow = (!s.bannerNoTimer && !s.bannerPaused && s.phaseTimer <= 0) || Boolean(input.justKeys.action);
        if (!startNow && input.justDown) {
          if (isPointInBannerOk(s, input.x, input.y) || s.bannerNoTimer) {
            startNow = true;
          } else {
            s.bannerPaused = !s.bannerPaused;
            if (api && api.audio && typeof api.audio.playTick === "function") {
              api.audio.playTick();
            }
          }
        }
        if (startNow) {
          s.bannerPaused = false;
          s.phase = "play";
          if (api && typeof api.setHudHint === "function" && s.currentMeta) {
            api.setHudHint((s.currentMeta.verb || "") + " (" + (s.doneCount + 1) + "/" + s.microTotal + ")");
          }
        }
        return;
      }

      if (s.phase === "play") {
        s.elapsed += dt;
        if (api && typeof api.setHudTimer === "function") {
          const ratio = Math.max(0, 1 - s.elapsed / Math.max(0.1, s.duration));
          api.setHudTimer(ratio, true);
        }
        const microApi = {
          W: s.W,
          H: s.H,
          safeTop: Math.max(108, Number((api && api.safeTop) || s.safeTop) || 108),
          time: s.time,
          elapsed: s.elapsed,
          duration: s.duration,
          remaining: Math.max(0, s.duration - s.elapsed),
          outcome: s.outcome,
          audio: api.audio,
          art: window.DinoDumbArt,
          doodleArt: window.DinoDumbDoodleArt,
          win(msg) {
            if (s.outcome !== "playing") return;
            s.outcome = "win";
            s.resultMsg = msg || "Sauvé !";
            api.audio.playWin();
          },
          fail(msg) {
            if (s.outcome !== "playing") return;
            s.outcome = "fail";
            s.resultMsg = msg || "Aïe !";
            api.audio.playFail();
          }
        };

        if (s.currentDef && typeof s.currentDef.update === "function") {
          s.currentDef.update(dt, s.microState, input, microApi);
        }

        if (s.elapsed >= s.duration && s.outcome === "playing") {
          if (s.currentDef && s.currentDef.defaultWin) {
            microApi.win("Bien joué !");
          } else {
            microApi.fail("Temps écoulé !");
          }
        }

        if (s.outcome !== "playing") {
          s.phase = "result";
          const wonMicro = s.outcome === "win";
          s.resultDur = wonMicro ? 1.15 : 0.95;
          s.phaseTimer = s.resultDur;
          s.doneCount += 1;
          s.lastGainedItems = [];
          s.resultShake = wonMicro ? 0 : 0.32;
          s.resultParticles = [];
          const pCols = wonMicro ? ["#5ef2d6", "#ffd23f", "#38e59d", "#ff6a2b", "#c084fc"] : ["#ff5e6c", "#ff6a2b", "#475569"];
          const pCount = wonMicro ? 32 : 16;
          for (let pi = 0; pi < pCount; pi++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (wonMicro ? 120 : 80) + Math.random() * 190;
            s.resultParticles.push({
              x: s.W * 0.5,
              y: s.H * 0.46,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - (wonMicro ? 100 : 30),
              size: 6 + Math.random() * 6,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 10,
              color: pCols[pi % pCols.length]
            });
          }

          if (wonMicro) {
            const microTimeRatio = Math.max(0, 1 - s.elapsed / Math.max(0.1, s.duration));
            s.wonCount += 1;
            s.wonTimeRatioSum += microTimeRatio;
            api.saveDino(1);
            api.addScore(120);
            if (typeof api.grantMicrogameReward === "function" && s.currentMeta) {
              const itemsRes = api.grantMicrogameReward(s.currentMeta.id, {
                won: true,
                perfect: s.elapsed < s.duration * 0.6,
                timeRatio: microTimeRatio,
                dinosSaved: 1
              });
              if (Array.isArray(itemsRes)) s.lastGainedItems = itemsRes;
            }
          } else {
            s.lives -= 1;
          }
          api.setProgress(s.wonCount / Math.max(1, s.microTotal));
        }
        return;
      }

      if (s.phase === "result") {
        s.phaseTimer -= dt;
        s.resultShake = Math.max(0, s.resultShake - dt);
        for (const p of s.resultParticles) {
          p.vy += 420 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
        }
        if (s.phaseTimer <= 0) {
          const avgTimeRatio = s.wonCount > 0 ? s.wonTimeRatioSum / s.wonCount : 0;
          const wonProgress = s.wonCount / Math.max(1, s.microTotal);
          if (s.lives <= 0) {
            const failMsg = s.forcedMicro && s.currentMeta
              ? (s.currentMeta.title || s.currentMeta.id) + " raté !"
              : "Les dinos ont eu chaud ! (" + s.wonCount + "/" + s.doneCount + ")";
            api.fail(failMsg, {
              dinosSaved: s.wonCount,
              perfect: false,
              progress: wonProgress,
              timeRatio: avgTimeRatio
            });
            return;
          }
          if (s.doneCount >= s.microTotal) {
            const winMsg = s.forcedMicro && s.currentMeta
              ? (s.currentMeta.title || s.currentMeta.id) + " réussi !"
              : "Série réussie : " + s.wonCount + "/" + s.microTotal + " dinos sauvés !";
            api.win(winMsg, {
              dinosSaved: s.wonCount,
              perfect: s.wonCount === s.microTotal,
              progress: wonProgress,
              timeRatio: avgTimeRatio
            });
            return;
          }
          s.speed = Math.min(1.6, s.speed + s.speedStep);
          startNextMicro(s, api);
        }
      }
    },

    draw(ctx, s, api) {
      const microApi = {
        W: s.W,
        H: s.H,
        safeTop: Math.max(108, Number((api && api.safeTop) || s.safeTop) || 108),
        time: s.time,
        elapsed: s.elapsed,
        duration: s.duration,
        remaining: Math.max(0, s.duration - s.elapsed),
        outcome: s.outcome,
        art: window.DinoDumbArt,
        doodleArt: window.DinoDumbDoodleArt
      };
      ctx.save();
      if (s.phase === "result" && s.resultShake > 0) {
        const mag = s.resultShake * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      if (s.currentDef && typeof s.currentDef.draw === "function") {
        s.currentDef.draw(ctx, s.microState, microApi);
      }
      ctx.restore();

      if (s.phase === "banner" && s.currentMeta) {
        const L = s.bannerLayout || getBannerLayout(s);
        s.bannerLayout = L;
        s._bannerRot = -0.02;
        const { cx, cy, bw, bh, btnX, btnY, btnW, btnH } = L;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.02);
        const verbSize = Math.min(44, Math.max(22, Math.floor(bw * 0.074)));
        const gestSize = Math.min(24, Math.max(14, Math.floor(bw * 0.041)));
        // Ombre portée
        ctx.fillStyle = "#070611";
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5 + 8, -bh * 0.5 + 10, bw, bh, 26);
        ctx.fill();
        // Panneau volcanique
        ctx.fillStyle = "rgba(38, 22, 20, 0.96)";
        ctx.strokeStyle = "#ff6a2b";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 26);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.font = `950 ${verbSize}px Fredoka, system-ui, sans-serif`;
        ctx.lineWidth = Math.max(4, Math.round(verbSize * 0.16));
        ctx.strokeStyle = "#180d10";
        const verbTxt = String(s.currentMeta.verb || s.currentMeta.title || "").toUpperCase();
        ctx.strokeText(verbTxt, 0, -bh * 0.23, bw - 28);
        ctx.fillStyle = "#fff8f0";
        ctx.fillText(verbTxt, 0, -bh * 0.23, bw - 28);

        ctx.font = `900 ${gestSize}px Fredoka, system-ui, sans-serif`;
        ctx.lineWidth = Math.max(3, Math.round(gestSize * 0.18));
        ctx.strokeText(s.currentMeta.gesture || "", 0, -bh * 0.02, bw - 28);
        ctx.fillStyle = "#ffd23f";
        ctx.fillText(s.currentMeta.gesture || "", 0, -bh * 0.02, bw - 28);

        // Barre de timer de présentation du micro-jeu (ou masque si 0 = indéfini)
        if (!s.bannerNoTimer) {
          const ratio = Math.max(0, Math.min(1, s.phaseTimer / Math.max(0.1, s.bannerTotal || 1.4)));
          const barW = Math.max(120, bw - 64);
          const barH = Math.max(12, Math.min(16, Math.round(bh * 0.065)));
          const barX = -barW * 0.5;
          const barY = bh * 0.06;
          ctx.fillStyle = "rgba(12, 13, 26, 0.82)";
          ctx.beginPath();
          ctx.roundRect(barX, barY, barW, barH, barH * 0.5);
          ctx.fill();
          if (ratio > 0.005) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(barX, barY, barW, barH, barH * 0.5);
            ctx.clip();
            const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
            if (s.bannerPaused) {
              grad.addColorStop(0, "#5ef2d6");
              grad.addColorStop(1, "#38bdf8");
              ctx.globalAlpha = 0.72;
            } else {
              grad.addColorStop(0, "#ff6a2b");
              grad.addColorStop(1, "#ffd23f");
            }
            ctx.fillStyle = grad;
            ctx.fillRect(barX, barY, barW * ratio, barH);
            ctx.restore();
          }
          ctx.strokeStyle = "#180d10";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(barX, barY, barW, barH, barH * 0.5);
          ctx.stroke();
        }

        // Bouton OK (cliquer ailleurs met en pause le chrono)
        ctx.fillStyle = "#180d10";
        ctx.beginPath();
        ctx.roundRect(btnX, btnY + 4, btnW, btnH, 16);
        ctx.fill();
        ctx.fillStyle = "#38e59d";
        ctx.strokeStyle = "#180d10";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnW, btnH, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
        ctx.beginPath();
        ctx.roundRect(btnX + 8, btnY + 4, btnW - 16, btnH * 0.34, 999);
        ctx.fill();
        const okLabel = s.bannerPaused ? "⏸ OK (Commencer)" : "OK";
        const okFontSize = s.bannerPaused
          ? Math.min(22, Math.max(15, Math.floor(btnH * 0.42)))
          : Math.min(28, Math.max(18, Math.floor(btnH * 0.54)));
        ctx.font = `950 ${okFontSize}px Fredoka, system-ui, sans-serif`;
        ctx.fillStyle = "#180d10";
        ctx.textBaseline = "middle";
        ctx.fillText(okLabel, 0, btnY + btnH * 0.5 + 1, btnW - 20);
        ctx.restore();
      } else if (s.phase === "result") {
        // Confettis / particules BD
        for (const p of s.resultParticles) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#180d10";
          ctx.lineWidth = 2;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
          ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
          ctx.restore();
        }
        const elapsed = Math.max(0, s.resultDur - s.phaseTimer);
        const prog = Math.min(1, elapsed / 0.22);
        const popScale = 0.7 + 0.3 * Math.sin(prog * Math.PI * 0.65) * 1.12;
        const won = s.outcome === "win";
        const hasItems = won && s.lastGainedItems.length > 0;
        const boxH = hasItems ? 192 : 112;
        ctx.save();
        ctx.translate(s.W * 0.5, s.H * 0.47);
        ctx.scale(popScale, popScale);
        ctx.fillStyle = won ? "rgba(22, 163, 74, 0.94)" : "rgba(220, 38, 38, 0.94)";
        ctx.strokeStyle = "#180d10";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-(s.W * 0.42), -boxH * 0.5, s.W * 0.84, boxH, 24);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.font = "950 30px Fredoka, system-ui, sans-serif";
        ctx.fillText((won ? "🎉 " : "💥 ") + s.resultMsg, 0, -boxH * 0.5 + 48);

        if (hasItems && window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawMicroRewardBadges === "function") {
          window.DinoAlienVisuals.drawMicroRewardBadges(ctx, s.lastGainedItems, {
            cx: 0,
            cy: 26,
            maxW: s.W * 0.76,
            elapsed,
            strokeColor: "#180d10"
          });
        }
        ctx.restore();
      }
    }
  });
})();
