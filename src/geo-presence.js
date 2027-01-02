import {
  shiftDate,
  weekStart,
  weekLabel,
  calendarPeriod,
  periodWorkdays,
} from './badge-calendar.js';
import { validWorkdays } from './goals.js';
import { localParts, storeTimeZone } from './podium.js';
export const PRESENCE_RADIUS = 200;
export const MONTH_NAMES = [
  'JANVIER',
  'FÉVRIER',
  'MARS',
  'AVRIL',
  'MAI',
  'JUIN',
  'JUILLET',
  'AOÛT',
  'SEPTEMBRE',
  'OCTOBRE',
  'NOVEMBRE',
  'DÉCEMBRE',
];
export function localDay(now, zone) {
  const p = localParts(now, zone);
  return `${p.year}-${p.month}-${p.day}`;
}
export function distanceMetres(a, b) {
  const rad = (n) => (n * Math.PI) / 180,
    lat = rad(b.lat - a.lat),
    lon = rad(b.lon - a.lon),
    h =
      Math.sin(lat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(lon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
export function validStoreCoordinates(store) {
  return (
    typeof store?.lat === 'number' &&
    typeof store?.lon === 'number' &&
    Number.isFinite(store.lat) &&
    Number.isFinite(store.lon) &&
    Math.abs(store.lat) <= 90 &&
    Math.abs(store.lon) <= 180
  );
}
export function checkPresencePosition(position, store, now) {
  if (!validStoreCoordinates(store)) return 'store-missing';
  if (!position) return 'needed';
  if (
    !['lat', 'lon', 'accuracy', 'timestamp'].every(
      (key) => typeof position[key] === 'number' && Number.isFinite(position[key]),
    ) ||
    Math.abs(position.lat) > 90 ||
    Math.abs(position.lon) > 180 ||
    position.accuracy < 0
  )
    return 'invalid';
  if (Math.abs(now - position.timestamp) > 120000) return 'stale';
  if (position.accuracy > 100) return 'inaccurate';
  const distance = distanceMetres(store, position);
  if (distance > PRESENCE_RADIUS) return 'outside';
  // Ne pas convertir un GPS incertain en preuve de présence : le cercle
  // d'incertitude doit être entièrement inclus dans le rayon autorisé.
  if (distance + position.accuracy > PRESENCE_RADIUS) return 'inaccurate';
  return 'validated';
}
export function presencePeriod(date, kind) {
  if (kind === 'week') {
    const start = weekStart(date);
    return { start, end: shiftDate(start, 6), label: weekLabel(date) };
  }
  if (kind === 'year')
    return {
      start: date.slice(0, 4) + '-01-01',
      end: date.slice(0, 4) + '-12-31',
      label: date.slice(0, 4),
    };
  return calendarPeriod(date, 'month');
}
function explicitlyScheduled(date, history, days) {
  const entry = [...history].reverse().find((x) => x.from <= date),
    schedule = entry?.days ?? days;
  return validWorkdays(schedule) && schedule.includes(new Date(date + 'T12:00:00Z').getUTCDay());
}
export function updateGeoPresence(
  previous,
  { store, workdays, workdaysHistory = [], position, now, startedAt, grant },
) {
  const zone = storeTimeZone(store),
    date = localDay(now, zone),
    enrolledAt = previous.geoEnrolledAt ?? Math.max(startedAt, now),
    enrolledDate = localDay(enrolledAt, zone),
    days = { ...(previous.geoPresenceDays || {}) };
  const isWorkday = explicitlyScheduled(date, workdaysHistory, workdays);
  let status = days[date]
    ? 'validated'
    : !isWorkday
      ? 'rest'
      : checkPresencePosition(position, store, now);
  if (status === 'validated' && !days[date]) days[date] = now;
  const progress = [];
  for (const [kind, badgeId] of [
    ['week', 'weekly-piece'],
    ['month', 'attendance-month'],
    ['year', 'attendance-year'],
  ]) {
    const period = presencePeriod(date, kind),
      required = periodWorkdays(period, workdaysHistory, workdays).filter((d) =>
        explicitlyScheduled(d, workdaysHistory, workdays),
      ),
      count = required.filter((d) => days[d]).length,
      eligible = required.length > 0 && required[0] >= enrolledDate;
    progress.push({
      kind,
      count,
      target: required.length,
      eligible,
      label: period.label,
      start: period.start,
      end: period.end,
    });
    // Le dernier jour prévu suffit : les jours de repos à la fin de la période
    // n'obligent jamais à revenir ouvrir l'application.
    if (eligible && count === required.length && required.at(-1) <= date) {
      const at = Math.max(...required.map((d) => days[d]));
      grant(`${badgeId}:${period.start}`, at, {
        badgeId,
        edition: period.label,
        periodStart: period.start,
        periodEnd: period.end,
        timeZone: zone,
        geoPresence: true,
        validatedDays: count,
        targetDays: required.length,
      });
    }
  }
  const cutoff = shiftDate(date, -400);
  for (const d of Object.keys(days)) if (d < cutoff) delete days[d];
  return {
    geoPresenceDays: days,
    geoEnrolledAt: enrolledAt,
    presenceInfo: {
      date,
      status,
      isWorkday,
      storeReady: validStoreCoordinates(store),
      radius: PRESENCE_RADIUS,
      progress,
    },
  };
}
export function presenceArtwork(badge, award) {
  if (badge.historical) return null;
  const model = badge.modelId || badge.id.split(':')[0],
    key = award.periodStart || '',
    year = key.slice(0, 4) || '';
  if (model === 'weekly-piece') {
    const label = key ? weekLabel(key) : '',
      match = label.match(/Semaine (\d+) · (\d+)/);
    return { kind: 'week', main: match?.[1] || '—', year: match?.[2] || year, metal: 'platinum' };
  }
  if (model === 'attendance-month')
    return {
      kind: 'month',
      main: MONTH_NAMES[Number(key.slice(5, 7)) - 1] || 'MOIS',
      year,
      metal: 'gold',
    };
  if (model === 'attendance-year')
    return { kind: 'year', main: 'DIAMANT', year: year || 'ANNÉE', metal: 'heirloom' };
  return null;
}
