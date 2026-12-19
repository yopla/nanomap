// Utilitaires mathématiques WebGL + primitives de raycasting pour L'Hybride.
(function () {
  const H2Math = (window.H2Math = window.H2Math || {});

  H2Math.degToRad = function (deg) {
    return (deg * Math.PI) / 180.0;
  };

  H2Math.clamp = function (val, minVal, maxVal) {
    return Math.max(minVal, Math.min(maxVal, val));
  };

  H2Math.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  H2Math.vec3Sub = function (a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  };

  H2Math.vec3Cross = function (a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  };

  H2Math.vec3Dot = function (a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  };

  H2Math.vec3Normalize = function (v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1.0;
    return [v[0] / len, v[1] / len, v[2] / len];
  };

  H2Math.mat4Perspective = function (fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  };

  H2Math.mat4PerspectiveZeroToOne = function (fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, far * nf, -1,
      0, 0, far * near * nf, 0
    ]);
  };

  H2Math.mat4LookAt = function (eye, target, up) {
    const z = H2Math.vec3Normalize(H2Math.vec3Sub(eye, target));
    const x = H2Math.vec3Normalize(H2Math.vec3Cross(up, z));
    const y = H2Math.vec3Cross(z, x);

    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -H2Math.vec3Dot(x, eye),
      -H2Math.vec3Dot(y, eye),
      -H2Math.vec3Dot(z, eye),
      1
    ]);
  };

  H2Math.mat4Multiply = function (a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  };

  H2Math.mat4TranslateRotateY = function (tx, ty, tz, yawRad) {
    const c = Math.cos(yawRad);
    const s = Math.sin(yawRad);
    return new Float32Array([
      c, 0, -s, 0,
      0, 1, 0, 0,
      s, 0, c, 0,
      tx, ty, tz, 1
    ]);
  };

  let _rayOverride = null;

  H2Math.setRayOverride = function (ray) {
    if (ray && Array.isArray(ray.origin) && Array.isArray(ray.dir)) {
      const dir = H2Math.vec3Normalize(ray.dir);
      _rayOverride = {
        origin: [Number(ray.origin[0]) || 0, Number(ray.origin[1]) || 0, Number(ray.origin[2]) || 0],
        dir
      };
    } else {
      _rayOverride = null;
    }
  };

  H2Math.getRayOverride = function () {
    return _rayOverride
      ? { origin: _rayOverride.origin.slice(), dir: _rayOverride.dir.slice() }
      : null;
  };

  H2Math.withRayOverride = function (ray, fn) {
    const prev = _rayOverride;
    H2Math.setRayOverride(ray);
    try {
      return typeof fn === "function" ? fn() : undefined;
    } finally {
      _rayOverride = prev;
    }
  };

  H2Math.rayFromNdc = function (ndcX, ndcY, camera) {
    if (_rayOverride) {
      return {
        origin: _rayOverride.origin.slice(),
        dir: _rayOverride.dir.slice()
      };
    }
    const pose = camera && typeof camera.getEffectivePose === "function"
      ? camera.getEffectivePose()
      : {
          position: camera.position.slice(),
          direction: camera.getLookDirection(),
          up: [0, 1, 0]
        };
    const eye = pose.position.slice();
    const forward = pose.direction;
    const upRef = pose.up || [0, 1, 0];
    const right = H2Math.vec3Normalize(H2Math.vec3Cross(forward, upRef));
    const up = H2Math.vec3Cross(right, forward);
    const tanHalfFov = Math.tan(H2Math.degToRad(camera.fov) * 0.5);
    const dx = ndcX * tanHalfFov * camera.aspect;
    const dy = ndcY * tanHalfFov;
    const dir = H2Math.vec3Normalize([
      forward[0] + right[0] * dx + up[0] * dy,
      forward[1] + right[1] * dx + up[1] * dy,
      forward[2] + right[2] * dx + up[2] * dy
    ]);
    return { origin: eye, dir };
  };

  H2Math.rayTriangleIntersect = function (orig, dir, v0, v1, v2) {
    const eps = 1e-6;
    const e1 = H2Math.vec3Sub(v1, v0);
    const e2 = H2Math.vec3Sub(v2, v0);
    const pvec = H2Math.vec3Cross(dir, e2);
    const det = H2Math.vec3Dot(e1, pvec);
    if (Math.abs(det) < eps) return null;
    const invDet = 1.0 / det;
    const tvec = H2Math.vec3Sub(orig, v0);
    const u = H2Math.vec3Dot(tvec, pvec) * invDet;
    if (u < 0 || u > 1) return null;
    const qvec = H2Math.vec3Cross(tvec, e1);
    const v = H2Math.vec3Dot(dir, qvec) * invDet;
    if (v < 0 || u + v > 1) return null;
    const t = H2Math.vec3Dot(e2, qvec) * invDet;
    if (t <= eps) return null;
    return { t, u, v };
  };

  H2Math.mat4Frustum = function (l, r, b, t, near, far, zeroToOne) {
    const rl = r - l;
    const tb = t - b;
    const nf = 1.0 / (near - far);
    const c2r2 = zeroToOne ? (far * nf) : ((far + near) * nf);
    const c3r2 = zeroToOne ? (far * near * nf) : (2.0 * far * near * nf);
    return new Float32Array([
      (2.0 * near) / rl, 0, 0, 0,
      0, (2.0 * near) / tb, 0, 0,
      (r + l) / rl, (t + b) / tb, c2r2, -1,
      0, 0, c3r2, 0
    ]);
  };

  H2Math.computeWallOffAxisMvp = function (eyePos, quadPts, near, far, zeroToOne) {
    const tl = quadPts[0];
    const tr = quadPts[1];
    const br = quadPts[2];
    const bl = quadPts[3];

    const vRight = H2Math.vec3Sub(tr, tl);
    const vUp = H2Math.vec3Sub(tl, bl);
    const wallW = Math.hypot(vRight[0], vRight[1], vRight[2]) || 1.0;
    const wallH = Math.hypot(vUp[0], vUp[1], vUp[2]) || 1.0;

    const right = H2Math.vec3Normalize(vRight);
    let up = H2Math.vec3Normalize(vUp);
    const back = H2Math.vec3Normalize(H2Math.vec3Cross(right, up));
    up = H2Math.vec3Normalize(H2Math.vec3Cross(back, right));

    const center = [
      (tl[0] + tr[0] + br[0] + bl[0]) * 0.25,
      (tl[1] + tr[1] + br[1] + bl[1]) * 0.25,
      (tl[2] + tr[2] + br[2] + bl[2]) * 0.25
    ];

    const view = new Float32Array([
      right[0], up[0], back[0], 0,
      right[1], up[1], back[1], 0,
      right[2], up[2], back[2], 0,
      -H2Math.vec3Dot(right, eyePos),
      -H2Math.vec3Dot(up, eyePos),
      -H2Math.vec3Dot(back, eyePos),
      1
    ]);

    const diff = H2Math.vec3Sub(center, eyePos);
    const relX = H2Math.vec3Dot(right, diff);
    const relY = H2Math.vec3Dot(up, diff);
    const relZ = H2Math.vec3Dot(back, diff);
    const dist = Math.max(0.08, -relZ);
    const s = near / dist;

    const proj = H2Math.mat4Frustum(
      (relX - wallW * 0.5) * s,
      (relX + wallW * 0.5) * s,
      (relY - wallH * 0.5) * s,
      (relY + wallH * 0.5) * s,
      near,
      far,
      Boolean(zeroToOne)
    );
    return { mvp: H2Math.mat4Multiply(proj, view), view, proj };
  };

  H2Math.computeCubemapFaceMvps = function (eyePos, near, far, zeroToOne) {
    const ex = eyePos && typeof eyePos[0] === "number" ? eyePos[0] : 0.0;
    const ey = eyePos && typeof eyePos[1] === "number" ? eyePos[1] : 0.6;
    const ez = eyePos && typeof eyePos[2] === "number" ? eyePos[2] : 0.0;
    const eye = [ex, ey, ez];
    const proj = zeroToOne
      ? H2Math.mat4PerspectiveZeroToOne(Math.PI * 0.5, 1.0, near, far)
      : H2Math.mat4Perspective(Math.PI * 0.5, 1.0, near, far);
    const dirs = [
      { target: [ex + 1, ey, ez], up: [0, 1, 0] },  // 0: +X
      { target: [ex - 1, ey, ez], up: [0, 1, 0] },  // 1: -X
      { target: [ex, ey + 1, ez], up: [0, 0, 1] },  // 2: +Y
      { target: [ex, ey - 1, ez], up: [0, 0, -1] }, // 3: -Y
      { target: [ex, ey, ez - 1], up: [0, 1, 0] },  // 4: -Z
      { target: [ex, ey, ez + 1], up: [0, 1, 0] }   // 5: +Z
    ];
    return dirs.map((d) => {
      const view = H2Math.mat4LookAt(eye, d.target, d.up);
      return { mvp: H2Math.mat4Multiply(proj, view), view, proj };
    });
  };

  // --- Texte vectoriel & cadre 4 angles sans angle droit (sprites interactifs) ---
  const H2_VECTOR_GLYPHS = {
    A: [[0, 1, 0.5, 0, 1, 1], [0.18, 0.64, 0.82, 0.64]],
    B: [[0, 1, 0, 0, 0.72, 0, 0.9, 0.16, 0.9, 0.34, 0.72, 0.48, 0, 0.48], [0.72, 0.48, 0.95, 0.62, 0.95, 0.84, 0.72, 1, 0, 1]],
    C: [[0.92, 0.18, 0.72, 0, 0.28, 0, 0.06, 0.24, 0.06, 0.76, 0.28, 1, 0.72, 1, 0.92, 0.82]],
    D: [[0, 1, 0, 0, 0.62, 0, 0.94, 0.24, 0.94, 0.76, 0.62, 1, 0, 1]],
    E: [[0.9, 0, 0.05, 0, 0.05, 1, 0.9, 1], [0.05, 0.49, 0.72, 0.49]],
    F: [[0.9, 0, 0.05, 0, 0.05, 1], [0.05, 0.49, 0.72, 0.49]],
    G: [[0.92, 0.18, 0.72, 0, 0.26, 0, 0.06, 0.24, 0.06, 0.76, 0.26, 1, 0.76, 1, 0.94, 0.82, 0.94, 0.54, 0.54, 0.54]],
    H: [[0.06, 0, 0.06, 1], [0.94, 0, 0.94, 1], [0.06, 0.5, 0.94, 0.5]],
    I: [[0.2, 0, 0.8, 0], [0.5, 0, 0.5, 1], [0.2, 1, 0.8, 1]],
    J: [[0.25, 0, 0.88, 0], [0.68, 0, 0.68, 0.82, 0.48, 1, 0.22, 1, 0.06, 0.82]],
    K: [[0.06, 0, 0.06, 1], [0.94, 0, 0.06, 0.56], [0.36, 0.42, 0.96, 1]],
    L: [[0.08, 0, 0.08, 1, 0.92, 1]],
    M: [[0.04, 1, 0.04, 0, 0.5, 0.56, 0.96, 0, 0.96, 1]],
    N: [[0.06, 1, 0.06, 0, 0.94, 1, 0.94, 0]],
    O: [[0.26, 0, 0.74, 0, 0.95, 0.24, 0.95, 0.76, 0.74, 1, 0.26, 1, 0.05, 0.76, 0.05, 0.24, 0.26, 0]],
    P: [[0.06, 1, 0.06, 0, 0.72, 0, 0.94, 0.16, 0.94, 0.38, 0.72, 0.54, 0.06, 0.54]],
    Q: [[0.26, 0, 0.74, 0, 0.95, 0.24, 0.95, 0.74, 0.74, 0.98, 0.26, 0.98, 0.05, 0.74, 0.05, 0.24, 0.26, 0], [0.58, 0.68, 0.98, 1.04]],
    R: [[0.06, 1, 0.06, 0, 0.72, 0, 0.94, 0.16, 0.94, 0.36, 0.72, 0.52, 0.06, 0.52], [0.54, 0.52, 0.95, 1]],
    S: [[0.9, 0.16, 0.72, 0, 0.26, 0, 0.06, 0.16, 0.06, 0.34, 0.26, 0.48, 0.74, 0.52, 0.94, 0.66, 0.94, 0.84, 0.72, 1, 0.26, 1, 0.06, 0.84]],
    T: [[0.02, 0, 0.98, 0], [0.5, 0, 0.5, 1]],
    U: [[0.06, 0, 0.06, 0.76, 0.28, 1, 0.72, 1, 0.94, 0.76, 0.94, 0]],
    V: [[0.04, 0, 0.5, 1, 0.96, 0]],
    W: [[0.02, 0, 0.22, 1, 0.5, 0.44, 0.78, 1, 0.98, 0]],
    X: [[0.06, 0, 0.94, 1], [0.94, 0, 0.06, 1]],
    Y: [[0.06, 0, 0.5, 0.52, 0.94, 0], [0.5, 0.52, 0.5, 1]],
    Z: [[0.06, 0, 0.94, 0, 0.06, 1, 0.94, 1]],
    0: [[0.28, 0, 0.72, 0, 0.92, 0.24, 0.92, 0.76, 0.72, 1, 0.28, 1, 0.08, 0.76, 0.08, 0.24, 0.28, 0], [0.16, 0.82, 0.84, 0.18]],
    1: [[0.26, 0.22, 0.54, 0, 0.54, 1], [0.22, 1, 0.86, 1]],
    2: [[0.1, 0.22, 0.28, 0, 0.72, 0, 0.92, 0.18, 0.92, 0.36, 0.08, 1, 0.94, 1]],
    3: [[0.12, 0.14, 0.3, 0, 0.72, 0, 0.92, 0.18, 0.92, 0.36, 0.72, 0.48, 0.38, 0.48], [0.72, 0.48, 0.94, 0.64, 0.94, 0.84, 0.72, 1, 0.28, 1, 0.1, 0.86]],
    4: [[0.72, 1, 0.72, 0, 0.06, 0.68, 0.96, 0.68]],
    5: [[0.9, 0, 0.12, 0, 0.1, 0.46, 0.72, 0.46, 0.94, 0.62, 0.94, 0.84, 0.72, 1, 0.24, 1, 0.08, 0.86]],
    6: [[0.86, 0.14, 0.68, 0, 0.3, 0, 0.08, 0.26, 0.08, 0.78, 0.3, 1, 0.72, 1, 0.92, 0.82, 0.92, 0.62, 0.72, 0.46, 0.08, 0.46]],
    7: [[0.06, 0, 0.94, 0, 0.36, 1]],
    8: [[0.3, 0.48, 0.12, 0.34, 0.12, 0.16, 0.3, 0, 0.7, 0, 0.88, 0.16, 0.88, 0.34, 0.7, 0.48, 0.3, 0.48, 0.08, 0.66, 0.08, 0.84, 0.3, 1, 0.7, 1, 0.92, 0.84, 0.92, 0.66, 0.7, 0.48]],
    9: [[0.92, 0.52, 0.28, 0.52, 0.08, 0.36, 0.08, 0.16, 0.28, 0, 0.72, 0, 0.92, 0.2, 0.92, 0.76, 0.7, 1, 0.28, 1, 0.14, 0.88]],
    "-": [[0.18, 0.52, 0.82, 0.52]],
    ":": [[0.5, 0.28, 0.5, 0.36], [0.5, 0.70, 0.5, 0.78]],
    ".": [[0.5, 0.88, 0.5, 0.96]],
    "'": [[0.52, 0.04, 0.44, 0.30]],
    "!": [[0.5, 0, 0.5, 0.68], [0.5, 0.88, 0.5, 0.96]],
    "?": [[0.16, 0.22, 0.34, 0, 0.72, 0, 0.9, 0.18, 0.9, 0.36, 0.52, 0.56, 0.52, 0.72], [0.52, 0.90, 0.52, 0.98]],
    "/": [[0.84, 0, 0.16, 1]],
    "+": [[0.16, 0.5, 0.84, 0.5], [0.5, 0.18, 0.5, 0.82]],
    "&": [[0.88, 1, 0.18, 0.34, 0.24, 0.08, 0.48, 0, 0.7, 0.08, 0.7, 0.28, 0.14, 0.68, 0.18, 0.92, 0.48, 1, 0.9, 0.56]]
  };

  function normalizeVectorText(raw) {
    let s = String(raw || "").trim().toUpperCase();
    if (typeof s.normalize === "function") {
      s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return s;
  }

  function buildFramePoints(lx, ly, lw, lh) {
    const skX = Math.max(5.5, Math.min(lw * 0.16, lh * 0.34));
    const dy = lh * 0.085;
    // 4 angles stricts, aucun angle droit (parallélogramme incliné)
    return [
      [lx + skX * 1.15, ly + dy],
      [lx + lw - skX * 0.25, ly - dy],
      [lx + lw - skX * 1.15, ly + lh - dy],
      [lx + skX * 0.25, ly + lh + dy]
    ];
  }

  function traceFramePath(ctx, lx, ly, lw, lh) {
    const pts = buildFramePoints(lx, ly, lw, lh);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.lineTo(pts[3][0], pts[3][1]);
    ctx.closePath();
    return pts;
  }

  function drawVectorText(ctx, text, cx, cy, maxWidth, fontHeight, color, lineWidthOpt) {
    const str = normalizeVectorText(text);
    if (!str || !ctx || typeof ctx.beginPath !== "function" || typeof ctx.stroke !== "function") return 0;
    const baseH = Math.max(5, Number(fontHeight) || 10);
    const charRatio = 0.66;
    const trackRatio = 0.26;
    const spaceRatio = 0.56;
    let units = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (i > 0) units += trackRatio;
      units += (ch === " " ? spaceRatio : (ch === "I" || ch === ":" || ch === "." || ch === "'" || ch === "!" ? 0.38 : charRatio));
    }
    if (units <= 0) return 0;
    const maxW = Math.max(12, Number(maxWidth) || 999);
    const h = Math.min(baseH, maxW / units);
    const totalW = units * h;
    let x = cx - totalW * 0.5;
    const y = cy - h * 0.5;

    ctx.save();
    ctx.strokeStyle = color || "#f8fafc";
    ctx.lineWidth = Math.max(1.15, Number(lineWidthOpt) || (h * 0.165));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (i > 0) x += trackRatio * h;
      if (ch === " ") { x += spaceRatio * h; continue; }
      const isNarrow = (ch === "I" || ch === ":" || ch === "." || ch === "'" || ch === "!");
      const cw = (isNarrow ? 0.38 : charRatio) * h;
      const g = H2_VECTOR_GLYPHS[ch];
      if (g) {
        for (let si = 0; si < g.length; si++) {
          const pl = g[si];
          for (let pi = 0; pi < pl.length; pi += 2) {
            const gx = x + pl[pi] * cw;
            const gy = y + pl[pi + 1] * h;
            if (pi === 0) ctx.moveTo(gx, gy);
            else ctx.lineTo(gx, gy);
          }
        }
      }
      x += cw;
    }
    ctx.stroke();
    ctx.restore();
    return h;
  }

  window.H2VectorTag = {
    buildFramePoints,
    traceFramePath,
    drawVectorText,
    draw(ctx, cx, cy, w, h, label, opts) {
      if (!ctx) return;
      const o = opts || {};
      const isFocused = Boolean(o.isFocused);
      const tilt = Number.isFinite(Number(o.tilt)) ? Number(o.tilt) : 0;
      const bgColor = o.bgColor || (isFocused ? "#3b336b" : "rgba(11, 16, 34, 0.88)");
      const borderColor = o.borderColor || (isFocused ? "#f6de78" : "rgba(240, 223, 170, 0.72)");
      const shadowColor = o.shadowColor || "rgba(7, 9, 22, 0.72)";
      const textColor = o.textColor || (isFocused ? "#f6de78" : "#f6eed9");
      const subText = o.subtitle ? String(o.subtitle).trim() : "";
      const subColor = o.subtitleColor || "#bae6fd";
      const lineW = Number(o.lineWidth) || (isFocused ? 2.4 : 1.8);
      const fontSize = Number(o.fontSize) || (subText ? Math.min(13, h * 0.30) : Math.min(13, h * 0.44));
      const padX = Math.max(12, Math.min(w * 0.14, h * 0.56));
      const innerW = Math.max(24, w - padX * 2);

      ctx.save();
      ctx.translate(cx, cy);
      if (tilt) ctx.rotate(tilt);

      // Ombre plate décalée (4 angles, sans angle droit)
      traceFramePath(ctx, -w * 0.5 + 2.0, -h * 0.5 + 3.0, w, h);
      ctx.fillStyle = shadowColor;
      ctx.fill();

      // Cadre principal 4 angles sans angle droit
      traceFramePath(ctx, -w * 0.5, -h * 0.5, w, h);
      ctx.fillStyle = bgColor;
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = lineW;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Filet interne discret pour renforcer le rendu vectoriel
      traceFramePath(ctx, -w * 0.5 + 3.5, -h * 0.5 + 3.2, Math.max(12, w - 7.0), Math.max(8, h - 6.4));
      ctx.strokeStyle = isFocused ? "rgba(255, 255, 255, 0.38)" : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Texte vectoriel (titre + sous-titre optionnel)
      if (subText) {
        drawVectorText(ctx, label, 0, -h * 0.17, innerW, fontSize, textColor, Math.max(1.3, fontSize * 0.175));
        drawVectorText(ctx, subText, 0, h * 0.21, innerW * 0.94, Math.max(6.2, fontSize * 0.66), subColor, Math.max(1.05, fontSize * 0.115));
      } else {
        drawVectorText(ctx, label, 0, 0.2, innerW, fontSize, textColor, Math.max(1.35, fontSize * 0.175));
      }
      ctx.restore();
    }
  };
})();
