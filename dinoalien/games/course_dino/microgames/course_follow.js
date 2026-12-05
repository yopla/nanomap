(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_follow", window.CourseDinoEngine.createMicrogame({
    controlType: "follow_finger",
    vehicle: "kart",
    trackStyle: "oval",
    cameraRotates: false,
    modeLabel: "Suivi du Doigt • Kart",
    bgTop: "#142130",
    bgBot: "#0c131d",
    trackColor: "#3b485b",
    curbColor: "#38d6ff",
    winMsg: "Karting maîtrisé !"
  }));
})();
