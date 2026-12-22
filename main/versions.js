/*
 * Main Alien — Registre central des versions / univers & archives
 *
 * Procédure pour archiver « Ruche Xéno » (V5) et publier une nouvelle version (V6) :
 * 1. Copier `web/index.html` vers `web/archive/v5.html` (aucune modification interne nécessaire :
 *    son loader détecte automatiquement `/archive/` et charge `../versions.js` avec `xeno-asteroide`).
 * 2. Dans `SSSA_VERSIONS` ci-dessous :
 *    - passer l'entrée `xeno-asteroide` à `path: "archive/v5.html"` et `status: "archive"` ;
 *    - ajouter la nouvelle version (ex. V6) en tête de liste avec `path: "index.html"`,
 *      `archivePath: "archive/v6.html"`, `status: "current"`, `featured: true`.
 * 3. Dans le nouveau `web/index.html`, conserver le snippet `<script data-sssa-version-loader>`
 *    en renseignant `s.dataset.versionId = "<nouvel-id>"`.
 *
 * Toutes les pages (courante et archives) se mettent alors à jour automatiquement.
 */
(function () {
  "use strict";

  var SSSA_VERSIONS = [
    {
      id: "sssa-v6",
      label: "Main Alien V6 · Multi-Univers",
      shortLabel: "V6 Unifiée",
      subtitle: "V6 · Original, Park & Ruche Xéno",
      badge: "V6",
      path: "index.html",
      archivePath: "archive/v6.html",
      status: "current",
      featured: false,
      icon: "layers"
    },
    {
      id: "original-island",
      universeId: "island",
      label: "Mode Original Island",
      shortLabel: "Original Island",
      subtitle: "V3 · Lagune 3D",
      badge: "V3",
      path: "archive/v3.html",
      archivePath: "archive/v3.html",
      status: "archive",
      featured: true,
      icon: "island"
    },
    {
      id: "park-asteroide",
      universeId: "park",
      label: "Mode Park Astéroïde",
      shortLabel: "Park Astéroïde",
      subtitle: "V4 · Parc orbital",
      badge: "V4",
      path: "archive/v4.html",
      archivePath: "archive/v4.html",
      status: "archive",
      featured: true,
      icon: "asteroid"
    },
    {
      id: "xeno-asteroide",
      universeId: "xeno",
      label: "Mode Ruche Xéno",
      shortLabel: "Ruche Xéno",
      subtitle: "V5 · Astéroïde & Alien",
      badge: "V5",
      path: "archive/v5.html",
      archivePath: "archive/v5.html",
      status: "archive",
      featured: true,
      icon: "xeno"
    },
    {
      id: "archipel-hex",
      label: "Archipel Hex",
      shortLabel: "Archipel Hex",
      subtitle: "V2 · Carte 2D",
      badge: "V2",
      path: "archive/v2.html",
      archivePath: "archive/v2.html",
      status: "legacy",
      featured: false,
      icon: "hex"
    },
    {
      id: "sssa-v1",
      label: "Main Alien V1",
      shortLabel: "Main Alien V1",
      subtitle: "V1 · Interface cartes",
      badge: "V1",
      path: "archive/v1.html",
      archivePath: "archive/v1.html",
      status: "legacy",
      featured: false,
      icon: "archive"
    },
    {
      id: "sssa-v0",
      label: "Main Alien V0 · Graphe",
      shortLabel: "Main Alien V0",
      subtitle: "V0 · Prototype graphe",
      badge: "V0",
      path: "archive/v0.html",
      archivePath: "archive/v0.html",
      status: "legacy",
      featured: false,
      icon: "archive"
    },
    {
      id: "archipel-g1",
      label: "Archipel G1",
      shortLabel: "Archipel G1",
      subtitle: "G1 · Prototype initial",
      badge: "G1",
      path: "archive/g1.html",
      archivePath: "archive/g1.html",
      status: "legacy",
      featured: false,
      icon: "archive"
    }
  ];

  var ICONS = {
    xeno: '<svg class="sssa-ver-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 19.5,7 20.5,15.5 12,21.5 3.5,15.5 4.5,7" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><ellipse cx="12" cy="12" rx="5.6" ry="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 2.5v3.2M12 18.3v3.2M4.5 7l2.6 1.8M19.5 7l-2.6 1.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/></svg>',
    asteroid: '<svg class="sssa-ver-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2"/><circle cx="9.2" cy="10" r="1.4" fill="currentColor" opacity="0.65"/><circle cx="14.6" cy="13.8" r="1.8" fill="currentColor" opacity="0.5"/><circle cx="14.4" cy="8.8" r="0.9" fill="currentColor" opacity="0.6"/><ellipse cx="12" cy="12" rx="10.8" ry="3.8" transform="rotate(-22 12 12)" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.72"/></svg>',
    island: '<svg class="sssa-ver-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 3v9m0 0l8-4.5M12 12L4 7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity="0.7"/></svg>',
    hex: '<svg class="sssa-ver-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.8 19.8,7.3 19.8,16.7 12,21.2 4.2,16.7 4.2,7.3" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    archive: '<svg class="sssa-ver-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1.4" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 9v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 13.5h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    layers: '<svg class="sssa-ver-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3.5 21,8.5 12,13.5 3,8.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 13l9 5 9-5M3 17l9 4 9-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg class="sssa-ver-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.2 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg class="sssa-ver-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function getCurrentScriptVersionId() {
    var cs = document.currentScript;
    if (cs && cs.dataset && cs.dataset.versionId) {
      return cs.dataset.versionId;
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
    var p = typeof pathname === "string" ? pathname : (location && location.pathname) || "";
    return /\/archive\/[^/]*$/.test(p);
  }

  function resolveUrl(entry, pathname) {
    if (!entry || !entry.path) return "";
    return (isInArchivePath(pathname) ? "../" : "") + entry.path;
  }

  function findById(id) {
    if (!id) return null;
    for (var i = 0; i < SSSA_VERSIONS.length; i++) {
      if (SSSA_VERSIONS[i].id === id) return SSSA_VERSIONS[i];
    }
    return null;
  }

  function getCurrentVersion(explicitId, pathname) {
    var direct = findById(explicitId || DETECTED_VERSION_ID);
    if (direct) return direct;

    var p = typeof pathname === "string" ? pathname : (location && location.pathname) || "";
    var match = p.match(/\/archive\/([^/?#]+)$/);
    if (match) {
      var rel = "archive/" + match[1];
      for (var i = 0; i < SSSA_VERSIONS.length; i++) {
        if (SSSA_VERSIONS[i].path === rel || SSSA_VERSIONS[i].archivePath === rel) return SSSA_VERSIONS[i];
      }
    }

    for (var j = 0; j < SSSA_VERSIONS.length; j++) {
      if (SSSA_VERSIONS[j].path === "index.html") return SSSA_VERSIONS[j];
    }
    for (var k = 0; k < SSSA_VERSIONS.length; k++) {
      if (SSSA_VERSIONS[k].status === "current") return SSSA_VERSIONS[k];
    }
    return SSSA_VERSIONS[0] || null;
  }

  function switchTo(entryId, opts) {
    var target = findById(entryId);
    if (!target) return false;
    if (typeof window.SSSA_SET_UNIVERSE === "function" && target.universeId) {
      window.SSSA_SET_UNIVERSE(target.universeId, opts || {});
      return true;
    }
    var current = getCurrentVersion();
    if (current && current.id === target.id) {
      if (typeof window.closeSettings === "function") {
        window.closeSettings();
      }
      return false;
    }
    var url = resolveUrl(target);
    if (url) {
      if (opts && opts.openNewGame) {
        url += (url.indexOf("?") >= 0 ? "&" : "?") + "new=1";
      }
      window.location.href = url;
      return true;
    }
    return false;
  }

  function statusTag(entry, isCurrent) {
    if (isCurrent) return "Actif";
    if (entry.status === "current") return entry.badge + " · Actuelle";
    if (entry.status === "archive") return entry.badge + " · Archive";
    return entry.badge;
  }

  function injectStyles() {
    if (document.getElementById("sssa-versions-style")) return;
    var style = document.createElement("style");
    style.id = "sssa-versions-style";
    style.textContent = [
      ".sssa-ver-row{flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden;}",
      ".sssa-ver-accordion{width:100%;}",
      ".sssa-ver-summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;user-select:none;transition:background .15s ease;}",
      ".sssa-ver-summary::-webkit-details-marker{display:none;}",
      ".sssa-ver-summary:hover{background:var(--surface-alt,rgba(255,255,255,.04));}",
      ".sssa-ver-summary-right{display:inline-flex;align-items:center;gap:8px;flex-shrink:0;}",
      ".sssa-ver-chev{font-size:14px;color:var(--muted,#6c665d);transition:transform .18s ease;display:inline-block;}",
      ".sssa-ver-accordion[open] .sssa-ver-chev{transform:rotate(180deg);}",
      ".sssa-ver-title{display:inline-flex;align-items:center;gap:7px;font-size:16px;font-weight:800;color:var(--fg,#1b1917);}",
      ".sssa-ver-sub{font-size:12.5px;font-weight:600;color:var(--muted,#6c665d);margin-top:2px;}",
      ".sssa-ver-ico-sm{width:17px;height:17px;flex-shrink:0;}",
      ".sssa-ver-ico{width:22px;height:22px;flex-shrink:0;}",
      ".sssa-ver-ico-xs{width:13px;height:13px;flex-shrink:0;}",
      ".sssa-ver-cards{display:flex;flex-direction:column;gap:7px;padding:0 12px 12px;border-top:1px dashed var(--border,#ddd6c7);padding-top:10px;}",
      ".sssa-ver-card{width:100%;display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--border,#ddd6c7);background:var(--surface,var(--card,#fffdf9));color:var(--fg,#1b1917);font-family:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease,transform .12s ease;}",
      ".sssa-ver-card:hover{border-color:var(--primary,#0f766e);}",
      ".sssa-ver-card:active{transform:scale(0.99);}",
      ".sssa-ver-card.active{border-color:var(--primary,#0f766e);background:var(--primary-soft,rgba(15,118,110,.12));}",
      ".sssa-ver-icon-wrap{width:38px;height:38px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--surface-alt,var(--alt,#ebe6db));color:var(--fg,#1b1917);}",
      ".sssa-ver-card.active .sssa-ver-icon-wrap{background:var(--primary,#0f766e);color:var(--primary-fg,#ffffff);}",
      ".sssa-ver-meta{display:flex;flex-direction:column;min-width:0;flex:1;gap:1px;}",
      ".sssa-ver-name{font-size:14.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sssa-ver-desc{font-size:12px;font-weight:600;color:var(--muted,#6c665d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sssa-ver-pill{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;padding:4px 9px;border-radius:999px;font-size:11.5px;font-weight:800;background:var(--surface-alt,var(--alt,#ebe6db));color:var(--muted,#6c665d);border:1px solid var(--border,#ddd6c7);}",
      ".sssa-ver-card.active .sssa-ver-pill{background:var(--primary,#0f766e);color:var(--primary-fg,#ffffff);border-color:var(--primary,#0f766e);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function createEl(tag, className, html) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (html != null) el.innerHTML = html;
    return el;
  }

  function escapeText(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mount() {
    var current = getCurrentVersion();
    var currentId = current ? current.id : "";
    var featured = SSSA_VERSIONS.filter(function (v) { return v.featured; });

    // Modern flow (V6 in-app switch, or V5/V4/V3 archives): mount Universe selector inside "Nouvelle partie" only
    var variantUni = document.getElementById("variant-universes");
    if (variantUni) {
      injectStyles();
      variantUni.innerHTML = "";
      var isUnifiedV6 = typeof window.SSSA_SET_UNIVERSE === "function";
      var activeUniId = isUnifiedV6 && typeof window.SSSA_GET_UNIVERSE === "function" ? window.SSSA_GET_UNIVERSE() : "";
      var head = createEl("div", "variant-uni-head", "Univers");
      var grid = createEl("div", "variant-uni-grid");
      var UNI_TAGS = { island: "Lagune", park: "Parc orbital", xeno: "Ruche alien" };
      for (var u = 0; u < featured.length; u++) {
        (function (entry) {
          var isCurrent = isUnifiedV6 ? (entry.universeId === activeUniId) : (entry.id === currentId);
          var btn = createEl("button", "variant-uni-btn" + (isCurrent ? " active" : ""));
          btn.type = "button";
          btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
          btn.dataset.versionTarget = entry.id;
          if (entry.universeId) btn.dataset.universeTarget = entry.universeId;
          var uniTag = UNI_TAGS[entry.universeId] || entry.badge;
          var badgeLabel = isUnifiedV6 ? (isCurrent ? uniTag + " · Actif" : uniTag) : (isCurrent ? entry.badge + " · Actif" : entry.badge);
          btn.innerHTML =
            '<span class="variant-uni-ico">' + (ICONS[entry.icon] || ICONS.archive) + '</span>' +
            '<span class="variant-uni-meta">' +
              '<span class="variant-uni-name">' + escapeText(entry.shortLabel || entry.label) + '</span>' +
              '<span class="variant-uni-badge">' + escapeText(badgeLabel) + '</span>' +
            '</span>';
          btn.addEventListener("click", function () {
            switchTo(entry.id, { openNewGame: true });
          });
          grid.appendChild(btn);
        })(featured[u]);
      }
      variantUni.appendChild(head);
      variantUni.appendChild(grid);

      // Remove any leftover version row inside #settings-modal
      var oldBlock = document.getElementById("settings-versions-block");
      if (oldBlock && oldBlock.parentNode) oldBlock.parentNode.removeChild(oldBlock);
      var oldRow = document.querySelector("#settings-modal .settings-version-row");
      if (oldRow && oldRow.parentNode) oldRow.parentNode.removeChild(oldRow);
      return true;
    }

    // Legacy archives fallback (v2, v1, v0, g1): keep selector in #settings-modal
    var list = document.querySelector("#settings-modal .settings-list");
    if (!list) return false;

    injectStyles();

    var activeSummary = current
      ? "Actif : " + current.label + " · " + current.badge + (current.status !== "current" ? " (Archive)" : "")
      : "Sélectionner une version";

    var block = createEl("div", "settings-row sssa-ver-row");
    block.id = "settings-versions-block";

    var details = document.createElement("details");
    details.className = "sssa-ver-accordion";

    var summary = createEl("summary", "sssa-ver-summary");
    summary.innerHTML =
      '<div class="settings-lbl">' +
        '<strong class="sssa-ver-title">' + ICONS.layers + '<span>Univers</span></strong>' +
        '<span class="sssa-ver-sub">' + escapeText(activeSummary) + '</span>' +
      '</div>' +
      '<div class="sssa-ver-summary-right">' +
        '<span class="sssa-ver-pill">' + escapeText(current ? current.badge : "V5") + '</span>' +
        '<span class="sssa-ver-chev" aria-hidden="true">▾</span>' +
      '</div>';
    details.appendChild(summary);

    var cardsWrap = createEl("div", "sssa-ver-cards");
    for (var i = 0; i < featured.length; i++) {
      (function (entry) {
        var isCurrent = entry.id === currentId;
        var btn = createEl("button", "sssa-ver-card" + (isCurrent ? " active" : ""));
        btn.type = "button";
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
        btn.dataset.versionTarget = entry.id;
        btn.innerHTML =
          '<span class="sssa-ver-icon-wrap">' + (ICONS[entry.icon] || ICONS.archive) + '</span>' +
          '<span class="sssa-ver-meta">' +
            '<span class="sssa-ver-name">' + escapeText(entry.label) + '</span>' +
            '<span class="sssa-ver-desc">' + escapeText(entry.subtitle) + '</span>' +
          '</span>' +
          '<span class="sssa-ver-pill">' +
            (isCurrent ? ICONS.check : "") +
            '<span>' + escapeText(statusTag(entry, isCurrent)) + '</span>' +
            (!isCurrent ? ICONS.arrow : "") +
          '</span>';
        btn.addEventListener("click", function () {
          switchTo(entry.id);
        });
        cardsWrap.appendChild(btn);
      })(featured[i]);
    }
    details.appendChild(cardsWrap);
    block.appendChild(details);

    var existing = document.getElementById("settings-versions-block");
    if (existing && existing.parentNode) {
      existing.parentNode.replaceChild(block, existing);
      return true;
    }

    var oldVersionRow = list.querySelector(".settings-version-row");
    if (oldVersionRow && oldVersionRow.parentNode) {
      oldVersionRow.parentNode.replaceChild(block, oldVersionRow);
      return true;
    }

    list.appendChild(block);
    return true;
  }

  window.SSSA_VERSIONS = SSSA_VERSIONS;
  window.SSSA_VERSION_MANAGER = {
    versions: SSSA_VERSIONS,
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
