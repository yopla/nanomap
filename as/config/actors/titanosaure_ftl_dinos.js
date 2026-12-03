// Catalogue & rendu procédural des petits dinosaures d'équipage & abordeurs pour Titanosaure FTL
// (config/actors/titanosaure_ftl_dinos.js)
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  const SPECIES = [
    {
      id: "tf_rexy_mecano",
      name: "Rexy-Mécano",
      shortName: "Rexy",
      role: "Ingénieur",
      roleBadge: "🔧 Répar. ×1.8",
      icon: "🦖",
      hostile: false,
      bodyType: "rex",
      hp: 100,
      speed: 118,
      attack: 14,
      repairMult: 1.8,
      fireMult: 1.0,
      manningBonus: 0.2,
      dodgeBonus: 0,
      colorMain: "#f97316",
      colorBelly: "#fed7aa",
      colorAccent: "#38bdf8",
      cost: 28,
      desc: "Petit T-Rex à lunettes de soudure et clé à molette : répare brèches et systèmes ×1.8.",
    },
    {
      id: "tf_bronto_pompier",
      name: "Bronto-Pompier",
      shortName: "Bronto",
      role: "Pompier",
      roleBadge: "🧯 Feu ×2.0",
      icon: "🦕",
      hostile: false,
      bodyType: "bronto",
      hp: 115,
      speed: 108,
      attack: 11,
      repairMult: 1.1,
      fireMult: 2.0,
      fireResistant: true,
      manningBonus: 0.15,
      dodgeBonus: 0,
      colorMain: "#0284c7",
      colorBelly: "#bae6fd",
      colorAccent: "#ef4444",
      cost: 30,
      desc: "Petit brontosaure ignifugé avec casque rouge et lance à eau : éteint les incendies ×2.0.",
    },
    {
      id: "tf_velo_pilote",
      name: "Vélo-Pilote",
      shortName: "Vélo",
      role: "Pilote / Éclaireur",
      roleBadge: "✈️ Vitesse ×1.6 +6% Esq.",
      icon: "🦎",
      hostile: false,
      bodyType: "raptor",
      hp: 90,
      speed: 175,
      attack: 13,
      repairMult: 1.0,
      fireMult: 1.0,
      manningBonus: 0.25,
      dodgeBonus: 6,
      colorMain: "#16a34a",
      colorBelly: "#bbf7d0",
      colorAccent: "#facc15",
      cost: 30,
      desc: "Petit vélociraptor aviateur à écharpe : court ×1.6 plus vite et ajoute +6% d'esquive.",
    },
    {
      id: "tf_ankylo_garde",
      name: "Ankylo-Garde",
      shortName: "Ankylo",
      role: "Garde",
      roleBadge: "🛡️ 150 PV / Combat ×1.8",
      icon: "🛡️",
      hostile: false,
      bodyType: "ankylo",
      hp: 150,
      speed: 98,
      attack: 22,
      repairMult: 0.9,
      fireMult: 1.0,
      manningBonus: 0.15,
      dodgeBonus: 0,
      colorMain: "#ca8a04",
      colorBelly: "#fef08a",
      colorAccent: "#94a3b8",
      cost: 34,
      desc: "Petit ankylosaure blindé à massue caudale : tank redoutable contre les abordeurs.",
    },
    {
      id: "tf_stego_artilleur",
      name: "Stégo-Artilleur",
      shortName: "Stégo",
      role: "Artilleur / Boucliers",
      roleBadge: "⚡ Armes & Boucliers +35%",
      icon: "⚡",
      hostile: false,
      bodyType: "stego",
      hp: 105,
      speed: 110,
      attack: 14,
      repairMult: 1.0,
      fireMult: 1.0,
      manningBonus: 0.35,
      dodgeBonus: 0,
      colorMain: "#2563eb",
      colorBelly: "#bfdbfe",
      colorAccent: "#38bdf8",
      cost: 32,
      desc: "Petit stégosaure à plaques condensatrices : accélère armes et boucliers de +35%.",
    },
    {
      id: "tf_para_soigneur",
      name: "Para-Soigneur",
      shortName: "Para",
      role: "Soigneur & Bio-Énergie",
      roleBadge: "🌿 +3 PV/s salle & +1 Énergie",
      icon: "🌿",
      hostile: false,
      bodyType: "para",
      hp: 100,
      speed: 118,
      attack: 10,
      repairMult: 1.0,
      fireMult: 1.1,
      manningBonus: 0.2,
      dodgeBonus: 0,
      roomHealPerSec: 3.0,
      bonusPower: 1,
      colorMain: "#9333ea",
      colorBelly: "#e9d5ff",
      colorAccent: "#4ade80",
      cost: 36,
      desc: "Petit parasaurolophus herboriste : soigne sa salle (+3 PV/s) et fournit +1 énergie bonus.",
    },
    {
      id: "tf_raptor_abordeur",
      name: "Raptor-Pirate",
      shortName: "Pirate",
      role: "Abordeur Hostile",
      roleBadge: "🏴‍☠️ Saboteur",
      icon: "🏴‍☠️",
      hostile: true,
      bodyType: "pirate",
      hp: 95,
      speed: 132,
      attack: 16,
      repairMult: 0,
      fireMult: 0,
      manningBonus: 0,
      dodgeBonus: 0,
      colorMain: "#dc2626",
      colorBelly: "#fecaca",
      colorAccent: "#1e293b",
      cost: 0,
      desc: "Raptor corsaire parachuté sur le Titanosaure : attaque l'équipage et sabote les systèmes.",
    },
  ];

  const SPECIES_BY_ID = {};
  for (const sp of SPECIES) SPECIES_BY_ID[sp.id] = sp;
  const CREW_IDS = SPECIES.filter((s) => !s.hostile).map((s) => s.id);

  function tracePoly(c, pts) {
    if (!pts || pts.length < 2) return;
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      c.lineTo(pts[i][0], pts[i][1]);
    }
    c.closePath();
  }

  function traceRegularPoly(c, cx, cy, rx, ry, sides, rot = 0) {
    const n = Math.max(3, sides | 0);
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function mixHex(hex, targetHex, t) {
    const parse = (h) => {
      const clean = String(h || "#888888").replace("#", "");
      const full = clean.length === 3
        ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
        : clean.padEnd(6, "0").slice(0, 6);
      const n = parseInt(full, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const a = parse(hex);
    const b = parse(targetHex);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function drawPaperPiece(ctx, pathFn, opts) {
    const o = opts || {};
    const sdx = o.shadowDx !== undefined ? o.shadowDx : 1.4;
    const sdy = o.shadowDy !== undefined ? o.shadowDy : 1.9;
    const shadowAlpha = o.shadowAlpha !== undefined ? o.shadowAlpha : 0.28;
    const inkWidth = o.inkWidth !== undefined ? o.inkWidth : 1.05;
    const inkColor = o.inkColor || "#161020";

    if (shadowAlpha > 0 && (sdx !== 0 || sdy !== 0)) {
      ctx.save();
      ctx.translate(sdx, sdy);
      ctx.beginPath();
      pathFn(ctx);
      ctx.fillStyle = `rgba(12, 8, 22, ${shadowAlpha})`;
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    pathFn(ctx);
    if (o.fill) {
      ctx.fillStyle = o.fill;
      ctx.fill();
    }

    if (typeof o.facetFn === "function") {
      ctx.save();
      ctx.clip();
      o.facetFn(ctx);
      ctx.restore();
      ctx.beginPath();
      pathFn(ctx);
    }

    if (o.cutEdge !== false) {
      ctx.save();
      ctx.clip();
      ctx.translate(-0.65, -0.75);
      ctx.beginPath();
      pathFn(ctx);
      ctx.strokeStyle = "rgba(255, 250, 236, 0.45)";
      ctx.lineWidth = 1.25;
      ctx.lineJoin = "miter";
      ctx.miterLimit = 3;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      pathFn(ctx);
    }

    if (typeof o.creaseFn === "function") {
      ctx.save();
      ctx.clip();
      o.creaseFn(ctx);
      ctx.restore();
      ctx.beginPath();
      pathFn(ctx);
    }

    if (inkWidth > 0) {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = inkWidth;
      ctx.lineJoin = "miter";
      ctx.miterLimit = 3.5;
      ctx.lineCap = "butt";
      ctx.stroke();
    }
  }

  function drawFeet(ctx, phase, moving, color) {
    const stride = moving ? Math.sin(phase * 10) * 3.8 : 0;
    const dark = mixHex(color, "#120c1c", 0.22);
    drawPaperPiece(ctx, (c) => {
      const fx = -5 + stride;
      tracePoly(c, [
        [fx - 3.6, 7.2],
        [fx + 3.0, 7.2],
        [fx + 4.8, 12.6],
        [fx - 3.8, 12.6],
      ]);
    }, { fill: dark, inkWidth: 0.9, shadowDx: 0.9, shadowDy: 1.3 });
    drawPaperPiece(ctx, (c) => {
      const fx = 5 - stride;
      tracePoly(c, [
        [fx - 3.4, 7.2],
        [fx + 3.2, 7.2],
        [fx + 4.8, 12.6],
        [fx - 3.6, 12.6],
      ]);
    }, { fill: color, inkWidth: 0.9, shadowDx: 0.9, shadowDy: 1.3 });
  }

  function drawCrewDino(ctx, ent, timeSec, opts = null) {
    if (!ctx || !ent) return;
    const sp = SPECIES_BY_ID[ent.speciesId || ent.actorId] || SPECIES[0];
    const x = Number(ent.x) || 0;
    const y = Number(ent.y) || 0;
    const r = Number(ent.radius) || 17;
    const scale = (r / 17) * (sp.hostile ? 1.02 : 1.0);
    const moving = Math.hypot(ent.vx || 0, ent.vy || 0) > 8;
    const phase = ent.walkPhase || timeSec * 1.4 + (ent.seed || 0);
    const bob = moving ? Math.abs(Math.sin(phase * 10)) * 2.2 : Math.sin(timeSec * 3.2 + (ent.seed || 0)) * 0.9;
    const facing = ent.facing !== undefined ? (ent.facing >= 0 ? 1 : -1) : ((ent.vx || 0) < -4 ? -1 : 1);
    const selected = Boolean(opts && opts.selected);
    const showHud = opts && opts.showHud !== undefined ? opts.showHud : true;

    ctx.save();
    ctx.translate(x, y);

    // Aura Para-Soigneur
    if (sp.id === "tf_para_soigneur" && !opts?.portrait) {
      const pulse = 0.2 + 0.12 * Math.sin(timeSec * 3.5);
      ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 2, r + 9 + Math.sin(timeSec * 3.5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anneau de sélection
    if (selected) {
      const p = 1 + 0.08 * Math.sin(timeSec * 7);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 2, (r + 6) * p, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Double ombre portée polygonale au sol (pénombre + noyau oblique)
    ctx.fillStyle = "rgba(10, 8, 20, 0.2)";
    ctx.beginPath();
    traceRegularPoly(ctx, 2 * scale, 12 * scale, 14.8 * scale, 6.4 * scale, 8, 0.2);
    ctx.fill();
    ctx.fillStyle = "rgba(10, 8, 20, 0.34)";
    ctx.beginPath();
    traceRegularPoly(ctx, 0.8 * scale, 11 * scale, 11.6 * scale, 4.9 * scale, 7, 0.14);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -bob);
    ctx.scale(facing * scale, scale);

    // Flash de dégâts
    const flash = (ent.hitFlash || 0) > 0;
    const mainCol = flash ? "#ffffff" : sp.colorMain;
    const mainLight = flash ? "#ffffff" : mixHex(sp.colorMain, "#fff8eb", 0.22);
    const mainDark = flash ? "#e2e8f0" : mixHex(sp.colorMain, "#120c1c", 0.24);
    const bellyCol = flash ? "#ffe4e6" : sp.colorBelly;

    // Pieds animés polygonaux
    drawFeet(ctx, phase, moving, mainCol);

    // Queue polygonale découpée
    const tailWag = Math.sin(timeSec * 5 + (ent.seed || 0)) * 2.5;
    drawPaperPiece(ctx, (c) => {
      tracePoly(c, [
        [-6.5, -3.2],
        [-13.5, -3.8 + tailWag * 0.65],
        [-21.0, -2.0 + tailWag],
        [-15.5, 3.6 + tailWag * 0.75],
        [-6.8, 3.0],
      ]);
    }, { fill: mainDark, inkWidth: 1.0, shadowDx: 1.1, shadowDy: 1.6 });

    if (sp.bodyType === "ankylo") {
      // Massue caudale hexagonale papier découpé
      drawPaperPiece(ctx, (c) => {
        traceRegularPoly(c, -20.5, -1 + tailWag, 5.2, 4.8, 6, 0.25);
      }, { fill: sp.colorAccent, inkWidth: 1.0, shadowDx: 1.1, shadowDy: 1.5 });
    }

    // Corps principal polygonal papier découpé + facette pliée
    drawPaperPiece(ctx, (c) => {
      if (sp.bodyType === "ankylo") {
        tracePoly(c, [
          [-13.5, 3.5],
          [-10.0, -5.0],
          [-2.0, -7.8],
          [7.0, -6.5],
          [13.5, -1.0],
          [12.5, 6.5],
          [5.0, 11.0],
          [-8.0, 11.0],
        ]);
      } else if (sp.bodyType === "bronto") {
        tracePoly(c, [
          [-13.0, 4.0],
          [-9.5, -4.0],
          [-1.0, -5.8],
          [8.0, -4.0],
          [11.0, 2.5],
          [6.5, 11.0],
          [-7.5, 11.2],
        ]);
      } else {
        tracePoly(c, [
          [-10.8, 4.0],
          [-7.8, -5.5],
          [0.5, -7.8],
          [8.5, -5.0],
          [10.5, 2.2],
          [6.2, 11.0],
          [-5.8, 11.2],
        ]);
      }
    }, {
      fill: mainCol,
      inkWidth: 1.15,
      shadowDx: 1.6,
      shadowDy: 2.2,
      facetFn: (c) => {
        c.fillStyle = mainLight;
        c.beginPath();
        tracePoly(c, [[-16, -12], [16, -12], [15, 0], [0, -2.2], [-15, 1]]);
        c.fill();
      },
      creaseFn: (c) => {
        c.strokeStyle = "rgba(255,248,235,0.34)";
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(-11, 0.5);
        c.lineTo(0, -2.2);
        c.lineTo(10, -0.4);
        c.stroke();
      },
    });

    // Ventre polygonal collé
    drawPaperPiece(ctx, (c) => {
      tracePoly(c, [
        [-3.5, 2.0],
        [3.0, -1.6],
        [9.0, 1.0],
        [7.5, 8.2],
        [1.5, 9.2],
        [-3.2, 6.8],
      ]);
    }, { fill: bellyCol, inkWidth: 0.8, shadowDx: 0.9, shadowDy: 1.2 });

    // Plaques dorsales (Stégo / Ankylo)
    if (sp.bodyType === "stego") {
      const glow = 0.65 + 0.35 * Math.sin(timeSec * 5);
      for (let i = -2; i <= 1; i++) {
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [i * 4.5 - 2.6, -5],
            [i * 4.5 - 3.2, -9],
            [i * 4.5, -13.5],
            [i * 4.5 + 3.2, -9],
            [i * 4.5 + 2.6, -5],
          ]);
        }, { fill: `rgba(56, 189, 248, ${glow})`, inkWidth: 0.85, shadowDx: 0.9, shadowDy: 1.3 });
      }
    } else if (sp.bodyType === "ankylo") {
      for (const sx of [-6, 0, 6]) {
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [sx - 2.8, -4],
            [sx, -10.0],
            [sx + 2.8, -4],
          ]);
        }, { fill: sp.colorAccent, inkWidth: 0.85, shadowDx: 0.8, shadowDy: 1.1 });
      }
    }

    // Cou & Tête polygonale
    if (sp.bodyType === "bronto") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [2.8, 0.5],
          [5.2, -8.5],
          [5.4, -15.5],
          [10.8, -15.2],
          [10.4, -7.8],
          [7.8, 0.5],
        ]);
      }, { fill: mainCol, inkWidth: 1.0, shadowDx: 1.2, shadowDy: 1.7 });
      ctx.translate(8, -15);
    } else {
      ctx.translate(5.5, -7.5);
    }

    // Tête polygonale papier découpé
    drawPaperPiece(ctx, (c) => {
      if (sp.bodyType === "rex" || sp.bodyType === "pirate") {
        tracePoly(c, [
          [-6.4, -4.6],
          [1.5, -6.6],
          [10.6, -4.2],
          [10.4, 3.6],
          [2.2, 6.2],
          [-6.2, 4.2],
        ]);
      } else {
        tracePoly(c, [
          [-5.6, -4.2],
          [1.2, -5.8],
          [8.8, -3.0],
          [8.2, 3.6],
          [1.0, 5.6],
          [-5.4, 3.2],
        ]);
      }
    }, {
      fill: mainCol,
      inkWidth: 1.1,
      shadowDx: 1.4,
      shadowDy: 1.9,
      facetFn: (c) => {
        c.fillStyle = mainLight;
        c.beginPath();
        tracePoly(c, [[-8, -8], [12, -8], [12, -0.5], [-8, -1.5]]);
        c.fill();
      },
    });

    // Crête Parasaurolophus polygonale
    if (sp.bodyType === "para") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [-1, -4.2],
          [-8.5, -9.2],
          [-13.8, -5.4],
          [-9.0, -2.0],
          [-2, -1],
        ]);
      }, { fill: sp.colorAccent, inkWidth: 0.9, shadowDx: 1.0, shadowDy: 1.4 });
    }

    // Accessoires signature polygonaux
    if (sp.id === "tf_rexy_mecano") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [[-1.5, -5.6], [8.5, -5.6], [8.5, -1.4], [-1.5, -1.4]]);
      }, { fill: "#0f172a", inkWidth: 0.8, shadowDx: 0.7, shadowDy: 1.0 });
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      traceRegularPoly(ctx, 3.2, -3.5, 2.3, 2.1, 6, 0.2);
      traceRegularPoly(ctx, 7.0, -3.5, 2.1, 1.9, 6, 0.2);
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, 8);
      ctx.lineTo(12, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(11, 0.5);
      ctx.lineTo(14.5, 0.5);
      ctx.lineTo(15.5, 3.2);
      ctx.lineTo(12.5, 4.5);
      ctx.stroke();
    } else if (sp.id === "tf_bronto_pompier") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [-7.2, -2.0],
          [-4.8, -7.2],
          [1.2, -9.0],
          [6.8, -6.8],
          [9.2, -2.0],
        ]);
      }, { fill: "#ef4444", inkWidth: 1.0, shadowDx: 0.9, shadowDy: 1.3 });
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-2, -6.5, 6, 2);
    } else if (sp.id === "tf_velo_pilote") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [[0, -5.2], [8.2, -5.2], [8.2, -1.4], [0, -1.4]]);
      }, { fill: "#78350f", inkWidth: 0.8, shadowDx: 0.7, shadowDy: 1.0 });
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      traceRegularPoly(ctx, 4.5, -3.2, 2.2, 2.0, 6, 0.2);
      ctx.fill();
      const scarfWave = Math.sin(timeSec * 12) * 2.4;
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [-2.5, 3.6],
          [-10.5, 2.8 + scarfWave * 0.6],
          [-16.8, 5.5 + scarfWave],
          [-15.2, 8.2 + scarfWave],
          [-3.0, 6.2],
        ]);
      }, { fill: "#facc15", inkWidth: 0.75, shadowDx: 0.7, shadowDy: 1.0 });
    } else if (sp.id === "tf_raptor_abordeur") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [-5.6, -2.0],
          [-3.6, -7.2],
          [1.5, -8.4],
          [6.8, -6.2],
          [7.6, -2.0],
        ]);
      }, { fill: "#1e293b", inkWidth: 0.9, shadowDx: 0.8, shadowDy: 1.2 });
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [[-4, -3.5], [-10.5, -6.8], [-9.2, -3.4], [-4, -2.0]]);
      }, { fill: "#ef4444", inkWidth: 0.7, shadowDx: 0.6, shadowDy: 0.9 });
    }

    // Œil hexagonal papier blanc + pupille + éclat losange
    drawPaperPiece(ctx, (c) => {
      traceRegularPoly(c, 4.5, -1.2, 2.5, 2.4, 6, 0.2);
    }, { fill: "#fffdf7", inkWidth: 0.75, shadowDx: 0.5, shadowDy: 0.7, cutEdge: false });
    ctx.fillStyle = sp.hostile ? "#991b1b" : "#0f172a";
    ctx.beginPath();
    traceRegularPoly(ctx, 5.2, -1.2, 1.25, 1.25, 6, 0.2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    traceRegularPoly(ctx, 4.9, -1.6, 0.6, 0.6, 4, 0);
    ctx.fill();

    // Effet d'action en cours (réparation / extinction / combat)
    if (ent.actionState === "repair") {
      const spark = Math.sin(timeSec * 22);
      ctx.strokeStyle = spark > 0 ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(10, 4);
      ctx.lineTo(15, 0);
      ctx.moveTo(11, 0);
      ctx.lineTo(14, 5);
      ctx.stroke();
    } else if (ent.actionState === "extinguish") {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(6, 5);
      ctx.quadraticCurveTo(14, 2 + Math.sin(timeSec * 18) * 3, 21, 5);
      ctx.stroke();
    } else if (ent.actionState === "combat") {
      ctx.strokeStyle = sp.hostile ? "#f87171" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(10, 4, 6, -0.7, 0.7);
      ctx.stroke();
    }

    ctx.restore();

    // Barre de PV et étiquette au-dessus du dino
    if (showHud && !opts?.portrait) {
      const maxHp = Math.max(1, ent.maxHp || sp.hp);
      const hpRatio = clamp((ent.hp !== undefined ? ent.hp : maxHp) / maxHp, 0, 1);
      const bw = 32;
      const by = -r - 12;

      ctx.fillStyle = "rgba(6, 10, 20, 0.82)";
      ctx.fillRect(-bw * 0.5 - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = sp.hostile ? "#ef4444" : (hpRatio > 0.45 ? "#4ade80" : "#facc15");
      ctx.fillRect(-bw * 0.5, by, bw * hpRatio, 4);

      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(4, 8, 16, 0.9)";
      ctx.lineWidth = 2.8;
      const label = ent.name || sp.shortName;
      ctx.strokeText(label, 0, by - 4);
      ctx.fillStyle = sp.hostile ? "#fecaca" : (selected ? "#fde047" : "#f8fafc");
      ctx.fillText(label, 0, by - 4);
    }

    ctx.restore();
  }

  function drawCrewDino25D(ctx, ent, projectPoint, _eased, timeSec, opts = null) {
    if (!ent || typeof projectPoint !== "function") return;
    const pt = projectPoint(ent.x, ent.y, 12);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale, pt.scale);
    ctx.translate(-ent.x, -ent.y);
    drawCrewDino(ctx, ent, timeSec, opts);
    ctx.restore();
  }

  function drawCrewPortrait(canvas, speciesId, timeSec = 0) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width || 64;
    const h = canvas.height || 64;
    ctx.clearRect(0, 0, w, h);
    const sp = SPECIES_BY_ID[speciesId] || SPECIES[0];

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.22)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.7)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.46, 0, Math.PI * 2);
    ctx.fill();

    drawCrewDino(
      ctx,
      {
        speciesId: sp.id,
        x: w * 0.48,
        y: h * 0.58,
        facing: 1,
        vx: 0,
        vy: 0,
        radius: Math.min(w, h) * 0.25,
        seed: 1,
      },
      timeSec,
      { showHud: false, portrait: true }
    );
  }

  const mod = {
    SPECIES,
    SPECIES_BY_ID,
    CREW_IDS,
    drawCrewDino,
    drawCrewDino25D,
    drawCrewPortrait,
    create: (x, y, rng, opts) => {
      const sid = (opts && (opts.actorId || opts.speciesId)) || SPECIES[0].id;
      const sp = SPECIES_BY_ID[sid] || SPECIES[0];
      return {
        actorId: sp.id,
        speciesId: sp.id,
        name: sp.shortName,
        x: Number(x) || 0,
        y: Number(y) || 0,
        vx: 0,
        vy: 0,
        facing: 1,
        radius: 17,
        hp: sp.hp,
        maxHp: sp.hp,
        speed: sp.speed,
        seed: rng ? rng() * 10 : 1,
        walkPhase: 0,
        hitFlash: 0,
        actionState: "idle",
      };
    },
    updateOne: (ent, dt) => {
      if (!ent) return;
      ent.walkPhase = (ent.walkPhase || 0) + dt * 2.5;
      if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt * 3);
    },
    drawOne: (ctx, ent, timeSec) => drawCrewDino(ctx, ent, timeSec),
    draw25D: (ctx, ent, projectPoint, eased, timeSec) => drawCrewDino25D(ctx, ent, projectPoint, eased, timeSec),
    reset: () => {},
  };

  A["titanosaure_ftl_dinos"] = mod;
  for (const sp of SPECIES) {
    A[sp.id] = Object.assign({}, mod, {
      create: (x, y, rng, opts) => mod.create(x, y, rng, Object.assign({}, opts || {}, { actorId: sp.id })),
    });
  }
})();
