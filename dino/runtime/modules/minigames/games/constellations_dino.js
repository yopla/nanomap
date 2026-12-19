// Constellations de Dinos (Jeu taggé "pause", SANS timer et SANS ressource)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

  function createStars(W, H, count) {
    const stars = [];
    const padX = Math.max(54, W * 0.12);
    const padTop = Math.max(104, H * 0.17);
    const padBot = Math.max(76, H * 0.14);
    const usableW = Math.max(120, W - padX * 2);
    const usableH = Math.max(120, H - padTop - padBot);
    for (let i = 0; i < count; i++) {
      let x = padX + Math.random() * usableW;
      let y = padTop + Math.random() * usableH;
      for (let tries = 0; tries < 18; tries++) {
        let tooClose = false;
        for (const other of stars) {
          if (Math.hypot(other.x - x, other.y - y) < Math.min(usableW, usableH) * 0.17) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) break;
        x = padX + Math.random() * usableW;
        y = padTop + Math.random() * usableH;
      }
      stars.push({
        x,
        y,
        r: 7 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        lit: 0,
        note: NOTES[i % NOTES.length]
      });
    }
    return stars;
  }

  window.DinoAlienGames.register("constellations_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const count = Math.max(8, Math.min(20, Math.floor(Number(p.starCount) || 14)));
      const bgStars = [];
      for (let i = 0; i < 48; i++) {
        bgStars.push({
          rx: Math.random(),
          ry: Math.random(),
          r: 0.8 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2
        });
      }
      return {
        W, H,
        sceneBackdrop: Boolean(p.sceneBackdrop),
        stars: createStars(W, H, count),
        bgStars,
        links: [],
        activeStar: -1,
        sparks: [],
        meteors: [],
        constellations: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      for (const st of s.stars) {
        st.x = Math.max(40, Math.min(Math.max(40, W - 40), st.x * sx));
        st.y = Math.max(92, Math.min(Math.max(92, H - 64), st.y * sy));
      }
      for (const sp of s.sparks) {
        sp.x *= sx;
        sp.y *= sy;
      }
    },
    update(dt, s, input, api) {
      s.time += dt;

      const findStar = (px, py, radius) => {
        let best = -1;
        let bestD = radius;
        for (let i = 0; i < s.stars.length; i++) {
          const st = s.stars[i];
          const d = Math.hypot(st.x - px, st.y - py);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        return best;
      };

      const spawnSparks = (x, y, color, n) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 35 + Math.random() * 90;
          s.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.4, color });
        }
      };

      const hasLink = (a, b) => s.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));

      if (input.justDown) {
        const hit = findStar(input.x, input.y, 40);
        if (hit !== -1) {
          s.activeStar = hit;
          s.stars[hit].lit = 1;
          spawnSparks(s.stars[hit].x, s.stars[hit].y, "#fde047", 10);
          if (api.audio && typeof api.audio.playNote === "function") {
            api.audio.playNote(s.stars[hit].note, 0.25, "sine");
          } else if (api.audio) {
            api.audio.playTick();
          }
        } else {
          s.activeStar = -1;
          spawnSparks(input.x, input.y, "#5ef2d6", 8);
          s.meteors.push({
            x: input.x,
            y: input.y,
            vx: 140 + Math.random() * 100,
            vy: 45 + Math.random() * 55,
            life: 0.9
          });
          if (api.audio && typeof api.audio.playNote === "function") {
            api.audio.playNote(NOTES[Math.floor(Math.random() * NOTES.length)] * 1.5, 0.16, "triangle");
          }
        }
      }

      if (input.down && s.activeStar !== -1) {
        const hit = findStar(input.x, input.y, 34);
        if (hit !== -1 && hit !== s.activeStar) {
          if (!hasLink(s.activeStar, hit)) {
            s.links.push({ a: s.activeStar, b: hit, age: 0 });
            s.stars[hit].lit = 1;
            spawnSparks(s.stars[hit].x, s.stars[hit].y, "#38bdf8", 12);
            if (api.audio && typeof api.audio.playNote === "function") {
              api.audio.playNote(s.stars[hit].note, 0.28, "sine");
            } else if (api.audio) {
              api.audio.playCoin();
            }
            if (s.links.length > 0 && s.links.length % 5 === 0) {
              s.constellations += 1;
              s.meteors.push({
                x: Math.random() * s.W * 0.4,
                y: 80 + Math.random() * s.H * 0.25,
                vx: 260,
                vy: 85,
                life: 1.1
              });
            }
          }
          s.activeStar = hit;
        }
      }

      if (input.justUp) {
        s.activeStar = -1;
      }

      for (const st of s.stars) {
        st.lit = Math.max(0.25, st.lit - dt * 0.35);
      }
      for (const l of s.links) {
        l.age += dt;
      }
      if (s.links.length > 26) {
        s.links.shift();
      }
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.2, dt);
        sp.vy *= Math.pow(0.2, dt);
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
      for (let i = s.meteors.length - 1; i >= 0; i--) {
        const m = s.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt;
        if (m.life <= 0) s.meteors.splice(i, 1);
      }
    },
    draw(ctx, s, api) {
      const transparentBg = Boolean((api && api.sceneBackdrop) || s.sceneBackdrop);
      if (!transparentBg) {
        const grad = ctx.createLinearGradient(0, 0, 0, s.H);
        grad.addColorStop(0, "#090d24");
        grad.addColorStop(0.6, "#141840");
        grad.addColorStop(1, "#1e1b4b");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s.W, s.H);

        // Aurore douce
        ctx.save();
        ctx.globalAlpha = 0.22;
        const aur = ctx.createLinearGradient(0, s.H * 0.15, s.W, s.H * 0.45);
        aur.addColorStop(0, "#2dd4bf");
        aur.addColorStop(0.5, "#38bdf8");
        aur.addColorStop(1, "#c084fc");
        ctx.fillStyle = aur;
        ctx.beginPath();
        ctx.moveTo(0, s.H * 0.32);
        for (let x = 0; x <= s.W; x += 40) {
          const y = s.H * 0.28 + Math.sin(x * 0.012 + s.time * 0.9) * 32;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(s.W, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Ambiance nocturne translucide au-dessus de la scène 3D floutée
        const veil = ctx.createLinearGradient(0, 0, 0, s.H);
        veil.addColorStop(0, "rgba(9, 12, 34, 0.36)");
        veil.addColorStop(0.52, "rgba(18, 22, 56, 0.22)");
        veil.addColorStop(1, "rgba(24, 19, 64, 0.40)");
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, s.W, s.H);

        // Vignettage radial doux pour encadrer le ciel stellaire
        const vig = ctx.createRadialGradient(
          s.W * 0.5, s.H * 0.48, Math.min(s.W, s.H) * 0.18,
          s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72
        );
        vig.addColorStop(0, "rgba(8, 10, 28, 0)");
        vig.addColorStop(1, "rgba(8, 10, 28, 0.48)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, s.W, s.H);

        // Double ruban d'aurore translucide
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.18;
        const aur1 = ctx.createLinearGradient(0, s.H * 0.08, s.W, s.H * 0.42);
        aur1.addColorStop(0, "rgba(45, 212, 191, 0)");
        aur1.addColorStop(0.32, "rgba(56, 189, 248, 0.85)");
        aur1.addColorStop(0.68, "rgba(129, 140, 248, 0.78)");
        aur1.addColorStop(1, "rgba(192, 132, 252, 0)");
        ctx.fillStyle = aur1;
        ctx.beginPath();
        ctx.moveTo(0, s.H * 0.28);
        for (let x = 0; x <= s.W; x += 40) {
          const y = s.H * 0.24 + Math.sin(x * 0.011 + s.time * 0.75) * 30;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(s.W, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.12;
        const aur2 = ctx.createLinearGradient(0, s.H * 0.35, s.W, s.H * 0.72);
        aur2.addColorStop(0, "rgba(192, 132, 252, 0)");
        aur2.addColorStop(0.45, "rgba(94, 234, 212, 0.75)");
        aur2.addColorStop(0.78, "rgba(99, 102, 241, 0.65)");
        aur2.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = aur2;
        ctx.beginPath();
        ctx.moveTo(0, s.H * 0.56);
        for (let x = 0; x <= s.W; x += 40) {
          const y = s.H * 0.52 + Math.cos(x * 0.009 - s.time * 0.55) * 26;
          ctx.lineTo(x, y);
        }
        for (let x = s.W; x >= 0; x -= 40) {
          const y = s.H * 0.68 + Math.sin(x * 0.01 + s.time * 0.45) * 22;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Étoiles de fond
      for (const b of s.bgStars) {
        const tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(s.time * 2.2 + b.phase));
        ctx.fillStyle = `rgba(226, 232, 240, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(b.rx * s.W, b.ry * s.H, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Étoiles filantes
      for (const m of s.meteors) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, m.life);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 0.16, m.y - m.vy * 0.16);
        ctx.stroke();
        ctx.restore();
      }

      // Liens de constellation
      ctx.save();
      ctx.lineCap = "round";
      for (const l of s.links) {
        const a = s.stars[l.a];
        const b = s.stars[l.b];
        if (!a || !b) continue;
        const pulse = 0.55 + 0.3 * Math.sin(s.time * 2.5 + l.age);
        if (transparentBg) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
          ctx.lineWidth = 8.5;
          ctx.globalAlpha = pulse * 0.72;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.strokeStyle = "#5ef2d6";
        ctx.lineWidth = 3.2;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // Étoiles interactives
      for (let i = 0; i < s.stars.length; i++) {
        const st = s.stars[i];
        const pulse = 1 + 0.18 * Math.sin(s.time * 3 + st.phase);
        const r = st.r * pulse;
        ctx.save();
        ctx.globalAlpha = 0.28 + st.lit * 0.35;
        ctx.fillStyle = i === s.activeStar ? "#fde047" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(st.x, st.y, r * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = st.lit > 0.5 ? "#fef08a" : "#e0f2fe";
        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Étincelles
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, s.W - 72, s.H - 64, { scale: 0.72, color: "#7dd3fc", mood: "happy", flipX: true, time: s.time });
      }

      // Indication discrète en bas de l'écran
      ctx.save();
      const hintPulse = 0.72 + 0.18 * Math.sin(s.time * 1.8);
      ctx.globalAlpha = hintPulse;
      ctx.font = '700 16px "Fredoka", system-ui, -apple-system, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.shadowColor = "rgba(8, 10, 28, 0.85)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "#e0f2fe";
      ctx.fillText("Dessine les traits", s.W * 0.5, s.H - 22);
      ctx.restore();
    }
  });
})();
