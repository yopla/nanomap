// Compteur FPS léger (zéro allocation par frame) avec moyenne glissante sur 450 ms.
(function () {
  window.initH2Fps = function initH2Fps(initialVisible, initialEngineLabel) {
    const badge = document.getElementById("h2-fps-badge");
    let visible = initialVisible === true;
    let engineLabel = initialEngineLabel || "WebGL 2";
    let frames = 0;
    let windowStart = performance.now();
    let currentFps = 0;
    let currentMs = 0;

    function updateBadge() {
      if (!badge) return;
      badge.classList.toggle("hidden", !visible);
      if (!visible) return;
      if (currentFps > 0) {
        badge.textContent = engineLabel + " • " + currentFps + " FPS (" + currentMs.toFixed(1) + " ms)";
      } else {
        badge.textContent = engineLabel + " • … FPS";
      }
    }

    function tick(now) {
      frames += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 450) {
        currentFps = Math.round((frames * 1000) / elapsed);
        currentMs = elapsed / frames;
        frames = 0;
        windowStart = now;
        updateBadge();
      }
    }

    function setVisible(nextVisible) {
      visible = Boolean(nextVisible);
      updateBadge();
    }

    function isVisible() {
      return visible;
    }

    function setEngineLabel(label) {
      engineLabel = label || engineLabel;
      updateBadge();
    }

    function getFps() {
      return currentFps;
    }

    function getFrameMs() {
      return currentMs;
    }

    updateBadge();

    return {
      tick,
      setVisible,
      isVisible,
      setEngineLabel,
      getFps,
      getFrameMs
    };
  };
})();
