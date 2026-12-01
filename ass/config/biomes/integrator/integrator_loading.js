// Écran de pré-chargement du biome Intégrateur (config/biomes/integrator/integrator_loading.js)
(function () {
  window.AssemblageBiomeIntegrator = window.AssemblageBiomeIntegrator || {};
  window.AssemblageBiomeIntegrator.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "integrator",
    keys: ["integrator/biome_integrator", "biome_integrator"],
    icon: "🗺️",
    title: "Monde Intégré",
    message: "Assemblage des régions de biomes, des ressources et du réseau d'atterrissage…",
    defaultStatus: "Chargement…",
    accent: "#5cebc9",
    overlayBg: "rgba(8, 12, 24, 0.64)",
    cardBg: "rgba(14, 22, 38, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.68), 0 0 28px rgba(92, 235, 201, 0.28)",
    textColor: "#ecfdf5",
    msgColor: "rgba(207, 250, 254, 0.88)",
    pillBg: "rgba(92, 235, 201, 0.14)",
    pillBorder: "rgba(92, 235, 201, 0.45)",
    pillText: "#a7f3d0",
    spinnerTrack: "rgba(92, 235, 201, 0.22)",
    spinnerColor: "#5cebc9",
  });
})();
