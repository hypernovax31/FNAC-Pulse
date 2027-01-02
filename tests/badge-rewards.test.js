import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocateBadgeRewards } from '../src/badge-rewards.js';
import { BADGES, updateBadgeProgress } from '../src/badges.js';
const start = Date.parse('2026-10-26T08:00:00Z');
const sale = (id, seconds) => ({ id, createdAt: new Date(start + seconds * 1000).toISOString() });
const makeAward = (id, at, extra) => ({ id, obtainedAt: new Date(at).toISOString(), ...extra });
const options = { now: start + 600000, policyAt: start, makeAward };
test('Une vente, une médaille : priorité au seuil élevé, report persistant puis prochaine vente', () => {
  let previous = { awards: {} };
  let result = allocateBadgeRewards(
    previous,
    { fifty: { at: start, extra: {} }, smoke: { at: start, extra: {} } },
    [sale('one', 10)],
    options,
  );
  assert.deepEqual(Object.keys(result.awarded), ['fifty']);
  assert(result.pendingRewards.smoke);
  assert.equal(result.awarded.fifty.triggeredSaleId, 'one');
  previous = { ...result, awards: result.awarded };
  let repeat = allocateBadgeRewards(previous, {}, [sale('one', 10)], options);
  assert.equal(Object.keys(repeat.awarded).length, 0);
  assert(repeat.pendingRewards.smoke);
  result = allocateBadgeRewards(
    { ...previous, ...repeat },
    {},
    [sale('one', 10), sale('two', 20)],
    options,
  );
  assert(result.awarded.smoke);
  assert.equal(result.awarded.smoke.triggeredSaleId, 'two');
  assert.equal(result.awarded.smoke.obtainedAt, sale('two', 20).createdAt);
});
test('Deux ventes simultanées peuvent gagner deux médailles distinctes, jamais deux par vente', () => {
  const result = allocateBadgeRewards(
    { awards: {} },
    { speed: { at: start, extra: {} }, first: { at: start, extra: {} } },
    [sale('b', 10), sale('a', 10)],
    options,
  );
  assert.equal(Object.keys(result.awarded).length, 2);
  assert.equal(new Set(Object.values(result.awarded).map((a) => a.triggeredSaleId)).size, 2);
});
test('Ni contrôle répété ni vente passée ne débloquent une médaille différée', () => {
  const result = allocateBadgeRewards(
    { awards: {} },
    { first: { at: start + 20000, extra: {} } },
    [sale('one', 10)],
    options,
  );
  assert.equal(Object.keys(result.awarded).length, 0);
  const repeat = allocateBadgeRewards({ ...result, awards: {} }, {}, [sale('one', 10)], options);
  assert.equal(Object.keys(repeat.awarded).length, 0);
});
test('Descriptions validées, titre, vocabulaire et métronome archivé', () => {
  const b = (id) => BADGES.find((b) => b.id === id);
  assert.equal(b('speed').rule, 'Confirme deux ventes de services espacées de 2 à 10 minutes.');
  assert.equal(b('smoke').name, 'Le compteur surchauffe');
  assert.equal(b('metronome').retired, true);
  assert(BADGES.every((b) => !/pi[eè]ces?/i.test(b.name + ' ' + b.rule)));
  assert.match(b('weekly-piece').rule, /planning hebdomadaire/);
});
test('Intégration : file privée persistante, absence de gain sans nouvelle vente, historiques préservés', () => {
  const opts = {
    date: '2026-10-26',
    startedAt: start,
    expandedAt: start,
    rewardPolicyAt: start,
    now: start + 600000,
    sellerId: 1,
    storeId: 'A',
    sellerName: 'Florent',
    storeName: 'Fnac',
    departmentId: 'tech',
    serviceIds: [1],
    workdays: [1, 2, 3, 4, 5],
    goals: { s1: { day: 1 } },
    presence: true,
  };
  const rows = [
    {
      ...sale('one', 10),
      sellerId: 1,
      serviceId: 1,
      source: 'sale',
      departmentId: 'tech',
      businessDate: opts.date,
    },
  ];
  let state = updateBadgeProgress({ startedAt: start }, { ...opts, sales: rows });
  const salesAwards = Object.values(state.awards).filter((a) => a.triggeredSaleId);
  assert.equal(salesAwards.length, 1);
  assert(Object.keys(state.pendingRewards).length > 0);
  const count = Object.keys(state.awards).length;
  state = updateBadgeProgress(state, { ...opts, sales: rows });
  assert.equal(Object.keys(state.awards).length, count);
  state = updateBadgeProgress(state, {
    ...opts,
    sales: [...rows, { ...rows[0], ...sale('two', 20) }],
  });
  assert.equal(Object.values(state.awards).filter((a) => a.triggeredSaleId).length, 2);
});

test('Descriptions simples : conditions seules, application plutôt que PWA, sans mention en magasin', () => {
  for (const badge of BADGES) {
    assert.doesNotMatch(badge.rule, /\bPWA\b|en magasin|!|sertie|platine|collection|FnacShop/i);
    assert.equal(badge.condition, badge.rule);
  }
  for (const id of [
    'weekly-piece',
    'attendance-fortnight',
    'attendance-month',
    'attendance-quarter',
    'attendance-year',
  ])
    assert.match(BADGES.find((b) => b.id === id).rule, /l’application/);
  for (const id of ['weekly-piece', 'attendance-month', 'attendance-year'])
    assert.match(BADGES.find((b) => b.id === id).rule, /planning/);
});
