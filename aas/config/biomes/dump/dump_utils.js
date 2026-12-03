// Utilitaires déterministes, bruit, couleurs et catalogue des 40 jouets interactifs du biome Bric-Broc.
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chunkSeed(worldSeed, cx, cy, salt) {
    let h = (worldSeed ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ ((cx * 374761393) | 0), 668265263) >>> 0;
    h = Math.imul(h ^ ((cy * 668265263) | 0), 2246822519) >>> 0;
    h = Math.imul(h ^ ((salt || 0) * 3266489917), 374761393) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }

  function chunkRng(worldSeed, cx, cy, salt) {
    return mulberry32(chunkSeed(worldSeed, cx, cy, salt));
  }

  function hash2D(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed || 1337, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }

  function valueNoise2D(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smoothstep(x - ix);
    const fy = smoothstep(y - iy);
    const a = hash2D(ix, iy, seed);
    const b = hash2D(ix + 1, iy, seed);
    const c = hash2D(ix, iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  }

  function fbm2D(x, y, seed, octaves) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    const oct = octaves || 3;
    for (let i = 0; i < oct; i++) {
      sum += valueNoise2D(x * freq, y * freq, (seed || 0) + i * 101) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return norm > 0 ? sum / norm : 0;
  }

  function rgbStr(rgb, alpha) {
    const r = Math.round(clamp(rgb[0], 0, 255));
    const g = Math.round(clamp(rgb[1], 0, 255));
    const b = Math.round(clamp(rgb[2], 0, 255));
    if (alpha === undefined) return `rgb(${r},${g},${b})`;
    return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  function mixRgb(a, b, t) {
    const k = clamp(t, 0, 1);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  }

  // Catalogue des 40 types de zones interactives ("mouse toys") inspirées du dossier spawn/
  const TOY_CATALOG = [
    { id: "tesla_coil",       name: "Bobine Tesla",         icon: "⚡", color: "#38bdf8", radius: 132, hint: "Maintenez & glissez pour tirer des éclairs" },
    { id: "vortex_magnet",    name: "Grille Magnétique",    icon: "🧲", color: "#c084fc", radius: 132, hint: "Glissez pour déformer la grille élastique" },
    { id: "marimo_fuzz",      name: "Sphère Poilue",        icon: "🟢", color: "#4ade80", radius: 122, hint: "Caressez & ébouriffez la boule de fibres" },
    { id: "cloth_curtain",    name: "Toile Déchirable",     icon: "🕸️", color: "#fb923c", radius: 134, hint: "Faites onduler ou tranchez vite la toile" },
    { id: "torque_wheel",     name: "Roue Dynamo",          icon: "⚙️", color: "#facc15", radius: 126, hint: "Faites tourner le volant pour allumer les néons" },

    { id: "perlin_arrows",    name: "Girouettes Perlin",    icon: "🧭", color: "#2dd4bf", radius: 132, hint: "Balayez le champ de flèches & moulinets" },
    { id: "zerog_drums",      name: "Percussions Zero-G",   icon: "🥁", color: "#f472b6", radius: 132, hint: "Touchez & lancez les billes musicales" },
    { id: "drawsound_ribbon", name: "Ruban Musical",        icon: "🎵", color: "#a78bfa", radius: 134, hint: "Tracez des rubans sonores pentatoniques" },
    { id: "hanabi_fountain",  name: "Fontaine d'Artifice",  icon: "🎆", color: "#fb7185", radius: 132, hint: "Tapotez ou maintenez pour lancer des fusées" },
    { id: "confetti_blower",  name: "Confettis 3D",         icon: "🎊", color: "#fbbf24", radius: 130, hint: "Soufflez sur les papiers 3D en glissant" },

    { id: "candle_shadows",   name: "Lanterne & Ombres",    icon: "🕯️", color: "#fde047", radius: 134, hint: "Déplacez la lampe autour des piliers" },
    { id: "soap_bubbles",     name: "Bulles Molles",        icon: "🫧", color: "#67e8f9", radius: 130, hint: "Pincez, poussez ou éclatez les bulles" },
    { id: "sand_reveal",      name: "Sable Révélateur",     icon: "⏳", color: "#f59e0b", radius: 132, hint: "Balayez la poussière pour révéler la relique" },
    { id: "star_web",         name: "Constellation",        icon: "✨", color: "#818cf8", radius: 132, hint: "Attirez & pincez les fils de la constellation" },
    { id: "yellowtail_worms", name: "Serpents Vivants",     icon: "🪱", color: "#34d399", radius: 134, hint: "Dessinez un trait : il s'anime en boucle" },

    { id: "pyro_fuse",        name: "Cordon de Pétards",    icon: "🧨", color: "#ef4444", radius: 134, hint: "Tracez une mèche, relâchez : boum en chaîne !" },
    { id: "ik_tentacle",      name: "Bras Robotiques IK",   icon: "🦾", color: "#60a5fa", radius: 134, hint: "Guidez les bras articulés & jonglez la balle" },
    { id: "boids_pond",       name: "Bassin de Têtards",    icon: "🐟", color: "#22d3ee", radius: 134, hint: "Attirez l'essaim ou faites des ronds dans l'eau" },
    { id: "rutherford_beam",  name: "Déflecteur Laser",     icon: "⚛️", color: "#e879f9", radius: 132, hint: "Déplacez le noyau pour courber le faisceau" },
    { id: "pixel_pinball",    name: "Mini Pachinko",        icon: "🎰", color: "#fb923c", radius: 134, hint: "Tapotez pour lâcher des billes musicales" },

    { id: "window_raindrops",   name: "Gouttes sur Vitre",       icon: "💧", color: "#38bdf8", radius: 132, hint: "Essuyez la buée ou fusionnez les gouttes" },
    { id: "sakura_bonsai",      name: "Bonsaï Sakura",           icon: "🌸", color: "#f472b6", radius: 134, hint: "Soufflez sur les branches ou faites éclore les fleurs" },
    { id: "tornado_funnel",     name: "Œil de la Tornade",       icon: "🌪️", color: "#94a3b8", radius: 134, hint: "Déplacez l'œil du vortex pour aspirer les débris" },
    { id: "ant_pheromones",     name: "Colonie Phéromones",      icon: "🐜", color: "#fb923c", radius: 134, hint: "Tracez des phéromones ou posez des miettes sucrées" },
    { id: "kelp_currents",      name: "Forêt d'Algues",          icon: "🌿", color: "#10b981", radius: 134, hint: "Fendez les algues ondulantes pour libérer des bulles" },

    { id: "lightstage_mirrors", name: "Miroirs Laser",           icon: "🪞", color: "#22d3ee", radius: 134, hint: "Faites pivoter les miroirs pour illuminer les cristaux" },
    { id: "voronoi_mosaic",     name: "Vitrail Voronoï",         icon: "🔷", color: "#6366f1", radius: 132, hint: "Déplacez les gemmes pour remodeler le vitrail" },
    { id: "god_rays_prism",     name: "Boule Disco & Prismes",   icon: "🪩", color: "#e879f9", radius: 132, hint: "Faites tourner la boule disco pour balayer les rayons" },
    { id: "kaleido_vortex",     name: "Kaléidoscope Néon",       icon: "🌀", color: "#a855f7", radius: 134, hint: "Dessinez un mandala lumineux — tapotez pour changer la symétrie" },
    { id: "neon_hearts",        name: "Pluie de Cœurs Néon",     icon: "💖", color: "#fb7185", radius: 132, hint: "Tracez ou tapotez pour libérer une pluie de cœurs" },

    { id: "ninja_slicer",       name: "Lame Trancheuse",         icon: "⚔️", color: "#f43f5e", radius: 134, hint: "Tranchez les orbes en vol d'un geste vif !" },
    { id: "orbit_magnets",      name: "Orbites Gravitationnelles", icon: "🪐", color: "#38bdf8", radius: 134, hint: "Tirez & relâchez pour lancer un satellite en orbite" },
    { id: "spring_graph",       name: "Graphe à Ressorts",       icon: "🕸️", color: "#34d399", radius: 132, hint: "Attrapez & secouez un nœud du réseau élastique" },
    { id: "windmills_field",    name: "Champ d'Éoliennes",       icon: "🎐", color: "#2dd4bf", radius: 132, hint: "Soufflez sur les moulins pour les faire tournoyer" },
    { id: "ccd_pool",           name: "Mini Billard Élastique",  icon: "🎱", color: "#4ade80", radius: 134, hint: "Tirez la bille blanche en arrière & relâchez pour casser" },

    { id: "soundrop_rails",     name: "Rails Sonores",           icon: "🎼", color: "#c084fc", radius: 134, hint: "Tracez des rails lumineux pour faire rebondir les notes" },
    { id: "gol_music",          name: "Synthé Vie & Notes",      icon: "🎹", color: "#a78bfa", radius: 134, hint: "Peignez des cellules vivantes : le séquenceur joue la vie" },
    { id: "mosquito_swat",      name: "Tapette à Moustiques",    icon: "🦟", color: "#facc15", radius: 132, hint: "Tapotez vite pour écraser les moustiques néon !" },
    { id: "lights_out",         name: "Panneaux Lights Out",     icon: "💡", color: "#fbbf24", radius: 132, hint: "Inversez une case et ses voisines pour tout éteindre" },
    { id: "postit_peel",        name: "Post-It Décollable",      icon: "🗒️", color: "#fde047", radius: 132, hint: "Attrapez un coin & décollez les notes pour révéler les dessins" },
  ];

  const TOY_BY_ID = {};
  for (let i = 0; i < TOY_CATALOG.length; i++) {
    TOY_BY_ID[TOY_CATALOG[i].id] = TOY_CATALOG[i];
  }

  const DEFAULT_DUMP_CONFIG = {
    dumpShapeMode: "mixed",
    dumpCircleRatio: 0.25,
    dumpSquareRatio: 0.30,
    dumpPolySidesMin: 5,
    dumpPolySidesMax: 7,
    dumpShapeIrregularity: 0.18,
    dumpEdgeDetailDensity: 0.85,
    dumpEdgeDetailAlpha: 0.38,
    dumpSpawnDensity: 1.0,
    dumpSpatialIrregularity: 0.72,
    dumpSizeVariation: 0.16,
    dumpMinSeparation: 42,
  };

  function getDumpConfig(env) {
    const b = (env && env.biome && typeof env.biome === "object") ? env.biome : null;
    const rawMode = String((b && b.dumpShapeMode) || DEFAULT_DUMP_CONFIG.dumpShapeMode).trim().toLowerCase();
    const dumpShapeMode = (rawMode === "circle" || rawMode === "polygon" || rawMode === "pseudo_square" || rawMode === "mixed")
      ? rawMode
      : DEFAULT_DUMP_CONFIG.dumpShapeMode;
    const sidesMin = Math.round(clamp(Number((b && b.dumpPolySidesMin) ?? DEFAULT_DUMP_CONFIG.dumpPolySidesMin), 5, 9));
    const sidesMax = Math.max(
      sidesMin,
      Math.round(clamp(Number((b && b.dumpPolySidesMax) ?? DEFAULT_DUMP_CONFIG.dumpPolySidesMax), 5, 9))
    );
    return {
      dumpShapeMode,
      dumpCircleRatio: clamp(Number((b && b.dumpCircleRatio) ?? DEFAULT_DUMP_CONFIG.dumpCircleRatio), 0, 1),
      dumpSquareRatio: clamp(Number((b && b.dumpSquareRatio) ?? DEFAULT_DUMP_CONFIG.dumpSquareRatio), 0, 1),
      dumpPolySidesMin: sidesMin,
      dumpPolySidesMax: sidesMax,
      dumpShapeIrregularity: clamp(Number((b && b.dumpShapeIrregularity) ?? DEFAULT_DUMP_CONFIG.dumpShapeIrregularity), 0, 0.35),
      dumpEdgeDetailDensity: clamp(Number((b && b.dumpEdgeDetailDensity) ?? DEFAULT_DUMP_CONFIG.dumpEdgeDetailDensity), 0, 1.5),
      dumpEdgeDetailAlpha: clamp(Number((b && b.dumpEdgeDetailAlpha) ?? DEFAULT_DUMP_CONFIG.dumpEdgeDetailAlpha), 0, 0.75),
      dumpSpawnDensity: clamp(Number((b && b.dumpSpawnDensity) ?? DEFAULT_DUMP_CONFIG.dumpSpawnDensity), 0.3, 1.8),
      dumpSpatialIrregularity: clamp(Number((b && b.dumpSpatialIrregularity) ?? DEFAULT_DUMP_CONFIG.dumpSpatialIrregularity), 0, 1),
      dumpSizeVariation: clamp(Number((b && b.dumpSizeVariation) ?? DEFAULT_DUMP_CONFIG.dumpSizeVariation), 0, 0.35),
      dumpMinSeparation: clamp(Number((b && b.dumpMinSeparation) ?? DEFAULT_DUMP_CONFIG.dumpMinSeparation), 12, 180),
    };
  }

  function samplePerimeterPoint(shape, r, tNorm, radialOffset) {
    const off = radialOffset || 0;
    if (!shape || shape.kind === "circle" || !shape.verts || shape.verts.length < 3) {
      const a = tNorm * Math.PI * 2;
      const rad = Math.max(8, r + off);
      return {
        x: Math.cos(a) * rad,
        y: Math.sin(a) * rad,
        nx: Math.cos(a),
        ny: Math.sin(a),
        tangent: a + Math.PI * 0.5,
      };
    }
    const verts = shape.verts;
    const n = verts.length;
    const f = ((tNorm % 1) + 1) % 1 * n;
    const idx = Math.floor(f) % n;
    const u = f - Math.floor(f);
    const v0 = verts[idx];
    const v1 = verts[(idx + 1) % n];
    const s0 = Math.max(0.2, (v0.r + off) / Math.max(1, v0.r));
    const s1 = Math.max(0.2, (v1.r + off) / Math.max(1, v1.r));
    const x0 = v0.x * s0;
    const y0 = v0.y * s0;
    const x1 = v1.x * s1;
    const y1 = v1.y * s1;
    const px = lerp(x0, x1, u);
    const py = lerp(y0, y1, u);
    const ex = x1 - x0;
    const ey = y1 - y0;
    const elen = Math.hypot(ex, ey) || 1;
    // Normale sortante (sens horaire en coordonnées canvas)
    let nx = ey / elen;
    let ny = -ex / elen;
    if (nx * px + ny * py < 0) {
      nx = -nx;
      ny = -ny;
    }
    return {
      x: px,
      y: py,
      nx,
      ny,
      tangent: Math.atan2(ey, ex),
    };
  }

  // Construit la découpe (cercle, pseudo-carré ou polygone irrégulier à arêtes droites sans courbe)
  // + les petits éléments de bordure en superposition alpha pour l'intégration au sol.
  function buildToyShape(zone, cfg, rng) {
    const c = cfg || DEFAULT_DUMP_CONFIG;
    const r = zone.radius || 130;
    const irr = c.dumpShapeIrregularity;
    let kind = c.dumpShapeMode;
    if (kind === "mixed") {
      let cW = c.dumpCircleRatio;
      let sW = c.dumpSquareRatio;
      const sum = cW + sW;
      if (sum > 1) {
        cW /= sum;
        sW /= sum;
      }
      const roll = rng();
      if (roll < cW) kind = "circle";
      else if (roll < cW + sW) kind = "pseudo_square";
      else kind = "polygon";
    }

    let verts = null;
    let maxR = r;
    let topY = -r;

    if (kind === "pseudo_square") {
      const baseRot = rng() * Math.PI * 0.5 + Math.PI * 0.25;
      const aspect = 1 + (rng() - 0.5) * clamp(0.10 + irr * 0.7, 0.04, 0.28);
      const step = Math.PI * 0.5;
      verts = [];
      maxR = 0;
      topY = 0;
      for (let i = 0; i < 4; i++) {
        const angJitter = (rng() - 0.5) * step * clamp(0.10 + irr * 0.85, 0.03, 0.30);
        const a = baseRot + i * step + angJitter;
        const radBase = r * (1.13 + (rng() - 0.5) * 2 * irr);
        const rad = clamp(radBase, r * 0.98, r * 1.32);
        const lx = Math.cos(a) * rad * aspect;
        const ly = Math.sin(a) * rad / aspect;
        const vr = Math.hypot(lx, ly);
        verts.push({ x: lx, y: ly, r: vr, a: Math.atan2(ly, lx) });
        if (vr > maxR) maxR = vr;
        if (ly < topY) topY = ly;
      }
    } else if (kind === "polygon") {
      const sidesMin = c.dumpPolySidesMin;
      const sidesMax = Math.max(sidesMin, c.dumpPolySidesMax);
      const sides = sidesMin + Math.floor(rng() * (sidesMax - sidesMin + 1));
      const baseRot = rng() * Math.PI * 2;
      const step = (Math.PI * 2) / sides;
      verts = [];
      maxR = 0;
      topY = 0;
      for (let i = 0; i < sides; i++) {
        const angJitter = (rng() - 0.5) * step * clamp(0.16 + irr * 1.25, 0.04, 0.42);
        const a = baseRot + i * step + angJitter;
        const radBase = r * (1.05 + (rng() - 0.5) * 2 * irr);
        const rad = clamp(radBase, r * 0.88, r * 1.24);
        const vx = Math.cos(a) * rad;
        const vy = Math.sin(a) * rad;
        verts.push({ x: vx, y: vy, r: rad, a });
        if (rad > maxR) maxR = rad;
        if (vy < topY) topY = vy;
      }
    }

    const shape = { kind, verts, maxR, topY };

    // Génération déterministe des micro-éléments d'intégration sur les bords (sous et sur le bord)
    const underDecals = [];
    const overDecals = [];
    const density = c.dumpEdgeDetailDensity;
    const maxAlpha = c.dumpEdgeDetailAlpha;
    if (density > 0.02 && maxAlpha > 0.02) {
      const underCount = Math.max(0, Math.round((4 + rng() * 4) * density));
      const underPalette = [
        [124, 78, 46],   // tôle rouillée
        [72, 82, 98],    // ferraille froide
        [46, 56, 50],    // mousse / terre sombre
        [88, 66, 52],    // poussière chaude
      ];
      for (let i = 0; i < underCount; i++) {
        const t = (i + rng() * 0.8) / Math.max(1, underCount);
        const pt = samplePerimeterPoint(shape, r, t, 4 + rng() * 8);
        const col = underPalette[Math.floor(rng() * underPalette.length)];
        const w = 14 + rng() * 26;
        const h = 7 + rng() * 14;
        underDecals.push({
          x: pt.x,
          y: pt.y,
          rot: pt.tangent + (rng() - 0.5) * 0.7,
          w,
          h,
          skew: (rng() - 0.5) * 7,
          alpha: clamp(maxAlpha * (0.35 + rng() * 0.5), 0.05, 0.65),
          color: rgbStr(col, 1),
          stroke: rgbStr([col[0] + 35, col[1] + 28, col[2] + 22], 1),
        });
      }

      const overCount = Math.max(0, Math.round((10 + rng() * 7) * density));
      const overPalette = [
        [156, 102, 62],  // éclat rouille
        [136, 150, 170], // éclat tôle claire
        [96, 124, 92],   // lichen / mousse urbaine
        [180, 148, 96],  // scotch / poussière sable
        [74, 84, 102],   // métal sombre
      ];
      for (let i = 0; i < overCount; i++) {
        const t = (i + rng() * 0.85) / Math.max(1, overCount);
        const radialOff = (rng() - 0.42) * 14; // chevauche la bordure interne & externe
        const pt = samplePerimeterPoint(shape, r, t, radialOff);
        const col = overPalette[Math.floor(rng() * overPalette.length)];
        const kindRoll = rng();
        const itemKind = kindRoll < 0.44 ? "shard" : (kindRoll < 0.68 ? "fleck" : (kindRoll < 0.86 ? "wire" : "bolt"));
        overDecals.push({
          kind: itemKind,
          x: pt.x,
          y: pt.y,
          rot: pt.tangent + (rng() - 0.5) * 1.1,
          w: itemKind === "shard" ? 9 + rng() * 16 : (itemKind === "wire" ? 12 + rng() * 16 : 3 + rng() * 5),
          h: itemKind === "shard" ? 4 + rng() * 8 : (itemKind === "wire" ? 4 + rng() * 6 : 2.5 + rng() * 4),
          bend: (rng() - 0.5) * 8,
          alpha: clamp(maxAlpha * (0.38 + rng() * 0.62), 0.06, maxAlpha),
          color: rgbStr(col, 1),
        });
      }
    }

    zone.shape = shape;
    zone.edgeUnderDecals = underDecals;
    zone.edgeOverDecals = overDecals;
    return shape;
  }

  function traceToyPadPath(ctx, zone, radiusOffset) {
    const off = radiusOffset || 0;
    const shape = zone && zone.shape;
    if (!shape || shape.kind === "circle" || !shape.verts || shape.verts.length < 3) {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, (zone ? zone.radius : 130) + off), 0, Math.PI * 2);
      return;
    }
    const verts = shape.verts;
    ctx.beginPath();
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      const s = Math.max(0.2, (v.r + off) / Math.max(1, v.r));
      const px = v.x * s;
      const py = v.y * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function clipToyPad(ctx, zone, radiusOffset) {
    traceToyPadPath(ctx, zone, radiusOffset === undefined ? -2 : radiusOffset);
    ctx.clip();
  }

  function isPointInToyPad(zone, wx, wy, pad) {
    const extra = pad || 0;
    const dx = wx - zone.x;
    const dy = wy - zone.y;
    const shape = zone && zone.shape;
    if (!shape || shape.kind === "circle" || !shape.verts || shape.verts.length < 3) {
      return Math.hypot(dx, dy) <= (zone.radius || 130) + extra;
    }
    const bound = (shape.maxR || zone.radius || 130) + extra;
    if (dx * dx + dy * dy > bound * bound) return false;
    const verts = shape.verts;
    let inside = false;
    for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
      const vi = verts[i];
      const vj = verts[j];
      const si = Math.max(0.2, (vi.r + extra) / Math.max(1, vi.r));
      const sj = Math.max(0.2, (vj.r + extra) / Math.max(1, vj.r));
      const xi = vi.x * si;
      const yi = vi.y * si;
      const xj = vj.x * sj;
      const yj = vj.y * sj;
      const intersect = ((yi > dy) !== (yj > dy)) && (dx < ((xj - xi) * (dy - yi)) / ((yj - yi) || 1e-6) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // Dessine le socle industriel (cercle, pseudo-carré ou polygone irrégulier) d'une zone jouet de Bric-Broc
  function drawToyPadFrame(ctx, zone, timeSec, opts) {
    const r = zone.radius;
    const accent = (opts && opts.accent) || zone.meta.color || "#f59e0b";
    const bgFill = (opts && opts.bg) || "rgba(18, 20, 28, 0.86)";
    const active = Boolean(zone.isInteracting || zone.hoverAlpha > 0.05);
    const shape = zone.shape;

    ctx.save();
    ctx.translate(zone.x, zone.y);

    // Petites plaques / taches d'intégration en alpha sous le pourtour
    if (zone.edgeUnderDecals && zone.edgeUnderDecals.length > 0) {
      for (let i = 0; i < zone.edgeUnderDecals.length; i++) {
        const d = zone.edgeUnderDecals[i];
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.5, -d.h * 0.5);
        ctx.lineTo(d.w * 0.5 + d.skew, -d.h * 0.42);
        ctx.lineTo(d.w * 0.44, d.h * 0.5);
        ctx.lineTo(-d.w * 0.48 - d.skew * 0.5, d.h * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = d.stroke;
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // Ombre portée
    ctx.save();
    ctx.translate(4, 7);
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    traceToyPadPath(ctx, zone, 6);
    ctx.fill();
    ctx.restore();

    // Rebords ferraille extérieure
    ctx.fillStyle = "#2b2833";
    traceToyPadPath(ctx, zone, 6);
    ctx.fill();

    // Rivets sur le pourtour
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    if (!shape || shape.kind === "circle" || !shape.verts) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3), 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const verts = shape.verts;
      for (let i = 0; i < verts.length; i++) {
        const v0 = verts[i];
        const v1 = verts[(i + 1) % verts.length];
        const s0 = (v0.r + 3) / Math.max(1, v0.r);
        const s1 = (v1.r + 3) / Math.max(1, v1.r);
        // Rivet près du sommet + rivet au milieu de l'arête
        ctx.beginPath();
        ctx.arc(v0.x * s0, v0.y * s0, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc((v0.x * s0 + v1.x * s1) * 0.5, (v0.y * s0 + v1.y * s1) * 0.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Fond de la zone jouet
    ctx.fillStyle = bgFill;
    traceToyPadPath(ctx, zone, 0);
    ctx.fill();

    // Halo néon pulsant si actif / survolé
    ctx.strokeStyle = accent;
    ctx.globalAlpha = active ? 0.92 : (0.38 + 0.14 * Math.sin(timeSec * 2.2 + zone.seed));
    ctx.lineWidth = active ? 3.2 : 2;
    ctx.lineJoin = "miter";
    traceToyPadPath(ctx, zone, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Passe légère en alpha par-dessus le bord du microGD pour l'intégrer au terrain Bric-Broc
  function drawToyPadEdgeOverlay(ctx, zone) {
    const list = zone && zone.edgeOverDecals;
    if (!list || list.length === 0) return;
    ctx.save();
    ctx.translate(zone.x, zone.y);
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.globalAlpha = d.alpha;
      if (d.kind === "shard") {
        // Petit éclat / bande de tôle anguleuse sans courbe
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.5, -d.h * 0.45);
        ctx.lineTo(d.w * 0.46, -d.h * 0.25);
        ctx.lineTo(d.w * 0.52, d.h * 0.48);
        ctx.lineTo(-d.w * 0.38, d.h * 0.36);
        ctx.closePath();
        ctx.fill();
      } else if (d.kind === "fleck") {
        // Petite touche de poussière / mousse / rouille polygonale
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(-d.w, -d.h * 0.3);
        ctx.lineTo(0, -d.h);
        ctx.lineTo(d.w * 0.9, 0);
        ctx.lineTo(d.w * 0.2, d.h * 0.9);
        ctx.lineTo(-d.w * 0.8, d.h * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (d.kind === "wire") {
        // Petit bout de câble / fil rigide en segments droits
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.5, 0);
        ctx.lineTo(0, d.bend * 0.45);
        ctx.lineTo(d.w * 0.5, -d.bend * 0.25);
        ctx.stroke();
      } else {
        // Petit écrou / boulon hexagonal
        ctx.fillStyle = d.color;
        const br = d.w * 0.45;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const bx = Math.cos(a) * br;
          const by = Math.sin(a) * br;
          if (k === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawToyBadge(ctx, zone) {
    const topY = (zone.shape && typeof zone.shape.topY === "number") ? zone.shape.topY : -(zone.radius || 130);
    const meta = zone.meta;
    ctx.save();
    ctx.translate(zone.x, zone.y + topY - 14);
    const label = `${meta.icon} ${meta.name}`;
    ctx.font = "700 11px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    const tw = ctx.measureText(label).width;
    const bw = tw + 16;
    const bh = 20;
    ctx.fillStyle = "rgba(15, 16, 24, 0.84)";
    ctx.strokeStyle = zone.isInteracting ? meta.color : "rgba(255,255,255,0.2)";
    ctx.lineWidth = zone.isInteracting ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 0.5);
    ctx.restore();
  }

  // Cache de sprites de dégradés radiaux & bandes linéaires (évite createRadialGradient/createLinearGradient par frame)
  const _radialSpriteCache = new Map();
  const _linearStripCache = new Map();

  function getRadialSprite(key, stops, fxFrac, fyFrac, r0Frac) {
    if (_radialSpriteCache.has(key)) return _radialSpriteCache.get(key);
    if (typeof document === "undefined") return null;
    if (_radialSpriteCache.size >= 64) {
      const oldest = _radialSpriteCache.keys().next().value;
      if (oldest !== undefined) _radialSpriteCache.delete(oldest);
    }
    const sz = 96;
    const half = sz * 0.5;
    const cv = document.createElement("canvas");
    cv.width = sz;
    cv.height = sz;
    const g = cv.getContext("2d");
    if (!g) return null;
    const fx = half + (fxFrac || 0) * half;
    const fy = half + (fyFrac || 0) * half;
    const r0 = Math.max(0.5, (r0Frac || 0.05) * half);
    const grad = g.createRadialGradient(fx, fy, r0, half, half, half);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(half, half, half, 0, Math.PI * 2);
    g.fill();
    _radialSpriteCache.set(key, cv);
    return cv;
  }

  function drawRadialSprite(ctx, x, y, r, key, stops, fxFrac, fyFrac, r0Frac) {
    if (!(r > 0)) return;
    const cv = getRadialSprite(key, stops, fxFrac, fyFrac, r0Frac);
    if (cv) {
      ctx.drawImage(cv, x - r, y - r, r * 2, r * 2);
    }
  }

  function getLinearStrip(key, stops) {
    if (_linearStripCache.has(key)) return _linearStripCache.get(key);
    if (typeof document === "undefined") return null;
    if (_linearStripCache.size >= 32) {
      const oldest = _linearStripCache.keys().next().value;
      if (oldest !== undefined) _linearStripCache.delete(oldest);
    }
    const cv = document.createElement("canvas");
    cv.width = 1;
    cv.height = 64;
    const g = cv.getContext("2d");
    if (!g) return null;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 1, 64);
    _linearStripCache.set(key, cv);
    return cv;
  }

  D.utils = {
    clamp,
    lerp,
    dist,
    lerpAngle,
    mulberry32,
    chunkSeed,
    chunkRng,
    hash2D,
    valueNoise2D,
    fbm2D,
    rgbStr,
    mixRgb,
    DEFAULT_DUMP_CONFIG,
    getDumpConfig,
    buildToyShape,
    traceToyPadPath,
    clipToyPad,
    isPointInToyPad,
    drawToyPadFrame,
    drawToyPadEdgeOverlay,
    drawToyBadge,
    getRadialSprite,
    drawRadialSprite,
    getLinearStrip,
  };
  D.TOY_CATALOG = TOY_CATALOG;
  D.TOY_BY_ID = TOY_BY_ID;
  D.toys = D.toys || {};
})();
