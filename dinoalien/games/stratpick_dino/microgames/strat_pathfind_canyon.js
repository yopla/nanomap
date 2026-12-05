(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("strat_pathfind_canyon", window.StratPickDinoEngine.createMicrogame({
    mode: "pathfind",
    objective: "elimination",
    wallPattern: "rocks_canyon",
    modeLabel: "🧭 PATHFIND • Canyon",
    playerUnits: 12,
    aiUnits: 10,
    unitRad: 8.8,
    unitHp: 72,
    unitSpeed: 84,
    shootRange: 135,
    respawnEnabled: false,
    seed: 2026,
    bgColor: "#241f1c",
    winMsg: "Canyon nettoyé !",
    failMsg: "Escouade décimée !"
  }));
})();
