// Titanosaure FTL — Pont Dorsal (games/titanosaure_ftl/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ROOM_DEFS = [
    { id: "bouclier", name: "Bouclier", icon: "🛡️", col: "#38bdf8", gx: 0, gy: 0 },
    { id: "coeur", name: "Cœur", icon: "⚡", col: "#facc15", gx: 1, gy: 0 },
    { id: "pont", name: "Pont", icon: "🧠", col: "#e879f9", gx: 2, gy: 0 },
    { id: "moteur", name: "Moteur", icon: "🦿", col: "#fb923c", gx: 0, gy: 1 },
    { id: "armes", name: "Armes", icon: "🔥", col: "#f87171", gx: 1, gy: 1 },
    { id: "infirmerie", name: "Infirmerie", icon: "🩺", col: "#4ade80", gx: 2, gy: 1 }
  ];

  const CREW_DEFS = [
    { id: "rexy", name: "Rexy", role: "Mécano", badge: "🔧", col: "#f97316", belly: "#fed7aa", roomIdx: 4, fireRate: 0.25, breachRate: 0.56, healRate: 0 },
    { id: "bronto", name: "Bronto", role: "Pompier", badge: "🧯", col: "#0284c7", belly: "#bae6fd", roomIdx: 3, fireRate: 0.58, breachRate: 0.24, healRate: 0 },
    { id: "para", name: "Para", role: "Soigneur", badge: "🌿", col: "#9333ea", belly: "#e9d5ff", roomIdx: 5, fireRate: 0.34, breachRate: 0.34, healRate: 2.2 }
  ];

  function getLayout(W, H, safeTop) {
    const topY = Math.max(108, Number(safeTop) || 108) + 40;
    const marginX = Math.max(24, Math.min(80, W * 0.08));
    const usableW = Math.max(240, W - marginX * 2);
    const usableH = Math.max(180, H - topY - 48);
    const gap = Math.max(12, Math.min(24, usableW * 0.03));
    const rw = Math.min(180, (usableW - gap * 2) / 3);
    const rh = Math.min(132, (usableH - 54 - gap) / 2);
    const gridW = rw * 3 + gap * 2;
    const gridH = rh * 2 + gap;
    const ox = (W - gridW) * 0.5;
    const oy = topY + 42 + Math.max(0, (usableH - 54 - gridH) * 0.5);
    return { topY, rw, rh, gap, ox, oy, gridW, gridH };
  }

  function layoutRooms(s) {
    const lay = getLayout(s.W, s.H, s.safeTop);
    for (let i = 0; i < s.rooms.length; i++) {
      const r = s.rooms[i];
      r.x = lay.ox + r.gx * (lay.rw + lay.gap);
      r.y = lay.oy + r.gy * (lay.rh + lay.gap);
      r.w = lay.rw;
      r.h = lay.rh;
      r.cx = r.x + r.w * 0.5;
      r.cy = r.y + r.h * 0.5;
    }
    for (const c of s.crew) {
      if (s.dragCrewId !== c.id) {
        const rm = s.rooms[c.roomIdx];
        const siblings = s.crew.filter((k) => k.roomIdx === c.roomIdx && s.dragCrewId !== k.id);
        const idx = siblings.indexOf(c);
        const offset = (idx - (siblings.length - 1) * 0.5) * 34;
        c.tx = rm.cx + offset;
        c.ty = rm.cy + 14;
        if (!Number.isFinite(c.x)) c.x = c.tx;
        if (!Number.isFinite(c.y)) c.y = c.ty;
      }
    }
    return lay;
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 90;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        col
      });
    }
  }

  function spawnHazard(s, api) {
    const candidates = s.rooms.filter((r) => r.fire <= 0 || r.breach <= 0);
    if (!candidates.length) return;
    const room = candidates[Math.floor(Math.random() * candidates.length)];
    const kind = (room.fire <= 0 && (room.breach > 0 || Math.random() < 0.52)) ? "fire" : "breach";
    if (kind === "fire") room.fire = 1.0;
    else room.breach = 1.0;
    room.flash = 0.5;
    spawnParticles(s, room.cx, room.cy, kind === "fire" ? "#fb923c" : "#c084fc", 10);
    if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
  }

  function roomAt(s, x, y) {
    for (let i = 0; i < s.rooms.length; i++) {
      const r = s.rooms[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  window.DinoAlienGames.register("titanosaure_ftl", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const rooms = ROOM_DEFS.map((d) => ({
        id: d.id, name: d.name, icon: d.icon, col: d.col, gx: d.gx, gy: d.gy,
        x: 0, y: 0, w: 120, h: 90, cx: 60, cy: 45,
        fire: 0, breach: 0, flash: 0
      }));
      const crew = CREW_DEFS.map((d) => ({
        id: d.id, name: d.name, role: d.role, badge: d.badge,
        col: d.col, belly: d.belly, roomIdx: d.roomIdx,
        fireRate: d.fireRate, breachRate: d.breachRate, healRate: d.healRate,
        x: NaN, y: NaN, tx: 0, ty: 0
      }));
      const s = {
        W, H, safeTop,
        rooms,
        crew,
        hull: Number(p.maxHull) || 100,
        maxHull: Number(p.maxHull) || 100,
        ftl: 0,
        ftlRate: Number(p.ftlRate) || 3.0,
        hazardInterval: Number(p.hazardInterval) || 3.3,
        hazardTimer: 1.0,
        repairedCount: 0,
        dragCrewId: null,
        selectedCrewId: "rexy",
        cursorRoomIdx: 1,
        particles: [],
        time: 0,
        hitFlash: 0,
        done: false
      };
      layoutRooms(s);
      // Un premier incident immédiat pour lancer l'action
      s.rooms[0].fire = 0.85;
      s.rooms[2].breach = 0.85;
      return s;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
      layoutRooms(s);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);

      const lay = layoutRooms(s);

      // Pointer drag & tap
      if (input.justDown) {
        let picked = null;
        let bestDist = 36;
        for (const c of s.crew) {
          const d = Math.hypot(input.x - c.x, input.y - c.y);
          if (d < bestDist) {
            bestDist = d;
            picked = c;
          }
        }
        if (picked) {
          s.dragCrewId = picked.id;
          s.selectedCrewId = picked.id;
          s.cursorRoomIdx = picked.roomIdx;
        } else {
          const rIdx = roomAt(s, input.x, input.y);
          if (rIdx >= 0) {
            s.cursorRoomIdx = rIdx;
            const c = s.crew.find((k) => k.id === s.selectedCrewId);
            if (c) {
              c.roomIdx = rIdx;
              if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
            }
          }
        }
      }

      if (input.down && s.dragCrewId) {
        const c = s.crew.find((k) => k.id === s.dragCrewId);
        if (c) {
          c.x = Math.max(24, Math.min(s.W - 24, input.x));
          c.y = Math.max(lay.topY + 20, Math.min(s.H - 20, input.y));
          const rIdx = roomAt(s, input.x, input.y);
          if (rIdx >= 0) s.cursorRoomIdx = rIdx;
        }
      }

      if (input.justUp && s.dragCrewId) {
        const c = s.crew.find((k) => k.id === s.dragCrewId);
        const rIdx = roomAt(s, input.x, input.y);
        if (c && rIdx >= 0) {
          c.roomIdx = rIdx;
          if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
        }
        s.dragCrewId = null;
        layoutRooms(s);
      }

      // Keyboard controls bonus
      if (input.justKeys) {
        const cur = s.rooms[s.cursorRoomIdx] || s.rooms[0];
        let gx = cur.gx;
        let gy = cur.gy;
        if (input.justKeys.left) gx = (gx + 2) % 3;
        if (input.justKeys.right) gx = (gx + 1) % 3;
        if (input.justKeys.up) gy = (gy + 1) % 2;
        if (input.justKeys.down) gy = (gy + 1) % 2;
        const nextIdx = s.rooms.findIndex((r) => r.gx === gx && r.gy === gy);
        if (nextIdx >= 0) s.cursorRoomIdx = nextIdx;
        if (input.justKeys.action) {
          const c = s.crew.find((k) => k.id === s.selectedCrewId);
          if (c) {
            if (c.roomIdx === s.cursorRoomIdx) {
              const ci = s.crew.indexOf(c);
              s.selectedCrewId = s.crew[(ci + 1) % s.crew.length].id;
            } else {
              c.roomIdx = s.cursorRoomIdx;
            }
          }
        }
      }

      // Smooth crew walk
      for (const c of s.crew) {
        if (s.dragCrewId !== c.id) {
          c.x += (c.tx - c.x) * Math.min(1, dt * 10);
          c.y += (c.ty - c.y) * Math.min(1, dt * 10);
        }
      }

      // Spawn hazards
      s.hazardTimer -= dt;
      if (s.hazardTimer <= 0) {
        spawnHazard(s, api);
        const speedUp = Math.max(0.58, 1 - (s.ftl / 100) * 0.35);
        s.hazardTimer = s.hazardInterval * speedUp;
      }

      // Update rooms & crew actions
      let totalDrain = 0;
      let totalHeal = 0;
      for (let i = 0; i < s.rooms.length; i++) {
        const r = s.rooms[i];
        if (r.flash > 0) r.flash = Math.max(0, r.flash - dt);
        const workers = s.crew.filter((c) => c.roomIdx === i && s.dragCrewId !== c.id);
        let fireFixed = false;
        let breachFixed = false;
        for (const w of workers) {
          if (r.fire > 0) {
            r.fire -= w.fireRate * dt;
            if (r.fire <= 0) { r.fire = 0; fireFixed = true; }
          } else if (r.breach > 0) {
            r.breach -= w.breachRate * dt;
            if (r.breach <= 0) { r.breach = 0; breachFixed = true; }
          }
          if (w.healRate > 0 && r.fire === 0 && r.breach === 0) {
            totalHeal += w.healRate * (r.id === "infirmerie" ? 1.5 : 1.0);
          }
        }
        if (fireFixed || breachFixed) {
          s.repairedCount += 1;
          if (api && api.addScore) api.addScore(35);
          spawnParticles(s, r.cx, r.cy, "#4ade80", 12);
          if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
        }
        if (r.fire > 0 || r.breach > 0) {
          const shieldDamp = (s.rooms[0].fire === 0 && s.rooms[0].breach === 0) ? 0.85 : 1.15;
          const mult = (r.id === "coeur" ? 1.6 : 1.0) * shieldDamp;
          if (r.fire > 0) totalDrain += 2.3 * mult;
          if (r.breach > 0) totalDrain += 2.1 * mult;
        }
      }

      s.hull = Math.max(0, Math.min(s.maxHull, s.hull + (totalHeal - totalDrain) * dt));
      if (totalDrain > totalHeal + 1.5) {
        s.hitFlash = Math.min(1, s.hitFlash + dt * 1.4);
      }

      // FTL charge rate depends on Moteur (#3) & Pont (#2)
      const motorOk = s.rooms[3].fire === 0 && s.rooms[3].breach === 0;
      const pontOk = s.rooms[2].fire === 0 && s.rooms[2].breach === 0;
      const ftlBoost = (motorOk ? 1.0 : 0.55) * (pontOk ? 1.08 : 0.72);
      s.ftl = Math.min(100, s.ftl + s.ftlRate * ftlBoost * dt);
      if (api && api.setProgress) api.setProgress(s.ftl / 100);

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.hull <= 0 && !s.done) {
        s.done = true;
        if (api && api.audio && typeof api.audio.playFail === "function") api.audio.playFail();
        if (api && api.fail) api.fail("Le Cœur du Titanosaure a cédé !", { dinosSaved: 0 });
      } else if (s.ftl >= 100 && !s.done) {
        s.done = true;
        const dinos = 3;
        if (api && api.saveDino) api.saveDino(dinos);
        if (api && api.addScore) api.addScore(Math.round(120 + s.hull * 1.5));
        if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
        if (api && api.win) {
          api.win("Saut FTL réussi à dos de Titanosaure !", {
            dinosSaved: dinos,
            perfect: s.hull >= 75
          });
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s.W, s.H, s.safeTop);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#090f1e");
      bg.addColorStop(1, "#14182b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Étoiles de fond en vitesse FTL
      ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 197 + s.time * (35 + (i % 4) * 18)) % (s.W + 40)) - 20;
        const sy = lay.topY + ((i * 89) % Math.max(80, s.H - lay.topY - 20));
        ctx.fillRect(sx, sy, 6 + (i % 3) * 4, 2);
      }

      // Silhouette dorsale du Titanosaure
      ctx.save();
      ctx.fillStyle = "rgba(30, 58, 95, 0.55)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lay.ox - 18, lay.oy - 14, lay.gridW + 36, lay.gridH + 28, 28);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Couloirs de connexion
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 10;
      for (let gx = 0; gx < 2; gx++) {
        for (let gy = 0; gy < 2; gy++) {
          const a = s.rooms[gy * 3 + gx];
          const b = s.rooms[gy * 3 + gx + 1];
          ctx.beginPath();
          ctx.moveTo(a.cx, a.cy);
          ctx.lineTo(b.cx, b.cy);
          ctx.stroke();
        }
      }
      for (let gx = 0; gx < 3; gx++) {
        const a = s.rooms[gx];
        const b = s.rooms[gx + 3];
        ctx.beginPath();
        ctx.moveTo(a.cx, a.cy);
        ctx.lineTo(b.cx, b.cy);
        ctx.stroke();
      }

      // Salles
      for (let i = 0; i < s.rooms.length; i++) {
        const r = s.rooms[i];
        const danger = r.fire > 0 || r.breach > 0;
        ctx.fillStyle = danger ? "rgba(69, 20, 28, 0.9)" : "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = i === s.cursorRoomIdx ? "#facc15" : (danger ? "#f97316" : r.col);
        ctx.lineWidth = i === s.cursorRoomIdx ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(`${r.icon} ${r.name}`, r.x + 8, r.y + 7);

        if (r.fire > 0) {
          const pulse = 0.75 + Math.sin(s.time * 12 + i) * 0.25;
          ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
          ctx.font = "900 18px system-ui, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText("🔥", r.x + r.w - 8, r.y + 6);
          ctx.fillStyle = "#fb923c";
          ctx.fillRect(r.x + 8, r.y + r.h - 10, (r.w - 16) * r.fire, 5);
        }
        if (r.breach > 0) {
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(r.x + r.w - 28, r.y + 26);
          ctx.lineTo(r.x + r.w - 14, r.y + 38);
          ctx.lineTo(r.x + r.w - 24, r.y + 48);
          ctx.stroke();
          ctx.fillStyle = "#c084fc";
          ctx.fillRect(r.x + 8, r.y + r.h - 18, (r.w - 16) * r.breach, 5);
        }
      }

      // Équipage de petits dinos
      for (const c of s.crew) {
        const selected = s.selectedCrewId === c.id;
        ctx.save();
        if (selected) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 22, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
          window.DinoAlienVisuals.drawDino(ctx, c.x, c.y, { scale: 0.56, color: c.col, time: s.time });
        }
        ctx.fillStyle = c.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(c.badge, c.x, c.y + 1);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.fillText(c.name, c.x, c.y + 22);
        ctx.restore();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Jauges Cœur & Saut FTL
      const barW = Math.min(220, (s.W - 48) * 0.44);
      const barY = lay.topY + 8;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(18, barY, barW, 18);
      ctx.fillStyle = s.hull > 35 ? "#4ade80" : "#ef4444";
      ctx.fillRect(18, barY, barW * (s.hull / s.maxHull), 18);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(18, barY, barW, 18);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`❤️ Cœur ${Math.ceil(s.hull)}%`, 24, barY + 9);

      const rx = s.W - 18 - barW;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(rx, barY, barW, 18);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(rx, barY, barW * (s.ftl / 100), 18);
      ctx.strokeRect(rx, barY, barW, 18);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "right";
      ctx.fillText(`🚀 FTL ${Math.floor(s.ftl)}%`, s.W - 24, barY + 9);

      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.22})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }
    }
  });
})();
