// Micro-jeux 11 à 15 pour Dino Ways to Die
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 11. Sauve les Œufs ! (Attraper 4 œufs qui tombent)
  games.push({
    id: "egg_catch",
    title: "Chute d'Œufs",
    verb: "ATTRAPE LES ŒUFS !",
    hint: "↔️ DÉPLACE LE NID",
    how: "Glisse le doigt / souris (ou flèches ◀️ ▶️) pour attraper les 4 œufs.",
    duration: 5.4,
    defaultWin: false,
    bg: ["#bae6fd", "#fef9c3", "#86efac"],
    deathLine: "A fait la plus grosse omelette du Jurassique.",
    init() {
      return {
        nestX: 300,
        eggs: [{ x: 180 + Math.random() * 240, y: 80, vy: 220 }],
        caught: 0,
        spawnTimer: 0.9,
      };
    },
    update(dt, s, input, api) {
      if (input.down) s.nestX += (input.x - s.nestX) * Math.min(1, dt * 16);
      if (input.keys.left) s.nestX -= 420 * dt;
      if (input.keys.right) s.nestX += 420 * dt;
      s.nestX = Math.max(70, Math.min(530, s.nestX));

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.caught + s.eggs.length < 4) {
        s.spawnTimer = 0.85;
        s.eggs.push({ x: 85 + Math.random() * 430, y: 70, vy: 235 });
      }

      for (let i = s.eggs.length - 1; i >= 0; i--) {
        const e = s.eggs[i];
        e.y += e.vy * dt;
        if (e.y >= 395 && e.y <= 435 && Math.abs(e.x - s.nestX) < 62) {
          s.eggs.splice(i, 1);
          s.caught += 1;
          api.audio.playPop();
          if (s.caught >= 4) {
            api.win("Tous les œufs sauvés !");
            return;
          }
        } else if (e.y > 460) {
          api.audio.playSplash();
          api.shake(10);
          api.fail("SPLAT ! Omelette préhistorique !");
          return;
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#bae6fd", "#fef9c3", "#4ade80", 455);

      // Maman dino derrière le nid
      drawBeanDino(ctx, s.nestX, 385, {
        species: "para",
        color: "#f472b6",
        scale: 1.0,
        mood: api.outcome === "fail" ? "panic" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
      });

      // Nid
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(s.nestX, 420, 62, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Œufs qui tombent
      for (const e of s.eggs) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.fillStyle = "#fef3c7";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(-5, -6, 5, 0, Math.PI * 2);
        ctx.arc(6, 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawSpeechBubble(ctx, 300, 120, `🥚 ${s.caught} / 4`, "#ffffff");
    },
  });

  // 12. Vol de Ptérodactyle (Flap entre les rochers)
  games.push({
    id: "pterodactyl_flap",
    title: "Vol Ptéro",
    verb: "VOLE ENTRE LES ROCHES !",
    hint: "👆 TAPOTE POUR BATTRE DES AILES",
    how: "Tapote (ou Espace / ↑) pour battre des ailes et passer entre les roches.",
    duration: 5.2,
    defaultWin: false,
    bg: ["#93c5fd", "#fed7aa", "#78716c"],
    deathLine: "A oublié de regarder devant en battant des ailes.",
    init() {
      return {
        px: 130,
        py: 290,
        vy: -120,
        scrollX: 0,
        pillars: [
          { x: 380, gapY: 270, gapH: 155 },
          { x: 610, gapY: 320, gapH: 155 },
        ],
      };
    },
    update(dt, s, input, api) {
      if (input.justDown || input.justKeys.action || input.justKeys.up) {
        s.vy = -310;
        api.audio.playSwish();
      }
      s.vy += 680 * dt;
      s.py += s.vy * dt;
      s.scrollX += 155 * dt;

      if (s.py < 85 || s.py > 460) {
        api.audio.playBoom();
        api.shake(12);
        api.fail("PAF ! Crash de ptérodactyle !");
        return;
      }

      for (const p of s.pillars) {
        const sx = p.x - s.scrollX + 130;
        if (Math.abs(s.px - sx) < 38) {
          if (s.py < p.gapY - p.gapH * 0.5 + 18 || s.py > p.gapY + p.gapH * 0.5 - 18) {
            api.audio.playBoom();
            api.shake(12);
            api.fail("AÏE ! En plein rocher !");
            return;
          }
        }
      }

      if (s.scrollX >= 680) {
        api.win("Atterrissage parfait !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#93c5fd", "#fed7aa", "#78716c", 475);

      for (const p of s.pillars) {
        const sx = p.x - s.scrollX + 130;
        ctx.fillStyle = "#57534e";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4;
        // Rocher haut
        const topH = p.gapY - p.gapH * 0.5;
        ctx.beginPath();
        ctx.roundRect(sx - 28, 0, 56, topH, 12);
        ctx.fill();
        ctx.stroke();
        // Rocher bas
        const botY = p.gapY + p.gapH * 0.5;
        ctx.beginPath();
        ctx.roundRect(sx - 28, botY, 56, 475 - botY, 12);
        ctx.fill();
        ctx.stroke();
      }

      drawBeanDino(ctx, s.px, s.py, {
        species: "ptero",
        color: "#fb923c",
        scale: 0.9,
        mood: api.outcome === "fail" ? "dizzy" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
        noShadow: true,
      });
    },
  });

  // 13. Tri des Baies (Manger 3 bonnes baies, éviter les 2 pourries)
  games.push({
    id: "eat_rotten_fruit",
    title: "Baies Toxiques",
    verb: "MANGE LES 3 BONNES BAIES !",
    hint: "🍓 TAPOTE LES ROUGES",
    how: "Tapote uniquement les 3 baies rouges (évite les vertes avec des mouches).",
    duration: 4.8,
    defaultWin: false,
    bg: ["#bbf7d0", "#fef08a", "#4ade80"],
    deathLine: "N'a pas écouté les mouches autour de la baie moisie.",
    init() {
      const slots = [120, 210, 300, 390, 480].sort(() => Math.random() - 0.5);
      const items = [
        { x: slots[0], y: 315, rotten: false, eaten: false },
        { x: slots[1], y: 270, rotten: false, eaten: false },
        { x: slots[2], y: 315, rotten: false, eaten: false },
        { x: slots[3], y: 275, rotten: true, eaten: false },
        { x: slots[4], y: 315, rotten: true, eaten: false },
      ];
      return { items, goodEaten: 0 };
    },
    update(dt, s, input, api) {
      if (input.justDown || input.justKeys.action) {
        let hit = null;
        if (input.justKeys.action) {
          hit = s.items.find((it) => !it.eaten && !it.rotten);
        } else {
          for (const it of s.items) {
            if (!it.eaten && Math.hypot(input.x - it.x, input.y - it.y) <= 44) {
              hit = it;
              break;
            }
          }
        }
        if (hit) {
          hit.eaten = true;
          if (hit.rotten) {
            api.audio.playZap();
            api.shake(12);
            api.fail("BEURK ! Baie toxique !");
            return;
          }
          s.goodEaten += 1;
          api.audio.playPop();
          if (s.goodEaten >= 3) {
            api.win("Miam, plein de vitamines !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#bbf7d0", "#fef08a", "#22c55e", 455);

      drawBeanDino(ctx, 300, 405, {
        species: "bronto",
        color: "#4ade80",
        scale: 1.05,
        mood: api.outcome === "fail" ? "dizzy" : (api.outcome === "win" ? "happy" : "chomp"),
        time: api.time,
      });

      for (const it of s.items) {
        if (it.eaten) continue;
        ctx.save();
        ctx.translate(it.x, it.y + Math.sin(api.time * 5 + it.x) * 4);
        ctx.fillStyle = it.rotten ? "#84cc16" : "#ef4444";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Feuille
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.ellipse(4, -26, 10, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (it.rotten) {
          // Mouches qui tournent
          ctx.fillStyle = OUTLINE;
          for (let f = 0; f < 2; f++) {
            const fx = Math.cos(api.time * 9 + f * 3) * 28;
            const fy = -22 + Math.sin(api.time * 11 + f * 3) * 10;
            ctx.beginPath();
            ctx.arc(fx, fy, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 210, "DÉLICIEUX ! 🍓", "#dcfce7");
    },
  });

  // 14. Sables Mouvants (Tirer vers le haut / tapoter pour sortir)
  games.push({
    id: "quicksand_pull",
    title: "Fosse de Goudron",
    verb: "TIRE VERS LE HAUT !",
    hint: "⬆️ GLISSE HAUT OU TAPOTE",
    how: "Glisse vers le haut ou tapote vite (Espace / ↑) pour sortir du goudron.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#fde68a", "#fed7aa", "#78350f"],
    deathLine: "A voulu tester la flottabilité du goudron préhistorique.",
    init() {
      return {
        sinkY: 365,
      };
    },
    update(dt, s, input, api) {
      s.sinkY += 46 * dt;
      if (input.swipeUp || input.justDown || input.justKeys.up || input.justKeys.action) {
        s.sinkY -= input.swipeUp ? 42 : 28;
        api.audio.playBoing();
      }
      if (input.down && input.dy < -6) {
        s.sinkY += input.dy * 0.55;
      }
      if (s.sinkY >= 468) {
        api.audio.playSplash();
        api.fail("GLOUP ! Englouti par le goudron !");
        return;
      }
      if (s.sinkY <= 255) {
        api.win("Sorti de la fosse !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#fde68a", "#fdba74", "#92400e", 415);

      // Fosse de goudron
      ctx.fillStyle = "#1c1917";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(300, 430, 175, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clipping au-dessus du goudron
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, api.W, 432);
      ctx.clip();
      drawBeanDino(ctx, 300, s.sinkY, {
        species: "triceratops",
        color: "#38bdf8",
        scale: 1.25,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
        noShadow: true,
      });
      ctx.restore();

      // Bord avant du goudron
      ctx.fillStyle = "#292524";
      ctx.beginPath();
      ctx.ellipse(300, 442, 165, 24, 0, 0, Math.PI);
      ctx.fill();

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 195, "OUF ! 😅", "#dcfce7");
    },
  });

  // 15. Retiens l'Éternuement (Maintenir le doigt sur le nez)
  games.push({
    id: "sneeze_volcano",
    title: "Atchoum Mortel",
    verb: "PINCE SON NEZ !",
    hint: "👇 MAINTIENS SUR LE NEZ",
    how: "Maintiens le doigt sur la cible du nez qui bouge (ou maintiens Espace).",
    duration: 4.3,
    defaultWin: true,
    bg: ["#e0e7ff", "#ddd6fe", "#86efac"],
    deathLine: "A éternué si fort qu'il a réveillé le T-Rex voisin.",
    init() {
      return {
        noseX: 255,
        noseY: 290,
        tickle: 0,
      };
    },
    update(dt, s, input, api) {
      s.noseX = 240 + Math.sin(api.time * 2.5) * 40;
      s.noseY = 275 + Math.cos(api.time * 3.1) * 18;

      const holdingNose = (input.down && Math.hypot(input.x - s.noseX, input.y - s.noseY) < 95) || input.keys.action;
      if (holdingNose) {
        s.tickle = Math.max(0, s.tickle - 1.4 * dt);
      } else {
        s.tickle += 1.05 * dt;
      }

      if (s.tickle >= 1) {
        api.audio.playBoom();
        api.shake(18);
        api.fail("ATCHOUM ! Le T-Rex s'est réveillé !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#e0e7ff", "#ddd6fe", "#4ade80", 450);

      // T-Rex endormi au fond
      drawBeanDino(ctx, 480, 395, {
        species: "trex",
        color: "#ef4444",
        scale: 1.25,
        flipX: true,
        mood: api.outcome === "fail" ? "chomp" : "sneeze",
        time: api.time,
      });
      if (api.outcome !== "fail") {
        drawSpeechBubble(ctx, 475, 285, "Zzz...", "#ffffff");
      }

      // Dino qui a envie d'éternuer
      drawBeanDino(ctx, s.noseX - 15, s.noseY + 115, {
        species: "bronto",
        color: "#6ee7b7",
        scale: 1.2,
        mood: api.outcome === "win" ? "cool" : "sneeze",
        time: api.time,
      });

      // Cible nez
      ctx.save();
      ctx.strokeStyle = s.tickle > 0.55 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.noseX + 20, s.noseY - 40, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (api.outcome === "fail") {
        drawSpeechBubble(ctx, 250, 180, "ATCHOOUM ! 💥", "#fee2e2");
      } else if (api.outcome === "win") {
        drawSpeechBubble(ctx, 250, 180, "CHUT ! 🤫", "#dcfce7");
      }
    },
  });
})();
