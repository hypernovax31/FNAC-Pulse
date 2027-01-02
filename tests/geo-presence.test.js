import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkPresencePosition,
  updateGeoPresence,
  presencePeriod,
  presenceArtwork,
  localDay,
} from '../src/geo-presence.js';
import { shiftDate } from '../src/badge-calendar.js';
import { badgeForAward } from '../src/badges.js';
const store = { lat: 44.84, lon: -0.58 },
  now = Date.parse('2026-10-26T12:00:00Z'),
  position = { ...store, accuracy: 10, timestamp: now };
function run(previous = {}, date = '2026-10-26', extra = {}) {
  const at = Date.parse(date + 'T12:00:00Z'),
    awards = [];
  const state = updateGeoPresence(previous, {
    store,
    now: at,
    startedAt: at,
    workdays: [1, 2, 3, 4, 5],
    position: { ...position, timestamp: at },
    grant: (...a) => awards.push(a),
    ...extra,
  });
  return { ...state, awards };
}
test('GPS : coordonnées, fraîcheur, précision, 200 mètres et périmètre incertain', () => {
  assert.equal(checkPresencePosition(position, store, now), 'validated');
  assert.equal(checkPresencePosition(null, store, now), 'needed');
  assert.equal(checkPresencePosition(position, {}, now), 'store-missing');
  for (const p of [
    { ...position, lat: '44' },
    { ...position, lon: 181 },
    { ...position, accuracy: -1 },
  ])
    assert.equal(checkPresencePosition(p, store, now), 'invalid');
  assert.equal(
    checkPresencePosition({ ...position, timestamp: now - 121000 }, store, now),
    'stale',
  );
  assert.equal(checkPresencePosition({ ...position, accuracy: 101 }, store, now), 'inaccurate');
  assert.equal(
    checkPresencePosition({ ...position, lat: store.lat + 0.003 }, store, now),
    'outside',
  );
  assert.equal(
    checkPresencePosition({ ...position, lat: store.lat + 0.0015, accuracy: 60 }, store, now),
    'inaccurate',
  );
});
test('Un crédit par jour, pas de vente, aucun crédit sans GPS/planning ni le jour de repos', () => {
  const first = run();
  assert.deepEqual(Object.keys(first.geoPresenceDays), ['2026-10-26']);
  const second = run(first);
  assert.deepEqual(second.geoPresenceDays, first.geoPresenceDays);
  assert.deepEqual(run({}, '2026-10-26', { position: null }).geoPresenceDays, {});
  assert.deepEqual(run({}, '2026-10-26', { workdays: undefined }).geoPresenceDays, {});
  assert.deepEqual(run({}, '2026-10-25').geoPresenceDays, {});
  assert.deepEqual(
    run({}, '2026-10-26', { workdaysHistory: [{ from: '2026-10-26', days: [2] }] }).geoPresenceDays,
    {},
  );
});
test('Semaine civile : tous les jours prévus, remise le dernier, aucune présence historique inférée', () => {
  let state = { attendance: { '2026-10-26': now } };
  for (let day = '2026-10-26'; day <= '2026-10-30'; day = shiftDate(day, 1))
    state = run(state, day);
  assert.equal(state.awards.length, 1);
  assert.equal(state.awards[0][0], 'weekly-piece:2026-10-26');
  assert.equal(state.awards[0][2].geoPresence, true);
  const missing = run({}, '2026-10-30');
  assert.equal(missing.awards.length, 0);
  assert.equal(missing.presenceInfo.progress[0].eligible, false);
  const unverified = run({ attendance: { '2026-10-26': now } }, '2026-10-27');
  assert.equal(unverified.presenceInfo.progress[0].count, 1);
});
test('Année bissextile complète conservée, mois et année gagnés sans rétrospection', () => {
  let state = {};
  for (let d = '2028-01-01'; d <= '2028-12-31'; d = shiftDate(d, 1))
    state = run(state, d, { workdays: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(Object.keys(state.geoPresenceDays).length, 366);
  assert(state.awards.some((a) => a[0] === 'attendance-year:2028-01-01'));
  assert(state.awards.some((a) => a[0] === 'attendance-month:2028-12-01'));
  const incomplete = run({}, '2028-12-31', { workdays: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(incomplete.awards.length, 0);
});
test('Fuseaux, ISO 53, emblèmes datés et anciennes éditions inchangées', () => {
  assert.equal(localDay(Date.parse('2026-10-26T02:00:00Z'), 'America/Guadeloupe'), '2026-10-25');
  assert.equal(presencePeriod('2027-01-01', 'week').label, 'Semaine 53 · 2026');
  assert.deepEqual(presenceArtwork({ id: 'weekly-piece' }, { periodStart: '2026-12-28' }), {
    kind: 'week',
    main: '53',
    year: '2026',
    metal: 'platinum',
  });
  assert.equal(
    presenceArtwork({ id: 'attendance-month' }, { periodStart: '2026-12-01' }).main,
    'DÉCEMBRE',
  );
  const old = badgeForAward({ id: 'weekly-piece:2026-01-01', badgeId: 'weekly-piece', variant: 2 });
  assert.equal(old.metal, 'emerald');
  assert.equal(old.artwork, undefined);
  const fresh = badgeForAward({
    id: 'weekly-piece:2026-12-28',
    badgeId: 'weekly-piece',
    geoPresence: true,
    periodStart: '2026-12-28',
  });
  assert.equal(fresh.metal, 'platinum');
  assert.equal(fresh.artwork.main, '53');
});

test('Médaille annuelle : diamant central et année discrète, cerclage exceptionnel conservé', () => {
  const artwork = presenceArtwork({ id: 'attendance-year' }, { periodStart: '2028-01-01' });
  assert.deepEqual(artwork, { kind: 'year', main: 'DIAMANT', year: '2028', metal: 'heirloom' });
  assert.equal(presenceArtwork({ id: 'attendance-year' }, {}).year, 'ANNÉE');
});
