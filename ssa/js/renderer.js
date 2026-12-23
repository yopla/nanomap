/*
 * SSSA V3 — Full-Bleed Hexagonal Constellation Renderer (Main Alien V6 aesthetic)
 * Renders 8 Hex District Territories, 23 Hexagonal Evolving Cards, 6 Satellite Mini-Hex
 * Gauges/Warehouse, 19-Cell Hex Radar, Synergy Arcs, Comets, Shockwaves & Glyph Orbs.
 * Reuses all existing WebP sprites with zero regeneration.
 */
(function (global) {
  "use strict";

  const G = () => global.SSSA_V7_GLYPHS;
  const D = () => global.SSSA_V7_DATA;
  const E = () => global.SSSA_V7_ENGINE;
  const A = () => global.SSSA_V7_CARD_ART;

  const SQRT3_2 = 0.8660254037844386;

  let canvas = null;
  let ctx = null;
  let vw = 1280;
  let vh = 720;
  let dpr = 1;
  let lastTs = 0;
  let elapsed = 0;

  const cam = { x: 0, y: 0, scale: 0.72, tx: 0, ty: 0, tscale: 0.72, animating: false };
  const pointers = new Map();
  let dragStart = null;
  let pinchStart = null;
  let hoverItem = null;
  let longPressTimer = 0;
  let longPressFired = false;

  let selected = { districtId: null, cardId: null };
  let cycleIdx = -1;

  let onHoverCb = null;
  let onDistrictFocusCb = null;
  let onSectorCb = null;
  let onCardTreeCb = null;
  let onCardOpenCb = null;
  let onSelectCb = null;
  let onResourceClickCb = null;

  const comets = [];
  const particles = [];
  const shockwaves = [];
  const warpLines = [];
  const motes = [];
  const cardFlashes = {}; // { [cardId]: alpha }

  function init(canvasEl, opts) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    onHoverCb = opts && opts.onHover ? opts.onHover : null;
    onDistrictFocusCb = opts && opts.onDistrictFocus ? opts.onDistrictFocus : null;
    onSectorCb = opts && opts.onSectorChange ? opts.onSectorChange : null;
    onCardTreeCb = opts && opts.onCardTree ? opts.onCardTree : null;
    onCardOpenCb = opts && opts.onCardOpen ? opts.onCardOpen : null;
    onSelectCb = opts && opts.onSelect ? opts.onSelect : null;
    onResourceClickCb = opts && opts.onResourceClick ? opts.onResourceClick : null;

    initAmbient();
    resize();
    focusSector("A", true);
    bindEvents();

    E().onFx(handleFx);
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function initAmbient() {
    warpLines.length = 0;
    const cols = [
      "rgba(20,184,166,0.10)",
      "rgba(34,211,238,0.09)",
      "rgba(245,166,35,0.08)",
      "rgba(132,204,22,0.07)"
    ];
    for (let i = 0; i < cols.length; i++) {
      warpLines.push({
        color: cols[i],
        yBase: 0.18 + i * 0.21,
        amp: 28 + (i % 3) * 18,
        freq: 0.002 + i * 0.0004,
        speed: (0.24 + i * 0.06) * (i % 2 === 0 ? 1 : -1),
        phase: i * 1.6,
        head: (i * 0.27) % 1
      });
    }
    motes.length = 0;
    const w = D().WORLD.w;
    const h = D().WORLD.h;
    for (let i = 0; i < 52; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 12,
        vy: -5 - Math.random() * 11,
        a: 0.12 + Math.random() * 0.30,
        color: i % 3 === 0 ? "#22d3ee" : i % 3 === 1 ? "#14b8a6" : "#f5a623"
      });
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(vw * dpr));
    canvas.height = Math.max(1, Math.floor(vh * dpr));
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
  }

  // Full-bleed viewport (no permanent desktop sidebar!)
  function getPlayableViewport() {
    const topH = vw <= 640 ? 108 : 104;
    const botH = vw <= 640 ? 118 : 108;
    return {
      left: 8,
      top: topH,
      width: Math.max(240, vw - 16),
      height: Math.max(200, vh - topH - botH)
    };
  }

  function fitWorld(instant) {
    const world = D().WORLD;
    const vp = getPlayableViewport();
    const s = Math.min(vp.width / world.w, vp.height / world.h) * 0.96;
    const clamped = Math.max(0.22, Math.min(1.4, s));
    const tx = vp.left + (vp.width - world.w * clamped) * 0.5;
    const ty = vp.top + (vp.height - world.h * clamped) * 0.5;
    applyCamera(tx, ty, clamped, instant);
    if (onDistrictFocusCb) onDistrictFocusCb("all");
    if (onSectorCb) onSectorCb("all");
  }

  function focusSector(sector, instant) {
    if (sector === "all") {
      fitWorld(instant);
      return;
    }
    const list = D().DISTRICTS.filter((d) => d.sector === sector);
    if (!list.length) {
      fitWorld(instant);
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const d of list) {
      const hw = d.radius * SQRT3_2;
      minX = Math.min(minX, d.center.x - hw);
      maxX = Math.max(maxX, d.center.x + hw);
      minY = Math.min(minY, d.center.y - d.radius);
      maxY = Math.max(maxY, d.center.y + d.radius);
    }
    const pad = 36;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const bw = maxX - minX;
    const bh = maxY - minY;
    const vp = getPlayableViewport();
    const s = Math.min(vp.width / bw, vp.height / bh) * 0.96;
    const clamped = Math.max(0.24, Math.min(1.4, s));
    const tx = vp.left + (vp.width - bw * clamped) * 0.5 - minX * clamped;
    const ty = vp.top + (vp.height - bh * clamped) * 0.5 - minY * clamped;
    applyCamera(tx, ty, clamped, instant);
    if (onSectorCb) onSectorCb(sector);
    if (onDistrictFocusCb) onDistrictFocusCb(`sector_${sector}`);
  }

  function focusDistrict(districtId, instant) {
    const d = D().DISTRICTS.find((x) => x.id === districtId);
    if (!d) { fitWorld(instant); return; }
    const vp = getPlayableViewport();
    const r = d.rect;
    const s = Math.min(vp.width / r.w, vp.height / r.h) * 0.94;
    const clamped = Math.max(0.38, Math.min(1.45, s));
    const tx = vp.left + (vp.width - r.w * clamped) * 0.5 - r.x * clamped;
    const ty = vp.top + (vp.height - r.h * clamped) * 0.5 - r.y * clamped;
    applyCamera(tx, ty, clamped, instant);
    if (onDistrictFocusCb) onDistrictFocusCb(districtId);
    if (onSectorCb) onSectorCb(d.sector);
  }

  function focusPoint(wx, wy, minScale, sector) {
    const vp = getPlayableViewport();
    const targetScale = Math.max(cam.scale, minScale || cam.scale);
    cam.tscale = Math.min(1.5, targetScale);
    cam.tx = vp.left + vp.width * 0.5 - wx * cam.tscale;
    cam.ty = vp.top + vp.height * 0.5 - wy * cam.tscale;
    cam.animating = true;
    if (sector && onSectorCb) onSectorCb(sector);
  }

  function applyCamera(tx, ty, scale, instant) {
    if (instant) {
      cam.x = cam.tx = tx;
      cam.y = cam.ty = ty;
      cam.scale = cam.tscale = scale;
      cam.animating = false;
    } else {
      cam.tx = tx;
      cam.ty = ty;
      cam.tscale = scale;
      cam.animating = true;
    }
  }

  function setSelected(sel, notify) {
    const next = sel ? { districtId: sel.districtId || null, cardId: sel.cardId || null } : { districtId: null, cardId: null };
    const changed = next.districtId !== selected.districtId || next.cardId !== selected.cardId;
    selected = next;
    if (notify && changed && onSelectCb) onSelectCb({ ...selected });
  }

  function getSelected() {
    return { ...selected };
  }

  function cyclePlayableDistrict() {
    const eng = E();
    const st = eng.getSnapshot().state;
    if (st.activeTurn) {
      if (st.activeTurn.phase === "sonar") {
        const rc = D().RADAR_CENTER;
        focusPoint(rc.x, rc.y, 0.95, "B");
        return "extracteur";
      }
      if (st.activeTurn.districtId) {
        focusDistrict(st.activeTurn.districtId, false);
        setSelected({ districtId: st.activeTurn.districtId, cardId: null }, true);
        return st.activeTurn.districtId;
      }
    }
    const open = D().DISTRICTS.filter((d) => eng.canActivateDistrict(d.id));
    if (!open.length) {
      fitWorld(false);
      return null;
    }
    cycleIdx = (cycleIdx + 1) % open.length;
    const target = open[cycleIdx];
    setSelected({ districtId: target.id, cardId: null }, true);
    focusDistrict(target.id, false);
    return target.id;
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - cam.x) / cam.scale, y: (sy - cam.y) / cam.scale };
  }

  function cardCenter(cardId) {
    const c = D().CARDS.find((x) => x.id === cardId);
    if (!c) return { x: 0, y: 0 };
    return { x: c.cx != null ? c.cx : c.rect.x + c.rect.w * 0.5, y: c.cy != null ? c.cy : c.rect.y + c.rect.h * 0.5 };
  }

  function pointInHex(px, py, cx, cy, r) {
    const dx = Math.abs(px - cx);
    const dy = Math.abs(py - cy);
    const halfW = r * SQRT3_2;
    if (dx > halfW || dy > r) return false;
    return (r - dy) * SQRT3_2 >= dx * 0.5;
  }

  function getHeaderPillRect(d) {
    const hx = d.headerPos ? d.headerPos.x : d.center.x;
    const hy = d.headerPos ? d.headerPos.y : d.headerY;
    return { x: hx - 120, y: hy - 22, w: 240, h: 44, cx: hx, cy: hy };
  }

  // ==================== FX ====================
  function spawnComet(x0, y0, x1, y1, color, isArc) {
    comets.push({ x0, y0, x1, y1, t: 0, speed: isArc ? 1.45 : 3.2, color: color || "#22d3ee", isArc: Boolean(isArc) });
  }
  function spawnShockwave(x, y, color, maxR) {
    shockwaves.push({ x, y, r: 12, maxR: maxR || 90, color: color || "#22d3ee", a: 0.95 });
  }
  function spawnSparks(x, y, color, count) {
    const n = count || 12;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 110;
      particles.push({
        kind: "spark", x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0, maxLife: 0.48 + Math.random() * 0.25,
        r: 2.2 + Math.random() * 2.4, color
      });
    }
  }
  function spawnGlyphOrb(x, y, res) {
    particles.push({
      kind: "glyph", res, x, y,
      vx: (Math.random() - 0.5) * 34, vy: -52 - Math.random() * 34,
      life: 0, maxLife: 0.95, r: 13
    });
  }

  function handleFx(ev) {
    if (!ev) return;
    if (ev.type === "activate_district") {
      const d = D().DISTRICTS.find((x) => x.id === ev.districtId);
      if (d) {
        const hp = getHeaderPillRect(d);
        spawnShockwave(d.center.x, d.center.y, d.accent, d.radius * 0.95);
        spawnSparks(hp.cx, hp.cy, d.accent, 14);
        selected = { districtId: d.id, cardId: null };
        focusDistrict(ev.districtId, false);
        if (onSelectCb) onSelectCb({ ...selected });
      }
    } else if (ev.type === "card_fire") {
      cardFlashes[ev.cardId] = 1.0;
      if (ev.fromCardId) {
        const a = cardCenter(ev.fromCardId);
        const b = cardCenter(ev.cardId);
        const d = D().DISTRICTS.find((x) => x.id === ev.districtId);
        spawnComet(a.x, a.y, b.x, b.y, d ? d.accent : "#22d3ee", false);
      }
    } else if (ev.type === "card_evolve") {
      const p = cardCenter(ev.cardId);
      const c = D().CARDS.find((x) => x.id === ev.cardId);
      const col = c ? c.accent : "#f5a623";
      cardFlashes[ev.cardId] = 1.0;
      spawnShockwave(p.x, p.y, col, 138);
      spawnSparks(p.x, p.y, col, 24);
    } else if (ev.type === "gain") {
      let x = D().WORLD.w * 0.5;
      let y = D().WORLD.h * 0.5;
      if (ev.fromCardId) {
        const p = cardCenter(ev.fromCardId);
        x = p.x; y = p.y - 20;
      } else if (ev.fromRadarId) {
        const rc = D().RADAR_CELLS.find((c) => c.id === ev.fromRadarId);
        if (rc) { x = rc.x; y = rc.y; }
      }
      spawnGlyphOrb(x, y, ev.res);
    } else if (ev.type === "link_unlock") {
      const link = D().LINKS.find((l) => l.id === ev.linkId);
      if (link) {
        const a = cardCenter(link.fromCard);
        const b = cardCenter(link.toCard);
        spawnComet(a.x, a.y, b.x, b.y, link.color, true);
        spawnShockwave(b.x, b.y, link.color, 118);
        spawnSparks(b.x, b.y, link.color, 20);
      }
    } else if (ev.type === "sonar_ready") {
      const rc = D().RADAR_CENTER;
      spawnShockwave(rc.x, rc.y, "#22d3ee", rc.outerR + 30);
      focusPoint(rc.x, rc.y, Math.min(1.05, Math.max(cam.scale, 0.85)), "B");
    } else if (ev.type === "sonar_scan") {
      spawnShockwave(ev.x, ev.y, "#22d3ee", 64);
      spawnSparks(ev.x, ev.y, "#22d3ee", 14);
    }
  }

  // ==================== BÉZIER ====================
  function wireControlPoints(a, b, isArc) {
    if (isArc) {
      const mx = (a.x + b.x) * 0.5;
      return { cx1: mx, cy1: a.y, cx2: mx, cy2: b.y };
    }
    const dx = b.x - a.x;
    return { cx1: a.x + dx * 0.45, cy1: a.y, cx2: b.x - dx * 0.45, cy2: b.y };
  }
  function evalCubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }
  function strokeCurve(a, b, color, width, dash, alpha, isArc) {
    const cp = wireControlPoints(a, b, isArc);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha != null ? alpha : 1;
    ctx.lineCap = "round";
    if (dash) {
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -elapsed * 26;
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.bezierCurveTo(cp.cx1, cp.cy1, cp.cx2, cp.cy2, b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  function pressure(t) {
    return Math.sqrt(Math.max(0, (1 - Math.cos(t * Math.PI * 2)) * 0.5));
  }

  // ==================== HIT TESTING (EXACT POINT-IN-HEX) ====================
  function hitTest(wx, wy) {
    const snap = E().getSnapshot();
    const st = snap.state;
    const turn = st.activeTurn;

    // 1. Mid-turn Sonar scan
    if (turn && turn.phase === "sonar") {
      for (const c of D().RADAR_CELLS) {
        if (pointInHex(wx, wy, c.x, c.y, c.r + 6)) {
          return { kind: "radar", id: c.id, x: c.x, y: c.y, cell: c, districtId: "extracteur" };
        }
      }
      return null;
    }

    // 2. District header activation pill
    for (const d of D().DISTRICTS) {
      const hp = getHeaderPillRect(d);
      if (wx >= hp.x && wx <= hp.x + hp.w && wy >= hp.y && wy <= hp.y + hp.h) {
        return { kind: "district_header", id: d.id, district: d, districtId: d.id };
      }
    }

    // 3. Card Hexes
    for (const c of D().CARDS) {
      if (pointInHex(wx, wy, c.cx, c.cy, c.r)) {
        return { kind: "card", id: c.id, card: c, districtId: c.district };
      }
    }

    // 4. Satellite Gauges & Warehouse Hexes
    for (const g of Object.values(D().GAUGES)) {
      if (pointInHex(wx, wy, g.cx, g.cy, g.r)) {
        return { kind: "store", id: g.id, res: g.res, districtId: g.district };
      }
    }
    for (const w of Object.values(D().WAREHOUSES)) {
      if (pointInHex(wx, wy, w.cx, w.cy, w.r)) {
        return { kind: "store", id: w.id, res: "warehouse", districtId: w.district };
      }
    }

    // 5. Radar hover/info (when idle)
    const rc = D().RADAR_CENTER;
    if ((wx - rc.x) ** 2 + (wy - rc.y) ** 2 <= (rc.outerR + 8) ** 2) {
      const cell = D().RADAR_CELLS.find((c) => pointInHex(wx, wy, c.x, c.y, c.r + 5)) || null;
      return { kind: "radar_info", id: cell ? cell.id : "radar", cell, districtId: "extracteur" };
    }

    // 6. District Hex Territory
    for (const d of D().DISTRICTS) {
      if (pointInHex(wx, wy, d.center.x, d.center.y, d.radius)) {
        return { kind: "district", id: d.id, district: d, districtId: d.id };
      }
    }

    return null;
  }

  function findCardAt(wx, wy) {
    return D().CARDS.find((c) => pointInHex(wx, wy, c.cx, c.cy, c.r)) || null;
  }

  function clearLongPress() {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = 0;
    }
  }

  // ==================== INPUT ====================
  function bindEvents() {
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", () => fitWorld(false));
    canvas.addEventListener("contextmenu", (e) => {
      const w = screenToWorld(e.clientX, e.clientY);
      const card = findCardAt(w.x, w.y);
      if (card && onCardTreeCb) {
        e.preventDefault();
        onCardTreeCb(card.id);
      }
    });
    window.addEventListener("resize", () => { resize(); fitWorld(true); });
  }

  function onPointerDown(e) {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cam.animating = false;
    clearLongPress();
    if (pointers.size === 1) {
      longPressFired = false;
      dragStart = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: 0 };
      pinchStart = null;
      const w = screenToWorld(e.clientX, e.clientY);
      const card = findCardAt(w.x, w.y);
      if (card && onCardTreeCb && e.button !== 2) {
        longPressTimer = setTimeout(() => {
          longPressTimer = 0;
          if (dragStart && dragStart.moved <= 8 && pointers.size === 1) {
            longPressFired = true;
            try { navigator.vibrate && navigator.vibrate(18); } catch (_) {}
            spawnShockwave(card.cx, card.cy, card.accent || "#22d3ee", 64);
            onCardTreeCb(card.id);
          }
        }, 450);
      }
    } else if (pointers.size === 2) {
      clearLongPress();
      const pts = Array.from(pointers.values());
      pinchStart = {
        dist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        scale: cam.scale,
        mid: { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 },
        cx: cam.x, cy: cam.y
      };
      dragStart = null;
    }
  }

  function onPointerMove(e) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinchStart && pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ns = Math.max(0.22, Math.min(2.2, pinchStart.scale * (dist / pinchStart.dist)));
      const wx = (pinchStart.mid.x - pinchStart.cx) / pinchStart.scale;
      const wy = (pinchStart.mid.y - pinchStart.cy) / pinchStart.scale;
      cam.scale = ns;
      cam.x = pinchStart.mid.x - wx * ns;
      cam.y = pinchStart.mid.y - wy * ns;
      return;
    }

    if (dragStart && pointers.size === 1) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      dragStart.moved = Math.max(dragStart.moved, Math.hypot(dx, dy));
      if (dragStart.moved > 8) clearLongPress();
      if (dragStart.moved > 5) {
        cam.x = dragStart.cx + dx;
        cam.y = dragStart.cy + dy;
      }
      return;
    }

    const w = screenToWorld(e.clientX, e.clientY);
    const hit = hitTest(w.x, w.y);
    hoverItem = hit;
    const interactive = Boolean(hit && (
      hit.kind === "radar" ||
      hit.kind === "card" ||
      hit.kind === "store" ||
      hit.kind === "district_header" ||
      hit.kind === "radar_info" ||
      (hit.kind === "district" && E().canActivateDistrict(hit.id))
    ));
    canvas.style.cursor = interactive ? "pointer" : (dragStart ? "grabbing" : "grab");
    if (onHoverCb) onHoverCb(hit, e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    clearLongPress();
    const wasTap = !longPressFired && dragStart && dragStart.moved < 9 && pointers.size === 1;
    longPressFired = false;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0) dragStart = null;
    if (wasTap) {
      const w = screenToWorld(e.clientX, e.clientY);
      handleTap(hitTest(w.x, w.y), w.x, w.y);
    }
  }

  function handleTap(hit, wx, wy) {
    const eng = E();
    const aud = global.SSSA_V7_AUDIO;
    const st = eng.getSnapshot().state;

    if (st.activeTurn && st.activeTurn.phase === "sonar") {
      if (hit && hit.kind === "radar" && eng.scanStratum(hit.id)) aud && aud.playSonar();
      else { aud && aud.playError(); spawnShockwave(wx, wy, "#f43f5e", 26); }
      return;
    }

    if (!hit) {
      setSelected(null, true);
      return;
    }

    if (hit.kind === "store") {
      if (onResourceClickCb) onResourceClickCb();
      return;
    }

    // Evolve phase: tap card in active district opens full-frame detail; other district card opens too for peek
    if (st.activeTurn && st.activeTurn.phase === "evolve") {
      if (hit.kind === "card") {
        setSelected({ districtId: hit.card.district, cardId: hit.card.id }, true);
        aud && aud.playPulseHop();
        if (onCardOpenCb) onCardOpenCb(hit.card.id);
        else if (onCardTreeCb) onCardTreeCb(hit.card.id);
      }
      return;
    }

    // Idle phase
    if (hit.kind === "district_header") {
      if (eng.canActivateDistrict(hit.id)) {
        if (eng.activateDistrict(hit.id)) aud && aud.playActivate();
      } else {
        setSelected({ districtId: hit.id, cardId: null }, true);
        if (!st.over && !st.pendingReserveUnlock) aud && aud.playError();
      }
      return;
    }

    if (hit.kind === "card") {
      setSelected({ districtId: hit.card.district, cardId: hit.card.id }, true);
      if (cam.scale < 0.62) focusDistrict(hit.card.district, false);
      aud && aud.playPulseHop();
      if (onCardOpenCb) onCardOpenCb(hit.card.id);
      return;
    }

    if (hit.kind === "radar_info") {
      setSelected({ districtId: "extracteur", cardId: null }, true);
      if (cam.scale < 0.62) focusDistrict("extracteur", false);
      aud && aud.playPulseHop();
      return;
    }

    if (hit.kind === "district") {
      setSelected({ districtId: hit.id, cardId: null }, true);
      if (cam.scale < 0.62) focusDistrict(hit.id, false);
      aud && aud.playPulseHop();
    }
  }

  function onWheel(e) {
    e.preventDefault();
    cam.animating = false;
    const nextScale = Math.max(0.22, Math.min(2.2, cam.scale * (e.deltaY < 0 ? 1.12 : 0.89)));
    const wx = (e.clientX - cam.x) / cam.scale;
    const wy = (e.clientY - cam.y) / cam.scale;
    cam.scale = nextScale;
    cam.x = e.clientX - wx * nextScale;
    cam.y = e.clientY - wy * nextScale;
  }

  // ==================== LOOP ====================
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    elapsed += dt;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    if (cam.animating) {
      const k = 1 - Math.exp(-8 * dt);
      cam.x += (cam.tx - cam.x) * k;
      cam.y += (cam.ty - cam.y) * k;
      cam.scale += (cam.tscale - cam.scale) * k;
      if (Math.abs(cam.tx - cam.x) < 0.5 && Math.abs(cam.ty - cam.y) < 0.5 && Math.abs(cam.tscale - cam.scale) < 0.002) {
        cam.x = cam.tx; cam.y = cam.ty; cam.scale = cam.tscale; cam.animating = false;
      }
    }
    for (const wl of warpLines) wl.head = (wl.head + dt * Math.abs(wl.speed) * 0.25) % 1;
    const w = D().WORLD.w, h = D().WORLD.h;
    for (const m of motes) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y < 0) { m.y = h; m.x = Math.random() * w; }
      if (m.x < 0) m.x = w; if (m.x > w) m.x = 0;
    }
    for (const k of Object.keys(cardFlashes)) {
      cardFlashes[k] = Math.max(0, cardFlashes[k] - dt * 1.9);
      if (cardFlashes[k] <= 0) delete cardFlashes[k];
    }
    for (let i = comets.length - 1; i >= 0; i--) {
      comets[i].t += dt * comets[i].speed;
      if (comets[i].t >= 1) comets.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * (1 - Math.exp(-7 * dt)) + 30 * dt;
      sw.a -= dt * 1.5;
      if (sw.a <= 0) shockwaves.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === "spark") { p.vx *= 0.92; p.vy *= 0.92; }
      else if (p.kind === "glyph") { p.vx += 38 * dt; p.vy -= 10 * dt; }
    }
  }

  function pillPath(x, y, w, h, rad) {
    const rr = Math.min(rad, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // ==================== DRAW ====================
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Deep cosmic Main-Alien-V6 backdrop
    const grad = ctx.createRadialGradient(vw * 0.45, vh * 0.48, 30, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.82);
    grad.addColorStop(0, "#102233");
    grad.addColorStop(0.52, "#09131d");
    grad.addColorStop(1, "#05090f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    drawWarpLines();

    ctx.save();
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.scale, cam.scale);

    drawHexBackdrop();
    drawMotes();

    const snap = E().getSnapshot();
    const st = snap.state;
    const activeDistId = st.activeTurn ? st.activeTurn.districtId : null;

    // Cross-district synergy filaments underneath cards for crisp layering
    for (const link of D().LINKS) drawCrossLink(link, st);

    for (const d of D().DISTRICTS) {
      const dim = Boolean(activeDistId && activeDistId !== d.id);
      drawDistrict(d, st, dim);
    }

    for (const g of Object.values(D().GAUGES)) {
      const dim = Boolean(activeDistId && activeDistId !== g.district);
      drawGaugeHex(g, st.gauges[g.id], dim);
    }
    for (const w of Object.values(D().WAREHOUSES)) {
      const dim = Boolean(activeDistId && activeDistId !== w.district);
      drawWarehouseHex(w, st.warehouses[w.id], dim);
    }

    drawRadar(snap, Boolean(activeDistId && activeDistId !== "extracteur"));

    for (const c of D().CARDS) {
      const dim = Boolean(activeDistId && activeDistId !== c.district);
      drawCardHex(c, snap, dim);
    }

    drawComets();
    drawShockwaves();
    drawParticles();

    ctx.restore();
  }

  function drawWarpLines() {
    ctx.save();
    ctx.lineCap = "round";
    for (const wl of warpLines) {
      const segs = 36;
      const y0 = vh * wl.yBase;
      ctx.strokeStyle = wl.color;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const x0 = t0 * vw, x1 = t1 * vw;
        ctx.lineWidth = 0.8 + pressure((t0 - wl.head + 1) % 1) * 3.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + Math.sin(x0 * wl.freq + elapsed * wl.speed + wl.phase) * wl.amp);
        ctx.lineTo(x1, y0 + Math.sin(x1 * wl.freq + elapsed * wl.speed + wl.phase) * wl.amp);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHexBackdrop() {
    const world = D().WORLD;
    const r = 92;
    const dx = r * Math.sqrt(3);
    const dy = r * 1.5;

    ctx.save();
    ctx.strokeStyle = "rgba(34,211,238,0.036)";
    ctx.lineWidth = 1.2;
    for (let row = -1; row * dy <= world.h + r; row++) {
      const y = row * dy;
      const off = (row % 2 === 0) ? 0 : dx * 0.5;
      for (let col = -1; col * dx <= world.w + dx; col++) {
        const x = col * dx + off;
        G().hexPath(ctx, x, y, r - 2);
        ctx.stroke();
      }
    }

    // Zigzag hexagonal Face A / Face B frontier along the exact shared honeycomb channel
    ctx.strokeStyle = "rgba(245,166,35,0.34)";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([12, 10]);
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(1296.5, 110);
    ctx.lineTo(1296.5, 578);
    ctx.lineTo(1602.5, 755);
    ctx.lineTo(1602.5, 1215);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(245,166,35,0.36)";
    ctx.font = "900 15px ui-sans-serif, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("FACE A · STATION", 1270, 92);
    ctx.textAlign = "left";
    ctx.fillText("FACE B · PORTAILS", 1324, 92);
    ctx.restore();
  }

  function drawMotes() {
    ctx.save();
    for (const m of motes) {
      ctx.globalAlpha = m.a;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDistrict(d, st, dim) {
    const dcx = d.center.x;
    const dcy = d.center.y;
    const isActive = Boolean(st.activeTurn && st.activeTurn.districtId === d.id);
    const isSel = selected.districtId === d.id;
    const canAct = E().canActivateDistrict(d.id);
    const isHover = hoverItem && hoverItem.districtId === d.id;
    const usedCount = st.sockets[d.id] || 0;

    ctx.save();
    if (dim) ctx.globalAlpha = 0.42;

    // Large soft hex territory halo
    G().hexPath(ctx, dcx, dcy, d.radius);
    const bg = ctx.createRadialGradient(dcx, dcy, 30, dcx, dcy, d.radius);
    bg.addColorStop(0, d.accent + (isActive ? "26" : isSel ? "1e" : "10"));
    bg.addColorStop(0.72, "rgba(10,18,28,0.62)");
    bg.addColorStop(1, "rgba(6,10,16,0.36)");
    ctx.fillStyle = bg;
    ctx.fill();

    // Subtle atmospheric district illustration inside the hex territory
    if (A() && typeof A().drawDistrictBg === "function") {
      ctx.save();
      ctx.clip();
      A().drawDistrictBg(ctx, d.id, dcx - d.radius, dcy - d.radius, d.radius * 2, d.radius * 2, d.accent, isActive);
      ctx.restore();
    }

    // Territory rim
    G().hexPath(ctx, dcx, dcy, d.radius);
    ctx.strokeStyle = isActive
      ? d.accent
      : (isSel ? "#22d3ee" : (canAct && isHover ? d.accent : (canAct ? d.accent + "66" : "rgba(239,231,214,0.14)")));
    ctx.lineWidth = isActive ? 4 : (isSel ? 3 : (canAct && isHover ? 2.6 : 1.6));
    if (isActive && vw > 920) {
      ctx.shadowColor = d.accent;
      ctx.shadowBlur = 28;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Floating District Header Pill + 6 mini-hex IPH sockets
    const hp = getHeaderPillRect(d);
    pillPath(hp.x, hp.y, hp.w, hp.h, 22);
    ctx.fillStyle = isActive ? "rgba(14,28,40,0.96)" : "rgba(8,14,22,0.92)";
    ctx.fill();
    ctx.strokeStyle = isActive ? d.accent : (isSel ? "#22d3ee" : (canAct && isHover ? d.accent : d.accent + "72"));
    ctx.lineWidth = isActive ? 2.6 : (isSel || isHover ? 2.2 : 1.6);
    ctx.stroke();

    G().drawGlyph(ctx, d.glyph, hp.x + 22, hp.cy, 12.5, { glow: canAct || isActive ? 8 : 0 });
    ctx.fillStyle = isActive ? d.accent : "#f1f5f9";
    ctx.font = "900 13.5px ui-sans-serif, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(d.short || d.title, hp.x + 41, hp.cy);

    // 6 miniature hexagonal IPH sockets
    const sx0 = hp.x + hp.w - 115;
    for (let i = 0; i < d.maxSockets; i++) {
      const sx = sx0 + i * 19.2;
      const sy = hp.cy;
      const filled = i < usedCount;
      const isNext = i === usedCount && canAct;
      const sr = isNext ? 9.4 + Math.sin(elapsed * 5) * 1.0 : 8.2;
      G().hexPath(ctx, sx, sy, sr);
      if (filled) {
        ctx.fillStyle = d.accent;
        ctx.fill();
        ctx.strokeStyle = "#070b10";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (isNext) {
        ctx.fillStyle = d.accent + "2d";
        ctx.fill();
        ctx.strokeStyle = d.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(4,8,14,0.75)";
        ctx.fill();
        ctx.strokeStyle = "rgba(239,231,214,0.22)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCardHex(card, snap, dim) {
    const st = snap.state;
    const cx = card.cx;
    const cy = card.cy;
    const r = card.r;
    const sid = st.cardStages[card.id] || card.start;
    const stg = card.stages[sid] || card.stages[card.start];
    const lvl = stg.level || 0;
    const maxLvl = Math.max(...Object.values(card.stages).map((s) => s.level || 0));
    const inEvoMode = Boolean(st.activeTurn && st.activeTurn.phase === "evolve" && st.activeTurn.districtId === card.district);
    const hasAffEvo = inEvoMode && (stg.next || []).some((edge) => E().canEvolveEdge(card.id, edge));
    const isSel = selected.cardId === card.id;
    const isHover = hoverItem && hoverItem.kind === "card" && hoverItem.id === card.id;
    const flash = cardFlashes[card.id] || 0;

    ctx.save();
    if (dim) ctx.globalAlpha = 0.40;

    // Soft drop shadow
    ctx.save();
    G().hexPath(ctx, cx, cy + 5, r + 1);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    ctx.restore();

    // Pulsing lime outer ring if evolvable right now!
    if (hasAffEvo) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
      G().hexPath(ctx, cx, cy, r + 6 + pulse * 3);
      ctx.strokeStyle = `rgba(132,204,22,${0.48 + pulse * 0.45})`;
      ctx.lineWidth = 3.2;
      if (vw > 920) {
        ctx.shadowColor = "#84cc16";
        ctx.shadowBlur = 18;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Selected cyan double hex ring
    if (isSel) {
      G().hexPath(ctx, cx, cy, r + 5);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      if (vw > 920) {
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Clipped artwork inside the hexagon
    ctx.save();
    G().hexPath(ctx, cx, cy, r);
    ctx.clip();

    ctx.fillStyle = "#080f18";
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    A().drawCardArt(ctx, card.id, sid, cx - r, cy - r, r * 2, r * 2, elapsed, card.accent);

    // Subtle dark gradient top & bottom bands for crystal-clear readability
    const topBand = ctx.createLinearGradient(cx, cy - r, cx, cy - r * 0.42);
    topBand.addColorStop(0, "rgba(5,9,15,0.88)");
    topBand.addColorStop(1, "rgba(5,9,15,0)");
    ctx.fillStyle = topBand;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 0.58);

    const botBand = ctx.createLinearGradient(cx, cy + r * 0.12, cx, cy + r);
    botBand.addColorStop(0, "rgba(5,9,15,0)");
    botBand.addColorStop(0.26, "rgba(5,9,15,0.86)");
    botBand.addColorStop(1, "rgba(5,9,15,0.96)");
    ctx.fillStyle = botBand;
    ctx.fillRect(cx - r, cy + r * 0.12, r * 2, r * 0.88);

    // Single clean top apex pill: level pastilles (dots) + optional ★VP (NO "N0/N1" text!)
    const k = r / 130;
    const dotCount = maxLvl + 1;
    const dotR = 4.2 * Math.max(0.88, k);
    const dotGap = 12.5 * Math.max(0.88, k);
    const dotsW = (dotCount - 1) * dotGap + dotR * 2;
    const hasVp = stg.vp > 0;
    const vpW = hasVp ? 36 * Math.max(0.9, k) : 0;
    const tagW = dotsW + vpW + 20 * Math.max(0.9, k);
    const tagH = 24 * Math.max(0.88, k);
    const tagY = cy - r + 18;

    pillPath(cx - tagW * 0.5, tagY, tagW, tagH, tagH * 0.5);
    ctx.fillStyle = "rgba(6,11,18,0.90)";
    ctx.fill();
    ctx.strokeStyle = card.accent + "bb";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const pillMidY = tagY + tagH * 0.5;
    const dotsStartX = hasVp
      ? cx - tagW * 0.5 + 10 * Math.max(0.9, k) + dotR
      : cx - (dotCount - 1) * dotGap * 0.5;
    for (let i = 0; i < dotCount; i++) {
      ctx.beginPath();
      ctx.arc(dotsStartX + i * dotGap, pillMidY, dotR, 0, Math.PI * 2);
      ctx.fillStyle = i <= lvl ? card.accent : "rgba(239,231,214,0.28)";
      ctx.fill();
    }
    if (hasVp) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = `900 ${(13.5 * Math.max(0.88, k)).toFixed(1)}px ui-sans-serif, -apple-system, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`★${stg.vp}`, cx + tagW * 0.5 - 9, pillMidY + 0.5);
    }

    // Card title inside lower glass band (enlarged for crisp readability)
    ctx.save();
    ctx.fillStyle = "#fffdf8";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 6;
    ctx.font = `900 ${(14.5 * Math.max(0.86, k)).toFixed(1)}px ui-sans-serif, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(card.title, cx, cy + r * 0.31);
    ctx.restore();

    // Production strip (enlarged glyphs + counts)
    const prodItems = [];
    for (const [pk, v] of Object.entries(stg.gain || {})) if (v > 0) prodItems.push({ k: pk, v });
    if (stg.probe) prodItems.push({ k: "probe", v: stg.probe });
    const prodY = cy + r * 0.53;
    const spacing = (prodItems.length >= 3 ? 46 : 54) * Math.max(0.86, k);
    let px = cx - (prodItems.length - 1) * spacing * 0.5;
    for (const it of prodItems) {
      ctx.fillStyle = "#bef264";
      ctx.font = `900 ${(16.5 * Math.max(0.86, k)).toFixed(1)}px ui-sans-serif, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`+${it.v}`, px - 2, prodY);
      G().drawGlyph(ctx, it.k, px + 11 * Math.max(0.86, k), prodY, 11 * Math.max(0.86, k), {});
      px += spacing;
    }

    // Bottom status chip (evolvable / perm bonus / max)
    const chipY = cy + r * 0.74;
    if (hasAffEvo) {
      const cw = 98 * Math.max(0.86, k);
      const ch = 22 * Math.max(0.88, k);
      pillPath(cx - cw * 0.5, chipY - ch * 0.5, cw, ch, ch * 0.5);
      ctx.fillStyle = "rgba(132,204,22,0.32)";
      ctx.fill();
      ctx.strokeStyle = "#84cc16";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#bef264";
      ctx.font = `900 ${(11.5 * Math.max(0.88, k)).toFixed(1)}px ui-sans-serif, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("▲ ÉVOLUER", cx, chipY);
    } else if (stg.permLabel) {
      ctx.fillStyle = "#fde68a";
      ctx.font = `900 ${(11.5 * Math.max(0.88, k)).toFixed(1)}px ui-sans-serif, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`★ ${stg.permLabel}`, cx, chipY);
    } else if (!stg.next || !stg.next.length) {
      ctx.fillStyle = "rgba(190,242,100,0.92)";
      ctx.font = `900 ${(11.5 * Math.max(0.88, k)).toFixed(1)}px ui-sans-serif, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★ MAX", cx, chipY);
    }

    ctx.restore();

    // Beveled hex rim
    G().hexPath(ctx, cx, cy, r);
    ctx.strokeStyle = flash > 0.05
      ? "#ffffff"
      : (isSel ? "#22d3ee" : (hasAffEvo ? "#84cc16" : (isHover ? "#f8fafc" : card.accent + (lvl >= 2 ? "cc" : "88"))));
    ctx.lineWidth = flash > 0.05 ? 4 : (isSel || hasAffEvo ? 2.6 : (lvl >= 2 ? 2.6 : 1.9));
    ctx.stroke();

    ctx.restore();
  }

  function drawCrossLink(link, st) {
    const a = cardCenter(link.fromCard);
    const b = cardCenter(link.toCard);
    const unlocked = Boolean(st.unlockedLinks[link.id]);
    ctx.save();
    if (unlocked) {
      strokeCurve(a, b, link.color, 3.2, [10, 8], 0.85, true);
      strokeCurve(a, b, link.color, 9, null, 0.14, true);
    } else {
      strokeCurve(a, b, link.color, 1.8, [4, 10], 0.28, true);
    }
    ctx.restore();
  }

  function drawSlotDot(x, y, r, status, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (status === "filled") {
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (status === "spent") {
      ctx.strokeStyle = "rgba(239,231,214,0.28)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.65, y - r * 0.65); ctx.lineTo(x + r * 0.65, y + r * 0.65);
      ctx.moveTo(x + r * 0.65, y - r * 0.65); ctx.lineTo(x - r * 0.65, y + r * 0.65);
      ctx.stroke();
    } else {
      ctx.strokeStyle = color + "58";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGaugeHex(gDef, gState, dim) {
    const cx = gDef.cx;
    const cy = gDef.cy;
    const r = gDef.r;
    const def = G().get(gDef.res);
    const slots = gState ? gState.slots : [];
    const isHover = hoverItem && hoverItem.kind === "store" && hoverItem.id === gDef.id;

    ctx.save();
    if (dim) ctx.globalAlpha = 0.42;

    G().hexPath(ctx, cx, cy, r);
    ctx.fillStyle = "rgba(7,14,22,0.94)";
    ctx.fill();
    ctx.strokeStyle = isHover ? "#f8fafc" : def.color + "aa";
    ctx.lineWidth = isHover ? 2.6 : 2;
    ctx.stroke();

    G().drawGlyph(ctx, gDef.res, cx, cy - 26, 16, { glow: 8 });
    const gLabel = gDef.res === "strati" ? "TAMPON"
      : gDef.res === "animal" ? "FAUNE"
      : gDef.res === "xeno" ? "XÉNO"
      : gDef.res === "artefact" ? "RELIQ."
      : "FLORE";
    ctx.fillStyle = def.color;
    ctx.font = "900 11.5px ui-sans-serif, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(gLabel, cx, cy - 1);

    const gap = slots.length <= 2 ? 28 : (slots.length === 3 ? 26 : 23);
    const x0 = cx - ((slots.length - 1) * gap) * 0.5;
    for (let i = 0; i < slots.length; i++) {
      drawSlotDot(x0 + i * gap, cy + 25, 8.5, slots[i], def.color);
    }
    ctx.restore();
  }

  function drawWarehouseHex(wDef, wState, dim) {
    const cx = wDef.cx;
    const cy = wDef.cy;
    const r = wDef.r;
    const isHover = hoverItem && hoverItem.kind === "store" && hoverItem.id === wDef.id;

    ctx.save();
    if (dim) ctx.globalAlpha = 0.42;

    G().hexPath(ctx, cx, cy, r);
    ctx.fillStyle = "rgba(11,15,28,0.95)";
    ctx.fill();
    ctx.strokeStyle = isHover ? "#f8fafc" : "rgba(167,139,250,0.78)";
    ctx.lineWidth = isHover ? 2.6 : 2;
    ctx.stroke();

    ctx.fillStyle = "#c4b5fd";
    ctx.font = "900 11px ui-sans-serif, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ENTREPÔT", cx, cy - 37);

    wDef.cols.forEach((col, ci) => {
      const colX = cx + (ci - 1) * 34;
      const def = G().get(col.res);
      G().drawGlyph(ctx, col.res, colX, cy - 14, 10.5, {});
      const slots = wState && wState.cols[col.res] ? wState.cols[col.res] : [];
      for (let i = 0; i < slots.length; i++) {
        drawSlotDot(colX, cy + 8 + i * 16, 6.2, slots[i], def.color);
      }
    });
    ctx.restore();
  }

  function drawRadar(snap, dim) {
    const rc = D().RADAR_CENTER;
    const st = snap.state;
    const awaiting = Boolean(st.activeTurn && st.activeTurn.phase === "sonar");
    const openSet = new Set(snap.openRadarIds || []);
    const affSet = new Set(snap.affordableRadarIds || []);

    ctx.save();
    if (dim && !awaiting) ctx.globalAlpha = 0.42;

    const bg = ctx.createRadialGradient(rc.x, rc.y, 10, rc.x, rc.y, rc.outerR + 8);
    bg.addColorStop(0, "rgba(34,211,238,0.14)");
    bg.addColorStop(1, "rgba(6,12,20,0.90)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(rc.x, rc.y, rc.outerR + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = awaiting ? "rgba(34,211,238,0.68)" : "rgba(34,211,238,0.28)";
    ctx.lineWidth = awaiting ? 2.4 : 1.3;
    for (const rr of [39, 86, rc.outerR + 6]) {
      ctx.beginPath();
      ctx.arc(rc.x, rc.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sweeping sonar cone
    ctx.save();
    ctx.translate(rc.x, rc.y);
    ctx.rotate(elapsed * (awaiting ? 2.2 : 0.7));
    const cone = ctx.createLinearGradient(0, 0, rc.outerR, 0);
    cone.addColorStop(0, awaiting ? "rgba(34,211,238,0.32)" : "rgba(34,211,238,0.12)");
    cone.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rc.outerR + 4, -0.45, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(34,211,238,0.65)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(rc.outerR + 4, 0);
    ctx.stroke();
    ctx.restore();

    for (const c of D().RADAR_CELLS) {
      const scanned = Boolean(st.radarScanned[c.id]);
      const isOpen = openSet.has(c.id);
      const isTarget = awaiting && isOpen && affSet.has(c.id);
      const isHover = hoverItem && hoverItem.id === c.id;
      ctx.save();
      G().hexPath(ctx, c.x, c.y, c.r + (isTarget && isHover ? 2.5 : 0));
      if (scanned) {
        ctx.fillStyle = "rgba(132,204,22,0.16)";
        ctx.strokeStyle = "rgba(132,204,22,0.58)";
        ctx.lineWidth = 1.5;
      } else if (isTarget) {
        const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5 + c.idx);
        ctx.fillStyle = `rgba(34,211,238,${0.18 + pulse * 0.2})`;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 12 + pulse * 10;
      } else if (isOpen) {
        ctx.fillStyle = "rgba(18,30,46,0.9)";
        ctx.strokeStyle = "rgba(34,211,238,0.45)";
        ctx.lineWidth = 1.6;
      } else {
        ctx.fillStyle = "rgba(7,11,16,0.78)";
        ctx.strokeStyle = "rgba(239,231,214,0.14)";
        ctx.lineWidth = 1.2;
      }
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (scanned) {
        ctx.strokeStyle = "#84cc16";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(c.x - 5.5, c.y);
        ctx.lineTo(c.x - 1, c.y + 4.5);
        ctx.lineTo(c.x + 6.5, c.y - 4.5);
        ctx.stroke();
      } else {
        const gEntries = Object.entries(c.gain || {});
        if (c.loreId && gEntries.length) {
          G().drawGlyph(ctx, gEntries[0][0], c.x - 6, c.y, 7.6, {});
          G().drawGlyph(ctx, "lore", c.x + 6.5, c.y, 7, {});
        } else if (gEntries.length >= 2) {
          G().drawGlyph(ctx, gEntries[0][0], c.x - 6.5, c.y, 7.6, {});
          G().drawGlyph(ctx, gEntries[1][0], c.x + 6.5, c.y, 7.6, {});
        } else if (gEntries.length === 1) {
          G().drawGlyph(ctx, gEntries[0][0], c.x, c.y, 9.5, { glow: isTarget ? 6 : 0 });
        }
        if (c.cost) {
          const ck = Object.keys(c.cost)[0];
          ctx.fillStyle = "#070b10";
          ctx.beginPath();
          ctx.arc(c.x, c.y + c.r - 2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#f43f5e";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          G().drawGlyph(ctx, ck, c.x, c.y + c.r - 2, 4.2, {});
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawComets() {
    ctx.save();
    ctx.lineCap = "round";
    for (const c of comets) {
      const a = { x: c.x0, y: c.y0 }, b = { x: c.x1, y: c.y1 };
      const cp = wireControlPoints(a, b, c.isArc);
      for (let i = 0; i < 12; i++) {
        const u0 = Math.max(0, c.t - 0.28 + (i / 12) * 0.28);
        const u1 = Math.max(0, c.t - 0.28 + ((i + 1) / 12) * 0.28);
        if (u1 <= 0 || u0 >= 1) continue;
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = (i + 1) / 12;
        ctx.lineWidth = 1.6 + pressure(((i + 1) / 12) * 0.5) * 6;
        ctx.beginPath();
        ctx.moveTo(evalCubic(a.x, cp.cx1, cp.cx2, b.x, u0), evalCubic(a.y, cp.cy1, cp.cy2, b.y, u0));
        ctx.lineTo(evalCubic(a.x, cp.cx1, cp.cx2, b.x, u1), evalCubic(a.y, cp.cy1, cp.cy2, b.y, u1));
        ctx.stroke();
      }
      const hx = evalCubic(a.x, cp.cx1, cp.cx2, b.x, Math.min(1, c.t));
      const hy = evalCubic(a.y, cp.cy1, cp.cy2, b.y, Math.min(1, c.t));
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff";
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawShockwaves() {
    ctx.save();
    for (const sw of shockwaves) {
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.a);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (const p of particles) {
      const a = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.kind === "spark") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "glyph") {
        G().drawGlyph(ctx, p.res, p.x, p.y, p.r * (0.85 + 0.35 * a), { glow: 12 });
      }
    }
    ctx.restore();
  }

  global.SSSA_V7_RENDERER = {
    init,
    resize,
    fitWorld,
    focusSector,
    focusDistrict,
    focusPoint,
    setSelected,
    getSelected,
    cyclePlayableDistrict,
    _getCamera() { return { ...cam }; }
  };
})(window);
