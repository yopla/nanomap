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

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hash2D(ix, iy, seed = 202629) {
    let h = (Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function isInPond(wx, wy, pad = 0) {
    const dx = (wx - POND.x) / (POND.rx + pad);
    const dy = (wy - POND.y) / (POND.ry + pad);
    return dx * dx + dy * dy <= 1;
  }

  function isPath(wx, wy) {
    const r = Math.hypot(wx, wy);
    if (r <= PORTAL_CLEAR_RADIUS) return true;
    if (Math.abs(wx) <= 46 && Math.abs(wy) <= PARK_RADIUS) return true;
    if (Math.abs(wy) <= 46 && Math.abs(wx) <= PARK_RADIUS) return true;
    if (Math.abs(r - 760) <= 34) return true;
    if (Math.abs(r - 1320) <= 34) return true;
    return false;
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
    if (isInPond(wx, wy, 0)) return "#1b4965";
    if (isPath(wx, wy)) return "#5a534a";
    if (Math.abs(wx) > PARK_RADIUS || Math.abs(wy) > PARK_RADIUS) return "#1b3326";
    const checker = ((Math.floor(wx / 128) + Math.floor(wy / 128)) & 1) === 0;
    return checker ? "#264635" : "#2c513d";
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const deco = [];
    for (let i = 0; i < 10; i++) {
      const rx = hash2D(cx * 31 + i, cy * 17 + 3, 911);
      const ry = hash2D(cx * 19 + 7, cy * 29 + i, 577);
      const wx = ox + 36 + rx * (CHUNK_SIZE - 72);
      const wy = oy + 36 + ry * (CHUNK_SIZE - 72);
      if (Math.abs(wx) > PARK_RADIUS + 80 || Math.abs(wy) > PARK_RADIUS + 80) continue;
      if (isPath(wx, wy) || isInPond(wx, wy, 26)) continue;
      const kindRoll = hash2D(cx + i * 5, cy - i * 3, 1337);
      deco.push({
        x: wx,
        y: wy,
        kind: kindRoll < 0.45 ? "flower" : (kindRoll < 0.8 ? "bush" : "lamp"),
        color: kindRoll < 0.22 ? "#ff6b6b" : (kindRoll < 0.45 ? "#ffd166" : "#4ade80"),
        r: 7 + kindRoll * 7,
      });
    }
    return {
      cx,
      cy,
      deco,
      colliders: [],
      pickups: [],
    };
  }

  function drawChunk(ctx, ch, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const ox = ch.cx * CHUNK_SIZE;
    const oy = ch.cy * CHUNK_SIZE;
    // Pelouse damier subtil
    const step = 128;
    for (let ly = 0; ly < CHUNK_SIZE; ly += step) {
      for (let lx = 0; lx < CHUNK_SIZE; lx += step) {
        const wx = ox + lx;
        const wy = oy + ly;
        const out = Math.abs(wx + step * 0.5) > PARK_RADIUS || Math.abs(wy + step * 0.5) > PARK_RADIUS;
        const checker = (((Math.floor(wx / step) + Math.floor(wy / step)) & 1) === 0);
        ctx.fillStyle = out ? "#182d22" : (checker ? "#274b38" : "#2d5640");
        ctx.fillRect(wx, wy, step + 0.6, step + 0.6);
      }
    }
    // Petits massifs / fleurs / buissons
    if (Array.isArray(ch.deco)) {
      for (const d of ch.deco) {
        if (d.kind === "bush") {
          ctx.fillStyle = "rgba(10, 22, 16, 0.3)";
          ctx.beginPath();
          ctx.ellipse(d.x + 2, d.y + 4, d.r * 1.15, d.r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3a7d44";
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#52b788";
          ctx.beginPath();
          ctx.arc(d.x - d.r * 0.25, d.y - d.r * 0.22, d.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === "flower") {
          ctx.fillStyle = "#387842";
          ctx.beginPath();
          ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = d.color;
          for (let p = 0; p < 4; p++) {
            const a = p * Math.PI * 0.5;
            ctx.beginPath();
            ctx.arc(d.x + Math.cos(a) * 3.5, d.y + Math.sin(a) * 3.5, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#fff3b0";
          ctx.beginPath();
          ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawWorldGround(ctx, timeSec, _state) {
    ctx.save();
    // Bordure extérieure du parc (clôture néon)
    ctx.strokeStyle = "rgba(255, 183, 3, 0.55)";
    ctx.lineWidth = 8;
    ctx.setLineDash([28, 18]);
    ctx.strokeRect(-PARK_RADIUS, -PARK_RADIUS, PARK_RADIUS * 2, PARK_RADIUS * 2);
    ctx.setLineDash([]);

    // Allées principales en croix + boulevards circulaires
    const drawPavedBase = (strokeStyle, width) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-PARK_RADIUS + 40, 0);
      ctx.lineTo(PARK_RADIUS - 40, 0);
      ctx.moveTo(0, -PARK_RADIUS + 40);
      ctx.lineTo(0, PARK_RADIUS - 40);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 760, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1320, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawPavedBase("#3e3a36", 94);
    drawPavedBase("#5f5951", 80);
    drawPavedBase("rgba(255, 224, 150, 0.16)", 4);

    // Esplanade centrale autour du vaisseau / portail
    ctx.fillStyle = "#484540";
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, PORTAL_CLEAR_RADIUS - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Arche d'entrée Visiteurs au sud du portail (0, 212)
    ctx.save();
    ctx.translate(0, 212);
    ctx.fillStyle = "rgba(12, 20, 32, 0.85)";
    ctx.strokeStyle = "#38e0d1";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-78, -18, 156, 36, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe58f";
    ctx.font = "900 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎡 ASTROPARK • ENTRÉE", 0, 1);
    ctx.restore();

    // Étang décoratif au nord-est
    ctx.save();
    ctx.translate(POND.x, POND.y);
    ctx.fillStyle = "#7b6d5a";
    ctx.beginPath();
    ctx.ellipse(0, 0, POND.rx + 12, POND.ry + 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(-25, -20, 14, 0, 0, POND.rx);
    grad.addColorStop(0, "#48cae4");
    grad.addColorStop(0.6, "#1b6b8d");
    grad.addColorStop(1, "#113a52");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Vaguelettes
    ctx.strokeStyle = "rgba(224, 251, 255, 0.35)";
    ctx.lineWidth = 2;
    const ripple = (timeSec * 16) % 32;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 + ripple, 22 + ripple * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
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
      ctx.strokeStyle = "rgba(115, 250, 209, 0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, AURA_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const sprite = id ? getSpriteFrame(id) : null;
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

      // Ombre portée douce au sol + anneau discret de sélection / aura
      ctx.fillStyle = "rgba(6, 12, 18, 0.36)";
      ctx.beginPath();
      ctx.ellipse(2, 6, r * 0.94, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      if (selected) {
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 4, r * 0.98, r * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (structDef && (structDef.auraBonus > 0 || structDef.level >= 4) && !opts.preview) {
        const pulse = 0.2 + 0.16 * Math.sin(t * 2.6);
        ctx.strokeStyle = color;
        ctx.save();
        ctx.globalAlpha *= pulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 4, r * 0.95, r * 0.53, 0, 0, Math.PI * 2);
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

      labelTopY = -pivY * drawScale - 6;
      labelBottomY = Math.max(r * 0.76, (fh - pivY) * drawScale + 4);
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
      if (id === "parc_stand_frites") {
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

    // Badge synergie / label
    if (showLabel && structDef) {
      ctx.font = "bold 11px system-ui, sans-serif";
      const label = structDef.name + (synergyBonus > 0 ? ` (+${Math.round(synergyBonus * 100)}%)` : "");
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = "rgba(8, 14, 24, 0.84)";
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, labelBottomY, tw, 19, 8);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, 0, labelBottomY + 10);
      if (visits > 0) {
        ctx.font = "bold 10px system-ui, sans-serif";
        ctx.fillStyle = "#fde68a";
        ctx.fillText(`👥 ${visits}`, 0, labelTopY);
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
    ctx.fillStyle = "#0e1726";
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

  function renderTerrainToCanvas(canvas, mapRadiusPx) {
    if (!canvas) return;
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const scale = size / (mapRadiusPx * 2);
    ctx.save();
    ctx.fillStyle = "#264635";
    ctx.fillRect(0, 0, size, size);
    ctx.translate(size * 0.5, size * 0.5);
    ctx.scale(scale, scale);
    // Damier léger
    const step = 250;
    for (let y = -mapRadiusPx; y < mapRadiusPx; y += step) {
      for (let x = -mapRadiusPx; x < mapRadiusPx; x += step) {
        if (((Math.floor(x / step) + Math.floor(y / step)) & 1) === 0) {
          ctx.fillStyle = "#2c543e";
          ctx.fillRect(x, y, step, step);
        }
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
    ensureSprites,
    drawStructure,
    drawStructurePreview,
    drawStructure25D,
    renderTerrainToCanvas,
  };
})();
