// Écran de pré-chargement du biome Titanosaure FTL
(function () {
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});
  TF.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "tf",
    keys: ["titanosaure_ftl/biome_titanosaure_ftl", "biome_titanosaure_ftl"],
    icon: "🦕",
    title: "Titanosaure FTL",
    message: "Harnachement de la citadelle dorsale, réveil du réacteur et briefing des petits dinosaures…",
    defaultStatus: "Chargement…",
    accent: "#38bdf8",
    titleColor: "#7dd3fc",
    maxWidth: 440,
    iconSize: 46,
    overlayBg: "rgba(8, 13, 24, 0.72)",
    cardBg: "rgba(13, 21, 38, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.75), 0 0 32px rgba(56, 189, 248, 0.28)",
    textColor: "#f0f9ff",
    msgColor: "rgba(224, 242, 254, 0.86)",
    pillBg: "rgba(56, 189, 248, 0.16)",
    pillBorder: "rgba(56, 189, 248, 0.45)",
    pillText: "#e0f2fe",
    spinnerTrack: "rgba(56, 189, 248, 0.25)",
    spinnerColor: "#fbbf24",
  });
})();
