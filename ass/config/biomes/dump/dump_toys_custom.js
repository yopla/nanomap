// Configuration & microGD mouse-toys personnalisés du biome La Décharge ("dump").
// Fichier généré automatiquement par DumpToysEditor (scripts/dump_toys_editor.gd).
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;
  D.toys = D.toys || {};

  const MANIFEST = {
    "version": 1,
    "toys": []
  };

  function applyManifest(manifest) {
    if (!manifest || !Array.isArray(manifest.toys) || manifest.toys.length === 0) return;
    D.TOY_MANIFEST = manifest;
    const byId = {};
    const existingById = {};
    if (Array.isArray(D.TOY_CATALOG)) {
      for (const item of D.TOY_CATALOG) {
        if (item && item.id) existingById[item.id] = item;
      }
    }

    const nextCatalog = [];
    for (const raw of manifest.toys) {
      if (!raw || !raw.id) continue;
      const prev = existingById[raw.id] || {};
      const entry = {
        id: String(raw.id),
        name: String(raw.name || prev.name || raw.id),
        icon: String(raw.icon || prev.icon || "🧸"),
        color: String(raw.color || prev.color || "#f59e0b"),
        radius: Number(raw.radius || prev.radius || 130),
        hint: String(raw.hint || prev.hint || ""),
        category: String(raw.category || prev.category || "Personnalisé"),
        description: String(raw.description || prev.description || ""),
        enabled: raw.enabled !== false,
        weight: typeof raw.weight === "number" ? Math.max(0, raw.weight) : 1.0,
        guaranteed: raw.guaranteed !== false,
        builtin: Boolean(raw.builtin),
        sourceFile: String(raw.sourceFile || (raw.builtin ? "" : "dump_toys_custom.js")),
      };
      nextCatalog.push(entry);
      byId[entry.id] = entry;
    }

    if (nextCatalog.length > 0) {
      D.TOY_CATALOG.length = 0;
      for (const item of nextCatalog) D.TOY_CATALOG.push(item);
      for (const k of Object.keys(D.TOY_BY_ID)) delete D.TOY_BY_ID[k];
      for (const k of Object.keys(byId)) D.TOY_BY_ID[k] = byId[k];
    }
  }

  applyManifest(MANIFEST);

  // /*CUSTOM_TOYS_START*/
  // /*CUSTOM_TOYS_END*/
})();
