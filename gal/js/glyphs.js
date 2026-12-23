/*
 * GALACTIC V1 — Pure Coded Vector Glyphs (Canvas2D + inline SVG parity)
 * 5 Core Resources (Plasma, Alliage, Biomasse, Données, Relique) + System Glyphs (Saut, Scan, Transmission).
 */
(function (global) {
  "use strict";

  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  const DEFS = {
    jump: {
      id: "jump",
      label: "Saut",
      short: "Saut",
      color: "#22d3ee",
      bg: "#062530",
      svg: `<polygon points="12,2.2 20.2,7 20.2,17 12,21.8 3.8,17 3.8,7" fill="rgba(34,211,238,0.18)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.5 14.5L12 6.8l4.5 7.7-4.5-2.1z" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        hexPath(ctx, x, y, r * 0.92);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y - r * 0.52);
        ctx.lineTo(x + r * 0.44, y + r * 0.36);
        ctx.lineTo(x, y + r * 0.14);
        ctx.lineTo(x - r * 0.44, y + r * 0.36);
        ctx.closePath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    plasma: {
      id: "plasma",
      label: "Plasma",
      short: "Plas.",
      color: "#f59e0b",
      bg: "#2d1a04",
      svg: `<polygon points="13.2,2.2 4.8,13.4 11.4,13.4 10.2,21.8 19.2,10.2 12.6,10.2" fill="rgba(245,158,11,0.28)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x + r * 0.14, y - r * 0.92);
        ctx.lineTo(x - r * 0.62, y + r * 0.12);
        ctx.lineTo(x - r * 0.04, y + r * 0.12);
        ctx.lineTo(x - r * 0.18, y + r * 0.94);
        ctx.lineTo(x + r * 0.64, y - r * 0.14);
        ctx.lineTo(x + r * 0.06, y - r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
    alloy: {
      id: "alloy",
      label: "Alliage",
      short: "All.",
      color: "#c084fc",
      bg: "#221038",
      svg: `<polygon points="12,2.6 20.4,8.2 17.2,19.4 6.8,19.4 3.6,8.2" fill="rgba(192,132,252,0.24)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
          const px = x + Math.cos(a) * r * 0.88;
          const py = y + Math.sin(a) * r * 0.88;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    biomass: {
      id: "biomass",
      label: "Biomasse",
      short: "Bio.",
      color: "#84cc16",
      bg: "#162906",
      svg: `<path d="M5.5 18.5C6.5 9.5 13 5 19.2 5.2c.2 6.8-3.8 13-13.7 13.3z" fill="rgba(132,204,22,0.24)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M5.5 18.5L15 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.64, y + r * 0.68);
        ctx.quadraticCurveTo(x - r * 0.56, y - r * 0.56, x + r * 0.72, y - r * 0.68);
        ctx.quadraticCurveTo(x + r * 0.66, y + r * 0.52, x - r * 0.64, y + r * 0.68);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - r * 0.58, y + r * 0.62);
        ctx.lineTo(x + r * 0.34, y - r * 0.3);
        ctx.stroke();
      }
    },
    data: {
      id: "data",
      label: "Données",
      short: "Don.",
      color: "#38bdf8",
      bg: "#082438",
      svg: `<circle cx="12" cy="12" r="8.2" fill="rgba(56,189,248,0.16)" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="8.2" ry="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.86, r * 0.32, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    relic: {
      id: "relic",
      label: "Relique",
      short: "Rel.",
      color: "#facc15",
      bg: "#2d2304",
      svg: `<polygon points="12,2.4 14.8,9 21.6,12 14.8,15 12,21.6 9.2,15 2.4,12 9.2,9" fill="rgba(250,204,21,0.26)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const rad = i % 2 === 0 ? r * 0.94 : r * 0.36;
          const px = x + Math.cos(a) * rad;
          const py = y + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
    probe: {
      id: "probe",
      label: "Scan",
      short: "Scan",
      color: "#2dd4bf",
      bg: "#062925",
      svg: `<circle cx="12" cy="12" r="8" fill="rgba(45,212,191,0.14)" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 12l5.6-5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.84, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + r * 0.62, y - r * 0.62);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    lore: {
      id: "lore",
      label: "Codex",
      short: "Codex",
      color: "#fbbf24",
      bg: "#261705",
      svg: `<rect x="4.5" y="4.5" width="15" height="15" rx="3" fill="rgba(251,191,36,0.2)" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 9.5h7M8.5 13h7M8.5 16.2h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
      draw(ctx, x, y, r) {
        const s = r * 0.72;
        ctx.beginPath();
        ctx.rect(x - s, y - s, s * 2, s * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - s * 0.55, y - s * 0.35);
        ctx.lineTo(x + s * 0.55, y - s * 0.35);
        ctx.moveTo(x - s * 0.55, y + s * 0.08);
        ctx.lineTo(x + s * 0.55, y + s * 0.08);
        ctx.moveTo(x - s * 0.55, y + s * 0.48);
        ctx.lineTo(x + s * 0.15, y + s * 0.48);
        ctx.stroke();
      }
    }
  };

  function get(id) {
    return DEFS[id] || DEFS.alloy;
  }

  function drawGlyph(ctx, id, x, y, r, opts) {
    const def = get(id);
    const o = opts || {};
    ctx.save();
    ctx.strokeStyle = o.stroke || def.color;
    ctx.fillStyle = o.fill || (def.color + "38");
    ctx.lineWidth = o.lineWidth != null ? o.lineWidth : Math.max(1.4, r * 0.16);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (o.glow) {
      ctx.shadowColor = o.glowColor || def.color;
      ctx.shadowBlur = o.glow;
    }
    def.draw(ctx, x, y, r);
    ctx.restore();
  }

  function glyphSvg(id, size) {
    const def = get(id);
    const s = size || 16;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="color:${def.color}" aria-hidden="true">${def.svg}</svg>`;
  }

  function formatTokensHtml(map, opts) {
    if (!map) return "";
    const o = opts || {};
    const size = o.size || 14;
    const sign = o.sign || "";
    const cls = o.cls || "";
    const entries = Object.entries(map).filter(([, v]) => v > 0);
    if (!entries.length) return "";
    return `<span class="g-formula ${cls}">${entries
      .map(([k, v]) => `<span class="g-tok">${sign}${v}${glyphSvg(k, size)}</span>`)
      .join("")}</span>`;
  }

  global.GALACTIC_GLYPHS = {
    DEFS,
    RES_KEYS: ["plasma", "alloy", "biomass", "data", "relic"],
    get,
    drawGlyph,
    glyphSvg,
    formatTokensHtml,
    hexPath
  };
})(window);
