import { goalTargets, normalizeWorkdays } from './goals.js';
import { saleDepartmentId } from './departments.js';
import {
  dateKey,
  shiftDate,
  weekStart,
  weekLabel,
  calendarPeriod,
  scheduledOn,
  periodWorkdays,
} from './badge-calendar.js';
function previousWorked(date, history, workdays) {
  for (let i = 1; i <= 14; i++) {
    const d = shiftDate(date, -i);
    if (scheduledOn(d, history, workdays)) return d;
  }
  return null;
}
function streak(days, date, history, workdays) {
  let n = 0;
  for (let i = 0; i < 45; i++) {
    const d = shiftDate(date, -i);
    if (scheduledOn(d, history, workdays)) {
      if (!days[d]?.count) break;
      n++;
    }
  }
  return n;
}
export function updateExpandedBadges(
  previous,
  {
    sales,
    date,
    goals,
    workdays,
    workdaysHistory,
    departmentId,
    expandedAt,
    now,
    presence,
    grant,
    total,
    geoRequired = false,
    rulesVersion = 2,
    rulesAt = 0,
  },
) {
  const enrolledAt =
      previous.enrolledAt ?? (previous.startedAt ? Math.max(previous.startedAt, expandedAt) : now),
    enrolledDate = dateKey(enrolledAt);
  const history = workdaysHistory?.length
    ? workdaysHistory
    : [{ from: '0000-01-01', days: normalizeWorkdays(workdays) }];
  const days = { ...(previous.expandedDays || {}) },
    attendance = { ...(previous.attendance || {}) };
  if (presence && !attendance[date]) attendance[date] = now;
  const rows = sales
    .filter(
      (s) =>
        !s.deletedAt &&
        s.source === 'sale' &&
        saleDepartmentId(s) === departmentId &&
        Date.parse(s.createdAt) >= Math.max(expandedAt, enrolledAt) &&
        /^\d{4}-\d{2}-\d{2}$/.test(s.businessDate) &&
        s.businessDate <= date,
    )
    .sort(
      (a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        String(a.id).localeCompare(String(b.id)),
    );
  const touched = [
    ...new Set([
      date,
      ...rows.map((s) => s.businessDate),
      ...Object.keys(days).filter((d) => d >= (previous.through || date)),
    ]),
  ]
    .filter((d) => d >= enrolledDate && d <= date)
    .sort();
  for (const d of touched) {
    const daily = rows.filter((s) => s.businessDate === d),
      counts = {},
      weekTargets = Object.fromEntries(
        Object.entries(goals || {}).map(([key, entry]) => [
          key.replace(/^s/, ''),
          goalTargets(entry, d, workdays)?.week || 0,
        ]),
      );
    let reachedAt = null;
    for (const row of daily) {
      const id = Number(row.serviceId),
        n = (counts[id] = (counts[id] || 0) + 1),
        t = goalTargets(goals?.[`s${id}`], d, workdays);
      weekTargets[id] = t?.week || 0;
      if (t?.day > 0 && n >= t.day && reachedAt === null) reachedAt = Date.parse(row.createdAt);
    }
    days[d] = {
      count: daily.length,
      counts,
      weekTargets,
      firstAt: daily.length ? Date.parse(daily[0].createdAt) : null,
      lastAt: daily.length ? Date.parse(daily.at(-1).createdAt) : null,
      reachedAt,
    };
    if (daily.length >= 7) grant('seven', Date.parse(daily[6].createdAt));
  }
  // Fenêtre réelle de 60 minutes, indépendante de l'heure ronde et du changement de jour.
  let left = 0;
  for (let right = 0; right < rows.length; right++) {
    const at = Date.parse(rows[right].createdAt);
    while (at - Date.parse(rows[left].createdAt) > 3600000) left++;
    if (right - left + 1 >= 5) grant('hour-sprinter', at);
    if (right - left + 1 >= 10) grant('hour-champion', at);
  }
  const weeks = {};
  for (const d of Object.keys(days)
    .filter((d) => d >= enrolledDate && d <= date)
    .sort()) {
    const day = days[d],
      key = weekStart(d),
      week = weeks[key] || { count: 0, counts: {}, reached: {}, firstAt: day.firstAt };
    weeks[key] = week;
    if (week.firstAt === null && day.firstAt !== null) week.firstAt = day.firstAt;
    const before = week.count;
    week.count += day.count;
    const raw = rows.filter((s) => s.businessDate === d);
    if (before < 10 && week.count >= 10) {
      const at = raw[9 - before]?.createdAt;
      week.tenAt = at ? Date.parse(at) : day.lastAt;
    }
    const prefix = { ...week.counts };
    for (const [id, count] of Object.entries(day.counts))
      week.counts[id] = (week.counts[id] || 0) + count;
    for (const [id, target] of Object.entries(day.weekTargets)) {
      const prior = prefix[id] || 0;
      if (target > 0 && week.counts[id] >= target && !week.reached[id]) {
        const trigger = raw.filter((s) => Number(s.serviceId) === Number(id))[
          Math.max(0, target - prior - 1)
        ];
        week.reached[id] = {
          target,
          at: trigger ? Date.parse(trigger.createdAt) : (day.lastAt ?? now),
        };
      }
    }
  }
  const edition = (id, key, label, at, extra = {}) =>
    grant(`${id}:${key}`, at, { badgeId: id, edition: label, periodStart: key, ...extra });
  // Une édition offerte pour chaque semaine depuis l'inscription au programme.
  // Les semaines sans ouverture sont récupérées à la prochaine connexion, jamais avant le lancement.
  if (!geoRequired)
    for (let key = weekStart(enrolledDate); key <= weekStart(date); key = shiftDate(key, 7))
      edition('weekly-piece', key, weekLabel(key), now, {
        periodEnd: shiftDate(key, 6),
        variant: Math.floor(Date.parse(key) / 604800000) % 8,
      });
  for (const [key, week] of Object.entries(weeks)) {
    const info = { periodEnd: shiftDate(key, 6) };
    const required = periodWorkdays({ start: key, end: shiftDate(key, 6) }, history, workdays);
    if (rulesVersion === 1 && week.count)
      edition('weekly-ritual', key, weekLabel(key), week.firstAt, info);
    else if (
      required.length &&
      required.at(-1) <= date &&
      required.every((d) => days[d]?.count > 0) &&
      required[0] >= dateKey(Math.max(enrolledAt, rulesAt))
    )
      edition(
        'weekly-ritual',
        key,
        weekLabel(key),
        Math.max(...required.map((d) => days[d].firstAt)),
        info,
      );
    const reached = Object.values(week.reached).sort((a, b) => a.at - b.at);
    if (reached.length) edition('weekly-contract', key, weekLabel(key), reached[0].at, info);
    if (week.tenAt) grant('ten-week', week.tenAt);
  }
  for (const d of Object.keys(days).sort()) {
    const day = days[d];
    if (streak(days, d, history, workdays) >= 3) grant('three-days', day.firstAt);
    const before = previousWorked(d, history, workdays);
    if (day.reachedAt && before && before >= enrolledDate && !days[before]?.count)
      grant('comeback', day.reachedAt);
  }
  for (const [threshold, id] of [
    [250, 'quarter-thousand'],
    [500, 'half-thousand'],
  ])
    if (total >= threshold && rows.length)
      grant(
        id,
        Date.parse(rows[Math.max(0, rows.length - 1 - Math.max(0, total - threshold))].createdAt),
      );
  for (const [kind, id] of [
    ['fortnight', 'attendance-fortnight'],
    ['month', 'attendance-month'],
    ['quarter', 'attendance-quarter'],
  ]) {
    if ((geoRequired && kind === 'month') || (rulesVersion !== 1 && kind === 'fortnight')) continue;
    const periods = new Map(
      Object.keys(attendance).map((d) => {
        const p = calendarPeriod(d, kind);
        return [p.start, p];
      }),
    );
    for (const period of periods.values()) {
      if (previous.awards?.[`${id}:${period.start}`]) continue;
      const required = periodWorkdays(period, history, workdays);
      if (
        required.length &&
        required[0] >= enrolledDate &&
        required.at(-1) <= date &&
        required.every((d) => attendance[d])
      )
        edition(id, period.start, period.label, Math.max(...required.map((d) => attendance[d])), {
          periodEnd: period.end,
        });
    }
  }
  // Une édition par mois pour une fenêtre complète de 15 dates du même mois.
  if (rulesVersion !== 1) {
    const first = rulesAt ? dateKey(Math.max(enrolledAt, rulesAt)) : enrolledDate;
    for (const month of new Set(Object.keys(attendance).map((d) => d.slice(0, 7)))) {
      const id = `attendance-fortnight:${month}`;
      if (previous.awards?.[id]) continue;
      const period = calendarPeriod(month + '-01', 'month');
      for (
        let start = period.start;
        shiftDate(start, 14) <= period.end && shiftDate(start, 14) <= date;
        start = shiftDate(start, 1)
      ) {
        const end = shiftDate(start, 14);
        if (start < first) continue;
        const required = periodWorkdays({ start, end }, history, workdays);
        if (required.length && required.every((d) => attendance[d])) {
          grant(id, Math.max(...required.map((d) => attendance[d])), {
            badgeId: 'attendance-fortnight',
            edition: `${start.slice(8)}/${start.slice(5, 7)}–${end.slice(8)}/${end.slice(5, 7)} · ${start.slice(0, 4)}`,
            periodStart: start,
            periodEnd: end,
            rollingDays: 15,
          });
          break;
        }
      }
    }
  }
  // Plus d'un trimestre de marge ; les médailles validées restent immuables à vie.
  const cutoff = shiftDate(date, -130);
  for (const d of Object.keys(days)) if (d < cutoff) delete days[d];
  for (const d of Object.keys(attendance)) if (d < cutoff) delete attendance[d];
  return { enrolledAt, expandedAt, expandedDays: days, attendance };
}
