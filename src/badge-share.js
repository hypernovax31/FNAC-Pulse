import { createMedalRenderer } from './medal-renderer.js';
import { METAL_COLORS, medalDate, paintEmblem, wrapMedalText } from './medal-art.js';
function circle(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function metalGradient(c, x, y, r, palette) {
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  [
    [0, palette.dark],
    [0.2, palette.mid],
    [0.3, palette.light],
    [0.46, palette.mid],
    [0.63, palette.dark],
    [0.8, palette.light],
    [1, palette.mid],
  ].forEach(([n, color]) => g.addColorStop(n, color));
  return g;
}
function centered(c, text, y, size, width = 850, color = '#f3e7d1', weight = 500) {
  do {
    c.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    if (c.measureText(text).width <= width) break;
    size -= 1;
  } while (size > 10);
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 600, y);
}
// Texte réellement lisible à la taille d'une image de messagerie : grandes lignes,
// contraste élevé, aucun texte personnel enfermé dans le petit disque du badge.
export const BADGE_SHARE_SIZE = { width: 1200, height: 1600 };
function rounded(c, x, y, w, h, r, fill, stroke, width = 1) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
export function shieldTextLines(c, text, width) {
  // Couper aussi les mots exceptionnellement longs, sans supprimer de caractères.
  const words = String(text || '')
      .trim()
      .split(/\s+/),
    parts = [];
  for (const word of words) {
    let part = '';
    for (const char of word) {
      if (part && c.measureText(part + char).width > width) {
        parts.push(part);
        part = char;
      } else part += char;
    }
    if (part) parts.push(part);
  }
  return wrapMedalText(c, parts.join(' '), width);
}
function textBlock(c, text, center, size, width, maxLines, color, weight = 500) {
  let lines;
  do {
    c.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    lines = shieldTextLines(c, text, width);
    if (lines.length <= maxLines || size <= 40) break;
    size -= 2;
  } while (size > 0);
  lines.forEach((line, i) =>
    centered(
      c,
      line,
      center + (i - (lines.length - 1) / 2) * (size + 10),
      size,
      width,
      color,
      weight,
    ),
  );
}
export function paintBadgeShield(badge, award, { scale = 1, useWebgl = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(BADGE_SHARE_SIZE.width * scale);
  canvas.height = Math.round(BADGE_SHARE_SIZE.height * scale);
  const c = canvas.getContext('2d');
  if (!c) {
    canvas.width = canvas.height = 0;
    throw Object.assign(Error('Dessin indisponible.'), { code: 'canvas-unavailable' });
  }
  c.scale(scale, scale);
  const palette = METAL_COLORS[badge.metal];
  c.fillStyle = '#121a17';
  c.fillRect(0, 0, 1200, 1600);
  // Bouclier rectangulaire plein cadre, cerclage métallique et rivets symétriques.
  c.save();
  c.shadowColor = '#000b';
  c.shadowBlur = 28;
  c.shadowOffsetY = 12;
  rounded(c, 32, 32, 1136, 1536, 38, metalGradient(c, 600, 800, 780, METAL_COLORS.silver));
  c.restore();
  rounded(c, 43, 43, 1114, 1514, 29, null, '#f7f4e5b0', 2);
  rounded(c, 57, 57, 1086, 1486, 22, metalGradient(c, 600, 800, 760, palette), '#1c241c', 2);
  const wood = c.createLinearGradient(80, 0, 1120, 1600);
  wood.addColorStop(0, '#2e342b');
  wood.addColorStop(0.5, '#1c2620');
  wood.addColorStop(1, '#18221d');
  rounded(c, 67, 67, 1066, 1466, 18, wood, '#090f0d', 3);
  c.save();
  rounded(c, 70, 70, 1060, 1460, 16);
  c.clip();
  for (let i = 0; i < 80; i++) {
    c.strokeStyle = `rgba(226,201,155,${i % 3 === 0 ? 0.025 : 0.009})`;
    c.lineWidth = 1 + (i % 2);
    c.beginPath();
    const px = 65 + i * 14;
    c.moveTo(px, 65);
    c.bezierCurveTo(px - 20, 600, px + 16, 1000, px - 4, 1540);
    c.stroke();
  }
  c.restore();
  for (const [rx, ry] of [
    [48, 48],
    [1152, 48],
    [48, 1552],
    [1152, 1552],
    [48, 800],
    [1152, 800],
    [600, 48],
    [600, 1552],
  ])
    circle(c, rx, ry, 5, metalGradient(c, rx, ry, 6, METAL_COLORS.silver), '#1e2a24', 1);
  centered(
    c,
    badge.edition ? `FNAC PULSE · ${badge.edition}` : 'FNAC PULSE',
    120,
    34,
    960,
    '#d6c6a5',
    600,
  );
  textBlock(c, badge.name, 230, 72, 960, 2, '#fff7e8', 650);
  // Le médaillon reste circulaire ; l'ensemble du cartouche, lui, est rectangulaire.
  let rendered = false;
  if (useWebgl) {
    const medal = document.createElement('canvas');
    let renderer = null;
    // Le partage doit rester possible si Safari refuse un second contexte 3D,
    // l'export WebGL ou sa libération. La médaille affichée reste indépendante.
    try {
      renderer = createMedalRenderer(medal, badge, award, { size: 800 });
      if (renderer) {
        renderer.draw(0, 0);
        c.save();
        try {
          c.shadowColor = '#000b';
          c.shadowBlur = 26;
          c.shadowOffsetY = 12;
          c.drawImage(medal, 300, 265, 600, 600);
          rendered = true;
        } finally {
          c.restore();
        }
      }
    } catch {
      rendered = false;
    } finally {
      try {
        renderer?.dispose(true);
      } catch {}
      medal.width = medal.height = 0;
    }
  }
  if (!rendered) {
    circle(c, 600, 565, 236, metalGradient(c, 600, 565, 237, palette), palette.light, 4);
    circle(c, 600, 565, 217, null, palette.dark, 2);
    c.strokeStyle = c.fillStyle = palette.dark;
    paintEmblem(c, badge, 600, 535, 155);
    centered(c, badge.name, 688, 29, 360, palette.dark, 600);
  }

  // Motif de l'obtention indépendant du badge : 48 px, lisible même sur téléphone.
  rounded(c, 105, 830, 990, 244, 20, '#ffffff08', '#c6ae724d', 2);
  centered(c, 'OBJECTIF ACCOMPLI', 875, 28, 910, '#ceb98d', 600);
  textBlock(
    c,
    badge.podium
      ? `${award.rank === 1 ? '1er' : `${award.rank}e`}${award.tied ? ' ex æquo' : ''} · ${award.score} ventes · ${award.departmentName}`
      : badge.rule,
    981,
    48,
    910,
    3,
    '#fff8e9',
    500,
  );
  centered(c, award.sellerName || 'Votre réussite', 1146, 72, 960, '#fff7e8', 650);
  textBlock(c, award.storeName || 'Votre magasin', 1250, 50, 960, 3, '#eee5d1', 500);
  const { date, time } = medalDate(award);
  centered(c, date, 1360, 48, 960, '#f6ecd7', 500);
  centered(
    c,
    `${time} · ${award.timeZone ? 'Heure du magasin' : 'Heure de Paris'}`,
    1424,
    44,
    960,
    '#e1d6bd',
    500,
  );
  centered(c, 'RÉALISATION VALIDÉE', 1492, 28, 960, '#bfae89', 500);
  return canvas;
}
export function badgeShareErrorMessage(error) {
  if (error?.code === 'canvas-unavailable')
    return 'La mémoire disponible ne permet pas de dessiner l’image. Ferme les autres onglets, puis réessaie.';
  if (error?.code === 'png-unavailable')
    return 'L’image n’a pas pu être enregistrée en PNG. Ferme puis rouvre l’application et réessaie.';
  return 'Le visuel n’a pas pu être créé sur cet appareil. Ferme puis rouvre l’application et réessaie.';
}
export async function badgeShareFile(badge, award) {
  let failure;
  // Un deuxième essai moins gourmand et sans WebGL pour les appareils limités.
  for (const options of [
    { scale: 1, useWebgl: true },
    { scale: 0.75, useWebgl: false },
  ]) {
    let canvas;
    try {
      canvas = paintBadgeShield(badge, award, options);
      const blob = await new Promise((resolve, reject) => {
        try {
          canvas.toBlob(
            (b) =>
              b && b.size
                ? resolve(b)
                : reject(
                    Object.assign(Error('Export PNG indisponible.'), { code: 'png-unavailable' }),
                  ),
            'image/png',
          );
        } catch {
          reject(Object.assign(Error('Export PNG indisponible.'), { code: 'png-unavailable' }));
        }
      });
      return new File([blob], `fnac-pulse-${badge.id.replace(/[^a-z0-9-]/gi, '-')}.png`, {
        type: 'image/png',
      });
    } catch (error) {
      failure = error;
    } finally {
      if (canvas) canvas.width = canvas.height = 0;
    }
  }
  throw failure;
}
export async function shareBadgeFile(
  file,
  badge,
  { nav = globalThis.navigator, doc = globalThis.document, url = globalThis.URL } = {},
) {
  const payload = { files: [file], title: `${badge.name} · Fnac Pulse` };
  if (typeof nav?.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share(payload);
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }
  const href = url.createObjectURL(file),
    link = doc.createElement('a');
  link.href = href;
  link.download = file.name;
  doc.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => url.revokeObjectURL(href), 60000);
  return 'downloaded';
}
