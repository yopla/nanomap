// Soute de l'Épave — Cargaison Polyomino (games/soute_epave/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 540;
  const VH = 460;
  const BAY_W = 10;
  const BAY_H = 7;
  const CELL = 36;
  const BAY_OX = (VW - BAY_W * CELL) * 0.5; // 90
  const BAY_OY = 20;

  const BULKHEADS = [
    { gx: 0, gy: 0, cells: [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]], col: "#334155", label: "Coque" },
    { gx: 3, gy: 0, cells: [[0,0],[1,0],[2,0],[3,0]], col: "#334155", label: "Voile" },
    { gx: 6, gy: 5, cells: [[0,0],[1,0],[0,1],[1,1]], col: "#334155", label: "Boîte" }
  ];

  const MODULE_DEFS = [
    { cells: [[0,0],[1,0],[2,0],[1,1],[2,1]], col: "#38f2e6", glyph: "▲", rot: 1 },
    { cells: [[1,0],[2,0],[0,1],[1,1]], col: "#fbbf24", glyph: "●", rot: 1 },
    { cells: [[0,0],[1,0],[2,0],[0,1],[1,1]], col: "#4ade80", glyph: "◆", rot: 2 },
    { cells: [[0,0],[1,0],[0,1],[1,1],[0,2]], col: "#f472b6", glyph: "☾", rot: 1 },
    { cells: [[2,0],[0,1],[1,1],[2,1],[1,2]], col: "#c084fc", glyph: "✦", rot: 1 },
    { cells: [[2,0],[3,0],[0,1],[1,1],[2,1]], col: "#38bdf8", glyph: "☀", rot: 0 },
    { cells: [[2,0],[1,1],[2,1],[0,2],[1,2]], col: "#fb7185", glyph: "▲", rot: 1 },
    { cells: [[0,0],[1,0],[0,1],[1,1]], col: "#facc15", glyph: "●", rot: 0 },
    { cells: [[0,0],[1,0],[2,0],[0,1],[1,1]], col: "#2dd4bf", glyph: "◆", rot: 3 },
    { cells: [[1,0],[0,1],[1,1],[0,2],[1,2]], col: "#a78bfa", glyph: "☾", rot: 1 },
    { cells: [[0,0],[0,1],[1,1],[2,1]], col: "#60a5fa", glyph: "✦", rot: 2 },
    { cells: [[0,0],[0,1],[1,1],[2,1]], col: "#fb923c", glyph: "☀", rot: 1 }
  ];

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
    return { top, hudY, playTop, scale, ox, oy };
  }

  function rotateCellsCW(cells) {
    const rot = cells.map(([x, y]) => [-y, x]);
    let minX = Infinity, minY = Infinity;
    for (const [x, y] of rot) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
    }
    return rot.map(([x, y]) => [x - minX, y - minY]);
  }

  function pieceBounds(cells) {
    let maxX = 0, maxY = 0;
    for (const [x, y] of cells) {
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    return { w: maxX + 1, h: maxY + 1 };
  }

  function canPlaceInBay(s, piece, gx, gy) {
    const occ = new Set();
    for (const bh of BULKHEADS) {
      for (const [cx, cy] of bh.cells) occ.add(`${bh.gx + cx},${bh.gy + cy}`);
    }
    for (const other of s.pieces) {
      if (other === piece || !other.inBay) continue;
      for (const [cx, cy] of other.cells) occ.add(`${other.gx + cx},${other.gy + cy}`);
    }
    for (const [cx, cy] of piece.cells) {
      const x = gx + cx;
      const y = gy + cy;
      if (x < 0 || x >= BAY_W || y < 0 || y >= BAY_H) return false;
      if (occ.has(`${x},${y}`)) return false;
    }
    return true;
  }

  function countFilled(s) {
    let total = 0;
    for (const bh of BULKHEADS) total += bh.cells.length;
    for (const p of s.pieces) {
      if (p.inBay) total += p.cells.length;
    }
    return total;
  }

  function spawnSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      s.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.45, maxLife: 0.45, col });
    }
  }

  function hitTestPiece(piece, vx, vy) {
    const cs = piece.inBay || piece.dragging ? CELL : 18;
    for (const [cx, cy] of piece.cells) {
      const rx = piece.px + cx * cs;
      const ry = piece.py + cy * cs;
      if (vx >= rx - 4 && vx <= rx + cs + 4 && vy >= ry - 4 && vy <= ry + cs + 4) {
        return true;
      }
    }
    return false;
  }

  window.DinoAlienGames.register("soute_epave", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCells = Math.max(40, Math.min(70, Math.floor(Number(p.targetCells) || 63)));
      const pieces = MODULE_DEFS.map((def, idx) => {
        let cells = def.cells.map((c) => [c[0], c[1]]);
        for (let r = 0; r < (def.rot || 0); r++) cells = rotateCellsCW(cells);
        const col = idx % 6;
        const row = Math.floor(idx / 6);
        const homeX = 24 + col * 84;
        const homeY = 296 + row * 76;
        return {
          id: idx,
          cells,
          col: def.col,
          glyph: def.glyph,
          inBay: false,
          gx: 0,
          gy: 0,
          homeX,
          homeY,
          px: homeX,
          py: homeY,
          dragging: false
        };
      });

      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        pieces,
        held: null,
        selectedIdx: 0,
        downStart: { x: 0, y: 0 },
        dragMoved: false,
        dragOff: { x: 0, y: 0 },
        wasInBay: false,
        oldGx: 0,
        oldGy: 0,
        filledCells: 14,
        targetCells,
        sparks: [],
        time: 0,
        done: false
      };
      s.filledCells = countFilled(s);
      return s;
    },

    resize(s, W, H) {
      s.W = Math.max(1, Number(W) || s.W || 600);
      s.H = Math.max(1, Number(H) || s.H || 600);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      const tr = getTransform(s, api);
      const vxPtr = (input.x - tr.ox) / tr.scale;
      const vyPtr = (input.y - tr.oy) / tr.scale;

      // Saisie d'une pièce au pointeur
      if (input.justDown) {
        s.downStart.x = vxPtr;
        s.downStart.y = vyPtr;
        s.dragMoved = false;
        s.held = null;
        for (let i = s.pieces.length - 1; i >= 0; i--) {
          const pc = s.pieces[i];
          if (hitTestPiece(pc, vxPtr, vyPtr)) {
            s.held = pc;
            s.selectedIdx = i;
            s.wasInBay = pc.inBay;
            s.oldGx = pc.gx;
            s.oldGy = pc.gy;
            pc.dragging = true;
            const b = pieceBounds(pc.cells);
            s.dragOff.x = b.w * CELL * 0.5;
            s.dragOff.y = b.h * CELL * 0.5;
            pc.px = vxPtr - s.dragOff.x;
            pc.py = vyPtr - s.dragOff.y;
            break;
          }
        }
      }

      if (input.down && s.held) {
        if (Math.hypot(vxPtr - s.downStart.x, vyPtr - s.downStart.y) > 9) {
          s.dragMoved = true;
        }
        s.held.px = vxPtr - s.dragOff.x;
        s.held.py = vyPtr - s.dragOff.y;
      }

      if (input.justUp && s.held) {
        const pc = s.held;
        pc.dragging = false;
        s.held = null;

        if (!s.dragMoved) {
          // Tap sur pièce = rotation 90° horaire
          const nextCells = rotateCellsCW(pc.cells);
          const oldCells = pc.cells;
          pc.cells = nextCells;
          if (s.wasInBay) {
            if (canPlaceInBay(s, pc, s.oldGx, s.oldGy)) {
              pc.inBay = true;
              pc.gx = s.oldGx;
              pc.gy = s.oldGy;
              pc.px = BAY_OX + pc.gx * CELL;
              pc.py = BAY_OY + pc.gy * CELL;
            } else {
              pc.cells = oldCells;
              pc.px = BAY_OX + pc.gx * CELL;
              pc.py = BAY_OY + pc.gy * CELL;
            }
          } else {
            pc.inBay = false;
            pc.px = pc.homeX;
            pc.py = pc.homeY;
          }
          if (api && api.audio && api.audio.playNote) api.audio.playNote(587, 0.06, "triangle");
        } else {
          // Relâchement après glissement -> tenter d'aimanter dans la soute 10x7
          const cgx = Math.round((pc.px - BAY_OX) / CELL);
          const cgy = Math.round((pc.py - BAY_OY) / CELL);
          const nearBay = pc.py < BAY_OY + BAY_H * CELL + 18;
          if (nearBay && canPlaceInBay(s, pc, cgx, cgy)) {
            pc.inBay = true;
            pc.gx = cgx;
            pc.gy = cgy;
            pc.px = BAY_OX + cgx * CELL;
            pc.py = BAY_OY + cgy * CELL;
            if (!s.wasInBay && api && api.addScore) api.addScore(15);
            spawnSparks(s, pc.px + CELL * 0.5, pc.py + CELL * 0.5, pc.col, 10);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(440, 0.09, "sine");
          } else if (nearBay && s.wasInBay && canPlaceInBay(s, pc, s.oldGx, s.oldGy)) {
            pc.inBay = true;
            pc.gx = s.oldGx;
            pc.gy = s.oldGy;
            pc.px = BAY_OX + pc.gx * CELL;
            pc.py = BAY_OY + pc.gy * CELL;
          } else {
            pc.inBay = false;
            pc.px = pc.homeX;
            pc.py = pc.homeY;
          }
        }
      }

      // Bonus clavier : tourner la pièce sélectionnée avec Espace/Haut
      if (input.justKeys && (input.justKeys.action || input.justKeys.up)) {
        const pc = s.pieces[s.selectedIdx];
        if (pc && !pc.inBay) {
          pc.cells = rotateCellsCW(pc.cells);
        }
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      s.filledCells = countFilled(s);
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, (s.filledCells - 14) / Math.max(1, s.targetCells - 14)));
      }

      if (s.filledCells >= s.targetCells && !s.done) {
        s.done = true;
        const bonus = Math.round(Math.max(0, Number(api && api.remaining) || 0) * 4);
        if (api && api.addScore && bonus > 0) api.addScore(100 + bonus);
        if (api && api.saveDino) api.saveDino(3);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        if (api && api.win) {
          api.win("Soute de l'épave rangée !", {
            dinosSaved: 3,
            perfect: s.filledCells >= 68
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#101827");
      bg.addColorStop(1, "#070b14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Cadre soute 10x7
      ctx.fillStyle = "rgba(10, 17, 32, 0.92)";
      ctx.strokeStyle = "rgba(56, 242, 230, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.fillRect(BAY_OX, BAY_OY, BAY_W * CELL, BAY_H * CELL);
      ctx.strokeRect(BAY_OX, BAY_OY, BAY_W * CELL, BAY_H * CELL);

      ctx.strokeStyle = "rgba(56, 242, 230, 0.14)";
      ctx.lineWidth = 1;
      for (let x = 1; x < BAY_W; x++) {
        ctx.beginPath();
        ctx.moveTo(BAY_OX + x * CELL, BAY_OY);
        ctx.lineTo(BAY_OX + x * CELL, BAY_OY + BAY_H * CELL);
        ctx.stroke();
      }
      for (let y = 1; y < BAY_H; y++) {
        ctx.beginPath();
        ctx.moveTo(BAY_OX, BAY_OY + y * CELL);
        ctx.lineTo(BAY_OX + BAY_W * CELL, BAY_OY + y * CELL);
        ctx.stroke();
      }

      // Cloisons de l'épave déjà fixées
      for (const bh of BULKHEADS) {
        for (const [cx, cy] of bh.cells) {
          const rx = BAY_OX + (bh.gx + cx) * CELL + 2;
          const ry = BAY_OY + (bh.gy + cy) * CELL + 2;
          ctx.fillStyle = "#1e293b";
          ctx.strokeStyle = "#64748b";
          ctx.lineWidth = 1.8;
          ctx.fillRect(rx, ry, CELL - 4, CELL - 4);
          ctx.strokeRect(rx, ry, CELL - 4, CELL - 4);
        }
      }

      // Fantôme de placement pendant le glissement
      if (s.held) {
        const cgx = Math.round((s.held.px - BAY_OX) / CELL);
        const cgy = Math.round((s.held.py - BAY_OY) / CELL);
        const ok = canPlaceInBay(s, s.held, cgx, cgy);
        ctx.fillStyle = ok ? "rgba(74, 222, 128, 0.28)" : "rgba(248, 113, 113, 0.28)";
        ctx.strokeStyle = ok ? "#4ade80" : "#f87171";
        ctx.lineWidth = 2;
        for (const [cx, cy] of s.held.cells) {
          const gx = cgx + cx;
          const gy = cgy + cy;
          if (gx < 0 || gx >= BAY_W || gy < 0 || gy >= BAY_H) continue;
          ctx.fillRect(BAY_OX + gx * CELL + 2, BAY_OY + gy * CELL + 2, CELL - 4, CELL - 4);
          ctx.strokeRect(BAY_OX + gx * CELL + 2, BAY_OY + gy * CELL + 2, CELL - 4, CELL - 4);
        }
      }

      // Zone dock de récupération
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(10, 284, VW - 20, 166);
      ctx.strokeRect(10, 284, VW - 20, 166);

      // Pièces polyominos (en dock puis en soute puis tenue au-dessus)
      for (const pc of s.pieces) {
        if (pc === s.held) continue;
        const cs = pc.inBay ? CELL : 18;
        ctx.fillStyle = pc.col;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.8;
        for (const [cx, cy] of pc.cells) {
          const rx = pc.px + cx * cs + 1.5;
          const ry = pc.py + cy * cs + 1.5;
          ctx.fillRect(rx, ry, cs - 3, cs - 3);
          ctx.strokeRect(rx, ry, cs - 3, cs - 3);
        }
      }
      if (s.held) {
        const pc = s.held;
        ctx.fillStyle = pc.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        for (const [cx, cy] of pc.cells) {
          const rx = pc.px + cx * CELL + 2;
          const ry = pc.py + cy * CELL + 2;
          ctx.fillRect(rx, ry, CELL - 4, CELL - 4);
          ctx.strokeRect(rx, ry, CELL - 4, CELL - 4);
        }
      }

      for (const sp of s.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      const pct = Math.round((s.filledCells / 70) * 100);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`📦 Soute ${s.filledCells}/70 (${pct}%)`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#38f2e6";
      ctx.fillText("Cible ≥ 63/70 (90%)", s.W - 18, tr.hudY);
    }
  });
})();
