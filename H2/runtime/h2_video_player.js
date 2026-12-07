// Lecteur vidéo local H2 Studio — compatible uPack (7 murs) et SkySphere (360°).
(function () {
  const MAX_VIDEO_WALL_DIM = 1024;
  const MAX_VIDEO_SKY_WIDTH = 2048;
  const MAX_VIDEO_SKY_HEIGHT = 1024;
  const SPEED_STEPS = [0.5, 1.0, 1.5, 2.0];

  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith("video/")) return true;
    return /\.(mp4|webm|mov|m4v|ogv|ogg)$/i.test(file.name || "");
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return hrs > 0 ? hrs + ":" + mm + ":" + ss : mm + ":" + ss;
  }

  function createVideoThumb(video, w, h) {
    const thumb = document.createElement("canvas");
    thumb.width = w;
    thumb.height = h;
    const ctx = thumb.getContext("2d");
    ctx.fillStyle = "#0e1726";
    ctx.fillRect(0, 0, w, h);
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      try {
        ctx.drawImage(video, 0, 0, w, h);
      } catch (_) {}
    }

    // Discret badge « Play » en bas à droite
    const r = Math.max(7, Math.round(Math.min(w, h) * 0.2));
    const cx = w - r - 4;
    const cy = h - r - 4;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 14, 24, 0.78)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(110, 215, 255, 0.85)";
    ctx.stroke();

    const tri = r * 0.45;
    ctx.beginPath();
    ctx.moveTo(cx - tri * 0.55, cy - tri * 0.85);
    ctx.lineTo(cx + tri * 0.95, cy);
    ctx.lineTo(cx - tri * 0.55, cy + tri * 0.85);
    ctx.closePath();
    ctx.fillStyle = "#8ae0ff";
    ctx.fill();
    ctx.restore();
    return thumb;
  }

  function extractGoogleDriveId(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    // Lien /file/d/<ID>/...
    let m = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,})/i);
    if (m) return m[1];
    // Lien ?id=<ID> (open, uc, usercontent)
    m = s.match(/drive(?:\.usercontent)?\.google\.com\/[^?\s]*\?[^#\s]*\bid=([A-Za-z0-9_-]{10,})/i);
    if (m) return m[1];
    // Lien /d/<ID>
    m = s.match(/docs\.google\.com\/[^/\s]+\/d\/([A-Za-z0-9_-]{10,})/i);
    if (m) return m[1];
    return "";
  }

  function resolveVideoUrl(rawUrl, proxyBaseUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) {
      return { error: "empty", message: "Collez un lien vidéo ou Google Drive." };
    }
    const driveId = extractGoogleDriveId(trimmed);
    if (driveId) {
      const proxy = String(proxyBaseUrl || "").trim();
      if (!proxy) {
        return {
          error: "missing_proxy",
          driveId,
          message: "Proxy Cloudflare Worker manquant : configurez-le dans H2 Studio → Export Web → Proxy Google Drive, puis ré-exportez."
        };
      }
      const cleanProxy = proxy.replace(/\/+$/, "");
      const finalUrl = cleanProxy.includes("{id}")
        ? cleanProxy.replace("{id}", encodeURIComponent(driveId))
        : cleanProxy + "/?id=" + encodeURIComponent(driveId);
      return { url: finalUrl, isDrive: true, driveId };
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      return { error: "invalid_url", message: "URL invalide (doit commencer par http:// ou https://)." };
    }
    return { url: trimmed, isDrive: false, driveId: "" };
  }

  window.H2VideoPlayer = {
    isVideoFile,
    formatTime,
    createVideoThumb,
    extractGoogleDriveId,
    resolveVideoUrl
  };

  window.initH2VideoPlayer = function initH2VideoPlayer(deps) {
    const renderer = deps && deps.renderer;
    const brume = deps && deps.brume;
    const setBaseSkySource = deps && deps.setBaseSkySource;
    const showToast = deps && deps.showToast;

    const playbarEl = document.getElementById("h2-video-playbar");
    const channelBadgeEl = document.getElementById("video-channel-badge");
    const channelSwitchEl = document.getElementById("video-channel-switch");
    const chPackedBtn = document.getElementById("video-ch-packed");
    const chSkyBtn = document.getElementById("video-ch-sky");
    const trackNameEl = document.getElementById("video-track-name");

    const playBtn = document.getElementById("video-play-btn");
    const iconPlayEl = document.getElementById("video-icon-play");
    const iconPauseEl = document.getElementById("video-icon-pause");
    const timeCurrEl = document.getElementById("video-time-current");
    const seekSlider = document.getElementById("video-seek-slider");
    const timeDurEl = document.getElementById("video-time-duration");

    const loopBtn = document.getElementById("video-loop-btn");
    const muteBtn = document.getElementById("video-mute-btn");
    const iconMutedEl = document.getElementById("video-icon-muted");
    const iconUnmutedEl = document.getElementById("video-icon-unmuted");
    const speedBtn = document.getElementById("video-speed-btn");

    const channels = {
      packed: null,
      sky: null
    };
    let focusedChannel = null;
    let isScrubbing = false;

    function buildPackedTargets(video) {
      const lib = window.H2Library || {};
      const masterW = lib.MASTER_WIDTH || 5024;
      const masterH = lib.MASTER_HEIGHT || 5312;
      const rects = lib.PACKED_WALL_RECTS || [];
      const srcW = video.videoWidth || masterW;
      const srcH = video.videoHeight || masterH;
      const scaleX = srcW / masterW;
      const scaleY = srcH / masterH;

      const wallCanvases = [];
      const wallContexts = [];
      const wallRects = [];

      for (let i = 0; i < rects.length; i++) {
        const rect = rects[i];
        const sx = Math.round(rect.x * scaleX);
        const sy = Math.round(rect.y * scaleY);
        const sw = Math.max(1, Math.round(rect.w * scaleX));
        const sh = Math.max(1, Math.round(rect.h * scaleY));

        let dw = sw;
        let dh = sh;
        const maxSide = Math.max(dw, dh);
        if (maxSide > MAX_VIDEO_WALL_DIM) {
          const ratio = MAX_VIDEO_WALL_DIM / maxSide;
          dw = Math.max(64, Math.round(dw * ratio));
          dh = Math.max(64, Math.round(dh * ratio));
        }

        const canvas = document.createElement("canvas");
        canvas.width = dw;
        canvas.height = dh;
        const ctx = canvas.getContext("2d");

        wallCanvases.push(canvas);
        wallContexts.push(ctx);
        wallRects.push({ sx, sy, sw, sh, dw, dh });
      }

      return { wallCanvases, wallContexts, wallRects };
    }

    function buildSkyTarget(video) {
      const srcW = video.videoWidth || 2048;
      const srcH = video.videoHeight || 1024;
      let dw = srcW;
      let dh = srcH;
      if (dw > MAX_VIDEO_SKY_WIDTH || dh > MAX_VIDEO_SKY_HEIGHT) {
        const ratio = Math.min(MAX_VIDEO_SKY_WIDTH / dw, MAX_VIDEO_SKY_HEIGHT / dh);
        dw = Math.max(128, Math.round(dw * ratio));
        dh = Math.max(64, Math.round(dh * ratio));
      }
      const skyCanvas = document.createElement("canvas");
      skyCanvas.width = dw;
      skyCanvas.height = dh;
      const skyCtx = skyCanvas.getContext("2d");
      return { skyCanvas, skyCtx };
    }

    function cancelChannelRvfc(ch) {
      if (!ch || !ch.video || ch.rvfcId === null) return;
      if (typeof ch.video.cancelVideoFrameCallback === "function") {
        try {
          ch.video.cancelVideoFrameCallback(ch.rvfcId);
        } catch (_) {}
      }
      ch.rvfcId = null;
    }

    function scheduleChannelRvfc(kind, ch) {
      if (!ch || !ch.video || typeof ch.video.requestVideoFrameCallback !== "function") return;
      const onFrame = () => {
        if (channels[kind] !== ch) return;
        ch.dirty = true;
        ch.rvfcId = ch.video.requestVideoFrameCallback(onFrame);
      };
      ch.rvfcId = ch.video.requestVideoFrameCallback(onFrame);
    }

    function updatePlaybarVisibility() {
      const hasAny = Boolean(channels.packed || channels.sky);
      if (playbarEl) {
        playbarEl.classList.toggle("open", hasAny);
        playbarEl.setAttribute("aria-hidden", hasAny ? "false" : "true");
      }
      document.body.classList.toggle("video-playbar-open", hasAny);
    }

    function getFocused() {
      if (focusedChannel && channels[focusedChannel]) return channels[focusedChannel];
      if (channels.packed) {
        focusedChannel = "packed";
        return channels.packed;
      }
      if (channels.sky) {
        focusedChannel = "sky";
        return channels.sky;
      }
      focusedChannel = null;
      return null;
    }

    function syncPlaybarUi() {
      const active = getFocused();
      updatePlaybarVisibility();
      if (!active || !active.video) return;

      const video = active.video;
      const bothActive = Boolean(channels.packed && channels.sky);

      if (channelSwitchEl) channelSwitchEl.hidden = !bothActive;
      if (channelBadgeEl) {
        channelBadgeEl.hidden = bothActive;
        channelBadgeEl.textContent = focusedChannel === "sky" ? "360°" : "uPack";
      }
      if (chPackedBtn) chPackedBtn.classList.toggle("is-active", focusedChannel === "packed");
      if (chSkyBtn) chSkyBtn.classList.toggle("is-active", focusedChannel === "sky");

      if (trackNameEl) {
        trackNameEl.textContent = (active.entry && active.entry.name) || "Vidéo locale";
      }

      const isPlaying = !video.paused && !video.ended;
      if (iconPlayEl) iconPlayEl.style.display = isPlaying ? "none" : "block";
      if (iconPauseEl) iconPauseEl.style.display = isPlaying ? "block" : "none";
      if (playBtn) {
        playBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Lecture");
        playBtn.title = isPlaying ? "Pause" : "Lecture";
      }

      if (loopBtn) loopBtn.classList.toggle("is-active", Boolean(video.loop));

      const isMuted = Boolean(video.muted);
      if (iconMutedEl) iconMutedEl.style.display = isMuted ? "block" : "none";
      if (iconUnmutedEl) iconUnmutedEl.style.display = isMuted ? "none" : "block";
      if (muteBtn) {
        muteBtn.classList.toggle("is-active", !isMuted);
        muteBtn.setAttribute("aria-label", isMuted ? "Activer le son" : "Couper le son");
        muteBtn.title = isMuted ? "Activer le son" : "Couper le son";
      }

      if (speedBtn) {
        const rate = Number.isFinite(video.playbackRate) ? video.playbackRate : 1.0;
        speedBtn.textContent = (rate % 1 === 0 ? rate.toFixed(0) : rate.toFixed(1)) + "x";
      }

      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const curr = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (timeDurEl) timeDurEl.textContent = formatTime(dur);
      if (!isScrubbing) {
        if (timeCurrEl) timeCurrEl.textContent = formatTime(curr);
        if (seekSlider) {
          seekSlider.value = dur > 0 ? String(Math.round((curr / dur) * 1000)) : "0";
        }
      }
    }

    function attachVideoListeners(video) {
      if (video._h2Bound) return;
      video._h2Bound = true;

      const markDirtyForVideo = () => {
        if (channels.packed && channels.packed.video === video) channels.packed.dirty = true;
        if (channels.sky && channels.sky.video === video) channels.sky.dirty = true;
      };
      const syncIfFocused = () => {
        const active = getFocused();
        if (active && active.video === video) syncPlaybarUi();
      };

      video.addEventListener("seeked", () => {
        markDirtyForVideo();
        syncIfFocused();
      });
      video.addEventListener("loadeddata", markDirtyForVideo);
      video.addEventListener("play", syncIfFocused);
      video.addEventListener("pause", syncIfFocused);
      video.addEventListener("ended", syncIfFocused);
      video.addEventListener("ratechange", syncIfFocused);
      video.addEventListener("volumechange", syncIfFocused);
      video.addEventListener("loadedmetadata", syncIfFocused);
      video.addEventListener("durationchange", syncIfFocused);
    }

    function loadVideoFile(file, onLoaded) {
      if (!file) return;
      if (!isVideoFile(file)) {
        if (typeof showToast === "function") {
          showToast("Format vidéo non supporté. Choisissez un fichier MP4, WebM ou MOV.");
        }
        return;
      }

      const objUrl = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");

      let settled = false;
      const onLoadedData = () => {
        if (settled) return;
        settled = true;
        cleanupInit();
        attachVideoListeners(video);
        if (typeof onLoaded === "function") onLoaded(video, objUrl);
      };
      const onError = () => {
        if (settled) return;
        settled = true;
        cleanupInit();
        URL.revokeObjectURL(objUrl);
        if (typeof showToast === "function") {
          showToast("Impossible de lire la vidéo : " + (file.name || ""));
        }
      };
      const cleanupInit = () => {
        video.removeEventListener("loadeddata", onLoadedData);
        video.removeEventListener("error", onError);
      };

      video.addEventListener("loadeddata", onLoadedData);
      video.addEventListener("error", onError);
      video.src = objUrl;
      try {
        video.load();
      } catch (_) {}
    }

    function loadVideoUrl(url, label, onLoaded, onErrorCb) {
      const targetUrl = String(url || "").trim();
      if (!targetUrl) return;

      const video = document.createElement("video");
      video.crossOrigin = "anonymous";
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("crossorigin", "anonymous");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");

      let settled = false;
      let timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanupInit();
        try {
          video.removeAttribute("src");
          video.load();
        } catch (_) {}
        const msg = "Délai dépassé lors du chargement vidéo (" + (label || "URL") + ").";
        if (typeof onErrorCb === "function") onErrorCb(msg);
        else if (typeof showToast === "function") showToast(msg);
      }, 25000);

      const cleanupInit = () => {
        if (timeoutId) {
          window.clearTimeout(timeoutId);
          timeoutId = 0;
        }
        video.removeEventListener("loadeddata", onLoadedData);
        video.removeEventListener("error", onError);
      };

      const onLoadedData = () => {
        if (settled) return;
        settled = true;
        cleanupInit();
        attachVideoListeners(video);
        if (typeof onLoaded === "function") onLoaded(video);
      };

      const onError = () => {
        if (settled) return;
        settled = true;
        cleanupInit();
        const msg = "Impossible de lire la vidéo distante (vérifiez le partage public, CORS ou le Worker Drive).";
        if (typeof onErrorCb === "function") onErrorCb(msg);
        else if (typeof showToast === "function") showToast(msg);
      };

      video.addEventListener("loadeddata", onLoadedData);
      video.addEventListener("error", onError);
      video.src = targetUrl;
      try {
        video.load();
      } catch (_) {}
    }

    function stopChannel(kind) {
      const prev = channels[kind];
      if (!prev) return;
      cancelChannelRvfc(prev);
      if (prev.video) {
        try {
          prev.video.pause();
        } catch (_) {}
      }
      channels[kind] = null;
    }

    function setChannelVideo(kind, entry) {
      if (!entry || !entry.video) return;
      if (kind !== "packed" && kind !== "sky") return;

      const prev = channels[kind];
      if (prev && prev.entry !== entry) {
        stopChannel(kind);
      } else if (prev && prev.entry === entry) {
        cancelChannelRvfc(prev);
      }

      const video = entry.video;
      attachVideoListeners(video);

      const ch = {
        entry,
        video,
        dirty: true,
        lastTime: -1,
        rvfcId: null,
        wallCanvases: null,
        wallContexts: null,
        wallRects: null,
        skyCanvas: null,
        skyCtx: null
      };

      if (kind === "packed") {
        const targets = buildPackedTargets(video);
        ch.wallCanvases = targets.wallCanvases;
        ch.wallContexts = targets.wallContexts;
        ch.wallRects = targets.wallRects;
      } else {
        const skyTarget = buildSkyTarget(video);
        ch.skyCanvas = skyTarget.skyCanvas;
        ch.skyCtx = skyTarget.skyCtx;
        if (typeof setBaseSkySource === "function") {
          setBaseSkySource(ch.skyCanvas);
        }
      }

      channels[kind] = ch;
      scheduleChannelRvfc(kind, ch);

      try {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}

      focusedChannel = kind;
      syncPlaybarUi();
    }

    function clearChannelVideo(kind) {
      if (!channels[kind]) return;
      stopChannel(kind);
      if (focusedChannel === kind) {
        focusedChannel = kind === "packed"
          ? (channels.sky ? "sky" : null)
          : (channels.packed ? "packed" : null);
      }
      syncPlaybarUi();
    }

    function disposeVideoEntry(entry) {
      if (!entry) return;
      if (channels.packed && channels.packed.entry === entry) {
        clearChannelVideo("packed");
      }
      if (channels.sky && channels.sky.entry === entry) {
        clearChannelVideo("sky");
      }
      if (entry.video) {
        try {
          entry.video.pause();
        } catch (_) {}
        try {
          entry.video.removeAttribute("src");
          entry.video.load();
        } catch (_) {}
      }
      if (entry.objectUrl) {
        try {
          URL.revokeObjectURL(entry.objectUrl);
        } catch (_) {}
        entry.objectUrl = null;
      }
    }

    function tick() {
      const pCh = channels.packed;
      if (pCh && pCh.video && pCh.video.readyState >= 2) {
        const wallsVisible = !(renderer && renderer.state && renderer.state.wallAlpha <= 0.001);
        if (!wallsVisible) {
          pCh.dirty = true;
        } else {
          const v = pCh.video;
          if (pCh.dirty || v.currentTime !== pCh.lastTime) {
            for (let i = 0; i < pCh.wallCanvases.length; i++) {
              const r = pCh.wallRects[i];
              pCh.wallContexts[i].drawImage(v, r.sx, r.sy, r.sw, r.sh, 0, 0, r.dw, r.dh);
              if (renderer && typeof renderer.setWallTextureSource === "function") {
                renderer.setWallTextureSource(i, pCh.wallCanvases[i]);
              }
            }
            pCh.dirty = false;
            pCh.lastTime = v.currentTime;
          }
        }
      }

      const sCh = channels.sky;
      if (sCh && sCh.video && sCh.video.readyState >= 2) {
        const skyVisible = !(renderer && renderer.state && renderer.state.skyAlpha <= 0.001);
        if (!skyVisible) {
          sCh.dirty = true;
        } else {
          const v = sCh.video;
          const cloudBwActive = Boolean(brume && brume.params && brume.params.useCloudBw);
          if (!cloudBwActive && (sCh.dirty || v.currentTime !== sCh.lastTime)) {
            sCh.skyCtx.drawImage(v, 0, 0, sCh.skyCanvas.width, sCh.skyCanvas.height);
            if (renderer && typeof renderer.setSkyTextureSource === "function") {
              renderer.setSkyTextureSource(sCh.skyCanvas);
            }
            sCh.dirty = false;
            sCh.lastTime = v.currentTime;
          }
        }
      }

      const active = getFocused();
      if (active && active.video && !isScrubbing) {
        const dur = Number.isFinite(active.video.duration) && active.video.duration > 0
          ? active.video.duration
          : 0;
        const curr = Number.isFinite(active.video.currentTime) ? active.video.currentTime : 0;
        if (timeCurrEl) timeCurrEl.textContent = formatTime(curr);
        if (timeDurEl) timeDurEl.textContent = formatTime(dur);
        if (seekSlider && dur > 0) {
          seekSlider.value = String(Math.round((curr / dur) * 1000));
        }
      }
    }

    if (playbarEl) {
      ["pointerdown", "mousedown", "touchstart", "wheel"].forEach((evt) => {
        playbarEl.addEventListener(evt, (e) => {
          e.stopPropagation();
        }, { passive: true });
      });
    }

    if (chPackedBtn) {
      chPackedBtn.addEventListener("click", () => {
        if (channels.packed) {
          focusedChannel = "packed";
          syncPlaybarUi();
        }
      });
    }
    if (chSkyBtn) {
      chSkyBtn.addEventListener("click", () => {
        if (channels.sky) {
          focusedChannel = "sky";
          syncPlaybarUi();
        }
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        const active = getFocused();
        if (!active || !active.video) return;
        if (active.video.paused || active.video.ended) {
          const p = active.video.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else {
          active.video.pause();
        }
        syncPlaybarUi();
      });
    }

    if (seekSlider) {
      const startScrub = () => {
        isScrubbing = true;
      };
      const endScrub = () => {
        isScrubbing = false;
      };
      seekSlider.addEventListener("pointerdown", startScrub);
      seekSlider.addEventListener("touchstart", startScrub, { passive: true });
      seekSlider.addEventListener("input", () => {
        const active = getFocused();
        if (!active || !active.video) return;
        const dur = Number.isFinite(active.video.duration) && active.video.duration > 0
          ? active.video.duration
          : 0;
        if (dur > 0) {
          const targetTime = (Number(seekSlider.value) / 1000) * dur;
          active.video.currentTime = Math.max(0, Math.min(dur, targetTime));
          active.dirty = true;
          if (timeCurrEl) timeCurrEl.textContent = formatTime(active.video.currentTime);
        }
      });
      seekSlider.addEventListener("change", endScrub);
      seekSlider.addEventListener("pointerup", endScrub);
      seekSlider.addEventListener("pointercancel", endScrub);
      window.addEventListener("pointerup", () => {
        if (isScrubbing) isScrubbing = false;
      });
    }

    if (loopBtn) {
      loopBtn.addEventListener("click", () => {
        const active = getFocused();
        if (!active || !active.video) return;
        active.video.loop = !active.video.loop;
        syncPlaybarUi();
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        const active = getFocused();
        if (!active || !active.video) return;
        active.video.muted = !active.video.muted;
        syncPlaybarUi();
      });
    }

    if (speedBtn) {
      speedBtn.addEventListener("click", () => {
        const active = getFocused();
        if (!active || !active.video) return;
        const currRate = Number.isFinite(active.video.playbackRate) ? active.video.playbackRate : 1.0;
        let idx = SPEED_STEPS.findIndex((r) => Math.abs(r - currRate) < 0.05);
        idx = (idx + 1) % SPEED_STEPS.length;
        active.video.playbackRate = SPEED_STEPS[idx];
        syncPlaybarUi();
      });
    }

    updatePlaybarVisibility();

    return {
      loadVideoFile,
      loadVideoUrl,
      setChannelVideo,
      clearChannelVideo,
      disposeVideoEntry,
      tick,
      syncPlaybarUi
    };
  };
})();
