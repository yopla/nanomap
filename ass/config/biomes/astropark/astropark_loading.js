// Écran de pré-chargement du biome AstroPark Tycoon (config/biomes/astropark/astropark_loading.js)
(function () {
  const A = (window.AstroParkBiome = window.AstroParkBiome || {});
  A.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "astropark",
    keys: ["astropark/biome_astropark", "biome_astropark"],
    icon: "🎡",
    title: "AstroPark Tycoon",
    message: "Ouverture des portails, préparation des 20 plans et accueil des visiteurs…",
    defaultStatus: "Chargement…",
    accent: "#ffb703",
    overlayBg: "rgba(8, 14, 18, 0.58)",
    cardBg: "rgba(14, 24, 30, 0.95)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(255, 183, 3, 0.28)",
    textColor: "#fffbeb",
    msgColor: "rgba(254, 243, 199, 0.88)",
    pillBg: "rgba(255, 183, 3, 0.14)",
    pillBorder: "rgba(255, 183, 3, 0.45)",
    pillText: "#fde68a",
    spinnerTrack: "rgba(255, 183, 3, 0.25)",
    spinnerColor: "#ffb703",
  });
})();
