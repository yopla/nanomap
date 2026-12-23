/*
 * SSSA V7 Hybrid — Procedural Coded-Vector Card Illustrations (N0 → N1 → N2a/N2b → N3)
 * Pure Canvas2D geometric art & SWF-style continuous animation. Zero bitmaps.
 */
(function (global) {
  "use strict";

  const ASSET_BASE = (typeof location !== "undefined" && location.pathname && location.pathname.indexOf("/archive/") !== -1) ? "../" : "";

  function stageLevel(stageId) {
    if (!stageId) return 0;
    if (stageId.startsWith("N3")) return 3;
    if (stageId.startsWith("N2")) return 2;
    if (stageId.startsWith("N1")) return 1;
    return 0;
  }

  function poly(ctx, cx, cy, r, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (rot || 0) + (Math.PI * 2 * i) / sides;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t) {
    const g = ctx.createRadialGradient(cx, cy + 4, 4, cx, cy, Math.max(w, h) * 0.72);
    g.addColorStop(0, accent + (lvl >= 3 ? "3a" : lvl === 2 ? "28" : lvl === 1 ? "1a" : "10"));
    g.addColorStop(1, "rgba(4,7,12,0.92)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 0.5, cy - h * 0.5, w, h);

    // Subtle scanline / blueprint ticks
    ctx.strokeStyle = accent + "14";
    ctx.lineWidth = 1;
    for (let r = 18; r <= 48; r += 15) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + Math.sin(t * 1.4 + r) * (lvl >= 2 ? 1.5 : 0), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const ART = {
    // 1. LAB_FOYER: ember -> spinning reactor -> ziggurat core (N2a) / plasma coils (N2b) -> captive sun astrolabe (N3)
    lab_foyer(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      // Base pedestal
      ctx.strokeStyle = accent + "66";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 48, cy + 32);
      ctx.lineTo(cx + 48, cy + 32);
      ctx.stroke();

      if (lvl === 0) {
        // Dormant ember
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        poly(ctx, cx, cy + 12, 16, 4, Math.PI / 4);
        ctx.stroke();
        const p = 0.65 + 0.35 * Math.sin(t * 3);
        ctx.fillStyle = accent;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 10 * p;
        ctx.beginPath();
        ctx.arc(cx, cy + 12, 5 + p * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 1) {
        // Spinning reactor ring
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        poly(ctx, cx, cy + 4, 24, 6, t * 0.7);
        ctx.stroke();
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 1.6;
        poly(ctx, cx, cy + 4, 14, 3, -t * 1.3);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 6 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 2 && !isB) {
        // N2a: Ziggurat Core
        for (let i = 0; i < 3; i++) {
          const tw = 64 - i * 16;
          const ty = cy + 20 - i * 13;
          ctx.fillStyle = accent + (i === 2 ? "44" : "22");
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.8;
          ctx.fillRect(cx - tw * 0.5, ty, tw, 11);
          ctx.strokeRect(cx - tw * 0.5, ty, tw, 11);
        }
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 34);
        ctx.lineTo(cx, cy - 8);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(cx, cy - 26, 7 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 2 && isB) {
        // N2b: Dual Plasma Coils
        for (const side of [-1, 1]) {
          const px = cx + side * 28;
          ctx.strokeStyle = "#22d3ee";
          ctx.lineWidth = 2;
          ctx.strokeRect(px - 8, cy - 20, 16, 48);
          for (let i = 0; i < 4; i++) {
            const ly = cy - 12 + i * 10;
            ctx.beginPath();
            ctx.moveTo(px - 11, ly);
            ctx.lineTo(px + 11, ly);
            ctx.stroke();
          }
        }
        // Arcing lightning between coils
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const x = cx - 20 + (i / 6) * 40;
          const y = cy - 4 + (i === 0 || i === 6 ? 0 : Math.sin(t * 18 + i * 2.4) * 9);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        return;
      }

      // N3: Captive Sun Astrolabe
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate(t * (0.45 + i * 0.25) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = i === 1 ? "#22d3ee" : accent;
        ctx.lineWidth = i === 0 ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 36 - i * 4, 15 + i * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        const a = t * 2 + i * 2.1;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (36 - i * 4), Math.sin(a) * (15 + i * 6), 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const coreR = 11 + Math.sin(t * 4) * 2;
      ctx.fillStyle = "#fef08a";
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    },

    // 2. LAB_RELAIS: silent pylons -> arcing pylons -> harmonic portal (N2a) / triple phase prisms (N2b) -> vortex mandala (N3)
    lab_relais(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      if (lvl === 0) {
        ctx.strokeStyle = accent + "aa";
        ctx.lineWidth = 2.2;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + s * 28, cy + 28);
          ctx.lineTo(cx + s * 22, cy - 12);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + s * 22, cy - 15, 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        return;
      }

      if (lvl === 1) {
        for (const s of [-1, 1]) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx + s * 30, cy + 28);
          ctx.lineTo(cx + s * 22, cy - 18);
          ctx.stroke();
        }
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -t * 28;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 18);
        ctx.quadraticCurveTo(cx, cy - 30 + Math.sin(t * 5) * 6, cx + 22, cy - 18);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#22d3ee";
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy - 22 + Math.sin(t * 5) * 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 2 && !isB) {
        // N2a: Harmonic Portal Ring (unlocks Jardins link!)
        ctx.strokeStyle = "#84cc16";
        ctx.lineWidth = 2.8;
        ctx.shadowColor = "#84cc16";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const a = t * 1.1 + (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 3.2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(132,204,22,0.22)";
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (lvl === 2 && isB) {
        // N2b: Triple Phase Prisms (unlocks Extracteur link!)
        const col = "#22d3ee";
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        for (let i = 0; i < 3; i++) {
          const a = t * 0.9 + (i * Math.PI * 2) / 3;
          const px = cx + Math.cos(a) * 22;
          const py = cy + Math.sin(a) * 16;
          poly(ctx, px, py, 10, 3, a + Math.PI / 2);
          ctx.fillStyle = col + "33";
          ctx.fill();
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        return;
      }

      // N3: Vortex Mandala
      ctx.save();
      ctx.translate(cx, cy);
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = r === 0 ? "#84cc16" : r === 1 ? "#22d3ee" : accent;
        ctx.lineWidth = 2;
        poly(ctx, 0, 0, 32 - r * 8, 6 + r * 2, t * (0.5 + r * 0.4) * (r % 2 ? -1 : 1));
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, 0, 6 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    },

    // 3. LAB_PIEGE: wind trap vanes -> curved turbine -> vortex funnel
    lab_piege(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent + "bb";
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 + Math.sin(t) * 0.08;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (lvl === 1) {
        const rot = t * 1.8;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 4; i++) {
          const a = rot + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 14, a, a + 1.15);
          ctx.stroke();
        }
        ctx.fillStyle = "#efe7d6";
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // N2: Vortex funnel + captured particles
        for (let i = 0; i < 16; i++) {
          const u = (i / 16 + t * 0.35) % 1;
          const ang = u * Math.PI * 5;
          const rad = (1 - u) * 34;
          ctx.fillStyle = i % 2 === 0 ? accent : "#22d3ee";
          ctx.globalAlpha = 0.25 + 0.75 * u;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.75, 2.2 + u * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 10 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },

    // 4. JAR_FLORE: stem -> terraced plateau -> gravity droplets (N2a) / suspended orbs (N2b) -> luminous canopy (N3)
    jar_flore(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      const bob = Math.sin(t * 2.1) * 3;

      if (lvl === 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 28);
        ctx.quadraticCurveTo(cx - 8, cy + 4, cx, cy - 14 + bob);
        ctx.stroke();
        ctx.fillStyle = accent + "44";
        ctx.beginPath();
        ctx.ellipse(cx + 10, cy - 6 + bob, 11, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        return;
      }

      if (lvl === 1) {
        ctx.fillStyle = accent + "2c";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12 + bob, 36, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          const sx = cx + i * 16;
          ctx.beginPath();
          ctx.moveTo(sx, cy + 10 + bob);
          ctx.lineTo(sx, cy - 12 - Math.abs(i - 1) * 4 + bob);
          ctx.stroke();
          ctx.fillStyle = "#bef264";
          ctx.beginPath();
          ctx.arc(sx, cy - 14 - Math.abs(i - 1) * 4 + bob, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (lvl === 2 && !isB) {
        // N2a: Anti-gravity droplets (liquéfaction!)
        ctx.fillStyle = accent + "22";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 20, 32, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const phase = (t * 0.7 + i * 0.25) % 1;
          const dx = cx - 21 + i * 14;
          const dy = cy + 16 - phase * 42;
          ctx.fillStyle = "#38bdf8";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(dx, dy, 4 + (1 - phase) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 2 && isB) {
        // N2b: Suspended Garden Spheres
        for (let i = 0; i < 3; i++) {
          const a = t * 0.8 + (i * Math.PI * 2) / 3;
          const px = cx + Math.cos(a) * 24;
          const py = cy + Math.sin(a) * 14;
          ctx.fillStyle = accent + "33";
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#bef264";
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      // N3: Luminous Canopy
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 32);
      ctx.lineTo(cx, cy - 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        const lx = cx + Math.cos(a) * 28;
        const ly = cy - 4 + Math.sin(a) * 20 + Math.sin(t * 2.5 + i) * 2;
        ctx.fillStyle = accent + "44";
        ctx.strokeStyle = "#bef264";
        ctx.lineWidth = 1.6;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    },

    // 5. JAR_COUVEUSE: quiet dome -> DNA double-helix -> alembic (N2a) / swarm (N2b) -> miniature biosphere (N3)
    jar_couveuse(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      if (lvl === 0) {
        ctx.fillStyle = accent + "22";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 24, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        return;
      }

      if (lvl === 1) {
        // Double helix
        for (let i = 0; i < 9; i++) {
          const y = cy - 24 + i * 6;
          const off = Math.sin(t * 2.8 + i * 0.7) * 18;
          ctx.strokeStyle = accent + "66";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - off, y);
          ctx.lineTo(cx + off, y);
          ctx.stroke();
          ctx.fillStyle = "#84cc16";
          ctx.beginPath(); ctx.arc(cx - off, y, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#22d3ee";
          ctx.beginPath(); ctx.arc(cx + off, y, 3, 0, Math.PI * 2); ctx.fill();
        }
        return;
      }

      if (lvl === 2 && !isB) {
        // N2a: Distilling Alembic (synergy unlocked!)
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "rgba(56,189,248,0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 10, cy + 8, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 10);
        ctx.quadraticCurveTo(cx + 12, cy - 26, cx + 24, cy + 4);
        ctx.stroke();
        const dropY = cy + 6 + ((t * 24) % 20);
        ctx.fillStyle = "#fde047";
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx + 24, dropY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return;
      }

      if (lvl === 2 && isB) {
        // N2b: Orbiting Firefly Swarm
        for (let i = 0; i < 8; i++) {
          const a = t * (1.1 + (i % 3) * 0.4) + i * 0.8;
          const rx = 20 + (i % 2) * 14;
          const ry = 14 + (i % 3) * 6;
          ctx.fillStyle = i % 2 === 0 ? "#bef264" : "#22d3ee";
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        return;
      }

      // N3: Living Biosphere Orb
      ctx.strokeStyle = "#84cc16";
      ctx.fillStyle = "rgba(132,204,22,0.16)";
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "#84cc16";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 0 ? "#bef264" : i === 1 ? "#22d3ee" : "#f5a623";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 30, 12, t * 0.6 + i * 1.05, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#bef264";
      ctx.beginPath();
      ctx.arc(cx, cy, 6 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    },

    // 6. JAR_BOSQUET: standing stones -> vibrating spires -> 5-crystal chime choir
    jar_bosquet(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      const count = lvl === 0 ? 2 : lvl === 1 ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const x = cx + (i - (count - 1) * 0.5) * (count === 5 ? 17 : 24);
        const sh = (count === 5 ? 46 - Math.abs(i - 2) * 8 : 34 - i * 4);
        const vibe = lvl >= 1 ? Math.sin(t * (4 + i) + i) * (lvl === 2 ? 2.8 : 1.2) : 0;
        ctx.fillStyle = lvl === 2 ? "#22d3ee33" : accent + "22";
        ctx.strokeStyle = lvl === 2 ? (i % 2 === 0 ? "#bef264" : "#22d3ee") : accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - 6, cy + 28);
        ctx.lineTo(x + vibe, cy + 28 - sh);
        ctx.lineTo(x + 6, cy + 28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (lvl >= 2) {
        const r = 10 + ((t * 28) % 34);
        ctx.strokeStyle = `rgba(190,242,100,${Math.max(0, 1 - r / 44)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    },

    // 7. ATE_FOIRE: lantern -> spark arches -> twin diplo rings (N2a) / pilgrim gate (N2b) -> crown (N3)
    ate_foire(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);

      if (lvl === 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        poly(ctx, cx, cy, 14, 4, 0);
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (lvl === 1) {
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i === 1 ? "#fb7185" : accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy + 22, 16 + i * 10, Math.PI, 0);
          ctx.stroke();
        }
        for (let i = 0; i < 5; i++) {
          const p = (t * 0.8 + i * 0.2) % 1;
          ctx.fillStyle = "#fbbf24";
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.arc(cx - 24 + i * 12, cy + 16 - p * 40, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        return;
      }

      if (lvl === 2 && !isB) {
        // Twin diplomacy rings
        const drift = Math.sin(t * 2.2) * 3;
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = "#fb7185";
        ctx.beginPath(); ctx.arc(cx - 11 + drift, cy, 19, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#a78bfa";
        ctx.beginPath(); ctx.arc(cx + 11 - drift, cy, 19, 0, Math.PI * 2); ctx.stroke();
        return;
      }

      if (lvl === 2 && isB) {
        // Pilgrim Gate
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 12, 24, Math.PI, 0);
        ctx.lineTo(cx + 24, cy + 28);
        ctx.moveTo(cx - 24, cy + 12);
        ctx.lineTo(cx - 24, cy + 28);
        ctx.stroke();
        ctx.fillStyle = "#22d3ee44";
        ctx.beginPath();
        ctx.arc(cx, cy + 6, 12 + Math.sin(t * 3.5) * 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // N3: Amphitheater Crown
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.2;
      poly(ctx, 0, 0, 28, 8, t * 0.4);
      ctx.stroke();
      ctx.strokeStyle = "#fb7185";
      poly(ctx, 0, 0, 18, 6, -t * 0.7);
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    },

    // 8. ATE_ASTRO: slate compass -> spinning armillary -> nested laser polyhedron
    ate_astro(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = lvl >= 2 ? "#38bdf8" : accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      if (lvl === 0) {
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(0, 18);
        ctx.moveTo(-18, 0); ctx.lineTo(18, 0);
        ctx.stroke();
      } else if (lvl === 1) {
        ctx.beginPath(); ctx.ellipse(0, 0, 26, 10, t * 0.8, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 26, 10, -t * 0.8 + 1.2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        for (let i = 0; i < 2; i++) {
          ctx.strokeStyle = i === 0 ? "#38bdf8" : "#f5a623";
          ctx.lineWidth = 2;
          poly(ctx, 0, 0, 22 - i * 8, 5 + i, t * (i === 0 ? 0.9 : -1.5));
          ctx.stroke();
        }
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },

    // 9. ATE_CRISTAL: wireframe prism -> beam splitter -> cut lens (N2) -> star-prism (N3)
    ate_cristal(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.8;
        poly(ctx, 0, 0, 22, 3, -Math.PI / 2);
        ctx.stroke();
      } else if (lvl === 1) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-10, 0); ctx.stroke();
        poly(ctx, 0, 0, 20, 3, -Math.PI / 2);
        ctx.fillStyle = "rgba(250,204,21,0.2)";
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.stroke();
        const cols = ["#f43f5e", "#f5a623", "#22d3ee"];
        cols.forEach((c, i) => {
          ctx.strokeStyle = c;
          ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(44, (i - 1) * 16); ctx.stroke();
        });
      } else if (lvl === 2) {
        // Cut crystal lens (Indice 47!)
        ctx.fillStyle = "rgba(34,211,238,0.22)";
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.4;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-42, 0); ctx.lineTo(42, 0);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // N3: Transcendent Sumerian Star-Prism
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 20;
        poly(ctx, 0, 0, 30, 4, t * 0.6);
        ctx.stroke();
        poly(ctx, 0, 0, 30, 4, t * 0.6 + Math.PI / 4);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(0, 0, 7 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },

    // 10. EXT_TURBINE: drill head -> spinning cyan rotor -> rail shuttle -> pulsing core
    ext_turbine(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -20); ctx.lineTo(16, -20); ctx.lineTo(0, 22); ctx.closePath();
        ctx.stroke();
      } else if (lvl === 1) {
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 6; i++) {
          const a = t * 2.1 + (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
          ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fillStyle = "#082f49"; ctx.fill(); ctx.stroke();
      } else if (lvl === 2) {
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-40, 12); ctx.lineTo(40, 12); ctx.stroke();
        const sx = Math.sin(t * 2) * 22;
        ctx.fillStyle = "#22d3ee";
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 12;
        ctx.fillRect(sx - 12, -4, 24, 14);
        ctx.shadowBlur = 0;
      } else {
        const pulse = 18 + Math.sin(t * 4) * 3;
        ctx.fillStyle = "rgba(251,146,60,0.3)";
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 2.4;
        ctx.shadowColor = "#fb923c";
        ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(0, 0, pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },

    // 11. EXT_SONDE: radar dish -> hovering orb -> twin sonar emitters
    ext_sonde(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 8, 20, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -14); ctx.stroke();
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath(); ctx.arc(0, -16, 3.5, 0, Math.PI * 2); ctx.fill();
      } else if (lvl === 1) {
        const bob = Math.sin(t * 3) * 4;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, bob, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, bob, 6, 0, Math.PI * 2); ctx.fillStyle = "#22d3ee"; ctx.fill();
        const r = 18 + ((t * 22) % 24);
        ctx.globalAlpha = Math.max(0, 1 - r / 42);
        ctx.beginPath(); ctx.arc(0, bob, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        for (const s of [-1, 1]) {
          const px = s * 18;
          ctx.strokeStyle = "#22d3ee";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, 0, 8, 0, Math.PI * 2); ctx.stroke();
          const r = 10 + ((t * 28 + (s > 0 ? 12 : 0)) % 26);
          ctx.globalAlpha = Math.max(0, 1 - r / 36);
          ctx.beginPath(); ctx.arc(px, 0, r, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = "#fef08a";
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },

    // 12. GEO_TIGES: cracks -> terraform rods -> suspended plateaus (N2a) / canyon bridge (N2b) -> sky-canopy (N3)
    geo_tiges(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-36, 18); ctx.lineTo(-10, 12); ctx.lineTo(6, 22); ctx.lineTo(36, 14);
        ctx.stroke();
      } else if (lvl === 1) {
        for (const ox of [-20, 0, 20]) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(ox, 26); ctx.lineTo(ox, -12 + Math.sin(t * 2 + ox) * 3); ctx.stroke();
          ctx.fillStyle = "#fde68a";
          ctx.beginPath(); ctx.arc(ox, -14 + Math.sin(t * 2 + ox) * 3, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (lvl === 2 && !isB) {
        for (let i = 0; i < 3; i++) {
          const px = -26 + i * 26;
          const py = 6 - (i === 1 ? 18 : 0) + Math.sin(t * 1.8 + i) * 4;
          ctx.fillStyle = accent + "33";
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(px, py, 20, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (lvl === 2 && isB) {
        ctx.strokeStyle = "#f5a623";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-42, 18); ctx.quadraticCurveTo(0, -24, 42, 18); ctx.stroke();
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(i * 14, 18); ctx.lineTo(i * 14, -2 + Math.abs(i) * 5); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "#bef264";
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const a = Math.PI + (i / 4) * Math.PI;
          const lx = Math.cos(a) * 32, ly = -4 + Math.sin(a) * 18 + Math.sin(t * 2 + i) * 2;
          ctx.fillStyle = "rgba(190,242,100,0.2)";
          ctx.beginPath(); ctx.ellipse(lx, ly, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = "#f5a623";
        ctx.beginPath(); ctx.arc(0, 12, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },

    // 13. GEO_FAUNE: cocoon -> bouncing beasts -> cuddly bees (N2a) / crystal hunters (N2b) -> equipped fauna (N3)
    geo_faune(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      const isB = stageId === "N2b";
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.fillStyle = accent + "28";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 2, 14, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (lvl === 1) {
        for (let i = -1; i <= 1; i++) {
          const by = Math.abs(Math.sin(t * 3 + i * 1.1)) * -18 + 10;
          ctx.fillStyle = accent + "44";
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(i * 22, by, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (lvl === 2 && !isB) {
        for (let i = 0; i < 3; i++) {
          const a = t * 1.8 + i * 2.1;
          const bx = Math.cos(a) * 24, by = Math.sin(a * 2) * 10;
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath(); ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(bx, by - 5, 5, 3, 0.3, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (lvl === 2 && isB) {
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        poly(ctx, 0, -6, 12, 4, t);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(-18, 12 + Math.sin(t * 3) * 4, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(18, 12 + Math.cos(t * 3) * 4, 7, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 4; i++) {
          const a = t * 1.5 + (i * Math.PI) / 2;
          poly(ctx, Math.cos(a) * 26, Math.sin(a) * 26, 5, 3, a);
          ctx.fillStyle = "#22d3ee"; ctx.fill();
        }
      }
      ctx.restore();
    },

    // 14. GEO_TRIBUS: rooted bushes -> mycelium web -> walking Platus/Exglü -> singing forest
    geo_tribus(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2;
        for (const ox of [-18, 0, 18]) {
          ctx.beginPath(); ctx.arc(ox, 12, 10, Math.PI, 0); ctx.stroke();
        }
      } else if (lvl === 1) {
        ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
        for (let i = 0; i < 5; i++) {
          const x = -32 + i * 16;
          ctx.beginPath(); ctx.moveTo(x, -12); ctx.quadraticCurveTo(0, 10 + Math.sin(t * 2 + i) * 6, x, 26); ctx.stroke();
          ctx.fillStyle = "#bef264";
          ctx.beginPath(); ctx.arc(x, -12, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (lvl === 2) {
        for (const s of [-1, 1]) {
          const wx = s * 16 + Math.sin(t * 2 + s) * 8;
          ctx.fillStyle = "#2dd4bf44"; ctx.strokeStyle = "#2dd4bf"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(wx, -2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(wx - 5, 9); ctx.lineTo(wx - 8, 22); ctx.moveTo(wx + 5, 9); ctx.lineTo(wx + 8, 22); ctx.stroke();
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + t * 0.4;
          const x = Math.cos(a) * 24, y = Math.sin(a) * 18;
          ctx.strokeStyle = "#84cc16"; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = i % 2 ? "#facc15" : "#22d3ee";
          ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    },

    // 15. SPA_SERRE: crate -> Earth dome -> pollen-beam terrestrial greenhouse
    spa_serre(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2;
        ctx.strokeRect(-18, -14, 36, 28);
        ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(18, 14); ctx.stroke();
      } else if (lvl === 1) {
        ctx.strokeStyle = "#38bdf8"; ctx.fillStyle = "rgba(56,189,248,0.16)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 14, 28, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#84cc16";
        ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -4); ctx.stroke();
        ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 14, 30, Math.PI, 0); ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = "#84cc16";
        ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t * 24;
        ctx.beginPath(); ctx.moveTo(-36, -24); ctx.lineTo(0, 2); ctx.lineTo(36, -24); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#bef264"; ctx.beginPath(); ctx.arc(0, 0, 7 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },

    // 16. SPA_ZOO: bubble -> animated terrarium -> hybrid synthesis vortex
    spa_zoo(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 22 + lvl * 3, 0, Math.PI * 2); ctx.stroke();
      if (lvl >= 1) {
        for (let i = 0; i < (lvl === 2 ? 4 : 2); i++) {
          const a = t * 1.4 + (i * Math.PI * 2) / (lvl === 2 ? 4 : 2);
          ctx.fillStyle = i % 2 ? "#f97316" : "#84cc16";
          ctx.beginPath(); ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (lvl >= 2) {
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.6;
        poly(ctx, 0, 0, 14, 6, -t * 1.2); ctx.stroke();
      }
      ctx.restore();
    },

    // 17. SPA_MARCHE: trading post -> twin portal stalls -> micro-fluid strange-matter duplicator
    spa_marche(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-24, 16); ctx.lineTo(-24, -10); ctx.lineTo(24, -10); ctx.lineTo(24, 16); ctx.stroke();
      } else if (lvl === 1) {
        for (const s of [-1, 1]) {
          ctx.strokeStyle = s < 0 ? "#c084fc" : "#22d3ee"; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(s * 22, 0, 10, 22, 0, 0, Math.PI * 2); ctx.stroke();
        }
        const ox = Math.sin(t * 2.5) * 18;
        ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(ox, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.2;
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.ellipse(s * 24, 0, 12, 24, 0, 0, Math.PI * 2); ctx.stroke();
        }
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.9 + i / 3) % 1;
          ctx.fillStyle = "#c084fc";
          ctx.beginPath(); ctx.arc(-24 + p * 48, Math.sin(p * Math.PI * 2) * 10, 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    },

    // 18. XEN_SPONGIEUX: moss silhouettes -> Morse-flash puffs -> crowned emperor -> spacefaring fleet
    xen_spongieux(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      const glow = 0.55 + 0.45 * Math.sin(t * (lvl >= 1 ? 5 : 1.5));
      for (const [ox, oy, r] of [[-20, 10, 10], [20, 12, 9], [0, 0, 15]]) {
        ctx.fillStyle = `rgba(20,184,166,${0.18 + glow * 0.25})`;
        ctx.strokeStyle = "#14b8a6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (lvl >= 1) {
          ctx.fillStyle = "#5eead4";
          ctx.beginPath(); ctx.arc(ox, oy, r * 0.28 * glow + 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (lvl >= 2) {
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(-5, -28); ctx.lineTo(0, -20); ctx.lineTo(5, -28); ctx.lineTo(10, -18); ctx.stroke();
      }
      if (lvl >= 3) {
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, 38, 12, t * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    },

    // 19. XEN_ENTITES: drifting orbs -> floating sage halo-beings -> hooded cosmic traders
    xen_entites(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = -1; i <= 1; i++) {
        const y = Math.sin(t * 2.2 + i * 1.3) * 5;
        ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(i * 22, y - 6, 7, 0, Math.PI * 2); ctx.stroke();
        if (lvl >= 1) {
          ctx.strokeStyle = "#a78bfa";
          ctx.beginPath(); ctx.ellipse(i * 22, y - 16, 8, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        if (lvl >= 2) {
          ctx.fillStyle = "rgba(167,139,250,0.22)";
          ctx.beginPath(); ctx.moveTo(i * 22 - 9, y + 18); ctx.lineTo(i * 22, y - 14); ctx.lineTo(i * 22 + 9, y + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();
    },

    // 20. XEN_BIBLIO: neon border café -> wave-rippling xenographic pool -> grand crystal archive
    xen_biblio(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = "#f5a623"; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(-28, i * 10); ctx.lineTo(28, i * 10); ctx.stroke();
        }
      } else if (lvl === 1) {
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 2, 10 + ((t * 18 + i * 12) % 30), 0, Math.PI * 2);
          ctx.globalAlpha = Math.max(0.15, 1 - (((t * 18 + i * 12) % 30) / 34));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          ctx.strokeRect(i * 14 - 4, -18 + Math.abs(i) * 4, 8, 36 - Math.abs(i) * 6);
        }
      }
      ctx.restore();
    },

    // 21. ACA_CULTE: dream clouds -> chanting resonance rings -> Sumerian incantation sigil
    aca_culte(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(-10, 4, 12, 0, Math.PI * 2); ctx.arc(10, 0, 14, 0, Math.PI * 2); ctx.stroke();
      } else if (lvl === 1) {
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i === 1 ? "#fbbf24" : accent; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 12 + i * 9 + Math.sin(t * 3 + i) * 2, 0, Math.PI * 2); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
        poly(ctx, 0, 0, 28, 6, t * 0.5); ctx.stroke();
        poly(ctx, 0, 0, 20, 3, -t * 0.8); ctx.stroke();
        poly(ctx, 0, 0, 20, 3, -t * 0.8 + Math.PI); ctx.stroke();
      }
      ctx.restore();
    },

    // 22. ACA_GUILDE: blueprint compass -> hovering pyramid-architect -> guild constellation
    aca_guilde(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      if (lvl === 0) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(0, -18); ctx.lineTo(16, 20); ctx.stroke();
      } else if (lvl === 1) {
        const py = Math.sin(t * 2.2) * 4;
        ctx.fillStyle = "#f5a62333"; ctx.strokeStyle = "#f5a623"; ctx.lineWidth = 2;
        poly(ctx, 0, py, 24, 3, -Math.PI / 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, py + 4, 4, 0, Math.PI * 2); ctx.fill();
      } else {
        const pts = [[0, -24], [24, -6], [15, 22], [-15, 22], [-24, -6]];
        ctx.strokeStyle = "#f5a623"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.closePath(); ctx.stroke();
        pts.forEach(([x, y], i) => {
          ctx.fillStyle = i % 2 ? "#22d3ee" : "#fbbf24";
          ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.restore();
    },

    // 23. ACA_ROOT: trembling strata -> emerging tentacles -> choreographed fountain -> awakened root-monolith
    aca_root(ctx, cx, cy, w, h, stageId, t, accent) {
      const lvl = stageLevel(stageId);
      drawBackdrop(ctx, cx, cy, w, h, accent, lvl, t);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "rgba(239,231,214,0.35)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-40, 22); ctx.lineTo(40, 22); ctx.stroke();
      const count = lvl === 0 ? 1 : lvl === 1 ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) * 0.5) * 15;
        const sway = Math.sin(t * 2.8 + i * 0.9) * (lvl >= 2 ? 12 : 6);
        const topY = -8 - (lvl >= 2 ? 18 : lvl * 6) + Math.abs(i - 2) * 3;
        ctx.strokeStyle = lvl >= 2 ? "#c084fc" : accent; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x, 22); ctx.quadraticCurveTo(x + sway, 4, x + sway * 0.6, topY); ctx.stroke();
        if (lvl >= 2) {
          ctx.fillStyle = "#facc15";
          ctx.beginPath(); ctx.arc(x + sway * 0.6, topY, 3.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (lvl >= 3) {
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2;
        poly(ctx, 0, -2, 16, 4, t * 0.6); ctx.stroke();
      }
      ctx.restore();
    }
  };

  // ==================== LOW-RES WEBP RASTER CACHE (Weird Exo-Biologie) ====================
  const CARD_IMGS = {};
  const DIST_IMGS = {};
  const LOAD_LISTENERS = [];

  function notifyLoad() {
    for (let i = 0; i < LOAD_LISTENERS.length; i++) {
      try { LOAD_LISTENERS[i](); } catch (_) {}
    }
  }

  function onAssetLoad(cb) {
    if (typeof cb === "function" && !LOAD_LISTENERS.includes(cb)) {
      LOAD_LISTENERS.push(cb);
    }
  }

  function getCachedImage(cache, key, src) {
    let entry = cache[key];
    if (entry) return entry;
    if (typeof Image !== "function") return null;
    const img = new Image();
    entry = { img, ready: false, failed: false };
    cache[key] = entry;
    img.decoding = "async";
    img.onload = () => {
      entry.ready = true;
      notifyLoad();
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = src;
    return entry;
  }

  function drawCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) * 0.5;
    const dy = y + (h - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawCardArt(ctx, cardId, stageId, x, y, w, h, t, accent) {
    const sid = stageId || "N0";
    const lvl = stageLevel(sid);
    const col = accent || "#f5a623";
    const key = `${cardId}-${sid}`;
    const entry = getCachedImage(CARD_IMGS, key, `${ASSET_BASE}assets/cards/${key}.webp`);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (entry && entry.ready && !entry.failed && entry.img.naturalWidth > 0) {
      ctx.fillStyle = "#070b10";
      ctx.fillRect(x, y, w, h);
      drawCover(ctx, entry.img, x, y, w, h);

      // Subtle animated glow aura on evolved stages (lvl >= 2)
      if (lvl >= 2) {
        const pulse = 0.06 + 0.05 * Math.sin((t || 0) * 2.4);
        const hg = ctx.createRadialGradient(
          x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.12,
          x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.56
        );
        hg.addColorStop(0, col + (lvl >= 3 ? "28" : "18"));
        hg.addColorStop(1, "rgba(7,11,16,0)");
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.6 + pulse * 3;
        ctx.fillStyle = hg;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      }

      // Soft corner vignette so overlaid stage/VP/tree badges stay crisp
      const vg = ctx.createRadialGradient(
        x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.3,
        x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72
      );
      vg.addColorStop(0, "rgba(7,11,16,0)");
      vg.addColorStop(1, "rgba(7,11,16,0.52)");
      ctx.fillStyle = vg;
      ctx.fillRect(x, y, w, h);
    } else {
      const fn = ART[cardId] || ART.lab_foyer;
      fn(ctx, x + w * 0.5, y + h * 0.5, w, h, sid, t || 0, col);
    }

    ctx.restore();
  }

  function drawDistrictBg(ctx, districtId, x, y, w, h, accent, isActive) {
    const entry = getCachedImage(DIST_IMGS, districtId, `${ASSET_BASE}assets/districts_hex/${districtId}.webp`);
    if (!entry || !entry.ready || entry.failed || !entry.img.naturalWidth) return false;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * (isActive ? 0.82 : 0.64);
    drawCover(ctx, entry.img, x, y, w, h);
    ctx.restore();
    // Gentle radial veil keeps foreground hex cards crisp while letting the biome shine near the rim
    ctx.save();
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.08, cx, cy, Math.max(w, h) * 0.52);
    if (isActive) {
      rg.addColorStop(0, "rgba(6,12,20,0.20)");
      rg.addColorStop(1, "rgba(6,12,20,0.08)");
    } else {
      rg.addColorStop(0, "rgba(6,12,20,0.34)");
      rg.addColorStop(1, "rgba(6,12,20,0.16)");
    }
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return true;
  }

  function resetFailedAssets() {
    let removed = 0;
    for (const cache of [CARD_IMGS, DIST_IMGS]) {
      for (const key of Object.keys(cache)) {
        if (cache[key] && cache[key].failed) {
          delete cache[key];
          removed += 1;
        }
      }
    }
    if (removed > 0) notifyLoad();
    return removed;
  }

  global.SSSA_V7_CARD_ART = {
    drawCardArt,
    drawDistrictBg,
    stageLevel,
    onAssetLoad,
    resetFailedAssets
  };
})(window);
