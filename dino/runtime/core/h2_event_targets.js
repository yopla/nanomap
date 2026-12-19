// Enregistrement des actions cibles génériques dans window.H2Events (extrait de h2_app.js).
(function () {
  window.registerH2EventTargets = function registerH2EventTargets(evBus, apis) {
    if (!evBus || typeof evBus.registerTarget !== "function" || !apis) return;

    const {
      rippleApi,
      brumeApi,
      brumePatchApi,
      bebeteApi,
      kaniApi,
      poulpeApi,
      cousinTentacleApi,
      sauteurApi,
      fishSchoolApi,
      walkerApi,
      walkingSquareApi,
      firemoji360Api,
      oceanKrakenApi,
      typoApi,
      imageGraphApi,
      videoGraphApi,
      tuyau3dApi,
      visualsApi,
      furApi,
      mushroomsApi,
      droneProjectorApi
    } = apis;

    const dirFromPayload = (pl) => {
      if (pl && Array.isArray(pl.dir)) return pl.dir;
      if (pl && Array.isArray(pl.dir3D)) return pl.dir3D;
      if (pl && Array.isArray(pl.pos3D)) {
        const dx = pl.pos3D[0];
        const dy = (pl.pos3D[1] || 0) - 0.6;
        const dz = pl.pos3D[2];
        const len = Math.hypot(dx, dy, dz) || 1.0;
        return [dx / len, dy / len, dz / len];
      }
      return [0, -0.15, -1];
    };
    const posFromPayload = (pl) => (pl && Array.isArray(pl.pos3D)) ? pl.pos3D : [0, 0.025, -0.8];

    if (rippleApi) {
      evBus.registerTarget("ripple", [
        {
          id: "impulse",
          label: "Créer une onde (direction)",
          kind: "spatial",
          run(pl) {
            const d = dirFromPayload(pl);
            rippleApi.addRipple(d[0], d[1], d[2]);
          }
        }
      ]);
    }
    if (brumeApi && typeof brumeApi.addImpulseAtDir === "function") {
      evBus.registerTarget("brume", [
        {
          id: "impulse",
          label: "Tourbillon fluide (direction)",
          kind: "spatial",
          run(pl, rule) {
            const d = dirFromPayload(pl);
            brumeApi.addImpulseAtDir(d, 0.85 * ((rule && rule.gain) || 1.0));
          }
        }
      ]);
    }
    if (brumePatchApi && typeof brumePatchApi.addImpulseAtDir === "function") {
      evBus.registerTarget("brumePatch", [
        {
          id: "impulse",
          label: "Tourbillon texture (direction)",
          kind: "spatial",
          run(pl, rule) {
            const d = dirFromPayload(pl);
            brumePatchApi.addImpulseAtDir(d, 0.85 * ((rule && rule.gain) || 1.0));
          }
        }
      ]);
    }

    const creatureBindings = [
      { id: "bebete", api: bebeteApi },
      { id: "kani", api: kaniApi },
      { id: "poulpe", api: poulpeApi },
      { id: "sauteur", api: sauteurApi },
      { id: "fishSchool", api: fishSchoolApi },
      { id: "walker", api: walkerApi },
      { id: "walkingSquare", api: walkingSquareApi }
    ];
    if (firemoji360Api) {
      evBus.registerTarget("firemoji360", [
        {
          id: "swing",
          label: "Déclencher un swing Gamelan",
          kind: "trigger",
          run() {
            if (typeof firemoji360Api.triggerSwing === "function") firemoji360Api.triggerSwing();
          }
        },
        {
          id: "reroll",
          label: "Tirer une nouvelle bestiole",
          kind: "trigger",
          run() {
            if (typeof firemoji360Api.reroll === "function") firemoji360Api.reroll();
          }
        }
      ]);
    }
    for (let i = 0; i < creatureBindings.length; i++) {
      const cb = creatureBindings[i];
      if (!cb.api || typeof cb.api.setWorldTarget !== "function") continue;
      const actions = [
        {
          id: "attract",
          label: "Attirer vers la position",
          kind: "spatial",
          run(pl) {
            if (cb.id === "poulpe" && pl && pl.skipAutoPoulpe) return;
            cb.api.setWorldTarget(posFromPayload(pl), { dir3D: dirFromPayload(pl), mode: "attirer", force: true });
          }
        },
        {
          id: "repel",
          label: "Repousser / Effrayer",
          kind: "spatial",
          run(pl) {
            cb.api.setWorldTarget(posFromPayload(pl), { dir3D: dirFromPayload(pl), mode: "repousser", force: true });
          }
        }
      ];
      if (cb.id === "poulpe" && typeof cb.api.setSurfaceTarget === "function") {
        actions.push({
          id: "patch_wall",
          label: "Projeter sur mur adjacent (Patch)",
          kind: "spatial",
          run(pl) {
            const p = posFromPayload(pl);
            const wallIdx = (pl && typeof pl.wallIdx === "number") ? pl.wallIdx : -1;
            cb.api.setSurfaceTarget(p, wallIdx, { force: true });
          }
        });
      }
      evBus.registerTarget(cb.id, actions);
    }

    if (cousinTentacleApi) {
      evBus.registerTarget("cousinTentacle", [
        {
          id: "retract_all",
          label: "Rétracter les poils",
          kind: "trigger",
          run() {
            if (typeof cousinTentacleApi.retractAll === "function") cousinTentacleApi.retractAll(0.9);
          }
        },
        {
          id: "pulse_all",
          label: "Impulsion ondulation",
          kind: "trigger",
          run(pl, rule) {
            const gain = (rule && rule.gain) || 1.0;
            if (typeof cousinTentacleApi.pulseAll === "function") cousinTentacleApi.pulseAll(1.0 * gain);
          }
        },
        {
          id: "spawn_at_point",
          label: "Créer tentacule (position 3D)",
          kind: "spatial",
          run(pl) {
            if (typeof cousinTentacleApi.spawnAtWorldPoint === "function") {
              cousinTentacleApi.spawnAtWorldPoint(posFromPayload(pl));
            }
          }
        },
        {
          id: "modulate_scale",
          label: "Moduler taille globale",
          kind: "modulate",
          paramKey: "globalScale",
          min: 0.25,
          max: 3.0,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = Number(rule && rule.minVal !== undefined ? rule.minVal : 0.4);
            const mx = Number(rule && rule.maxVal !== undefined ? rule.maxVal : 2.2);
            cousinTentacleApi.setParam("globalScale", mn + (mx - mn) * e);
          }
        },
        {
          id: "modulate_amplitude",
          label: "Moduler vitesse globale",
          kind: "modulate",
          paramKey: "globalSpeed",
          min: 0.1,
          max: 3.0,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = Number(rule && rule.minVal !== undefined ? rule.minVal : 0.4);
            const mx = Number(rule && rule.maxVal !== undefined ? rule.maxVal : 2.2);
            cousinTentacleApi.setParam("globalSpeed", mn + (mx - mn) * e);
          }
        }
      ]);
    }
    if (oceanKrakenApi) {
      evBus.registerTarget("oceanKraken", [
        {
          id: "impulse",
          label: "Surgir Kraken Externe (azimut)",
          kind: "spatial",
          run(pl) {
            const d = dirFromPayload(pl);
            const azDeg = (Math.atan2(d[0], -d[2]) * 180) / Math.PI;
            oceanKrakenApi.triggerExternalSurge(azDeg);
          }
        },
        {
          id: "trigger",
          label: "Surgir Kraken Central",
          kind: "trigger",
          run() {
            oceanKrakenApi.triggerCentralSurge();
          }
        },
        {
          id: "retract",
          label: "Faire plonger les Krakens",
          kind: "trigger",
          run() {
            oceanKrakenApi.retractKrakens();
          }
        },
        {
          id: "modulate_waves",
          label: "Moduler hauteur vagues",
          kind: "modulate",
          paramKey: "waveHeight",
          min: 0.05,
          max: 1.5,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = rule && rule.minVal !== undefined ? rule.minVal : 0.08;
            const mx = rule && rule.maxVal !== undefined ? rule.maxVal : 1.35;
            const val = mn + (mx - mn) * Math.min(1, e * ((rule && rule.gain) || 1.0));
            oceanKrakenApi.setParam("waveHeight", val);
          }
        },
        {
          id: "modulate_sway",
          label: "Moduler tangage bateau",
          kind: "modulate",
          paramKey: "swayIntensity",
          min: 0.0,
          max: 2.2,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = rule && rule.minVal !== undefined ? rule.minVal : 0.1;
            const mx = rule && rule.maxVal !== undefined ? rule.maxVal : 2.0;
            const val = mn + (mx - mn) * Math.min(1, e * ((rule && rule.gain) || 1.0));
            oceanKrakenApi.setParam("swayIntensity", val);
          }
        }
      ]);
    }

    if (typoApi && typeof typoApi.replay === "function") {
      evBus.registerTarget("typo", [
        {
          id: "trigger",
          label: "Rejouer animation Typo",
          kind: "trigger",
          run() {
            typoApi.replay();
          }
        }
      ]);
    }
    if (imageGraphApi && typeof imageGraphApi.triggerNext === "function") {
      evBus.registerTarget("imageGraph", [
        {
          id: "trigger",
          label: "Passer à l'image suivante",
          kind: "trigger",
          run() {
            imageGraphApi.triggerNext();
          }
        }
      ]);
    }
    if (videoGraphApi && typeof videoGraphApi.triggerNext === "function") {
      evBus.registerTarget("videoGraph", [
        {
          id: "trigger",
          label: "Passer à la vidéo suivante",
          kind: "trigger",
          run() {
            videoGraphApi.triggerNext();
          }
        }
      ]);
    }
    if (tuyau3dApi && typeof tuyau3dApi.nextCarrefour === "function") {
      evBus.registerTarget("tuyau3d", [
        {
          id: "trigger",
          label: "Carrefour suivant",
          kind: "trigger",
          run() {
            tuyau3dApi.nextCarrefour();
          }
        }
      ]);
    }
    if (visualsApi && typeof visualsApi.updateParams === "function") {
      evBus.registerTarget("visuals", [
        {
          id: "modulate_speed",
          label: "Moduler vitesse visuels",
          kind: "modulate",
          paramKey: "globalSpeed",
          min: 0.2,
          max: 3.0,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const val = 0.4 + 2.2 * Math.min(1, e * ((rule && rule.gain) || 1.0));
            visualsApi.updateParams({ globalSpeed: val });
          }
        }
      ]);
    }
    if (furApi) {
      evBus.registerTarget("fur", [
        {
          id: "gust",
          label: "Coup de vent sur les poils",
          kind: "spatial",
          run(pl, rule) {
            const d = dirFromPayload(pl);
            const gain = (rule && rule.gain) || 1.0;
            furApi.addWindGust(d, 1.8 * gain);
          }
        },
        {
          id: "tuft",
          label: "Planter une touffe (position 3D)",
          kind: "spatial",
          run(pl) {
            const p = posFromPayload(pl);
            furApi.spawnTuftAtWorldPos(p);
          }
        },
        {
          id: "clear",
          label: "Raser tous les poils",
          kind: "trigger",
          run() {
            furApi.clearFur(false);
          }
        }
      ]);
    }
    if (mushroomsApi) {
      evBus.registerTarget("mushrooms", [
        {
          id: "pulse",
          label: "Onde bioluminescente",
          kind: "spatial",
          run(pl, rule) {
            const p = posFromPayload(pl);
            const gain = (rule && rule.gain) || 1.0;
            mushroomsApi.triggerBiolumWave(p, 1.5 * gain);
          }
        },
        {
          id: "sprout",
          label: "Planter champignons (position 3D)",
          kind: "spatial",
          run(pl) {
            const p = posFromPayload(pl);
            mushroomsApi.spawnClusterAtWorldPos(p);
          }
        },
        {
          id: "clear",
          label: "Cueillir tous les champignons",
          kind: "trigger",
          run() {
            mushroomsApi.clearMushrooms(false);
          }
        }
      ]);
    }
    if (droneProjectorApi) {
      evBus.registerTarget("droneProjector", [
        {
          id: "aim",
          label: "Viser un point / coin 3D",
          kind: "spatial",
          run(pl) {
            const p = posFromPayload(pl);
            if (typeof droneProjectorApi.aimAtWorldPoint === "function") {
              droneProjectorApi.aimAtWorldPoint(p);
            }
          }
        },
        {
          id: "next_waypoint",
          label: "Voler vers la pose suivante",
          kind: "trigger",
          run() {
            if (typeof droneProjectorApi.flyNextWaypoint === "function") {
              droneProjectorApi.flyNextWaypoint();
            }
          }
        },
        {
          id: "modulate_fov",
          label: "Moduler FOV projecteur",
          kind: "modulate",
          paramKey: "fov",
          min: 16,
          max: 125,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = rule && rule.minVal !== undefined ? rule.minVal : 28;
            const mx = rule && rule.maxVal !== undefined ? rule.maxVal : 95;
            const val = mn + (mx - mn) * Math.min(1, e * ((rule && rule.gain) || 1.0));
            droneProjectorApi.setParam("fov", val);
          }
        },
        {
          id: "modulate_opacity",
          label: "Moduler opacité projection",
          kind: "modulate",
          paramKey: "opacity",
          min: 0.05,
          max: 1.0,
          run(pl, rule) {
            const e = Math.max(0, Math.min(1, Number(pl && (pl.energy !== undefined ? pl.energy : pl.ratio)) || 0));
            const mn = rule && rule.minVal !== undefined ? rule.minVal : 0.25;
            const mx = rule && rule.maxVal !== undefined ? rule.maxVal : 1.0;
            const val = mn + (mx - mn) * Math.min(1, e * ((rule && rule.gain) || 1.0));
            droneProjectorApi.setParam("opacity", val);
          }
        }
      ]);
    }
  };
})();
