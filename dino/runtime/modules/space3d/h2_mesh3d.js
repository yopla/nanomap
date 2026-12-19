// Module H2 Importateur d'Objets 3D (.glb glTF 2.0 binaire + .obj)
// Rendu solide Z-buffere (WebGPU & WebGL2, fallback Three/PlayCanvas) + normalisation AABB + remplacement 7 Murs.
(function () {
  const DEFAULTS = {
    enabled: false,
    modelUrl: "",
    modelPath: "",
    modelName: "",
    scale: 1.0,
    posX: 0.0,
    posY: 0.0,
    posZ: -0.88,
    rotYDeg: 0.0,
    autoRotate: true,
    rotSpeed: 18.0,
    opacity: 1.0,
    normalize: true,
    replaceWalls: false,
    tintColor: "#ffffff",
    inkEnabled: true,
    inkWidth: 0.0035,
    inkColor: "#1e1326",
    instanceCount: 1,
    arcRadius: 0.98,
    arcSpanDeg: 136.0,
    arcCenterDeg: 0.0,
    arcFaceCenter: true,
    shadowEnabled: true,
    shadowOpacity: 0.68
  };

  function detectLowPowerDevice() {
    try {
      const nav = typeof navigator !== "undefined" ? navigator : null;
      const ua = (nav && nav.userAgent) ? nav.userAgent : "";
      const platform = (nav && nav.platform) ? nav.platform : "";
      const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
      if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
      if (platform === "MacIntel" && touchPoints > 1) return true;
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const minScreen = (typeof screen !== "undefined" && screen)
          ? Math.min(screen.width || 9999, screen.height || 9999)
          : 9999;
        if (coarse && minScreen <= 900) return true;
      }
      if (nav && typeof nav.deviceMemory === "number" && nav.deviceMemory > 0 && nav.deviceMemory <= 3) return true;
    } catch (_) {}
    return false;
  }

  const SHADOW_SEGS = 20;
  const SHADOW_RINGS = [
    [0.0, 0.36, 1.0, 0.72],
    [0.36, 0.72, 0.72, 0.28],
    [0.72, 1.0, 0.28, 0.0]
  ];
  const VERTS_PER_ELLIPSE = SHADOW_SEGS * SHADOW_RINGS.length * 6;
  const SHADOW_CAST_X = 0.34;
  const SHADOW_CAST_Z = -0.38;

  function appendSoftEllipseShadow(posArr, colArr, vCursor, cx, y, cz, rx, rz, rotRad, coreAlpha, r, g, b) {
    if (coreAlpha <= 0.002 || rx <= 0.001 || rz <= 0.001) return vCursor;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const pushV = (lx, lz, a) => {
      const pOff = vCursor * 3;
      const cOff = vCursor * 4;
      posArr[pOff] = cx + lx * cosR + lz * sinR;
      posArr[pOff + 1] = y;
      posArr[pOff + 2] = cz - lx * sinR + lz * cosR;
      colArr[cOff] = r;
      colArr[cOff + 1] = g;
      colArr[cOff + 2] = b;
      colArr[cOff + 3] = a;
      vCursor++;
    };
    const stepAng = (Math.PI * 2) / SHADOW_SEGS;
    for (let ring = 0; ring < SHADOW_RINGS.length; ring++) {
      const r0 = SHADOW_RINGS[ring][0];
      const r1 = SHADOW_RINGS[ring][1];
      const a0 = coreAlpha * SHADOW_RINGS[ring][2];
      const a1 = coreAlpha * SHADOW_RINGS[ring][3];
      for (let s = 0; s < SHADOW_SEGS; s++) {
        const th0 = s * stepAng;
        const th1 = (s + 1) * stepAng;
        const c0 = Math.cos(th0);
        const s0 = Math.sin(th0);
        const c1 = Math.cos(th1);
        const s1 = Math.sin(th1);
        const x0i = c0 * rx * r0;
        const z0i = s0 * rz * r0;
        const x1i = c1 * rx * r0;
        const z1i = s1 * rz * r0;
        const x0o = c0 * rx * r1;
        const z0o = s0 * rz * r1;
        const x1o = c1 * rx * r1;
        const z1o = s1 * rz * r1;
        pushV(x0i, z0i, a0);
        pushV(x0o, z0o, a1);
        pushV(x1o, z1o, a1);
        pushV(x0i, z0i, a0);
        pushV(x1o, z1o, a1);
        pushV(x1i, z1i, a0);
      }
    }
    return vCursor;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function sanitizeFilename(name) {
    return String(name || "model.glb")
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+/, "") || "model.glb";
  }

  function hexToRgb(hex) {
    const clean = String(hex || "#ffffff").replace("#", "");
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16) || 255,
        parseInt(clean[1] + clean[1], 16) || 255,
        parseInt(clean[2] + clean[2], 16) || 255
      ];
    }
    if (clean.length >= 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 255,
        parseInt(clean.slice(2, 4), 16) || 255,
        parseInt(clean.slice(4, 6), 16) || 255
      ];
    }
    return [255, 255, 255];
  }

  // ---- Algebre matricielle colonne-majeure minimaliste (glTF) ----
  function mat4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4FromTRS(t, r, s) {
    const x = r ? r[0] : 0, y = r ? r[1] : 0, z = r ? r[2] : 0, w = r ? r[3] : 1;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    const sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1;
    const tx = t ? t[0] : 0, ty = t ? t[1] : 0, tz = t ? t[2] : 0;
    return new Float32Array([
      (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
      (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
      (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
      tx, ty, tz, 1
    ]);
  }

  function transformPoint(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }

  function transformNormal(m, x, y, z) {
    const nx = m[0] * x + m[4] * y + m[8] * z;
    const ny = m[1] * x + m[5] * y + m[9] * z;
    const nz = m[2] * x + m[6] * y + m[10] * z;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  // ---- Creation de texture canvas (studio lighting ou image chargee) ----
  let nextTexVersion = 1;

  function makeShadedFallbackCanvas(tintHex, baseRgb) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const tr = hexToRgb(tintHex);
    const br = baseRgb ? [baseRgb[0] * tr[0] / 255, baseRgb[1] * tr[1] / 255, baseRgb[2] * tr[2] / 255] : tr;
    const imgData = ctx.createImageData(256, 256);
    const data = imgData.data;
    for (let y = 0; y < 256; y++) {
      const ny = 1.0 - (y / 255) * 2.0; // -1..1 vertical
      for (let x = 0; x < 256; x++) {
        const nx = (x / 255) * 2.0 - 1.0; // -1..1 horizontal
        const key = clamp(0.45 + 0.50 * (nx * 0.55 + ny * 0.72), 0.18, 1.12);
        const rim = clamp(0.14 * (1.0 - Math.min(1.0, nx * nx * 0.7)), 0, 0.2);
        const lum = clamp(key + rim, 0.18, 1.15);
        const idx = (y * 256 + x) * 4;
        data[idx] = clamp(Math.round(br[0] * lum), 0, 255);
        data[idx + 1] = clamp(Math.round(br[1] * lum), 0, 255);
        data[idx + 2] = clamp(Math.round(br[2] * lum), 0, 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    c._h2Version = nextTexVersion++;
    return c;
  }

  function makeInkCanvas(inkHex) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = String(inkHex || "#1e1326");
      ctx.fillRect(0, 0, 4, 4);
    }
    c._h2Version = nextTexVersion++;
    return c;
  }

  function makeTintedImageCanvas(imgOrBitmap, tintHex, maxDim, brightness) {
    const capDim = Number(maxDim) > 0 ? Number(maxDim) : 2048;
    const srcW = imgOrBitmap.naturalWidth || imgOrBitmap.width || 2;
    const srcH = imgOrBitmap.naturalHeight || imgOrBitmap.height || 2;
    const scale = Math.min(1, capDim / Math.max(srcW, srcH));
    const w = Math.max(2, Math.round(srcW * scale));
    const h = Math.max(2, Math.round(srcH * scale));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const bright = Number.isFinite(Number(brightness)) ? clamp(Number(brightness), 0.2, 2.5) : 1.0;
    const hasFilter = Math.abs(bright - 1.0) > 0.01 && typeof ctx.filter === "string";
    if (hasFilter) {
      ctx.filter = "brightness(" + bright.toFixed(2) + ")";
    }
    ctx.drawImage(imgOrBitmap, 0, 0, w, h);
    if (hasFilter) {
      ctx.filter = "none";
    } else if (Math.abs(bright - 1.0) > 0.01 && typeof ctx.getImageData === "function" && typeof ctx.putImageData === "function") {
      try {
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          d[i] = clamp(Math.round(d[i] * bright), 0, 255);
          d[i + 1] = clamp(Math.round(d[i + 1] * bright), 0, 255);
          d[i + 2] = clamp(Math.round(d[i + 2] * bright), 0, 255);
        }
        ctx.putImageData(imgData, 0, 0);
      } catch (_) {}
    }
    const cleanTint = String(tintHex || "#ffffff").toLowerCase();
    if (cleanTint && cleanTint !== "#ffffff" && cleanTint !== "#fff") {
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = cleanTint;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(imgOrBitmap, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    }
    c._h2Version = nextTexVersion++;
    return c;
  }

  function decodeImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err || new Error("Image illisible"));
      };
      img.src = url;
    });
  }

  // ---- Constructeur geometrique finalise (positions brutes + UVs reelles + UVs eclairees + bounds) ----
  function finalizeMeshGeometry(posList, uvList, normList, hasUv, baseColorRgb, embeddedImage) {
    const triFloats = posList.length;
    const vertexCount = Math.floor(triFloats / 3);
    if (vertexCount < 3) {
      throw new Error("Maillage vide ou invalide.");
    }
    const rawPositions = new Float32Array(posList);
    const baseUvs = new Float32Array(vertexCount * 2);
    const litUvs = new Float32Array(vertexCount * 2);

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < vertexCount; i++) {
      const px = rawPositions[i * 3];
      const py = rawPositions[i * 3 + 1];
      const pz = rawPositions[i * 3 + 2];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;

      let nx = normList[i * 3];
      let ny = normList[i * 3 + 1];
      let nz = normList[i * 3 + 2];
      if (!(Math.abs(nx) + Math.abs(ny) + Math.abs(nz) > 0.0001)) {
        // Normale manquante calculee par triangle ci-dessous si nul
        nx = 0; ny = 1; nz = 0;
      }
      litUvs[i * 2] = clamp(0.5 + 0.42 * (nx * 0.8 + nz * 0.5), 0.02, 0.98);
      litUvs[i * 2 + 1] = clamp(0.5 - 0.42 * ny, 0.02, 0.98);

      if (hasUv && uvList.length >= (i + 1) * 2) {
        baseUvs[i * 2] = uvList[i * 2];
        baseUvs[i * 2 + 1] = uvList[i * 2 + 1];
      } else {
        baseUvs[i * 2] = litUvs[i * 2];
        baseUvs[i * 2 + 1] = litUvs[i * 2 + 1];
      }
    }

    // Recalcule les normales plates pour les triangles sans normale fournie
    for (let i = 0; i + 2 < vertexCount; i += 3) {
      const i0 = i * 3;
      if (
        Math.abs(normList[i0]) + Math.abs(normList[i0 + 1]) + Math.abs(normList[i0 + 2]) > 0.0001
      ) {
        continue;
      }
      const ax = rawPositions[i0], ay = rawPositions[i0 + 1], az = rawPositions[i0 + 2];
      const bx = rawPositions[i0 + 3] - ax, by = rawPositions[i0 + 4] - ay, bz = rawPositions[i0 + 5] - az;
      const cx = rawPositions[i0 + 6] - ax, cy = rawPositions[i0 + 7] - ay, cz = rawPositions[i0 + 8] - az;
      let fnx = by * cz - bz * cy;
      let fny = bz * cx - bx * cz;
      let fnz = bx * cy - by * cx;
      const flen = Math.hypot(fnx, fny, fnz) || 1;
      fnx /= flen; fny /= flen; fnz /= flen;
      const lu = clamp(0.5 + 0.42 * (fnx * 0.8 + fnz * 0.5), 0.02, 0.98);
      const lv = clamp(0.5 - 0.42 * fny, 0.02, 0.98);
      for (let k = 0; k < 3; k++) {
        const vi = (i + k) * 2;
        litUvs[vi] = lu;
        litUvs[vi + 1] = lv;
        if (!hasUv) {
          baseUvs[vi] = lu;
          baseUvs[vi + 1] = lv;
        }
      }
    }

    const sizeX = maxX - minX;
    const sizeY = maxY - minY;
    const sizeZ = maxZ - minZ;
    const maxDim = Math.max(0.0001, sizeX, sizeY, sizeZ);
    const normScale = 0.55 / maxDim;
    const centerX = (minX + maxX) * 0.5;
    const centerZ = (minZ + maxZ) * 0.5;

    // Normales lissees soudees par position 3D pour un encrage inverted-hull sans fissure aux coutures UV
    const smoothNormals = new Float32Array(vertexCount * 3);
    const weldedMap = new Map();
    for (let i = 0; i + 2 < vertexCount; i += 3) {
      const i0 = i * 3;
      const ax = rawPositions[i0], ay = rawPositions[i0 + 1], az = rawPositions[i0 + 2];
      const bx = rawPositions[i0 + 3] - ax, by = rawPositions[i0 + 4] - ay, bz = rawPositions[i0 + 5] - az;
      const cx = rawPositions[i0 + 6] - ax, cy = rawPositions[i0 + 7] - ay, cz = rawPositions[i0 + 8] - az;
      const fnx = by * cz - bz * cy;
      const fny = bz * cx - bx * cz;
      const fnz = bx * cy - by * cx;
      for (let k = 0; k < 3; k++) {
        const vi = (i + k) * 3;
        const key = Math.round(rawPositions[vi] * 10000) + "_" + Math.round(rawPositions[vi + 1] * 10000) + "_" + Math.round(rawPositions[vi + 2] * 10000);
        let acc = weldedMap.get(key);
        if (!acc) {
          acc = [0, 0, 0];
          weldedMap.set(key, acc);
        }
        acc[0] += fnx;
        acc[1] += fny;
        acc[2] += fnz;
      }
    }
    for (let i = 0; i < vertexCount; i++) {
      const i3 = i * 3;
      const key = Math.round(rawPositions[i3] * 10000) + "_" + Math.round(rawPositions[i3 + 1] * 10000) + "_" + Math.round(rawPositions[i3 + 2] * 10000);
      const acc = weldedMap.get(key);
      let nx = acc ? acc[0] : normList[i3];
      let ny = acc ? acc[1] : normList[i3 + 1];
      let nz = acc ? acc[2] : normList[i3 + 2];
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        nx /= len; ny /= len; nz /= len;
      } else {
        nx = 0; ny = 1; nz = 0;
      }
      smoothNormals[i3] = nx;
      smoothNormals[i3 + 1] = ny;
      smoothNormals[i3 + 2] = nz;
    }

    return {
      vertexCount,
      triangleCount: Math.floor(vertexCount / 3),
      rawPositions,
      smoothNormals,
      baseUvs,
      litUvs,
      hasUv,
      bounds: { minX, minY, minZ, maxX, maxY, maxZ, sizeX, sizeY, sizeZ, centerX, centerZ, normScale },
      baseColorRgb: baseColorRgb || [235, 240, 248],
      sourceImage: embeddedImage || null
    };
  }

  // ---- Parseur glTF 2.0 Binaire (.glb) ----
  function readAccessorElementCount(typeStr) {
    if (typeStr === "SCALAR") return 1;
    if (typeStr === "VEC2") return 2;
    if (typeStr === "VEC3") return 3;
    if (typeStr === "VEC4") return 4;
    if (typeStr === "MAT2") return 4;
    if (typeStr === "MAT3") return 9;
    if (typeStr === "MAT4") return 16;
    return 1;
  }

  function componentByteSize(compType) {
    if (compType === 5120 || compType === 5121) return 1;
    if (compType === 5122 || compType === 5123) return 2;
    return 4; // 5125 UNSIGNED_INT, 5126 FLOAT
  }

  function readComponent(view, byteOffset, compType, normalized) {
    let val = 0;
    if (compType === 5126) return view.getFloat32(byteOffset, true);
    if (compType === 5125) return view.getUint32(byteOffset, true);
    if (compType === 5123) {
      val = view.getUint16(byteOffset, true);
      return normalized ? val / 65535.0 : val;
    }
    if (compType === 5122) {
      val = view.getInt16(byteOffset, true);
      return normalized ? Math.max(-1.0, val / 32767.0) : val;
    }
    if (compType === 5121) {
      val = view.getUint8(byteOffset);
      return normalized ? val / 255.0 : val;
    }
    if (compType === 5120) {
      val = view.getInt8(byteOffset);
      return normalized ? Math.max(-1.0, val / 127.0) : val;
    }
    return 0;
  }

  function extractAccessorData(gltf, binBytes, accessorIndex) {
    const acc = gltf.accessors && gltf.accessors[accessorIndex];
    if (!acc) return null;
    const bv = acc.bufferView !== undefined ? gltf.bufferViews[acc.bufferView] : null;
    const compCount = readAccessorElementCount(acc.type);
    const compType = acc.componentType || 5126;
    const compSize = componentByteSize(compType);
    const norm = Boolean(acc.normalized);
    const count = acc.count || 0;
    const out = new Float32Array(count * compCount);
    if (!bv || !binBytes) return out;

    const baseOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride && bv.byteStride > 0 ? bv.byteStride : compCount * compSize;
    const view = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);

    for (let i = 0; i < count; i++) {
      const elemOffset = baseOffset + i * stride;
      for (let c = 0; c < compCount; c++) {
        const off = elemOffset + c * compSize;
        if (off + compSize <= binBytes.byteLength) {
          out[i * compCount + c] = readComponent(view, off, compType, norm);
        }
      }
    }
    return out;
  }

  async function decodeGltfImage(gltf, binBytes, texIndex) {
    if (!gltf.textures || !gltf.images) return null;
    const tex = gltf.textures[texIndex];
    if (!tex) return null;
    const webpExt = tex.extensions && tex.extensions.EXT_texture_webp;
    const imgIdx = tex.source !== undefined ? tex.source : (webpExt && webpExt.source !== undefined ? webpExt.source : undefined);
    if (imgIdx === undefined) return null;
    const imgDef = gltf.images[imgIdx];
    if (!imgDef) return null;
    try {
      if (imgDef.bufferView !== undefined && gltf.bufferViews && binBytes) {
        const bv = gltf.bufferViews[imgDef.bufferView];
        const start = bv.byteOffset || 0;
        const len = bv.byteLength || 0;
        const slice = binBytes.subarray(start, start + len);
        const blob = new Blob([slice], { type: imgDef.mimeType || "image/png" });
        return await decodeImageFromBlob(blob);
      }
      if (typeof imgDef.uri === "string" && imgDef.uri.indexOf("data:") === 0) {
        const resp = await fetch(imgDef.uri);
        const blob = await resp.blob();
        return await decodeImageFromBlob(blob);
      }
    } catch (_) {}
    return null;
  }

  async function parseGLB(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 20) {
      throw new Error("Fichier GLB trop court.");
    }
    const dv = new DataView(arrayBuffer);
    const magic = dv.getUint32(0, true);
    if (magic !== 0x46546C67) {
      throw new Error("En-tête GLB invalide (magic glTF absent).");
    }
    const version = dv.getUint32(4, true);
    if (version !== 2) {
      throw new Error("Version glTF non supportée : " + version);
    }

    let offset = 12;
    let jsonChunk = null;
    let binBytes = null;
    while (offset + 8 <= arrayBuffer.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      const dataStart = offset + 8;
      const dataEnd = Math.min(arrayBuffer.byteLength, dataStart + chunkLen);
      if (chunkType === 0x4E4F534A) {
        const text = new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer, dataStart, dataEnd - dataStart));
        jsonChunk = JSON.parse(text);
      } else if (chunkType === 0x004E4942) {
        binBytes = new Uint8Array(arrayBuffer, dataStart, dataEnd - dataStart);
      }
      offset = dataStart + chunkLen;
    }
    if (!jsonChunk) {
      throw new Error("Chunk JSON introuvable dans le GLB.");
    }

    const gltf = jsonChunk;
    const posList = [];
    const uvList = [];
    const normList = [];
    let anyUv = false;
    let firstTextureIndex = -1;
    let firstBaseColor = null;

    function pushMeshWithMatrix(meshIdx, worldMat) {
      const meshDef = gltf.meshes && gltf.meshes[meshIdx];
      if (!meshDef || !Array.isArray(meshDef.primitives)) return;
      for (let p = 0; p < meshDef.primitives.length; p++) {
        const prim = meshDef.primitives[p];
        if (!prim || prim.mode !== undefined && prim.mode !== 4) continue; // TRIANGLES uniquement
        const attrs = prim.attributes || {};
        if (attrs.POSITION === undefined) continue;

        if (prim.material !== undefined && gltf.materials && gltf.materials[prim.material]) {
          const mat = gltf.materials[prim.material];
          const pbr = mat.pbrMetallicRoughness || {};
          if (firstTextureIndex < 0 && pbr.baseColorTexture && pbr.baseColorTexture.index !== undefined) {
            firstTextureIndex = pbr.baseColorTexture.index;
          }
          if (!firstBaseColor && Array.isArray(pbr.baseColorFactor) && pbr.baseColorFactor.length >= 3) {
            firstBaseColor = [
              clamp(Math.round(pbr.baseColorFactor[0] * 255), 0, 255),
              clamp(Math.round(pbr.baseColorFactor[1] * 255), 0, 255),
              clamp(Math.round(pbr.baseColorFactor[2] * 255), 0, 255)
            ];
          }
        }

        const posData = extractAccessorData(gltf, binBytes, attrs.POSITION);
        if (!posData || posData.length < 9) continue;
        const normData = attrs.NORMAL !== undefined ? extractAccessorData(gltf, binBytes, attrs.NORMAL) : null;
        const uvData = attrs.TEXCOORD_0 !== undefined ? extractAccessorData(gltf, binBytes, attrs.TEXCOORD_0) : null;
        if (uvData) anyUv = true;

        const indicesData = prim.indices !== undefined ? extractAccessorData(gltf, binBytes, prim.indices) : null;
        const idxCount = indicesData ? indicesData.length : Math.floor(posData.length / 3);

        for (let i = 0; i < idxCount; i++) {
          const vIdx = indicesData ? Math.floor(indicesData[i]) : i;
          const p3 = vIdx * 3;
          if (p3 + 2 >= posData.length) continue;
          const tp = transformPoint(worldMat, posData[p3], posData[p3 + 1], posData[p3 + 2]);
          posList.push(tp[0], tp[1], tp[2]);

          if (normData && p3 + 2 < normData.length) {
            const tn = transformNormal(worldMat, normData[p3], normData[p3 + 1], normData[p3 + 2]);
            normList.push(tn[0], tn[1], tn[2]);
          } else {
            normList.push(0, 0, 0);
          }

          const u2 = vIdx * 2;
          if (uvData && u2 + 1 < uvData.length) {
            uvList.push(uvData[u2], uvData[u2 + 1]);
          } else {
            uvList.push(0, 0);
          }
        }
      }
    }

    function walkNode(nodeIdx, parentMat) {
      const node = gltf.nodes && gltf.nodes[nodeIdx];
      if (!node) return;
      let localMat;
      if (Array.isArray(node.matrix) && node.matrix.length === 16) {
        localMat = new Float32Array(node.matrix);
      } else if (node.translation || node.rotation || node.scale) {
        localMat = mat4FromTRS(node.translation, node.rotation, node.scale);
      } else {
        localMat = mat4Identity();
      }
      const worldMat = mat4Mul(parentMat, localMat);
      if (node.mesh !== undefined) {
        pushMeshWithMatrix(node.mesh, worldMat);
      }
      if (Array.isArray(node.children)) {
        for (let i = 0; i < node.children.length; i++) {
          walkNode(node.children[i], worldMat);
        }
      }
    }

    const sceneDef = gltf.scenes && gltf.scenes[typeof gltf.scene === "number" ? gltf.scene : 0];
    if (sceneDef && Array.isArray(sceneDef.nodes) && sceneDef.nodes.length > 0) {
      const rootI = mat4Identity();
      for (let i = 0; i < sceneDef.nodes.length; i++) {
        walkNode(sceneDef.nodes[i], rootI);
      }
    } else if (Array.isArray(gltf.nodes) && gltf.nodes.length > 0) {
      const rootI = mat4Identity();
      for (let i = 0; i < gltf.nodes.length; i++) {
        if (gltf.nodes[i].mesh !== undefined) pushMeshWithMatrix(gltf.nodes[i].mesh, rootI);
      }
    } else if (Array.isArray(gltf.meshes)) {
      const rootI = mat4Identity();
      for (let i = 0; i < gltf.meshes.length; i++) {
        pushMeshWithMatrix(i, rootI);
      }
    }

    const embeddedImage = firstTextureIndex >= 0 ? await decodeGltfImage(gltf, binBytes, firstTextureIndex) : null;
    return finalizeMeshGeometry(posList, uvList, normList, anyUv, firstBaseColor, embeddedImage);
  }

  // ---- Parseur Wavefront OBJ (.obj) ----
  function parseOBJ(text) {
    const verts = [];
    const uvsRaw = [];
    const normsRaw = [];
    const posList = [];
    const uvList = [];
    const normList = [];
    let hasUv = false;

    const lines = String(text || "").split(/\r?\n/);
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li].trim();
      if (!line || line.charCodeAt(0) === 35) continue; // #
      const parts = line.split(/\s+/);
      const tag = parts[0];
      if (tag === "v" && parts.length >= 4) {
        verts.push(parseFloat(parts[1]) || 0, parseFloat(parts[2]) || 0, parseFloat(parts[3]) || 0);
      } else if (tag === "vt" && parts.length >= 3) {
        // Inverse V pour correspondre a flipY WebGL/WebGPU
        uvsRaw.push(parseFloat(parts[1]) || 0, 1.0 - (parseFloat(parts[2]) || 0));
      } else if (tag === "vn" && parts.length >= 4) {
        normsRaw.push(parseFloat(parts[1]) || 0, parseFloat(parts[2]) || 0, parseFloat(parts[3]) || 0);
      } else if (tag === "f" && parts.length >= 4) {
        const vCount = Math.floor(verts.length / 3);
        const vtCount = Math.floor(uvsRaw.length / 2);
        const vnCount = Math.floor(normsRaw.length / 3);

        function resolveIndex(str, count) {
          if (!str) return -1;
          let idx = parseInt(str, 10);
          if (isNaN(idx)) return -1;
          if (idx < 0) idx = count + idx;
          else idx = idx - 1;
          return idx >= 0 && idx < count ? idx : -1;
        }

        const corners = [];
        for (let k = 1; k < parts.length; k++) {
          const segs = parts[k].split("/");
          const vi = resolveIndex(segs[0], vCount);
          if (vi < 0) continue;
          const ti = segs.length > 1 && segs[1] ? resolveIndex(segs[1], vtCount) : -1;
          const ni = segs.length > 2 && segs[2] ? resolveIndex(segs[2], vnCount) : -1;
          if (ti >= 0) hasUv = true;
          corners.push({ vi, ti, ni });
        }

        for (let k = 1; k + 1 < corners.length; k++) {
          const tri = [corners[0], corners[k], corners[k + 1]];
          for (let c = 0; c < 3; c++) {
            const pt = tri[c];
            posList.push(verts[pt.vi * 3], verts[pt.vi * 3 + 1], verts[pt.vi * 3 + 2]);
            if (pt.ti >= 0) {
              uvList.push(uvsRaw[pt.ti * 2], uvsRaw[pt.ti * 2 + 1]);
            } else {
              uvList.push(0, 0);
            }
            if (pt.ni >= 0) {
              normList.push(normsRaw[pt.ni * 3], normsRaw[pt.ni * 3 + 1], normsRaw[pt.ni * 3 + 2]);
            } else {
              normList.push(0, 0, 0);
            }
          }
        }
      }
    }

    return finalizeMeshGeometry(posList, uvList, normList, hasUv, [232, 238, 246], null);
  }

  if (typeof window !== "undefined") {
    window.H2Mesh3DCodec = {
      clamp,
      sanitizeFilename,
      hexToRgb,
      detectLowPowerDevice,
      makeShadedFallbackCanvas,
      makeTintedImageCanvas,
      decodeImageFromBlob,
      parseGLB,
      parseOBJ
    };
  }

  window.createH2Mesh3D = function createH2Mesh3D(renderer, opts) {
    const o = opts || {};
    const config = o.config || {};
    const userMode = Boolean(o.userMode);
    const isLowPower = typeof o.lowPower === "boolean" ? o.lowPower : detectLowPowerDevice();
    const showToast = typeof o.showToast === "function" ? o.showToast : function () {};

    const params = Object.assign({}, DEFAULTS, o.initialCfg || config.mesh3d || {});
    const SLOT_ID = "h2_mesh3d_main";
    const INK_SLOT_ID = "h2_mesh3d_main_ink";
    const SHADOW_SLOT_ID = "h2_mesh3d_shadows";

    let meshData = null;
    let meshVersion = 0;
    let worldPositions = null;
    let worldUvs = null;
    let inkPositions = null;
    let shadowPositions = null;
    let shadowColors = null;
    let textureCanvas = null;
    let inkCanvas = null;
    let externalImage = null;
    let meshDirty = true;
    let wallAlphaSaved = null;
    let overlayAlphaSaved = null;
    let wallsReplacedByMe = false;
    let loadedUrlTracker = "";
    let projectModels = [];

    // References UI (Studio uniquement)
    let panelEl = null;
    let panelVisible = false;
    let uiRefs = {};
    let activeRangeEl = null;

    function rebuildTextureCanvas() {
      if (!meshData) {
        textureCanvas = null;
        return;
      }
      const img = externalImage || meshData.sourceImage;
      if (img) {
        textureCanvas = makeTintedImageCanvas(img, params.tintColor, isLowPower ? 2048 : 4096);
      } else {
        textureCanvas = makeShadedFallbackCanvas(params.tintColor, meshData.baseColorRgb);
      }
      meshDirty = true;
    }

    function rebuildInkCanvas() {
      inkCanvas = makeInkCanvas(params.inkColor);
      meshDirty = true;
    }

    function applyWallReplacementState() {
      if (!renderer || !renderer.state) return;
      const shouldHideWalls = Boolean(params.enabled && params.replaceWalls);
      if (shouldHideWalls && !wallsReplacedByMe) {
        wallAlphaSaved = renderer.state.wallAlpha;
        overlayAlphaSaved = renderer.state.overlayAlpha;
        renderer.state.wallAlpha = 0.0;
        renderer.state.overlayAlpha = 0.0;
        wallsReplacedByMe = true;
      } else if (!shouldHideWalls && wallsReplacedByMe) {
        if (typeof wallAlphaSaved === "number") renderer.state.wallAlpha = wallAlphaSaved;
        if (typeof overlayAlphaSaved === "number") renderer.state.overlayAlpha = overlayAlphaSaved;
        wallAlphaSaved = null;
        overlayAlphaSaved = null;
        wallsReplacedByMe = false;
      }
    }

    function clearRendererSlots() {
      if (!renderer) return;
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(SLOT_ID);
        renderer.removeSlot(INK_SLOT_ID);
        renderer.removeSlot(SHADOW_SLOT_ID);
      } else {
        if (typeof renderer.setSolidMesh === "function") {
          renderer.setSolidMesh(SLOT_ID, null, null, 0, null, 0);
          renderer.setSolidMesh(INK_SLOT_ID, null, null, 0, null, 0);
        }
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(SHADOW_SLOT_ID, null, null, 0, "scene");
        }
      }
    }

    function computeInstanceTransforms() {
      const n = Math.max(1, Math.min(12, Math.round(Number(params.instanceCount) || 1)));
      const userScale = clamp(Number(params.scale) || 1.0, 0.05, 25.0);
      const baseScale = meshData
        ? (params.normalize ? meshData.bounds.normScale : 1.0)
        : (params.normalize ? 0.40 : 1.0);
      const finalScale = baseScale * userScale;
      const chairHeight = meshData
        ? Math.max(0.05, (meshData.bounds.maxY - meshData.bounds.minY) * finalScale)
        : (0.55 * userScale);
      const seatHeight = chairHeight * 0.385;
      const seatFwd = chairHeight * 0.08;

      const tx = Number(params.posX) || 0;
      const ty = Number(params.posY) || 0;
      const tz = Number(params.posZ) || 0;
      const rotOffsetRad = (Number(params.rotYDeg) || 0) * (Math.PI / 180);

      if (n <= 1) {
        const yawRad = rotOffsetRad;
        const fx = Math.sin(yawRad);
        const fz = Math.cos(yawRad);
        return [{
          index: 0,
          pos: [tx, ty, tz],
          seatPos: [tx + fx * seatFwd, ty + seatHeight, tz + fz * seatFwd],
          yawRad,
          forward: [fx, 0, fz],
          scale: userScale,
          chairHeight,
          seatHeight
        }];
      }

      const radius = clamp(Number(params.arcRadius) || 0.98, 0.2, 4.0);
      const spanDeg = clamp(Number(params.arcSpanDeg) ?? 136.0, 0.0, 360.0);
      const centerDeg = Number(params.arcCenterDeg) || 0.0;
      const faceCenter = params.arcFaceCenter !== false;
      const out = [];

      for (let i = 0; i < n; i++) {
        const u = spanDeg >= 359.0
          ? (i / n - 0.5)
          : (n > 1 ? (i / (n - 1) - 0.5) : 0.0);
        const angRad = ((centerDeg + u * spanDeg) * Math.PI) / 180.0;
        const ix = tx + Math.sin(angRad) * radius;
        const iy = ty;
        const iz = tz - Math.cos(angRad) * radius;
        const yawRad = faceCenter
          ? (Math.atan2(tx - ix, tz - iz) + rotOffsetRad)
          : rotOffsetRad;
        const fx = Math.sin(yawRad);
        const fz = Math.cos(yawRad);
        out.push({
          index: i,
          pos: [ix, iy, iz],
          seatPos: [ix + fx * seatFwd, iy + seatHeight, iz + fz * seatFwd],
          yawRad,
          forward: [fx, 0, fz],
          scale: userScale,
          chairHeight,
          seatHeight
        });
      }
      return out;
    }

    function pushMeshToRenderer() {
      if (!renderer || typeof renderer.setSolidMesh !== "function") return;
      if (!params.enabled || !meshData || !textureCanvas) {
        clearRendererSlots();
        return;
      }

      const count = meshData.vertexCount;
      const instances = computeInstanceTransforms();
      const instCount = instances.length;
      const totalVerts = count * instCount;

      if (!worldPositions || worldPositions.length !== totalVerts * 3) {
        worldPositions = new Float32Array(totalVerts * 3);
      }
      const src = meshData.rawPositions;
      const b = meshData.bounds;
      const baseScale = params.normalize ? b.normScale : 1.0;
      const userScale = clamp(Number(params.scale) || 1.0, 0.05, 25.0);
      const finalScale = baseScale * userScale;
      const cx = params.normalize ? b.centerX : 0.0;
      const baseMinY = params.normalize ? b.minY : 0.0;
      const cz = params.normalize ? b.centerZ : 0.0;

      const useRealUv = Boolean((externalImage || meshData.sourceImage) && meshData.hasUv);
      const activeUvs = useRealUv ? meshData.baseUvs : meshData.litUvs;
      let finalUvs = activeUvs;
      if (instCount > 1) {
        if (!worldUvs || worldUvs.length !== totalVerts * 2) {
          worldUvs = new Float32Array(totalVerts * 2);
        }
        for (let inst = 0; inst < instCount; inst++) {
          worldUvs.set(activeUvs, inst * count * 2);
        }
        finalUvs = worldUvs;
      }

      for (let inst = 0; inst < instCount; inst++) {
        const tr = instances[inst];
        const cosY = Math.cos(tr.yawRad);
        const sinY = Math.sin(tr.yawRad);
        const tx = tr.pos[0];
        const ty = tr.pos[1];
        const tz = tr.pos[2];
        const vOff = inst * count * 3;
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          const o3 = vOff + i3;
          const lx = (src[i3] - cx) * finalScale;
          const ly = (src[i3 + 1] - baseMinY) * finalScale;
          const lz = (src[i3 + 2] - cz) * finalScale;
          worldPositions[o3] = lx * cosY + lz * sinY + tx;
          worldPositions[o3 + 1] = ly + ty;
          worldPositions[o3 + 2] = -lx * sinY + lz * cosY + tz;
        }
      }

      const alpha = clamp(Number(params.opacity) || 1.0, 0.0, 1.0);
      renderer.setSolidMesh(SLOT_ID, worldPositions, finalUvs, totalVerts, textureCanvas, alpha, null, { cullFace: "none" });

      const inkW = clamp(Number(params.inkWidth) || 0, 0.0, 0.05);
      if (!isLowPower && params.inkEnabled && inkW > 0.0001 && meshData.smoothNormals) {
        if (!inkCanvas) rebuildInkCanvas();
        if (!inkPositions || inkPositions.length !== totalVerts * 3) {
          inkPositions = new Float32Array(totalVerts * 3);
        }
        const inkOffset = inkW * userScale;
        const sn = meshData.smoothNormals;
        for (let inst = 0; inst < instCount; inst++) {
          const tr = instances[inst];
          const cosY = Math.cos(tr.yawRad);
          const sinY = Math.sin(tr.yawRad);
          const vOff = inst * count * 3;
          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const o3 = vOff + i3;
            const nx = sn[i3];
            const ny = sn[i3 + 1];
            const nz = sn[i3 + 2];
            const wnx = nx * cosY + nz * sinY;
            const wny = ny;
            const wnz = -nx * sinY + nz * cosY;
            inkPositions[o3] = worldPositions[o3] + wnx * inkOffset;
            inkPositions[o3 + 1] = worldPositions[o3 + 1] + wny * inkOffset;
            inkPositions[o3 + 2] = worldPositions[o3 + 2] + wnz * inkOffset;
          }
        }
        renderer.setSolidMesh(INK_SLOT_ID, inkPositions, finalUvs, totalVerts, inkCanvas, alpha, null, { cullFace: "front" });
      } else {
        if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(INK_SLOT_ID);
        } else {
          renderer.setSolidMesh(INK_SLOT_ID, null, null, 0, null, 0);
        }
      }

      if (typeof renderer.setDynamicMesh === "function") {
        const effShadow = clamp(Number(params.shadowOpacity ?? 0.68), 0.0, 1.0) * alpha;
        if (params.shadowEnabled !== false && !params.replaceWalls && effShadow > 0.005) {
          const halfX = Math.max(0.08, (b.maxX - b.minX) * finalScale * 0.5);
          const halfZ = Math.max(0.08, (b.maxZ - b.minZ) * finalScale * 0.5);
          const chairH = Math.max(0.10, (b.maxY - b.minY) * finalScale);
          const castAngle = Math.atan2(SHADOW_CAST_X, SHADOW_CAST_Z);
          const maxVerts = instCount * VERTS_PER_ELLIPSE * 2;
          if (!shadowPositions || shadowPositions.length < maxVerts * 3) {
            shadowPositions = new Float32Array(maxVerts * 3);
            shadowColors = new Float32Array(maxVerts * 4);
          }
          let vCursor = 0;
          const rSh = 16 / 255;
          const gSh = 11 / 255;
          const bSh = 28 / 255;
          const castRadX = Math.max(halfX, halfZ) * 1.12;
          const castRadZ = Math.max(halfX, halfZ) * 1.32 + chairH * 0.26;
          for (let inst = 0; inst < instCount; inst++) {
            const tr = instances[inst];
            const px = tr.pos[0];
            const py = tr.pos[1];
            const pz = tr.pos[2];
            vCursor = appendSoftEllipseShadow(
              shadowPositions,
              shadowColors,
              vCursor,
              px + chairH * SHADOW_CAST_X * 0.52,
              py + 0.0028,
              pz + chairH * SHADOW_CAST_Z * 0.52,
              castRadX,
              castRadZ,
              castAngle,
              0.42 * effShadow,
              rSh,
              gSh,
              bSh
            );
            vCursor = appendSoftEllipseShadow(
              shadowPositions,
              shadowColors,
              vCursor,
              px,
              py + 0.0040,
              pz,
              halfX * 1.22,
              halfZ * 1.22,
              tr.yawRad || 0.0,
              0.62 * effShadow,
              rSh,
              gSh,
              bSh
            );
          }
          renderer.setDynamicMesh(SHADOW_SLOT_ID, shadowPositions, shadowColors, vCursor, "scene");
        } else if (typeof renderer.removeSlot === "function") {
          renderer.removeSlot(SHADOW_SLOT_ID);
        } else {
          renderer.setDynamicMesh(SHADOW_SLOT_ID, null, null, 0, "scene");
        }
      }
      meshDirty = false;
    }

    async function loadFromArrayBuffer(arrayBuffer, filename) {
      const lower = String(filename || "").toLowerCase();
      let parsed;
      if (lower.endsWith(".obj")) {
        const text = new TextDecoder("utf-8").decode(arrayBuffer);
        parsed = parseOBJ(text);
      } else {
        parsed = await parseGLB(arrayBuffer);
      }
      meshData = parsed;
      meshVersion += 1;
      externalImage = null;
      params.modelName = sanitizeFilename(filename);
      rebuildTextureCanvas();
      meshDirty = true;
      if (!config.mesh3d || typeof config.mesh3d !== "object") config.mesh3d = {};
      Object.assign(config.mesh3d, params);
      syncUi();
      return parsed;
    }

    async function loadFromUrl(url, displayName) {
      const cleanUrl = String(url || "").trim();
      if (!cleanUrl && !params.modelName) return false;
      const fallbackName = displayName || params.modelName || (cleanUrl ? cleanUrl.split("?")[0].split("/").pop() : "model.glb");
      const candidates = [];
      if (cleanUrl) candidates.push(cleanUrl);
      if (fallbackName) {
        const assetUrl = "assets/models/" + encodeURIComponent(fallbackName);
        const apiUrl = "/api/models/file?name=" + encodeURIComponent(fallbackName);
        if (candidates.indexOf(assetUrl) < 0) candidates.push(assetUrl);
        if (candidates.indexOf(apiUrl) < 0) candidates.push(apiUrl);
      }
      let lastErr = null;
      for (let i = 0; i < candidates.length; i++) {
        const candUrl = candidates[i];
        try {
          const cacheUrl = candUrl + (candUrl.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
          const resp = await fetch(cacheUrl, { cache: "no-store" });
          if (!resp.ok) throw new Error("HTTP " + resp.status);
          const buf = await resp.arrayBuffer();
          const fname = fallbackName || candUrl.split("?")[0].split("/").pop() || "model.glb";
          await loadFromArrayBuffer(buf, fname);
          params.modelUrl = candUrl;
          loadedUrlTracker = candUrl;
          renderProjectSelect();
          syncUi();
          return true;
        } catch (err) {
          lastErr = err;
        }
      }
      if (!userMode) showToast("Erreur chargement 3D : " + ((lastErr && lastErr.message) || cleanUrl || fallbackName));
      return false;
    }

    async function loadFromFile(file) {
      if (!file) return false;
      const buf = await file.arrayBuffer();
      await loadFromArrayBuffer(buf, file.name);
      params.modelUrl = "";
      loadedUrlTracker = "";
      renderProjectSelect();
      syncUi();
      showToast("Modèle 3D chargé : " + file.name + " (" + meshData.triangleCount + " tris)");
      return true;
    }

    async function loadTextureFile(file) {
      if (!file) return false;
      const img = await decodeImageFromBlob(file);
      externalImage = img;
      rebuildTextureCanvas();
      syncUi();
      showToast("Texture appliquée au modèle 3D");
      return true;
    }

    async function saveToProject(fileOverride) {
      let bytesToSend = null;
      let fname = sanitizeFilename(params.modelName || "model.glb");
      if (fileOverride) {
        bytesToSend = await fileOverride.arrayBuffer();
        fname = sanitizeFilename(fileOverride.name);
      } else {
        showToast("Choisissez d'abord un fichier .glb / .obj local à copier dans le projet (ou utilisez Importer + Sauver).");
        return false;
      }
      const resp = await fetch("/api/models/save?name=" + encodeURIComponent(fname), {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: bytesToSend
      });
      const json = await resp.json();
      if (resp.ok && json && json.ok) {
        params.modelUrl = json.url || ("/api/models/file?name=" + encodeURIComponent(json.filename || fname));
        params.modelPath = json.resPath || "";
        params.modelName = json.filename || fname;
        loadedUrlTracker = params.modelUrl;
        if (config.mesh3d) Object.assign(config.mesh3d, params);
        await refreshProjectModels();
        syncUi();
        showToast("Modèle 3D sauvé dans le projet : " + params.modelName);
        return true;
      }
      showToast((json && json.error) || "Sauvegarde modèle impossible");
      return false;
    }

    async function refreshProjectModels() {
      if (userMode) return;
      try {
        const resp = await fetch("/api/models/list", { cache: "no-store" });
        if (resp.ok) {
          const json = await resp.json();
          if (json && Array.isArray(json.models)) {
            projectModels = json.models;
            renderProjectSelect();
            return;
          }
        }
      } catch (_) {}
      try {
        const mResp = await fetch("assets/models/manifest.json", { cache: "no-store" });
        if (mResp.ok) {
          const mJson = await mResp.json();
          if (mJson && Array.isArray(mJson.models)) {
            projectModels = mJson.models;
            renderProjectSelect();
          }
        }
      } catch (_) {}
    }

    function renderProjectSelect() {
      const sel = uiRefs.projectSelect;
      if (!sel) return;
      const current = params.modelUrl || "";
      sel.innerHTML = '<option value="">— Modèles du projet (' + projectModels.length + ') —</option>';
      for (let i = 0; i < projectModels.length; i++) {
        const m = projectModels[i];
        const opt = document.createElement("option");
        opt.value = m.url || "";
        const szKb = Math.max(1, Math.round((m.size || 0) / 1024));
        const szLabel = szKb >= 1024 ? (szKb / 1024).toFixed(1) + " Mo" : szKb + " Ko";
        opt.textContent = (m.folder ? "[" + m.folder + "] " : "") + m.name + " (" + szLabel + ")";
        opt.dataset.resPath = m.resPath || "";
        if (opt.value && opt.value === current) opt.selected = true;
        sel.appendChild(opt);
      }
    }

    let lastUploadedFile = null;

    function syncUi() {
      if (!panelEl) return;
      if (uiRefs.infoBadge) {
        if (meshData) {
          const texInfo = (externalImage || meshData.sourceImage) ? " · texturé" : " · ombrage studio";
          uiRefs.infoBadge.textContent = (params.modelName || "Modèle") + " · " + meshData.triangleCount + " tris" + texInfo;
        } else {
          uiRefs.infoBadge.textContent = "Aucun modèle chargé (.glb / .obj)";
        }
      }
      const activeEl = typeof document !== "undefined" ? document.activeElement : null;
      const pairs = [
        ["scale", "scaleVal", (v) => Number(v).toFixed(2) + "x"],
        ["posX", "posXVal", (v) => Number(v).toFixed(2) + "m"],
        ["posY", "posYVal", (v) => Number(v).toFixed(2) + "m"],
        ["posZ", "posZVal", (v) => Number(v).toFixed(2) + "m"],
        ["rotYDeg", "rotYVal", (v) => Math.round(Number(v)) + "°"],
        ["rotSpeed", "rotSpeedVal", (v) => Math.round(Number(v)) + "°/s"],
        ["opacity", "opacityVal", (v) => Math.round(Number(v) * 100) + "%"],
        ["inkWidth", "inkWidthVal", (v) => (Number(v) * 1000).toFixed(1) + "mm"],
        ["instanceCount", "instanceCountVal", (v) => String(Math.max(1, Math.round(Number(v) || 1)))],
        ["arcRadius", "arcRadiusVal", (v) => Number(v).toFixed(2) + "m"],
        ["arcSpanDeg", "arcSpanDegVal", (v) => Math.round(Number(v)) + "°"],
        ["arcCenterDeg", "arcCenterDegVal", (v) => Math.round(Number(v)) + "°"]
      ];
      for (let i = 0; i < pairs.length; i++) {
        const [k, vId, fmt] = pairs[i];
        if (uiRefs[k] && uiRefs[k] !== activeRangeEl) {
          uiRefs[k].value = String(params[k]);
        }
        if (uiRefs[vId]) uiRefs[vId].textContent = fmt(params[k]);
      }
      if (uiRefs.autoRotate) uiRefs.autoRotate.checked = Boolean(params.autoRotate);
      if (uiRefs.normalize) uiRefs.normalize.checked = Boolean(params.normalize);
      if (uiRefs.replaceWalls) uiRefs.replaceWalls.checked = Boolean(params.replaceWalls);
      if (uiRefs.shadowEnabled) uiRefs.shadowEnabled.checked = params.shadowEnabled !== false;
      if (uiRefs.inkEnabled) uiRefs.inkEnabled.checked = Boolean(params.inkEnabled);
      if (uiRefs.arcFaceCenter) uiRefs.arcFaceCenter.checked = params.arcFaceCenter !== false;
      if (uiRefs.tintColor && uiRefs.tintColor !== activeEl) uiRefs.tintColor.value = params.tintColor || "#ffffff";
      if (uiRefs.inkColor && uiRefs.inkColor !== activeEl) uiRefs.inkColor.value = params.inkColor || "#1e1326";
      if (uiRefs.saveProjectBtn) uiRefs.saveProjectBtn.disabled = !lastUploadedFile;
    }

    function setPanelVisible(visible) {
      if (userMode) return;
      if (!panelEl) buildPanel();
      panelVisible = Boolean(visible);
      panelEl.classList.toggle("is-open", panelVisible);
      panelEl.setAttribute("aria-hidden", panelVisible ? "false" : "true");
      if (panelVisible) {
        refreshProjectModels();
        renderProjectSelect();
        syncUi();
        if (window.H2FloatingPanels) window.H2FloatingPanels.onOpen(panelEl);
      }
      if (window.H2Registry && typeof window.H2Registry.notify === "function") window.H2Registry.notify();
    }

    function buildPanel() {
      if (userMode || panelEl) return;
      panelEl = document.createElement("aside");
      panelEl.id = "h2-mesh3d-panel";
      panelEl.className = "h2-mesh3d-panel";
      panelEl.setAttribute("aria-hidden", "true");
      panelEl.innerHTML = [
        '<div class="h2-mesh3d-head">',
        '  <span class="h2-mesh3d-title">Chaises / Arc 3D (.glb / .obj)</span>',
        '  <button id="h2-m3d-close" class="h2-rack-btn" type="button" title="Masquer le panneau">×</button>',
        '</div>',
        '<div id="h2-m3d-info" class="h2-mesh3d-info">Aucun modèle chargé (.glb / .obj)</div>',
        '<div class="h2-mesh3d-btnrow">',
        '  <button id="h2-m3d-open-btn" class="h2-rack-btn h2-rack-btn-primary" type="button">Importer .glb / .obj</button>',
        '  <button id="h2-m3d-real-h2-btn" class="h2-rack-btn" type="button" title="Échelle réelle 1:1 salle H2 (GLB en mètres, ×0.21)">1:1 H2</button>',
        '  <button id="h2-m3d-tex-btn" class="h2-rack-btn" type="button">Texture…</button>',
        '  <button id="h2-m3d-save-btn" class="h2-rack-btn" type="button" title="Copier le fichier importé dans assets/models du projet" disabled>Sauver Projet</button>',
        '  <button id="h2-m3d-clear-btn" class="h2-rack-btn" type="button">Vider</button>',
        '  <input id="h2-m3d-file-input" type="file" accept=".glb,.obj" hidden />',
        '  <input id="h2-m3d-tex-input" type="file" accept="image/*" hidden />',
        '</div>',
        '<div class="h2-mesh3d-projrow">',
        '  <select id="h2-m3d-proj-select" class="h2-catalog-search"></select>',
        '</div>',
        '<div class="h2-mesh3d-sliders">',
        '  <label class="h2-mesh3d-row"><span>Échelle</span><input id="h2-m3d-scale" type="range" min="0.05" max="5" step="0.01" /><strong id="h2-m3d-scale-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Pos X</span><input id="h2-m3d-posx" type="range" min="-5" max="5" step="0.05" /><strong id="h2-m3d-posx-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Pos Y</span><input id="h2-m3d-posy" type="range" min="-2" max="4" step="0.05" /><strong id="h2-m3d-posy-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Pos Z</span><input id="h2-m3d-posz" type="range" min="-5" max="5" step="0.05" /><strong id="h2-m3d-posz-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Rot. Y</span><input id="h2-m3d-roty" type="range" min="-180" max="180" step="1" /><strong id="h2-m3d-roty-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Vit. rot.</span><input id="h2-m3d-rotspeed" type="range" min="-120" max="120" step="1" /><strong id="h2-m3d-rotspeed-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Opacité</span><input id="h2-m3d-opacity" type="range" min="0" max="1" step="0.02" /><strong id="h2-m3d-opacity-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Encrage</span><input id="h2-m3d-inkwidth" type="range" min="0.0005" max="0.015" step="0.0005" /><strong id="h2-m3d-inkwidth-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Chaises</span><input id="h2-m3d-instcount" type="range" min="1" max="12" step="1" /><strong id="h2-m3d-instcount-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Rayon arc</span><input id="h2-m3d-arcradius" type="range" min="0.3" max="3" step="0.02" /><strong id="h2-m3d-arcradius-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Ouverture</span><input id="h2-m3d-arcspan" type="range" min="0" max="360" step="2" /><strong id="h2-m3d-arcspan-val"></strong></label>',
        '  <label class="h2-mesh3d-row"><span>Centre arc</span><input id="h2-m3d-arccenter" type="range" min="-180" max="180" step="2" /><strong id="h2-m3d-arccenter-val"></strong></label>',
        '</div>',
        '<div class="h2-mesh3d-checks">',
        '  <label class="h2-sc-check"><input id="h2-m3d-autorot" type="checkbox" /> <span>Auto-rotation</span></label>',
        '  <label class="h2-sc-check"><input id="h2-m3d-norm" type="checkbox" /> <span>Normaliser (0.55m)</span></label>',
        '  <label class="h2-sc-check"><input id="h2-m3d-repwalls" type="checkbox" /> <span>Remplacer les 7 Murs</span></label>',
        '  <label class="h2-sc-check"><input id="h2-m3d-shadow" type="checkbox" /> <span>Ombre au sol</span></label>',
        '  <label class="h2-sc-check"><input id="h2-m3d-ink" type="checkbox" /> <span>Encrage léger</span></label>',
        '  <label class="h2-sc-check"><input id="h2-m3d-arcface" type="checkbox" /> <span>Face au centre</span></label>',
        '  <label class="h2-mesh3d-color"><span>Teinte</span><input id="h2-m3d-tint" type="color" /></label>',
        '  <label class="h2-mesh3d-color"><span>Encre</span><input id="h2-m3d-inkcolor" type="color" /></label>',
        '</div>'
      ].join("");
      document.body.appendChild(panelEl);
      if (window.H2FloatingPanels) window.H2FloatingPanels.attach(panelEl, { handle: ".h2-mesh3d-head" });

      uiRefs = {
        infoBadge: panelEl.querySelector("#h2-m3d-info"),
        fileInput: panelEl.querySelector("#h2-m3d-file-input"),
        texInput: panelEl.querySelector("#h2-m3d-tex-input"),
        saveProjectBtn: panelEl.querySelector("#h2-m3d-save-btn"),
        projectSelect: panelEl.querySelector("#h2-m3d-proj-select"),
        scale: panelEl.querySelector("#h2-m3d-scale"),
        scaleVal: panelEl.querySelector("#h2-m3d-scale-val"),
        posX: panelEl.querySelector("#h2-m3d-posx"),
        posXVal: panelEl.querySelector("#h2-m3d-posx-val"),
        posY: panelEl.querySelector("#h2-m3d-posy"),
        posYVal: panelEl.querySelector("#h2-m3d-posy-val"),
        posZ: panelEl.querySelector("#h2-m3d-posz"),
        posZVal: panelEl.querySelector("#h2-m3d-posz-val"),
        rotYDeg: panelEl.querySelector("#h2-m3d-roty"),
        rotYVal: panelEl.querySelector("#h2-m3d-roty-val"),
        rotSpeed: panelEl.querySelector("#h2-m3d-rotspeed"),
        rotSpeedVal: panelEl.querySelector("#h2-m3d-rotspeed-val"),
        opacity: panelEl.querySelector("#h2-m3d-opacity"),
        opacityVal: panelEl.querySelector("#h2-m3d-opacity-val"),
        inkWidth: panelEl.querySelector("#h2-m3d-inkwidth"),
        inkWidthVal: panelEl.querySelector("#h2-m3d-inkwidth-val"),
        instanceCount: panelEl.querySelector("#h2-m3d-instcount"),
        instanceCountVal: panelEl.querySelector("#h2-m3d-instcount-val"),
        arcRadius: panelEl.querySelector("#h2-m3d-arcradius"),
        arcRadiusVal: panelEl.querySelector("#h2-m3d-arcradius-val"),
        arcSpanDeg: panelEl.querySelector("#h2-m3d-arcspan"),
        arcSpanDegVal: panelEl.querySelector("#h2-m3d-arcspan-val"),
        arcCenterDeg: panelEl.querySelector("#h2-m3d-arccenter"),
        arcCenterDegVal: panelEl.querySelector("#h2-m3d-arccenter-val"),
        autoRotate: panelEl.querySelector("#h2-m3d-autorot"),
        normalize: panelEl.querySelector("#h2-m3d-norm"),
        replaceWalls: panelEl.querySelector("#h2-m3d-repwalls"),
        shadowEnabled: panelEl.querySelector("#h2-m3d-shadow"),
        inkEnabled: panelEl.querySelector("#h2-m3d-ink"),
        arcFaceCenter: panelEl.querySelector("#h2-m3d-arcface"),
        tintColor: panelEl.querySelector("#h2-m3d-tint"),
        inkColor: panelEl.querySelector("#h2-m3d-inkcolor")
      };

      const releaseRange = () => {
        activeRangeEl = null;
      };
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("pointerup", releaseRange);
        window.addEventListener("pointercancel", releaseRange);
        window.addEventListener("mouseup", releaseRange);
      }

      panelEl.querySelector("#h2-m3d-close").addEventListener("click", () => setPanelVisible(false));
      panelEl.querySelector("#h2-m3d-open-btn").addEventListener("click", () => uiRefs.fileInput.click());
      panelEl.querySelector("#h2-m3d-tex-btn").addEventListener("click", () => uiRefs.texInput.click());
      panelEl.querySelector("#h2-m3d-clear-btn").addEventListener("click", () => {
        meshData = null;
        meshVersion += 1;
        worldPositions = null;
        inkPositions = null;
        externalImage = null;
        textureCanvas = null;
        lastUploadedFile = null;
        params.modelName = "";
        params.modelUrl = "";
        params.modelPath = "";
        loadedUrlTracker = "";
        meshDirty = true;
        pushMeshToRenderer();
        renderProjectSelect();
        syncUi();
      });

      uiRefs.fileInput.addEventListener("change", async () => {
        const f = uiRefs.fileInput.files && uiRefs.fileInput.files[0];
        if (f) {
          lastUploadedFile = f;
          await loadFromFile(f);
        }
        uiRefs.fileInput.value = "";
      });
      uiRefs.texInput.addEventListener("change", async () => {
        const f = uiRefs.texInput.files && uiRefs.texInput.files[0];
        if (f) await loadTextureFile(f);
        uiRefs.texInput.value = "";
      });
      uiRefs.saveProjectBtn.addEventListener("click", async () => {
        if (lastUploadedFile) await saveToProject(lastUploadedFile);
      });
      uiRefs.projectSelect.addEventListener("change", async () => {
        const url = uiRefs.projectSelect.value;
        if (!url) return;
        const opt = uiRefs.projectSelect.selectedOptions && uiRefs.projectSelect.selectedOptions[0];
        params.modelPath = (opt && opt.dataset && opt.dataset.resPath) || "";
        lastUploadedFile = null;
        await loadFromUrl(url);
      });

      function bindRange(el, key) {
        if (!el) return;
        const markDrag = (ev) => {
          activeRangeEl = el;
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        };
        el.addEventListener("pointerdown", markDrag);
        el.addEventListener("mousedown", markDrag);
        el.addEventListener("input", () => {
          updateParam(key, parseFloat(el.value));
        });
      }
      bindRange(uiRefs.scale, "scale");
      bindRange(uiRefs.posX, "posX");
      bindRange(uiRefs.posY, "posY");
      bindRange(uiRefs.posZ, "posZ");
      bindRange(uiRefs.rotYDeg, "rotYDeg");
      bindRange(uiRefs.rotSpeed, "rotSpeed");
      bindRange(uiRefs.opacity, "opacity");
      bindRange(uiRefs.inkWidth, "inkWidth");
      bindRange(uiRefs.instanceCount, "instanceCount");
      bindRange(uiRefs.arcRadius, "arcRadius");
      bindRange(uiRefs.arcSpanDeg, "arcSpanDeg");
      bindRange(uiRefs.arcCenterDeg, "arcCenterDeg");

      uiRefs.autoRotate.addEventListener("change", () => updateParam("autoRotate", uiRefs.autoRotate.checked));
      const realH2Btn = panelEl.querySelector("#h2-m3d-real-h2-btn");
      if (realH2Btn) {
        realH2Btn.addEventListener("click", () => {
          const factor = (window.H2Room && window.H2Room.REAL_M_TO_H2_UNITS) ? window.H2Room.REAL_M_TO_H2_UNITS : (2.4 / 11.43);
          params.normalize = false;
          params.scale = factor;
          if (config.mesh3d) Object.assign(config.mesh3d, params);
          syncUI();
          rebuildGpuSlot();
        });
      }
      uiRefs.normalize.addEventListener("change", () => updateParam("normalize", uiRefs.normalize.checked));
      uiRefs.replaceWalls.addEventListener("change", () => updateParam("replaceWalls", uiRefs.replaceWalls.checked));
      uiRefs.shadowEnabled.addEventListener("change", () => updateParam("shadowEnabled", uiRefs.shadowEnabled.checked));
      uiRefs.inkEnabled.addEventListener("change", () => updateParam("inkEnabled", uiRefs.inkEnabled.checked));
      uiRefs.arcFaceCenter.addEventListener("change", () => updateParam("arcFaceCenter", uiRefs.arcFaceCenter.checked));
      uiRefs.tintColor.addEventListener("input", () => updateParam("tintColor", uiRefs.tintColor.value));
      uiRefs.inkColor.addEventListener("input", () => updateParam("inkColor", uiRefs.inkColor.value));

      // Glisser-deposer directement sur le panneau
      panelEl.addEventListener("dragover", (e) => {
        e.preventDefault();
      });
      panelEl.addEventListener("drop", async (e) => {
        e.preventDefault();
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const low = f.name.toLowerCase();
          if (low.endsWith(".glb") || low.endsWith(".obj")) {
            lastUploadedFile = f;
            await loadFromFile(f);
          } else if (/\.(png|jpe?g|webp)$/i.test(low)) {
            await loadTextureFile(f);
          }
        }
      });
    }

    function notifyRegistry() {
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify();
      }
    }

    function updateParam(key, value) {
      if (!(key in params)) return;
      if (key === "enabled") {
        setEnabled(Boolean(value));
        return;
      }
      params[key] = value;
      if (!config.mesh3d || typeof config.mesh3d !== "object") config.mesh3d = {};
      config.mesh3d[key] = value;
      if (key === "tintColor") {
        rebuildTextureCanvas();
      } else if (key === "inkColor") {
        rebuildInkCanvas();
      } else if (key === "replaceWalls") {
        applyWallReplacementState();
      } else if (key === "modelUrl" && value && value !== loadedUrlTracker) {
        loadFromUrl(value, params.modelName);
      }
      meshDirty = true;
      if (params.enabled) pushMeshToRenderer();
      syncUi();
      notifyRegistry();
    }

    function setParams(next) {
      if (!next || typeof next !== "object") return;
      const keys = Object.keys(next);
      let needTex = false;
      let needInkTex = false;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === "enabled") continue;
        if (k in params && next[k] !== undefined) {
          if (k === "tintColor" && params[k] !== next[k]) needTex = true;
          if (k === "inkColor" && params[k] !== next[k]) needInkTex = true;
          params[k] = next[k];
        }
      }
      if (!config.mesh3d || typeof config.mesh3d !== "object") config.mesh3d = {};
      Object.assign(config.mesh3d, params);
      if (next.enabled !== undefined) {
        setEnabled(Boolean(next.enabled));
      }
      if (needTex) rebuildTextureCanvas();
      if (needInkTex) rebuildInkCanvas();
      applyWallReplacementState();
      if (params.modelUrl && params.modelUrl !== loadedUrlTracker) {
        loadFromUrl(params.modelUrl, params.modelName);
      }
      meshDirty = true;
      if (params.enabled) pushMeshToRenderer();
      syncUi();
      notifyRegistry();
    }

    function setEnabled(enabled) {
      params.enabled = Boolean(enabled);
      if (!config.mesh3d || typeof config.mesh3d !== "object") config.mesh3d = {};
      config.mesh3d.enabled = params.enabled;
      applyWallReplacementState();
      if (params.enabled && params.modelUrl && params.modelUrl !== loadedUrlTracker) {
        loadFromUrl(params.modelUrl, params.modelName);
      }
      if (!userMode) {
        setPanelVisible(params.enabled);
      }
      meshDirty = true;
      pushMeshToRenderer();
      notifyRegistry();
    }

    function applyDecorPreset() {
      setParams({
        normalize: false,
        replaceWalls: true,
        autoRotate: false,
        inkEnabled: false,
        shadowEnabled: false,
        posX: 0.0,
        posY: 0.0,
        posZ: 0.0,
        rotYDeg: 0.0,
        scale: 1.0,
        instanceCount: 1,
        tintColor: "#ffffff"
      });
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify();
      }
      showToast("Mode Décor 3D activé (échelle 1:1 · sans 7 murs)");
    }

    function applyObjectPreset() {
      setParams({
        normalize: true,
        replaceWalls: false,
        autoRotate: false,
        inkEnabled: false,
        shadowEnabled: true,
        posX: 0.0,
        posY: 0.0,
        posZ: -0.88,
        scale: 1.0,
        instanceCount: 1,
        tintColor: "#ffffff"
      });
      if (typeof window !== "undefined" && window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify();
      }
      showToast("Mode Objet 3D activé (centré · normalisé 0.55m)");
    }

    function step(dt) {
      if (!params.enabled) return;
      if (params.autoRotate && Math.abs(Number(params.rotSpeed) || 0) > 0.01 && meshData) {
        params.rotYDeg = ((Number(params.rotYDeg) || 0) + (Number(params.rotSpeed) || 0) * dt);
        if (params.rotYDeg > 180) params.rotYDeg -= 360;
        if (params.rotYDeg < -180) params.rotYDeg += 360;
        const activeEl = typeof document !== "undefined" ? document.activeElement : null;
        if (panelVisible && uiRefs.rotYDeg && uiRefs.rotYDeg !== activeEl && uiRefs.rotYDeg !== activeRangeEl) {
          uiRefs.rotYDeg.value = String(params.rotYDeg);
          if (uiRefs.rotYVal) uiRefs.rotYVal.textContent = Math.round(params.rotYDeg) + "°";
        }
        meshDirty = true;
      }
      if (meshDirty) {
        pushMeshToRenderer();
      }
    }

    // Chargement initial automatique si modelUrl est defini
    if (params.modelUrl) {
      loadFromUrl(params.modelUrl, params.modelName);
    }
    if (params.enabled) {
      applyWallReplacementState();
      if (!userMode) setPanelVisible(true);
    }

    function getColliderData() {
      if (!params.enabled || !meshData || !meshData.rawPositions) return null;
      const b = meshData.bounds;
      const baseScale = params.normalize ? b.normScale : 1.0;
      const userScale = clamp(Number(params.scale) || 1.0, 0.05, 25.0);
      const finalScale = baseScale * userScale;
      const offset = [
        params.normalize ? b.centerX : 0.0,
        params.normalize ? b.minY : 0.0,
        params.normalize ? b.centerZ : 0.0
      ];
      const instances = computeInstanceTransforms();
      const transforms = [];
      for (let i = 0; i < instances.length; i++) {
        const tr = instances[i];
        transforms.push({
          pos: [tr.pos[0], tr.pos[1], tr.pos[2]],
          scale: finalScale,
          offset,
          rotX: 0.0,
          rotY: tr.yawRad,
          rotZ: 0.0
        });
      }
      return {
        id: "mesh3d",
        version: meshVersion,
        name: params.modelName || "Mesh3D",
        rawPositions: meshData.rawPositions,
        triangleCount: meshData.triangleCount,
        bounds: b,
        transforms
      };
    }

    return {
      params,
      isEnabled: () => Boolean(params.enabled),
      setEnabled,
      getParams: () => Object.assign({}, params),
      setParams,
      setParam: updateParam,
      updateParam,
      applyDecorPreset,
      applyObjectPreset,
      getInstanceTransforms: computeInstanceTransforms,
      getColliderData,
      loadFromUrl,
      loadFromFile,
      loadTextureFile,
      openFileDialog() {
        if (userMode) return;
        setPanelVisible(true);
        if (uiRefs.fileInput) uiRefs.fileInput.click();
      },
      openPanel() {
        setPanelVisible(true);
      },
      closePanel() {
        setPanelVisible(false);
      },
      togglePanel() {
        setPanelVisible(!panelVisible);
      },
      isPanelOpen() {
        return Boolean(panelVisible);
      },
      step
    };
  };
})();
