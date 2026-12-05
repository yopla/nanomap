(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_glide_escort", window.StratPickDinoEngine.createMicrogame({
    mode: "glide",
    objective: "escort",
    wallPattern: "escort_lanes",
    modeLabel: "🏹 GLIDE • Escorte",
    playerUnits: 8,
    aiUnits: 7,
    unitSpeed: 80,
    bgColor: "#172534",
    wallColor: "#465e73",
    winMsg: "Convoi escorté !",
    failMsg: "Convoi intercepté !"
  }));
})();
