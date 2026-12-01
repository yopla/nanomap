// Écran de pré-chargement du biome Cratère Helldive (config/biomes/helldive/helldive_loading.js)
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});
  H.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "helldive",
    keys: ["helldive/biome_helldive", "biome_helldive"],
    icon: "☄️",
    title: "Cratère Helldive",
    message: "Calibrage du télescope orbital et préparation de l'armurerie…",
    defaultStatus: "Déploiement…",
    accent: "#ffb703",
    borderRadius: 16,
    iconSize: 40,
    titleSize: 18,
    overlayBg: "rgba(8, 6, 10, 0.48)",
    cardBg: "rgba(18, 14, 16, 0.92)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(255, 183, 3, 0.25)",
    textColor: "#fff6e5",
    msgColor: "rgba(255, 240, 215, 0.88)",
    pillBg: "rgba(255, 183, 3, 0.14)",
    pillBorder: "rgba(255, 183, 3, 0.45)",
    pillText: "#ffd166",
    spinnerTrack: "rgba(255, 183, 3, 0.25)",
    spinnerColor: "#ffb703",
  });
})();
