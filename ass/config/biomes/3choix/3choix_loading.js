// Écran de pré-chargement du biome 3 Choix (config/biomes/3choix/3choix_loading.js)
(function () {
  const T = (window.TroisChoixBiome = window.TroisChoixBiome || {});
  T.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "troischoix",
    keys: ["3choix/biome_3choix", "biome_3choix"],
    icon: "👑",
    title: "3 Choix — Le Conseil",
    message: "Convocation des conseillers et préparation des 50 décrets…",
    defaultStatus: "Chargement…",
    accent: "#f59e0b",
    titleColor: "#fbbf24",
    titleSize: 20,
    borderWidth: 3,
    borderRadius: 22,
    overlayBg: "rgba(12, 10, 28, 0.68)",
    cardBg: "rgba(20, 18, 42, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(245, 158, 11, 0.3)",
    textColor: "#fef3c7",
    msgSize: 13.5,
    msgColor: "rgba(254, 243, 199, 0.88)",
    pillBg: "rgba(245, 158, 11, 0.16)",
    pillBorder: "rgba(245, 158, 11, 0.5)",
    pillText: "#fde68a",
    spinnerTrack: "rgba(245, 158, 11, 0.25)",
    spinnerColor: "#f59e0b",
    iconSize: 46,
  });
})();
