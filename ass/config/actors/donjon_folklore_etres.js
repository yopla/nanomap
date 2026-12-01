// Catalogue & rendu procédural des 20 êtres du folklore fantastique international
// (config/actors/donjon_folklore_etres.js)
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  const BEINGS = [
    {
      id: "df_etre_kobold", num: 1, name: "Kobold", origin: "Allemagne", flag: "🇩🇪", icon: "⛏️",
      bodyStyle: "kobold", role: "digger", roleLabel: "Mineur à lanterne", homeRoom: "antre",
      speed: 128, digPower: 1.55, workPower: 1.0, carryCap: 1, starter: true,
      colors: { main: "#d97706", secondary: "#78350f", accent: "#fde047", eye: "#fef08a" },
      description: "Lutin mineur des galeries allemandes coiffé d'un casque à lanterne, expert pour excaver or et fer."
    },
    {
      id: "df_etre_korrigane", num: 2, name: "Korrigane", origin: "Bretagne / Celte", flag: "🍀", icon: "🪨",
      bodyStyle: "korrigane", role: "crafter", roleLabel: "Tailleuse de pierre", homeRoom: "scierie",
      speed: 116, digPower: 1.15, workPower: 1.4, carryCap: 1, starter: false,
      colors: { main: "#7c3aed", secondary: "#4c1d95", accent: "#ddd6fe", eye: "#e9d5ff" },
      description: "Fée des landes et mégalithes bretons qui taille la pierre brute et débite les racines avec précision."
    },
    {
      id: "df_etre_kitsune", num: 3, name: "Kitsune", origin: "Japon", flag: "🇯🇵", icon: "🦊",
      bodyStyle: "kitsune", role: "scholar", roleLabel: "Érudite aux 9 queues", homeRoom: "bibliotheque",
      speed: 134, digPower: 0.9, workPower: 1.5, carryCap: 1, starter: false,
      colors: { main: "#ea580c", secondary: "#fff7ed", accent: "#38bdf8", eye: "#fef08a" },
      description: "Renard céleste japonais entouré de feux follets azur qui calligraphie encres runiques et grimoires."
    },
    {
      id: "df_etre_kodama", num: 4, name: "Kodama", origin: "Japon", flag: "🇯🇵", icon: "🌱",
      bodyStyle: "kodama", role: "grower", roleLabel: "Esprit des racines", homeRoom: "couvoir",
      speed: 112, digPower: 0.85, workPower: 1.35, carryCap: 1, starter: false,
      colors: { main: "#dcfce7", secondary: "#86efac", accent: "#4ade80", eye: "#052e16" },
      description: "Esprit lumineux des arbres japonais qui fait prospérer champignons et festins fongiques."
    },
    {
      id: "df_etre_anansi", num: 5, name: "Anansi", origin: "Ghana / Ashanti", flag: "🇬🇭", icon: "🕷️",
      bodyStyle: "anansi", role: "hauler", roleLabel: "Tisseur porteur", homeRoom: "atelier",
      speed: 146, digPower: 1.0, workPower: 1.25, carryCap: 2, starter: false,
      colors: { main: "#1e293b", secondary: "#facc15", accent: "#fb923c", eye: "#fef08a" },
      description: "Araignée conteuse d'Afrique de l'Ouest au chapeau d'or, championne du transport et des mécanismes."
    },
    {
      id: "df_etre_djinn", num: 6, name: "Djinn", origin: "Monde arabe", flag: "🌙", icon: "🧞",
      bodyStyle: "djinn", role: "smith", roleLabel: "Génie de la forge", homeRoom: "fonderie",
      speed: 132, digPower: 1.25, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#0284c7", secondary: "#7dd3fc", accent: "#fbbf24", eye: "#ffffff" },
      description: "Esprit de flamme sans fumée coiffé d'un turban saphir qui fond le fer et forge les armes runiques."
    },
    {
      id: "df_etre_domovoi", num: 7, name: "Domovoï", origin: "Folklore slave", flag: "🏠", icon: "🧔",
      bodyStyle: "domovoi", role: "caretaker", roleLabel: "Gardien du foyer", homeRoom: "antre",
      speed: 114, digPower: 1.2, workPower: 1.25, carryCap: 1, starter: true,
      colors: { main: "#b45309", secondary: "#fde68a", accent: "#f87171", eye: "#1e293b" },
      description: "Petit esprit barbu bienveillant des foyers slaves qui entretient les couchettes et veille sur le donjon."
    },
    {
      id: "df_etre_leshy", num: 8, name: "Leshy", origin: "Folklore slave", flag: "🌲", icon: "🦌",
      bodyStyle: "leshy", role: "warden", roleLabel: "Gardien sylvestre", homeRoom: "scierie",
      speed: 118, digPower: 1.25, workPower: 1.3, carryCap: 2, starter: false,
      colors: { main: "#15803d", secondary: "#854d0e", accent: "#a3e635", eye: "#bef264" },
      description: "Seigneur cornu des bois et mousses profondes, expert du bois racinaire et des lourdes charges."
    },
    {
      id: "df_etre_huldra", num: 9, name: "Huldra", origin: "Norvège / Nordique", flag: "🇳🇴", icon: "🌿",
      bodyStyle: "huldra", role: "healer", roleLabel: "Fée des thermes", homeRoom: "thermes",
      speed: 124, digPower: 0.9, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#059669", secondary: "#fde68a", accent: "#2dd4bf", eye: "#ecfdf5" },
      description: "Esprit des montagnes scandinaves à queue de renard qui distille les vapeurs thermales apaisantes."
    },
    {
      id: "df_etre_nisse", num: 10, name: "Nisse", origin: "Scandinavie", flag: "🇸🇪", icon: "⚙️",
      bodyStyle: "nisse", role: "tinker", roleLabel: "Bricoleur runique", homeRoom: "atelier",
      speed: 130, digPower: 1.15, workPower: 1.5, carryCap: 1, starter: false,
      colors: { main: "#dc2626", secondary: "#e2e8f0", accent: "#facc15", eye: "#0f172a" },
      description: "Lutin nordique au grand bonnet rouge qui assemble rouages des colons et automates runiques."
    },
    {
      id: "df_etre_leprechaun", num: 11, name: "Leprechaun", origin: "Irlande", flag: "🇮🇪", icon: "🍀",
      bodyStyle: "leprechaun", role: "treasurer", roleLabel: "Maître de l'or", homeRoom: "tresor",
      speed: 136, digPower: 1.1, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#16a34a", secondary: "#ea580c", accent: "#facc15", eye: "#ecfccb" },
      description: "Cordonnier irlandais au haut-de-forme émeraude qui frappe les pièces d'or et garde les coffres royaux."
    },
    {
      id: "df_etre_quetzal", num: 12, name: "Quetzalcoatl", origin: "Mésoamérique", flag: "🇲🇽", icon: "🪶",
      bodyStyle: "quetzal", role: "alchemist", roleLabel: "Serpent à plumes", homeRoom: "alchimie",
      speed: 134, digPower: 1.0, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#10b981", secondary: "#fbbf24", accent: "#f43f5e", eye: "#fef08a" },
      description: "Divinité à plumes émeraude et or qui taille les cristaux et distille les élixirs mystiques."
    },
    {
      id: "df_etre_qilin", num: 13, name: "Qilin", origin: "Chine", flag: "🇨🇳", icon: "🐉",
      bodyStyle: "qilin", role: "guardian", roleLabel: "Chimère sacrée", homeRoom: "sanctuaire",
      speed: 126, digPower: 1.05, workPower: 1.6, carryCap: 1, starter: false,
      colors: { main: "#eab308", secondary: "#14b8a6", accent: "#fef08a", eye: "#fffbeb" },
      description: "Créature auspicieuse à écailles d'or et crinière de jade qui sanctifie talismans et cœurs arcaniques."
    },
    {
      id: "df_etre_dokkaebi", num: 14, name: "Dokkaebi", origin: "Corée", flag: "🇰🇷", icon: "👹",
      bodyStyle: "dokkaebi", role: "brewer", roleLabel: "Hôte de taverne", homeRoom: "taverne",
      speed: 122, digPower: 1.25, workPower: 1.35, carryCap: 1, starter: false,
      colors: { main: "#e11d48", secondary: "#334155", accent: "#fbbf24", eye: "#fef08a" },
      description: "Esprit farceur coréen muni de sa massue magique qui organise banquets légendaires et nectars."
    },
    {
      id: "df_etre_naga", num: 15, name: "Naga", origin: "Inde / Asie du Sud-Est", flag: "🇮🇳", icon: "🐍",
      bodyStyle: "naga", role: "mystic", roleLabel: "Gardien des eaux", homeRoom: "thermes",
      speed: 128, digPower: 1.0, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#0891b2", secondary: "#f59e0b", accent: "#67e8f9", eye: "#fef08a" },
      description: "Serpent couronné des royaumes souterrains qui purifie les bassins thermaux et canalise le mana."
    },
    {
      id: "df_etre_simurgh", num: 16, name: "Simurgh", origin: "Perse / Iran", flag: "🇮🇷", icon: "🦚",
      bodyStyle: "simurgh", role: "archivist", roleLabel: "Oiseau millénaire", homeRoom: "bibliotheque",
      speed: 140, digPower: 0.9, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#9333ea", secondary: "#f59e0b", accent: "#38bdf8", eye: "#fde047" },
      description: "Oiseau royal persan aux plumes irisées, détenteur de tous les savoirs anciens et grimoires."
    },
    {
      id: "df_etre_taniwha", num: 17, name: "Taniwha", origin: "Maori / N.-Zélande", flag: "🇳🇿", icon: "🐲",
      bodyStyle: "taniwha", role: "champion", roleLabel: "Dragon protecteur", homeRoom: "caserne",
      speed: 118, digPower: 1.35, workPower: 1.4, carryCap: 1, starter: false,
      colors: { main: "#0d9488", secondary: "#115e59", accent: "#5eead4", eye: "#fef08a" },
      description: "Dragon des cavernes et rivières maories qui s'entraîne à la caserne et forge l'élite du donjon."
    },
    {
      id: "df_etre_chaneque", num: 18, name: "Chaneque", origin: "Nahua / Mexique", flag: "🇲🇽", icon: "🍄",
      bodyStyle: "chaneque", role: "digger", roleLabel: "Éclaireur fongique", homeRoom: "couvoir",
      speed: 138, digPower: 1.45, workPower: 1.15, carryCap: 1, starter: false,
      colors: { main: "#84cc16", secondary: "#ef4444", accent: "#fef08a", eye: "#1a2e05" },
      description: "Petit lutin mexicain au chapeau champignon tacheté qui déniche les veines cachées et creuse vite."
    },
    {
      id: "df_etre_ekeko", num: 19, name: "Ekeko", origin: "Andes / Bolivie-Pérou", flag: "🇧🇴", icon: "🎒",
      bodyStyle: "ekeko", role: "hauler", roleLabel: "Colporteur d'abondance", homeRoom: "tresor",
      speed: 120, digPower: 1.0, workPower: 1.35, carryCap: 2, starter: false,
      colors: { main: "#e11d48", secondary: "#fbbf24", accent: "#38bdf8", eye: "#0f172a" },
      description: "Esprit joyeux des Andes en poncho coloré portant mille trésors, double capacité de transport."
    },
    {
      id: "df_etre_bunyip", num: 20, name: "Bunyip", origin: "Aborigène / Australie", flag: "🇦🇺", icon: "🐊",
      bodyStyle: "bunyip", role: "champion", roleLabel: "Colosse des abysses", homeRoom: "caserne",
      speed: 106, digPower: 1.5, workPower: 1.35, carryCap: 2, starter: false,
      colors: { main: "#4f46e5", secondary: "#312e81", accent: "#a5b4fc", eye: "#fde047" },
      description: "Gardien amphibie massif des gouffres australiens dont la force brise les roches les plus dures."
    }
  ];

  const BY_ID = {};
  for (const b of BEINGS) BY_ID[b.id] = b;

  function getById(id) {
    return BY_ID[id] || null;
  }

  function drawStar(ctx, x, y, r, spikes, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / spikes - Math.PI * 0.5;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEyes(ctx, ex, ey, spread, r, eyeCol) {
    ctx.fillStyle = eyeCol || "#fff";
    ctx.beginPath();
    ctx.arc(-spread + ex, ey, r, 0, Math.PI * 2);
    ctx.arc(spread + ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#090d16";
    ctx.beginPath();
    ctx.arc(-spread + ex + 0.5, ey, r * 0.48, 0, Math.PI * 2);
    ctx.arc(spread + ex + 0.5, ey, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBeing(ctx, spec, x, y, animPhase = 0, facing = 1, scale = 1, opts = null) {
    const s = spec || BEINGS[0];
    const c = s.colors || { main: "#c084fc", secondary: "#4c1d95", accent: "#fde047", eye: "#fff" };
    const bob = Math.sin(animPhase * 2) * 1.8;
    const walkSwing = Math.sin(animPhase * 2) * 3.2;
    const dir = facing < 0 ? -1 : 1;
    const sc = (scale || 1) * (opts && opts.sizeScale ? opts.sizeScale : 1);

    ctx.save();
    ctx.translate(x, y);

    // Ombre au sol
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(0, 10 * sc, 12 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir * sc, sc);
    ctx.translate(0, bob);

    const style = s.bodyStyle;

    if (style === "kitsune") {
      // Queues éventail lumineuses
      for (let t = -2; t <= 2; t++) {
        ctx.save();
        ctx.translate(-6, 2);
        ctx.rotate(-0.65 + t * 0.28 + Math.sin(animPhase + t) * 0.08);
        ctx.fillStyle = t === 0 ? c.secondary : c.main;
        ctx.beginPath();
        ctx.ellipse(-7, 0, 9, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Corps & tête renard
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.ellipse(2, 4, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Oreilles pointues
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.moveTo(-7, -6); ctx.lineTo(-9, -17); ctx.lineTo(-2, -10);
      ctx.moveTo(2, -10); ctx.lineTo(7, -17); ctx.lineTo(8, -6);
      ctx.fill();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(0, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 1.5, -7, 3.2, 2.0, c.eye);
      // Feu follet flottant
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(12, -11 + Math.sin(animPhase * 3) * 2, 3.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "kodama") {
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.ellipse(0, 4, 6.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const headTilt = Math.sin(animPhase * 1.4) * 0.16;
      ctx.save();
      ctx.translate(0, -7);
      ctx.rotate(headTilt);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.eye;
      ctx.beginPath();
      ctx.arc(-3, -1, 1.8, 0, Math.PI * 2);
      ctx.arc(3.2, -1.5, 2.1, 0, Math.PI * 2);
      ctx.ellipse(0.2, 3.2, 1.6, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (style === "anansi") {
      ctx.strokeStyle = c.main;
      ctx.lineWidth = 2.2;
      for (let side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const ang = (l - 1) * 0.45 + Math.sin(animPhase * 3 + l) * 0.15;
          ctx.beginPath();
          ctx.moveTo(side * 5, 1 + l * 2);
          ctx.lineTo(side * (12 + l), -2 + l * 4 + Math.sin(ang) * 3);
          ctx.lineTo(side * (14 + l), 8 + l * 2);
          ctx.stroke();
        }
      }
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(0, 1, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.arc(0, 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Chapeau haut de forme doré
      ctx.fillStyle = c.accent;
      ctx.fillRect(-8, -9, 16, 3);
      ctx.fillStyle = c.secondary;
      ctx.fillRect(-5, -16, 10, 7);
      drawEyes(ctx, 1, -3, 3.0, 2.0, c.eye);
    } else if (style === "djinn") {
      // Queue de fumée tourbillonnante
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.quadraticCurveTo(-11, 11, -3 + Math.sin(animPhase * 2) * 3, 14);
      ctx.quadraticCurveTo(6, 11, 5, 4);
      ctx.fill();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(0, -1, 10, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Turban et joyau
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.ellipse(0, -11, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(2, -12, 2.6, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 1.5, -5, 3.2, 2.0, c.eye);
    } else if (style === "quetzal" || style === "naga") {
      // Corps serpentin ondulant
      ctx.strokeStyle = c.main;
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-9, 8 + Math.sin(animPhase * 2) * 2);
      ctx.quadraticCurveTo(-2, 4, 0, -2);
      ctx.quadraticCurveTo(2, -8, 4, -10);
      ctx.stroke();
      if (style === "quetzal") {
        // Plumes dorsales & panache
        ctx.fillStyle = c.secondary;
        for (let f = 0; f < 4; f++) {
          ctx.beginPath();
          ctx.ellipse(-6 + f * 3, -4 - f * 2.5, 5, 2.2, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.ellipse(-1, -15, 7, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Capuchon cobra & couronne
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.ellipse(3, -8, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.accent;
        ctx.fillRect(0, -16, 6, 4);
      }
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(4, -9, 6.2, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 4.5, -10, 2.5, 1.8, c.eye);
    } else if (style === "simurgh") {
      // Ailes déployées & queue irisée
      const flap = Math.sin(animPhase * 3) * 0.25;
      ctx.fillStyle = c.secondary;
      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.ellipse(-9, 4 + t * 3, 8, 2.5, t * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.rotate(flap);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(-6, -4, 9, 4.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(6, -4, 9, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bec et huppe
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(6, -7); ctx.lineTo(12, -5); ctx.lineTo(6, -3);
      ctx.fill();
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.arc(-1, -13, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 2, -6, 2.5, 1.8, c.eye);
    } else if (style === "qilin" || style === "taniwha" || style === "bunyip") {
      // Quadrupèdes / dragons mythiques
      ctx.fillStyle = c.secondary;
      ctx.fillRect(-8, 4 + walkSwing * 0.3, 4, 6);
      ctx.fillRect(4, 4 - walkSwing * 0.3, 4, 6);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(0, 1, 12, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(7, -6, 7.2, 0, Math.PI * 2);
      ctx.fill();
      if (style === "qilin") {
        // Cornes dorées & crinière jade
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(2, -8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(6, -12); ctx.lineTo(4, -19);
        ctx.moveTo(9, -12); ctx.lineTo(11, -18);
        ctx.stroke();
      } else if (style === "taniwha") {
        // Crête dorsale dentelée
        ctx.fillStyle = c.accent;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(-9 + k * 4, -5); ctx.lineTo(-7 + k * 4, -12); ctx.lineTo(-5 + k * 4, -5);
          ctx.fill();
        }
      } else {
        // Bunyip cornes & mâchoire large
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(9, -13, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawEyes(ctx, 7.5, -7, 2.6, 1.9, c.eye);
    } else {
      // Humanoïdes folkloriques (Kobold, Korrigane, Domovoi, Leshy, Huldra, Nisse, Leprechaun, Dokkaebi, Chaneque, Ekeko)
      // Pieds
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.ellipse(-4, 9 + walkSwing * 0.3, 3.6, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(4, 9 - walkSwing * 0.3, 3.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Corps / tunique
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(0, 2, 8.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Accessoires de corps
      if (style === "ekeko") {
        // Sac d'abondance dans le dos
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(-8, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.secondary;
        ctx.fillRect(-11, -3, 6, 3);
      } else if (style === "huldra") {
        // Queue de renard discrète
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.ellipse(-10, 3, 6, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === "dokkaebi") {
        // Massue magique
        ctx.fillStyle = c.accent;
        ctx.save();
        ctx.translate(9, 1);
        ctx.rotate(-0.4);
        ctx.fillRect(-1.5, -10, 3.5, 11);
        ctx.beginPath();
        ctx.arc(0, -10, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tête
      ctx.fillStyle = style === "dokkaebi" ? c.main : "#fde6d8";
      ctx.beginPath();
      ctx.arc(0, -6.5, 7, 0, Math.PI * 2);
      ctx.fill();

      // Barbe pour Domovoï / Nisse
      if (style === "domovoi" || style === "nisse") {
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.moveTo(-6, -5); ctx.lineTo(0, 5); ctx.lineTo(6, -5);
        ctx.fill();
      }

      // Coiffes distinctives
      if (style === "kobold") {
        // Casque mineur + lampe frontale brillante
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(0, -9, 7.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(5, -11.5, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === "nisse") {
        // Grand bonnet pointu rouge
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.moveTo(-7.5, -9); ctx.lineTo(1, -22); ctx.lineTo(7.5, -9);
        ctx.fill();
      } else if (style === "leprechaun") {
        // Haut-de-forme vert avec boucle d'or
        ctx.fillStyle = c.main;
        ctx.fillRect(-9, -11.5, 18, 2.8);
        ctx.fillRect(-5.5, -20, 11, 9);
        ctx.fillStyle = c.accent;
        ctx.fillRect(-5.5, -14, 11, 2.5);
      } else if (style === "chaneque") {
        // Chapeau champignon tacheté
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(0, -10, 10, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(-4, -14, 2, 0, Math.PI * 2);
        ctx.arc(3, -15, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === "leshy") {
        // Ramure de cerf
        ctx.strokeStyle = c.secondary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-3, -12); ctx.lineTo(-8, -20);
        ctx.moveTo(-6, -16); ctx.lineTo(-10, -15);
        ctx.moveTo(3, -12); ctx.lineTo(8, -20);
        ctx.moveTo(6, -16); ctx.lineTo(10, -15);
        ctx.stroke();
      } else if (style === "dokkaebi") {
        // Petite corne d'oni
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(-4, -12); ctx.lineTo(-5, -18); ctx.lineTo(-1, -13);
        ctx.moveTo(4, -12); ctx.lineTo(5, -18); ctx.lineTo(1, -13);
        ctx.fill();
      } else if (style === "korrigane" || style === "huldra") {
        // Couronne végétale ou runique
        ctx.fillStyle = c.accent;
        drawStar(ctx, 0, -14, 4, 4, c.accent);
      } else if (style === "ekeko") {
        // Chullo andin
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(0, -10, 7.4, Math.PI, 0);
        ctx.fill();
      }

      drawEyes(ctx, 1, -7, 2.8, 1.7, c.eye);
    }

    // Pioche animée si en train de creuser
    if (opts && opts.digging) {
      const swing = Math.sin(animPhase * 9) * 0.85;
      ctx.save();
      ctx.translate(8, -1);
      ctx.rotate(swing);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(0, -11);
      ctx.stroke();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -10, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Ressource portée au-dessus de la tête (Settlers hauling)
    if (opts && opts.carryIcon) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 28 * sc, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(opts.carryIcon, x, y - 27.5 * sc);
      ctx.restore();
    }
  }

  function drawBeing25D(ctx, spec, x, y, projectPoint, _eased, timeSec, opts) {
    if (typeof projectPoint !== "function") return;
    const pt = projectPoint(x, y, 10);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale, pt.scale);
    drawBeing(ctx, spec, 0, 0, timeSec * 3.5, (opts && opts.facing) || 1, 1, opts);
    ctx.restore();
  }

  function drawPortrait(canvas, specOrId, timeSec = 0) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width || 64;
    const h = canvas.height || 64;
    ctx.clearRect(0, 0, w, h);
    const spec = typeof specOrId === "string" ? (BY_ID[specOrId] || BEINGS[0]) : (specOrId || BEINGS[0]);
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, "rgba(192, 132, 252, 0.25)");
    grad.addColorStop(1, "rgba(15, 20, 32, 0.7)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.46, 0, Math.PI * 2);
    ctx.fill();
    drawBeing(ctx, spec, w * 0.5, h * 0.58, timeSec * 2, 1, Math.min(w, h) / 42, null);
  }

  window.DonjonFolkloreActors = {
    BEINGS,
    BY_ID,
    getById,
    drawBeing,
    drawBeing25D,
    drawPortrait,
  };

  // Compatibilité avec window.AssemblageActors (pour actors.json, AstroPark et host_core.js)
  const mod = {
    BEINGS,
    BY_ID,
    create: (x, y, rng, opts) => {
      const aid = (opts && (opts.actorId || opts.speciesId)) || BEINGS[0].id;
      const spec = BY_ID[aid] || BEINGS[0];
      return {
        actorId: spec.id,
        speciesId: spec.id,
        x: Number(x) || 0,
        y: Number(y) || 0,
        vx: 0,
        vy: 0,
        angle: rng ? rng() * Math.PI * 2 : 0,
        radius: 18,
        hp: 85,
        maxHp: 85,
        speed: spec.speed,
        walkPhase: 0,
        hitFlash: 0,
      };
    },
    updateOne: (ent, dt) => {
      if (!ent) return;
      ent.walkPhase = (ent.walkPhase || 0) + dt * 3.5;
      if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt * 3);
    },
    drawOne: (ctx, ent, timeSec) => {
      if (!ent) return;
      const spec = BY_ID[ent.speciesId || ent.actorId] || BEINGS[0];
      drawBeing(ctx, spec, ent.x, ent.y, ent.walkPhase || timeSec * 3, (ent.vx || 1) >= 0 ? 1 : -1, 1, null);
    },
    draw25D: (ctx, ent, projectPoint, eased, timeSec) => {
      if (!ent) return;
      const spec = BY_ID[ent.speciesId || ent.actorId] || BEINGS[0];
      drawBeing25D(ctx, spec, ent.x, ent.y, projectPoint, eased, timeSec, { facing: (ent.vx || 1) >= 0 ? 1 : -1 });
    },
    reset: () => {},
  };
  mod.update = mod.updateOne;
  mod.draw = mod.drawOne;

  A["donjon_folklore_etres"] = mod;
  for (const b of BEINGS) {
    A[b.id] = Object.assign({}, mod, {
      create: (x, y, rng, opts) => mod.create(x, y, rng, Object.assign({}, opts || {}, { actorId: b.id })),
    });
  }
})();
