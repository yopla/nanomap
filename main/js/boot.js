(function () {
  let booted = false;
  function finishBoot() {
    if (booted) return;
    booted = true;
    initTheme();
    initDiscoverySetting();
    initSpriteQuality();
    renderSettingsCinemaMeta();
    registerOfflineServiceWorker();
    bootGame();
    if (document.documentElement && document.documentElement.classList) {
      document.documentElement.classList.add("sssa-ready");
    }
    const splash = document.getElementById("boot-splash");
    if (splash) {
      setTimeout(() => {
        if (splash.parentNode) splash.remove();
      }, 360);
    }
  }

  const cssLinks = ["sssa-app-css", "sssa-coop-css"]
    .map((id) => document.getElementById(id))
    .filter((el) => el && el.media === "print" && el.dataset?.loaded !== "1");

  if (cssLinks.length > 0) {
    let remaining = cssLinks.length;
    const timer = setTimeout(() => {
      cssLinks.forEach((el) => { el.media = "all"; });
      finishBoot();
    }, 2500);
    const onOneDone = (el) => {
      el.media = "all";
      remaining -= 1;
      if (remaining <= 0) {
        clearTimeout(timer);
        finishBoot();
      }
    };
    cssLinks.forEach((el) => {
      const handler = () => onOneDone(el);
      el.addEventListener("load", handler, { once: true });
      el.addEventListener("error", handler, { once: true });
    });
  } else {
    finishBoot();
  }
})();
