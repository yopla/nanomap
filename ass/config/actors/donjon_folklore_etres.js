// Catalogue & rendu vectoriel animé des 20 lutins/êtres du folklore robotisés + 6 Robots Mineurs
// (config/actors/donjon_folklore_etres.js)
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});

  const MINER_ROBOTS = [
    {
      id: "robot_foreuse",
      name: "Foreuse-Bot MK-I",
      icon: "🤖",
      role: "digger",
      roleLabel: "Robot Foreuse",
      homeRoom: "antre",
      speed: 130,
      digPower: 1.7,
      workPower: 0.95,
      colors: { main: "#f59e0b", secondary: "#334155", accent: "#fde047", visor: "#38bdf8" },
      description: "Robot de chantier monté sur chenilles, équipé d'une foreuse rotative à haute fréquence."
    },
    {
      id: "robot_cargo",
      name: "Cargo-Bot Benne",
      icon: "🚜",
      role: "hauler",
      roleLabel: "Robot Transporteur",
      homeRoom: "tresor",
      speed: 148,
      digPower: 1.0,
      workPower: 1.4,
      colors: { main: "#eab308", secondary: "#1e293b", accent: "#fb923c", visor: "#4ade80" },
      description: "Transporteur blindé muni d'une benne à minerai et d'un gyrophare de galerie."
    },
    {
      id: "robot_laser",
      name: "Sonde-Bot Laser",
      icon: "🛸",
      role: "digger",
      roleLabel: "Drone Laser",
      homeRoom: "alchimie",
      speed: 142,
      digPower: 1.55,
      workPower: 1.2,
      colors: { main: "#0284c7", secondary: "#0f172a", accent: "#67e8f9", visor: "#facc15" },
      description: "Drone antigravité découpant la roche dure grâce à un faisceau focalisé."
    },
    {
      id: "robot_soudeur",
      name: "Soudeur-Bot Méca",
      icon: "🔧",
      role: "crafter",
      roleLabel: "Robot Assembleur",
      homeRoom: "atelier",
      speed: 124,
      digPower: 1.1,
      workPower: 1.65,
      colors: { main: "#64748b", secondary: "#1e293b", accent: "#f59e0b", visor: "#38bdf8" },
      description: "Bipède articulé des chaînes robotiques qui soude et assemble les composants."
    },
    {
      id: "robot_thermo",
      name: "Thermo-Bot Fondeur",
      icon: "🔥",
      role: "smith",
      roleLabel: "Robot Fondeur",
      homeRoom: "fonderie",
      speed: 116,
      digPower: 1.3,
      workPower: 1.55,
      colors: { main: "#ea580c", secondary: "#292524", accent: "#fde047", visor: "#fb7185" },
      description: "Unité thermique blindée à cœur incandescent opérant devant les hauts-fourneaux."
    },
    {
      id: "robot_prisme",
      name: "Prisme-Bot Quartz",
      icon: "💎",
      role: "scholar",
      roleLabel: "Drone Cristallin",
      homeRoom: "bibliotheque",
      speed: 136,
      digPower: 1.15,
      workPower: 1.6,
      colors: { main: "#6366f1", secondary: "#1e1b4b", accent: "#38bdf8", visor: "#a5f3fc" },
      description: "Collecteur de données et extracteur de cristaux guidé par anneaux magnétiques."
    }
  ];

  const MINER_ROBOT_BY_ID = {};
  for (const r of MINER_ROBOTS) MINER_ROBOT_BY_ID[r.id] = r;

  const BEINGS = [
    {
      id: "df_etre_kobold", num: 1, name: "Méca-Kobold", origin: "Allemagne", flag: "🇩🇪", icon: "⛏️",
      bodyStyle: "kobold", role: "digger", roleLabel: "Lutin robot mineur", homeRoom: "antre",
      speed: 130, digPower: 1.6, workPower: 1.05, carryCap: 1, starter: true,
      colors: { main: "#d97706", secondary: "#475569", accent: "#fde047", eye: "#38bdf8" },
      description: "Lutin mineur allemand en châssis mécanique coiffé d'un casque-projecteur."
    },
    {
      id: "df_etre_korrigane", num: 2, name: "Méca-Korrigane", origin: "Bretagne / Celte", flag: "🍀", icon: "🪨",
      bodyStyle: "korrigane", role: "crafter", roleLabel: "Automate tailleur", homeRoom: "scierie",
      speed: 118, digPower: 1.15, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#7c3aed", secondary: "#334155", accent: "#ddd6fe", eye: "#38bdf8" },
      description: "Fée mégalithique bretonne en exo-armure runique découpant pierre et bois."
    },
    {
      id: "df_etre_kitsune", num: 3, name: "Cyber-Kitsune", origin: "Japon", flag: "🇯🇵", icon: "🦊",
      bodyStyle: "kitsune", role: "scholar", roleLabel: "Drone aux 9 queues", homeRoom: "bibliotheque",
      speed: 136, digPower: 0.95, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#ea580c", secondary: "#cbd5e1", accent: "#38bdf8", eye: "#fef08a" },
      description: "Renard mécanique japonais à capteurs holographiques gérant le centre de données."
    },
    {
      id: "df_etre_kodama", num: 4, name: "Bot-Kodama", origin: "Japon", flag: "🇯🇵", icon: "🌱",
      bodyStyle: "kodama", role: "grower", roleLabel: "Bio-drone sylvain", homeRoom: "couvoir",
      speed: 114, digPower: 0.9, workPower: 1.4, carryCap: 1, starter: false,
      colors: { main: "#dcfce7", secondary: "#64748b", accent: "#4ade80", eye: "#38bdf8" },
      description: "Petit automate en céramique blanche veillant sur la serre hydro-fongique."
    },
    {
      id: "df_etre_anansi", num: 5, name: "Méca-Anansi", origin: "Ghana / Ashanti", flag: "🇬🇭", icon: "🕷️",
      bodyStyle: "anansi", role: "hauler", roleLabel: "Hexapode porteur", homeRoom: "atelier",
      speed: 146, digPower: 1.0, workPower: 1.35, carryCap: 2, starter: false,
      colors: { main: "#334155", secondary: "#facc15", accent: "#fb923c", eye: "#38bdf8" },
      description: "Araignée robotisée au chapeau doré transportant les pièces sur six pattes servo."
    },
    {
      id: "df_etre_djinn", num: 6, name: "Turbine-Djinn", origin: "Monde arabe", flag: "🌙", icon: "🧞",
      bodyStyle: "djinn", role: "smith", roleLabel: "Réacteur de forge", homeRoom: "fonderie",
      speed: 134, digPower: 1.25, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#0284c7", secondary: "#94a3b8", accent: "#fbbf24", eye: "#67e8f9" },
      description: "Génie robotique propulsé par réacteur plasma qui pilote les hauts-fourneaux."
    },
    {
      id: "df_etre_domovoi", num: 7, name: "Robo-Domovoï", origin: "Folklore slave", flag: "🏠", icon: "🧔",
      bodyStyle: "domovoi", role: "caretaker", roleLabel: "Nain mécanicien", homeRoom: "antre",
      speed: 118, digPower: 1.25, workPower: 1.3, carryCap: 1, starter: true,
      colors: { main: "#b45309", secondary: "#94a3b8", accent: "#38bdf8", eye: "#fef08a" },
      description: "Nain barbu mécanique veillant sur les docks de charge et la maintenance."
    },
    {
      id: "df_etre_leshy", num: 8, name: "Méca-Leshy", origin: "Folklore slave", flag: "🌲", icon: "🦌",
      bodyStyle: "leshy", role: "warden", roleLabel: "Garde forestier bot", homeRoom: "scierie",
      speed: 120, digPower: 1.25, workPower: 1.35, carryCap: 2, starter: false,
      colors: { main: "#15803d", secondary: "#64748b", accent: "#a3e635", eye: "#38bdf8" },
      description: "Automate à ramure d'acier débitant poutres et bois d'étayage."
    },
    {
      id: "df_etre_huldra", num: 9, name: "Hydro-Huldra", origin: "Norvège / Nordique", flag: "🇳🇴", icon: "🌿",
      bodyStyle: "huldra", role: "healer", roleLabel: "Unité maintenance", homeRoom: "thermes",
      speed: 126, digPower: 0.95, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#059669", secondary: "#cbd5e1", accent: "#2dd4bf", eye: "#a5f3fc" },
      description: "Esprit scandinave caréné régulant vapeur et bains d'huile des mineurs."
    },
    {
      id: "df_etre_nisse", num: 10, name: "Méca-Nisse", origin: "Scandinavie", flag: "🇸🇪", icon: "⚙️",
      bodyStyle: "nisse", role: "tinker", roleLabel: "Lutin roboticien", homeRoom: "atelier",
      speed: 132, digPower: 1.2, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#dc2626", secondary: "#cbd5e1", accent: "#facc15", eye: "#38bdf8" },
      description: "Lutin nordique en armure au bonnet rouge assemblant rouages et automates."
    },
    {
      id: "df_etre_leprechaun", num: 11, name: "Gold-Leprechaun", origin: "Irlande", flag: "🇮🇪", icon: "🍀",
      bodyStyle: "leprechaun", role: "treasurer", roleLabel: "Lutin trie-pépites", homeRoom: "tresor",
      speed: 138, digPower: 1.15, workPower: 1.5, carryCap: 1, starter: false,
      colors: { main: "#16a34a", secondary: "#475569", accent: "#facc15", eye: "#fde047" },
      description: "Lutin irlandais cybernétique calibrant chaque lingot d'or extrait."
    },
    {
      id: "df_etre_quetzal", num: 12, name: "Méca-Quetzal", origin: "Mésoamérique", flag: "🇲🇽", icon: "🪶",
      bodyStyle: "quetzal", role: "alchemist", roleLabel: "Drone raffineur", homeRoom: "alchimie",
      speed: 136, digPower: 1.05, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#10b981", secondary: "#fbbf24", accent: "#38bdf8", eye: "#fef08a" },
      description: "Serpent articulé à plaques solaires émeraude polissant les cristaux."
    },
    {
      id: "df_etre_qilin", num: 13, name: "Réacteur-Qilin", origin: "Chine", flag: "🇨🇳", icon: "🐉",
      bodyStyle: "qilin", role: "guardian", roleLabel: "Chimère blindée", homeRoom: "sanctuaire",
      speed: 128, digPower: 1.1, workPower: 1.6, carryCap: 1, starter: false,
      colors: { main: "#eab308", secondary: "#0f766e", accent: "#38bdf8", eye: "#67e8f9" },
      description: "Chimère d'acier doré veillant sur la stabilité du cœur réacteur."
    },
    {
      id: "df_etre_dokkaebi", num: 14, name: "Méca-Dokkaebi", origin: "Corée", flag: "🇰🇷", icon: "👹",
      bodyStyle: "dokkaebi", role: "brewer", roleLabel: "Lutin cantinier bot", homeRoom: "taverne",
      speed: 124, digPower: 1.3, workPower: 1.4, carryCap: 1, starter: false,
      colors: { main: "#e11d48", secondary: "#334155", accent: "#fbbf24", eye: "#fde047" },
      description: "Esprit coréen robotisé muni d'une clé-massue servant la cantine des mineurs."
    },
    {
      id: "df_etre_naga", num: 15, name: "Hydro-Naga", origin: "Inde / Asie du Sud-Est", flag: "🇮🇳", icon: "🐍",
      bodyStyle: "naga", role: "mystic", roleLabel: "Serpent des conduits", homeRoom: "thermes",
      speed: 130, digPower: 1.05, workPower: 1.45, carryCap: 1, starter: false,
      colors: { main: "#0891b2", secondary: "#f59e0b", accent: "#67e8f9", eye: "#fef08a" },
      description: "Serpent mécatronique inspectant les tuyauteries thermales et la vapeur."
    },
    {
      id: "df_etre_simurgh", num: 16, name: "Data-Simurgh", origin: "Perse / Iran", flag: "🇮🇷", icon: "🦚",
      bodyStyle: "simurgh", role: "archivist", roleLabel: "Drone archiviste", homeRoom: "bibliotheque",
      speed: 140, digPower: 0.95, workPower: 1.55, carryCap: 1, starter: false,
      colors: { main: "#9333ea", secondary: "#f59e0b", accent: "#38bdf8", eye: "#67e8f9" },
      description: "Oiseau mécanique persan aux ailes solaires compilant les cartes géologiques."
    },
    {
      id: "df_etre_taniwha", num: 17, name: "Blindé-Taniwha", origin: "Maori / N.-Zélande", flag: "🇳🇿", icon: "🐲",
      bodyStyle: "taniwha", role: "champion", roleLabel: "Dragon foreur", homeRoom: "caserne",
      speed: 120, digPower: 1.45, workPower: 1.4, carryCap: 1, starter: false,
      colors: { main: "#0d9488", secondary: "#334155", accent: "#5eead4", eye: "#fde047" },
      description: "Dragon mécanique maori patrouillant les galeries profondes."
    },
    {
      id: "df_etre_chaneque", num: 18, name: "Méca-Chaneque", origin: "Nahua / Mexique", flag: "🇲🇽", icon: "🍄",
      bodyStyle: "chaneque", role: "digger", roleLabel: "Lutin sondeur", homeRoom: "couvoir",
      speed: 140, digPower: 1.5, workPower: 1.2, carryCap: 1, starter: false,
      colors: { main: "#84cc16", secondary: "#ef4444", accent: "#fef08a", eye: "#38bdf8" },
      description: "Petit lutin mexicain robotisé au radar champignon dénichant les filons."
    },
    {
      id: "df_etre_ekeko", num: 19, name: "Cargo-Ekeko", origin: "Andes / Bolivie-Pérou", flag: "🇧🇴", icon: "🎒",
      bodyStyle: "ekeko", role: "hauler", roleLabel: "Nain convoyeur", homeRoom: "tresor",
      speed: 124, digPower: 1.05, workPower: 1.4, carryCap: 2, starter: false,
      colors: { main: "#e11d48", secondary: "#fbbf24", accent: "#38bdf8", eye: "#fef08a" },
      description: "Esprit andin en poncho blindé portant double charge de minerais."
    },
    {
      id: "df_etre_bunyip", num: 20, name: "Heavy-Bunyip", origin: "Aborigène / Australie", flag: "🇦🇺", icon: "🐊",
      bodyStyle: "bunyip", role: "champion", roleLabel: "Colosse concasseur", homeRoom: "caserne",
      speed: 110, digPower: 1.55, workPower: 1.35, carryCap: 2, starter: false,
      colors: { main: "#4f46e5", secondary: "#1e293b", accent: "#a5b4fc", eye: "#fde047" },
      description: "Garde amphibie blindé brisant les parois granitiques sans effort."
    }
  ];

  const BY_ID = {};
  for (const b of BEINGS) BY_ID[b.id] = b;

  function getById(id) {
    return BY_ID[id] || MINER_ROBOT_BY_ID[id] || null;
  }

  function getRobotById(id) {
    return MINER_ROBOT_BY_ID[id] || null;
  }

  function drawVisorEyes(ctx, ex, ey, w, h, ledCol) {
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(ex - w * 0.5, ey - h * 0.5, w, h, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ledCol || "#38bdf8";
    ctx.beginPath();
    ctx.arc(ex - w * 0.22, ey, 1.5, 0, Math.PI * 2);
    ctx.arc(ex + w * 0.22, ey, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAntenna(ctx, x, y, animPhase, col) {
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 6);
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(animPhase * 4.5);
    ctx.fillStyle = col || "#facc15";
    ctx.globalAlpha = 0.55 + blink * 0.45;
    ctx.beginPath();
    ctx.arc(x, y - 7, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawDrillTool(ctx, x, y, animPhase, digging) {
    const thrust = digging ? Math.sin(animPhase * 12) * 3.0 : 0;
    ctx.save();
    ctx.translate(x + thrust, y);
    // Corps foreuse
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.fillRect(-2, -3, 7, 6);
    ctx.strokeRect(-2, -3, 7, 6);
    // Pointe hélicoïdale
    ctx.fillStyle = digging ? "#fde047" : "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(5, -3.5);
    ctx.lineTo(14, 0);
    ctx.lineTo(5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (digging) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(15, Math.sin(animPhase * 18) * 2.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCarryBubble(ctx, x, y, sc, carryIcon) {
    if (!carryIcon) return;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y - 28 * sc, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(carryIcon, x, y - 27.5 * sc);
    ctx.restore();
  }

  function drawMinerRobot(ctx, spec, x, y, animPhase = 0, facing = 1, scale = 1, opts = null) {
    const s = spec || MINER_ROBOTS[0];
    const c = s.colors || { main: "#f59e0b", secondary: "#334155", accent: "#fde047", visor: "#38bdf8" };
    const bob = Math.sin(animPhase * 2.5) * 1.4;
    const dir = facing < 0 ? -1 : 1;
    const sc = (scale || 1) * (opts && opts.sizeScale ? opts.sizeScale : 1);
    const id = s.id;

    ctx.save();
    ctx.translate(x, y);

    // Ombre
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(0, 10 * sc, 12 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir * sc, sc);
    ctx.translate(0, bob);

    if (id === "robot_laser" || id === "robot_prisme") {
      // Drones lévitants
      ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 9, 6 + Math.sin(animPhase * 6) * 1.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(animPhase * 1.6);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -2, 13, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = c.main;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -3, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawVisorEyes(ctx, 1.5, -4, 10, 4.5, c.visor);
      drawAntenna(ctx, -4, -12, animPhase, c.accent);
      if (opts && opts.digging) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(8, -2);
        ctx.lineTo(19, 1);
        ctx.stroke();
      }
    } else {
      // Chenilles ou bottes robotiques
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-10, 5, 20, 6, 3);
      ctx.fill();
      ctx.stroke();
      // Galets animés
      const treadOff = (animPhase * 4) % 4;
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(-6 + (treadOff % 2), 8, 1.5, 0, Math.PI * 2);
      ctx.arc(0, 8, 1.5, 0, Math.PI * 2);
      ctx.arc(6 - (treadOff % 2), 8, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Benne pour Cargo-Bot
      if (id === "robot_cargo") {
        ctx.fillStyle = c.secondary;
        ctx.fillRect(-12, -4, 10, 9);
        ctx.fillStyle = c.accent;
        ctx.fillRect(-11, -6, 8, 3);
      }

      // Châssis principal
      ctx.fillStyle = c.main;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-9, -6, 18, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Cœur thermique pour Thermo-Bot
      if (id === "robot_thermo") {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(0, 1, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tête & casque mineur
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.roundRect(-7, -15, 14, 10, 3.5);
      ctx.fill();
      ctx.stroke();

      // Casque + lampe frontale
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(0, -14, 7.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(5.5, -15, 2.6, 0, Math.PI * 2);
      ctx.fill();

      drawVisorEyes(ctx, 1, -10.5, 9, 4.2, c.visor);
      drawAntenna(ctx, -4, -19, animPhase, c.accent);
      drawDrillTool(ctx, 8, 0, animPhase, Boolean(opts && opts.digging));
    }

    ctx.restore();
    drawCarryBubble(ctx, x, y, sc, opts && opts.carryIcon);
  }

  function drawMinerRobot25D(ctx, spec, x, y, projectPoint, _eased, timeSec, opts) {
    if (typeof projectPoint !== "function") return;
    const pt = projectPoint(x, y, 10);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale, pt.scale);
    drawMinerRobot(ctx, spec, 0, 0, timeSec * 3.5, (opts && opts.facing) || 1, 1, opts);
    ctx.restore();
  }

  function drawBeing(ctx, spec, x, y, animPhase = 0, facing = 1, scale = 1, opts = null) {
    const s = spec || BEINGS[0];
    if (MINER_ROBOT_BY_ID[s.id]) {
      drawMinerRobot(ctx, s, x, y, animPhase, facing, scale, opts);
      return;
    }
    const c = s.colors || { main: "#f59e0b", secondary: "#475569", accent: "#fde047", eye: "#38bdf8" };
    const bob = Math.sin(animPhase * 2) * 1.8;
    const walkSwing = Math.sin(animPhase * 2) * 3.2;
    const dir = facing < 0 ? -1 : 1;
    const sc = (scale || 1) * (opts && opts.sizeScale ? opts.sizeScale : 1);

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(0, 10 * sc, 12 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir * sc, sc);
    ctx.translate(0, bob);

    const style = s.bodyStyle;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;

    if (style === "kitsune") {
      for (let t = -2; t <= 2; t++) {
        ctx.save();
        ctx.translate(-6, 2);
        ctx.rotate(-0.65 + t * 0.28 + Math.sin(animPhase + t) * 0.08);
        ctx.fillStyle = t === 0 ? c.secondary : c.main;
        ctx.beginPath();
        ctx.ellipse(-7, 0, 9, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.roundRect(-8, -5, 16, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.moveTo(-7, -6); ctx.lineTo(-9, -17); ctx.lineTo(-2, -10);
      ctx.moveTo(2, -10); ctx.lineTo(7, -17); ctx.lineTo(8, -6);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawVisorEyes(ctx, 1.5, -7, 9, 4.2, c.eye);
      drawAntenna(ctx, 0, -14, animPhase, c.accent);
    } else if (style === "kodama") {
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.roundRect(-6, -2, 12, 11, 4);
      ctx.fill();
      ctx.stroke();
      const headTilt = Math.sin(animPhase * 1.4) * 0.14;
      ctx.save();
      ctx.translate(0, -7);
      ctx.rotate(headTilt);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawVisorEyes(ctx, 0.5, -0.5, 9, 4.2, c.eye);
      ctx.restore();
    } else if (style === "anansi") {
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2.2;
      for (const side of [-1, 1]) {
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
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.fillRect(-8, -9, 16, 3);
      ctx.fillStyle = c.secondary;
      ctx.fillRect(-5, -16, 10, 7);
      drawVisorEyes(ctx, 1, -3, 8.5, 4, c.eye);
    } else if (style === "djinn") {
      // Tuyère plasma inférieure
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(-5, 5);
      ctx.lineTo(0, 15 + Math.sin(animPhase * 8) * 2);
      ctx.lineTo(5, 5);
      ctx.fill();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.roundRect(-9, -8, 18, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.ellipse(0, -11, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(2, -12, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawVisorEyes(ctx, 1.5, -5, 9, 4, c.eye);
    } else if (style === "quetzal" || style === "naga") {
      ctx.strokeStyle = c.main;
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-9, 8 + Math.sin(animPhase * 2) * 2);
      ctx.quadraticCurveTo(-2, 4, 0, -2);
      ctx.quadraticCurveTo(2, -8, 4, -10);
      ctx.stroke();
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.arc(4, -9, 6.5, 0, Math.PI * 2);
      ctx.fill();
      drawVisorEyes(ctx, 4.5, -10, 7.5, 3.6, c.eye);
      drawAntenna(ctx, 3, -15, animPhase, c.accent);
    } else if (style === "simurgh") {
      const flap = Math.sin(animPhase * 3) * 0.25;
      ctx.save();
      ctx.rotate(flap);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.ellipse(-6, -4, 9, 4.2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(6, -4, 9, 4.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.roundRect(-7, -7, 14, 15, 5);
      ctx.fill();
      ctx.stroke();
      drawVisorEyes(ctx, 1.5, -4, 8, 3.8, c.eye);
      drawAntenna(ctx, 0, -10, animPhase, c.accent);
    } else if (style === "qilin" || style === "taniwha" || style === "bunyip") {
      ctx.fillStyle = "#475569";
      ctx.fillRect(-8, 4 + walkSwing * 0.3, 4, 6);
      ctx.fillRect(4, 4 - walkSwing * 0.3, 4, 6);
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.roundRect(-11, -6, 22, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(1, -13, 12, 10, 4);
      ctx.fill();
      ctx.stroke();
      drawVisorEyes(ctx, 7.5, -8.5, 8, 3.8, c.eye);
      drawAntenna(ctx, 5, -13, animPhase, c.accent);
    } else {
      // Nains & lutins du folklore en forme robot
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(-4, 9 + walkSwing * 0.3, 3.8, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(4, 9 - walkSwing * 0.3, 3.8, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Torse armure métallique avec rivets
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.roundRect(-8, -4, 16, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.secondary;
      ctx.fillRect(-5, 0, 10, 5);

      if (style === "ekeko") {
        ctx.fillStyle = c.accent;
        ctx.fillRect(-11, -3, 4, 9);
      } else if (style === "dokkaebi") {
        ctx.fillStyle = c.accent;
        ctx.fillRect(8, -8, 3, 10);
      }

      // Tête robotique métallique
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.roundRect(-6.5, -13.5, 13, 10, 3.5);
      ctx.fill();
      ctx.stroke();

      // Barbe métallique articulée
      if (style === "domovoi" || style === "nisse") {
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.moveTo(-5.5, -5); ctx.lineTo(0, 4); ctx.lineTo(5.5, -5);
        ctx.fill();
      }

      // Coiffes emblématiques adaptées robot + lampe frontale
      if (style === "kobold") {
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(0, -12, 7.5, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(5, -13.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === "nisse") {
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.moveTo(-7.5, -12); ctx.lineTo(1, -23); ctx.lineTo(7.5, -12);
        ctx.fill();
      } else if (style === "leprechaun") {
        ctx.fillStyle = c.main;
        ctx.fillRect(-9, -14, 18, 2.8);
        ctx.fillRect(-5.5, -22, 11, 8.5);
        ctx.fillStyle = c.accent;
        ctx.fillRect(-5.5, -16.5, 11, 2.5);
      } else if (style === "chaneque") {
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(0, -12.5, 9.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(-4, -16, 1.8, 0, Math.PI * 2);
        ctx.arc(3, -17, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === "leshy") {
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-3, -13); ctx.lineTo(-8, -20);
        ctx.moveTo(3, -13); ctx.lineTo(8, -20);
        ctx.stroke();
      } else if (style === "ekeko") {
        ctx.fillStyle = c.secondary;
        ctx.beginPath();
        ctx.arc(0, -12.5, 7.2, Math.PI, 0);
        ctx.fill();
      }

      drawVisorEyes(ctx, 0.8, -9, 9, 4, c.eye);
      drawAntenna(ctx, -4.5, -16, animPhase, c.accent);
    }

    // Foreuse/pioche-laser animée pendant le creusement
    if (opts && opts.digging) {
      drawDrillTool(ctx, 8, -1, animPhase, true);
    }

    ctx.restore();
    drawCarryBubble(ctx, x, y, sc, opts && opts.carryIcon);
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
    const spec = typeof specOrId === "string" ? (getById(specOrId) || BEINGS[0]) : (specOrId || BEINGS[0]);
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, "rgba(245, 158, 11, 0.25)");
    grad.addColorStop(1, "rgba(15, 20, 32, 0.75)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.46, 0, Math.PI * 2);
    ctx.fill();
    drawBeing(ctx, spec, w * 0.5, h * 0.58, timeSec * 2, 1, Math.min(w, h) / 42, null);
  }

  window.DonjonFolkloreActors = {
    BEINGS,
    BY_ID,
    MINER_ROBOTS,
    MINER_ROBOT_BY_ID,
    getById,
    getRobotById,
    drawBeing,
    drawBeing25D,
    drawMinerRobot,
    drawMinerRobot25D,
    drawPortrait,
  };

  // Compatibilité avec window.AssemblageActors (pour actors.json, AstroPark et host_core.js)
  const mod = {
    BEINGS,
    BY_ID,
    create: (x, y, rng, opts) => {
      const aid = (opts && (opts.actorId || opts.speciesId)) || BEINGS[0].id;
      const spec = getById(aid) || BEINGS[0];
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
      const spec = getById(ent.speciesId || ent.actorId) || BEINGS[0];
      drawBeing(ctx, spec, ent.x, ent.y, ent.walkPhase || timeSec * 3, (ent.vx || 1) >= 0 ? 1 : -1, 1, null);
    },
    draw25D: (ctx, ent, projectPoint, eased, timeSec) => {
      if (!ent) return;
      const spec = getById(ent.speciesId || ent.actorId) || BEINGS[0];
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
