// Somme Glissée — Code Stellaire (games/somme_glissee/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 450;
  const G = 6;
  const CELL = 56;
  const BOARD = G * CELL;
  const OX = (VW - BOARD) * 0.5;
  const OY = 88;
  const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];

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

  function makeTile(yOff) {
    return {
      v: 1 + Math.floor(Math.random() * 9),
      sel: false,
      yOff: yOff || 0,
      alpha: 1
    };
  }

  // Génère une somme cible à partir d'une marche orthogonale réelle sur la grille actuelle
  function pickGuaranteedTarget(grid, prevTarget) {
    let bestSum = 12;
    for (let attempt = 0; attempt < 36; attempt++) {
      let c = Math.floor(Math.random() * G);
      let r = Math.floor(Math.random() * G);
      const wantLen = 3 + (attempt % 2); // 3 ou 4 cases orthogonales
      const visited = new Set([r * G + c]);
      let sum = grid[c][r].v;
      let steps = 1;

      while (steps < wantLen) {
        const nbrs = [];
        for (const [dc, dr] of ORTHO) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc >= 0 && nc < G && nr >= 0 && nr < G && !visited.has(nr * G + nc)) {
            nbrs.push([nc, nr]);
          }
        }
        if (nbrs.length === 0) break;
        const pick = nbrs[Math.floor(Math.random() * nbrs.length)];
        c = pick[0];
        r = pick[1];
        visited.add(r * G + c);
        sum += grid[c][r].v;
        steps++;
      }

      if (steps >= 2) {
        bestSum = sum;
        if (sum !== prevTarget && steps >= 3) return sum;
      }
    }
    return bestSum;
  }

  function clearSelection(s) {
    for (let c = 0; c < G; c++) {
      for (let r = 0; r < G; r++) {
        if (s.grid[c] && s.grid[c][r]) s.grid[c][r].sel = false;
      }
    }
    s.path = [];
    s.curSum = 0;
  }

  function addOrBacktrack(s, c, r, api) {
    if (c < 0 || c >= G || r < 0 || r >= G || !s.grid[c] || !s.grid[c][r]) return;
    if (s.path.length === 0) {
      s.path.push({ c, r });
      s.grid[c][r].sel = true;
      s.curSum = s.grid[c][r].v;
      return;
    }
    const last = s.path[s.path.length - 1];
    if (c === last.c && r === last.r) return;

    // Adjacence orthogonale stricte
    if (Math.abs(c - last.c) + Math.abs(r - last.r) !== 1) return;

    if (s.path.length > 1) {
      const prev = s.path[s.path.length - 2];
      if (c === prev.c && r === prev.r) {
        const popped = s.path.pop();
        s.grid[popped.c][popped.r].sel = false;
        s.curSum -= s.grid[popped.c][popped.r].v;
        return;
      }
    }

    if (!s.grid[c][r].sel) {
      s.path.push({ c, r });
      s.grid[c][r].sel = true;
      s.curSum += s.grid[c][r].v;
      if (api && api.audio && api.audio.playNote) {
        api.audio.playNote(320 + Math.min(10, s.path.length) * 45, 0.05, "sine");
      }
    }
  }

  function commitPath(s, api) {
    if (s.done) {
      clearSelection(s);
      return;
    }
    if (s.path.length >= 2 && s.curSum === s.targetSum) {
      const pts = s.curSum * s.path.length + 25;
      s.matches += 1;
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      if (api && api.saveDino) api.saveDino(1);
      if (api && api.audio) {
        if (api.audio.playNote) api.audio.playNote(660, 0.14, "triangle");
        else if (api.audio.beep) api.audio.beep(660, 0.14);
      }

      for (const pt of s.path) {
        const cx = OX + (pt.c + 0.5) * CELL;
        const cy = OY + (pt.r + 0.5) * CELL;
        for (let k = 0; k < 6; k++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 40 + Math.random() * 110;
          s.particles.push({
            x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: 0.45, maxLife: 0.45, color: "#4ade80"
          });
        }
        s.grid[pt.c][pt.r] = null;
      }

      s.floats.push({
        x: VW * 0.5,
        y: OY - 12,
        text: `✓ ${s.targetSum} ! +${pts}`,
        color: "#4ade80",
        life: 0.95
      });

      // Gravité + renouvellement des cases utilisées
      for (let c = 0; c < G; c++) {
        let writeR = G - 1;
        for (let r = G - 1; r >= 0; r--) {
          if (s.grid[c][r] !== null) {
            if (writeR !== r) {
              const t = s.grid[c][r];
              t.yOff = (r - writeR) * CELL;
              s.grid[c][writeR] = t;
              s.grid[c][r] = null;
            }
            writeR--;
          }
        }
        let spawnN = 0;
        for (let r = writeR; r >= 0; r--) {
          s.grid[c][r] = makeTile(-(spawnN + 1) * CELL * 0.85);
          spawnN++;
        }
      }

      s.path = [];
      s.curSum = 0;
      s.targetSum = pickGuaranteedTarget(s.grid, s.targetSum);

      if (s.matches >= s.targetCount && !s.done) {
        if (api && api.setProgress) api.setProgress(1);
        s.done = true;
        const bonus = Math.round(Math.max(0, (api && api.remaining) || 0) * 8);
        if (api && api.addScore) api.addScore(bonus);
        if (api && api.win) {
          api.win("8 sommes stellaires décodées !", {
            dinosSaved: s.matches,
            perfect: s.wrongAttempts === 0
          });
        }
      }
    } else {
      if (s.path.length >= 2) {
        s.wrongAttempts += 1;
        s.floats.push({
          x: VW * 0.5,
          y: OY - 12,
          text: `${s.curSum} ≠ ${s.targetSum}`,
          color: "#f87171",
          life: 0.7
        });
      }
      clearSelection(s);
    }
  }

  window.DinoAlienGames.register("somme_glissee", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCount = Math.max(3, Math.floor(Number(p.targetCount) || 8));
      const grid = Array.from({ length: G }, () => Array.from({ length: G }, () => makeTile(0)));
      const targetSum = pickGuaranteedTarget(grid, -1);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        G,
        grid,
        targetSum,
        targetCount,
        matches: 0,
        score: 0,
        wrongAttempts: 0,
        path: [],
        curSum: 0,
        dragging: false,
        kbTracing: false,
        cursor: { c: 2, r: 2 },
        particles: [],
        floats: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      const tr = getTransform(s, api);
      const px = (input.x - tr.ox) / tr.scale;
      const py = (input.y - tr.oy) / tr.scale;

      // Animation des tuiles tombantes
      const damp = Math.exp(-15 * dt);
      for (let c = 0; c < G; c++) {
        for (let r = 0; r < G; r++) {
          const t = s.grid[c][r];
          if (!t) continue;
          if (Math.abs(t.yOff) > 0.5) t.yOff *= damp;
          else t.yOff = 0;
        }
      }

      // Tracé au pointeur / doigt
      if (input.justDown) {
        const c = Math.floor((px - OX) / CELL);
        const r = Math.floor((py - OY) / CELL);
        if (c >= 0 && c < G && r >= 0 && r < G) {
          clearSelection(s);
          s.dragging = true;
          s.kbTracing = false;
          s.cursor = { c, r };
          addOrBacktrack(s, c, r, api);
        }
      } else if (s.dragging && input.down) {
        const c = Math.floor((px - OX) / CELL);
        const r = Math.floor((py - OY) / CELL);
        if (c >= 0 && c < G && r >= 0 && r < G) {
          const cx = OX + (c + 0.5) * CELL;
          const cy = OY + (r + 0.5) * CELL;
          if (Math.hypot(px - cx, py - cy) <= CELL * 0.48) {
            s.cursor = { c, r };
            addOrBacktrack(s, c, r, api);
          }
        }
      } else if (s.dragging && (input.justUp || !input.down)) {
        s.dragging = false;
        commitPath(s, api);
        if (s.done) return;
      }

      // Bonus clavier
      if (!s.dragging && input.justKeys) {
        let moved = false;
        if (input.justKeys.left) { s.cursor.c = Math.max(0, s.cursor.c - 1); moved = true; }
        else if (input.justKeys.right) { s.cursor.c = Math.min(G - 1, s.cursor.c + 1); moved = true; }
        else if (input.justKeys.up) { s.cursor.r = Math.max(0, s.cursor.r - 1); moved = true; }
        else if (input.justKeys.down) { s.cursor.r = Math.min(G - 1, s.cursor.r + 1); moved = true; }

        if (moved && s.kbTracing) {
          addOrBacktrack(s, s.cursor.c, s.cursor.r, api);
        }
        if (input.justKeys.action) {
          if (!s.kbTracing) {
            clearSelection(s);
            s.kbTracing = true;
            addOrBacktrack(s, s.cursor.c, s.cursor.r, api);
          } else {
            s.kbTracing = false;
            commitPath(s, api);
            if (s.done) return;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.floats.length - 1; i >= 0; i--) {
        s.floats[i].y -= 28 * dt;
        s.floats[i].life -= dt;
        if (s.floats[i].life <= 0) s.floats.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.matches / s.targetCount));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 30, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#1d1633");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      const isMatch = s.path.length >= 2 && s.curSum === s.targetSum;
      const isOver = s.curSum > s.targetSum;

      // Panneau Cible en haut du plateau
      ctx.fillStyle = "#0e172a";
      ctx.strokeStyle = isMatch ? "#4ade80" : (isOver ? "#f87171" : "#facc15");
      ctx.lineWidth = 2.5;
      rrect(ctx, OX, 12, BOARD, 60, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fde047";
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.fillText(`CIBLE : ${s.targetSum}`, OX + 16, 42);

      ctx.textAlign = "right";
      ctx.font = "800 17px system-ui, sans-serif";
      ctx.fillStyle = isMatch ? "#4ade80" : (isOver ? "#fca5a5" : "#38d6ff");
      const sumTxt = s.path.length > 0 ? `Somme : ${s.curSum}${isMatch ? " ✓" : ""}` : "Trace 2+ cases";
      ctx.fillText(sumTxt, OX + BOARD - 16, 42);

      // Fond du plateau 6x6
      ctx.fillStyle = "#091122";
      ctx.strokeStyle = "#2b4b75";
      ctx.lineWidth = 2;
      rrect(ctx, OX - 6, OY - 6, BOARD + 12, BOARD + 12, 12);
      ctx.fill();
      ctx.stroke();

      // Trait du chemin orthogonal
      if (s.path.length > 1) {
        ctx.save();
        ctx.strokeStyle = isMatch ? "#4ade80" : (isOver ? "#f87171" : "#38d6ff");
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        s.path.forEach((pt, idx) => {
          const cx = OX + (pt.c + 0.5) * CELL;
          const cy = OY + (pt.r + 0.5) * CELL;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Tuiles 1-9
      for (let c = 0; c < G; c++) {
        for (let r = 0; r < G; r++) {
          const t = s.grid[c][r];
          if (!t) continue;
          const cx = OX + (c + 0.5) * CELL;
          const cy = OY + (r + 0.5) * CELL + t.yOff;
          const rad = 22;

          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fillStyle = t.sel ? (isMatch ? "#14532d" : (isOver ? "#450a0a" : "#0c4a6e")) : "#132038";
          ctx.fill();
          ctx.lineWidth = t.sel ? 3 : 2;
          ctx.strokeStyle = t.sel ? (isMatch ? "#4ade80" : (isOver ? "#f87171" : "#38d6ff")) : "#f472b6";
          ctx.stroke();

          ctx.fillStyle = "#f8fafc";
          ctx.font = "900 20px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(t.v), cx, cy + 1);
          ctx.restore();
        }
      }

      // Curseur clavier discret
      ctx.strokeStyle = s.kbTracing ? "#fde047" : "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(OX + s.cursor.c * CELL + 3, OY + s.cursor.r * CELL + 3, CELL - 6, CELL - 6);

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of s.floats) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(`🔢 Sommes ${s.matches}/${s.targetCount}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`Score ${s.score}`, s.W - 18, tr.hudY);
    }
  });
})();
