(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_pick_stars", window.StratPickDinoEngine.createMicrogame({
    mode: "pick",
    objective: "coin_rush",
    wallPattern: "pillars",
    modeLabel: "🤏 PICK • Étoiles",
    playerUnits: 7,
    aiUnits: 6,
    handCapacity: 5,
    targetScore: 6,
    unitSpeed: 84,
    bgColor: "#1d2238",
    wallColor: "#5b6485",
    winMsg: "Pluie d'étoiles raflée !",
    failMsg: "Les aliens ont pris les étoiles !"
  }));
})();
