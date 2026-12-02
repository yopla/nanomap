// Écran de pré-chargement du biome AstroPark (config/biomes/astropark/astropark_loading.js)
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});
  A.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "astropark",
    keys: ["astropark/biome_astropark", "biome_astropark"],
    icon: "🎡",
    title: "AstroPark",
    message: "Allumage des lanternes cosmiques et ouverture des portes aux voyageurs des étoiles…",
    defaultStatus: "Chargement…",
    accent: "#38f2d4",
    overlayBg: "rgba(13, 16, 38, 0.72)",
    cardBg: "rgba(22, 29, 58, 0.96)",
    cardShadow: "0 18px 48px rgba(8, 10, 26, 0.75), 0 0 32px rgba(56, 242, 212, 0.28)",
    textColor: "#fffbeb",
    msgColor: "rgba(224, 247, 255, 0.9)",
    pillBg: "rgba(56, 242, 212, 0.14)",
    pillBorder: "rgba(56, 242, 212, 0.55)",
    pillText: "#8cfbf0",
    spinnerTrack: "rgba(255, 209, 102, 0.24)",
    spinnerColor: "#ffd166",
  });
})();
