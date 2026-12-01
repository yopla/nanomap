// Micro-jeux 16 à 20 pour Dino Ways to Die
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 16. Baseball Jurassique (Frapper la météorite au bon timing)
  games.push({
    id: "meteor_bat",
    title: "Baseball Météore",
    verb: "FRAPPE DANS LA ZONE VERTE !",
    hint: "🏏 TAPOTE AU BON MOMENT",
    how: "Tapote (ou Espace) quand la météorite arrive dans le cercle vert.",
    duration: 4.5,
    defaultWin: false,
    bg: ["#fed7aa", "#fde047", "#4ade80"],
    deathLine: "A frappé dans le vide devant un caillou spatial de 2 tonnes.",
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
      drawBackground(ctx, api.W, api.H, "#fdba74", "#fef08a", "#22c55e", 445);

      // Zone verte sweet-spot
      ctx.fillStyle = "rgba(74, 222, 128, 0.35)";
      ctx.strokeStyle = "#16a34a";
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

  // 17. Traverse le Troupeau (Frogger / saut entre 2 rangées de pattes géantes)
  games.push({
    id: "dino_cross",
    title: "Troupeau Fou",
    verb: "TRAVERSE SANS TE FAIRE ÉCRASER !",
    hint: "👆 TAPOTE POUR AVANCER",
    how: "Tapote (ou ↑ / Espace) pour avancer d'une voie quand la patte est levée.",
    duration: 5.2,
    defaultWin: false,
    bg: ["#fde68a", "#fed7aa", "#a16207"],
    deathLine: "A découvert ce que ressent une crêpe sous un Tricératops.",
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
        api.win("De l'autre côté !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#fde68a", "#fed7aa", "#a16207", 240);

      // Zone d'arrivée verte en haut
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(0, 180, api.W, 75);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.strokeRect(-4, 180, api.W + 8, 75);

      const laneY = [465, 385, 305, 220];
      const py = laneY[Math.min(3, s.lane)];

      // Ombres + grosses pattes
      const drawFoot = (fx, fy, phase) => {
        const down = phase > 1.35;
        const height = down ? 0 : Math.sin((phase / 1.35) * Math.PI) * 145;
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.ellipse(fx, fy + 16, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = phase > 1.0 && !down ? "#fca5a5" : "#9ca3af";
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

  // 18. Dégèle le Dino ! (Frotter le bloc de glace)
  games.push({
    id: "ice_melt",
    title: "Ère Glaciaire",
    verb: "FROTTE POUR DÉGELER !",
    hint: "↔️ FROTTE LA GLACE",
    how: "Frotte vite sur le bloc de glace (ou tapote / Espace) pour libérer le dino.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#e0f2fe", "#bae6fd", "#f0f9ff"],
    deathLine: "Est devenu le plus beau glaçon du musée préhistorique.",
    init() {
      return {
        ice: 100,
      };
    },
    update(dt, s, input, api) {
      if (input.down && input.rubEnergy > 4) {
        s.ice -= input.rubEnergy * 0.44;
        if (Math.random() < 0.35) api.audio.playSwish();
      }
      if (input.justDown || input.justKeys.action) {
        s.ice -= 14;
        api.audio.playSwish();
      }
      if (s.ice <= 0) {
        s.ice = 0;
        api.audio.playPop();
        api.win("Décongelé !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#e0f2fe", "#bae6fd", "#e0f2fe", 455);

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
        ctx.globalAlpha = 0.25 + (s.ice / 100) * 0.55;
        ctx.fillStyle = "#7dd3fc";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4.5;
        const size = 100 + (s.ice / 100) * 70;
        ctx.beginPath();
        ctx.roundRect(300 - size * 0.65, 360 - size * 0.65, size * 1.3, size * 1.3, 24);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(300 - size * 0.45, 360 - size * 0.45, 16, size * 0.7);
        ctx.restore();
      } else {
        drawSpeechBubble(ctx, 300, 240, "BRRR... LIBRE ! 🔥", "#dcfce7");
      }
    },
  });

  // 19. Saute la Fosse ! (Maintenir pour charger, lâcher dans la zone verte)
  games.push({
    id: "tarpit_jump",
    title: "Saut de la Fosse",
    verb: "CHARGE ET LÂCHE AU VERT !",
    hint: "👇 MAINTIENS PUIS LÂCHE",
    how: "Maintiens appuyé (ou Espace) pour charger, puis lâche dans la zone verte.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#fed7aa", "#fef08a", "#84cc16"],
    deathLine: "N'a pas pris assez d'élan devant le ravin.",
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
            api.fail("PLOUF dans la fosse !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#fed7aa", "#fef08a", "#65a30d", 445);

      // Fosse centrale
      ctx.fillStyle = "#1c1917";
      ctx.fillRect(210, 443, 195, 160);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.strokeRect(210, 443, 195, 160);

      // Barre de puissance
      ctx.fillStyle = "#1e1b2e";
      ctx.beginPath();
      ctx.roundRect(140, 210, 320, 32, 16);
      ctx.fill();
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(140 + 320 * 0.52, 214, 320 * 0.33, 24);
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(140 + 320 * s.power, 226, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBeanDino(ctx, s.dx, s.dy, {
        species: "stego",
        color: "#a78bfa",
        scale: 1.05,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "happy"),
        time: api.time,
      });

      if (api.outcome === "win") drawSpeechBubble(ctx, 470, 285, "PARFAIT ! 🦘", "#dcfce7");
    },
  });

  // 20. Coupe la Bonne Liane (Suivre la couleur affichée)
  games.push({
    id: "wire_defuse",
    title: "Plante Carnivore",
    verb: "COUPE LA LIANE INDIQUÉE !",
    hint: "✂️ TAPOTE LA BONNE COULEUR",
    how: "Regarde la couleur indiquée en haut et tapote la liane correspondante.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#d9f99d", "#a7f3d0", "#15803d"],
    deathLine: "A confondu le fil rouge et la liane bleue. Miam !",
    init() {
      const palette = [
        { id: "red", name: "ROUGE", hex: "#ef4444" },
        { id: "blue", name: "BLEUE", hex: "#38bdf8" },
        { id: "yellow", name: "JAUNE", hex: "#fde047" },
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
            api.win("Dino sauvé de la plante !");
          } else {
            api.audio.playChomp();
            api.shake(14);
            api.fail("MAUVAISE LIANE ! Croqué !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#d9f99d", "#a7f3d0", "#16a34a", 470);

      // Panneau indicateur
      drawSpeechBubble(ctx, 300, 145, `COUPE : ${s.target.name}`, s.target.hex, s.target.id === "yellow" ? OUTLINE : "#ffffff");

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

      // Dino suspendu au-dessus de la plante carnivore
      drawBeanDino(ctx, 300, api.outcome === "win" ? 395 : 350, {
        species: "spino",
        color: "#6ee7b7",
        scale: 0.9,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Plante carnivore dessous
      ctx.fillStyle = "#ec4899";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(300, 480, 68, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  });
})();
