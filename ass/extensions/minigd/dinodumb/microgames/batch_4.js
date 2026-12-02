// Micro-jeux 16 à 20 pour Dino Ways — Ambiance Caldeira & Armageddon
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 16. Baseball Armageddon (Renvoyer l'astéroïde au bon timing)
  games.push({
    id: "meteor_bat",
    title: "Renvoie l'Astéroïde",
    verb: "FRAPPE DANS LA ZONE VERTE !",
    hint: "🏏 TAPOTE AU BON MOMENT",
    how: "Tapote (ou Espace) quand l'astéroïde arrive dans le cercle vert.",
    duration: 4.5,
    defaultWin: false,
    bg: ["#1c111a", "#9a3412", "#261614"],
    deathLine: "A frappé dans le vide devant un fragment d'astéroïde de 2 tonnes.",
    init() {
      return {
        mx: 560,
        my: 315,
        swung: false,
        batted: false,
      };
    },
    update(dt, s, input, api) {
      if (!s.batted) {
        s.mx -= 245 * dt;
        if (input.justDown || input.justKeys.action) {
          s.swung = true;
          if (s.mx >= 165 && s.mx <= 285) {
            s.batted = true;
            api.audio.playBoing();
            api.shake(10);
            api.win("HOME RUN COSMIQUE !");
            return;
          } else {
            api.audio.playSwish();
            api.fail("RATÉ ! Mauvais timing !");
            return;
          }
        }
        if (s.mx <= 125) {
          api.audio.playBoom();
          api.shake(16);
          api.fail("SPLASH ! Trop tard !");
        }
      } else {
        s.mx += 780 * dt;
        s.my -= 420 * dt;
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawMeteor, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1c111a", "#9a3412", "#261614", 445, {
        time: api.time,
        meteorSky: true,
      });

      // Zone verte sweet-spot bien visible
      ctx.fillStyle = "rgba(74, 222, 128, 0.30)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(225, 315, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Dino batteur
      drawBeanDino(ctx, 115, 390, {
        species: "ankylo",
        color: "#38bdf8",
        scale: 1.2,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
      });

      // Batte en os
      ctx.save();
      ctx.translate(145, 355);
      ctx.rotate(s.swung ? -0.9 : 0.65);
      ctx.fillStyle = "#fef9c3";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(0, -10, 74, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawMeteor(ctx, s.mx, s.my, 34, s.batted ? -0.6 : 0.1, api.time);

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 185, "HOME RUN ! ⚾", "#dcfce7");
    },
  });

  // 17. Débandade ! (Traverser sous les pattes des géants en fuite vers la grotte-abri)
  games.push({
    id: "dino_cross",
    title: "Débandade !",
    verb: "TRAVERSE SANS TE FAIRE ÉCRASER !",
    hint: "👆 TAPOTE POUR AVANCER",
    how: "Tapote (ou ↑ / Espace) pour avancer d'une voie quand la patte est levée.",
    duration: 5.2,
    defaultWin: false,
    bg: ["#2b1214", "#8c2d19", "#261614"],
    deathLine: "A découvert ce que ressent une crêpe pendant une panique jurassique.",
    init() {
      return {
        lane: 0, // 0=start, 1=lane1, 2=lane2, 3=safe
        stomp1: 0,
        stomp2: 1.3,
      };
    },
    update(dt, s, input, api) {
      s.stomp1 = (s.stomp1 + dt * 1.1) % 2;
      s.stomp2 = (s.stomp2 + dt * 1.25) % 2;
      const foot1Down = s.stomp1 > 1.35;
      const foot2Down = s.stomp2 > 1.35;

      if (input.justDown || input.justKeys.up || input.justKeys.action) {
        s.lane += 1;
        api.audio.playBoing();
      }

      if ((s.lane === 1 && foot1Down) || (s.lane === 2 && foot2Down)) {
        api.audio.playBoom();
        api.shake(14);
        api.fail("ÉCRASÉ comme une crêpe !");
        return;
      }

      if (s.lane >= 3) {
        api.win("À l'abri de la débandade !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#2b1214", "#8c2d19", "#261614", 240, {
        time: api.time,
      });

      // Zone refuge basalte / lumière verte en haut
      ctx.fillStyle = "#166534";
      ctx.fillRect(0, 180, api.W, 75);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.strokeRect(-4, 180, api.W + 8, 75);

      ctx.fillStyle = "#dcfce7";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ABRI DE BASALTE", 300, 206);

      const laneY = [465, 385, 305, 220];
      const py = laneY[Math.min(3, s.lane)];

      // Ombres + grosses pattes
      const drawFoot = (fx, fy, phase) => {
        const down = phase > 1.35;
        const height = down ? 0 : Math.sin((phase / 1.35) * Math.PI) * 145;
        ctx.fillStyle = "rgba(12, 6, 8, 0.45)";
        ctx.beginPath();
        ctx.ellipse(fx, fy + 16, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = phase > 1.0 && !down ? "#ff6a2b" : "#5c4038";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(fx - 42, fy - 140 - height, 84, 145, 20);
        ctx.fill();
        ctx.stroke();
      };

      drawBeanDino(ctx, 300, py - 24, {
        species: "raptor",
        color: "#38bdf8",
        scale: 0.78,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      drawFoot(300, 385, s.stomp1);
      drawFoot(300, 305, s.stomp2);

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 140, "BIEN SAUTÉ ! 🐾", "#dcfce7");
    },
  });

  // 18. Hiver d'Impact ! (Frotter pour briser le givre cendré après l'impact)
  games.push({
    id: "ice_melt",
    title: "Hiver d'Impact",
    verb: "FROTTE POUR DÉGELER !",
    hint: "↔️ FROTTE LA GLACE",
    how: "Frotte vite sur le bloc de givre cendré (ou tapote / Espace) pour libérer le dino.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#171624", "#593334", "#231d29"],
    deathLine: "Est devenu le plus beau glaçon de l'hiver nucléaire jurassique.",
    init() {
      return {
        ice: 100,
      };
    },
    update(dt, s, input, api) {
      if (input.down && input.rubEnergy > 4) {
        s.ice -= input.rubEnergy * 0.44;
        if (Math.random() < 0.35) api.audio.playCrack();
      }
      if (input.justDown || input.justKeys.action) {
        s.ice -= 14;
        api.audio.playCrack();
      }
      if (s.ice <= 0) {
        s.ice = 0;
        api.audio.playPop();
        api.win("Libéré du givre !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#171624", "#593334", "#231d29", 455, {
        time: api.time,
        ashRain: true,
        crackColor: "rgba(255, 138, 76, 0.38)",
      });

      const mood = s.ice <= 0 ? "cool" : (api.outcome === "fail" ? "dead" : "frozen");
      drawBeanDino(ctx, 300, 385, {
        species: "raptor",
        color: "#fb923c",
        scale: 1.35,
        mood,
        time: api.time,
      });

      if (s.ice > 0) {
        ctx.save();
        ctx.globalAlpha = 0.28 + (s.ice / 100) * 0.55;
        ctx.fillStyle = "#93c5fd";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4.5;
        const size = 100 + (s.ice / 100) * 70;
        ctx.beginPath();
        ctx.roundRect(300 - size * 0.65, 360 - size * 0.65, size * 1.3, size * 1.3, 24);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fff8f0";
        ctx.fillRect(300 - size * 0.45, 360 - size * 0.45, 16, size * 0.7);
        ctx.restore();
      } else {
        drawSpeechBubble(ctx, 300, 240, "BRRR... LIBRE ! 🔥", "#dcfce7");
      }
    },
  });

  // 19. Saut du Ravin de Lave ! (Maintenir pour charger, lâcher dans la zone verte)
  games.push({
    id: "tarpit_jump",
    title: "Ravin de Lave",
    verb: "CHARGE ET LÂCHE AU VERT !",
    hint: "👇 MAINTIENS PUIS LÂCHE",
    how: "Maintiens appuyé (ou Espace) pour charger, puis lâche dans la zone verte.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#221216", "#9a3412", "#2d1a16"],
    deathLine: "N'a pas pris assez d'élan au-dessus de la faille en fusion.",
    init() {
      return {
        charging: false,
        power: 0,
        dir: 1,
        launched: false,
        dx: 115,
        dy: 395,
        tJump: 0,
        success: false,
      };
    },
    update(dt, s, input, api) {
      if (!s.launched) {
        const hold = input.down || input.keys.action;
        if (hold) {
          s.charging = true;
          s.power += s.dir * 1.45 * dt;
          if (s.power >= 1) { s.power = 1; s.dir = -1; }
          if (s.power <= 0) { s.power = 0; s.dir = 1; }
        } else if (s.charging) {
          s.launched = true;
          s.success = s.power >= 0.52 && s.power <= 0.85;
          api.audio.playBoing();
        }
      } else {
        s.tJump += dt * 1.85;
        const p = Math.min(1, s.tJump);
        const targetX = s.success ? 495 : (s.power < 0.52 ? 280 : 570);
        s.dx = 115 + (targetX - 115) * p;
        s.dy = 395 - Math.sin(p * Math.PI) * 165 + (s.success ? 0 : p * 60);
        if (p >= 1) {
          if (s.success) {
            api.win("Saut majestueux !");
          } else {
            api.audio.playSplash();
            api.shake(12);
            api.fail("PLOUF dans la lave !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawLavaSurface, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#221216", "#9a3412", "#2d1a16", 445, {
        time: api.time,
      });

      // Gouffre de lave centrale
      ctx.save();
      ctx.beginPath();
      ctx.rect(210, 443, 195, 160);
      ctx.clip();
      drawLavaSurface(ctx, api.W, api.H, 462, api.time);
      ctx.restore();

      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.strokeRect(210, 443, 195, 160);

      // Barre de puissance
      ctx.fillStyle = "#1c1211";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(140, 210, 320, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(140 + 320 * 0.52, 214, 320 * 0.33, 24);
      ctx.fillStyle = "#ffc73d";
      ctx.beginPath();
      ctx.arc(140 + 320 * s.power, 226, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBeanDino(ctx, s.dx, s.dy, {
        species: "stego",
        color: "#a78bfa",
        scale: 1.05,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
      });

      if (api.outcome === "win") drawSpeechBubble(ctx, 470, 285, "PARFAIT ! 🦘", "#dcfce7");
    },
  });

  // 20. Lianes sur la Lave ! (Couper la bonne racine volcanique au-dessus du puits de magma)
  games.push({
    id: "wire_defuse",
    title: "Lianes sur la Lave",
    verb: "COUPE LA LIANE INDIQUÉE !",
    hint: "✂️ TAPOTE LA BONNE COULEUR",
    how: "Regarde la couleur indiquée en haut et tapote la liane correspondante.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#1f1014", "#5c1d18", "#3d1e14"],
    deathLine: "A confondu la racine de secours avec celle au-dessus du puits de lave !",
    init() {
      const palette = [
        { id: "red", name: "ROUGE", hex: "#ef4444" },
        { id: "blue", name: "BLEUE", hex: "#38bdf8" },
        { id: "yellow", name: "JAUNE", hex: "#ffc73d" },
      ];
      const target = palette[Math.floor(Math.random() * palette.length)];
      const vines = palette.map((c, idx) => ({
        x: 170 + idx * 130,
        color: c,
        cut: false,
      }));
      return { target, vines };
    },
    update(dt, s, input, api) {
      if (input.justDown || input.justKeys.action) {
        let chosen = null;
        if (input.justKeys.action) {
          chosen = s.vines.find((v) => v.color.id === s.target.id);
        } else {
          for (const v of s.vines) {
            if (Math.abs(input.x - v.x) <= 46 && input.y >= 170 && input.y <= 385) {
              chosen = v;
              break;
            }
          }
        }
        if (chosen) {
          chosen.cut = true;
          api.audio.playSwish();
          if (chosen.color.id === s.target.id) {
            api.win("Dino remonté hors du magma !");
          } else {
            api.audio.playBoom();
            api.shake(14);
            api.fail("MAUVAISE LIANE ! Plouf dans la lave !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawLavaSurface, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1f1014", "#5c1d18", "#3d1e14", 470, {
        time: api.time,
        lavaCracks: false,
      });

      // Panneau indicateur
      drawSpeechBubble(ctx, 300, 145, `COUPE : ${s.target.name}`, s.target.hex, s.target.id === "yellow" ? OUTLINE : "#fff8f0");

      // Les 3 lianes
      for (const v of s.vines) {
        ctx.strokeStyle = v.color.hex;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(v.x, 195);
        if (v.cut) {
          ctx.lineTo(v.x - 10, 265);
          ctx.moveTo(v.x + 12, 315);
          ctx.lineTo(v.x, 385);
        } else {
          ctx.quadraticCurveTo(v.x + Math.sin(api.time * 4 + v.x) * 10, 290, v.x, 385);
        }
        ctx.stroke();

        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(v.x, 290, 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Dino suspendu au-dessus du puits de lave
      drawBeanDino(ctx, 300, api.outcome === "win" ? 395 : 350, {
        species: "spino",
        color: "#6ee7b7",
        scale: 0.9,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Puits de magma dessous
      drawLavaSurface(ctx, api.W, api.H, 470, api.time);

      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 215, "SAUVÉ ! 🌋", "#dcfce7");
    },
  });
})();
