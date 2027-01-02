import { normalizeWorkdays } from './goals.js';
const parisFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const monthFormatter = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  }),
  periodCache = new Map();
export const dateKey = (at) => parisFormatter.format(new Date(at));
export function shiftDate(key, days) {
  const d = new Date(key + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function weekStart(key) {
  const d = new Date(key + 'T12:00:00Z');
  return shiftDate(key, -((d.getUTCDay() + 6) % 7));
}
export function weekLabel(key) {
  const start = weekStart(key),
    thursday = new Date(shiftDate(start, 3) + 'T12:00:00Z'),
    year = thursday.getUTCFullYear();
  const first = weekStart(`${year}-01-04`),
    number = 1 + Math.round((Date.parse(start) - Date.parse(first)) / 604800000);
  return `Semaine ${String(number).padStart(2, '0')} · ${year}`;
}
export function calendarPeriod(key, kind) {
  const [y, m, d] = key.split('-').map(Number),
    cacheKey = `${kind}:${key.slice(0, 7)}:${kind === 'fortnight' && d > 15 ? 'b' : 'a'}`;
  if (periodCache.has(cacheKey)) return periodCache.get(cacheKey);
  let start, end, label;
  const monthName = monthFormatter.format(new Date(key + 'T12:00:00Z'));
  const last = new Date(Date.UTC(y, m, 0, 12)).toISOString().slice(0, 10);
  if (kind === 'fortnight') {
    start = `${key.slice(0, 7)}-${d <= 15 ? '01' : '16'}`;
    end = d <= 15 ? `${key.slice(0, 7)}-15` : last;
    label = `${d <= 15 ? '1–15' : `16–${Number(last.slice(8))}`} ${monthName}`;
  } else if (kind === 'month') {
    start = key.slice(0, 7) + '-01';
    end = last;
    label = monthName;
  } else {
    const first = 1 + Math.floor((m - 1) / 3) * 3;
    start = `${y}-${String(first).padStart(2, '0')}-01`;
    end = new Date(Date.UTC(y, first + 2, 0, 12)).toISOString().slice(0, 10);
    label = `Trimestre ${Math.floor((m - 1) / 3) + 1} · ${y}`;
  }
  const result = { start, end, label };
  if (periodCache.size >= 1024) periodCache.clear();
  periodCache.set(cacheKey, result);
  return result;
}
export function scheduleHistory(previous, days, date) {
  const next = normalizeWorkdays(days),
    history = previous?.workdaysHistory || [
      { from: '0000-01-01', days: normalizeWorkdays(previous?.workdays) },
    ];
  if (JSON.stringify(history.at(-1)?.days) === JSON.stringify(next)) return history;
  return [...history.filter((x) => x.from !== date), { from: date, days: next }];
}
export function scheduledOn(key, history, workdays) {
  const entry = [...(history || [])].reverse().find((x) => x.from <= key);
  return normalizeWorkdays(entry?.days || workdays).includes(
    new Date(key + 'T12:00:00Z').getUTCDay(),
  );
}
export function periodWorkdays(period, history, workdays) {
  const result = [];
  for (let d = period.start; d <= period.end; d = shiftDate(d, 1))
    if (scheduledOn(d, history, workdays)) result.push(d);
  return result;
}
