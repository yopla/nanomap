// Écran de pré-chargement du biome Donjon du Folklore
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});
  DF.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "df",
    keys: ["donjon_folklore/biome_donjon_folklore", "biome_donjon_folklore"],
    icon: "🏰",
    title: "Donjon du Folklore",
    message: "Creusement des cavernes initiales, préparation des 12 pièces et éveil des 20 êtres mythiques…",
    defaultStatus: "Chargement…",
    accent: "#c084fc",
    titleColor: "#e9d5ff",
    maxWidth: 430,
    overlayBg: "rgba(10, 8, 18, 0.68)",
    cardBg: "rgba(20, 16, 34, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.7), 0 0 30px rgba(192, 132, 252, 0.3)",
    textColor: "#faf5ff",
    msgColor: "rgba(233, 213, 255, 0.85)",
    pillBg: "rgba(192, 132, 252, 0.16)",
    pillBorder: "rgba(192, 132, 252, 0.45)",
    pillText: "#f3e8ff",
    spinnerTrack: "rgba(192, 132, 252, 0.25)",
    spinnerColor: "#fbbf24",
  });
})();
