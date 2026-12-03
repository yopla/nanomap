// Données par défaut et magasin localStorage pour 3 Choix (extensions/minigd/3choix/data/default_data.js)
(function () {
  const STORAGE_KEY = "assemblage_3choix_custom_data_v1";
  const DEFAULT_DATA = {
  "version": 1,
  "title": "3 Choix — Le Conseil Astral",
  "resources": [
    {
      "id": "peuple",
      "name": "Peuple",
      "icon": "👥",
      "color": "#4ade80",
      "start": 50,
      "lowDeathTitle": "Révolte de la Place Astrale",
      "lowDeathText": "Épuisée par vos décrets, la foule envahit le palais avec des fourches à plasma. Votre couronne roule jusque dans les douves.",
      "highDeathTitle": "Démocratie Sauvage & Anarchie",
      "highDeathText": "Le peuple se sent si tout-puissant qu'il vote votre mise à la retraite immédiate pour élire un lama savant à votre place."
    },
    {
      "id": "tresor",
      "name": "Trésor",
      "icon": "💰",
      "color": "#fbbf24",
      "start": 50,
      "lowDeathTitle": "Banqueroute Royale",
      "lowDeathText": "Les coffres ne contiennent plus qu'un bouton en laiton et une toile d'araignée. Vos créanciers saisissent le trône.",
      "highDeathTitle": "Ivresse de l'Or",
      "highDeathText": "Vos salles croulent sous tant d'or que les marchands forment un cartel et rachètent le royaume en viager sans vous consulter."
    },
    {
      "id": "armee",
      "name": "Armée",
      "icon": "🛡️",
      "color": "#f87171",
      "start": 50,
      "lowDeathTitle": "Frontières Ouvertes aux Pillards",
      "lowDeathText": "Sans garnison pour tenir les remparts, les bandits de la Nébuleuse entrent au palais comme dans un moulin.",
      "highDeathTitle": "Coup d'État des Généraux",
      "highDeathText": "Trop puissante et sûre d'elle, la garde prétorienne vous escorte poliment vers une cellule dorée. « Pour votre sécurité, Majesté. »"
    },
    {
      "id": "savoir",
      "name": "Savoir",
      "icon": "🔮",
      "color": "#a78bfa",
      "start": 50,
      "lowDeathTitle": "Âge des Ténèbres",
      "lowDeathText": "Plus personne ne sait lire les cadrans du réacteur ni soigner un rhume. Une éclipse banale déclenche la panique générale.",
      "highDeathTitle": "Singularité des Érudits",
      "highDeathText": "Vos mages-chercheurs ouvrent une brèche dimensionnelle et remplacent la monarchie par un algorithme omniscient."
    }
  ],
  "advisors": [
    {
      "id": "chanceliere",
      "name": "Chancelière Lyra",
      "role": "Maîtresse des Comptes",
      "icon": "📜",
      "color": "#fbbf24",
      "focusResource": "tresor",
      "bias": "pragmatic",
      "catchphrase": "Un royaume sans or est un château de sable sous la pluie."
    },
    {
      "id": "general",
      "name": "Général Krag",
      "role": "Commandant de la Garde",
      "icon": "⚔️",
      "color": "#f87171",
      "focusResource": "armee",
      "bias": "hawk",
      "catchphrase": "La diplomatie fonctionne bien mieux avec deux légions derrière soi."
    },
    {
      "id": "archimage",
      "name": "Archimage Vex",
      "role": "Gardien des Arcanes",
      "icon": "🔮",
      "color": "#a78bfa",
      "focusResource": "savoir",
      "bias": "mystic",
      "catchphrase": "L'ignorance coûte toujours plus cher que la plus folle des expériences."
    },
    {
      "id": "tribun",
      "name": "Tribun Milo",
      "role": "Voix des Faubourgs",
      "icon": "🗣️",
      "color": "#4ade80",
      "focusResource": "peuple",
      "bias": "populist",
      "catchphrase": "Écoutez la rue avant que la rue ne cesse de vous écouter."
    },
    {
      "id": "bouffon",
      "name": "Bouffon Pip",
      "role": "Observateur Impertinent",
      "icon": "🃏",
      "color": "#38bdf8",
      "focusResource": "balanced",
      "bias": "chaotic",
      "catchphrase": "Quand les quatre sages se disputent, le fou voit l'issue de secours !"
    }
  ],
  "questions": [
    {
      "id": "q01_taxe_comete",
      "title": "La Taxe de la Comète",
      "category": "Économie",
      "speaker": "Chancelière Lyra",
      "speakerIcon": "📜",
      "portraitColor": "#fbbf24",
      "text": "Les greniers royaux sonnent creux alors qu'une comète de glace survole nos champs. Comment financer l'hiver ?",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Les marchands ont les reins solides, mais méfiez-vous de leur rancune au prochain marché.",
        "tribun": "Épargnez les villages, Majesté ! Ils n'ont déjà plus de bois pour l'âtre.",
        "bouffon": "Ou alors taxez la comète elle-même, elle passe sans péage depuis trois siècles !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Taxer les guildes marchandes",
          "shortHint": "Trésor + • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 14,
            "armee": -4,
            "savoir": 0
          },
          "unlocks": [
            "q21_greve_marchands"
          ],
          "blocks": [],
          "resultText": "Les guildes râlent dans leurs moustaches, mais le peuple applaudit et les coffres respirent.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Prélever une dîme sur les villages",
          "shortHint": "Trésor ++ • Peuple --",
          "effects": {
            "peuple": -16,
            "tresor": 18,
            "armee": 4,
            "savoir": -2
          },
          "unlocks": [
            "q22_revolte_pain"
          ],
          "blocks": [],
          "resultText": "L'or afflue au château pendant que des graffitis peu flatteurs fleurissent sur les fontaines.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Lancer un emprunt auprès des mages",
          "shortHint": "Savoir + • Trésor +",
          "effects": {
            "peuple": 2,
            "tresor": 8,
            "armee": -2,
            "savoir": 10
          },
          "unlocks": [
            "q23_dette_arcanique"
          ],
          "blocks": [],
          "resultText": "L'Académie ouvre ses réserves contre un droit de regard sur les archives royales.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q02_recrutement_garde",
      "title": "Les Portes Sans Sentinelles",
      "category": "Armée",
      "speaker": "Général Krag",
      "speakerIcon": "⚔️",
      "portraitColor": "#f87171",
      "text": "Nos tours de guet du Nord comptent plus de corbeaux que de soldats. Le général réclame des renforts.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Des hommes motivés ou des golems : tout vaut mieux que des remparts vides !",
        "archimage": "Mes golems n'ont besoin ni de bottes ni de retraite, un détail budgétaire charmant."
      },
      "choices": [
        {
          "id": "a",
          "label": "Enrôler les volontaires avec prime",
          "shortHint": "Armée + • Trésor -",
          "effects": {
            "peuple": 4,
            "tresor": -12,
            "armee": 16,
            "savoir": 0
          },
          "unlocks": [
            "q24_tournoi_recrues"
          ],
          "blocks": [],
          "resultText": "Les jeunes des faubourgs signent en masse grâce à la solde généreuse.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Déployer des golems de garde",
          "shortHint": "Armée + • Savoir + • Trésor -",
          "effects": {
            "peuple": -4,
            "tresor": -10,
            "armee": 12,
            "savoir": 10
          },
          "unlocks": [
            "q25_bug_golems"
          ],
          "blocks": [
            "q26_conscription_forcee"
          ],
          "resultText": "Des sentinelles d'obsidienne montent la garde sans jamais dormir ni réclamer de soupe.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Décréter la conscription obligatoire",
          "shortHint": "Armée ++ • Peuple --",
          "effects": {
            "peuple": -18,
            "tresor": 2,
            "armee": 20,
            "savoir": -4
          },
          "unlocks": [
            "q26_conscription_forcee"
          ],
          "blocks": [
            "q25_bug_golems"
          ],
          "resultText": "Les rangs se remplissent à marche forcée, mais les familles maudissent le tambour recruteur.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q03_observatoire_brume",
      "title": "L'Observatoire Fissuré",
      "category": "Arcanes",
      "speaker": "Archimage Vex",
      "speakerIcon": "🔮",
      "portraitColor": "#a78bfa",
      "text": "La grande lentille astrale menace de céder. Sans elle, impossible de prévoir les pluies de météores.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Couper nos yeux vers le ciel, c'est naviguer de nuit sans lanterne.",
        "chanceliere": "Le cristal pur coûte deux ponts de pierre… négociez le cuivre si nos coffres flanchent."
      },
      "choices": [
        {
          "id": "a",
          "label": "Financer une lentille en cristal pur",
          "shortHint": "Savoir ++ • Trésor --",
          "effects": {
            "peuple": 2,
            "tresor": -16,
            "armee": 0,
            "savoir": 18
          },
          "unlocks": [
            "q27_etoile_jumelle"
          ],
          "blocks": [],
          "resultText": "Un chef-d'œuvre optique illumine la coupole et dévoile deux lunes oubliées.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Bricoler avec des miroirs de cuivre",
          "shortHint": "Savoir + • Trésor -",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 2,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'image tremble un peu, mais les prévisions météo suffisent à sauver les semailles.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Transformer la tour en bastion",
          "shortHint": "Armée + • Savoir --",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 14,
            "savoir": -14
          },
          "unlocks": [],
          "blocks": [
            "q27_etoile_jumelle"
          ],
          "resultText": "Les astronomes déménagent à la cave pendant qu'on installe des balistes sur le toit.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q04_foire_lanternes",
      "title": "La Foire des Lanternes",
      "category": "Peuple",
      "speaker": "Tribun Milo",
      "speakerIcon": "🗣️",
      "portraitColor": "#4ade80",
      "text": "La ville basse réclame trois jours de fête pour célébrer la fin des brumes. Les caisses sont prudentes.",
      "initialUnlocked": true,
      "repeatable": true,
      "weight": 0.8,
      "minTurn": 0,
      "advice": {
        "tribun": "Un peu de joie évite bien des séditions !",
        "bouffon": "Si vous annulez la foire, je devrai jongler devant un mur vide. Pitié."
      },
      "choices": [
        {
          "id": "a",
          "label": "Grand festival financé par la Cour",
          "shortHint": "Peuple ++ • Trésor --",
          "effects": {
            "peuple": 18,
            "tresor": -14,
            "armee": -2,
            "savoir": 4
          },
          "unlocks": [
            "q28_bal_masque"
          ],
          "blocks": [],
          "resultText": "Des lanternes flottantes embrasent le ciel et votre nom est chanté jusqu'à l'aube.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Foire autogérée avec sécurité légère",
          "shortHint": "Peuple + • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": -6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les échoppes paient leur place et le peuple s'amuse sans vider le Trésor.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Annuler par mesure d'austérité",
          "shortHint": "Peuple -- • Trésor + • Armée +",
          "effects": {
            "peuple": -16,
            "tresor": 10,
            "armee": 6,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les rues restent silencieuses et grises. On chuchote que vous craignez les attroupements.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q05_marchand_relique",
      "title": "Le Colporteur de Reliques",
      "category": "Mystère",
      "speaker": "Marchand Kael",
      "speakerIcon": "🧳",
      "portraitColor": "#38bdf8",
      "text": "Un voyageur encapuchonné propose un coffret scellé censé contenir « la boussole d'un ancien vaisseau ».",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Ces boussoles anciennes ouvrent parfois des savoirs perdus… achetez-la !",
        "general": "Un inconnu qui rôde près du palais mérite un interrogatoire en règle."
      },
      "choices": [
        {
          "id": "a",
          "label": "Acheter le coffret rubis sur l'ongle",
          "shortHint": "Savoir + • Trésor -",
          "effects": {
            "peuple": 0,
            "tresor": -12,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [
            "q29_carte_stellaire"
          ],
          "blocks": [],
          "resultText": "À l'intérieur brille une carte stellaire vivante qui palpite au creux de votre main.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Confisquer l'objet pour enquête",
          "shortHint": "Armée + • Peuple - • Savoir +",
          "effects": {
            "peuple": -6,
            "tresor": 2,
            "armee": 10,
            "savoir": 8
          },
          "unlocks": [
            "q30_ombre_colporteur"
          ],
          "blocks": [],
          "resultText": "Le colporteur file par la fenêtre en jurant, mais la garde sécurise l'artefact.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Le chasser comme charlatan",
          "shortHint": "Trésor + • Savoir -",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": 4,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [
            "q29_carte_stellaire"
          ],
          "resultText": "Le marchand hausse les épaules et part vendre sa pacotille à un duché voisin.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q06_pont_effondre",
      "title": "Le Pont du Grand Ravin",
      "category": "Économie",
      "speaker": "Maître Bâtisseur Orin",
      "speakerIcon": "🧱",
      "portraitColor": "#fb923c",
      "text": "Le pont reliant les mines d'ambre à la capitale vient de s'effondrer dans le canyon.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Les mines d'ambre paieront vite le nouveau pont si vous investissez maintenant.",
        "general": "Mes troupes ne sont pas des castors, Majesté."
      },
      "choices": [
        {
          "id": "a",
          "label": "Bâtir un pont suspendu dernier cri",
          "shortHint": "Trésor -- • Peuple + • Savoir +",
          "effects": {
            "peuple": 10,
            "tresor": -16,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [
            "q31_boom_ambre"
          ],
          "blocks": [],
          "resultText": "Les câbles d'alliage tendent le vide avec élégance : les charrettes roulent deux fois plus vite.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Réquisitionner les soldats pour réparer",
          "shortHint": "Armée - • Peuple - • Trésor +",
          "effects": {
            "peuple": -8,
            "tresor": 6,
            "armee": -12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le pont tient debout en bois brut, mais les légionnaires grognent d'avoir joué aux charpentiers.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Installer un bac payant au fond",
          "shortHint": "Trésor + • Peuple --",
          "effects": {
            "peuple": -14,
            "tresor": 14,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le péage rapporte gros, mais les mineurs perdent trois heures par trajet.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q07_peste_spores",
      "title": "La Toux des Spores Bleues",
      "category": "Crise",
      "speaker": "Guérisseuse Sélène",
      "speakerIcon": "🧪",
      "portraitColor": "#34d399",
      "text": "Une brume bleutée fait tousser tout le quartier des tanneurs. Les rumeurs parlent de malédiction.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Soignez-les ! Un quartier bouclé sans vivres devient une poudrière.",
        "archimage": "Isoler les spores tout en étudiant leur composition nous éviterait le pire."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir l'infirmerie royale & distribuer des filtres",
          "shortHint": "Peuple ++ • Trésor - • Savoir +",
          "effects": {
            "peuple": 16,
            "tresor": -14,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [
            "q32_remede_universel"
          ],
          "blocks": [],
          "resultText": "L'épidémie est enrayée en cinq jours. Les tanneurs vous offrent une bannière brodée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Mettre le quartier en quarantaine stricte",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -16,
            "tresor": -4,
            "armee": 12,
            "savoir": 4
          },
          "unlocks": [
            "q33_tunnel_quarantaine"
          ],
          "blocks": [],
          "resultText": "La toux reste contenue derrière les barricades, mais les habitants se sentent abandonnés.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Brûler des herbes sacrées sur les places",
          "shortHint": "Peuple + • Savoir --",
          "effects": {
            "peuple": 6,
            "tresor": -4,
            "armee": 0,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'odeur rassure les foules, même si les érudits s'arrachent les cheveux devant les vrais malades.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q08_duel_champions",
      "title": "Le Duel des Deux Généraux",
      "category": "Armée",
      "speaker": "Général Krag",
      "speakerIcon": "⚔️",
      "portraitColor": "#f87171",
      "text": "Deux commandants d'élite se disputent le commandement de l'avant-garde et exigent un duel à mort.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Faites-les jouer aux échecs avec des pièces de quarante kilos : spectacle garanti !",
        "general": "L'armée respecte la discipline, pas les querelles de cour."
      },
      "choices": [
        {
          "id": "a",
          "label": "Imposer un duel tactique non létal",
          "shortHint": "Armée + • Savoir +",
          "effects": {
            "peuple": 4,
            "tresor": 0,
            "armee": 10,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils s'affrontent à l'épée de bois devant la cour et deviennent rivaux… mais alliés.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Autoriser le vrai duel pour l'exemple",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -12,
            "tresor": 0,
            "armee": 16,
            "savoir": -6
          },
          "unlocks": [
            "q34_vendetta_clan"
          ],
          "blocks": [],
          "resultText": "Le vainqueur est acclamé par la caserne, mais le sang versé choque les citoyens.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Les rétrograder tous les deux en patrouille",
          "shortHint": "Peuple + • Armée --",
          "effects": {
            "peuple": 8,
            "tresor": 4,
            "armee": -16,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La paix revient au mess des officiers, au prix d'une nette baisse de moral dans la garde.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q09_imprimerie_clandestine",
      "title": "Les Gazettes Satiriques",
      "category": "Cour",
      "speaker": "Tribun Milo",
      "speakerIcon": "🗞️",
      "portraitColor": "#4ade80",
      "text": "Des tracts moqueurs caricaturant votre couronne circulent chaque matin dans les tavernes.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "S'il est vraiment drôle, engagez-le ! S'il est mauvais, jetez-lui des tomates.",
        "tribun": "Censurer la satire ne fait que la rendre héroïque."
      },
      "choices": [
        {
          "id": "a",
          "label": "Légitimer la presse et créer une gazette libre",
          "shortHint": "Peuple + • Savoir + • Armée -",
          "effects": {
            "peuple": 14,
            "tresor": -4,
            "armee": -8,
            "savoir": 12
          },
          "unlocks": [
            "q35_gazette_enquete"
          ],
          "blocks": [],
          "resultText": "Les caricatures deviennent plus fines et le peuple loue votre sens de l'humour royal.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Saisir les presses en pleine nuit",
          "shortHint": "Armée + • Peuple -- • Savoir -",
          "effects": {
            "peuple": -14,
            "tresor": 2,
            "armee": 12,
            "savoir": -10
          },
          "unlocks": [
            "q36_reseau_clandestin"
          ],
          "blocks": [],
          "resultText": "Les ateliers sont fermés, mais les blagues circulent désormais à voix basse.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Engager le caricaturiste comme bouffon adjoint",
          "shortHint": "Peuple + • Trésor -",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pip adopte un rival hilarant et les tavernes rient avec vous plutôt que contre vous.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q10_meteorite_fer",
      "title": "Le Cratère d'Étoile Noire",
      "category": "Mystère",
      "speaker": "Mineure Véra",
      "speakerIcon": "☄️",
      "portraitColor": "#c084fc",
      "text": "Un bloc de métal stellaire chaud a creusé un cratère près des vergers. Il bourdonne doucement.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Trois coffres d'or immédiats… ou des décennies de progrès. À vous de peser.",
        "archimage": "Ne vendez pas une étoile tombée du ciel ! Nous ignorons ce qu'elle contient."
      },
      "choices": [
        {
          "id": "a",
          "label": "Le confier aux forgerons militaires",
          "shortHint": "Armée ++ • Savoir -",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 18,
            "savoir": -6
          },
          "unlocks": [
            "q37_lames_chantantes"
          ],
          "blocks": [],
          "resultText": "Des lames bleu nuit incapables de s'émousser équipent bientôt votre garde.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "L'enfermer au laboratoire arcanique",
          "shortHint": "Savoir ++ • Armée -",
          "effects": {
            "peuple": -2,
            "tresor": -6,
            "armee": -6,
            "savoir": 18
          },
          "unlocks": [
            "q38_reacteur_astral"
          ],
          "blocks": [],
          "resultText": "Le métal génère une énergie pure qui double le rendement des lampes de la cité.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Le vendre au plus offrant étranger",
          "shortHint": "Trésor ++ • Savoir --",
          "effects": {
            "peuple": -4,
            "tresor": 22,
            "armee": 0,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une caravane repart avec la pierre contre trois coffres d'or massif.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q11_ambassade_corail",
      "title": "L'Émissaire de l'Archipel",
      "category": "Cour",
      "speaker": "Envoyée Naïa",
      "speakerIcon": "🐚",
      "portraitColor": "#2dd4bf",
      "text": "Une ambassadrice des îles propose un traité commercial exclusif, mais exige le monopole sur le sel.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "tribun": "Le sel est vital pour conserver les vivres du peuple !",
        "chanceliere": "Un traité maritime ouvre de nouveaux ports fiscaux très lucratifs."
      },
      "choices": [
        {
          "id": "a",
          "label": "Signer le pacte commercial",
          "shortHint": "Trésor ++ • Peuple -",
          "effects": {
            "peuple": -10,
            "tresor": 18,
            "armee": 2,
            "savoir": 4
          },
          "unlocks": [
            "q39_pirates_lagune"
          ],
          "blocks": [],
          "resultText": "Les navires débarquent épices et soieries, mais le prix du sel grimpe sur les étals.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Négocier un échange culturel et savant",
          "shortHint": "Savoir + • Peuple + • Trésor -",
          "effects": {
            "peuple": 8,
            "tresor": -4,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Leurs navigateurs partagent leurs cartes des courants avec nos érudits.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Refuser tout monopole et renforcer les côtes",
          "shortHint": "Peuple + • Armée + • Trésor -",
          "effects": {
            "peuple": 8,
            "tresor": -10,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les salines locales acclament votre fermeté pendant que la flotte se tient prête.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q12_ecole_nocturne",
      "title": "L'École des Veilleurs",
      "category": "Arcanes",
      "speaker": "Maîtresse Alba",
      "speakerIcon": "📚",
      "portraitColor": "#818cf8",
      "text": "Des artisans souhaitent apprendre la géométrie et la médecine le soir après l'atelier.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Des artisans instruits résolvent en une heure des pannes qui nous prennent un mois.",
        "general": "Trop d'esprits critiques dans les casernes peut compliquer l'obéissance…"
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir l'école gratuite pour tous",
          "shortHint": "Savoir ++ • Peuple + • Trésor -",
          "effects": {
            "peuple": 12,
            "tresor": -12,
            "armee": -4,
            "savoir": 16
          },
          "unlocks": [
            "q40_concours_inventeurs"
          ],
          "blocks": [],
          "resultText": "Les lanternes brillent tard et une nouvelle génération d'inventeurs éclôt.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Réserver les cours aux officiers et commis",
          "shortHint": "Savoir + • Armée + • Peuple -",
          "effects": {
            "peuple": -8,
            "tresor": -4,
            "armee": 10,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'administration gagne en précision, mais les faubourgs grincent des dents.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Rejeter l'idée : le travail passe d'abord",
          "shortHint": "Trésor + • Savoir -- • Peuple -",
          "effects": {
            "peuple": -8,
            "tresor": 10,
            "armee": 2,
            "savoir": -14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les ateliers tournent à plein régime mais le royaume s'ankylose.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q13_dragon_marais",
      "title": "La Bête des Marais Fumants",
      "category": "Crise",
      "speaker": "Éclaireur Tarek",
      "speakerIcon": "🐊",
      "portraitColor": "#84cc16",
      "text": "Un reptile géant bloque la route du Sud en réclamant deux chariots de poisson par semaine.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "On ne négocie pas avec un lézard de vingt mètres !",
        "archimage": "Un spécimen vivant et pacifique vaut dix trophées empaillés."
      },
      "choices": [
        {
          "id": "a",
          "label": "Monter une expédition de chasse",
          "shortHint": "Armée + • Peuple + • Trésor -",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": 14,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La créature est repoussée dans les grands fonds ; la route redevient sûre.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Payer le tribut et l'étudier à distance",
          "shortHint": "Savoir + • Trésor - • Armée -",
          "effects": {
            "peuple": -2,
            "tresor": -12,
            "armee": -8,
            "savoir": 14
          },
          "unlocks": [
            "q41_pacte_dragon"
          ],
          "blocks": [],
          "resultText": "La bête se laisse observer et révèle des herbes médicinales inconnues sous ses écailles.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Détourner la route par les collines",
          "shortHint": "Trésor - • Peuple -",
          "effects": {
            "peuple": -8,
            "tresor": -8,
            "armee": 4,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les convois arrivent avec deux jours de retard, mais sans perte humaine.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q14_banque_nains",
      "title": "Le Coffre des Souterrains",
      "category": "Économie",
      "speaker": "Banquier Durn",
      "speakerIcon": "🏦",
      "portraitColor": "#eab308",
      "text": "Les maîtres des coffres souterrains proposent de prêter sans intérêt pendant un an… contre une clé de la citadelle.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Ne donnez JAMAIS les clés d'une forteresse à un banquier.",
        "chanceliere": "L'offre est tentante, mais un audit maison est plus sûr."
      },
      "choices": [
        {
          "id": "a",
          "label": "Accepter le prêt et livrer la clé",
          "shortHint": "Trésor ++ • Armée --",
          "effects": {
            "peuple": 4,
            "tresor": 22,
            "armee": -16,
            "savoir": 0
          },
          "unlocks": [
            "q42_saisie_citadelle"
          ],
          "blocks": [],
          "resultText": "Les caisses débordent d'argent frais, mais leurs gardes scrutent nos couloirs.",
          "mood": "danger"
        },
        {
          "id": "b",
          "label": "Refuser et auditer les comptes royaux",
          "shortHint": "Trésor + • Peuple + • Savoir +",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vous découvrez trois caisses oubliées dans les caves et évitez tout chantage.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Proposer un bail minier à la place",
          "shortHint": "Trésor + • Peuple - • Savoir +",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils repartent avec des permis d'excavation et la citadelle reste inviolée.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q15_horloge_citadelle",
      "title": "L'Horloge Désynchronisée",
      "category": "Arcanes",
      "speaker": "Horloger Zénon",
      "speakerIcon": "🕰️",
      "portraitColor": "#a855f7",
      "text": "Le grand beffroi sonne treize coups à midi et les horloges du palais reculent de dix minutes.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Treize coups à midi ! Enfin une heure supplémentaire pour la sieste royale !",
        "archimage": "Un glissement temporel non surveillé peut effilocher tout le quartier Nord."
      },
      "choices": [
        {
          "id": "a",
          "label": "Démonter le mécanisme avec les mages",
          "shortHint": "Savoir ++ • Trésor -",
          "effects": {
            "peuple": -2,
            "tresor": -10,
            "armee": 0,
            "savoir": 16
          },
          "unlocks": [
            "q43_echo_futur"
          ],
          "blocks": [],
          "resultText": "Vous découvrez un cristal temporel fêlé qui stabilise le temps une fois recalibré.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Standardiser le royaume sur l'heure du tambour",
          "shortHint": "Armée + • Peuple + • Savoir -",
          "effects": {
            "peuple": 6,
            "tresor": 2,
            "armee": 10,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Simple et efficace : tout le monde dîne quand la cloche de la garde résonne.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Ignorer : les journées semblent plus longues !",
          "shortHint": "Peuple + • Trésor - • Savoir +",
          "effects": {
            "peuple": 8,
            "tresor": -6,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les boulangers se trompent de fournée, mais le peuple adore cette drôle de pause.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q16_moisson_geant",
      "title": "Les Citrouilles Géantes",
      "category": "Peuple",
      "speaker": "Fermière Rosalie",
      "speakerIcon": "🎃",
      "portraitColor": "#f97316",
      "text": "Un engrais expérimental a fait pousser des courges grosses comme des chaumières. Le village ne sait qu'en faire.",
      "initialUnlocked": true,
      "repeatable": true,
      "weight": 0.85,
      "minTurn": 0,
      "advice": {
        "tribun": "Nourrissez les familles avant tout !",
        "archimage": "Cette graine mutante pourrait nourrir dix provinces si on l'étudie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser une distribution gratuite",
          "shortHint": "Peuple ++ • Trésor -",
          "effects": {
            "peuple": 18,
            "tresor": -6,
            "armee": 0,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne n'a faim cet automne et les enfants sculptent des cabanes comestibles.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Racheter la récolte pour les rations d'armée",
          "shortHint": "Armée + • Trésor - • Peuple +",
          "effects": {
            "peuple": 6,
            "tresor": -10,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La garnison mange de la soupe de courge pendant deux mois sans s'affaiblir.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Exproprier le champ pour le laboratoire",
          "shortHint": "Savoir ++ • Peuple --",
          "effects": {
            "peuple": -14,
            "tresor": 4,
            "armee": 2,
            "savoir": 16
          },
          "unlocks": [
            "q44_mutation_vergers"
          ],
          "blocks": [],
          "resultText": "Les savants isolent l'enzyme de croissance, mais Rosalie jure de ne plus rien signaler.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q17_tour_guet_signal",
      "title": "Feux dans la Nuit",
      "category": "Armée",
      "speaker": "Vigie Corvus",
      "speakerIcon": "🔥",
      "portraitColor": "#ef4444",
      "text": "Trois feux d'alerte s'allument sur la crête Ouest, puis s'éteignent aussitôt. Piège ou faux signal ?",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "general": "Ignorer un feu de guet est la faute numéro un du manuel militaire.",
        "chanceliere": "Deux éclaireurs coûtent vingt fois moins cher qu'une charge de cavalerie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Envoyer toute la cavalerie en force",
          "shortHint": "Armée + • Trésor - • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": -10,
            "armee": 12,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "C'était une patrouille égarée : le déploiement dissuade néanmoins des rôdeurs voisins.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Envoyer deux éclaireurs silencieux",
          "shortHint": "Savoir + • Armée +",
          "effects": {
            "peuple": 2,
            "tresor": -2,
            "armee": 6,
            "savoir": 10
          },
          "unlocks": [
            "q45_reseau_espions"
          ],
          "blocks": [],
          "resultText": "Ils démasquent un nid d'espions sans déclencher d'alarme inutile.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Ne rien faire et économiser la sortie",
          "shortHint": "Trésor + • Armée --",
          "effects": {
            "peuple": -4,
            "tresor": 10,
            "armee": -14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un hameau frontalier est pillé à l'aube. La garnison vous regarde d'un œil glacé.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q18_astrologue_eclipse",
      "title": "L'Éclipse du Couronnement",
      "category": "Mystère",
      "speaker": "Oracle Mira",
      "speakerIcon": "🌑",
      "portraitColor": "#6366f1",
      "text": "Une éclipse totale aura lieu demain. Le peuple redoute un mauvais présage pour votre règne.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "archimage": "Éduquez-les ! La science dissipe la superstition pour toujours.",
        "bouffon": "Faites semblant d'avoir avalé le soleil et de le recracher, succès garanti."
      },
      "choices": [
        {
          "id": "a",
          "label": "Expliquer le phénomène en place publique",
          "shortHint": "Savoir ++ • Peuple +",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": 0,
            "savoir": 16
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des lentilles teintées sont distribuées : la peur laisse place à l'émerveillement collectif.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Mettre en scène un rituel de victoire solaire",
          "shortHint": "Peuple + • Armée + • Savoir -",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": 8,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Quand le soleil revient au signal de votre sceptre, la foule crie au miracle !",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Décréter le couvre-feu pendant l'ombre",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -12,
            "tresor": 0,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Chacun reste calfeutré derrière ses volets dans une angoisse sourde.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q19_route_pavee",
      "title": "La Boue des Caravanes",
      "category": "Économie",
      "speaker": "Marchande Tessa",
      "speakerIcon": "🛒",
      "portraitColor": "#f59e0b",
      "text": "Les pluies ont transformé l'artère marchande en bourbier. Les chariots s'enlisent jusqu'aux essieux.",
      "initialUnlocked": true,
      "repeatable": true,
      "weight": 0.75,
      "minTurn": 0,
      "advice": {
        "chanceliere": "Une route pavée s'amortit toute seule par la hausse des échanges.",
        "tribun": "Pas de corvée gratuite ! Les paysans ont déjà payé leur impôt."
      },
      "choices": [
        {
          "id": "a",
          "label": "Paver l'artère en dalles durables",
          "shortHint": "Trésor - • Peuple + • Savoir +",
          "effects": {
            "peuple": 10,
            "tresor": -12,
            "armee": 2,
            "savoir": 6
          },
          "unlocks": [
            "q46_foire_continentale"
          ],
          "blocks": [],
          "resultText": "Le commerce double en un mois : les marchands baptisent la voie à votre nom.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Instaurer une corvée villageoise gratuite",
          "shortHint": "Trésor + • Peuple --",
          "effects": {
            "peuple": -16,
            "tresor": 12,
            "armee": 2,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La route est sèche, mais les paysans ont manqué leurs propres récoltes pour la paver.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Laisser les marchands financer contre péage",
          "shortHint": "Trésor + • Peuple -",
          "effects": {
            "peuple": -6,
            "tresor": 10,
            "armee": 0,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le péage enrichit les guichets sans coûter un sou à la couronne.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q20_conseil_secret",
      "title": "Chuchotements dans la Galerie",
      "category": "Cour",
      "speaker": "Maître Espion Vane",
      "speakerIcon": "🎭",
      "portraitColor": "#ec4899",
      "text": "Votre maître espion vous remet une liste de notables qui dînent souvent en secret chez un duc ambitieux.",
      "initialUnlocked": true,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 0,
      "advice": {
        "bouffon": "Invitez-vous au dîner en apportant le dessert : rien ne désarme mieux un comploteur.",
        "general": "Frappez les premiers avant que leurs épées ne quittent le fourreau."
      },
      "choices": [
        {
          "id": "a",
          "label": "Inviter le duc à un banquet public amical",
          "shortHint": "Peuple + • Trésor - • Savoir +",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 2,
            "savoir": 10
          },
          "unlocks": [
            "q47_alliance_ducale"
          ],
          "blocks": [],
          "resultText": "Pris de court par votre élégance, le duc annule son complot et vous prête allégeance.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Arrêter la moitié de la liste dès ce soir",
          "shortHint": "Armée + • Peuple - • Trésor +",
          "effects": {
            "peuple": -10,
            "tresor": 8,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [
            "q48_proces_cour"
          ],
          "blocks": [],
          "resultText": "Les conspirateurs sont neutralisés, mais une ambiance glaciale règne à la cour.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Infiltrer le dîner sans rien montrer",
          "shortHint": "Savoir ++ • Armée -",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": -6,
            "savoir": 16
          },
          "unlocks": [
            "q47_alliance_ducale"
          ],
          "blocks": [],
          "resultText": "Vous apprenez leurs secrets avant eux, au risque de laisser leurs gardes s'organiser.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q21_greve_marchands",
      "title": "Les Échoppes Closes",
      "category": "Économie",
      "speaker": "Syndic des Guildes",
      "speakerIcon": "⚖️",
      "portraitColor": "#f59e0b",
      "text": "Suite à la taxe sur les guildes, les grossistes ferment leurs entrepôts pour trois jours de protestation.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "chanceliere": "Un titre honorifique ne coûte qu'un peu de cire et ramène l'argent vite.",
        "tribun": "Donnez aux producteurs locaux le droit de vendre directement !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Accorder un label royal contre paiement",
          "shortHint": "Trésor + • Peuple +",
          "effects": {
            "peuple": 6,
            "tresor": 12,
            "armee": 0,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fiers de leur sceau doré, les marchands rouvrent en payant même une avance.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ouvrir des marchés directs pour les paysans",
          "shortHint": "Peuple ++ • Trésor -",
          "effects": {
            "peuple": 16,
            "tresor": -8,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les intermédiaires perdent leur monopole et les prix baissent sur la grand-place.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Envoyer la garde forcer les serrures",
          "shortHint": "Armée + • Trésor + • Peuple --",
          "effects": {
            "peuple": -14,
            "tresor": 10,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les étals sont pleins, mais le commerce prend des allures de caserne.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q22_revolte_pain",
      "title": "Barricades devant le Grenier",
      "category": "Crise",
      "speaker": "Tribun Milo",
      "speakerIcon": "🥖",
      "portraitColor": "#ef4444",
      "text": "La dîme sur les villages a vidé les huches : une foule en colère encercle les greniers royaux.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Rendez-leur ce grain avant que la ville ne s'embrase !",
        "general": "Si la foule pille le grenier royal, demain elle pillera l'arsenal."
      },
      "choices": [
        {
          "id": "a",
          "label": "Rendre la moitié des réserves sur-le-champ",
          "shortHint": "Peuple ++ • Trésor --",
          "effects": {
            "peuple": 20,
            "tresor": -16,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le pain circule à nouveau. Les barricades sont démontées en chantant.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Tenir les portes avec les piquiers",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -18,
            "tresor": 6,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le grain reste au sec, mais le ressentiment s'ancre dans chaque faubourg.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Substituer des rations alchimiques nutritives",
          "shortHint": "Savoir + • Peuple + • Trésor -",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les galettes bleues de Vex calment la faim… tout en faisant briller la langue.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q23_dette_arcanique",
      "title": "La Facture de l'Académie",
      "category": "Arcanes",
      "speaker": "Archimage Vex",
      "speakerIcon": "💎",
      "portraitColor": "#a78bfa",
      "text": "L'Académie réclame le remboursement de son prêt, ou l'accès exclusif à la bibliothèque secrète.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "L'aile secrète prend la poussière depuis un siècle. Partagez la lumière !",
        "chanceliere": "Nationaliser briserait la confiance financière de tout le royaume."
      },
      "choices": [
        {
          "id": "a",
          "label": "Rembourser intégralement avec intérêts",
          "shortHint": "Trésor -- • Savoir +",
          "effects": {
            "peuple": 0,
            "tresor": -16,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vos comptes sont propres et les mages s'inclinent devant votre parole.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Ouvrir l'aile secrète sous supervision",
          "shortHint": "Savoir ++ • Armée -",
          "effects": {
            "peuple": 2,
            "tresor": 6,
            "armee": -8,
            "savoir": 16
          },
          "unlocks": [
            "q49_grimoire_ancien"
          ],
          "blocks": [],
          "resultText": "Ils déchiffrent trois manuscrits oubliés qui révolutionnent l'irrigation.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Nationaliser les coffres de l'Académie",
          "shortHint": "Trésor + • Savoir -- • Armée +",
          "effects": {
            "peuple": -4,
            "tresor": 16,
            "armee": 8,
            "savoir": -20
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'or rentre de force, mais la moitié des mages boucle ses malles la nuit même.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q24_tournoi_recrues",
      "title": "Le Grand Tournoi des Recrues",
      "category": "Armée",
      "speaker": "Capitaine Brann",
      "speakerIcon": "🏆",
      "portraitColor": "#fb7185",
      "text": "Les nouvelles recrues progressent vite et demandent un tournoi royal pour prouver leur valeur.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "tribun": "Le peuple adore les tournois ! C'est bon pour l'unité.",
        "general": "Un exercice de nuit forme de vrais soldats."
      },
      "choices": [
        {
          "id": "a",
          "label": "Organiser un tournoi spectaculaire",
          "shortHint": "Armée + • Peuple + • Trésor -",
          "effects": {
            "peuple": 12,
            "tresor": -12,
            "armee": 14,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'arène vibre d'acclamations et la garde gagne trois nouveaux champions.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Tester les recrues sur un exercice nocturne",
          "shortHint": "Armée ++ • Savoir +",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 16,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Une manœuvre réaliste soude les escouades sans dépenser en fanfares.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Annuler : l'armée n'est pas un spectacle",
          "shortHint": "Trésor + • Armée - • Peuple -",
          "effects": {
            "peuple": -6,
            "tresor": 8,
            "armee": -10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les soldats rengainent leurs lances avec une déception palpable.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q25_bug_golems",
      "title": "Les Golems Trop Polis",
      "category": "Arcanes",
      "speaker": "Archimage Vex",
      "speakerIcon": "🗿",
      "portraitColor": "#a78bfa",
      "text": "Une rune inversée pousse vos golems de garde à s'incliner poliment devant les voleurs qui disent « merci ».",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "bouffon": "J'adore les voleurs poli-ment escortés hors de la bijouterie !",
        "archimage": "Un simple correctif runique réglera l'anomalie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Mettre à jour leur grimoire logique",
          "shortHint": "Savoir + • Armée + • Trésor -",
          "effects": {
            "peuple": 2,
            "tresor": -6,
            "armee": 10,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Nouvelle consigne gravée : politesse oui, passage sans badge non !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les recycler en porteurs sur les chantiers",
          "shortHint": "Trésor + • Peuple + • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": 12,
            "armee": -12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ces colosses soulèvent des pierres de deux tonnes en disant « pardon, madame ».",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Les désactiver en urgence",
          "shortHint": "Armée -- • Savoir -",
          "effects": {
            "peuple": -4,
            "tresor": 0,
            "armee": -16,
            "savoir": -8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les statues s'figent sur les places comme des œuvres d'art encombrantes.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q26_conscription_forcee",
      "title": "Les Déserteurs des Collines",
      "category": "Crise",
      "speaker": "Général Krag",
      "speakerIcon": "🥾",
      "portraitColor": "#f87171",
      "text": "La conscription forcée a poussé quarante jeunes conscrits à fuir dans les bois avec leurs bottes neuves.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Pardonnez-leur ! Des soldats forcés fuiront à la première bataille.",
        "general": "Laisser passer la désertion, c'est dissoudre l'armée."
      },
      "choices": [
        {
          "id": "a",
          "label": "Amnistie contre service civique local",
          "shortHint": "Peuple + • Armée - • Trésor +",
          "effects": {
            "peuple": 14,
            "tresor": 6,
            "armee": -10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils reviennent entretenir les digues et les routes sans haine ni rancœur.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lancer une traque sans pitié",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -18,
            "tresor": -4,
            "armee": 14,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ramenés enchaînés, ils inspirent plus de peur que de respect dans la capitale.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Remplacer leur service par des cours du soir",
          "shortHint": "Peuple + • Savoir + • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": -8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils deviennent cartographes et éclaireurs volontaires.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q27_etoile_jumelle",
      "title": "L'Astre Jumeau Détecté",
      "category": "Mystère",
      "speaker": "Archimage Vex",
      "speakerIcon": "🔭",
      "portraitColor": "#818cf8",
      "text": "Grâce à la nouvelle lentille, l'observatoire repère un astre inconnu qui clignote en morse astral.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Premier contact ou balise ancienne : répondez prudemment !",
        "general": "On n'allume pas un phare dans le noir sans savoir qui regarde."
      },
      "choices": [
        {
          "id": "a",
          "label": "Répondre avec les grands miroirs du palais",
          "shortHint": "Savoir ++ • Trésor -",
          "effects": {
            "peuple": 4,
            "tresor": -8,
            "armee": -4,
            "savoir": 18
          },
          "unlocks": [
            "q50_conseil_etoiles"
          ],
          "blocks": [],
          "resultText": "Une séquence harmonique revient du ciel : la carte de trois gisements rares !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Enregistrer en secret sans répondre",
          "shortHint": "Savoir + • Armée +",
          "effects": {
            "peuple": 0,
            "tresor": -2,
            "armee": 8,
            "savoir": 12
          },
          "unlocks": [
            "q50_conseil_etoiles"
          ],
          "blocks": [],
          "resultText": "La prudence militaire l'emporte ; vos codes de chiffrement gagnent un siècle d'avance.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Annoncer la nouvelle en fanfare au peuple",
          "shortHint": "Peuple ++ • Savoir +",
          "effects": {
            "peuple": 16,
            "tresor": 4,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Toute la cité passe la nuit sur les toits à observer l'étoile clignotante.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q28_bal_masque",
      "title": "Le Bal Masqué des Trois Tours",
      "category": "Cour",
      "speaker": "Bouffon Pip",
      "speakerIcon": "🎭",
      "portraitColor": "#38bdf8",
      "text": "La Foire des Lanternes s'achève par un bal masqué où nobles et artisans se mêlent incognito.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "bouffon": "Mettez mon nez rouge, personne ne soupçonnera Sa Majesté !",
        "tribun": "C'est l'occasion rêvée d'entendre la vérité sans flatterie."
      },
      "choices": [
        {
          "id": "a",
          "label": "Danser parmi la foule sous un masque simple",
          "shortHint": "Peuple ++ • Armée -",
          "effects": {
            "peuple": 16,
            "tresor": 0,
            "armee": -6,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne ne vous reconnaît… jusqu'à votre discours final qui fait pleurer de rire la place.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Profiter des masques pour écouter les doléances",
          "shortHint": "Peuple + • Savoir +",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Incognito, vous découvrez trois abus de percepteurs que vous corrigez dès l'aube.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Fermer le bal aux seuls nobles pour la sécurité",
          "shortHint": "Armée + • Peuple -- • Trésor +",
          "effects": {
            "peuple": -14,
            "tresor": 8,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les portes closes devant la foule gâchent tout le charme de la semaine.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q29_carte_stellaire",
      "title": "La Boussole Qui Montre le Sol",
      "category": "Mystère",
      "speaker": "Archimage Vex",
      "speakerIcon": "🧭",
      "portraitColor": "#38bdf8",
      "text": "La boussole achetée au colporteur pointe droit vers le sous-sol de la cuisine royale.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 2,
      "advice": {
        "archimage": "Une capsule enfouie sous votre propre palais ! Creusez !",
        "chanceliere": "Tant que vous ne démolissez pas le garde-manger, je suis curieuse aussi."
      },
      "choices": [
        {
          "id": "a",
          "label": "Creuser sous les fourneaux cette nuit",
          "shortHint": "Savoir ++ • Trésor + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": 12,
            "armee": 0,
            "savoir": 16
          },
          "unlocks": [
            "q50_conseil_etoiles"
          ],
          "blocks": [],
          "resultText": "Sous les dalles repose une capsule ancienne pleine de plans d'ingénierie et de pièces d'or !",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Sceller la cave et interdire l'accès",
          "shortHint": "Armée + • Savoir --",
          "effects": {
            "peuple": 0,
            "tresor": 0,
            "armee": 10,
            "savoir": -14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le secret reste enfoui, mais l'aiguille continue de vibrer sous le ragoût.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "L'utiliser pour calibrer la boussole du royaume",
          "shortHint": "Savoir + • Armée + • Trésor -",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vos navires et éclaireurs ne se perdent plus jamais dans la brume.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q30_ombre_colporteur",
      "title": "La Revanche du Colporteur",
      "category": "Mystère",
      "speaker": "Maître Espion Vane",
      "speakerIcon": "🕵️",
      "portraitColor": "#ec4899",
      "text": "Le colporteur dont vous avez confisqué le coffret réclame réparation… depuis les toits, arbalète en main.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Un acrobate sur les toits ? Engagez-le !",
        "general": "On ne cède pas devant une arbalète pointée sur la couronne."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lui offrir une bourse et un poste de dénicheur",
          "shortHint": "Trésor - • Savoir + • Armée +",
          "effects": {
            "peuple": 2,
            "tresor": -10,
            "armee": 6,
            "savoir": 12
          },
          "unlocks": [
            "q29_carte_stellaire"
          ],
          "blocks": [],
          "resultText": "Flatté, il saute du toit par une corde et vous rapporte dès le lendemain trois raretés.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Donner l'assaut sur les tuiles",
          "shortHint": "Armée + • Peuple - • Trésor -",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 12,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il est capturé après une course poursuite rocambolesque qui coûte douze cheminées.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Lui rendre son coffret pour calmer le jeu",
          "shortHint": "Peuple + • Savoir --",
          "effects": {
            "peuple": 6,
            "tresor": 2,
            "armee": -4,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Il disparaît dans la nuit avec son secret.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q31_boom_ambre",
      "title": "La Fièvre de l'Ambre",
      "category": "Économie",
      "speaker": "Chancelière Lyra",
      "speakerIcon": "🟡",
      "portraitColor": "#fbbf24",
      "text": "Le nouveau pont suspendu déclenche une ruée vers les mines d'ambre : les prix flambent.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un fonds de stabilisation protège le Trésor sur le long terme.",
        "tribun": "Attention aux loyers si les spéculateurs achètent tout !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Créer un fonds royal pour stabiliser les cours",
          "shortHint": "Trésor ++ • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 16,
            "armee": 0,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'économie reste fluide et la richesse profite autant aux routes qu'au Trésor.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Laisser la spéculation libre et taxer les gains",
          "shortHint": "Trésor ++ • Peuple --",
          "effects": {
            "peuple": -14,
            "tresor": 22,
            "armee": 0,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'or coule à flots dans les caisses, mais le loyer triple dans la ville basse.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Réserver l'ambre aux expériences des mages",
          "shortHint": "Savoir ++ • Trésor -",
          "effects": {
            "peuple": 0,
            "tresor": -10,
            "armee": 4,
            "savoir": 18
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les lentilles et batteries ambrées illuminent bientôt chaque rue.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q32_remede_universel",
      "title": "L'Élixir des Tanneurs",
      "category": "Arcanes",
      "speaker": "Guérisseuse Sélène",
      "speakerIcon": "⚗️",
      "portraitColor": "#34d399",
      "text": "Grâce à l'infirmerie ouverte lors de l'épidémie, Sélène isole un remède durable contre les spores.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Un brevet bien géré paierait trois campagnes militaires.",
        "tribun": "Partager un remède sauve des vies partout."
      },
      "choices": [
        {
          "id": "a",
          "label": "Distribuer la recette à tous les royaumes",
          "shortHint": "Peuple + • Savoir ++ • Trésor -",
          "effects": {
            "peuple": 12,
            "tresor": -8,
            "armee": 0,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Votre réputation rayonne par-delà les montagnes et des savants accourent vous rejoindre.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Vendre les fioles à prix d'or aux voisins",
          "shortHint": "Trésor ++ • Peuple + • Savoir +",
          "effects": {
            "peuple": 6,
            "tresor": 18,
            "armee": 0,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les caravanes d'exportation remplissent les coffres tout en soignant nos alliés.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Produire des fioles de combat pour les troupes",
          "shortHint": "Armée ++ • Savoir + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": -6,
            "armee": 16,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vos soldats traversent désormais les zones brumeuses sans même tousser.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q33_tunnel_quarantaine",
      "title": "Le Tunnel sous les Barricades",
      "category": "Peuple",
      "speaker": "Contrebandier Pippin",
      "speakerIcon": "🕳️",
      "portraitColor": "#94a3b8",
      "text": "Pendant la quarantaine, les habitants ont creusé un tunnel pour passer pain et couvertures.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "Ils creusaient pour du pain, pas pour des armes !",
        "general": "Un tunnel sous nos propres remparts est une brèche de sécurité."
      },
      "choices": [
        {
          "id": "a",
          "label": "Lever la quarantaine et soigner tout le monde",
          "shortHint": "Peuple ++ • Trésor - • Savoir +",
          "effects": {
            "peuple": 18,
            "tresor": -12,
            "armee": -4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'entraide souterraine devient légende et les malades guérissent enfin à l'air libre.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Murer le tunnel et doubler les patrouilles",
          "shortHint": "Armée + • Peuple --",
          "effects": {
            "peuple": -18,
            "tresor": 0,
            "armee": 14,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La loi règne, mais plus personne ne sourit sur votre passage.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Légaliser le tunnel comme conduit de vivres",
          "shortHint": "Peuple + • Trésor - • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": -6,
            "armee": -6,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un compromis bizarre mais humain qui évite le pire.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q34_vendetta_clan",
      "title": "La Vendetta du Clan d'Acier",
      "category": "Armée",
      "speaker": "Général Krag",
      "speakerIcon": "🗡️",
      "portraitColor": "#ef4444",
      "text": "La famille du général tombé lors du duel exige réparation devant les portes de la caserne.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "Une pension coûte moins cher qu'une mutinerie.",
        "general": "Respectons l'ancien code pour garder l'honneur intact."
      },
      "choices": [
        {
          "id": "a",
          "label": "Verser une pension honorable et apaiser le clan",
          "shortHint": "Peuple + • Armée + • Trésor --",
          "effects": {
            "peuple": 8,
            "tresor": -14,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La paix revient dignement et le clan renouvelle son serment.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Bannir les meneurs hors du royaume",
          "shortHint": "Armée - • Peuple - • Trésor +",
          "effects": {
            "peuple": -8,
            "tresor": 6,
            "armee": -12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La caserne perd d'excellents vétérans et la rancune couve.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Arbitrer selon l'ancien code de chevalerie",
          "shortHint": "Armée + • Savoir + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 12,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un serment solennel clôt la querelle sans verser davantage de sang.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q35_gazette_enquete",
      "title": "Le Scoop de la Gazette Libre",
      "category": "Cour",
      "speaker": "Journaliste Iris",
      "speakerIcon": "📰",
      "portraitColor": "#38bdf8",
      "text": "La gazette libre publie un dossier documenté sur trois entrepôts royaux qui paient des gardes fantômes.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "chanceliere": "De l'argent récupéré grâce à une enquête gratuite ? Prenez !",
        "tribun": "Remerciez la journaliste, c'est votre meilleure alliée."
      },
      "choices": [
        {
          "id": "a",
          "label": "Récompenser Iris et nettoyer la fraude",
          "shortHint": "Trésor ++ • Peuple + • Armée -",
          "effects": {
            "peuple": 12,
            "tresor": 16,
            "armee": -6,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les fonds détournés reviennent au Trésor et la presse chante votre intégrité.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Régler l'affaire en interne sans suite publique",
          "shortHint": "Armée + • Trésor + • Peuple -",
          "effects": {
            "peuple": -6,
            "tresor": 8,
            "armee": 8,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les officiers fautifs remboursent discrètement pour éviter le scandale.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Accuser la gazette de diffamation",
          "shortHint": "Armée + • Peuple -- • Savoir -",
          "effects": {
            "peuple": -16,
            "tresor": -4,
            "armee": 10,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Personne n'est dupe et la confiance s'effrite.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q36_reseau_clandestin",
      "title": "Les Murs Qui Parlent",
      "category": "Crise",
      "speaker": "Maître Espion Vane",
      "speakerIcon": "🕶️",
      "portraitColor": "#94a3b8",
      "text": "Privés de presse légale, des imprimeurs nocturnes collent désormais des pamphlets sur la porte même de votre chambre.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Donnez-moi un chapeau de poète maudit, j'y vais ce soir !",
        "tribun": "Ouvrez le dialogue avant que les pamphlets ne deviennent des pavés."
      },
      "choices": [
        {
          "id": "a",
          "label": "Abroger la censure et ouvrir un dialogue",
          "shortHint": "Peuple ++ • Savoir + • Armée -",
          "effects": {
            "peuple": 16,
            "tresor": -4,
            "armee": -10,
            "savoir": 10
          },
          "unlocks": [
            "q35_gazette_enquete"
          ],
          "blocks": [],
          "resultText": "La tension retombe aussitôt : les imprimeurs sortent de l'ombre.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Doubler les gardes jusque dans les couloirs",
          "shortHint": "Armée + • Peuple -- • Trésor -",
          "effects": {
            "peuple": -14,
            "tresor": -8,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les couloirs deviennent silencieux, oppressants et coûteux à surveiller.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Infiltrer les imprimeurs avec Pip déguisé",
          "shortHint": "Savoir + • Peuple +",
          "effects": {
            "peuple": 6,
            "tresor": 0,
            "armee": 2,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Pip revient avec des blagues géniales et la liste des revendications réelles.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q37_lames_chantantes",
      "title": "Les Épées Qui Fredonnent",
      "category": "Armée",
      "speaker": "Général Krag",
      "speakerIcon": "⚔️",
      "portraitColor": "#c084fc",
      "text": "Les lames forgées dans le fer stellaire vibrent à l'approche du mensonge… ce qui rend les réunions d'état-major gênantes.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "bouffon": "Hier, quand Lyra a dit « j'ai vérifié trois fois », son épée a joué du trombone !",
        "general": "Gardez ces lames affûtées pour l'ennemi, pas pour nos discours."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les adopter comme détecteurs de vérité au conseil",
          "shortHint": "Savoir + • Armée + • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 2,
            "armee": 10,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Plus personne n'ose enjoliver les rapports : le royaume gagne en franchise.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Les engainer de plomb hors des batailles",
          "shortHint": "Armée + • Trésor -",
          "effects": {
            "peuple": 0,
            "tresor": -6,
            "armee": 12,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le calme revient en salle du conseil tout en gardant des armes redoutables.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Les refondre en cloches pour les écoles",
          "shortHint": "Peuple + • Savoir + • Armée --",
          "effects": {
            "peuple": 10,
            "tresor": 4,
            "armee": -14,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Leur son cristallin porte à dix lieues et apaise les nerfs.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q38_reacteur_astral",
      "title": "Le Cœur Lumineux de l'Académie",
      "category": "Arcanes",
      "speaker": "Archimage Vex",
      "speakerIcon": "⚡",
      "portraitColor": "#a78bfa",
      "text": "Le métal stellaire alimente désormais un cœur lumineux capable d'éclairer toute la capitale… au prix d'un ronronnement sourd.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "De la lumière gratuite dans les rues réduirait la criminalité de moitié !",
        "general": "Des boucliers sur les remparts nous rendraient invincibles."
      },
      "choices": [
        {
          "id": "a",
          "label": "Étendre le réseau lumineux aux faubourgs",
          "shortHint": "Peuple ++ • Savoir + • Trésor -",
          "effects": {
            "peuple": 16,
            "tresor": -12,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les rues nocturnes deviennent sûres et les ateliers travaillent sans suie.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Alimenter des boucliers sur les remparts",
          "shortHint": "Armée ++ • Savoir + • Trésor -",
          "effects": {
            "peuple": 0,
            "tresor": -10,
            "armee": 18,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Un dôme bleuté crépite au-dessus des tours en cas de siège.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Vendre l'électricité aux manufactures",
          "shortHint": "Trésor ++ • Peuple - • Savoir +",
          "effects": {
            "peuple": -8,
            "tresor": 18,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les usines tournent nuit et jour ; le Trésor encaisse des redevances records.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q39_pirates_lagune",
      "title": "Les Corsaires du Sel",
      "category": "Armée",
      "speaker": "Amirale Corail",
      "speakerIcon": "🏴‍☠️",
      "portraitColor": "#2dd4bf",
      "text": "Furieux du monopole sur le sel, des corsaires attaquent les convois maritimes de l'Archipel.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Ne payez jamais un pirate : il reviendra demain avec deux navires.",
        "chanceliere": "Notre commerce maritime vaut bien une escorte armée."
      },
      "choices": [
        {
          "id": "a",
          "label": "Escorter les navires avec la flotte royale",
          "shortHint": "Armée + • Trésor + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": 8,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Deux galions corsaires sont capturés et la route maritime reste ouverte.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Accorder des lettres de marque aux pêcheurs locaux",
          "shortHint": "Peuple + • Armée + • Trésor -",
          "effects": {
            "peuple": 10,
            "tresor": -8,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les côtes se défendent elles-mêmes avec ardeur et panache.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Racheter la paix avec des caisses d'or",
          "shortHint": "Trésor -- • Peuple + • Armée -",
          "effects": {
            "peuple": 8,
            "tresor": -16,
            "armee": -10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les attaques cessent pour un trimestre, mais les corsaires rient de notre docilité.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q40_concours_inventeurs",
      "title": "La Foire des Jeunes Inventeurs",
      "category": "Arcanes",
      "speaker": "Maîtresse Alba",
      "speakerIcon": "⚙️",
      "portraitColor": "#818cf8",
      "text": "Les élèves de l'école nocturne présentent trois prototypes étonnants pour améliorer le royaume.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "tribun": "La moissonneuse à vapeur va changer la vie des campagnes !",
        "archimage": "Le presse-livres démultipliera toutes les autres découvertes."
      },
      "choices": [
        {
          "id": "a",
          "label": "Financer la moissonneuse à vapeur",
          "shortHint": "Peuple ++ • Trésor + • Savoir +",
          "effects": {
            "peuple": 14,
            "tresor": 10,
            "armee": 0,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les récoltes doublent avec moitié moins de fatigue pour les fermiers.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Financer le canon à filet non létal",
          "shortHint": "Armée + • Savoir + • Peuple +",
          "effects": {
            "peuple": 4,
            "tresor": -6,
            "armee": 14,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La garde capture les bandits vivants et sans dégâts collatéraux.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Financer le presse-livres rapide",
          "shortHint": "Savoir ++ • Trésor -",
          "effects": {
            "peuple": 6,
            "tresor": -8,
            "armee": 0,
            "savoir": 18
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les manuels se multiplient dans chaque village du royaume.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q41_pacte_dragon",
      "title": "Le Dragon Facteur",
      "category": "Mystère",
      "speaker": "Éclaireur Tarek",
      "speakerIcon": "🐉",
      "portraitColor": "#84cc16",
      "text": "Bien nourrie et étudiée, la bête des marais s'approche de la cour en portant un sac postal entre ses crocs.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "bouffon": "Un facteur ailé qui crache du feu si le destinataire refuse la facture ! Génial !",
        "chanceliere": "Nos délais postaux passeraient de dix jours à deux heures."
      },
      "choices": [
        {
          "id": "a",
          "label": "L'engager comme courrier express royal",
          "shortHint": "Trésor + • Savoir + • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 12,
            "armee": 4,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le courrier traverse les montagnes en deux heures et personne n'ose détrousser le facteur.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lui confier la garde du marais Sud",
          "shortHint": "Armée + • Peuple + • Trésor -",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 14,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Aucun pillard n'ose plus s'approcher par le Sud.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Rompre le contact par prudence",
          "shortHint": "Armée + • Savoir --",
          "effects": {
            "peuple": -4,
            "tresor": 0,
            "armee": 8,
            "savoir": -12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La créature repart vexée dans la vase.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q42_saisie_citadelle",
      "title": "Les Huissiers de Pierre",
      "category": "Crise",
      "speaker": "Banquier Durn",
      "speakerIcon": "🔐",
      "portraitColor": "#eab308",
      "text": "L'échéance du prêt souterrain arrive à terme et les banquiers présentent la clé de la citadelle à la porte.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Remboursez si vous le pouvez, sinon la réputation du Trésor s'effondre.",
        "general": "On récupère toujours ses clés, d'une manière ou d'une autre."
      },
      "choices": [
        {
          "id": "a",
          "label": "Payer rubis sur l'ongle pour récupérer la clé",
          "shortHint": "Trésor -- • Armée +",
          "effects": {
            "peuple": 2,
            "tresor": -20,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Votre honneur financier reste intact et les huissiers saluent avant de partir.",
          "mood": "neutral"
        },
        {
          "id": "b",
          "label": "Renégocier contre des privilèges scientifiques",
          "shortHint": "Savoir + • Trésor - • Armée -",
          "effects": {
            "peuple": 0,
            "tresor": -8,
            "armee": -8,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ils acceptent de devenir mécènes de l'Académie en échange d'un délai.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Expulser les huissiers avec la garde",
          "shortHint": "Armée + • Peuple + • Trésor -",
          "effects": {
            "peuple": 10,
            "tresor": -10,
            "armee": 10,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La foule applaudit votre audace, mais les banques étrangères ferment leurs crédits.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q43_echo_futur",
      "title": "La Voix dans le Beffroi",
      "category": "Mystère",
      "speaker": "Horloger Zénon",
      "speakerIcon": "⏳",
      "portraitColor": "#a855f7",
      "text": "Le cristal temporel réparé projette l'image floue de votre propre conseil… dans dix ans.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Un aperçu du futur est une boussole inestimable.",
        "bouffon": "Est-ce que j'ai toujours mes grelots dans dix ans ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Noter les menaces pour préparer le royaume",
          "shortHint": "Savoir ++ • Armée + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": -4,
            "armee": 10,
            "savoir": 16
          },
          "unlocks": [
            "q50_conseil_etoiles"
          ],
          "blocks": [],
          "resultText": "Vos réserves stratégiques sont prêtes des années à l'avance.",
          "mood": "mystic"
        },
        {
          "id": "b",
          "label": "Briser la vision : nul ne doit lire son destin",
          "shortHint": "Peuple + • Savoir --",
          "effects": {
            "peuple": 10,
            "tresor": 2,
            "armee": 4,
            "savoir": -14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les cloches sonnent juste et chacun retrouve la paix du présent.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Partager la vision comme feuille de route publique",
          "shortHint": "Peuple + • Trésor + • Savoir +",
          "effects": {
            "peuple": 8,
            "tresor": 8,
            "armee": 0,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Fermiers et artisans planifient leurs grands travaux sur une décennie.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q44_mutation_vergers",
      "title": "Les Pommes Qui Marchent",
      "category": "Crise",
      "speaker": "Fermière Rosalie",
      "speakerIcon": "🍏",
      "portraitColor": "#84cc16",
      "text": "L'enzyme extraite du verger a coulé dans la rivière : des pommiers déplacent désormais leurs racines la nuit.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "archimage": "Une erreur fascinante ! Laissez-moi synthétiser le neutralisant.",
        "general": "Des remparts qui poussent tout seuls ? Je signe où ?"
      },
      "choices": [
        {
          "id": "a",
          "label": "Contenir la zone et distiller un neutralisant",
          "shortHint": "Savoir + • Peuple + • Trésor -",
          "effects": {
            "peuple": 10,
            "tresor": -10,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les arbres se posent sagement au soleil et produisent des fruits délicieux.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Dresser les arbres mobiles en haies défensives",
          "shortHint": "Armée ++ • Savoir + • Peuple -",
          "effects": {
            "peuple": -6,
            "tresor": -4,
            "armee": 16,
            "savoir": 8
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des haies vivantes ferment automatiquement les brèches la nuit tombée !",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Abattre le verger avant contagion",
          "shortHint": "Peuple -- • Savoir - • Trésor -",
          "effects": {
            "peuple": -14,
            "tresor": -6,
            "armee": 6,
            "savoir": -10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le feu purifie la colline, laissant les paysans en larmes devant les cendres.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q45_reseau_espions",
      "title": "Le Nid d'Espions Démasqué",
      "category": "Armée",
      "speaker": "Maître Espion Vane",
      "speakerIcon": "🦉",
      "portraitColor": "#ec4899",
      "text": "Vos éclaireurs ont localisé trois agents étrangers cachés dans l'auberge du Crabe Doré.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 3,
      "advice": {
        "general": "Capturez-les avant qu'ils ne brûlent leurs carnets codés.",
        "tribun": "Si on peut ramener nos captifs par un échange, pensez aux familles."
      },
      "choices": [
        {
          "id": "a",
          "label": "Les retourner avec de fausses cartes",
          "shortHint": "Savoir ++ • Armée +",
          "effects": {
            "peuple": 0,
            "tresor": -4,
            "armee": 10,
            "savoir": 14
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Leur commanditaire envoie ses troupes droit dans un marécage inoffensif.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Capture spectaculaire à l'aube",
          "shortHint": "Armée ++ • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 2,
            "armee": 16,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "L'opération éclair rassure les villages frontaliers.",
          "mood": "positive"
        },
        {
          "id": "c",
          "label": "Négocier un échange contre nos prisonniers",
          "shortHint": "Peuple + • Trésor + • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": 8,
            "armee": -8,
            "savoir": 2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Cinq de nos citoyens reviennent sains et saufs au pays.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q46_foire_continentale",
      "title": "La Grande Foire Continentale",
      "category": "Économie",
      "speaker": "Chancelière Lyra",
      "speakerIcon": "🎪",
      "portraitColor": "#fbbf24",
      "text": "Votre route pavée attire désormais des délégations de cinq contrées voisines.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Misez sur la durée : des pavillons ouverts fidéliseront le commerce.",
        "general": "Rappelons poliment à nos voisins que ce royaume sait défendre son or."
      },
      "choices": [
        {
          "id": "a",
          "label": "Ouvrir des pavillons pour artisans et savants",
          "shortHint": "Trésor + • Peuple + • Savoir +",
          "effects": {
            "peuple": 10,
            "tresor": 12,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Contrats, brevets et amitiés pleuvent sous les chapiteaux.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Doubler les taxes douanières pour l'occasion",
          "shortHint": "Trésor ++ • Peuple --",
          "effects": {
            "peuple": -14,
            "tresor": 24,
            "armee": 0,
            "savoir": -2
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les coffres débordent, mais plusieurs caravanes jurent de ne pas revenir l'an prochain.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Organiser une parade militaire d'accueil",
          "shortHint": "Armée + • Trésor + • Peuple +",
          "effects": {
            "peuple": 6,
            "tresor": 8,
            "armee": 12,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Vos voisins repartent impressionnés par votre prospérité autant que par votre discipline.",
          "mood": "positive"
        }
      ]
    },
    {
      "id": "q47_alliance_ducale",
      "title": "Le Serment du Duc",
      "category": "Cour",
      "speaker": "Duc Valérien",
      "speakerIcon": "🤝",
      "portraitColor": "#38bdf8",
      "text": "Désarmé par votre finesse politique, le duc propose de fondre ses troupes et ses terres avec la couronne.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "chanceliere": "Ses domaines agricoles doubleront nos recettes d'automne.",
        "general": "Gardez un œil sur ses garnisons pendant la fusion."
      },
      "choices": [
        {
          "id": "a",
          "label": "Accepter l'union et nommer le duc au Trésor",
          "shortHint": "Trésor + • Armée + • Peuple +",
          "effects": {
            "peuple": 8,
            "tresor": 12,
            "armee": 10,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le royaume s'agrandit sans un coup d'épée.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Exiger d'abord le démantèlement de son donjon",
          "shortHint": "Armée + • Savoir + • Peuple -",
          "effects": {
            "peuple": -4,
            "tresor": 4,
            "armee": 12,
            "savoir": 6
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le duc s'incline : votre autorité centrale sort renforcée.",
          "mood": "neutral"
        },
        {
          "id": "c",
          "label": "Transformer son domaine en cité universitaire",
          "shortHint": "Savoir ++ • Peuple + • Armée -",
          "effects": {
            "peuple": 10,
            "tresor": -4,
            "armee": -8,
            "savoir": 18
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Ses terres deviennent un phare intellectuel unique.",
          "mood": "mystic"
        }
      ]
    },
    {
      "id": "q48_proces_cour",
      "title": "Le Procès de la Salle d'Obsidienne",
      "category": "Cour",
      "speaker": "Juge Soren",
      "speakerIcon": "⚖️",
      "portraitColor": "#ec4899",
      "text": "Les notables arrêtés lors de la purge attendent leur verdict devant une cour tendue.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "tribun": "La transparence calme toujours la rumeur.",
        "general": "Aux avant-postes, ils serviront enfin à quelque chose."
      },
      "choices": [
        {
          "id": "a",
          "label": "Procès public équitable et clémence ciblée",
          "shortHint": "Peuple + • Savoir + • Armée -",
          "effects": {
            "peuple": 12,
            "tresor": 4,
            "armee": -6,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "La justice royale retrouve sa légitimité aux yeux de tous.",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Confiscation totale des biens des condamnés",
          "shortHint": "Trésor ++ • Peuple - • Armée +",
          "effects": {
            "peuple": -10,
            "tresor": 20,
            "armee": 8,
            "savoir": -4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le Trésor gonfle mais la noblesse cache désormais ses fortunes.",
          "mood": "danger"
        },
        {
          "id": "c",
          "label": "Envoi aux avant-postes frontaliers",
          "shortHint": "Armée ++ • Peuple + • Trésor -",
          "effects": {
            "peuple": 6,
            "tresor": -6,
            "armee": 16,
            "savoir": 0
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les conspirateurs rachètent leur faute sous les ordres du Général Krag.",
          "mood": "neutral"
        }
      ]
    },
    {
      "id": "q49_grimoire_ancien",
      "title": "Le Grimoire des Anciens Rois",
      "category": "Arcanes",
      "speaker": "Archimage Vex",
      "speakerIcon": "📖",
      "portraitColor": "#a78bfa",
      "text": "Dans l'aile secrète, les mages trouvent un traité décrivant l'équilibre parfait des quatre piliers du royaume.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 4,
      "advice": {
        "archimage": "Ce grimoire unit science, peuple, or et épée. Publiez-le !",
        "bouffon": "Enfin un livre où même moi je comprends les images."
      },
      "choices": [
        {
          "id": "a",
          "label": "Publier les principes dans la charte royale",
          "shortHint": "Peuple + • Savoir + • Trésor + • Armée +",
          "effects": {
            "peuple": 8,
            "tresor": 8,
            "armee": 8,
            "savoir": 8
          },
          "unlocks": [
            "q50_conseil_etoiles"
          ],
          "blocks": [],
          "resultText": "Chaque corps d'État applaudit cette sagesse fondatrice équilibrée !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Utiliser ses rituels pour sécuriser les réserves",
          "shortHint": "Trésor + • Savoir + • Peuple -",
          "effects": {
            "peuple": -6,
            "tresor": 14,
            "armee": 0,
            "savoir": 12
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des sceaux d'abondance protègent les greniers contre le gaspillage.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Le garder réservé au cercle intérieur",
          "shortHint": "Savoir ++ • Peuple --",
          "effects": {
            "peuple": -12,
            "tresor": 0,
            "armee": 4,
            "savoir": 18
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Le peuple se méfie de ces secrets jalousement gardés au sommet.",
          "mood": "danger"
        }
      ]
    },
    {
      "id": "q50_conseil_etoiles",
      "title": "Le Grand Conseil des Étoiles",
      "category": "Mystère",
      "speaker": "Les Cinq Conseillers",
      "speakerIcon": "👑",
      "portraitColor": "#f59e0b",
      "text": "Tous les signes convergent : un conclave astral offre au royaume une décision historique pour l'ère à venir.",
      "initialUnlocked": false,
      "repeatable": false,
      "weight": 1.0,
      "minTurn": 5,
      "advice": {
        "chanceliere": "L'harmonie assure la prospérité durable de tous nos comptes.",
        "general": "L'harmonie est belle, mais une citadelle reste debout dans la tempête.",
        "archimage": "L'expédition stellaire est la destinée même de notre savoir !",
        "tribun": "Choisissez l'Âge d'Or : c'est tout le peuple qui en récoltera les fruits.",
        "bouffon": "Prenez l'option où personne ne me jette aux oubliettes, Majesté !"
      },
      "choices": [
        {
          "id": "a",
          "label": "Proclamer l'Âge d'Or Astral (Harmonie)",
          "shortHint": "Peuple + • Trésor + • Armée + • Savoir +",
          "effects": {
            "peuple": 10,
            "tresor": 10,
            "armee": 10,
            "savoir": 10
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Les cloches sonnent à l'unisson. Votre règne entre dans la légende !",
          "mood": "positive"
        },
        {
          "id": "b",
          "label": "Lancer la Grande Expédition Stellaire",
          "shortHint": "Savoir ++ • Trésor -- • Peuple +",
          "effects": {
            "peuple": 10,
            "tresor": -14,
            "armee": 6,
            "savoir": 18
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Des nefs illuminées s'élancent vers l'horizon inconnu sous les acclamations.",
          "mood": "mystic"
        },
        {
          "id": "c",
          "label": "Ériger la Citadelle Imprenable",
          "shortHint": "Armée ++ • Trésor + • Peuple -",
          "effects": {
            "peuple": -8,
            "tresor": 12,
            "armee": 18,
            "savoir": 4
          },
          "unlocks": [],
          "blocks": [],
          "resultText": "Aucun empire n'osera plus défier vos frontières pendant un siècle.",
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
