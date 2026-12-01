// Écran de pré-chargement du biome Caldeira Volcanique — Dino Ways (config/biomes/dinodumb/dinodumb_loading.js)
(function () {
  const D = (window.DinoDumbBiome = window.DinoDumbBiome || {});
  D.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "dinodumb",
    keys: ["dinodumb/biome_dinodumb", "biome_dinodumb"],
    icon: "🌋",
    title: "Caldeira Volcanique — Dino Ways",
    message: "Préparation du volcan et des sauvetages Dino Ways…",
    defaultStatus: "Chargement…",
    accent: "#ff6a2b",
    borderWidth: 3,
    borderRadius: 22,
    iconSize: 46,
    titleSize: 20,
    overlayBg: "rgba(24, 12, 10, 0.62)",
    cardBg: "rgba(38, 22, 20, 0.95)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(255, 106, 43, 0.3)",
    textColor: "#fff8f0",
    msgSize: 13.5,
    msgColor: "rgba(255, 248, 240, 0.88)",
    pillBg: "rgba(255, 106, 43, 0.16)",
    pillBorder: "rgba(255, 106, 43, 0.5)",
    pillText: "#fed7aa",
    spinnerTrack: "rgba(255, 106, 43, 0.25)",
    spinnerColor: "#ff6a2b",
  });
})();
