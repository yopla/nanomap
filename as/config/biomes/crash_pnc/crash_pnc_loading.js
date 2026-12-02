// Écran de pré-chargement du biome Archipel des Épaves (config/biomes/crash_pnc/crash_pnc_loading.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});
  C.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "crash-pnc",
    keys: ["crash_pnc/biome_crash_pnc", "biome_crash_pnc", "epave_glitch"],
    icon: "🛸",
    title: "Archipel des Épaves",
    message: "Formation de l'archipel lunaire et localisation des deux épaves…",
    defaultStatus: "Préparation de l'archipel…",
    accent: "#9cc6ff",
    maxWidth: 460,
    overlayBg: "rgba(10, 14, 30, 0.78)",
    cardBg: "rgba(18, 25, 52, 0.97)",
    cardShadow: "0 18px 48px rgba(6, 10, 26, 0.78), 0 0 32px rgba(156, 198, 255, 0.28)",
    textColor: "#f0f7ff",
    iconFilter: "drop-shadow(-2px 0 #ff5c8a) drop-shadow(2px 0 #38f2e6)",
    titleLetterSpacing: "0.8px",
    titleGradient: "linear-gradient(90deg, #9cc6ff, #ff5c8a)",
    msgColor: "rgba(214, 232, 255, 0.92)",
    pillBg: "rgba(156, 198, 255, 0.14)",
    pillBorder: "rgba(156, 198, 255, 0.52)",
    pillText: "#dbeeff",
    spinnerTrack: "rgba(156, 198, 255, 0.24)",
    spinnerColor: "#9cc6ff",
    spinnerBorderRight: "#ff5c8a",
    dynamicFromBiome: true,
    useBiomeDescription: true,
    useCssAccentVar: true,
    showProgress: true,
    defaultDelayMs: 0,
    minVisibleMs: 320,
  });
})();
