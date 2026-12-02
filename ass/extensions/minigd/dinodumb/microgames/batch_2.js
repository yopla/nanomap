// Micro-jeux 6 à 10 pour Dino Ways — Ambiance Caldeira & Armageddon
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 6. Bouche le Volcan (Glisser le gros rocher d'obsidienne sur le cratère)
  games.push({
    id: "volcano_plug",
    title: "Bouche le Volcan",
    verb: "BOUCHE LE VOLCAN !",
    hint: "🪨 GLISSE LE ROCHER",
    how: "Attrape et glisse le gros rocher sur le cratère (ou flèches / Espace).",
    duration: 4.6,
    defaultWin: false,
    bg: ["#211216", "#9a3412", "#261614"],
    deathLine: "A oublié de mettre le couvercle sur la cocotte-minute volcanique.",
    init() {
      return {
        rockX: 120,
        rockY: 410,
        dragging: false,
        plugged: false,
        pressure: 0,
      };
    },
    update(dt, s, input, api) {
      s.pressure = Math.min(1, api.progress);
      if (input.justDown && Math.hypot(input.x - s.rockX, input.y - s.rockY) < 75) {
        s.dragging = true;
      }
      if (!input.down) s.dragging = false;
      if (s.dragging && input.down) {
        s.rockX = Math.max(55, Math.min(545, input.x));
        s.rockY = Math.max(120, Math.min(480, input.y));
      }
      // Support clavier
      if (input.keys.left) s.rockX -= 320 * dt;
      if (input.keys.right) s.rockX += 320 * dt;
      if (input.keys.up) s.rockY -= 320 * dt;
      if (input.keys.down) s.rockY += 320 * dt;
      if (input.justKeys.action) {
        s.rockX += (355 - s.rockX) * 0.45;
        s.rockY += (260 - s.rockY) * 0.45;
      }

      if (Math.hypot(s.rockX - 355, s.rockY - 260) < 58) {
        s.rockX = 355;
        s.rockY = 258;
        s.plugged = true;
        api.audio.playBoing();
        api.win("Cratère bouché à temps !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawVolcano, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#211216", "#9a3412", "#261614", 455, {
        time: api.time,
      });

      drawVolcano(ctx, 355, 455, 250, 185, s.pressure, api.outcome === "fail", api.time);

      // Zone cible pointillée
      if (!s.plugged && api.outcome === "playing") {
        ctx.save();
        ctx.strokeStyle = "#ffc73d";
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(355, 258, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Dino angoissé
      drawBeanDino(ctx, 510, 405, {
        species: "ankylo",
        color: "#fbbf24",
        scale: 1.0,
        flipX: true,
        mood: api.outcome === "win" ? "cool" : (api.outcome === "fail" ? "crispy" : "panic"),
        time: api.time,
      });

      // Gros rocher bouchon
      ctx.save();
      ctx.translate(s.rockX, s.rockY);
      ctx.fillStyle = "#5c4038";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#8c655a";
      ctx.beginPath();
      ctx.arc(-12, -14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (api.outcome === "win") drawSpeechBubble(ctx, 355, 175, "BOUCHÉ ! 🪨", "#dcfce7");
    },
  });

  // 7. Fuite dans les Cendres (Maintenir pour filer vers la grotte, lâcher quand le T-Rex regarde)
  games.push({
    id: "raptor_stealth",
    title: "Fuite en Cendres",
    verb: "FILE VERS L'ABRI !",
    hint: "👇 MAINTIENS • ✋ STOP AU !",
    how: "Maintiens appuyé (ou → / Espace) pour filer vers la grotte, lâche quand le T-Rex regarde.",
    duration: 5.5,
    defaultWin: false,
    bg: ["#191724", "#5c3034", "#2b1a18"],
    deathLine: "A remué la queue dans le nuage de cendres pile quand le T-Rex s'est retourné.",
    init() {
      return {
        px: 85,
        trexState: "away", // away | warn | watch
        cycle: 0,
      };
    },
    update(dt, s, input, api) {
      s.cycle += dt;
      const m = s.cycle % 2.4;
      if (m < 1.25) s.trexState = "away";
      else if (m < 1.65) s.trexState = "warn";
      else s.trexState = "watch";

      const moving = input.down || input.keys.right || input.keys.action;
      if (moving) {
        if (s.trexState === "watch") {
          api.audio.playChomp();
          api.shake(14);
          api.fail("REPÉRÉ ! Le T-Rex t'a vu bouger !");
          return;
        }
        s.px += 165 * dt;
        if (s.px >= 470) {
          api.win("À l'abri dans la grotte !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#191724", "#5c3034", "#2b1a18", 440, {
        time: api.time,
        ashRain: true,
      });

      // Abri caverne de basalte à droite
      ctx.fillStyle = "#3d2622";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(452, 322, 118, 122, [44, 44, 6, 6]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#140b0c";
      ctx.beginPath();
      ctx.roundRect(472, 344, 80, 98, [34, 34, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Cône de regard du T-Rex
      if (s.trexState === "watch") {
        ctx.fillStyle = "rgba(250, 61, 56, 0.28)";
        ctx.beginPath();
        ctx.moveTo(495, 215);
        ctx.lineTo(40, 140);
        ctx.lineTo(40, 440);
        ctx.closePath();
        ctx.fill();
      }

      // Grand T-Rex affolé par l'éruption
      drawBeanDino(ctx, 515, 235, {
        species: "trex",
        color: "#f87171",
        scale: 1.55,
        flipX: s.trexState !== "away",
        mood: s.trexState === "watch" ? "chomp" : "panic",
        time: api.time,
      });

      if (s.trexState === "warn") {
        drawSpeechBubble(ctx, 490, 115, "⚠️ !", "#ffc73d");
      } else if (s.trexState === "watch") {
        drawSpeechBubble(ctx, 470, 115, "👀 JE TE VOIS !", "#fee2e2");
      }

      // Petit dino furtif
      drawBeanDino(ctx, s.px, 395, {
        species: "raptor",
        color: "#38bdf8",
        scale: 1.0,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "sneak"),
        time: api.time,
      });
    },
  });

  // 8. Pluie de Braises ! (Tapoter les 5 bombes volcaniques avant qu'elles ne touchent le dino)
  games.push({
    id: "mosquito_swat",
    title: "Bombes de Magma",
    verb: "ÉCLATE LES 5 BRAISES !",
    hint: "👆 TAPOTE LES 5",
    how: "Tapote chaque boule de feu (ou Espace) avant qu'elle ne grille le dino.",
    duration: 5.0,
    defaultWin: false,
    bg: ["#1c1215", "#7c2d12", "#261614"],
    deathLine: "A pris une pluie de bombes volcaniques pour un feu d'artifice.",
    init() {
      const bugs = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.random();
        const dist = 195 + Math.random() * 55;
        bugs.push({
          x: 300 + Math.cos(a) * dist,
          y: 280 + Math.sin(a) * dist * 0.75,
          alive: true,
          seed: i * 1.7,
        });
      }
      return { bugs, killed: 0 };
    },
    update(dt, s, input, api) {
      const speed = 46;
      for (const b of s.bugs) {
        if (!b.alive) continue;
        const dx = 300 - b.x;
        const dy = 335 - b.y;
        const d = Math.hypot(dx, dy) || 1;
        b.x += (dx / d) * speed * dt + Math.sin(api.time * 12 + b.seed) * 1.4;
        b.y += (dy / d) * speed * dt + Math.cos(api.time * 10 + b.seed) * 1.4;
        if (d < 36) {
          api.audio.playBoom();
          api.shake(12);
          api.fail("CRISPÉ ! Braise en plein nez !");
          return;
        }
      }

      if (input.justDown || input.justKeys.action) {
        let hit = null;
        if (input.justKeys.action) {
          let bestD = Infinity;
          for (const b of s.bugs) {
            if (!b.alive) continue;
            const d = Math.hypot(300 - b.x, 335 - b.y);
            if (d < bestD) { bestD = d; hit = b; }
          }
        } else {
          for (const b of s.bugs) {
            if (b.alive && Math.hypot(input.x - b.x, input.y - b.y) <= 48) {
              hit = b;
              break;
            }
          }
        }
        if (hit) {
          hit.alive = false;
          s.killed += 1;
          api.audio.playPop();
          if (s.killed >= s.bugs.length) {
            api.win("Aucune brûlure !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#1c1215", "#7c2d12", "#261614", 455, {
        time: api.time,
      });

      drawBeanDino(ctx, 300, 395, {
        species: "para",
        color: "#fb923c",
        scale: 1.3,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      for (const b of s.bugs) {
        if (!b.alive) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        const pulse = 1 + Math.sin(api.time * 22 + b.seed) * 0.14;
        ctx.fillStyle = "rgba(255, 106, 43, 0.35)";
        ctx.beginPath();
        ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff6a2b";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffc73d";
        ctx.beginPath();
        ctx.arc(-4, -4, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 220, "ESQUIVE TOTALE ! ✨", "#dcfce7");
    },
  });

  // 9. Œuf dans la Crevasse (Extraire l'œuf tout droit sans toucher les parois électriques)
  games.push({
    id: "toast_volcano",
    title: "Crevasse Orageuse",
    verb: "SORS L'ŒUF TOUT DROIT !",
    hint: "⬆️ GLISSE TOUT DROIT",
    how: "Glisse l'œuf tout droit vers le haut (ou ↑ / Espace) sans toucher les parois.",
    duration: 5.0,
    defaultWin: false,
    bg: ["#221216", "#7c2d12", "#2b1a18"],
    deathLine: "A frotté son œuf contre une faille volcanique chargée d'éclairs.",
    init() {
      return {
        fx: 300,
        fy: 390,
        dragging: false,
      };
    },
    update(dt, s, input, api) {
      if (input.justDown && Math.hypot(input.x - s.fx, input.y - s.fy) < 95) {
        s.dragging = true;
      }
      if (!input.down) s.dragging = false;
      if (s.dragging && input.down) {
        s.fx += input.dx;
        s.fy += input.dy;
      }
      if (input.keys.up || input.keys.action) s.fy -= 160 * dt;
      if (input.keys.left) s.fx -= 160 * dt;
      if (input.keys.right) s.fx += 160 * dt;
      s.fy = Math.min(420, s.fy);

      // Si encore dans la crevasse (fy > 245) et touche les bords
      if (s.fy > 245 && (s.fx < 252 || s.fx > 348)) {
        api.audio.playZap();
        api.shake(16);
        api.fail("BZZZT ! Arc volcanique !");
        return;
      }

      if (s.fy <= 195) {
        api.win("Œuf sauvé de la faille !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawLightning, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#221216", "#7c2d12", "#2b1a18", 470, {
        time: api.time,
      });

      // Dino inquiet à gauche
      drawBeanDino(ctx, 115, 415, {
        species: "trex",
        color: "#4ade80",
        scale: 1.05,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Bloc rocheux avec crevasse volcanique
      ctx.fillStyle = "#3d2622";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(195, 255, 210, 215, 22);
      ctx.fill();
      ctx.stroke();

      // Faille ardente
      ctx.fillStyle = "#1c0e10";
      ctx.beginPath();
      ctx.roundRect(238, 255, 124, 175, 12);
      ctx.fill();
      ctx.stroke();

      // Parois électrifiées par l'orage volcanique
      drawLightning(ctx, 244, 260, 244, 422, Math.floor(api.time * 12), "#ffc73d");
      drawLightning(ctx, 356, 260, 356, 422, Math.floor(api.time * 12) + 5, "#ffc73d");

      // Pince d'os + œuf précieux
      ctx.save();
      ctx.translate(s.fx, s.fy);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.roundRect(-6, -55, 12, 70, 6);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 22, 22, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ff6a2b";
      ctx.beginPath();
      ctx.arc(-6, 16, 5, 0, Math.PI * 2);
      ctx.arc(7, 27, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (api.outcome === "fail") drawSpeechBubble(ctx, 300, 175, "⚡ ZAP !", "#fee2e2");
      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 145, "ŒUF SAUVÉ ! 🥚", "#dcfce7");
    },
  });

  // 10. Raz-de-Magma ! (Nage Vite — vitesse de départ corrigée + ambiance volcanique)
  games.push({
    id: "piranha_swim",
    title: "Raz-de-Magma !",
    verb: "NAGE VITE !",
    hint: "👆 TAPOTE EN RYTHME !",
    how: "Tapote vite (ou Espace / →) pour rejoindre l'îlot avant la vague de magma !",
    duration: 5.4,
    defaultWin: false,
    bg: ["#221118", "#8c2d19", "#3d1e14"],
    deathLine: "A cru pouvoir faire la planche devant un tsunami de lave.",
    init() {
      return {
        px: 205,
        waveX: 20,
        age: 0,
      };
    },
    update(dt, s, input, api) {
      s.age += dt;
      // Démarrage progressif : laisse ~1.7-1.8s sans input avant impact
      const ramp = Math.min(1, s.age / 1.15);
      s.waveX += (32 + 48 * ramp) * dt;
      s.px -= (8 + 8 * ramp) * dt;

      if (input.justDown || input.justKeys.action || input.justKeys.right) {
        s.px += 38;
        api.audio.playSplash();
      }
      s.px = Math.max(95, s.px);

      if (s.px - s.waveX < 48) {
        api.audio.playBoom();
        api.shake(14);
        api.fail("BRÛLÉ ! Englouti par le magma !");
        return;
      }
      if (s.px >= 485) {
        api.win("Sur l'îlot refuge !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#221118", "#8c2d19", "#2a161c", 230, {
        time: api.time,
        lavaCracks: false,
      });

      // Lagune bouillante sombre
      const seaGrad = ctx.createLinearGradient(0, 230, 0, api.H);
      seaGrad.addColorStop(0, "#3b1820");
      seaGrad.addColorStop(1, "#1c0e12");
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 230, api.W, api.H - 230);

      // Îlot refuge en basalte à droite
      ctx.fillStyle = "#3d1e14";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(475, 220);
      ctx.quadraticCurveTo(510, 380, 470, 600);
      ctx.lineTo(600, 600);
      ctx.lineTo(600, 220);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vagues incandescentes
      ctx.strokeStyle = "rgba(255, 138, 61, 0.45)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const wy = 285 + i * 72;
        ctx.beginPath();
        ctx.moveTo(Math.max(0, s.waveX), wy + Math.sin(api.time * 6 + i) * 6);
        ctx.lineTo(465, wy - Math.sin(api.time * 6 + i) * 6);
        ctx.stroke();
      }

      // Plésiosaure nageur
      drawBeanDino(ctx, s.px, 365, {
        species: "plesio",
        color: "#34d399",
        scale: 1.05,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Mur de vague de magma à gauche
      ctx.save();
      const waveGrad = ctx.createLinearGradient(0, 230, s.waveX + 24, 230);
      waveGrad.addColorStop(0, "#7c1d12");
      waveGrad.addColorStop(0.6, "#ea580c");
      waveGrad.addColorStop(1, "#ffc73d");
      ctx.fillStyle = waveGrad;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 230);
      ctx.lineTo(s.waveX + 16, 230);
      for (let y = 230; y <= 600; y += 26) {
        const wx = s.waveX + 12 + Math.sin(y * 0.06 + api.time * 9) * 10;
        ctx.lineTo(wx, y);
      }
      ctx.lineTo(0, 600);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Poissons-braises dans la vague
      for (let i = 0; i < 3; i++) {
        const fx = s.waveX - 6 - i * 18;
        const fy = 335 + i * 38 + Math.sin(api.time * 12 + i * 2) * 12;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.fillStyle = "#fa3d38";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffc73d";
        ctx.beginPath();
        ctx.arc(8, -3, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (api.outcome === "win") drawSpeechBubble(ctx, 480, 245, "SAUVÉ ! 🌋", "#dcfce7");
    },
  });
})();
