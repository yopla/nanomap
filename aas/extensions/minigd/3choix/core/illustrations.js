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
    q01_famille_sas: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="64" y="18" width="128" height="110" rx="8" fill="#334155" />
          <rect x="78" y="30" width="66" height="94" rx="4" fill="#0f172a" />
          <rect x="132" y="28" width="46" height="96" rx="4" fill="#64748b" />
          <circle cx="155" cy="76" r="11" fill="#475569" />
          <path d="M150 76 L160 76 M155 71 L155 81" stroke="#f59e0b" stroke-width="2.5" />
          <circle cx="272" cy="54" r="12" fill="#4ade80" />
          <path d="M254 124 L260 70 L284 70 L290 124 Z" fill="#1e293b" />
          <circle cx="310" cy="62" r="10.5" fill="#86efac" />
          <path d="M295 124 L300 76 L320 76 L325 124 Z" fill="#334155" />
          <circle cx="342" cy="82" r="8" fill="#bbf7d0" />
          <path d="M332 124 L335 92 L349 92 L352 124 Z" fill="#475569" />
        </g>
        <g stroke="#84cc16" stroke-width="2.5" stroke-linecap="round" opacity="0.85">
          <line x1="230" y1="14" x2="220" y2="34" /><line x1="296" y1="10" x2="286" y2="30" />
          <line x1="368" y1="18" x2="358" y2="38" /><line x1="418" y1="26" x2="408" y2="46" />
          <line x1="458" y1="14" x2="448" y2="34" /><line x1="252" y1="36" x2="242" y2="54" />
        </g>`,
    },
    q02_rationnement_hiver: {
      bg: "ash",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="74,98 110,44 218,44 186,98" fill="#1e3a8a" />
          <line x1="110" y1="44" x2="186" y2="98" stroke="#60a5fa" stroke-width="1.5" />
          <line x1="148" y1="44" x2="132" y2="98" stroke="#60a5fa" stroke-width="1.5" />
          <path d="M74 98 Q130 78 218 88 L194 104 L68 104 Z" fill="#64748b" />
          <rect x="292" y="72" width="54" height="44" rx="5" fill="#d97706" />
          <rect x="352" y="82" width="46" height="34" rx="5" fill="#b45309" />
          <rect x="316" y="42" width="46" height="32" rx="5" fill="#fbbf24" />
          <rect x="304" y="86" width="30" height="8" rx="3" fill="#fef3c7" />
        </g>
        <g fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" opacity="0.7">
          <path d="M40 28 Q120 14 210 30 T390 22" />
          <path d="M240 46 Q320 34 440 48" />
        </g>`,
    },
    q03_filtre_eau: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="190" y="22" width="110" height="92" rx="14" fill="#334155" />
          <rect x="206" y="36" width="78" height="46" rx="8" fill="#0284c7" />
          <path d="M250 42 L242 58 L254 66 L246 80" fill="none" stroke="#0f172a" stroke-width="3" />
          <path d="M248 80 Q242 104 228 122 Q252 128 264 118 Q254 102 248 80 Z" fill="#38bdf8" />
          <rect x="148" y="44" width="42" height="16" rx="4" fill="#475569" />
          <rect x="300" y="44" width="42" height="16" rx="4" fill="#475569" />
          <polygon points="366,46 392,70 366,94 340,70" fill="#a78bfa" />
        </g>
        <path d="M312 66 L332 54 L326 70 L346 60" fill="none" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" />`,
    },
    q04_pillards_surface: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="86" y="68" width="146" height="40" rx="8" fill="#7f1d1d" />
          <polygon points="232,74 260,88 232,106" fill="#94a3b8" />
          <rect x="116" y="46" width="66" height="24" rx="5" fill="#991b1b" />
          <circle cx="118" cy="110" r="14" fill="#1e293b" />
          <circle cx="204" cy="110" r="14" fill="#1e293b" />
          <rect x="336" y="34" width="70" height="84" rx="6" fill="#334155" />
          <rect x="346" y="46" width="50" height="10" rx="2" fill="#0f172a" />
          <rect x="346" y="64" width="50" height="10" rx="2" fill="#0f172a" />
          <circle cx="294" cy="64" r="10" fill="#f87171" />
          <path d="M280 116 L286 76 L302 76 L308 116 Z" fill="#1f2937" />
        </g>
        <path d="M180 56 L220 46" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />`,
    },
    q05_malade_inconnu: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="176" y="18" width="168" height="106" rx="12" fill="#1e293b" />
          <rect x="192" y="30" width="136" height="82" rx="8" fill="#0f292e" />
          <circle cx="260" cy="66" r="32" fill="#4ade80" opacity="0.24" stroke="none" />
          <circle cx="260" cy="54" r="13" fill="#86efac" />
          <path d="M236 108 Q260 72 284 108 Z" fill="#2dd4bf" />
          <path d="M132 54 L162 54 M147 39 L147 69" stroke="#f87171" stroke-width="6" stroke-linecap="round" />
          <circle cx="384" cy="70" r="20" fill="#334155" />
          <path d="M372 70 L380 78 L398 60" fill="none" stroke="#4ade80" stroke-width="3.5" stroke-linecap="round" />
        </g>`,
    },
    q06_signal_radio: {
      bg: "ash",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="150,122 174,34 198,122" fill="#475569" />
          <circle cx="174" cy="28" r="8" fill="#f87171" />
          <rect x="264" y="48" width="150" height="68" rx="10" fill="#1e293b" />
          <rect x="280" y="60" width="90" height="32" rx="5" fill="#0f172a" />
          <polyline points="286,76 300,76 308,64 318,86 328,68 336,76 362,76" fill="none" stroke="#38bdf8" stroke-width="2.8" />
          <circle cx="392" cy="76" r="10" fill="#fbbf24" />
        </g>
        <g fill="none" stroke="#f87171" stroke-width="3" stroke-linecap="round">
          <path d="M198 20 Q212 28 198 38" />
          <path d="M210 14 Q230 28 210 46" />
          <path d="M150 20 Q136 28 150 38" />
        </g>`,
    },
    q07_voleur_rations: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="110,16 320,120 190,124" fill="#fde047" opacity="0.2" stroke="none" />
          <rect x="190" y="92" width="140" height="22" rx="4" fill="#475569" />
          <rect x="210" y="62" width="26" height="30" rx="4" fill="#f59e0b" />
          <rect x="242" y="66" width="26" height="26" rx="4" fill="#ef4444" />
          <rect x="274" y="58" width="26" height="34" rx="4" fill="#eab308" />
          <circle cx="148" cy="54" r="13" fill="#334155" />
          <path d="M132 114 L138 70 L166 70 L204 78 L198 90 L166 86 L166 114 Z" fill="#1e293b" />
        </g>`,
    },
    q08_cristal_reacteur: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="172" y="16" width="176" height="16" rx="4" fill="#475569" />
          <rect x="172" y="108" width="176" height="16" rx="4" fill="#475569" />
          <circle cx="260" cy="70" r="40" fill="#a855f7" opacity="0.28" stroke="none" />
          <polygon points="260,24 294,70 260,116 226,70" fill="#c084fc" />
          <polygon points="260,36 280,70 260,104 240,70" fill="#f3e8ff" />
        </g>
        <g fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round">
          <polyline points="186,44 214,56 196,72 222,82" />
          <polyline points="334,44 306,56 324,72 298,82" />
        </g>`,
    },
    q09_enfants_atelier: {
      bg: "warm",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="92" y="34" width="130" height="74" rx="8" fill="#14532d" />
          <text x="157" y="78" text-anchor="middle" fill="#fef3c7" font-size="24" font-weight="900" stroke="none">A B C</text>
          <line x1="260" y1="20" x2="260" y2="122" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 5" />
          <circle cx="348" cy="72" r="28" fill="#64748b" />
          <circle cx="348" cy="72" r="12" fill="#1e293b" />
          <rect x="396" y="42" width="44" height="58" rx="6" fill="#334155" />
          <line x1="404" y1="54" x2="432" y2="54" stroke="#94a3b8" stroke-width="3" />
          <line x1="404" y1="68" x2="432" y2="68" stroke="#94a3b8" stroke-width="3" />
          <line x1="404" y1="82" x2="432" y2="82" stroke="#94a3b8" stroke-width="3" />
        </g>`,
    },
    q10_drones_patrouille: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round">
          <polygon points="130,68 96,126 164,126" fill="#38bdf8" opacity="0.18" stroke="none" />
          <polygon points="260,52 222,126 298,126" fill="#a78bfa" opacity="0.22" stroke="none" />
          <polygon points="390,68 356,126 424,126" fill="#38bdf8" opacity="0.18" stroke="none" />
          <ellipse cx="130" cy="58" rx="34" ry="13" fill="#475569" />
          <circle cx="130" cy="60" r="6" fill="#38bdf8" />
          <ellipse cx="260" cy="42" rx="40" ry="15" fill="#64748b" />
          <circle cx="260" cy="44" r="8" fill="#c084fc" />
          <ellipse cx="390" cy="58" rx="34" ry="13" fill="#475569" />
          <circle cx="390" cy="60" r="6" fill="#38bdf8" />
        </g>`,
    },
    q11_oracle_machine: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="116" y="24" width="110" height="94" rx="8" fill="#1e293b" />
          <rect x="132" y="38" width="78" height="44" rx="5" fill="#0f172a" />
          <ellipse cx="171" cy="60" rx="22" ry="12" fill="#38bdf8" opacity="0.35" />
          <circle cx="171" cy="60" r="7" fill="#67e8f9" />
          <path d="M226 70 C266 70 266 70 316 70" fill="none" stroke="#c084fc" stroke-width="4" />
          <polygon points="354,26 388,70 354,114 320,70" fill="#a78bfa" />
          <polygon points="354,42 372,70 354,98 336,70" fill="#ede9fe" />
        </g>`,
    },
    q12_culte_cendre: {
      bg: "warm",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="96" rx="46" ry="14" fill="#334155" />
          <path d="M236 92 Q248 44 260 32 Q274 48 284 92 Z" fill="#f97316" />
          <path d="M248 92 Q258 60 260 50 Q268 62 272 92 Z" fill="#fde047" />
          <path d="M138 118 L152 54 L172 44 L188 118 Z" fill="#1e293b" />
          <path d="M192 116 L204 62 L220 54 L232 116 Z" fill="#334155" />
          <path d="M332 118 L348 44 L368 54 L382 118 Z" fill="#1e293b" />
          <path d="M288 116 L300 54 L316 62 L328 116 Z" fill="#334155" />
        </g>`,
    },
    q13_marchand_mutants: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M148 122 L164 56 L220 56 L236 122 Z" fill="#334155" />
          <circle cx="192" cy="40" r="16" fill="#475569" />
          <rect x="180" y="34" width="24" height="10" rx="4" fill="#38bdf8" />
          <polygon points="216,58 240,34 250,58 232,74" fill="#c084fc" />
          <rect x="278" y="64" width="112" height="52" rx="8" fill="#78350f" />
          <rect x="292" y="76" width="16" height="28" rx="5" fill="#4ade80" />
          <rect x="316" y="76" width="16" height="28" rx="5" fill="#a78bfa" />
          <rect x="340" y="76" width="16" height="28" rx="5" fill="#38bdf8" />
          <rect x="364" y="76" width="16" height="28" rx="5" fill="#fbbf24" />
        </g>`,
    },
    q14_fuite_gaz: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="74,56 178,46 218,70 178,94 74,84" fill="#f59e0b" />
          <polygon points="178,46 232,70 178,94" fill="#94a3b8" />
          <path d="M240 20 L256 124 L390 124 L390 20 Z" fill="#1c1917" />
          <circle cx="290" cy="66" r="24" fill="#84cc16" opacity="0.72" />
          <circle cx="332" cy="48" r="28" fill="#a3e635" opacity="0.6" />
          <circle cx="352" cy="84" r="22" fill="#4ade80" opacity="0.65" />
          <circle cx="268" cy="42" r="16" fill="#bef264" opacity="0.68" />
        </g>`,
    },
    q15_archives_ancien_monde: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="132" y="26" width="256" height="94" rx="10" fill="#334155" />
          <rect x="148" y="40" width="104" height="66" rx="6" fill="#1e293b" />
          <rect x="268" y="40" width="104" height="66" rx="6" fill="#14532d" />
          <rect x="164" y="54" width="72" height="38" rx="4" fill="#1d4ed8" />
          <path d="M174 72 L224 72 M198 62 L214 72 L198 82" stroke="#93c5fd" stroke-width="3" fill="none" />
          <path d="M320 94 L320 62" stroke="#4ade80" stroke-width="4" />
          <ellipse cx="308" cy="68" rx="11" ry="6" fill="#4ade80" transform="rotate(-25 308 68)" />
          <ellipse cx="332" cy="64" rx="11" ry="6" fill="#86efac" transform="rotate(25 332 64)" />
        </g>`,
    },
    q16_prisonnier_pillard: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="166" y="20" width="188" height="104" rx="8" fill="#1e293b" />
          <circle cx="242" cy="54" r="13" fill="#fca5a5" />
          <path d="M222 108 L228 70 L256 70 L262 108 Z" fill="#7f1d1d" />
          <rect x="280" y="64" width="44" height="32" rx="3" fill="#fef3c7" />
          <path d="M288 76 Q302 68 316 84" fill="none" stroke="#0284c7" stroke-width="3" />
        </g>
        <g stroke="#38bdf8" stroke-width="3" opacity="0.72">
          <line x1="196" y1="22" x2="196" y2="122" />
          <line x1="238" y1="22" x2="238" y2="122" />
          <line x1="280" y1="22" x2="280" y2="122" />
          <line x1="322" y1="22" x2="322" y2="122" />
        </g>`,
    },
    q17_coupure_lumiere: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="116" y="18" width="288" height="104" rx="8" fill="#090d16" />
          <rect x="180" y="24" width="160" height="10" rx="4" fill="#334155" />
          <rect x="186" y="26" width="54" height="6" rx="2" fill="#fde047" opacity="0.65" />
          <rect x="150" y="56" width="44" height="58" rx="6" fill="#1e293b" />
          <rect x="326" y="56" width="44" height="58" rx="6" fill="#1e293b" />
          <polygon points="264,46 244,78 262,78 250,108 282,70 264,70" fill="#fbbf24" />
        </g>`,
    },
    q18_greffe_cyber: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="128" y="88" width="264" height="24" rx="6" fill="#334155" />
          <rect x="148" y="56" width="76" height="26" rx="10" fill="#94a3b8" />
          <circle cx="234" cy="68" r="14" fill="#475569" />
          <rect x="248" y="54" width="84" height="24" rx="8" fill="#cbd5e1" />
          <rect x="332" y="50" width="28" height="32" rx="6" fill="#64748b" />
          <path d="M164 69 L204 69 M262 66 L316 66" stroke="#38bdf8" stroke-width="3.5" />
          <circle cx="234" cy="68" r="6" fill="#a78bfa" />
        </g>`,
    },
    q19_bruit_profondeur: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="86" y="20" width="160" height="72" rx="8" fill="#1e293b" />
          <polyline points="98,58 118,58 128,32 140,80 152,26 164,84 176,36 188,68 202,58 232,58" fill="none" stroke="#f87171" stroke-width="3" />
          <g fill="none" stroke="#fb923c" stroke-width="3.5" opacity="0.85">
            <path d="M310 116 Q360 88 410 116" />
            <path d="M292 104 Q360 66 428 104" />
            <path d="M274 92 Q360 44 446 92" />
          </g>
        </g>`,
    },
    q20_vote_conseil: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="210" y="54" width="100" height="66" rx="8" fill="#38bdf8" opacity="0.72" />
          <rect x="200" y="46" width="120" height="14" rx="4" fill="#cbd5e1" />
          <rect x="242" y="24" width="36" height="28" rx="3" fill="#fef3c7" />
          <circle cx="132" cy="70" r="12" fill="#4ade80" />
          <path d="M116 122 L122 86 L142 86 L148 122 Z" fill="#1e293b" />
          <line x1="144" y1="86" x2="156" y2="52" stroke="#4ade80" stroke-width="6" stroke-linecap="round" />
          <circle cx="388" cy="70" r="12" fill="#fbbf24" />
          <path d="M372 122 L378 86 L398 86 L404 122 Z" fill="#1e293b" />
          <line x1="376" y1="86" x2="364" y2="52" stroke="#fbbf24" stroke-width="6" stroke-linecap="round" />
        </g>`,
    },
    q21_pluie_acide: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="128" y="76" width="124" height="40" rx="6" fill="#334155" transform="rotate(-14 190 96)" />
          <polygon points="334,116 350,32 366,116" fill="#475569" />
          <circle cx="350" cy="28" r="7" fill="#a3e635" />
          <circle cx="170" cy="86" r="10" fill="#84cc16" opacity="0.7" />
          <circle cx="212" cy="74" r="8" fill="#84cc16" opacity="0.7" />
        </g>
        <g stroke="#a3e635" stroke-width="3" stroke-linecap="round">
          <line x1="90" y1="16" x2="78" y2="42" /><line x1="150" y1="12" x2="138" y2="38" />
          <line x1="226" y1="18" x2="214" y2="44" /><line x1="296" y1="14" x2="284" y2="40" />
          <line x1="404" y1="16" x2="392" y2="42" /><line x1="454" y1="24" x2="442" y2="50" />
        </g>`,
    },
    q22_marche_noir: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="112" y="24" width="296" height="94" rx="10" fill="#1e293b" />
          <rect x="130" y="40" width="260" height="62" rx="6" fill="#090d16" />
          <rect x="164" y="64" width="28" height="32" rx="4" fill="#fbbf24" />
          <rect x="172" y="56" width="12" height="8" fill="#cbd5e1" />
          <rect x="234" y="56" width="22" height="40" rx="6" fill="#f472b6" />
          <polygon points="326,56 346,76 326,96 306,76" fill="#60a5fa" />
          <circle cx="326" cy="76" r="7" fill="#fef3c7" />
        </g>`,
    },
    q23_animal_surface: {
      bg: "ash",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="76" y="24" width="90" height="96" rx="8" fill="#334155" />
          <circle cx="121" cy="72" r="24" fill="#475569" />
          <path d="M220 114 L236 74 L288 68 L314 48 L330 62 L322 86 L310 114 Z" fill="#1e3a8a" />
          <polygon points="304,54 312,34 322,50" fill="#38bdf8" />
          <polygon points="318,52 330,36 334,56" fill="#38bdf8" />
          <circle cx="318" cy="64" r="4" fill="#67e8f9" />
          <path d="M236 78 Q268 72 288 86" fill="none" stroke="#67e8f9" stroke-width="3" />
        </g>`,
    },
    q24_medicaments_expires: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="136" cy="62" r="16" fill="#94a3b8" />
          <path d="M112 118 Q136 82 160 118 Z" fill="#334155" />
          <circle cx="384" cy="70" r="13" fill="#fca5a5" />
          <path d="M364 118 Q384 86 404 118 Z" fill="#475569" />
          <rect x="242" y="34" width="36" height="58" rx="10" fill="#fde047" />
          <rect x="250" y="24" width="20" height="12" rx="3" fill="#cbd5e1" />
          <path d="M254 60 L266 60 M260 54 L260 66" stroke="#b45309" stroke-width="3.5" />
          <rect x="210" y="96" width="100" height="12" rx="6" fill="#64748b" />
        </g>`,
    },
    q25_fete_solstice: {
      bg: "warm",
      svg: `
        <path d="M40 24 Q150 56 260 28 T480 26" fill="none" stroke="#1e293b" stroke-width="3" />
        <g stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round">
          <rect x="96" y="34" width="24" height="34" rx="10" fill="#fbbf24" />
          <rect x="176" y="38" width="24" height="34" rx="10" fill="#fb7185" />
          <rect x="248" y="28" width="26" height="38" rx="11" fill="#fde047" />
          <rect x="322" y="36" width="24" height="34" rx="10" fill="#38bdf8" />
          <rect x="398" y="32" width="24" height="34" rx="10" fill="#4ade80" />
          <circle cx="164" cy="108" r="10" fill="#fcd34d" />
          <circle cx="216" cy="106" r="10" fill="#86efac" />
          <circle cx="268" cy="104" r="10" fill="#f9a8d4" />
          <circle cx="320" cy="106" r="10" fill="#93c5fd" />
        </g>`,
    },
    q26_secret_refugies: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="128" y="24" width="264" height="92" rx="6" fill="#1d4ed8" />
          <rect x="116" y="24" width="20" height="92" rx="8" fill="#60a5fa" />
          <rect x="384" y="24" width="20" height="92" rx="8" fill="#60a5fa" />
          <g stroke="#bfdbfe" stroke-width="2" fill="none">
            <rect x="160" y="42" width="76" height="54" />
            <rect x="256" y="42" width="104" height="54" />
            <path d="M236 68 L256 68" stroke-dasharray="4 3" stroke="#fde047" stroke-width="3" />
          </g>
        </g>`,
    },
    q27_rumeur_sas: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="168" y="16" width="184" height="110" rx="10" fill="#334155" />
          <rect x="184" y="28" width="152" height="88" rx="6" fill="#475569" />
        </g>
        <g fill="#ef4444" opacity="0.88">
          <ellipse cx="228" cy="76" rx="14" ry="18" />
          <circle cx="216" cy="52" r="4" /><circle cx="225" cy="48" r="4" /><circle cx="235" cy="50" r="4" /><circle cx="243" cy="56" r="4" />
          <ellipse cx="292" cy="72" rx="13" ry="17" />
          <circle cx="280" cy="48" r="4" /><circle cx="289" cy="45" r="4" /><circle cx="299" cy="47" r="4" /><circle cx="307" cy="53" r="4" />
        </g>`,
    },
    q28_greve_dortoirs: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="116" y="46" width="76" height="44" rx="4" fill="#fef3c7" />
          <rect x="148" y="90" width="10" height="32" fill="#78350f" />
          <line x1="130" y1="62" x2="178" y2="62" stroke="#ef4444" stroke-width="5" />
          <line x1="130" y1="76" x2="170" y2="76" stroke="#0f172a" stroke-width="4" />
          <rect x="260" y="34" width="136" height="84" rx="8" fill="#1e293b" />
          <rect x="278" y="54" width="100" height="14" rx="3" fill="#334155" />
          <rect x="278" y="84" width="100" height="14" rx="3" fill="#334155" />
          <line x1="210" y1="112" x2="246" y2="96" stroke="#94a3b8" stroke-width="5" stroke-linecap="round" />
        </g>`,
    },
    q29_spores_brillantes: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="200" y="76" width="22" height="44" rx="6" fill="#e9d5ff" />
          <path d="M166 80 Q211 36 256 80 Z" fill="#c084fc" />
          <rect x="294" y="86" width="18" height="34" rx="5" fill="#e9d5ff" />
          <path d="M268 90 Q303 56 338 90 Z" fill="#f472b6" />
          <circle cx="148" cy="36" r="14" fill="#a78bfa" opacity="0.55" />
          <circle cx="262" cy="28" r="18" fill="#c084fc" opacity="0.55" />
          <circle cx="370" cy="40" r="15" fill="#f472b6" opacity="0.55" />
        </g>`,
    },
    q30_eau_lumineuse: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="108" rx="116" ry="18" fill="#0284c7" />
          <ellipse cx="260" cy="104" rx="92" ry="12" fill="#67e8f9" />
          <path d="M250 30 L270 30 L276 102 L244 102 Z" fill="#38bdf8" />
          <path d="M260 22 Q242 42 224 58" fill="none" stroke="#bae6fd" stroke-width="4" stroke-linecap="round" />
          <path d="M260 22 Q278 42 296 58" fill="none" stroke="#bae6fd" stroke-width="4" stroke-linecap="round" />
          <circle cx="182" cy="48" r="10" fill="#fde047" opacity="0.8" />
          <circle cx="338" cy="48" r="10" fill="#fde047" opacity="0.8" />
        </g>`,
    },
    q31_retour_pillards: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="332" y="20" width="96" height="104" rx="8" fill="#475569" />
          <rect x="118" y="64" width="154" height="32" rx="6" fill="#991b1b" />
          <polygon points="272,62 316,80 272,98" fill="#cbd5e1" />
          <circle cx="152" cy="106" r="13" fill="#1e293b" />
          <circle cx="238" cy="106" r="13" fill="#1e293b" />
          <polygon points="106,36 330,18 330,54" fill="#fde047" opacity="0.22" stroke="none" />
        </g>`,
    },
    q32_vaccin_ether: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="184" y="34" width="44" height="80" rx="10" fill="#38bdf8" />
          <rect x="194" y="22" width="24" height="14" rx="3" fill="#cbd5e1" />
          <path d="M196 76 L216 76 M206 66 L206 86" stroke="#fef3c7" stroke-width="4" />
          <rect x="276" y="48" width="84" height="22" rx="4" fill="#4ade80" />
          <line x1="360" y1="59" x2="394" y2="59" stroke="#e2e8f0" stroke-width="3" />
          <line x1="252" y1="59" x2="276" y2="59" stroke="#cbd5e1" stroke-width="5" />
        </g>`,
    },
    q33_alliance_abris: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="52" y="30" width="96" height="82" rx="10" fill="#334155" />
          <rect x="372" y="30" width="96" height="82" rx="10" fill="#334155" />
          <rect x="148" y="58" width="224" height="28" fill="#0f172a" />
          <line x1="158" y1="72" x2="362" y2="72" stroke="#4ade80" stroke-width="4" stroke-dasharray="10 6" />
          <circle cx="100" cy="70" r="14" fill="#38bdf8" />
          <circle cx="420" cy="70" r="14" fill="#fbbf24" />
        </g>`,
    },
    q34_surcharge_runes: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="216" y="64" width="88" height="54" rx="8" fill="#475569" />
          <polygon points="260,72 246,94 260,94 252,110 274,88 260,88" fill="#a78bfa" />
          <rect x="140" y="34" width="46" height="12" rx="5" fill="#94a3b8" transform="rotate(-24 163 40)" />
          <rect x="328" y="32" width="46" height="12" rx="5" fill="#cbd5e1" transform="rotate(20 351 38)" />
          <circle cx="260" cy="30" r="12" fill="#e2e8f0" />
          <circle cx="260" cy="30" r="5" fill="#0f172a" />
        </g>`,
    },
    q35_depot_enfoui: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="118" y="64" width="60" height="50" rx="5" fill="#b45309" />
          <rect x="186" y="74" width="54" height="40" rx="5" fill="#d97706" />
          <circle cx="316" cy="74" r="10" fill="#fde047" />
          <path d="M302 116 L308 86 L324 86 L330 116 Z" fill="#475569" />
          <circle cx="352" cy="80" r="9" fill="#fca5a5" />
          <path d="M340 116 L345 92 L359 92 L364 116 Z" fill="#334155" />
          <ellipse cx="260" cy="30" rx="30" ry="11" fill="#64748b" />
          <polygon points="260,41 210,116 310,116" fill="#38bdf8" opacity="0.16" stroke="none" />
        </g>`,
    },
    q36_verdict_ia: {
      bg: "ice",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="110" y="34" width="54" height="84" rx="12" fill="#38bdf8" />
          <rect x="176" y="34" width="54" height="84" rx="12" fill="#38bdf8" />
          <rect x="242" y="34" width="54" height="84" rx="12" fill="#38bdf8" />
          <circle cx="137" cy="64" r="10" fill="#e0f2fe" />
          <circle cx="203" cy="64" r="10" fill="#e0f2fe" />
          <circle cx="269" cy="64" r="10" fill="#e0f2fe" />
          <circle cx="384" cy="68" r="34" fill="#1e1b4b" />
          <ellipse cx="384" cy="68" rx="22" ry="12" fill="#a78bfa" />
          <circle cx="384" cy="68" r="6" fill="#fde047" />
        </g>`,
    },
    q37_rituel_cendre: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="70" r="44" fill="none" stroke="#fde047" stroke-width="3" opacity="0.6" />
          <polygon points="260,34 282,70 260,106 238,70" fill="#c084fc" />
          <circle cx="152" cy="68" r="11" fill="#94a3b8" />
          <path d="M138 118 L144 82 L160 82 L166 118 Z" fill="#334155" />
          <circle cx="368" cy="68" r="11" fill="#94a3b8" />
          <path d="M354 118 L360 82 L376 82 L382 118 Z" fill="#334155" />
        </g>`,
    },
    q38_marche_surface: {
      bg: "ash",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="148" y="30" width="224" height="24" rx="6" fill="#f59e0b" />
          <rect x="164" y="54" width="12" height="64" fill="#78350f" />
          <rect x="344" y="54" width="12" height="64" fill="#78350f" />
          <rect x="140" y="90" width="240" height="28" rx="4" fill="#475569" />
          <rect x="188" y="68" width="28" height="22" rx="3" fill="#4ade80" />
          <rect x="242" y="64" width="24" height="26" rx="6" fill="#38bdf8" />
          <circle cx="306" cy="76" r="12" fill="#fbbf24" />
        </g>`,
    },
    q39_recolte_pure: {
      bg: "warm",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M126 116 L126 44 Q260 12 394 44 L394 116 Z" fill="#14532d" />
          <rect x="160" y="84" width="200" height="26" rx="4" fill="#78350f" />
          <circle cx="192" cy="72" r="14" fill="#ef4444" />
          <circle cx="232" cy="68" r="14" fill="#f97316" />
          <circle cx="272" cy="72" r="14" fill="#4ade80" />
          <circle cx="314" cy="68" r="14" fill="#fbbf24" />
          <path d="M188 56 Q196 46 204 56 M268 56 Q276 46 284 56" fill="none" stroke="#86efac" stroke-width="3" />
        </g>`,
    },
    q40_loyaute_pillard: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="224" y="34" width="176" height="82" rx="6" fill="#1e293b" />
          <polyline points="244,96 296,74 348,54" fill="none" stroke="#ef4444" stroke-width="4" stroke-dasharray="6 4" />
          <polygon points="344,44 366,48 352,64" fill="#ef4444" />
          <circle cx="152" cy="54" r="14" fill="#fca5a5" />
          <path d="M130 116 L138 72 L168 72 L176 116 Z" fill="#334155" />
        </g>`,
    },
    q41_corps_augmentes: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="176" cy="48" r="14" fill="#475569" />
          <rect x="164" y="43" width="24" height="9" rx="4" fill="#38bdf8" />
          <path d="M154 116 L160 66 L192 66 L198 116 Z" fill="#334155" />
          <rect x="196" y="72" width="18" height="26" rx="5" fill="#a78bfa" />
          <circle cx="260" cy="44" r="15" fill="#475569" />
          <rect x="247" y="39" width="26" height="9" rx="4" fill="#38bdf8" />
          <path d="M236 116 L242 62 L278 62 L284 116 Z" fill="#1e293b" />
          <circle cx="344" cy="48" r="14" fill="#475569" />
          <rect x="332" y="43" width="24" height="9" rx="4" fill="#38bdf8" />
          <path d="M322 116 L328 66 L360 66 L366 116 Z" fill="#334155" />
        </g>`,
    },
    q42_caverne_geothermique: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="102" rx="136" ry="20" fill="#14b8a6" />
          <ellipse cx="260" cy="100" rx="102" ry="12" fill="#5eead4" />
          <polygon points="104,104 124,38 144,104" fill="#a78bfa" />
          <polygon points="138,108 156,56 172,108" fill="#c084fc" />
          <polygon points="362,104 384,32 406,104" fill="#38bdf8" />
        </g>
        <g fill="none" stroke="#99f6e4" stroke-width="3" stroke-linecap="round" opacity="0.7">
          <path d="M220 82 Q210 62 224 44" /><path d="M260 80 Q272 58 258 38" /><path d="M300 82 Q290 62 304 44" />
        </g>`,
    },
    q43_meute_lumineuse: {
      bg: "ash",
      svg: `
        <g stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round">
          <path d="M126 112 L142 66 L194 62 L218 42 L232 58 L224 84 L212 112 Z" fill="#1d4ed8" />
          <circle cx="218" cy="58" r="3.5" fill="#67e8f9" />
          <path d="M254 114 L264 88 L286 86 L296 74 L306 86 L298 114 Z" fill="#38bdf8" />
          <path d="M312 114 L320 90 L340 88 L350 76 L358 88 L352 114 Z" fill="#38bdf8" />
          <path d="M366 114 L374 92 L392 90 L402 80 L410 92 L404 114 Z" fill="#67e8f9" />
        </g>`,
    },
    q44_desertion_eclaireurs: {
      bg: "dawn",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="104,118 148,40 220,40 190,118" fill="#1e293b" />
          <circle cx="282" cy="56" r="10" fill="#fbbf24" />
          <path d="M268 114 L274 70 L292 70 L298 114 Z" fill="#334155" />
          <rect x="260" y="72" width="14" height="24" rx="4" fill="#b45309" />
          <circle cx="332" cy="62" r="9.5" fill="#4ade80" />
          <path d="M320 114 L324 76 L340 76 L344 114 Z" fill="#475569" />
          <rect x="312" y="78" width="12" height="22" rx="4" fill="#b45309" />
        </g>`,
    },
    q45_eclipse_ether: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="196,118 260,64 324,118" fill="#334155" />
          <line x1="260" y1="64" x2="260" y2="26" stroke="#cbd5e1" stroke-width="4" />
          <circle cx="260" cy="24" r="7" fill="#fde047" />
        </g>
        <g fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round">
          <polyline points="140,12 174,42 156,56 206,96" />
          <polyline points="384,14 344,44 364,58 312,96" />
        </g>`,
    },
    q46_verite_cataclysme: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="176" y="48" width="168" height="68" rx="8" fill="#0f172a" />
          <rect x="186" y="24" width="148" height="32" rx="5" fill="#334155" />
          <rect x="208" y="34" width="104" height="58" rx="4" fill="#fef2f2" />
          <rect x="222" y="46" width="76" height="14" rx="2" fill="#ef4444" />
          <line x1="224" y1="70" x2="296" y2="70" stroke="#475569" stroke-width="4" />
          <line x1="224" y1="80" x2="280" y2="80" stroke="#475569" stroke-width="4" />
        </g>`,
    },
    q47_sabotage_interne: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="112" y="58" width="296" height="24" rx="6" fill="#475569" />
          <circle cx="244" cy="48" r="22" fill="#ef4444" />
          <circle cx="244" cy="48" r="10" fill="#1e293b" />
          <circle cx="286" cy="44" r="14" fill="#f8fafc" opacity="0.72" stroke="none" />
          <circle cx="308" cy="34" r="18" fill="#f8fafc" opacity="0.58" stroke="none" />
          <rect x="320" y="92" width="56" height="12" rx="4" fill="#94a3b8" transform="rotate(-12 348 98)" />
        </g>`,
    },
    q48_radio_espoir: {
      bg: "warm",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="228,120 260,26 292,120" fill="#64748b" />
          <circle cx="260" cy="24" r="9" fill="#fbbf24" />
        </g>
        <g fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round">
          <path d="M224 24 Q208 36 224 48" /><path d="M296 24 Q312 36 296 48" />
          <path d="M206 16 Q184 36 206 58" /><path d="M314 16 Q336 36 314 58" />
        </g>
        <circle cx="152" cy="72" r="8" fill="#4ade80" />
        <line x1="160" y1="72" x2="160" y2="44" stroke="#4ade80" stroke-width="3.5" />
        <circle cx="368" cy="68" r="8" fill="#38bdf8" />
        <line x1="376" y1="68" x2="376" y2="40" stroke="#38bdf8" stroke-width="3.5" />`,
    },
    q49_terre_verte: {
      bg: "dawn",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M40 116 Q150 68 270 96 T480 86 L480 124 L40 124 Z" fill="#22c55e" />
          <path d="M120 118 Q240 84 360 118 Z" fill="#16a34a" />
          <circle cx="196" cy="76" r="14" fill="#15803d" />
          <rect x="193" y="88" width="6" height="16" fill="#78350f" />
          <circle cx="330" cy="72" r="16" fill="#15803d" />
          <rect x="327" y="86" width="6" height="18" fill="#78350f" />
        </g>
        <g stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round">
          <line x1="150" y1="18" x2="144" y2="38" /><line x1="250" y1="14" x2="244" y2="34" />
          <line x1="340" y1="20" x2="334" y2="40" />
        </g>`,
    },
    q50_seuil_renaissance: {
      bg: "dawn",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="70" y="18" width="84" height="106" rx="6" fill="#334155" />
          <rect x="366" y="18" width="84" height="106" rx="6" fill="#334155" />
          <polygon points="154,118 260,34 366,118" fill="#fde047" opacity="0.32" stroke="none" />
          <circle cx="260" cy="54" r="24" fill="#fbbf24" />
          <circle cx="232" cy="94" r="9" fill="#4ade80" />
          <path d="M222 122 L226 104 L238 104 L242 122 Z" fill="#1e293b" />
          <circle cx="286" cy="94" r="9" fill="#38bdf8" />
          <path d="M276 122 L280 104 L292 104 L296 122 Z" fill="#1e293b" />
        </g>`,
    },
    q51_filon_ether: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="98" y="64" width="88" height="44" rx="8" fill="#f59e0b" />
          <rect x="108" y="48" width="56" height="20" rx="5" fill="#334155" />
          <rect x="118" y="53" width="32" height="8" rx="3" fill="#38bdf8" />
          <polygon points="186,70 232,86 186,102" fill="#cbd5e1" />
          <polygon points="274,112 296,42 324,112" fill="#a855f7" />
          <polygon points="312,114 342,26 372,114" fill="#c084fc" />
          <polygon points="360,114 386,52 410,114" fill="#e879f9" />
        </g>`,
    },
    q52_bogue_robots: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="112" y="54" width="66" height="58" rx="10" fill="#64748b" />
          <rect x="126" y="64" width="38" height="14" rx="4" fill="#38bdf8" />
          <line x1="178" y1="74" x2="292" y2="56" stroke="#67e8f9" stroke-width="3.5" />
          <rect x="292" y="24" width="124" height="90" rx="8" fill="#1c1917" />
          <polygon points="354,38 380,68 354,98 328,68" fill="none" stroke="#c084fc" stroke-width="3.5" />
          <circle cx="354" cy="68" r="10" fill="none" stroke="#38bdf8" stroke-width="3" />
        </g>`,
    },
    q53_faille_sismique: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="128" y="24" width="22" height="96" fill="#b45309" />
          <rect x="370" y="24" width="22" height="96" fill="#b45309" />
          <rect x="118" y="22" width="130" height="18" fill="#d97706" transform="rotate(8 180 30)" />
          <rect x="272" y="34" width="130" height="18" fill="#d97706" transform="rotate(-10 340 42)" />
          <polygon points="244,18 266,54 248,74 274,120 250,120 232,76 248,54" fill="#f97316" />
          <polygon points="190,104 210,88 228,112" fill="#78716c" />
          <polygon points="304,108 324,90 344,114" fill="#78716c" />
        </g>`,
    },
    q54_spores_serre: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <circle cx="260" cy="62" r="46" fill="#a3e635" opacity="0.22" stroke="none" />
          <rect x="242" y="66" width="36" height="54" rx="10" fill="#fce7f3" />
          <path d="M174 72 Q260 10 346 72 Z" fill="#f472b6" />
          <circle cx="222" cy="52" r="8" fill="#bef264" />
          <circle cx="266" cy="40" r="10" fill="#bef264" />
          <circle cx="302" cy="56" r="7" fill="#bef264" />
        </g>`,
    },
    q55_decontam_saturee: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="176" y="20" width="168" height="102" rx="10" fill="#1e293b" />
          <rect x="196" y="34" width="128" height="76" rx="6" fill="#0f766e" />
          <circle cx="236" cy="64" r="10" fill="#99f6e4" />
          <path d="M224 106 L228 78 L244 78 L248 106 Z" fill="#334155" />
          <circle cx="284" cy="66" r="10" fill="#99f6e4" />
          <path d="M272 106 L276 80 L292 80 L296 106 Z" fill="#334155" />
          <rect x="364" y="42" width="24" height="64" rx="6" fill="#334155" />
          <rect x="369" y="84" width="14" height="18" rx="3" fill="#ef4444" />
        </g>`,
    },
    q56_impact_meteorite: {
      bg: "alert",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <ellipse cx="260" cy="102" rx="116" ry="20" fill="#451a03" />
          <ellipse cx="260" cy="98" rx="76" ry="12" fill="#f97316" />
          <polygon points="228,88 248,54 282,58 292,88 264,100" fill="#38bdf8" />
          <line x1="150" y1="14" x2="224" y2="60" stroke="#fbbf24" stroke-width="6" stroke-linecap="round" />
          <line x1="176" y1="12" x2="236" y2="50" stroke="#fde047" stroke-width="3" stroke-linecap="round" />
        </g>`,
    },
    q57_silo_cryo: {
      bg: "ice",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="180" y="20" width="160" height="104" rx="12" fill="#0ea5e9" />
          <rect x="200" y="34" width="120" height="76" rx="8" fill="#bae6fd" />
          <circle cx="228" cy="54" r="6" fill="#22c55e" />
          <circle cx="260" cy="54" r="6" fill="#22c55e" />
          <circle cx="292" cy="54" r="6" fill="#22c55e" />
          <ellipse cx="96" cy="54" rx="28" ry="11" fill="#475569" />
          <line x1="124" y1="56" x2="206" y2="78" stroke="#fde047" stroke-width="4" />
        </g>`,
    },
    q58_surchauffe_fonderie: {
      bg: "warm",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <path d="M126 36 L196 36 L186 98 L136 98 Z" fill="#475569" />
          <ellipse cx="161" cy="36" rx="35" ry="9" fill="#fb923c" />
          <path d="M158 98 L168 98 L174 120 L152 120 Z" fill="#fde047" />
          <rect x="278" y="64" width="110" height="52" rx="6" fill="#1e293b" />
          <circle cx="242" cy="48" r="18" fill="#64748b" opacity="0.72" stroke="none" />
          <circle cx="272" cy="38" r="22" fill="#94a3b8" opacity="0.65" stroke="none" />
          <circle cx="308" cy="44" r="16" fill="#64748b" opacity="0.6" stroke="none" />
        </g>`,
    },
    q59_nappe_acide: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="284" y="66" width="52" height="44" rx="5" fill="#d97706" />
          <rect x="342" y="76" width="46" height="34" rx="5" fill="#b45309" />
          <rect x="310" y="34" width="46" height="32" rx="5" fill="#fbbf24" />
          <path d="M60 98 Q120 70 180 96 T292 98 L292 126 L60 126 Z" fill="#84cc16" />
          <circle cx="140" cy="96" r="6" fill="#ecfccb" />
          <circle cx="212" cy="102" r="5" fill="#ecfccb" />
        </g>`,
    },
    q60_rumeurs_refectoire: {
      bg: "shelter",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="94" y="88" width="150" height="20" rx="5" fill="#78350f" />
          <circle cx="132" cy="54" r="11" fill="#4ade80" />
          <path d="M118 88 L124 68 L142 68 L146 88 Z" fill="#334155" />
          <circle cx="192" cy="54" r="11" fill="#fbbf24" />
          <path d="M178 88 L184 68 L202 68 L206 88 Z" fill="#475569" />
          <rect x="310" y="48" width="60" height="62" rx="10" fill="#64748b" />
          <rect x="322" y="58" width="36" height="14" rx="4" fill="#38bdf8" />
          <polygon points="340,78 332,94 342,94 336,104 352,88 342,88" fill="#fde047" />
        </g>`,
    },
    q61_maree_spores: {
      bg: "acid",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <polygon points="228,120 250,42 272,120" fill="#475569" />
          <path d="M220 40 Q250 16 280 40 L250 56 Z" fill="#cbd5e1" />
          <circle cx="152" cy="56" r="24" fill="#84cc16" opacity="0.72" />
          <circle cx="196" cy="40" r="28" fill="#a3e635" opacity="0.68" />
          <circle cx="312" cy="44" r="26" fill="#a3e635" opacity="0.7" />
          <circle cx="358" cy="64" r="22" fill="#84cc16" opacity="0.72" />
        </g>`,
    },
    q62_archive_reacteur: {
      bg: "ether",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="130" y="96" width="260" height="22" rx="6" fill="#334155" />
          <circle cx="260" cy="58" r="22" fill="#e879f9" />
          <ellipse cx="260" cy="58" rx="54" ry="16" fill="none" stroke="#38bdf8" stroke-width="3.5" transform="rotate(-18 260 58)" />
          <ellipse cx="260" cy="58" rx="54" ry="16" fill="none" stroke="#c084fc" stroke-width="3.5" transform="rotate(18 260 58)" />
          <circle cx="260" cy="58" r="8" fill="#fef3c7" />
        </g>`,
    },
    q63_sapeurs_pillards: {
      bg: "tunnel",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="328" y="20" width="90" height="104" rx="6" fill="#475569" />
          <rect x="74" y="48" width="254" height="48" fill="#090d16" />
          <circle cx="156" cy="64" r="10" fill="#ef4444" />
          <path d="M144 96 L148 76 L164 76 L168 96 Z" fill="#7f1d1d" />
          <line x1="168" y1="84" x2="206" y2="56" stroke="#cbd5e1" stroke-width="4" />
          <line x1="196" y1="48" x2="214" y2="66" stroke="#cbd5e1" stroke-width="5" />
          <polygon points="240,54 282,72 240,90" fill="#f59e0b" />
        </g>`,
    },
    q64_assemblee_batisseurs: {
      bg: "dawn",
      svg: `
        <g stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round">
          <rect x="136" y="34" width="248" height="74" rx="8" fill="#1e3a8a" />
          <rect x="164" y="54" width="44" height="44" fill="#38bdf8" opacity="0.7" />
          <rect x="220" y="44" width="80" height="54" fill="#fbbf24" opacity="0.8" />
          <rect x="312" y="54" width="44" height="44" fill="#4ade80" opacity="0.7" />
          <path d="M148 118 Q166 96 184 118 Z" fill="#fbbf24" />
          <path d="M242 118 Q260 96 278 118 Z" fill="#fbbf24" />
          <path d="M336 118 Q354 96 372 118 Z" fill="#fbbf24" />
        </g>`,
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
