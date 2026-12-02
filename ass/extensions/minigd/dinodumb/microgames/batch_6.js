// Micro-jeux 25 à 28 pour Dino Ways — Nouveaux défis Armageddon
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 25. Geysers de Magma ! (Se placer sur la dalle sûre entre 2 éruptions)
  games.push({
    id: "lava_geyser",
    title: "Geysers de Magma",
    verb: "ÉVITE LES GEYSERS !",
    hint: "↔️ PLACE-TOI SUR UNE DALLE SÛRE",
    how: "Glisse le dino (ou flèches ◀️ ▶️) hors des bouches de lave qui bouillonnent !",
    duration: 5.2,
    defaultWin: true,
    bg: ["#211514", "#853816", "#2e1b15"],
    deathLine: "S'est assis juste au-dessus d'un geyser prêt à exploser.",
    init() {
      const vents = [120, 240, 360, 480];
      const pickActive = (excludeIdx) => {
        const indices = [0, 1, 2, 3].filter((i) => i !== excludeIdx);
        // 2 ou 3 geysers actifs (toujours au moins 1 sûr)
        indices.sort(() => Math.random() - 0.5);
        return indices.slice(0, 2 + Math.floor(Math.random() * 2));
      };
      const startSlot = Math.floor(Math.random() * 4);
      const safe1 = (startSlot + 1 + Math.floor(Math.random() * 3)) % 4;
      const safe2 = (safe1 + 1 + Math.floor(Math.random() * 3)) % 4;
      return {
        vents,
        playerX: vents[startSlot],
        wave1Active: pickActive(safe1),
        wave2Active: pickActive(safe2),
        timer: 0,
      };
    },
    update(dt, s, input, api) {
      if (input.down) {
        s.playerX += (input.x - s.playerX) * Math.min(1, dt * 15);
      }
      if (input.keys.left) s.playerX -= 420 * dt;
      if (input.keys.right) s.playerX += 420 * dt;
      s.playerX = Math.max(70, Math.min(530, s.playerX));

      s.timer += dt;
      let activeList = [];
      let erupting = false;
      if (s.timer < 2.15) {
        activeList = s.wave1Active;
        erupting = s.timer >= 1.45;
      } else if (s.timer < 4.35) {
        activeList = s.wave2Active;
        erupting = s.timer >= 3.60;
      }

      if (erupting) {
        for (const idx of activeList) {
          if (Math.abs(s.playerX - s.vents[idx]) < 50) {
            api.audio.playBoom();
            api.shake(14);
            api.fail("RÔTI par un geyser de lave !");
            return;
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#211514", "#853816", "#2e1b15", 450, {
        time: api.time,
      });

      const activeList = s.timer < 2.15 ? s.wave1Active : (s.timer < 4.35 ? s.wave2Active : []);
      const erupting = (s.timer >= 1.45 && s.timer < 2.15) || (s.timer >= 3.60 && s.timer < 4.35);

      for (let i = 0; i < s.vents.length; i++) {
        const vx = s.vents[i];
        const isDanger = activeList.includes(i);

        // Bouche volcanique au sol
        ctx.fillStyle = isDanger ? "#5c1d18" : "#3d2622";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(vx, 452, 46, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isDanger) {
          ctx.fillStyle = "#ff6a2b";
          ctx.beginPath();
          ctx.ellipse(vx, 452, 32, 9, 0, 0, Math.PI * 2);
          ctx.fill();

          if (erupting) {
            // Colonne de lave
            const grad = ctx.createLinearGradient(vx - 32, 0, vx + 32, 0);
            grad.addColorStop(0, "#ea580c");
            grad.addColorStop(0.5, "#ffc73d");
            grad.addColorStop(1, "#ea580c");
            ctx.fillStyle = grad;
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(vx - 34, 150, 68, 304, 24);
            ctx.fill();
            ctx.stroke();
          } else {
            drawSpeechBubble(ctx, vx, 320 + Math.sin(api.time * 12 + i) * 5, "⚠️ !", "#ffc73d");
          }
        }
      }

      drawBeanDino(ctx, s.playerX, 398, {
        species: "ankylo",
        color: "#4ade80",
        scale: 1.05,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 210, "PAS UNE ÉGRATIGNURE ! 🌋", "#dcfce7");
    },
  });

  // 26. Ferme le Bunker ! (Glisser vers le bas / tapoter pour fermer la porte blindée)
  games.push({
    id: "bunker_door",
    title: "Ferme le Bunker",
    verb: "FERME LE BUNKER !",
    hint: "⬇️ GLISSE BAS OU TAPOTE",
    how: "Glisse vers le bas ou tapote vite (↓ / Espace) pour fermer la porte avant la vague !",
    duration: 4.6,
    defaultWin: false,
    bg: ["#1f1116", "#9a3412", "#261614"],
    deathLine: "A oublié de baisser la porte du bunker devant l'onde de choc.",
    init() {
      return {
        progress: 0.12,
      };
    },
    update(dt, s, input, api) {
      s.progress = Math.max(0.05, s.progress - 0.08 * dt);

      if (input.swipeDown) {
        s.progress += 0.24;
        api.audio.playCrack();
      }
      if (input.justDown || input.justKeys.down || input.justKeys.action) {
        s.progress += 0.14;
        api.audio.playCrack();
      }
      if (input.down && input.dy > 3) {
        s.progress += input.dy * 0.0045;
      }
      if (input.keys.down) {
        s.progress += 0.52 * dt;
      }

      if (s.progress >= 1) {
        s.progress = 1;
        api.audio.playBoom();
        api.shake(10);
        api.win("Bunker verrouillé !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1f1116", "#9a3412", "#261614", 460, {
        time: api.time,
        meteorSky: true,
      });

      // Cadre d'entrée du bunker
      ctx.fillStyle = "#3d2622";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(140, 170, 320, 295, 22);
      ctx.fill();
      ctx.stroke();

      // Ouverture intérieure
      ctx.fillStyle = "#160c0d";
      ctx.beginPath();
      ctx.roundRect(176, 206, 248, 256, 12);
      ctx.fill();
      ctx.stroke();

      // Dinos blottis à l'intérieur
      const mood = api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic");
      drawBeanDino(ctx, 250, 408, { species: "trex", color: "#4ade80", scale: 0.9, mood, time: api.time });
      drawBeanDino(ctx, 348, 408, { species: "triceratops", color: "#38bdf8", scale: 0.9, flipX: true, mood, time: api.time + 0.7 });

      // Lourde herse de pierre qui descend
      const doorH = Math.round(256 * Math.min(1, s.progress));
      ctx.save();
      ctx.fillStyle = "#5c4038";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(176, 206, 248, doorH, 8);
      ctx.fill();
      ctx.stroke();

      // Bandes d'avertissement jaune/orange sur la porte
      if (doorH > 26) {
        ctx.fillStyle = "#ffc73d";
        ctx.fillRect(184, 206 + doorH - 18, 232, 10);
      }
      ctx.restore();

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 145, "EN SÉCURITÉ ! 🛡️", "#dcfce7");
    },
  });

  // 27. Surf sur le Magma ! (Changer de couloir sur une rivière de lave)
  games.push({
    id: "lava_raft",
    title: "Surf sur Magma",
    verb: "ESQUIVE LES ROCHERS !",
    hint: "↕️ GLISSE HAUT / BAS",
    how: "Glisse haut/bas (ou flèches ⬆️ ⬇️) entre les 3 couloirs pour éviter les rochers !",
    duration: 5.0,
    defaultWin: true,
    bg: ["#241117", "#9a2c17", "#7c1d12"],
    deathLine: "A pris un rocher d'obsidienne à pleine vitesse sur sa planche de surf.",
    init() {
      return {
        lane: 1,
        playerY: 325,
        obstacles: [],
        spawnTimer: 1.0,
      };
    },
    update(dt, s, input, api) {
      const lanes = [215, 325, 435];
      if (input.down) {
        s.lane = input.y < 270 ? 0 : (input.y > 380 ? 2 : 1);
      }
      if (input.justKeys.up) s.lane = Math.max(0, s.lane - 1);
      if (input.justKeys.down) s.lane = Math.min(2, s.lane + 1);

      s.playerY += (lanes[s.lane] - s.playerY) * Math.min(1, dt * 16);

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && api.duration - api.elapsed > 0.9) {
        s.spawnTimer = 0.92;
        const freeLane = Math.floor(Math.random() * 3);
        const blocked = [0, 1, 2].filter((l) => l !== freeLane);
        const count = Math.random() < 0.55 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          s.obstacles.push({
            x: 640 + i * 24,
            lane: blocked[i],
            rot: Math.random() * Math.PI,
          });
        }
      }

      for (const ob of s.obstacles) {
        ob.x -= 315 * dt;
        ob.rot -= 2.2 * dt;
        const oy = lanes[ob.lane];
        if (Math.abs(ob.x - 140) < 38 && Math.abs(oy - s.playerY) < 34) {
          api.audio.playBoom();
          api.shake(14);
          api.fail("CRASH sur un rocher !");
          return;
        }
      }
      s.obstacles = s.obstacles.filter((ob) => ob.x > -60);
    },
    draw(ctx, s, api) {
      const { drawBackground, drawLavaSurface, drawRock, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#241117", "#9a2c17", "#3d1e14", 160, {
        time: api.time,
        lavaCracks: false,
      });
      drawLavaSurface(ctx, api.W, api.H, 160, api.time);

      // Lignes de couloirs subtiles
      ctx.save();
      ctx.strokeStyle = "rgba(255, 248, 240, 0.22)";
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 16]);
      for (const ly of [270, 380]) {
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(api.W, ly);
        ctx.stroke();
      }
      ctx.restore();

      // Planche d'obsidienne
      ctx.save();
      ctx.translate(140, s.playerY + 34);
      ctx.fillStyle = "#33201d";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Dino surfeur
      drawBeanDino(ctx, 140, s.playerY - 12, {
        species: "raptor",
        color: "#38bdf8",
        scale: 0.9,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
        noShadow: true,
      });

      const lanes = [215, 325, 435];
      for (const ob of s.obstacles) {
        drawRock(ctx, ob.x, lanes[ob.lane], 32, ob.rot, true);
      }

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 130, "SURFEUR PRO ! 🏄", "#dcfce7");
    },
  });

  // 28. Bouclier Basalte ! (Orienter le bouclier pour parer 4 éclats d'astéroïde)
  games.push({
    id: "meteor_shield",
    title: "Bouclier Basalte",
    verb: "PARE LES 4 ÉCLATS !",
    hint: "🛡️ ORIENTE LE BOUCLIER",
    how: "Glisse ou déplace le pointeur (ou ◀️ ▶️) pour orienter le bouclier vers les éclats !",
    duration: 5.4,
    defaultWin: false,
    bg: ["#1c1122", "#8a2c17", "#261614"],
    deathLine: "A tenu le bouclier à gauche pendant que l'éclat tombait à droite.",
    init() {
      return {
        shieldAngle: -Math.PI * 0.5,
        blocked: 0,
        spawnTimer: 0.35,
        spawned: 0,
        shards: [],
        sparks: [],
      };
    },
    update(dt, s, input, api) {
      if (input.down || Math.abs(input.dx) > 0.5 || Math.abs(input.dy) > 0.5) {
        const ang = Math.atan2(input.y - 385, input.x - 300);
        if (ang <= 0.15 && ang >= -Math.PI - 0.15) {
          s.shieldAngle = Math.max(-Math.PI + 0.14, Math.min(-0.14, ang));
        }
      }
      if (input.keys.left) s.shieldAngle -= 3.4 * dt;
      if (input.keys.right) s.shieldAngle += 3.4 * dt;
      s.shieldAngle = Math.max(-Math.PI + 0.14, Math.min(-0.14, s.shieldAngle));

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.spawned < 4) {
        s.spawnTimer = 0.95;
        s.spawned += 1;
        const ang = -Math.PI * (0.18 + Math.random() * 0.64);
        s.shards.push({
          angle: ang,
          dist: 295,
          warn: 0.42,
        });
      }

      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        if (sh.warn > 0) {
          sh.warn -= dt;
          continue;
        }
        sh.dist -= 195 * dt;
        if (sh.dist <= 86 && sh.dist >= 48) {
          if (Math.abs(sh.angle - s.shieldAngle) <= 0.58) {
            s.blocked += 1;
            const sx = 300 + Math.cos(sh.angle) * 78;
            const sy = 385 + Math.sin(sh.angle) * 78;
            for (let k = 0; k < 6; k++) {
              s.sparks.push({
                x: sx,
                y: sy,
                vx: (Math.random() - 0.5) * 240,
                vy: (Math.random() - 0.5) * 240,
                life: 0.4,
              });
            }
            s.shards.splice(i, 1);
            api.audio.playBoing();
            api.shake(5);
            if (s.blocked >= 4) {
              api.win("Bouclier impénétrable !");
              return;
            }
            continue;
          }
        }
        if (sh.dist < 36) {
          api.audio.playBoom();
          api.shake(15);
          api.fail("BOUM ! Éclat en plein crâne !");
          return;
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawMeteor, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1c1122", "#8a2c17", "#261614", 448, {
        time: api.time,
        meteorSky: true,
      });

      // Dino protégé au centre
      drawBeanDino(ctx, 300, 396, {
        species: "triceratops",
        color: "#4ade80",
        scale: 1.05,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
      });

      // Arc bouclier en basalte
      ctx.save();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(300, 385, 78, s.shieldAngle - 0.45, s.shieldAngle + 0.45);
      ctx.stroke();

      ctx.strokeStyle = "#ffc73d";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(300, 385, 78, s.shieldAngle - 0.43, s.shieldAngle + 0.43);
      ctx.stroke();
      ctx.restore();

      // Éclats d'astéroïde
      for (const sh of s.shards) {
        const sx = 300 + Math.cos(sh.angle) * sh.dist;
        const sy = 385 + Math.sin(sh.angle) * sh.dist;
        if (sh.warn > 0) {
          ctx.save();
          ctx.strokeStyle = "#ffc73d";
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(300, 385);
          ctx.stroke();
          ctx.restore();
        }
        drawMeteor(ctx, sx, sy, 20, sh.angle + Math.PI, api.time);
      }

      // Étincelles de parade
      for (const sp of s.sparks) {
        ctx.fillStyle = "#ffc73d";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      drawSpeechBubble(ctx, 300, 125, `🛡️ ${s.blocked} / 4`, "#fff1dc");
    },
  });
})();
