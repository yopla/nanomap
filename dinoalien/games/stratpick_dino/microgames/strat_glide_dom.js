(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_glide_dom", window.StratPickDinoEngine.createMicrogame({
    mode: "glide",
    objective: "domination",
    wallPattern: "bunkers",
    modeLabel: "🏹 GLIDE • 3 Zones",
    playerUnits: 9,
    aiUnits: 8,
    targetScore: 26,
    unitSpeed: 80,
    bgColor: "#1b2434",
    wallColor: "#4f647d",
    winMsg: "3 Zones dominées !",
    failMsg: "Secteur perdu !"
  }));
})();
