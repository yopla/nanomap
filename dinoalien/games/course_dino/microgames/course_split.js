(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_split", window.CourseDinoEngine.createMicrogame({
    controlType: "split_touch",
    vehicle: "f1",
    trackStyle: "classic",
    cameraRotates: false,
    modeLabel: "Split-Touch • Monoplace F1",
    bgTop: "#10231b",
    bgBot: "#0a1510",
    trackColor: "#364440",
    curbColor: "#26d966",
    winMsg: "Chrono F1 pulvérisé !"
  }));
})();
