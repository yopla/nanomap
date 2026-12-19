// Module Mini-jeu H2 : Anneaux-Carillons (source: accord_carillon)
(function () {
  if (!window.H2MiniGameArcade) return;
  window.H2MiniGameArcade.registerArcadeGame({
  "id": "accordCarillon",
  "gameId": "accord_carillon",
  "label": "Anneaux-Carillons",
  "shortTitle": "Carillons",
  "desc": "Best-of Assemblage : guide ton alien volant à travers 6 anneaux de verre chantants et esquive les comètes.",
  "icon": "🎐",
  "accentColor": "#a78bfa",
  "scriptFile": "modules/minigames/h2_mg_accord_carillon.js",
  "kbEstimate": 25,
  "tags": [
    "minijeu",
    "interactif",
    "7murs",
    "360"
  ],
  "durationSec": 32.0,
  "noTimer": false,
  "hasMicrogames": false,
  "defaultPlacement": {
    "wall": "COUR",
    "u": 0.5,
    "v": 0.5,
    "yawDeg": 90,
    "pitchDeg": 0,
    "scale": 0.52,
    "frameStyle": "gallery"
  },
  "tableau": {
    "motif": "chimes",
    "bgTop": "#1e1638",
    "bgBot": "#0e0a1d",
    "accentColor": "#a78bfa",
    "subtitle": "Ciel chanteur cristallin"
  },
  "gameMeta": {
    "id": "accord_carillon",
    "name": "Anneaux-Carillons — Ciel Chanteur",
    "icon": "🎐",
    "noTimer": false,
    "durationSec": 32.0,
    "params": {
      "cometSpeed": 155.0,
      "initialLives": 3.0,
      "ringSpeed": 115.0,
      "targetRings": 6.0
    }
  }
});
})();
