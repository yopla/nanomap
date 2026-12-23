/*
 * SSSA V7 Demo — Pure Coded Vector Glyphs (Canvas2D + inline SVG parity)
 * Zero bitmaps. Crisp at any DPR / zoom level.
 */
(function (global) {
  "use strict";

  const DEFS = {
    iph: {
      id: "iph",
      label: "IPH",
      color: "#22d3ee",
      bg: "#072630",
      svg: `<path d="M12 2.5L20 7.2v9.6L12 21.5 4 16.8V7.2z" fill="rgba(34,211,238,0.18)" stroke="currentColor" stroke-width="2"/><path d="M7.5 12h9M12 7.5l4.5 4.5-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
      draw(ctx, x, y, r) {
        hexPath(ctx, x, y, r * 0.92);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - r * 0.44, y);
        ctx.lineTo(x + r * 0.42, y);
        ctx.moveTo(x, y - r * 0.42);
        ctx.lineTo(x + r * 0.42, y);
        ctx.lineTo(x, y + r * 0.42);
        ctx.stroke();
      }
    },
    matter: {
      id: "matter",
      label: "Matière",
      color: "#c084fc",
      bg: "#211036",
      svg: `<polygon points="12,2.5 20.5,12 12,21.5 3.5,12" fill="rgba(192,132,252,0.22)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x, y - r * 0.92);
        ctx.lineTo(x + r * 0.86, y);
        ctx.lineTo(x, y + r * 0.92);
        ctx.lineTo(x - r * 0.86, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    researcher: {
      id: "researcher",
      label: "Équipe",
      color: "#efe7d6",
      bg: "#1f2730",
      svg: `<circle cx="12" cy="7.5" r="3.4" fill="rgba(239,231,214,0.22)" stroke="currentColor" stroke-width="2"/><path d="M5 19.5c0-3.8 3.2-6.2 7-6.2s7 2.4 7 6.2" fill="rgba(239,231,214,0.14)" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y - r * 0.34, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y + r * 0.72, r * 0.66, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    },
    energy: {
      id: "energy",
      label: "Énergie",
      color: "#f5a623",
      bg: "#2d1b04",
      svg: `<polygon points="13.2,2.2 4.8,13.4 11.4,13.4 10.2,21.8 19.2,10.2 12.6,10.2" fill="rgba(245,166,35,0.28)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>`,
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
    plant: {
      id: "plant",
      label: "Flore",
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
    knowledge: {
      id: "knowledge",
      label: "Savoir",
      color: "#38bdf8",
      bg: "#082438",
      svg: `<circle cx="12" cy="12" r="8.2" fill="rgba(56,189,248,0.16)" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="8.2" ry="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.86, r * 0.32, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.19, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    diplo: {
      id: "diplo",
      label: "Diplo",
      color: "#fb7185",
      bg: "#2d0b17",
      svg: `<circle cx="9.2" cy="12" r="5.4" fill="rgba(251,113,133,0.18)" stroke="currentColor" stroke-width="1.9"/><circle cx="14.8" cy="12" r="5.4" fill="rgba(251,113,133,0.18)" stroke="currentColor" stroke-width="1.9"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x - r * 0.28, y, r * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + r * 0.28, y, r * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    },
    exobio: {
      id: "exobio",
      label: "Exobio",
      color: "#2dd4bf",
      bg: "#072b28",
      svg: `<path d="M12 4c4 3 6 7 3.5 11.5L12 20l-3.5-4.5C6 11 8 7 12 4z" fill="rgba(45,212,191,0.2)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="10.2" cy="11.2" r="1.2" fill="currentColor"/><circle cx="13.8" cy="11.2" r="1.2" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y - r * 0.14, r * 0.62, Math.PI, 0);
        ctx.quadraticCurveTo(x + r * 0.62, y + r * 0.58, x, y + r * 0.86);
        ctx.quadraticCurveTo(x - r * 0.62, y + r * 0.58, x - r * 0.62, y - r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - r * 0.22, y - r * 0.08, r * 0.12, 0, Math.PI * 2);
        ctx.arc(x + r * 0.22, y - r * 0.08, r * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    },
    animal: {
      id: "animal",
      label: "Faune",
      color: "#f97316",
      bg: "#2b1206",
      svg: `<circle cx="12" cy="14" r="5" fill="rgba(249,115,22,0.24)" stroke="currentColor" stroke-width="1.8"/><circle cx="7.2" cy="8.5" r="2.2" fill="rgba(249,115,22,0.24)" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="6.2" r="2.2" fill="rgba(249,115,22,0.24)" stroke="currentColor" stroke-width="1.7"/><circle cx="16.8" cy="8.5" r="2.2" fill="rgba(249,115,22,0.24)" stroke="currentColor" stroke-width="1.7"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y + r * 0.24, r * 0.48, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        for (const [dx, dy] of [[-0.46, -0.3], [0, -0.52], [0.46, -0.3]]) {
          ctx.beginPath();
          ctx.arc(x + dx * r, y + dy * r, r * 0.2, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }
    },
    xeno: {
      id: "xeno",
      label: "Xéno",
      color: "#14b8a6",
      bg: "#052624",
      svg: `<circle cx="12" cy="12" r="8" fill="rgba(20,184,166,0.16)" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="4.2" fill="rgba(20,184,166,0.3)" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>`,
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.setLineDash([r * 0.32, r * 0.22]);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.48, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        ctx.restore();
      }
    },
    strati: {
      id: "strati",
      label: "Strati",
      color: "#fb923c",
      bg: "#2d1405",
      svg: `<polygon points="12,3.5 20.5,8 12,12.5 3.5,8" fill="rgba(251,146,60,0.24)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x, y - r * 0.72);
        ctx.lineTo(x + r * 0.82, y - r * 0.28);
        ctx.lineTo(x, y + r * 0.16);
        ctx.lineTo(x - r * 0.82, y - r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - r * 0.82, y + r * 0.18);
        ctx.lineTo(x, y + r * 0.62);
        ctx.lineTo(x + r * 0.82, y + r * 0.18);
        ctx.moveTo(x - r * 0.82, y + r * 0.56);
        ctx.lineTo(x, y + r * 0.94);
        ctx.lineTo(x + r * 0.82, y + r * 0.56);
        ctx.stroke();
      }
    },
    device: {
      id: "device",
      label: "Outil",
      color: "#94a3b8",
      bg: "#16202e",
      svg: `<circle cx="12" cy="12" r="3.4" fill="rgba(148,163,184,0.22)" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
      draw(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
          ctx.lineTo(x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88);
          ctx.stroke();
        }
      }
    },
    artefact: {
      id: "artefact",
      label: "Artefact",
      color: "#facc15",
      bg: "#2d2304",
      svg: `<polygon points="12,2.5 14.8,9 21.5,12 14.8,15 12,21.5 9.2,15 2.5,12 9.2,9" fill="rgba(250,204,21,0.26)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/>`,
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
      label: "Sonde",
      color: "#22d3ee",
      bg: "#072630",
      svg: `<circle cx="12" cy="12" r="8" fill="rgba(34,211,238,0.12)" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 12l5.6-5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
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
      label: "Lore",
      color: "#f5a623",
      bg: "#261705",
      svg: `<rect x="4.5" y="4.5" width="15" height="15" rx="3" fill="rgba(245,166,35,0.2)" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 9.5h7M8.5 13h7M8.5 16.2h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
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

  function get(id) {
    return DEFS[id] || DEFS.matter;
  }

  function drawGlyph(ctx, id, x, y, r, opts) {
    const def = get(id);
    const o = opts || {};
    ctx.save();
    ctx.strokeStyle = o.stroke || def.color;
    ctx.fillStyle = o.fill || (def.color + "36");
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

  global.SSSA_V7_GLYPHS = {
    DEFS,
    get,
    drawGlyph,
    glyphSvg,
    formatTokensHtml,
    hexPath
  };
})(window);
