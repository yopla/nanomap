(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_tower_duel", window.StratPickDinoEngine.createMicrogame({
    mode: "tower",
    objective: "duel",
    wallPattern: "none",
    modeLabel: "🗼 TOWER • Duel",
    maxTurrets: 4,
    targetScore: 26,
    bgColor: "#1a2234",
    winMsg: "Tourelles dominantes !",
    failMsg: "Front enfoncé !"
  }));
})();
