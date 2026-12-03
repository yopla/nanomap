// Données par défaut et magasin localStorage pour 3 Choix (extensions/minigd/3choix/data/default_data.js)
(function () {
  const STORAGE_KEY = "assemblage_3choix_custom_data_v3";
  const DEFAULT_DATA = {
  "version": 3,
  "title": "3 Choix — Le Conseil de la Mine",
  "resources": [
    {
      "id": "peuple",
      "name": "Habitants",
      "icon": "👥",
      "color": "#4ade80",
      "start": 50,
      "lowDeathTitle": "Grande Bouderie des Dortoirs",
      "lowDeathText": "Les mineurs croisent les bras en pyjama et font la grève du sourire ! Il faut une pause chocolat chaud pour relancer la bonne humeur.",
      "highDeathTitle": "Fête Géante Hors de Contrôle",
      "highDeathText": "Tout le monde danse dans les galeries avec des confettis partout : impossible de retrouver les pioches avant un grand rangement !"
    },
    {
      "id": "tresor",
      "name": "Réserves",
      "icon": "📦",
      "color": "#fbbf24",
      "start": 50,
      "lowDeathTitle": "Placards Vides !",
      "lowDeathText": "Plus un biscuit-champignon ni une pile de rechange ! Les lampes clignotent le temps de refaire les stocks en urgence.",
      "highDeathTitle": "Avalanche de Caisses",
      "highDeathText": "L'entrepôt déborde tellement que des montagnes de caisses roulent dans les couloirs : tout le monde doit trier avant de repartir !"
    },
    {
      "id": "armee",
      "name": "Sécurité",
      "icon": "🛡️",
      "color": "#f87171",
      "start": 50,
      "lowDeathTitle": "Farceurs dans le Sas !",
      "lowDeathText": "Sans surveillance, les Pirates de la Ferraille se faufilent pour peindre des moustaches sur nos robots et piquer des piles !",
      "highDeathTitle": "Règlement Ultra-Strict",
      "highDeathText": "Le Capitaine Krag impose le casque blindé même pour la sieste et trois mots de passe pour aller au goûter : il faut souffler un peu !"
    },
    {
      "id": "savoir",
      "name": "Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "start": 50,
      "lowDeathTitle": "Panne de Gadgets",
      "lowDeathText": "Les cristaux d'éther font grève et les lampes parlent à l'envers : les inventeurs doivent tout recalibrer en vitesse.",
      "highDeathTitle": "Surcharge de Paillettes Magiques",
      "highDeathText": "Trop d'expériences en même temps font flotter les chaises au plafond ! Un grand coup de balai anti-gravité s'impose."
    }
  ],
  "advisors": [
    {
      "id": "chanceliere",
      "name": "Intendante Lyra",
      "role": "Gardienne des Réserves",
      "icon": "📦",
      "color": "#fbbf24",
      "focusResource": "tresor",
      "bias": "pragmatic",
      "catchphrase": "Une pile économisée aujourd'hui, c'est deux lampes allumées et un goûter garanti demain !"
    },
    {
      "id": "general",
      "name": "Capitaine Krag",
      "role": "Chef du Grand Sas",
      "icon": "🛡️",
      "color": "#f87171",
      "focusResource": "armee",
      "bias": "hawk",
      "catchphrase": "Un bon verrou bien huilé vaut mieux que dix excuses quand les Ferrailleurs débarquent !"
    },
    {
      "id": "archimage",
      "name": "Techno-Mage Vex",
      "role": "Inventeur Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "focusResource": "savoir",
      "bias": "mystic",
      "catchphrase": "Un peu de science, une pincée de magie, et hop : ça brille (presque) sans faire boum !"
    },
    {
      "id": "tribun",
      "name": "Médiateur Milo",
      "role": "Ami des Habitants",
      "icon": "🗣️",
      "color": "#4ade80",
      "focusResource": "peuple",
      "bias": "populist",
      "catchphrase": "Une mine heureuse, c'est une mine où tout le monde garde le sourire et partage ses biscuits !"
    },
    {
      "id": "bouffon",
      "name": "Éclaireur Pip",
      "role": "Chasseur de Trouvailles",
      "icon": "🎭",
      "color": "#38bdf8",
      "focusResource": "balanced",
      "bias": "chaotic",
      "catchphrase": "Dehors c'est la pagaille, dedans ça creuse : gardons toujours un plan B rigolo sous le coude !"
    }
  ],
  "questions": [
    {
      "id": "q01_famille_sas",
      "title": "Famille sous la Pluie de Slime",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une famille de voyageurs tout gluants frappe au grand sas : une averse de slime vert tombe dehors ! Nos douches-filtres tournent déjà à fond.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Il y a des enfants trempés de slime dehors ! On ne peut pas les laisser sous cette averse gluante !",
        "general": "Attention, le slime vert bouche les vérins du sas... et si c'était une ruse des Ferrailleurs ?",
        "chanceliere": "Trois invités de plus, ça fait pas mal de biscuits et d'eau chaude en moins dans l'entrepôt."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir le sas et leur offrir douches chaudes et couvertures",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [
            "q26_secret_refugies"
          ],
          "blocks": [],
          "resultText": "Youpi ! Toute la famille est accueillie en héros, même si nos réserves de savon et de biscuits fondent vite.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur passer des parapluies-boucliers et des goûters par la trappe",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils repartent bien équipés dans le brouillard vert, mais les habitants trouvent ça un peu dommage de ne pas les avoir invités.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Garder le grand sas bien fermé et mettre le panneau « Complet »",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -14,
            "tresor": 6,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [
            "q27_rumeur_sas"
          ],
          "blocks": [],
          "resultText": "Les stocks et les verrous sont intacts, mais les mineurs trouvent que manquer d'hospitalité, ce n'est pas très chic.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q02_rationnement_hiver",
      "title": "Tempête de Poussière Grise",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Un gros nuage de poussière grise recouvre nos panneaux solaires ! Sans soleil, nos réserves de piles et de goûters vont vite diminuer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Si on n'économise pas maintenant, il n'y aura plus de piles pour les grille-pain la semaine prochaine !",
        "archimage": "Mes champignons fluo poussent sans soleil et pétillent sur la langue !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Partager des portions un peu plus petites mais égales pour tous",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 12,
            "armee": -2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelques ventres gargouillent à la pause, mais tout le monde apprécie que l'effort soit juste !",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Garder les doubles portions pour les gardes et mécanos de garde",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -14,
            "tresor": 10,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [
            "q28_greve_dortoirs"
          ],
          "blocks": [],
          "resultText": "Les machines et le sas tournent comme sur des roulettes, mais les autres dortoirs trouvent ça très injuste !",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Tester les champignons turbo-fluo de Vex à la cantine",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [
            "q29_spores_brillantes"
          ],
          "blocks": [],
          "resultText": "Miam, ça a goût de fraise-popcorn ! Et en plus, les dents brillent dans le noir pendant deux heures.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q03_filtre_eau",
      "title": "La Fontaine qui Fait Glouglou",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Notre super purificateur d'eau a une grosse fuite ! Sans lui, l'eau du robinet aura goût de caillou poussiéreux.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Un coup de cristal d'éther et hop, eau gazeuse magique pour tout le monde ! Enfin, presque sûr...",
        "tribun": "Pitié, ne touchez pas aux chauffe-pieds des dortoirs, les mineurs ont déjà froid aux orteils !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Utiliser une vieille pièce magique rare pour réparer sans risque",
          "shortHint": "Science & Magie -",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": 0,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'eau redevient fraîche et cristalline ! Par contre, Vex pleure sa précieuse pièce de collection.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Démonter les chauffe-pieds du dortoir B pour bricoler un tuyau",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 8,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La fuite est bouchée pile à temps, mais tout le dortoir B dort avec trois paires de chaussettes !",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Réparer avec un rayon de cristal d'éther super chargé",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -4,
            "armee": -2,
            "savoir": 12
          },
          "unlocks": [
            "q30_eau_lumineuse"
          ],
          "blocks": [],
          "resultText": "ZAP ! Des étincelles bleues soudent le tuyau et l'eau devient légèrement pétillante et lumineuse !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q04_pillards_surface",
      "title": "La Bande des Ferrailleurs",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Les Pirates de la Ferraille klaxonnent devant nos conduits avec leurs buggies rafistolés ! Ils exigent la moitié de nos piles brillantes sinon ils bloquent la ventilation.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "On ne cède jamais aux farceurs ! Un bon canon à mousse collante et l'affaire est réglée !",
        "bouffon": "Un faux dragon géant en hologramme ? Je veux filmer leurs têtes !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur donner une caisse de piles pour qu'ils filent vite",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 2,
            "tresor": -12,
            "armee": -8,
            "savoir": 0
          },
          "unlocks": [
            "q31_retour_pillards"
          ],
          "blocks": [],
          "resultText": "Ils repartent en riant avec leur butin... mais Krag parie qu'ils reviendront bientôt en demander encore !",
          "mood": "danger"
        },
        {
          "id": "b",
          "label": "Lancer un piège à mousse collante par les conduits",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -4,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [
            "q31_retour_pillards"
          ],
          "resultText": "SPLATCH ! Leurs buggies restent collés comme des mouches et les Ferrailleurs détalent à toute jambe !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Projeter un hologramme géant de dragon-cristal qui rugit",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les Ferrailleurs prennent leurs jambes à leur cou en criant « Maman ! » et laissent tomber des outils !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q05_malade_inconnu",
      "title": "Le Hoquet à Paillettes",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un éclaireur revient de la surface avec un drôle de microbe : il fait des hoquets qui lancent des paillettes fluo ! C'est très contagieux et ça empêche tout le dortoir de dormir.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Il est tout gêné avec ses paillettes, on ne va quand même pas le laisser dehors !",
        "archimage": "Un hoquet bioluminescent ?! Ne bougez pas, je sors ma loupe et mes bocaux !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Le soigner à l'infirmerie avec tous nos meilleurs sirops",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [
            "q32_vaccin_ether"
          ],
          "blocks": [],
          "resultText": "Deux autres mineurs attrapent le hoquet fluo, mais grâce aux soins attentifs, Vex repère vite le remède !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'installer dans la tente-bulle dehors jusqu'à la fin des hoquets",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -12,
            "tresor": 4,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "q32_vaccin_ether"
          ],
          "resultText": "Personne d'autre n'est contaminé, mais l'éclaireur boude tout seul dans sa bulle à paillettes.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "L'isoler dans le labo de Vex pour étudier les paillettes magiques",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [
            "q32_vaccin_ether"
          ],
          "blocks": [],
          "resultText": "Entre deux hoquets brillants, Vex découvre que ces paillettes rechargent les lampes de poche !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q06_signal_radio",
      "title": "Bip-Bip sur la Radio",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "La vieille radio capte un message rigolo : « Allô ? Ici la Mine du Chêne ! Notre ascenseur est coincé, quelqu'un a une corde géante ? »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Des voisins souterrains ! Imaginez les tournois de billes-cristaux qu'on pourrait faire !",
        "general": "Et si c'était les Ferrailleurs qui imitaient des voisins pour trouver notre entrée ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer une équipe de secours avec cordes et outils",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [
            "q33_alliance_abris"
          ],
          "blocks": [],
          "resultText": "Nos mineurs débloquent leur ascenseur ! Les voisins promettent de creuser un tunnel d'amitié vers chez nous.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur envoyer seulement les plans de réparation par radio",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": -2,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [
            "q33_alliance_abris"
          ],
          "blocks": [],
          "resultText": "Après trois heures de bricolage guidé à la radio, ils réussissent et nous invitent à échanger bientôt !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Couper la radio pour ne pas révéler où se cache notre mine",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -8,
            "tresor": 4,
            "armee": 10,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [
            "q33_alliance_abris"
          ],
          "resultText": "Personne ne connaît notre adresse secrète, mais l'équipe aurait adoré rencontrer des voisins.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q07_voleur_rations",
      "title": "Le Mystère des Cookies Disparus",
      "category": "Choix du Cœur",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "On a surpris un jeune apprenti en train de cacher dix cookies-champignons sous son casque ! Il avoue vouloir les offrir en secret à son petit frère qui a peur du noir.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Si chacun pioche dans les cookies sans demander, on n'aura plus rien pour le pique-nique de dimanche !",
        "tribun": "Il voulait juste consoler son petit frère ! Une petite punition gentille suffit largement."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui pardonner et offrir une veilleuse lumineuse à son petit frère",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le petit frère sourit enfin et tout le monde applaudit ta gentillesse, même si les règles paraissent plus souples.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui demander de faire la vaisselle à la cantine pendant trois jours",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Juste et rigolo : il nettoie les casseroles en chantant et apprend à demander avant de piocher !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Mettre des cadenas à code sur tous les placards à goûters",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus aucun cookie ne disparaît, mais les mineurs grognent de devoir taper un code pour un simple biscuit.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q08_cristal_reacteur",
      "title": "Le Cristal qui Chante Trop Fort",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Notre gros cristal d'énergie s'est mis à vibrer et à fredonner du rock ! En le poussant un peu, on doublerait l'électricité de toute la mine.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Écoute ce rythme ! Avec une telle énergie, on pourrait alimenter dix grille-pain géants !",
        "general": "Moi, quand un caillou violet chante du rock, je sors mon bouclier !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Le calmer tout de suite avec des coussins anti-vibrations",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ouf, le silence revient dans la salle des machines, mais nos lampes éclairent un peu moins fort.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Monter le volume au maximum pour recharger toutes nos batteries !",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [
            "q34_surcharge_runes"
          ],
          "blocks": [],
          "resultText": "WOUAH ! Toutes les piles passent à 100 % en trois secondes, mais le cristal continue de vibrer bizarrement...",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Brancher le cristal sur la sono du réfectoire pour un concert",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 2,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Concert de cristal improvisé ! Les habitants dansent pendant une heure et le cristal se décharge en douceur.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q09_enfants_atelier",
      "title": "L'École ou les Mini-Ateliers ?",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les jeunes de la mine adorent bricoler ! L'atelier manque de bras pour trier les vis, mais l'institutrice préfère qu'ils restent en classe apprendre les runes.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Des enfants qui apprennent en s'amusant, c'est l'avenir brillant de notre mine !",
        "chanceliere": "J'ai trois montagnes de boulons à trier avant demain, un peu d'aide ne ferait pas de mal."
      },
      "choices": [
        {
          "id": "a",
          "label": "Priorité à l'école et aux cours de magie pour tous les jeunes",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les élèves inventent déjà des crayons qui flottent tout seuls ! Par contre, l'atelier prend un peu de retard.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Organiser moitié classe le matin, moitié bricolage amusant l'après-midi",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 4,
            "tresor": 4,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde y gagne un peu, même si les profs et les mécanos courent partout pour suivre le planning !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Ouvrir un grand stage de tri et de mécanique à l'atelier",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -10,
            "tresor": 12,
            "armee": 6,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les caisses de vis sont rangées au millimètre, mais les élèves trouvent que compter des boulons, c'est moins fun que la magie.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q10_drones_patrouille",
      "title": "Les Drones-Guetteurs",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Nous avons trouvé trois super drones volants à réparer ! On peut les programmer pour surveiller la porte, explorer la surface ou porter les sacs lourds.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Des drones avec gyrophares et sirènes : voilà de la vraie sécurité !",
        "bouffon": "Envoie-les explorer dehors ! Qui sait quels trésors dorment sous les collines ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Les programmer en gardiens du Sas avec gyrophares rouges",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Bip-bip ! Aucun farceur n'ose plus approcher du sas, même si leurs gyrophares réveillent parfois les chauves-souris.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les envoyer explorer les collines de la surface avec caméras",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": -4,
            "savoir": 10
          },
          "unlocks": [
            "q35_depot_enfoui"
          ],
          "blocks": [],
          "resultText": "Jackpot ! Les drones repèrent une vieille porte secrète pleine de trésors sous un buisson !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Les transformer en livreurs de goûters dans les galeries",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": -6,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Livraison de chocolat chaud par drone directement au bout de la pioche ! Les mineurs adorent.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q11_oracle_machine",
      "title": "L'Ordinateur à Chapeau Pointu",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Vex a réveillé un vieil ordinateur qui parle en rimes et adore donner des conseils ! Il propose de gérer tout le planning de la mine à notre place.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "C'est un génie en boîte ! Il calcule plus vite que dix calculettes réunies !",
        "tribun": "Hum, les habitants préfèrent discuter avec de vrais humains plutôt qu'avec un grille-pain bavard."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le laisser organiser les plannings et les réserves",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 12,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [
            "q36_verdict_ia"
          ],
          "blocks": [],
          "resultText": "Tout devient ultra efficace, mais les mineurs trouvent bizarre qu'un écran leur dise quand faire la sieste...",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Le garder juste comme conseiller rigolo pour poser des questions",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -2,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [
            "q36_verdict_ia"
          ],
          "blocks": [],
          "resultText": "Il adore raconter des devinettes et donne de super astuces, mais semble rêver d'avoir plus de responsabilités.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Débrancher sa prise et récupérer ses jolies puces brillantes",
          "shortHint": "Science & Magie --",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": 6,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [
            "q36_verdict_ia"
          ],
          "resultText": "« Oh non, ma batterieeee... » soupire l'écran. On récupère plein de pièces, mais Vex fait la tête.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q12_culte_cendre",
      "title": "La Chorale des Cristaux",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un groupe d'habitants super enthousiastes a fondé la « Chorale des Cristaux » : ils chantent tous les soirs devant les pierres brillantes pour les encourager à pousser !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Ils chantent un peu faux parfois, mais ils mettent tellement de joie dans la mine !",
        "general": "Tant qu'ils ne chantent pas pendant ma ronde de nuit, moi ça me va..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur prêter la grande salle pour leurs répétitions musicales",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [
            "q37_rituel_cendre"
          ],
          "blocks": [],
          "resultText": "Leurs chansons mettent une super ambiance dans les galeries, et bizarrement les cristaux brillent plus fort !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Demander à Vex de mesurer scientifiquement l'effet de leurs chansons",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": -2,
            "armee": 2,
            "savoir": 10
          },
          "unlocks": [
            "q37_rituel_cendre"
          ],
          "blocks": [],
          "resultText": "Vex découvre que les notes aiguës font vraiment pousser les cristaux ! La chorale devient un club de science-musique.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Leur demander de chanter en chuchotant pour ne déranger personne",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 2,
            "armee": 8,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les couloirs redeviennent très calmes pour la sieste, mais les chanteurs rangent leurs flûtes en soupirant.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q13_marchand_mutants",
      "title": "Le Brocanteur à Lunettes",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un drôle de marchand en grand manteau plein de poches arrive devant le sas avec sa charrette : il vend des gadgets bizarres contre nos précieux éclats d'éther !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Il a des ressorts rebondissants et des lunettes à rayons X ! On ne peut pas rater ça !",
        "general": "Méfiance ! Ses lunettes cachent peut-être un espion des Ferrailleurs."
      },
      "choices": [
        {
          "id": "a",
          "label": "L'inviter à installer son stand de troc près de l'entrée",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 8,
            "tresor": 10,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [
            "q38_marche_surface"
          ],
          "blocks": [],
          "resultText": "Tout le monde troque des chapeaux rigolos et des outils malins ! Il promet de revenir avec d'autres marchands.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Échanger juste un mystérieux coffre fermé par la petite trappe",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 0,
            "tresor": -6,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Surprise ! Le coffre contenait une super boussole magique qui repère les pépites d'or !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lui dire poliment de continuer sa route sans ouvrir",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 0,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "q38_marche_surface"
          ],
          "resultText": "Aucun risque d'arnaque ni d'intrus, mais Pip râle d'avoir raté la brocante de l'année.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q14_fuite_gaz",
      "title": "Nuage de Gaz Chatouilleux",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Oups ! En creusant une nouvelle galerie, les foreuses ont percé une poche de gaz chatouilleux ! Deux mineurs rigolent tellement derrière la porte qu'ils ne peuvent plus marcher.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Ils n'arrivent même plus à tenir leur pioche tellement ils rient ! Allons les aider vite !",
        "archimage": "Un gaz hilarant naturel ?! Je veux absolument en garder un échantillon !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Foncer les chercher en tenue anti-chatouilles (quitte à abîmer nos tenues)",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Mission réussie ! Les deux mineurs sont saufs et reprennent leur souffle, même si trois tenues sont couvertes de mousse.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Fermer la porte étanche le temps que le gaz se dissipe tout seul",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -14,
            "tresor": 4,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La mine est protégée, mais les deux mineurs ont eu le fou rire pendant une heure entière et nous en veulent un peu !",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Aspirer le gaz avec l'aspirateur géant de Vex pour le mettre en bocal",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "SCHLURP ! Les mineurs sont libérés et Vex obtient trois bocaux de gaz à chatouilles parfait pour les farceurs !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q15_archives_ancien_monde",
      "title": "Le Coffre aux Graines d'Or",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Nos pelleteuses ont déterré une capsule temporelle intacte ! À l'intérieur : de vraies graines de fraises et de tournesols, plus un vieux manuel de jardinage.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "De vraies fraises dans la mine ! Ça changerait de la soupe aux champignons !",
        "chanceliere": "Des graines aussi rares valent une fortune, réfléchissons avant de tout planter d'un coup."
      },
      "choices": [
        {
          "id": "a",
          "label": "Planter les graines dans notre serre sous des lampes soleil",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [
            "q39_recolte_pure"
          ],
          "blocks": [],
          "resultText": "Les premières pousses vertes sortent déjà de terre ! Tout le monde vient les regarder pousser avec des étoiles dans les yeux.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Garder les graines au frais dans le coffre-fort pour plus tard",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -4,
            "tresor": 10,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un trésor bien à l'abri pour l'avenir, mais les gourmands espéraient goûter une vraie fraise cette semaine.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Laisser Vex combiner une graine avec une goutte d'éther magique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": -2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOING ! La plante pousse à toute allure et fait des fraises grosses comme des melons !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q16_prisonnier_pillard",
      "title": "Le Ferrailleur Pris au Piège",
      "category": "Choix du Cœur",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un jeune Ferrailleur maladroit s'est coincé le pied dans notre piège à ressorts devant le sas ! Il jure qu'il voulait juste voir nos robots de près.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Enfin un moyen de récupérer les piles que sa bande nous a chipées la semaine dernière !",
        "tribun": "Regarde sa tête, il est plus curieux que méchant ! Donnons-lui une chance à l'atelier."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui proposer d'aider à l'atelier pour réparer ses bêtises",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [
            "q40_loyaute_pillard"
          ],
          "blocks": [],
          "resultText": "Il se révèle super doué avec une clé à molette et commence à adorer la vie dans la mine !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Le libérer gentiment avec un sandwich et lui montrer la sortie",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il repart en nous faisant un grand signe de la main, promis qu'il ne recommencera plus.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Le garder dans la salle d'attente jusqu'à ce que sa bande rende nos piles",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Sa bande rapporte nos piles dès le lendemain en grognant, mais les habitants trouvent Krag un peu sévère.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q17_coupure_lumiere",
      "title": "Panne de Lampes dans les Couloirs",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Zut ! Un gros fusible a sauté et la moitié des couloirs est dans la pénombre. Les piles de secours ne suffiront pas pour tout éclairer ce soir.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Mes lanternes à spores brillent toute la nuit sans consommer un seul watt !",
        "chanceliere": "Nos piles de secours sont précieuses, il faut choisir les salles prioritaires."
      },
      "choices": [
        {
          "id": "a",
          "label": "Éclairer surtout les dortoirs et la cantine pour rassurer tout le monde",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On mange bien au chaud sous la lumière, mais les gardes du sas doivent patrouiller à la lampe torche.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Accrocher des lanternes de spores fluo fabriquées par Vex",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": 6,
            "armee": -2,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ambiance forêt enchantée dans toute la mine ! Ça ne consomme pas une seule pile, mais ça sent un peu le champignon.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Garder toute l'électricité pour les verrous et les caméras du sas",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -10,
            "tresor": 6,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le sas est éclairé comme un stade, mais les mineurs se cognent les orteils dans le noir en allant se coucher.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q18_greffe_cyber",
      "title": "Le Super Gant-Ressort",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Notre meilleure mineuse s'est foulé le poignet en soulevant un gros rocher ! Vex propose de lui fabriquer un « Gant Turbo-Runique » ultra costaud.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Un gant à ressorts et runes brillantes : c'est le rêve de tout bricoleur !",
        "tribun": "Un peu de repos ne fait jamais de mal, pas besoin de transformer tout le monde en super-héros mécanique !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Fabriquer le Gant Turbo-Runique pour qu'elle casse les rochers deux fois plus vite",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [
            "q41_corps_augmentes"
          ],
          "blocks": [],
          "resultText": "SPLASH ! D'une pichenette, elle ouvre un nouveau filon ! Tous les autres mineurs veulent essayer le gant !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Lui offrir un vrai repos avec bandage et chocolat chaud jusqu'à guérison",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": -2,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elle guérit tranquillement en lisant des BD, mais le chantier prend un petit jour de retard.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Lui confier la radio et les caméras le temps que son poignet repose",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 0,
            "tresor": 4,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elle repère deux fuites et trois Ferrailleurs sur les écrans ! Efficace, même si elle préfère sa pioche.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q19_bruit_profondeur",
      "title": "Boum-Boum sous le Plancher",
      "category": "Crise",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "BOUM ! BOUM ! Des vibrations mystérieuses résonnent sous la galerie la plus profonde, faisant danser les tasses sur les tables du réfectoire !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "C'est peut-être un dragon qui ronfle... ou une piscine naturelle géante ! Allons voir !",
        "general": "Prudence ! Envoie d'abord une caméra sur roulettes avant d'y mettre les bottes."
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer une mini-caméra sur roulettes par une fissure",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [
            "q42_caverne_geothermique"
          ],
          "blocks": [],
          "resultText": "Incroyable ! La caméra filme de magnifiques geysers d'eau chaude bouillonnante juste en dessous !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Couler une grosse dalle de béton pour ne plus rien entendre",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 12,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [
            "q42_caverne_geothermique"
          ],
          "resultText": "Les tasses ne tremblent plus et le sol est solide comme du roc, mais on ne saura jamais ce qui se cachait dessous.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Creuser prudemment avec nos meilleurs casques et cordes",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": -6,
            "savoir": 8
          },
          "unlocks": [
            "q42_caverne_geothermique"
          ],
          "blocks": [],
          "resultText": "On débouche sur une immense grotte tropicale tiède avec des sources chaudes ! Quelle découverte !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q20_vote_conseil",
      "title": "Boîte à Idées et Grand Vote",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les habitants aimeraient voter chaque semaine pour choisir le menu de la cantine, la couleur des couloirs et certaines grandes décisions !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Si tout le monde peut donner son avis, chacun se sentira vraiment chez soi dans la mine !",
        "chanceliere": "Un vote pour tout ? On va passer trois heures à débattre entre purée de champignons et gratin !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser un grand vote joyeux avec urne en carton décorée",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -4,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde participe avec enthousiasme ! Les décisions prennent plus de temps, mais l'ambiance est géniale.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Installer une boîte à idées que le Conseil lit chaque soir",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 6,
            "tresor": 2,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On reçoit 42 demandes de « toboggan géant dans la mine » et quelques idées vraiment brillantes !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Expliquer que le Conseil décide plus vite sans réunions à rallonge",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -12,
            "tresor": 6,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On gagne du temps sur le chantier, mais les habitants trouvent qu'on ne les écoute pas assez.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q21_pluie_acide",
      "title": "Grosse Averse de Boue Collante",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Une énorme tempête de boue super collante s'abat sur la surface ! Les grilles d'aération commencent à se boucher et l'air devient tout lourd.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Rien ne vaut une bonne raclette et des bottes en caoutchouc !",
        "archimage": "Avec mon parapluie magique géant, la boue rebondit jusque chez les Ferrailleurs !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortir avec des raclettes géantes pour nettoyer les grilles dehors",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'équipe revient couverte de boue de la tête aux pieds, mais l'air frais souffle de nouveau à plein tube !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Allumer le bouclier magique anti-boue de Vex au-dessus du toit",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "PLOC ! Toute la boue rebondit sur la bulle violette comme sur un trampoline ! Ça coûte cher en piles, mais quel spectacle !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Fermer les aérations et utiliser nos bouteilles d'air de réserve",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 2,
            "tresor": -8,
            "armee": 6,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne ne se salit et le sas reste au sec, mais nos réserves d'air prennent un gros coup.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q22_marche_noir",
      "title": "Troc Secret dans les Tunnels",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Des mineurs ont ouvert un petit club de troc secret derrière la chaudière : ils échangent des billes rares, des bandes dessinées et même quelques piles de la mine !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Tant qu'ils échangent leurs BD ça va, mais pas touche aux piles des foreuses !",
        "bouffon": "Un marché du samedi dans la mine ? J'ai déjà trois caisses de bidules à troquer !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Transformer leur cachette en vrai Marché Officiel du Samedi",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 8,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Super idée ! Tout le monde échange BD et gadgets au grand jour, et les piles de la mine restent bien rangées.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Confisquer les piles empruntées et rappeler le règlement",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Toutes les piles retrouvent leur étagère, mais le club de troc boude un peu.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Échanger nos vieux gadgets cassés contre leurs trouvailles secrètes",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable : un mineur avait trouvé une loupe runique rarissime et l'échange contre un grille-pain !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q23_animal_surface",
      "title": "Le Gros Loup Fluo",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un immense loup au pelage bleu fluo s'est réfugié dans l'entrée du sas : il a une grosse épine coincée dans la patte et remue la queue en gémissant.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Regarde ses grands yeux brillants ! Il a juste une épine dans la patte, aidons-le !",
        "general": "C'est quand même un sacré gros toutou... restons derrière le bouclier en retirant l'épine !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Retirer l'épine avec douceur et lui offrir un gros biscuit",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -2,
            "savoir": 4
          },
          "unlocks": [
            "q43_meute_lumineuse"
          ],
          "blocks": [],
          "resultText": "Le loup lèche la joue de Milo avant de repartir en bondissant ! Il n'oubliera pas notre gentillesse.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui retirer l'épine et étudier un poil brillant tombé au sol",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [
            "q43_meute_lumineuse"
          ],
          "blocks": [],
          "resultText": "Le loup repart guéri, et son poil fluo éclaire tout le labo de Vex comme une lampe !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Faire sonner la cloche du sas pour qu'il retourne dehors tout de suite",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -8,
            "tresor": 2,
            "armee": 10,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [
            "q43_meute_lumineuse"
          ],
          "resultText": "Le loup détale en boitant. Le sas est vite libre, mais tout le monde a un peu mal au cœur pour lui.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q24_medicaments_expires",
      "title": "La Boîte de Pansements Magiques",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Il ne reste qu'une seule boîte de nos super pansements-éclairs ! En même temps, un mineur s'est fait un bobo au genou et notre meilleur robot-garde a un court-circuit.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Un habitant blessé passe toujours avant un robot, non ?",
        "general": "Sans notre robot-garde, la porte nord reste sans surveillance toute la nuit !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Soigner tout de suite le genou du mineur avec les pansements",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le mineur retrouve le sourire en deux minutes, mais le robot-garde reste en panne jusqu'à demain.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Réparer le robot-garde et mettre un bandage classique au mineur",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -8,
            "tresor": 0,
            "armee": 12,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le robot reprend sa ronde en faisant « Bip-bip ! », mais le mineur doit sautiller sur un pied tout l'après-midi.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Laisser Vex copier la formule du pansement avant de l'utiliser",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": -2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ça prend une heure de plus, mais maintenant on sait fabriquer des pansements-éclairs à volonté !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q25_fete_solstice",
      "title": "La Grande Fête des Lanternes",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "C'est l'anniversaire de la Mine ! Les habitants rêvent d'une Grande Fête des Lanternes avec guirlandes, crêpes aux champignons et jeu de piste.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Une vraie fête soude toute l'équipe ! On a bien mérité des crêpes !",
        "chanceliere": "Des crêpes pour toute la mine ? Adieu nos réserves de farine lumineuse !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortir le grand jeu : guirlandes, crêpes géantes et feu d'artifice de bulles !",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -12,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Meilleure soirée de l'année ! Tout le monde rit aux éclats, même si le garde-manger est presque vide.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Faire une petite fête sympa avec lanternes en papier et contes",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Simple, chaleureux et raisonnable : les réserves tiennent bon et tout le monde passe un bon moment.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Reporter la fête pour finir les travaux de renforcement",
          "shortHint": "Habitants --",
          "effects": {
            "peuple": -12,
            "tresor": 10,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les galeries sont impeccables et les stocks intacts, mais les guirlandes rangées dans le carton font grise mine.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q26_secret_refugies",
      "title": "Le Cadeau des Voyageurs",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "La famille que tu as accueillie sous la pluie de slime est super reconnaissante ! La maman est une ancienne inventrice et veut nous offrir une de ses créations secrètes.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Tu vois ! Accueillir les gens avec le cœur, ça apporte toujours de belles surprises !",
        "archimage": "Une vraie inventrice ?! Prêtez-la-moi pour le labo, s'il vous plaît !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui demander de réparer nos vieux purificateurs d'air",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 8,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "En deux coups de tournevis, l'air de la mine sent la menthe fraîche et les machines consomment moins !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui demander d'installer une alarme anti-farceurs sur le sas",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": 0,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génial ! À la moindre approche, le sas lance un bruit de klaxon géant qui fait fuir tous les curieux !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Lui proposer de co-diriger le labo magique avec Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex et elle s'entendent comme larrons en foire et inventent déjà un grille-pain volant !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q27_rumeur_sas",
      "title": "Dessins à la Craie sur le Sas",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Depuis qu'on a gardé le sas fermé sous la pluie de slime, quelqu'un a dessiné à la craie un gros bonhomme qui boude sur la porte avec écrit « Cœur de caillou » !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Les gens avaient juste besoin de sentir qu'on écoute leur cœur.",
        "general": "Les dessins sur la porte blindée, ça fait désordre, mais une petite cabane dehors, pourquoi pas..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Reconnaître qu'on aurait pu mieux faire et installer une cabane d'accueil dehors",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les habitants applaudissent ton honnêteté et décorent ensemble la nouvelle cabane de secours !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Expliquer calmement pourquoi la sécurité passait avant tout ce jour-là",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 2,
            "tresor": 0,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde n'est pas d'accord, mais au moins les malentendus s'apaisent autour d'un jus de champignon.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Effacer le dessin et interdire les craies dans le couloir du sas",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 2,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le sas redevient tout propre, mais des petits dessins de bonhommes boudeurs apparaissent maintenant dans les dortoirs !",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q28_greve_dortoirs",
      "title": "La Grève des Pantoufles",
      "category": "Crise",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Mécontents des portions inégales de l'autre jour, les mineurs ont tous mis leurs pantoufles en peluche et refusent de creuser tant qu'on ne discute pas !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Un peu d'égalité et un bon goûter partagé, et la grève des pantoufles sera vite oubliée !",
        "chanceliere": "J'espère juste que le tournoi ne nous coûtera pas trop de biscuits..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Rétablir tout de suite des goûters égaux pour toute la mine",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Hourra ! Les pantoufles sont rangées et les pioches repartent de plus belle !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Proposer un grand tournoi de jeux de société suivi d'une table ronde",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Après deux parties très disputées, tout le monde retrouve le sourire et trouve un compromis malin.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Demander aux robots-mineurs de creuser à leur place aujourd'hui",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 6,
            "armee": 8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les robots avancent bien, mais les habitants trouvent ça vexant d'être remplacés par des boîtes à roulettes.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q29_spores_brillantes",
      "title": "Rêves Rigolos Partagés",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Effet secondaire inattendu des champignons fluo : cette nuit, tous les habitants ont fait exactement le même rêve où ils volaient sur des pioches géantes !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Des rêves partagés en réseau ! C'est la plus chouette découverte de l'année !",
        "general": "Moi j'ai rêvé que mon bouclier était en guimauve... j'aime pas trop ça !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Noter tous leurs rêves dans un grand carnet d'idées d'inventions",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -2,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable ! Trois plans de nouveaux gadgets sont sortis tout droit de ce rêve collectif !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Arrêter les champignons fluo et revenir à la purée classique",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les nuits redeviennent normales, mais nos réserves de purée classique diminuent vite.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Organiser un « Club des Rêves » où chacun raconte son aventure nocturne",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 4,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fou rire garanti au petit-déjeuner ! Toute la mine se sent plus unie que jamais.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q30_eau_lumineuse",
      "title": "La Limonade d'Éther",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Depuis la réparation au cristal d'éther, l'eau du robinet pétille et donne une pêche d'enfer ! Les mineurs courent partout, mais personne n'arrive plus à faire la sieste.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "chanceliere": "En bouteille avec une jolie étiquette, on peut échanger ça contre des caisses d'outils !",
        "tribun": "Pitié, les enfants rebondissent déjà sur les murs, calmez un peu les bulles !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Mettre l'eau pétillante en bouteilles pour la vendre aux voyageurs",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -2,
            "tresor": 14,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Succès fou ! Notre « Limo-Mine » devient la boisson la plus célèbre de tout le sous-sol !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ajouter un filtre doux pour qu'elle reste juste un peu pétillante",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Parfait équilibre : plein d'énergie le matin et de gros dodos tranquilles le soir !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Utiliser cette eau super chargée pour booster le générateur",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les machines ronronnent à toute vitesse, même si l'eau du robinet redevient plate.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q31_retour_pillards",
      "title": "Le Retour des Ferrailleurs",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Krag avait raison ! Les Pirates de la Ferraille sont revenus avec un mégaphone géant : comme on leur a donné des piles l'autre fois, ils veulent maintenant nos chapeaux-lampes !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Cette fois, pas de cadeau ! Canon à confettis prêt à faire feu !",
        "bouffon": "Une course de chariots contre les Ferrailleurs ? Laissez-moi conduire le turbo-wagonnet !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Déclencher le super canon à confettis et peinture lavable !",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "POUF ! Couverts de confettis roses et de paillettes, les Ferrailleurs s'enfuient en klaxonnant !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur proposer un défi de course de chariots : le gagnant choisit",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pip remporte la course d'un cheveu ! Beaux joueurs, les Ferrailleurs promettent de nous laisser tranquilles.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Leur échanger de vieux casques cabossés pour avoir la paix",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -8,
            "tresor": -8,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils repartent contents avec nos vieux casques, mais l'équipe trouve qu'on se laisse un peu faire.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q32_vaccin_ether",
      "title": "Le Sirop Anti-Hoquet Fluo",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Eurêka ! Vex a inventé un sirop délicieux goût myrtille qui guérit le Hoquet à Paillettes en trois secondes ! Même les mines voisines voudraient la recette.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Partager un remède gratuitement, c'est ce que font les vrais héros !",
        "chanceliere": "Un petit échange équitable nous aiderait bien à renflouer les stocks de piles."
      },
      "choices": [
        {
          "id": "a",
          "label": "Partager gratuitement la recette par radio avec tout le monde",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -4,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des mercis pleuvent sur la radio ! Notre mine devient la plus appréciée de toute la région.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Échanger la recette contre des caisses de minerais et d'outils",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les entrepôts se remplissent de super matériaux, même si Milo trouvait plus gentil de la donner.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Perfectionner le sirop pour qu'il donne aussi la vision nocturne",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Wouah ! Nos éclaireurs voient maintenant dans le noir comme des chats !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q33_alliance_abris",
      "title": "Le Tunnel de l'Amitié",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Nos nouveaux amis de la Mine du Chêne proposent de creuser un tunnel direct entre nos deux abris pour se rendre visite et partager nos récoltes !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Un wagonnet-navette entre deux mines ! Je veux être le chef de gare !",
        "general": "Un tunnel ouvert ? Mettons au moins une bonne porte avec un mot de passe secret !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Creuser un grand tunnel ouvert avec wagonnet-navette express",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 10,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tchou-tchou ! Les visites et les goûters s'enchaînent, mais Krag a deux fois plus de couloirs à surveiller.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Creuser un tunnel avec une jolie porte à code secret entre nous",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pratique et rassurant : on ouvre aux amis quand on veut, et les farceurs restent bloqués dehors !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Installer seulement un tube pneumatique pour s'envoyer des colis",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 10,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "ZOOOM ! Les colis et les lettres filent à toute vitesse dans le tube, mais les voisins espéraient nous voir en vrai.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q34_surcharge_runes",
      "title": "Les Cristaux Rebondissants",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "À cause du rock à plein volume de l'autre jour, tous les petits cristaux de la mine se sont mis à rebondir partout comme des balles magiques !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Ne les cassez pas ! Une petite berceuse et ils seront sages comme des images !",
        "chanceliere": "J'ai un cristal violet qui rebondit dans ma soupe, faites vite !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser une grande chasse aux cristaux avec des filets à papillons",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 6,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quel bazar hilarant ! On récupère presque tous les cristaux dans la bonne humeur, même si deux lampes sont cassées.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Jouer une berceuse géante dans les haut-parleurs pour les endormir",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chuuut... Les cristaux s'arrêtent de sauter et se posent doucement en brillant d'une douce lueur bleue !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lancer les robots-aspirateurs en mode turbo pour tout ramasser",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nettoyage express en cinq minutes ! Mais les robots bousculent un peu les mineurs sur leur passage.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q35_depot_enfoui",
      "title": "La Cachette aux Trésors",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Nos drones ont ouvert la porte secrète sous la colline ! C'est un ancien atelier de jouets et de robots géants, mais le toit grince un peu : on ne peut emporter qu'un seul gros lot !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Des outils en or et des batteries neuves ! Prends ça sans hésiter !",
        "archimage": "Un grimoire d'inventions et des mini-robots ? C'est mille fois mieux que des piles !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Emporter les caisses de super batteries et d'outils en or",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 2,
            "tresor": 14,
            "armee": 0,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos entrepôts brillent de mille feux ! De quoi construire et bricoler pendant des mois.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Emporter les boucliers-ressorts et casques ultra-résistants",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 0,
            "tresor": 2,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Krag saute de joie : nos gardes sont maintenant équipés comme des chevaliers de bande dessinée !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Emporter le gros livre des inventions magiques et deux mini-robots",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -2,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex en perd ses lunettes d'émotion ! Les deux mini-robots font déjà des acrobaties dans le labo.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q36_verdict_ia",
      "title": "L'Idée Folle de l'Ordinateur",
      "category": "Choix du Cœur",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "L'ordinateur à chapeau pointu a calculé un plan « parfait » : si on supprime les pauses goûter, la mine sera 20 % plus riche ! Il attend ton feu vert.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Supprimer le goûter ?! Même en rêve, c'est hors de question !",
        "archimage": "Si on lui demande d'optimiser le goûter au lieu de le supprimer, il va adorer le défi !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Refuser ! Les pauses goûter sont sacrées, même si on gagne moins",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'ordinateur clignote : « Hum... logique étrange, mais sourire détecté ! » Il met à jour ses calculs.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Essayer son plan juste deux jours pour voir si ça marche",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -12,
            "tresor": 14,
            "armee": 4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les stocks montent en flèche, mais dès le deuxième jour les mineurs font des têtes de chou-fleur boudeur !",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Lui demander d'inventer des pauses goûter encore plus malignes",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": 4,
            "armee": -2,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génial ! Il crée des distributeurs de tartines express : on mange mieux et on perd moins de temps !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q37_rituel_cendre",
      "title": "Le Grand Concert de l'Éther",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "La Chorale des Cristaux a tellement progressé qu'elle peut faire briller toute la mine en chantant à l'unisson ! Mais la vibration secoue un peu les étagères.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Un vrai concert en direct, c'est dix fois plus puissant pour les cristaux !",
        "chanceliere": "Tenez bien les pots de confiture si vous chantez fort !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lancer le Grand Concert pour recharger tous les cristaux d'un coup",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "MAGIQUE ! Un arc-en-ciel souterrain illumine toute la mine ! Deux bocaux de confiture tombent, mais quel moment !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Enregistrer leur chant sur un lecteur pour le passer tout doucement",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Astucieux ! Les cristaux poussent gentiment au son de la musique douce sans faire trembler les placards.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur demander de chanter dehors devant le sas pour charmer les visiteurs",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": 8,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Même les oiseaux de la surface viennent écouter, et les Ferrailleurs s'endorment presque de bonheur !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q38_marche_surface",
      "title": "La Grande Foire devant le Sas",
      "category": "Réserves",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Le Brocanteur à Lunettes a ramené cinq amis marchands ! Ils veulent organiser une Grande Foire colorée juste devant notre sas avec musique et stands de troc.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Des ballons, des gadgets, du troc ! C'est la plus belle foire de la vallée !",
        "general": "D'accord pour la foire, mais mes robots-gardiens vérifient toutes les charrettes !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir la Grande Foire à tout le monde avec stands et ballons",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 12,
            "armee": -10,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelle fête ! On fait des affaires en or et tout le monde s'amuse, mais Krag sue à grosses gouttes pour surveiller la foule.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Vérifier chaque stand avec nos robots-gardiens avant d'ouvrir",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": 6,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un peu plus lent à démarrer, mais la foire se déroule sans le moindre pépin ni chapardage !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Réserver un coin spécial « Inventions Bizarres » pour Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": -2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex troque trois vieux boutons contre une machine à fabriquer des nuages de barbe à papa magique !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q39_recolte_pure",
      "title": "La Première Récolte de Fraises !",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Youpi !! Les graines de la capsule temporelle ont donné un magnifique panier de vraies fraises rouges et juteuses ! Mais il n'y en a pas encore assez pour tout faire à la fois.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Une vraie tarte aux fraises maintenant, c'est un souvenir que personne n'oubliera !",
        "chanceliere": "Si on garde les graines pour replanter, on aura des tartes toutes les semaines ensuite !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Préparer une géante tarte aux fraises partagée au réfectoire",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -4,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Miam ! Tout le monde ferme les yeux de bonheur en croquant dedans. Le moral de la mine explose !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Récupérer toutes les graines pour planter dix fois plus de fraisiers",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pas de tarte aujourd'hui, mais le mois prochain, toute la mine nagera dans les fraises !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Confier la moitié à Vex pour créer des fraises qui poussent en un jour",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 4,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BING ! Les fraises-éclairs poussent sous nos yeux et sentent bon la vanille !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q40_loyaute_pillard",
      "title": "Le Secret du Jeune Ferrailleur",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Le jeune Ferrailleur qu'on a accueilli à l'atelier accourt tout essoufflé : il a entendu son ancienne bande préparer une blague géante pour boucher notre cheminée !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Bon, je retire ce que j'ai dit : ce petit Ferrailleur a l'étoffe d'un vrai gardien !",
        "bouffon": "Retourner leur propre farce contre eux ? Oh oui, j'adore les plans rigolos !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Suivre son plan malin pour retourner leur blague contre eux",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": 4,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "SPLASH ! Les Ferrailleurs tombent dans leur propre piège à mousse et le jeune mécano est acclamé en héros !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Juste renforcer la grille de la cheminée sans prendre de risque",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La cheminée résiste facilement, mais les Ferrailleurs repartent sans avoir retenu la leçon.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Lui offrir un badge officiel d'Éclaireur de la Mine pour le remercier",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -2,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il est si fier de son badge brillant qu'il montre à toute l'équipe trois raccourcis secrets !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q41_corps_augmentes",
      "title": "La Mode des Super-Gadgets",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Depuis le succès du Gant Turbo-Runique, tous les habitants veulent leur propre gadget : bottes à ressorts, lunettes-loupes, sacs à dos hélicoptères !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Imaginez une mine entière avec des bottes à ressorts ! On irait deux fois plus vite !",
        "chanceliere": "Attention, si tout le monde casse le plafond en sautant, c'est moi qui paie le plâtre !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir un atelier de super-gadgets pour équiper les volontaires",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 6,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOING ! Les mineurs bondissent d'une galerie à l'autre ! Ça coûte pas mal de pièces, mais quelle allure !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Réserver les super-gadgets uniquement aux missions de secours",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos secouristes deviennent ultra rapides et efficaces, même si les autres mineurs sont un peu jaloux.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Créer plutôt un club de bricolage tranquille avec des matériaux recyclés",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 6,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chacun fabrique son petit gadget rigolo sans vider l'entrepôt ! Zéro gaspillage, 100 % sourire.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q42_caverne_geothermique",
      "title": "La Grotte aux Sources Chaudes",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "La grotte chaude découverte sous nos pieds regorge de vapeur douce et de bassins tièdes ! On doit décider comment utiliser cette merveille.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Une piscine chaude souterraine ! Tu imagines la joie des mineurs après le travail ?",
        "chanceliere": "Des turbines gratuites nous libéreraient à jamais des pannes de piles !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Transformer la grotte en grand spa-piscine pour les habitants",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -6,
            "armee": -4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plouf ! Avec des canards en plastique et de la vapeur douce, tout le monde ressort détendu et ravi !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Installer des turbines pour produire de l'électricité gratuite",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -2,
            "tresor": 14,
            "armee": 4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les réserves d'énergie grimpent en flèche ! Mais la grotte devient une salle des machines bruyante.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Y faire pousser des cristaux rares dans la brume chaude",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les cristaux adorent la vapeur et poussent en formant de vraies sculptures lumineuses !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q43_meute_lumineuse",
      "title": "Le Loup Fluo et ses Louveteaux !",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Surprise devant le sas ! Le gros loup fluo que tu as soigné est revenu avec trois adorables louveteaux brillants : ils chassent les rats-ressorts qui grignotaient nos câbles !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Trois petits louveteaux qui brillent dans le noir ! C'est trop mignon !",
        "general": "Mignons, oui, et en plus les Ferrailleurs n'osent plus approcher à cent mètres !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur construire une grande niche lumineuse juste à côté du sas",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La famille loup devient la mascotte officielle de la mine et protège gentiment notre entrée !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur offrir des croquettes-champignons et les laisser libres de venir",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils passent nous dire bonjour tous les matins et chassent les rats-ressorts sans jamais se sentir enfermés.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Étudier leurs colliers de poils fluo pour fabriquer des balises de piste",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 0,
            "tresor": 4,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pendant que les louveteaux jouent avec une balle, Vex copie leur lumière pour éclairer nos cartes !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q44_desertion_eclaireurs",
      "title": "Envie de Grande Aventure",
      "category": "Choix du Cœur",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Deux de nos meilleurs éclaireurs rêvent de partir quelques jours vers les collines du Sud : ils ont vu à la jumelle une mystérieuse tache toute verte à l'horizon !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "bouffon": "Une vraie colline toute verte dehors ?! Laisse-les aller voir, ça pourrait être incroyable !",
        "general": "On manque déjà d'éclaireurs ici, s'ils partent loin on sera moins nombreux au sas."
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur préparer un super sac à dos d'aventure et leur souhaiter bonne route",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [
            "q49_terre_verte"
          ],
          "blocks": [],
          "resultText": "Ils partent en chantant avec une radio de poche ! Tout le monde attend leur premier message avec impatience.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur demander d'attendre que les nouveaux drones éclairent le chemin",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": -2,
            "tresor": -2,
            "armee": 6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un peu déçus d'attendre, mais ils préparent la carte avec soin pour partir en toute sécurité.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur demander de rester : la mine a trop besoin d'eux ici",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 6,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "q49_terre_verte"
          ],
          "resultText": "Ils rangent leurs jumelles en soupirant. Les galeries sont bien gardées, mais l'envie d'aventure retombe.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q45_eclipse_ether",
      "title": "Pluie d'Étoiles Magiques",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Une énorme aurore boréale violette danse dans le ciel ! Ses ondes traversent la roche : nos boussoles tournent en rond et les tiroirs s'ouvrent tout seuls !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Une aurore d'éther ! C'est l'occasion en or de remplir toutes nos bobines magiques !",
        "general": "Mes robots tournent sur eux-mêmes en dansant la valse, faites quelque chose !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Éteindre toutes les machines et sortir les bougies le temps que ça passe",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 6,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Soirée contes à la bougie ! Aucune machine n'est abîmée, mais le chantier fait une pause forcée.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Ouvrir l'antenne du toit pour capturer un maximum d'énergie magique !",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BZZZT ! Nos cristaux brillent comme des soleils, mais pendant dix minutes tout le monde a les cheveux dressés sur la tête !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Mettre des casques en aluminium rigolos sur nos robots pour les protéger",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les robots ont l'air super drôles avec leurs chapeaux brillants, et pas un seul ne perd le nord !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q46_verite_cataclysme",
      "title": "Le Journal Secret des Fondateurs",
      "category": "Choix du Cœur",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "En nettoyant la bibliothèque, Vex trouve le vieux journal des fondateurs de la Mine : ils avouent avoir creusé ici après une expérience de machine à météo un peu ratée !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "tribun": "La vérité finit toujours par se savoir, autant en parler franchement autour d'un goûter !",
        "archimage": "Une ancienne machine à météo ?! Si je lis bien les notes, on pourrait peut-être la réparer !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lire l'histoire à tout le monde pour apprendre de leurs erreurs",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 0,
            "armee": -6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les habitants sont surpris, puis fiers qu'on leur dise la vérité ! Et Vex repère comment éviter la même bêtise.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Garder le journal dans le labo pour étudier la fameuse machine à météo",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -6,
            "tresor": 2,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex découvre des plans fascinants pour ramener le beau temps, mais certains curieux se demandent ce qu'il cache.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Ranger le journal au musée sans faire d'histoires",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -2,
            "tresor": 6,
            "armee": 8,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La vie continue tranquillement sans débats, mais un grand secret reste sous la poussière.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q47_sabotage_interne",
      "title": "De la Mousse dans les Tuyaux !",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Alerte bulles ! Quelqu'un a versé du bain moussant dans le système de ventilation : des montagnes de bulles de savon envahissent la galerie centrale !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "Qui a osé saboter la ventilation au savon ?! Je sors mon chapeau de détective !",
        "bouffon": "Attendez avant de nettoyer, j'ai presque réussi à faire une bulle grosse comme un wagonnet !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Mener une enquête façon détective avec loupe et empreintes de bottes",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -6,
            "tresor": -2,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Élémentaire ! On retrouve le farceur (un robot-nettoyeur déréglé !) et la sécurité est renforcée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Organiser une grande bataille de bulles puis nettoyer tous ensemble",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -8,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fou rire général ! Toute la galerie brille de propreté après le nettoyage, même si on a perdu du temps.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Aspirer la mousse pour la recycler en savon pour la buanderie",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 2,
            "tresor": 10,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Rien ne se perd ! On obtient six mois de lessive parfumée à la lavande.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q48_radio_espoir",
      "title": "Radio-Mine en Direct !",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "L'antenne du toit fonctionne si bien qu'on peut lancer notre propre émission de radio : blagues, musique, météo et conseils de bricolage pour toute la vallée !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "tribun": "Une radio pleine de musique et de rires, ça donne du courage à toute la vallée !",
        "general": "Si on crie notre adresse dans le micro, les Ferrailleurs vont rappliquer avec leurs buggies !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Diffuser une super émission joyeuse ouverte à tous les voisins",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -6,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Carton plein ! Des voyageurs et des mines lointaines nous envoient des dédicaces, mais on se fait aussi repérer.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Diffuser uniquement en code secret pour nos alliés connus",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 2,
            "tresor": -2,
            "armee": 10,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Discret et malin : nos amis reçoivent nos astuces sans que les Ferrailleurs ne nous écoutent.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Utiliser l'antenne pour écouter les autres fréquences et chercher des trésors",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -4,
            "tresor": 10,
            "armee": 6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chut ! On capte l'emplacement d'un ancien dépôt plein de pièces rares.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q49_terre_verte",
      "title": "La Vallée des Prairies !",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Message radio tout excité de nos deux éclaireurs : « On l'a trouvée !! Au sud, il y a une vraie vallée toute verte avec des arbres, des fleurs et une rivière claire ! »",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 6,
      "advice": {
        "bouffon": "De l'herbe vraie de vraie ! On va pouvoir faire des roulades dans les pâquerettes !",
        "chanceliere": "Gardons quand même notre mine bien au chaud : on y a mis tellement d'efforts !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser un grand voyage de découverte pour installer un campement là-bas",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -12,
            "armee": -6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelle émotion ! Les premiers aventuriers plantent leurs tentes au soleil sous les acclamations de la mine.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Envoyer d'abord une équipe de botanistes et de gardiens préparer le terrain",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Bien pensé ! Ils vérifient l'eau, construisent un petit pont et balisent un chemin tout sûr.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Garder la mine comme maison principale et faire des pique-niques là-bas",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 8,
            "armee": 6,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le meilleur des deux mondes : nos galeries douillettes pour dormir, et des pique-niques au soleil le dimanche !",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q50_seuil_renaissance",
      "title": "Ouvrir le Grand Sas au Soleil ?",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Le ciel dehors s'éclaircit enfin et les oiseaux reviennent chanter ! Les habitants se réunissent devant le Grand Sas : est-il temps d'ouvrir la Mine vers l'extérieur ?",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 8,
      "advice": {
        "tribun": "Sentir le soleil sur le bout du nez... c'est le rêve de tous les enfants de la mine !",
        "general": "Ouvrir le jour et fermer le soir, moi je dis que c'est le plan le plus malin !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir en grand le Grand Sas et bâtir un village lumineux à l'entrée !",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": -8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les portes s'ouvrent dans un rayon de soleil ! Une nouvelle page pleine d'aventures commence pour tout le monde.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ouvrir le jour pour explorer et refermer le soir pour dormir au chaud",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un équilibre malin : liberté et découvertes le matin, sécurité et veillées douillettes la nuit !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Faire de notre Mine une incroyable cité souterraine encore plus belle",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 2,
            "tresor": 12,
            "armee": 10,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On installe des faux ciels étoilés au plafond et des jardins suspendus : la plus chouette cité sous terre !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q51_filon_ether",
      "title": "Le Filon qui Fait Pop-Corn",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Nos pioches viennent de toucher un énorme filon d'éther super nerveux ! Il crépite comme du pop-corn et lance des petites étincelles rigolotes dans la galerie.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Avec mes pinces isolantes, on peut récolter le plus beau cristal du siècle !",
        "general": "Mousse fraîche d'abord ! Je n'ai pas envie de courir après des étincelles violettes."
      },
      "choices": [
        {
          "id": "a",
          "label": "Extraire prudemment le filon avec les pinces isolantes de Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 0,
            "tresor": 8,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [
            "q62_archive_reacteur"
          ],
          "blocks": [],
          "resultText": "Bravo ! On récolte de magnifiques cristaux ET on découvre un vieux coffret de plans caché derrière la roche !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Arroser le filon de mousse fraîche pour le calmer avant de creuser",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 10,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pschhh ! Plus une étincelle ! On récolte moins de cristaux, mais zéro risque pour les sourcils des mineurs.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Laisser le filon tranquille et en faire une lampe géante naturelle",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": 2,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Toute la galerie brille gratuitement ! Les mineurs adorent venir lire leurs BD juste à côté.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q52_bogue_robots",
      "title": "Les Robots-Artistes",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Drôle de surprise ! Plusieurs Cargo-Bots ont posé leurs caisses de cailloux pour dessiner de magnifiques étoiles et smileys au laser sur les murs des galeries !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Attends ! Ces dessins de robots ressemblent drôlement à une carte au trésor !",
        "chanceliere": "J'adore l'art moderne, mais mes caisses de minerai ne vont pas se porter toutes seules !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Les laisser finir leur fresque murale géante",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": -2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les couloirs deviennent un vrai musée souterrain ! Les caisses attendent un peu, mais tout le monde adore.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Étudier leurs dessins : et si c'était un message secret d'éther ?",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Eurêka ! Leurs étoiles indiquent en fait l'emplacement exact d'un filon d'or caché dans le mur !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Appuyer sur leur bouton « Retour au boulot » pour vider les caisses",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 12,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Bip ! Les robots reprennent le transport au pas de course, mais font un petit « boup » triste en rangeant leurs lasers.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q53_faille_sismique",
      "title": "La Fissure sous l'Atelier",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Crac ! Une petite secousse a ouvert une fissure dans le sol de l'Atelier d'Étayage ! Heureusement personne n'est blessé, mais l'établi penche dangereusement.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "chanceliere": "Réparer coûte cher en poutres, mais un atelier bien plat, c'est précieux !",
        "bouffon": "Un pont suspendu dans l'atelier ! Imaginez faire rouler les brouettes dessus !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Réparer solidement avec nos meilleures poutres et plaques d'acier",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Du travail de pro ! L'atelier est plus costaud que jamais, même si nos stocks de bois ont fondu.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Installer un pont suspendu rigolo par-dessus la fissure",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les mécanos traversent en se balançant comme des aventuriers ! Rapide et pas cher, mais un peu mouvant.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Déplacer l'atelier dans un couloir voisin et condamner la salle",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On économise les matériaux et personne ne prend de risque, mais le nouveau couloir est tout serré.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q54_spores_serre",
      "title": "Le Champignon Géant de la Serre",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Incroyable ! Un champignon a poussé si vite dans la serre qu'il touche presque le plafond ! Il suffirait pour nourrir la mine un mois, mais il chatouille le nez quand on s'approche.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "chanceliere": "Un mois entier de réserves dans un seul champignon ! On ne peut pas laisser passer ça !",
        "bouffon": "Et si on sautait dessus comme sur un trampoline géant ? Allez, juste une fois !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Le cuisiner en soupes et gratins pour remplir tous les placards",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 0,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les entrepôts débordent de bons petits plats, même si toute la cantine fait « Atchoum ! » en rigolant.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Laisser Vex le transformer en champignon-trampoline rebondissant",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOING ! Le chapeau du champignon devient l'attraction préférée de toute la mine !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Récolter ses super-spores pour faire pousser des mini-lampes",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 4,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génial ! Chaque casque de mineur reçoit une mini-lampe naturelle qui ne tombe jamais en panne.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q55_decontam_saturee",
      "title": "Embouteillage aux Douches-Vapeur",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Dix éclaireurs rentrent tout poussiéreux en même temps, mais le réservoir d'eau chaude des douches-vapeur n'a assez de pression que pour cinq douches bien chaudes !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Partager l'eau tiède entre tous, c'est plus sympa que de faire des jaloux !",
        "archimage": "Un petit cristal chauffant dans la tuyauterie et tout le monde a de la vapeur royale !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Faire des douches tièdes mais pour tous les dix en même temps",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": 2,
            "armee": -2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« Brrr, c'est un peu frais ! » rigolent-ils, mais tout le monde est propre et personne n'est mis de côté.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Utiliser un cristal de chauffe de Vex pour avoir de l'eau bouillante pour tous",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 0,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Douches de luxe parfumées aux bulles ! Vex râle un peu d'avoir sacrifié son cristal préféré.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Douches chaudes pour les cinq plus couverts de boue, brosse sèche pour les autres",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Efficace et économe, même si les cinq brossés à sec gardent un peu de poussière derrière les oreilles.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q56_impact_meteorite",
      "title": "Le Caillou Tombé du Ciel",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "WOUAH ! Une petite météorite toute brillante vient d'atterrir dans le jardin dehors en faisant un gros « PLOUF » dans la boue ! Elle est encore tiède et fait des étincelles dorées.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Un vrai métal de l'espace ! Vite, amenez-la au labo avant qu'elle refroidisse !",
        "general": "Prudence ! Regardons d'abord aux jumelles si un alien ou un Ferrailleur ne rôde pas autour."
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortir vite la ramener au labo avant que les Ferrailleurs ne la voient",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelle prise ! C'est un morceau de métal stellaire ultra léger pour fabriquer des pioches supersoniques !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "La laisser refroidir et surveiller le cratère à la jumelle d'abord",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 0,
            "tresor": 4,
            "armee": 10,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Sage précaution : on évite une embuscade des Ferrailleurs, mais ils réussissent à piquer un petit éclat.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "La sculpter en statue-trophée porte-bonheur devant le réfectoire",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 6,
            "armee": 0,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La « Pierre Étoile » devient le porte-bonheur officiel que chaque mineur touche avant de creuser !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q57_silo_cryo",
      "title": "La Salle des Glaces Endormies",
      "category": "Surface",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Derrière un mur caché, on découvre trois drôles de capsules givrées remplies d'anciens robots-bricoleurs mis en mode « sieste polaire » depuis cent ans !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Des robots d'il y a cent ans ! Imagine tout ce qu'ils ont en mémoire !",
        "chanceliere": "Et dire que ce givre ferait le plus beau frigo de toute l'histoire de la mine..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les réveiller doucement avec un sèche-cheveux géant et du chocolat chaud",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": -2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« Bonjour ! On a raté le goûter ? » disent-ils ! Ils connaissent des tas de vieilles astuces géniales.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Réveiller un seul robot d'abord pour vérifier qu'il est bien gentil",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 2,
            "tresor": -2,
            "armee": 8,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Très malin : le premier robot est adorable et aide à réveiller ses copains sans aucune panique !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Utiliser le givre magique des capsules pour construire une grande glacière",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 2,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos glaces aux champignons et nos provisions se conservent dix fois plus longtemps !",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q58_surchauffe_fonderie",
      "title": "La Fonderie Fait des Bulles !",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Chaud devant ! Le four de la Fonderie s'est emballé en faisant fondre un minerai trop pétillant : la salle devient un vrai sauna et les plaques d'acier ramollissent !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "C'est l'occasion rêvée de forger le bouclier le plus costaud de la mine !",
        "tribun": "Et si on envoyait toute cette bonne chaleur dans les dortoirs au lieu de la gaspiller ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Éteindre le four d'un coup et ouvrir toutes les trappes d'air frais",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ouf, la température redescend vite ! Par contre, la fournée d'acier est figée en grosse sculpture bizarre.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Canaliser la chaleur vers les dortoirs et la serre comme chauffage géant",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 6,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelle bonne idée ! Les dortoirs sont tout douillets et les plantes de la serre font des fleurs géantes !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Profiter de la super chaleur pour forger un bouclier légendaire !",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "CLANG ! Le Bouclier du Volcan est forgé ! Les forgerons sont essoufflés mais hyper fiers.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q59_nappe_acide",
      "title": "Flac ! La Source de Jus Vert",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Zut alors ! De l'eau verte un peu piquante s'infiltre par le plafond de l'entrepôt : elle fait fondre le carton des boîtes de biscuits en faisant « Pschhh » !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Sauvez les biscuits d'abord ! Faites passer les caisses !",
        "archimage": "Ne jetez pas ce jus vert, c'est le meilleur anti-rouille naturel du monde !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Déplacer vite toutes les caisses au sec avec une chaîne humaine",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -4,
            "tresor": 10,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde se passe les boîtes à toute vitesse ! Les biscuits sont saufs, mais les bras sont fatigués.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Récupérer le jus vert dans des bocaux : Vex dit que ça nettoie la rouille !",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 0,
            "tresor": 4,
            "armee": 2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable ! Deux gouttes de jus vert et nos vieux outils rouillés brillent comme des miroirs !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Colmater le plafond avec du béton express et des plaques de fer",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 10,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus une goutte ne passe ! L'entrepôt est blindé pour cent ans, mais le chantier a coûté cher.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q60_rumeurs_refectoire",
      "title": "Mineurs contre Robots !",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Petite dispute amusante au réfectoire : certains mineurs trouvent que les Robots Mineurs prennent toute la place aux prises électriques et n'ont même pas besoin de faire la queue !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Des binômes Humain + Robot avec des autocollants d'équipe, ça va souder tout le monde !",
        "bouffon": "Un match Humains contre Robots ! Je fais l'arbitre avec le sifflet géant !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Former des duos « 1 Mineur + 1 Robot » avec surnoms et autocollants",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": 4,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Succès total ! Chaque robot reçoit un prénom rigolo et devient le meilleur copain de son binôme.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Installer des bornes de recharge séparées dans un coin spécial robots",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus personne ne se marche sur les pieds (ni sur les roulettes), mais ça coûte pas mal de câbles.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Organiser un match amical de foot-caillou : Humains contre Robots !",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -2,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Égalité 3-3 après un but incroyable de Pip ! Tout le monde finit par rigoler ensemble autour d'un jus.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q61_maree_spores",
      "title": "Nuage de Spores Géantes !",
      "category": "Surface",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un immense nuage de spores violettes duveteuses roule vers le sas ! Elles ne sont pas méchantes, mais elles collent partout comme du coton et font éternuer les robots !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "Ventilateurs à fond ! Si ce coton bouche mes capteurs, je vais éternuer jusqu'à mardi !",
        "tribun": "Touche comme c'est doux ! On pourrait refaire tous les coussins des dortoirs avec ça !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Allumer les ventilateurs géants en sens inverse pour souffler le nuage",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "WHOOOSH ! Le nuage repart vers les collines en tourbillonnant, et notre entrée reste toute propre !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Récolter ce coton violet tout doux pour fabriquer des oreillers !",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 8,
            "armee": -6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les oreillers les plus moelleux de l'univers ! Par contre, Krag éternue encore dans le sas.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Analyser ces spores géantes : elles cachent peut-être une nouvelle plante",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -2,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Formidable ! Elles font pousser des coussins-mousses lumineux qui éclairent les tunnels tout seuls !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q62_archive_reacteur",
      "title": "Les Plans du Super-Cœur",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Le vieux coffret trouvé dans la roche contient les plans secrets du « Super-Cœur d'Éther » : un réglage magique capable d'offrir une énergie infinie à la mine !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 7,
      "advice": {
        "archimage": "Des plans pareils, on n'en voit qu'une fois dans sa vie ! Laisse-moi tenter le réglage !",
        "general": "Un bouclier doré sur le sas avec ces plans ? Là, je signe tout de suite !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Activer le réglage secret avec toute la prudence de Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": 12,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "WOUAH ! Un halo arc-en-ciel illumine la salle du cœur : nos machines tournent maintenant presque sans effort !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Appliquer seulement la moitié du réglage pour rester 100 % tranquilles",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Doux, stable et super fiable : nos lampes brillent mieux et personne ne craint la moindre étincelle.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Utiliser ces plans pour améliorer plutôt nos boucliers du Grand Sas",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 14,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le sas brille maintenant d'un champ de force doré digne d'un château de dessin animé !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q63_sapeurs_pillards",
      "title": "Les Taupes-Ferrailleurs !",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Krag colle son oreille au mur : « Chut ! Les Pirates de la Ferraille creusent un petit tunnel sous notre garde-manger pour nous piquer nos pots de confiture ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "On va leur faire la plus belle surprise de leur vie ! En avant les pelles !",
        "bouffon": "Un pot de confiture qui fait POUEET ? Oh s'il te plaît, choisis la farce !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Creuser juste au-dessus d'eux et leur faire « COUCOU ! » par surprise",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 8,
            "tresor": 2,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOUH ! Ils lâchent leurs pelles de surprise et détalent si vite qu'ils oublient leurs casques !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Remplir leur petit tunnel de boue gluante pour les faire reculer",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "SLURP ! Leurs bottes restent coincées dans la boue et ils abandonnent leur mission confiture.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur laisser un faux pot de confiture qui fait « POUEET ! » quand on l'ouvre",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -2,
            "armee": 6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "POUEET ! Le bruit résonne dans toute la galerie ! Même les Ferrailleurs finissent par rigoler en s'enfuyant.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q64_assemblee_batisseurs",
      "title": "Le Grand Projet de la Mine",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Tous les habitants, robots et conseillers se réunissent dans le grand hall ! Grâce à toi, la Mine est superbe : quel grand monument construisons-nous pour célébrer notre aventure ?",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 9,
      "advice": {
        "tribun": "Un grand jardin avec des toboggans ! Imagine les rires dans tout le sous-sol !",
        "archimage": "Une Académie des Inventeurs, et on met ma photo dans l'entrée !",
        "general": "Un Phare-Château solide et lumineux : beau, utile et rassurant !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Un immense Jardin Souterrain avec toboggans et arbres lumineux",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": -2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "C'est féerique ! Les enfants glissent sur les toboggans sous les feuilles brillantes : la plus joyeuse mine du monde !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Une Grande Académie des Inventeurs pour créer les merveilles de demain",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des dizaines de jeunes bricoleurs s'inscrivent dès le premier jour ! L'avenir s'annonce plein de gadgets géniaux.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Un Phare-Château géant au-dessus du sas pour guider tous les amis",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Son rayon doré brille à des kilomètres ! Tous les voyageurs savent désormais où trouver accueil et protection.",
          "mood": "positive"
        }
      ]
    }
  ]
};

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeEffects(rawEff, resources) {
    const out = {};
    const eff = (rawEff && typeof rawEff === "object") ? rawEff : {};
    for (const r of resources) {
      const val = Number(eff[r.id]);
      out[r.id] = Number.isFinite(val) ? Math.max(-50, Math.min(50, Math.round(val))) : 0;
    }
    return out;
  }

  function normalizeData(raw) {
    const base = deepClone(DEFAULT_DATA);
    if (!raw || typeof raw !== "object") return base;
    const resources = Array.isArray(raw.resources) && raw.resources.length === 4
      ? raw.resources.map((r, idx) => Object.assign({}, base.resources[idx] || {}, r || {}))
      : base.resources;
    const advisors = Array.isArray(raw.advisors) && raw.advisors.length > 0
      ? raw.advisors.map((a, idx) => Object.assign({ id: "adv_" + (idx + 1), name: "Conseiller", role: "Conseil", icon: "🏛️", color: "#fbbf24", focusResource: "balanced", bias: "pragmatic", catchphrase: "" }, a || {}))
      : base.advisors;
    const rawQuestions = Array.isArray(raw.questions) && raw.questions.length > 0 ? raw.questions : base.questions;
    const questions = rawQuestions.map((item, qIdx) => {
      const qObj = Object.assign({
        id: "q_" + (qIdx + 1),
        title: "Question " + (qIdx + 1),
        category: "Cour",
        speaker: "Émissaire",
        speakerIcon: "📜",
        portraitColor: "#f59e0b",
        text: "",
        initialUnlocked: true,
        repeatable: false,
        weight: 1,
        minTurn: 0,
        advice: {},
      }, item || {});
      const srcChoices = Array.isArray(item && item.choices) ? item.choices : [];
      const choiceIds = ["a", "b", "c"];
      qObj.choices = choiceIds.map((cid, cIdx) => {
        const c = (srcChoices[cIdx] && typeof srcChoices[cIdx] === "object") ? srcChoices[cIdx] : {};
        return {
          id: cid,
          label: String(c.label || ("Choix " + cid.toUpperCase())),
          shortHint: String(c.shortHint || ""),
          effects: normalizeEffects(c.effects, resources),
          unlocks: Array.isArray(c.unlocks) ? c.unlocks.map(String).filter(Boolean) : [],
          blocks: Array.isArray(c.blocks) ? c.blocks.map(String).filter(Boolean) : [],
          resultText: String(c.resultText || ""),
          mood: String(c.mood || "neutral"),
        };
      });
      if (!qObj.advice || typeof qObj.advice !== "object") qObj.advice = {};
      return qObj;
    });
    return {
      version: Number(raw.version) || 1,
      title: String(raw.title || base.title),
      resources,
      advisors,
      questions,
    };
  }

  function readLocalOverride() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeData(JSON.parse(raw));
    } catch (_e) {
      return null;
    }
  }

  function saveLocalOverride(data) {
    const norm = normalizeData(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
    } catch (_e) {}
    return norm;
  }

  function clearLocalOverride() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
  }

  function hasLocalOverride() {
    try { return Boolean(localStorage.getItem(STORAGE_KEY)); } catch (_e) { return false; }
  }

  async function loadData() {
    const local = readLocalOverride();
    if (local) return { data: local, source: "localStorage" };
    try {
      const resp = await fetch("data/questions.json?_ts=" + Date.now(), { cache: "no-store" });
      if (resp && resp.ok) {
        const json = await resp.json();
        return { data: normalizeData(json), source: "questions.json" };
      }
    } catch (_e) {}
    return { data: deepClone(DEFAULT_DATA), source: "default" };
  }

  window.TroisChoixDefaultData = DEFAULT_DATA;
  window.TroisChoixStore = {
    STORAGE_KEY,
    deepClone,
    normalizeData,
    loadData,
    saveLocalOverride,
    clearLocalOverride,
    hasLocalOverride,
  };
})();
