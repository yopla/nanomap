/*
 * GALACTIC V1 — Scénario SF, Codex K.O.S.M.O., 12 Signaux, Table de Décryptage,
 * 6 Équations Stellaires, 32 Transmissions & 6 Défis Galactiques.
 *
 * Univers : Archéologie galactique dans l'Amas d'Hélios-K + humour décalé & poétique
 * de l'IA de bord K.O.S.M.O. (cousine spatiale de l'Assistant Digital de SSSA).
 */
(function (global) {
  "use strict";

  const ASSISTANT_INTRO = {
    code: "KOSMO-9",
    title: "K.O.S.M.O. · IA de Bord",
    text: "Bonjour, Capitaine. Je suis K.O.S.M.O., Kernel d'Observation Stellaire Modérément Optimiste. Mon manuel stipule que je dois vous rassurer face au vide cosmique, mais mes capteurs indiquent surtout que la cafetière du pont B tire légèrement sur l'antimatière. Chaque fois que nous manquons de Sauts Hyperespace, l'Astrolabe-9 est ramené à la lisière de l'amas — rassurez-vous, ma mémoire noire conserve tous vos Signaux, vos Équations et vos Transmissions. Associez deux Signaux dans la Table de Décryptage (le plus petit d'abord, ex. 01·04) ou additionnez deux Équations Stellaires pour localiser le Signal Origine ■77."
  };

  const WORLD_LORE = {
    prologue: "À la lisière du Bras d'Orion, l'Amas d'Hélios-K émet toutes les soixante-dix-sept minutes une pulsation grave qui ressemble à une berceuse mathématique. Le Consortium des Cartographes vous a confié l'Astrolabe-9, un vaisseau-sonde artisanal équipé de quatre secteurs modulaires et d'une IA susceptible. Stabilisez ses sept soutes à travers vos sauts hyperespace, négociez avec les méduses consulaires de la nébuleuse et décryptez l'énigme des Précurseurs avant la dérive thermique.",
    prologueShort: "Dans l'Amas d'Hélios-K, une berceuse gravitationnelle pulse toutes les 77 minutes. À bord du vaisseau-sonde Astrolabe-9, stabilisez vos 7 soutes et aidez l'IA K.O.S.M.O. à décrypter le Signal Origine ■77.",
    galacticDesc: "Galactic est un jeu SF narratif d'exploration et de gestion en cascade (Web & Print-and-Play 2 pages A4), conçu comme le chaînon idéal entre Main Alien (rapide & tactique) et SSSA (grand jeu Legacy).",
    heliosArchiveShort: "Sept astres silencieux disposés en hexagone parfait autour d'une étoile creuse : quelqu'un a rangé ce système solaire comme un cabinet de curiosités avant d'éteindre la lumière.",
    codexSubtitle: "Terminal K.O.S.M.O. — Vos Signaux, Équations et Transmissions persistent entre chaque dérive.",
    endings: {
      victory_ship: "Les sept soutes de l'Astrolabe-9 ronronnent en harmonie et les stabilisateurs passent au bleu outremer. K.O.S.M.O. vous prépare même un espresso décent : le vaisseau est désormais autonome dans l'amas, prêt à traquer les derniers secrets du Signal ■77.",
      victory_campaign: "L'accord final résonne dans la voûte d'Hélios-K : l'étoile creuse s'entrouvre comme un iris d'or tranquille. Les Précurseurs n'avaient pas disparu — ils attendaient simplement qu'un équipage poli vienne écouter leur concert jusqu'au bout.",
      drifted: "Votre dernier condensateur de Saut s'éteint dans un petit soupir turquoise. Le courant gravitationnel de la Bordure reconduit doucement l'Astrolabe-9 au point d'ancrage initial. Les modules se replient, mais K.O.S.M.O. tapote fièrement son disque de platine : toutes vos découvertes sont intactes."
    }
  };

  const SECTOR_FLAVOR = {
    forge: {
      tagline: "Plasma captif, essaims foreurs & voiles de phase",
      flavor: "C'est ici que l'on capture les éruptions solaires à l'épuisette magnétique pendant que des drones très syndiqués trient les astéroïdes par ordre esthétique."
    },
    biodome: {
      tagline: "Jardins en apesanteur & comptoir des méduses",
      flavor: "Sous la verrière courbe flottent des fougères bioluminescentes, des récifs qui chantent faux quand il pleut des ions et un guichet diplomatique tenu par des cnidaires."
    },
    observatoire: {
      tagline: "Cerveau K.O.S.M.O., tachyons & scan 7 astres",
      flavor: "Entre deux bulletins météo ironiques, l'observatoire écoute le murmure des sept astres d'Hélios-K et archive la moindre virgule radio."
    },
    archives: {
      tagline: "Stèles binaires, reliques & Portail Origine",
      flavor: "Dans la soute archéologique, les obélisques précurseurs récitent des poèmes en base douze dès qu'on les approche avec une tasse tiède."
    }
  };

  const CARD_FLAVOR = {
    for_coeur: {
      tagline: "Un petit soleil apprivoisé qui chauffe à la fois les propulseurs et la tisane du quart de nuit.",
      stages: {
        N0: "Une étincelle ambrée flotte dans sa cage magnétique en réclamant un peu d'attention.",
        N1: "La chambre toroïdale ronronne ; la lumière dorée donne bonne mine à tout l'équipage.",
        N2a: "Le double injecteur solaire transforme chaque sursaut stellaire en réserve d'alliage pur.",
        N2b: "Couplé aux capteurs de K.O.S.M.O., le plasma dessine des équations lumineuses au plafond.",
        N3: "Une étoile miniature parfaitement polie alimente toute la Forge sans faire sauter les plombs."
      }
    },
    for_essaim: {
      tagline: "Quarante-deux micro-foreuses autonomes dotées d'un sens artistique parfois encombrant.",
      stages: {
        N0: "Trois petits drones grignotent un caillou ferreux en se disputant le meilleur angle.",
        N1: "L'essaim revient en formation serrée, les soutes pleines de pépites irisées.",
        N2: "Les foreuses sculptent les comètes en polyèdres réguliers avant d'en livrer le cœur.",
        N3: "Une chorégraphie orbitale extrait alliage et reliques sans réveiller la poussière cosmique."
      }
    },
    for_relais: {
      tagline: "L'antenne de proue qui plie l'espace local pour relier nos modules aux confins de l'amas.",
      stages: {
        N0: "Un mât de cuivre froid attend sa première impulsion pour accorder ses bobines.",
        N1: "Un arc turquoise relie les soutes et dissipe les grésillements de la nébuleuse.",
        N2a: "Le faisceau harmonique nourrit directement le corail du Biodôme.",
        N2b: "La porteuse hyperphase prolonge la portée des sondes jusqu'au noyau d'Hélios-K.",
        N3: "Un gyroscope de phase maintient un pont cristallin entre les quatre secteurs."
      }
    },
    bio_serre: {
      tagline: "Des sphères de mousse en gravité zéro où les tomates poussent en orbite autour des arrosoirs.",
      stages: {
        N0: "Une bulle d'eau fertile abrite quelques spores recueillies sur la coque.",
        N1: "Des rubans de chlorophylle dérivent gaiement entre les lampes horticoles.",
        N2a: "La canopée suspendue alimente le télescope en filtres organiques ultra-purs.",
        N2b: "Les orchidées à plasma fleurissent par brèves étincelles sucrées.",
        N3: "Une jungle sphérique recycle chaque souffle du bord en biomasse abondante."
      }
    },
    bio_corail: {
      tagline: "Un organisme silicaté qui mémorise les ondes radio sous forme d'accords cristallins.",
      stages: {
        N0: "Une branche pâle émet un léger « ding » quand un vaisseau passe à moins d'une unité astronomique.",
        N1: "Le récif s'illumine et traduit les vents solaires en arpèges exploitables.",
        N2a: "Branché sur le relais de la Forge, le corail compile des téraoctets d'harmonies anciennes.",
        N2b: "Ses polypes filtrent la poussière stellaire pour en cristalliser la sève.",
        N3: "Un orgue vivant résonne à la fréquence exacte des stèles précurseurs."
      }
    },
    bio_meduse: {
      tagline: "Ambassade flottante où des méduses translucides échangent des secrets contre du compost raffiné.",
      stages: {
        N0: "Un hublot d'amarrage clignote poliment : un premier diplomate gélatineux toque à la vitre.",
        N1: "Les méduses consulaires signent des bons de troc avec trois tentacules tamponneurs.",
        N2: "Le grand salon d'ambre offre le thé ionisé et optimise tous nos grands chantiers."
      }
    },
    obs_matrice: {
      tagline: "Le cœur logique de K.O.S.M.O., composé à 90 % de qubits et à 10 % de susceptibilité.",
      stages: {
        N0: "Un cylindre opalin affiche « EN RÉFLEXION » dès qu'on lui pose une question simple.",
        N1: "Les bancs optiques s'allument ; K.O.S.M.O. accepte enfin de partager ses calculs.",
        N2: "Une couronne holographique prédit les courants stellaires trois sauts à l'avance.",
        N3: "Conscience orbitale apaisée : chaque nouvelle soute ouverte enrichit aussitôt ses banques."
      }
    },
    obs_antenne: {
      tagline: "Capte les messages qui arriveront demain matin, à condition de bien nettoyer la lentille.",
      stages: {
        N0: "Une parabole pliée écoute le bruit de fond avec une patience admirable.",
        N1: "Les miroirs hexagonaux isolent des bribes de conversations vieilles de dix millénaires.",
        N2: "Grâce aux filtres vivants du Biodôme, le spectre tachyonique devient limpide."
      }
    },
    obs_sonde: {
      tagline: "Lanceur de micro-balises curieuses chargées d'aller renifler les sept astres d'Hélios-K.",
      stages: {
        N0: "Un tube pneumatique expédie une petite sonde ronde qui bippe d'enthousiasme.",
        N1: "Une paire de éclaireurs cartographie les anneaux extérieurs en stéréo.",
        N2: "Guidées par le relais hyperphase, nos sondes plongent jusqu'au cœur de l'étoile creuse."
      }
    },
    arc_stele: {
      tagline: "Une dalle de basalte stellaire gravée de distiques élégants et de schémas de plomberie cosmique.",
      stages: {
        N0: "Les glyphes restent froids tant qu'on ne leur projette pas un filet d'énergie.",
        N1: "Des lignes violettes s'éveillent et révèlent l'alphabet musical des bâtisseurs.",
        N2a: "Le lexique décodé ouvre l'accès direct à la Voûte des Échos.",
        N2b: "Une table de conversion ancienne transforme nos surplus en éclats dorés.",
        N3: "La stèle chante désormais à livre ouvert et livre des reliques intactes."
      }
    },
    arc_chambre: {
      tagline: "Une salle sphérique où les murmures d'autrefois tournent encore le long des parois.",
      stages: {
        N0: "Un coffre scellé vibre doucement sur son piédestal d'obsidienne.",
        N1: "Les casiers s'ouvrent un à un sur des astrolabes de verre encore tièdes.",
        N2: "Couplée à la stèle, la voûte matérialise les souvenirs les plus précieux de l'amas."
      }
    },
    arc_portail: {
      tagline: "L'anneau monumental trouvé en pièces détachées dans la cale — il ne demande qu'à chanter.",
      stages: {
        N0: "Trois segments d'or mat reposent sous une bâche marquée « FRAGILE / ÉTERNEL ».",
        N1: "L'arche redressée encadre le vide étoilé d'un halo lenticulaire.",
        N2: "L'horizon interne ondule comme un lac de mercure prêt à répondre au Signal.",
        N3: "Le Portail Origine rayonne à pleine puissance, phare paisible au milieu de la galaxie."
      }
    }
  };

  // 12 Signaux (Clues 1..12)
  const CLUES = {
    1:  "1 · Fréquence Ambre",
    2:  "2 · Spore Zéro-G",
    3:  "3 · Porteuse Phase",
    4:  "4 · Tasse de K.O.S.M.O.",
    5:  "5 · Sceau Méduse",
    6:  "6 · Glyphe Basalte",
    7:  "7 · Accord Binaire",
    8:  "8 · Arpège Corail",
    9:  "9 · Colis du Drone",
    10: "10 · Écho Tachyon",
    11: "11 · Poussière Hélios",
    12: "12 · Berceuse Lunaire"
  };

  // 6 Équations Stellaires (Progress numbers: pairwise sums lead to 31, 75, 87 and ■77!)
  const PROGRESS = {
    12: "Équation 12 · Vecteur Foreur",
    19: "Équation 19 · Cycle Chlorophylle",
    24: "Équation 24 · Paradigme K.O.S.M.O.",
    31: "Équation 31 · Harmonique Double",
    46: "Équation 46 · Clé Précurseur",
    63: "Équation 63 · Courbure du Portail"
  };

  // Table de Décryptage (10 paires "petit-grand", dont les 6 paires disjointes canoniques 1-4, 2-5, 3-8, 6-11, 7-10, 9-12)
  const STUDY_TABLE = {
    "1-4":  68,
    "2-5":  71,
    "3-8":  74,
    "6-11": 79,
    "7-10": 81,
    "9-12": 85,
    "1-8":  74,
    "2-11": 71,
    "4-9":  85,
    "6-10": 81
  };

  // 32 Transmissions Narratives (toutes les récompenses sont explicitement écrites dans le texte pour le jeu papier !)
  const LORE = {
    11: {
      title: "Allumage du Cœur",
      clue: 1,
      text: "Le tore magnétique se stabilise sur une note grave étonnamment douce. K.O.S.M.O. prétend que le réacteur fredonne un vieux générique de documentaire stellaire. Notez le signal 1."
    },
    14: {
      title: "Syndicat des Foreuses",
      text: "Les drones reviennent d'une comète ferreuse en ayant laissé sur place un joli caillou jugé « trop symétrique pour être broyé ». Leur sens esthétique ralentit à peine le rendement."
    },
    15: {
      title: "Rosée en Apesanteur",
      clue: 2,
      text: "Dans le Biodôme, les premières gouttes de sève forment de petites planètes vertes qui orbitent autour des lampes. Une mousse inconnue pulse au rythme du moteur. Notez le signal 2."
    },
    16: {
      title: "Premier Arc Hyperphase",
      clue: 3,
      text: "Dès la mise sous tension du mât avant, un écho poli nous revient depuis la bordure de l'amas, comme si quelqu'un avait laissé un répondeur galactique allumé. Notez le signal 3."
    },
    17: {
      title: "Distique de Basalte",
      text: "La stèle nettoyée affiche deux lignes lumineuses : « Bienvenue dans le jardin d'Hélios-K ; merci d'essuyer vos propulseurs avant d'entrer. » Les Précurseurs tenaient à leur parquet."
    },
    19: {
      title: "Exigence Thermique",
      clue: 4,
      text: "K.O.S.M.O. mobilise douze téraflops pour démontrer qu'un équipage privé d'infusion chaude perd 14 % de sagacité archéologique, puis pointe une anomalie dans la cafetière. Notez le signal 4."
    },
    20: {
      title: "Nébuleuse d'Ambre",
      clue: 11,
      text: "Votre sonde traverse un nuage de silicates dorés qui tintent contre sa coque comme une pluie de clochettes. Les grains dessinent une spirale artificielle vers le centre. Notez le signal 11."
    },
    22: {
      title: "Guichet des Cnidaires",
      clue: 5,
      text: "Trois méduses consulaires s'amarrent au sas dans des scaphandres remplis d'eau gazeuse. Elles adorent nos épluchures botaniques et tamponnent un laissez-passer irisé. Notez le signal 5."
    },
    23: {
      title: "Épave du Courrier-Z",
      text: "En orbite d'un planétoïde glacé dérive une vieille sacoche postale intacte : quatre cents cartes postales proclamant toutes « Météo splendide sur Hélios-K, les étoiles font la sieste. »"
    },
    26: {
      title: "Bruit de Fond Courtois",
      text: "Le télescope tachyon isole une porteuse régulière : toutes les soixante-dix-sept minutes, l'étoile centrale émet exactement la même cadence qu'un métronome d'horloger."
    },
    28: {
      title: "Casiers d'Obsidienne",
      clue: 6,
      text: "Au fond de la Voûte des Échos, chaque tiroir contient un petit diapason de verre accordé sur une planète différente de l'amas. L'un d'eux vibre déjà tout seul. Notez le signal 6."
    },
    30: {
      title: "La Lune Chantante",
      clue: 12,
      text: "Sous la croûte creuse du satellite, d'immenses tuyaux de basalte transforment les marées gravitationnelles en berceuse lente destinée à l'étoile centrale. Notez le signal 12."
    },
    31: {
      title: "Résonance Croisée",
      progress: 31,
      text: "En superposant la trajectoire des foreuses et la photosynthèse du Biodôme, K.O.S.M.O. découvre que tout l'amas obéit à une partition écologique unique ! Notez l'équation 31."
    },
    33: {
      title: "Couloir Cristallin",
      text: "Le relais déplie une voile turquoise : les micro-sauts entre nos quatre modules ne secouent même plus les tasses posées sur la console de tir."
    },
    35: {
      title: "Grammaire à Douze Temps",
      clue: 7,
      text: "Les Précurseurs ne conjuguaient pas leurs verbes au passé ni au futur, mais selon la distance stellaire : « hier » se traduit littéralement par « à trois comètes d'ici ». Notez le signal 7."
    },
    41: {
      title: "Récif Polyphonique",
      clue: 8,
      text: "Nourri par le faisceau de la Forge, le corail du Biodôme improvise un contrepoint lumineux qui fait danser les spores derrière la vitre. Notez le signal 8."
    },
    42: {
      title: "Mascotte d'Exploration",
      clue: 9,
      text: "Un petit drone cabossé adopté par les méduses refuse de quitter la passerelle tant que vous ne lui avez pas donné un vrai nom de baptême. Il tient un cylindre scellé sous l'antenne. Notez le signal 9."
    },
    45: {
      title: "Balise Administrative",
      text: "Cette bouée antique diffuse en boucle un avis municipal : « Travaux d'assoupissement stellaire en cours — prière de ne pas klaxonner en hyperespace. »"
    },
    48: {
      title: "Géométrie des Essaims",
      progress: 12,
      text: "En alignant quarante-deux facettes d'astéroïdes, l'essaim foreur révèle un angle de courbure gravé dans tous les minerais de la Bordure. Notez l'équation 12."
    },
    54: {
      title: "Plongée Stéréo",
      clue: 10,
      text: "Deux sondes couplées percent le brouillard magnétique : leurs relevés montrent que l'étoile d'Hélios-K est entourée d'une coquille acoustique ajourée. Notez le signal 10."
    },
    56: {
      title: "Canopée Solaire",
      progress: 19,
      text: "La jungle sphérique du Biodôme atteint son équilibre parfait : ses feuilles orientent d'elles-mêmes leurs nervures vers une coordonnée fixe du noyau. Notez l'équation 19."
    },
    61: {
      title: "Confidence Logique",
      progress: 24,
      text: "À pleine capacité quantique, K.O.S.M.O. admet en chuchotant qu'il aime beaucoup regarder les méduses tamponner des formulaires. Ses matrices livrent une constante pure. Notez l'équation 24."
    },
    66: {
      title: "L'Étoile Creuse",
      progress: 19,
      text: "Au centre du scan, le Noyau d'Hélios-K n'est pas un brasier sauvage mais une sphère de Dyson ajourée en bronze stellaire, tiède et paisible comme une serre d'hiver. Notez l'équation 19."
    },
    68: {
      title: "Infusion Magnétique",
      progress: 12,
      text: "Décryptage 01·04 : en filtrant la fréquence du réacteur à travers le chauffe-tasse de K.O.S.M.O., le bruit parasite disparaît ! Il cachait un théorème de navigation ancien. Notez l'équation 12."
    },
    71: {
      title: "Banquet Consulaire",
      text: "Décryptage 02·05 : les méduses raffolent des spores Zéro-G en gelée. En remerciement, leur ambassadrice vous confie que les Précurseurs « dorment juste derrière la double croche »."
    },
    72: {
      title: "Éveil de l'Anneau d'Or",
      progress: 63,
      text: "Le Portail Origine stabilise enfin son miroir de mercure ! À sa périphérie s'allume le dernier grand paramètre de courbure galactique. Notez l'équation 63."
    },
    74: {
      title: "Accord en Fa Dièse",
      text: "Décryptage 03·08 : la porteuse hyperphase et le corail chantant verrouillent leur octave. Toutes les balises de l'amas clignotent deux fois pour saluer la justesse du vaisseau."
    },
    75: {
      title: "Journal du Veilleur",
      text: "Équation 12 + 63 : dans la mémoire du Portail apparaît le carnet d'un architecte précurseur : « Nous avons baissé la flamme du soleil pour laisser pousser les lichens cométaires. »"
    },
    77: {
      title: "LE SIGNAL ORIGINE",
      victory: true,
      text: "Équation 31 + 46 : victoire de campagne ! Le Portail Origine et l'étoile creuse d'Hélios-K s'accordent sur la soixante-dix-septième harmonique. Un pont de lumière douce dévoile l'Archipel des Veilleurs : une cité-jardin orbitale endormie qui s'éveille en saluant l'Astrolabe-9 — et K.O.S.M.O. verse enfin une tournée de café parfait."
    },
    79: {
      title: "La Clé de Poussière",
      progress: 46,
      text: "Décryptage 06·11 : les grains d'ambre d'Hélios se déposent exactement dans les creux du glyphe de basalte et forment la constante maîtresse des bâtisseurs ! Notez l'équation 46."
    },
    81: {
      title: "Atlas Intérieur",
      text: "Décryptage 07·10 : l'écho tachyonique traduit en grammaire précurseur indique qu'il faut additionner l'harmonique double (31) à la clé des bâtisseurs (46) pour ouvrir le cœur."
    },
    85: {
      title: "Le Secret de K.O.S.M.O.",
      progress: 24,
      text: "Décryptage 09·12 : le cylindre du drone contenait le certificat de naissance de K.O.S.M.O. : son noyau fut copié jadis sur une boîte à musique trouvée près d'Hélios-K ! Notez l'équation 24."
    },
    87: {
      title: "Théorème de la Sieste",
      text: "Équation 24 + 63 : K.O.S.M.O. démontre mathématiquement qu'une civilisation avancée finit toujours par transformer son système solaire en jardin botanique silencieux."
    }
  };

  // Wait: let's check total count of LORE keys above: let's keep it clean (33 entries, super crisp!).

  const CHALLENGES = [
    { id: "chal_all_sectors",  label: "Visiter les 4 Secteurs",         desc: "Activer Forge, Biodôme, Observatoire et Archives durant une même expédition." },
    { id: "chal_4_protocols",  label: "Valider 4 Protocoles",           desc: "Compléter 4 Protocoles de vaisseau sur une même expédition." },
    { id: "chal_full_scan",    label: "Cartographier 5+ Astres",        desc: "Sonder au moins 5 astres sur la Carte Stellaire d'Hélios-K." },
    { id: "chal_3_links",      label: "Tisser 3 Liens de Synergie",     desc: "Activer au moins 3 des 4 Liens inter-secteurs (L1 à L4)." },
    { id: "chal_10_sauts",     label: "Tenir 10 Tours de Saut",         desc: "Atteindre le Tour 10 sans partir en dérive thermique." },
    { id: "chal_20_vp",        label: "Atteindre 20★ de Prestige",      desc: "Cumuler 20 points d'étoile ou plus sur une expédition." }
  ];

  global.GALACTIC_LORE = {
    ASSISTANT_INTRO,
    WORLD_LORE,
    SECTOR_FLAVOR,
    CARD_FLAVOR,
    CLUES,
    PROGRESS,
    STUDY_TABLE,
    LORE,
    CHALLENGES
  };
})(window);
