// Alchimie Stellaire — Forge AAS (games/alchimie_elements/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ELEMENTS = {
    eau: { id: "eau", name: "Eau", icon: "💧", col: "#38bdf8" },
    feu: { id: "feu", name: "Feu", icon: "🔥", col: "#fb923c" },
    terre: { id: "terre", name: "Terre", icon: "🪨", col: "#a8a29e" },
    air: { id: "air", name: "Air", icon: "💨", col: "#93c5fd" },
    etoile: { id: "etoile", name: "Étoile", icon: "✨", col: "#fde047" },
    vapeur: { id: "vapeur", name: "Vapeur", icon: "☁️", col: "#cbd5e1" },
    lave: { id: "lave", name: "Lave", icon: "🌋", col: "#ef4444" },
    cristal: { id: "cristal", name: "Cristal", icon: "💎", col: "#2dd4bf" },
    orage: { id: "orage", name: "Orage", icon: "⛈️", col: "#818cf8" },
    plante: { id: "plante", name: "Plante", icon: "🌿", col: "#4ade80" },
    comete: { id: "comete", name: "Comète", icon: "☄️", col: "#f472b6" },
    aurore: { id: "aurore", name: "Aurore", icon: "🌌", col: "#c084fc" },
    foudre: { id: "foudre", name: "Foudre", icon: "⚡", col: "#facc15" },
    glace: { id: "glace", name: "Glace", icon: "❄️", col: "#7dd3fc" },
    dune: { id: "dune", name: "Dune", icon: "🏜️", col: "#eab308" },
    obsidienne: { id: "obsidienne", name: "Obsidienne", icon: "🖤", col: "#6366f1" },
    fossile: { id: "fossile", name: "Fossile", icon: "🦴", col: "#fbbf24" },
    oeuf_dino: { id: "oeuf_dino", name: "Œuf Dino", icon: "🥚", col: "#34d399" },
    prisme: { id: "prisme", name: "Prisme", icon: "🔮", col: "#a78bfa" },
    nebuleuse: { id: "nebuleuse", name: "Nébuleuse", icon: "🪐", col: "#e879f9" }
  };

  const RECIPES = [
    ["eau", "feu", "vapeur"],
    ["feu", "terre", "lave"],
    ["terre", "etoile", "cristal"],
    ["eau", "air", "orage"],
    ["eau", "terre", "plante"],
    ["feu", "etoile", "comete"],
    ["air", "etoile", "aurore"],
    ["feu", "air", "foudre"],
    ["eau", "etoile", "glace"],
    ["terre", "air", "dune"],
    ["lave", "eau", "obsidienne"],
    ["plante", "terre", "fossile"],
    ["plante", "etoile", "oeuf_dino"],
    ["cristal", "feu", "prisme"],
    ["orage", "etoile", "nebuleuse"]
  ];

  const TARGET_SETS = [
    ["lave", "plante", "fossile"],
    ["plante", "cristal", "oeuf_dino"],
    ["cristal", "lave", "prisme"],
    ["orage", "comete", "nebuleuse"],
    ["lave", "vapeur", "obsidienne"]
  ];

  function lookupRecipe(a, b) {
    if (!a || !b) return null;
    for (const [r1, r2, out] of RECIPES) {
      if ((r1 === a && r2 === b) || (r1 === b && r2 === a)) return out;
    }
    return null;
  }

  function getLayout(W, H, safeTop) {
    const topY = Math.max(108, Number(safeTop) || 108) + 40;
    const forgeY = topY + Math.max(120, (H - topY) * 0.37);
    const slotOffset = Math.min(110, W * 0.22);
    const slotR = Math.max(30, Math.min(40, W * 0.06));
    const paletteTop = Math.max(forgeY + 72, H - 154);
    return {
      topY,
      targetY: topY + 28,
      forgeX: W * 0.5,
      forgeY,
      slotA: { x: W * 0.5 - slotOffset, y: forgeY, r: slotR },
      slotB: { x: W * 0.5 + slotOffset, y: forgeY, r: slotR },
      paletteTop
    };
  }

  function getPaletteBoxes(s, lay) {
    const n = s.unlocked.length;
    const cols = Math.min(7, Math.max(5, Math.floor((s.W - 36) / 76)));
    const cellW = Math.min(92, (s.W - 36) / cols);
    const cellH = 54;
    const boxes = [];
    for (let i = 0; i < n; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const rowCount = Math.min(cols, n - row * cols);
      const rowW = rowCount * cellW;
      const startX = (s.W - rowW) * 0.5;
      boxes.push({
        id: s.unlocked[i],
        x: startX + col * cellW + 4,
        y: lay.paletteTop + row * (cellH + 8),
        w: cellW - 8,
        h: cellH,
        idx: i
      });
    }
    return boxes;
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55,
        maxLife: 0.55,
        col
      });
    }
  }

  function tryCombine(s, lay, api) {
    if (!s.slotA || !s.slotB) return;
    const out = lookupRecipe(s.slotA, s.slotB);
    s.attempts += 1;
    if (out && ELEMENTS[out]) {
      const el = ELEMENTS[out];
      const isNew = s.unlocked.indexOf(out) === -1;
      if (isNew) s.unlocked.push(out);
      const isTarget = s.targets.indexOf(out) !== -1 && s.foundTargets.indexOf(out) === -1;
      if (isTarget) {
        s.foundTargets.push(out);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(90);
      } else if (isNew) {
        if (api && api.addScore) api.addScore(35);
      } else {
        if (api && api.addScore) api.addScore(10);
      }
      s.banner = `${el.icon} ${el.name} forgé !`;
      s.bannerCol = el.col;
      s.bannerTimer = 1.6;
      s.forgeFlash = 1.0;
      spawnParticles(s, lay.forgeX, lay.forgeY, el.col, 22);
      if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
    } else {
      s.banner = "Aucune réaction...";
      s.bannerCol = "#f87171";
      s.bannerTimer = 1.0;
      s.forgeShake = 0.35;
      spawnParticles(s, lay.forgeX, lay.forgeY, "#94a3b8", 8);
      if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
    }
    s.slotA = null;
    s.slotB = null;
  }

  function placeInForge(s, id, targetSlot, lay, api) {
    if (targetSlot === "A") {
      s.slotA = id;
    } else if (targetSlot === "B") {
      s.slotB = id;
    } else if (!s.slotA) {
      s.slotA = id;
    } else if (!s.slotB) {
      s.slotB = id;
    } else {
      s.slotA = s.slotB;
      s.slotB = id;
    }
    if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
    if (s.slotA && s.slotB) {
      tryCombine(s, lay, api);
    }
  }

  window.DinoAlienGames.register("alchimie_elements", {
    init(env) {
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const set = TARGET_SETS[Math.floor(Math.random() * TARGET_SETS.length)];
      return {
        W, H, safeTop,
        unlocked: ["eau", "feu", "terre", "air", "etoile"],
        targets: set.slice(),
        foundTargets: [],
        slotA: null,
        slotB: null,
        dragId: null,
        dragX: 0,
        dragY: 0,
        cursorIdx: 0,
        attempts: 0,
        banner: "Assemble 2 éléments dans la forge !",
        bannerCol: "#e9d5ff",
        bannerTimer: 2.4,
        forgeFlash: 0,
        forgeShake: 0,
        particles: [],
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
      if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      if (s.forgeFlash > 0) s.forgeFlash = Math.max(0, s.forgeFlash - dt * 2.2);
      if (s.forgeShake > 0) s.forgeShake = Math.max(0, s.forgeShake - dt);

      const lay = getLayout(s.W, s.H, s.safeTop);
      const boxes = getPaletteBoxes(s, lay);

      if (input.justDown) {
        let hitBox = null;
        for (const b of boxes) {
          if (input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h) {
            hitBox = b;
            break;
          }
        }
        if (hitBox) {
          s.dragId = hitBox.id;
          s.dragX = input.x;
          s.dragY = input.y;
          s.dragStartX = input.x;
          s.dragStartY = input.y;
          s.cursorIdx = hitBox.idx;
        } else if (Math.hypot(input.x - lay.slotA.x, input.y - lay.slotA.y) <= lay.slotA.r + 10) {
          s.slotA = null;
        } else if (Math.hypot(input.x - lay.slotB.x, input.y - lay.slotB.y) <= lay.slotB.r + 10) {
          s.slotB = null;
        }
      }

      if (input.down && s.dragId) {
        s.dragX = input.x;
        s.dragY = input.y;
      }

      if (input.justUp && s.dragId) {
        const dragged = s.dragId;
        s.dragId = null;
        const moved = Math.hypot(input.x - (s.dragStartX || input.x), input.y - (s.dragStartY || input.y));
        const dA = Math.hypot(input.x - lay.slotA.x, input.y - lay.slotA.y);
        const dB = Math.hypot(input.x - lay.slotB.x, input.y - lay.slotB.y);
        const dF = Math.hypot(input.x - lay.forgeX, input.y - lay.forgeY);
        if (dA <= lay.slotA.r + 22) {
          placeInForge(s, dragged, "A", lay, api);
        } else if (dB <= lay.slotB.r + 22) {
          placeInForge(s, dragged, "B", lay, api);
        } else if (dF <= 120 || moved < 14) {
          placeInForge(s, dragged, null, lay, api);
        }
      }

      // Clavier bonus
      if (input.justKeys) {
        if (input.justKeys.left) s.cursorIdx = (s.cursorIdx - 1 + s.unlocked.length) % s.unlocked.length;
        if (input.justKeys.right) s.cursorIdx = (s.cursorIdx + 1) % s.unlocked.length;
        if (input.justKeys.up || input.justKeys.down) {
          s.slotA = null;
          s.slotB = null;
        }
        if (input.justKeys.action) {
          const id = s.unlocked[s.cursorIdx];
          if (id) placeInForge(s, id, null, lay, api);
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.foundTargets.length / s.targets.length));
      }

      if (s.foundTargets.length >= s.targets.length && !s.done) {
        s.done = true;
        if (api && api.addScore) api.addScore(140);
        if (api && api.win) {
          api.win("Les 3 éléments-cibles ont été forgés !", {
            dinosSaved: s.foundTargets.length,
            perfect: s.attempts <= 6
          });
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s.W, s.H, s.safeTop);
      const bg = ctx.createRadialGradient(lay.forgeX, lay.forgeY, 30, lay.forgeX, lay.forgeY, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, "#24133b");
      bg.addColorStop(1, "#090d1a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cibles en haut
      const cardW = Math.min(156, (s.W - 48) / 3 - 8);
      const totalTW = cardW * 3 + 20;
      const startTX = (s.W - totalTW) * 0.5;
      for (let i = 0; i < s.targets.length; i++) {
        const el = ELEMENTS[s.targets[i]];
        const found = s.foundTargets.indexOf(s.targets[i]) !== -1;
        const tx = startTX + i * (cardW + 10);
        ctx.fillStyle = found ? "rgba(34, 197, 94, 0.25)" : "rgba(15, 23, 42, 0.85)";
        ctx.strokeStyle = found ? "#4ade80" : el.col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(tx, lay.targetY - 18, cardW, 42, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${found ? "✅" : el.icon} ${el.name}`, tx + cardW * 0.5, lay.targetY + 3);
      }

      // Forge centrale
      const shakeX = s.forgeShake > 0 ? Math.sin(s.time * 55) * 6 : 0;
      ctx.save();
      ctx.translate(shakeX, 0);
      ctx.strokeStyle = s.forgeFlash > 0 ? "#fde047" : "rgba(192, 132, 252, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lay.slotA.x, lay.slotA.y);
      ctx.lineTo(lay.slotB.x, lay.slotB.y);
      ctx.stroke();

      ctx.fillStyle = s.forgeFlash > 0 ? "rgba(250, 204, 21, 0.4)" : "rgba(168, 85, 247, 0.22)";
      ctx.beginPath();
      ctx.arc(lay.forgeX, lay.forgeY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚗️", lay.forgeX, lay.forgeY + 1);

      const slots = [
        { geom: lay.slotA, id: s.slotA, label: "A" },
        { geom: lay.slotB, id: s.slotB, label: "B" }
      ];
      for (const sl of slots) {
        const el = sl.id ? ELEMENTS[sl.id] : null;
        ctx.fillStyle = el ? "rgba(30, 41, 59, 0.95)" : "rgba(15, 23, 42, 0.72)";
        ctx.strokeStyle = el ? el.col : "#64748b";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(sl.geom.x, sl.geom.y, sl.geom.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = el ? "#ffffff" : "#94a3b8";
        ctx.font = el ? "800 22px system-ui, sans-serif" : "700 13px system-ui, sans-serif";
        ctx.fillText(el ? el.icon : sl.label, sl.geom.x, sl.geom.y + 1);
      }
      ctx.restore();

      if (s.bannerTimer > 0 && s.banner) {
        ctx.fillStyle = s.bannerCol;
        ctx.font = "800 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.banner, s.W * 0.5, lay.forgeY + 54);
      }

      // Palette d'éléments
      const boxes = getPaletteBoxes(s, lay);
      for (const b of boxes) {
        const el = ELEMENTS[b.id];
        const sel = b.idx === s.cursorIdx;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = sel ? "#fde047" : el.col;
        ctx.lineWidth = sel ? 2.8 : 1.8;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(el.icon, b.x + b.w * 0.5, b.y + 19);
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.fillText(el.name, b.x + b.w * 0.5, b.y + 40);
      }

      if (s.dragId && ELEMENTS[s.dragId]) {
        const el = ELEMENTS[s.dragId];
        ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
        ctx.strokeStyle = el.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.dragX, s.dragY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "800 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(el.icon, s.dragX, s.dragY + 1);
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
})();
