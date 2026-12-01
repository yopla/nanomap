// Cadre de pré-chargement sur fond transparent pour le biome La Décharge (Dump).
// Chargé en priorité (data-preload="true") avant les autres modules du biome.
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  D.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "dump",
    keys: ["dump/biome_dump", "biome_dump"],
    icon: "♻️",
    title: "La Décharge",
    titlePrefix: "Chargement : ",
    message: "Décharge géante parsemée de 40 zones de jouets interactifs et de décors tactiles.",
    defaultStatus: "Chargement des jouets interactifs…",
    accent: "#f59e0b",
    titleColor: "#fffbeb",
    titleUppercase: false,
    titleWeight: 800,
    titleLetterSpacing: "0.3px",
    borderRadius: 20,
    iconSize: 40,
    overlayBg: "rgba(14, 12, 18, 0.58)",
    cardBg: "rgba(20, 17, 24, 0.92)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.48), 0 0 28px rgba(245, 158, 11, 0.24)",
    textColor: "#fef3c7",
    msgSize: 13.5,
    msgColor: "rgba(254, 243, 199, 0.9)",
    msgMaxWidth: 340,
    pillBg: "rgba(245, 158, 11, 0.14)",
    pillBorder: "rgba(245, 158, 11, 0.44)",
    pillText: "var(--bl-accent)",
    spinnerTrack: "rgba(245, 158, 11, 0.28)",
    useCssAccentVar: true,
    dynamicFromBiome: true,
    useBiomeDescription: true,
    animated: true,
  });
})();
