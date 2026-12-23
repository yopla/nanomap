/*
 * GALACTIC — Registre central des versions & archives (indépendant de Main Alien et SSSA)
 *
 * Procédure pour archiver la version courante (ex. V1) avant de publier la suivante (ex. V2) :
 * 1. Générer le snapshot autonome figé :
 *      node web3galactic/scripts/archive-version.mjs v1
 *    (crée `web3galactic/archive/v1.html` avec CSS/JS inlinés et lien `../versions.js`).
 * 2. Dans `GALACTIC_APP_VERSIONS` ci-dessous :
 *    - passer l'entrée archivée sur `path: "archive/v1.html"`, `status: "archive"` ;
 *    - ajouter la nouvelle version en tête avec `path: "index.html"`, `status: "current"`.
 * 3. Dans le nouveau `web3galactic/index.html`, mettre à jour `s.dataset.versionId = "galactic-v2"`.
 * 4. Synchroniser l'export statique GitHub Pages :
 *      node web3galactic/scripts/sync-export.mjs
 */
(function () {
  "use strict";

  var GALACTIC_APP_VERSIONS = [
    {
      id: "galactic-v1",
      label: "Galactic V1 · Signal Origine",
      shortLabel: "V1 Signal Origine",
      subtitle: "V1 · 4 Secteurs, 12 Modules, Scan 7 Astres & K.O.S.M.O.",
      badge: "V1",
      path: "index.html",
      archivePath: "archive/v1.html",
      status: "current"
    },
    {
      id: "galactic-v0-archive",
      label: "Galactic V0 · Prototype Pont Stellaire",
      shortLabel: "V0 Archive",
      subtitle: "V0 · Snapshot initial autonome d'Astrolabe-9",
      badge: "V0 · Archive",
      path: "archive/v0.html",
      archivePath: "archive/v0.html",
      status: "archive"
    }
  ];

  var ICONS = {
    layers: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3.5 21,8.5 12,13.5 3,8.5" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 13l9 5 9-5M3 17l9 4 9-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    current: '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 20,7.2 20,16.8 12,21.5 4,16.8 4,7.2" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.2 14.5L12 7l3.8 7.5-3.8-1.9z" fill="currentColor"/></svg>',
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
    for (var i = 0; i < GALACTIC_APP_VERSIONS.length; i++) {
      if (GALACTIC_APP_VERSIONS[i].id === id) return GALACTIC_APP_VERSIONS[i];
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
      for (var i = 0; i < GALACTIC_APP_VERSIONS.length; i++) {
        if (GALACTIC_APP_VERSIONS[i].path === rel) return GALACTIC_APP_VERSIONS[i];
      }
    }

    for (var j = 0; j < GALACTIC_APP_VERSIONS.length; j++) {
      if (GALACTIC_APP_VERSIONS[j].status === "current") return GALACTIC_APP_VERSIONS[j];
    }
    return GALACTIC_APP_VERSIONS[0] || null;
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
      return entry.status === "archive" ? entry.badge + " (active)" : entry.badge + " · Actuelle";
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
    if (document.getElementById("galactic-app-versions-style")) return;
    var style = document.createElement("style");
    style.id = "galactic-app-versions-style";
    style.textContent = [
      ".gal-ver-acc{border:1.5px solid var(--line,rgba(56,189,248,0.28));border-radius:12px;background:rgba(7,12,26,0.78);overflow:hidden;}",
      ".gal-ver-summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;user-select:none;transition:background .15s ease;}",
      ".gal-ver-summary::-webkit-details-marker{display:none;}",
      ".gal-ver-summary:hover{background:rgba(56,189,248,0.08);}",
      ".gal-ver-left{display:flex;flex-direction:column;gap:2px;min-width:0;}",
      ".gal-ver-title{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:900;color:var(--cyan,#38bdf8);letter-spacing:0.05em;text-transform:uppercase;}",
      ".gal-ver-sub{font-size:12px;font-weight:600;color:var(--muted,#94a3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".gal-ver-right{display:inline-flex;align-items:center;gap:8px;flex-shrink:0;}",
      ".gal-ver-chev{font-size:13px;color:var(--muted,#94a3b8);transition:transform .18s ease;display:inline-block;}",
      ".gal-ver-acc[open] .gal-ver-chev{transform:rotate(180deg);}",
      ".gal-ver-list{display:flex;flex-direction:column;gap:7px;padding:10px 12px 12px;border-top:1px dashed var(--line,rgba(148,163,184,0.24));}",
      ".gal-ver-card{width:100%;display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:10px;border:1.5px solid var(--line,rgba(148,163,184,0.22));background:var(--panel-solid,#0d152c);color:var(--fg,#eef4fb);font-family:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease;}",
      ".gal-ver-card:hover{border-color:var(--cyan,#38bdf8);}",
      ".gal-ver-card.active{border-color:var(--lime,#84cc16);background:rgba(132,204,22,0.10);}",
      ".gal-ver-ico{width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(56,189,248,0.14);color:var(--cyan,#38bdf8);}",
      ".gal-ver-card.active .gal-ver-ico{background:rgba(132,204,22,0.2);color:var(--lime,#84cc16);}",
      ".gal-ver-card.is-archive .gal-ver-ico{background:rgba(192,132,252,0.16);color:var(--violet,#c084fc);}",
      ".gal-ver-meta{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}",
      ".gal-ver-name{font-size:13px;font-weight:800;color:var(--fg,#eef4fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".gal-ver-desc{font-size:11.5px;font-weight:600;color:var(--muted,#94a3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".gal-ver-pill{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(13,21,44,0.94);color:var(--muted,#94a3b8);border:1px solid var(--line,rgba(148,163,184,0.25));white-space:nowrap;}",
      ".gal-ver-card.active .gal-ver-pill{background:rgba(132,204,22,0.2);color:var(--lime,#84cc16);border-color:rgba(132,204,22,0.5);}",
      ".gal-ver-summary .gal-ver-pill{color:var(--violet,#c084fc);border-color:rgba(192,132,252,0.45);background:rgba(192,132,252,0.14);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function mount() {
    var slot = document.getElementById("galactic-versions-slot");
    if (!slot) return false;
    injectStyles();

    var current = getCurrentVersion();
    var currentId = current ? current.id : "";
    var activeBadge = current
      ? (current.status === "archive" ? current.badge : current.badge + " · Actuelle")
      : "V1";
    var activeSub = current
      ? "Actif : " + current.label + (current.status === "archive" ? "" : " (courante)")
      : "Choisir une version Galactic";

    var details = document.createElement("details");
    details.className = "gal-ver-acc";

    var summary = document.createElement("summary");
    summary.className = "gal-ver-summary";
    summary.innerHTML =
      '<div class="gal-ver-left">' +
        '<span class="gal-ver-title">' + ICONS.layers + '<span>Versions &amp; Archives · Galactic</span></span>' +
        '<span class="gal-ver-sub">' + escapeText(activeSub) + '</span>' +
      '</div>' +
      '<div class="gal-ver-right">' +
        '<span class="gal-ver-pill">' + escapeText(activeBadge) + '</span>' +
        '<span class="gal-ver-chev" aria-hidden="true">▾</span>' +
      '</div>';
    details.appendChild(summary);

    var list = document.createElement("div");
    list.className = "gal-ver-list";
    for (var i = 0; i < GALACTIC_APP_VERSIONS.length; i++) {
      (function (entry) {
        var isCurrent = entry.id === currentId;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gal-ver-card" + (isCurrent ? " active" : "") + (entry.status === "archive" ? " is-archive" : "");
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
        btn.dataset.versionTarget = entry.id;
        btn.innerHTML =
          '<span class="gal-ver-ico">' + (entry.status === "archive" ? ICONS.archive : ICONS.current) + '</span>' +
          '<span class="gal-ver-meta">' +
            '<span class="gal-ver-name">' + escapeText(entry.label) + '</span>' +
            '<span class="gal-ver-desc">' + escapeText(entry.subtitle) + '</span>' +
          '</span>' +
          '<span class="gal-ver-pill">' +
            (isCurrent ? ICONS.check : "") +
            '<span>' + escapeText(statusTag(entry, isCurrent)) + '</span>' +
            (!isCurrent ? ICONS.arrow : "") +
          '</span>';
        btn.addEventListener("click", function () {
          switchTo(entry.id);
        });
        list.appendChild(btn);
      })(GALACTIC_APP_VERSIONS[i]);
    }
    details.appendChild(list);

    slot.innerHTML = "";
    slot.appendChild(details);
    return true;
  }

  window.GALACTIC_APP_VERSIONS = GALACTIC_APP_VERSIONS;
  window.GALACTIC_APP_VERSION_MANAGER = {
    versions: GALACTIC_APP_VERSIONS,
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
