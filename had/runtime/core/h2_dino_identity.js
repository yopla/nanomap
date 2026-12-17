// Identité dynamique de la page (favicon + titre H2-dinoscopique + tête du bouton alien).
// Note : le bouton #alien-action-btn s'appelle toujours « bouton alien », même lorsque sa tête affiche l'un des 7 dinos tirés au sort.
(function () {
  const PAGE_TITLE_PREFIX = "H2-dinoscopique";

  // 1 tête d'alien (par défaut) + 7 têtes de dinosaures différentes (viewBox 0 0 40 40).
  const HEAD_PRESETS = [
    {
      id: "alien",
      name: "Alien",
      svgBody:
        '<line x1="14.5" y1="14" x2="9.5" y2="6.5" stroke="#47b852" stroke-width="2.4" stroke-linecap="round" />' +
        '<circle cx="9.5" cy="6.5" r="3.1" fill="#d1ff6b" />' +
        '<line x1="25.5" y1="14" x2="30.5" y2="6.5" stroke="#47b852" stroke-width="2.4" stroke-linecap="round" />' +
        '<circle cx="30.5" cy="6.5" r="3.1" fill="#d1ff6b" />' +
        '<circle cx="20" cy="23.5" r="12.5" fill="#5cd661" stroke="#2f7d3a" stroke-width="1.2" />' +
        '<circle cx="17.8" cy="21" r="8.4" fill="rgba(128, 240, 122, 0.75)" />' +
        '<circle cx="15.2" cy="24.5" r="3.6" fill="#0f1424" />' +
        '<circle cx="24.8" cy="24.5" r="3.6" fill="#0f1424" />' +
        '<circle cx="14.1" cy="23.3" r="1.25" fill="rgba(255, 255, 255, 0.92)" />' +
        '<circle cx="23.7" cy="23.3" r="1.25" fill="rgba(255, 255, 255, 0.92)" />'
    },
    {
      id: "trex",
      name: "T-Rex",
      svgBody:
        '<path d="M8 29 C7 17 11 8 21 8 C30 8 34 12 34 18 C34 22 31 24 26 24 L20 24 L20 27 L29 27 C30 31 26 34 18 34 C11 34 8 32 8 29 Z" fill="#4cc453" stroke="#22662b" stroke-width="1.3" stroke-linejoin="round" />' +
        '<path d="M11 16 C12 11 16 9.5 22 9.5 C27 9.5 31 12 31.5 16 C27 14 16 14 11 16 Z" fill="rgba(162, 247, 134, 0.55)" />' +
        '<polygon points="22,24 24,27.3 26,24" fill="#ffffff" />' +
        '<polygon points="27,24 29,27.1 31,24" fill="#ffffff" />' +
        '<circle cx="19" cy="15.8" r="3.3" fill="#ffe659" stroke="#22662b" stroke-width="0.9" />' +
        '<circle cx="19.6" cy="15.8" r="1.7" fill="#0f1424" />' +
        '<circle cx="18.6" cy="14.9" r="0.8" fill="#ffffff" />' +
        '<circle cx="30.2" cy="14.2" r="1.1" fill="#22662b" />'
    },
    {
      id: "triceratops",
      name: "Tricératops",
      svgBody:
        '<path d="M6 21 C5 11 11 6 20 6 C29 6 35 11 34 21 C33 25 29 27 20 27 C11 27 7 25 6 21 Z" fill="#26b5a9" stroke="#145c58" stroke-width="1.3" />' +
        '<path d="M9 19 C9 12 14 9 20 9 C26 9 31 12 31 19" fill="none" stroke="#8ff5e8" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-linecap="round" />' +
        '<circle cx="20" cy="24.5" r="10.2" fill="#32cfc0" stroke="#145c58" stroke-width="1.2" />' +
        '<path d="M12.5 17.5 L8.5 7.5 L16 14.5 Z" fill="#fff6d6" stroke="#7d6e45" stroke-width="1" stroke-linejoin="round" />' +
        '<path d="M27.5 17.5 L31.5 7.5 L24 14.5 Z" fill="#fff6d6" stroke="#7d6e45" stroke-width="1" stroke-linejoin="round" />' +
        '<path d="M18.2 28.5 L20 22.5 L21.8 28.5 Z" fill="#fff6d6" stroke="#7d6e45" stroke-width="0.9" stroke-linejoin="round" />' +
        '<circle cx="15.3" cy="23.2" r="2.7" fill="#0f1424" />' +
        '<circle cx="24.7" cy="23.2" r="2.7" fill="#0f1424" />' +
        '<circle cx="14.5" cy="22.3" r="0.95" fill="#ffffff" />' +
        '<circle cx="23.9" cy="22.3" r="0.95" fill="#ffffff" />'
    },
    {
      id: "stegosaure",
      name: "Stégosaure",
      svgBody:
        '<polygon points="9,18 6,9 14,12" fill="#ff5c4d" stroke="#8a231c" stroke-width="1.1" stroke-linejoin="round" />' +
        '<polygon points="15,13 17,4 22,11" fill="#ff7a45" stroke="#8a231c" stroke-width="1.1" stroke-linejoin="round" />' +
        '<polygon points="22,13 27,6 28,14" fill="#ff5c4d" stroke="#8a231c" stroke-width="1.1" stroke-linejoin="round" />' +
        '<path d="M9 28 C9 18 14 12 22 13 C29 14 35 19 34 25 C33 30 27 33 18 33 C11 33 9 31 9 28 Z" fill="#f5a623" stroke="#8f530b" stroke-width="1.3" />' +
        '<ellipse cx="18" cy="20" rx="6.5" ry="4" fill="rgba(255, 224, 130, 0.55)" />' +
        '<circle cx="23.5" cy="21" r="3" fill="#0f1424" />' +
        '<circle cx="22.6" cy="20" r="1.05" fill="#ffffff" />' +
        '<path d="M27 28.2 Q30.5 29.2 32.5 26.8" fill="none" stroke="#8f530b" stroke-width="1.3" stroke-linecap="round" />' +
        '<circle cx="31.2" cy="22.2" r="1.1" fill="#8f530b" />'
    },
    {
      id: "diplodocus",
      name: "Diplodocus",
      svgBody:
        '<path d="M12 36 C11 29 11 20 13 14 C15 8 22 7 28 11 C33 14 35 19 33 23 C31 26 25 26 21 26 C20 30 20 33 21 36 Z" fill="#4da6ff" stroke="#1c5699" stroke-width="1.3" stroke-linejoin="round" />' +
        '<ellipse cx="19.5" cy="14" rx="5.5" ry="3.5" fill="rgba(173, 222, 255, 0.6)" />' +
        '<circle cx="15.5" cy="29" r="2" fill="#2b7de0" />' +
        '<circle cx="17.5" cy="33" r="1.4" fill="#2b7de0" />' +
        '<circle cx="22" cy="16.2" r="3.1" fill="#0f1424" />' +
        '<circle cx="21" cy="15.2" r="1.1" fill="#ffffff" />' +
        '<path d="M25.5 22.2 Q29 23.6 31.8 21.4" fill="none" stroke="#1c5699" stroke-width="1.3" stroke-linecap="round" />' +
        '<circle cx="29.8" cy="16.5" r="1.05" fill="#1c5699" />'
    },
    {
      id: "pterodactyle",
      name: "Ptérodactyle",
      svgBody:
        '<path d="M5 10 L22 14 L36 23 L21 25 L14 34 L12 22 Z" fill="#a855f7" stroke="#531f8c" stroke-width="1.3" stroke-linejoin="round" />' +
        '<path d="M21 15 L36 23 L21 24.5 Z" fill="#fbbf24" stroke="#925d08" stroke-width="1.1" stroke-linejoin="round" />' +
        '<path d="M8 12.2 L19 15 L15 18.5 Z" fill="rgba(221, 180, 255, 0.65)" />' +
        '<circle cx="19.2" cy="18.8" r="2.9" fill="#0f1424" />' +
        '<circle cx="18.4" cy="17.9" r="1" fill="#ffffff" />' +
        '<line x1="23" y1="21.2" x2="32.5" y2="23" stroke="#925d08" stroke-width="1" stroke-linecap="round" />'
    },
    {
      id: "ankylosaure",
      name: "Ankylosaure",
      svgBody:
        '<polygon points="9,15 4,10 13,11" fill="#fde68a" stroke="#7c2d12" stroke-width="1" stroke-linejoin="round" />' +
        '<polygon points="31,15 36,10 27,11" fill="#fde68a" stroke="#7c2d12" stroke-width="1" stroke-linejoin="round" />' +
        '<polygon points="8,26 3,29 11,30" fill="#fde68a" stroke="#7c2d12" stroke-width="1" stroke-linejoin="round" />' +
        '<polygon points="32,26 37,29 29,30" fill="#fde68a" stroke="#7c2d12" stroke-width="1" stroke-linejoin="round" />' +
        '<rect x="9" y="12" width="22" height="21" rx="8.5" fill="#ef5350" stroke="#7f1d1d" stroke-width="1.3" />' +
        '<path d="M12 18 Q20 14 28 18" fill="none" stroke="#fca5a5" stroke-width="2" stroke-linecap="round" />' +
        '<circle cx="15.2" cy="23.5" r="2.9" fill="#0f1424" />' +
        '<circle cx="24.8" cy="23.5" r="2.9" fill="#0f1424" />' +
        '<circle cx="14.3" cy="22.5" r="1" fill="#ffffff" />' +
        '<circle cx="23.9" cy="22.5" r="1" fill="#ffffff" />' +
        '<path d="M16.5 29 Q20 31.2 23.5 29" fill="none" stroke="#7f1d1d" stroke-width="1.3" stroke-linecap="round" />'
    },
    {
      id: "parasaurolophus",
      name: "Parasaurolophus",
      svgBody:
        '<path d="M6 9 C11 7 18 10 22 14 C27 16 34 19 34 24 C34 28 29 31 23 30 L17 30 L15 35 L11 35 L13 24 C13 18 11 14 6 9 Z" fill="#facc15" stroke="#854d0e" stroke-width="1.3" stroke-linejoin="round" />' +
        '<path d="M8.5 10.5 C12.5 9.8 17 12.2 19.5 15.2" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round" />' +
        '<circle cx="21.5" cy="21" r="2.9" fill="#0f1424" />' +
        '<circle cx="20.6" cy="20" r="1" fill="#ffffff" />' +
        '<path d="M26 27.2 Q30 28.2 32.5 26" fill="none" stroke="#854d0e" stroke-width="1.3" stroke-linecap="round" />' +
        '<circle cx="30.8" cy="22.2" r="1.05" fill="#854d0e" />'
    }
  ];

  function buildFullSvg(svgBody) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">' +
      svgBody +
      "</svg>"
    );
  }

  function applyFavicon(preset) {
    try {
      const svgMarkup = buildFullSvg(preset.svgBody);
      const dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgMarkup);
      let link = document.getElementById("h2-favicon") || document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement("link");
        link.id = "h2-favicon";
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.type = "image/svg+xml";
      link.href = dataUrl;
    } catch (_) {}
  }

  function applyTitle(preset) {
    try {
      document.title = PAGE_TITLE_PREFIX + " — " + preset.name;
    } catch (_) {}
  }

  // Met à jour la tête affichée dans le bouton alien (#alien-action-btn).
  // Le bouton conserve toujours son nom « bouton alien » dans le code et l'interface.
  function applyAlienButtonIcon(preset) {
    try {
      const btnEl = document.getElementById("alien-action-btn");
      if (!btnEl) return;
      const svgEl = btnEl.querySelector("svg.settings-alien-icon");
      if (svgEl) {
        svgEl.innerHTML = preset.svgBody;
      }
      btnEl.setAttribute("data-alien-head", preset.id);
      btnEl.title = "Bouton alien · " + preset.name + " (glisser pour déplacer)";
    } catch (_) {}
  }

  let currentPreset = HEAD_PRESETS[0];

  function applyIdentity(presetOrId) {
    let preset = null;
    if (typeof presetOrId === "string") {
      preset = HEAD_PRESETS.find((p) => p.id === presetOrId) || HEAD_PRESETS[0];
    } else if (presetOrId && typeof presetOrId === "object" && presetOrId.svgBody) {
      preset = presetOrId;
    } else {
      preset = HEAD_PRESETS[0];
    }
    currentPreset = preset;
    applyFavicon(preset);
    applyTitle(preset);
    applyAlienButtonIcon(preset);
    return preset;
  }

  function pickRandomIdentity() {
    const idx = Math.floor(Math.random() * HEAD_PRESETS.length);
    return applyIdentity(HEAD_PRESETS[idx]);
  }

  // Tirage aléatoire au chargement parmi l'alien + les 7 têtes de dinos.
  pickRandomIdentity();

  window.H2DinoIdentity = {
    get current() {
      return currentPreset;
    },
    presets: HEAD_PRESETS,
    apply: applyIdentity,
    pickRandom: pickRandomIdentity
  };
})();
