// Écho Sombre — Sonar Nocturne (games/echo_sombre/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 15;
  const ROWS = 11;
  const CELL = 32;
  const VW = COLS * CELL;
  const VH = ROWS * CELL;

  const MAZE_STR = [
    "111111111111111",
    "100010000010001",
    "101010111010101",
    "101000100000101",
    "101110101110101",
    "100000001000001",
    "111011101011101",
    "100010000010001",
    "101110111010111",
    "100000100000001",
    "111111111111111"
  ];

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(180, (s.H || 600) - topY - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { safeTop, hudY, topY, scale, ox, oy };
  }

  function isWall(c, r) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return MAZE_STR[r][c] === "1";
  }

  function collidesMaze(x, y, rad) {
    const minC = Math.floor((x - rad) / CELL);
    const maxC = Math.floor((x + rad) / CELL);
    const minR = Math.floor((y - rad) / CELL);
    const maxR = Math.floor((y + rad) / CELL);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (isWall(c, r)) return true;
      }
    }
    return false;
  }

  function moveWithSlide(ent, vx, vy, dt, rad) {
    const nx = ent.x + vx * dt;
    if (!collidesMaze(nx, ent.y, rad)) ent.x = nx;
    const ny = ent.y + vy * dt;
    if (!collidesMaze(ent.x, ny, rad)) ent.y = ny;
  }

  function bfsNextStep(sc, sr, tc, tr) {
    if (sc === tc && sr === tr) return null;
    const seen = new Uint8Array(COLS * ROWS);
    const q = [{ c: tc, r: tr }];
    seen[tr * COLS + tc] = 1;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      for (const d of dirs) {
        const nc = cur.c + d[0];
        const nr = cur.r + d[1];
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || isWall(nc, nr)) continue;
        if (nc === sc && nr === sr) {
          return { c: cur.c, r: cur.r };
        }
        const idx = nr * COLS + nc;
        if (!seen[idx]) {
          seen[idx] = 1;
          q.push({ c: nc, r: nr });
        }
      }
    }
    return null;
  }

  function emitSonar(s, x, y, api) {
    s.waves.push({ x, y, r: 6, maxR: 255, age: 0, life: 0.9 });
    s.pings += 1;
    const pc = Math.max(1, Math.min(COLS - 2, Math.floor(x / CELL)));
    const pr = Math.max(1, Math.min(ROWS - 2, Math.floor(y / CELL)));
    for (const pw of s.prowlers) {
      if (Math.hypot(pw.x - x, pw.y - y) <= 430) {
        pw.target = { c: pc, r: pr };
        pw.alertTimer = 4.4;
      }
    }
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(523.25, 0.14, "sine");
    }
  }

  window.DinoAlienGames.register("echo_sombre", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const maxHearts = Math.max(1, Math.floor(Number(p.maxHearts) || 3));
      const prowlerSpeed = Math.max(40, Number(p.prowlerSpeed) || 72);

      const lit = [];
      for (let r = 0; r < ROWS; r++) {
        lit.push(new Float32Array(COLS));
      }

      const startX = 1.5 * CELL;
      const startY = 1.5 * CELL;
      const exitX = 13.5 * CELL;
      const exitY = 9.5 * CELL;

      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        cols: COLS, rows: ROWS, cell: CELL,
        maze: MAZE_STR,
        lit,
        player: { x: startX, y: startY, r: 9.5, invuln: 0 },
        exit: { x: exitX, y: exitY, r: 13, lit: 0.2 },
        initDist: Math.hypot(exitX - startX, exitY - startY),
        prowlers: [
          { x: 13.5 * CELL, y: 1.5 * CELL, r: 10, dirC: -1, dirR: 0, target: null, alertTimer: 0, lit: 0, baseSpd: prowlerSpeed },
          { x: 1.5 * CELL, y: 9.5 * CELL, r: 10, dirC: 1, dirR: 0, target: null, alertTimer: 0, lit: 0, baseSpd: prowlerSpeed }
        ],
        waves: [{ x: startX, y: startY, r: 8, maxR: 220, age: 0, life: 0.85 }],
        hearts: maxHearts,
        maxHearts,
        pings: 0,
        hitFlash: 0,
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
      s.hitFlash = Math.max(0, s.hitFlash - dt * 2.8);
      s.player.invuln = Math.max(0, s.player.invuln - dt);

      const lay = getLayout(s, api);
      const vxPtr = Math.max(0, Math.min(VW, (input.x - lay.ox) / lay.scale));
      const vyPtr = Math.max(0, Math.min(VH, (input.y - lay.oy) / lay.scale));

      // Déclenchement sonar sur tap ou touche action
      if (input.justDown || (input.justKeys && input.justKeys.action)) {
        emitSonar(s, s.player.x, s.player.y, api);
      }

      // Déplacement alien (pointeur maintenu ou clavier)
      const pSpd = 142;
      let vx = 0;
      let vy = 0;
      if (input.keys) {
        if (input.keys.left) vx -= 1;
        if (input.keys.right) vx += 1;
        if (input.keys.up) vy -= 1;
        if (input.keys.down) vy += 1;
      }
      if (vx !== 0 || vy !== 0) {
        const m = Math.hypot(vx, vy) || 1;
        vx = (vx / m) * pSpd;
        vy = (vy / m) * pSpd;
      } else if (input.down) {
        const dx = vxPtr - s.player.x;
        const dy = vyPtr - s.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          vx = (dx / d) * pSpd;
          vy = (dy / d) * pSpd;
        }
      }
      moveWithSlide(s.player, vx, vy, dt, s.player.r);

      // Déclin lumière des cases
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.lit[r][c] > 0) s.lit[r][c] = Math.max(0, s.lit[r][c] - dt * 0.36);
        }
      }
      s.exit.lit = Math.max(0.22, s.exit.lit - dt * 0.3);

      // Ondes sonar
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.age += dt;
        w.r = 6 + (w.maxR - 6) * (w.age / w.life);
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cx = (c + 0.5) * CELL;
            const cy = (r + 0.5) * CELL;
            const d = Math.hypot(cx - w.x, cy - w.y);
            if (Math.abs(d - w.r) <= 22) {
              s.lit[r][c] = Math.max(s.lit[r][c], 1.0 - (w.age / w.life) * 0.35);
            }
          }
        }
        if (Math.abs(Math.hypot(s.exit.x - w.x, s.exit.y - w.y) - w.r) <= 24) {
          s.exit.lit = 1;
        }
        for (const pw of s.prowlers) {
          if (Math.abs(Math.hypot(pw.x - w.x, pw.y - w.y) - w.r) <= 24) {
            pw.lit = 1;
          }
        }
        if (w.age >= w.life) s.waves.splice(i, 1);
      }

      // Mise à jour des 2 rôdeurs
      for (const pw of s.prowlers) {
        pw.lit = Math.max(0, pw.lit - dt * 0.42);
        pw.alertTimer = Math.max(0, pw.alertTimer - dt);
        const curC = Math.max(1, Math.min(COLS - 2, Math.floor(pw.x / CELL)));
        const curR = Math.max(1, Math.min(ROWS - 2, Math.floor(pw.y / CELL)));
        const centerX = (curC + 0.5) * CELL;
        const centerY = (curR + 0.5) * CELL;
        const spd = pw.alertTimer > 0 ? pw.baseSpd * 1.28 : pw.baseSpd;

        let step = null;
        if (pw.alertTimer > 0 && pw.target) {
          step = bfsNextStep(curC, curR, pw.target.c, pw.target.r);
          if (!step) pw.alertTimer = 0;
        }

        if (step) {
          const tx = (step.c + 0.5) * CELL;
          const ty = (step.r + 0.5) * CELL;
          const dx = tx - pw.x;
          const dy = ty - pw.y;
          const d = Math.hypot(dx, dy) || 1;
          moveWithSlide(pw, (dx / d) * spd, (dy / d) * spd, dt, pw.r);
        } else {
          // Patrouille fluide le long des couloirs
          const nextX = pw.x + pw.dirC * spd * dt;
          const nextY = pw.y + pw.dirR * spd * dt;
          if (collidesMaze(nextX, nextY, pw.r) || (Math.hypot(pw.x - centerX, pw.y - centerY) < 2.2 && Math.random() < 0.08)) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            const opts = dirs.filter((d) => !isWall(curC + d[0], curR + d[1]));
            const nonRev = opts.filter((d) => d[0] !== -pw.dirC || d[1] !== -pw.dirR);
            const pickList = nonRev.length > 0 ? nonRev : opts;
            if (pickList.length > 0) {
              const ch = pickList[Math.floor(Math.random() * pickList.length)];
              pw.dirC = ch[0];
              pw.dirR = ch[1];
            }
          } else {
            moveWithSlide(pw, pw.dirC * spd, pw.dirR * spd, dt, pw.r);
          }
        }

        // Collision rôdeur -> joueur
        if (s.player.invuln <= 0 && Math.hypot(pw.x - s.player.x, pw.y - s.player.y) < pw.r + s.player.r - 2) {
          s.hearts -= 1;
          s.player.invuln = 1.5;
          s.hitFlash = 1;
          pw.lit = 1;
          if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
          if (s.hearts <= 0) {
            s.done = true;
            if (api && api.audio && api.audio.playFail) api.audio.playFail();
            if (api && api.fail) {
              api.fail("Capturé par un rôdeur dans le noir !", { pings: s.pings });
            }
            return;
          }
        }
      }

      // Progression & Victoire
      const distExit = Math.hypot(s.exit.x - s.player.x, s.exit.y - s.player.y);
      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(0.98, 1 - distExit / s.initDist)));
      }

      if (distExit < s.exit.r + s.player.r - 2) {
        s.done = true;
        if (api && api.setProgress) api.setProgress(1);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(180 + s.hearts * 40);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Sortie atteinte dans l'obscurité !", {
            dinosSaved: 1,
            perfect: s.hearts === s.maxHearts,
            stars: s.hearts === s.maxHearts ? 10 : 8
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#03060f";
      ctx.fillRect(0, 0, VW, VH);

      // Murs & Couloirs révélés par le sonar ou la proximité immédiate
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cx = (c + 0.5) * CELL;
          const cy = (r + 0.5) * CELL;
          const nearGlow = Math.max(0, 1 - Math.hypot(cx - s.player.x, cy - s.player.y) / 62) * 0.58;
          const light = Math.max(nearGlow, s.lit[r][c]);
          if (light <= 0.02) continue;

          if (isWall(c, r)) {
            ctx.fillStyle = `rgba(14, 116, 144, ${light * 0.55})`;
            ctx.strokeStyle = `rgba(34, 211, 238, ${light * 0.9})`;
            ctx.lineWidth = 1.6;
            ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
            ctx.strokeRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
          } else {
            ctx.fillStyle = `rgba(30, 41, 59, ${light * 0.25})`;
            ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          }
        }
      }

      // Sortie verte
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, s.exit.lit);
      ctx.fillStyle = "rgba(34, 197, 94, 0.35)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.exit.x, s.exit.y, s.exit.r + Math.sin(s.time * 5) * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Ondes sonar
      for (const w of s.waves) {
        const a = Math.max(0, 1 - w.age / w.life);
        ctx.strokeStyle = `rgba(56, 189, 248, ${a * 0.85})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rôdeurs (visibles quand éclairés ou très proches)
      for (const pw of s.prowlers) {
        const near = Math.hypot(pw.x - s.player.x, pw.y - s.player.y) < 62 ? 0.85 : 0;
        const vis = Math.max(pw.lit, near, pw.alertTimer > 0 ? 0.16 : 0);
        if (vis <= 0.03) continue;
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.fillStyle = pw.alertTimer > 0 ? "#ef4444" : "#f97316";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, pw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Yeux
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(pw.x - 4, pw.y - 3, 2.5, 2.5);
        ctx.fillRect(pw.x + 1.5, pw.y - 3, 2.5, 2.5);
        ctx.restore();
      }

      // Alien joueur
      if (s.player.invuln <= 0 || Math.floor(s.time * 14) % 2 === 0) {
        if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawAlienHero) {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.player.x, s.player.y, { scale: 0.42, time: s.time });
        } else {
          ctx.fillStyle = "#4ade80";
          ctx.beginPath();
          ctx.arc(s.player.x, s.player.y, s.player.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.3})`;
        ctx.fillRect(0, 0, VW, VH);
      }

      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      ctx.fillStyle = "#dcfce7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🔊 Tap = Sonar • Sortie verte", 18, lay.hudY);
      ctx.textAlign = "right";
      let hearts = "";
      for (let i = 0; i < s.maxHearts; i++) hearts += i < s.hearts ? "❤️" : "🖤";
      ctx.fillText(hearts, s.W - 18, lay.hudY);
    }
  });
})();
