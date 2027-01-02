import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BADGES, badgeForAward } from '../src/badges.js';
import { EMBLEM_PATHS, presenceSymbol, presenceSymbolLabel } from '../src/medal-art.js';
import { presenceArtwork } from '../src/geo-presence.js';
test('Quatre noms finaux et symboles choisis, métaux et modes d’acquisition inchangés', () => {
  const expected = [
    ['weekly-piece', 'Le badge de la semaine', 'calendar-check', 'platinum', 'week'],
    ['attendance-fortnight', 'La quinzaine de présence', 'calendar-fifteen', 'rose', 'fortnight'],
    ['attendance-month', 'Le médaillon du Mois', 'sun', 'gold', 'month'],
    ['attendance-quarter', 'La médaille du Trimestre', 'three-branch-tree', 'titanium', 'quarter'],
  ];
  for (const [id, name, icon, metal, repeat] of expected) {
    const model = BADGES.find((b) => b.id === id);
    assert.equal(model.name, name);
    assert.equal(model.icon, icon);
    assert.equal(model.metal, metal);
    assert.equal(model.repeat, repeat);
    assert(EMBLEM_PATHS[icon].length >= 2);
    assert.match(model.rule, /Ouvre l’application chaque jour/);
  }
});
test('Rectos datés : calendrier semaine, soleil mensuel et diamant annuel conservé', () => {
  const week = presenceArtwork({ id: 'weekly-piece' }, { periodStart: '2026-12-28' });
  assert.equal(presenceSymbol(week), 'calendar-check');
  assert.equal(presenceSymbolLabel(week), 'S53 · 2026');
  const month = presenceArtwork({ id: 'attendance-month' }, { periodStart: '2026-12-01' });
  assert.equal(presenceSymbol(month), 'sun');
  assert.equal(presenceSymbolLabel(month), 'DÉCEMBRE 2026');
  const year = presenceArtwork({ id: 'attendance-year' }, { periodStart: '2026-01-01' });
  assert.equal(presenceSymbol(year), 'gem');
  assert.equal(presenceSymbolLabel(year), '2026');
});
test('Éditions historiques conservées : nouveau symbole, métal et date inchangés', () => {
  const old = {
    id: 'weekly-piece:2026-01-05',
    badgeId: 'weekly-piece',
    variant: 2,
    edition: 'Semaine 02 · 2026',
    obtainedAt: '2026-01-05T12:00:00Z',
  };
  const rendered = badgeForAward(old);
  assert.equal(rendered.icon, 'calendar-check');
  assert.equal(rendered.metal, 'emerald');
  assert.equal(rendered.edition, old.edition);
  assert.equal(rendered.id, old.id);
  assert.equal(rendered.historical, true);
  const monthly = badgeForAward({ id: 'attendance-month:2026-01-01', badgeId: 'attendance-month' });
  assert.equal(monthly.icon, 'sun');
  assert.equal(monthly.metal, 'emerald');
});
