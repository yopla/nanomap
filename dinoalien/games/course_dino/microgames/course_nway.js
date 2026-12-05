(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_nway", window.CourseDinoEngine.createMicrogame({
    controlType: "floating_n_way",
    vehicle: "hovercraft",
    trackStyle: "oval",
    nWayDirections: 8,
    cameraRotates: false,
    modeLabel: "Pavé 8-Axes • Aéroglisseur",
    bgTop: "#0e242a",
    bgBot: "#081418",
    trackColor: "#2e4850",
    curbColor: "#33d9d9",
    winMsg: "Glisse supersonique !"
  }));
})();
