// Moteur vectoriel Web 100% Canvas 2D pour Rigs (IK, Look-At, Springs, Variantes, State Machine) et Cinématiques multi-plans.
(function () {
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  function clamp(v, mn, mx) {
    return v < mn ? mn : (v > mx ? mx : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function wrapDeg(a) {
    return ((((a + 180) % 360) + 360) % 360) - 180;
  }

  function lerpAngleDeg(a, b, t) {
    return a + wrapDeg(b - a) * t;
  }

  function solveCubicBezier(t, cx1, cy1, cx2, cy2) {
    const tc = clamp(t, 0, 1);
    if (tc <= 0) return 0;
    if (tc >= 1) return 1;
    let lo = 0, hi = 1, u = tc;
    for (let i = 0; i < 14; i++) {
      const inv = 1 - u;
      const x = 3 * inv * inv * u * cx1 + 3 * inv * u * u * cx2 + u * u * u;
      if (Math.abs(x - tc) < 0.0005) break;
      if (x < tc) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
    const invU = 1 - u;
    return 3 * invU * invU * u * cy1 + 3 * invU * u * u * cy2 + u * u * u;
  }

  function evalEase(rawT, easeName, customBezier) {
    const t = clamp(rawT, 0, 1);
    switch (easeName) {
      case "hold":
        return t < 1 ? 0 : 1;
      case "linear":
        return t;
      case "easeIn":
        return t * t;
      case "easeOut":
        return 1 - (1 - t) * (1 - t);
      case "easeInOut":
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
      case "overshoot":
        return solveCubicBezier(t, 0.34, 1.56, 0.64, 1.0);
      case "anticipate":
        return solveCubicBezier(t, 0.68, -0.55, 0.27, 1.55);
      case "bounce": {
        const n1 = 7.5625, d1 = 2.75;
        if (t < 1 / d1) return n1 * t * t;
        if (t < 2 / d1) { const tb = t - 1.5 / d1; return n1 * tb * tb + 0.75; }
        if (t < 2.5 / d1) { const tc = t - 2.25 / d1; return n1 * tc * tc + 0.9375; }
        const td = t - 2.625 / d1;
        return n1 * td * td + 0.984375;
      }
      case "elastic": {
        if (t <= 0) return 0;
        if (t >= 1) return 1;
        return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
      }
      default:
        if (Array.isArray(customBezier) && customBezier.length >= 4) {
          return solveCubicBezier(t, Number(customBezier[0]), Number(customBezier[1]), Number(customBezier[2]), Number(customBezier[3]));
        }
        return t;
    }
  }

  function sampleTrackKeys(keys, frame, defaults) {
    if (!Array.isArray(keys) || !keys.length) return Object.assign({}, defaults);
    if (keys.length === 1) {
      const out = Object.assign({}, defaults);
      const k0 = keys[0] || {};
      for (const k of Object.keys(defaults)) {
        if (k0[k] !== undefined) out[k] = Number(k0[k]);
      }
      return out;
    }
    let prev = keys[0], next = keys[keys.length - 1];
    if (frame <= Number(prev.f || 0)) next = prev;
    else if (frame >= Number(next.f || 0)) prev = next;
    else {
      for (let i = 0; i < keys.length - 1; i++) {
        const ka = keys[i], kb = keys[i + 1];
        if (frame >= Number(ka.f || 0) && frame <= Number(kb.f || 0)) {
          prev = ka; next = kb; break;
        }
      }
    }
    const fa = Number(prev.f || 0), fb = Number(next.f || 0);
    const span = fb - fa;
    const rawT = span > 0.0001 ? clamp((frame - fa) / span, 0, 1) : 0;
    const t = evalEase(rawT, prev.ease || "easeInOut", prev.bezier);
    const out = {};
    for (const k of Object.keys(defaults)) {
      const va = prev[k] !== undefined ? Number(prev[k]) : Number(defaults[k]);
      const vb = next[k] !== undefined ? Number(next[k]) : Number(defaults[k]);
      out[k] = k === "rot" ? lerpAngleDeg(va, vb, t) : lerp(va, vb, t);
    }
    return out;
  }

  // 2D Affine matrix helpers: [a, b, c, d, tx, ty]
  function matMul(m1, m2) {
    return [
      m1[0] * m2[0] + m1[2] * m2[1],
      m1[1] * m2[0] + m1[3] * m2[1],
      m1[0] * m2[2] + m1[2] * m2[3],
      m1[1] * m2[2] + m1[3] * m2[3],
      m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
      m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
    ];
  }

  function matFromTR(x, y, rotDeg, sx, sy) {
    const r = rotDeg * DEG;
    const cs = Math.cos(r), sn = Math.sin(r);
    return [cs * sx, sn * sx, -sn * sy, cs * sy, x, y];
  }

  function matApply(m, px, py) {
    return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]];
  }

  function matInv(m) {
    const det = m[0] * m[3] - m[1] * m[2];
    if (Math.abs(det) < 1e-8) return [1, 0, 0, 1, 0, 0];
    const id = 1 / det;
    return [
      m[3] * id, -m[1] * id,
      -m[2] * id, m[0] * id,
      (m[2] * m[5] - m[3] * m[4]) * id,
      (m[1] * m[4] - m[0] * m[5]) * id,
    ];
  }

  function roundedRectPts(w, h, r) {
    const hw = w * 0.5, hh = h * 0.5;
    const cr = Math.min(r, Math.min(hw, hh));
    if (cr <= 0.5) return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    const pts = [];
    const segs = 6;
    const corners = [
      [hw - cr, -hh + cr, -Math.PI * 0.5, 0],
      [hw - cr, hh - cr, 0, Math.PI * 0.5],
      [-hw + cr, hh - cr, Math.PI * 0.5, Math.PI],
      [-hw + cr, -hh + cr, Math.PI, Math.PI * 1.5],
    ];
    for (const [cx, cy, a0, a1] of corners) {
      for (let i = 0; i <= segs; i++) {
        const a = a0 + (a1 - a0) * (i / segs);
        pts.push([cx + Math.cos(a) * cr, cy + Math.sin(a) * cr]);
      }
    }
    return pts;
  }

  function ellipsePts(rx, ry, segs = 28) {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (TAU * i) / segs;
      pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    return pts;
  }

  function bezierPts(nodes, closed, segs = 12) {
    const pts = [];
    const n = Array.isArray(nodes) ? nodes.length : 0;
    if (n < 2) return pts;
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = nodes[i], b = nodes[(i + 1) % n];
      const p0x = Number(a.x || 0), p0y = Number(a.y || 0);
      const p1x = p0x + Number(a.outX || 0), p1y = p0y + Number(a.outY || 0);
      const p3x = Number(b.x || 0), p3y = Number(b.y || 0);
      const p2x = p3x + Number(b.inX || 0), p2y = p3y + Number(b.inY || 0);
      for (let s = 0; s < segs; s++) {
        const t = s / segs, u = 1 - t;
        const u2 = u * u, t2 = t * t;
        pts.push([
          u2 * u * p0x + 3 * u2 * t * p1x + 3 * u * t2 * p2x + t2 * t * p3x,
          u2 * u * p0y + 3 * u2 * t * p1y + 3 * u * t2 * p2y + t2 * t * p3y,
        ]);
      }
    }
    if (!closed) {
      const last = nodes[n - 1];
      pts.push([Number(last.x || 0), Number(last.y || 0)]);
    }
    return pts;
  }

  function resolveColorToken(str, palette) {
    if (!str) return "";
    if (str === "$tint") return palette.tint || "#6be5b8";
    if (str === "$suit" || str === "$suitColor") return palette.suit || "#355070";
    if (str === "$accent" || str === "$accentColor") return palette.accent || "#ffd32a";
    return str;
  }

  function drawShape(c, sh, palette) {
    const stype = sh.type || "rect";
    let closed = true;
    let pts = [];
    if (stype === "rect") {
      const w = Number(sh.w || 36), h = Number(sh.h || 36);
      pts = roundedRectPts(w, h, Number(sh.rx || 0));
    } else if (stype === "ellipse") {
      pts = ellipsePts(Number(sh.rx || 18), Number(sh.ry || 18), 28);
    } else if (stype === "capsule") {
      const w = Number(sh.w || 16), h = Number(sh.h || 32);
      pts = roundedRectPts(w, h, Math.min(w, h) * 0.5);
    } else if (stype === "polygon") {
      closed = sh.closed !== false;
      pts = Array.isArray(sh.pts) ? sh.pts.map((p) => [Number(p[0] || 0), Number(p[1] || 0)]) : [];
    } else if (stype === "bezier") {
      closed = sh.closed !== false;
      pts = bezierPts(sh.nodes || [], closed, 14);
    }
    if (pts.length < 2) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (closed && pts.length >= 3) c.closePath();
    const fill = resolveColorToken(sh.fill || "", palette);
    if (closed && pts.length >= 3 && fill) {
      c.fillStyle = fill;
      c.fill();
    }
    const stroke = resolveColorToken(sh.stroke || "", palette);
    const strokeW = Number(sh.strokeW || 0);
    if (stroke && strokeW > 0.1) {
      c.strokeStyle = stroke;
      c.lineWidth = strokeW;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.stroke();
    }
  }

  function moodSlotDefaults(mood) {
    switch (mood) {
      case "heureux": return { slot_eyes: "happy_arc", slot_mouth: "smile" };
      case "panique": return { slot_eyes: "wide_shock", slot_mouth: "panic_scream" };
      case "malicieux": return { slot_eyes: "smug", slot_mouth: "smug_grin" };
      case "etourdi": return { slot_eyes: "dizzy", slot_mouth: "tongue_silly" };
      case "curieux": return { slot_eyes: "normal", slot_mouth: "surprised_o" };
      default: return {};
    }
  }

  function propagateBones(bones, boneLocal, boneWorld) {
    for (const b of bones) {
      if (!b || !b.id) continue;
      const tr = boneLocal[b.id];
      const lxf = matFromTR(tr.x, tr.y, tr.rot, tr.sx, tr.sy);
      boneWorld[b.id] = b.parent && boneWorld[b.parent] ? matMul(boneWorld[b.parent], lxf) : lxf;
    }
  }

  function boneTipLocal(bone, childByParent) {
    if (bone.tipX !== undefined || bone.tipY !== undefined) {
      return [Number(bone.tipX || 0), Number(bone.tipY || 0)];
    }
    const kids = childByParent[bone.id] || [];
    if (kids.length === 1) {
      const cx = Number(kids[0].x || 0), cy = Number(kids[0].y || 0);
      if (Math.hypot(cx, cy) > 2) return [cx, cy];
    }
    return [0, Number(bone.length || 24)];
  }

  function evaluateRig(rig, state = {}) {
    const variants = Array.isArray(rig.variants) ? rig.variants : [];
    const variantDict = variants.find((v) => v && v.id === state.variantId) || variants[0] || {};
    const basePal = rig.palette || {};
    const varPal = variantDict.palette || {};
    const rawTint = varPal.tint || basePal.tint || "#6be5b8";
    const palette = {
      tint: rawTint === "$tint" ? (state.tint || "#6be5b8") : (state.tintOverride || rawTint),
      suit: varPal.suitColor || basePal.suitColor || "#355070",
      accent: varPal.accentColor || basePal.accentColor || "#ffd32a",
    };

    const clips = rig.clips || {};
    let clipId = state.clipId || "";
    if (!clips[clipId]) clipId = Object.keys(clips)[0] || "";
    const clip = clips[clipId] || {};
    const clipDur = Math.max(1, Number(clip.duration || 60));
    let frame = Number(state.frame || 0);
    frame = clip.loop !== false ? (((frame % clipDur) + clipDur) % clipDur) : clamp(frame, 0, clipDur);

    const blendClipId = state.blendClipId || "";
    const blendWeight = clamp(Number(state.blendWeight || 0), 0, 1);
    const blendClip = (blendWeight > 0.001 && blendClipId && clips[blendClipId]) ? clips[blendClipId] : null;
    const blendFrame = blendClip ? (frame / clipDur) * Math.max(1, Number(blendClip.duration || 60)) : frame;

    const boneScale = Number(variantDict.boneScale !== undefined ? variantDict.boneScale : 1);
    const squash = clamp(Number(state.squash || 0), -0.5, 0.8);
    const bones = Array.isArray(rig.bones) ? rig.bones : [];
    const boneById = {};
    const childByParent = {};
    for (const b of bones) {
      if (!b || !b.id) continue;
      boneById[b.id] = b;
      const p = b.parent || "";
      if (!childByParent[p]) childByParent[p] = [];
      childByParent[p].push(b);
    }

    const boneTracks = clip.boneTracks || {};
    const blendTracks = blendClip ? (blendClip.boneTracks || {}) : {};
    const boneLocal = {};

    for (const b of bones) {
      const defaults = {
        x: Number(b.x || 0), y: Number(b.y || 0), rot: Number(b.rot || 0),
        sx: b.sx !== undefined ? Number(b.sx) : 1,
        sy: b.sy !== undefined ? Number(b.sy) : 1,
      };
      let tr = boneTracks[b.id] && Array.isArray(boneTracks[b.id].keys)
        ? sampleTrackKeys(boneTracks[b.id].keys, frame, defaults)
        : Object.assign({}, defaults);
      if (blendClip) {
        const trB = blendTracks[b.id] && Array.isArray(blendTracks[b.id].keys)
          ? sampleTrackKeys(blendTracks[b.id].keys, blendFrame, defaults)
          : Object.assign({}, defaults);
        tr = {
          x: lerp(tr.x, trB.x, blendWeight),
          y: lerp(tr.y, trB.y, blendWeight),
          rot: lerpAngleDeg(tr.rot, trB.rot, blendWeight),
          sx: lerp(tr.sx, trB.sx, blendWeight),
          sy: lerp(tr.sy, trB.sy, blendWeight),
        };
      }
      if (b.id === "root") {
        tr.sx *= boneScale;
        tr.sy *= boneScale;
      }
      if (Math.abs(squash) > 0.001 && (b.id === "hips" || b.id === "torso" || b.id === "body")) {
        tr.sx *= (1 + squash * 0.35);
        tr.sy *= Math.max(0.45, 1 - squash * 0.30);
      }
      if (state.boneOverrides && state.boneOverrides[b.id]) {
        Object.assign(tr, state.boneOverrides[b.id]);
      }
      boneLocal[b.id] = tr;
    }

    const boneWorld = {};
    propagateBones(bones, boneLocal, boneWorld);

    // 2-Bone Analytical IK
    const ikChains = Array.isArray(rig.ikChains) ? rig.ikChains : [];
    const ikKeysMap = clip.ikKeys || {};
    const ikTargets = {};
    for (const ch of ikChains) {
      if (!ch || !Array.isArray(ch.bones) || ch.bones.length < 2) continue;
      const upId = ch.bones[0], loId = ch.bones[1];
      if (!boneById[upId] || !boneById[loId]) continue;
      const upB = boneById[upId], loB = boneById[loId];
      const upXf = boneWorld[upId], loXf = boneWorld[loId];
      const effTip = boneTipLocal(loB, childByParent);
      const fkEff = matApply(loXf, effTip[0], effTip[1]);
      const def = { x: fkEff[0], y: fkEff[1], weight: Number(ch.weight || 0) };
      const sample = Array.isArray(ikKeysMap[ch.id]) ? sampleTrackKeys(ikKeysMap[ch.id], frame, def) : def;
      let tx = sample.x, ty = sample.y, weight = clamp(sample.weight, 0, 1);
      if (state.ikOverrides && state.ikOverrides[ch.id]) {
        const iov = state.ikOverrides[ch.id];
        if (iov.x !== undefined && iov.y !== undefined) { tx = iov.x; ty = iov.y; }
        if (iov.weight !== undefined) weight = clamp(iov.weight, 0, 1);
      }
      ikTargets[ch.id] = { x: tx, y: ty, weight, fkX: fkEff[0], fkY: fkEff[1] };
      if (weight > 0.001) {
        const p0x = upXf[4], p0y = upXf[5];
        const l1 = Math.max(2, Math.hypot(boneLocal[loId].x, boneLocal[loId].y));
        const l2 = Math.max(2, Math.hypot(effTip[0], effTip[1]));
        const axis1 = Math.atan2(boneLocal[loId].y, boneLocal[loId].x);
        const axis2 = Math.atan2(effTip[1], effTip[0]);
        const minD = Math.abs(l1 - l2) + 0.05;
        const maxD = Math.max(minD + 0.05, l1 + l2 - 0.05);
        const dist = clamp(Math.hypot(tx - p0x, ty - p0y), minD, maxD);
        const theta = Math.atan2(ty - p0y, tx - p0x);
        const alpha = Math.acos(clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1));
        const beta = Math.acos(clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1));
        const bend = (ch.bendDir !== undefined ? Number(ch.bendDir) : 1) >= 0 ? 1 : -1;
        const wd1 = theta + bend * alpha;
        const wd2 = wd1 - bend * (Math.PI - beta);
        const pXf = upB.parent && boneWorld[upB.parent] ? boneWorld[upB.parent] : [1, 0, 0, 1, 0, 0];
        const pRot = Math.atan2(pXf[1], pXf[0]);
        const ikRot1 = wrapDeg((wd1 - pRot - axis1) * RAD);
        const ikRot2 = wrapDeg((wd2 - (pRot + ikRot1 * DEG) - axis2) * RAD);
        boneLocal[upId].rot = lerpAngleDeg(boneLocal[upId].rot, ikRot1, weight);
        boneLocal[loId].rot = lerpAngleDeg(boneLocal[loId].rot, ikRot2, weight);
        propagateBones(bones, boneLocal, boneWorld);
      }
    }

    // Look-At
    const lookCfg = rig.lookAt || {};
    const lookEnabled = state.lookEnabled !== undefined ? Boolean(state.lookEnabled) : Boolean(lookCfg.enabled);
    const lookTarget = state.lookTarget || { x: 90, y: -70 };
    if (lookEnabled) {
      const headId = lookCfg.headBone || "head";
      if (boneWorld[headId]) {
        const hxf = boneWorld[headId];
        const dx = lookTarget.x - hxf[4], dy = lookTarget.y - hxf[5];
        const maxRot = Number(lookCfg.maxRot || 16);
        boneLocal[headId].rot += clamp(dy * 0.09 + dx * 0.04, -maxRot, maxRot);
        propagateBones(bones, boneLocal, boneWorld);
        const inv = matInv(boneWorld[headId]);
        const ldx = inv[0] * dx + inv[2] * dy;
        const ldy = inv[1] * dx + inv[3] * dy;
        const llen = Math.hypot(ldx, ldy);
        const maxOff = Number(lookCfg.maxOffset || 3.5);
        let ox = 0, oy = 0;
        if (llen > 0.01) {
          const mag = Math.min(llen * 0.035, maxOff);
          ox = (ldx / llen) * mag;
          oy = (ldy / llen) * mag;
        }
        for (const pid of (lookCfg.pupilBones || [])) {
          if (boneLocal[pid]) {
            boneLocal[pid].x += ox;
            boneLocal[pid].y += oy;
          }
        }
        propagateBones(bones, boneLocal, boneWorld);
      }
    }

    // Springs
    const springStrength = clamp(state.springStrength !== undefined ? Number(state.springStrength) : 1, 0, 2.5);
    const springs = Array.isArray(rig.springs) ? rig.springs : [];
    const dt = clamp(Number(state.dt || 0), 0, 0.05);
    if (springStrength > 0.001 && springs.length) {
      for (const sp of springs) {
        if (!sp || !sp.bone || !boneLocal[sp.bone] || !boneWorld[sp.bone]) continue;
        const wpos = boneWorld[sp.bone];
        let extraDeg = 0;
        if (state.springState && dt > 0.0001) {
          if (!state.springState[sp.bone]) {
            state.springState[sp.bone] = { angle: 0, vel: 0, lx: wpos[4], ly: wpos[5] };
          }
          const st = state.springState[sp.bone];
          const vx = (wpos[4] - st.lx) / dt;
          const vy = (wpos[5] - st.ly) / dt;
          st.lx = wpos[4];
          st.ly = wpos[5];
          const drive = clamp(-vx * 0.16 - vy * 0.08, -280, 280);
          const acc = -Number(sp.stiffness || 160) * st.angle - Number(sp.damping || 9) * st.vel + drive;
          st.vel += acc * dt;
          st.angle = clamp(st.angle + st.vel * dt, -38, 38);
          extraDeg = st.angle * springStrength;
        } else {
          extraDeg = Math.sin(frame * 0.24 + sp.bone.length) * 5 * springStrength;
        }
        boneLocal[sp.bone].rot += extraDeg;
      }
      propagateBones(bones, boneLocal, boneWorld);
    }

    // Resolve Slots
    const resolvedSlots = {};
    const varSlots = variantDict.slots || {};
    const clipSlotKeys = clip.slotKeys || {};
    const moodMap = moodSlotDefaults(state.mood || "");
    for (const sl of (rig.slots || [])) {
      if (!sl || !sl.id) continue;
      let att = sl.default || "";
      if (varSlots[sl.id] !== undefined) att = varSlots[sl.id];
      if (moodMap[sl.id] && sl.attachments && sl.attachments[moodMap[sl.id]] !== undefined) {
        att = moodMap[sl.id];
      }
      if (Array.isArray(clipSlotKeys[sl.id]) && clipSlotKeys[sl.id].length) {
        let bestF = -1e9, chosen = "";
        for (const sk of clipSlotKeys[sl.id]) {
          const kf = Number(sk.f || 0);
          if (kf <= frame + 0.001 && kf >= bestF) { bestF = kf; chosen = sk.attachment || ""; }
        }
        if (chosen) att = chosen;
      }
      resolvedSlots[sl.id] = att;
    }

    return { boneLocal, boneWorld, ikTargets, lookTarget, lookEnabled, resolvedSlots, palette, variant: variantDict, clipId, frame };
  }

  function drawRigPose(c, rig, pose, x = 0, y = 0, opts = {}) {
    const slots = (rig.slots || []).slice().sort((a, b) => Number(a.zIndex || 0) - Number(b.zIndex || 0));
    const scale = opts.scale !== undefined ? Number(opts.scale) : 1;
    const rot = Number(opts.rot || 0);
    const alpha = opts.alpha !== undefined ? Number(opts.alpha) : 1;
    const flipX = Boolean(opts.flipX);

    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    if (rot) c.rotate(rot * DEG);
    if (scale !== 1 || flipX) c.scale(flipX ? -scale : scale, scale);

    for (const sl of slots) {
      if (!sl || !sl.id) continue;
      const m = pose.boneWorld[sl.bone];
      if (!m) continue;
      const attName = pose.resolvedSlots[sl.id] || sl.default || "";
      if (!attName || attName === "none") continue;
      const shapes = sl.attachments && sl.attachments[attName];
      if (!Array.isArray(shapes)) continue;
      c.save();
      c.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      for (const sh of shapes) {
        if (!sh || sh.visible === false) continue;
        const sa = sh.alpha !== undefined ? Number(sh.alpha) : 1;
        if (sa <= 0.005) continue;
        c.save();
        c.globalAlpha *= sa;
        c.translate(Number(sh.x || 0), Number(sh.y || 0));
        if (sh.rot) c.rotate(Number(sh.rot) * DEG);
        const sx = sh.sx !== undefined ? Number(sh.sx) : 1;
        const sy = sh.sy !== undefined ? Number(sh.sy) : 1;
        if (sx !== 1 || sy !== 1) c.scale(sx, sy);
        drawShape(c, sh, pose.palette);
        c.restore();
      }
      c.restore();
    }

    if (opts.showBones) {
      for (const b of (rig.bones || [])) {
        const m = pose.boneWorld[b.id];
        if (!m) continue;
        const tip = [Number(b.tipX || 0), Number(b.tipY !== undefined ? b.tipY : (b.length || 24))];
        const p1 = matApply(m, tip[0], tip[1]);
        c.save();
        c.strokeStyle = b.color || "#4dd2ff";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(m[4], m[5]);
        c.lineTo(p1[0], p1[1]);
        c.stroke();
        c.fillStyle = "#ffd32a";
        c.beginPath();
        c.arc(m[4], m[5], 3.5, 0, TAU);
        c.fill();
        c.restore();
      }
    }
    c.restore();
  }

  // ============================================================
  // CINEMATICS RUNTIME
  // ============================================================
  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function totalDuration(cin) {
    let t = 0;
    for (const sh of (cin.shots || [])) t += Math.max(1, Number(sh.duration || 120));
    return Math.max(1, t);
  }

  function resolveGlobalFrame(cin, globalFrame) {
    const shots = Array.isArray(cin.shots) ? cin.shots : [];
    if (!shots.length) return { shotIdx: -1, shot: null, localFrame: 0, shotDuration: 1, nextShotIdx: -1, totalDuration: 1 };
    const tot = totalDuration(cin);
    const gf = ((globalFrame % tot) + tot) % tot;
    let acc = 0;
    for (let i = 0; i < shots.length; i++) {
      const sh = shots[i];
      const dur = Math.max(1, Number(sh.duration || 120));
      if (gf < acc + dur || i === shots.length - 1) {
        const lf = clamp(gf - acc, 0, dur);
        const trans = sh.transition || {};
        const rawTtype = trans.type || "cut";
        const ttype = (rawTtype === "fade_black" || rawTtype === "crossfade") ? "cut" : rawTtype;
        const tdur = Math.max(0, Number(trans.duration || 0));
        let outAlpha = 0;
        if (ttype !== "cut" && tdur > 0.5 && lf >= dur - tdur) {
          outAlpha = clamp((lf - (dur - tdur)) / tdur, 0, 1);
        }
        let inAlpha = 0, inType = "cut";
        if (i > 0) {
          const ptr = shots[i - 1].transition || {};
          const ptt = ptr.type || "cut";
          const ptd = Math.max(0, Number(ptr.duration || 0));
          if (ptt === "flash_white" && ptd > 0.5 && lf < ptd * 0.7) {
            inType = ptt;
            inAlpha = 1 - clamp(lf / (ptd * 0.7), 0, 1);
          }
        }
        return {
          shotIdx: i,
          shot: sh,
          localFrame: lf,
          shotStart: acc,
          shotDuration: dur,
          nextShotIdx: i + 1 < shots.length ? i + 1 : -1,
          totalDuration: tot,
          outAlpha,
          outType: ttype,
          inAlpha,
          inType,
        };
      }
      acc += dur;
    }
    return { shotIdx: 0, shot: shots[0], localFrame: 0, shotStart: 0, shotDuration: Math.max(1, Number(shots[0].duration || 120)), nextShotIdx: shots.length > 1 ? 1 : -1, totalDuration: tot, outAlpha: 0, outType: "cut", inAlpha: 0, inType: "cut" };
  }

  function sampleTrack(track, localFrame) {
    const sf = Number(track.startFrame || 0), ef = Number(track.endFrame !== undefined ? track.endFrame : 99999);
    const active = localFrame >= sf - 0.001 && localFrame <= ef + 0.001;
    const keys = Array.isArray(track.keys) ? track.keys : [];
    const out = sampleTrackKeys(keys, localFrame, {
      x: 0, y: 0, rot: 0, sx: 1, sy: 1, alpha: 1, lookX: 100, lookY: -40, clipSpeed: 1,
    });
    out.active = active;
    out.variant = track.variant || "";
    out.clip = track.clip || "";
    out.mood = track.mood || "";
    out.flipX = Boolean(track.flipX);
    let bestF = -1e9;
    for (const k of keys) {
      const kf = Number(k.f || 0);
      if (kf <= localFrame + 0.001 && kf >= bestF) {
        bestF = kf;
        if (k.variant !== undefined) out.variant = k.variant;
        if (k.clip !== undefined) out.clip = k.clip;
        if (k.mood !== undefined) out.mood = k.mood;
        if (k.flipX !== undefined) out.flipX = Boolean(k.flipX);
      }
    }
    return out;
  }

  function sampleParam(params, keys, localFrame, name, defVal) {
    const base = params[name] !== undefined ? Number(params[name]) : defVal;
    if (!Array.isArray(keys) || !keys.some((k) => k && k[name] !== undefined)) return base;
    return sampleTrackKeys(keys, localFrame, { [name]: base })[name];
  }

  function drawPoly(c, pts, fill, stroke, strokeW) {
    if (!pts.length) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke && strokeW > 0.1) { c.strokeStyle = stroke; c.lineWidth = strokeW; c.lineJoin = "round"; c.stroke(); }
  }

  function hash01(n, seed) {
    const x = Math.sin((n + 1) * 12.9898 + (seed + 1) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function hexToRgba(hex, alpha) {
    const a = clamp(alpha, 0, 1);
    if (typeof hex !== "string") return `rgba(94,242,194,${a})`;
    const clean = hex.trim();
    if (clean.startsWith("rgba(") || clean.startsWith("rgb(")) {
      const m = clean.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (m) return `rgba(${m[1]},${m[2]},${m[3]},${a})`;
    }
    const m6 = clean.match(/^#([0-9a-f]{6})$/i);
    if (m6) {
      const v = parseInt(m6[1], 16);
      return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
    }
    const m3 = clean.match(/^#([0-9a-f]{3})$/i);
    if (m3) {
      const r = parseInt(m3[1][0] + m3[1][0], 16);
      const g = parseInt(m3[1][1] + m3[1][1], 16);
      const b = parseInt(m3[1][2] + m3[1][2], 16);
      return `rgba(${r},${g},${b},${a})`;
    }
    return `rgba(94,242,194,${a})`;
  }

  function drawFourPointStar(c, x, y, r, color, glowAlpha) {
    if (glowAlpha > 0.01) {
      c.fillStyle = hexToRgba(color, glowAlpha);
      c.beginPath();
      c.arc(x, y, r * 2.3, 0, TAU);
      c.fill();
    }
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - r * 1.5);
    c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r * 1.5, y);
    c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r * 1.5);
    c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r * 1.5, y);
    c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r * 1.5);
    c.closePath();
    c.fill();
  }

  function drawVectorNote(c, x, y, scale, color, beamed) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.fillStyle = color;
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.beginPath();
    c.ellipse(-3, 5, 4.4, 3.1, -0.35, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(0.8, 4.2);
    c.lineTo(0.8, -9);
    if (beamed) {
      c.lineTo(10, -11.5);
      c.lineTo(10, 1.5);
    } else {
      c.quadraticCurveTo(6.5, -7.5, 6.8, -3);
    }
    c.stroke();
    if (beamed) {
      c.beginPath();
      c.ellipse(6.5, 2.2, 4.2, 2.9, -0.35, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawPresetVector(c, track, lf, w, h) {
    const preset = track.preset || "starfield";
    const params = track.params || {};
    const keys = track.keys || [];
    const spanW = Math.max(960, Number(w || 960));
    const spanH = Math.max(540, Number(h || 540));

    if (preset === "starfield") {
      const cnt = clamp(Math.round(params.count || 75), 8, 240);
      const seed = Number(params.seed || 42);
      const twk = Number(params.twinkle || 1);
      const spx = Number(params.speedX !== undefined ? params.speedX : -6);
      const sw = spanW * 1.65, sh = spanH * 1.65;
      const starColors = ["#e8fbff", "#a5f3fc", "#ffd32a", "#d8b4fe", "#73fad1"];
      for (let i = 0; i < cnt; i++) {
        const depth = 0.25 + 0.75 * hash01(i * 3, seed);
        const hx = (((hash01(i * 5 + 1, seed) * sw + lf * spx * depth) % sw) + sw) % sw - sw * 0.5;
        const hy = hash01(i * 7 + 2, seed) * sh - sh * 0.5;
        const r = (0.9 + (i % 4) * 0.65) * (0.7 + depth * 0.45);
        const tw = 0.45 + 0.55 * Math.sin(lf * 0.14 * twk + i * 1.73);
        const col = starColors[i % starColors.length];
        c.save();
        c.globalAlpha *= tw;
        if (i % 9 === 0) {
          drawFourPointStar(c, hx, hy, r * 1.8, col, 0.22);
        } else {
          if (i % 4 === 0) {
            c.fillStyle = hexToRgba(col, 0.18);
            c.beginPath(); c.arc(hx, hy, r * 2.4, 0, TAU); c.fill();
          }
          c.fillStyle = col;
          c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill();
        }
        c.restore();
      }
      const shp = lf % 84;
      if (shp < 22) {
        const p0x = spanW * 0.34 - shp * 26, p0y = -spanH * 0.34 + shp * 11;
        const tailX = p0x + 88, tailY = p0y - 34;
        c.save();
        c.globalAlpha *= Math.sin((shp / 22) * Math.PI);
        const sg = c.createLinearGradient(p0x, p0y, tailX, tailY);
        sg.addColorStop(0, "#ffffff");
        sg.addColorStop(0.35, "#7ce8ff");
        sg.addColorStop(1, "rgba(124,232,255,0)");
        c.strokeStyle = sg;
        c.lineWidth = 2.8;
        c.lineCap = "round";
        c.beginPath(); c.moveTo(p0x, p0y); c.lineTo(tailX, tailY); c.stroke();
        drawFourPointStar(c, p0x, p0y, 3.2, "#ffffff", 0.35);
        c.restore();
      }
    } else if (preset === "space_nebula") {
      const blobs = [
        [-spanW * 0.22, -45, 220, "#6c5ce7", 0.24],
        [-spanW * 0.08, 10, 170, "#00d2d3", 0.18],
        [spanW * 0.2, -75, 195, "#ff6b81", 0.16],
        [0, -110, 160, "#ffd32a", 0.08],
      ];
      for (const [bx, by, br, bc, ba] of blobs) {
        const g = c.createRadialGradient(bx, by, br * 0.08, bx, by, br);
        g.addColorStop(0, hexToRgba(bc, ba));
        g.addColorStop(0.6, hexToRgba(bc, ba * 0.45));
        g.addColorStop(1, hexToRgba(bc, 0));
        c.fillStyle = g;
        c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
      }
      const px = Number(params.planetX !== undefined ? params.planetX : 210);
      const py = Number(params.planetY !== undefined ? params.planetY : -110);
      const pr = Number(params.planetR || 48);
      // Outer atmospheric glow
      const pg = c.createRadialGradient(px, py, pr * 0.7, px, py, pr * 1.9);
      pg.addColorStop(0, "rgba(72,219,251,0.28)");
      pg.addColorStop(1, "rgba(72,219,251,0)");
      c.fillStyle = pg;
      c.beginPath(); c.arc(px, py, pr * 1.9, 0, TAU); c.fill();

      // Back ring half
      c.save();
      c.translate(px, py);
      c.rotate(-0.24);
      c.strokeStyle = "rgba(115,250,209,0.52)";
      c.lineWidth = 3.2;
      c.beginPath(); c.ellipse(0, 0, pr * 2.05, pr * 0.44, 0, Math.PI, TAU); c.stroke();
      c.strokeStyle = "rgba(255,211,42,0.35)";
      c.lineWidth = 1.6;
      c.setLineDash([6, 6]);
      c.beginPath(); c.ellipse(0, 0, pr * 2.35, pr * 0.52, 0, Math.PI, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();

      // Planet sphere with bands & crescent shadow
      const bodyGrad = c.createRadialGradient(px - pr * 0.32, py - pr * 0.32, pr * 0.12, px, py, pr);
      bodyGrad.addColorStop(0, "#7c5cff");
      bodyGrad.addColorStop(0.55, "#341f97");
      bodyGrad.addColorStop(1, "#160d4a");
      c.fillStyle = bodyGrad;
      c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();

      c.save();
      c.beginPath(); c.arc(px, py, pr, 0, TAU); c.clip();
      c.fillStyle = "rgba(115,250,209,0.16)";
      c.fillRect(px - pr, py - pr * 0.25, pr * 2, pr * 0.16);
      c.fillStyle = "rgba(255,107,214,0.14)";
      c.fillRect(px - pr, py + pr * 0.12, pr * 2, pr * 0.12);
      c.fillStyle = "rgba(5,8,20,0.42)";
      c.beginPath(); c.arc(px + pr * 0.35, py + pr * 0.22, pr * 0.96, 0, TAU); c.fill();
      c.restore();

      // Front ring half
      c.save();
      c.translate(px, py);
      c.rotate(-0.24);
      c.strokeStyle = "rgba(72,219,251,0.82)";
      c.lineWidth = 3.5;
      c.beginPath(); c.ellipse(0, 0, pr * 2.05, pr * 0.44, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = "rgba(255,211,42,0.45)";
      c.lineWidth = 1.6;
      c.setLineDash([6, 6]);
      c.beginPath(); c.ellipse(0, 0, pr * 2.35, pr * 0.52, 0, 0, Math.PI); c.stroke();
      c.setLineDash([]);
      c.restore();

      // Two orbiting moons
      const m1a = lf * 0.025;
      const m2a = lf * -0.018 + 2.1;
      c.fillStyle = "#a5f3fc";
      c.beginPath(); c.arc(px + Math.cos(m1a) * pr * 1.6, py + Math.sin(m1a) * pr * 0.9, 4.5, 0, TAU); c.fill();
      c.fillStyle = "#ffd32a";
      c.beginPath(); c.arc(px + Math.cos(m2a) * pr * 2.4, py + Math.sin(m2a) * pr * 0.72, 3.2, 0, TAU); c.fill();
    } else if (preset === "planet_horizon") {
      const hr = Math.max(Number(params.radius || 680), spanW * 0.82);
      const hy = Number(params.centerY !== undefined ? params.centerY : (hr + spanH * 0.26));
      const atmo = c.createRadialGradient(0, hy, hr - 10, 0, hy, hr + 56);
      atmo.addColorStop(0, "rgba(94,242,194,0.34)");
      atmo.addColorStop(0.45, "rgba(62,197,240,0.22)");
      atmo.addColorStop(1, "rgba(62,197,240,0)");
      c.fillStyle = atmo;
      c.beginPath(); c.arc(0, hy, hr + 56, 0, TAU); c.fill();

      const pGrad = c.createLinearGradient(0, hy - hr, 0, hy - hr + 240);
      pGrad.addColorStop(0, "#1d4f73");
      pGrad.addColorStop(1, "#0d2238");
      c.fillStyle = pGrad;
      c.beginPath(); c.arc(0, hy, hr, 0, TAU); c.fill();

      c.strokeStyle = "rgba(115,250,209,0.85)";
      c.lineWidth = 3.5;
      c.beginPath(); c.arc(0, hy, hr, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    } else if (preset === "astral_ground") {
      const gy = Number(params.groundY !== undefined ? params.groundY : 105);
      const halfG = Math.max(920, spanW * 0.98);
      const botG = Math.max(580, spanH * 0.92);

      // Far ridge
      const farPts = [];
      for (let x = -halfG; x <= halfG; x += 140) {
        const yOff = 48 + Math.sin(x * 0.0065) * 32 + Math.cos(x * 0.015) * 18;
        farPts.push([x, gy - yOff]);
      }
      farPts.push([halfG, gy + 24], [-halfG, gy + 24]);
      drawPoly(c, farPts, "#10213b", "", 0);

      // Mid mesa ridge with crystal spires
      const midPts = [];
      for (let x = -halfG; x <= halfG; x += 110) {
        const yOff = 26 + Math.cos(x * 0.011 + 1.2) * 24 + Math.sin(x * 0.023) * 12;
        midPts.push([x, gy - yOff]);
      }
      midPts.push([halfG, gy + 20], [-halfG, gy + 20]);
      drawPoly(c, midPts, "#16314f", "", 0);

      // Distant glowing spires
      for (const sxPos of [-460, -240, 210, 470]) {
        drawPoly(c, [[sxPos - 10, gy - 12], [sxPos, gy - 54], [sxPos + 10, gy - 12]], "rgba(56,224,209,0.16)", "rgba(94,242,194,0.28)", 1.2);
      }

      // Main ground gradient extending generously downwards
      const gGrad = c.createLinearGradient(0, gy, 0, botG);
      gGrad.addColorStop(0, "#1f4966");
      gGrad.addColorStop(0.28, "#16354d");
      gGrad.addColorStop(1, "#091726");
      c.fillStyle = gGrad;
      c.fillRect(-halfG, gy, halfG * 2, botG - gy);

      // Bioluminescent horizon glow + ribbon
      const hGlow = c.createLinearGradient(0, gy - 10, 0, gy + 16);
      hGlow.addColorStop(0, "rgba(94,242,194,0)");
      hGlow.addColorStop(0.5, "rgba(94,242,194,0.34)");
      hGlow.addColorStop(1, "rgba(94,242,194,0)");
      c.fillStyle = hGlow;
      c.fillRect(-halfG, gy - 10, halfG * 2, 26);

      c.strokeStyle = "rgba(94,242,194,0.82)";
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(-halfG, gy); c.lineTo(halfG, gy); c.stroke();

      // Subtle perspective contour lines on ground
      c.strokeStyle = "rgba(77,210,255,0.12)";
      c.lineWidth = 1.5;
      for (let gi = 1; gi <= 3; gi++) {
        const yLine = gy + gi * 44;
        c.beginPath();
        c.moveTo(-halfG, yLine);
        c.quadraticCurveTo(0, yLine + 14 * gi, halfG, yLine);
        c.stroke();
      }

      if (params.crater !== false) {
        const cx = Number(params.craterX !== undefined ? params.craterX : -120), cy = gy + 28;
        const cGrad = c.createRadialGradient(cx, cy, 10, cx, cy, 122);
        cGrad.addColorStop(0, "#0b1a2a");
        cGrad.addColorStop(1, "#132e47");
        c.fillStyle = cGrad;
        c.strokeStyle = "rgba(62,197,240,0.6)";
        c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(cx, cy, 120, 22, 0, 0, TAU); c.fill(); c.stroke();
      }

      const tufts = [-520, -410, -290, -155, -30, 95, 250, 390, 520];
      tufts.forEach((tx, idx) => {
        const ty = gy + 16 + ((idx * 19) % 48);
        const sway = Math.sin(lf * 0.08 + idx * 1.1) * 4.5;
        c.strokeStyle = "#4dd2ff"; c.lineWidth = 2.4; c.lineCap = "round";
        c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx - 4, ty - 9, tx - 7 + sway, ty - 17); c.stroke();
        c.strokeStyle = "#5ef2c2";
        c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 3, ty - 11, tx + 6 + sway, ty - 22); c.stroke();
        c.fillStyle = "rgba(255,211,42,0.28)";
        c.beginPath(); c.arc(tx + 6 + sway, ty - 23, 7, 0, TAU); c.fill();
        c.fillStyle = "#ffd32a";
        c.beginPath(); c.arc(tx + 6 + sway, ty - 23, 3.4, 0, TAU); c.fill();
      });
    } else if (preset === "astral_crystal") {
      const pulseS = sampleParam(params, keys, lf, "pulse", 1);
      const awake = sampleParam(params, keys, lf, "awakened", 0);
      const glowR = (66 + (0.5 + 0.5 * Math.sin(lf * 0.11)) * 16) * (1 + awake * 0.85) * Math.max(0.4, pulseS);

      // Vertical prismatic light pillar when awakened
      if (awake > 0.1) {
        const pilG = c.createLinearGradient(0, -40, 0, -260);
        pilG.addColorStop(0, `rgba(115,250,209,${0.26 * awake})`);
        pilG.addColorStop(1, "rgba(115,250,209,0)");
        c.fillStyle = pilG;
        c.fillRect(-26 * (0.6 + awake * 0.5), -260, 52 * (0.6 + awake * 0.5), 220);
      }

      const cg = c.createRadialGradient(0, -40, 8, 0, -40, glowR);
      cg.addColorStop(0, `rgba(255,234,167,${0.32 + awake * 0.28})`);
      cg.addColorStop(0.45, `rgba(77,210,255,${0.22 + awake * 0.25})`);
      cg.addColorStop(1, "rgba(77,210,255,0)");
      c.fillStyle = cg;
      c.beginPath(); c.arc(0, -40, glowR, 0, TAU); c.fill();

      // Rotating sacred ring
      c.save();
      c.translate(0, -42);
      c.rotate(lf * 0.025);
      c.strokeStyle = `rgba(255,211,42,${0.3 + awake * 0.45})`;
      c.lineWidth = 1.8;
      c.setLineDash([8, 7]);
      c.beginPath(); c.arc(0, 0, 44 + awake * 18, 0, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();

      if (awake > 0.15) {
        c.strokeStyle = `rgba(255,211,42,${(1 - awake * 0.45) * 0.65})`;
        c.lineWidth = 2.6;
        c.beginPath(); c.arc(0, -38, 48 + awake * 95, 0, TAU); c.stroke();
      }
      drawPoly(c, [[-30, -42], [-12, -24], [-16, 4], [-36, 0]], "#1aa6d1", "#7ce8ff", 1.2);
      drawPoly(c, [[30, -36], [36, 2], [16, 4], [14, -22]], "#1aa6d1", "#7ce8ff", 1.2);
      const cryGrad = c.createLinearGradient(0, -96, 0, 4);
      cryGrad.addColorStop(0, "#b8fff0");
      cryGrad.addColorStop(0.5, "#5ef2c2");
      cryGrad.addColorStop(1, "#1e88a8");
      drawPoly(c, [[0, -96], [28, -54], [18, 0], [-18, 0], [-28, -54]], cryGrad, "#ffffff", 2.4);
      drawPoly(c, [[0, -96], [28, -54], [18, 0], [0, -16]], "rgba(210,255,244,0.55)", "", 0);
      for (let si = 0; si < 5; si++) {
        const sa = lf * 0.07 + si * (TAU / 5);
        const sxp = Math.cos(sa) * (38 + awake * 26);
        const syp = -46 + Math.sin(sa * 1.3) * 28;
        drawFourPointStar(c, sxp, syp, 2.8 + awake * 1.4, "#ffd32a", 0.25);
      }
    } else if (preset === "spaceship_hero") {
      const thruster = sampleParam(params, keys, lf, "thruster", 0.7);
      const smoke = sampleParam(params, keys, lf, "smoke", 0);
      const rampOpen = sampleParam(params, keys, lf, "rampOpen", 0);
      const beam = sampleParam(params, keys, lf, "beam", 0);
      const cockpitAlien = params.cockpitAlien !== false;
      const cockpitPanic = Boolean(params.cockpitPanic);

      if (beam > 0.02) {
        const bw = 54 * beam;
        const bGrad = c.createLinearGradient(0, 20, 0, 165);
        bGrad.addColorStop(0, `rgba(115,250,209,${0.42 * beam})`);
        bGrad.addColorStop(1, "rgba(62,217,255,0)");
        drawPoly(c, [[-18, 22], [18, 22], [bw + 26, 165], [-bw - 26, 165]], bGrad, "", 0);
      }
      if (rampOpen > 0.02) {
        const rh = 54 * rampOpen;
        drawPoly(c, [[-16, 22], [16, 22], [25, 22 + rh], [-25, 22 + rh]], "#3d4f66", "#7ce8ff", 2.2);
      }
      for (const sxPos of [-34, 34]) {
        if (thruster > 0.05) {
          const flH = (20 + 13 * Math.sin(lf * 1.4 + sxPos)) * thruster;
          const tGlow = c.createRadialGradient(sxPos, 36 + flH * 0.35, 2, sxPos, 36 + flH * 0.35, flH * 0.95);
          tGlow.addColorStop(0, "rgba(255,234,167,0.55)");
          tGlow.addColorStop(0.5, "rgba(255,159,67,0.28)");
          tGlow.addColorStop(1, "rgba(255,159,67,0)");
          c.fillStyle = tGlow;
          c.beginPath(); c.arc(sxPos, 36 + flH * 0.35, flH * 0.95, 0, TAU); c.fill();
          drawPoly(c, [[sxPos - 9, 34], [sxPos + 9, 34], [sxPos, 34 + flH]], "rgba(255,159,67,0.92)", "", 0);
          drawPoly(c, [[sxPos - 4.5, 34], [sxPos + 4.5, 34], [sxPos, 34 + flH * 0.65]], "#fff7d6", "", 0);
        }
        if (smoke > 0.05) {
          for (let pi = 0; pi < 6; pi++) {
            const age = (((lf * 0.09 + pi * 0.18 + (sxPos > 0 ? 0.35 : 0)) % 1) + 1) % 1;
            const smX = sxPos - age * 62;
            const smY = 34 - age * 32 + Math.sin(age * 7) * 7;
            const smR = (7 + age * 18) * smoke;
            c.fillStyle = `rgba(191,204,219,${(1 - age) * 0.58 * smoke})`;
            c.beginPath(); c.arc(smX, smY, smR, 0, TAU); c.fill();
            if (pi % 2 === 0 && age < 0.55) {
              c.fillStyle = `rgba(255,159,67,${(1 - age * 1.8) * 0.7 * smoke})`;
              c.beginPath(); c.arc(smX + 4, smY + 2, 2.5, 0, TAU); c.fill();
            }
          }
        }
      }
      for (const side of [-1, 1]) {
        const rxP = side * 34;
        drawPoly(c, [[rxP - 9, 10], [rxP + 9, 10], [rxP + 11, 34], [rxP - 11, 34]], "#4b5c70", "#a6f2ff", 2);
      }
      // Hull with metallic gradient & neon rim
      const hullGrad = c.createLinearGradient(0, -18, 0, 34);
      hullGrad.addColorStop(0, "#466282");
      hullGrad.addColorStop(0.5, "#2b3e54");
      hullGrad.addColorStop(1, "#182436");
      c.fillStyle = hullGrad;
      c.strokeStyle = "#48dbfb";
      c.lineWidth = 3.2;
      c.beginPath(); c.ellipse(0, 8, 70, 26, 0, 0, TAU); c.fill(); c.stroke();

      c.strokeStyle = "rgba(115,250,209,0.5)";
      c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(0, 5, 58, 16, 0, 0.15, Math.PI - 0.15); c.stroke();

      for (let li = 0; li < 7; li++) {
        const lx = -48 + li * 16, ly = 10 + Math.abs(lx) * 0.06;
        const onL = (Math.floor(lf * 0.22) + li) % 2 === 0;
        if (onL) {
          c.fillStyle = "rgba(255,211,42,0.28)";
          c.beginPath(); c.arc(lx, ly, 7.5, 0, TAU); c.fill();
        }
        c.fillStyle = onL ? "#ffd32a" : "rgba(72,219,251,0.45)";
        c.beginPath(); c.arc(lx, ly, 3.6, 0, TAU); c.fill();
      }
      c.fillStyle = "rgba(20,52,78,0.94)";
      c.beginPath(); c.ellipse(0, -10, 32, 24, 0, 0, TAU); c.fill();
      if (cockpitAlien) {
        const jx = cockpitPanic ? Math.sin(lf * 1.9) * 2.2 : Math.sin(lf * 0.14) * 1.2;
        const jy = cockpitPanic ? Math.cos(lf * 2.4) * 1.5 : Math.cos(lf * 0.18) * 1.0;
        c.fillStyle = "#6be5b8"; c.beginPath(); c.arc(jx, -6 + jy, 11.5, 0, TAU); c.fill();
        c.strokeStyle = "#4dd2ff"; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(-4 + jx, -16 + jy); c.lineTo(-8 + jx, -24 + jy); c.stroke();
        c.fillStyle = "#ffd32a"; c.beginPath(); c.arc(-8 + jx, -24 + jy, 2.8, 0, TAU); c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath(); c.arc(-4.5 + jx, -7 + jy, cockpitPanic ? 3.2 : 2.5, 0, TAU); c.fill();
        c.beginPath(); c.arc(4.5 + jx, -7 + jy, cockpitPanic ? 3.2 : 2.5, 0, TAU); c.fill();
        c.fillStyle = "#101a2d";
        c.beginPath(); c.arc(-4.5 + jx, -7 + jy, 1.4, 0, TAU); c.fill();
        c.beginPath(); c.arc(4.5 + jx, -7 + jy, 1.4, 0, TAU); c.fill();
        if (cockpitPanic) {
          c.beginPath(); c.arc(jx, -1.5 + jy, 3.4, 0, TAU); c.fill();
          c.strokeStyle = "#6be5b8"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(-10 + jx, -2 + jy); c.lineTo(-19, -11 + Math.sin(lf * 1.4) * 6); c.stroke();
          c.beginPath(); c.moveTo(10 + jx, -2 + jy); c.lineTo(19, -11 - Math.sin(lf * 1.4) * 6); c.stroke();
        } else {
          c.strokeStyle = "#101a2d"; c.lineWidth = 1.8;
          c.beginPath(); c.arc(jx, -3 + jy, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        }
      }
      c.fillStyle = "rgba(72,219,251,0.3)"; c.strokeStyle = "rgba(223,249,251,0.9)"; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(0, -10, 32, 24, 0, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = "rgba(255,255,255,0.68)"; c.lineWidth = 2.6; c.lineCap = "round";
      c.beginPath(); c.arc(-9, -16, 11, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
    } else if (preset === "dust_burst") {
      const prog = clamp(sampleParam(params, keys, lf, "progress", 0.5), 0, 1);
      c.save();
      c.globalAlpha *= (1 - prog * 0.85);
      // Ground shock ellipse
      c.strokeStyle = "rgba(115,250,209,0.72)";
      c.lineWidth = 3 * (1 - prog * 0.65);
      c.beginPath();
      c.ellipse(0, 6, 36 + prog * 185, 9 + prog * 34, 0, 0, TAU);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = Math.PI + (i / 11) * Math.PI;
        const d = 18 + prog * (120 + ((i * 29) % 42));
        c.fillStyle = i % 2 === 0 ? "#cbd5e1" : "#94a3b8";
        c.beginPath();
        c.arc(Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.44, (16 + (i % 3) * 8) * (0.6 + prog * 0.9), 0, TAU);
        c.fill();
      }
      for (let si = 0; si < 5; si++) {
        const dir = si % 2 === 0 ? 1 : -1;
        const sxp = dir * (28 + prog * (110 + si * 24));
        const syp = -Math.abs(Math.sin(prog * Math.PI * 2.5 + si)) * (45 + si * 7) * (1 - prog * 0.45);
        drawFourPointStar(c, sxp, syp, 3.5 * (1 - prog * 0.5), "#ffd32a", 0.25);
      }
      c.restore();
    } else if (preset === "speedlines") {
      const cnt = clamp(Math.round(params.count || 18), 4, 48);
      const col = params.color || "#7ce8ff";
      c.save();
      c.globalAlpha *= 0.48;
      c.lineCap = "round";
      for (let i = 0; i < cnt; i++) {
        const ly = -spanH * 0.48 + (i / cnt) * spanH * 0.96;
        const lx = ((lf * 42 + i * 97) % (spanW * 1.4)) - spanW * 0.7;
        const llen = 85 + ((i * 43) % 135);
        const lg = c.createLinearGradient(lx, ly, lx + llen, ly);
        lg.addColorStop(0, hexToRgba(col, 0));
        lg.addColorStop(0.5, hexToRgba(col, 0.9));
        lg.addColorStop(1, "#ffffff");
        c.strokeStyle = lg;
        c.lineWidth = 1.8 + (i % 3) * 0.6;
        c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + llen, ly); c.stroke();
      }
      c.restore();
    } else if (preset === "tractor_beam") {
      const bw = Number(params.width || 90), bh = Number(params.height || 220);
      const col = params.color || "#4dd2ff";
      const bg = c.createLinearGradient(0, 0, 0, bh);
      bg.addColorStop(0, hexToRgba(col, 0.34 + 0.08 * Math.sin(lf * 0.16)));
      bg.addColorStop(0.65, hexToRgba(col, 0.14));
      bg.addColorStop(1, hexToRgba(col, 0));
      drawPoly(c, [[-20, 0], [20, 0], [bw, bh], [-bw, bh]], bg, "", 0);
      // Travelling scan rings
      for (let ri = 0; ri < 4; ri++) {
        const rt = ((lf * 0.018 + ri * 0.25) % 1 + 1) % 1;
        const ry = rt * bh;
        const rx = lerp(18, bw * 0.92, rt);
        c.strokeStyle = hexToRgba(col, (1 - rt) * 0.45);
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(0, ry, rx, rx * 0.18, 0, 0, TAU);
        c.stroke();
      }
    } else if (preset === "aurora_ribbons") {
      const colors = Array.isArray(params.colors) && params.colors.length ? params.colors : ["#38e0d1", "#9c6bff", "#ff6bd6"];
      const waves = clamp(Math.round(params.waves || 3), 1, 5);
      const speed = Number(params.speed !== undefined ? params.speed : 1.0);
      const yBase = Number(params.yOffset !== undefined ? params.yOffset : -110);
      const amp = Number(params.amplitude !== undefined ? params.amplitude : 42);
      const hw = spanW * 0.78;
      const steps = 16;
      for (let wi = 0; wi < waves; wi++) {
        const col = colors[wi % colors.length];
        const wy = yBase + wi * 38;
        const bandH = 68 + wi * 16;
        c.save();
        c.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = lerp(-hw, hw, u);
          const y = wy + Math.sin(u * 5.2 + lf * 0.025 * speed + wi * 1.7) * amp
            + Math.cos(u * 2.8 - lf * 0.018 * speed + wi) * (amp * 0.45);
          if (s === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        for (let s = steps; s >= 0; s--) {
          const u = s / steps;
          const x = lerp(-hw, hw, u);
          const y = wy + bandH + Math.sin(u * 4.6 + lf * 0.022 * speed + wi * 2.1) * (amp * 0.6);
          c.lineTo(x, y);
        }
        c.closePath();
        const ag = c.createLinearGradient(0, wy - amp, 0, wy + bandH + amp);
        ag.addColorStop(0, hexToRgba(col, 0));
        ag.addColorStop(0.45, hexToRgba(col, 0.24));
        ag.addColorStop(1, hexToRgba(col, 0));
        c.fillStyle = ag;
        c.fill();
        c.restore();
      }
    } else if (preset === "sacred_orbit") {
      const rad = Number(params.radius || 120);
      const rings = clamp(Math.round(params.rings || 3), 1, 6);
      const col = params.color || "#38e0d1";
      const accent = params.accent || "#ffd32a";
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      for (let ri = 0; ri < rings; ri++) {
        const rr = rad * (0.48 + (ri / Math.max(1, rings - 1)) * 0.62);
        const dir = ri % 2 === 0 ? 1 : -1;
        c.save();
        c.rotate(lf * 0.012 * spd * dir * (1 + ri * 0.25));
        c.strokeStyle = hexToRgba(ri % 2 === 0 ? col : accent, 0.45 - ri * 0.06);
        c.lineWidth = ri === 0 ? 2.2 : 1.5;
        if (ri % 2 === 1) c.setLineDash([10, 8]);
        c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
        c.setLineDash([]);
        // Orbiting nodes & ticks
        const nodes = 3 + ri;
        for (let ni = 0; ni < nodes; ni++) {
          const a = (TAU * ni) / nodes;
          const nx = Math.cos(a) * rr, ny = Math.sin(a) * rr;
          c.fillStyle = ni === 0 ? accent : col;
          c.beginPath(); c.arc(nx, ny, ri === 0 ? 4 : 3, 0, TAU); c.fill();
        }
        if (ri === 0) {
          for (let ti = 0; ti < 12; ti++) {
            const ta = (TAU * ti) / 12;
            c.strokeStyle = hexToRgba(accent, 0.5);
            c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(Math.cos(ta) * (rr - 6), Math.sin(ta) * (rr - 6));
            c.lineTo(Math.cos(ta) * (rr + 6), Math.sin(ta) * (rr + 6));
            c.stroke();
          }
        }
        c.restore();
      }
    } else if (preset === "shockwave_rings") {
      const count = clamp(Math.round(params.count || 3), 1, 6);
      const maxR = Number(params.maxRadius || 210);
      const col = params.color || "#38e0d1";
      const accent = params.accent || "#ffd32a";
      const tilt = clamp(Number(params.tilt !== undefined ? params.tilt : 1), 0.18, 1);
      const hasProgKey = Array.isArray(keys) && keys.some((k) => k && k.progress !== undefined);
      const keyProg = hasProgKey ? clamp(sampleParam(params, keys, lf, "progress", 0), 0, 1) : -1;
      const pulseRate = Number(params.pulse || 0.025);
      for (let i = 0; i < count; i++) {
        const p = keyProg >= 0
          ? clamp((keyProg - i * 0.16) / (1 - Math.min(0.6, (count - 1) * 0.16)), 0, 1)
          : (((lf * pulseRate + i / count) % 1) + 1) % 1;
        if (p <= 0.005 || p >= 0.995) continue;
        const rr = 14 + p * maxR;
        const alpha = (1 - p) * (1 - p * 0.35);
        c.save();
        c.strokeStyle = hexToRgba(i % 2 === 0 ? col : accent, alpha * 0.85);
        c.lineWidth = Math.max(1.2, (1 - p) * 4.5);
        c.beginPath();
        c.ellipse(0, 0, rr, rr * tilt, 0, 0, TAU);
        c.stroke();
        c.restore();
      }
    } else if (preset === "cosmic_particles") {
      const mode = params.mode || "float";
      const cnt = clamp(Math.round(params.count || 36), 6, 120);
      const seed = Number(params.seed || 77);
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      const colors = Array.isArray(params.colors) && params.colors.length ? params.colors : ["#73fad1", "#ffd32a", "#ff6bd6", "#38e0d1"];
      const pw = spanW * 1.25, ph = spanH * 1.25;
      for (let i = 0; i < cnt; i++) {
        const col = colors[i % colors.length];
        const rx = hash01(i * 4 + 1, seed);
        const ry = hash01(i * 4 + 2, seed);
        const rs = hash01(i * 4 + 3, seed);
        let px, py, alpha = 0.78;
        if (mode === "rise" || mode === "embers") {
          const prog = (((ry + lf * 0.008 * spd * (0.6 + rs * 0.8)) % 1) + 1) % 1;
          px = (rx - 0.5) * pw + Math.sin(lf * 0.05 + i) * 22;
          py = (0.5 - prog) * ph;
          alpha = Math.sin(prog * Math.PI) * 0.9;
        } else if (mode === "confetti") {
          const prog = (((ry + lf * 0.007 * spd * (0.5 + rs * 0.7)) % 1) + 1) % 1;
          px = (rx - 0.5) * pw + Math.sin(lf * 0.06 + i * 1.3) * 34;
          py = (prog - 0.5) * ph;
          alpha = 0.85 * (0.5 + 0.5 * Math.sin(lf * 0.14 + i));
        } else {
          px = (rx - 0.5) * pw + Math.sin(lf * 0.025 * spd + i * 1.7) * 28;
          py = (ry - 0.5) * ph + Math.cos(lf * 0.022 * spd + i * 1.3) * 24;
          alpha = 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(lf * 0.08 + i * 2.1));
        }
        const sz = 2.5 + rs * 4.2;
        c.save();
        c.globalAlpha *= clamp(alpha, 0, 1);
        if (mode === "confetti") {
          c.translate(px, py);
          c.rotate(lf * 0.08 * (i % 2 === 0 ? 1 : -1) + i);
          c.fillStyle = col;
          c.fillRect(-sz, -sz * 0.48, sz * 2, sz * 0.96);
        } else if (i % 5 === 0) {
          drawFourPointStar(c, px, py, sz * 0.95, col, 0.25);
        } else {
          c.fillStyle = hexToRgba(col, 0.24);
          c.beginPath(); c.arc(px, py, sz * 2.1, 0, TAU); c.fill();
          c.fillStyle = col;
          c.beginPath(); c.arc(px, py, sz * 0.75, 0, TAU); c.fill();
        }
        c.restore();
      }
    } else if (preset === "light_rays") {
      const rays = clamp(Math.round(params.rays || 6), 2, 16);
      const col = params.color || "#73fad1";
      const len = Math.max(Number(params.length || 520), Math.hypot(spanW, spanH) * 0.85);
      const spd = Number(params.speed !== undefined ? params.speed : 0.4);
      const spread = Number(params.spread !== undefined ? params.spread : 0.14);
      const baseRot = Math.sin(lf * 0.02 * spd) * 0.18 + lf * 0.004 * spd;
      c.save();
      c.rotate(baseRot);
      for (let i = 0; i < rays; i++) {
        const a = (TAU * i) / rays;
        const a0 = a - spread * 0.5;
        const a1 = a + spread * 0.5;
        const rg = c.createRadialGradient(0, 0, 12, 0, 0, len);
        rg.addColorStop(0, hexToRgba(col, 0.26));
        rg.addColorStop(0.55, hexToRgba(col, 0.09));
        rg.addColorStop(1, hexToRgba(col, 0));
        c.fillStyle = rg;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a0) * len, Math.sin(a0) * len);
        c.lineTo(Math.cos(a1) * len, Math.sin(a1) * len);
        c.closePath();
        c.fill();
      }
      c.restore();
    } else if (preset === "radio_waves") {
      const col = params.color || "#38e0d1";
      const accent = params.accent || "#ffd32a";
      const arcs = clamp(Math.round(params.arcs || 4), 2, 7);
      const spd = Number(params.speed !== undefined ? params.speed : 0.035);
      const rad = Number(params.radius || 92);
      const fullCircle = Boolean(params.fullCircle);
      const spanA = fullCircle ? TAU : Math.PI * 0.72;
      const startA = fullCircle ? 0 : -Math.PI * 0.5 - spanA * 0.5;
      for (let i = 0; i < arcs; i++) {
        const p = (((lf * spd + i / arcs) % 1) + 1) % 1;
        const r = 14 + p * rad;
        const al = (1 - p) * 0.9;
        c.save();
        c.strokeStyle = hexToRgba(i % 2 === 0 ? col : accent, al);
        c.lineWidth = Math.max(1.5, 3.4 * (1 - p * 0.6));
        c.lineCap = "round";
        c.beginPath();
        c.arc(0, 0, r, startA, startA + spanA);
        c.stroke();
        if (!fullCircle) {
          const tipA = startA + spanA * 0.5;
          c.fillStyle = hexToRgba(accent, al);
          c.beginPath(); c.arc(Math.cos(tipA) * r, Math.sin(tipA) * r, 2.5, 0, TAU); c.fill();
        }
        c.restore();
      }
    } else if (preset === "dance_equalizer") {
      const bars = clamp(Math.round(params.bars || 24), 8, 48);
      const rad = Number(params.radius || 175);
      const colors = Array.isArray(params.colors) && params.colors.length ? params.colors : ["#ff6bd6", "#38e0d1", "#ffd32a", "#9c6bff"];
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      // Concentric floor pulse rings
      c.save();
      c.strokeStyle = hexToRgba(colors[1 % colors.length], 0.36);
      c.lineWidth = 2.2;
      const beat = 0.5 + 0.5 * Math.sin(lf * 0.16 * spd);
      c.beginPath(); c.ellipse(0, 68, rad * (1.1 + beat * 0.16), 24 + beat * 8, 0, 0, TAU); c.stroke();
      c.strokeStyle = hexToRgba(colors[0], 0.25);
      c.beginPath(); c.ellipse(0, 68, rad * (0.78 + beat * 0.1), 16 + beat * 5, 0, 0, TAU); c.stroke();

      // Radial spectrum arc above center
      for (let i = 0; i < bars; i++) {
        const u = i / (bars - 1);
        const ang = lerp(-Math.PI * 0.88, -Math.PI * 0.12, u);
        const hBar = 16 + 34 * (0.5 + 0.5 * Math.sin(lf * 0.18 * spd + i * 0.65)) * (0.65 + 0.35 * Math.cos((u - 0.5) * Math.PI));
        const col = colors[i % colors.length];
        const x0 = Math.cos(ang) * (rad * 0.82), y0 = Math.sin(ang) * (rad * 0.65);
        const x1 = Math.cos(ang) * (rad * 0.82 + hBar), y1 = Math.sin(ang) * (rad * 0.65 + hBar * 0.85);
        c.strokeStyle = hexToRgba(col, 0.72);
        c.lineWidth = 4.2;
        c.lineCap = "round";
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
      // Floating vector music notes (pure geometry, zero text)
      for (let ni = 0; ni < 5; ni++) {
        const prog = (((lf * 0.008 * spd + ni * 0.2) % 1) + 1) % 1;
        const nx = (ni - 2) * 108 + Math.sin(lf * 0.05 + ni * 1.9) * 18;
        const ny = 24 - prog * 180;
        const al = Math.sin(prog * Math.PI) * 0.9;
        c.save();
        c.globalAlpha *= al;
        drawVectorNote(c, nx, ny, 0.95 + (ni % 2) * 0.25, colors[ni % colors.length], ni % 2 === 0);
        c.restore();
      }
      c.restore();
    } else if (preset === "warp_streaks") {
      const cnt = clamp(Math.round(params.count || 32), 8, 96);
      const col = params.color || "#38e0d1";
      const accent = params.accent || "#ffd32a";
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      const maxR = Math.hypot(spanW, spanH) * 0.68;
      for (let i = 0; i < cnt; i++) {
        const a = hash01(i * 3 + 1, 91) * TAU;
        const p = (((lf * 0.022 * spd + hash01(i * 3 + 2, 91)) % 1) + 1) % 1;
        const r0 = 36 + p * p * maxR * 0.78;
        const r1 = r0 + 26 + p * 95;
        const sCol = i % 4 === 0 ? accent : col;
        c.strokeStyle = hexToRgba(sCol, Math.sin(p * Math.PI) * 0.78);
        c.lineWidth = 1.4 + p * 2.2;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        c.stroke();
      }
    } else if (preset === "meteor_storm") {
      const cnt = clamp(Math.round(params.count || 10), 2, 36);
      const col = params.color || "#ff9f43";
      const accent = params.accent || "#ff4757";
      const angDeg = Number(params.angle !== undefined ? params.angle : 28);
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      const seed = Number(params.seed || 55);
      const radA = angDeg * DEG;
      const dx = -Math.cos(radA), dy = Math.sin(radA);
      for (let i = 0; i < cnt; i++) {
        const cyc = (((lf * 0.016 * spd + hash01(i * 5, seed)) % 1) + 1) % 1;
        const sx0 = (hash01(i * 5 + 1, seed) - 0.3) * spanW * 1.3;
        const sy0 = (hash01(i * 5 + 2, seed) - 0.65) * spanH * 1.1;
        const travel = cyc * (spanW * 0.85);
        const hx = sx0 + dx * travel;
        const hy = sy0 + dy * travel;
        const len = 55 + hash01(i * 5 + 3, seed) * 75;
        const tx = hx - dx * len, ty = hy - dy * len;
        c.save();
        c.globalAlpha *= Math.sin(cyc * Math.PI);
        const mg = c.createLinearGradient(hx, hy, tx, ty);
        mg.addColorStop(0, "#ffffff");
        mg.addColorStop(0.3, col);
        mg.addColorStop(1, hexToRgba(accent, 0));
        c.strokeStyle = mg;
        c.lineWidth = 2.6 + (i % 3) * 0.9;
        c.lineCap = "round";
        c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
        c.fillStyle = "#fff7d6";
        c.beginPath(); c.arc(hx, hy, 2.8, 0, TAU); c.fill();
        c.restore();
      }
    } else if (preset === "constellation_web") {
      const pat = params.pattern || "crown";
      const col = params.color || "#73fad1";
      const accent = params.accent || "#ffd32a";
      const sc = Number(params.scale || 1.0);
      const spd = Number(params.speed !== undefined ? params.speed : 1.0);
      const patterns = {
        crown: [[-180, -40], [-110, -110], [-45, -55], [0, -135], [45, -55], [110, -110], [180, -40]],
        arc: [[-210, 10], [-140, -55], [-60, -95], [25, -108], [115, -82], [195, -25]],
        twin: [[-170, -70], [-105, -125], [-55, -60], [55, -60], [105, -125], [170, -70], [0, -25]],
        star: [[0, -130], [78, -52], [48, 35], [-48, 35], [-78, -52], [0, -130]],
      };
      const pts = (patterns[pat] || patterns.crown).map(([px, py]) => [px * sc, py * sc]);
      c.save();
      c.strokeStyle = hexToRgba(col, 0.42 + 0.16 * Math.sin(lf * 0.05 * spd));
      c.lineWidth = 1.8;
      c.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) c.moveTo(pts[i][0], pts[i][1]);
        else c.lineTo(pts[i][0], pts[i][1]);
      }
      c.stroke();
      for (let i = 0; i < pts.length; i++) {
        const tw = 0.6 + 0.4 * Math.sin(lf * 0.1 * spd + i * 1.4);
        c.save();
        c.globalAlpha *= tw;
        drawFourPointStar(c, pts[i][0], pts[i][1], i % 2 === 0 ? 5.2 : 3.8, i % 2 === 0 ? accent : col, 0.3);
        c.restore();
      }
      c.restore();
    } else if (preset === "bricbroc_ground") {
      const gy = Number(params.groundY !== undefined ? params.groundY : 112);
      const neonCol = params.neonColor || "#38bdf8";
      const gearSpd = Number(params.gearSpeed !== undefined ? params.gearSpeed : 1.0);
      const showCrane = params.showCrane !== false;
      const drawGear = (gx, gyPos, r, teeth, rotRad, fillCol, strokeCol) => {
        c.save();
        c.translate(gx, gyPos);
        c.rotate(rotRad);
        const pts = [];
        const steps = teeth * 4;
        for (let i = 0; i < steps; i++) {
          const a = (TAU * i) / steps;
          const rad = (i % 4 === 1 || i % 4 === 2) ? r + 5 : r;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        drawPoly(c, pts, fillCol, strokeCol, 1.8);
        c.fillStyle = "#191521";
        c.beginPath(); c.arc(0, 0, r * 0.34, 0, TAU); c.fill();
        c.restore();
      };

      // Distant scrap-heap silhouettes
      drawPoly(c, [
        [-780, gy + 10], [-640, gy - 68], [-540, gy - 34], [-430, gy - 92],
        [-300, gy - 40], [-180, gy - 84], [-40, gy - 38], [120, gy - 96],
        [260, gy - 44], [410, gy - 86], [560, gy - 36], [700, gy - 72],
        [780, gy + 10], [780, 420], [-780, 420],
      ], "#1f1b28", null, 0);

      // Crooked industrial smokestacks & antenna silhouettes
      drawPoly(c, [[-340, gy - 48], [-324, gy - 48], [-328, gy - 122], [-344, gy - 122]], "#292130", "#4b3832", 1.5);
      drawPoly(c, [[220, gy - 52], [238, gy - 52], [232, gy - 134], [214, gy - 134]], "#292130", "#4b3832", 1.5);

      // Giant background turning gears
      drawGear(-245, gy - 26, 36, 10, lf * 0.015 * gearSpd, "#2f242c", "#784832");
      drawGear(290, gy - 30, 42, 12, -lf * 0.012 * gearSpd, "#2b2533", "#475569");

      // Gantry crane silhouette
      if (showCrane) {
        c.save();
        c.strokeStyle = "#4c3b36";
        c.lineWidth = 3.2;
        c.beginPath();
        c.moveTo(-470, gy - 12); c.lineTo(-455, gy - 148);
        c.moveTo(-435, gy - 12); c.lineTo(-448, gy - 148);
        c.moveTo(-475, gy - 142); c.lineTo(-270, gy - 156);
        c.lineTo(-448, gy - 118);
        c.stroke();
        c.strokeStyle = "#64748b";
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-310, gy - 152); c.lineTo(-310, gy - 102 + Math.sin(lf * 0.05) * 4);
        c.stroke();
        c.fillStyle = "#f59e0b";
        c.beginPath(); c.arc(-310, gy - 98 + Math.sin(lf * 0.05) * 4, 4.5, 0, TAU); c.fill();
        c.restore();
      }

      // Main Bric-Broc asphalt & rust ground
      const gGrad = c.createLinearGradient(0, gy, 0, 400);
      gGrad.addColorStop(0, "#3a2d28");
      gGrad.addColorStop(0.35, "#2b2530");
      gGrad.addColorStop(1, "#181822");
      drawPoly(c, [[-780, gy], [780, gy], [780, 420], [-780, 420]], gGrad, null, 0);

      // Riveted scrap plates on the floor
      const plates = [
        [-420, gy + 26, 92, 22, -0.06],
        [-170, gy + 44, 118, 26, 0.04],
        [95, gy + 28, 104, 22, -0.04],
        [330, gy + 48, 96, 24, 0.07],
      ];
      for (let i = 0; i < plates.length; i++) {
        const pl = plates[i];
        c.save();
        c.translate(pl[0], pl[1]);
        c.rotate(pl[4]);
        drawPoly(c, roundedRectPts(pl[2], pl[3], 4), i % 2 === 0 ? "rgba(120,82,54,0.34)" : "rgba(71,85,105,0.32)", "rgba(245,158,11,0.28)", 1.3);
        c.restore();
      }

      // Glowing neon/amber curb line
      c.save();
      c.strokeStyle = "#f59e0b";
      c.lineWidth = 3.0;
      c.beginPath(); c.moveTo(-780, gy); c.lineTo(780, gy); c.stroke();
      c.strokeStyle = hexToRgba(neonCol, 0.45);
      c.lineWidth = 6.5;
      c.beginPath(); c.moveTo(-780, gy + 2); c.lineTo(780, gy + 2); c.stroke();
      c.restore();
    } else if (preset === "bricbroc_props") {
      const variant = String(params.variant || "workbench");
      const accent = params.accent || "#f59e0b";
      const neon = params.neon || "#38bdf8";

      if (variant === "workbench") {
        // Light cone from gooseneck lamp
        c.save();
        const cone = c.createRadialGradient(-24, -68, 4, -8, -10, 86);
        cone.addColorStop(0, "rgba(253,224,71,0.34)");
        cone.addColorStop(1, "rgba(253,224,71,0)");
        c.fillStyle = cone;
        c.beginPath();
        c.moveTo(-26, -72); c.lineTo(44, 4); c.lineTo(-68, 4); c.closePath();
        c.fill();
        c.restore();

        // Bench legs & top
        drawPoly(c, roundedRectPts(12, 54, 2), "#334155", "#0f172a", 2);
        c.save(); c.translate(-46, 20); drawPoly(c, roundedRectPts(10, 46, 2), "#475569", "#0f172a", 2); c.restore();
        c.save(); c.translate(46, 20); drawPoly(c, roundedRectPts(10, 46, 2), "#475569", "#0f172a", 2); c.restore();
        drawPoly(c, roundedRectPts(124, 15, 4), "#92400e", "#1e1b24", 2.2);
        c.save(); c.translate(0, -4); drawPoly(c, roundedRectPts(118, 5, 2), "#d97706", null, 0); c.restore();

        // Gooseneck lamp
        c.save();
        c.strokeStyle = "#94a3b8";
        c.lineWidth = 3.2;
        c.beginPath(); c.moveTo(-48, -8); c.quadraticCurveTo(-56, -64, -26, -72); c.stroke();
        drawPoly(c, [[-34, -76], [-18, -70], [-20, -60], [-36, -66]], accent, "#141d2e", 1.8);
        c.restore();

        // Vise + turning gear + neon gadget on bench
        c.save(); c.translate(38, -14); drawPoly(c, roundedRectPts(18, 13, 3), "#64748b", "#0f172a", 1.8); c.restore();
        c.save();
        c.translate(-6, -18);
        c.rotate(lf * 0.08);
        const gPts = [];
        for (let i = 0; i < 24; i++) {
          const a = (TAU * i) / 24;
          const r = (i % 4 === 1 || i % 4 === 2) ? 14 : 10;
          gPts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        drawPoly(c, gPts, "#cbd5e1", "#1e293b", 1.6);
        c.fillStyle = neon;
        c.beginPath(); c.arc(0, 0, 4.2, 0, TAU); c.fill();
        c.restore();

        // Coil spring
        c.save();
        c.strokeStyle = "#facc15";
        c.lineWidth = 2.0;
        c.beginPath();
        for (let i = 0; i <= 5; i++) {
          const sy = -10 - i * 3.5;
          const sx = i % 2 === 0 ? 12 : 24;
          if (i === 0) c.moveTo(sx, sy);
          else c.lineTo(sx, sy);
        }
        c.stroke();
        c.restore();
      } else if (variant === "crt_stack") {
        // Colored oil barrel on the left
        c.save();
        c.translate(-48, 6);
        drawPoly(c, roundedRectPts(34, 48, 5), "#dc2626", "#141d2e", 2.2);
        c.strokeStyle = "#fca5a5"; c.lineWidth = 2.0;
        c.beginPath(); c.moveTo(-16, -8); c.lineTo(16, -8); c.moveTo(-16, 8); c.lineTo(16, 8); c.stroke();
        c.restore();

        // Bottom CRT TV
        c.save();
        c.translate(10, 6);
        drawPoly(c, roundedRectPts(58, 46, 7), "#334155", "#0f172a", 2.2);
        drawPoly(c, roundedRectPts(42, 32, 5), "#082f49", neon, 1.8);
        c.fillStyle = neon;
        c.font = "bold 13px monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        const faces = ["^‿^", "o_O", "★‿★"];
        c.fillText(faces[Math.floor(lf / 22) % faces.length], 0, 0);
        c.restore();

        // Top smaller CRT TV
        c.save();
        c.translate(14, -34);
        c.rotate(-0.08);
        drawPoly(c, roundedRectPts(42, 34, 6), "#475569", "#0f172a", 2.0);
        drawPoly(c, roundedRectPts(30, 22, 4), "#1e1b4b", "#f472b6", 1.6);
        c.fillStyle = "#f472b6";
        c.font = "bold 10px monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(Math.sin(lf * 0.25) > 0 ? "⚡‿⚡" : ">_<", 0, 0);
        // Antennae
        c.strokeStyle = "#94a3b8"; c.lineWidth = 2.0;
        c.beginPath(); c.moveTo(-5, -17); c.lineTo(-14, -30); c.moveTo(5, -17); c.lineTo(14, -30); c.stroke();
        c.restore();
      } else if (variant === "scrap_pile") {
        drawPoly(c, [[-58, 26], [-42, -16], [-12, -28], [20, -18], [52, 6], [62, 26]], "#3f3236", "#181524", 2.2);
        drawPoly(c, [[-34, 22], [-18, -6], [14, -22], [38, 12], [10, 24]], "#64748b", "#181524", 1.8);
        c.save();
        c.translate(-12, -10);
        c.rotate(lf * 0.05);
        const gPts = [];
        for (let i = 0; i < 20; i++) {
          const a = (TAU * i) / 20;
          const r = (i % 4 === 1 || i % 4 === 2) ? 16 : 11;
          gPts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        drawPoly(c, gPts, "#b45309", "#181524", 1.6);
        c.restore();
        const blink = 0.5 + 0.5 * Math.sin(lf * 0.25);
        c.fillStyle = hexToRgba("#4ade80", blink);
        c.beginPath(); c.arc(24, -4, 4.5, 0, TAU); c.fill();
      } else if (variant === "neon_sign") {
        c.save();
        c.strokeStyle = "#475569";
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(-360, -14);
        c.quadraticCurveTo(0, 26, 360, -14);
        c.stroke();
        const bulbCols = ["#38bdf8", "#facc15", "#f472b6", "#4ade80", "#fb923c"];
        for (let i = 0; i < 11; i++) {
          const u = i / 10;
          const bx = lerp(-320, 320, u);
          const by = -14 + 4 * u * (1 - u) * 40;
          const col = bulbCols[i % bulbCols.length];
          const pulse = 0.58 + 0.42 * Math.sin(lf * 0.22 + i * 1.1);
          c.fillStyle = hexToRgba(col, 0.28 * pulse);
          c.beginPath(); c.arc(bx, by + 6, 13, 0, TAU); c.fill();
          c.fillStyle = hexToRgba(col, 0.95 * pulse);
          c.beginPath(); c.arc(bx, by + 6, 4.5, 0, TAU); c.fill();
        }
        c.restore();
      } else if (variant === "tesla_gizmo") {
        drawPoly(c, roundedRectPts(44, 14, 4), "#334155", "#0f172a", 2.0);
        drawPoly(c, roundedRectPts(14, 62, 3), "#475569", "#0f172a", 2.0);
        for (let r = 0; r < 4; r++) {
          c.save(); c.translate(0, -16 - r * 10);
          drawPoly(c, roundedRectPts(24, 5, 2), "#d97706", "#0f172a", 1.2);
          c.restore();
        }
        c.fillStyle = "#c084fc";
        c.beginPath(); c.arc(0, -56, 11, 0, TAU); c.fill();
        c.strokeStyle = "#e0f2fe"; c.lineWidth = 2.0; c.stroke();
        // Electric arcs
        c.save();
        c.strokeStyle = "#38bdf8";
        c.lineWidth = 2.2;
        for (let b = 0; b < 3; b++) {
          const ang = lf * 0.18 + b * (TAU / 3);
          const mx = Math.cos(ang) * 22 + Math.sin(lf * 0.9 + b) * 6;
          const my = -56 + Math.sin(ang) * 22;
          const ex = Math.cos(ang) * 44;
          const ey = -56 + Math.sin(ang) * 40;
          c.beginPath();
          c.moveTo(0, -56);
          c.lineTo(mx, my);
          c.lineTo(ex, ey);
          c.stroke();
        }
        c.restore();
      } else if (variant === "observatory_ridge") {
        // Elevated scrap-metal observation mound & railing for Savant Dino in background
        drawPoly(c, [[-110, 48], [-82, -6], [84, -6], [116, 48]], "#252946", "#3fb5ad", 2.0);
        drawPoly(c, roundedRectPts(136, 10, 3), "#39417d", "#e8bd5a", 1.8);
        c.save();
        c.strokeStyle = "#94a3b8";
        c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(-62, -5); c.lineTo(-62, -26);
        c.moveTo(62, -5); c.lineTo(62, -26);
        c.moveTo(-64, -22); c.lineTo(64, -22);
        c.stroke();
        c.fillStyle = hexToRgba("#ffd32a", 0.3 + 0.2 * Math.sin(lf * 0.16));
        c.beginPath(); c.arc(-62, -30, 12, 0, TAU); c.fill();
        c.fillStyle = "#ffd32a";
        c.beginPath(); c.arc(-62, -30, 4.2, 0, TAU); c.fill();
        c.restore();
      }
    } else if (preset === "craft_sparks") {
      const cnt = clamp(Math.round(params.count || 14), 4, 36);
      const col = params.color || "#ffd32a";
      const accent = params.accent || "#fb923c";
      const rate = Number(params.rate !== undefined ? params.rate : 1.0);
      const spread = Number(params.spread !== undefined ? params.spread : 58);
      for (let i = 0; i < cnt; i++) {
        const phase = ((lf * 0.055 * rate + i / cnt) % 1 + 1) % 1;
        const dir = (hash01(i * 11, 91) - 0.5) * Math.PI * 1.15 - Math.PI * 0.5;
        const speed = spread * (0.55 + 0.7 * hash01(i * 17, 37));
        const sx = Math.cos(dir) * speed * phase;
        const sy = Math.sin(dir) * speed * phase + phase * phase * 42;
        const a = 1 - phase;
        const sc = i % 3 === 0 ? "#38bdf8" : (i % 2 === 0 ? col : accent);
        c.save();
        c.globalAlpha *= a;
        c.strokeStyle = sc;
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx - Math.cos(dir) * 6, sy - Math.sin(dir) * 5 - phase * 6);
        c.stroke();
        c.fillStyle = "#ffffff";
        c.beginPath(); c.arc(sx, sy, 2.1 * (1 - phase * 0.5), 0, TAU); c.fill();
        c.restore();
      }
    }
  }

  function drawCallout(c, track, lf) {
    const style = track.style || "bubble";
    const text = track.text || "Bip !";
    const fsize = Number(track.fontSize || 16);
    c.font = `bold ${fsize}px system-ui, -apple-system, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const bg = track.bgColor || "#ffffff";
    const fg = track.textColor || "#101a2d";
    const bd = track.borderColor || "#182438";
    if (style === "sfx_burst") {
      const spikes = 12;
      const rx = Math.max(64, text.length * fsize * 0.46), ry = 34;
      const j = 1 + 0.06 * Math.sin(lf * 0.8);
      const pts = [];
      for (let i = 0; i < spikes * 2; i++) {
        const a = (TAU * i) / (spikes * 2);
        const m = i % 2 === 0 ? 1.15 : 0.72;
        pts.push([Math.cos(a) * rx * m * j, Math.sin(a) * ry * m * j]);
      }
      drawPoly(c, pts, bg, bd, 3);
      c.fillStyle = fg; c.fillText(text, 0, 1);
    } else if (style === "title_card") {
      const bw = Math.max(260, text.length * fsize * 0.62), bh = 54;
      drawPoly(c, roundedRectPts(bw, bh, 14), bg, bd, 2.5);
      c.fillStyle = fg; c.fillText(text, 0, 1);
    } else {
      const bw = Math.max(130, text.length * fsize * 0.56 + 24), bh = 42;
      drawPoly(c, roundedRectPts(bw, bh, 14), bg, bd, 2.5);
      drawPoly(c, [[-12, bh * 0.5 - 2], [4, bh * 0.5 - 2], [-18, bh * 0.5 + 16]], bg, bd, 2.5);
      c.fillStyle = fg; c.fillText(text, 0, 1);
    }
  }

  function drawSubtitle(c, track, w, h, lbRatio) {
    const text = track.text || "";
    if (!text) return;
    const fsize = Number(track.fontSize || 16);
    const full = track.speaker ? `${track.speaker} : ${text}` : text;
    c.font = `600 ${fsize}px system-ui, -apple-system, sans-serif`;
    const tw = c.measureText(full).width;
    const bw = Math.min(w - 60, Math.max(180, tw + 36));
    const bh = 34;
    const by = h * 0.5 - h * lbRatio - 26;
    c.save();
    c.translate(0, by);
    drawPoly(c, roundedRectPts(bw, bh, 10), "rgba(10,15,30,0.84)", "rgba(77,210,255,0.65)", 1.5);
    c.fillStyle = "#f2f7ff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(full, 0, 1);
    c.restore();
  }

  function drawCinematic(c, cin, globalFrame, ctx = {}) {
    const res = resolveGlobalFrame(cin, globalFrame);
    const shot = res.shot;
    if (!shot) return res;
    const lf = res.localFrame;
    const w = Number(ctx.viewW || cin.width || 960);
    const h = Number(ctx.viewH || cin.height || 540);
    const hw = w * 0.5, hh = h * 0.5;
    const fps = Math.max(1, Number(cin.fps || 30));
    const showLetterbox = ctx.showLetterbox !== false;
    const lbRatio = showLetterbox ? clamp(Number(cin.letterbox !== undefined ? cin.letterbox : 0.075), 0, 0.2) : 0;

    c.save();
    c.beginPath();
    c.rect(-hw, -hh, w, h);
    c.clip();

    const grad = c.createLinearGradient(0, -hh, 0, hh);
    grad.addColorStop(0, shot.bgTop || "#0a1024");
    grad.addColorStop(0.5, shot.bgMid || "#142447");
    grad.addColorStop(1, shot.bgBottom || "#1f3c63");
    c.fillStyle = grad;
    c.fillRect(-hw, -hh, w, h);

    const cam = sampleTrackKeys(shot.cameraKeys || [], lf, { x: 0, y: 0, zoom: 1, rot: 0, shake: 0 });
    const shAmt = Number(cam.shake || 0);
    const shX = shAmt > 0.01 ? (Math.sin(lf * 2.7) * 0.6 + Math.cos(lf * 4.3) * 0.4) * shAmt : 0;
    const shY = shAmt > 0.01 ? (Math.cos(lf * 3.1) * 0.6 + Math.sin(lf * 5.1) * 0.4) * shAmt : 0;
    const camX = cam.x + shX, camY = cam.y + shY;
    const camZoom = Math.max(0.15, cam.zoom);

    const rigsMap = ctx.rigsMap || {};
    const springCache = ctx.springStates || {};

    for (let ti = 0; ti < (shot.tracks || []).length; ti++) {
      const tr = shot.tracks[ti];
      if (!tr || tr.visible === false) continue;
      if (tr.kind === "subtitle" && ctx.showSubtitles === false) continue;
      if (tr.kind === "callout" && ctx.showCallouts === false) continue;
      const st = sampleTrack(tr, lf);
      if (!st.active || st.alpha <= 0.005) continue;

      const par = tr.parallax !== undefined ? Number(tr.parallax) : 1;
      const effZoom = lerp(1, camZoom, clamp(par, 0, 1.25));
      c.save();
      c.globalAlpha *= st.alpha;
      if (tr.kind === "subtitle") {
        c.translate(st.x, st.y);
        drawSubtitle(c, tr, w, h, lbRatio);
        c.restore();
        continue;
      }

      c.scale(effZoom, effZoom);
      if (cam.rot) c.rotate(-cam.rot * DEG);
      c.translate(-camX * par + st.x, -camY * par + st.y);
      if (st.rot) c.rotate(st.rot * DEG);
      if (st.sx !== 1 || st.sy !== 1) c.scale(st.sx, st.sy);

      if (tr.kind === "rig") {
        const rig = rigsMap[tr.rigId] || (window.AssemblageRigs && window.AssemblageRigs.getRig(tr.rigId));
        if (rig) {
          const rigFps = Math.max(1, Number(rig.fps || 30));
          const rigFrame = (lf / fps) * rigFps * Number(st.clipSpeed || 1);
          const spKey = `${res.shotIdx}_${tr.id || ti}`;
          if (!springCache[spKey]) springCache[spKey] = {};
          const objXf = matFromTR(st.x, st.y, st.rot, st.sx * (st.flipX ? -1 : 1), st.sy);
          const invObj = matInv(objXf);
          const lk = matApply(invObj, st.lookX, st.lookY);
          const pose = evaluateRig(rig, {
            variantId: st.variant,
            clipId: st.clip,
            mood: st.mood,
            frame: rigFrame,
            lookEnabled: true,
            lookTarget: { x: lk[0], y: lk[1] },
            springStrength: tr.springStrength !== undefined ? Number(tr.springStrength) : 1,
            springState: springCache[spKey],
            dt: Number(ctx.dt || 0),
          });
          drawRigPose(c, rig, pose, 0, 0, { flipX: st.flipX });
        }
      } else if (tr.kind === "preset_vector") {
        drawPresetVector(c, tr, lf, w, h);
      } else if (tr.kind === "shape") {
        drawShape(c, tr.shape || {}, { tint: "#6be5b8", suit: "#355070", accent: "#ffd32a" });
      } else if (tr.kind === "callout") {
        drawCallout(c, tr, lf);
      } else if (tr.kind === "visual" && window.AssemblageVisuals) {
        const vOpts = tr.tint ? { direct: true, tint: tr.tint } : { direct: true };
        window.AssemblageVisuals.drawVisual(c, tr.visualId, 0, 0, vOpts);
      } else if (tr.kind === "symbol" && window.AssemblageVisuals) {
        const sOpts = tr.tint ? { tint: tr.tint } : undefined;
        window.AssemblageVisuals.drawAnimation(c, tr.symbolId, 0, 0, lf / fps, sOpts);
      }
      c.restore();
    }

    const vig = clamp(Number(shot.vignette || 0), 0, 0.75);
    if (vig > 0.01) {
      const vr0 = Math.min(w, h) * 0.25;
      const vr1 = Math.hypot(hw, hh);
      const vg = c.createRadialGradient(0, 0, vr0, 0, 0, vr1);
      vg.addColorStop(0, "rgba(3,6,16,0)");
      vg.addColorStop(0.65, `rgba(3,6,16,${(vig * 0.38).toFixed(3)})`);
      vg.addColorStop(1, `rgba(3,6,16,${vig.toFixed(3)})`);
      c.fillStyle = vg;
      c.fillRect(-hw, -hh, w, h);
    }

    if (lbRatio > 0.005) {
      const lbH = h * lbRatio;
      c.fillStyle = "#05070c";
      c.fillRect(-hw, -hh, w, lbH);
      c.fillRect(-hw, hh - lbH, w, lbH);
    }

    const drawTrans = (ttype, a) => {
      if (a <= 0.005) return;
      if (ttype === "fade_black") { c.fillStyle = `rgba(5,7,14,${a})`; c.fillRect(-hw, -hh, w, h); }
      else if (ttype === "flash_white") { c.fillStyle = `rgba(255,250,230,${a})`; c.fillRect(-hw, -hh, w, h); }
      else if (ttype === "wipe_left") { const ww = w * a; c.fillStyle = "rgba(8,12,24,0.96)"; c.fillRect(hw - ww, -hh, ww, h); }
      else if (ttype === "iris") {
        const rHole = Math.max(0, (1 - a) * Math.hypot(hw, hh));
        c.fillStyle = "rgba(5,7,14,0.98)";
        c.beginPath();
        c.rect(-hw, -hh, w, h);
        c.arc(0, 0, rHole, 0, TAU, true);
        c.fill();
      } else if (ttype === "crossfade" && !ctx.skipTransition) {
        const shots = Array.isArray(cin.shots) ? cin.shots : [];
        if (res.nextShotIdx >= 0 && res.nextShotIdx < shots.length && ctx._xfadeCanvas) {
          const xfc = ctx._xfadeCanvas;
          const tw = Math.max(1, Math.round(w));
          const th = Math.max(1, Math.round(h));
          if (xfc.width !== tw || xfc.height !== th) {
            xfc.width = tw;
            xfc.height = th;
          }
          const xfCtx = xfc.getContext("2d");
          if (xfCtx) {
            const tdur = Math.max(1, Number((shot.transition && shot.transition.duration) || 12));
            const nextLf = Math.max(0, (lf - (res.shotDuration - tdur)) * 0.35);
            xfCtx.setTransform(1, 0, 0, 1, 0, 0);
            xfCtx.clearRect(0, 0, tw, th);
            xfCtx.translate(tw * 0.5, th * 0.5);
            drawCinematic(xfCtx, cin, res.shotStart + res.shotDuration + nextLf, Object.assign({}, ctx, {
              skipTransition: true,
              showLetterbox: false,
            }));
            c.save();
            c.globalAlpha *= smoothstep(a);
            c.drawImage(xfc, -hw, -hh, w, h);
            c.restore();
            return;
          }
        }
        c.fillStyle = `rgba(6,10,24,${smoothstep(a) * 0.65})`;
        c.fillRect(-hw, -hh, w, h);
      }
    };
    drawTrans(res.outType, res.outAlpha);
    drawTrans(res.inType, res.inAlpha);

    c.restore();
    return res;
  }

  // ============================================================
  // GENERATIVE CINEMATIC MUSIC (WebAudio)
  // ============================================================
  function startCinematicGenerativeMusic(musicCfg) {
    if (!musicCfg || typeof window === "undefined") return null;
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isMusicMuted === "function" && ha.isMusicMuted()) return null;
      const rawMusic = localStorage.getItem("assemblage_music_muted");
      if (rawMusic === "1") return null;
      if (rawMusic === null && localStorage.getItem("assemblage_audio_muted") === "1") return null;
    } catch (_e) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    let ac = null;
    try {
      ac = new AC();
    } catch (_e) {
      return null;
    }
    if (ac.state === "suspended") {
      try { ac.resume().catch(() => {}); } catch (_e) {}
    }

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.16;

    const master = ac.createGain();
    master.gain.setValueAtTime(0.28, ac.currentTime);
    comp.connect(master);
    master.connect(ac.destination);

    // Pre-build 0.8s white noise buffer for swing percussion & sci-fi cinematic FX
    const noiseLen = Math.floor(ac.sampleRate * 0.8);
    const noiseBuf = ac.createBuffer(1, noiseLen, ac.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) nData[i] = Math.random() * 2 - 1;

    const preset = String(musicCfg.preset || "polypode_mystic_swing");

    // --- Percussions Tribales Génératives (Interlude Danse des Dinos) ---
    if (preset === "dino_tribal_percussion") {
      const bpm = Math.max(80, Math.min(180, Number(musicCfg.bpm || 126)));
      const sixteenthSec = 60 / bpm / 4; // grille 16e de temps pour polyrythmies tribales
      const durationSec = Math.max(3.0, Number(musicCfg.durationSec || 10.0));
      const totalSteps = Math.max(16, Math.round(durationSec / sixteenthSec));

      let stoppedTribal = false;
      let nextStep = 0;
      const tStart = ac.currentTime + 0.03;

      function playDunun(t, vol = 0.42, fHigh = 122, fLow = 46, dur = 0.24) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fHigh, t);
        osc.frequency.exponentialRampToValueAtTime(fLow, t + dur * 0.55);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }

      function playDjembe(t, freq = 215, vol = 0.28, slap = false) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = slap ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq * (slap ? 1.55 : 1.28), t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + (slap ? 0.09 : 0.14));
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, t + (slap ? 0.11 : 0.18));
        osc.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + 0.22);

        if (slap) {
          const src = ac.createBufferSource();
          src.buffer = noiseBuf;
          const bp = ac.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.setValueAtTime(1950, t);
          bp.Q.value = 2.4;
          const ng = ac.createGain();
          ng.gain.setValueAtTime(vol * 0.52, t);
          ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
          src.connect(bp);
          bp.connect(ng);
          ng.connect(comp);
          src.start(t);
          src.stop(t + 0.07);
        }
      }

      function playWoodClave(t, vol = 0.16, freq = 1580) {
        const osc = ac.createOscillator();
        const bp = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.035);
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(freq, t);
        bp.Q.value = 5.0;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.048);
        osc.connect(bp);
        bp.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + 0.06);
      }

      function playShaker(t, vol = 0.085, dur = 0.045) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ac.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(5600, t);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        src.connect(hp);
        hp.connect(g);
        g.connect(comp);
        src.start(t);
        src.stop(t + dur + 0.02);
      }

      function playTribalHorn(t, freq = 146.83, dur = 0.55, vol = 0.11) {
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq * 0.94, t);
        osc.frequency.linearRampToValueAtTime(freq, t + 0.08);
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(520, t);
        flt.frequency.linearRampToValueAtTime(980, t + dur * 0.45);
        flt.frequency.exponentialRampToValueAtTime(320, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(flt);
        flt.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.04);
      }

      // Motifs sur 16 doubles-croches (1 mesure 4/4 tribale)
      const DUNUN_PAT  = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0];
      const DJEMBE_MID = [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1];
      const DJEMBE_HI  = [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0];
      const CLAVE_PAT  = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0];

      function scheduleTribalStep(stepIdx) {
        const localStep = musicCfg.loop ? (stepIdx % totalSteps) : stepIdx;
        const t = tStart + stepIdx * sixteenthSec;
        const sec = localStep * sixteenthSec;
        const barStep = localStep % 16;

        // Enveloppe globale d'intensité selon la phase de l'interlude (10s)
        let energy = 1.0;
        if (sec < 1.8) energy = 0.52 + (sec / 1.8) * 0.48;
        else if (sec >= 8.7) energy = Math.max(0.18, 1.0 - (sec - 8.7) / 1.3);

        // Phase 1 : Arrivée (appels de dunun + shakers)
        if (DUNUN_PAT[barStep]) {
          playDunun(t, 0.38 * energy, barStep === 0 ? 132 : 114, 46, barStep === 0 ? 0.28 : 0.20);
        }

        // Shakers continus à partir de 0.6s
        if (sec >= 0.6 && sec < 9.3) {
          const accent = (barStep % 4 === 0) ? 1.0 : (barStep % 2 === 0 ? 0.65 : 0.42);
          playShaker(t, 0.085 * energy * accent, barStep % 4 === 0 ? 0.055 : 0.036);
        }

        // Djembés & Congas (à partir de 1.5s, plus intenses entre 4.5s et 8.5s)
        if (sec >= 1.5 && sec < 9.2) {
          const intense = (sec >= 4.5 && sec < 8.5);
          if (DJEMBE_MID[barStep]) {
            playDjembe(t, 205 + (barStep % 3) * 14, (intense ? 0.30 : 0.24) * energy, false);
          }
          if (DJEMBE_HI[barStep] || (intense && barStep === 15)) {
            playDjembe(t, 330 + (barStep % 2) * 28, (intense ? 0.28 : 0.22) * energy, true);
          }
          if (CLAVE_PAT[barStep] && sec >= 2.0 && sec < 8.7) {
            playWoodClave(t, 0.14 * energy, barStep === 0 || barStep === 6 ? 1680 : 1460);
          }
        }

        // Roulement tribal + grand stomp final (7.5s -> 8.6s)
        if (sec >= 7.5 && sec < 8.35) {
          const rollProg = (sec - 7.5) / 0.85;
          playDjembe(t, 190 + rollProg * 190, 0.24 + rollProg * 0.14, localStep % 2 === 1);
        }
        if (Math.abs(sec - 8.45) < sixteenthSec * 0.6) {
          playDunun(t, 0.52, 145, 38, 0.45);
          playTribalHorn(t, 146.83, 0.72, 0.14);
          playTribalHorn(t + 0.02, 220.00, 0.68, 0.10);
        }
        // Cors tribaux aux transitions de phase (1.8s et 4.5s)
        if (Math.abs(sec - 1.8) < sixteenthSec * 0.6) {
          playTribalHorn(t, 146.83, 0.52, 0.12);
        }
        if (Math.abs(sec - 4.5) < sixteenthSec * 0.6) {
          playTribalHorn(t, 196.00, 0.56, 0.12);
        }
      }

      const tribalTimerId = window.setInterval(() => {
        if (stoppedTribal) return;
        const horizon = ac.currentTime + 0.4;
        while (tStart + nextStep * sixteenthSec <= horizon) {
          if (!musicCfg.loop && nextStep >= totalSteps) break;
          scheduleTribalStep(nextStep);
          nextStep++;
        }
      }, 75);

      const tribalInitHorizon = ac.currentTime + 0.4;
      while (tStart + nextStep * sixteenthSec <= tribalInitHorizon && nextStep < totalSteps) {
        scheduleTribalStep(nextStep);
        nextStep++;
      }

      return {
        resume() {
          if (!stoppedTribal && ac.state === "suspended") {
            try { ac.resume().catch(() => {}); } catch (_e) {}
          }
        },
        stop() {
          if (stoppedTribal) return;
          stoppedTribal = true;
          window.clearInterval(tribalTimerId);
          try {
            const now = ac.currentTime;
            master.gain.cancelScheduledValues(now);
            master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
            master.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            window.setTimeout(() => {
              try { ac.close().catch(() => {}); } catch (_e) {}
            }, 120);
          } catch (_e) {
            try { ac.close().catch(() => {}); } catch (_e2) {}
          }
        },
      };
    }

    // --- Bandes-son génératives Sci-Fi (Arrivée, Crash, Victoire, Exploration) ---
    if (preset.startsWith("scifi_")) {
      const durationSec = Math.max(3.0, Number(musicCfg.durationSec || 15.0));
      const shotStarts = Array.isArray(musicCfg.shotStartsSec) && musicCfg.shotStartsSec.length > 0
        ? musicCfg.shotStartsSec.map((s) => Number(s) || 0)
        : [0, durationSec / 3, (durationSec * 2) / 3];
      const stepSec = 0.25; // grille 1/4 s précise pour effets synchronisés aux plans
      const totalSteps = Math.max(8, Math.round(durationSec / stepSec));

      let stoppedSciFi = false;
      let nextStep = 0;
      const tStart = ac.currentTime + 0.03;

      function playSfPad(t, freqs, dur, vol = 0.12, cutStart = 420, cutEnd = 1650) {
        const flt = ac.createBiquadFilter();
        flt.type = "lowpass";
        flt.Q.setValueAtTime(2.2, t);
        flt.frequency.setValueAtTime(cutStart, t);
        flt.frequency.linearRampToValueAtTime(cutEnd, t + dur * 0.45);
        flt.frequency.exponentialRampToValueAtTime(Math.max(180, cutStart * 0.8), t + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + Math.min(0.65, dur * 0.28));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        flt.connect(g);
        g.connect(comp);
        freqs.forEach((f, idx) => {
          const osc = ac.createOscillator();
          osc.type = idx === 0 ? "sawtooth" : "triangle";
          osc.frequency.setValueAtTime(f, t);
          osc.detune.setValueAtTime((idx % 2 === 0 ? -5 : 5), t);
          osc.connect(flt);
          osc.start(t);
          osc.stop(t + dur + 0.04);
        });
      }

      function playSfArp(t, freq, dur = 0.34, vol = 0.11, wave = "triangle") {
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, t);
        flt.type = "lowpass";
        flt.Q.setValueAtTime(2.6, t);
        flt.frequency.setValueAtTime(Math.min(6000, freq * 5.0), t);
        flt.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.3), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(flt);
        flt.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }

      function playSfAlarm(t, f1 = 780, f2 = 520, dur = 0.16, vol = 0.09) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sawtooth";
        const flt = ac.createBiquadFilter();
        flt.type = "bandpass";
        flt.frequency.setValueAtTime(1100, t);
        flt.Q.setValueAtTime(2.0, t);
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(flt);
        flt.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      }

      function playSfWhoosh(t, fStart = 900, fEnd = 160, dur = 1.2, vol = 0.14) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const flt = ac.createBiquadFilter();
        flt.type = "bandpass";
        flt.Q.setValueAtTime(2.6, t);
        flt.frequency.setValueAtTime(fStart, t);
        flt.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), t + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(comp);
        src.start(t);
        src.stop(t + dur + 0.04);

        const osc = ac.createOscillator();
        const og = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(Math.max(50, fStart * 0.45), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(42, fEnd * 0.5), t + dur);
        og.gain.setValueAtTime(0.0001, t);
        og.gain.linearRampToValueAtTime(vol * 0.55, t + dur * 0.3);
        og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(og);
        og.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.04);
      }

      function playSfBoom(t, vol = 0.38) {
        const sub = ac.createOscillator();
        const sg = ac.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(145, t);
        sub.frequency.exponentialRampToValueAtTime(32, t + 0.55);
        sg.gain.setValueAtTime(0.0001, t);
        sg.gain.linearRampToValueAtTime(vol, t + 0.012);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        sub.connect(sg);
        sg.connect(comp);
        sub.start(t);
        sub.stop(t + 0.90);

        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const flt = ac.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(1900, t);
        flt.frequency.exponentialRampToValueAtTime(160, t + 0.72);
        const ng = ac.createGain();
        ng.gain.setValueAtTime(vol * 0.58, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
        src.connect(flt);
        flt.connect(ng);
        ng.connect(comp);
        src.start(t);
        src.stop(t + 0.78);
      }

      function playSfAirlock(t, dur = 0.75, vol = 0.11) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const flt = ac.createBiquadFilter();
        flt.type = "bandpass";
        flt.Q.setValueAtTime(3.0, t);
        flt.frequency.setValueAtTime(2800, t);
        flt.frequency.exponentialRampToValueAtTime(900, t + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(comp);
        src.start(t);
        src.stop(t + dur + 0.04);
      }

      function playSfTheremin(t, fStart, fEnd, dur = 1.6, vol = 0.095) {
        const osc = ac.createOscillator();
        const lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fStart, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), t + dur);
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.8, t);
        lfoGain.gain.setValueAtTime(Math.max(4, fStart * 0.022), t);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + Math.min(0.32, dur * 0.28));
        g.gain.setValueAtTime(vol * 0.88, t + Math.max(0.35, dur * 0.72));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(comp);
        osc.start(t);
        lfo.start(t);
        osc.stop(t + dur + 0.05);
        lfo.stop(t + dur + 0.05);
      }

      function playSfBoing(t, fLow = 210, fHigh = 640, dur = 0.24, vol = 0.13) {
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(fLow, t);
        osc.frequency.exponentialRampToValueAtTime(fHigh, t + dur * 0.42);
        osc.frequency.exponentialRampToValueAtTime(fLow * 1.35, t + dur);
        flt.type = "bandpass";
        flt.frequency.setValueAtTime(fHigh * 1.4, t);
        flt.Q.setValueAtTime(3.2, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(flt);
        flt.connect(g);
        g.connect(comp);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }

      const shotSteps = shotStarts.map((ss) => Math.round(ss / stepSec));
      const WEIRD_WT = [130.81, 146.83, 164.81, 185.00, 207.65, 233.08, 261.63, 293.66, 329.63, 369.99, 415.30, 466.16, 523.25, 587.33, 659.25, 739.99, 830.61];

      const shot1Sec = shotStarts[1] !== undefined ? shotStarts[1] : durationSec * 0.33;
      const shot2Sec = shotStarts[2] !== undefined ? shotStarts[2] : durationSec * 0.66;
      const shot3Sec = shotStarts[3] !== undefined ? shotStarts[3] : durationSec * 0.78;
      const s1Step = Math.round(shot1Sec / stepSec);
      const s2Step = Math.round(shot2Sec / stepSec);
      const s3Step = Math.round(shot3Sec / stepSec);

      const LYDIAN_F = [174.61, 196.00, 220.00, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 659.25, 783.99];
      const MINOR_D = [146.83, 164.81, 174.61, 196.00, 220.00, 233.08, 261.63, 293.66, 349.23, 440.00, 523.25, 587.33];

      function scheduleSciFiStep(stepIdx) {
        const localStep = musicCfg.loop ? (stepIdx % totalSteps) : stepIdx;
        const t = tStart + stepIdx * stepSec;

        if (preset === "scifi_arrival") {
          // Plan 1 : Approche en panique
          if (localStep === 0) {
            playSfPad(t, [174.61, 261.63, 329.63], Math.max(2.5, shot1Sec - 0.3), 0.13, 380, 1400);
          }
          if (localStep < s1Step) {
            if (localStep === 2 || localStep === 6 || localStep === 10) {
              playSfArp(t, LYDIAN_F[7 + (localStep % 4)], 0.32, 0.09, "sine");
            }
            if (localStep >= Math.max(4, s1Step - 12) && localStep < s1Step - 4 && localStep % 2 === 0) {
              playSfAlarm(t, 820, 540, 0.14, 0.085);
            }
            if (localStep === Math.max(2, s1Step - 5)) {
              playSfWhoosh(t, 1200, 140, 1.25, 0.16);
            }
          } else if (localStep === s1Step) {
            // Plan 2 : BOOM atterrissage mouvementé !
            playSfBoom(t, 0.40);
            playSfPad(t + 0.3, [146.83, 220.00, 261.63], Math.max(2.5, shot2Sec - shot1Sec - 0.3), 0.11, 320, 1100);
          } else if (localStep > s1Step && localStep < s2Step) {
            const rel = localStep - s1Step;
            if (rel === 5) playSfAirlock(t, 0.72, 0.11);
            if (rel === 9 || rel === 11 || rel === 13 || rel === 15) {
              // Sortie bondissante de l'alien
              playSfArp(t, LYDIAN_F[5 + ((rel - 9) % 5)], 0.26, 0.11, "triangle");
            }
          } else if (localStep === s2Step) {
            // Plan 3 : Découverte émerveillée du cristal astral
            playSfPad(t, [174.61, 261.63, 329.63, 392.00], Math.max(3.0, durationSec - shot2Sec), 0.15, 520, 2400);
            playSfArp(t, LYDIAN_F[7], 0.55, 0.12, "sine");
          } else {
            const rel = localStep - s2Step;
            if (rel === 3 || rel === 5 || rel === 7 || rel === 9 || rel === 12) {
              const idx = Math.min(LYDIAN_F.length - 1, 7 + Math.floor(rel / 2));
              playSfArp(t, LYDIAN_F[idx], 0.52, 0.11, "sine");
            }
            if (localStep === totalSteps - 5) {
              playSfPad(t, [174.61, 261.63, 349.23, 440.00, 523.25], 1.3, 0.16, 800, 2600);
              playSfArp(t, 698.46, 0.9, 0.12, "sine");
            }
          }
        } else if (preset === "scifi_crash") {
          // Plan 1 : Panne en orbite / Astéroïde
          if (localStep === 0) {
            playSfPad(t, [146.83, 220.00, 261.63], Math.max(3.0, shot1Sec), 0.13, 340, 1300);
          }
          if (localStep < s1Step) {
            if (localStep % 4 === 2 && localStep < s1Step - 4) {
              playSfAlarm(t, 920, 620, 0.15, 0.085);
            }
            if (localStep === Math.max(2, s1Step - 5)) {
              playSfWhoosh(t, 1400, 120, 1.3, 0.18);
            }
          } else if (localStep === s1Step) {
            // Plan 2 : Le Crash !
            playSfBoom(t, 0.44);
            playSfPad(t + 0.35, [116.54, 174.61, 220.00], Math.max(3.0, shot2Sec - shot1Sec), 0.12, 280, 980);
          } else if (localStep > s1Step && localStep < s2Step) {
            const rel = localStep - s1Step;
            if (rel === 6) playSfAirlock(t, 0.65, 0.10);
            if (rel % 6 === 4) {
              playSfArp(t, MINOR_D[6 + (rel % 4)], 0.38, 0.09, "sine");
            }
          } else if (localStep === s2Step) {
            // Plan 3 : Polypodes / Conseil mystérieux
            playSfPad(t, [146.83, 220.00, 261.63, 329.63], Math.max(3.0, (shotStarts.length > 3 ? shot3Sec : durationSec) - shot2Sec), 0.13, 420, 1600);
            playSfArp(t, 587.33, 0.55, 0.10, "sine");
          } else if (shotStarts.length > 3 && localStep === s3Step) {
            // Plan 4 : Appel des Dinos / Pacte
            playSfPad(t, [174.61, 261.63, 349.23, 440.00], Math.max(2.5, durationSec - shot3Sec), 0.15, 500, 2200);
            playSfArp(t, 523.25, 0.55, 0.12, "triangle");
          } else if (localStep % 4 === 0) {
            const pool = localStep >= s3Step ? LYDIAN_F : MINOR_D;
            playSfArp(t, pool[(localStep / 4) % pool.length], 0.42, 0.09, "sine");
          }
        } else if (preset === "scifi_victory") {
          if (localStep === 0 || localStep === s1Step || localStep === s2Step) {
            playSfPad(t, [174.61, 261.63, 349.23, 440.00], 4.2, 0.15, 580, 2500);
          }
          if (localStep === s1Step - 2) {
            playSfWhoosh(t, 220, 1400, 1.1, 0.14);
          }
          if (localStep % 2 === 0) {
            const idx = 5 + ((localStep / 2) % 7);
            playSfArp(t, LYDIAN_F[idx], 0.38, 0.10, "triangle");
          }
          if (localStep === totalSteps - 5) {
            playSfPad(t, [174.61, 261.63, 349.23, 440.00, 659.25], 1.4, 0.17, 900, 2800);
          }
        } else if (preset === "scifi_weird") {
          // Bande-son SF étrange : drones triton/par tons, thérémine vibrant, boings synthétiques & tension
          const st1 = shotSteps[1] !== undefined ? shotSteps[1] : 12;
          const st2 = shotSteps[2] !== undefined ? shotSteps[2] : 25;
          const st3 = shotSteps[3] !== undefined ? shotSteps[3] : 31;
          const st4 = shotSteps[4] !== undefined ? shotSteps[4] : 35;
          const st5 = shotSteps[5] !== undefined ? shotSteps[5] : 38;
          const st6 = shotSteps[6] !== undefined ? shotSteps[6] : 42;
          const st7 = shotSteps[7] !== undefined ? shotSteps[7] : 50;
          const st8 = shotSteps[8] !== undefined ? shotSteps[8] : 63;

          if (localStep < st1) {
            // Plan 1 : Contemplation Volcan (drone grave étrange + thérémine lent)
            if (localStep === 0) {
              playSfPad(t, [110.00, 155.56, 196.00], Math.max(2.6, (st1 - 0) * stepSec), 0.13, 280, 1150);
              playSfTheremin(t + 0.35, 369.99, 415.30, 1.85, 0.085);
            }
            if (localStep === 6) playSfArp(t, WEIRD_WT[9], 0.65, 0.075, "sine");
            if (localStep === 9) playSfTheremin(t, 466.16, 369.99, 1.1, 0.075);
          } else if (localStep < st2) {
            // Plan 2 : Contemplation Glace (nappe cristalline triton + thérémine aigu)
            const rel = localStep - st1;
            if (rel === 0) {
              playSfPad(t, [130.81, 185.00, 233.08, 293.66], Math.max(2.6, (st2 - st1) * stepSec), 0.125, 360, 1650);
              playSfTheremin(t + 0.25, 587.33, 523.25, 1.9, 0.085);
            }
            if (rel === 4 || rel === 8 || rel === 11) {
              playSfArp(t, WEIRD_WT[11 + (rel % 5)], 0.58, 0.08, "sine");
            }
          } else if (localStep < st3) {
            // Plan 3 : La boule qui saute !
            const rel = localStep - st2;
            if (rel === 0) {
              playSfPad(t, [146.83, 207.65, 293.66], Math.max(1.4, (st3 - st2) * stepSec), 0.10, 480, 1500);
              playSfBoing(t + 0.08, 220, 620, 0.24, 0.14);
            }
            if (rel === 3) playSfBoing(t, 260, 760, 0.22, 0.14);
            if (rel === 5) playSfArp(t, WEIRD_WT[13], 0.28, 0.095, "triangle");
          } else if (localStep < st6) {
            // Plans 4, 5, 6 : 3 plans rapides, la boule s'échappe !
            if (localStep === st3) playSfBoing(t, 190, 740, 0.22, 0.16);
            if (localStep === st4) {
              playSfBoing(t, 290, 880, 0.20, 0.15);
              playSfAlarm(t + 0.06, 680, 920, 0.14, 0.07);
            }
            if (localStep === st5) {
              playSfBoing(t, 360, 1080, 0.22, 0.14);
              playSfWhoosh(t + 0.12, 420, 1550, 0.72, 0.13);
            }
            if ((localStep - st3) % 2 === 1) {
              playSfArp(t, WEIRD_WT[8 + ((localStep * 3) % 8)], 0.18, 0.095, "sawtooth");
            }
          } else if (localStep < st7) {
            // Plan 7 : L'Alien court ! (pulse SF rythmée)
            const rel = localStep - st6;
            if (rel === 0) {
              playSfPad(t, [146.83, 220.00, 293.66], Math.max(1.8, (st7 - st6) * stepSec), 0.11, 520, 1900);
            }
            playSfArp(t, WEIRD_WT[2 + ((rel * 2) % 9)], 0.16, rel % 2 === 0 ? 0.11 : 0.08, "triangle");
            if (rel === 6) playSfWhoosh(t, 320, 980, 0.5, 0.10);
          } else if (localStep < st8) {
            // Plan 8 : Plan fixe de dos — Jungle Fongique (nappe bioluminescente weird + thérémine)
            const rel = localStep - st7;
            if (rel === 0) {
              playSfPad(t, [130.81, 164.81, 207.65, 293.66], Math.max(2.8, (st8 - st7) * stepSec), 0.14, 420, 2100);
              playSfTheremin(t + 0.2, 415.30, 523.25, 2.0, 0.09);
            }
            if (rel === 4 || rel === 7 || rel === 10) {
              playSfArp(t, WEIRD_WT[10 + (rel % 6)], 0.65, 0.085, "sine");
            }
          } else {
            // Plan 9 : Plan fixe de dos — Désert Ionique (nappe cosmique électrique + finale)
            const rel = localStep - st8;
            if (rel === 0) {
              playSfPad(t, [146.83, 185.00, 233.08, 329.63], Math.max(3.0, (totalSteps - st8) * stepSec), 0.145, 500, 2400);
              playSfTheremin(t + 0.25, 523.25, 659.25, 2.2, 0.095);
            }
            if (rel === 3 || rel === 6 || rel === 9) {
              playSfArp(t, WEIRD_WT[12 + (rel % 5)], 0.6, 0.085, "sine");
            }
            if (localStep === totalSteps - 4) {
              playSfPad(t, [130.81, 185.00, 261.63, 369.99], 1.2, 0.14, 650, 1900);
            }
          }
        } else {
          // scifi_wonder : bande-son sci-fi aérée générique
          if (localStep === 0 || shotStarts.some((ss) => Math.round(ss / stepSec) === localStep)) {
            playSfPad(t, [174.61, 261.63, 329.63, 392.00], 4.0, 0.13, 440, 1800);
          }
          if (localStep % 3 === 0) {
            playSfArp(t, LYDIAN_F[5 + ((localStep / 3) % 7)], 0.45, 0.095, "sine");
          }
        }
      }

      const sfTimerId = window.setInterval(() => {
        if (stoppedSciFi) return;
        const horizon = ac.currentTime + 0.45;
        while (tStart + nextStep * stepSec <= horizon) {
          if (!musicCfg.loop && nextStep >= totalSteps) break;
          scheduleSciFiStep(nextStep);
          nextStep++;
        }
      }, 90);

      const sfInitHorizon = ac.currentTime + 0.45;
      while (tStart + nextStep * stepSec <= sfInitHorizon && nextStep < totalSteps) {
        scheduleSciFiStep(nextStep);
        nextStep++;
      }

      return {
        resume() {
          if (!stoppedSciFi && ac.state === "suspended") {
            try { ac.resume().catch(() => {}); } catch (_e) {}
          }
        },
        stop() {
          if (stoppedSciFi) return;
          stoppedSciFi = true;
          window.clearInterval(sfTimerId);
          try {
            const now = ac.currentTime;
            master.gain.cancelScheduledValues(now);
            master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
            master.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            window.setTimeout(() => {
              try { ac.close().catch(() => {}); } catch (_e) {}
            }, 120);
          } catch (_e) {
            try { ac.close().catch(() => {}); } catch (_e2) {}
          }
        },
      };
    }

    // --- Atelier Bric-Broc des Dinos (Groove bricoleur curieux & métallique ~116 BPM) ---
    if (preset === "bricbroc_workshop") {
      const bpm = Math.max(80, Math.min(165, Number(musicCfg.bpm || 116)));
      const eighthSec = 60 / bpm / 2;
      const durationSec = Math.max(3.0, Number(musicCfg.durationSec || 15.0));
      const totalSteps = Math.max(16, Math.round(durationSec / eighthSec));

      let stoppedBric = false;
      let nextStep = 0;
      const tStart = ac.currentTime + 0.03;

      // C Lydian / Pentatonique curieuse : C, D, E, F#, G, A, B
      const BASS_C = [130.81, 146.83, 164.81, 196.00, 146.83, 164.81, 185.00, 196.00];
      const LEAD_LYD = [261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25];

      function playPizzBass(t, freq, vol = 0.24, dur = 0.24) {
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(620, t);
        flt.frequency.exponentialRampToValueAtTime(190, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(flt); flt.connect(g); g.connect(comp);
        osc.start(t); osc.stop(t + dur + 0.03);
      }

      function playWoodyNote(t, freq, vol = 0.13, dur = 0.22) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(g); g.connect(comp);
        osc.start(t); osc.stop(t + dur + 0.03);
      }

      function playAnvilClink(t, freq = 1180, vol = 0.09) {
        const o1 = ac.createOscillator();
        const o2 = ac.createOscillator();
        const g = ac.createGain();
        o1.type = "triangle"; o2.type = "sine";
        o1.frequency.setValueAtTime(freq, t);
        o2.frequency.setValueAtTime(freq * 1.49, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
        o1.connect(g); o2.connect(g); g.connect(comp);
        o1.start(t); o2.start(t);
        o1.stop(t + 0.16); o2.stop(t + 0.16);
      }

      function playGearTick(t, vol = 0.05) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(3400, t);
        bp.Q.value = 3.5;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.035);
        src.connect(bp); bp.connect(g); g.connect(comp);
        src.start(t); src.stop(t + 0.05);
      }

      const MELODY_IDX = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 6, 7, 5, 4, 2];

      function scheduleBricStep(stepIdx) {
        const localStep = musicCfg.loop ? (stepIdx % totalSteps) : stepIdx;
        const t = tStart + stepIdx * eighthSec;
        const sec = localStep * eighthSec;
        const barStep = localStep % 8;

        // Walking bass sur les temps pairs
        if (barStep % 2 === 0) {
          const bFreq = BASS_C[(Math.floor(localStep / 2)) % BASS_C.length];
          playPizzBass(t, bFreq, 0.25, eighthSec * 1.4);
        }

        // Cliquetis mécaniques légers en continu
        playGearTick(t, barStep % 2 === 0 ? 0.045 : 0.032);

        // Coups d'enclume / clé à molette sur contretemps (plans craft & ensemble)
        if ((barStep === 3 || barStep === 7) && (sec < 5.8 || sec >= 11.4)) {
          playAnvilClink(t, barStep === 3 ? 1120 : 1480, 0.085);
        }

        // Mélodie curieuse & réfléchie (marche mains dans le dos + observation du savant)
        if (barStep % 2 === 0 || (localStep % 16 === 5) || (localStep % 16 === 13)) {
          const note = LEAD_LYD[MELODY_IDX[localStep % MELODY_IDX.length]];
          const isSavant = sec >= 8.6 && sec < 12.2;
          playWoodyNote(t, isSavant ? note * 1.5 : note, isSavant ? 0.11 : 0.135, eighthSec * 1.5);
        }
      }

      const bricTimerId = window.setInterval(() => {
        if (stoppedBric) return;
        const horizon = ac.currentTime + 0.45;
        while (tStart + nextStep * eighthSec <= horizon) {
          if (!musicCfg.loop && nextStep >= totalSteps) break;
          scheduleBricStep(nextStep);
          nextStep++;
        }
      }, 90);

      const bricInitHorizon = ac.currentTime + 0.45;
      while (tStart + nextStep * eighthSec <= bricInitHorizon && nextStep < totalSteps) {
        scheduleBricStep(nextStep);
        nextStep++;
      }

      return {
        resume() {
          if (!stoppedBric && ac.state === "suspended") {
            try { ac.resume().catch(() => {}); } catch (_e) {}
          }
        },
        stop() {
          if (stoppedBric) return;
          stoppedBric = true;
          window.clearInterval(bricTimerId);
          try {
            const now = ac.currentTime;
            master.gain.cancelScheduledValues(now);
            master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
            master.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            window.setTimeout(() => {
              try { ac.close().catch(() => {}); } catch (_e) {}
            }, 120);
          } catch (_e) {
            try { ac.close().catch(() => {}); } catch (_e2) {}
          }
        },
      };
    }

    const bpm = Math.max(60, Math.min(200, Number(musicCfg.bpm || 133.333)));
    const beatDur = 60 / bpm; // 0.45s at 133.333 BPM -> 20 beats = 9.00s
    const swing = clamp(Number(musicCfg.swing !== undefined ? musicCfg.swing : 0.64), 0.5, 0.72);
    const totalBeats = Math.max(4, Math.round(Number(musicCfg.durationSec || 9.0) / beatDur));

    // D Dorian #4 (Mystic Klezmer-Swing): D, E, F, G#, A, B, C
    const SCALE_HZ = [
      146.83, 164.81, 174.61, 207.65, 220.00, 246.94, 261.63, // oct 3 (0..6)
      293.66, 329.63, 349.23, 415.30, 440.00, 493.88, 523.25, // oct 4 (7..13)
      587.33, 659.25, 698.46, 830.61, 880.00, 987.77, 1046.50 // oct 5 (14..20)
    ];

    // 20-beat chord & walking bass blueprint aligned to the 7 shots
    const BASS_HZ = [
      73.42, 110.00, 87.31,   // Beats 0..2  (Plan 1: Dm6)
      73.42, 87.31, 103.83,   // Beats 3..5  (Plan 2: Dm6 -> E7)
      98.00, 116.54,          // Beats 6..7  (Plan 3: Gm7 / C7 break)
      73.42, 110.00, 116.54,  // Beats 8..10 (Plan 4: Dm -> Bb7)
      110.00, 138.59, 98.00,  // Beats 11..13 (Plan 5: A7#9 -> Dm)
      82.41, 103.83, 110.00,  // Beats 14..16 (Plan 6: E7 -> A7)
      73.42, 110.00, 73.42,   // Beats 17..19 (Plan 7: Dm6/9 finale)
    ];
    const CHORD_SETS = [
      [293.66, 349.23, 440.00, 493.88], // Dm6
      [329.63, 415.30, 493.88, 587.33], // E7
      [293.66, 349.23, 392.00, 523.25], // Gm7/C
      [293.66, 349.23, 415.30, 587.33], // Mystic Dm#4
      [220.00, 277.18, 392.00, 523.25], // A7#9
      [329.63, 415.30, 440.00, 523.25], // E7 -> A7
      [293.66, 349.23, 440.00, 493.88, 659.25], // Dm6/9
    ];
    const SHOT_START_BEATS = new Set([0, 3, 6, 8, 11, 14, 17]);

    let stopped = false;
    let nextBeat = 0;
    const t0 = ac.currentTime + 0.02;

    function playKick(t, gainVal = 0.34) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(128, t);
      osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      osc.connect(g); g.connect(comp);
      osc.start(t); osc.stop(t + 0.16);
    }

    function playRide(t, accent = 1.0, dur = 0.09) {
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(6400, t);
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(9200, t);
      bp.Q.value = 1.8;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.085 * accent, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(comp);
      src.start(t); src.stop(t + dur + 0.02);
    }

    function playBrushSnare(t, gainVal = 0.12) {
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2200, t);
      bp.Q.value = 0.9;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.11);
      src.connect(bp); bp.connect(g); g.connect(comp);
      src.start(t); src.stop(t + 0.13);
    }

    function playBass(t, freq, dur = 0.28, gainVal = 0.26) {
      const osc = ac.createOscillator();
      const flt = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(720, t);
      flt.frequency.exponentialRampToValueAtTime(220, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(flt); flt.connect(g); g.connect(comp);
      osc.start(t); osc.stop(t + dur + 0.02);
    }

    function playVibeChord(t, freqs, dur = 0.22, gainVal = 0.065) {
      freqs.forEach((f, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gainVal / Math.sqrt(freqs.length), t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        osc.connect(g); g.connect(comp);
        osc.start(t); osc.stop(t + dur + 0.02);
      });
    }

    function playLead(t, freq, dur = 0.18, slideTo = 0, gainVal = 0.125, wave = "triangle") {
      const osc = ac.createOscillator();
      const flt = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(Math.max(60, freq), t);
      if (slideTo > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(60, slideTo), t + Math.min(dur * 0.7, 0.12));
      }
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(2400, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      osc.connect(flt); flt.connect(g); g.connect(comp);
      osc.start(t); osc.stop(t + dur + 0.02);
    }

    function playGloup(t, baseHz, endHz, dur = 0.085, gainVal = 0.11) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(Math.max(80, baseHz), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, endHz), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g); g.connect(comp);
      osc.start(t); osc.stop(t + dur + 0.02);
    }

    function pickDegree(minIdx, maxIdx) {
      return minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1));
    }

    function scheduleBeat(bIdx) {
      const localBeat = bIdx % totalBeats;
      const t = t0 + bIdx * beatDur;
      const tSwing = t + beatDur * swing;
      const tTrip = t + beatDur * 0.34;
      const isLastLoopBeat = localBeat === totalBeats - 1;

      // Shot section index (0..6)
      let shotSec = 0;
      if (localBeat >= 17) shotSec = 6;
      else if (localBeat >= 14) shotSec = 5;
      else if (localBeat >= 11) shotSec = 4;
      else if (localBeat >= 8) shotSec = 3;
      else if (localBeat >= 6) shotSec = 2;
      else if (localBeat >= 3) shotSec = 1;

      // 1. Drums: Swing "Chabada" + Kick + Snare on 2 & 4 + cut accents
      playKick(t, SHOT_START_BEATS.has(localBeat) ? 0.38 : 0.28);
      playRide(t, localBeat % 2 === 0 ? 1.1 : 0.85, 0.11);
      if (localBeat % 2 === 1) {
        playBrushSnare(t, 0.13);
        playRide(tSwing, 1.05, 0.075);
      } else if (Math.random() < 0.72) {
        playRide(tSwing, 0.65, 0.055);
      }
      if (SHOT_START_BEATS.has(localBeat) && localBeat > 0) {
        playVibeChord(t, CHORD_SETS[shotSec], 0.32, 0.09);
      }

      // 2. Walking Bass + swung ghost pickup
      const bassF = BASS_HZ[localBeat % BASS_HZ.length];
      playBass(t, bassF, beatDur * 0.78, 0.27);
      if (!isLastLoopBeat && (localBeat % 3 === 2 || Math.random() < 0.45)) {
        const nextBass = BASS_HZ[(localBeat + 1) % BASS_HZ.length];
        playBass(tSwing, (bassF + nextBass) * 0.52, beatDur * 0.34, 0.16);
      }

      // 3. Off-beat Mystic Vibraphone comping
      if (localBeat !== 19 && (localBeat % 2 === 0 || Math.random() < 0.6)) {
        playVibeChord(tSwing, CHORD_SETS[shotSec], 0.19, 0.068);
      }

      // 4. Generative Quirky Mystic-Swing Lead & Shot-Specific Comedy SFX
      if (shotSec === 0) {
        // Plan 1: Rising mystical fanfare in D Dorian #4
        const riseNotes = [SCALE_HZ[7], SCALE_HZ[10], SCALE_HZ[14]];
        playLead(t, riseNotes[localBeat], beatDur * 0.65, riseNotes[localBeat] * 1.03, 0.12, "triangle");
        playLead(tSwing, SCALE_HZ[11 + localBeat], beatDur * 0.32, 0, 0.085, "sine");
      } else if (shotSec === 1) {
        // Plan 2: Upbeat swing melody over wide troop
        const d1 = pickDegree(7, 13);
        const d2 = d1 + (Math.random() < 0.5 ? 2 : -1);
        playLead(t, SCALE_HZ[d1], beatDur * 0.52, 0, 0.125, "square");
        playLead(tSwing, SCALE_HZ[clamp(d2, 7, 16)], beatDur * 0.34, 0, 0.105, "triangle");
      } else if (shotSec === 2) {
        // Plan 3 (Extreme Close-Up Tentacles): Suction-cup tap-dance percussion!
        playGloup(t, 260, 620, 0.075, 0.14);
        playGloup(tTrip, 420, 210, 0.065, 0.11);
        playGloup(tSwing, 340, 790, 0.075, 0.14);
      } else if (shotSec === 3) {
        // Plan 4 (Top-down Kaleidoscope): Swirling mystical arpeggio
        const arp = [7, 9, 10, 12, 14, 17];
        const a0 = arp[(localBeat * 2) % arp.length];
        const a1 = arp[(localBeat * 2 + 1) % arp.length];
        playLead(t, SCALE_HZ[a0], beatDur * 0.45, 0, 0.11, "sine");
        playLead(tTrip, SCALE_HZ[a1], beatDur * 0.35, 0, 0.095, "triangle");
        playLead(tSwing, SCALE_HZ[a0 + 2], beatDur * 0.35, 0, 0.10, "sine");
      } else if (shotSec === 4) {
        // Plan 5 (Close-up Funny Face): Comedic whistle & cheeky boings!
        if (localBeat === 11) {
          playGloup(t, 380, 960, 0.16, 0.13);
          playLead(tSwing, SCALE_HZ[15], beatDur * 0.35, SCALE_HZ[14], 0.11, "sine");
        } else if (localBeat === 12) {
          playLead(t, SCALE_HZ[14], beatDur * 0.4, SCALE_HZ[17], 0.12, "sine");
          playGloup(tSwing, 520, 240, 0.11, 0.12);
        } else {
          playLead(t, SCALE_HZ[13], beatDur * 0.38, SCALE_HZ[14], 0.12, "triangle");
          playGloup(tSwing, 310, 690, 0.09, 0.12);
        }
      } else if (shotSec === 5) {
        // Plan 6 (Travelling Acrobatic Duo): High-energy swing chase
        const d1 = pickDegree(10, 16);
        const d2 = clamp(d1 + (localBeat === 16 ? 2 : 1), 10, 18);
        playLead(t, SCALE_HZ[d1], beatDur * 0.46, 0, 0.13, "triangle");
        playLead(tTrip, SCALE_HZ[clamp(d1 - 1, 7, 17)], beatDur * 0.25, 0, 0.08, "sine");
        playLead(tSwing, SCALE_HZ[d2], beatDur * 0.36, 0, 0.115, "square");
      } else {
        // Plan 7 (Finale & Final Pose): Triumphant swing climax + comedic final "ba-da-boing!"
        if (localBeat === 17) {
          playLead(t, SCALE_HZ[14], beatDur * 0.55, 0, 0.14, "triangle");
          playLead(tSwing, SCALE_HZ[16], beatDur * 0.35, 0, 0.13, "triangle");
        } else if (localBeat === 18) {
          playLead(t, SCALE_HZ[17], beatDur * 0.48, SCALE_HZ[18], 0.14, "triangle");
          playVibeChord(tSwing, [293.66, 440.00, 587.33, 659.25], 0.65, 0.12);
          playGloup(tSwing, 220, 640, 0.12, 0.13);
        } else {
          // Beat 19: crisp final sting & funny pop!
          playKick(t, 0.42);
          playBrushSnare(t, 0.16);
          playVibeChord(t, CHORD_SETS[6], beatDur * 0.85, 0.13);
          playGloup(t + beatDur * 0.36, 360, 880, 0.11, 0.13);
        }
      }
    }

    const timerId = window.setInterval(() => {
      if (stopped) return;
      const horizon = ac.currentTime + 0.45;
      while (t0 + nextBeat * beatDur <= horizon) {
        if (!musicCfg.loop && nextBeat >= totalBeats) break;
        scheduleBeat(nextBeat);
        nextBeat++;
      }
    }, 100);

    // Schedule first beats immediately for zero-latency start
    const initHorizon = ac.currentTime + 0.45;
    while (t0 + nextBeat * beatDur <= initHorizon && nextBeat < totalBeats) {
      scheduleBeat(nextBeat);
      nextBeat++;
    }

    return {
      resume() {
        if (!stopped && ac.state === "suspended") {
          try { ac.resume().catch(() => {}); } catch (_e) {}
        }
      },
      stop() {
        if (stopped) return;
        stopped = true;
        window.clearInterval(timerId);
        try {
          const now = ac.currentTime;
          master.gain.cancelScheduledValues(now);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
          master.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
          window.setTimeout(() => {
            try { ac.close().catch(() => {}); } catch (_e) {}
          }, 110);
        } catch (_e) {
          try { ac.close().catch(() => {}); } catch (_e2) {}
        }
      },
    };
  }

  // ============================================================
  // PUBLIC REGISTRIES & HELPERS
  // ============================================================
  const rigsRegistry = new Map();
  const rigHashes = new Map();
  const cinsRegistry = new Map();
  const cinHashes = new Map();

  function hashJsonText(str) {
    const s = String(str || "");
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return `${s.length}:${h.toString(36)}`;
  }

  function getAssetPrefix() {
    const bd = window.__ASSEMBLAGE_BOOT_DATA;
    return (bd && bd.scenarioMeta && bd.scenarioMeta.assetBase) ? bd.scenarioMeta.assetBase : "";
  }

  const AssemblageRigs = {
    evalEase,
    evaluateRig,
    drawRigPose,
    registerRig(rig) {
      if (rig && rig.id) rigsRegistry.set(rig.id, rig);
    },
    getRig(id) {
      return rigsRegistry.get(id) || null;
    },
    async loadRig(id, forceReload = false) {
      if (!forceReload && rigsRegistry.has(id)) return rigsRegistry.get(id);
      const url = `${getAssetPrefix()}config/visuals/rigs/${id}.json?_ts=${Date.now()}`;
      try {
        const r = await fetch(url, { cache: "no-store" });
        if (!r.ok) return null;
        const rawText = await r.text();
        const nextHash = hashJsonText(rawText);
        if (forceReload && rigHashes.get(id) === nextHash && rigsRegistry.has(id)) {
          return { unchanged: true, data: rigsRegistry.get(id) };
        }
        const data = JSON.parse(rawText);
        if (data && data.id) {
          rigsRegistry.set(data.id, data);
          rigHashes.set(data.id, nextHash);
          if (data.id !== id) rigHashes.set(id, nextHash);
        }
        return data;
      } catch (_e) { return null; }
    },
    async reloadLoadedRigs() {
      const ids = Array.from(rigsRegistry.keys());
      if (!ids.length) return false;
      let changed = false;
      await Promise.all(ids.map(async (id) => {
        const res = await AssemblageRigs.loadRig(id, true);
        if (res && !res.unchanged) changed = true;
      }));
      return changed;
    },
    drawRig(c, rigOrId, x, y, state = {}, opts = {}) {
      const rig = typeof rigOrId === "string" ? rigsRegistry.get(rigOrId) : rigOrId;
      if (!rig) {
        if (typeof rigOrId === "string") AssemblageRigs.loadRig(rigOrId);
        return false;
      }
      const pose = evaluateRig(rig, state);
      drawRigPose(c, rig, pose, x, y, opts);
      return true;
    },
    createController(rigOrId) {
      const springState = {};
      return {
        state: {
          variantId: "", clipId: "", blendClipId: "", blendWeight: 0,
          mood: "curieux", frame: 0, lookEnabled: true,
          lookTarget: { x: 90, y: -60 }, springStrength: 1.0, squash: 0.0, springState,
        },
        step(dt) {
          const rig = typeof rigOrId === "string" ? rigsRegistry.get(rigOrId) : rigOrId;
          if (!rig) return null;
          const fps = Math.max(1, Number(rig.fps || 30));
          this.state.frame += dt * fps;
          this.state.dt = dt;
          return evaluateRig(rig, this.state);
        },
        draw(c, x, y, opts = {}) {
          const rig = typeof rigOrId === "string" ? rigsRegistry.get(rigOrId) : rigOrId;
          if (!rig) return;
          const pose = evaluateRig(rig, this.state);
          drawRigPose(c, rig, pose, x, y, opts);
        },
      };
    },
  };

  const AssemblageCinematics = {
    totalDuration,
    resolveGlobalFrame,
    sampleTrack,
    drawCinematic,
    startGenerativeMusic: startCinematicGenerativeMusic,
    registerCinematic(cin) {
      if (cin && cin.id) cinsRegistry.set(cin.id, cin);
    },
    getCinematic(id) {
      return cinsRegistry.get(id) || null;
    },
    async listCinematics() {
      const fallback = [{ id: "arrivee_vaisseau_alien", name: "🛸 L'Atterrissage de l'Alien (3 Plans)", description: "Mini-dramaturgie en 3 plans." }];
      const url = `${getAssetPrefix()}config/visuals/cinematics/manifest.json?_ts=${Date.now()}`;
      try {
        const r = await fetch(url, { cache: "no-store" });
        if (!r.ok) return fallback;
        const data = await r.json();
        if (data && Array.isArray(data.cinematics) && data.cinematics.length) {
          return data.cinematics.filter((c) => c && c.id);
        }
        return fallback;
      } catch (_e) {
        return fallback;
      }
    },
    async loadCinematic(id, forceReload = false) {
      if (!forceReload && cinsRegistry.has(id)) return cinsRegistry.get(id);
      const url = `${getAssetPrefix()}config/visuals/cinematics/${id}.json?_ts=${Date.now()}`;
      try {
        const r = await fetch(url, { cache: "no-store" });
        if (!r.ok) return null;
        const rawText = await r.text();
        const nextHash = hashJsonText(rawText);
        if (forceReload && cinHashes.get(id) === nextHash && cinsRegistry.has(id)) {
          return { unchanged: true, data: cinsRegistry.get(id) };
        }
        const data = JSON.parse(rawText);
        if (data && data.id) {
          cinsRegistry.set(data.id, data);
          cinHashes.set(data.id, nextHash);
          if (data.id !== id) cinHashes.set(id, nextHash);
          const tasks = [];
          const seen = new Set();
          for (const sh of (data.shots || [])) {
            for (const tr of (sh.tracks || [])) {
              if (!tr) continue;
              if (tr.kind === "rig" && tr.rigId && !seen.has(`r:${tr.rigId}`)) {
                seen.add(`r:${tr.rigId}`);
                tasks.push(AssemblageRigs.loadRig(tr.rigId, forceReload));
              } else if (tr.kind === "visual" && tr.visualId && !seen.has(`v:${tr.visualId}`) && window.AssemblageVisuals && typeof window.AssemblageVisuals.ensureVisual === "function") {
                seen.add(`v:${tr.visualId}`);
                tasks.push(window.AssemblageVisuals.ensureVisual(tr.visualId));
              } else if (tr.kind === "symbol" && tr.symbolId && !seen.has(`s:${tr.symbolId}`) && window.AssemblageVisuals && typeof window.AssemblageVisuals.ensureAnimation === "function") {
                seen.add(`s:${tr.symbolId}`);
                tasks.push(window.AssemblageVisuals.ensureAnimation(tr.symbolId));
              }
            }
          }
          if (tasks.length) await Promise.all(tasks);
        }
        return data;
      } catch (_e) { return null; }
    },
    async reloadLoadedCinematics() {
      const ids = Array.from(cinsRegistry.keys());
      if (!ids.length) return false;
      let changed = false;
      await Promise.all(ids.map(async (id) => {
        const res = await AssemblageCinematics.loadCinematic(id, true);
        if (res && !res.unchanged) changed = true;
      }));
      return changed;
    },
    draw(c, cinOrId, x, y, globalFrame, ctx = {}) {
      const cin = typeof cinOrId === "string" ? cinsRegistry.get(cinOrId) : cinOrId;
      if (!cin) {
        if (typeof cinOrId === "string") AssemblageCinematics.loadCinematic(cinOrId);
        return null;
      }
      c.save();
      c.translate(x, y);
      if (ctx.scale && ctx.scale !== 1) c.scale(ctx.scale, ctx.scale);
      const res = drawCinematic(c, cin, globalFrame, ctx);
      c.restore();
      return res;
    },
    isPlaying() {
      return typeof document !== "undefined" && Boolean(document.getElementById("assemblage-cinematic-overlay"));
    },
    async playOverlay(id, opts = {}) {
      const cin = await AssemblageCinematics.loadCinematic(id);
      if (!cin) return false;

      const wrap = document.createElement("div");
      wrap.id = "assemblage-cinematic-overlay";
      wrap.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:99999;margin:0;padding:0;overflow:hidden;background:#050814;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;";
      const cv = document.createElement("canvas");
      cv.style.cssText = "display:block;width:100%;height:100%;border:none;border-radius:0;background:#050814;";
      wrap.appendChild(cv);
      document.body.appendChild(wrap);

      const biomeAudio = window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
      if (biomeAudio && typeof biomeAudio.setCinematicActive === "function") {
        try { biomeAudio.setCinematicActive(true); } catch (_e) {}
      }

      const cinFps = Math.max(1, Number(cin.fps || 30));
      const cinTotalFrames = totalDuration(cin);
      const cinDurationSec = Math.max(3.0, cinTotalFrames / cinFps);
      const shotStartsSec = [];
      let accFrames = 0;
      for (const sh of (Array.isArray(cin.shots) ? cin.shots : [])) {
        shotStartsSec.push(accFrames / cinFps);
        accFrames += Math.max(1, Number(sh && sh.duration ? sh.duration : 90));
      }

      let resolvedMusicCfg = cin.music ? Object.assign({}, cin.music) : null;
      if (!resolvedMusicCfg) {
        const cid = String(cin.id || "").toLowerCase();
        let autoPreset = "scifi_wonder";
        if (cid.includes("arrivee")) autoPreset = "scifi_arrival";
        else if (cid.includes("crash")) autoPreset = "scifi_crash";
        else if (cid.includes("redecollage") || cid.includes("climax") || cid.includes("victoire")) autoPreset = "scifi_victory";
        resolvedMusicCfg = { preset: autoPreset, durationSec: cinDurationSec };
      }
      resolvedMusicCfg.loop = Boolean(opts.loop);
      if (!resolvedMusicCfg.durationSec) resolvedMusicCfg.durationSec = cinDurationSec;
      if (!resolvedMusicCfg.shotStartsSec) resolvedMusicCfg.shotStartsSec = shotStartsSec;

      const musicHandle = (opts.muted !== true)
        ? startCinematicGenerativeMusic(resolvedMusicCfg)
        : null;

      const designW = Number(cin.width || 960);
      const designH = Number(cin.height || 540);
      let vw = 960, vh = 540, dpr = 1, sceneScale = 1, viewW = designW, viewH = designH;

      const fitCanvas = () => {
        const vv = window.visualViewport;
        vw = Math.max(120, Math.round((vv ? vv.width : window.innerWidth) || document.documentElement.clientWidth || 360));
        vh = Math.max(120, Math.round((vv ? vv.height : window.innerHeight) || document.documentElement.clientHeight || 640));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.max(1, Math.round(vw * dpr));
        cv.height = Math.max(1, Math.round(vh * dpr));
        const containScale = Math.min(vw / designW, vh / designH);
        const coverScale = Math.max(vw / designW, vh / designH);
        const safeScale = Math.min(vw / 700, vh / 440);
        sceneScale = Math.max(0.15, Math.min(safeScale, containScale * 0.78 + coverScale * 0.22));
        viewW = vw / sceneScale;
        viewH = vh / sceneScale;
      };
      fitCanvas();

      const c2d = cv.getContext("2d");
      const xfadeCanvas = document.createElement("canvas");
      const fps = Math.max(1, Number(cin.fps || 30));
      const tot = totalDuration(cin);
      const springStates = {};
      const HOLD_DURATION = 0.95;

      let gf = 0, last = performance.now(), closed = false, raf = 0;
      let isHolding = false, activePointerId = null;
      let holdProgress = 0, holdStartTime = 0, hintPulse = 0;
      let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
      let skipTriggered = false, skipFade = 0;
      let holdX = vw - 38, holdY = vh - 38;

      const drawSkipDoubleArrow = (c, cx, cy, sz, col, alpha) => {
        c.save();
        c.globalAlpha *= alpha;
        c.fillStyle = col;
        for (const offset of [-sz * 0.42, sz * 0.28]) {
          c.beginPath();
          c.moveTo(cx + offset - sz * 0.35, cy - sz * 0.56);
          c.lineTo(cx + offset + sz * 0.48, cy);
          c.lineTo(cx + offset - sz * 0.35, cy + sz * 0.56);
          c.closePath();
          c.fill();
        }
        c.restore();
      };

      let unregisterBack = null;

      const close = () => {
        if (closed) return;
        closed = true;
        if (unregisterBack) {
          try { unregisterBack(); } catch (_e) {}
          unregisterBack = null;
        }
        cancelAnimationFrame(raf);
        if (musicHandle && typeof musicHandle.stop === "function") musicHandle.stop();
        if (biomeAudio && typeof biomeAudio.setCinematicActive === "function") {
          try { biomeAudio.setCinematicActive(false); } catch (_e) {}
        }
        window.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", fitCanvas);
        window.removeEventListener("orientationchange", fitCanvas);
        window.removeEventListener("blur", cancelHold);
        document.removeEventListener("visibilitychange", onVisibility);
        if (window.visualViewport) window.visualViewport.removeEventListener("resize", fitCanvas);
        wrap.remove();
        if (typeof opts.onComplete === "function") opts.onComplete();
      };

      const cancelHold = () => {
        if (isHolding && holdProgress > 0 && !skipTriggered) {
          const heldSec = (performance.now() - holdStartTime) / 1000;
          if (heldSec < 0.28) hintPulse = 1.0;
        }
        isHolding = false;
        activePointerId = null;
      };

      const triggerSkip = () => {
        skipTriggered = true;
        isHolding = false;
        activePointerId = null;
        holdProgress = 1;
        close();
      };

      const onVisibility = () => { if (document.hidden) cancelHold(); };
      const onKey = (e) => {
        if (musicHandle && typeof musicHandle.resume === "function") musicHandle.resume();
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
          close();
        } else if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        }
      };

      const onPointerDown = (e) => {
        e.stopPropagation();
        if (musicHandle && typeof musicHandle.resume === "function") musicHandle.resume();
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (skipTriggered) return;
        const now = performance.now();
        if (lastTapTime > 0 && (now - lastTapTime) <= 380 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) <= 56) {
          lastTapTime = 0;
          triggerSkip();
          return;
        }
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
        isHolding = true;
        activePointerId = e.pointerId;
        holdStartTime = now;
        holdX = e.clientX;
        holdY = e.clientY;
        try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
      };
      const onDblClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!skipTriggered) triggerSkip();
      };
      const onPointerMove = (e) => {
        e.stopPropagation();
        if (!isHolding || (activePointerId !== null && e.pointerId !== activePointerId)) return;
        holdX = e.clientX;
        holdY = e.clientY;
      };
      const onPointerEnd = (e) => {
        e.stopPropagation();
        if (activePointerId !== null && e.pointerId !== activePointerId) return;
        cancelHold();
      };
      const onContextMenu = (e) => { e.preventDefault(); e.stopPropagation(); };

      window.addEventListener("keydown", onKey, true);
      const backNav = window.AssemblageRuntime && window.AssemblageRuntime.backNavigation;
      if (backNav && typeof backNav.registerHandler === "function") {
        unregisterBack = backNav.registerHandler("rig_cinematic", () => {
          close();
          return true;
        }, 100);
      }
      window.addEventListener("resize", fitCanvas);
      window.addEventListener("orientationchange", fitCanvas);
      window.addEventListener("blur", cancelHold);
      document.addEventListener("visibilitychange", onVisibility);
      if (window.visualViewport) window.visualViewport.addEventListener("resize", fitCanvas);

      wrap.addEventListener("pointerdown", onPointerDown);
      wrap.addEventListener("pointermove", onPointerMove);
      wrap.addEventListener("pointerup", onPointerEnd);
      wrap.addEventListener("pointercancel", onPointerEnd);
      wrap.addEventListener("dblclick", onDblClick);
      wrap.addEventListener("contextmenu", onContextMenu);

      const tick = (now) => {
        if (closed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;

        if (!skipTriggered) {
          gf += dt * fps;
          if (!opts.loop && gf >= tot) { close(); return; }
          if (isHolding) {
            holdProgress = clamp(holdProgress + dt / HOLD_DURATION, 0, 1);
            if (holdProgress >= 1) {
              triggerSkip();
            }
          } else if (holdProgress > 0) {
            holdProgress = Math.max(0, holdProgress - dt / 0.25);
          }
          if (hintPulse > 0) hintPulse = Math.max(0, hintPulse - dt / 1.4);
        } else {
          skipFade = clamp(skipFade + dt / 0.18, 0, 1);
          if (skipFade >= 1) { close(); return; }
        }

        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        c2d.clearRect(0, 0, vw, vh);
        c2d.save();
        c2d.translate(vw * 0.5, vh * 0.5);
        c2d.scale(sceneScale, sceneScale);
        drawCinematic(c2d, cin, gf, {
          dt,
          springStates,
          viewW,
          viewH,
          showLetterbox: false,
          showSubtitles: false,
          showCallouts: false,
          _xfadeCanvas: xfadeCanvas,
        });
        c2d.restore();

        // Minimal pure-vector playback progress hairline at bottom
        const prog = clamp((gf % tot) / tot, 0, 1);
        c2d.save();
        c2d.fillStyle = "rgba(255,255,255,0.09)";
        c2d.fillRect(0, vh - 2, vw, 2);
        const pGrad = c2d.createLinearGradient(0, 0, Math.max(8, vw * prog), 0);
        pGrad.addColorStop(0, "rgba(56,224,209,0.55)");
        pGrad.addColorStop(1, "rgba(255,211,42,0.88)");
        c2d.fillStyle = pGrad;
        c2d.fillRect(0, vh - 2, vw * prog, 2);
        c2d.fillStyle = "#73fad1";
        c2d.beginPath(); c2d.arc(vw * prog, vh - 1, 2.5, 0, TAU); c2d.fill();

        // Bottom-right vector medallion (zero text)
        const mx = vw - 38, my = vh - 38, mr = 20;
        const medAlpha = clamp(0.28 + hintPulse * 0.5 + holdProgress * 0.55, 0.28, 0.88);
        c2d.globalAlpha = medAlpha;
        c2d.fillStyle = "rgba(8,14,32,0.72)";
        c2d.beginPath(); c2d.arc(mx, my, mr, 0, TAU); c2d.fill();
        c2d.strokeStyle = hintPulse > 0.05 ? "#ffd32a" : "rgba(56,224,209,0.55)";
        c2d.lineWidth = 1.8;
        c2d.beginPath(); c2d.arc(mx, my, mr, 0, TAU); c2d.stroke();
        if (holdProgress > 0.01) {
          const arcG = c2d.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
          arcG.addColorStop(0, "#38e0d1");
          arcG.addColorStop(1, "#ffd32a");
          c2d.strokeStyle = arcG;
          c2d.lineWidth = 3.2;
          c2d.lineCap = "round";
          c2d.beginPath();
          c2d.arc(mx, my, mr + 2, -Math.PI * 0.5, -Math.PI * 0.5 + TAU * holdProgress);
          c2d.stroke();
        }
        drawSkipDoubleArrow(c2d, mx, my, 9, "#e8fbff", 1);

        // Radial ring around cursor / finger while holding
        if (holdProgress > 0.01) {
          const rx = clamp(holdX, 44, Math.max(44, vw - 44));
          const ry = clamp(holdY, 44, Math.max(44, vh - 44));
          const rr = 28;
          c2d.globalAlpha = 0.92;
          c2d.fillStyle = "rgba(6,11,26,0.58)";
          c2d.beginPath(); c2d.arc(rx, ry, rr, 0, TAU); c2d.fill();
          c2d.strokeStyle = "rgba(255,255,255,0.18)";
          c2d.lineWidth = 3.5;
          c2d.beginPath(); c2d.arc(rx, ry, rr, 0, TAU); c2d.stroke();

          const ringGrad = c2d.createLinearGradient(rx - rr, ry - rr, rx + rr, ry + rr);
          ringGrad.addColorStop(0, "#38e0d1");
          ringGrad.addColorStop(1, "#ffd32a");
          c2d.strokeStyle = ringGrad;
          c2d.lineWidth = 4.2;
          c2d.lineCap = "round";
          const endA = -Math.PI * 0.5 + TAU * holdProgress;
          c2d.beginPath();
          c2d.arc(rx, ry, rr, -Math.PI * 0.5, endA);
          c2d.stroke();

          c2d.fillStyle = "#fff7d6";
          c2d.beginPath();
          c2d.arc(rx + Math.cos(endA) * rr, ry + Math.sin(endA) * rr, 4, 0, TAU);
          c2d.fill();
          drawSkipDoubleArrow(c2d, rx, ry, 11, "#ffffff", 0.95);
        }

        if (skipFade > 0.005) {
          c2d.globalAlpha = smoothstep(skipFade);
          c2d.fillStyle = "#050814";
          c2d.fillRect(0, 0, vw, vh);
        }
        c2d.restore();

        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return true;
    },

    async playYoutubeOverlay(videoUrlOrId, fallbackCinId, opts = {}) {
      const extractId = (raw) => {
        const s = String(raw || "").trim();
        if (!s) return "";
        if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
        const m = s.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
        return m ? m[1] : "";
      };

      const resolveOrientationSource = (src) => {
        if (src && typeof src === "object") {
          const vv = typeof window !== "undefined" ? window.visualViewport : null;
          const vw = (vv && vv.width) || (typeof window !== "undefined" ? window.innerWidth : 0) || 0;
          const vh = (vv && vv.height) || (typeof window !== "undefined" ? window.innerHeight : 0) || 0;
          const isLandscape = vw > vh;
          return isLandscape
            ? (src.landscape || src.portrait || "")
            : (src.portrait || src.landscape || "");
        }
        return src || "";
      };

      const runFallback = () => {
        if (fallbackCinId) {
          return AssemblageCinematics.playOverlay(fallbackCinId, opts);
        }
        if (typeof opts.onComplete === "function") opts.onComplete();
        return Promise.resolve(false);
      };

      const videoId = extractId(resolveOrientationSource(videoUrlOrId));
      if (!videoId || typeof document === "undefined") {
        return runFallback();
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return runFallback();
      }

      const timeoutMs = Math.max(1500, Number(opts.timeoutMs || 5000));
      const portraitCropScale = Math.max(1, Number(opts.portraitCropScale || 1));
      const forceMuted = opts.muted === true;
      const hasActivation = typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.hasBeenActive;
      let isMutedState = forceMuted || !hasActivation;

      const wrap = document.createElement("div");
      wrap.id = "assemblage-cinematic-overlay";
      wrap.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:99999;margin:0;padding:0;overflow:hidden;background:#050814;touch-action:none;user-select:none;-webkit-user-select:none;";

      const playerMountId = `assemblage-yt-player-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const playerMount = document.createElement("div");
      playerMount.id = playerMountId;
      playerMount.style.cssText = "position:absolute;inset:0;width:100%;height:100%;background:#050814;transform-origin:center center;";
      wrap.appendChild(playerMount);

      const applyCrop = () => {
        if (portraitCropScale <= 1) {
          playerMount.style.transform = "";
          return;
        }
        const vv = window.visualViewport;
        const vw = (vv && vv.width) || window.innerWidth || 0;
        const vh = (vv && vv.height) || window.innerHeight || 0;
        playerMount.style.transform = (vw <= vh) ? `scale(${portraitCropScale})` : "";
      };
      applyCrop();

      const loaderEl = document.createElement("div");
      loaderEl.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#050814;z-index:2;pointer-events:none;transition:opacity 0.25s ease;";
      loaderEl.innerHTML = "<div style=\"width:36px;height:36px;border-radius:50%;border:3px solid rgba(56,224,209,0.22);border-top-color:#38e0d1;animation:assemblageYtSpin 0.85s linear infinite;\"></div>";
      wrap.appendChild(loaderEl);

      if (!document.getElementById("assemblage-yt-spin-style")) {
        const st = document.createElement("style");
        st.id = "assemblage-yt-spin-style";
        st.textContent = "@keyframes assemblageYtSpin{to{transform:rotate(360deg)}}";
        document.head.appendChild(st);
      }

      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.setAttribute("aria-label", "Passer la vidéo");
      skipBtn.style.cssText = "position:absolute;right:18px;bottom:18px;z-index:4;width:44px;height:44px;border-radius:50%;border:1.8px solid rgba(56,224,209,0.65);background:rgba(8,14,32,0.78);color:#e8fbff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;backdrop-filter:blur(4px);";
      skipBtn.innerHTML = "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M4 5l9 7-9 7V5zm9 0l9 7-9 7V5z\"/></svg>";
      wrap.appendChild(skipBtn);

      let muteBtn = null;
      if (!forceMuted) {
        muteBtn = document.createElement("button");
        muteBtn.type = "button";
        muteBtn.setAttribute("aria-label", "Activer ou couper le son");
        muteBtn.style.cssText = "position:absolute;left:18px;bottom:18px;z-index:4;height:38px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(56,224,209,0.55);background:rgba(8,14,32,0.78);color:#e8fbff;font-family:system-ui,sans-serif;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px;cursor:pointer;backdrop-filter:blur(4px);";
        muteBtn.textContent = isMutedState ? "🔇 Activer le son" : "🔊 Son";
        wrap.appendChild(muteBtn);
      }

      document.body.appendChild(wrap);

      const biomeAudio = window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
      if (biomeAudio && typeof biomeAudio.setCinematicActive === "function") {
        try { biomeAudio.setCinematicActive(true); } catch (_e) {}
      }

      let player = null;
      let closed = false;
      let settled = false;
      let fallbackTimer = 0;
      let unregisterBack = null;

      const cleanupOverlay = () => {
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = 0;
        }
        if (unregisterBack) {
          try { unregisterBack(); } catch (_e) {}
          unregisterBack = null;
        }
        window.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", applyCrop);
        window.removeEventListener("orientationchange", applyCrop);
        if (window.visualViewport) window.visualViewport.removeEventListener("resize", applyCrop);
        if (player && typeof player.destroy === "function") {
          try { player.destroy(); } catch (_e) {}
          player = null;
        }
        if (biomeAudio && typeof biomeAudio.setCinematicActive === "function") {
          try { biomeAudio.setCinematicActive(false); } catch (_e) {}
        }
        wrap.remove();
      };

      const close = () => {
        if (closed) return;
        closed = true;
        settled = true;
        cleanupOverlay();
        if (typeof opts.onComplete === "function") opts.onComplete();
      };

      const fallbackToVector = () => {
        if (closed || settled) return;
        closed = true;
        settled = true;
        cleanupOverlay();
        runFallback();
      };

      const onKey = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
          close();
        }
      };

      window.addEventListener("keydown", onKey, true);
      window.addEventListener("resize", applyCrop);
      window.addEventListener("orientationchange", applyCrop);
      if (window.visualViewport) window.visualViewport.addEventListener("resize", applyCrop);
      const backNav = window.AssemblageRuntime && window.AssemblageRuntime.backNavigation;
      if (backNav && typeof backNav.registerHandler === "function") {
        unregisterBack = backNav.registerHandler("rig_cinematic", () => {
          close();
          return true;
        }, 100);
      }

      skipBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      });

      if (muteBtn) {
        muteBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!player) return;
          if (isMutedState) {
            try { if (typeof player.unMute === "function") player.unMute(); } catch (_e) {}
            isMutedState = false;
            muteBtn.textContent = "🔊 Son";
          } else {
            try { if (typeof player.mute === "function") player.mute(); } catch (_e) {}
            isMutedState = true;
            muteBtn.textContent = "🔇 Activer le son";
          }
        });
      }

      fallbackTimer = setTimeout(() => {
        if (!settled && !closed) {
          fallbackToVector();
        }
      }, timeoutMs);

      const loadYtApi = () => {
        if (window.YT && typeof window.YT.Player === "function") {
          return Promise.resolve(window.YT);
        }
        if (AssemblageCinematics._ytApiPromise) {
          return AssemblageCinematics._ytApiPromise;
        }
        AssemblageCinematics._ytApiPromise = new Promise((resolve, reject) => {
          const prevReady = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => {
            if (typeof prevReady === "function") {
              try { prevReady(); } catch (_e) {}
            }
            if (window.YT && typeof window.YT.Player === "function") {
              resolve(window.YT);
            } else {
              AssemblageCinematics._ytApiPromise = null;
              reject(new Error("YT API unavailable"));
            }
          };
          const existing = document.querySelector("script[src*='youtube.com/iframe_api']");
          if (!existing) {
            const sc = document.createElement("script");
            sc.src = "https://www.youtube.com/iframe_api";
            sc.async = true;
            sc.onerror = () => {
              AssemblageCinematics._ytApiPromise = null;
              reject(new Error("Failed to load YouTube IFrame API"));
            };
            document.head.appendChild(sc);
          }
        });
        return AssemblageCinematics._ytApiPromise;
      };

      try {
        const YT = await loadYtApi();
        if (closed || settled) return true;
        const playerVars = {
          autoplay: 1,
          mute: isMutedState ? 1 : 0,
          controls: 0,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
        };
        if (window.location && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
          playerVars.origin = window.location.origin;
        }
        player = new YT.Player(playerMountId, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars,
          events: {
            onReady(ev) {
              if (closed || settled) return;
              try {
                if (isMutedState && ev.target && typeof ev.target.mute === "function") {
                  ev.target.mute();
                }
                if (ev.target && typeof ev.target.playVideo === "function") {
                  ev.target.playVideo();
                }
              } catch (_e) {}
            },
            onStateChange(ev) {
              if (closed) return;
              if (ev.data === YT.PlayerState.PLAYING) {
                settled = true;
                if (fallbackTimer) {
                  clearTimeout(fallbackTimer);
                  fallbackTimer = 0;
                }
                loaderEl.style.opacity = "0";
                setTimeout(() => { if (loaderEl.parentNode) loaderEl.remove(); }, 260);
              } else if (ev.data === YT.PlayerState.ENDED) {
                close();
              }
            },
            onError() {
              if (!settled && !closed) {
                fallbackToVector();
              } else if (!closed) {
                close();
              }
            },
          },
        });
        return true;
      } catch (_err) {
        if (!settled && !closed) {
          fallbackToVector();
        }
        return true;
      }
    },
  };

  window.AssemblageRigs = AssemblageRigs;
  window.AssemblageCinematics = AssemblageCinematics;
  if (window.AssemblageVisuals) {
    window.AssemblageVisuals.ensureRig = (id) => AssemblageRigs.loadRig(id).then(Boolean);
    window.AssemblageVisuals.drawRig = AssemblageRigs.drawRig;
    window.AssemblageVisuals.ensureCinematic = (id) => AssemblageCinematics.loadCinematic(id).then(Boolean);
    window.AssemblageVisuals.drawCinematic = AssemblageCinematics.draw;
    window.AssemblageVisuals.playCinematicOverlay = AssemblageCinematics.playOverlay;
    window.AssemblageVisuals.playYoutubeOverlay = AssemblageCinematics.playYoutubeOverlay;
  }
})();
