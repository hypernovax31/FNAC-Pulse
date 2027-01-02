import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateBadgeProgress, badgeDay, BADGES } from '../src/badges.js';
import { allocateBadgeRewards } from '../src/badge-rewards.js';
import { shiftDate } from '../src/badge-calendar.js';
const start = Date.parse('2026-01-01T00:00:00Z'),
  base = {
    startedAt: start,
    expandedAt: start,
    sellerId: 1,
    storeId: 'A',
    sellerName: 'Test',
    storeName: 'Test',
    departmentId: 'tech',
    serviceIds: [1],
    workdays: [1, 2, 3, 4, 5],
    goals: { s1: { day: 1 } },
    geoRequired: true,
  };
const sale = (date, id, minutes = 0) => ({
  id: String(id),
  sellerId: 1,
  storeId: 'A',
  serviceId: 1,
  departmentId: 'tech',
  source: 'sale',
  businessDate: date,
  createdAt: new Date(Date.parse(date + 'T10:00:00Z') + minutes * 60000).toISOString(),
});
const run = (prior, date, sales = [], extra = {}) =>
  updateBadgeProgress(prior ?? { startedAt: start }, {
    ...base,
    date,
    sales,
    now: Date.parse(date + 'T18:00:00Z'),
    ...extra,
  });
const list = (s, id) => Object.values(s.awards).filter((a) => a.badgeId === id);
test('Tempo : une paire espacée suffit, les saisies rapprochées ne donnent rien, limites incluses', () => {
  const d = '2026-01-05';
  for (const minutes of [0, 1, 1.99, 10.01])
    assert(!badgeDay([sale(d, 1), sale(d, 2, minutes)], base).speed);
  for (const minutes of [2, 5, 10])
    assert(badgeDay([sale(d, 1), sale(d, 2, minutes)], { ...base, date: d }).speed);
  const rows = [sale(d, 1), sale(d, 2, 1), sale(d, 3, 2)];
  assert(badgeDay(rows, { ...base, date: d }).speed);
  assert(!badgeDay(rows, { ...base, date: d, rulesAt: Date.parse(rows[1].createdAt) }).speed);
});
test('Overclock : 150 % exact ne suffit pas, au-delà oui ; cinq jours de cibles pour la force tranquille', () => {
  const d = '2026-01-05',
    rows = Array.from({ length: 4 }, (_, i) => sale(d, i));
  assert(!badgeDay(rows.slice(0, 3), { ...base, date: d, goals: { s1: { day: 2 } } }).overclock);
  assert(badgeDay(rows, { ...base, date: d, goals: { s1: { day: 2 } } }).overclock);
  let state;
  const all = [];
  for (let n = 0; n < 5; n++) {
    const date = shiftDate(d, n);
    all.push(sale(date, n));
    state = run(state, date, all);
    assert.equal(!!state.awards.steady, n === 4);
  }
});
test('Chaque jour compte : toute la semaine travaillée, repos ignoré, une journée manquée empêche le gain', () => {
  const dates = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
  let state;
  const all = [];
  for (const date of dates) {
    all.push(sale(date, date));
    state = run(state, date, all);
    assert.equal(list(state, 'weekly-ritual').length, date === dates.at(-1) ? 1 : 0);
  }
  assert.equal(
    list(
      run(
        null,
        dates.at(-1),
        all.filter((s) => s.businessDate !== '2026-01-07'),
      ),
      'weekly-ritual',
    ).length,
    0,
  );
  const history = [{ from: '0000-01-01', days: [1, 3, 5] }];
  const lighter = run(
    null,
    dates.at(-1),
    all.filter((s) => ['2026-01-05', '2026-01-07', '2026-01-09'].includes(s.businessDate)),
    { workdays: [1, 3, 5], workdaysHistory: history },
  );
  assert.equal(list(lighter, 'weekly-ritual').length, 1);
});
test('Quinze jours : fenêtre glissante interne au mois, 15e date nécessaire, un seul gain mensuel', () => {
  let state;
  for (let d = '2026-02-05'; d <= '2026-02-28'; d = shiftDate(d, 1)) {
    state = run(state, d, [], { presence: true });
    if (d < '2026-02-19') assert.equal(list(state, 'attendance-fortnight').length, 0);
  }
  const medals = list(state, 'attendance-fortnight');
  assert.equal(medals.length, 1);
  assert.equal(medals[0].periodStart, '2026-02-05');
  assert.equal(medals[0].periodEnd, '2026-02-19');
  let cross;
  for (let d = '2026-01-25'; d <= '2026-02-10'; d = shiftDate(d, 1))
    cross = run(cross, d, [], { presence: true });
  assert.equal(list(cross, 'attendance-fortnight').length, 0);
});
test('Suppression : aucun gain ni droit différé pour les modèles retirés, éditions historiques gardées', () => {
  const old = { id: 'balanced', obtainedAt: '2026-01-01T12:00:00Z' };
  const state = run(
    { awards: { balanced: old } },
    '2026-01-05',
    Array.from({ length: 12 }, (_, i) => ({ ...sale('2026-01-05', i), serviceId: 1 + (i % 3) })),
  );
  assert.deepEqual(state.awards.balanced, old);
  assert(!state.awards['four-weeks']);
  for (const id of ['balanced', 'four-weeks']) assert(BADGES.find((b) => b.id === id).retired);
  const result = allocateBadgeRewards(
    { awards: {}, pendingRewards: { balanced: { at: start }, 'four-weeks': { at: start } } },
    {},
    [{ id: 'next', createdAt: new Date(start + 1000).toISOString() }],
    {
      now: start + 10000,
      policyAt: start,
      makeAward: () => {
        throw Error('ne doit pas gagner');
      },
    },
  );
  assert.deepEqual(result.pendingRewards, {});
});
test('Migration : pas de gain recalculé avant le changement, anciennes médailles conservées', () => {
  const d = '2026-01-05',
    at = Date.parse(d + 'T12:00:00Z'),
    old = { id: 'speed', obtainedAt: '2026-01-01T12:00:00Z' };
  const state = run(null, d, [sale(d, 1), sale(d, 2, 5)], { rulesAt: at });
  assert(!state.awards.speed);
  const retained = run({ awards: { speed: old } }, d, [], { rulesAt: at });
  assert.deepEqual(retained.awards.speed, old);
});
