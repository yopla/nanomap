// Jouets interactifs 26 à 30 du biome La Décharge :
// 26. lightstage_mirrors (Miroirs Laser)
// 27. voronoi_mosaic (Vitrail Voronoï)
// 28. god_rays_prism (Boule Disco & Prismes)
// 29. kaleido_vortex (Kaléidoscope Néon)
// 30. neon_hearts (Pluie de Cœurs Néon)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 26. MIROIRS LASER (inspiré de spawn/jeux/minigam_gameC/g14c_lightstage_mirrors.html)
  // =========================================================================
  D.toys.lightstage_mirrors = {
    create(zone, rng) {
      const mirrors = [
        { x: -34, y: -38, angle: Math.PI * 0.28, halfLen: 22 },
        { x: 42, y: -34, angle: Math.PI * 0.72, halfLen: 22 },
        { x: 38, y: 42, angle: Math.PI * 0.18, halfLen: 22 },
        { x: -38, y: 40, angle: -Math.PI * 0.25, halfLen: 22 },
      ];
      const crystals = [
        { x: 64, y: -62, r: 10, lit: 0, hue: 185 },
        { x: 74, y: 12, r: 10, lit: 0, hue: 300 },
        { x: 4, y: 76, r: 10, lit: 0, hue: 50 },
      ];
      for (const m of mirrors) {
        m.angle += (rng() - 0.5) * 0.25;
      }
      return {
        emitter: { x: -(zone.radius - 18), y: -12, dirX: 1, dirY: -0.15 },
        mirrors,
        crystals,
        selectedMirror: -1,
        downX: 0,
        downY: 0,
        dragged: false,
        beamPts: [],
      };
    },
    onDown(zone, st, lx, ly) {
      st.downX = lx;
      st.downY = ly;
      st.dragged = false;
      let bestIdx = -1;
      let bestD = 42;
      for (let i = 0; i < st.mirrors.length; i++) {
        const d = Math.hypot(lx - st.mirrors[i].x, ly - st.mirrors[i].y);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      st.selectedMirror = bestIdx;
      if (bestIdx >= 0) {
        const m = st.mirrors[bestIdx];
        if (Math.hypot(lx - m.x, ly - m.y) > 6) {
          m.angle = Math.atan2(ly - m.y, lx - m.x) + Math.PI * 0.5;
        }
        if (D.audio) D.audio.playClang();
      } else {
        st.emitter.dirY = U.clamp((ly - st.emitter.y) / 90, -0.8, 0.8);
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      if (Math.hypot(lx - st.downX, ly - st.downY) > 6) st.dragged = true;
      if (st.selectedMirror >= 0) {
        const m = st.mirrors[st.selectedMirror];
        if (Math.hypot(lx - m.x, ly - m.y) > 4) {
          m.angle = Math.atan2(ly - m.y, lx - m.x) + Math.PI * 0.5;
        }
      } else {
        const dx = lx - st.emitter.x;
        const dy = ly - st.emitter.y;
        const d = Math.max(0.001, Math.hypot(dx, dy));
        st.emitter.dirX = Math.max(0.2, dx / d);
        st.emitter.dirY = dy / d;
        const nd = Math.max(0.001, Math.hypot(st.emitter.dirX, st.emitter.dirY));
        st.emitter.dirX /= nd;
        st.emitter.dirY /= nd;
      }
    },
    onUp(zone, st, lx, ly) {
      if (!st.dragged && st.selectedMirror >= 0) {
        st.mirrors[st.selectedMirror].angle += Math.PI / 8;
        if (D.audio) D.audio.playClang();
      }
      st.selectedMirror = -1;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 4;
      const pts = [];
      let ox = st.emitter.x;
      let oy = st.emitter.y;
      const d0 = Math.max(0.001, Math.hypot(st.emitter.dirX, st.emitter.dirY));
      let dx = st.emitter.dirX / d0;
      let dy = st.emitter.dirY / d0;
      pts.push({ x: ox, y: oy });

      const crystalHit = new Array(st.crystals.length).fill(false);

      for (let bounce = 0; bounce < 6; bounce++) {
        let bestT = 1e9;
        let hitKind = "rim";
        let hitNx = 0;
        let hitNy = 0;

        // Intersection avec les miroirs
        for (const m of st.mirrors) {
          const tx = Math.cos(m.angle);
          const ty = Math.sin(m.angle);
          const x1 = m.x - tx * m.halfLen;
          const y1 = m.y - ty * m.halfLen;
          const x2 = m.x + tx * m.halfLen;
          const y2 = m.y + ty * m.halfLen;
          const sx = x2 - x1;
          const sy = y2 - y1;
          const denom = dx * sy - dy * sx;
          if (Math.abs(denom) > 1e-5) {
            const qpx = x1 - ox;
            const qpy = y1 - oy;
            const t = (qpx * sy - qpy * sx) / denom;
            const u = (qpx * dy - qpy * dx) / denom;
            if (t > 1.5 && t < bestT && u >= 0 && u <= 1) {
              bestT = t;
              hitKind = "mirror";
              hitNx = -ty;
              hitNy = tx;
              if (dx * hitNx + dy * hitNy > 0) {
                hitNx = -hitNx;
                hitNy = -hitNy;
              }
            }
          }
        }

        // Intersection avec les cristaux (le rayon les traverse en les allumant)
        for (let ci = 0; ci < st.crystals.length; ci++) {
          const c = st.crystals[ci];
          const fx = ox - c.x;
          const fy = oy - c.y;
          const b = fx * dx + fy * dy;
          const cc = fx * fx + fy * fy - (c.r + 3) * (c.r + 3);
          const disc = b * b - cc;
          if (disc >= 0) {
            const t = -b - Math.sqrt(disc);
            if (t > 0.5 && t < bestT) {
              crystalHit[ci] = true;
            }
          }
        }

        // Intersection avec le bord du pad
        const bRim = ox * dx + oy * dy;
        const cRim = ox * ox + oy * oy - maxR * maxR;
        const discRim = bRim * bRim - cRim;
        if (discRim >= 0) {
          const tRim = -bRim + Math.sqrt(discRim);
          if (tRim > 0.5 && tRim < bestT) {
            bestT = tRim;
            hitKind = "rim";
          }
        }

        if (bestT > 1e8) break;
        const hx = ox + dx * bestT;
        const hy = oy + dy * bestT;
        pts.push({ x: hx, y: hy });

        if (hitKind === "rim") break;
        const dot = dx * hitNx + dy * hitNy;
        dx = dx - 2 * dot * hitNx;
        dy = dy - 2 * dot * hitNy;
        const nd = Math.max(0.001, Math.hypot(dx, dy));
        dx /= nd;
        dy /= nd;
        ox = hx + dx * 0.8;
        oy = hy + dy * 0.8;
      }

      st.beamPts = pts;

      for (let i = 0; i < st.crystals.length; i++) {
        const c = st.crystals[i];
        const prevLit = c.lit;
        if (crystalHit[i]) {
          c.lit = Math.min(1, c.lit + step * 4.5);
          if (prevLit < 0.25 && c.lit >= 0.25 && D.audio) {
            D.audio.playNote(0.35 + i * 0.25, "triangle", 0.07);
          }
        } else {
          c.lit = Math.max(0, c.lit - step * 2.2);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#22d3ee", bg: "rgba(8, 14, 26, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Grille optique subtile
      ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
      ctx.lineWidth = 1;
      for (let p = -90; p <= 90; p += 30) {
        ctx.beginPath();
        ctx.moveTo(p, -zone.radius);
        ctx.lineTo(p, zone.radius);
        ctx.moveTo(-zone.radius, p);
        ctx.lineTo(zone.radius, p);
        ctx.stroke();
      }

      // Faisceau laser multi-rebonds
      if (st.beamPts.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(34, 211, 238, 0.32)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(st.beamPts[0].x, st.beamPts[0].y);
        for (let i = 1; i < st.beamPts.length; i++) ctx.lineTo(st.beamPts[i].x, st.beamPts[i].y);
        ctx.stroke();

        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Émetteur laser
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.arc(st.emitter.x, st.emitter.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Miroirs orientables
      for (let i = 0; i < st.mirrors.length; i++) {
        const m = st.mirrors[i];
        const tx = Math.cos(m.angle) * m.halfLen;
        const ty = Math.sin(m.angle) * m.halfLen;
        ctx.strokeStyle = st.selectedMirror === i ? "#fde047" : "#38bdf8";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x - tx, m.y - ty);
        ctx.lineTo(m.x + tx, m.y + ty);
        ctx.stroke();

        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cristaux cibles
      for (const c of st.crystals) {
        if (c.lit > 0.05) {
          ctx.fillStyle = `hsla(${c.hue}, 95%, 65%, ${(c.lit * 0.35).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r + 12 * c.lit, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `hsla(${c.hue}, 88%, ${35 + c.lit * 42}%, 0.9)`;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + timeSec * 0.6;
          const px = c.x + Math.cos(a) * c.r;
          const py = c.y + Math.sin(a) * c.r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 27. VITRAIL VORONOÏ (inspiré de spawn/jeux/minigame11/voronoi_quadtree_mosaic.html)
  // =========================================================================
  D.toys.voronoi_mosaic = {
    create(zone, rng) {
      const sites = [];
      const rad = zone.radius * 0.78;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + (rng() - 0.5) * 0.35;
        const d = (0.22 + rng() * 0.68) * rad;
        sites.push({
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          vx: (rng() - 0.5) * 20,
          vy: (rng() - 0.5) * 20,
          hue: (i * 30 + rng() * 14) % 360,
        });
      }
      return { sites, dragIdx: -1, hueShift: 0 };
    },
    onDown(zone, st, lx, ly) {
      let best = -1;
      let bestD = 52;
      for (let i = 0; i < st.sites.length; i++) {
        const d = Math.hypot(lx - st.sites[i].x, ly - st.sites[i].y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      st.dragIdx = best;
      if (best >= 0) {
        st.sites[best].x = lx;
        st.sites[best].y = ly;
      } else {
        st.hueShift = (st.hueShift + 38) % 360;
        for (const s of st.sites) {
          const dx = s.x - lx;
          const dy = s.y - ly;
          const d = Math.max(8, Math.hypot(dx, dy));
          s.vx += (dx / d) * 45;
          s.vy += (dy / d) * 45;
        }
      }
      if (D.audio) D.audio.playNote(U.clamp(0.5 + lx / (zone.radius * 2), 0, 1), "triangle", 0.06);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.dragIdx >= 0) {
        const s = st.sites[st.dragIdx];
        const maxR = zone.radius * 0.86;
        const d = Math.hypot(lx, ly);
        if (d > maxR) {
          s.x = (lx / d) * maxR;
          s.y = (ly / d) * maxR;
        } else {
          s.x = lx;
          s.y = ly;
        }
        s.vx = vx * 0.15;
        s.vy = vy * 0.15;
      } else if (!pressed) {
        for (const s of st.sites) {
          const d = Math.hypot(s.x - lx, s.y - ly);
          if (d < 48) {
            s.vx += vx * 0.06;
            s.vy += vy * 0.06;
          }
        }
      }
    },
    onUp(zone, st) {
      st.dragIdx = -1;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius * 0.86;
      for (let i = 0; i < st.sites.length; i++) {
        if (i === st.dragIdx) continue;
        const s = st.sites[i];
        s.x += s.vx * step;
        s.y += s.vy * step;
        s.vx *= Math.exp(-0.8 * step);
        s.vy *= Math.exp(-0.8 * step);
        const spd = Math.hypot(s.vx, s.vy);
        if (spd < 9) {
          const a = Math.atan2(s.vy, s.vx) + step * 0.4;
          s.vx = Math.cos(a) * 11;
          s.vy = Math.sin(a) * 11;
        }
        const d = Math.hypot(s.x, s.y);
        if (d > maxR) {
          const nx = s.x / Math.max(0.001, d);
          const ny = s.y / Math.max(0.001, d);
          s.x = nx * maxR;
          s.y = ny * maxR;
          const dot = s.vx * nx + s.vy * ny;
          if (dot > 0) {
            s.vx -= 2 * dot * nx;
            s.vy -= 2 * dot * ny;
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#6366f1", bg: "rgba(12, 12, 26, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const R = zone.radius + 4;
      const baseCircle = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        baseCircle.push({ x: Math.cos(a) * R, y: Math.sin(a) * R });
      }

      // Découpe convexe de Sutherland-Hodgman par médiatrices
      for (let i = 0; i < st.sites.length; i++) {
        const si = st.sites[i];
        let poly = baseCircle;
        for (let j = 0; j < st.sites.length; j++) {
          if (i === j || poly.length < 3) continue;
          const sj = st.sites[j];
          const nx = si.x - sj.x;
          const ny = si.y - sj.y;
          if (nx * nx + ny * ny < 1e-4) continue;
          const mx = (si.x + sj.x) * 0.5;
          const my = (si.y + sj.y) * 0.5;
          const nextPoly = [];
          for (let k = 0; k < poly.length; k++) {
            const A = poly[k];
            const B = poly[(k + 1) % poly.length];
            const dA = (A.x - mx) * nx + (A.y - my) * ny;
            const dB = (B.x - mx) * nx + (B.y - my) * ny;
            const inA = dA >= 0;
            const inB = dB >= 0;
            if (inA && inB) {
              nextPoly.push(B);
            } else if (inA && !inB) {
              const denom = dA - dB;
              const t = Math.abs(denom) < 1e-6 ? 0.5 : dA / denom;
              nextPoly.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
            } else if (!inA && inB) {
              const denom = dA - dB;
              const t = Math.abs(denom) < 1e-6 ? 0.5 : dA / denom;
              nextPoly.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
              nextPoly.push(B);
            }
          }
          poly = nextPoly;
        }
        if (poly.length >= 3) {
          const hue = (si.hue + st.hueShift) % 360;
          ctx.fillStyle = `hsla(${hue}, 78%, ${st.dragIdx === i ? 58 : 44}%, 0.78)`;
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(poly[0].x, poly[0].y);
          for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Gemmes centrales des cellules
      for (let i = 0; i < st.sites.length; i++) {
        const s = st.sites[i];
        ctx.fillStyle = st.dragIdx === i ? "#ffffff" : "rgba(255, 255, 255, 0.75)";
        ctx.beginPath();
        ctx.arc(s.x, s.y, st.dragIdx === i ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 28. BOULE DISCO & PRISMES (inspiré de spawn/jeux/minigame9/god_rays_prism.html)
  // =========================================================================
  D.toys.god_rays_prism = {
    create(zone, rng) {
      const beams = [];
      for (let i = 0; i < 16; i++) {
        beams.push({
          lat: (rng() - 0.5) * 1.9,
          lon: (i / 16) * Math.PI * 2 + rng() * 0.2,
          hue: (i * 24) % 360,
        });
      }
      return {
        rotY: 0,
        rotX: 0.25,
        velY: 0.85,
        velX: 0.05,
        dragging: false,
        strobe: 0,
        beams,
      };
    },
    onDown(zone, st) {
      st.dragging = true;
      st.strobe = 1.0;
      if (D.audio) D.audio.playPop(540);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed) {
        st.velY = U.clamp(vx * 0.015, -7, 7);
        st.velX = U.clamp(-vy * 0.012, -4, 4);
        if (Math.hypot(vx, vy) > 200 && Math.random() < 0.14 && D.audio) {
          D.audio.playSpark();
        }
      } else {
        st.velY += U.clamp(vx * 0.001, -0.3, 0.3);
      }
    },
    onUp(zone, st) {
      st.dragging = false;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      st.rotY += st.velY * step;
      st.rotX = U.clamp(st.rotX + st.velX * step, -0.9, 0.9);
      st.velY = U.lerp(st.velY, 0.65, U.clamp(step * 1.1, 0, 1));
      st.velX *= Math.exp(-3 * step);
      if (st.strobe > 0) st.strobe = Math.max(0, st.strobe - step * 2.5);
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#e879f9", bg: "rgba(18, 10, 28, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const ballR = 32;
      const maxRay = zone.radius - 10;

      // Rayons prismatiques projetés
      for (const b of st.beams) {
        const lon = b.lon + st.rotY;
        const cosLat = Math.cos(b.lat);
        const x3 = Math.cos(lon) * cosLat;
        const y3 = Math.sin(b.lat) * Math.cos(st.rotX) - Math.sin(lon) * cosLat * Math.sin(st.rotX);
        const z3 = Math.sin(lon) * cosLat * Math.cos(st.rotX) + Math.sin(b.lat) * Math.sin(st.rotX);
        if (z3 < -0.2) continue;

        const ang = Math.atan2(y3, x3);
        const len = maxRay * (0.65 + 0.35 * U.clamp(z3 + 0.2, 0, 1));
        const tx = Math.cos(ang) * len;
        const ty = Math.sin(ang) * len;
        const alpha = (0.16 + 0.22 * U.clamp(z3 + 0.2, 0, 1)) * (1 + st.strobe * 0.7);

        ctx.fillStyle = `hsla(${b.hue}, 96%, 68%, ${Math.min(0.6, alpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(x3 * ballR * 0.7, y3 * ballR * 0.7);
        ctx.lineTo(tx - Math.sin(ang) * 14, ty + Math.cos(ang) * 14);
        ctx.lineTo(tx + Math.sin(ang) * 14, ty - Math.cos(ang) * 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = `hsla(${b.hue}, 100%, 75%, ${Math.min(0.85, alpha * 2).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(tx * 0.9, ty * 0.9, 5 + st.strobe * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Boule disco facettée au centre
      const g = ctx.createRadialGradient(-9, -9, 3, 0, 0, ballR);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "#cbd5e1");
      g.addColorStop(1, "#334155");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, ballR, 0, Math.PI * 2);
      ctx.fill();

      // Facettes en rotation
      for (let row = -2; row <= 2; row++) {
        const lat = row * 0.42;
        const y = Math.sin(lat) * ballR;
        const rowR = Math.cos(lat) * ballR;
        for (let col = 0; col < 8; col++) {
          const lon = (col / 8) * Math.PI * 2 + st.rotY;
          const z = Math.sin(lon);
          if (z < 0) continue;
          const x = Math.cos(lon) * rowR;
          const hue = ((col * 45 + row * 30) % 360 + 360) % 360;
          ctx.fillStyle = `hsla(${hue}, 85%, ${55 + z * 35}%, ${(0.35 + z * 0.5).toFixed(2)})`;
          ctx.fillRect(x - 4, y - 3.5, 8, 7);
        }
      }

      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ballR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    },
  };

  // =========================================================================
  // 29. KALÉIDOSCOPE NÉON (inspiré de spawn/jeux/minigame14_trempette/kaleido_feedback_vortex.html)
  // =========================================================================
  D.toys.kaleido_vortex = {
    create() {
      return {
        symmetries: [6, 8, 12],
        symIdx: 1,
        strokes: [],
        drawing: false,
        lx: 0,
        ly: 0,
        downX: 0,
        downY: 0,
        movedDist: 0,
        hue: 280,
      };
    },
    onDown(zone, st, lx, ly) {
      st.drawing = true;
      st.lx = lx;
      st.ly = ly;
      st.downX = lx;
      st.downY = ly;
      st.movedDist = 0;
      st.hue = (st.hue + 28) % 360;
      if (D.audio) D.audio.playNote(0.6, "sine", 0.06);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed || !st.drawing) return;
      const d = Math.hypot(lx - st.lx, ly - st.ly);
      if (d < 4) return;
      st.movedDist += d;
      st.hue = (st.hue + d * 0.6) % 360;
      st.strokes.push({
        x0: st.lx,
        y0: st.ly,
        x1: lx,
        y1: ly,
        hue: st.hue,
        life: 4.2,
        width: U.clamp(2.2 + Math.hypot(vx, vy) * 0.008, 2.2, 6),
      });
      if (st.strokes.length > 95) st.strokes.shift();
      st.lx = lx;
      st.ly = ly;
    },
    onUp(zone, st) {
      st.drawing = false;
      if (st.movedDist < 8) {
        st.symIdx = (st.symIdx + 1) % st.symmetries.length;
        if (D.audio) D.audio.playPop(380 + st.symIdx * 120);
      }
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const rot = step * 0.38;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const shrink = Math.exp(-0.18 * step);
      for (let i = st.strokes.length - 1; i >= 0; i--) {
        const s = st.strokes[i];
        const nx0 = (s.x0 * cosR - s.y0 * sinR) * shrink;
        const ny0 = (s.x0 * sinR + s.y0 * cosR) * shrink;
        const nx1 = (s.x1 * cosR - s.y1 * sinR) * shrink;
        const ny1 = (s.x1 * sinR + s.y1 * cosR) * shrink;
        s.x0 = nx0;
        s.y0 = ny0;
        s.x1 = nx1;
        s.y1 = ny1;
        s.life -= step;
        if (s.life <= 0) st.strokes.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#a855f7", bg: "rgba(16, 10, 26, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const sym = st.symmetries[st.symIdx];
      // Axes de symétrie subtils
      ctx.strokeStyle = "rgba(168, 85, 247, 0.16)";
      ctx.lineWidth = 1;
      for (let k = 0; k < sym; k++) {
        const a = (k / sym) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * zone.radius, Math.sin(a) * zone.radius);
        ctx.stroke();
      }

      ctx.lineCap = "round";
      const list = st.strokes.length > 0 ? st.strokes : [{
        x0: Math.cos(timeSec * 1.4) * 32,
        y0: Math.sin(timeSec * 1.4) * 32,
        x1: Math.cos(timeSec * 1.4 + 0.6) * 68,
        y1: Math.sin(timeSec * 1.4 + 0.6) * 68,
        hue: (timeSec * 40) % 360,
        life: 3.0,
        width: 3.2,
      }];

      for (const s of list) {
        const a = U.clamp(s.life / 1.4, 0, 1);
        ctx.strokeStyle = `hsla(${s.hue}, 94%, 66%, ${(a * 0.88).toFixed(2)})`;
        ctx.lineWidth = s.width;
        for (let k = 0; k < sym; k++) {
          const ang = (k / sym) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const flip = k % 2 === 1 ? -1 : 1;
          const ax0 = s.x0 * ca - (s.y0 * flip) * sa;
          const ay0 = s.x0 * sa + (s.y0 * flip) * ca;
          const ax1 = s.x1 * ca - (s.y1 * flip) * sa;
          const ay1 = s.x1 * sa + (s.y1 * flip) * ca;
          ctx.beginPath();
          ctx.moveTo(ax0, ay0);
          ctx.lineTo(ax1, ay1);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "rgba(233, 213, 255, 0.72)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`×${sym}`, 0, zone.radius - 16);

      ctx.restore();
    },
  };

  // =========================================================================
  // 30. PLUIE DE CŒURS NÉON (inspiré de spawn/jeux/minigame9/neon_hearts.html)
  // =========================================================================
  D.toys.neon_hearts = {
    create(zone, rng) {
      const hearts = [];
      for (let i = 0; i < 10; i++) {
        hearts.push({
          x: (rng() - 0.5) * zone.radius * 1.2,
          y: (rng() - 0.5) * zone.radius * 1.2,
          vx: (rng() - 0.5) * 16,
          vy: -18 - rng() * 20,
          size: 8 + rng() * 8,
          hue: 325 + (rng() - 0.5) * 40,
          rot: (rng() - 0.5) * 0.4,
          vrot: (rng() - 0.5) * 0.6,
          life: 2.5 + rng() * 2.5,
          maxLife: 4.5,
        });
      }
      return { hearts, spawnTimer: 0 };
    },
    onDown(zone, st, lx, ly) {
      for (let i = 0; i < 6; i++) {
        if (st.hearts.length >= 42) st.hearts.shift();
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 40 + Math.random() * 55;
        st.hearts.push({
          x: lx,
          y: ly,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: 9 + Math.random() * 8,
          hue: 320 + Math.random() * 45,
          rot: (Math.random() - 0.5) * 0.6,
          vrot: (Math.random() - 0.5) * 1.4,
          life: 2.6 + Math.random() * 1.0,
          maxLife: 3.6,
        });
      }
      if (D.audio) D.audio.playNote(0.7, "sine", 0.07);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.hearts.length < 42 && Math.random() < 0.45) {
        st.hearts.push({
          x: lx,
          y: ly,
          vx: vx * 0.14 + (Math.random() - 0.5) * 20,
          vy: vy * 0.14 - 24,
          size: 7 + Math.random() * 7,
          hue: 315 + Math.random() * 50,
          rot: (Math.random() - 0.5) * 0.5,
          vrot: (Math.random() - 0.5) * 1.2,
          life: 2.4,
          maxLife: 2.4,
        });
      }
      for (const h of st.hearts) {
        const d = Math.hypot(h.x - lx, h.y - ly);
        if (d < 56) {
          h.vx += vx * 0.08 * (1 - d / 56);
          h.vy += vy * 0.08 * (1 - d / 56);
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      st.spawnTimer += step;
      if (st.spawnTimer >= 0.45 && st.hearts.length < 16) {
        st.spawnTimer = 0;
        st.hearts.push({
          x: (Math.random() - 0.5) * zone.radius * 1.1,
          y: zone.radius * 0.72,
          vx: (Math.random() - 0.5) * 18,
          vy: -24 - Math.random() * 18,
          size: 8 + Math.random() * 7,
          hue: 325 + (Math.random() - 0.5) * 35,
          rot: (Math.random() - 0.5) * 0.4,
          vrot: (Math.random() - 0.5) * 0.6,
          life: 3.4,
          maxLife: 3.4,
        });
      }
      for (let i = st.hearts.length - 1; i >= 0; i--) {
        const h = st.hearts[i];
        h.vy -= 14 * step;
        h.vx *= Math.exp(-1.5 * step);
        h.vy = U.clamp(h.vy, -85, 65);
        h.x += h.vx * step;
        h.y += h.vy * step;
        h.rot += h.vrot * step;
        h.life -= step;
        if (h.life <= 0) st.hearts.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fb7185", bg: "rgba(26, 10, 22, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      for (const h of st.hearts) {
        const a = U.clamp(h.life / 0.8, 0, 1);
        const pulse = 1 + 0.1 * Math.sin(timeSec * 7 + h.x * 0.08);
        const s = h.size * pulse;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.65, -s * 1.15, 0, -s * 0.4);
        ctx.bezierCurveTo(s * 0.65, -s * 1.15, s * 1.1, -s * 0.35, 0, s * 0.35);
        ctx.closePath();

        ctx.strokeStyle = `hsla(${h.hue}, 96%, 65%, ${(a * 0.45).toFixed(2)})`;
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = `hsla(${h.hue}, 100%, 82%, ${a.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
