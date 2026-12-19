// Module Mini-jeu H2 : Constellations de Dinos (source: constellations_dino)
(function () {
  if (!window.H2MiniGameArcade) return;
  window.H2MiniGameArcade.registerArcadeGame({
  "id": "constellationsDino",
  "gameId": "constellations_dino",
  "label": "Constellations de Dinos",
  "shortTitle": "Constellations",
  "desc": "Pause libre : relie les étoiles lumineuses pour dessiner des constellations dans le ciel.",
  "icon": "✨",
  "accentColor": "#38bdf8",
  "scriptFile": "modules/minigames/h2_mg_constellations_dino.js",
  "kbEstimate": 12,
  "tags": [
    "minijeu",
    "interactif",
    "pause",
    "7murs",
    "360"
  ],
  "durationSec": 0.0,
  "noTimer": true,
  "hasMicrogames": false,
  "sceneBackdrop": true,
  "hideTitlePill": true,
  "hideScorePill": true,
  "hideAudioBtn": true,
  "returnLabel": "Retour",
  "defaultPlacement": {
    "wall": "COUR",
    "u": 0.72,
    "v": 0.5,
    "yawDeg": 112,
    "pitchDeg": 0,
    "scale": 0.52,
    "frameStyle": "gallery"
  },
  "tableau": {
    "motif": "constellations",
    "bgTop": "#090d24",
    "bgBot": "#1e1b4b",
    "accentColor": "#38bdf8",
    "subtitle": "Relie les étoiles"
  },
  "gameMeta": {
    "id": "constellations_dino",
    "name": "Constellations de Dinos",
    "icon": "✨",
    "noTimer": true,
    "durationSec": 0.0,
    "params": {
      "starCount": 14.0
    }
  }
});
})();
