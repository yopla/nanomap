/*
 * SSSA V6 — Registre unifié des 3 univers (Original Island · Park Astéroïde · Ruche Xéno)
 * Chaque pack embarque ses définitions authentiques (cartes, ressources, défis, topologie, assets).
 */
(function (global) {
  "use strict";

  const UNIVERSE_ORDER = ["island", "park", "xeno"];

  const UNIVERSES = {
    xeno: {
      id: "xeno",
      versionId: "xeno-asteroide",
      label: "Ruche Xéno",
      shortLabel: "Ruche Xéno",
      subtitle: "Exolithe Z-9 · Astéroïde & Alien",
      badge: "Xéno",
      docTitle: "Main Alien V6 · Ruche Xéno",
      brandTitle: "Ruche Xéno",
      brandSub: "Exolithe Z-9",
      icon: "xeno",
      hasCinematics: true,
      maxSpriteTier: 4,
      tileAssetMode: "v5",
      storageKeys: {
        saves: "sssa_v5_campaign_saves_v1",
        discovery: "sssa_v5_discovery",
        quality: "sssa_v5_sprite_quality"
      },
      roles: {
        templeType: "monolithe",
        templeName: "Monolithe",
        templePlural: "Monolithes",
        charsLabel: "Symbiotes",
        stockCapChar: "char_archiviste",
        catDiscountChar: "char_ingenieure",
        campVisionType: "camp_radar",
        campStartBonuses: { camp_essaim: "couveuse", camp_plasma: "fissure" },
        mapBaseMaxY: { portrait: 514.5, landscape: 438 }
      },
      ACCENTS: {
      couveuse: "#84cc16",
      fissure: "#f59e0b",
      foreuse: "#f43f5e",
      transmuteur: "#10b981",
      relais: "#06b6d4",
      drone: "#38bdf8",
      biodome: "#a3e635",
      monolithe: "#e11d48",
      // Extra card groups
      perso: "#c084fc",
      soutien: "#22d3ee",
      cat: "#fb7185",
      camp: "#fbbf24"
    },
      IC: { wood: "🧬", fish: "⚡", stone: "🔮" },
      RES_NAMES: {
      wood:  { name: "Biomasse",  short: "Biomasse" },
      fish:  { name: "Ichor",     short: "Ichor" },
      stone: { name: "Xénolithe", short: "Xénolithe" },
      star:  { name: "Étoiles",   short: "Étoiles" }
    },
      CARD_VARIANTS: {
      "couveuse-1":    { name: "Nid Sporifère",       shortName: "Nid" },
      "couveuse-2":    { name: "Matrice Chitine",     shortName: "Matrice" },
      "couveuse-3":    { name: "Fosse Larvaire",      shortName: "Larves" },
      "fissure-1":     { name: "Faille Solaire",      shortName: "Faille" },
      "fissure-2":     { name: "Geyser d'Ichor",      shortName: "Geyser" },
      "fissure-3":     { name: "Puits Magma-Z",       shortName: "Magma-Z" },
      "foreuse-1":     { name: "Foreuse Basalte",     shortName: "Foreuse" },
      "foreuse-2":     { name: "Sonde Cratère",       shortName: "Sonde" },
      "transmuteur-1": { name: "Cuve Alchimique",     shortName: "Cuve" },
      "transmuteur-2": { name: "Épisseur Xéno",       shortName: "Épisseur" },
      "relais-1":      { name: "Marché Noir Orbital", shortName: "Relais" },
      "drone-1":       { name: "Ruche Automates",     shortName: "Automates" },
      "biodome-1":     { name: "Dôme Mycélium",       shortName: "Mycélium" },
      "biodome-2":     { name: "Sanctuaire Choral",   shortName: "Choral" },
      "monolithe-1":   { name: "Obélisque Z-9",       shortName: "Obélisque" },
      "monolithe-2":   { name: "Portail Stellaire",   shortName: "Portail" }
    },
      DEFS: {
      couveuse: {
        name: "Couveuse", icon: "🥚", group: "prod", start: "N0",
        nodes: {
          N0: { code: "OEUF", title: "Œuf dormant", vp: 0, action: { label: "Récolter biomasse", gain: { wood: 1 } }, next: [{ to: "N1.1", label: "Éclore l'essaim vorace", cost: { fish: 1 } }, { to: "N1.2", label: "Tisser le cocon symbiote", cost: { wood: 1, fish: 1 } }] },
          "N1.1": { code: "ESSA", title: "Essaim Vorace", vp: 0, action: { label: "Moisson d'essaim", gain: { wood: 2 } }, next: [{ to: "N2", label: "Éveiller la Reine Génitrice", cost: { wood: 1, fish: 1 } }] },
          "N1.2": { code: "COCO", title: "Cocon Symbiote", vp: 0, action: { label: "Sève & plasma", gain: { wood: 1, fish: 1 } }, next: [{ to: "N2", label: "Éveiller la Reine Génitrice", cost: { wood: 1, stone: 1 } }] },
          N2: { code: "REIN", title: "Reine Génitrice", vp: 1, action: { label: "Ponte royale", gain: { wood: 2, fish: 1 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], "N1.1": [210, 42], "N1.2": [210, 128], N2: [380, 85] },
          edges: [["N0","N1.1","1⚡"],["N0","N1.2","1🧬1⚡"],["N1.1","N2","1🧬1⚡"],["N1.2","N2","1🧬1🔮"]]
        }
      },
      fissure: {
        name: "Fissure", icon: "⚡", group: "prod", start: "N0",
        nodes: {
          N0: { code: "VAPE", title: "Vapeur ionique", vp: 0, action: { label: "Capter l'ichor", gain: { fish: 1 } }, next: [{ to: "N1", label: "Poser le condenseur orbital", cost: { wood: 1 } }] },
          N1: { code: "COND", title: "Condenseur orbital", vp: 0, action: { label: "Siphonner l'ichor", gain: { fish: 2 } }, next: [{ to: "N2.1", label: "Ouvrir la torchère plasma", cost: { wood: 1, fish: 2 } }, { to: "N2.2", label: "Forer le puits singulier", cost: { fish: 2, stone: 1 } }] },
          "N2.1": { code: "TORC", title: "Torchère Plasma", vp: 0, action: { label: "Décharge plasma", gain: { fish: 2, stone: 1 } }, next: [] },
          "N2.2": { code: "SING", title: "Puits Singulier", vp: 2, action: { label: "Cristal pur", gain: { stone: 1 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], N1: [204, 85], "N2.1": [376, 42], "N2.2": [376, 128] },
          edges: [["N0","N1","1🧬"],["N1","N2.1","1🧬2⚡"],["N1","N2.2","2⚡1🔮"]]
        }
      },
      foreuse: {
        name: "Foreuse", icon: "☄️", group: "prod", start: "N0",
        nodes: {
          N0: { code: "CROU", title: "Croûte d'obsidienne", vp: 0, action: { label: "Excaver xénolithe", costOptions: [{ wood: 1 }, { fish: 1 }], gain: { stone: 1 } }, next: [{ to: "N1", label: "Percer le puits xénolithe (+1🔮)", cost: { wood: 1, fish: 1 }, instantGain: { stone: 1 } }] },
          N1: { code: "PUIT", title: "Puits xénolithe", vp: 0, action: { label: "Extraire cristal", gain: { stone: 1 } }, next: [{ to: "N2", label: "Ouvrir le cœur d'astéroïde", cost: { wood: 2, fish: 2 } }] },
          N2: { code: "COEU", title: "Cœur d'astéroïde", vp: 2, action: { label: "Forage profond", gain: { stone: 2 } }, next: [{ to: "N3", label: "Éveiller le noyau vivant", cost: { wood: 2, fish: 1, stone: 2 } }] },
          N3: { code: "NOYA", title: "Noyau vivant", vp: 4, action: { label: "Récolte stellaire", gain: { wood: 1, stone: 2 } }, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [176, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0","N1","1🧬1⚡+1🔮"],["N1","N2","2🧬2⚡"],["N2","N3","2🧬1⚡2🔮"]]
        }
      },
      transmuteur: {
        name: "Transmuteur", icon: "🧪", group: "comm", start: "N0",
        nodes: {
          N0: { code: "ALAM", title: "Alambic alien", vp: 0, action: { label: "Distillation tri-flux", costOptions: [{ wood: 2 }, { fish: 2 }], gain: { wood: 1, fish: 1, stone: 1 } }, next: [{ to: "N1.1", label: "Ouvrir le Bain Acide", cost: { wood: 1, stone: 1 } }, { to: "N1.2", label: "Monter la Spire Voltaïque", cost: { fish: 1, stone: 1 } }] },
          "N1.1": { code: "ACID", title: "Bain Acide", vp: 0, action: { label: "Synthèse bio", costOptions: [{ fish: 1 }], gain: { wood: 2, stone: 1 } }, next: [{ to: "N2", label: "Assembler la Matrice Oméga", cost: { wood: 2, fish: 1, stone: 1 } }, { to: "N1.2", label: "Basculer vers Spire Voltaïque", cost: { fish: 1 }, loop: true }] },
          "N1.2": { code: "VOLT", title: "Spire Voltaïque", vp: 0, action: { label: "Synthèse ichor", costOptions: [{ wood: 1 }], gain: { fish: 2, stone: 1 } }, next: [{ to: "N2", label: "Assembler la Matrice Oméga", cost: { wood: 1, fish: 2, stone: 1 } }, { to: "N1.1", label: "Basculer vers Bain Acide", cost: { wood: 1 }, loop: true }] },
          N2: { code: "OMÉG", title: "Matrice Oméga", vp: 2, action: { label: "Fusion cristalline", costOptions: [{ wood: 1 }, { fish: 1 }], gain: { stone: 2 } }, next: [] }
        },
        layout: {
          w: 454, h: 184,
          pos: { N0: [54, 92], "N1.1": [216, 44], "N1.2": [216, 140], N2: [390, 92] },
          edges: [["N0","N1.1","1🧬1🔮"],["N0","N1.2","1⚡1🔮"],["N1.1","N2","2🧬1⚡1🔮"],["N1.2","N2","1🧬2⚡1🔮"],["N1.1","N1.2","↺1⚡",true],["N1.2","N1.1","↺1🧬",true]]
        }
      },
      relais: {
        name: "Relais", icon: "🛸", group: "comm", start: "N0",
        nodes: {
          N0: { code: "BALI", title: "Balise pirate", vp: 0, action: { label: "Cargo léger", gainOptions: [{ wood: 1 }, { fish: 1 }] }, next: [{ to: "N1", label: "Ouvrir le Quai Furtif", cost: { wood: 1, fish: 1 } }, { to: "N2", label: "Ouvrir le Port Franc Xéno", cost: { wood: 1, fish: 1, stone: 2 }, shortcut: true }] },
          N1: { code: "QUAI", title: "Quai furtif", vp: 0, action: { label: "Livraison choix", gainOptions: [{ wood: 2 }, { fish: 2 }, { stone: 1 }] }, next: [{ to: "N2", label: "Inaugurer le Port Franc Xéno", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "PORT", title: "Port Franc Xéno", vp: 2, action: { label: "Contrebande VIP", gainOptions: [{ wood: 2, stone: 1 }, { fish: 2, stone: 1 }, { stone: 2 }] }, next: [] }
        },
        layout: {
          w: 440, h: 150,
          pos: { N0: [58, 84], N1: [220, 84], N2: [382, 84] },
          edges: [["N0","N1","1🧬1⚡"],["N1","N2","1🧬1⚡1🔮"],["N0","N2","1🧬1⚡2🔮",false,true]]
        }
      },
      drone: {
        name: "Automates", icon: "🛰️", group: "comm", start: "N0",
        nodes: {
          N0: { code: "BAIE", title: "Baie de drones", vp: 0, action: null, next: [{ to: "N1", label: "Activer les drones récolteurs", cost: { wood: 1, fish: 1 } }, { to: "N2", label: "Déployer l'essaim autonome", cost: { wood: 1, fish: 1, stone: 1 }, shortcut: true }] },
          N1: { code: "RÉCO", title: "Drones récolteurs", vp: 0, action: { label: "Collecte auto", gain: { wood: 1, fish: 1 } }, next: [{ to: "N2", label: "Déployer l'essaim autonome", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "ESSA", title: "Essaim autonome", vp: 1, action: { label: "Collecte totale", gain: { wood: 1, fish: 1, stone: 1 } }, next: [{ to: "N3", label: "Compiler l'IA Souveraine", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "IASO", title: "IA Souveraine", vp: 3, action: { label: "Surcharge quantique (1×)", gain: { wood: 2, fish: 2, stone: 2 }, oncePerGame: true }, next: [] }
        },
        layout: {
          w: 460, h: 155,
          pos: { N0: [48, 86], N1: [176, 86], N2: [304, 86], N3: [414, 86] },
          edges: [["N0","N1","1🧬1⚡"],["N1","N2","1🧬1⚡1🔮"],["N2","N3","2🧬2⚡2🔮"],["N0","N2","1🧬1⚡1🔮",false,true]]
        }
      },
      biodome: {
        name: "Bio-Dôme", icon: "🦠", group: "monu", start: "N0",
        nodes: {
          N0: { code: "SOCL", title: "Socle stérile", vp: 0, action: null, next: [{ to: "N1", label: "Cultiver la serre xéno", cost: { wood: 1, fish: 1 } }] },
          N1: { code: "SERR", title: "Serre xéno", vp: 1, action: null, next: [{ to: "N2.1", label: "Ouvrir le Jardin Psionique", cost: { wood: 2, stone: 1 } }, { to: "N2.2", label: "Bâtir la Voûte Cristalline", cost: { fish: 1, stone: 2 } }] },
          "N2.1": { code: "PSIO", title: "Jardin Psionique", vp: 2, action: { label: "Spores vives", gain: { wood: 1, fish: 1 } }, next: [{ to: "N3", label: "Ériger l'Arbre-Monde", cost: { wood: 2, fish: 2, stone: 2 } }] },
          "N2.2": { code: "VOÛT", title: "Voûte Cristalline", vp: 3, action: null, next: [{ to: "N3", label: "Ériger l'Arbre-Monde", cost: { wood: 2, fish: 2, stone: 1 } }] },
          N3: { code: "ARBR", title: "Arbre-Monde orbital", vp: 6, action: null, next: [] }
        },
        layout: {
          w: 480, h: 170,
          pos: { N0: [44, 85], N1: [162, 85], "N2.1": [296, 42], "N2.2": [296, 128], N3: [430, 85] },
          edges: [["N0","N1","1🧬1⚡"],["N1","N2.1","2🧬1🔮"],["N1","N2.2","1⚡2🔮"],["N2.1","N3","2🧬2⚡2🔮"],["N2.2","N3","2🧬2⚡1🔮"]]
        }
      },
      monolithe: {
        name: "Monolithe", icon: "🗿", group: "monu", start: "N0",
        nodes: {
          N0: { code: "RUIN", title: "Ruine enfouie", vp: 0, action: null, next: [{ to: "N1", label: "Éveiller la stèle", cost: { wood: 1, fish: 1, stone: 2 } }] },
          N1: { code: "STÈL", title: "Stèle éveillée", vp: 3, action: null, next: [{ to: "N2", label: "Ouvrir la résonance", cost: { wood: 2, fish: 2, stone: 3 } }] },
          N2: { code: "RÉSO", title: "Chambre de résonance", vp: 6, action: null, next: [{ to: "N3", label: "Accomplir l'Ascension", cost: { wood: 3, fish: 3, stone: 4 } }] },
          N3: { code: "ASCE", title: "Ascension Xéno", vp: 10, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0","N1","1🧬1⚡2🔮"],["N1","N2","2🧬2⚡3🔮"],["N2","N3","3🧬3⚡4🔮"]]
        }
      }
    },
      EXTRA_DEFS: {
      char_archiviste: {
        name: "Cerveau-Mère", icon: "🧠", group: "perso", start: "N0",
        nodes: {
          N0: { code: "STAS", title: "En stase", vp: 0, action: null, next: [{ to: "N1", label: "Éveiller Cerveau-Mère (+2★ · stock 5 lots)", cost: { wood: 2, fish: 2 } }] },
          N1: { code: "MÈRE", title: "Synapse globale (5 lots · +2★)", vp: 2, action: null, next: [] }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "2🧬2⚡"]] }
      },
      char_parasite: {
        name: "Symbiote Vorace", icon: "🦠", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente (−5★ · +1 de chaque · +2/m)", vp: 0, action: null, next: [{ to: "N1", label: "Greffer le Symbiote (−5★ · +1🧬1⚡1🔮)", cost: {}, instantGain: { wood: 1, fish: 1, stone: 1 } }] },
          N1: { code: "GREF", title: "Symbiote actif (−5★)", vp: -5, action: { label: "Drain métabolique", gainOptions: [{ wood: 2 }, { fish: 2 }, { stone: 2 }] }, next: [{ to: "N2", label: "Purifier la symbiose (+1★)", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N2: { code: "PURI", title: "Symbiose Purifiée (+1★)", vp: 1, action: { label: "Sève pure", gainOptions: [{ wood: 1, fish: 1 }, { stone: 1 }] }, next: [] }
        },
        layout: { w: 420, h: 120, pos: { N0: [58, 60], N1: [210, 60], N2: [362, 60] }, edges: [["N0", "N1", "−5★ +1/1/1"], ["N1", "N2", "2🧬2⚡2🔮"]] }
      },
      char_oracle: {
        name: "Psionique du Vide", icon: "👁️", group: "perso", start: "N0",
        nodes: {
          N0: { code: "STAS", title: "En méditation", vp: 0, action: null, next: [{ to: "N1", label: "Éveiller (+1★ / évo Foreuses & Monolithes)", cost: { wood: 1, fish: 1, stone: 2 } }] },
          N1: {
            code: "PSIO", title: "+1★ / évolution (Foreuses & Monolithes)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "foreuse" || c.type === "monolithe").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "1🧬1⚡2🔮"]] }
      },
      char_ingenieure: {
        name: "Méca-Tisseuse", icon: "🕷️", group: "perso", start: "N0",
        nodes: {
          N0: { code: "STAS", title: "En atelier", vp: 0, action: null, next: [{ to: "N1", label: "Activer Méca-Tisseuse (+1★ · −1/manche)", cost: { wood: 2, stone: 1 } }] },
          N1: { code: "TISS", title: "Réduction −1 ressource (1×/manche · +1★)", vp: 1, action: null, next: [] }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "2🧬1🔮"]] }
      },
      char_recolteur: {
        name: "Contrebandier Nébulaire", icon: "🛸", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ORBI", title: "En approche (−6★ · +1🧬1⚡1🔮/m)", vp: 0, action: null, next: [{ to: "N1", label: "Signer le pacte (−6★ · +1🧬1⚡1🔮/m)", cost: {} }] },
          N1: { code: "PACT", title: "Soute pirate (−6★)", vp: -6, action: { label: "Largage illégal", gain: { wood: 1, fish: 1, stone: 1 } }, next: [] }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "−6★ → +3/m"]] }
      },
      char_botaniste: {
        name: "Mycologue Stellaire", icon: "🌿", group: "perso", start: "N0",
        nodes: {
          N0: { code: "STAS", title: "En serre", vp: 0, action: null, next: [{ to: "N1", label: "Recruter (+1★ / évo Couveuses & Bio-Dômes)", cost: { wood: 2, fish: 2 } }] },
          N1: {
            code: "MYCO", title: "+1★ / évolution (Couveuses & Bio-Dômes)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "couveuse" || c.type === "biodome").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "2🧬2⚡"]] }
      },
      char_catalyseur: {
        name: "Seigneur d'Obsidienne", icon: "👑", group: "perso", start: "N0",
        nodes: {
          N0: { code: "TRÔN", title: "Scellé", vp: 0, action: null, next: [{ to: "N1", label: "Invoquer le Seigneur (+6★ · boost 1×)", cost: { stone: 4 } }] },
          N1: { code: "OBSI", title: "Trône éveillé (+6★)", vp: 6, action: { label: "Décret royal (1×)", gain: { wood: 2, fish: 2 }, oncePerGame: true }, next: [] }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "4🔮"]] }
      },

      // --- 2 MODULES DE SOUTIEN ---
      sup_reconstruire: {
        name: "Balise de Distorsion", icon: "🌀", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "HORS", title: "Hors ligne", vp: 0, action: null, next: [{ to: "N1", label: "Activer la Balise (1 carte → #1 / manche)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N1: { code: "DIST", title: "Début de manche : 1 carte → #1", vp: 0, action: null, next: [] }
        },
        layout: { w: 360, h: 120, pos: { N0: [80, 60], N1: [280, 60] }, edges: [["N0", "N1", "1🧬1⚡1🔮"]] }
      },
      sup_stockage: {
        name: "Capsule Cryo-Cargo", icon: "📦", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "CRYO", title: "Capsule orbitale", vp: 0, action: null, next: [
            { to: "N1.1", label: "Ouvrir la Soute Xénolithe (+3🔮 · 1×)", cost: { wood: 1, fish: 1 } },
            { to: "N1.2", label: "Ouvrir la Soute Complète (+1🧬1⚡1🔮 / m)", cost: { wood: 2, fish: 2, stone: 1 } }
          ] },
          "N1.1": { code: "XÉNO", title: "Soute Xénolithe (1×)", vp: 0, action: { label: "Larguer xénolithe", gain: { stone: 3 }, oncePerGame: true }, next: [] },
          "N1.2": { code: "COMP", title: "Soute Complète (+1🧬1⚡1🔮)", vp: 0, action: { label: "Larguer cargaison", gain: { wood: 1, fish: 1, stone: 1 } }, next: [] }
        },
        layout: { w: 380, h: 164, pos: { N0: [70, 82], "N1.1": [280, 40], "N1.2": [280, 124] }, edges: [["N0", "N1.1", "1🧬1⚡"], ["N0", "N1.2", "2🧬2⚡1🔮"]] }
      },
      sup_envoi: {
        name: "Relais d'Envoi", icon: "📡", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "HORS", title: "1🔮 chacun + 1 Monolithe N1+ chacun", vp: 0, action: null, next: [
            { to: "N1", label: "Activer l'Envoi (1🔮 chacun + 1 Monolithe N1+ chacun)", cost: { stone: 1 }, coopSharedUnlock: true, condLabel: "1🔮 + 1🗿 N1+ (×2)", condCheck: (g) => isCoopMode(g) && hasMonolitheN1(g) && !g.coop?.envoiSelfPaid }
          ] },
          N1: { code: "ENVO", title: "Envoi libre · Donner ou demander à tout moment", vp: 0, action: null, next: [] }
        },
        layout: { w: 380, h: 120, pos: { N0: [80, 60], N1: [300, 60] }, edges: [["N0", "N1", "1🔮+🗿N1 (×2)"]] }
      },

      // --- 3 CATASTROPHES COSMIQUES ---
      cat_singularite: {
        name: "Réveil du Léviathan", icon: "🦑", group: "cat", start: "N0",
        nodes: {
          N0: { code: "TREM", title: "Tremblements", vp: 0, action: null, next: [{ to: "N1", label: "Déployer Sondes Soniques", cost: { wood: 1, fish: 2, stone: 1 } }] },
          N1: { code: "SOND", title: "Sondes Soniques", vp: 0, action: null, next: [{ to: "N2", label: "Activer Barrière Psionique", cost: { wood: 2, fish: 3, stone: 2 } }] },
          N2: { code: "PSIO", title: "Barrière Psionique", vp: 0, action: null, next: [{ to: "N3", label: "Sceller Symbiose Pacifiée", cost: { wood: 3, fish: 3, stone: 3 } }] },
          N3: { code: "PACI", title: "Symbiose Pacifiée ✓", vp: 0, action: null, next: [] }
        },
        layout: { w: 470, h: 120, pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] }, edges: [["N0", "N1", "1🧬2⚡1🔮"], ["N1", "N2", "2🧬3⚡2🔮"], ["N2", "N3", "3🧬3⚡3🔮"]] }
      },
      cat_collision: {
        name: "Impact Cométaire", icon: "☄️", group: "cat", start: "N0",
        nodes: {
          N0: { code: "ALER", title: "Alerte Trajectoire", vp: 0, action: null, next: [{ to: "N1", label: "Allumer Propulseurs d'Écart", cost: { wood: 1, fish: 1, stone: 2 } }] },
          N1: { code: "PROP", title: "Propulseurs d'Écart", vp: 0, action: null, next: [{ to: "N2", label: "Charger Tir Gravitationnel", cost: { wood: 2, fish: 2, stone: 3 } }] },
          N2: { code: "GRAV", title: "Tir Gravitationnel", vp: 0, action: null, next: [{ to: "N3", label: "Obtenir Orbite Déviée", cost: { wood: 2, fish: 3, stone: 4 } }] },
          N3: { code: "DÉVI", title: "Orbite Déviée ✓", vp: 0, action: null, next: [] }
        },
        layout: { w: 470, h: 120, pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] }, edges: [["N0", "N1", "1🧬1⚡2🔮"], ["N1", "N2", "2🧬2⚡3🔮"], ["N2", "N3", "2🧬3⚡4🔮"]] }
      },
      cat_spore: {
        name: "Floraison Nécrotique", icon: "☣️", group: "cat", start: "N0",
        nodes: {
          N0: { code: "TOXI", title: "Spores Toxiques", vp: 0, action: null, next: [{ to: "N1", label: "Imposer Quarantaine Bio", cost: { wood: 3, fish: 1, stone: 1 } }] },
          N1: { code: "QUAR", title: "Quarantaine Bio", vp: 0, action: null, next: [{ to: "N2", label: "Synthétiser Sérum Stellaire", cost: { wood: 4, fish: 2, stone: 2 } }] },
          N2: { code: "SÉRU", title: "Sérum Stellaire", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Écosystème Purifié", cost: { wood: 4, fish: 3, stone: 2 } }] },
          N3: { code: "PURI", title: "Écosystème Purifié ✓", vp: 0, action: null, next: [] }
        },
        layout: { w: 470, h: 120, pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] }, edges: [["N0", "N1", "3🧬1⚡1🔮"], ["N1", "N2", "4🧬2⚡2🔮"], ["N2", "N3", "4🧬3⚡2🔮"]] }
      },

      // --- 9 RELIQUES DE CAMPAGNE (DÉMARRENT À N1) ---
      camp_oeuf: {
        name: "Œuf Alpha", icon: "🥚", group: "camp", start: "N1",
        nodes: {
          N1: { code: "COQU", title: "Coquille", vp: 0, action: null, next: [{ to: "N2", label: "Fissurer (+1★ · +1 au choix)", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "ÉCLO", title: "Éclosion", vp: 1, action: { label: "Essence au choix", gainOptions: [{ wood: 1 }, { fish: 1 }, { stone: 1 }] }, next: [{ to: "N3", label: "Ascension Alpha (+2★ · +2 choix)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N3: { code: "ALPH", title: "Alpha Éveillé", vp: 2, action: { label: "Don Alpha", gainOptions: [{ wood: 2 }, { fish: 2 }, { stone: 2 }] }, next: [] }
        },
        layout: { w: 420, h: 120, pos: { N1: [66, 60], N2: [210, 60], N3: [354, 60] }, edges: [["N1", "N2", "1🧬1⚡"], ["N2", "N3", "1🧬1⚡1🔮"]] }
      },
      camp_prisme: {
        name: "Prisme Xénolithe", icon: "🔮", group: "camp", start: "N1",
        nodes: {
          N1: { code: "PRIS", title: "Prisme vibrant (+1★)", vp: 1, action: { label: "Émettre xénolithe", gain: { stone: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_harmonie: {
        name: "Chant du Mycélium", icon: "🌿", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉCO", title: "Résonance", vp: 0, action: null, next: [{ to: "N2", label: "Harmonie (2 Bio-Dômes N3)", cost: {}, condLabel: "2 Bio-Dômes N3", condCheck: (g) => g.cards.filter(c => c.type === "biodome").every(c => nodeLevel(c.node) >= 3) }] },
          N2: { code: "CHOE", title: "Chœur vivant", vp: 0, action: null, next: [{ to: "N3", label: "Hymne Stellaire (+6★)", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "HYMN", title: "Hymne Stellaire (+6★)", vp: 6, action: null, next: [] }
        },
        layout: { w: 440, h: 120, pos: { N1: [64, 60], N2: [218, 60], N3: [374, 60] }, edges: [["N1", "N2", "2 Bio-Dômes N3"], ["N2", "N3", "2🧬2⚡2🔮"]] }
      },
      camp_alchimie: {
        name: "Creuset Quantique", icon: "⚗️", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SOCL", title: "Socle", vp: 0, action: null, next: [{ to: "N2", label: "Ouvrir Flux (+1★)", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "FLUX", title: "Flux", vp: 1, action: { label: "Convertir xénolithe", costOptions: [{ stone: 2 }], gain: { wood: 2, fish: 2 } }, next: [{ to: "N3", label: "Basculer vers Cratère", cost: {}, loop: true }] },
          N3: { code: "CRAT", title: "Cratère", vp: 1, action: { label: "Cristalliser", costOptions: [{ wood: 2, fish: 1 }], gain: { stone: 3 } }, next: [{ to: "N2", label: "Basculer vers Flux", cost: {}, loop: true }] }
        },
        layout: { w: 440, h: 150, pos: { N1: [64, 80], N2: [220, 80], N3: [374, 80] }, edges: [["N1", "N2", "1🧬1⚡"], ["N2", "N3", "↺ Gratuit", true], ["N3", "N2", "↺ Gratuit", true]] }
      },
      camp_essaim: {
        name: "Phéromone Royale", icon: "🐝", group: "camp", start: "N1",
        nodes: {
          N1: { code: "PHÉR", title: "Passif : 1 Couveuse démarre en N1.1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_plasma: {
        name: "Bobine Solaire", icon: "⚡", group: "camp", start: "N1",
        nodes: {
          N1: { code: "BOBI", title: "Passif : 1 Fissure démarre en N1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_radar: {
        name: "Œil Tachyons", icon: "🔭", group: "camp", start: "N1",
        nodes: {
          N1: { code: "TACH", title: "Passif : choix de la carte #1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_arche: {
        name: "Clef des Anciens", icon: "🗝️", group: "camp", start: "N1",
        nodes: {
          N1: { code: "CLEF", title: "Arche scellée (+2★ · 1×)", vp: 2, action: { label: "Ouvrir le caveau", gain: { wood: 2, fish: 2, stone: 2 }, oncePerGame: true }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_coeur_z9: {
        name: "Cœur d'Exolithe Z-9", icon: "💚", group: "camp", start: "N1",
        nodes: {
          N1: { code: "Z-09", title: "Noyau pur (+1★ · +1🧬1⚡)", vp: 1, action: { label: "Puiser l'énergie", gain: { wood: 1, fish: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      }
    },
      DECK_SPEC: [
      ["couveuse", 3], ["fissure", 3], ["foreuse", 2],
      ["transmuteur", 2], ["relais", 1], ["drone", 1],
      ["biodome", 2], ["monolithe", 2]
    ],
      PERSO_TYPES: ["char_archiviste", "char_parasite", "char_oracle", "char_ingenieure", "char_recolteur", "char_botaniste", "char_catalyseur"],
      CAT_TYPES: ["cat_singularite", "cat_collision", "cat_spore"],
      CAMP_META: [
      {
        type: "camp_oeuf",
        unlockVp: 28,
        unlockDesc: "28★ en une partie",
        rewardDesc: "Relique : +1 ou +2 ressource au choix (+2★)",
        lore: "Scellé sous la croûte d'Exolithe Z-9, ce cocon pulse au rythme des marées thermiques. Sa coquille ne cède que lorsque la ruche atteint une masse critique.",
        objectiveFull: "Terminez la manche 8 avec au moins 28★ au total (toutes cartes et bonus compris).",
        rewardFull: "Débloque la relique Œuf Alpha (démarre en N1) : évoluez-la en N2 (+1★, produit +1 ressource au choix) puis en N3 (+2★, produit +2 ressources au choix)."
      },
      {
        type: "camp_prisme",
        unlockVp: 26,
        unlockStones: 10,
        unlockDesc: "10🔮 récoltés et 26★",
        rewardDesc: "Relique : +1★ et produit +1🔮",
        lore: "Un fragment cristallin taillé avant l'effondrement du secteur. Il résonne chaque fois que du xénolithe pur traverse les conduits de la colonie.",
        objectiveFull: "Récoltez au moins 10 Xénolithes (🔮) cumulés pendant la partie (gains de récolte et bonus instantanés) et terminez avec au moins 26★.",
        rewardFull: "Débloque la relique Prisme Xénolithe (démarre en N1) : rapporte +1★ dès l'entrée et produit +1🔮 à chaque activation."
      },
      {
        type: "camp_harmonie",
        unlockVp: 30,
        unlockDesc: "30★ sans éveiller de Monolithe",
        rewardDesc: "Relique : jusqu'à +6★ (avec 2 Bio-Dômes N3)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "monolithe").every(c => c.node === "N0"),
        lore: "Les spores anciennes redoutent la chanson grave des Monolithes. En les laissant endormis, le mycélium déploie sa symphonie vivante.",
        objectiveFull: "Terminez la manche 8 avec au moins 30★ sans jamais faire évoluer aucun des 2 Monolithes (ils doivent tous les deux rester en N0 toute la partie).",
        rewardFull: "Débloque la relique Chant du Mycélium (N1) : dès que vos 2 Bio-Dômes atteignent N3, passez en N2 puis N3 (2🧬 2⚡ 2🔮) pour un bonus de +6★."
      },
      {
        type: "camp_alchimie",
        unlockVp: 30,
        unlockDesc: "2 Transmuteurs N2 et 30★",
        rewardDesc: "Relique : échanges 🔮 ↔ 🧬⚡ (+1★)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "transmuteur").every(c => nodeLevel(c.node) >= 2),
        lore: "Dans ce creuset hors du temps, la matière organique se plie aux équations quantiques. Deux réacteurs synchronisés suffisent à ouvrir la boucle.",
        objectiveFull: "Amenez vos 2 Transmuteurs au niveau N2+ et terminez la partie avec au moins 30★.",
        rewardFull: "Débloque la relique Creuset Quantique : en N2 (+1★), elle bascule gratuitement en boucle entre Flux (−2🔮 → +2🧬 2⚡) et Cratère (−2🧬 1⚡ → +3🔮)."
      },
      {
        type: "camp_essaim",
        unlockVp: 30,
        unlockDesc: "3 Couveuses N2 et 30★",
        rewardDesc: "Passif : 1 Couveuse démarre en N1.1",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "couveuse").every(c => nodeLevel(c.node) >= 2),
        lore: "Une essence royale distillée dans l'air de la station : dès le premier cycle, l'essaim répond déjà à son appel.",
        objectiveFull: "Faites évoluer les 3 Couveuses au niveau N2+ et terminez la partie avec au moins 30★.",
        rewardFull: "Effet passif permanent : lorsque Phéromone Royale est sélectionnée dans le paquet, 1 Couveuse démarre automatiquement en N1.1."
      },
      {
        type: "camp_plasma",
        unlockVp: 32,
        unlockDesc: "3 Fissures N2+ et 32★",
        rewardDesc: "Passif : 1 Fissure démarre en N1",
        unlockCheck: (g, v) => v >= 32 && g.cards.filter(c => c.type === "fissure").every(c => nodeLevel(c.node) >= 2),
        lore: "Forgée pour canaliser les éruptions du cœur stellaire, cette bobine amorce la première faille avant même le réveil des ingénieurs.",
        objectiveFull: "Faites évoluer les 3 Fissures au niveau N2+ et terminez la partie avec au moins 32★.",
        rewardFull: "Effet passif permanent : lorsque Bobine Solaire est sélectionnée dans le paquet, 1 Fissure démarre automatiquement en N1."
      },
      {
        type: "camp_radar",
        unlockVp: 40,
        unlockDesc: "40★ en une partie",
        rewardDesc: "Passif : choix de la carte #1 de départ",
        lore: "Un capteur tachyonique capable de lire la trame du cycle à venir avant le premier battement de la ruche.",
        objectiveFull: "Terminez la manche 8 avec un score exceptionnel d'au moins 40★.",
        rewardFull: "Effet passif permanent : lorsque Œil Tachyons est sélectionnée, vous choisissez librement la carte #1 au sommet du paquet de départ."
      },
      {
        type: "camp_arche",
        unlockVp: 34,
        unlockDesc: "2 Monolithes N3 et 34★",
        rewardDesc: "Relique : +2★ et +2🧬2⚡2🔮 (1×/partie)",
        unlockCheck: (g, v) => v >= 34 && g.cards.filter(c => c.type === "monolithe").every(c => nodeLevel(c.node) >= 3),
        lore: "Les bâtisseurs disparus n'ont laissé qu'une serrure : deux flèches chantant à l'unisson pour libérer la réserve du caveau.",
        objectiveFull: "Portez les 2 Monolithes au niveau N3 et terminez la partie avec au moins 34★.",
        rewardFull: "Débloque la relique Clef des Anciens (N1) : rapporte +2★ et offre une action unique (1×/partie) donnant +2🧬 2⚡ 2🔮."
      },
      {
        type: "camp_coeur_z9",
        unlockVp: 0,
        unlockDesc: "16 cartes base N1+ dont 10 à N2+",
        rewardDesc: "Relique : +1★ et produit +1🧬1⚡",
        unlockCheck: (g) => {
          const bs = g.cards.filter(c => ["prod", "comm", "monu"].includes(c.group));
          return bs.length > 0 && bs.every(c => nodeLevel(c.node) >= 1) && bs.filter(c => nodeLevel(c.node) >= 2).length >= 10;
        },
        lore: "Au centre de la ruche dort le véritable noyau d'Exolithe Z-9. Il ne s'offre qu'aux colonies dont chaque alvéole est éveillée.",
        objectiveFull: "Aucun seuil d'étoiles requis : amenez les 16 cartes de base au moins en N1, avec au moins 10 d'entre elles en N2+.",
        rewardFull: "Débloque la relique Cœur d'Exolithe Z-9 (N1) : rapporte +1★ et produit +1🧬 1⚡ à chaque activation."
      }
    ],
      BIOME_TINTS: {
      light: {
        couveuse: "#dcfce7", fissure: "#fef3c7", foreuse: "#ffe4e6",
        transmuteur: "#d1fae5", relais: "#cffafe", drone: "#dbeafe",
        biodome: "#ecfccb", monolithe: "#fce7f3",
        perso: "#f3e8ff", soutien: "#cffafe", cat: "#ffe4e6", camp: "#fef9c3"
      },
      dark: {
        couveuse: "#152a12", fissure: "#2e1b05", foreuse: "#2f0b17",
        transmuteur: "#082d22", relais: "#0a2a36", drone: "#0c253d",
        biodome: "#1a2f0c", monolithe: "#2a0a18",
        perso: "#231234", soutien: "#082934", cat: "#340c18", camp: "#2e2409"
      }
    },
      BASE_LAYOUTS: {
      portrait: {
        "monolithe-1": [302, 132], "monolithe-2": [474, 132],
        "couveuse-1": [216, 208.5], "relais-1": [388, 208.5], "fissure-1": [560, 208.5],
        "couveuse-2": [130, 285], "biodome-1": [302, 285], "biodome-2": [474, 285], "fissure-2": [646, 285],
        "transmuteur-1": [216, 361.5], "transmuteur-2": [560, 361.5],
        "foreuse-1": [130, 438], "couveuse-3": [302, 438], "fissure-3": [474, 438], "foreuse-2": [646, 438],
        "drone-1": [388, 514.5]
      },
      landscape: {
        "monolithe-1": [320, 132], "relais-1": [492, 132], "monolithe-2": [664, 132],
        "couveuse-1": [234, 208.5], "biodome-1": [406, 208.5], "biodome-2": [578, 208.5], "fissure-1": [750, 208.5],
        "couveuse-2": [148, 285], "transmuteur-1": [320, 285], "transmuteur-2": [664, 285], "fissure-2": [836, 285],
        "foreuse-1": [234, 361.5], "couveuse-3": [406, 361.5], "fissure-3": [578, 361.5], "foreuse-2": [750, 361.5],
        "drone-1": [492, 438]
      }
    },
      CRATER_CORE_POS: { portrait: [388, 361.5], landscape: [492, 285] }
    },

    park: {
      id: "park",
      versionId: "park-asteroide",
      label: "Park Astéroïde",
      shortLabel: "Park Astéroïde",
      subtitle: "Astéroïde K-42 · Parc orbital",
      badge: "Park",
      docTitle: "Main Alien V6 · Park Astéroïde",
      brandTitle: "Park Astéroïde",
      brandSub: "Astéroïde K-42",
      icon: "asteroid",
      hasCinematics: false,
      maxSpriteTier: 4,
      tileAssetMode: "v4",
      storageKeys: {
        saves: "sssa_v4_campaign_saves_v1",
        discovery: "sssa_v4_discovery",
        quality: "sssa_v4_sprite_quality"
      },
      roles: {
        templeType: "temple",
        templeName: "Merveille",
        templePlural: "Merveilles",
        charsLabel: "Personnages",
        stockCapChar: "char_ancien",
        catDiscountChar: "char_constructeur",
        campVisionType: "camp_vision",
        campStartBonuses: { camp_dent: "peche", camp_hache: "foret" },
        mapBaseMaxY: { portrait: 454, landscape: 369.5 }
      },
      ACCENTS: {
      peche: "#22d3ee",
      foret: "#10b981",
      carriere: "#a855f7",
      marche: "#f472b6",
      commerce: "#3b82f6",
      outils: "#14b8a6",
      logement: "#fbbf24",
      temple: "#f59e0b",
      // Extra card groups
      perso: "#ec4899",
      soutien: "#06b6d4",
      cat: "#f97316",
      camp: "#eab308"
    },
      IC: { wood: "🍄", fish: "🫧", stone: "💎" },
      RES_NAMES: {
      wood:  { name: "Bio-Spores",    short: "Spores" },
      fish:  { name: "Plasma",        short: "Plasma" },
      stone: { name: "Astro-Quartz",  short: "Quartz" },
      star:  { name: "Étoiles de Fun", short: "Fun" }
    },
      CARD_VARIANTS: {
      "peche-1":    { name: "Lagon à Méduses",           shortName: "Méduses" },
      "peche-2":    { name: "Splash Anti-Gravité",       shortName: "Splash 0-G" },
      "peche-3":    { name: "Rivière de Plasma",         shortName: "Rivière" },
      "foret-1":    { name: "Jungle Champi-Néon",        shortName: "Champi-Néon" },
      "foret-2":    { name: "Labyrinthe de Spores",      shortName: "Labyrinthe" },
      "foret-3":    { name: "Tyrolienne Biolume",        shortName: "Tyrolienne" },
      "carriere-1": { name: "Mine aux Cristaux",         shortName: "Cristaux" },
      "carriere-2": { name: "Cratère Laser",             shortName: "Cratère" },
      "carriere-3": { name: "Gouffre Météore",           shortName: "Météore" },
      "marche-1":   { name: "Allée Astro-Snacks",        shortName: "Astro-Snacks" },
      "commerce-1": { name: "Bourse aux Jetons",         shortName: "Jetons" },
      "outils-1":   { name: "Garage Méca-Manèges",       shortName: "Méca-Garage" },
      "logement-1": { name: "Bulles-Hôtel Orbite",       shortName: "Bulles-Hôtel" },
      "logement-2": { name: "Dortoirs Soucoupes",        shortName: "Soucoupes" },
      "temple-1":   { name: "Grande Roue Stellaire",     shortName: "Grande Roue" },
      "temple-2":   { name: "Hyper-Coaster Galactique",  shortName: "Hyper-Coaster" }
    },
      DEFS: {
      peche: {
        name: "Zone Plasma", icon: "🫧", group: "prod", start: "N0",
        nodes: {
          N0: { code: "FLAC", title: "Source de gelée", vp: 0, action: { label: "Collecter le plasma", gain: { fish: 1 } }, next: [{ to: "N1.1", label: "Ouvrir le bassin à méduses", cost: { fish: 1 } }, { to: "N1.2", label: "Tracer le canal bioluminescent", cost: { fish: 1 } }] },
          "N1.1": { code: "MÉDU", title: "Bassin à méduses", vp: 0, action: { label: "Récolter la gelée", gain: { fish: 2 } }, next: [{ to: "N2", label: "Lancer le grand toboggan orbital", cost: { wood: 1, fish: 1 } }] },
          "N1.2": { code: "CANA", title: "Canal bioluminescent", vp: 0, action: { label: "Glaner plasma & spores", gain: { fish: 1, wood: 1 } }, next: [{ to: "N2", label: "Lancer le grand toboggan orbital", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "ORBI", title: "Toboggan orbital", vp: 0, action: { label: "Grande éclaboussure", gain: { wood: 1, fish: 2 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], "N1.1": [210, 42], "N1.2": [210, 128], N2: [380, 85] },
          edges: [["N0","N1.1","1🫧"],["N0","N1.2","1🫧"],["N1.1","N2","1🍄1🫧"],["N1.2","N2","1🍄1🫧"]]
        }
      },
      foret: {
        name: "Jardin Biolume", icon: "🍄", group: "prod", start: "N0",
        nodes: {
          N0: { code: "MOUS", title: "Clairière de mousse", vp: 0, action: { label: "Cueillir des spores", gain: { wood: 1 } }, next: [{ to: "N1", label: "Ouvrir l'écluse à spores", cost: { wood: 1, fish: 1 } }] },
          N1: { code: "ÉCLU", title: "Écluse à spores", vp: 1, action: { label: "Secouer les chapeaux", gain: { wood: 1 } }, next: [{ to: "N2", label: "Tendres lianes néon", cost: { wood: 1, stone: 1 } }] },
          N2: { code: "LIAN", title: "Canopée néon", vp: 2, action: { label: "Pluie de spores", gain: { wood: 2 } }, next: [{ to: "N3", label: "Inaugurer le sanctuaire biolume", cost: { wood: 2, stone: 2 } }] },
          N3: { code: "BIOL", title: "Sanctuaire biolume", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 460, h: 120,
          pos: { N0: [48, 60], N1: [176, 60], N2: [304, 60], N3: [414, 60] },
          edges: [["N0","N1","1🍄1🫧"],["N1","N2","1🍄1💎"],["N2","N3","2🍄2💎"]]
        }
      },
      carriere: {
        name: "Zone Quartz", icon: "💎", group: "prod", start: "N0",
        nodes: {
          N0: { code: "FILO", title: "Filon de surface", vp: 0, action: null, next: [{ to: "N1.1", label: "Éclairer la piste des géodes", cost: { wood: 2 } }, { to: "N1.2", label: "Installer le rail laser", cost: { fish: 2 } }] },
          "N1.1": { code: "GÉOD", title: "Piste des géodes", vp: 0, action: { label: "Tailler un cristal", gain: { stone: 1 } }, next: [{ to: "N2", label: "Ouvrir le cœur améthyste", cost: { wood: 2, fish: 1 } }] },
          "N1.2": { code: "LASE", title: "Rail laser", vp: 0, action: { label: "Extraire un quartz", gain: { stone: 1 } }, next: [{ to: "N2", label: "Ouvrir le cœur améthyste", cost: { wood: 1, fish: 2 } }] },
          N2: { code: "AMÉT", title: "Cœur améthyste", vp: 2, action: { label: "Récolte cristalline", gain: { stone: 2 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], "N1.1": [210, 42], "N1.2": [210, 128], N2: [380, 85] },
          edges: [["N0","N1.1","2🍄"],["N0","N1.2","2🫧"],["N1.1","N2","2🍄1🫧"],["N1.2","N2","1🍄2🫧"]]
        }
      },
      marche: {
        name: "Astro-Snacks", icon: "🍿", group: "comm", start: "N0",
        nodes: {
          N0: { code: "STAN", title: "Chariot cosmique", vp: 0, action: { label: "Troc de quartz", costOptions: [{ wood: 1 }, { fish: 1 }], gain: { stone: 1 } }, next: [{ to: "N1.1", label: "Ouvrir le kiosque aux spores", cost: { wood: 2 } }, { to: "N1.2", label: "Ouvrir le bar à plasma", cost: { fish: 2 } }] },
          "N1.1": { code: "KIOS", title: "Kiosque aux spores", vp: 0, action: { label: "Menu biolume", costOptions: [{ wood: 1 }], gain: { fish: 1, stone: 1 } }, next: [{ to: "N2", label: "Fonder la promenade étoilée", cost: { wood: 1, stone: 1 } }] },
          "N1.2": { code: "BARP", title: "Bar à plasma", vp: 0, action: { label: "Menu pétillant", costOptions: [{ fish: 1 }], gain: { wood: 1, stone: 1 } }, next: [{ to: "N2", label: "Fonder la promenade étoilée", cost: { stone: 1, fish: 1 } }] },
          N2: { code: "PROM", title: "Promenade étoilée", vp: 0, action: { label: "Festival gourmand", costOptions: [{ wood: 1 }, { fish: 1 }, { stone: 1 }], gain: { wood: 1, fish: 1, stone: 1 } }, next: [] }
        },
        layout: {
          w: 450, h: 170,
          pos: { N0: [54, 85], "N1.1": [215, 42], "N1.2": [215, 128], N2: [386, 85] },
          edges: [["N0","N1.1","2🍄"],["N0","N1.2","2🫧"],["N1.1","N2","1🍄1💎"],["N1.2","N2","1💎1🫧"]]
        }
      },
      commerce: {
        name: "Arcade Jetons", icon: "🪙", group: "comm", start: "N0",
        nodes: {
          N0: { code: "GUIC", title: "Borne de tickets", vp: 0, action: { label: "Pack duo", costOptions: [{ fish: 2 }, { wood: 2 }], gain: { wood: 1, fish: 1 } }, next: [{ to: "N1.1", label: "Ouvrir le guichet Bio-Spores", cost: { fish: 1 } }, { to: "N1.2", label: "Ouvrir le guichet Plasma", cost: { wood: 1 } }] },
          "N1.1": { code: "SPOR", title: "Guichet Bio-Spores", vp: 0, action: { label: "Lot de spores", costOptions: [{ fish: 2 }, { stone: 2 }], gain: { wood: 3 } }, next: [{ to: "N2", label: "Ouvrir le guichet Astro-Quartz", cost: { wood: 1, fish: 1 } }] },
          "N1.2": { code: "PLAS", title: "Guichet Plasma", vp: 0, action: { label: "Lot de plasma", costOptions: [{ wood: 2 }, { stone: 2 }], gain: { fish: 3 } }, next: [{ to: "N2", label: "Ouvrir le guichet Astro-Quartz", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "QUAR", title: "Guichet Astro-Quartz", vp: 0, action: { label: "Lot de quartz", costOptions: [{ wood: 2 }, { fish: 2 }], gain: { stone: 3 } }, next: [{ to: "N1.1", label: "Basculer vers Bio-Spores", cost: { stone: 1 }, loop: true }, { to: "N1.2", label: "Basculer vers Plasma", cost: { stone: 1 }, loop: true }] }
        },
        layout: {
          w: 450, h: 184,
          pos: { N0: [54, 92], "N1.1": [215, 46], "N1.2": [215, 138], N2: [386, 92] },
          edges: [["N0","N1.1","1🫧"],["N0","N1.2","1🍄"],["N1.1","N2","1🍄1🫧"],["N1.2","N2","1🍄1🫧"],["N2","N1.1","↺1💎",true],["N2","N1.2","↺1💎",true]]
        }
      },
      outils: {
        name: "Méca-Garage", icon: "🔧", group: "comm", start: "N0",
        nodes: {
          N0: { code: "BANC", title: "Boîte à boulons", vp: 0, action: null, next: [{ to: "N1", label: "Ouvrir la baie des robots", cost: { wood: 1, fish: 1 } }, { to: "N3", label: "Inaugurer le hall Méca-Fun", cost: { wood: 1, fish: 1, stone: 2 }, shortcut: true }] },
          N1: { code: "ROBO", title: "Baie des robots", vp: 0, action: { label: "Assemblage rapide", gain: { wood: 1, fish: 1 } }, next: [{ to: "N2", label: "Lancer la chaîne turbo", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "TURB", title: "Chaîne turbo", vp: 0, action: { label: "Livraison complète", gain: { wood: 1, fish: 1, stone: 1 } }, next: [{ to: "N3", label: "Achever le hall Méca-Fun", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "MÉCA", title: "Hall Méca-Fun", vp: 4, action: null, next: [] }
        },
        layout: {
          w: 460, h: 155,
          pos: { N0: [48, 86], N1: [176, 86], N2: [304, 86], N3: [414, 86] },
          edges: [["N0","N1","1🍄1🫧"],["N1","N2","1🍄1🫧1💎"],["N2","N3","2🍄2🫧2💎"],["N0","N3","1🍄1🫧2💎",false,true]]
        }
      },
      logement: {
        name: "Hôtel Alien", icon: "🛸", group: "monu", start: "N0",
        nodes: {
          N0: { code: "AIRE", title: "Aire d'atterrissage", vp: 0, action: null, next: [{ to: "N1", label: "Poser les pods cosy", cost: { wood: 1, fish: 1 } }] },
          N1: { code: "PODS", title: "Pods cosy", vp: 1, action: null, next: [{ to: "N2", label: "Ouvrir les bulles-suites", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "SUIT", title: "Bulles-suites", vp: 3, action: null, next: [{ to: "N3", label: "Ouvrir le resort galactique", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "RESO", title: "Resort galactique", vp: 6, action: null, next: [] }
        },
        layout: {
          w: 460, h: 120,
          pos: { N0: [48, 60], N1: [176, 60], N2: [304, 60], N3: [414, 60] },
          edges: [["N0","N1","1🍄1🫧"],["N1","N2","1🍄1🫧1💎"],["N2","N3","2🍄2🫧2💎"]]
        }
      },
      temple: {
        name: "Merveille", icon: "🎡", group: "monu", start: "N0",
        nodes: {
          N0: { code: "SOCL", title: "Dalle de lancement", vp: 0, action: null, next: [{ to: "N1", label: "Monter le prototype", cost: { wood: 1, fish: 1, stone: 2 } }] },
          N1: { code: "PROT", title: "Prototype lumineux", vp: 3, action: null, next: [{ to: "N2", label: "Allumer les néons géants", cost: { wood: 1, fish: 2, stone: 3 } }] },
          N2: { code: "NÉON", title: "Attraction vedette", vp: 6, action: null, next: [{ to: "N3", label: "Ouvrir l'icône de K-42", cost: { wood: 3, fish: 3, stone: 4 } }] },
          N3: { code: "ICÔN", title: "Icône de K-42", vp: 10, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0","N1","1🍄1🫧2💎"],["N1","N2","1🍄2🫧3💎"],["N2","N3","3🍄3🫧4💎"]]
        }
      }
    },
      EXTRA_DEFS: {
      // --- 7 VIP / MASCOTTES ---
      char_ancien: {
        name: "Directeur Blop", icon: "👽", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En visite", vp: 0, action: null, next: [{ to: "N1", label: "Inviter Directeur Blop (+1★ · stock 5 lots)", cost: { wood: 2, fish: 2 } }] },
          N1: { code: "DIRE", title: "Direction (stock : 5 lots · +1★)", vp: 1, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🍄2🫧"]]
        }
      },
      char_eclaireur: {
        name: "Pilote Éclaireur", icon: "🚀", group: "perso", start: "N0",
        nodes: {
          N0: {
            code: "ATTE", title: "En orbite (−4★ · +2 au choix / manche)", vp: 0, action: null,
            next: [{ to: "N1", label: "Engager Pilote Éclaireur (−4★ · +2 au choix / manche)", cost: {} }]
          },
          N1: {
            code: "ORBI", title: "Navette express (−4★)", vp: -4,
            action: { label: "Livraison spatiale", gainOptions: [{ wood: 2 }, { fish: 2 }, { stone: 2 }] },
            next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "−4★ → +2/m"]]
        }
      },
      char_pretre: {
        name: "Star-DJ Cosmique", icon: "🎧", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En coulisses", vp: 0, action: null, next: [{ to: "N1", label: "Booker Star-DJ Cosmique (+5★)", cost: { stone: 5 } }] },
          N1: { code: "SHOW", title: "Concert laser (+5★)", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "5💎"]]
        }
      },
      char_marchande: {
        name: "Vendeuse de Peluches", icon: "🧸", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En coulisses", vp: 0, action: null, next: [{ to: "N1", label: "Engager la Vendeuse (+1★ / évo Snacks & Jetons)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N1: {
            code: "BOUT", title: "+1★ / évolution (Snacks & Jetons)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "marche" || c.type === "commerce").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "1🍄1🫧1💎"]]
        }
      },
      char_constructeur: {
        name: "Méca-Ingénieur", icon: "🤖", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En atelier", vp: 0, action: null, next: [{ to: "N1", label: "Recruter Méca-Ingénieur (−1 ressource / manche)", cost: { wood: 2, stone: 2 } }] },
          N1: { code: "MÉCA", title: "Réduction −1 ressource (1×/manche)", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🍄2💎"]]
        }
      },
      char_chef: {
        name: "Concierge Galactique", icon: "🛎️", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "À l'accueil", vp: 0, action: null, next: [{ to: "N1", label: "Recruter le Concierge (+1★ / évo Hôtels)", cost: { fish: 2, stone: 2 } }] },
          N1: {
            code: "VIP!", title: "+1★ / évolution (Hôtels Aliens)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "logement").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🫧2💎"]]
        }
      },
      char_pillard: {
        name: "Contrebandier Spatial", icon: "🕶️", group: "perso", start: "N0",
        nodes: {
          N0: {
            code: "ATTE", title: "En transit (−6★ · +1🍄 1🫧 1💎 / manche)", vp: 0, action: null,
            next: [{ to: "N1", label: "Embaucher le Contrebandier (−6★ · +1🍄 1🫧 1💎 / manche)", cost: {} }]
          },
          N1: {
            code: "CARG", title: "Colis secret (−6★)", vp: -6,
            action: { label: "Ouvrir la soute", gain: { wood: 1, fish: 1, stone: 1 } },
            next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "−6★ → +3/m"]]
        }
      },

      // --- 2 MODULES DE SOUTIEN ---
      sup_reconstruire: {
        name: "Téléporteur de File", icon: "🌀", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "Hors ligne", vp: 0, action: null, next: [{ to: "N1", label: "Activer le Téléporteur (1 carte → #1 en début de manche)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N1: { code: "TELE", title: "Début de manche : 1 carte → #1", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "1🍄1🫧1💎"]]
        }
      },
      sup_stockage: {
        name: "Silo Orbital", icon: "🛰️", group: "soutien", start: "N0",
        nodes: {
          N0: {
            code: "SILO", title: "Module orbital", vp: 0, action: null,
            next: [
              { to: "N1.1", label: "Ouvrir la soute Astro-Quartz (+4💎 · 1×/partie)", cost: { wood: 1, fish: 1, stone: 1 } },
              { to: "N1.2", label: "Ouvrir la soute mixte (+2🍄 2🫧 / manche)", cost: { wood: 2, fish: 2, stone: 2 } }
            ]
          },
          "N1.1": { code: "QUAR", title: "Soute Quartz (1×/partie)", vp: 0, action: { label: "Larguer le quartz", gain: { stone: 4 }, oncePerGame: true }, next: [] },
          "N1.2": { code: "MIXT", title: "Soute mixte (+2🍄 2🫧)", vp: 0, action: { label: "Larguer la cargaison", gain: { wood: 2, fish: 2 } }, next: [] }
        },
        layout: {
          w: 380, h: 164,
          pos: { N0: [70, 82], "N1.1": [280, 40], "N1.2": [280, 124] },
          edges: [["N0", "N1.1", "1🍄1🫧1💎"], ["N0", "N1.2", "2🍄2🫧2💎"]]
        }
      },

            sup_envoi: {
        name: "Navette d'Envoi", icon: "🛸", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "HORS", title: "1💎 chacun + 1 Merveille N1+ chacun", vp: 0, action: null, next: [
            { to: "N1", label: "Activer l'Envoi (1💎 chacun + 1 Merveille N1+ chacun)", cost: { stone: 1 }, coopSharedUnlock: true, condLabel: "1💎 + 1🎡 N1+ (×2)", condCheck: (g) => isCoopMode(g) && hasMonolitheN1(g) && !g.coop?.envoiSelfPaid }
          ] },
          N1: { code: "ENVO", title: "Envoi libre · Donner ou demander à tout moment", vp: 0, action: null, next: [] }
        },
        layout: { w: 380, h: 120, pos: { N0: [80, 60], N1: [300, 60] }, edges: [["N0", "N1", "1💎+🎡N1 (×2)"]] }
      },

      // --- 3 INCIDENTS DU PARC (STADES NOMMÉS) ---
      cat_famine: {
        name: "Rupture de Snacks", icon: "🥤", group: "cat", start: "N0",
        nodes: {
          N0: { code: "VIDE", title: "Stands vides", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Rationnement", cost: { wood: 1, fish: 2, stone: 1 } }] },
          N1: { code: "RATI", title: "Rationnement", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Livraisons", cost: { wood: 2, fish: 3, stone: 1 } }] },
          N2: { code: "LIVR", title: "Livraisons", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Buffet Infini", cost: { wood: 3, fish: 4, stone: 2 } }] },
          N3: { code: "BUFF", title: "Buffet Infini ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "1🍄2🫧1💎"], ["N1", "N2", "2🍄3🫧1💎"], ["N2", "N3", "3🍄4🫧2💎"]]
        }
      },
      cat_eruption: {
        name: "Pluie de Météores", icon: "☄️", group: "cat", start: "N0",
        nodes: {
          N0: { code: "ALER", title: "Alerte radar", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Boucliers", cost: { wood: 1, fish: 2, stone: 2 } }] },
          N1: { code: "BOUC", title: "Boucliers", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Dôme Plasma", cost: { wood: 2, fish: 2, stone: 3 } }] },
          N2: { code: "DÔME", title: "Dôme Plasma", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Ciel Calme", cost: { wood: 3, fish: 2, stone: 4 } }] },
          N3: { code: "CALM", title: "Ciel Calme ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "1🍄2🫧2💎"], ["N1", "N2", "2🍄2🫧3💎"], ["N2", "N3", "3🍄2🫧4💎"]]
        }
      },
      cat_ouragan: {
        name: "Tempête Solaire", icon: "🌞", group: "cat", start: "N0",
        nodes: {
          N0: { code: "PARA", title: "Parasites", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Paratonnerres", cost: { wood: 3, fish: 1, stone: 2 } }] },
          N1: { code: "TONN", title: "Paratonnerres", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Cage Magnétique", cost: { wood: 4, fish: 2, stone: 2 } }] },
          N2: { code: "CAGE", title: "Cage Magnétique", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Aurore Douce", cost: { wood: 5, fish: 2, stone: 2 } }] },
          N3: { code: "AURO", title: "Aurore Douce ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "3🍄1🫧2💎"], ["N1", "N2", "4🍄2🫧2💎"], ["N2", "N3", "5🍄2🫧2💎"]]
        }
      },

      // --- 9 TROPHÉES DE CAMPAGNE (DÉMARRENT À N1) ---
      camp_statue: {
        name: "Statue Mascotte d'Or", icon: "🏆", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SOCL", title: "Socle", vp: 0, action: null, next: [{ to: "N2", label: "Ériger la mascotte (+1★ · +1 au choix)", cost: { wood: 1, fish: 1 } }] },
          N2: {
            code: "DORÉ", title: "Mascotte dorée", vp: 1,
            action: { label: "Bonus au choix", gainOptions: [{ fish: 1 }, { wood: 1 }, { stone: 1 }] },
            next: [{ to: "N3", label: "Illuminer la mascotte (+2 au choix)", cost: { wood: 1, fish: 1, stone: 1 } }]
          },
          N3: {
            code: "STAR", title: "Mascotte stellaire", vp: 1,
            action: { label: "Grand bonus au choix", gainOptions: [{ fish: 2 }, { wood: 2 }, { stone: 2 }] },
            next: []
          }
        },
        layout: {
          w: 420, h: 120,
          pos: { N1: [66, 60], N2: [210, 60], N3: [354, 60] },
          edges: [["N1", "N2", "1🍄1🫧"], ["N2", "N3", "1🍄1🫧1💎"]]
        }
      },
      camp_coeur: {
        name: "Cœur de Quartz", icon: "💜", group: "camp", start: "N1",
        nodes: {
          N1: { code: "CHAU", title: "Cœur vibrant", vp: 0, action: { label: "Générer du quartz", gain: { stone: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_esprit: {
        name: "Label 5 Étoiles", icon: "✨", group: "camp", start: "N1",
        nodes: {
          N1: {
            code: "AUDI", title: "Inspection", vp: 0, action: null,
            next: [{
              to: "N2", label: "Obtenir la Mention (2 Hôtels N3)", cost: {},
              condLabel: "2 Hôtels N3",
              condCheck: (g) => g.cards.filter(c => c.type === "logement").every(c => nodeLevel(c.node) >= 3)
            }]
          },
          N2: { code: "MENT", title: "Mention", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre le Prestige (+5★)", cost: { wood: 3, fish: 3, stone: 3 } }] },
          N3: { code: "PRÉS", title: "Prestige (+5★)", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 440, h: 120,
          pos: { N1: [64, 60], N2: [218, 60], N3: [374, 60] },
          edges: [["N1", "N2", "2 Hôtels N3"], ["N2", "N3", "3🍄3🫧3💎"]]
        }
      },
      camp_conque: {
        name: "Corne de Parade", icon: "📣", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SOCL", title: "Socle", vp: 0, action: null, next: [{ to: "N2", label: "Lancer Fanfare (+1★)", cost: { wood: 1, fish: 1 } }] },
          N2: {
            code: "FANF", title: "Fanfare", vp: 1,
            action: { label: "Échange plasma", costOptions: [{ stone: 3 }], gain: { wood: 2, fish: 2 } },
            next: [{ to: "N3", label: "Basculer vers Grande Parade", cost: {}, loop: true }]
          },
          N3: {
            code: "PARA", title: "Grande Parade", vp: 1,
            action: { label: "Échange quartz", costOptions: [{ wood: 2, fish: 1 }], gain: { stone: 4 } },
            next: [{ to: "N2", label: "Basculer vers Fanfare", cost: {}, loop: true }]
          }
        },
        layout: {
          w: 440, h: 150,
          pos: { N1: [64, 80], N2: [220, 80], N3: [374, 80] },
          edges: [["N1", "N2", "1🍄1🫧"], ["N2", "N3", "↺ Gratuit", true], ["N3", "N2", "↺ Gratuit", true]]
        }
      },
      camp_dent: {
        name: "Dent de Kraken Spatial", icon: "🐙", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉVEI", title: "Passif : 1 Zone Plasma démarre en N1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_hache: {
        name: "Clé Turbo", icon: "🔑", group: "camp", start: "N1",
        nodes: {
          N1: { code: "TURB", title: "Passif : 1 Jardin Biolume démarre en N1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_vision: {
        name: "Radar Cosmique", icon: "📡", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SCAN", title: "Passif : choix de l'attraction #1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_monument: {
        name: "Arche de Bienvenue", icon: "🌈", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ARCH", title: "Arche allumée (1×/partie)", vp: 0, action: { label: "Lancer la fête", gain: { wood: 1, fish: 1, stone: 1 }, oncePerGame: true }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_baton: {
        name: "Gyroscope Parfait", icon: "🪐", group: "camp", start: "N1",
        nodes: {
          N1: { code: "GYRO", title: "Gyroscope actif (+1🍄 1🫧)", vp: 0, action: { label: "Activer l'orbite", gain: { wood: 1, fish: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      }
    },
      DECK_SPEC: [
      ["peche", 3], ["foret", 3], ["carriere", 3],
      ["marche", 1], ["commerce", 1], ["outils", 1],
      ["logement", 2], ["temple", 2]
    ],
      PERSO_TYPES: ["char_ancien", "char_eclaireur", "char_pretre", "char_marchande", "char_constructeur", "char_chef", "char_pillard"],
      CAT_TYPES: ["cat_famine", "cat_eruption", "cat_ouragan"],
      CAMP_META: [
      {
        type: "camp_statue",
        unlockVp: 30,
        unlockDesc: "30★ en une partie",
        rewardDesc: "Carte bonus : +1 ou +2 ressource au choix (+1★)",
        lore: "Coulée dans le laiton orbital par les premiers forains de l'astéroïde, cette mascotte veille sur les files d'attente sans fin.",
        objectiveFull: "Terminez la manche 8 avec au moins 30★ au total (toutes attractions et bonus compris).",
        rewardFull: "Débloque Statue Mascotte d'Or (N1) : évoluez-la en N2 (+1★, produit +1 ressource au choix) puis en N3 (produit +2 ressources au choix)."
      },
      {
        type: "camp_coeur",
        unlockVp: 25,
        unlockStones: 9,
        unlockDesc: "9💎 et 25★",
        rewardDesc: "Carte bonus : produit +1💎",
        lore: "Au fond de la carrière lumineuse vibre une géode aux reflets néon. Elle s'ouvre pour les parcs qui font pleuvoir le quartz.",
        objectiveFull: "Récoltez au moins 9 Quartz (💎) cumulés pendant la partie (récoltes et bonus instantanés) et terminez avec au moins 25★.",
        rewardFull: "Débloque Cœur de Quartz (N1) : génère directement +1💎 à chaque activation."
      },
      {
        type: "camp_esprit",
        unlockVp: 30,
        unlockDesc: "30★ sans évoluer de Merveille",
        rewardDesc: "Carte bonus : jusqu'à +5★ (avec 2 Hôtels N3)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "temple").every(c => c.node === "N0"),
        lore: "Le jury galactique adore les parcs chaleureux où l'accueil prime sur le tape-à-l'œil des grandes Merveilles.",
        objectiveFull: "Terminez la manche 8 avec au moins 30★ sans jamais faire évoluer aucune des 2 Merveilles (elles doivent rester en N0 toute la partie).",
        rewardFull: "Débloque Label 5 Étoiles (N1) : avec vos 2 Hôtels en N3, passez en N2 puis N3 (3🍄 3🫧 3💎) pour décrocher +5★."
      },
      {
        type: "camp_conque",
        unlockVp: 32,
        unlockDesc: "Snacks & Jetons N2 et 32★",
        rewardDesc: "Carte bonus : échanges 💎 ↔ 🍄🫧 (+1★)",
        unlockCheck: (g, v) => v >= 32 && g.cards.filter(c => c.type === "marche" || c.type === "commerce").every(c => c.node === "N2"),
        lore: "Son appel retentit sur tout le boulevard stellaire et lance la grande parade dès que les stands tournent à plein régime.",
        objectiveFull: "Amenez Snacks et Jetons au niveau N2 et terminez la partie avec au moins 32★.",
        rewardFull: "Débloque Corne de Parade : en N2 (+1★), elle bascule gratuitement entre Fanfare (−3💎 → +2🍄 2🫧) et Grande Parade (−2🍄 1🫧 → +4💎)."
      },
      {
        type: "camp_dent",
        unlockVp: 30,
        unlockDesc: "3 Zones Plasma N2 et 30★",
        rewardDesc: "Passif : 1 Zone Plasma démarre en N1",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "peche").every(c => c.node === "N2"),
        lore: "Un trophée rapporté de la nébuleuse voisine : sa lueur électrique charge les bassins dès l'ouverture des portes.",
        objectiveFull: "Amenez les 3 Zones Plasma au niveau N2 et terminez la partie avec au moins 30★.",
        rewardFull: "Effet passif permanent : lorsque Dent de Kraken Spatial est sélectionnée dans le paquet, 1 Zone Plasma démarre automatiquement en N1."
      },
      {
        type: "camp_hache",
        unlockVp: 34,
        unlockDesc: "3 Jardins Biolume N2+ et 34★",
        rewardDesc: "Passif : 1 Jardin Biolume démarre en N1",
        unlockCheck: (g, v) => v >= 34 && g.cards.filter(c => c.type === "foret").every(c => nodeLevel(c.node) >= 2),
        lore: "La clé fétiche du chef jardinier : elle réveille les serres bioluminescentes au premier tour de manivelle.",
        objectiveFull: "Faites évoluer les 3 Jardins Biolume au niveau N2+ et terminez la partie avec au moins 34★.",
        rewardFull: "Effet passif permanent : lorsque Clé Turbo est sélectionnée dans le paquet, 1 Jardin Biolume démarre automatiquement en N1."
      },
      {
        type: "camp_vision",
        unlockVp: 40,
        unlockDesc: "40★ en une partie",
        rewardDesc: "Passif : choix de l'attraction #1",
        lore: "Braqué sur les flux de visiteurs de toute la ceinture, ce radar indique exactement par quelle attraction ouvrir la journée.",
        objectiveFull: "Terminez la manche 8 avec un score exceptionnel d'au moins 40★.",
        rewardFull: "Effet passif permanent : lorsque Radar Cosmique est sélectionnée, vous choisissez librement l'attraction #1 au sommet du paquet de départ."
      },
      {
        type: "camp_monument",
        unlockVp: 30,
        unlockDesc: "2 Merveilles N3 et 30★",
        rewardDesc: "Carte bonus : +1🍄 1🫧 1💎 (1×/partie)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "temple").every(c => nodeLevel(c.node) >= 3),
        lore: "Quand les deux plus grandes Merveilles brillent de mille feux, un arc holographique embrase l'entrée du parc.",
        objectiveFull: "Portez les 2 Merveilles au niveau N3 et terminez la partie avec au moins 30★.",
        rewardFull: "Débloque Arche de Bienvenue (N1) : action unique (1×/partie) qui déclenche un bonus de +1🍄 1🫧 1💎."
      },
      {
        type: "camp_baton",
        unlockVp: 0,
        unlockDesc: "Les 16 attractions de base à N2+",
        rewardDesc: "Carte bonus : produit +1🍄 1🫧",
        unlockCheck: (g) => g.cards.filter(c => ["prod", "comm", "monu"].includes(c.group)).every(c => nodeLevel(c.node) >= 2),
        lore: "L'astéroïde ne dévie pas d'un millimètre lorsque chaque secteur tourne en parfaite harmonie.",
        objectiveFull: "Aucun seuil d'étoiles requis : faites évoluer les 16 attractions de base au niveau N2 ou supérieur.",
        rewardFull: "Débloque Gyroscope Parfait (N1) : produit +1🍄 1🫧 à chaque activation."
      }
    ],
      BIOME_TINTS: {
      light: {
        peche: "#cffafe", foret: "#d1fae5", carriere: "#f3e8ff",
        marche: "#fce7f3", commerce: "#dbeafe", outils: "#ccfbf1",
        logement: "#fef3c7", temple: "#ffedd5",
        perso: "#fce7f3", soutien: "#cffafe", cat: "#ffedd5", camp: "#fef9c3"
      },
      dark: {
        peche: "#0c3547", foret: "#0b352c", carriere: "#2a1847",
        marche: "#3b1736", commerce: "#142654", outils: "#103538",
        logement: "#362a14", temple: "#3b1f2e",
        perso: "#3d1532", soutien: "#0e3142", cat: "#3b2112", camp: "#352c11"
      }
    },
      BASE_LAYOUTS: {
      portrait: {
        "foret-1": [216, 148], "temple-1": [388, 148], "logement-2": [560, 148],
        "peche-1": [130, 224.5], "marche-1": [302, 224.5], "logement-1": [474, 224.5], "foret-2": [646, 224.5],
        "peche-2": [216, 301], "commerce-1": [388, 301], "foret-3": [560, 301],
        "peche-3": [130, 377.5], "outils-1": [302, 377.5], "carriere-1": [474, 377.5], "temple-2": [646, 377.5],
        "carriere-2": [302, 454], "carriere-3": [474, 454]
      },
      landscape: {
        "foret-1": [234, 140], "temple-1": [406, 140], "logement-1": [578, 140], "foret-2": [750, 140],
        "peche-1": [148, 216.5], "marche-1": [320, 216.5], "commerce-1": [492, 216.5], "outils-1": [664, 216.5], "logement-2": [836, 216.5],
        "peche-2": [234, 293], "foret-3": [406, 293], "carriere-1": [578, 293], "temple-2": [750, 293],
        "peche-3": [320, 369.5], "carriere-2": [492, 369.5], "carriere-3": [664, 369.5]
      }
    },
      CRATER_CORE_POS: null
    },

    island: {
      id: "island",
      versionId: "original-island",
      label: "Original Island",
      shortLabel: "Original Island",
      subtitle: "Archipel · Lagune 3D",
      badge: "Island",
      docTitle: "Main Alien V6 · Original Island",
      brandTitle: "Original Island",
      brandSub: "Lagune 3D",
      icon: "island",
      hasCinematics: false,
      maxSpriteTier: 4,
      tileAssetMode: "v3",
      storageKeys: {
        saves: "sssa_campaign_saves_v1",
        discovery: "sssa_v3_discovery",
        quality: "sssa_v3_sprite_quality"
      },
      roles: {
        templeType: "temple",
        templeName: "Temple",
        templePlural: "Temples",
        charsLabel: "Personnages",
        stockCapChar: "char_ancien",
        catDiscountChar: "char_constructeur",
        campVisionType: "camp_vision",
        campStartBonuses: { camp_dent: "peche", camp_hache: "foret" },
        mapBaseMaxY: { portrait: 454, landscape: 369.5 }
      },
      ACCENTS: {
      peche: "#0284c7",
      foret: "#15803d",
      carriere: "#64748b",
      marche: "#d97706",
      commerce: "#2563eb",
      outils: "#475569",
      logement: "#ea580c",
      temple: "#7c3aed",
      // Extra card groups
      perso: "#e11d48",
      soutien: "#0891b2",
      cat: "#dc2626",
      camp: "#ca8a04"
    },
      IC: { wood: "🪵", fish: "🐟", stone: "🪨" },
      RES_NAMES: {
      wood:  { name: "Bois",    short: "Bois" },
      fish:  { name: "Poisson", short: "Poisson" },
      stone: { name: "Pierre",  short: "Pierre" },
      star:  { name: "Étoiles", short: "Étoiles" }
    },
      CARD_VARIANTS: {
      "peche-1":    { name: "Crique aux Filets",       shortName: "Crique" },
      "peche-2":    { name: "Récif de Corail",         shortName: "Corail" },
      "peche-3":    { name: "Lagune aux Nasses",       shortName: "Lagune" },
      "foret-1":    { name: "Palmeraie Côtière",       shortName: "Palmeraie" },
      "foret-2":    { name: "Bambouseraie",            shortName: "Bambous" },
      "foret-3":    { name: "Forêt de Mangroves",      shortName: "Mangroves" },
      "carriere-1": { name: "Falaise de Basalte",      shortName: "Basalte" },
      "carriere-2": { name: "Carrière de Calcaire",    shortName: "Calcaire" },
      "carriere-3": { name: "Gouffre d'Obsidienne",    shortName: "Obsidienne" },
      "marche-1":   { name: "Halle du Port",           shortName: "Halle" },
      "commerce-1": { name: "Comptoir des Épices",     shortName: "Comptoir" },
      "outils-1":   { name: "Atelier du Charpentier",  shortName: "Atelier" },
      "logement-1": { name: "Village de Paillotes",    shortName: "Paillotes" },
      "logement-2": { name: "Hameau sur Pilotis",      shortName: "Pilotis" },
      "temple-1":   { name: "Sanctuaire de la Lagune", shortName: "Sanctuaire" },
      "temple-2":   { name: "Ziggourat Solaire",       shortName: "Ziggourat" }
    },
      DEFS: {
      peche: {
        name: "Pêche", icon: "🐟", group: "prod", start: "N0",
        nodes: {
          N0: { code: "BERG", title: "Berge aux filets", vp: 0, action: { label: "Lancer le filet", gain: { fish: 1 } }, next: [{ to: "N1.1", label: "Construire les nasses", cost: { fish: 1 } }, { to: "N1.2", label: "Ouvrir la lagune boisée", cost: { fish: 1 } }] },
          "N1.1": { code: "NASS", title: "Récif à nasses", vp: 0, action: { label: "Relever les nasses", gain: { fish: 2 } }, next: [{ to: "N2", label: "Armer la flottille côtière", cost: { wood: 1, fish: 1 } }] },
          "N1.2": { code: "LAGU", title: "Lagune boisée", vp: 0, action: { label: "Pêcher & glaner", gain: { fish: 1, wood: 1 } }, next: [{ to: "N2", label: "Armer la flottille côtière", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "FLOT", title: "Flottille côtière", vp: 0, action: { label: "Grande marée", gain: { wood: 1, fish: 2 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], "N1.1": [210, 42], "N1.2": [210, 128], N2: [380, 85] },
          edges: [["N0","N1.1","1🐟"],["N0","N1.2","1🐟"],["N1.1","N2","1🪵1🐟"],["N1.2","N2","1🪵1🐟"]]
        }
      },
      foret: {
        name: "Forêt", icon: "🪵", group: "prod", start: "N0",
        nodes: {
          N0: { code: "CLAI", title: "Clairière sauvage", vp: 0, action: { label: "Ramasser le bois", gain: { wood: 1 } }, next: [{ to: "N1", label: "Installer la scierie", cost: { wood: 1, fish: 1 } }] },
          N1: { code: "SCIE", title: "Scierie rustique", vp: 1, action: { label: "Débiter des troncs", gain: { wood: 1 } }, next: [{ to: "N2", label: "Bâtir la charpenterie", cost: { wood: 1, stone: 1 } }] },
          N2: { code: "CHAR", title: "Charpenterie", vp: 2, action: { label: "Coupe du domaine", gain: { wood: 2 } }, next: [{ to: "N3", label: "Consacrer le bosquet sacré", cost: { wood: 2, stone: 2 } }] },
          N3: { code: "BOSQ", title: "Bosquet sacré", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 460, h: 120,
          pos: { N0: [48, 60], N1: [176, 60], N2: [304, 60], N3: [414, 60] },
          edges: [["N0","N1","1🪵1🐟"],["N1","N2","1🪵1🪨"],["N2","N3","2🪵2🪨"]]
        }
      },
      carriere: {
        name: "Carrière", icon: "🪨", group: "prod", start: "N0",
        nodes: {
          N0: { code: "ROCH", title: "Affleurement brut", vp: 0, action: null, next: [{ to: "N1.1", label: "Étayer la galerie", cost: { wood: 2 } }, { to: "N1.2", label: "Monter le camp des tailleurs", cost: { fish: 2 } }] },
          "N1.1": { code: "GALE", title: "Galerie étayée", vp: 0, action: { label: "Tailler un bloc", gain: { stone: 1 } }, next: [{ to: "N2", label: "Ouvrir la grande carrière", cost: { wood: 2, fish: 1 } }] },
          "N1.2": { code: "CAMP", title: "Camp des tailleurs", vp: 0, action: { label: "Extraire un bloc", gain: { stone: 1 } }, next: [{ to: "N2", label: "Ouvrir la grande carrière", cost: { wood: 1, fish: 2 } }] },
          N2: { code: "CARR", title: "Grande carrière", vp: 2, action: { label: "Blocs de taille", gain: { stone: 2 } }, next: [] }
        },
        layout: {
          w: 440, h: 170,
          pos: { N0: [54, 85], "N1.1": [210, 42], "N1.2": [210, 128], N2: [380, 85] },
          edges: [["N0","N1.1","2🪵"],["N0","N1.2","2🐟"],["N1.1","N2","2🪵1🐟"],["N1.2","N2","1🪵2🐟"]]
        }
      },
      marche: {
        name: "Marché", icon: "⚖️", group: "comm", start: "N0",
        nodes: {
          N0: { code: "ÉTAL", title: "Étal du port", vp: 0, action: { label: "Échange de pierre", costOptions: [{ wood: 1 }, { fish: 1 }], gain: { stone: 1 } }, next: [{ to: "N1.1", label: "Ouvrir la halle au bois", cost: { wood: 2 } }, { to: "N1.2", label: "Ouvrir la criée marine", cost: { fish: 2 } }] },
          "N1.1": { code: "HALL", title: "Halle au bois", vp: 0, action: { label: "Échange forestier", costOptions: [{ wood: 1 }], gain: { fish: 1, stone: 1 } }, next: [{ to: "N2", label: "Fonder le grand bazar", cost: { wood: 1, stone: 1 } }] },
          "N1.2": { code: "CRIÉ", title: "Criée marine", vp: 0, action: { label: "Échange côtier", costOptions: [{ fish: 1 }], gain: { wood: 1, stone: 1 } }, next: [{ to: "N2", label: "Fonder le grand bazar", cost: { stone: 1, fish: 1 } }] },
          N2: { code: "BAZA", title: "Grand bazar", vp: 0, action: { label: "Caravane abondante", costOptions: [{ wood: 1 }, { fish: 1 }, { stone: 1 }], gain: { wood: 1, fish: 1, stone: 1 } }, next: [] }
        },
        layout: {
          w: 450, h: 170,
          pos: { N0: [54, 85], "N1.1": [215, 42], "N1.2": [215, 128], N2: [386, 85] },
          edges: [["N0","N1.1","2🪵"],["N0","N1.2","2🐟"],["N1.1","N2","1🪵1🪨"],["N1.2","N2","1🪨1🐟"]]
        }
      },
      commerce: {
        name: "Commerce", icon: "🏪", group: "comm", start: "N0",
        nodes: {
          N0: { code: "COMP", title: "Comptoir côtier", vp: 0, action: { label: "Panier mixte", costOptions: [{ fish: 2 }, { wood: 2 }], gain: { wood: 1, fish: 1 } }, next: [{ to: "N1.1", label: "Ouvrir la bourse du bois", cost: { fish: 1 } }, { to: "N1.2", label: "Ouvrir la bourse du poisson", cost: { wood: 1 } }] },
          "N1.1": { code: "BOIS", title: "Bourse du bois", vp: 0, action: { label: "Cargaison de bois", costOptions: [{ fish: 2 }, { stone: 2 }], gain: { wood: 3 } }, next: [{ to: "N2", label: "Ouvrir la bourse de pierre", cost: { wood: 1, fish: 1 } }] },
          "N1.2": { code: "POIS", title: "Bourse du poisson", vp: 0, action: { label: "Cargaison marine", costOptions: [{ wood: 2 }, { stone: 2 }], gain: { fish: 3 } }, next: [{ to: "N2", label: "Ouvrir la bourse de pierre", cost: { wood: 1, fish: 1 } }] },
          N2: { code: "PIER", title: "Bourse de pierre", vp: 0, action: { label: "Cargaison de pierre", costOptions: [{ wood: 2 }, { fish: 2 }], gain: { stone: 3 } }, next: [{ to: "N1.1", label: "Basculer vers Bourse du bois", cost: { stone: 1 }, loop: true }, { to: "N1.2", label: "Basculer vers Bourse du poisson", cost: { stone: 1 }, loop: true }] }
        },
        layout: {
          w: 450, h: 184,
          pos: { N0: [54, 92], "N1.1": [215, 46], "N1.2": [215, 138], N2: [386, 92] },
          edges: [["N0","N1.1","1🐟"],["N0","N1.2","1🪵"],["N1.1","N2","1🪵1🐟"],["N1.2","N2","1🪵1🐟"],["N2","N1.1","↺1🪨",true],["N2","N1.2","↺1🪨",true]]
        }
      },
      outils: {
        name: "Outils", icon: "🛠️", group: "comm", start: "N0",
        nodes: {
          N0: { code: "ÉTAB", title: "Établi de fortune", vp: 0, action: null, next: [{ to: "N1", label: "Équiper l'atelier artisanal", cost: { wood: 1, fish: 1 } }, { to: "N3", label: "Fonder directement la guilde", cost: { wood: 1, fish: 1, stone: 2 }, shortcut: true }] },
          N1: { code: "ATEL", title: "Atelier artisanal", vp: 0, action: { label: "Travail du bois", gain: { wood: 1, fish: 1 } }, next: [{ to: "N2", label: "Ouvrir la fonderie du cap", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "FOND", title: "Fonderie du cap", vp: 0, action: { label: "Commande complète", gain: { wood: 1, fish: 1, stone: 1 } }, next: [{ to: "N3", label: "Achever la guilde des maîtres", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "GUIL", title: "Guilde des maîtres", vp: 4, action: null, next: [] }
        },
        layout: {
          w: 460, h: 155,
          pos: { N0: [48, 86], N1: [176, 86], N2: [304, 86], N3: [414, 86] },
          edges: [["N0","N1","1🪵1🐟"],["N1","N2","1🪵1🐟1🪨"],["N2","N3","2🪵2🐟2🪨"],["N0","N3","1🪵1🐟2🪨",false,true]]
        }
      },
      logement: {
        name: "Logement", icon: "🏠", group: "monu", start: "N0",
        nodes: {
          N0: { code: "PARC", title: "Parcelle vierge", vp: 0, action: null, next: [{ to: "N1", label: "Dresser les huttes de palme", cost: { wood: 1, fish: 1 } }] },
          N1: { code: "HUTT", title: "Huttes de palme", vp: 1, action: null, next: [{ to: "N2", label: "Ériger le hameau fortifié", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N2: { code: "HAME", title: "Hameau fortifié", vp: 3, action: null, next: [{ to: "N3", label: "Fonder le grand village", cost: { wood: 2, fish: 2, stone: 2 } }] },
          N3: { code: "VILL", title: "Grand village", vp: 6, action: null, next: [] }
        },
        layout: {
          w: 460, h: 120,
          pos: { N0: [48, 60], N1: [176, 60], N2: [304, 60], N3: [414, 60] },
          edges: [["N0","N1","1🪵1🐟"],["N1","N2","1🪵1🐟1🪨"],["N2","N3","2🪵2🐟2🪨"]]
        }
      },
      temple: {
        name: "Temple", icon: "⛩️", group: "monu", start: "N0",
        nodes: {
          N0: { code: "AUTE", title: "Autel de pierre", vp: 0, action: null, next: [{ to: "N1", label: "Bâtir le sanctuaire ancien", cost: { wood: 1, fish: 1, stone: 2 } }] },
          N1: { code: "SANC", title: "Sanctuaire ancien", vp: 3, action: null, next: [{ to: "N2", label: "Élever le temple à colonnes", cost: { wood: 1, fish: 2, stone: 3 } }] },
          N2: { code: "TEMP", title: "Temple à colonnes", vp: 6, action: null, next: [{ to: "N3", label: "Achever la merveille de l'île", cost: { wood: 3, fish: 3, stone: 4 } }] },
          N3: { code: "MERV", title: "Merveille de l'île", vp: 10, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0","N1","1🪵1🐟2🪨"],["N1","N2","1🪵2🐟3🪨"],["N2","N3","3🪵3🐟4🪨"]]
        }
      }
    },
      EXTRA_DEFS: {
      // --- 7 PERSONNAGES ---
      char_ancien: {
        name: "L'Ancien", icon: "🧙", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Recruter L'Ancien (+1★ · stock 5 lots)", cost: { wood: 2, fish: 2 } }] },
          N1: { code: "CONS", title: "Conseil (stock : 5 lots · +1★)", vp: 1, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🪵2🐟"]]
        }
      },
      char_eclaireur: {
        name: "L'Éclaireur", icon: "🧭", group: "perso", start: "N0",
        nodes: {
          N0: {
            code: "ATTE", title: "En attente (−4★ · +2 au choix / manche)", vp: 0, action: null,
            next: [{ to: "N1", label: "Recruter L'Éclaireur (−4★ · +2 au choix / manche)", cost: {} }]
          },
          N1: {
            code: "EXPE", title: "Reconnaissance (−4★)", vp: -4,
            action: { label: "Collecte de l'éclaireur", gainOptions: [{ wood: 2 }, { fish: 2 }, { stone: 2 }] },
            next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "−4★ → +2/m"]]
        }
      },
      char_pretre: {
        name: "Le Prêtre", icon: "🙏", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Recruter Le Prêtre (+5★)", cost: { stone: 5 } }] },
          N1: { code: "BENE", title: "Bénédiction (+5★)", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "5🪨"]]
        }
      },
      char_marchande: {
        name: "La Marchande", icon: "🧺", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Recruter La Marchande (+1★ / évolution Marché & Commerce)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N1: {
            code: "GUIL", title: "+1★ / évolution (Marché & Commerce)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "marche" || c.type === "commerce").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "1🪵1🐟1🪨"]]
        }
      },
      char_constructeur: {
        name: "Le Constructeur", icon: "👷", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Recruter Le Constructeur (−1 ressource / manche)", cost: { wood: 2, stone: 2 } }] },
          N1: { code: "MAÎT", title: "Réduction −1 ressource (1×/manche)", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🪵2🪨"]]
        }
      },
      char_chef: {
        name: "Le Chef", icon: "👑", group: "perso", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Recruter Le Chef (+1★ / évolution Logement)", cost: { fish: 2, stone: 2 } }] },
          N1: {
            code: "AUTO", title: "+1★ / évolution (Logement)", vp: 0,
            calcVp: (g) => g.cards.filter(c => c.type === "logement").reduce((s, c) => s + nodeLevel(c.node), 0),
            action: null, next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "2🐟2🪨"]]
        }
      },
      char_pillard: {
        name: "Le Pillard", icon: "🏴‍☠️", group: "perso", start: "N0",
        nodes: {
          N0: {
            code: "ATTE", title: "En attente (−6★ · +1🪵 1🐟 1🪨 / manche)", vp: 0, action: null,
            next: [{ to: "N1", label: "Recruter Le Pillard (−6★ · +1🪵 1🐟 1🪨 / manche)", cost: {} }]
          },
          N1: {
            code: "BUTI", title: "Raid (−6★)", vp: -6,
            action: { label: "Butin du pillard", gain: { wood: 1, fish: 1, stone: 1 } },
            next: []
          }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "−6★ → +3/m"]]
        }
      },

      // --- 2 SOUTIENS ---
      sup_reconstruire: {
        name: "Reconstruire", icon: "🏗️", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "ATTE", title: "En attente", vp: 0, action: null, next: [{ to: "N1", label: "Activer Reconstruire (1 carte → #1 en début de manche)", cost: { wood: 1, fish: 1, stone: 1 } }] },
          N1: { code: "RECO", title: "Début de manche : 1 carte → #1", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 360, h: 120,
          pos: { N0: [80, 60], N1: [280, 60] },
          edges: [["N0", "N1", "1🪵1🐟1🪨"]]
        }
      },
      sup_stockage: {
        name: "Stockage", icon: "📦", group: "soutien", start: "N0",
        nodes: {
          N0: {
            code: "DÉPÔ", title: "Dépôt de secours", vp: 0, action: null,
            next: [
              { to: "N1.1", label: "Ouvrir la réserve de pierre (+4🪨 · 1×/partie)", cost: { wood: 1, fish: 1, stone: 1 } },
              { to: "N1.2", label: "Ouvrir la réserve mixte (+2🪵 2🐟 / manche)", cost: { wood: 2, fish: 2, stone: 2 } }
            ]
          },
          "N1.1": { code: "PIER", title: "Réserve de pierre (1×/partie)", vp: 0, action: { label: "Retirer la réserve de pierre", gain: { stone: 4 }, oncePerGame: true }, next: [] },
          "N1.2": { code: "MIXT", title: "Réserve mixte (+2🪵 2🐟)", vp: 0, action: { label: "Retirer la réserve mixte", gain: { wood: 2, fish: 2 } }, next: [] }
        },
        layout: {
          w: 380, h: 164,
          pos: { N0: [70, 82], "N1.1": [280, 40], "N1.2": [280, 124] },
          edges: [["N0", "N1.1", "1🪵1🐟1🪨"], ["N0", "N1.2", "2🪵2🐟2🪨"]]
        }
      },

            sup_envoi: {
        name: "Pirogue d'Envoi", icon: "🛶", group: "soutien", start: "N0",
        nodes: {
          N0: { code: "HORS", title: "1🪨 chacun + 1 Temple N1+ chacun", vp: 0, action: null, next: [
            { to: "N1", label: "Activer l'Envoi (1🪨 chacun + 1 Temple N1+ chacun)", cost: { stone: 1 }, coopSharedUnlock: true, condLabel: "1🪨 + 1⛩️ N1+ (×2)", condCheck: (g) => isCoopMode(g) && hasMonolitheN1(g) && !g.coop?.envoiSelfPaid }
          ] },
          N1: { code: "ENVO", title: "Envoi libre · Donner ou demander à tout moment", vp: 0, action: null, next: [] }
        },
        layout: { w: 380, h: 120, pos: { N0: [80, 60], N1: [300, 60] }, edges: [["N0", "N1", "1🪨+⛩️N1 (×2)"]] }
      },

      // --- 3 CATASTROPHES (STADES NOMMÉS) ---
      cat_famine: {
        name: "Famine", icon: "🌾", group: "cat", start: "N0",
        nodes: {
          N0: { code: "PÉNU", title: "Pénurie", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Rationnement", cost: { wood: 1, fish: 2, stone: 1 } }] },
          N1: { code: "RATI", title: "Rationnement", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Réserves", cost: { wood: 2, fish: 3, stone: 1 } }] },
          N2: { code: "RÉSE", title: "Réserves", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Abondance", cost: { wood: 3, fish: 4, stone: 2 } }] },
          N3: { code: "ABON", title: "Abondance ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "1🪵2🐟1🪨"], ["N1", "N2", "2🪵3🐟1🪨"], ["N2", "N3", "3🪵4🐟2🪨"]]
        }
      },
      cat_eruption: {
        name: "Éruption", icon: "🌋", group: "cat", start: "N0",
        nodes: {
          N0: { code: "FUME", title: "Fumerolles", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Secousses", cost: { wood: 1, fish: 2, stone: 2 } }] },
          N1: { code: "SECO", title: "Secousses", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Coulée", cost: { wood: 2, fish: 2, stone: 3 } }] },
          N2: { code: "COUL", title: "Coulée", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Apaisement", cost: { wood: 3, fish: 2, stone: 4 } }] },
          N3: { code: "APAI", title: "Apaisement ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "1🪵2🐟2🪨"], ["N1", "N2", "2🪵2🐟3🪨"], ["N2", "N3", "3🪵2🐟4🪨"]]
        }
      },
      cat_ouragan: {
        name: "Ouragan", icon: "🌀", group: "cat", start: "N0",
        nodes: {
          N0: { code: "RAFA", title: "Rafales", vp: 0, action: null, next: [{ to: "N1", label: "Passer à Bourrasques", cost: { wood: 3, fish: 1, stone: 2 } }] },
          N1: { code: "BOUR", title: "Bourrasques", vp: 0, action: null, next: [{ to: "N2", label: "Passer à Tempête", cost: { wood: 4, fish: 2, stone: 2 } }] },
          N2: { code: "TEMP", title: "Tempête", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre Accalmie", cost: { wood: 5, fish: 2, stone: 2 } }] },
          N3: { code: "ACCA", title: "Accalmie ✓", vp: 0, action: null, next: [] }
        },
        layout: {
          w: 470, h: 120,
          pos: { N0: [48, 60], N1: [174, 60], N2: [304, 60], N3: [422, 60] },
          edges: [["N0", "N1", "3🪵1🐟2🪨"], ["N1", "N2", "4🪵2🐟2🪨"], ["N2", "N3", "5🪵2🐟2🪨"]]
        }
      },

      // --- 9 DÉFIS DE CAMPAGNE (DÉMARRENT À N1) ---
      camp_statue: {
        name: "Statue de confiance", icon: "🗿", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SOCL", title: "Socle", vp: 0, action: null, next: [{ to: "N2", label: "Ériger la statue (+1★ · +1 au choix)", cost: { wood: 1, fish: 1 } }] },
          N2: {
            code: "ÉRIG", title: "Statue érigée", vp: 1,
            action: { label: "Offrande au choix", gainOptions: [{ fish: 1 }, { wood: 1 }, { stone: 1 }] },
            next: [{ to: "N3", label: "Rendre la statue rayonnante (+2 au choix)", cost: { wood: 1, fish: 1, stone: 1 } }]
          },
          N3: {
            code: "RAYO", title: "Statue rayonnante", vp: 1,
            action: { label: "Grande offrande au choix", gainOptions: [{ fish: 2 }, { wood: 2 }, { stone: 2 }] },
            next: []
          }
        },
        layout: {
          w: 420, h: 120,
          pos: { N1: [66, 60], N2: [210, 60], N3: [354, 60] },
          edges: [["N1", "N2", "1🪵1🐟"], ["N2", "N3", "1🪵1🐟1🪨"]]
        }
      },
      camp_coeur: {
        name: "Cœur de montagne", icon: "⛰️", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉVEI", title: "Cœur éveillé", vp: 0, action: { label: "Produire la pierre", gain: { stone: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_esprit: {
        name: "Force d'esprit", icon: "🧘", group: "camp", start: "N1",
        nodes: {
          N1: {
            code: "ÉPRE", title: "Épreuve", vp: 0, action: null,
            next: [{
              to: "N2", label: "Atteindre la Maîtrise (2 Logements N3)", cost: {},
              condLabel: "2 Logements N3",
              condCheck: (g) => g.cards.filter(c => c.type === "logement").every(c => nodeLevel(c.node) >= 3)
            }]
          },
          N2: { code: "MAÎT", title: "Maîtrise", vp: 0, action: null, next: [{ to: "N3", label: "Atteindre la Plénitude (+5★)", cost: { wood: 3, fish: 3, stone: 3 } }] },
          N3: { code: "PLÉN", title: "Plénitude (+5★)", vp: 5, action: null, next: [] }
        },
        layout: {
          w: 440, h: 120,
          pos: { N1: [64, 60], N2: [218, 60], N3: [374, 60] },
          edges: [["N1", "N2", "2 Logements N3"], ["N2", "N3", "3🪵3🐟3🪨"]]
        }
      },
      camp_conque: {
        name: "Conque d'honneur", icon: "🐚", group: "camp", start: "N1",
        nodes: {
          N1: { code: "SOCL", title: "Socle", vp: 0, action: null, next: [{ to: "N2", label: "Ouvrir Marée (+1★)", cost: { wood: 1, fish: 1 } }] },
          N2: {
            code: "MARÉ", title: "Marée", vp: 1,
            action: { label: "Échange marin", costOptions: [{ stone: 3 }], gain: { wood: 2, fish: 2 } },
            next: [{ to: "N3", label: "Basculer vers Falaise", cost: {}, loop: true }]
          },
          N3: {
            code: "FALA", title: "Falaise", vp: 1,
            action: { label: "Échange minéral", costOptions: [{ wood: 2, fish: 1 }], gain: { stone: 4 } },
            next: [{ to: "N2", label: "Basculer vers Marée", cost: {}, loop: true }]
          }
        },
        layout: {
          w: 440, h: 150,
          pos: { N1: [64, 80], N2: [220, 80], N3: [374, 80] },
          edges: [["N1", "N2", "1🪵1🐟"], ["N2", "N3", "↺ Gratuit", true], ["N3", "N2", "↺ Gratuit", true]]
        }
      },
      camp_dent: {
        name: "Dent de bête", icon: "🦷", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉVEI", title: "Effet passif : 1 Pêche démarre en N1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_hache: {
        name: "Hache de puissance", icon: "🪓", group: "camp", start: "N1",
        nodes: {
          N1: { code: "AFFÛ", title: "Effet passif : 1 Forêt démarre en N1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_vision: {
        name: "Pierre de vision", icon: "🔮", group: "camp", start: "N1",
        nodes: {
          N1: { code: "LUCI", title: "Effet passif : choix de la carte #1", vp: 0, action: null, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_monument: {
        name: "Monument de gloire", icon: "🏛️", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉRIG", title: "Monument érigé (1×/partie)", vp: 0, action: { label: "Activer la gloire", gain: { wood: 1, fish: 1, stone: 1 }, oncePerGame: true }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      },
      camp_baton: {
        name: "Bâton d'équilibre", icon: "⚖️", group: "camp", start: "N1",
        nodes: {
          N1: { code: "ÉQUI", title: "Bâton équilibré (+1🪵 1🐟)", vp: 0, action: { label: "Activer l'équilibre", gain: { wood: 1, fish: 1 } }, next: [] }
        },
        layout: { w: 220, h: 110, pos: { N1: [110, 55] }, edges: [] }
      }
    },
      DECK_SPEC: [
      ["peche", 3], ["foret", 3], ["carriere", 3],
      ["marche", 1], ["commerce", 1], ["outils", 1],
      ["logement", 2], ["temple", 2]
    ],
      PERSO_TYPES: ["char_ancien", "char_eclaireur", "char_pretre", "char_marchande", "char_constructeur", "char_chef", "char_pillard"],
      CAT_TYPES: ["cat_famine", "cat_eruption", "cat_ouragan"],
      CAMP_META: [
      {
        type: "camp_statue",
        unlockVp: 30,
        unlockDesc: "30★ en une partie",
        rewardDesc: "Carte bonus : +1 ou +2 ressource au choix (+1★)",
        lore: "Sculptée dans le basalte du lagon par les anciens bâtisseurs, elle honore les villages qui savent unir bois, mer et pierre.",
        objectiveFull: "Terminez la manche 8 avec au moins 30★ au total (toutes cartes et bonus compris).",
        rewardFull: "Débloque Statue de confiance (N1) : évoluez-la en N2 (+1★, produit +1 ressource au choix) puis en N3 (produit +2 ressources au choix)."
      },
      {
        type: "camp_coeur",
        unlockVp: 25,
        unlockStones: 9,
        unlockDesc: "9🪨 et 25★",
        rewardDesc: "Carte bonus : produit +1🪨",
        lore: "On raconte que le volcan garde une veine tiède au creux de la falaise, prête à offrir sa pierre à ceux qui taillent sans relâche.",
        objectiveFull: "Récoltez au moins 9 Pierres (🪨) cumulées pendant la partie (récoltes et bonus instantanés) et terminez avec au moins 25★.",
        rewardFull: "Débloque Cœur de montagne (N1) : produit directement +1🪨 à chaque activation."
      },
      {
        type: "camp_esprit",
        unlockVp: 30,
        unlockDesc: "30★ sans évoluer de Temple",
        rewardDesc: "Carte bonus : jusqu'à +5★ (avec 2 Logements N3)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "temple").every(c => c.node === "N0"),
        lore: "Les sages de l'archipel murmurent que la vraie grandeur n'est pas dans les hauts sanctuaires, mais dans des foyers prospères.",
        objectiveFull: "Terminez la manche 8 avec au moins 30★ sans jamais faire évoluer aucun des 2 Temples (ils doivent rester en N0 toute la partie).",
        rewardFull: "Débloque Force d'esprit (N1) : avec vos 2 Logements en N3, passez en N2 puis N3 (3🪵 3🐟 3🪨) pour gagner +5★."
      },
      {
        type: "camp_conque",
        unlockVp: 32,
        unlockDesc: "Marché & Commerce N2 et 32★",
        rewardDesc: "Carte bonus : échanges 🪨 ↔ 🪵🐟 (+1★)",
        unlockCheck: (g, v) => v >= 32 && g.cards.filter(c => c.type === "marche" || c.type === "commerce").every(c => c.node === "N2"),
        lore: "Son chant salé porte d'un îlot à l'autre pour annoncer les grandes marées d'échange entre les pêcheurs et la falaise.",
        objectiveFull: "Amenez Marché et Commerce au niveau N2 et terminez la partie avec au moins 32★.",
        rewardFull: "Débloque Conque d'honneur : en N2 (+1★), elle bascule gratuitement entre Marée (−3🪨 → +2🪵 2🐟) et Falaise (−2🪵 1🐟 → +4🪨)."
      },
      {
        type: "camp_dent",
        unlockVp: 30,
        unlockDesc: "3 Pêches N2 et 30★",
        rewardDesc: "Effet passif : 1 Pêche démarre en N1",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "peche").every(c => c.node === "N2"),
        lore: "Un croc blanchi par l'écume, taillé en amulette par les anciens marins pour guider les filets dès le lever du jour.",
        objectiveFull: "Amenez les 3 cartes Pêche au niveau N2 et terminez la partie avec au moins 30★.",
        rewardFull: "Effet passif permanent : lorsque Dent de bête est sélectionnée dans le paquet, 1 carte Pêche démarre automatiquement en N1."
      },
      {
        type: "camp_hache",
        unlockVp: 34,
        unlockDesc: "3 Forêts N2+ et 34★",
        rewardDesc: "Effet passif : 1 Forêt démarre en N1",
        unlockCheck: (g, v) => v >= 34 && g.cards.filter(c => c.type === "foret").every(c => nodeLevel(c.node) >= 2),
        lore: "Son tranchant d'obsidienne marque les sentiers sous la canopée avant même que les bûcherons n'arrivent.",
        objectiveFull: "Faites évoluer les 3 cartes Forêt au niveau N2+ et terminez la partie avec au moins 34★.",
        rewardFull: "Effet passif permanent : lorsque Hache de puissance est sélectionnée dans le paquet, 1 carte Forêt démarre automatiquement en N1."
      },
      {
        type: "camp_vision",
        unlockVp: 40,
        unlockDesc: "40★ en une partie",
        rewardDesc: "Effet passif : choix de la carte #1",
        lore: "Taillée dans un verre marin limpide, elle révèle la marée la plus favorable pour entamer le premier cycle.",
        objectiveFull: "Terminez la manche 8 avec un score exceptionnel d'au moins 40★.",
        rewardFull: "Effet passif permanent : lorsque Pierre de vision est sélectionnée, vous choisissez librement la carte #1 au sommet du paquet de départ."
      },
      {
        type: "camp_monument",
        unlockVp: 30,
        unlockDesc: "2 Temples N3 et 30★",
        rewardDesc: "Carte bonus : +1🪵 1🐟 1🪨 (1×/partie)",
        unlockCheck: (g, v) => v >= 30 && g.cards.filter(c => c.type === "temple").every(c => nodeLevel(c.node) >= 3),
        lore: "Érigé lorsque les deux sanctuaires jumeaux touchent les nuages, ce monument célèbre l'âge d'or de l'archipel.",
        objectiveFull: "Portez les 2 Temples au niveau N3 et terminez la partie avec au moins 30★.",
        rewardFull: "Débloque Monument de gloire (N1) : action unique (1×/partie) donnant un bonus de +1🪵 1🐟 1🪨."
      },
      {
        type: "camp_baton",
        unlockVp: 0,
        unlockDesc: "Les 16 cartes de base à N2+",
        rewardDesc: "Carte bonus : produit +1🪵 1🐟",
        unlockCheck: (g) => g.cards.filter(c => ["prod", "comm", "monu"].includes(c.group)).every(c => nodeLevel(c.node) >= 2),
        lore: "Symbole des îles apaisées, il ne s'incline que lorsque chaque quartier du village prospère d'une même voix.",
        objectiveFull: "Aucun seuil d'étoiles requis : faites évoluer les 16 cartes de base au niveau N2 ou supérieur.",
        rewardFull: "Débloque Bâton d'équilibre (N1) : produit +1🪵 1🐟 à chaque activation."
      }
    ],
      BIOME_TINTS: {
      light: {
        peche: "#dbeeff", foret: "#dcf2e3", carriere: "#e2e8f0",
        marche: "#fef3c7", commerce: "#dbeafe", outils: "#e5e7eb",
        logement: "#ffedd5", temple: "#ede9fe",
        perso: "#ffe4e6", soutien: "#cffafe", cat: "#fee2e2", camp: "#fef9c3"
      },
      dark: {
        peche: "#10283d", foret: "#132a1d", carriere: "#1e2733",
        marche: "#2d2312", commerce: "#14223c", outils: "#222933",
        logement: "#2e1f15", temple: "#24193a",
        perso: "#3a1520", soutien: "#10323c", cat: "#3b1719", camp: "#352c11"
      }
    },
      BASE_LAYOUTS: {
      portrait: {
        "foret-1": [216, 148], "temple-1": [388, 148], "logement-2": [560, 148],
        "peche-1": [130, 224.5], "marche-1": [302, 224.5], "logement-1": [474, 224.5], "foret-2": [646, 224.5],
        "peche-2": [216, 301], "commerce-1": [388, 301], "foret-3": [560, 301],
        "peche-3": [130, 377.5], "outils-1": [302, 377.5], "carriere-1": [474, 377.5], "temple-2": [646, 377.5],
        "carriere-2": [302, 454], "carriere-3": [474, 454]
      },
      landscape: {
        "foret-1": [234, 140], "temple-1": [406, 140], "logement-1": [578, 140], "foret-2": [750, 140],
        "peche-1": [148, 216.5], "marche-1": [320, 216.5], "commerce-1": [492, 216.5], "outils-1": [664, 216.5], "logement-2": [836, 216.5],
        "peche-2": [234, 293], "foret-3": [406, 293], "carriere-1": [578, 293], "temple-2": [750, 293],
        "peche-3": [320, 369.5], "carriere-2": [492, 369.5], "carriere-3": [664, 369.5]
      }
    },
      CRATER_CORE_POS: null
    }
  };

  function normalizeUniverseId(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "island" || s === "original-island" || s === "v3") return "island";
    if (s === "park" || s === "park-asteroide" || s === "v4") return "park";
    if (s === "xeno" || s === "xeno-asteroide" || s === "v5") return "xeno";
    return "island";
  }

  global.SSSA_UNIVERSES = UNIVERSES;
  global.SSSA_UNIVERSE_ORDER = UNIVERSE_ORDER;
  global.SSSA_NORMALIZE_UNIVERSE = normalizeUniverseId;
})(typeof window !== "undefined" ? window : globalThis);
