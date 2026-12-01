// Cadre de pré-chargement sur fond transparent pour le biome Les Marais.
// Chargé en priorité (data-preload="true") avant les autres modules du biome.
(function () {
  const M = (window.MaraisBiome = window.MaraisBiome || {});
  M.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "marais",
    keys: ["marais/biome_marais", "biome_marais"],
    icon: "🪷",
    title: "Les Marais",
    titlePrefix: "Chargement : ",
    message: "Ce biome est particulièrement riche et peut prendre quelques secondes à charger. Merci de patienter…",
    defaultStatus: "Chargement des modules du biome…",
    accent: "#9be564",
    titleColor: "#f3fff6",
    titleUppercase: false,
    titleWeight: 800,
    titleLetterSpacing: "0.3px",
    borderRadius: 20,
    iconSize: 40,
    overlayBg: "rgba(8, 16, 12, 0.56)",
    cardBg: "rgba(11, 22, 18, 0.90)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.45), 0 0 28px rgba(155, 229, 100, 0.22)",
    textColor: "#eefcf4",
    msgSize: 13.5,
    msgColor: "rgba(226, 248, 232, 0.92)",
    msgMaxWidth: 340,
    pillBg: "rgba(155, 229, 100, 0.14)",
    pillBorder: "rgba(155, 229, 100, 0.42)",
    pillText: "var(--bl-accent)",
    spinnerTrack: "rgba(155, 229, 100, 0.28)",
    useCssAccentVar: true,
    dynamicFromBiome: true,
    animated: true,
    ensureOnUpdate: true,
  });
})();
