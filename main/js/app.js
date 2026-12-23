    // ==================== COHESIVE SVG ICON LIBRARY ====================
    const UI_ICO = {
      deck: `<rect x="4" y="6" width="12" height="14" rx="2.5" fill="currentColor" opacity="0.22"/><rect x="8" y="4" width="12" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M5 8v9.5A2.5 2.5 0 0 0 7.5 20H16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M11.5 9h5M11.5 13h3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      compass: `<circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2.1"/><polygon points="15.8,8.2 13.6,13.6 8.2,15.8 10.4,10.4" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.4" fill="#fffdf8"/>`,
      dice: `<rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2.1"/><circle cx="9" cy="9" r="1.6" fill="currentColor"/><circle cx="15" cy="9" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="9" cy="15" r="1.6" fill="currentColor"/><circle cx="15" cy="15" r="1.6" fill="currentColor"/>`,
      trophy: `<path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5A2.5 2.5 0 0 1 17 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 14v4M8.5 20h7M9.5 18h5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>`,
      volcano: `<path d="M3 20l6-11h6l6 11H3z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M10 9l1.5 3.5L13 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 5.5c.8-1.4 2.2-1.8 3-1.8s2.2.4 3 1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      round: `<path d="M20 12a8 8 0 1 1-2.3-5.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20 4.5V9h-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      island: `<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M12 3v9m0 0l8-4.5M12 12L4 7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity="0.65"/>`,
      star: `<polygon points="12,2.6 14.9,8.5 21.4,9.4 16.7,14 17.8,20.5 12,17.4 6.2,20.5 7.3,14 2.6,9.4 9.1,8.5" fill="#fbbf24" stroke="#b45309" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.4l1.5 3.4" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>`,
      help: `<circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12" stroke="currentColor" stroke-width="2.1"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.25" fill="currentColor"/>`,
      settings: `<circle cx="12" cy="12" r="3.2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2.1"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>`,
      close: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
      target: `<circle cx="12" cy="12" r="7" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="2.1"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>`,
      fit: `<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      harvest: `<path d="M12 3l2.1 5.9L20 11l-5.9 2.1L12 19l-2.1-5.9L4 11l5.9-2.1L12 3z" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19 4v3M17.5 5.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      swap: `<path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      upgrade: `<path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 17.5L12 13l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>`,
      loop: `<path d="M19 8.5A7.5 7.5 0 1 0 20 13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M19.5 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      skip: `<path d="M4 13a7 7 0 0 1 12.2-4.6L20 12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 6.5V12h-5.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      tree: `<circle cx="5.5" cy="12" r="2.6" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2"/><circle cx="18.5" cy="6.5" r="2.6" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2"/><circle cx="18.5" cy="17.5" r="2.6" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2"/><path d="M8.1 11l7.8-3.5M8.1 13l7.8 3.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>`,
      card: `<rect x="5" y="3" width="14" height="18" rx="3" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2.1"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      hammer: `<path d="M14.5 4.5l5 5-2.6 2.6-5-5 2.6-2.6z" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 9.5L5 17a1.8 1.8 0 0 0 2.5 2.5L15 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
      eye: `<path d="M2.5 12s3.8-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.8 6.5-9.5 6.5S2.5 12 2.5 12z" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>`,
      bolt: `<polygon points="13,2.5 4.5,13.5 11.2,13.5 10.2,21.5 19.5,10.2 12.6,10.2" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`,
      lock: `<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>`,
      check: `<path d="M5 12.5l4.8 4.8L19.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
      warning: `<path d="M12 3.5l9.2 16.5H2.8L12 3.5z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M12 9.5v4.5" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>`,
      map: `<polygon points="3.5,6.5 9,4 15,6.5 20.5,4 20.5,17.5 15,20 9,17.5 3.5,20" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20" fill="none" stroke="currentColor" stroke-width="1.9"/>`,
      sheet: `<rect x="3.5" y="4" width="7" height="7" rx="2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="4" width="7" height="7" rx="2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/><rect x="3.5" y="13.5" width="7" height="6.5" rx="2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="13.5" width="7" height="6.5" rx="2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/>`,
      sun: `<circle cx="12" cy="12" r="4.5" fill="#fbbf24" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>`,
      moon: `<path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.4 6.4 0 0 0 10.5 10.5z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>`,
      fog: `<path d="M6.5 14h11a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6-1A3.6 3.6 0 0 0 6.5 14z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 17.5h14M7.5 20.5h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      save: `<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>`,
      restart: `<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M4.5 6.5v5h5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      play: `<polygon points="7,4.5 19.5,12 7,19.5" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`,
      plus: `<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
      trash: `<path d="M4.5 7h15M9 7V4.5h6V7M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
      edit: `<path d="M4.5 19.5l3.5-.8L18.6 8.1a2 2 0 0 0 0-2.8l-.9-.9a2 2 0 0 0-2.8 0L4.3 15l.2 4.5z" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`,
      export: `<path d="M12 15V4.5M7.5 8.5L12 4l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      import: `<path d="M12 4.5V15M7.5 11L12 15.5l4.5-4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      users: `<circle cx="9.5" cy="8.5" r="3.2" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/><path d="M3.5 19a6 6 0 0 1 12 0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="16.5" cy="9.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M16.5 14a4.5 4.5 0 0 1 4 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
      crane: `<path d="M5 20V5l14 4M5 9h14M17 9v5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="14.5" y="14.5" width="5" height="4" rx="1" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.8"/><path d="M3 20h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
      box: `<path d="M4 8l8-4 8 4v8l-8 4-8-4V8z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M4 8l8 4 8-4M12 12v8" fill="none" stroke="currentColor" stroke-width="2"/>`,
      arrowUp: `<path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
      arrowRight: `<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
      arrowLeft: `<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
      folder: `<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H10l2 2h6.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>`,
      clock: `<circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12" stroke="currentColor" stroke-width="2.1"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      pause: `<rect x="6.5" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.5" fill="currentColor"/>`,
      home: `<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19v-8z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M9.5 20.5V14h5v6.5" fill="none" stroke="currentColor" stroke-width="2"/>`,
      gamepad: `<rect x="3" y="7" width="18" height="11" rx="5" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2.1"/><path d="M8.5 10.5v4M6.5 12.5h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15.2" cy="11.5" r="1.2" fill="currentColor"/><circle cx="17.2" cy="13.5" r="1.2" fill="currentColor"/>`,
      undo: `<path d="M9 14L4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      expand: `<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      compress: `<path d="M4 14h4v4M20 10h-4V6M14 4v4h4M10 20v-4H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
    };

    function uiIcon(name, extraClass = "") {
      const body = UI_ICO[name] || UI_ICO.dice;
      return `<svg class="ui-ico${extraClass ? " " + extraClass : ""}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
    }

    const RES_MEDAL_SVG_BY_UNIVERSE = {
      island: {
        wood: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#172c18" stroke="#4ade80" stroke-width="2"/>
          <path d="M11 23.5c3.5-8 10.5-11.5 14.5-10.5 0.5 4-3 11-11.5 12.5" fill="#22c55e" stroke="#dcfce7" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M11 24l10.5-8.5" fill="none" stroke="#14532d" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`,
        fish: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#082838" stroke="#38bdf8" stroke-width="2"/>
          <path d="M9.5 18c2.8-5 8.2-6.6 13-3.4l4-3.4v13.6l-4-3.4c-4.8 3.2-10.2 1.6-13-3.4z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3" stroke-linejoin="round"/>
          <circle cx="14" cy="16.8" r="1.4" fill="#082f49"/>
        </svg>`,
        stone: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
          <polygon points="11,23.5 13,12.5 21,9.5 26,15 24,24.5" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.3" stroke-linejoin="round"/>
          <polygon points="13,12.5 21,9.5 19.5,18 11,23.5" fill="#cbd5e1" opacity="0.6"/>
        </svg>`
      },
      park: {
        wood: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#062820" stroke="#10b981" stroke-width="2"/>
          <path d="M18 8c5.5 4.2 7.2 10.5 4 16.5-2.5 1.8-5.5 1.8-8 0-3.2-6-1.5-12.3 4-16.5z" fill="#10b981" stroke="#a7f3d0" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M18 11v14" fill="none" stroke="#064e3b" stroke-width="1.7" stroke-linecap="round"/>
        </svg>`,
        fish: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#0a253a" stroke="#22d3ee" stroke-width="2"/>
          <ellipse cx="17" cy="18" rx="8" ry="5.5" fill="#22d3ee" stroke="#cffafe" stroke-width="1.3"/>
          <polygon points="24,18 28.5,13 28.5,23" fill="#67e8f9" stroke="#cffafe" stroke-width="1.1" stroke-linejoin="round"/>
          <circle cx="13.5" cy="16.8" r="1.4" fill="#083344"/>
        </svg>`,
        stone: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#24103a" stroke="#a855f7" stroke-width="2"/>
          <polygon points="18,6.5 26.5,14.5 22,28 14,28 9.5,14.5" fill="#a855f7" stroke="#f3e8ff" stroke-width="1.3" stroke-linejoin="round"/>
          <polygon points="18,6.5 22,16 18,26 14,16" fill="#d8b4fe" opacity="0.75"/>
        </svg>`
      },
      xeno: {
        wood: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#1a2e05" stroke="#84cc16" stroke-width="2"/>
          <path d="M12 24 C10 14, 18 7, 25 11 C27 18, 22 26, 12 24 Z" fill="#84cc16" stroke="#d9f99d" stroke-width="1.4"/>
          <path d="M13 23 Q18 17 23 12" fill="none" stroke="#1a2e05" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="15" cy="14" r="1.8" fill="#ecfccb"/>
        </svg>`,
        fish: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#2d1603" stroke="#f59e0b" stroke-width="2"/>
          <polygon points="20,6 10,20 17.5,20 16,30 26,16 18.5,16" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.4" stroke-linejoin="round"/>
        </svg>`,
        stone: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="#2c0814" stroke="#f43f5e" stroke-width="2"/>
          <polygon points="18,6 27,15 22,29 14,29 9,15" fill="#f43f5e" stroke="#ffe4e6" stroke-width="1.4" stroke-linejoin="round"/>
          <polygon points="18,6 22,16 18,26 14,16" fill="#fda4af" opacity="0.85"/>
          <polygon points="18,6 14,16 9,15" fill="#fb7185"/>
        </svg>`
      }
    };
    const RES_MEDAL_SVG = {
      wood: RES_MEDAL_SVG_BY_UNIVERSE.island.wood,
      fish: RES_MEDAL_SVG_BY_UNIVERSE.island.fish,
      stone: RES_MEDAL_SVG_BY_UNIVERSE.island.stone,
      star: `<svg class="medal-ico" viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,4.2 22.2,12.8 31.6,14.1 24.8,20.7 26.4,30.1 18,25.6 9.6,30.1 11.2,20.7 4.4,14.1 13.8,12.8" fill="#fbbf24" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M18 8.2l2.1 4.6" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
    };
    function getResMedalSvg(res) {
      if (res === "star") return RES_MEDAL_SVG.star;
      const byU = RES_MEDAL_SVG_BY_UNIVERSE[activeUniverseId] || RES_MEDAL_SVG_BY_UNIVERSE.island;
      return byU[res] || RES_MEDAL_SVG[res] || "";
    }

    // ==================== V6 UNIFIED UNIVERSE STATE ====================
    const UNIVERSE_STORAGE_KEY = "sssa_v6_universe";
    function detectInitialUniverse() {
      try {
        const params = new URLSearchParams(location.search || "");
        const uParam = params.get("universe") || params.get("u");
        if (uParam && typeof window.SSSA_NORMALIZE_UNIVERSE === "function") {
          return window.SSSA_NORMALIZE_UNIVERSE(uParam);
        }
      } catch (_) {}
      try {
        const saved = localStorage.getItem(UNIVERSE_STORAGE_KEY);
        if (saved && typeof window.SSSA_NORMALIZE_UNIVERSE === "function") {
          return window.SSSA_NORMALIZE_UNIVERSE(saved);
        }
      } catch (_) {}
      return "island";
    }
    let activeUniverseId = detectInitialUniverse();
    function currentUniverse() {
      const map = window.SSSA_UNIVERSES || {};
      return map[activeUniverseId] || map.island;
    }
    let RES_NAMES = { ...(currentUniverse()?.RES_NAMES || {
      wood: { name: "Bois", short: "Bois" },
      fish: { name: "Poisson", short: "Poisson" },
      stone: { name: "Pierre", short: "Pierre" },
      star: { name: "Étoiles", short: "Étoiles" }
    }) };

    function resName(res, useShort = false) {
      const entry = RES_NAMES[res];
      if (!entry) return res;
      return useShort ? entry.short : entry.name;
    }

    function fmtNamed(obj, sep = " · ") {
      if (!obj) return "";
      return Object.entries(obj)
        .filter(([, v]) => v > 0)
        .map(([k, v]) => `${v} ${resName(k)}`)
        .join(sep);
    }

    function resIconHtml(res, cls = "ri") {
      const raw = getResMedalSvg(res);
      if (!raw) return `<span>${IC[res] || res}</span>`;
      return raw.replace('class="medal-ico"', `class="${cls}"`);
    }

    function fmtHtml(obj, opts = {}) {
      if (!obj) return "";
      const cls = opts.cls || "ri";
      const sign = opts.sign || "";
      const entries = Object.entries(obj).filter(([, v]) => v > 0);
      if (!entries.length) return "";
      const inner = entries.map(([k, v]) => `<span class="ri-tok" title="${resName(k)}"><b>${sign}${v}</b>${resIconHtml(k, cls)}${opts.named ? `<span class="ri-name">${resName(k, opts.named === "short")}</span>` : ""}</span>`).join("");
      return `<span class="ri-grp">${inner}</span>`;
    }

    function fmtCostHtml(cost, opts = {}) {
      const h = fmtHtml(cost, { sign: "−", ...opts });
      return h || "Gratuit";
    }

    function vpHtml(v, cls = "ri") {
      const lbl = v > 0 ? `${v}` : `−${Math.abs(v)}`;
      return `<span class="ri-tok ri-vp"><b>${lbl}</b>${resIconHtml("star", cls)}</span>`;
    }

    function shortBranchName(dest) {
      if (!dest) return "";
      const t = (dest.title || "").trim();
      return t.replace(/\s*\([^)]*\)\s*$/, "").trim() || t;
    }

    function cardGlyphHtml(card, cls = "ri ri-sm") {
      if (!card) return "";
      const mapRes = {
        couveuse: "wood", fissure: "fish", foreuse: "stone",
        foret: "wood", peche: "fish", carriere: "stone"
      };
      if (mapRes[card.type]) return resIconHtml(mapRes[card.type], cls);
      const mapIco = {
        transmuteur: "swap", relais: "bolt", drone: "crane", biodome: "home", monolithe: "star",
        marche: "swap", commerce: "bolt", outils: "crane", logement: "home", temple: "star"
      };
      if (mapIco[card.type]) return uiIcon(mapIco[card.type], "ico-sm");
      if (card.group === "perso") return uiIcon("users", "ico-sm");
      if (card.group === "soutien") return uiIcon("crane", "ico-sm");
      if (card.group === "cat") return uiIcon("volcano", "ico-sm");
      if (card.group === "camp") return uiIcon("trophy", "ico-sm");
      return `<span>${card.icon || ""}</span>`;
    }

    function edgeCostAndGainHtml(cost, edge, cls = "ri ri-sm") {
      const cHtml = fmtCostHtml(cost, { cls });
      if (edge?.instantGain && Object.values(edge.instantGain).some(v => v > 0)) {
        const gHtml = fmtHtml(edge.instantGain, { sign: "+", cls });
        return cost && Object.values(cost).some(v => v > 0) ? `${cHtml} → ${gHtml}` : gHtml;
      }
      return cHtml;
    }

    function shortActionHtml(card, nd) {
      if (nd.action) {
        if (nd.action.oncePerGame && card.dots > 0) return "Utilisée";
        if (nd.action.gainOptions) return nd.action.gainOptions.map(g => fmtHtml(g, { sign: "+", cls: "ri ri-sm" })).join(" / ");
        if (nd.action.costOptions) return `${uiIcon("swap", "ico-sm")} ${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm" })}`;
        return fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm" });
      }
      if (nd.next?.length) {
        const e = nd.next[0];
        if (e.condLabel) return e.condLabel;
        if (e.instantGain) return edgeCostAndGainHtml(e.cost, e, "ri ri-sm");
        return fmtCostHtml(e.cost, { cls: "ri ri-sm" });
      }
      return card.group === "cat" ? uiIcon("check", "ico-sm") : "Max";
    }

    // ==================== V5 ACCENTS & PROCEDURAL 3D ALIEN ART ====================
    let ACCENTS = { ...(currentUniverse()?.ACCENTS || {}) };

    function getAccent(type) {
      if (ACCENTS[type]) return ACCENTS[type];
      const g = DEFS[type]?.group;
      return ACCENTS[g] || "var(--primary)";
    }

    function getIllus(type, nodeId = "N0") {
      const lv = nodeId.startsWith("N3") ? 3 : nodeId.startsWith("N2") ? 2 : nodeId.startsWith("N1") ? 1 : 0;
      const accent = getAccent(type);
      const svgs = {
        couveuse: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <ellipse cx="80" cy="92" rx="54" ry="15" fill="#1a2e05" stroke="#84cc16" stroke-width="2.5"/>
          <ellipse cx="80" cy="64" rx="${26 + lv * 3}" ry="${32 + lv * 3}" fill="#65a30d" stroke="#d9f99d" stroke-width="3"/>
          <circle cx="70" cy="54" r="6" fill="#ecfccb"/><circle cx="92" cy="68" r="5" fill="#bef264"/>
          ${lv >= 1 ? `<circle cx="44" cy="76" r="11" fill="#84cc16" stroke="#ecfccb" stroke-width="2"/>` : ""}
          ${lv >= 2 ? `<circle cx="116" cy="72" r="13" fill="#a3e635" stroke="#f7fee7" stroke-width="2"/>` : ""}
        </svg>`,
        fissure: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <polygon points="18,98 62,62 84,84 114,48 144,98" fill="#451a03" stroke="#f59e0b" stroke-width="3"/>
          <polygon points="84,18 60,64 78,64 72,102 104,54 84,54" fill="#fbbf24" stroke="#fef3c7" stroke-width="2.5" stroke-linejoin="round"/>
          ${lv >= 1 ? `<circle cx="80" cy="52" r="${20 + lv * 6}" fill="none" stroke="#fde68a" stroke-width="2.5" stroke-dasharray="6 5"/>` : ""}
        </svg>`,
        foreuse: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <polygon points="80,104 48,44 112,44" fill="#4c0519" stroke="#f43f5e" stroke-width="3"/>
          <polygon points="80,18 100,46 80,68 60,46" fill="#fb7185" stroke="#ffe4e6" stroke-width="2.5"/>
          <line x1="60" y1="62" x2="100" y2="62" stroke="#fda4af" stroke-width="3"/>
          <line x1="68" y1="78" x2="92" y2="78" stroke="#fda4af" stroke-width="3"/>
          ${lv >= 2 ? `<polygon points="34,54 44,68 38,88 26,88" fill="#f43f5e" opacity="0.85"/>` : ""}
          ${lv >= 3 ? `<polygon points="126,50 138,68 130,90 116,90" fill="#fbbf24" opacity="0.9"/>` : ""}
        </svg>`,
        transmuteur: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <circle cx="80" cy="60" r="42" fill="#10b981" opacity="0.16" stroke="#34d399" stroke-width="2.5"/>
          <rect x="52" y="34" width="56" height="62" rx="16" fill="#064e3b" stroke="#6ee7b7" stroke-width="3.5"/>
          <ellipse cx="80" cy="72" rx="22" ry="12" fill="#84cc16" opacity="0.88"/>
          <circle cx="72" cy="58" r="5" fill="#d9f99d"/><circle cx="90" cy="50" r="3.5" fill="#fde68a"/>
        </svg>`,
        relais: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <ellipse cx="80" cy="64" rx="50" ry="15" fill="#083344" stroke="#22d3ee" stroke-width="3.5"/>
          <path d="M52 62 C52 30, 108 30, 108 62 Z" fill="#67e8f9" fill-opacity="0.55" stroke="#cffafe" stroke-width="2.5"/>
          <polygon points="62,78 98,78 112,108 48,108" fill="#22d3ee" opacity="0.22"/>
          <circle cx="62" cy="64" r="3.5" fill="#fbbf24"/><circle cx="80" cy="67" r="3.5" fill="#fbbf24"/><circle cx="98" cy="64" r="3.5" fill="#fbbf24"/>
        </svg>`,
        drone: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <ellipse cx="80" cy="60" rx="46" ry="16" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="10 6"/>
          <polygon points="80,26 112,60 80,94 48,60" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="3.5"/>
          <circle cx="80" cy="60" r="12" fill="#38bdf8" stroke="#e0f2fe" stroke-width="3"/>
          <circle cx="34" cy="48" r="6" fill="#84cc16"/><circle cx="126" cy="72" r="6" fill="#f59e0b"/>
        </svg>`,
        biodome: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <ellipse cx="80" cy="88" rx="56" ry="14" fill="#1a2e05" stroke="#a3e635" stroke-width="3"/>
          <path d="M30 86 C30 22, 130 22, 130 86 Z" fill="#365314" fill-opacity="0.55" stroke="#bef264" stroke-width="3.5"/>
          <path d="M80 86 V42 M80 62 L62 48 M80 56 L98 44" stroke="#84cc16" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="80" cy="36" r="10" fill="#d9f99d"/><circle cx="58" cy="48" r="7" fill="#a3e635"/><circle cx="102" cy="44" r="7" fill="#fbbf24"/>
        </svg>`,
        monolithe: `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
          <circle cx="80" cy="54" r="${28 + lv * 7}" fill="#e11d48" opacity="0.20"/>
          <polygon points="80,10 104,40 94,104 66,104 56,40" fill="#1f0812" stroke="#f43f5e" stroke-width="3.5"/>
          <line x1="80" y1="24" x2="80" y2="92" stroke="#fda4af" stroke-width="3.5"/>
          <polygon points="80,38 90,52 80,66 70,52" fill="#fbbf24"/>
          ${lv >= 2 ? `<ellipse cx="80" cy="54" rx="44" ry="11" fill="none" stroke="#fbbf24" stroke-width="2.5" transform="rotate(-14 80 54)"/>` : ""}
        </svg>`
      };
      if (svgs[type]) return svgs[type];
      const def = DEFS[type];
      const emoji = def?.icon || "✦";
      const grp = def?.group;
      const stroke = grp === "cat" && lv >= 3 ? "#4ade80" : accent;
      return `<svg viewBox="0 0 160 120" style="width:100%;height:100%;">
        <polygon points="80,12 132,38 132,86 80,112 28,86 28,38" fill="${stroke}" fill-opacity="0.18" stroke="${stroke}" stroke-width="${lv >= 1 ? 4 : 2.5}" stroke-linejoin="round"/>
        <text x="80" y="75" font-size="48" text-anchor="middle">${emoji}</text>
      </svg>`;
    }

    // Build custom 512x512 isometric volcanic-basalt hex tile with evolving superstructure (N0..N3)
    function buildXenoIsoTileSvg(card) {
      const lv = nodeLevel(card.node);
      const t = card.type;
      const accent = getAccent(t);
      const dark = isDarkTheme();
      const topA = dark ? "#182921" : "#3a4d3f";
      const topB = dark ? "#0f1c16" : "#28382c";
      const sideL = dark ? "#0d1612" : "#243028";
      const sideR = dark ? "#070c0a" : "#18211b";
      const rimCol = dark ? accent : accent;
      const rimOp = lv === 0 ? 0.55 : lv === 1 ? 0.78 : lv === 2 ? 0.92 : 1.0;

      // Type-specific evolving 3D alien structure anchored around (256, 252)
      let struct = "";
      const glow = lv >= 2 ? `<ellipse cx="256" cy="252" rx="${82 + lv * 14}" ry="${44 + lv * 7}" fill="${accent}" opacity="${0.14 + lv * 0.05}"/>` : "";
      if (t === "couveuse") {
        struct = `${glow}
          <ellipse cx="256" cy="264" rx="108" ry="48" fill="#1a2e05" stroke="${accent}" stroke-width="4" opacity="0.9"/>
          <ellipse cx="256" cy="${224 - lv * 12}" rx="${44 + lv * 9}" ry="${54 + lv * 11}" fill="#4d7c0f" stroke="#d9f99d" stroke-width="4"/>
          <ellipse cx="242" cy="${208 - lv * 12}" rx="12" ry="18" fill="#bef264" opacity="0.55"/>
          ${lv >= 1 ? `<ellipse cx="176" cy="250" rx="28" ry="34" fill="#65a30d" stroke="#ecfccb" stroke-width="3"/>` : ""}
          ${lv >= 1 ? `<ellipse cx="336" cy="246" rx="24" ry="30" fill="#84cc16" stroke="#ecfccb" stroke-width="3"/>` : ""}
          ${lv >= 2 ? `<circle cx="256" cy="${160 - lv * 10}" r="16" fill="#fef08a" stroke="#84cc16" stroke-width="3" class="xeno-core-pulse"/>
            <path d="M168 232 Q204 166 256 154 Q308 166 344 228" fill="none" stroke="#a3e635" stroke-width="4" stroke-dasharray="10 8"/>` : ""}`;
      } else if (t === "fissure") {
        const boltH = 128 + lv * 26;
        struct = `${glow}
          <polygon points="122,256 206,204 268,248 334,196 392,258 256,318" fill="#3a1905" stroke="#f59e0b" stroke-width="3.5"/>
          <polygon points="256,${246 - boltH} 214,${246 - boltH * 0.45} 248,${246 - boltH * 0.45} 238,278 298,${246 - boltH * 0.56} 262,${246 - boltH * 0.56}" fill="#fbbf24" stroke="#fef3c7" stroke-width="4" stroke-linejoin="round" class="xeno-core-pulse"/>
          ${lv >= 1 ? `<ellipse cx="256" cy="${220 - lv * 12}" rx="${70 + lv * 18}" ry="${22 + lv * 5}" fill="none" stroke="#fde68a" stroke-width="3.5" stroke-dasharray="14 10"/>` : ""}
          ${lv >= 2 ? `<polygon points="168,236 184,180 202,236" fill="#fb923c" stroke="#fef3c7" stroke-width="2.5"/><polygon points="310,236 328,176 344,236" fill="#fb923c" stroke="#fef3c7" stroke-width="2.5"/>` : ""}`;
      } else if (t === "foreuse") {
        const tip = 148 - lv * 24;
        struct = `${glow}
          <ellipse cx="256" cy="272" rx="100" ry="42" fill="#2d0815" stroke="#f43f5e" stroke-width="3.5"/>
          <polygon points="200,208 312,208 256,312" fill="#4c0519" stroke="#fda4af" stroke-width="4" stroke-linejoin="round"/>
          <line x1="216" y1="234" x2="296" y2="234" stroke="#f43f5e" stroke-width="5"/>
          <line x1="230" y1="262" x2="282" y2="262" stroke="#f43f5e" stroke-width="5"/>
          <polygon points="256,${tip} 296,208 256,230 216,208" fill="#fb7185" stroke="#ffe4e6" stroke-width="3.5"/>
          ${lv >= 1 ? `<polygon points="164,252 184,184 202,252" fill="#e11d48" stroke="#fecdd3" stroke-width="2.5"/>` : ""}
          ${lv >= 2 ? `<polygon points="312,252 332,174 352,252" fill="#f43f5e" stroke="#fecdd3" stroke-width="2.5"/>` : ""}
          ${lv >= 3 ? `<circle cx="256" cy="${tip - 18}" r="18" fill="#fbbf24" stroke="#fffbeb" stroke-width="4" class="xeno-core-pulse"/>` : ""}`;
      } else if (t === "transmuteur") {
        const vatH = 88 + lv * 18;
        struct = `${glow}
          <ellipse cx="256" cy="268" rx="98" ry="40" fill="#063427" stroke="#34d399" stroke-width="3.5"/>
          <rect x="196" y="${262 - vatH}" width="120" height="${vatH}" rx="28" fill="#064e3b" stroke="#6ee7b7" stroke-width="4.5"/>
          <ellipse cx="256" cy="${262 - vatH}" rx="60" ry="20" fill="#84cc16" stroke="#ecfccb" stroke-width="3.5" class="xeno-core-pulse"/>
          <circle cx="232" cy="${224 - lv * 10}" r="11" fill="#bef264"/><circle cx="278" cy="${210 - lv * 10}" r="8" fill="#fbbf24"/>
          ${lv >= 1 ? `<path d="M196 226 C140 206, 140 264, 196 254" fill="none" stroke="#34d399" stroke-width="8" stroke-linecap="round"/>` : ""}
          ${lv >= 2 ? `<path d="M316 226 C372 206, 372 264, 316 254" fill="none" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/>` : ""}`;
      } else if (t === "relais") {
        const yDish = 200 - lv * 18;
        struct = `${glow}
          <polygon points="184,268 328,268 296,214 216,214" fill="#083344" stroke="#22d3ee" stroke-width="3" opacity="0.5"/>
          <ellipse cx="256" cy="${yDish}" rx="${86 + lv * 12}" ry="30" fill="#0e7490" stroke="#67e8f9" stroke-width="4.5"/>
          <path d="M204 ${yDish - 4} C204 ${yDish - 76}, 308 ${yDish - 76}, 308 ${yDish - 4} Z" fill="#22d3ee" fill-opacity="0.45" stroke="#ecfeff" stroke-width="3.5"/>
          <circle cx="204" cy="${yDish + 6}" r="7" fill="#fbbf24"/><circle cx="256" cy="${yDish + 14}" r="7" fill="#fbbf24"/><circle cx="308" cy="${yDish + 6}" r="7" fill="#fbbf24"/>
          ${lv >= 2 ? `<ellipse cx="256" cy="${yDish - 56}" rx="46" ry="12" fill="none" stroke="#a5f3fc" stroke-width="3" stroke-dasharray="10 8" class="xeno-core-pulse"/>` : ""}`;
      } else if (t === "drone") {
        struct = `${glow}
          <ellipse cx="256" cy="268" rx="92" ry="38" fill="#082f49" stroke="#38bdf8" stroke-width="3.5"/>
          <polygon points="256,${156 - lv * 16} 324,${218 - lv * 8} 256,${276 - lv * 4} 188,${218 - lv * 8}" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="256" cy="${216 - lv * 8}" r="${22 + lv * 4}" fill="#38bdf8" stroke="#e0f2fe" stroke-width="4" class="xeno-core-pulse"/>
          ${lv >= 1 ? `<circle cx="152" cy="196" r="14" fill="#84cc16" stroke="#ecfccb" stroke-width="3"/>` : ""}
          ${lv >= 2 ? `<circle cx="360" cy="190" r="14" fill="#f59e0b" stroke="#fef3c7" stroke-width="3"/>` : ""}
          ${lv >= 3 ? `<ellipse cx="256" cy="184" rx="116" ry="34" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-dasharray="16 10" class="xeno-core-spin"/>` : ""}`;
      } else if (t === "biodome") {
        const dR = 82 + lv * 14;
        struct = `${glow}
          <ellipse cx="256" cy="268" rx="${dR + 22}" ry="46" fill="#1a2e05" stroke="#a3e635" stroke-width="4"/>
          <path d="M${256 - dR} 262 C${256 - dR} ${234 - dR * 1.45}, ${256 + dR} ${234 - dR * 1.45}, ${256 + dR} 262 Z" fill="#365314" fill-opacity="0.62" stroke="#bef264" stroke-width="4.5"/>
          <path d="M256 262 V${220 - lv * 22} M256 ${242 - lv * 10} L${218 - lv * 8} ${212 - lv * 14} M256 ${234 - lv * 10} L${294 + lv * 8} ${204 - lv * 14}" stroke="#84cc16" stroke-width="8" stroke-linecap="round"/>
          <circle cx="256" cy="${206 - lv * 22}" r="${18 + lv * 4}" fill="#d9f99d" stroke="#4d7c0f" stroke-width="3" class="xeno-core-pulse"/>
          ${lv >= 2 ? `<circle cx="${214 - lv * 8}" cy="${206 - lv * 14}" r="14" fill="#a3e635"/><circle cx="${298 + lv * 8}" cy="${198 - lv * 14}" r="14" fill="#fbbf24"/>` : ""}`;
      } else if (t === "monolithe") {
        const h = 152 + lv * 34;
        struct = `${glow}
          <ellipse cx="256" cy="272" rx="92" ry="38" fill="#1f0812" stroke="#f43f5e" stroke-width="3.5"/>
          <polygon points="256,${270 - h} 302,${270 - h * 0.68} 288,284 224,284 210,${270 - h * 0.68}" fill="#17050d" stroke="#f43f5e" stroke-width="5" stroke-linejoin="round"/>
          <line x1="256" y1="${286 - h}" x2="256" y2="270" stroke="#fda4af" stroke-width="6"/>
          <polygon points="256,${244 - h * 0.66} 278,${268 - h * 0.66} 256,${292 - h * 0.66} 234,${268 - h * 0.66}" fill="#fbbf24" class="xeno-core-pulse"/>
          ${lv >= 2 ? `<ellipse cx="256" cy="${262 - h * 0.52}" rx="${94 + lv * 16}" ry="22" fill="none" stroke="#fbbf24" stroke-width="4" transform="rotate(-14 256 ${262 - h * 0.52})"/>` : ""}
          ${lv >= 3 ? `<polygon points="256,${232 - h - 22} 266,${232 - h} 256,${232 - h + 22} 246,${232 - h}" fill="#fef08a" stroke="#f59e0b" stroke-width="2"/>` : ""}`;
      } else {
        // Extra card hex (perso, soutien, cat, camp)
        const def = DEFS[t];
        const em = def?.icon || "✦";
        const isCatDone = card.group === "cat" && lv >= 3;
        const cCol = isCatDone ? "#4ade80" : accent;
        struct = `${glow}
          <ellipse cx="256" cy="264" rx="88" ry="38" fill="${cCol}" fill-opacity="0.22" stroke="${cCol}" stroke-width="4"/>
          <circle cx="256" cy="202" r="${56 + lv * 6}" fill="#0a1612" stroke="${cCol}" stroke-width="5"/>
          <text x="256" y="224" font-size="68" text-anchor="middle">${em}</text>
          ${lv >= 1 ? `<ellipse cx="256" cy="202" rx="${78 + lv * 8}" ry="18" fill="none" stroke="${cCol}" stroke-width="3" stroke-dasharray="10 8" class="xeno-core-spin"/>` : ""}`;
      }

      const lvDots = lv > 0
        ? Array.from({ length: Math.min(3, lv) }, (_, i) =>
            `<circle cx="${234 + i * 22}" cy="346" r="7" fill="${accent}" stroke="#050a08" stroke-width="2.5"/>`
          ).join("")
        : "";

      return `<svg class="xeno-iso-svg" viewBox="0 0 512 512" aria-hidden="true">
        <defs>
          <linearGradient id="xt_${card.id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${topA}"/>
            <stop offset="100%" stop-color="${topB}"/>
          </linearGradient>
        </defs>
        <polygon points="40,316 256,380 256,466 40,402" fill="${sideL}" stroke="rgba(255,255,255,0.08)" stroke-width="2"/>
        <polygon points="256,380 472,316 472,402 256,466" fill="${sideR}" stroke="rgba(255,255,255,0.06)" stroke-width="2"/>
        <path d="M98,334 L118,392 M186,360 L176,418 M326,360 L342,412 M412,334 L398,394" stroke="${accent}" stroke-width="4" opacity="${0.18 + lv * 0.14}" stroke-linecap="round"/>
        <polygon points="256,124 472,188 472,316 256,380 40,316 40,188" fill="url(#xt_${card.id})" stroke="${rimCol}" stroke-opacity="${rimOp}" stroke-width="${lv >= 2 ? 5 : 3.5}" stroke-linejoin="round"/>
        <polygon points="256,138 450,196 450,308 256,366 62,308 62,196" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="2"/>
        ${struct}
        ${lvDots}
      </svg>`;
    }

    // Build rich 3:4 full-bleed SVG scene for the card popup drawer
    function buildXenoCardSceneSvg(card) {
      const lv = nodeLevel(card.node);
      const accent = getAccent(card.type);
      const isoTile = buildXenoIsoTileSvg(card);
      return `<svg class="xeno-card-scene" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="xbg_${card.id}" cx="50%" cy="38%" r="65%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="#0b1812" stop-opacity="0.96"/>
            <stop offset="100%" stop-color="#020504" stop-opacity="1"/>
          </radialGradient>
        </defs>
        <rect width="600" height="800" fill="url(#xbg_${card.id})"/>
        <g fill="rgba(236,253,243,0.72)">
          <circle cx="84" cy="112" r="2.2"/><circle cx="154" cy="72" r="1.5"/><circle cx="486" cy="96" r="2.4"/>
          <circle cx="524" cy="186" r="1.6"/><circle cx="62" cy="240" r="1.8"/><circle cx="430" cy="140" r="1.4"/>
          <circle cx="240" cy="64" r="1.3"/><circle cx="348" cy="84" r="2.0"/>
        </g>
        <circle cx="468" cy="168" r="78" fill="${accent}" opacity="0.16"/>
        <circle cx="468" cy="168" r="52" fill="#0d1b14" stroke="${accent}" stroke-width="2" opacity="0.72"/>
        <ellipse cx="300" cy="396" rx="230" ry="74" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="14 12" opacity="0.38"/>
        <ellipse cx="300" cy="396" rx="176" ry="52" fill="${accent}" opacity="0.10"/>
        <path d="M0,490 Q140,420 300,450 T600,480 L600,800 L0,800 Z" fill="#06100c"/>
        <path d="M0,530 Q180,470 340,515 T600,520 L600,800 L0,800 Z" fill="#030806"/>
        <g transform="translate(86, 130) scale(0.84)">${isoTile.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</g>
        ${lv >= 2 ? `<circle cx="142" cy="256" r="4" fill="${accent}" opacity="0.85" class="xeno-core-pulse"/>
                     <circle cx="452" cy="284" r="5" fill="#fbbf24" opacity="0.78" class="xeno-core-pulse"/>` : ""}
      </svg>`;
    }

    // Living central crater core SVG evolving across 5 stages (0..4) unlocked by the 4 surprise cinematics
    function buildCentralXenoCoreSvg(cx, cy, coreStage, visibleCoords, dark) {
      const st = Math.max(0, Math.min(4, Number(coreStage) || 0));
      const palette = ["#475569", "#84cc16", "#22d3ee", "#f59e0b", "#f43f5e"];
      const mainCol = palette[st];
      const links = visibleCoords.map(([tx, ty]) => {
        const op = st === 0 ? (dark ? "0.14" : "0.18") : (dark ? "0.34" : "0.38");
        const w = st >= 3 ? "2.4" : "1.6";
        return `<line x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}" stroke="${mainCol}" stroke-width="${w}" stroke-dasharray="${st >= 2 ? "8 6" : "4 8"}" opacity="${op}"/>`;
      }).join("");
      const rings =
        (st >= 1 ? `<ellipse cx="${cx}" cy="${cy}" rx="72" ry="42" fill="none" stroke="#84cc16" stroke-width="2.5" stroke-dasharray="10 8" opacity="0.65" class="xeno-core-spin"/>` : "") +
        (st >= 2 ? `<ellipse cx="${cx}" cy="${cy}" rx="98" ry="56" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="6 10" opacity="0.6" class="xeno-core-spin-rev"/>` : "") +
        (st >= 3 ? `<ellipse cx="${cx}" cy="${cy}" rx="124" ry="70" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="18 8 4 8" opacity="0.58" class="xeno-core-spin"/>` : "") +
        (st >= 4 ? `<path d="M${cx - 64} ${cy} Q${cx} ${cy - 78} ${cx + 64} ${cy} Q${cx} ${cy + 78} ${cx - 64} ${cy} Z" fill="none" stroke="#fda4af" stroke-width="2.5" opacity="0.65" class="xeno-core-pulse"/>` : "");
      return `${links}
        <g>
          <ellipse cx="${cx}" cy="${cy}" rx="56" ry="34" fill="${dark ? "#030706" : "#223026"}" stroke="${mainCol}" stroke-width="3" opacity="0.92"/>
          <ellipse cx="${cx}" cy="${cy}" rx="${28 + st * 4}" ry="${17 + st * 2.5}" fill="${mainCol}" opacity="${0.22 + st * 0.12}" class="xeno-core-pulse"/>
          <circle cx="${cx}" cy="${cy}" r="${11 + st * 2}" fill="${mainCol}" stroke="#ecfdf3" stroke-width="2" class="xeno-core-pulse"/>
          ${rings}
        </g>`;
    }

    // ==================== THEME, DISCOVERY & SETTINGS ====================
    const THEME_STORAGE_KEY = "sssa_v5_theme";
    let DISCOVERY_STORAGE_KEY = currentUniverse()?.storageKeys?.discovery || "sssa_v5_discovery";
    let discoveryMode = true;

    function applyDiscoveryMode(enabled, rerender = true) {
      discoveryMode = !!enabled;
      try { localStorage.setItem(DISCOVERY_STORAGE_KEY, discoveryMode ? "1" : "0"); } catch {}
      ["opt-discovery", "opt-discovery-adv"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.toggle("on", discoveryMode);
          el.textContent = discoveryMode ? "ON" : "OFF";
        }
      });
      if (rerender && G) {
        if (typeof renderSettingsModeMeta === "function") renderSettingsModeMeta();
        syncViews();
        if (viewType === "map") focusChoices(true);
      }
    }

    function toggleDiscoverySetting() {
      applyDiscoveryMode(!discoveryMode, true);
    }

    function initDiscoverySetting() {
      let enabled = true;
      try {
        const raw = localStorage.getItem(DISCOVERY_STORAGE_KEY);
        if (raw === "0") enabled = false;
      } catch {}
      applyDiscoveryMode(enabled, false);
    }

    function isCardDiscovered(card) {
      if (!discoveryMode || !G || G.over) return true;
      return G.discovered?.has(card.id) || false;
    }

    function syncDiscovery(markNew = true) {
      if (!G) return;
      if (!G.discovered) G.discovered = new Set();
      const newly = new Set();
      const reveal = (c) => {
        if (!c || c.type === "round") return;
        if (!G.discovered.has(c.id)) {
          G.discovered.add(c.id);
          if (markNew) newly.add(c.id);
        }
      };
      for (const c of getTopCards()) reveal(c);
      for (const c of G.cards) {
        if (c.used > 0 || c.dots > 0 || nodeLevel(c.node) > 0) reveal(c);
      }
      G.justDiscovered = newly;
    }

    function applyTheme() {
      document.documentElement.setAttribute("data-theme", "dark");
      try { localStorage.setItem(THEME_STORAGE_KEY, "dark"); } catch {}
    }

    function initTheme() {
      applyTheme();
    }

    function isDarkTheme() {
      return true;
    }

    // ==================== FULLSCREEN & UNDO CONTROLS ====================
    function isFullscreenActive() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains("pseudo-fullscreen"));
    }

    function updateFullscreenBtn() {
      const btn = document.getElementById("b-fullscreen");
      if (!btn) return;
      const active = isFullscreenActive();
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.title = active ? "Quitter le plein écran" : "Plein écran";
      btn.setAttribute("aria-label", btn.title);
      btn.innerHTML = uiIcon(active ? "compress" : "expand");
    }

    function toggleFullscreen() {
      const docEl = document.documentElement;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (fsEl) {
        try {
          const p = exit.call(document);
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch {}
        return;
      }
      if (document.body.classList.contains("pseudo-fullscreen")) {
        document.body.classList.remove("pseudo-fullscreen");
        updateFullscreenBtn();
        invalidateMapMetrics();
        if (viewType === "map") { updateMapBounds(); applyMapCamera(false); }
        return;
      }
      if (typeof req === "function") {
        try {
          const p = req.call(docEl);
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              document.body.classList.toggle("pseudo-fullscreen");
              try { window.scrollTo(0, 1); } catch {}
              updateFullscreenBtn();
              invalidateMapMetrics();
              if (viewType === "map") { updateMapBounds(); applyMapCamera(false); }
            });
          }
          return;
        } catch {}
      }
      document.body.classList.add("pseudo-fullscreen");
      try { window.scrollTo(0, 1); } catch {}
      updateFullscreenBtn();
      invalidateMapMetrics();
      if (viewType === "map") { updateMapBounds(); applyMapCamera(false); }
    }

    document.addEventListener("fullscreenchange", () => {
      updateFullscreenBtn();
      invalidateMapMetrics();
      if (viewType === "map") { updateMapBounds(); applyMapCamera(false); }
    });
    document.addEventListener("webkitfullscreenchange", () => {
      updateFullscreenBtn();
      invalidateMapMetrics();
      if (viewType === "map") { updateMapBounds(); applyMapCamera(false); }
    });

    const MAX_UNDO_STEPS = 40;
    let undoStack = [];

    function updateUndoButton() {
      const btn = document.getElementById("b-undo");
      if (!btn) return;
      const canUndo = undoStack.length > 0 && !!G && !G.over;
      btn.disabled = !canUndo;
      btn.classList.toggle("hidden", !canUndo);
    }

    function clearUndoStack() {
      undoStack = [];
      updateUndoButton();
    }

    function createGameSnapshot(label = "") {
      if (!G) return null;
      return {
        label,
        r: G.r,
        maxR: G.maxR,
        over: !!G.over,
        catResult: G.catResult || null,
        msg: G.msg || "",
        discountReady: !!G.discountReady,
        activeDiscount: G.activeDiscount || null,
        reconstruireUsedRound: Number(G.reconstruireUsedRound) || 0,
        coreStage: Number(G.coreStage) || 0,
        activeSheetCardId,
        cards: G.cards.map(c => ({ ...c })),
        queueIds: G.queue.map(x => x.type === "round" ? "__round__" : x.id),
        stock: cloneStock(G.stock),
        stats: { ...(G.stats || { stonesGained: 0 }) },
        discovered: [...(G.discovered || [])],
        seenCinematics: [...(G.seenCinematics || [])],
        campSpotlightTypes: (G.campSpotlightOrder || []).map(m => m.type)
      };
    }

    function commitUndoSnapshot(snap) {
      if (!snap) return;
      undoStack.push(snap);
      if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
      updateUndoButton();
    }

    function undoLastAction() {
      if (!G || !undoStack.length) return false;
      clearPendingFocusTimer();
      const snap = undoStack.pop();
      updateUndoButton();
      const byId = new Map();
      G.cards = snap.cards.map(c => {
        const copy = { ...c };
        byId.set(copy.id, copy);
        return copy;
      });
      G.queue = snap.queueIds
        .map(qid => qid === "__round__" ? { id: "end-round", type: "round" } : byId.get(qid))
        .filter(Boolean);
      G.r = snap.r;
      G.maxR = snap.maxR;
      G.over = snap.over;
      G.catResult = snap.catResult;
      G.stock = cloneStock(snap.stock);
      G.stats = { ...snap.stats };
      G.discountReady = snap.discountReady;
      G.activeDiscount = snap.activeDiscount;
      G.reconstruireUsedRound = snap.reconstruireUsedRound;
      G.coreStage = snap.coreStage;
      G.discovered = new Set(snap.discovered);
      G.seenCinematics = new Set(snap.seenCinematics);
      G.justDiscovered = new Set();
      if (Array.isArray(snap.campSpotlightTypes) && snap.campSpotlightTypes.length) {
        G.campSpotlightOrder = snap.campSpotlightTypes
          .map(t => CAMP_META.find(m => m.type === t))
          .filter(Boolean);
      }
      G.msg = "↶ Annulé";
      activeSheetCardId = snap.activeSheetCardId || null;
      evoRevealTileAnims.clear();
      evoRevealCardAnims.clear();
      clearPendingDiscard(false);
      closeMapDrawer();
      syncViews();
      if (viewType === "map") focusChoices(true);
      showLiveBanner(`${uiIcon("undo", "ico-sm")}<span>Action annulée</span>`);
      return true;
    }

    function openSettings() {
      closeOrder();
      renderSettingsModeMeta();
      renderSettingsCampaignMeta();
      renderSettingsSlotsList();
      renderSettingsCinemaMeta();
      if (typeof renderSettingsOfflineMeta === "function") renderSettingsOfflineMeta();
      if (typeof renderSettingsCoopMeta === "function") renderSettingsCoopMeta();
      document.getElementById("settings-modal").classList.remove("hidden");
    }

    function closeSettings() {
      const modal = document.getElementById("settings-modal");
      if (!modal || modal.classList.contains("hidden")) return;
      modal.classList.add("hidden");
      clearPendingCampAction(false);
    }

    function renderOrderModal() {
      if (!G) return;
      const list = document.getElementById("order-list");
      const title = document.getElementById("order-title");
      if (!list || !title) return;

      const roundIdx = G.queue.findIndex(x => x.type === "round");
      const remaining = roundIdx >= 0 ? G.queue.slice(0, roundIdx) : G.queue.filter(x => x.type !== "round");
      const played = roundIdx >= 0 ? G.queue.slice(roundIdx + 1) : [];
      const totalCards = remaining.length + played.length;
      const sepLabel = played.length
        ? (G.r < G.maxR
          ? `Fin M${G.r} · Ordre M${G.r + 1} (${played.length})`
          : `Fin M${G.r} · ${played.length} jouée${played.length > 1 ? "s" : ""}`)
        : "";
      const topLimit = topCount();

      if (viewType === "full" || viewType === "map") {
        const recoAvail = canUseReconstruire();
        const activeCard = !G.over ? getActiveSheetCard() : null;
        const focusedId = (activeCard && remaining.slice(0, topLimit).some(c => c.id === activeCard.id))
          ? activeCard.id
          : (remaining[0]?.id || null);
        title.innerHTML = `${uiIcon("deck")} Paquet · M${G.r}/${G.maxR} (${remaining.length}/${totalCards})`;

        const renderRow = (c, idx, isDone) => {
          const revealed = isCardDiscovered(c);
          const pau = c.paused === G.r;
          const isFocused = !isDone && !G.over && c.id === focusedId;
          const isTop1 = !isDone && !G.over && idx === 0;
          const isTop2 = !isDone && !G.over && idx === 1;
          const deckPos = isDone ? remaining.length + idx + 1 : idx + 1;
          const numCls = `order-num${isDone ? " done" : !G.over && idx < topLimit ? " top" : ""}`;
          const lv = nodeLevel(c.node);
          const v = nodeVp(c);
          const nameHtml = revealed
            ? `<span style="display:inline-flex;align-items:center;gap:6px;">${cardGlyphHtml(c)}<span>${c.name}</span></span><span class="badge">N${lv}</span>`
            : `<span style="color:var(--muted);font-style:italic;">Inexplorée</span>`;
          const rightMeta = revealed
            ? `${pau ? `<span class="badge pause">${uiIcon("hammer", "ico-sm")}</span>` : v !== 0 ? `<span class="badge vp">${vpHtml(v, "ri ri-sm")}</span>` : ""}`
            : `<span class="badge">${uiIcon("fog", "ico-sm")}</span>`;
          const doneBadge = isDone && !pau
            ? `<span class="badge ok" title="Jouée ce tour">${uiIcon("check", "ico-sm")}</span>`
            : "";
          const statusBadge = isFocused
            ? `<span class="badge accent">Active</span>`
            : (isTop1 || isTop2)
              ? `<span class="badge">Jouable</span>`
              : "";
          return `<div class="order-row ${isFocused ? "current" : isDone ? "done" : ""}">
            <div class="order-row-left">
              <span class="${numCls}">#${deckPos}</span>
              ${nameHtml}
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              ${!isDone && idx >= 1 && recoAvail ? `<button type="button" class="btn btn-primary" style="min-height:38px;padding:4px 12px;font-size:13px;" onclick="reconstruireMoveToTop('${c.id}')">${uiIcon("arrowUp", "ico-sm")} #1</button>` : ""}
              ${rightMeta}
              ${doneBadge}
              ${statusBadge}
            </div>
          </div>`;
        };

        const recoName = DEFS.sup_reconstruire?.name || "Reconstruire";
        let html = recoAvail
          ? `<div class="readonly-note" style="margin-bottom:4px;">${uiIcon("crane")} <strong>${escapeHtml(recoName)}</strong> · placer une carte en <strong>#1</strong></div>`
          : "";
        html += remaining.length
          ? remaining.map((c, i) => renderRow(c, i, false)).join("")
          : `<div class="order-row done" style="justify-content:center;">Manche terminée</div>`;
        if (played.length) {
          html += `<div class="order-sep">${sepLabel}</div>`;
          html += played.map((c, i) => renderRow(c, i, true)).join("");
        }
        list.innerHTML = html;
      } else {
        title.innerHTML = `${uiIcon("deck")} Paquet · M${G.r}/${G.maxR} (${remaining.length}/${totalCards})`;
        let discountSheetHtml = "";
        if (G.discountReady) {
          const btns = ["wood", "fish", "stone"].map(r =>
            `<button type="button" class="mod-pill ${G.activeDiscount === r ? "char" : ""}" style="${G.activeDiscount === r ? "border-color:var(--primary);background:var(--primary);color:var(--primary-fg);" : ""}" onclick="setActiveDiscount('${r}')">−1 ${resIconHtml(r, "ri ri-sm")} <span class="ri-name">${resName(r, true)}</span></button>`
          ).join("");
          discountSheetHtml = `<div class="readonly-note" style="flex-wrap:wrap;justify-content:center;gap:6px;">
            <span>${uiIcon("upgrade", "ico-sm")} Réduction −1 :</span>
            ${btns}
          </div>`;
        }

        const renderSheetRow = (c, idx, isDone) => {
          const deckPos = isDone ? remaining.length + idx + 1 : idx + 1;
          const numCls = `order-num${isDone ? " done" : !G.over && idx < topLimit ? " top" : ""}`;
          if (!isCardDiscovered(c)) {
            return `<div class="order-row done" style="opacity:0.65;">
              <div class="order-row-left">
                <span class="${numCls}">#${deckPos}</span>
                <span>${uiIcon("fog", "ico-sm")}</span>
                <span>Inexplorée</span>
              </div>
              <span class="badge">?</span>
            </div>`;
          }
          const u = c.used === G.r;
          const pau = c.paused === G.r;
          const lv = nodeLevel(c.node);
          const v = nodeVp(c);
          return `<div class="order-row ${u || isDone ? "done" : ""}">
            <div class="order-row-left">
              <span class="${numCls}">#${deckPos}</span>
              <span>${cardGlyphHtml(c)}</span>
              <span>${c.name}</span>
              <span class="badge">N${lv}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              ${pau ? `<span class="badge pause">${uiIcon("hammer", "ico-sm")}</span>` : u ? `<span class="badge ok">${uiIcon("check", "ico-sm")}</span>` : v !== 0 ? `<span class="badge vp">${vpHtml(v, "ri ri-sm")}</span>` : `<span class="badge">À jouer</span>`}
            </div>
          </div>`;
        };

        let html = discountSheetHtml;
        html += remaining.length
          ? remaining.map((c, i) => renderSheetRow(c, i, false)).join("")
          : `<div class="order-row done" style="justify-content:center;">Manche terminée</div>`;
        if (played.length) {
          html += `<div class="order-sep">${sepLabel}</div>`;
          html += played.map((c, i) => renderSheetRow(c, i, true)).join("");
        }
        list.innerHTML = html;
      }
    }

    function refreshOrderModalIfOpen() {
      if (!G) return;
      const ordModal = document.getElementById("order-modal");
      if (ordModal && !ordModal.classList.contains("hidden")) renderOrderModal();
    }

    function openOrder() {
      closeSettings();
      closeEvo();
      closeMapDrawer();
      renderOrderModal();
      document.getElementById("order-modal").classList.remove("hidden");
    }

    function closeOrder() {
      document.getElementById("order-modal").classList.add("hidden");
    }

    function openHudZoom() {
      if (!G) return;
      const modal = document.getElementById("hud-zoom-modal");
      const subEl = document.getElementById("hud-zoom-sub");
      const bodyEl = document.getElementById("hud-zoom-body");
      if (!modal || !bodyEl) return;

      closeOrder();
      closeEvo();
      closeSettings();
      closeMapDrawer();

      const uName = currentUniverse()?.label || currentUniverse()?.shortLabel || activeUniverseId;
      if (subEl) subEl.textContent = `${uName} · ${getScenarioLabel(G, gameConfig)}`;

      const remRounds = Math.max(0, G.maxR - G.r);
      const roundDesc = G.over
        ? "Partie terminée"
        : remRounds === 0
          ? "Dernière manche avant le score final"
          : `Il reste ${remRounds} manche${remRounds > 1 ? "s" : ""} après celle-ci`;

      const totalCards = G.cards.length;
      const leftFull = G.queue.findIndex(x => x.type === "round");
      const leftSheet = G.cards.filter(c => c.used !== G.r).length;
      const leftNow = viewType === "map" ? Math.max(0, leftFull) : leftSheet;
      const cardsDesc = leftNow === 0
        ? "Toutes les cartes de la manche ont été jouées"
        : `${leftNow} carte${leftNow > 1 ? "s" : ""} encore à jouer dans cette manche`;

      const cat = getCatCard(G);
      let thirdCardHtml = "";
      if (cat) {
        const st = catStageNum(cat);
        const catDone = cat.node === "N3";
        thirdCardHtml = `<div class="hud-zoom-card vp">
          <div class="hud-zoom-ico">${uiIcon("volcano")}</div>
          <div class="hud-zoom-info">
            <div class="hud-zoom-lbl">Objectif · ${escapeHtml(cat.name)}</div>
            <div class="hud-zoom-desc">${catDone ? "Catastrophe neutralisée !" : `Atteignez le stade 3 avant la fin de la manche ${G.maxR}`}</div>
          </div>
          <div class="hud-zoom-val">${st}/3${catDone ? "✓" : ""}</div>
        </div>`;
      } else {
        const brk = totalVpBreakdown(G);
        const charsLbl = currentUniverse()?.roles?.charsLabel || "Personnages";
        const parts = [`Base ${brk.baseVp}`];
        if (brk.persoVp !== 0) parts.push(`${charsLbl} ${brk.persoVp > 0 ? "+" : ""}${brk.persoVp}`);
        if (brk.campVp !== 0) parts.push(`Reliques ${brk.campVp > 0 ? "+" : ""}${brk.campVp}`);
        thirdCardHtml = `<div class="hud-zoom-card vp">
          <div class="hud-zoom-ico">${uiIcon("star")}</div>
          <div class="hud-zoom-info">
            <div class="hud-zoom-lbl">Points de victoire</div>
            <div class="hud-zoom-desc">${escapeHtml(parts.join(" · "))}</div>
          </div>
          <div class="hud-zoom-val">${brk.total}</div>
        </div>`;
      }

      const cap = maxSlots();
      const stockTotals = totals(G.stock);
      const resItemsHtml = ["wood", "fish", "stone"].map(r => {
        const count = stockTotals[r] || 0;
        return `<div class="hud-zoom-res-item ${count === 0 ? "empty" : ""}">
          ${resIconHtml(r, "ri")}
          <span class="hud-zoom-res-name">${escapeHtml(resName(r))}</span>
          <span class="hud-zoom-res-count">${count}</span>
        </div>`;
      }).join("");
      const discNote = G.discountReady
        ? `<div class="hud-zoom-desc" style="color:var(--primary);">${uiIcon("upgrade", "ico-sm")} Réduction −1 active sur votre prochain développement</div>`
        : "";

      bodyEl.innerHTML = `
        <div class="hud-zoom-card">
          <div class="hud-zoom-ico">${uiIcon("loop")}</div>
          <div class="hud-zoom-info">
            <div class="hud-zoom-lbl">Manche actuelle</div>
            <div class="hud-zoom-desc">${escapeHtml(roundDesc)}</div>
          </div>
          <div class="hud-zoom-val">${G.r}/${G.maxR}</div>
        </div>
        <div class="hud-zoom-card">
          <div class="hud-zoom-ico">${uiIcon("island")}</div>
          <div class="hud-zoom-info">
            <div class="hud-zoom-lbl">Cartes restantes</div>
            <div class="hud-zoom-desc">${escapeHtml(cardsDesc)}</div>
          </div>
          <div class="hud-zoom-val">${leftNow}/${totalCards}</div>
        </div>
        ${thirdCardHtml}
        <div class="hud-zoom-stock">
          <div class="hud-zoom-stock-head">
            <span class="hud-zoom-lbl">Stock de ressources</span>
            <span class="hud-zoom-desc">${G.stock.length}/${cap} lots occupés</span>
          </div>
          <div class="hud-zoom-res-grid">${resItemsHtml}</div>
          ${discNote}
          <div class="hud-zoom-desc">Touchez 2× un lot en haut de l'écran pour le défausser.</div>
        </div>
        <div class="hud-zoom-foot">
          <button type="button" class="btn" style="min-height:46px;padding:8px 16px;" onclick="closeHudZoom();openOrder()">${uiIcon("deck")} Paquet</button>
          <button type="button" class="btn btn-primary" style="min-height:46px;padding:8px 20px;" onclick="closeHudZoom()">Fermer</button>
        </div>`;

      modal.classList.remove("hidden");
    }

    function closeHudZoom() {
      const modal = document.getElementById("hud-zoom-modal");
      if (modal) modal.classList.add("hidden");
    }

    document.getElementById("b-order").addEventListener("click", openOrder);
    document.getElementById("b-settings").addEventListener("click", openSettings);
    const _sharedHud = document.getElementById("shared-hud");
    if (_sharedHud && typeof _sharedHud.addEventListener === "function") {
      _sharedHud.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHudZoom();
        }
      });
    }
    const _topbarEl = document.querySelector?.(".topbar");
    if (_topbarEl && typeof _topbarEl.addEventListener === "function") {
      _topbarEl.addEventListener("click", (e) => {
        if (e.target?.closest?.("button, #shared-hud")) return;
        openHudZoom();
      });
    }
    const _bUndo = document.getElementById("b-undo");
    if (_bUndo) _bUndo.addEventListener("click", () => undoLastAction());
    const _bFs = document.getElementById("b-fullscreen");
    if (_bFs) _bFs.addEventListener("click", () => toggleFullscreen());
    document.getElementById("b-open-cinema-codex").addEventListener("click", () => {
      openXenoCodex();
    });

    // ==================== V6 UNIFIED UNIVERSE DATA BINDINGS ====================
    let CAMPAIGN_SAVES_KEY = currentUniverse()?.storageKeys?.saves || "sssa_v3_campaign_saves_v1";
    let SPRITE_QUALITY_KEY = currentUniverse()?.storageKeys?.quality || "sssa_v3_sprite_quality";
    let IC = {};
    let CARD_VARIANTS = {};
    let DEFS = {};
    let EXTRA_DEFS = {};
    let PERSO_TYPES = [];
    let CAT_TYPES = [];
    let CAMP_META = [];
    let DECK_SPEC = [];
    let BIOME_TINTS = { light: {}, dark: {} };
    let BASE_LAYOUTS = { portrait: {}, landscape: {} };
    let CRATER_CORE_POS = null;
    let V5_BASE_KEYS = new Set();
    let V5_EXTRA_KEYS = new Set();

    function rebuildBaseKeysSet() {
      const keys = new Set();
      for (const [type, count] of DECK_SPEC) {
        for (let i = 1; i <= count; i++) keys.add(`${type}-${i}`);
      }
      V5_BASE_KEYS = keys;
      V5_EXTRA_KEYS = new Set(Object.keys(EXTRA_DEFS || {}));
    }

    function hasCardSpriteAssets(slotKey) {
      return Boolean(slotKey && (V5_BASE_KEYS.has(slotKey) || V5_EXTRA_KEYS.has(slotKey)));
    }

    function syncUniverseBindings(id) {
      const norm = typeof window.SSSA_NORMALIZE_UNIVERSE === "function" ? window.SSSA_NORMALIZE_UNIVERSE(id) : "island";
      activeUniverseId = norm;
      const u = currentUniverse();
      IC = { ...u.IC };
      RES_NAMES = { ...u.RES_NAMES };
      ACCENTS = { ...u.ACCENTS };
      CARD_VARIANTS = { ...(u.CARD_VARIANTS || {}) };
      EXTRA_DEFS = { ...u.EXTRA_DEFS };
      DEFS = { ...u.DEFS, ...u.EXTRA_DEFS };
      PERSO_TYPES = [...u.PERSO_TYPES];
      CAT_TYPES = [...u.CAT_TYPES];
      CAMP_META = [...u.CAMP_META];
      DECK_SPEC = [...u.DECK_SPEC];
      BIOME_TINTS = u.BIOME_TINTS;
      BASE_LAYOUTS = u.BASE_LAYOUTS;
      CRATER_CORE_POS = u.CRATER_CORE_POS || null;
      rebuildBaseKeysSet();

      CAMPAIGN_SAVES_KEY = u.storageKeys.saves;
      DISCOVERY_STORAGE_KEY = u.storageKeys.discovery;
      SPRITE_QUALITY_KEY = u.storageKeys.quality;

      if (typeof document !== "undefined") {
        if (document.documentElement) document.documentElement.dataset.universe = u.id;
        document.title = u.docTitle;
        const cinRow = document.getElementById("settings-cinema-row");
        if (cinRow) cinRow.classList.toggle("hidden", !u.hasCinematics);
        const vpEl = document.getElementById("map-viewport");
        if (vpEl) vpEl.setAttribute("aria-label", `Carte · ${u.label || u.shortLabel || u.id}`);
        const loupeImg = document.getElementById("mz-cycle-img");
        if (loupeImg) {
          const loupeSrc = `${assetPrefix()}assets/ui/loupe_${u.id}.webp`;
          if (loupeImg.getAttribute?.("src") !== loupeSrc) loupeImg.setAttribute("src", loupeSrc);
        }
        const advSub = document.getElementById("settings-adv-sub");
        if (advSub) advSub.textContent = u.hasCinematics ? "Vue · Cinématiques · Découverte · Icônes · Qualité" : "Vue · Découverte · Icônes · Qualité · Veille";
        const charsTitle = document.getElementById("variant-chars-title");
        const charsSub = document.getElementById("variant-chars-sub");
        const charsLbl = u.roles?.charsLabel || "Personnages";
        if (charsTitle) charsTitle.innerHTML = `${uiIcon("users")} ${escapeHtml(charsLbl)} (+3)`;
        if (charsSub) charsSub.textContent = u.id === "xeno" ? "3 entités parmi 7" : "3 personnages parmi 7";
        const visionTitle = document.getElementById("variant-vision-title");
        if (visionTitle) {
          const vDef = DEFS[u.roles?.campVisionType];
          visionTitle.innerHTML = `${uiIcon("eye")} ${escapeHtml(vDef?.name || "Vision")}`;
        }
        const streamMeta = document.getElementById("settings-stream-meta");
        if (streamMeta) {
          streamMeta.textContent = u.id === "xeno" ? "Streaming progressif · 8f HD" : "Streaming progressif · 4f HD";
        }
      }
      return u;
    }
    syncUniverseBindings(activeUniverseId);

    function fmt(obj, sep = " ", sign = "") {
      if (!obj) return "";
      return Object.entries(obj).filter(([,v]) => v > 0).map(([k,v]) => `${sign}${v}${IC[k]}`).join(sep);
    }
    function fmtOptions(opts) {
      return opts.map(o => fmt(o)).join(" / ");
    }

    function makeCard(type, slotKey, nameOverride = null, idStr = null) {
      const def = DEFS[type];
      return {
        id: idStr || `c_${slotKey}`,
        slotKey,
        type,
        name: nameOverride || def.name,
        icon: def.icon,
        group: def.group,
        node: def.start,
        used: 0,
        paused: 0,
        dots: 0,
        evoTransRound: 0,
        evoTilePending: false,
        evoCardPending: false
      };
    }

    function makeDeck() {
      const out = [];
      let id = 1;
      for (const [type, count] of DECK_SPEC) {
        for (let i = 1; i <= count; i++) {
          const def = DEFS[type];
          const slotKey = `${type}-${i}`;
          const vName = CARD_VARIANTS[slotKey]?.name || (count > 1 ? `${def.name} ${i}` : def.name);
          out.push(makeCard(type, slotKey, vName, `c${id++}`));
        }
      }
      return out;
    }

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function nodeLevel(nodeId) {
      const m = String(nodeId || "").match(/^N(\d+)/);
      return m ? Number(m[1]) : 0;
    }

    // ==================== PERSISTENT 3-SLOT CAMPAIGN STORAGE ====================
    const LEGACY_CAMPAIGN_KEY = "";
    const MAX_CAMP_SLOTS = 3;
    const CAMP_SLOT_IDS = ["slot_1", "slot_2", "slot_3"];

    function isLocalStorageAvailable() {
      try {
        const k = "__sssa_probe__";
        localStorage.setItem(k, "1");
        localStorage.removeItem(k);
        return true;
      } catch {
        return false;
      }
    }
    const STORAGE_AVAILABLE = isLocalStorageAvailable();

    function escapeHtml(s) {
      return String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function slotIndexFromId(id) {
      const idx = CAMP_SLOT_IDS.indexOf(id);
      return idx >= 0 ? idx : 0;
    }

    function slotLabel(idx) {
      return `Slot ${idx + 1}`;
    }

    function makeCampaignSave(slotId, seed = {}) {
      const idx = slotIndexFromId(slotId);
      return {
        id: CAMP_SLOT_IDS[idx],
        name: slotLabel(idx),
        updatedAt: Number(seed.updatedAt) || Date.now(),
        modeLabel: typeof seed.modeLabel === "string" ? seed.modeLabel : "",
        gamesPlayed: Number(seed.gamesPlayed) || 0,
        bestVp: Number(seed.bestVp) || 0,
        bestStones: Number(seed.bestStones) || 0,
        unlocked: seed.unlocked && typeof seed.unlocked === "object" ? { ...seed.unlocked } : {},
        activeRun: seed.activeRun && typeof seed.activeRun === "object" ? seed.activeRun : null
      };
    }

    function migrateLegacyCampaign() { return null; }

    function loadCampaignStore() {
      try {
        const raw = localStorage.getItem(CAMPAIGN_SAVES_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if ((p?.version === 2 || p?.version === 3) && Array.isArray(p.slots)) {
            const slots = CAMP_SLOT_IDS.map((sid, i) => p.slots[i] ? makeCampaignSave(sid, p.slots[i]) : null);
            const activeId = CAMP_SLOT_IDS.includes(p.activeId) ? p.activeId : CAMP_SLOT_IDS[0];
            const rawLast = p.lastPlayedSlotId || p.lastSessionCampaignId;
            const lastPlayedSlotId = CAMP_SLOT_IDS.includes(rawLast) && slots[slotIndexFromId(rawLast)]?.activeRun
              ? rawLast
              : null;
            return { version: 3, activeId, lastPlayedSlotId, lastSessionCampaignId: lastPlayedSlotId, slots };
          }
          if (Array.isArray(p?.saves)) {
            const idMap = new Map();
            const slots = [null, null, null];
            p.saves.slice(0, MAX_CAMP_SLOTS).forEach((s, i) => {
              if (!s) return;
              const sid = CAMP_SLOT_IDS[i];
              if (s.id) idMap.set(s.id, sid);
              slots[i] = makeCampaignSave(sid, s);
            });
            const activeId = idMap.get(p.activeId) || CAMP_SLOT_IDS[0];
            const mappedLast = idMap.get(p.lastPlayedSlotId || p.lastSessionCampaignId);
            const lastPlayedSlotId = mappedLast && slots[slotIndexFromId(mappedLast)]?.activeRun ? mappedLast : null;
            const migratedStore = { version: 3, activeId, lastPlayedSlotId, lastSessionCampaignId: lastPlayedSlotId, slots };
            try { localStorage.setItem(CAMPAIGN_SAVES_KEY, JSON.stringify(migratedStore)); } catch {}
            return migratedStore;
          }
        }
      } catch {}
      const legacy = migrateLegacyCampaign();
      const store = {
        version: 3,
        activeId: CAMP_SLOT_IDS[0],
        lastPlayedSlotId: null,
        lastSessionCampaignId: null,
        slots: [legacy, null, null]
      };
      try { localStorage.setItem(CAMPAIGN_SAVES_KEY, JSON.stringify(store)); } catch {}
      return store;
    }

    let campaignStore = loadCampaignStore();
    let campaignState = { bestVp: 0, bestStones: 0, unlocked: {} };
    let campModalMode = null;
    let savesModalMode = "manage"; // "manage" | "pick-new"
    let pendingNewGameConfig = null;
    let pendingCampAction = null;
    let pendingCampTimer = null;

    function getCampaignSaveById(id) {
      const idx = CAMP_SLOT_IDS.indexOf(id);
      return idx >= 0 ? (campaignStore.slots[idx] || null) : null;
    }

    function getActiveCampaignSave() {
      return getCampaignSaveById(campaignStore.activeId);
    }

    function ensureCampaignSlot(slotId) {
      const idx = slotIndexFromId(slotId);
      const sid = CAMP_SLOT_IDS[idx];
      if (!campaignStore.slots[idx]) {
        campaignStore.slots[idx] = makeCampaignSave(sid);
      }
      campaignStore.activeId = sid;
      saveCampaignStore();
      return campaignStore.slots[idx];
    }

    function syncCampaignStatePointer() {
      const save = getActiveCampaignSave();
      campaignState = save
        ? { bestVp: save.bestVp, bestStones: save.bestStones, unlocked: save.unlocked }
        : { bestVp: 0, bestStones: 0, unlocked: {} };
    }

    function saveCampaignStore() {
      syncCampaignStatePointer();
      try { localStorage.setItem(CAMPAIGN_SAVES_KEY, JSON.stringify(campaignStore)); } catch {}
    }

    function saveCampaign() {
      const save = getActiveCampaignSave();
      if (save) {
        save.bestVp = campaignState.bestVp;
        save.bestStones = campaignState.bestStones;
        save.unlocked = campaignState.unlocked;
        save.updatedAt = Date.now();
      }
      saveCampaignStore();
    }

    syncCampaignStatePointer();

    function isCampUnlocked(type) {
      return !!campaignState.unlocked[type];
    }

    function countUnlockedInSave(save) {
      if (!save?.unlocked) return 0;
      return CAMP_META.filter(m => save.unlocked[m.type]).length;
    }

    function clearPendingCampAction(rerender = false) {
      clearTimeout(pendingCampTimer);
      pendingCampTimer = null;
      if (pendingCampAction) {
        pendingCampAction = null;
        if (rerender) refreshCampaignUIs();
      }
    }

    function armOrConfirmCampAction(key) {
      if (pendingCampAction === key) {
        clearPendingCampAction(false);
        return true;
      }
      clearTimeout(pendingCampTimer);
      pendingCampAction = key;
      refreshCampaignUIs();
      pendingCampTimer = setTimeout(() => {
        pendingCampAction = null;
        refreshCampaignUIs();
      }, 4500);
      return false;
    }

    function serializeActiveRun(g = G, cfg = gameConfig) {
      if (!g || g.over) return null;
      const scMeta = typeof getScenarioMeta === "function" ? getScenarioMeta(g, cfg) : { text: g.campMode ? "Reliques" : "Intro" };
      const scoreVp = (() => { try { return totalVp(); } catch { return 0; } })();
      return {
        savedAt: Date.now(),
        modeLabel: scMeta.text || (g.campMode ? "Reliques" : "Intro"),
        campMode: !!g.campMode,
        scoreVp,
        cfg: {
          ...cfg,
          useCampaign: !!g.campMode,
          useCatastrophe: !!cfg?.useCatastrophe && !g.campMode,
          selectedChars: [...(cfg?.selectedChars || PERSO_TYPES.slice(0, 3))],
          campaignTypes: [...(cfg?.campaignTypes || [])]
        },
        r: g.r,
        maxR: g.maxR,
        cards: g.cards.map(c => ({
          id: c.id,
          slotKey: c.slotKey,
          type: c.type,
          name: c.name,
          icon: c.icon,
          group: c.group,
          node: c.node,
          used: c.used || 0,
          paused: c.paused || 0,
          dots: c.dots || 0,
          evoTransRound: c.evoTransRound || 0,
          evoTilePending: !!c.evoTilePending,
          evoCardPending: !!c.evoCardPending
        })),
        queueIds: g.queue.map(x => x.type === "round" ? "__round__" : x.id),
        stock: g.stock.map(s => ({ wood: s.wood || 0, fish: s.fish || 0, stone: s.stone || 0 })),
        campSpotlightTypes: (g.campSpotlightOrder || []).map(m => m.type),
        discountReady: !!g.discountReady,
        activeDiscount: g.activeDiscount || null,
        reconstruireUsedRound: Number(g.reconstruireUsedRound) || 0,
        stats: { stonesGained: Number(g.stats?.stonesGained) || 0 },
        coreStage: Number(g.coreStage) || 0,
        seenCinematics: [...(g.seenCinematics || [])],
        discovered: [...(g.discovered || [])],
        msg: g.msg || ""
      };
    }

    function isUniversePreviewing() {
      return Boolean(variantPrevUniverseId && variantPrevUniverseId !== activeUniverseId);
    }

    function persistActiveCampaignRun() {
      if (!G || isCoopMode(G) || isUniversePreviewing()) return;
      const targetSid = G.saveSlotId || G.campSaveId;
      if (!targetSid) return;
      const save = getCampaignSaveById(targetSid);
      if (!save) return;
      if (G.over) {
        save.activeRun = null;
        if (campaignStore.lastPlayedSlotId === save.id) campaignStore.lastPlayedSlotId = null;
        if (campaignStore.lastSessionCampaignId === save.id) campaignStore.lastSessionCampaignId = null;
      } else {
        const snap = serializeActiveRun(G, gameConfig);
        save.activeRun = snap;
        save.modeLabel = snap?.modeLabel || save.modeLabel || "";
        save.updatedAt = Date.now();
        campaignStore.activeId = save.id;
        campaignStore.lastPlayedSlotId = save.id;
        campaignStore.lastSessionCampaignId = save.id;
      }
      saveCampaignStore();
    }
    const persistActiveRun = persistActiveCampaignRun;

    function getLastPlayedSlotId() {
      const candidate = campaignStore.lastPlayedSlotId || campaignStore.lastSessionCampaignId;
      if (candidate) {
        const s = getCampaignSaveById(candidate);
        if (s?.activeRun?.cards?.length) return candidate;
      }
      // Fallback: most recently updated slot with an activeRun
      let best = null;
      for (const s of campaignStore.slots) {
        if (s?.activeRun?.cards?.length) {
          if (!best || (s.updatedAt || 0) > (best.updatedAt || 0)) best = s;
        }
      }
      return best ? best.id : null;
    }

    function selectCampaignSlot(slotId) {
      const idx = slotIndexFromId(slotId);
      const sid = CAMP_SLOT_IDS[idx];
      campaignStore.activeId = sid;
      syncCampaignStatePointer();
      const save = campaignStore.slots[idx];
      draftConfig.campaignTypes = save ? CAMP_META.filter(m => !!save.unlocked[m.type]).map(m => m.type) : [];
      saveCampaignStore();
      refreshCampaignUIs();
    }

    function startNextCampaignRun(saveId = null, overrideCfg = null) {
      const sid = CAMP_SLOT_IDS[slotIndexFromId(saveId || G?.saveSlotId || G?.campSaveId || campaignStore.activeId)];
      const save = ensureCampaignSlot(sid);
      const baseCfg = overrideCfg || gameConfig;
      const validCampTypes = Array.isArray(overrideCfg?.campaignTypes)
        ? overrideCfg.campaignTypes.filter(t => !!save.unlocked[t])
        : CAMP_META.filter(m => !!save.unlocked[m.type]).map(m => m.type);
      closeCampaignModal(false);
      variantOrphanSlotId = null;
      closeVariantModal(true);
      closeSettings();
      initGame({
        ...baseCfg,
        useCampaign: true,
        useCatastrophe: false,
        campaignTypes: validCampTypes
      }, { campSaveId: save.id, saveSlotId: save.id });
    }

    function resumeCampaignSave(saveId, silentBanner = false, { keepSettings = false } = {}) {
      const save = getCampaignSaveById(saveId);
      if (!save) return false;
      if (!save.activeRun || !Array.isArray(save.activeRun.cards) || !save.activeRun.cards.length) {
        startNextCampaignRun(save.id);
        return true;
      }
      campaignStore.activeId = save.id;
      campaignStore.lastPlayedSlotId = save.id;
      campaignStore.lastSessionCampaignId = save.id;
      syncCampaignStatePointer();

      const run = save.activeRun;
      const runIsCamp = run.campMode !== undefined ? !!run.campMode : !!run.cfg?.useCampaign;
      if (run.cfg) {
        gameConfig = {
          ...gameConfig,
          ...run.cfg,
          useCampaign: runIsCamp,
          useCatastrophe: !runIsCamp && !!run.cfg.useCatastrophe,
          selectedChars: [...(run.cfg.selectedChars || PERSO_TYPES.slice(0, 3))],
          campaignTypes: [...(run.cfg.campaignTypes || [])]
        };
      }

      const cards = run.cards
        .filter(c => c && DEFS[c.type])
        .map(c => {
          const def = DEFS[c.type];
          const node = def.nodes[c.node] ? c.node : def.start;
          return {
            id: c.id,
            slotKey: c.slotKey || c.type,
            type: c.type,
            name: c.name || def.name,
            icon: c.icon || def.icon,
            group: def.group,
            node,
            used: Number(c.used) || 0,
            paused: Number(c.paused) || 0,
            dots: Number(c.dots) || 0,
            evoTransRound: Number(c.evoTransRound) || 0,
            evoTilePending: Boolean(c.evoTilePending),
            evoCardPending: Boolean(c.evoCardPending)
          };
        });

      const byId = new Map(cards.map(c => [c.id, c]));
      const seen = new Set();
      let queue = [];
      for (const qid of (Array.isArray(run.queueIds) ? run.queueIds : [])) {
        if (qid === "__round__") {
          if (!seen.has("__round__")) {
            queue.push({ id: "end-round", type: "round" });
            seen.add("__round__");
          }
        } else if (byId.has(qid) && !seen.has(qid)) {
          queue.push(byId.get(qid));
          seen.add(qid);
        }
      }
      const missing = cards.filter(c => !seen.has(c.id));
      if (!seen.has("__round__")) {
        queue.push(...missing, { id: "end-round", type: "round" });
      } else if (missing.length) {
        const rIdx = queue.findIndex(x => x.type === "round");
        queue.splice(rIdx >= 0 ? rIdx : queue.length, 0, ...missing);
      }

      let campSpotlightOrder = (Array.isArray(run.campSpotlightTypes) ? run.campSpotlightTypes : [])
        .map(t => CAMP_META.find(m => m.type === t))
        .filter(Boolean);
      if (runIsCamp && !campSpotlightOrder.length) campSpotlightOrder = buildCampSpotlightOrder();

      selectedMapCardId = null;
      activeSheetCardId = null;
      variantOrphanSlotId = null;
      clearUndoStack();
      clearPendingDiscard(false);
      closeMapDrawer();
      closeCampaignModal(false);
      variantOrphanSlotId = null;
      closeVariantModal(true);
      if (!keepSettings) closeSettings();
      hideLiveBanner();

      G = {
        r: Math.max(1, Math.min(Number(run.maxR) || 8, Number(run.r) || 1)),
        maxR: Number(run.maxR) || 8,
        cards,
        queue,
        stock: Array.isArray(run.stock) ? run.stock.map(s => ({ wood: Number(s?.wood) || 0, fish: Number(s?.fish) || 0, stone: Number(s?.stone) || 0 })) : [],
        over: false,
        catResult: null,
        saveSlotId: save.id,
        campMode: runIsCamp,
        campSaveId: runIsCamp ? save.id : null,
        campSpotlightOrder: runIsCamp ? campSpotlightOrder : [],
        campEndReport: null,
        discountReady: !!run.discountReady,
        activeDiscount: run.activeDiscount || null,
        reconstruireUsedRound: Number(run.reconstruireUsedRound) || 0,
        stats: { stonesGained: Number(run.stats?.stonesGained) || 0 },
        coreStage: Number(run.coreStage) || 0,
        seenCinematics: new Set(Array.isArray(run.seenCinematics) ? run.seenCinematics : []),
        discovered: new Set(Array.isArray(run.discovered) ? run.discovered : []),
        justDiscovered: new Set(),
        msg: run.msg || `${save.name} · M${Number(run.r) || 1}`
      };

      if (filterGroup !== "all" && !cards.some(c => c.group === filterGroup)) filterGroup = "all";
      syncDiscovery(false);
      saveCampaignStore();
      syncViews();
      if (keepSettings) refreshCampaignUIs();
      if (viewType === "map") focusChoices(false);
      if (!silentBanner) {
        const modeTxt = run.modeLabel || save.modeLabel || (runIsCamp ? "Reliques" : "Partie");
        showLiveBanner(`${uiIcon("save", "ico-sm")}<span><strong>${escapeHtml(save.name)}</strong> (${escapeHtml(modeTxt)}) repris — M${G.r}/${G.maxR}</span>`, "trophy");
      }
      return true;
    }
    const resumeSaveSlot = resumeCampaignSave;

    function purgeSlotStorageAndCache(slotId, { resetCurrentRuntime = false } = {}) {
      const idx = slotIndexFromId(slotId);
      const sid = CAMP_SLOT_IDS[idx];
      const slotNeedle = sid.toLowerCase();
      try {
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k !== CAMPAIGN_SAVES_KEY && k.toLowerCase().includes(slotNeedle)) {
            toRemove.push(k);
          }
        }
        toRemove.forEach(k => localStorage.removeItem(k));
      } catch {}
      try {
        const toRemove = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const k = sessionStorage.key(i);
          if (k && k.toLowerCase().includes(slotNeedle)) toRemove.push(k);
        }
        toRemove.forEach(k => sessionStorage.removeItem(k));
      } catch {}
      failedAssetUrls.clear();
      if (resetCurrentRuntime) {
        clearUndoStack();
        clearPendingDiscard(false);
        evoRevealTileAnims.clear();
        evoRevealCardAnims.clear();
        selectedMapCardId = null;
        cachedSafeInsets = null;
        if (G) {
          G.discovered = new Set();
          G.justDiscovered = new Set();
          G.seenCinematics = new Set();
        }
      }
      return sid;
    }

    function clearCampaignSlot(slotId) {
      const idx = slotIndexFromId(slotId);
      const sid = CAMP_SLOT_IDS[idx];
      if (!campaignStore.slots[idx]) return;
      if (!armOrConfirmCampAction(`delete:${sid}`)) return;
      const settingsWasOpen = !document.getElementById("settings-modal")?.classList.contains("hidden");
      const wasCurrent = Boolean(G && (G.saveSlotId === sid || G.campSaveId === sid));
      campaignStore.slots[idx] = null;
      if (campaignStore.lastPlayedSlotId === sid) campaignStore.lastPlayedSlotId = null;
      if (campaignStore.lastSessionCampaignId === sid) campaignStore.lastSessionCampaignId = null;
      if (campaignStore.activeId === sid) draftConfig.campaignTypes = [];
      saveCampaignStore();
      purgeSlotStorageAndCache(sid, { resetCurrentRuntime: wasCurrent });

      if (savesModalMode !== "pick-new" && wasCurrent) {
        const otherSlot = campaignStore.slots.find(s => s && s.activeRun?.cards?.length);
        if (otherSlot) {
          resumeCampaignSave(otherSlot.id, true, { keepSettings: settingsWasOpen });
          showLiveBanner(`${uiIcon("trash", "ico-sm")}<span><strong>${slotLabel(idx)}</strong> supprimé · <strong>${escapeHtml(otherSlot.name)}</strong> actif</span>`);
          return;
        }
        if (settingsWasOpen) {
          variantOrphanSlotId = sid;
          G.saveSlotId = null;
          G.campSaveId = null;
          syncViews();
          refreshCampaignUIs();
          showLiveBanner(`${uiIcon("trash", "ico-sm")}<span><strong>${slotLabel(idx)}</strong> supprimé</span>`);
          openVariantModal(false, sid);
        } else {
          variantOrphanSlotId = null;
          initGame({
            ...gameConfig,
            isCoop: false,
            useCatastrophe: false,
            useCampaign: false,
            deckOrder: "ordered",
            useChars: false
          }, { saveSlotId: sid });
          refreshCampaignUIs();
          showLiveBanner(`${uiIcon("trash", "ico-sm")}<span><strong>${slotLabel(idx)}</strong> supprimé · nouvelle partie créée</span>`);
        }
        return;
      }
      renderHud();
      refreshCampaignUIs();
      showLiveBanner(`${uiIcon("trash", "ico-sm")}<span><strong>${slotLabel(idx)}</strong> supprimé</span>`);
    }

    function renderSettingsModeMeta() {
      const badgeEl = document.getElementById("settings-mode-badge");
      const metaEl = document.getElementById("settings-mode-meta");
      if (!badgeEl || !metaEl) return;
      const meta = getScenarioMeta(G, gameConfig);
      badgeEl.innerHTML = `${uiIcon(meta.icon, "ico-sm")} ${escapeHtml(meta.text)}${meta.hasChars ? " +3" : ""}`;
      const uName = currentUniverse()?.label || currentUniverse()?.shortLabel || activeUniverseId;
      const deckTxt = gameConfig.deckOrder === "ordered" ? "Ordre fixe" : "Aléatoire";
      const discTxt = discoveryMode ? "Découverte ON" : "Découverte OFF";
      const parts = [uName, deckTxt, discTxt];
      if (G && isCoopMode(G)) parts.push(`M${G.r}/${G.maxR}`);
      metaEl.textContent = parts.filter(Boolean).join(" · ");
    }

    function renderSettingsCampaignMeta() {
      const el = document.getElementById("settings-camp-meta");
      if (!el) return;
      const uShort = currentUniverse()?.badge || currentUniverse()?.label || "";
      const used = campaignStore.slots.filter(s => s?.activeRun?.cards?.length).length;
      const countTxt = used ? `${used}/3 occupés` : "3 vides";
      el.textContent = uShort ? `${uShort} · ${countTxt}` : countTxt;
    }

    function renderSettingsSlotsList() {
      const listEl = document.getElementById("settings-slots-list");
      if (!listEl) return;
      const curSid = G?.saveSlotId || G?.campSaveId || campaignStore.activeId;
      listEl.innerHTML = CAMP_SLOT_IDS.map((sid, i) => {
        const save = campaignStore.slots[i];
        const label = slotLabel(i);
        const hasRun = !!(save?.activeRun?.cards?.length);
        const isCurrent = sid === curSid && hasRun && !G?.over;
        const confirmDel = pendingCampAction === `delete:${sid}`;

        if (!save || !hasRun) {
          const unl = save ? countUnlockedInSave(save) : 0;
          const metaTxt = unl > 0 ? `Libre · ${unl}/9 reliques` : "Vide — prêt pour une partie";
          return `<div class="s-slot-card empty">
            <div class="s-slot-info">
              <div class="s-slot-title"><span>${label}</span><span class="badge">Vide</span></div>
              <div class="s-slot-meta">${metaTxt}</div>
            </div>
            <div class="s-slot-btns">
              <button type="button" class="btn btn-primary" onclick="openVariantModal(false,'${sid}')">${uiIcon("plus", "ico-sm")} Jouer</button>
              ${save ? `<button type="button" class="btn btn-danger ${confirmDel ? "btn-confirm-warn" : ""}" onclick="clearCampaignSlot('${sid}')" title="Supprimer">${confirmDel ? "Confirmer ?" : uiIcon("trash", "ico-sm")}</button>` : ""}
            </div>
          </div>`;
        }

        const modeTxt = save.activeRun.modeLabel || save.modeLabel || (save.activeRun.campMode ? "Reliques" : "Intro");
        const vpTxt = save.activeRun.scoreVp != null ? ` · ${save.activeRun.scoreVp}★` : "";
        return `<div class="s-slot-card occupied ${isCurrent ? "active" : ""}">
          <div class="s-slot-info">
            <div class="s-slot-title"><span>${label}</span>${isCurrent ? `<span class="badge accent">Actif</span>` : `<span class="badge s-slot-occ-badge">● Occupé</span>`}</div>
            <div class="s-slot-meta">${escapeHtml(modeTxt)} · M${save.activeRun.r}/${save.activeRun.maxR || 8}${vpTxt}</div>
          </div>
          <div class="s-slot-btns">
            ${isCurrent ? "" : `<button type="button" class="btn btn-primary" onclick="resumeCampaignSave('${sid}')">Charger</button>`}
            <button type="button" class="btn btn-danger ${confirmDel ? "btn-confirm-warn" : ""}" onclick="clearCampaignSlot('${sid}')" title="Supprimer">${confirmDel ? "Confirmer ?" : uiIcon("trash", "ico-sm")}</button>
          </div>
        </div>`;
      }).join("");
      const allOccupied = CAMP_SLOT_IDS.every((_, i) => !!(campaignStore.slots[i]?.activeRun?.cards?.length));
      const showCoopShortcut = typeof coopShouldShowMultiUi === "function" ? !coopShouldShowMultiUi() : true;
      if (allOccupied && showCoopShortcut) {
        listEl.innerHTML += `<div style="display:flex;gap:6px;margin-top:2px;">
          <button type="button" class="btn" style="flex:1;" onclick="openVariantModal()">${uiIcon("plus", "ico-sm")} Nouvelle partie</button>
          <button type="button" class="btn" style="flex:1;" onclick="openCoopModal('create')">${uiIcon("users", "ico-sm")} Coop 2J</button>
        </div>`;
      } else if (allOccupied) {
        listEl.innerHTML += `<button type="button" class="btn" style="width:100%;margin-top:2px;" onclick="openVariantModal()">${uiIcon("plus", "ico-sm")} Nouvelle partie</button>`;
      } else if (showCoopShortcut) {
        listEl.innerHTML += `<button type="button" class="btn" style="width:100%;margin-top:2px;" onclick="openCoopModal('create')">${uiIcon("users", "ico-sm")} Coop 2J</button>`;
      }
    }

    function selectVariantSlot(slotId) {
      const sid = CAMP_SLOT_IDS[slotIndexFromId(slotId)];
      variantTargetSlotId = sid;
      selectCampaignSlot(sid);
      renderVariantModal();
    }

    function renderVariantCampSaveBar() {
      const sec = document.getElementById("variant-slot-section");
      if (sec) sec.classList.toggle("hidden", variantSlotLocked);
      const bar = document.getElementById("variant-slot-bar");
      if (!bar) return;
      const activeIdx = slotIndexFromId(variantTargetSlotId || campaignStore.activeId);
      const activeSid = CAMP_SLOT_IDS[activeIdx];
      let usedCount = 0;
      bar.innerHTML = CAMP_SLOT_IDS.map((sid, i) => {
        const s = campaignStore.slots[i];
        const isSel = sid === activeSid;
        const hasRun = !!(s?.activeRun?.cards?.length);
        if (hasRun) usedCount++;
        const modeTxt = hasRun ? (s.activeRun.modeLabel || s.modeLabel || (s.activeRun.campMode ? "Reliques" : "Intro")) : "";
        const tagHtml = hasRun
          ? `<span class="vslot-tag occupied">● Occupé</span>`
          : `<span class="vslot-tag empty">Libre</span>`;
        const sub = !hasRun ? "Vide" : `${escapeHtml(modeTxt)} · M${s.activeRun.r}/${s.activeRun.maxR || 8}`;
        return `<button type="button" class="vslot-pill ${isSel ? "active" : ""} ${!hasRun ? "empty" : "occupied"}" onclick="selectVariantSlot('${sid}')">
          <strong>${slotLabel(i)}</strong>
          ${tagHtml}
          <span class="vslot-sub">${sub}</span>
        </button>`;
      }).join("");
      const hintEl = document.getElementById("variant-slot-hint");
      if (hintEl) {
        const selHasRun = !!(campaignStore.slots[activeIdx]?.activeRun?.cards?.length);
        hintEl.classList.toggle("warn", selHasRun);
        if (selHasRun) {
          hintEl.textContent = `${slotLabel(activeIdx)} occupé (sera remplacé)`;
        } else {
          hintEl.textContent = usedCount > 0 ? `${usedCount}/3 occupé${usedCount > 1 ? "s" : ""}` : "3 libres";
        }
      }
    }

    function refreshCampaignUIs() {
      renderSettingsModeMeta();
      renderSettingsCampaignMeta();
      renderSettingsSlotsList();
      renderVariantCampSaveBar();
      const varModal = document.getElementById("variant-modal");
      if (varModal && !varModal.classList.contains("hidden")) renderVariantModal();
      const campModal = document.getElementById("camp-modal");
      if (campModal && !campModal.classList.contains("hidden") && campModalMode) openCampaignModal(campModalMode);
    }

    function evaluateCampaignChallenge(m, g = G, scoreVp = totalVp()) {
      const def = DEFS[m.type];
      const alreadyUnlocked = !!campaignState.unlocked[m.type];
      const inDeck = !!g?.cards?.some(c => c.type === m.type);
      let done = false, pct = 0, failed = false, detail = "";

      if (m.type === "camp_oeuf") {
        done = scoreVp >= 28;
        pct = Math.min(100, Math.round((Math.max(0, scoreVp) / 28) * 100));
        detail = done ? "28★ atteintes ✓" : `${scoreVp}/28★ (manque ${Math.max(0, 28 - scoreVp)}★)`;
      } else if (m.type === "camp_prisme") {
        const st = g?.stats?.stonesGained || 0;
        done = st >= 10 && scoreVp >= 26;
        pct = Math.min(100, Math.round(((Math.min(1, st / 10) + Math.min(1, Math.max(0, scoreVp) / 26)) / 2) * 100));
        detail = `${st}/10🔮 · ${scoreVp}/26★`;
      } else if (m.type === "camp_harmonie") {
        const mOk = g.cards.filter(c => c.type === "monolithe").every(c => c.node === "N0");
        failed = !mOk;
        done = mOk && scoreVp >= 30;
        pct = failed ? 0 : Math.min(100, Math.round((Math.max(0, scoreVp) / 30) * 100));
        detail = failed ? "Monolithe éveillé (impossible cette partie)" : `Monolithes N0 ✓ · ${scoreVp}/30★`;
      } else if (m.type === "camp_alchimie") {
        const tr = g.cards.filter(c => c.type === "transmuteur");
        const tOk = tr.filter(c => nodeLevel(c.node) >= 2).length;
        done = scoreVp >= 30 && tr.length > 0 && tOk === tr.length;
        pct = Math.min(100, Math.round(((tOk / Math.max(1, tr.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 30) * 0.5) * 100));
        detail = `Transmuteurs N2 : ${tOk}/${tr.length} · ${scoreVp}/30★`;
      } else if (m.type === "camp_essaim") {
        const cv = g.cards.filter(c => c.type === "couveuse");
        const cOk = cv.filter(c => nodeLevel(c.node) >= 2).length;
        done = scoreVp >= 30 && cv.length > 0 && cOk === cv.length;
        pct = Math.min(100, Math.round(((cOk / Math.max(1, cv.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 30) * 0.5) * 100));
        detail = `Couveuses N2 : ${cOk}/${cv.length} · ${scoreVp}/30★`;
      } else if (m.type === "camp_plasma") {
        const fs = g.cards.filter(c => c.type === "fissure");
        const fOk = fs.filter(c => nodeLevel(c.node) >= 2).length;
        done = scoreVp >= 32 && fs.length > 0 && fOk === fs.length;
        pct = Math.min(100, Math.round(((fOk / Math.max(1, fs.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 32) * 0.5) * 100));
        detail = `Fissures N2+ : ${fOk}/${fs.length} · ${scoreVp}/32★`;
      } else if (m.type === "camp_radar") {
        done = scoreVp >= 40;
        pct = Math.min(100, Math.round((Math.max(0, scoreVp) / 40) * 100));
        detail = done ? "40★ atteintes ✓" : `${scoreVp}/40★ (manque ${Math.max(0, 40 - scoreVp)}★)`;
      } else if (m.type === "camp_arche") {
        const ms = g.cards.filter(c => c.type === "monolithe");
        const mOk = ms.filter(c => nodeLevel(c.node) >= 3).length;
        done = scoreVp >= 34 && ms.length > 0 && mOk === ms.length;
        pct = Math.min(100, Math.round(((mOk / Math.max(1, ms.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 34) * 0.5) * 100));
        detail = `Monolithes N3 : ${mOk}/${ms.length} · ${scoreVp}/34★`;
      } else if (m.type === "camp_coeur_z9") {
        const bs = g.cards.filter(c => ["prod", "comm", "monu"].includes(c.group));
        const n1Ok = bs.filter(c => nodeLevel(c.node) >= 1).length;
        const n2Ok = bs.filter(c => nodeLevel(c.node) >= 2).length;
        done = bs.length > 0 && n1Ok === bs.length && n2Ok >= 10;
        pct = Math.min(100, Math.round(((n1Ok / Math.max(1, bs.length)) * 0.5 + Math.min(1, n2Ok / 10) * 0.5) * 100));
        detail = `Base N1+ : ${n1Ok}/${bs.length} · N2+ : ${n2Ok}/10`;
      } else if (m.type === "camp_statue") {
        const reqVp = m.unlockVp || 30;
        done = scoreVp >= reqVp;
        pct = Math.min(100, Math.round((Math.max(0, scoreVp) / reqVp) * 100));
        detail = done ? `${reqVp}★ atteintes ✓` : `${scoreVp}/${reqVp}★ (manque ${Math.max(0, reqVp - scoreVp)}★)`;
      } else if (m.type === "camp_coeur") {
        const st = g?.stats?.stonesGained || 0;
        const reqSt = m.unlockStones || 9;
        const reqVp = m.unlockVp || 25;
        done = st >= reqSt && scoreVp >= reqVp;
        pct = Math.min(100, Math.round(((Math.min(1, st / reqSt) + Math.min(1, Math.max(0, scoreVp) / reqVp)) / 2) * 100));
        detail = `${st}/${reqSt}${IC.stone} · ${scoreVp}/${reqVp}★`;
      } else if (m.type === "camp_esprit") {
        const tOk = g.cards.filter(c => c.type === "temple").every(c => c.node === "N0");
        const tName = currentUniverse().roles.templeName;
        const tPlur = currentUniverse().roles.templePlural;
        failed = !tOk;
        done = tOk && scoreVp >= 30;
        pct = failed ? 0 : Math.min(100, Math.round((Math.max(0, scoreVp) / 30) * 100));
        detail = failed ? `${tName} évolué (impossible cette partie)` : `${tPlur} N0 ✓ · ${scoreVp}/30★`;
      } else if (m.type === "camp_conque") {
        const mc = g.cards.filter(c => c.type === "marche" || c.type === "commerce");
        const mcOk = mc.filter(c => c.node === "N2").length;
        done = scoreVp >= 32 && mc.length > 0 && mcOk === mc.length;
        pct = Math.min(100, Math.round(((mcOk / Math.max(1, mc.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 32) * 0.5) * 100));
        const mName = DEFS.marche?.name || "Marché";
        const cName = DEFS.commerce?.name || "Commerce";
        detail = `${mName}/${cName} N2 : ${mcOk}/${mc.length} · ${scoreVp}/32★`;
      } else if (m.type === "camp_dent") {
        const ps = g.cards.filter(c => c.type === "peche");
        const pOk = ps.filter(c => c.node === "N2").length;
        done = scoreVp >= 30 && ps.length > 0 && pOk === ps.length;
        pct = Math.min(100, Math.round(((pOk / Math.max(1, ps.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 30) * 0.5) * 100));
        detail = `${DEFS.peche?.name || "Pêche"} N2 : ${pOk}/${ps.length} · ${scoreVp}/30★`;
      } else if (m.type === "camp_hache") {
        const fs = g.cards.filter(c => c.type === "foret");
        const fOk = fs.filter(c => nodeLevel(c.node) >= 2).length;
        done = scoreVp >= 34 && fs.length > 0 && fOk === fs.length;
        pct = Math.min(100, Math.round(((fOk / Math.max(1, fs.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 34) * 0.5) * 100));
        detail = `${DEFS.foret?.name || "Forêt"} N2+ : ${fOk}/${fs.length} · ${scoreVp}/34★`;
      } else if (m.type === "camp_vision") {
        done = scoreVp >= 40;
        pct = Math.min(100, Math.round((Math.max(0, scoreVp) / 40) * 100));
        detail = done ? "40★ atteintes ✓" : `${scoreVp}/40★ (manque ${Math.max(0, 40 - scoreVp)}★)`;
      } else if (m.type === "camp_monument") {
        const ts = g.cards.filter(c => c.type === "temple");
        const tOk = ts.filter(c => nodeLevel(c.node) >= 3).length;
        done = scoreVp >= 30 && ts.length > 0 && tOk === ts.length;
        pct = Math.min(100, Math.round(((tOk / Math.max(1, ts.length)) * 0.5 + Math.min(1, Math.max(0, scoreVp) / 30) * 0.5) * 100));
        detail = `${currentUniverse().roles.templePlural} N3 : ${tOk}/${ts.length} · ${scoreVp}/30★`;
      } else if (m.type === "camp_baton") {
        const bs = g.cards.filter(c => ["prod", "comm", "monu"].includes(c.group));
        const bOk = bs.filter(c => nodeLevel(c.node) >= 2).length;
        done = bs.length > 0 && bOk === bs.length;
        pct = Math.min(100, Math.round((bOk / Math.max(1, bs.length)) * 100));
        detail = `Base N2+ : ${bOk}/${bs.length} cartes`;
      }
      const close = !done && !failed && pct >= 60;
      return { meta: m, def, done, alreadyUnlocked, inDeck, pct, close, failed, detail };
    }

    function buildCampaignEndReport(g = G, scoreVp = totalVp()) {
      const evals = CAMP_META.map(m => evaluateCampaignChallenge(m, g, scoreVp));
      const newlyUnlocked = evals.filter(e => e.done && !e.alreadyUnlocked);
      const achievedAlready = evals.filter(e => e.done && e.alreadyUnlocked);
      const close = evals.filter(e => !e.done && !e.failed && !e.alreadyUnlocked && e.pct >= 60).sort((a, b) => b.pct - a.pct);
      let nearest = [];
      if (!close.length) {
        nearest = evals.filter(e => !e.done && !e.failed && !e.alreadyUnlocked).sort((a, b) => b.pct - a.pct).slice(0, 3);
        if (!nearest.length) {
          nearest = evals.filter(e => !e.done && !e.failed).sort((a, b) => b.pct - a.pct).slice(0, 3);
        }
      }
      const rank = e => {
        if (e.done && !e.alreadyUnlocked) return 0;
        if (!e.done && !e.failed && !e.alreadyUnlocked && e.pct >= 60) return 1;
        if (e.done && e.alreadyUnlocked) return 2;
        if (!e.done && !e.failed) return 3;
        return 4;
      };
      const all = [...evals].sort((a, b) => (rank(a) - rank(b)) || (b.pct - a.pct));
      return { scoreVp, newlyUnlocked, achievedAlready, close, nearest, all };
    }

    function buildCampSpotlightOrder() {
      return [
        ...shuffle(CAMP_META.filter(m => !campaignState.unlocked[m.type])),
        ...shuffle(CAMP_META.filter(m => campaignState.unlocked[m.type]))
      ];
    }

    function rerollIntroChallenge() {
      if (!G?.campMode) return;
      const curType = G.campSpotlightOrder?.[0]?.type;
      let next = buildCampSpotlightOrder();
      if (next.length > 1 && next[0].type === curType) {
        const lockedCount = CAMP_META.filter(m => !campaignState.unlocked[m.type]).length;
        const swapPool = lockedCount > 1 ? lockedCount : next.length;
        const swapIdx = 1 + Math.floor(Math.random() * (swapPool - 1));
        [next[0], next[swapIdx]] = [next[swapIdx], next[0]];
      }
      G.campSpotlightOrder = next;
      persistActiveCampaignRun();
      renderCampaignWidgets();
      openCampaignModal("intro");
    }

    function getRoundChallengeMeta(g = G, roundNum = g?.r) {
      if (!g?.campMode || !g.campSpotlightOrder?.length) return null;
      return g.campSpotlightOrder[(Math.max(1, roundNum) - 1) % g.campSpotlightOrder.length];
    }

    function announceRoundChallenge() {
      if (!G?.campMode || G.over) return;
      const m = getRoundChallengeMeta(G);
      if (!m) return;
      const ev = evaluateCampaignChallenge(m, G);
      showLiveBanner(`${uiIcon("trophy")}<span><strong>M${G.r}</strong> · ${ev.def.name} — ${ev.detail}</span>`, "trophy");
    }

    function getRevealedCampaignChallenges(g = G) {
      if (!g?.campMode || !Array.isArray(g.campSpotlightOrder) || !g.campSpotlightOrder.length) return [];
      const count = Math.min(g.campSpotlightOrder.length, Math.max(1, Number(g.r) || 1));
      return g.campSpotlightOrder.slice(0, count);
    }

    function renderCampaignWidgets() {
      const mapPill = document.getElementById("camp-map-pill");
      const sheetBar = document.getElementById("camp-sheet-bar");
      // Map view displays campaign objectives directly as hex cards (never as a side % pill)
      if (mapPill) mapPill.classList.add("hidden");
      if (!G?.campMode || G.over) {
        if (sheetBar) sheetBar.classList.add("hidden");
        return;
      }
      const m = getRoundChallengeMeta(G);
      if (!m) return;
      const ev = evaluateCampaignChallenge(m, G);
      if (sheetBar) {
        const html = `${uiIcon("trophy", "ico-sm")} <span>M${G.r}</span> <strong>${ev.def.name}</strong>`;
        sheetBar.innerHTML = `<div style="display:flex;align-items:center;gap:6px;">${html}</div><span class="badge ${ev.done ? "ok" : ""}">${ev.done ? uiIcon("check", "ico-sm") : "En cours"}</span>`;
        sheetBar.classList.remove("hidden");
      }
    }

    function openCampaignModal(mode = "live") {
      closeSettings();
      closeOrder();
      closeEvo();
      closeMapDrawer();
      campModalMode = mode;

      const title = document.getElementById("camp-modal-title");
      const sub = document.getElementById("camp-modal-sub");
      const list = document.getElementById("camp-modal-list");
      const foot = document.getElementById("camp-modal-foot");
      const activeSave = getCampaignSaveById(G?.campSaveId) || getActiveCampaignSave();
      const saveLabel = activeSave ? escapeHtml(activeSave.name) : "Campagne";
      const unlockedCount = CAMP_META.filter(m => campaignState.unlocked[m.type]).length;

      if (mode === "intro") {
        const order = G?.campSpotlightOrder?.length ? G.campSpotlightOrder : buildCampSpotlightOrder();
        const spot = order[0];
        const spotDef = DEFS[spot.type];
        const spotUnl = !!campaignState.unlocked[spot.type];
        title.innerHTML = `${uiIcon("trophy")} ${saveLabel}`;
        sub.innerHTML = `${unlockedCount}/9 défis · sauvegarde auto`;
        const heroHtml = `<div class="camp-hero clickable" role="button" tabindex="0" onclick="openChallengeDrawer('${spot.type}')">
          <div class="camp-hero-art">${getIllus(spot.type, "N2")}</div>
          <div class="camp-hero-body">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge vp">${uiIcon("dice", "ico-sm")} Défi M1</span>
              ${spotUnl ? `<span class="badge ok">${uiIcon("check", "ico-sm")} Débloqué</span>` : `<span class="badge accent">À débloquer</span>`}
            </div>
            <div class="camp-hero-title">${spotDef.name}</div>
            ${spot.lore ? `<div class="camp-hero-lore">« ${escapeHtml(spot.lore)} »</div>` : ""}
            <div class="camp-card-meta">${spot.unlockDesc}</div>
            <div class="camp-card-meta">${spot.rewardDesc || ""}</div>
          </div>
        </div>`;
        const othersHtml = order.slice(1).map(m => {
          const def = DEFS[m.type];
          const unl = !!campaignState.unlocked[m.type];
          const inDeck = !!G?.cards?.some(c => c.type === m.type);
          const badge = inDeck
            ? `<span class="badge accent">En jeu</span>`
            : unl
              ? `<span class="badge ok">${uiIcon("check", "ico-sm")}</span>`
              : `<span class="badge">${uiIcon("lock", "ico-sm")}</span>`;
          return `<div class="camp-card clickable ${unl ? "done" : ""}" role="button" tabindex="0" onclick="openChallengeDrawer('${m.type}')">
            <div class="camp-card-row">
              <div class="camp-thumb">${getIllus(m.type, "N1")}</div>
              <div class="camp-card-body">
                <div class="camp-card-head">
                  <span>${def.name}</span>
                  ${badge}
                </div>
                <div class="camp-card-meta">${m.unlockDesc}</div>
              </div>
            </div>
          </div>`;
        }).join("");
        list.innerHTML = heroHtml + othersHtml;
        foot.innerHTML = `<button type="button" class="btn" onclick="rerollIntroChallenge()">${uiIcon("dice")} Autre</button>
          <button type="button" class="btn btn-primary" onclick="closeCampaignModal(true)">${uiIcon("play")} Jouer</button>`;
      } else if (mode === "end" && G?.campEndReport) {
        const rep = G.campEndReport;
        title.innerHTML = `${uiIcon("trophy")} ${saveLabel} · Bilan`;
        sub.innerHTML = `<strong>${rep.newlyUnlocked.length}</strong> nouveau(x) · ${vpHtml(rep.scoreVp, "ri ri-sm")} · ${unlockedCount}/9`;
        list.innerHTML = rep.all.map(e => {
          const cls = e.done ? "done" : e.failed ? "failed" : e.close ? "close" : "";
          const badge = e.done && !e.alreadyUnlocked
            ? `<span class="badge ok">${uiIcon("check", "ico-sm")} Nouveau</span>`
            : e.done
              ? `<span class="badge ok">${uiIcon("check", "ico-sm")}</span>`
              : e.failed
                ? `<span class="badge">${uiIcon("close", "ico-sm")}</span>`
                : `<span class="badge ${e.close ? "accent" : ""}">${e.pct}%</span>`;
          return `<div class="camp-card clickable ${cls}" role="button" tabindex="0" onclick="openChallengeDrawer('${e.meta.type}')">
            <div class="camp-card-row">
              <div class="camp-thumb">${getIllus(e.meta.type, e.done ? "N2" : "N0")}</div>
              <div class="camp-card-body">
                <div class="camp-card-head">
                  <span>${e.def.name}</span>
                  ${badge}
                </div>
                <div class="camp-card-meta">${e.detail}</div>
                <div class="camp-bar"><i style="width:${e.pct}%"></i></div>
              </div>
            </div>
          </div>`;
        }).join("");
        foot.innerHTML = `<button type="button" class="btn" onclick="closeCampaignModal(false)">Fermer</button>
          <button type="button" class="btn btn-primary" onclick="startNextCampaignRun()">${uiIcon("play")} Suivante</button>`;
      } else {
        const spot = getRoundChallengeMeta(G);
        const scoreVp = totalVp();
        const order = G?.campSpotlightOrder?.length ? G.campSpotlightOrder : CAMP_META;
        title.innerHTML = `${uiIcon("trophy")} ${saveLabel} · M${G.r}/${G.maxR}`;
        sub.innerHTML = spot
          ? `<strong>${DEFS[spot.type].name}</strong> · ${vpHtml(scoreVp, "ri ri-sm")} · ${resIconHtml("stone", "ri ri-sm")} ${G.stats?.stonesGained || 0} · ${unlockedCount}/9`
          : `${vpHtml(scoreVp, "ri ri-sm")} · ${unlockedCount}/9`;
        list.innerHTML = order.map(m => {
          const e = evaluateCampaignChallenge(m, G, scoreVp);
          const isSpot = spot && spot.type === m.type;
          const cls = isSpot ? "spot" : e.done ? "done" : e.failed ? "failed" : e.close ? "close" : "";
          const badge = isSpot
            ? `<span class="badge vp">M${G.r}</span>`
            : e.done
              ? `<span class="badge ok">${uiIcon("check", "ico-sm")}</span>`
              : e.failed
                ? `<span class="badge">${uiIcon("close", "ico-sm")}</span>`
                : `<span class="badge ${e.close ? "accent" : ""}">${e.pct}%</span>`;
          return `<div class="camp-card clickable ${cls}" role="button" tabindex="0" onclick="openChallengeDrawer('${m.type}')">
            <div class="camp-card-row">
              <div class="camp-thumb">${getIllus(m.type, e.done || isSpot ? "N2" : "N0")}</div>
              <div class="camp-card-body">
                <div class="camp-card-head">
                  <span>${e.def.name}</span>
                  ${badge}
                </div>
                <div class="camp-card-meta">${e.detail}</div>
                <div class="camp-bar"><i style="width:${e.pct}%"></i></div>
              </div>
            </div>
          </div>`;
        }).join("");
        foot.innerHTML = `<button type="button" class="btn btn-primary" onclick="closeCampaignModal(false)">Continuer</button>`;
      }

      document.getElementById("camp-modal").classList.remove("hidden");
    }

    function closeCampaignModal(triggerStart = false) {
      const modal = document.getElementById("camp-modal");
      if (modal) modal.classList.add("hidden");
      const wasIntro = campModalMode === "intro";
      campModalMode = null;
      if (triggerStart || wasIntro) {
        announceRoundChallenge();
      }
    }

    function campaignEndSummaryHtml() {
      const rep = G?.campEndReport;
      if (!rep) return "";
      let html = `<div class="camp-end-box">`;
      if (rep.newlyUnlocked.length) {
        html += `<div class="camp-end-title">${uiIcon("trophy", "ico-sm")} Débloqué(s)</div>`;
        html += rep.newlyUnlocked.map(e => `<div class="camp-end-row">
          <div class="camp-end-row-top"><span>${e.def.name}</span><span style="color:var(--ok);">100%</span></div>
        </div>`).join("");
      } else if (rep.achievedAlready.length) {
        html += `<div class="camp-end-title">${uiIcon("check", "ico-sm")} Réussi(s)</div>`;
        html += rep.achievedAlready.slice(0, 3).map(e => `<div class="camp-end-row">
          <div class="camp-end-row-top"><span>${e.def.name}</span><span style="color:var(--ok);">${uiIcon("check", "ico-sm")}</span></div>
        </div>`).join("");
      }
      const nearList = rep.close.length ? rep.close : rep.nearest;
      if (nearList.length) {
        html += `<div class="camp-end-title" style="margin-top:2px;">${uiIcon("target", "ico-sm")} Proches</div>`;
        html += nearList.slice(0, 3).map(e => `<div class="camp-end-row">
          <div class="camp-end-row-top"><span>${e.def.name}</span><span>${e.pct}%</span></div>
          <div class="camp-bar"><i style="width:${e.pct}%"></i></div>
        </div>`).join("");
      }
      html += `<button type="button" class="btn" style="min-height:44px;padding:8px 16px;font-size:14px;align-self:center;margin-top:2px;" onclick="openCampaignModal('end')">${uiIcon("trophy", "ico-sm")} Voir les 9 défis</button></div>`;
      return html;
    }

    function checkCampaignUnlocks(scoreVp) {
      if (!G?.campMode || !G.campSaveId) return;
      const save = getCampaignSaveById(G.campSaveId);
      if (!save) return;
      campaignStore.activeId = save.id;
      syncCampaignStatePointer();
      G.campEndReport = buildCampaignEndReport(G, scoreVp);
      if (scoreVp > save.bestVp) save.bestVp = scoreVp;
      const stones = G?.stats?.stonesGained || 0;
      if (stones > save.bestStones) save.bestStones = stones;
      const newly = [];
      for (const m of CAMP_META) {
        if (save.unlocked[m.type]) continue;
        const ok = m.unlockCheck
          ? m.unlockCheck(G, scoreVp)
          : ((!m.unlockVp || scoreVp >= m.unlockVp) && (!m.unlockStones || stones >= m.unlockStones));
        if (ok) {
          save.unlocked[m.type] = true;
          newly.push(DEFS[m.type]);
        }
      }
      save.gamesPlayed = (save.gamesPlayed || 0) + 1;
      save.activeRun = null;
      save.updatedAt = Date.now();
      if (campaignStore.lastSessionCampaignId === save.id) campaignStore.lastSessionCampaignId = null;
      saveCampaignStore();
      if (newly.length) {
        const last = newly[newly.length - 1];
        showLiveBanner(`<span>🏅</span><span>Défi de campagne débloqué : <strong>${last.icon} ${last.name}</strong> !</span>`, "trophy");
      }
    }

    // ==================== BUNDLE STOCK & CARD ENGINE ====================
    function totals(stock) {
      const t = { wood: 0, fish: 0, stone: 0 };
      for (const slot of stock) {
        t.wood += slot.wood || 0;
        t.fish += slot.fish || 0;
        t.stone += slot.stone || 0;
      }
      return t;
    }

    function canAfford(stock, cost) {
      if (!cost) return false;
      const t = totals(stock);
      return (t.wood >= (cost.wood || 0)) && (t.fish >= (cost.fish || 0)) && (t.stone >= (cost.stone || 0));
    }

    function pay(stock, cost) {
      const rem = { wood: cost.wood || 0, fish: cost.fish || 0, stone: cost.stone || 0 };
      // Consume smallest lots first so slots empty out cleanly (Palm Island storage efficiency)
      for (const r of ["wood", "fish", "stone"]) {
        while (rem[r] > 0) {
          let bestIdx = -1;
          let bestSize = Infinity;
          for (let i = 0; i < stock.length; i++) {
            const avail = stock[i][r] || 0;
            if (avail <= 0) continue;
            const tot = (stock[i].wood || 0) + (stock[i].fish || 0) + (stock[i].stone || 0);
            if (tot < bestSize) {
              bestSize = tot;
              bestIdx = i;
            }
          }
          if (bestIdx < 0) break;
          const take = Math.min(stock[bestIdx][r], rem[r]);
          stock[bestIdx][r] -= take;
          rem[r] -= take;
        }
      }
      for (let i = stock.length - 1; i >= 0; i--) {
        if ((stock[i].wood || 0) + (stock[i].fish || 0) + (stock[i].stone || 0) <= 0) {
          stock.splice(i, 1);
        }
      }
    }

    let pendingDiscardIdx = null;
    let pendingDiscardTimer = null;

    function clearPendingDiscard(rerender = false) {
      if (pendingDiscardTimer) {
        clearTimeout(pendingDiscardTimer);
        pendingDiscardTimer = null;
      }
      if (pendingDiscardIdx !== null) {
        pendingDiscardIdx = null;
        if (rerender && G) renderHud();
      }
    }

    function discardStockSlot(idx) {
      if (!G || G.over || idx < 0 || idx >= G.stock.length) return;
      if (isWaitingForPeer(G)) {
        showLiveBanner(`<span>⏳</span><span>En attente de <strong>${escapeHtml(G.coop.peerName)}</strong> pour la manche suivante.</span>`);
        return;
      }
      if (pendingDiscardIdx !== idx) {
        clearPendingDiscard(false);
        pendingDiscardIdx = idx;
        G.msg = `Confirmer la défausse de ${fmt(G.stock[idx])} ? (cliquer à nouveau)`;
        pendingDiscardTimer = setTimeout(() => {
          pendingDiscardIdx = null;
          pendingDiscardTimer = null;
          if (G) renderHud();
        }, 3000);
        renderHud();
        return;
      }
      clearPendingDiscard(false);
      commitUndoSnapshot(createGameSnapshot("discard"));
      const [removed] = G.stock.splice(idx, 1);
      G.msg = `Lot défaussé : ${fmt(removed)}`;
      syncViews();
    }

    function cloneStock(stock) {
      return stock.map(s => ({ wood: s.wood || 0, fish: s.fish || 0, stone: s.stone || 0 }));
    }

    function maxSlots(g = G) {
      if (!g) return 4;
      const capChar = currentUniverse().roles.stockCapChar; return g.cards.some(c => c.type === capChar && nodeLevel(c.node) >= 1) ? 5 : 4;
    }

    function topCount() {
      return 2;
    }

    function hasReconstruire(g = G) {
      return !!g && g.cards.some(c => c.type === "sup_reconstruire" && c.node === "N1");
    }

    function isStartOfRound(g = G) {
      if (!g || g.over) return false;
      const roundIdx = g.queue.findIndex(x => x.type === "round");
      return roundIdx === g.queue.length - 1;
    }

    function canUseReconstruire(g = G) {
      if (!g || g.over || !hasReconstruire(g)) return false;
      if (g.reconstruireUsedRound === g.r) return false;
      if (!isStartOfRound(g)) return false;
      const roundIdx = g.queue.findIndex(x => x.type === "round");
      return roundIdx >= 2;
    }

    function isCoopMode(g = G) {
      return Boolean(g && g.coop && g.coop.active);
    }

    function isWaitingForPeer(g = G) {
      return isCoopMode(g) && !g.over && (g.coop.selfRoundDone >= g.r) && (g.coop.peerRoundDone < g.r);
    }

    function hasMonolitheN1(g = G) {
      return Boolean(g && Array.isArray(g.cards) && g.cards.some(c => (c.type === "monolithe" || c.type === "temple") && nodeLevel(c.node) >= 1));
    }

    function isEnvoiUnlocked(g = G) {
      return Boolean(isCoopMode(g) && g.cards.some(c => c.type === "sup_envoi" && c.node === "N1"));
    }

    function getCatStageTotalCost(card, edge, g = G) {
      const base = edge?.cost || {};
      const mult = (card && card.group === "cat" && isCoopMode(g)) ? 2 : 1;
      return {
        wood: (base.wood || 0) * mult,
        fish: (base.fish || 0) * mult,
        stone: (base.stone || 0) * mult
      };
    }

    function getCatRemainingCost(card, edge, g = G) {
      const tot = getCatStageTotalCost(card, edge, g);
      if (!(card && card.group === "cat" && isCoopMode(g))) return tot;
      const prog = g.coop.catProgress || { wood: 0, fish: 0, stone: 0 };
      return {
        wood: Math.max(0, tot.wood - (prog.wood || 0)),
        fish: Math.max(0, tot.fish - (prog.fish || 0)),
        stone: Math.max(0, tot.stone - (prog.stone || 0))
      };
    }

    function getMaxAffordableCatContrib(card, edge, g = G) {
      const rem = getCatRemainingCost(card, edge, g);
      const t = totals(g?.stock || []);
      return {
        wood: Math.min(rem.wood, t.wood),
        fish: Math.min(rem.fish, t.fish),
        stone: Math.min(rem.stone, t.stone)
      };
    }

    function sumCost(obj) {
      return (obj?.wood || 0) + (obj?.fish || 0) + (obj?.stone || 0);
    }

    function effectiveEdgeCost(card, edge, g = G) {
      const base = (card && card.group === "cat" && isCoopMode(g))
        ? getCatRemainingCost(card, edge, g)
        : (edge?.cost || {});
      const c = {
        wood: base.wood || 0,
        fish: base.fish || 0,
        stone: base.stone || 0
      };
      if (g?.discountReady && g?.activeDiscount && c[g.activeDiscount] > 0) {
        c[g.activeDiscount] -= 1;
      }
      return c;
    }

    function sameCost(a, b) {
      return (a?.wood || 0) === (b?.wood || 0) &&
        (a?.fish || 0) === (b?.fish || 0) &&
        (a?.stone || 0) === (b?.stone || 0);
    }

    function fmtCost(cost) {
      const s = fmt(cost, " ", "−");
      return s || "Gratuit";
    }

    function nodeVp(card, g = G) {
      const nd = DEFS[card.type].nodes[card.node];
      return nd.calcVp ? nd.calcVp(g) : (nd.vp || 0);
    }

    function totalVpBreakdown(g = G) {
      if (!g) return { baseVp: 0, persoVp: 0, campVp: 0, total: 0 };
      let baseVp = 0, persoVp = 0, campVp = 0;
      for (const c of g.cards) {
        const v = nodeVp(c, g);
        if (c.group === "perso") persoVp += v;
        else if (c.group === "camp") campVp += v;
        else baseVp += v;
      }
      return { baseVp, persoVp, campVp, total: baseVp + persoVp + campVp };
    }

    function totalVp() {
      return totalVpBreakdown(G).total;
    }

    function getCatCard(g = G) {
      return g?.cards?.find(c => c.group === "cat") || null;
    }

    function catStageNum(card) {
      if (!card) return 0;
      return card.node === "N3" ? 3 : card.node === "N2" ? 2 : card.node === "N1" ? 1 : 0;
    }

    function canDoCardAction(stock, action, card = null) {
      if (!action) return false;
      if (action.oncePerGame && card && card.dots > 0) return false;
      const cap = maxSlots();
      if (!action.costOptions) return stock.length < cap;
      return action.costOptions.some(opt => {
        if (!canAfford(stock, opt)) return false;
        const sim = cloneStock(stock);
        pay(sim, opt);
        return sim.length < cap;
      });
    }

    function availableCostOptions(stock, action) {
      if (!action || !action.costOptions) return [];
      const cap = maxSlots();
      return action.costOptions.filter(opt => {
        if (!canAfford(stock, opt)) return false;
        const sim = cloneStock(stock);
        pay(sim, opt);
        return sim.length < cap;
      });
    }

    function canDoEdge(card, edge) {
      if (!edge) return false;
      if (isWaitingForPeer(G)) return false;
      if (edge.condCheck && !edge.condCheck(G)) return false;
      const cost = effectiveEdgeCost(card, edge);
      if (!canAfford(G.stock, cost)) return false;
      if (edge.instantGain) {
        const sim = cloneStock(G.stock);
        pay(sim, cost);
        if (sim.length >= maxSlots()) return false;
      }
      return true;
    }

    let liveBannerTimer = null;
    function showLiveBanner(text, kind = "") {
      const el = document.getElementById("live-banner");
      if (!el) return;
      el.className = `live-banner ${kind}`;
      el.innerHTML = text;
      el.classList.remove("hidden");
      clearTimeout(liveBannerTimer);
      liveBannerTimer = setTimeout(hideLiveBanner, 3800);
    }

    function hideLiveBanner() {
      const el = document.getElementById("live-banner");
      if (el) el.classList.add("hidden");
    }

    function vpBreakdownHtml() {
      const b = totalVpBreakdown(G);
      const u = currentUniverse();
      const baseLbl = u?.id === "xeno" ? "Ruche" : u?.id === "park" ? "Parc" : "Île";
      const charsLbl = u?.roles?.charsLabel || "Personnages";
      const parts = [`${baseLbl} ${vpHtml(b.baseVp, "ri ri-sm")}`];
      if (b.persoVp !== 0) parts.push(`${charsLbl} ${b.persoVp > 0 ? "+" : ""}${vpHtml(b.persoVp, "ri ri-sm")}`);
      if (b.campVp !== 0) parts.push(`Reliques ${b.campVp > 0 ? "+" : ""}${vpHtml(b.campVp, "ri ri-sm")}`);
      const cat = G.cards.find(c => c.group === "cat");
      if (cat) {
        parts.push(`${cat.name} · ${catStageNum(cat)}/3`);
      }
      return parts.length > 1 ? `<div class="vp-breakdown">${parts.map(p => `<span class="badge" style="gap:5px;">${p}</span>`).join("")}</div>` : "";
    }

    function endButtonsHtml() {
      if (isCoopMode(G)) {
        const isHost = G.coop.role === "host";
        const isConnected = window.SSSA_COOP?.isConnected?.() ?? false;
        const guestStatus = isConnected ? "En attente de l'hôte…" : "Partenaire déconnecté";
        return `<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          ${isHost ? `<button type="button" class="btn btn-primary" onclick="coopHostStartRematch()">${uiIcon("restart")} Rejouer ensemble</button>` : `<span class="badge${isConnected ? "" : " pause"}">${guestStatus}</span>`}
          <button type="button" class="btn" onclick="openCoopModal()">${uiIcon("users")} Salon</button>
          <button type="button" class="btn" onclick="coopLeaveAndSolo()">Solo</button>
        </div>`;
      }
      if (G?.campMode) {
        return `<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn btn-primary" onclick="startNextCampaignRun()">${uiIcon("play")} Suivante</button>
          <button type="button" class="btn" onclick="openVariantModal()">${uiIcon("dice")} Nouvelle partie</button>
        </div>`;
      }
      return `<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
        <button type="button" class="btn btn-primary" onclick="initGame()">${uiIcon("restart")} Rejouer</button>
        <button type="button" class="btn" onclick="openVariantModal()">${uiIcon("dice")} Nouvelle partie</button>
      </div>`;
    }

    function endOverlayHtml(bigClass) {
      const cat = getCatCard();
      if (cat) {
        if (cat.node === "N3") {
          return `<span class="badge ok">${uiIcon("trophy", "ico-sm")} Catastrophe maîtrisée · M${G.r}/${G.maxR}</span>
            <div class="${bigClass}" style="color:var(--ok);">${uiIcon("trophy")} Victoire !</div>
            <div class="vp-breakdown"><span class="badge">${cat.name} · 3/3</span></div>
            ${endButtonsHtml()}`;
        }
        return `<span class="badge" style="background:rgba(244,63,94,0.18);color:#fb7185;">Catastrophe · M${G.maxR}/${G.maxR}</span>
          <div class="${bigClass}" style="color:#dc2626;">${uiIcon("volcano")} Défaite</div>
          <div class="vp-breakdown"><span class="badge">${cat.name} · ${catStageNum(cat)}/3</span></div>
          ${endButtonsHtml()}`;
      }
      return `<span class="badge vp">Score final · M${G.maxR}</span>
        <div class="${bigClass}">${totalVp()} ${resIconHtml("star", "ri")}</div>
        ${vpBreakdownHtml()}
        ${G.campMode && G.campEndReport ? campaignEndSummaryHtml() : ""}
        ${endButtonsHtml()}`;
    }

    // ==================== GAME CONFIG & STATE ====================
    let gameConfig = {
      deckOrder: "ordered",     // "ordered" (Variante 1, default) | "random" (Variante 2)
      useChars: false,          // +3 Personnages cards
      charType: "random",       // "random" | "manual"
      selectedChars: PERSO_TYPES.slice(0, 3), // 3 default characters in manual mode
      useCatastrophe: false,    // +1 Catastrophe card + supports
      catType: "random",        // "random" | "cat_*"
      useReconstruire: true,    // Included with Catastrophe by default
      useStockage: true,        // Included with Catastrophe by default
      useCampaign: false,       // +Selected unlocked campaign cards
      campaignTypes: [],        // ["camp_*", ...]
      startCardKey: "auto",     // Radar Cosmique starting #1 card
      isCoop: false             // 2-player online coop mode (WebRTC)
    };
    let draftConfig = { ...gameConfig, selectedChars: [...gameConfig.selectedChars], campaignTypes: [...gameConfig.campaignTypes] };
    let variantTargetSlotId = null;
    let variantSlotLocked = false;
    let variantPrevUniverseId = null;
    let variantOrphanSlotId = null;

    let viewType = "map"; // "map" | "sheet"
    let filterGroup = "all";
    let showDeckPath = true;
    let selectedMapCardId = null;
    let G = null;

    function buildFullDeckFromConfig(cfg) {
      let cards = cfg.deckOrder === "ordered" ? makeDeck() : shuffle(makeDeck());

      // Extra cards added directly to the deck & hex map
      const extras = [];
      let extIdx = 1;
      if (cfg.useChars) {
        let picked = [];
        if (cfg.charType === "random") {
          picked = shuffle(PERSO_TYPES).slice(0, 3);
        } else {
          const valid = [...new Set((cfg.selectedChars || []).filter(t => PERSO_TYPES.includes(t)))].slice(0, 3);
          picked = valid.length >= 3
            ? valid
            : [...valid, ...shuffle(PERSO_TYPES.filter(t => !valid.includes(t))).slice(0, 3 - valid.length)];
        }
        for (const t of picked) extras.push(makeCard(t, t, null, `p${extIdx++}`));
      }
      if (cfg.useCatastrophe || cfg.isCoop) {
        const ct = cfg.catType === "random"
          ? shuffle(CAT_TYPES)[0]
          : (CAT_TYPES.includes(cfg.catType) ? cfg.catType : CAT_TYPES[0]);
        extras.push(makeCard(ct, ct, null, `k${extIdx++}`));
        if (cfg.useReconstruire !== false) {
          extras.push(makeCard("sup_reconstruire", "sup_reconstruire", null, `s${extIdx++}`));
        }
        if (cfg.useStockage !== false) {
          extras.push(makeCard("sup_stockage", "sup_stockage", null, `s${extIdx++}`));
        }
        if (cfg.isCoop) {
          extras.push(makeCard("sup_envoi", "sup_envoi", null, "s_envoi"));
        }
      } else if (cfg.useCampaign && cfg.campaignTypes?.length) {
        for (const t of cfg.campaignTypes) {
          if (DEFS[t] && isCampUnlocked(t)) {
            extras.push(makeCard(t, t, null, `m${extIdx++}`));
          }
        }
      }

      if (cfg.deckOrder === "ordered") {
        cards = [...cards, ...extras];
      } else {
        cards = shuffle([...cards, ...extras]);
      }

      // Passive start-of-game campaign effects (if card is in play)
      const uRoles = currentUniverse().roles;
      for (const [campKey, targetType] of Object.entries(uRoles.campStartBonuses || {})) {
        if (cards.some(c => c.type === campKey)) {
          const target = cards.find(c => c.type === targetType);
          if (target) target.node = DEFS[targetType]?.nodes?.["N1.1"] ? "N1.1" : "N1";
        }
      }
      if (cards.some(c => c.type === uRoles.campVisionType) && cfg.startCardKey && cfg.startCardKey !== "auto") {
        const idx = cards.findIndex(c => c.slotKey === cfg.startCardKey);
        if (idx > 0) {
          const [picked] = cards.splice(idx, 1);
          cards.unshift(picked);
        }
      }
      return cards;
    }

    function initGame(cfg = gameConfig, opts = {}) {
      const isCoop = !!opts.coop || !!cfg.isCoop;
      gameConfig = {
        ...gameConfig,
        ...cfg,
        isCoop,
        useCatastrophe: isCoop ? true : !!cfg.useCatastrophe,
        useCampaign: isCoop ? false : !!(cfg.useCampaign ?? gameConfig.useCampaign),
        selectedChars: [...(cfg.selectedChars ?? gameConfig.selectedChars ?? PERSO_TYPES.slice(0, 3))],
        campaignTypes: isCoop ? [] : [...(cfg.campaignTypes ?? gameConfig.campaignTypes)]
      };
      selectedMapCardId = null;
      activeSheetCardId = null;
      variantOrphanSlotId = null;
      clearUndoStack();
      clearPendingDiscard(false);
      closeMapDrawer();
      closeCampaignModal(false);
      hideLiveBanner();
      if (typeof resetCinematicsRuntime === "function") resetCinematicsRuntime();
      if (typeof coopResetPerGameState === "function") coopResetPerGameState();
      if (mapGL && typeof mapGL.resetTransientState === "function") mapGL.resetTransientState();

      const useCat = !!gameConfig.useCatastrophe;
      const campMode = !!gameConfig.useCampaign && !useCat && !isCoop;
      const requestedSlotId = opts.saveSlotId || opts.campSaveId || campaignStore.activeId || CAMP_SLOT_IDS[0];
      const saveSlot = !isCoop ? ensureCampaignSlot(requestedSlotId) : null;
      let campSave = null;
      if (campMode && saveSlot) {
        campSave = saveSlot;
        syncCampaignStatePointer();
        gameConfig.campaignTypes = gameConfig.campaignTypes.filter(t => !!campSave.unlocked[t]);
      }
      if (!isCoop && saveSlot) {
        campaignStore.activeId = saveSlot.id;
        campaignStore.lastPlayedSlotId = saveSlot.id;
        campaignStore.lastSessionCampaignId = saveSlot.id;
        saveCampaignStore();
      }

      const cards = buildFullDeckFromConfig(gameConfig);
      const cat = cards.find(c => c.group === "cat");
      const initMsg = isCoop && cat
        ? `🤝 Coop 2J · ${cat.icon} ${cat.name} (×2 partagée) · M1`
        : cat
          ? `${cat.icon} Objectif ${cat.name} : atteindre ${DEFS[cat.type].nodes.N3.title} · M1`
          : campMode && campSave
            ? `🏅 ${campSave.name} · ${cards.length} cartes · M1`
            : `${gameConfig.deckOrder === "ordered" ? "Ordre fixe" : "Aléatoire"} · ${cards.length} cartes · M1`;
      const coopMeta = isCoop ? {
        active: true,
        role: opts.coop?.role || "host",
        roomId: opts.coop?.roomId || "",
        selfName: opts.coop?.selfName || "Joueur",
        peerName: opts.coop?.peerName || "Partenaire",
        catProgress: { wood: 0, fish: 0, stone: 0 },
        envoiSelfPaid: false,
        envoiPeerPaid: false,
        selfRoundDone: 0,
        peerRoundDone: 0,
        peerState: {
          r: 1,
          left: cards.length,
          stockCount: 0,
          maxSlots: 4,
          totals: { wood: 0, fish: 0, stone: 0 },
          monolitheN1: false
        },
        inbox: [],
        incomingRequests: [],
        outgoingRequests: []
      } : null;
      G = {
        r: 1, maxR: 8,
        cards,
        queue: [...cards, { id: "end-round", type: "round" }],
        stock: [],
        over: false,
        catResult: null,
        saveSlotId: saveSlot ? saveSlot.id : null,
        campMode,
        campSaveId: campSave ? campSave.id : null,
        campSpotlightOrder: campMode ? buildCampSpotlightOrder() : [],
        campEndReport: null,
        justRevealedChallenge: null,
        discountReady: false,
        activeDiscount: null,
        reconstruireUsedRound: 0,
        stats: { stonesGained: 0 },
        coreStage: 0,
        seenCinematics: new Set(),
        discovered: new Set(),
        justDiscovered: new Set(),
        coop: coopMeta,
        msg: initMsg
      };
      evoRevealTileAnims.clear();
      evoRevealCardAnims.clear();
      syncDiscovery(false);
      if (filterGroup !== "all" && !cards.some(c => c.group === filterGroup)) filterGroup = "all";
      syncViews();
      if (!isCoop) persistActiveRun();
      if (viewType === "map") focusChoices(false);
      if (G.campMode) announceRoundChallenge();
      if (isCoop) coopBroadcastState();
    }

    function currentNode(card) { return DEFS[card.type].nodes[card.node]; }

    function applyActionResult(card, nd, optIdx, costOptIdx) {
      clearPendingDiscard(false);
      const cap = maxSlots();
      if (nd.action.costOptions) {
        const opt = nd.action.costOptions[costOptIdx];
        if (!opt || !canAfford(G.stock, opt)) return null;
        const sim = cloneStock(G.stock);
        pay(sim, opt);
        if (sim.length >= cap) return null;
        pay(G.stock, opt);
      } else {
        if (G.stock.length >= cap) return null;
      }
      const gain = nd.action.gainOptions ? nd.action.gainOptions[optIdx] : nd.action.gain;
      if (!gain) return null;
      G.stock.push({ wood: gain.wood || 0, fish: gain.fish || 0, stone: gain.stone || 0 });
      if (gain.stone) G.stats.stonesGained = (G.stats.stonesGained || 0) + gain.stone;
      card.dots++;
      card.used = G.r;
      return gain;
    }

    function applyUpgradeResult(card, edge) {
      clearPendingDiscard(false);
      if (!canDoEdge(card, edge)) return false;
      const cost = effectiveEdgeCost(card, edge);
      const usedDiscount = G.discountReady && G.activeDiscount && !sameCost(cost, edge.cost);
      pay(G.stock, cost);
      if (usedDiscount) {
        G.discountReady = false;
        G.activeDiscount = null;
      }
      if (edge.instantGain) {
        G.stock.push({ wood: edge.instantGain.wood || 0, fish: edge.instantGain.fish || 0, stone: edge.instantGain.stone || 0 });
        if (edge.instantGain.stone) G.stats.stonesGained = (G.stats.stonesGained || 0) + edge.instantGain.stone;
      }
      card.node = edge.to;
      if (!edge.loop) {
        card.used = G.r;
        card.paused = G.r;
        card.evoTransRound = G.r;
        card.evoTilePending = true;
        card.evoCardPending = true;
        prioritizeEvoAssets(card, true);
      } else {
        card.evoTransRound = 0;
        card.evoTilePending = false;
        card.evoCardPending = false;
        prioritizeEvoAssets(card, false);
      }
      if (card.type === currentUniverse().roles.catDiscountChar && edge.to === "N1") {
        G.discountReady = true;
        showLiveBanner(`<span>${card.icon}</span><span><strong>${escapeHtml(card.name)}</strong> : réduction −1 ressource dispo (1×/manche) !</span>`, "trophy");
      }
      if (card.type === currentUniverse().roles.stockCapChar && edge.to === "N1") {
        const stVp = DEFS[card.type]?.nodes?.[edge.to]?.vp || 0;
        const stVpTxt = stVp !== 0 ? ` (${stVp > 0 ? "+" : "−"}${Math.abs(stVp)}★)` : "";
        showLiveBanner(`<span>${card.icon}</span><span><strong>${escapeHtml(card.name)}</strong> : stock porté à <strong>5 lots</strong>${stVpTxt} !</span>`, "trophy");
      }
      if (card.type === "sup_reconstruire" && edge.to === "N1") {
        showLiveBanner(`<span>${card.icon}</span><span><strong>${escapeHtml(card.name)}</strong> active : au début de chaque manche, tu pourras placer <strong>1 carte en #1</strong> !</span>`, "trophy");
      }
      if (card.group === "cat" && edge.to === "N3") {
        G.over = true;
        G.catResult = "win";
        if (!isCoopMode(G)) persistActiveCampaignRun();
        showLiveBanner(`<span>🏆</span><span><strong>Victoire !</strong> ${card.icon} ${card.name} contenue (${DEFS[card.type].nodes.N3.title}) en manche ${G.r}/${G.maxR} !</span>`, "trophy");
      }
      return true;
    }

    function rotateQueueCardAfterSheetPlay(cardId) {
      if (!G?.queue) return;
      const roundIdx = G.queue.findIndex(x => x.type === "round");
      const qIdx = G.queue.findIndex(x => x.id === cardId);
      if (qIdx >= 0 && (roundIdx < 0 || qIdx < roundIdx)) {
        const [item] = G.queue.splice(qIdx, 1);
        G.queue.push(item);
      }
    }

    function execGainOrTrade(cardId, costOptIdx = 0, fromFull = false, gainOptIdx = 0) {
      const card = G.cards.find(c => c.id === cardId);
      if (!card || G.over || isWaitingForPeer(G) || card.paused === G.r || (!fromFull && card.used === G.r)) return;
      const nd = currentNode(card);
      if (!nd.action || (nd.action.oncePerGame && card.dots > 0)) return;
      settleCardEvolutionIfPastRound(card);
      const snap = createGameSnapshot("action");
      const gain = applyActionResult(card, nd, gainOptIdx, costOptIdx);
      if (!gain) return;
      commitUndoSnapshot(snap);
      G.msg = `${card.icon} ${card.name} : +${fmtNamed(gain)}`;
      if (fromFull) advanceQueue(0);
      else {
        rotateQueueCardAfterSheetPlay(cardId);
        syncDiscovery(true);
        syncViews();
      }
      checkSurpriseCinematics({ event: "action", card });
    }

    function execUpgrade(cardId, edgeIdx, fromFull = false) {
      const card = G.cards.find(c => c.id === cardId);
      if (!card || G.over || isWaitingForPeer(G) || card.paused === G.r || (!fromFull && card.used === G.r)) return;
      if (isCoopMode(G) && card.type === "sup_envoi" && card.node === "N0") {
        coopPayEnvoi(cardId, false);
        return;
      }
      if (isCoopMode(G) && card.group === "cat") {
        const edge = currentNode(card).next[edgeIdx];
        if (!edge) return;
        const maxC = getMaxAffordableCatContrib(card, edge, G);
        if (sumCost(maxC) > 0 || (G.discountReady && G.activeDiscount && getCatRemainingCost(card, edge, G)[G.activeDiscount] > 0)) {
          coopContributeCat(cardId, maxC, false);
        }
        return;
      }
      const nd = currentNode(card);
      const edge = nd.next[edgeIdx];
      settleCardEvolutionIfPastRound(card);
      const snap = createGameSnapshot("upgrade");
      if (!applyUpgradeResult(card, edge)) return;
      if (G.over) clearUndoStack();
      else commitUndoSnapshot(snap);
      const destNode = DEFS[card.type].nodes[card.node];
      const newVp = nodeVp(card);
      G.msg = (G.over && G.catResult === "win")
        ? `🏆 Victoire ! ${card.icon} ${card.name} → ${destNode.title} (M${G.r}/${G.maxR})`
        : `${card.icon} ${card.name} → ${destNode.code}${newVp ? ` (${newVp > 0 ? newVp : `−${Math.abs(newVp)}`}★)` : ""}${edge.loop ? " ↺" : " · ||"}`;
      if (fromFull) advanceQueue(0);
      else {
        rotateQueueCardAfterSheetPlay(cardId);
        syncDiscovery(true);
        syncViews();
      }
      checkSurpriseCinematics({ event: "upgrade", card });
    }

    function advanceQueue(idx = 0) {
      const [item] = G.queue.splice(idx, 1);
      G.queue.push(item);
      syncViews();
    }

    function swapPeek() {
      if (G.queue.length < 2 || G.queue[1].type === "round") return;
      commitUndoSnapshot(createGameSnapshot("swap"));
      [G.queue[0], G.queue[1]] = [G.queue[1], G.queue[0]];
      G.msg = `⇄ ${G.queue[0].icon} ${G.queue[0].name}`;
      syncViews();
    }

    function reconstruireMoveToTop(cardId) {
      if (!canUseReconstruire()) return;
      const roundIdx = G.queue.findIndex(x => x.type === "round");
      const qIdx = G.queue.findIndex(x => x.id === cardId);
      if (qIdx < 1 || (roundIdx >= 0 && qIdx >= roundIdx)) return;
      commitUndoSnapshot(createGameSnapshot("reconstruire"));
      const [card] = G.queue.splice(qIdx, 1);
      G.queue.unshift(card);
      activeSheetCardId = card.id;
      G.reconstruireUsedRound = G.r;
      const recoName = DEFS.sup_reconstruire?.name || "Reconstruire";
      G.msg = `${DEFS.sup_reconstruire?.icon || "🌀"} ${recoName} : ${card.icon} ${card.name} placée en #1`;
      closeOrder();
      closeMapDrawer();
      showLiveBanner(`<span>${DEFS.sup_reconstruire?.icon || "🌀"}</span><span><strong>${escapeHtml(recoName)}</strong> : ${card.icon} <strong>${card.name}</strong> placée en <strong>#1</strong> !</span>`, "trophy");
      syncViews();
      if (viewType === "map") focusChoices(true);
    }

    function nextRound() {
      if (isCoopMode(G)) {
        coopFinishRound();
        return;
      }
      executeNextRound();
    }

    function executeNextRound() {
      clearPendingDiscard(false);
      if (G.r >= G.maxR) {
        clearUndoStack();
        const cat = getCatCard();
        G.over = true;
        if (cat) {
          G.catResult = cat.node === "N3" ? "win" : "lose";
          G.msg = G.catResult === "win"
            ? `🏆 Victoire · ${cat.icon} ${cat.name} contenue`
            : `💥 Défaite · ${cat.icon} ${cat.name} non contenue (${catStageNum(cat)}/3)`;
        } else {
          const score = totalVp();
          checkCampaignUnlocks(score);
          G.msg = `Fin de partie · ${score} ★`;
        }
        if (!isCoopMode(G)) persistActiveCampaignRun();
        syncViews();
        checkSurpriseCinematics({ event: "gameover" });
        return;
      }
      if (!isCoopMode(G)) commitUndoSnapshot(createGameSnapshot("nextRound"));
      else clearUndoStack();
      const rcIdx = G.queue.findIndex(x => x.type === "round");
      if (rcIdx >= 0) {
        const [rc] = G.queue.splice(rcIdx, 1);
        G.queue.push(rc);
      }
      G.r++;
      if (G.campMode && G.campSpotlightOrder?.length && G.r <= G.campSpotlightOrder.length) {
        const nextChal = G.campSpotlightOrder[G.r - 1];
        if (nextChal) G.justRevealedChallenge = nextChal.type;
      }
      G.cards.forEach(c => { if (c.paused < G.r) c.paused = 0; c.used = 0; });
      G.activeDiscount = null;
      if (G.cards.some(c => c.type === currentUniverse().roles.catDiscountChar && nodeLevel(c.node) >= 1)) {
        G.discountReady = true;
      }
      G.msg = isCoopMode(G)
        ? `🤝 Manche ${G.r}/${G.maxR} · synchro avec ${G.coop.peerName}`
        : `Manche ${G.r}/${G.maxR} · pauses levées`;
      activeSheetCardId = null;
      syncViews();
      if (viewType === "map") focusChoices(true);
      if (canUseReconstruire()) {
        const recoName = DEFS.sup_reconstruire?.name || "Reconstruire";
        showLiveBanner(`<span>${DEFS.sup_reconstruire?.icon || "🌀"}</span><span><strong>${escapeHtml(recoName)}</strong> : choisis 1 carte à placer en <strong>#1</strong> (avant de jouer) !</span>`, "trophy");
      } else if (G.campMode) {
        announceRoundChallenge();
      } else if (isCoopMode(G)) {
        showLiveBanner(`<span>🤝</span><span><strong>Manche ${G.r}/${G.maxR}</strong> démarrée avec ${escapeHtml(G.coop.peerName)} !</span>`, "trophy");
      }
      checkSurpriseCinematics({ event: "nextRound" });
    }

    // ==================== VARIANT MODAL ====================
    function countDraftCards(cfg = draftConfig) {
      let n = 16;
      if (cfg.useChars) n += 3;
      if (cfg.useCatastrophe) {
        n += 1;
        if (cfg.useReconstruire !== false) n += 1;
        if (cfg.useStockage !== false) n += 1;
      } else if (cfg.useCampaign && cfg.campaignTypes?.length) {
        n += cfg.campaignTypes.filter(t => isCampUnlocked(t)).length;
      }
      return n;
    }

    function openVariantModal(focusCamp = false, targetSlotId = null) {
      const varModalEl = document.getElementById("variant-modal");
      const wasHidden = !varModalEl || varModalEl.classList.contains("hidden");
      if (wasHidden) {
        if (G && !G.over && !isCoopMode(G) && (G.saveSlotId || G.campSaveId)) {
          persistActiveRun();
        }
        variantPrevUniverseId = activeUniverseId;
        variantSlotLocked = Boolean(targetSlotId && CAMP_SLOT_IDS.includes(targetSlotId));
      } else if (targetSlotId && CAMP_SLOT_IDS.includes(targetSlotId)) {
        variantSlotLocked = true;
      }
      closeOrder();
      closeEvo();
      closeMapDrawer();
      let chosenSid;
      if (targetSlotId && CAMP_SLOT_IDS.includes(targetSlotId)) {
        chosenSid = targetSlotId;
      } else if (variantSlotLocked && variantTargetSlotId && CAMP_SLOT_IDS.includes(variantTargetSlotId)) {
        chosenSid = variantTargetSlotId;
      } else {
        const emptyIdx = campaignStore.slots.findIndex(s => !s || !s.activeRun?.cards?.length);
        chosenSid = emptyIdx >= 0 ? CAMP_SLOT_IDS[emptyIdx] : (G?.saveSlotId || G?.campSaveId || campaignStore.activeId || CAMP_SLOT_IDS[0]);
      }
      variantTargetSlotId = chosenSid;
      campaignStore.activeId = chosenSid;
      syncCampaignStatePointer();
      const validChars = (gameConfig.selectedChars || []).filter(t => PERSO_TYPES.includes(t));
      const sanitizedChars = validChars.length === 3 ? [...validChars] : PERSO_TYPES.slice(0, 3);
      const sanitizedCat = CAT_TYPES.includes(gameConfig.catType) || gameConfig.catType === "random" ? gameConfig.catType : CAT_TYPES[0];
      const campIds = new Set(CAMP_META.map(m => m.type));
      const sanitizedCamp = (gameConfig.campaignTypes || []).filter(t => campIds.has(t));
      const validDeckKeys = new Set(DECK_SPEC.flatMap(([t, n]) => Array.from({ length: n }, (_, i) => `${t}-${i + 1}`)));
      const sanitizedStart = gameConfig.startCardKey && gameConfig.startCardKey !== "auto" && validDeckKeys.has(gameConfig.startCardKey) ? gameConfig.startCardKey : "auto";
      draftConfig = {
        ...gameConfig,
        discoveryMode,
        catType: sanitizedCat,
        selectedChars: sanitizedChars,
        campaignTypes: sanitizedCamp,
        startCardKey: sanitizedStart
      };
      const customDet = document.getElementById("variant-custom-details");
      if (customDet) customDet.open = false;
      const catDet = document.getElementById("cat-box");
      if (catDet) catDet.open = false;
      const campDet = document.getElementById("camp-box");
      if (campDet) campDet.open = !!focusCamp;
      renderVariantModal();
      const modal = document.getElementById("variant-modal");
      modal.classList.remove("hidden");
      if (focusCamp) {
        setTimeout(() => document.getElementById("camp-box")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      }
    }

    function closeVariantModal(committed = false) {
      variantSlotLocked = false;
      const varModal = document.getElementById("variant-modal");
      const wasOpen = Boolean(varModal && !varModal.classList.contains("hidden"));
      if (varModal) varModal.classList.add("hidden");
      if (!committed && variantPrevUniverseId && variantPrevUniverseId !== activeUniverseId) {
        const prev = variantPrevUniverseId;
        variantPrevUniverseId = null;
        setUniverse(prev, { previewOnly: true });
      } else {
        variantPrevUniverseId = null;
      }
      const orphanSid = variantOrphanSlotId;
      variantOrphanSlotId = null;
      if (!committed && wasOpen && G && !G.over && !isCoopMode(G)) {
        const activeBoundSid = G.saveSlotId || G.campSaveId;
        if (!activeBoundSid) {
          const fallbackSid = (orphanSid && CAMP_SLOT_IDS.includes(orphanSid)) ? orphanSid : CAMP_SLOT_IDS[0];
          initGame({
            ...gameConfig,
            isCoop: false,
            useCatastrophe: false,
            useCampaign: false,
            deckOrder: "ordered",
            useChars: false
          }, { saveSlotId: fallbackSid });
        } else {
          campaignStore.activeId = activeBoundSid;
          syncCampaignStatePointer();
          persistActiveRun();
        }
      }
      const sm = document.getElementById("settings-modal");
      if (sm && !sm.classList.contains("hidden")) {
        renderSettingsModeMeta();
        renderSettingsCampaignMeta();
        renderSettingsSlotsList();
      }
    }

    function toggleDraftChar(type) {
      if (type === "random") {
        draftConfig.charType = "random";
        renderVariantModal();
        return;
      }
      if (!Array.isArray(draftConfig.selectedChars)) draftConfig.selectedChars = PERSO_TYPES.slice(0, 3);
      if (draftConfig.charType === "random") {
        draftConfig.charType = "manual";
        if (draftConfig.selectedChars.length === 0) draftConfig.selectedChars = PERSO_TYPES.slice(0, 3);
        if (!draftConfig.selectedChars.includes(type)) {
          if (draftConfig.selectedChars.length < 3) draftConfig.selectedChars.push(type);
          else draftConfig.selectedChars[2] = type;
        }
        renderVariantModal();
        return;
      }
      const idx = draftConfig.selectedChars.indexOf(type);
      if (idx >= 0) {
        draftConfig.selectedChars.splice(idx, 1);
      } else if (draftConfig.selectedChars.length < 3) {
        draftConfig.selectedChars.push(type);
      }
      renderVariantModal();
    }

    function toggleCampaignCard(type) {
      if (!isCampUnlocked(type)) return;
      if (!draftConfig.campaignTypes) draftConfig.campaignTypes = [];
      const i = draftConfig.campaignTypes.indexOf(type);
      if (i >= 0) draftConfig.campaignTypes.splice(i, 1);
      else draftConfig.campaignTypes.push(type);
      draftConfig.useCampaign = true;
      if (draftConfig.useCampaign) draftConfig.useCatastrophe = false;
      renderVariantModal();
    }

    function applyVariantPreset(id) {
      const wasCamp = !!draftConfig.useCampaign && !draftConfig.useCatastrophe;
      const wasCat = !!draftConfig.useCatastrophe;
      if (id === 1) {
        draftConfig.deckOrder = "ordered";
        draftConfig.useCatastrophe = false;
        draftConfig.useCampaign = false;
      } else if (id === 2) {
        draftConfig.deckOrder = "random";
        draftConfig.useCatastrophe = false;
        draftConfig.useCampaign = false;
      } else if (id === 3) {
        draftConfig.deckOrder = "random";
        draftConfig.useCatastrophe = false;
        draftConfig.useCampaign = true;
        if (!draftConfig.campaignTypes.length) {
          draftConfig.campaignTypes = CAMP_META.filter(m => isCampUnlocked(m.type)).map(m => m.type);
        }
      } else if (id === 4) {
        draftConfig.deckOrder = "random";
        draftConfig.useCatastrophe = true;
        draftConfig.useReconstruire = true;
        draftConfig.useStockage = true;
        draftConfig.useCampaign = false;
      } else if (id === 5) {
        openCoopModal("create");
        return;
      }
      const catDet = document.getElementById("cat-box");
      const campDet = document.getElementById("camp-box");
      if (catDet && (!draftConfig.useCatastrophe || !wasCat)) catDet.open = false;
      if (campDet && (!(draftConfig.useCampaign && !draftConfig.useCatastrophe) || !wasCamp)) campDet.open = false;
      renderVariantModal();
    }

    function renderVariantModal() {
      const p1 = draftConfig.deckOrder === "ordered" && !draftConfig.useCatastrophe && !draftConfig.useCampaign;
      const p2 = draftConfig.deckOrder === "random" && !draftConfig.useCatastrophe && !draftConfig.useCampaign;
      const p3 = draftConfig.useCampaign && !draftConfig.useCatastrophe;
      const p4 = draftConfig.useCatastrophe;

      const presets = [
        { id: 1, active: p1, icon: "compass", title: "Intro", tag: "Base", desc: "Ordre fixe · 16 cartes" },
        { id: 2, active: p2, icon: "dice", title: "Rapide", tag: "Classique", desc: "Mélangé · 16 cartes" },
        { id: 3, active: p3, icon: "trophy", title: "Reliques", tag: "Défis", desc: "9 reliques à débloquer" },
        { id: 4, active: p4, icon: "volcano", title: "Catastrophes", tag: "Survie", desc: "Objectif unique · 3 stades" },
        { id: 5, active: isCoopMode(G), icon: "users", title: "Coop 2J (RTC)", tag: "En ligne", desc: "Catastrophe ×2 · Envoi · Synchro" }
      ];

      document.getElementById("preset-grid").innerHTML = presets.map(p => `
        <button type="button" class="preset-card${p.id === 5 ? " preset-coop" : ""}${p.active ? " active" : ""}" onclick="applyVariantPreset(${p.id})">
          <div class="preset-title">
            <span class="preset-title-left">${uiIcon(p.icon)}<span>${p.title}</span></span>
            <span class="badge ${p.active ? "accent" : ""}">${p.tag}</span>
          </div>
          <div class="preset-desc">${p.desc}</div>
        </button>`).join("");

      const showCat = !!draftConfig.useCatastrophe;
      const showCamp = !!draftConfig.useCampaign && !draftConfig.useCatastrophe;
      document.getElementById("mode-opts-heading").classList.toggle("hidden", !showCat && !showCamp);
      document.getElementById("cat-box").classList.toggle("hidden", !showCat);
      document.getElementById("camp-box").classList.toggle("hidden", !showCamp);

      document.getElementById("opt-ord").classList.toggle("active", draftConfig.deckOrder === "ordered");
      document.getElementById("opt-rnd").classList.toggle("active", draftConfig.deckOrder === "random");
      const draftDisc = draftConfig.discoveryMode !== false;
      const optD = document.getElementById("opt-discovery");
      if (optD) {
        optD.classList.toggle("on", draftDisc);
        optD.textContent = draftDisc ? "ON" : "OFF";
      }

      const cSw = document.getElementById("opt-chars");
      cSw.classList.toggle("on", !!draftConfig.useChars);
      cSw.textContent = draftConfig.useChars ? "ON" : "OFF";
      const charPicker = document.getElementById("char-picker");
      charPicker.classList.toggle("hidden", !draftConfig.useChars);
      if (draftConfig.useChars) {
        const isRand = draftConfig.charType === "random";
        const sel = Array.isArray(draftConfig.selectedChars) ? draftConfig.selectedChars : [];
        const full = !isRand && sel.length >= 3;
        const hint = isRand
          ? "3 tirés au sort"
          : `${sel.length}/3 choisis`;
        const randomChip = `<button type="button" class="pick-chip ${isRand ? "active" : ""}" onclick="toggleDraftChar('random')">
            <strong>${uiIcon("dice", "ico-sm")} Aléatoires</strong>
            <span>${hint}</span>
          </button>`;
        const charChips = PERSO_TYPES.map(t => {
          const on = !isRand && sel.includes(t);
          const dim = full && !on ? "opacity:0.52;" : "";
          return `<button type="button" class="pick-chip ${on ? "active" : ""}" style="${dim}" onclick="toggleDraftChar('${t}')">
            <strong>${DEFS[t].icon} ${DEFS[t].name}${on ? " ✓" : ""}</strong>
            <span>${DEFS[t].nodes.N0.next[0]?.label || ""}</span>
          </button>`;
        }).join("");
        charPicker.innerHTML = randomChip + charChips;
      }

      const catCount = 1 + (draftConfig.useReconstruire !== false ? 1 : 0) + (draftConfig.useStockage !== false ? 1 : 0);
      document.getElementById("cat-title").innerHTML = `${uiIcon("volcano")} Catastrophes (+${catCount})`;
      const catSub = document.getElementById("cat-sub");
      if (catSub) {
        const catName = draftConfig.catType === "random"
          ? "Aléatoire"
          : (DEFS[draftConfig.catType]?.name || draftConfig.catType);
        const activeSups = [];
        if (draftConfig.useReconstruire !== false) activeSups.push(DEFS.sup_reconstruire?.name || "Reconstruire");
        if (draftConfig.useStockage !== false) activeSups.push(DEFS.sup_stockage?.name || "Stockage");
        catSub.textContent = [catName, ...activeSups].join(" · ");
      }
      const catPicker = document.getElementById("cat-picker");
      catPicker.classList.toggle("hidden", !draftConfig.useCatastrophe);
      if (draftConfig.useCatastrophe) {
        const catListDesc = CAT_TYPES.map(t => DEFS[t]?.name || t).join(", ");
        const items = [{ type: "random", icon: uiIcon("dice", "ico-sm"), name: "Aléatoire", desc: catListDesc }, ...CAT_TYPES.map(t => ({ type: t, icon: DEFS[t].icon, name: DEFS[t].name, desc: DEFS[t].nodes.N3.title }))];
        catPicker.innerHTML = items.map(s => `
          <button type="button" class="pick-chip ${draftConfig.catType === s.type ? "active" : ""}" onclick="draftConfig.catType='${s.type}';renderVariantModal()">
            <strong>${s.icon} ${s.name}</strong>
            <span>${s.desc}</span>
          </button>`).join("");
      }

      const catSupports = document.getElementById("cat-supports");
      catSupports.classList.toggle("hidden", !draftConfig.useCatastrophe);
      if (draftConfig.useCatastrophe) {
        const sups = [
          { key: "useReconstruire", icon: uiIcon("crane", "ico-sm"), name: DEFS.sup_reconstruire?.name || "Reconstruire", desc: "Placer 1 carte en #1" },
          { key: "useStockage", icon: uiIcon("box", "ico-sm"), name: DEFS.sup_stockage?.name || "Stockage", desc: "Bonus ressources" }
        ];
        catSupports.innerHTML = sups.map(s => {
          const on = draftConfig[s.key] !== false;
          return `<button type="button" class="pick-chip ${on ? "active" : ""}" onclick="draftConfig.${s.key}=!(draftConfig.${s.key}!==false);renderVariantModal()">
            <strong>${s.icon} ${s.name} ${on ? "✓" : ""}</strong>
            <span>${on ? s.desc : "Désactivé"}</span>
          </button>`;
        }).join("");
      }

      // Campaign challenges section (ALWAYS visible so user sees all 9!)
      syncCampaignStatePointer();
      renderVariantCampSaveBar();
      const activeSave = getActiveCampaignSave();
      const unlockedList = CAMP_META.filter(m => isCampUnlocked(m.type));
      const selectedCampCount = draftConfig.useCampaign
        ? unlockedList.filter(m => draftConfig.campaignTypes.includes(m.type)).length
        : 0;
      const campPrefix = unlockedList.length > 0 ? `${selectedCampCount}/${unlockedList.length} incluses · ` : "";
      document.getElementById("camp-sub").innerHTML = `${campPrefix}${unlockedList.length}/9 reliques · record ${campaignState.bestVp} ${resIconHtml("star", "ri ri-sm")}`;

      const campPicker = document.getElementById("camp-picker");
      campPicker.classList.remove("hidden"); // Always display the 9 campaign cards!
      campPicker.innerHTML = CAMP_META.map(m => {
        const def = DEFS[m.type];
        const unl = isCampUnlocked(m.type);
        const sel = draftConfig.useCampaign && draftConfig.campaignTypes.includes(m.type) && unl;
        return `<button type="button" class="pick-chip ${sel ? "active" : ""}" style="${!unl ? "opacity:0.55;" : ""}" onclick="toggleCampaignCard('${m.type}')">
          <strong>${unl ? def.icon : uiIcon("lock", "ico-sm")} ${def.name}</strong>
          <span>${unl ? (sel ? "Incluse ✓" : "Débloquée") : m.unlockDesc}</span>
        </button>`;
      }).join("");

      // Radar Cosmique start card picker
      const vType = currentUniverse().roles.campVisionType; const hasVision = draftConfig.useCampaign && draftConfig.campaignTypes.includes(vType) && isCampUnlocked(vType);
      const vBox = document.getElementById("vision-box");
      const vPicker = document.getElementById("vision-picker");
      vBox.classList.toggle("hidden", !hasVision);
      if (hasVision) {
        const opts = [{ slotKey: "auto", icon: uiIcon("dice", "ico-sm"), name: "Auto" }, ...makeDeck()];
        vPicker.innerHTML = opts.map(c => `
          <button type="button" class="pick-chip ${draftConfig.startCardKey === c.slotKey ? "active" : ""}" style="padding:8px 10px;" onclick="draftConfig.startCardKey='${c.slotKey}';renderVariantModal()">
            <strong>${c.icon} ${c.name}</strong>
          </button>`).join("");
      }

      const customSumEl = document.getElementById("variant-custom-summary");
      if (customSumEl) {
        const parts = [draftConfig.deckOrder === "ordered" ? "Fixe" : "Aléatoire"];
        if (draftDisc) parts.push("Découverte");
        customSumEl.textContent = "· " + parts.join(" · ");
      }
      const tIdx = slotIndexFromId(variantTargetSlotId || campaignStore.activeId);
      const tSave = campaignStore.slots[tIdx];
      const tHasRun = !!(tSave?.activeRun?.cards?.length);
      const launchText = tHasRun
        ? `Remplacer ${slotLabel(tIdx)} (${countDraftCards()})`
        : `Jouer · ${slotLabel(tIdx)} (${countDraftCards()})`;
      const launchBtn = document.getElementById("b-launch-variant");
      launchBtn.classList.toggle("btn-warn-replace", tHasRun);
      launchBtn.innerHTML = `${uiIcon("play")} ${launchText}`;
    }

    document.getElementById("opt-ord").addEventListener("click", () => { draftConfig.deckOrder = "ordered"; renderVariantModal(); });
    document.getElementById("opt-rnd").addEventListener("click", () => { draftConfig.deckOrder = "random"; renderVariantModal(); });
    document.getElementById("opt-chars").addEventListener("click", () => { draftConfig.useChars = !draftConfig.useChars; renderVariantModal(); });
    function launchVariantGame() {
      const sid = CAMP_SLOT_IDS[slotIndexFromId(variantTargetSlotId || campaignStore.activeId)];
      const idx = slotIndexFromId(sid);
      const cfg = {
        ...draftConfig,
        selectedChars: [...(draftConfig.selectedChars || PERSO_TYPES.slice(0, 3))],
        campaignTypes: [...(draftConfig.campaignTypes || [])]
      };
      const save = ensureCampaignSlot(sid);
      save.activeRun = null;
      purgeSlotStorageAndCache(sid, { resetCurrentRuntime: true });
      if (cfg.useCampaign && !cfg.useCatastrophe) {
        cfg.campaignTypes = (cfg.campaignTypes || []).filter(t => !!save.unlocked[t]);
      }
      const wasPreviewingUniverse = isUniversePreviewing();
      const wasConnectedCoop = Boolean(window.SSSA_COOP?.getSnapshot?.()?.status && window.SSSA_COOP.getSnapshot().status !== "idle");
      if (wasConnectedCoop) {
        try { window.SSSA_COOP.leaveRoom(); } catch (_) {}
      }
      if (wasPreviewingUniverse) {
        streamGen++;
        tileTierReady.clear();
        cardTierReady.clear();
        evoTileTierReady.clear();
        evoCardTierReady.clear();
        ambientReady.clear();
        failedAssetUrls.clear();
        streamQueue.length = 0;
        streamQueuedKeys.clear();
        invalidateMapMetrics();
        if (mapGL && typeof mapGL.resetTransientState === "function") mapGL.resetTransientState();
      }
      try { localStorage.setItem(UNIVERSE_STORAGE_KEY, activeUniverseId); } catch (_) {}
      applyDiscoveryMode(cfg.discoveryMode !== false, false);
      variantPrevUniverseId = null;
      variantOrphanSlotId = null;
      closeVariantModal(true);
      closeSettings();
      initGame(cfg, { saveSlotId: sid, campSaveId: cfg.useCampaign && !cfg.useCatastrophe ? sid : null });
      scheduleProgressiveStream();
      if (!cfg.useCampaign) {
        showLiveBanner(`${uiIcon("save", "ico-sm")}<span>Nouvelle partie lancée sur <strong>${slotLabel(idx)}</strong></span>`);
      }
    }
    document.getElementById("b-launch-variant").addEventListener("click", launchVariantGame);

    // ==================== SSSA GRAPH SVG BUILDER ====================
    function buildCardGraphSvg(card, interactive) {
      const def = DEFS[card.type];
      const L = def.layout;
      const pau = card.paused === G.r;
      const used = card.used === G.r;
      const nd = def.nodes[card.node];

      let edgesSvg = "";
      for (const [from, to, lbl, isLoop, isShortcut] of L.edges) {
        const [x1, y1] = L.pos[from];
        const [x2, y2] = L.pos[to];
        const isCurrentEdge = (from === card.node);
        const edgeDef = def.nodes[from]?.next?.find(e => e.to === to) || null;
        const edgeObj = isCurrentEdge ? edgeDef : null;
        const effCost = edgeObj ? effectiveEdgeCost(card, edgeObj) : null;
        let dispLbl = lbl;
        if (edgeDef?.condLabel) {
          dispLbl = edgeDef.condLabel;
        } else if (edgeDef?.instantGain) {
          dispLbl = (edgeDef.cost && sumCost(edgeDef.cost) > 0)
            ? `${fmtCost(isCurrentEdge && effCost ? effCost : edgeDef.cost)} ${fmt(edgeDef.instantGain, "", "+")}`
            : lbl;
        } else if (edgeDef) {
          dispLbl = `${isLoop ? "↺ " : ""}${fmtCost(isCurrentEdge && effCost ? effCost : edgeDef.cost)}`;
        }
        if (isCoopMode(G) && card.group === "cat" && edgeObj) {
          const rem = getCatRemainingCost(card, edgeObj, G);
          dispLbl = `×2 · ${fmtCost(rem)}`;
        }
        const canEdge = interactive && !G.over && !isWaitingForPeer(G) && !pau && !used && edgeObj && (
          isCoopMode(G) && card.group === "cat"
            ? (sumCost(getMaxAffordableCatContrib(card, edgeObj, G)) > 0 || (G.discountReady && G.activeDiscount && getCatRemainingCost(card, edgeObj, G)[G.activeDiscount] > 0))
            : canDoEdge(card, edgeObj)
        );

        let pathD = "";
        let lx = (x1 + x2) / 2, ly = (y1 + y2) / 2 - 8;
        if (isLoop) {
          const goUp = x2 > x1;
          const cy = goUp ? y1 - 56 : y1 + 56;
          pathD = `M ${x1} ${y1 - (goUp ? 22 : -22)} Q ${(x1 + x2) / 2} ${cy} ${x2} ${y2 - (goUp ? 22 : -22)}`;
          lx = (x1 + x2) / 2;
          ly = goUp ? cy + 20 : cy - 16;
        } else if (isShortcut) {
          pathD = `M ${x1} ${y1 - 22} Q ${(x1 + x2) / 2} 8 ${x2} ${y2 - 22}`;
          lx = (x1 + x2) / 2;
          ly = 24;
        } else {
          pathD = `M ${x1 + 24} ${y1} L ${x2 - 26} ${y2}`;
        }

        const edgeIdx = isCurrentEdge ? nd.next.findIndex(e => e.to === to) : -1;
        const strokeCls = isLoop ? "s-loop" : "s-line";
        const clickAttr = canEdge ? `onclick="execUpgrade('${card.id}',${edgeIdx},false)"` : "";
        const pillW = Math.max(58, dispLbl.length * 8.5 + 14);
        edgesSvg += `
          <g class="board-node ${canEdge ? "avail" : ""}" ${clickAttr}>
            <path d="${pathD}" class="${strokeCls} ${canEdge ? "hit-target" : ""}" stroke-width="${isLoop ? 2.6 : 2.2}" ${isShortcut ? 'stroke-dasharray="6 4"' : ""} marker-end="url(#ga)"/>
            <rect x="${lx - pillW / 2}" y="${ly - 12}" width="${pillW}" height="23" rx="7" class="s-shape ${canEdge ? "hit-target" : ""}" stroke-width="${isLoop ? 2.2 : 1.5}"/>
            <text x="${lx}" y="${ly + 4}" class="s-txt" font-size="11.5" font-weight="800" text-anchor="middle">${dispLbl}</text>
          </g>`;
      }

      let nodesSvg = "";
      for (const [nId, nPos] of Object.entries(L.pos)) {
        const [cx, cy] = nPos;
        const info = def.nodes[nId];
        const isCur = card.node === nId;
        const hasAct = !!info.action;
        const okAct = isCur && interactive && !G.over && !isWaitingForPeer(G) && !pau && !used && canDoCardAction(G.stock, info.action, card);
        const isTrade = info.action && !!info.action.costOptions;
        const v = info.calcVp ? info.calcVp(G) : (info.vp || 0);
        const subLbl = v !== 0
          ? `${v > 0 ? v : `−${Math.abs(v)}`}★`
          : hasAct
            ? (info.action.gainOptions ? "★?" : isTrade ? "⇄" : fmt(info.action.gain, " ", "+"))
            : "—";

        let clickAttr = "";
        if (okAct) {
          if (info.action.gainOptions && info.action.gainOptions.length > 1) {
            clickAttr = `onclick="openMapDrawer('${card.id}')"`;
          } else if (isTrade) {
            const opts = availableCostOptions(G.stock, info.action);
            const firstIdx = info.action.costOptions.indexOf(opts[0]);
            clickAttr = `onclick="execGainOrTrade('${card.id}',${firstIdx},false,0)"`;
          } else {
            clickAttr = `onclick="execGainOrTrade('${card.id}',0,false,0)"`;
          }
        }

        nodesSvg += `
          <g class="board-node ${okAct ? "avail" : ""}" ${clickAttr}>
            ${hasAct
              ? `<circle cx="${cx}" cy="${cy}" r="27" class="s-shape ${isCur ? "s-act" : ""} ${okAct ? "hit-target" : ""}" stroke-width="3.2"/>`
              : `<rect x="${cx - 25}" y="${cy - 24}" width="50" height="48" rx="10" class="s-shape ${isCur ? "s-act" : ""}" stroke-width="2.2"/>`}
            <text x="${cx}" y="${cy - 3}" class="s-txt" font-size="11.5" font-weight="900" text-anchor="middle">${info.code}</text>
            <text x="${cx}" y="${cy + 14}" class="s-sub" font-size="11" font-weight="800" text-anchor="middle">${subLbl}</text>
            ${isCur && pau ? `<circle cx="${cx + 22}" cy="${cy - 20}" r="11" class="s-muted"/><text x="${cx + 22}" y="${cy - 16}" class="s-txt" font-size="10" font-weight="900" text-anchor="middle">||</text>` : ""}
          </g>`;
      }

      const markerId = `ga-${card.id}`;
      return `<svg viewBox="0 0 ${L.w} ${L.h}">
        <defs><marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="var(--border-strong)"/></marker></defs>
        ${edgesSvg.replace(/url\(#ga\)/g, `url(#${markerId})`)}
        ${nodesSvg}
      </svg>`;
    }

    // ==================== EVOLUTION MODAL ====================
    function openEvo(cardId) {
      const card = G.cards.find(c => c.id === cardId);
      if (!card) return;
      const def = DEFS[card.type];
      document.getElementById("evo-title").innerHTML = `${uiIcon("tree")} ${card.name}`;
      document.getElementById("evo-svg").innerHTML = buildCardGraphSvg(card, false);
      document.getElementById("evo-list").innerHTML = Object.entries(def.nodes).map(([nId, nd]) => {
        const isCur = card.node === nId;
        const lv = nodeLevel(nId);
        const v = nd.calcVp ? nd.calcVp(G) : (nd.vp || 0);
        const actLine = nd.action
          ? `${uiIcon("harvest", "ico-sm")} ${nd.action.gainOptions ? nd.action.gainOptions.map(g => fmtHtml(g, { sign: "+", cls: "ri ri-sm" })).join(" / ") : `${nd.action.costOptions ? `${nd.action.costOptions.map(o => fmtHtml(o, { sign: "−", cls: "ri ri-sm" })).join(" / ")} → ` : ""}${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm" })}`}${nd.action.oncePerGame ? " (1×)" : ""}`
          : "";
        const nextLines = nd.next.map(e => {
          const dest = def.nodes[e.to];
          const destLv = `N${nodeLevel(e.to)}`;
          const ico = e.loop ? uiIcon("loop", "ico-sm") : e.shortcut ? uiIcon("bolt", "ico-sm") : uiIcon("arrowRight", "ico-sm");
          const cHtml = e.condLabel
            ? e.condLabel
            : (isCoopMode(G) && card.group === "cat")
              ? `×2 : ${fmtCostHtml(getCatStageTotalCost(card, e, G), { cls: "ri ri-sm" })}`
              : e.instantGain
                ? edgeCostAndGainHtml(e.cost, e, "ri ri-sm")
                : fmtCostHtml(e.cost, { cls: "ri ri-sm" });
          return `<div class="evo-branch-row">${ico} ${cHtml} <span>→</span> <strong>${destLv}</strong> <span>${shortBranchName(dest)}</span></div>`;
        }).join("");
        return `<div class="evo-item ${isCur ? "current" : ""}">
          <div class="evo-head">
            <span>N${lv} · ${nd.title}</span>
            <span style="display:flex;gap:6px;align-items:center;">
              ${isCur ? `<span class="badge accent">Actuel</span>` : ""}
              ${v !== 0 ? `<span class="badge vp">${vpHtml(v, "ri ri-sm")}</span>` : ""}
            </span>
          </div>
          ${actLine ? `<div class="evo-meta" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${actLine}</div>` : ""}
          ${nextLines ? `<div class="evo-meta" style="display:flex;flex-direction:column;gap:4px;">${nextLines}</div>` : ""}
        </div>`;
      }).join("");
      document.getElementById("evo-modal").classList.remove("hidden");
    }

    function closeEvo() {
      document.getElementById("evo-modal").classList.add("hidden");
    }

    // ==================== RENDER HUD ====================
    function getScenarioMeta(g = G, cfg = gameConfig) {
      const cat = getCatCard(g);
      const hasChars = Boolean(cfg?.useChars);
      if (isCoopMode(g) && cat) {
        return { icon: "users", text: `Coop · ${cat.name}`, hasChars };
      }
      if (cat) {
        return { icon: "volcano", text: cat.name, hasChars };
      }
      if (g?.campMode || cfg?.useCampaign) {
        const save = getCampaignSaveById(g?.campSaveId) || getActiveCampaignSave();
        const sName = save ? save.name : "Campagne";
        return { icon: "trophy", text: sName, hasChars };
      }
      if (cfg?.deckOrder === "ordered") {
        return { icon: "compass", text: "Intro", hasChars };
      }
      return { icon: "dice", text: "Rapide", hasChars };
    }

    function getScenarioLabel(g = G, cfg = gameConfig) {
      const m = getScenarioMeta(g, cfg);
      return m.text + (m.hasChars ? " +3" : "");
    }

    function renderHud() {
      const vp = totalVp();
      const cap = maxSlots();
      const total = G.cards.length;
      const leftFull = G.queue.findIndex(x => x.type === "round");
      const leftSheet = G.cards.filter(c => c.used !== G.r).length;

      const cat = getCatCard();
      document.getElementById("h-round").textContent = `${G.r}/${G.maxR}`;
      document.getElementById("h-left").textContent = viewType === "map" ? `${Math.max(0, leftFull)}/${total}` : `${leftSheet}/${total}`;
      document.getElementById("h-vp").textContent = cat ? `${catStageNum(cat)}/3${cat.node === "N3" ? "✓" : ""}` : `${vp}`;
      document.getElementById("toast").textContent = G.msg;

      const slotsEl = document.getElementById("h-slots");
      slotsEl.style.setProperty("--slot-count", String(cap));
      slotsEl.setAttribute("aria-label", `Stock (${cap} lots)`);
      if (pendingDiscardIdx !== null && pendingDiscardIdx >= G.stock.length) {
        clearPendingDiscard(false);
      }
      slotsEl.innerHTML = Array.from({ length: cap }, (_, i) => {
        const s = G.stock[i];
        if (!s) return `<div class="slot medal empty" title="Emplacement libre">${uiIcon("plus")}</div>`;
        const isConfirm = pendingDiscardIdx === i;
        if (isConfirm) {
          return `<button type="button" class="slot medal on confirm-discard" onclick="discardStockSlot(${i})" title="Cliquer pour défausser">${uiIcon("trash", "ico-sm")} Défausser ?</button>`;
        }
        const entries = Object.entries(s).filter(([, n]) => n > 0);
        if (entries.length === 1) {
          const [res, qty] = entries[0];
          const svg = getResMedalSvg(res) || `<span>${IC[res] || res}</span>`;
          const qtyBadge = qty > 1 ? `<span class="medal-badge">×${qty}</span>` : "";
          return `<button type="button" class="slot medal on res-${res}" onclick="discardStockSlot(${i})" title="Lot ${i + 1} (${fmtNamed(s)}) · 2× pour défausser">${svg}${qtyBadge}<span class="medal-lbl">${resName(res, true)}</span></button>`;
        }
        return `<button type="button" class="slot medal on res-mix" onclick="discardStockSlot(${i})" title="Lot ${i + 1} (${fmtNamed(s)}) · 2× pour défausser">${fmtHtml(s, { cls: "ri ri-sm" })}<span class="medal-lbl">Mixte</span></button>`;
      }).join("");

      const bAct = document.getElementById("b-action");
      if (G.over) {
        bAct.disabled = false;
        bAct.innerHTML = isCoopMode(G) ? `${uiIcon("users")} Salon` : `${uiIcon("dice")} Nouvelle partie`;
      } else if (isWaitingForPeer(G)) {
        bAct.disabled = true;
        bAct.innerHTML = `⏳ ${escapeHtml(G.coop.peerName)} (${G.coop.peerState?.left ?? "?"})`;
      } else {
        bAct.disabled = false;
        bAct.innerHTML = G.r >= G.maxR ? `${uiIcon("star")} Score final` : `Manche ${G.r + 1} ${uiIcon("arrowRight")}`;
      }
      renderCampaignWidgets();
      renderCoopHud();
      if (isCoopMode(G)) coopBroadcastState();
    }

    // ==================== RENDER FEUILLE (SSSA) ====================
    function renderFilterPills() {
      const el = document.getElementById("s-pills");
      const countBy = (g) => G.cards.filter(c => c.group === g).length;
      const u = currentUniverse();
      const isXeno = u?.id === "xeno";
      const charsLbl = u?.roles?.charsLabel || "Personnages";
      const filters = [
        { id: "all", ico: uiIcon("sheet", "ico-sm"), label: `Tout` },
        { id: "prod", ico: resIconHtml("wood", "ri ri-sm"), label: isXeno ? `Extraction` : `Ressources` },
        { id: "comm", ico: uiIcon("swap", "ico-sm"), label: isXeno ? `Mutation` : `Économie` },
        { id: "monu", ico: uiIcon("home", "ico-sm"), label: isXeno ? `Mégastructures` : (u?.roles?.templePlural || `Monuments`) }
      ];
      if (countBy("perso")) filters.push({ id: "perso", ico: uiIcon("users", "ico-sm"), label: charsLbl });
      if (countBy("soutien")) filters.push({ id: "soutien", ico: uiIcon("crane", "ico-sm"), label: isXeno ? `Modules` : `Soutiens` });
      if (countBy("cat")) filters.push({ id: "cat", ico: uiIcon("volcano", "ico-sm"), label: `Catastrophes` });
      if (countBy("camp")) filters.push({ id: "camp", ico: uiIcon("trophy", "ico-sm"), label: `Reliques` });

      el.innerHTML = filters.map(f =>
        `<button type="button" class="pill ${filterGroup === f.id ? "active" : ""}" data-g="${f.id}">${f.ico}<span>${f.label}</span></button>`
      ).join("");
      el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        filterGroup = b.dataset.g;
        syncViews();
      }));
    }

    function buildTradeBar(card) {
      const nd = currentNode(card);
      if (!nd.action) return "";
      const disabledAll = G.over || isWaitingForPeer(G) || card.paused === G.r || card.used === G.r || (nd.action.oncePerGame && card.dots > 0);
      const cap = maxSlots();
      if (nd.action.gainOptions) {
        const can = !disabledAll && G.stock.length < cap;
        return `<div class="trade-bar">` + nd.action.gainOptions.map((g, idx) =>
          `<button type="button" class="trade-chip" ${!can ? "disabled" : ""} onclick="execGainOrTrade('${card.id}',0,false,${idx})">${fmtHtml(g, { sign: "+" })}</button>`
        ).join("") + `</div>`;
      }
      if (!nd.action.costOptions || nd.action.costOptions.length < 2) return "";
      const chips = nd.action.costOptions.map((opt, idx) => {
        const sim = cloneStock(G.stock);
        const can = !disabledAll && canAfford(G.stock, opt) && (pay(sim, opt), sim.length < cap);
        return `<button type="button" class="trade-chip" ${!can ? "disabled" : ""} onclick="execGainOrTrade('${card.id}',${idx},false,0)">${fmtHtml(opt, { sign: "−" })} → ${fmtHtml(nd.action.gain, { sign: "+" })}</button>`;
      }).join("");
      return `<div class="trade-bar">${chips}</div>`;
    }

    function renderSheetSSSA() {
      renderFilterPills();
      const list = document.getElementById("sssa-list");
      if (G.over) {
        list.innerHTML = `<div class="fil end" style="grid-column:1/-1;">
          ${endOverlayHtml("big")}
        </div>`;
        return;
      }
      const topsSheet = getTopCards();
      if (topsSheet[0] && topsSheet[0].evoTransRound > 0 && G.r > topsSheet[0].evoTransRound) {
        settleCardEvolutionIfPastRound(topsSheet[0]);
      }

      let discountSheetHtml = "";
      if (G.discountReady) {
        const btns = ["wood", "fish", "stone"].map(r =>
          `<button type="button" class="mod-pill ${G.activeDiscount === r ? "char" : ""}" style="${G.activeDiscount === r ? "border-color:var(--primary);background:var(--primary);color:var(--primary-fg);" : ""}" onclick="setActiveDiscount('${r}')">−1 ${resIconHtml(r, "ri ri-sm")} <span class="ri-name">${resName(r, true)}</span></button>`
        ).join("");
        discountSheetHtml = `<div class="readonly-note" style="grid-column:1/-1;flex-wrap:wrap;justify-content:center;gap:6px;">
          <span>${uiIcon("upgrade", "ico-sm")} Réduction −1 :</span>
          ${btns}
        </div>`;
      }

      list.innerHTML = discountSheetHtml + G.cards
        .filter(c => filterGroup === "all" || c.group === filterGroup)
        .map(c => {
          if (!isCardDiscovered(c)) {
            return `<div class="fil done" style="opacity:0.65;justify-content:center;align-items:center;text-align:center;min-height:110px;">
              <div style="font-size:16px;font-weight:900;color:var(--muted);display:flex;align-items:center;gap:7px;">${uiIcon("fog")} Inexplorée</div>
            </div>`;
          }
          const nd = currentNode(c);
          const u = c.used === G.r;
          const pau = c.paused === G.r;
          const v = nodeVp(c);
          const lv = nodeLevel(c.node);
          const coopExtraHtml = buildCardCoopWidgetHtml(c, false);
          return `<div class="fil ${u ? "done" : ""}" style="--card-accent:${getAccent(c.type)};">
            <div class="fil-top">
              <div class="fil-title-wrap">
                <span class="fil-name" style="display:inline-flex;align-items:center;gap:7px;">${cardGlyphHtml(c, "ri")}<span>${c.name}</span></span>
                <span class="badge">N${lv}</span>
                <span class="stage-sub" style="margin:0;">${nd.title}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-shrink:0;">
                ${pau ? `<span class="badge pause">${uiIcon("hammer", "ico-sm")}</span>` : u ? `<span class="badge ok">${uiIcon("check", "ico-sm")}</span>` : v !== 0 ? `<span class="badge vp">${vpHtml(v, "ri ri-sm")}</span>` : ""}
                <button type="button" class="ibtn" style="width:46px;height:46px;" onclick="openEvo('${c.id}')" title="Évolution" aria-label="Évolution">${uiIcon("tree")}</button>
              </div>
            </div>
            <div class="svg-wrap">${buildCardGraphSvg(c, true)}</div>
            ${coopExtraHtml}
            ${buildTradeBar(c)}
          </div>`;
        }).join("");
    }

    // ==================== ARCHIPEL HEX MAP (DYNAMIC HONEYCOMB) ====================
    const MAP_HEX_DX = 172;
    const MAP_HEX_DY = 76.5;
    const MAP_HEX_DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

    function hashMapSeed(str) {
      let h = 2166136261 >>> 0;
      const s = String(str || "");
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h >>> 0;
    }

    function createMapRng(seed) {
      let a = (seed >>> 0) || 1;
      return function rand() {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function hexCoordKey(q, r) {
      return `${q},${r}`;
    }

    function hexAxialDist(a, b) {
      const dq = a[0] - b[0];
      const dr = a[1] - b[1];
      const ds = (-a[0] - a[1]) - (-b[0] - b[1]);
      return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
    }

    function hexAxialToPx(q, r) {
      return [(q + r * 0.5) * MAP_HEX_DX, r * MAP_HEX_DY];
    }

    function hexNormDist(q, r, orient) {
      const [px, py] = hexAxialToPx(q, r);
      const targetRatio = orient === "portrait" ? 1.25 : 2.35;
      return Math.hypot(px / targetRatio, py);
    }

    function countFreeHexNeighbors(q, r, occupied) {
      let free = 0;
      for (const [dq, dr] of MAP_HEX_DIRS) {
        if (!occupied.has(hexCoordKey(q + dq, r + dr))) free++;
      }
      return free;
    }

    function countAdjHexOccupied(q, r, occupied) {
      let adj = 0;
      for (const [dq, dr] of MAP_HEX_DIRS) {
        if (occupied.has(hexCoordKey(q + dq, r + dr))) adj++;
      }
      return adj;
    }

    function buildSpiralSnakeAxialPath(count, orient, rand, opts = {}) {
      if (count <= 0) return [];
      if (count === 1) return [[0, 0]];
      const ringWeight = opts.ringWeight ?? 1.0;
      const snakeFlipProb = opts.snakeFlipProb ?? 0.42;
      const jitter = opts.jitter ?? 24;
      const reverse = Boolean(opts.reverse);

      let bestPath = null;
      let bestJumps = Infinity;
      let bestSpread = Infinity;

      for (let attempt = 0; attempt < 8; attempt++) {
        const occupied = new Set([hexCoordKey(0, 0)]);
        const placed = [[0, 0]];
        const startDirIdx = Math.floor(rand() * MAP_HEX_DIRS.length);
        let spinDir = rand() < 0.5 ? 1 : -1;
        let stepsUntilFlip = 2 + Math.floor(rand() * 4);
        let jumps = 0;

        // First step leaves center in a random direction
        const [sdq, sdr] = MAP_HEX_DIRS[startDirIdx];
        placed.push([sdq, sdr]);
        occupied.add(hexCoordKey(sdq, sdr));

        for (let i = 2; i < count; i++) {
          stepsUntilFlip--;
          if (stepsUntilFlip <= 0) {
            if (rand() < snakeFlipProb) spinDir = -spinDir;
            stepsUntilFlip = 2 + Math.floor(rand() * 4);
          }

          let curr = placed[i - 1];
          let cands = [];
          for (const [dq, dr] of MAP_HEX_DIRS) {
            const nq = curr[0] + dq;
            const nr = curr[1] + dr;
            if (!occupied.has(hexCoordKey(nq, nr))) cands.push([nq, nr]);
          }

          if (!cands.length) {
            jumps++;
            for (let b = i - 2; b >= 0; b--) {
              const alt = placed[b];
              const altCands = [];
              for (const [dq, dr] of MAP_HEX_DIRS) {
                const nq = alt[0] + dq;
                const nr = alt[1] + dr;
                if (!occupied.has(hexCoordKey(nq, nr))) altCands.push([nq, nr]);
              }
              if (altCands.length) {
                curr = alt;
                cands = altCands;
                break;
              }
            }
          }

          const [cx, cy] = hexAxialToPx(curr[0], curr[1]);
          const lenC = Math.hypot(cx, cy);
          let chosen = cands[0];
          let bestScore = Infinity;

          for (const [nq, nr] of cands) {
            const [nx, ny] = hexAxialToPx(nq, nr);
            const nd = hexNormDist(nq, nr, orient);
            const lenStep = Math.hypot(nx - cx, ny - cy) || 1;
            const cross = cx * (ny - cy) - cy * (nx - cx);
            const spinAlign = lenC > 0 ? (cross / (lenC * lenStep)) * spinDir : 0;
            const adjCount = countAdjHexOccupied(nq, nr, occupied);
            const futureFree = countFreeHexNeighbors(nq, nr, occupied);
            const deadEndPenalty = i < count - 1
              ? (futureFree === 0 ? 400 : (futureFree === 1 ? 35 : 0))
              : 0;
            const score = nd * ringWeight
              - spinAlign * 52
              - Math.min(adjCount, 3) * 16
              + deadEndPenalty
              + (rand() - 0.5) * jitter;
            if (score < bestScore) {
              bestScore = score;
              chosen = [nq, nr];
            }
          }

          placed.push(chosen);
          occupied.add(hexCoordKey(chosen[0], chosen[1]));
        }

        let maxDist = 0;
        for (const [q, r] of placed) {
          const d = hexNormDist(q, r, orient);
          if (d > maxDist) maxDist = d;
        }
        if (jumps < bestJumps || (jumps === bestJumps && maxDist < bestSpread)) {
          bestJumps = jumps;
          bestSpread = maxDist;
          bestPath = placed;
        }
        if (bestJumps === 0 && attempt >= 1) break;
      }

      return reverse ? bestPath.slice().reverse() : bestPath;
    }

    function buildXenoOrganicAxialPath(count, orient, rand) {
      if (count <= 0) return [];
      const blocked = new Set([hexCoordKey(0, 0)]);
      const placed = [];
      const placedSet = new Set();

      const first = [...MAP_HEX_DIRS[Math.floor(rand() * MAP_HEX_DIRS.length)]];
      placed.push(first);
      placedSet.add(hexCoordKey(first[0], first[1]));

      const getFree = (cell) => {
        const out = [];
        for (const [dq, dr] of MAP_HEX_DIRS) {
          const nq = cell[0] + dq;
          const nr = cell[1] + dr;
          const k = hexCoordKey(nq, nr);
          if (!blocked.has(k) && !placedSet.has(k)) out.push([nq, nr]);
        }
        return out;
      };

      for (let i = 1; i < count; i++) {
        const prev = placed[i - 1];
        const prevFree = getFree(prev);
        let cands = [];

        if (prevFree.length && rand() < 0.76) {
          cands = prevFree;
        } else {
          const winStart = Math.max(0, i - 5);
          const anchors = [];
          for (let j = i - 1; j >= winStart; j--) {
            const f = getFree(placed[j]);
            if (f.length) anchors.push({ idx: j, free: f });
          }
          if (anchors.length) {
            // Favor more recent anchors while allowing occasional local branching
            const pickBias = Math.pow(rand(), 1.6);
            const chosenAnchor = anchors[Math.min(anchors.length - 1, Math.floor(pickBias * anchors.length))];
            cands = chosenAnchor.free;
          } else {
            for (let j = i - 1; j >= 0; j--) {
              const f = getFree(placed[j]);
              if (f.length) { cands = f; break; }
            }
          }
        }

        let chosen = cands[0];
        let bestScore = Infinity;
        for (const [nq, nr] of cands) {
          const nd = hexNormDist(nq, nr, orient);
          const coreAdjBonus = hexAxialDist([nq, nr], [0, 0]) === 1 ? -28 : 0;
          const adjPlaced = countAdjHexOccupied(nq, nr, placedSet);
          const lobeBonus = adjPlaced === 2 ? -18 : (adjPlaced === 1 ? -10 : -4);
          const prevDistPenalty = 22 * hexAxialDist([nq, nr], prev);
          const score = nd * 0.70 + coreAdjBonus + lobeBonus + prevDistPenalty + (rand() - 0.5) * 90;
          if (score < bestScore) {
            bestScore = score;
            chosen = [nq, nr];
          }
        }

        placed.push(chosen);
        placedSet.add(hexCoordKey(chosen[0], chosen[1]));
      }

      return placed;
    }

    function computeMapLayout(cards, orient, challengeMetas = null, deckOrder = null, universeId = null) {
      const mode = deckOrder || gameConfig?.deckOrder || "ordered";
      const uid = universeId || activeUniverseId || "island";
      const chals = Array.isArray(challengeMetas) ? challengeMetas : (typeof getRevealedCampaignChallenges === "function" ? getRevealedCampaignChallenges(G) : []);

      if (mode === "random" && cards.length > 0) {
        const seedStr = `${uid}|${orient}|${cards.map(c => c.slotKey).join(",")}`;
        const rand = createMapRng(hashMapSeed(seedStr));
        let axialCoords;
        if (uid === "xeno") {
          axialCoords = buildXenoOrganicAxialPath(cards.length, orient, rand);
        } else if (uid === "park") {
          axialCoords = buildSpiralSnakeAxialPath(cards.length, orient, rand, {
            ringWeight: 1.05,
            snakeFlipProb: 0.38,
            jitter: 22,
            reverse: false
          });
        } else {
          axialCoords = buildSpiralSnakeAxialPath(cards.length, orient, rand, {
            ringWeight: 0.95,
            snakeFlipProb: 0.50,
            jitter: 32,
            reverse: true
          });
        }

        const occupied = new Set();
        const blocked = new Set();
        if (uid === "xeno") {
          blocked.add(hexCoordKey(0, 0));
          occupied.add(hexCoordKey(0, 0));
        }

        const rawEntries = [];
        cards.forEach((c, idx) => {
          const [q, r] = axialCoords[idx];
          occupied.add(hexCoordKey(q, r));
          const [px, py] = hexAxialToPx(q, r);
          rawEntries.push({ key: c.slotKey, q, r, px, py });
        });

        // Attach revealed campaign challenges along the lower perimeter of the connected cluster
        chals.forEach((m) => {
          const perimeter = new Map();
          for (const occKey of occupied) {
            const [oq, or] = occKey.split(",").map(Number);
            for (const [dq, dr] of MAP_HEX_DIRS) {
              const nq = oq + dq;
              const nr = or + dr;
              const nk = hexCoordKey(nq, nr);
              if (occupied.has(nk) || blocked.has(nk) || perimeter.has(nk)) continue;
              const [px, py] = hexAxialToPx(nq, nr);
              perimeter.set(nk, { q: nq, r: nr, px, py });
            }
          }
          let bestCell = null;
          for (const cand of perimeter.values()) {
            if (!bestCell) { bestCell = cand; continue; }
            if (cand.py > bestCell.py + 0.01) bestCell = cand;
            else if (Math.abs(cand.py - bestCell.py) <= 0.01) {
              const absC = Math.abs(cand.px);
              const absB = Math.abs(bestCell.px);
              if (absC < absB - 0.01 || (Math.abs(absC - absB) <= 0.01 && cand.q < bestCell.q)) {
                bestCell = cand;
              }
            }
          }
          if (bestCell) {
            occupied.add(hexCoordKey(bestCell.q, bestCell.r));
            rawEntries.push({ key: `chal_${m.type}`, q: bestCell.q, r: bestCell.r, px: bestCell.px, py: bestCell.py });
          }
        });

        let minX = uid === "xeno" ? 0 : Infinity;
        let maxX = uid === "xeno" ? 0 : -Infinity;
        let minY = uid === "xeno" ? 0 : Infinity;
        let maxY = uid === "xeno" ? 0 : -Infinity;
        for (const e of rawEntries) {
          if (e.px < minX) minX = e.px;
          if (e.px > maxX) maxX = e.px;
          if (e.py < minY) minY = e.py;
          if (e.py > maxY) maxY = e.py;
        }

        const padX = 148;
        const padYTop = 136;
        const padYBot = 148;
        const baseW = orient === "portrait" ? 776 : 984;
        const baseH = orient === "portrait" ? 660 : 584;
        const w = Math.max(baseW, Math.ceil((maxX - minX) + padX * 2));
        const h = Math.max(baseH, Math.ceil((maxY - minY) + padYTop + padYBot));
        const shiftX = Math.round(((w - (minX + maxX)) / 2) * 2) / 2;
        const shiftY = Math.round(((h - (minY + maxY)) / 2) * 2) / 2;

        const pos = {};
        for (const e of rawEntries) {
          pos[e.key] = [e.px + shiftX, e.py + shiftY];
        }
        const coreWorld = [shiftX, shiftY];
        const ringRad = [
          Math.max(orient === "portrait" ? 310 : 390, (maxX - minX) * 0.5 + 90),
          Math.max(orient === "portrait" ? 210 : 185, (maxY - minY) * 0.5 + 85)
        ];
        return { w, h, hexType: orient, pos, coreWorld, ringRad };
      }

      const base = BASE_LAYOUTS[orient];
      const pos = { ...base };
      const extras = cards.filter(c => !base[c.slotKey]);
      if (orient === "portrait") {
        let maxY = currentUniverse().roles.mapBaseMaxY?.portrait || 514.5;
        const startY = maxY + 76.5;
        let nextRow = 0;
        extras.forEach((c, k) => {
          const row = Math.floor(k / 3);
          const col = k % 3;
          const x = (row % 2 === 0 ? 216 : 130) + col * 172;
          const y = startY + row * 76.5;
          pos[c.slotKey] = [x, y];
          if (y > maxY) maxY = y;
          nextRow = Math.max(nextRow, row + 1);
        });
        chals.forEach((m, k) => {
          const row = nextRow + Math.floor(k / 3);
          const col = k % 3;
          const x = (row % 2 === 0 ? 216 : 130) + col * 172;
          const y = startY + row * 76.5 + (nextRow > 0 ? 28 : 16);
          pos[`chal_${m.type}`] = [x, y];
          if (y > maxY) maxY = y;
        });
        return { w: 776, h: Math.max(660, maxY + 138), hexType: "portrait", pos };
      } else {
        let maxY = currentUniverse().roles.mapBaseMaxY?.landscape || 438;
        const startY = maxY + 76.5;
        let nextRow = 0;
        extras.forEach((c, k) => {
          const row = Math.floor(k / 4);
          const col = k % 4;
          const x = (row % 2 === 0 ? 234 : 148) + col * 172;
          const y = startY + row * 76.5;
          pos[c.slotKey] = [x, y];
          if (y > maxY) maxY = y;
          nextRow = Math.max(nextRow, row + 1);
        });
        chals.forEach((m, k) => {
          const row = nextRow + Math.floor(k / 4);
          const col = k % 4;
          const x = (row % 2 === 0 ? 234 : 148) + col * 172;
          const y = startY + row * 76.5 + (nextRow > 0 ? 28 : 16);
          pos[`chal_${m.type}`] = [x, y];
          if (y > maxY) maxY = y;
        });
        return { w: 984, h: Math.max(584, maxY + 138), hexType: "landscape", pos };
      }
    }

    const mapViewport = document.getElementById("map-viewport");
    const mapWorldEl = document.getElementById("map-world");
    let mapGL = null;
    function ensureMapGL() {
      if (mapGL !== null) return mapGL;
      if (typeof window.SSSAMapGL === "function" && mapViewport) {
        try {
          const inst = new window.SSSAMapGL(mapViewport, mapWorldEl);
          mapGL = inst;
          window.SSSA_MAP_GL = inst;
        } catch (_) {
          mapGL = { active: false, supported: false };
        }
      }
      return mapGL;
    }
    const cam = { x: 0, y: 0, scale: 1, minScale: 0.4, maxScale: 2.2 };
    let mapOrient = "landscape";
    let mapAnimTimer = null;
    let activeSheetCardId = null;
    let drawerOpenedAt = 0;
    let cachedMapLayout = null;
    let cachedMapLayoutSig = "";
    let cachedViewportSize = { vw: 0, vh: 0 };
    let cachedSafeInsets = null;
    let cameraRafId = null;
    let gestureEndTimer = null;
    let lastBeaconUpdateAt = 0;
    let lastBeaconHtml = "";

    function invalidateMapMetrics() {
      cachedMapLayout = null;
      cachedMapLayoutSig = "";
      cachedViewportSize = { vw: 0, vh: 0 };
      cachedSafeInsets = null;
    }

    function markMapGesturing() {
      if (!mapViewport) return;
      mapViewport.classList.add("gesturing");
      clearTimeout(gestureEndTimer);
      gestureEndTimer = setTimeout(() => {
        mapViewport.classList.remove("gesturing");
        updateMapBeacons(true);
      }, 130);
    }

    function scheduleCameraFrame() {
      if (cameraRafId) return;
      cameraRafId = requestAnimationFrame(() => {
        cameraRafId = null;
        applyMapCamera(false);
      });
    }

    // ==================== V5 PROGRESSIVE MULTI-TIER ASSET STREAMER ====================
    // Streams SF Cartoon assets in background: SVG (0ms) -> t1 (1f 160px) -> t2 (2f 256px) -> t3 (4f 384px) -> t4 (8f 480px HD)
    const V5_CINEMA_IDS = ["c1_eclosion", "c2_visiteurs", "c3_eclipse", "c4_ascension"];
    const TIER_LABELS = { 0: "SVG", 1: "Éco", 2: "Léger", 3: "Haut", 4: "Ultra" };

    let maxSpriteTier = 4; // 1=Éco(1f), 2=Léger(2f), 3=Haut(4f), 4=Ultra(8f)
    const tileTierReady = new Map();     // slotKey -> 0..4
    const cardTierReady = new Map();     // slotKey -> 0..2 (1=low, 2=hd)
    const evoTileTierReady = new Map();  // "${phase}:${evoKey}" -> 0..2 (1=t1, 2=t2 4f)
    const evoCardTierReady = new Map();  // "${phase}:${evoKey}" -> 0..2 (1=low, 2=hd)
    const ambientReady = new Map();      // url -> boolean
    const failedAssetUrls = new Set();   // url -> true
    const evoRevealTileAnims = new Map();// card.id -> { fromUrl, fromFrames, startMs, durMs }
    const evoRevealCardAnims = new Map();// card.id -> { fromUrl, startMs, durMs }
    const cinemaTierReady = new Map();   // cinemaId -> 0..2 (1=low, 2=hd)
    const loadedSpriteUrls = new Set();
    const loadingSpriteUrls = new Set();
    const streamQueue = [];
    const streamQueuedKeys = new Set();
    let streamActiveCount = 0;
    let streamGen = 0;
    const WAVE_CONCURRENCY = 4;
    let streamPillTimer = null;
    let lastStreamLabel = "";

    function normalizeNodeSlug(nodeId) {
      return String(nodeId || "N0").replace(/\./g, "_");
    }
    const VARIANT_EVO_UNIVERSES = new Set(["xeno", "park", "island"]);
    function getCardEvoKey(card) {
      const base = VARIANT_EVO_UNIVERSES.has(activeUniverseId)
        ? (card?.slotKey || card?.type || "")
        : (card?.type || "");
      return `${base}__${normalizeNodeSlug(card?.node)}`;
    }
    function hasEvoAssets(card) {
      const startNode = card ? (DEFS[card.type]?.start || "N0") : "N0";
      return Boolean(card && hasCardSpriteAssets(card.slotKey) && card.node && card.node !== startNode);
    }
    function getCardTilePhase(card) {
      if (!hasEvoAssets(card)) return "base";
      if (card.evoTilePending || (card.evoTransRound > 0 && G && card.evoTransRound >= G.r)) return "trans";
      return "evo";
    }
    function getCardArtPhase(card) {
      if (!hasEvoAssets(card)) return "base";
      if (card.evoCardPending || (card.evoTransRound > 0 && G && card.evoTransRound >= G.r)) return "trans";
      return "evo";
    }
    function isCardEvoTileReadyToReveal(card) {
      return Boolean(hasEvoAssets(card) && G && card.evoTilePending && card.evoTransRound > 0 && G.r > card.evoTransRound);
    }
    function isCardEvoCardReadyToReveal(card) {
      return Boolean(hasEvoAssets(card) && G && card.evoCardPending && card.evoTransRound > 0 && G.r > card.evoTransRound);
    }
    function getEvoTileUrl(phase, evoKey, tier) {
      if ((phase !== "trans" && phase !== "evo") || !evoKey || tier < 1 || tier > 2) return null;
      return `${assetPrefix()}assets/evo/${activeUniverseId}/${phase}/t${tier}/${evoKey}.webp`;
    }
    function getEvoCardUrl(phase, evoKey, tier) {
      if ((phase !== "trans" && phase !== "evo") || !evoKey || tier < 1 || tier > 2) return null;
      return `${assetPrefix()}assets/evo/${activeUniverseId}/${phase}/${tier === 1 ? "cards_low" : "cards_hd"}/${evoKey}.webp`;
    }
    function getEvoTileFrameCount(tier) {
      return tier >= 2 ? 4 : 1;
    }
    function getAmbientSpritesForUniverse(uid, L) {
      const pfx = assetPrefix();
      const w = L?.w || 776;
      const h = L?.h || 650;
      const cx = w * 0.5;
      const cy = h * 0.5;
      if (uid === "xeno") {
        return [
          { url: `${pfx}assets/ambient/xeno_ufo.webp`, frames: 4, period: 0.9, layer: "front", x: cx + w * 0.34, y: cy - h * 0.36, size: 78, motion: "orbit", ampX: 46, ampY: 16, speed: 0.34, phase: 0.1, opacity: 0.94 },
          { url: `${pfx}assets/ambient/xeno_ufo.webp`, frames: 4, period: 1.0, layer: "back", x: cx - w * 0.36, y: cy + h * 0.32, size: 58, motion: "drift", vx: 18, span: w * 0.5, ampY: 10, phase: 1.4, opacity: 0.78 },
          { url: `${pfx}assets/ambient/xeno_jelly.webp`, frames: 4, period: 1.15, layer: "back", x: cx - w * 0.38, y: cy - h * 0.24, size: 68, motion: "bob", ampX: 18, ampY: 22, speed: 0.42, phase: 0.6, opacity: 0.88 },
          { url: `${pfx}assets/ambient/xeno_jelly.webp`, frames: 4, period: 1.05, layer: "front", x: cx + w * 0.38, y: cy + h * 0.28, size: 62, motion: "bob", ampX: 16, ampY: 18, speed: 0.38, phase: 2.2, opacity: 0.84 },
          { url: `${pfx}assets/ambient/xeno_comet.webp`, frames: 4, period: 0.8, layer: "back", x: cx, y: cy - h * 0.42, size: 72, motion: "drift", vx: 34, span: w * 0.9, ampY: 12, phase: 0.9, opacity: 0.82 }
        ];
      }
      if (uid === "park") {
        return [
          { url: `${pfx}assets/ambient/park_shuttle.webp`, frames: 4, period: 0.78, layer: "front", x: cx - w * 0.22, y: cy - h * 0.40, size: 76, motion: "drift", vx: 32, span: w * 0.85, ampY: 12, phase: 0.2, opacity: 0.95 },
          { url: `${pfx}assets/ambient/park_balloon.webp`, frames: 4, period: 1.25, layer: "back", x: cx + w * 0.38, y: cy - h * 0.26, size: 74, motion: "bob", ampX: 14, ampY: 20, speed: 0.32, phase: 0.8, opacity: 0.92 },
          { url: `${pfx}assets/ambient/park_balloon.webp`, frames: 4, period: 1.15, layer: "front", x: cx - w * 0.38, y: cy + h * 0.30, size: 66, motion: "bob", ampX: 16, ampY: 16, speed: 0.36, phase: 2.1, opacity: 0.88 },
          { url: `${pfx}assets/ambient/park_satellite.webp`, frames: 4, period: 1.0, layer: "back", x: cx + w * 0.34, y: cy + h * 0.34, size: 68, motion: "orbit", ampX: 28, ampY: 16, speed: 0.28, phase: 1.3, opacity: 0.86 },
          { url: `${pfx}assets/ambient/park_satellite.webp`, frames: 4, period: 1.1, layer: "back", x: cx - w * 0.34, y: cy - h * 0.32, size: 58, motion: "orbit", ampX: 24, ampY: 14, speed: 0.31, phase: 3.1, opacity: 0.82 }
        ];
      }
      return [
        { url: `${pfx}assets/ambient/island_gull.webp`, frames: 4, period: 0.72, layer: "front", x: cx - w * 0.15, y: cy - h * 0.38, size: 58, motion: "drift", vx: 26, span: w * 0.85, ampY: 14, phase: 0.3, opacity: 0.95 },
        { url: `${pfx}assets/ambient/island_gull.webp`, frames: 4, period: 0.82, layer: "front", x: cx + w * 0.24, y: cy + h * 0.32, size: 48, motion: "drift", vx: -20, span: w * 0.75, ampY: 10, phase: 1.9, opacity: 0.88 },
        { url: `${pfx}assets/ambient/island_cloud.webp`, frames: 4, period: 1.6, layer: "back", x: cx - w * 0.36, y: cy - h * 0.30, size: 96, motion: "drift", vx: 8, span: w * 0.55, ampY: 6, phase: 0.4, opacity: 0.76 },
        { url: `${pfx}assets/ambient/island_cloud.webp`, frames: 4, period: 1.7, layer: "back", x: cx + w * 0.36, y: cy - h * 0.24, size: 88, motion: "drift", vx: -7, span: w * 0.5, ampY: 5, phase: 2.0, opacity: 0.72 },
        { url: `${pfx}assets/ambient/island_canoe.webp`, frames: 4, period: 1.15, layer: "back", x: cx - w * 0.34, y: cy + h * 0.34, size: 78, motion: "orbit", ampX: 28, ampY: 10, speed: 0.22, phase: 1.1, opacity: 0.92 }
      ];
    }

    function assetPrefix() {
      return location.pathname.includes("/archive/") ? "../" : "";
    }
    function getTileFrameCount(tier, slotKey = null) {
      if (slotKey && V5_EXTRA_KEYS.has(slotKey)) return tier >= 2 ? 4 : 1;
      const mode = currentUniverse().tileAssetMode;
      if (mode === "v5") return tier === 1 ? 1 : tier === 2 ? 2 : tier === 3 ? 4 : 8;
      return tier >= 2 ? 4 : 1;
    }
    function getTileUrlForTier(slotKey, tier) {
      if (!hasCardSpriteAssets(slotKey) || tier < 1 || tier > 4) return null;
      const pfx = assetPrefix();
      if (V5_EXTRA_KEYS.has(slotKey)) return `${pfx}assets/evo/${activeUniverseId}/base/t${tier >= 2 ? 2 : 1}/${slotKey}.webp`;
      const mode = currentUniverse().tileAssetMode;
      if (mode === "v5") return `${pfx}assets/v5/t${tier}/${slotKey}.webp`;
      return `${pfx}assets/evo/${activeUniverseId}/base/t${tier >= 2 ? 2 : 1}/${slotKey}.webp`;
    }
    function getCardUrlForTier(slotKey, tier) {
      if (!hasCardSpriteAssets(slotKey) || tier < 1 || tier > 2) return null;
      const pfx = assetPrefix();
      if (V5_EXTRA_KEYS.has(slotKey)) return `${pfx}assets/evo/${activeUniverseId}/base/${tier === 1 ? "cards_low" : "cards_hd"}/${slotKey}.webp`;
      const mode = currentUniverse().tileAssetMode;
      if (mode === "v5") return `${pfx}assets/v5/${tier === 1 ? "cards_low" : "cards_hd"}/${slotKey}.webp`;
      return `${pfx}assets/evo/${activeUniverseId}/base/${tier === 1 ? "cards_low" : "cards_hd"}/${slotKey}.webp`;
    }
    function getCinemaUrlForTier(cid, tier) {
      if (!V5_CINEMA_IDS.includes(cid) || tier < 1 || tier > 2) return null;
      return `${assetPrefix()}assets/v5/cinematics/${cid}_${tier === 1 ? "low" : "hd"}.webp`;
    }
    function tileAssetUrl(cardOrKey) {
      const k = typeof cardOrKey === "string" ? cardOrKey : cardOrKey?.slotKey;
      const t = Math.min(maxSpriteTier, tileTierReady.get(k) || 0);
      return t >= 1 ? getTileUrlForTier(k, t) : null;
    }
    function cardArtUrl(cardOrKey) {
      const k = typeof cardOrKey === "string" ? cardOrKey : cardOrKey?.slotKey;
      const t = cardTierReady.get(k) || 0;
      return t >= 1 ? getCardUrlForTier(k, t) : null;
    }
    function hexSpriteUrl() { return null; }
    function cardSpriteUrl() { return null; }
    function fxSpriteUrl() { return null; }

    function resolveCardTileVisual(card) {
      if (!hasCardSpriteAssets(card.slotKey)) {
        return { phase: "base", url: null, frames: 1, fallbackUrl: null, fallbackFrames: 1, loading: false, tier: 0 };
      }
      const phase = getCardTilePhase(card);
      const baseTier = Math.min(maxSpriteTier, tileTierReady.get(card.slotKey) || 0);
      const baseUrl = baseTier >= 1 ? getTileUrlForTier(card.slotKey, baseTier) : null;
      const baseFrames = baseTier >= 1 ? getTileFrameCount(baseTier, card.slotKey) : 1;

      if (phase === "base") {
        const targetTier = maxSpriteTier;
        const targetUrl = getTileUrlForTier(card.slotKey, targetTier);
        const loading = baseTier <= 0 && !failedAssetUrls.has(targetUrl);
        return { phase: "base", url: baseUrl, frames: baseFrames, fallbackUrl: null, fallbackFrames: 1, loading, tier: baseTier };
      }

      const evoKey = getCardEvoKey(card);
      const cacheKey = `${phase}:${evoKey}`;
      const maxEvoTier = maxSpriteTier >= 2 ? 2 : 1;
      const readyTier = Math.min(maxEvoTier, evoTileTierReady.get(cacheKey) || 0);
      const readyUrl = readyTier >= 1 ? getEvoTileUrl(phase, evoKey, readyTier) : null;
      const readyFrames = readyTier >= 1 ? getEvoTileFrameCount(readyTier) : 1;
      const desiredUrl = getEvoTileUrl(phase, evoKey, maxEvoTier);
      const loading = readyTier < maxEvoTier && !failedAssetUrls.has(desiredUrl);

      if (readyTier < maxEvoTier && !failedAssetUrls.has(desiredUrl)) {
        enqueueAssetTask("evoTile", cacheKey, 1, 99);
        if (maxEvoTier >= 2) enqueueAssetTask("evoTile", cacheKey, 2, 95);
      }

      if (readyUrl) {
        return { phase, url: readyUrl, frames: readyFrames, fallbackUrl: baseUrl, fallbackFrames: baseFrames, loading: false, tier: readyTier + 10 };
      }
      // If phase is evo and trans is still ready, keep trans as interim fallback while evo loads
      let fallbackUrl = baseUrl;
      let fallbackFrames = baseFrames;
      if (phase === "evo") {
        const trKey = `trans:${evoKey}`;
        const trTier = Math.min(maxEvoTier, evoTileTierReady.get(trKey) || 0);
        if (trTier >= 1) {
          fallbackUrl = getEvoTileUrl("trans", evoKey, trTier);
          fallbackFrames = getEvoTileFrameCount(trTier);
        }
      }
      return { phase, url: desiredUrl, frames: getEvoTileFrameCount(maxEvoTier), fallbackUrl, fallbackFrames, loading, tier: 0 };
    }

    function resolveCardArtVisual(card) {
      if (!hasCardSpriteAssets(card.slotKey)) {
        return { phase: "base", url: null, fallbackUrl: null, loading: false, tier: 0 };
      }
      const phase = getCardArtPhase(card);
      const baseTier = cardTierReady.get(card.slotKey) || 0;
      const baseUrl = baseTier >= 1 ? getCardUrlForTier(card.slotKey, baseTier) : null;

      if (phase === "base") {
        const targetUrl = getCardUrlForTier(card.slotKey, 2);
        const loading = baseTier < 2 && !failedAssetUrls.has(targetUrl);
        return { phase: "base", url: baseUrl, fallbackUrl: null, loading, tier: baseTier };
      }

      const evoKey = getCardEvoKey(card);
      const cacheKey = `${phase}:${evoKey}`;
      const readyTier = evoCardTierReady.get(cacheKey) || 0;
      const readyUrl = readyTier >= 1 ? getEvoCardUrl(phase, evoKey, readyTier) : null;
      const hdUrl = getEvoCardUrl(phase, evoKey, 2);
      const loading = readyTier < 2 && !failedAssetUrls.has(hdUrl);

      if (readyTier < 2 && !failedAssetUrls.has(hdUrl)) {
        enqueueAssetTask("evoCard", cacheKey, 1, 98);
        enqueueAssetTask("evoCard", cacheKey, 2, 92);
      }

      let fallbackUrl = baseUrl;
      if (!readyUrl && phase === "evo") {
        const trKey = `trans:${evoKey}`;
        const trTier = evoCardTierReady.get(trKey) || 0;
        if (trTier >= 1) fallbackUrl = getEvoCardUrl("trans", evoKey, trTier);
      }
      return { phase, url: readyUrl, fallbackUrl, loading, tier: readyTier };
    }

    function buildTileMediaHtml(card) {
      if (!hasCardSpriteAssets(card.slotKey)) {
        return `<div class="iso-fallback">${buildXenoIsoTileSvg(card)}</div>`;
      }
      const vis = resolveCardTileVisual(card);
      const spinHtml = vis.loading ? `<span class="tile-loading-badge" aria-hidden="true"><span class="load-spinner"></span></span>` : "";

      // Active reveal crossfade (trans -> evo)
      const rev = evoRevealTileAnims.get(card.id);
      let mainHtml = "";
      if (vis.tier <= 0 && !vis.fallbackUrl) {
        mainHtml = `<div class="iso-fallback">${buildXenoIsoTileSvg(card)}</div>`;
      } else {
        const drawUrl = (vis.tier > 0 && vis.url) ? vis.url : vis.fallbackUrl;
        const drawFrames = (vis.tier > 0 && vis.url) ? vis.frames : vis.fallbackFrames;
        if (!drawUrl) {
          mainHtml = `<div class="iso-fallback">${buildXenoIsoTileSvg(card)}</div>`;
        } else if (drawFrames <= 1) {
          mainHtml = `<img class="iso-sprite is-loaded" src="${drawUrl}" alt="${card.name}" draggable="false" decoding="async" />`;
        } else {
          const animCls = drawFrames === 2 ? "anim-2f" : drawFrames === 4 ? "anim-4f" : "anim-8f";
          mainHtml = `<div class="iso-sprite-loop" role="img" aria-label="${card.name}"><img class="sprite-strip-img ${animCls}" src="${drawUrl}" alt="" draggable="false" decoding="async" /></div>`;
        }
      }

      if (rev && vis.phase === "evo" && vis.tier > 0 && (performance.now() - rev.startMs) < rev.durMs) {
        const ff = rev.fromFrames || 1;
        const prevHtml = ff <= 1
          ? `<img class="iso-sprite is-loaded" src="${rev.fromUrl}" alt="" draggable="false" decoding="async" />`
          : `<div class="iso-sprite-loop"><img class="sprite-strip-img ${ff === 2 ? "anim-2f" : ff === 4 ? "anim-4f" : "anim-8f"}" src="${rev.fromUrl}" alt="" draggable="false" decoding="async" /></div>`;
        return `<div class="iso-tile-reveal-wrap"><div class="iso-sprite-prev">${prevHtml}</div><div class="iso-sprite-next">${mainHtml}</div>${spinHtml}</div>`;
      }
      return `${mainHtml}${spinHtml}`;
    }

    const ISLAND_REAL_ENTER_NMAX = {
      peche: "N2", foret: "N3", carriere: "N2", marche: "N2",
      commerce: "N2", outils: "N3", logement: "N3", temple: "N3"
    };
    let enterSceneCardId = null;
    let enterSceneNodeId = null;
    let enterSceneHudHidden = false;

    function getEnterSceneInfo(card, nodeOverride = null) {
      if (!card) return null;
      const def = DEFS[card.type] || {};
      const nodeId = nodeOverride || card.node || def.start || "N0";
      const nd = def.nodes?.[nodeId] || currentNode(card) || {};
      const pfx = assetPrefix();
      let url = null;
      let isRealPainting = false;
      let isStasis = false;
      let isRadiant = false;
      const lv = nodeLevel(nodeId);

      if (V5_BASE_KEYS.has(card.slotKey)) {
        if (activeUniverseId === "island" && card.slotKey === `${card.type}-1` && nodeId === ISLAND_REAL_ENTER_NMAX[card.type]) {
          url = `${pfx}assets/cards/${card.type}.jpg`;
          isRealPainting = true;
        } else {
          url = `${pfx}assets/enter/${activeUniverseId}/${card.slotKey}__${normalizeNodeSlug(nodeId)}.webp`;
        }
      } else if (card.type.startsWith("cat_")) {
        url = `${pfx}assets/enter/${activeUniverseId}/${card.type}__${normalizeNodeSlug(nodeId)}.webp`;
      } else if (card.type.startsWith("camp_")) {
        url = `${pfx}assets/enter/${activeUniverseId}/${card.type}.webp`;
        isRadiant = lv >= 2;
      } else {
        url = `${pfx}assets/enter/${activeUniverseId}/${card.type}.webp`;
        isStasis = nodeId === "N0";
      }
      return {
        url,
        nodeId,
        title: card.name || def.name || "",
        stageTitle: nd.title || "",
        level: lv,
        isStasis,
        isRadiant,
        isRealPainting
      };
    }

    function getUnlockedEnterNodes(card) {
      const def = DEFS[card.type];
      if (!def?.nodes) return [card.node || "N0"];
      const start = def.start || "N0";
      const curLv = nodeLevel(card.node || start);
      const out = [];
      for (const nid of Object.keys(def.nodes)) {
        const nl = nodeLevel(nid);
        if (nid === card.node || nid === start || nl < curLv) out.push(nid);
      }
      out.sort((a, b) => nodeLevel(a) - nodeLevel(b) || a.localeCompare(b));
      // Deduplicate nodes that resolve to the exact same scene URL
      const seenUrls = new Set();
      const deduped = [];
      for (const nid of out) {
        const info = getEnterSceneInfo(card, nid);
        const urlKey = info ? `${info.url}|${info.isStasis ? 1 : 0}|${info.isRadiant ? 1 : 0}` : nid;
        if (seenUrls.has(urlKey)) continue;
        seenUrls.add(urlKey);
        deduped.push(nid);
      }
      return deduped.length ? deduped : [card.node || start];
    }

    function renderEnterScene() {
      const modal = document.getElementById("enter-scene-modal");
      if (!modal || !G || !enterSceneCardId) return;
      const card = G.cards.find(c => c.id === enterSceneCardId);
      if (!card) { closeEnterScene(); return; }
      const info = getEnterSceneInfo(card, enterSceneNodeId);
      if (!info) return;
      const stages = getUnlockedEnterNodes(card);
      const fallbackUrl = cardArtUrl(card) || "";
      const imgCls = `enter-scene-img${info.isStasis ? " is-stasis" : ""}${info.isRadiant ? " is-radiant" : ""}`;
      const badgeTxt = info.isStasis ? " · En stase" : info.isRealPainting ? " · Peinture" : "";
      const tabsHtml = stages.length > 1
        ? `<div class="enter-stage-tabs">${stages.map(nid => {
            const act = nid === info.nodeId ? " active" : "";
            return `<button type="button" class="enter-stage-pill${act}" onclick="event.stopPropagation();switchEnterSceneNode('${card.id}','${nid}')">N${nodeLevel(nid)} · ${DEFS[card.type]?.nodes?.[nid]?.code || nid}</button>`;
          }).join("")}</div>`
        : "";
      modal.innerHTML = `<div class="enter-scene-stage" onclick="toggleEnterSceneHud()">
        <img id="enter-scene-img" class="${imgCls}" src="${info.url}" alt="${info.title} — ${info.stageTitle}" draggable="false" decoding="async"
          onload="document.getElementById('enter-loading-pill')?.classList.add('hidden')"
          onerror="const p=document.getElementById('enter-loading-pill');if(p)p.classList.add('hidden');const f='${fallbackUrl}';if(f&&this.dataset.fb!=='1'){this.dataset.fb='1';this.src=f;}" />
        <div id="enter-loading-pill" class="enter-loading-pill"><span class="load-spinner" aria-hidden="true"></span><span>Chargement…</span></div>
        <div id="enter-scene-hud" class="enter-scene-hud${enterSceneHudHidden ? " hud-hidden" : ""}">
          <div class="enter-scene-top">
            <div style="min-width:0;">
              <div class="enter-scene-title">${info.title}</div>
              <div class="enter-scene-sub">N${info.level} · ${info.stageTitle}${badgeTxt}</div>
            </div>
            <button type="button" class="enter-scene-close" onclick="event.stopPropagation();closeEnterScene()" aria-label="Fermer">${uiIcon("close")}</button>
          </div>
          <div class="enter-scene-bot">
            ${tabsHtml}
            <div class="enter-scene-hint">Touchez la scène pour masquer / afficher l’interface</div>
          </div>
        </div>
      </div>`;
    }

    function openEnterScene(cardId, nodeOverride = null) {
      if (!G) return false;
      const card = G.cards.find(c => c.id === cardId);
      if (!card) return false;
      enterSceneCardId = card.id;
      enterSceneNodeId = nodeOverride || card.node || DEFS[card.type]?.start || "N0";
      enterSceneHudHidden = false;
      renderEnterScene();
      const bg = document.getElementById("enter-scene-bg");
      if (bg) bg.classList.remove("hidden");
      return true;
    }

    function switchEnterSceneNode(cardId, nodeId) {
      if (enterSceneCardId !== cardId) return false;
      enterSceneNodeId = nodeId;
      renderEnterScene();
      return true;
    }

    function toggleEnterSceneHud() {
      enterSceneHudHidden = !enterSceneHudHidden;
      const hud = document.getElementById("enter-scene-hud");
      if (hud) hud.classList.toggle("hud-hidden", enterSceneHudHidden);
      return enterSceneHudHidden;
    }

    function closeEnterScene() {
      enterSceneCardId = null;
      enterSceneNodeId = null;
      enterSceneHudHidden = false;
      const bg = document.getElementById("enter-scene-bg");
      if (bg) bg.classList.add("hidden");
      const modal = document.getElementById("enter-scene-modal");
      if (modal) modal.innerHTML = "";
    }

    function buildCardArtInnerHtml(card) {
      if (hasCardSpriteAssets(card.slotKey)) {
        const vis = resolveCardArtVisual(card);
        const loadChip = vis.loading
          ? `<div class="art-loading-chip" aria-hidden="true"><span class="load-spinner"></span><span>${vis.url ? "HD…" : "Chargement…"}</span></div>`
          : "";
        const activeUrl = vis.url || vis.fallbackUrl;
        const rev = evoRevealCardAnims.get(card.id);
        const hasRev = rev && vis.phase === "evo" && vis.url && (performance.now() - rev.startMs) < rev.durMs;

        if (hasRev) {
          return `<img class="card-art-img v5-card-img evo-reveal-out" src="${rev.fromUrl}" alt="" draggable="false" decoding="async" /><img class="card-art-img v5-card-img evo-reveal-in" src="${vis.url}" alt="${card.name}" draggable="false" decoding="async" /><div class="evo-reveal-flash" aria-hidden="true"></div>${loadChip}`;
        }
        if (activeUrl) {
          return `<img class="card-art-img v5-card-img" src="${activeUrl}" alt="${card.name}" draggable="false" decoding="async" />${loadChip}`;
        }
        return `${buildXenoCardSceneSvg(card)}${loadChip}`;
      }
      return buildXenoCardSceneSvg(card);
    }

    function buildCinemaVisualHtml(cin) {
      if (!cin) return "";
      const ct = cinemaTierReady.get(cin.id) || 0;
      if (ct >= 1) {
        const url = getCinemaUrlForTier(cin.id, ct);
        return `<img class="xeno-cinema-img" src="${url}" alt="${cin.title}" draggable="false" decoding="async" />`;
      }
      return cin.svg();
    }

    function syncCinemaLoadingChip(cid) {
      const chip = document.getElementById("xeno-cinema-loading");
      if (!chip) return;
      const ready = (cinemaTierReady.get(cid) || 0) >= 2;
      const hdUrl = getCinemaUrlForTier(cid, 2);
      const failed = hdUrl && failedAssetUrls.has(hdUrl);
      chip.classList.toggle("hidden", ready || failed);
    }

    function upgradeTileDomInPlace(slotKey) {
      if (typeof document === "undefined" || !G?.cards || isUniversePreviewing()) return false;
      if (mapGL && mapGL.active) {
        if (viewType === "map" && G) renderMapWorld();
        return true;
      }
      const card = G.cards.find(c => c.slotKey === slotKey);
      if (!card) return false;
      const el = document.querySelector(`.iso-tile[data-slot-key="${slotKey}"]`);
      if (!el) return false;
      const tier = Math.min(maxSpriteTier, tileTierReady.get(slotKey) || 0);
      if (Number(el.dataset.tier || 0) === tier && tier > 0) return false;
      const motion = el.querySelector(".iso-sprite-motion");
      if (!motion) return false;
      motion.innerHTML = buildTileMediaHtml(card);
      el.dataset.tier = String(tier);
      return true;
    }

    function upgradeCardDrawerInPlace(slotKey) {
      if (!selectedMapCardId || !G?.cards) return false;
      const card = G.cards.find(c => c.id === selectedMapCardId);
      if (!card || card.slotKey !== slotKey) return false;
      const layer = document.querySelector("#map-drawer .card-art-layer");
      if (!layer) return false;
      layer.innerHTML = `${buildCardArtInnerHtml(card)}<div class="card-art-scrim"></div>`;
      return true;
    }

    function upgradeCinemaInPlace(cid) {
      if (cinemaActive && cinemaActive.id === cid) {
        const wrap = document.getElementById("xeno-cinema-svg-wrap");
        if (wrap) wrap.innerHTML = buildCinemaVisualHtml(cinemaActive);
        syncCinemaLoadingChip(cid);
      }
      const codex = document.getElementById("xeno-codex-modal");
      if (codex && !codex.classList.contains("hidden")) {
        const cardEl = document.querySelector(`.xeno-codex-card[data-cid="${cid}"] .xeno-codex-thumb`);
        if (cardEl && typeof XENO_CINEMATICS !== "undefined") {
          const cin = XENO_CINEMATICS.find(x => x.id === cid);
          if (cin) cardEl.innerHTML = buildCinemaVisualHtml(cin);
        }
      }
    }

    function getStreamStats() {
      const target = maxSpriteTier;
      let done = 0;
      let minTier = target;
      const total = V5_BASE_KEYS.size;
      for (const k of V5_BASE_KEYS) {
        const r = Math.min(target, tileTierReady.get(k) || 0);
        if (r >= target) done++;
        if (r < minTier) minTier = r;
      }
      return { done, total, target, minTier };
    }

    function updateStreamHud(forceShow = false, labelOverride = "") {
      const s = getStreamStats();
      const meta = document.getElementById("settings-stream-meta");
      if (meta) {
        const glSuffix = (mapGL && mapGL.active) ? " · WebGL2" : "";
        meta.textContent = (s.done >= s.total
          ? `Prêt · ${s.total}/${s.total} tuiles (${TIER_LABELS[s.target]})`
          : `Chargement ${TIER_LABELS[s.target]} · ${s.done}/${s.total}`) + glSuffix;
      }
      const pill = document.getElementById("v5-stream-pill");
      if (!pill) return;
      clearTimeout(streamPillTimer);
      const isLoading = streamActiveCount > 0 || streamQueue.length > 0;
      if (!isLoading && s.done >= s.total) {
        lastStreamLabel = "";
        pill.className = "v5-stream-pill done";
        pill.innerHTML = `<span class="v5-stream-dot"></span><span>${TIER_LABELS[s.target]} prêt ✓</span>`;
        streamPillTimer = setTimeout(() => {
          pill.classList.add("hidden");
        }, 900);
        return;
      }
      if (forceShow || isLoading) {
        const txt = labelOverride || lastStreamLabel || (s.done < s.total ? `Chargement · ${s.done}/${s.total} (${TIER_LABELS[s.target]})` : `Chargement visuel…`);
        if (labelOverride) lastStreamLabel = labelOverride;
        else if (!isLoading) lastStreamLabel = "";
        pill.className = "v5-stream-pill";
        pill.innerHTML = `<span class="load-spinner" aria-hidden="true"></span><span>${txt}</span>`;
      }
    }

    function upgradeEvoTilesInPlace(cacheKey) {
      if (typeof document === "undefined" || !G?.cards) return false;
      if (mapGL && mapGL.active) {
        if (viewType === "map" && G) renderMapWorld();
        return true;
      }
      let updated = false;
      for (const card of G.cards) {
        if (!hasEvoAssets(card)) continue;
        const ph = getCardTilePhase(card);
        if (`${ph}:${getCardEvoKey(card)}` !== cacheKey) continue;
        const el = document.querySelector(`.iso-tile[data-slot-key="${card.slotKey}"]`);
        const motion = el?.querySelector(".iso-sprite-motion");
        if (!motion) continue;
        motion.innerHTML = buildTileMediaHtml(card);
        updated = true;
      }
      return updated;
    }

    function upgradeEvoCardDrawerInPlace(cacheKey) {
      if (!selectedMapCardId || !G?.cards) return false;
      const card = G.cards.find(c => c.id === selectedMapCardId);
      if (!card || !hasEvoAssets(card)) return false;
      const ph = getCardArtPhase(card);
      if (`${ph}:${getCardEvoKey(card)}` !== cacheKey) return false;
      const layer = document.querySelector("#map-drawer .card-art-layer");
      if (!layer) return false;
      layer.innerHTML = `${buildCardArtInnerHtml(card)}<div class="card-art-scrim"></div>`;
      return true;
    }

    function enqueueAssetTask(kind, key, tier, priority) {
      if (kind === "tile" && (tier > maxSpriteTier || (tileTierReady.get(key) || 0) >= tier)) return;
      if (kind === "card" && (cardTierReady.get(key) || 0) >= tier) return;
      if (kind === "evoTile" && (evoTileTierReady.get(key) || 0) >= tier) return;
      if (kind === "evoCard" && (evoCardTierReady.get(key) || 0) >= tier) return;
      if (kind === "ambient" && ambientReady.get(key)) return;
      if (kind === "cinema" && (cinemaTierReady.get(key) || 0) >= tier) return;
      const taskId = `${kind}:${key}:${tier}`;
      if (streamQueuedKeys.has(taskId)) {
        // Bump priority if higher
        const ex = streamQueue.find(t => t.id === taskId);
        if (ex && priority > ex.priority) {
          ex.priority = priority;
          streamQueue.sort((a, b) => b.priority - a.priority);
        }
        return;
      }
      streamQueuedKeys.add(taskId);
      streamQueue.push({ id: taskId, kind, key, tier, priority });
      streamQueue.sort((a, b) => b.priority - a.priority);
      pumpAssetStream();
    }

    function resolveTaskUrl(task) {
      if (task.kind === "tile") return getTileUrlForTier(task.key, task.tier);
      if (task.kind === "card") return getCardUrlForTier(task.key, task.tier);
      if (task.kind === "evoTile") {
        const idx = task.key.indexOf(":");
        return idx > 0 ? getEvoTileUrl(task.key.slice(0, idx), task.key.slice(idx + 1), task.tier) : null;
      }
      if (task.kind === "evoCard") {
        const idx = task.key.indexOf(":");
        return idx > 0 ? getEvoCardUrl(task.key.slice(0, idx), task.key.slice(idx + 1), task.tier) : null;
      }
      if (task.kind === "ambient") return task.key;
      return getCinemaUrlForTier(task.key, task.tier);
    }

    function applyCompletedAssetTask(task, url) {
      loadedSpriteUrls.add(url);
      if (task.kind === "tile") {
        if (task.tier > (tileTierReady.get(task.key) || 0)) {
          tileTierReady.set(task.key, task.tier);
          upgradeTileDomInPlace(task.key);
        }
      } else if (task.kind === "card") {
        if (task.tier > (cardTierReady.get(task.key) || 0)) {
          cardTierReady.set(task.key, task.tier);
          upgradeCardDrawerInPlace(task.key);
        }
      } else if (task.kind === "evoTile") {
        if (task.tier > (evoTileTierReady.get(task.key) || 0)) {
          evoTileTierReady.set(task.key, task.tier);
          upgradeEvoTilesInPlace(task.key);
        }
      } else if (task.kind === "evoCard") {
        if (task.tier > (evoCardTierReady.get(task.key) || 0)) {
          evoCardTierReady.set(task.key, task.tier);
          upgradeEvoCardDrawerInPlace(task.key);
        }
      } else if (task.kind === "ambient") {
        ambientReady.set(task.key, true);
      } else if (task.kind === "cinema") {
        if (task.tier > (cinemaTierReady.get(task.key) || 0)) {
          cinemaTierReady.set(task.key, task.tier);
          upgradeCinemaInPlace(task.key);
        }
      }
      updateStreamHud(false);
    }

    function pumpAssetStream() {
      if (typeof Image === "undefined") return;
      while (streamActiveCount < WAVE_CONCURRENCY && streamQueue.length > 0) {
        const task = streamQueue.shift();
        const url = resolveTaskUrl(task);
        if (!url || failedAssetUrls.has(url)) {
          streamQueuedKeys.delete(task.id);
          continue;
        }
        if (loadedSpriteUrls.has(url)) {
          streamQueuedKeys.delete(task.id);
          applyCompletedAssetTask(task, url);
          continue;
        }
        streamActiveCount++;
        const myGen = streamGen;
        const im = new Image();
        const complete = (ok) => {
          streamActiveCount = Math.max(0, streamActiveCount - 1);
          if (myGen !== streamGen) {
            pumpAssetStream();
            return;
          }
          streamQueuedKeys.delete(task.id);
          if (ok) {
            applyCompletedAssetTask(task, url);
          } else {
            failedAssetUrls.add(url);
            updateStreamHud(false);
          }
          pumpAssetStream();
        };
        im.onload = () => {
          if (typeof im.decode === "function") im.decode().then(() => complete(true), () => complete(true));
          else complete(true);
        };
        im.onerror = () => complete(false);
        im.src = url;
      }
      updateStreamHud(false);
    }

    function prioritizeEvoAssets(card, includeTrans = true) {
      if (!hasEvoAssets(card)) return;
      const evoKey = getCardEvoKey(card);
      const maxEvoTier = maxSpriteTier >= 2 ? 2 : 1;
      let queuedAny = false;
      if (includeTrans) {
        const trKey = `trans:${evoKey}`;
        if ((evoTileTierReady.get(trKey) || 0) < maxEvoTier) {
          enqueueAssetTask("evoTile", trKey, 1, 100);
          if (maxEvoTier >= 2) enqueueAssetTask("evoTile", trKey, 2, 96);
          queuedAny = true;
        }
        if ((evoCardTierReady.get(trKey) || 0) < 2) {
          enqueueAssetTask("evoCard", trKey, 1, 95);
          enqueueAssetTask("evoCard", trKey, 2, 88);
          queuedAny = true;
        }
      }
      const evKey = `evo:${evoKey}`;
      if ((evoTileTierReady.get(evKey) || 0) < maxEvoTier) {
        enqueueAssetTask("evoTile", evKey, 1, includeTrans ? 82 : 100);
        if (maxEvoTier >= 2) enqueueAssetTask("evoTile", evKey, 2, includeTrans ? 74 : 96);
        queuedAny = true;
      }
      if ((evoCardTierReady.get(evKey) || 0) < 2) {
        enqueueAssetTask("evoCard", evKey, 1, includeTrans ? 72 : 95);
        enqueueAssetTask("evoCard", evKey, 2, includeTrans ? 64 : 90);
        queuedAny = true;
      }
      if (queuedAny) {
        updateStreamHud(true, "Chargement évolution…");
      }
    }

    function revealCardEvolutionIfReady(card, target = "tile") {
      if (!hasEvoAssets(card) || !G || !(card.evoTransRound > 0 && G.r > card.evoTransRound)) return false;
      const evoKey = getCardEvoKey(card);
      const maxEvoTier = maxSpriteTier >= 2 ? 2 : 1;
      if (target === "tile" && card.evoTilePending) {
        const trKey = `trans:${evoKey}`;
        const trTier = Math.min(maxEvoTier, evoTileTierReady.get(trKey) || 0);
        const fromUrl = trTier >= 1 ? getEvoTileUrl("trans", evoKey, trTier) : getEvoTileUrl("trans", evoKey, maxEvoTier);
        const fromFrames = trTier >= 1 ? getEvoTileFrameCount(trTier) : getEvoTileFrameCount(maxEvoTier);
        card.evoTilePending = false;
        if (!card.evoCardPending) card.evoTransRound = 0;
        prioritizeEvoAssets(card, false);
        if (fromUrl) {
          evoRevealTileAnims.set(card.id, {
            fromUrl,
            fromFrames,
            startMs: typeof performance !== "undefined" ? performance.now() : Date.now(),
            durMs: 950
          });
        }
        return true;
      }
      if (target === "card" && card.evoCardPending) {
        const trKey = `trans:${evoKey}`;
        const trTier = evoCardTierReady.get(trKey) || 0;
        const fromUrl = trTier >= 1 ? getEvoCardUrl("trans", evoKey, trTier) : getEvoCardUrl("trans", evoKey, 2);
        card.evoCardPending = false;
        if (!card.evoTilePending) card.evoTransRound = 0;
        prioritizeEvoAssets(card, false);
        if (fromUrl) {
          evoRevealCardAnims.set(card.id, {
            fromUrl,
            startMs: typeof performance !== "undefined" ? performance.now() : Date.now(),
            durMs: 900
          });
        }
        return true;
      }
      return false;
    }

    function settleCardEvolutionIfPastRound(card) {
      if (card && G && card.evoTransRound > 0 && G.r > card.evoTransRound) {
        card.evoTilePending = false;
        card.evoCardPending = false;
        card.evoTransRound = 0;
        return true;
      }
      return false;
    }

    function prioritizeCardStream(card) {
      if (!card || !hasCardSpriteAssets(card.slotKey)) return;
      const k = card.slotKey;
      const isExtra = V5_EXTRA_KEYS.has(k);
      const targetTileTier = isExtra ? Math.min(2, maxSpriteTier) : maxSpriteTier;
      const needCard = (cardTierReady.get(k) || 0) < 2;
      const needTile = (tileTierReady.get(k) || 0) < targetTileTier;
      enqueueAssetTask("card", k, 1, 98);
      enqueueAssetTask("card", k, 2, 92);
      for (let t = 1; t <= targetTileTier; t++) {
        enqueueAssetTask("tile", k, t, 96 - t * 2);
      }
      if (hasEvoAssets(card)) {
        prioritizeEvoAssets(card, getCardTilePhase(card) === "trans" || getCardArtPhase(card) === "trans");
      }
      if (needCard || needTile) {
        updateStreamHud(true, "Chargement visuel…");
      }
    }

    function ensureCardMedia(card, includeCardArt = true) {
      if (!card || !hasCardSpriteAssets(card.slotKey)) return;
      if (includeCardArt) {
        enqueueAssetTask("card", card.slotKey, 1, 94);
        enqueueAssetTask("card", card.slotKey, 2, 82);
      }
      for (let t = 1; t <= Math.min(2, maxSpriteTier); t++) {
        enqueueAssetTask("tile", card.slotKey, t, 90 - t);
      }
    }

    function scheduleProgressiveStream() {
      const tops = (G && G.queue) ? getTopCards().map(c => c.slotKey).filter(k => hasCardSpriteAssets(k)) : [];
      const disc = (G && G.cards) ? G.cards.filter(c => hasCardSpriteAssets(c.slotKey) && isCardDiscovered(c)).map(c => c.slotKey) : [];
      const activeExtras = (G && G.cards) ? G.cards.filter(c => V5_EXTRA_KEYS.has(c.slotKey)).map(c => c.slotKey) : [];
      const all = [...new Set([...V5_BASE_KEYS, ...activeExtras])];

      // Wave 1: Top #1/#2 -> t1 (1f 160px) + cards_low
      tops.forEach(k => {
        enqueueAssetTask("tile", k, 1, 100);
        enqueueAssetTask("card", k, 1, 96);
      });
      // Wave 2: Discovered -> t1, Top #1/#2 -> t2 (2f 256px)
      disc.forEach(k => enqueueAssetTask("tile", k, 1, 88));
      tops.forEach(k => enqueueAssetTask("tile", k, 2, 76));
      // Wave 3: Discovered -> t2, Rest -> t1, Top -> t3 (4f 384px) & cards_hd
      disc.forEach(k => enqueueAssetTask("tile", k, 2, 66));
      all.forEach(k => enqueueAssetTask("tile", k, 1, 58));
      tops.forEach(k => {
        enqueueAssetTask("tile", k, 3, 52);
        enqueueAssetTask("card", k, 2, 48);
      });
      // Wave 4: Rest -> t2/t3, All -> t4 (8f 480px HD) + cards_hd + 4 cinematics (low -> hd)
      all.forEach(k => enqueueAssetTask("tile", k, 2, 42));
      all.forEach(k => enqueueAssetTask("tile", k, 3, 34));
      tops.forEach(k => enqueueAssetTask("tile", k, 4, 28));
      all.forEach(k => enqueueAssetTask("tile", k, 4, 22));
      all.forEach(k => enqueueAssetTask("card", k, 1, 20));
      all.forEach(k => enqueueAssetTask("card", k, 2, 16));
      const ambList = getAmbientSpritesForUniverse(activeUniverseId, { w: 776, h: 650 });
      ambList.forEach(a => enqueueAssetTask("ambient", a.url, 1, 30));
      if (currentUniverse()?.hasCinematics) {
        V5_CINEMA_IDS.forEach(cid => {
          enqueueAssetTask("cinema", cid, 1, 14);
          enqueueAssetTask("cinema", cid, 2, 10);
        });
      }
      if (G?.cards) {
        for (const c of G.cards) {
          if (hasEvoAssets(c)) prioritizeEvoAssets(c, getCardTilePhase(c) === "trans" || getCardArtPhase(c) === "trans");
        }
      }
      updateStreamHud(true);
    }

    function preloadLagoonSprites() {
      scheduleProgressiveStream();
    }

    function isMobileDevice() {
      try {
        return window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 760;
      } catch {
        return false;
      }
    }

    function applySpriteQuality(tier, persist = true) {
      const next = Math.max(1, Math.min(4, Number(tier) || 2));
      maxSpriteTier = next;
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.toggle("mobile-eco-anim", isMobileDevice() && next <= 3);
      }
      if (persist) {
        try { localStorage.setItem(SPRITE_QUALITY_KEY, String(next)); } catch {}
      }
      for (let i = 1; i <= 4; i++) {
        const btn = document.getElementById(`sq-${i}`);
        if (btn) btn.classList.toggle("active", i === next);
      }
      for (const k of V5_BASE_KEYS) upgradeTileDomInPlace(k);
      if (G?.cards) {
        for (const c of G.cards) {
          if (V5_EXTRA_KEYS.has(c.slotKey)) upgradeTileDomInPlace(c.slotKey);
        }
      }
      scheduleProgressiveStream();
      updateStreamHud(true);
      if (typeof renderSettingsOfflineMeta === "function") renderSettingsOfflineMeta();
    }

    function initSpriteQuality() {
      // Adaptive default: tier 2 (Léger 2f) on mobile for smooth 60fps scroll/zoom, tier 4 on desktop
      let saved = isMobileDevice() ? 2 : 4;
      try {
        const raw = Number(localStorage.getItem(SPRITE_QUALITY_KEY));
        if (raw >= 1 && raw <= 4) saved = raw;
      } catch {}
      applySpriteQuality(saved, false);
    }

    // ==================== OFFLINE CACHE & FULL DOWNLOAD ====================
    const OFFLINE_SHELL_CACHE = "sssa-shell-v2";
    const OFFLINE_ASSET_CACHE = "sssa-assets-v2";
    const OFFLINE_CORE_PATHS = [
      "./",
      "index.html",
      "manifest.json",
      "css/app.css",
      "css/coop.css",
      "js/firebase-config.js",
      "js/coop-rtc.js",
      "js/universes.js",
      "js/map-gl.js",
      "js/app.js",
      "js/cinematics.js",
      "js/coop-ui.js",
      "js/boot.js",
      "versions.js",
      "assets/icon.svg",
      "assets/apple-touch-icon.png",
      "assets/icon-192.png",
      "assets/icon-512.png"
    ];
    const offlineDlState = {
      active: false,
      scope: null,
      done: 0,
      total: 0,
      bytes: 0,
      skipped: 0,
      failed: 0,
      cancelled: false,
      abortCtrl: null
    };

    function hasOfflineCacheApi() {
      return typeof caches !== "undefined" && typeof window !== "undefined" && Boolean(window.isSecureContext);
    }

    function registerOfflineServiceWorker() {
      if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
      if (typeof window === "undefined" || !window.isSecureContext) return;
      if (typeof location !== "undefined" && location.pathname.includes("/archive/")) return;
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
        .then((reg) => { if (reg && typeof reg.update === "function") reg.update().catch(() => {}); })
        .catch(() => {});
    }

    function collectUniverseAssetEntries(uid, tierCap = 4) {
      const u = window.SSSA_UNIVERSES?.[uid];
      if (!u) return [];
      const pfx = assetPrefix();
      const cap = Math.max(1, Math.min(4, Number(tierCap) || 4));
      const mode = u.tileAssetMode;
      const entries = [];
      const seenAbs = new Set();

      const add = (rel, kind, key, tier) => {
        if (!rel) return;
        let absUrl = rel;
        try { absUrl = new URL(rel, location.href).href; } catch {}
        if (seenAbs.has(absUrl)) return;
        seenAbs.add(absUrl);
        entries.push({ rel, absUrl, kind, key, tier, uid });
      };

      const baseTypesSeen = new Set();
      for (const [type, count] of (u.DECK_SPEC || [])) {
        baseTypesSeen.add(type);
        for (let i = 1; i <= count; i++) {
          const slotKey = `${type}-${i}`;
          for (let t = 1; t <= cap; t++) {
            let url = null;
            if (mode === "v5") url = `${pfx}assets/v5/t${t}/${slotKey}.webp`;
            else if (uid === "island" || uid === "park") {
              if (t <= 2) url = `${pfx}assets/evo/${uid}/base/t${t}/${slotKey}.webp`;
            } else if (mode === "v4") {
              if (t === 1) url = `${pfx}assets/v4/t1/${slotKey}.webp`;
              else if (t === 2) url = `${pfx}assets/v4/t2/${slotKey}.webp`;
              else if (t === 3) url = `${pfx}assets/v4/tiles_3d/${slotKey}.webp`;
              else url = `${pfx}assets/v4/sprites/hex_${slotKey}.webp`;
            } else {
              url = t >= 4 ? `${pfx}assets/sprites/hex_${type}.png` : `${pfx}assets/tiles_3d/${type}.png`;
            }
            if (url) add(url, "tile", slotKey, t);
          }
          for (let t = 1; t <= 2; t++) {
            let url = null;
            if (mode === "v5") url = `${pfx}assets/v5/${t === 1 ? "cards_low" : "cards_hd"}/${slotKey}.webp`;
            else if (uid === "island" || uid === "park") {
              url = `${pfx}assets/evo/${uid}/base/${t === 1 ? "cards_low" : "cards_hd"}/${slotKey}.webp`;
            } else if (mode === "v4") url = `${pfx}assets/v4/${t === 1 ? "cards_low" : "cards"}/${slotKey}.webp`;
            else url = `${pfx}assets/cards/${type}.jpg`;
            add(url, "card", slotKey, t);
          }
          // Enter scenes for base cards
          const nodes = Object.keys(u.DEFS?.[type]?.nodes || {});
          for (const nid of nodes) {
            if (uid === "island" && i === 1 && nid === ISLAND_REAL_ENTER_NMAX[type]) {
              add(`${pfx}assets/cards/${type}.jpg`, "enter", `${slotKey}__${nid}`, 1);
            } else {
              add(`${pfx}assets/enter/${uid}/${slotKey}__${normalizeNodeSlug(nid)}.webp`, "enter", `${slotKey}__${nid}`, 1);
            }
          }
        }
      }

      // Extra cards (perso, cat, soutien, camp): base + trans/evo + enter scenes
      for (const [ctype, cdef] of Object.entries(u.EXTRA_DEFS || {})) {
        const startNode = cdef.start || "N0";
        for (let t = 1; t <= Math.min(2, cap); t++) {
          add(`${pfx}assets/evo/${uid}/base/t${t}/${ctype}.webp`, "tile", ctype, t);
        }
        for (let t = 1; t <= 2; t++) {
          add(`${pfx}assets/evo/${uid}/base/${t === 1 ? "cards_low" : "cards_hd"}/${ctype}.webp`, "card", ctype, t);
        }
        for (const nid of Object.keys(cdef.nodes || {})) {
          if (nid === startNode) continue;
          const evoKey = `${ctype}__${normalizeNodeSlug(nid)}`;
          for (const phase of ["trans", "evo"]) {
            const cacheKey = `${phase}:${evoKey}`;
            for (let t = 1; t <= Math.min(2, cap); t++) {
              add(`${pfx}assets/evo/${uid}/${phase}/t${t}/${evoKey}.webp`, "evoTile", cacheKey, t);
            }
            for (let t = 1; t <= 2; t++) {
              add(`${pfx}assets/evo/${uid}/${phase}/${t === 1 ? "cards_low" : "cards_hd"}/${evoKey}.webp`, "evoCard", cacheKey, t);
            }
          }
        }
        if (ctype.startsWith("cat_")) {
          for (const nid of ["N0", "N1", "N2", "N3"]) {
            add(`${pfx}assets/enter/${uid}/${ctype}__${nid}.webp`, "enter", `${ctype}__${nid}`, 1);
          }
        } else {
          add(`${pfx}assets/enter/${uid}/${ctype}.webp`, "enter", ctype, 1);
        }
      }

      const evoMaxT = cap >= 2 ? 2 : 1;
      const evoTargets = VARIANT_EVO_UNIVERSES.has(uid)
        ? (u.DECK_SPEC || []).flatMap(([type, count]) =>
            Array.from({ length: count }, (_, idx) => ({ type, baseKey: `${type}-${idx + 1}` }))
          )
        : Array.from(baseTypesSeen, (type) => ({ type, baseKey: type }));
      for (const { type, baseKey } of evoTargets) {
        const nodes = Object.keys(u.DEFS?.[type]?.nodes || {});
        for (const nodeId of nodes) {
          if (nodeId === "N0") continue;
          const evoKey = `${baseKey}__${normalizeNodeSlug(nodeId)}`;
          for (const phase of ["trans", "evo"]) {
            const cacheKey = `${phase}:${evoKey}`;
            for (let t = 1; t <= evoMaxT; t++) {
              add(`${pfx}assets/evo/${uid}/${phase}/t${t}/${evoKey}.webp`, "evoTile", cacheKey, t);
            }
            for (let t = 1; t <= 2; t++) {
              add(`${pfx}assets/evo/${uid}/${phase}/${t === 1 ? "cards_low" : "cards_hd"}/${evoKey}.webp`, "evoCard", cacheKey, t);
            }
          }
        }
      }

      add(`${pfx}assets/ui/loupe_${uid}.webp`, "ui", `loupe_${uid}`, 1);
      const ambList = getAmbientSpritesForUniverse(uid, { w: 776, h: 650 });
      for (const a of ambList) add(a.url, "ambient", a.url, 1);

      if (u.hasCinematics) {
        for (const cid of V5_CINEMA_IDS) {
          add(`${pfx}assets/v5/cinematics/${cid}_low.webp`, "cinema", cid, 1);
          add(`${pfx}assets/v5/cinematics/${cid}_hd.webp`, "cinema", cid, 2);
        }
      }
      return entries;
    }

    function collectOfflineEntries(scope) {
      const ids = scope === "all" ? ["island", "park", "xeno"] : [activeUniverseId];
      const tierCap = scope === "all" ? 4 : maxSpriteTier;
      const out = [];
      const seenAbs = new Set();
      for (const uid of ids) {
        for (const e of collectUniverseAssetEntries(uid, tierCap)) {
          if (seenAbs.has(e.absUrl)) continue;
          seenAbs.add(e.absUrl);
          out.push(e);
        }
      }
      return out;
    }

    function syncDownloadedEntryToRuntime(entry) {
      if (!entry) return;
      loadedSpriteUrls.add(entry.rel);
      failedAssetUrls.delete(entry.rel);
      if (entry.uid !== activeUniverseId) return;
      if (entry.kind === "tile") {
        if (entry.tier > (tileTierReady.get(entry.key) || 0)) tileTierReady.set(entry.key, entry.tier);
      } else if (entry.kind === "card") {
        if (entry.tier > (cardTierReady.get(entry.key) || 0)) cardTierReady.set(entry.key, entry.tier);
      } else if (entry.kind === "evoTile") {
        if (entry.tier > (evoTileTierReady.get(entry.key) || 0)) evoTileTierReady.set(entry.key, entry.tier);
      } else if (entry.kind === "evoCard") {
        if (entry.tier > (evoCardTierReady.get(entry.key) || 0)) evoCardTierReady.set(entry.key, entry.tier);
      } else if (entry.kind === "ambient") {
        ambientReady.set(entry.key, true);
      } else if (entry.kind === "cinema") {
        if (entry.tier > (cinemaTierReady.get(entry.key) || 0)) cinemaTierReady.set(entry.key, entry.tier);
      }
    }

    function formatMo(bytes) {
      return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 1 : 2)} Mo`;
    }

    function updateOfflineProgressUi() {
      const progEl = document.getElementById("offline-dl-progress");
      const barEl = document.getElementById("offline-dl-bar");
      const countEl = document.getElementById("offline-dl-count");
      const bytesEl = document.getElementById("offline-dl-bytes");
      const metaEl = document.getElementById("settings-offline-meta");
      const badgeEl = document.getElementById("settings-offline-badge");
      const btnUni = document.getElementById("b-offline-uni");
      const btnAll = document.getElementById("b-offline-all");
      if (!offlineDlState.active) return;
      const pct = offlineDlState.total > 0 ? Math.min(100, Math.round((offlineDlState.done / offlineDlState.total) * 100)) : 0;
      if (progEl) progEl.classList.remove("hidden");
      if (barEl) barEl.style.width = `${pct}%`;
      if (countEl) countEl.textContent = `${offlineDlState.done}/${offlineDlState.total}`;
      if (bytesEl) bytesEl.textContent = formatMo(offlineDlState.bytes);
      if (badgeEl) {
        badgeEl.className = "badge accent";
        badgeEl.textContent = `${pct}%`;
      }
      if (metaEl) {
        const lbl = offlineDlState.scope === "all" ? "3 univers" : (currentUniverse()?.label || currentUniverse()?.shortLabel || activeUniverseId);
        metaEl.textContent = `Téléchargement (${lbl})…`;
      }
      if (btnUni) {
        btnUni.textContent = offlineDlState.scope === "current" ? "Annuler" : "Cet univers";
        btnUni.disabled = offlineDlState.scope === "all";
      }
      if (btnAll) {
        btnAll.textContent = offlineDlState.scope === "all" ? "Annuler" : "Tout (3 univers)";
        btnAll.disabled = offlineDlState.scope === "current";
      }
    }

    async function renderSettingsOfflineMeta() {
      const metaEl = document.getElementById("settings-offline-meta");
      const badgeEl = document.getElementById("settings-offline-badge");
      const progEl = document.getElementById("offline-dl-progress");
      const btnUni = document.getElementById("b-offline-uni");
      const btnAll = document.getElementById("b-offline-all");
      const btnClear = document.getElementById("b-offline-clear");
      if (!metaEl || !badgeEl) return;
      if (btnClear && !btnClear.innerHTML.trim()) btnClear.innerHTML = uiIcon("trash", "ico-sm");

      if (offlineDlState.active) {
        updateOfflineProgressUi();
        return;
      }

      if (progEl) progEl.classList.add("hidden");
      if (btnUni) {
        btnUni.textContent = `Cet univers (${TIER_LABELS[maxSpriteTier]})`;
        btnUni.disabled = false;
      }
      if (btnAll) {
        btnAll.textContent = "Tout (3 univers)";
        btnAll.disabled = false;
      }

      const curEntries = collectOfflineEntries("current");
      const allEntries = collectOfflineEntries("all");
      const cacheApi = hasOfflineCacheApi();
      let cachedSet = new Set();

      if (cacheApi) {
        try {
          const cache = await caches.open(OFFLINE_ASSET_CACHE);
          const keys = await cache.keys();
          for (const req of keys) cachedSet.add(req.url);
        } catch {}
      } else {
        for (const rel of loadedSpriteUrls) {
          try { cachedSet.add(new URL(rel, location.href).href); } catch { cachedSet.add(rel); }
        }
      }

      if (offlineDlState.active) return;
      const curHit = curEntries.filter(e => cachedSet.has(e.absUrl)).length;
      const allHit = allEntries.filter(e => cachedSet.has(e.absUrl)).length;
      const uName = currentUniverse()?.label || currentUniverse()?.shortLabel || activeUniverseId;

      if (curEntries.length > 0 && curHit === curEntries.length) {
        badgeEl.className = "badge ok";
        badgeEl.textContent = "Prêt ✓";
        if (allEntries.length > 0 && allHit === allEntries.length) {
          metaEl.textContent = cacheApi
            ? `${uName} · Tous les univers prêts (${allHit}/${allEntries.length})`
            : `${uName} · Tout chargé pour cette session`;
        } else {
          metaEl.textContent = cacheApi
            ? `${uName} · ${curHit}/${curEntries.length} en cache · Hors-ligne prêt`
            : `${uName} · ${curHit}/${curEntries.length} en session (HTTPS requis pour hors-ligne)`;
        }
      } else {
        badgeEl.className = "badge";
        badgeEl.textContent = `${curHit}/${curEntries.length}`;
        metaEl.textContent = cacheApi
          ? `${uName} · ${curHit}/${curEntries.length} en cache · Wi-Fi recommandé`
          : `${uName} · ${curHit}/${curEntries.length} · Session uniquement (HTTPS requis pour hors-ligne)`;
      }

      if (btnClear) btnClear.classList.toggle("hidden", cachedSet.size === 0);
    }

    async function toggleOfflineDownload(scope) {
      if (offlineDlState.active) {
        offlineDlState.cancelled = true;
        try { offlineDlState.abortCtrl?.abort(); } catch {}
        return;
      }

      const entries = collectOfflineEntries(scope);
      if (!entries.length) return;

      offlineDlState.active = true;
      offlineDlState.scope = scope;
      offlineDlState.done = 0;
      offlineDlState.total = entries.length;
      offlineDlState.bytes = 0;
      offlineDlState.skipped = 0;
      offlineDlState.failed = 0;
      offlineDlState.cancelled = false;
      offlineDlState.abortCtrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const signal = offlineDlState.abortCtrl?.signal;
      updateOfflineProgressUi();

      const cacheApi = hasOfflineCacheApi();
      let assetCache = null;
      if (cacheApi) {
        try {
          const shellCache = await caches.open(OFFLINE_SHELL_CACHE);
          const baseHref = location.href;
          await Promise.allSettled(
            OFFLINE_CORE_PATHS.map(async (rel) => {
              const url = new URL(rel, baseHref).href;
              const existing = await shellCache.match(url);
              if (!existing) {
                const res = await fetch(url, { signal });
                if (res && res.ok) await shellCache.put(url, res);
              }
            })
          );
          assetCache = await caches.open(OFFLINE_ASSET_CACHE);
        } catch {}
      }

      let cursor = 0;
      let lastPaint = 0;
      const CONCURRENCY = 6;

      const worker = async () => {
        while (!offlineDlState.cancelled) {
          const idx = cursor++;
          if (idx >= entries.length) break;
          const entry = entries[idx];
          try {
            if (assetCache) {
              const cached = await assetCache.match(entry.absUrl);
              if (cached) {
                offlineDlState.skipped++;
                offlineDlState.done++;
                syncDownloadedEntryToRuntime(entry);
                const now = Date.now();
                if (now - lastPaint > 100) {
                  lastPaint = now;
                  updateOfflineProgressUi();
                }
                continue;
              }
            }
            const res = await fetch(entry.absUrl, { signal });
            if (res && res.ok) {
              try {
                const blob = await res.clone().blob();
                offlineDlState.bytes += blob.size || 0;
              } catch {}
              if (assetCache) {
                try { await assetCache.put(entry.absUrl, res); } catch {}
              }
              syncDownloadedEntryToRuntime(entry);
            } else {
              offlineDlState.failed++;
            }
          } catch (err) {
            if (offlineDlState.cancelled || err?.name === "AbortError") break;
            offlineDlState.failed++;
          }
          offlineDlState.done++;
          const now = Date.now();
          if (now - lastPaint > 100) {
            lastPaint = now;
            updateOfflineProgressUi();
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => worker()));

      const { cancelled, skipped, failed, bytes, done } = offlineDlState;
      offlineDlState.active = false;
      offlineDlState.scope = null;
      offlineDlState.abortCtrl = null;

      for (const k of V5_BASE_KEYS) upgradeTileDomInPlace(k);
      if (G?.cards) {
        for (const c of G.cards) {
          if (V5_EXTRA_KEYS.has(c.slotKey)) upgradeTileDomInPlace(c.slotKey);
        }
      }
      if (viewType === "map" && G) renderMapWorld();
      updateStreamHud(false);
      await renderSettingsOfflineMeta();

      const fetched = Math.max(0, done - skipped - failed);
      if (cancelled) {
        showLiveBanner(`${uiIcon("warning", "ico-sm")}<span>Téléchargement annulé (${fetched} ajouté(s))</span>`);
      } else if (failed > 0) {
        showLiveBanner(`${uiIcon("warning", "ico-sm")}<span>Cache partiel : ${fetched} téléchargé(s), ${failed} erreur(s) (${formatMo(bytes)})</span>`);
      } else if (fetched === 0 && skipped > 0) {
        showLiveBanner(`${uiIcon("check", "ico-sm")}<span>Déjà complet en cache (${skipped} fichiers)</span>`, "trophy");
      } else {
        showLiveBanner(`${uiIcon("check", "ico-sm")}<span>${fetched} fichiers mis en cache (${formatMo(bytes)})</span>`, "trophy");
      }
    }

    async function clearOfflineCache() {
      if (offlineDlState.active) {
        offlineDlState.cancelled = true;
        try { offlineDlState.abortCtrl?.abort(); } catch {}
      }
      if (typeof caches !== "undefined") {
        try {
          await Promise.all([
            caches.delete(OFFLINE_ASSET_CACHE),
            caches.delete(OFFLINE_SHELL_CACHE)
          ]);
        } catch {}
      }
      failedAssetUrls.clear();
      loadedSpriteUrls.clear();
      await renderSettingsOfflineMeta();
      showLiveBanner(`${uiIcon("trash", "ico-sm")}<span>Cache hors-ligne vidé</span>`);
    }

    function getMapSafeInsets(force = false) {
      if (!force && cachedSafeInsets) return cachedSafeInsets;
      const chrome = document.querySelector(".map-chrome");
      const sheet = document.getElementById("map-choices-bar");
      const top = chrome ? Math.max(120, Math.round(chrome.getBoundingClientRect().height) + 8) : 132;
      const sheetVisible = sheet && !sheet.classList.contains("hidden");
      const bottom = sheetVisible ? Math.max(150, Math.round(sheet.getBoundingClientRect().height) + 14) : 24;
      cachedSafeInsets = { top, bottom };
      return cachedSafeInsets;
    }

    function getViewportSize(force = false) {
      if (!force && cachedViewportSize.vw > 0 && cachedViewportSize.vh > 0) return cachedViewportSize;
      const vw = mapViewport.clientWidth || window.innerWidth;
      const vh = mapViewport.clientHeight || window.innerHeight;
      cachedViewportSize = { vw, vh };
      return cachedViewportSize;
    }

    function getActiveSheetCard() {
      const tops = getTopCards();
      if (activeSheetCardId && G?.cards) {
        const picked = G.cards.find(c => c.id === activeSheetCardId && isCardDiscovered(c));
        if (picked) return picked;
      }
      if (!tops.length) { activeSheetCardId = null; return null; }
      activeSheetCardId = tops[0].id;
      return tops[0];
    }

    function selectSheetCard(cardId, shouldFocus = true, openIfSame = false) {
      const card = G?.cards?.find(c => c.id === cardId && isCardDiscovered(c));
      if (!card) return;
      const cur = getActiveSheetCard();
      if (openIfSame && cur && cur.id === cardId) {
        drawerOpenedAt = performance.now();
        requestAnimationFrame(() => openMapDrawer(cardId));
        return;
      }
      activeSheetCardId = cardId;
      revealCardEvolutionIfReady(card, "tile");
      prioritizeCardStream(card);
      renderMapWorld();
      refreshOrderModalIfOpen();
      if (shouldFocus) {
        const topIdx = getTopCards().findIndex(c => c.id === cardId);
        mapZoomCycleIdx = topIdx;
        focusSingleCard(cardId, true, false);
        updateMapCycleButton();
      }
    }

    function detectMapOrient() {
      const { vw, vh } = getViewportSize(true);
      return vh > vw * 1.05 ? "portrait" : "landscape";
    }

    function getMapLayout() {
      const cards = G ? G.cards : makeDeck();
      const chals = getRevealedCampaignChallenges(G);
      const deckOrder = gameConfig?.deckOrder || "ordered";
      const orderSig = deckOrder === "random" ? cards.map(c => c.slotKey).join(",") : String(cards.length);
      const sig = `${activeUniverseId}|${deckOrder}|${mapOrient}|${orderSig}|${chals.map(m => m.type).join(",")}`;
      if (cachedMapLayout && cachedMapLayoutSig === sig) return cachedMapLayout;
      cachedMapLayout = computeMapLayout(cards, mapOrient, chals, deckOrder, activeUniverseId);
      cachedMapLayoutSig = sig;
      return cachedMapLayout;
    }

    function getQueueInfo(cardId) {
      const roundIdx = G.queue.findIndex(x => x.type === "round");
      const qIdx = G.queue.findIndex(x => x.id === cardId);
      const isPlayed = roundIdx >= 0 && qIdx > roundIdx;
      const isTop1 = qIdx === 0 && !isPlayed && G.queue[0]?.type !== "round";
      const isTop2 = qIdx === 1 && !isPlayed && G.queue[1]?.type !== "round";
      return { qIdx, roundIdx, isPlayed, isTop1, isTop2, isTop: isTop1 || isTop2, rank: qIdx + 1 };
    }

    function getTopCards() {
      if (G.over) return [];
      const limit = topCount();
      const roundIdx = G.queue.findIndex(x => x.type === "round");
      const end = roundIdx >= 0 ? Math.min(limit, roundIdx) : Math.min(limit, G.queue.length);
      return G.queue.slice(0, end).filter(x => x.type !== "round");
    }

    function shortActionText(card, nd) {
      if (nd.action) {
        if (nd.action.oncePerGame && card.dots > 0) return "Utilisée";
        if (nd.action.gainOptions) return nd.action.gainOptions.map(g => `+${fmt(g, "")}`).join("/");
        if (nd.action.costOptions) return `⇄ +${fmt(nd.action.gain, "")}`;
        return `+${fmt(nd.action.gain, "")}`;
      }
      if (nd.next?.length) {
        const e = nd.next[0];
        if (e.condLabel) return e.condLabel;
        if (e.instantGain) {
          const vpVal = DEFS[card.type].nodes[e.to]?.vp || 0;
          const costStr = fmtCost(e.cost);
          const vpStr = vpVal < 0 ? ` (−${Math.abs(vpVal)}★)` : vpVal > 0 ? ` (+${vpVal}★)` : "";
          return `${costStr} → +${fmt(e.instantGain, "")}${vpStr}`;
        }
        return `→ ${fmtCost(e.cost)}`;
      }
      return card.group === "cat" ? "Vaincue ✓" : "Max";
    }

    function syncPathButtons() {}

    function buildHexVectorHighlight(x, y, mode, isUnavail = false) {
      if (mode === "focus-gold" || mode === "focus-cyan") {
        const isGold = mode === "focus-gold";
        const mainCol = isGold ? "#ffd166" : "#7dd3fc";
        const shimmerCol = isGold ? "#fff9db" : "#e0f2fe";
        const fillCol = isGold ? "rgba(255,244,200,0.04)" : "rgba(186,230,253,0.04)";
        const ringOp = isUnavail ? "0.34" : "0.60";
        return `<div class="hex-vec-focus" style="left:${x}px;top:${y}px;">
          <svg viewBox="0 0 512 512" style="width:100%;height:100%;overflow:visible;" aria-hidden="true">
            <ellipse class="hex-vec-halo" cx="256" cy="266" rx="190" ry="112" fill="none" stroke="${mainCol}" stroke-width="24"/>
            <ellipse class="hex-vec-ring" cx="256" cy="266" rx="190" ry="112" fill="${fillCol}" stroke="${mainCol}" stroke-width="9" opacity="${ringOp}"/>
            <ellipse class="hex-vec-shimmer" cx="256" cy="266" rx="190" ry="112" pathLength="1000" fill="none" stroke="${shimmerCol}" stroke-width="5" opacity="${isUnavail ? "0.38" : "0.70"}"/>
          </svg>
        </div>`;
      }
      const ringCol = mode === "top1" ? "#ffe596" : "rgba(230,251,255,0.96)";
      return `<div class="hex-vec-focus" style="left:${x}px;top:${y}px;">
        <svg viewBox="0 0 512 512" style="width:100%;height:100%;overflow:visible;" aria-hidden="true">
          <ellipse cx="256" cy="266" rx="190" ry="112" fill="none" stroke="${ringCol}" stroke-width="8" opacity="${isUnavail ? "0.28" : "0.52"}"/>
        </svg>
      </div>`;
    }

    function buildCampaignChallengeHexSvg(m, ev, dark) {
      const met = !!ev.done;
      const fail = !!ev.failed;
      const def = ev.def || DEFS[m.type];
      const topFill = met ? "#3f2e08" : fail ? "#2c1014" : (dark ? "#1e242c" : "#d9dee3");
      const topStroke = met ? "#fde047" : fail ? "#f87171" : (dark ? "#64748b" : "#94a3b8");
      const leftFill = met ? "#78350f" : fail ? "#450a0a" : (dark ? "#151920" : "#b8c0c8");
      const rightFill = met ? "#92400e" : fail ? "#5c1111" : (dark ? "#0f1217" : "#9ca5af");
      const rawLbl = def?.name || "Défi";
      const shortLbl = escapeHtml(rawLbl);
      const lblFontSize = rawLbl.length > 16 ? 22 : rawLbl.length > 12 ? 26 : 30;
      return `<svg class="xeno-iso-svg" viewBox="0 0 512 512" aria-hidden="true">
        <polygon points="40,316 256,380 256,472 40,408" fill="${leftFill}" stroke="${topStroke}" stroke-width="4" opacity="0.96"/>
        <polygon points="256,380 472,316 472,408 256,472" fill="${rightFill}" stroke="${topStroke}" stroke-width="4" opacity="0.96"/>
        <polygon points="256,124 472,188 472,316 256,380 40,316 40,188" fill="${topFill}" stroke="${topStroke}" stroke-width="8" stroke-linejoin="round"/>
        <polygon points="256,148 440,202 440,302 256,356 72,302 72,202" fill="none" stroke="${topStroke}" stroke-width="3" stroke-dasharray="${met ? "none" : "12 10"}" opacity="0.72"/>
        <text x="256" y="252" text-anchor="middle" font-size="88" dominant-baseline="central">${met ? "🏆" : fail ? "✖" : "🔒"}</text>
        <text x="256" y="328" text-anchor="middle" font-size="${lblFontSize}" font-weight="900" fill="${met ? "#fef08a" : "#e2e8f0"}" font-family="system-ui,sans-serif">${shortLbl}</text>
      </svg>`;
    }

    function openChallengeDrawer(chalType) {
      const m = CAMP_META.find(x => x.type === chalType);
      if (!m || !G) return;
      const campModal = document.getElementById("camp-modal");
      if (campModal && !campModal.classList.contains("hidden")) {
        campModal.classList.add("hidden");
        campModalMode = null;
      }
      const ev = evaluateCampaignChallenge(m, G);
      drawerOpenedAt = performance.now();
      selectedMapCardId = null;
      const drawer = document.getElementById("map-drawer");
      drawer.style.setProperty("--card-accent", ev.done ? "#fbbf24" : ev.failed ? "#f87171" : "#64748b");
      drawer.className = `drawer card-full chal-drawer ${ev.done ? "is-top1" : ""}`;
      const badgeCls = ev.done ? "accent" : ev.failed ? "pause" : "";
      const badgeTxt = ev.done
        ? `${uiIcon("check", "ico-sm")} Objectif atteint`
        : ev.failed
          ? "Impossible"
          : `En cours · ${ev.pct}%`;
      const extraBadges = [
        ev.alreadyUnlocked ? `<span class="badge ok">${uiIcon("check", "ico-sm")} Débloqué</span>` : "",
        ev.inDeck ? `<span class="badge accent">En jeu</span>` : ""
      ].join("");
      const statusHint = ev.done && !ev.alreadyUnlocked
        ? "Validé automatiquement en fin de manche 8 !"
        : ev.alreadyUnlocked
          ? "Relique déjà acquise dans cette sauvegarde."
          : ev.failed
            ? "Condition rompue pour cette partie — réessayez à la prochaine !"
            : "";
      const loreHtml = m.lore
        ? `<div class="chal-lore-box">« ${escapeHtml(m.lore)} »</div>`
        : "";
      const objCls = ev.done ? "done" : ev.failed ? "failed" : "";
      const objTxt = m.objectiveFull || m.unlockDesc || "";
      const rewTxt = m.rewardFull || m.rewardDesc || "";
      const artHtml = `<div class="card-art-layer">
        <div class="card-art-fallback" style="padding-bottom:130px;filter:${ev.done ? "none" : "grayscale(0.85) brightness(0.68)"};">${getIllus(m.type, ev.done ? "N2" : "N0")}</div>
        <div class="card-art-scrim"></div>
      </div>`;
      drawer.innerHTML = `${artHtml}
        <div class="card-overlay">
          <div class="card-ov-head">
            <div style="min-width:0;">
              <div class="card-ov-badges">
                <span class="badge vp">${uiIcon("trophy", "ico-sm")} Défi</span>
                <span class="badge ${badgeCls}">${badgeTxt}</span>
                ${extraBadges}
              </div>
              <div class="card-ov-title">${escapeHtml(ev.def.name)}</div>
              <div class="card-ov-sub">${escapeHtml(m.unlockDesc)}</div>
            </div>
            <button type="button" class="card-ov-close" onclick="closeMapDrawer()" aria-label="Fermer">${uiIcon("close")}</button>
          </div>
          <div class="card-ov-window" aria-hidden="true"></div>
          <div class="card-ov-choices chal-ov-body">
            ${loreHtml}
            <div class="chal-detail-box ${objCls}">
              <div class="chal-sec-head">
                <span class="chal-sec-lbl">${uiIcon("target", "ico-sm")} Objectif</span>
                <span class="badge ${ev.done ? "ok" : ev.failed ? "pause" : ev.close ? "accent" : ""}">${ev.pct}%</span>
              </div>
              <div class="chal-sec-txt">${escapeHtml(objTxt)}</div>
              <div class="chal-bar ${objCls}" aria-hidden="true"><i style="width:${ev.pct}%"></i></div>
              <div class="chal-live-stat">${escapeHtml(ev.detail)}</div>
              ${statusHint ? `<div class="chal-hint ${objCls}">${escapeHtml(statusHint)}</div>` : ""}
            </div>
            ${rewTxt ? `<div class="chal-reward-box">
              <div class="chal-sec-head">
                <span class="chal-sec-lbl">${uiIcon("star", "ico-sm")} Récompense</span>
              </div>
              <div class="chal-sec-txt">${escapeHtml(rewTxt)}</div>
            </div>` : ""}
            <div class="card-ov-foot">
              <button type="button" class="card-foot-btn" onclick="openCampaignModal('live')">${uiIcon("trophy")} Tous les défis</button>
              <button type="button" class="card-foot-btn" onclick="closeMapDrawer()">Fermer</button>
            </div>
          </div>
        </div>`;
      document.getElementById("map-drawer-bg").classList.remove("hidden");
    }

    function hexToRgb01(hex, fallback = [0.52, 0.80, 0.09]) {
      const m = String(hex || "").trim().match(/^#([0-9a-f]{6})$/i);
      if (!m) return fallback;
      const n = parseInt(m[1], 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    function buildMapGLScene(L, visibleCards, activeCard, revealedChals) {
      const isPort = L.hexType === "portrait";
      const dark = isDarkTheme();
      const tints = dark ? (BIOME_TINTS.dark || {}) : (BIOME_TINTS.light || {});
      const coreWorld = L.coreWorld || (
        activeUniverseId === "xeno"
          ? ((CRATER_CORE_POS && CRATER_CORE_POS[L.hexType]) || [L.w / 2, L.h / 2])
          : activeUniverseId === "park"
            ? [L.w / 2, isPort ? 301 : 254.75]
            : [L.w / 2, L.h / 2 + 12]
      );
      const ringRad = L.ringRad || (
        activeUniverseId === "xeno"
          ? [isPort ? 344 : 436, isPort ? 268 : 228]
          : activeUniverseId === "park"
            ? [isPort ? 344 : 434, isPort ? 232 : 200]
            : [isPort ? 338 : 426, isPort ? 228 : 196]
      );

      const ecoAnim = typeof document !== "undefined" && document.body?.classList?.contains("mobile-eco-anim");
      const glTiles = [];
      const glHighlights = [];
      const glBadges = [];

      // Sort card tiles + revealed challenges together by Y so painter order matches DOM fallback
      const drawItems = visibleCards.map((c, idx) => ({ kind: "card", c, idx, y: L.pos[c.slotKey][1] }));
      if (Array.isArray(revealedChals) && revealedChals.length) {
        for (let i = 0; i < revealedChals.length; i++) {
          const m = revealedChals[i];
          const pt = L.pos[`chal_${m.type}`];
          if (pt) drawItems.push({ kind: "challenge", m, idx: i, y: pt[1] });
        }
      }
      drawItems.sort((a, b) => {
        if (Math.abs(a.y - b.y) > 0.5) return a.y - b.y;
        const aBoost = a.kind === "card" ? (activeCard?.id === a.c.id ? 3 : getQueueInfo(a.c.id).isTop1 ? 2 : getQueueInfo(a.c.id).isTop2 ? 1 : 0) : 0;
        const bBoost = b.kind === "card" ? (activeCard?.id === b.c.id ? 3 : getQueueInfo(b.c.id).isTop1 ? 2 : getQueueInfo(b.c.id).isTop2 ? 1 : 0) : 0;
        return aBoost - bBoost;
      });
      const curScore = totalVp();
      for (const item of drawItems) {
        if (item.kind === "challenge") {
          const m = item.m;
          const pt = L.pos[`chal_${m.type}`];
          const [x, y] = pt;
          const ev = evaluateCampaignChallenge(m, G, curScore);
          const stateTag = ev.done ? "met" : ev.failed ? "failed" : "pending";
          glTiles.push({
            kind: "challenge",
            chalType: m.type,
            type: m.type,
            slotKey: `chal_${m.type}`,
            x, y,
            url: null,
            frames: 1,
            loading: false,
            animate: false,
            phaseOffset: 0,
            isFocus: ev.done,
            desat: ev.done ? 0.0 : ev.failed ? 1.0 : 0.75,
            bright: ev.done ? 1.12 : ev.failed ? 0.62 : 0.80,
            contrast: 1.0,
            opacity: ev.done ? 1.0 : ev.failed ? 0.66 : 0.86,
            tintR: 0, tintG: 0, tintB: 0, tintA: 0,
            stateTag,
            icon: ev.done ? "🏆" : ev.failed ? "✖" : "🔒",
            shortLabel: ev.def?.name || "Défi",
            accent: ev.done ? "#fbbf24" : ev.failed ? "#f87171" : "#64748b",
            tint: "#1e242c"
          });
          glBadges.push({
            kind: "chal",
            text: ev.done ? "✓ Atteint" : ev.failed ? "✖ Échoué" : "Défi",
            tone: stateTag,
            x,
            y: y + 64
          });
          if (ev.done) {
            glHighlights.push({ x, y, r: 0.99, g: 0.82, b: 0.30, a: 0.62, sr: 1.0, sg: 0.98, sb: 0.86, shimmer: true, mode: 0 });
          }
          continue;
        }
        const c = item.c;
        const idx = item.idx;
        const [x, y] = L.pos[c.slotKey];
        const qi = getQueueInfo(c.id);
        const pau = c.paused === G.r;
        const usedNow = c.used === G.r;
        const isSheetSel = Boolean(activeCard && activeCard.id === c.id);
        const isUnavail = pau || usedNow;
        const v = nodeVp(c);
        const lv = nodeLevel(c.node);

        const isBase = hasCardSpriteAssets(c.slotKey);
        const vis = isBase ? resolveCardTileVisual(c) : { phase: "base", url: null, frames: 1, fallbackUrl: null, fallbackFrames: 1, loading: false, tier: 0 };
        const url = vis.url;
        const frames = vis.frames || 1;
        const rev = evoRevealTileAnims.get(c.id);
        const hasRev = Boolean(rev && vis.phase === "evo" && vis.tier > 0 && (performance.now() - rev.startMs) < rev.durMs);

        let desat = 0.0, bright = 1.0, contrast = 1.0, opacity = 1.0;
        let tintR = 0.0, tintG = 0.0, tintB = 0.0, tintA = 0.0;
        if (isSheetSel) {
          bright = 1.10; contrast = 1.05; opacity = 1.0;
        } else if (pau || qi.isPlayed) {
          desat = 0.90; bright = 0.44; contrast = 1.08; opacity = 0.90;
        } else if (qi.isTop1 || qi.isTop2) {
          bright = isUnavail ? 0.82 : 1.06; contrast = 1.03; opacity = isUnavail ? 0.90 : 1.0;
        } else {
          desat = activeUniverseId === "park" ? 0.82 : 0.74;
          bright = activeUniverseId === "park" ? 0.50 : 0.58;
          contrast = 1.06;
          opacity = 0.94;
        }

        const shouldAnimate = frames > 1 && (qi.isTop1 || qi.isTop2 || isSheetSel || pau);
        const shortLbl = (CARD_VARIANTS[c.slotKey]?.shortName) || c.name || "";
        const accentHex = getAccent(c.type);
        const safeAccent = accentHex && accentHex.startsWith("#") ? accentHex : "#84cc16";

        glTiles.push({
          kind: "card",
          id: c.id,
          type: c.type,
          slotKey: c.slotKey,
          x,
          y,
          url,
          frames,
          fallbackUrl: vis.fallbackUrl,
          fallbackFrames: vis.fallbackFrames || 1,
          loading: Boolean(vis.loading),
          revealFromUrl: hasRev ? rev.fromUrl : null,
          revealFromFrames: hasRev ? rev.fromFrames : 1,
          revealStartMs: hasRev ? rev.startMs : 0,
          revealDurMs: hasRev ? rev.durMs : 0,
          animate: shouldAnimate,
          phaseOffset: (idx * 0.23) % 1.0,
          isFocus: isSheetSel,
          desat,
          bright,
          contrast,
          opacity,
          tintR,
          tintG,
          tintB,
          tintA,
          icon: c.icon || "",
          shortLabel: shortLbl,
          accent: safeAccent,
          tint: tints[c.type] || tints[c.group] || "#13251d"
        });

        if (pau) {
          glHighlights.push({ x, y, r: 0.52, g: 0.80, b: 0.09, a: 0.58, sr: 0.52, sg: 0.80, sb: 0.09, shimmer: false, mode: 1 });
        }
        if (showHexStatusIcons) {
          if (pau) glBadges.push({ kind: "pin", text: "🔨", tone: "paused", x, y: y + 4 });
          else if (!qi.isTop && qi.isPlayed) glBadges.push({ kind: "done", text: "✓", tone: "done", x, y: y + 4 });
        }
        if (qi.isTop1 || qi.isTop2) {
          const isFocusGold = isSheetSel;
          const col = isFocusGold
            ? [1.0, 0.82, 0.40]
            : qi.isTop1
              ? [1.0, 0.90, 0.59]
              : activeUniverseId === "xeno"
                ? [0.64, 0.90, 0.21]
                : [0.90, 0.98, 1.0];
          const shim = isFocusGold ? [1.0, 0.98, 0.86] : col;
          glHighlights.push({
            x, y,
            r: col[0], g: col[1], b: col[2], a: isUnavail ? 0.32 : (isFocusGold ? 0.62 : 0.56),
            sr: shim[0], sg: shim[1], sb: shim[2],
            shimmer: isFocusGold,
            mode: 0
          });
        } else if (isSheetSel) {
          glHighlights.push({ x, y, r: 0.49, g: 0.83, b: 0.99, a: 0.62, sr: 0.88, sg: 0.95, sb: 1.0, shimmer: true, mode: 0 });
        }

        if (!qi.isTop && !pau && (v > 0 || lv >= 1)) {
          glBadges.push({ kind: "tag", text: v > 0 ? `★${v}` : `N${lv}`, tone: "neutral", x, y: y + 66 });
        }
      }

      let pathSeg = null;
      if (showDeckPath) {
        const roundIdx = G.queue.findIndex(x => x.type === "round");
        const remaining = roundIdx >= 0 ? G.queue.slice(0, roundIdx) : G.queue.filter(x => x.type !== "round");
        if (remaining.length >= 2 && isCardDiscovered(remaining[0]) && isCardDiscovered(remaining[1])) {
          const p1 = L.pos[remaining[0].slotKey];
          const p2 = L.pos[remaining[1].slotKey];
          if (p1 && p2) pathSeg = [p1[0], p1[1], p2[0], p2[1]];
        }
      }

      return {
        universe: activeUniverseId,
        worldW: L.w,
        worldH: L.h,
        coreWorld,
        ringRad,
        coreStage: G.coreStage || 0,
        tiles: glTiles,
        highlights: glHighlights,
        badges: glBadges,
        ambientSprites: getAmbientSpritesForUniverse(activeUniverseId, L),
        pathSeg
      };
    }

    function renderMapWorld() {
      if (isUniversePreviewing()) return;
      mapOrient = detectMapOrient();
      const L = getMapLayout();
      mapWorldEl.style.width = `${L.w}px`;
      mapWorldEl.style.height = `${L.h}px`;

      const dark = isDarkTheme();
      const isPort = L.hexType === "portrait";
      const activeCard = getActiveSheetCard();
      if (activeCard && isCardEvoTileReadyToReveal(activeCard)) {
        revealCardEvolutionIfReady(activeCard, "tile");
      }

      // Sort by Y so tiles in front naturally overlap tiles behind (painter's algorithm)
      const visibleCards = G.cards
        .filter(c => Boolean(L.pos[c.slotKey]) && isCardDiscovered(c))
        .sort((a, b) => L.pos[a.slotKey][1] - L.pos[b.slotKey][1]);

      const gl = ensureMapGL();
      if (gl && gl.active) {
        const revealedChals = getRevealedCampaignChallenges(G);
        gl.syncScene(buildMapGLScene(L, visibleCards, activeCard, revealedChals));
        if (mapWorldEl.innerHTML !== "") mapWorldEl.innerHTML = "";
        if (G.justDiscovered?.size) G.justDiscovered.clear();
        G.justRevealedChallenge = null;
        renderMapBanner();
        renderMapChoicesBar();
        syncPathButtons();
        cachedSafeInsets = null;
        return;
      }

      // Universe-specific ambient map background
      let bgSvg = "";
      if (activeUniverseId === "xeno") {
        const [coreX, coreY] = L.coreWorld || (CRATER_CORE_POS && CRATER_CORE_POS[L.hexType]) || [L.w / 2, L.h / 2];
        const visCoords = visibleCards.map(c => L.pos[c.slotKey]).filter(Boolean);
        const [rx, ry] = L.ringRad || [isPort ? 344 : 436, isPort ? 268 : 228];
        const coreSvg = buildCentralXenoCoreSvg(coreX, coreY, G.coreStage || 0, visCoords, dark);
        bgSvg = `<svg class="map-bg-svg" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true">
          <ellipse cx="${coreX}" cy="${coreY}" rx="${rx + 54}" ry="${ry + 46}" fill="rgba(132,204,22,0.09)"/>
          <ellipse cx="${coreX}" cy="${coreY}" rx="${rx + 26}" ry="${ry + 22}" fill="none" stroke="rgba(163,230,53,0.22)" stroke-width="2" stroke-dasharray="16 12 4 18"/>
          <ellipse cx="${coreX}" cy="${coreY}" rx="${rx + 58}" ry="${ry + 48}" fill="none" stroke="rgba(244,63,94,0.16)" stroke-width="1.5" stroke-dasharray="6 20"/>
          <g fill="rgba(190,242,100,0.82)">
            <circle class="map-star-tw" cx="${isPort ? 48 : 74}" cy="${isPort ? 76 : 62}" r="2.6"/>
            <circle class="map-star-tw b" cx="${L.w - (isPort ? 58 : 82)}" cy="${isPort ? 92 : 70}" r="2.4"/>
            <circle class="map-star-tw" cx="${isPort ? 42 : 84}" cy="${L.h - 70}" r="2.2"/>
            <circle class="map-star-tw b" cx="${L.w - 68}" cy="${L.h - 66}" r="2.8"/>
          </g>
          ${coreSvg}
        </svg>`;
      } else if (activeUniverseId === "park") {
        const [cx, cy] = L.coreWorld || [L.w / 2, isPort ? 301 : 254.75];
        const [rx, ry] = L.ringRad || [isPort ? 344 : 434, isPort ? 232 : 200];
        bgSvg = `<svg class="map-bg-svg" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true">
          <ellipse cx="${cx}" cy="${cy}" rx="${rx + 56}" ry="${ry + 48}" fill="rgba(139,92,246,0.14)"/>
          <ellipse cx="${cx}" cy="${cy}" rx="${rx + 22}" ry="${ry + 20}" fill="rgba(34,211,238,0.10)"/>
          <ellipse cx="${cx}" cy="${cy}" rx="${rx + 36}" ry="${ry + 30}" fill="none" stroke="rgba(165,243,252,0.24)" stroke-width="2" stroke-dasharray="14 12 4 18" stroke-linecap="round"/>
          <ellipse cx="${cx}" cy="${cy}" rx="${rx + 62}" ry="${ry + 50}" fill="none" stroke="rgba(196,181,253,0.16)" stroke-width="1.5" stroke-dasharray="6 20"/>
          <g fill="rgba(91,78,130,0.75)" stroke="rgba(165,243,252,0.35)" stroke-width="1.2">
            <ellipse cx="${cx - rx - 14}" cy="${cy - ry + 26}" rx="12" ry="7" transform="rotate(-18 ${cx - rx - 14} ${cy - ry + 26})"/>
            <ellipse cx="${cx + rx + 18}" cy="${cy - ry + 40}" rx="9" ry="5.5" transform="rotate(22 ${cx + rx + 18} ${cy - ry + 40})"/>
            <ellipse cx="${cx - rx - 6}" cy="${cy + ry - 18}" rx="8" ry="5" transform="rotate(14 ${cx - rx - 6} ${cy + ry - 18})"/>
            <ellipse cx="${cx + rx + 12}" cy="${cy + ry - 26}" rx="11" ry="6.5" transform="rotate(-16 ${cx + rx + 12} ${cy + ry - 26})"/>
          </g>
          <g fill="rgba(255,250,220,0.85)">
            <circle class="map-star-tw" cx="${isPort ? 52 : 76}" cy="${isPort ? 76 : 62}" r="2.8"/>
            <circle class="map-star-tw b" cx="${L.w - (isPort ? 62 : 84)}" cy="${isPort ? 90 : 72}" r="2.4"/>
            <circle class="map-star-tw" cx="${isPort ? 44 : 88}" cy="${L.h - 72}" r="2.2"/>
            <circle class="map-star-tw b" cx="${L.w - 72}" cy="${L.h - 68}" r="2.9"/>
          </g>
        </svg>`;
      } else {
        const [sandCx, sandCy] = L.coreWorld || [L.w / 2, L.h / 2 + 12];
        const [sandRx, sandRy] = L.ringRad || [isPort ? 338 : 426, isPort ? 228 : 196];
        bgSvg = `<svg class="map-bg-svg" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true">
          <ellipse cx="${sandCx}" cy="${sandCy}" rx="${sandRx + 44}" ry="${sandRy + 40}" fill="rgba(56,189,218,0.10)"/>
          <ellipse cx="${sandCx}" cy="${sandCy}" rx="${sandRx + 14}" ry="${sandRy + 12}" fill="rgba(32,126,154,0.14)"/>
          <ellipse cx="${sandCx}" cy="${sandCy}" rx="${sandRx + 24}" ry="${sandRy + 20}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.5" stroke-dasharray="18 14 8 22" stroke-linecap="round"/>
          <g fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="2.8" stroke-linecap="round">
            <path d="M${isPort ? 36 : 42} ${isPort ? 78 : 74} q24 -10 48 0 t48 0"/>
            <path d="M${L.w - 150} ${isPort ? 92 : 76} q24 -10 48 0 t48 0"/>
            <path d="M${isPort ? 26 : 56} ${L.h - 70} q26 -10 52 0 t52 0"/>
            <path d="M${L.w - 160} ${L.h - 62} q24 -10 48 0 t48 0"/>
          </g>
        </svg>`;
      }

      let pathSvg = "";
      if (showDeckPath) {
        const roundIdx = G.queue.findIndex(x => x.type === "round");
        const remaining = roundIdx >= 0 ? G.queue.slice(0, roundIdx) : G.queue.filter(x => x.type !== "round");
        let lines = "";
        for (let i = 0; i < remaining.length - 1; i++) {
          const p1 = L.pos[remaining[i].slotKey];
          const p2 = L.pos[remaining[i + 1].slotKey];
          if (!p1 || !p2) continue;
          if (!isCardDiscovered(remaining[i]) || !isCardDiscovered(remaining[i + 1])) continue;
          if (i === 0) {
            lines += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.88"/>`;
            lines += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="#f7c258" stroke-width="2.5" stroke-dasharray="6 8" stroke-linecap="round" opacity="0.95"/>`;
          }
        }
        pathSvg = `<svg class="map-overlay-svg" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true">${lines}</svg>`;
      }

      let tiles = "";
      let pins = "";

      for (const c of visibleCards) {
        const [x, y] = L.pos[c.slotKey];
        const qi = getQueueInfo(c.id);
        const pau = c.paused === G.r;
        const usedNow = c.used === G.r;
        const isSheetSel = Boolean(activeCard && activeCard.id === c.id);
        const isUnavail = pau || usedNow;
        const isNew = G.justDiscovered?.has(c.id);
        const z = Math.round(y * 10) + (qi.isTop && !isUnavail ? 4 : 0) + (isSheetSel ? 2 : 0) + (pau ? 1 : 0);
        const cls = `${qi.isTop1 ? "top1" : qi.isTop2 ? "top2" : qi.isPlayed ? "done" : "dim"}${isSheetSel ? " sheet-focus" : ""}${pau ? " evolving" : qi.isTop && isUnavail ? " unavail" : ""}${isNew ? " just-revealed" : ""}`;
        const v = nodeVp(c);
        const lv = nodeLevel(c.node);

        const tileTier = hasCardSpriteAssets(c.slotKey) ? Math.min(maxSpriteTier, tileTierReady.get(c.slotKey) || 0) : 0;
        const spriteHtml = buildTileMediaHtml(c);

        const miniTag = !qi.isTop && !pau && (v > 0 || lv >= 1)
          ? `<span class="iso-mini-tag">${v > 0 ? `★${v}` : `N${lv}`}</span>`
          : "";

        tiles += `<div class="iso-tile ${cls}" data-ctype="${c.type}" data-slot-key="${c.slotKey}" data-tier="${tileTier}" style="left:${x}px;top:${y}px;z-index:${z};">
          <div class="iso-sprite-motion">${spriteHtml}</div>
          ${miniTag}
          <div class="iso-hit" data-cid="${c.id}" aria-label="${c.name}"></div>
        </div>`;

        // Soft elliptical highlight + evolving ring (NO #1/#2 bubbles on the map!)
        if (pau) {
          pins += `<div class="hex-vec-focus" style="left:${x}px;top:${y}px;">
            <svg viewBox="0 0 512 512" style="width:100%;height:100%;overflow:visible;" aria-hidden="true">
              <ellipse cx="256" cy="240" rx="140" ry="74" fill="none" stroke="#84cc16" stroke-width="6" stroke-dasharray="18 14" opacity="0.58" class="xeno-core-spin"/>
            </svg>
          </div>`;
        }
        if (qi.isTop1 || qi.isTop2) {
          pins += buildHexVectorHighlight(x, y, isSheetSel ? "focus-gold" : (qi.isTop1 ? "top1" : "top2"), isUnavail);
        } else if (isSheetSel) {
          pins += buildHexVectorHighlight(x, y, "focus-cyan", false);
        }
        if (showHexStatusIcons) {
          if (pau) {
            pins += `<div class="iso-pin-wrap" style="left:${x}px;top:${y + 4}px;">
              <span class="hex-pin paused">${uiIcon("hammer", "ico-sm")}</span>
            </div>`;
          } else if (!qi.isTop && qi.isPlayed) {
            pins += `<span class="iso-done-dot" style="left:${x}px;top:${y + 4}px;" aria-label="Jouée">${uiIcon("check", "ico-sm")}</span>`;
          }
        }
      }

      // Render revealed Campaign Challenge Hex Cards directly on the map
      const revealedChals = getRevealedCampaignChallenges(G);
      if (revealedChals.length) {
        const curScore = totalVp();
        for (const m of revealedChals) {
          const pt = L.pos[`chal_${m.type}`];
          if (!pt) continue;
          const [x, y] = pt;
          const ev = evaluateCampaignChallenge(m, G, curScore);
          const isNewChal = G.justRevealedChallenge === m.type;
          const stateCls = ev.done ? "quota-met" : ev.failed ? "quota-failed" : "quota-pending";
          const z = Math.round(y * 10) + (ev.done ? 3 : 0);
          const badgeHtml = ev.done
            ? `<span class="camp-hex-badge met">✓ Atteint</span>`
            : ev.failed
              ? `<span class="camp-hex-badge failed">✖ Échoué</span>`
              : `<span class="camp-hex-badge pending">Défi</span>`;
          tiles += `<div class="iso-tile camp-hex-tile ${stateCls}${isNewChal ? " just-revealed" : ""}" data-slot-key="chal_${m.type}" style="left:${x}px;top:${y}px;z-index:${z};">
            <div class="iso-sprite-motion"><div class="iso-fallback">${buildCampaignChallengeHexSvg(m, ev, dark)}</div></div>
            ${badgeHtml}
            <div class="iso-hit" data-chal-type="${m.type}" aria-label="Défi ${escapeHtml(ev.def.name)}"></div>
          </div>`;
          if (ev.done) {
            pins += buildHexVectorHighlight(x, y, "focus-gold", false);
          }
        }
        G.justRevealedChallenge = null;
      }

      const ambActors = getAmbientSpritesForUniverse(activeUniverseId, L);
      const buildAmbHtml = (layer) => {
        const items = ambActors.filter(a => (a.layer || "front") === layer);
        if (!items.length) return "";
        const nodes = items.map((a, idx) =>
          `<div class="map-ambient-actor" style="left:${a.x}px;top:${a.y}px;width:${a.size}px;height:${a.size}px;opacity:${a.opacity ?? 0.9};animation-delay:-${(idx * 1.7).toFixed(1)}s;"><img src="${a.url}" alt="" draggable="false" decoding="async" /></div>`
        ).join("");
        return `<div class="map-ambient-layer ${layer}" aria-hidden="true">${nodes}</div>`;
      };
      mapWorldEl.innerHTML = bgSvg + buildAmbHtml("back") + pathSvg + tiles + buildAmbHtml("front") + `<div class="iso-pin-layer">${pins}</div>`;
      if (G.justDiscovered?.size) G.justDiscovered.clear();
      renderMapBanner();
      renderMapChoicesBar();
      syncPathButtons();
      cachedSafeInsets = null;
    }

    function renderMapBanner() {
      const banner = document.getElementById("map-round-banner");
      if (G.over) {
        banner.classList.remove("hidden");
        banner.innerHTML = endOverlayHtml("big-vp");
        return;
      }
      if (G.queue[0]?.type === "round" || isWaitingForPeer(G)) {
        banner.classList.remove("hidden");
        if (isWaitingForPeer(G)) {
          const pLeft = G.coop.peerState?.left ?? "?";
          const evDef = typeof coopEnvoiDef === "function" ? coopEnvoiDef() : { icon: "📡", name: "Envoi" };
          const envoiBtn = isEnvoiUnlocked(G)
            ? `<button type="button" class="btn" onclick="openCoopEnvoiModal()">${evDef.icon} ${escapeHtml(evDef.name)}</button>`
            : "";
          banner.innerHTML = `
            <h2>Manche ${G.r}/${G.maxR} terminée</h2>
            <div class="coop-status-line" style="justify-content:center;">⏳ En attente de <strong>${escapeHtml(G.coop.peerName)}</strong> (${pLeft} cartes restantes)</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">${envoiBtn}</div>`;
          return;
        }
        let nextCampHtml = "";
        if (G.campMode && G.r < G.maxR) {
          const nextMeta = getRoundChallengeMeta(G, G.r + 1);
          if (nextMeta) {
            const ev = evaluateCampaignChallenge(nextMeta, G);
            nextCampHtml = `<div class="camp-end-box">
              <div class="camp-end-title">🏅 Prochain défi · Manche ${G.r + 1}</div>
              <div class="camp-card-row">
                <div class="camp-thumb">${getIllus(nextMeta.type, "N1")}</div>
                <div class="camp-end-row" style="flex:1;min-width:0;">
                  <div class="camp-end-row-top"><span>${ev.def.icon} ${ev.def.name}</span><span>${ev.pct}%</span></div>
                  <div class="camp-end-row-sub">${nextMeta.unlockDesc} · ${ev.detail}</div>
                </div>
              </div>
              <button type="button" class="btn" style="min-height:36px;padding:5px 12px;font-size:12px;align-self:center;" onclick="openCampaignModal('live')">Voir les 9 défis</button>
            </div>`;
          }
        }
        banner.innerHTML = `
          <h2>Manche ${G.r}/${G.maxR}</h2>
          ${nextCampHtml}
          <button type="button" class="btn btn-primary" onclick="nextRound()">${G.r >= G.maxR ? `${uiIcon("star")} Score final` : `Manche ${G.r + 1} ${uiIcon("arrowRight")}`}</button>`;
        return;
      }
      banner.classList.add("hidden");
    }

    function getOffscreenInfo(card) {
      const L = getMapLayout();
      const pt = L.pos[card.slotKey];
      const { vw, vh } = getViewportSize();
      if (!pt || !vw || !vh) return { off: false, arrow: "", sx: 0, sy: 0 };
      const insets = getMapSafeInsets();
      const sx = pt[0] * cam.scale + cam.x;
      const sy = pt[1] * cam.scale + cam.y;
      const margin = 28;
      const off = sx < margin || sx > vw - margin || sy < insets.top || sy > vh - insets.bottom;
      if (!off) return { off: false, arrow: "", sx, sy };
      const cx = vw / 2;
      const cy = insets.top + (vh - insets.top - insets.bottom) / 2;
      const angle = Math.atan2(sy - cy, sx - cx) * (180 / Math.PI);
      let arrow = "→";
      if (angle >= -22.5 && angle < 22.5) arrow = "→";
      else if (angle >= 22.5 && angle < 67.5) arrow = "↘";
      else if (angle >= 67.5 && angle < 112.5) arrow = "↓";
      else if (angle >= 112.5 && angle < 157.5) arrow = "↙";
      else if (angle >= 157.5 || angle < -157.5) arrow = "←";
      else if (angle >= -157.5 && angle < -112.5) arrow = "↖";
      else if (angle >= -112.5 && angle < -67.5) arrow = "↑";
      else arrow = "↗";
      return { off: true, arrow, sx, sy };
    }

    function fmtCostCompact(cost) {
      const parts = Object.entries(cost || {}).filter(([, n]) => n > 0).map(([k, n]) => `−${IC[k]}×${n}`);
      return parts.length ? parts.join(" ") : "Gratuit";
    }

    function renderMapChoicesBar() {
      const bar = document.getElementById("map-choices-bar");
      const topCards = getTopCards();
      if (!topCards.length) { bar.innerHTML = ""; bar.classList.add("hidden"); return; }
      bar.classList.remove("hidden");

      const active = getActiveSheetCard() || topCards[0];
      const activeQi = getQueueInfo(active.id);
      const isInspectedOnly = !activeQi.isTop;
      const nd = currentNode(active);
      const pau = active.paused === G.r;
      const usedThisRound = active.used === G.r;
      const playable = !G.over && !isWaitingForPeer(G) && activeQi.isTop && !pau && !usedThisRound;
      const cap = maxSlots();

      let tabsHtml = topCards.map((c, idx) => {
        const isSel = c.id === active.id;
        const shortName = CARD_VARIANTS[c.slotKey]?.shortName || c.name.replace(/\s+\d+$/, "");
        return `<button type="button" class="ls-tab ${isSel ? "active" : ""}" data-tab-cid="${c.id}" onclick="selectSheetCard('${c.id}',true,true)"><span class="ls-tab-num">#${idx + 1}</span><span class="ls-tab-name">${shortName}</span></button>`;
      }).join("");
      if (isInspectedOnly) {
        const shortName = CARD_VARIANTS[active.slotKey]?.shortName || active.name.replace(/\s+\d+$/, "");
        tabsHtml += `<button type="button" class="ls-tab inspect active" data-tab-cid="${active.id}" onclick="openMapDrawer('${active.id}')">${uiIcon("eye", "ico-sm")}<span class="ls-tab-name">${shortName}</span></button>`;
      }
      if (canUseReconstruire()) {
        const recoName = DEFS.sup_reconstruire?.name || "Reconstruire";
        tabsHtml += `<button type="button" class="ls-tab reco" onclick="openOrder()" title="${escapeHtml(recoName)} : placer en #1" aria-label="${escapeHtml(recoName)}">${uiIcon("crane")}</button>`;
      }

      let discountHtml = "";
      if (playable && G.discountReady && nd.next.length) {
        const resSet = new Set();
        const isCatC = isCoopMode(G) && active.group === "cat";
        nd.next.forEach(e => {
          const baseC = isCatC ? getCatRemainingCost(active, e, G) : e.cost;
          ["wood", "fish", "stone"].forEach(r => { if ((baseC?.[r] || 0) > 0) resSet.add(r); });
        });
        if (resSet.size > 0) {
          const btns = [...resSet].map(r =>
            `<button type="button" class="mod-pill ${G.activeDiscount === r ? "char" : ""}" style="${G.activeDiscount === r ? "border-color:var(--primary);background:var(--primary);color:var(--primary-fg);" : ""}" onclick="setActiveDiscount('${r}')">−1 ${resIconHtml(r, "ri ri-sm")} <span class="ri-name">${resName(r, true)}</span></button>`
          ).join("");
          discountHtml = `<div class="ls-discount">${uiIcon("upgrade", "ico-sm")}<span>−1 :</span>${btns}</div>`;
        }
      }

      const btns = [];
      let totalOptions = 0;
      if (nd.action) {
        const onceSpent = nd.action.oncePerGame && active.dots > 0;
        if (!onceSpent) {
          if (nd.action.gainOptions) {
            const can = playable && G.stock.length < cap;
            nd.action.gainOptions.forEach((g, gIdx) => {
              totalOptions++;
              if (!can) return;
              btns.push(`<button type="button" class="ls-btn gain" onclick="execActionOnMap('${active.id}',0,${gIdx})">
                <span class="ls-btn-top">${uiIcon("harvest")}<span class="ls-btn-title">Récolter</span></span>
                <span class="ls-btn-meta">${fmtHtml(g, { sign: "+", cls: "ri ri-sm", named: "short" })}</span>
              </button>`);
            });
          } else if (nd.action.costOptions) {
            nd.action.costOptions.forEach((opt, idx) => {
              totalOptions++;
              const sim = cloneStock(G.stock);
              const can = playable && canAfford(G.stock, opt) && (pay(sim, opt), sim.length < cap);
              if (!can) return;
              btns.push(`<button type="button" class="ls-btn gain" onclick="execActionOnMap('${active.id}',${idx},0)">
                <span class="ls-btn-top">${uiIcon("swap")}<span class="ls-btn-title">Échanger</span></span>
                <span class="ls-btn-meta">${fmtHtml(opt, { sign: "−", cls: "ri ri-sm" })} → ${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm" })}</span>
              </button>`);
            });
          } else {
            totalOptions++;
            const can = playable && G.stock.length < cap;
            if (can) {
              const singleRes = Object.values(nd.action.gain || {}).filter(v => v > 0).length === 1;
              btns.push(`<button type="button" class="ls-btn gain" onclick="execActionOnMap('${active.id}',0,0)">
                <span class="ls-btn-top">${uiIcon("harvest")}<span class="ls-btn-title">Récolter</span></span>
                <span class="ls-btn-meta">${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm", named: singleRes ? "short" : false })}</span>
              </button>`);
            }
          }
        }
      }

      const multiBranch = nd.next.length > 1;
      const isCatCoop = isCoopMode(G) && active.group === "cat";
      const isEnvoiCard = isCoopMode(G) && active.type === "sup_envoi";
      if (isEnvoiCard && active.node === "N1") {
        const evDef = typeof coopEnvoiDef === "function" ? coopEnvoiDef() : { icon: "📡", name: "Relais d'Envoi" };
        btns.push(`<button type="button" class="ls-btn gain" onclick="openCoopEnvoiModal()">
          <span class="ls-btn-top"><span>${evDef.icon}</span><span class="ls-btn-title">${escapeHtml(evDef.name)}</span></span>
          <span class="ls-btn-meta">Envoyer / Demander</span>
        </button>`);
      } else {
        nd.next.forEach((edge, idx) => {
          totalOptions++;
          if (isCatCoop) {
            const maxC = getMaxAffordableCatContrib(active, edge, G);
            const hasDisc = G.discountReady && G.activeDiscount && getCatRemainingCost(active, edge, G)[G.activeDiscount] > 0;
            const can = playable && (sumCost(maxC) > 0 || hasDisc);
            if (!can) return;
            const rem = getCatRemainingCost(active, edge, G);
            const completes = canAfford(G.stock, effectiveEdgeCost(active, edge, G));
            const label = completes ? `Compléter ${`N${nodeLevel(edge.to)}`}` : "Contribuer (partiel)";
            const metaHtml = completes
              ? fmtCostHtml(effectiveEdgeCost(active, edge, G), { cls: "ri ri-sm" })
              : fmtCostHtml(maxC, { cls: "ri ri-sm" }) + ` / ${fmtCostHtml(rem, { cls: "ri ri-sm", sign: "" })}`;
            btns.push(`<button type="button" class="ls-btn evo" onclick="execUpgradeOnMap('${active.id}',${idx})">
              <span class="ls-btn-top">${uiIcon("upgrade")}<span class="ls-btn-title">${label}</span></span>
              <span class="ls-btn-meta">${metaHtml}</span>
            </button>`);
            return;
          }
          const cost = effectiveEdgeCost(active, edge);
          const can = playable && canDoEdge(active, edge);
          if (!can) return;
          const dest = DEFS[active.type].nodes[edge.to];
          const destLv = `N${nodeLevel(edge.to)}`;
          const branchTxt = shortBranchName(dest);
          const icoName = edge.loop ? "loop" : edge.shortcut ? "bolt" : "upgrade";
          const titleTxt = edge.loop
            ? branchTxt
            : edge.shortcut
              ? `${branchTxt} ${destLv}`
              : multiBranch
                ? branchTxt
                : `Développement ${destLv}`;

          let metaHtml = fmtCostHtml(cost, { cls: "ri ri-sm" });
          if (edge.condLabel) metaHtml = edge.condLabel;
          else if (edge.instantGain) {
            metaHtml = edgeCostAndGainHtml(cost, edge, "ri ri-sm");
            if (dest.vp && dest.vp !== 0) metaHtml += ` ${vpHtml(dest.vp, "ri ri-sm")}`;
          } else if (dest.vp && dest.vp !== 0) metaHtml += ` ${vpHtml(dest.vp, "ri ri-sm")}`;

          btns.push(`<button type="button" class="ls-btn ${edge.loop ? "loop" : "evo"}" onclick="execUpgradeOnMap('${active.id}',${idx})">
            <span class="ls-btn-top">${uiIcon(icoName)}<span class="ls-btn-title">${titleTxt}</span></span>
            <span class="ls-btn-meta">${metaHtml}</span>
          </button>`);
        });
      }

      let bodyHtml = "";
      let footHtml = "";
      if (isInspectedOnly) {
        const v = nodeVp(active);
        const statusTxt = pau
          ? `${uiIcon("hammer", "ico-sm")}<span>En construction</span>`
          : activeQi.isPlayed
            ? `${uiIcon("check", "ico-sm")}<span>Déjà jouée ce tour</span>`
            : `<span>Rang #${activeQi.rank}</span>`;
        const vpTag = v !== 0 ? vpHtml(v, "ri ri-sm") : "";
        bodyHtml = `<div class="ls-note">${statusTxt}${vpTag ? `<span>·</span>${vpTag}` : ""}</div>`;
        footHtml = "";
      } else if (pau || usedThisRound || !btns.length) {
        const v = nodeVp(active);
        let noteTxt = "";
        if (pau) {
          noteTxt = `${uiIcon("hammer", "ico-sm")}<span>En construction</span>`;
        } else if (usedThisRound) {
          noteTxt = `${uiIcon("check", "ico-sm")}<span>Déjà jouée ce tour</span>`;
        } else if (totalOptions > 0) {
          const hasPendingHarvest = nd.action && !(nd.action.oncePerGame && active.dots > 0);
          noteTxt = (G.stock.length >= cap && hasPendingHarvest)
            ? `${uiIcon("warning", "ico-sm")}<span>Stock plein (${G.stock.length}/${cap})</span>`
            : `${uiIcon("eye", "ico-sm")}<span>Ressources insuffisantes</span>`;
        } else {
          noteTxt = active.group === "cat"
            ? `${uiIcon("trophy", "ico-sm")}<span>Objectif atteint</span>`
            : `${uiIcon("check", "ico-sm")}<span>Niveau max</span>${v ? `<span>·</span>${vpHtml(v, "ri ri-sm")}` : ""}`;
        }
        bodyHtml = `<div class="ls-note">${noteTxt}</div>
          <div class="ls-actions single">
            <button type="button" class="ls-btn pass-big" onclick="passCardOnMap('${active.id}')">
              <span class="ls-btn-top">${uiIcon("skip")}<span class="ls-btn-title">Passer</span></span>
            </button>
          </div>`;
        footHtml = "";
      } else {
        const gridCls = btns.length === 1 ? "single" : btns.length === 3 ? "three" : "";
        bodyHtml = `<div class="ls-actions ${gridCls}">${btns.join("")}</div>`;
        footHtml = `<div class="ls-foot">
            <button type="button" class="ls-mini-btn pass" onclick="passCardOnMap('${active.id}')">${uiIcon("skip")}<span>Passer</span></button>
          </div>`;
      }

      bar.innerHTML = `<div class="ls-tabs">${tabsHtml}</div>${discountHtml}${bodyHtml}${footHtml}`;
      cachedSafeInsets = null;
    }

    function updateMapBeacons(force = false) {
      const now = performance.now();
      if (!force && now - lastBeaconUpdateAt < 120) return;
      lastBeaconUpdateAt = now;
      const el = document.getElementById("map-beacons");
      if (viewType !== "map" || G.over) {
        if (lastBeaconHtml !== "") { el.innerHTML = ""; lastBeaconHtml = ""; }
        return;
      }
      const topCards = getTopCards();
      const { vw, vh } = getViewportSize();
      if (!vw || !vh) return;

      const insets = getMapSafeInsets();
      const padX = 68;
      const padTop = insets.top + 16;
      const padBottom = insets.bottom + 16;
      const cx = vw / 2;
      const cy = insets.top + (vh - insets.top - insets.bottom) / 2;
      let html = "";

      topCards.forEach((c, idx) => {
        const info = getOffscreenInfo(c);
        if (!info.off) return;
        const dx = info.sx - cx;
        const dy = info.sy - cy;
        const halfW = Math.max(40, vw / 2 - padX);
        const topLim = Math.max(40, cy - padTop);
        const botLim = Math.max(40, vh - padBottom - cy);
        const tx = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
        const ty = dy > 0 ? botLim / dy : dy < 0 ? topLim / Math.abs(dy) : Infinity;
        const t = Math.min(tx, ty);
        const bx = Math.max(padX, Math.min(vw - padX, cx + dx * t));
        const by = Math.max(padTop, Math.min(vh - padBottom, cy + dy * t));
        const cls = idx === 0 ? "top1" : "top2";
        html += `<button type="button" class="beacon ${cls}" style="left:${bx}px;top:${by}px;" onclick="selectSheetCard('${c.id}',true)">
          <span>${info.arrow}</span>
          <span>#${idx + 1}</span>
          ${cardGlyphHtml(c, "ri ri-sm")}
          <span>${c.name}</span>
        </button>`;
      });

      if (html !== lastBeaconHtml) {
        el.innerHTML = html;
        lastBeaconHtml = html;
      }
    }

    function getBothChoicesScale(vw, usableH) {
      const L = getMapLayout();
      const topCards = getTopCards();
      if (topCards.length < 2) return Infinity;
      const pts = topCards.map(c => L.pos[c.slotKey]).filter(Boolean);
      if (pts.length < 2) return Infinity;
      const padX = 128;
      const padY = 136;
      const minX = Math.min(...pts.map(p => p[0])) - padX;
      const maxX = Math.max(...pts.map(p => p[0])) + padX;
      const minY = Math.min(...pts.map(p => p[1])) - padY;
      const maxY = Math.max(...pts.map(p => p[1])) + padY;
      return Math.min((vw - 24) / (maxX - minX), (usableH - 20) / (maxY - minY));
    }

    function updateMapBounds() {
      const L = getMapLayout();
      const { vw, vh } = getViewportSize();
      if (!vw || !vh) return;
      const insets = getMapSafeInsets();
      const usableH = Math.max(200, vh - insets.top - insets.bottom);
      const containScale = Math.min((vw - 48) / L.w, (usableH - 36) / L.h);
      cam.minScale = containScale * 0.9;
      cam.maxScale = Math.max(1.8, containScale * 3.0);
    }

    function clampMapCamera() {
      const L = getMapLayout();
      const { vw, vh } = getViewportSize();
      if (!vw || !vh) return;
      cam.scale = Math.max(cam.minScale, Math.min(cam.maxScale, cam.scale));

      const insets = getMapSafeInsets();
      const usableH = Math.max(160, vh - insets.top - insets.bottom);
      const vb = getVisibleWorldBox(L);
      const sw = vb.w * cam.scale;
      const sh = vb.h * cam.scale;
      const marginX = 20;

      if (sw <= vw) {
        cam.x = (vw - sw) / 2 - vb.x * cam.scale;
      } else {
        const minX = vw - (vb.x + vb.w) * cam.scale - marginX;
        const maxX = -vb.x * cam.scale + marginX;
        cam.x = Math.max(minX, Math.min(maxX, cam.x));
      }

      if (sh <= usableH) {
        cam.y = insets.top + (usableH - sh) / 2 - vb.y * cam.scale;
      } else {
        const minY = vh - insets.bottom - (vb.y + vb.h) * cam.scale - 12;
        const maxY = insets.top - vb.y * cam.scale + 12;
        cam.y = Math.max(minY, Math.min(maxY, cam.y));
      }
    }

    function applyMapCamera(animate = false) {
      clampMapCamera();
      clearTimeout(mapAnimTimer);
      if (mapGL && mapGL.active) {
        mapGL.setCamera(cam, animate);
        updateMapBeacons();
        return;
      }
      if (animate) {
        mapWorldEl.classList.add("animating");
        mapAnimTimer = setTimeout(() => mapWorldEl.classList.remove("animating"), 360);
      } else {
        mapWorldEl.classList.remove("animating");
      }
      mapWorldEl.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`;
      updateMapBeacons();
    }

    function getVisibleWorldBox(L) {
      const vis = G ? G.cards.filter(c => Boolean(L.pos[c.slotKey]) && isCardDiscovered(c)) : [];
      const chals = getRevealedCampaignChallenges(G).filter(m => Boolean(L.pos[`chal_${m.type}`]));
      if ((!vis.length || vis.length >= G.cards.length) && !chals.length) {
        return { x: 0, y: 0, w: L.w, h: L.h, partial: false };
      }
      const padX = 148;
      const padY = 132;
      const xs = [
        ...vis.map(c => L.pos[c.slotKey][0]),
        ...chals.map(m => L.pos[`chal_${m.type}`][0])
      ];
      const ys = [
        ...vis.map(c => L.pos[c.slotKey][1]),
        ...chals.map(m => L.pos[`chal_${m.type}`][1])
      ];
      const minX = Math.min(...xs) - padX;
      const maxX = Math.max(...xs) + padX;
      const minY = Math.min(...ys) - padY;
      const maxY = Math.max(...ys) + padY;
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, partial: vis.length < G.cards.length };
    }

    let pendingFocusTimer = null;
    function clearPendingFocusTimer() {
      if (pendingFocusTimer) {
        clearTimeout(pendingFocusTimer);
        pendingFocusTimer = null;
      }
    }
    function scheduleFocusChoicesAfterFeedback(delayMs = 240) {
      clearPendingFocusTimer();
      if (typeof window === "undefined" || typeof setTimeout !== "function" || !mapViewport || !mapViewport.clientWidth || viewType !== "map") {
        focusChoices(true);
        return;
      }
      pendingFocusTimer = setTimeout(() => {
        pendingFocusTimer = null;
        if (G && !G.over && viewType === "map") focusChoices(true);
      }, delayMs);
    }

    function triggerMapActionFeedback(card, gain, kind = "action") {
      if (!card || viewType !== "map") return;
      const L = getMapLayout();
      const pt = L?.pos?.[card.slotKey];
      const accent = getAccent(card.type) || "#84cc16";
      if (pt) {
        if (mapGL && mapGL.active && typeof mapGL.triggerActionBurst === "function") {
          mapGL.triggerActionBurst({ id: card.id, x: pt[0], y: pt[1], accent, kind });
        } else if (typeof document !== "undefined") {
          const tileEl = document.querySelector(`.iso-tile[data-slot-key="${card.slotKey}"]`);
          if (tileEl && tileEl.classList) {
            tileEl.classList.remove("action-burst");
            void tileEl.offsetWidth;
            tileEl.classList.add("action-burst");
            setTimeout(() => tileEl.classList.remove("action-burst"), 660);
          }
        }
      }

      if (!gain || typeof document === "undefined" || !document.body || !mapViewport || !mapViewport.clientWidth) return;
      const entries = Object.entries(gain).filter(([, n]) => Number(n) > 0);
      if (!entries.length || !pt) return;

      const vpRect = mapViewport.getBoundingClientRect();
      const scr = (mapGL && mapGL.active && typeof mapGL.worldToScreen === "function")
        ? mapGL.worldToScreen(pt[0], pt[1])
        : { x: cam.x + pt[0] * cam.scale, y: cam.y + pt[1] * cam.scale };
      const sx = vpRect.left + scr.x;
      const sy = vpRect.top + scr.y - 22;

      const slotsEl = document.getElementById("h-slots");
      const targetSlot = slotsEl?.querySelector?.(".slot.medal.on:last-of-type") || slotsEl;
      const tRect = targetSlot?.getBoundingClientRect ? targetSlot.getBoundingClientRect() : null;
      const tx = tRect && tRect.width > 0 ? tRect.left + tRect.width * 0.5 : vpRect.left + vpRect.width * 0.5;
      const ty = tRect && tRect.height > 0 ? tRect.top + tRect.height * 0.5 : 44;

      entries.forEach(([res, qty], idx) => {
        const pill = document.createElement("div");
        pill.className = "map-fly-gain";
        pill.setAttribute("aria-hidden", "true");
        pill.style.left = `${Math.round(sx + (idx - (entries.length - 1) * 0.5) * 26)}px`;
        pill.style.top = `${Math.round(sy)}px`;
        pill.style.setProperty("--dx", `${Math.round(tx - sx)}px`);
        pill.style.setProperty("--dy", `${Math.round(ty - sy)}px`);
        pill.style.setProperty("--fly-accent", accent);
        pill.style.animationDelay = `${idx * 70}ms`;
        pill.textContent = `+${qty} ${IC[res] || res}`;
        document.body.appendChild(pill);
        const cleanup = () => { if (pill.parentNode) pill.parentNode.removeChild(pill); };
        pill.addEventListener("animationend", cleanup, { once: true });
        setTimeout(cleanup, 900 + idx * 80);
      });

      if (slotsEl && typeof setTimeout === "function") {
        setTimeout(() => {
          const allOn = slotsEl.querySelectorAll ? slotsEl.querySelectorAll(".slot.medal.on") : [];
          const newest = allOn.length ? allOn[allOn.length - 1] : null;
          if (newest && newest.classList) {
            newest.classList.remove("pop-gain");
            void newest.offsetWidth;
            newest.classList.add("pop-gain");
            setTimeout(() => newest.classList.remove("pop-gain"), 420);
          }
        }, 420);
      }
    }

    let mapZoomCycleIdx = -1;
    function updateMapCycleButton() {
      if (typeof document === "undefined") return;
      const btn = document.getElementById("mz-cycle");
      if (!btn) return;
      const tag = document.getElementById("mz-cycle-tag");
      const active = mapZoomCycleIdx >= 0;
      btn.classList?.toggle("active", active);
      const label = active
        ? `Zoom #${mapZoomCycleIdx + 1} · Toucher pour alterner`
        : "Loupe · Alterner entre les cartes jouables";
      btn.title = label;
      if (typeof btn.setAttribute === "function") btn.setAttribute("aria-label", label);
      if (tag) tag.textContent = active ? `#${mapZoomCycleIdx + 1}` : "";
    }

    function cycleMapZoomFocus() {
      const topCards = getTopCards();
      if (!topCards.length) {
        fitMaxCover(true);
        return;
      }
      const nextIdx = mapZoomCycleIdx + 1;
      if (nextIdx >= topCards.length) {
        fitMaxCover(true);
        return;
      }
      const card = topCards[nextIdx];
      mapZoomCycleIdx = nextIdx;
      activeSheetCardId = card.id;
      revealCardEvolutionIfReady(card, "tile");
      prioritizeCardStream(card);
      renderMapWorld();
      refreshOrderModalIfOpen();
      focusSingleCard(card.id, true, false);
      updateMapCycleButton();
    }

    function fitMaxCover(animate = true) {
      mapZoomCycleIdx = -1;
      updateMapCycleButton();
      clearPendingFocusTimer();
      updateMapBounds();
      const L = getMapLayout();
      const vw = mapViewport.clientWidth;
      const vh = mapViewport.clientHeight;
      if (!vw || !vh) return;
      const insets = getMapSafeInsets();
      const usableH = Math.max(200, vh - insets.top - insets.bottom);
      const vb = getVisibleWorldBox(L);
      const rawScale = Math.min((vw - 48) / vb.w, (usableH - 36) / vb.h);
      cam.scale = Math.max(cam.minScale, vb.partial ? Math.min(1.22, rawScale) : rawScale);
      const cx = vb.x + vb.w / 2;
      const cy = vb.y + vb.h / 2;
      cam.x = vw / 2 - cx * cam.scale;
      cam.y = insets.top + usableH / 2 - cy * cam.scale;
      applyMapCamera(animate);
    }

    function focusSingleCard(cardId, animate = true, openUpper = false) {
      clearPendingFocusTimer();
      updateMapBounds();
      const card = G.cards.find(c => c.id === cardId);
      if (!card) return;
      revealCardEvolutionIfReady(card, "tile");
      const L = getMapLayout();
      const pt = L.pos[card.slotKey];
      const vw = mapViewport.clientWidth;
      const vh = mapViewport.clientHeight;
      if (!pt || !vw || !vh) return;
      const insets = getMapSafeInsets();
      const usableH = openUpper ? Math.max(180, vh * 0.44 - insets.top) : Math.max(180, vh - insets.top - insets.bottom);
      const targetScale = Math.min(vw / 290, usableH / 290);
      cam.scale = Math.max(cam.minScale, Math.min(cam.maxScale * 0.72, targetScale));
      cam.x = vw / 2 - pt[0] * cam.scale;
      cam.y = insets.top + usableH / 2 - pt[1] * cam.scale;
      applyMapCamera(animate);
    }

    function focusChoices(animate = true) {
      mapZoomCycleIdx = -1;
      updateMapCycleButton();
      clearPendingFocusTimer();
      updateMapBounds();
      const L = getMapLayout();
      const vw = mapViewport.clientWidth;
      const vh = mapViewport.clientHeight;
      if (!vw || !vh) return;
      const insets = getMapSafeInsets();
      const usableH = Math.max(200, vh - insets.top - insets.bottom);
      const topCards = getTopCards();

      if (topCards.length === 0) {
        fitMaxCover(animate);
        return;
      }
      if (topCards.length === 1) {
        focusSingleCard(topCards[0].id, animate, false);
        return;
      }

      // While discovering, or on landscape desktop, frame all discovered tiles cleanly inside the lagoon.
      const vb = getVisibleWorldBox(L);
      if (vb.partial || (vw >= 760 && vw > vh)) {
        fitMaxCover(animate);
        return;
      }

      const pts = topCards.map(c => L.pos[c.slotKey]).filter(Boolean);
      const padX = 165;
      const padY = 175;
      const minX = Math.min(...pts.map(p => p[0])) - padX;
      const maxX = Math.max(...pts.map(p => p[0])) + padX;
      const minY = Math.min(...pts.map(p => p[1])) - padY;
      const maxY = Math.max(...pts.map(p => p[1])) + padY;
      const fitBothScale = Math.min((vw - 24) / (maxX - minX), (usableH - 20) / (maxY - minY));
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      cam.scale = Math.max(cam.minScale, Math.min(cam.maxScale * 0.62, fitBothScale));
      cam.x = vw / 2 - cx * cam.scale;
      cam.y = insets.top + usableH / 2 - cy * cam.scale;
      applyMapCamera(animate);
    }

    function zoomMapAround(nextScale, px, py, animate = false) {
      const clamped = Math.max(cam.minScale, Math.min(cam.maxScale, nextScale));
      const wx = (px - cam.x) / cam.scale;
      const wy = (py - cam.y) / cam.scale;
      cam.scale = clamped;
      cam.x = px - wx * cam.scale;
      cam.y = py - wy * cam.scale;
      applyMapCamera(animate);
    }

    function jumpAndOpenCard(cardId) {
      focusSingleCard(cardId, true, true);
      openMapDrawer(cardId);
    }

    function sendQueueIdxToBack(qIdx) {
      if (qIdx < 0 || qIdx >= G.queue.length) return;
      const [item] = G.queue.splice(qIdx, 1);
      G.queue.push(item);
    }

    function execActionOnMap(cardId, costOptIdx = 0, gainOptIdx = 0) {
      const card = G.cards.find(c => c.id === cardId);
      const info = getQueueInfo(cardId);
      if (!card || G.over || isWaitingForPeer(G) || !info.isTop || card.paused === G.r || card.used === G.r) return;
      const nd = currentNode(card);
      if (!nd.action || (nd.action.oncePerGame && card.dots > 0)) return;
      settleCardEvolutionIfPastRound(card);
      const snap = createGameSnapshot("action");
      const gain = applyActionResult(card, nd, gainOptIdx, costOptIdx);
      if (!gain) return;
      commitUndoSnapshot(snap);
      G.msg = `${card.icon} ${card.name} : +${fmtNamed(gain)}`;
      sendQueueIdxToBack(info.qIdx);
      activeSheetCardId = null;
      closeMapDrawer();
      syncViews();
      triggerMapActionFeedback(card, gain, "action");
      scheduleFocusChoicesAfterFeedback(240);
      checkSurpriseCinematics({ event: "action", card });
    }

    function execUpgradeOnMap(cardId, edgeIdx) {
      const card = G.cards.find(c => c.id === cardId);
      const info = getQueueInfo(cardId);
      if (!card || G.over || isWaitingForPeer(G) || !info.isTop || card.paused === G.r || card.used === G.r) return;
      if (isCoopMode(G) && card.type === "sup_envoi" && card.node === "N0") {
        coopPayEnvoi(cardId, true);
        return;
      }
      if (isCoopMode(G) && card.group === "cat") {
        const edge = currentNode(card).next[edgeIdx];
        if (!edge) return;
        const maxC = getMaxAffordableCatContrib(card, edge, G);
        if (sumCost(maxC) > 0 || (G.discountReady && G.activeDiscount && getCatRemainingCost(card, edge, G)[G.activeDiscount] > 0)) {
          coopContributeCat(cardId, maxC, true);
        }
        return;
      }
      const nd = currentNode(card);
      const edge = nd.next[edgeIdx];
      settleCardEvolutionIfPastRound(card);
      const snap = createGameSnapshot("upgrade");
      if (!applyUpgradeResult(card, edge)) return;
      if (G.over) clearUndoStack();
      else commitUndoSnapshot(snap);
      const destNode = DEFS[card.type].nodes[card.node];
      const v = nodeVp(card);
      G.msg = (G.over && G.catResult === "win")
        ? `🏆 Victoire ! ${card.icon} ${card.name} → ${destNode.title} (M${G.r}/${G.maxR})`
        : `${card.icon} ${card.name} → ${destNode.code}${v !== 0 ? ` (${v > 0 ? v : `−${Math.abs(v)}`}★)` : ""}${edge.loop ? " ↺" : " · ||"}`;
      if (edge.loop) {
        syncViews();
        triggerMapActionFeedback(card, edge.instantGain || null, "loop");
        if (selectedMapCardId) renderMapDrawer(card.id);
        return;
      }
      sendQueueIdxToBack(info.qIdx);
      activeSheetCardId = null;
      closeMapDrawer();
      syncViews();
      triggerMapActionFeedback(card, edge.instantGain || null, "upgrade");
      scheduleFocusChoicesAfterFeedback(240);
      checkSurpriseCinematics({ event: "upgrade", card });
    }

    function passCardOnMap(cardId) {
      const card = G.cards.find(c => c.id === cardId);
      const info = getQueueInfo(cardId);
      if (!card || G.over || isWaitingForPeer(G) || !info.isTop) return;
      settleCardEvolutionIfPastRound(card);
      commitUndoSnapshot(createGameSnapshot("pass"));
      G.msg = `Passé · ${card.icon} ${card.name}`;
      const prevTopIds = new Set(getTopCards().map(c => c.id));
      sendQueueIdxToBack(info.qIdx);
      const nextTops = getTopCards();
      const newlyArrived = nextTops.find(c => !prevTopIds.has(c.id));
      activeSheetCardId = (newlyArrived || nextTops[0])?.id || null;
      closeMapDrawer();
      syncViews();
      if (newlyArrived) prioritizeCardStream(newlyArrived);
      focusChoices(true);
    }

    // Choice Drawer (fused 1x1 card popup)
    function openMapDrawer(cardId) {
      const card = G.cards.find(c => c.id === cardId);
      if (!card) return;
      drawerOpenedAt = performance.now();
      selectedMapCardId = cardId;
      revealCardEvolutionIfReady(card, "tile");
      revealCardEvolutionIfReady(card, "card");
      prioritizeCardStream(card);
      renderMapDrawer(cardId);
      document.getElementById("map-drawer-bg").classList.remove("hidden");
    }

    function closeMapDrawer() {
      selectedMapCardId = null;
      if (G) G.activeDiscount = null;
      const bg = document.getElementById("map-drawer-bg");
      if (bg) bg.classList.add("hidden");
    }

    function setActiveDiscount(res) {
      if (!G || !G.discountReady) return;
      G.activeDiscount = G.activeDiscount === res ? null : res;
      if (selectedMapCardId) renderMapDrawer(selectedMapCardId);
      if (viewType === "map") renderMapChoicesBar();
      else if (viewType === "sheet") renderSheetSSSA();
      refreshOrderModalIfOpen();
    }

    function renderMapDrawer(cardId) {
      const card = G.cards.find(c => c.id === cardId);
      if (!card) { closeMapDrawer(); return; }
      const nd = currentNode(card);
      const qi = getQueueInfo(card.id);
      const pau = card.paused === G.r;
      const usedThisRound = card.used === G.r;
      const playable = qi.isTop && !G.over && !isWaitingForPeer(G) && !pau && !usedThisRound;
      const drawer = document.getElementById("map-drawer");
      drawer.style.setProperty("--card-accent", getAccent(card.type));
      drawer.className = `drawer card-full ${qi.isTop1 ? "is-top1" : qi.isTop2 ? "is-top2" : ""}`;

      const badgeHtml = qi.isTop1
        ? `<span class="badge accent">#1</span>`
        : qi.isTop2
          ? `<span class="badge vp">#2</span>`
          : qi.isPlayed
            ? `<span class="badge ok">${uiIcon("check", "ico-sm")} Jouée</span>`
            : `<span class="badge">#${qi.rank}</span>`;

      const cap = maxSlots();
      let actionsHtml = "";
      if (nd.action) {
        const onceSpent = nd.action.oncePerGame && card.dots > 0;
        if (onceSpent) {
          actionsHtml += `<div class="card-ov-notice">${uiIcon("check", "ico-sm")} Déjà utilisée</div>`;
        } else if (nd.action.gainOptions) {
          const can = playable && G.stock.length < cap;
          nd.action.gainOptions.forEach((g, gIdx) => {
            actionsHtml += `<button type="button" class="card-choice-btn gain" ${!can ? "disabled" : ""} onclick="execActionOnMap('${card.id}',0,${gIdx})">
              <span class="cc-left-row">
                <span class="cc-ico">${uiIcon("harvest")}</span>
                <span class="cc-left"><span class="cc-title">${nd.action.label || "Récolter"}</span></span>
              </span>
              <span class="cc-val">${fmtHtml(g, { sign: "+", cls: "ri ri-sm", named: "short" })}</span>
            </button>`;
          });
        } else if (nd.action.costOptions) {
          nd.action.costOptions.forEach((opt, idx) => {
            const sim = cloneStock(G.stock);
            const can = playable && canAfford(G.stock, opt) && (pay(sim, opt), sim.length < cap);
            actionsHtml += `<button type="button" class="card-choice-btn gain" ${!can ? "disabled" : ""} onclick="execActionOnMap('${card.id}',${idx},0)">
              <span class="cc-left-row">
                <span class="cc-ico">${uiIcon("swap")}</span>
                <span class="cc-left"><span class="cc-title">Échanger</span></span>
              </span>
              <span class="cc-val">${fmtHtml(opt, { sign: "−", cls: "ri ri-sm" })} → ${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm" })}</span>
            </button>`;
          });
        } else {
          const can = playable && G.stock.length < cap;
          const singleRes = Object.values(nd.action.gain || {}).filter(v => v > 0).length === 1;
          actionsHtml += `<button type="button" class="card-choice-btn gain" ${!can ? "disabled" : ""} onclick="execActionOnMap('${card.id}',0,0)">
            <span class="cc-left-row">
              <span class="cc-ico">${uiIcon("harvest")}</span>
              <span class="cc-left"><span class="cc-title">${nd.action.label || "Récolter"}</span></span>
            </span>
            <span class="cc-val">${fmtHtml(nd.action.gain, { sign: "+", cls: "ri ri-sm", named: singleRes ? "short" : false })}</span>
          </button>`;
        }
      }

      const multiBranch = nd.next.length > 1;
      const isCatCoopD = isCoopMode(G) && card.group === "cat";
      const isEnvoiD = isCoopMode(G) && card.type === "sup_envoi";
      if (isEnvoiD && card.node === "N1") {
        const evDef = typeof coopEnvoiDef === "function" ? coopEnvoiDef() : { icon: "📡", name: "Relais d'Envoi" };
        actionsHtml += `<button type="button" class="card-choice-btn gain" onclick="openCoopEnvoiModal()">
          <span class="cc-left-row">
            <span class="cc-ico">${evDef.icon}</span>
            <span class="cc-left"><span class="cc-title">Ouvrir ${escapeHtml(evDef.name)}</span><span class="cc-kind">Envoyer ou demander à tout moment</span></span>
          </span>
          <span class="cc-val">Libre</span>
        </button>`;
      }
      nd.next.forEach((edge, idx) => {
        if (isCatCoopD) {
          const maxC = getMaxAffordableCatContrib(card, edge, G);
          const hasDisc = G.discountReady && G.activeDiscount && getCatRemainingCost(card, edge, G)[G.activeDiscount] > 0;
          const can = playable && (sumCost(maxC) > 0 || hasDisc);
          const dest = DEFS[card.type].nodes[edge.to];
          const completes = canAfford(G.stock, effectiveEdgeCost(card, edge, G));
          const titleTxt = completes ? `Compléter : ${dest.title}` : `Contribuer vers ${dest.title}`;
          const valHtml = completes ? fmtCostHtml(effectiveEdgeCost(card, edge, G), { cls: "ri ri-sm" }) : (sumCost(maxC) > 0 ? fmtCostHtml(maxC, { cls: "ri ri-sm" }) : "—");
          actionsHtml += `<button type="button" class="card-choice-btn evo" ${!can ? "disabled" : ""} onclick="execUpgradeOnMap('${card.id}',${idx})">
            <span class="cc-left-row">
              <span class="cc-ico">${uiIcon("upgrade")}</span>
              <span class="cc-left">
                <span class="cc-kind">Catastrophe ×2 partagée</span>
                <span class="cc-title">${titleTxt}</span>
              </span>
            </span>
            <span class="cc-val">${valHtml}</span>
          </button>`;
          return;
        }
        const cost = effectiveEdgeCost(card, edge);
        const mod = !sameCost(cost, edge.cost);
        const can = playable && canDoEdge(card, edge);
        const dest = DEFS[card.type].nodes[edge.to];
        const destLv = `N${nodeLevel(edge.to)}`;
        const icoName = edge.loop ? "loop" : edge.shortcut ? "bolt" : "upgrade";
        const titleTxt = edge.loop
          ? shortBranchName(dest)
          : edge.shortcut
            ? `${shortBranchName(dest)} (${destLv})`
            : multiBranch
              ? dest.title
              : (dest.title || destLv);
        const destVpHtml = dest.vp ? vpHtml(dest.vp, "ri ri-sm") : "";
        const kindHtml = `Développement${destVpHtml ? ` · ${destVpHtml}` : ""}`;
        let valHtml = fmtCostHtml(cost, { cls: "ri ri-sm" });
        if (edge.condLabel) valHtml = edge.condLabel;
        else if (edge.instantGain) valHtml = `${mod ? "✦ " : ""}${edgeCostAndGainHtml(cost, edge, "ri ri-sm")}`;
        else if (mod) valHtml = `✦ ${fmtCostHtml(cost, { cls: "ri ri-sm" })}`;

        actionsHtml += `<button type="button" class="card-choice-btn ${edge.loop ? "loop" : "evo"}" ${!can ? "disabled" : ""} onclick="execUpgradeOnMap('${card.id}',${idx})">
          <span class="cc-left-row">
            <span class="cc-ico">${uiIcon(icoName)}</span>
            <span class="cc-left">
              <span class="cc-kind">${kindHtml}</span>
              <span class="cc-title">${titleTxt}</span>
            </span>
          </span>
          <span class="cc-val">${valHtml}</span>
        </button>`;
      });
      const coopDrawerHtml = buildCardCoopWidgetHtml(card, true);

      const v = nodeVp(card);
      if (!actionsHtml) {
        actionsHtml = `<div class="card-ov-notice">${card.group === "cat" ? `${uiIcon("trophy", "ico-sm")} Objectif atteint` : `${uiIcon("check", "ico-sm")} Niveau max${v !== 0 ? ` · ` : ""}`}${card.group !== "cat" && v !== 0 ? vpHtml(v, "ri ri-sm") : ""}</div>`;
      }

      const noticeHtml = pau
        ? ""
        : usedThisRound
          ? `<div class="card-ov-notice">${uiIcon("check", "ico-sm")} Déjà jouée ce tour</div>`
          : "";

      const recoBtnHtml = !qi.isPlayed && qi.qIdx >= 1 && canUseReconstruire()
        ? `<button type="button" class="card-choice-btn gain" onclick="reconstruireMoveToTop('${card.id}')">
             <span class="cc-left-row">
               <span class="cc-ico">${uiIcon("crane")}</span>
               <span class="cc-left"><span class="cc-title">Placer en #1</span></span>
             </span>
             <span class="cc-val">→ #1</span>
           </button>`
        : "";

      let discountBarHtml = "";
      if (playable && G.discountReady && nd.next.length) {
        const resSet = new Set();
        const isCatD = isCoopMode(G) && card.group === "cat";
        nd.next.forEach(e => {
          const baseC = isCatD ? getCatRemainingCost(card, e, G) : e.cost;
          ["wood", "fish", "stone"].forEach(r => { if ((baseC?.[r] || 0) > 0) resSet.add(r); });
        });
        if (resSet.size > 0) {
          const btns = [...resSet].map(r =>
            `<button type="button" class="mod-pill ${G.activeDiscount === r ? "char" : ""}" style="${G.activeDiscount === r ? "border-color:var(--primary);background:var(--primary);color:var(--primary-fg);" : ""}" onclick="setActiveDiscount('${r}')">−1 ${resIconHtml(r, "ri ri-sm")} <span class="ri-name">${resName(r, true)}</span></button>`
          ).join("");
          discountBarHtml = `<div class="card-ov-notice">${uiIcon("upgrade", "ico-sm")}<span>−1 :</span>${btns}</div>`;
        }
      }

      const footHtml = qi.isTop
        ? `<button type="button" class="card-foot-btn pass" onclick="passCardOnMap('${card.id}')">${uiIcon("skip")} Passer</button>`
        : "";

      const otherTops = qi.isTop
        ? getTopCards()
            .map((c, idx) => ({ card: c, rank: idx + 1 }))
            .filter(x => x.card.id !== card.id)
        : [];
      const othersHtml = otherTops.map(x => {
        const ond = currentNode(x.card);
        return `<button type="button" class="card-ov-other" onclick="jumpAndOpenCard('${x.card.id}')">
          <span><strong>#${x.rank}</strong> ${x.card.name}</span>
          <span style="display:inline-flex;align-items:center;gap:6px;">${shortActionHtml(x.card, ond)} ${uiIcon("arrowRight", "ico-sm")}</span>
        </button>`;
      }).join("");

      const artLayerHtml = `<div class="card-art-layer">
        ${buildCardArtInnerHtml(card)}
        <div class="card-art-scrim"></div>
      </div>`;

      const lv = nodeLevel(card.node);
      const btnCount = (actionsHtml.match(/class="card-choice-btn/g) || []).length + (recoBtnHtml ? 1 : 0);
      const compactCls = btnCount >= 3 ? " compact" : "";
      drawer.innerHTML = `${artLayerHtml}
        <div class="card-overlay">
          <div class="card-ov-head has-rail">
            <div style="min-width:0;">
              <div class="card-ov-badges">
                ${badgeHtml}
                ${(pau || getCardArtPhase(card) === "trans") ? `<span class="badge pause">${uiIcon("hammer", "ico-sm")} En construction</span>` : v !== 0 ? `<span class="badge vp">${vpHtml(v, "ri ri-sm")}</span>` : ""}
              </div>
              <div class="card-ov-title">${card.name}</div>
              <div class="card-ov-sub">N${lv} · ${nd.title}</div>
            </div>
          </div>
          <div class="card-ov-rail">
            <button type="button" class="card-ov-close" onclick="closeMapDrawer()" title="Fermer" aria-label="Fermer">${uiIcon("close")}</button>
            <button type="button" class="card-ov-close card-ov-evo" onclick="openEvo('${card.id}')" title="Voir l'évolution" aria-label="Voir l'évolution">${uiIcon("tree")}</button>
            <button type="button" class="card-ov-close card-ov-visual" onclick="openEnterScene('${card.id}')" title="Voir le visuel" aria-label="Voir le visuel">${uiIcon("eye")}</button>
          </div>
          <div class="card-ov-window" aria-hidden="true"></div>
          <div class="card-ov-choices${compactCls}">
            ${noticeHtml}
            ${coopDrawerHtml}
            ${recoBtnHtml}
            ${discountBarHtml}
            <div class="card-ov-list">${actionsHtml}</div>
            ${footHtml ? `<div class="card-ov-foot">${footHtml}</div>` : ""}
            ${othersHtml}
          </div>
        </div>`;
    }

    // Ghost-click guard: prevent synthetic click after a re-tap from validating a drawer choice
    document.getElementById("map-drawer-bg").addEventListener("click", (e) => {
      if (performance.now() - drawerOpenedAt < 380) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // Pointer Events (1-finger pan + tap, 2-finger pinch zoom) with zero-reflow rAF batching
    const mapPointers = new Map();
    let mapDragStart = null;
    let mapMovedDist = 0;
    let mapPinchStart = null;

    mapViewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      clearPendingFocusTimer();
      if (mapGL && mapGL.active && mapGL.camAnim) {
        cam.x = mapGL.renderCam.x;
        cam.y = mapGL.renderCam.y;
        cam.scale = mapGL.renderCam.scale;
        mapGL.camAnim = null;
      }
      mapViewport.setPointerCapture(e.pointerId);
      mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (mapPointers.size === 1) {
        getViewportSize(true);
        getMapSafeInsets(false);
        mapDragStart = { x: e.clientX, y: e.clientY, camX: cam.x, camY: cam.y, target: e.target };
        mapMovedDist = 0;
        mapPinchStart = null;
        mapViewport.classList.add("dragging");
      } else if (mapPointers.size === 2) {
        const [p1, p2] = [...mapPointers.values()];
        const rect = mapViewport.getBoundingClientRect();
        const midX = (p1.x + p2.x) / 2 - rect.left;
        const midY = (p1.y + p2.y) / 2 - rect.top;
        mapPinchStart = {
          dist: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
          scale: cam.scale,
          wx: (midX - cam.x) / cam.scale,
          wy: (midY - cam.y) / cam.scale,
          rectLeft: rect.left,
          rectTop: rect.top
        };
        mapMovedDist = 999;
        mapDragStart = null;
        markMapGesturing();
      }
    });

    mapViewport.addEventListener("pointermove", (e) => {
      if (!mapPointers.has(e.pointerId)) return;
      mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (mapPointers.size === 2 && mapPinchStart) {
        const [p1, p2] = [...mapPointers.values()];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const midX = (p1.x + p2.x) / 2 - mapPinchStart.rectLeft;
        const midY = (p1.y + p2.y) / 2 - mapPinchStart.rectTop;
        cam.scale = Math.max(cam.minScale, Math.min(cam.maxScale, mapPinchStart.scale * (dist / mapPinchStart.dist)));
        cam.x = midX - mapPinchStart.wx * cam.scale;
        cam.y = midY - mapPinchStart.wy * cam.scale;
        markMapGesturing();
        scheduleCameraFrame();
        return;
      }

      if (mapPointers.size === 1 && mapDragStart) {
        const dx = e.clientX - mapDragStart.x;
        const dy = e.clientY - mapDragStart.y;
        mapMovedDist = Math.max(mapMovedDist, Math.hypot(dx, dy));
        if (mapMovedDist > 4) {
          cam.x = mapDragStart.camX + dx;
          cam.y = mapDragStart.camY + dy;
          markMapGesturing();
          scheduleCameraFrame();
        }
      }
    });

    function onMapPointerEnd(e) {
      if (!mapPointers.has(e.pointerId)) return;
      const wasTap = mapPointers.size === 1 && mapDragStart && mapMovedDist < 6;
      const tapTarget = mapDragStart?.target;
      mapPointers.delete(e.pointerId);

      if (mapPointers.size === 0) {
        mapViewport.classList.remove("dragging");
        mapDragStart = null;
        mapPinchStart = null;
        if (wasTap) {
          if (mapGL && mapGL.active) {
            const rect = mapViewport.getBoundingClientRect();
            const hit = mapGL.hitTest(e.clientX - rect.left, e.clientY - rect.top);
            if (hit) {
              if (hit.kind === "challenge") {
                if (e.cancelable) e.preventDefault();
                drawerOpenedAt = performance.now();
                requestAnimationFrame(() => openChallengeDrawer(hit.chalType));
                return;
              }
              const cid = hit.id;
              const cur = getActiveSheetCard();
              if (cur && cur.id === cid) {
                if (e.cancelable) e.preventDefault();
                drawerOpenedAt = performance.now();
                requestAnimationFrame(() => openMapDrawer(cid));
              } else {
                selectSheetCard(cid, false, false);
              }
            }
            return;
          }
          if (tapTarget) {
            const chalEl = tapTarget.closest?.("[data-chal-type]");
            if (chalEl) {
              if (e.cancelable) e.preventDefault();
              const ctype = chalEl.dataset.chalType;
              drawerOpenedAt = performance.now();
              requestAnimationFrame(() => openChallengeDrawer(ctype));
              return;
            }
            const cardEl = tapTarget.closest?.("[data-cid]");
            if (cardEl) {
              const cid = cardEl.dataset.cid;
              const cur = getActiveSheetCard();
              if (cur && cur.id === cid) {
                if (e.cancelable) e.preventDefault();
                drawerOpenedAt = performance.now();
                requestAnimationFrame(() => openMapDrawer(cid));
              } else {
                selectSheetCard(cid, false, false);
              }
            }
          }
        }
      } else if (mapPointers.size === 1) {
        const [rem] = [...mapPointers.values()];
        mapDragStart = { x: rem.x, y: rem.y, camX: cam.x, camY: cam.y, target: null };
        mapPinchStart = null;
      }
    }

    mapViewport.addEventListener("pointerup", onMapPointerEnd);
    mapViewport.addEventListener("pointercancel", onMapPointerEnd);

    mapViewport.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (mapGL && mapGL.active && mapGL.camAnim) {
        cam.x = mapGL.renderCam.x;
        cam.y = mapGL.renderCam.y;
        cam.scale = mapGL.renderCam.scale;
        mapGL.camAnim = null;
      }
      const rect = mapViewport.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * 0.0018);
      const nextScale = Math.max(cam.minScale, Math.min(cam.maxScale, cam.scale * factor));
      const wx = (px - cam.x) / cam.scale;
      const wy = (py - cam.y) / cam.scale;
      cam.scale = nextScale;
      cam.x = px - wx * cam.scale;
      cam.y = py - wy * cam.scale;
      markMapGesturing();
      scheduleCameraFrame();
    }, { passive: false });

    document.getElementById("mz-cycle")?.addEventListener("click", () => cycleMapZoomFocus());

    // ==================== VIEW SYNC ====================
    function syncViews() {
      const isMap = viewType === "map";
      const isSheet = viewType === "sheet";
      document.body.classList.toggle("mode-map", isMap);
      document.getElementById("s-map").classList.toggle("active", isMap);
      document.getElementById("s-sheet").classList.toggle("active", isSheet);

      document.getElementById("pane-map").classList.toggle("hidden", !isMap);
      document.getElementById("pane-sheet").classList.toggle("hidden", !isSheet);

      if (!isMap) closeMapDrawer();
      syncDiscovery(true);

      renderHud();
      if (isMap) {
        if (mapGL && mapGL.active) {
          mapGL.setPaused(document.visibilityState === "hidden");
          mapGL.resize();
        }
        renderMapWorld();
        updateMapBounds();
        applyMapCamera(false);
        if (selectedMapCardId) renderMapDrawer(selectedMapCardId);
      } else {
        if (mapGL && mapGL.active) mapGL.setPaused(true);
        renderSheetSSSA();
      }
      if (tourActive) positionTour();
      refreshOrderModalIfOpen();
      if (G && !G.over && (G.saveSlotId || G.campSaveId)) persistActiveRun();
      updateUndoButton();
    }

    // ==================== INTERACTIVE BUBBLE TUTORIAL ====================
    let tourActive = false;
    let tourIdx = 0;
    const tourSavedIdx = { map: 0, full: 0, sheet: 0 };

    function getTourSteps() {
      const base = [
        {
          sel: ".hud-stats",
          title: "Objectif",
          text: "8 manches pour un maximum d'<strong>étoiles</strong>."
        },
        {
          sel: "#h-slots",
          title: "Stock (4 lots)",
          text: `${resIconHtml("wood", "ri ri-sm")} <strong>${resName("wood")}</strong> · ${resIconHtml("fish", "ri ri-sm")} <strong>${resName("fish")}</strong> · ${resIconHtml("stone", "ri ri-sm")} <strong>${resName("stone")}</strong>.<br/>Touchez <strong>2×</strong> un lot pour le défausser.`
        }
      ];

      if (viewType === "map") {
        const u = currentUniverse();
        const isXeno = u?.id === "xeno";
        const mapTitle = u?.label || u?.shortLabel || "Carte";
        const mapDesc = isXeno
          ? "Les 16 hexagones encerclent le <strong>Cœur Xéno</strong>. Les tuiles <strong>#1</strong> et <strong>#2</strong> pulsent."
          : `Les 16 hexagones forment le plateau de <strong>${escapeHtml(mapTitle)}</strong>. Les tuiles <strong>#1</strong> et <strong>#2</strong> pulsent.`;
        const actDesc = u?.hasCinematics
          ? "Choisissez <strong>Récolter</strong>, <strong>Développement</strong> ou <strong>Passer</strong>. Des <strong>surprises cinématiques</strong> s'éveillent en jouant !"
          : "Choisissez <strong>Récolter</strong>, <strong>Développement</strong> ou <strong>Passer</strong>.";
        return [
          ...base,
          {
            sel: "#map-viewport",
            title: mapTitle,
            text: mapDesc
          },
          {
            sel: "#map-choices-bar",
            title: "Actions",
            text: actDesc
          },
          {
            sel: ".map-toolbar",
            title: "Caméra",
            text: "Loupe : alterne le zoom entre les cartes jouables (#1, #2) et la vue complète."
          }
        ];
      }

      return [
        ...base,
        {
          sel: "#s-pills",
          title: "Filtres",
          text: "Triez les cartes par catégorie."
        },
        {
          sel: "#sssa-list .fil",
          title: "Carte",
          text: "<strong>1 action/manche</strong> : récolter ou évoluer."
        },
        {
          sel: "#b-action",
          title: "Manche",
          text: "Passez à la manche suivante."
        },
        {
          sel: "#b-settings",
          title: "Paramètres",
          text: "Changez de vue, sauvegardes ou mode."
        }
      ];
    }

    function openTour() {
      closeSettings();
      closeOrder();
      closeEvo();
      tourActive = true;
      tourIdx = tourSavedIdx[viewType] || 0;
      document.getElementById("tour-layer").classList.remove("hidden");
      document.getElementById("b-guide")?.classList.add("active");
      positionTour();
    }

    function closeTour(reset = false) {
      tourActive = false;
      tourSavedIdx[viewType] = reset ? 0 : tourIdx;
      if (reset) tourIdx = 0;
      document.getElementById("tour-layer").classList.add("hidden");
      document.getElementById("b-guide")?.classList.remove("active");
    }

    function stepTour(delta) {
      const steps = getTourSteps();
      const next = tourIdx + delta;
      if (next < 0) return;
      if (next >= steps.length) { closeTour(true); return; }
      tourIdx = next;
      tourSavedIdx[viewType] = tourIdx;
      positionTour();
    }

    function positionTour() {
      if (!tourActive) return;
      const steps = getTourSteps();
      if (tourIdx >= steps.length) tourIdx = steps.length - 1;
      const st = steps[tourIdx];
      const target = document.querySelector(st.sel);
      const spot = document.getElementById("tour-spot");
      const bubble = document.getElementById("tour-bubble");
      const arrow = document.getElementById("tour-arrow");

      document.getElementById("tour-step").textContent = `${tourIdx + 1} / ${steps.length}`;
      document.getElementById("tour-title").textContent = st.title;
      document.getElementById("tour-text").innerHTML = st.text;
      document.getElementById("tour-prev").disabled = tourIdx === 0;
      document.getElementById("tour-next").textContent = tourIdx === steps.length - 1 ? "Terminer ✓" : "Suivant →";

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 6;

      if (!target) {
        spot.style.display = "none";
        bubble.style.left = `${Math.max(12, (vw - bubble.offsetWidth) / 2)}px`;
        bubble.style.top = `${Math.max(12, (vh - bubble.offsetHeight) / 2)}px`;
        arrow.style.display = "none";
        return;
      }

      if (viewType === "sheet") {
        target.scrollIntoView({ behavior: "instant", block: "nearest" });
      }

      const r = target.getBoundingClientRect();
      if (!r || (r.width <= 0 && r.height <= 0)) {
        spot.style.display = "none";
        bubble.style.left = `${Math.max(12, (vw - bubble.offsetWidth) / 2)}px`;
        bubble.style.top = `${Math.max(12, (vh - bubble.offsetHeight) / 2)}px`;
        arrow.style.display = "none";
        return;
      }
      spot.style.display = "block";
      spot.style.left = `${Math.max(4, r.left - pad)}px`;
      spot.style.top = `${Math.max(4, r.top - pad)}px`;
      spot.style.width = `${Math.min(vw - 8, r.width + pad * 2)}px`;
      spot.style.height = `${Math.min(vh - 8, r.height + pad * 2)}px`;

      const bw = bubble.offsetWidth;
      const bh = bubble.offsetHeight;
      const spaceBelow = vh - r.bottom;
      const spaceAbove = r.top;
      const placeBelow = spaceBelow >= bh + 22 || spaceBelow >= spaceAbove;

      let top = placeBelow ? r.bottom + 16 : r.top - bh - 16;
      top = Math.max(12, Math.min(vh - bh - 12, top));

      let left = r.left + r.width / 2 - bw / 2;
      left = Math.max(12, Math.min(vw - bw - 12, left));

      bubble.style.left = `${left}px`;
      bubble.style.top = `${top}px`;

      arrow.style.display = "block";
      arrow.className = `tour-arrow ${placeBelow ? "top" : "bottom"}`;
      const arrowLeft = Math.max(20, Math.min(bw - 34, r.left + r.width / 2 - left - 7));
      arrow.style.left = `${arrowLeft}px`;
    }

    window.addEventListener("resize", () => {
      invalidateMapMetrics();
      if (viewType === "map" && !isUniversePreviewing()) {
        if (mapGL && mapGL.active) mapGL.resize();
        const nextOrient = detectMapOrient();
        if (nextOrient !== mapOrient) {
          renderMapWorld();
          focusChoices(false);
        } else {
          updateMapBounds();
          applyMapCamera(false);
        }
      }
      if (tourActive) positionTour();
    });
    const WAKELOCK_STORAGE_KEY = "sssa_wakelock_v1";
    let wakeLockEnabled = true;
    let wakeLockSentinel = null;
    let wakeLockRequesting = false;

    function isWakeLockSupported() {
      return typeof navigator !== "undefined" && Boolean(navigator.wakeLock && typeof navigator.wakeLock.request === "function");
    }

    function renderWakeLockUi() {
      const btn = document.getElementById("opt-wakelock");
      const meta = document.getElementById("settings-wakelock-meta");
      const supported = isWakeLockSupported();
      if (btn) {
        btn.disabled = !supported;
        const on = supported && wakeLockEnabled;
        btn.classList.toggle("on", on);
        btn.textContent = on ? "ON" : "OFF";
      }
      if (meta) {
        if (!supported) meta.textContent = "Non supporté (HTTPS requis)";
        else if (!wakeLockEnabled) meta.textContent = "Désactivé · mise en veille normale";
        else if (wakeLockSentinel) meta.textContent = "Actif · écran maintenu allumé";
        else meta.textContent = "Prêt · actif dès interaction";
      }
    }

    function requestWakeLock() {
      if (!wakeLockEnabled || !isWakeLockSupported() || wakeLockSentinel || wakeLockRequesting) return Promise.resolve(false);
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return Promise.resolve(false);
      wakeLockRequesting = true;
      let p;
      try {
        p = navigator.wakeLock.request("screen");
      } catch (_) {
        wakeLockRequesting = false;
        renderWakeLockUi();
        return Promise.resolve(false);
      }
      return Promise.resolve(p).then((sentinel) => {
        wakeLockRequesting = false;
        if (!sentinel) {
          renderWakeLockUi();
          return false;
        }
        if (!wakeLockEnabled || (typeof document !== "undefined" && document.visibilityState === "hidden")) {
          try { Promise.resolve(sentinel.release?.()).catch(() => {}); } catch (_) {}
          renderWakeLockUi();
          return false;
        }
        wakeLockSentinel = sentinel;
        sentinel.addEventListener?.("release", () => {
          if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
          renderWakeLockUi();
        });
        renderWakeLockUi();
        return true;
      }).catch(() => {
        wakeLockRequesting = false;
        renderWakeLockUi();
        return false;
      });
    }

    function releaseWakeLock() {
      const s = wakeLockSentinel;
      wakeLockSentinel = null;
      if (s && typeof s.release === "function") {
        try { Promise.resolve(s.release()).catch(() => {}); } catch (_) {}
      }
      renderWakeLockUi();
    }

    function setWakeLockEnabled(on) {
      wakeLockEnabled = !!on;
      try { localStorage.setItem(WAKELOCK_STORAGE_KEY, wakeLockEnabled ? "1" : "0"); } catch (_) {}
      if (wakeLockEnabled) requestWakeLock();
      else releaseWakeLock();
      renderWakeLockUi();
    }

    function toggleWakeLock() {
      setWakeLockEnabled(!wakeLockEnabled);
    }

    const HEX_STATUS_ICONS_KEY = "sssa_hex_status_icons_v1";
    let showHexStatusIcons = true;

    function renderHexStatusIconsUi() {
      const btn = document.getElementById("opt-hex-icons");
      if (!btn) return;
      btn.classList.toggle("on", showHexStatusIcons);
      btn.textContent = showHexStatusIcons ? "ON" : "OFF";
    }

    function setShowHexStatusIcons(on) {
      showHexStatusIcons = !!on;
      try { localStorage.setItem(HEX_STATUS_ICONS_KEY, showHexStatusIcons ? "1" : "0"); } catch (_) {}
      renderHexStatusIconsUi();
      if (G) renderMapWorld();
    }

    function toggleHexStatusIcons() {
      setShowHexStatusIcons(!showHexStatusIcons);
    }

    function initHexStatusIcons() {
      try {
        const stored = localStorage.getItem(HEX_STATUS_ICONS_KEY);
        if (stored === "0") showHexStatusIcons = false;
        else if (stored === "1") showHexStatusIcons = true;
        else showHexStatusIcons = true;
      } catch (_) {
        showHexStatusIcons = true;
      }
      renderHexStatusIconsUi();
    }

    function initWakeLock() {
      try {
        const stored = localStorage.getItem(WAKELOCK_STORAGE_KEY);
        if (stored === "0") wakeLockEnabled = false;
        else if (stored === "1") wakeLockEnabled = true;
        else wakeLockEnabled = true;
      } catch (_) {
        wakeLockEnabled = true;
      }
      renderWakeLockUi();
      if (wakeLockEnabled) requestWakeLock();
    }

    let mobileBackArmed = false;
    let backRearmTimer = null;
    let backExitHintActive = false;

    function closeTopOverlay() {
      const isVis = (id) => {
        const el = document.getElementById(id);
        return Boolean(el && !el.classList.contains("hidden"));
      };
      if (isVis("enter-scene-bg")) { closeEnterScene(); return true; }
      if (typeof cinemaActive !== "undefined" && cinemaActive && typeof closeXenoCinema === "function") { closeXenoCinema(); return true; }
      if (tourActive) { closeTour(); return true; }
      if (isVis("coop-envoi-modal") && typeof closeCoopEnvoiModal === "function") { closeCoopEnvoiModal(); return true; }
      if (isVis("coop-modal") && typeof closeCoopModal === "function") { closeCoopModal(); return true; }
      if (isVis("xeno-codex-modal") && typeof closeXenoCodex === "function") { closeXenoCodex(); return true; }
      if (isVis("variant-modal")) { closeVariantModal(); return true; }
      if (isVis("camp-modal")) { closeCampaignModal(campModalMode === "intro"); return true; }
      if (isVis("evo-modal")) { closeEvo(); return true; }
      if (isVis("hud-zoom-modal")) { closeHudZoom(); return true; }
      if (isVis("order-modal")) { closeOrder(); return true; }
      if (isVis("settings-modal")) { closeSettings(); return true; }
      if (isVis("map-drawer-bg")) { closeMapDrawer(); return true; }
      if (pendingDiscardIdx !== null) { clearPendingDiscard(true); return true; }
      return false;
    }

    function armMobileBackGuard() {
      if (typeof history === "undefined" || typeof history.pushState !== "function") return false;
      try {
        if (history.state && history.state.sssaGuard) return true;
        if (typeof history.replaceState === "function" && !(history.state && history.state.sssaBase)) {
          const baseState = (history.state && typeof history.state === "object")
            ? { ...history.state, sssaBase: true }
            : { sssaBase: true };
          history.replaceState(baseState, "");
        }
        history.pushState({ sssaGuard: true }, "");
        return true;
      } catch (_) {
        return false;
      }
    }

    function rearmBackGuardOnInteraction() {
      if (!backRearmTimer && !backExitHintActive) return;
      if (backRearmTimer) {
        clearTimeout(backRearmTimer);
        backRearmTimer = null;
      }
      if (backExitHintActive) {
        backExitHintActive = false;
        hideLiveBanner();
      }
      armMobileBackGuard();
    }

    function handleMobileBackPopstate(e) {
      if (e && e.state && e.state.sssaGuard) return;
      if (closeTopOverlay()) {
        if (backRearmTimer) {
          clearTimeout(backRearmTimer);
          backRearmTimer = null;
        }
        if (backExitHintActive) {
          backExitHintActive = false;
          hideLiveBanner();
        }
        armMobileBackGuard();
        return;
      }
      if (G && !G.over && !isUniversePreviewing() && (G.saveSlotId || G.campSaveId)) {
        persistActiveRun();
      }
      backExitHintActive = true;
      showLiveBanner("Appuyez encore sur Retour pour quitter", "");
      if (backRearmTimer) clearTimeout(backRearmTimer);
      backRearmTimer = setTimeout(() => {
        backRearmTimer = null;
        backExitHintActive = false;
        armMobileBackGuard();
      }, 2400);
    }

    function initMobileBackHandler() {
      if (mobileBackArmed) {
        armMobileBackGuard();
        return;
      }
      mobileBackArmed = true;
      armMobileBackGuard();
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("popstate", handleMobileBackPopstate);
      }
    }

    window.addEventListener("keydown", (e) => {
      rearmBackGuardOnInteraction();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        const anyBlocking =
          document.querySelector(".modal-bg:not(.hidden)") !== null ||
          !document.getElementById("map-drawer-bg")?.classList.contains("hidden") ||
          !document.getElementById("enter-scene-bg")?.classList.contains("hidden") ||
          !document.getElementById("tour-layer")?.classList.contains("hidden") ||
          Boolean(cinemaActive);
        if (undoStack.length > 0 && G && !anyBlocking) {
          e.preventDefault();
          undoLastAction();
          return;
        }
      }
      if (e.key === "Escape") {
        closeTopOverlay();
        return;
      }
      if (!tourActive) return;
      if (e.key === "ArrowRight" || e.key === "Enter") stepTour(1);
      else if (e.key === "ArrowLeft") stepTour(-1);
    });

    document.addEventListener("pointerdown", (e) => {
      rearmBackGuardOnInteraction();
      if (wakeLockEnabled && !wakeLockSentinel && !wakeLockRequesting) requestWakeLock();
      if (pendingDiscardIdx !== null && !e.target.closest?.("#h-slots")) {
        clearPendingDiscard(true);
      }
    });

    document.getElementById("b-coop").addEventListener("click", () => openCoopModal());
    document.getElementById("s-map").addEventListener("click", () => {
      viewType = "map";
      closeSettings();
      syncViews();
      focusChoices(false);
    });
    document.getElementById("s-sheet").addEventListener("click", () => {
      viewType = "sheet";
      closeSettings();
      syncViews();
    });
    document.getElementById("b-guide").addEventListener("click", () => { if (tourActive) closeTour(); else openTour(); });

    document.getElementById("b-action").addEventListener("click", () => {
      if (G.over) {
        if (isCoopMode(G)) openCoopModal();
        else openVariantModal();
        return;
      }
      nextRound();
    });

    document.getElementById("opt-discovery").addEventListener("click", () => {
      draftConfig.discoveryMode = !(draftConfig.discoveryMode !== false);
      renderVariantModal();
    });
    function setUniverse(nextId, opts = {}) {
      clearPendingFocusTimer();
      const targetId = typeof window.SSSA_NORMALIZE_UNIVERSE === "function"
        ? window.SSSA_NORMALIZE_UNIVERSE(nextId)
        : "island";
      if (targetId === activeUniverseId && !opts.force) {
        if (opts.openNewGame && typeof openVariantModal === "function") openVariantModal();
        return false;
      }
      // Save current solo run before switching (skip during modal preview)
      const isModalSwitch = !!(opts.openNewGame || opts.previewOnly);
      if (!isModalSwitch && G && !G.over && !isCoopMode(G) && !isUniversePreviewing() && (G.saveSlotId || G.campSaveId)) {
        persistActiveRun();
      }
      if (!isModalSwitch && !opts.silent) {
        try { localStorage.setItem(UNIVERSE_STORAGE_KEY, targetId); } catch (_) {}
      }

      syncUniverseBindings(targetId);

      // Reload per-universe saves
      campaignStore = loadCampaignStore();
      syncCampaignStatePointer();
      if (typeof coopSyncUniverseState === "function") coopSyncUniverseState();

      if (isModalSwitch) {
        // Previewing another universe in Nouvelle partie: do NOT wipe live streamer caches or start downloading yet
        if (typeof renderSettingsCinemaMeta === "function") renderSettingsCinemaMeta();
        if (typeof renderSettingsOfflineMeta === "function") renderSettingsOfflineMeta();
        if (window.SSSA_VERSION_MANAGER && typeof window.SSSA_VERSION_MANAGER.mount === "function") {
          window.SSSA_VERSION_MANAGER.mount();
        }
        if (opts.openNewGame && typeof openVariantModal === "function") {
          openVariantModal();
        } else if (opts.previewOnly) {
          renderSettingsCampaignMeta();
          renderSettingsSlotsList();
        }
        return true;
      }

      // Full universe switch: invalidate in-flight stream callbacks, clear caches & transient overlays
      streamGen++;
      if (typeof resetCinematicsRuntime === "function") resetCinematicsRuntime();
      if (mapGL && typeof mapGL.resetTransientState === "function") mapGL.resetTransientState();
      tileTierReady.clear();
      cardTierReady.clear();
      evoTileTierReady.clear();
      evoCardTierReady.clear();
      ambientReady.clear();
      failedAssetUrls.clear();
      evoRevealTileAnims.clear();
      evoRevealCardAnims.clear();
      streamQueue.length = 0;
      streamQueuedKeys.clear();
      invalidateMapMetrics();
      activeSheetCardId = null;
      selectedMapCardId = null;

      initDiscoverySetting();
      initSpriteQuality();
      if (typeof renderSettingsCinemaMeta === "function") renderSettingsCinemaMeta();
      if (typeof renderSettingsOfflineMeta === "function") renderSettingsOfflineMeta();

      // Reset draftConfig / gameConfig for new universe's types
      const nextCfg = {
        ...gameConfig,
        discoveryMode,
        catType: CAT_TYPES[0],
        selectedChars: PERSO_TYPES.slice(0, 3),
        campaignTypes: [],
        startCardKey: "auto"
      };
      gameConfig = nextCfg;
      draftConfig = { ...nextCfg };

      if (opts.silent) {
        return true;
      }

      // Boot into the target universe's last active slot or a fresh game
      const lastId = getLastPlayedSlotId();
      const save = lastId ? getCampaignSaveById(lastId) : null;
      if (save?.activeRun && Array.isArray(save.activeRun.cards) && save.activeRun.cards.length) {
        resumeSaveSlot(save.id, false);
      } else {
        const emptyIdx = campaignStore.slots.findIndex(s => !s || !s.activeRun?.cards?.length);
        const startSid = CAMP_SLOT_IDS[emptyIdx >= 0 ? emptyIdx : 0];
        initGame(gameConfig, { saveSlotId: startSid });
      }
      scheduleProgressiveStream();
      if (window.SSSA_VERSION_MANAGER && typeof window.SSSA_VERSION_MANAGER.mount === "function") {
        window.SSSA_VERSION_MANAGER.mount();
      }
      if (opts.openNewGame && typeof openVariantModal === "function") {
        openVariantModal();
      }
      return true;
    }
    window.SSSA_SET_UNIVERSE = setUniverse;
    window.SSSA_GET_UNIVERSE = () => activeUniverseId;

    function bootGame() {
      const lastId = getLastPlayedSlotId();
      const save = lastId ? getCampaignSaveById(lastId) : null;
      if (save?.activeRun && Array.isArray(save.activeRun.cards) && save.activeRun.cards.length) {
        resumeSaveSlot(save.id, false);
      } else {
        const emptyIdx = campaignStore.slots.findIndex(s => !s || !s.activeRun?.cards?.length);
        const startSid = CAMP_SLOT_IDS[emptyIdx >= 0 ? emptyIdx : 0];
        initGame(gameConfig, { saveSlotId: startSid });
      }
      preloadLagoonSprites();
      updateFullscreenBtn();
      updateUndoButton();
      // Auto-open coop join modal if URL contains ?room=CODE
      try {
        const params = new URLSearchParams(location.search || "");
        const rParam = params.get("room");
        if (rParam && window.SSSA_COOP) {
          const code = window.SSSA_COOP.normalizeRoomId(rParam);
          if (code.length >= 4) {
            coopUiState.tab = "join";
            coopUiState.joinCode = code;
            openCoopModal("join");
          }
        } else if (params.get("new") === "1") {
          openVariantModal();
          try { if (history && history.replaceState) history.replaceState({}, "", location.pathname); } catch (_) {}
        }
      } catch (_) {}
      initHexStatusIcons();
      initWakeLock();
      initMobileBackHandler();
    }

    window.addEventListener("pagehide", () => {
      releaseWakeLock();
      if (G && !G.over && !isUniversePreviewing() && (G.saveSlotId || G.campSaveId)) persistActiveRun();
    });
    window.addEventListener("pageshow", () => {
      if (backRearmTimer) {
        clearTimeout(backRearmTimer);
        backRearmTimer = null;
      }
      if (backExitHintActive) {
        backExitHintActive = false;
        hideLiveBanner();
      }
      armMobileBackGuard();
      if (wakeLockEnabled && document.visibilityState === "visible") requestWakeLock();
    });
    document.addEventListener("visibilitychange", () => {
      if (mapGL && mapGL.active) {
        mapGL.setPaused(document.visibilityState === "hidden" || viewType !== "map");
      }
      if (document.visibilityState === "hidden") {
        releaseWakeLock();
        if (G && !G.over && !isUniversePreviewing() && (G.saveSlotId || G.campSaveId)) {
          persistActiveRun();
        }
      } else if (document.visibilityState === "visible" && wakeLockEnabled) {
        requestWakeLock();
      }
    });
    window.addEventListener("storage", (e) => {
      if (e.key === CAMPAIGN_SAVES_KEY) {
        campaignStore = loadCampaignStore();
        syncCampaignStatePointer();
        refreshCampaignUIs();
      }
    });


