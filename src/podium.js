import { shiftDate, weekLabel } from './badge-calendar.js';
import { saleDepartmentId, departmentsForStore } from './departments.js';
import { sellerStoreId } from './catalog.js';
import { saleInGeneration } from './sales-reset.js';
const formatters = new Map();
function formatter(zone) {
  if (!formatters.has(zone))
    formatters.set(
      zone,
      new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }),
    );
  return formatters.get(zone);
}
export function localParts(at, zone) {
  return Object.fromEntries(
    formatter(zone)
      .formatToParts(new Date(at))
      .filter((p) => p.type !== 'literal')
      .map((p) => [p.type, p.value]),
  );
}
export function localInstant(date, hour, zone) {
  const [y, m, d] = date.split('-').map(Number),
    wanted = Date.UTC(y, m - 1, d, hour);
  let instant = wanted;
  for (let i = 0; i < 3; i++) {
    const p = localParts(instant, zone),
      actual = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    instant += wanted - actual;
  }
  return instant;
}
export function storeTimeZone(store) {
  if (store?.timeZone) {
    try {
      formatter(store.timeZone);
      return store.timeZone;
    } catch {}
  }
  const text = [store?.id, store?.name, store?.city, store?.address]
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/guadeloupe|baie.mahault|pointe.a.pitre|abymes/.test(text)) return 'America/Guadeloupe';
  if (/martinique|fort.de.france|lamentin/.test(text)) return 'America/Martinique';
  if (/guyane|cayenne|matoury/.test(text)) return 'America/Cayenne';
  if (
    /reunion|sainte.marie|saint.pierre/.test(text) &&
    (/reunion/.test(text) || Number(store?.lon) > 50)
  )
    return 'Indian/Reunion';
  if (/mayotte|mamoudzou/.test(text)) return 'Indian/Mayotte';
  if (/nouvelle.caledonie|noumea/.test(text)) return 'Pacific/Noumea';
  if (/polynesie|tahiti|papeete/.test(text)) return 'Pacific/Tahiti';
  if (/saint.martin/.test(text)) return 'America/Marigot';
  const lat = Number(store?.lat),
    lon = Number(store?.lon);
  if (store?.lat != null && store?.lon != null) {
    if (lon > 54 && lon < 57 && lat < -19 && lat > -23) return 'Indian/Reunion';
    if (lon < -60 && lon > -62 && lat > 15 && lat < 17) return 'America/Guadeloupe';
    if (lon < -60 && lon > -62 && lat > 14 && lat <= 15) return 'America/Martinique';
  }
  return 'Europe/Paris';
}
export function latestPodiumWeek(now, zone) {
  const p = localParts(now, zone),
    date = `${p.year}-${p.month}-${p.day}`,
    weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  let saturday = shiftDate(date, -((weekday + 1) % 7));
  if (localInstant(saturday, 19, zone) > now) saturday = shiftDate(saturday, -7);
  const start = shiftDate(saturday, -5);
  return {
    start,
    end: saturday,
    cutoff: localInstant(saturday, 19, zone),
    from: localInstant(start, 0, zone),
    zone,
    edition: weekLabel(start),
  };
}
export function podiumWinners(catalog, storeId, sales, { week, startedAt, generation = '' }) {
  const store = catalog.stores.find((s) => s.id === storeId),
    people = new Map(
      (catalog.sellers || [])
        .filter(
          (s) =>
            sellerStoreId(s) === storeId && s.active !== false && s.active !== 0 && !s.deletingJob,
        )
        .map((s) => [Number(s.id), s]),
    ),
    departments = new Map(
      departmentsForStore(catalog, storeId, { activeOnly: false }).map((d) => [d.id, d.name]),
    );
  const counts = new Map(),
    seen = new Set();
  for (const s of sales) {
    const at = Date.parse(s.createdAt),
      sellerId = Number(s.sellerId),
      departmentId = saleDepartmentId(s);
    if (
      seen.has(s.id) ||
      !people.has(sellerId) ||
      s.deletedAt ||
      s.source !== 'sale' ||
      (s.storeId && s.storeId !== storeId) ||
      !saleInGeneration(s, generation) ||
      !Number.isFinite(at) ||
      at < Math.max(week.from, startedAt) ||
      at >= week.cutoff
    )
      continue;
    seen.add(s.id);
    const key = `${departmentId}:${sellerId}`;
    const item = counts.get(key) || { sellerId, departmentId, count: 0 };
    item.count++;
    counts.set(key, item);
  }
  const winners = [];
  for (const departmentId of new Set([...counts.values()].map((x) => x.departmentId))) {
    const list = [...counts.values()]
      .filter((x) => x.departmentId === departmentId)
      .sort((a, b) => b.count - a.count || a.sellerId - b.sellerId);
    for (let i = 0; i < list.length; i++) {
      const row = list[i],
        rank = 1 + list.filter((x) => x.count > row.count).length;
      if (rank > 3) continue;
      const tied = list.filter((x) => x.count === row.count).length > 1,
        person = people.get(row.sellerId),
        badgeId = `podium-${rank}`;
      winners.push({
        sellerId: row.sellerId,
        award: {
          id: `${badgeId}:${week.start}:${departmentId}`,
          badgeId,
          rank,
          tied,
          score: row.count,
          departmentId,
          departmentName: departments.get(departmentId) || departmentId,
          storeId,
          storeName: store?.name || 'Votre magasin',
          sellerName: String(person.name || '')
            .trim()
            .split(/\s+/)[0],
          periodStart: week.start,
          periodEnd: week.end,
          edition: `${week.edition}${tied ? ' · ex æquo' : ''}`,
          timeZone: week.zone,
          obtainedAt: new Date(week.cutoff).toISOString(),
          validatedAt: new Date(week.cutoff + 6000).toISOString(),
        },
      });
    }
  }
  return winners;
}
