// Micro-jeux 21 à 24 pour Dino Ways — Nouveaux défis Armageddon
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 21. Abri Tempête ! (Courir dans la grotte avant l'éclair de la tempête)
  games.push({
    id: "storm_shelter",
    title: "Abri Tempête",
    verb: "FILE DANS LA GROTTE !",
    hint: "↔️ GLISSE VERS L'ABRI",
    how: "Glisse le dino (ou flèches ◀️ ▶️) dans la grotte de basalte avant que l'éclair ne frappe !",
    duration: 4.6,
    defaultWin: false,
    bg: ["#191724", "#5c3034", "#24191c"],
    deathLine: "A préféré bronzer sous un orage volcanique plutôt que d'entrer dans la grotte.",
    init() {
      const slots = [115, 300, 485];
      const caveIdx = Math.floor(Math.random() * 3);
      const other = [0, 1, 2].filter((i) => i !== caveIdx);
      const dinoIdx = other[Math.floor(Math.random() * other.length)];
      return {
        caveX: slots[caveIdx],
        dinoX: slots[dinoIdx],
        charge: 0,
        strikeDelay: 2.75,
        safeHold: 0,
        struck: false,
      };
    },
    update(dt, s, input, api) {
      if (input.down) {
        s.dinoX += (input.x - s.dinoX) * Math.min(1, dt * 14);
      }
      if (input.keys.left) s.dinoX -= 420 * dt;
      if (input.keys.right) s.dinoX += 420 * dt;
      s.dinoX = Math.max(60, Math.min(540, s.dinoX));

      const inCave = Math.abs(s.dinoX - s.caveX) < 52;
      if (inCave) s.safeHold += dt;
      else s.safeHold = 0;

      s.charge += dt;
      const triggerNow = s.charge >= s.strikeDelay || (inCave && s.safeHold >= 0.65 && s.charge >= 1.85);
      if (!s.struck && triggerNow) {
        s.struck = true;
        api.audio.playThunder();
        api.shake(15);
        if (inCave) {
          api.win("À l'abri de l'orage !");
        } else {
          api.fail("ZAP ! Foudroyé hors de la grotte !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawLightning, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#191724", "#5c3034", "#24191c", 445, {
        time: api.time,
        ashRain: true,
        wind: 1.4,
      });

      // Nuages d'orage en haut
      const chargeFrac = Math.min(1, s.charge / s.strikeDelay);
      ctx.fillStyle = chargeFrac > 0.7 ? "#3f2027" : "#272130";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      for (const cx of [140, 290, 445]) {
        ctx.beginPath();
        ctx.arc(cx, 128, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Grotte abri de basalte
      ctx.fillStyle = "#452923";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(s.caveX - 64, 326, 128, 124, [48, 48, 6, 6]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#140b0c";
      ctx.beginPath();
      ctx.roundRect(s.caveX - 44, 348, 88, 100, [36, 36, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Panneau ABRI
      drawSpeechBubble(ctx, s.caveX, 304, "ABRI", "#4ade80", OUTLINE);

      // Dino
      const mood = api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic");
      drawBeanDino(ctx, s.dinoX, 396, {
        species: "triceratops",
        color: "#38bdf8",
        scale: 1.05,
        mood,
        time: api.time,
      });

      // Éclairs de charge puis éclair massif
      if (s.struck) {
        for (const lx of [105, 225, 375, 495]) {
          drawLightning(ctx, lx, 145, lx + (lx === s.dinoX ? 0 : 12), 445, lx + Math.floor(api.time * 20), "#ffc73d");
        }
        if (api.outcome === "fail") {
          drawLightning(ctx, s.dinoX, 140, s.dinoX, 395, 99, "#fde047");
        }
      } else if (chargeFrac > 0.65) {
        drawSpeechBubble(ctx, 300, 200, "⚡ ÉCLAIR IMMINENT !", "#ffc73d");
      }

      if (api.outcome === "win") drawSpeechBubble(ctx, s.caveX, 240, "AU SEC ! ⚡", "#dcfce7");
    },
  });

  // 22. Tornade de Feu ! (Tirer vers le bas / tapoter pour s'ancrer au rocher)
  games.push({
    id: "tornado_cling",
    title: "Tornade de Feu",
    verb: "CRAMPONNE-TOI EN BAS !",
    hint: "⬇️ GLISSE BAS OU TAPOTE",
    how: "Glisse vers le bas ou tapote vite (↓ / Espace) pour descendre sur le rocher !",
    duration: 5.0,
    defaultWin: false,
    bg: ["#211116", "#9a3412", "#261614"],
    deathLine: "A découvert la force centrifuge d'une tornade de cendres à 300 km/h.",
    init() {
      return {
        dinoY: 285,
        age: 0,
      };
    },
    update(dt, s, input, api) {
      s.age += dt;
      const pull = 34 + Math.min(1, s.age / 1.0) * 52;
      s.dinoY -= pull * dt;

      if (input.swipeDown || input.justDown || input.justKeys.down || input.justKeys.action) {
        s.dinoY += input.swipeDown ? 44 : 28;
        api.audio.playSwish();
      }
      if (input.down && input.dy > 4) {
        s.dinoY += input.dy * 0.65;
      }
      if (input.keys.down) {
        s.dinoY += 165 * dt;
      }

      if (s.dinoY <= 145) {
        api.audio.playBoom();
        api.shake(14);
        api.fail("ASPIRÉ dans la tornade !");
        return;
      }
      if (s.dinoY >= 415) {
        api.audio.playBoing();
        api.win("Ancré sur le rocher !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawTornado, drawBeanDino, drawRock, drawSpeechBubble } = api.art;
      drawBackground(ctx, api.W, api.H, "#211116", "#9a3412", "#261614", 460, {
        time: api.time,
        ashRain: true,
        wind: -1.6,
      });

      drawTornado(ctx, 300, 445, 320, 145, api.time);

      // Rocher refuge d'ancrage en bas
      drawRock(ctx, 300, 462, 56, 0.2, false);
      drawRock(ctx, 250, 470, 34, -0.3, false);
      drawRock(ctx, 350, 470, 34, 0.4, false);

      // Dino aspiré
      const spinAngle = api.outcome === "win" ? 0 : Math.sin(api.time * 12) * 0.22;
      drawBeanDino(ctx, 300 + (api.outcome === "win" ? 0 : Math.sin(api.time * 9) * 16), s.dinoY, {
        species: "stego",
        color: "#fbbf24",
        scale: 1.05,
        angle: spinAngle,
        mood: api.outcome === "fail" ? "dizzy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
        noShadow: true,
      });

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 260, "BIEN ACCROCHÉ ! 🪨", "#dcfce7");
    },
  });

  // 23. Ondes Sismiques ! (Sauter par-dessus les fissures de magma)
  games.push({
    id: "earthquake_jump",
    title: "Ondes Sismiques",
    verb: "SAUTE PAR-DESSUS LES FAILLES !",
    hint: "👆 TAPOTE POUR SAUTER",
    how: "Tapote (ou Espace / ↑) pour sauter par-dessus les ondes sismiques !",
    duration: 5.0,
    defaultWin: true,
    bg: ["#241117", "#9a2c17", "#261614"],
    deathLine: "A tenté de stopper une faille sismique avec ses petits orteils.",
    init() {
      return {
        dinoY: 400,
        vy: 0,
        waves: [{ x: 640 }, { x: 960 }, { x: 1280 }],
      };
    },
    update(dt, s, input, api) {
      if ((input.justDown || input.justKeys.up || input.justKeys.action) && s.dinoY >= 395) {
        s.vy = -530;
        api.audio.playBoing();
      }
      s.vy += 1280 * dt;
      s.dinoY = Math.min(400, s.dinoY + s.vy * dt);
      if (s.dinoY >= 400) s.vy = 0;

      for (const w of s.waves) {
        w.x -= 305 * dt;
        if (Math.abs(w.x - 165) < 32 && s.dinoY > 348) {
          api.audio.playThunder();
          api.shake(15);
          api.fail("SECOUÉ par l'onde sismique !");
          return;
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      const tremor = api.outcome === "playing" ? Math.sin(api.time * 36) * 2.5 : 0;
      ctx.save();
      ctx.translate(0, tremor);
      drawBackground(ctx, api.W, api.H, "#241117", "#9a2c17", "#261614", 448, {
        time: api.time,
      });

      // Ondes / geysers sismiques qui avancent
      for (const w of s.waves) {
        if (w.x < -60 || w.x > 660) continue;
        ctx.save();
        ctx.translate(w.x, 448);
        ctx.fillStyle = "#ff6a2b";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.lineTo(-14, -56);
        ctx.lineTo(0, -34);
        ctx.lineTo(14, -64);
        ctx.lineTo(28, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffc73d";
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(0, -36);
        ctx.lineTo(14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      drawBeanDino(ctx, 165, s.dinoY, {
        species: "raptor",
        color: "#4ade80",
        scale: 1.15,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
        noShadow: s.dinoY < 395,
      });

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 210, "AGILE ! 🦘", "#dcfce7");
      ctx.restore();
    },
  });

  // 24. Brise l'Astéroïde ! (Tapoter vite pour fissurer l'astéroïde géant avant l'impact)
  games.push({
    id: "asteroid_shatter",
    title: "Brise l'Astéroïde",
    verb: "EXPLOSE L'ASTÉROÏDE !",
    hint: "👆 TAPOTE VITE !",
    how: "Tapote vite (ou Espace) 10 fois pour fissurer et pulvériser l'astéroïde !",
    duration: 4.8,
    defaultWin: false,
    bg: ["#1b1122", "#b8381d", "#2b1715"],
    deathLine: "N'a pas tapoté assez fort contre le caillou qui a éteint les dinosaures.",
    init() {
      return {
        hp: 10,
        maxHp: 10,
        ay: 145,
        hitFlash: 0,
      };
    },
    update(dt, s, input, api) {
      s.ay += 44 * dt;
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 5);

      if (input.justDown || input.justKeys.action) {
        s.hp -= 1;
        s.ay = Math.max(115, s.ay - 9);
        s.hitFlash = 1;
        api.audio.playCrack();
        api.shake(5);
        if (s.hp <= 0) {
          s.hp = 0;
          api.audio.playBoom();
          api.shake(14);
          api.win("Astéroïde pulvérisé !");
          return;
        }
      }

      if (s.ay >= 345) {
        api.audio.playBoom();
        api.shake(18);
        api.fail("BOUM ! Extinction immédiate !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawMeteor, drawExplosion, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1b1122", "#b8381d", "#2b1715", 455, {
        time: api.time,
      });

      // Petits dinos terrifiés en bas
      const mood = api.outcome === "win" ? "cool" : (api.outcome === "fail" ? "dead" : "panic");
      drawBeanDino(ctx, 215, 405, { species: "trex", color: "#4ade80", scale: 0.95, mood, time: api.time });
      drawBeanDino(ctx, 385, 405, { species: "para", color: "#fb923c", scale: 0.95, flipX: true, mood, time: api.time + 1 });

      if (s.hp > 0) {
        const sc = s.hitFlash > 0 ? 92 : 84;
        drawMeteor(ctx, 300, s.ay, sc, Math.PI * 0.5, api.time);

        // Craquelures lumineuses selon les dégâts
        const dmg = s.maxHp - s.hp;
        if (dmg > 0) {
          ctx.save();
          ctx.translate(300, s.ay);
          ctx.strokeStyle = "#ffc73d";
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          for (let i = 0; i < dmg; i++) {
            const a = (i / s.maxHp) * Math.PI * 2 + 0.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
            ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58);
            ctx.stroke();
          }
          ctx.restore();
        }
        drawSpeechBubble(ctx, 300, s.ay + 102, `💥 ${s.hp} COUPS`, "#ffc73d");
      } else {
        drawExplosion(ctx, 300, s.ay, 170, Math.min(1, api.resultTime * 2.4));
        drawSpeechBubble(ctx, 300, 220, "PULVÉRISÉ ! 💥", "#dcfce7");
      }
    },
  });
})();
