// Tournée Stellaire — Duel Génétique (games/tournee_stellaire/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 520;
  const VH = 440;
  const ROUND_COUNTS = [9, 11];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function tourLength(nodes, order) {
    let sum = 0;
    for (let i = 0; i < order.length; i++) {
      const a = nodes[order[i]];
      const b = nodes[order[(i + 1) % order.length]];
      if (a && b) sum += Math.hypot(a.x - b.x, a.y - b.y);
    }
    return sum;
  }

  function partialLength(nodes, order) {
    let sum = 0;
    for (let i = 0; i < order.length - 1; i++) {
      const a = nodes[order[i]];
      const b = nodes[order[i + 1]];
      if (a && b) sum += Math.hypot(a.x - b.x, a.y - b.y);
    }
    if (order.length === nodes.length && order.length > 1) {
      const a = nodes[order[order.length - 1]];
      const b = nodes[order[0]];
      if (a && b) sum += Math.hypot(a.x - b.x, a.y - b.y);
    }
    return sum;
  }

  function evolveStep(s) {
    if (s.gaGen >= 170 || s.pop.length === 0) return;
    s.gaGen += 1;
    const next = s.pop.slice(0, 6).map((x) => ({ order: x.order.slice(), len: x.len }));
    while (next.length < 36) {
      const p1 = s.pop[Math.floor(Math.random() * 14)].order;
      const p2 = s.pop[Math.floor(Math.random() * 14)].order;
      const a = Math.floor(Math.random() * p1.length);
      const b = Math.floor(Math.random() * p1.length);
      const st = Math.min(a, b);
      const en = Math.max(a, b);
      const child = p1.slice(st, en + 1);
      for (const g of p2) {
        if (!child.includes(g)) child.push(g);
      }
      if (Math.random() < 0.38) {
        const i = Math.floor(Math.random() * child.length);
        const j = Math.floor(Math.random() * child.length);
        const tmp = child[i];
        child[i] = child[j];
        child[j] = tmp;
      }
      next.push({ order: child, len: tourLength(s.nodes, child) });
    }
    next.sort((a, b) => a.len - b.len);
    s.pop = next;
    if (s.pop[0].len < s.gaBestLen) {
      s.gaBest = s.pop[0].order.slice();
      s.gaBestLen = s.pop[0].len;
    }
  }

  function buildRound(s, roundIdx) {
    s.roundIdx = roundIdx;
    const count = ROUND_COUNTS[Math.min(ROUND_COUNTS.length - 1, roundIdx - 1)] || 11;
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let x = 260, y = 200;
      for (let g = 0; g < 60; g++) {
        const cx = 46 + Math.random() * (VW - 92);
        const cy = 54 + Math.random() * (348 - 54);
        if (nodes.every((o) => Math.hypot(o.x - cx, o.y - cy) > 56)) {
          x = cx;
          y = cy;
          break;
        }
      }
      nodes.push({ id: i, x, y });
    }
    s.nodes = nodes;
    s.playerTour = [];
    s.focusId = 0;
    s.bannerMsg = "";
    s.bannerColor = "#fde047";

    const base = nodes.map((_, i) => i);
    const pop = [];
    for (let p = 0; p < 36; p++) {
      const arr = base.slice().sort(() => Math.random() - 0.5);
      pop.push({ order: arr, len: tourLength(nodes, arr) });
    }
    pop.sort((a, b) => a.len - b.len);
    s.pop = pop;
    s.gaBest = pop[0].order.slice();
    s.gaBestLen = pop[0].len;
    s.gaGen = 0;
    s.gaTimer = 0;

    // Pré-évolution rapide (16 générations) pour que l'IA affiche déjà un tracé crédible
    for (let k = 0; k < 16; k++) evolveStep(s);
  }

  function getUndoRect() {
    return { x: 24, y: 382, w: 132, h: 42 };
  }

  function getResetRect() {
    return { x: 168, y: 382, w: 120, h: 42 };
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function playTone(api, freq, dur) {
    if (!api || !api.audio) return;
    if (api.audio.playNote) api.audio.playNote(freq, dur || 0.1, "sine");
    else if (api.audio.beep) api.audio.beep(freq, dur || 0.1);
  }

  function undoLast(s, api) {
    if (s.done || s.transitionTimer > 0 || s.playerTour.length === 0) return;
    s.playerTour.pop();
    s.bannerMsg = "";
    playTone(api, 310, 0.06);
  }

  function resetTour(s, api) {
    if (s.done || s.transitionTimer > 0) return;
    s.playerTour = [];
    s.bannerMsg = "";
    playTone(api, 240, 0.08);
  }

  function selectStar(s, starId, api) {
    if (s.done || s.transitionTimer > 0) return;
    const len = s.playerTour.length;
    if (len > 0 && s.playerTour[len - 1] === starId) {
      undoLast(s, api);
      return;
    }
    if (s.playerTour.includes(starId)) return;

    s.playerTour.push(starId);
    s.focusId = starId;
    playTone(api, 400 + s.playerTour.length * 32, 0.08);

    if (s.playerTour.length === s.nodes.length) {
      const pLen = tourLength(s.nodes, s.playerTour);
      const limit = s.gaBestLen * 1.04;
      if (pLen <= limit) {
        const diffBonus = Math.round(Math.max(0, s.gaBestLen - pLen));
        const pts = 200 + diffBonus;
        s.score += pts;
        if (api && api.addScore) api.addScore(pts);
        if (api && api.saveDino) api.saveDino(2);
        s.dinosSaved += 2;
        if (pLen > s.gaBestLen) s.beatStrictAll = false;
        playTone(api, 720, 0.18);

        if (s.roundIdx >= s.totalRounds) {
          if (api && api.setProgress) api.setProgress(1);
          s.done = true;
          const timeBonus = Math.round(Math.max(0, (api && api.remaining) || 0) * 6);
          if (api && api.addScore) api.addScore(timeBonus);
          if (api && api.win) {
            api.win("Algorithme génétique battu !", {
              dinosSaved: s.dinosSaved,
              perfect: s.beatStrictAll
            });
          }
        } else {
          s.bannerMsg = `Manche 1 réussie (${Math.round(pLen)} vs ${Math.round(s.gaBestLen)}) !`;
          s.bannerColor = "#4ade80";
          s.transitionTimer = 0.85;
        }
      } else {
        s.bannerMsg = `Trop long (${Math.round(pLen)} > ${Math.round(limit)}) ! Annuler ou Reset`;
        s.bannerColor = "#fb7185";
        playTone(api, 180, 0.16);
      }
    }
  }

  window.DinoAlienGames.register("tournee_stellaire", {
    init(env) {
      const p = (env && env.params) || {};
      const totalRounds = Math.max(1, Math.min(2, Math.floor(Number(p.rounds) || 2)));
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        totalRounds,
        roundIdx: 1,
        nodes: [],
        playerTour: [],
        pop: [],
        gaBest: [],
        gaBestLen: 0,
        gaGen: 0,
        gaTimer: 0,
        focusId: 0,
        score: 0,
        dinosSaved: 0,
        beatStrictAll: true,
        bannerMsg: "",
        bannerColor: "#fde047",
        transitionTimer: 0,
        time: 0,
        done: false
      };
      buildRound(s, 1);
      return s;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      if (s.transitionTimer > 0) {
        s.transitionTimer -= dt;
        if (s.transitionTimer <= 0) {
          s.transitionTimer = 0;
          buildRound(s, s.roundIdx + 1);
        }
      } else {
        // Évolution continue du GA en parallèle
        s.gaTimer += dt;
        while (s.gaTimer >= 0.04) {
          s.gaTimer -= 0.04;
          evolveStep(s);
        }
      }

      const tr = getTransform(s, api);
      const px = (input.x - tr.ox) / tr.scale;
      const py = (input.y - tr.oy) / tr.scale;

      if (input.justRightDown) {
        undoLast(s, api);
      }

      if (input.justDown) {
        if (hitRect(px, py, getUndoRect())) {
          undoLast(s, api);
        } else if (hitRect(px, py, getResetRect())) {
          resetTour(s, api);
        } else {
          let hitNode = null;
          let bestD = 26;
          for (const n of s.nodes) {
            const d = Math.hypot(px - n.x, py - n.y);
            if (d < bestD) {
              bestD = d;
              hitNode = n;
            }
          }
          if (hitNode) {
            selectStar(s, hitNode.id, api);
            if (s.done) return;
          }
        }
      }

      // Bonus clavier : choisir l'étoile suivante / action pour valider
      if (input.justKeys && s.nodes.length > 0) {
        if (input.justKeys.left || input.justKeys.up) {
          s.focusId = (s.focusId - 1 + s.nodes.length) % s.nodes.length;
        } else if (input.justKeys.right || input.justKeys.down) {
          s.focusId = (s.focusId + 1) % s.nodes.length;
        } else if (input.justKeys.action) {
          selectStar(s, s.focusId, api);
          if (s.done) return;
        }
      }

      const roundBase = (s.roundIdx - 1) / s.totalRounds;
      const tourFrac = s.nodes.length > 0 ? s.playerTour.length / s.nodes.length : 0;
      const prog = Math.min(0.98, roundBase + (tourFrac * 0.9) / s.totalRounds);
      if (api && api.setProgress) api.setProgress(prog);
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 30, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#170e2e");
      bg.addColorStop(1, "#040611");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Carte stellaire
      ctx.fillStyle = "rgba(8, 13, 28, 0.85)";
      ctx.strokeStyle = "rgba(192, 132, 252, 0.45)";
      ctx.lineWidth = 2;
      rrect(ctx, 14, 10, VW - 28, 360, 12);
      ctx.fill();
      ctx.stroke();

      // Grille astronomique discrète
      ctx.strokeStyle = "rgba(192, 132, 252, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 50; x < VW - 30; x += 50) {
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, 368); ctx.stroke();
      }
      for (let y = 50; y < 368; y += 50) {
        ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(VW - 16, y); ctx.stroke();
      }

      // Boucle de l'algorithme génétique IA (pointillés magenta)
      if (s.gaBest.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(232, 121, 249, 0.62)";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        s.gaBest.forEach((id, idx) => {
          const n = s.nodes[id];
          if (!n) return;
          if (idx === 0) ctx.moveTo(n.x, n.y);
          else ctx.lineTo(n.x, n.y);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Boucle du joueur (cyan brillant)
      if (s.playerTour.length > 1) {
        ctx.save();
        ctx.strokeStyle = "#38d6ff";
        ctx.shadowColor = "#38d6ff";
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3.5;
        ctx.lineJoin = "round";
        ctx.beginPath();
        s.playerTour.forEach((id, idx) => {
          const n = s.nodes[id];
          if (!n) return;
          if (idx === 0) ctx.moveTo(n.x, n.y);
          else ctx.lineTo(n.x, n.y);
        });
        if (s.playerTour.length === s.nodes.length) ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Étoiles
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const n of s.nodes) {
        const orderIdx = s.playerTour.indexOf(n.id);
        const isFirst = orderIdx === 0;
        const isVisited = orderIdx >= 0;
        const isFocused = n.id === s.focusId;

        if (isFocused) {
          ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 18, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isVisited ? (isFirst ? "#fde047" : "#38d6ff") : "#1e293b";
        ctx.strokeStyle = isVisited ? "#ffffff" : "#c084fc";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isVisited ? "#050a12" : "#e9d5ff";
        ctx.font = "900 12px system-ui, sans-serif";
        ctx.fillText(isVisited ? String(orderIdx + 1) : "★", n.x, n.y + 0.5);
      }

      // Message de retour
      if (s.bannerMsg) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.9)";
        rrect(ctx, 70, 18, VW - 140, 28, 8);
        ctx.fill();
        ctx.fillStyle = s.bannerColor;
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.fillText(s.bannerMsg, VW * 0.5, 32);
      }

      // Barre du bas : Annuler, Reset & longueurs comparées
      const undoR = getUndoRect();
      ctx.fillStyle = s.playerTour.length > 0 ? "#1e3a5f" : "#0f172a";
      ctx.strokeStyle = s.playerTour.length > 0 ? "#38d6ff" : "#334155";
      ctx.lineWidth = 1.8;
      rrect(ctx, undoR.x, undoR.y, undoR.w, undoR.h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.playerTour.length > 0 ? "#e0f2fe" : "#64748b";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText("↩ Annuler", undoR.x + undoR.w * 0.5, undoR.y + undoR.h * 0.5);

      const resetR = getResetRect();
      ctx.fillStyle = "#31183b";
      ctx.strokeStyle = "#c084fc";
      rrect(ctx, resetR.x, resetR.y, resetR.w, resetR.h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f3e8ff";
      ctx.fillText("🔄 Reset", resetR.x + resetR.w * 0.5, resetR.y + resetR.h * 0.5);

      const pLen = Math.round(partialLength(s.nodes, s.playerTour));
      const gLen = Math.round(s.gaBestLen);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillText(`Vous: ${pLen}  |  IA: ${gLen}`, VW - 26, 403);

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#e9d5ff";
      ctx.fillText(`🧭 Manche ${s.roundIdx}/${s.totalRounds} (${s.nodes.length}★)`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(`Étoiles ${s.playerTour.length}/${s.nodes.length}`, s.W - 18, tr.hudY);
    }
  });
})();
