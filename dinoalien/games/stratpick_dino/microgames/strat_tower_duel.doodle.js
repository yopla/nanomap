(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("strat_tower_duel", function (ctx, s, api) {
    window.StratPickDinoDoodle.drawMicro(ctx, s, api);
  });
})();
