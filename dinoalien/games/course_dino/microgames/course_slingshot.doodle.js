(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("course_slingshot", function (ctx, s, api) {
    window.CourseDinoDoodle.drawMicro(ctx, s, api);
  });
})();
