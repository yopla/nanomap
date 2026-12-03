// Carte, terrain du parc, validation de pose et rendu des 20 structures (config/biomes/astropark/astropark_map.js)
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});

  const PARK_RADIUS = 1750;
  const PORTAL_CLEAR_RADIUS = 235;
  const POND = { x: 420, y: -420, rx: 145, ry: 105 };
  const AURA_RADIUS = 320;
  const SPRITE_SHEET_ID = "astropark_structures";

  let fallbackSpriteSheet = null;
  let spriteLoadPromise = null;

  function ensureSprites(assetBase = "") {
    if (spriteLoadPromise) return spriteLoadPromise;
    spriteLoadPromise = (async () => {
      const av = typeof window !== "undefined" ? window.AssemblageVisuals : null;
      if (av && typeof av.ensureSpriteSheet === "function") {
        try {
          const ok = await av.ensureSpriteSheet(SPRITE_SHEET_ID);
          if (ok) return true;
        } catch (_e) {}
      }
      if (typeof fetch !== "function" || typeof Image === "undefined") return false;
      try {
        const base = String(assetBase || "");
        const isHttp = typeof window !== "undefined" && (window.location.protocol === "http:" || window.location.protocol === "https:");
        const dirUrl = `${base}config/visuals/sprites/`;
        const jsonUrl = `${dirUrl}${SPRITE_SHEET_ID}.json${isHttp ? `?_ts=${Date.now()}` : ""}`;
        const resp = await fetch(jsonUrl, { cache: "no-store" });
        if (!resp.ok) return false;
        const meta = await resp.json();
        if (!meta || !Array.isArray(meta.frames)) return false;
        const img = await new Promise((resolve) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = `${dirUrl}${meta.image || `${SPRITE_SHEET_ID}.webp`}`;
        });
        if (!img) return false;
        const framesById = new Map();
        for (const fr of meta.frames) {
          if (fr && fr.id) framesById.set(String(fr.id).trim(), fr);
        }
        fallbackSpriteSheet = { img, meta, framesById };
        return true;
      } catch (_e) {
        return false;
      }
    })();
    return spriteLoadPromise;
  }

  function getSpriteFrame(structId) {
    if (!structId) return null;
    const av = typeof window !== "undefined" ? window.AssemblageVisuals : null;
    if (av && typeof av.getSpriteSheet === "function") {
      const entry = av.getSpriteSheet(SPRITE_SHEET_ID);
      if (entry && entry.img && entry.framesById) {
        const fr = entry.framesById.get(structId);
        if (fr) return { img: entry.img, frame: fr };
      }
    }
    if (fallbackSpriteSheet && fallbackSpriteSheet.img && fallbackSpriteSheet.framesById) {
      const fr = fallbackSpriteSheet.framesById.get(structId);
      if (fr) return { img: fallbackSpriteSheet.img, frame: fr };
    }
    return null;
  }

  function getMiniGameSpriteFrame(structDef) {
    const skin = structDef && structDef.skin && typeof structDef.skin === "object" ? structDef.skin : null;
    if (!skin || !skin.sheetId) return null;
    const av = typeof window !== "undefined" ? window.AssemblageVisuals : null;
    if (!av || typeof av.getSpriteSheet !== "function") return null;
    const entry = av.getSpriteSheet(skin.sheetId);
    if (entry && entry.img && entry.meta && Array.isArray(entry.meta.frames) && entry.meta.frames.length > 0) {
      let idx = 0;
      if (skin.frameId && entry.frameIndexById && entry.frameIndexById.has(String(skin.frameId))) {
        idx = entry.frameIndexById.get(String(skin.frameId));
      }
      const fr = entry.meta.frames[idx] || entry.meta.frames[0];
      if (fr) return { img: entry.img, frame: fr };
    } else if (typeof av.ensureSpriteSheet === "function") {
      av.ensureSpriteSheet(skin.sheetId);
    }
    return null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hash2D(ix, iy, seed = 202629) {
    let h = (Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  const INK = "#14182b";
  const PLAZA_HUBS = [
    { x: 760, y: 0, r: 74 },
    { x: -760, y: 0, r: 74 },
    { x: 0, y: 760, r: 74 },
    { x: 0, y: -760, r: 74 },
    { x: 1320, y: 0, r: 64 },
    { x: -1320, y: 0, r: 64 },
    { x: 0, y: 1320, r: 64 },
    { x: 0, y: -1320, r: 64 },
  ];

  function isInPlazaHub(wx, wy, pad = 0) {
    for (let i = 0; i < PLAZA_HUBS.length; i++) {
      const h = PLAZA_HUBS[i];
      const dx = wx - h.x;
      const dy = wy - h.y;
      const rr = h.r + pad;
      if (dx * dx + dy * dy <= rr * rr) return true;
    }
    return false;
  }

  function isInPond(wx, wy, pad = 0) {
    const dx = (wx - POND.x) / (POND.rx + pad);
    const dy = (wy - POND.y) / (POND.ry + pad);
    return dx * dx + dy * dy <= 1;
  }

  function isPath(wx, wy) {
    const r = Math.hypot(wx, wy);
    if (r <= PORTAL_CLEAR_RADIUS) return true;
    if (isInPlazaHub(wx, wy, 4)) return true;
    if (Math.abs(wx) <= 50 && Math.abs(wy) <= PARK_RADIUS) return true;
    if (Math.abs(wy) <= 50 && Math.abs(wx) <= PARK_RADIUS) return true;
    if (Math.abs(r - 760) <= 44) return true;
    if (Math.abs(r - 1320) <= 44) return true;
    return false;
  }

  function getSectorTurfColors(wx, wy) {
    if (wx < 0 && wy < 0) return ["#1fa97a", "#26bd8a"]; // NW Bio-Jardin Stellaire
    if (wx >= 0 && wy < 0) return ["#19a08d", "#20b49f"]; // NE Secteur Aqua-Lagon
    if (wx < 0 && wy >= 0) return ["#209a7f", "#27ae90"]; // SW Quartier Rétro-Néon
    return ["#26ab73", "#2ec082"]; // SE Promenade Solaire
  }

  function isWalkable(wx, wy, _state) {
    if (Math.abs(wx) > PARK_RADIUS + 180 || Math.abs(wy) > PARK_RADIUS + 180) return false;
    if (isInPond(wx, wy, 4)) return false;
    return true;
  }

  function resolveTerrainConstraint(alien, prevX, prevY, state) {
    if (!alien) return;
    if (Math.abs(alien.x) > PARK_RADIUS + 140) alien.x = clamp(alien.x, -PARK_RADIUS - 140, PARK_RADIUS + 140);
    if (Math.abs(alien.y) > PARK_RADIUS + 140) alien.y = clamp(alien.y, -PARK_RADIUS - 140, PARK_RADIUS + 140);
    if (isInPond(alien.x, alien.y, 12)) {
      alien.x = prevX;
      alien.y = prevY;
    }
    if (state && Array.isArray(state.placements)) {
      for (const p of state.placements) {
        const minD = (p.radius || 46) * 0.58 + 14;
        const dx = alien.x - p.x;
        const dy = alien.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < minD) {
          if (d > 0.001) {
            alien.x = p.x + (dx / d) * minD;
            alien.y = p.y + (dy / d) * minD;
          } else {
            alien.x = prevX;
            alien.y = prevY;
          }
        }
      }
    }
  }

  function computeSynergyAt(wx, wy, placements, ignoreId = null) {
    let bonus = 0;
    let count = 0;
    for (const p of placements || []) {
      if (!p || (ignoreId && p.id === ignoreId)) continue;
      const def = A.tech ? A.tech.getStructureById(p.structId) : null;
      const ab = def ? Number(def.auraBonus || 0) : Number(p.auraBonus || 0);
      if (ab > 0 && Math.hypot(wx - p.x, wy - p.y) <= AURA_RADIUS) {
        bonus += ab;
        count++;
      }
    }
    return { bonus: Math.min(1.5, bonus), count };
  }

  function validatePlacement(wx, wy, structDef, state, ignoreId = null) {
    const r = Number(structDef?.radius || 48);
    if (Math.abs(wx) > PARK_RADIUS - r || Math.abs(wy) > PARK_RADIUS - r) {
      return { valid: false, reason: "Hors des limites constructibles du parc !", synergyBonus: 0, synergyCount: 0 };
    }
    if (Math.hypot(wx, wy) < PORTAL_CLEAR_RADIUS + r * 0.85) {
      return { valid: false, reason: "Trop près du portail d'entrée et du vaisseau.", synergyBonus: 0, synergyCount: 0 };
    }
    if (isInPond(wx, wy, r * 0.85)) {
      return { valid: false, reason: "Impossible de construire sur l'étang central.", synergyBonus: 0, synergyCount: 0 };
    }
    const list = (state && Array.isArray(state.placements)) ? state.placements : [];
    for (const other of list) {
      if (ignoreId && other.id === ignoreId) continue;
      const minSep = (other.radius || 48) + r + 16;
      if (Math.hypot(wx - other.x, wy - other.y) < minSep) {
        return { valid: false, reason: `Chevauche « ${other.name || other.structId} »`, synergyBonus: 0, synergyCount: 0 };
      }
    }
    const syn = computeSynergyAt(wx, wy, list, ignoreId);
    return {
      valid: true,
      reason: syn.count > 0
        ? `Emplacement valide • ✨ Synergie +${Math.round(syn.bonus * 100)}% (${syn.count} aura(s))`
        : "Emplacement prêt pour la construction !",
      synergyBonus: syn.bonus,
      synergyCount: syn.count,
    };
  }

  function createInitialState() {
    const techState = A.tech ? A.tech.createInitialTechState() : {
      builtIds: new Set(),
      builtCounts: {},
      unlockedIds: new Set(),
      newlyUnlockedIds: new Set(),
    };
    return {
      seed: 202629,
      credits: 220,
      totalEarned: 0,
      happiness: 78,
      parkRating: 1.0,
      placements: [],
      visitors: [],
      visitedActorIds: new Set(),
      actorShuffleBag: [],
      popups: [],
      particles: [],
      tech: techState,
      passiveTimer: 0,
      spawnTimer: 0.4,
      modalOpen: false,
      modalTab: "build",
      modalCategory: "all",
      savedGames: [],
      minimapOpen: false,
      minimapMode: "manage", // "place" | "move" | "manage"
      minimapStructId: null,
      minimapMoveId: null,
      inspectedTarget: null,
      unlockBanner: null,
      nextPlacementSeq: 1,
      lastSaveAt: 0,
    };
  }

  function sampleElev(wx, wy) {
    if (isInPond(wx, wy, 0)) return -0.4;
    if (isPath(wx, wy)) return 0.15;
    return 0.05 + 0.04 * Math.sin(wx * 0.005) * Math.cos(wy * 0.005);
  }

  function sampleBiome(wx, wy) {
    if (isInPond(wx, wy, 0)) return 2;
    if (isPath(wx, wy)) return 1;
    return 0;
  }

  function sampleDetail(wx, wy) {
    return hash2D(Math.floor(wx / 64), Math.floor(wy / 64));
  }

  function sampleGroundColor(wx, wy) {
    if (isInPond(wx, wy, 0)) return "#14b8d4";
    if (isPath(wx, wy)) return "#5a6e9c";
    if (Math.abs(wx) > PARK_RADIUS || Math.abs(wy) > PARK_RADIUS) return "#0e1228";
    const [colA, colB] = getSectorTurfColors(wx, wy);
    const checker = ((Math.floor(wx / 128) + Math.floor(wy / 128)) & 1) === 0;
    return checker ? colA : colB;
  }

  function drawStar4(ctx, x, y, rOuter, rInner) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? rOuter : rInner;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const deco = [];
    const spaceDeco = [];
    const paletteFlora = ["#ff5c8a", "#ffd166", "#38f2d4", "#c084fc", "#ff9f1c"];

    // Props à l'intérieur du parc (flore sci-fi cartoon, lampadaires holo, champignons lumineux, touffes)
    for (let i = 0; i < 14; i++) {
      const rx = hash2D(cx * 31 + i, cy * 17 + 3, 911);
      const ry = hash2D(cx * 19 + 7, cy * 29 + i, 577);
      const wx = ox + 30 + rx * (CHUNK_SIZE - 60);
      const wy = oy + 30 + ry * (CHUNK_SIZE - 60);
      if (Math.abs(wx) > PARK_RADIUS - 36 || Math.abs(wy) > PARK_RADIUS - 36) continue;
      if (isPath(wx, wy) || isInPond(wx, wy, 32)) continue;
      const kindRoll = hash2D(cx + i * 5, cy - i * 3, 1337);
      const colRoll = hash2D(cx * 7 + i * 11, cy * 13 - i, 4219);
      const col = paletteFlora[Math.floor(colRoll * paletteFlora.length) % paletteFlora.length];
      let kind = "tuft";
      if (kindRoll < 0.24) kind = "bush";
      else if (kindRoll < 0.48) kind = "crystal_flower";
      else if (kindRoll < 0.64) kind = "mushroom";
      else if (kindRoll < 0.78) kind = "lamp";
      deco.push({
        x: wx,
        y: wy,
        kind,
        color: col,
        r: 9 + (kindRoll * 13 % 8),
        phase: colRoll * Math.PI * 2,
      });
    }

    // Décor spatial cartoon à l'extérieur de la plateforme orbitale
    for (let i = 0; i < 11; i++) {
      const rx = hash2D(cx * 41 + i * 3, cy * 23 + 11, 2029);
      const ry = hash2D(cx * 27 + 5, cy * 37 + i * 7, 3079);
      const wx = ox + 20 + rx * (CHUNK_SIZE - 40);
      const wy = oy + 20 + ry * (CHUNK_SIZE - 40);
      if (Math.abs(wx) <= PARK_RADIUS + 42 && Math.abs(wy) <= PARK_RADIUS + 42) continue;
      const roll = hash2D(cx * 13 + i, cy * 19 - i, 7919);
      const colRoll = hash2D(cx * 5 + i * 9, cy * 11 + i, 5113);
      let kind = "star";
      if (roll < 0.14) kind = "nebula";
      else if (roll < 0.23) kind = "asteroid";
      else if (roll < 0.28) kind = "planet";
      else if (roll < 0.56) kind = "sparkle";
      spaceDeco.push({
        x: wx,
        y: wy,
        kind,
        r: kind === "nebula" ? (58 + colRoll * 75) : (kind === "planet" ? (18 + colRoll * 18) : (kind === "asteroid" ? (12 + colRoll * 14) : (2.2 + colRoll * 4.5))),
        color: paletteFlora[Math.floor(colRoll * paletteFlora.length) % paletteFlora.length],
        rot: colRoll * Math.PI * 2,
        phase: roll * Math.PI * 2,
      });
    }

    return {
      cx,
      cy,
      deco,
      spaceDeco,
      colliders: [],
      pickups: [],
    };
  }

  function drawChunk(ctx, ch, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = ch.cx * CHUNK_SIZE;
    const oy = ch.cy * CHUNK_SIZE;
    const t = Number(env && env.timeSec) || 0;

    // 1) Fond de tuiles : Vide spatial cosmique à l'extérieur, pelouse sci-fi cartoon à l'intérieur
    const step = 128;
    for (let ly = 0; ly < CHUNK_SIZE; ly += step) {
      for (let lx = 0; lx < CHUNK_SIZE; lx += step) {
        const wx = ox + lx;
        const wy = oy + ly;
        const cxTile = wx + step * 0.5;
        const cyTile = wy + step * 0.5;
        const out = Math.abs(cxTile) > PARK_RADIUS || Math.abs(cyTile) > PARK_RADIUS;
        if (out) {
          const checker = (((Math.floor(wx / step) + Math.floor(wy / step)) & 1) === 0);
          ctx.fillStyle = checker ? "#0d1026" : "#111533";
          ctx.fillRect(wx, wy, step + 0.8, step + 0.8);
          // Subtile grille spatiale cyan très douce
          ctx.strokeStyle = "rgba(56, 242, 212, 0.045)";
          ctx.lineWidth = 1;
          ctx.strokeRect(wx + 0.5, wy + 0.5, step, step);
        } else {
          const [colA, colB] = getSectorTurfColors(cxTile, cyTile);
          const checker = (((Math.floor(wx / step) + Math.floor(wy / step)) & 1) === 0);
          ctx.fillStyle = checker ? colA : colB;
          ctx.fillRect(wx, wy, step + 0.8, step + 0.8);
          // Motifs discrets cel-shaded (petits brins / micro-pastilles sci-fi)
          ctx.fillStyle = checker ? "rgba(255, 255, 255, 0.06)" : "rgba(14, 24, 38, 0.06)";
          ctx.beginPath();
          ctx.roundRect(wx + 12, wy + 12, step - 24, step - 24, 16);
          ctx.fill();
        }
      }
    }

    // 2) Décors spatiaux cartoon (nébuleuses, étoiles, astéroïdes, mini-planètes)
    if (Array.isArray(ch.spaceDeco)) {
      for (const s of ch.spaceDeco) {
        if (s.kind === "nebula") {
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.12;
          ctx.beginPath();
          ctx.arc(s.x + s.r * 0.45, s.y - s.r * 0.2, s.r * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (s.kind === "star") {
          const tw = 0.55 + 0.45 * Math.sin(t * 2.4 + s.phase);
          ctx.fillStyle = `rgba(226, 244, 255, ${tw.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.kind === "sparkle") {
          const tw = 0.65 + 0.35 * Math.sin(t * 3.1 + s.phase);
          ctx.save();
          ctx.globalAlpha = tw;
          ctx.fillStyle = s.color;
          drawStar4(ctx, s.x, s.y, s.r * 1.45, s.r * 0.42);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          drawStar4(ctx, s.x, s.y, s.r * 0.72, s.r * 0.22);
          ctx.fill();
          ctx.restore();
        } else if (s.kind === "asteroid") {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot + Math.sin(t * 0.4 + s.phase) * 0.08);
          ctx.fillStyle = "#4b557a";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-s.r, -s.r * 0.3);
          ctx.lineTo(-s.r * 0.35, -s.r * 0.92);
          ctx.lineTo(s.r * 0.62, -s.r * 0.74);
          ctx.lineTo(s.r, s.r * 0.15);
          ctx.lineTo(s.r * 0.4, s.r * 0.88);
          ctx.lineTo(-s.r * 0.68, s.r * 0.68);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Cel-shading clair + cratère
          ctx.fillStyle = "#7684b5";
          ctx.beginPath();
          ctx.arc(-s.r * 0.22, -s.r * 0.28, s.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#313854";
          ctx.beginPath();
          ctx.arc(s.r * 0.24, s.r * 0.22, s.r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (s.kind === "planet") {
          ctx.save();
          ctx.translate(s.x, s.y);
          // Anneau arrière
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.r * 1.75, s.r * 0.48, -0.32, Math.PI, Math.PI * 2);
          ctx.stroke();
          // Corps planète cel-shaded
          ctx.fillStyle = s.color;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Reflet cartoon
          ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
          ctx.beginPath();
          ctx.arc(-s.r * 0.3, -s.r * 0.3, s.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          // Anneau avant
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.r * 1.75, s.r * 0.48, -0.32, 0, Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 3) Flore & mobilier Sci-Fi Cartoon dans le parc
    if (Array.isArray(ch.deco)) {
      for (const d of ch.deco) {
        if (d.kind === "bush") {
          const r = d.r;
          // Ombre portée nette
          ctx.fillStyle = "rgba(12, 18, 36, 0.30)";
          ctx.beginPath();
          ctx.ellipse(d.x + 2, d.y + r * 0.55, r * 1.35, r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          // 3 lobes cartoon avec contour encre
          ctx.fillStyle = "#18b888";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(d.x - r * 0.55, d.y + 1, r * 0.68, 0, Math.PI * 2);
          ctx.arc(d.x + r * 0.55, d.y + 1, r * 0.64, 0, Math.PI * 2);
          ctx.arc(d.x, d.y - r * 0.28, r * 0.82, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Reflet menthe lumineux
          ctx.fillStyle = "#6bf5c9";
          ctx.beginPath();
          ctx.arc(d.x - r * 0.22, d.y - r * 0.45, r * 0.38, 0, Math.PI * 2);
          ctx.fill();
          // Petites baies cosmiques
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x + r * 0.35, d.y - r * 0.1, 2.6, 0, Math.PI * 2);
          ctx.arc(d.x - r * 0.4, d.y + r * 0.15, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === "crystal_flower") {
          ctx.fillStyle = "rgba(12, 18, 36, 0.24)";
          ctx.beginPath();
          ctx.ellipse(d.x, d.y + 4, 10, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Feuilles en étoile
          ctx.fillStyle = "#128a6b";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Pétales néon cartoon
          ctx.fillStyle = d.color;
          drawStar4(ctx, d.x, d.y - 1, 8.5, 3.6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fff9d6";
          ctx.beginPath();
          ctx.arc(d.x, d.y - 1, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === "mushroom") {
          // Duo de champignons bioluminescents cartoon
          ctx.fillStyle = "rgba(12, 18, 36, 0.26)";
          ctx.beginPath();
          ctx.ellipse(d.x + 2, d.y + 5, 11, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Pied
          ctx.fillStyle = "#e2f1ff";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(d.x - 3.5, d.y - 2, 7, 8, 3);
          ctx.fill();
          ctx.stroke();
          // Chapeau lumineux
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.ellipse(d.x, d.y - 4, 9.5, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Points blancs cartoon
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(d.x - 3.5, d.y - 5.5, 1.8, 0, Math.PI * 2);
          ctx.arc(d.x + 3.2, d.y - 3.8, 1.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === "lamp") {
          const glowPulse = 0.16 + 0.08 * Math.sin(t * 2.8 + d.phase);
          // Halo lumineux au sol
          ctx.fillStyle = `rgba(56, 242, 212, ${glowPulse.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 20, 0, Math.PI * 2);
          ctx.fill();
          // Socle métallique
          ctx.fillStyle = "#4c5f8c";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(d.x, d.y + 2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Orbe néon
          ctx.fillStyle = "#38f2d4";
          ctx.beginPath();
          ctx.arc(d.x, d.y - 3, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(d.x - 1.6, d.y - 4.6, 1.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Touffe d'herbe cartoon discrète
          ctx.strokeStyle = "rgba(18, 92, 68, 0.55)";
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(d.x - 4, d.y + 2);
          ctx.lineTo(d.x - 7, d.y - 4);
          ctx.moveTo(d.x, d.y + 2);
          ctx.lineTo(d.x, d.y - 5);
          ctx.moveTo(d.x + 4, d.y + 2);
          ctx.lineTo(d.x + 7, d.y - 3);
          ctx.stroke();
        }
      }
    }
  }

  function drawWorldGround(ctx, timeSec, _state) {
    const t = Number(timeSec) || 0;
    ctx.save();

    // 1) Coque / Bordure orbitale Sci-Fi Cartoon de la plateforme AstroPark
    const R = PARK_RADIUS;
    // Ombre spatiale sous le rebord
    ctx.strokeStyle = "rgba(6, 8, 22, 0.72)";
    ctx.lineWidth = 38;
    ctx.lineJoin = "round";
    ctx.strokeRect(-R - 6, -R - 6, (R + 6) * 2, (R + 6) * 2);
    // Contour encre externe
    ctx.strokeStyle = INK;
    ctx.lineWidth = 30;
    ctx.strokeRect(-R, -R, R * 2, R * 2);
    // Plateforme métallique biseautée
    ctx.strokeStyle = "#35446b";
    ctx.lineWidth = 22;
    ctx.strokeRect(-R, -R, R * 2, R * 2);
    // Liséré clair
    ctx.strokeStyle = "#5c73ad";
    ctx.lineWidth = 10;
    ctx.strokeRect(-R, -R, R * 2, R * 2);
    // Rail plasma animé cyan / or
    ctx.strokeStyle = "#38f2d4";
    ctx.lineWidth = 4;
    ctx.setLineDash([36, 22]);
    ctx.lineDashOffset = -t * 28;
    ctx.strokeRect(-R, -R, R * 2, R * 2);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // 4 Pylônes d'énergie aux coins du parc
    const corners = [[-R, -R], [R, -R], [R, R], [-R, R]];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy] = corners[i];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#2d3b5e";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5b72ab";
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const pulse = 0.65 + 0.35 * Math.sin(t * 3 + i * 1.4);
      ctx.fillStyle = `rgba(56, 242, 212, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4 Portes d'amarrage cardinales sur le périmètre
    const gates = [
      { x: 0, y: -R, rot: 0 },
      { x: 0, y: R, rot: 0 },
      { x: -R, y: 0, rot: Math.PI * 0.5 },
      { x: R, y: 0, rot: Math.PI * 0.5 },
    ];
    for (const g of gates) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.fillStyle = "#2c395c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-78, -22, 156, 44, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      for (let s = -2; s <= 2; s++) {
        ctx.fillRect(s * 26 - 8, -7, 16, 14);
      }
      ctx.restore();
    }

    // 2) Promenades principales en croix + 2 boulevards orbitaux (style Sci-Fi Cartoon)
    const strokeNetwork = (strokeStyle, width, dash, dashOffset) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      if (dash) {
        ctx.setLineDash(dash);
        ctx.lineDashOffset = dashOffset || 0;
      } else {
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      }
      ctx.beginPath();
      ctx.moveTo(-R + 40, 0);
      ctx.lineTo(R - 40, 0);
      ctx.moveTo(0, -R + 40);
      ctx.lineTo(0, R - 40);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 760, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1320, 0, Math.PI * 2);
      ctx.stroke();
    };

    strokeNetwork(INK, 102);
    strokeNetwork("#394870", 92);
    strokeNetwork("#5f74a6", 80);
    // Joints de dalles métalliques
    strokeNetwork("rgba(20, 24, 43, 0.22)", 74, [4, 44], 0);
    // Bande lumineuse centrale animée
    strokeNetwork("rgba(56, 242, 212, 0.42)", 8);
    strokeNetwork("#8cfbf0", 3.5, [22, 26], -t * 24);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // 3) 8 Placettes circulaires aux intersections des boulevards
    for (let i = 0; i < PLAZA_HUBS.length; i++) {
      const h = PLAZA_HUBS[i];
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.fillStyle = "#394870";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#667db3";
      ctx.beginPath();
      ctx.arc(0, 0, h.r - 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = i < 4 ? "#ffd166" : "#38f2d4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, h.r - 17, 0, Math.PI * 2);
      ctx.stroke();

      // Étoile galactique au centre de la placette
      ctx.fillStyle = i < 4 ? "#fde68a" : "#7cf5e6";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawStar4(ctx, 0, 0, h.r * 0.36, h.r * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4) Esplanade Starport centrale autour du vaisseau / portail
    ctx.save();
    // Base & contour encre
    ctx.fillStyle = "#2b3759";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Anneau métallique clair
    ctx.fillStyle = "#4c5f8f";
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS - 12, 0, Math.PI * 2);
    ctx.fill();

    // Piste d'atterrissage intérieure
    ctx.fillStyle = "#232e4d";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS - 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lignes radiales de panneaux
    ctx.strokeStyle = "rgba(124, 152, 214, 0.25)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62);
      ctx.lineTo(Math.cos(a) * (PORTAL_CLEAR_RADIUS - 36), Math.sin(a) * (PORTAL_CLEAR_RADIUS - 36));
      ctx.stroke();
    }

    // Anneau holographique rotatif
    ctx.save();
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = "#38f2d4";
    ctx.lineWidth = 4;
    ctx.setLineDash([42, 24]);
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS - 23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Anneau doré intérieur
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS - 52, 0, Math.PI * 2);
    ctx.stroke();

    // 12 Balises lumineuses qui clignotent en vague autour du spatioport
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bx = Math.cos(a) * (PORTAL_CLEAR_RADIUS - 7);
      const by = Math.sin(a) * (PORTAL_CLEAR_RADIUS - 7);
      const lit = Math.sin(t * 4 - i * 0.65) > 0.2;
      ctx.fillStyle = lit ? "#ffd166" : "#1b243d";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 5) Arche d'entrée Visiteurs Sci-Fi Cartoon au sud du portail (0, 212)
    ctx.save();
    ctx.translate(0, 212);
    // Ombre portée
    ctx.fillStyle = "rgba(10, 14, 28, 0.45)";
    ctx.beginPath();
    ctx.roundRect(-94, -15, 188, 42, 16);
    ctx.fill();
    // Pylônes latéraux
    ctx.fillStyle = "#ff5c8a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-98, -22, 18, 44, 8);
    ctx.roundRect(80, -22, 18, 44, 8);
    ctx.fill();
    ctx.stroke();
    // Panneau principal
    ctx.fillStyle = "#192342";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-86, -21, 172, 42, 14);
    ctx.fill();
    ctx.stroke();
    // Bordure néon cyan interne
    ctx.strokeStyle = "#38f2d4";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-81, -16, 162, 32, 10);
    ctx.stroke();
    // Ampoules de fête foraine animées en haut/bas
    for (let b = -6; b <= 6; b++) {
      const on = ((b + Math.floor(t * 4)) & 1) === 0;
      ctx.fillStyle = on ? "#ffd166" : "#ff5c8a";
      ctx.beginPath();
      ctx.arc(b * 12, -16, 2.3, 0, Math.PI * 2);
      ctx.arc(b * 12, 16, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff5cc";
    ctx.font = "900 12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎡 ASTROPARK • ENTRÉE", 0, 1);
    ctx.restore();

    // 6) Bio-Lagon Sci-Fi Cartoon au nord-est (POND)
    ctx.save();
    ctx.translate(POND.x, POND.y);
    // Ombre extérieure
    ctx.fillStyle = "rgba(12, 18, 36, 0.32)";
    ctx.beginPath();
    ctx.ellipse(4, 8, POND.rx + 18, POND.ry + 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Margelle métallique-pierre cel-shaded + contour encre
    ctx.fillStyle = "#4d618f";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, POND.rx + 15, POND.ry + 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Reflet clair sur la margelle
    ctx.strokeStyle = "#8aa2d6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -2, POND.rx + 9, POND.ry + 9, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // Eau turquoise-cyan cartoon vibrante
    const grad = ctx.createRadialGradient(-28, -22, 14, 0, 0, POND.rx);
    grad.addColorStop(0, "#67f7eb");
    grad.addColorStop(0.55, "#19b5d6");
    grad.addColorStop(1, "#0d6e96");
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Reflet cartoon en croissant
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.beginPath();
    ctx.ellipse(-POND.rx * 0.34, -POND.ry * 0.32, POND.rx * 0.34, POND.ry * 0.18, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // 2 petits poissons lumineux cosmiques qui nagent en boucle
    for (let f = 0; f < 2; f++) {
      const fa = t * (f === 0 ? 0.85 : -0.65) + f * 2.4;
      const fx = Math.cos(fa) * (POND.rx * 0.52);
      const fy = Math.sin(fa) * (POND.ry * 0.48);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fa + (f === 0 ? Math.PI * 0.5 : -Math.PI * 0.5));
      ctx.fillStyle = f === 0 ? "#ffd166" : "#ff6b9d";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Vaguelettes animées concentriques
    ctx.strokeStyle = "rgba(230, 254, 255, 0.52)";
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 2; k++) {
      const ripple = (t * 20 + k * 24) % 48;
      ctx.globalAlpha = Math.max(0, 1 - ripple / 48) * 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22 + ripple * 1.1, 14 + ripple * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Nénuphars néon avec fleur de lotus
    const pads = [
      { x: -58, y: 26, r: 15, flower: "#ff5c8a" },
      { x: 64, y: -24, r: 13, flower: "#ffd166" },
      { x: 38, y: 46, r: 12, flower: "" },
    ];
    for (const lp of pads) {
      ctx.fillStyle = "#22d39c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y);
      ctx.arc(lp.x, lp.y, lp.r, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (lp.flower) {
        ctx.fillStyle = lp.flower;
        drawStar4(ctx, lp.x - 2, lp.y - 2, 6.5, 3);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Petit ponton d'observation cartoon sur le bord ouest de l'étang
    ctx.fillStyle = "#c97b3e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-POND.rx - 22, -22, 46, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8a4d1f";
    ctx.lineWidth = 2;
    for (let py = -12; py <= 12; py += 12) {
      ctx.beginPath();
      ctx.moveTo(-POND.rx - 19, py);
      ctx.lineTo(-POND.rx + 21, py);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  // Dessin détaillé & animé de chacune des 20 structures
  function drawStructure(ctx, structDef, x, y, radius, timeSec, opts = {}) {
    const id = structDef ? structDef.id : "";
    const color = (structDef && structDef.color) || "#ffb703";
    const r = Math.max(24, Number(radius || structDef?.radius || 48));
    const t = Number(timeSec) || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const showLabel = opts.showLabel !== false;
    const selected = Boolean(opts.selected);
    const visits = Number(opts.visits || 0);
    const synergyBonus = Number(opts.synergyBonus || 0);

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    // Aura de synergie (pour infrastructures à aura)
    if (structDef && structDef.auraBonus > 0 && !opts.preview) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 242, 212, 0.28)";
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -t * 18;
      ctx.beginPath();
      ctx.arc(0, 0, AURA_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const sprite = (structDef && structDef.isMiniGame)
      ? getMiniGameSpriteFrame(structDef)
      : (id ? getSpriteFrame(id) : null);
    let labelTopY = -r * 0.92 - 6;
    let labelBottomY = r * 0.95;

    if (sprite) {
      const fr = sprite.frame;
      const fw = Math.max(1, Number(fr.w || 1));
      const fh = Math.max(1, Number(fr.h || 1));
      const pivX = fr.pivotX !== undefined ? Number(fr.pivotX) : fw * 0.5;
      const pivY = fr.pivotY !== undefined ? Number(fr.pivotY) : fh * 0.72;
      const drawScale = (r * 2.35) / Math.max(fw, fh);
      const dw = fw * drawScale;
      const dh = fh * drawScale;

      // Socle sci-fi cartoon + ombre portée nette au sol
      ctx.fillStyle = "rgba(12, 16, 34, 0.42)";
      ctx.beginPath();
      ctx.ellipse(3, 8, r * 0.98, r * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();

      // Discret anneau de fondation métallique cel-shaded sous le bâtiment
      ctx.fillStyle = "rgba(38, 52, 86, 0.48)";
      ctx.strokeStyle = selected ? "#ffd166" : "rgba(20, 24, 43, 0.65)";
      ctx.lineWidth = selected ? 3.5 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, r * 0.94, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (selected) {
        ctx.strokeStyle = "#38f2d4";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 4, r * 1.04, r * 0.59, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (structDef && (structDef.auraBonus > 0 || structDef.level >= 4) && !opts.preview) {
        const pulse = 0.32 + 0.22 * Math.sin(t * 2.8);
        ctx.strokeStyle = color;
        ctx.save();
        ctx.globalAlpha *= pulse;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 4, r * 0.99, r * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.drawImage(
        sprite.img,
        fr.x,
        fr.y,
        fw,
        fh,
        -pivX * drawScale,
        -pivY * drawScale,
        dw,
        dh
      );

      // Petites étoiles de synergie animées si bonus actif
      if (synergyBonus > 0 && !opts.preview) {
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        for (let s = 0; s < 2; s++) {
          const sa = t * 1.8 + s * Math.PI;
          const sx = Math.cos(sa) * (r * 0.72);
          const sy = -r * 0.45 + Math.sin(sa * 1.5) * 10;
          drawStar4(ctx, sx, sy, 6.2, 2.4);
          ctx.fill();
          ctx.stroke();
        }
      }

      labelTopY = -pivY * drawScale - 8;
      labelBottomY = Math.max(r * 0.76, (fh - pivY) * drawScale + 5);
    } else {
      // Dalle & ombre portée (fallback procédural avant chargement spritesheet)
      ctx.fillStyle = "rgba(6, 12, 18, 0.38)";
      ctx.beginPath();
      ctx.ellipse(4, 7, r * 1.02, r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1c2838";
      ctx.strokeStyle = selected ? "#ffd166" : color;
      ctx.lineWidth = selected ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      // Dessin spécifique selon l'ID de structure (fallback procédural)
      if (structDef && structDef.isMiniGame) {
        const skin = structDef.skin && typeof structDef.skin === "object" ? structDef.skin : null;
        const av = typeof window !== "undefined" ? window.AssemblageVisuals : null;
        let drawnSkin = false;
        if (skin && av) {
          if (skin.animationId && typeof av.drawAnimation === "function") {
            if (typeof av.ensureAnimation === "function") av.ensureAnimation(skin.animationId);
            av.drawAnimation(ctx, skin.animationId, 0, -r * 0.08, t, {
              scale: (r / 48) * 0.95,
              tint: skin.tint || color,
              alpha: 1,
            });
            drawnSkin = true;
          } else if (skin.visualId && typeof av.drawVisual === "function") {
            if (typeof av.ensureVisual === "function") av.ensureVisual(skin.visualId);
            av.drawVisual(ctx, skin.visualId, 0, -r * 0.08, {
              scale: (r / 48) * 0.95,
              tint: skin.tint || color,
              alpha: 1,
            });
            drawnSkin = true;
          }
        }
        if (!drawnSkin) {
          ctx.font = `${Math.round(r * 0.85)}px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(String(structDef.icon || "🕹️"), 0, 2);
        }
      } else if (id === "parc_stand_frites") {
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.roundRect(-r * 0.48, -r * 0.34, r * 0.96, r * 0.68, 8);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(i * r * 0.16 - 3, -r * 0.44, 6, r * 0.22);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let i = 0; i < 3; i++) {
        const sy = -r * 0.48 - ((t * 18 + i * 9) % 18);
        ctx.beginPath();
        ctx.arc((i - 1) * 9 + Math.sin(t * 4 + i) * 3, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_manege_etoile") {
      ctx.fillStyle = "#ff5c8a";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = t * 1.8 + (i * Math.PI * 2) / 6;
        const hx = Math.cos(a) * r * 0.50;
        const hy = Math.sin(a) * r * 0.50;
        ctx.fillStyle = i % 2 === 0 ? "#ffd166" : "#72efdd";
        ctx.beginPath();
        ctx.arc(hx, hy, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_cabine_soin") {
      ctx.fillStyle = "#f1faee";
      ctx.beginPath();
      ctx.roundRect(-r * 0.52, -r * 0.42, r * 1.04, r * 0.84, 10);
      ctx.fill();
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-r * 0.11, -r * 0.30, r * 0.22, r * 0.60);
      ctx.fillRect(-r * 0.30, -r * 0.11, r * 0.60, r * 0.22);
    } else if (id === "parc_atelier_bois") {
      ctx.fillStyle = "#8d5b2d";
      ctx.beginPath();
      ctx.roundRect(-r * 0.54, -r * 0.38, r * 1.08, r * 0.76, 6);
      ctx.fill();
      ctx.fillStyle = "#d4a373";
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(-r * 0.44, i * r * 0.13 - 3, r * 0.88, 5);
      }
      ctx.save();
      ctx.rotate(t * 2.5);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (id === "parc_bistrot_neon") {
      ctx.fillStyle = "#3a0ca3";
      ctx.strokeStyle = "#f72585";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-r * 0.56, -r * 0.40, r * 1.12, r * 0.80, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4cc9f0" : "#ffd166";
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.14, 5, 0, Math.PI * 2);
      ctx.arc(r * 0.26, -r * 0.14, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "parc_bar_vitamines") {
      ctx.fillStyle = "#0077b6";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#90e0ef";
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 2 + (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? "#80ffdb" : "#ffd166";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_moulin_vent") {
      ctx.fillStyle = "#b08968";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.rotate(t * 1.9);
      ctx.fillStyle = "#fefae0";
      ctx.strokeStyle = "#e9c46a";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.fillRect(-5, 6, 10, r * 0.62);
        ctx.strokeRect(-5, 6, 10, r * 0.62);
      }
      ctx.restore();
    } else if (id === "parc_salle_gonflette") {
      const pulse = 1 + Math.sin(t * 3.4) * 0.14;
      ctx.fillStyle = "#2b2d42";
      ctx.beginPath();
      ctx.roundRect(-r * 0.54, -r * 0.44, r * 1.08, r * 0.88, 12);
      ctx.fill();
      ctx.fillStyle = "#ff6b6b";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe5ec";
      ctx.beginPath();
      ctx.arc(-r * 0.10 * pulse, -r * 0.10 * pulse, r * 0.10 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "parc_grande_roue") {
      ctx.strokeStyle = "#ffb703";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 8;
        const nx = Math.cos(a) * r * 0.68;
        const ny = Math.sin(a) * r * 0.68;
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? "#ff5c8a" : "#4cc9f0";
        ctx.beginPath();
        ctx.arc(nx, ny, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_fontaine_zen") {
      ctx.fillStyle = "#164e63";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      const wave = (t * 24) % (r * 0.5);
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16 + wave, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#cffafe";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "parc_montagne_russe" || id === "parc_hyper_coaster") {
      const isHyper = id === "parc_hyper_coaster";
      ctx.strokeStyle = isHyper ? "#ff006e" : "#ff4d6d";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const rad = r * (0.58 + 0.16 * Math.sin(a * 3));
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      for (let c = 0; c < (isHyper ? 3 : 2); c++) {
        const ca = t * (isHyper ? 2.8 : 2.1) + c * 0.35;
        const crad = r * (0.58 + 0.16 * Math.sin(ca * 3));
        ctx.fillStyle = isHyper ? "#00f5d4" : "#ffd166";
        ctx.beginPath();
        ctx.arc(Math.cos(ca) * crad, Math.sin(ca) * crad, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_palais_glaces") {
      ctx.fillStyle = "#caf0f8";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff9ebb";
      ctx.beginPath();
      ctx.arc(-r * 0.18, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#80ffdb";
      ctx.beginPath();
      ctx.arc(r * 0.18, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "parc_labo_genie" || id === "parc_hopital_futur") {
      ctx.fillStyle = "#0b2938";
      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = "rgba(0, 245, 212, 0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, 0);
      ctx.lineTo(r * 0.52, 0);
      ctx.stroke();
      ctx.restore();
    } else if (id === "parc_centrale_solaire") {
      ctx.fillStyle = "#1d3557";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      for (let gx = -1; gx <= 0; gx++) {
        for (let gy = -1; gy <= 0; gy++) {
          ctx.fillRect(gx * r * 0.44 + 3, gy * r * 0.44 + 3, r * 0.38, r * 0.38);
          ctx.strokeRect(gx * r * 0.44 + 3, gy * r * 0.44 + 3, r * 0.38, r * 0.38);
        }
      }
      ctx.fillStyle = `rgba(255, 209, 102, ${(0.45 + 0.4 * Math.sin(t * 4)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "parc_marche_colons") {
      ctx.fillStyle = "#e76f51";
      ctx.beginPath();
      ctx.roundRect(-r * 0.58, -r * 0.42, r * 1.16, r * 0.84, 8);
      ctx.fill();
      ctx.fillStyle = "#f4a261";
      ctx.fillRect(-r * 0.48, -r * 0.28, r * 0.42, r * 0.56);
      ctx.fillStyle = "#e9c46a";
      ctx.fillRect(r * 0.06, -r * 0.28, r * 0.42, r * 0.56);
    } else if (id === "parc_chateau_fantome") {
      ctx.fillStyle = "#3c096c";
      ctx.strokeStyle = "#e0aaff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-r * 0.52, -r * 0.52, r * 1.04, r * 1.04, 14);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const ga = t * 1.8 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.beginPath();
        ctx.arc(Math.cos(ga) * r * 0.45, Math.sin(ga) * r * 0.45, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_cite_doree") {
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-r * 0.56, -r * 0.56, r * 1.12, r * 1.12, 12);
      ctx.fill();
      ctx.stroke();
      const towers = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      ctx.fillStyle = "#fbbf24";
      for (const [tx, ty] of towers) {
        ctx.beginPath();
        ctx.arc(tx * r * 0.42, ty * r * 0.42, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "parc_tour_astrale") {
      ctx.fillStyle = "#240046";
      ctx.strokeStyle = "#c77dff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 1.3);
      const beam = ctx.createLinearGradient(0, 0, r * 0.9, 0);
      beam.addColorStop(0, "rgba(255, 230, 128, 0.7)");
      beam.addColorStop(1, "rgba(255, 230, 128, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.9, -r * 0.25);
      ctx.lineTo(r * 0.9, r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Icône centrale lisible (fallback uniquement)
    ctx.font = `${Math.round(r * 0.54)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(structDef?.icon || "🎡", 0, 2);
    }

    // Badge synergie / label (style Sci-Fi Cartoon à contour encre)
    if (showLabel && structDef) {
      ctx.font = "900 11px system-ui, sans-serif";
      const label = structDef.name + (synergyBonus > 0 ? ` +${Math.round(synergyBonus * 100)}%` : "");
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5 - 1.5, labelBottomY - 1.5, tw + 3, 24, 10);
      ctx.fill();
      ctx.fillStyle = "#192442";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, labelBottomY, tw, 21, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, labelBottomY + 11);
      if (visits > 0) {
        const vText = `👥 ${visits}`;
        ctx.font = "900 10.5px system-ui, sans-serif";
        const vw = ctx.measureText(vText).width + 12;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(-vw * 0.5, labelTopY - 11, vw, 18, 9);
        ctx.fill();
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#fde68a";
        ctx.fillText(vText, 0, labelTopY - 2);
      }
    }

    ctx.restore();
  }

  function drawStructurePreview(canvas, structDef, timeSec = 0) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, "#24345c");
    bg.addColorStop(1, "#10162b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const sprite = structDef ? getSpriteFrame(structDef.id) : null;
    if (sprite) {
      const fr = sprite.frame;
      const fw = Math.max(1, Number(fr.w || 1));
      const fh = Math.max(1, Number(fr.h || 1));
      const pad = 8;
      const scale = Math.min((w - pad) / fw, (h - pad) / fh);
      const dw = fw * scale;
      const dh = fh * scale;
      ctx.drawImage(sprite.img, fr.x, fr.y, fw, fh, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      return;
    }
    drawStructure(ctx, structDef, w * 0.5, h * 0.5, Math.min(w, h) * 0.36, timeSec, {
      showLabel: false,
      preview: true,
    });
  }

  function drawStructure25D(ctx, placement, projectPoint, timeSec) {
    const structDef = A.tech ? A.tech.getStructureById(placement.structId) : null;
    if (!structDef) return;
    const pt = projectPoint(placement.x, placement.y, 0);
    const scale = Math.max(0.25, pt.scale || 1);
    drawStructure(ctx, structDef, pt.x, pt.y, (placement.radius || 48) * scale, timeSec, {
      showLabel: true,
      visits: placement.visits,
      synergyBonus: placement.synergyBonus || 0,
    });
  }

  function drawAmbientEffects(ctx, timeSec, env) {
    const t = Number(timeSec) || 0;
    const al = env && env.alien ? env.alien : { x: 0, y: 0 };
    const cx = Number(al.x) || 0;
    const cy = Number(al.y) || 0;
    ctx.save();
    // Lucioles / étincelles cosmiques cartoon flottant doucement autour de la zone active
    const colors = ["#38f2d4", "#ffd166", "#ff5c8a", "#c084fc"];
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.39996 + t * (0.12 + (i % 4) * 0.04);
      const dist = 120 + ((i * 97) % 540);
      const fx = cx + Math.cos(angle) * dist + Math.sin(t * 1.4 + i) * 28;
      const fy = cy + Math.sin(angle) * dist + Math.cos(t * 1.2 + i * 1.7) * 24;
      if (Math.abs(fx) > PARK_RADIUS - 30 || Math.abs(fy) > PARK_RADIUS - 30) continue;
      const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.9));
      const sz = 2.8 + (i % 3) * 1.1;
      ctx.globalAlpha = pulse * 0.78;
      ctx.fillStyle = colors[i % colors.length];
      drawStar4(ctx, fx, fy, sz * 1.6, sz * 0.5);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderTerrainToCanvas(canvas, mapRadiusPx) {
    if (!canvas) return;
    const size = 1024;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const scale = size / (mapRadiusPx * 2);
    ctx.save();
    // Fond spatial cartoon profond
    ctx.fillStyle = "#0d1026";
    ctx.fillRect(0, 0, size, size);
    ctx.translate(size * 0.5, size * 0.5);
    ctx.scale(scale, scale);

    // Petites étoiles en bordure spatiale de la mini-map
    for (let i = 0; i < 90; i++) {
      const sx = (hash2D(i * 11, 7, 101) * 2 - 1) * mapRadiusPx;
      const sy = (hash2D(13, i * 17, 202) * 2 - 1) * mapRadiusPx;
      if (Math.abs(sx) <= PARK_RADIUS + 20 && Math.abs(sy) <= PARK_RADIUS + 20) continue;
      ctx.fillStyle = i % 3 === 0 ? "#ffd166" : (i % 3 === 1 ? "#38f2d4" : "#e2f4ff");
      ctx.beginPath();
      ctx.arc(sx, sy, 8 + (i % 3) * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pelouse 4 secteurs sci-fi cartoon à l'intérieur du parc
    const step = 175;
    for (let y = -PARK_RADIUS; y < PARK_RADIUS; y += step) {
      for (let x = -PARK_RADIUS; x < PARK_RADIUS; x += step) {
        const [colA, colB] = getSectorTurfColors(x + step * 0.5, y + step * 0.5);
        const checker = (((Math.floor(x / step) + Math.floor(y / step)) & 1) === 0);
        ctx.fillStyle = checker ? colA : colB;
        ctx.fillRect(x, y, step + 1, step + 1);
      }
    }

    drawWorldGround(ctx, 0, null);
    ctx.restore();
  }

  A.map = {
    PARK_RADIUS,
    PORTAL_CLEAR_RADIUS,
    POND,
    AURA_RADIUS,
    clamp,
    isInPond,
    isPath,
    isWalkable,
    resolveTerrainConstraint,
    computeSynergyAt,
    validatePlacement,
    createInitialState,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldGround,
    drawAmbientEffects,
    ensureSprites,
    drawStructure,
    drawStructurePreview,
    drawStructure25D,
    renderTerrainToCanvas,
  };
})();
