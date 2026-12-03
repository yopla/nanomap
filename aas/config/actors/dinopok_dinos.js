// Catalogue & rendu procédural de 20 dinosaures originaux et décalés pour "Dino Capture"
// (config/actors/dinopok_dinos.js)
(function () {
  const A = (window.AssemblageActors = window.AssemblageActors || {});
  const U = A.utils || {};

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  const TYPES = {
    feu:     { id: "feu",     label: "Feu",     icon: "🔥", color: "#ff6b35", bg: "rgba(255,107,53,0.18)" },
    eau:     { id: "eau",     label: "Eau",     icon: "💧", color: "#38bdf8", bg: "rgba(56,189,248,0.18)" },
    plante:  { id: "plante",  label: "Plante",  icon: "🌿", color: "#4ade80", bg: "rgba(74,222,128,0.18)" },
    electro: { id: "electro", label: "Électro", icon: "⚡", color: "#facc15", bg: "rgba(250,204,21,0.18)" },
    psy:     { id: "psy",     label: "Psy",     icon: "🔮", color: "#c084fc", bg: "rgba(192,132,252,0.18)" },
    roche:   { id: "roche",   label: "Roche",   icon: "🪨", color: "#d6a87c", bg: "rgba(214,168,124,0.18)" },
  };

  const TYPE_CHART = {
    feu:     { strong: ["plante"], weak: ["eau", "roche"] },
    eau:     { strong: ["feu", "roche"], weak: ["plante", "electro"] },
    plante:  { strong: ["eau", "roche"], weak: ["feu", "psy"] },
    electro: { strong: ["eau", "psy"], weak: ["roche"] },
    roche:   { strong: ["feu", "electro"], weak: ["eau", "plante"] },
    psy:     { strong: ["plante", "roche"], weak: ["electro", "psy"] },
  };

  function getTypeMultiplier(atkType, defType) {
    const entry = TYPE_CHART[atkType];
    if (!entry) return 1.0;
    if (entry.strong.includes(defType)) return 1.35;
    if (entry.weak.includes(defType)) return 0.75;
    return 1.0;
  }

  function mv(id, name, type, kind, power, cooldown, range, color, vfx, desc, extra) {
    return Object.assign({ id, name, type, kind, power, cooldown, range, color, vfx, desc }, extra || {});
  }

  const DINO_SPECIES = [
    // --- 3 STARTERS ---
    {
      id: "dp_grillorex",
      dexNum: 1,
      name: "Grillorex",
      starter: true,
      type: "feu",
      bodyType: "theropod",
      accessory: "bbq",
      zone: "prairie",
      icon: "🦖",
      tagline: "T-Rex chef cuistot avec mini-barbecue intégré dans le bidou.",
      hp: 112, attack: 22, speed: 122, radius: 22, scale: 1.04,
      colorMain: "#e63946", colorBelly: "#ffb703", colorAccent: "#fb8500",
      moves: [
        mv("croque_braise", "Croque-Braise", "feu", "melee_dash", 24, 1.5, 115, "#ff5400", "bite_fire", "Bond ardent avec morsure fumante."),
        mv("brochette_meteore", "Brochette Météore", "feu", "spread", 13, 2.3, 290, "#ff9e00", "skewer", "Salve de 3 brochettes enflammées.", { count: 3, spreadAngle: 0.34, speed: 370 }),
        mv("fumee_bbq", "Fumée Barbecue", "feu", "aoe_wave", 16, 4.2, 130, "#fb8500", "smoke_buff", "Nuage épicé de zone + boost d'attaque.", { buffPower: 1.3, buffDur: 5.5 }),
      ],
    },
    {
      id: "dp_splashodocus",
      dexNum: 2,
      name: "Splashodocus",
      starter: true,
      type: "eau",
      bodyType: "sauropod",
      accessory: "duck_ring",
      zone: "lagune",
      icon: "🦕",
      tagline: "Diplodocus gonflable à bouée canard et long cou lance-incendie.",
      hp: 130, attack: 19, speed: 108, radius: 23, scale: 1.08,
      colorMain: "#0096c7", colorBelly: "#90e0ef", colorAccent: "#ffd166",
      moves: [
        mv("jet_cou", "Jet-Cou Pression", "eau", "beam", 22, 1.9, 280, "#38bdf8", "water_beam", "Rayon aquatique continu sous haute pression."),
        mv("bulle_bouee", "Bulle-Bouée", "eau", "shield", 0, 4.8, 120, "#72efdd", "bubble_shield", "Bulle protectrice + soin léger.", { shieldAmount: 36, healAmount: 16 }),
        mv("vague_fouet", "Vague Cou-de-Fouet", "eau", "aoe_wave", 21, 3.0, 145, "#00b4d8", "water_ring", "Onde circulaire aquatique qui repousse."),
      ],
    },
    {
      id: "dp_brocoraptor",
      dexNum: 3,
      name: "Brocoraptor",
      starter: true,
      type: "plante",
      bodyType: "raptor",
      accessory: "broccoli_sneakers",
      zone: "prairie",
      icon: "🥦",
      tagline: "Vélociraptor hyper-vitaminé à crête brocoli et baskets rétro.",
      hp: 104, attack: 21, speed: 148, radius: 20, scale: 1.0,
      colorMain: "#2d936c", colorBelly: "#b7e4c7", colorAccent: "#70e000",
      moves: [
        mv("sprint_feuillu", "Sprint Feuillu", "plante", "melee_dash", 21, 1.3, 125, "#4ade80", "leaf_dash", "Ruée éclair en baskets avec coup de queue."),
        mv("salve_fleurettes", "Salve de Fleurettes", "plante", "spread", 12, 2.0, 290, "#aacc00", "floret", "Projette 4 fleurettes de brocoli.", { count: 4, spreadAngle: 0.42, speed: 390 }),
        mv("photosynthese_disco", "Photosynthèse Disco", "plante", "heal", 0, 5.0, 140, "#80ed99", "sun_heal", "Régénération solaire + boost de vitesse.", { healAmount: 30, buffSpeed: 1.32, buffDur: 5.0 }),
      ],
    },

    // --- 17 AUTRES ESPÈCES SAUVAGES ---
    {
      id: "dp_discostego",
      dexNum: 4,
      name: "Discostégo",
      starter: false,
      type: "electro",
      bodyType: "stego",
      accessory: "disco_plates",
      zone: "ruines",
      icon: "🪩",
      tagline: "Stégosaure funky dont les plaques dorsales sont des boules à facettes.",
      hp: 122, attack: 20, speed: 106, radius: 23, scale: 1.06,
      colorMain: "#7209b7", colorBelly: "#f72585", colorAccent: "#facc15",
      moves: [
        mv("flash_strobo", "Flash Stroboscopique", "electro", "beam", 22, 2.1, 280, "#facc15", "disco_beam", "Faisceau néon multicolore aveuglant."),
        mv("valse_plaques", "Valse des Plaques", "electro", "aoe_spin", 23, 2.6, 125, "#f72585", "disco_spin", "Toupie miroir tranchante tout autour."),
        mv("groove_magnetique", "Groove Magnétique", "electro", "aoe_wave", 17, 4.0, 165, "#4cc9f0", "shock_slow", "Onde électrique qui ralentit les rivaux.", { slowDur: 3.2 }),
      ],
    },
    {
      id: "dp_triceraweb",
      dexNum: 5,
      name: "Tricérabug",
      starter: false,
      type: "electro",
      bodyType: "trike",
      accessory: "wifi_visor",
      zone: "ruines",
      icon: "📡",
      tagline: "Tricératops connecté avec 3 antennes Wi-Fi et visière pixelisée.",
      hp: 126, attack: 21, speed: 112, radius: 23, scale: 1.05,
      colorMain: "#3a86ff", colorBelly: "#bde0fe", colorAccent: "#ffbe0b",
      moves: [
        mv("charge_5g", "Charge 5G", "electro", "melee_dash", 26, 1.8, 130, "#ffbe0b", "spark_dash", "Percée électrique à bande passante maximale."),
        mv("ping_laser", "Ping Laser", "electro", "projectile", 22, 1.5, 310, "#00f5d4", "pixel_bolt", "Paquet de données ionisées ultra rapide.", { speed: 440 }),
        mv("pare_feu_hexa", "Pare-Feu Hexa", "electro", "shield", 0, 4.5, 110, "#38bdf8", "hex_shield", "Matrice hexagonale anti-dégâts.", { shieldAmount: 42 }),
      ],
    },
    {
      id: "dp_ankylopuff",
      dexNum: 6,
      name: "Ankylopuff",
      starter: false,
      type: "roche",
      bodyType: "ankylo",
      accessory: "cushion_club",
      zone: "ambre",
      icon: "🛋️",
      tagline: "Ankylosaure ultra-moelleux équipé d'une massue pouf en velours doré.",
      hp: 152, attack: 20, speed: 88, radius: 25, scale: 1.1,
      colorMain: "#bc6c25", colorBelly: "#fefae0", colorAccent: "#dda15e",
      moves: [
        mv("pouf_sismique", "Coup de Pouf Sismique", "roche", "aoe_stomp", 27, 2.4, 135, "#dda15e", "stomp_dust", "Frappe lourde qui fait trembler le sol."),
        mv("boule_matelas", "Boule-Matelas", "roche", "melee_dash", 22, 1.9, 120, "#e9c46a", "roll_dash", "Roulade rebondissante blindée."),
        mv("sieste_granit", "Sieste de Granit", "roche", "shield", 0, 5.2, 120, "#faedcd", "stone_nap", "Récupère des PV sous une croûte minérale.", { shieldAmount: 32, healAmount: 22 }),
      ],
    },
    {
      id: "dp_ptero_espresso",
      dexNum: 7,
      name: "Ptérospresso",
      starter: false,
      flying: true,
      type: "feu",
      bodyType: "ptero",
      accessory: "coffee_cup",
      zone: "ambre",
      icon: "☕",
      tagline: "Ptérodactyle survitaminé qui survole les gouffres sans lâcher son café.",
      hp: 98, attack: 23, speed: 158, radius: 20, scale: 1.0,
      colorMain: "#d94e34", colorBelly: "#f4a261", colorAccent: "#6f4e37",
      moves: [
        mv("pique_cafeine", "Piqué Caféiné", "feu", "melee_dash", 23, 1.3, 140, "#ff7b00", "coffee_dash", "Descente foudroyante à Mach 2."),
        mv("pluie_arabica", "Pluie d'Arabica", "feu", "spread", 12, 2.1, 290, "#b07d62", "bean_spread", "Tirs de grains torréfiés brûlants.", { count: 4, spreadAngle: 0.45, speed: 380 }),
        mv("double_expresso", "Double Expresso", "feu", "buff", 0, 4.6, 120, "#ffbe0b", "caffeine_aura", "Vitesse & dégâts boostés à bloc.", { buffPower: 1.35, buffSpeed: 1.35, buffDur: 5.5 }),
      ],
    },
    {
      id: "dp_spinosurf",
      dexNum: 8,
      name: "Spinosurf",
      starter: false,
      type: "eau",
      bodyType: "spino",
      accessory: "surfboard",
      zone: "lagune",
      icon: "🏄",
      tagline: "Spinosaure chill dont la voile dorsale est une planche de surf néon.",
      hp: 118, attack: 23, speed: 124, radius: 22, scale: 1.06,
      colorMain: "#0077b6", colorBelly: "#caf0f8", colorAccent: "#ff4d6d",
      moves: [
        mv("tsunami_glisse", "Tsunami-Glisse", "eau", "melee_dash", 25, 1.6, 130, "#00b4d8", "surf_dash", "Charge aquatique sur une vague déferlante."),
        mv("aileron_tranchant", "Aileron Tranchant", "eau", "projectile", 21, 1.5, 310, "#ff4d6d", "fin_disc", "Lame d'écume fluo à longue portée.", { speed: 410 }),
        mv("tube_marin", "Tube Marin", "eau", "aoe_spin", 24, 2.8, 125, "#48cae4", "whirlpool", "Tourbillon de ressac autour du dino."),
      ],
    },
    {
      id: "dp_parasolophus",
      dexNum: 9,
      name: "Parasolophus",
      starter: false,
      type: "plante",
      bodyType: "para",
      accessory: "parasol",
      zone: "lagune",
      icon: "⛱️",
      tagline: "Parasaurolophus estival à crête-parasol rayée et trompette fleurie.",
      hp: 120, attack: 18, speed: 118, radius: 21, scale: 1.02,
      colorMain: "#52b788", colorBelly: "#fff3b0", colorAccent: "#ff595e",
      moves: [
        mv("klaxon_floral", "Klaxon Floral", "plante", "aoe_wave", 20, 2.0, 155, "#8ac926", "sonic_flower", "Fanfare tropicale qui repousse."),
        mv("ombrelle_bouclier", "Ombrelle Bouclier", "plante", "shield", 0, 4.4, 120, "#ffca3a", "parasol_shield", "Ouvre son parasol anti-UV blindé.", { shieldAmount: 40 }),
        mv("pluie_pollen", "Pluie de Pollen", "plante", "heal", 12, 4.8, 145, "#a7c957", "pollen_heal", "Soin parfumé + dégâts doux autour.", { healAmount: 26 }),
      ],
    },
    {
      id: "dp_pachycasque",
      dexNum: 10,
      name: "Pachycask",
      starter: false,
      type: "roche",
      bodyType: "pachy",
      accessory: "hardhat",
      zone: "ambre",
      icon: "⛑️",
      tagline: "Pachycéphalosaure chef de chantier à casque jaune et gyrophare.",
      hp: 124, attack: 24, speed: 120, radius: 21, scale: 1.03,
      colorMain: "#b5651d", colorBelly: "#e6ccb2", colorAccent: "#ffd100",
      moves: [
        mv("coup_boulon", "Coup de Boulon", "roche", "melee_dash", 28, 1.7, 130, "#ffd100", "helmet_bash", "Coup de casque frontal dévastateur."),
        mv("eboulement_chantier", "Éboulement Chantier", "roche", "spread", 14, 2.4, 280, "#9c6644", "rock_debris", "Projette 3 gravats de basalte.", { count: 3, spreadAngle: 0.36, speed: 350 }),
        mv("gyrophare_choc", "Gyrophare Choc", "roche", "shield", 0, 4.8, 120, "#ff9f1c", "siren_buff", "Bouclier + boost de puissance sonore.", { shieldAmount: 28, buffPower: 1.25, buffDur: 5.0 }),
      ],
    },
    {
      id: "dp_brachiothe",
      dexNum: 11,
      name: "Brachiothé",
      starter: false,
      type: "plante",
      bodyType: "sauropod",
      accessory: "teapot",
      zone: "prairie",
      icon: "🫖",
      tagline: "Brachiosaure en porcelaine fleurie servant un thé vert brûlant.",
      hp: 138, attack: 19, speed: 96, radius: 24, scale: 1.1,
      colorMain: "#99d98c", colorBelly: "#f8f9fa", colorAccent: "#e07a5f",
      moves: [
        mv("infusion_brulante", "Infusion Brûlante", "plante", "aoe_wave", 21, 2.2, 150, "#b5e48c", "tea_steam", "Vapeur aromatique brûlante de zone."),
        mv("pietinement_porcelaine", "Piétinement Porcelaine", "plante", "aoe_stomp", 25, 2.8, 130, "#52b788", "porcelain_stomp", "Pas lourd qui ébranle la prairie."),
        mv("camomille_zen", "Camomille Zen", "plante", "heal", 0, 4.6, 120, "#d9ed92", "zen_heal", "Grande gorgée apaisante qui restaure les PV.", { healAmount: 36 }),
      ],
    },
    {
      id: "dp_compy_ninja",
      dexNum: 12,
      name: "Compyninja",
      starter: false,
      type: "psy",
      bodyType: "compy",
      accessory: "ninja",
      zone: "ruines",
      icon: "🥷",
      tagline: "Minuscule Compsognathus ninja adepte des illusions et shurikens.",
      hp: 94, attack: 24, speed: 162, radius: 18, scale: 0.94,
      colorMain: "#5a189a", colorBelly: "#e0aaff", colorAccent: "#ff006e",
      moves: [
        mv("shuriken_fossile", "Shuriken Fossile", "psy", "spread", 12, 1.6, 300, "#c77dff", "shuriken", "Lance 3 étoiles psychiques rotatives.", { count: 3, spreadAngle: 0.32, speed: 430 }),
        mv("teleport_morsure", "Téléport-Morsure", "psy", "teleport_strike", 27, 2.4, 240, "#ff006e", "ninja_blink", "Disparaît dans l'ombre et frappe derrière la cible."),
        mv("clone_mirage", "Clone Mirage", "psy", "shield", 0, 4.5, 110, "#9d4edd", "mirage_shield", "Holo-clone défensif + boost vitesse.", { shieldAmount: 30, buffSpeed: 1.35, buffDur: 4.5 }),
      ],
    },
    {
      id: "dp_plesio_jukebox",
      dexNum: 13,
      name: "Plésiojuke",
      starter: false,
      type: "eau",
      bodyType: "plesio",
      accessory: "jukebox",
      zone: "lagune",
      icon: "📻",
      tagline: "Plésiosaure-jukebox rétro crachant des basses aquatiques et vinyles.",
      hp: 124, attack: 20, speed: 112, radius: 22, scale: 1.04,
      colorMain: "#00b4d8", colorBelly: "#ffd166", colorAccent: "#ef476f",
      moves: [
        mv("basse_aquatique", "Basse Aquatique", "eau", "aoe_wave", 22, 2.1, 155, "#06d6a0", "bass_wave", "Subwoofer marin à pulsations concentriques."),
        mv("vinyle_ricochet", "Vinyle Ricochet", "eau", "projectile", 23, 1.6, 310, "#ef476f", "vinyl_disc", "Disque 45 tours tranchant à grande vitesse.", { speed: 420 }),
        mv("remix_tempo", "Remix Tempo", "eau", "buff", 0, 4.5, 120, "#ffd166", "tempo_buff", "Accélère cadence & puissance de frappe.", { buffPower: 1.28, buffSpeed: 1.28, buffDur: 5.5 }),
      ],
    },
    {
      id: "dp_carno_piment",
      dexNum: 14,
      name: "Carnopiment",
      starter: false,
      type: "feu",
      bodyType: "theropod",
      accessory: "chili_horns",
      zone: "ambre",
      icon: "🌶️",
      tagline: "Carnotaure irascible aux cornes piments Habanero incandescentes.",
      hp: 116, attack: 25, speed: 130, radius: 22, scale: 1.05,
      colorMain: "#c1121f", colorBelly: "#fca311", colorAccent: "#55a630",
      moves: [
        mv("cornes_scoville", "Cornes Scoville", "feu", "melee_dash", 27, 1.6, 128, "#ff4800", "chili_dash", "Coup de tête ultra-piquant en ligne droite."),
        mv("souffle_jalapeno", "Souffle Jalapeño", "feu", "beam", 23, 2.2, 260, "#ff9e00", "fire_beam", "Jet de flamme épicée continue."),
        mv("rage_pimentee", "Rage Pimentée", "feu", "buff", 0, 4.8, 120, "#ff0054", "chili_rage", "Décuple la force pendant 5 secondes.", { buffPower: 1.42, buffDur: 5.0 }),
      ],
    },
    {
      id: "dp_therizicoiff",
      dexNum: 15,
      name: "Thérizicoiff",
      starter: false,
      type: "psy",
      bodyType: "raptor",
      accessory: "scissors",
      zone: "prairie",
      icon: "✂️",
      tagline: "Thérizinosaure visagiste dont les griffes géantes sont des ciseaux.",
      hp: 112, attack: 23, speed: 128, radius: 21, scale: 1.04,
      colorMain: "#9d4edd", colorBelly: "#f8edeb", colorAccent: "#ff758f",
      moves: [
        mv("coupe_degradee", "Coupe Dégradée", "psy", "melee_dash", 26, 1.5, 125, "#ff758f", "scissor_slash", "Double coup de ciseaux chromés."),
        mv("laque_cosmique", "Laque Cosmique", "psy", "aoe_wave", 17, 2.7, 150, "#c77dff", "spray_slow", "Brume psy pailletée qui ralentit l'ennemi.", { slowDur: 3.0 }),
        mv("brushing_telekine", "Brushing Télékiné", "psy", "aoe_stomp", 24, 2.9, 135, "#e0aaff", "telekinesis", "Vortex capillaire psychique autour du dino."),
      ],
    },
    {
      id: "dp_dimetro_solaire",
      dexNum: 16,
      name: "Dimétrovolt",
      starter: false,
      type: "electro",
      bodyType: "dimetro",
      accessory: "solar_sail",
      zone: "ambre",
      icon: "🔆",
      tagline: "Dimétrodon écolo équipé d'une voile dorsale en panneau photovoltaïque.",
      hp: 120, attack: 21, speed: 114, radius: 22, scale: 1.03,
      colorMain: "#1d3557", colorBelly: "#a8dadc", colorAccent: "#ffb703",
      moves: [
        mv("decharge_pv", "Décharge Photovoltaïque", "electro", "beam", 24, 2.0, 290, "#ffd166", "solar_beam", "Rayon solaire concentré haute tension."),
        mv("orbe_statique", "Orbe Statique", "electro", "projectile", 21, 1.5, 310, "#4cc9f0", "electric_orb", "Sphère de plasma voltaïque.", { speed: 390 }),
        mv("surcharge_solaire", "Surcharge Solaire", "electro", "heal", 0, 5.0, 120, "#facc15", "solar_heal", "Convertit la lumière en PV + attaque.", { healAmount: 24, buffPower: 1.25, buffDur: 5.0 }),
      ],
    },
    {
      id: "dp_iguanopizza",
      dexNum: 17,
      name: "Iguanopizz",
      starter: false,
      type: "feu",
      bodyType: "para",
      accessory: "pizza",
      zone: "prairie",
      icon: "🍕",
      tagline: "Iguanodon pizzaiolo faisant tourner une calzone sur ses pouces pointus.",
      hp: 118, attack: 21, speed: 120, radius: 21, scale: 1.02,
      colorMain: "#e76f51", colorBelly: "#ffe8d6", colorAccent: "#2a9d8f",
      moves: [
        mv("lancer_calzone", "Lancer de Calzone", "feu", "projectile", 22, 1.5, 305, "#f4a261", "pizza_disc", "Disque de pâte croustillante brûlante.", { speed: 400 }),
        mv("pouce_crame", "Pouce-Cramé", "feu", "melee_dash", 24, 1.7, 120, "#e63946", "fire_dash", "Charge italienne aux pouces ardents."),
        mv("four_a_bois", "Four à Bois", "feu", "aoe_stomp", 25, 3.0, 135, "#ff7b00", "oven_burst", "Explosion de braises napolitaines."),
      ],
    },
    {
      id: "dp_mosasavon",
      dexNum: 18,
      name: "Mosasavon",
      starter: false,
      type: "eau",
      bodyType: "mosa",
      accessory: "soap_bubbles",
      zone: "lagune",
      icon: "🫧",
      tagline: "Mosasaure terrestre glissant partout sur un tapis de mousse irisée.",
      hp: 120, attack: 22, speed: 132, radius: 22, scale: 1.05,
      colorMain: "#48cae4", colorBelly: "#f0f9ff", colorAccent: "#f472b6",
      moves: [
        mv("morsure_moussante", "Morsure Moussante", "eau", "melee_dash", 24, 1.5, 130, "#38bdf8", "soap_dash", "Glissade rapide + claquement de mâchoire."),
        mv("canon_bulles", "Canon à Bulles", "eau", "spread", 12, 2.0, 290, "#f472b6", "bubble_spread", "Projette 4 grosses bulles irisées.", { count: 4, spreadAngle: 0.44, speed: 350 }),
        mv("glissade_savon", "Glissade Savonneuse", "eau", "aoe_wave", 18, 3.8, 145, "#a5f3fc", "soap_wave", "Mousse glissante + boost vitesse.", { buffSpeed: 1.32, buffDur: 4.5 }),
      ],
    },
    {
      id: "dp_archeo_dj",
      dexNum: 19,
      name: "Archéo-DJ",
      starter: false,
      flying: true,
      type: "psy",
      bodyType: "ptero",
      accessory: "dj_headphones",
      zone: "ruines",
      icon: "🎧",
      tagline: "Archéoptéryx à plumes fluo et gros casque audio qui survole les gouffres.",
      hp: 102, attack: 22, speed: 152, radius: 20, scale: 1.0,
      colorMain: "#7b2cbf", colorBelly: "#80ffdb", colorAccent: "#ff006e",
      moves: [
        mv("drop_psychique", "Drop Psychique", "psy", "aoe_stomp", 26, 2.4, 140, "#ff006e", "dj_drop", "Chute aérienne sur le drop de basse."),
        mv("plumes_laser", "Plumes Laser", "psy", "spread", 13, 1.9, 300, "#80ffdb", "feather_laser", "Éventail de 3 plumes néon.", { count: 3, spreadAngle: 0.38, speed: 420 }),
        mv("beat_hypnotique", "Beat Hypnotique", "psy", "aoe_wave", 17, 3.6, 165, "#c77dff", "psy_wave", "Onde hypnotique qui ralentit les adversaires.", { slowDur: 3.4 }),
      ],
    },
    {
      id: "dp_giganoto_cristal",
      dexNum: 20,
      name: "Giganocristal",
      starter: false,
      rare: true,
      type: "roche",
      bodyType: "theropod",
      accessory: "crystal_geode",
      zone: "ruines",
      icon: "💎",
      tagline: "Giganotosaure géode rare recouvert de pointes d'améthyste et quartz d'or.",
      hp: 165, attack: 26, speed: 112, radius: 26, scale: 1.16,
      colorMain: "#5e548e", colorBelly: "#e0b1cb", colorAccent: "#ffd166",
      moves: [
        mv("machoire_geode", "Mâchoire Géode", "roche", "melee_dash", 29, 1.7, 132, "#ffd166", "crystal_bite", "Morsure cristalline blindée à fort recul."),
        mv("pluie_quartz", "Pluie de Quartz", "roche", "spread", 14, 2.2, 310, "#e0aaff", "quartz_shard", "Tire 4 éclats de quartz prismatiques.", { count: 4, spreadAngle: 0.42, speed: 410 }),
        mv("carapace_amethyste", "Carapace Améthyste", "roche", "shield", 18, 4.8, 135, "#c77dff", "geode_shield", "Bouclier géode + onde minérale.", { shieldAmount: 46 }),
      ],
    },
  ];

  const BOSS_SPECIES = [
    {
      id: "dp_boss_godzilla",
      dexNum: 101,
      name: "Godzilla Atomique",
      starter: false,
      isBoss: true,
      uncapturable: true,
      type: "electro",
      bodyType: "theropod",
      accessory: "boss_godzilla",
      zone: "ruines",
      icon: "🦖",
      bossTitle: "Roi des Kaijus",
      tagline: "Colosse nucléaire errant dont les plaques dorsales chargent un souffle atomique dévastateur. Incapturable !",
      hp: 460, attack: 28, speed: 102, radius: 46, scale: 1.95,
      colorMain: "#1c3d3f", colorBelly: "#497070", colorAccent: "#38bdf8",
      bossColors: ["#38bdf8", "#00f5d4", "#fde047"],
      moves: [
        mv("souffle_atomique", "Souffle Atomique", "electro", "beam", 34, 2.6, 360, "#38bdf8", "atomic_beam", "Rayon nucléaire bleu incandescent à très longue portée."),
        mv("pietinement_kaiju", "Piétinement Kaiju", "roche", "aoe_stomp", 32, 3.0, 190, "#00f5d4", "kaiju_stomp", "Onde sismique titanesque qui ébranle tout le terrain."),
        mv("surcharge_nucleaire", "Surcharge Nucléaire", "feu", "aoe_wave", 28, 4.4, 215, "#fde047", "nuclear_pulse", "Impulsion radioactive radiale + boost de puissance.", { buffPower: 1.25, buffDur: 5.0 }),
      ],
    },
    {
      id: "dp_boss_astrodon",
      dexNum: 102,
      name: "Astrodon Galactique",
      starter: false,
      isBoss: true,
      uncapturable: true,
      type: "psy",
      bodyType: "sauropod",
      accessory: "boss_astrodon",
      zone: "lagune",
      icon: "🌌",
      bossTitle: "Titan des Nébuleuses",
      tagline: "Sauropode cosmique ceinturé d'anneaux d'astéroïdes qui courbe la gravité sur son passage. Incapturable !",
      hp: 490, attack: 27, speed: 96, radius: 48, scale: 2.0,
      colorMain: "#2e1065", colorBelly: "#a855f7", colorAccent: "#fde047",
      bossColors: ["#c084fc", "#fde047", "#38bdf8"],
      moves: [
        mv("pluie_meteores", "Pluie de Météores", "psy", "spread", 17, 2.3, 360, "#fde047", "meteor_shard", "Projette un éventail de 5 comètes astrales.", { count: 5, spreadAngle: 0.72, speed: 385 }),
        mv("rayon_supernova", "Rayon Supernova", "psy", "beam", 33, 2.8, 365, "#c084fc", "supernova_beam", "Faisceau stellaire concentré d'énergie cosmique."),
        mv("distorsion_gravite", "Distorsion Gravité", "psy", "aoe_wave", 26, 4.2, 220, "#a855f7", "gravity_well", "Onde gravitationnelle qui ralentit tous les dinos proches.", { slowDur: 3.2 }),
      ],
    },
    {
      id: "dp_boss_volcanokylo",
      dexNum: 103,
      name: "Volcanokylo",
      starter: false,
      isBoss: true,
      uncapturable: true,
      type: "feu",
      bodyType: "ankylo",
      accessory: "boss_volcanokylo",
      zone: "ambre",
      icon: "🌋",
      bossTitle: "Forteresse de Magma",
      tagline: "Ankylosaure d'obsidienne gigantesque portant un volcan actif en éruption sur sa carapace. Incapturable !",
      hp: 530, attack: 29, speed: 92, radius: 47, scale: 1.98,
      colorMain: "#27272a", colorBelly: "#f97316", colorAccent: "#fde047",
      bossColors: ["#ff5400", "#f97316", "#fde047"],
      moves: [
        mv("eruption_cataclysmique", "Éruption Cataclysmique", "feu", "aoe_stomp", 35, 3.0, 200, "#ff5400", "magma_eruption", "Déflagration volcanique qui secoue la carte."),
        mv("bombes_lave", "Bombes de Lave", "roche", "spread", 17, 2.4, 340, "#f97316", "lava_bomb", "Catapulte 5 rochers de magma incandescents.", { count: 5, spreadAngle: 0.68, speed: 350 }),
        mv("charge_magmatique", "Charge Magmatique", "feu", "melee_dash", 34, 3.6, 175, "#fde047", "magma_dash", "Ruée blindée en fusion avec bouclier de basalte.", { shieldAmount: 45 }),
      ],
    },
  ];

  const ALL_SPECIES = [...DINO_SPECIES, ...BOSS_SPECIES];
  const DINO_BY_ID = {};
  for (const sp of ALL_SPECIES) {
    DINO_BY_ID[sp.id] = sp;
  }
  const STARTER_IDS = DINO_SPECIES.filter((d) => d.starter).map((d) => d.id);
  const BOSS_IDS = BOSS_SPECIES.map((b) => b.id);

  // --- Outils de rendu Papier Découpé, Encrage Fin & Ombre Portée ---
  let cachedGrainPattern = null;
  let cachedGrainCanvas = null;

  function ensurePaperGrainCanvas() {
    if (cachedGrainCanvas || typeof document === "undefined") return cachedGrainCanvas;
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const g = c.getContext("2d");
    if (!g) return null;
    let s = 918273;
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 95; i++) {
      const x = rand() * 48;
      const y = rand() * 48;
      g.fillStyle = i % 2 === 0 ? "rgba(255,250,240,0.055)" : "rgba(22,14,34,0.045)";
      g.fillRect(x, y, 1.3, 1.3);
    }
    g.strokeStyle = "rgba(255,248,232,0.035)";
    g.lineWidth = 0.7;
    for (let i = 0; i < 14; i++) {
      const x = rand() * 48;
      const y = rand() * 48;
      const a = rand() * Math.PI * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
      g.stroke();
    }
    cachedGrainCanvas = c;
    return c;
  }

  function getPaperGrainPattern(ctx) {
    if (cachedGrainPattern) return cachedGrainPattern;
    const gc = ensurePaperGrainCanvas();
    if (!gc || typeof ctx.createPattern !== "function") return null;
    try {
      cachedGrainPattern = ctx.createPattern(gc, "repeat");
    } catch (_e) {
      cachedGrainPattern = null;
    }
    return cachedGrainPattern;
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
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r},${g},${bl})`;
  }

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

  function drawPaperPiece(ctx, pathFn, opts) {
    const o = opts || {};
    const sdx = o.shadowDx !== undefined ? o.shadowDx : 1.7;
    const sdy = o.shadowDy !== undefined ? o.shadowDy : 2.3;
    const shadowAlpha = o.shadowAlpha !== undefined ? o.shadowAlpha : 0.28;
    const inkWidth = o.inkWidth !== undefined ? o.inkWidth : 1.15;
    const inkColor = o.inkColor || "#1b1424";

    if (shadowAlpha > 0 && (sdx !== 0 || sdy !== 0)) {
      ctx.save();
      ctx.translate(sdx, sdy);
      ctx.beginPath();
      pathFn(ctx);
      ctx.fillStyle = `rgba(18, 12, 28, ${shadowAlpha})`;
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    pathFn(ctx);
    if (o.fill) {
      ctx.fillStyle = o.fill;
      ctx.fill();
    }

    // Facette pliée (pliure papier découpé / origami)
    if (typeof o.facetFn === "function") {
      ctx.save();
      ctx.clip();
      o.facetFn(ctx);
      ctx.restore();
      ctx.beginPath();
      pathFn(ctx);
    }

    if (o.grain) {
      const pat = getPaperGrainPattern(ctx);
      if (pat) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = pat;
        ctx.fillRect(-120, -120, 240, 240);
        ctx.restore();
        ctx.beginPath();
        pathFn(ctx);
      }
    }

    // Tranche papier découpé : fin liseré clair en bord haut-gauche
    if (o.cutEdge !== false) {
      ctx.save();
      ctx.clip();
      ctx.translate(-0.75, -0.85);
      ctx.beginPath();
      pathFn(ctx);
      ctx.strokeStyle = o.cutEdgeColor || "rgba(255, 250, 236, 0.48)";
      ctx.lineWidth = o.cutEdgeWidth || 1.45;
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

  function drawGroundedShadow(ctx, x, y, rx, ry, liftRatio = 0, pitchY = 0.62) {
    const scale = 1 - clamp(liftRatio, 0, 1) * 0.34;
    const alphaMul = 1 - clamp(liftRatio, 0, 1) * 0.42;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(14, 10, 22, ${(0.16 * alphaMul).toFixed(3)})`;
    ctx.beginPath();
    traceRegularPoly(ctx, 2.6, 2.2, rx * 1.14 * scale, ry * 1.12 * pitchY * scale, 8, 0.22);
    ctx.fill();
    ctx.fillStyle = `rgba(14, 10, 22, ${(0.29 * alphaMul).toFixed(3)})`;
    ctx.beginPath();
    traceRegularPoly(ctx, 1.2, 1.0, rx * 0.88 * scale, ry * 0.84 * pitchY * scale, 7, 0.14);
    ctx.fill();
    ctx.restore();
  }

  // --- Dessin Papier Découpé Polygonal des 20 Dinosaures (3/4 profil + facettes pliées) ---
  function drawBodyCutout(ctx, sp, r, walkPhase, timeSec, atkAmt, parallaxShift) {
    const bt = sp.bodyType;
    const main = sp.colorMain;
    const mainDark = mixHex(main, "#120c1c", 0.26);
    const mainShade = mixHex(main, "#120c1c", 0.14);
    const mainLight = mixHex(main, "#fff8eb", 0.22);
    const belly = sp.colorBelly;
    const bellyShade = mixHex(belly, "#120c1c", 0.12);
    const acc = sp.colorAccent;
    const accLight = mixHex(acc, "#fff8eb", 0.24);
    const pxBack = -parallaxShift * 1.8;
    const pxFront = parallaxShift * 1.4;
    const ink = clamp(r * 0.052, 0.95, 1.35);

    ctx.lineJoin = "miter";
    ctx.miterLimit = 3.5;
    ctx.lineCap = "butt";

    const stride = Math.sin(walkPhase) * r * 0.22;
    const liftBack = Math.max(0, -Math.cos(walkPhase)) * r * 0.1;
    const liftFront = Math.max(0, Math.cos(walkPhase)) * r * 0.1;
    const tailWag = Math.sin(timeSec * 4.8 + walkPhase * 0.4) * 0.16;
    const lunge = atkAmt * r * 0.24;
    const jawOpen = atkAmt * 0.36;

    // 1. QUEUE POLYGONALE (plan arrière papier découpé)
    if (bt !== "ptero") {
      ctx.save();
      ctx.translate(pxBack, 0);
      ctx.rotate(tailWag - atkAmt * 0.12);
      drawPaperPiece(ctx, (c) => {
        if (bt === "sauropod" || bt === "plesio") {
          tracePoly(c, [
            [-r * 0.34, -r * 0.14],
            [-r * 0.86, -r * 0.2],
            [-r * 1.28, -r * 0.1],
            [-r * 1.62, r * 0.04],
            [-r * 1.22, r * 0.2],
            [-r * 0.78, r * 0.24],
            [-r * 0.34, r * 0.22],
          ]);
        } else if (bt === "mosa") {
          tracePoly(c, [
            [-r * 0.4, -r * 0.12],
            [-r * 1.12, -r * 0.05],
            [-r * 1.52, -r * 0.4],
            [-r * 1.24, 0.02],
            [-r * 1.52, r * 0.38],
            [-r * 1.12, r * 0.12],
            [-r * 0.4, r * 0.2],
          ]);
        } else if (bt === "ankylo") {
          tracePoly(c, [
            [-r * 0.44, -r * 0.14],
            [-r * 0.92, -r * 0.14],
            [-r * 1.34, -r * 0.02],
            [-r * 1.32, r * 0.08],
            [-r * 0.9, r * 0.18],
            [-r * 0.44, r * 0.18],
          ]);
        } else {
          tracePoly(c, [
            [-r * 0.34, -r * 0.18],
            [-r * 0.84, -r * 0.3],
            [-r * 1.44, -r * 0.16],
            [-r * 0.98, r * 0.14],
            [-r * 0.34, r * 0.24],
          ]);
        }
      }, {
        fill: mainDark,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.4,
        shadowDy: 2.0,
        creaseFn: (c) => {
          c.strokeStyle = "rgba(255, 248, 232, 0.24)";
          c.lineWidth = 0.95;
          c.beginPath();
          c.moveTo(-r * 0.38, 0);
          c.lineTo(-r * 1.36, -r * 0.06);
          c.stroke();
        },
      });
      ctx.restore();
    }

    // 2. MEMBRES ARRIÈRE POLYGONAUX (plan arrière ombré)
    if (bt === "ptero") {
      const flap = Math.sin(timeSec * 11 + walkPhase * 0.5) * 0.42 - atkAmt * 0.35;
      ctx.save();
      ctx.translate(-r * 0.08 + pxBack, -r * 0.16);
      ctx.rotate(-0.35 + flap);
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [0, 0],
          [-r * 0.34, -r * 0.72],
          [-r * 0.68, -r * 1.06],
          [-r * 1.08, -r * 0.68],
          [-r * 0.62, -r * 0.42],
          [-r * 0.42, -r * 0.16],
          [-r * 0.18, r * 0.12],
        ]);
      }, {
        fill: mainDark,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.3,
        shadowDy: 1.8,
        creaseFn: (c) => {
          c.strokeStyle = "rgba(255,248,232,0.2)";
          c.lineWidth = 0.9;
          c.beginPath();
          c.moveTo(-r * 0.04, -r * 0.02);
          c.lineTo(-r * 0.66, -r * 0.96);
          c.stroke();
        },
      });
      ctx.restore();
    } else if (bt === "plesio" || bt === "mosa") {
      ctx.save();
      ctx.translate(pxBack * 0.6, 0);
      drawPaperPiece(ctx, (c) => {
        const fx = -r * 0.32 + stride * 0.4;
        tracePoly(c, [
          [fx - r * 0.16, r * 0.32],
          [fx + r * 0.16, r * 0.34],
          [fx + r * 0.28, r * 0.52],
          [fx - r * 0.08, r * 0.62],
          [fx - r * 0.32, r * 0.46],
        ]);
      }, { fill: mainDark, inkWidth: ink, shadowDx: 1.1, shadowDy: 1.7 });
      ctx.restore();
    } else {
      // Patte arrière lointaine anguleuse
      drawPaperPiece(ctx, (c) => {
        const lx = -r * 0.22 - stride * 0.7;
        const ly = r * 0.56 - liftBack;
        tracePoly(c, [
          [lx - r * 0.18, ly - r * 0.26],
          [lx + r * 0.16, ly - r * 0.22],
          [lx + r * 0.24, ly + r * 0.16],
          [lx + r * 0.3, ly + r * 0.26],
          [lx - r * 0.16, ly + r * 0.26],
          [lx - r * 0.22, ly + r * 0.08],
        ]);
      }, { fill: mainDark, inkWidth: ink, shadowDx: 1.1, shadowDy: 1.7 });
      if (bt === "ankylo" || bt === "trike" || bt === "stego" || bt === "sauropod" || bt === "dimetro") {
        drawPaperPiece(ctx, (c) => {
          const lx = r * 0.26 + stride * 0.6;
          const ly = r * 0.54 - liftFront;
          tracePoly(c, [
            [lx - r * 0.15, ly - r * 0.24],
            [lx + r * 0.14, ly - r * 0.22],
            [lx + r * 0.22, ly + r * 0.24],
            [lx - r * 0.14, ly + r * 0.24],
            [lx - r * 0.18, ly + r * 0.04],
          ]);
        }, { fill: mainDark, inkWidth: ink, shadowDx: 1.1, shadowDy: 1.7 });
      }
    }

    // 3. CORPS PRINCIPAL POLYGONAL + FACETTE PLIÉE + VENTRE DÉCOUPÉ
    ctx.save();
    ctx.translate(lunge * 0.35, 0);

    // Crête / voile dorsale (stego / spino / dimetro) derrière le dos
    if (bt === "stego" || bt === "dimetro" || bt === "spino") {
      drawPaperPiece(ctx, (c) => {
        if (bt === "dimetro") {
          tracePoly(c, [
            [-r * 0.54, -r * 0.2],
            [-r * 0.44, -r * 0.78],
            [-r * 0.12, -r * 1.12],
            [r * 0.24, -r * 0.88],
            [r * 0.48, -r * 0.2],
          ]);
        } else if (bt === "spino") {
          tracePoly(c, [
            [-r * 0.54, -r * 0.18],
            [-r * 0.38, -r * 0.76],
            [-r * 0.04, -r * 1.02],
            [r * 0.3, -r * 0.78],
            [r * 0.46, -r * 0.16],
          ]);
        } else {
          for (let i = 0; i < 4; i++) {
            const px = lerp(-r * 0.48, r * 0.34, i / 3);
            const ph = r * (0.48 + (i % 2) * 0.16);
            tracePoly(c, [
              [px - r * 0.14, -r * 0.24],
              [px - r * 0.19, -r * 0.24 - ph * 0.52],
              [px, -r * 0.24 - ph],
              [px + r * 0.19, -r * 0.24 - ph * 0.52],
              [px + r * 0.14, -r * 0.24],
            ]);
          }
        }
      }, {
        fill: acc,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.4,
        shadowDy: 2.0,
        facetFn: (c) => {
          c.fillStyle = accLight;
          c.beginPath();
          tracePoly(c, [[-r * 0.6, -r * 1.2], [0, -r * 1.2], [-r * 0.08, 0], [-r * 0.6, 0]]);
          c.fill();
        },
        creaseFn: (c) => {
          if (bt === "dimetro" || bt === "spino") {
            c.strokeStyle = "rgba(255,248,232,0.34)";
            c.lineWidth = 1.0;
            for (const rx0 of [-0.26, -0.04, 0.2]) {
              c.beginPath();
              c.moveTo(rx0 * r, -r * 0.22);
              c.lineTo(rx0 * r * 1.15, -r * 0.96);
              c.stroke();
            }
          }
        },
      });
    }

    // Silhouette polygonale du corps selon le gabarit
    drawPaperPiece(ctx, (c) => {
      if (bt === "ankylo") {
        tracePoly(c, [
          [-r * 0.94, r * 0.1],
          [-r * 0.72, -r * 0.4],
          [-r * 0.18, -r * 0.58],
          [r * 0.42, -r * 0.52],
          [r * 0.88, -r * 0.18],
          [r * 0.94, r * 0.22],
          [r * 0.52, r * 0.56],
          [-r * 0.52, r * 0.58],
        ]);
      } else if (bt === "sauropod" || bt === "plesio") {
        tracePoly(c, [
          [-r * 0.9, r * 0.14],
          [-r * 0.66, -r * 0.36],
          [-r * 0.06, -r * 0.48],
          [r * 0.52, -r * 0.38],
          [r * 0.76, r * 0.04],
          [r * 0.46, r * 0.52],
          [-r * 0.46, r * 0.54],
        ]);
      } else if (bt === "compy") {
        tracePoly(c, [
          [-r * 0.68, r * 0.16],
          [-r * 0.42, -r * 0.3],
          [r * 0.14, -r * 0.42],
          [r * 0.66, -r * 0.14],
          [r * 0.5, r * 0.38],
          [-r * 0.26, r * 0.48],
        ]);
      } else if (bt === "ptero") {
        tracePoly(c, [
          [-r * 0.64, r * 0.2],
          [-r * 0.32, -r * 0.28],
          [r * 0.24, -r * 0.38],
          [r * 0.6, -r * 0.04],
          [r * 0.34, r * 0.4],
          [-r * 0.28, r * 0.44],
        ]);
      } else {
        tracePoly(c, [
          [-r * 0.82, r * 0.16],
          [-r * 0.58, -r * 0.36],
          [r * 0.02, -r * 0.52],
          [r * 0.62, -r * 0.36],
          [r * 0.76, r * 0.1],
          [r * 0.46, r * 0.54],
          [-r * 0.36, r * 0.56],
        ]);
      }
    }, {
      fill: main,
      inkWidth: ink,
      grain: true,
      shadowDx: 2.0,
      shadowDy: 2.8,
      facetFn: (c) => {
        // Facette supérieure éclairée + pli diagonal papier découpé
        c.fillStyle = mainLight;
        c.beginPath();
        tracePoly(c, [
          [-r * 1.0, -r * 0.7],
          [r * 1.0, -r * 0.7],
          [r * 0.9, -r * 0.04],
          [0, -r * 0.18],
          [-r * 0.95, 0.02],
        ]);
        c.fill();
        // Facette basse ombrée
        c.fillStyle = mainShade;
        c.beginPath();
        tracePoly(c, [
          [-r * 1.0, r * 0.22],
          [0, r * 0.14],
          [r * 1.0, r * 0.2],
          [r * 1.0, r * 0.75],
          [-r * 1.0, r * 0.75],
        ]);
        c.fill();
      },
      creaseFn: (c) => {
        c.strokeStyle = "rgba(255,248,235,0.34)";
        c.lineWidth = 1.05;
        c.beginPath();
        c.moveTo(-r * 0.74, -r * 0.02);
        c.lineTo(0, -r * 0.18);
        c.lineTo(r * 0.66, -r * 0.06);
        c.stroke();
      },
    });

    // Ventre polygonal découpé collé par-dessus le corps
    drawPaperPiece(ctx, (c) => {
      tracePoly(c, [
        [-r * 0.42, r * 0.16],
        [r * 0.12, r * 0.02],
        [r * 0.6, r * 0.12],
        [r * 0.5, r * 0.46],
        [r * 0.04, r * 0.54],
        [-r * 0.36, r * 0.42],
      ]);
    }, {
      fill: belly,
      inkWidth: ink * 0.85,
      grain: true,
      shadowDx: 1.1,
      shadowDy: 1.5,
      cutEdge: true,
      creaseFn: (c) => {
        c.strokeStyle = bellyShade;
        c.lineWidth = 0.9;
        for (const ry0 of [0.22, 0.36]) {
          c.beginPath();
          c.moveTo(-r * 0.34, r * ry0);
          c.lineTo(r * 0.52, r * (ry0 - 0.04));
          c.stroke();
        }
      },
    });

    // 4. COU & TÊTE POLYGONALE SCULPTÉE (plan avant)
    ctx.save();
    ctx.translate(pxFront * 0.7 + lunge * 0.55, 0);

    if (bt === "sauropod" || bt === "plesio") {
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.34, -r * 0.22],
          [r * 0.74, -r * 0.64],
          [r * 1.08, -r * 0.94],
          [r * 1.3, -r * 0.8],
          [r * 0.98, -r * 0.36],
          [r * 0.64, r * 0.16],
        ]);
      }, {
        fill: main,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.5,
        shadowDy: 2.1,
        creaseFn: (c) => {
          c.strokeStyle = "rgba(255,248,232,0.28)";
          c.lineWidth = 0.95;
          c.beginPath();
          c.moveTo(r * 0.5, -r * 0.05);
          c.lineTo(r * 1.16, -r * 0.84);
          c.stroke();
        },
      });

      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.94, -r * 0.92],
          [r * 1.24, -r * 1.08],
          [r * 1.58, -r * 0.94],
          [r * 1.56, -r * 0.7],
          [r * 1.22, -r * 0.62],
          [r * 0.96, -r * 0.74],
        ]);
      }, { fill: mainLight, inkWidth: ink, grain: true, shadowDx: 1.5, shadowDy: 2.0 });
    } else if (bt === "trike") {
      // Collerette polygonale découpée en éventail
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.42, -r * 0.7],
          [r * 0.66, -r * 0.66],
          [r * 0.84, -r * 0.38],
          [r * 0.82, r * 0.12],
          [r * 0.58, r * 0.34],
          [r * 0.34, r * 0.14],
          [r * 0.28, -r * 0.34],
        ]);
      }, {
        fill: acc,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.6,
        shadowDy: 2.2,
        facetFn: (c) => {
          c.fillStyle = accLight;
          c.beginPath();
          tracePoly(c, [[r * 0.2, -r * 0.8], [r * 0.9, -r * 0.8], [r * 0.85, -r * 0.16], [r * 0.25, -r * 0.24]]);
          c.fill();
        },
      });
      // Tête + bec anguleux
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.5, -r * 0.28],
          [r * 0.88, -r * 0.34],
          [r * 1.24, -r * 0.12],
          [r * 1.18, r * 0.18],
          [r * 0.76, r * 0.24],
          [r * 0.48, r * 0.08],
        ]);
      }, { fill: main, inkWidth: ink, grain: true, shadowDx: 1.5, shadowDy: 2.0 });
      // Cornes papier crème (frontale + nasale)
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.74, -r * 0.3],
          [r * 1.06, -r * 0.58],
          [r * 0.88, -r * 0.24],
        ]);
      }, { fill: "#fff7e6", inkWidth: ink * 0.85, shadowDx: 0.9, shadowDy: 1.2 });
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 1.04, -r * 0.16],
          [r * 1.34, -r * 0.36],
          [r * 1.16, -r * 0.02],
        ]);
      }, { fill: "#fff7e6", inkWidth: ink * 0.85, shadowDx: 0.9, shadowDy: 1.2 });
    } else if (bt === "ptero") {
      // Crête origami + long bec triangulaire
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.16, -r * 0.26],
          [-r * 0.24, -r * 0.58],
          [r * 0.44, -r * 0.3],
          [r * 1.44, -r * 0.06],
          [r * 0.46, r * 0.18],
        ]);
      }, {
        fill: mainLight,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.5,
        shadowDy: 2.1,
        creaseFn: (c) => {
          c.strokeStyle = "rgba(27,20,36,0.26)";
          c.lineWidth = 0.9;
          c.beginPath();
          c.moveTo(r * 0.44, -r * 0.06);
          c.lineTo(r * 1.4, -r * 0.06);
          c.stroke();
        },
      });
    } else if (bt === "para") {
      // Longue crête arrière en ruban polygonal
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.54, -r * 0.3],
          [r * 0.14, -r * 0.62],
          [-r * 0.12, -r * 0.46],
          [r * 0.06, -r * 0.3],
          [r * 0.46, -r * 0.1],
        ]);
      }, { fill: acc, inkWidth: ink, grain: true, shadowDx: 1.2, shadowDy: 1.7 });
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [r * 0.36, -r * 0.3],
          [r * 0.78, -r * 0.38],
          [r * 1.16, -r * 0.14],
          [r * 1.12, r * 0.14],
          [r * 0.66, r * 0.18],
          [r * 0.32, r * 0.02],
        ]);
      }, { fill: main, inkWidth: ink, grain: true, shadowDx: 1.5, shadowDy: 2.1 });
    } else {
      // Théropode, raptor, compy, pachy, stego, ankylo, dimetro, mosa, spino
      const hs = bt === "theropod" ? 1.18 : (bt === "compy" ? 0.88 : 1.0);
      const hx = r * 0.74;
      const hy = -r * 0.14;
      // Mâchoire inférieure polygonale (animée à l'attaque)
      if (bt === "theropod" || bt === "raptor" || bt === "mosa" || bt === "spino") {
        ctx.save();
        ctx.translate(hx + r * 0.04, hy + r * 0.1);
        ctx.rotate(jawOpen);
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.16 * hs, -r * 0.04 * hs],
            [r * 0.48 * hs, -r * 0.02 * hs],
            [r * 0.42 * hs, r * 0.18 * hs],
            [-r * 0.1 * hs, r * 0.2 * hs],
          ]);
        }, { fill: mainDark, inkWidth: ink * 0.9, shadowDx: 1.0, shadowDy: 1.5 });
        // Crocs papier blanc triangulaires
        if (atkAmt > 0.15) {
          ctx.fillStyle = "#fffdf7";
          for (let t = 0; t < 3; t++) {
            const tx = (0.08 + t * 0.12) * r * hs;
            ctx.beginPath();
            tracePoly(ctx, [[tx - 2.1, 0], [tx, -4.0], [tx + 2.1, 0]]);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(-0.06 - jawOpen * 0.35);
      drawPaperPiece(ctx, (c) => {
        if (bt === "theropod" || bt === "raptor" || bt === "mosa" || bt === "spino") {
          tracePoly(c, [
            [-r * 0.42 * hs, -r * 0.24 * hs],
            [r * 0.06 * hs, -r * 0.34 * hs],
            [r * 0.46 * hs, -r * 0.2 * hs],
            [r * 0.48 * hs, r * 0.12 * hs],
            [r * 0.04 * hs, r * 0.24 * hs],
            [-r * 0.4 * hs, r * 0.18 * hs],
          ]);
        } else {
          tracePoly(c, [
            [-r * 0.42 * hs, -r * 0.22 * hs],
            [r * 0.04 * hs, -r * 0.34 * hs],
            [r * 0.44 * hs, -r * 0.12 * hs],
            [r * 0.4 * hs, r * 0.18 * hs],
            [-r * 0.04 * hs, r * 0.28 * hs],
            [-r * 0.4 * hs, r * 0.14 * hs],
          ]);
        }
      }, {
        fill: main,
        inkWidth: ink,
        grain: true,
        shadowDx: 1.7,
        shadowDy: 2.3,
        facetFn: (c) => {
          c.fillStyle = mainLight;
          c.beginPath();
          tracePoly(c, [
            [-r * 0.5 * hs, -r * 0.4 * hs],
            [r * 0.55 * hs, -r * 0.4 * hs],
            [r * 0.52 * hs, -r * 0.02 * hs],
            [-r * 0.5 * hs, -r * 0.08 * hs],
          ]);
          c.fill();
        },
      });
      ctx.restore();
    }

    // Œil expressif polygonal papier découpé + éclat losange
    const eyePos = (bt === "sauropod" || bt === "plesio")
      ? [r * 1.3, -r * 0.88]
      : (bt === "trike"
        ? [r * 0.92, -r * 0.12]
        : (bt === "ptero"
          ? [r * 0.64, -r * 0.16]
          : [r * 0.86, -r * 0.2]));
    const eyeR = (bt === "compy" ? 0.125 : 0.135) * r;
    drawPaperPiece(ctx, (c) => {
      traceRegularPoly(c, eyePos[0], eyePos[1], eyeR, eyeR * 0.94, 6, 0.2);
    }, { fill: "#fffdf7", inkWidth: ink * 0.78, shadowDx: 0.7, shadowDy: 1.0, cutEdge: false });
    ctx.fillStyle = "#161020";
    ctx.beginPath();
    traceRegularPoly(ctx, eyePos[0] + eyeR * 0.24, eyePos[1], eyeR * 0.56, eyeR * 0.56, 6, 0.2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    traceRegularPoly(ctx, eyePos[0] + eyeR * 0.04, eyePos[1] - eyeR * 0.22, eyeR * 0.25, eyeR * 0.25, 4, 0);
    ctx.fill();

    // Sourcil anguleux découpé
    ctx.strokeStyle = "#1b1424";
    ctx.lineWidth = Math.max(1.0, ink * 0.95);
    ctx.beginPath();
    ctx.moveTo(eyePos[0] - eyeR * 0.88, eyePos[1] - eyeR * 1.15);
    ctx.lineTo(eyePos[0] + eyeR * 0.9, eyePos[1] - eyeR * (atkAmt > 0.1 ? 0.72 : 1.0));
    ctx.stroke();

    ctx.restore(); // fin cou/tête

    // 5. MEMBRES AVANT POLYGONAUX (plan premier avec ombre portée sur le corps)
    if (bt === "ptero") {
      const flap = Math.sin(timeSec * 11 + walkPhase * 0.5) * 0.48 + atkAmt * 0.38;
      ctx.save();
      ctx.translate(r * 0.02 + pxFront * 0.4, r * 0.04);
      ctx.rotate(0.2 + flap);
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [0, 0],
          [-r * 0.28, r * 0.64],
          [-r * 0.62, r * 1.04],
          [-r * 1.06, r * 0.62],
          [-r * 0.56, r * 0.34],
          [-r * 0.32, r * 0.14],
          [-r * 0.12, -r * 0.06],
        ]);
      }, { fill: main, inkWidth: ink, grain: true, shadowDx: 1.6, shadowDy: 2.3 });
      drawPaperPiece(ctx, (c) => {
        tracePoly(c, [
          [-r * 0.08, r * 0.12],
          [-r * 0.42, r * 0.78],
          [-r * 0.8, r * 0.5],
          [-r * 0.42, r * 0.26],
        ]);
      }, { fill: belly, inkWidth: ink * 0.72, shadowDx: 0.7, shadowDy: 1.0 });
      ctx.restore();
    } else if (bt === "plesio" || bt === "mosa") {
      drawPaperPiece(ctx, (c) => {
        const fx = r * 0.22 - stride * 0.5;
        tracePoly(c, [
          [fx - r * 0.18, r * 0.34],
          [fx + r * 0.18, r * 0.36],
          [fx + r * 0.32, r * 0.56],
          [fx - r * 0.06, r * 0.64],
          [fx - r * 0.3, r * 0.48],
        ]);
      }, { fill: main, inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
    } else {
      // Patte proche anguleuse (devant le ventre)
      drawPaperPiece(ctx, (c) => {
        const lx = -r * 0.08 + stride * 0.8;
        const ly = r * 0.56 - liftFront;
        tracePoly(c, [
          [lx - r * 0.2, ly - r * 0.27],
          [lx + r * 0.18, ly - r * 0.24],
          [lx + r * 0.24, ly + r * 0.14],
          [lx + r * 0.32, ly + r * 0.27],
          [lx - r * 0.18, ly + r * 0.27],
          [lx - r * 0.24, ly + r * 0.06],
        ]);
      }, { fill: mainLight, inkWidth: ink, grain: true, shadowDx: 1.5, shadowDy: 2.1 });
      if (bt === "theropod" || bt === "raptor" || bt === "spino" || bt === "para" || bt === "pachy" || bt === "compy") {
        // Petit bras avant anguleux avec 2 griffes découpées
        ctx.save();
        ctx.translate(r * 0.42, r * 0.18 - atkAmt * r * 0.08);
        ctx.rotate(0.35 - atkAmt * 0.4);
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.16, -r * 0.09],
            [r * 0.14, -r * 0.07],
            [r * 0.24, r * 0.02],
            [r * 0.12, r * 0.04],
            [r * 0.18, r * 0.12],
            [-r * 0.14, r * 0.1],
          ]);
        }, { fill: mainLight, inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.4 });
        ctx.restore();
      } else {
        drawPaperPiece(ctx, (c) => {
          const lx = r * 0.42 - stride * 0.7;
          const ly = r * 0.54 - liftBack;
          tracePoly(c, [
            [lx - r * 0.17, ly - r * 0.25],
            [lx + r * 0.16, ly - r * 0.22],
            [lx + r * 0.24, ly + r * 0.25],
            [lx - r * 0.16, ly + r * 0.25],
            [lx - r * 0.2, ly + r * 0.04],
          ]);
        }, { fill: mainLight, inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
      }
    }

    ctx.restore(); // fin corps lunge
  }

  function drawAccessory(ctx, sp, r, timeSec, atkAmt, parallaxShift) {
    const acc = sp.accessory;
    const ink = clamp(r * 0.048, 0.9, 1.25);
    const px = parallaxShift * 1.2;
    ctx.save();
    ctx.translate(px, 0);

    switch (acc) {
      case "bbq": {
        // Mini-barbecue dorsal polygonal + grille + toque de chef papier blanc
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.44, -r * 0.52],
            [r * 0.22, -r * 0.54],
            [r * 0.26, -r * 0.18],
            [-r * 0.38, -r * 0.14],
          ]);
        }, { fill: "#2b2d42", inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
        ctx.strokeStyle = "#ff5400";
        ctx.lineWidth = 1.6;
        for (let g = -1; g <= 1; g++) {
          ctx.beginPath();
          ctx.moveTo(-r * 0.32 + g * r * 0.14, -r * 0.5);
          ctx.lineTo(-r * 0.32 + g * r * 0.14 + r * 0.38, -r * 0.22);
          ctx.stroke();
        }
        // Toque de chef pliée en facettes
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.46, -r * 0.3],
            [r * 0.42, -r * 0.56],
            [r * 0.56, -r * 0.78],
            [r * 0.78, -r * 0.78],
            [r * 0.9, -r * 0.56],
            [r * 0.84, -r * 0.3],
          ]);
        }, { fill: "#ffffff", inkWidth: ink * 0.9, grain: true, shadowDx: 1.2, shadowDy: 1.7 });
        break;
      }
      case "duck_ring": {
        // Bouée canard jaune polygonale découpée autour du buste
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, -r * 0.02, r * 0.12, r * 0.74, r * 0.3, 8, 0.12);
        }, { fill: "#ffd166", inkWidth: ink, grain: true, shadowDx: 1.5, shadowDy: 2.1 });
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, r * 0.56, -r * 0.02, r * 0.18, r * 0.18, 6, 0.2);
        }, { fill: "#ffe08a", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.5 });
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.68, -r * 0.07],
            [r * 0.94, -r * 0.01],
            [r * 0.68, r * 0.07],
          ]);
        }, { fill: "#ff7b00", inkWidth: ink * 0.8, shadowDx: 0.8, shadowDy: 1.1 });
        break;
      }
      case "broccoli_sneakers": {
        // Crête brocoli polygonale multicouche + baskets rouges rétro anguleuses
        for (const [bx, by, br, col, rot] of [
          [0.54, -0.44, 0.23, "#40916c", 0.2],
          [0.24, -0.48, 0.25, "#52b788", 0.55],
          [0.4, -0.58, 0.21, "#70e000", 0.1],
          [-0.08, -0.42, 0.21, "#52b788", 0.4],
        ]) {
          drawPaperPiece(ctx, (c) => {
            traceRegularPoly(c, bx * r, by * r, br * r, br * r * 0.92, 6, rot);
          }, { fill: col, inkWidth: ink * 0.85, grain: true, shadowDx: 1.1, shadowDy: 1.5 });
        }
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.24, r * 0.62],
            [r * 0.06, r * 0.62],
            [r * 0.14, r * 0.74],
            [r * 0.12, r * 0.82],
            [-r * 0.24, r * 0.82],
          ]);
        }, { fill: "#ff4d6d", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.4 });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-r * 0.22, r * 0.76, r * 0.32, r * 0.05);
        break;
      }
      case "disco_plates": {
        // Plaques à facettes octogonales scintillantes
        for (let i = 0; i < 4; i++) {
          const px0 = lerp(-r * 0.45, r * 0.32, i / 3);
          const py0 = -r * 0.56 - (i % 2) * r * 0.12;
          const glint = 0.55 + 0.45 * Math.sin(timeSec * 8 + i * 1.7);
          drawPaperPiece(ctx, (c) => {
            traceRegularPoly(c, px0, py0, r * 0.21, r * 0.21, 6, 0.3 + i * 0.2);
          }, { fill: i % 2 === 0 ? "#e0e7ff" : "#facc15", inkWidth: ink * 0.85, shadowDx: 1.1, shadowDy: 1.6 });
          ctx.fillStyle = `rgba(255,255,255,${glint.toFixed(2)})`;
          ctx.beginPath();
          traceRegularPoly(ctx, px0 - r * 0.04, py0 - r * 0.04, r * 0.08, r * 0.08, 4, 0);
          ctx.fill();
        }
        break;
      }
      case "wifi_visor": {
        // Antennes Wi-Fi sur collerette + visière cyan biseautée
        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 1.8;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(r * 0.48, -r * 0.5 + i * r * 0.14);
          ctx.lineTo(r * 0.42 + i * r * 0.18, -r * 0.85);
          ctx.stroke();
          ctx.fillStyle = "#ffbe0b";
          ctx.beginPath();
          traceRegularPoly(ctx, r * 0.42 + i * r * 0.18, -r * 0.87, r * 0.08, r * 0.08, 4, 0);
          ctx.fill();
        }
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.72, -r * 0.24],
            [r * 1.14, -r * 0.2],
            [r * 1.1, -r * 0.06],
            [r * 0.72, -r * 0.08],
          ]);
        }, { fill: "rgba(0, 245, 212, 0.88)", inkWidth: ink * 0.8, shadowDx: 0.9, shadowDy: 1.2 });
        break;
      }
      case "cushion_club": {
        // Dos matelassé en losanges + massue pouf polygonale au bout de la queue
        ctx.strokeStyle = "rgba(254, 250, 224, 0.78)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.1);
        ctx.lineTo(r * 0.4, -r * 0.1);
        ctx.moveTo(0, -r * 0.38);
        ctx.lineTo(0, r * 0.15);
        ctx.stroke();
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, -r * 1.32, 0, r * 0.32, r * 0.3, 7, 0.2);
        }, { fill: "#ffd166", inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
        break;
      }
      case "coffee_cup": {
        // Tasse d'expresso trapézoïdale + vapeur zig-zag papier
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.54, r * 0.12],
            [r * 0.92, r * 0.12],
            [r * 0.86, r * 0.44],
            [r * 0.6, r * 0.44],
          ]);
        }, { fill: "#ffffff", inkWidth: ink * 0.85, shadowDx: 1.1, shadowDy: 1.6 });
        ctx.fillStyle = "#6f4e37";
        ctx.fillRect(r * 0.58, r * 0.14, r * 0.3, r * 0.09);
        const steam = Math.sin(timeSec * 6) * r * 0.06;
        ctx.strokeStyle = "rgba(255,255,255,0.78)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * 0.73, r * 0.08);
        ctx.lineTo(r * 0.73 + steam, -r * 0.06);
        ctx.lineTo(r * 0.73 - steam, -r * 0.22);
        ctx.stroke();
        break;
      }
      case "surfboard": {
        // Planche de surf dorsale découpée en losange effilé
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.78, -r * 0.48],
            [-r * 0.18, -r * 0.78],
            [r * 0.72, -r * 0.8],
            [r * 0.12, -r * 0.48],
          ]);
        }, { fill: "#ff4d6d", inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-r * 0.56, -r * 0.54);
        ctx.lineTo(r * 0.48, -r * 0.74);
        ctx.stroke();
        break;
      }
      case "parasol": {
        // Ombrelle rayée estivale au-dessus du dos
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.1, -r * 0.15);
        ctx.lineTo(r * 0.1, -r * 0.92);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const x0 = lerp(-r * 0.56, r * 0.76, i / 4);
          const x1 = lerp(-r * 0.56, r * 0.76, (i + 1) / 4);
          drawPaperPiece(ctx, (c) => {
            tracePoly(c, [
              [r * 0.1, -r * 1.02],
              [x1, -r * 0.68],
              [x0, -r * 0.68],
            ]);
          }, { fill: i % 2 === 0 ? "#ff595e" : "#ffca3a", inkWidth: ink * 0.8, shadowDx: 1.0, shadowDy: 1.5 });
        }
        break;
      }
      case "hardhat": {
        // Casque de chantier polygonal jaune + gyrophare losange
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.36, -r * 0.22],
            [r * 0.44, -r * 0.5],
            [r * 0.74, -r * 0.6],
            [r * 1.04, -r * 0.48],
            [r * 1.18, -r * 0.22],
          ]);
        }, { fill: "#ffd100", inkWidth: ink, grain: true, shadowDx: 1.2, shadowDy: 1.8 });
        const blink = Math.sin(timeSec * 10) > 0;
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, r * 0.74, -r * 0.64, r * 0.14, r * 0.14, 4, 0);
        }, { fill: blink ? "#ff5400" : "#ff9e00", inkWidth: ink * 0.75, shadowDx: 0.7, shadowDy: 1.0 });
        break;
      }
      case "teapot": {
        // Couvercle porcelaine trapézoïdal + bouton losange
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.48, -r * 0.36],
            [-r * 0.34, -r * 0.54],
            [r * 0.24, -r * 0.56],
            [r * 0.38, -r * 0.4],
          ]);
        }, { fill: "#ffffff", inkWidth: ink * 0.9, shadowDx: 1.1, shadowDy: 1.6 });
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, -r * 0.05, -r * 0.64, r * 0.13, r * 0.13, 4, 0);
        }, { fill: "#e07a5f", inkWidth: ink * 0.8, shadowDx: 0.8, shadowDy: 1.2 });
        break;
      }
      case "ninja": {
        // Bandeau ninja flottant en ruban polygonal cranté
        const wave = Math.sin(timeSec * 9) * r * 0.16;
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.44, -r * 0.24],
            [r * 0.04, -r * 0.44 + wave * 0.7],
            [-r * 0.38, -r * 0.34 + wave * 1.2],
            [-r * 0.22, -r * 0.24 + wave],
            [-r * 0.32, -r * 0.16 + wave],
          ]);
        }, { fill: "#ff006e", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.4 });
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.4, -r * 0.32],
            [r * 0.88, -r * 0.28],
            [r * 0.86, -r * 0.16],
            [r * 0.4, -r * 0.18],
          ]);
        }, { fill: "#ff006e", inkWidth: ink * 0.8, shadowDx: 0.9, shadowDy: 1.3 });
        break;
      }
      case "jukebox": {
        // Caisson jukebox polygonal néon sur le dos
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.44, -r * 0.42],
            [-r * 0.32, -r * 0.58],
            [r * 0.12, -r * 0.58],
            [r * 0.24, -r * 0.42],
            [r * 0.24, -r * 0.08],
            [-r * 0.44, -r * 0.08],
          ]);
        }, { fill: "#2b2d42", inkWidth: ink, grain: true, shadowDx: 1.4, shadowDy: 2.0 });
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(-r * 0.36, -r * 0.48, r * 0.52, r * 0.1);
        ctx.fillStyle = "#ef476f";
        ctx.fillRect(-r * 0.36, -r * 0.32, r * 0.52, r * 0.09);
        ctx.fillStyle = "#06d6a0";
        ctx.fillRect(-r * 0.36, -r * 0.18, r * 0.52, r * 0.08);
        break;
      }
      case "chili_horns": {
        // Cornes piments Habanero anguleuses incandescentes
        for (const off of [-0.12, 0.1]) {
          drawPaperPiece(ctx, (c) => {
            tracePoly(c, [
              [r * 0.64, -r * 0.34 + off * r],
              [r * 0.92, -r * 0.68 + off * r],
              [r * 1.28, -r * 0.46 + off * r],
              [r * 0.94, -r * 0.4 + off * r],
              [r * 0.74, -r * 0.22 + off * r],
            ]);
          }, { fill: "#ff0054", inkWidth: ink * 0.9, shadowDx: 1.0, shadowDy: 1.5 });
        }
        break;
      }
      case "scissors": {
        // Lames de ciseaux chromées animées à l'attaque
        const snip = Math.sin(timeSec * 6) * 0.08 + atkAmt * 0.42;
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.translate(r * 0.54, r * 0.14);
          ctx.rotate(dir * (0.22 - snip * 0.6));
          drawPaperPiece(ctx, (c) => {
            tracePoly(c, [
              [0, -r * 0.07],
              [r * 0.76, 0],
              [0, r * 0.08],
            ]);
          }, { fill: "#e2e8f0", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.5 });
          ctx.restore();
        }
        break;
      }
      case "solar_sail": {
        // Panneau photovoltaïque biseauté quadrillé sur la voile
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.48, -r * 0.72],
            [r * 0.36, -r * 0.78],
            [r * 0.42, -r * 0.28],
            [-r * 0.42, -r * 0.26],
          ]);
        }, { fill: "#1d4ed8", inkWidth: ink, grain: true, shadowDx: 1.3, shadowDy: 1.9 });
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(-r * 0.04 + i * r * 0.22, -r * 0.74);
          ctx.lineTo(-r * 0.04 + i * r * 0.22, -r * 0.28);
          ctx.stroke();
        }
        break;
      }
      case "pizza": {
        // Pizza octogonale papier découpé qui tourne
        ctx.save();
        ctx.translate(r * 0.62, r * 0.36 - atkAmt * r * 0.18);
        ctx.rotate(timeSec * 4.5);
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, 0, 0, r * 0.36, r * 0.36, 8, 0.2);
        }, { fill: "#f4a261", inkWidth: ink * 0.9, shadowDx: 1.1, shadowDy: 1.6 });
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        traceRegularPoly(ctx, 0, 0, r * 0.25, r * 0.25, 8, 0.2);
        ctx.fill();
        ctx.fillStyle = "#e63946";
        for (const [px0, py0] of [[0.1, 0.08], [-0.12, 0.04], [0.02, -0.13]]) {
          ctx.beginPath();
          traceRegularPoly(ctx, px0 * r, py0 * r, r * 0.075, r * 0.075, 4, 0.3);
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case "soap_bubbles": {
        // Bulles hexagonales irisées en orbite papier translucide
        for (let i = 0; i < 4; i++) {
          const a = timeSec * 2.3 + (i * Math.PI) / 2;
          const bx = Math.cos(a) * r * 0.88;
          const by = Math.sin(a) * r * 0.56 - r * 0.1;
          drawPaperPiece(ctx, (c) => {
            traceRegularPoly(c, bx, by, r * 0.17, r * 0.17, 6, a * 0.5);
          }, { fill: "rgba(224, 247, 255, 0.58)", inkColor: "#7dd3fc", inkWidth: ink * 0.8, shadowDx: 0.7, shadowDy: 1.0 });
        }
        break;
      }
      case "dj_headphones": {
        // Casque audio néon anguleux sur la tête
        ctx.strokeStyle = "#ff006e";
        ctx.lineWidth = Math.max(2, ink * 2.1);
        ctx.beginPath();
        ctx.moveTo(r * 0.16, -r * 0.24);
        ctx.lineTo(r * 0.26, -r * 0.5);
        ctx.lineTo(r * 0.58, -r * 0.5);
        ctx.lineTo(r * 0.72, -r * 0.26);
        ctx.stroke();
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, r * 0.42, -r * 0.12, r * 0.17, r * 0.17, 6, 0.15);
        }, { fill: "#80ffdb", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.4 });
        break;
      }
      case "crystal_geode": {
        // Cristaux d'améthyste & quartz d'or découpés en facettes
        const spikes = [[-0.36, -0.44, -0.2], [-0.08, -0.54, 0], [0.2, -0.46, 0.2], [0.42, -0.34, 0.35]];
        for (let i = 0; i < spikes.length; i++) {
          const [sx, sy, tilt] = spikes[i];
          ctx.save();
          ctx.translate(sx * r, sy * r);
          ctx.rotate(tilt);
          drawPaperPiece(ctx, (c) => {
            tracePoly(c, [
              [-r * 0.13, r * 0.22],
              [-r * 0.1, -r * 0.06],
              [0, -r * 0.3],
              [r * 0.1, -r * 0.06],
              [r * 0.13, r * 0.22],
            ]);
          }, { fill: i % 2 === 0 ? "#c77dff" : "#ffd166", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.5 });
          ctx.restore();
        }
        break;
      }
      case "boss_godzilla": {
        // Plaques dorsales atomiques dentelées de Godzilla (bleu-cyan incandescent)
        const charge = 0.6 + 0.4 * Math.sin(timeSec * 6.5) + atkAmt * 0.55;
        const glowCol = atkAmt > 0.15 ? "#e0f2fe" : "#38bdf8";
        const plates = [
          [-0.92, -0.14, -0.55, 0.56],
          [-0.64, -0.28, -0.38, 0.72],
          [-0.32, -0.44, -0.18, 0.96],
          [0.02, -0.5, 0.02, 1.05],
          [0.32, -0.42, 0.22, 0.78],
        ];
        // Halo atomique derrière les plaques
        ctx.save();
        ctx.globalAlpha = clamp(0.28 * charge, 0.12, 0.65);
        ctx.fillStyle = "#00f5d4";
        ctx.beginPath();
        ctx.ellipse(-r * 0.2, -r * 0.48, r * 0.82, r * 0.42, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < plates.length; i++) {
          const [px, py, tilt, sz] = plates[i];
          ctx.save();
          ctx.translate(px * r, py * r);
          ctx.rotate(tilt);
          drawPaperPiece(ctx, (c) => {
            tracePoly(c, [
              [-r * 0.16 * sz, r * 0.22 * sz],
              [-r * 0.2 * sz, -r * 0.12 * sz],
              [-r * 0.06 * sz, -r * 0.18 * sz],
              [0, -r * 0.48 * sz],
              [r * 0.08 * sz, -r * 0.2 * sz],
              [r * 0.2 * sz, -r * 0.08 * sz],
              [r * 0.16 * sz, r * 0.22 * sz],
            ]);
          }, {
            fill: i % 2 === 0 ? glowCol : "#00f5d4",
            inkColor: "#0c2b3a",
            inkWidth: ink * 0.9,
            shadowDx: 1.2,
            shadowDy: 1.8,
          });
          // Veine nucléaire interne
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = Math.max(1.2, r * 0.032);
          ctx.beginPath();
          ctx.moveTo(0, r * 0.1 * sz);
          ctx.lineTo(0, -r * 0.32 * sz);
          ctx.stroke();
          ctx.restore();
        }
        // Éclat atomique dans la gueule quand il attaque
        if (atkAmt > 0.1) {
          ctx.save();
          ctx.globalAlpha = clamp(atkAmt, 0, 1);
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(r * 0.96, -r * 0.06, r * 0.22 * atkAmt, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(r * 0.96, -r * 0.06, r * 0.11 * atkAmt, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case "boss_astrodon": {
        // Anneaux planétaires inclinés + astéroïdes en orbite + couronne supernova
        ctx.save();
        ctx.translate(r * 0.05, -r * 0.12);
        ctx.rotate(-0.28 + Math.sin(timeSec * 1.6) * 0.06);
        ctx.strokeStyle = "rgba(253, 224, 71, 0.85)";
        ctx.lineWidth = Math.max(2.6, r * 0.085);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.28, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(192, 132, 252, 0.72)";
        ctx.lineWidth = Math.max(1.6, r * 0.045);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.08, r * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 4 mini-astéroïdes brillants en orbite
        for (let i = 0; i < 4; i++) {
          const oa = timeSec * 2.1 + (i * Math.PI) * 0.5;
          const ax = Math.cos(oa) * r * 1.28;
          const ay = Math.sin(oa) * r * 0.34;
          drawPaperPiece(ctx, (c) => {
            traceRegularPoly(c, ax, ay, r * 0.13, r * 0.11, 5, oa);
          }, { fill: i % 2 === 0 ? "#fde047" : "#38bdf8", inkWidth: ink * 0.75, shadowDx: 0.8, shadowDy: 1.2 });
        }
        ctx.restore();

        // Couronne stellaire sur la tête du sauropode
        const crownY = -r * 0.96 + Math.sin(timeSec * 4) * r * 0.05;
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [r * 0.54, crownY + r * 0.18],
            [r * 0.62, crownY - r * 0.14],
            [r * 0.74, crownY + r * 0.04],
            [r * 0.86, crownY - r * 0.22],
            [r * 0.98, crownY + r * 0.04],
            [r * 1.1, crownY - r * 0.12],
            [r * 1.14, crownY + r * 0.18],
          ]);
        }, { fill: "#fde047", inkColor: "#3b0764", inkWidth: ink * 0.85, shadowDx: 1.0, shadowDy: 1.5 });
        break;
      }
      case "boss_volcanokylo": {
        // Volcan actif en éruption sur la carapace d'obsidienne
        drawPaperPiece(ctx, (c) => {
          tracePoly(c, [
            [-r * 0.56, -r * 0.18],
            [-r * 0.3, -r * 0.82],
            [r * 0.24, -r * 0.82],
            [r * 0.52, -r * 0.18],
          ]);
        }, { fill: "#18181b", inkColor: "#09090b", inkWidth: ink * 1.05, grain: true, shadowDx: 1.5, shadowDy: 2.2 });

        // Coulées de lave incandescentes sur les flancs du volcan
        const lavaPulse = 0.75 + 0.25 * Math.sin(timeSec * 7.5);
        ctx.save();
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = Math.max(2.2, r * 0.075);
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, -r * 0.78);
        ctx.lineTo(-r * 0.24, -r * 0.45);
        ctx.lineTo(-r * 0.34, -r * 0.22);
        ctx.moveTo(r * 0.08, -r * 0.78);
        ctx.lineTo(r * 0.18, -r * 0.42);
        ctx.lineTo(r * 0.28, -r * 0.22);
        ctx.stroke();

        // Cratère de magma lumineux au sommet
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(-r * 0.03, -r * 0.81, r * 0.26, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 84, 0, ${lavaPulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(-r * 0.03, -r * 0.82, r * 0.18, r * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();

        // Braises montantes au-dessus du cratère
        for (let i = 0; i < 4; i++) {
          const ph = (timeSec * 1.8 + i * 0.25) % 1;
          const ex = -r * 0.03 + Math.sin(timeSec * 5 + i * 2.1) * r * 0.22;
          const ey = -r * 0.86 - ph * r * 0.58;
          ctx.globalAlpha = (1 - ph) * 0.9;
          ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ff5400";
          ctx.beginPath();
          ctx.arc(ex, ey, r * (0.09 - ph * 0.05), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Massue de queue en magma fondu
        drawPaperPiece(ctx, (c) => {
          traceRegularPoly(c, -r * 1.38, r * 0.02, r * 0.28, r * 0.24, 6, timeSec * 1.2);
        }, { fill: "#ff5400", inkColor: "#18181b", inkWidth: ink, shadowDx: 1.2, shadowDy: 1.8 });
        break;
      }
    }
    ctx.restore();
  }

  function drawDinoStatusAuras(ctx, ent, r, hoverY, timeSec, sp) {
    if ((sp && sp.isBoss) || ent.isBoss) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2);
      const col = (sp && sp.colorAccent) || "#ef4444";
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(0, hoverY + r * 0.12, r * (1.26 + pulse * 0.08), timeSec * 0.9, timeSec * 0.9 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#fde047";
      ctx.globalAlpha = 0.4 + pulse * 0.3;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, hoverY + r * 0.12, r * (1.12 - pulse * 0.04), -timeSec * 1.2, -timeSec * 1.2 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if ((ent.shieldHp || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(114, 239, 221, 0.88)";
      ctx.fillStyle = "rgba(114, 239, 221, 0.12)";
      ctx.lineWidth = 2.0;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.arc(0, hoverY, r * 1.32, timeSec * 0.8, timeSec * 0.8 + Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if ((ent.buffTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 209, 102, 0.82)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, hoverY, r * 1.44, timeSec * 2, timeSec * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if ((ent.slowTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(192, 132, 252, 0.85)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, hoverY, r * 1.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDinoHud(ctx, ent, sp, r, hoverY) {
    const isBoss = Boolean((sp && sp.isBoss) || ent.isBoss);
    const maxHp = Math.max(1, ent.maxHp || sp.hp);
    const curHp = Math.max(0, Math.round(ent.hp !== undefined ? ent.hp : maxHp));
    const ratio = clamp(curHp / maxHp, 0, 1);
    const tInfo = TYPES[sp.type] || TYPES.feu;
    const bw = isBoss ? Math.max(118, r * 2.55) : Math.max(44, r * 2.15);
    const bh = isBoss ? 9 : 5;
    const by = -r - (isBoss ? 28 : 22) + hoverY;

    ctx.save();
    ctx.fillStyle = isBoss ? "rgba(24, 8, 18, 0.92)" : "rgba(14, 10, 22, 0.82)";
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 - 3, by - 3, bw + 6, bh + 6, 5);
    ctx.fill();
    if (isBoss) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.fillStyle = isBoss
      ? (ratio > 0.5 ? "#ef4444" : (ratio > 0.25 ? "#f97316" : "#fde047"))
      : (ent.isAlly ? "#4ade80" : (ratio > 0.45 ? "#fbbf24" : "#ef4444"));
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, by, bw * ratio, bh, 3);
    ctx.fill();

    if ((ent.shieldHp || 0) > 0) {
      const sRatio = clamp(ent.shieldHp / 45, 0, 1);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-bw * 0.5, by - 3, bw * sRatio, 2);
    }

    ctx.font = isBoss ? "900 13px system-ui, sans-serif" : "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isBoss ? "#fef08a" : "#fffdf7";
    ctx.strokeStyle = "rgba(18, 12, 28, 0.94)";
    ctx.lineWidth = isBoss ? 3.2 : 2.6;
    const label = isBoss
      ? `👑 BOSS ${sp.icon} ${sp.name} (${curHp}/${maxHp})`
      : `${tInfo.icon} ${sp.name}${ent.level ? ` N.${ent.level}` : ""}`;
    ctx.strokeText(label, 0, by - (isBoss ? 7 : 5));
    ctx.fillText(label, 0, by - (isBoss ? 7 : 5));
    ctx.restore();
  }

  function drawDino(ctx, ent, timeSec, opts) {
    if (!ent) return;
    const sp = DINO_BY_ID[ent.speciesId || ent.actorId] || DINO_SPECIES[0];
    const r = (ent.radius || sp.radius || 21) * (opts && opts.scale ? opts.scale : 1);
    const angle = Number(ent.angle) || 0;
    const speedMag = Math.hypot(ent.vx || 0, ent.vy || 0);
    const walkPhase = (ent.walkPhase || 0) + timeSec * (speedMag > 12 ? 9 : 2.2);
    const breath = 1 + Math.sin(timeSec * 3.8 + (ent.seed || 0)) * 0.032;
    const atkAmt = ent.animTimer > 0 ? clamp(ent.animTimer / 0.35, 0, 1) : 0;
    const hoverY = sp.flying ? -11 - Math.sin(timeSec * 5 + (ent.seed || 0)) * 4 : -Math.abs(Math.sin(walkPhase)) * (speedMag > 12 ? 2.6 : 0.8);
    const facing = Math.cos(angle) < -0.08 ? -1 : 1;
    const tilt = clamp(Math.sin(angle) * 0.16, -0.18, 0.18) * facing;
    const parallaxShift = (opts && opts.parallaxShift) || 0;

    ctx.save();
    ctx.translate(ent.x, ent.y);

    if (!opts || opts.drawShadow !== false) {
      drawGroundedShadow(ctx, 0, sp.flying ? 11 : 7, r * 0.96, r * 0.72, sp.flying ? 0.55 : 0, 0.62);
    }

    drawDinoStatusAuras(ctx, ent, r, hoverY, timeSec, sp);

    ctx.save();
    ctx.translate(0, hoverY);

    const stretchX = breath + atkAmt * 0.2;
    const stretchY = (2 - breath) - atkAmt * 0.1;
    ctx.scale(facing * stretchX, stretchY);
    ctx.rotate(tilt);

    drawBodyCutout(ctx, sp, r, walkPhase, timeSec, atkAmt, parallaxShift);
    drawAccessory(ctx, sp, r, timeSec, atkAmt, parallaxShift);

    if ((ent.hitFlash || 0) > 0.02) {
      ctx.fillStyle = `rgba(255,250,240,${clamp(ent.hitFlash * 0.65, 0, 0.7).toFixed(2)})`;
      ctx.beginPath();
      traceRegularPoly(ctx, r * 0.1, 0, r * 0.96, r * 0.72, 7, 0.15);
      ctx.fill();
    }
    ctx.restore();

    if (!opts || opts.showHud !== false) {
      drawDinoHud(ctx, ent, sp, r, hoverY);
    }

    ctx.restore();
  }

  function drawDino25D(ctx, ent, projectPoint, eased, timeSec) {
    if (!ent || typeof projectPoint !== "function") return;
    const sp = DINO_BY_ID[ent.speciesId || ent.actorId] || DINO_SPECIES[0];
    const r = ent.radius || sp.radius || 21;
    const atkAmt = ent.animTimer > 0 ? clamp(ent.animTimer / 0.35, 0, 1) : 0;
    const zBase = (sp.flying ? 26 : (sp.isBoss ? 22 : 12)) + atkAmt * 6;
    const gPt = projectPoint(ent.x, ent.y, 0);
    const pt = projectPoint(ent.x, ent.y, zBase);
    const pitchY = 1 - 0.38 * (eased || 0);

    // Ombre portée ancrée au sol (z = 0)
    drawGroundedShadow(ctx, gPt.x, gPt.y, r * 0.96 * gPt.scale, r * 0.74 * gPt.scale, sp.flying ? 0.55 : 0, pitchY);

    // Décalage parallaxe multi-couches papier selon position écran
    const pShift = clamp((pt.x - gPt.x) * 0.08, -2.5, 2.5) + (eased || 0) * 1.1;

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.scale, pt.scale);
    ctx.translate(-ent.x, -ent.y);
    drawDino(ctx, ent, timeSec, {
      showHud: !ent.defeated,
      drawShadow: false,
      parallaxShift: pShift,
    });
    ctx.restore();

    if (ent.defeated) {
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2 * pt.scale;
      ctx.setLineDash([4 * pt.scale, 4 * pt.scale]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - (r + 12) * pt.scale, 12 * pt.scale, timeSec * 5, timeSec * 5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  function drawDinoPortrait(canvas, speciesId, timeSec = 0) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width || 96;
    const h = canvas.height || 96;
    ctx.clearRect(0, 0, w, h);
    const sp = DINO_BY_ID[speciesId] || DINO_SPECIES[0];
    const tInfo = TYPES[sp.type] || TYPES.feu;

    // Médaillon papier découpé polygonal
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    drawPaperPiece(ctx, (c) => {
      traceRegularPoly(c, 0, 0, Math.min(w, h) * 0.45, Math.min(w, h) * 0.45, 8, Math.PI / 8);
    }, {
      fill: tInfo.bg,
      inkColor: tInfo.color,
      inkWidth: 1.7,
      grain: true,
      shadowDx: 2.2,
      shadowDy: 3.2,
      shadowAlpha: 0.36,
    });
    ctx.restore();

    drawDino(
      ctx,
      {
        speciesId: sp.id,
        x: w * 0.47,
        y: h * 0.56,
        angle: -0.14 + Math.sin(timeSec * 1.6) * 0.06,
        vx: 0,
        vy: 0,
        radius: Math.min(w, h) * 0.23,
        seed: sp.dexNum,
      },
      timeSec,
      { showHud: false, parallaxShift: 0.8 }
    );
  }

  // Enregistrement compatibilité AssemblageActors (pour actors.json / host_core.js)
  const mod = {
    TYPES,
    TYPE_CHART,
    DINO_SPECIES,
    BOSS_SPECIES,
    ALL_SPECIES,
    DINO_BY_ID,
    STARTER_IDS,
    BOSS_IDS,
    getTypeMultiplier,
    drawDino,
    drawDino25D,
    drawDinoPortrait,
    create: (x, y, rng, opts) => {
      const sid = (opts && (opts.actorId || opts.speciesId)) || DINO_SPECIES[0].id;
      const sp = DINO_BY_ID[sid] || DINO_SPECIES[0];
      return {
        actorId: sp.id,
        speciesId: sp.id,
        isBoss: Boolean(sp.isBoss),
        uncapturable: Boolean(sp.uncapturable),
        x: Number(x) || 0,
        y: Number(y) || 0,
        vx: 0,
        vy: 0,
        angle: rng ? rng() * Math.PI * 2 : 0,
        radius: sp.radius,
        hp: sp.hp,
        maxHp: sp.hp,
        speed: sp.speed,
        seed: rng ? rng() * 100 : sp.dexNum,
        walkPhase: 0,
        animTimer: 0,
        hitFlash: 0,
      };
    },
    updateOne: (ent, dt, _timeSec, _env) => {
      if (!ent) return;
      ent.walkPhase = (ent.walkPhase || 0) + dt * 3;
      if (ent.animTimer > 0) ent.animTimer = Math.max(0, ent.animTimer - dt);
      if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt * 3);
    },
    drawOne: (ctx, ent, timeSec) => drawDino(ctx, ent, timeSec),
    draw25D: (ctx, ent, projectPoint, eased, timeSec) => drawDino25D(ctx, ent, projectPoint, eased, timeSec),
    reset: () => {},
  };

  A["dinopok_dinos"] = mod;
  for (const sp of ALL_SPECIES) {
    A[sp.id] = Object.assign({}, mod, {
      create: (x, y, rng, opts) => mod.create(x, y, rng, Object.assign({}, opts || {}, { actorId: sp.id })),
    });
  }
})();
