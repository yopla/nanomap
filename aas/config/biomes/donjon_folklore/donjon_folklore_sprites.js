// Sprites vectoriels SVG pré-rendus + surcouches animées (thème « Les robots mineurs »)
// (config/biomes/donjon_folklore/donjon_folklore_sprites.js)
(function () {
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});

  const ROOM_SVGS = {
    antre: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="6" y="10" width="52" height="44" rx="10" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
        <rect x="12" y="16" width="18" height="32" rx="4" fill="#334155" stroke="#64748b" stroke-width="2"/>
        <rect x="34" y="16" width="18" height="32" rx="4" fill="#334155" stroke="#64748b" stroke-width="2"/>
        <path d="M22 21 L16 32 L21 32 L18 42 L27 29 L22 29 Z" fill="#facc15" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M44 21 L38 32 L43 32 L40 42 L49 29 L44 29 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>`,
    couvoir: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="38" width="48" height="16" rx="5" fill="#164e63" stroke="#0f172a" stroke-width="3"/>
        <path d="M14 38 C14 14 50 14 50 38 Z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="2.5"/>
        <rect x="20" y="30" width="5" height="10" rx="2" fill="#fde68a" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M12 31 C12 20 33 20 33 31 Z" fill="#f472b6" stroke="#0f172a" stroke-width="2"/>
        <rect x="38" y="32" width="4" height="8" rx="2" fill="#fde68a" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M31 33 C31 24 49 24 49 33 Z" fill="#34d399" stroke="#0f172a" stroke-width="2"/>
        <circle cx="19" cy="25" r="2" fill="#fff"/>
        <circle cx="42" cy="28" r="1.7" fill="#fff"/>
      </svg>`,
    tresor: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="16" width="48" height="38" rx="7" fill="#422006" stroke="#0f172a" stroke-width="3"/>
        <polygon points="14,44 20,34 34,34 28,44" fill="#fbbf24" stroke="#0f172a" stroke-width="2"/>
        <polygon points="28,44 34,34 48,34 42,44" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
        <polygon points="21,34 27,24 41,24 35,34" fill="#fde047" stroke="#0f172a" stroke-width="2"/>
        <circle cx="48" cy="24" r="6" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
        <circle cx="18" cy="24" r="4" fill="#fef08a" stroke="#0f172a" stroke-width="1.8"/>
      </svg>`,
    scierie: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="34" width="48" height="18" rx="4" fill="#78350f" stroke="#0f172a" stroke-width="3"/>
        <rect x="12" y="38" width="40" height="6" rx="2" fill="#d97706"/>
        <rect x="16" y="14" width="32" height="14" rx="4" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
        <circle cx="32" cy="34" r="13" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>
        <circle cx="32" cy="34" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
      </svg>`,
    fonderie: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 52 L16 14 L48 14 L52 52 Z" fill="#334155" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
        <rect x="20" y="8" width="24" height="8" rx="3" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
        <path d="M22 50 L22 33 C22 26 42 26 42 33 L42 50 Z" fill="#7c2d12" stroke="#0f172a" stroke-width="2.5"/>
        <path d="M26 50 L26 37 C26 32 38 32 38 37 L38 50 Z" fill="#fb923c"/>
        <ellipse cx="32" cy="46" rx="6" ry="3.5" fill="#fef08a"/>
      </svg>`,
    atelier: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="38" width="48" height="14" rx="5" fill="#334155" stroke="#0f172a" stroke-width="3"/>
        <circle cx="16" cy="45" r="4" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <circle cx="32" cy="45" r="4" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <circle cx="48" cy="45" r="4" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <path d="M20 38 L24 18 L40 22 L44 31" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="24" cy="18" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
        <circle cx="40" cy="22" r="4" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      </svg>`,
    bibliotheque: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="12" width="44" height="40" rx="6" fill="#1e1b4b" stroke="#0f172a" stroke-width="3"/>
        <rect x="16" y="18" width="32" height="18" rx="3" fill="#0f172a" stroke="#6366f1" stroke-width="2"/>
        <path d="M20 29 L27 23 L33 27 L44 21" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="16" y="40" width="12" height="6" rx="2" fill="#818cf8"/>
        <circle cx="38" cy="43" r="3" fill="#4ade80"/>
        <circle cx="46" cy="43" r="3" fill="#facc15"/>
      </svg>`,
    alchimie: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="42" width="40" height="12" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
        <polygon points="32,10 44,28 32,44 20,28" fill="#38bdf8" stroke="#0f172a" stroke-width="2.5"/>
        <polygon points="32,14 40,28 32,40 24,28" fill="#7dd3fc" opacity="0.7"/>
        <circle cx="16" cy="22" r="5" fill="#c084fc" stroke="#0f172a" stroke-width="2"/>
        <circle cx="48" cy="24" r="5" fill="#34d399" stroke="#0f172a" stroke-width="2"/>
      </svg>`,
    thermes: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="20" width="44" height="32" rx="8" fill="#134e4a" stroke="#0f172a" stroke-width="3"/>
        <rect x="15" y="25" width="34" height="22" rx="5" fill="#14b8a6" stroke="#0f172a" stroke-width="2"/>
        <path d="M18 36 Q26 30 34 36 T48 36" fill="none" stroke="#ccfbf1" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="14" y="10" width="8" height="12" rx="3" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <rect x="42" y="10" width="8" height="12" rx="3" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
      </svg>`,
    taverne: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="32" cy="40" rx="22" ry="13" fill="#7c2d12" stroke="#0f172a" stroke-width="3"/>
        <rect x="18" y="20" width="12" height="17" rx="3" fill="#fbbf24" stroke="#0f172a" stroke-width="2"/>
        <rect x="20" y="17" width="8" height="4" rx="2" fill="#fef3c7"/>
        <rect x="34" y="23" width="11" height="14" rx="3" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>
        <rect x="36" y="20" width="7" height="4" rx="2" fill="#e0f2fe"/>
      </svg>`,
    caserne: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <polygon points="32,10 52,18 48,44 32,54 16,44 12,18" fill="#4c0519" stroke="#0f172a" stroke-width="3"/>
        <polygon points="32,16 46,22 43,41 32,48 21,41 18,22" fill="#e11d48" stroke="#0f172a" stroke-width="2"/>
        <circle cx="32" cy="31" r="7" fill="#fbbf24" stroke="#0f172a" stroke-width="2"/>
      </svg>`,
    sanctuaire: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="22" fill="#2e1065" stroke="#0f172a" stroke-width="3"/>
        <circle cx="32" cy="32" r="15" fill="none" stroke="#c084fc" stroke-width="3" stroke-dasharray="6 4"/>
        <circle cx="32" cy="32" r="8" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>
        <circle cx="32" cy="32" r="3.5" fill="#fff"/>
      </svg>`
  };

  const ADVISOR_SVGS = {
    chanceliere: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#451a03" stroke="#fbbf24" stroke-width="3"/>
        <rect x="18" y="26" width="28" height="22" rx="7" fill="#78350f" stroke="#161326" stroke-width="2.5"/>
        <circle cx="32" cy="24" r="13" fill="#fde68a" stroke="#161326" stroke-width="2.5"/>
        <path d="M19 20 L25 10 L32 16 L39 10 L45 20 Z" fill="#fbbf24" stroke="#161326" stroke-width="2"/>
        <circle cx="27" cy="25" r="2.2" fill="#161326"/>
        <circle cx="37" cy="25" r="2.2" fill="#161326"/>
        <rect x="23" y="34" width="18" height="10" rx="2" fill="#fef3c7" stroke="#161326" stroke-width="1.8"/>
      </svg>`,
    general: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#450a0a" stroke="#f87171" stroke-width="3"/>
        <rect x="17" y="30" width="30" height="19" rx="6" fill="#991b1b" stroke="#161326" stroke-width="2.5"/>
        <circle cx="32" cy="25" r="12" fill="#cbd5e1" stroke="#161326" stroke-width="2.5"/>
        <path d="M18 22 C18 11 46 11 46 22 Z" fill="#64748b" stroke="#161326" stroke-width="2.2"/>
        <rect x="23" y="22" width="18" height="5" rx="2" fill="#ef4444"/>
      </svg>`,
    archimage: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#2e1065" stroke="#a78bfa" stroke-width="3"/>
        <circle cx="32" cy="31" r="11" fill="#ddd6fe" stroke="#161326" stroke-width="2.5"/>
        <path d="M14 24 L50 24 L38 19 L32 6 L26 19 Z" fill="#6d28d9" stroke="#161326" stroke-width="2.2"/>
        <circle cx="28" cy="31" r="2" fill="#38bdf8"/>
        <circle cx="36" cy="31" r="2" fill="#38bdf8"/>
        <circle cx="48" cy="43" r="6" fill="#38bdf8" stroke="#161326" stroke-width="2"/>
      </svg>`,
    tribun: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#052e16" stroke="#4ade80" stroke-width="3"/>
        <rect x="18" y="32" width="28" height="18" rx="7" fill="#15803d" stroke="#161326" stroke-width="2.5"/>
        <circle cx="32" cy="24" r="12" fill="#fed7aa" stroke="#161326" stroke-width="2.5"/>
        <path d="M21 18 C24 12 40 12 43 18" fill="none" stroke="#166534" stroke-width="5" stroke-linecap="round"/>
        <circle cx="27.5" cy="24" r="2" fill="#161326"/>
        <circle cx="36.5" cy="24" r="2" fill="#161326"/>
        <path d="M28 29 Q32 33 36 29" fill="none" stroke="#161326" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    bouffon: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#082f49" stroke="#38bdf8" stroke-width="3"/>
        <circle cx="32" cy="30" r="12" fill="#fef08a" stroke="#161326" stroke-width="2.5"/>
        <path d="M18 22 L10 12 L25 18 L32 8 L39 18 L54 12 L46 22 Z" fill="#0284c7" stroke="#161326" stroke-width="2"/>
        <circle cx="10" cy="12" r="3" fill="#facc15"/>
        <circle cx="32" cy="8" r="3" fill="#f472b6"/>
        <circle cx="54" cy="12" r="3" fill="#facc15"/>
        <circle cx="27.5" cy="30" r="2" fill="#161326"/>
        <circle cx="36.5" cy="30" r="2" fill="#161326"/>
        <path d="M26 35 Q32 40 38 35" fill="none" stroke="#e11d48" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
  };

  const imgCache = new Map();

  function getSvgImage(cacheKey, svgMarkup) {
    if (typeof Image === "undefined") return null;
    if (imgCache.has(cacheKey)) return imgCache.get(cacheKey);
    const entry = { img: null, ready: false };
    imgCache.set(cacheKey, entry);
    try {
      const im = new Image();
      im.onload = () => {
        entry.ready = true;
      };
      im.src = "data:image/svg+xml;utf8," + encodeURIComponent(String(svgMarkup || "").trim());
      entry.img = im;
    } catch (_e) {}
    return entry;
  }

  function getRoomImage(roomId) {
    const svg = ROOM_SVGS[roomId];
    if (!svg) return null;
    return getSvgImage(`room_${roomId}`, svg);
  }

  function getAdvisorSvg(advisorId) {
    return ADVISOR_SVGS[advisorId] || ADVISOR_SVGS.chanceliere;
  }

  function drawGear(ctx, x, y, r, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke || "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const rr = (i & 1) === 0 ? r : r * 0.74;
      const a = (i * Math.PI) / teeth;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRoomSpriteAnimated(ctx, roomDef, tile, cx, cy, timeSec, tileSize) {
    const half = tileSize * 0.5;
    const x0 = cx - half;
    const y0 = cy - half;
    const rid = roomDef.id;

    // Plaque de sol industrielle propre
    ctx.fillStyle = roomDef.floorColor || "#1f2937";
    ctx.fillRect(x0 + 1, y0 + 1, tileSize - 2, tileSize - 2);

    // Bordure néon/acier de la pièce
    ctx.strokeStyle = roomDef.trimColor || "#f59e0b";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x0 + 2, y0 + 2, tileSize - 4, tileSize - 4);

    // Rivets aux coins
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x0 + 4, y0 + 4, 2, 2);
    ctx.fillRect(x0 + tileSize - 6, y0 + 4, 2, 2);
    ctx.fillRect(x0 + 4, y0 + tileSize - 6, 2, 2);
    ctx.fillRect(x0 + tileSize - 6, y0 + tileSize - 6, 2, 2);

    // Sprite vectoriel SVG centré
    const entry = getRoomImage(rid);
    const sz = tileSize * 0.74;
    if (entry && entry.ready && entry.img) {
      ctx.drawImage(entry.img, cx - sz * 0.5, cy - sz * 0.5, sz, sz);
    }

    // Surcouche animée propre à chaque pièce
    const phase = tile.gx * 1.3 + tile.gy * 2.1;
    if (rid === "antre") {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5 + phase);
      ctx.fillStyle = `rgba(74, 222, 128, ${(0.45 + 0.45 * pulse).toFixed(2)})`;
      ctx.fillRect(cx - 12, cy - 16, 24 * (0.4 + 0.6 * pulse), 2.5);
    } else if (rid === "couvoir") {
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 2.6 + phase);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.45 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 14 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (rid === "tresor") {
      const tw = Math.max(0, Math.sin(timeSec * 4.2 + phase));
      if (tw > 0.35) {
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(cx - 9 + Math.sin(phase) * 8, cy - 10, 2.6 * tw, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (rid === "scierie") {
      drawGear(ctx, cx, cy + 1, 9, 8, timeSec * 4.5, "#cbd5e1", "#0f172a");
    } else if (rid === "fonderie") {
      const glow = 0.55 + 0.45 * Math.sin(timeSec * 5.2 + phase);
      ctx.fillStyle = `rgba(251, 146, 60, ${(0.45 * glow).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy + 7, 9 + glow * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "atelier") {
      drawGear(ctx, cx - 8, cy - 6, 6.5, 6, timeSec * 2.4, "#facc15", "#0f172a");
      drawGear(ctx, cx + 6, cy - 4, 5, 6, -timeSec * 3.1, "#94a3b8", "#0f172a");
    } else if (rid === "bibliotheque") {
      const blink = ((Math.floor(timeSec * 3 + phase) % 2) === 0);
      ctx.fillStyle = blink ? "#38bdf8" : "#c084fc";
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "alchimie") {
      const yOff = Math.sin(timeSec * 3.2 + phase) * 2.2;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy + yOff, 14, 0, Math.PI * 2);
      ctx.stroke();
    } else if (rid === "thermes") {
      const rise = ((timeSec * 14 + phase * 6) % 16);
      ctx.fillStyle = `rgba(204, 251, 241, ${(1 - rise / 16) * 0.6})`;
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 4 - rise, 2.8, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy - 6 - ((rise + 8) % 16), 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "taverne") {
      const glow = 0.5 + 0.5 * Math.sin(timeSec * 3.8 + phase);
      ctx.fillStyle = `rgba(251, 191, 36, ${(0.32 * glow).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (rid === "caserne") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 2.2);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.restore();
    } else if (rid === "sanctuaire") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 1.8);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  DF.sprites = {
    ROOM_SVGS,
    ADVISOR_SVGS,
    getRoomImage,
    getAdvisorSvg,
    drawRoomSpriteAnimated,
    drawGear,
  };
})();
