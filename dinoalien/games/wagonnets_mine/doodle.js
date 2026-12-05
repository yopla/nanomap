// Rendu Stick/Doodle Wagonnets de la Mine (games/wagonnets_mine/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("wagonnets_mine", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 560;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(180, H - playTop - 16) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (Math.max(180, H - playTop - 16) - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, vw, vh);

    const nodes = [
      { x: 46, y: 220 }, { x: 170, y: 220 }, { x: 325, y: 125 }, { x: 325, y: 315 },
      { x: 500, y: 74 }, { x: 500, y: 172 }, { x: 500, y: 268 }, { x: 500, y: 366 }
    ];
    const edges = [[0, 1], [1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]];
    const switches = (s && s.switches) || {};

    for (let i = 0; i < edges.length; i++) {
      const a = nodes[edges[i][0]];
      const b = nodes[edges[i][1]];
      const sw = switches[edges[i][0]];
      const active = !sw || (sw.outEdges && sw.outEdges[sw.idx] === i);
      ctx.strokeStyle = active ? "#14161a" : "#94a3b8";
      ctx.lineWidth = active ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    for (const id of [1, 2, 3]) {
      const n = nodes[id];
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const carts = (s && s.carts) || [];
    for (const c of carts) {
      const e = edges[c.edge] || [0, 1];
      const a = nodes[e[0]], b = nodes[e[1]];
      const t = Number(c.t) || 0;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      ctx.fillStyle = c.col || "#fbbf24";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(x - 12, y - 9, 24, 18);
      ctx.strokeRect(x - 12, y - 9, 24, 18);
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("LIVRES:" + ((s && s.delivered) || 0) + "/" + ((s && s.targetDelivered) || 15) + "  ERR:" + ((s && s.errors) || 0) + "/" + ((s && s.maxErrors) || 3), 18, hudY);
  });
})();
