// Illustrations SVG explicites et dédiées pour chacune des 64 cartes de « 3 Choix — Le Conseil de l'Abri »
// Partagé entre le mini-jeu 3choix et le système intégré du Donjon / Abri Souterrain.
(function () {
  function sanitizeId(raw) {
    return String(raw || "card").replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  function renderAtmosphere(bgKey, accent, gradId) {
    const palettes = {
      ash: ["#334155", "#111827", "#0b1120"],
      acid: ["#1a2e1a", "#0f1e14", "#09120c"],
      ether: ["#312e81", "#1e1b4b", "#0b0f24"],
      tunnel: ["#292524", "#1c1917", "#0c0a09"],
      shelter: ["#1e293b", "#0f172a", "#070b14"],
      alert: ["#451a1a", "#1f1016", "#0b0910"],
      warm: ["#451a03", "#1f1610", "#0d0a08"],
      ice: ["#0c4a6e", "#082f49", "#061523"],
      dawn: ["#78350f", "#1e293b", "#0f172a"],
    };
    const [topCol, midCol, botCol] = palettes[bgKey] || [accent, "#11162e", "#090d16"];
    let backdrop = "";
    if (bgKey === "ash" || bgKey === "acid") {
      backdrop = `
        <path d="M0 108 Q90 88 180 104 T360 98 T520 106 L520 140 L0 140 Z" fill="rgba(9,13,22,0.55)" />
        <g opacity="0.22" fill="#cbd5e1">
          <circle cx="52" cy="24" r="2.2" /><circle cx="118" cy="42" r="1.8" /><circle cx="195" cy="18" r="2.4" />
          <circle cx="330" cy="28" r="2" /><circle cx="412" cy="46" r="2.2" /><circle cx="478" cy="20" r="1.8" />
        </g>`;
    } else if (bgKey === "tunnel") {
      backdrop = `
        <path d="M0 0 L520 0 L520 34 Q420 14 340 30 Q260 10 180 28 Q90 12 0 32 Z" fill="#0c0a09" opacity="0.72" />
        <path d="M0 116 Q130 102 260 118 T520 112 L520 140 L0 140 Z" fill="#090807" opacity="0.82" />`;
    } else if (bgKey === "shelter") {
      backdrop = `
        <g stroke="rgba(148,163,184,0.14)" stroke-width="2">
          <line x1="80" y1="0" x2="80" y2="140" />
          <line x1="440" y1="0" x2="440" y2="140" />
          <line x1="0" y1="112" x2="520" y2="112" />
        </g>
        <rect x="0" y="112" width="520" height="28" fill="rgba(9,13,22,0.6)" />`;
    } else if (bgKey === "ether") {
      backdrop = `
        <g opacity="0.32" fill="#c4b5fd">
          <circle cx="88" cy="30" r="2.2" /><circle cx="148" cy="70" r="1.8" />
          <circle cx="384" cy="26" r="2.4" /><circle cx="448" cy="64" r="2" />
        </g>
        <path d="M0 112 Q140 94 260 110 T520 105 L520 140 L0 140 Z" fill="rgba(10,8,24,0.65)" />`;
    } else if (bgKey === "dawn") {
      backdrop = `
        <circle cx="260" cy="96" r="56" fill="#fbbf24" opacity="0.22" />
        <path d="M0 110 Q140 88 260 104 T520 98 L520 140 L0 140 Z" fill="rgba(15,23,42,0.58)" />`;
    } else {
      backdrop = `<path d="M0 112 Q130 96 260 110 T520 106 L520 140 L0 140 Z" fill="rgba(9,13,22,0.58)" />`;
    }
    return `
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${topCol}" />
          <stop offset="55%" stop-color="${midCol}" />
          <stop offset="100%" stop-color="${botCol}" />
        </linearGradient>
      </defs>
      <rect width="520" height="140" fill="url(#${gradId})" />
      <ellipse cx="260" cy="64" rx="185" ry="52" fill="${accent}" opacity="0.16" />
      ${backdrop}
    `;
  }

  const SCENES = {
    c01_kaiju_sieste: {
      bg: "ash",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="120" y="96" width="280" height="32" rx="6" fill="#475569" />
          <ellipse cx="260" cy="78" rx="115" ry="34" fill="#16a34a" />
          <polygon points="180,48 196,26 212,46" fill="#4ade80" />
          <polygon points="222,42 240,18 256,42" fill="#4ade80" />
          <polygon points="266,42 284,20 300,44" fill="#4ade80" />
          <circle cx="354" cy="70" r="24" fill="#22c55e" />
          <path d="M344 66 Q352 72 360 66" fill="none" stroke="#0f172a" stroke-width="3" />
          <path d="M366 78 Q376 74 374 84" fill="#f87171" />
        </g>
        <text x="392" y="42" fill="#fde047" font-size="20" font-weight="900">Zzz</text>
        <text x="424" y="26" fill="#fef08a" font-size="14" font-weight="900">z</text>` ,
    },
    c02_ovni_creneau: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="160" y="96" width="200" height="30" rx="6" fill="#334155" />
          <rect x="180" y="104" width="160" height="10" rx="2" fill="#0f172a" />
          <ellipse cx="260" cy="68" rx="92" ry="22" fill="#94a3b8" />
          <path d="M210 60 Q260 16 310 60 Z" fill="#38bdf8" />
          <circle cx="204" cy="70" r="6" fill="#fde047" />
          <circle cx="260" cy="74" r="6" fill="#4ade80" />
          <circle cx="316" cy="70" r="6" fill="#f472b6" />
          <rect x="336" y="30" width="44" height="38" rx="4" fill="#fef08a" transform="rotate(8 358 49)" />
          <line x1="344" y1="44" x2="372" y2="44" stroke="#0f172a" stroke-width="2.5" />
          <line x1="344" y1="54" x2="366" y2="54" stroke="#0f172a" stroke-width="2.5" />
        </g>` ,
    },
    c03_zombies_veganes: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="170" cy="56" r="16" fill="#86efac" />
          <path d="M150 124 L156 76 L184 76 L190 124 Z" fill="#334155" />
          <circle cx="256" cy="50" r="18" fill="#4ade80" />
          <path d="M234 124 L240 72 L272 72 L278 124 Z" fill="#1e293b" />
          <circle cx="342" cy="58" r="15" fill="#86efac" />
          <path d="M324 124 L330 78 L354 78 L360 124 Z" fill="#475569" />
          <circle cx="250" cy="48" r="3" fill="#0f172a" /><circle cx="262" cy="48" r="3" fill="#0f172a" />
          <circle cx="312" cy="84" r="14" fill="#22c55e" />
          <path d="M306 72 Q312 60 318 72" fill="#86efac" />
          <rect x="192" y="20" width="128" height="24" rx="6" fill="#fef3c7" />
          <text x="256" y="37" text-anchor="middle" fill="#166534" font-size="13" font-weight="900" stroke="none">CHOU KALE !</text>
        </g>` ,
    },
    c04_satellite_avis: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="110" y="34" width="76" height="36" rx="4" fill="#1d4ed8" />
          <rect x="334" y="34" width="76" height="36" rx="4" fill="#1d4ed8" />
          <rect x="206" y="24" width="108" height="58" rx="10" fill="#64748b" />
          <circle cx="260" cy="52" r="14" fill="#ef4444" />
          <polygon points="254,68 266,68 280,136 240,136" fill="#f87171" opacity="0.55" stroke="none" />
          <text x="260" y="114" text-anchor="middle" fill="#fde047" font-size="22" font-weight="900" stroke="#0f172a" stroke-width="1">★★★★★</text>
        </g>` ,
    },
    c05_dragon_loyer: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M120 126 Q144 44 210 40 Q254 40 264 78 L214 96 L190 126 Z" fill="#dc2626" />
          <polygon points="164,42 152,16 184,34" fill="#fbbf24" />
          <polygon points="196,38 192,14 214,34" fill="#fbbf24" />
          <circle cx="212" cy="58" r="10" fill="#fef3c7" />
          <circle cx="236" cy="58" r="10" fill="#fef3c7" />
          <line x1="222" y1="58" x2="226" y2="58" stroke="#0f172a" stroke-width="3" />
          <circle cx="212" cy="58" r="3" fill="#0f172a" /><circle cx="236" cy="58" r="3" fill="#0f172a" />
          <rect x="306" y="30" width="96" height="86" rx="6" fill="#fef3c7" />
          <text x="354" y="56" text-anchor="middle" fill="#b91c1c" font-size="15" font-weight="900" stroke="none">LOYER</text>
          <line x1="322" y1="72" x2="386" y2="72" stroke="#475569" stroke-width="3" />
          <line x1="322" y1="88" x2="376" y2="88" stroke="#475569" stroke-width="3" />
        </g>` ,
    },
    c06_grille_pain_empereur: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="190" y="50" width="140" height="62" rx="14" fill="#cbd5e1" />
          <rect x="210" y="32" width="40" height="22" rx="4" fill="#d97706" />
          <rect x="270" y="32" width="40" height="22" rx="4" fill="#d97706" />
          <polygon points="222,34 236,12 260,26 284,12 298,34" fill="#fbbf24" />
          <rect x="180" y="108" width="160" height="18" rx="9" fill="#334155" />
          <circle cx="204" cy="117" r="6" fill="#94a3b8" /><circle cx="260" cy="117" r="6" fill="#94a3b8" /><circle cx="316" cy="117" r="6" fill="#94a3b8" />
          <path d="M232 76 L248 82 M288 76 L272 82" stroke="#ef4444" stroke-width="4" stroke-linecap="round" />
        </g>` ,
    },
    c07_trex_audit: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M140 124 L164 56 Q180 26 238 28 L272 44 L264 68 L224 68 L236 124 Z" fill="#15803d" />
          <circle cx="222" cy="44" r="5" fill="#fef08a" />
          <polygon points="196,74 212,74 216,114 204,124 192,114" fill="#ef4444" />
          <rect x="292" y="42" width="84" height="76" rx="6" fill="#d97706" />
          <rect x="304" y="54" width="60" height="54" rx="3" fill="#fef3c7" />
          <path d="M314 70 L322 78 L336 62" fill="none" stroke="#16a34a" stroke-width="4" />
          <line x1="314" y1="92" x2="354" y2="92" stroke="#475569" stroke-width="3" />
        </g>` ,
    },
    c08_portail_chaises: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="170" cy="70" rx="52" ry="56" fill="#7c3aed" />
          <ellipse cx="170" cy="70" rx="34" ry="38" fill="#c084fc" />
          <g transform="translate(260,34) rotate(18)">
            <rect x="0" y="0" width="38" height="10" rx="3" fill="#38bdf8" />
            <rect x="0" y="18" width="44" height="8" rx="3" fill="#0284c7" />
            <line x1="6" y1="26" x2="0" y2="54" stroke="#cbd5e1" stroke-width="4" />
            <line x1="38" y1="26" x2="44" y2="54" stroke="#cbd5e1" stroke-width="4" />
          </g>
          <g transform="translate(350,62) rotate(-22)">
            <rect x="0" y="0" width="38" height="10" rx="3" fill="#fbbf24" />
            <rect x="0" y="18" width="44" height="8" rx="3" fill="#d97706" />
            <line x1="6" y1="26" x2="0" y2="54" stroke="#cbd5e1" stroke-width="4" />
            <line x1="38" y1="26" x2="44" y2="54" stroke="#cbd5e1" stroke-width="4" />
          </g>
        </g>` ,
    },
    c09_pigeons_telepathes: {
      bg: "ash",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="84" rx="64" ry="36" fill="#64748b" />
          <circle cx="304" cy="48" r="22" fill="#94a3b8" />
          <polygon points="324,44 344,50 324,56" fill="#fbbf24" />
          <circle cx="310" cy="44" r="5" fill="#e879f9" />
          <path d="M210 74 Q170 48 190 96 Z" fill="#475569" />
        </g>
        <g fill="none" stroke="#e879f9" stroke-width="3" stroke-linecap="round">
          <path d="M336 28 Q354 40 336 52" /><path d="M352 20 Q376 40 352 60" />
          <path d="M276 24 Q260 36 276 48" />
        </g>` ,
    },
    c10_squelettes_syndicat: {
      bg: "tunnel",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="176" cy="64" r="18" fill="#f8fafc" />
          <path d="M154 54 Q176 28 198 54 Z" fill="#fbbf24" />
          <circle cx="170" cy="64" r="4" fill="#0f172a" /><circle cx="182" cy="64" r="4" fill="#0f172a" />
          <rect x="164" y="84" width="24" height="38" rx="4" fill="#e2e8f0" />
          <circle cx="260" cy="60" r="20" fill="#f8fafc" />
          <path d="M236 50 Q260 22 284 50 Z" fill="#fbbf24" />
          <circle cx="253" cy="60" r="4.5" fill="#0f172a" /><circle cx="267" cy="60" r="4.5" fill="#0f172a" />
          <rect x="246" y="82" width="28" height="40" rx="4" fill="#e2e8f0" />
          <rect x="318" y="36" width="96" height="44" rx="5" fill="#fef3c7" />
          <rect x="362" y="80" width="8" height="42" fill="#78350f" />
          <text x="366" y="63" text-anchor="middle" fill="#b91c1c" font-size="14" font-weight="900" stroke="none">CASQUES !</text>
        </g>` ,
    },
    c11_ver_distributeur: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M74 126 Q110 24 220 34 Q330 44 370 126" fill="none" stroke="#d97706" stroke-width="34" stroke-linecap="round" />
          <path d="M74 126 Q110 24 220 34 Q330 44 370 126" fill="none" stroke="#f59e0b" stroke-width="24" stroke-linecap="round" />
          <rect x="196" y="54" width="128" height="68" rx="8" fill="#334155" transform="rotate(-12 260 88)" />
          <rect x="216" y="68" width="44" height="32" rx="4" fill="#38bdf8" transform="rotate(-12 260 88)" />
          <circle cx="388" cy="54" r="22" fill="#b45309" />
          <circle cx="388" cy="54" r="12" fill="#7f1d1d" />
        </g>` ,
    },
    c12_cactus_marcheurs: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="148" y="36" width="32" height="72" rx="16" fill="#22c55e" />
          <rect x="124" y="56" width="26" height="16" rx="8" fill="#22c55e" />
          <rect x="178" y="50" width="26" height="16" rx="8" fill="#22c55e" />
          <line x1="156" y1="108" x2="148" y2="128" stroke="#15803d" stroke-width="6" />
          <line x1="172" y1="108" x2="180" y2="128" stroke="#15803d" stroke-width="6" />
          <rect x="244" y="26" width="36" height="80" rx="18" fill="#16a34a" />
          <circle cx="255" cy="50" r="3.5" fill="#0f172a" /><circle cx="269" cy="50" r="3.5" fill="#0f172a" />
          <line x1="254" y1="106" x2="246" y2="128" stroke="#15803d" stroke-width="6" />
          <line x1="270" y1="106" x2="282" y2="128" stroke="#15803d" stroke-width="6" />
          <rect x="342" y="40" width="32" height="68" rx="16" fill="#4ade80" />
          <line x1="350" y1="108" x2="344" y2="128" stroke="#15803d" stroke-width="6" />
          <line x1="366" y1="108" x2="374" y2="128" stroke="#15803d" stroke-width="6" />
        </g>` ,
    },
    c13_rats_bourse: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="230" y="22" width="184" height="84" rx="8" fill="#0f172a" />
          <polyline points="246,86 278,66 308,76 346,42 396,36" fill="none" stroke="#4ade80" stroke-width="4" />
          <circle cx="144" cy="54" r="18" fill="#94a3b8" />
          <circle cx="128" cy="36" r="10" fill="#f472b6" /><circle cx="160" cy="36" r="10" fill="#f472b6" />
          <path d="M120 124 L128 74 L160 74 L168 124 Z" fill="#1e293b" />
          <polygon points="140,74 148,74 150,104 144,112 138,104" fill="#fbbf24" />
        </g>` ,
    },
    c14_lune_bavarde: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="136" cy="46" r="30" fill="#c026d3" />
          <polygon points="220,122 254,54 316,58 340,122" fill="#64748b" />
          <circle cx="268" cy="80" r="6" fill="#fef08a" /><circle cx="298" cy="80" r="6" fill="#fef08a" />
          <ellipse cx="284" cy="102" rx="14" ry="8" fill="#0f172a" />
          <rect x="336" y="20" width="124" height="36" rx="10" fill="#fef3c7" />
          <text x="398" y="43" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="900" stroke="none">MOCHE TON MUR !</text>
        </g>` ,
    },
    c15_voyageur_amnese: {
      bg: "ice",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="70" r="50" fill="#38bdf8" opacity="0.25" stroke="none" />
          <circle cx="260" cy="52" r="18" fill="#e2e8f0" />
          <rect x="246" y="44" width="28" height="10" rx="5" fill="#0ea5e9" />
          <path d="M232 124 L240 74 L280 74 L288 124 Z" fill="#cbd5e1" />
          <text x="320" y="54" fill="#fde047" font-size="34" font-weight="900">?</text>
          <text x="180" y="64" fill="#38bdf8" font-size="26" font-weight="900">?</text>
        </g>` ,
    },
    c16_chevaliers_donjon: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="164" y="34" width="44" height="44" rx="10" fill="#94a3b8" />
          <rect x="174" y="52" width="24" height="8" rx="2" fill="#0f172a" />
          <path d="M156 124 L164 80 L208 80 L216 124 Z" fill="#64748b" />
          <line x1="216" y1="90" x2="264" y2="30" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round" />
          <rect x="304" y="38" width="44" height="44" rx="10" fill="#cbd5e1" />
          <rect x="314" y="56" width="24" height="8" rx="2" fill="#0f172a" />
          <path d="M296 124 L304 84 L348 84 L356 124 Z" fill="#475569" />
          <polygon points="186,34 196,12 206,34" fill="#ef4444" />
        </g>` ,
    },
    c17_trou_noir_poche: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="70" r="46" fill="#7c3aed" opacity="0.35" stroke="none" />
          <circle cx="260" cy="70" r="28" fill="#020617" stroke="#c084fc" stroke-width="4" />
          <rect x="142" y="42" width="42" height="32" rx="4" fill="#fbbf24" transform="rotate(24 163 58)" />
          <rect x="348" y="48" width="24" height="44" rx="6" fill="#38bdf8" transform="rotate(-32 360 70)" />
          <line x1="196" y1="62" x2="226" y2="68" stroke="#c084fc" stroke-width="3" stroke-dasharray="5 4" />
          <line x1="330" y1="68" x2="296" y2="70" stroke="#c084fc" stroke-width="3" stroke-dasharray="5 4" />
        </g>` ,
    },
    c18_cone_sacre: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="64" r="48" fill="#fb923c" opacity="0.25" stroke="none" />
          <rect x="210" y="106" width="100" height="16" rx="4" fill="#ea580c" />
          <polygon points="228,106 252,24 268,24 292,106" fill="#f97316" />
          <polygon points="238,78 282,78 276,60 244,60" fill="#f8fafc" />
          <circle cx="144" cy="78" r="12" fill="#fbbf24" />
          <path d="M128 124 L134 92 L154 92 L160 124 Z" fill="#ea580c" />
          <circle cx="376" cy="78" r="12" fill="#fbbf24" />
          <path d="M360 124 L366 92 L386 92 L392 124 Z" fill="#ea580c" />
        </g>` ,
    },
    c19_kraken_nuages: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="40" rx="120" ry="26" fill="#334155" />
          <path d="M224 52 Q260 10 296 52 Z" fill="#a855f7" />
          <circle cx="248" cy="46" r="5" fill="#fde047" /><circle cx="272" cy="46" r="5" fill="#fde047" />
          <path d="M230 56 Q200 92 220 124" fill="none" stroke="#c084fc" stroke-width="8" stroke-linecap="round" />
          <path d="M260 58 Q260 94 252 124" fill="none" stroke="#c084fc" stroke-width="8" stroke-linecap="round" />
          <path d="M290 56 Q320 92 300 124" fill="none" stroke="#c084fc" stroke-width="8" stroke-linecap="round" />
          <polyline points="170,56 154,84 170,92 152,120" fill="none" stroke="#fde047" stroke-width="4" />
          <polyline points="350,56 366,84 350,92 368,120" fill="none" stroke="#fde047" stroke-width="4" />
        </g>` ,
    },
    c20_tornade_requins: {
      bg: "ice",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M180 18 Q260 32 340 18 L284 124 L236 124 Z" fill="#475569" opacity="0.7" />
          <polygon points="150,56 206,44 196,68" fill="#38bdf8" />
          <polygon points="310,44 374,56 322,68" fill="#67e8f9" />
          <polygon points="214,88 278,76 266,100" fill="#bae6fd" />
        </g>` ,
    },
    c21_fantome_critique: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M220 122 L220 60 Q260 22 300 60 L300 122 L280 108 L260 122 L240 108 Z" fill="#e0f2fe" opacity="0.88" />
          <rect x="234" y="18" width="52" height="22" rx="8" fill="#ffffff" />
          <circle cx="248" cy="66" r="5" fill="#0f172a" /><circle cx="272" cy="66" r="5" fill="#0f172a" />
          <rect x="326" y="56" width="76" height="46" rx="6" fill="#334155" />
          <rect x="336" y="66" width="44" height="26" rx="3" fill="#fde047" />
        </g>` ,
    },
    c22_volcan_fondue: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="140,126 226,38 294,38 380,126" fill="#44403c" />
          <path d="M226 38 Q260 54 294 38 Q310 72 280 84 Q264 62 248 92 Q226 76 226 38 Z" fill="#fde047" />
          <circle cx="246" cy="24" r="10" fill="#fef08a" /><circle cx="274" cy="18" r="12" fill="#facc15" />
          <path d="M180 126 Q220 104 260 116 T340 126 Z" fill="#eab308" />
        </g>` ,
    },
    c23_licorne_metal: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M164 122 L182 72 L254 68 L280 42 L300 54 L288 84 L276 122 Z" fill="#f8fafc" />
          <polygon points="288,44 344,18 352,28 296,54" fill="#ef4444" />
          <line x1="296" y1="42" x2="344" y2="20" stroke="#cbd5e1" stroke-width="4" stroke-dasharray="5 3" />
          <circle cx="286" cy="56" r="4" fill="#0f172a" />
          <path d="M260 44 Q244 26 232 48" fill="none" stroke="#f472b6" stroke-width="6" stroke-linecap="round" />
        </g>` ,
    },
    c24_ere_glaciaire: {
      bg: "ice",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="190" y="14" width="140" height="106" rx="8" fill="#e0f2fe" />
          <rect x="206" y="26" width="108" height="82" rx="4" fill="#38bdf8" />
          <polygon points="330,14 388,26 388,108 330,120" fill="#f8fafc" />
          <polygon points="104,124 134,74 164,124" fill="#7dd3fc" />
          <polygon points="396,124 422,82 448,124" fill="#7dd3fc" />
        </g>` ,
    },
    c25_gravite_inverse: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="120" y="18" width="90" height="14" rx="4" fill="#78350f" />
          <rect x="132" y="32" width="10" height="32" fill="#78350f" />
          <rect x="188" y="32" width="10" height="32" fill="#78350f" />
          <circle cx="290" cy="40" r="14" fill="#4ade80" />
          <path d="M274 16 L280 28 L300 28 L306 16 Z" fill="#1e293b" />
          <path d="M360 114 L360 34" stroke="#a78bfa" stroke-width="5" />
          <polygon points="346,44 360,20 374,44" fill="#a78bfa" />
        </g>` ,
    },
    c26_soleil_neon: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="56" r="34" fill="#fde047" />
          <path d="M260 22 A34 34 0 0 1 260 90 Z" fill="#1e293b" />
          <line x1="184" y1="56" x2="210" y2="56" stroke="#fde047" stroke-width="5" stroke-linecap="round" />
          <line x1="310" y1="56" x2="336" y2="56" stroke="#64748b" stroke-width="5" stroke-linecap="round" />
          <polyline points="294,24 316,42 302,48 326,68" fill="none" stroke="#38bdf8" stroke-width="4" />
        </g>` ,
    },
    c27_pluie_grenouilles: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="164" cy="76" rx="28" ry="20" fill="#22c55e" />
          <path d="M142 66 Q164 40 186 66 Z" fill="#94a3b8" />
          <ellipse cx="260" cy="58" rx="32" ry="22" fill="#4ade80" />
          <path d="M234 46 Q260 18 286 46 Z" fill="#cbd5e1" />
          <ellipse cx="356" cy="84" rx="28" ry="20" fill="#22c55e" />
          <path d="M334 74 Q356 48 378 74 Z" fill="#94a3b8" />
        </g>` ,
    },
    c28_croisade_propre: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="96" rx="96" ry="24" fill="#cbd5e1" />
          <ellipse cx="260" cy="72" rx="68" ry="18" fill="#94a3b8" />
          <ellipse cx="260" cy="50" rx="44" ry="14" fill="#e2e8f0" />
          <circle cx="260" cy="50" r="8" fill="#ef4444" />
          <circle cx="144" cy="108" r="8" fill="#f472b6" /><circle cx="122" cy="114" r="6" fill="#fde047" />
        </g>` ,
    },
    c29_mammouth_couloir: {
      bg: "ice",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="148" y="42" width="184" height="78" rx="34" fill="#92400e" />
          <circle cx="316" cy="64" r="30" fill="#78350f" />
          <path d="M340 68 Q376 74 368 112" fill="none" stroke="#78350f" stroke-width="14" stroke-linecap="round" />
          <path d="M324 84 Q366 96 382 64" fill="none" stroke="#fef3c7" stroke-width="8" stroke-linecap="round" />
          <circle cx="324" cy="56" r="4" fill="#fef3c7" />
        </g>` ,
    },
    c30_spores_drama: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="180" cy="58" r="28" fill="#f472b6" opacity="0.65" />
          <circle cx="260" cy="48" r="34" fill="#ec4899" opacity="0.65" />
          <circle cx="340" cy="62" r="26" fill="#f472b6" opacity="0.65" />
          <path d="M220 62 Q240 48 256 62 L252 98 Q238 112 224 98 Z" fill="#fef3c7" />
          <path d="M268 62 Q284 48 304 62 L300 98 Q286 112 272 98 Z" fill="#fef3c7" />
          <path d="M230 88 Q238 80 246 88" fill="none" stroke="#0f172a" stroke-width="3" />
          <path d="M278 82 Q286 92 294 82" fill="none" stroke="#0f172a" stroke-width="3" />
        </g>` ,
    },
    c31_ascenseur_philo: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="180" y="20" width="160" height="104" rx="10" fill="#475569" />
          <rect x="200" y="34" width="120" height="76" rx="6" fill="#1e293b" />
          <line x1="260" y1="34" x2="260" y2="110" stroke="#64748b" stroke-width="3" />
          <rect x="218" y="48" width="84" height="34" rx="6" fill="#0f172a" />
          <text x="260" y="71" text-anchor="middle" fill="#a78bfa" font-size="14" font-weight="900" stroke="none">POURQUOI ?</text>
        </g>` ,
    },
    c32_vampire_neon: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="184,124 220,48 300,48 336,124" fill="#1e1b4b" />
          <circle cx="260" cy="48" r="22" fill="#e2e8f0" />
          <rect x="236" y="40" width="22" height="12" rx="4" fill="#020617" />
          <rect x="262" y="40" width="22" height="12" rx="4" fill="#020617" />
          <polygon points="252,62 256,70 260,62" fill="#ffffff" />
          <polygon points="264,62 268,70 272,62" fill="#ffffff" />
        </g>` ,
    },
    c33_formulaire_b42: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="184" y="18" width="152" height="106" rx="8" fill="#fef3c7" />
          <text x="260" y="50" text-anchor="middle" fill="#0f172a" font-size="18" font-weight="900" stroke="none">FORM. B-42</text>
          <line x1="204" y1="68" x2="316" y2="68" stroke="#64748b" stroke-width="3" />
          <line x1="204" y1="84" x2="294" y2="84" stroke="#64748b" stroke-width="3" />
          <rect x="246" y="76" width="76" height="28" rx="4" fill="none" stroke="#ef4444" stroke-width="3.5" transform="rotate(-14 284 90)" />
          <text x="284" y="95" text-anchor="middle" fill="#ef4444" font-size="12" font-weight="900" stroke="none" transform="rotate(-14 284 90)">VALIDÉ</text>
        </g>` ,
    },
    c34_rayon_bottes: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="210,10 310,10 364,132 156,132" fill="#4ade80" opacity="0.28" stroke="none" />
          <path d="M236 62 L262 62 L262 96 L288 96 L288 112 L236 112 Z" fill="#92400e" transform="rotate(-18 260 88)" />
          <path d="M244 26 L264 26 L264 48 L280 48 L280 58 L244 58 Z" fill="#b45309" transform="rotate(14 260 42)" />
        </g>` ,
    },
    c35_escargot_volcan: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="110" rx="124" ry="18" fill="#fb923c" />
          <polygon points="186,98 242,26 294,26 334,98" fill="#57534e" />
          <path d="M242 26 Q268 42 294 26" fill="#ef4444" />
          <circle cx="354" cy="86" r="14" fill="#fb923c" />
          <line x1="362" y1="74" x2="374" y2="54" stroke="#fb923c" stroke-width="5" />
          <circle cx="374" cy="52" r="5" fill="#fef08a" />
        </g>` ,
    },
    c36_momie_perdue: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="204" cy="48" r="18" fill="#fef3c7" />
          <path d="M180 124 L186 70 L222 70 L228 124 Z" fill="#fde68a" />
          <line x1="184" y1="84" x2="224" y2="84" stroke="#b45309" stroke-width="2.5" />
          <line x1="182" y1="100" x2="226" y2="100" stroke="#b45309" stroke-width="2.5" />
          <rect x="256" y="42" width="110" height="68" rx="6" fill="#fef9c3" />
          <polygon points="286,92 312,56 338,92" fill="#f59e0b" />
        </g>` ,
    },
    c37_sorcier_vacances: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M126 54 Q200 10 274 54 Z" fill="#ec4899" />
          <line x1="200" y1="54" x2="200" y2="122" stroke="#cbd5e1" stroke-width="5" />
          <circle cx="304" cy="54" r="18" fill="#fde68a" />
          <polygon points="284,44 304,10 324,44" fill="#7c3aed" />
          <path d="M276 122 L284 74 L324 74 L332 122 Z" fill="#38bdf8" />
          <circle cx="296" cy="92" r="5" fill="#fde047" /><circle cx="314" cy="102" r="5" fill="#f472b6" />
        </g>` ,
    },
    c38_grimoire_spoiler: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="164" y="34" width="192" height="84" rx="10" fill="#581c87" />
          <rect x="176" y="42" width="80" height="68" rx="4" fill="#fef3c7" />
          <rect x="264" y="42" width="80" height="68" rx="4" fill="#fef3c7" />
          <text x="260" y="26" text-anchor="middle" fill="#fde047" font-size="16" font-weight="900" stroke="none">SPOILER !</text>
        </g>` ,
    },
    c39_imprimante_clones: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="92" y="24" width="116" height="96" rx="8" fill="#334155" />
          <rect x="108" y="40" width="84" height="64" rx="4" fill="#0f172a" />
          <circle cx="256" cy="76" r="12" fill="#f87171" /><rect x="246" y="90" width="20" height="30" rx="4" fill="#475569" />
          <circle cx="310" cy="76" r="12" fill="#f87171" /><rect x="300" y="90" width="20" height="30" rx="4" fill="#475569" />
          <circle cx="364" cy="76" r="12" fill="#f87171" /><rect x="354" y="90" width="20" height="30" rx="4" fill="#475569" />
        </g>` ,
    },
    c40_brouillard_helium: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="170" cy="54" r="24" fill="#f472b6" />
          <line x1="170" y1="78" x2="170" y2="120" stroke="#e2e8f0" stroke-width="2.5" />
          <circle cx="260" cy="40" r="28" fill="#38bdf8" />
          <line x1="260" y1="68" x2="260" y2="120" stroke="#e2e8f0" stroke-width="2.5" />
          <circle cx="350" cy="56" r="24" fill="#fde047" />
          <line x1="350" y1="80" x2="350" y2="120" stroke="#e2e8f0" stroke-width="2.5" />
          <text x="260" y="46" text-anchor="middle" fill="#0f172a" font-size="16" font-weight="900" stroke="none">He</text>
        </g>` ,
    },
    c41_pirates_trottinette: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="176" y="96" width="144" height="14" rx="5" fill="#ef4444" />
          <line x1="298" y1="96" x2="284" y2="34" stroke="#cbd5e1" stroke-width="6" />
          <circle cx="192" cy="114" r="12" fill="#1e293b" /><circle cx="304" cy="114" r="12" fill="#1e293b" />
          <polygon points="174,94 114,82 132,102 104,112 174,110" fill="#fb923c" />
          <circle cx="248" cy="44" r="14" fill="#fca5a5" />
          <path d="M234 96 L240 60 L262 60 L268 96 Z" fill="#1e293b" />
        </g>` ,
    },
    c42_tele_survie: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="160" y="24" width="200" height="96" rx="12" fill="#1e293b" />
          <rect x="178" y="38" width="164" height="68" rx="6" fill="#0f172a" />
          <circle cx="200" cy="54" r="7" fill="#ef4444" />
          <text x="220" y="59" fill="#ef4444" font-size="14" font-weight="900" stroke="none">ON AIR</text>
          <text x="260" y="88" text-anchor="middle" fill="#38bdf8" font-size="16" font-weight="900" stroke="none">SURVIE-STAR</text>
        </g>` ,
    },
    c43_plantes_diplome: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M260 124 Q254 88 260 66" fill="none" stroke="#16a34a" stroke-width="10" />
          <circle cx="260" cy="52" r="28" fill="#22c55e" />
          <path d="M236 52 L284 52 L260 72 Z" fill="#ef4444" />
          <polygon points="240,94 260,104 240,114" fill="#f472b6" />
          <polygon points="280,94 260,104 280,114" fill="#f472b6" />
          <circle cx="260" cy="104" r="5" fill="#ec4899" />
        </g>` ,
    },
    c44_taupes_metro: {
      bg: "tunnel",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="116" y="40" width="256" height="72" rx="16" fill="#38bdf8" />
          <rect x="136" y="54" width="44" height="28" rx="4" fill="#fef08a" />
          <rect x="194" y="54" width="44" height="28" rx="4" fill="#fef08a" />
          <rect x="252" y="54" width="44" height="28" rx="4" fill="#fef08a" />
          <polygon points="372,44 416,76 372,108" fill="#fbbf24" />
          <text x="240" y="30" text-anchor="middle" fill="#fde047" font-size="15" font-weight="900" stroke="none">MÉTRO LIGNE 3</text>
        </g>` ,
    },
    c45_meteorites_pub: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="108" rx="108" ry="18" fill="#78350f" />
          <polygon points="232,96 254,68 286,74 292,98" fill="#64748b" />
          <rect x="166" y="16" width="188" height="44" rx="8" fill="#38bdf8" opacity="0.88" />
          <text x="260" y="44" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="900" stroke="none">DENTIFRICE TURBO !</text>
        </g>` ,
    },
    c46_kaiju_grognon: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="240" cy="76" r="44" fill="#16a34a" />
          <path d="M214 60 L236 68 M266 60 L244 68" stroke="#0f172a" stroke-width="5" />
          <circle cx="226" cy="74" r="5" fill="#fde047" /><circle cx="254" cy="74" r="5" fill="#fde047" />
          <polygon points="320,56 356,34 388,58 372,92 330,86" fill="#64748b" />
        </g>` ,
    },
    c47_kaiju_mascotte: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="84" rx="86" ry="38" fill="#22c55e" />
          <circle cx="260" cy="48" r="24" fill="#4ade80" />
          <path d="M250 54 Q260 64 270 54" fill="none" stroke="#0f172a" stroke-width="3" />
          <rect x="358" y="44" width="76" height="44" rx="6" fill="#fde047" />
          <rect x="392" y="88" width="8" height="34" fill="#78350f" />
          <text x="396" y="70" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="900" stroke="none">KAIJU !</text>
        </g>` ,
    },
    c48_fourriere_galactique: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="136" y="34" width="164" height="54" rx="12" fill="#38bdf8" />
          <rect x="200" y="18" width="36" height="18" rx="6" fill="#ef4444" />
          <line x1="300" y1="62" x2="366" y2="92" stroke="#fbbf24" stroke-width="5" />
          <ellipse cx="378" cy="96" rx="44" ry="14" fill="#94a3b8" />
        </g>` ,
    },
    c49_guide_zombie: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="150" y="22" width="220" height="96" rx="12" fill="#14532d" />
          <text x="260" y="56" text-anchor="middle" fill="#fde047" font-size="24" font-weight="900" stroke="none">★★★</text>
          <text x="260" y="88" text-anchor="middle" fill="#86efac" font-size="15" font-weight="900" stroke="none">GUIDE ZOMBIE</text>
        </g>` ,
    },
    c50_avocat_orbital: {
      bg: "shelter",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="224" y="28" width="72" height="50" rx="10" fill="#94a3b8" />
          <rect x="238" y="42" width="44" height="14" rx="4" fill="#38bdf8" />
          <path d="M210 124 L220 80 L300 80 L310 124 Z" fill="#1e293b" />
          <polygon points="256,80 264,80 266,112 260,118 254,112" fill="#ef4444" />
          <rect x="314" y="82" width="54" height="38" rx="5" fill="#78350f" />
        </g>` ,
    },
    c51_dragon_actionnaire: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="116" y="88" width="288" height="28" rx="6" fill="#78350f" />
          <circle cx="260" cy="50" r="28" fill="#dc2626" />
          <polygon points="240,28 232,10 254,24" fill="#fbbf24" />
          <polygon points="280,28 288,10 266,24" fill="#fbbf24" />
          <polygon points="254,74 266,74 268,94 260,100 252,94" fill="#fbbf24" />
        </g>` ,
    },
    c52_toast_imperiale: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="100,124 190,82 330,82 420,124" fill="#dc2626" />
          <rect x="220" y="46" width="80" height="44" rx="10" fill="#cbd5e1" />
          <polygon points="240,46 250,28 260,40 270,28 280,46" fill="#fbbf24" />
          <rect x="140" y="64" width="48" height="32" rx="6" fill="#94a3b8" />
          <rect x="332" y="64" width="48" height="32" rx="6" fill="#94a3b8" />
        </g>` ,
    },
    c53_label_jurassique: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="68" r="46" fill="#fbbf24" />
          <circle cx="260" cy="68" r="36" fill="#fef3c7" />
          <text x="260" y="64" text-anchor="middle" fill="#15803d" font-size="14" font-weight="900" stroke="none">NORMES</text>
          <text x="260" y="84" text-anchor="middle" fill="#b45309" font-size="13" font-weight="900" stroke="none">CRÉTACÉ</text>
        </g>` ,
    },
    c54_empire_mobilier: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="210" y="34" width="100" height="32" rx="10" fill="#f472b6" />
          <rect x="200" y="68" width="120" height="28" rx="8" fill="#38bdf8" />
          <polygon points="236,34 248,14 260,28 272,14 284,34" fill="#fbbf24" />
          <line x1="216" y1="96" x2="210" y2="124" stroke="#cbd5e1" stroke-width="6" />
          <line x1="304" y1="96" x2="310" y2="124" stroke="#cbd5e1" stroke-width="6" />
        </g>` ,
    },
    c55_poste_pigeon: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="76" rx="66" ry="30" fill="#94a3b8" />
          <circle cx="308" cy="48" r="20" fill="#cbd5e1" />
          <rect x="296" y="40" width="24" height="10" rx="4" fill="#0284c7" />
          <rect x="232" y="88" width="46" height="32" rx="4" fill="#d97706" />
        </g>` ,
    },
    c56_greve_squelettes: {
      bg: "tunnel",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="204" cy="54" r="18" fill="#f8fafc" />
          <path d="M182 44 Q204 20 226 44 Z" fill="#fbbf24" />
          <rect x="280" y="46" width="48" height="68" rx="6" fill="#ffffff" />
          <text x="304" y="88" text-anchor="middle" fill="#0284c7" font-size="14" font-weight="900" stroke="none">LAIT</text>
        </g>` ,
    },
    c57_ver_fidele: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M100 126 Q170 36 270 52 Q340 62 356 126" fill="none" stroke="#f59e0b" stroke-width="34" stroke-linecap="round" />
          <circle cx="290" cy="64" r="6" fill="#0f172a" />
          <rect x="336" y="28" width="66" height="30" rx="6" fill="#4ade80" />
          <text x="369" y="48" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="900" stroke="none">16H00</text>
        </g>` ,
    },
    c58_cactus_rock: {
      bg: "acid",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="236" y="28" width="48" height="92" rx="22" fill="#22c55e" />
          <circle cx="260" cy="24" r="12" fill="#f472b6" />
          <circle cx="248" cy="56" r="4" fill="#0f172a" /><circle cx="272" cy="56" r="4" fill="#0f172a" />
          <circle cx="164" cy="68" r="10" fill="#a78bfa" /><line x1="174" y1="68" x2="174" y2="34" stroke="#a78bfa" stroke-width="4" />
          <circle cx="356" cy="60" r="10" fill="#38bdf8" /><line x1="366" y1="60" x2="366" y2="26" stroke="#38bdf8" stroke-width="4" />
        </g>` ,
    },
    c59_krach_boulons: {
      bg: "alert",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="136" y="20" width="248" height="96" rx="8" fill="#0f172a" />
          <polyline points="154,36 210,48 256,38 300,82 364,104" fill="none" stroke="#ef4444" stroke-width="5" />
          <text x="260" y="64" text-anchor="middle" fill="#fde047" font-size="18" font-weight="900" stroke="none">-90% !</text>
        </g>` ,
    },
    c60_conseil_cailloux: {
      bg: "tunnel",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="156" y="88" width="208" height="28" rx="12" fill="#dc2626" />
          <polygon points="204,90 232,30 288,34 314,90" fill="#a78bfa" />
          <circle cx="246" cy="58" r="5" fill="#fef08a" /><circle cx="274" cy="58" r="5" fill="#fef08a" />
          <path d="M248 74 Q260 82 272 74" fill="none" stroke="#0f172a" stroke-width="3" />
        </g>` ,
    },
    c61_paradoxe_mardi: {
      bg: "ice",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="174" cy="50" r="18" fill="#f87171" />
          <path d="M150 124 L158 72 L190 72 L198 124 Z" fill="#334155" />
          <line x1="194" y1="84" x2="244" y2="84" stroke="#f87171" stroke-width="7" stroke-linecap="round" />
          <circle cx="346" cy="50" r="18" fill="#f87171" />
          <path d="M322 124 L330 72 L362 72 L370 124 Z" fill="#334155" />
          <line x1="326" y1="84" x2="276" y2="84" stroke="#f87171" stroke-width="7" stroke-linecap="round" />
        </g>` ,
    },
    c62_tournoi_sas: {
      bg: "dawn",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="126" y="70" width="96" height="36" rx="8" fill="#fbbf24" />
          <circle cx="148" cy="112" r="12" fill="#334155" /><circle cx="200" cy="112" r="12" fill="#334155" />
          <line x1="222" y1="78" x2="340" y2="58" stroke="#fde047" stroke-width="8" stroke-linecap="round" />
          <circle cx="350" cy="56" r="18" fill="#fbbf24" />
          <circle cx="350" cy="56" r="8" fill="#0f172a" />
        </g>` ,
    },
    c63_trou_noir_savant: {
      bg: "ether",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="200" cy="70" r="32" fill="#020617" stroke="#c084fc" stroke-width="4" />
          <rect x="278" y="28" width="128" height="84" rx="8" fill="#1d4ed8" opacity="0.85" />
          <circle cx="342" cy="70" r="22" fill="none" stroke="#67e8f9" stroke-width="3.5" />
          <circle cx="342" cy="70" r="8" fill="#fde047" />
        </g>` ,
    },
    c64_cathedrale_fluo: {
      bg: "warm",
      svg: `<g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="54" r="64" fill="#fde047" opacity="0.28" stroke="none" />
          <circle cx="170" cy="58" r="13" fill="#fef08a" /><path d="M152 122 L158 74 L182 74 L188 122 Z" fill="#a3e635" />
          <circle cx="260" cy="48" r="15" fill="#fef08a" /><path d="M238 122 L246 66 L274 66 L282 122 Z" fill="#bef264" />
          <circle cx="350" cy="58" r="13" fill="#fef08a" /><path d="M332 122 L338 74 L362 74 L368 122 Z" fill="#a3e635" />
          <rect x="248" y="88" width="24" height="6" fill="#ffffff" />
        </g>` ,
    },
  };

  function buildCategoryFallbackSvg(q) {
    const accent = String((q && q.portraitColor) || "#f59e0b");
    const cat = String((q && q.category) || "Cour").toLowerCase();
    const gradId = "tcIllusCat_" + sanitizeId((q && q.id) || cat);
    let motif = "";
    if (cat.includes("ressourc") || cat.includes("économ") || cat.includes("econom")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <rect x="200" y="44" width="120" height="56" rx="10" fill="#b45309" />
          <rect x="206" y="36" width="108" height="16" rx="6" fill="#fbbf24" />
          <circle cx="260" cy="70" r="10" fill="#fef08a" />
          <circle cx="170" cy="78" r="14" fill="#ffd23f" />
          <circle cx="350" cy="76" r="12" fill="#ffd23f" />
        </g>`;
    } else if (cat.includes("protect") || cat.includes("arm")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <path d="M214 30 L236 26 L278 82 L268 92 L226 36 Z" fill="#cbd5e1" />
          <path d="M306 30 L284 26 L242 82 L252 92 L294 36 Z" fill="#e2e8f0" />
          <path d="M260 24 L292 36 L286 78 L260 100 L234 78 L228 36 Z" fill="#ef4444" />
          <path d="M260 36 L278 44 L274 72 L260 88 L246 72 L242 44 Z" fill="#ffd23f" />
        </g>`;
    } else if (cat.includes("science") || cat.includes("magie") || cat.includes("arcan") || cat.includes("myst")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <circle cx="260" cy="70" r="32" fill="#6366f1" />
          <ellipse cx="260" cy="70" rx="54" ry="15" fill="none" stroke="#fde68a" stroke-width="3.5" transform="rotate(-14 260 70)" />
          <circle cx="252" cy="60" r="14" fill="#38bdf8" opacity="0.7" />
        </g>`;
    } else if (cat.includes("crise") || cat.includes("surface")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <polygon points="260,22 314,104 206,104" fill="#ff5e6c" />
          <rect x="255" y="48" width="10" height="28" rx="4" fill="#fff8e7" />
          <circle cx="260" cy="88" r="6" fill="#fff8e7" />
        </g>`;
    } else if (cat.includes("surviv") || cat.includes("peup")) {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <rect x="174" y="54" width="40" height="54" rx="6" fill="#38bdf8" />
          <rect x="234" y="34" width="52" height="74" rx="8" fill="#38e59d" />
          <rect x="306" y="50" width="40" height="58" rx="6" fill="#fbbf24" />
        </g>`;
    } else {
      motif = `
        <g stroke="#161326" stroke-width="3" stroke-linejoin="round">
          <line x1="204" y1="46" x2="316" y2="46" stroke="#fbbf24" stroke-width="5" stroke-linecap="round" />
          <rect x="255" y="34" width="10" height="66" rx="4" fill="#cbd5e1" />
          <path d="M190 70 L218 70 L204 46 Z" fill="#38bdf8" />
          <path d="M302 70 L330 70 L316 46 Z" fill="#f472b6" />
        </g>`;
    }
    return `
      <svg viewBox="0 0 520 140" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        ${renderAtmosphere("shelter", accent, gradId)}
        ${motif}
      </svg>`;
  }

  function hasCustomIllustration(id) {
    return Boolean(id && Object.prototype.hasOwnProperty.call(SCENES, id));
  }

  function getIllustrationIds() {
    return Object.keys(SCENES);
  }

  function buildCardIllustrationSvg(q) {
    const id = q && q.id ? String(q.id) : "";
    if (!hasCustomIllustration(id)) {
      return buildCategoryFallbackSvg(q);
    }
    const spec = SCENES[id];
    const accent = String((q && q.portraitColor) || "#f59e0b");
    const gradId = "tcIllusBg_" + sanitizeId(id);
    return `
      <svg viewBox="0 0 520 140" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        ${renderAtmosphere(spec.bg, accent, gradId)}
        ${spec.svg}
      </svg>`;
  }

  window.TroisChoixIllustrations = {
    buildCardIllustrationSvg,
    hasCustomIllustration,
    getIllustrationIds,
  };
})();
