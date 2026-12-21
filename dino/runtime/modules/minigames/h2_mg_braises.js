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
    "title": "Braises",
    "subtitle": "",
    "items": [
      { "icon": "💨", "text": "Souffle les 18 lucioles dans le nid." },
      { "icon": "☠️", "text": "Évite les spores rouges (6 max)." },
      { "icon": "⏱️", "text": "30 s." }
    ],
    "playLabel": "Jouer",
    "exitLabel": "Sortir"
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
