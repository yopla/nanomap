(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_camrot", window.CourseDinoEngine.createMicrogame({
    controlType: "buttons_dpad",
    vehicle: "sport_gt",
    vehicleOverride: { color: "#f43f5e", livery: "neon" },
    trackStyle: "technical",
    cameraRotates: true,
    modeLabel: "Caméra Rotative • D-Pad",
    bgTop: "#26121d",
    bgBot: "#14090f",
    trackColor: "#443642",
    curbColor: "#f43f5e",
    winMsg: "Tête froide en rotation !"
  }));
})();
