// Jouets interactifs 36 à 40 du biome La Décharge :
// 36. soundrop_rails (Rails Sonores)
// 37. gol_music (Synthé Vie & Notes)
// 38. mosquito_swat (Tapette à Moustiques)
// 39. lights_out (Panneaux Lights Out)
// 40. postit_peel (Post-It Décollable)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 36. RAILS SONORES (inspiré de spawn/jeux/minigame12_side/soundrop_bezier_rails.html)
  // =========================================================================
  D.toys.soundrop_rails = {
    create(zone) {
      const rails = [
        { x0: -78, y0: -22, x1: -10, y1: 16, vib: 0, hue: 270 },
        { x0: 12, y0: 28, x1: 78, y1: -8, vib: 0, hue: 195 },
      ];
      return {
        emitter: { x: 0, y: -zone.radius * 0.72, pulse: 0 },
        rails,
        balls: [],
        drawing: null,
        spawnTimer: 0.25,
      };
    },
    onDown(zone, st, lx, ly) {
      st.drawing = { x0: lx, y0: ly, x1: lx, y1: ly, hue: 250 + Math.random() * 90 };
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.drawing) {
        st.drawing.x1 = lx;
        st.drawing.y1 = ly;
      }
    },
    onUp(zone, st) {
      if (!st.drawing) return;
      const len = Math.hypot(st.drawing.x1 - st.drawing.x0, st.drawing.y1 - st.drawing.y0);
      if (len >= 18) {
        if (st.rails.length >= 7) st.rails.shift();
        st.rails.push({
          x0: st.drawing.x0,
          y0: st.drawing.y0,
          x1: st.drawing.x1,
          y1: st.drawing.y1,
          vib: 0.8,
          hue: st.drawing.hue,
        });
        if (D.audio) D.audio.playNote(U.clamp(1 - len / 180, 0.1, 0.9), "sine", 0.06);
      } else {
        // Petit tap : larguer une bille bonus tout de suite
        if (st.balls.length >= 10) st.balls.shift();
        st.balls.push({
          x: st.drawing.x0,
          y: st.drawing.y0,
          vx: (Math.random() - 0.5) * 28,
          vy: 15,
          r: 5.5,
          hue: 285,
          trail: [],
        });
        if (D.audio) D.audio.playPop(540);
      }
      st.drawing = null;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 6;

      if (st.emitter.pulse > 0) st.emitter.pulse = Math.max(0, st.emitter.pulse - step * 3);
      st.spawnTimer -= step;
      if (st.spawnTimer <= 0) {
        st.spawnTimer = 0.78;
        st.emitter.pulse = 1.0;
        if (st.balls.length >= 10) st.balls.shift();
        st.balls.push({
          x: st.emitter.x + (Math.random() - 0.5) * 14,
          y: st.emitter.y + 8,
          vx: (Math.random() - 0.5) * 24,
          vy: 12,
          r: 5.2,
          hue: 265 + Math.random() * 60,
          trail: [],
        });
      }

      for (const r of st.rails) {
        if (r.vib > 0) r.vib = Math.max(0, r.vib - step * 2.4);
      }

      const sub = 2;
      const h = step / sub;
      for (let s = 0; s < sub; s++) {
        for (let i = st.balls.length - 1; i >= 0; i--) {
          const b = st.balls[i];
          b.vy += 220 * h;
          b.x += b.vx * h;
          b.y += b.vy * h;

          // Collisions avec les rails
          for (const r of st.rails) {
            const dx = r.x1 - r.x0;
            const dy = r.y1 - r.y0;
            const lenSq = dx * dx + dy * dy;
            if (lenSq < 1) continue;
            const t = U.clamp(((b.x - r.x0) * dx + (b.y - r.y0) * dy) / lenSq, 0, 1);
            const cx = r.x0 + t * dx;
            const cy = r.y0 + t * dy;
            const distX = b.x - cx;
            const distY = b.y - cy;
            const dist = Math.hypot(distX, distY);
            if (dist < b.r + 3) {
              const nx = dist > 0.001 ? distX / dist : -dy / Math.sqrt(lenSq);
              const ny = dist > 0.001 ? distY / dist : dx / Math.sqrt(lenSq);
              b.x = cx + nx * (b.r + 3.2);
              b.y = cy + ny * (b.r + 3.2);
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                b.vx -= 1.88 * vn * nx;
                b.vy -= 1.88 * vn * ny;
                r.vib = 1.0;
                if (D.audio && (zone.isInteracting || zone.isNearAlien)) {
                  const norm = U.clamp(1 - Math.sqrt(lenSq) / 180, 0.05, 0.95);
                  D.audio.playNote(norm, "triangle", 0.06);
                }
              }
            }
          }

          if (Math.hypot(b.x, b.y) > maxR + 12) {
            st.balls.splice(i, 1);
          }
        }
      }

      for (const b of st.balls) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 10) b.trail.shift();
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#c084fc", bg: "rgba(18, 12, 32, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Émetteur en haut
      ctx.fillStyle = "#e879f9";
      ctx.beginPath();
      ctx.arc(st.emitter.x, st.emitter.y, 7 + st.emitter.pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      // Rails vibrants
      ctx.lineCap = "round";
      for (const r of st.rails) {
        const mx = (r.x0 + r.x1) * 0.5;
        const my = (r.y0 + r.y1) * 0.5;
        const dx = r.x1 - r.x0;
        const dy = r.y1 - r.y0;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const disp = Math.sin(timeSec * 52) * r.vib * 9;

        ctx.strokeStyle = `hsla(${r.hue}, 92%, ${65 + r.vib * 25}%, 0.92)`;
        ctx.lineWidth = 3.6 + r.vib * 2;
        ctx.beginPath();
        ctx.moveTo(r.x0, r.y0);
        ctx.quadraticCurveTo(mx + nx * disp, my + ny * disp, r.x1, r.y1);
        ctx.stroke();
      }

      // Aperçu du rail en cours de tracé
      if (st.drawing) {
        ctx.strokeStyle = "rgba(240, 171, 252, 0.8)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(st.drawing.x0, st.drawing.y0);
        ctx.lineTo(st.drawing.x1, st.drawing.y1);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Billes rythmiques
      for (const b of st.balls) {
        if (b.trail.length > 1) {
          for (let i = 1; i < b.trail.length; i++) {
            const t = i / b.trail.length;
            ctx.strokeStyle = `hsla(${b.hue}, 95%, 72%, ${(t * 0.45).toFixed(2)})`;
            ctx.lineWidth = t * b.r * 1.3;
            ctx.beginPath();
            ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y);
            ctx.lineTo(b.trail[i].x, b.trail[i].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = "#f5d0fe";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 37. SYNTHÉ VIE & NOTES (inspiré de spawn/jeux/minigame11/gol_music_vaccine.html)
  // =========================================================================
  D.toys.gol_music = {
    create(zone, rng) {
      const size = 10;
      const grid = new Array(size * size).fill(0);
      // Planeur + oscillateur initial
      const seeds = [
        [1, 2], [2, 3], [3, 1], [3, 2], [3, 3],
        [6, 6], [6, 7], [6, 8],
        [1, 7], [2, 7], [2, 8],
      ];
      for (const [r, c] of seeds) {
        grid[r * size + c] = 1;
      }
      for (let i = 0; i < 6; i++) {
        const rr = Math.floor(rng() * size);
        const cc = Math.floor(rng() * size);
        grid[rr * size + cc] = 1;
      }
      return {
        size,
        grid,
        playCol: 0,
        colTimer: 0,
        paintVal: 1,
        lastCell: -1,
      };
    },
    onDown(zone, st, lx, ly) {
      const cellSize = 16;
      const half = (st.size * cellSize) * 0.5;
      const c = Math.floor((lx + half) / cellSize);
      const r = Math.floor((ly + half) / cellSize);
      if (c >= 0 && c < st.size && r >= 0 && r < st.size) {
        const idx = r * st.size + c;
        st.paintVal = st.grid[idx] ? 0 : 1;
        st.grid[idx] = st.paintVal;
        st.lastCell = idx;
        if (D.audio) D.audio.playNote(1 - r / (st.size - 1), "sine", 0.07);
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      const cellSize = 16;
      const half = (st.size * cellSize) * 0.5;
      const c = Math.floor((lx + half) / cellSize);
      const r = Math.floor((ly + half) / cellSize);
      if (c >= 0 && c < st.size && r >= 0 && r < st.size) {
        const idx = r * st.size + c;
        if (idx !== st.lastCell) {
          st.grid[idx] = st.paintVal;
          st.lastCell = idx;
          if (D.audio && st.paintVal) D.audio.playNote(1 - r / (st.size - 1), "sine", 0.05);
        }
      }
    },
    onUp(zone, st) {
      st.lastCell = -1;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      st.colTimer += step;
      if (st.colTimer < 0.18) return;
      st.colTimer = 0;

      // Joue les notes actives de la colonne courante si on interagit ou survole
      if (zone.isInteracting || zone.hoverAlpha > 0.05) {
        let played = false;
        for (let r = 0; r < st.size; r++) {
          if (st.grid[r * st.size + st.playCol]) {
            if (!played && D.audio) {
              D.audio.playNote(1 - r / (st.size - 1), "triangle", 0.05);
              played = true;
            }
          }
        }
      }

      st.playCol = (st.playCol + 1) % st.size;
      if (st.playCol === 0) {
        // Une génération Conway Game of Life (grille torique)
        const N = st.size;
        const next = new Array(N * N).fill(0);
        let alive = 0;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            let neigh = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = (r + dr + N) % N;
                const nc = (c + dc + N) % N;
                neigh += st.grid[nr * N + nc];
              }
            }
            const cur = st.grid[r * N + c];
            const val = cur ? (neigh === 2 || neigh === 3 ? 1 : 0) : (neigh === 3 ? 1 : 0);
            next[r * N + c] = val;
            alive += val;
          }
        }
        if (alive === 0) {
          // Auto-ensemencement planeur
          next[1 * N + 2] = 1;
          next[2 * N + 3] = 1;
          next[3 * N + 1] = 1;
          next[3 * N + 2] = 1;
          next[3 * N + 3] = 1;
        }
        st.grid = next;
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#a78bfa", bg: "rgba(14, 12, 26, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const cellSize = 16;
      const half = (st.size * cellSize) * 0.5;

      // Surlignage de la tête de lecture verticale
      ctx.fillStyle = "rgba(167, 139, 250, 0.18)";
      ctx.fillRect(-half + st.playCol * cellSize, -half, cellSize, st.size * cellSize);

      for (let r = 0; r < st.size; r++) {
        for (let c = 0; c < st.size; c++) {
          const alive = st.grid[r * st.size + c];
          const isHead = c === st.playCol;
          const x = -half + c * cellSize + 1.5;
          const y = -half + r * cellSize + 1.5;
          const s = cellSize - 3;

          if (alive) {
            const hue = 250 + (r / st.size) * 80;
            ctx.fillStyle = isHead ? "#fef08a" : `hsl(${hue}, 88%, 66%)`;
          } else {
            ctx.fillStyle = isHead ? "rgba(167, 139, 250, 0.16)" : "rgba(51, 65, 85, 0.35)";
          }
          ctx.beginPath();
          ctx.roundRect(x, y, s, s, 3);
          ctx.fill();
        }
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 38. TAPETTE À MOUSTIQUES (inspiré de spawn/jeux/minigame8/mosquito_swat.html)
  // =========================================================================
  D.toys.mosquito_swat = {
    create(zone, rng) {
      const bugs = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const d = 28 + rng() * 55;
        bugs.push({
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          vx: (rng() - 0.5) * 90,
          vy: (rng() - 0.5) * 90,
          wingPhase: rng() * 10,
          deadTimer: 0,
        });
      }
      return { bugs, swats: [], splats: [], hits: 0 };
    },
    onDown(zone, st, lx, ly) {
      let hitAny = false;
      for (const b of st.bugs) {
        if (b.deadTimer > 0) continue;
        const dx = b.x - lx;
        const dy = b.y - ly;
        const d = Math.hypot(dx, dy);
        if (d < 28) {
          b.deadTimer = 1.6;
          st.hits++;
          hitAny = true;
          if (st.splats.length >= 16) st.splats.shift();
          st.splats.push({ x: b.x, y: b.y, life: 2.2, hue: 48 + Math.random() * 20 });
        } else if (d < 78) {
          const n = 1 / Math.max(0.001, d);
          b.vx += dx * n * 160;
          b.vy += dy * n * 160;
        }
      }
      st.swats.push({ x: lx, y: ly, life: 0.25, hit: hitAny });
      if (st.swats.length > 6) st.swats.shift();
      if (D.audio) {
        if (hitAny) D.audio.playBoom();
        else D.audio.playZap();
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && Math.hypot(vx, vy) > 120) {
        for (const b of st.bugs) {
          if (b.deadTimer > 0) continue;
          const dx = b.x - lx;
          const dy = b.y - ly;
          const d = Math.hypot(dx, dy);
          if (d < 45) {
            const n = 1 / Math.max(0.001, d);
            b.vx += dx * n * 110;
            b.vy += dy * n * 110;
          }
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 14;

      for (const b of st.bugs) {
        if (b.deadTimer > 0) {
          b.deadTimer -= step;
          if (b.deadTimer <= 0) {
            const a = Math.random() * Math.PI * 2;
            b.x = Math.cos(a) * (maxR * 0.88);
            b.y = Math.sin(a) * (maxR * 0.88);
            b.vx = -Math.cos(a) * 65;
            b.vy = -Math.sin(a) * 65;
          }
          continue;
        }
        b.wingPhase += step * 48;
        // Attraction vers la lampe centrale + vol erratique
        b.vx += (-b.x * 1.4 + (Math.random() - 0.5) * 480) * step;
        b.vy += (-b.y * 1.4 + (Math.random() - 0.5) * 480) * step;
        b.vx *= Math.exp(-2.2 * step);
        b.vy *= Math.exp(-2.2 * step);
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 155) {
          b.vx = (b.vx / spd) * 155;
          b.vy = (b.vy / spd) * 155;
        }
        b.x += b.vx * step;
        b.y += b.vy * step;
        const d = Math.hypot(b.x, b.y);
        if (d > maxR) {
          const nx = b.x / Math.max(0.001, d);
          const ny = b.y / Math.max(0.001, d);
          b.x = nx * maxR;
          b.y = ny * maxR;
          b.vx = -Math.abs(b.vx) * nx + (Math.random() - 0.5) * 40;
          b.vy = -Math.abs(b.vy) * ny + (Math.random() - 0.5) * 40;
        }
      }

      for (let i = st.swats.length - 1; i >= 0; i--) {
        st.swats[i].life -= step;
        if (st.swats[i].life <= 0) st.swats.splice(i, 1);
      }
      for (let i = st.splats.length - 1; i >= 0; i--) {
        st.splats[i].life -= step;
        if (st.splats[i].life <= 0) st.splats.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#facc15", bg: "rgba(22, 18, 12, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Ampoule chaude centrale attirant les moustiques
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 72);
      g.addColorStop(0, "rgba(254, 240, 138, 0.45)");
      g.addColorStop(0.4, "rgba(250, 204, 21, 0.14)");
      g.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      // Éclaboussures
      for (const sp of st.splats) {
        const a = U.clamp(sp.life / 2.2, 0, 1);
        ctx.fillStyle = `hsla(${sp.hue}, 95%, 62%, ${(a * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Moustiques
      for (const b of st.bugs) {
        if (b.deadTimer > 0) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        const wing = 4 + Math.abs(Math.sin(b.wingPhase)) * 7;
        ctx.fillStyle = "rgba(226, 232, 240, 0.65)";
        ctx.beginPath();
        ctx.ellipse(-1, -wing * 0.6, 3.5, wing * 0.55, -0.3, 0, Math.PI * 2);
        ctx.ellipse(-1, wing * 0.6, 3.5, wing * 0.55, 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(5, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Impact de tapette quadrillée
      for (const sw of st.swats) {
        const a = U.clamp(sw.life / 0.25, 0, 1);
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.strokeStyle = sw.hit ? `rgba(74, 222, 128, ${a.toFixed(2)})` : `rgba(250, 204, 21, ${a.toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-22, -22, 44, 44, 6);
        ctx.stroke();
        for (let k = -12; k <= 12; k += 8) {
          ctx.beginPath();
          ctx.moveTo(k, -20);
          ctx.lineTo(k, 20);
          ctx.moveTo(-20, k);
          ctx.lineTo(20, k);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = "rgba(254, 240, 138, 0.78)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`🦟 ${st.hits}`, 0, zone.radius - 16);

      ctx.restore();
    },
  };

  // =========================================================================
  // 39. PANNEAUX LIGHTS OUT (inspiré de spawn/jeux/minigam_gameC/g14c_lights_out_flip.html)
  // =========================================================================
  D.toys.lights_out = {
    create(zone, rng) {
      const n = 4;
      const cells = new Array(n * n).fill(false);
      const anim = new Array(n * n).fill(0);
      const toggleAt = (r, c) => {
        const dirs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
            cells[nr * n + nc] = !cells[nr * n + nc];
          }
        }
      };
      for (let i = 0; i < 5; i++) {
        toggleAt(Math.floor(rng() * n), Math.floor(rng() * n));
      }
      if (!cells.some(Boolean)) toggleAt(1, 1);
      return { n, cells, anim, winFlash: 0, clears: 0 };
    },
    onDown(zone, st, lx, ly) {
      if (st.winFlash > 0.2) return;
      const tile = 36;
      const half = (st.n * tile) * 0.5;
      const c = Math.floor((lx + half) / tile);
      const r = Math.floor((ly + half) / tile);
      if (c < 0 || c >= st.n || r < 0 || r >= st.n) return;

      const dirs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < st.n && nc >= 0 && nc < st.n) {
          const idx = nr * st.n + nc;
          st.cells[idx] = !st.cells[idx];
          st.anim[idx] = 1.0;
        }
      }

      if (!st.cells.some(Boolean)) {
        st.winFlash = 1.1;
        st.clears++;
        if (D.audio) D.audio.playBoing();
      } else if (D.audio) {
        D.audio.playNote(U.clamp(1 - r / (st.n - 1), 0.1, 0.9), "triangle", 0.07);
      }
    },
    onMove() {},
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      for (let i = 0; i < st.anim.length; i++) {
        if (st.anim[i] > 0) st.anim[i] = Math.max(0, st.anim[i] - step * 4.5);
      }
      if (st.winFlash > 0) {
        st.winFlash -= step;
        if (st.winFlash <= 0) {
          st.winFlash = 0;
          const n = st.n;
          const toggleAt = (r, c) => {
            const dirs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const [dr, dc] of dirs) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
                st.cells[nr * n + nc] = !st.cells[nr * n + nc];
              }
            }
          };
          for (let i = 0; i < 6; i++) {
            toggleAt(Math.floor(Math.random() * n), Math.floor(Math.random() * n));
          }
          if (!st.cells.some(Boolean)) toggleAt(1, 2);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fbbf24", bg: "rgba(18, 16, 24, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const tile = 36;
      const half = (st.n * tile) * 0.5;
      for (let r = 0; r < st.n; r++) {
        for (let c = 0; c < st.n; c++) {
          const idx = r * st.n + c;
          const lit = st.cells[idx];
          const pop = st.anim[idx];
          const cx = -half + (c + 0.5) * tile;
          const cy = -half + (r + 0.5) * tile;
          const s = (tile - 6) * (1 - pop * 0.18);

          ctx.fillStyle = lit ? "#fbbf24" : "#1e293b";
          ctx.strokeStyle = lit ? "#fef08a" : "#475569";
          ctx.lineWidth = lit ? 2.2 : 1.4;
          ctx.beginPath();
          ctx.roundRect(cx - s * 0.5, cy - s * 0.5, s, s, 6);
          ctx.fill();
          ctx.stroke();

          if (lit) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
            ctx.beginPath();
            ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (st.winFlash > 0) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${U.clamp(st.winFlash, 0, 1).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, zone.radius - 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(254, 243, 199, 0.72)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`💡 ${st.clears}`, 0, zone.radius - 16);

      ctx.restore();
    },
  };

  // =========================================================================
  // 40. POST-IT DÉCOLLABLE (inspiré de spawn/jeux/extra1/ext1_postit_peel_flip.html)
  // =========================================================================
  D.toys.postit_peel = {
    create() {
      const palette = ["#fde047", "#f9a8d4", "#93c5fd", "#86efac", "#fdba74"];
      return {
        size: 132,
        palette,
        topIdx: 0,
        peeling: false,
        corner: { x: 66, y: 66 },
        pull: { x: 66, y: 66 },
        flying: [],
      };
    },
    onDown(zone, st, lx, ly) {
      const h = st.size * 0.5;
      const corners = [
        { x: -h, y: -h },
        { x: h, y: -h },
        { x: h, y: h },
        { x: -h, y: h },
      ];
      let best = corners[2];
      let bestD = 1e9;
      for (const c of corners) {
        const d = Math.hypot(lx - c.x, ly - c.y);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      st.peeling = true;
      st.corner = { x: best.x, y: best.y };
      st.pull = { x: lx, y: ly };
      if (D.audio) D.audio.playSpark();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed || !st.peeling) return;
      st.pull.x = U.clamp(lx, -zone.radius, zone.radius);
      st.pull.y = U.clamp(ly, -zone.radius, zone.radius);
      const dist = Math.hypot(st.pull.x - st.corner.x, st.pull.y - st.corner.y);
      if (dist > 118) {
        // Décollage complet du post-it !
        st.flying.push({
          x: (st.pull.x - st.corner.x) * 0.25,
          y: (st.pull.y - st.corner.y) * 0.25,
          vx: (st.pull.x - st.corner.x) * 1.4,
          vy: (st.pull.y - st.corner.y) * 1.4,
          rot: 0,
          vrot: (Math.random() - 0.5) * 4,
          color: st.palette[st.topIdx % st.palette.length],
          life: 0.9,
        });
        if (st.flying.length > 5) st.flying.shift();
        st.topIdx = (st.topIdx + 1) % st.palette.length;
        st.peeling = false;
        st.pull = { x: st.corner.x, y: st.corner.y };
        if (D.audio) D.audio.playPop(620);
      }
    },
    onUp(zone, st) {
      st.peeling = false;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      if (!st.peeling) {
        st.pull.x = U.lerp(st.pull.x, st.corner.x, U.clamp(step * 14, 0, 1));
        st.pull.y = U.lerp(st.pull.y, st.corner.y, U.clamp(step * 14, 0, 1));
      }
      for (let i = st.flying.length - 1; i >= 0; i--) {
        const f = st.flying[i];
        f.x += f.vx * step;
        f.y += f.vy * step;
        f.vy += 120 * step;
        f.rot += f.vrot * step;
        f.life -= step;
        if (f.life <= 0) st.flying.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fde047", bg: "rgba(38, 28, 20, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const h = st.size * 0.5;
      const drawDoodle = (idx) => {
        ctx.strokeStyle = "rgba(30, 41, 59, 0.65)";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        const kind = idx % 5;
        if (kind === 0) {
          // Étoile
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 - Math.PI * 0.5;
            const r = k % 2 === 0 ? 24 : 10;
            if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (kind === 1) {
          // Cœur
          ctx.beginPath();
          ctx.moveTo(0, 16);
          ctx.bezierCurveTo(-28, -4, -16, -26, 0, -8);
          ctx.bezierCurveTo(16, -26, 28, -4, 0, 16);
          ctx.stroke();
        } else if (kind === 2) {
          // Smiley alien
          ctx.beginPath();
          ctx.arc(0, 2, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-8, -4, 3, 0, Math.PI * 2);
          ctx.arc(8, -4, 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 4, 11, 0.2, Math.PI - 0.2);
          ctx.stroke();
        } else if (kind === 3) {
          // Éclair
          ctx.beginPath();
          ctx.moveTo(6, -24);
          ctx.lineTo(-10, 2);
          ctx.lineTo(2, 2);
          ctx.lineTo(-6, 24);
          ctx.lineTo(12, -4);
          ctx.lineTo(0, -4);
          ctx.closePath();
          ctx.stroke();
        } else {
          // Spirale
          ctx.beginPath();
          for (let t = 0; t <= 28; t++) {
            const a = t * 0.45;
            const r = t * 0.9;
            if (t === 0) ctx.moveTo(0, 0);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.stroke();
        }
      };

      const nextCol = st.palette[(st.topIdx + 1) % st.palette.length];
      const curCol = st.palette[st.topIdx % st.palette.length];

      // Feuille du dessous révélée
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(-h + 4, -h + 6, st.size, st.size);
      ctx.fillStyle = nextCol;
      ctx.fillRect(-h, -h, st.size, st.size);
      drawDoodle(st.topIdx + 1);

      // Feuille du dessus avec géométrie de pliure en temps réel
      const dx = st.corner.x - st.pull.x;
      const dy = st.corner.y - st.pull.y;
      const pullDist = Math.hypot(dx, dy);

      if (pullDist < 4) {
        ctx.fillStyle = curCol;
        ctx.fillRect(-h, -h, st.size, st.size);
        drawDoodle(st.topIdx);
      } else {
        const nx = dx / pullDist;
        const ny = dy / pullDist;
        const mx = (st.corner.x + st.pull.x) * 0.5;
        const my = (st.corner.y + st.pull.y) * 0.5;
        const square = [
          { x: -h, y: -h },
          { x: h, y: -h },
          { x: h, y: h },
          { x: -h, y: h },
        ];
        const clipHalf = (poly, keepPositive) => {
          const out = [];
          for (let i = 0; i < poly.length; i++) {
            const A = poly[i];
            const B = poly[(i + 1) % poly.length];
            const sA = (A.x - mx) * nx + (A.y - my) * ny;
            const sB = (B.x - mx) * nx + (B.y - my) * ny;
            const inA = keepPositive ? sA >= 0 : sA <= 0;
            const inB = keepPositive ? sB >= 0 : sB <= 0;
            if (inA && inB) {
              out.push(B);
            } else if (inA && !inB) {
              const t = sA / (Math.abs(sA - sB) < 1e-5 ? 1e-5 : (sA - sB));
              out.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
            } else if (!inA && inB) {
              const t = sA / (Math.abs(sA - sB) < 1e-5 ? 1e-5 : (sA - sB));
              out.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
              out.push(B);
            }
          }
          return out;
        };

        const kept = clipHalf(square, true);
        if (kept.length >= 3) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(kept[0].x, kept[0].y);
          for (let i = 1; i < kept.length; i++) ctx.lineTo(kept[i].x, kept[i].y);
          ctx.closePath();
          ctx.fillStyle = curCol;
          ctx.fill();
          ctx.clip();
          drawDoodle(st.topIdx);
          ctx.restore();
        }

        const flap = clipHalf(square, false);
        if (flap.length >= 3) {
          const reflected = flap.map((v) => {
            const d = (v.x - mx) * nx + (v.y - my) * ny;
            return { x: v.x - 2 * d * nx, y: v.y - 2 * d * ny };
          });
          // Ombre portée du rabat replié
          ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
          ctx.beginPath();
          ctx.moveTo(reflected[0].x + 3, reflected[0].y + 5);
          for (let i = 1; i < reflected.length; i++) ctx.lineTo(reflected[i].x + 3, reflected[i].y + 5);
          ctx.closePath();
          ctx.fill();

          // Verso clair du rabat
          ctx.fillStyle = "#fef9c3";
          ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(reflected[0].x, reflected[0].y);
          for (let i = 1; i < reflected.length; i++) ctx.lineTo(reflected[i].x, reflected[i].y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Feuilles envolées
      for (const f of st.flying) {
        const a = U.clamp(f.life / 0.9, 0, 1);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = a;
        ctx.fillStyle = f.color;
        ctx.fillRect(-h * 0.85, -h * 0.85, st.size * 0.85, st.size * 0.85);
        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
