// Utilitaires déterministes, bruit, couleurs et catalogue des 40 jouets interactifs du biome Dump.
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

  // Dessine le socle industriel circulaire standard d'une zone jouet de la décharge
  function drawToyPadFrame(ctx, zone, timeSec, opts) {
    const r = zone.radius;
    const accent = (opts && opts.accent) || zone.meta.color || "#f59e0b";
    const bgFill = (opts && opts.bg) || "rgba(18, 20, 28, 0.86)";
    const active = Boolean(zone.isInteracting || zone.hoverAlpha > 0.05);

    ctx.save();
    ctx.translate(zone.x, zone.y);

    // Ombre portée
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.arc(4, 7, r + 6, 0, Math.PI * 2);
    ctx.fill();

    // Rebords ferraille extérieure
    ctx.fillStyle = "#2b2833";
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.fill();

    // Rivets sur le pourtour
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fond de la zone jouet
    ctx.fillStyle = bgFill;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Halo néon pulsant si actif / survolé
    ctx.strokeStyle = accent;
    ctx.globalAlpha = active ? 0.92 : (0.38 + 0.14 * Math.sin(timeSec * 2.2 + zone.seed));
    ctx.lineWidth = active ? 3.2 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawToyBadge(ctx, zone) {
    const r = zone.radius;
    const meta = zone.meta;
    ctx.save();
    ctx.translate(zone.x, zone.y - r - 14);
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
    drawToyPadFrame,
    drawToyBadge,
  };
  D.TOY_CATALOG = TOY_CATALOG;
  D.TOY_BY_ID = TOY_BY_ID;
  D.toys = D.toys || {};
})();
