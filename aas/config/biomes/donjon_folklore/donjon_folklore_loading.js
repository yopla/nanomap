// Écran de pré-chargement du biome La mine
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});
  DF.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "df",
    keys: ["donjon_folklore/biome_donjon_folklore", "biome_donjon_folklore"],
    icon: "☢️",
    title: "L'Abri Souterrain",
    message: "Creusement de l'abri, mise en route des filtres et liaison avec le Conseil des survivants…",
    defaultStatus: "Chargement…",
    accent: "#f59e0b",
    titleColor: "#fef3c7",
    maxWidth: 430,
    overlayBg: "rgba(12, 14, 20, 0.72)",
    cardBg: "rgba(20, 24, 34, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.72), 0 0 30px rgba(245, 158, 11, 0.28)",
    textColor: "#f8fafc",
    msgColor: "rgba(254, 243, 199, 0.85)",
    pillBg: "rgba(245, 158, 11, 0.16)",
    pillBorder: "rgba(245, 158, 11, 0.5)",
    pillText: "#fef3c7",
    spinnerTrack: "rgba(245, 158, 11, 0.24)",
    spinnerColor: "#38bdf8",
  });
})();
