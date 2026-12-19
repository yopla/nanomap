// Identité dynamique de la page (favicon + titre H2-dinoscopique + tête du bouton alien).
// Note : le bouton #alien-action-btn s'appelle toujours « bouton alien », même lorsque sa tête affiche l'un des 7 dinos tirés au sort.
(function () {
  const PAGE_TITLE_PREFIX = "H2-dinoscopique";

  // 1 tête d'alien (par défaut) + 7 têtes de dinosaures différentes en style doodle feutre (viewBox 0 0 40 40).
  const HEAD_PRESETS = [
    {
      id: "alien",
      name: "Alien",
      svgBody:
        '<path d="M14.2 14.2 Q11.2 10.6 9.6 7.2" fill="none" stroke="#1b1630" stroke-width="2.3" stroke-linecap="round" />' +
        '<path d="M14.2 14.2 Q11.2 10.6 9.6 7.2" fill="none" stroke="#53c760" stroke-width="1.2" stroke-linecap="round" />' +
        '<path d="M6.7 6.8 C6.5 4.4 9.2 3.1 11.4 4.3 C13.2 5.4 13 8.1 11 9.2 C9 10.2 6.8 8.8 6.7 6.8 Z" fill="#d9ff6f" stroke="#1b1630" stroke-width="1.9" stroke-linejoin="round" />' +
        '<path d="M25.6 13.8 Q28.2 9.4 30.8 6.6" fill="none" stroke="#1b1630" stroke-width="2.3" stroke-linecap="round" />' +
        '<path d="M25.6 13.8 Q28.2 9.4 30.8 6.6" fill="none" stroke="#53c760" stroke-width="1.2" stroke-linecap="round" />' +
        '<path d="M27.8 6.1 C28 3.8 30.7 2.8 32.8 4.1 C34.5 5.2 34.1 8 32 8.9 C30 9.7 27.6 8.3 27.8 6.1 Z" fill="#d9ff6f" stroke="#1b1630" stroke-width="1.9" stroke-linejoin="round" />' +
        '<path d="M8.1 22.8 C7.8 14.4 13.6 10.2 20.5 10.8 C27.8 11.3 32.6 16.3 32.2 23.6 C31.8 30.6 26.8 35.8 19.6 35.4 C12.4 35 8.4 30.1 8.1 22.8 Z" fill="#5cd661" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" />' +
        '<path d="M12.1 17.8 C13.6 14.1 17.4 12.9 20.8 13.5" fill="none" stroke="#b5ff9d" stroke-width="2.2" stroke-linecap="round" opacity="0.82" />' +
        '<path d="M11.6 23.7 C11.4 20.9 13.7 19.5 16.3 20.5 C18.5 21.4 18.8 24.8 16.9 26.8 C14.9 28.4 11.9 26.7 11.6 23.7 Z" fill="#141126" stroke="#1b1630" stroke-width="1.1" />' +
        '<path d="M22.2 23.3 C22 20.4 24.6 19.2 27.1 20.3 C29.3 21.2 29.4 24.9 27.5 26.6 C25.3 28.3 22.5 26.5 22.2 23.3 Z" fill="#141126" stroke="#1b1630" stroke-width="1.1" />' +
        '<path d="M13.3 22.4 Q14.2 21.6 15.1 22.2" fill="none" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round" />' +
        '<path d="M23.8 22.2 Q24.7 21.4 25.6 22.0" fill="none" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round" />' +
        '<path d="M17.8 30.2 Q20.1 32 22.7 30.1" fill="none" stroke="#1b1630" stroke-width="1.8" stroke-linecap="round" />' +
        '<path d="M11.3 27.9 Q12.6 28.4 13.4 28.0" fill="none" stroke="#ff8f8f" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />' +
        '<path d="M26.9 27.8 Q28.2 28.3 29.1 27.8" fill="none" stroke="#ff8f8f" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />'
    },
    {
      id: "trex",
      name: "T-Rex",
      svgBody:
        '<path d="M7.6 29.2 C6.8 17.4 10.6 7.8 20.8 7.9 C30.4 8 34.8 12.1 34.4 18.2 C34.1 22.3 30.7 24.4 25.8 24.2 L20.1 24.1 L20.3 27.2 L29.2 27.1 C30.3 31.1 26.2 34.6 17.9 34.4 C11 34.3 8 32.1 7.6 29.2 Z" fill="#4cc453" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round" />' +
        '<path d="M11.6 15.8 C12.7 11.4 16.2 9.9 21.8 10.1" fill="none" stroke="#b6ff99" stroke-width="2.1" stroke-linecap="round" opacity="0.8" />' +
        '<path d="M21.8 24.1 Q23.8 28.1 25.9 24.2 Z" fill="#fffdf2" stroke="#1b1630" stroke-width="1.5" stroke-linejoin="round" />' +
        '<path d="M26.8 24.2 Q28.8 27.8 30.8 24.1 Z" fill="#fffdf2" stroke="#1b1630" stroke-width="1.5" stroke-linejoin="round" />' +
        '<path d="M16.1 16.2 C15.9 13.6 18.4 12.3 20.7 13.3 C22.5 14.2 22.6 17.2 20.6 18.6 C18.5 19.7 16.3 18.4 16.1 16.2 Z" fill="#ffe959" stroke="#1b1630" stroke-width="1.75" />' +
        '<path d="M18.2 15.9 C18.2 14.6 19.8 14.1 20.6 15.1 C21.2 16 20.3 17.4 19.1 17.2 C18.4 17 18.2 16.5 18.2 15.9 Z" fill="#141126" />' +
        '<path d="M18.5 15.1 Q19.1 14.7 19.5 15.1" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" />' +
        '<path d="M15.4 12.2 Q18.4 10.9 21.8 12.1" fill="none" stroke="#1b1630" stroke-width="1.65" stroke-linecap="round" />' +
        '<path d="M29.4 14.3 Q30.4 13.6 31.1 14.7" fill="none" stroke="#1b1630" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M10.4 26.8 Q12.1 27.6 13.2 26.9 M11.3 29.8 Q13.4 30.6 14.7 29.7" fill="none" stroke="#22662b" stroke-width="1.4" stroke-linecap="round" opacity="0.65" />'
    },
    {
      id: "triceratops",
      name: "Tricératops",
      svgBody:
        '<path d="M5.8 21.1 C4.9 11.4 10.8 5.6 19.8 5.9 C29.3 6.2 35.4 11.2 34.3 21.3 C33.4 25.4 29.1 27.4 19.8 27.2 C10.8 27 6.7 25.1 5.8 21.1 Z" fill="#26b5a9" stroke="#1b1630" stroke-width="2.1" stroke-linejoin="round" />' +
        '<path d="M9.4 18.2 C9.6 12.1 14.1 9.2 20.1 9.2 C25.9 9.2 30.3 12 30.6 18.3" fill="none" stroke="#a3fff4" stroke-width="1.9" stroke-dasharray="3.2 2.8" stroke-linecap="round" />' +
        '<path d="M10.1 24.4 C9.9 17.9 14.2 14.1 20.2 14.3 C26.2 14.5 30.2 18.4 29.8 24.7 C29.5 30.5 25.6 34.5 19.8 34.4 C13.9 34.3 10.3 30.3 10.1 24.4 Z" fill="#32cfc0" stroke="#1b1630" stroke-width="2.1" stroke-linejoin="round" />' +
        '<path d="M12.6 17.6 Q9.8 11.9 8.1 7.6 Q12.8 10.5 16.3 14.4 Z" fill="#fff7da" stroke="#1b1630" stroke-width="1.9" stroke-linejoin="round" />' +
        '<path d="M27.3 17.5 Q30.1 11.8 31.8 7.5 Q27.2 10.6 23.7 14.4 Z" fill="#fff7da" stroke="#1b1630" stroke-width="1.9" stroke-linejoin="round" />' +
        '<path d="M18.1 28.4 Q20 23.6 21.9 28.4 Q20 29.6 18.1 28.4 Z" fill="#fff7da" stroke="#1b1630" stroke-width="1.7" stroke-linejoin="round" />' +
        '<path d="M13 23.2 C12.9 21.2 14.8 20.3 16.6 21.2 C18 22 17.9 24.5 16.4 25.5 C14.8 26.4 13.1 25.1 13 23.2 Z" fill="#141126" />' +
        '<path d="M22.2 23.1 C22.1 21.1 24.1 20.2 25.9 21.2 C27.2 22 27.1 24.4 25.6 25.4 C24 26.3 22.3 25 22.2 23.1 Z" fill="#141126" />' +
        '<path d="M14.1 22.3 Q14.8 21.7 15.4 22.2 M23.3 22.2 Q24 21.6 24.6 22.1" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M12.2 27.2 Q13.3 27.6 14 27.2 M25.9 27.1 Q27 27.5 27.7 27.1" fill="none" stroke="#ff9aa2" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />'
    },
    {
      id: "stegosaure",
      name: "Stégosaure",
      svgBody:
        '<path d="M9.4 18.2 Q6.6 13.2 5.9 8.7 Q10.6 10.2 14.3 12.2 Z" fill="#ff5c4d" stroke="#1b1630" stroke-width="1.95" stroke-linejoin="round" />' +
        '<path d="M14.8 13.2 Q15.7 7.8 17.2 4.1 Q20.4 7.3 22.2 11.4 Z" fill="#ff8447" stroke="#1b1630" stroke-width="1.95" stroke-linejoin="round" />' +
        '<path d="M21.8 13.1 Q24.7 8.4 27.3 5.8 Q28.3 10.2 27.9 14.4 Z" fill="#ff5c4d" stroke="#1b1630" stroke-width="1.95" stroke-linejoin="round" />' +
        '<path d="M8.8 27.9 C8.5 18.1 13.9 12.2 22.1 13.1 C29.4 13.9 35.1 19 34.2 25.2 C33.2 30.6 26.8 33.6 18 33.3 C10.8 33.1 9.1 30.9 8.8 27.9 Z" fill="#f5a623" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" />' +
        '<path d="M12.6 20.1 Q15.9 16.5 20.4 16.9" fill="none" stroke="#ffe599" stroke-width="2.1" stroke-linecap="round" opacity="0.82" />' +
        '<path d="M20.9 21.1 C20.8 18.7 22.9 17.8 24.9 18.8 C26.6 19.7 26.6 22.6 24.7 23.6 C22.8 24.6 21 23.3 20.9 21.1 Z" fill="#141126" />' +
        '<path d="M22.2 20.1 Q23 19.4 23.7 20" fill="none" stroke="#ffffff" stroke-width="1.45" stroke-linecap="round" />' +
        '<path d="M26.5 27.8 Q30.2 29.4 32.8 26.6" fill="none" stroke="#1b1630" stroke-width="1.8" stroke-linecap="round" />' +
        '<path d="M30.5 22.1 Q31.4 21.5 32 22.5" fill="none" stroke="#1b1630" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M13 26.2 Q15.3 27.1 17.1 26.3 M14.2 29.3 Q16.1 29.9 17.4 29.2" fill="none" stroke="#8f530b" stroke-width="1.4" stroke-linecap="round" opacity="0.6" />'
    },
    {
      id: "diplodocus",
      name: "Diplodocus",
      svgBody:
        '<path d="M12.1 35.8 C11.1 28.6 10.9 19.6 13.1 13.8 C15.2 7.8 22.3 6.8 28.2 10.9 C33.2 14.3 35.1 19.2 33.1 23.2 C31.2 26.4 24.9 26.2 21.1 26.1 C20.1 29.9 20.2 33.2 21.1 35.9 Z" fill="#4da6ff" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round" />' +
        '<path d="M15.4 14.2 C16.6 11.4 19.5 10.3 22.6 10.9" fill="none" stroke="#c2e5ff" stroke-width="2.1" stroke-linecap="round" opacity="0.82" />' +
        '<path d="M14.1 28.6 C14.1 27.1 16.5 26.9 16.9 28.4 C17.1 29.9 14.3 30.2 14.1 28.6 Z" fill="#2b7de0" stroke="#1b1630" stroke-width="1.15" opacity="0.78" />' +
        '<path d="M16.2 32.8 C16.2 31.6 18.2 31.6 18.4 32.8 C18.5 34 16.3 34 16.2 32.8 Z" fill="#2b7de0" stroke="#1b1630" stroke-width="1.1" opacity="0.78" />' +
        '<path d="M19.3 16.4 C19.2 14 21.3 12.9 23.4 14 C25.1 15 25.1 17.8 23.2 18.9 C21.2 19.9 19.4 18.6 19.3 16.4 Z" fill="#141126" />' +
        '<path d="M20.6 15.4 Q21.3 14.8 22 15.3" fill="none" stroke="#ffffff" stroke-width="1.45" stroke-linecap="round" />' +
        '<path d="M25.2 21.8 Q29 23.8 32 21" fill="none" stroke="#1b1630" stroke-width="1.8" stroke-linecap="round" />' +
        '<path d="M29.2 16.5 Q30.1 15.9 30.6 16.9" fill="none" stroke="#1b1630" stroke-width="1.6" stroke-linecap="round" />'
    },
    {
      id: "pterodactyle",
      name: "Ptérodactyle",
      svgBody:
        '<path d="M4.8 10.2 Q13.4 11.7 22.1 14.1 Q29.4 18.2 36.1 22.8 Q28.6 24.4 20.9 25.1 Q17.6 29.8 14.1 34.2 Q12.6 28.2 12 22.2 Q7.9 16.4 4.8 10.2 Z" fill="#a855f7" stroke="#1b1630" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" />' +
        '<path d="M20.9 14.9 Q28.9 18.8 36 22.8 Q28.5 24 20.9 24.5 Z" fill="#fbbf24" stroke="#1b1630" stroke-width="1.9" stroke-linejoin="round" />' +
        '<path d="M8.8 12.6 Q13.5 13.7 17.6 15.3" fill="none" stroke="#ebd1ff" stroke-width="1.95" stroke-linecap="round" opacity="0.82" />' +
        '<path d="M16.7 19 C16.6 16.8 18.5 15.8 20.5 16.7 C22.1 17.6 22.1 20.3 20.4 21.3 C18.5 22.2 16.8 21.1 16.7 19 Z" fill="#141126" />' +
        '<path d="M17.9 18.1 Q18.6 17.5 19.2 18" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M22.8 20.9 Q27.5 22 32.6 22.9" fill="none" stroke="#1b1630" stroke-width="1.55" stroke-linecap="round" />' +
        '<path d="M13.5 24.8 Q14.3 27.6 14.2 30.2" fill="none" stroke="#ebd1ff" stroke-width="1.4" stroke-linecap="round" opacity="0.55" />'
    },
    {
      id: "ankylosaure",
      name: "Ankylosaure",
      svgBody:
        '<path d="M9.4 15.2 Q6 12.2 3.9 9.8 Q8.5 9.9 13.2 11.2 Z" fill="#fde68a" stroke="#1b1630" stroke-width="1.85" stroke-linejoin="round" />' +
        '<path d="M30.6 15.1 Q34 12.1 36.1 9.7 Q31.5 9.8 26.8 11.1 Z" fill="#fde68a" stroke="#1b1630" stroke-width="1.85" stroke-linejoin="round" />' +
        '<path d="M8.4 25.8 Q5 27.2 3.1 29.1 Q7.4 30.4 11.4 30.2 Z" fill="#fde68a" stroke="#1b1630" stroke-width="1.85" stroke-linejoin="round" />' +
        '<path d="M31.6 25.8 Q35 27.2 36.9 29.1 Q32.6 30.4 28.6 30.2 Z" fill="#fde68a" stroke="#1b1630" stroke-width="1.85" stroke-linejoin="round" />' +
        '<path d="M8.9 21.8 C8.8 14.4 13 11.6 20 11.8 C27.2 12 31.3 15 31.1 22.3 C30.9 29.4 27.4 33.4 20 33.2 C12.4 33 9 29.4 8.9 21.8 Z" fill="#ef5350" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" />' +
        '<path d="M12.3 18.1 Q20 13.6 27.8 18.1" fill="none" stroke="#ffd1d1" stroke-width="2.1" stroke-linecap="round" opacity="0.88" />' +
        '<path d="M12.8 23.4 C12.7 21.2 14.7 20.3 16.6 21.3 C18.1 22.2 18 24.8 16.4 25.8 C14.6 26.8 12.9 25.4 12.8 23.4 Z" fill="#141126" />' +
        '<path d="M22.1 23.3 C22 21.1 24 20.2 25.9 21.2 C27.4 22.1 27.3 24.7 25.7 25.7 C23.9 26.7 22.2 25.3 22.1 23.3 Z" fill="#141126" />' +
        '<path d="M13.9 22.5 Q14.6 21.9 15.2 22.4 M23.2 22.4 Q23.9 21.8 24.5 22.3" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M16.2 28.8 Q20.1 31.6 23.9 28.6" fill="none" stroke="#1b1630" stroke-width="1.85" stroke-linecap="round" />'
    },
    {
      id: "parasaurolophus",
      name: "Parasaurolophus",
      svgBody:
        '<path d="M5.7 9.1 C10.8 6.8 18.1 9.8 22.1 13.9 C27.2 15.9 34.4 18.8 34.2 24.1 C34 28.3 28.9 31.2 22.9 30.2 L17 30.1 L15.1 35.2 L10.8 35.1 L12.9 24.1 C12.8 17.9 10.6 13.7 5.7 9.1 Z" fill="#facc15" stroke="#1b1630" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round" />' +
        '<path d="M8.6 10.7 C12.6 9.8 17.1 12.2 19.6 15.2" fill="none" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round" />' +
        '<path d="M8.6 10.7 C12.6 9.8 17.1 12.2 19.6 15.2" fill="none" stroke="#1b1630" stroke-width="0.95" stroke-linecap="round" opacity="0.55" />' +
        '<path d="M19 21.1 C18.9 18.9 20.9 17.9 22.8 18.8 C24.4 19.7 24.4 22.4 22.6 23.5 C20.8 24.4 19.1 23.2 19 21.1 Z" fill="#141126" />' +
        '<path d="M20.2 20.1 Q20.9 19.5 21.5 20" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M25.6 27 Q29.9 28.6 32.8 25.8" fill="none" stroke="#1b1630" stroke-width="1.8" stroke-linecap="round" />' +
        '<path d="M30 22.1 Q30.9 21.5 31.4 22.5" fill="none" stroke="#1b1630" stroke-width="1.6" stroke-linecap="round" />'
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
