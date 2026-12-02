// Générateur de terrain et cour royale astrale pour 3 Choix (config/biomes/3choix/3choix_map.js)
(function () {
  const T = (window.TroisChoixBiome = window.TroisChoixBiome || {});
  const PLAY_POS = { x: 165, y: -35, r: 58 };
  const EDIT_POS = { x: -165, y: -35, r: 46 };

  function hash2(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  function createInitialState() {
    return {
      seed: 202633,
      hasAutoLaunched: false,
      launchPending: false,
      padCooldown: 0,
    };
  }

  function sampleElev(wx, wy, state) {
    const seed = (state && state.seed) || 202633;
    return valueNoise(wx * 0.0025, wy * 0.0025, seed + 17);
  }

  function sampleBiome(wx, wy, state) {
    const seed = (state && state.seed) || 202633;
    return valueNoise(wx * 0.0014, wy * 0.0014, seed + 53);
  }

  function sampleDetail(wx, wy, state) {
    const seed = (state && state.seed) || 202633;
    return valueNoise(wx * 0.015, wy * 0.015, seed + 101);
  }

  function sampleGroundColor(wx, wy, state) {
    const d = sampleDetail(wx, wy, state);
    const b = sampleBiome(wx, wy, state);
    if (Math.hypot(wx - PLAY_POS.x, wy - PLAY_POS.y) < 130) {
      return d > 0.5 ? "#3b235a" : "#2d1a47";
    }
    if (Math.hypot(wx - EDIT_POS.x, wy - EDIT_POS.y) < 110) {
      return d > 0.5 ? "#1e3a5f" : "#172554";
    }
    if (Math.abs(wy + 35) < 42 && Math.abs(wx) < 220) {
      return d > 0.5 ? "#4c1d95" : "#5b21b6";
    }
    if (b > 0.62) return d > 0.5 ? "#31234a" : "#261b3b";
    if (b < 0.34) return d > 0.5 ? "#1e293b" : "#16263b";
    return d > 0.5 ? "#242042" : "#1e1b38";
  }

  function generateChunk(cx, cy, env, state) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const TILE_COUNT = (env && env.TILE_COUNT) || 8;
    const subCount = TILE_COUNT * 2;
    const subSize = CHUNK_SIZE / subCount;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const tiles = new Array(subCount * subCount);

    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        const wx = ox + (tx + 0.5) * subSize;
        const wy = oy + (ty + 0.5) * subSize;
        tiles[ty * subCount + tx] = sampleGroundColor(wx, wy, state);
      }
    }

    return {
      cx,
      cy,
      ox,
      oy,
      generator: "3choix/biome_3choix",
      theme: "3choix",
      accent: [245, 158, 11],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      pickups: [],
      colliders: [],
    };
  }

  function drawChunk(ctx, ch) {
    const subCount = ch.subCount || 16;
    const subSize = ch.subSize || 32;
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        ctx.fillStyle = ch.tiles[ty * subCount + tx];
        ctx.fillRect(ch.ox + tx * subSize, ch.oy + ty * subSize, subSize + 0.7, subSize + 0.7);
      }
    }
  }

  function drawPad(ctx, pos, outerCol, innerCol, label, timeSec) {
    const pulse = 1 + Math.sin(timeSec * 3.6) * 0.045;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.fillStyle = outerCol;
    ctx.strokeStyle = "#120f24";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, pos.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = innerCol;
    ctx.beginPath();
    ctx.arc(0, 0, pos.r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, 4);
    ctx.restore();
  }

  function drawWorldGround(ctx, timeSec) {
    // Tapis d'apparat reliant les deux dalles
    ctx.save();
    ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(EDIT_POS.x, PLAY_POS.y - 18, PLAY_POS.x - EDIT_POS.x, 36, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawPad(ctx, PLAY_POS, "#fbbf24", "#b45309", "▶ JOUER", timeSec);
    drawPad(ctx, EDIT_POS, "#38bdf8", "#1d4ed8", "✏️ ÉDITER", timeSec + 1.2);
  }

  function drawWorldProps(ctx, timeSec) {
    const advisors = [
      { x: PLAY_POS.x - 68, y: PLAY_POS.y - 44, col: "#fbbf24", ph: 0 },
      { x: PLAY_POS.x + 68, y: PLAY_POS.y - 44, col: "#f87171", ph: 1.2 },
      { x: PLAY_POS.x + 70, y: PLAY_POS.y + 46, col: "#a78bfa", ph: 2.3 },
      { x: PLAY_POS.x - 70, y: PLAY_POS.y + 46, col: "#4ade80", ph: 3.4 },
    ];
    for (const a of advisors) {
      const bob = Math.sin(timeSec * 3.5 + a.ph) * 4;
      ctx.save();
      ctx.fillStyle = a.col;
      ctx.strokeStyle = "#0f1024";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(a.x, a.y + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#120f24";
    ctx.lineWidth = 4;
    ctx.strokeText("👑 TRÔNE DU CONSEIL (3 CHOIX)", PLAY_POS.x, PLAY_POS.y - 74);
    ctx.fillText("👑 TRÔNE DU CONSEIL (3 CHOIX)", PLAY_POS.x, PLAY_POS.y - 74);
    ctx.strokeText("📜 PUPITRE D'ÉDITION", EDIT_POS.x, EDIT_POS.y - 62);
    ctx.fillText("📜 PUPITRE D'ÉDITION", EDIT_POS.x, EDIT_POS.y - 62);
    ctx.restore();
  }

  T.map = {
    PLAY_POS,
    EDIT_POS,
    createInitialState,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldGround,
    drawWorldProps,
  };
})();
