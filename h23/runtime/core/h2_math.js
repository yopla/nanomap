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
})();
