// Micro-jeux 1 à 5 pour Dino Ways — Ambiance Caldeira & Armageddon
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 1. Queue en Feu ! (Frotte le dino pour éteindre les braises volcaniques)
  games.push({
    id: "fire_hair",
    title: "Queue en Feu !",
    verb: "ÉTEINS LE FEU !",
    hint: "↔️ FROTTE OU ESPACE",
    how: "Frotte vite l'écran (ou tapote / Espace) pour éteindre la queue.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#221118", "#8c2d19", "#261614"],
    deathLine: "Une étincelle du volcan lui a transformé la queue en torche olympique.",
    init() {
      return {
        heat: 100,
        dinoX: 300,
        dir: 1,
        puffs: [],
      };
    },
    update(dt, s, input, api) {
      s.dinoX += s.dir * 135 * dt;
      if (s.dinoX > 420) { s.dinoX = 420; s.dir = -1; }
      if (s.dinoX < 180) { s.dinoX = 180; s.dir = 1; }

      if (input.rubEnergy > 4 && input.down) {
        s.heat -= input.rubEnergy * 0.42;
        if (Math.random() < 0.35) api.audio.playSwish();
        s.puffs.push({ x: input.x, y: input.y, r: 10, a: 1 });
      }
      if (input.justDown || input.justKeys.action) {
        s.heat -= 15;
        api.audio.playSwish();
        s.puffs.push({ x: s.dinoX - 50 * s.dir, y: 345, r: 14, a: 1 });
      }
      for (let i = s.puffs.length - 1; i >= 0; i--) {
        s.puffs[i].r += 48 * dt;
        s.puffs[i].a -= 2.3 * dt;
        if (s.puffs[i].a <= 0) s.puffs.splice(i, 1);
      }
      if (s.heat <= 0) {
        s.heat = 0;
        api.win("Ouf, la queue est sauve !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawFlame, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#221118", "#8c2d19", "#261614", 440, {
        time: api.time,
        emberCount: 18,
      });

      const mood = api.outcome === "win" ? "cool" : (api.outcome === "fail" ? "crispy" : "panic");
      drawBeanDino(ctx, s.dinoX, 390, {
        species: "trex",
        color: "#4ade80",
        scale: 1.35,
        flipX: s.dir < 0,
        mood,
        time: api.time,
      });
      if (s.heat > 0) {
        const sc = 0.6 + (s.heat / 100) * 1.1;
        const tailX = s.dinoX - 78 * s.dir;
        drawFlame(ctx, tailX, 345, sc, api.time);
        drawFlame(ctx, tailX + 12 * s.dir, 330, sc * 0.75, api.time + 1);
      }
      for (const p of s.puffs) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.a);
        ctx.fillStyle = "#fed7aa";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Jauge chaleur
      ctx.fillStyle = "#1c1211";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(170, 490, 260, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.heat > 50 ? "#fa3d38" : "#ffc73d";
      ctx.beginPath();
      ctx.roundRect(174, 494, Math.max(0, 252 * (s.heat / 100)), 14, 7);
      ctx.fill();
      if (api.outcome === "win") drawSpeechBubble(ctx, s.dinoX, 265, "COOL ! 😎", "#dcfce7");
    },
  });

  // 2. Détonateur Armageddon (Ne pas appuyer !)
  games.push({
    id: "dont_press_meteor",
    title: "Détonateur Armageddon",
    verb: "NE TOUCHE À RIEN !",
    hint: "✋ BAS LES PATTES",
    how: "Ne clique pas et n'appuie sur aucune touche jusqu'à la fin !",
    duration: 4.0,
    defaultWin: true,
    bg: ["#1c1122", "#7c222a", "#2b1715"],
    deathLine: "Il était écrit « NE PAS APPELER L'ASTÉROÏDE ». Il a appuyé.",
    init() {
      return {
        pressed: false,
        meteorY: -120,
        meteorHit: false,
        pulse: 0,
      };
    },
    update(dt, s, input, api) {
      s.pulse += dt * 7;
      if (!s.pressed && (input.justDown || input.justKeys.action)) {
        s.pressed = true;
        api.audio.playButton();
        api.fail("BOUM ! Fallait pas appuyer !");
      }
      if (api.outcome === "fail") {
        s.meteorY = Math.min(340, s.meteorY + 1350 * dt);
        if (s.meteorY >= 335 && !s.meteorHit) {
          s.meteorHit = true;
          api.shake(18);
          api.audio.playBoom();
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawMeteor, drawExplosion, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1c1122", "#7c222a", "#2b1715", 455, {
        time: api.time,
        meteorSky: true,
      });

      // Socle basalte du gros bouton magma
      ctx.fillStyle = "#3d2622";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(210, 395, 180, 62, 16);
      ctx.fill();
      ctx.stroke();

      // Bouton rouge tentant
      const btnH = s.pressed ? 16 : 36 + Math.sin(s.pulse) * 2.5;
      ctx.fillStyle = "#fa3d38";
      ctx.beginPath();
      ctx.roundRect(232, 395 - btnH, 136, btnH + 8, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff8f0";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("NE PAS APPUYER", 300, 395 - btnH + 22);

      // Dino curieux à côté
      const mood = api.outcome === "fail" ? (s.meteorHit ? "dead" : "panic") : (api.outcome === "win" ? "cool" : "happy");
      drawBeanDino(ctx, 135, 398, {
        species: "stego",
        color: "#38bdf8",
        scale: 1.25,
        mood,
        time: api.time,
      });

      if (api.outcome === "fail") {
        if (!s.meteorHit) {
          drawMeteor(ctx, 290, s.meteorY, 64, 0.7, api.time);
        } else {
          drawExplosion(ctx, 270, 350, 175, Math.min(1, api.resultTime * 2.2));
        }
      } else if (api.outcome === "win") {
        drawSpeechBubble(ctx, 300, 230, "BIEN RÉSISTÉ ! 😇", "#dcfce7");
      } else {
        drawSpeechBubble(ctx, 300, 260, "JAMAIS... ?", "#ffc73d");
      }
    },
  });

  // 3. Braises dans la Gueule ! (Tapoter les 3 roches de magma entre les claquements de mâchoire)
  games.push({
    id: "trex_teeth",
    title: "Braises en Gueule",
    verb: "ENLÈVE 3 BRAISES !",
    hint: "👆 TAPOTE QUAND OUVERT",
    how: "Tapote les 3 braises ardentes quand la mâchoire est ouverte (ou Espace).",
    duration: 5.2,
    defaultWin: false,
    bg: ["#261214", "#6b1d1a", "#2b1715"],
    deathLine: "A voulu retirer une pierre volcanique de la gueule d'un T-Rex fermé.",
    init() {
      return {
        germs: [
          { x: 220, y: 315, r: 26, alive: true },
          { x: 300, y: 332, r: 26, alive: true },
          { x: 382, y: 312, r: 26, alive: true },
        ],
        cleaned: 0,
        jawCycle: 0,
        snapState: "open", // open | warn | closed
      };
    },
    update(dt, s, input, api) {
      s.jawCycle = (s.jawCycle + dt * 0.56) % 1;
      if (s.jawCycle < 0.58) s.snapState = "open";
      else if (s.jawCycle < 0.78) s.snapState = "warn";
      else s.snapState = "closed";

      if (s.snapState === "closed" && (input.justDown || input.justKeys.action)) {
        api.audio.playChomp();
        api.shake(14);
        api.fail("CRAC ! Main croquée !");
        return;
      }

      if (input.justDown || input.justKeys.action) {
        let hit = null;
        if (input.justKeys.action) {
          hit = s.germs.find((g) => g.alive);
        } else {
          for (const g of s.germs) {
            if (g.alive && Math.hypot(input.x - g.x, input.y - g.y) <= g.r + 24) {
              hit = g;
              break;
            }
          }
        }
        if (hit) {
          if (s.snapState === "closed") {
            api.audio.playChomp();
            api.fail("CRAC ! Trop tard !");
            return;
          }
          hit.alive = false;
          s.cleaned += 1;
          api.audio.playPop();
          if (s.cleaned >= 3) {
            api.win("Gueule rafraîchie !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#261214", "#6b1d1a", "#2b1715", 520, {
        time: api.time,
      });

      // Fond bouche sombre
      ctx.fillStyle = "#2b090b";
      ctx.fillRect(90, 150, 420, 320);

      const jawOffset = s.snapState === "open" ? 0 : (s.snapState === "warn" ? 28 + Math.sin(api.time * 40) * 6 : 112);

      // Dents du bas
      ctx.fillStyle = "#fef3c7";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const tx = 135 + i * 64;
        const ty = 430 - jawOffset * 0.55;
        ctx.beginPath();
        ctx.moveTo(tx - 22, ty);
        ctx.lineTo(tx, ty - 48);
        ctx.lineTo(tx + 22, ty);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Roches de magma ardentes à retirer
      for (const g of s.germs) {
        if (!g.alive) continue;
        ctx.save();
        ctx.translate(g.x, g.y + Math.sin(api.time * 8 + g.x) * 4);
        ctx.fillStyle = "rgba(255, 106, 43, 0.35)";
        ctx.beginPath();
        ctx.arc(0, 0, g.r + 10 + Math.sin(api.time * 12) * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff6a2b";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, g.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffc73d";
        ctx.beginPath();
        ctx.arc(-5, -5, g.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Mâchoire supérieure + dents (T-Rex sombre/écarlate caldeira)
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(70, 90 + jawOffset, 460, 120, 36);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      for (let i = 0; i < 6; i++) {
        const tx = 135 + i * 64;
        const ty = 210 + jawOffset;
        ctx.beginPath();
        ctx.moveTo(tx - 24, ty);
        ctx.lineTo(tx, ty + 54);
        ctx.lineTo(tx + 24, ty);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Mâchoire inférieure
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.roundRect(70, 425 - jawOffset * 0.55, 460, 120, 30);
      ctx.fill();
      ctx.stroke();

      if (s.snapState === "warn") {
        drawSpeechBubble(ctx, 300, 130, "⚠️ ATTENTION !", "#ffc73d");
      } else if (api.outcome === "win") {
        drawSpeechBubble(ctx, 300, 310, "SAUVÉ DES BRAISES ! ✨", "#dcfce7");
      }
    },
  });

  // 4. Pont de Lave (Équilibre du Brontosaure au-dessus du magma)
  games.push({
    id: "lava_bridge",
    title: "Équilibre Magma",
    verb: "RESTE EN ÉQUILIBRE !",
    hint: "◀️ ▶️ GAUCHE / DROITE",
    how: "Maintiens à gauche ou à droite (ou flèches ◀️ ▶️) pour ne pas tomber.",
    duration: 4.5,
    defaultWin: true,
    bg: ["#1f1014", "#8a2c17", "#7c1d12"],
    deathLine: "A tenté le moonwalk sur un tronc calciné au-dessus de la caldeira.",
    init() {
      return {
        tilt: (Math.random() < 0.5 ? -1 : 1) * 0.14,
        vel: 0,
        driftDir: Math.random() < 0.5 ? -1 : 1,
        fallY: 0,
      };
    },
    update(dt, s, input, api) {
      if (Math.random() < 0.03) s.driftDir *= -1;
      let steer = 0;
      if (input.keys.left) steer -= 1;
      if (input.keys.right) steer += 1;
      if (input.down) {
        steer += input.x < 300 ? -1 : 1;
      }

      const torque = Math.sin(s.tilt) * 2.5 + s.driftDir * 0.35 + steer * 3.1;
      s.vel = (s.vel + torque * dt) * 0.96;
      s.tilt += s.vel * dt;

      if (Math.abs(s.tilt) > 0.92) {
        api.audio.playSplash();
        api.shake(12);
        api.fail("PLOUF dans la lave !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawLavaSurface, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1f1014", "#8a2c17", "#3d1e14", 445, {
        time: api.time,
        lavaCracks: false,
      });
      drawLavaSurface(ctx, api.W, api.H, 445, api.time);

      // Rocher pivot obsidienne
      ctx.fillStyle = "#33201d";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(255, 458);
      ctx.lineTo(300, 385);
      ctx.lineTo(345, 458);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rondin calciné oscillant + Bronto
      ctx.save();
      const fallOffset = api.outcome === "fail" ? Math.min(180, api.resultTime * 420) : 0;
      ctx.translate(300, 385 + fallOffset);
      ctx.rotate(s.tilt);
      ctx.fillStyle = "#451a14";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-130, -14, 260, 26, 13);
      ctx.fill();
      ctx.stroke();

      const mood = api.outcome === "fail" ? "crispy" : (Math.abs(s.tilt) > 0.5 ? "panic" : (api.outcome === "win" ? "cool" : "happy"));
      drawBeanDino(ctx, 0, -66, {
        species: "bronto",
        color: "#a78bfa",
        scale: 1.15,
        mood,
        time: api.time,
        noShadow: true,
      });
      ctx.restore();

      // Indicateurs gauche/droite
      if (api.outcome === "playing") {
        drawSpeechBubble(ctx, 110, 520, "◀️ APPUIE", "#fff1dc");
        drawSpeechBubble(ctx, 490, 520, "APPUIE ▶️", "#fff1dc");
      }
    },
  });

  // 5. Pluie d'Astéroïdes (Esquive Armageddon)
  games.push({
    id: "meteor_dodge",
    title: "Pluie d'Astéroïdes",
    verb: "ESQUIVE LES ASTÉROÏDES !",
    hint: "↔️ GLISSE POUR BOUGER",
    how: "Glisse le doigt / souris (ou flèches ◀️ ▶️) pour éviter les impacts.",
    duration: 4.8,
    defaultWin: true,
    bg: ["#191122", "#9a2c17", "#261614"],
    deathLine: "Croyait que l'astéroïde était une étoile filante à vœu.",
    init() {
      return {
        playerX: 300,
        meteors: [],
        spawnTimer: 0.2,
      };
    },
    update(dt, s, input, api) {
      if (input.down) {
        s.playerX += (input.x - s.playerX) * Math.min(1, dt * 15);
      }
      if (input.keys.left) s.playerX -= 380 * dt;
      if (input.keys.right) s.playerX += 380 * dt;
      s.playerX = Math.max(55, Math.min(545, s.playerX));

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && api.duration - api.elapsed > 0.65) {
        s.spawnTimer = 0.55;
        const targetX = Math.random() < 0.55
          ? Math.max(60, Math.min(540, s.playerX + (Math.random() - 0.5) * 140))
          : 60 + Math.random() * 480;
        s.meteors.push({ x: targetX, y: -40, vy: 430, r: 28, warn: 0.42 });
      }

      for (const m of s.meteors) {
        if (m.warn > 0) {
          m.warn -= dt;
        } else {
          m.y += m.vy * dt;
          if (Math.hypot(m.x - s.playerX, m.y - 395) < m.r + 28) {
            api.audio.playBoom();
            api.shake(16);
            api.fail("SPROTCH ! Astéroïde sur le crâne !");
            return;
          }
        }
      }
      s.meteors = s.meteors.filter((m) => m.y < 540);
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawMeteor, drawExplosion, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#191122", "#9a2c17", "#261614", 445, {
        time: api.time,
        meteorSky: true,
      });

      for (const m of s.meteors) {
        if (m.warn > 0) {
          ctx.save();
          ctx.strokeStyle = "#ffc73d";
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(m.x, 80);
          ctx.lineTo(m.x, 445);
          ctx.stroke();
          ctx.fillStyle = "#fa3d38";
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(m.x, 110, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fff8f0";
          ctx.font = "900 18px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("!", m.x, 116);
          ctx.restore();
        } else {
          drawMeteor(ctx, m.x, m.y, m.r, Math.PI * 0.45, api.time);
        }
      }

      const mood = api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "panic");
      drawBeanDino(ctx, s.playerX, 395, {
        species: "stego",
        color: "#fbbf24",
        scale: 1.15,
        mood,
        time: api.time,
      });

      if (api.outcome === "fail") {
        drawExplosion(ctx, s.playerX, 395, 110, Math.min(1, api.resultTime * 2.5));
      }
    },
  });
})();
