import { dateKey, weekStart, weekLabel, shiftDate, calendarPeriod } from './badge-calendar.js';
// Une édition maximum par modèle et par période civile. Les cumuls et le
// premier badge restent uniques ; les rendez-vous déjà récurrents sont inchangés.
export const SALES_BADGE_FREQUENCIES = Object.freeze({
  speed: 'day',
  overclock: 'day',
  hat: 'day',
  menu: 'day',
  bullseye: 'day',
  double: 'day',
  triple: 'day',
  smoke: 'day',
  seven: 'day',
  'hour-sprinter': 'day',
  'hour-champion': 'day',
  'ten-week': 'week',
  pillar: 'week',
  'three-days': 'week',
  steady: 'week',
  comeback: 'week',
  swiss: 'month',
});
const dailyLabel = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Paris',
});
export function salesBadgeEdition(modelId, at) {
  const kind = SALES_BADGE_FREQUENCIES[modelId];
  if (!kind) return null;
  const day = dateKey(at);
  let start, end, label;
  if (kind === 'day') {
    start = end = day;
    label = dailyLabel.format(new Date(day + 'T12:00:00Z'));
  } else if (kind === 'week') {
    start = weekStart(day);
    end = shiftDate(start, 6);
    label = weekLabel(day);
  } else {
    const period = calendarPeriod(day, 'month');
    start = period.start;
    end = period.end;
    label = period.label;
  }
  return {
    id: `${modelId}:${start}`,
    extra: {
      badgeId: modelId,
      edition: label,
      periodStart: start,
      periodEnd: end,
      editionKind: kind,
    },
  };
}
