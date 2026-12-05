(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_tower_waves", window.StratPickDinoEngine.createMicrogame({
    mode: "tower",
    objective: "waves",
    wallPattern: "none",
    modeLabel: "🗼 TOWER • Vagues",
    maxTurrets: 4,
    bgColor: "#172030",
    winMsg: "Base Dino défendue !",
    failMsg: "La base a cédé !"
  }));
})();
