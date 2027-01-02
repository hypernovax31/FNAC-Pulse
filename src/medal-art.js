import { presenceArtwork, MONTH_NAMES } from './geo-presence.js';
// Dessins vectoriels locaux : aucune police, image ou donnée personnelle distante.
export const EMBLEM_PATHS = {
  'calendar-check': [
    'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z',
    'M7 2v5m10-5v5M3 9h18',
    'M7 14l3 3 7-6',
  ],
  'calendar-fifteen': [
    'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z',
    'M7 2v5m10-5v5M3 9h18',
    'M6 13l2-1v6m-2 0h4',
    'M17 12h-4v3h3a1.5 1.5 0 0 1 0 3h-3',
  ],
  'three-branch-tree': [
    'M12 21V5',
    'M12 15L5 10m7 5 7-5',
    'M9 22h6',
    'M12 6C7 4 9 1 12 2c3-1 5 2 0 4z',
    'M5 11C1 11 1 6 5 6c4 0 4 5 0 5z',
    'M19 11c-4 0-4-5 0-5 4 0 4 5 0 5z',
  ],
  'podium-gold': [
    'M6 3h12v7a6 6 0 0 1-12 0z',
    'M6 5H2v3q0 4 5 4m11-7h4v3q0 4-5 4M12 16v4m-5 2h10',
    'M11 6l2-1v7',
  ],
  'podium-silver': [
    'M6 2h12l-2 7H8z',
    'M12 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14',
    'M9 14q3-5 6-1 0 2-6 6h6',
  ],
  'podium-bronze': [
    'M6 2h12l-2 7H8z',
    'M12 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14',
    'M9 12h5l-3 4q5-1 4 2-1 3-6 1',
  ],
  clap: ['M4 7h16v13H4z', 'M4 7V3h16v4', 'M8 3l3 4m3-4l3 4'],
  bolt: ['M13 2L3 14h8l-1 8 11-13h-8z'],
  pillar: ['M3 9l9-6 9 6z', 'M5 11v8m5-8v8m4-8v8m5-8v8M3 21h18'],
  chip: ['M6 6h12v12H6z', 'M9 9h6v6H9z', 'M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4'],
  hat: ['M4 9h16l-3 11H7z', 'M2 9h20', 'M9 2l1 3m5-3l-1 3M4 3l2 2m14-2l-2 2'],
  menu: ['M5 3v6q0 3 3 3t3-3V3M8 3v19M19 3q-5 5-3 10h3m0-10v19'],
  target: [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',
    'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12',
    'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  ],
  double: ['M6 3h12v6a6 6 0 0 1-12 0z', 'M6 5H2v3q0 4 5 4m11-7h4v3q0 4-5 4M12 15v5m-4 1h8'],
  triple: ['M6 3h12v6a6 6 0 0 1-12 0z', 'M6 5H2v3q0 4 5 4m11-7h4v3q0 4-5 4M12 15v5m-4 1h8'],
  gauge: ['M12 2q2 6 5 7l1-4q7 11-1 16-6 4-11-1T12 2z', 'M12 12q-5 6 0 8 5-2 0-8z'],
  swiss: ['M20 3l-4 4 1 3 3 1 3-4q2 8-7 9L8 23l-4-4 8-8Q8 2 16 1'],
  turtle: ['M7 8h10l3 7H4z', 'M9 8l-2-4m8 4l2-4M6 15l-2 5m14-5l2 5M20 11h3v4h-3M9 8l3 7 3-7'],

  compass: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20', 'M16 8l-2 6-6 2 2-6z'],
  sparkle: ['M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z'],
  gem: ['M3 8l4-5h10l4 5-9 13z', 'M3 8h18M7 3l5 18 5-18'],
  sun: [
    'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
    'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12l2 2M4 20l2-2M18 6l2-2',
  ],
  leaf: ['M4 20Q0 3 21 3q0 20-17 17z', 'M4 20L17 7m-9 9v-5m5 0h5'],
  star: ['M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'],
  mountain: ['M2 21L10 4l4 8 2-3 6 12z', 'M7 10l3 2 3-2'],
  coffee: ['M4 7h13v7a6 6 0 0 1-13 0z', 'M17 8h2a3 3 0 0 1 0 6h-2M3 22h16M7 2v2m4-2v2'],
  check: ['M6 3h12v18H6z', 'M9 13l2 2 5-6M9 6h6'],
  seven: ['M5 4h14L9 21', 'M7 13h10'],
  ten: ['M3 8l3-3v14', 'M15 5a5 5 0 0 1 5 5v4a5 5 0 0 1-10 0v-4a5 5 0 0 1 5-5z'],
  steps: ['M3 20h6v-6h6V8h6V3', 'M5 8l4-4 4 4M9 4v6'],
  balance: ['M12 3v18M7 21h10M4 7h16', 'M4 7l-3 8h6zm16 0l-3 8h6z'],
  phoenix: ['M12 21Q1 16 3 3l7 7 2-7 2 7 7-7q2 13-9 18z', 'M8 14l4 4 4-4'],
  pendulum: ['M4 21L10 3h4l6 18z', 'M12 6l4 10M9 21h6', 'M16 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4'],
  lantern: ['M8 4V2h8v2M6 6h12l2 14H4z', 'M6 6l2 14m10-14l-2 14M9 4h6', 'M12 10q-5 5 0 7 5-2 0-7z'],
  'calendar-half': ['M4 5h16v16H4z', 'M4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2'],
  moon: ['M21 14A10 10 0 0 1 10 3a9 9 0 1 0 11 11z', 'M17 2v4m-2-2h4'],
  orbit: [
    'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
    'M3 3q10-4 18 18Q25 11 3 3zm0 18Q-1 11 21 3Q11-1 3 21z',
  ],
  stopwatch: ['M9 2h6M12 2v3m6 1l2-2', 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16', 'M12 9v5l3 2'],
  'crown-clock': [
    'M4 10L2 3l6 3 4-4 4 4 6-3-2 7z',
    'M12 12a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
    'M12 14v3h2',
  ],
};
export const METAL_COLORS = {
  gold: { base: [0.83, 0.66, 0.34], light: '#fff0c7', mid: '#c9a25a', dark: '#59401d' },
  silver: { base: [0.75, 0.79, 0.83], light: '#f6fafc', mid: '#a7b3bf', dark: '#39434e' },
  bronze: { base: [0.76, 0.47, 0.3], light: '#ffe2c5', mid: '#be865d', dark: '#58351f' },
};
Object.assign(METAL_COLORS, {
  platinum: { base: [0.86, 0.88, 0.91], light: '#ffffff', mid: '#c2c9d0', dark: '#4e5967' },
  heirloom: { base: [0.88, 0.71, 0.4], light: '#fff2c9', mid: '#c7a161', dark: '#635138' },
  cobalt: { base: [0.32, 0.55, 0.85], light: '#d2ebff', mid: '#5e8fc1', dark: '#243b60' },
  emerald: { base: [0.25, 0.65, 0.5], light: '#d3f9dd', mid: '#5da98d', dark: '#1e4e3f' },
  titanium: { base: [0.62, 0.43, 0.78], light: '#f1ddff', mid: '#a387c6', dark: '#4b356b' },
  rose: { base: [0.85, 0.57, 0.55], light: '#ffe3e0', mid: '#dba6a0', dark: '#7a4848' },
  copper: { base: [0.85, 0.5, 0.28], light: '#ffe2bb', mid: '#d29862', dark: '#77472c' },
  obsidian: { base: [0.32, 0.36, 0.43], light: '#becbdc', mid: '#65758d', dark: '#1b2535' },
});
export function medalDate(award) {
  const at = new Date(award.obtainedAt),
    valid = Number.isFinite(at.getTime());
  return {
    date: valid
      ? at.toLocaleDateString('fr-FR', {
          timeZone: award.timeZone || 'Europe/Paris',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : 'Date indisponible',
    time: valid
      ? at.toLocaleTimeString('fr-FR', {
          timeZone: award.timeZone || 'Europe/Paris',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '',
  };
}
export function wrapMedalText(ctx, text, width) {
  const words = String(text || '')
      .trim()
      .split(/\s+/),
    lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function fit(ctx, text, width, size, weight = 600) {
  do {
    ctx.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= width) break;
    size -= 1;
  } while (size > 8);
}
export const presenceSymbol = (artwork) =>
  artwork.kind === 'week' ? 'calendar-check' : artwork.kind === 'month' ? 'sun' : 'gem';
export const presenceSymbolLabel = (artwork) =>
  artwork.kind === 'week'
    ? `S${artwork.main} · ${artwork.year}`
    : artwork.kind === 'month'
      ? `${artwork.main} ${artwork.year}`.trim()
      : artwork.year;
function paintSymbol(ctx, icon, cx, cy, size) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of EMBLEM_PATHS[icon]) ctx.stroke(new Path2D(path));
  ctx.restore();
}
export function paintEmblem(ctx, badge, cx, cy, size) {
  const artwork = badge.artwork || presenceArtwork(badge, {});
  if (artwork) {
    paintSymbol(ctx, presenceSymbol(artwork), cx, cy - size * 0.1, size * 0.8);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `650 ${size * (artwork.kind === 'month' ? 0.09 : 0.14)}px sans-serif`;
    ctx.fillText(presenceSymbolLabel(artwork), cx, cy + size * 0.45);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (EMBLEM_PATHS[badge.icon]) for (const d of EMBLEM_PATHS[badge.icon]) ctx.stroke(new Path2D(d));
  else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(badge.icon, 12, 13);
  }
  ctx.restore();
}
export function engravingCanvas(badge, award, back = false, size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) throw Error('Dessin du médaillon indisponible.');
  c.fillStyle = '#000';
  c.fillRect(0, 0, size, size);
  c.scale(size / 1024, size / 1024);
  c.fillStyle = c.strokeStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const label = (text, y, width, font, weight = 600) => {
    fit(c, String(text), width, font, weight);
    c.fillText(String(text), 512, y);
  };
  const block = (text, y, width, size, maxLines = 2, weight = 700) => {
    let lines;
    do {
      c.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      lines = wrapMedalText(c, text, width);
      if (lines.length <= maxLines) break;
      size -= 2;
    } while (size > 24);
    lines.forEach((line, i) =>
      label(line, y + (i - (lines.length - 1) / 2) * (size + 9), width, size, weight),
    );
  };
  const artwork = badge.artwork || presenceArtwork(badge, award);
  if (!back && artwork) {
    label('FNAC PULSE', 205, 620, 46, 700);
    paintSymbol(c, presenceSymbol(artwork), 512, 365, 275);
    // La même taille pour tous les mois, y compris les plus longs.
    let monthSize = 54;
    c.font = `650 ${monthSize}px sans-serif`;
    while (
      Math.max(...MONTH_NAMES.map((m) => c.measureText(`${m} 2026`).width)) > 720 &&
      monthSize > 30
    ) {
      monthSize--;
      c.font = `650 ${monthSize}px sans-serif`;
    }
    label(presenceSymbolLabel(artwork), 517, 720, artwork.kind === 'month' ? monthSize : 54, 650);
    block(badge.name, 645, 690, 65, 2);
    label(
      artwork.kind === 'week'
        ? 'PRÉSENCE · SEMAINE COMPLÈTE'
        : artwork.kind === 'month'
          ? 'PRÉSENCE · MOIS COMPLET'
          : 'PRÉSENCE · ANNÉE COMPLÈTE',
      777,
      690,
      35,
      650,
    );
  } else if (!back) {
    label('FNAC PULSE', 205, 620, 46, 700);
    paintEmblem(c, badge, 512, 365, 215);
    block(badge.name, 575, 690, 80, 2);
    block(badge.short || 'RÉUSSITE VALIDÉE', 730, 710, 44, 2, 700);
    if (badge.edition) label(badge.edition, 825, 610, 40, 650);
  } else {
    const { date, time } = medalDate(award);
    block(badge.name, 217, 650, 48, 2);
    label(award.sellerName || 'Votre réussite', 371, 710, 116, 750);
    block(award.storeName || 'Votre magasin', 490, 710, 61, 2, 650);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(430, 582);
    c.lineTo(594, 582);
    c.stroke();
    label(date, 640, 740, 59, 650);
    label(time, 718, 600, 62, 700);
    if (badge.edition) label(badge.edition, 790, 670, 40, 650);
    label(
      award.timeZone ? 'HEURE DU MAGASIN' : 'HEURE DE PARIS',
      badge.edition ? 846 : 813,
      560,
      32,
      650,
    );
  }
  return canvas;
}
