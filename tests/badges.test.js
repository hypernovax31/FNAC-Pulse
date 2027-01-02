import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BADGES,
  badgeRank,
  badgeDay,
  updateBadgeProgress,
  consecutiveDays,
} from '../src/badges.js';
const day = '2026-10-26',
  start = Date.parse(day + 'T00:00:00Z');
const sale = (id, serviceId = 1, seconds = 10, date = day) => ({
  id: String(id),
  sellerId: 1,
  serviceId,
  storeId: 'A',
  departmentId: 'tech',
  businessDate: date,
  source: 'sale',
  createdAt: date + 'T10:00:' + String(seconds).padStart(2, '0') + '.000Z',
});
const options = {
  date: day,
  goals: { s1: { day: 10 } },
  workdays: [1, 2, 3, 4, 5],
  departmentId: 'tech',
  serviceIds: [1, 2, 3, 4, 5],
  startedAt: start,
  now: Date.parse(day + 'T12:00:00Z'),
  sellerName: 'Florent Martin',
  storeName: 'Fnac Bordeaux Lac',
  storeId: 'A',
  sellerId: 1,
};

test('Catalogue complet : trente-cinq modèles uniques, seuils 50/100 et rangs', () => {
  assert.equal(BADGES.length, 35);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, 35);
  assert(BADGES.every((b) => b.name && b.rule && b.icon && b.metal));
  assert.equal(badgeRank(0), 'Nouvelle recrue du rayon');
  assert.equal(badgeRank(14), 'Boss de fin de magasin');
});
test('Départ : pas de rétroactivité, annulation, autre vendeur, autre département, correction admin et délai', () => {
  const rows = [
    sale('ok'),
    { ...sale('old'), createdAt: '2026-10-25T10:00:00Z' },
    { ...sale('cancelled'), deletedAt: 'cancelled' },
    { ...sale('other'), sellerId: 2 },
    { ...sale('department'), departmentId: 'editorial' },
    { ...sale('admin'), source: 'admin' },
    { ...sale('recent'), createdAt: new Date(options.now - 1000).toISOString() },
  ];
  const state = updateBadgeProgress(null, { ...options, sales: rows });
  assert.equal(state.total, 1);
  assert(state.awards.first);
  assert(!state.awards.speed);
  assert.equal(state.awards.first.sellerName, 'Florent');
  assert.equal(state.awards.first.storeName, 'Fnac Bordeaux Lac');
  assert.equal(state.awards.first.obtainedAt, rows[0].createdAt);
  assert.equal(state.awards.first.validatedAt, new Date(options.now).toISOString());
});
test('Rapidité : deux à dix minutes incluses, jamais deux saisies à la suite', () => {
  const run = (n) =>
    badgeDay(
      [
        sale(1, 1, 0),
        {
          ...sale(2),
          createdAt: new Date(Date.parse(day + 'T10:00:00Z') + n * 1000).toISOString(),
        },
      ],
      options,
    );
  for (const n of [0, 10, 119, 601]) assert(!run(n).events.speed);
  for (const n of [120, 121, 599, 600]) assert(run(n).events.speed);
});
test('Seuils objectif : exact, plus de 150%, 200%, cibles nulles', () => {
  const rows = Array.from({ length: 20 }, (_, i) => sale(i, 1, i));
  assert(badgeDay(rows.slice(0, 10), options).events.bullseye);
  assert(!badgeDay(rows.slice(0, 15), options).events.overclock);
  assert(badgeDay(rows.slice(0, 16), options).events.overclock);
  assert(!badgeDay(rows.slice(0, 19), options).events.smoke);
  assert(badgeDay(rows, options).events.smoke);
  assert(!badgeDay(rows, { ...options, goals: { s1: { day: 0 } } }).events.bullseye);
});
test('Diversité et objectifs multiples : un badge pour chaque condition', () => {
  const rows = [1, 2, 3, 4, 5].map((s, i) => sale(i, s, i));
  const state = updateBadgeProgress(null, {
    ...options,
    goals: { s1: { day: 1 }, s2: { day: 1 }, s3: { day: 1 } },
    sales: rows,
  });
  for (const id of ['first', 'hat', 'menu', 'bullseye', 'double', 'triple', 'swiss'])
    assert(state.awards[id], id);
});
test('Cumul 50 et 100 : progression persistante, pas de double comptage et correction de la journée', () => {
  let state = updateBadgeProgress(null, {
    ...options,
    sales: Array.from({ length: 50 }, (_, i) => sale(i, 1, i % 60)),
  });
  assert.equal(state.total, 50);
  assert(state.awards.fifty);
  assert(!state.awards.hundred);
  const first = state.awards.fifty;
  state = updateBadgeProgress(state, {
    ...options,
    sales: Array.from({ length: 100 }, (_, i) => sale(i, 1, i % 60)),
  });
  assert.equal(state.total, 100);
  assert(state.awards.hundred);
  assert.deepEqual(state.awards.fifty, first);
  state = updateBadgeProgress(state, {
    ...options,
    sales: Array.from({ length: 100 }, (_, i) => sale(i, 1, i % 60)),
  });
  assert.equal(state.total, 100);
  state = updateBadgeProgress(state, { ...options, sales: [] });
  assert.equal(state.total, 0);
  assert(state.awards.fifty, 'médaillon historique conservé après validation');
});
test('Séries : respecter les jours du planning, interrompre les jours travaillés sans vente', () => {
  const days = {
    '2026-10-23': { count: 1, reached: 1 },
    '2026-10-26': { count: 1, reached: 1 },
    '2026-10-27': { count: 1, reached: 1 },
  };
  assert.equal(
    consecutiveDays(days, '2026-10-27', [1, 2, 3, 4, 5], (d) => d?.count > 0),
    3,
  );
  assert.equal(
    consecutiveDays(days, '2026-10-28', [1, 2, 3, 4, 5], (d) => d?.count > 0),
    0,
  );
  let state;
  const all = [];
  for (const date of ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30']) {
    all.push(sale(date, 1, 10, date));
    state = updateBadgeProgress(state, {
      ...options,
      date,
      goals: { s1: { day: 1 } },
      sales: all,
      now: Date.parse(date + 'T12:00:00Z'),
    });
  }
  assert.equal(state.total, 5);
  assert(state.awards.pillar);
  assert(state.awards.steady);
});

test('Gravure : séries et diversité utilisent la vente déclenchante, pas la dernière vente', () => {
  let state;
  const sales = [];
  for (const date of ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30']) {
    sales.push(
      sale(date + 'first', 1, 10, date),
      sale(date + 'other', 2, 20, date),
      sale(date + 'last', 1, 50, date),
    );
    state = updateBadgeProgress(state, {
      ...options,
      date,
      goals: { s1: { day: 1 } },
      serviceIds: [1, 2],
      sales,
      now: Date.parse(date + 'T12:00:00Z'),
    });
  }
  assert.equal(state.awards.steady.obtainedAt, '2026-10-30T10:00:10.000Z');
  assert.equal(state.awards.swiss.obtainedAt, '2026-10-26T10:00:20.000Z');
});
