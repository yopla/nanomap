(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_slider", window.CourseDinoEngine.createMicrogame({
    controlType: "slider_tilt",
    vehicle: "truck",
    trackStyle: "classic",
    cameraRotates: false,
    modeLabel: "Slider Tilt • Poids Lourd",
    bgTop: "#1d142b",
    bgBot: "#110b1a",
    trackColor: "#403752",
    curbColor: "#c084fc",
    winMsg: "Convoi arrivé !"
  }));
})();
