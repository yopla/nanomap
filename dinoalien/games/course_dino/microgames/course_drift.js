(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_drift", window.CourseDinoEngine.createMicrogame({
    controlType: "joystick",
    vehicle: "drift",
    trackStyle: "technical",
    cameraRotates: false,
    modeLabel: "Joystick • Drift Machine",
    bgTop: "#271710",
    bgBot: "#150c09",
    trackColor: "#463a37",
    curbColor: "#fa8c19",
    winMsg: "Roi du Drift !"
  }));
})();
