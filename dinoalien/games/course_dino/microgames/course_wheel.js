(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_wheel", window.CourseDinoEngine.createMicrogame({
    controlType: "steering_wheel",
    vehicle: "sport_gt",
    trackStyle: "classic",
    cameraRotates: false,
    modeLabel: "Volant Rotatif • Sport GT",
    bgTop: "#131e33",
    bgBot: "#0b111e",
    trackColor: "#3b475c",
    curbColor: "#f97316",
    winMsg: "As du volant !"
  }));
})();
