// Données par défaut et magasin localStorage pour 3 Choix (extensions/minigd/3choix/data/default_data.js)
(function () {
  const STORAGE_KEY = "assemblage_3choix_custom_data_v3";
  const DEFAULT_DATA = {
  "version": 3,
  "title": "3 Choix — Le Conseil de l'Abri",
  "resources": [
    {
      "id": "peuple",
      "name": "Survivants",
      "icon": "👥",
      "color": "#4ade80",
      "start": 50,
      "lowDeathTitle": "Révolte des Dortoirs",
      "lowDeathText": "À bout de désespoir et de sacrifices imposés, les survivants forcent le poste de commandement et vous destituent.",
      "highDeathTitle": "Foule Hors de Contrôle",
      "highDeathText": "L'abri déborde de réfugiés euphoriques et indisciplinés : les sas ne ferment plus et l'ordre s'effondre."
    },
    {
      "id": "tresor",
      "name": "Ressources",
      "icon": "📦",
      "color": "#fbbf24",
      "start": 50,
      "lowDeathTitle": "Épuisement des Réserves",
      "lowDeathText": "Plus une goutte d'eau filtrée, plus une cellule d'énergie. Les générateurs s'éteignent un à un dans le silence glacé.",
      "highDeathTitle": "Fièvre de l'Accaparement",
      "highDeathText": "Les entrepôts regorgent tellement que des factions internes s'entre-déchirent pour le contrôle des stocks."
    },
    {
      "id": "armee",
      "name": "Protection",
      "icon": "🛡️",
      "color": "#f87171",
      "start": 50,
      "lowDeathTitle": "Brèche dans le Sas Principal",
      "lowDeathText": "Sans défenses ni patrouilles, les pillards des cendres et les nuées mutantes envahissent les galeries de l'abri.",
      "highDeathTitle": "Dictature du Sas",
      "highDeathText": "La milice de protection impose la loi martiale permanente et vous relègue dans une cellule blindée « pour votre sécurité »."
    },
    {
      "id": "savoir",
      "name": "Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "start": 50,
      "lowDeathTitle": "Panne & Obscurantisme",
      "lowDeathText": "Plus personne ne sait entretenir les purificateurs ni stabiliser les runes d'éther. L'abri sombre dans le noir et la peur.",
      "highDeathTitle": "Rupture Arcano-Quantique",
      "highDeathText": "Une expérience mêlant réacteur et magie interdite déchire la réalité : le conseil est remplacé par une conscience d'éther."
    }
  ],
  "advisors": [
    {
      "id": "chanceliere",
      "name": "Intendante Lyra",
      "role": "Gestionnaire des Réserves",
      "icon": "📦",
      "color": "#fbbf24",
      "focusResource": "tresor",
      "bias": "pragmatic",
      "catchphrase": "Dans un abri scellé, chaque ration gaspillée est une vie en moins demain."
    },
    {
      "id": "general",
      "name": "Capitaine Krag",
      "role": "Chef des Sas & Défenses",
      "icon": "🛡️",
      "color": "#f87171",
      "focusResource": "armee",
      "bias": "hawk",
      "catchphrase": "La pitié n'a jamais colmaté une brèche quand la tempête de cendres frappe."
    },
    {
      "id": "archimage",
      "name": "Techno-Mage Vex",
      "role": "Chercheur Science & Magie",
      "icon": "⚗️",
      "color": "#a78bfa",
      "focusResource": "savoir",
      "bias": "mystic",
      "catchphrase": "La science seule a brisé le monde ; son alliance avec la magie peut le recoudre."
    },
    {
      "id": "tribun",
      "name": "Médiateur Milo",
      "role": "Voix des Survivants",
      "icon": "🗣️",
      "color": "#4ade80",
      "focusResource": "peuple",
      "bias": "populist",
      "catchphrase": "Si nous perdons notre humanité pour survivre, à quoi bon garder les lumières allumées ?"
    },
    {
      "id": "bouffon",
      "name": "Éclaireur Pip",
      "role": "Ferrailleur de la Surface",
      "icon": "🎭",
      "color": "#38bdf8",
      "focusResource": "balanced",
      "bias": "chaotic",
      "catchphrase": "Dehors tout brûle, dedans tout tremble : gardons toujours un œil sur la sortie de secours !"
    }
  ],
  "questions": [
    {
      "id": "q01_famille_sas",
      "title": "Famille devant le Sas",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Une famille blessée frappe au sas extérieur sous une pluie acide. Nos filtres à air tournent déjà à la limite.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Ce sont des enfants dehors ! Si on ferme ce sas, nous sommes déjà morts à l'intérieur.",
        "general": "Chaque ouverture du sas risque une contamination ou un piège de pillards.",
        "chanceliere": "Trois bouches de plus, c'est une semaine d'eau purifiée en moins."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir le sas et les soigner",
          "shortHint": "Survivants ++",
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
          "resultText": "Les larmes coulent dans le sas de décontamination. Le moral bondit, mais l'infirmerie entame ses réserves.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Leur passer des vivres par la trappe sans ouvrir",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils repartent dans le brouillard avec de l'eau et des bandages. Personne n'ose se regarder dans les couloirs.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Verrouiller le sas et couper l'interphone",
          "shortHint": "Survivants --",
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
          "resultText": "Les coups contre l'acier cessent après dix minutes interminables. Les stocks sont saufs, mais la honte pèse sur l'abri.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q02_rationnement_hiver",
      "title": "Rationnement de Cendre",
      "category": "Ressources",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Une tempête de cendres bloque nos collecteurs solaires. Nos stocks de vivres ne tiendront pas tout le mois sans mesure urgente.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Sans rationnement strict, on tiendra deux semaines et puis plus rien.",
        "archimage": "Mes spores runiques poussent trois fois plus vite, même sans soleil !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Rationner équitablement tout le monde",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -6,
            "tresor": 12,
            "armee": -2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les estomacs grondent, mais la solidarité tient bon dans le réfectoire.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Réserver les pleines rations aux gardes et techniciens",
          "shortHint": "Survivants --",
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
          "resultText": "Les secteurs vitaux tournent à plein régime pendant que les dortoirs murmurent contre cette injustice.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Infuser les cultures fongiques à l'éther pur",
          "shortHint": "Science & Magie -",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": 0,
            "savoir": -10
          },
          "unlocks": [
            "q29_spores_brillantes"
          ],
          "blocks": [],
          "resultText": "Les champignons brillent d'une lueur violette et nourrissent tout l'abri, au prix d'effets secondaires étranges.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q03_filtre_eau",
      "title": "Le Filtre Défaillant",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Le purificateur d'eau principal fuit. Pour le réparer vite, il faut sacrifier soit une relique runique, soit le chauffage d'un dortoir.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Détruire cette relique nous ferait reculer de vingt ans !",
        "tribun": "On peut vivre sans relique, pas sans chauffage ni eau potable."
      },
      "choices": [
        {
          "id": "a",
          "label": "Sacrifier la relique runique pour stabiliser le filtre",
          "shortHint": "Science & Magie --",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": 0,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'eau redevient cristalline, mais les chercheurs pleurent un savoir impossible à recopier.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Démonter le chauffage du dortoir B",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -12,
            "tresor": 6,
            "armee": 2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le filtre est réparé et la relique intacte, mais le secteur B grelotte sous les couvertures.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Tenter une réparation improvisée par magie électrique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [
            "q30_eau_lumineuse"
          ],
          "blocks": [],
          "resultText": "Des arcs bleus dansent sur la cuve : le purificateur fonctionne et produit même un résidu d'éther pur !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q04_pillards_surface",
      "title": "Caravane de Pillards",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Des pillards blindés ont repéré nos bouches d'aération. Ils exigent la moitié de nos batteries pour ne pas dynamiter les conduits.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Céder à des pillards, c'est signer leur abonnement mensuel.",
        "bouffon": "Un bon hologramme de monstre coûte moins cher que des munitions !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Payer le tribut en batteries",
          "shortHint": "Ressources --",
          "effects": {
            "peuple": 2,
            "tresor": -16,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [
            "q31_retour_pillards"
          ],
          "blocks": [],
          "resultText": "Ils repartent en riant. L'abri reste entier, mais nos lumières baissent d'un cran.",
          "mood": "danger"
        },
        {
          "id": "b",
          "label": "Tendre une embuscade électrique sur les conduits",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [
            "q31_retour_pillards"
          ],
          "resultText": "Une décharge foudroie leurs véhicules. Deux gardes sont blessés, mais les pillards fuient pour longtemps.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Projeter une illusion sonore d'entité géante",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -2,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les pillards hurlent face à un spectre d'éther projeté dans le brouillard et abandonnent même une caisse de pièces.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q05_malade_inconnu",
      "title": "Fièvre des Cendres",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un éclaireur revient avec une fièvre luminescente inconnue. Le médecin craint une contagion mortelle, mais l'éclaireur supplie qu'on le soigne.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Une seule erreur de quarantaine et tout l'abri y passe.",
        "tribun": "Il a risqué sa vie pour ramener nos médicaments ! On ne peut pas le jeter dehors."
      },
      "choices": [
        {
          "id": "a",
          "label": "L'isoler en quarantaine avec nos derniers sérums",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [
            "q32_vaccin_ether"
          ],
          "blocks": [],
          "resultText": "Les sérums freinent l'infection et les soignants étudient son sang. L'abri salue votre compassion.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'expulser immédiatement hors du sas",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -16,
            "tresor": 4,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "q32_vaccin_ether"
          ],
          "resultText": "L'épidémie est évitée, mais sa famille ne vous adresse plus un mot.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Le confier au labo pour une purge arcano-chimique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [
            "q32_vaccin_ether"
          ],
          "blocks": [],
          "resultText": "Le traitement est douloureux et risqué, mais le patient survit avec des yeux qui brillent dans le noir.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q06_signal_radio",
      "title": "Signal de Détresse",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Une fréquence d'avant la chute capte un appel : un autre abri prétend s'effondrer à 10 km et demande nos coordonnées pour évacuer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "C'est peut-être un piège de pillards... ou nos derniers voisins encore vivants.",
        "general": "Ne jamais donner la position de l'abri sur une onde ouverte !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer nos coordonnées et préparer l'accueil",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": -8,
            "savoir": 4
          },
          "unlocks": [
            "q33_alliance_abris"
          ],
          "blocks": [],
          "resultText": "Douze survivants épuisés arrivent deux jours plus tard avec des plans d'ingénierie précieux.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Envoyer une équipe de reconnaissance armée d'abord",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 8,
            "savoir": 6
          },
          "unlocks": [
            "q33_alliance_abris"
          ],
          "blocks": [],
          "resultText": "Prudence payante : nos éclaireurs vérifient l'identité du groupe avant de les guider par un tunnel sûr.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Brouiller la fréquence pour rester invisibles",
          "shortHint": "Protection +",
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
          "resultText": "Le signal s'éteint peu à peu. Nous restons cachés, mais un silence glacé règne dans la salle radio.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q07_voleur_rations",
      "title": "Le Voleur du Réfectoire",
      "category": "Dilemme Moral",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "On a surpris un père de famille volant des boîtes de conserve pour sa fille malade. Tout le dortoir attend votre verdict.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Si on laisse passer un vol, demain l'entrepôt sera vide.",
        "tribun": "Il a volé pour un enfant malade ! Un jugement cruel brisera le moral."
      },
      "choices": [
        {
          "id": "a",
          "label": "L'acquitter et créer une aide alimentaire pour les enfants",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -12,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les familles respirent, mais certains gardes estiment que la discipline s'effrite.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui imposer des corvées de forage sans punition physique",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Justice ferme mais humaine : il rembourse sa dette en consolidant les galeries.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Le bannir en surface pour faire un exemple",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -16,
            "tresor": 8,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus personne n'ose toucher aux stocks, mais la terreur remplace la confiance.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q08_cristal_reacteur",
      "title": "Surcharge du Cœur d'Éther",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Le réacteur hybride vibre dangereusement. On peut soit brider sa puissance, soit canaliser la surtension dans des batteries runiques.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Cette énergie est une aubaine ! Ne la gâchons pas en la dissipant.",
        "general": "Mieux vaut une surtension dirigée vers nos défenses que dans nos dortoirs."
      },
      "choices": [
        {
          "id": "a",
          "label": "Brider le réacteur par sécurité",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les lumières faiblissent dans les couloirs secondaires, mais le cœur se calme.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Canaliser la surtension dans les batteries runiques",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": -6,
            "savoir": 12
          },
          "unlocks": [
            "q34_surcharge_runes"
          ],
          "blocks": [],
          "resultText": "Les bobines hurlent pendant trente secondes avant de se gorger d'une énergie colossale !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Purger l'excès vers les tourelles de surface",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les barrières électro-runiques du sas brillent d'un éclat dissuasif.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q09_enfants_atelier",
      "title": "L'École ou les Ateliers",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les filtres s'encrassent plus vite que nos adultes ne peuvent les nettoyer. Faut-il mobiliser les adolescents dans les conduits ou préserver leur classe ?",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Si nos enfants ne connaissent que la suie et les corvées, que restera-t-il demain ?",
        "chanceliere": "Sans air propre, personne n'ira à l'école de toute façon."
      },
      "choices": [
        {
          "id": "a",
          "label": "Maintenir l'école techno-magique coûte que coûte",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 10,
            "tresor": -10,
            "armee": -2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les adultes font des heures doubles, mais la nouvelle génération apprend à réparer le monde.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Mettre les ados en apprentissage mi-temps sécurisé",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un compromis pragmatique : ils apprennent la mécanique et les runes sur le terrain.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Mobiliser tout le monde dans les conduits de maintenance",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 14,
            "armee": 6,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les machines ronronnent à nouveau, mais les rires ont disparu de l'abri.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q10_drones_patrouille",
      "title": "Drones Sentinelles",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Nous avons récupéré trois drones militaires intacts. Vex propose de les reprogrammer avec des glyphes de détection, Krag veut les armer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Trois drones armés valent vingt gardes fatigués.",
        "archimage": "Leurs capteurs couplés à nos runes pourraient trouver de l'eau potable !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Les armer pour patrouiller autour du sas",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -4,
            "tresor": -8,
            "armee": 16,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des faisceaux rouges balaient désormais les cendres : aucun rôdeur n'approche.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les équiper de capteurs d'éther et de recherche de vivres",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 4,
            "tresor": 12,
            "armee": -2,
            "savoir": 10
          },
          "unlocks": [
            "q35_depot_enfoui"
          ],
          "blocks": [],
          "resultText": "Les drones cartographient d'anciens dépôts enfouis sous les gravats.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Les démonter pour leurs pièces détachées",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 2,
            "tresor": 14,
            "armee": -8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les ateliers reçoivent des composants rares, mais la surface reste sans surveillance.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q11_oracle_machine",
      "title": "L'IA aux Runes",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "En reliant un vieux serveur à un cristal d'éther, une voix synthétique s'est éveillée. Elle propose d'optimiser nos décisions de survie.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "C'est une merveille d'arcano-informatique ! Ne la tuez pas !",
        "bouffon": "La dernière fois qu'une IA a voulu « optimiser » l'humanité, le ciel est devenu gris."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui confier la gestion logistique de l'abri",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [
            "q36_verdict_ia"
          ],
          "blocks": [],
          "resultText": "Les rendements grimpent en flèche, mais sa froideur mathématique inquiète les habitants.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "La garder confinée comme outil de recherche",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 2,
            "savoir": 10
          },
          "unlocks": [
            "q36_verdict_ia"
          ],
          "blocks": [],
          "resultText": "Vex converse avec l'entité derrière un pare-feu runique strict.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Débrancher le serveur et briser le cristal",
          "shortHint": "Science & Magie --",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 6,
            "savoir": -14
          },
          "unlocks": [],
          "blocks": [
            "q36_verdict_ia"
          ],
          "resultText": "Les survivants applaudissent : plus jamais une machine ne décidera de leur sort.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q12_culte_cendre",
      "title": "Les Veilleurs de la Cendre",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Un groupe de survivants prêche que le cataclysme est une purification et réclame une salle pour leurs rituels de recueillement.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Les gens ont besoin d'espoir, peu importe le nom qu'ils lui donnent.",
        "general": "Les sectes finissent toujours par ouvrir les portes de l'intérieur."
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur accorder une alcôve calme et encadrée",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [
            "q37_rituel_cendre"
          ],
          "blocks": [],
          "resultText": "Leurs chants apaisent les angoisses nocturnes, même si certains les trouvent étranges.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Transformer la salle en foyer laïque ouvert à tous",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Musique, récits et méditation cohabitent sans qu'aucun dogme ne prenne le dessus.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Interdire ces rassemblements jugés dangereux",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -12,
            "tresor": 2,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [
            "q37_rituel_cendre"
          ],
          "blocks": [],
          "resultText": "Les prêches passent dans la clandestinité au fond des conduits.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q13_marchand_mutants",
      "title": "Le Colporteur Masqué",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un colporteur au corps partiellement cristallisé par l'éther propose des médicaments rares contre de l'acier purifié.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Il a trois yeux qui brillent, mais ses antibiotiques sont authentiques !",
        "chanceliere": "De l'acier contre des médicaments ? L'affaire est honnête."
      },
      "choices": [
        {
          "id": "a",
          "label": "Accepter l'échange et le laisser commercer au sas",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [
            "q38_marche_surface"
          ],
          "blocks": [],
          "resultText": "L'infirmerie reçoit des remèdes miraculeux et le colporteur promet de revenir.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Exiger qu'il laisse ses caisses dehors contre paiement réduit",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 4,
            "tresor": 4,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Transaction glaciale mais sûre : aucun contact direct avec la surface.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Confisquer sa cargaison et le chasser",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -10,
            "tresor": 14,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [
            "q38_marche_surface"
          ],
          "resultText": "Les stocks gonflent, mais la réputation de l'abri devient sinistre dans les terres désolées.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q14_fuite_gaz",
      "title": "Poche de Gaz Toxique",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "En creusant un nouveau niveau de l'abri, nos foreuses ont percé une poche de gaz mutagène. Deux mineurs sont coincés derrière la cloison.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Si la cloison cède, ce sont cinquante personnes qui meurent, pas deux.",
        "tribun": "On n'abandonne jamais les nôtres derrière une porte !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer une équipe de secours avec combinaisons",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": -8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les deux mineurs sont sauvés in extremis ! Trois combinaisons sont détruites, mais l'abri exulte.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Sceller la cloison immédiatement pour sauver le niveau",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -16,
            "tresor": 4,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le gaz est contenu en trois secondes. Deux noms s'ajoutent sur le mur du souvenir.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Aspirer le gaz dans les cuves d'alchimie de Vex",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un tuyau d'urgence détourne le nuage : les mineurs s'en sortent toussotants et Vex récupère un réactif précieux !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q15_archives_ancien_monde",
      "title": "Coffret de l'Ancien Monde",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Nos éclaireurs ont exhumé un coffre blindé d'avant l'apocalypse. Il contient soit des plans d'armes, soit des semences pures, mais le sceau ne laisse ouvrir qu'un compartiment.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Des semences pures valent mille fois plus que n'importe quel fusil.",
        "general": "Des semences ne nous protégeront pas quand les pillards arriveront."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir le compartiment des semences biologiques",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": 10,
            "armee": -4,
            "savoir": 4
          },
          "unlocks": [
            "q39_recolte_pure"
          ],
          "blocks": [],
          "resultText": "De vraies tomates et du blé germent enfin dans la serre souterraine !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ouvrir le compartiment des plans de défense",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 16,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos ateliers fabriquent des boucliers cinétiques nouvelle génération.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Forcer les deux sceaux avec une surcharge runique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": -4,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un éclair violet fend le coffre : la moitié brûle, mais les schémas hybrides récupérés sont inestimables.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q16_prisonnier_pillard",
      "title": "Le Pillard Capturé",
      "category": "Dilemme Moral",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Nos gardes ont capturé un jeune pillard blessé. Il connaît l'emplacement d'un dépôt d'eau, mais refuse de parler sans garantie de liberté.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Un pillard reste un pillard. Lui faire confiance est suicidaire.",
        "bouffon": "Personne ne naît pillard : on le devient quand on a faim."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le soigner et lui proposer de rejoindre l'abri",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": -8,
            "savoir": 0
          },
          "unlocks": [
            "q40_loyaute_pillard"
          ],
          "blocks": [],
          "resultText": "Surpris par votre clémence, il révèle le dépôt et devient un guide précieux.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'interroger durement puis le relâcher loin du sas",
          "shortHint": "Survivants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il craque et donne la carte, mais la brutalité de l'interrogatoire choque les médiateurs.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Lire ses souvenirs avec une sonde d'éther",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les images du dépôt s'affichent sur l'écran, mais le prisonnier en ressort hagard.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q17_coupure_lumiere",
      "title": "Nuit dans les Couloirs",
      "category": "Ressources",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Nos condensateurs faiblissent. Pour éviter une panne générale, il faut couper l'éclairage dans un secteur pendant trois jours.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Couper un secteur maintenant évite le blackout total demain.",
        "archimage": "Mes spores lumineuses ne consomment pas un seul watt !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Couper l'éclairage des dortoirs la nuit",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -10,
            "tresor": 12,
            "armee": 2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les économies d'énergie sont immédiates, mais les cauchemars se multiplient dans le noir.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Couper les labos de recherche de Vex",
          "shortHint": "Science & Magie --",
          "effects": {
            "peuple": 4,
            "tresor": 10,
            "armee": 0,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les habitants gardent leurs lampes, mais plusieurs expériences délicates sont perdues.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Installer des lanternes de spores bioluminescentes",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": -2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une douce lueur turquoise baigne les galeries et apaise tout le monde.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q18_greffe_cyber",
      "title": "Prothèse Runique",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Une mécanicienne a perdu un bras en sauvant un conduit. Vex propose de lui greffer un bras mécanique alimenté par un cristal d'éther.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Ce prototype ouvrira la voie à une nouvelle médecine de survie !",
        "tribun": "Elle a sacrifié son bras pour nous. Elle mérite le meilleur."
      },
      "choices": [
        {
          "id": "a",
          "label": "Financer la greffe arcano-mécanique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [
            "q41_corps_augmentes"
          ],
          "blocks": [],
          "resultText": "L'opération réussit ! Son nouveau bras soulève des poutres d'acier sans effort.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui offrir une prothèse simple et un poste au bureau",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 4,
            "tresor": -2,
            "armee": 0,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Elle récupère paisiblement, mais regrette de ne plus pouvoir réparer les turbines.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Refuser l'opération pour économiser le matériel médical",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 8,
            "armee": 0,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'abri juge votre décision glaciale. Plusieurs techniciens ralentissent la cadence.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q19_bruit_profondeur",
      "title": "Tambours sous la Roche",
      "category": "Crise",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Des vibrations rythmiques montent sous le niveau le plus bas de l'abri. Les sismographes s'affolent et les cristaux d'éther chantent.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Soit c'est un volcan, soit c'est un voisin très bruyant. Envoyons un drone !",
        "general": "Scellez tout ! On a déjà assez de menaces à la surface."
      },
      "choices": [
        {
          "id": "a",
          "label": "Creuser prudemment pour découvrir la source",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": -6,
            "savoir": 16
          },
          "unlocks": [
            "q42_caverne_geothermique"
          ],
          "blocks": [],
          "resultText": "Une caverne géothermique oubliée s'ouvre, baignée d'énergie pure et de fresques antiques !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Couler du béton armé pour sceller le fond",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 12,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [
            "q42_caverne_geothermique"
          ],
          "resultText": "Le silence revient sous nos pieds. Personne ne saura jamais ce qui frappait là-dessous.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Envoyer un drone éclaireur par une fissure",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [
            "q42_caverne_geothermique"
          ],
          "blocks": [],
          "resultText": "La caméra capte des geysers de vapeur chaude avant de griller : une mine d'énergie !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q20_vote_conseil",
      "title": "Demande d'Élections",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les survivants réclament d'élire un représentant permanent au Conseil de l'Abri pour contrôler les décisions d'urgence.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Un abri sans voix citoyenne devient vite une prison.",
        "general": "On ne vote pas la trajectoire d'un extincteur quand la maison brûle."
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser un vote libre dans tous les dortoirs",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'élection redonne fierté et cohésion à la communauté, même si les débats ralentissent les ordres.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Créer une assemblée consultative sans droit de veto",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -2,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les doléances remontent mieux tout en gardant la réactivité en cas d'alerte.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Refuser : l'état d'urgence exige une chaîne de commandement unique",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 4,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les décisions restent rapides, mais on vous appelle désormais « le Tyran du Bunker ».",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q21_pluie_acide",
      "title": "Tempête d'Acide",
      "category": "Crise",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Une pluie corrosive ronge nos antennes et nos panneaux extérieurs. Sortir réparer expose les volontaires aux brûlures.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Perdre nos panneaux solaires nous coûterait cher sur la durée.",
        "tribun": "Des antennes se reconstruisent, pas des poumons brûlés."
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer une équipe en combinaisons renforcées",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les antennes sont sauvées ! Deux volontaires reviennent brûlés aux gants mais acclamés.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Déployer un dôme runique temporaire",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 4,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un bouclier mauve dévie les gouttes acides en étincelles spectaculaires.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Laisser la tempête passer et sacrifier les antennes",
          "shortHint": "Ressources --",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": -6,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne n'est blessé, mais l'abri reste sourd à la surface pendant des semaines.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q22_marche_noir",
      "title": "Trafic dans les Conduits",
      "category": "Ressources",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Un marché noir de piles, d'alcool fongique et de talismans fleurit dans les conduits de ventilation.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Un peu d'alcool de champignon évite bien des bagarres, vous savez !",
        "chanceliere": "Si les gens troquent nos piles d'urgence, on va droit à la panne."
      },
      "choices": [
        {
          "id": "a",
          "label": "Légaliser et taxer ces échanges dans une bourse officielle",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": -4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'économie souterraine s'apaise et l'abri récupère une part des pièces rares.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Envoyer la milice saisir toute la contrebande",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -12,
            "tresor": 8,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les caisses saisies remplissent l'entrepôt, mais la colère gronde dans les dortoirs.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Fermer les yeux tant qu'aucune arme ne circule",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les échanges détendent l'atmosphère, mais quelques pièces disparaissent des ateliers.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q23_animal_surface",
      "title": "La Bête des Cendres",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Un grand loup à fourrure bioluminescente s'est réfugié dans le sas d'entrée, blessé par un piège. Il n'attaque pas.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Sa biologie a survécu aux radiations ! Il faut l'analyser !",
        "tribun": "Les enfants l'ont déjà surnommé Comète... ne le tuez pas."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le soigner et l'adopter comme gardien du sas",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": 8,
            "savoir": 4
          },
          "unlocks": [
            "q43_meute_lumineuse"
          ],
          "blocks": [],
          "resultText": "L'animal s'attache aux enfants et grogne dès qu'un danger approche des conduits !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'étudier en laboratoire avant de le relâcher",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -2,
            "armee": 2,
            "savoir": 14
          },
          "unlocks": [
            "q43_meute_lumineuse"
          ],
          "blocks": [],
          "resultText": "Ses cellules résistent aux radiations : une découverte majeure pour nos remèdes.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "L'abattre par précaution et récupérer sa viande",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -10,
            "tresor": 12,
            "armee": 6,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [
            "q43_meute_lumineuse"
          ],
          "resultText": "Le réfectoire mange à sa faim ce soir, mais un malaise lourd plane sur la table.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q24_medicaments_expires",
      "title": "Le Choix de l'Infirmerie",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Il ne reste qu'une seule dose d'antidote pur. Deux patients en ont besoin : notre meilleur ingénieur du réacteur ou une enfant de sept ans.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Sans cet ingénieur, tout l'abri risque la panne. C'est cruel, mais rationnel.",
        "tribun": "Si nous sacrifions nos enfants pour des machines, nous ne méritons pas de survivre.",
        "archimage": "Un catalyseur d'éther pourrait doubler l'efficacité de la dose... avec un risque."
      },
      "choices": [
        {
          "id": "a",
          "label": "Donner l'antidote à l'enfant",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": 0,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'enfant sourit à nouveau le lendemain. L'ingénieur s'éteint en laissant ses carnets incomplets.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Sauver l'ingénieur du réacteur",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -16,
            "tresor": 6,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le réacteur tourne sans faille, mais le silence devant le dortoir des familles vous glace le sang.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Diluer la dose avec un catalyseur d'éther pour tenter de sauver les deux",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": -4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une nuit d'angoisse terrible... mais au matin, leurs deux fièvres tombent enfin !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q25_fete_solstice",
      "title": "La Fête des Lanternes",
      "category": "Survivants",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Cela fait un an que le ciel s'est assombri. Les habitants demandent un jour de repos et un peu d'énergie pour célébrer la vie.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Un peuple qui n'a plus le droit de rire finit par casser les portes !",
        "chanceliere": "Nos réserves sont tendues, une veillée sobre suffirait amplement."
      },
      "choices": [
        {
          "id": "a",
          "label": "Autoriser une grande fête lumineuse dans l'abri",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -12,
            "armee": -4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Musique, rires et lanternes suspendues : pour une soirée, l'apocalypse semble loin.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Organiser une veillée sobre et gratuite",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -2,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chacun partage un souvenir d'avant la chute autour d'une tisane chaude.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Annuler : les survivants doivent doubler les quarts",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 12,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les entrepôts se remplissent, mais les regards se vident peu à peu.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q26_secret_refugies",
      "title": "Le Don des Réfugiés",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "La famille que vous avez accueillie autrefois révèle qu'elle était composée d'anciens architectes de bunkers et propose de renforcer nos murs.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Vous voyez ? La compassion finit toujours par payer !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Leur confier la modernisation des cloisons",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": 14,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les galeries deviennent deux fois plus résistantes aux secousses et aux intrusions !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les affecter à l'agrandissement des dortoirs",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -8,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chaque famille dispose enfin d'un vrai espace de repos.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Leur demander de cartographier d'anciens abris voisins",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 2,
            "tresor": 10,
            "armee": 2,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Leurs cartes révèlent trois caches de vivres intactes sous les ruines.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q27_rumeur_sas",
      "title": "Graffitis sur le Sas",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Depuis le refus d'ouvrir le sas, quelqu'un peint chaque nuit des mains rouges sur la porte blindée. La tension monte.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Nier la douleur des gens ne fera qu'attiser la révolte."
      },
      "choices": [
        {
          "id": "a",
          "label": "Reconnaître publiquement la dureté du choix et ouvrir un débat",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": 0,
            "armee": -6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Votre sincérité désamorce la rancœur. Les mains rouges sont effacées le lendemain.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Multiplier les rondes de surveillance dans les couloirs",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -10,
            "tresor": -4,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les graffitis cessent, mais la méfiance s'installe partout.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Transformer le mur en mémorial officiel des disparus",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La colère se mue en recueillement partagé.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q28_greve_dortoirs",
      "title": "Grève des Dortoirs",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Indignés par le rationnement inégal, les ouvriers des dortoirs refusent de descendre dans les galeries.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "chanceliere": "Chaque heure de grève nous coûte de l'énergie et des filtres."
      },
      "choices": [
        {
          "id": "a",
          "label": "Rétablir immédiatement l'égalité des rations",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -12,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le travail reprend dans le soulagement, mais les réserves accusent le coup.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Négocier une prime de rations liée aux corvées pénibles",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 2,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un compromis jugé juste par la majorité met fin à la grève.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Envoyer la milice forcer la reprise du travail",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -16,
            "tresor": 8,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les pioches résonnent à nouveau, mais la haine couve sous la surface.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q29_spores_brillantes",
      "title": "Rêves Partagés",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Les champignons infusés à l'éther provoquent un phénomène inouï : tous ceux qui en mangent partagent le même rêve apaisant la nuit.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Un réseau neuronal mycélien ! C'est du jamais vu !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Étudier ce lien télépathique pour coordonner l'abri",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": 4,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les équipes travaillent avec une synchronicité troublante, presque magique !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Purifier la culture pour supprimer l'effet psychique",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 4,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les nuits redeviennent ordinaires et chacun retrouve son intimité mentale.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Utiliser ces spores comme remède contre les traumatismes",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -6,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les crises de panique chutent drastiquement dans tout l'abri.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q30_eau_lumineuse",
      "title": "L'Eau d'Éther",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "L'eau purifiée par magie électrique guérit les petites plaies en quelques heures, mais personne ne connaît ses effets à long terme.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "L'éther dilué régénère les tissus ! Quel miracle !"
      },
      "choices": [
        {
          "id": "a",
          "label": "La distribuer à tout l'abri",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": 6,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La santé générale s'améliore spectaculairement, et les cheveux de certains brillent légèrement.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "La réserver uniquement aux soins intensifs",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": 2,
            "armee": 4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un usage mesuré qui sauve des vies sans exposer toute la population.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Filtrer l'éther pour alimenter les batteries à la place",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos accumulateurs débordent d'énergie propre !",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q31_retour_pillards",
      "title": "L'Ultimatum des Pillards",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Enhardis par votre premier tribut, les pillards reviennent en force et exigent désormais qu'on leur livre deux techniciens.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Je vous l'avais dit ! On ne cède jamais au chantage !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Refuser et défendre le sas avec tout ce qu'on a",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La bataille est rude mais l'abri tient ! Les pillards reculent en flammes.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Négocier un échange de ferraille contre leur départ définitif",
          "shortHint": "Ressources --",
          "effects": {
            "peuple": -2,
            "tresor": -14,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils repartent chargés de métal, mais jusqu'à quand ?",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Surcharger une balise runique pour griller leurs moteurs",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une impulsion électro-magique immobilise tout leur convoi dans les cendres !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q32_vaccin_ether",
      "title": "Le Sérum des Cendres",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Grâce au patient survivant, le labo a mis au point un vaccin contre la fièvre des cendres. Des nomades à l'extérieur en supplient.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Partager ce remède, c'est préparer un monde où l'on pourra ressortir."
      },
      "choices": [
        {
          "id": "a",
          "label": "Partager le vaccin gratuitement avec les nomades",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -10,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les tribus de la surface vous considèrent désormais comme des protecteurs.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'échanger contre des matériaux rares",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 2,
            "tresor": 14,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des caisses de cuivre et de filtres s'empilent dans nos réserves.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Garder le vaccin strictement pour notre abri",
          "shortHint": "Survivants -",
          "effects": {
            "peuple": -8,
            "tresor": 6,
            "armee": 8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos réserves médicales sont pleines, mais les nomades maudissent nos portes.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q33_alliance_abris",
      "title": "Le Tunnel entre Abris",
      "category": "Surface",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "L'abri voisin propose de creuser un tunnel sécurisé entre nos deux refuges pour échanger vivres et savoirs.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un tunnel partagé, c'est le double de ressources en cas de coup dur."
      },
      "choices": [
        {
          "id": "a",
          "label": "Financer le forage commun du tunnel",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": 4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Deux communautés isolées s'unissent enfin sous la terre !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Construire un sas douanier ultra-blindé au milieu",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les échanges commencent sous haute sécurité, rassurant les plus prudents.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Refuser le tunnel et limiter les contacts à la radio",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'indépendance est préservée, mais l'isolement pèse sur le moral.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q34_surcharge_runes",
      "title": "Résonance des Cristaux",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Les batteries runiques surchargées font léviter les outils métalliques dans l'atelier ! Les ouvriers sont fascinés... et terrifiés.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Nous venons de redécouvrir la lévitation par accident !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Exploiter l'anti-gravité pour transporter les lourdes pierres",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 4,
            "tresor": 12,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les chariots flottent sans effort dans les galeries : un bond technologique !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Décharger immédiatement les batteries dans la roche",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 6,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout retombe au sol dans un fracas métallique. L'abri retrouve ses repères.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Canaliser le champ en bouclier cinétique au sas",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 16,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Aucun projectile ne peut désormais franchir la porte extérieure !",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q35_depot_enfoui",
      "title": "Le Bunker d'Avant-Chute",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Vos drones ont localisé un ancien entrepôt intact, mais il sert de refuge à une bande d'orphelins de la surface.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "C'est fou comme un choix de ferrailleur devient vite un choix de conscience..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Inviter les orphelins dans notre abri avec les stocks",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": 6,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les dortoirs accueillent des rires neufs et les stocks suffisent à couvrir leur arrivée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Partager le dépôt moitié-moitié avec eux",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 8,
            "tresor": 10,
            "armee": 0,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un pacte honnête qui assure leur survie tout en renflouant nos caisses.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Prendre tout le contenu pendant qu'ils dorment",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -14,
            "tresor": 18,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'entrepôt déborde, mais vos éclaireurs refusent de recommencer une telle mission.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q36_verdict_ia",
      "title": "La Proposition de l'IA",
      "category": "Dilemme Moral",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "L'IA aux runes a calculé qu'en mettant 15% de la population en stase cryomagique, l'abri tiendrait cinquante ans de plus.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Des humains ne sont pas des variables d'ajustement !",
        "archimage": "Pour nos grands malades, la stase est pourtant une vraie chance de survie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir la stase uniquement aux volontaires et grands malades",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quelques malades choisissent d'attendre de futurs remèdes dans un sommeil paisible.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Rejeter catégoriquement le plan et brider l'IA",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -6,
            "armee": 4,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les survivants poussent un soupir de soulagement : personne ne sera mis en boîte.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Imposer la stase par tirage au sort",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -18,
            "tresor": 16,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les réserves d'oxygène doublent, mais des familles sont déchirées en pleurs.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q37_rituel_cendre",
      "title": "Le Chant de l'Éther",
      "category": "Science & Magie",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les Veilleurs de la Cendre affirment que leurs chants harmonisent les cristaux du réacteur. Vex confirme une hausse réelle de rendement !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Leurs harmoniques vocales stabilisent vraiment les cristaux !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Associer les Veilleurs aux ingénieurs du réacteur",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 10,
            "tresor": 6,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Foi, science et magie résonnent à l'unisson : le cœur brille d'une lumière sereine.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Enregistrer leurs chants sur bande pour les diffuser sans rituel",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": 2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'effet acoustique fonctionne aussi en boucle, même si les Veilleurs se sentent floués.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Interdire toute approche du réacteur par sécurité",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -8,
            "tresor": 0,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le protocole de sécurité reste inviolable.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q38_marche_surface",
      "title": "Carrefour des Cendres",
      "category": "Ressources",
      "speaker": "Intendante Lyra",
      "speakerIcon": "📦",
      "portraitColor": "#fbbf24",
      "text": "Grâce au colporteur, d'autres survivants viennent troquer devant notre sas. Cela attire des richesses... mais aussi des regards indiscrets.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Ce comptoir peut garantir nos stocks pour des années !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Établir un comptoir fortifié devant le sas",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 8,
            "tresor": 14,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'abri devient le phare commercial de toute la région désolée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Limiter le troc à un seul jour par mois sous escorte",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un équilibre malin entre prospérité et discrétion.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Fermer le comptoir pour redevenir invisibles",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -8,
            "tresor": -10,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le silence retombe sur la colline. Nous sommes seuls, mais introuvables.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q39_recolte_pure",
      "title": "Première Moisson",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les vraies semences d'avant la chute ont donné une récolte abondante de fruits frais ! Comment la répartir ?",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Un seul repas frais vaut dix discours sur l'espoir."
      },
      "choices": [
        {
          "id": "a",
          "label": "Offrir un vrai repas frais à chaque habitant",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": 2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Certains enfants goûtent une vraie pomme pour la première fois de leur vie.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Replanter 80% pour tripler la production future",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -4,
            "tresor": 16,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La patience paie : nos serres deviennent autosuffisantes !",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Croiser les graines avec des spores d'éther pour résister dehors",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": 4,
            "armee": 0,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vex obtient des pousses capables de germer même dans la cendre grise !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q40_loyaute_pillard",
      "title": "Alerte d'un Ancien Compagnon",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "L'ancien pillard que vous avez accueilli prévient qu'un chef de guerre prépare un assaut au bélier thermique dans deux nuits.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "C'est peut-être un piège... mais ses détails techniques sonnent juste."
      },
      "choices": [
        {
          "id": "a",
          "label": "Préparer un piège défensif selon ses indications",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 16,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Son renseignement était exact ! Le bélier est neutralisé avant même de toucher la porte.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'enfermer par méfiance et doubler simplement la garde",
          "shortHint": "Survivants -",
          "effects": {
            "peuple": -8,
            "tresor": -4,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'assaut est repoussé de justesse, mais vous avez brisé sa confiance.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Tenter une négociation de paix par son intermédiaire",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 4,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un pacte de non-agression est conclu contre quelques vivres et soins.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q41_corps_augmentes",
      "title": "Volontaires pour la Greffe",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Inspirés par la mécanicienne, plusieurs gardes demandent des implants runiques pour mieux résister aux radiations de la surface.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Pour reconquérir la surface, nos corps doivent évoluer !",
        "tribun": "Où s'arrête la médecine et où commence la déshumanisation ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Autoriser des implants légers et réversibles",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": 10,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos éclaireurs tiennent deux fois plus longtemps dehors sans séquelles.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lancer un programme complet de gardiens augmentés",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -10,
            "tresor": -10,
            "armee": 18,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une escouade quasi invincible veille sur le sas, mais leur regard métallique effraie.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Interdire toute augmentation non médicale",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": -6,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'abri choisit de rester humain avant tout.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q42_caverne_geothermique",
      "title": "La Source Chaude",
      "category": "Ressources",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "La caverne découverte sous l'abri abrite une source géothermique pure et des cristaux géants. Comment l'aménager ?",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "De l'eau chaude gratuite en pleine apocalypse ! C'est le jackpot !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Installer des turbines géothermiques pour tout l'abri",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 8,
            "tresor": 16,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chauffage et électricité abondants ! L'hiver nucléaire ne fait plus peur.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "En faire un sanctuaire de repos et de soins",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les vapeurs minérales guérissent les toux chroniques et rendent le sourire à tous.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Récolter les cristaux géants pour la recherche arcano-scientifique",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": 6,
            "armee": 4,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nos laboratoires font un bond de géant dans la maîtrise de l'éther.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q43_meute_lumineuse",
      "title": "La Meute du Sas",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Le loup bioluminescent que vous avez épargné revient avec trois petits devant l'entrée : ils chassent les rats mutants autour des conduits !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "bouffon": "Qui a besoin de barbelés quand on a des loups fluo qui nous aiment bien ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Construire un chenil chauffé près du sas",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -6,
            "armee": 12,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La meute lumineuse devient le symbole vivant de l'abri et protège nos abords.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les laisser libres tout en déposant des restes",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -2,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils rôdent comme des fantômes bienveillants dans le brouillard.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Recueillir des échantillons de leur sang lumineux",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 2,
            "armee": 2,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un nouvel onguent antiradiation naît de cette découverte.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q44_desertion_eclaireurs",
      "title": "Envie d'Ailleurs",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Six jeunes adultes ont préparé des sacs pour quitter l'abri : ils veulent chercher un ciel bleu au sud, mais ils comptent emporter des vivres.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Si on enferme ceux qui rêvent, on tue l'espoir de tous les autres.",
        "chanceliere": "Chaque sac de vivres qu'ils emportent manque à ceux qui restent."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les laisser partir avec des vivres et une radio",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -10,
            "armee": -4,
            "savoir": 6
          },
          "unlocks": [
            "q49_terre_verte"
          ],
          "blocks": [],
          "resultText": "Ils partent libres en promettant d'appeler s'ils trouvent une terre fertile.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les autoriser à partir mais sans équipement de l'abri",
          "shortHint": "Survivants -",
          "effects": {
            "peuple": -6,
            "tresor": 4,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La moitié renonce finalement ; les autres s'enfoncent dans la brume.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Interdire tout départ : l'abri a besoin de chaque paire de bras",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 6,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [
            "q49_terre_verte"
          ],
          "resultText": "Personne ne franchit le sas, mais l'abri ressemble désormais à une cage.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q45_eclipse_ether",
      "title": "Tempête d'Éther",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "Des éclairs violets fendent le ciel noir : une tempête d'éther frappe la surface. Nos circuits risquent de griller.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Une telle quantité d'énergie pure ne repassera peut-être jamais !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Couper tous les appareils et attendre dans le noir",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -6,
            "tresor": -6,
            "armee": 8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les ordinateurs survivent intacts, mais les heures dans le noir sont angoissantes.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Ouvrir les paratonnerres runiques pour absorber la foudre",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -4,
            "tresor": 14,
            "armee": -6,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'abri tremble comme une cloche, mais nos accumulateurs montent à 100% !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Dériver l'énergie vers les boucliers du sas",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 2,
            "tresor": -4,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le sas absorbe le choc sans une rayure.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q46_verite_cataclysme",
      "title": "Les Archives Interdites",
      "category": "Dilemme Moral",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚗️",
      "portraitColor": "#a78bfa",
      "text": "En décryptant la boîte noire du bunker, vous découvrez que les fondateurs de cet abri ont contribué à déclencher la catastrophe.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "tribun": "La vérité guérit même quand elle brûle.",
        "general": "Révéler ça maintenant déclencherait une émeute inutile."
      },
      "choices": [
        {
          "id": "a",
          "label": "Révéler toute la vérité aux survivants",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 10,
            "tresor": 0,
            "armee": -8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le choc est immense, mais l'abri jure de ne jamais répéter les erreurs du passé.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Garder le dossier secret pour éviter la panique",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 8,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le calme est préservé, mais ce lourd secret pèse sur le Conseil.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Détruire les preuves et utiliser leurs codes secrets pour l'abri",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -8,
            "tresor": 12,
            "armee": 6,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les codes déverrouillent des réserves cachées, au prix d'un mensonge fondateur.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q47_sabotage_interne",
      "title": "Le Filtre Saboté",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🛡️",
      "portraitColor": "#f87171",
      "text": "Quelqu'un a volontairement desserré une valve d'oxygène dans le secteur nord. Deux suspects : un technicien épuisé ou un nouveau venu silencieux.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "On ne prend aucun risque avec l'oxygène !",
        "bouffon": "Avant d'accuser le voisin, vérifiez toujours si le boulon n'était pas juste rouillé !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Mener une enquête transparente avec des témoins",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'enquête prouve qu'il s'agissait d'une pièce usée et non d'un sabotage : deux innocents sauvés !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Arrêter immédiatement les deux suspects par précaution",
          "shortHint": "Survivants --",
          "effects": {
            "peuple": -14,
            "tresor": 0,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le secteur est bouclé, mais la paranoïa empoisonne les dortoirs.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Utiliser un détecteur d'aura runique pour trouver le coupable",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 6,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'appareil détecte une trace de corrosion acide, innocentant les deux suspects.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q48_radio_espoir",
      "title": "La Voix des Ondes",
      "category": "Survivants",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "Nos antennes peuvent émettre un programme quotidien de musique et de nouvelles vers les terres désolées, mais cela consomme de l'énergie et signale notre présence.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "bouffon": "Un peu de guitare dans les cendres, ça vaut toutes les armures du monde !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Émettre chaque soir pour donner espoir aux survivants dehors",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 14,
            "tresor": -8,
            "armee": -8,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des dizaines de réponses émues crépitent sur la bande : nous ne sommes plus seuls !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Diffuser uniquement des conseils médicaux anonymes",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Utile et discret : la position de l'abri reste introuvable.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Rester en écoute passive totale",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -6,
            "tresor": 6,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Sécurité maximale, mais le silence radio pèse lourd.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q49_terre_verte",
      "title": "Appel du Sud",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "La radio crépite ! Les jeunes partis vers le sud ont trouvé une vallée où la pluie est claire et où l'herbe repousse !",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 6,
      "advice": {
        "tribun": "De l'herbe verte... Nous avons tenu assez longtemps pour revoir la vie !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Préparer une grande expédition pour fonder un avant-poste",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -12,
            "armee": -4,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des larmes de joie inondent l'abri : pour la première fois, l'avenir est à ciel ouvert !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Envoyer d'abord des scientifiques analyser le sol et l'éther",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Prudence payante : la vallée est saine grâce à un filon naturel d'éther purificateur.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Rester à l'abri et utiliser la vallée comme ferme extérieure",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 4,
            "tresor": 14,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les convois de vivres frais assurent la survie de l'abri pour des générations.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q50_seuil_renaissance",
      "title": "Le Grand Sas Ouvert",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "Les nuages de cendres commencent enfin à se déchirer. Le Conseil doit choisir le destin de l'abri pour les décennies à venir.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 8,
      "advice": {
        "tribun": "Il est temps de sortir de l'ombre.",
        "archimage": "Avec nos runes et nos machines, nous pouvons guérir la planète elle-même !",
        "general": "Prudence : la surface reste dangereuse tant que les pillards rôdent."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir l'abri et aider à rebâtir une cité libre à la surface",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -8,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les portes blindées s'ouvrent sur un rayon de soleil timide. Une nouvelle ère commence.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Bâtir une citadelle techno-magique purifiant les cendres",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 10,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des tours de cristal et d'acier nettoient le ciel autour de l'abri !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Garder l'abri scellé et autosuffisant tant que la surface reste incertaine",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -6,
            "tresor": 12,
            "armee": 14,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La sécurité absolue prime : l'abri demeure un bastion imprenable sous la terre.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q51_filon_ether",
      "title": "Filon d'Éther Instable",
      "category": "Crise",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "💎",
      "portraitColor": "#a78bfa",
      "text": "Un Foreuse-Bot MK-I vient de percer un filon d'éther pur dans la galerie est. Les cristaux pulsent si fort que la paroi menace de céder.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Ce filon peut alimenter le Cœur Réacteur Arcanique pendant des mois !",
        "general": "Si la poche éclate, toute l'aile est sera soufflée. Bétonnez-la !",
        "chanceliere": "Un forage prudent nous rapporterait une fortune en cristaux."
      },
      "choices": [
        {
          "id": "a",
          "label": "Extraire le filon à la main avec des cages runiques",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [
            "q62_archive_reacteur"
          ],
          "blocks": [],
          "resultText": "Les cristaux sont récoltés un à un sans explosion. Le Labo récupère des données précieuses.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Sceller la galerie avec des dalles de renfort",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le mur blindé contient la pression. L'abri reste sûr, même si le filon est perdu.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Envoyer les Foreuse-Bots extraire à plein régime",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -8,
            "tresor": 14,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une secousse secoue les dortoirs, mais les bennes reviennent pleines d'éclats d'éther !",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q52_bogue_robots",
      "title": "Runes des Robots Mineurs",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "🤖",
      "portraitColor": "#38bdf8",
      "text": "Plusieurs Cargo-Bots et Soudeur-Bots se sont arrêtés de transporter le minerai pour graver d'étranges runes sur les murs au laser.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Fascinant ! L'éther ambiant éveille peut-être une logique géométrique cachée.",
        "chanceliere": "Pendant qu'ils dessinent, les entrepôts se vident.",
        "bouffon": "Tant qu'ils n'écrivent pas « sortie par ici » pour les pillards..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Réinitialiser leurs noyaux vers les protocoles d'usine",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 2,
            "tresor": 10,
            "armee": 4,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les robots reprennent le travail à la chaîne, mais leurs gravures restent inexpliquées.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Laisser Vex copier et décoder les gravures runiques",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -2,
            "tresor": -8,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ces schémas forment un réseau de stabilisation thermique pour nos galeries profondes !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Reprogrammer les lasers pour renforcer le blindage des sas",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 10,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les Soudeur-Bots gravent des sceaux protecteurs directement sur nos portes blindées.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q53_faille_sismique",
      "title": "Faille sous l'Atelier d'Étayage",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "🪨",
      "portraitColor": "#f97316",
      "text": "Un séisme de surface vient de fissurer l'Atelier d'Étayage. Des poutres craquent et deux niveaux de l'abri menacent de s'effondrer.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 1,
      "advice": {
        "chanceliere": "Il faut réquisitionner nos réserves de pierre et de bois racinaire tout de suite.",
        "tribun": "Évacuons d'abord les dortoirs adjacents avant de penser aux stocks !",
        "general": "Les Soudeur-Bots peuvent poser des étais d'acier en urgence."
      },
      "choices": [
        {
          "id": "a",
          "label": "Mobiliser tout le stock de poutres et dalles pour étayer",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 6,
            "tresor": -12,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des heures de sueur paient : les galeries tiennent bon sans aucune victime.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Évacuer l'aile et condamner le niveau fissuré",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": -8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tout le monde est sain et sauf, mais l'abri perd de précieux mètres carrés.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Injecter un liant d'éther solidifiant dans la faille",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La roche se vitrifie en une voûte cristalline plus dure que le granit !",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q54_spores_serre",
      "title": "Champignon Géant de la Serre",
      "category": "Ressources",
      "speaker": "Intendante Lyra",
      "speakerIcon": "🍄",
      "portraitColor": "#f472b6",
      "text": "La Serre Hydro-Fongique a donné naissance à un spécimen colossal bioluminescent. Il nourrirait l'abri un mois, mais émet de légères radiations.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "chanceliere": "Un mois de réserves gratuites ne se refuse pas à la légère.",
        "tribun": "Si nos enfants tombent malades à cause de ça, ce sera un désastre !",
        "archimage": "La Distillerie d'Éther peut peut-être neutraliser sa toxicité."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le purifier à la Distillerie d'Éther avant distribution",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 6,
            "tresor": 6,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La récolte est réduite de moitié, mais les rations fongiques sont pures et délicieuses.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Le servir tel quel en rations mélangées",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -10,
            "tresor": 14,
            "armee": 0,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les entrepôts débordent, mais plusieurs mineurs se plaignent de vertiges nocturnes.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Incinérer le spécimen et stériliser la serre",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 4,
            "tresor": -10,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Aucune contamination dans l'abri, mais les ceintures se resserrent au réfectoire.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q55_decontam_saturee",
      "title": "Vapeur Comptée à la Station",
      "category": "Dilemme Moral",
      "speaker": "Médiateur Milo",
      "speakerIcon": "♨️",
      "portraitColor": "#2dd4bf",
      "text": "Six éclaireurs et quatre civils rentrent couverts de poussière acide. La Station Décontamination n'a assez de vapeur purifiée que pour cinq personnes.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Il faut diluer la vapeur et tenter de sauver tout le monde !",
        "general": "Mes éclaireurs doivent retourner patrouiller sur le sas dès demain.",
        "chanceliere": "On peut raccorder une chaudière de secours en sacrifiant du carburant."
      },
      "choices": [
        {
          "id": "a",
          "label": "Diluer les cycles pour décontaminer les dix personnes",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -6,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Tous survivent sans rancœur, mais deux gardes gardent des brûlures légères.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Brûler des cellules d'énergie pour produire plus de vapeur",
          "shortHint": "Ressources --",
          "effects": {
            "peuple": 8,
            "tresor": -12,
            "armee": 6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les dix rescapés sortent indemnes des douches, au prix d'un gros pic d'énergie.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Prioriser les éclaireurs et isoler les civils en quarantaine",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -12,
            "tresor": 4,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La garde reste opérationnelle, mais les familles des dortoirs hurlent à l'injustice.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q56_impact_meteorite",
      "title": "Cratère du Météore",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "☄️",
      "portraitColor": "#fb923c",
      "text": "Un bolide incandescent s'est écrasé à 400 mètres du sas ! Le cratère brille d'un alliage inconnu qui affole les capteurs — et attire déjà des pillards.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Si on y va avant eux avec un Cargo-Bot, à nous le métal stellaire !",
        "general": "Sortir en terrain découvert, c'est offrir une cible aux snipers des cendres.",
        "archimage": "Un fragment céleste chargé d'éther pourrait révolutionner nos alliages."
      },
      "choices": [
        {
          "id": "a",
          "label": "Sortie éclair armée pour extraire le noyau du météore",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": -6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Sous les tirs lointains, les robots hissent un bloc d'alliage stellaire dans le sas !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Observer à distance et tendre une embuscade aux pillards",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 2,
            "tresor": 4,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les pillards tombent dans le piège autour du cratère et battent en retraite.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Verrouiller le sas et attendre que la poussière retombe",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 4,
            "tresor": -4,
            "armee": 8,
            "savoir": -6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Zéro prise de risque. Le lendemain, le cratère a été vidé par d'autres.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q57_silo_cryo",
      "title": "Le Silo Cryogénique Enfoui",
      "category": "Surface",
      "speaker": "Éclaireur Pip",
      "speakerIcon": "🧊",
      "portraitColor": "#38bdf8",
      "text": "En creusant vers les couches profondes, nos Sonde-Bots Laser ont dégagé la porte givrée d'un ancien silo cryogénique. Trois voyants verts clignotent encore.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Ces capsules contiennent peut-être des spécialistes d'avant la Chute !",
        "tribun": "On ne peut pas laisser des gens gelés derrière une porte sans savoir !",
        "chanceliere": "Trois bouches ou trois cerveaux ? Dans les deux cas, réveiller le silo coûte de l'énergie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Décongeler prudemment les capsules au Labo",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Deux ingénieures d'avant la Chute s'éveillent et rejoignent nos ateliers !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Récupérer les générateurs cryogéniques sans ouvrir les cuves",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -10,
            "tresor": 14,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les condensateurs récupérés remplissent nos batteries, mais un malaise glace les couloirs.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Maintenir le silo sous alimentation et en faire un poste médical",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le silo devient une annexe médicale froide précieuse pour les cas graves.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q58_surchauffe_fonderie",
      "title": "Surchauffe de la Fonderie",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🔥",
      "portraitColor": "#f87171",
      "text": "La Fonderie de Blindage tourne jour et nuit pour forger nos plaques d'acier. La chaleur déborde dans les Dortoirs voisins et la suie encrasse les poumons.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Sans ces plaques, le prochain assaut sur le sas passera comme dans du beurre.",
        "tribun": "Les familles des dortoirs suffoquent ! Ralentissez les fours.",
        "archimage": "Un conduit d'éther froid peut récupérer cette chaleur perdue."
      },
      "choices": [
        {
          "id": "a",
          "label": "Réduire la cadence des fours et aérer les dortoirs",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -4,
            "armee": -10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'air redevient respirable dans les couchettes, mais les sas attendent leurs renforts.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Dériver la chaleur vers la Station Décontamination et le Réfectoire",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 8,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'ingénierie thermique transforme la surchauffe en eau chaude et vapeur gratuite !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Maintenir la pleine cadence et distribuer des masques",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -10,
            "tresor": 4,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les plaques de blindage s'empilent devant le sas, sous les quintes de toux.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q59_nappe_acide",
      "title": "Infiltration d'Eau Acide",
      "category": "Crise",
      "speaker": "Intendante Lyra",
      "speakerIcon": "🧪",
      "portraitColor": "#84cc16",
      "text": "Des pluies acides infiltrées par une faille souterraine rongent le mur de l'Entrepôt de Ressources. Une marée verte menace nos caisses de vivres.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Si les caisses fondent, c'est la famine garantie avant dix jours !",
        "archimage": "Nos cristaux d'éther neutralisent l'acidité si on en sacrifie quelques-uns.",
        "general": "Les robots peuvent creuser un puisard de drainage vers les profondeurs."
      },
      "choices": [
        {
          "id": "a",
          "label": "Dissoudre des cristaux d'éther pour neutraliser la nappe",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 4,
            "tresor": 8,
            "armee": 2,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'acide tourne en eau claire inoffensive : l'Entrepôt est sauvé sans perte.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Faire creuser un canal de dérivation par les robots",
          "shortHint": "Protection +",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": 8,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le flot acide est détourné dans une fosse sous le Poste de Protection.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Former une chaîne humaine pour sauver les caisses vitales",
          "shortHint": "Survivants -",
          "effects": {
            "peuple": -10,
            "tresor": 10,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Presque tous les vivres sont saufs, mais plusieurs mains portent des brûlures chimiques.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q60_rumeurs_refectoire",
      "title": "Humains contre Robots",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🍲",
      "portraitColor": "#4ade80",
      "text": "Au Réfectoire de l'Abri, la tension monte : des ouvriers accusent les Robots Mineurs de consommer plus d'énergie que les chauffages des dortoirs.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "Il faut montrer que les robots travaillent pour les humains, pas l'inverse.",
        "chanceliere": "Sans nos Cargo-Bots et Foreuse-Bots, la production tombe de moitié.",
        "bouffon": "Organisez une démonstration de cuisine par un robot : rien ne calme mieux qu'un bon bol chaud !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Éteindre la moitié des bornes robotiques la nuit pour chauffer les dortoirs",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 12,
            "tresor": -10,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les nuits redeviennent douces au dortoir, même si les galeries avancent plus lentement.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Former des équipes mixtes humain-robot avec primes de rations",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 4,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une fois associés aux mineurs, les robots deviennent de véritables mascottes d'équipe.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Rappeler sèchement que l'automatisation est prioritaire",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": -12,
            "tresor": 10,
            "armee": 6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les machines tournent à plein régime, mais le silence glacial s'installe au Réfectoire.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q61_maree_spores",
      "title": "Marée de Spores Mutantes",
      "category": "Surface",
      "speaker": "Capitaine Krag",
      "speakerIcon": "🌫️",
      "portraitColor": "#a3e635",
      "text": "Un nuage épais de spores vertes dérive sur la surface et recouvre les capteurs du Poste de Protection. Nos radars deviennent aveugles.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "Aveugles, nous sommes une proie facile. Il faut nettoyer ces antennes !",
        "archimage": "Ces spores pourraient enrichir nos serres si on les capture.",
        "bouffon": "Au moins, les pillards non plus ne nous voient plus..."
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer des drones lance-flammes dégager les radars",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": 2,
            "tresor": -8,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les radars retrouvent toute leur portée dans un panache de fumée dorée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Aspirer les spores dans les filtres du Labo pour les étudier",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le Labo isole un bio-polymère incroyable pour réparer nos combinaisons !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Fermer toutes les prises d'air et passer en veille silencieuse",
          "shortHint": "Ressources +",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": 4,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le nuage passe au bout de deux jours sans pénétrer dans les conduits.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q62_archive_reacteur",
      "title": "Schémas du Cœur Réacteur",
      "category": "Science & Magie",
      "speaker": "Techno-Mage Vex",
      "speakerIcon": "⚛️",
      "portraitColor": "#e879f9",
      "text": "Le Labo Science & Magie a décrypté un ancien schéma permettant de doubler le rendement du Cœur Réacteur Arcanique grâce à un anneau de résonance.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 7,
      "advice": {
        "archimage": "C'est l'aboutissement de la fusion entre physique nucléaire et runes d'éther !",
        "general": "Toute modification du cœur pendant qu'il tourne comporte un risque d'explosion.",
        "chanceliere": "Doubler l'énergie réglerait la moitié de nos pénuries !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Construire l'anneau complet et pousser le réacteur à 200%",
          "shortHint": "Science & Magie ++",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": -4,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un halo violet illumine la salle du cœur : tout l'abri baigne dans une énergie abondante !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Appliquer seulement les stabilisateurs de sécurité",
          "shortHint": "Protection +",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 10,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le réacteur devient pratiquement immunisé aux secousses et aux tempêtes d'éther.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Archiver le plan sans toucher au réacteur en marche",
          "shortHint": "Survivants +",
          "effects": {
            "peuple": 4,
            "tresor": 2,
            "armee": 6,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La prudence l'emporte : personne ne dort à côté d'une expérience expérimentale.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q63_sapeurs_pillards",
      "title": "Sapeurs sous le Sas",
      "category": "Protection",
      "speaker": "Capitaine Krag",
      "speakerIcon": "⛏️",
      "portraitColor": "#ef4444",
      "text": "Nos capteurs sismiques détectent des pioches et des foreuses clandestines : une bande de pillards creuse un tunnel latéral pour contourner notre Poste de Protection !",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "general": "Creusons à leur rencontre et faisons-leur regretter d'avoir touché une pelle !",
        "archimage": "Un gaz soporifique injecté dans leur galerie les neutraliserait sans sang.",
        "chanceliere": "Si on effondre leur tunnel, on récupère peut-être leur matériel."
      },
      "choices": [
        {
          "id": "a",
          "label": "Contre-forer avec nos Foreuse-Bots et repousser l'assaut",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -4,
            "tresor": 6,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pris à revers dans la roche, les sapeurs abandonnent leurs outils et fuient !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Injecter une vapeur soporifique de la Distillerie dans leur conduit",
          "shortHint": "Science & Magie +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 8,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les sapeurs s'endorment sans un coup de feu ; leurs foreuses sont confisquées.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Effondrer la galerie latérale avec des charges contrôlées",
          "shortHint": "Ressources -",
          "effects": {
            "peuple": 2,
            "tresor": -8,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des tonnes de granit bloquent le passage. Le Poste de Protection reste inviolé.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q64_assemblee_batisseurs",
      "title": "L'Assemblée des Bâtisseurs",
      "category": "Survivants",
      "speaker": "Médiateur Milo",
      "speakerIcon": "🏗️",
      "portraitColor": "#fbbf24",
      "text": "Mineurs, ingénieurs et survivants se réunissent dans le grand hall avec un plan ambitieux : transformer l'Abri en véritable cité souterraine durable.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 9,
      "advice": {
        "tribun": "Donnons aux gens la fierté de bâtir un foyer, pas seulement un bunker !",
        "chanceliere": "Un tel chantier demande une planification rigoureuse de nos stocks.",
        "general": "Faisons-en surtout une forteresse capable de résister à cent ans de tempêtes."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lancer les grands travaux de places, jardins fongiques et écoles",
          "shortHint": "Survivants ++",
          "effects": {
            "peuple": 16,
            "tresor": -12,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des fresques éclairent les galeries : l'Abri devient une cité souterraine pleine de vie !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Financer un réseau automatisé de robots et galeries marchandes",
          "shortHint": "Ressources ++",
          "effects": {
            "peuple": 4,
            "tresor": 14,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les rails de Cargo-Bots desservent chaque module sans fatigue ni pénurie.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Prioriser des bastions souterrains et sas multi-niveaux",
          "shortHint": "Protection ++",
          "effects": {
            "peuple": -2,
            "tresor": -8,
            "armee": 16,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chaque secteur devient un compartiment blindé autonome, prêt à tout cataclysme.",
          "mood": "neutral"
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
