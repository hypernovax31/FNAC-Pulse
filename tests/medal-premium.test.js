import { compactCssForAssertions } from './helpers/css-source.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMedalMotion } from '../src/medal-motion.js';
import { medalDate, wrapMedalText } from '../src/medal-art.js';
import { shareBadgeFile } from '../src/badge-share.js';
function clock(reduced = false) {
  let time = 0,
    next = 0,
    frame = null,
    pose = null;
  const motion = createMedalMotion(
    (p) => {
      pose = p;
    },
    {
      reduced,
      request: (f) => {
        frame = f;
        return ++next;
      },
      cancel: () => {
        frame = null;
      },
      now: () => time,
    },
  );
  return {
    motion,
    get pose() {
      return pose;
    },
    step(dt) {
      time += dt;
      const f = frame;
      frame = null;
      f?.(time);
    },
    advance(dt) {
      time += dt;
    },
    get scheduled() {
      return !!frame;
    },
  };
}

test('Rotation premium : tour de présentation puis arrêt complet, sans animation permanente', () => {
  const t = clock();
  t.motion.intro();
  assert.equal(t.pose.angle, -28);
  for (let i = 0; i < 150; i++) t.step(16);
  assert.equal(t.pose.angle, 360);
  assert.equal(t.scheduled, false);
  t.motion.dispose();
});
test('Rotation premium : glissement libre, inertie amortie, annulation et changement de direction', () => {
  const t = clock();
  t.motion.start(0, 0);
  t.advance(20);
  t.motion.move(200, 30);
  assert.equal(t.pose.angle, 210);
  assert.equal(t.pose.moving, true);
  assert(t.pose.tilt < 0);
  t.motion.end();
  t.step(16);
  assert(t.pose.angle > 210, 'inertie après le relâchement');
  for (let i = 0; i < 300; i++) t.step(16);
  assert.equal(t.scheduled, false);
  assert(Math.abs(t.pose.tilt) < 0.04);
  const angle = t.pose.angle;
  t.motion.start(0, 0);
  t.advance(20);
  t.motion.move(-100, 0);
  t.motion.end(true);
  t.step(16);
  assert.equal(t.pose.angle, angle - 105, 'aucun élan après pointercancel');
  t.motion.dispose();
});
test('Accessibilité : mouvement réduit, pas de tour automatique ni inertie ; rotation clavier conservée', () => {
  const t = clock(true);
  t.motion.intro();
  assert.equal(t.scheduled, false);
  t.motion.turn(180);
  assert.equal(t.pose.angle, 180);
  t.motion.start(0, 0);
  t.motion.move(100, 0);
  t.motion.end();
  assert.equal(t.pose.angle, 285);
  assert.equal(t.scheduled, false);
  t.motion.dispose();
});
test('Nettoyage : un médaillon démonté ne conserve aucune frame d’animation', () => {
  const t = clock();
  t.motion.intro();
  assert(t.scheduled);
  t.motion.dispose();
  assert.equal(t.scheduled, false);
});
test('Gravure : date et heure Paris ; retour à la ligne sans perte des mots', () => {
  const d = medalDate({ obtainedAt: '2026-10-26T12:35:42Z' });
  assert.equal(d.time, '13:35:42');
  assert.match(d.date, /26 octobre 2026/);
  const ctx = { measureText: (s) => ({ width: s.length * 10 }) };
  assert.deepEqual(wrapMedalText(ctx, 'Le compteur a fumé', 100), ['Le', 'compteur a', 'fumé']);
});
test('Partage natif : fichier PNG personnel seulement, aucune URL ni appel réseau', async () => {
  const file = new File(['PNG'], 'fnac-pulse-first.png', { type: 'image/png' });
  let payload;
  const nav = {
    canShare: ({ files }) => files[0] === file,
    share: async (p) => {
      payload = p;
    },
  };
  assert.equal(await shareBadgeFile(file, { name: 'Clap de départ' }, { nav }), 'shared');
  assert.equal(payload.files[0], file);
  assert.match(payload.title, /Clap de départ/);
  assert(!('url' in payload));
});
test('Annuler le partage ne télécharge et ne ferme pas la collection', async () => {
  const nav = {
    canShare: () => true,
    share: async () => {
      throw Object.assign(Error(), { name: 'AbortError' });
    },
  };
  assert.equal(await shareBadgeFile(new File([''], 'a.png'), { name: 'A' }, { nav }), 'cancelled');
});
test('Partage absent : enregistrement PNG, lien temporaire retiré et URL révoquée', async () => {
  let clicked = false,
    removed = false,
    revoked = false,
    timeout;
  const original = globalThis.setTimeout;
  globalThis.setTimeout = (f) => {
    timeout = f;
    return 1;
  };
  const link = {
      click: () => {
        clicked = true;
      },
      remove: () => {
        removed = true;
      },
    },
    doc = { createElement: () => link, body: { appendChild() {} } },
    url = {
      createObjectURL: () => 'blob:local-only',
      revokeObjectURL: () => {
        revoked = true;
      },
    };
  try {
    assert.equal(
      await shareBadgeFile({ name: 'badge.png' }, { name: 'A' }, { nav: {}, doc, url }),
      'downloaded',
    );
    assert(clicked && removed);
    assert.equal(link.download, 'badge.png');
    timeout();
    assert(revoked);
  } finally {
    globalThis.setTimeout = original;
  }
});
test('Interface épurée : labels demandés, aucun bouton recto/verso, partage et symétrie des faces', () => {
  const source = fs.readFileSync(new URL('../src/Badges.jsx', import.meta.url), 'utf8'),
    css = compactCssForAssertions(
      fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8'),
    );
  assert(source.includes('Détail du médaillon'));
  assert(source.includes('Partager ma réussite'));
  for (const removed of [
    "Tourner le médaillon'",
    'Les réalisations comptent depuis',
    'Les boutons et les flèches',
    'Retour à ma collection',
    'Voir le recto',
    'medal-controls',
  ])
    assert(!source.includes(removed), removed);
  assert.match(css, /\.medal-back\{transform:rotateY\(180deg\) translateZ\(6px\);?\}/);
  assert.match(css, /\.medal-face\{[^}]*translateZ\(6px\)/);
});

test('Partage rectangulaire : lignes lisibles et aucun mot long tronqué', async () => {
  const { BADGE_SHARE_SIZE, shieldTextLines } = await import('../src/badge-share.js');
  assert.deepEqual(BADGE_SHARE_SIZE, { width: 1200, height: 1600 });
  const c = { measureText: (t) => ({ width: t.length * 10 }) };
  const text = 'Saint-Quentin-en-Yvelines';
  const lines = shieldTextLines(c, text, 100);
  assert.equal(lines.join(''), text);
  assert(lines.every((line) => c.measureText(line).width <= 100));
  const source = fs.readFileSync(new URL('../src/badge-share.js', import.meta.url), 'utf8');
  assert.match(source, /rounded\(\s*c,\s*32,\s*32,\s*1136,\s*1536/);
  assert.match(source, /badge\.rule,\s*981,\s*48/);
  assert.match(source, /date,\s*1360,\s*48/);
});
