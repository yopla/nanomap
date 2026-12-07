// Export multi-formats (uPack, Scène 2D, 360° Équirectangulaire) image par image (pas fixe dt = 1/fps) dans le Runtime Web HTML.
// Ne masque pas la vue 3D : l'utilisateur continue de manipuler librement pendant le calcul.
// Appuyer sur Échap (Escape) ou Arrêter stoppe proprement et sauvegarde toutes les frames calculées.
(function () {
  const MODE_CONFIGS = {
    upack: {
      label: "uPack",
      slug: "upack",
      defs: {
        "1": { w: 5024, h: 5312, label: "Pleine (5024×5312)" },
        "2": { w: 2512, h: 2656, label: "Demi (2512×2656)" },
        "3": { w: 1674, h: 1770, label: "Tiers (1674×1770)" },
        "4": { w: 1256, h: 1328, label: "Quart (1256×1328)" }
      }
    },
    scene2d: {
      label: "Scène 2D",
      slug: "scene2d",
      defs: {
        "1": { w: 10048, h: 4752, label: "Pleine (10048×4752)" },
        "2": { w: 5024, h: 2376, label: "Demi (5024×2376)" },
        "3": { w: 3350, h: 1584, label: "Tiers (3350×1584)" },
        "4": { w: 2512, h: 1188, label: "Quart (2512×1188)" }
      }
    },
    equirect_front: {
      label: "360° Front au centre",
      slug: "360_front",
      defs: {
        "1": { w: 4096, h: 2048, label: "4K (4096×2048)" },
        "2": { w: 2048, h: 1024, label: "2K (2048×1024)" },
        "3": { w: 1920, h: 960, label: "HD (1920×960)" },
        "4": { w: 1024, h: 512, label: "1K (1024×512)" }
      }
    },
    equirect_jar_back: {
      label: "360° Couture JAR/BACK en x0",
      slug: "360_jarback",
      defs: {
        "1": { w: 4096, h: 2048, label: "4K (4096×2048)" },
        "2": { w: 2048, h: 1024, label: "2K (2048×1024)" },
        "3": { w: 1920, h: 960, label: "HD (1920×960)" },
        "4": { w: 1024, h: 512, label: "1K (1024×512)" }
      }
    }
  };

  // --- Mini-muxer WebM (EBML/Matroska VP8) autonome ---
  function ebmlVintLen(len) {
    const bytes = [];
    if (len < 0x7f) {
      bytes.push(0x80 | len);
    } else if (len < 0x3fff) {
      bytes.push(0x40 | (len >> 8), len & 0xff);
    } else if (len < 0x1fffff) {
      bytes.push(0x20 | (len >> 16), (len >> 8) & 0xff, len & 0xff);
    } else {
      bytes.push(0x10 | (len >> 24), (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff);
    }
    return new Uint8Array(bytes);
  }

  function ebmlUintBytes(val) {
    const v = Math.max(0, Math.floor(val));
    if (v <= 0xff) return new Uint8Array([v]);
    if (v <= 0xffff) return new Uint8Array([(v >> 8) & 0xff, v & 0xff]);
    if (v <= 0xffffff) return new Uint8Array([(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff]);
    const buf = new ArrayBuffer(4);
    new DataView(buf).setUint32(0, v >>> 0, false);
    return new Uint8Array(buf);
  }

  function ebmlFloat64(val) {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, val, false);
    return new Uint8Array(buf);
  }

  function ebmlStr(str) {
    return new TextEncoder().encode(str);
  }

  function concatU8(parts) {
    let total = 0;
    for (let i = 0; i < parts.length; i++) total += parts[i].length;
    const out = new Uint8Array(total);
    let off = 0;
    for (let i = 0; i < parts.length; i++) {
      out.set(parts[i], off);
      off += parts[i].length;
    }
    return out;
  }

  function ebmlEl(idBytes, payload) {
    return concatU8([new Uint8Array(idBytes), ebmlVintLen(payload.length), payload]);
  }

  function buildWebmBlob(width, height, fps, totalDurationMs, encodedChunks) {
    const ebmlHeader = ebmlEl([0x1a, 0x45, 0xdf, 0xa3], concatU8([
      ebmlEl([0x42, 0x86], new Uint8Array([1])),
      ebmlEl([0x42, 0xf7], new Uint8Array([1])),
      ebmlEl([0x42, 0xf2], new Uint8Array([4])),
      ebmlEl([0x42, 0xf3], new Uint8Array([8])),
      ebmlEl([0x42, 0x82], ebmlStr("webm")),
      ebmlEl([0x42, 0x87], new Uint8Array([2])),
      ebmlEl([0x42, 0x85], new Uint8Array([2]))
    ]));

    const infoEl = ebmlEl([0x15, 0x49, 0xa9, 0x66], concatU8([
      ebmlEl([0x2a, 0xd7, 0xb1], ebmlUintBytes(1000000)),
      ebmlEl([0x4d, 0x80], ebmlStr("h2-upack")),
      ebmlEl([0x57, 0x41], ebmlStr("h2-upack")),
      ebmlEl([0x44, 0x89], ebmlFloat64(totalDurationMs))
    ]));

    const defaultDurNs = Math.round(1000000000 / fps);
    const tracksEl = ebmlEl([0x16, 0x54, 0xae, 0x6b], ebmlEl([0xae], concatU8([
      ebmlEl([0xd7], new Uint8Array([1])),
      ebmlEl([0x73, 0xc5], new Uint8Array([1])),
      ebmlEl([0x83], new Uint8Array([1])),
      ebmlEl([0x86], ebmlStr("V_VP8")),
      ebmlEl([0x23, 0xe3, 0x83], ebmlUintBytes(defaultDurNs)),
      ebmlEl([0xe0], concatU8([
        ebmlEl([0xb0], ebmlUintBytes(width)),
        ebmlEl([0xba], ebmlUintBytes(height))
      ]))
    ])));

    const clusters = [];
    let curClusterTime = 0;
    let curClusterBlocks = [];

    function flushCluster() {
      if (!curClusterBlocks.length) return;
      const payload = concatU8([
        ebmlEl([0xe7], ebmlUintBytes(curClusterTime)),
        ...curClusterBlocks
      ]);
      clusters.push(ebmlEl([0x1f, 0x43, 0xb6, 0x75], payload));
      curClusterBlocks = [];
    }

    for (let i = 0; i < encodedChunks.length; i++) {
      const ch = encodedChunks[i];
      const tMs = Math.round(ch.timestampUs / 1000);
      const rel = tMs - curClusterTime;
      if (!curClusterBlocks.length || (ch.isKey && rel >= 2000) || rel >= 30000) {
        flushCluster();
        curClusterTime = tMs;
      }
      const relTime = Math.max(-32768, Math.min(32767, tMs - curClusterTime));
      const hdr = new Uint8Array(4);
      hdr[0] = 0x81;
      hdr[1] = (relTime >> 8) & 0xff;
      hdr[2] = relTime & 0xff;
      hdr[3] = ch.isKey ? 0x80 : 0x00;
      const simpleBlock = ebmlEl([0xa3], concatU8([hdr, ch.data]));
      curClusterBlocks.push(simpleBlock);
    }
    flushCluster();

    const segmentPayload = concatU8([infoEl, tracksEl, ...clusters]);
    const segment = ebmlEl([0x18, 0x53, 0x80, 0x67], segmentPayload);
    return new Blob([ebmlHeader, segment], { type: "video/webm" });
  }

  let activeDownloadUrl = null;

  function downloadBlob(blob, filename) {
    if (activeDownloadUrl) {
      URL.revokeObjectURL(activeDownloadUrl);
      activeDownloadUrl = null;
    }
    const url = URL.createObjectURL(blob);
    activeDownloadUrl = url;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) document.body.removeChild(a);
    }, 1000);
    return url;
  }

  function nextAnimationFrame() {
    return new Promise((resolve) => requestAnimationFrame(resolve));
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
  }

  async function writeCanvasFile(dirHandle, filename, canvas, mime, quality) {
    const blob = await canvasToBlob(canvas, mime, quality);
    if (!blob) return;
    const fh = await dirHandle.getFileHandle(filename, { create: true });
    const wr = await fh.createWritable();
    await wr.write(blob);
    await wr.close();
  }

  window.initH2UpackExport = function initH2UpackExport(deps) {
    const renderer = deps && deps.renderer;
    const camera = deps && deps.camera;
    const stepFixedFn = deps && deps.stepFixed;
    const setManualStepFn = deps && deps.setManualStep;
    const showToast = deps && deps.showToast;

    const modeSelect = document.getElementById("upack-export-mode");
    const fpsSelect = document.getElementById("upack-export-fps");
    const defSelect = document.getElementById("upack-export-def");
    const durInput = document.getElementById("upack-export-dur");

    const fmtPngCb = document.getElementById("upack-fmt-png");
    const fmtJpgCb = document.getElementById("upack-fmt-jpg");
    const jpgQualInput = document.getElementById("upack-jpg-quality");
    const jpgQualVal = document.getElementById("upack-jpg-quality-val");
    const fmtWebmCb = document.getElementById("upack-fmt-webm");
    const vidQualInput = document.getElementById("upack-video-quality");
    const vidQualVal = document.getElementById("upack-video-quality-val");

    const startBtn = document.getElementById("upack-export-start-btn");
    const snapBtn = document.getElementById("upack-export-snap-btn");
    const progressWrap = document.getElementById("upack-export-progress-wrap");
    const progressFill = document.getElementById("upack-export-progress-fill");
    const statusEl = document.getElementById("upack-export-status");
    const downloadLink = document.getElementById("upack-export-download-link");
    const recBadge = document.getElementById("upack-rec-badge");

    if (!startBtn || !renderer) return null;

    if (jpgQualInput && jpgQualVal) {
      jpgQualInput.addEventListener("input", () => {
        jpgQualVal.textContent = jpgQualInput.value + "%";
      });
    }
    if (vidQualInput && vidQualVal) {
      vidQualInput.addEventListener("input", () => {
        vidQualVal.textContent = vidQualInput.value + "%";
      });
    }

    let exporting = false;
    let stopRequested = false;

    const offscreenCanvas = document.createElement("canvas");

    window.addEventListener("keydown", (e) => {
      if (window.H2Studio && window.H2Studio.backNavigation) return;
      if (e.key === "Escape" && exporting) {
        e.preventDefault();
        stopRequested = true;
        if (showToast) showToast("Arrêt de l'enregistrement (Échap) — finalisation…");
      }
    });

    function refreshDefinitionOptions() {
      if (!defSelect) return;
      const modeKey = modeSelect ? String(modeSelect.value) : "upack";
      const modeCfg = MODE_CONFIGS[modeKey] || MODE_CONFIGS.upack;
      for (let i = 0; i < defSelect.options.length; i++) {
        const opt = defSelect.options[i];
        const d = modeCfg.defs[String(opt.value)];
        if (d) opt.textContent = d.label;
      }
    }

    if (modeSelect) {
      modeSelect.addEventListener("change", refreshDefinitionOptions);
    }
    refreshDefinitionOptions();

    function getSelectedSettings() {
      const mode = modeSelect ? String(modeSelect.value) : "upack";
      const modeCfg = MODE_CONFIGS[mode] || MODE_CONFIGS.upack;
      const fps = Number(fpsSelect ? fpsSelect.value : 25) || 25;
      const defKey = defSelect ? String(defSelect.value) : "2";
      const def = modeCfg.defs[defKey] || modeCfg.defs["2"];
      const dur = Math.max(0, Math.min(600, Number(durInput ? durInput.value : 0) || 0));
      const exportPng = Boolean(fmtPngCb && fmtPngCb.checked);
      const exportJpg = Boolean(fmtJpgCb && fmtJpgCb.checked);
      const jpgQuality = Math.max(0.1, Math.min(1.0, (Number(jpgQualInput ? jpgQualInput.value : 90) || 90) / 100.0));
      const exportWebm = Boolean(fmtWebmCb && fmtWebmCb.checked);
      const videoQuality = Math.max(10, Math.min(100, Number(vidQualInput ? vidQualInput.value : 85) || 85));
      return {
        mode,
        modeLabel: modeCfg.label,
        slug: modeCfg.slug,
        fps,
        w: def.w,
        h: def.h,
        dur,
        exportPng,
        exportJpg,
        jpgQuality,
        exportWebm,
        videoQuality
      };
    }

    function setProgress(cur, total, text) {
      if (progressWrap) {
        progressWrap.style.display = total > 0 ? "block" : "none";
      }
      if (progressFill && total > 0) {
        const pct = Math.min(100, Math.round((cur / total) * 100));
        progressFill.style.width = pct + "%";
      }
      if (statusEl) statusEl.textContent = text;
    }

    function updateRecBadge(visible, text) {
      if (!recBadge) return;
      recBadge.classList.toggle("is-visible", Boolean(visible));
      if (text) recBadge.textContent = text;
    }

    async function captureSinglePng() {
      if (typeof renderer.renderUpackToCanvas !== "function") {
        if (showToast) showToast("Export image indisponible sur ce moteur.");
        return;
      }
      const cfg = getSelectedSettings();
      const eye = camera ? camera.position : [0, 0.6, 0];
      try {
        await renderer.renderUpackToCanvas(eye, offscreenCanvas, cfg.w, cfg.h, { layout: cfg.mode });
      } catch (err) {
        if (showToast) showToast("Erreur capture : " + (err && err.message ? err.message : String(err)));
        return;
      }
      const blob = await canvasToBlob(offscreenCanvas, "image/png");
      if (blob) {
        downloadBlob(blob, `h2_${cfg.slug}_${cfg.w}x${cfg.h}.png`);
        if (showToast) showToast(`PNG ${cfg.modeLabel} exporté (${cfg.w}×${cfg.h})`);
      }
    }

    async function runExport() {
      if (exporting) {
        stopRequested = true;
        return;
      }
      if (typeof renderer.renderUpackToCanvas !== "function") {
        if (showToast) showToast("Export multi-formats non supporté sur ce moteur 3D.");
        return;
      }

      const cfg = getSelectedSettings();
      if (!cfg.exportPng && !cfg.exportJpg && !cfg.exportWebm) {
        if (showToast) showToast("Cochez au moins un format (PNG, JPG ou WebM).");
        return;
      }

      const totalFrames = cfg.dur <= 0 ? 0 : Math.max(1, Math.round(cfg.dur * cfg.fps));
      const dt = 1.0 / cfg.fps;
      const eye = camera ? camera.position : [0, 0.6, 0];

      // Vérifier dossier si PNG ou JPG coché
      let pngDir = null;
      let jpgDir = null;
      if (cfg.exportPng || cfg.exportJpg) {
        if (typeof window.showDirectoryPicker !== "function") {
          if (showToast) showToast("Séquence PNG/JPG requiert Chrome/Edge (showDirectoryPicker).");
          return;
        }
        try {
          const rootHandle = await window.showDirectoryPicker({ mode: "readwrite" });
          const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
          const sessionDir = await rootHandle.getDirectoryHandle(`h2_${cfg.slug}_${stamp}_${cfg.w}x${cfg.h}_${cfg.fps}fps`, { create: true });
          if (cfg.exportPng) pngDir = await sessionDir.getDirectoryHandle("png", { create: true });
          if (cfg.exportJpg) jpgDir = await sessionDir.getDirectoryHandle("jpg", { create: true });
        } catch (_) {
          if (showToast) showToast("Export annulé (aucun dossier sélectionné).");
          return;
        }
      }

      // Vérifier WebCodecs si WebM coché
      let videoEncoder = null;
      let encError = null;
      const encodedChunks = [];
      if (cfg.exportWebm) {
        const hasWc = typeof VideoEncoder === "function" && typeof VideoFrame === "function";
        const bitrateFactor = 0.02 + 0.16 * (cfg.videoQuality / 100.0);
        const encoderCfg = {
          codec: "vp8",
          width: cfg.w,
          height: cfg.h,
          bitrate: Math.round(cfg.w * cfg.h * cfg.fps * bitrateFactor),
          framerate: cfg.fps
        };
        let supported = false;
        if (hasWc) {
          try {
            const sup = await VideoEncoder.isConfigSupported(encoderCfg);
            supported = Boolean(sup && sup.supported);
          } catch (_) {
            supported = false;
          }
        }
        if (!supported) {
          if (showToast) showToast("WebCodecs VP8 indisponible sur ce navigateur pour WebM.");
          if (!cfg.exportPng && !cfg.exportJpg) return;
        } else {
          videoEncoder = new VideoEncoder({
            output(chunk) {
              const data = new Uint8Array(chunk.byteLength);
              chunk.copyTo(data);
              encodedChunks.push({
                timestampUs: chunk.timestamp,
                isKey: chunk.type === "key",
                data
              });
            },
            error(err) {
              encError = err;
            }
          });
          videoEncoder.configure(encoderCfg);
        }
      }

      exporting = true;
      if (window.H2Studio && window.H2Studio.backNavigation) {
        window.H2Studio.backNavigation.syncHistoryGuard(true);
      }
      stopRequested = false;
      startBtn.textContent = "Arrêter (Échap)";
      if (snapBtn) snapBtn.disabled = true;
      if (downloadLink) downloadLink.style.display = "none";
      if (setManualStepFn) setManualStepFn(true);
      updateRecBadge(true, `● REC ${cfg.modeLabel} · Démarrage… (Échap = Stop)`);

      let written = 0;

      try {
        while (!stopRequested && !encError) {
          if (totalFrames > 0 && written >= totalFrames) break;

          if (stepFixedFn) stepFixedFn(dt);
          await renderer.renderUpackToCanvas(eye, offscreenCanvas, cfg.w, cfg.h, { layout: cfg.mode });

          const padIdx = String(written).padStart(5, "0");
          if (pngDir) {
            await writeCanvasFile(pngDir, `frame_${padIdx}.png`, offscreenCanvas, "image/png");
          }
          if (jpgDir) {
            await writeCanvasFile(jpgDir, `frame_${padIdx}.jpg`, offscreenCanvas, "image/jpeg", cfg.jpgQuality);
          }

          if (videoEncoder) {
            while (videoEncoder.encodeQueueSize > 4 && !stopRequested && !encError) {
              await nextAnimationFrame();
            }
            const tsUs = Math.round((written * 1000000) / cfg.fps);
            const durUs = Math.round(1000000 / cfg.fps);
            const vf = new VideoFrame(offscreenCanvas, { timestamp: tsUs, duration: durUs });
            videoEncoder.encode(vf, { keyFrame: written % cfg.fps === 0 });
            vf.close();
          }

          written += 1;
          const badgeTxt = totalFrames > 0
            ? `● REC ${cfg.modeLabel} · ${written}/${totalFrames} — Échap pour arrêter`
            : `● REC ${cfg.modeLabel} · Frame ${written} — Échap pour arrêter`;
          updateRecBadge(true, badgeTxt);
          setProgress(written, totalFrames, `${badgeTxt} (${cfg.w}×${cfg.h} @ ${cfg.fps}fps)`);

          await nextAnimationFrame();
        }

        if (encError) throw encError;

        const summaryParts = [];
        if (pngDir) summaryParts.push(`PNG (${written})`);
        if (jpgDir) summaryParts.push(`JPG (${written})`);

        if (videoEncoder) {
          setProgress(written, totalFrames, "Finalisation WebM…");
          await videoEncoder.flush();
          videoEncoder.close();
          if (encodedChunks.length > 0) {
            const actualDurMs = Math.max(1000 / cfg.fps, (written / cfg.fps) * 1000);
            const webm = buildWebmBlob(cfg.w, cfg.h, cfg.fps, actualDurMs, encodedChunks);
            const fname = `h2_${cfg.slug}_${cfg.w}x${cfg.h}_${cfg.fps}fps.webm`;
            const url = downloadBlob(webm, fname);
            const mb = (webm.size / (1024 * 1024)).toFixed(1);
            if (downloadLink) {
              downloadLink.href = url;
              downloadLink.download = fname;
              downloadLink.textContent = `Télécharger ${fname} (${mb} Mo)`;
              downloadLink.style.display = "block";
            }
            summaryParts.push(`WebM (${mb} Mo)`);
          }
        }

        const doneMsg = written > 0
          ? `${stopRequested ? "Stoppé et enregistré" : "Export terminé"} : ${summaryParts.join(" + ")} (${written} frames)`
          : "Aucune frame enregistrée.";
        setProgress(written, totalFrames, doneMsg);
        if (showToast) showToast(doneMsg);
      } catch (err) {
        console.error("[H2Export] Erreur :", err);
        setProgress(0, totalFrames, "Erreur export : " + (err && err.message ? err.message : String(err)));
        if (showToast) showToast("Erreur export : " + (err && err.message ? err.message : String(err)));
      } finally {
        exporting = false;
        stopRequested = false;
        startBtn.textContent = "Lancer l'export";
        if (snapBtn) snapBtn.disabled = false;
        if (setManualStepFn) setManualStepFn(false);
        updateRecBadge(false);
      }
    }

    startBtn.addEventListener("click", () => { runExport(); });
    if (snapBtn) {
      snapBtn.addEventListener("click", () => { captureSinglePng(); });
    }

    return {
      isExporting: () => exporting,
      stopExport: () => { if (exporting) stopRequested = true; },
      captureSinglePng
    };
  };
})();
