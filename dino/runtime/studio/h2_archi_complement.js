// Mode "Complément archi" (Librairie > Texture > Complément archi) — H2 Studio uniquement.
// Exploite la modélisation Blender recalée (window.H2ArchiData) sans remplacer ni altérer
// le socle logique des 7 murs plats (colliders, bestioles, raycasts et exports uPack préservés).
(function () {
  const PREFS_KEY = "h2_studio_archi_complement_v1";
  const SOLID_SLOT_ID = "archi_complement_solid";
  const OVERLAY_SLOT_ID = "archi_complement_overlay";

  const DEFAULT_STATE = {
    reliefWalls: false,
    trusses: false,
    bench: false,
    benchMask: false,
    audio: false,
    baes: false,
    style: "decor",       // "decor" | "dark" | "light" | "wire"
    showEdges: false,     // false = sans filaires autour des détails
    opacity: 1.0,
    reliefAccent: 0.50
  };

  let bufVersionCounter = 1;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function decodeBase64Bytes(b64) {
    if (!b64) return new Uint8Array(0);
    if (typeof atob === "function") {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i) & 0xff;
      }
      return out;
    }
    if (typeof Buffer !== "undefined") {
      const buf = Buffer.from(b64, "base64");
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    return new Uint8Array(0);
  }

  function decodeInt16(b64) {
    const bytes = decodeBase64Bytes(b64);
    const len = bytes.byteLength >> 1;
    const out = new Int16Array(len);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < len; i++) {
      out[i] = dv.getInt16(i * 2, true);
    }
    return out;
  }

  function decodeUint16(b64) {
    const bytes = decodeBase64Bytes(b64);
    const len = bytes.byteLength >> 1;
    const out = new Uint16Array(len);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < len; i++) {
      out[i] = dv.getUint16(i * 2, true);
    }
    return out;
  }

  let cachedDecoded = null;
  let cachedBenchMask = null;

  function getBenchMaskGroup() {
    if (cachedBenchMask) return cachedBenchMask;
    // 3 quads de cache noir mat pour le banc :
    // 1. Cache sol (bouche l'espace non projeté entre fin de SOL Z=1.056 et BACK Z=1.312)
    // 2. Cache dossiers principal contre BACK (X=-0.892..+1.200, Y=0..0.276, Z=1.3095)
    // 3. Cache marche/retour bas côté JAR (X=-1.045..-0.892, Y=0..0.196, Z=1.3095)
    const verts = new Float32Array([
      // Quad 1 : Sol (0..3)
      -1.200, 0.0015, 1.051,
       1.200, 0.0015, 1.051,
       1.200, 0.0015, 1.312,
      -1.200, 0.0015, 1.312,
      // Quad 2 : Dossiers principal (4..7)
      -0.892, 0.000, 1.3095,
       1.200, 0.000, 1.3095,
       1.200, 0.276, 1.3095,
      -0.892, 0.276, 1.3095,
      // Quad 3 : Retour bas côté JAR (8..11)
      -1.045, 0.000, 1.3095,
      -0.892, 0.000, 1.3095,
      -0.892, 0.196, 1.3095,
      -1.045, 0.196, 1.3095
    ]);
    const tris = new Uint16Array([
      0, 1, 2,  0, 2, 3,
      4, 5, 6,  4, 6, 7,
      8, 9, 10, 8, 10, 11
    ]);
    const normals = new Float32Array([
      0, 1, 0,  0, 1, 0,
      0, 0, -1, 0, 0, -1,
      0, 0, -1, 0, 0, -1
    ]);
    const edges = new Uint16Array([
      0, 1, 1, 2, 2, 3, 3, 0,
      4, 5, 5, 6, 6, 7, 7, 4,
      8, 9, 9, 10, 10, 11, 11, 8
    ]);
    cachedBenchMask = {
      verts,
      tris,
      triCount: 6,
      normals,
      edges,
      edgeCount: 12
    };
    return cachedBenchMask;
  }

  function getDecodedArchiData() {
    if (cachedDecoded) return cachedDecoded;
    const raw = (typeof window !== "undefined" && window.H2ArchiData) ? window.H2ArchiData : null;
    if (!raw || !raw.vertsB64 || !Array.isArray(raw.reliefWalls)) return null;

    const invPos = 1.0 / (Number(raw.posQuant) || 10000.0);
    const vI16 = decodeInt16(raw.vertsB64);
    const verts = new Float32Array(vI16.length);
    for (let i = 0; i < vI16.length; i++) {
      verts[i] = vI16[i] * invPos;
    }

    const uvU16 = decodeUint16(raw.uvsB64);
    const uvs = new Float32Array(uvU16.length);
    for (let i = 0; i < uvU16.length; i++) {
      uvs[i] = uvU16[i] / 65535.0;
    }

    const reliefWalls = raw.reliefWalls.map((rw, idx) => {
      const vIdx = decodeUint16(rw.vIdxB64);
      const tIdx = decodeUint16(rw.uvIdxB64);
      const vCount = vIdx.length;
      const posArr = new Float32Array(vCount * 3);
      const uvArr = new Float32Array(vCount * 2);
      for (let k = 0; k < vCount; k++) {
        const vi3 = vIdx[k] * 3;
        const ti2 = tIdx[k] * 2;
        const o3 = k * 3;
        const o2 = k * 2;
        posArr[o3] = verts[vi3];
        posArr[o3 + 1] = verts[vi3 + 1];
        posArr[o3 + 2] = verts[vi3 + 2];
        uvArr[o2] = uvs[ti2];
        uvArr[o2 + 1] = uvs[ti2 + 1];
      }
      return {
        index: idx,
        name: rw.name,
        isRoof: Boolean(rw.isRoof),
        positions: posArr,
        uvs: uvArr,
        vertexCount: vCount
      };
    });

    function decodeGroup(g) {
      if (!g) return { tris: new Uint16Array(0), normals: new Float32Array(0), edges: new Uint16Array(0) };
      const tris = decodeUint16(g.trisB64);
      const triCount = (tris.length / 3) | 0;
      const normals = new Float32Array(triCount * 3);
      for (let t = 0; t < triCount; t++) {
        const i0 = tris[t * 3] * 3;
        const i1 = tris[t * 3 + 1] * 3;
        const i2 = tris[t * 3 + 2] * 3;
        const ux = verts[i1] - verts[i0];
        const uy = verts[i1 + 1] - verts[i0 + 1];
        const uz = verts[i1 + 2] - verts[i0 + 2];
        const vx = verts[i2] - verts[i0];
        const vy = verts[i2 + 1] - verts[i0 + 1];
        const vz = verts[i2 + 2] - verts[i0 + 2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const ln = Math.hypot(nx, ny, nz) || 1.0;
        normals[t * 3] = nx / ln;
        normals[t * 3 + 1] = ny / ln;
        normals[t * 3 + 2] = nz / ln;
      }
      const edges = decodeUint16(g.edgesB64);
      return { tris, triCount, normals, edges, edgeCount: (edges.length / 2) | 0 };
    }

    cachedDecoded = {
      verts,
      reliefWalls,
      reliefAccent: decodeGroup(raw.reliefAccent),
      openings: decodeGroup(raw.openings),
      trusses: decodeGroup(raw.trusses),
      bench: decodeGroup(raw.bench),
      audio: decodeGroup(raw.audio),
      baes: decodeGroup(raw.baes)
    };
    return cachedDecoded;
  }

  function computeDirectionalShade(nx, ny, nz) {
    // Éclairage studio doux directionnel (zénithal + léger key latéral) pour bien détacher les faces 3D
    const key = nx * 0.36 + ny * 0.78 + nz * 0.28;
    const fill = -nx * 0.25 - nz * 0.35;
    return clamp(0.52 + 0.36 * key + 0.12 * Math.max(0, fill), 0.14, 1.0);
  }

  const DEFAULT_DECOR_ZONES = {
    topCour: [94, 114, 104],
    topJar: [86, 108, 98],
    front: [84, 102, 94],
    back: [76, 90, 84],
    cour: [88, 104, 92],
    jar: [78, 96, 90],
    sol: [64, 76, 68],
    ambient: [82, 98, 90],
    highlight: [196, 214, 198],
    shadow: [24, 32, 30]
  };

  function sampleRegionRgb(pxData, w, h, x0, x1, y0, y1, fallback) {
    if (!pxData || w <= 0 || h <= 0) return fallback.slice(0, 3);
    const ix0 = clamp(Math.floor(x0 * w), 0, w - 1);
    const ix1 = clamp(Math.ceil(x1 * w), ix0 + 1, w);
    const iy0 = clamp(Math.floor(y0 * h), 0, h - 1);
    const iy1 = clamp(Math.ceil(y1 * h), iy0 + 1, h);
    let sr = 0, sg = 0, sb = 0, sw = 0;
    for (let y = iy0; y < iy1; y++) {
      for (let x = ix0; x < ix1; x++) {
        const idx = (y * w + x) * 4;
        const a = pxData[idx + 3] / 255.0;
        if (a <= 0.05) continue;
        const r = pxData[idx];
        const g = pxData[idx + 1];
        const b = pxData[idx + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 4 ? (maxC - minC) / maxC : 0;
        // Favoriser légèrement les teintes colorées de l'image plutôt que les pixels brûlés/noirs purs
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const midWeight = 1.0 - Math.abs(lum - 128.0) / 170.0;
        const wgt = a * (0.55 + 0.65 * sat + 0.35 * Math.max(0.1, midWeight));
        sr += r * wgt;
        sg += g * wgt;
        sb += b * wgt;
        sw += wgt;
      }
    }
    if (sw <= 1e-4) return fallback.slice(0, 3);
    return [
      clamp(Math.round(sr / sw), 0, 255),
      clamp(Math.round(sg / sw), 0, 255),
      clamp(Math.round(sb / sw), 0, 255)
    ];
  }

  function harmonizeMaterialTone(zoneRgb, ambRgb, minLum, maxLum, satScale, mulScale) {
    let r = (zoneRgb[0] * 0.72 + ambRgb[0] * 0.28) * mulScale;
    let g = (zoneRgb[1] * 0.72 + ambRgb[1] * 0.28) * mulScale;
    let b = (zoneRgb[2] * 0.72 + ambRgb[2] * 0.28) * mulScale;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = lum + (r - lum) * satScale;
    g = lum + (g - lum) * satScale;
    b = lum + (b - lum) * satScale;
    const curLum = Math.max(1.0, 0.299 * r + 0.587 * g + 0.114 * b);
    const targetLum = clamp(curLum, minLum, maxLum);
    const ratio = targetLum / curLum;
    return [
      clamp(Math.round(r * ratio), 6, 245),
      clamp(Math.round(g * ratio), 6, 245),
      clamp(Math.round(b * ratio), 6, 245)
    ];
  }

  function extractDecorZonesFromSources(skyImg, wallSources) {
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return Object.assign({}, DEFAULT_DECOR_ZONES);
    }
    try {
      const c = document.createElement("canvas");
      const ctx = c && typeof c.getContext === "function" ? c.getContext("2d", { willReadFrequently: true }) : null;
      if (!ctx) return Object.assign({}, DEFAULT_DECOR_ZONES);

      // Priorité 1 : textures des 7 murs si disponibles (correspondance spatiale exacte salle H2)
      if (Array.isArray(wallSources) && wallSources.length >= 5) {
        c.width = 16;
        c.height = 16;
        const sampled = [];
        let validWalls = 0;
        for (let i = 0; i < 7; i++) {
          const src = wallSources[i];
          const sw = src && (Number(src.videoWidth) || Number(src.naturalWidth) || Number(src.width) || 0);
          const sh = src && (Number(src.videoHeight) || Number(src.naturalHeight) || Number(src.height) || 0);
          if (src && sw > 1 && sh > 1) {
            ctx.clearRect(0, 0, 16, 16);
            ctx.drawImage(src, 0, 0, 16, 16);
            const imgD = ctx.getImageData(0, 0, 16, 16);
            sampled[i] = sampleRegionRgb(imgD && imgD.data, 16, 16, 0, 1, 0, 1, DEFAULT_DECOR_ZONES.ambient);
            validWalls++;
          } else {
            sampled[i] = null;
          }
        }
        if (validWalls >= 4) {
          const amb = [0, 0, 0];
          let cnt = 0;
          for (let i = 0; i < 7; i++) {
            if (sampled[i]) {
              amb[0] += sampled[i][0];
              amb[1] += sampled[i][1];
              amb[2] += sampled[i][2];
              cnt++;
            }
          }
          amb[0] = Math.round(amb[0] / cnt);
          amb[1] = Math.round(amb[1] / cnt);
          amb[2] = Math.round(amb[2] / cnt);
          const front = sampled[0] || amb;
          const back = sampled[1] || amb;
          const cour = sampled[2] || amb;
          const jar = sampled[3] || amb;
          const sol = sampled[4] || back;
          const topCour = sampled[5] || cour;
          const topJar = sampled[6] || jar;
          return {
            topCour,
            topJar,
            front,
            back: [
              Math.round(back[0] * 0.58 + sol[0] * 0.42),
              Math.round(back[1] * 0.58 + sol[1] * 0.42),
              Math.round(back[2] * 0.58 + sol[2] * 0.42)
            ],
            cour,
            jar,
            sol,
            ambient: amb,
            highlight: harmonizeMaterialTone(topCour, amb, 168, 232, 0.85, 1.45),
            shadow: harmonizeMaterialTone(sol, amb, 12, 42, 0.80, 0.28)
          };
        }
      }

      // Priorité 2 : image SkySphere 360° équirectangulaire
      const iw = skyImg && (Number(skyImg.videoWidth) || Number(skyImg.naturalWidth) || Number(skyImg.width) || 0);
      const ih = skyImg && (Number(skyImg.videoHeight) || Number(skyImg.naturalHeight) || Number(skyImg.height) || 0);
      if (skyImg && iw > 1 && ih > 1) {
        const W = 32, H = 16;
        c.width = W;
        c.height = H;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(skyImg, 0, 0, W, H);
        const imgD = ctx.getImageData(0, 0, W, H);
        const px = imgD && imgD.data;
        if (px) {
          const amb = sampleRegionRgb(px, W, H, 0.0, 1.0, 0.12, 0.88, DEFAULT_DECOR_ZONES.ambient);
          const topJar = sampleRegionRgb(px, W, H, 0.05, 0.48, 0.08, 0.34, amb);
          const topCour = sampleRegionRgb(px, W, H, 0.52, 0.95, 0.08, 0.34, amb);
          const front = sampleRegionRgb(px, W, H, 0.35, 0.65, 0.34, 0.68, amb);
          const cour = sampleRegionRgb(px, W, H, 0.65, 0.92, 0.34, 0.68, amb);
          const jar = sampleRegionRgb(px, W, H, 0.08, 0.35, 0.34, 0.68, amb);
          const backL = sampleRegionRgb(px, W, H, 0.0, 0.12, 0.38, 0.75, amb);
          const backR = sampleRegionRgb(px, W, H, 0.88, 1.0, 0.38, 0.75, amb);
          const sol = sampleRegionRgb(px, W, H, 0.15, 0.85, 0.68, 0.94, amb);
          const back = [
            Math.round((backL[0] + backR[0]) * 0.32 + sol[0] * 0.36),
            Math.round((backL[1] + backR[1]) * 0.32 + sol[1] * 0.36),
            Math.round((backL[2] + backR[2]) * 0.32 + sol[2] * 0.36)
          ];
          return {
            topCour,
            topJar,
            front,
            back,
            cour,
            jar,
            sol,
            ambient: amb,
            highlight: harmonizeMaterialTone(topCour, amb, 168, 232, 0.85, 1.45),
            shadow: harmonizeMaterialTone(sol, amb, 12, 42, 0.80, 0.28)
          };
        }
      }
    } catch (_) {}
    return Object.assign({}, DEFAULT_DECOR_ZONES);
  }

  function classifySpatialZone(cx, cy, cz) {
    // 0: Toit Cour, 1: Toit Jar, 2: Front, 3: Back/Banc, 4: Cour, 5: Jar/Alcôves
    if (cy > 0.80) return cx >= 0.0 ? 0 : 1;
    if (cz > 0.42) return 3;
    if (cz < -0.42) return 2;
    return cx >= 0.0 ? 4 : 5;
  }

  function createDecorHarmonizedPaletteCanvas(zones) {
    const z = zones || DEFAULT_DECOR_ZONES;
    const totalRows = 24; // 6 zones spatiales * 4 familles matières
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return { width: 64, height: totalRows, _h2Version: bufVersionCounter++ };
    }
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = totalRows;
    const ctx = c && typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!ctx) {
      c._h2Version = bufVersionCounter++;
      return c;
    }
    const zoneColors = [z.topCour, z.topJar, z.front, z.back, z.cour, z.jar];
    const amb = z.ambient || DEFAULT_DECOR_ZONES.ambient;
    const shCol = z.shadow || DEFAULT_DECOR_ZONES.shadow;
    const hiCol = z.highlight || DEFAULT_DECOR_ZONES.highlight;

    const imgData = ctx.createImageData(64, totalRows);
    if (!imgData || !imgData.data) {
      c._h2Version = bufVersionCounter++;
      return c;
    }
    const data = imgData.data;
    for (let zi = 0; zi < 6; zi++) {
      const zc = zoneColors[zi] || amb;
      // 4 rôles harmonisés avec la zone locale du décor :
      // 0 = structure (charpente / banc), 1 = son (enceintes/subs), 2 = ouvertures / cache-banc, 3 = accent doux BAES
      const roleBases = [
        harmonizeMaterialTone(zc, amb, 44, 152, 0.92, 0.78),
        harmonizeMaterialTone(zc, amb, 26, 92, 0.82, 0.50),
        harmonizeMaterialTone(zc, shCol, 12, 38, 0.75, 0.26),
        harmonizeMaterialTone(hiCol, zc, 120, 225, 1.05, 1.15)
      ];
      for (let role = 0; role < 4; role++) {
        const base = roleBases[role];
        const row = zi * 4 + role;
        for (let x = 0; x < 64; x++) {
          const t = x / 63.0;
          let r, g, b;
          if (role === 3) {
            const lum = 0.76 + 0.30 * t;
            r = base[0] * lum;
            g = base[1] * lum;
            b = base[2] * lum;
          } else if (role === 2) {
            const lum = 0.48 + 0.62 * t;
            r = base[0] * lum + shCol[0] * (1.0 - t) * 0.22;
            g = base[1] * lum + shCol[1] * (1.0 - t) * 0.22;
            b = base[2] * lum + shCol[2] * (1.0 - t) * 0.22;
          } else {
            // Dégradé 3D sculptural : ombre teintée par l'ambiance basse du décor -> lumière teintée par le décor haut
            const lum = 0.40 + 0.84 * t;
            const hiMix = Math.max(0.0, (t - 0.62) / 0.38) * 0.18;
            const shMix = Math.max(0.0, (0.42 - t) / 0.42) * 0.24;
            r = base[0] * lum * (1.0 - hiMix - shMix) + hiCol[0] * hiMix + shCol[0] * shMix;
            g = base[1] * lum * (1.0 - hiMix - shMix) + hiCol[1] * hiMix + shCol[1] * shMix;
            b = base[2] * lum * (1.0 - hiMix - shMix) + hiCol[2] * hiMix + shCol[2] * shMix;
          }
          const idx = (row * 64 + x) * 4;
          data[idx] = clamp(Math.round(r), 0, 255);
          data[idx + 1] = clamp(Math.round(g), 0, 255);
          data[idx + 2] = clamp(Math.round(b), 0, 255);
          data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    c._h2Version = bufVersionCounter++;
    return c;
  }

  function createPaletteCanvas(styleMode) {
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return { width: 64, height: 4, _h2Version: bufVersionCounter++ };
    }
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 4;
    const ctx = c && typeof c.getContext === "function" ? c.getContext("2d") : null;
    if (!ctx) {
      c._h2Version = bufVersionCounter++;
      return c;
    }

    const isLight = styleMode === "light";
    // 4 lignes matières : 0 = structure (fermes/banc), 1 = son (enceintes/subs), 2 = portes/trémies noires, 3 = BAES vert
    const rows = isLight
      ? [
          [168, 182, 202], // structure claire studio
          [92, 104, 122],  // enceintes gris ardoise
          [34, 40, 52],    // ouvertures sombres
          [28, 245, 110]   // BAES vert lumineux
        ]
      : [
          [42, 48, 60],    // structure salle sombre (gris anthracite)
          [22, 25, 32],    // enceintes noires
          [9, 11, 16],     // portes / trémies noir profond
          [24, 242, 106]   // BAES vert secours
        ];

    const imgData = ctx.createImageData(64, 4);
    if (!imgData || !imgData.data) {
      c._h2Version = bufVersionCounter++;
      return c;
    }
    const data = imgData.data;
    for (let r = 0; r < 4; r++) {
      const base = rows[r];
      for (let x = 0; x < 64; x++) {
        const t = x / 63.0;
        const lum = r === 3 ? (0.78 + 0.28 * t) : (0.35 + 0.90 * t);
        const idx = (r * 64 + x) * 4;
        data[idx] = clamp(Math.round(base[0] * lum), 0, 255);
        data[idx + 1] = clamp(Math.round(base[1] * lum), 0, 255);
        data[idx + 2] = clamp(Math.round(base[2] * lum), 0, 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    c._h2Version = bufVersionCounter++;
    return c;
  }

  function countEdgeRibbonVerts(edgeCount) {
    // 2 rubans croisés orthogonaux par segment = 4 triangles = 12 sommets
    return edgeCount * 12;
  }

  function appendEdgeRibbons(verts, edges, halfWidth, biasToOrigin, r, g, b, a, outPos, outCol, cursor) {
    if (!edges || edges.length < 2 || a <= 0.002) return cursor;
    const segCount = (edges.length / 2) | 0;
    for (let s = 0; s < segCount; s++) {
      const i0 = edges[s * 2] * 3;
      const i1 = edges[s * 2 + 1] * 3;
      let ax = verts[i0], ay = verts[i0 + 1], az = verts[i0 + 2];
      let bx = verts[i1], by = verts[i1 + 1], bz = verts[i1 + 2];

      if (biasToOrigin > 0) {
        // Léger biais vers le centre salle (0, 0.6, 0) pour éviter tout Z-fighting avec les faces pleines
        const adx = -ax, ady = 0.6 - ay, adz = -az;
        const al = Math.hypot(adx, ady, adz) || 1.0;
        ax += (adx / al) * biasToOrigin;
        ay += (ady / al) * biasToOrigin;
        az += (adz / al) * biasToOrigin;

        const bdx = -bx, bdy = 0.6 - by, bdz = -bz;
        const bl = Math.hypot(bdx, bdy, bdz) || 1.0;
        bx += (bdx / bl) * biasToOrigin;
        by += (bdy / bl) * biasToOrigin;
        bz += (bdz / bl) * biasToOrigin;
      }

      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) continue;
      const tx = dx / len, ty = dy / len, tz = dz / len;

      // Deux axes perpendiculaires à la tangente du segment
      let rx = 0, ry = 1, rz = 0;
      if (Math.abs(ty) > 0.85) {
        rx = 1; ry = 0; rz = 0;
      }
      let u1x = ty * rz - tz * ry;
      let u1y = tz * rx - tx * rz;
      let u1z = tx * ry - ty * rx;
      const l1 = Math.hypot(u1x, u1y, u1z) || 1.0;
      u1x = (u1x / l1) * halfWidth;
      u1y = (u1y / l1) * halfWidth;
      u1z = (u1z / l1) * halfWidth;

      let u2x = ty * u1z - tz * u1y;
      let u2y = tz * u1x - tx * u1z;
      let u2z = tx * u1y - ty * u1x;
      const l2 = Math.hypot(u2x, u2y, u2z) || 1.0;
      u2x = (u2x / l2) * halfWidth;
      u2y = (u2y / l2) * halfWidth;
      u2z = (u2z / l2) * halfWidth;

      const axes = [
        [u1x, u1y, u1z],
        [u2x, u2y, u2z]
      ];
      for (let q = 0; q < 2; q++) {
        const ox = axes[q][0], oy = axes[q][1], oz = axes[q][2];
        const p0x = ax - ox, p0y = ay - oy, p0z = az - oz;
        const p1x = ax + ox, p1y = ay + oy, p1z = az + oz;
        const p2x = bx + ox, p2y = by + oy, p2z = bz + oz;
        const p3x = bx - ox, p3y = by - oy, p3z = bz - oz;

        const quadVerts = [
          p0x, p0y, p0z,
          p1x, p1y, p1z,
          p2x, p2y, p2z,
          p0x, p0y, p0z,
          p2x, p2y, p2z,
          p3x, p3y, p3z
        ];
        for (let v = 0; v < 6; v++) {
          const po = cursor * 3;
          const co = cursor * 4;
          outPos[po] = quadVerts[v * 3];
          outPos[po + 1] = quadVerts[v * 3 + 1];
          outPos[po + 2] = quadVerts[v * 3 + 2];
          outCol[co] = r;
          outCol[co + 1] = g;
          outCol[co + 2] = b;
          outCol[co + 3] = a;
          cursor++;
        }
      }
    }
    return cursor;
  }

  window.initH2ArchiComplement = function initH2ArchiComplement(deps) {
    const renderer = deps && deps.renderer;
    const walls = deps && deps.walls;
    const config = deps && deps.config;
    const isUserMode = Boolean(deps && deps.userMode);
    const getDecorImage = deps && typeof deps.getDecorImage === "function" ? deps.getDecorImage : null;
    const getDecorWalls = deps && typeof deps.getDecorWalls === "function" ? deps.getDecorWalls : null;
    const showToast = deps && deps.showToast;
    const onStateChange = deps && deps.onStateChange;

    const state = Object.assign({}, DEFAULT_STATE);
    function applyRawPatchToState(src) {
      if (!src || typeof src !== "object") return;
      if (typeof src.reliefWalls === "boolean") state.reliefWalls = src.reliefWalls;
      if (typeof src.trusses === "boolean") state.trusses = src.trusses;
      if (typeof src.bench === "boolean") state.bench = src.bench;
      if (typeof src.benchMask === "boolean") state.benchMask = src.benchMask;
      if (typeof src.audio === "boolean") state.audio = src.audio;
      if (typeof src.baes === "boolean") state.baes = src.baes;
      if (src.style === "decor" || src.style === "dark" || src.style === "light" || src.style === "wire") {
        state.style = src.style;
      }
      if (typeof src.showEdges === "boolean") {
        state.showEdges = src.showEdges;
      } else if (src.style === "decor") {
        state.showEdges = false;
      } else if (src.style === "dark" || src.style === "light") {
        if (src.showEdges === undefined && !("showEdges" in src)) {
          // Préserver le comportement sans filaire si explicitement désactivé, sinon contours discrets sur dark/light
        }
      }
      if (Number.isFinite(Number(src.opacity))) {
        state.opacity = clamp(Number(src.opacity), 0.1, 1.0);
      }
      if (Number.isFinite(Number(src.reliefAccent))) {
        state.reliefAccent = clamp(Number(src.reliefAccent), 0.0, 1.0);
      }
    }

    const cfgArchi = (config && config.room && config.room.archiComplement && typeof config.room.archiComplement === "object")
      ? config.room.archiComplement
      : null;

    if (!isUserMode) {
      try {
        if (typeof localStorage !== "undefined") {
          const raw = localStorage.getItem(PREFS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            applyRawPatchToState(parsed);
          }
        }
      } catch (_) {}
    }
    if (cfgArchi) {
      applyRawPatchToState(cfgArchi);
    }

    let paletteDark = null;
    let paletteLight = null;
    let paletteDecor = null;
    let decorZones = null;
    let explicitSkySource = null;
    let explicitWallSources = null;
    let reliefAppliedOnGpu = false;
    let suspendedForExport = false;
    let cachedColliderKey = "";
    let cachedColliderData = null;
    let colliderVersion = 1;

    const elSubAcc = typeof document !== "undefined" ? document.getElementById("lib-acc-sub-archi") : null;
    const elReliefWalls = typeof document !== "undefined" ? document.getElementById("archi-relief-walls") : null;
    const elTrusses = typeof document !== "undefined" ? document.getElementById("archi-trusses") : null;
    const elBench = typeof document !== "undefined" ? document.getElementById("archi-bench") : null;
    const elBenchMask = typeof document !== "undefined" ? document.getElementById("archi-bench-mask") : null;
    const elAudio = typeof document !== "undefined" ? document.getElementById("archi-audio") : null;
    const elBaes = typeof document !== "undefined" ? document.getElementById("archi-baes") : null;
    const elStyle = typeof document !== "undefined" ? document.getElementById("archi-style") : null;
    const elShowEdges = typeof document !== "undefined" ? document.getElementById("archi-show-edges") : null;
    const elOpacity = typeof document !== "undefined" ? document.getElementById("archi-opacity") : null;
    const elOpacityVal = typeof document !== "undefined" ? document.getElementById("archi-opacity-val") : null;
    const elAccent = typeof document !== "undefined" ? document.getElementById("archi-relief-accent") : null;
    const elAccentVal = typeof document !== "undefined" ? document.getElementById("archi-relief-accent-val") : null;
    const elAllOnBtn = typeof document !== "undefined" ? document.getElementById("archi-all-on-btn") : null;
    const elAllOffBtn = typeof document !== "undefined" ? document.getElementById("archi-all-off-btn") : null;

    function ensureDecorPalette(forceRebuild) {
      if (!forceRebuild && paletteDecor && decorZones) return decorZones;
      const skySrc = explicitSkySource || (getDecorImage ? getDecorImage() : null);
      const wallSrc = explicitWallSources || (getDecorWalls ? getDecorWalls() : null);
      decorZones = extractDecorZonesFromSources(skySrc, wallSrc);
      paletteDecor = createDecorHarmonizedPaletteCanvas(decorZones);
      return decorZones;
    }

    function savePrefs() {
      if (isUserMode) return;
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(PREFS_KEY, JSON.stringify(state));
        }
      } catch (_) {}
    }

    function isAnyActive() {
      return Boolean(state.reliefWalls || state.trusses || state.bench || state.benchMask || state.audio || state.baes);
    }

    function getColliderData() {
      if (!isAnyActive()) return null;
      const data = getDecodedArchiData();
      if (!data) return null;
      const key =
        (state.reliefWalls ? "1" : "0") +
        (state.trusses ? "1" : "0") +
        (state.bench ? "1" : "0") +
        (state.benchMask ? "1" : "0") +
        (state.audio ? "1" : "0") +
        (state.baes ? "1" : "0");
      if (cachedColliderData && cachedColliderKey === key) {
        return cachedColliderData;
      }

      let totalFloats = 0;
      const indexedSources = [];
      if (state.reliefWalls && Array.isArray(data.reliefWalls)) {
        for (let i = 0; i < data.reliefWalls.length; i++) {
          const rw = data.reliefWalls[i];
          if (rw && rw.positions && rw.positions.length >= 9) {
            totalFloats += Math.floor(rw.positions.length / 9) * 9;
          }
        }
        if (data.openings && data.openings.triCount > 0) {
          indexedSources.push({ group: data.openings, verts: data.verts });
          totalFloats += data.openings.triCount * 9;
        }
      }
      if (state.trusses && data.trusses && data.trusses.triCount > 0) {
        indexedSources.push({ group: data.trusses, verts: data.verts });
        totalFloats += data.trusses.triCount * 9;
      }
      if (state.bench && data.bench && data.bench.triCount > 0) {
        indexedSources.push({ group: data.bench, verts: data.verts });
        totalFloats += data.bench.triCount * 9;
      }
      if (state.benchMask) {
        const bm = getBenchMaskGroup();
        if (bm && bm.triCount > 0) {
          indexedSources.push({ group: bm, verts: bm.verts });
          totalFloats += bm.triCount * 9;
        }
      }
      if (state.audio && data.audio && data.audio.triCount > 0) {
        indexedSources.push({ group: data.audio, verts: data.verts });
        totalFloats += data.audio.triCount * 9;
      }
      if (state.baes && data.baes && data.baes.triCount > 0) {
        indexedSources.push({ group: data.baes, verts: data.verts });
        totalFloats += data.baes.triCount * 9;
      }
      if (totalFloats < 9) {
        cachedColliderKey = key;
        cachedColliderData = null;
        return null;
      }

      const rawPositions = new Float32Array(totalFloats);
      let cursor = 0;
      if (state.reliefWalls && Array.isArray(data.reliefWalls)) {
        for (let i = 0; i < data.reliefWalls.length; i++) {
          const rw = data.reliefWalls[i];
          if (!rw || !rw.positions || rw.positions.length < 9) continue;
          const validLen = Math.floor(rw.positions.length / 9) * 9;
          rawPositions.set(validLen === rw.positions.length ? rw.positions : rw.positions.subarray(0, validLen), cursor);
          cursor += validLen;
        }
      }
      for (let s = 0; s < indexedSources.length; s++) {
        const src = indexedSources[s];
        const tris = src.group.tris;
        const verts = src.verts;
        const tCount = src.group.triCount;
        for (let t = 0; t < tCount; t++) {
          const i0 = tris[t * 3] * 3;
          const i1 = tris[t * 3 + 1] * 3;
          const i2 = tris[t * 3 + 2] * 3;
          rawPositions[cursor++] = verts[i0];
          rawPositions[cursor++] = verts[i0 + 1];
          rawPositions[cursor++] = verts[i0 + 2];
          rawPositions[cursor++] = verts[i1];
          rawPositions[cursor++] = verts[i1 + 1];
          rawPositions[cursor++] = verts[i1 + 2];
          rawPositions[cursor++] = verts[i2];
          rawPositions[cursor++] = verts[i2 + 1];
          rawPositions[cursor++] = verts[i2 + 2];
        }
      }

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < rawPositions.length; i += 3) {
        const x = rawPositions[i];
        const y = rawPositions[i + 1];
        const z = rawPositions[i + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }

      colliderVersion += 1;
      cachedColliderKey = key;
      cachedColliderData = {
        id: "archi_complement",
        version: colliderVersion,
        replacesWalls: Boolean(state.reliefWalls),
        rawPositions,
        triangleCount: Math.floor(rawPositions.length / 9),
        bounds: {
          minX, maxX, minY, maxY, minZ, maxZ,
          centerX: (minX + maxX) * 0.5,
          centerY: (minY + maxY) * 0.5,
          centerZ: (minZ + maxZ) * 0.5
        },
        transforms: [{ pos: [0, 0, 0], scale: 1.0, offset: [0, 0, 0], rotX: 0, rotY: 0, rotZ: 0 }]
      };
      return cachedColliderData;
    }

    function clearSolidSlot() {
      if (!renderer) return;
      if (typeof renderer.setSolidMesh === "function") {
        renderer.setSolidMesh(SOLID_SLOT_ID, null, null, 0, null, 0);
      }
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(SOLID_SLOT_ID);
      }
    }

    function clearOverlaySlot() {
      if (!renderer) return;
      if (typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(OVERLAY_SLOT_ID, null, null, 0, "scene");
      }
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(OVERLAY_SLOT_ID);
      }
    }

    function buildReliefWallDescriptors(data) {
      return data.reliefWalls.map((rw, idx) => {
        const baseWall = (Array.isArray(walls) && walls[idx]) ? walls[idx] : {};
        return {
          index: idx,
          name: rw.name,
          isRoof: rw.isRoof,
          quadPoints: baseWall.quadPoints,
          normal: baseWall.normal,
          positions: rw.positions,
          uvs: rw.uvs,
          vertexCount: rw.vertexCount
        };
      });
    }

    function applyToRenderer() {
      if (!renderer || suspendedForExport) return;
      const data = getDecodedArchiData();
      if (!data) return;

      // 1. Bascule GPU entre les 7 murs plats (walls intact !) et les 7 murs reliefs (BASE_HYBRIDE)
      if (typeof renderer.updateWallGeometry === "function" && Array.isArray(walls) && walls.length === 7) {
        if (state.reliefWalls) {
          renderer.updateWallGeometry(buildReliefWallDescriptors(data));
          reliefAppliedOnGpu = true;
        } else if (reliefAppliedOnGpu) {
          renderer.updateWallGeometry(walls);
          reliefAppliedOnGpu = false;
        }
      }

      if (!isAnyActive()) {
        clearSolidSlot();
        clearOverlaySlot();
        return;
      }

      const style = state.style;
      const alpha = clamp(Number(state.opacity) || 1.0, 0.1, 1.0);
      const accent = clamp(Number(state.reliefAccent) ?? 0.50, 0.0, 1.0);
      const isWire = style === "wire";
      const isLight = style === "light";
      const isDecor = style === "decor";
      const drawWireEdges = isWire || Boolean(state.showEdges);
      const useOpaqueSolid = !isWire && alpha >= 0.985;
      const activeZones = isDecor ? ensureDecorPalette(false) : null;
      const ambNorm = activeZones
        ? [activeZones.ambient[0] / 255.0, activeZones.ambient[1] / 255.0, activeZones.ambient[2] / 255.0]
        : [0.32, 0.38, 0.35];
      const shNorm = activeZones
        ? [activeZones.shadow[0] / 255.0, activeZones.shadow[1] / 255.0, activeZones.shadow[2] / 255.0]
        : [0.06, 0.08, 0.09];
      const hiNorm = activeZones
        ? [activeZones.highlight[0] / 255.0, activeZones.highlight[1] / 255.0, activeZones.highlight[2] / 255.0]
        : [0.78, 0.85, 0.80];

      // Liste des groupes de volumes 3D actifs : [groupData, rowIdx, rgbBase, edgeRgb]
      const activeVolumeGroups = [];
      if (state.reliefWalls) {
        activeVolumeGroups.push({
          group: data.openings,
          rowIdx: 2,
          rgb: isDecor ? shNorm : (isLight ? [0.14, 0.16, 0.21] : [0.04, 0.05, 0.07]),
          edgeRgb: isWire ? [0.34, 0.85, 1.0] : (isDecor ? ambNorm : (isLight ? [0.42, 0.50, 0.62] : [0.22, 0.30, 0.42]))
        });
      }
      if (state.trusses) {
        const trRgb = activeZones
          ? harmonizeMaterialTone(activeZones.topCour, activeZones.ambient, 44, 152, 0.92, 0.78).map((v) => v / 255.0)
          : (isLight ? [0.66, 0.72, 0.80] : [0.17, 0.20, 0.26]);
        activeVolumeGroups.push({
          group: data.trusses,
          rowIdx: 0,
          rgb: trRgb,
          edgeRgb: isWire ? [0.42, 0.88, 1.0] : (isDecor ? hiNorm : (isLight ? [0.85, 0.91, 0.98] : [0.36, 0.44, 0.56]))
        });
      }
      if (state.bench) {
        const bnRgb = activeZones
          ? harmonizeMaterialTone(activeZones.back, activeZones.ambient, 44, 148, 0.92, 0.76).map((v) => v / 255.0)
          : (isLight ? [0.60, 0.66, 0.74] : [0.15, 0.17, 0.22]);
        activeVolumeGroups.push({
          group: data.bench,
          rowIdx: 0,
          rgb: bnRgb,
          edgeRgb: isWire ? [0.42, 0.88, 1.0] : (isDecor ? hiNorm : (isLight ? [0.82, 0.88, 0.96] : [0.34, 0.42, 0.54]))
        });
      }
      if (state.benchMask) {
        const bm = getBenchMaskGroup();
        activeVolumeGroups.push({
          group: bm,
          verts: bm.verts,
          rowIdx: 2,
          rgb: isDecor ? shNorm : [0.02, 0.025, 0.035],
          edgeRgb: isWire ? [0.95, 0.76, 0.36] : (isDecor ? ambNorm : [0.14, 0.18, 0.24]),
          matteMask: true
        });
      }
      if (state.audio) {
        const auRgb = activeZones
          ? harmonizeMaterialTone(activeZones.ambient, activeZones.shadow, 26, 92, 0.82, 0.50).map((v) => v / 255.0)
          : (isLight ? [0.36, 0.41, 0.48] : [0.09, 0.10, 0.13]);
        activeVolumeGroups.push({
          group: data.audio,
          rowIdx: 1,
          rgb: auRgb,
          edgeRgb: isWire ? [0.48, 0.76, 1.0] : (isDecor ? ambNorm : (isLight ? [0.62, 0.70, 0.82] : [0.28, 0.36, 0.48]))
        });
      }
      if (state.baes) {
        activeVolumeGroups.push({
          group: data.baes,
          rowIdx: 3,
          rgb: isDecor ? hiNorm : [0.10, 0.95, 0.42],
          edgeRgb: isDecor ? hiNorm : [0.32, 1.0, 0.58],
          emissive: true
        });
      }

      // 2. Passe Solide Z-bufférisée (quand style plein à 100 % d'opacité -> vraie occultation 3D des murs et poutres)
      if (useOpaqueSolid && activeVolumeGroups.length > 0 && typeof renderer.setSolidMesh === "function") {
        let solidVertCount = 0;
        for (let i = 0; i < activeVolumeGroups.length; i++) {
          solidVertCount += activeVolumeGroups[i].group.triCount * 3;
        }
        const sPos = new Float32Array(solidVertCount * 3);
        const sUv = new Float32Array(solidVertCount * 2);
        let sc = 0;
        for (let i = 0; i < activeVolumeGroups.length; i++) {
          const item = activeVolumeGroups[i];
          const verts = item.verts || data.verts;
          const g = item.group;
          const tris = g.tris;
          const norms = g.normals;
          for (let t = 0; t < g.triCount; t++) {
            const i0 = tris[t * 3] * 3;
            const i1 = tris[t * 3 + 1] * 3;
            const i2 = tris[t * 3 + 2] * 3;
            let vRow;
            if (isDecor) {
              const cx = (verts[i0] + verts[i1] + verts[i2]) / 3.0;
              const cy = (verts[i0 + 1] + verts[i1 + 1] + verts[i2 + 1]) / 3.0;
              const cz = (verts[i0 + 2] + verts[i1 + 2] + verts[i2 + 2]) / 3.0;
              const zoneIdx = classifySpatialZone(cx, cy, cz);
              vRow = (zoneIdx * 4 + item.rowIdx + 0.5) / 24.0;
            } else {
              vRow = (item.rowIdx + 0.5) / 4.0;
            }
            const shade = item.emissive
              ? 0.95
              : (item.matteMask ? (isDecor ? 0.22 : 0.08) : computeDirectionalShade(norms[t * 3], norms[t * 3 + 1], norms[t * 3 + 2]));
            const uCol = clamp(shade, 0.02, 0.98);
            const triV = [i0, i1, i2];
            for (let c = 0; c < 3; c++) {
              const vi3 = triV[c];
              const po = sc * 3;
              const uo = sc * 2;
              sPos[po] = verts[vi3];
              sPos[po + 1] = verts[vi3 + 1];
              sPos[po + 2] = verts[vi3 + 2];
              sUv[uo] = uCol;
              sUv[uo + 1] = vRow;
              sc++;
            }
          }
        }
        sPos._h2Version = bufVersionCounter++;
        sUv._h2Version = bufVersionCounter++;
        if (isDecor) {
          ensureDecorPalette(false);
          renderer.setSolidMesh(SOLID_SLOT_ID, sPos, sUv, solidVertCount, paletteDecor, 1.0, null, { cullFace: "none" });
        } else if (isLight) {
          if (!paletteLight) paletteLight = createPaletteCanvas("light");
          renderer.setSolidMesh(SOLID_SLOT_ID, sPos, sUv, solidVertCount, paletteLight, 1.0, null, { cullFace: "none" });
        } else {
          if (!paletteDark) paletteDark = createPaletteCanvas("dark");
          renderer.setSolidMesh(SOLID_SLOT_ID, sPos, sUv, solidVertCount, paletteDark, 1.0, null, { cullFace: "none" });
        }
      } else {
        clearSolidSlot();
      }

      // 3. Passe Overlay Scène (ombrage doux des alcôves reliefs + volumes translucides si opacité < 100 % + arêtes uniquement si filaire activé)
      if (typeof renderer.setDynamicMesh === "function") {
        let dynVerts = 0;
        const needTranslucentFaces = !isWire && !useOpaqueSolid;
        if (needTranslucentFaces) {
          for (let i = 0; i < activeVolumeGroups.length; i++) {
            dynVerts += activeVolumeGroups[i].group.triCount * 3;
          }
        }
        // Ombrage doux des alcôves/rebords (uniquement faces non-coplanaires de BASE_HYBRIDE)
        const drawReliefShade = state.reliefWalls && !isWire && accent > 0.01;
        if (drawReliefShade) {
          dynVerts += data.reliefAccent.triCount * 3;
        }
        // Arêtes des volumes actifs (désactivées par défaut en mode harmonisé sans filaire)
        if (drawWireEdges) {
          for (let i = 0; i < activeVolumeGroups.length; i++) {
            dynVerts += countEdgeRibbonVerts(activeVolumeGroups[i].group.edgeCount);
          }
        }
        // Arêtes de plis des murs reliefs (uniquement si filaires demandés)
        const drawReliefEdges = drawWireEdges && state.reliefWalls && (isWire || accent > 0.01);
        if (drawReliefEdges) {
          dynVerts += countEdgeRibbonVerts(data.reliefAccent.edgeCount);
        }

        if (dynVerts > 0) {
          const dPos = new Float32Array(dynVerts * 3);
          const dCol = new Float32Array(dynVerts * 4);
          let dc = 0;
          const verts = data.verts;

          if (drawReliefShade) {
            const rg = data.reliefAccent;
            const rTris = rg.tris;
            const rNorms = rg.normals;
            const shadeStrength = accent * (isDecor ? 0.36 : 0.42);
            for (let t = 0; t < rg.triCount; t++) {
              const nx = rNorms[t * 3];
              const ny = rNorms[t * 3 + 1];
              const nz = rNorms[t * 3 + 2];
              const lit = computeDirectionalShade(nx, ny, nz);
              // Les intrados/voûtes tournés vers le bas s'assombrissent dans la teinte du décor, les tablettes captent un doux rehaut harmonisé
              const isHighlight = lit > 0.68;
              const colR = isHighlight ? (isDecor ? hiNorm[0] : 0.82) : (isDecor ? shNorm[0] * 0.65 : 0.03);
              const colG = isHighlight ? (isDecor ? hiNorm[1] : 0.92) : (isDecor ? shNorm[1] * 0.65 : 0.05);
              const colB = isHighlight ? (isDecor ? hiNorm[2] : 1.00) : (isDecor ? shNorm[2] * 0.65 : 0.09);
              const faceA = isHighlight
                ? (lit - 0.68) * 0.55 * shadeStrength
                : (0.72 - lit) * 0.95 * shadeStrength;
              const safeA = clamp(faceA, 0.01, 0.52);
              for (let c = 0; c < 3; c++) {
                const vi3 = rTris[t * 3 + c] * 3;
                let px = verts[vi3], py = verts[vi3 + 1], pz = verts[vi3 + 2];
                // Micro-biais de 0.35 mm vers l'intérieur de la salle pour passer devant la texture du mur relief sans Z-fighting
                const dx = -px, dy = 0.6 - py, dz = -pz;
                const dl = Math.hypot(dx, dy, dz) || 1.0;
                px += (dx / dl) * 0.00035;
                py += (dy / dl) * 0.00035;
                pz += (dz / dl) * 0.00035;
                const po = dc * 3;
                const co = dc * 4;
                dPos[po] = px;
                dPos[po + 1] = py;
                dPos[po + 2] = pz;
                dCol[co] = colR;
                dCol[co + 1] = colG;
                dCol[co + 2] = colB;
                dCol[co + 3] = safeA;
                dc++;
              }
            }
          }

          if (needTranslucentFaces) {
            for (let i = 0; i < activeVolumeGroups.length; i++) {
              const item = activeVolumeGroups[i];
              const gVerts = item.verts || verts;
              const g = item.group;
              const tris = g.tris;
              const norms = g.normals;
              for (let t = 0; t < g.triCount; t++) {
                const shade = item.emissive
                  ? 1.0
                  : (item.matteMask ? 0.5 : (0.42 + 0.78 * computeDirectionalShade(norms[t * 3], norms[t * 3 + 1], norms[t * 3 + 2])));
                const cr = clamp(item.rgb[0] * shade, 0, 1);
                const cg = clamp(item.rgb[1] * shade, 0, 1);
                const cb = clamp(item.rgb[2] * shade, 0, 1);
                const ca = item.emissive ? clamp(alpha * 1.15, 0.2, 1.0) : alpha;
                for (let c = 0; c < 3; c++) {
                  const vi3 = tris[t * 3 + c] * 3;
                  const po = dc * 3;
                  const co = dc * 4;
                  dPos[po] = gVerts[vi3];
                  dPos[po + 1] = gVerts[vi3 + 1];
                  dPos[po + 2] = gVerts[vi3 + 2];
                  dCol[co] = cr;
                  dCol[co + 1] = cg;
                  dCol[co + 2] = cb;
                  dCol[co + 3] = ca;
                  dc++;
                }
              }
            }
          }

          if (drawWireEdges) {
            const lineHalfW = isWire ? 0.0017 : 0.0012;
            const edgeAlpha = isWire ? clamp(alpha * 0.92, 0.12, 0.96) : clamp(alpha * 0.62, 0.08, 0.75);
            for (let i = 0; i < activeVolumeGroups.length; i++) {
              const item = activeVolumeGroups[i];
              const ea = item.emissive ? clamp(alpha, 0.25, 1.0) : edgeAlpha;
              dc = appendEdgeRibbons(
                item.verts || verts,
                item.group.edges,
                lineHalfW,
                0.00055,
                item.edgeRgb[0],
                item.edgeRgb[1],
                item.edgeRgb[2],
                ea,
                dPos,
                dCol,
                dc
              );
            }
          }

          if (drawReliefEdges) {
            const relCol = isWire
              ? [0.36, 0.92, 0.78]
              : (isDecor ? hiNorm : (isLight ? [0.72, 0.86, 1.0] : [0.38, 0.78, 0.98]));
            const relEdgeA = isWire
              ? clamp(alpha * 0.88, 0.12, 0.95)
              : clamp(accent * alpha * 0.68, 0.04, 0.75);
            dc = appendEdgeRibbons(
              verts,
              data.reliefAccent.edges,
              isWire ? 0.0016 : 0.0011,
              0.00065,
              relCol[0],
              relCol[1],
              relCol[2],
              relEdgeA,
              dPos,
              dCol,
              dc
            );
          }

          renderer.setDynamicMesh(OVERLAY_SLOT_ID, dPos, dCol, dc, "scene");
        } else {
          clearOverlaySlot();
        }
      }
    }

    function syncUi() {
      if (elReliefWalls) elReliefWalls.checked = Boolean(state.reliefWalls);
      if (elTrusses) elTrusses.checked = Boolean(state.trusses);
      if (elBench) elBench.checked = Boolean(state.bench);
      if (elBenchMask) elBenchMask.checked = Boolean(state.benchMask);
      if (elAudio) elAudio.checked = Boolean(state.audio);
      if (elBaes) elBaes.checked = Boolean(state.baes);
      if (elStyle) elStyle.value = state.style;
      if (elShowEdges) {
        elShowEdges.checked = state.style === "wire" ? true : Boolean(state.showEdges);
        elShowEdges.disabled = state.style === "wire";
      }
      if (elOpacity) elOpacity.value = state.opacity.toFixed(2);
      if (elOpacityVal) elOpacityVal.textContent = Math.round(state.opacity * 100) + "%";
      if (elAccent) elAccent.value = state.reliefAccent.toFixed(2);
      if (elAccentVal) elAccentVal.textContent = Math.round(state.reliefAccent * 100) + "%";
      if (elSubAcc && elSubAcc.classList) {
        elSubAcc.classList.toggle("has-active", isAnyActive());
      }
      if (typeof onStateChange === "function") {
        onStateChange();
      }
    }

    function setState(patch, opts) {
      if (!patch || typeof patch !== "object") return;
      const silent = Boolean(opts && opts.silent);
      const prevRelief = state.reliefWalls;
      if (typeof patch.reliefWalls === "boolean") state.reliefWalls = patch.reliefWalls;
      if (typeof patch.trusses === "boolean") state.trusses = patch.trusses;
      if (typeof patch.bench === "boolean") state.bench = patch.bench;
      if (typeof patch.benchMask === "boolean") state.benchMask = patch.benchMask;
      if (typeof patch.audio === "boolean") state.audio = patch.audio;
      if (typeof patch.baes === "boolean") state.baes = patch.baes;
      if (patch.style === "decor" || patch.style === "dark" || patch.style === "light" || patch.style === "wire") {
        state.style = patch.style;
        if (patch.style === "decor" && typeof patch.showEdges !== "boolean") {
          state.showEdges = false;
        }
      }
      if (typeof patch.showEdges === "boolean") {
        state.showEdges = patch.showEdges;
      }
      if (patch.opacity !== undefined && Number.isFinite(Number(patch.opacity))) {
        state.opacity = clamp(Number(patch.opacity), 0.1, 1.0);
      }
      if (patch.reliefAccent !== undefined && Number.isFinite(Number(patch.reliefAccent))) {
        state.reliefAccent = clamp(Number(patch.reliefAccent), 0.0, 1.0);
      }
      if (config && config.room && typeof config.room === "object") {
        config.room.archiComplement = Object.assign({}, state);
      }
      savePrefs();
      applyToRenderer();
      syncUi();
    }

    function notifyDecorChanged(opts) {
      if (opts && typeof opts === "object") {
        if ("skyImage" in opts) explicitSkySource = opts.skyImage || null;
        if ("wallSources" in opts) explicitWallSources = Array.isArray(opts.wallSources) ? opts.wallSources : null;
      }
      decorZones = null;
      paletteDecor = null;
      if (isAnyActive() && state.style === "decor") {
        ensureDecorPalette(true);
        applyToRenderer();
      }
    }

    function setAll(enabled, _opts) {
      const on = Boolean(enabled);
      setState({
        reliefWalls: on,
        trusses: on,
        bench: on,
        benchMask: on,
        audio: on,
        baes: on
      }, { silent: true });
    }

    // Bindings DOM
    if (elReliefWalls) {
      elReliefWalls.addEventListener("change", () => setState({ reliefWalls: Boolean(elReliefWalls.checked) }));
    }
    if (elTrusses) {
      elTrusses.addEventListener("change", () => setState({ trusses: Boolean(elTrusses.checked) }));
    }
    if (elBench) {
      elBench.addEventListener("change", () => setState({ bench: Boolean(elBench.checked) }));
    }
    if (elBenchMask) {
      elBenchMask.addEventListener("change", () => setState({ benchMask: Boolean(elBenchMask.checked) }));
    }
    if (elAudio) {
      elAudio.addEventListener("change", () => setState({ audio: Boolean(elAudio.checked) }));
    }
    if (elBaes) {
      elBaes.addEventListener("change", () => setState({ baes: Boolean(elBaes.checked) }));
    }
    if (elStyle) {
      elStyle.addEventListener("change", () => setState({ style: String(elStyle.value || "decor") }));
    }
    if (elShowEdges) {
      elShowEdges.addEventListener("change", () => setState({ showEdges: Boolean(elShowEdges.checked) }));
    }
    if (elOpacity) {
      elOpacity.addEventListener("input", () => setState({ opacity: Number(elOpacity.value) }, { silent: true }));
    }
    if (elAccent) {
      elAccent.addEventListener("input", () => setState({ reliefAccent: Number(elAccent.value) }, { silent: true }));
    }
    if (elAllOnBtn) {
      elAllOnBtn.addEventListener("click", () => setAll(true));
    }
    if (elAllOffBtn) {
      elAllOffBtn.addEventListener("click", () => setAll(false));
    }

    // Préserver les murs reliefs si le preset de faîtage (setRidgeMode) reconstruit walls[]
    if (renderer && typeof renderer.setRidgeMode === "function" && !renderer._h2ArchiRidgeWrapped) {
      const origSetRidgeMode = renderer.setRidgeMode;
      renderer.setRidgeMode = function (mode) {
        const res = origSetRidgeMode.call(renderer, mode);
        if (state.reliefWalls && !suspendedForExport) {
          applyToRenderer();
        }
        return res;
      };
      renderer._h2ArchiRidgeWrapped = true;
    }

    // Isolation automatique des exports uPack / Scène 2D / 360° :
    // aucun volume 3D d'aide Studio ni déformation relief ne pollue les fichiers exportés pour les VP.
    if (renderer && typeof renderer.renderUpackToCanvas === "function" && !renderer._h2ArchiExportWrapped) {
      const origRenderUpack = renderer.renderUpackToCanvas;
      const wrappedExport = async function (eyePos, targetCanvas, outW, outH, options) {
        const wasActive = isAnyActive() || reliefAppliedOnGpu;
        if (!wasActive) {
          return origRenderUpack.call(renderer, eyePos, targetCanvas, outW, outH, options);
        }
        suspendedForExport = true;
        try {
          if (reliefAppliedOnGpu && typeof renderer.updateWallGeometry === "function" && Array.isArray(walls)) {
            renderer.updateWallGeometry(walls);
          }
          clearSolidSlot();
          clearOverlaySlot();
          return await origRenderUpack.call(renderer, eyePos, targetCanvas, outW, outH, options);
        } finally {
          suspendedForExport = false;
          applyToRenderer();
        }
      };
      renderer.renderUpackToCanvas = wrappedExport;
      if (typeof renderer.renderExportToCanvas === "function") {
        renderer.renderExportToCanvas = wrappedExport;
      }
      renderer._h2ArchiExportWrapped = true;
    }

    applyToRenderer();
    syncUi();

    return {
      isActive: isAnyActive,
      getState: () => Object.assign({}, state),
      getColliderData,
      getDecorZones: () => Object.assign({}, ensureDecorPalette(false)),
      setState,
      setAll,
      notifyDecorChanged,
      syncUi,
      refresh: applyToRenderer
    };
  };
})();
