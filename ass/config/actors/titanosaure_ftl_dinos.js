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

  function drawPaperPiece(ctx, pathFn, opts) {
    const o = opts || {};
    const sdx = o.shadowDx !== undefined ? o.shadowDx : 1.2;
    const sdy = o.shadowDy !== undefined ? o.shadowDy : 1.7;
    const shadowAlpha = o.shadowAlpha !== undefined ? o.shadowAlpha : 0.24;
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

    if (o.cutEdge !== false) {
      ctx.save();
      ctx.clip();
      ctx.translate(-0.6, -0.7);
      ctx.beginPath();
      pathFn(ctx);
      ctx.strokeStyle = "rgba(255, 250, 240, 0.3)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      pathFn(ctx);
    }

    if (inkWidth > 0) {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = inkWidth;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  function drawFeet(ctx, phase, moving, color) {
    const stride = moving ? Math.sin(phase * 10) * 3.8 : 0;
    drawPaperPiece(ctx, (c) => {
      c.ellipse(-5 + stride, 10, 4.2, 2.8, 0, 0, Math.PI * 2);
    }, { fill: color, inkWidth: 0.9, shadowDx: 0.8, shadowDy: 1.2 });
    drawPaperPiece(ctx, (c) => {
      c.ellipse(5 - stride, 10, 4.2, 2.8, 0, 0, Math.PI * 2);
    }, { fill: color, inkWidth: 0.9, shadowDx: 0.8, shadowDy: 1.2 });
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

    // Double ombre portée au sol (pénombre + noyau oblique)
    ctx.fillStyle = "rgba(10, 8, 20, 0.2)";
    ctx.beginPath();
    ctx.ellipse(2 * scale, 12 * scale, 14.5 * scale, 6.2 * scale, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(10, 8, 20, 0.34)";
    ctx.beginPath();
    ctx.ellipse(0.8 * scale, 11 * scale, 11.5 * scale, 4.8 * scale, 0.06, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -bob);
    ctx.scale(facing * scale, scale);

    // Flash de dégâts
    const flash = (ent.hitFlash || 0) > 0;
    const mainCol = flash ? "#ffffff" : sp.colorMain;
    const bellyCol = flash ? "#ffe4e6" : sp.colorBelly;

    // Pieds animés
    drawFeet(ctx, phase, moving, mainCol);

    // Queue découpée
    const tailWag = Math.sin(timeSec * 5 + (ent.seed || 0)) * 2.5;
    drawPaperPiece(ctx, (c) => {
      c.moveTo(-7, 2);
      c.quadraticCurveTo(-18, 4 + tailWag, -20, -2 + tailWag);
      c.quadraticCurveTo(-14, -4 + tailWag, -6, -3);
      c.closePath();
    }, { fill: mainCol, inkWidth: 1.0, shadowDx: 1.0, shadowDy: 1.5 });

    if (sp.bodyType === "ankylo") {
      // Massue caudale papier découpé
      drawPaperPiece(ctx, (c) => {
        c.arc(-20, -1 + tailWag, 4.8, 0, Math.PI * 2);
      }, { fill: sp.colorAccent, inkWidth: 1.0, shadowDx: 1.0, shadowDy: 1.4 });
    }

    // Corps principal papier découpé
    drawPaperPiece(ctx, (c) => {
      if (sp.bodyType === "ankylo") {
        c.ellipse(0, 2, 13.5, 9.5, 0, 0, Math.PI * 2);
      } else if (sp.bodyType === "bronto") {
        c.ellipse(-1, 3, 12, 8.5, 0, 0, Math.PI * 2);
      } else {
        c.ellipse(0, 2, 10.5, 9.5, -0.1, 0, Math.PI * 2);
      }
    }, { fill: mainCol, inkWidth: 1.15, shadowDx: 1.4, shadowDy: 2.0 });

    // Ventre collé
    drawPaperPiece(ctx, (c) => {
      c.ellipse(2.5, 3.5, 6.2, 5.4, 0, 0, Math.PI * 2);
    }, { fill: bellyCol, inkWidth: 0.75, shadowDx: 0.8, shadowDy: 1.1 });

    // Plaques dorsales (Stégo / Ankylo)
    if (sp.bodyType === "stego") {
      const glow = 0.65 + 0.35 * Math.sin(timeSec * 5);
      for (let i = -2; i <= 1; i++) {
        drawPaperPiece(ctx, (c) => {
          c.moveTo(i * 4.5 - 3, -5);
          c.lineTo(i * 4.5, -13);
          c.lineTo(i * 4.5 + 3, -5);
          c.closePath();
        }, { fill: `rgba(56, 189, 248, ${glow})`, inkWidth: 0.85, shadowDx: 0.8, shadowDy: 1.2 });
      }
    } else if (sp.bodyType === "ankylo") {
      for (const sx of [-6, 0, 6]) {
        drawPaperPiece(ctx, (c) => {
          c.moveTo(sx - 2.5, -4);
          c.lineTo(sx, -9.5);
          c.lineTo(sx + 2.5, -4);
          c.closePath();
        }, { fill: sp.colorAccent, inkWidth: 0.85, shadowDx: 0.8, shadowDy: 1.1 });
      }
    }

    // Cou & Tête
    if (sp.bodyType === "bronto") {
      drawPaperPiece(ctx, (c) => {
        c.moveTo(3, 0);
        c.quadraticCurveTo(6.5, -9, 5.5, -15);
        c.lineTo(10.5, -15);
        c.quadraticCurveTo(11.5, -9, 7.5, 0);
        c.closePath();
      }, { fill: mainCol, inkWidth: 1.0, shadowDx: 1.1, shadowDy: 1.6 });
      ctx.translate(8, -15);
    } else {
      ctx.translate(5.5, -7.5);
    }

    // Tête papier découpé
    drawPaperPiece(ctx, (c) => {
      if (sp.bodyType === "rex" || sp.bodyType === "pirate") {
        c.ellipse(2, 0, 8.5, 6.5, 0.05, 0, Math.PI * 2);
      } else {
        c.ellipse(1.5, 0, 7.2, 5.8, 0, 0, Math.PI * 2);
      }
    }, { fill: mainCol, inkWidth: 1.1, shadowDx: 1.3, shadowDy: 1.8 });

    // Crête Parasaurolophus
    if (sp.bodyType === "para") {
      drawPaperPiece(ctx, (c) => {
        c.moveTo(-1, -4);
        c.quadraticCurveTo(-10, -10, -13, -5);
        c.quadraticCurveTo(-8, -2, -2, -1);
        c.closePath();
      }, { fill: sp.colorAccent, inkWidth: 0.9, shadowDx: 0.9, shadowDy: 1.3 });
    }

    // Accessoires signature
    if (sp.id === "tf_rexy_mecano") {
      drawPaperPiece(ctx, (c) => {
        c.roundRect(-1, -5.5, 9, 4, 1.5);
      }, { fill: "#0f172a", inkWidth: 0.8, shadowDx: 0.7, shadowDy: 1.0 });
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(3.5, -3.5, 2.3, 0, Math.PI * 2);
      ctx.arc(7, -3.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, 8);
      ctx.lineTo(12, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, 2, 2.5, 0.4, Math.PI * 1.7);
      ctx.stroke();
    } else if (sp.id === "tf_bronto_pompier") {
      drawPaperPiece(ctx, (c) => {
        c.arc(1, -2.5, 6.5, Math.PI, 0);
        c.lineTo(9, -2);
        c.lineTo(-7, -2);
        c.closePath();
      }, { fill: "#ef4444", inkWidth: 1.0, shadowDx: 0.9, shadowDy: 1.3 });
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-2, -6.5, 6, 2);
    } else if (sp.id === "tf_velo_pilote") {
      drawPaperPiece(ctx, (c) => {
        c.roundRect(0, -5, 8, 3.6, 1);
      }, { fill: "#78350f", inkWidth: 0.8, shadowDx: 0.7, shadowDy: 1.0 });
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(4.5, -3.2, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-3, 5);
      ctx.quadraticCurveTo(-11, 4 + Math.sin(timeSec * 12) * 2.5, -16, 7);
      ctx.stroke();
    } else if (sp.id === "tf_raptor_abordeur") {
      drawPaperPiece(ctx, (c) => {
        c.arc(1, -2, 6.6, Math.PI, 0);
      }, { fill: "#1e293b", inkWidth: 0.9, shadowDx: 0.8, shadowDy: 1.2 });
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-10, -6);
      ctx.stroke();
    }

    // Œil papier blanc + pupille + éclat
    drawPaperPiece(ctx, (c) => {
      c.arc(4.5, -1.2, 2.4, 0, Math.PI * 2);
    }, { fill: "#fffdf7", inkWidth: 0.7, shadowDx: 0.5, shadowDy: 0.7, cutEdge: false });
    ctx.fillStyle = sp.hostile ? "#991b1b" : "#0f172a";
    ctx.beginPath();
    ctx.arc(5.2, -1.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(4.9, -1.6, 0.55, 0, Math.PI * 2);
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
