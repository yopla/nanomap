// Écran de pré-chargement du biome Jurassik Tactics
(function () {
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  JT.loading = window.AssemblageRuntime.registerBiomePreloader({
    id: "jt",
    keys: ["jurassik_tactics/biome_jurassik_tactics", "biome_jurassik_tactics"],
    icon: "♟️",
    title: "Jurassik Tactics",
    message: "Déploiement de la grille 20×20, placement des couverts XCOM et rassemblement des escadrons de dinosaures…",
    defaultStatus: "Chargement…",
    accent: "#f59e0b",
    titleColor: "#fbbf24",
    titleLetterSpacing: "0.7px",
    maxWidth: 440,
    iconSize: 46,
    overlayBg: "rgba(8, 12, 18, 0.76)",
    cardBg: "rgba(16, 22, 32, 0.96)",
    cardShadow: "0 18px 48px rgba(0, 0, 0, 0.78), 0 0 32px rgba(245, 158, 11, 0.28)",
    textColor: "#fef3c7",
    msgColor: "rgba(254, 243, 199, 0.86)",
    pillBg: "rgba(245, 158, 11, 0.16)",
    pillBorder: "rgba(245, 158, 11, 0.45)",
    pillText: "#fef3c7",
    spinnerTrack: "rgba(245, 158, 11, 0.25)",
    spinnerColor: "#38bdf8",
  });
})();
