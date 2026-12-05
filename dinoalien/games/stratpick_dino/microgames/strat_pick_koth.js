(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_pick_koth", window.StratPickDinoEngine.createMicrogame({
    mode: "pick",
    objective: "koth",
    wallPattern: "symmetrical",
    modeLabel: "🤏 PICK • Colline",
    playerUnits: 8,
    aiUnits: 7,
    handCapacity: 6,
    targetScore: 24,
    bgColor: "#1a2538",
    wallColor: "#4a607a",
    winMsg: "Colline conquise !",
    failMsg: "Colline perdue !"
  }));
})();
