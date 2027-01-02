import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SALES_BADGE_FREQUENCIES, salesBadgeEdition } from '../src/badge-editions.js';
import { BADGES, updateBadgeProgress, medalCount, badgeForAward } from '../src/badges.js';
const start = Date.parse('2026-01-01T00:00:00Z');
const opts = {
  startedAt: start,
  expandedAt: start,
  editionsAt: start,
  sellerId: 1,
  storeId: 'A',
  sellerName: 'Florent',
  storeName: 'Fnac',
  departmentId: 'tech',
  serviceIds: [1, 2, 3],
  goals: { s1: { day: 2 } },
  workdays: [1, 2, 3, 4, 5],
  geoRequired: true,
};
const sale = (date, id, serviceId = 1, minutes = 0) => ({
  id: String(id),
  sellerId: 1,
  storeId: 'A',
  serviceId,
  departmentId: 'tech',
  source: 'sale',
  businessDate: date,
  createdAt: new Date(Date.parse(date + 'T10:00:00Z') + minutes * 60000).toISOString(),
});
const run = (previous, date, sales, extra = {}) =>
  updateBadgeProgress(previous ?? { startedAt: start }, {
    ...opts,
    date,
    sales,
    now: Date.parse(date + 'T18:00:00Z'),
    ...extra,
  });
test('Répartition approuvée : 11 modèles quotidiens, 5 hebdomadaires, 1 mensuel ; uniques inchangés', () => {
  assert.equal(Object.values(SALES_BADGE_FREQUENCIES).filter((k) => k === 'day').length, 11);
  assert.equal(Object.values(SALES_BADGE_FREQUENCIES).filter((k) => k === 'week').length, 5);
  assert.equal(Object.values(SALES_BADGE_FREQUENCIES).filter((k) => k === 'month').length, 1);
  for (const [id, repeat] of Object.entries(SALES_BADGE_FREQUENCIES))
    assert.equal(BADGES.find((b) => b.id === id).repeat, repeat);
  for (const id of ['first', 'fifty', 'hundred', 'quarter-thousand', 'half-thousand'])
    assert.equal(BADGES.find((b) => b.id === id).repeat, undefined);
  assert.equal(BADGES.find((b) => b.id === 'weekly-contract').repeat, 'week');
  assert.equal(BADGES.find((b) => b.id === 'attendance-year').repeat, 'year');
});
test('Dates civiles : jour Paris, semaine ISO 53 à cheval sur l’année, mois et années distincts', () => {
  assert.equal(
    salesBadgeEdition('speed', Date.parse('2026-06-01T22:30:00Z')).id,
    'speed:2026-06-02',
  );
  const week = salesBadgeEdition('pillar', Date.parse('2027-01-01T12:00:00Z'));
  assert.equal(week.id, 'pillar:2026-12-28');
  assert.equal(week.extra.edition, 'Semaine 53 · 2026');
  assert.equal(week.extra.periodEnd, '2027-01-03');
  assert.equal(
    salesBadgeEdition('swiss', Date.parse('2028-02-29T12:00:00Z')).extra.periodEnd,
    '2028-02-29',
  );
  assert.notEqual(
    salesBadgeEdition('swiss', start).id,
    salesBadgeEdition('swiss', Date.parse('2027-01-01T00:00:00Z')).id,
  );
  assert.equal(salesBadgeEdition('first', start), null);
});
test('Quotidien : deux dates donnent deux éditions, contrôles et ventes supplémentaires ne doublent pas', () => {
  const a = '2026-01-05',
    b = '2026-01-06';
  let rows = [sale(a, 'a'), sale(a, 'b', 1, 2), sale(a, 'c', 1, 5)];
  let state = run(null, a, rows);
  assert(state.awards['speed:' + a]);
  assert(!state.awards.speed);
  assert.equal(badgeForAward(state.awards['speed:' + a]).edition, '5 janvier 2026');
  const original = state.awards['speed:' + a];
  state = run(state, a, rows);
  assert.deepEqual(state.awards['speed:' + a], original);
  rows = [...rows, sale(b, 'd'), sale(b, 'e', 1, 2)];
  state = run(state, b, rows);
  assert(state.awards['speed:' + b]);
  assert.equal(Object.keys(state.awards).filter((id) => id.startsWith('speed:')).length, 2);
  assert.equal(Object.keys(state.awards).filter((id) => id === 'first').length, 1);
});
test('Hebdomadaire : seuil dix ventes une fois par semaine, puis nouvelle édition le lundi suivant', () => {
  const a = '2026-01-05',
    b = '2026-01-06',
    c = '2026-01-12';
  let rows = Array.from({ length: 10 }, (_, i) => sale(a, 'a' + i));
  let state = run(null, a, rows);
  assert(state.awards['ten-week:2026-01-05']);
  rows = [...rows, ...Array.from({ length: 10 }, (_, i) => sale(b, 'b' + i))];
  state = run(state, b, rows);
  assert.equal(Object.keys(state.awards).filter((id) => id.startsWith('ten-week:')).length, 1);
  rows = [...rows, ...Array.from({ length: 10 }, (_, i) => sale(c, 'c' + i))];
  state = run(state, c, rows);
  assert(state.awards['ten-week:2026-01-12']);
});
test('Mensuel : tous les services à vendre de nouveau chaque mois', () => {
  let rows = [],
    state;
  for (const d of ['2026-01-05', '2026-02-02']) {
    rows.push(sale(d, d + '1', 1), sale(d, d + '2', 2), sale(d, d + '3', 3));
    state = run(state, d, rows);
    assert(state.awards['swiss:' + d.slice(0, 7) + '-01']);
  }
  assert.equal(Object.keys(state.awards).filter((id) => id.startsWith('swiss:')).length, 2);
  const incomplete = run(state, '2026-03-02', [...rows, sale('2026-03-02', 'march', 1)]);
  assert(!incomplete.awards['swiss:2026-03-01']);
});
test('Séries hebdomadaires : nouvelle édition la semaine suivante sans imposer une coupure artificielle', () => {
  let state,
    rows = [];
  for (const d of [
    '2026-01-05',
    '2026-01-06',
    '2026-01-07',
    '2026-01-08',
    '2026-01-09',
    '2026-01-12',
    '2026-01-13',
    '2026-01-14',
    '2026-01-15',
    '2026-01-16',
  ]) {
    rows.push(sale(d, d));
    state = run(state, d, rows, { goals: { s1: { day: 1 } } });
  }
  for (const id of ['pillar', 'steady', 'three-days']) {
    assert(state.awards[id + ':2026-01-05']);
    assert(state.awards[id + ':2026-01-12']);
  }
});
test('Migration : médailles uniques historiques gardées, aucun rattrapage d’édition passée', () => {
  const d = '2026-01-05',
    old = { id: 'speed', obtainedAt: '2026-01-01T12:00:00Z' };
  const rows = [sale(d, 1), sale(d, 2, 1, 2)];
  const after = Date.parse(d + 'T12:00:00Z'),
    state = run({ startedAt: start, awards: { speed: old } }, d, rows, { editionsAt: after });
  assert.deepEqual(state.awards.speed, old);
  assert(!state.awards['speed:' + d]);
  const next = '2026-01-06',
    current = run(state, next, [...rows, sale(next, 3), sale(next, 4, 1, 2)], {
      editionsAt: after,
    });
  assert(current.awards['speed:' + next]);
  assert.equal(medalCount([old, current.awards['speed:' + next]]), 2);
});
test('Exclusivité : éditions différées persistantes, une seule récompense par nouvelle vente', () => {
  const d = '2026-01-05',
    extra = { rewardPolicyAt: start };
  const rows = [sale(d, 1, 1), sale(d, 2, 2, 2), sale(d, 3, 3, 4)];
  let state = run(null, d, rows, extra);
  const receipts = Object.values(state.awards).filter((a) => a.triggeredSaleId);
  assert.equal(receipts.length, 3);
  assert.equal(new Set(receipts.map((a) => a.triggeredSaleId)).size, 3);
  const count = Object.keys(state.awards).length;
  state = run(state, d, rows, extra);
  assert.equal(Object.keys(state.awards).length, count);
  const more = run(state, d, [...rows, sale(d, 4, 1, 6)], extra);
  assert.equal(Object.values(more.awards).filter((a) => a.triggeredSaleId).length, 4);
});
test('Ancien droit unique non acquis : pas de remise rétroactive après migration', () => {
  const d = '2026-01-05',
    state = run(
      { startedAt: start, pendingRewards: { speed: { at: start, extra: {} } } },
      d,
      [sale(d, 1)],
      { rewardPolicyAt: start },
    );
  assert(!state.awards.speed);
  assert(!state.pendingRewards.speed);
});
