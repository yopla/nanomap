// Terrain de Bric-Broc + décors interactifs tactiles (TV CRT, bidons, néons, ressorts, flaques d'huile).
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  function sampleBiome(wx, wy, env) {
    const scale = (env && env.biomeScale) || 1.0;
    const seed = (env && env.worldSeed) || 202699;
    return U.fbm2D(wx / (640 * scale), wy / (640 * scale), seed + 17, 3);
  }

  function sampleElev(wx, wy, env) {
    const scale = (env && env.biomeScale) || 1.0;
    const seed = (env && env.worldSeed) || 202699;
    return U.fbm2D(wx / (360 * scale), wy / (360 * scale), seed + 59, 3);
  }

  function sampleDetail(wx, wy, env) {
    const seed = (env && env.worldSeed) || 202699;
    return U.valueNoise2D(wx / 96, wy / 96, seed + 97);
  }

  function sampleGroundColor(wx, wy, env) {
    const colA = (env && env.groundColA) || [42, 38, 46];   // bitume/terre sombre
    const colB = (env && env.groundColB) || [64, 48, 38];   // terre rouillée
    const colC = (env && env.groundColC) || [32, 46, 52];   // métal/huile bleuté
    const b = sampleBiome(wx, wy, env);
    const d = sampleDetail(wx, wy, env);
    let c = b < 0.5 ? U.mixRgb(colA, colB, b * 2) : U.mixRgb(colB, colC, (b - 0.5) * 2);
    const grain = (d - 0.5) * 14;
    return [U.clamp(c[0] + grain, 12, 235), U.clamp(c[1] + grain, 12, 235), U.clamp(c[2] + grain, 12, 235)];
  }

  // Génère un chunk de terrain + décors interactifs
  function generateTerrainData(cx, cy, env, rng, toyZones) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const subCount = 8;
    const subSize = CHUNK_SIZE / subCount;
    const tiles = [];

    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        const wx = ox + (tx + 0.5) * subSize;
        const wy = oy + (ty + 0.5) * subSize;
        const rgb = sampleGroundColor(wx, wy, env);
        tiles.push({
          x: ox + tx * subSize,
          y: oy + ty * subSize,
          w: subSize + 1,
          h: subSize + 1,
          color: U.rgbStr(rgb),
        });
      }
    }

    // Plaques métalliques et chemins de ferraille au sol (purement décoratifs)
    const plates = [];
    const plateCount = 4 + Math.floor(rng() * 5);
    for (let i = 0; i < plateCount; i++) {
      plates.push({
        x: ox + 32 + rng() * (CHUNK_SIZE - 64),
        y: oy + 32 + rng() * (CHUNK_SIZE - 64),
        w: 28 + rng() * 54,
        h: 18 + rng() * 34,
        rot: (rng() - 0.5) * 1.4,
        color: rng() < 0.5 ? "rgba(120, 82, 54, 0.24)" : "rgba(86, 98, 118, 0.22)",
        rust: rng() < 0.6,
      });
    }

    // Décors interactifs (on évite le vaisseau (0,0) et les zones jouets)
    const props = [];
    const colliders = [];
    const propTypes = ["crt", "barrel", "neon", "spring", "puddle", "gear"];
    const targetProps = 8 + Math.floor(rng() * 5);

    function isSpotFree(x, y, r) {
      if (Math.hypot(x, y) < 165 + r) return false;
      if (Array.isArray(toyZones)) {
        for (const z of toyZones) {
          const zr = (z.shape && z.shape.maxR) ? z.shape.maxR : z.radius;
          if (Math.hypot(x - z.x, y - z.y) < zr + r + 26) return false;
        }
      }
      for (const p of props) {
        if (Math.hypot(x - p.x, y - p.y) < p.r + r + 22) return false;
      }
      return true;
    }

    for (let i = 0; i < targetProps; i++) {
      const kind = propTypes[Math.floor(rng() * propTypes.length)];
      const r = kind === "puddle" ? 28 + rng() * 14 : (kind === "neon" ? 24 : 18 + rng() * 8);
      for (let attempt = 0; attempt < 12; attempt++) {
        const px = ox + 36 + rng() * (CHUNK_SIZE - 72);
        const py = oy + 36 + rng() * (CHUNK_SIZE - 72);
        if (!isSpotFree(px, py, r)) continue;
        const prop = {
          id: `${cx}_${cy}_${i}`,
          kind,
          x: px,
          y: py,
          r,
          rot: (rng() - 0.5) * Math.PI * 2,
          colorIdx: Math.floor(rng() * 5),
          state: rng() < 0.5 ? 1 : 0,
          wobble: 0,
          wobbleVel: 0,
          flash: 0,
          spin: 0,
          spinVel: (rng() - 0.5) * 0.4,
          ripples: [],
        };
        props.push(prop);
        // Les bidons et CRT ont un petit collider léger
        if (kind === "barrel" || kind === "crt") {
          colliders.push({ x: px, y: py, r: r * 0.72 });
        }
        break;
      }
    }

    // Pickups classiques (ressources de niveau 1) hors zones jouets
    const pickups = [];
    const spawnPool = (env && Array.isArray(env.spawnableElements) && env.spawnableElements.length > 0)
      ? env.spawnableElements
      : [];
    if (spawnPool.length > 0 && rng() < 0.72) {
      const nPick = 1 + Math.floor(rng() * 2);
      for (let i = 0; i < nPick; i++) {
        const px = ox + 40 + rng() * (CHUNK_SIZE - 80);
        const py = oy + 40 + rng() * (CHUNK_SIZE - 80);
        if (!isSpotFree(px, py, 16)) continue;
        const el = spawnPool[Math.floor(rng() * spawnPool.length)];
        if (el && el.id) {
          pickups.push({
            id: `dump_p_${cx}_${cy}_${i}`,
            elementId: el.id,
            x: px,
            y: py,
            collected: false,
            bobPhase: rng() * Math.PI * 2,
          });
        }
      }
    }

    return {
      subCount,
      subSize,
      tiles,
      plates,
      props,
      pickups,
      colliders,
    };
  }

  const NEON_COLORS = ["#38bdf8", "#f472b6", "#4ade80", "#facc15", "#c084fc"];
  const BARREL_COLORS = ["#dc2626", "#2563eb", "#16a34a", "#d97706", "#7c3aed"];
  const CRT_FACES = ["^‿^", "o_O", "★‿★", ">_<", "⚡‿⚡"];

  function drawTerrainChunk(ctx, ch, env) {
    if (!ch || !ch.tiles) return;
    for (let i = 0; i < ch.tiles.length; i++) {
      const t = ch.tiles[i];
      ctx.fillStyle = t.color;
      ctx.fillRect(t.x, t.y, t.w, t.h);
    }

    // Plaques de tôle au sol
    if (ch.plates) {
      for (let i = 0; i < ch.plates.length; i++) {
        const pl = ch.plates[i];
        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.rotate(pl.rot);
        ctx.fillStyle = pl.color;
        ctx.fillRect(-pl.w * 0.5, -pl.h * 0.5, pl.w, pl.h);
        ctx.strokeStyle = pl.rust ? "rgba(180, 95, 45, 0.3)" : "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-pl.w * 0.5, -pl.h * 0.5, pl.w, pl.h);
        ctx.restore();
      }
    }

    // Pickups natifs Assemblage
    if (env && typeof env.drawPickups === "function") {
      env.drawPickups(ctx, ch, env.timeSec || 0);
    }
  }

  function updateProps(props, dt) {
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 3.2);
      // Ressort de wobble
      const force = -180 * p.wobble - 11 * p.wobbleVel;
      p.wobbleVel += force * dt;
      p.wobble += p.wobbleVel * dt;
      if (Math.abs(p.wobble) < 0.001 && Math.abs(p.wobbleVel) < 0.001) {
        p.wobble = 0;
        p.wobbleVel = 0;
      }
      if (p.kind === "gear") {
        p.spin += p.spinVel * dt;
        p.spinVel *= Math.exp(-1.6 * dt);
      }
      if (p.ripples.length > 0) {
        for (let k = p.ripples.length - 1; k >= 0; k--) {
          p.ripples[k].r += dt * 48;
          p.ripples[k].a -= dt * 1.1;
          if (p.ripples[k].a <= 0) p.ripples.splice(k, 1);
        }
      }
    }
  }

  function drawProps(ctx, props, timeSec) {
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      const scale = 1 + p.wobble * 0.28;
      ctx.scale(scale, 1 / Math.max(0.65, scale));

      if (p.kind === "puddle") {
        ctx.save();
        ctx.rotate(p.rot * 0.3);
        ctx.scale(1, 0.72);
        D.utils.drawRadialSprite(ctx, 0, 0, p.r, "dump_puddle", [
          [0, "rgba(56, 189, 248, 0.35)"],
          [0.5, "rgba(192, 132, 252, 0.28)"],
          [1, "rgba(15, 23, 42, 0.55)"],
        ], -0.15, -0.15, 0.1);
        ctx.restore();
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.72, p.rot * 0.3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(103, 232, 249, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        for (const rip of p.ripples) {
          ctx.strokeStyle = `rgba(125, 211, 252, ${rip.a.toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, rip.r, rip.r * 0.72, p.rot * 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (p.kind === "crt") {
        ctx.rotate(p.rot * 0.15 + p.wobble * 0.2);
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-18, -15, 36, 30, 5);
        ctx.fill();
        ctx.stroke();
        const col = NEON_COLORS[(p.colorIdx + p.state) % NEON_COLORS.length];
        ctx.fillStyle = p.flash > 0 ? "#ffffff" : "#0b1320";
        ctx.fillRect(-13, -10, 26, 18);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-13, -10, 26, 18);
        ctx.fillStyle = col;
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(CRT_FACES[p.state % CRT_FACES.length], 0, -1);
      } else if (p.kind === "barrel") {
        ctx.rotate(p.wobble * 0.25);
        const bc = BARREL_COLORS[p.colorIdx % BARREL_COLORS.length];
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.arc(3, 5, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.flash > 0.2 ? "#fde047" : bc;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.arc(-4, -3, p.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "neon") {
        ctx.rotate(p.rot);
        const col = NEON_COLORS[p.colorIdx % NEON_COLORS.length];
        const on = p.state % 2 === 1;
        ctx.lineCap = "round";
        if (on) {
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.28 + 0.1 * Math.sin(timeSec * 8 + p.x);
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(-20, 0);
          ctx.lineTo(20, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = on ? col : "#475569";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(-23, -4, 5, 8);
        ctx.fillRect(18, -4, 5, 8);
      } else if (p.kind === "spring") {
        const stretch = 1 + p.wobble * 0.55;
        ctx.strokeStyle = p.flash > 0 ? "#facc15" : "#cbd5e1";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          const a = t * Math.PI * 5;
          const rad = (4 + t * 12) * stretch;
          const sx = Math.cos(a) * rad;
          const sy = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      } else if (p.kind === "gear") {
        ctx.rotate(p.spin);
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = p.flash > 0 ? "#fbbf24" : "#334155";
        ctx.lineWidth = 2;
        const teeth = 8;
        ctx.beginPath();
        for (let k = 0; k < teeth * 2; k++) {
          const a = (k / (teeth * 2)) * Math.PI * 2;
          const rad = k % 2 === 0 ? p.r : p.r * 0.72;
          const gx = Math.cos(a) * rad;
          const gy = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function interactProp(prop, spawnSparks) {
    prop.flash = 1.0;
    if (prop.kind === "puddle") {
      prop.ripples.push({ r: 5, a: 0.9 });
      if (D.audio) D.audio.playPop(460);
      if (spawnSparks) spawnSparks(prop.x, prop.y, "#67e8f9", 7);
    } else if (prop.kind === "crt") {
      prop.state = (prop.state + 1) % CRT_FACES.length;
      prop.wobbleVel += 12;
      if (D.audio) D.audio.playNote(prop.state / CRT_FACES.length, "square", 0.06);
      if (spawnSparks) spawnSparks(prop.x, prop.y, NEON_COLORS[prop.state % NEON_COLORS.length], 6);
    } else if (prop.kind === "barrel") {
      prop.wobbleVel += 16;
      if (D.audio) D.audio.playClang();
      if (spawnSparks) spawnSparks(prop.x, prop.y, "#fbbf24", 9);
    } else if (prop.kind === "neon") {
      prop.state = (prop.state + 1) % 2;
      prop.wobbleVel += 8;
      if (D.audio) D.audio.playZap();
      if (spawnSparks) spawnSparks(prop.x, prop.y, NEON_COLORS[prop.colorIdx % NEON_COLORS.length], 8);
    } else if (prop.kind === "spring") {
      prop.wobbleVel += 24;
      if (D.audio) D.audio.playBoing();
      if (spawnSparks) spawnSparks(prop.x, prop.y, "#facc15", 8);
    } else if (prop.kind === "gear") {
      prop.spinVel += (Math.random() < 0.5 ? 1 : -1) * 14;
      prop.wobbleVel += 10;
      if (D.audio) D.audio.playClang();
      if (spawnSparks) spawnSparks(prop.x, prop.y, "#fb923c", 7);
    }
  }

  D.terrain = {
    sampleBiome,
    sampleElev,
    sampleDetail,
    sampleGroundColor,
    generateTerrainData,
    drawTerrainChunk,
    updateProps,
    drawProps,
    interactProp,
  };
})();
