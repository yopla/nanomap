// Tranche-Éclair — Dash Combo (games/tranche_eclair/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function spawnEntity(W, H, safeTop, forceEnemy) {
    const isDino = !forceEnemy && Math.random() < 0.28;
    const fromSide = Math.random() < 0.35;
    const minY = safeTop + 56;
    const maxY = Math.max(minY + 40, H - 50);
    if (fromSide) {
      const left = Math.random() < 0.5;
      return {
        kind: isDino ? "dino" : (Math.random() < 0.25 ? "ogre" : "monster"),
        x: left ? 22 : W - 22,
        y: minY + Math.random() * (maxY - minY),
        vx: (left ? 1 : -1) * (58 + Math.random() * 54),
        vy: (Math.random() - 0.5) * 32,
        r: isDino ? 20 : 21,
        hp: (!isDino && Math.random() < 0.25) ? 2 : 1
      };
    }
    return {
      kind: isDino ? "dino" : (Math.random() < 0.28 ? "speeder" : "monster"),
      x: 42 + Math.random() * Math.max(60, W - 84),
      y: minY + 12,
      vx: (Math.random() - 0.5) * 44,
      vy: 62 + Math.random() * 58,
      r: isDino ? 20 : 21,
      hp: 1
    };
  }

  function executeSlash(s, dstX, dstY, api) {
    const top = getSafeTop(s);
    const tx = Math.max(24, Math.min(s.W - 24, dstX));
    const ty = Math.max(top + 48, Math.min(s.H - 26, dstY));
    const sx = s.px;
    const sy = s.py;
    const gx = tx - sx;
    const gy = ty - sy;
    const len = Math.hypot(gx, gy);
    if (len < 10) return;

    const hits = [];
    for (const en of s.entities) {
      if (en.hp <= 0) continue;
      const ex = en.x - sx;
      const ey = en.y - sy;
      const fwd = (gx * ex + gy * ey) / len;
      if (fwd >= -12 && fwd <= len + 16) {
        const side = Math.abs((gy * ex - gx * ey) / len);
        if (side <= s.hitRange + en.r * 0.45) {
          hits.push({ dist: fwd, en });
        }
      }
    }
    hits.sort((a, b) => a.dist - b.dist);

    let localCombo = 0;
    for (const h of hits) {
      const en = h.en;
      if (en.kind === "dino") {
        en.hp = 0;
        localCombo = 0;
        s.combo = 0;
        s.errors += 1;
        s.flashT = 0.4;
        api.audio.playFail();
        s.popups.push({ x: en.x, y: en.y - 12, text: "DINO ! -1❤️", col: "#f87171", life: 1 });
      } else {
        en.hp -= 1;
        localCombo += 1;
        s.combo += 1;
        const pts = 20 + Math.min(5, s.combo) * 8;
        s.score += pts;
        api.addScore(pts);
        if (en.hp <= 0) {
          s.kills += 1;
          if (s.kills % 3 === 0) {
            s.dinosSaved += 1;
            api.saveDino(1);
          }
          api.audio.playCoin();
          s.popups.push({ x: en.x, y: en.y - 14, text: "+" + pts + (s.combo > 1 ? " x" + s.combo : ""), col: "#fde047", life: 1 });
        } else {
          api.audio.playTick();
          s.popups.push({ x: en.x, y: en.y - 14, text: "FISSURE !", col: "#fb923c", life: 0.9 });
        }
      }
    }
    if (localCombo === 0 && hits.length === 0) {
      s.combo = 0;
      api.audio.playTick();
    }

    s.slashes.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 1 });
    s.px = tx;
    s.py = ty;
    s.aimX = tx;
    s.aimY = ty;
    s.entities = s.entities.filter((e) => e.hp > 0);
  }

  window.DinoAlienGames.register("tranche_eclair", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const targetKills = Math.max(6, Math.floor(Number(p.targetKills) || 15));
      const maxErrors = Math.max(1, Math.floor(Number(p.maxErrors) || 3));
      const entities = [];
      for (let i = 0; i < 4; i++) entities.push(spawnEntity(W, H, safeTop, true));
      entities.push(spawnEntity(W, H, safeTop, false));
      return {
        W,
        H,
        safeTop,
        px: W * 0.5,
        py: Math.max(safeTop + 140, H * 0.72),
        aimX: W * 0.5,
        aimY: Math.max(safeTop + 100, H * 0.45),
        hitRange: Number(p.hitRange) || 36,
        targetKills,
        maxErrors,
        kills: 0,
        errors: 0,
        combo: 0,
        score: 0,
        dinosSaved: 0,
        entities,
        slashes: [],
        popups: [],
        spawnT: 0.5,
        flashT: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = getSafeTop(s);
      s.W = W;
      s.H = H;
      s.px = Math.max(24, Math.min(W - 24, s.px * sx));
      s.py = Math.max(top + 48, Math.min(H - 26, s.py * sy));
      s.aimX = Math.max(24, Math.min(W - 24, s.aimX * sx));
      s.aimY = Math.max(top + 48, Math.min(H - 26, s.aimY * sy));
      for (const en of s.entities) {
        en.x = Math.max(20, Math.min(W - 20, en.x * sx));
        en.y = Math.max(top + 48, Math.min(H - 26, en.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);
      const top = getSafeTop(s);

      // Clavier : déplace le viseur + Espace pour dasher
      if (input.keys.left) s.aimX = Math.max(24, s.aimX - 420 * dt);
      if (input.keys.right) s.aimX = Math.min(s.W - 24, s.aimX + 420 * dt);
      if (input.keys.up) s.aimY = Math.max(top + 48, s.aimY - 420 * dt);
      if (input.keys.down) s.aimY = Math.min(s.H - 26, s.aimY + 420 * dt);
      if (input.justKeys.action) {
        executeSlash(s, s.aimX, s.aimY, api);
      }

      // Tactile / Souris : Tapote ou Swipe vers un ennemi
      if (input.justDown) {
        executeSlash(s, input.x, input.y, api);
      } else if (input.swipeLeft) {
        executeSlash(s, s.px - 160, s.py, api);
      } else if (input.swipeRight) {
        executeSlash(s, s.px + 160, s.py, api);
      } else if (input.swipeUp) {
        executeSlash(s, s.px, s.py - 160, api);
      } else if (input.swipeDown) {
        executeSlash(s, s.px, s.py + 160, api);
      }

      if (s.errors >= s.maxErrors) {
        api.fail("Trop de dinos touchés !", { score: s.score, dinosSaved: s.dinosSaved });
        return;
      }

      if (s.kills >= s.targetKills) {
        const bonus = Math.round((api.remaining || 0) * 4);
        s.score += bonus;
        api.addScore(bonus);
        api.saveDino(2);
        s.dinosSaved += 2;
        api.win("Vague de monstres tranchée !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.errors === 0
        });
        return;
      }

      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        s.spawnT = 0.65;
        const enemiesAlive = s.entities.filter((e) => e.kind !== "dino").length;
        if (s.entities.length < 9) {
          s.entities.push(spawnEntity(s.W, s.H, top, enemiesAlive < 3));
        }
      }

      for (let i = s.entities.length - 1; i >= 0; i--) {
        const en = s.entities[i];
        en.x += en.vx * dt;
        en.y += en.vy * dt;
        if (en.x < 22) { en.x = 22; en.vx = Math.abs(en.vx); }
        if (en.x > s.W - 22) { en.x = s.W - 22; en.vx = -Math.abs(en.vx); }
        if (en.y > s.H + 30 || en.y < top + 30) {
          s.entities.splice(i, 1);
        }
      }

      for (let i = s.slashes.length - 1; i >= 0; i--) {
        s.slashes[i].life -= dt * 3.4;
        if (s.slashes[i].life <= 0) s.slashes.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        s.popups[i].y -= 28 * dt;
        s.popups[i].life -= dt * 1.3;
        if (s.popups[i].life <= 0) s.popups.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.kills / s.targetKills));
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(top + 20);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#090d1b");
      g.addColorStop(1, "#1e1b2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.5})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // Grille discrète d'arène
      ctx.strokeStyle = "rgba(250, 204, 21, 0.08)";
      ctx.lineWidth = 1;
      for (let y = top + 40; y < s.H; y += 44) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(s.W - 16, y);
        ctx.stroke();
      }

      // Ligne de visée clavier
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.28)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.px, s.py);
      ctx.lineTo(s.aimX, s.aimY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
      ctx.beginPath();
      ctx.arc(s.aimX, s.aimY, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Entités (Dinos verts à épargner vs Monstres rouges à trancher)
      for (const en of s.entities) {
        if (en.kind === "dino") {
          ctx.save();
          ctx.strokeStyle = "rgba(74, 222, 128, 0.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.r + 5, 0, Math.PI * 2);
          ctx.stroke();
          if (window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawDino(ctx, en.x, en.y, { scale: 0.62, time: s.time });
          } else {
            ctx.fillStyle = "#4ade80";
            ctx.beginPath();
            ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          ctx.save();
          ctx.fillStyle = en.kind === "ogre" ? "#dc2626" : (en.kind === "speeder" ? "#e11d48" : "#ef4444");
          ctx.strokeStyle = "#fecaca";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Cornes & yeux menaçants
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(en.x - 6, en.y - 3, 3.2, 0, Math.PI * 2);
          ctx.arc(en.x + 6, en.y - 3, 3.2, 0, Math.PI * 2);
          ctx.fill();
          if (en.hp > 1) {
            ctx.fillStyle = "#fff";
            ctx.font = "900 12px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("x" + en.hp, en.x, en.y + 11);
          }
          ctx.restore();
        }
      }

      // Traînées éclairs
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sl of s.slashes) {
        ctx.strokeStyle = `rgba(250, 204, 21, ${sl.life})`;
        ctx.lineWidth = 10 * sl.life;
        ctx.beginPath();
        ctx.moveTo(sl.x1, sl.y1);
        ctx.lineTo(sl.x2, sl.y2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${sl.life})`;
        ctx.lineWidth = 3 * sl.life;
        ctx.beginPath();
        ctx.moveTo(sl.x1, sl.y1);
        ctx.lineTo(sl.x2, sl.y2);
        ctx.stroke();
      }
      ctx.restore();

      // Alien héros
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.78, time: s.time });
      }

      for (const pop of s.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.col;
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.fillStyle = "#fef08a";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      const livesLeft = Math.max(0, s.maxErrors - s.errors);
      ctx.fillText("⚡ " + s.kills + "/" + s.targetKills + "   x" + s.combo + "   " + "🛡️".repeat(livesLeft), 20, hudY);
    }
  });
})();
