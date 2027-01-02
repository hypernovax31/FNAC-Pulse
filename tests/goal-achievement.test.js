import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  achievementMessage,
  reachedDailyGoals,
  achievementSeenKey,
} from '../src/goal-achievement.js';
const date = '2026-11-02',
  now = Date.parse(`${date}T12:00:00Z`),
  services = [{ id: 1, name: 'DMAX' }];
const person = {
  id: 1,
  name: 'Morgan Dupont',
  active: true,
  departmentId: 'tech',
  goals: { s1: { day: 2 } },
  workdays: [1, 2, 3, 4, 5],
};
const sale = (id, extra = {}) => ({
  id,
  sellerId: 1,
  serviceId: 1,
  departmentId: 'tech',
  businessDate: date,
  createdAt: `${date}T11:59:00Z`,
  ...extra,
});
test('Réussite : phrase courte, prénom seul et clé unique par appareil/jour/service', () => {
  assert.equal(
    achievementMessage('DMAX', 'Morgan Dupont'),
    '🎉 Morgan a atteint son objectif du jour sur DMAX ! 🎯',
  );
  const e = { storeId: 'A', date, sellerId: 1, serviceId: 1 };
  assert.notEqual(achievementSeenKey(e), achievementSeenKey({ ...e, serviceId: 2 }));
  assert.notEqual(achievementSeenKey(e), achievementSeenKey({ ...e, date: '2026-11-03' }));
});
test('Réussite quotidienne : seuil exact, dépassement, cible nulle ou absente et annulation', () => {
  assert.equal(reachedDailyGoals([person], services, [sale('a')], date, now).length, 0);
  const rows = [sale('a'), sale('b')];
  assert.equal(reachedDailyGoals([person], services, rows, date, now).length, 1);
  assert.equal(reachedDailyGoals([person], services, [...rows, sale('c')], date, now).length, 1);
  assert.equal(
    reachedDailyGoals(
      [person],
      services,
      [sale('a'), sale('b', { deletedAt: 'removed' })],
      date,
      now,
    ).length,
    0,
  );
  for (const goals of [{}, { s1: { day: 0 } }, { s1: { month: null, week: null, day: null } }])
    assert.equal(reachedDailyGoals([{ ...person, goals }], services, rows, date, now).length, 0);
});
test('Réussite : attendre la fenêtre Annuler et ne pas mélanger dates, auteurs ou départements', () => {
  for (const extra of [
    { createdAt: new Date(now - 5000).toISOString() },
    { businessDate: '2026-11-01' },
    { sellerId: 2 },
    { departmentId: 'editorial' },
  ])
    assert.equal(
      reachedDailyGoals([person], services, [sale('a'), sale('b', extra)], date, now).length,
      0,
    );
  assert.equal(
    reachedDailyGoals([{ ...person, active: false }], services, [sale('a'), sale('b')], date, now)
      .length,
    0,
  );
  const event = reachedDailyGoals([person], services, [sale('a'), sale('b')], date, now)[0];
  assert.equal(event.departmentId, 'tech');
  assert(!JSON.stringify(event).includes('workdays'));
  assert(!('target' in event));
});
