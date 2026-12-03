// Rendu Canvas 2D du monde (pickups, chunks, ancres, vaisseau, alien, boussole, joystick & passe monde).
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createCanvasRenderer = function createCanvasRenderer(app) {
    const { consts, dom, state, world, api } = app;
    const { CHUNK_SIZE, TILE_COUNT, TILE_SIZE, JOY_MAX_RADIUS } = consts;
    const { ctx } = dom;
    const { cam, alien, chunks, resolvedAnchorsById, elementsById } = world;

    const pickupBadgeCache = new Map();
    function getPickupBadge(color) {
      const key = String(color || "#66d9ff");
      if (pickupBadgeCache.has(key)) return pickupBadgeCache.get(key);
      if (pickupBadgeCache.size >= 64) {
        const oldest = pickupBadgeCache.keys().next().value;
        if (oldest !== undefined) pickupBadgeCache.delete(oldest);
      }
      const off = document.createElement("canvas");
      off.width = 48;
      off.height = 48;
      const g = off.getContext("2d");
      g.translate(24, 24);
      g.globalAlpha = 0.18;
      g.fillStyle = key;
      g.beginPath(); g.arc(0, 0, 21, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.88;
      g.fillStyle = "#141c30";
      g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.82;
      g.strokeStyle = key;
      g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 15.5, 0, Math.PI * 2); g.stroke();
      pickupBadgeCache.set(key, off);
      return off;
    }

    function drawPickups(drawCtx, ch) {
      if (!ch || !ch.pickups) return;
      for (const p of ch.pickups) {
        if (p.collected) continue;
        drawCtx.drawImage(getPickupBadge(p.color), p.x - 24, p.y - 24);
        const elDef = p.elementId ? elementsById.get(p.elementId) : null;
        const sprInfo = elDef ? api.getElementSpriteInfo(elDef) : null;
        if (sprInfo && window.AssemblageVisuals) {
          const fw = Math.max(1, Number(sprInfo.frame.w || 1));
          const fh = Math.max(1, Number(sprInfo.frame.h || 1));
          const sc = 26 / Math.max(fw, fh);
          window.AssemblageVisuals.drawSpriteSheet(drawCtx, sprInfo.sheetId, p.x, p.y, {
            frameId: sprInfo.frameId,
            scale: sc,
            rot: cam.angle ? -cam.angle : 0,
            pixelated: sprInfo.isPixel,
          });
        } else if (p.icon) {
          drawCtx.save();
          drawCtx.font = '17px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
          drawCtx.textAlign = "center";
          drawCtx.textBaseline = "middle";
          drawCtx.fillStyle = "#ffffff";
          if (cam.angle) {
            drawCtx.translate(p.x, p.y);
            drawCtx.rotate(-cam.angle);
            drawCtx.fillText(p.icon, 0, 1);
          } else {
            drawCtx.fillText(p.icon, p.x, p.y + 1);
          }
          drawCtx.restore();
        } else {
          drawCtx.save();
          drawCtx.fillStyle = p.color;
          drawCtx.beginPath();
          drawCtx.moveTo(p.x, p.y - 6.5);
          drawCtx.lineTo(p.x + 5.5, p.y);
          drawCtx.lineTo(p.x, p.y + 6.5);
          drawCtx.lineTo(p.x - 5.5, p.y);
          drawCtx.closePath();
          drawCtx.fill();
          drawCtx.fillStyle = "rgba(255,255,255,0.85)";
          drawCtx.beginPath(); drawCtx.arc(p.x - 1.5, p.y - 2, 2, 0, Math.PI * 2); drawCtx.fill();
          drawCtx.restore();
        }
      }
    }

    function drawChunk(ch) {
      const env = api.getBiomeGeneratorEnv();
      const gen = api.getActiveBiomeGenerator(ch && ch.generator ? ch.generator : env.generator);
      if (gen && typeof gen.drawChunk === "function") {
        gen.drawChunk(ctx, ch, env);
        return;
      }
      // Fallback minimal si le fichier générateur n'est pas encore chargé
      const groundColA = state.groundColA;
      for (let ty = 0; ty < TILE_COUNT; ty++) {
        for (let tx = 0; tx < TILE_COUNT; tx++) {
          ctx.fillStyle = (ch.tiles && ch.tiles[ty * TILE_COUNT + tx]) || api.rgbStr(groundColA);
          ctx.fillRect(ch.ox + tx * TILE_SIZE, ch.oy + ty * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
        }
      }
      drawPickups(ctx, ch);
    }

    function drawAnchors(timeSec) {
      if (resolvedAnchorsById.size === 0) return;
      const { viewW, viewH, currentZoom } = state;
      const rawHW = (viewW * 0.5) / currentZoom;
      const rawHH = (viewH * 0.5) / currentZoom;
      let halfW, halfH;
      if (cam.angle) {
        const ac = Math.abs(Math.cos(cam.angle));
        const as = Math.abs(Math.sin(cam.angle));
        halfW = rawHW * ac + rawHH * as + 120;
        halfH = rawHW * as + rawHH * ac + 120;
      } else {
        halfW = rawHW + 120;
        halfH = rawHH + 120;
      }
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.6);

      for (const a of resolvedAnchorsById.values()) {
        if (!a.showOnMap) continue;
        if (a.x < cam.x - halfW || a.x > cam.x + halfW || a.y < cam.y - halfH || a.y > cam.y + halfH) continue;

        ctx.save();
        ctx.translate(a.x, a.y);
        if (cam.angle) ctx.rotate(-cam.angle);

        // Halo pulsant
        ctx.fillStyle = `rgba(250, 194, 76, ${(0.14 + pulse * 0.08).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(250, 199, 87, 0.38)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Badge sombre + anneau doré
        ctx.fillStyle = "rgba(0, 0, 0, 0.40)";
        ctx.beginPath();
        ctx.arc(0, 2, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(23, 28, 46, 0.92)";
        ctx.beginPath();
        ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(250, 194, 82, 0.92)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();

        // Emoji centré
        ctx.font = "20px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(a.emoji || "⚓", 0, 1);

        // Étiquette ID sous le badge
        if (a.id) {
          ctx.font = "600 11px system-ui, -apple-system, sans-serif";
          const tw = ctx.measureText(a.id).width;
          const pw = tw + 12;
          const ph = 16;
          ctx.fillStyle = "rgba(15, 20, 36, 0.80)";
          ctx.strokeStyle = "rgba(250, 194, 82, 0.45)";
          ctx.lineWidth = 1;
          ctx.fillRect(-pw * 0.5, 21, pw, ph);
          ctx.strokeRect(-pw * 0.5, 21, pw, ph);
          ctx.fillStyle = "rgba(255, 235, 184, 0.95)";
          ctx.fillText(a.id, 0, 29.5);
        }

        ctx.restore();
      }
    }

    function drawSpaceship(timeSec) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3);
      const sx = Number(world.ship?.x || 0);
      const sy = Number(world.ship?.y || 0);
      const flight = state.shipFlightAnim || null;
      const isPiloting = Boolean(state.shipPilotActive && !flight);
      const altitude = flight ? Math.max(0, Math.min(1, Number(flight.altitude || 0))) : (isPiloting ? 0.14 : 0);
      const thrusterPower = flight
        ? Math.max(0, Math.min(1, Number(flight.thrusterPower || 0)))
        : (isPiloting ? Math.max(0, Math.min(1, Number(world.ship?.thrusterPower || 0))) : 0);
      const dustP = flight ? Math.max(0, Math.min(1, Number(flight.dustProgress || 0))) : 0;
      const shakeAmp = flight ? Number(flight.shake || 0) : 0;
      const shakeX = shakeAmp > 0 ? Math.sin(timeSec * 68) * shakeAmp : 0;
      const shakeY = shakeAmp > 0 ? Math.cos(timeSec * 82) * shakeAmp : 0;

      // Ground shadow & takeoff/landing dust blast (anchored on the ground at sx, sy)
      ctx.save();
      ctx.translate(sx, sy);

      const shadowScale = Math.max(0.28, 1 - altitude * 0.62);
      const shadowAlpha = 0.38 * Math.max(0.05, 1 - altitude * 0.88);
      ctx.fillStyle = `rgba(0,0,0,${shadowAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(8 + altitude * 22, 12 + altitude * 28, 76 * shadowScale, 0, Math.PI * 2);
      ctx.fill();

      // Expanding ground shockwave / dust ring during ignition & touchdown
      if (flight && dustP > 0.01 && dustP < 0.99) {
        const ringAlpha = (1 - dustP) * 0.55;
        const ringR = 68 + dustP * 115;
        ctx.strokeStyle = `rgba(110, 240, 255, ${(ringAlpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 4 * (1 - dustP) + 1;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(210, 232, 248, ${(ringAlpha * 0.38).toFixed(3)})`;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + dustP * 0.4;
          const dist = 58 + dustP * 92 + (i % 2) * 14;
          const pr = (16 + (i % 3) * 6) * (1 - dustP * 0.55);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, Math.max(2, pr), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Hull transform (lifts upward & scales up as ship rises toward camera)
      const liftY = flight ? -altitude * 440 : (isPiloting ? -8 : 0);
      const shipScale = flight ? (1 + altitude * 0.62) : (isPiloting ? 1.03 : 1);
      const tilt = flight
        ? (flight.phase === "takeoff" ? altitude * 0.14 : -altitude * 0.1)
        : (isPiloting ? (Number(world.ship?.rot ?? (-Math.PI * 0.5)) + Math.PI * 0.5) : 0);

      ctx.save();
      ctx.translate(sx + shakeX, sy + liftY + shakeY);
      ctx.scale(shipScale, shipScale);
      if (tilt) ctx.rotate(tilt);

      // Thruster plasma glow & exhaust plume during flight
      if (thrusterPower > 0.02) {
        const flicker = 0.85 + 0.15 * Math.sin(timeSec * 45);
        const glowR = (84 + thrusterPower * 34) * flicker;
        const grad = ctx.createRadialGradient(0, 12, 18, 0, 18, glowR);
        grad.addColorStop(0, `rgba(180, 252, 255, ${(0.85 * thrusterPower).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(56, 224, 255, ${(0.52 * thrusterPower).toFixed(3)})`);
        grad.addColorStop(1, "rgba(56, 224, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 12, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Downward thruster flame cone
        const flameLen = (48 + altitude * 95) * thrusterPower * flicker;
        const flameGrad = ctx.createLinearGradient(0, 32, 0, 32 + flameLen);
        flameGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * thrusterPower).toFixed(3)})`);
        flameGrad.addColorStop(0.35, `rgba(89, 230, 255, ${(0.8 * thrusterPower).toFixed(3)})`);
        flameGrad.addColorStop(0.75, `rgba(255, 166, 77, ${(0.45 * thrusterPower).toFixed(3)})`);
        flameGrad.addColorStop(1, "rgba(255, 110, 64, 0)");
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-26, 36);
        ctx.quadraticCurveTo(0, 36 + flameLen * 1.15, 26, 36);
        ctx.closePath();
        ctx.fill();
      }

      // Halo
      const haloAlpha = thrusterPower > 0.05
        ? (0.35 + 0.35 * thrusterPower)
        : (state.isHoveredShip ? (0.28 + 0.16 * pulse) : (0.10 + 0.08 * pulse));
      ctx.strokeStyle = `rgba(89, 230, 255, ${haloAlpha})`;
      ctx.lineWidth = thrusterPower > 0.05 ? 4 : 3;
      ctx.beginPath(); ctx.arc(0, 0, 84 + pulse * 3, 0, Math.PI * 2); ctx.stroke();

      // Ramp (retracted while airborne or piloting)
      if (!isPiloting && (!flight || altitude < 0.04)) {
        ctx.fillStyle = "#4d5970";
        ctx.beginPath();
        ctx.moveTo(-18, 48); ctx.lineTo(18, 48); ctx.lineTo(24, 90); ctx.lineTo(-24, 90);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#8ca6c7"; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = "#333d52"; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const ry = 60 + i * 10;
          ctx.beginPath(); ctx.moveTo(-15, ry); ctx.lineTo(15, ry); ctx.stroke();
        }
      }

      // Struts
      for (const deg of [-150, -30]) {
        const a = deg * Math.PI / 180;
        const dx = Math.cos(a), dy = Math.sin(a);
        const px = -dy, py = dx;
        ctx.fillStyle = "#424d61";
        ctx.beginPath();
        ctx.moveTo(dx * 45 + px * 9, dy * 45 + py * 9);
        ctx.lineTo(dx * 82 + px * 6, dy * 82 + py * 6);
        ctx.lineTo(dx * 82 - px * 6, dy * 82 - py * 6);
        ctx.lineTo(dx * 45 - px * 9, dy * 45 - py * 9);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#66758f";
        ctx.beginPath(); ctx.arc(dx * 82, dy * 82, 8, 0, Math.PI * 2); ctx.fill();
      }

      // Top thruster fin
      ctx.fillStyle = "#525e75";
      ctx.beginPath();
      ctx.moveTo(-16, -56); ctx.lineTo(16, -56); ctx.lineTo(10, -82); ctx.lineTo(-10, -82);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(89, 217, 255, 0.75)";
      ctx.beginPath(); ctx.arc(0, -76, 6 + pulse * 1.5, 0, Math.PI * 2); ctx.fill();

      // Main hull
      ctx.fillStyle = "#8a99b3";
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#adbdd1";
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3d475c"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = "#61708a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 47, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#6b7a94"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
        ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
        ctx.stroke();
      }

      // Rim lights
      ctx.fillStyle = `rgba(71, 242, 224, ${0.65 + 0.35 * pulse})`;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 55, Math.sin(a) * 55, 4.2, 0, Math.PI * 2); ctx.fill();
      }

      // Cockpit dome
      ctx.fillStyle = "#29384d";
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2eadcf";
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(166, 245, 255, 0.65)";
      ctx.beginPath(); ctx.arc(-7, -7, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath(); ctx.arc(-10, -10, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawAlien(timeSec) {
      if (state.shipPilotActive) return;
      const flight = state.shipFlightAnim || null;
      let drawX = alien.x;
      let drawY = alien.y;
      let alienAlpha = 1;
      if (flight) {
        alienAlpha = Math.max(0, Math.min(1, Number(flight.alienAlpha || 0)));
        if (alienAlpha <= 0.01) return;
        const rampX = Number(world.ship?.x || 0);
        const rampY = Number(world.ship?.y || 0) + 74;
        const ease = 1 - Math.pow(1 - alienAlpha, 2);
        drawX = rampX + (alien.x - rampX) * ease;
        drawY = rampY + (alien.y - rampY) * ease;
      }
      ctx.save();
      if (alienAlpha < 0.999) ctx.globalAlpha = alienAlpha;
      ctx.translate(drawX, drawY);

      const stride = Math.sin(alien.walkCycle) * 5;
      const bob = Math.abs(Math.cos(alien.walkCycle)) * 1.5;
      const fx = Math.cos(alien.facing), fy = Math.sin(alien.facing);
      const rx = -fy, ry = fx;

      if (state.hasTarget && !api.isAnyUIOpen()) {
        const ltx = state.targetWorldX - alien.x;
        const lty = state.targetWorldY - alien.y;
        if (Math.hypot(ltx, lty) > 22) {
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6);
          ctx.strokeStyle = "rgba(107, 240, 224, 0.5)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(ltx, lty, 9 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(107, 240, 224, 0.65)";
          ctx.beginPath(); ctx.arc(ltx, lty, 3, 0, Math.PI * 2); ctx.fill();
        }
        const ax = fx * 30, ay = fy * 30;
        ctx.fillStyle = "rgba(115, 242, 217, 0.55)";
        ctx.beginPath();
        ctx.moveTo(ax + fx * 7, ay + fy * 7);
        ctx.lineTo(ax - fx * 2 + rx * 6, ay - fy * 2 + ry * 6);
        ctx.lineTo(ax - fx * 2 - rx * 6, ay - fy * 2 - ry * 6);
        ctx.closePath(); ctx.fill();
      } else if (state.useJoystick && state.joyActive && state.joyMag > 0 && !api.isAnyUIOpen()) {
        const ax = fx * 30, ay = fy * 30;
        ctx.fillStyle = "rgba(115, 242, 217, 0.55)";
        ctx.beginPath();
        ctx.moveTo(ax + fx * 7, ay + fy * 7);
        ctx.lineTo(ax - fx * 2 + rx * 6, ay - fy * 2 + ry * 6);
        ctx.lineTo(ax - fx * 2 - rx * 6, ay - fy * 2 - ry * 6);
        ctx.closePath(); ctx.fill();
      }

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath(); ctx.arc(3, 5, 17, 0, Math.PI * 2); ctx.fill();

      // Feet
      ctx.fillStyle = "#2e3857";
      ctx.beginPath(); ctx.arc(-rx * 7.5 + fx * stride, -ry * 7.5 + fy * stride, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx * 7.5 - fx * stride, ry * 7.5 - fy * stride, 5.2, 0, Math.PI * 2); ctx.fill();

      // Backpack & torso
      ctx.fillStyle = "#3d5c85";
      ctx.beginPath(); ctx.arc(-fx * 6, -fy * 6, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#527aa8";
      ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#293d5c"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.stroke();

      // Arms
      ctx.fillStyle = "#6bdb6b";
      ctx.beginPath(); ctx.arc(-rx * 13.5 - fx * stride * 0.6, -ry * 13.5 - fy * stride * 0.6, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx * 13.5 + fx * stride * 0.6, ry * 13.5 + fy * stride * 0.6, 4.5, 0, Math.PI * 2); ctx.fill();

      // Head
      const hx = fx * (2.5 + bob * 0.3);
      const hy = fy * (2.5 + bob * 0.3);
      ctx.fillStyle = "#5cd661";
      ctx.beginPath(); ctx.arc(hx, hy, 12.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(128, 240, 122, 0.75)";
      ctx.beginPath(); ctx.arc(hx - fx * 1.5 - rx * 2, hy - fy * 1.5 - ry * 2, 8.5, 0, Math.PI * 2); ctx.fill();

      // Antennae
      const sway = Math.sin(timeSec * 4.5 + alien.walkCycle * 0.5) * 2.2;
      for (const side of [-1, 1]) {
        const bx = hx + rx * 5.5 * side - fx * 4;
        const by = hy + ry * 5.5 * side - fy * 4;
        const tx = bx + rx * 5 * side - fx * 9 + rx * sway;
        const ty = by + ry * 5 * side - fy * 9 + ry * sway;
        ctx.strokeStyle = "#47b852"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = "#d1ff6b";
        ctx.beginPath(); ctx.arc(tx, ty, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      // Eyes
      const lex = hx + fx * 6.2 - rx * 4.6, ley = hy + fy * 6.2 - ry * 4.6;
      const rex = hx + fx * 6.2 + rx * 4.6, rey = hy + fy * 6.2 + ry * 4.6;
      ctx.fillStyle = "#0f1424";
      ctx.beginPath(); ctx.arc(lex, ley, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rex, rey, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath(); ctx.arc(lex + fx - rx, ley + fy - ry, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rex + fx - rx, rey + fy - ry, 1.2, 0, Math.PI * 2); ctx.fill();

      const alienHitFlash = state.alienHitFlash;
      if (alienHitFlash > 0.01) {
        ctx.strokeStyle = `rgba(255, 118, 96, ${(alienHitFlash * 0.78).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 19 + (1 - alienHitFlash) * 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    function formatCompactMeters(meters) {
      const m = Math.max(0, Math.floor(meters));
      if (m < 1000) return `${m}m`;
      if (m < 10000) {
        const tenths = Math.floor(m / 100);
        const whole = Math.floor(tenths / 10);
        const dec = tenths % 10;
        return dec === 0 ? `${whole}K` : `${whole},${dec}K`;
      }
      if (m < 1000000) return `${Math.floor(m / 1000)}K`;
      if (m < 10000000) {
        const tenthsM = Math.floor(m / 100000);
        const wholeM = Math.floor(tenthsM / 10);
        const decM = tenthsM % 10;
        return decM === 0 ? `${wholeM}M` : `${wholeM},${decM}M`;
      }
      return `${Math.floor(m / 1000000)}M`;
    }

    function drawCompass() {
      if (!state.showCompass || api.isAnyUIOpen() || state.shipPilotActive) return;
      if (state.showShipCompassNeedle === false) return;
      const activeGen = api.getActiveBiomeGenerator();
      const customTarget = (activeGen && typeof activeGen.getCompassTarget === "function")
        ? activeGen.getCompassTarget(api.getBiomeGeneratorEnv())
        : null;
      if (!customTarget && api.isActiveSpaceshipHidden()) return;
      const { cx, cy, r } = api.getCompassLayout();
      const shipX = Number(world.ship?.x || 0);
      const shipY = Number(world.ship?.y || 0);
      const distPx = customTarget
        ? Math.hypot(customTarget.x - alien.x, customTarget.y - alien.y)
        : Math.hypot(shipX - alien.x, shipY - alien.y);
      const nearShip = customTarget ? distPx < 95 : distPx < 150;

      ctx.save();
      const screenCompassAngle = state.compassAngle + (cam.angle || 0);
      const dx = Math.cos(screenCompassAngle), dy = Math.sin(screenCompassAngle);
      const px = -dy, py = dx;

      // Subtle drop shadow behind needle (no circle around compass)
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.beginPath();
      ctx.moveTo(cx + 1.5 - dx * (r - 12), cy + 2.5 - dy * (r - 12));
      ctx.lineTo(cx + 1.5 + px * 8.5, cy + 2.5 + py * 8.5);
      ctx.lineTo(cx + 1.5 + dx * (r - 6), cy + 2.5 + dy * (r - 6));
      ctx.lineTo(cx + 1.5 - px * 8.5, cy + 2.5 - py * 8.5);
      ctx.closePath();
      ctx.fill();

      // Tail of needle
      ctx.fillStyle = "rgba(128, 156, 196, 0.92)";
      ctx.beginPath();
      ctx.moveTo(cx - dx * (r - 12), cy - dy * (r - 12));
      ctx.lineTo(cx + px * 5.5, cy + py * 5.5);
      ctx.lineTo(cx + dx * 2, cy + dy * 2);
      ctx.lineTo(cx - px * 5.5, cy - py * 5.5);
      ctx.closePath();
      ctx.fill();

      // Pointer tip toward target (custom mission objective or spaceship)
      ctx.fillStyle = customTarget
        ? (nearShip ? "#47f2c7" : (customTarget.color || "#ffb703"))
        : (nearShip ? "#47f2c7" : "#ff943d");
      ctx.beginPath();
      ctx.moveTo(cx + dx * (r - 6), cy + dy * (r - 6));
      ctx.lineTo(cx + px * 8, cy + py * 8);
      ctx.lineTo(cx - dx * 3, cy - dy * 3);
      ctx.lineTo(cx - px * 8, cy - py * 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(12, 18, 32, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Center pivot
      ctx.fillStyle = "#ebf5ff";
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1a293d";
      ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.fill();

      // Distance label
      ctx.font = "600 14px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const label = customTarget
        ? (nearShip ? (customTarget.label || "Objectif") : `${customTarget.label ? customTarget.label + " • " : ""}${Math.round(distPx / 18)} m`)
        : (nearShip ? "Vaisseau" : `${Math.round(distPx / 18)} m`);
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillText(label, cx + 1, cy + r + 5);
      ctx.fillStyle = "#dbf2ff";
      ctx.fillText(label, cx, cy + r + 4);
      ctx.restore();
    }

    function drawJoystick() {
      if (!state.useJoystick || !state.joyActive || api.isAnyUIOpen() || state.shipPilotActive) return;
      const { joyOriginX, joyOriginY, joyKnobX, joyKnobY, joyMag } = state;
      ctx.save();

      // Outer translucent base
      ctx.fillStyle = "rgba(18, 28, 46, 0.36)";
      ctx.beginPath();
      ctx.arc(joyOriginX, joyOriginY, JOY_MAX_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(82, 209, 245, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joyOriginX, joyOriginY, JOY_MAX_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle center dot
      ctx.fillStyle = "rgba(140, 234, 255, 0.38)";
      ctx.beginPath();
      ctx.arc(joyOriginX, joyOriginY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Direction stem
      if (joyMag > 0) {
        ctx.strokeStyle = "rgba(115, 242, 217, 0.45)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(joyOriginX, joyOriginY);
        ctx.lineTo(joyKnobX, joyKnobY);
        ctx.stroke();
      }

      // Knob glow + thumbstick
      ctx.fillStyle = "rgba(72, 214, 245, 0.22)";
      ctx.beginPath();
      ctx.arc(joyKnobX, joyKnobY, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(45, 168, 204, 0.86)";
      ctx.beginPath();
      ctx.arc(joyKnobX, joyKnobY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(166, 245, 255, 0.92)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joyKnobX, joyKnobY, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.beginPath();
      ctx.arc(joyKnobX - 5, joyKnobY - 5, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawWorld(timeSec) {
      const { viewW, viewH, currentZoom } = state;
      // World space
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(currentZoom, currentZoom);
      if (cam.angle) ctx.rotate(cam.angle);
      ctx.translate(-cam.x, -cam.y);

      const rawHW = (viewW * 0.5) / currentZoom;
      const rawHH = (viewH * 0.5) / currentZoom;
      let halfW, halfH;
      if (cam.angle) {
        const ac = Math.abs(Math.cos(cam.angle));
        const as = Math.abs(Math.sin(cam.angle));
        halfW = rawHW * ac + rawHH * as + CHUNK_SIZE;
        halfH = rawHW * as + rawHH * ac + CHUNK_SIZE;
      } else {
        halfW = rawHW + CHUNK_SIZE;
        halfH = rawHH + CHUNK_SIZE;
      }
      for (const ch of chunks.values()) {
        if (ch.ox + CHUNK_SIZE < cam.x - halfW || ch.ox > cam.x + halfW ||
            ch.oy + CHUNK_SIZE < cam.y - halfH || ch.oy > cam.y + halfH) continue;
        api.runHook("drawChunk", drawChunk, ch);
      }
      const worldGen = api.getActiveBiomeGenerator();
      const worldEnv = worldGen ? api.getBiomeGeneratorEnv(timeSec) : null;
      if (worldGen && typeof worldGen.drawWorldBefore === "function") {
        worldGen.drawWorldBefore(ctx, timeSec, worldEnv);
      }
      api.runHook("drawGroundAfter", () => {}, timeSec);
      api.runHook("drawAnchors", drawAnchors, timeSec);
      if (state.shipPilotActive && typeof api.drawShipPilotWorldEffects === "function") {
        api.drawShipPilotWorldEffects(ctx);
      }
      const depth2dSvc = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.depth2d;
      const depth2dSources = depth2dSvc && typeof depth2dSvc.getSources === "function"
        ? depth2dSvc.getSources()
        : (typeof window !== "undefined" ? window.Assemblage2DDepthSources : null);
      const cosA = cam.angle ? Math.cos(cam.angle) : 1;
      const sinA = cam.angle ? Math.sin(cam.angle) : 0;
      const depthOf2D = (wx, wy) => (wx - cam.x) * sinA + (wy - cam.y) * cosA;
      const depthItems = [];
      let seq = 0;
      if (!api.isActiveSpaceshipHidden()) {
        const shipFlight = state.shipFlightAnim || null;
        const shipAirBoost = (shipFlight && Number(shipFlight.altitude || 0) > 0.05) ? 10000 : 0;
        depthItems.push({
          depth: depthOf2D(Number(world.ship?.x || 0), Number(world.ship?.y || 0)) + shipAirBoost,
          order: seq++,
          draw: () => api.runHook("drawSpaceship", drawSpaceship, timeSec),
        });
      }
      depthItems.push({
        depth: depthOf2D(alien.x, alien.y),
        order: seq++,
        draw: () => api.runHook("drawAlien", drawAlien, timeSec),
      });
      const push2D = (yPos, drawFn, xPos) => {
        if (typeof drawFn !== "function") return;
        const wy = Number(yPos) || 0;
        const wx = (xPos !== undefined && xPos !== null) ? (Number(xPos) || 0) : cam.x;
        depthItems.push({ depth: depthOf2D(wx, wy), order: seq++, draw: () => drawFn(ctx, timeSec) });
      };
      const hasCollect2D = Boolean(world.worldEntities && typeof world.worldEntities.collect2D === "function");
      if (hasCollect2D) {
        world.worldEntities.collect2D(push2D);
      }
      if (depth2dSources && depth2dSources.size > 0) {
        for (const collectFn of depth2dSources.values()) {
          try { collectFn(push2D); } catch (_) {}
        }
      }
      depthItems.sort((a, b) => (a.depth - b.depth) || (a.order - b.order));
      for (let i = 0; i < depthItems.length; i++) {
        depthItems[i].draw();
      }
      if (worldGen && typeof worldGen.drawWorldAfter === "function") {
        worldGen.drawWorldAfter(ctx, timeSec, worldEnv);
      }
      if (hasCollect2D && typeof world.worldEntities.drawEffects2D === "function") {
        world.worldEntities.drawEffects2D(ctx, timeSec);
      } else {
        world.worldEntities.drawAll(ctx, timeSec);
      }
      api.runHook("drawWorldAfter", () => {}, timeSec);
      ctx.restore();
    }

    function drawShipFlightOverlay(timeSec) {
      const flight = state.shipFlightAnim;
      if (!flight) return;
      const { viewW, viewH } = state;
      const fade = Math.max(0, Math.min(1, Number(flight.fadeAlpha || 0)));
      if (fade > 0.01) {
        ctx.save();
        ctx.globalAlpha = fade;
        const bg = ctx.createLinearGradient(0, 0, 0, viewH);
        bg.addColorStop(0, "#050716");
        bg.addColorStop(0.5, "#0b1430");
        bg.addColorStop(1, "#060918");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, viewW, viewH);

        // Animated warp star streaks
        const stars = Array.isArray(flight.stars) ? flight.stars : [];
        ctx.lineCap = "round";
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          const sx = st.x * viewW;
          const sy = ((st.y + flight.t * st.speed * 1.45) % 1.2 - 0.1) * viewH;
          ctx.strokeStyle = `rgba(155, 240, 255, ${(st.alpha * fade).toFixed(3)})`;
          ctx.lineWidth = st.speed > 1.5 ? 2.2 : 1.3;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + st.len);
          ctx.stroke();
        }

        // Cruising mini-ship icon in center during transit
        const cx = viewW * 0.5;
        const cy = viewH * 0.46 + Math.sin(timeSec * 14) * 4;
        const glow = ctx.createRadialGradient(cx, cy + 16, 4, cx, cy + 20, 62);
        glow.addColorStop(0, "rgba(120, 242, 255, 0.72)");
        glow.addColorStop(1, "rgba(120, 242, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 62, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#adbdd1";
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#59e6ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#2eadcf";
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();

        // Destination pill
        const label = flight.phase === "takeoff"
          ? `🚀 Décollage vers ${flight.destinationLabel}…`
          : `🛸 Approche : ${flight.destinationLabel}`;
        ctx.font = "800 15px system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(label).width;
        const pw = Math.min(viewW - 36, tw + 36);
        const ph = 38;
        const px = (viewW - pw) * 0.5;
        const py = cy + 58;
        ctx.fillStyle = "rgba(10, 18, 40, 0.88)";
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, ph * 0.5);
        ctx.fill();
        ctx.strokeStyle = flight.destinationAccent || "rgba(92, 235, 201, 0.75)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#e8fbff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, viewW * 0.5, py + ph * 0.5 + 0.5, pw - 20);
        ctx.restore();
      }
    }

    const MAX_GLITCH_SLICES = 5;
    const glitchSlices = [];
    for (let i = 0; i < MAX_GLITCH_SLICES; i++) {
      glitchSlices.push({ yRatio: 0, hPx: 3, xRatio: 0, wRatio: 1, kind: 0, shiftPx: 0 });
    }
    const videoGlitchState = {
      remaining: 0,
      duration: 0.18,
      intensity: 0.6,
      stepTimer: 0,
      activeCount: 0,
      lastTriggerMs: 0,
    };
    const reducedMotionQuery = (typeof window !== "undefined" && typeof window.matchMedia === "function")
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    function reseedGlitchSlices(intensity) {
      const reduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
      const saver = Boolean(state.batterySaver);
      const count = reduced
        ? 1
        : (saver
          ? Math.min(3, Math.max(2, Math.round(intensity * 3)))
          : Math.min(MAX_GLITCH_SLICES, Math.max(2, Math.round(2 + intensity * 3))));
      videoGlitchState.activeCount = count;
      for (let i = 0; i < count; i++) {
        const s = glitchSlices[i];
        s.yRatio = 0.06 + Math.random() * 0.86;
        s.hPx = reduced ? 2 : (2 + Math.floor(Math.random() * 5));
        const fullWidth = reduced || Math.random() < 0.35;
        s.xRatio = fullWidth ? 0 : (Math.random() * 0.28);
        s.wRatio = fullWidth ? 1 : (0.45 + Math.random() * 0.55);
        // 0 = cyan, 1 = magenta, 2 = dark dropout
        s.kind = reduced ? 0 : (i === 0 ? 0 : (i === 1 ? 1 : (Math.random() < 0.38 ? 2 : (i & 1))));
        s.shiftPx = reduced ? 0 : ((Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 6));
      }
    }

    function triggerVideoGlitch(opts = {}) {
      const nowMs = (typeof performance !== "undefined" && typeof performance.now === "function")
        ? performance.now()
        : Date.now();
      const intensity = Math.max(0.15, Math.min(1.0, Number(opts.intensity ?? 0.62) || 0.62));
      const duration = Math.max(0.08, Math.min(0.38, Number(opts.duration ?? 0.18) || 0.18));
      // Anti-doublon si plusieurs sources audio émettent en même temps
      if ((nowMs - videoGlitchState.lastTriggerMs) < 45 && intensity <= videoGlitchState.intensity + 0.05) {
        return;
      }
      videoGlitchState.lastTriggerMs = nowMs;
      videoGlitchState.duration = Math.max(videoGlitchState.remaining, duration);
      videoGlitchState.remaining = videoGlitchState.duration;
      videoGlitchState.intensity = Math.max(videoGlitchState.intensity * 0.5, intensity);
      videoGlitchState.stepTimer = state.batterySaver ? 0.072 : 0.048;
      reseedGlitchSlices(videoGlitchState.intensity);
    }

    function drawVideoGlitchOverlay(dt) {
      if (videoGlitchState.remaining <= 0) return;
      const stepDt = dt > 0 ? dt : 0;
      videoGlitchState.remaining -= stepDt;
      if (videoGlitchState.remaining <= 0) {
        videoGlitchState.remaining = 0;
        videoGlitchState.intensity = 0;
        return;
      }

      const reduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
      const saver = Boolean(state.batterySaver);
      if (stepDt > 0) {
        videoGlitchState.stepTimer -= stepDt;
        if (videoGlitchState.stepTimer <= 0) {
          videoGlitchState.stepTimer = saver ? 0.072 : 0.048;
          reseedGlitchSlices(videoGlitchState.intensity);
        }
      }

      const { viewW, viewH } = state;
      if (!viewW || !viewH) return;
      const fade = Math.min(1, videoGlitchState.remaining / Math.max(0.05, videoGlitchState.duration * 0.55));
      const env = fade * videoGlitchState.intensity;
      if (env <= 0.015) return;

      ctx.save();
      // Frange chromatique ultra-légère sur les bords (2 fillRect, zéro readback GPU)
      if (!reduced) {
        const edgeW = env > 0.55 ? 3 : 2;
        ctx.globalAlpha = 0.16 * env;
        ctx.fillStyle = "#38f2e6";
        ctx.fillRect(0, 0, edgeW, viewH);
        ctx.fillStyle = "#ff4c8a";
        ctx.fillRect(viewW - edgeW, 0, edgeW, viewH);
      }

      const count = videoGlitchState.activeCount;
      for (let i = 0; i < count; i++) {
        const s = glitchSlices[i];
        const y = (s.yRatio * viewH) | 0;
        const x = ((s.xRatio * viewW) + s.shiftPx) | 0;
        const w = (s.wRatio * viewW) | 0;
        if (s.kind === 2) {
          ctx.globalAlpha = 0.24 * env;
          ctx.fillStyle = "#0a0816";
          ctx.fillRect(0, y, viewW, s.hPx);
        } else {
          ctx.globalAlpha = (reduced ? 0.12 : 0.22) * env;
          ctx.fillStyle = s.kind === 0 ? "#38f2e6" : "#ff4c8a";
          ctx.fillRect(x, y, w, s.hPx);
          if (i === 0 && !reduced && !saver) {
            ctx.globalAlpha = 0.24 * env;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x, y, w, 1);
          }
        }
      }
      ctx.restore();
    }

    return {
      drawPickups,
      drawChunk,
      drawAnchors,
      drawSpaceship,
      drawAlien,
      formatCompactMeters,
      drawCompass,
      drawJoystick,
      drawWorld,
      drawShipFlightOverlay,
      triggerVideoGlitch,
      drawVideoGlitchOverlay,
    };
  };
})();
