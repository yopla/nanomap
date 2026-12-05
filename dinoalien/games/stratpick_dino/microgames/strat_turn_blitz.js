(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_turn_blitz", window.StratPickDinoEngine.createMicrogame({
    mode: "turn",
    objective: "elimination",
    wallPattern: "none",
    modeLabel: "♟ TOUR • Blitz",
    bgColor: "#141d2e",
    winMsg: "Escouade adverse KO !",
    failMsg: "Escouade KO !"
  }));
})();
