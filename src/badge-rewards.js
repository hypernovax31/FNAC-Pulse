// Une vente confirmée ne finance qu'une seule médaille. Les droits en attente
// sont privés, persistants et ne sont jamais présentés comme déjà obtenus.
const PRIORITY = [
  'half-thousand',
  'quarter-thousand',
  'hundred',
  'fifty',
  'hour-champion',
  'hour-sprinter',
  'smoke',
  'triple',
  'double',
  'overclock',
  'swiss',
  'menu',
  'hat',
  'steady',
  'pillar',
  'three-days',
  'seven',
  'ten-week',
  'comeback',
  'speed',
  'bullseye',
  'first',
  'weekly-contract',
  'weekly-ritual',
];
export function allocateBadgeRewards(previous, candidates, sales, { now, policyAt, makeAward }) {
  const pending = { ...(previous.pendingRewards || {}) },
    receipts = { ...(previous.rewardReceipts || {}) };
  for (const [id, candidate] of Object.entries(candidates))
    if (!previous.awards?.[id] && !pending[id]) pending[id] = candidate;
  for (const id of Object.keys(pending))
    if (['balanced', 'four-weeks', 'metronome'].includes(id.split(':')[0])) delete pending[id];
  const awarded = {};
  for (const sale of sales
    .filter((s) => Date.parse(s.createdAt) >= policyAt)
    .sort(
      (a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        String(a.id).localeCompare(String(b.id)),
    )) {
    const key = String(sale.id),
      at = Date.parse(sale.createdAt);
    if (receipts[key]) continue;
    const eligible = Object.entries(pending)
      .filter(([, p]) => p.at <= at)
      .sort(([a], [b]) => {
        const rank = (id) => {
          const n = PRIORITY.indexOf(id.split(':')[0]);
          return n < 0 ? 999 : n;
        };
        return rank(a) - rank(b) || pending[a].at - pending[b].at || a.localeCompare(b);
      });
    // Même une vente sans droit en attente est consommée : un nouveau contrôle
    // ne doit pas réutiliser une ancienne vente pour vider la file.
    receipts[key] = { at };
    if (!eligible.length) continue;
    const [id, p] = eligible[0];
    awarded[id] = makeAward(id, at, {
      ...p.extra,
      qualifiedAt: new Date(p.at).toISOString(),
      triggeredSaleId: key,
    });
    delete pending[id];
  }
  for (const [id, r] of Object.entries(receipts))
    if (r.at < now - 45 * 86400000) delete receipts[id];
  return { awarded, pendingRewards: pending, rewardReceipts: receipts };
}
