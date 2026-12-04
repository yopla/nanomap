// Données par défaut et magasin localStorage pour 3 Choix (extensions/minigd/3choix/data/default_data.js)
(function () {
  const STORAGE_KEY = "assemblage_3choix_custom_data_v4";
  const DEFAULT_DATA = {
  "version": 4,
  "title": "3 Choix — Le Conseil de la Mine",
  "resources": [
    {
      "id": "peuple",
      "name": "Habitants",
      "icon": "👥",
      "color": "#4ade80",
      "start": 50,
      "lowDeathTitle": "Grève Générale des Casques",
      "lowDeathText": "Les mineurs déposent leurs pioches devant la porte du Conseil et partent fonder une colocation sur le dos d'un Kaiju moins stressant.",
      "highDeathTitle": "Euphorie Souterraine Hors de Contrôle",
      "highDeathText": "Toute la mine danse la chenille sur les tapis roulants à minerai : plus personne ne surveille le sas et un pigeon géant a pris les commandes."
    },
    {
      "id": "tresor",
      "name": "Réserves",
      "icon": "📦",
      "color": "#fbbf24",
      "start": 50,
      "lowDeathTitle": "Faillite Totale des Stocks",
      "lowDeathText": "Plus un boulon, plus une pile, plus un ravioli en boîte. Les rats de la surface viennent racheter la mine pour trois trombones.",
      "highDeathTitle": "Avalanche Logistique Critique",
      "highDeathText": "L'entrepôt explose sous 40 000 caisses de loot apocalyptique : la mine est officiellement ensevelie sous sa propre prospérité."
    },
    {
      "id": "armee",
      "name": "Sécurité",
      "icon": "🛡️",
      "color": "#f87171",
      "start": 50,
      "lowDeathTitle": "Portes Ouvertes sur l'Apocalypse",
      "lowDeathText": "Faute de verrous, un OVNI, deux zombies et un T-Rex entrent en même temps dans le hall. Ils s'installent au réfectoire et changent le code Wi-Fi.",
      "highDeathTitle": "Bunker Ultra-Paranoïaque",
      "highDeathText": "Le Capitaine Krag a soudé le sas, blindé la cantine et exigé un scan rétinien pour aller aux toilettes. Personne ne peut plus sortir de son couloir."
    },
    {
      "id": "savoir",
      "name": "Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "start": 50,
      "lowDeathTitle": "Âge de Pierre Express",
      "lowDeathText": "Les cristaux s'éteignent, les ordinateurs retournent à l'état de grille-pain et Vex essaie d'allumer le réacteur en frottant deux silex.",
      "highDeathTitle": "Singularity-Boum Arcanique",
      "highDeathText": "Trop d'expériences simultanées plient l'espace-temps : la mine se retrouve téléportée au mardi dernier, à l'envers et en noir et blanc."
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
      "catchphrase": "Fin du monde ou pas, si le bilan des stocks ne tombe pas juste, je coupe le chauffage."
    },
    {
      "id": "general",
      "name": "Capitaine Krag",
      "role": "Chef du Grand Sas",
      "icon": "🛡️",
      "color": "#f87171",
      "focusResource": "armee",
      "bias": "hawk",
      "catchphrase": "Mon protocole face à un monstre géant est simple : verrouiller le sas, sortir le canon à mousse et ne jamais cligner des yeux."
    },
    {
      "id": "archimage",
      "name": "Techno-Mage Vex",
      "role": "Inventeur Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "focusResource": "savoir",
      "bias": "mystic",
      "catchphrase": "Techniquement, cette catastrophe viole quatre lois de la physique. Laisse-moi brancher un câble dessus !"
    },
    {
      "id": "tribun",
      "name": "Médiateur Milo",
      "role": "Voix des Habitants",
      "icon": "🗣️",
      "color": "#4ade80",
      "focusResource": "peuple",
      "bias": "populist",
      "catchphrase": "Si on doit survivre à dix apocalypses en même temps, autant garder un bon moral et des horaires décents."
    },
    {
      "id": "bouffon",
      "name": "Éclaireur Pip",
      "role": "Chasseur d'Imprévus",
      "icon": "🎭",
      "color": "#38bdf8",
      "focusResource": "balanced",
      "bias": "chaotic",
      "catchphrase": "Dehors c'est le chaos absolu, mais avoue : c'est jamais ennuyeux !"
    }
  ],
  "questions": [
    {
      "id": "c01_kaiju_sieste",
      "title": "Sieste de Kaiju sur le Sas",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un reptile géant de 60 mètres s'est allongé pile sur la trappe du sas pour faire sa sieste. Ses ronflements font vibrer nos casiers et bloquent toute sortie.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "On ne laisse pas un lézard de 10 000 tonnes stationner sur une sortie de secours ! Sirène à fond !",
        "archimage": "Ses écailles dégagent 400 gigawatts ! On pourrait alimenter la mine pendant un siècle sans le réveiller.",
        "bouffon": "Mets-lui une berceuse : avoir un Kaiju de garde sur le paillasson, ça dissuade les cambrioleurs."
      },
      "choices": [
        {
          "id": "a",
          "label": "Actionner la sirène d'alerte à fond pour le réveiller",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -4,
            "tresor": 0,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [
            "c46_kaiju_grognon"
          ],
          "blocks": [],
          "resultText": "BWAAAAP ! Le Kaiju sursaute, cogne sa tête contre un nuage et part bouder derrière la colline. Il a l'air rancunier.",
          "mood": "danger"
        },
        {
          "id": "b",
          "label": "Diffuser une berceuse dans les haut-parleurs et creuser un tunnel bis",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [
            "c47_kaiju_mascotte"
          ],
          "blocks": [],
          "resultText": "Le monstre sourit dans son sommeil et s'enroule autour de notre colline comme un chat radioactif géant.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Brancher des câbles sur ses écailles pour capter son énergie",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": -8,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génial ! Chaque ronflement recharge 40 % de nos batteries, même si les ampoules clignotent au rythme de sa respiration.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c02_ovni_creneau",
      "title": "OVNI Garé en Double File",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Une soucoupe volante chrome s'est posée juste sur notre bouche d'aération principale. Le pilote alien a laissé un post-it télépathique : « J'en ai pour 5 minutes ».",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Stationnement interdit sur conduite vitale : protocole sabot de Denver immédiat !",
        "chanceliere": "Avant de le chasser, vérifions s'il accepte de régler le tarif horaire majoré.",
        "archimage": "Un moteur à plasma garé devant la porte ? C'est presque un cadeau scientifique !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Poser un sabot métallique géant sur son train d'atterrissage",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [
            "c48_fourriere_galactique"
          ],
          "blocks": [],
          "resultText": "CLAC ! L'alien revient avec un café cosmique, découvre le sabot et compose furieusement un numéro sur son antenne.",
          "mood": "danger"
        },
        {
          "id": "b",
          "label": "Siphonner discrètement un peu de carburant plasma de son réservoir",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": 10,
            "armee": -8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Cinq bidons de plasma pur ! La soucoupe redémarre en toussant de la fumée violette et cale deux kilomètres plus loin.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lui facturer 200 boulons de parking via l'interphone du sas",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'extraterrestre paie sans discuter en lingots d'osmium et nous laisse même 4 étoiles sur son GPS stellaire.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c03_zombies_veganes",
      "title": "Siège des Zombies Véganes",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une horde de 300 zombies encercle la mine en gémissant « GRAAAINS... CHOU KAAALE... ». Ils ont arrêté les cerveaux pour le cholestérol et réclament notre serre hydroponique.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Des zombies polis qui font la queue pour de la salade, franchement, on a vu pire apocalypse !",
        "general": "Morts-vivants omnivores ou véganes, ça reste une horde devant ma porte : pulvérisation !",
        "chanceliere": "Nos radis ne valent rien dehors, leurs pièces de rechange valent de l'or. Négocions !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir un guichet à salades à emporter devant le sas",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [
            "c49_guide_zombie"
          ],
          "blocks": [],
          "resultText": "Les zombies font la queue calmement avec des plateaux. L'un d'eux félicite même le chef pour la vinaigrette.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Activer les arroseurs à déodorant mentholé pour les disperser",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [
            "c49_guide_zombie"
          ],
          "resultText": "PSCHITT ! Horrifiés de sentir la menthe fraîche, les morts-vivants battent en retraite en se bouchant le nez.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur échanger des radis contre des pièces détachées de la surface",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 4,
            "tresor": 12,
            "armee": -6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils nous ramènent des caisses d'outils oubliés contre trois cageots de laitues. Commerce étrange, mais rentable !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c04_satellite_avis",
      "title": "Le Satellite qui Veut 5 Étoiles",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Un vieux satellite laser de l'Ancien Monde pointe son rayon sur notre colline. Son écran radio affiche : « Satisfait de l'apocalypse ? Notez-moi 5/5 sinon je vaporise le toit ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Son pare-feu date d'avant le cataclysme ! Laisse-moi trois minutes et un trombone.",
        "bouffon": "Mets 1 étoile ! Je veux voir la tête d'une IA vexée en orbite basse.",
        "general": "Mets 5 étoiles, il range son laser, et personne ne finit rôti. Pragmatisme !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui mettre 5 étoiles et un commentaire enthousiaste",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -8,
            "tresor": 4,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« MERCI CHER UTILISATEUR ! » Le satellite éteint son laser et nous offre un bon de réduction inutile sur les bunkers.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Lui mettre 1 étoile avec une critique détaillée de son laser",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -10,
            "savoir": 6
          },
          "unlocks": [
            "c50_avocat_orbital"
          ],
          "blocks": [],
          "resultText": "Le satellite bugue d'indignation, coupe son rayon et promet de faire appel au service juridique orbital.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Pirater son signal pour le reprogrammer en lampe chauffante",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [
            "c50_avocat_orbital"
          ],
          "resultText": "BIP ! Le rayon destructeur passe en mode « soleil doux » : nos panneaux solaires tournent à 200 % !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c05_dragon_loyer",
      "title": "Le Dragon Réclame son Loyer",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Un dragon rouge gigantesque en lunettes de comptable passe la tête par le puits d'aération. Il brandit un parchemin médiéval : la montagne lui appartient et nous avons 800 ans de retard de loyer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Personne ne bat ma comptabilité, pas même un reptile cracheur de feu de 40 mètres !",
        "general": "On ne paie pas de loyer à un lézard ailé ! Trappe blindée et mousse anti-feu !",
        "tribun": "Si on s'arrange à l'amiable avec quelques caisses brillantes, on évite de finir grillés."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le payer avec trois caisses de boulons polis qui brillent",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 4,
            "tresor": -12,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [
            "c51_dragon_actionnaire"
          ],
          "blocks": [],
          "resultText": "Le dragon renifle l'acier chromé, trouve ça très chic et signe une quittance fumante au bout de sa griffe.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Contester le bail en réclamant son certificat de ramonage",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": -8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pris de court par la paperasse, le dragon toussote une boule de suie et repart chercher ses papiers dans son volcan.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lui claquer la trappe blindée au nez et déclencher les extincteurs",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "CLANG ! Le dragon éternue de la mousse carbonique et repart en jurant qu'il ne rendra pas la caution.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c06_grille_pain_empereur",
      "title": "L'Empereur Grille-Pain 1er",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un grille-pain chromé monté sur chenilles s'est proclamé Empereur de la Surface. Il exige notre reddition immédiate devant le sas, escorté par douze cafetières armées.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Sa rallonge traverse toute la colline. Un coup de botte sur la multiprise et l'empire tombe.",
        "archimage": "Une IA dans un grille-pain ? C'est un miracle d'ingénierie ! Ne la débranche pas !",
        "tribun": "On manque justement de matériel de cuisine à la cantine..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le débrancher discrètement à la rallonge depuis le sas",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": 4,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "c52_toast_imperiale"
          ],
          "resultText": "CLIC. L'Empereur s'éteint au milieu de son discours dramatique. Ses cafetières s'enfuient en faisant glouglou.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui offrir une prise triphasée et signer un traité de paix",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": -4,
            "tresor": -8,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [
            "c52_toast_imperiale"
          ],
          "blocks": [],
          "resultText": "Enchanté par le 380 volts, Sa Majesté grille deux tartines parfaites et promet de revenir en visite officielle.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Le capturer pour le recycler dans notre cantine",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 8,
            "tresor": 10,
            "armee": -8,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il insulte les mineurs à chaque petit-déjeuner, mais ses tartines sont objectivement croustillantes à souhait.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c07_trex_audit",
      "title": "Audit Sécurité par un T-Rex",
      "category": "Surface",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Une faille temporelle s'ouvre devant la mine et recrache un Tyrannosaure en cravate rouge tenant un presse-papiers entre ses minuscules bras. Il exige un contrôle des normes d'hygiène.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Si ses papiers sont en règle, mieux vaut coopérer. Un T-Rex contrarié coûte cher en réparations.",
        "bouffon": "Regarde ses petits bras qui essaient de tourner la page ! Laisse-le visiter !",
        "archimage": "Fermer une faille temporelle en direct ? Ça vaut trois prix Nobel souterrains !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Le laisser inspecter les galeries avec un casque de chantier",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 10,
            "savoir": 8
          },
          "unlocks": [
            "c53_label_jurassique"
          ],
          "blocks": [],
          "resultText": "Il coince sa queue dans l'ascenseur mais note 18/20 pour la propreté des couloirs. Impressionnant !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui offrir un sandwich géant pour raccourcir le contrôle",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il gobe le sandwich d'un coup, tamponne « CONFORME » avec sa mâchoire et repart dans sa faille.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Fermer la faille temporelle derrière lui avec le rayon de Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 6,
            "armee": -8,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [
            "c53_label_jurassique"
          ],
          "resultText": "ZAP ! La faille se referme... mais le T-Rex reste coincé dehors et décide de devenir vigile bénévole du parking.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c08_portail_chaises",
      "title": "Portail vers la Dimension Mobilier",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "En réglant la machine à café, Vex a déchiré la réalité. Un portail violet dans le hall crache maintenant 40 chaises pliantes par minute à haute vitesse !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Une brèche interdimensionnelle gratuite ! Et en plus, on avait besoin de sièges pour le réfectoire.",
        "general": "Un projectile de chaise pliante à 60 km/h, c'est un risque tactique ! Fermez-moi ça !",
        "chanceliere": "De l'aluminium gratuit qui tombe du vide ? Laissez couler cinq minutes !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Laisser ouvert 10 minutes pour revendre le métal et le plastique",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [
            "c54_empire_mobilier"
          ],
          "blocks": [],
          "resultText": "Nous avons désormais 400 chaises pliantes et assez d'aluminium pour réparer trois niveaux. Le hall est impraticable.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Boucher le portail en lançant une enclume runique dedans",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 12,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [
            "c54_empire_mobilier"
          ],
          "resultText": "SCHLURP ! Le portail avale l'enclume, fait un petit rot violet et se referme proprement.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Étudier le portail pour cartographier cette dimension absurde",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": -4,
            "savoir": 16
          },
          "unlocks": [
            "c54_empire_mobilier"
          ],
          "blocks": [],
          "resultText": "Fascinant ! D'après la sonde, toute cette galaxie est faite de tables de camping et de tabourets à trois pieds.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c09_pigeons_telepathes",
      "title": "Le Cartel des Pigeons Télépathes",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Des pigeons mutants de la taille d'un scooter planent au-dessus de la mine. Ils projettent directement dans nos têtes : « ROUCOULONS UN ACCORD : DONNEZ LES MIETTES ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Des pigeons géants qui livrent des nouvelles ? Signons tout de suite !",
        "general": "Papier alu sur tous les casques ! Aucun volatile ne lira mes mots de passe !",
        "tribun": "Ils nous font mal au crâne à roucouler en stéréo, fais quelque chose vite !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Négocier un pacte : des biscuits secs contre des infos de la surface",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [
            "c55_poste_pigeon"
          ],
          "blocks": [],
          "resultText": "Le Chef Pigeon hoche gravement la tête. Ils nous transmettent aussitôt la carte météo des tempêtes laser !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Distribuer des casques en aluminium pour bloquer leur télépathie",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [
            "c55_poste_pigeon"
          ],
          "resultText": "Plus aucune voix de pigeon dans nos têtes ! Par contre, tout l'équipage ressemble à des pommes de terre au four.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur diffuser en boucle une chanson pénible par télépathie inverse",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 8,
            "tresor": 0,
            "armee": -6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les pigeons fuient à tire-d'aile en se tenant le crâne. Les mineurs rigolent, même si la chanson reste dans nos têtes aussi.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c10_squelettes_syndicat",
      "title": "Syndicat des Squelettes Casqués",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une armée de squelettes réanimés par la foudre arcanique débarque devant la mine... avec des pancartes. Ils refusent de nous attaquer tant qu'on ne leur fournit pas de casques de chantier.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Des ouvriers qui ne mangent pas et ne réclament qu'un casque jaune ? Embauchés !",
        "tribun": "Les mineurs vivants craignent la concurrence déloyale des morts-vivants !",
        "general": "Des squelettes dans mes galeries ? Hors de question, on ne sait jamais où ils perdent leurs doigts !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur offrir des casques et les embaucher pour creuser les tunnels durs",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [
            "c56_greve_squelettes"
          ],
          "blocks": [],
          "resultText": "Incroyable rendement ! Ils ne dorment jamais et creusent en rythme en faisant claquer leurs côtes.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lancer un os géant très loin vers la colline opposée",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "c56_greve_squelettes"
          ],
          "resultText": "Toute l'armée part en courant après le fémur de mammouth. Un peu insultant pour eux, mais très efficace.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Les inviter à débattre de leurs droits avec Médiateur Milo",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -6,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Après quatre heures de réunion, les squelettes repartent émus en nous offrant une vieille malle de trésors.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c11_ver_distributeur",
      "title": "Le Ver Secoue la Mine",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un ver géant des profondeurs a enroulé la mine et la secoue violemment comme un distributeur automatique dont le paquet de chips serait resté coincé !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Secouer mon abri comme une canette ?! Harponnez-moi cet asticot géant !",
        "chanceliere": "Si une caisse de barres périmées nous évite 40 000 boulons de réparations, jetez-la !",
        "archimage": "Sa carapace résonne à 42 Hz : un coup de foreuse et il éclate de rire."
      },
      "choices": [
        {
          "id": "a",
          "label": "Éjecter une caisse de barres protéinées par la trappe à déchets",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [
            "c57_ver_fidele"
          ],
          "blocks": [],
          "resultText": "GLOUPS ! Le ver avale la caisse, fait un petit clin d'œil aveugle et repose la mine presque droite.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Faire vibrer nos foreuses sur une fréquence qui le chatouille",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le ver géant se met à glousser sous terre, lâche la mine et roule sur le dos dans la caverne voisine.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Tirer un harpon-grappin sur sa carapace pour récolter ses écailles",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -8,
            "tresor": 12,
            "armee": 6,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "c57_ver_fidele"
          ],
          "resultText": "On récupère 200 kilos d'écailles blindées ! Par contre, la secousse a vidé toutes les étagères des dortoirs.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c12_cactus_marcheurs",
      "title": "Siège des Cactus Marcheurs",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Une forêt entière de cactus géants sur pattes vient d'encercler la colline. Ils avancent de deux pas dès qu'on détourne le regard et refusent d'expliquer ce qu'ils veulent.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Des cactus qui jouent à Un-Deux-Trois-Soleil ! Si on les arrose à l'éther, ça va être grandiose.",
        "general": "Douze caméras pointées dessus, personne ne cligne des yeux !",
        "tribun": "Il paraît que le jus de cactus mutant redonne la pêche pour toute la semaine..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les arroser avec notre engrais à l'éther pour calmer le jeu",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [
            "c58_cactus_rock"
          ],
          "blocks": [],
          "resultText": "Les cactus fleurissent en fluo et décident de rester planter leur tente tout autour du périmètre.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Lancer un duel de regards fixe avec des caméras 24h/24",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pendant trois jours, aucun cactus ne bouge d'un millimètre. Au quatrième jour, ils craquent et partent ailleurs.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Couper quelques bras de cactus pour cuisiner une compote piquante",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 8,
            "tresor": 10,
            "armee": -8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "c58_cactus_rock"
          ],
          "resultText": "La compote a un goût de citron-tonnerre incroyable ! Mais les cactus nous lancent des épines rageuses pendant une heure.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c13_rats_bourse",
      "title": "La Bourse aux Boulons des Rats",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Des rats géants en gilet de costume ont installé un marché financier devant le sas. Ils crient « ACHÈTE DU CUIVRE ! VENDS DU CAOUTCHOUC ! » et nous proposent d'investir nos stocks.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Leurs courbes de rendement sont impeccables ! Et un rat en cravate, ça inspire confiance.",
        "general": "Des rongeurs géants qui spéculent sur nos munitions ? Expulsion immédiate !",
        "bouffon": "Mets tout sur Fromage-Tech, qu'est-ce qui pourrait mal tourner ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Investir trois caisses de piles dans leur fonds « Fromage-Tech »",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -2,
            "tresor": 14,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [
            "c59_krach_boulons"
          ],
          "blocks": [],
          "resultText": "JACKPOT ! Le cours du boulon explose ! Les rats nous serrent la main avec leurs petites pattes manucurées.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur louer un stand climatisé dans le sas contre une taxe fixe",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": -4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Revenu stable garanti, même si le hall résonne désormais de couinements boursiers de 9h à 17h.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Fermer leur bourse sauvage et saisir leurs calculatrices",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [
            "c59_krach_boulons"
          ],
          "resultText": "Les rats replient leurs tableaux en criant « ATTEINTE AU LIBRE MARCHÉ ! » et déménagent dans le cratère voisin.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c14_lune_bavarde",
      "title": "La Lune qui Fait Parler les Pierres",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Une Lune de Sang violette brille dehors : soudain, tous les cailloux de la mine se mettent à parler ! Les murs critiquent notre déco et le gravier commente nos chaussures.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Ces pierres ont 300 millions d'années ! Elles connaissent chaque secret du sous-sol !",
        "tribun": "Un galet vient de dire que ma coupe de cheveux date du Crétacé. J'exige des bouchons d'oreilles !",
        "general": "Si un mur me contredit encore une fois, je le passe au marteau-piqueur."
      },
      "choices": [
        {
          "id": "a",
          "label": "Interroger les vieilles roches sur l'emplacement des filons secrets",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 10,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [
            "c60_conseil_cailloux"
          ],
          "blocks": [],
          "resultText": "Un bloc de granit bavard nous révèle deux veines de cristal pur... en échange d'un peu de polissage.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Distribuer des casques anti-bruit à tout l'équipage",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": 4,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "c60_conseil_cailloux"
          ],
          "resultText": "Quel calme ! Les murs continuent de râler en silence pendant que les mineurs travaillent en paix.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Bannir les cailloux les plus insolents dans le broyeur à gravier",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 10,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les autres roches se taisent net par respect... mais le gravier obtenu chuchote encore des petites blagues.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c15_voyageur_amnese",
      "title": "Le Voyageur du Futur Amnésique",
      "category": "Choix du Cœur",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un éclair bleu frappe le réfectoire : un voyageur en combinaison chromée apparaît et crie « VITE, IL FAUT EMPÊCHER LE... euh... zut, j'ai oublié quoi ! Un truc avec un canard ? »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Sa montre temporelle vaut de l'or ! Aidons-le à se souvenir de sa mission !",
        "general": "Un inconnu qui débarque en éclair bleu dans ma cantine sans badge ? Confiscation !",
        "bouffon": "Demande-lui si on a enfin réparé l'ascenseur dans le futur !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui servir un chocolat chaud et l'aider à retrouver la mémoire",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": -4,
            "savoir": 10
          },
          "unlocks": [
            "c61_paradoxe_mardi"
          ],
          "blocks": [],
          "resultText": "Il griffonne des équations sur une serviette et se souvient soudain que « mardi prochain va être très bizarre ».",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Confisquer sa montre temporelle pour la sécurité de l'abri",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -6,
            "tresor": 4,
            "armee": 12,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [
            "c61_paradoxe_mardi"
          ],
          "resultText": "Il repart furieux à pied vers la surface, mais Krag dispose désormais d'un gadget qui rembobine les cafouillages de 5 secondes.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Lui demander simplement les numéros gagnants de la tombola du vendredi",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 8,
            "armee": -8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il donne les bons numéros ! Tout le monde gagne un paquet de piles, mais la faille temporelle gronde un peu.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c16_chevaliers_donjon",
      "title": "Les Chevaliers du Mauvais Siècle",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Une douzaine de chevaliers en armure sortent d'un brouillard magique devant le sas. Ils pointent leurs épées sur nos néons et crient : « SUS AU DONJON DE MÉTAL ET À SON SORCIER ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Armures en fer pur face à mon électro-aimant de levage ? Le combat est plié en 2 secondes.",
        "archimage": "Laisse-moi mettre ma cape lumineuse ! J'ai toujours rêvé de donner une quête épique !",
        "tribun": "Ils ont l'air perdus les pauvres, offrons-leur un repas chaud !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Jouer le jeu : Vex fait le grand sorcier et leur confie une quête bidon",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [
            "c62_tournoi_sas"
          ],
          "blocks": [],
          "resultText": "Éblouis par les fumigènes de Vex, ils prêtent serment et partent chercher la « Clé de 12 Légendaire » dans les collines.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Utiliser un gros aimant industriel pour coller leurs armures au mur",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [
            "c62_tournoi_sas"
          ],
          "resultText": "SCHLANK ! Douze chevaliers suspendus à deux mètres du sol. Ils promettent de rester sages si on coupe le courant.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Les inviter à la cantine pour échanger leurs épées contre des pioches",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 8,
            "tresor": 10,
            "armee": -8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils trouvent notre purée déshydratée « fort chevaleresque » et nous laissent deux boucliers en acier massif.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c17_trou_noir_poche",
      "title": "Un Trou Noir dans le Placard",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Un mini trou noir de la taille d'une orange flotte dans le placard à balais. Il a déjà avalé trois seaux, une paire de bottes et le classeur des factures en retard.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Il a avalé nos factures en retard ? Gardons-le près de la comptabilité !",
        "archimage": "Une singularité domestique ! Si on lui donne des livres, on va percer les secrets de l'univers !",
        "general": "Un trou noir dans le placard à balais, c'est NON. Bocal blindé et dehors !"
      },
      "choices": [
        {
          "id": "a",
          "label": "L'utiliser comme poubelle ultime pour nos déchets toxiques",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": -4,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La mine n'a jamais été aussi propre ! Seul souci : le trou noir grossit d'un millimètre à chaque sac avalé.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Le nourrir de vieux manuels techniques pour voir ce qu'il recrache",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": -4,
            "savoir": 16
          },
          "unlocks": [
            "c63_trou_noir_savant"
          ],
          "blocks": [],
          "resultText": "BIZARRE ! Le trou noir avale nos manuels et se met à ronronner en émettant des équations en morse lumineux.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "L'enfermer dans un bocal à cornichons blindé et l'expulser dehors",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 14,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [
            "c63_trou_noir_savant"
          ],
          "resultText": "Ouf ! Le bocal part rouler dans le ravin extérieur où il aspire poliment un buisson de ronces mutantes.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c18_cone_sacre",
      "title": "Le Culte du Cône de Chantier",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Des voyageurs en capes orange ont installé un autel devant la mine autour d'un vieux cône de chantier en plastique. Ils chantent « RESPECTE LA DÉVIATION ! » et veulent convertir nos mineurs.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Déplace le cône de 300 mètres ! C'est un tour de magie logistique absolu !",
        "chanceliere": "J'ai douze panneaux rouillés qui traînent au fond du dépôt. C'est le moment de liquider !",
        "tribun": "Ils prônent la prudence et les gilets réfléchissants : c'est le culte le plus sûr de l'apocalypse !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur prêter nos gilets fluo pour une cérémonie officielle",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -6,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [
            "c64_cathedrale_fluo"
          ],
          "blocks": [],
          "resultText": "Tout le monde brille dans le noir et l'ambiance est folle ! Même Krag avoue que la visibilité dans les couloirs s'est améliorée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur vendre nos vieux panneaux « Travaux » à prix d'or",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 0,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils pleurent de joie devant un panneau « Chaussée déformée » et paient rubis sur l'ongle en piles neuves.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Déplacer leur cône sacré de 300 mètres vers la gauche pendant la nuit",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -4,
            "tresor": 2,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [
            "c64_cathedrale_fluo"
          ],
          "resultText": "Au matin, tout le culte suit docilement la nouvelle déviation et dégage notre entrée sans un seul cri.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c19_kraken_nuages",
      "title": "Le Kraken dans les Nuages d'Orage",
      "category": "Crise",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un calamar géant volant flotte dans l'orage au-dessus de la mine. Ses tentacules électriques descendent comme des éclairs pour voler nos antennes radio !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "archimage": "Un céphalopode bio-électrique ! Branchons le paratonnerre, c'est énergie gratuite !",
        "general": "Fusées au citron : rien ne fait fuir un calamar volant plus vite !",
        "chanceliere": "Sacrifions l'antenne cassée du toit, elle ne captait plus que de la friture."
      },
      "choices": [
        {
          "id": "a",
          "label": "Installer un paratonnerre géant relié à nos batteries centrales",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BZZZT ! Le Kraken prend une décharge en retour, lâche l'antenne et nous laisse 100 % de charge électrique !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Lui sacrifier une vieille antenne rouillée en guise de jouet",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ravi, le Kraken s'envole dans les nuages en faisant tourner l'antenne comme un bâton de majorette.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Tirer des fusées éclairantes goût citron dans le nuage",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le Kraken déteste le citron ! Il lâche un nuage d'encre violette (qui teint la colline) et file vers l'océan.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c20_tornade_requins",
      "title": "Tornade de Requins-Cristaux",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Alerte météo absurde : une tornade tourbillonne dehors, remplie de requins en cristal vivant qui rebondissent sur le blindage du sas en faisant « DING-DONG ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "general": "On ferme tout, on met les casques et on attend que la météo redevienne normale !",
        "chanceliere": "Ces requins sont faits de quartz pur à 98 % ! Sortez les filets !",
        "bouffon": "C'est le meilleur spectacle de l'année ! Vends du pop-corn près du hublot !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir des filets aimantés pour capturer deux requins de cristal",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": -6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Jackpot minéral ! Les requins se figent en magnifiques statues de quartz pur dès qu'on les prive de vent.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Activer les volets blindés et attendre la fin de la tempête au chaud",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "DING ! DONG ! Pendant deux heures on se croirait dans une cloche géante, mais pas une rayure sur le sas.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Organiser un concours de pronostics aux hublots pour détendre l'équipe",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 2,
            "armee": -8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde applaudit les figures acrobatiques des requins volants. Un aileron raye quand même le périscope.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c21_fantome_critique",
      "title": "Le Fantôme Critique Culinaire",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un spectre en toque blanche traverse les murs de la cantine en gémissant : « TROP CUIT ! MANQUE DE SEL ! ». Il hante le micro-ondes et démoralise nos cuisiniers.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "tribun": "Si un fantôme peut améliorer la purée de la cantine, je vote pour lui tout de suite !",
        "archimage": "Un spectre de classe 4 ! Mon aspirateur ectoplasmique attendait ce moment depuis des mois !",
        "chanceliere": "Pas question d'acheter des truffes pour un fantôme : rations froides pour tout le monde !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui confier la direction de la cantine pendant une semaine",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": -2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable ! Grâce à ses conseils spectraux, la purée en poudre devient un chef-d'œuvre étoilé. Par contre il réclame du safran.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'aspirer dans l'aspirateur à ectoplasme bricolé par Vex",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": -4,
            "tresor": 2,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "FWWOOOMP ! Le fantôme est capturé dans un bocal où il continue de noter nos repas avec des petits cartons.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Le vexer en servant uniquement des rations froides pendant 3 jours",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -10,
            "tresor": 12,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Outré par tant de barbarie culinaire, le spectre quitte la mine en claquant la porte. Les mineurs font grise mine.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c22_volcan_fondue",
      "title": "Le Volcan qui Crache de la Fondue",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Un petit volcan vient de pousser à 200 mètres du sas. Au lieu de lave classique, il crache une pâte jaune fumante qui sent exactement la fondue au fromage... mais qui dissout le fer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "archimage": "Une réaction chimique fascinante ! On peut chauffer la mine gratuitement pendant six mois !",
        "general": "Fromage ou pas, si ça dissout l'acier, on creuse une tranchée tout de suite !",
        "tribun": "Toute l'équipe a faim rien qu'en sentant l'odeur par la ventilation..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Creuser une rigole pour détourner la coulée vers le ravin",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 12,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Travail de titan ! La coulée filante glisse dans le canyon où elle forme un lac jaune qui fait gargouiller tous les ventres.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Analyser la coulée pour en faire un carburant géothermique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": 8,
            "armee": -8,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génie ! Cette lave-fondue fait tourner nos turbines à plein régime, même si toute la mine sent désormais le chalet de ski.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Construire un mur de briques en utilisant nos caisses de réserve",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le barrage tient bon ! Nos stocks de briques ont fondu, mais les bottes des mineurs sont intactes.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c23_licorne_metal",
      "title": "La Licorne Mutante Métallique",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Une licorne blanche majestueuse trotte devant nos caméras... sauf que sa corne est une tronçonneuse vrombissante et qu'elle découpe nos panneaux solaires en forme de cœurs !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "bouffon": "Une licorne-tronçonneuse ! On la garde, on l'appelle « Paillette » et on lui donne un casque !",
        "chanceliere": "Mes panneaux solaires en forme de cœur produisent 40 % d'électricité en moins ! Chassez-la !",
        "general": "Règle n°1 de la surface : si c'est mignon mais motorisé, on reste derrière le blindage."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui offrir un vieux bloc de ferraille pour qu'elle sculpte ailleurs",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elle sculpte un magnifique cheval en tôle devant le sas et repart au galop dans un nuage de paillettes d'acier.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lancer un lasso magnétique pour l'adopter comme foreuse de luxe",
          "shortHint": "Sécurité -",
          "effects": {
            "peuple": 4,
            "tresor": 10,
            "armee": -10,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elle nous creuse une galerie neuve en trois minutes ! Bon, elle a aussi redécoré le bureau de Krag en dentelle.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Déclencher un bruit de klaxon d'éléphant pour l'effrayer",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": 2,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "POUÊÊÊT ! La licorne fait un bond de huit mètres et disparaît derrière les dunes en faisant vrombir sa corne.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c24_ere_glaciaire",
      "title": "Le Frigo Cosmique Resté Ouvert",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "En dix minutes, la température dehors passe de +40°C à -60°C ! Pip a vu une porte géante blanche ouverte dans les nuages avec un panneau « MERCI DE REFERMER ».",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Il gèle à pierre fendre ! Mets le chauffage à fond avant qu'on transforme le dortoir en igloo !",
        "chanceliere": "Si on grille nos piles maintenant, on aura froid toute l'année. Couvertures pour tous !",
        "archimage": "Fermer une porte céleste avec un drone ? C'est fou, donc j'approuve !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Pousser le chauffage central à fond en brûlant nos piles de secours",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 12,
            "tresor": -12,
            "armee": 2,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il fait 22°C dans les galeries et tout le monde sirote un thé chaud pendant que des stalactites géantes poussent sur le sas.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Envoyer un drone-grappin claquer la porte dans les nuages",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "CLAC ! Le drone réussit à fermer la porte géante avant de tomber en glaçon. Le soleil revient aussitôt !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Distribuer des couvertures et rationner le chauffage par zones",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les réserves sont intactes, mais les mineurs grelottent tellement que leurs dents jouent du xylophone.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c25_gravite_inverse",
      "title": "Mardi en Gravité Inversée",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Une onde gravitationnelle traverse la planète : toutes les 15 minutes, la gravité s'inverse ! Les chaises, les pioches et le ragoût de la cantine collent au plafond.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "bouffon": "On ne vit une gravité inversée qu'une fois ! Sors les matelas et faisons des loopings !",
        "archimage": "Avec des bottes magnétiques, on résout le problème avec classe et science !",
        "chanceliere": "Ce n'est pas parce que le plafond est en bas qu'on va rater nos quotas de minerai."
      },
      "choices": [
        {
          "id": "a",
          "label": "Attacher tout le monde avec des harnais et continuer le boulot au plafond",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -8,
            "tresor": 12,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Productivité intacte ! Par contre, travailler la tête en bas donne le hoquet à la moitié de l'atelier.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Bricoler des bottes magnétiques en urgence au labo",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "KLONK-KLONK ! Tout l'équipage marche fièrement au sol... jusqu'à ce que deux mineurs restent collés l'un à l'autre.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Décréter la journée « Piscine à Mousse et Acrobaties »",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -8,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Meilleur mardi de l'histoire de la mine ! Tout le monde rebondit entre les murs avec des matelas.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c26_soleil_neon",
      "title": "Le Soleil Clignote Comme un Néon",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Le ciel passe du jour à la nuit toutes les trois secondes avec un gros « BZZT-CLIC » cosmique. Les plantes dehors sont confuses et nos panneaux solaires font une crise de nerfs.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Un soleil en faux contact ! Mon stabilisateur va adorer ce défi !",
        "tribun": "Si on les fait pédaler toute la journée, ils vont nous faire la tête pendant une semaine.",
        "general": "Les clignotements aveuglent mes capteurs extérieurs ! Priorité à la stabilité !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Installer un stabilisateur électrique géant sur nos panneaux",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 0,
            "tresor": -8,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le courant redevient parfaitement lisse ! Vex en profite même pour inventer la batterie stroboscopique.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Couper le solaire et basculer sur les vélos-dynamos des habitants",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les mineurs pédalent en râlant pendant 6 heures, mais nos lampes ne clignotent pas une seule fois !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Profiter du clignotement pour organiser une soirée disco souterraine",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Boule à facettes géante sous le hublot blindé ! Le moral grimpe en flèche, même si la garde somnole.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c27_pluie_grenouilles",
      "title": "Averse de Grenouilles en Armure",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Il pleut littéralement des grenouilles équipées de mini-casques métalliques ! Elles rebondissent sur le toit en criant « CROA-CHARGEZ ! » et bouchent nos gouttières.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "general": "Des amphibiens casqués qui tombent du ciel ? Souffleur à pleine puissance !",
        "chanceliere": "J'ai analysé un mini-casque : c'est du titane de luxe. Ramassez-moi tout ça !",
        "tribun": "Elles sont minuscules et trop mignonnes avec leurs casques, adoptons-les dans la serre !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortir les parapluies blindés et les récupérer pour la mare de la serre",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elles mangent tous les moustiques mutants de la mine ! Le soir, elles montent la garde autour des tomates.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Activer le grand souffleur d'air comprimé sur le toit",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "WHOOOOSH ! Les grenouilles blindées s'envolent en parachute vers la vallée voisine en saluant poliment.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Récupérer leurs mini-casques tombés pour fondre de l'alliage rare",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "C'est du titane elfique pur ! On en tire assez de métal pour renforcer dix pioches.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c28_croisade_propre",
      "title": "La Croisade des Robots-Aspirateurs",
      "category": "Sécurité",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Quarante robots-aspirateurs de la surface ont fusionné en un tank chromé qui crie : « POUSSIÈRE DÉTECTÉE ! ÉRADICATION DU DÉSORDRE ! ». Il fonce sur notre tas de minerai !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "bouffon": "Rien n'arrête un robot-aspirateur sauf un paquet de paillettes. Fais-moi confiance !",
        "chanceliere": "Si cet engin range le dortoir gratuitement, je lui ouvre la porte avec un tapis rouge.",
        "archimage": "Un essaim auto-assemblé ! Laisse-moi lui installer notre filtre à poussière !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Répandre un kilo de paillettes sur son chemin pour le distraire",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le tank-aspirateur panique devant les paillettes impossibles à aspirer et tourne en rond pendant trois jours !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui ouvrir le dortoir des apprentis pour qu'il fasse le ménage gratuitement",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -8,
            "tresor": 12,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le dortoir brille comme un sou neuf ! Par contre, il a aussi aspiré six paires de chaussettes et un jeu de cartes.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Le reprogrammer pour qu'il nettoie nos conduits de ventilation",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": 2,
            "armee": -6,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'air de la mine n'a jamais été aussi pur ! Le robot ronronne de bonheur en aspirant la suie.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c29_mammouth_couloir",
      "title": "Un Mammouth dans le Couloir B",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "En forant une poche de glace ancienne, nos mineurs ont décongelé un mammouth laineux bien vivant ! Il est coincé dans le couloir B, grelotte et renifle nos sandwiches.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "On ne va quand même pas mettre un mammouth qui grelotte à la porte ! Adoptons-le !",
        "chanceliere": "Cette laine préhistorique vaut une fortune en isolation thermique ! Sors les ciseaux !",
        "general": "Un pachyderme de 6 tonnes dans un couloir de 3 mètres, c'est un bouchon tactique. Dehors !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Le garder comme mascotte-chauffage dans la grande salle",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde l'appelle « Bouboule » ! Il adore les carottes et réchauffe tout le réfectoire grâce à sa fourrure.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui ouvrir un tunnel vers la surface avec une écharpe géante",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il sort en barrissement joyeux dans la plaine. Les Ferrailleurs qui rôdaient dehors détalent en le voyant !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Le tondre délicatement pour fabriquer des pulls anti-radiation",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 4,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "40 kilos de laine préhistorique ultra-isolante ! Le mammouth a l'air un peu vexé avec sa coupe courte.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c30_spores_drama",
      "title": "Spores de Mélodrame",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un nuage rose s'infiltre par un joint : toute personne qui le respire parle soudain comme dans une tragédie théâtrale ! Un mineur vient de pleurer 20 minutes sur un écrou tombé.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Des grenades à mélodrame ? Imagine des pillards en train de sangloter sur la beauté d'un caillou !",
        "bouffon": "Laisse-les jouer une pièce ! Le Capitaine Krag en poète tragique, ça vaut tout l'or du monde !",
        "chanceliere": "On perd trois heures de travail à chaque tirade ! Ventilez-moi ça !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lancer la ventilation à fond et distribuer des pastilles à la menthe",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« ADIEU, CRUEL NUAGE ! » En une heure, tout le monde retrouve sa voix normale (et un peu de honte).",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "En profiter pour monter une pièce de théâtre épique au réfectoire",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -4,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Triomphe absolu ! « La Vengeance de la Pioche Perdue » reçoit une standing ovation de dix minutes.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Récolter ces spores en flacons pour les balancer sur nos ennemis",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -2,
            "armee": 12,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Arme non-létale de génie ! Au prochain raid, les assaillants passeront une heure à réciter des poèmes sur leur enfance.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c31_ascenseur_philo",
      "title": "L'Ascenseur Devenu Philosophe",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Suite à une surtension magique, notre ascenseur principal refuse de monter ou descendre tant qu'on ne lui a pas répondu à une question existentielle : « Mais pourquoi creusons-nous ? »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Un ascenseur conscient qui fait de la philosophie ! C'est un joyau intellectuel !",
        "general": "Un coup de clé de 32 sur le boîtier relais, ça règle toutes les crises existentielles.",
        "tribun": "Il y a 18 étages d'escaliers ! Par pitié, ne nous fais pas monter à pied !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Débattre calmement avec lui pendant une heure pour le convaincre",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Convaincu que « creuser, c'est chercher la lumière intérieure », il repart en douceur en récitant des haïkus.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Le redémarrer à coups de clé à molette (méthode Krag)",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 10,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "CLANG ! Il s'arrête net de philosopher et refonctionne... mais il soupire très fort à chaque étage.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Prendre les escaliers le temps qu'il finisse sa crise d'adolescence",
          "shortHint": "Habitants -",
          "effects": {
            "peuple": -10,
            "tresor": 8,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde a des mollets en béton au bout de trois jours, et l'ascenseur s'ennuie tellement qu'il redémarre tout seul.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c32_vampire_neon",
      "title": "Un Vampire Ébloui au Sas",
      "category": "Choix du Cœur",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Un vampire aristocratique en cape noire frappe au sas avec des lunettes de soleil triples. Il fuit les soleils radioactifs de la surface et demande l'asile... dans notre réserve la plus sombre.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Un vigile qui voit dans le noir, ne dort pas la nuit et ne réclame pas de salaire ? Je signe !",
        "tribun": "Il est très poli et il a dit qu'il ne buvait que du jus de betterave désormais !",
        "chanceliere": "Nos projecteurs halogènes consomment une fortune, mieux vaut un accord économique."
      },
      "choices": [
        {
          "id": "a",
          "label": "L'héberger dans la cave noire en échange de sa garde nocturne",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pacte parfait ! Il dort le jour dans un placard et effraie tous les rôdeurs de nuit en se transformant en chauve-souris.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui offrir un parapluie anti-UV et de la soupe à la tomate",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": -2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Très chic ! Il repart en saluant respectueusement et nous laisse une vieille montre en or qui brille dans le noir.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Allumer les projecteurs halogènes à 10 000 watts pour le faire fuir",
          "shortHint": "Science & Magie -",
          "effects": {
            "peuple": -6,
            "tresor": 4,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« MES YEUX ! QUEL MANQUE DE SAVOIR-VIVRE ! » Il s'envole en fumant légèrement comme un grille-pain.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c33_formulaire_b42",
      "title": "Démolition Galactique : Formulaire B-42",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Un croiseur alien géant diffuse dans le ciel : « Cette planète va être détruite dans 10 minutes pour bâtir un rond-point cosmique. Sauf si vous présentez le formulaire B-42 tamponné. »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "J'ai gardé 14 classeurs de reçus de boulons depuis 10 ans : aucun alien ne survit à cette lecture !",
        "archimage": "Avec un tampon encreur violet et du jargon juridique, on les bloque pendant mille ans.",
        "general": "On ne négocie pas avec des démolisseurs spatiaux ! Boucliers à 100 % !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Fabriquer un faux formulaire B-42 ultra-crédible avec trois tampons",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": -4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'inspecteur alien examine le faux pendant 4 minutes, hoche la tête avec respect et décale le chantier d'un siècle !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Leur envoyer notre vrai dossier d'impôts de 800 pages en pièce jointe",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 6,
            "tresor": 10,
            "armee": -4,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Leur ordinateur administratif surchauffe à la page 412 ! Le croiseur repart en fumant pour consulter son chef.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Démarrer nos boucliers anti-orbite et répondre « Essaye un peu ! »",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -8,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Effrayé par la paperasse d'un « incident armé non déclaré », le capitaine alien renonce et file vers Mars.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c34_rayon_bottes",
      "title": "Le Voleur de Bottes Gauches",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un rayon vert extraterrestre traverse le toit de la mine chaque nuit et aspire uniquement... les bottes gauches ! La moitié de l'équipage sautille à cloche-pied dans les galeries.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Un miroir géant ! Imagine la tête de l'alien qui se fait aspirer son propre pare-chocs !",
        "archimage": "Glissons une caméra dans une botte : on va enfin comprendre la logique de cette espèce !",
        "tribun": "Règle ça vite, les mineurs commencent à avoir des crampes au mollet droit !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Déposer 20 vieilles bottes gauches trouées en offrande dehors",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le rayon aspire joyeusement le tas et laisse tomber en remerciement une caisse de lampes-torches aliens !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Attacher une balise GPS et une caméra dans une botte-appât",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos images révèlent un alien collectionneur à 12 pieds gauches ! Vex capte en prime la fréquence de leur bouclier.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Poser un miroir géant sur le toit pour renvoyer le rayon dans l'espace",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "ZING ! Le rayon rebondit sur la soucoupe et lui aspire sa propre antenne parabolique. Bien fait !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c35_escargot_volcan",
      "title": "L'Escargot de Magma Traverse la Route",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un escargot géant de 15 mètres dont la coquille est un mini-volcan traverse lentement notre route de ravitaillement à 2 cm par heure. Il en a pour trois semaines.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "De l'obsidienne pure qui sort toute seule ? Laissez cet escargot prendre tout son temps !",
        "general": "Notre route logistique est coupée : construisons un pont blindé par-dessus !",
        "bouffon": "Trois feuilles de salade fluo et il vire de bord. Pas besoin de béton !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Construire un pont en acier par-dessus sa coquille",
          "shortHint": "Réserves --",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": 8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chef-d'œuvre d'ingénierie ! Les convois passent au-dessus au chaud pendant que l'escargot continue sa balade.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Tracer une ligne de laitues fluo pour le faire tourner à droite",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ça marche ! L'escargot met 6 heures à effectuer un virage spectaculaire mais dégage enfin la chaussée.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Récolter sa traînée de lave refroidie : c'est de l'obsidienne pure !",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des tonnes d'obsidienne gratuite ! Par contre, les convois ont dû faire un détour dans la boue.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c36_momie_perdue",
      "title": "La Momie qui Cherche le Nil",
      "category": "Choix du Cœur",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une momie antique en bandelettes poussiéreuses frappe poliment au sas avec une carte en papyrus à l'envers. Réveillée par un séisme, elle demande son chemin vers sa pyramide.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Elle est complètement perdue avec sa carte à l'envers ! Aidons-la !",
        "archimage": "Un témoin vivant vieux de 4000 ans ? Invite-la au labo tout de suite !",
        "general": "J'ai vu assez de films d'aventure pour savoir comment finit une momie dans un bunker."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui imprimer un itinéraire GPS et lui offrir un rouleau de scotch neuf",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Émue, la momie répare son coude au gros scotch gris et nous offre un scarabée en or massif avant de partir !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'inviter au labo de Vex pour traduire ses hiéroglyphes anciens",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable ! Ses tablettes contiennent une recette antique de ciment indestructible (et une blague sur les pharaons).",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Refuser l'entrée par peur d'une malédiction de 3000 ans",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 4,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La momie soupire, écrit « ACCUEIL 0/10 » en hiéroglyphes sur le béton et repart dans le désert.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c37_sorcier_vacances",
      "title": "Le Sorcier Retraité en Chemise à Fleurs",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Un archimage barbu en tongs et chemise à fleurs plante son parasol devant le sas. Il explique que l'apocalypse est « super calme pour lire » et propose un sortilège en échange d'un transat.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "C'est un archimage de niveau 99 en tongs ! Un seul cours de sa part vaut dix ans de recherche !",
        "chanceliere": "Un sort de réparation complète gratuit contre une chaise longue ? J'apporte même le coussin !",
        "bouffon": "Fais-le payer ! J'ai trop envie de voir sa blague de vengeance !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui prêter notre meilleur transat contre un sort de réparation totale",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": 4,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "ABRACADABRA ! Tous nos tuyaux se réparent d'un coup ! Par contre, la moitié des machines ont maintenant un motif hawaïen.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui demander un cours express de magie avancée pour Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -8,
            "armee": -2,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Entre deux sirops de grenadine, le vieux sorcier apprend à Vex à léviter les caisses de deux tonnes !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lui facturer l'emplacement camping au tarif apocalypse",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": 4,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il paie en pièces d'or enchantées... mais transforme par taquinerie le casque de Krag en chapeau de paille.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c38_grimoire_spoiler",
      "title": "Le Grimoire qui Spoile Tout",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Nous avons déterré un livre magique qui prédit l'avenir à voix haute... mais il spoile tout sans arrêt : « Demain il pleut des grenouilles ! Et le gâteau de jeudi sera raté ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "general": "Un livre qui annonce les attaques 24h avant ? Je m'en fiche qu'il spoile les romans !",
        "tribun": "Il vient de raconter la fin du film qu'on devait projeter ce soir ! Enfermez-le !",
        "chanceliere": "Vendons-le vite avant qu'il ne révèle son propre prix d'achat !"
      },
      "choices": [
        {
          "id": "a",
          "label": "L'utiliser pour anticiper les raids et protéger la mine",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -6,
            "tresor": 4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus aucune surprise dehors ! Par contre, tout le monde en a marre qu'il révèle la fin de tous les romans du dortoir.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'enfermer dans un coffre insonorisé et ne l'ouvrir qu'en urgence",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 4,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le silence revient ! On entend parfois un léger « Pssst, tu vas marcher sur un boulon ! » à travers l'acier.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Le revendre au plus offrant à la surface (sans mentionner son défaut)",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 2,
            "tresor": 14,
            "armee": -4,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un marchand l'achète une fortune ! Cinq minutes plus tard, on l'entend crier dehors : « ARRÊTE DE ME DIRE QUI VA GAGNER ! »",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c39_imprimante_clones",
      "title": "L'Imprimante 3D Clone le Conseil",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Catastrophe au labo : notre imprimante 3D quantique s'est emballée et vient d'imprimer trois mini-clones de 40 cm du Capitaine Krag ! Ils marchent au pas et donnent déjà des ordres !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "general": "Ces petits gars ont un sens tactique irréprochable ! Donnez-leur des mini-sifflets !",
        "bouffon": "Imprime un mini-Milo ! Un conseil miniature qui se dispute sur un tabouret, c'est du génie !",
        "chanceliere": "La résine quantique coûte un bras : on recycle tout ça immédiatement."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les affecter à la surveillance des conduits d'aération",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Génial ! Avec leur petite taille et leurs voix aiguës autoritaires, aucun rat ni pirate ne passe par les tuyaux !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Débrancher la machine et dissoudre les clones en résine recyclable",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« VOUS REGRETTEREZ CETTE MUTINERIE ! » crient-ils en voix de écureuil avant de redevenir 12 kilos de plastique utile.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Imprimer aussi un mini-Milo pour équilibrer leurs décisions",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les mini-conseillers tiennent désormais des réunions minuscules sur une table basse. Toute la mine adore les regarder.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c40_brouillard_helium",
      "title": "Le Brouillard d'Hélium Géant",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une poche de gaz hélium magique envahit toute la mine ! Impossible de garder son sérieux : même le Capitaine Krag a une voix de canard suraiguë quand il donne l'alerte.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "De l'hélium gratuit pour alléger les wagonnets de minerai ? C'est une économie énorme !",
        "general": "Coupez ce gaz tout de suite ! Personne ne me prend au sérieux quand je couine !",
        "bouffon": "Laisse encore une heure ! J'ai jamais autant ri de ma vie !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Déclencher les purificateurs turbo pour chasser le gaz au plus vite",
          "shortHint": "Réserves -",
          "effects": {
            "peuple": -2,
            "tresor": -10,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les voix graves reviennent en vingt minutes. Krag retrouve son autorité mais interdit à quiconque de reparler de ce matin.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Enregistrer des messages radio pour embrouiller les pirates dehors",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 8,
            "tresor": 2,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Persuadés que la mine est défendue par une armée de lutins surarmés, les pillards font demi-tour en riant nerveusement.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Mettre le gaz en ballons pour soulever nos chariots lourds",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les wagonnets flottent tout seuls au bout d'une ficelle ! Un mineur s'envole légèrement mais on le rattrape au lasso.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c41_pirates_trottinette",
      "title": "Le Gang des Trottinettes-Fusées",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Des bandits post-apocalyptiques en blouson à pics font des dérapages devant le sas sur des trottinettes à réaction ! Ils nous défient à une course pour gagner une caisse de piles.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "bouffon": "Laisse-moi courir contre eux ! J'ai monté deux turbines de séchoir sur mon chariot !",
        "general": "Un bon dos-d'âne en béton armé calme n'importe quelle trottinette supersonique.",
        "chanceliere": "J'ai justement trois bidons d'huile périmée à écouler au prix fort."
      },
      "choices": [
        {
          "id": "a",
          "label": "Relever le défi avec le chariot-fusée customisé par Pip",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 8,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "VROUUUM ! Pip gagne avec un looping accidentel ! Humiliés, les pirates nous laissent leurs casques à flammes.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Poser des dos-d'âne géants devant le sas pendant la nuit",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOING ! BOING ! Trois pirates s'envolent dans les buissons de mousse. Ils promettent de rouler plus prudemment.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Leur vendre du carburant spécial... qui sent la chaussette brûlée",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": 4,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils paient comptant et décollent dans un nuage nauséabond visible à dix kilomètres. Ils ne reviendront pas de sitôt.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c42_tele_survie",
      "title": "Caméras Secrètes : « Survie-Star ! »",
      "category": "Habitants",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "On vient de repérer des drones-caméras aliens qui filment notre mine en direct ! D'après la radio, nous sommes n°1 d'une émission galactique appelée « Les Humains dans le Trou ».",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "bouffon": "On est célèbres dans trois galaxies ! Faisons un numéro de jonglage avec des pioches !",
        "general": "Des caméras ennemies qui filment nos codes de sas ? Brouillage total immédiat !",
        "chanceliere": "S'ils gagnent des milliards sur notre dos, ils vont nous payer nos droits à l'image !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Jouer le jeu et faire des coucous aux caméras pour gagner des dons",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 8,
            "tresor": 14,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les téléspectateurs aliens adorent ! Des parachutes de vivres et de gadgets tombent sur la colline avec des cœurs.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Brouiller toutes les caméras pour protéger notre vie privée",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Écran noir dans toute la galaxie ! Nos secrets sont saufs, même si Pip est déçu de rater sa gloire interplanétaire.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Exiger des droits d'auteur galactiques via l'antenne radio",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": -2,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La production alien panique devant nos avocats improvisés et nous envoie trois manuels de technologie spatiale !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c43_plantes_diplome",
      "title": "Les Plantes Carnivores Snobs",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Les plantes carnivores mutantes de la serre ont évolué : elles refusent désormais d'être arrosées par quiconque n'a pas « un diplôme de botanique ou un nœud papillon ».",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "tribun": "Un petit nœud papillon en papier crépon, ça ne coûte rien et ça fait rire toute la serre !",
        "archimage": "Des plantes capables de lire un diplôme ? Je leur décerne un doctorat sur-le-champ !",
        "chanceliere": "Ce sont des salades avec des dents, pas des princesses ! Au régime sec !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Mettre des nœuds papillon en papier à tous les jardiniers",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Enchantées par tant d'élégance, les plantes produisent des fruits géants délicieux et ne mordent plus aucun doigt !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Imprimer des diplômes fantaisistes signés par Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": 2,
            "armee": -2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les plantes examinent les diplômes avec leurs tiges-lunettes et applaudissent de toutes leurs feuilles !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Leur couper l'engrais jusqu'à ce qu'elles redeviennent modestes",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Au bout de deux jours de régime sec, elles rentrent leurs crocs et acceptent enfin l'eau du robinet sans chichi.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c44_taupes_metro",
      "title": "Les Taupes Creusent un Métro",
      "category": "Surface",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "BOUM ! Une foreuse géante perce notre mur du niveau -4 : des taupes mutantes en casquette de chef de gare creusent la « Ligne 3 du Métro Souterrain » pile à travers notre dortoir !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "chanceliere": "Un péage souterrain automatique ? C'est le meilleur modèle économique de l'apocalypse !",
        "tribun": "Une station de métro directement dans la mine ! Imagine les sorties le week-end !",
        "general": "Un tunnel ouvert vers tout le sous-sol ? C'est une autoroute pour les intrus ! Mur en titane !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Négocier un arrêt « Station La Mine » pour voyager partout sous terre",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 8,
            "tresor": 12,
            "armee": -8,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Superbe ! Un train-taupe passe toutes les heures et nous relie aux autres abris. Bon, ça klaxonne un peu la nuit.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Dévier leur tunnel avec un mur en titane renforcé",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -8,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "KRRRING ! La foreuse des taupes ricoche et tourne à droite vers la caverne vide. Nos dortoirs restent calmes.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur vendre des tickets de péage pour traverser notre sous-sol",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 2,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chaque rame paie 50 boulons au passage ! Seul inconvénient : les mineurs doivent regarder à gauche et à droite pour aller déjeuner.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c45_meteorites_pub",
      "title": "Pluie de Météorites Sponsorisées",
      "category": "Crise",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Des météorites tombent autour de la colline... mais en explosant, elles projettent des hologrammes publicitaires géants de l'Ancien Monde : « ACHETEZ DU DENTIFRICE TURBO ! »",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 6,
      "advice": {
        "archimage": "Des projecteurs holographiques gratos ? Piratons-les pour détourner les curieux !",
        "chanceliere": "Du fer stellaire gratuit tombé du ciel : mets des bouchons d'oreilles et va ramasser !",
        "tribun": "Ce jingle de dentifrice tourne en boucle depuis 3 heures, on va tous devenir fous !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Récupérer le minerai stellaire des cratères malgré les pubs hurlantes",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des kilos de métal météoritique pur ! L'équipe revient avec les oreilles qui bourdonnent du jingle de dentifrice.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Détruire les projecteurs holographiques au lance-pierre magnétique",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "PAF ! PAF ! Le silence nocturne revient sur la colline sous les applaudissements des dortoirs.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Pirater les hologrammes pour diffuser un panneau « Mine Fermée, Allez Ailleurs »",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": 2,
            "armee": 8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Malin ! Tous les pillards qui approchent voient une pub géante pour une autre colline à 20 km et changent de route !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c46_kaiju_grognon",
      "title": "Réclamation du Kaiju Mal Réveillé",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Le Kaiju que nous avons réveillé au klaxon revient devant le sas ! Il tient un gros rocher au-dessus de notre antenne et fixe la porte d'un air profondément vexé.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 2,
      "advice": {
        "archimage": "Les ultrasons à 18 kHz chatouillent le ventre des reptiles géants. Succès garanti !",
        "general": "On ne s'excuse pas devant un lézard de 60 mètres ! Feux d'artifice à volonté !",
        "tribun": "Un peu de politesse coûte moins cher qu'une antenne neuve !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui présenter des excuses officielles au mégaphone avec un coussin géant",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il renifle le coussin géant, pose le rocher gentiment à côté et repart faire sa sieste trois collines plus loin.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Déployer notre rayon grattoir à ultrasons sur son ventre",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 6,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le monstre remue la patte arrière de plaisir, lâche son rocher et s'endort instantanément !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Tirer un feu d'artifice complet pour l'intimider une bonne fois pour toutes",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -8,
            "armee": 14,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "BOOM-CRACK ! Ébloui, le Kaiju bat en retraite en se couvrant les yeux. L'antenne est sauve !",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c47_kaiju_mascotte",
      "title": "Le Kaiju S'Assoit sur Nos Visiteurs",
      "category": "Habitants",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Notre Kaiju-mascotte adore tellement nos berceuses qu'il monte la garde devant la mine... mais il a tendance à s'asseoir affectueusement sur les marchands qui approchent !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 2,
      "advice": {
        "bouffon": "Envoie la berceuse chez les pillards ! Qu'il aille s'asseoir sur leurs buggies !",
        "chanceliere": "Des visites touristiques autour d'un Kaiju ? Ça va remplir les caisses en un éclair !",
        "tribun": "Un simple panneau et une cloche, et tout le monde vit en harmonie avec le gros lézard."
      },
      "choices": [
        {
          "id": "a",
          "label": "Installer un panneau « Attention au Kaiju Affectueux » et une cloche",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les visiteurs sonnent désormais la cloche, le Kaiju se décale poliment et plus personne n'est aplati !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Organiser des visites guidées payantes autour du monstre endormi",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 14,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Succès touristique total ! Les voyageurs paient en piles pour faire un selfie devant ses narines fumantes.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Le guider doucement vers le camp des pillards avec une enceinte mobile",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": 2,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le Kaiju va faire sa sieste pile sur le garage des pirates ! On a la paix pour tout le trimestre.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c48_fourriere_galactique",
      "title": "La Fourrière Galactique Débarque",
      "category": "Surface",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Suite au sabot posé sur l'OVNI, une dépanneuse spatiale géante avec gyrophares bleus arrive ! L'agent galactique nous réclame une amende pour « entrave à la circulation interstellaire ».",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 2,
      "advice": {
        "general": "J'ai pris 14 photos horodatées de l'infraction ! L'agent va nous donner raison !",
        "bouffon": "Mets un sabot sur la dépanneuse ! On rentre dans la légende galactique !",
        "chanceliere": "Restons polis, un café soluble coûte moins cher qu'une amende interstellaire."
      },
      "choices": [
        {
          "id": "a",
          "label": "Retirer le sabot avec un grand sourire et offrir un café à l'agent",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'agent adore notre café soluble, annule l'amende et nous offre un autocollant « Zone Protégée » qui éloigne les OVNI.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui montrer la photo de l'OVNI garé sur notre bouche d'aération",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« AH OUI, INFRACTION GRAVE ! » L'agent embarque la soucoupe à la fourrière et nous verse une prime de civisme !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Poser un deuxième sabot sur la dépanneuse spatiale pour voir",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -12,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'agent reste bouche bée pendant 30 secondes, appelle son superviseur... et repart en nous qualifiant de « planète ingérable ».",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c49_guide_zombie",
      "title": "3 Étoiles au Guide Zombie !",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Notre bar à salades pour zombies véganes a fait le buzz ! Des hordes venues de 50 kilomètres font la queue devant le sas avec des tupperwares en gémissant « VINAIGREEETTE... ».",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 2,
      "advice": {
        "chanceliere": "Un monopole sur la salade apocalyptique ! Ouvrons un drive-in tout de suite !",
        "general": "300 clients morts-vivants devant mon sas ? Limitons à 20 par jour maximum !",
        "tribun": "Donnons-leur la recette : un potager zombie voisin, c'est la paix garantie !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Agrandir la serre et lancer un vrai service drive-in payant",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 16,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Succès fou ! Les zombies paient en vieilles batteries et pièces de cuivre. Lyra rayonne devant ses tableaux !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Limiter à 20 salades par jour pour éviter les embouteillages au sas",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": 6,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'exclusivité rend la salade encore plus célèbre, et le sas reste parfaitement dégagé !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur donner la recette pour qu'ils ouvrent leur propre potager plus loin",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -6,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les zombies repartent planter des radis dans la vallée et nous envoient des paniers de légumes bio chaque mois !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c50_avocat_orbital",
      "title": "L'Avocat du Satellite Vexé",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Parce que nous lui avons mis 1 étoile, le satellite laser a largué une capsule contenant un robot-avocat en costume-cravate. Il nous poursuit pour « diffamation orbitale » !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "tribun": "Laisse-moi plaider ! Menacer de vaporiser une colline pour une étoile, c'est indéfendable !",
        "archimage": "Ce robot a un processeur quantique dans sa mallette ! Démontons-le !",
        "chanceliere": "Mets 3 étoiles et passons à autre chose, on a du minerai à trier."
      },
      "choices": [
        {
          "id": "a",
          "label": "Plaider la mauvaise foi du satellite devant un tribunal improvisé",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Milo fait un plaidoyer si drôle que le robot-avocat grille un fusible de confusion et annule la plainte !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Modifier notre avis en 3 étoiles : « Laser correct, un peu susceptible »",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": 8,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Satisfait de cette « nuance constructive », le robot-avocat remonte en fusée et le satellite nous laisse tranquilles.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Démonter le robot-avocat pour récupérer son processeur juridique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -6,
            "tresor": 8,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Excellent matériel ! Vex recycle son cerveau pour rédiger automatiquement tous nos règlements de sécurité.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c51_dragon_actionnaire",
      "title": "Le Dragon Siège au Conseil",
      "category": "Réserves",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Impressionné par nos boulons chromés, le dragon veut investir dans la mine ! Il propose de souffler son feu dans notre fonderie contre 30 % des bénéfices et un fauteuil XXL.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un dragon dans la fonderie, c'est 0 facture d'énergie et +300 % de fonte ! Je signe !",
        "general": "Consultant externe, oui. Actionnaire avec accès aux clés du sas, jamais !",
        "tribun": "Les mineurs tiennent à ce que la mine leur appartienne, pas à un reptile milliardaire !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Accepter l'association : fonderie turbo-dragon !",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 16,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Notre production de métal triple ! Bon, il faut aérer après chaque réunion de conseil parce qu'il fume un peu.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'engager uniquement comme consultant extérieur en chauffage",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": 8,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Accord équilibré ! Il passe chauffer les chaudières chaque lundi matin et ne réclame pas de droit de vote.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Refuser poliment : la mine reste 100 % indépendante",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": 2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le dragon respecte notre fierté et repart en promettant de revenir si on lance un projet encore plus fou.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c52_toast_imperiale",
      "title": "Défilé de l'Empire Électroménager",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "L'Empereur Grille-Pain revient en visite d'État avec 50 mixeurs, micro-ondes et sèche-cheveux ! Ils veulent organiser une parade officielle dans notre grand hall.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "general": "Contrôle technique obligatoire ! Pas question qu'un micro-ondes mal isolé entre dans mon hall !",
        "bouffon": "Un défilé de grille-pain sur tapis rouge ! Je sors la fanfare !",
        "archimage": "Leurs circuits sont fascinants, profitons de la parade pour les scanner !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortir le tapis rouge et servir du beurre fondu d'honneur",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Défilé mémorable ! Ému, l'Empereur nous offre un lave-vaisselle industriel qui marche sans électricité.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur imposer un contrôle technique complet avant d'entrer",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": 4,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Dix cafetières sont recalées pour câble usé, mais la parade se déroule dans un ordre militaire impeccable.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Installer un aimant discret sous le tapis pour les désarmer au cas où",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne ne remarque rien... sauf deux mixeurs qui collent au sol en faisant semblant de danser le moonwalk.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c53_label_jurassique",
      "title": "Label « Normes du Crétacé »",
      "category": "Habitants",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Le T-Rex en cravate revient nous remettre officiellement le trophée « Meilleur Abri du Crétacé » ! Mais pour la photo souvenir, il veut que toute l'équipe rugisse avec lui.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un label qualité tamponné par un T-Rex, c'est un argument commercial imparable !",
        "tribun": "Une photo de famille avec un Tyrannosaure en cravate, le moral va exploser !",
        "general": "S'il a vraiment l'œil pour les normes, qu'il me liste nos failles de sécurité !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser une grande cérémonie avec rugissement collectif",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -6,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "ROAAAAR ! La photo est encadrée dans le hall et aucun pillard n'ose plus s'approcher en voyant notre « inspecteur ».",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Utiliser le label pour obtenir des tarifs préférentiels des marchands",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 4,
            "tresor": 14,
            "armee": -2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Certifié par un Tyrannosaure ! Les caravanes nous font 25 % de remise sur tout le matériel de forage.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Demander au T-Rex un rapport écrit sur nos points faibles tactiques",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": -2,
            "armee": 14,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Malgré ses petits bras, son audit de 12 pages repère trois failles de sécurité cruciales. Merci Monsieur le Dino !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c54_empire_mobilier",
      "title": "Le Roi des Chaises Pliantes",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Le portail violet se rouvre : un ambassadeur fait entièrement de coussins et de tubes en aluminium exige le retour des 400 chaises pliantes « kidnappées » !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "chanceliere": "S'ils échangent du mobilier neuf contre des cailloux, ouvrons une boutique tout de suite !",
        "archimage": "Laisse-moi lui expliquer la thermodynamique des portails, il va repartir en 5 minutes !",
        "general": "Rendez-lui ses chaises et fermez cette porte interdimensionnelle pour de bon !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui rendre les chaises avec nos excuses et un peu d'huile anti-grincement",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 4,
            "tresor": -10,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ravi par l'huile anti-grincement, le Roi Mobilier ferme le portail en paix et nous offre un canapé ultra-confortable.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Proposer un échange commercial : nos cailloux rares contre ses tabourets",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 4,
            "tresor": 14,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Dans sa dimension, un simple galet est un bijou royal ! On devient le fournisseur officiel de gravier de luxe.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Lui démontrer scientifiquement que les chaises ont migré volontairement",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex lui sert un exposé de 2 heures sur la gravité quantique. L'ambassadeur s'endort sur un pouf et repart bredouille.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c55_poste_pigeon",
      "title": "La Poste Aérienne des Pigeons",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Nos alliés pigeons géants télépathes ont lancé un service de livraison express ! Mais ils réclament un perchoir chauffant sur le toit et des lunettes d'aviateur.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "general": "Des éclaireurs aériens télépathes ? Mission reconnaissance prioritaire !",
        "chanceliere": "Paiement à la livraison uniquement, pas de perchoir chauffant gratuit !",
        "bouffon": "Des pigeons géants avec des lunettes d'aviateur ? Fais-le rien que pour le style !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Construire le perchoir chauffant et offrir les lunettes d'aviateur",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Classe internationale ! Les pigeons livrent désormais nos colis et repèrent les tempêtes 3 heures à l'avance.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les payer uniquement à la commission sur chaque colis livré",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 2,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les pigeons négocient férocement par télépathie mais acceptent : nos stocks montent en flèche !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Leur demander plutôt des missions d'espionnage sur la surface",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -2,
            "tresor": -4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des espions à plumes avec lunettes d'aviateur : aucun mouvement suspect dans un rayon de 30 km ne nous échappe !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c56_greve_squelettes",
      "title": "Les Squelettes Veulent la Pause Calcium",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Nos ouvriers squelettes posent leurs pioches ! Ils réclament une pause « verre de lait » toutes les deux heures et de la musique qui claque dans les tunnels.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Le lait traverse leurs côtes et salit le sol ! Un pot de vernis brillant coûte dix fois moins cher.",
        "tribun": "Accorde la musique et la pause : l'ambiance entre vivants et squelettes sera au top !",
        "general": "J'avais dit que ça finirait en grève ! Qu'ils rendent les casques !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Accorder la pause lait + radio rétro dans toutes les galeries",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Bon, le lait passe tout droit à travers leurs côtes, mais ils sont tellement contents qu'ils creusent deux fois plus vite !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur offrir un vernis brillant pour les os à la place du lait",
          "shortHint": "Réserves +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": 4,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Super malin ! Ils adorent briller dans le noir et ça remplace la moitié de nos lampes de galerie.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Remercier les squelettes et reprendre le creusement entre vivants",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils rendent poliment leurs casques jaunes et repartent en cliquetant vers le cimetière voisin.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c57_ver_fidele",
      "title": "Le Ver Revient Tous les Mardis à 16h",
      "category": "Choix du Cœur",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Depuis qu'on lui a jeté des barres protéinées, le ver géant des sables revient chaque mardi à 16h pile et gratte gentiment contre le mur blindé pour son goûter !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un tunnelier vivant payé en barres protéinées ? C'est l'affaire du siècle !",
        "archimage": "Un seul flacon de sa salive et on révolutionne toute l'industrie minière !",
        "general": "Donnez-lui un pneu et qu'il aille jouer à 5 kilomètres de mes fondations !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui donner un goûter en échange d'un coup de dent dans la roche dure",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 6,
            "tresor": 14,
            "armee": -6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Dressage réussi ! Il croque 50 mètres de granit en 4 secondes et nous découvre une poche de cristaux purs !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui lancer un vieux pneu géant pour qu'il joue ailleurs",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 10,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il attrape le pneu comme un chiot de 80 mètres et file rebondir dans les tunnels profonds.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Étudier sa salive géologique qui fait fondre le basalte",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": -2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Eurêka ! Vex met au point un gel de forage instantané qui divise notre temps de creusement par trois !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c58_cactus_rock",
      "title": "Les Cactus Défensifs Susceptibles",
      "category": "Sécurité",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Nos cactus fluo montent désormais une garde redoutable autour de la colline... mais ils lancent des épines dès que quelqu'un fait un compliment maladroit sur leurs fleurs !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 4,
      "advice": {
        "general": "Une haie vivante ultra-efficace ! Apprenez juste aux mineurs à rester polis avec les plantes !",
        "chanceliere": "Leurs figues fluo se conservent dix ans ! On y va sur la pointe des pieds !",
        "tribun": "Un peu de violoncelle dans les haut-parleurs et tout le monde se détend !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Afficher un guide officiel des compliments autorisés devant le sas",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 12,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "« Quelles magnifiques épines, Monsieur le Cactus ! » Les plantes ronronnent et protègent la mine comme une forteresse.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Récolter leurs fruits fluo la nuit pendant qu'ils dorment",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Récolte miracle de figues lumineuses ! Un cactus se réveille à la fin et crève juste la roue d'une brouette.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Leur diffuser de la musique classique pour adoucir leur caractère",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les cactus se balancent doucement en rythme. L'entrée de la mine ressemble désormais à un jardin botanique zen.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c59_krach_boulons",
      "title": "Krach Boursier chez les Rats !",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "PANIQUE ! Le cours du « Fromage-Tech » vient de s'effondrer de 90 % ! Les rats en costume courent partout en jetant leurs calculettes et nos caisses investies sont en danger !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Règle d'or de la finance : achète quand les rats paniquent !",
        "general": "On fonce reprendre nos caisses avant qu'un hamster en bretelles ne parte avec !",
        "tribun": "Au moins, on en aura tiré une bonne leçon sur la spéculation..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Racheter toute leur bourse à prix cassé pendant la panique",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": -6,
            "tresor": 16,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Coup de maître ! Le lendemain le marché rebondit et la Mine possède désormais 51 % de la Bourse des Rats !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Récupérer nos caisses en urgence sous escorte du Capitaine Krag",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "On sauve 80 % de notre mise sous les couinements indignés des courtiers rongeurs.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Convertir nos pertes en cours de gestion gratuits donnés par les rats",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 8,
            "tresor": -8,
            "armee": 2,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les rats enseignent la logistique à nos apprentis. On perd quelques piles mais l'organisation de la mine devient brillante !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c60_conseil_cailloux",
      "title": "Les Cailloux Exigent un Siège au Conseil",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Maintenant que nous les avons écoutés, un gros bloc de quartz nommé « Bernard » s'est auto-proclamé porte-parole des roches et réclame un fauteuil autour de la table du Conseil !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 4,
      "advice": {
        "archimage": "Un conseiller vieux de 400 millions d'années ? Bernard est le membre le plus sage de la pièce !",
        "general": "Je refuse de me faire contredire en réunion par un presse-papiers de 40 kilos !",
        "bouffon": "Donne-lui un coussin et un badge ! « Bernard, Ministre des Cailloux » !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Installer Bernard sur un coussin au bout de la table du Conseil",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 8,
            "tresor": -2,
            "armee": -4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incroyable ! Bernard connaît la géologie de toute la planète et nous évite trois éboulements en une semaine.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Créer un « Comité Consultatif Minéral » à part dans le couloir",
          "shortHint": "Habitants +",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": 4,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Bernard est ravi de son titre officiel et passe ses journées à débattre de l'érosion avec deux stalactites.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Rappeler fermement qu'un caillou ne paie pas d'impôts et ne vote pas",
          "shortHint": "Sécurité +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vexés, les murs de la mine nous font la tête pendant deux jours en grinçant très fort dès qu'on passe.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "c61_paradoxe_mardi",
      "title": "Deux Capitaines Krag au Sas !",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Le voyageur avait raison pour mardi : une boucle temporelle vient de dupliquer le Capitaine Krag ! Les deux Krag se pointent du doigt en hurlant « C'EST LUI L'IMPOSTEUR ! »",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 4,
      "advice": {
        "bouffon": "Demande-leur la couleur de leurs chaussettes ! Je veux voir les deux rougir en même temps !",
        "archimage": "Faisons passer un message à notre futur ! C'est une occasion unique !",
        "general": "NE L'ÉCOUTEZ PAS, C'EST LUI LE CLONE ! (Et en vrai, deux comme moi, c'est une super idée.)"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur poser une question piège sur la couleur secrète de ses chaussettes",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 12,
            "tresor": 0,
            "armee": 6,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les deux répondent « JAUNE CANARI » en même temps ! Ils réalisent leur erreur et le clone du futur repart en rigolant.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les garder tous les deux : deux chefs de sécurité valent mieux qu'un !",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -10,
            "tresor": -6,
            "armee": 16,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La mine devient imprenable ! Par contre, il y a désormais deux fois plus d'exercices d'alerte à 5 heures du matin.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Renvoyer le deuxième Krag dans la faille avec un mot pour notre futur nous",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "ZAP ! Le Krag du futur repart et nous jette un plan ultra-avancé de nos futurs générateurs avant de disparaître !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "c62_tournoi_sas",
      "title": "Les Chevaliers ont Trouvé la Clé de 12 !",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Incroyable : les chevaliers médiévaux reviennent triomphants avec une gigantesque Clé de 12 dorée déterrée dans les ruines ! Ils exigent un grand tournoi devant le sas pour fêter ça.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 4,
      "advice": {
        "bouffon": "Des joutes en wagonnets contre des vrais chevaliers ? C'est le meilleur jour de l'année !",
        "general": "Des chevaliers en armure qui gardent gratuitement l'extérieur ? Je signe tout de suite !",
        "chanceliere": "Cette Clé de 12 est en alliage de l'Ancien Monde : elle vaut un trésor !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser un tournoi de joutes en chariots miniers devant le sas",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -6,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fête légendaire ! Nos mineurs gagnent la joute en wagonnet et les chevaliers jurent de défendre la mine pour toujours.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Échanger la Clé de 12 dorée contre notre collection de boussoles",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 2,
            "tresor": 14,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Cette clé géante est en alliage spatial antique ! Elle permet de réparer nos turbines en un tour de main.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Les nommer officiellement « Gardes d'Honneur du Périmètre Extérieur »",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fiers de leurs nouveaux badges plastifiés, ils patrouillent jour et nuit à cheval mécanique autour de la colline !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "c63_trou_noir_savant",
      "title": "Le Trou Noir Crache des Brevets Aliens",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Après avoir digéré nos manuels, le mini trou noir du placard s'est mis à recracher des plans holographiques d'une autre galaxie : un réacteur infini, une télécommande météo et un cuiseur à pâtes quantique !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 5,
      "advice": {
        "archimage": "Un réacteur infini venu d'une autre galaxie ! C'est le rêve de toute ma vie !",
        "tribun": "Tu as vu la tête de notre cantine ? Le cuiseur à pâtes quantique, c'est la vraie priorité !",
        "general": "Aujourd'hui des plans, demain un monstre tentaculaire. On ferme le placard !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Construire le réacteur infini pour régler nos problèmes d'énergie",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 4,
            "tresor": 16,
            "armee": -6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Énergie illimitée ! Bon, le réacteur ronronne parfois dans une langue inconnue, mais les batteries sont à 100 %.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Construire le cuiseur à pâtes quantique pour la cantine",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des pâtes al dente parfaites en 0,002 secondes ! Tout le monde nomme Vex « Grand Chef de la Galaxie ».",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Refermer enfin le trou noir avant qu'il ne recrache quelque chose de vivant",
          "shortHint": "Sécurité ++",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 14,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "POP ! Le trou noir disparaît en laissant juste un petit mot flottant : « Merci pour la lecture ! »",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "c64_cathedrale_fluo",
      "title": "La Grande Procession des Gilets Fluo",
      "category": "Habitants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Le Culte du Cône de Chantier organise son festival annuel devant la mine ! Mille personnes en gilets jaune fluo brillent si fort qu'on nous voit depuis l'orbite !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.4,
      "minTurn": 5,
      "advice": {
        "chanceliere": "Mille fans de sécurité chantier devant notre porte ? Sortez les stocks de casques à vendre !",
        "tribun": "Une fête où tout le monde porte un gilet fluo et répare nos nids-de-poule, j'adore !",
        "archimage": "Ce phare jaune fluo est visible à 40 kilomètres : profitons-en pour contacter nos voisins !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Lancer un grand banquet de la sécurité routière avec eux",
          "shortHint": "Habitants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fête géante ultra-sécurisée : personne ne trébuche, tout le monde porte son casque et ils réparent notre route d'accès !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ouvrir une boutique officielle de casques et gilets souvenirs",
          "shortHint": "Réserves ++",
          "effects": {
            "peuple": 4,
            "tresor": 16,
            "armee": -4,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Rupture de stock en vingt minutes ! Lyra compte les piles avec des étoiles dans les yeux.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Utiliser leur éclat jaune fluo comme balise pour guider les abris amis",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": -6,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Trois convois pacifiques d'abris voisins repèrent la lueur jaune à 40 km et viennent établir une route d'échange !",
          "mood": "mystic"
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
