(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("course_slingshot", window.CourseDinoEngine.createMicrogame({
    controlType: "slingshot",
    vehicle: "micro_rc",
    trackStyle: "oval",
    cameraRotates: false,
    modeLabel: "Mode Fronde • Micro RC",
    bgTop: "#241d11",
    bgBot: "#15110a",
    trackColor: "#484237",
    curbColor: "#f2d926",
    winMsg: "Tir au but RC !"
  }));
})();
