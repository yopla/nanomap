/*
 * SSSA V7 Grand Jeu — Complete Authentic Lore, Worldbuilding, Flavor Texts,
 * Clues, Progress, 71 Study Table Recipes & 8 Challenges from sssa.pdf (Alpha 0.3, pages 1, 3 & 4).
 */
(function (global) {
  "use strict";

  const ASSISTANT_INTRO = {
    code: "BONSOIR",
    title: "L'Assistant Digital",
    text: "Je suis votre assistant digital. Je suis surtout beau parce que je suis inutile. Mon concepteur dit que je peux avoir le sens de l'humour. Mais je ne le crois pas quand il me le dit. Alors il me répond que je suis surtout susceptible. Je trouve cela drôle ; une machine inutile ne peut pas être susceptible. Vos notes sont archivées dans ce feuillet : il y a un coup à prendre, mais quand vous filtrez le bruit parasite généré par cette dimension, vous lisez vos relevés et les messages que vous recevez. Vos indices et progrès ne disparaissent pas quand nous nous faisons éjecter — juxtaposez deux indices (le plus petit d'abord) dans la Table des études, ou additionnez deux progrès pour lire le paragraphe obtenu s'il existe."
  };

  const WORLD_LORE = {
    prologue: "Une paix durable s'est enfin installée en Orient. Dans une salle d'archive sumérienne de basse Mésopotamie, une aura légère brille parfois derrière une petite porte que personne n'avait remarquée. La franchir mène vers une dimension instable où les lois physiques hésitent encore. Le Conseil de scientifisme général vous confie la station de recherche : faites prospérer ses quartiers, cartographiez ses étrangetés et tentez de percer l'énigme de l'Anomalie ■131 avant que vos inverseurs de phase ne vous éjectent.",
    prologueShort: "Une paix durable règne en Orient. Derrière une petite porte d'une archive sumérienne de basse Mésopotamie brille une aura instable menant vers une dimension aux lois physiques mouvantes. Le Conseil de scientifisme général vous confie la station de recherche.",
    sssaDesc: "Sumerian Sumer Symbiotic Artifact est un jeu legacy « read & write » de civilisation 4X (eXploration, eXpansion, eXploitation et eXchanges amicaux). Il tient dans un crayon à papier et une gomme : aucun dé, aucun jeton. Vos indices et progrès persistent d'une plongée à l'autre.",
    archiveSumerShort: "Argile, roseaux, roue, cités-états, bronze, base 60 et alphabet : premiers bâtisseurs à avoir relié des savoirs hétérogènes. Leur trop grande spécialisation et leurs voisins Akkadiens les ont fragilisés — mais leur petite porte s'entrouvre encore parfois.",
    archiveSumerFull: "D'origine inconnue et installés sur la terre qui vit naître la sédentarisation, l'élevage et l'agriculture, les Sumériens inventèrent la roue, les grandes cités-états, le travail industriel du bronze, la division du temps en 60 unités et l'alphabet cunéiforme. Sur une plaine surtout riche en argile et en roseaux, le commerce leur ouvrait l'accès à mille matières venues d'ailleurs. Peut-être leur chute vint-elle de spécialisations trop éloignées les unes des autres, d'une bureaucratie alourdie par l'écrit, de l'appauvrissement des sols ou des tensions avec leurs voisins Akkadiens et Amorites. Leurs innovations favorisèrent une assimilation, puis une révolte d'où naquit le premier empire connu sous l'égide d'un seul homme. Et tout au fond d'une de leurs archives, une petite porte s'entrouvre encore parfois.",
    appartementsSubtitle: "Vous pouvez venir vous reposer et réfléchir calmement ici quand vous le voulez.",
    endings: {
      victory_station: "Les douze réserves vibrent enfin à l'unisson et les voyants de l'Assistant Digital passent au vert tendre. La station résiste au bruit parasite de la dimension — une réussite remarquable, même si les anciens Sumériens conservent encore la clé silencieuse de ■131.",
      ejected: "Vos inverseurs de phase s'éteignent un à un dans un soupir d'ambre. Les murs de la station se défont en fine poussière d'argile mésopotamienne et la petite porte se referme derrière vous. Rien ne reste bâti… sauf le carnet encore tiède de votre Assistant Digital, où tous vos indices et progrès vous attendent."
    }
  };

  const DISTRICT_FLAVOR = {
    labo: {
      tagline: "Braises, relais & vents captifs",
      flavor: "C'est ici que l'on apprivoise les premiers sursauts électriques de la dimension, à grand renfort de bobines, de filets à vent et de cafés très serrés."
    },
    jardins: {
      tagline: "Canopées suspendues & gemmes sonores",
      flavor: "Des plates-formes de mousse flottent au-dessus des couveuses. Les botanistes y croisent des algues glissantes et des roches qui fredonnent."
    },
    ateliers: {
      tagline: "Étincelles, optique & diplomatie",
      flavor: "Entre la foire aux étincelles et la taille des lentilles, les équipes reçoivent les voisins curieux autour d'appareils inutilement élégants."
    },
    geo: {
      tagline: "Plateaux volants & bestioles agiles",
      flavor: "On y soulève des pans entiers de relief tout en négociant l'installation de petits crochets sur le dos des cocolithes et des araignées des roches."
    },
    spatioport: {
      tagline: "Portails vers la Terre & micro-flux",
      flavor: "Les caisses d'échantillons repartent vers la serre et le zoo terrestres. En échange arrivent des hybrides, du courrier et quelques idées imprudentes."
    },
    xenologie: {
      tagline: "Spongieux lumineux & café des lignes",
      flavor: "Ici, l'ethnographie se pratique en maillot de bain au bord d'une piscine à vagues ambres, en décryptant les flashs condescendants des mousses."
    },
    academie: {
      tagline: "Rêveries, architectes & tentacules",
      flavor: "À force d'inventer des mythes à la machine à café, la station a fini par attirer des orbes secourables et par comprendre les soupirs du sous-sol."
    },
    extracteur: {
      tagline: "Foreuses, rails & sonar radial",
      flavor: "Au bout du réseau, l'astrolabe sonar écoute dix-neuf poches instables où dorment du minerai ambre, des poèmes d'exonautes et des échos très anciens."
    }
  };

  const CARD_FLAVOR = {
    lab_foyer: {
      tagline: "Le cœur thermique de la station, passé d'une braise têtue à un astre domestiqué.",
      stages: {
        N0: "Une braise orange ronronne dans son socle de bronze, à peine assez chaude pour le thé.",
        N1: "L'anneau du réacteur tourne en sifflant et éclaire les murs d'argile d'une lueur rassurante.",
        N2a: "Une ziggourat énergétique centralise la charge ; chaque matin, la beauté du lieu fait moitié du travail.",
        N2b: "Deux bobines plasma crépitent tandis que des chenilles joueuses s'offrent un tour de trampoline.",
        N3: "Un soleil miniature pivote au cœur d'un astrolabe de laiton, nourrissant tout le laboratoire."
      }
    },
    lab_relais: {
      tagline: "Des pylônes qui se répondent à travers la brume et accordent les portails entre eux.",
      stages: {
        N0: "Deux mâts muets attendent un premier arc électrique pour s'adresser la parole.",
        N1: "Une étincelle bleue saute d'une pointe à l'autre avec un léger picotement d'air neuf.",
        N2a: "Un portail harmonique s'ouvre vers les jardins et laisse passer un parfum d'algue tiède.",
        N2b: "Trois prismes de phase s'alignent sur l'extracteur lointain et éliminent les parasites.",
        N3: "Un mandala de vortex stabilise le réseau jusqu'aux confins de la dimension."
      }
    },
    lab_piege: {
      tagline: "Conçu pour capturer la matière étrange dans les courants d'air — il récolte surtout des surprises.",
      stages: {
        N0: "Trois pales frêles tournent paresseusement dans la brise chargée de spores.",
        N1: "La turbine courbée filtre les bourrasques et trie les poussières scintillantes des vraies pépites.",
        N2: "Un entonnoir de vortex aspire tout ce qui passe, y compris quelques cocolithes amusés."
      }
    },
    jar_flore: {
      tagline: "Des végétaux qui hésitent entre la racine, la goutte et le vol stationnaire.",
      stages: {
        N0: "Une jeune tige dont on devine surtout les contours tremble dans un bac d'eau claire.",
        N1: "Des terrasses de mousse quittent le sol et dérivent lentement à hauteur d'épaule.",
        N2a: "Des plantes grasses liquéfiées suspendent leurs gouttes irisées dans l'air immobile.",
        N2b: "Des orbes de sève translucide reflètent les lampes comme autant de mini-planètes vertes.",
        N3: "Une canopée lumineuse distille des liquides précieux sans jamais toucher la terre."
      }
    },
    jar_couveuse: {
      tagline: "On y croise deux plantes pour voir ce qui s'invite à dîner le lendemain.",
      stages: {
        N0: "Un dôme silencieux conserve au chaud des graines récoltées près des fissures ambres.",
        N1: "Une double hélice végétale attire déjà des mouches rampantes à neuf pattes très curieuses.",
        N2a: "L'alambic couplé aux relais distille des mutagènes aux reflets de vitrail.",
        N2b: "L'essaim pollinisateur bourdonne autour d'hybrides qui fleurissent à retardement.",
        N3: "Une biosphère miniature tient dans une fiole et murmure des promesses d'évolution."
      }
    },
    jar_bosquet: {
      tagline: "Un coin caché où les pierres accordent leur timbre sur la respiration des feuilles.",
      stages: {
        N0: "Trois pierres dressées gardent le silence tant qu'on n'a pas secoué les branches voisines.",
        N1: "Les flèches végétales vibrent et répondent aux sifflements des botanistes par un accord pur.",
        N2: "Un chœur de cinq cristaux résonne avec les racines et porte la diplomatie jusqu'aux tribus."
      }
    },
    ate_foire: {
      tagline: "La place publique où les étincelles servent d'excuse pour rencontrer les voisins.",
      stages: {
        N0: "Une simple lanterne crépite au bord du campement et attire les regards prudents.",
        N1: "Des arches d'étincelles transforment chaque démonstration énergétique en fête de quartier.",
        N2a: "Deux anneaux diplomatiques accueillent les émissaires venus partager le bosquet secret.",
        N2b: "Les pèlerins goûtent la première cuvée pétillante de Jean-Claude à l'ombre du portail.",
        N3: "Une couronne de lumière consacre l'ambassade où l'on échange mini-mondes et amitiés."
      }
    },
    ate_astro: {
      tagline: "Là où l'on calcule des formules plus ou moins efficaces avant d'envoyer des exonautes dehors.",
      stages: {
        N0: "Un compas d'ardoise trace des orbites approximatives sur une tablette poussiéreuse.",
        N1: "La sphère armillaire tourne à rebours et forme des médiums un peu rêveurs mais brillants.",
        N2: "Des polyèdres laser emboîtés simplifient toute la logistique et réduisent chaque chantier."
      }
    },
    ate_cristal: {
      tagline: "Un établi de haute précision pour dresser les gemmes têtues et affiner les faisceaux.",
      stages: {
        N0: "Un prisme nu atteste qu'il va falloir des outils moléculaires beaucoup plus patients.",
        N1: "Un diviseur de faisceau redresse enfin le cristal et redouble l'éclat des ateliers.",
        N2: "La lentille taillée concentre tout ce qu'on lui montre avec une limpidité vertigineuse.",
        N3: "Un prisme-étoile stabilisé par quatre gemmes en carré dompte la densité de la matière."
      }
    },
    geo_tiges: {
      tagline: "Des pieux acoustiques capables de modeler le paysage et d'éveiller les diphonies du roc.",
      stages: {
        N0: "Le sol se fissure doucement sous les premières mesures de terrain des géobiologistes.",
        N1: "Les tiges plantées transforment les dunes en terrasses tandis que la pierre se met à chanter.",
        N2a: "Des plateaux entiers flottent à mi-hauteur pour accueillir de nouveaux laboratoires.",
        N2b: "Un pont en arche traverse le canyon, surveillé par de curieuses traces ambres au sol.",
        N3: "Une canopée aérienne de filets relie les crêtes au-dessus des chemins fuyants."
      }
    },
    geo_faune: {
      tagline: "Apprivoiser, équiper et surtout ne jamais vexer une abeille câline.",
      stages: {
        N0: "Un cocon tiède frémit au creux d'un plateau ; quelque chose dedans veut déjà jouer.",
        N1: "Les petites bêtes bondissent autour des bottes et adoptent volontiers nos outils légers.",
        N2a: "Des abeilles affectueuses escortent les chercheurs qui n'osent pas refuser un câlin.",
        N2b: "Les araignées de roche, munies de petits ionisateurs, sautent les gouffres avec grâce.",
        N3: "Une faune équipée de sangles et de capteurs devient le meilleur atout de l'expédition."
      }
    },
    geo_tribus: {
      tagline: "Des buissons qui parlent bas, des plantes qui marchent et des amitiés au fil du mycélium.",
      stages: {
        N0: "Des fourrés immobiles échangent déjà mille potins souterrains par leurs racines.",
        N1: "Le réseau mycélien s'éclaire et traduit pour nous l'humour très sec des tribus fixes.",
        N2: "Les plantes mobiles apprécient les caresses autant qu'une bonne averse de lumière.",
        N3: "Une forêt chantante migre lentement en portant ses gemmes sonores à travers les collines."
      }
    },
    spa_serre: {
      tagline: "Un trait d'union vitré entre nos découvertes végétales et les biologistes restés sur Terre.",
      stages: {
        N0: "Une caisse climatisée attend son premier envoi d'algues glissantes et de spores calmes.",
        N1: "Le dôme terrestre prospère et nous renvoie de nouvelles variétés adaptées à la station.",
        N2: "Un faisceau de pollen traverse le portail et multiplie nos récoltes de savoir."
      }
    },
    spa_zoo: {
      tagline: "Un terrarium fraternel où les bêtes jouent des deux côtés du miroir dimensionnel.",
      stages: {
        N0: "Une bulle de transport contient un écosystème miniature aussi vif qu'inattendu.",
        N1: "La Terre ouvre son zoo et échange ses notes de jeu contre nos spécimens les plus vifs.",
        N2: "Des lignées hybrides reviennent en douceur, chargées d'échantillons et d'artefacts."
      }
    },
    spa_marche: {
      tagline: "Le comptoir où les micro-échanges finissent par dupliquer la matière étrange.",
      stages: {
        N0: "Quelques étals bricolés troquent fioles de sable vitrifié et curiosités de surface.",
        N1: "Deux guichets adossés au portail accueillent les voisins encapuchonnés avec régularité.",
        N2: "Un duplicateur de micro-fluides fait clignoter la balance commerciale en notre faveur."
      }
    },
    xen_spongieux: {
      tagline: "Des mousses bioluminescentes au verbe haut qui parlent déjà de conquête spatiale.",
      stages: {
        N0: "De petites mousses silencieuses clignotent doucement entre deux dalles humides.",
        N1: "Leurs flashs suivent un code précis que nos panneaux photovoltaïques savent enfin imiter.",
        N2: "Le Très Haut Conseil des mousses couronne ses dignitaires et optimise nos réserves.",
        N3: "Une flottille spongieuse s'apprête à franchir les grandes ceintures au-delà de l'horizon."
      }
    },
    xen_entites: {
      tagline: "Des consciences courtoises, un peu pressées de nous offrir des trésors pour retrouver leur calme.",
      stages: {
        N0: "Des orbes discrets dérivent en bordure du camp sans jamais interrompre nos réunions.",
        N1: "Des sages auréolés acceptent nos questions et déposent parfois de la matière étrange.",
        N2: "Les marchands encapuchonnés ouvrent un véritable pôle d'échange culturel et scientifique."
      }
    },
    xen_biblio: {
      tagline: "Le bar « Aux lignes ambres rayonnantes », sa piscine à vagues et ses archives de cristal.",
      stages: {
        N0: "Trois tabourets près d'un néon ambre suffisent aux ethnographes pour nouer des confidences.",
        N1: "La piscine xénographique ondule à chaque sursaut d'ambre, au grand plaisir des baigneurs.",
        N2: "Sous l'eau calme repose une grande archive de cristal où sont consignés tous les récits."
      }
    },
    aca_culte: {
      tagline: "Quand les rêveries de la machine à café prennent une tournure étrangement opérationnelle.",
      stages: {
        N0: "Des nuages d'hypothèses dérivent au-dessus des tasses fumantes entre deux quarts de nuit.",
        N1: "Des cercles de résonance donnent corps aux récits les plus fous lors des veillées.",
        N2: "Un sceau d'incantation sumérien vibre en chœur et fait jaillir la matière du sol."
      }
    },
    aca_guilde: {
      tagline: "Les géomètres chargés d'accorder la pierre, les sous-sols et les trajectoires dimensionnelles.",
      stages: {
        N0: "Un compas de cuivre dessine des plans que le terrain accepte une fois sur deux.",
        N1: "Une pyramide flottante aligne nos fouilles et nous apprend à soulever l'essentiel.",
        N2: "Une constellation d'architectes coordonne les lignes Z-bosons avec une précision sereine."
      }
    },
    aca_root: {
      tagline: "Là où le sous-sol s'exprime en tentacules, en orbes serviables et en racines anciennes.",
      stages: {
        N0: "La strate tremble doucement chaque fois qu'un nouveau bâtiment effleure le sol.",
        N1: "Des tentacules curieux sortent en brandissant des orbes qui cherchent sincèrement à aider.",
        N2: "Chorégraphiés avec soin, ils éjectent des gerbes régulières de matière étrange.",
        N3: "Le monolithe racine s'éveille entièrement et veille en silence sur les fondations."
      }
    },
    ext_turbine: {
      tagline: "Une foreuse sur rail qui suit les nappes d'ambre et rentabilise chaque site stabilisé.",
      stages: {
        N0: "La tête de forage mord timidement dans la croûte iridescente des trois vallées.",
        N1: "Le rotor cyan soulève des nappes énergétiques et cartographie les veines cachées.",
        N2: "La navette glisse sur son rail et cueille une unité par site stabilisé traversé.",
        N3: "Un cœur pulsant alimente toute l'extraction sans déranger les vers de roche."
      }
    },
    ext_sonde: {
      tagline: "Des oreilles longues tournées vers l'astrolabe de dix-neuf poches.",
      stages: {
        N0: "Une parabole modeste capte déjà les échos les plus proches du sous-sol.",
        N1: "Un orbe en lévitation double la portée et révèle des cavités insoupçonnées.",
        N2: "Deux émetteurs sonar croisent leurs ondes pour trianguler les artefacts enfouis."
      }
    }
  };

  const DEV_FLAVOR = {
    irr_1: { name: "Aqueducs de Rosée",     flavor: "Des rigoles suspendues récupèrent l'humidité des plantes grasses." },
    irr_2: { name: "Canopée de Filets",     flavor: "De grands filets légers agrandissent la station à la cime des arbres." },
    irr_3: { name: "Harmonie des Flux",     flavor: "Les tribus voisines partagent leurs canaux en échange de notre musique." },
    mat_1: { name: "Creuset d'Ambre",       flavor: "On y fond la poussière ambre en réservoirs étanches et brillants." },
    mat_2: { name: "Prisme Moléculaire",    flavor: "L'optique fine organise nos ateliers sans perdre une miette de matière." },
    mat_3: { name: "Ancre Stratigraphique", flavor: "Un artefact scellé stabilise la roche autour de nos nouvelles cuves." },
    sym_1: { name: "Troupeaux Sympathiques",flavor: "Les bestioles apprivoisées guident les convois entre les plateaux." },
    sym_2: { name: "Code Bioluminescent",   flavor: "Nos lampes conversent enfin à égalité avec les mousses spongieuses." },
    sym_3: { name: "Accord du Mycélium",    flavor: "L'artefact résonne dans les racines et verrouille la station dans le réel." }
  };

  const LINK_FLAVOR = {
    labo_relay:     { name: "Relais Horticole",    flavor: "Les pylônes du Labo chauffent et stimulent la Couveuse Xéno." },
    labo_phase:     { name: "Phase Sonar",         flavor: "Le signal du Labo affine la portée profonde de la Sonde Sonar." },
    geo_routes:     { name: "Routes d'Ambre",      flavor: "Les plateaux aménagés ouvrent le grand Marché du Spatioport." },
    bio_earth:      { name: "Pont Botanique",      flavor: "La Flore Flottante alimente en continu la Serre Terrestre." },
    xeno_interface: { name: "Dialogue Luminescent",flavor: "Les Spongieux inspirent les rites de l'Académie Mythologique." },
    root_tentacles: { name: "Chœur des Racines",   flavor: "L'Incantation Root guide les veines forées par la Turbine." }
  };

  // All authentic clues from sssa.pdf Page 3 (exact leading words preserved for audits)
  const CLUES = {
    2:  "sites de minerai ambre",
    3:  "abeilles câlines",
    4:  "Recherches en optique",
    5:  "sites vibratoires des gemmes",
    6:  "ornitho-pisteur",
    7:  "portail audio",
    8:  "science animale",
    11: "ornithoptères montés",
    12: "recherche focalisation",
    13: "liquéfaction",
    14: "chemin fuyant des collines",
    15: "flaque suspendue",
    16: "ver à trampoline joueur",
    17: "bêtes sympathiques",
    18: "organisations des flux",
    20: "comique affectueux",
    21: "densité variable",
    22: "apprivoiser et équiper",
    23: "matériaux expérimentables",
    24: "son de promenade",
    25: "musique du bosquet",
    26: "plateaux chantants",
    27: "ambre des vallées",
    28: "musique des gemmes",
    29: "plantes grasses",
    32: "compagnon",
    34: "minéraux récupérables",
    35: "micro-fluides",
    36: "lignes agrippantes",
    37: "araignée sauteuse à coordonner",
    38: "extraction de jus",
    41: "site ambre des routes",
    44: "cristal détourné",
    45: "un siège sur ver de roche",
    47: "taille de cristal",
    48: "combinaisons de frottements",
    49: "recettes de flux",
    50: "recherche conduction",
    51: "nouveaux matériaux synthétiques",
    52: "café des lignes",
    53: "inspection des flux biologiques",
    57: "traces explosives",
    58: "roches diphoniques",
    59: "ingrédient chimique",
    61: "course à la glue translucide",
    64: "mobilis à caresse",
    65: "résonateur",
    66: "migrations vibrantes",
    68: "voir les tentacules sub-terrestres",
    69: "forces internes des fluides à particules",
    74: "piscine xénographique à vague",
    75: "cocolithe volant",
    77: "affichage transversal",
    80: "matières originales",
    81: "curieux bondissant",
    84: "cocolithe à crochets contents",
    86: "taches aspirantes",
    87: "araignée creuseuse",
    89: "recherche matière transparente",
    90: "poussière scintillante musicale",
    91: "équipons-les",
    93: "goutte orientable",
    96: "animaux sensitifs",
    97: "équipement anatomique",
    98: "traces fugaces"
  };

  // All authentic progress entries from sssa.pdf Page 4
  const PROGRESS = {
    9:   "objet complexe / outils",
    10:  "alliage",
    30:  "huile lumineuse",
    33:  "minerais divers",
    46:  "savoir",
    62:  "animaux apprivoisés",
    73:  "végétal",
    95:  "piste ambre",
    101: "Lentille cristalline",
    129: "bestiole",
    170: "plein de cristaux",
    177: "animaux appareillés",
    189: "chimie avancée",
    208: "espèce nommée",
    243: "lignes de chant"
  };

  // Complete enriched Lore paragraphs (all 109 authentic IDs from sssa.pdf Page 4)
  // NOTE: Never write "indice <N>" or "progrès <N>" unless that reward is declared in metadata!
  const LORE = {
    2:   { text: "Certains sols changent parfois de couleur après la brume du matin. Vous comparez leurs carottes et vos analyses confirment qu'il s'agit d'une concentration de minerai ambre qui remonte lentement depuis le sous-sol vers la surface. Nous devrions pouvoir en récolter avant que la prochaine onde ne la disperse. Gagnez l'indice 2 « sites de minerai ambre ».", clue: 2 },
    4:   { text: "Nos verres grossissants s'essoufflent devant les éclats de cette dimension : la lumière y plie en oblique et nos lampes semblent hésiter entre deux teintes. Nous avons besoin d'en savoir plus sur les propriétés visuelles des matériaux avant de tailler quoi que ce soit de sérieux. Gagnez l'indice 4 « Recherches en optique ».", clue: 4 },
    5:   { text: "Nous savons désormais que tous les sites où les vibrations se concentrent en musique contiennent des cristaux de son. Ces derniers ne dorment jamais tout à fait : ils sont transportés par des migrations végétales désormais repérables à l'oreille nue. Gagnez l'indice 5 « sites vibratoires des gemmes ».", clue: 5 },
    9:   { text: "Vous tournez la pièce entre vos doigts à la lumière de la lampe : sa géométrie surprenante défie nos équerres et s'emboîte avec une douceur suspecte. C'est un objet vraiment complexe, qui ouvre autant de questions que de visages de boulons. Notez le progrès 9.", progress: 9 },
    10:  { text: "Vous avez combiné de la chimie patiente avec des minéraux encore tièdes. L'expérimentation des nouveaux matériaux de synthèse vous a conduit à la découverte d'un alliage remarquable et encore indescriptible avec notre vocabulaire — léger comme l'argile sèche, tenace comme le bronze d'Ur. Notez le progrès 10 « alliage ».", progress: 10 },
    17:  { text: "Plusieurs bêtes locales s'arrêtent près du chantier pour observer nos gestes, pencher la tête et tapoter nos caisses du bout de la patte. Elles semblent franchement joueuses : peut-être qu'au lieu de noter leurs empreintes, on pourrait essayer de les apprivoiser ? Gagnez l'indice 17 « bêtes sympathiques ».", clue: 17 },
    22:  { text: "Plusieurs bestioles cohabitent désormais très bien avec nous et se révèlent capables de choses remarquables. Leur adresse naturelle est tout à fait exploitable, pour peu que nous trouvions quels appareils peuvent en tirer le meilleur profit sans froisser leur fierté. Gagnez l'indice 22 « apprivoiser et équiper ».", clue: 22 },
    23:  { text: "À la vue des premiers échantillons posés sur l'établi, tout le laboratoire oublie la pause déjeuner. Vous lancez un programme officiel de recherche sur l'expérimentation de la matière : c'est tout simplement trop tentant pour être raisonnable. Gagnez l'indice 23 « matériaux expérimentables ».", clue: 23 },
    28:  { text: "En superposant les enregistrements des dernières semaines, le point commun saute aux yeux : partout où résonne cette musique reconnaissable, des plantes et des gemmes se réunissent volontairement et accordent leur cadence comme un petit orchestre discret. Gagnez l'indice 28 « musique des gemmes ».", clue: 28 },
    29:  { text: "Certaines plantes de la serre entretiennent un rapport très particulier à la liquidité et au gras : frottées entre deux doigts, leurs feuilles laissent perler un fil huileux qui brille faiblement dans la pénombre et semble résister au froid. Gagnez l'indice 29 « plantes grasses ».", clue: 29 },
    30:  { text: "La fiole décantée illumine tout l'établi d'une clarté douce et tenace. Une huile qui brille autant vous empêche littéralement d'en détourner le regard, et chacun invente un prétexte pour passer devant la vitrine. Notez le progrès 30 « huile lumineuse ».", progress: 30 },
    33:  { text: "Les bennes reviennent pleines de veines ocre, bleues et cuivrées que personne ne sait encore toutes nommer. Nous avons pu récupérer beaucoup de minerai, très bien — l'entrepôt sonne déjà comme une véritable carrière mésopotamienne. Notez le progrès 33 « minerais divers ».", progress: 33 },
    46:  { text: "Les carnets s'épaississent d'observations croisées et les schémas finissent par se répondre. Nous en comprenons un peu plus chaque aube. Vous êtes donc content d'en savoir un peu plus chaque aube — c'est un luxe rare dans une dimension instable. Notez le progrès 46 « savoir ».", progress: 46 },
    49:  { text: "Vous avez développé une véritable spécialité en flux, dirait-on. Une envie irrépressible vous pousse désormais à imaginer des montages à différents états pour des expériences futures, que vous consignez soigneusement dans un grimoire épais taché de café. Gagnez l'indice 49 « recettes de flux ».", clue: 49 },
    54:  { text: "Quand nous confions des couples d'animaux aux populations locales, elles nous remettent en retour des fioles de sable vitrifié contenant des mini-mondes en graine, peuplés d'animalcules et de minuscules fougères. Nous sommes presque sûrs que cela veut dire quelque chose d'important pour eux." },
    60:  { text: "Nous installons une base très large mais légère, tissée de filets qui se déposent directement sur la cime des arbres : idéal pour étudier les petites bestioles abritées en hauteur. D'ici nous distinguons tout un chemin fuyant qui longe les collines et se résorbe cycliquement. Gagnez l'indice 14 « chemin fuyant des collines ».", clue: 14 },
    62:  { text: "Vous passez une bonne partie de l'après-midi à jouer avec les animaux nouvellement apprivoisés, entre courses de cailloux et siestes au soleil ambre. Hihi. Le rapport scientifique se limitera prudemment à trois lignes enthousiastes. Notez le progrès 62 « animaux apprivoisés ».", progress: 62 },
    67:  { text: "L'instructeur résume la leçon avec un sérieux imperturbable : le plus important est de serrer les genoux de façon souple et ferme simultanément. Une fois montés sur les ornithoptères, nous pouvons enfin décoller au-dessus des vents chauds sans froisser leurs plumes. Gagnez l'indice 11 « ornithoptères montés ».", clue: 11 },
    73:  { text: "Vous découvrez une bien belle plante, si fine et translucide que l'on ne distingue que ses contours tremblants contre la paroi. Même l'Assistant Digital se tait un instant pour admirer la silhouette. Notez le progrès 73 « végétal ».", progress: 73 },
    78:  { text: "Au détour d'un vallon encore brumeux, nous trouvons quelques plantes grasses entièrement liquéfiées en une flaque suspendue à hauteur de poitrine, immobile malgré la brise qui fait frissonner l'herbe tout autour. Gagnez l'indice 15 « flaque suspendue ».", clue: 15 },
    82:  { text: "Passés au crible de nos objets compliqués, les sous-ensembles des plantes liquéfieuses révèlent des propriétés extraordinaires : stables à température ambiante, réactifs à la moindre chanson fredonnée près du bocal. Gagnez l'indice 59 « ingrédient chimique ».", clue: 59 },
    83:  { text: "En dirigeant la liquéfaction à travers un matériau synthétique qui démagnétise ses énergies en trois paliers successifs, nous parvenons à produire toutes sortes de liquides clairs et parfaitement dosés. Gagnez l'indice 38 « extraction de jus ».", clue: 38 },
    85:  { text: "« Et si on s'imaginait des trucs étranges qui donnent une logique à tout ce qu'il y a ici ? » Les discussions autour de la machine à café deviennent de véritables espaces de rêveries collectives — et le pire, c'est que certaines hypothèses tiennent étonnamment bien la route." },
    88:  { text: "Toutes les voix réunies lors de la dernière assemblée provoquent une irruption de matière à retardement au milieu de la cour. Ça se prend volontiers : les membres les plus bavards de la station sont aussitôt partis collecter les rejets de matière étrange." },
    91:  { text: "Nos compagnons animaux sont dotés de facultés impressionnantes. Nous devrions les équiper pour amplifier leurs qualités respectives plutôt que d'inventer des machines lourdes. Quelques chercheurs planchent déjà sur un harnais générique transversal. Gagnez l'indice 91 « équipons-les ».", clue: 91 },
    94:  { text: "La turbine améliorée génère des nappes énergétiques d'une efficacité remarquable : lorsqu'elle se concentre en matière, le repérage des roches devient limpide. L'extracteur s'est soudain mis à clignoter près de grandes taches ambres, aux abords des trois vallées. Gagnez l'indice 27 « ambre des vallées ».", clue: 27 },
    95:  { text: "Les animaux réagissent fortement aux lignes tracées dans le paysage dès qu'on les y expose. Parmi toutes les teintes observées, ce sont incontestablement les lignes ambres qui captivent le plus leur attention. Notez le progrès 95 « piste ambre ».", progress: 95 },
    98:  { text: "Vous avez remarqué à plusieurs reprises que certaines lignes se forment discrètement dans le paysage, scintillent quelques heures, puis s'estompent sans laisser d'empreinte. Elles doivent forcément partager une origine commune. Gagnez l'indice 98 « traces fugaces ».", clue: 98 },
    99:  { text: "Le médium a croisé un animal sauvage qui l'a accompagné sur une bonne partie du sentier. À chaque pause, la bête faisait plusieurs bonds vifs en arrière avant de revenir renifler sa sacoche — sauvage, certes, mais irrésistiblement curieuse. Gagnez l'indice 81 « curieux bondissant ».", clue: 81 },
    100: { text: "Nous avons croisé deux végétaux ensemble et planté le résultat au bord du bac. Cela a aussitôt attiré des mouches rampantes à 9 pattes — ça va partout ces trucs-là ! Certains mutagènes ouvrent de vraies perspectives de recherche. Notez le progrès 46 « savoir » et le progrès 129 « bestiole ».", progressList: [46, 129] },
    101: { text: "On voit vachement bien à travers, hé : tout y est concentré, net et limpide jusqu'à l'horizon. Le bruit a couru dans la station et tout le monde veut désormais une de ces lentilles dans sa poche. Notez le progrès 101 « Lentille cristalline ».", progress: 101 },
    102: { text: "Lancer des étincelles dans tous les sens sert surtout à épater les voisins avec nos techniques énergétiques. S'ils le souhaitent, nous en distribuons volontiers quelques poignées : rien de tel pour rester en excellents termes avec les autochtones." },
    108: { text: "Depuis que vous avez compris que leurs organes mystérieux sont en fait des yeux, vous observez ce que fixent vos amis animaux. Ils surveillent le sol quand il vire à l'ambre et semble bouillonner en lignes : ils paraissent alors inquiets et reculent d'un pas. Gagnez l'indice 96 « animaux sensitifs ».", clue: 96 },
    112: { text: "En rapprochant deux bestioles, elles ont fusionné en un hybride paisible qui, chaque fois qu'on l'isole, défèque de petites fleurs attirant des gouttes animales très efficaces pour la pollinisation. L'étude des croisements devient une nouvelle discipline éthologique. Notez le progrès 46 « savoir ».", progress: 46 },
    114: { text: "Nous peinons à discuter avec ces entités-vies : elles vivent à un autre rythme et échangent peu avec le reste du biome. Pourtant elles nous comprennent, c'est certain. À force de patience, elles finissent par nous offrir des matières étranges — sans doute une façon polie de nous faire partir plus vite…" },
    115: { text: "Nous plantons des balises le long des chemins fluorescents qui encerclent la station pour ne plus nous perdre dans ce désert quasi aveugle. Au détour d'un sentier, des suites de taches forment des lignes sombres qui aspirent carrément la lumière. Gagnez l'indice 86 « taches aspirantes ».", clue: 86 },
    118: { text: "Les astrophysiciens mettent au point des formules fondées sur des modèles théoriques plus ou moins efficaces. Ils forment des exonautes et des médiums avec ces formules. Et les exonautes fabriquent des assistants digitaux. C'est comme ça que tient la station." },
    119: { text: "Les végétaux agissent comme des résonateurs dès qu'on les approche de certaines sonorités. Par une manipulation habile des racines et des feuilles, nous pouvons faire remonter divers chants et mélodies endormis dans le bois. Gagnez l'indice 65 « résonateur ».", clue: 65 },
    120: { text: "Nous nous appuyons sur un réacteur à approche centralisée maintenant, beaucoup plus sage et stable. Mais chaque matin, à regarder les brumes se dorer sur la plaine, c'est aussi la beauté des lieux qui fournit l'énergie de la journée." },
    121: { text: "À force d'inventer des histoires autour des tables et d'y croire un peu trop fort, nous avons fini par trouver un moyen étonnamment sérieux de soulever le sol et d'en extraire le principal !" },
    126: { text: "Les ethnographes ont ouvert un bar à la frontière de la station pour bavarder tranquillement avec les autochtones, au milieu de lignes ambres rayonnantes qui offrent une ambiance douce et dynamique. Il s'appelle tout simplement « Aux lignes ambres rayonnantes ». Gagnez l'indice 52 « café des lignes ».", clue: 52 },
    129: { text: "L'animalcule vous fixe un instant, incline sa carapace et se blottit contre votre manche. Il est étrange, c'est indéniable, mais plutôt affectueux on dirait. Notez le progrès 129 « bestiole ».", progress: 129 },
    130: { text: "Nos échanges avec ces plantes restent très décousus — elles sautent d'une saison à l'autre au milieu d'une phrase. Mais elles semblent accepter que nous bâtissions quelques habitations légères dans leurs buissons." },
    131: { text: "Vous appliquez l'huile lumineuse sur la lentille cristalline. Elle diffuse des couleurs inconnues quand la lentille les concentre en un rayon a-chromatique. Le portail du spatioport se referme sans vous éjecter ; les autres passages se résorbent aussitôt à son contact. Vous restez du même côté ! Le sol se met à vibrer plus fort qu'à l'habitude. Un être immense en sort, vous situant environ à l'épaisseur d'un ongle d'orteil à ses côtés. Vous entendez comme un sermon qui semble vouloir vous responsabiliser, puis… vous avez gagné cette campagne ! Voulez-vous la suite ?", victory: true },
    132: { text: "Les lignes Z-bosons sont imprévisibles mais franchement avenantes. En canalisant leurs sub-particules, nous pourrions dialoguer plus finement et voyager régulièrement. Il nous manque seulement de quoi focaliser la diffusion. Gagnez l'indice 12 « recherche focalisation ».", clue: 12 },
    133: { text: "Entre les capteurs mycéliens et les courbes d'ambre en temps réel, on fait franchement des choses dingues ici en termes d'inspection de flux — à tel point que même le service administratif vient admirer les écrans. Gagnez l'indice 53 « inspection des flux biologiques ».", clue: 53 },
    138: { text: "Vous tentez de poser la chose complexe sur une partie anatomiquement compatible de la bestiole, ce qui paraît absurde à première vue. Elle lâche un grognement — c'était plutôt un rire, je crois — et choisit de la garder presque tout le temps. Gagnez l'indice 97 « équipement anatomique ».", clue: 97 },
    140: { text: "Pour faciliter l'irrigation, nous suspendons de larges plaques de paysage dans les airs, libérant ainsi de la place pour nos chercheurs. À chaque décollage, des chants graves s'élèvent doucement depuis les pierres. Gagnez l'indice 26 « plateaux chantants ».", clue: 26 },
    160: { text: "En appuyant sur le truc avec le chose, nous avons décodé les flashouilles des spongiformes bioluminescents. Reliés par signaux photovoltaïques, ils nous parlent longuement de leur grandeur et nous pressent d'améliorer la conduction de l'interface. Gagnez l'indice 50 « recherche conduction ».", clue: 50 },
    170: { text: "Les caisses débordent, les étagères chatoient et les reflets dansent jusqu'au plafond : les cristaux brillent encore, vous en avez plein, c'est du délire ! Notez le progrès 170 « plein de cristaux ».", progress: 170 },
    173: { text: "Nous recueillons une petite coquille volante au cliquetis élégant. Très classe, il faut l'admettre — et quelques entités-vies paraissent ravies à l'idée de pouvoir en attraper beaucoup d'autres. Notez le progrès 129 « bestiole ».", progress: 129 },
    175: { text: "Vous observez longuement les bestioles qui arpentent ces reliefs avec une aisance insultante pour nos chaussures de terrain. Elles connaissent chaque fissure : pourraient-elles nous aider à cartographier la suite ? Gagnez l'indice 8 « science animale ».", clue: 8 },
    177: { text: "Quelques animaux portent désormais toutes sortes d'outils très raffinés, réglés à leur taille et à leur caractère. Ils vérifient même leurs sangles entre eux avant chaque sortie. Notez le progrès 177 « animaux appareillés ».", progress: 177 },
    180: { text: "D'un coup sec, le tuyau a absorbé l'excédent du cristal pour le remettre tout droit : non seulement on voit à travers les gemmes, mais les faisceaux en ressortent accentués. (Note : vous entourez aussi « vitrification », un indice parfaitement inutile.) Gagnez l'indice 47 « taille de cristal ».", clue: 47 },
    182: { text: "Ce canon expédie nos messages aux voisins même très lointains. Même s'ils arrivent un peu en miettes, c'est déjà ça ! Avec une amplification d'attraction, nous pourrions enfin entendre leurs réponses — mais sans doute y a-t-il plus pressé." },
    189: { text: "Quand on y pense, il est tout à fait logique de mêler nos recettes de flux avec des ingrédients chimiques soigneusement distillés. Les éprouvettes se mettent à ronronner d'approbation. Notez le progrès 189 « chimie avancée ».", progress: 189 },
    192: { text: "Nous avons rencontré des plantes qui se déplacent tranquillement d'un versant à l'autre. Nous ignorons toujours si elles penchent plutôt vers l'animal ou le végétal, mais leur feuillage est extrêmement agréable au toucher. Gagnez l'indice 64 « mobilis à caresse ».", clue: 64 },
    201: { text: "Quand nous avons secoué délicatement les feuilles, elles ont lâché une grosse goutte limpide. Puis, dès que nous nous sommes approchés pour la noter, la goutte a changé de sens et nous a contournés avec obstination. Gagnez l'indice 93 « goutte orientable ».", clue: 93 },
    204: { text: "Nous tentons d'imprimer une plante qui ressemble à ce qui pousse à côté du bâtiment. La première ébauche est un peu carrée et glisse entre les pinces, mais l'odeur d'humus neuf est bluffante. Notez le progrès 73 « végétal ».", progress: 73 },
    205: { text: "Le représentant des tribus voisines admire nos plantes et nous remet en échange une bulle renfermant un mini-système biologique avec un animalcule à l'intérieur. Il repart heureux — trop heureux peut-être, difficile à dire. Notez le progrès 129 « bestiole ».", progress: 129 },
    208: { text: "Ils sont au top comme ça : nous nous comprenons à demi-mot et ils apprécient franchement d'être renforcés par nos instruments. Donnez un nom à votre espèce favorite parmi celles rencontrées, et faites une gratouille à l'un de ses individus. Notez le progrès 208.", progress: 208 },
    220: { text: "Dès l'aube, nos plantes fraîchement repiquées laissent échapper un parfum tiède qui attire une bébête rondelette et curieuse jusque sur le rebord de la fenêtre. Notez le progrès 129 « bestiole ».", progress: 129 },
    222: { text: "En concentrant en une poudre fine quelques flux résistants issus des réchauffes de minerai, nous parvenons à solidifier d'autres matières qui s'effritaient jusqu'ici au premier courant d'air. Gagnez l'indice 51 « nouveaux matériaux synthétiques ».", clue: 51 },
    226: { text: "Avec les outils de précision moléculaire développés ici, nous allons enfin pouvoir ajuster nos montages au micron près — et réparer la porte du placard de la cuisine, accessoirement. Notez le progrès 9.", progress: 9 },
    227: { text: "Un canon qui attire les choses vers lui et les amplifie avant de les relâcher dans un halo propre. Simple, direct, efficace — l'exact inverse de l'administration terrestre." },
    228: { text: "La dernière rencontre avec les autochtones fut précieuse. Ils nous conduisent vers un bosquet caché en nous priant de ne pas trop altérer le paysage : là, à l'ombre tiède, les gemmes chantent en polyphonie. Gagnez l'indice 25 « musique du bosquet ».", clue: 25 },
    239: { text: "Le débat fait rage à la cantine : quelle espèce mérite le prix du meilleur compagnon ? Faut-il récompenser l'initiative spontanée ou le nombre record de gadgets accrochés sans protestation ? Gagnez l'indice 32 « compagnon ».", clue: 32 },
    243: { text: "Vous parvenez à suivre de très belles pistes de sonorités végétales cristallines qui serpentent entre les vallons. De temps en temps, sans même y penser, vous en sifflotez les mélodies pendant vos relevés. Notez le progrès 243 « lignes de chant ».", progress: 243 },
    248: { text: "Sous la croûte vivent des sortes d'araignées d'une agilité et d'une précision remarquables. Convenablement équipées, elles deviendraient nos meilleures alliées pour explorer le réseau souterrain. Gagnez l'indice 87 « araignée creuseuse ».", clue: 87 },
    249: { text: "La réserve est encore tiède et tout le monde s'accorde à le répéter autour de la table, même si personne n'arrive à décrire son goût exact : le ronhon, c'est bon, prenez-en." },
    255: { text: "Les cocolithes adorent les petits crochets fixés sur leur coquille et leurs ailes — cela renforce visiblement leur affection pour nous. Ils transportent désormais ce que nous voulons, et ce qu'ils veulent aussi, ce qui coïncide souvent. Gagnez l'indice 84 « cocolithe à crochets contents ».", clue: 84 },
    257: { text: "Durant le voyage, nous croisons des chenilles dont les poils creusent proprement la roche dense. Nous pourrions sillonner tout le sous-sol sur le dos d'une créature pareille… si seulement nous avions un siège ! Gagnez l'indice 45 « un siège sur ver de roche ».", clue: 45 },
    259: { text: "Le Très Haut Conseil des mousses daigne enfin répondre à notre curiosité : parmi les sous-êtres végétaux, certaines plantes savent se liquéfier à volonté. Vous le saviez déjà, mais c'est mieux de l'avoir par écrit. Gagnez l'indice 13 « liquéfaction ».", clue: 13 },
    261: { text: "Encore un poème glissé en annexe d'un rapport d'exonaute ! Entre deux strophes plutôt réussies, il note avoir repéré une poussière éparpillée dont la musique scintille dans le noir. Gagnez l'indice 90 « poussière scintillante musicale ».", clue: 90 },
    269: { text: "La première idée de Jean-Claude fut de faire fermenter quelques espèces endémiques pour produire des bulles. Le breuvage de fin de soirée était honnête — même si certaines plantes ont déjà ce goût sans chaudron. Nous ouvrirons sûrement une brasserie ici. Notez le progrès 9.", progress: 9 },
    274: { text: "Des relais bien placés ouvrent toute une série de portails bien pratiques entre les mondes. Lors de leur installation, une musique scintillante changeait selon la position et l'orientation de celui qui l'écoutait. Gagnez l'indice 7 « portail audio ».", clue: 7 },
    280: { text: "« Merci, bien reçu. » La Terre ouvre un zoo dédié à nos découvertes et nous promet de nous apprendre comment s'y comportent les bêtes — à condition que nous pensions à les nourrir avant l'expédition." },
    282: { text: "Avec l'aide de nos voisins bâtisseurs, nous tendons un arc entre nos structures. Le long du pont, une trace ambre a voulu saisir le pied d'un chercheur avant de disparaître. Une métaphore ? Nous devrions les interdire, mais un chercheur qui s'amuse est un bon chercheur. Gagnez l'indice 36 « lignes agrippantes ».", clue: 36 },
    288: { text: "Nous l'avons baptisé exglü parce qu'il laisse dégouliner à intervalles réguliers une glue translucide sur son extérieur. Tout le monde en réclame — il faut simplement accepter de lui courir après. Gagnez l'indice 61 « course à la glue translucide ».", clue: 61 },
    300: { text: "Devant tout ce que nous racontent les entités-vies, il faut dédier un pôle à la conservation de leur culture. La recherche de matières originales les passionne vivement, et nous unissons nos efforts pour les aider. Gagnez l'indice 80 « matières originales ».", clue: 80 },
    303: { text: "Nos compagnons équipés de nos artefacts s'apaisent immédiatement à la vue des traces ambres. En retour, ils nous rapportent sans cesse des terres riches en minéraux encore inconnus. Gagnez l'indice 34 « minéraux récupérables ».", clue: 34 },
    312: { text: "Des sortes d'abeilles de nature très câline veulent souvent se frotter à nous. Absolument personne n'est rassuré sur le moment, mais tous tombent d'accord : il serait très malvenu d'être désagréable avec elles. Gagnez l'indice 3 « abeilles câlines ».", clue: 3 },
    317: { text: "Les tribus des plantes communiquent tranquillement à travers le mycélium souterrain. Après quelques nuits d'écoute patiente, nous saisissons enfin une partie de ce qu'elles se racontent — surtout leurs commentaires sur la météo et sur nos bottes." },
    320: { text: "En plantant ces tiges, nous terraformons n'importe quel paysage à volonté. Avant de les déclencher, nous avons cru entendre des cris : ce n'étaient que des diphonies subtiles s'élevant doucement des roches. Gagnez l'indice 58 « roches diphoniques ».", clue: 58 },
    325: { text: "La machine suit son rail silencieux sans jamais dévier ni se plaindre : à chaque passage, elle cueille fidèlement une unité de ressource par site stabilisé découvert. Un modèle de régularité sumérienne." },
    326: { text: "Dans les cavernes, les araignées des roches tissent et portent la pierre comme nul autre être vivant. Munies de petits ionisateurs d'extrémité pour franchir les failles, quelques spécimens coordonnés feraient des merveilles. Gagnez l'indice 37 « araignée sauteuse à coordonner ».", clue: 37 },
    329: { text: "Entre deux salves de flashs très dignes, elles nous confient atteindre bientôt le niveau technique de la conquête spatiale au-delà des grandes ceintures. Nous préférons ne pas leur demander si nous avons été invités." },
    335: { text: "Les cocolithes volent avec une aisance étonnante et sont beaucoup plus forts qu'ils n'en ont l'air. Si nous fixions de petits crochets à leurs ailes et leur coquille, ils pourraient probablement transporter des charges entières… Gagnez l'indice 75 « cocolithe volant ».", clue: 75 },
    350: { text: "Nos infrastructures attirent des tentacules souterrains capables d'éjecter beaucoup de matière étrange s'ils sont bien guidés. Pour anticiper leurs sorties, il nous faudrait observer le sous-sol à travers des surfaces transparentes. Gagnez l'indice 68 « voir les tentacules sub-terrestres ».", clue: 68 },
    377: { text: "La serre exotique installée sur Terre est efficace et tout y pousse avec entrain. Nous entretenons les semis à distance ; en échange, les gérants terrestres nous renvoient des échantillons de leurs nouveaux développements." },
    379: { text: "Nos projets d'avant-poste sont freinés par des éruptions imprévisibles. En équipant de bons émetteurs les ornithoptères qui planent au-dessus des panaches, nous pourrons repérer à coup sûr les meilleurs passages. Gagnez l'indice 6 « ornitho-pisteur ».", clue: 6 },
    380: { text: "Tous ces allers-retours donnent une idée brillante aux responsables des portails : en micro-échanges, la matière étrange pourrait se dupliquer presque toute seule. Notre balance logistique sourit déjà. Gagnez l'indice 35 « micro-fluides ».", clue: 35 },
    392: { text: "Pour installer un poste d'observation discret, les ethnographes repèrent les alentours. Ils remarquent soudain des traces qui se rapprochent lentement les unes des autres — et se demandent sérieusement si elles ne seraient pas explosives. Gagnez l'indice 57 « traces explosives ».", clue: 57 },
    393: { text: "Lors du dernier séminaire sur les objets complexes, nos notes convergent : la matière change brusquement d'état selon ses combinaisons de frottement, comme si elle se souvenait du moindre effleurement. Gagnez l'indice 48 « combinaisons de frottements ».", clue: 48 },
    395: { text: "En observant longuement la chambre de dérive, nous constatons que les sub-particules réagissent de façon radicalement différente selon leur proximité ou leur éloignement les unes des autres. Gagnez l'indice 69 « forces internes des fluides à particules ».", clue: 69 },
    398: { text: "Ces chenilles sauteuses accourent dès qu'on leur propose de jouer — avec tout et n'importe quoi. Comme elles bondissent fort et souvent, les brancher sur un trampoline relié à une batterie ferait un moteur remarquable ! Gagnez l'indice 16 « ver à trampoline joueur ».", clue: 16 },
    399: { text: "Les ethnographes ont aménagé une piscine à la frontière de la base pour étudier les tribus voisines — « bien plus efficace en buvant des cocktails avec eux », assurent-ils. Quand l'ambre s'allume, l'eau dessine des remous très amusants. Gagnez l'indice 74 « piscine xénographique à vague ».", clue: 74 },
    425: { text: "En disposant quatre gemmes en carré pour concentrer leurs faisceaux, la tension obtenue stabilise enfin les réactions physiques : nous maîtrisons bien mieux la densité variable de la matière à présent. Gagnez l'indice 21 « densité variable ».", clue: 21 },
    429: { text: "Les relevés croisés au centre géographique ne laissent plus de place au doute : des plantes entières migrent discrètement pendant la nuit en transportant des gemmes logées dans leurs racines. Gagnez l'indice 66 « migrations vibrantes ».", clue: 66 },
    440: { text: "Penché sur le bassin, vous cueillez une algue translucide aux reflets d'huile verte. C'est un bon début, même si elle glisse obstinément entre les doigts comme une savonnette curieuse. Notez le progrès 73 « végétal ».", progress: 73 },
    445: { text: "Bien équipés, nous partons en reconnaissance vers les collines. Nos casques amplifient les sons du dehors et le chant profond des pierres se révèle tout simplement remarquable. Gagnez l'indice 24 « son de promenade ».", clue: 24 },
    446: { text: "Tout le réseau est enfin en phase et bourdonne sans la moindre secousse. Il ne nous manque plus qu'une matière à la fois transparente et conductrice pour supprimer les derniers parasites et frottements. Gagnez l'indice 89 « recherche matière transparente ».", clue: 89 },
    447: { text: "Récolter la matière étrange ici est étonnamment simple tant elle repousse vite : l'organisation des colonies étonne nos biologistes, qui confirment que cette repousse suit une séquence identique à chaque cycle. Gagnez l'indice 18 « organisations des flux ».", clue: 18 },
    451: { text: "Grâce à nos amplificateurs à plantes, nos animaux dénichent tout un tas de gemmes qu'ils détournent ensuite proprement de leurs circuits migratoires habituels pour les déposer devant la porte du labo. Gagnez l'indice 44 « cristal détourné ».", clue: 44 },
    453: { text: "Le zoo sur Terre tourne à merveille : les animaux y grandissent et y inventent des jeux nouveaux. En échange de nos notes sur leur humeur, nous recevons des échantillons de développements hybrides prometteurs." },
    462: { text: "Les mouvements de nos vaisseaux terrestres, souterrains, aériens, photoniques et dimensionnels sont désormais harmonisés. Reste à organiser tous ces flux entre eux : un affichage transversal serait idéal. Gagnez l'indice 77 « affichage transversal ».", clue: 77 },
    469: { text: "Chaque fois que nous bâtissons certains types d'édifices, des tentacules sortent du sol en portant de petits orbes qui cherchent manifestement à nous aider. Si nous arrivons à les fixer, leur coup de main sera précieux." },
    472: { text: "Avec l'aide de quelques bêtes habiles dans les passages escarpés, nous tissons un réseau de circulation praticable. Par endroits, de l'ambre jaillit brusquement avant de durcir comme un pavé doré. Gagnez l'indice 41 « site ambre des routes ».", clue: 41 },
    491: { text: "Les mousses spongieuses se comportent clairement comme si elles régnaient au-dessus des autres et dévalorisent parfois un peu les petites mousses. Dès qu'elles se réunissent, elles échangent dans un langage bioluminescent d'une distinction redoutable." }
  };

  // All 71 verbatim Study Table combinations from sssa.pdf Page 3
  const STUDY_TABLE = {
    "234": 33,  "320": 98,  "364": 17,  "381": 17,  "447": 101, "544": 170, "645": 91,
    "675": 91,  "687": 91,  "724": 28,  "725": 28,  "817": 62,  "1116": 22, "1137": 22,
    "1184": 22, "1268": 4,  "1277": 4,  "1289": 4,  "1315": 29, "1361": 29, "1393": 29,
    "1427": 2,  "1441": 2,  "1474": 2,  "1561": 29, "1593": 29, "1637": 22, "1684": 22,
    "1835": 49, "1853": 49, "1869": 49, "2064": 17, "2081": 17, "2148": 23, "2150": 23,
    "2180": 23, "2232": 208,"2351": 10, "2425": 28, "2666": 5,  "2741": 2,  "2774": 2,
    "2865": 243,"2938": 30, "3553": 49, "3569": 49, "3652": 98, "3657": 98, "3686": 98,
    "3784": 22, "4174": 2,  "4575": 91, "4587": 91, "4850": 23, "4880": 23, "4959": 189,
    "5080": 23, "5257": 98, "5286": 98, "5369": 49, "5786": 98, "5866": 5,  "6193": 29,
    "6481": 17, "6690": 5,  "6877": 4,  "6889": 4,  "7587": 91, "7789": 4,  "9197": 177,
    "9698": 95
  };

  // All 8 official challenges from sssa.pdf Page 1 (id, label, glyph kept intact)
  const CHALLENGES = [
    { id: "chal_8_diplo",         label: "8 Diplo",                glyph: "diplo",    flavor: "Le bar « Aux lignes ambres rayonnantes » n'a jamais connu une telle affluence." },
    { id: "chal_no_early_diplo",  label: "0 Diplo avant T4",       glyph: "iph",      flavor: "Quatre tours d'introspection silencieuse avant d'aller saluer les voisins." },
    { id: "chal_6_dev",           label: "6 Développements",       glyph: "energy",   flavor: "La station commence à ressembler à un vrai chantier sumérien." },
    { id: "chal_4_nrj_geo",       label: "4 Évolutions NRJ / Géo", glyph: "strati",   flavor: "Des bobines qui crépitent et des plateaux qui flottent : bel équilibre." },
    { id: "chal_score_8",         label: "Score 8+ en 1 tour",     glyph: "artefact", flavor: "Une cascade si généreuse que les entrepôts demandent grâce." },
    { id: "chal_12_tours",        label: "12 Tours ou plus",       glyph: "probe",    flavor: "On finit par se sentir chez soi derrière la petite porte." },
    { id: "chal_all_districts",   label: "Jouer les 8 quartiers",  glyph: "xeno",     flavor: "Aucun recoin de la constellation n'échappe à vos bottes curieuses." },
    { id: "chal_finish_district", label: "Finir 1 quartier (6/6)", glyph: "lore",     flavor: "Six cases cochées : ce quartier mérite sa plaque commémorative en bronze." }
  ];

  global.SSSA_V7_LORE = {
    ASSISTANT_INTRO,
    WORLD_LORE,
    DISTRICT_FLAVOR,
    CARD_FLAVOR,
    DEV_FLAVOR,
    LINK_FLAVOR,
    CLUES,
    PROGRESS,
    LORE,
    STUDY_TABLE,
    CHALLENGES
  };
})(window);
