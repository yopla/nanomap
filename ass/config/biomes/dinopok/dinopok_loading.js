// Écran de pré-chargement du biome Jurassik Décalé (config/biomes/dinopok/dinopok_loading.js)
(function () {
  const D = (window.DinopokBiome = window.DinopokBiome || {});
  D.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "dinopok",
    keys: ["dinopok/biome_dinopok", "biome_dinopok"],
    icon: "🦖",
    title: "Jurassik Décalé",
    message: "Éclosion des 20 dinosaures et sculpture des gouffres…",
    defaultStatus: "Chargement…",
    accent: "#4ade80",
    overlayBg: "rgba(10, 16, 14, 0.56)",
    cardBg: "rgba(18, 28, 24, 0.94)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(74, 222, 128, 0.28)",
    textColor: "#ecfdf5",
    msgColor: "rgba(220, 252, 231, 0.88)",
    pillBg: "rgba(74, 222, 128, 0.14)",
    pillBorder: "rgba(74, 222, 128, 0.45)",
    pillText: "#86efac",
    spinnerTrack: "rgba(74, 222, 128, 0.25)",
    spinnerColor: "#4ade80",
  });
})();
