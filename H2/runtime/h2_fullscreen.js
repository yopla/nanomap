// Gestion du bouton Plein écran (masqué automatiquement sur iPhone / iOS sans Fullscreen DOM) et anti-veille écran.
(function () {
  const SILENT_KEEP_AWAKE_MP4_DATA_URI = "data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMObW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAA+gAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAjl0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAA+gAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAPoAAAAAAABAAAAAAGxbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAAQABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABXG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAARxzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDAgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAe/+EAFmdCwB7ZHsBEAAADAAQAAAMACDxYuSABAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAABQwAAAUMAAAABhzdHRzAAAAAAAAAAEAAAABAABAAAAAABxzdHNjAAAAAAAAAAEAAAABAAAAAQAAAAEAAAAUc3RzegAAAAAAAAKGAAAAAQAAABRzdGNvAAAAAAAAAAEAAAM+AAAAYXVkdGEAAABZbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAsaWxzdAAAACSpdG9vAAAAHGRhdGEAAAABAAAAAExhdmY2MS43LjEwMAAAAAhmcmVlAAACjm1kYXQAAAJwBgX//2zcRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTY0IHIzMTA4IDMxZTE5ZjkgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDIzIC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MCByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj0xIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAADmWIhAV///8PRQABQt+A";

  window.initH2Fullscreen = function initH2Fullscreen(showToast) {
    const fsBtn = document.getElementById("fullscreen-btn");
    const fsIconEnter = document.getElementById("fs-icon-enter");
    const fsIconExit = document.getElementById("fs-icon-exit");
    const fsPauseOverlay = document.getElementById("fs-pause-overlay");
    const btnResumeHere = document.getElementById("btn-resume-here");
    const btnFallbackLink = document.getElementById("btn-fallback-fs-link");
    let screenWakeLock = null;
    let wakeLockRequestInFlight = false;
    let keepAwakeEnabled = true;
    let fallbackVideo = null;
    let fallbackVideoActive = false;
    let activeBlobUrl = null;

    function isIPhoneDevice() {
      const ua = navigator.userAgent || "";
      const platform = navigator.platform || "";
      if (/iPhone|iPod/i.test(ua) || /iPhone|iPod/i.test(platform)) return true;
      const docEl = document.documentElement;
      const hasDomFs = !!(
        docEl && (
          docEl.requestFullscreen ||
          docEl.webkitRequestFullscreen ||
          docEl.mozRequestFullScreen ||
          docEl.msRequestFullscreen
        )
      );
      if (navigator.maxTouchPoints > 1 && !hasDomFs) return true;
      return false;
    }

    if (fsBtn && isIPhoneDevice()) {
      fsBtn.style.display = "none";
    }

    function isFullScreen() {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
    }

    function updateIcons() {
      const active = isFullScreen();
      if (fsIconEnter) fsIconEnter.style.display = active ? "none" : "block";
      if (fsIconExit) fsIconExit.style.display = active ? "block" : "none";
    }

    function ensureFallbackVideo() {
      if (fallbackVideo) return fallbackVideo;
      if (typeof document === "undefined" || !document.createElement || !document.body) return null;
      try {
        const video = document.createElement("video");
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.playsInline = true;
        video.disablePictureInPicture = true;
        video.disableRemotePlayback = true;
        video.tabIndex = -1;
        video.setAttribute("muted", "");
        video.setAttribute("loop", "");
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("x-webkit-airplay", "deny");
        video.setAttribute("aria-hidden", "true");
        video.style.position = "fixed";
        video.style.width = "2px";
        video.style.height = "2px";
        video.style.left = "-10px";
        video.style.top = "-10px";
        video.style.opacity = "0.001";
        video.style.pointerEvents = "none";
        video.src = SILENT_KEEP_AWAKE_MP4_DATA_URI;
        document.body.appendChild(video);
        fallbackVideo = video;
        return fallbackVideo;
      } catch (_) {
        return null;
      }
    }

    function stopFallbackVideoWakeLock() {
      fallbackVideoActive = false;
      if (fallbackVideo) {
        try {
          if (typeof fallbackVideo.pause === "function") fallbackVideo.pause();
        } catch (_) {}
      }
    }

    function startFallbackVideoWakeLock() {
      if (!keepAwakeEnabled || isFallbackOverlayOpen() || document.hidden) return false;
      const video = ensureFallbackVideo();
      if (!video || typeof video.play !== "function") return false;
      if (!video.paused) {
        fallbackVideoActive = true;
        return true;
      }
      try {
        const ret = video.play();
        if (ret && typeof ret.then === "function") {
          ret.then(() => {
            if (!keepAwakeEnabled || isFallbackOverlayOpen() || document.hidden || screenWakeLock) {
              stopFallbackVideoWakeLock();
              return;
            }
            fallbackVideoActive = true;
          }).catch(() => {
            fallbackVideoActive = false;
          });
          return true;
        }
        fallbackVideoActive = !video.paused;
        return fallbackVideoActive;
      } catch (_) {
        fallbackVideoActive = false;
        return false;
      }
    }

    function isWakeLockActive() {
      return Boolean(screenWakeLock || (fallbackVideoActive && fallbackVideo && !fallbackVideo.paused));
    }

    function getWakeLockMode() {
      if (screenWakeLock) return "native";
      if (fallbackVideoActive && fallbackVideo && !fallbackVideo.paused) return "video";
      return "none";
    }

    async function requestWakeLock() {
      if (!keepAwakeEnabled || isFallbackOverlayOpen() || document.hidden) return;
      if (screenWakeLock || wakeLockRequestInFlight) return;
      const hasNative = typeof navigator !== "undefined"
        && "wakeLock" in navigator
        && navigator.wakeLock
        && typeof navigator.wakeLock.request === "function";
      if (!hasNative) {
        startFallbackVideoWakeLock();
        return;
      }
      wakeLockRequestInFlight = true;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (!keepAwakeEnabled || isFallbackOverlayOpen() || document.hidden) {
          try { await sentinel.release(); } catch (_) {}
          return;
        }
        screenWakeLock = sentinel;
        stopFallbackVideoWakeLock();
        if (typeof sentinel.addEventListener === "function") {
          sentinel.addEventListener("release", () => {
            if (screenWakeLock === sentinel) screenWakeLock = null;
          });
        }
      } catch (_) {
        // Repli silencieux si Wake Lock échoue (HTTP LAN, iframe ou avant geste utilisateur)
        startFallbackVideoWakeLock();
      } finally {
        wakeLockRequestInFlight = false;
      }
    }

    function releaseWakeLock() {
      const sentinel = screenWakeLock;
      screenWakeLock = null;
      if (sentinel) {
        try {
          const ret = sentinel.release();
          if (ret && typeof ret.catch === "function") ret.catch(() => {});
        } catch (_) {}
      }
      stopFallbackVideoWakeLock();
    }

    function setKeepAwakeEnabled(enabled) {
      keepAwakeEnabled = Boolean(enabled);
      if (keepAwakeEnabled) {
        requestWakeLock();
      } else {
        releaseWakeLock();
      }
      return keepAwakeEnabled;
    }

    function isKeepAwakeEnabled() {
      return keepAwakeEnabled;
    }

    function openFallbackTab() {
      let href = window.location.protocol !== "blob:" ? window.location.href : "";
      if (!href) {
        try {
          const html = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
          const blob = new Blob([html], { type: "text/html;charset=utf-8" });
          activeBlobUrl = URL.createObjectURL(blob);
          href = activeBlobUrl;
        } catch (_) {}
      }
      if (href) {
        try {
          const win = window.open(href, "_blank");
          if (win && fsPauseOverlay) {
            fsPauseOverlay.classList.add("open");
            releaseWakeLock();
            if (window.H2Studio && window.H2Studio.backNavigation) {
              window.H2Studio.backNavigation.syncHistoryGuard(true);
            }
          }
        } catch (_) {}
        if (btnFallbackLink) {
          btnFallbackLink.href = href;
          btnFallbackLink.style.display = "inline-block";
        }
      }
      if (typeof showToast === "function") {
        showToast("Plein écran bloqué ici — ouverture dans un onglet.");
      }
    }

    function toggleFullScreen() {
      if (isIPhoneDevice()) return;
      if (!isFullScreen()) {
        const docEl = document.documentElement;
        const fsAllowed = document.fullscreenEnabled || document.webkitFullscreenEnabled || document.mozFullScreenEnabled || document.msFullscreenEnabled;
        const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
        if (req && fsAllowed !== false) {
          try {
            const ret = req.call(docEl);
            if (ret && typeof ret.catch === "function") {
              ret.catch(() => openFallbackTab());
            }
          } catch (_) {
            openFallbackTab();
          }
        } else {
          openFallbackTab();
        }
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit) {
          try { exit.call(document); } catch (_) {}
        }
      }
    }

    if (fsBtn && !isIPhoneDevice()) {
      fsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFullScreen();
      });
    }

    function isFallbackOverlayOpen() {
      return Boolean(fsPauseOverlay && fsPauseOverlay.classList.contains("open"));
    }

    function closeFallbackOverlay() {
      if (fsPauseOverlay) fsPauseOverlay.classList.remove("open");
      if (activeBlobUrl) {
        try { URL.revokeObjectURL(activeBlobUrl); } catch (_) {}
        activeBlobUrl = null;
      }
      requestWakeLock();
    }

    if (btnResumeHere && fsPauseOverlay) {
      btnResumeHere.addEventListener("click", closeFallbackOverlay);
    }

    function ensureWakeLockOnUserGesture() {
      if (keepAwakeEnabled && !isFallbackOverlayOpen() && !document.hidden && !isWakeLockActive()) {
        requestWakeLock();
      }
    }

    ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"].forEach((evt) => {
      document.addEventListener(evt, () => {
        updateIcons();
        if (!document.hidden && !isFallbackOverlayOpen()) {
          requestWakeLock();
        }
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) releaseWakeLock();
      else requestWakeLock();
    });
    window.addEventListener("pageshow", () => {
      if (!document.hidden) requestWakeLock();
    });
    window.addEventListener("pagehide", releaseWakeLock);
    window.addEventListener("beforeunload", releaseWakeLock);

    window.addEventListener("pointerdown", ensureWakeLockOnUserGesture, { passive: true });
    window.addEventListener("touchstart", ensureWakeLockOnUserGesture, { passive: true });
    window.addEventListener("keydown", ensureWakeLockOnUserGesture, { passive: true });
    updateIcons();
    requestWakeLock();

    return {
      isIPhoneDevice,
      isFullScreen,
      toggleFullScreen,
      isFallbackOverlayOpen,
      closeFallbackOverlay,
      requestWakeLock,
      releaseWakeLock,
      setKeepAwakeEnabled,
      isKeepAwakeEnabled,
      isWakeLockActive,
      getWakeLockMode
    };
  };
})();
