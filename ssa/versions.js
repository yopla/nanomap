/*
 * SSSA — Registre central des versions & archives (indépendant de Main Alien)
 *
 * Procédure pour archiver la version courante (ex. V2) avant de publier la suivante (ex. V3 · Hexagone) :
 * 1. Générer le snapshot autonome figé :
 *      node web2ssa/scripts/archive-version.mjs v2
 *    (crée `web2ssa/archive/v2.html` avec CSS/JS inlinés et chemins `../assets/` & `../versions.js`).
 * 2. Dans `SSSA_APP_VERSIONS` ci-dessous :
 *    - vérifier que l'entrée archivée pointe vers `path: "archive/v2.html"`, `status: "archive"` ;
 *    - ajouter la nouvelle version (ex. V3) en tête de liste avec `path: "index.html"`,
 *      `archivePath: "archive/v3.html"`, `status: "current"`.
 * 3. Dans le nouveau `web2ssa/index.html`, mettre à jour `s.dataset.versionId = "sssa-v3"`.
 * 4. Synchroniser l'export GitHub Pages :
 *      node web2ssa/scripts/sync-export.mjs
 */
(function () {
  "use strict";

  var SSSA_APP_VERSIONS = [
    {
      id: "sssa-v4",
      label: "SSSA V4 · Cartes Plein Cadre",
      shortLabel: "V4 Plein Cadre",
      subtitle: "V4 · Tuilage hexagone, fonds biome & fiches cartes",
      badge: "V4",
      path: "index.html",
      archivePath: "archive/v4.html",
      status: "current"
    },
    {
      id: "sssa-v3-archive",
      label: "SSSA V3 · Station Hexagonale",
      shortLabel: "V3 Archive",
      subtitle: "V3 · Constellation hexagone & barre d'action",
      badge: "V3 · Archive",
      path: "archive/v3.html",
      archivePath: "archive/v3.html",
      status: "archive"
    },
    {
      id: "sssa-v2-archive",
      label: "SSSA V2 · Station Vectorielle",
      shortLabel: "V2 Archive",
      subtitle: "V2 · Cartes rectangulaires & dock latéral",
      badge: "V2 · Archive",
      path: "archive/v2.html",
      archivePath: "archive/v2.html",
      status: "archive"
    }
  ];

  var ICONS = {
    layers: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3.5 21,8.5 12,13.5 3,8.5" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 13l9 5 9-5M3 17l9 4 9-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    current: '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 20,7.2 20,16.8 12,21.5 4,16.8 4,7.2" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>',
    archive: '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1.4" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 9v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 13.5h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.2 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function getCurrentScriptVersionId() {
    if (document.currentScript && document.currentScript.dataset && document.currentScript.dataset.versionId) {
      return document.currentScript.dataset.versionId;
    }
    var tagged = document.querySelector("script[data-version-id]");
    if (tagged && tagged.dataset && tagged.dataset.versionId) {
      return tagged.dataset.versionId;
    }
    if (document.body && document.body.dataset && document.body.dataset.versionId) {
      return document.body.dataset.versionId;
    }
    return "";
  }

  var DETECTED_VERSION_ID = getCurrentScriptVersionId();

  function isInArchivePath(pathname) {
    var p = typeof pathname === "string" ? pathname : ((typeof location !== "undefined" && location.pathname) || "");
    return /\/archive\/[^/]*$/.test(p);
  }

  function resolveUrl(entry, pathname) {
    if (!entry || !entry.path) return "";
    return (isInArchivePath(pathname) ? "../" : "") + entry.path;
  }

  function findById(id) {
    if (!id) return null;
    for (var i = 0; i < SSSA_APP_VERSIONS.length; i++) {
      if (SSSA_APP_VERSIONS[i].id === id) return SSSA_APP_VERSIONS[i];
    }
    return null;
  }

  function getCurrentVersion(explicitId, pathname) {
    var direct = findById(explicitId || DETECTED_VERSION_ID);
    if (direct) return direct;

    var p = typeof pathname === "string" ? pathname : ((typeof location !== "undefined" && location.pathname) || "");
    var match = p.match(/\/archive\/([^/?#]+)$/);
    if (match) {
      var rel = "archive/" + match[1];
      for (var i = 0; i < SSSA_APP_VERSIONS.length; i++) {
        if (SSSA_APP_VERSIONS[i].path === rel) return SSSA_APP_VERSIONS[i];
      }
    }

    for (var j = 0; j < SSSA_APP_VERSIONS.length; j++) {
      if (SSSA_APP_VERSIONS[j].status === "current") return SSSA_APP_VERSIONS[j];
    }
    return SSSA_APP_VERSIONS[0] || null;
  }

  function switchTo(entryId) {
    var target = findById(entryId);
    if (!target) return false;
    var current = getCurrentVersion();
    if (current && current.id === target.id) return false;
    var url = resolveUrl(target);
    if (url && typeof window !== "undefined" && window.location) {
      window.location.href = url;
      return true;
    }
    return false;
  }

  function statusTag(entry, isCurrent) {
    if (isCurrent) {
      return entry.status === "archive" ? "V2 · Archive (active)" : entry.badge + " · Actuelle";
    }
    return entry.status === "archive" ? entry.badge : entry.badge + " · Actuelle";
  }

  function escapeText(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectStyles() {
    if (document.getElementById("sssa-app-versions-style")) return;
    var style = document.createElement("style");
    style.id = "sssa-app-versions-style";
    style.textContent = [
      ".sssa-v2-ver-acc{border:1.5px solid var(--line,rgba(34,211,238,0.28));border-radius:12px;background:rgba(7,11,16,0.72);overflow:hidden;}",
      ".sssa-v2-ver-summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;user-select:none;transition:background .15s ease;}",
      ".sssa-v2-ver-summary::-webkit-details-marker{display:none;}",
      ".sssa-v2-ver-summary:hover{background:rgba(34,211,238,0.06);}",
      ".sssa-v2-ver-left{display:flex;flex-direction:column;gap:2px;min-width:0;}",
      ".sssa-v2-ver-title{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:900;color:var(--cyan,#22d3ee);letter-spacing:0.05em;text-transform:uppercase;}",
      ".sssa-v2-ver-sub{font-size:12px;font-weight:600;color:var(--muted,#8fa3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sssa-v2-ver-right{display:inline-flex;align-items:center;gap:8px;flex-shrink:0;}",
      ".sssa-v2-ver-chev{font-size:13px;color:var(--muted,#8fa3b8);transition:transform .18s ease;display:inline-block;}",
      ".sssa-v2-ver-acc[open] .sssa-v2-ver-chev{transform:rotate(180deg);}",
      ".sssa-v2-ver-list{display:flex;flex-direction:column;gap:7px;padding:10px 12px 12px;border-top:1px dashed var(--line,rgba(148,163,184,0.22));}",
      ".sssa-v2-ver-card{width:100%;display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:10px;border:1.5px solid var(--line,rgba(148,163,184,0.22));background:var(--panel-solid,#0d141d);color:var(--fg,#edf2f6);font-family:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease;}",
      ".sssa-v2-ver-card:hover{border-color:var(--cyan,#22d3ee);}",
      ".sssa-v2-ver-card.active{border-color:var(--lime,#84cc16);background:rgba(132,204,22,0.09);}",
      ".sssa-v2-ver-ico{width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(34,211,238,0.12);color:var(--cyan,#22d3ee);}",
      ".sssa-v2-ver-card.active .sssa-v2-ver-ico{background:rgba(132,204,22,0.2);color:var(--lime,#84cc16);}",
      ".sssa-v2-ver-card.is-archive .sssa-v2-ver-ico{background:rgba(245,166,35,0.14);color:var(--amber,#f5a623);}",
      ".sssa-v2-ver-meta{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}",
      ".sssa-v2-ver-name{font-size:13px;font-weight:800;color:var(--fg,#edf2f6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sssa-v2-ver-desc{font-size:11.5px;font-weight:600;color:var(--muted,#8fa3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sssa-v2-ver-pill{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(15,23,34,0.92);color:var(--muted,#8fa3b8);border:1px solid var(--line,rgba(148,163,184,0.25));white-space:nowrap;}",
      ".sssa-v2-ver-card.active .sssa-v2-ver-pill{background:rgba(132,204,22,0.2);color:var(--lime,#84cc16);border-color:rgba(132,204,22,0.5);}",
      ".sssa-v2-ver-summary .sssa-v2-ver-pill{color:var(--amber,#f5a623);border-color:rgba(245,166,35,0.45);background:rgba(245,166,35,0.12);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function mount() {
    var slot = document.getElementById("sssa-versions-slot");
    if (!slot) return false;
    injectStyles();

    var current = getCurrentVersion();
    var currentId = current ? current.id : "";
    var activeBadge = current
      ? (current.status === "archive" ? current.badge : current.badge + " · Actuelle")
      : "V2";
    var activeSub = current
      ? "Actif : " + current.label + (current.status === "archive" ? "" : " (courante)")
      : "Choisir une version";

    var details = document.createElement("details");
    details.className = "sssa-v2-ver-acc";

    var summary = document.createElement("summary");
    summary.className = "sssa-v2-ver-summary";
    summary.innerHTML =
      '<div class="sssa-v2-ver-left">' +
        '<span class="sssa-v2-ver-title">' + ICONS.layers + '<span>Versions &amp; Archives · SSSA</span></span>' +
        '<span class="sssa-v2-ver-sub">' + escapeText(activeSub) + '</span>' +
      '</div>' +
      '<div class="sssa-v2-ver-right">' +
        '<span class="sssa-v2-ver-pill">' + escapeText(activeBadge) + '</span>' +
        '<span class="sssa-v2-ver-chev" aria-hidden="true">▾</span>' +
      '</div>';
    details.appendChild(summary);

    var list = document.createElement("div");
    list.className = "sssa-v2-ver-list";
    for (var i = 0; i < SSSA_APP_VERSIONS.length; i++) {
      (function (entry) {
        var isCurrent = entry.id === currentId;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sssa-v2-ver-card" + (isCurrent ? " active" : "") + (entry.status === "archive" ? " is-archive" : "");
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
        btn.dataset.versionTarget = entry.id;
        btn.innerHTML =
          '<span class="sssa-v2-ver-ico">' + (entry.status === "archive" ? ICONS.archive : ICONS.current) + '</span>' +
          '<span class="sssa-v2-ver-meta">' +
            '<span class="sssa-v2-ver-name">' + escapeText(entry.label) + '</span>' +
            '<span class="sssa-v2-ver-desc">' + escapeText(entry.subtitle) + '</span>' +
          '</span>' +
          '<span class="sssa-v2-ver-pill">' +
            (isCurrent ? ICONS.check : "") +
            '<span>' + escapeText(statusTag(entry, isCurrent)) + '</span>' +
            (!isCurrent ? ICONS.arrow : "") +
          '</span>';
        btn.addEventListener("click", function () {
          switchTo(entry.id);
        });
        list.appendChild(btn);
      })(SSSA_APP_VERSIONS[i]);
    }
    details.appendChild(list);

    slot.innerHTML = "";
    slot.appendChild(details);
    return true;
  }

  window.SSSA_APP_VERSIONS = SSSA_APP_VERSIONS;
  window.SSSA_APP_VERSION_MANAGER = {
    versions: SSSA_APP_VERSIONS,
    isInArchivePath: isInArchivePath,
    resolveUrl: resolveUrl,
    getCurrentVersion: getCurrentVersion,
    switchTo: switchTo,
    mount: mount
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
