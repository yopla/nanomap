// Écran de pré-chargement du biome Point & Click Épave Glitchée (config/biomes/crash_pnc/crash_pnc_loading.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});
  C.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "crash-pnc",
    keys: ["crash_pnc/biome_crash_pnc", "biome_crash_pnc"],
    icon: "🛸",
    title: "Épave Glitchée",
    message: "Initialisation des 3 caméras et stabilisation du signal…",
    defaultStatus: "Chargement…",
    accent: "#ff5c8a",
    maxWidth: 440,
    overlayBg: "rgba(11, 8, 20, 0.72)",
    cardBg: "rgba(20, 14, 34, 0.95)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.72), 0 0 32px rgba(255, 92, 138, 0.28), inset 0 0 18px rgba(56, 242, 230, 0.12)",
    textColor: "#f6ecff",
    iconFilter: "drop-shadow(-2px 0 #ff5c8a) drop-shadow(2px 0 #38f2e6)",
    titleLetterSpacing: "0.8px",
    titleGradient: "linear-gradient(90deg, #ff5c8a, #38f2e6)",
    msgColor: "rgba(235, 224, 255, 0.88)",
    pillBg: "rgba(56, 242, 230, 0.12)",
    pillBorder: "rgba(56, 242, 230, 0.45)",
    pillText: "#88fff5",
    spinnerTrack: "rgba(255, 92, 138, 0.25)",
    spinnerColor: "#ff5c8a",
    spinnerBorderRight: "#38f2e6",
  });
})();
