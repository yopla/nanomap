// Micro-jeux 6 à 10 pour Dino Ways to Die
(function () {
  const games = (window.DinoDumbGames = window.DinoDumbGames || []);

  // 6. Bouche le Volcan (Glisser le gros rocher sur le cratère)
  games.push({
    id: "volcano_plug",
    title: "Bouche le Volcan",
    verb: "BOUCHE LE VOLCAN !",
    hint: "🪨 GLISSE LE ROCHER",
    how: "Attrape et glisse le gros rocher sur le cratère (ou flèches / Espace).",
    duration: 4.6,
    defaultWin: false,
    bg: ["#fdba74", "#fca5a5", "#78716c"],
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
      drawBackground(ctx, api.W, api.H, "#fdba74", "#fca5a5", "#78716c", 455);

      drawVolcano(ctx, 355, 455, 250, 185, s.pressure, api.outcome === "fail", api.time);

      // Zone cible pointillée
      if (!s.plugged && api.outcome === "playing") {
        ctx.save();
        ctx.strokeStyle = "#fde047";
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
      ctx.fillStyle = "#a8a29e";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d6d3d1";
      ctx.beginPath();
      ctx.arc(-12, -14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (api.outcome === "win") drawSpeechBubble(ctx, 355, 175, "BOUCHÉ ! 🪨", "#dcfce7");
    },
  });

  // 7. Statue Dino ! (Maintenir pour avancer, lâcher quand le T-Rex regarde)
  games.push({
    id: "raptor_stealth",
    title: "Statue Dino",
    verb: "AVANCE EN CACHETTE !",
    hint: "👇 MAINTIENS • ✋ STOP AU !",
    how: "Maintiens appuyé (ou → / Espace) pour avancer, lâche quand le T-Rex regarde.",
    duration: 5.5,
    defaultWin: false,
    bg: ["#a7f3d0", "#fde68a", "#65a30d"],
    deathLine: "A remué la queue pile quand le T-Rex a tourné la tête.",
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
          api.win("Furtivité 100% !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#a7f3d0", "#fef08a", "#84cc16", 440);

      // Ligne d'arrivée
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(475, 290, 16, 155, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.moveTo(491, 292);
      ctx.lineTo(548, 315);
      ctx.lineTo(491, 338);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cône de regard du T-Rex
      if (s.trexState === "watch") {
        ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
        ctx.beginPath();
        ctx.moveTo(495, 215);
        ctx.lineTo(40, 140);
        ctx.lineTo(40, 440);
        ctx.closePath();
        ctx.fill();
      }

      // Grand T-Rex gardien
      drawBeanDino(ctx, 515, 235, {
        species: "trex",
        color: "#f87171",
        scale: 1.55,
        flipX: s.trexState !== "away",
        mood: s.trexState === "watch" ? "chomp" : "happy",
        time: api.time,
      });

      if (s.trexState === "warn") {
        drawSpeechBubble(ctx, 490, 115, "⚠️ !", "#fef08a");
      } else if (s.trexState === "watch") {
        drawSpeechBubble(ctx, 470, 115, "👀 JE TE VOIS !", "#fee2e2");
      }

      // Petit dino furtif
      const moving = (api.outcome === "playing") && false;
      drawBeanDino(ctx, s.px, 395, {
        species: "raptor",
        color: "#38bdf8",
        scale: 1.0,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "sneak"),
        time: api.time,
      });
    },
  });

  // 8. Chasse aux Moustiques préhistoriques
  games.push({
    id: "mosquito_swat",
    title: "Moustiques Géants",
    verb: "ÉCRASE LES MOUSTIQUES !",
    hint: "👆 TAPOTE LES 5",
    how: "Tapote chaque moustique (ou Espace) avant qu'il ne pique le dino.",
    duration: 5.0,
    defaultWin: false,
    bg: ["#d9f99d", "#fef08a", "#4ade80"],
    deathLine: "Piqué par un moustique taille XXL à la trompe en acier.",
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
          api.audio.playZap();
          api.shake(12);
          api.fail("BZZZ ! Piqué en plein nez !");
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
            api.win("Zéro piqûre !");
          }
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#d9f99d", "#fef9c3", "#22c55e", 455);

      drawBeanDino(ctx, 300, 395, {
        species: "para",
        color: "#fb923c",
        scale: 1.3,
        mood: api.outcome === "fail" ? "dizzy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      for (const b of s.bugs) {
        if (!b.alive) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        const wing = Math.sin(api.time * 42 + b.seed) * 8;
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(-10, -10 + wing * 0.3, 12, 6, -0.5, 0, Math.PI * 2);
        ctx.ellipse(10, -10 - wing * 0.3, 12, 6, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#312e81";
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-4, -5, 4, 0, Math.PI * 2);
        ctx.arc(4, -5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 220, "PAIX ROYALE ! ✨", "#dcfce7");
    },
  });

  // 9. Fourchette dans le Grille-Volcan (Sortir l'os-fourchette tout droit)
  games.push({
    id: "toast_volcano",
    title: "Grille-Pain Magma",
    verb: "SORS LA FOURCHETTE DOUCEMENT !",
    hint: "⬆️ GLISSE TOUT DROIT",
    how: "Glisse la fourchette tout droit vers le haut (ou ↑ / Espace) sans toucher les bords.",
    duration: 5.0,
    defaultWin: false,
    bg: ["#fde68a", "#fca5a5", "#cbd5e1"],
    deathLine: "A tenté d'extraire son toast avec une fourchette en os conducteur.",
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

      // Si encore dans la fente (fy > 250) et touche les bords
      if (s.fy > 245 && (s.fx < 252 || s.fx > 348)) {
        api.audio.playZap();
        api.shake(16);
        api.fail("BZZZT ! Électrocution volcanique !");
        return;
      }

      if (s.fy <= 195) {
        api.win("Toast sauvé sans étincelle !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      drawBackground(ctx, api.W, api.H, "#fef08a", "#fca5a5", "#94a3b8", 470);

      // Dino inquiet à gauche
      drawBeanDino(ctx, 115, 415, {
        species: "trex",
        color: "#4ade80",
        scale: 1.05,
        mood: api.outcome === "fail" ? "crispy" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Grille-pain magma
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(195, 255, 210, 215, 26);
      ctx.fill();
      ctx.stroke();

      // Fente brûlante
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.roundRect(238, 255, 124, 170, 12);
      ctx.fill();
      ctx.stroke();

      // Bords électrifiés
      ctx.fillStyle = "#fde047";
      ctx.fillRect(238, 260, 10, 160);
      ctx.fillRect(352, 260, 10, 160);

      // Fourchette en os
      ctx.save();
      ctx.translate(s.fx, s.fy);
      ctx.fillStyle = "#fef9c3";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-8, -50, 16, 110, 8);
      ctx.fill();
      ctx.stroke();
      // Dents de fourchette
      ctx.beginPath();
      ctx.roundRect(-22, 34, 44, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (api.outcome === "fail") drawSpeechBubble(ctx, 300, 175, "⚡ ZAP !", "#fee2e2");
      if (api.outcome === "win") drawSpeechBubble(ctx, 300, 145, "CHAUD DEVANT ! 🍞", "#dcfce7");
    },
  });

  // 10. Bain de Piranhas (Tapoter vite pour nager jusqu'à la rive)
  games.push({
    id: "piranha_swim",
    title: "Bain de Piranhas",
    verb: "NAGE VITE !",
    hint: "👆 TAPOTE EN RYTHME !",
    how: "Tapote vite (ou Espace / →) pour nager jusqu'à la plage avant les piranhas.",
    duration: 4.8,
    defaultWin: false,
    bg: ["#7dd3fc", "#38bdf8", "#0284c7"],
    deathLine: "A pris les piranhas pour des poissons-chats câlins.",
    init() {
      return {
        px: 155,
        piranhaX: 55,
      };
    },
    update(dt, s, input, api) {
      s.piranhaX += 92 * dt;
      s.px -= 26 * dt;
      if (input.justDown || input.justKeys.action || input.justKeys.right) {
        s.px += 34;
        api.audio.playSplash();
      }
      s.px = Math.max(85, s.px);
      if (s.px - s.piranhaX < 46) {
        api.audio.playChomp();
        api.shake(14);
        api.fail("MIAM ! Croqué par les piranhas !");
        return;
      }
      if (s.px >= 490) {
        api.win("Sur la plage !");
      }
    },
    draw(ctx, s, api) {
      const { drawBeanDino, drawSpeechBubble, OUTLINE } = api.art;
      const grad = ctx.createLinearGradient(0, 0, 0, api.H);
      grad.addColorStop(0, "#7dd3fc");
      grad.addColorStop(1, "#0369a1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, api.W, api.H);

      // Rive de sable à droite
      ctx.fillStyle = "#fde68a";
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

      // Vagues
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const wy = 280 + i * 70;
        ctx.beginPath();
        ctx.moveTo(20, wy + Math.sin(api.time * 6 + i) * 6);
        ctx.lineTo(460, wy - Math.sin(api.time * 6 + i) * 6);
        ctx.stroke();
      }

      // Plésiosaure nageur
      drawBeanDino(ctx, s.px, 365, {
        species: "plesio",
        color: "#34d399",
        scale: 1.05,
        mood: api.outcome === "fail" ? "dead" : (api.outcome === "win" ? "cool" : "panic"),
        time: api.time,
      });

      // Banc de piranhas
      for (let i = 0; i < 3; i++) {
        const fx = s.piranhaX - i * 28;
        const fy = 355 + Math.sin(api.time * 14 + i * 2) * 18;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.fillStyle = "#f43f5e";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(10, -4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(11, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (api.outcome === "win") drawSpeechBubble(ctx, 480, 250, "SAUVÉ ! 🏖️", "#dcfce7");
    },
  });
})();
