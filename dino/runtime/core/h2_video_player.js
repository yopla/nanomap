// Lecteur vidéo local H2 Studio — compatible uPack (7 murs) et SkySphere (360°).
(function () {
  const MAX_VIDEO_WALL_DIM_HD = 1024;
  const MAX_VIDEO_WALL_DIM_SD = 512;
  const MAX_VIDEO_SKY_WIDTH_HD = 2048;
  const MAX_VIDEO_SKY_HEIGHT_HD = 1024;
  const MAX_VIDEO_SKY_WIDTH_SD = 1024;
  const MAX_VIDEO_SKY_HEIGHT_SD = 512;
  const SPEED_STEPS = [0.5, 1.0, 1.5, 2.0];
  const DEFAULT_STEP_FPS = 30;
  const STANDARD_FPS_LIST = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60];

  function detectLowPowerDevice() {
    try {
      const ua = (navigator && navigator.userAgent) ? navigator.userAgent : "";
      const platform = (navigator && navigator.platform) ? navigator.platform : "";
      const touchPoints = (navigator && typeof navigator.maxTouchPoints === "number") ? navigator.maxTouchPoints : 0;
      const isMobileUa = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isIPadDesktopUa = platform === "MacIntel" && touchPoints > 1;
      if (isMobileUa || isIPadDesktopUa) return true;

      const coarsePointer = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      const minScreen = (typeof screen !== "undefined" && screen)
        ? Math.min(screen.width || 9999, screen.height || 9999)
        : 9999;
      if (coarsePointer && minScreen <= 900) return true;

      const conn = navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
      if (conn && (conn.saveData || /^(slow-2g|2g|3g)$/i.test(conn.effectiveType || ""))) {
        return true;
      }

      if (navigator && typeof navigator.deviceMemory === "number" && navigator.deviceMemory > 0 && navigator.deviceMemory <= 3) {
        return true;
      }
    } catch (_) {}
    return false;
  }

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

  const PREFS_STORAGE_KEY = "h2_studio_web_prefs_v1";

  function readInitialUseGdriveProxy() {
    try {
      if (typeof localStorage === "undefined") return true;
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.useGdriveProxy === "boolean") {
        return parsed.useGdriveProxy;
      }
    } catch (_) {}
    return true;
  }

  let useGdriveProxy = readInitialUseGdriveProxy();

  function isGdriveProxyEnabled() {
    return useGdriveProxy;
  }

  function setGdriveProxyEnabled(enabled) {
    useGdriveProxy = enabled !== false;
  }

  function buildDirectGoogleDriveUrl(driveId) {
    return (
      "https://drive.usercontent.google.com/download?id=" +
      encodeURIComponent(driveId) +
      "&export=download&confirm=t"
    );
  }

  function resolveVideoUrl(rawUrl, proxyBaseUrl, opts) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) {
      return { error: "empty", message: "Collez un lien vidéo ou Google Drive." };
    }
    const driveId = extractGoogleDriveId(trimmed);
    if (driveId) {
      const useProxy = (opts && typeof opts.useProxy === "boolean")
        ? opts.useProxy
        : useGdriveProxy;
      if (!useProxy) {
        return {
          url: buildDirectGoogleDriveUrl(driveId),
          isDrive: true,
          driveId,
          directDrive: true
        };
      }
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
      return { url: finalUrl, isDrive: true, driveId, directDrive: false };
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      return { error: "invalid_url", message: "URL invalide (doit commencer par http:// ou https://)." };
    }
    return { url: trimmed, isDrive: false, driveId: "", directDrive: false };
  }

  window.H2VideoPlayer = {
    isVideoFile,
    formatTime,
    createVideoThumb,
    extractGoogleDriveId,
    buildDirectGoogleDriveUrl,
    isGdriveProxyEnabled,
    setGdriveProxyEnabled,
    resolveVideoUrl,
    isMobileOrLowPower: detectLowPowerDevice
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
    const focusArrowInput = document.getElementById("video-focus-arrow");
    const focusArrowLabel = document.getElementById("video-focus-arrow-label");

    const channels = {
      packed: null,
      sky: null
    };
    const suspendedChannels = {
      packed: false,
      sky: false
    };
    let focusedChannel = null;
    let isScrubbing = false;
    let playbarVisible = true;
    let focusArrowEnabled = Boolean(focusArrowInput && focusArrowInput.checked);
    let lowResMode = detectLowPowerDevice();

    function syncFocusArrowUi() {
      if (focusArrowLabel) {
        focusArrowLabel.classList.toggle("is-active", focusArrowEnabled);
      }
    }

    function snapDetectedFps(rawFps) {
      const clamped = Math.max(10, Math.min(120, rawFps));
      for (let i = 0; i < STANDARD_FPS_LIST.length; i++) {
        const std = STANDARD_FPS_LIST[i];
        if (Math.abs(clamped - std) / std <= 0.025) {
          return std;
        }
      }
      return Math.round(clamped * 100) / 100;
    }

    function getFrameDuration(video) {
      const fps = video && Number.isFinite(video._h2Fps) && video._h2Fps > 0
        ? video._h2Fps
        : DEFAULT_STEP_FPS;
      return 1 / fps;
    }

    function buildPackedTargets(video) {
      const lib = window.H2Library || {};
      const room = window.H2Room || {};
      const masterW = lib.MASTER_WIDTH || room.UPACK_MASTER_WIDTH || 5024;
      const masterH = lib.MASTER_HEIGHT || room.UPACK_MASTER_HEIGHT || 5312;
      const rects = (Array.isArray(lib.PACKED_WALL_RECTS) && lib.PACKED_WALL_RECTS.length)
        ? lib.PACKED_WALL_RECTS
        : (Array.isArray(room.UPACK_WALL_RECTS) ? room.UPACK_WALL_RECTS : []);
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
        const maxWallDim = lowResMode ? MAX_VIDEO_WALL_DIM_SD : MAX_VIDEO_WALL_DIM_HD;
        const maxSide = Math.max(dw, dh);
        if (maxSide > maxWallDim) {
          const ratio = maxWallDim / maxSide;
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
      const maxSkyW = lowResMode ? MAX_VIDEO_SKY_WIDTH_SD : MAX_VIDEO_SKY_WIDTH_HD;
      const maxSkyH = lowResMode ? MAX_VIDEO_SKY_HEIGHT_SD : MAX_VIDEO_SKY_HEIGHT_HD;
      let dw = srcW;
      let dh = srcH;
      if (dw > maxSkyW || dh > maxSkyH) {
        const ratio = Math.min(maxSkyW / dw, maxSkyH / dh);
        dw = Math.max(128, Math.round(dw * ratio));
        dh = Math.max(64, Math.round(dh * ratio));
      }
      const skyCanvas = document.createElement("canvas");
      skyCanvas.width = dw;
      skyCanvas.height = dh;
      const skyCtx = skyCanvas.getContext("2d");
      return { skyCanvas, skyCtx };
    }

    function supportsDirectPackedGpu() {
      return Boolean(renderer && typeof renderer.setPackedVideoSource === "function");
    }

    function getPackedLayout() {
      const lib = window.H2Library || {};
      const room = window.H2Room || {};
      const masterW = lib.MASTER_WIDTH || room.UPACK_MASTER_WIDTH || 5024;
      const masterH = lib.MASTER_HEIGHT || room.UPACK_MASTER_HEIGHT || 5312;
      const rects = (Array.isArray(lib.PACKED_WALL_RECTS) && lib.PACKED_WALL_RECTS.length)
        ? lib.PACKED_WALL_RECTS
        : (Array.isArray(room.UPACK_WALL_RECTS) ? room.UPACK_WALL_RECTS : []);
      return { masterW, masterH, rects };
    }

    function uploadPackedFrame(ch) {
      if (!ch || !ch.video || suspendedChannels.packed) return;
      if (ch.directGpu && renderer && typeof renderer.setPackedVideoSource === "function") {
        const layout = ch.packedLayout || getPackedLayout();
        renderer.setPackedVideoSource(ch.video, layout.rects, layout.masterW, layout.masterH);
        return;
      }
      if (!ch.wallCanvases || !ch.wallContexts || !ch.wallRects) return;
      for (let i = 0; i < ch.wallCanvases.length; i++) {
        const r = ch.wallRects[i];
        ch.wallContexts[i].drawImage(ch.video, r.sx, r.sy, r.sw, r.sh, 0, 0, r.dw, r.dh);
        if (renderer && typeof renderer.setWallTextureSource === "function") {
          renderer.setWallTextureSource(i, ch.wallCanvases[i]);
        }
      }
    }

    function uploadSkyFrame(ch) {
      if (!ch || !ch.video || suspendedChannels.sky) return;
      if (ch.directGpu && renderer && typeof renderer.setSkyTextureSource === "function") {
        renderer.setSkyTextureSource(ch.video);
        return;
      }
      if (!ch.skyCanvas || !ch.skyCtx) return;
      ch.skyCtx.drawImage(ch.video, 0, 0, ch.skyCanvas.width, ch.skyCanvas.height);
      if (renderer && typeof renderer.setSkyTextureSource === "function") {
        renderer.setSkyTextureSource(ch.skyCanvas);
      }
    }

    function setLowResMode(enabled) {
      const next = Boolean(enabled);
      if (next === lowResMode) return false;
      lowResMode = next;
      if (channels.packed && channels.packed.video && !channels.packed.directGpu) {
        const targets = buildPackedTargets(channels.packed.video);
        channels.packed.wallCanvases = targets.wallCanvases;
        channels.packed.wallContexts = targets.wallContexts;
        channels.packed.wallRects = targets.wallRects;
        channels.packed.dirty = true;
      }
      if (channels.sky && channels.sky.video && !channels.sky.directGpu) {
        const skyTarget = buildSkyTarget(channels.sky.video);
        channels.sky.skyCanvas = skyTarget.skyCanvas;
        channels.sky.skyCtx = skyTarget.skyCtx;
        channels.sky.dirty = true;
      }
      return true;
    }

    function isLowResMode() {
      return lowResMode;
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
      const onFrame = (_now, metadata) => {
        if (channels[kind] !== ch) return;
        ch.dirty = true;
        if (
          metadata &&
          !ch.video.paused &&
          Number.isFinite(metadata.mediaTime) &&
          Number.isFinite(metadata.presentedFrames)
        ) {
          if (ch.lastMediaTime !== null && ch.lastPresentedFrames !== null) {
            const dt = metadata.mediaTime - ch.lastMediaTime;
            const df = metadata.presentedFrames - ch.lastPresentedFrames;
            if (df >= 1 && df <= 4 && dt > 0.004 && dt < 0.5) {
              ch.fpsSamples.push(df / dt);
              if (ch.fpsSamples.length > 15) ch.fpsSamples.shift();
              if (ch.fpsSamples.length >= 3) {
                const sorted = ch.fpsSamples.slice().sort((a, b) => a - b);
                const median = sorted[Math.floor(sorted.length / 2)];
                ch.video._h2Fps = snapDetectedFps(median);
              }
            }
          }
          ch.lastMediaTime = metadata.mediaTime;
          ch.lastPresentedFrames = metadata.presentedFrames;
        } else {
          ch.lastMediaTime = null;
          ch.lastPresentedFrames = null;
        }
        ch.rvfcId = ch.video.requestVideoFrameCallback(onFrame);
      };
      ch.rvfcId = ch.video.requestVideoFrameCallback(onFrame);
    }

    function updatePlaybarVisibility() {
      const hasAny = Boolean(channels.packed || channels.sky);
      const visible = hasAny && playbarVisible;
      if (playbarEl) {
        playbarEl.classList.toggle("open", visible);
        playbarEl.setAttribute("aria-hidden", visible ? "false" : "true");
      }
      document.body.classList.toggle("video-playbar-open", visible);
    }

    function setPlaybarVisible(visible) {
      playbarVisible = Boolean(visible);
      updatePlaybarVisibility();
    }

    function isPlaybarVisible() {
      return playbarVisible;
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
      syncFocusArrowUi();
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
      const resetStepTimeForVideo = () => {
        if (channels.packed && channels.packed.video === video) channels.packed.stepTime = null;
        if (channels.sky && channels.sky.video === video) channels.sky.stepTime = null;
      };
      const syncIfFocused = () => {
        const active = getFocused();
        if (active && active.video === video) syncPlaybarUi();
      };

      video.addEventListener("seeked", () => {
        if (!video.seeking) resetStepTimeForVideo();
        markDirtyForVideo();
        syncIfFocused();
      });
      video.addEventListener("loadeddata", markDirtyForVideo);
      video.addEventListener("play", () => {
        resetStepTimeForVideo();
        syncIfFocused();
      });
      video.addEventListener("pause", syncIfFocused);
      video.addEventListener("ended", syncIfFocused);
      video.addEventListener("ratechange", syncIfFocused);
      video.addEventListener("volumechange", syncIfFocused);
      video.addEventListener("loadedmetadata", syncIfFocused);
      video.addEventListener("durationchange", syncIfFocused);
    }

    const autoplayMutedVideos = new Set();
    let gestureUnmuteBound = false;

    function unmuteAutoplayVideosOnGesture(e) {
      if (muteBtn && e && e.target && muteBtn.contains(e.target)) return;
      if (autoplayMutedVideos.size === 0) return;
      autoplayMutedVideos.forEach((v) => {
        if (!v) return;
        v.muted = false;
      });
      autoplayMutedVideos.clear();
      syncPlaybarUi();
    }

    function bindGestureUnmute() {
      if (gestureUnmuteBound) return;
      gestureUnmuteBound = true;
      const opts = { capture: true, passive: true };
      window.addEventListener("pointerdown", unmuteAutoplayVideosOnGesture, opts);
      window.addEventListener("keydown", unmuteAutoplayVideosOnGesture, opts);
      window.addEventListener("touchstart", unmuteAutoplayVideosOnGesture, opts);
    }

    function playVideoSafely(video) {
      if (!video) return;
      try {
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch((err) => {
            if (!video.muted && err && err.name === "NotAllowedError") {
              video.muted = true;
              autoplayMutedVideos.add(video);
              bindGestureUnmute();
              syncPlaybarUi();
              try {
                const retry = video.play();
                if (retry && typeof retry.catch === "function") retry.catch(() => {});
              } catch (_) {}
            }
          });
        }
      } catch (_) {}
    }

    function loadVideoFile(file, onLoaded, onErrorCb) {
      if (!file) {
        if (typeof onErrorCb === "function") onErrorCb();
        return;
      }
      if (!isVideoFile(file)) {
        if (typeof showToast === "function") {
          showToast("Format vidéo non supporté. Choisissez un fichier MP4, WebM ou MOV.");
        }
        if (typeof onErrorCb === "function") onErrorCb();
        return;
      }

      const objUrl = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.muted = false;
      video.defaultMuted = false;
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
        if (typeof onErrorCb === "function") onErrorCb();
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
      video.muted = false;
      video.defaultMuted = false;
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
      if (kind === "packed" && renderer && typeof renderer.setPackedVideoSource === "function") {
        renderer.setPackedVideoSource(null);
      }
      channels[kind] = null;
    }

    function setChannelVideo(kind, entry, opts) {
      if (!entry || !entry.video) return;
      if (kind !== "packed" && kind !== "sky") return;
      const shouldAutoPlay = !(opts && opts.autoPlay === false);

      const prev = channels[kind];
      if (prev && prev.entry === entry) {
        cancelChannelRvfc(prev);
        prev.dirty = true;
        scheduleChannelRvfc(kind, prev);
        if (shouldAutoPlay) {
          playVideoSafely(prev.video);
        }
        focusedChannel = kind;
        syncPlaybarUi();
        return;
      }
      if (prev && prev.entry !== entry) {
        stopChannel(kind);
      }

      const video = entry.video;
      attachVideoListeners(video);

      const directGpu = supportsDirectPackedGpu();
      const ch = {
        entry,
        video,
        dirty: true,
        lastTime: -1,
        rvfcId: null,
        lastMediaTime: null,
        lastPresentedFrames: null,
        fpsSamples: [],
        stepTime: null,
        directGpu,
        packedLayout: null,
        wallCanvases: null,
        wallContexts: null,
        wallRects: null,
        skyCanvas: null,
        skyCtx: null
      };

      if (kind === "packed") {
        if (directGpu) {
          ch.packedLayout = getPackedLayout();
        } else {
          const targets = buildPackedTargets(video);
          ch.wallCanvases = targets.wallCanvases;
          ch.wallContexts = targets.wallContexts;
          ch.wallRects = targets.wallRects;
        }
        if (video.readyState >= 2) {
          uploadPackedFrame(ch);
          ch.dirty = false;
          ch.lastTime = video.currentTime;
        }
      } else {
        if (!directGpu) {
          const skyTarget = buildSkyTarget(video);
          ch.skyCanvas = skyTarget.skyCanvas;
          ch.skyCtx = skyTarget.skyCtx;
        }
        if (video.readyState >= 2) {
          if (typeof setBaseSkySource === "function") {
            setBaseSkySource(directGpu ? video : ch.skyCanvas);
          }
          uploadSkyFrame(ch);
          ch.dirty = false;
          ch.lastTime = video.currentTime;
        }
      }

      channels[kind] = ch;
      scheduleChannelRvfc(kind, ch);

      if (shouldAutoPlay) {
        playVideoSafely(video);
      }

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
        autoplayMutedVideos.delete(entry.video);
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
      if (pCh && pCh.video && pCh.video.readyState >= 2 && !suspendedChannels.packed) {
        const wallsVisible = !(renderer && renderer.state && renderer.state.wallAlpha <= 0.001);
        if (!wallsVisible) {
          pCh.dirty = true;
        } else {
          const v = pCh.video;
          if (pCh.dirty || v.currentTime !== pCh.lastTime) {
            uploadPackedFrame(pCh);
            pCh.dirty = false;
            pCh.lastTime = v.currentTime;
          }
        }
      }

      const sCh = channels.sky;
      if (sCh && sCh.video && sCh.video.readyState >= 2 && !suspendedChannels.sky) {
        const skyVisible = !(renderer && renderer.state && renderer.state.skyAlpha <= 0.001);
        if (!skyVisible) {
          sCh.dirty = true;
        } else {
          const v = sCh.video;
          const cloudBwActive = Boolean(brume && brume.params && brume.params.useCloudBw);
          if (!cloudBwActive && (sCh.dirty || v.currentTime !== sCh.lastTime)) {
            uploadSkyFrame(sCh);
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
          playVideoSafely(active.video);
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
          active.stepTime = null;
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
        autoplayMutedVideos.delete(active.video);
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

    function stepFocusedVideo(delta) {
      const active = getFocused();
      if (!active || !active.video || active.video.readyState < 1) return false;
      const video = active.video;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      if (dur <= 0) return false;

      if (!video.paused && !video.ended) {
        try {
          video.pause();
        } catch (_) {}
      }

      const frameDur = getFrameDuration(video);
      const eps = Math.min(0.002, frameDur * 0.12);
      const baseTime = video.seeking && active.stepTime !== null
        ? active.stepTime
        : (Number.isFinite(video.currentTime) ? video.currentTime : 0);

      const maxFrame = Math.max(0, Math.floor((dur - 0.0005) / frameDur));
      const currentFrame = Math.floor((baseTime + 0.0005) / frameDur);
      let nextFrame = currentFrame + delta;
      if (nextFrame < 0) {
        nextFrame = video.loop ? maxFrame : 0;
      } else if (nextFrame > maxFrame) {
        nextFrame = video.loop ? 0 : maxFrame;
      }

      let targetTime = nextFrame === 0 ? 0 : nextFrame * frameDur + eps;
      if (targetTime >= dur) {
        targetTime = Math.max(0, dur - Math.min(0.002, frameDur * 0.25));
      } else {
        targetTime = Math.max(0, Math.min(dur, targetTime));
      }

      active.stepTime = targetTime;
      try {
        video.currentTime = targetTime;
      } catch (_) {
        return false;
      }
      active.dirty = true;
      if (timeCurrEl) timeCurrEl.textContent = formatTime(targetTime);
      if (seekSlider) {
        seekSlider.value = String(Math.round((targetTime / dur) * 1000));
      }
      syncPlaybarUi();
      return true;
    }

    if (focusArrowInput) {
      focusArrowInput.addEventListener("change", () => {
        focusArrowEnabled = Boolean(focusArrowInput.checked);
        syncFocusArrowUi();
        if (focusArrowEnabled) {
          const skyFocusToggle = document.getElementById("library-sky-focus-arrow");
          if (skyFocusToggle && skyFocusToggle.checked) {
            skyFocusToggle.checked = false;
            skyFocusToggle.dispatchEvent(new Event("change"));
          }
          const montageFocusToggle = document.getElementById("montage-focus-arrow");
          if (montageFocusToggle && montageFocusToggle.checked) {
            montageFocusToggle.checked = false;
            montageFocusToggle.dispatchEvent(new Event("change"));
          }
        }
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!focusArrowEnabled) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const target = e.target;
      if (target && target.nodeType === 1) {
        const tag = (target.tagName || "").toUpperCase();
        if (tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return;
        if (tag === "INPUT" && target !== seekSlider) {
          const itype = String(target.type || "").toLowerCase();
          if (itype !== "checkbox" && itype !== "button" && itype !== "submit" && itype !== "radio") {
            return;
          }
        }
      }
      if (stepFocusedVideo(e.key === "ArrowRight" ? 1 : -1)) {
        e.preventDefault();
        e.stopPropagation();
      }
    });

    function getChannelEntry(kind) {
      const ch = channels[kind];
      return ch ? ch.entry : null;
    }

    function syncChannelPlayback(kind, localTimeSec, shouldPlay, forceSeek, playbackRate) {
      const ch = channels[kind];
      if (!ch || !ch.video || ch.video.readyState < 1) return;
      const v = ch.video;
      const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
      let target = Math.max(0, Number(localTimeSec) || 0);
      if (dur > 0) {
        target = v.loop ? (target % dur) : Math.min(Math.max(0, dur - 0.001), target);
      }
      const rate = (typeof playbackRate === "number" && Number.isFinite(playbackRate)) ? playbackRate : 1.0;
      const isFrozen = rate <= 0.0001;
      const diff = target - (v.currentTime || 0);
      const absDiff = Math.abs(diff);

      if (shouldPlay && !isFrozen) {
        const baseRate = Math.max(0.0625, Math.min(16.0, rate));
        const rateScale = Math.max(1.0, baseRate);
        if (!v.seeking) {
          if (absDiff > 0.6 * rateScale) {
            try {
              v.playbackRate = baseRate;
              v.currentTime = target;
              ch.dirty = true;
            } catch (_) {}
          } else if (absDiff > 0.12 * rateScale) {
            try {
              v.playbackRate = Math.max(0.0625, Math.min(16.0, baseRate * (diff > 0 ? 1.04 : 0.96)));
            } catch (_) {}
          } else if (Math.abs((v.playbackRate || 1.0) - baseRate) > 0.005) {
            try {
              v.playbackRate = baseRate;
            } catch (_) {}
          }
        }
        if (v.paused || v.ended) {
          playVideoSafely(v);
        }
      } else {
        if (Math.abs((v.playbackRate || 1.0) - 1.0) > 0.005) {
          try {
            v.playbackRate = 1.0;
          } catch (_) {}
        }
        const tol = (forceSeek || isFrozen) ? 0.004 : 0.35;
        if (absDiff > tol) {
          try {
            v.currentTime = target;
            ch.dirty = true;
          } catch (_) {}
        } else if (forceSeek) {
          ch.dirty = true;
        }
        if (!v.paused) {
          try {
            v.pause();
          } catch (_) {}
        }
      }
      syncPlaybarUi();
    }

    function setChannelRenderSuspended(kind, suspended) {
      if (kind !== "packed" && kind !== "sky") return;
      const next = Boolean(suspended);
      if (suspendedChannels[kind] === next) return;
      suspendedChannels[kind] = next;
      if (kind === "packed" && next && renderer && typeof renderer.setPackedVideoSource === "function") {
        renderer.setPackedVideoSource(null);
      }
      if (!next && channels[kind]) {
        channels[kind].dirty = true;
      }
    }

    function getChannelFps(kind) {
      const ch = channels[kind];
      if (ch && ch.video && Number.isFinite(ch.video._h2Fps) && ch.video._h2Fps > 0) {
        return ch.video._h2Fps;
      }
      return DEFAULT_STEP_FPS;
    }

    function flushChannel(kind) {
      const ch = channels[kind];
      if (!ch || !ch.video || ch.video.readyState < 2 || suspendedChannels[kind]) return false;
      const v = ch.video;
      if (kind === "packed") {
        uploadPackedFrame(ch);
        ch.dirty = false;
        ch.lastTime = v.currentTime;
        return true;
      }
      if (kind === "sky") {
        const cloudBwActive = Boolean(brume && brume.params && brume.params.useCloudBw);
        if (!cloudBwActive) {
          uploadSkyFrame(ch);
        }
        ch.dirty = false;
        ch.lastTime = v.currentTime;
        return true;
      }
      return false;
    }

    syncFocusArrowUi();
    updatePlaybarVisibility();

    return {
      loadVideoFile,
      loadVideoUrl,
      setChannelVideo,
      clearChannelVideo,
      disposeVideoEntry,
      getChannelEntry,
      syncChannelPlayback,
      setChannelRenderSuspended,
      getChannelFps,
      flushChannel,
      tick,
      syncPlaybarUi,
      setPlaybarVisible,
      isPlaybarVisible,
      setLowResMode,
      isLowResMode
    };
  };
})();
