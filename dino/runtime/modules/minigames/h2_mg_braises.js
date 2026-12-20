// Module Mini-jeu H2 : Braises — Lucioles (source: braises)
(function () {
  if (!window.H2MiniGameArcade) return;
  window.H2MiniGameArcade.registerArcadeGame({
  "id": "braises",
  "gameId": "braises",
  "label": "Braises — Lucioles",
  "shortTitle": "Braises",
  "desc": "Best-of Assemblage : guide le flux lumineux pour capturer les braises dorées et repousser les spores toxiques.",
  "icon": "🌈",
  "accentColor": "#c084fc",
  "scriptFile": "modules/minigames/h2_mg_braises.js",
  "kbEstimate": 46,
  "tags": [
    "minijeu",
    "interactif",
    "fluide",
    "7murs",
    "360"
  ],
  "durationSec": 30.0,
  "noTimer": false,
  "hasMicrogames": false,
  "sceneBackdrop": true,
  "hideTitlePill": true,
  "hideAudioBtn": true,
  "firebaseHighScore": true,
  "returnLabel": "Retour",
  "rulesModal": {
    "title": "Braises — Lucioles",
    "subtitle": "Illumine le sanctuaire avant la fin du chrono !",
    "items": [
      { "icon": "💨", "text": "Appuie ou glisse pour souffler les lucioles dorées vers le nid." },
      { "icon": "✨", "text": "Guide 18 braises dorées dans le sanctuaire pour gagner." },
      { "icon": "☠️", "text": "Éloigne les spores rouges toxiques (6 alertes = défaite)." },
      { "icon": "⏱️", "text": "Tu as 30 secondes pour battre le record !" }
    ],
    "playLabel": "Jouer"
  },
  "defaultPlacement": {
    "wall": "JAR",
    "u": 0.25,
    "v": 0.5,
    "yawDeg": -112,
    "pitchDeg": 0,
    "scale": 0.52,
    "frameStyle": "gallery"
  },
  "tableau": {
    "motif": "embers",
    "bgTop": "#2c1614",
    "bgBot": "#140909",
    "accentColor": "#c084fc",
    "subtitle": "Flux & lucioles"
  },
  "gameMeta": {
    "id": "braises",
    "name": "Braises — Lucioles du Sanctuaire",
    "icon": "🌈",
    "noTimer": false,
    "durationSec": 30.0,
    "params": {
      "flowStrength": 360.0,
      "maxAlerts": 6.0,
      "targetEmbers": 18.0,
      "toxicRatio": 0.3
    }
  }
});
})();
