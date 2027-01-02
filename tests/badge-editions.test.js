import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  updateBadgeProgress,
  BADGES,
  badgeRank,
  medalCount,
  badgeForAward,
} from '../src/badges.js';
import {
  weekStart,
  weekLabel,
  shiftDate,
  calendarPeriod,
  periodWorkdays,
  scheduleHistory,
  dateKey,
} from '../src/badge-calendar.js';
import { METAL_COLORS, EMBLEM_PATHS } from '../src/medal-art.js';
const start = Date.parse('2026-01-01T00:00:00Z');
const opts = {
  date: '2026-01-01',
  now: Date.parse('2026-01-01T12:00:00Z'),
  startedAt: start,
  expandedAt: start,
  sellerId: 1,
  storeId: 'A',
  sellerName: 'Florent Martin',
  storeName: 'Fnac Bordeaux',
  departmentId: 'tech',
  serviceIds: [1, 2, 3],
  workdays: [1, 2, 3, 4, 5],
  goals: { s1: { day: 2 } },
  presence: false,
};
const seed = () => ({ startedAt: start, through: '2026-01-01', total: 0, days: {}, awards: {} });
function sale(date, id, serviceId = 1, seconds = 0) {
  return {
    id: String(id),
    storeId: 'A',
    sellerId: 1,
    serviceId,
    departmentId: 'tech',
    businessDate: date,
    source: 'sale',
    createdAt: new Date(Date.parse(date + 'T10:00:00Z') + seconds * 1000).toISOString(),
  };
}
function run(previous, date, sales = [], extra = {}) {
  return updateBadgeProgress(previous, {
    ...opts,
    date,
    now: Date.parse(date + 'T18:00:00Z'),
    sales,
    ...extra,
  });
}
const awards = (state, id) => Object.values(state.awards).filter((a) => (a.badgeId || a.id) === id);

test('Catalogue : 35 modèles, indications, nouveaux alliages et emblèmes dédiés', () => {
  assert.equal(BADGES.length, 35);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, 35);
  for (const b of BADGES) {
    assert(b.short);
    assert(METAL_COLORS[b.metal]);
    if (!/^[0-9]+$/.test(b.icon)) assert(EMBLEM_PATHS[b.icon]);
  }
  assert(new Set(BADGES.map((b) => b.metal)).size >= 9);
});
test('Calendrier Paris : semaines ISO, passage d’année, quinzaines et trimestre bissextile', () => {
  assert.equal(weekStart('2027-01-01'), '2026-12-28');
  assert.equal(weekLabel('2027-01-01'), 'Semaine 53 · 2026');
  assert.equal(weekLabel('2027-01-04'), 'Semaine 01 · 2027');
  assert.deepEqual(calendarPeriod('2028-02-20', 'fortnight'), {
    start: '2028-02-16',
    end: '2028-02-29',
    label: '16–29 février 2028',
  });
  assert.equal(calendarPeriod('2028-03-15', 'quarter').end, '2028-03-31');
  assert.equal(calendarPeriod('2026-12-31', 'quarter').start, '2026-10-01');
  assert.equal(dateKey(Date.parse('2026-03-29T22:30:00Z')), '2026-03-30');
});
test('Chaque semaine offre une pièce, même sans vente ni ouverture ; rattrapage seulement depuis inscription', () => {
  let state = run(seed(), '2026-01-01');
  assert.equal(awards(state, 'weekly-piece').length, 1);
  state = run(state, '2026-01-19');
  assert.equal(awards(state, 'weekly-piece').length, 4);
  assert.equal(state.total, 0);
  const ids = Object.keys(state.awards);
  state = run(state, '2026-01-19');
  assert.deepEqual(Object.keys(state.awards), ids);
  const newcomer = run(null, '2026-01-19');
  assert.equal(
    awards(newcomer, 'weekly-piece').length,
    1,
    'aucune édition des semaines avant inscription',
  );
});
test('Le rang compte chaque édition gagnée, pas seulement les modèles distincts', () => {
  const sample = Array.from({ length: 6 }, (_, i) => ({ id: `weekly-piece:2026-${i}` }));
  assert.equal(medalCount(sample), 6);
  assert.equal(badgeRank(medalCount(sample)), 'Architecte du service');
  assert.equal(medalCount([...sample, sample[0]]), 6);
  const b = badgeForAward({
    id: 'weekly-piece:2026-01-05',
    badgeId: 'weekly-piece',
    edition: 'Semaine 02 · 2026',
    variant: 2,
  });
  assert.equal(b.edition, 'Semaine 02 · 2026');
  assert.equal(b.metal, 'emerald');
  assert(b.icon);
  assert.equal(badgeForAward({ id: 'first' }).name, 'Clap de départ');
});
test('Petits défis et rituel : 7 ventes/jour, 10/semaine, récompenses hebdomadaires distinctes', () => {
  const a = '2026-01-05',
    b = '2026-01-06';
  const sales = [
    ...Array.from({ length: 7 }, (_, i) => sale(a, i, 1, i * 800)),
    ...Array.from({ length: 3 }, (_, i) => sale(b, 10 + i, 1, i * 900)),
  ];
  let state = run(seed(), a, sales);
  assert(state.awards.seven);
  assert(!state.awards['ten-week']);
  assert.equal(awards(state, 'weekly-ritual').length, 0);
  state = run(state, b, sales);
  assert(state.awards['ten-week']);
  assert.equal(awards(state, 'weekly-contract').length, 1);
  state = run(state, '2026-01-12', [sale('2026-01-12', 20)], {});
  assert.equal(awards(state, 'weekly-ritual').length, 0);
});
test('Sprinteur et Champion : heure glissante, doublons autorisés, bornes et annulations', () => {
  const d = '2026-01-05';
  const series = Array.from({ length: 10 }, (_, i) => sale(d, i, 1, i * 400));
  let state = run(seed(), d, series);
  assert(state.awards['hour-sprinter']);
  assert(state.awards['hour-champion']);
  assert.equal(state.awards['hour-champion'].obtainedAt, series[9].createdAt);
  state = run(
    seed(),
    d,
    series.map((s, i) => ({
      ...s,
      createdAt: new Date(Date.parse(d + 'T10:00:00Z') + i * 901000).toISOString(),
    })),
  );
  assert(!state.awards['hour-sprinter']);
  state = run(
    seed(),
    d,
    series.map((s, i) => (i === 9 ? { ...s, deletedAt: 'yes' } : s)),
  );
  assert(!state.awards['hour-champion']);
});
test('Heure glissante : traverse minuit et conserve le délai de sécurité', () => {
  const d = '2026-01-06';
  const sales = Array.from({ length: 5 }, (_, i) => ({
    ...sale(d, i),
    businessDate: i < 3 ? '2026-01-05' : d,
    createdAt: new Date(Date.parse('2026-01-05T23:00:00Z') + i * 600000).toISOString(),
  }));
  // Dates métier Paris : toutes sont le 6 janvier ; fenêtre de 40 minutes.
  sales.forEach((s) => (s.businessDate = dateKey(Date.parse(s.createdAt))));
  let state = run(seed(), d, sales);
  assert(state.awards['hour-sprinter']);
  state = run(seed(), d, sales, { now: Date.parse(sales.at(-1).createdAt) + 1000 });
  assert(!state.awards['hour-sprinter']);
});
test('Sans favori : retiré des gains futurs', () => {
  const d = '2026-01-05',
    sales = Array.from({ length: 10 }, (_, i) => sale(d, i, 1 + (i % 3), i * 10));
  const state = run(seed(), d, sales);
  assert(!state.awards.balanced);
  assert(BADGES.find((b) => b.id === 'balanced').retired);
  assert(
    !run(
      seed(),
      d,
      sales.filter((s) => s.serviceId !== 3),
    ).awards.balanced,
  );
});
test('Régularité : trois jours travaillés, reprise après une journée travaillée vide', () => {
  const dates = ['2026-01-02', '2026-01-05', '2026-01-06'];
  let state = seed();
  const sales = [];
  for (const d of dates) {
    sales.push(sale(d, d));
    state = run(state, d, sales);
  }
  assert(state.awards['three-days']);
  const comeback = run(run(seed(), '2026-01-05'), '2026-01-06', [
    sale('2026-01-06', 1),
    sale('2026-01-06', 2, 1, 20),
  ]);
  assert(comeback.awards.comeback);
  assert(
    !run(seed(), '2026-01-01', [sale('2026-01-01', 1), sale('2026-01-01', 2, 1, 20)]).awards
      .comeback,
    'pas de faux rebond antérieur à l’activation',
  );
});
test('Régularité hebdomadaire : contrats conservés, quatre semaines et métronome retirés', () => {
  let state = seed();
  const sales = [];
  for (const d of ['2026-01-05', '2026-01-12', '2026-01-19', '2026-01-26']) {
    sales.push(sale(d, d));
    state = run(state, d, sales, { goals: { s1: { week: 1 } } });
  }
  assert(!state.awards.metronome);
  assert(!state.awards['four-weeks']);
  assert.equal(awards(state, 'weekly-contract').length, 4);
});
test('Cumul : nouvelles médailles à 250 et 500, sans doubler les médailles historiques', () => {
  const d = '2026-01-05',
    sales = Array.from({ length: 500 }, (_, i) => sale(d, i, 1, i));
  let state = run(seed(), d, sales);
  assert(state.awards['quarter-thousand']);
  assert(state.awards['half-thousand']);
  assert.equal(state.total, 500);
  const prior = state.awards['half-thousand'];
  state = run(state, d, sales);
  assert.equal(state.total, 500);
  assert.deepEqual(state.awards['half-thousand'], prior);
});
function attend(startDate, endDate, missing = [], extra = {}) {
  let state = { ...seed(), startedAt: Date.parse(startDate + 'T00:00:00Z') };
  const activeAt = state.startedAt;
  for (let d = startDate; d <= endDate; d = shiftDate(d, 1))
    if (!missing.includes(d))
      state = run(state, d, [], { expandedAt: activeAt, presence: true, ...extra });
  return state;
}
test('Présence : 15 dates consécutives sans imposer les jours hors planning', () => {
  const period = calendarPeriod('2026-02-01', 'fortnight'),
    workdays = periodWorkdays(period, [], opts.workdays);
  const state = attend(period.start, period.end, [], { workdays: opts.workdays });
  assert.equal(awards(state, 'attendance-fortnight').length, 1);
  assert.equal(awards(state, 'attendance-fortnight')[0].periodStart, '2026-02-01');
  assert.equal(
    awards(attend(period.start, period.end, [workdays[3]]), 'attendance-fortnight').length,
    0,
  );
});
test('Présence : mois entier et trimestre civil de trois mois, toutes les journées travaillées', () => {
  const state = attend('2026-01-01', '2026-03-31');
  assert.equal(awards(state, 'attendance-month').length, 3);
  assert.equal(awards(state, 'attendance-quarter').length, 1);
  assert.equal(awards(state, 'attendance-fortnight').length, 3);
  assert.equal(
    awards(attend('2026-01-01', '2026-03-31', ['2026-02-05']), 'attendance-quarter').length,
    0,
  );
});
test('Présence : aucune rétroactivité, pas de connexion historique inventée, fenêtre de 15 dates au sein du mois', () => {
  let state = attend('2026-02-05', '2026-02-28');
  assert.equal(awards(state, 'attendance-month').length, 0);
  assert.equal(awards(state, 'attendance-fortnight').length, 1);
  assert.equal(awards(state, 'attendance-fortnight')[0].periodStart, '2026-02-05');
  state = run(seed(), '2026-01-31', [], { presence: true });
  assert.equal(awards(state, 'attendance-month').length, 0);
});
test('Planning : une modification ne transforme pas rétroactivement un jour manqué en repos', () => {
  const previous = { workdays: [1, 2, 3, 4, 5] },
    history = scheduleHistory(previous, [1, 2, 4, 5], '2026-02-12');
  assert.equal(history.length, 2);
  const state = attend('2026-02-01', '2026-02-15', ['2026-02-04'], {
    workdays: [1, 2, 4, 5],
    workdaysHistory: history,
  });
  assert.equal(awards(state, 'attendance-fortnight').length, 0);
});
test('Cloisonnement : ventes étrangères, corrections, annulations et avant lancement ignorées', () => {
  const d = '2026-01-05',
    sales = Array.from({ length: 12 }, (_, i) => ({ ...sale(d, i), sellerId: 2 }));
  sales.push(
    { ...sale(d, 40), source: 'admin' },
    { ...sale(d, 41), deletedAt: 'yes' },
    { ...sale(d, 42), departmentId: 'other' },
  );
  const state = run(seed(), d, sales);
  assert(!state.awards.seven);
  assert(!state.awards['hour-sprinter']);
  assert.equal(awards(state, 'weekly-ritual').length, 0);
});
