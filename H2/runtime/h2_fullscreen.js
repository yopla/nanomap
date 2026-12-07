// Gestion du bouton Plein écran (masqué automatiquement sur iPhone / iOS sans Fullscreen DOM).
(function () {
  window.initH2Fullscreen = function initH2Fullscreen(showToast) {
    const fsBtn = document.getElementById("fullscreen-btn");
    const fsIconEnter = document.getElementById("fs-icon-enter");
    const fsIconExit = document.getElementById("fs-icon-exit");
    const fsPauseOverlay = document.getElementById("fs-pause-overlay");
    const btnResumeHere = document.getElementById("btn-resume-here");
    const btnFallbackLink = document.getElementById("btn-fallback-fs-link");
    let screenWakeLock = null;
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

    async function requestWakeLock() {
      if (screenWakeLock || document.hidden) return;
      if (!("wakeLock" in navigator) || !navigator.wakeLock || typeof navigator.wakeLock.request !== "function") return;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        screenWakeLock = sentinel;
        sentinel.addEventListener("release", () => {
          if (screenWakeLock === sentinel) screenWakeLock = null;
        });
      } catch (_) {}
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

    if (btnResumeHere && fsPauseOverlay) {
      btnResumeHere.addEventListener("click", () => {
        fsPauseOverlay.classList.remove("open");
        if (activeBlobUrl) {
          try { URL.revokeObjectURL(activeBlobUrl); } catch (_) {}
          activeBlobUrl = null;
        }
      });
    }

    ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"].forEach((evt) => {
      document.addEventListener(evt, () => {
        updateIcons();
        requestWakeLock();
      });
    });

    window.addEventListener("pointerdown", requestWakeLock, { passive: true });
    updateIcons();

    return {
      isIPhoneDevice,
      isFullScreen,
      toggleFullScreen
    };
  };
})();
